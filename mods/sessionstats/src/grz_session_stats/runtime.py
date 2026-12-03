# -*- coding: utf-8 -*-
"""Connect WoT client events, native result reads and the UI to Session Stats."""
from __future__ import absolute_import, unicode_literals

from .localization import Localizer, message

import io
import json
import logging
import os
import sys
import time
import uuid
from bisect import bisect_right
from collections import OrderedDict

from . import VERSION
from .combat_intake import CombatIntake, captured_installation_battle, installation_battle_id
from .core import _request_id, _text
from .normalize import arena_start, normalize_result, report_diagnostics, _number, _integer, integer_types, text_type
from .monitor import ResultMonitor
from .panel_settings import LOCAL_DEFAULTS as DEFAULT_LOCAL_CONFIG, hotkey_parts
from .recovery import RecoveryStore, CODES, MAX_ATTEMPTS, MAX_DELAY, valid_id, clean_entry, report_gained_data
from .storage import GenerationStore, StorageError, check_json_depth, native_data_path

LOG = logging.getLogger('grz.sessionstats')
LAUNCH_ID = uuid.uuid4().hex
LAUNCH_STARTED_AT = time.time()
TICK_SECONDS = 5.0
COMBAT_TICK_SECONDS = 15.0
RESULT_RATING_WAIT_SECONDS = 30.0
POSTED_RESULTS_PER_POLL = 8
SUMMARY_DISCOVERY_LIMIT = 32
MAX_EXPECTED_BYTES = 8 * 1024 * 1024


def _optional_attr(owner, name):
    """Isolate optional native metadata, including temporarily failing getters."""
    try:
        return getattr(owner, name, None)
    except Exception:
        return None


def _filesystem_text(value):
    # WoT uses Python 2.7: environment values can be filesystem-encoded bytes.
    # Decode before joining with Unicode paths (e.g. a Polish Windows profile).
    if isinstance(value, bytes) and not isinstance(value, text_type):
        return value.decode(sys.getfilesystemencoding() or 'utf-8')
    return value


def resolve_data_dir(bigworld=None, environ=None):
    """Version-independent local data only; never touch the client's preferences."""
    environ = os.environ if environ is None else environ
    base = environ.get('APPDATA') or environ.get('LOCALAPPDATA')
    if base:
        return os.path.join(os.path.normpath(_filesystem_text(base)), 'grz_wot_session_stats')
    if bigworld is not None:
        getter = getattr(bigworld, 'wg_getPreferencesFilePath', None)
        if callable(getter):
            path = _filesystem_text(getter())
            if path and os.path.isabs(path):
                return os.path.join(os.path.dirname(path), 'grz_session_stats')
    base = environ.get('USERPROFILE')
    if base:
        return os.path.join(_filesystem_text(base), 'AppData', 'Roaming', 'grz_wot_session_stats')
    raise RuntimeError(message('runtime.data_dir'))


def _load_json_file(path):
    with io.open(native_data_path(path), 'rb') as handle:
        raw = handle.read(MAX_EXPECTED_BYTES + 1)
    if len(raw) > MAX_EXPECTED_BYTES:
        raise ValueError('JSON file exceeds size limit')
    try:
        value = json.loads(raw.decode('utf-8-sig'))
        check_json_depth(value)
        return value
    except RuntimeError:
        # Shared external-file boundary: decoder recursion must use each
        # caller's invalid-file fallback on both Python 2.7 and Python 3.
        raise ValueError('JSON decoder exceeded its nesting limit')


def _looks_like_expected(table):
    if not isinstance(table, dict):
        return False
    rows = table.get('data')
    if not isinstance(rows, list) or not rows:
        return False
    needed = ('IDNum', 'expDamage', 'expFrag', 'expSpot', 'expDef', 'expWinRate')
    try:
        return all(isinstance(row, dict) and all(key in row for key in needed)
                   and _integer(row['IDNum']) is not None
                   and all(_number(row[key]) is not None and row[key] > 0
                           for key in needed[1:]) for row in rows)
    except (TypeError, ValueError, OverflowError):
        return False


class GameAPI(object):
    """All imports with patch-sensitive paths live here and in views/footer."""

    def __init__(self):
        import BigWorld
        import BattleReplay
        from constants import ARENA_BONUS_TYPE, AUTH_REALM
        self.bw = BigWorld
        self.replays = BattleReplay
        self.events = None
        self.random_bonus_type = ARENA_BONUS_TYPE.REGULAR
        self.region = str(AUTH_REALM)
        self.keys = None
        self.input = None
        self.results_service = None
        self.event_bus = None
        self.bonus_event = None
        try:
            from PlayerEvents import g_playerEvents
            self.events = g_playerEvents
        except Exception:
            LOG.warning('Player events unavailable; result cache polling remains enabled.')
        # Keyboard/UI adapters are optional. Their removal must not disable
        # account identity, replay exclusion or the result collector.
        try:
            import Keys
            self.keys = Keys
        except Exception:
            LOG.warning('Keyboard constants unavailable; statistics collection remains enabled.')
        try:
            from gui import InputHandler
            self.input = InputHandler.g_instance
        except Exception:
            LOG.warning('Keyboard events unavailable; statistics collection remains enabled.')
        try:
            from helpers import dependency
            from skeletons.gui.battle_results import IBattleResultsService
            self.results_service = dependency.instance(IBattleResultsService)
        except Exception:
            LOG.warning('Posted-results integration unavailable; raw result events remain enabled.')
        try:
            from gui.shared import g_eventBus, events
            self.event_bus = g_eventBus
            self.bonus_event = events.LobbySimpleEvent.PREMIUM_XP_BONUS_CHANGED
        except Exception:
            LOG.warning('Post-battle XP bonus event unavailable; use Refresh after a bonus.')

    def exit_wait_menu_class(self):
        from gui.Scaleform.daapi.view.lobby.LobbyMenu import LobbyMenu
        return LobbyMenu

    def exit_wait_damage_source(self, arena_id):
        from gui.battle_control.battle_constants import PERSONAL_EFFICIENCY_TYPE
        from helpers import dependency
        from skeletons.gui.battle_session import IBattleSessionProvider

        avatar = self.player()
        if avatar is None or str(getattr(avatar, 'arenaUniqueID', '')) != arena_id:
            return None
        session = dependency.instance(IBattleSessionProvider)
        efficiency = session.shared.personalEfficiencyCtrl
        vehicle_state = session.shared.vehicleState
        own_vehicle = getattr(avatar, 'playerVehicleID', None)
        if (efficiency is None or vehicle_state is None or not own_vehicle or
                session.getArenaDP().getPlayerVehicleID() != own_vehicle):
            return None

        def damage():
            # The stock damage panel uses the same ownership check when
            # the user starts observing another player after destruction.
            if self.player() is avatar and vehicle_state.getControllingVehicleID() == own_vehicle:
                return efficiency.getTotalEfficiency(PERSONAL_EFFICIENCY_TYPE.DAMAGE)
            return None

        return efficiency.onTotalEfficiencyUpdated, damage

    def exit_wait_state(self):
        player = self.player()
        if player is None:
            return 'none', None, False
        if getattr(player, 'arena', None) is not None:
            return 'battle', id(player), False
        account = getattr(sys.modules.get('Account'), 'PlayerAccount', None)
        if account is None or not isinstance(player, account):
            return 'none', id(player), False
        stable = False
        try:
            from helpers import dependency
            from skeletons.gui.shared.utils import IHangarSpace
            space = dependency.instance(IHangarSpace)
            stable = space.spaceInited is True and space.getVehicleEntity() is not None
        except (ImportError, AttributeError, RuntimeError):
            pass
        if self.player() is not player:
            return 'none', None, False
        return 'account', id(player), bool(stable)

    def player(self):
        return self.bw.player()

    def is_replay(self):
        return bool(self.replays.isPlaying())

    def client_language(self):
        from helpers import getClientLanguage
        return getClientLanguage()

    def outcome_messages(self):
        from helpers import i18n
        return dict(('outcome.' + outcome, i18n.makeString('#battle_results:status/' + status))
                    for outcome, status in (('win', 'win'), ('loss', 'lose'), ('draw', 'tie')))

    def date_settings(self):
        from .date_locale import regional_date_settings
        language = self.client_language()
        try:
            from gui.shared.formatters import date_time
            from gui.impl.gen.view_models.constants.date_time_formats import DateTimeFormatsEnum
            return regional_date_settings(
                lambda stamp: date_time.getRegionalDateTime(stamp, DateTimeFormatsEnum.SHORTDATE),
                lambda stamp: date_time.getRegionalDateTime(stamp, DateTimeFormatsEnum.SHORTTIME),
                client_language=language,
                weekday_formatter=lambda stamp: date_time.getFormattedDateTime(stamp, '%a'),
                month_formatter=lambda stamp: date_time.getFormattedDateTime(stamp, '%B'))
        except (ImportError, AttributeError):
            return regional_date_settings(client_language=language)

    def in_battle(self):
        player = self.player()
        return player is not None and getattr(player, 'arena', None) is not None

    def account_dbid(self):
        player = self.player()
        if player is None:
            return None
        value = getattr(player, 'databaseID', None)
        if value:
            return int(value)
        try:
            from account_helpers import getAccountDatabaseID
            value = getAccountDatabaseID()
        except (ImportError, AttributeError, RuntimeError):
            value = None
        if not value and getattr(player, 'arena', None) is not None:
            record = player.arena.vehicles.get(getattr(player, 'playerVehicleID', None), {})
            value = record.get('accountDBID')
        return int(value) if value else None

    def battle_context(self):
        player = self.player()
        arena = getattr(player, 'arena', None)
        if arena is None or arena.bonusType != self.random_bonus_type:
            return None
        arena_id = getattr(player, 'arenaUniqueID', None)
        if not arena_id:
            return None
        vehicle_type = None
        try:
            vehicle = arena.vehicles.get(getattr(player, 'playerVehicleID', None), {})
            vehicle_type = _optional_attr(vehicle.get('vehicleType'), 'type')
        except Exception:
            pass
        # The arena identity and random mode are already verified. Optional
        # roster/descriptor/map data can arrive later or fail independently;
        # none may prevent the durable beginning used for result recovery.
        map_type = _optional_attr(arena, 'arenaType')
        context = {
            'arena_id': str(arena_id), 'started_at': arena_start(arena_id),
            'account_dbid': self.account_dbid(),
            'vehicle_id': _optional_attr(vehicle_type, 'compactDescr'),
            'vehicle_name': _optional_attr(vehicle_type, 'shortUserString') or
                            _optional_attr(vehicle_type, 'userString'),
            'vehicle_tier': _optional_attr(vehicle_type, 'level'),
            'vehicle_type': _optional_attr(vehicle_type, 'classTag'),
            'map_id': _optional_attr(map_type, 'geometryName'),
            'map_name': _optional_attr(map_type, 'name'), 'mode': 'random',
        }
        return context

    def active_crucible(self):
        from .battle_details import game_active_crucible
        return game_active_crucible()

    def mission_metadata(self, missions):
        from .battle_details import game_mission_metadata
        game_mission_metadata(missions)

    def vehicle_info(self, compact):
        from items.vehicles import getVehicleType
        vehicle = getVehicleType(compact)
        return {'name': getattr(vehicle, 'shortUserString', None) or vehicle.userString,
                'tier': vehicle.level, 'type': vehicle.classTag}

    def map_info(self, arena_type_id):
        import ArenaType
        arena = ArenaType.g_cache.get(arena_type_id)
        if arena is None:
            return {}
        return {'id': arena.geometryName, 'name': arena.name}

    def schedule(self, seconds, callback):
        return self.bw.callback(seconds, callback)

    def cancel(self, callback_id):
        self.bw.cancelCallback(callback_id)

    def key_down(self, key):
        return bool(self.bw.isKeyDown(key))

    def request_result(self, arena_id, callback):
        player = self.player()
        cache = getattr(player, 'battleResultsCache', None)
        if cache is None:
            return False
        cache.get(int(arena_id), callback)
        return True

    def result_cache(self):
        return getattr(self.player(), 'battleResultsCache', None)

    def battle_summary_source(self):
        from chat_shared import SYS_MESSAGE_TYPE
        from messenger.proto.events import g_messengerEvents
        return g_messengerEvents.serviceChannel.onChatMessageReceived, SYS_MESSAGE_TYPE.battleResults.index()

    def result_status(self, code):
        import AccountCommands
        for name, status in (('RES_COOLDOWN', 'cooldown'),
                             ('RES_RATE_LIMIT_COOLDOWN', 'rate_limited'),
                             ('RES_NON_PLAYER', 'not_ready'),
                             ('RES_CENTER_DISCONNECTED', 'disconnected'),
                             ('RES_NOT_AVAILABLE', 'unavailable'),
                             ('RES_WRONG_ARGS', 'rejected')):
            if getattr(AccountCommands, name, None) == code:
                return status
        return 'not_returned'

    def posted_bundle(self, arena_id):
        service = self.results_service
        if service is None or not service.areResultsPosted(int(arena_id)):
            return None
        controller = service.getStatsCtrl(int(arena_id))
        return controller.getResults() if controller is not None else None

    def load_expected(self, data_dir):
        override = os.path.join(native_data_path(data_dir), 'wn8exp.json')
        if os.path.isfile(override):
            try:
                table = _load_json_file(override)
                if not _looks_like_expected(table):
                    raise ValueError('invalid expected-table schema')
                return table
            except (IOError, OSError, ValueError, TypeError):
                LOG.warning('Invalid local WN8 expected table; bundled table will be used.')
        import ResMgr
        section = ResMgr.openSection('grz_session_stats/wn8exp.json')
        if section is None:
            raise RuntimeError(message('runtime.wn8_missing'))
        raw = section.asBinary
        if isinstance(raw, bytes):
            raw = raw.decode('utf-8-sig')
        table = json.loads(raw)
        check_json_depth(table)
        if not _looks_like_expected(table):
            raise ValueError(message('runtime.wn8_invalid'))
        return table

    def notify(self, message):
        try:
            from gui import SystemMessages
            # Catalogs contain plain text. Native notifications support markup,
            # so escape at this final boundary, including user-edited messages.
            message = message.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            SystemMessages.pushMessage(message, type=SystemMessages.SM_TYPE.Warning)
            return True
        except Exception:
            LOG.error('Could not display the local mod status message.')
            return False


class Runtime(object):
    def __init__(self, api=None, service_factory=None, data_dir=None,
                 expected_table=None, now=None, window=None, footer_installer=None,
                 appearance_path=None, installation_dir=None, deferred_loading=True,
                 postbattle_installer=None):
        self.api = api
        self.service_factory = service_factory
        self._deferred_loading = deferred_loading
        self._load_id = None
        self._load_callback = None
        self._load_cursor = 0
        self._refresh_after_reload = None
        self.data_dir = data_dir
        self.expected_table = expected_table
        self.now = now or time.time
        self.window = window
        self.footer_installer = footer_installer
        self.footer_handle = None
        self.postbattle_installer = postbattle_installer
        self.postbattle_handle = None
        self._postbattle_refreshing = False
        self._postbattle_queries = {}
        self._appearance_override_path = appearance_path
        self.appearance_path = None
        self._appearance_config = None
        self._presentation = {'panel_css': '', 'footer_css': '', 'scroll_speed': 1.0}
        self._window_settings_result = None
        self._panel_update = None
        self._graph_job = None
        self.services = {}
        self.active_service = None
        self.active_key = None
        self.contexts = {}
        self._queued_crucible = None
        self.recent = {}
        self._metadata_cursor = {}
        self.retries = {}
        self.inflight = {}
        self.subscriptions = []
        self._tick_id = None
        self._tick_callback = None
        self._tick_delay = None
        self._bonus_callback_id = None
        self.running = False
        self.last_error = None
        self._hotkey_held = False
        self.config = dict(DEFAULT_LOCAL_CONFIG)
        self._hotkey = None
        self.compatibility_warnings = {}
        self._diagnostics = set()
        self._lifecycle = None
        self._bonus_subscription = None
        self._bonus_account_key = None
        self._processing = {}
        self._observed_arenas = set()
        self._started_at = None
        self._cache_observer = None
        self._recovery_states = {}
        self._recovery_details = {}
        self._recovery_stores = {}
        self._recovery_pause = {}
        self._recovery_responses = {}
        self._posted_recovery_cursor = None
        self._summary_message_type = None
        self._received_summaries = OrderedDict()
        self._recovery_live_streak = 0
        self._retry_target = None
        self._retry_selection = None
        self._recovery_dirty = False
        self._instance_tab_enabled = False
        self._instance_session = None
        self._pending_installation_backfill = set()
        self._installation_dir = installation_dir
        self._combat_intake = None
        self._combat_beginnings = {}
        self._combat_diagnostics = []
        self._combat_installation = None
        self._combat_binding_pending = False
        self._footer_activity = None
        self._log_handle = None
        self.log_path = None
        self._log_error = None
        self._log_notice_sent = False
        self._log_notice_after = 0
        self.monitor = ResultMonitor(self.now)
        self._localizer = Localizer()
        self._exit_wait = None

    def _notify(self, value):
        return self.api.notify(self._localizer.translate(value))

    def _start_log(self):
        if self._log_handle is not None or self.data_dir is None:
            return
        try:
            from .diagnostics import start_logging
            self._log_handle = start_logging(self.data_dir, defer=self._defer_log_flush)
            self.log_path = self._log_handle.path
            self._log_error = self._log_handle.error
        except Exception:
            self._log_error = message('runtime.log_unavailable')
            LOG.exception('Could not initialize the dedicated mod log.')

    def _defer_log_flush(self):
        return self.api is not None and self.api.in_battle()

    def _service_diagnostics(self):
        try:
            if self.running and self.api.in_battle():
                return
            self._service_diagnostics_impl()
        except Exception:
            self._warn_once('diagnostics',
                            message('runtime.diagnostics'),
                            exception=True)

    def _service_diagnostics_impl(self):
        handle = self._log_handle
        if handle is not None:
            handle.flush()
            self._log_error = handle.error if not handle.ok else None
        self.monitor.log_path = self.log_path if handle is not None and handle.ok else None
        if self._log_error:
            self._warn_once('logging',
                            message('runtime.log_failed'))
        else:
            self.compatibility_warnings.pop('logging', None)
        if (not self.running or self.active_service is None or
                self.api.is_replay() or self.api.in_battle()):
            return
        if self._log_error and not self._log_notice_sent and self.now() >= self._log_notice_after:
            self._log_notice_after = self.now() + 60
            try:
                self._log_notice_sent = self._notify(
                    message('runtime.log_notice')) is not False
            except Exception:
                pass
        self.monitor.flush_notice(self._notify, escape=False)

    def _pending_activity(self):
        if not self.running or self.active_service is None or self.api.is_replay():
            return set(), set()
        pending = set(str(value) for value in self.active_service.pending_arena_ids())
        # Restored incomplete records remain recoverable ledger data, but do
        # not imply that this client has played a battle and is still waiting.
        waiting = set(arena_id for arena_id in pending
                      if (self.active_key, arena_id) in self._observed_arenas)
        return pending, waiting

    def activity_status(self):
        if not self.running or self.active_service is None or self.api.is_replay():
            return (0, False)
        unused_pending, waiting = self._pending_activity()
        # A battle still being played is not a result waiting in the garage.
        # Leaving it early makes it pending until WoT delivers the final result.
        if self.api.in_battle():
            context = self.api.battle_context()
            if isinstance(context, dict):
                waiting.discard(str(context.get('arena_id', '')))
        processing = (getattr(self.active_service, 'loading', False) or
                      self._processing.get(self.active_key, 0) > 0 or
                      (self._bonus_callback_id is not None and self._bonus_account_key == self.active_key))
        return (len(waiting), bool(processing))

    def _publish_activity(self):
        if self.running and self.api.in_battle():
            return
        if self._recovery_dirty:
            self._window_call('refresh')
        self._publish_appearance()
        self._publish_postbattle()
        try:
            state = self.activity_status()
            handle = self.footer_handle
            setter = getattr(handle, 'set_activity', None)
            if not callable(setter):
                return
            marker = (id(handle), state)
            # The child model deduplicates actual native updates. Reapplying a
            # state lets a child recover after one transient model-write error.
            setter(*state)
            if marker != self._footer_activity:
                self._footer_activity = marker
                LOG.info('Result activity: pending=%s processing=%s', state[0], state[1])
        except Exception:
            self._warn_once('footer:activity', 'Pending-result indicator is unavailable.',
                            exception=True, visible=False)

    def _publish_postbattle(self):
        if self.postbattle_handle is None or self._postbattle_refreshing:
            return
        self._postbattle_refreshing = True
        try:
            language_setter = getattr(self.postbattle_handle, 'set_language', None)
            if callable(language_setter):
                keys = ('metric.wn8', 'format.thousands', 'format.missing',
                        'footer.processing', 'coverage.wn8.battle')
                language_setter(dict((key, self._localizer.messages[key]) for key in keys))
            self.postbattle_handle.refresh()
        except Exception:
            self._warn_once('postbattle:refresh', 'Battle-result WN8 display is unavailable.', visible=False)
        finally:
            self._postbattle_refreshing = False

    def result_rating(self, arena_id, account_key=None):
        """Resolve the displayed result, never the newest or aggregate rating.

        Account identifiers stay inside the Python adapter. The child model
        publishes only the display state and rating. A missing result gets a
        bounded grace period; later successful deliveries can still replace it.
        """
        answer = {'account_key': account_key, 'state': 'unavailable', 'value': None}
        if isinstance(arena_id, (text_type, bytes)) and len(arena_id) > 24:
            return answer
        number = _integer(arena_id)
        if number is None or number > 18446744073709551615 or not self.running:
            return answer
        identifier = str(number)
        try:
            if self.api.is_replay():
                return answer
            context = self._capture_cache_request()
        except Exception:
            self._warn_once('postbattle:account', 'Battle-result account context is unavailable.', visible=False)
            return answer
        if context is None:
            if account_key is not None:
                return answer
            key = (None, identifier)
            service = None
        else:
            unused_lifecycle, active_key, service = context
            if account_key is not None and account_key != active_key:
                return answer
            answer['account_key'] = active_key
            key = (active_key, identifier)
        lookup = getattr(service, 'battle_rating', None)
        if service is not None and not callable(lookup):
            return answer
        try:
            rating = lookup(identifier) if callable(lookup) else {'status': 'pending'}
            value = _number(rating.get('wn8'))
            if rating.get('status') == 'ready' and value is not None:
                self._postbattle_queries.pop(key, None)
                answer.update(state='ready', value=value)
                return answer
            if service is not None and not getattr(service, 'loading', False):
                if not getattr(service, 'ready', True) or not getattr(service.expected_table, 'values', None):
                    return answer
                known = service.result_context(identifier)
                if rating.get('status') == 'unavailable' and known:
                    return answer
            now = self.now()
            if key not in self._postbattle_queries:
                if len(self._postbattle_queries) >= 128:
                    oldest = min(self._postbattle_queries, key=lambda item: self._postbattle_queries[item]['started'])
                    self._postbattle_queries.pop(oldest, None)
                self._postbattle_queries[key] = {'started': now, 'attempted': False}
            query = self._postbattle_queries[key]
            if now < query['started']:
                query['started'] = now
            # Opening an already-posted historical result may not trigger a
            # cache event again. Reuse its native controller once; this issues
            # no network request and cannot interfere with the stock reader.
            if (service is not None and not query['attempted'] and
                    not getattr(service, 'loading', False) and not self._processing.get(key[0], 0)):
                bundle = self.api.posted_bundle(identifier)
                raw = getattr(bundle, 'results', None)
                if isinstance(raw, dict) and str(raw.get('arenaUniqueID')) == identifier:
                    query['attempted'] = True
                    if self._capture_cache_request() != context:
                        return answer
                    self._process(raw, key[0], service, getattr(bundle, 'reusable', None), source='postbattle')
                    if self._capture_cache_request() != context:
                        return answer
                    rating = lookup(identifier)
                    value = _number(rating.get('wn8'))
                    if rating.get('status') == 'ready' and value is not None:
                        self._postbattle_queries.pop(key, None)
                        answer.update(state='ready', value=value)
                        return answer
                    if rating.get('status') == 'unavailable':
                        return answer
            if now - query['started'] < RESULT_RATING_WAIT_SECONDS:
                answer['state'] = 'pending'
        except Exception:
            self._warn_once('postbattle:lookup', 'Battle-result WN8 lookup is unavailable.', visible=False)
        return answer

    def _client_language(self):
        try:
            getter = getattr(self.api, 'client_language', None)
            return getter() if callable(getter) else None
        except Exception:
            LOG.warning('I18N client language unavailable; using configured or English translations.')
            return None

    def _outcome_messages(self):
        try:
            getter = getattr(self.api, 'outcome_messages', None)
            return getter() if callable(getter) else None
        except Exception:
            # Optional game labels must not disable configuration or collection.
            return None

    def _date_settings(self):
        try:
            getter = getattr(self.api, 'date_settings', None)
            return getter() if callable(getter) else None
        except Exception:
            return None

    def _load_appearance(self, window_settings_only=False):
        # Read on start, opening, explicit Refresh and after a settings save.
        try:
            from .appearance import load_config, build_presentation
            from .config_path import prepare_config_path
            path = self._appearance_override_path
            if path is None:
                path = prepare_config_path()
            self.appearance_path = path
            config = load_config(path)
            if (window_settings_only and self._appearance_config is not None and
                    all(config[key] == self._appearance_config.get(key) for key in config if key != 'window')):
                self._appearance_config = config
                self._presentation['window_settings'] = dict(config['window'])
                self._presentation['window_settings_result'] = dict(self._window_settings_result)
                return True
            from .date_locale import resolve_date_settings
            client_language = self._client_language()
            self._localizer = Localizer(config['language'],
                                        client_language=client_language,
                                        native_messages=self._outcome_messages(),
                                        date_settings=resolve_date_settings(
                                            client_language or config['language'], self._date_settings(), config['date_time']))
            self._presentation = build_presentation(config)
            self._instance_tab_enabled = config['sessions']['instance_tab']
            self._appearance_config = config
        except Exception:
            # An unavailable optional configuration layer cannot stop result
            # collection. Static styles and the original wheel step remain.
            self._presentation = {'panel_css': '', 'footer_css': '', 'scroll_speed': 1.0}
            self._appearance_config = None
            self._instance_tab_enabled = False
            from .date_locale import resolve_date_settings
            client_language = self._client_language()
            self._localizer = Localizer('auto', client_language=client_language,
                                        date_settings=resolve_date_settings(client_language, self._date_settings()))
            LOG.exception('CONFIG appearance unavailable; built-in styles and scrolling remain active.')
        if not self._instance_tab_enabled:
            self.compatibility_warnings.pop('installation:identity', None)
        if self._window_settings_result is not None:
            self._presentation['window_settings_result'] = dict(self._window_settings_result)
        if self.running and self.active_service is not None:
            self._ensure_installation_session()
        self._publish_appearance()
        return False

    def _publish_appearance(self):
        if not self.running:
            return
        try:
            language_setter = getattr(self.footer_handle, 'set_language', None)
            if callable(language_setter):
                language_setter(self._localizer.footer_labels())
        except Exception:
            self._warn_once('footer:language', 'I18N footer language update unavailable.',
                            exception=True, visible=False)
        try:
            setter = getattr(self.footer_handle, 'set_appearance', None)
            if callable(setter):
                # The native child deduplicates successful writes. Reapplying
                # permits recovery after a transient model transaction error.
                setter(self._presentation.get('footer_css', ''))
        except Exception:
            self._warn_once('footer:appearance', 'CONFIG footer appearance update unavailable.',
                            exception=True, visible=False)

    def _warn_once(self, key, message, exception=False, visible=True):
        if visible:
            self.compatibility_warnings[key] = message
        if key not in self._diagnostics:
            self._diagnostics.add(key)
            LOG.warning('Compatibility [%s]: %s', key, message, exc_info=exception)

    def _guard(self, callback, name):
        # A client may reject unsubscribe/cancel after an API change. Keep old
        # handlers inert even if this Runtime is stopped and started again.
        lifecycle = self._lifecycle

        def guarded(*args, **kwargs):
            if not guarded._grz_enabled or not self.running or self._lifecycle is not lifecycle:
                return
            try:
                return callback(*args, **kwargs)
            except Exception:
                self._warn_once('callback:' + name,
                                message('runtime.events'),
                                exception=True)
                if name in ('onBattleResultsReceived', 'onResultPosted', 'bonus', 'bonus_timer'):
                    self.monitor.fault('callback_contract', name, 'supported result callback', 'exception')
                    self._service_diagnostics()
        guarded._grz_enabled = True
        return guarded

    def _ensure_window(self):
        if self.window is None:
            try:
                from .views import StatsWindow
                self.window = StatsWindow(self.snapshot, self.on_action)
            except Exception:
                self._warn_once('window:init',
                                message('runtime.panel'),
                                exception=True)
                return False
        self.compatibility_warnings.pop('window:init', None)
        return True

    def _window_call(self, method, *args):
        if self.window is None:
            return False
        try:
            result = getattr(self.window, method)(*args)
            if method == 'refresh' and result is not False:
                self._recovery_dirty = False
            self.compatibility_warnings.pop('window:' + method, None)
            return result
        except Exception:
            self._warn_once('window:' + method,
                            message('runtime.panel_update'),
                            exception=True)
            return False

    def _retire_footer(self):
        handle = self.footer_handle
        if handle is None:
            return True
        try:
            if handle.uninstall() is False:
                return False
        except Exception:
            self._warn_once('footer:stop', 'Could not remove optional footer integration.',
                            exception=True, visible=False)
            return False
        self.footer_handle = None
        return True

    def _retire_postbattle(self):
        if self.postbattle_handle is None:
            return True
        try:
            if self.postbattle_handle.uninstall() is False:
                return False
        except Exception:
            self._warn_once('postbattle:stop', 'Could not remove the optional result WN8 display.', visible=False)
            return False
        self.postbattle_handle = None
        return True

    def _cancel_timer(self, callback_id, callback):
        if callback is not None:
            # The engine can retain the callback even if cancellation fails.
            callback._grz_enabled = False
        if callback_id is not None:
            try:
                self.api.cancel(callback_id)
            except Exception:
                pass

    def _schedule_tick(self, combat=False):
        if not self.running:
            return
        delay = COMBAT_TICK_SECONDS if combat or self.api.in_battle() else TICK_SECONDS
        if self._tick_id is not None:
            if self._tick_delay == delay:
                return
            self._cancel_timer(self._tick_id, self._tick_callback)
            self._tick_id = self._tick_callback = None
        callback = self._guard(self._tick, 'tick')
        try:
            self._tick_id = self.api.schedule(delay, callback)
            self._tick_callback, self._tick_delay = callback, delay
            self.compatibility_warnings.pop('timer:results', None)
        except Exception:
            callback._grz_enabled = False
            self._warn_once('timer:results', message('runtime.polling'), exception=True)

    def start(self):
        if self.running:
            return
        if self.data_dir is None:
            try:
                self.data_dir = resolve_data_dir()
            except RuntimeError:
                pass
        self._start_log()
        self.api = self.api or GameAPI()
        self.services = dict((key, value) for key, value in self.services.items() if not getattr(value, '_closed', False))
        if self.active_key not in self.services:
            self.active_key, self.active_service = None, None
        if self._instance_session and getattr(self._instance_session.service, '_closed', False):
            self._instance_session = None
        if self.service_factory is None:
            from .core import StatsService
            self.service_factory = lambda *args, **kwargs: StatsService(
                *args, deferred=self._deferred_loading, timeline_enabled=True, **kwargs)
        if self.data_dir is None:
            self.data_dir = resolve_data_dir(self.api.bw)
            self._start_log()
        from .config_path import find_installation_root
        from .sessions import installation_key
        self._combat_installation = None
        self._combat_binding_pending = False
        try:
            self._installation_dir = self._installation_dir or find_installation_root()
            if self._installation_dir is not None:
                self._combat_installation = installation_key(self._installation_dir)
        except (ValueError, OSError, TypeError):
            pass  # Account results must survive an unavailable optional installation identity.
        self._combat_intake = CombatIntake(self.data_dir, LAUNCH_ID)
        self._combat_beginnings.clear()
        self._combat_diagnostics = []
        self._load_appearance()
        # Each lifecycle starts from defaults; a rejected replacement file
        # must not silently retain preferences from an earlier start.
        self.config = dict(DEFAULT_LOCAL_CONFIG)
        try:
            cfg_file = os.path.join(native_data_path(self.data_dir), 'config.json')
            if os.path.isfile(cfg_file):
                cfg = _load_json_file(cfg_file)
                if not isinstance(cfg, dict):
                    raise ValueError('invalid local configuration root')
                if 'hotkey' in cfg:
                    if isinstance(cfg['hotkey'], text_type) and len(cfg['hotkey']) <= 64:
                        self.config['hotkey'] = cfg['hotkey']
                    else:
                        LOG.warning('Invalid local hotkey preference; default will be used.')
                if 'footer_button' in cfg:
                    if type(cfg['footer_button']) is bool:
                        self.config['footer_button'] = cfg['footer_button']
                    else:
                        LOG.warning('Invalid local footer preference; default will be used.')
        except (IOError, OSError, ValueError, TypeError):
            LOG.warning('Invalid local configuration; defaults will be used.')
        if self.expected_table is None:
            try:
                self.expected_table = self.api.load_expected(self.data_dir)
            except Exception:
                self.expected_table = {}
                self.last_error = message('runtime.wn8_load')
                LOG.exception('WN8 table load failed.')
        self.running = True
        self._lifecycle = object()
        bigworld = getattr(self.api, 'bw', None)
        if callable(getattr(bigworld, 'quit', None)):
            try:
                from .exit_wait_runtime import ExitWaitRuntime
                self._exit_wait = ExitWaitRuntime(self, LAUNCH_ID)
                self._exit_wait.ensure()
            except Exception as error:
                self._warn_once('exit_wait', 'Could not initialize the battle-result exit dialog: %s'
                                % type(error).__name__, visible=False)
        elif bigworld is not None:
            LOG.warning('Exit wait hooks: native=False menu=False error=quit_unavailable')
        self._started_at = self.now()
        self._observed_arenas.clear()
        self._queued_crucible = None
        self._recovery_states.clear()
        self._recovery_details.clear()
        self._recovery_stores.clear()
        self._recovery_pause.clear()
        self._recovery_responses.clear()
        self._posted_recovery_cursor = None
        self._summary_message_type = None
        self._received_summaries.clear()
        self._recovery_live_streak = 0
        self._retry_target = None
        self._retry_selection = None
        self._recovery_dirty = False
        self.retries.clear()
        self.compatibility_warnings.clear()
        self._diagnostics.clear()
        self._hotkey_held = False
        self._processing.clear()
        self._footer_activity = None
        self._postbattle_queries.clear()
        self._bonus_account_key = None
        self._log_notice_sent = False
        self._log_notice_after = 0
        self.monitor = ResultMonitor(self.now, self.log_path)
        self._hotkey = self._parse_hotkey(self.config['hotkey'])
        self._ensure_window()
        handlers = (
            ('onAccountBecomePlayer', self._on_account),
            ('onAccountShowGUI', self._on_account),
            ('onClientSynchronize', self._on_account),
            ('onArenaCreated', self._on_arena_created),
            ('onAvatarReady', self._on_avatar),
            ('onAvatarBecomePlayer', self._on_avatar_become_player),
            ('onAccountBecomeNonPlayer', self._close_for_battle),
            ('onBattleResultsReceived', self._on_results),
        )
        player_events = getattr(self.api, 'events', None)
        raw_results = False
        for name, handler in handlers:
            ready = self._subscribe(getattr(player_events, name, None), handler, name)
            if name == 'onBattleResultsReceived':
                raw_results = ready
        if not raw_results:
            self._warn_once('results:raw',
                            message('runtime.direct'))
        input_handler = getattr(self.api, 'input', None)
        key_down = key_up = False
        if self._hotkey is not None:
            key_down = self._subscribe(getattr(input_handler, 'onKeyDown', None), self._on_key_down, 'onKeyDown')
            key_up = self._subscribe(getattr(input_handler, 'onKeyUp', None), self._on_key_up, 'onKeyUp')
        if not key_down or not key_up:
            self._hotkey = None
            self._warn_once('keyboard', message('runtime.hotkey'))
        service = getattr(self.api, 'results_service', None)
        posted_results = self._subscribe(getattr(service, 'onResultPosted', None), self._on_posted, 'onResultPosted', optional=True)
        if not posted_results:
            self._warn_once('results:posted',
                            message('runtime.posted'))
        summary_source = getattr(self.api, 'battle_summary_source', None)
        if callable(summary_source):
            try:
                event, message_type = summary_source()
                if message_type is not None and self._subscribe(
                        event, self._on_battle_summary, 'battle_summary', optional=True):
                    self._summary_message_type = message_type
            except (AttributeError, ImportError, RuntimeError, TypeError):
                self._warn_once('results:summary', 'Optional battle summary event unavailable.', visible=False)
        if service is None:
            self._warn_once('results:bonus',
                            message('runtime.bonus'))
        bus = getattr(self.api, 'event_bus', None)
        bonus_event = getattr(self.api, 'bonus_event', None)
        bonus_callback = self._guard(self._on_bonus, 'bonus')
        if bus is not None and bonus_event is not None:
            try:
                bus.addListener(bonus_event, bonus_callback)
                self._bonus_subscription = (bus, bonus_event, bonus_callback)
            except Exception:
                bonus_callback._grz_enabled = False
                try:
                    bus.removeListener(bonus_event, bonus_callback)
                except Exception:
                    pass
                self._warn_once('event:bonus',
                                message('runtime.bonus_refresh'),
                                exception=True)
        else:
            self._warn_once('event:bonus',
                            message('runtime.bonus_refresh'))
        footer_released = self._retire_footer()
        if footer_released and self.config.get('footer_button', True):
            try:
                if self.footer_installer is None:
                    from .footer import install
                    self.footer_installer = install
                self.footer_handle = self.footer_installer(self.open_window)
                if self.footer_handle is None:
                    LOG.warning('Footer button unavailable; configured keyboard shortcut remains active.')
            except Exception:
                LOG.exception('Footer button unavailable; configured keyboard shortcut remains active.')
        if self._retire_postbattle():
            try:
                if self.postbattle_installer is None:
                    from .postbattle import install
                    self.postbattle_installer = install
                lifecycle = self._lifecycle

                def result_provider(arena_id, account_key=None):
                    if not self.running or self._lifecycle is not lifecycle or self.api.in_battle():
                        return {'account_key': account_key, 'state': 'unavailable', 'value': None}
                    return self.result_rating(arena_id, account_key)

                self.postbattle_handle = self.postbattle_installer(result_provider)
            except Exception:
                self._warn_once('postbattle:install', 'Optional battle-result WN8 display is unavailable.', visible=False)
        self._on_account()
        self._guard(self._on_avatar, 'initial_arena')()
        self._publish_activity()
        self._service_diagnostics()
        LOG.info('GRZ Session Stats %s initialized; target WoT PC EU 2.4.1.', VERSION)

    def _subscribe(self, event, callback, name, optional=False):
        if event is None:
            if not optional:
                self._warn_once('subscribe:' + name, 'Client event unavailable: ' + name, visible=False)
            return False
        guarded = self._guard(callback, name)
        try:
            event += guarded
        except Exception:
            guarded._grz_enabled = False
            try:
                event -= guarded
            except Exception:
                pass
            self._warn_once('subscribe:' + name, 'Client event subscription failed: ' + name,
                            exception=True, visible=False)
            return False
        self.subscriptions.append((event, guarded))
        return True

    def stop(self):
        self._graph_job = None
        exit_wait, self._exit_wait = self._exit_wait, None
        if exit_wait is not None:
            try:
                exit_wait.close()
            except Exception:
                LOG.warning('Could not release the battle-result exit dialog.')
        self.running = False
        self._lifecycle = None
        self._flush_recovery_responses()
        self._flush_battle_summaries()
        if self._combat_intake is not None:
            # Shutdown is the last opportunity to publish queued captures,
            # including when the launcher is exiting directly from a battle.
            self._bind_combat_installation()
            self._combat_intake.close(wait=True)
            if self._combat_intake.failed:
                self._warn_once('combat_capture', message('storage.failed'))
            self._combat_intake = None
        self._close_cache_observer()
        self._hotkey_held = False
        self._processing.clear()
        self._bonus_account_key = None
        self._refresh_after_reload = None
        self._pending_installation_backfill.clear()
        self._publish_activity()
        for service in list(self.services.values()) + ([self._instance_session.service] if self._instance_session else []):
            cancel_timeline = getattr(service, 'cancel_timeline', None)
            if callable(cancel_timeline):
                cancel_timeline()
            if getattr(service, 'loading', False) or getattr(service, 'history_reloading', False):
                service.cancel_loading()
        for callback_id in (self._tick_id, self._bonus_callback_id, self._load_id):
            if callback_id is not None:
                try:
                    self.api.cancel(callback_id)
                except Exception:
                    pass
        self._tick_id = self._bonus_callback_id = self._load_id = None
        while self.subscriptions:
            event, callback = self.subscriptions.pop()
            try:
                event -= callback
            except Exception:
                self._warn_once('unsubscribe', 'Client event removal failed; retained callbacks are inactive.', visible=False)
        if self._bonus_subscription is not None:
            bus, bonus_event, bonus_callback = self._bonus_subscription
            self._bonus_subscription = None
            try:
                bus.removeListener(bonus_event, bonus_callback)
            except Exception:
                LOG.warning('Could not remove XP event subscription.')
        self._window_call('close')
        self._retire_footer()
        self._retire_postbattle()
        self._postbattle_queries.clear()
        self.inflight.clear()
        if self._log_handle is not None:
            handle = self._log_handle
            self._log_handle = None
            try:
                LOG.info('GRZ Session Stats %s stopped.', VERSION)
                handle.close()
            except Exception:
                LOG.warning('Could not close the dedicated mod log.')

    def cleanup_complete(self):
        if self.footer_handle is not None or self.postbattle_handle is not None:
            return False
        try:
            return self.window is None or not self.window.is_open()
        except Exception:
            # An unreadable native handle is not confirmation of release.
            return False

    def _ensure_service(self):
        if not self.running or self.api.is_replay():
            return None
        dbid = self.api.account_dbid()
        if not dbid:
            return None
        key = '{0}:{1}'.format(self.api.region, int(dbid))
        if key != self.active_key:
            self._graph_job = None
            self._window_call('close')
            if key not in self.services:
                self.services[key] = self.service_factory(self.data_dir, key, LAUNCH_ID,
                                                         self.expected_table, now=self.now)
                if self._combat_intake is not None:
                    self.services[key].capture_clock_domain = self._combat_intake.clock_domain
                restored = len(self.services[key].pending_arena_ids())
                if restored:
                    LOG.info('Restored incomplete results: count=%s; background recovery remains active.', restored)
            self.active_key = key
            self.active_service = self.services[key]
            self._retry_target = self._retry_selection = None
            self._recovery_live_streak = 0
            self._posted_recovery_cursor = None
            self._ensure_recovery(key)
            self._publish_activity()
        self._ensure_cache_observer()
        self._ensure_installation_session()
        self._schedule_loading()
        return self.active_service

    def _loading_services(self):
        services = list(self.services.values())
        if self._instance_session is not None:
            services.append(self._instance_session.service)
        return [service for service in services if getattr(service, 'loading', False) or
                getattr(service, 'history_reloading', False) or getattr(service, 'timeline_loading', False)]

    def _ensure_current_history(self, service):
        if service.refresh_capture_history(deferred=True):
            return True
        if service.history_reloading:
            self._schedule_loading()
        return False

    def _schedule_loading(self):
        if (not self.running or self._load_id is not None or self.api.in_battle() or
                not (self._loading_services() or self._graph_job is not None)):
            return
        callback = self._guard(self._advance_loading, 'history_loading')
        try:
            self._load_id = self.api.schedule(0.01, callback)
            self._load_callback = callback
            self.compatibility_warnings.pop('timer:loading', None)
        except Exception:
            callback._grz_enabled = False
            self._warn_once('timer:loading', message('core.loading_timer'))

    def _advance_loading(self):
        self._load_id = self._load_callback = None
        if not self.running or self.api.in_battle():
            return
        try:
            services = self._loading_services()
            if services:
                service = services[self._load_cursor % len(services)]
                self._load_cursor += 1
                history = service.loading
                reload = getattr(service, 'history_reloading', False)
                if history:
                    service.advance_loading()
                elif reload:
                    if not service.advance_history_reload():
                        self._finish_history_reload(service)
                else:
                    service.advance_timeline()
                if (not service.loading and not getattr(service, 'history_reloading', False) and
                        not getattr(service, 'timeline_loading', False)):
                    if history and service.ready and self._instance_session is not None:
                        for account_key, account_service in self.services.items():
                            if account_service is service:
                                self._backfill_installation(account_key, service)
                                break
                    self._window_call('refresh')
                    self._publish_activity()
                    self._service_diagnostics()
                    return
            self._advance_graph()
        finally:
            self._schedule_loading()

    def _finish_history_reload(self, service):
        if not service.last_error:
            if self._instance_session is not None and service is self._instance_session.service:
                for account_key in list(self._pending_installation_backfill):
                    self._backfill_installation(account_key, self.services[account_key])
            self._drain_combat_intake()
        if self._refresh_after_reload is service and not service.history_reloading:
            self._refresh_after_reload = None
            if service is self.active_service and not service.last_error:
                self._refresh_pending_results(service)

    def _ensure_installation_session(self):
        if self._instance_session is not None:
            return self._instance_session
        if not self.running or self.active_service is None:
            return None
        try:
            from .config_path import find_installation_root
            from .sessions import InstallationSession
            root = self._installation_dir or find_installation_root()
            if root is None:
                raise ValueError('Installation root unavailable.')
            self._instance_session = InstallationSession(self.data_dir, root, LAUNCH_ID,
                                                        self.expected_table, self.now, self._started_at,
                                                        deferred=self._deferred_loading)
            if self._combat_intake is not None:
                self._instance_session.service.capture_clock_domain = self._combat_intake.clock_domain
            self._installation_dir = root
            if self._combat_installation is None and self._combat_intake is not None:
                self._combat_installation = self._instance_session.service.account_key
                self._combat_binding_pending = True
                if not self.api.in_battle():
                    self._bind_combat_installation()
            # Only this process's records have known installation provenance.
            # Account archives from previous processes must not be guessed in.
            for account_key, service in self.services.items():
                self._backfill_installation(account_key, service)
            self.compatibility_warnings.pop('installation:identity', None)
        except Exception:
            self._warn_once('installation:identity',
                            message('installation.unavailable'),
                            visible=self._instance_tab_enabled)
        return self._instance_session

    def _backfill_installation(self, account_key, service):
        # Loading services expose durable live beginnings immediately. Retry
        # once they become ready to include results received before discovery.
        self._pending_installation_backfill.discard(account_key)
        target = self._instance_session.service
        for record in service.launch_records():
            self._record_installation(account_key, record)
            if record.get('_result_seen') and not target.history_reloading:
                self._record_installation(account_key, record, is_result=True)
            if target.history_reloading:
                self._pending_installation_backfill.add(account_key)
                break

    def _record_installation(self, account_key, record, is_result=False, before_commit=None):
        """Return None for a failed attempt, including a lost write race."""
        session = self._ensure_installation_session()
        if session is None:
            return None if self._combat_installation is not None else False
        try:
            if not self._ensure_current_history(session.service):
                if session.service.history_reloading:
                    return None
                raise StorageError(message('installation.save'))
            session.service.last_error = None
            if is_result:
                observed = (account_key, str(record['arena_id'])) in self._observed_arenas
                changed = session.result(account_key, record, allow_new=observed, before_commit=before_commit)
            else:
                changed = session.begin(account_key, record)
            if session.service.last_error:
                raise RuntimeError('Installation ledger write failed.')
            self.compatibility_warnings.pop('installation:storage', None)
            return changed
        except Exception:
            self._warn_once('installation:storage',
                            message('installation.save'))
            return None

    def _close_cache_observer(self):
        observer = self._cache_observer
        self._cache_observer = None
        if observer is not None:
            try:
                observer.close()
            except Exception:
                self._warn_once('results:observer_cleanup', 'Optional result observer cleanup failed.', visible=False)

    def _ensure_cache_observer(self):
        getter = getattr(self.api, 'result_cache', None)
        if not callable(getter):
            return
        try:
            cache = getter()
            # Avatar/player transitions can temporarily hide the repository's
            # cache while a legitimate earlier request is still returning.
            if cache is None:
                return
            if self._cache_observer is not None and self._cache_observer.cache is cache:
                return
            self._close_cache_observer()
            if cache is not None:
                from .cache_observer import CacheObserver
                self._cache_observer = CacheObserver(cache, self._capture_cache_request,
                                                     self._consume_observed_cache)
                self.compatibility_warnings.pop('results:observer', None)
        except Exception:
            self._warn_once('results:observer',
                            message('runtime.observer'))

    def _capture_cache_request(self):
        if not self.running or self.active_service is None or self.api.is_replay():
            return None
        dbid = self.api.account_dbid()
        if not dbid or self.active_key != '{0}:{1}'.format(self.api.region, int(dbid)):
            return None
        return self._lifecycle, self.active_key, self.active_service

    def _consume_observed_cache(self, context, arena_id, args):
        lifecycle, account_key, service = context
        if not self.running or self._lifecycle is not lifecycle or len(args) < 2:
            return
        code, raw = args[:2]
        if (_number(code, nonnegative=False) is not None and code > 0 and
                isinstance(raw, dict) and str(raw.get('arenaUniqueID')) == str(arena_id)):
            self._process(raw, account_key, service, source='native_cache')

    def _on_account(self, *args, **kwargs):
        if self.api.in_battle():
            self._close_for_battle()
            return
        self._queued_crucible = None
        try:
            if self._ensure_service() is not None:
                self._drain_combat_intake()
                self._resume_bonus_refresh()
        except Exception:
            self.last_error = message('runtime.saved')
            self._warn_once('account', 'Could not initialize account statistics.', exception=True, visible=False)
        self._schedule_tick()
        self._publish_activity()
        self._service_diagnostics()

    def _close_for_battle(self, *args, **kwargs):
        if self._tick_delay != COMBAT_TICK_SECONDS or self._window_call('is_open'):
            self._window_call('close')
        self._cancel_timer(self._load_id, self._load_callback)
        self._load_id = self._load_callback = None
        self._schedule_tick(combat=True)

    def _read_active_crucible(self):
        getter = getattr(self.api, 'active_crucible', None)
        try:
            return getter() if callable(getter) else {}
        except Exception:
            self._warn_once('crucible', 'Active Crucible details are unavailable.', visible=False)
            return {}

    def _on_arena_created(self, *args, **kwargs):
        self._queued_crucible = None
        if self.running and not self.api.is_replay():
            account_key = self._native_account()
            if account_key:
                self._queued_crucible = (account_key, self._read_active_crucible())

    def _on_avatar_become_player(self, *args, **kwargs):
        self._close_for_battle()
        self._on_avatar()

    def _native_account(self):
        dbid = self.api.account_dbid()
        return '{0}:{1}'.format(self.api.region, int(dbid)) if dbid else None

    def _result_account(self):
        if self.api.in_battle():
            return self._native_account()
        return self.active_key if self._ensure_service() is not None else None

    def _capture_payload(self, account_key, record, observed):
        return {'at': self.now(), 'launch_id': LAUNCH_ID, 'record': record,
                'observed': observed, 'installation': self._combat_installation,
                'installation_battle': installation_battle_id(account_key, record['arena_id'])}

    def _stage_combat_capture(self, kind, account_key, record, observed=False):
        payload = self._capture_payload(account_key, record, observed)
        if self._combat_intake is not None and self._combat_intake.submit(account_key, kind, payload):
            return True
        self._warn_once('combat_capture', message('storage.failed'))
        return False

    def _bind_combat_installation(self):
        if self._combat_binding_pending:
            if self._combat_intake.bind_installation(LAUNCH_ID, self._combat_installation):
                self._combat_binding_pending = False
            else:
                self._warn_once('combat_capture', message('storage.failed'))

    def _drain_combat_intake(self):
        intake = self._combat_intake
        if intake is None or self.api.is_replay() or self.api.in_battle():
            return
        self._bind_combat_installation()
        if intake.failed:
            self._warn_once('combat_capture', message('storage.failed'))
        diagnostics, self._combat_diagnostics = self._combat_diagnostics, []
        for issues, source in diagnostics:
            self.monitor.report(issues, source)
        loaded = set()
        for account_key, service in self.services.items():
            if not service.ready:
                continue
            with intake.account_transaction(account_key) as locked:
                if not locked or not intake.has_published(account_key):
                    continue
                current = self._ensure_current_history(service)
                if current or service.history_reloading:
                    loaded.add(intake.account_folder(account_key))
                if not current:
                    continue
                self._drain_account_captures(intake, account_key, service)
                self._drain_installation_captures(intake, account_key, service)
        if self._instance_session is not None and self._instance_session.service.ready:
            for folder in intake.published_folders():
                if folder not in loaded:
                    with intake.folder_transaction(folder) as locked:
                        if locked:
                            self._drain_installation_captures(intake, None, folder=folder)
        self._schedule_loading()

    def _drain_account_captures(self, intake, account_key, service):
        # Each ledger persists its own watermark with its data. A missing or
        # unwritable optional installation must not block the account ledger.
        def already_saved(receipt):
            return service.has_combat_receipt(intake.identity(receipt))

        for receipt, kind, capture in intake.pending(account_key, limit=2, skip=already_saved):
            record = capture['record']
            is_result = kind == 'result'
            arena_id = record['arena_id']
            previous = getattr(service, '_state', {}).get('battles', {}).get(arena_id)
            changed = service.replay_combat_capture(
                record, capture['at'], capture['launch_id'], is_result=is_result,
                receipt=intake.identity(receipt))
            if service.last_error:
                break
            if is_result:
                self._remember_result(account_key, record)
                self._record_recovery_result(service, (account_key, arena_id), previous, source='event')
            if changed and service is self.active_service:
                self._window_call('refresh')

    def _capture_installation(self, intake, capture):
        return capture['installation'] or intake.bound_installation(capture['launch_id'])

    def _owns_capture_installation(self, origin):
        accepts = getattr(self._instance_session, 'accepts_installation', None)
        return origin == self._combat_installation or (callable(accepts) and accepts(origin))

    def _legacy_capture_account(self, intake, folder):
        try:
            saved = GenerationStore(os.path.join(self.data_dir, folder)).load()
            account = saved.get('account_key') if isinstance(saved, dict) else None
            if isinstance(account, text_type) and intake.account_folder(account) == folder:
                return account
        except (StorageError, IOError, OSError):
            pass
        return None

    def _drain_installation_captures(self, intake, account_key, service=None, folder=None):
        folder = intake.account_folder(account_key) if folder is None else folder
        installation = self._instance_session
        target = installation.service if installation is not None and installation.service.ready else None
        if target is not None and not self._ensure_current_history(target):
            return
        eligible, blocked, pending_beginnings = {}, set(), set()
        legacy_account = [account_key] if account_key is not None else []

        def already_installed(receipt):
            return service is None and target.has_combat_receipt(intake.identity(receipt))

        def can_finish(receipt, kind, capture):
            identity = intake.identity(receipt)
            producer = identity[0]
            if producer in blocked:
                return False
            try:
                origin = self._capture_installation(intake, capture)
                if origin is None:
                    # Another live launch may publish its marker after we have
                    # committed the account result. Hold back its producer only.
                    launch = capture['launch_id']
                    if launch == LAUNCH_ID or intake.launch_is_alive(launch):
                        blocked.add(producer)
                        return False
                    origin = self._capture_installation(intake, capture)
            except (IOError, OSError):
                blocked.add(producer)
                return False
            if origin is not None and (target is None or not self._owns_capture_installation(origin)):
                return False
            if service is not None and not service.has_combat_receipt(identity):
                blocked.add(producer)
                return False
            identifier = None
            if origin is not None:
                identifier = captured_installation_battle(capture.get('installation_battle')) if service is None else None
                if identifier is None:
                    if not legacy_account:
                        legacy_account.append(self._legacy_capture_account(intake, folder))
                    if legacy_account[0] is None:
                        blocked.add(producer)
                        return False
                    identifier = installation_battle_id(legacy_account[0], capture['record']['arena_id'])
                if service is None and kind == 'result' and not capture['observed']:
                    if identifier not in pending_beginnings and not installation.knows_battle(identifier):
                        return False
                if kind == 'begin':
                    pending_beginnings.add(identifier)
            elif service is None:
                return False
            eligible[receipt] = (identity, identifier)
            return True

        for receipt, kind, capture in intake.pending_in_folder(folder, limit=2, skip=already_installed, accept=can_finish):
            identity, identifier = eligible[receipt]
            if identifier is not None:
                if not self._ensure_current_history(target):
                    break
                target.last_error = None
                changed = installation.replay_capture(identifier, kind, capture, identity)
                if target.last_error:
                    break
                if changed and self._instance_tab_enabled:
                    self._window_call('refresh')
            if service is not None and not intake.ack(receipt):
                break

    def _on_avatar(self, *args, **kwargs):
        if not self.running:
            return
        try:
            if self.api.is_replay() or not self.api.in_battle():
                return
            account_key = self._result_account()
            context = self.api.battle_context()
            if account_key is None or context is None:
                return
            self._close_for_battle()
            arena_id = str(context['arena_id'])
            fields = ('started_at', 'vehicle_id', 'map_id', 'vehicle_name',
                      'vehicle_tier', 'vehicle_type', 'map_name')
            record = dict((field, context[field]) for field in fields if context.get(field) is not None)
            key = (account_key, arena_id)
            previous = self.contexts.get(key, {})
            if 'started_at' not in record:
                record['started_at'] = previous.get('started_at') or self.now()
            details = previous.get('details')
            first_observation = details is None
            if first_observation:
                queued = self._queued_crucible
                details = (queued[1] if queued and queued[0] == account_key else self._read_active_crucible()) or {}
            from .core import _clean_record
            context = dict(previous)
            context.update(record)
            record = _clean_record(dict(context, arena_id=arena_id, mode='random', complete=False, details=details))
            context = dict(record, details=details)
            if details.get('active_crucible'):
                context['active_crucible'] = details['active_crucible']
            self.contexts[key] = context
            # Avatar notifications can arrive before the first readable arena.
            # Keep the lobby's stage until it has been attached to a battle.
            if first_observation:
                self._queued_crucible = None
            self._observed_arenas.add(key)
            if self._exit_wait is not None:
                self._exit_wait.live_damage.track(key)
            if self._combat_beginnings.get(key) != record:
                if self._stage_combat_capture('begin', account_key, record):
                    self._combat_beginnings[key] = record
        except Exception:
            self._warn_once('arena', message('runtime.begin'), exception=True)

    def _on_results(self, is_player_vehicle, results, *args):
        if not self.running or not is_player_vehicle or self.api.is_replay():
            return
        try:
            order = self._capture_result_order()
            account_key = self._result_account()
            if account_key is not None:
                self._process(results, account_key, self.services.get(account_key), order=order)
        except Exception:
            self._warn_once('results:received', message('runtime.results'), exception=True)
            self.monitor.fault('result_reader', 'onBattleResultsReceived', 'readable result', 'exception')
            self._service_diagnostics()

    def _capture_result_order(self):
        intake = self._combat_intake
        return intake.capture_order() if intake is not None else None

    def _process(self, results, account_key, service, reusable=None, source='event', order=None):
        if not self.running:
            return False
        arena_id = str(results.get('arenaUniqueID', '')) if isinstance(results, dict) else ''
        intake = self._combat_intake
        if order is None:
            order = self._capture_result_order()
        if self.api.in_battle() or service is None:
            return self._process_result(results, account_key, service, reusable, source, arena_id, order, stage=True)
        if intake is None:
            return self._process_garage_result(results, account_key, service, reusable, source, arena_id, order)
        with intake.account_transaction(account_key, create=True) as locked:
            if (not locked or not self._ensure_current_history(service) or
                    self._combat_backlog(account_key, service, arena_id)):
                return self._process_result(results, account_key, service, reusable, source, arena_id, order, stage=True)
            return self._process_garage_result(results, account_key, service, reusable, source, arena_id, order)

    def _process_garage_result(self, results, account_key, service, reusable, source, arena_id, order):
        self._processing[account_key] = self._processing.get(account_key, 0) + 1
        self._publish_activity()
        try:
            return self._process_result(results, account_key, service, reusable, source, arena_id, order)
        finally:
            remaining = max(0, self._processing.get(account_key, 1) - 1)
            if remaining:
                self._processing[account_key] = remaining
            else:
                self._processing.pop(account_key, None)
            self._schedule_loading()
            self._publish_activity()
            self._service_diagnostics()

    def _combat_backlog(self, account_key, service, arena_id):
        intake = self._combat_intake
        if intake is None:
            return False

        def blocks_new_result(receipt, kind, capture):
            if not service.has_combat_receipt(intake.identity(receipt)):
                return True
            if self._combat_installation is None:
                # Installation discovery can bind a pending result after the
                # account ledger has saved it. Keep later revisions of that
                # battle in replay order for the installation ledger too.
                return kind == 'result' and capture['record']['arena_id'] == arena_id
            origin = self._capture_installation(intake, capture)
            if origin is None:
                launch = capture['launch_id']
                return (launch == LAUNCH_ID or
                        (capture['record']['arena_id'] == arena_id and intake.launch_is_alive(launch)))
            return self._owns_capture_installation(origin)

        return intake.has_backlog(account_key, accept=blocks_new_result)

    def _process_result(self, results, account_key, service, reusable, source, arena_id, order, stage=False):
        context = {}
        context_getter = getattr(service, 'result_context', None)
        if callable(context_getter):
            stored_context = context_getter(arena_id)
            if isinstance(stored_context, dict):
                context.update(stored_context)
        for field, value in self.contexts.get((account_key, arena_id), {}).items():
            if value is not None:
                context[field] = value
        context['account_dbid'] = int(account_key.rsplit(':', 1)[1])
        context['_loading'] = (stage or getattr(service, 'loading', False) or
                               (self._instance_session is not None and self._instance_session.service.loading))
        if stage:
            from .health import inspect_result
            try:
                issues = inspect_result(results, context, self.api.random_bonus_type)
            except Exception:
                issues = [{'code': 'validator_unavailable', 'path': 'healthcheck',
                           'expected': 'working result validator', 'actual': 'exception'}]
            if issues and len(self._combat_diagnostics) < 32:
                self._combat_diagnostics.append((issues, source))
        else:
            self.monitor.check(results, context, self.api.random_bonus_type, source)
        native_account = account_key == (self._native_account() if self.api.in_battle() else self.active_key)
        resolver = getattr(self.api, 'mission_metadata', None) if native_account else None

        def resolve_missions(missions):
            try:
                resolver(missions)
            except Exception:
                self._warn_once('missions', 'Mission names are unavailable.', visible=False)

        diagnostics = None if stage else {}
        record = normalize_result(results, context=context, diagnostics=diagnostics,
                                  random_bonus_type=self.api.random_bonus_type,
                                  vehicle_resolver=self.api.vehicle_info, map_resolver=self.api.map_info,
                                  mission_resolver=resolve_missions if callable(resolver) else None)
        if record is None:
            if diagnostics is not None:
                key = (account_key, arena_id)
                discovered = self._recovery_details.get(key, {}).get('summary_seen_at')
                reason = diagnostics.get('reason')
                if discovered and source == 'cache' and reason == 'unsupported_mode' and diagnostics.get('ignored'):
                    personal = results.get('personal')
                    avatar = personal.get('avatar') if isinstance(personal, dict) else None
                    if isinstance(avatar, dict) and _integer(avatar.get('accountDBID')) == context['account_dbid']:
                        self.retries.pop(key, None)
                        self._update_recovery(key, status='rejected', code=None, source=source,
                                              reason=reason, summary_seen_at=None)
                elif (not diagnostics.get('ignored') and (discovered or arena_id in service.pending_arena_ids()) and
                      (source != 'late_cache' or key not in self.inflight)):
                    self._update_recovery(key, status='rejected', code=None, source=source, reason=reason)
            return False
        if order is not None:
            record['_capture_order'] = order
        if source in ('refresh', 'postbattle', 'cache', 'native_cache'):
            # Reading an existing native bundle is not a new delivery.
            record['_passive_capture'] = True
        if source == 'late_cache':
            # An expired request can still carry the only available result.
            # Fill unknowns, but never revise facts from a newer delivery.
            record['reconcile'] = False
            for candidate in record.get('_deferred_candidates', []):
                candidate['reconcile'] = False
        started_at = record.get('started_at')
        if (started_at is not None and self._started_at is not None and
                self._started_at <= started_at <= self.now()):
            # A current result can arrive even when the avatar-ready event was
            # missed. Replayed historical events must not revive waiting.
            self._observed_arenas.add((account_key, record['arena_id']))
        borrowed_bonus = False
        if reusable is None and source != 'late_cache' and native_account:
            try:
                # A cache callback can be older than the displayed result.
                # Consult the native controller so it cannot undo an applied
                # post-battle multiplier when events arrive out of order.
                posted = self.api.posted_bundle(record['arena_id'])
                posted_raw = getattr(posted, 'results', None)
                personal = posted_raw.get('personal') if isinstance(posted_raw, dict) else None
                avatar = personal.get('avatar') if isinstance(personal, dict) else None
                # The controller belongs to the current login. A retained or
                # mismatched bundle must not mark another account's raw XP as
                # bonus-adjusted: that durable flag would block later repairs.
                if (isinstance(avatar, dict) and
                        str(posted_raw.get('arenaUniqueID')) == record['arena_id'] and
                        _integer(avatar.get('accountDBID')) == context['account_dbid']):
                    reusable = getattr(posted, 'reusable', None)
                    borrowed_bonus = reusable is not None
            except Exception:
                self.monitor.fault('bonus_reader', 'postedResults.reusable', 'readable bonus data', 'exception', source)
                self._warn_once('results:bonus',
                                message('runtime.bonus'),
                                exception=True)
        if reusable is not None:
            for target in record.get('_deferred_candidates', [record]):
                # Native service updates this value when the player applies the
                # post-battle multiplier; never add the bonus to raw XP a second time.
                try:
                    personal = reusable.personal
                    value = _number(personal.xpProgress.get(target['vehicle_id'], {}).get('xp'))
                    applied = bool(personal.isAddXPBonusApplied)
                    if value is not None and (applied or target['xp_received'] is None):
                        target['xp_received'] = value
                        target['xp_bonus_applied'] = applied
                        if borrowed_bonus:
                            target['_passive_bonus'] = True
                except Exception:
                    self.monitor.fault('bonus_fields', 'reusable.personal.xpProgress', 'supported bonus fields', 'exception', source)
                    self._warn_once('results:bonus',
                                    message('runtime.bonus'),
                                    exception=True)
        observed = (account_key, record['arena_id']) in self._observed_arenas
        if stage:
            return self._stage_combat_capture(
                'result', account_key, record, observed=observed)
        return self._save_garage_result(account_key, service, record, observed, source, diagnostics.get('reason'))

    def _save_garage_result(self, account_key, service, record, observed, source, reason=None):
        intake = self._combat_intake
        self._ensure_installation_session()
        receipt = [None]

        def persist():
            if receipt[0] is None:
                receipt[0] = intake.persist_locked_result(account_key, self._capture_payload(account_key, record, observed))
                if receipt[0] is None:
                    raise StorageError(message('storage.failed'))

        # No durable receipt is needed for an unchanged read. The first
        # ledger about to change publishes one for any known installation.
        before_commit = persist if intake is not None and self._combat_installation is not None else None
        arena_id = record['arena_id']
        previous = getattr(service, '_state', {}).get('battles', {}).get(arena_id)
        service.last_error = None
        try:
            changed = service.record_result(record, before_commit=before_commit)
        except (StorageError, IOError, OSError):
            changed = False
            service.last_error = message('storage.failed')
        if service.last_error:
            LOG.error('Statistics storage reported an error; previous data preserved.')
            return receipt[0] is not None or self._stage_combat_capture('result', account_key, record, observed=observed)
        self._record_recovery_result(service, (account_key, arena_id), previous, source, reason)
        installation_changed = self._record_installation(account_key, record, is_result=True, before_commit=before_commit)
        if receipt[0] is not None:
            if installation_changed is not None:
                intake.ack(receipt[0])
        elif installation_changed is None:
            self._stage_combat_capture('result', account_key, record, observed=observed)
        if changed or installation_changed:
            LOG.info('Result normalized: source=%s complete=%s changed=%s', source, record.get('complete'), changed)
        self._remember_result(account_key, record)
        if ((changed and service is self.active_service) or
                (installation_changed and self._instance_tab_enabled)):
            self._window_call('refresh')
        return changed

    def _remember_result(self, account_key, record):
        self.recent[(account_key, record['arena_id'])] = self.now()
        if len(self.recent) > 128:
            oldest = sorted(self.recent, key=self.recent.get)[0]
            self.recent.pop(oldest, None)

    def _on_battle_summary(self, unused_id, summary):
        if (self.api.is_replay() or self._summary_message_type is None or
                _optional_attr(summary, 'type') != self._summary_message_type):
            return
        data = _optional_attr(summary, 'data')
        arena_id = data.get('arenaUniqueID') if type(data) is dict else None
        if isinstance(arena_id, integer_types) and not isinstance(arena_id, bool):
            arena_id = text_type(arena_id)
        if not valid_id(arena_id):
            return
        if isinstance(arena_id, bytes) and not isinstance(arena_id, text_type):
            arena_id = arena_id.decode('ascii')
        account_key = self._native_account()
        if account_key is None:
            return
        key = (account_key, arena_id)
        if key not in self._received_summaries:
            self._received_summaries[key] = self.now()
            if len(self._received_summaries) > SUMMARY_DISCOVERY_LIMIT:
                self._received_summaries.popitem(last=False)

    def _flush_battle_summaries(self):
        # Store only candidate IDs. The native report still has to establish
        # ownership, battle mode and every stat before a history row exists.
        while self._received_summaries:
            key, seen_at = self._received_summaries.popitem(last=False)
            account_key, arena_id = key
            service = self.services.get(account_key)
            if arena_id in getattr(service, '_state', {}).get('battles', {}):
                continue
            hints = self._ensure_recovery(account_key)
            if arena_id in hints.discovered:
                continue
            if len(hints.discovered) >= SUMMARY_DISCOVERY_LIMIT:
                oldest = min(hints.discovered, key=lambda identifier: (hints.discovered[identifier], identifier))
                self._update_recovery((account_key, oldest), summary_seen_at=None)
            self._update_recovery(key, summary_seen_at=seen_at)

    def _on_posted(self, reusable, controller, results_window=None, *args):
        if not self.running or self.api.is_replay():
            return
        try:
            order = self._capture_result_order()
            account_key = self._result_account()
            bundle = controller.getResults()
            raw = getattr(bundle, 'results', None)
            if account_key is not None:
                self._process(raw, account_key, self.services.get(account_key), reusable, source='posted', order=order)
        except Exception:
            self._warn_once('results:posted_callback', message('runtime.processed'), exception=True)
            self.monitor.fault('posted_reader', 'onResultPosted', 'readable posted result', 'exception')
            self._service_diagnostics()

    def _on_bonus(self, *args):
        if self.running and self.active_key is not None and self._bonus_callback_id is None:
            account_key = self.active_key
            if self.api.in_battle():
                self._bonus_account_key = account_key
                return

            def refresh_account():
                self._bonus_callback_id = None
                if self.api.in_battle():
                    return
                self._bonus_account_key = None
                self._publish_activity()
                if account_key == self.active_key:
                    self._refresh_posted()

            callback = self._guard(refresh_account, 'bonus_timer')
            try:
                self._bonus_account_key = account_key
                self._bonus_callback_id = self.api.schedule(0.1, callback)
                self._publish_activity()
            except Exception:
                callback._grz_enabled = False
                self._bonus_account_key = None
                self._warn_once('timer:bonus', message('runtime.bonus_timer'), exception=True)

    def _resume_bonus_refresh(self):
        if self._bonus_callback_id is None and self._bonus_account_key is not None:
            account_key, self._bonus_account_key = self._bonus_account_key, None
            if account_key == self.active_key:
                self._on_bonus()

    def _refresh_posted(self):
        # Manual refresh targets the active account independently of any timer.
        if not self.running or self.api.is_replay() or self.api.in_battle():
            return
        for account_key, arena_id in list(self.recent):
            if account_key != self.active_key:
                continue
            try:
                self._read_posted_result(self.services[account_key], account_key, arena_id)
            except Exception:
                self._warn_once('results:bonus', message('runtime.bonus'), exception=True)
                self.monitor.fault('bonus_reader', 'postedResults.reusable', 'readable bonus data', 'exception', 'refresh')
        if self.active_service is not None:
            self._repair_saved_metadata(self.active_service, self.active_key, limit=8)
            self._repair_installation_metadata(limit=8)
        self._service_diagnostics()

    def _read_posted_result(self, service, account_key, arena_id):
        bundle = self.api.posted_bundle(arena_id)
        raw = getattr(bundle, 'results', None)
        if not isinstance(raw, dict) or str(raw.get('arenaUniqueID')) != arena_id:
            return False
        self._process(raw, account_key, service, getattr(bundle, 'reusable', None), source='refresh')
        return True

    def _refresh_pending_results(self, service):
        if self._native_account() != self.active_key:
            return
        self._refresh_posted()
        now = self.now()
        for key, (count, due) in list(self.retries.items()):
            if key[0] == self.active_key:
                detail = self._recovery_details.get(key, {})
                earliest = max(now, detail.get('last_attempt', 0) + TICK_SECONDS,
                               self._recovery_pause.get(self.active_key, 0))
                if detail.get('status') in ('cooldown', 'rate_limited', 'not_ready', 'disconnected', 'unavailable'):
                    earliest = max(earliest, due)
                self.retries[key] = (count, earliest)
        self._poll_one(service, self.active_key)

    def _repair_saved_metadata(self, service, account_key, limit=2):
        """Use bounded garage passes so complete historical results can be repaired."""
        for arena_id in service.metadata_candidates(self._metadata_cursor.get(account_key), limit):
            self._metadata_cursor[account_key] = arena_id
            try:
                bundle = self.api.posted_bundle(arena_id)
                raw = getattr(bundle, 'results', None)
                if isinstance(raw, dict) and str(raw.get('arenaUniqueID')) == arena_id:
                    self._process(raw, account_key, service, getattr(bundle, 'reusable', None), source='refresh')
                self._repair_account_metadata(service, account_key, arena_id)
            except (StorageError, IOError, OSError, KeyError, AttributeError, TypeError, ValueError, RuntimeError):
                self._warn_once('results:metadata', message('runtime.processed'), exception=True, visible=False)

    def _locally_resolved_metadata(self, service, arena_id):
        vehicle_id, arena_type = service.metadata_request(arena_id)
        record = {'arena_id': arena_id, '_passive_capture': True}
        for identifier, resolver, fields in (
                (vehicle_id, self.api.vehicle_info, (('vehicle_name', 'name'), ('vehicle_tier', 'tier'), ('vehicle_type', 'type'))),
                (arena_type, self.api.map_info, (('map_id', 'id'), ('map_name', 'name')))):
            if identifier is None:
                continue
            try:
                resolved = resolver(identifier)
            except (LookupError, AttributeError, TypeError, ValueError, RuntimeError):
                continue
            if isinstance(resolved, dict):
                for field, native in fields:
                    if resolved.get(native) is not None:
                        record[field] = resolved[native]
        if len(record) == 2:
            return None
        if vehicle_id is not None:
            record['vehicle_id'] = vehicle_id
        if arena_type is not None:
            record['_arena_type_id'] = arena_type
            if 'map_name' in record and 'map_id' not in record:
                record['map_id'] = service.result_context(arena_id).get('map_id')
        order = self._capture_result_order()
        if order is not None:
            record['_capture_order'] = order
        return record

    def _repair_account_metadata(self, service, account_key, arena_id):
        intake = self._combat_intake
        if intake is None:
            record = self._locally_resolved_metadata(service, arena_id)
            if record is not None:
                self._save_garage_result(account_key, service, record, False, 'metadata')
            return
        with intake.account_transaction(account_key, create=True) as locked:
            if (locked and self._ensure_current_history(service) and
                    not self._combat_backlog(account_key, service, arena_id)):
                record = self._locally_resolved_metadata(service, arena_id)
                if record is not None:
                    self._save_garage_result(account_key, service, record, False, 'metadata')

    def _repair_installation_metadata(self, limit=2):
        installation = self._instance_session
        if installation is None:
            return
        service = installation.service
        if not service.ready or not service.metadata_candidates(None, 1) or not self._ensure_current_history(service):
            return
        key = service.account_key
        changed = False
        for arena_id in service.metadata_candidates(self._metadata_cursor.get(key), limit):
            self._metadata_cursor[key] = arena_id
            record = self._locally_resolved_metadata(service, arena_id)
            if record is not None:
                service.last_error = None
                changed = service.record_result(record) or changed
                if service.last_error:
                    break
        if changed and self._instance_tab_enabled:
            self._window_call('refresh')

    def _tick(self):
        self._tick_id = self._tick_callback = None
        if not self.running:
            return
        combat = False
        try:
            if self.api.is_replay():
                return
            combat = self.api.in_battle()
            if combat:
                if self._load_id is not None or self._window_call('is_open'):
                    self._close_for_battle()
                # Capture membership if the avatar-ready event is late or missing.
                self._on_avatar()
                return
            service = self._ensure_service()
            if service is not None:
                self._drain_combat_intake()
                self._resume_bonus_refresh()
                if self._exit_wait is not None:
                    try:
                        self._exit_wait.poll(service)
                    except Exception:
                        self._warn_once('exit_wait:poll', 'Could not update the battle-result exit dialog.', visible=False)
                self._poll_one(service, self.active_key)
                self._repair_saved_metadata(service, self.active_key)
                self._repair_installation_metadata()
        except Exception:
            self._warn_once('tick', message('runtime.tick'), exception=True)
        finally:
            if not combat:
                self._publish_activity()
                self._service_diagnostics()
            self._schedule_tick(combat=combat)

    def _ensure_recovery(self, account_key):
        if account_key in self._recovery_stores:
            return self._recovery_stores[account_key]
        hints = RecoveryStore(self.data_dir, account_key)
        self._recovery_stores[account_key] = hints
        now = self.now()
        self._recovery_pause[account_key] = min(now + MAX_DELAY, hints.pause_until)
        for arena_id, entry in hints.entries.items():
            detail = dict(entry)
            detail['last_attempt'] = min(now, detail['last_attempt'])
            detail['next_attempt'] = min(now + MAX_DELAY, detail['next_attempt'])
            if detail['status'] == 'in_flight':
                detail['status'] = 'queued'
            key = (account_key, arena_id)
            self._recovery_details[key] = detail
            if detail['status'] != 'complete':
                self.retries[key] = (detail['failures'], detail['next_attempt'])
                self._recovery_states[key] = (detail['status'], detail['code'])
        if hints.warning:
            self._warn_once('recovery:storage', 'Recovery diagnostics could not be restored; battle history is preserved.', visible=False)
        return hints

    def _update_recovery(self, key, **updates):
        hints = self._ensure_recovery(key[0])
        previous = self._recovery_details.get(key, {})
        detail = dict(previous)
        detail.update(updates)
        detail.setdefault('attempts', 0)
        detail.setdefault('last_attempt', 0)
        count, due = self.retries.get(key, (0, 0))
        detail['failures'] = count
        detail['next_attempt'] = due if detail.get('status') != 'complete' else 0
        detail = clean_entry(detail)
        self._recovery_details[key] = detail
        if detail != previous and key[0] == self.active_key:
            self._recovery_dirty = True
        status = detail.get('status', 'queued')
        if status == 'complete':
            self._recovery_states.pop(key, None)
        else:
            self._recovery_states[key] = (status, detail.get('code'))
        hints.put(key[1], detail, self._recovery_pause.get(key[0], 0))
        for arena_id in hints.evicted:
            evicted_key = (key[0], arena_id)
            if evicted_key not in self.inflight:
                self._recovery_details.pop(evicted_key, None)
                self._recovery_states.pop(evicted_key, None)
                self.retries.pop(evicted_key, None)
        if hints.warning:
            self._warn_once('recovery:storage', 'Recovery diagnostics could not be saved; battle history is preserved.', visible=False)
        return detail

    def _record_recovery_result(self, service, key, previous, source, reason=None):
        if source == 'late_cache' and key in self.inflight:
            return
        record = getattr(service, '_state', {}).get('battles', {}).get(key[1])
        if not record or not record.get('_result_seen'):
            return
        diagnosis = report_diagnostics(record)
        status = diagnosis['report_status']
        detail = self._recovery_details.get(key, {})
        if status == 'complete':
            if key not in self.inflight:
                self.retries.pop(key, None)
            if key == self._retry_target:
                self._retry_target = None
            if not detail:
                return
        progress = status == 'complete' or report_gained_data(previous, record)
        request_finished = detail.get('status') == 'in_flight' and key not in self.inflight
        if detail and not progress and not request_finished and not detail.get('summary_seen_at'):
            return
        if status != 'outcome_missing' or reason not in ('winner_missing', 'team_missing'):
            reason = diagnosis['reason']
        unavailable_count = 0 if progress else detail.get('unavailable_count', 0)
        self._update_recovery(key, status=status, code=None, source=source,
                              reason=reason, unavailable_count=unavailable_count, summary_seen_at=None)

    def _recovery_view(self, arena_id, record):
        key = (self.active_key, str(arena_id))
        detail = self._recovery_details.get(key, {})
        diagnosis = report_diagnostics(record)
        state = diagnosis['report_status']
        status = detail.get('status', 'queued') if state != 'complete' else 'complete'
        now = self.now()
        pause = self._recovery_pause.get(self.active_key, 0)
        if key in self.inflight:
            status = 'in_flight'
        elif state != 'complete' and pause > now and status not in ('cooldown', 'rate_limited', 'not_ready', 'disconnected'):
            status = 'cooldown'
        reason = detail.get('reason') if state == 'outcome_missing' or detail.get('status') in ('rejected', 'not_returned', 'not_ready') else None
        return {'report_state': state, 'status': status,
                'attempts': detail.get('attempts', 0),
                'last_attempt': detail.get('last_attempt') or None,
                'next_attempt': (max(pause, self.retries.get(key, (0, 0))[1]) or None) if state != 'complete' else None,
                'code': detail.get('code'), 'source': detail.get('source'),
                'reason': reason or diagnosis['reason'],
                'retry_allowed': (self.running and self.api is not None and
                                  state != 'complete' and key not in self.inflight and
                                  not self.api.in_battle() and not self.api.is_replay() and pause <= now)}

    def _retry_result(self, arena_id):
        if isinstance(arena_id, bytes) and not isinstance(arena_id, text_type):
            try:
                arena_id = arena_id.decode('ascii')
            except UnicodeError:
                return False
        if (not self.running or not valid_id(arena_id) or self.active_service is None or
                self.api.in_battle() or self.api.is_replay() or
                self._native_account() != self.active_key or
                getattr(self.active_service, 'loading', False) or
                getattr(self.active_service, 'history_reloading', False) or
                not getattr(self.active_service, 'ready', True) or
                arena_id not in self.active_service.pending_arena_ids()):
            return False
        key = (self.active_key, arena_id)
        self._retry_selection = key
        if key in self.inflight:
            return False
        now = self.now()
        count, due = self.retries.get(key, (0, 0))
        detail = self._recovery_details.get(key, {})
        # Manual work may shorten local unavailable backoff, never a pause
        # imposed by the native cache or the minimum spacing between reads.
        earliest = max(now, detail.get('last_attempt', 0) + TICK_SECONDS,
                       self._recovery_pause.get(self.active_key, 0))
        if detail.get('status') in ('cooldown', 'rate_limited', 'not_ready', 'disconnected'):
            earliest = max(earliest, due)
        self.retries[key] = (count, earliest)
        self._retry_target = key
        self._update_recovery(key)
        self._poll_one(self.active_service, self.active_key)
        return True

    def _recovery_pending_ids(self, service, account_key):
        pending = service.pending_arena_ids()
        discovered = self._recovery_stores[account_key].discovered
        if discovered:
            stored = getattr(service, '_state', {}).get('battles', {})
            return sorted(pending + [arena_id for arena_id in discovered if arena_id not in stored])
        return pending

    def _try_read_posted_result(self, service, account_key, arena_id):
        try:
            return self._read_posted_result(service, account_key, arena_id)
        except (AttributeError, KeyError, TypeError, ValueError, RuntimeError, IOError, OSError):
            self._warn_once('recovery:posted', message('runtime.processed'), visible=False)
            return False

    def _poll_posted_results(self, service, account_key, pending):
        if not pending:
            return set(), False
        cursor = self._posted_recovery_cursor
        start = bisect_right(pending, cursor) if cursor is not None else 0
        batch = pending[start:start + POSTED_RESULTS_PER_POLL]
        batch.extend(pending[:min(start, POSTED_RESULTS_PER_POLL - len(batch))])
        self._posted_recovery_cursor = batch[-1]
        target = self._retry_target
        if target and target[0] == account_key and target[1] in pending and target[1] not in batch:
            batch.insert(0, target[1])
        checked = set()
        read_report = False
        for arena_id in batch:
            if valid_id(arena_id):
                checked.add(arena_id)
                if self._try_read_posted_result(service, account_key, arena_id):
                    read_report = True
        return checked, read_report

    def _finish_recovery_request(self, key, defer=False, **updates):
        if defer:
            self._recovery_responses[key] = updates
            return
        if self._recovery_details.get(key, {}).get('status') == 'complete':
            # The already-posted path may have completed this battle in the
            # meantime. Persist any shared pause without downgrading its row.
            self.retries.pop(key, None)
            updates = {}
        self._update_recovery(key, **updates)

    def _flush_recovery_responses(self):
        for key, updates in list(self._recovery_responses.items()):
            self._finish_recovery_request(key, **updates)
            self._recovery_responses.pop(key, None)

    def _record_native_recovery_failure(self, service, key, count, code, defer):
        status_getter = getattr(self.api, 'result_status', None)
        status = status_getter(code) if callable(status_getter) else 'not_returned'
        pauses = ('cooldown', 'rate_limited', 'not_ready', 'disconnected')
        if status not in pauses + ('unavailable', 'rejected'):
            status = 'not_returned'
        now = self.now()
        if status in pauses:
            resume = now + (30 if status == 'rate_limited' else TICK_SECONDS)
            self.retries[key] = (count, resume)
            self._recovery_pause[key[0]] = max(self._recovery_pause.get(key[0], 0), resume)
        detail = self._recovery_details.get(key, {})
        unavailable_count = detail.get('unavailable_count', 0)
        if status == 'unavailable':
            unavailable_count = min(MAX_ATTEMPTS, unavailable_count + 1)
            if unavailable_count >= 3:
                delay = min(MAX_DELAY, 1800 * (2 ** min(unavailable_count - 3, 6)))
                self.retries[key] = (min(MAX_ATTEMPTS, count + 1), now + delay)
        safe_code = code if code in CODES else None
        if not defer and self._recovery_states.get(key) != (status, safe_code):
            LOG.info('Result recovery: status=%s code=%s attempt=%s pending=%s',
                     status, safe_code if safe_code is not None else 'unknown', count + 1, len(service.pending_arena_ids()))
        updates = {'status': status, 'code': safe_code, 'reason': None, 'unavailable_count': unavailable_count}
        if status == 'rejected' and detail.get('summary_seen_at'):
            self.retries.pop(key, None)
            updates['summary_seen_at'] = None
        self._finish_recovery_request(key, defer=defer, **updates)

    def _poll_one(self, service, account_key):
        if (not self.running or self.api.in_battle() or self.api.is_replay() or
                account_key != self.active_key or self._native_account() != account_key or
                getattr(service, 'loading', False) or getattr(service, 'history_reloading', False) or
                not getattr(service, 'ready', True)):
            return
        self._ensure_recovery(account_key)
        self._flush_recovery_responses()
        self._flush_battle_summaries()
        now = self.now()
        for key, request in list(self.inflight.items()):
            if request['expires'] <= now:
                self.inflight.pop(key, None)
                self._finish_recovery_request(key, status='not_returned', reason='timeout')
        pending = self._recovery_pending_ids(service, account_key)
        checked, read_report = self._poll_posted_results(service, account_key, pending)
        if self.inflight or self._recovery_pause.get(account_key, 0) > now:
            return
        if read_report:
            pending = self._recovery_pending_ids(service, account_key)
        prefer_live = self._recovery_live_streak < 3

        def priority(arena):
            key = (account_key, str(arena))
            return (key != self._retry_target, (key in self._observed_arenas) != prefer_live,
                    self.retries.get(key, (0, 0))[1], -(arena_start(arena) or 0), str(arena))

        pending.sort(key=priority)
        for arena_id in pending:
            arena_id = str(arena_id)
            if not valid_id(arena_id):
                continue
            key = (account_key, arena_id)
            count, due = self.retries.get(key, (0, 0))
            if due > now:
                continue
            if key == self._retry_target:
                self._retry_target = None
            self._recovery_live_streak = min(3, self._recovery_live_streak + 1) if key in self._observed_arenas else 0
            if (arena_id not in checked and self._try_read_posted_result(service, account_key, arena_id) and
                    arena_id not in self._recovery_pending_ids(service, account_key)):
                return
            if self._native_account() != account_key or self.api.in_battle() or not self.running:
                return
            request = {'expires': now + 30}
            self.inflight[key] = request
            self.retries[key] = (min(MAX_ATTEMPTS, count + 1), now + min(300, 5 * (2 ** min(count, 6))))
            attempts = self._recovery_details.get(key, {}).get('attempts', 0)
            self._update_recovery(key, status='in_flight', code=None, reason=None,
                                  attempts=min(MAX_ATTEMPTS, attempts + 1), last_attempt=now)

            lifecycle = self._lifecycle

            def received(*args, **kwargs):
                # This invocation requests only one result and then exits the
                # loop. Account/service/key remain the original request's;
                # extra native callback arguments cannot override them.
                if not self.running or self._lifecycle is not lifecycle:
                    return
                combat = self.api.in_battle()
                # An expired request may finish after its replacement started.
                # Only the callback owning the current token can consume it.
                if self.inflight.get(key) is not request:
                    if (len(args) >= 2 and _number(args[0], nonnegative=False) is not None and
                            args[0] > 0 and isinstance(args[1], dict) and
                            str(args[1].get('arenaUniqueID')) == key[1]):
                        try:
                            self._process(args[1], key[0], service, source='late_cache')
                        except Exception:
                            self._warn_once('results:late_cache', message('runtime.late'))
                            if not combat:
                                self.monitor.fault('cache_callback', 'battleResultsCache.callback',
                                                   'readable late result', 'exception', 'cache')
                                self._service_diagnostics()
                    return
                self.inflight.pop(key, None)
                try:
                    if len(args) < 2:
                        raise TypeError('Result cache callback requires status and result')
                    code, raw = args[:2]
                    if _number(code, nonnegative=False) is None:
                        if not combat:
                            self.monitor.fault('cache_status', 'battleResultsCache.status', 'numeric status', type(code).__name__, 'cache')
                        self._finish_recovery_request(key, defer=combat, status='rejected', code=None, reason='invalid_status')
                    elif code > 0:
                        if isinstance(raw, dict) and str(raw.get('arenaUniqueID')) == key[1]:
                            self._process(raw, key[0], service, source='cache')
                            if not combat:
                                if key[1] not in self._recovery_pending_ids(service, key[0]):
                                    self.retries.pop(key, None)
                                    self._recovery_states.pop(key, None)
                                elif self._recovery_details.get(key, {}).get('status') == 'in_flight':
                                    self._finish_recovery_request(key, status='not_returned', code=None)
                        else:
                            if not combat:
                                self.monitor.check(raw, {'account_dbid': int(key[0].rsplit(':', 1)[1])},
                                                   self.api.random_bonus_type, 'cache')
                                self.monitor.fault('cache_identity', 'battleResultsCache.arenaUniqueID',
                                                   'requested battle identity', 'missing or mismatched', 'cache')
                            self._finish_recovery_request(key, defer=combat, status='rejected', code=None, reason='identity_mismatch')
                    else:
                        self._record_native_recovery_failure(service, key, count, code, combat)
                except Exception:
                    self._finish_recovery_request(key, defer=combat, status='rejected', code=None, reason='malformed_structure')
                    self._warn_once('results:cache_callback', message('runtime.pending'), exception=True)
                    if not combat:
                        self.monitor.fault('cache_callback', 'battleResultsCache.callback', 'status and result', 'exception', 'cache')
                finally:
                    if not combat:
                        self._publish_activity()
                        self._service_diagnostics()
            try:
                from .cache_observer import OWN_CALLBACK
                setattr(received, OWN_CALLBACK, True)
                requested = self.api.request_result(arena_id, received)
            except Exception:
                requested = False
                self._warn_once('results:cache', message('runtime.cache'), exception=True)
            if not requested:
                if self.inflight.get(key) is request:
                    self.inflight.pop(key, None)
                    self.retries[key] = (count, self.now() + TICK_SECONDS)
                    self._update_recovery(key, status='not_ready', code=None, reason='request_failed')
                self._warn_once('results:cache', message('runtime.cache'))
            else:
                self.compatibility_warnings.pop('results:cache', None)
            break

    def snapshot(self):
        if self.active_service is None:
            return self._localizer.snapshot({'version': VERSION, 'warnings': [message('runtime.account_wait')],
                    'scopes': {}, 'appearance': dict(self._presentation)})
        result = self.active_service.snapshot()
        result['appearance'] = dict(self._presentation)
        if self._panel_update is not None:
            result['panel_update'] = self._panel_update
        timeline_snapshot = getattr(self.active_service, 'timeline_snapshot', None)
        timeline = timeline_snapshot() if callable(timeline_snapshot) else None
        if timeline is not None:
            result['scopes']['timeline'] = timeline
            graph_index = getattr(self.active_service, 'graph_index', lambda: None)()
            result['graph_revision'] = graph_index.data_revision if graph_index is not None else None
        instance_records = {}
        if self._instance_tab_enabled:
            session = self._ensure_installation_session()
            if session is not None:
                scope, instance_records, installation_warnings = session.snapshot()
                result['scopes']['instance'] = scope
                result['warnings'].extend(warning for warning in installation_warnings
                                          if warning not in result['warnings'])
        warnings = result.setdefault('warnings', [])
        pending, waiting = self._pending_activity()
        result['recovery'] = {'pending': len(pending),
                              'in_flight': sum(1 for key in self.inflight if key[0] == self.active_key),
                              'states': {}}
        for arena_id in pending:
            key = (self.active_key, str(arena_id))
            status = 'in_flight' if key in self.inflight else self._recovery_states.get(key, ('queued', None))[0]
            states = result['recovery']['states']
            states[status] = states.get(status, 0) + 1
        source = getattr(self.active_service, '_state', {}).get('battles', {})
        selected = self._retry_selection
        if selected and selected[0] == self.active_key and selected[1] in source:
            result['recovery']['selected'] = dict(self._recovery_view(selected[1], source[selected[1]]), id=selected[1])
        for scope_name, scope in result['scopes'].items():
            if scope_name != 'instance':
                for row in scope.get('battles', []):
                    if row['id'] in source:
                        row['recovery'] = self._recovery_view(row['id'], source[row['id']])
        backlog = len(pending - waiting)
        if backlog:
            warnings.append(message('runtime.backlog').format(backlog))
        try:
            from .visuals import enrich_snapshot
            ledger = dict((row['id'], source[row['id']]) for scope in result['scopes'].values()
                          for row in scope.get('battles', []) if row['id'] in source)
            ledger.update(instance_records)
            enrich_snapshot(result, ledger, map_preview_mode=self._presentation.get('map_preview_mode', 'image'))
            self.compatibility_warnings.pop('visuals', None)
        except Exception:
            self._warn_once('visuals', message('runtime.thumbnails'), exception=True)
        for value in [self.last_error, self.active_service.last_error] + [
                self.compatibility_warnings[key] for key in sorted(self.compatibility_warnings)]:
            if value and value not in warnings:
                warnings.append(value)
        health_warning = self.monitor.warning()
        if health_warning and health_warning not in warnings:
            warnings.append(health_warning)
        return self._localizer.snapshot(result)

    def open_window(self):
        if not self.running or self.api.is_replay() or self.api.in_battle():
            return False
        try:
            if self._ensure_service() is None:
                self._notify(message('runtime.garage'))
                return False
            self._load_appearance()
            opened = False
            if self._ensure_window():
                clear_range = getattr(self.active_service, 'set_timeline_range', None)
                is_open = getattr(self.window, 'is_open', None)
                if callable(clear_range) and (not callable(is_open) or not is_open()):
                    clear_range('', '')
                opened = self._window_call('open')
            if not opened:
                self._notify(message('runtime.open_files'))
            return opened
        except Exception:
            LOG.exception('Could not open the statistics window.')
            self._notify(message('runtime.open_log'))
            return False

    def on_action(self, arg):
        if not self.running:
            return
        getter = getattr(arg, 'get', None)
        if not callable(getter):
            return
        action = getter('action')
        if action == 'close':
            self._window_call('close')
        elif self.api.in_battle():
            return
        elif action in ('graph_catalog', 'graph_query', 'graph_cancel', 'settings_read', 'settings_save'):
            self._panel_action(action, getter)
        elif action in ('time_point', 'time_point_edit', 'timeline_range') and self.active_service is not None:
            if getter('account_key') != self.active_key:
                return
            if action == 'time_point':
                timestamp = getter('timestamp')
                if isinstance(timestamp, (text_type, bytes)) and 0 < len(timestamp) <= 64:
                    try:
                        timestamp = float(timestamp)
                    except (ValueError, TypeError, OverflowError):
                        pass  # The service rejects the original value and acknowledges the request.
                self.active_service.create_time_point(getter('name'), getter('request_id'), timestamp)
            elif action == 'time_point_edit':
                self.active_service.edit_time_point(getter('id'), getter('operation'), getter('name'), getter('request_id'))
                self._schedule_loading()
            else:
                dates = []
                for field in ('from_date', 'to_date'):
                    raw = getter(field)
                    if raw is None:
                        dates.append(None)
                        continue
                    if isinstance(raw, bytes) and not isinstance(raw, text_type):
                        try:
                            raw = raw.decode('ascii')
                        except UnicodeError:
                            return
                    if isinstance(raw, text_type):
                        if not raw:
                            dates.append(None)
                            continue
                        if len(raw) > 64:
                            return
                        try:
                            raw = float(raw)
                        except (ValueError, TypeError, OverflowError):
                            return
                    value = _number(raw)
                    if value is None:
                        return
                    dates.append(value)
                if not self.active_service.set_timeline_range(getter('from_point'), getter('to_point'), *dates):
                    return
                self._schedule_loading()
            self._window_call('refresh')
        elif action == 'reset' and self.active_service is not None:
            # Confirmation is performed by the local UI before emitting reset.
            account_key = getter('account_key')
            if account_key is not None and account_key != self.active_key:
                return
            scope = getter('scope')
            if scope is None or scope == 'manual':
                self.active_service.reset_manual()
            elif scope == 'instance' and self._instance_tab_enabled:
                session = self._ensure_installation_session()
                if session is None:
                    return
                session.reset()
            else:
                return
            self._window_call('refresh')
        elif action in ('page', 'sort', 'map_battles', 'vehicle_battles', 'battle_select') and self.active_service is not None:
            if getter('account_key') != self.active_key:
                return
            scope, group = getter('scope'), getter('group')
            service = self.active_service
            if scope == 'instance' and self._instance_tab_enabled:
                session = self._ensure_installation_session()
                if session is None:
                    return
                service, scope = session.service, 'manual'
            period_id = getter('period_id')
            if not period_id:
                return
            order_epoch = getter('order_epoch')
            if action == 'sort':
                options = dict((key, getter(key)) for key in ('metric', 'statistic', 'direction', 'chronology'))
                if not service.set_order(scope, group, options, period_id, getter('request_id'), order_epoch):
                    return
            elif action == 'battle_select':
                if not service.select_battle(scope, getter('id'), period_id, getter('request_id'), order_epoch):
                    return
            else:
                raw_page = getter('page')
                if isinstance(raw_page, bytes) and not isinstance(raw_page, text_type):
                    try:
                        raw_page = raw_page.decode('ascii')
                    except UnicodeError:
                        return
                if not isinstance(raw_page, text_type) or len(raw_page) > 8 or not raw_page or any(char not in '0123456789' for char in raw_page):
                    return
                if action == 'map_battles':
                    accepted = service.set_map_battles(scope, getter('map_id'), int(raw_page), period_id,
                                                       getter('chronology'), order_epoch)
                elif action == 'vehicle_battles':
                    accepted = service.set_vehicle_battles(scope, getter('vehicle_id'), int(raw_page), period_id,
                                                           getter('chronology'), order_epoch)
                else:
                    accepted = service.set_page(scope, group, int(raw_page), period_id, getter('request_id'),
                                                getter('anchor_id'), order_epoch, getter('history_anchor_id'))
                if not accepted:
                    return
            self._window_call('refresh')
        elif action == 'language' and self.active_service is not None:
            if getter('account_key') != self.active_key:
                return
            from .config_files import save_language
            if save_language(self.appearance_path, getter('language')):
                self._load_appearance()
                self._window_call('refresh')
            else:
                self._notify(message('language.save_error'))
        elif action == 'window_settings' and self.active_service is not None:
            if getter('account_key') != self.active_key:
                return
            request = getter('request_id')
            if isinstance(request, bytes) and not isinstance(request, text_type):
                try:
                    request = request.decode('ascii')
                except UnicodeError:
                    return
            if (not isinstance(request, text_type) or not 1 <= len(request) <= 64 or
                    any(char not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_.:-' for char in request)):
                return
            from .appearance import window_settings_patch
            from .config_files import save_window_settings
            fields = ('background_transparency', 'maximized', 'restored_width', 'restored_height')
            values = dict((key, getter(key)) for key in fields if getter(key) is not None)
            checked = window_settings_patch(values, command=True)
            allowed = set(fields + ('action', 'account_key', 'request_id'))
            keys = getattr(arg, 'keys', None)
            if callable(keys) and any(key not in allowed for key in keys()):
                checked = None
            saved = checked is not None and save_window_settings(self.appearance_path, checked)
            self._window_settings_result = {'request_id': request, 'saved': bool(saved)}
            # Re-read the actual file even after a rejected concurrent edit or
            # failed publication. The UI rolls back to persisted settings.
            window_only = self._load_appearance(window_settings_only=True)
            if (not window_only or not callable(getattr(self.window, 'publish_window_settings', None)) or
                    not self._window_call('publish_window_settings', self.active_key,
                                          self._presentation['window_settings'], self._window_settings_result)):
                self._window_call('refresh')
        elif action == 'retry_result':
            if getter('account_key') == self.active_key and self._retry_result(getter('arena_id')):
                self._window_call('refresh')
        elif action == 'refresh':
            self._load_appearance()
            service = self.active_service
            if self._instance_tab_enabled and self._instance_session is not None:
                self._ensure_current_history(self._instance_session.service)
            if service is not None:
                if self._ensure_current_history(service):
                    self._refresh_pending_results(service)
                elif service.history_reloading:
                    self._refresh_after_reload = service
            self._schedule_loading()
            self._publish_activity()
            self._window_call('refresh')
        elif action == 'resize':
            self._window_call('resize', getter('width'), getter('height'))

    def _publish_panel(self, kind, request, data, refresh=False):
        payload = dict(data, kind=kind, request_id=request, account_key=self.active_key)
        if refresh:
            # Keep the new settings, translated snapshot and acknowledgement in
            # one model update. Gameface only exposes the latest string value.
            self._panel_update = payload
            try:
                self._window_call('refresh')
            finally:
                self._panel_update = None
        else:
            self._window_call('publish_panel_update', payload)

    def _panel_action(self, action, getter):
        if self.active_service is None or getter('account_key') != self.active_key:
            return
        if action == 'graph_cancel':
            self._graph_job = None
            return
        request = _request_id(getter('request_id'))
        if request is None:
            return
        query = {}
        if action in ('graph_query', 'settings_save'):
            raw = getter('query')
            try:
                if not isinstance(raw, (bytes, text_type)) or len(raw) > 32768:
                    raise ValueError('invalid_panel_data')
                query = json.loads(_text(raw))
                if not isinstance(query, dict):
                    raise ValueError('invalid_panel_object')
            except (TypeError, ValueError, RuntimeError):
                self._publish_panel(action, request, {'error': True})
                return
        if action in ('settings_read', 'settings_save'):
            from .panel_settings import settings_values, save_section
            local_path = os.path.join(self.data_dir, 'config.json')
            data, refresh = {}, False
            if action == 'settings_save':
                section = query.get('section')
                data['saved'] = save_section(self.appearance_path, local_path, section, query.get('patch'))
                if data['saved'] and section != 'startup':
                    self._load_appearance()
                    refresh = True
            data['settings'] = settings_values(self._appearance_config, local_path)
            self._publish_panel(action, request, data, refresh)
            return
        from .graphs import GraphQuery, catalog
        index = self.active_service.graph_index()
        if index is None:
            self._publish_panel(action, request, {'error': True})
        elif action == 'graph_catalog':
            self._publish_panel(action, request, {'catalog': catalog(index, self._localizer)})
        else:
            self._graph_job = None
            try:
                graph = GraphQuery(index, query.get('dimension'), query.get('ids'), query.get('edges'),
                                   query.get('metric'), query.get('statistic'),
                                   include_credits=query.get('include_credits') is True)
            except (TypeError, ValueError):
                self._publish_panel(action, request, {'error': True})
                return
            self._graph_job = (self.active_service, request, graph)
            self._advance_graph()
            self._schedule_loading()

    def _advance_graph(self):
        if self._graph_job is None:
            return
        service, request, graph = self._graph_job
        if service is not self.active_service or not self._window_call('is_open'):
            self._graph_job = None
            return
        if service.graph_index() is not graph.index:
            result = {'stale': True}
        else:
            try:
                if graph.advance():
                    return
                result = graph.result
            except Exception:
                LOG.exception('Could not aggregate the graph query.')
                result = {'error': True}
        self._graph_job = None
        self._publish_panel('graph_query', request, result)

    def _parse_hotkey(self, value):
        try:
            key_name, modifiers = hotkey_parts(value)
            return (getattr(self.api.keys, 'KEY_' + key_name), modifiers)
        except (ValueError, TypeError, AttributeError):
            LOG.warning('Invalid hotkey; using CTRL+F10.')
            fallback = getattr(getattr(self.api, 'keys', None), 'KEY_F10', None)
            return (fallback, {'CTRL'}) if fallback is not None else None

    def _on_key_down(self, event):
        if not self.running or self._hotkey is None:
            return
        try:
            if event.key != self._hotkey[0] or self._hotkey_held:
                return
            self._hotkey_held = True
            pairs = {'CTRL': ('KEY_LCONTROL', 'KEY_RCONTROL'),
                     'SHIFT': ('KEY_LSHIFT', 'KEY_RSHIFT'), 'ALT': ('KEY_LALT', 'KEY_RALT')}
            held = set(name for name, pair in pairs.items()
                       if any(self.api.key_down(getattr(self.api.keys, key)) for key in pair))
            if held == self._hotkey[1]:
                if self._window_call('is_open'):
                    self._window_call('close')
                else:
                    self.open_window()
        except Exception:
            LOG.exception('Configured shortcut handler failed.')

    def _on_key_up(self, event):
        if self.running and self._hotkey and getattr(event, 'key', None) == self._hotkey[0]:
            self._hotkey_held = False


_runtime = None


def init():
    global _runtime
    if _runtime is not None and _runtime.running:
        return
    # Reuse a stopped owner when native teardown was incomplete; a fresh
    # runtime would have no way to retry or gate its old window/footer.
    instance = _runtime if _runtime is not None else Runtime()
    try:
        instance.start()
        _runtime = instance
    except Exception:
        LOG.exception('GRZ Session Stats initialization failed; cleaning up partial initialization.')
        try:
            instance.stop()
        except Exception:
            pass
        _runtime = None if instance.cleanup_complete() else instance


def fini():
    global _runtime
    instance = _runtime
    if instance is not None:
        try:
            instance.stop()
        except Exception:
            LOG.exception('GRZ Session Stats teardown failed.')
        if _runtime is instance and instance.cleanup_complete():
            _runtime = None

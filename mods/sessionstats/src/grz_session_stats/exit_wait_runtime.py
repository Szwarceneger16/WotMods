"""Connect the exit dialog to this launch's battle results and native UI."""
from __future__ import absolute_import, unicode_literals

from collections import OrderedDict
import logging
import time

from .exit_wait import ExitWaitController, ExitWaitQuitHook, LobbyMenuQuitHook, MAX_PENDING, WorldDrawLease
from .exit_wait_audio import AudioMuteLease
from .exit_wait_bonus import ExitWaitBonus
from .exit_wait_garage import GarageSpaceLease
from .exit_wait_quiet import QuietWaitLease
from .exit_wait_view import ExitWaitWindow
from .exit_wait_window import OwnerWindowLease
from .native_battle_reports import NativeBattleReports, NativeReportClient, _arena
from .normalize import _number

LOG = logging.getLogger('grz.sessionstats')


class LiveBattleDamage(object):
    """Keep the damage read from the player's own battle HUD for this launch."""
    def __init__(self, api):
        self.api = api
        self._values = OrderedDict()
        self._binding = None

    def get(self, key):
        return self._values.get(key)

    def track(self, key):
        if self._binding is not None and self._binding[0] == key:
            self._binding[2]()
            return
        self.detach()
        try:
            source = getattr(self.api, 'exit_wait_damage_source', None)
            if not callable(source):
                return
            binding = source(key[1])
            if binding is None:
                return
            event, read = binding

            def sample(*unused):
                if self._binding is None or self._binding[2] is not sample:
                    return
                try:
                    damage = _number(read())
                except Exception:
                    return
                if damage is not None:
                    self._values.pop(key, None)
                    self._values[key] = damage
                    if len(self._values) > MAX_PENDING:
                        self._values.popitem(last=False)

            self._binding = key, event, sample
            event += sample
            sample()
        except Exception:
            self.detach()

    def detach(self):
        binding, self._binding = self._binding, None
        if binding is None:
            return
        _, event, callback = binding
        try:
            event -= callback
        except Exception:
            pass


class ExitWaitRuntime(object):
    def __init__(self, runtime, launch, dialog=None, clock=None):
        self.runtime, self.api = runtime, runtime.api
        self.clock = clock or getattr(time, 'monotonic', getattr(time, 'clock', time.time))
        self.reports, self.menu = None, None
        self._hook_diagnostics = None
        self.live_damage = LiveBattleDamage(self.api)
        bw = self.api.bw
        garage = GarageSpaceLease(bw)

        def stable(snapshot):
            return not garage.restoring and (snapshot['hangar_stable'] or garage.owns_detached(snapshot))

        self.resources = QuietWaitLease(WorldDrawLease(bw, stable=stable),
            OwnerWindowLease(bw, stable=lambda snapshot: not garage.restoring, schedule=self.api.schedule),
            AudioMuteLease(bw),
            self.clock, self.api.schedule, self.api.cancel, garage=garage, scope=self.snapshot)
        if dialog is None:
            dialog = ExitWaitWindow(localizer=lambda: runtime._localizer)
        self.controller = ExitWaitController(self.snapshot, self.api.schedule, self.api.cancel, dialog,
            self.resources, self.clock, self._notice, on_dispatch=self._dispatched, on_wait=self._waiting,
            bonuses=ExitWaitBonus(runtime, live_damage=self.live_damage.get))
        self.quit = ExitWaitQuitHook(bw, self.controller)
        self._bind_reports(launch)

    def _bind_reports(self, launch):
        try:
            from chat_shared import SYS_MESSAGE_TYPE
            from messenger.proto.events import g_messengerEvents
            channel = g_messengerEvents.serviceChannel
            kind = SYS_MESSAGE_TYPE.battleResults.index()
            source = channel.onChatMessageReceived
            display = channel.onServerMessageReceived
        except (ImportError, AttributeError, RuntimeError):
            return
        subscribed = self.runtime._subscribe(source, self._summary, 'battle_summary', optional=True)
        observed = self.runtime._subscribe(display, self._notification, 'battle_notification', optional=True)
        if subscribed and observed:
            self.reports = NativeBattleReports(NativeReportClient(self.api.bw, kind), launch)

    def ensure(self):
        native_ready, menu_ready, fallback = self.quit.ensure(), False, 'none'
        try:
            if self.menu is None:
                menu_class = self.api.exit_wait_menu_class()
                if menu_class is not None:
                    self.menu = LobbyMenuQuitHook(menu_class, self.quit)
            if self.menu is not None:
                menu_ready = self.menu.ensure()
        except (ImportError, AttributeError, RuntimeError, TypeError) as error:
            fallback = type(error).__name__
        state = (native_ready, menu_ready, fallback)
        if state != self._hook_diagnostics:
            self._hook_diagnostics = state
            LOG.info('Exit wait hooks: native=%s menu=%s error=%s', *state)

    def _message(self, key):
        return self.runtime._localizer.messages.get(key, key)

    def _notice(self, reason):
        aliases = {'save_error': 'save_failed', 'storage_error': 'save_failed',
                   'disconnected': 'connection_lost'}
        key = 'exit_wait.reason.' + aliases.get(reason, reason)
        value = self._message(key)
        self.api.notify(value if value != key else self._message('exit_wait.reason.unavailable'))

    def _summary(self, unused_id, summary):
        if self.reports is None or self.api.is_replay() or getattr(summary, 'type', None) != self.reports.client.message_type:
            return
        account = self.runtime._native_account()
        data = getattr(summary, 'data', None)
        if account is not None and type(data) is dict:
            arena = _arena(data.get('arenaUniqueID'))
            if arena is not None:
                self.reports.summary(account, arena)

    def _notification(self, unused_id, data, settings):
        if self.reports is not None and not self.api.is_replay():
            account = self.runtime._native_account()
            if account is not None:
                self.reports.observe(account, data, settings)

    @staticmethod
    def _saved(rows, arena):
        row = rows.get(arena, {})
        return (row.get('_result_seen') is True and row.get('complete') is True and
                row.get('outcome') in ('win', 'loss', 'draw'))

    def snapshot(self):
        value = dict(account=None, mode='none', ready=False, pending=(), processing=False,
                     storage_error=False, hangar_stable=False)
        runtime = self.runtime
        if not runtime.running or self.api.is_replay():
            return value
        service, account, lifecycle = runtime.active_service, runtime.active_key, runtime._lifecycle
        if service is None or account is None:
            return value
        mode, player, stable = self.api.exit_wait_state()
        if runtime._native_account() != account:
            return value
        state = service._state
        observed = (_arena(arena) for key, arena in runtime._observed_arenas if key == account)
        own = sorted(set(arena for arena in observed if arena is not None))
        loading = service.loading or getattr(service, 'history_reloading', False)
        rows = state.get('battles', {})
        pending = tuple((arena, None) for arena in own if loading or not self._saved(rows, arena))
        processing = bool(runtime._processing.get(account, 0) or
                          any((account, arena) in runtime.inflight for arena in own) or
                          own and runtime._bonus_account_key == account)
        storage_error = bool(service.last_error or service.store.read_only or service._closed)
        ready = (mode == 'account' and player is not None and runtime._lifecycle is lifecycle and
                 runtime.active_service is service and runtime.active_key == account and
                 runtime.services.get(account) is service and state.get('account_key') == account and
                 service.account_key == account)
        token = (account, player, id(service), id(lifecycle))
        if ready and not pending and not processing and not storage_error and self.reports is not None:
            if self.controller.model()['state'] in ('waiting', 'releasing'):
                processing = self.reports.awaiting_notice(token, self.clock())
        value.update(account=token, mode=mode, ready=ready, pending=pending, processing=processing,
                     storage_error=storage_error, hangar_stable=bool(ready and stable))
        return value

    def _waiting(self, snapshot):
        if self.reports is not None:
            self.reports.begin_wait(snapshot['account'], [arena for arena, _ in snapshot['pending']])

    def _token(self):
        value = self.snapshot()
        return value['account'] if value['ready'] and not value['storage_error'] else None

    def _dispatched(self, route):
        if self.reports is None:
            return
        token, service = self._token(), self.runtime.active_service
        if token is None or service is None:
            self.reports.wait = None
            return
        self.reports.finish_wait(route, token, service.store.directory,
            lambda arena: self._saved(service._state['battles'], arena), lambda: self._token() == token)

    def poll(self, service):
        self.live_damage.detach()
        self.ensure()
        self.resources.recover_if_needed()
        self.resources.prepare(self.snapshot())
        if self.reports is not None and not self.controller.active:
            token = self._token()
            if token is not None and service is self.runtime.active_service:
                self.reports.restore(token, service.store.directory, lambda: self._token() == token)

    def close(self):
        self.live_damage.detach()
        try:
            self.controller.dispose()
        finally:
            try:
                if self.menu is not None:
                    self.menu.uninstall()
            finally:
                self.quit.uninstall()

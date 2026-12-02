"""Keep the client's own result notification and cache file for the next login."""
from __future__ import absolute_import, unicode_literals

import base64
import errno
import hashlib
import json
import logging
import os
import re
import tempfile
import zlib
from collections import OrderedDict, deque

from .storage import check_json_depth

try:
    _TEXT = (str, unicode)
    _INT = (int, long)
except NameError:
    _TEXT = (str,)
    _INT = (int,)

LOG = logging.getLogger('grz.sessionstats')
_KIND = 'grz.sessionstats.preserved_battle_result'
_SETTINGS = ('isNotify', 'priorityLevel', 'isAlert', 'auxData', 'showAt', 'groupID',
             'messageType', 'messageSubtype', 'lifeTime')
_MAX_NOTICE = 128 * 1024
_MAX_REPORT = 4 * 1024 * 1024
_MAX_UNPACKED = 24 * 1024 * 1024
_MAX_ARCHIVE = 2 * _MAX_REPORT + _MAX_NOTICE
_MAX_NOTICES = 64
_FORMAT_GRACE = 2.0
_RESTORE_ATTEMPTS = 3
_DATA_OPS = set(('PROTO STOP MARK POP POP_MARK DUP FLOAT BINFLOAT INT BININT BININT1 BININT2 '
                 'LONG LONG1 LONG4 NONE NEWTRUE NEWFALSE STRING BINSTRING SHORT_BINSTRING '
                 'UNICODE BINUNICODE EMPTY_LIST APPEND APPENDS LIST EMPTY_TUPLE TUPLE TUPLE1 '
                 'TUPLE2 TUPLE3 EMPTY_DICT DICT SETITEM SETITEMS PUT BINPUT LONG_BINPUT '
                 'GET BINGET LONG_BINGET').split())
_SET_CONSTRUCTORS = frozenset(('__builtin__ set', '__builtin__ frozenset'))


def _arena(value):
    if type(value) in _TEXT + _INT:
        if type(value) in _INT:
            value = str(value)
        if re.match(r'^[1-9][0-9]{0,19}\Z', value) and int(value) < 2**64:
            return str(value)
    return None


def _json_bytes(value):
    return json.dumps(value, ensure_ascii=True, allow_nan=False, separators=(',', ':')).encode('ascii')


def _read_file(path, limit):
    if os.path.islink(path):
        raise ValueError('linked_report_file')
    try:
        with open(path, 'rb') as source:
            raw = source.read(limit + 1)
    except IOError as error:
        if error.errno == errno.ENOENT:
            return None
        raise
    if len(raw) > limit:
        raise ValueError('report_size_limit')
    return raw


def _write_new(path, raw):
    """Publish a complete file on the same volume, without replacing a native file."""
    directory = os.path.dirname(path)
    try:
        os.makedirs(directory)
    except OSError as error:
        if error.errno != errno.EEXIST or not os.path.isdir(directory):
            raise
    if os.path.islink(directory) or os.path.lexists(path):
        return False
    descriptor, temporary = tempfile.mkstemp(prefix='.native-result-', dir=directory)
    try:
        with os.fdopen(descriptor, 'wb') as output:
            output.write(raw)
            output.flush()
            os.fsync(output.fileno())
        if os.path.lexists(path):
            return False
        os.rename(temporary, path)
        return True
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def _data_pickle(raw, allow_sets=False):
    """Check the opcodes before allowing a restored file into WoT's pickle cache."""
    import pickletools
    for operation, argument, position in pickletools.genops(raw):
        name = operation.name
        # Protocol 2 encodes a set with GLOBAL and REDUCE. In the game's
        # compressed blocks these are the only callable globals we admit.
        if allow_sets and name == 'GLOBAL' and argument in _SET_CONSTRUCTORS:
            continue
        if allow_sets and name == 'REDUCE':
            continue
        if name not in _DATA_OPS:
            return False
        if name == 'PROTO' and (position != 0 or argument > 2):
            return False
        if name == 'STOP':
            return position == len(raw) - 1
    return False


def _validate_report(raw, arena, version):
    import pickle
    if not _data_pickle(raw):
        raise ValueError('invalid_report_pickle')
    try:
        envelope = pickle.loads(raw, encoding='bytes')
    except TypeError:  # Python 2.7.
        envelope = pickle.loads(raw)
    if type(envelope) is not tuple or len(envelope) != 2 or envelope[0] != version:
        raise ValueError('incompatible_report')
    packed = envelope[1]
    if type(packed) is not tuple or len(packed) != 4 or _arena(packed[0]) != arena:
        raise ValueError('wrong_report_arena')
    for compressed in packed[1:3]:
        if type(compressed) is not bytes:
            raise ValueError('invalid_report_block')
        stream = zlib.decompressobj()
        expanded = stream.decompress(compressed + b'\0', _MAX_UNPACKED + 1)
        if (len(expanded) > _MAX_UNPACKED or stream.unconsumed_tail or
                stream.unused_data != b'\0' or not _data_pickle(expanded, allow_sets=True)):
            raise ValueError('invalid_report_block')


class _ArchiveFormatter(object):
    def format(self, message, unused_aux_data):
        from messenger.formatters.service_channel_helpers import MessageData
        return [MessageData(*message)]


class NativeReportClient(object):
    """WoT's normal local notification queue and native per-account report cache."""
    def __init__(self, bigworld, message_type):
        self.bw = bigworld
        self.message_type = message_type

    def _channel(self):
        from messenger.m_constants import PROTO_TYPE
        from messenger.proto import proto_getter
        return proto_getter(PROTO_TYPE.BW).get().serviceChannel

    def ready(self):
        from notification.NotificationMVC import g_instance
        return g_instance.getModel() is not None and self._channel() is not None

    def xp_bonus_available(self, arena):
        from helpers import dependency
        from skeletons.gui.battle_results import IBattleResultsService
        service = dependency.instance(IBattleResultsService)
        return bool(service.isAddXPBonusEnabled(int(arena)))

    def report_path(self, arena):
        from shared_utils.account_helpers import BattleResultsCache
        player = self.bw.player()
        name = getattr(player, 'name', None)
        if not isinstance(name, _TEXT) or not name:
            raise ValueError('native_report_account_unavailable')
        root = os.path.abspath(BattleResultsCache.CACHE_DIR)
        folder = os.path.abspath(BattleResultsCache.getFolderName(name, int(arena)))
        if (os.path.normcase(os.path.dirname(folder)) != os.path.normcase(root) or
                not re.match(r'^[A-Z2-7=]+\Z', os.path.basename(folder)) or
                os.path.islink(root) or os.path.islink(folder)):
            raise ValueError('unexpected_native_cache_path')
        return os.path.join(folder, arena + '.dat'), BattleResultsCache.BATTLE_RESULTS_VERSION

    def contains(self, arena):
        return any(type(data) is dict and _arena(data.get('savedData')) == arena and
                   settings.messageType in (None, self.message_type)
                   for _, (_, data, settings) in self._channel().getReadMessages())

    def publish(self, data, settings):
        from gui.shared.notifications import NotificationGuiSettings
        from gui.shared.system_factory import (collectMessengerClientFormatter,
                                               registerMessengerClientFormatter)
        formatter = collectMessengerClientFormatter(_KIND)
        if formatter is None:
            registerMessengerClientFormatter(_KIND, _ArchiveFormatter())
            formatter = collectMessengerClientFormatter(_KIND)
        if type(formatter) is not _ArchiveFormatter:
            return False
        settings = dict(settings, showAt=self.bw.time())
        native = NotificationGuiSettings(**settings)
        return bool(self._channel().pushClientMessage((data, native), _KIND))


class NativeBattleReports(object):
    def __init__(self, client, launch):
        self.client = client
        self.launch = launch
        self.notes = OrderedDict()
        self.summaries = OrderedDict()
        self.owner = None
        self.wait = None
        self.grace_until = None
        self.restore_scope = None
        self.restore_queue = deque()
        self.counts = dict.fromkeys(('observed', 'saved', 'restored', 'existing',
                                      'missing_notice', 'missing_report', 'faults'), 0)

    def _scope(self, owner):
        if owner != self.owner:
            self.owner = owner
            self.notes.clear()
            self.summaries.clear()

    @staticmethod
    def _remember(cache, arena, value):
        cache[arena] = value
        if len(cache) > _MAX_NOTICES:
            cache.popitem(last=False)

    def summary(self, owner, arena):
        self._scope(owner)
        self._remember(self.summaries, arena, True)

    def observe(self, owner, data, settings):
        try:
            if type(data) is not dict or settings.messageType not in (None, self.client.message_type):
                return
            arena = _arena(data.get('savedData'))
            if arena is None or settings.decorator is not None or settings.getCustomEvent() is not None:
                return
            self._scope(owner)
            # The native battle formatter leaves messageType unset. The earlier,
            # typed summary event is the authority for this formatted message.
            if arena not in self.summaries:
                return
            metadata = dict((name, getattr(settings, name)) for name in _SETTINGS)
            serialized = _json_bytes((data, metadata))
            if len(serialized) > _MAX_NOTICE:
                raise ValueError('notification_size_limit')
            notice = json.loads(serialized.decode('ascii'))
            check_json_depth(notice)
            self._remember(self.notes, arena, notice)
            self.counts['observed'] += 1
        except Exception:
            self._fault()

    def begin_wait(self, token, arenas):
        self._scope(token[0])
        self.wait = (token, tuple(arenas))
        self.grace_until = None

    def awaiting_notice(self, token, now):
        wait = self.wait
        missing = (wait is not None and wait[0] == token and
                   any(arena in self.summaries and arena not in self.notes for arena in wait[1]))
        if not missing:
            return False
        if self.grace_until is None:
            self.grace_until = now + _FORMAT_GRACE
        return now < self.grace_until

    def finish_wait(self, route, token, directory, saved, still_current):
        wait, self.wait = self.wait, None
        if route != 'complete' or wait is None or wait[0] != token:
            return
        for arena in wait[1]:
            if not still_current() or not saved(arena):
                continue
            notice = self.notes.get(arena)
            if notice is None:
                self.counts['missing_notice'] += 1
                continue
            try:
                path, version = self.client.report_path(arena)
                raw = _read_file(path, _MAX_REPORT)
                if raw is None:
                    self.counts['missing_report'] += 1
                    continue
                _validate_report(raw, arena, version)
                envelope = dict(schema=1, launch=self.launch, arena=arena, version=version,
                                account=os.path.basename(directory), notification=notice,
                                sha256=hashlib.sha256(raw).hexdigest(),
                                report=base64.b64encode(raw).decode('ascii'))
                if still_current() and _write_new(self._archive_path(directory, arena), _json_bytes(envelope)):
                    self.counts['saved'] += 1
                    self._log_xp_bonus(arena, 'archived')
            except Exception:
                self._fault()

    @staticmethod
    def _archive_path(directory, arena):
        return os.path.join(directory, 'native_results', arena + '.json')

    def restore(self, token, directory, still_current):
        try:
            if not self.client.ready() or not still_current():
                return
            if self.restore_scope != token:
                folder = os.path.join(directory, 'native_results')
                names = os.listdir(folder) if os.path.isdir(folder) and not os.path.islink(folder) else []
                arenas = sorted(name[:-5] for name in names
                                if name.endswith('.json') and _arena(name[:-5]) == name[:-5])
                self.restore_queue = deque((arena, _RESTORE_ATTEMPTS, False) for arena in arenas)
                self.restore_scope = token
            if not self.restore_queue:
                return
            arena, attempts_left, delivered = self.restore_queue.popleft()
            try:
                if not delivered:
                    delivered = self._restore_one(directory, arena, still_current)
                    if delivered is None:
                        return
                if delivered and still_current():
                    os.unlink(self._archive_path(directory, arena))
                    return
            except (IOError, OSError) as error:
                if delivered and error.errno == errno.ENOENT:
                    return
                self._fault()
            except RuntimeError:
                # The native notification UI can become unavailable after ready().
                self._fault()
            if attempts_left > 1 and self.restore_scope == token:
                self.restore_queue.append((arena, attempts_left - 1, delivered))
        except Exception:
            self._fault()

    def _restore_one(self, directory, arena, still_current):
        """Return True to remove the archive, False to retry, or None to keep it."""
        archive = self._archive_path(directory, arena)
        contents = _read_file(archive, _MAX_ARCHIVE)
        if contents is None:
            return
        saved = json.loads(contents.decode('ascii'))
        check_json_depth(saved)
        if saved.get('launch') == self.launch:
            return
        if (saved.get('schema') != 1 or _arena(saved.get('arena')) != arena or
                saved.get('account') != os.path.basename(directory)):
            raise ValueError('invalid_native_archive')
        data, settings = saved['notification']
        if (type(data) is not dict or _arena(data.get('savedData')) != arena or
                set(settings) != set(_SETTINGS) or settings['messageType'] not in (None, self.client.message_type) or
                len(_json_bytes((data, settings))) > _MAX_NOTICE):
            raise ValueError('incompatible_result_notification')
        raw = base64.b64decode(saved['report'].encode('ascii'))
        if len(raw) > _MAX_REPORT or hashlib.sha256(raw).hexdigest() != saved['sha256']:
            raise ValueError('invalid_report_integrity')
        path, version = self.client.report_path(arena)
        if saved['version'] != version:
            return  # Retain an archive from an incompatible client build.
        _validate_report(raw, arena, version)
        if not still_current():
            return False
        existing = _read_file(path, _MAX_REPORT)
        if existing is None:
            if not _write_new(path, raw):
                return False
        elif existing != raw:
            _validate_report(existing, arena, version)
        if not still_current():
            return False
        if self.client.contains(arena) or self.owner == self.restore_scope[0] and arena in self.notes:
            self.counts['existing'] += 1
        elif self.client.publish(data, settings):
            self.counts['restored'] += 1
        else:
            return False
        self._log_xp_bonus(arena, 'restored')
        return True

    def _log_xp_bonus(self, arena, stage):
        try:
            available = self.client.xp_bonus_available(arena)
            LOG.info('Native battle result XP availability: stage=%s enabled=%d', stage, int(available))
        except Exception:
            pass

    def _fault(self):
        self.counts['faults'] += 1
        LOG.info('Native battle result preservation fault; ordinary statistics remain active.')

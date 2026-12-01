"""Minimize and restore the current game window when supported."""
from __future__ import absolute_import, unicode_literals

import logging
import os
import sys

from .exit_wait_window_system import SystemWindowLease

try:
    _INTS, _TEXT = (int, long), (str, unicode)
except NameError:
    _INTS, _TEXT = (int,), (str,)

STATUS_NAMES = tuple('exit_wait_window_' + name for name in (
    'owned', 'failed', 'supported', 'mode_known', 'mode', 'minimized', 'user_restored', 'preflights', 'attempts', 'minimizations',
    'restore_attempts', 'restorations', 'source_refusals', 'unsupported', 'faults'))

LOG = logging.getLogger('grz.sessionstats')
_SW_SHOWNORMAL = 1
_SW_SHOWMAXIMIZED = 3
_SW_SHOWNOACTIVATE = 4
_SW_MINIMIZE = 6


def _can_minimize(window):
    return not window[5] and window[4] == (_SW_SHOWMAXIMIZED if window[6] else _SW_SHOWNORMAL)


def _native_backend():
    if sys.platform != 'win32' or os.path.basename(sys.executable).lower() != 'worldoftanks.exe':
        return None
    try:
        import ctypes
    except (ImportError, AttributeError):
        return None
    return _WindowsBackend(ctypes, os.path.dirname(os.path.dirname(os.path.realpath(sys.executable))))


class _WindowsBackend(object):
    """Every native write rechecks the exact HWND/PID/thread/class identity."""
    def __init__(self, c, root):
        self.c, self.root = c, os.path.realpath(root)
        self.k, self.u = c.WinDLL('kernel32', use_last_error=True), c.WinDLL('user32', use_last_error=True)
        dword, sint = c.c_uint32, c.c_int32
        class Point(c.Structure):
            _fields_ = [(str(name), kind) for name, kind in (('x', sint), ('y', sint))]
        class Rect(c.Structure):
            _fields_ = [(str(name), kind) for name, kind in (('left', sint), ('top', sint), ('right', sint), ('bottom', sint))]
        class Placement(c.Structure):
            _fields_ = [(str(name), kind) for name, kind in (('length', dword), ('flags', dword), ('showCmd', dword),
                        ('minPosition', Point), ('maxPosition', Point), ('normalPosition', Rect))]
        self.Placement = Placement
        self.EnumProc = c.WINFUNCTYPE(c.c_int, c.c_void_p, c.c_ssize_t)
        signatures = (
            (self.k.GetCurrentProcessId, [], dword),
            (self.k.GetModuleFileNameW, [c.c_void_p, c.c_wchar_p, dword], dword),
            (self.u.EnumWindows, [self.EnumProc, c.c_ssize_t], c.c_int),
            (self.u.GetWindowThreadProcessId, [c.c_void_p, c.POINTER(dword)], dword),
            (self.u.GetWindow, [c.c_void_p, c.c_uint], c.c_void_p),
            (self.u.GetClassNameW, [c.c_void_p, c.c_wchar_p, c.c_int], c.c_int),
            (self.u.GetWindowPlacement, [c.c_void_p, c.POINTER(Placement)], c.c_int),
            (self.u.ShowWindow, [c.c_void_p, c.c_int], c.c_int),
        )
        for name in ('IsWindow', 'IsWindowVisible', 'IsIconic', 'IsZoomed'):
            signatures += ((getattr(self.u, name), [c.c_void_p], c.c_int),)
        for function, arguments, result in signatures:
            function.argtypes, function.restype = arguments, result
        self.pid = int(self.k.GetCurrentProcessId())
        self._image()

    def _image(self):
        text = self.c.create_unicode_buffer(32768)
        size = int(self.k.GetModuleFileNameW(None, text, len(text)))
        expected = os.path.join(self.root, 'win64', 'WorldOfTanks.exe')
        if (not 0 < size < len(text) or self.pid != int(self.k.GetCurrentProcessId()) or
                os.path.normcase(os.path.realpath(text.value)) != os.path.normcase(os.path.realpath(expected))):
            raise ValueError('not_own_game_image')

    def _read(self, hwnd):
        self._image()
        c, u = self.c, self.u
        pid = c.c_uint32()
        thread = int(u.GetWindowThreadProcessId(hwnd, c.byref(pid)))
        if (not u.IsWindow(hwnd) or pid.value != self.pid or not thread or
                not u.IsWindowVisible(hwnd) or u.GetWindow(hwnd, 4)):
            raise ValueError('not_own_main_window')
        text = c.create_unicode_buffer(257)
        if not 0 < int(u.GetClassNameW(hwnd, text, len(text))) < len(text):
            raise ValueError('window_class_unavailable')
        place = self.Placement();place.length = c.sizeof(place)
        if not u.GetWindowPlacement(hwnd, c.byref(place)):
            raise ValueError('window_placement_unavailable')
        rect = place.normalPosition
        return (int(hwnd), self.pid, thread, text.value, int(place.showCmd),
                bool(u.IsIconic(hwnd)), bool(u.IsZoomed(hwnd)),
                (int(rect.left), int(rect.top), int(rect.right), int(rect.bottom)))

    def pick(self):
        self._image();found, count = [], [0]
        def visit(hwnd, unused):
            count[0] += 1
            if count[0] > 512:
                return 0
            pid = self.c.c_uint32()
            self.u.GetWindowThreadProcessId(hwnd, self.c.byref(pid))
            if pid.value == self.pid and self.u.IsWindowVisible(hwnd) and not self.u.GetWindow(hwnd, 4):
                found.append(int(hwnd))
            return 1
        callback = self.EnumProc(visit)
        ok = self.u.EnumWindows(callback, 0)
        if not ok or count[0] > 512 or len(found) != 1:
            return None
        return self._read(found[0])

    def inspect(self, identity):
        current = self._read(identity[0])
        if current[:4] != identity[:4]:
            raise ValueError('window_identity_changed')
        return current

    def minimize(self, identity):
        current = self.inspect(identity)
        if not _can_minimize(current):
            return False
        self.u.ShowWindow(identity[0], _SW_MINIMIZE)  # Result is prior visibility.
        return self.inspect(identity)[5]

    def restore(self, identity):
        current = self.inspect(identity)
        if not current[5]:
            return True
        # Windows restores the previous size, including a maximized state.
        self.u.ShowWindow(identity[0], _SW_SHOWNOACTIVATE)
        current = self.inspect(identity)
        return not current[5] and current[4] == identity[4] and current[6] == identity[6]


def _state(value):
    return (type(value) is tuple and len(value) == 8 and
            all(type(v) in _INTS and v > 0 for v in value[:3]) and
            type(value[3]) in _TEXT and 1 <= len(value[3]) <= 256 and
            type(value[4]) in _INTS and type(value[5]) is bool and type(value[6]) is bool and
            type(value[7]) is tuple and len(value[7]) == 4 and all(type(v) in _INTS for v in value[7]))


class OwnerWindowLease(object):
    def __init__(self, bigworld, backend=None, stable=None, schedule=None):
        self.bw, self.backend = bigworld, backend
        self.stable = stable
        self._system = SystemWindowLease(schedule) if callable(schedule) else None
        self._using_system = False
        self._backend_tried = backend is not None
        self._player = self._account = self._target = None
        self._owned = self._attempted = self._busy = self._restore_requested = False
        self._generation = 0
        self._supported = self._minimized = self._user_restored = self.failed = False
        self._mode_known, self._mode = False, 0
        self._counts = dict.fromkeys(STATUS_NAMES, 0)

    def _count(self, field):
        self._counts['exit_wait_window_'+field] += 1

    def _scope(self, snapshot):
        token = snapshot.get('account') if type(snapshot) is dict else None
        return (type(token) is tuple and len(token) == 4 and type(token[0]) in _TEXT and
                1 <= len(token[0]) <= 128 and all(type(v) in _INTS and v > 0 for v in token[1:]) and
                type(snapshot.get('mode')) in _TEXT and snapshot['mode'] == 'account' and snapshot.get('ready') is True and
                (self.stable(snapshot) is True if self.stable is not None else snapshot.get('hangar_stable') is True) and
                id(self.bw.player()) == token[1])

    def _backend(self):
        if not self._backend_tried:
            self._backend_tried = True
            self.backend = _native_backend()
        return self.backend

    def prepare(self, snapshot):
        """Read-only capability check, with neither minimize nor lease authority."""
        if self._busy:
            return False
        self._busy = True
        generation = self._generation
        self._count('preflights')
        try:
            if not self._scope(snapshot):
                self._count('source_refusals');self.failed = True
                return False
            player = self.bw.player()
            # Observational only: neither guess enum meanings nor change mode.
            getter = getattr(self.bw, 'getWindowMode', None)
            try:mode = getter() if callable(getter) else None
            except Exception:mode = None
            self._mode_known = type(mode) in _INTS and 0 <= mode <= 255
            self._mode = int(mode) if self._mode_known else 0
            backend = self._backend()
            target = backend.pick() if backend is not None else None
            if (generation != self._generation or self.bw.player() is not player or
                    not self._scope(snapshot) or generation != self._generation):
                return False
            if backend is None:
                self._supported = self._system is not None and self._system.available
            else:
                self._supported = bool(_state(target) and _can_minimize(target))
            self.failed = not self._supported
            if self.failed:self._count('unsupported')
            return self._supported
        except Exception:
            self._count('faults');self.failed = True
            return False
        finally:
            self._busy = False
            if self._restore_requested:
                self._restore_requested = False
                self.restore()

    def suspend(self, snapshot):
        if self._owned or self._attempted:
            return self.maintain(snapshot)
        if self._busy:
            return False
        self._busy = True
        generation = self._generation
        self._attempted = True
        self._count('attempts')
        outcome, show = 'fault', 0
        try:
            if not self._scope(snapshot):
                outcome = 'scope_unavailable'
                self._count('source_refusals');self.failed = True
                return False
            self._player, self._account = self.bw.player(), snapshot['account']
            if self._backend() is None:
                if self._system is not None and self._system.suspend():
                    self._using_system = self._supported = True
                    self.failed = False
                    outcome = 'system_pending'
                    return True
                outcome = 'backend_unavailable'
                self._count('unsupported');self.failed = True
                return False
            target = self.backend.pick()
            if (generation != self._generation or self.bw.player() is not self._player or
                    not self._scope(snapshot) or generation != self._generation):
                outcome = 'scope_changed'
                return False
            if not _state(target):
                outcome = 'window_unavailable'
                self._count('unsupported');self.failed = True
                return False
            show = target[4]
            if target[5]:
                outcome = 'already_minimized'
                return True  # Already minimized by the user: acquire no lease.
            if not _can_minimize(target):
                outcome = 'placement_unsupported'
                self._count('unsupported');self.failed = True
                return False
            self._supported = True
            self._target, self._owned = target, True
            if not self.backend.minimize(target):
                outcome = 'minimize_unconfirmed'
                raise ValueError('window_not_minimized')
            current = self.backend.inspect(target)
            if generation != self._generation or not self._owned:
                outcome = 'scope_changed'
                return False
            if (not _state(current) or current[:4] != target[:4] or not current[5] or
                    self.bw.player() is not self._player):
                outcome = 'minimize_unconfirmed'
                raise ValueError('window_not_minimized')
            self._minimized = True;self._count('minimizations');self.failed = False
            outcome = 'minimized'
            return True
        except Exception:
            self._count('faults');self.failed = True
            self._restore_requested = True
            return False
        finally:
            self._busy = False
            try:
                LOG.info('Exit wait window: outcome=%s show=%s', outcome, show)
            except Exception:
                pass
            if self._restore_requested:
                self._restore_requested = False
                self.restore()

    def maintain(self, snapshot):
        # User restoration must remain usable for Exit Now/Return. No setter.
        if not self._owned and not self._using_system:
            return not self.failed
        generation = self._generation
        try:
            if not self._scope(snapshot) or snapshot['account'] != self._account or self.bw.player() is not self._player:
                self._count('source_refusals');self.restore()
                return False
            if self._using_system:
                return not self._system.failed
            current = self.backend.inspect(self._target)
            if generation != self._generation or not self._owned:
                return False
            if not _state(current) or current[:4] != self._target[:4]:
                raise ValueError('window_identity_changed')
            if not current[5]:
                self._user_restored = True
                self._owned = self._minimized = False
                self._target = self._account = self._player = None
            return True
        except Exception:
            self._count('faults');self.failed = True
            self.restore()
            return False

    def restore(self):
        self._generation += 1
        if self._busy:
            self._restore_requested = True
            return True
        self._busy = True
        self._restore_requested = False
        self._attempted = False
        try:
            self._using_system = False
            if not self._owned:
                self._player = self._account = self._target = None
                return self._system.restore() if self._system is not None else True
            # Acquisition is Account-scoped; restoration owns a process
            # window. A battle/account transition must not strand that SAME
            # verified HWND minimized. The backend rechecks its complete
            # HWND/PID/thread/class/current-image identity before every write.
            target = self._target
            current = self.backend.inspect(target)
            if not _state(current) or current[:4] != target[:4]:
                raise ValueError('window_identity_changed')
            if current[5]:
                self._count('restore_attempts')
                if not self.backend.restore(target):
                    raise ValueError('window_not_restored')
                current = self.backend.inspect(target)
                if not _state(current) or current[:4] != target[:4] or current[5]:
                    raise ValueError('window_not_restored')
                self._count('restorations')
            else:
                self._user_restored = True
            self._owned = self._minimized = False
            self._player = self._account = self._target = None
            return True
        except Exception:
            self._count('faults');self.failed = True
            return False  # Keep a bounded explicit retry possible; no worker.
        finally:
            self._busy = False
            # Reentrant cancel asks for the restoration already being done;
            # never recurse through a provider or start a cleanup worker.
            self._restore_requested = False

    def status(self):
        result = dict(self._counts)
        result.update(exit_wait_window_owned=int(self._owned), exit_wait_window_failed=int(self.failed),
                      exit_wait_window_supported=int(self._supported),
                      exit_wait_window_mode_known=int(self._mode_known), exit_wait_window_mode=self._mode,
                      exit_wait_window_minimized=int(self._minimized), exit_wait_window_user_restored=int(self._user_restored))
        return result

    def __repr__(self):
        return '<OwnerWindowLease private>'

    def __reduce_ex__(self, protocol):
        raise TypeError('private_window_lease_unserializable')

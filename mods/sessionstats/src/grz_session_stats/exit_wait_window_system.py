"""Use the Windows window API when the embedded Python cannot load ctypes."""
from __future__ import absolute_import, unicode_literals

import base64
import logging
import os


LOG = logging.getLogger('grz.sessionstats')
_CREATE_NO_WINDOW = 0x08000000
_POLL_SECONDS = 0.1
_MAX_POLLS = 80
_OUTCOMES = frozenset(('minimized', 'restored', 'already_minimized', 'already_restored',
                       'window_unavailable', 'identity_changed', 'unconfirmed', 'fault'))

# The only variable inputs are the current PID and an optional window identity
# returned by the minimize command. HWNDs and process metadata stay local.
_SCRIPT = r"""
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$game = $null
try {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class GrzExitWindow {
    [StructLayout(LayoutKind.Sequential)]
    private struct Rect {
        public int left, top, right, bottom;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Placement {
        public uint length, flags, show;
        public int minX, minY, maxX, maxY;
        public Rect normal;
    }

    private delegate bool EnumCallback(IntPtr window, IntPtr unused);
    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumCallback callback, IntPtr unused);
    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll")] private static extern bool GetWindowPlacement(IntPtr window, ref Placement placement);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr window, uint command);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
    [DllImport("user32.dll")] public static extern uint GetClassLongW(IntPtr window, int index);
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr window, int command);

    // Utility windows may come first. Use the unique largest owned popup or
    // frame, including a minimized window's previous rectangle.
    public static IntPtr FindMainWindow(uint wantedPid) {
        IntPtr best = IntPtr.Zero;
        long bestArea = 0;
        bool ok = EnumWindows(delegate(IntPtr window, IntPtr unused) {
            uint owner;
            if (GetWindowThreadProcessId(window, out owner) == 0 || owner != wantedPid ||
                    !IsWindowVisible(window) || GetWindow(window, 4) != IntPtr.Zero)
                return true;
            Rect rect;
            if (IsIconic(window)) {
                Placement placement = new Placement();
                placement.length = (uint)Marshal.SizeOf(typeof(Placement));
                if (!GetWindowPlacement(window, ref placement))
                    return true;
                rect = placement.normal;
            } else if (!GetWindowRect(window, out rect)) {
                return true;
            }
            long width = (long)rect.right - rect.left;
            long height = (long)rect.bottom - rect.top;
            if (width <= 0 || height <= 0)
                return true;
            long area = width * height;
            if (area > bestArea) {
                best = window;
                bestArea = area;
            } else if (area == bestArea) {
                best = IntPtr.Zero;
            }
            return true;
        }, IntPtr.Zero);
        return ok ? best : IntPtr.Zero;
    }
}
'@
    $game = [Diagnostics.Process]::GetProcessById($gamePid)
    $null = $game.Handle
    $image = $game.MainModule.FileName
    if ($game.SessionId -ne [Diagnostics.Process]::GetCurrentProcess().SessionId -or
            [IO.Path]::GetFileName($image) -ine 'WorldOfTanks.exe' -or
            [IO.Path]::GetFileName([IO.Path]::GetDirectoryName($image)) -ine 'win64') {
        [Console]::WriteLine('identity_changed')
        return
    }
    $started = $game.StartTime.ToUniversalTime().Ticks
    $restoring = $identity[0] -ne 0
    if ($restoring -and $started -ne $identity[0]) {
        [Console]::WriteLine('identity_changed')
        return
    }
    $window = if ($restoring) { [IntPtr]([Int64]$identity[1]) } else { [GrzExitWindow]::FindMainWindow($gamePid) }
    if ($window -eq [IntPtr]::Zero) {
        [Console]::WriteLine('window_unavailable')
        return
    }
    [UInt32]$owner = 0
    $thread = [GrzExitWindow]::GetWindowThreadProcessId($window, [ref]$owner)
    $atom = [GrzExitWindow]::GetClassLongW($window, -32)
    if ($game.HasExited -or $owner -ne $gamePid -or $thread -eq 0 -or $atom -eq 0 -or
            [GrzExitWindow]::GetWindow($window, 4) -ne [IntPtr]::Zero -or
            -not [GrzExitWindow]::IsWindowVisible($window) -or
            ($restoring -and ($thread -ne $identity[2] -or $atom -ne $identity[3]))) {
        [Console]::WriteLine('identity_changed')
        return
    }
    $iconic = [GrzExitWindow]::IsIconic($window)
    if ($restoring -and -not $iconic) {
        [Console]::WriteLine('already_restored')
        return
    }
    if (-not $restoring -and $iconic) {
        [Console]::WriteLine('already_minimized')
        return
    }
    if ($restoring) {
        $command = 4 # SW_SHOWNOACTIVATE
        $zoomed = $identity[4] -eq 1
    } else {
        $command = 6 # SW_MINIMIZE
        $zoomed = [GrzExitWindow]::IsZoomed($window)
        [Console]::WriteLine(('target {0} {1} {2} {3} {4}' -f
            $started, $window.ToInt64(), $thread, $atom, [int]$zoomed))
    }
    $currentThread = [GrzExitWindow]::GetWindowThreadProcessId($window, [ref]$owner)
    if ($game.HasExited -or $owner -ne $gamePid -or $currentThread -ne $thread -or
            [GrzExitWindow]::GetClassLongW($window, -32) -ne $atom) {
        [Console]::WriteLine('identity_changed')
        return
    }
    if ([GrzExitWindow]::ShowWindowAsync($window, $command)) {
        foreach ($attempt in 1..20) {
            $iconic = [GrzExitWindow]::IsIconic($window)
            if ($restoring) {
                if (-not $iconic -and [GrzExitWindow]::IsZoomed($window) -eq $zoomed) {
                    [Console]::WriteLine('restored')
                    return
                }
            } elseif ($iconic) {
                [Console]::WriteLine('minimized')
                return
            }
            Start-Sleep -Milliseconds 25
        }
    }
    [Console]::WriteLine('unconfirmed')
} catch {
    [Console]::WriteLine('fault')
} finally {
    if ($null -ne $game) { $game.Dispose() }
}
"""


def _powershell():
    root = os.environ.get('SystemRoot', '')
    if os.name == 'nt' and os.path.isabs(root):
        executable = os.path.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
        if os.path.isfile(executable):
            return executable
    return None


def _encoded_command(pid, target):
    identity = target or (0, 0, 0, 0, 0)
    source = '$gamePid = %d\n$identity = @(%d, %d, %d, %d, %d)\n' % ((pid,) + identity) + _SCRIPT
    return base64.b64encode(source.encode('utf-16le')).decode('ascii')


def _output(raw):
    if len(raw) > 512:
        return 'fault', None
    outcome, target = 'fault', None
    for line in raw.decode('ascii').splitlines():
        if line in _OUTCOMES:
            outcome = line
        elif line.startswith('target '):
            fields = line.split()[1:]
            if (len(fields) == 5 and all(field.isdigit() for field in fields) and
                    fields[-1] in ('0', '1')):
                values = tuple(int(field) for field in fields)
                if all(value > 0 for value in values[:4]):
                    target = values
    return outcome, target


class SystemWindowLease(object):
    """Run a bounded command per operation and poll without waiting on the game thread."""
    def __init__(self, schedule, launch=None):
        self.schedule = schedule
        self.executable = _powershell() if launch is None else None
        self.launch = launch or self._launch
        self.available = callable(schedule) and (launch is not None or self.executable is not None)
        self.failed = False
        self._job = None
        self._target = None
        self._release_requested = False

    def _launch(self, target):
        import subprocess
        command = [self.executable, '-NoLogo', '-NoProfile', '-NonInteractive',
                   '-EncodedCommand', _encoded_command(os.getpid(), target)]
        return subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                stderr=subprocess.PIPE, creationflags=_CREATE_NO_WINDOW)

    def suspend(self):
        if not self.available or self._job is not None or self._target is not None:
            return False
        self._release_requested = False
        return self._start(None)

    def restore(self):
        self._release_requested = True
        if self._job is None and self._target is not None:
            return self._start(self._target)
        return True

    def _start(self, target):
        try:
            job = {'process': self.launch(target), 'restoring': target is not None,
                   'polls': 0, 'terminated': False}
        except Exception:
            self.failed = True
            self._log('launch_failed')
            return False
        self._job = job
        self.failed = False
        return self._queue(job)

    def _queue(self, job):
        try:
            if self.schedule(_POLL_SECONDS, lambda: self._poll(job)) is not None:
                return True
        except Exception:
            pass
        self._terminate(job)
        self._finish(job, 'poll_unavailable', None)
        return False

    @staticmethod
    def _terminate(job):
        try:
            job['process'].terminate()
        except Exception:
            pass
        job['terminated'] = True

    def _poll(self, job):
        if self._job is not job:
            return
        process = job['process']
        try:
            if process.poll() is None:
                job['polls'] += 1
                if job['polls'] == _MAX_POLLS:
                    self._terminate(job)
                elif job['polls'] > _MAX_POLLS:
                    self._finish(job, 'timeout', None)
                    return
                self._queue(job)
                return
            stdout, _ = process.communicate()
            outcome, target = _output(stdout)
            if job['terminated']:
                outcome = 'timeout'
        except Exception:
            outcome, target = 'fault', None
        self._finish(job, outcome, target)

    def _finish(self, job, outcome, target):
        self._job = None
        restoring = job['restoring']
        if outcome == 'minimized' and target is None:
            outcome = 'fault'
        success = ('restored', 'already_restored') if restoring else ('minimized', 'already_minimized')
        self.failed = outcome not in success
        self._log(outcome)
        if restoring:
            if not self.failed or outcome == 'identity_changed':
                self._target = None
            return
        self._target = target if outcome != 'identity_changed' else None
        if self._release_requested and self._target is not None:
            self._start(self._target)

    @staticmethod
    def _log(outcome):
        try:
            LOG.info('Exit wait system window: outcome=%s', outcome)
        except Exception:
            pass

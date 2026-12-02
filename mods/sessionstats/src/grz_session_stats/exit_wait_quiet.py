"""Temporary waiting resources; network/account/result processing stay active."""
from __future__ import absolute_import, unicode_literals
import math
import gc

try:
    _INTS = (int, long)
except NameError:
    _INTS = (int,)


class QuietWaitLease(object):
    def __init__(self, render, window, audio, clock, schedule=None, cancel=None, garage=None, scope=None,
                 on_detached=None):
        self.render, self.window, self.audio, self.clock = render, window, audio, clock
        self.failed = False
        self._held = self._background_held = self._closing = False
        self._recover_at = None
        self._prepared = False
        self.schedule, self.cancel = schedule, cancel
        self._recovery = self._recovery_marker = None
        self.garage, self.scope = garage, scope
        self.on_detached = on_detached
        self._loading_garage = None
        self._skip_garage = False
        self._generation = 0
        self._restore_handle = self._restore_marker = self._restore_deadline = None
        self._garage_restore_active = False
        self._restore_faults = self._gc_runs = 0

    def owns_detached(self, snapshot):
        if self.garage is None or self.garage.restoring:
            return False
        try:return self.garage.owns_detached(snapshot) is True
        except Exception:return False

    def _cancel_restore(self, clear_deadline=True):
        handle, self._restore_handle = self._restore_handle, None
        self._restore_marker = None
        if clear_deadline:self._restore_deadline = None
        if handle is not None and callable(self.cancel):
            try:self.cancel(handle)
            except Exception:pass

    def _abandon_render(self):
        abandon = getattr(self.render, 'abandon', None)
        if callable(abandon):
            try:abandon()
            except Exception:pass

    def _restore_step(self):
        if self.garage is None or self._skip_garage:return 'none'
        try:
            if self.garage.lost:return 'lost'
            if not self.garage.needs_restore:
                return 'ready' if self._garage_restore_active and self.garage.restore_ready else 'none'
            self._garage_restore_active = True
            if callable(self.scope):self.garage.maintain(self.scope())
            if self.garage.lost:return 'lost'
            if self.garage.restore() is True:return 'ready'
            if self.garage.lost:return 'lost'
            return 'pending' if self.garage.needs_restore else 'lost'
        except Exception:
            self._restore_faults += 1
            return 'lost'

    def _finish_restore(self, state):
        generation = self._generation
        self._cancel_restore()
        if generation != self._generation:return True
        result = True
        if state == 'lost':
            self._abandon_render()
        else:
            restore = (getattr(self.render, 'restore_after_reload', self.render.restore)
                       if state == 'ready' else self.render.restore)
            try:result = restore()
            except Exception:result = False
        if generation != self._generation:return True
        self._background_held = False
        for resource in (self.audio, self.window):
            try:
                if resource.restore() is False:result = False
            except Exception:result = False
            if generation != self._generation:return True
        self._held = self._garage_restore_active = self._skip_garage = False
        self._recover_at = None
        return result

    def _queue_restore(self, generation):
        if self._restore_deadline is None:
            try:
                now = self.clock()
                if type(now) not in _INTS+(float,) or math.isnan(now) or math.isinf(now) or not 0 <= now <= 10**12:
                    raise ValueError('invalid_restore_clock')
                self._restore_deadline = now+60.0
            except Exception:
                self._restore_faults += 1
                return self._finish_restore('lost')
        marker = object()
        self._restore_marker = marker
        scheduling, inline = [True], [False]
        def advance():
            if self._restore_marker is not marker or self._generation != generation:return
            if scheduling[0]:inline[0] = True;return
            self._restore_handle = None
            if self._closing:
                self._cancel_restore();return
            state = self._restore_step()
            if self._generation != generation or self._restore_marker is not marker:return
            if state != 'pending':self._finish_restore(state);return
            try:
                stamp = self.clock()
                expired = (type(stamp) not in _INTS+(float,) or math.isnan(stamp) or math.isinf(stamp) or
                           not 0 <= stamp <= 10**12 or stamp >= self._restore_deadline)
            except Exception:expired = True
            if expired:
                self._restore_faults += 1
                self._finish_restore('lost')
            else:self._queue_restore(generation)
        try:handle = self.schedule(0.25, advance) if callable(self.schedule) else None
        except Exception:handle = None
        finally:scheduling[0] = False
        if self._restore_marker is not marker or self._generation != generation:
            if handle is not None and callable(self.cancel):
                try:self.cancel(handle)
                except Exception:pass
            return True
        if handle is None or inline[0]:
            self._restore_handle = handle
            self._restore_faults += 1
            return self._finish_restore('lost')
        self._restore_handle = handle
        return True

    def _cancel_recovery(self):
        handle, self._recovery = self._recovery, None
        self._recovery_marker = None
        if handle is not None and callable(self.cancel):
            try:self.cancel(handle)
            except Exception:pass

    def prepare(self, snapshot):
        if self._prepared or snapshot.get('hangar_stable') is not True:
            return
        self._prepared = True
        for resource in (self.audio, self.window, self.garage):
            try:
                prepare = getattr(resource, 'prepare', None)
                if callable(prepare):prepare(snapshot)
            except Exception:pass

    def _hold_background(self, snapshot, generation):
        if self._background_held:
            return True
        self._background_held = True
        # Optional platform failures must not interrupt result collection.
        for resource in (self.audio, self.window):
            try:
                resource.suspend(snapshot)
            except Exception:
                pass
            if generation != self._generation:
                return False
        return True

    def suspend(self, snapshot):
        if self._restore_marker is not None or self.garage is not None and self.garage.restoring:
            return False
        self._generation += 1
        generation = self._generation
        self._cancel_recovery()
        self._closing = False
        self._recover_at = None
        self.failed = False
        if self.garage is not None and self.garage.lost and not self._skip_garage:
            # Recover scene suspension only for a newly validated scope.
            self.garage.prepare(snapshot)
            if generation != self._generation:
                return False
            self._skip_garage = self.garage.lost
        inspect = getattr(self.garage, 'inspect_unload', None)
        if callable(inspect) and not self._skip_garage:
            current = inspect(snapshot)
            if generation != self._generation:
                return False
            if self._loading_garage is not None and (current is None or current[0] != self._loading_garage):
                self._skip_garage = True
                self._loading_garage = None
            elif current is not None and not current[1]:
                # The native loader still needs world drawing. Audio and the
                # owned window can enter the background immediately.
                self._loading_garage = current[0]
                self._hold_background(snapshot, generation)
                return False
        result = self.render.suspend(snapshot)
        if generation != self._generation:return False
        self.failed = getattr(self.render, 'failed', False)
        if self.failed:
            return result
        if result is False:
            self._hold_background(snapshot, generation)
            return False
        self._held = True
        if not self._hold_background(snapshot, generation):
            return False
        if self.garage is not None and not self._skip_garage:
            try:
                if self._loading_garage is None:
                    detached = self.garage.suspend(snapshot)
                else:
                    detached = self.garage.suspend(snapshot, expected_identity=self._loading_garage)
                if generation != self._generation or not self._held:return False
                self._loading_garage = None
                self.failed = bool(self.garage.lost or self.garage.failed and self.garage.needs_restore)
                if detached and self.garage.owns_detached(snapshot):
                    if callable(self.on_detached):
                        try:self.on_detached(snapshot)
                        except Exception:pass
                    if generation != self._generation or not self._held:return False
                    self._gc_runs += 1
                    gc.collect()  # Once after native scene references were released.
            except Exception:self.failed = bool(self.garage.needs_restore)
        if generation != self._generation:return False
        return True

    def maintain(self, snapshot):
        if self._restore_marker is not None:return True  # Let native VT/model loading draw.
        if not self._held:
            return self.suspend(snapshot)
        generation = self._generation
        if self.garage is not None and not self._skip_garage:
            try:self.garage.maintain(snapshot)
            except Exception:pass
            if self.garage.lost:
                self._abandon_render();self.failed = True;return False
        if generation != self._generation:return False
        result = self.render.maintain(snapshot)
        self.failed = getattr(self.render, 'failed', False)
        if result is False or self.failed:
            return result
        for resource in (self.audio, self.window):
            try:resource.maintain(snapshot)
            except Exception:pass
            if generation != self._generation:return False
        return True

    def restore(self):
        self._generation += 1
        generation = self._generation
        self._loading_garage = None
        self._cancel_restore(clear_deadline=False)
        if self._closing:
            # Native quit owns teardown. Do not flash or unmute the game just
            # before closing; a surviving Runtime reclaims these leases below.
            if self.garage is not None and self.garage.needs_restore:return True
            try:return self.render.restore()
            except Exception:return False
        self._cancel_recovery()
        state = self._restore_step()
        if generation != self._generation:return True
        if state == 'pending':return self._queue_restore(generation)
        return self._finish_restore(state)

    def begin_shutdown(self):
        if self._held or self._background_held:
            try:
                stamp = self.clock()
                if (type(stamp) not in _INTS+(float,) or math.isnan(stamp) or math.isinf(stamp) or
                        not 0 <= stamp <= 10**12):
                    raise ValueError('invalid_quiet_clock')
            except Exception:
                self._closing = False
                self._recover_at = None
                self._cancel_recovery()
                return
            if not (self._held or self._background_held):
                return
            self._cancel_recovery()
            self._closing = True
            self._recover_at = stamp+5.0
            marker = object()
            self._recovery_marker = marker
            scheduling, inline = [True], [False]
            def recover():
                if self._recovery_marker is not marker:
                    return
                if scheduling[0]:
                    inline[0] = True
                    return
                self._recovery = self._recovery_marker = None
                self.shutdown_failed()
            try:
                handle = self.schedule(5.0, recover) if callable(self.schedule) else None
            except Exception:
                handle = None
            finally:
                scheduling[0] = False
            if self._recovery_marker is not marker:
                if handle is not None and callable(self.cancel):
                    try:self.cancel(handle)
                    except Exception:pass
                return
            if handle is None or inline[0]:
                self._recovery = handle
                self._cancel_recovery()
                # Restore during normal cleanup if a bounded rollback cannot
                # be guaranteed; a brief flash is preferable to stuck muting.
                self._closing = False
                self._recover_at = None
            else:
                self._recovery = handle

    def shutdown_failed(self):
        self._closing = False
        return self.restore()

    def recover_if_needed(self):
        # The existing Runtime tick may recover early; one bounded callback
        # also survives Runtime.stop if a foreign quit hook swallowed exiting.
        if self._closing and self._recover_at is not None and self.clock() >= self._recover_at:
            return self.shutdown_failed()
        return True

    def status(self):
        result = dict(exit_wait_quiet_held=int(self._held), exit_wait_quiet_shutdown=int(self._closing),
                      exit_wait_quiet_background_held=int(self._background_held),
                      exit_wait_quiet_garage_loading=int(self._loading_garage is not None),
                      exit_wait_quiet_restore_pending=int(self._restore_marker is not None),
                      exit_wait_quiet_restore_faults=self._restore_faults,exit_wait_quiet_gc_runs=self._gc_runs)
        try:
            mode = self.render.bw.getWindowMode()
            if type(mode) is int:result['exit_wait_quiet_window_mode'] = mode
        except Exception:pass
        for resource in (self.audio, self.window, self.garage):
            try:
                values = resource.status()
                for key, value in values.items():
                    if key.startswith('audio_'):
                        key = 'exit_wait_'+key
                    if key.startswith(('exit_wait_audio_', 'exit_wait_window_', 'exit_wait_garage_')) and type(value) is int:
                        result[key] = value
            except Exception:pass
        return result

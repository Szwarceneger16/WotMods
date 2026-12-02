"""Exit waiting on already observed own battles; no engine imports.

Snapshot deadlines and ``clock`` share one monotonic domain. The runtime owns
durability/processing evidence; this module never fetches a result, disconnects
an account, stops a worker, reads history or changes graphics preferences.
"""
from __future__ import absolute_import, unicode_literals

import logging
import math

try:
    _INTS, _TEXT = (int, long), (str, unicode)
except NameError:
    _INTS, _TEXT = (int,), (str,)

MAX_PENDING = 64
MAX_SECONDS = 960
REGISTRY = '_grz_sessionstats_exit_wait'
ACTIONS = ('wait', 'quit_now', 'cancel', 'return_to_garage')
LOG = logging.getLogger('grz.sessionstats')


def _finite(value):
    return type(value) in _INTS + (float,) and not math.isnan(value) and not math.isinf(value) and 0 <= value <= 10**12


def _identity(value):
    if type(value) in _INTS and 0 < value < 2**64:
        return str(value)
    if type(value) in _TEXT and 1 <= len(value) <= 20 and all(char in '0123456789' for char in value):
        number = int(value)
        if 0 < number < 2**64 and value == str(number):
            return str(number)
    raise ValueError('invalid_pending')


class WorldDrawLease(object):
    """Restore the saved draw setting for the same player."""
    def __init__(self, bigworld, stable=None):
        self.bw, self.stable = bigworld, stable
        self._prior = self._player = None
        self._owned = False
        self.failed = False
        self._generation = 0
        self._observed_prior = self._observed_player = None

    def _scope(self, snapshot):
        token = snapshot.get('account') if type(snapshot) is dict else None
        return (type(token) is tuple and len(token) == 4 and snapshot.get('mode') == 'account' and
                snapshot.get('ready') is True and
                (self.stable(snapshot) is True if self.stable is not None else snapshot.get('hangar_stable') is True) and
                id(self.bw.player()) == token[1])

    def suspend(self, snapshot):
        if self._owned:
            return self.maintain(snapshot)
        generation = self._generation
        try:
            if not self._scope(snapshot):
                return False
            player = self.bw.player()
            prior = self.bw.worldDrawEnabled()
            if (type(prior) is not bool or generation != self._generation or
                    self.bw.player() is not player or not self._scope(snapshot) or generation != self._generation):
                return False
            if prior is False:
                self._observed_prior, self._observed_player = prior, player
                return True
            self._observed_prior, self._observed_player = prior, player
            self._prior, self._player, self._owned = prior, player, True
            self.bw.worldDrawEnabled(False)
            if generation != self._generation or not self._owned:
                return False
            if self.bw.player() is not player or self.bw.worldDrawEnabled() is not False:
                raise ValueError('render_not_disabled')
            self.failed = False
            return True
        except Exception:
            self.failed = True
            self.restore()
            return False

    def maintain(self, snapshot):
        generation = self._generation
        try:
            if not self._owned:
                return self.suspend(snapshot)
            if not self._scope(snapshot) or self.bw.player() is not self._player:
                self.restore()
                return False
            if generation != self._generation or not self._owned:
                return False
            current = self.bw.worldDrawEnabled()
            if generation != self._generation or not self._owned or self.bw.player() is not self._player:
                return False
            if current is not False:
                self.bw.worldDrawEnabled(False)
            result = self.bw.worldDrawEnabled() is False
            if result:self.failed = False
            return result
        except Exception:
            self.failed = True
            self.restore()
            return False

    def restore(self):
        self._generation += 1
        if not self._owned:
            self._observed_prior = self._observed_player = None
            return True
        try:
            # Native teardown/battle loading owns rendering after player switch.
            if self.bw.player() is not self._player:
                self._prior = self._player = None
                self._owned = False
                self._observed_prior = self._observed_player = None
                return True
            try:
                current = self.bw.worldDrawEnabled()
            except Exception:
                current = None
            if current is not self._prior:
                self.bw.worldDrawEnabled(self._prior)
            if self.bw.worldDrawEnabled() is not self._prior:
                return False
            self._prior = self._player = None
            self._owned = False
            self._observed_prior = self._observed_player = None
            return True
        except Exception:
            self.failed = True
            # Keep ownership for a later cancel or dispose retry.
            return False

    def restore_after_reload(self):
        """A scene we re-created may have enabled drawing during native loading."""
        generation = self._generation
        try:
            player, prior = self._observed_player, self._observed_prior
            if self.bw.player() is player and type(prior) is bool:
                current = self.bw.worldDrawEnabled()
                current_player = self.bw.player()
                if generation != self._generation or current_player is not player:return False
                if current is not prior:
                    self.bw.worldDrawEnabled(prior)
                current_player = self.bw.player()
                if generation != self._generation or current_player is not player:return False
                if self.bw.worldDrawEnabled() is not prior:
                    return False
            if generation != self._generation:return False
            return self.restore()
        except Exception:
            self.failed = True
            return False

    def abandon(self):
        """Native battle/login/another space owner now controls rendering."""
        self._generation += 1
        self._owned = False
        self._prior = self._player = self._observed_prior = self._observed_player = None


class ExitWaitController(object):
    def __init__(self, snapshot, schedule, cancel, dialog, render, clock, notice=None, on_dispatch=None,
                 on_wait=None, bonuses=None):
        if not all(callable(value) for value in (snapshot, schedule, cancel, clock)):
            raise ValueError('invalid_exit_wait')
        self.snapshot, self.schedule, self.cancel = snapshot, schedule, cancel
        self.dialog, self.render, self.clock = dialog, render, clock
        self.notice = notice or (lambda reason: None)
        self.on_dispatch = on_dispatch
        self.on_wait = on_wait
        self.bonuses = bonuses
        self._state, self._reason = 'idle', 'pending'
        self._generation = 0
        self._disposed = self._busy = self._releasing = False
        self._release_dispatch = False
        self._invoke_serial = 0
        self._continuation = self._account = self._normal_fallback = None
        self._return_to_garage = None
        self._args, self._kwargs, self._pending = (), {}, {}
        self._deadline = self._last_now = None
        self._remaining, self._count = None, 0
        self._timer = self._timer_marker = None
        self._release_seen = set()
        self._queued_wait = None
        self._force_requested = False
        self._bonus_offer, self._bonus_busy = None, False

    @property
    def active(self):
        return self._state in ('checking', 'prompt', 'waiting', 'releasing', 'error')

    def model(self):
        value = dict(state=self._state, reason=self._reason,
                     pending_count=self._count, remaining_seconds=self._remaining)
        if self._state == 'prompt' and self._bonus_offer is not None:
            value['bonus'] = self._bonus_offer
        if self._state in ('prompt', 'waiting') and self._bonus_busy:
            value['bonus_busy'] = True
        return value

    def _bonus_in_flight(self):
        return self.bonuses is not None and self.bonuses.in_flight(self._account)

    def _offer_bonuses(self, generation):
        if self.bonuses is None:
            return
        try:
            offer = self.bonuses.offer(self._account, self._pending)
            busy = self._bonus_in_flight()
        except Exception as error:
            offer, busy = None, False
            LOG.debug('Exit wait bonus offer unavailable: %s', type(error).__name__)
        if self._generation == generation and self._state == 'prompt':
            self._bonus_offer, self._bonus_busy = offer, busy

    def _advance_bonuses(self, generation, pending, now, expired):
        if self.bonuses is None:
            return None

        def still_current():
            if self._generation != generation or self._state != 'waiting':
                return False
            value, live_pending = self._read()
            return (self._generation == generation and self._state == 'waiting' and
                    self._valid(value, live_pending) is None)

        return self.bonuses.advance(self._account, pending, now, still_current, allow_spend=not expired)

    def _run_queued_wait(self):
        queued, self._queued_wait = self._queued_wait, None
        if queued is not None and self._state == 'prompt':
            self.action('wait', *queued)

    def _notice(self, reason):
        try:
            self.notice(reason)
        except Exception:
            pass

    def _now(self):
        value = self.clock()
        if not _finite(value) or self._last_now is not None and value < self._last_now:
            raise ValueError('invalid_clock')
        self._last_now = value
        return value

    def _read(self):
        value = self.snapshot()
        if (type(value) is not dict or value.get('mode') not in ('account', 'battle', 'none') or
                any(type(value.get(name)) is not bool for name in ('ready', 'processing', 'storage_error')) or
                type(value.get('pending')) is not tuple or len(value['pending']) > MAX_PENDING):
            raise ValueError('invalid_snapshot')
        token = value.get('account')
        if value['mode'] == 'account' and (type(token) is not tuple or len(token) != 4 or
                type(token[0]) not in _TEXT or not 1 <= len(token[0]) <= 128 or
                any(type(part) not in _INTS or part <= 0 for part in token[1:])):
            raise ValueError('invalid_account')
        pending = {}
        for row in value['pending']:
            if type(row) is not tuple or len(row) != 2 or (row[1] is not None and not _finite(row[1])):
                raise ValueError('invalid_pending')
            key = _identity(row[0])
            if key in pending:
                raise ValueError('invalid_pending')
            pending[key] = row[1]
        return value, pending

    def _valid(self, value, pending):
        if value['mode'] != 'account' or value['ready'] is not True:
            return 'disconnected'
        if value['account'] != self._account:
            return 'account_changed'
        if value['storage_error']:
            return 'storage_error'
        if any(key not in self._pending or deadline != self._pending[key] for key, deadline in pending.items()):
            return 'new_battle'
        return None

    def _remaining_pending(self, pending, now):
        if pending:
            deadlines = tuple(pending.values())
            if None in deadlines:
                self._deadline = None
            else:
                latest = max(deadlines)
                self._deadline = latest if self._deadline is None else min(self._deadline, latest)
        self._count = len(pending)
        self._remaining = max(0, int(math.ceil(self._deadline-now))) if self._deadline is not None else None

    def _expired(self, now):
        return self._deadline is not None and now >= self._deadline

    def _poll_delay(self, now):
        return 1.0 if self._deadline is None else min(1.0, max(0.0, self._deadline-now))

    def _cancel_timer(self):
        handle, self._timer = self._timer, None
        self._timer_marker = None
        if handle is not None:
            try:
                self.cancel(handle)
            except Exception:
                pass

    def _cleanup(self):
        self._cancel_timer()
        try:
            self.dialog.close()
        except Exception:
            pass
        try:
            if self.render.restore() is False:
                self._notice('render_error')
        except Exception:
            self._notice('render_error')

    def _clear(self):
        self._account = None
        self._normal_fallback = None
        self._return_to_garage = None
        self._pending.clear()
        self._deadline = None
        self._args, self._kwargs = (), {}
        self._count = 0
        self._remaining = None
        self._queued_wait = None
        self._force_requested = False
        self._bonus_offer, self._bonus_busy = None, False
        if self.bonuses is not None:
            self.bonuses.cancel()

    def _abort(self, reason, notify=True):
        self._generation += 1
        self._state, self._reason = 'idle', reason
        self._continuation = None
        self._clear()
        self._cleanup()
        if notify:
            self._notice(reason)

    def _invoke(self, route=None):
        continuation = self._continuation
        if continuation is None:
            return None
        args, kwargs = self._args, self._kwargs
        route = route or (self._reason if self._reason in ('complete', 'timeout') else 'normal')
        fallback = self._normal_fallback if route == 'normal' else None
        self._generation += 1
        self._continuation = None
        self._clear()
        if fallback is not None:
            # The menu is intercepted before its confirmation. Without the
            # mod's prompt, invoke that original confirmation, not native quit.
            self._state = 'idle'
            self._cleanup()
            self._invoke_serial += 1
            return fallback()
        self._state = 'closing'
        self._releasing = True
        self._release_dispatch = False
        self._release_seen = set((id(continuation),))
        try:
            begin_shutdown = getattr(self.render, 'begin_shutdown', None)
            if callable(begin_shutdown):
                try:begin_shutdown()
                except Exception:pass
            self._cleanup()
            self._release_dispatch = True
            self._invoke_serial += 1
            if callable(self.on_dispatch):
                try:self.on_dispatch(route)
                except Exception:pass  # Observation never grants or blocks quitting.
            return continuation(*args, **kwargs)
        except BaseException:
            failed = getattr(self.render, 'shutdown_failed', None)
            if callable(failed):
                try:failed()
                except Exception:pass
            raise
        finally:
            self._releasing = False
            self._release_dispatch = False
            self._release_seen.clear()
            self._state = 'idle'

    def _queue(self, delay, release=False):
        self._cancel_timer()
        generation, marker = self._generation, object()
        self._timer_marker = marker
        inline = [False]
        def callback():
            if self._generation != generation or self._timer_marker is not marker or self._disposed:
                return
            self._timer = self._timer_marker = None
            if self._busy:
                inline[0] = True
                return
            if release:
                self._release(generation)
            else:
                self._tick(generation)
        handle = self.schedule(delay, callback)
        if inline[0]:
            raise ValueError('inline_callback')
        if handle is None:
            raise ValueError('callback_not_scheduled')
        if self._generation != generation or self._timer_marker is not marker:
            if handle is not None:
                try:self.cancel(handle)
                except Exception:pass
            return
        self._timer = handle

    def _show(self):
        generation = self._generation
        is_open = getattr(self.dialog, 'is_open', None)
        already_open = callable(is_open) and is_open() is True
        if self._generation != generation or self._disposed:
            return
        if already_open:
            self._update()
            return
        def action(value, bonus_order=None, bonus_quota=None, bonus_selected=None):
            if self._generation == generation:
                return self.action(value, bonus_order, bonus_quota, bonus_selected)
            return False
        result = self.dialog.show(self.model(), action)
        if self._generation == generation and result is False:
            raise ValueError('dialog_unavailable')

    def _update(self):
        if self.dialog.update(self.model()) is False:
            raise ValueError('dialog_unavailable')

    def request_quit(self, continuation, args=(), kwargs=None, normal_fallback=None, return_to_garage=None):
        if not callable(continuation) or any(
                callback is not None and not callable(callback) for callback in (normal_fallback, return_to_garage)):
            raise ValueError('invalid_quit_continuation')
        if self._releasing:
            if not self._release_dispatch:
                return None
            key = id(continuation)
            if key in self._release_seen:
                return None
            self._release_seen.add(key)
            return continuation(*args, **(kwargs or {}))
        if self._disposed:
            return continuation(*args, **(kwargs or {}))
        if self.active:
            if self._busy:
                if self._state == 'checking':
                    self._force_requested = True
                return None
            self._busy = True
            try:
                self._show()
                if self._force_requested and self._continuation is not None:
                    return self._invoke()
            except Exception:
                return self._invoke()
            finally:
                self._busy = False
                self._run_queued_wait()
            return None
        self._generation += 1
        generation = self._generation
        serial = self._invoke_serial
        self._state, self._reason = 'checking', 'pending'
        self._continuation, self._args, self._kwargs = continuation, tuple(args), dict(kwargs or {})
        self._normal_fallback = normal_fallback
        self._return_to_garage = return_to_garage
        self._busy = True
        LOG.info('Exit wait request: origin=%s', 'menu' if normal_fallback is not None else 'native')
        phase = 'snapshot'
        try:
            value, pending = self._read()
            LOG.info('Exit wait decision: mode=%s ready=%s pending=%s processing=%s storage_error=%s',
                     value['mode'], value['ready'], len(pending), value['processing'], value['storage_error'])
            now = self._now()
            if self._generation != generation or self._disposed:
                return None
            if self._force_requested:
                return self._invoke()
            if value['mode'] != 'account' or value['ready'] is not True:
                return self._invoke()
            self._account = value['account']
            # Returning to the garage can leave a bonus request to confirm.
            if not pending and not self._bonus_in_flight():
                if not value['processing']:
                    return self._invoke()
                # Native result callbacks can precede their ACK. With no
                # unresolved result, defer only to the next loop, not a new
                # waiting lease or a fabricated target.
                self._state, self._reason = 'releasing', 'no_pending'
                self._queue(0.0, release=True)
                return None
            if any(deadline is not None and deadline > now + MAX_SECONDS for deadline in pending.values()):
                raise ValueError('invalid_deadline')
            self._pending = pending
            self._remaining_pending(pending, now)
            if value['storage_error']:
                self._state, self._reason = 'error', 'storage_error'
                phase = 'show'
                self._show()
                return None
            if self._expired(now):
                self._reason = 'timeout'
                self._notice('timeout')
                return self._invoke()
            self._state = 'prompt'
            self._offer_bonuses(generation)
            if self._generation != generation or self._disposed:
                return None
            phase = 'show'
            self._show()
            if self._generation == generation and self.active:
                LOG.info('Exit wait dialog created: state=%s', self._state)
                phase = 'poll'
                self._queue(self._poll_delay(now))
        except Exception as error:
            if self._generation == generation and self._continuation is not None:
                LOG.warning('Exit wait failure: stage=%s exception=%s', phase, type(error).__name__)
                self._notice('source_error')
                return self._invoke()
            if self._invoke_serial != serial:
                raise
            return None
        finally:
            self._busy = False
            self._run_queued_wait()
        return None

    def action(self, action, bonus_order=None, bonus_quota=None, bonus_selected=None):
        if action not in ACTIONS or not self.active or self._disposed:
            return False
        if action == 'quit_now':
            return self._invoke('quit_now')
        if action in ('cancel', 'return_to_garage'):
            callback = self._return_to_garage if action == 'return_to_garage' else None
            self._abort('cancelled', notify=False)
            if callback is not None:
                try:
                    callback()
                except Exception as error:
                    LOG.warning('Exit wait could not close the lobby menu: %s', type(error).__name__)
            return True
        if self._state == 'waiting':
            return True
        if self._state != 'prompt':
            return False
        selected = ()
        if bonus_order is not None:
            if (self._bonus_offer is None or type(bonus_quota) not in _INTS or not 1 <= bonus_quota <= 1000 or
                    type(bonus_order) is not tuple or len(bonus_order) != len(self._pending) or
                    type(bonus_selected) is not tuple or not 1 <= len(bonus_selected) <= bonus_quota):
                return False
            try:
                bonus_order = tuple(map(_identity, bonus_order))
                bonus_selected = tuple(map(_identity, bonus_selected))
            except ValueError:
                return False
            if set(bonus_order) != set(self._pending):
                return False
            selected = tuple(arena for arena in bonus_order[:bonus_quota] if arena in bonus_selected)
            if selected != bonus_selected:
                return False
        elif bonus_quota is not None or bonus_selected is not None:
            return False
        if self._busy:
            if self._queued_wait is None:
                self._queued_wait = bonus_order, bonus_quota, bonus_selected
            return True
        generation = self._generation
        self._busy = True
        try:
            value, pending = self._read()
            now = self._now()
            if self._generation != generation or self._disposed:
                return False
            reason = self._valid(value, pending)
            if reason:
                self._abort(reason)
                return False
            self._state = 'waiting'
            self._remaining_pending(pending, now)
            self._bonus_busy = self._bonus_in_flight()
            if selected:
                budget = min(bonus_quota, self._bonus_offer['quota'] or 0)
                if budget:
                    self.bonuses.start(self._account, selected, budget)
                    self._bonus_busy = True
            if callable(self.on_wait):
                # Preserve native reports for every battle shown by the prompt,
                # including results saved while the user was making a choice.
                try:
                    self.on_wait(dict(value, pending=tuple(sorted(self._pending.items()))))
                except Exception:
                    pass  # The stats wait still works if preserving the native report is unavailable.
                if self._generation != generation or self._disposed:
                    return False
            if self._expired(now) or (not pending and not value['processing'] and not self._bonus_busy):
                self._state = 'releasing'
                self._reason = 'timeout' if self._expired(now) else 'complete'
                if self._reason == 'timeout':self._notice('timeout')
                self._queue(0.0, release=True)
                return True
            self.render.suspend(value)
            if self._generation != generation or self._disposed:
                return False
            if getattr(self.render, 'failed', False):
                self._abort('render_error')
                return False
            self._update()
            return True
        except Exception:
            if self._generation == generation:
                self._abort('source_error')
            return False
        finally:
            self._busy = False

    def _tick(self, generation):
        self._busy = True
        try:
            value, pending = self._read()
            now = self._now()
            if self._generation != generation or self._disposed:
                return
            reason = self._valid(value, pending)
            if reason:
                self._abort(reason)
                return
            self._remaining_pending(pending, now)
            expired = self._expired(now)
            if self._state == 'prompt':
                self._offer_bonuses(generation)
                if self._generation != generation or self._disposed:
                    return
                if not pending and not value['processing'] and not self._bonus_busy:
                    self._reason = 'complete'
                elif expired:
                    self._reason = 'timeout'
            if self._state == 'waiting':
                bonus = self._advance_bonuses(generation, pending, now, expired)
                if self._generation != generation or self._disposed:
                    return
                if bonus == 'failed':
                    self._abort('bonus_failed')
                    return
                self._bonus_busy = bonus == 'busy'
                if not pending and not value['processing'] and not self._bonus_busy:
                    self._reason, self._state = 'complete', 'releasing'
                    self._queue(0.0, release=True)
                    return
                if expired and not self._bonus_busy:
                    self._reason, self._state = 'timeout', 'releasing'
                    self._notice('timeout')
                    self._queue(0.0, release=True)
                    return
            if self._state == 'waiting':
                self.render.maintain(value)
                if self._generation == generation and getattr(self.render, 'failed', False):
                    self._abort('render_error')
                    return
            if self._generation != generation or self._disposed:
                return
            self._update()
            if self._generation == generation:
                self._queue(1.0 if self._state == 'prompt' or expired else self._poll_delay(now))
        except Exception:
            if self._generation == generation:
                self._abort('callback_error')
        finally:
            self._busy = False

    def _release(self, generation):
        serial = self._invoke_serial
        self._busy = True
        try:
            value, pending = self._read()
            now = self._now()
            if self._generation != generation or self._disposed:
                return
            reason = self._valid(value, pending)
            if reason:
                self._abort(reason)
                return
            if self._reason == 'no_pending':
                if value['processing']:
                    self._abort('callback_error')
                    return
                return self._invoke()
            self._remaining_pending(pending, now)
            if self._reason == 'complete' and (pending or value['processing']):
                self._state = 'waiting'
                self._queue(self._poll_delay(now))
                return
            if self._reason == 'timeout' and not self._expired(now):
                self._abort('source_error')
                return
            return self._invoke()
        except Exception:
            if self._generation == generation:
                self._abort('callback_error')
            elif self._invoke_serial != serial:
                raise
        finally:
            self._busy = False

    def dispose(self):
        self._disposed = True
        self._abort('disposed', notify=False)

    def __repr__(self):
        return '<ExitWaitController private>'

    def __reduce_ex__(self, protocol):
        raise TypeError('private_exit_wait_unserializable')


class ExitWaitQuitHook(object):
    """Own one quit wrapper and a cooperative registry; never steal a hook."""
    def __init__(self, bigworld, controller):
        self.bw, self.controller = bigworld, controller
        self.original = self.wrapper = None
        self._installed = False

    def request_quit(self, continuation, args=(), kwargs=None):
        return self.controller.request_quit(continuation, args, kwargs)

    def install(self):
        if self._installed:
            return self.ensure()
        existing = getattr(self.bw, REGISTRY, None)
        if existing is not None and existing is not self:
            return False
        original = getattr(self.bw, 'quit', None)
        if not callable(original):
            return False
        def wrapper(*args, **kwargs):
            if not self._installed:
                return original(*args, **kwargs)
            return self.request_quit(original, args, kwargs)
        wrapper.__wrapped__ = original
        self.original, self.wrapper = original, wrapper
        try:
            setattr(self.bw, REGISTRY, self)
            self.bw.quit = wrapper
            self._installed = True
            return True
        except Exception:
            if getattr(self.bw, REGISTRY, None) is self:
                delattr(self.bw, REGISTRY)
            return False

    def ensure(self):
        if not self._installed:
            return self.install()
        if getattr(self.bw, REGISTRY, None) is not self:
            return False
        current, seen = getattr(self.bw, 'quit', None), set()
        for unused in range(16):
            if current is self.wrapper:
                return True
            if current is None or id(current) in seen:
                return False
            seen.add(id(current))
            current = getattr(current, '__wrapped__', None)
        return False

    def uninstall(self):
        self._installed = False
        self.controller.dispose()
        if getattr(self.bw, 'quit', None) is self.wrapper:
            self.bw.quit = self.original
        if getattr(self.bw, REGISTRY, None) is self:
            delattr(self.bw, REGISTRY)

    close = uninstall


class LobbyMenuQuitHook(object):
    """Handle an unresolved result before the standard menu creates its modal."""

    def __init__(self, menu_class, quit_hook):
        self.menu_class, self.quit_hook = menu_class, quit_hook
        self.original = self.wrapper = None

    def ensure(self):
        current = self.menu_class.__dict__.get('quitClick')
        if self.wrapper is not None:
            return current is self.wrapper
        if not callable(current):
            return False

        def menu_quit(menu, *args, **kwargs):
            def normal_prompt():
                return current(menu, *args, **kwargs)

            def return_to_garage():
                close = getattr(menu, 'cancelClick', None)
                is_open = getattr(menu, '_isDAAPIInited', None)
                if callable(close) and (not callable(is_open) or is_open()):
                    close()

            if self.wrapper is not menu_quit or not callable(getattr(self.quit_hook.bw, 'quit', None)):
                return normal_prompt()
            return self.quit_hook.controller.request_quit(
                self._quit_client, normal_fallback=normal_prompt, return_to_garage=return_to_garage)

        menu_quit.__wrapped__ = current
        self.menu_class.quitClick = menu_quit
        self.original, self.wrapper = current, menu_quit
        return True

    def _quit_client(self):
        return self.quit_hook.bw.quit()

    def uninstall(self):
        if self.wrapper is not None and self.menu_class.__dict__.get('quitClick') is self.wrapper:
            self.menu_class.quitClick = self.original
        self.original = self.wrapper = None

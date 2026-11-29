# -*- coding: utf-8 -*-
"""Session Stats exit confirmation and result wait window."""
from __future__ import absolute_import, unicode_literals

import json

from . import views

try:
    text_type = unicode
    string_types = (str, unicode)
    integer_types = (int, long)
except NameError:
    text_type = str
    string_types = (str,)
    integer_types = (int,)

LAYOUT_PATH = ('mods', 'grz', 'sessionstats', 'views', 'ExitWait')
ACTIONS = ('wait', 'quit_now', 'cancel')
STATES = ('prompt', 'waiting', 'error')
REASON_ALIASES = {
    '': '', 'none': '', 'pending': '', 'complete': '', 'cancelled': '',
    'new_battle': '', 'disposed': '', 'timeout': 'timeout', 'deadline': 'timeout',
    'save_failed': 'save_failed', 'save_error': 'save_failed', 'storage_error': 'save_failed',
    'connection_lost': 'connection_lost', 'disconnected': 'connection_lost',
    'account_changed': 'account_changed', 'unavailable': 'unavailable',
    'source_error': 'unavailable', 'callback_error': 'unavailable', 'render_error': 'unavailable',
    'unknown': 'unknown',
}
ENGLISH = {
    'title_prompt': 'Close World of Tanks?',
    'title_waiting': 'Waiting for battle results',
    'title_error': 'Results have not been saved',
    'body_prompt': 'The game can wait for these battle results and close automatically after saving them.',
    'body_waiting': 'The game will close automatically when the pending results have been saved.',
    'body_saving': 'Saving the received results. The game will close when saving is complete.',
    'body_error': 'The game is still open. You can return to the garage or close it now.',
    'pending': 'Battles still waiting',
    'wait': 'Wait and close',
    'quit_now': 'Exit now',
    'cancel': 'Return to garage',
    'close': 'Return to garage',
    'hint': 'Press Esc to return to the garage.',
    'connection_error': 'The window is not connected. Press Esc or close it to return to the garage.',
    'reason.timeout': 'The waiting time has ended.',
    'reason.save_failed': 'The results could not be saved.',
    'reason.connection_lost': 'The connection to the game server was lost.',
    'reason.account_changed': 'The game session has changed.',
    'reason.unavailable': 'Some battle details are unavailable.',
    'reason.unknown': 'Waiting could not continue.',
}


def _bounded_integer(value, maximum):
    return type(value) in integer_types and 0 <= value <= maximum


def _clean_model(model):
    if type(model) is not dict or model.get('state') not in STATES:
        return None
    count = model.get('pending_count')
    if not _bounded_integer(count, 100000):
        return None
    reason = model.get('reason', '')
    if not isinstance(reason, string_types):
        reason = 'unknown'
    elif not isinstance(reason, text_type):
        try:
            reason = reason.decode('ascii')
        except UnicodeError:
            reason = 'unknown'
    return {'state': model['state'], 'pending_count': count,
            'reason': REASON_ALIASES.get(reason, 'unknown')}


def _layout_id():
    from gui.impl.gen import R
    node = R
    for name in LAYOUT_PATH:
        node = getattr(node, name)
    value = int(node())
    if value < 0:
        raise ValueError('exit_wait_layout_unavailable')
    return value


def build_window_class():
    from frameworks.wulf import WindowFlags, WindowLayer
    from gui.impl.pub import WindowImpl

    class ExitWaitNativeWindow(WindowImpl):
        def __init__(self, content, parent, on_ready, on_close):
            self._grz_ready = on_ready
            self._grz_close = on_close
            super(ExitWaitNativeWindow, self).__init__(
                WindowFlags.DIALOG | WindowFlags.WINDOW_MODAL,
                content=content, parent=parent, layer=WindowLayer.TOP_WINDOW,
                name=str('GrzSessionStatsExitWait'))

        def _onReady(self):
            if self._grz_ready(self):
                self.show(True)

        def _onClosed(self):
            # Replace the public default destroy() with the owner's guarded
            # cancel+destroy. It never invokes the controller's quit action.
            self._grz_close(self)

    return ExitWaitNativeWindow


class ExitWaitWindow(object):
    """show(model, on_action), update(model), close(), is_open() -> bool.

    on_action receives exactly 'wait', 'quit_now', or 'cancel'. A programmatic
    close emits nothing. A stale page/window can never call the current owner.
    Native objects remain owned until their destruction is confirmed.
    """
    def __init__(self, localize=None):
        self._localize = localize
        self._window = self._view = self._model = self._parent = None
        self._spec = None
        self._on_action = None
        self._generation = 0
        self._events = []
        self._closing = self._destroying = self._action_pending = False
        self._showing = False

    def _text(self, name, *args):
        value = None
        if callable(self._localize):
            try:
                try:
                    value = self._localize('exit_wait.' + name, *args)
                except TypeError:
                    value = self._localize('exit_wait.' + name)
            except Exception:
                value = None
        if not isinstance(value, text_type) or not value or len(value) > 1600 or value == 'exit_wait.' + name:
            value = ENGLISH[name]
        try:
            return value.format(*args)
        except (IndexError, KeyError, ValueError, AttributeError):
            return ENGLISH[name].format(*args)

    def _released(self, native):
        try:
            from frameworks.wulf import WindowStatus
            return native.proxy is None or native.windowStatus == WindowStatus.DESTROYED
        except (ImportError, AttributeError, RuntimeError):
            return False

    def is_open(self):
        return self._window is not None and not self._released(self._window)

    def _detach(self):
        events, self._events = self._events, []
        for event, callback, active in reversed(events):
            active[0] = False
            try:
                event -= callback
            except Exception:
                pass  # Retained native callbacks still check identity/epoch.

    def _discard(self):
        self._detach()
        self._window = self._view = self._model = self._parent = None
        self._spec = self._on_action = None
        self._closing = self._action_pending = False

    def _attach(self, event, callback, native):
        if event is None:
            raise ValueError('exit_wait_native_events_unavailable')
        active = [True]

        def guarded(*args):
            if active[0] and native is self._window:
                try:
                    callback(*args)
                except Exception:
                    pass  # Optional native notifications never escape dispatch.

        self._events.append((event, guarded, active))
        try:
            event += guarded
        except Exception:
            active[0] = False
            raise

    def _payload(self):
        spec = self._spec
        state, count = spec['state'], spec['pending_count']
        body = 'body_saving' if state == 'waiting' and count == 0 else 'body_' + state
        title = self._text('title_' + state)
        messages = dict((name, self._text(name)) for name in
                        ('pending', 'wait', 'quit_now', 'cancel', 'close', 'hint', 'connection_error'))
        reason = self._text('reason.' + spec['reason']) if spec['reason'] else ''
        size = views._dimensions(getattr(self._parent, 'size', None)) or (1024, 768)
        return json.dumps({'state': state, 'pending_count': count,
                           'generation': self._generation, 'title': title,
                           'body': self._text(body, count), 'reason': reason,
                           'messages': messages,
                           'viewport': {'width': size[0], 'height': size[1],
                                        'scale': views._interface_scale()}},
                          ensure_ascii=True, separators=(',', ':'))

    def _place(self, native):
        if native is not self._window or self._closing or self._parent is None:
            return
        outer = views._dimensions(getattr(self._parent, 'size', None))
        inner = views._dimensions(getattr(native, 'size', None))
        if outer and inner:
            try:
                native.move(max(0, (outer[0] - inner[0]) // 2),
                            max(0, (outer[1] - inner[1]) // 2))
            except Exception:
                pass  # A changed placement API must not hide the cancel button.

    def _ready(self, generation, native):
        if generation != self._generation or native is not self._window or self._closing:
            return False
        self._place(native)
        return generation == self._generation and native is self._window and not self._closing

    def _native_size(self, native, *args):
        if native is self._window and not self._closing:
            self._place(native)

    def _parent_size(self, *args):
        if self._spec is not None and not self._closing:
            self.update(self._spec)
            if self._window is not None:
                self._place(self._window)

    def _status(self, native, status):
        if native is not self._window:
            return
        from frameworks.wulf import WindowStatus
        if status == WindowStatus.DESTROYING and not self._closing:
            # An external native close is always cancellation. Retire callback
            # authority BEFORE informing a controller which may re-enter us.
            callback, self._on_action = self._on_action, None
            self._closing = True
            self._generation += 1
            if callback is not None:
                try:
                    callback('cancel')
                except Exception:
                    pass
        elif status == WindowStatus.DESTROYED:
            self._generation += 1
            self._discard()

    def _native_close(self, generation, native):
        if generation == self._generation and native is self._window and not self._closing:
            self._dispatch(generation, {'action': 'cancel', 'generation': str(generation)})

    def _dispatch(self, generation, arg):
        if generation != self._generation or self._closing or not self.is_open():
            return False
        token = views._read(arg, 'generation')
        if isinstance(token, bool) or not isinstance(token, integer_types + string_types):
            return False
        try:
            token = text_type(token)
        except UnicodeError:
            return False
        if token != text_type(generation):
            return False
        action = views._read(arg, 'action')
        if action == 'layout':
            width, height = views._read(arg, 'width'), views._read(arg, 'height')
            size = views._dimensions((width, height))
            outer = views._dimensions(getattr(self._parent, 'size', None))
            if size and outer and size[0] <= outer[0] and size[1] <= outer[1]:
                self._place(self._window)
                return True
            return False
        if action not in ACTIONS or self._on_action is None or self._spec is None:
            return False
        if action == 'wait' and self._action_pending:
            return False
        if action == 'wait' and (self._spec['state'] != 'prompt' or self._spec['pending_count'] == 0):
            return False
        callback = self._on_action
        self._action_pending = True
        if action in ('cancel', 'quit_now'):
            self.close()
        try:
            callback(action)
        except Exception:
            # A callback failure must not turn cancellation into permission to
            # quit. The controller owns recovery and all game-side operations.
            if generation == self._generation and not self._closing:
                self._action_pending = False
            return False
        return True

    def show(self, model, on_action):
        spec = _clean_model(model)
        if spec is None or not callable(on_action) or self._destroying or self._showing:
            return False
        if self._window is not None:
            if not self._released(self._window):
                return False
            self._discard()
        self._generation += 1
        generation = self._generation
        self._showing = True
        try:
            parent = views._main_window()
            if parent is None or generation != self._generation:
                return False
            self._parent, self._spec, self._on_action = parent, spec, on_action
            self._closing = self._action_pending = False
            payload, layout_id = self._payload(), _layout_id()
            if generation != self._generation or self._closing:
                return False
            self._model = views.build_model_class()(payload, lambda arg: self._dispatch(generation, arg))
            if generation != self._generation or self._closing:
                return False
            self._view = views.build_view_class()(layout_id, self._model)
            if generation != self._generation or self._closing:
                return False
            native = build_window_class()(
                self._view, parent, lambda item: self._ready(generation, item),
                lambda item: self._native_close(generation, item))
            self._window = native
            if generation != self._generation or self._closing:
                self.close()
                return False
            for event, callback in (
                    (getattr(native, 'onStatusChanged', None), lambda value: self._status(native, value)),
                    (getattr(native, 'onSizeChanged', None), lambda *args: self._native_size(native, *args)),
                    (getattr(parent, 'onSizeChanged', None), self._parent_size)):
                self._attach(event, callback, native)
                if generation != self._generation or native is not self._window or self._closing:
                    return False
            native.load()
            return generation == self._generation and self.is_open() and not self._closing
        except Exception:
            self.close()
            return False
        finally:
            self._showing = False

    def update(self, model):
        spec = _clean_model(model)
        if spec is None or self._closing or not self.is_open() or self._model is None:
            return False
        generation, native, view_model = self._generation, self._window, self._model
        self._spec = spec
        self._action_pending = False
        try:
            payload = self._payload()
            if generation != self._generation or native is not self._window or self._closing:
                return False
            with view_model.transaction() as live:
                if generation != self._generation or native is not self._window or self._closing:
                    return False
                live.setPayload(payload)
            return generation == self._generation and native is self._window and not self._closing
        except Exception:
            return False

    def close(self):
        if self._destroying:
            return False
        native = self._window
        self._generation += 1
        self._on_action = None
        self._closing = native is not None
        if native is None or self._released(native):
            self._discard()
            return True
        self._destroying = True
        try:
            from frameworks.wulf import WindowStatus
            if native.windowStatus != WindowStatus.DESTROYING:
                native.destroy()
        except Exception:
            pass
        finally:
            self._destroying = False
            if self._window is native and self._released(native):
                self._discard()
        return self._window is None

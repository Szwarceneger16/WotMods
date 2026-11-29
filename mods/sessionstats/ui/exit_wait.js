(function () {
    'use strict';
    var dialog = document.getElementById('ew-dialog');
    if (!dialog) { return; }
    var pageTitle = document.querySelector('title');
    var ids = ['title', 'body', 'close', 'count', 'pending-label', 'wait', 'quit', 'cancel',
        'reason', 'reason-text', 'connection', 'connection-text', 'hint'];
    var nodes = {}, index;
    for (index = 0; index < ids.length; index += 1) { nodes[ids[index]] = document.getElementById('ew-' + ids[index]); }
    var state = {destroyed:false, payload:null, attempt:null, nativeSeen:false, retry:null, frame:null, focused:null};
    function current(attempt) {
        return !state.destroyed && attempt && attempt.active && state.attempt === attempt &&
            window.engine === attempt.engine && window.viewEnv === attempt.env;
    }
    function text(node, value) {
        var caption = typeof value === 'string' ? value : '';
        if (node.textContent !== caption) { node.textContent = caption; }
    }
    function unwrap(value) {
        return value && typeof value === 'object' && value.value !== undefined ? value.value : value;
    }
    function command() {
        if (state.nativeSeen && (!current(state.attempt) || !state.attempt.bound)) { return null; }
        var model = window.model, value = model && model.onAction;
        if (typeof value === 'function') { return function (args) { value.call(model, args); }; }
        if (value && typeof value.value === 'function') { return function (args) { value.value.call(value, args); }; }
        return null;
    }
    function validGeneration(generation) {
        return !state.destroyed && state.payload && generation === state.payload.generation &&
            (!state.nativeSeen || (current(state.attempt) && state.attempt.bound));
    }
    function handled(event) {
        if (event) { event.preventDefault(); event.stopPropagation(); }
        if (state.attempt && current(state.attempt) && typeof state.attempt.env.setEventHandled === 'function') {
            try { state.attempt.env.setEventHandled(); } catch (ignored) { /* DOM input is still consumed. */ }
        }
    }
    function dispatch(action, generation, extra) {
        if (!validGeneration(generation)) { return false; }
        if (action === 'wait' && (state.payload.state !== 'prompt' || !state.payload.pending_count)) { return false; }
        var send = command(), args = {action:action, generation:String(generation)}, key;
        if (!send) { return false; }
        if (extra) { for (key in extra) { if (Object.prototype.hasOwnProperty.call(extra, key)) { args[key] = String(extra[key]); } } }
        try { send(args); return true; } catch (ignored) { return false; }
    }
    function layout(generation) {
        state.frame = null;
        if (!validGeneration(generation)) {
            if (!state.destroyed && state.payload && generation !== state.payload.generation) { queueLayout(); }
            return;
        }
        var rect = dialog.getBoundingClientRect(), width = Math.ceil(rect.width), height = Math.ceil(rect.height);
        var attempt = state.attempt;
        if (attempt && current(attempt) && typeof attempt.env.resizeViewPx === 'function') {
            try { attempt.env.resizeViewPx(width, height); } catch (ignored) { /* Native centering still works. */ }
        }
        dispatch('layout', generation, {width:width, height:height});
    }
    function queueLayout() {
        if (!state.payload || state.destroyed || state.frame !== null) { return; }
        var generation = state.payload.generation;
        state.frame = window.requestAnimationFrame(function () { layout(generation); });
    }
    function button(node, action, generation, enabled) {
        node.disabled = !enabled;
        node.onclick = function (event) { handled(event); dispatch(action, generation); };
    }
    function update(input) {
        if (state.destroyed) { return false; }
        var value = unwrap(input);
        try { if (typeof value === 'string') { value = JSON.parse(value); } } catch (ignored) { return false; }
        if (!value || ['prompt', 'waiting', 'error'].indexOf(value.state) < 0 ||
                typeof value.generation !== 'number' || !isFinite(value.generation) || value.generation < 1 || value.generation % 1 ||
                typeof value.pending_count !== 'number' || !isFinite(value.pending_count) || value.pending_count < 0 || value.pending_count > 100000 || value.pending_count % 1 ||
                !value.messages || typeof value.messages !== 'object') { return false; }
        state.payload = value;
        var messages = value.messages, generation = value.generation;
        var language = typeof value.language === 'string' && /^[a-z]{2,3}$/.test(value.language) ? value.language : 'en';
        document.documentElement.setAttribute('lang', language);
        if (pageTitle) { text(pageTitle, value.title); }
        text(nodes.title, value.title); text(nodes.body, value.body);
        text(nodes['reason-text'], value.reason);
        nodes.reason.style.display = value.reason ? 'flex' : 'none';
        text(nodes['pending-label'], messages.pending);
        text(nodes.count, String(value.pending_count));
        text(nodes.wait.querySelector('.ss-control-label'), messages.wait);
        text(nodes.quit.querySelector('.ss-control-label'), messages.quit_now);
        text(nodes.cancel.querySelector('.ss-control-label'), messages.cancel);
        text(nodes.hint, value.state === 'waiting' ? messages.hint : '');
        text(nodes['connection-text'], messages.connection_error);
        nodes.close.setAttribute('aria-label', messages.close || messages.cancel || 'Return to garage');
        var connected = !!command() && (!state.attempt || current(state.attempt));
        nodes.connection.style.display = connected ? 'none' : 'flex';
        nodes.wait.style.display = value.state === 'prompt' ? '' : 'none';
        button(nodes.wait, 'wait', generation, connected && value.state === 'prompt' && value.pending_count > 0);
        button(nodes.quit, 'quit_now', generation, connected);
        button(nodes.cancel, 'cancel', generation, connected);
        button(nodes.close, 'cancel', generation, connected);
        dialog.setAttribute('data-state', value.state);
        var viewport = value.viewport || {}, scale = viewport.scale;
        if (typeof scale !== 'number' || !isFinite(scale) || scale <= 0 || scale > 16) { scale = 1; }
        var available = typeof viewport.width === 'number' && isFinite(viewport.width) ? viewport.width : 1024;
        var availableHeight = typeof viewport.height === 'number' && isFinite(viewport.height) ? viewport.height : 768;
        document.documentElement.style.fontSize = scale + 'px';
        document.body.style.width = Math.max(1, Math.min(540 * scale, available - 24 * scale)) + 'px';
        dialog.style.maxHeight = Math.max(1, availableHeight - 24 * scale) + 'px';
        dialog.style.overflowY = 'auto';
        if (state.focused !== generation + ':' + value.state) {
            state.focused = generation + ':' + value.state;
            (value.state === 'prompt' && !nodes.wait.disabled ? nodes.wait : nodes.cancel).focus();
        }
        queueLayout();
        return true;
    }
    function onKeyDown(event) {
        if (state.destroyed || !state.payload) { return; }
        var key = event.key || event.keyCode;
        if (key === 'Escape' || key === 27) {
            handled(event); dispatch('cancel', state.payload.generation); return;
        }
        if (key === 'Tab' || key === 9) {
            var buttons = [nodes.close, nodes.wait, nodes.quit, nodes.cancel].filter(function (item) {
                return !item.disabled && item.style.display !== 'none';
            });
            if (!buttons.length) { return; }
            var at = buttons.indexOf(document.activeElement), next = (at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
            handled(event); buttons[next].focus();
        }
    }
    function subscribe(attempt, name, callback) {
        var listener = {name:name, active:true, callback:null};
        listener.callback = function () { if (listener.active && current(attempt)) { callback(); } };
        attempt.listeners.push(listener);
        attempt.engine.on(name, listener.callback);
    }
    function release(attempt) {
        if (!attempt) { return; }
        attempt.active = false;
        attempt.listeners.forEach(function (listener) {
            listener.active = false;
            try { if (typeof attempt.engine.off === 'function') { attempt.engine.off(listener.name, listener.callback); } } catch (ignored) { /* Callback is already inert. */ }
        });
        if (attempt.callbackId !== null) {
            try { if (typeof attempt.env.removeDataChangedCallback === 'function') { attempt.env.removeDataChangedCallback(attempt.callbackId, 0); } } catch (ignored) { /* Callback is already inert. */ }
            attempt.callbackId = null;
        }
    }
    function read(attempt) {
        if (current(attempt) && window.model && window.model.payload !== undefined) { update(window.model.payload); }
    }
    function bind(attempt) {
        if (!current(attempt) || !attempt.ready || attempt.bound || (!window.isDomBuilt && !attempt.domBuilt)) { return; }
        try {
            attempt.bound = true;
            subscribe(attempt, 'viewEnv.onDataChanged', function () { read(attempt); });
            subscribe(attempt, 'self.onScaleUpdated', function () { read(attempt); });
            if (typeof attempt.env.addDataChangedCallback === 'function') {
                var callbackId = attempt.env.addDataChangedCallback('model', 0, true);
                if (current(attempt)) { attempt.callbackId = callbackId; }
                else if (callbackId !== undefined && callbackId !== null && typeof attempt.env.removeDataChangedCallback === 'function') {
                    attempt.env.removeDataChangedCallback(callbackId, 0);
                }
            }
            read(attempt);
        } catch (ignored) { release(attempt); if (state.attempt === attempt) { state.attempt = null; } }
    }
    function connect() {
        state.retry = null;
        if (state.destroyed) { return; }
        var attempt = state.attempt, engine = window.engine, env = window.viewEnv;
        if (attempt && !current(attempt)) { release(attempt); state.attempt = attempt = null; }
        if (!attempt && engine && env && typeof engine.on === 'function' && engine.whenReady && typeof engine.whenReady.then === 'function') {
            attempt = {engine:engine, env:env, active:true, ready:false, bound:false, domBuilt:false, listeners:[], callbackId:null};
            state.attempt = attempt;
            state.nativeSeen = true;
            try {
                engine.whenReady.then(function () {
                    if (!current(attempt)) { return; }
                    try {
                        attempt.ready = true;
                        subscribe(attempt, 'self.onDomBuilt', function () { attempt.domBuilt = true; bind(attempt); });
                        bind(attempt);
                    } catch (ignored) { release(attempt); if (state.attempt === attempt) { state.attempt = null; } }
                }, function () { release(attempt); if (state.attempt === attempt) { state.attempt = null; } });
            } catch (ignored) { release(attempt); if (state.attempt === attempt) { state.attempt = null; } }
        }
        if (!state.destroyed) { state.retry = window.setTimeout(connect, 1000); }
    }
    function destroy() {
        if (state.destroyed) { return; }
        state.destroyed = true;
        if (state.retry !== null) { window.clearTimeout(state.retry); state.retry = null; }
        if (state.frame !== null) { window.cancelAnimationFrame(state.frame); state.frame = null; }
        release(state.attempt); state.attempt = null; state.payload = null;
        document.removeEventListener('keydown', onKeyDown);
        [nodes.close, nodes.wait, nodes.quit, nodes.cancel].forEach(function (node) { node.onclick = null; node.disabled = true; });
    }
    window.GRZExitWait = {update:update, destroy:destroy};
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('beforeunload', destroy);
    connect();
}());

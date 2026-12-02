(function () {
    'use strict';
    var dialog = document.getElementById('ew-dialog');
    if (!dialog) { return; }
    var wn8Display = window.GRZSessionStatsWN8;
    var pageTitle = document.querySelector('title');
    var ids = ['title', 'body', 'close', 'count', 'pending-label', 'wait', 'quit', 'cancel',
        'reason', 'reason-text', 'connection', 'connection-text', 'hint', 'bonus',
        'bonus-use-label', 'bonus-count', 'bonus-order-label', 'bonus-order'];
    var nodes = {}, index;
    for (index = 0; index < ids.length; index += 1) { nodes[ids[index]] = document.getElementById('ew-' + ids[index]); }
    var priorityList = nodes['bonus-order'];
    var state = {destroyed:false, payload:null, attempt:null, nativeSeen:false, retry:null, frame:null, focused:null,
        bonusGeneration:null, bonusKeys:'', bonusOrder:[], bonusSelected:{}, bonusQuota:0,
        priorityKey:'', priorityView:null, priorityDrag:null, prioritySettle:null, priorityWheelAt:null};
    var PRIORITY_SETTLE_MS = 165;
    var WHEEL_QUIET_MS = 400;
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
        if (action === 'wait' && state.payload.state !== 'prompt') { return false; }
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
        node.onclick = function (event) {
            handled(event);
            finishPriorityDrag(false, false);
            var extra = null;
            if (action === 'wait' && state.bonusQuota > 0) {
                var selected = selectedBonusBattles();
                if (selected.length) {
                    extra = {bonusOrder:state.bonusOrder.join(','), bonusQuota:state.bonusQuota,
                        bonusSelected:selected.join(',')};
                }
            }
            dispatch(action, generation, extra);
        };
    }
    function priorityRows() {
        return Array.prototype.slice.call(priorityList.children);
    }
    function measurePrioritySlots(rows) {
        return rows.map(function (row) {
            var top = row.offsetTop, height = row.firstChild.offsetHeight;
            return {row:row, top:top, height:height, center:top + height / 2};
        });
    }
    function translateRow(row, offset) {
        row.style.transform = offset ? 'translateY(' + offset + 'px)' : '';
    }
    function finishPriorityMotion(commit) {
        var animation = state.prioritySettle;
        if (!animation) { return; }
        state.prioritySettle = null;
        if (animation.frame !== null) { window.cancelAnimationFrame(animation.frame); }
        var complete = commit && animation.complete;
        var focus = complete && priorityFocus(), scroll = complete ? priorityList.scrollTop : 0;
        // Remove the drag transitions before clearing offsets and moving the row.
        if (animation.drag) {
            resetPriorityDrag(animation.drag);
        } else {
            animation.moves.forEach(function (move) { translateRow(move.row, 0); });
        }
        if (complete) { complete(); }
        animation.front.classList.remove('ew-bonus-moving');
        if (complete) {
            restorePriorityFocus(focus);
            if (priorityList.scrollTop !== scroll) { priorityList.scrollTop = scroll; }
        }
    }
    function animatePriority(moves, front, complete, drag) {
        var reducedMotion = typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        moves = moves.filter(function (move) { return Math.abs(move.from - move.to) > 0.25; });
        var animation = {frame:null, front:front, started:null, moves:moves, complete:complete, drag:drag};
        state.prioritySettle = animation;
        if (reducedMotion || (!moves.length && !drag)) {
            finishPriorityMotion(true);
            return;
        }
        moves.forEach(function (move) { translateRow(move.row, move.from); });
        front.classList.add('ew-bonus-moving');
        function frame() {
            if (state.prioritySettle !== animation) { return; }
            animation.frame = null;
            var now = Date.now();
            if (animation.started === null) { animation.started = now; }
            var elapsed = now - animation.started;
            if (elapsed < 0 || elapsed >= PRIORITY_SETTLE_MS) { finishPriorityMotion(true); return; }
            var remaining = Math.pow(1 - elapsed / PRIORITY_SETTLE_MS, 3);
            moves.forEach(function (move) {
                translateRow(move.row, move.to + (move.from - move.to) * remaining);
            });
            animation.frame = window.requestAnimationFrame(frame);
        }
        animation.frame = window.requestAnimationFrame(frame);
    }
    function movePriority(rows, from, to, drag) {
        if (from < 0 || from >= rows.length || to < 0 || to >= rows.length || from === to) { return; }
        var first = Math.min(from, to), last = Math.max(from, to);
        var reordered = drag ? drag.slots.slice(first, last + 1) : measurePrioritySlots(rows.slice(first, last + 1));
        var moving = reordered[from - first], front = moving.row;
        var top = reordered[0].top, gap = reordered[1].top - top - reordered[0].height;
        reordered.splice(from - first, 1);
        reordered.splice(to - first, 0, moving);
        var moves = [];
        reordered.forEach(function (slot) {
            // After a drag, the other rows are already using CSS transitions
            // toward their destination. Only the released row needs a tween.
            if (!drag || slot === moving) {
                moves.push({row:slot.row, from:drag ? drag.offset : 0, to:top - slot.top});
            }
            top += slot.height + gap;
        });
        var id = state.bonusOrder.splice(from, 1)[0];
        state.bonusOrder.splice(to, 0, id);
        prunePrioritySelections();
        animatePriority(moves, front, function () {
            priorityList.insertBefore(front, from < to ? rows[to].nextSibling : rows[to]);
            reordered.forEach(function (slot, at) { syncPriorityControls(slot.row, first + at); });
            paintBonusCount(state.payload.bonus);
        }, drag);
    }
    function priorityRow(target, excludeButtons) {
        while (target && target !== priorityList && target.parentNode !== priorityList) {
            if (excludeButtons && target.tagName === 'BUTTON') { return null; }
            target = target.parentNode;
        }
        return target && target.parentNode === priorityList ? target : null;
    }
    function wheelPriority(event) {
        var view = state.priorityView, delta = event.deltaY;
        if (!view || !view.connected || state.bonusOrder.length < 2 || !validGeneration(view.generation) ||
                state.payload.state !== 'prompt' || !command() || event.defaultPrevented || event.shiftKey ||
                typeof delta !== 'number' || !isFinite(delta) || !delta ||
                Math.abs(event.deltaX || 0) >= Math.abs(delta)) { return; }
        var row = priorityRow(event.target, false);
        if (!row) { return; } // The list gutter retains the regular overflow scroll.
        var now = Date.now(), previous = state.priorityWheelAt;
        state.priorityWheelAt = now;
        if (event.cancelable === false) { return; }
        handled(event);
        if (state.priorityDrag || (previous !== null && now - previous < WHEEL_QUIET_MS)) { return; }
        finishPriorityMotion(true);
        var rows = priorityRows(), from = rows.indexOf(row);
        // The native wheel has the opposite vertical sign from the HTML preview.
        var direction = delta > 0 ? 1 : -1;
        var to = from + (state.nativeSeen ? -direction : direction);
        movePriority(rows, from, to);
    }
    function dragCoordinate(event, touchId) {
        if (touchId === null) { return event.clientY; }
        var touches = event.changedTouches;
        for (var index = 0; touches && index < touches.length; index += 1) {
            if (touches[index].identifier === touchId) { return touches[index].clientY; }
        }
        return undefined;
    }
    function scrollPriority(drag) {
        drag.frame = null;
        if (drag !== state.priorityDrag || !validGeneration(drag.generation)) {
            if (drag === state.priorityDrag) { finishPriorityDrag(false, false); }
            return;
        }
        var box = priorityList.getBoundingClientRect(), edge = 20 * drag.scale;
        var maxStep = 12 * drag.scale, step = 0;
        if (drag.y < box.top + edge) {
            step = -Math.min(maxStep, (box.top + edge - drag.y) / 2);
        } else if (drag.y > box.bottom - edge) {
            step = Math.min(maxStep, (drag.y - box.bottom + edge) / 2);
        }
        var before = priorityList.scrollTop;
        if (step) { priorityList.scrollTop += step; }
        paintPriorityDrag(drag);
        // Continue while the list actually scrolls under a held gesture.
        if (priorityList.scrollTop !== before) {
            drag.frame = window.requestAnimationFrame(function () { scrollPriority(drag); });
        }
    }
    function shiftPriorityDrag(drag, to) {
        if (to === drag.to) { return; }
        drag.to = to;
        var from = drag.from;
        drag.rows.forEach(function (row, at) {
            if (at === from) { return; }
            var offset = 0;
            if (from < at && at <= to) { offset = -drag.stride; }
            if (to <= at && at < from) { offset = drag.stride; }
            translateRow(row, offset);
        });
    }
    function paintPriorityDrag(drag) {
        var slots = drag.slots, from = drag.from, original = slots[from];
        var offset = drag.y - drag.start + priorityList.scrollTop - drag.scroll;
        offset = Math.max(slots[0].top - original.top, Math.min(slots[slots.length - 1].top - original.top, offset));
        var center = original.center + offset, to = from;
        while (to > 0 && center < (slots[to - 1].center + slots[to].center) / 2) { to -= 1; }
        while (to < slots.length - 1 && center > (slots[to].center + slots[to + 1].center) / 2) { to += 1; }
        drag.offset = offset;
        translateRow(drag.rows[from], offset);
        shiftPriorityDrag(drag, to);
    }
    function trackPriorityDrag(event) {
        var drag = state.priorityDrag, y = drag && dragCoordinate(event, drag.touch);
        if (typeof y !== 'number' || !isFinite(y)) { return; }
        if (!validGeneration(drag.generation)) { finishPriorityDrag(false, false); return; }
        handled(event);
        drag.y = y;
        if (!drag.active && Math.abs(y - drag.start) >= 5 * drag.scale) {
            drag.active = true;
            priorityList.classList.add('ew-bonus-drag-live');
            drag.rows[drag.from].classList.add('ew-bonus-dragging');
        }
        if (!drag.active) { return; }
        paintPriorityDrag(drag);
        if (drag.frame === null) {
            drag.frame = window.requestAnimationFrame(function () { scrollPriority(drag); });
        }
    }
    function releasePriorityDrag(event) {
        var drag = state.priorityDrag, y = drag && dragCoordinate(event, drag.touch);
        if (typeof y !== 'number' || !isFinite(y) || (drag.touch === null && event.button !== 0)) { return; }
        handled(event);
        finishPriorityDrag(true, true);
    }
    function cancelPriorityDrag() {
        finishPriorityDrag(false, false);
    }
    function resetPriorityDrag(drag) {
        priorityList.classList.remove('ew-bonus-drag-live');
        drag.rows.forEach(function (row) { translateRow(row, 0); });
        drag.rows[drag.from].classList.remove('ew-bonus-dragging');
    }
    function finishPriorityDrag(commit, animated) {
        var drag = state.priorityDrag;
        if (!drag) { return; }
        state.priorityDrag = null;
        drag.target.removeEventListener(drag.move, trackPriorityDrag);
        drag.target.removeEventListener(drag.release, releasePriorityDrag);
        if (drag.touch !== null) { drag.target.removeEventListener('touchcancel', cancelPriorityDrag); }
        if (drag.frame !== null) { window.cancelAnimationFrame(drag.frame); }
        if (!drag.active) { return; }
        if (!animated) {
            resetPriorityDrag(drag);
            return;
        }
        if (commit && drag.from !== drag.to && validGeneration(drag.generation) &&
                state.payload.state === 'prompt' && command()) {
            movePriority(drag.rows, drag.from, drag.to, drag);
        } else {
            var row = drag.rows[drag.from];
            shiftPriorityDrag(drag, drag.from);
            animatePriority([{row:row, from:drag.offset, to:0}], row, null, drag);
        }
    }
    function beginPriorityDrag(event) {
        var view = state.priorityView;
        if (!view || !view.connected || state.bonusOrder.length < 2 ||
                !validGeneration(view.generation) || state.payload.state !== 'prompt' || !command()) { return; }
        var item = priorityRow(event.target, true);
        if (!item) { return; }
        var touch = null;
        if (event.type === 'touchstart') {
            if (state.priorityDrag || !event.touches || event.touches.length !== 1 ||
                    !event.changedTouches || !event.changedTouches.length) { return; }
            touch = event.changedTouches[0].identifier;
        } else if (event.button !== 0 || (state.priorityDrag && state.priorityDrag.touch !== null)) {
            return;
        }
        var y = dragCoordinate(event, touch);
        if (typeof y !== 'number' || !isFinite(y)) { return; }
        finishPriorityDrag(false, false);
        finishPriorityMotion(true);
        var rows = priorityRows(), from = rows.indexOf(item);
        if (from < 0) { return; }
        var slots = measurePrioritySlots(rows), gap = slots[1].top - slots[0].top - slots[0].height;
        var drag = {rows:rows, slots:slots, from:from, to:from, start:y, y:y, touch:touch,
            offset:0, stride:slots[from].height + gap,
            scroll:priorityList.scrollTop, scale:parseFloat(document.documentElement.style.fontSize) || 1,
            generation:view.generation, active:false, frame:null,
            target:touch === null ? document : priorityList,
            move:touch === null ? 'mousemove' : 'touchmove', release:touch === null ? 'mouseup' : 'touchend'};
        state.priorityDrag = drag;
        drag.target.addEventListener(drag.move, trackPriorityDrag);
        drag.target.addEventListener(drag.release, releasePriorityDrag);
        if (touch !== null) { drag.target.addEventListener('touchcancel', cancelPriorityDrag); }
        handled(event);
    }
    function paintRating(node, battle, messages) {
        var visible = wn8Display && wn8Display.color(battle.wn8);
        node.style.display = visible ? '' : 'none';
        if (visible) { wn8Display.renderInline(node, battle.wn8, messages.wn8); }
        var hint = typeof battle.wn8_hint === 'string' ? battle.wn8_hint : '';
        if (node.title !== hint) { node.title = hint; }
    }
    function selectedBonusBattles() {
        return state.bonusOrder.filter(function (id) { return state.bonusSelected[id]; });
    }
    function paintBonusCount(bonus) {
        var count = bonus && bonus.count;
        var template = state.payload.messages.bonus_to_assign;
        if (bonus && bonus.quota !== null && typeof template === 'string') {
            var available = state.bonusQuota - selectedBonusBattles().length;
            count = template.replace('{0}', String(available)).replace('{1}', String(state.bonusQuota));
        }
        text(nodes['bonus-count'], count);
    }
    function prunePrioritySelections() {
        state.bonusOrder.slice(state.bonusQuota).forEach(function (id) { delete state.bonusSelected[id]; });
    }
    function syncPriorityControls(item, at) {
        var connected = state.priorityView.connected;
        var check = item.querySelector('.ew-bonus-check');
        if (check) {
            var eligible = at < state.bonusQuota;
            check.style.display = eligible ? '' : 'none';
            check.disabled = !eligible || !connected;
            check.setAttribute('aria-checked', String(!!state.bonusSelected[item.getAttribute('data-battle')]));
        }
        var up = item.querySelector('.ew-bonus-move-up'), down = item.querySelector('.ew-bonus-move-down');
        if (up) {
            up.disabled = !connected || at === 0;
            up.style.display = up.disabled ? 'none' : '';
            down.disabled = !connected || at === state.bonusOrder.length - 1;
            down.style.display = down.disabled ? 'none' : '';
        }
    }
    function priorityFocus() {
        var active = document.activeElement, row = priorityRow(active, false);
        return row && {id:active.id, battle:row.getAttribute('data-battle')};
    }
    function restorePriorityFocus(previous) {
        if (!previous) { return; }
        var focus = document.getElementById(previous.id);
        if (!focus || focus.disabled) {
            var prefix = 'ew-bonus-' + previous.battle;
            var up = document.getElementById(prefix + '-up');
            focus = up && !up.disabled ? up : document.getElementById(prefix + '-down');
        }
        if (focus && !focus.disabled && focus !== document.activeElement) { focus.focus(); }
    }
    function renderPriority(battles, messages, generation, connected) {
        var list = priorityList, multiple = state.bonusOrder.length > 1;
        var limit = Math.min(state.bonusOrder.length, state.bonusQuota);
        prunePrioritySelections();
        var order = state.bonusOrder.map(function (id) { return battles[id]; });
        var labels = order.map(function (battle) { return [battle.id, battle.label]; }).sort();
        var key = JSON.stringify([generation, labels, limit, connected, messages.bonus_use,
            messages.bonus_up, messages.bonus_down]);
        state.priorityView = {battles:battles, messages:messages, generation:generation, connected:connected};
        if (key === state.priorityKey) {
            priorityRows().forEach(function (item) {
                paintRating(item.querySelector('.ew-bonus-wn8'), battles[item.getAttribute('data-battle')], messages);
            });
            return;
        }
        finishPriorityDrag(false, false);
        finishPriorityMotion(false);
        state.priorityKey = key;
        nodes['bonus-order-label'].style.display = multiple ? '' : 'none';
        list.className = multiple ? (connected ? 'ew-bonus-sortable' : '') : 'ew-single-battle';
        var scroll = list.scrollTop, focus = priorityFocus();
        list.textContent = '';
        order.forEach(function (battle, at) {
            var item = document.createElement('li'), row = document.createElement('div'), label = document.createElement('span');
            item.className = 'ew-bonus-item';
            item.setAttribute('data-battle', battle.id);
            row.className = 'ew-bonus-row';
            label.className = 'ew-bonus-name';
            label.title = battle.label;
            if (multiple) {
                var grip = document.createElement('span');
                grip.className = 'ew-bonus-grip';
                grip.setAttribute('aria-hidden', 'true');
                row.appendChild(grip);
            }
            text(label, battle.label);
            if (limit) {
                var check = document.createElement('button'), mark = document.createElement('span');
                var checkSlot = document.createElement('span');
                checkSlot.className = 'ew-bonus-check-slot';
                check.type = 'button';
                check.className = 'ss-control ew-bonus-check';
                check.id = 'ew-bonus-' + battle.id + '-use';
                check.setAttribute('role', 'checkbox');
                check.setAttribute('aria-label', messages.bonus_use + ' ' + battle.label);
                mark.className = 'ew-bonus-check-mark';
                mark.setAttribute('aria-hidden', 'true');
                check.appendChild(mark);
                check.onclick = function (event) {
                    handled(event);
                    if (check.disabled || !validGeneration(generation) || state.payload.state !== 'prompt') { return; }
                    finishPriorityMotion(true);
                    if (check.disabled) { return; }
                    state.bonusSelected[battle.id] = !state.bonusSelected[battle.id];
                    check.setAttribute('aria-checked', String(!!state.bonusSelected[battle.id]));
                    paintBonusCount(state.payload.bonus);
                };
                checkSlot.appendChild(check);
                row.appendChild(checkSlot);
            }
            row.appendChild(label);
            var rating = document.createElement('span');
            rating.className = 'ss-map-battle-wn8 ew-bonus-wn8';
            paintRating(rating, battle, messages);
            row.appendChild(rating);
            if (multiple) {
                [-1, 1].forEach(function (direction) {
                    var slot = document.createElement('span'), button = document.createElement('button');
                    slot.className = 'ew-bonus-move-slot';
                    var icon = document.createElement('span');
                    var caption = direction < 0 ? messages.bonus_up : messages.bonus_down;
                    button.type = 'button';
                    button.className = 'ss-control ss-button ew-bonus-move' +
                        (direction < 0 ? ' ew-bonus-move-up' : ' ew-bonus-move-down');
                    button.id = 'ew-bonus-' + battle.id + (direction < 0 ? '-up' : '-down');
                    button.title = caption;
                    button.setAttribute('aria-label', caption + ' ' + battle.label);
                    icon.className = 'ew-bonus-arrow';
                    icon.setAttribute('aria-hidden', 'true');
                    button.appendChild(icon);
                    button.onclick = function (event) {
                        handled(event);
                        if (button.disabled || !validGeneration(generation) ||
                                state.payload.state !== 'prompt' || !command()) { return; }
                        finishPriorityDrag(false, false);
                        finishPriorityMotion(true);
                        var from = state.bonusOrder.indexOf(battle.id);
                        movePriority(priorityRows(), from, from + direction);
                    };
                    slot.appendChild(button);
                    row.appendChild(slot);
                });
            }
            item.appendChild(row);
            syncPriorityControls(item, at);
            list.appendChild(item);
        });
        list.scrollTop = scroll;
        restorePriorityFocus(focus);
    }
    function updateBonus(value, connected) {
        var bonus = value.state === 'prompt' && value.bonus;
        var show = bonus && (bonus.quota === null || (typeof bonus.quota === 'number' &&
            bonus.quota >= 0 && bonus.quota <= 1000 && bonus.quota % 1 === 0)) &&
            Array.isArray(bonus.battles) && bonus.battles.length > 0 && bonus.battles.length <= 64;
        var battles = {}, keys = [];
        if (show) {
            show = bonus.battles.every(function (battle) {
                if (!battle || typeof battle.id !== 'string' || !/^[1-9][0-9]{0,19}$/.test(battle.id) ||
                    typeof battle.label !== 'string' || battles[battle.id]) { return false; }
                battles[battle.id] = battle;
                keys.push(battle.id);
                return true;
            });
        }
        var signature = show ? keys.slice().sort().join(',') : '';
        if (state.bonusGeneration !== value.generation || state.bonusKeys !== signature) {
            state.bonusGeneration = value.generation;
            state.bonusKeys = signature;
            state.bonusOrder = show ? keys : [];
            state.bonusSelected = {};
            state.priorityWheelAt = null;
        }
        state.bonusQuota = show ? (bonus.quota || 0) : 0;
        if (!connected || !state.bonusQuota) { state.bonusSelected = {}; }
        nodes.bonus.style.display = show ? '' : 'none';
        text(nodes['bonus-use-label'], value.messages.bonus_use);
        text(nodes['bonus-order-label'], value.messages.bonus_order);
        renderPriority(battles, value.messages, value.generation, connected);
        paintBonusCount(show ? bonus : null);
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
        button(nodes.wait, 'wait', generation, connected && value.state === 'prompt');
        button(nodes.quit, 'quit_now', generation, connected);
        button(nodes.cancel, 'cancel', generation, connected);
        button(nodes.close, 'cancel', generation, connected);
        updateBonus(value, connected);
        dialog.setAttribute('data-state', value.state);
        var viewport = value.viewport || {}, scale = viewport.scale;
        if (typeof scale !== 'number' || !isFinite(scale) || scale <= 0 || scale > 16) { scale = 1; }
        if (state.priorityDrag && state.priorityDrag.scale !== scale) { cancelPriorityDrag(); }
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
            handled(event);
            if (state.priorityDrag) {
                finishPriorityDrag(false, true);
            } else {
                dispatch('cancel', state.payload.generation);
            }
            return;
        }
        if (key === 'Tab' || key === 9) {
            var buttons = [nodes.close];
            if (nodes.bonus.style.display !== 'none') {
                buttons = buttons.concat(Array.prototype.slice.call(priorityList.querySelectorAll('button')));
            }
            buttons = buttons.concat([nodes.wait, nodes.quit, nodes.cancel]).filter(function (item) {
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
        cancelPriorityDrag();
        finishPriorityMotion(false);
        release(state.attempt); state.attempt = null; state.payload = null;
        priorityList.removeEventListener('mousedown', beginPriorityDrag);
        priorityList.removeEventListener('touchstart', beginPriorityDrag);
        priorityList.removeEventListener('wheel', wheelPriority);
        window.removeEventListener('blur', cancelPriorityDrag);
        document.removeEventListener('keydown', onKeyDown);
        [nodes.close, nodes.wait, nodes.quit, nodes.cancel].forEach(function (node) {
            node.onclick = null; node.disabled = true;
        });
    }
    window.GRZExitWait = {update:update, destroy:destroy};
    priorityList.addEventListener('mousedown', beginPriorityDrag);
    priorityList.addEventListener('touchstart', beginPriorityDrag);
    priorityList.addEventListener('wheel', wheelPriority);
    window.addEventListener('blur', cancelPriorityDrag);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('beforeunload', destroy);
    connect();
}());

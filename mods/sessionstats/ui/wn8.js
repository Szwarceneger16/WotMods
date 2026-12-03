/* Shared WN8 display for the Session Stats panel and the exit dialog. */
(function () {
    'use strict';

    // WoT-Life's published WN8 thresholds and swatches.
    var limits = [300, 600, 900, 1250, 1600, 1900, 2350, 2900];
    var colors = ['#000000', '#cd3333', '#d77900', '#d7b600', '#6d9521', '#4c762e', '#4a92b7', '#83579d', '#5a3175'];

    function wn8Color(value) {
        if (typeof value !== 'number' || !isFinite(value) || value < 0) { return null; }
        value = Math.round(value);
        for (var index = 0; index < limits.length; index += 1) {
            if (value < limits[index]) { return colors[index]; }
        }
        return colors[colors.length - 1];
    }

    function palette() {
        return colors.map(function (color, index) {
            return {at:index === 0 ? 0 : limits[index - 1], color:color};
        });
    }

    function paintWN8Ink(node, black) {
        var owner = node.querySelector('.ss-extreme-number') || node;
        var ink = owner.querySelector('.ss-wn8-low-ink');
        if (!black) {
            if (ink) {
                var text = ink.textContent;
                owner.removeChild(ink);
                owner.textContent = text;
            }
            return;
        }
        if (!ink) {
            ink = owner.ownerDocument.createElement('span');
            ink.className = 'ss-wn8-low-ink';
            ink.textContent = owner.textContent;
            owner.textContent = '';
            owner.appendChild(ink);
        }
        // Keep the readable backing on the figure and preserve the cell's layout box.
        ink.style.backgroundColor = 'rgba(180,192,166,0.65)';
        ink.style.borderRadius = '2rem';
        ink.style.boxShadow = 'none';
        ink.style.fontWeight = 'bold';
    }

    function paintWN8(node, value) {
        var color = wn8Color(value);
        paintWN8Ink(node, color === '#000000');
        node.style.color = color || '';
        node.style.textShadow = color === '#000000' ? 'none' :
            color ? '0 0 0.7rem rgba(212,204,176,0.35)' : '';
        if (color) { node.setAttribute('data-wn8-value', String(Math.round(value))); }
        else { node.removeAttribute('data-wn8-value'); }
        return node;
    }

    function paintWN8Caption(node, value) {
        var color = wn8Color(value);
        paintWN8Ink(node, false);
        node.style.color = color && color !== '#000000' ? color : '';
        node.style.textShadow = 'none';
        node.removeAttribute('data-wn8-value');
        if (color) { node.setAttribute('data-wn8-caption-value', String(Math.round(value))); }
        else { node.removeAttribute('data-wn8-caption-value'); }
        return node;
    }

    function renderInline(container, value, label, missing) {
        var caption = container.querySelector('.ss-map-battle-wn8-label');
        var score = container.querySelector('.ss-map-battle-wn8-value');
        if (!caption || !score) {
            caption = container.ownerDocument.createElement('span');
            caption.className = 'ss-map-battle-wn8-label';
            score = container.ownerDocument.createElement('span');
            score.className = 'ss-map-battle-wn8-value';
            container.textContent = '';
            container.appendChild(caption);
            container.appendChild(score);
        }
        var labelText = label + ' ';
        if (caption.textContent !== labelText) { caption.textContent = labelText; }
        var scoreText = typeof value === 'number' && isFinite(value) ? String(Math.round(value)) : missing;
        if (score.textContent !== scoreText) { score.textContent = scoreText; }
        paintWN8Caption(caption, value);
        paintWN8(score, value);
        return container;
    }

    window.GRZSessionStatsWN8 = {color:wn8Color, palette:palette, paintValue:paintWN8,
        paintCaption:paintWN8Caption, renderInline:renderInline};
}());

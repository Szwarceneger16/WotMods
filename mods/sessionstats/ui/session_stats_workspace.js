/* Graphs and maintenance use the same local Gameface model as Statistics. */
(function () {
    'use strict';

    var TABS = ['statistics', 'graphs', 'maintenance'];
    var MODES = ['line', 'surface'];
    var DIMENSIONS = ['vehicles', 'maps', 'tiers'];
    var INTERVALS = ['minute', 'hour', 'day', 'week', 'month'];
    var RANGES = [['hour', 'minute'], ['today', 'hour'], ['week', 'day'], ['month', 'day'],
        ['quarter', 'week'], ['year', 'month'], ['all', 'month'], ['custom', null]];
    var SECTIONS = ['window', 'sessions', 'maps', 'scroll', 'cards', 'wide_cards',
        'colors', 'radii', 'opacity', 'graph_palette', 'date_time', 'startup'];
    var OUTCOMES = ['wins', 'losses', 'draws'];
    var CREDIT_COSTS = ['repair', 'ammo', 'consumables', 'directives'];
    var CREDIT_COLORS = {repair:'#d98770', ammo:'#e2b953', consumables:'#74afcd', directives:'#ae8cc7',
        unallocated:'#989988', retained:'#89b978'};
    var SURFACE_DRAG_SPEED = 0.006;
    var SURFACE_WHEEL_ZOOM = 1.14;
    var SURFACE_IDLE_DELAY = 120;

    function byId(id) { return document.getElementById('ss-' + id); }
    function node(tag, name, label) {
        var result = document.createElement(tag);
        if (name) { result.className = name; }
        if (label !== undefined) { result.textContent = label; }
        return result;
    }
    function add(parent, child) { parent.appendChild(child); return child; }
    function clear(parent) { while (parent.firstChild) { parent.removeChild(parent.firstChild); } }
    function cancelTimer(id) {
        if (id === null || id === undefined) { return; }
        try { window.clearTimeout(id); } catch (error) { /* Retired callbacks also check their owner. */ }
    }
    function show(item, visible, display) { item.style.display = visible ? (display || 'block') : 'none'; }
    function button(parent, label, action, className) {
        var control = add(parent, node('button', 'ss-control ss-button' + (className ? ' ' + className : '')));
        control.type = 'button';
        add(control, node('span', 'ss-control-label', label));
        control.onclick = action;
        return control;
    }
    function rangeEdges(from, to, interval, firstWeekday, limit) {
        var edges = [from], cursor = new Date(from * 1000);
        function increment() {
            if (interval === 'minute' || interval === 'hour') {
                cursor.setTime(cursor.getTime() + (interval === 'minute' ? 60000 : 3600000));
            } else if (interval === 'month') { cursor.setMonth(cursor.getMonth() + 1); }
            else { cursor.setDate(cursor.getDate() + (interval === 'week' ? 7 : 1)); }
        }
        if (interval === 'minute' || interval === 'hour') {
            var offset = cursor.getSeconds() + (interval === 'hour' ? cursor.getMinutes() * 60 : 0);
            cursor.setTime(cursor.getTime() - offset * 1000 - cursor.getMilliseconds());
        } else {
            cursor.setHours(0, 0, 0, 0);
            if (interval === 'week') { cursor.setDate(cursor.getDate() - (cursor.getDay() + 7 - firstWeekday) % 7); }
            if (interval === 'month') { cursor.setDate(1); }
        }
        for (increment(); cursor.getTime() / 1000 < to; increment()) {
            if (edges.length >= limit) { return null; }
            if (cursor.getTime() / 1000 > edges[edges.length - 1]) { edges.push(cursor.getTime() / 1000); }
        }
        edges.push(to);
        return edges;
    }

    function create(api) {
        var t = api.t, charts = window.GRZSessionStatsCharts;
        var active = 'statistics', snapshot = null, account = null, language = null, graphRevision = null;
        var requests = Object.create(null), sequence = 0;
        var session = 'panel-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-';
        var graph = {mode:'line', metric:'battle_wn8', statistic:'avg', direction:'desc', dimension:'vehicles',
            selection:{}, range:'week', interval:'day',
            catalog:null, from:null, to:null, model:null, frame:null, hits:[], hit:null, pinned:null,
            view:defaultSurfaceView(), drag:null, motionTimer:null};
        var settings = {values:null, drafts:{}, patch:{}, section:'window', filter:'', feedback:null, error:false};
        var points = {action:null, id:null, text:'', pending:null, timer:null, feedback:null, error:false, signature:null};
        var canvas = byId('chart-canvas'), annotation = byId('chart-annotation');
        var chartDetail = byId('chart-detail'), chartLegend = byId('chart-legend');
        var outcomesPie = pieChart('outcomes'), creditsPie = pieChart('credits'), pies = [outcomesPie, creditsPie];
        var filters = byId('sorting'), graphFields = [], fitQueued = false;
        var filterProbes = null;
        var pointViewport = byId('maintenance-points'), pointRail = byId('point-scrollbar');
        var pointThumb = byId('point-scrollbar-thumb'), pointDrag = null;

        function pieChart(id) {
            return {canvas:byId(id + '-canvas'), stage:byId(id + '-stage'), legend:byId(id + '-legend'),
                detail:byId(id + '-detail'), model:null};
        }
        function defaultSurfaceView() { return {yaw:-0.58, pitch:0.42, zoom:1}; }
        function requestId() { sequence += 1; return session + sequence; }
        function retire(kind) {
            var pending = requests[kind];
            if (!pending) { return; }
            delete requests[kind];
            cancelTimer(pending.emit); cancelTimer(pending.timer);
        }
        function send(kind, query, callback) {
            retire(kind);
            var id = requestId(), args = {account_key:account, request_id:id};
            if (query) { args.query = JSON.stringify(query); }
            var pending = requests[kind] = {id:id, callback:callback, timer:window.setTimeout(function () {
                if (requests[kind] !== pending) { return; }
                retire(kind); callback({error:true});
            }, 12000)};
            pending.emit = window.setTimeout(function () {
                if (requests[kind] !== pending) { return; }
                if (!api.invoke(kind, args) && requests[kind] === pending) { retire(kind); callback({error:true}); }
            }, 0);
        }
        function receive(reply) {
            var pending = reply && requests[reply.kind];
            if (!pending || reply.account_key !== account || reply.request_id !== pending.id) { return; }
            retire(reply.kind);
            pending.callback(reply);
        }
        function filterField(parent, id, caption) {
            var field = add(parent, node('div', 'ss-workspace-field'));
            add(field, node('span', id.indexOf('graph-') === 0 ? 'ss-sort-caption' : 'ss-field-caption', caption));
            return field;
        }
        function select(parent, id, caption, items, value, choose, unavailable) {
            var field = filterField(parent, id, caption);
            var holder = add(field, node('div', 'ss-select'));
            var control = api.makeSelect(id, holder, items, choose);
            control.trigger.id = 'ss-field-' + id;
            control.trigger.setAttribute('aria-label', caption);
            control.menu.setAttribute('aria-label', caption);
            control.label.textContent = t('format.missing');
            control.options.forEach(function (item, index) {
                var choice = items[index];
                item.querySelector('.ss-control-label').textContent = choice[1];
                item.setAttribute('aria-selected', String(choice[0] === value));
                if (choice[0] === value) { control.label.textContent = choice[1]; }
            });
            control.trigger.disabled = !!unavailable || !items.length;
            if (!control.trigger.disabled) { control.trigger.title = control.label.textContent; }
            return control;
        }
        function input(parent, id, caption, value, change) {
            var field = filterField(parent, id, caption), label = field.firstChild;
            var control = add(field, node('input', 'ss-workspace-input'));
            control.type = 'text'; control.id = 'ss-field-' + id; label.id = control.id + '-label';
            control.setAttribute('aria-labelledby', label.id);
            label.onclick = function () { if (!control.disabled) { control.focus(); } };
            control.setAttribute('autocomplete', 'off'); control.value = value;
            control.oninput = function () { change(control.value); };
            return control;
        }
        function pairs(keys, prefix) { return keys.map(function (key) { return [key, t(prefix + key)]; }); }
        function choices() { return graph.selection[graph.dimension] || []; }
        function groups() { return graph.catalog && graph.catalog.groups[graph.dimension] || []; }
        function graphIds() {
            if (graph.mode === 'surface') { return choices().filter(function (id) { return id !== 'all'; }).slice(0, 5); }
            return [choices()[0] || 'all'];
        }
        function groupName(id) {
            var row = groups().filter(function (item) { return item.id === id; })[0];
            return row ? row.name : t('graphs.all');
        }
        function dimensionName(kind) { return t('groups.' + kind); }
        function chooseInitial(count) {
            var rows = groups(), ids = choices().filter(function (id) {
                return (id === 'all' && graph.mode !== 'surface') || rows.some(function (row) { return row.id === id; });
            });
            if (!ids.length && count) {
                ids = rows.slice().sort(function (a, b) { return b.count - a.count; }).slice(0, count)
                    .map(function (row) { return row.id; });
            }
            graph.selection[graph.dimension] = ids;
        }
        function setGraphMetric(metric) {
            graph.metric = metric;
            if (graph.statistic === 'sum' && !api.orderStatisticAvailable(graph.dimension, metric, 'sum')) { graph.statistic = 'avg'; }
        }
        function changeGraphGroup(group) {
            if (DIMENSIONS.indexOf(group) < 0 || graph.dimension === group) { return; }
            graph.dimension = group;
            if (!api.orderMetricAvailable(group, graph.metric)) { setGraphMetric('battle_wn8'); }
            if (graph.catalog) { chooseInitial(graph.mode === 'surface' ? 3 : 1); }
            renderGraphControls(); queryGraph();
        }
        function changeGraphOrder(field, value) {
            if (!graph.catalog) { return; }
            if (field === 'metric') {
                if (value === 'off' || !api.orderMetricAvailable(graph.dimension, value)) { return; }
                setGraphMetric(value);
            } else if (field === 'statistic' && api.orderStatisticAvailable(graph.dimension, graph.metric, value)) {
                graph.statistic = value;
            } else if (field === 'direction' && graph.mode === 'surface') {
                graph.direction = value;
            } else { return; }
            renderGraphControls(); queryGraph();
        }
        function fieldChange(id, callback) {
            return function (value) {
                callback(value); renderGraphControls(); queryGraph();
                var control = byId('field-' + id);
                if (control && !control.disabled) { control.focus(); }
            };
        }
        function clearGraphFields() {
            graphFields.forEach(function (field) { filters.removeChild(field); });
            graphFields = [];
        }
        function removeFilterProbes() {
            if (filterProbes) { filterProbes.parentNode.removeChild(filterProbes); filterProbes = null; }
        }
        function measureFilterText(holder, source, value) {
            var probe = add(holder, node('span', '', value)), style = window.getComputedStyle(source);
            probe.style.fontFamily = style.fontFamily;
            probe.style.fontSize = style.fontSize;
            probe.style.fontWeight = style.fontWeight;
            return probe;
        }
        function nextFrame(callback) {
            var schedule = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };
            schedule.call(window, callback);
        }
        function fitGraphFilters() {
            var holder = filterProbes = add(byId('graph-order'), node('div', 'ss-graph-filter-probes'));
            var targets = [];
            Array.prototype.forEach.call(filters.children, function (field) {
                if (field.style.display === 'none') { return; }
                var heading = field.querySelector('.ss-sort-caption'), label = field.querySelector('.ss-select-trigger .ss-control-label');
                var editor = field.querySelector('input');
                if (!heading || (!label && !editor)) { return; }
                targets.push({field:field, editor:!!editor, heading:measureFilterText(holder, heading, heading.textContent),
                    value:measureFilterText(holder, label || editor, label ? label.textContent : editor.value)});
            });
            // Gameface lays out newly inserted text on the next frame.
            nextFrame(function () {
                if (filterProbes !== holder || active !== 'graphs') { return; }
                var scale = api.scale() || 1;
                var widths = targets.map(function (target) {
                    var heading = target.heading.getBoundingClientRect().width / scale;
                    var value = target.value.getBoundingClientRect().width / scale;
                    return heading > 0 ? Math.ceil(Math.max(heading + 2, value + (target.editor ? 18 : 32),
                        target.editor ? 118 : 48)) : 0;
                });
                removeFilterProbes();
                targets.forEach(function (target, index) {
                    if (widths[index]) { target.field.style.width = widths[index] + 'rem'; }
                });
                if (graph.mode === 'surface') { redrawAfterLayout(); }
            });
        }
        function scheduleFilterFit() {
            if (active !== 'graphs') { return; }
            removeFilterProbes();
            if (fitQueued) { return; }
            fitQueued = true;
            nextFrame(function () {
                fitQueued = false;
                if (active === 'graphs') { fitGraphFilters(); }
            });
        }
        function graphGroupPicker(fields) {
            var rows = groups(), query = '', searchField = null;
            if (rows.length > 12) {
                searchField = input(fields, 'graph-search', t('graphs.search'), '', function (text) {
                    query = text.trim().toLocaleLowerCase();
                    api.closeMenus();
                    fillPicker();
                });
            }
            var holder = add(fields, node('div', 'ss-graph-picker-holder'));
            function fillPicker() {
                clear(holder);
                var compare = graph.mode === 'surface';
                var items = rows.filter(function (row) {
                    return row.name.toLocaleLowerCase().indexOf(query) >= 0;
                }).map(function (row) { return [row.id, row.name]; });
                if (!compare) {
                    items.unshift(['all', t('graphs.all')]);
                    select(holder, 'graph-group', t('graphs.filter'), items, graphIds()[0], fieldChange('graph-group', function (id) {
                        graph.selection[graph.dimension] = id === 'all' ? ['all'] :
                            [id].concat(choices().filter(function (other) { return other !== id && other !== 'all'; })).slice(0, 5);
                    }));
                    scheduleFilterFit();
                    return;
                }
                var control = select(holder, 'graph-group', t('graphs.series'), items, '', toggleSeries);
                control.multi = true; control.menu.setAttribute('aria-multiselectable', 'true');
                control.options.forEach(function (option) {
                    var check = node('span', 'ss-series-check'); check.setAttribute('aria-hidden', 'true');
                    option.insertBefore(check, option.firstChild);
                });
                syncSelection();
                function syncSelection() {
                    var selected = graphIds();
                    control.label.textContent = t('graphs.series_count', [selected.length, 5]);
                    control.trigger.title = selected.map(groupName).join(' · ');
                    control.options.forEach(function (option, index) {
                        var checked = selected.indexOf(items[index][0]) >= 0;
                        option.setAttribute('aria-selected', String(checked));
                        option.disabled = !checked && selected.length === 5;
                    });
                    scheduleFilterFit();
                }
                function toggleSeries(id) {
                    var selected = graphIds(), index = selected.indexOf(id);
                    if (index >= 0) { selected.splice(index, 1); }
                    else if (selected.length < 5) { selected.push(id); }
                    graph.selection[graph.dimension] = selected;
                    syncSelection(); queryGraph();
                }
            }
            holder.className += ' ss-workspace-picker';
            fillPicker();
            if (searchField) { searchField.setAttribute('maxlength', '80'); }
        }
        function makeDateFields(fields) {
            var now = moment(), start = graph.from === null ? now - 7 * 86400 : graph.from;
            var values = [api.dateInput(start), api.dateInput(graph.to === null ? now : graph.to)];
            var controls = ['from', 'to'].map(function (key, index) {
                var control = input(fields, 'graph-' + key, t('timeline.' + key), values[index], function (value) { values[index] = value; });
                control.setAttribute('placeholder', api.datePlaceholder());
                control.onkeydown = function (event) {
                    if ((event.key === 'Enter' || event.keyCode === 13) && !event.isComposing) { event.preventDefault(); apply(); }
                };
                return control;
            });
            var actions = add(fields, node('div', 'ss-date-range-action'));
            button(actions, t('timeline.custom_apply'), apply);
            function apply() {
                var from = api.parseDate(values[0]), to = api.parseDate(values[1]);
                retire('graph_query');
                if (from === null || to === null) {
                    graphStatus('timeline.custom_invalid'); controls[from === null ? 0 : 1].focus(); return;
                }
                if (from > to) { graphStatus('timeline.custom_order'); return; }
                if (to > moment()) { graphStatus('timeline.custom_future'); return; }
                graph.from = from; graph.to = to;
                queryGraph();
            }
        }
        function renderGraphControls() {
            api.closeMenus();
            clearGraphFields();
            var sharedFields = filters.children.length;
            MODES.forEach(function (mode) {
                var control = byId('graph-mode-' + mode), current = mode === graph.mode;
                control.setAttribute('aria-pressed', String(current));
                control.classList[current ? 'add' : 'remove']('is-active');
            });
            var surface = graph.mode === 'surface';
            // Gameface lays out the detail strip in DOM order.
            if (surface && chartDetail.nextElementSibling !== chartLegend) {
                chartLegend.parentNode.insertBefore(chartDetail, chartLegend);
            } else if (!surface && chartLegend.nextElementSibling !== chartDetail) {
                chartLegend.parentNode.appendChild(chartDetail);
            }
            api.renderGraphOrder(graph.dimension, graph.metric, graph.statistic,
                graph.direction, graph.mode, !!graph.catalog);
            show(byId('chart-reset'), surface, 'flex');
            [byId('graphs'), byId('chart-stage'), canvas].forEach(function (item) {
                item.classList[surface ? 'add' : 'remove']('is-surface');
            });
            scheduleFilterFit();
            if (!graph.catalog) { return; }
            select(filters, 'graph-range', t('graphs.range'), pairs(RANGES.map(function (range) { return range[0]; }), 'graphs.range.'),
                graph.range, fieldChange('graph-range', function (value) {
                    graph.range = value;
                    var interval = RANGES.filter(function (item) { return item[0] === value; })[0][1];
                    if (interval) { graph.interval = interval; }
                }));
            select(filters, 'graph-interval', t('graphs.interval'), pairs(INTERVALS, 'graphs.interval.'), graph.interval,
                fieldChange('graph-interval', function (value) { graph.interval = value; }));
            graphGroupPicker(filters);
            if (graph.range === 'custom') { makeDateFields(filters); }
            graphFields = Array.prototype.slice.call(filters.children, sharedFields);
        }
        function moment() { return snapshot && snapshot.generated_at || Date.now() / 1000; }
        function chartRange() {
            var now = Math.floor(moment()) + 1, start = new Date(now * 1000), from;
            if (graph.range === 'custom') {
                from = graph.from === null ? now - 7 * 86400 : graph.from;
                now = graph.to === null ? now : Math.min(now, graph.to + 60);
            } else if (graph.range === 'hour') { from = now - 3600; }
            else if (graph.range === 'today') { from = now - 86400; }
            else if (graph.range === 'year') {
                start.setDate(1); start.setMonth(start.getMonth() - 11); start.setHours(0, 0, 0, 0);
                from = start.getTime() / 1000;
            } else if (graph.range === 'all') { from = graph.catalog.first === null ? now - 86400 : graph.catalog.first; }
            else {
                var days = {week:7, month:30, quarter:90}[graph.range];
                start.setDate(start.getDate() - days + 1); start.setHours(0, 0, 0, 0);
                from = start.getTime() / 1000;
            }
            if (from >= now) { return {error:'timeline.custom_order'}; }
            var edges = rangeEdges(from, now, graph.interval, api.dateLocale().first, graph.catalog.max_buckets);
            return {edges:edges, period:[from, now], error:edges ? null : 'graphs.too_many'};
        }
        function graphStatus(key, args, retry) {
            pies.forEach(function (pie) {
                if (pie.model) { charts.clear(pie.canvas); }
                pie.model = null;
            });
            show(byId('graph-pies'), false);
            chartStatus(key, args, retry);
        }
        function chartStatus(key, args, retry) {
            stopSurfaceMotion();
            graph.model = null; graph.hits = []; graph.hit = graph.pinned = null; charts.clear(canvas);
            show(annotation, false);
            var message = byId('chart-state'); clear(message); clear(chartLegend);
            show(message, !!key || !!retry, 'flex');
            chartDetail.textContent = ''; chartDetail.classList.remove('is-pinned');
            if (key) { add(message, node('span', '', t(key, args))); }
            if (retry) { button(message, t('page.retry'), retry); }
            canvas.setAttribute('aria-hidden', 'true'); canvas.setAttribute('tabindex', '-1');
        }
        function graphHeader(title, caption) {
            byId('chart-title').textContent = title;
            byId('chart-caption').textContent = caption || '';
        }
        function orderedSeries(ids, series, direction) {
            if (ids.length < 2) { return ids; }
            return ids.map(function (id, index) {
                return {id:id, index:index, value:series[id].sort_value};
            }).sort(function (left, right) {
                if (left.value == null && right.value == null) { return left.index - right.index; }
                if (left.value == null) { return 1; }
                if (right.value == null) { return -1; }
                var difference = direction === 'asc' ? left.value - right.value : right.value - left.value;
                return difference || left.index - right.index;
            }).map(function (item) { return item.id; });
        }
        function queryGraph() {
            retire('graph_query');
            if (!graph.catalog || active !== 'graphs') { return; }
            var ids = graphIds(), range = chartRange(), withPies = graph.mode === 'line';
            var onlyPies = withPies && range.error === 'graphs.too_many';
            var selectedMetric = graph.metric;
            var applicable = api.orderStatisticApplicable(graph.dimension, selectedMetric);
            var statistic = applicable ? graph.statistic : 'avg';
            var title = api.orderCaption('metric', selectedMetric);
            if (applicable) { title += ' · ' + api.orderCaption('statistic', statistic); }
            var groupLabel = ids.length === 1 ? groupName(ids[0]) : dimensionName(graph.dimension);
            graphHeader(title, groupLabel + ' · ' + t('graphs.interval.' + graph.interval));
            if (range.error && !onlyPies) { graphStatus(range.error, [graph.catalog.max_buckets]); return; }
            if (!ids.length) { graphStatus(groups().length ? 'graphs.choose' : 'graphs.empty'); return; }
            graphStatus(onlyPies ? range.error : 'graphs.loading', [graph.catalog.max_buckets]);
            var requestedMetric = selectedMetric === 'battles' ? 'observed_battles' : selectedMetric;
            var requestedDimension = ids[0] === 'all' ? 'all' : graph.dimension, direction = graph.direction;
            send('graph_query', {dimension:requestedDimension, ids:ids, edges:onlyPies ? range.period : range.edges,
                metric:onlyPies ? 'win_rate' : requestedMetric, statistic:onlyPies ? 'avg' : statistic,
                include_credits:withPies}, function (reply) {
                if (reply.stale) { openGraphs(true); return; }
                if (!reply.series) { graphStatus('graphs.error', [], queryGraph); return; }
                if (withPies) {
                    var totals = reply.series[ids[0]];
                    finishOutcomes(totals.outcomes, groupLabel);
                    finishCredits(totals.credits, totals.outcomes.reduce(function (a, b) { return a + b; }, 0), groupLabel);
                    show(byId('graph-pies'), true, 'flex');
                    nextFrame(redraw);
                }
                if (onlyPies) { return; }
                var model = {mode:graph.mode, metric:requestedMetric, title:title, edges:range.edges,
                    series:orderedSeries(ids, reply.series, direction).map(function (id) {
                        return {id:id, name:groupName(id), color:charts.lineColor, points:reply.series[id].points};
                    })};
                model.format = function (value) {
                    if (requestedMetric === 'win_rate') { return api.rate(value); }
                    return applicable && statistic === 'avg' && requestedMetric !== 'battle_wn8' && value !== Math.round(value) ?
                        value.toFixed(1).replace('.', t('format.decimal')) : api.number(value);
                };
                model.axisValue = function (value) {
                    if (requestedMetric === 'win_rate') { return api.number(value) + '%'; }
                    var size = Math.abs(value), unit = size >= 1000000000 ? [1000000000, 'graphs.unit_billion'] :
                        size >= 1000000 ? [1000000, 'graphs.unit_million'] : size >= 10000 ? [1000, 'graphs.unit_thousand'] : null;
                    return unit ? t(unit[1], [String(Math.round(value / unit[0] * 10) / 10).replace('.', t('format.decimal'))]) :
                        model.format(value);
                };
                model.axisDate = function (stamp) {
                    var formatted = api.date(stamp, graph.interval !== 'month');
                    if (graph.interval === 'minute' || graph.interval === 'hour') { return formatted; }
                    return formatted.split(/[ ,]+/)[0];
                };
                finishChart(model);
            });
        }
        function swatch(parent, color) {
            var square = add(parent, node('span', 'ss-chart-swatch'));
            square.style.backgroundColor = color; square.setAttribute('aria-hidden', 'true');
            return square;
        }
        function paletteOverrides(value) { return value && value.appearance && value.appearance.graph_palette || {}; }
        function applySurfacePalette(model) {
            model.surfacePalette = charts.surfacePalette(model.metric, model.extrema.min[1], model.extrema.max[1], paletteOverrides(snapshot));
            model.mesh = model.movingMesh = model.surfaceFrame = null;
        }
        function legend(parent, text, color, extreme) {
            var entry = add(parent, node('div', extreme ? 'ss-chart-key ss-chart-extreme' : 'ss-chart-key'));
            swatch(entry, color); add(entry, node('span', '', text));
        }
        function setPie(pie, slices) {
            pie.model = slices.some(function (slice) { return slice.value > 0; }) ?
                {mode:'pie', slices:slices, layoutRetries:6} : null;
            show(pie.stage, !!pie.model);
        }
        function finishOutcomes(total, groupLabel) {
            var known = total[0] + total[1] + total[2];
            byId('outcomes-caption').textContent = groupLabel;
            clear(outcomesPie.legend);
            byId('outcomes-rate').textContent = known ? api.rate(total[0] / known * 100) : '';
            setPie(outcomesPie, OUTCOMES.map(function (kind, index) {
                if (known) {
                    legend(outcomesPie.legend, t('metric.' + kind) + ' ' + api.number(total[index]) + ' · ' +
                        api.rate(total[index] / known * 100), charts.outcomes[index]);
                }
                return {value:total[index], color:charts.outcomes[index]};
            }));
            if (total[3]) { legend(outcomesPie.legend, t('outcome.unknown') + ' ' + api.number(total[3]), '#818271'); }
            outcomesPie.detail.textContent = known || total[3] ?
                t('coverage.value', [api.number(known), api.number(known + total[3])]) : t('graphs.empty');
        }
        function creditRow(item, income, costs, className) {
            var row = add(creditsPie.legend, node('div', 'ss-credit-row' + (className ? ' ' + className : '')));
            row.setAttribute('role', 'row');
            var label = add(row, node('span'));
            label.setAttribute('role', 'rowheader');
            if (item.color) { swatch(label, item.color); }
            add(label, node('span', '', item.label));
            var known = item.value !== null;
            [api.number(item.value), known && income > 0 ? api.rate(item.value / income * 100) : t('format.missing'),
                known && costs > 0 ? api.rate(item.value / costs * 100) : t('format.missing')].forEach(function (value) {
                add(row, node('span', '', value)).setAttribute('role', 'cell');
            });
        }
        function finishCredits(total, observed, groupLabel) {
            byId('credits-caption').textContent = groupLabel;
            clear(creditsPie.legend);
            show(byId('credits-totals'), !!total, 'flex');
            show(byId('credits-table'), !!total);
            if (!total) {
                setPie(creditsPie, []);
                creditsPie.detail.textContent = t(observed ? 'graphs.credits_no_data' : 'graphs.empty');
                return;
            }
            var slices = CREDIT_COSTS.map(function (kind) {
                return {label:t('graphs.' + kind), value:total.breakdown[kind], color:CREDIT_COLORS[kind]};
            });
            if (total.unallocated > 0) {
                slices.push({label:t('graphs.credits_unallocated'), value:total.unallocated, color:CREDIT_COLORS.unallocated});
            }
            slices.forEach(function (slice) { creditRow(slice, total.income, total.costs); });
            var deficit = total.net < 0;
            var balance = {label:t(deficit ? 'graphs.credits_deficit' : 'graphs.credits_retained'), value:total.net,
                color:deficit ? null : CREDIT_COLORS.retained};
            creditRow(balance, total.income, null, deficit ? 'ss-credit-deficit' : 'ss-credit-balance');
            if (!deficit) { slices.push(balance); }
            setPie(creditsPie, slices);
            byId('credits-gross').textContent = api.number(total.income);
            byId('credits-costs').textContent = api.number(total.costs);
            byId('credits-net').textContent = api.number(total.net);
            byId('credits-net').classList[deficit ? 'add' : 'remove']('ss-credit-deficit');
            byId('credits-net-label').textContent = balance.label;
            var coverage = t('coverage.value', [api.number(total.covered), api.number(observed)]);
            creditsPie.detail.textContent = deficit && total.costs > 0 ? t('graphs.credits_cost_ring') + ' ' + coverage : coverage;
        }
        function finishChart(model) {
            if (!model.series.some(function (series) {
                return series.points.some(function (sample) { return sample[1] !== null; });
            })) {
                var hadBattles = model.series.some(function (series) { return series.points.length > 0; });
                chartStatus(hadBattles ? 'graphs.no_metric' : 'graphs.empty');
                return;
            }
            clear(byId('chart-state')); show(byId('chart-state'), false); clear(chartLegend);
            canvas.setAttribute('aria-hidden', 'false'); canvas.setAttribute('tabindex', '0');
            canvas.setAttribute('aria-label', model.title + ' · ' + t('graphs.' + model.mode));
            graph.model = model; graph.hit = null;
            if (model.mode === 'surface') {
                model.extrema = charts.extrema(model.series);
                applySurfacePalette(model);
                model.series.forEach(function (series, index) {
                    var entry = add(chartLegend, node('div', 'ss-chart-key'));
                    add(entry, node('span', 'ss-chart-index', String(index + 1)));
                    add(entry, node('span', '', series.name));
                });
                var extremes = model.extrema;
                var keys = extremes.min === extremes.max ? ['both'] : ['min', 'max'];
                keys.forEach(function (key) {
                    var label = key === 'both' ? t('metric.min') + ' = ' + t('metric.max') : t('metric.' + key);
                    legend(chartLegend, label + ' ' + model.format(extremes[key === 'both' ? 'min' : key][1]), charts.extremeColors[key], true);
                });
                byId('chart-caption').textContent = t('graphs.axes', [dimensionName(graph.dimension), model.title]) +
                    ' · ' + t('graphs.interval.' + graph.interval);
            }
            detail(null); redrawAfterLayout();
        }
        function detail(hit) {
            if (!graph.model) { return; }
            var model = graph.model, result = '';
            var pinned = graph.pinned;
            chartDetail.classList[pinned ? 'add' : 'remove']('is-pinned');
            hit = pinned || hit;
            if (hit) {
                var sample = hit.sample;
                var name = hit.series.name;
                if (hit.emphasis === 'both') { name = t('metric.min') + ' = ' + t('metric.max') + ' · ' + name; }
                else if (hit.emphasis) { name = t('metric.' + hit.emphasis) + ' · ' + name; }
                var start = api.date(model.edges[sample[0]], false), value = model.format(sample[1]);
                var coverage = t('coverage.value', [api.number(sample[2]), api.number(sample[3])]);
                if (pinned) {
                    clear(chartDetail);
                    var label = add(chartDetail, node('div', 'ss-chart-callout'));
                    var summary = add(label, node('div', 'ss-chart-callout-summary'));
                    add(summary, node('span', '', name + ' · ' + model.title + ' '));
                    add(summary, node('strong', 'ss-chart-callout-value', value));
                    var period = start + ' – ' + api.date(model.edges[sample[0] + 1], false);
                    add(label, node('div', 'ss-chart-callout-range', period + ' · ' + coverage));
                    return;
                }
                result = [name, start, value, coverage].join(' · ');
            } else if (model.mode === 'surface') {
                result = model.hasSurface === false ? t('graphs.surface_insufficient') :
                    t('graphs.surface_interpolated') + ' · ' + t('graphs.rotate');
            } else { result = t('graphs.inspect'); }
            chartDetail.textContent = result;
        }
        function redrawAfterLayout() {
            // Gameface may lay out the 3D legend or wrapped filters one frame later.
            if (graph.mode === 'surface') { nextFrame(redraw); }
            else { redraw(); }
        }
        function redraw() {
            if (active !== 'graphs' || (!graph.model && !outcomesPie.model && !creditsPie.model) || graph.frame !== null) { return; }
            var schedule = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };
            graph.frame = schedule.call(window, function () {
                graph.frame = null;
                if (active !== 'graphs') { return; }
                var scale = api.scale();
                if (graph.model) {
                    var hits = charts.paint(canvas, graph.model, graph.view, graph.hit, scale,
                        {annotation:annotation, selection:graph.pinned, moving:graph.motionTimer !== null});
                    if (hits === null) { chartStatus('graphs.renderer_error'); }
                    else {
                        graph.hits = hits;
                        if (graph.model.hasSurface === false && !graph.hit && !graph.pinned) { detail(null); }
                    }
                }
                pies.forEach(function (pie) { paintPie(pie, scale); });
            });
        }
        function paintPie(pie, scale) {
            var model = pie.model;
            if (!model) { return; }
            if (charts.paint(pie.canvas, model, null, null, scale) === null) {
                pie.model = null;
                show(pie.stage, false);
                pie.detail.textContent += ' ' + t('graphs.renderer_error');
            } else if (!model.pieFrame && model.layoutRetries > 0) {
                // Gameface can report zero bounds for a newly shown canvas until the layout settles.
                model.layoutRetries -= 1;
                nextFrame(redraw);
            }
        }
        function highlight(hit) {
            if (graph.hit && hit && graph.hit.sample === hit.sample || graph.hit === hit) { return; }
            graph.hit = hit; detail(hit); redrawAfterLayout();
        }
        function stopSurfaceMotion() {
            cancelTimer(graph.motionTimer); graph.motionTimer = null;
        }
        function redrawMovingSurface() {
            stopSurfaceMotion();
            graph.motionTimer = window.setTimeout(function () {
                graph.motionTimer = null; redraw();
            }, SURFACE_IDLE_DELAY);
            redraw();
        }
        function pinPoint(hit) {
            if (hit && graph.pinned && hit.sample === graph.pinned.sample) { hit = null; }
            if (hit === graph.pinned) { return; }
            graph.pinned = hit; graph.hit = null; detail(null); redrawAfterLayout();
        }
        function pointAt(event) {
            var bounds = canvas.getBoundingClientRect(), scale = api.scale() || 1;
            var nearest = null, distance = 144, x = (event.clientX - bounds.left) / scale, y = (event.clientY - bounds.top) / scale;
            graph.hits.forEach(function (point) {
                var dx = point.x - x, dy = point.y - y, squared = dx * dx + dy * dy;
                if (squared < distance || (squared === distance && nearest && point.depth > nearest.depth)) {
                    distance = squared; nearest = point;
                }
            });
            return nearest;
        }
        function openGraphs(force) {
            if (active !== 'graphs') { return; }
            if (!graph.catalog || force) { renderGraphControls(); }
            if (!graphRevision && !(snapshot && snapshot.loading)) { graphStatus('graphs.empty'); return; }
            if (!graphRevision) { graphStatus('graphs.loading'); return; }
            if (graph.catalog && !force) { renderGraphControls(); queryGraph(); return; }
            graphStatus('graphs.loading');
            send('graph_catalog', null, function (reply) {
                if (!reply.catalog) { graphStatus('graphs.error', [], function () { openGraphs(true); }); return; }
                graph.catalog = reply.catalog; chooseInitial(graph.mode === 'surface' ? 3 : 0);
                renderGraphControls(); queryGraph();
            });
        }

        function statusText(item, key, error) {
            item.textContent = key ? t(key) : '';
            item.classList[error ? 'add' : 'remove']('is-error');
        }
        function pointScrollLimit() {
            return Math.max(0, pointViewport.scrollHeight - pointViewport.clientHeight);
        }
        function syncPointScrollbar() {
            if (active !== 'maintenance') { return; }
            var limit = pointScrollLimit();
            show(pointRail, limit > 0);
            if (!limit) { return; }
            var size = Math.max(12, 100 * pointViewport.clientHeight / pointViewport.scrollHeight);
            var progress = Math.max(0, Math.min(1, pointViewport.scrollTop / limit));
            pointThumb.style.height = size + '%';
            pointThumb.style.top = (100 - size) * progress + '%';
            pointRail.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
        }
        function scrollPoints(top) {
            pointViewport.scrollTop = Math.max(0, Math.min(pointScrollLimit(), top));
            syncPointScrollbar();
        }
        function pointScrollKey(event) {
            if (event.target !== this || !pointScrollLimit()) { return; }
            var key = event.key || ({38:'ArrowUp', 40:'ArrowDown', 33:'PageUp', 34:'PageDown', 36:'Home', 35:'End'})[event.keyCode];
            var step = 40 * (api.scale() || 1), page = pointViewport.clientHeight;
            var moves = {ArrowUp:-step, ArrowDown:step, PageUp:-page, PageDown:page};
            var top = key === 'Home' ? 0 : key === 'End' ? pointScrollLimit() : pointViewport.scrollTop + moves[key];
            if (isNaN(top)) { return; }
            event.preventDefault(); event.stopPropagation(); scrollPoints(top);
        }
        function stopPointDrag() {
            if (pointDrag === null) { return; }
            pointDrag = null;
            pointRail.classList.remove('is-dragging');
            document.removeEventListener('mousemove', movePointDrag);
            document.removeEventListener('mouseup', stopPointDrag);
            window.removeEventListener('blur', stopPointDrag);
        }
        function movePointDrag(event) {
            if (event.type === 'mousemove' && typeof event.buttons === 'number' && !(event.buttons & 1)) {
                stopPointDrag(); return;
            }
            var rail = pointRail.getBoundingClientRect(), thumb = pointThumb.getBoundingClientRect();
            event.preventDefault();
            scrollPoints((event.clientY - rail.top - pointDrag) / Math.max(1, rail.height - thumb.height) * pointScrollLimit());
        }
        function beginPointDrag(event) {
            if (event.button !== 0 || !pointScrollLimit() || pointDrag !== null) { return; }
            var thumb = pointThumb.getBoundingClientRect();
            pointDrag = pointThumb.contains(event.target) ? event.clientY - thumb.top : thumb.height / 2;
            pointRail.classList.add('is-dragging');
            document.addEventListener('mousemove', movePointDrag);
            document.addEventListener('mouseup', stopPointDrag);
            window.addEventListener('blur', stopPointDrag);
            movePointDrag(event);
        }
        function renderPoints(force) {
            if (active !== 'maintenance') { return; }
            var timeline = snapshot && snapshot.scopes.timeline;
            var rows = timeline && timeline.time_points ? timeline.time_points.slice().reverse() : [];
            var names = timeline && timeline.time_point_names || {};
            var disabled = !timeline || !!snapshot.loading || !!snapshot.load_error || !!snapshot.scopes.launch.loading || !!points.pending;
            var signature = JSON.stringify([rows, names, disabled, language, snapshot && snapshot.localization && snapshot.localization.date_settings]);
            if (!force && signature === points.signature) { return; }
            points.signature = signature;
            var list = byId('time-point-grid'), top = pointViewport.scrollTop;
            clear(list);
            if (!rows.length) { add(list, node('p', 'ss-workspace-status', t(timeline ? 'maintenance.no_points' : 'maintenance.points_unavailable'))); }
            rows.forEach(function (row) {
                var item = add(list, node('div', 'ss-time-point-row'));
                item.setAttribute('role', 'listitem');
                var details = add(item, node('div', 'ss-time-point-text'));
                var date = api.date(row[1], false), name = names[row[0]] || date;
                if (points.id === row[0] && points.action === 'rename') {
                    var editor = add(details, node('input', 'ss-workspace-input'));
                    editor.id = 'ss-point-editor'; editor.type = 'text'; editor.maxLength = 80; editor.value = points.text;
                    editor.setAttribute('aria-label', t('timeline.name'));
                    editor.oninput = function () { points.text = editor.value; save.disabled = !points.text.trim(); };
                    editor.onkeydown = function (event) {
                        if (!save.disabled && (event.key === 'Enter' || event.keyCode === 13) && !event.isComposing) {
                            event.preventDefault(); submitPoint();
                        }
                    };
                    var save = button(item, t('maintenance.save_name'), submitPoint);
                    save.disabled = disabled || !points.text.trim(); editor.disabled = disabled;
                    button(item, t('cancel'), stopPointEdit).disabled = !!points.pending;
                } else if (points.id === row[0] && points.action === 'delete') {
                    var message = t('maintenance.delete_prompt', [name]);
                    add(details, node('div', 'ss-time-point-prompt', message)).title = message;
                    button(item, t('maintenance.delete'), submitPoint, 'ss-gold').disabled = disabled;
                    button(item, t('cancel'), stopPointEdit).disabled = !!points.pending;
                } else {
                    var title = add(details, node('span', '', name)); title.title = name;
                    if (name !== date) { add(details, node('span', 'ss-time-point-date', date)); }
                    button(item, t('maintenance.rename'), function () {
                        beginPointEdit('rename', row[0], name); byId('point-editor').focus();
                    }).disabled = disabled;
                    button(item, t('maintenance.delete'), function () { beginPointEdit('delete', row[0], name); }).disabled = disabled;
                }
            });
            pointViewport.scrollTop = top;
            nextFrame(syncPointScrollbar);
            statusText(byId('point-status'), points.feedback, points.error);
        }
        function stopPointEdit() { beginPointEdit(null, null, ''); }
        function beginPointEdit(action, id, name) {
            points.action = action; points.id = id; points.text = name; points.feedback = null;
            renderPoints(true);
        }
        function trackPoint(id, action) {
            cancelTimer(points.timer);
            var pending = points.pending = {id:id, action:action}; points.feedback = null;
            points.timer = window.setTimeout(function () { if (points.pending === pending) { finishPoint(false); } }, 10000);
            api.updatePointControls();
            renderPoints(true);
        }
        function finishPoint(saved) {
            var action = points.pending.action, id = points.pending.id;
            cancelTimer(points.timer); points.timer = null; points.pending = null;
            points.error = !saved;
            points.feedback = saved ? 'maintenance.point_' + action + '_done' : 'maintenance.point_error';
            if (saved) {
                points.action = points.id = null;
            }
            api.finishCreation(id); api.updatePointControls();
            renderPoints(true);
        }
        function submitPoint() {
            if (points.pending || !points.action) { return; }
            var id = requestId();
            trackPoint(id, points.action);
            if (!api.invoke('time_point_edit', {account_key:account, request_id:id, id:points.id,
                    operation:points.action, name:points.text})) { finishPoint(false); }
        }

        function settingsChoices(section, key, value) {
            if (typeof value === 'boolean') { return [['false', t('maintenance.off')], ['true', t('maintenance.on')]]; }
            if (section === 'maps') { return pairs(['image', 'minimap'], 'maintenance.map.'); }
            if (section !== 'date_time') { return null; }
            var values = {order:['DMY', 'MDY', 'YMD'], separator:['.', '/', '-'], hour_format:['12h', '24h']}[key];
            return [['auto', t('language.auto')]].concat(values ? values.map(function (option) {
                return [option, key === 'order' ? t('maintenance.order.' + option) : option];
            }) : api.dateLocale().weekdays.map(function (day, index) { return [String(index), day]; }));
        }
        function configStatus() {
            statusText(byId('config-status'), settings.feedback || (settings.section === 'startup' ? 'maintenance.restart' : null), settings.error);
            byId('config-save').disabled = !settings.values || !Object.keys(settings.patch).length || !!requests.settings_save;
        }
        function editSetting(key, value) {
            var stored = settings.values[settings.section][key];
            if (settings.section === 'graph_palette' && stored === undefined) { stored = 'auto'; }
            if (String(stored) === String(value)) { delete settings.patch[key]; }
            else { settings.patch[key] = value; }
            settings.feedback = null; settings.error = false;
            configStatus();
        }
        function renderPaletteFields(fields, values) {
            var defaults = {};
            charts.paletteStops().forEach(function (stop) { defaults[stop.at] = stop.color; });
            charts.paletteStops(values).forEach(function (stop) {
                var key = String(stop.at), proposed = settings.patch[key] || values[key];
                var fallback = defaults[key] || '';
                var editor = input(fields, 'config-palette-' + key, t('maintenance.palette_stop', [api.number(stop.at)]),
                    proposed && proposed !== 'auto' ? proposed : '', function (text) {
                        var value = text.trim().toLowerCase();
                        var color = charts.paletteColor(value);
                        indicator.style.backgroundColor = color || fallback;
                        editSetting(key, color || value || 'auto');
                    });
                editor.placeholder = fallback; editor.maxLength = 7; editor.disabled = !!requests.settings_save;
                var caption = editor.parentNode.firstChild;
                caption.classList.add('ss-palette-caption');
                var indicator = swatch(caption, charts.paletteColor(proposed) || fallback);
                caption.insertBefore(indicator, caption.firstChild);
            });
        }
        function renderConfigFields() {
            var fields = byId('config-fields'); clear(fields);
            var section = settings.section, value = settings.values && settings.values[section] || {};
            if (section === 'graph_palette') { renderPaletteFields(fields, value); return; }
            var query = settings.filter.trim().toLocaleLowerCase();
            Object.keys(value).sort().forEach(function (key) {
                var name = t('maintenance.field.' + section + '.' + key);
                if (query && name.toLocaleLowerCase().indexOf(query) === -1 && key.indexOf(query) === -1) { return; }
                var current = Object.prototype.hasOwnProperty.call(settings.patch, key) ? settings.patch[key] : value[key];
                var id = 'config-' + key, options = settingsChoices(section, key, value[key]);
                if (options) {
                    var control = select(fields, id, name, options, String(current), function (option) {
                        editSetting(key, option); renderConfigFields(); byId('field-' + id).focus();
                    }, !!requests.settings_save);
                    control.trigger.title = section + '.' + key;
                } else {
                    if (typeof current === 'number') { current = String(current).replace('.', t('format.decimal')); }
                    var editor = input(fields, id, name, current, function (changed) { editSetting(key, changed); });
                    editor.title = section + '.' + key; editor.maxLength = 72; editor.disabled = !!requests.settings_save;
                }
            });
            if (query && !fields.firstChild) { add(fields, node('p', 'ss-workspace-status', t('maintenance.no_fields'))); }
        }
        function renderConfig() {
            if (active !== 'maintenance') { return; }
            var categories = byId('config-categories'), controls = byId('config-controls');
            api.closeMenus(); clear(categories); clear(controls);
            show(byId('config-display'), settings.section === 'window', 'flex');
            if (!settings.values) {
                if (settings.error) { button(controls, t('page.retry'), openSettings); }
                clear(byId('config-fields')); configStatus(); return;
            }
            SECTIONS.forEach(function (choice) {
                var current = settings.section === choice, id = 'config-category-' + choice;
                var control = button(categories, t('maintenance.section.' + choice), function () {
                    if (current) { return; }
                    settings.drafts[settings.section] = settings.patch;
                    settings.section = choice; settings.patch = settings.drafts[choice] || {};
                    settings.filter = ''; settings.feedback = null; settings.error = false;
                    renderConfig(); byId(id).focus();
                }, 'ss-config-category' + (current ? ' ss-gold' : ''));
                control.id = 'ss-' + id;
                control.setAttribute('aria-pressed', String(current));
                control.setAttribute('aria-controls', 'ss-config-fields');
                control.disabled = !!requests.settings_save;
            });
            if (settings.section === 'colors' || settings.section === 'radii') {
                input(controls, 'config-search', t('maintenance.search'), settings.filter, function (value) {
                    settings.filter = value; api.closeMenus(); renderConfigFields();
                });
            } else if (settings.section === 'graph_palette') {
                add(controls, node('p', 'ss-workspace-status ss-palette-hint', t('maintenance.palette_hint')));
            }
            renderConfigFields(); configStatus();
        }
        function openSettings() {
            if (!account || active !== 'maintenance' || requests.settings_save) { return; }
            settings.feedback = 'graphs.loading'; settings.error = false;
            configStatus();
            send('settings_read', null, function (reply) {
                settings.feedback = reply.settings ? null : 'maintenance.load_error'; settings.error = !reply.settings;
                if (reply.settings) { settings.values = reply.settings; }
                renderConfig();
            });
        }
        function saveSettings() {
            if (byId('config-save').disabled) { return; }
            var section = settings.section, previous = settings.values[section], patch = {};
            var valid = Object.keys(settings.patch).every(function (key) {
                var value = settings.patch[key];
                if (section === 'graph_palette' && value !== 'auto' && !charts.paletteColor(value)) { return false; }
                if (typeof previous[key] === 'boolean') { value = value === 'true'; }
                if (section === 'date_time' && key === 'first_weekday' && value !== 'auto') { value = Number(value); }
                if (typeof previous[key] === 'number' && section !== 'date_time') {
                    if (!/^[+-]?\d+(?:[.,]\d+)?$/.test(String(value).trim())) { return false; }
                    value = Number(String(value).trim().replace(',', '.'));
                }
                patch[key] = value;
                return true;
            });
            if (!valid) {
                settings.feedback = section === 'graph_palette' ? 'maintenance.palette_invalid' : 'maintenance.invalid';
                settings.error = true; configStatus(); return;
            }
            settings.feedback = 'maintenance.saving'; settings.error = false;
            send('settings_save', {section:section, patch:patch}, function (reply) {
                if (reply.settings) { settings.values = reply.settings; }
                if (reply.saved) { delete settings.drafts[section]; settings.patch = {}; }
                settings.feedback = reply.saved ? (section === 'startup' ? 'maintenance.saved_restart' : 'maintenance.saved') : 'maintenance.save_error';
                settings.error = !reply.saved; renderConfig();
            });
            renderConfig();
        }

        function switchTab(tab, focus) {
            if (tab === active) { return; }
            var before = active;
            api.beforeSwitch(before);
            if (before === 'maintenance') { stopPointDrag(); }
            if (before === 'graphs') {
                stopSurfaceMotion();
                stopTurn(); retire('graph_catalog'); retire('graph_query');
                if (account) { api.invoke('graph_cancel', {account_key:account}); }
                removeFilterProbes();
                clearGraphFields();
                Array.prototype.forEach.call(filters.children, function (field) { field.style.width = ''; });
            }
            active = tab;
            api.root.classList[tab === 'statistics' ? 'remove' : 'add']('ss-show-workspace');
            TABS.forEach(function (name) {
                var current = name === tab, control = byId('tab-' + name);
                show(byId(name), current, name === 'maintenance' ? 'block' : 'flex');
                control.setAttribute('aria-selected', String(current)); control.setAttribute('tabindex', current ? '0' : '-1');
                control.classList[current ? 'add' : 'remove']('is-active');
            });
            if (focus) { byId('tab-' + tab).focus(); }
            api.afterSwitch(tab);
            if (tab === 'graphs') { openGraphs(false); }
            if (tab === 'maintenance') { renderPoints(true); renderConfig(); if (!settings.values) { openSettings(); } }
        }
        function observe(value) {
            if (!value) { return; }
            var nextLanguage = value.localization && value.localization.language;
            var newAccount = value.account_key !== account;
            var catalogChanged = newAccount || nextLanguage !== language || value.graph_revision !== graphRevision;
            var localeChanged = language !== nextLanguage;
            var previous = snapshot;
            snapshot = value; account = value.account_key; language = nextLanguage; graphRevision = value.graph_revision;
            if (newAccount) {
                Object.keys(requests).forEach(retire);
                graph.selection = {}; graph.catalog = null; graph.from = graph.to = null;
                settings.values = null; settings.drafts = {}; settings.patch = {}; settings.feedback = null;
                cancelTimer(points.timer); points.timer = null; points.pending = null;
                pointViewport.scrollTop = 0;
                stopPointEdit();
            }
            if (catalogChanged) {
                graph.catalog = null; retire('graph_query');
                if (active === 'graphs') { openGraphs(true); }
            } else if (active === 'graphs' && graph.model && graph.model.mode === 'surface' &&
                    JSON.stringify(paletteOverrides(previous)) !== JSON.stringify(paletteOverrides(value))) {
                applySurfacePalette(graph.model); redraw();
            }
            var timeline = value.scopes.timeline, ack = timeline && timeline.time_point_result;
            if (points.pending && ack && ack.request_id === points.pending.id) { finishPoint(ack.saved === true); }
            renderPoints(false);
            if (active === 'maintenance') {
                if (newAccount) { openSettings(); }
                else if (localeChanged) { renderConfig(); }
            }
        }
        function startTurn(event) {
            if (!graph.model || graph.model.mode !== 'surface' || event.button !== 0) { return; }
            graph.drag = {x:event.clientX, y:event.clientY, moved:false};
            document.addEventListener('mousemove', turn);
            document.addEventListener('mouseup', stopTurn);
            window.addEventListener('blur', stopTurn);
        }
        function rotate(x, y) {
            graph.view.yaw = (graph.view.yaw + x) % (2 * Math.PI);
            graph.view.pitch = Math.max(-1.48, Math.min(1.48, graph.view.pitch + y));
            highlight(null); redrawMovingSurface();
        }
        function zoomSurface(event) {
            var vertical = event.deltaY;
            if (active !== 'graphs' || !graph.model || graph.model.mode !== 'surface' ||
                    event.cancelable === false || event.shiftKey ||
                    !isFinite(vertical) || Math.abs(vertical) <= Math.abs(event.deltaX || 0)) { return; }
            event.preventDefault(); event.stopPropagation();
            var steps = vertical > 0 ? 1 : -1;
            // WoT Gameface reports wheel-up with the opposite sign to the browser.
            if (!api.usesNativeWheel()) {
                steps = -steps;
                if (!event.deltaMode) { steps *= Math.min(2, Math.abs(vertical) / 100); }
            }
            var zoom = Math.max(0.55, Math.min(3, graph.view.zoom * Math.pow(SURFACE_WHEEL_ZOOM, steps)));
            if (zoom === graph.view.zoom) { return; }
            graph.view.zoom = zoom;
            highlight(null); redrawMovingSurface();
        }
        function turn(event) {
            if (!graph.drag) { return; }
            if (typeof event.buttons === 'number' && !(event.buttons & 1)) { stopTurn(); return; }
            var scale = api.scale() || 1;
            var dx = (event.clientX - graph.drag.x) / scale, dy = (event.clientY - graph.drag.y) / scale;
            if (!graph.drag.moved && dx * dx + dy * dy < 16) { return; }
            graph.drag.moved = true; canvas.classList.add('is-turning');
            rotate(dx * SURFACE_DRAG_SPEED, dy * SURFACE_DRAG_SPEED);
            graph.drag.x = event.clientX; graph.drag.y = event.clientY;
        }
        function stopTurn(event) {
            var drag = graph.drag;
            graph.drag = null; canvas.classList.remove('is-turning');
            document.removeEventListener('mousemove', turn);
            document.removeEventListener('mouseup', stopTurn);
            window.removeEventListener('blur', stopTurn);
            if (drag && !drag.moved && event && event.type === 'mouseup' && event.button === 0 &&
                    event.target === canvas && graph.model && graph.model.mode === 'surface') {
                pinPoint(pointAt(event));
            }
        }
        TABS.forEach(function (tab, index) {
            var control = byId('tab-' + tab);
            control.onclick = function () { switchTab(tab, false); };
            control.onkeydown = function (event) {
                var key = event.key || event.keyCode, target = null;
                if (key === 'ArrowRight' || key === 39) { target = (index + 1) % TABS.length; }
                if (key === 'ArrowLeft' || key === 37) { target = (index + TABS.length - 1) % TABS.length; }
                if (key === 'Home' || key === 36) { target = 0; }
                if (key === 'End' || key === 35) { target = TABS.length - 1; }
                if (target !== null) { event.preventDefault(); switchTab(TABS[target], true); }
            };
        });
        MODES.forEach(function (mode) {
            byId('graph-mode-' + mode).onclick = function () {
                graph.mode = mode;
                if (mode === 'surface' && graph.catalog) { chooseInitial(3); }
                renderGraphControls(); queryGraph();
            };
        });
        ['graphs', 'maintenance'].forEach(function (tab) {
            byId(tab).addEventListener('scroll', api.closeMenus);
        });
        byId('graphs').addEventListener('scroll', function () {
            if (pies.some(function (pie) { return pie.model && !pie.model.pieFrame; })) { redraw(); }
        });
        window.addEventListener('resize', scheduleFilterFit);
        window.addEventListener('resize', syncPointScrollbar);
        pointViewport.addEventListener('scroll', syncPointScrollbar);
        pointViewport.onkeydown = pointRail.onkeydown = pointScrollKey;
        pointRail.onmousedown = beginPointDrag;
        byId('config-save').onclick = saveSettings;
        byId('chart-reset').onclick = function () {
            stopSurfaceMotion(); graph.view = defaultSurfaceView(); highlight(null); redraw();
        };
        canvas.addEventListener('wheel', zoomSurface);
        canvas.onmousedown = startTurn;
        canvas.onmousemove = function (event) {
            if (!graph.drag && graph.model && !graph.pinned) { highlight(pointAt(event)); }
        };
        canvas.onmouseleave = function () { if (!graph.drag) { highlight(null); } };
        canvas.onkeydown = function (event) {
            if (!graph.model) { return; }
            var keys = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}, direction = keys[event.key];
            if (!direction) { return; }
            if (graph.model.mode === 'surface') { event.preventDefault(); rotate(direction[0] * 0.16, direction[1] * 0.16); }
            else if (graph.model.mode === 'line' && direction[0] && graph.hits.length) {
                event.preventDefault();
                var index = graph.hits.map(function (hit) { return hit.sample; }).indexOf(graph.hit && graph.hit.sample);
                index = index < 0 ? (direction[0] > 0 ? 0 : graph.hits.length - 1) : index + direction[0];
                highlight(graph.hits[Math.max(0, Math.min(graph.hits.length - 1, index))]);
            }
        };
        return {tab:function () { return active; }, observe:observe, receive:receive, redraw:redraw,
            changeGraphGroup:changeGraphGroup, changeGraphOrder:changeGraphOrder,
            trackPoint:trackPoint, failPoint:function () { if (points.pending) { finishPoint(false); } },
            pointBusy:function () { return !!points.pending; },
            reload:function () { if (active === 'graphs') { openGraphs(true); } if (active === 'maintenance') { openSettings(); } },
            escape:function () {
                if (active === 'graphs' && graph.pinned) { pinPoint(null); return true; }
                if (active === 'maintenance' && points.action && !points.pending) { stopPointEdit(); return true; }
                return false;
            },
            cleanup:function () {
                active = 'statistics'; stopTurn(); stopSurfaceMotion(); Object.keys(requests).forEach(retire);
                window.removeEventListener('resize', scheduleFilterFit);
                window.removeEventListener('resize', syncPointScrollbar);
                canvas.removeEventListener('wheel', zoomSurface);
                pointViewport.removeEventListener('scroll', syncPointScrollbar);
                pointViewport.onkeydown = pointRail.onkeydown = pointRail.onmousedown = null;
                stopPointDrag();
                removeFilterProbes();
                points.pending = null; cancelTimer(points.timer);
            }};
    }

    window.GRZSessionStatsWorkspace = {create:create};
}());

/* Preview only: synthetic snapshots calculated by the actual Python core. */
(function () {
    'use strict';
    var fixture = window.GRZ_DEMO_FIXTURES;
    var current = fixture.normal;
    var currentName = 'normal';
    var language = current.localization && current.localization.language || 'en';
    var selectedLanguage = current.localization && current.localization.selected || language;
    var historyRequests = Object.create(null);
    var pageSize = 10;
    var demo = window.GRZ_DEMO_WORKSPACE;
    var markers = demo ? copy(demo.points) : [], names = {}, pointResult = null, nextPoint = 0;
    var configuration = demo ? copy(demo.settings) : null;
    var windowSettings = {background_transparency:0, maximized:false, restored_width:700, restored_height:620};
    function copy(snapshot) { return JSON.parse(JSON.stringify(snapshot)); }
    function localized(name) {
        var variants = window.GRZ_DEMO_LOCALIZED;
        var snapshot = copy(variants && variants[language] && variants[language][name] || fixture[name]);
        if (snapshot.localization) { snapshot.localization.selected = selectedLanguage; }
        if (demo) {
            snapshot.generated_at = demo.at;
            snapshot.graph_revision = 'preview-graphs';
            snapshot.appearance = {window_settings:copy(windowSettings), graph_palette:copy(configuration.graph_palette || {})};
            var timeline = snapshot.scopes.timeline = copy(snapshot.scopes.manual);
            timeline.period_id = timeline.data_revision = 'preview-timeline';
            timeline.time_points = copy(markers);
            timeline.time_point_names = copy(names);
            timeline.time_point_result = pointResult;
        }
        Object.keys(historyRequests).forEach(function (key) { applyHistory(snapshot, historyRequests[key]); });
        return snapshot;
    }
    function requestScope(snapshot, args) {
        var scope = snapshot.scopes[args.scope];
        return scope && args.account_key === snapshot.account_key && args.period_id === scope.period_id ? scope : null;
    }
    function applyHistory(snapshot, args) {
        var scope = requestScope(snapshot, args);
        var vehicle = args.action === 'vehicle_battles';
        var group = vehicle ? 'vehicles' : 'maps';
        var id = args[vehicle ? 'vehicle_id' : 'map_id'];
        if (!scope) { return false; }
        var card = scope[group].find(function (item) { return String(item.id) === id; });
        if (!card) { return false; }
        var rows = scope.battles.filter(function (battle) {
            return vehicle ? String(battle.vehicle_id) === id || (battle.vehicle_id == null && battle.name === card.name) :
                String(battle.map_id) === id;
        });
        if (args.chronology === 'oldest' || args.chronology === 'last_asc') { rows.reverse(); }
        var pages = Math.max(1, Math.ceil(rows.length / pageSize));
        var page = Math.max(0, Math.min(pages - 1, Math.floor(Number(args.page) || 0)));
        card.battle_list = {page:page, pages:pages, total:rows.length, page_size:pageSize, chronology:args.chronology,
            items:rows.slice(page * pageSize, (page + 1) * pageSize).map(function (battle) {
                return {id:battle.id, name:battle.name, map:battle.map, started_at:battle.started_at,
                    outcome:battle.outcome, wn8:battle.stats.wn8_count === 1 ? battle.stats.wn8 : null};
            })};
        return true;
    }
    function graphValue(rows, query) {
        var outcomes = ['win', 'loss', 'draw'], counts = [0, 0, 0, 0], actual = [0, 0, 0, 0, 0], expected = actual.slice();
        var available = [], partial = 0;
        rows.forEach(function (row) {
            var outcome = outcomes.indexOf(row.outcome);
            counts[outcome < 0 ? 3 : outcome] += 1;
            if (outcome < 0) { return; }
            if (!row.complete) { partial += 1; }
            var key = query.metric, value = row[key];
            if (key === 'wn8' && row.actual) {
                row.actual.forEach(function (amount, index) { actual[index] += amount; expected[index] += row.reference[index]; });
            }
            if (key === 'battle_wn8') { value = row.wn8; }
            var money = /^(credits|bonds|gold)_(.+)$/.exec(key);
            if (money) {
                var currency = row.currencies[money[1]] || {};
                var field = money[2].replace('_received', '');
                value = Object.prototype.hasOwnProperty.call(currency, field) ? currency[field] : (currency.breakdown || {})[field];
            }
            if (typeof value === 'number') { available.push(value); }
        });
        var known = counts[0] + counts[1] + counts[2], total = rows.length, count = available.length, value = null;
        var quantities = {battles:[known,total], observed_battles:[total,total], missing_results:[counts[3],total],
            wins:[counts[0],known], losses:[counts[1],known], draws:[counts[2],known], partial_results:[partial,known]};
        if (query.metric === 'wn8' && count) {
            var r = actual.map(function (item, i) { return item / expected[i]; });
            var damage = Math.max(0, (r[0] - 0.22) / 0.78), frags = Math.max(0, Math.min(damage + 0.2, (r[1] - 0.12) / 0.88));
            var spots = Math.max(0, Math.min(damage + 0.1, (r[2] - 0.38) / 0.62));
            var defense = Math.max(0, Math.min(damage + 0.1, (r[3] - 0.10) / 0.90));
            var wins = Math.max(0, Math.min(1.8, (r[4] - 0.71) / 0.29));
            value = 980 * damage + 210 * damage * frags + 155 * frags * spots + 75 * defense * frags + 145 * wins;
        } else if (query.metric === 'win_rate') { count = known; value = known ? counts[0] * 100 / known : null; }
        else if (quantities[query.metric]) {
            count = quantities[query.metric][1]; value = count ? quantities[query.metric][0] : null;
        } else if (count) {
            if (query.statistic === 'min') { value = Math.min.apply(null, available); }
            else if (query.statistic === 'max') { value = Math.max.apply(null, available); }
            else if (query.statistic === 'avg' || !/^credits_(income|net)_base$/.test(query.metric) || count === known) {
                value = available.reduce(function (a, b) { return a + b; }, 0) / (query.statistic === 'avg' ? count : 1);
            }
        }
        return {value:value, count:count, outcomes:counts};
    }
    function graphCredits(rows) {
        var result = {income:0, costs:0, covered:0, unallocated:0, breakdown:{repair:null, ammo:null, consumables:null, directives:null}};
        var kinds = Object.keys(result.breakdown);
        rows.forEach(function (row) {
            var credits = (row.currencies || {}).credits || {};
            if (!Number.isFinite(credits.income) || !Number.isFinite(credits.costs) || credits.costs < 0) { return; }
            result.covered += 1;
            result.income += credits.income;
            result.costs += credits.costs;
            var parts = kinds.map(function (kind) {
                var part = (credits.breakdown || {})[kind];
                return Number.isFinite(part) && part >= 0 ? part : null;
            });
            var itemized = parts.reduce(function (a, b) { return a + (b || 0); }, 0);
            if (itemized > credits.costs) { result.unallocated += credits.costs; return; }
            result.unallocated += credits.costs - itemized;
            kinds.forEach(function (kind, index) {
                if (parts[index] !== null) { result.breakdown[kind] = (result.breakdown[kind] || 0) + parts[index]; }
            });
        });
        result.net = result.income - result.costs;
        return result.covered ? result : null;
    }
    function graphSeries(query) {
        var field = {vehicles:'vehicle_id', maps:'map_id', tiers:'vehicle_tier'}[query.dimension];
        var series = Object.create(null);
        query.ids.forEach(function (id) {
            var slots = Object.create(null), points = [], outcomes = [0, 0, 0, 0], included = [];
            demo.records.forEach(function (row) {
                if (field && String(row[field]) !== id) { return; }
                var slot = query.edges.findIndex(function (edge) { return edge > row.started_at; }) - 1;
                if (slot < 0) { return; }
                (slots[slot] || (slots[slot] = [])).push(row);
                included.push(row);
            });
            Object.keys(slots).forEach(function (slot) {
                var sample = graphValue(slots[slot], query);
                points.push([Number(slot), sample.value, sample.count, slots[slot].length]);
                sample.outcomes.forEach(function (value, index) { outcomes[index] += value; });
            });
            series[id] = {points:points, outcomes:outcomes};
            if (query.include_credits) { series[id].credits = graphCredits(included); }
            if (query.ids.length > 1) { series[id].sort_value = graphValue(included, query).value; }
        });
        return series;
    }
    function reply(args, data) {
        data.account_key = current.account_key; data.request_id = args.request_id; data.kind = args.action;
        window.GRZSessionStats.update({panel_update:data});
    }
    var panel = document.getElementById('grz-session-stats');
    window.GRZSessionStats.onAction = function (args) {
        if (demo && args.action === 'graph_catalog') { reply(args, {catalog:demo.catalog[language]}); }
        if (demo && args.action === 'graph_query') { reply(args, {series:graphSeries(JSON.parse(args.query))}); }
        if (demo && args.action === 'settings_read') { reply(args, {settings:copy(configuration)}); }
        if (demo && args.action === 'settings_save') {
            var edit = JSON.parse(args.query);
            Object.keys(edit.patch).forEach(function (key) {
                if (edit.section === 'graph_palette' && edit.patch[key] === 'auto') { delete configuration.graph_palette[key]; }
                else { configuration[edit.section][key] = edit.patch[key]; }
            });
            var date = configuration.date_time, locale = current.localization.date_settings;
            if (edit.section === 'date_time' && locale) {
                if (date.order !== 'auto') { locale.order = date.order; }
                if (date.separator !== 'auto') { locale.separator = date.separator; }
                if (date.first_weekday !== 'auto') { locale.first_weekday = date.first_weekday; }
                if (date.hour_format !== 'auto') { locale.hour12 = date.hour_format === '12h'; }
                window.GRZSessionStats.update(current);
            }
            if (edit.section === 'graph_palette') {
                var appearance = Object.assign({}, current.appearance, {graph_palette:copy(configuration.graph_palette)});
                current = Object.assign({}, current, {appearance:appearance});
                window.GRZSessionStats.update(current);
            }
            reply(args, {saved:true, settings:copy(configuration)});
        }
        if (demo && args.action === 'window_settings') {
            Object.keys(windowSettings).forEach(function (key) { if (key in args) { windowSettings[key] = args[key]; } });
            var result = {request_id:args.request_id, saved:true};
            current.appearance.window_settings = copy(windowSettings);
            window.GRZSessionStats.update({window_settings_update:{account_key:current.account_key,
                window_settings:copy(windowSettings), window_settings_result:result}});
        }
        if (demo && (args.action === 'time_point' || args.action === 'time_point_edit')) {
            var saved = true;
            if (args.action === 'time_point') {
                var now = Date.now() / 1000, timestamp = args.timestamp === undefined ? now : Number(args.timestamp);
                saved = isFinite(timestamp) && timestamp >= 0 && timestamp <= now;
                if (saved) {
                    var id = 'demo-created-' + (++nextPoint);
                    markers.push([id, timestamp]); names[id] = args.name;
                    markers.sort(function (a, b) { return a[1] - b[1] || a[0].localeCompare(b[0]); });
                }
            } else if (args.operation === 'rename') { names[args.id] = args.name; }
            else { markers = markers.filter(function (row) { return row[0] !== args.id; }); delete names[args.id]; }
            pointResult = {request_id:args.request_id, saved:saved};
            current = localized(currentName); window.GRZSessionStats.update(current);
        }
        if (demo && args.action === 'timeline_range') {
            var timeline = current.scopes.timeline;
            timeline.from_point = args.from_point; timeline.to_point = args.to_point;
            timeline.from_date = args.from_date; timeline.to_date = args.to_date;
            window.GRZSessionStats.update(current);
        }
        if (args.action === 'language') {
            var code = args.language === 'auto' ? 'en' : args.language;
            var catalog = window.GRZ_DEMO_LANGUAGES && window.GRZ_DEMO_LANGUAGES.languages[code];
            if (catalog) {
                language = code; selectedLanguage = args.language; current = localized(currentName);
                current.localization = current.localization || {};
                current.localization.language = code; current.localization.selected = selectedLanguage; current.localization.messages = catalog;
                window.GRZSessionStats.update(current);
            }
        }
        if (args.action === 'map_battles' || args.action === 'vehicle_battles') {
            var history = copy(current);
            if (applyHistory(history, args)) {
                historyRequests[JSON.stringify([args.scope, args.period_id, args.action, args.map_id || args.vehicle_id])] = args;
                current = history;
                window.GRZSessionStats.update(current);
            }
        }
        if (args.action === 'battle_select') {
            var selection = copy(current);
            var scope = requestScope(selection, args);
            if (scope && scope.battles.some(function (battle) { return String(battle.id) === args.id; })) {
                scope.battle_focus = {id:args.id, request_id:args.request_id};
                current = selection;
                window.GRZSessionStats.update(current);
            }
        }
        if (args.action === 'reset') { currentName = 'reset'; current = localized(currentName); }
        if (args.action === 'close') { panel.style.display = 'none'; }
        if (args.action === 'refresh' || args.action === 'reset') {
            window.GRZSessionStats.update(current);
        }
    };
    document.getElementById('demo-reopen').onclick = function () { panel.style.display = 'flex'; };
    document.getElementById('demo-restart').onclick = function () {
        historyRequests = Object.create(null);
        if (demo) { markers = copy(demo.points); names = {}; pointResult = null; configuration = copy(demo.settings); }
        currentName = 'normal'; current = localized(currentName);
        panel.style.display = 'flex';
        window.GRZSessionStats.update(current);
    };
    current = localized(currentName);
    window.GRZSessionStats.update(current);
}());

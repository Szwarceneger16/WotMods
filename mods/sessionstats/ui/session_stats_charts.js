/* Canvas 2D charts for Gameface and the browser preview. */
(function () {
    'use strict';

    var LINE_COLOR = '#e9b65a';
    var OUTCOMES = ['#85b478', '#cd826d', '#c2aa63'];
    var EXTREME_COLORS = {min:'#85c9ff', max:'#ffdf66', both:'#ffdf66'};
    var SURFACE = {floor:-0.72, top:1.04, width:1.60, length:1.32};
    var MOVING_FACE_BUDGET = 360;
    var MOVING_SUBDIVISIONS = 3;
    var TAU = Math.PI * 2;

    function path(ctx, points, stroke, width, fill) {
        if (!points.length) { return; }
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (var i = 1; i < points.length; i += 1) { ctx.lineTo(points[i].x, points[i].y); }
        if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
    }
    function dot(ctx, point, radius, color) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, TAU, false);
        ctx.fillStyle = color; ctx.fill();
    }
    function text(ctx, value, x, y, align, color, size) {
        ctx.font = (size || 11) + 'px Arial';
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color || '#babb9f';
        ctx.fillText(value, x, y);
    }
    function alpha(color, opacity) {
        return 'rgba(' + channels(color).concat([opacity]).join(',') + ')';
    }
    function domain(model) {
        if (model.metric === 'win_rate') { return {min:0, max:100, step:25}; }
        var low = 0, high = 0;
        model.series.forEach(function (series) {
            series.points.forEach(function (point) {
                if (point[1] !== null) { low = Math.min(low, point[1]); high = Math.max(high, point[1]); }
            });
        });
        if (low >= 0 && high < 1) { return {min:0, max:4, step:1}; }
        if (low > -1 && high < 1) { return {min:-1, max:1, step:0.5}; }
        var raw = (high - low) / 4;
        if (!isFinite(raw)) { return {min:low, max:high, step:Math.max(high / 4, -low / 4, 1)}; }
        var base = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
        var step = (raw / base <= 1 ? 1 : raw / base <= 2 ? 2 : raw / base <= 5 ? 5 : 10) * base;
        return {min:Math.floor(low / step) * step, max:Math.ceil(high / step) * step, step:step};
    }
    function sampleTime(edges, index) { return (edges[index] + edges[index + 1]) / 2; }
    function timeRatio(edges, time) { return (time - edges[0]) / (edges[edges.length - 1] - edges[0]); }
    function valueRatio(scale, value) {
        // Halving also handles sums whose finite positive and negative ends
        // would otherwise overflow when subtracted.
        return (value / 2 - scale.min / 2) / (scale.max / 2 - scale.min / 2);
    }
    function extrema(series) {
        var first = null, last = null;
        series.forEach(function (item) {
            item.points.forEach(function (point) {
                if (point[1] === null) { return; }
                if (!first || point[1] < first[1]) { first = point; }
                if (!last || point[1] > last[1]) { last = point; }
            });
        });
        return {min:first, max:last};
    }
    function tickSlots(edges, capacity) {
        var total = edges.length - 1, count = Math.min(total, Math.max(2, capacity));
        var ticks = [];
        for (var i = 0; i < count; i += 1) {
            ticks.push(count === 1 ? 0 : Math.round(i * (total - 1) / (count - 1)));
        }
        return ticks;
    }
    function drawLine(ctx, width, height, model, scale) {
        var left = 58, right = width - 18, top = 18, bottom = height - 33;
        var edges = model.edges, hits = [];
        function x(slot) { return left + timeRatio(edges, sampleTime(edges, slot)) * (right - left); }
        function y(value) { return bottom - valueRatio(scale, value) * (bottom - top); }
        for (var tick = scale.min, i = 0; tick <= scale.max + scale.step * 0.001 && i < 10; tick += scale.step, i += 1) {
            var gridY = y(tick);
            path(ctx, [{x:left,y:gridY},{x:right,y:gridY}], Math.abs(tick) < scale.step * 0.01 ? '#5b6147' : '#303928', 1);
            text(ctx, model.axisValue(tick), left - 8, gridY, 'right');
        }
        tickSlots(edges, Math.floor((right - left) / 84)).forEach(function (slot) {
            var gridX = x(slot), labelX = Math.max(left, Math.min(right - 25, gridX));
            path(ctx, [{x:gridX,y:top},{x:gridX,y:bottom}], '#2b3527', 1);
            text(ctx, model.axisDate(edges[slot]), labelX, bottom + 16, 'center');
        });
        model.series.forEach(function (series) {
            var segment = [], previous = -2;
            function flush() {
                if (segment.length > 1) {
                    var end = segment[segment.length - 1], start = segment[0];
                    var area = segment.concat([{x:end.x,y:y(0)},{x:start.x,y:y(0)}]);
                    path(ctx, area, null, 0, alpha(series.color, 0.13));
                    path(ctx, segment, series.color, 2);
                }
                segment.forEach(function (point) { dot(ctx, point, series.points.length > 130 ? 1.5 : 3.2, series.color); });
                segment = [];
            }
            series.points.forEach(function (point) {
                if (point[1] === null || previous + 1 !== point[0]) { flush(); }
                previous = point[0];
                if (point[1] === null) { return; }
                var placed = {x:x(point[0]), y:y(point[1]), sample:point, series:series};
                hits.push(placed); segment.push(placed);
            });
            flush();
        });
        return hits;
    }
    function projectSurface(width, height, view) {
        var cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
        var middle = (SURFACE.floor + SURFACE.top) / 2, halfRise = (SURFACE.top - SURFACE.floor) / 2;
        var baseRadius = Math.sqrt(SURFACE.width * SURFACE.width + SURFACE.length * SURFACE.length);
        var radius = Math.sqrt(baseRadius * baseRadius + halfRise * halfRise);
        // Fit the centered volume at every angle with the same orthographic scale.
        var scale = view.zoom * Math.min(Math.max(1, width - 72) / (2 * baseRadius), Math.max(1, height - 58) / (2 * radius));
        var centerX = width / 2, centerY = height / 2 - 7;
        return function (x, y, z) {
            var vertical = y - middle, depth = z * cy - x * sy;
            return {x:centerX + (x * cy + z * sy) * scale,
                y:centerY + (depth * sp - vertical * cp) * scale, depth:vertical * sp + depth * cp};
        };
    }
    function cubicCurve(samples, lower, upper) {
        if (!samples.length) { return function () { return null; }; }
        var first = samples[0], last = samples[samples.length - 1];
        if (lower === undefined) { lower = first[0]; upper = last[0]; }
        var secants = [], slopes = [], distances = [];
        for (var i = 1; i < samples.length; i += 1) {
            var before = samples[i - 1], after = samples[i], span = after[0] - before[0];
            distances.push(span); secants.push((after[1] - before[1]) / span);
        }
        slopes.push(secants[0] || 0);
        for (var j = 1; j < secants.length; j += 1) {
            var left = secants[j - 1], right = secants[j];
            var wLeft = 2 * distances[j] + distances[j - 1], wRight = distances[j] + 2 * distances[j - 1];
            // A horizontal tangent at a local extremum keeps the original
            // peak or trough and prevents an invented overshoot.
            slopes.push(left * right > 0 ? (wLeft + wRight) / (wLeft / left + wRight / right) : 0);
        }
        slopes.push(secants[secants.length - 1] || 0);
        function extend(sample, slope, time, limit) {
            var distance = time - sample[0];
            var tapered = distance * slope * (1 - 0.5 * distance / (limit - sample[0]));
            return Math.max(0, Math.min(1, sample[1] + tapered));
        }
        return function (time) {
            if (time < lower || time > upper) { return null; }
            if (samples.length === 1) { return first[1]; }
            if (time < first[0]) { return extend(first, slopes[0], time, lower); }
            if (time > last[0]) { return extend(last, slopes[slopes.length - 1], time, upper); }
            var lo = 0, hi = samples.length - 1;
            while (hi - lo > 1) {
                var middle = (lo + hi) >> 1;
                if (samples[middle][0] <= time) { lo = middle; } else { hi = middle; }
            }
            var start = samples[lo][1], end = samples[hi][1], width = distances[lo];
            var u = (time - samples[lo][0]) / width, u2 = u * u, u3 = u2 * u;
            var value = (2 * u3 - 3 * u2 + 1) * start + (u3 - 2 * u2 + u) * width * slopes[lo] +
                (-2 * u3 + 3 * u2) * end + (u3 - u2) * width * slopes[hi];
            return Math.max(Math.min(start, end), Math.min(Math.max(start, end), value));
        };
    }
    function channels(color) {
        var rgb = parseInt(color.slice(1), 16);
        return [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255];
    }
    function paletteColor(value) {
        if (typeof value !== 'string' || (value.length !== 4 && value.length !== 7) || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) { return null; }
        value = value.toLowerCase();
        return value.length === 4 ? value.replace(/[\da-f]/g, function (channel) { return channel + channel; }) : value;
    }
    function paletteStops(overrides) {
        var colors = Object.create(null);
        window.GRZSessionStatsWN8.palette().forEach(function (stop) { colors[stop.at] = stop.color; });
        Object.keys(overrides || {}).forEach(function (key) {
            var color = paletteColor(overrides[key]), at = Number(key);
            if (color && String(at) === key && at >= 0 && at <= 99999 && Math.floor(at) === at) { colors[key] = color; }
        });
        return Object.keys(colors).sort(function (a, b) { return Number(a) - Number(b); }).map(function (key) {
            return {at:Number(key), color:colors[key]};
        });
    }
    function surfacePalette(metric, min, max, overrides) {
        var stops = paletteStops(overrides), last = stops[stops.length - 1];
        var isWN8 = metric === 'wn8' || metric === 'battle_wn8';
        var range = {min:min, max:max};
        function threshold(colorValue) {
            var index = 0;
            while (index + 1 < stops.length && stops[index + 1].at <= colorValue) { index += 1; }
            return index;
        }
        function blend(rating) {
            var index = threshold(rating), first = stops[index], next = stops[index + 1];
            if (!next || first.at === rating) { return first.color; }
            var weight = (rating - first.at) / (next.at - first.at);
            var target = channels(next.color);
            return '#' + channels(first.color).map(function (channel, i) {
                return ('0' + Math.round(channel + (target[i] - channel) * weight).toString(16)).slice(-2);
            }).join('');
        }
        return {isWN8:isWN8, stops:stops, color:function (value) {
            if (isWN8) { return stops[threshold(Math.round(value))].color; }
            var amount = min === max ? 0.5 : Math.max(0, Math.min(1, valueRatio(range, value)));
            return blend(amount * last.at);
        }};
    }
    function shaded(color, light) {
        return 'rgb(' + channels(color).map(function (channel) { return Math.round(channel * light); }).join(',') + ')';
    }
    function surfaceDepth(time) { return (time * 2 - 1) * SURFACE.length; }
    function refineTimes(times, curves, maximum) {
        maximum = maximum || 600;
        for (var pass = 0; pass < 3 && times.length < maximum; pass += 1) {
            var candidates = [];
            for (var index = 1; index < times.length; index += 1) {
                var start = times[index - 1], end = times[index], span = end - start;
                if (span < 1e-8) { continue; }
                var error = 0;
                curves.forEach(function (curve) {
                    var left = curve(start), right = curve(end);
                    if (left === null || right === null) { return; }
                    // Quarter points detect curvature even when a symmetric
                    // transition crosses the straight chord at its midpoint.
                    [0.25, 0.75].forEach(function (part) {
                        var value = curve(start + span * part);
                        error = Math.max(error, Math.abs(value - (left + (right - left) * part)));
                    });
                });
                if (error > 0.0035) { candidates.push({time:start + span / 2, error:error}); }
            }
            if (!candidates.length) { break; }
            candidates.sort(function (a, b) { return b.error - a.error; });
            times = times.concat(candidates.slice(0, maximum - times.length).map(function (item) { return item.time; }));
            times.sort(function (a, b) { return a - b; });
        }
        return times;
    }
    function orderedTimes(times) {
        times.sort(function (a, b) { return a - b; });
        return times.filter(function (time, index) { return !index || time - times[index - 1] > 1e-8; });
    }
    function movingTimes(times, anchors, curves, limit) {
        if (times.length <= limit) { return refineTimes(times, curves, limit); }
        // Keep each series' limits and the extrema, then sample the rest at even intervals.
        var reduced = orderedTimes(anchors);
        var remaining = limit - reduced.length;
        for (var index = 0; index < remaining; index += 1) {
            reduced.push(times[Math.floor((index + 0.5) * times.length / remaining)]);
        }
        return refineTimes(orderedTimes(reduced), curves, limit);
    }
    function surfaceMesh(model, scale, moving) {
        var edges = model.edges, count = model.series.length, columns = [], sampleTimes = [], anchors = [];
        var floor = SURFACE.floor, rise = SURFACE.top - floor, width = SURFACE.width;
        var mesh = {vertices:[], faces:[], samples:[], columns:columns};
        var extremes = model.extrema;
        var palette = model.surfacePalette;
        function vertex(x, value, time) {
            var point = {x:x, y:floor + rise * value, z:surfaceDepth(time), value:value, index:mesh.vertices.length};
            mesh.vertices.push(point); return point;
        }
        function patch(a, b, c, d) {
            if (!a || !b || !c || !d) { return; }
            var dx = (b.y - a.y + c.y - d.y) / (2 * (b.x - a.x));
            var dz = (d.y - a.y + c.y - b.y) / (2 * (d.z - a.z));
            var light = 0.83 + 0.17 * Math.max(0, (0.85 + 0.36 * dx - 0.38 * dz) / Math.sqrt(1 + dx * dx + dz * dz));
            var height = (a.value + b.value + c.value + d.value) / 4;
            var value = scale.min * (1 - height) + scale.max * height;
            mesh.faces.push({corners:[a.index, b.index, c.index, d.index], ink:shaded(palette.color(value), light)});
        }
        var curves = model.series.map(function (series, index) {
            var column = count === 1 ? 0 : (-0.88 + index * 1.76 / (count - 1)) * width;
            columns.push(column);
            var available = series.points.filter(function (sample) { return sample[1] !== null; });
            var points = available.map(function (sample) {
                var time = timeRatio(edges, sampleTime(edges, sample[0])), value = valueRatio(scale, sample[1]);
                var emphasis = sample === extremes.min ? (sample === extremes.max ? 'both' : 'min') : sample === extremes.max ? 'max' : null;
                mesh.samples.push({point:vertex(column, value, time), sample:sample, series:series,
                    color:emphasis ? EXTREME_COLORS[emphasis] : palette.color(sample[1]), emphasis:emphasis});
                sampleTimes.push(time);
                if (moving && emphasis) { anchors.push(time); }
                return [time, value];
            });
            if (!points.length) { return cubicCurve(points); }
            // Extend only from the sample center to its own bucket edge. The
            // visible surface never crosses the selected range on either end.
            var lower = timeRatio(edges, edges[available[0][0]]);
            var upper = timeRatio(edges, edges[available[available.length - 1][0] + 1]);
            sampleTimes.push(lower, upper);
            if (moving) { anchors.push(lower, upper); }
            return cubicCurve(points, lower, upper);
        });
        if (!sampleTimes.length) { return mesh; }
        var times = orderedTimes(sampleTimes), subdivisions;
        if (moving) {
            var limit = Math.min(61, 1 + Math.floor(MOVING_FACE_BUDGET / (MOVING_SUBDIVISIONS * Math.max(1, count - 1))));
            times = movingTimes(times, anchors, curves, limit);
            subdivisions = MOVING_SUBDIVISIONS;
        } else {
            var start = times[0], span = times[times.length - 1] - start;
            for (var i = 0; i <= 60; i += 1) { times.push(start + span * i / 60); }
            times = refineTimes(orderedTimes(times), curves);
            subdivisions = Math.max(1, Math.min(16, Math.floor(3000 / Math.max(1, (times.length - 1) * (count - 1)))));
        }
        var previous = null, previousValues = null, previousTime = null;
        times.forEach(function (time) {
            var values = curves.map(function (evaluate) { return evaluate(time); });
            var row = [], run = [];
            function fillRun() {
                if (run.length > 1) {
                    var evaluate = cubicCurve(run), begin = run[0][0], end = run[run.length - 1][0];
                    for (var step = begin * subdivisions; step <= end * subdivisions; step += 1) {
                        var section = step / subdivisions;
                        var x = columns[0] + section * (columns[count - 1] - columns[0]) / (count - 1);
                        row[step] = vertex(x, evaluate(section), time);
                    }
                }
                run = [];
            }
            values.forEach(function (value, column) { if (value === null) { fillRun(); } else { run.push([column, value]); } });
            fillRun();
            if (previous) {
                row.forEach(function (value, step) {
                    patch(previous[step - 1], previous[step], value, row[step - 1]);
                });
                values.forEach(function (value, column) {
                    if (value === null || previousValues[column] === null) { return; }
                    function adjacent(index) {
                        return index >= 0 && index < count && values[index] !== null && previousValues[index] !== null;
                    }
                    // A standalone series is a narrow ribbon of its own value.
                    // The unmeasured space toward other categories stays open.
                    if (!adjacent(column - 1) && !adjacent(column + 1)) {
                        var halfWidth = count === 1 ? 0.35 : 0.12, x = columns[column];
                        patch(vertex(x - halfWidth, previousValues[column], previousTime),
                              vertex(x + halfWidth, previousValues[column], previousTime),
                              vertex(x + halfWidth, value, time), vertex(x - halfWidth, value, time));
                    }
                });
            }
            previous = row; previousValues = values; previousTime = time;
        });
        return mesh;
    }
    function paintHeightScale(ctx, width, height, model) {
        var left = width - 80, barHeight = Math.min(168, height - 52), top = (height - barHeight) / 2;
        var low = model.extrema.min[1], high = model.extrema.max[1];
        var palette = model.surfacePalette, stops = palette.stops;
        ctx.strokeStyle = '#777761'; ctx.lineWidth = 1;
        ctx.strokeRect(left - 0.5, top - 0.5, 11, barHeight + 1);
        if (palette.isWN8) {
            var band = barHeight / stops.length, stride = Math.max(1, Math.ceil(12 / band));
            stops.forEach(function (stop, index) {
                var bandTop = top + barHeight - (index + 1) * band;
                ctx.fillStyle = stop.color;
                ctx.fillRect(left, Math.round(bandTop), 10, Math.round(bandTop + band) - Math.round(bandTop));
                var last = index === stops.length - 1;
                if (last || (index % stride === 0 && stops.length - index > stride)) {
                    text(ctx, model.axisValue(stop.at) + (last ? '+' : ''), left + 16, bandTop + band / 2, 'left');
                }
            });
            return;
        }
        var gradient = ctx.createLinearGradient(0, top + barHeight, 0, top);
        var maximumStop = stops[stops.length - 1].at;
        stops.forEach(function (stop) {
            gradient.addColorStop(stop.at / maximumStop, low === high ? palette.color(low) : stop.color);
        });
        ctx.fillStyle = gradient; ctx.fillRect(left, top, 10, barHeight);
        (low === high ? [0.5] : [0, 0.5, 1]).forEach(function (part) {
            var y = top + barHeight * (1 - part), value = low * (1 - part) + high * part;
            path(ctx, [{x:left + 10,y:y},{x:left + 13,y:y}], '#aaa990', 1);
            text(ctx, model.axisValue(value), left + 16, y, 'left');
        });
    }
    function paintMeasurement(ctx, point, dense) {
        if (point.emphasis) {
            dot(ctx, point, 6, '#10150e');
            dot(ctx, point, 4.4, point.color);
            dot(ctx, point, 1.6, '#11180f');
        } else {
            dot(ctx, point, dense ? 2.8 : 4.2, '#141a11');
            dot(ctx, point, dense ? 1.8 : 3.1, '#f4eccd');
            if (!dense) { dot(ctx, point, 1.75, point.color); }
        }
    }
    function drawSurface(ctx, width, height, model, mesh, view, moving) {
        var edges = model.edges;
        var floor = SURFACE.floor, top = SURFACE.top, extent = SURFACE.width, length = SURFACE.length;
        var plotWidth = Math.max(1, width - 92);
        var project = projectSurface(plotWidth, height, view);
        var axes = [project(-extent, floor, -length), project(extent, floor, -length),
            project(extent, floor, length), project(-extent, floor, length)];
        path(ctx, axes, '#4c5844', 1, '#1b2218');
        var slots = tickSlots(edges, 5), marks = [];
        slots.forEach(function (slot) {
            var z = surfaceDepth(timeRatio(edges, sampleTime(edges, slot)));
            var mark = project(-extent, floor, z);
            path(ctx, [mark, project(extent, floor, z)], '#343e30', 1);
            marks.push(mark);
        });
        var origin = axes[0], upper = project(-extent, top, -length);
        path(ctx, [origin, axes[3], axes[2]], '#788265', 1);
        path(ctx, [origin, upper], '#8f9274', 1);
        mesh.columns.forEach(function (column) {
            path(ctx, [project(column, floor, -length), project(column, floor, length)], '#343e30', 1);
        });
        var projected = mesh.vertices.map(function (point) {
            var screen = project(point.x, point.y, point.z);
            screen.outside = (screen.x < 0 ? 1 : screen.x >= plotWidth ? 2 : 0) |
                (screen.y < 0 ? 4 : screen.y >= height ? 8 : 0);
            return screen;
        });
        var hits = mesh.samples.map(function (entry) {
            var point = projected[entry.point.index];
            point.series = entry.series; point.sample = entry.sample; point.color = entry.color; point.emphasis = entry.emphasis;
            return point;
        });
        var painted = [];
        mesh.faces.forEach(function (face) {
            var points = face.corners.map(function (index) { return projected[index]; });
            if (points[0].outside & points[1].outside & points[2].outside & points[3].outside) { return; }
            painted.push({points:points, ink:face.ink, depth:(points[0].depth + points[1].depth + points[2].depth + points[3].depth) / 4});
        });
        var dense = hits.length > 200, markerCells = Object.create(null);
        var visible = hits.filter(function (point) { return !point.outside; });
        var cellSize = moving ? 16 : 7;
        visible.forEach(function (point) {
            if (point.emphasis) { return; }
            if (!dense) { painted.push({marker:point, depth:point.depth + 0.03}); return; }
            var cell = Math.round(point.x / cellSize) + ':' + Math.round(point.y / cellSize);
            if (!markerCells[cell] || point.depth > markerCells[cell].depth) { markerCells[cell] = point; }
        });
        Object.keys(markerCells).forEach(function (key) {
            var point = markerCells[key]; painted.push({marker:point, depth:point.depth + 0.03});
        });
        painted.sort(function (a, b) { return a.depth - b.depth; });
        painted.forEach(function (layer) {
            if (layer.marker) {
                if (moving) { dot(ctx, layer.marker, dense ? 2 : 2.8, '#f4eccd'); }
                else { paintMeasurement(ctx, layer.marker, dense); }
            } else { path(ctx, layer.points, moving ? null : layer.ink, 0.75, layer.ink); }
        });
        visible.forEach(function (point) { if (point.emphasis) { paintMeasurement(ctx, point, false); } });
        model.hasSurface = mesh.faces.length > 0;
        var lastMark = null;
        mesh.columns.forEach(function (column, index) {
            var point = project(column, floor, length * 1.08);
            if (!lastMark || Math.abs(point.x - lastMark.x) > 12 || Math.abs(point.y - lastMark.y) > 14) {
                text(ctx, String(index + 1), point.x, point.y + 11, 'center', '#e4c482'); lastMark = point;
            }
        });
        text(ctx, 'Y', upper.x, upper.y - 9, 'center', '#d2b776');
        text(ctx, 'X', axes[2].x + 9, axes[2].y + 17, 'center', '#d2b776');
        text(ctx, 'Z', axes[3].x - 8, axes[3].y + 27, 'center', '#d2b776');
        marks.forEach(function (mark, index) {
            if (index && index !== marks.length - 1 && index !== Math.floor(marks.length / 2)) { return; }
            text(ctx, model.axisDate(edges[slots[index]]), mark.x - 5, mark.y + 17, 'right');
        });
        // The palette stays readable when zoomed geometry extends past the plot.
        ctx.clearRect(plotWidth, 0, width - plotWidth, height);
        paintHeightScale(ctx, width, height, model);
        return visible;
    }
    function drawOutcomes(ctx, width, height, values, rate, caption) {
        var known = values[0] + values[1] + values[2];
        if (!known) { return; }
        var centerX = width / 2, centerY = height / 2;
        var radius = Math.max(18, Math.min(width, height) * 0.33), angle = -Math.PI / 2;
        values.slice(0, 3).forEach(function (value, index) {
            if (!value) { return; }
            var end = angle + value / known * TAU;
            ctx.beginPath(); ctx.arc(centerX, centerY, radius, angle, end, false);
            ctx.strokeStyle = OUTCOMES[index]; ctx.lineWidth = Math.max(14, radius * 0.27); ctx.stroke();
            angle = end;
        });
        text(ctx, rate(values[0] / known * 100), centerX, centerY - 6, 'center', '#f4e3ba', 28);
        text(ctx, caption, centerX, centerY + 19, 'center');
    }

    function clear(canvas) {
        try {
            var ctx = canvas.getContext('2d');
            if (ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
        } catch (error) { /* The chart can still expose its legend and status. */ }
    }
    function beginPaint(canvas, width, height, ratio) {
        var pixels = Math.round(width * ratio), lines = Math.round(height * ratio);
        if (canvas.width !== pixels) { canvas.width = pixels; }
        if (canvas.height !== lines) { canvas.height = lines; }
        var ctx = canvas.getContext('2d');
        if (!ctx) { return null; }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, height);
        return ctx;
    }
    function paintSurface(canvas, width, height, ratio, model, view, moving) {
        var cacheKey = moving ? 'movingMesh' : 'mesh';
        var mesh = model[cacheKey] || (model[cacheKey] = surfaceMesh(model, domain(model), moving));
        var frame = model.surfaceFrame;
        if (frame && frame.canvas === canvas && frame.mesh === mesh && frame.width === width &&
                frame.height === height && frame.ratio === ratio && frame.yaw === view.yaw &&
                frame.pitch === view.pitch && frame.zoom === view.zoom) {
            return frame.hits;
        }
        var ctx = beginPaint(canvas, width, height, ratio);
        if (!ctx) { return null; }
        var hits = drawSurface(ctx, width, height, model, mesh, view, moving);
        model.surfaceFrame = {canvas:canvas, mesh:mesh, width:width, height:height, ratio:ratio,
            yaw:view.yaw, pitch:view.pitch, zoom:view.zoom, hits:hits};
        return hits;
    }
    function paintSurfaceAnnotation(canvas, width, height, ratio, hits, active, selection) {
        var target = selection || active, point = null;
        if (target) {
            for (var i = 0; i < hits.length; i += 1) {
                if (hits[i].sample === target.sample) { point = hits[i]; break; }
            }
        }
        if (!point) {
            if (canvas.style.display !== 'none') { canvas.style.display = 'none'; }
            return;
        }
        if (canvas.style.display !== 'block') { canvas.style.display = 'block'; }
        var ctx = beginPaint(canvas, width, height, ratio);
        if (!ctx) { return; }
        if (selection) {
            var leader = [point, {x:width / 2, y:height}];
            path(ctx, leader, '#17190f', 3.2);
            path(ctx, leader, '#f4d28d', 1.25);
        }
        dot(ctx, point, 5.2, '#fff0c8'); dot(ctx, point, 3.1, point.color);
    }
    function paint(canvas, model, view, active, nativeScale, surface) {
        var bounds = canvas.getBoundingClientRect();
        if (bounds.width < 120 || bounds.height < 80) { return []; }
        var logicalScale = nativeScale || 1, width = bounds.width / logicalScale, height = bounds.height / logicalScale;
        var ratio = Math.min(2, (window.devicePixelRatio || 1)) * logicalScale;
        try {
            if (model.mode === 'surface') {
                var hits = paintSurface(canvas, width, height, ratio, model, view, surface && surface.moving);
                if (hits && surface && surface.annotation) {
                    paintSurfaceAnnotation(surface.annotation, width, height, ratio, hits, active, surface.selection);
                }
                return hits;
            }
            var pie = model.mode === 'outcomes', outcomeFrame = model.outcomeFrame;
            if (pie && outcomeFrame && outcomeFrame.width === width && outcomeFrame.height === height &&
                    outcomeFrame.ratio === ratio) { return []; }
            var ctx = beginPaint(canvas, width, height, ratio);
            if (!ctx) { return null; }
            if (pie) {
                drawOutcomes(ctx, width, height, model.outcomes, model.format, model.title);
                model.outcomeFrame = {width:width, height:height, ratio:ratio};
                return [];
            }
            var lineHits = drawLine(ctx, width, height, model, domain(model));
            lineHits.forEach(function (hit) {
                if (active && hit.series.id === active.series.id && hit.sample[0] === active.sample[0]) {
                    dot(ctx, hit, 5.2, '#fff0c8'); dot(ctx, hit, 3.1, hit.color || hit.series.color);
                }
            });
            return lineHits;
        } catch (error) { return null; }
    }

    window.GRZSessionStatsCharts = {paint:paint, clear:clear, lineColor:LINE_COLOR, outcomes:OUTCOMES,
        extrema:extrema, extremeColors:EXTREME_COLORS, paletteColor:paletteColor, paletteStops:paletteStops,
        surfacePalette:surfacePalette};
}());

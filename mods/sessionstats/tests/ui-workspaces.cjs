/* Exercise the shipped workspace UI through the offline preview's actions. */
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const vm = require('node:vm');

module.exports = async ({browser, check}) => {
  const shippedConfig = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../grz.sessionstats.json'), 'utf8'));
  const catalogs = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/languages.json'), 'utf8')).languages;
  const source = fs.readFileSync(path.resolve(__dirname, '../ui/session_stats_charts.js'), 'utf8').replace(/\r\n/g, '\n');
  const firstCurveLine = source.indexOf('    function cubicCurve(');
  const nextFunction = source.indexOf('    function channels(', firstCurveLine);
  const {projectSurface, bounds} = vm.runInNewContext(source.match(/^    var SURFACE = .*;$/m)[0] + '\n' +
    source.slice(source.indexOf('    function projectSurface('), firstCurveLine) + '\n({projectSurface, bounds:SURFACE})');
  const middle = (bounds.floor + bounds.top) / 2;
  const projection = view => {
    const project = projectSurface(720, 440, view);
    const pivot = project(0, middle, 0);
    // Measure a unit along the camera's right axis to get the projection scale without foreshortening.
    const right = project(Math.cos(view.yaw), middle, Math.sin(view.yaw));
    return {pivot, scale:right.x - pivot.x};
  };
  const reference = projection({yaw:0, pitch:0, zoom:1});
  check('The 3D orbit keeps a fixed pivot and scale at the chosen zoom', [1, 1.65].every(zoom =>
    [[0.59, 0.42], [-1.4, -0.82], [2.4, 1.48], [5.1, -1.48]].every(([yaw, pitch]) => {
      const {pivot, scale} = projection({yaw, pitch, zoom});
      return pivot.x === reference.pivot.x && pivot.y === reference.pivot.y &&
        Math.abs(scale - reference.scale * zoom) < 1e-8;
    })));
  const curve = vm.runInNewContext(source.slice(firstCurveLine, nextFunction) + '\ncubicCurve([[0.2,0.3],[0.5,0.9],[0.8,0.3]],0.1,0.9)');
  check('The cubic curve rounds a peak and passes through each measured value exactly',
    curve(0.2) === 0.3 && curve(0.5) === 0.9 && curve(0.8) === 0.3 &&
    curve(0.49) > 0.898 && curve(0.51) > 0.898 && curve(0.49) < 0.9 && curve(0.51) < 0.9);
  check('Extrapolation follows the endpoint slope inside its edge allowance',
    curve(0.1) < 0.3 && curve(0.9) < 0.3 && curve(0.099) === null && curve(0.901) === null);
  const refinement = source.slice(source.indexOf('    function refineTimes('), source.indexOf('    function surfaceMesh('));
  check('The plot adds mesh rows where the curve bends and leaves straight spans alone', vm.runInNewContext(refinement +
    '\nrefineTimes([0.2,0.5,0.8],[curve]).length > 3 && refineTimes([0.2,0.5,0.8],[x => x]).length === 3', {curve}));
  const page = await browser.newPage({viewport:{width:840, height:830}});
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  try {
    await page.goto(pathToFileURL(path.resolve(__dirname, '../preview/PREVIEW.html')).href);
    check('WN8 and average WN8 follow the shared thresholds regardless of the visible values', await page.evaluate(() => {
      const {color, palette} = window.GRZSessionStatsWN8;
      const {surfacePalette} = window.GRZSessionStatsCharts;
      return ['wn8', 'battle_wn8'].every(metric => {
        const scale = surfacePalette(metric, 1700, 1800);
        const scores = palette().flatMap(({at}) => at ? [at - 0.51, at - 0.5, at] : [0]);
        return scale.isWN8 && scores.every(value => scale.color(value) === color(value));
      });
    }));
    check('The relative scale blends the WN8 palette across signed values and respects color overrides', await page.evaluate(() => {
      const {color} = window.GRZSessionStatsWN8;
      const {surfacePalette} = window.GRZSessionStatsCharts;
      const relative = surfacePalette('credits_net_received', -1000, 1900);
      const custom = {'1900':'#123', '2900':'#ace', '600':'rgba(0,0,0,0)', '0300':'#aaa'};
      const customRelative = surfacePalette('credits_net_received', -1000, 1900, custom);
      const customWN8 = surfacePalette('wn8', 0, 0, custom);
      return !relative.isWN8 &&
        relative.color(-1000) === '#000000' && relative.color(1900) === '#5a3175' &&
        relative.color(900) === color(1900) && relative.color(750) !== color(1600) && relative.color(750) !== color(1900) &&
        customRelative.color(900) === '#112233' && customRelative.color(1900) === '#aaccee' &&
        customWN8.color(2900) === '#aaccee' && customWN8.color(600) === color(600) &&
        customWN8.color(300) === color(300);
    }));
    check('The moving mesh stays bounded for 480 buckets and five series while retaining the measurements and their extrema', await page.evaluate(() => {
      const charts = window.GRZSessionStatsCharts;
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:absolute;left:-1200px;width:960px;height:500px';
      document.body.appendChild(canvas);
      try {
        const edges = Array.from({length:481}, (_, index) => index);
        const series = Array.from({length:5}, (_, group) => ({id:String(group),
          points:edges.slice(1).map((_, index) => [index, 1100 + 500 * Math.sin(index / 4 + group), 1, 1])}));
        const model = {mode:'surface', metric:'wn8', series, edges, axisDate:String, axisValue:String};
        model.extrema = charts.extrema(series);
        model.surfacePalette = charts.surfacePalette('wn8', model.extrema.min[1], model.extrema.max[1]);
        const hits = charts.paint(canvas, model, {yaw:-0.58, pitch:0.42, zoom:1}, null, 1, {moving:true});
        const {faces, vertices, samples} = model.movingMesh;
        const drawnTimes = new Set(faces.flatMap(face => face.corners.map(index => vertices[index].z)));
        return faces.length <= 360 && samples.length === 2400 && hits.length === samples.length &&
          samples.filter(sample => sample.emphasis).every(sample => drawnTimes.has(sample.point.z));
      } finally { canvas.remove(); }
    }));
    check('The main tabs use the existing Session Stats tab paint and height', await page.evaluate(() => {
      const current = getComputedStyle(document.getElementById('ss-tab-statistics'));
      const original = getComputedStyle(document.getElementById('ss-scope-launch'));
      return current.backgroundImage === original.backgroundImage && current.height === original.height;
    }));
    const id = name => page.locator('#ss-' + name);
    const category = name => id('config-category-' + name);
    const remWidth = locator => locator.evaluate(element =>
      element.getBoundingClientRect().width / parseFloat(getComputedStyle(document.documentElement).fontSize));
    const choose = async (field, value) => {
      await id('field-' + field).click();
      await id('options-' + field).locator('[data-value="' + value + '"]').click();
    };
    const sortTrigger = field => id('sort-' + field).locator('[role=combobox]');
    const chooseOrder = async (field, value) => {
      await sortTrigger(field).click();
      await id('options-' + field).locator('[data-value="' + value + '"]').click();
    };
    const visibleOrders = field => id('options-' + field).locator('[role=option]:visible').evaluateAll(
      options => options.map(option => option.getAttribute('data-value')));
    const ready = async () => {
      await page.locator('#ss-chart-canvas[aria-hidden="false"]').waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    };
    const piesPainted = () => page.waitForFunction(() => {
      return ['outcomes', 'credits'].every(id => {
        const canvas = document.getElementById('ss-' + id + '-canvas');
        const x = Math.floor(canvas.width / 2) + 2;
        const y = Math.round(canvas.height / 2 - Math.min(canvas.width, canvas.height) * 0.33);
        return canvas.width > 300 && canvas.getContext('2d').getImageData(x, y, 1, 1).data[3] > 0;
      });
    });
    const heightScaleTop = () => id('chart-canvas').evaluate(canvas => {
      const top = (canvas.height - Math.min(168, canvas.height - 52)) / 2;
      return Array.from(canvas.getContext('2d').getImageData(canvas.width - 75, Math.floor(top) + 4, 1, 1).data).slice(0, 3).join();
    });
    const sharedBackground = (opacity, panels) => page.evaluate(({opacity, panels}) => {
      const layer = getComputedStyle(document.getElementById('ss-window-background'));
      return layer.opacity === opacity && layer.backgroundImage !== 'none' && panels.every(selector => {
        const paint = getComputedStyle(document.querySelector(selector));
        return paint.backgroundColor === 'rgba(0, 0, 0, 0)' && paint.backgroundImage === 'none' && paint.opacity === '1';
      });
    }, {opacity, panels});
    await id('tab-maintenance').click();
    await category('window').waitFor();
    check('Configuration opens on Window and has immediate access to the shipped language and transparency options',
      await category('window').getAttribute('aria-pressed') === 'true' &&
      await id('config-display').locator('#ss-language [role=combobox]').isVisible() &&
      await id('config-display').locator('#ss-background-transparency').isVisible());
    const settingsPanels = ['.ss-point-card', '.ss-configuration'];
    check('Settings expose the shared camouflage through both sections', await sharedBackground('1', settingsPanels));
    await id('background-transparency').press('End');
    check('The transparency slider exposes the hangar behind Settings while preserving content opacity',
      await sharedBackground('0', settingsPanels));
    await id('tab-graphs').click(); await ready();
    check('Graphs use the same transparent background around the plot and controls',
      await sharedBackground('0', ['.ss-graph-toolbar', '.ss-chart-card', '#ss-chart-stage']));
    check('The 2D plotting area exposes the background between its data and axes', await id('chart-canvas').evaluate(canvas => {
      const patch = canvas.getContext('2d').getImageData(Math.floor(canvas.width / 4), 25, 30, 30).data;
      let clear = 0;
      for (let index = 3; index < patch.length; index += 4) { if (!patch[index]) { clear++; } }
      return clear >= 450;
    }));
    await id('tab-maintenance').click();
    await id('background-transparency').press('Home');
    await id('language').locator('[role=combobox]').click();
    await id('language').locator('[data-value=pl]').click();
    check('All workspace tabs use the selected language', (await page.getByRole('tab').allTextContents()).join('|') === 'Statystyki|Wykresy|Ustawienia');
    const creationWidth = await remWidth(id('time-point-controls'));
    const pointViewport = id('maintenance-points'), pointName = id('time-point-name'), pointDate = id('time-point-date');
    const pointCalendar = id('date-picker-point'), dateCaption = pointDate.locator('.ss-control-label');
    const pointHeight = await pointViewport.evaluate(viewport => viewport.clientHeight);
    check('The initial name matches the separately displayed date', await pointName.inputValue() === await dateCaption.textContent());
    await pointDate.click();
    await pointCalendar.locator('.ss-date-month-previous').click();
    await pointCalendar.locator('[data-day="15"]').click();
    await pointCalendar.locator('[data-date-part="hour"]').click();
    await pointCalendar.locator('[data-clock-value="10"]').click();
    await pointCalendar.locator('[data-clock-value="30"]').click();
    await id('custom-date-apply-point').click();
    check('Applying a date and time updates the automatic name', await pointName.inputValue() === await dateCaption.textContent() &&
      (await dateCaption.textContent()).includes('10:30'));
    await pointName.fill('Sesja testowa');
    await pointDate.click();
    await pointCalendar.locator('[data-day="16"]').click();
    await id('custom-date-apply-point').click();
    const selectedDate = await dateCaption.textContent();
    check('Changing the date preserves a custom name', await pointName.inputValue() === 'Sesja testowa' && selectedDate.startsWith('16.'));
    await pointName.press('Enter');
    await id('point-status').getByText('Utworzono punkt czasowy.').waitFor();
    const row = value => page.locator('.ss-time-point-row').filter({hasText:value});
    check('The created point shows the chosen date independently of its name',
      await row('Sesja testowa').locator('.ss-time-point-date').textContent() === selectedDate);
    check('Time points use equal-width compact rows with both actions beside the timestamp',
      await pointViewport.evaluate((viewport, height) => {
        const rows = Array.from(viewport.querySelectorAll('.ss-time-point-row'));
        const first = rows[0].getBoundingClientRect();
        return rows.length > 10 && viewport.clientHeight === height && viewport.scrollHeight > height && rows.every(row => {
          const box = row.getBoundingClientRect(), text = row.firstElementChild.getBoundingClientRect();
          const [rename, remove] = Array.from(row.querySelectorAll('button'), button => button.getBoundingClientRect());
          return Math.abs(box.width - first.width) <= 1 && box.height <= 45 &&
            text.right <= rename.left && rename.right <= remove.left && remove.right <= box.right + 1 &&
            Math.abs(rename.top - remove.top) <= 1;
        });
      }, pointHeight));
    const pointOuter = await id('maintenance').evaluate(panel => panel.scrollTop);
    await pointViewport.hover();
    await page.mouse.wheel(0, 250);
    await page.waitForFunction(() => document.getElementById('ss-maintenance-points').scrollTop > 0);
    check('The wheel scrolls the points independently of the maintenance panel',
      await id('maintenance').evaluate(panel => panel.scrollTop) === pointOuter);
    const pointRail = id('point-scrollbar');
    await pointRail.press('Home');
    const railBox = await pointRail.boundingBox(), pointThumb = await id('point-scrollbar-thumb').boundingBox();
    await page.mouse.move(pointThumb.x + pointThumb.width / 2, pointThumb.y + pointThumb.height / 2);
    await page.mouse.down();
    await page.mouse.move(pointThumb.x + pointThumb.width / 2, railBox.y + railBox.height - 2, {steps:4});
    await page.mouse.up();
    check('Dragging the inner scroll thumb moves the grid and updates its position',
      Number(await pointRail.getAttribute('aria-valuenow')) > 80 &&
      await id('maintenance').evaluate(panel => panel.scrollTop) === pointOuter);
    await pointRail.press('Home');
    await row('Sesja testowa').getByRole('button', {name:'Zmień nazwę'}).click();
    check('Time point creation and rename fields have bounded widths',
      creationWidth <= 361 && await remWidth(id('point-editor')) <= 241);
    await id('point-editor').fill('Druga sesja');
    await id('point-editor').press('Enter');
    await row('Druga sesja').getByRole('button', {name:'Usuń'}).click();
    await row('Usunąć punkt').getByRole('button', {name:'Anuluj'}).click();
    check('Cancelling removal retains a renamed point', await row('Druga sesja').isVisible());
    await row('Druga sesja').getByRole('button', {name:'Usuń'}).click();
    await row('Usunąć punkt').getByRole('button', {name:'Usuń'}).click();
    await id('point-status').getByText('Usunięto punkt czasowy.').waitFor();
    check('Confirming removal updates the point list', await row('Druga sesja').count() === 0);
    const missingOptions = [], oversized = [];
    for (const [section, values] of Object.entries(shippedConfig)) {
      if (typeof values !== 'object') continue;
      await category(section).click();
      const editors = await id('config-fields').locator('input, [role=combobox]').evaluateAll(controls => {
        const unit = parseFloat(getComputedStyle(document.documentElement).fontSize);
        return controls.map(control => [control.id, control.getBoundingClientRect().width / unit]);
      });
      oversized.push(...editors.filter(([, width]) => width > 191).map(([name]) => name));
      for (const key of Object.keys(values)) {
        if (section === 'window' && key === 'background_transparency') continue;
        const editor = 'ss-field-config-' + (section === 'graph_palette' ? 'palette-' : '') + key;
        if (!editors.some(([name]) => name === editor)) missingOptions.push(section + '.' + key);
      }
    }
    check('Every editable option in the shipped configuration can be reached from its visible category: ' +
      missingOptions.join(', '), missingOptions.length === 0);
    check('Settings inputs and selectors keep a compact width even when alone in a row: ' +
      oversized.join(', '), oversized.length === 0);
    await category('maps').click();
    const mapTrigger = id('field-config-preview_mode'), mapMenu = id('options-config-preview_mode');
    await mapTrigger.click();
    await mapMenu.waitFor({state:'visible'});
    const mapWidth = await remWidth(mapTrigger);
    check('Map preview uses a compact selector with a menu of the same width',
      mapWidth <= 191 && Math.abs(mapWidth - await remWidth(mapMenu)) <= 1);
    await category('date_time').click();
    await choose('config-first_weekday', '0');
    await id('config-save').click();
    await id('config-status').getByText('Zapisano ustawienia.').waitFor();
    await category('colors').click();
    await id('field-config-search').fill('window_background');
    check('Search and a single filtered result keep their compact widths',
      await remWidth(id('field-config-search')) <= 191 && await remWidth(id('field-config-window_background')) <= 191);
    await id('field-config-window_background').fill('#203020');
    await id('config-save').click();
    await id('config-status').getByText('Zapisano ustawienia.').waitFor();
    check('A searched configuration value is editable', await id('field-config-window_background').inputValue() === '#203020');
    await id('tab-statistics').click();
    await id('group-tiers').click();
    await page.evaluate(() => {
      window.sharedGroupTabs = document.getElementById('ss-group-tabs');
      window.sharedSortControls = document.getElementById('ss-sorting');
      window.__graphQueries = [];
      const {onAction} = window.GRZSessionStats;
      window.GRZSessionStats.onAction = function (args) {
        if (args.action === 'graph_query') window.__graphQueries.push(JSON.parse(args.query));
        return onAction(args);
      };
    });
    await id('tab-graphs').click(); await ready();
    check('Graphs mounts the Statistics tabs and filters in the same wrapping toolbar as the chart types', await page.evaluate(() => {
      const groups = document.getElementById('ss-graph-groups');
      const switches = document.getElementById('ss-graph-switches');
      const toolbar = document.getElementById('ss-graph-order').firstElementChild;
      return groups.firstElementChild === window.sharedGroupTabs &&
        groups.parentElement === switches && groups.previousElementSibling.id === 'ss-graph-modes' &&
        toolbar === window.sharedSortControls && toolbar.firstElementChild === switches;
    }));
    check('Charts expose the three group tabs and the current group independently of Statistics',
      await id('group-vehicles').getAttribute('aria-pressed') === 'true' &&
      await id('group-maps').isVisible() && await id('group-tiers').isVisible() && !await id('group-battles').isVisible());
    await piesPainted();
    const outcomeLegend = () => id('outcomes-legend').textContent();
    const creditLegend = () => id('credits-legend').textContent();
    const initialOutcomes = await outcomeLegend();
    const initialCredits = await creditLegend();
    check('Both pies are painted below the line chart and there are only two chart type switches',
      await id('graph-modes').getByRole('button').count() === 2 &&
      await id('graph-pies').evaluate(row => {
        const line = row.previousElementSibling;
        return !!line.querySelector('#ss-chart-canvas') && row.getBoundingClientRect().top >= line.getBoundingClientRect().bottom;
      }) && /Zwycięstwa.*Porażki.*Remisy/.test(initialOutcomes));
    const stacked = await id('graph-pies').evaluate(row => {
      const [outcomes, credits] = [...row.children].map(card => card.getBoundingClientRect());
      return credits.top >= outcomes.bottom && Math.abs(credits.width - outcomes.width) <= 1;
    });
    const originalViewport = page.viewportSize();
    await page.setViewportSize({width:1120, height:990});
    const widePies = await page.addStyleTag({content:'#grz-session-stats { width:950px !important; }'});
    check('The credit card moves to the right of battle outcomes at 950px and wraps below on a narrower panel',
      stacked && await id('graph-pies').evaluate(row => {
        const [outcomes, credits] = [...row.children].map(card => card.getBoundingClientRect());
        return Math.abs(credits.top - outcomes.top) <= 1 && credits.left > outcomes.right &&
          Math.abs(credits.width - outcomes.width) <= 1 &&
          [...row.querySelectorAll('.ss-credit-row')].every(creditRow => {
            const cells = [...creditRow.children].map(cell => cell.getBoundingClientRect());
            return cells.every((cell, index) => cell.width > 0 && cell.right <= credits.right &&
              (!index || cell.left >= cells[index - 1].right - 1));
          });
      }));
    await widePies.evaluate(style => style.remove());
    await page.setViewportSize(originalViewport);
    check('The credits card displays received gross income, settled expenses and the balance with their proper denominators',
      await page.evaluate(() => {
        const query = window.__graphQueries.at(-1), totals = [0, 0, 0, 0, 0, 0];
        const kinds = ['repair', 'ammo', 'consumables', 'directives'];
        window.GRZ_DEMO_WORKSPACE.records.forEach(record => {
          const credit = record.currencies?.credits;
          if (!Number.isFinite(credit?.income) || !Number.isFinite(credit.costs) || record.started_at < query.edges[0] ||
              record.started_at >= query.edges.at(-1)) return;
          totals[0] += credit.income;
          totals[1] += credit.costs;
          kinds.forEach((key, index) => { totals[index + 2] += credit.breakdown[key]; });
        });
        const [income, costs, ...breakdown] = totals, balance = income - costs;
        const number = id => Number(document.getElementById('ss-credits-' + id).textContent.replace(/\s/g, ''));
        const pct = value => value.toFixed(1).replace('.', ',') + '%';
        const rows = [...document.querySelectorAll('#ss-credits-legend [role=row]')].map(row =>
          [...row.querySelectorAll('[role=cell]')].map(cell => cell.textContent));
        const sliceTotals = [...breakdown, balance];
        return query.include_credits && income === number('gross') && costs === number('costs') && balance === number('net') &&
          rows.length === 5 && sliceTotals.every((value, index) => Number(rows[index][0].replace(/\s/g, '')) === value &&
            rows[index][1] === pct(value / income * 100) && (index === 4 || rows[index][2] === pct(value / costs * 100)));
      }));
    check('The win rate is centered inside the pie and matches the wins in the legend', await id('outcomes-card').evaluate(card => {
      const rate = card.querySelector('#ss-outcomes-rate');
      const label = rate.getBoundingClientRect();
      const ring = card.querySelector('canvas').getBoundingClientRect();
      return Math.abs(label.left + label.width / 2 - ring.left - ring.width / 2) <= 1 &&
        card.querySelector('#ss-outcomes-legend .ss-chart-key').textContent.endsWith(rate.textContent);
    }));
    await id('chart-canvas').press('ArrowRight');
    check('A chart point is inspectable by keyboard', (await id('chart-detail').textContent()).includes('Wszystkie bitwy'));
    await sortTrigger('statistic').click();
    check('Battle WN8 allows the same Min, Avg and Max choices as the cards', (await visibleOrders('statistic')).join(',') === 'min,avg,max');
    const beforeMax = await page.evaluate(() => window.__graphQueries.length);
    await id('options-statistic').locator('[data-value=max]').click(); await ready();
    check('Selecting Max changes the chart statistic', (await id('chart-title').textContent()).endsWith('Max'));
    check('The charts share one data request and the line statistic does not change either pie',
      await page.evaluate(count => window.__graphQueries.length === count + 1, beforeMax) &&
      await outcomeLegend() === initialOutcomes && await creditLegend() === initialCredits);
    await chooseOrder('metric', 'xp_received'); await ready();
    await sortTrigger('statistic').click();
    check('Received XP also offers All', (await visibleOrders('statistic')).join(',') === 'min,avg,max,sum');
    await id('options-statistic').locator('[data-value=sum]').click(); await ready();
    await chooseOrder('metric', 'battle_wn8'); await ready();
    check('An unsupported sum falls back to Avg when switching to WN8', await sortTrigger('statistic').textContent() === 'Śr.');
    await id('group-tiers').click(); await ready();
    await sortTrigger('metric').click();
    check('Tier filters omit battle count, as in Statistics', !(await visibleOrders('metric')).includes('battles'));
    await id('options-metric').locator('[data-value=win_rate]').click(); await ready();
    check('Win rate omits the statistic chooser', !await sortTrigger('statistic').isVisible());
    await chooseOrder('metric', 'battle_wn8'); await ready();
    await id('group-maps').click();
    await choose('graph-group', '04_himmelsdorf'); await ready();
    check('All charts use the selected map', (await id('chart-caption').textContent()).includes('Himmelsdorf') &&
      (await id('outcomes-caption').textContent()).includes('Himmelsdorf') && await outcomeLegend() !== initialOutcomes &&
      (await id('credits-caption').textContent()).includes('Himmelsdorf') && await creditLegend() !== initialCredits);
    await choose('graph-range', 'hour'); await ready();
    check('The short range switches to minute buckets', await id('field-graph-interval').textContent() === 'Co minutę');
    check('The pie counts only battles on that map in the selected date range', await page.evaluate(() => {
      const query = window.__graphQueries.at(-1), counts = {win:0,loss:0,draw:0};
      window.GRZ_DEMO_WORKSPACE.records.forEach(record => {
        if (query.ids.includes(record.map_id) && record.started_at >= query.edges[0] &&
            record.started_at < query.edges.at(-1) && record.outcome in counts) counts[record.outcome] += 1;
      });
      const labels = [...document.querySelectorAll('#ss-outcomes-legend .ss-chart-key')];
      return query.dimension === 'maps' && Object.values(counts).every((count, index) =>
        Number(labels[index]?.textContent.match(/\d+/)?.[0]) === count);
    }));
    await choose('graph-range', 'week'); await ready();
    const weeklyOutcomes = await outcomeLegend();
    const weeklyCredits = await creditLegend();
    await choose('graph-interval', 'minute');
    await id('chart-state').getByText(/większy interwał/).waitFor();
    await id('outcomes-card').waitFor();
    check('Both pies remain available when the line requires a wider interval',
      await outcomeLegend() === weeklyOutcomes && await creditLegend() === weeklyCredits &&
      await page.evaluate(() => window.__graphQueries.at(-1).edges.length === 2));
    await choose('graph-interval', 'day'); await ready();
    await id('graph-mode-surface').click();
    await id('group-vehicles').click();
    await id('field-graph-group').click();
    const initiallySelected = await id('options-graph-group').locator('[role=option][aria-selected=true]').count();
    for (let added = initiallySelected; added < 5; added++) {
      await id('options-graph-group').locator('[role=option][aria-selected=false]:not([disabled])').first().click();
    }
    check('The comparison uses one list with five selections and disables the sixth',
      await id('options-graph-group').locator('[aria-selected=true]').count() === 5 &&
      await id('options-graph-group').locator('[aria-selected=false][disabled]').count() === 1);
    await id('options-graph-group').locator('[aria-selected=true]').last().click();
    check('Unchecking a row while the menu stays open frees a slot',
      await id('options-graph-group').isVisible() && await id('options-graph-group').locator('[aria-selected=true]').count() === 4 &&
      await id('options-graph-group').locator('[aria-selected=false][disabled]').count() === 0);
    await id('field-graph-group').click();
    await ready();
    check('The pies are hidden with the 3D surface and the query skips the cost breakdown',
      !await id('graph-pies').isVisible() && await page.evaluate(() => window.__graphQueries.at(-1).include_credits === false));
    const columnFlow = await page.addStyleTag({content:'.ss-workspace-nav, .ss-workspace-picker { display:flex; flex-direction:column; }'});
    check('The workspace tabs and series picker keep their content height in a column layout', await page.evaluate(() => {
      const nav = document.querySelector('.ss-workspace-nav').getBoundingClientRect();
      const picker = document.querySelector('.ss-workspace-picker').getBoundingClientRect();
      return nav.height < 55 && picker.height < 75;
    }));
    await columnFlow.evaluate(style => style.remove());
    check('The rendered chart has a filled, color-scaled surface and an X-axis legend', await id('chart-canvas').evaluate(canvas => {
      const width = Math.floor(canvas.width * 0.78), data = canvas.getContext('2d').getImageData(0, 0, width, canvas.height).data;
      let colored = 0;
      for (let offset = 0; offset < data.length; offset += 4) {
        if (data[offset + 3] && Math.max(data[offset], data[offset + 1], data[offset + 2]) - Math.min(data[offset], data[offset + 1], data[offset + 2]) > 32) colored++;
      }
      return colored > 2000 && document.querySelectorAll('.ss-chart-index').length === 4;
    }));
    check('The minimum and maximum have distinct markers on the surface and values in the legend', await id('chart-canvas').evaluate(canvas => {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let minimum = 0, maximum = 0;
      for (let offset = 0; offset < pixels.length; offset += 4) {
        if (pixels[offset] === 133 && pixels[offset + 1] === 201 && pixels[offset + 2] === 255) minimum++;
        if (pixels[offset] === 255 && pixels[offset + 1] === 223 && pixels[offset + 2] === 102) maximum++;
      }
      const labels = [...document.querySelectorAll('.ss-chart-extreme')].map(entry => entry.textContent);
      return minimum > 10 && maximum > 10 && labels.length === 2 && labels[0].startsWith('Min ') && labels[1].startsWith('Max ');
    }));
    await page.evaluate(() => {
      const renderer = window.GRZSessionStatsCharts;
      const {paint} = renderer;
      renderer.paint = function (canvas, model, view, active, nativeScale, options) {
        const before = model.surfaceFrame;
        const hits = paint.apply(this, arguments);
        if (model.mode === 'surface') {
          const mesh = options.moving ? model.movingMesh : model.mesh;
          window.__surfaceView = {...view, moving:options.moving, faces:mesh?.faces.length,
            basePaints:(window.__surfaceView?.basePaints || 0) + Number(before !== model.surfaceFrame)};
          if (options.moving) window.__movingSurface = window.__surfaceView;
        }
        return hits;
      };
    });
    await id('chart-reset').click();
    await page.waitForFunction(() => window.__surfaceView);
    const surfaceView = () => page.evaluate(() => window.__surfaceView);
    const initialPose = await surfaceView();
    const original = await id('chart-canvas').evaluate(canvas => canvas.toDataURL());
    const box = await id('chart-canvas').boundingBox();
    await page.mouse.move(box.x + 250, box.y + 130); await page.mouse.down();
    await page.mouse.move(box.x + 310, box.y + 165, {steps:7}); await page.mouse.up();
    await page.waitForFunction(before => document.getElementById('ss-chart-canvas').toDataURL() !== before, original);
    await page.waitForFunction(yaw => !window.__surfaceView.moving && window.__surfaceView.yaw > yaw + 0.3, initialPose.yaw);
    const dragged = await surfaceView();
    check('The 60 by 35 pixel drag turns the surface by about 0.36 by 0.21 radians',
      Math.abs(dragged.yaw - initialPose.yaw - 0.36) < 0.025 && Math.abs(dragged.pitch - initialPose.pitch - 0.21) < 0.025);
    const moving = await page.evaluate(() => window.__movingSurface);
    check('Dragging renders a bounded mesh and restores the same detailed geometry on idle',
      moving.faces <= 360 && moving.faces < initialPose.faces / 4 && dragged.faces === initialPose.faces);
    check('Dragging the surface does not pin a point on mouse release', !await page.locator('.ss-chart-callout').count());
    await id('chart-reset').click();
    await page.waitForFunction(before => document.getElementById('ss-chart-canvas').toDataURL() === before, original);
    check('Dragging changes the surface projection and Reset restores it', true);
    const surfaceSize = () => id('chart-canvas').evaluate(canvas => {
      const workspace = document.getElementById('ss-graphs'), stage = document.getElementById('ss-chart-stage');
      const right = Math.floor(canvas.width * 0.78);
      const pixels = canvas.getContext('2d').getImageData(0, 0, right, canvas.height).data;
      let first = canvas.height, last = -1;
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < right; x++) {
          const index = 4 * (y * right + x), r = pixels[index], g = pixels[index + 1], b = pixels[index + 2];
          if (pixels[index + 3] && Math.max(r, g, b) - Math.min(r, g, b) > 40) {
            first = Math.min(first, y);
            last = y;
            break;
          }
        }
      }
      const card = stage.parentElement.getBoundingClientRect(), panel = workspace.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(workspace).paddingBottom);
      return {height:stage.getBoundingClientRect().height, raster:canvas.height, surface:last - first + 1,
        bottom:panel.bottom - card.bottom, padding, scrolls:workspace.scrollHeight > workspace.clientHeight};
    });
    const regular = await surfaceSize(), viewportBeforeResize = page.viewportSize();
    const raster = () => id('chart-canvas').evaluate(canvas => canvas.toDataURL());
    const waitForChange = before => page.waitForFunction(value =>
      document.getElementById('ss-chart-canvas').toDataURL() !== value, before);
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.wheel(0, -120);
    await waitForChange(original);
    await page.waitForFunction(() => !window.__surfaceView.moving);
    const enlarged = await surfaceSize(), zoomedRaster = await raster(), zoomedIn = (await surfaceView()).zoom;
    await page.mouse.wheel(0, 240);
    await waitForChange(zoomedRaster);
    await page.waitForFunction(() => !window.__surfaceView.moving);
    const reduced = await surfaceSize();
    check('The wheel uses the increased zoom step and returns the detailed view within the same viewport',
      Math.abs(zoomedIn - Math.pow(1.14, 1.2)) < 0.001 && Math.abs((await surfaceView()).zoom - Math.pow(1.14, -0.8)) < 0.001 &&
      enlarged.surface > regular.surface * 1.12 && reduced.surface < regular.surface * 0.95 &&
      enlarged.height === regular.height && reduced.height === regular.height);
    await id('chart-reset').click();
    await page.waitForFunction(before => document.getElementById('ss-chart-canvas').toDataURL() === before, original);
    check('Reset view restores zoom and the Polish hint explains the wheel', (await id('chart-detail').textContent()).includes('rolką'));
    const largePanel = await page.addStyleTag({content:
      '#grz-session-stats { width:1280px !important; height:1000px !important; max-width:none !important; max-height:none !important; }'});
    await page.setViewportSize({width:1400, height:1080});
    await page.waitForFunction(height => document.getElementById('ss-chart-canvas').height > height + 160, regular.raster);
    const expanded = await surfaceSize();
    check('3D fills the remaining panel height and reprojects the actual surface at its new size',
      expanded.height > regular.height + 160 && expanded.surface > 1.4 * regular.surface &&
      Math.abs(expanded.bottom - expanded.padding) <= 2 && !expanded.scrolls);
    await largePanel.evaluate(style => {
      style.textContent = '#grz-session-stats { width:520px !important; height:460px !important; min-width:0 !important; min-height:0 !important; }';
    });
    await page.setViewportSize({width:620, height:540});
    await page.waitForFunction(height => document.getElementById('ss-chart-canvas').height < height,
      expanded.raster);
    const compact = await surfaceSize();
    check('Short windows keep a usable 3D viewport in a scrollable panel',
      compact.height >= 273 && compact.scrolls);
    const compactBox = await id('chart-canvas').boundingBox();
    const compactPanel = await id('graphs').boundingBox();
    await page.mouse.move(compactBox.x + 20, Math.max(compactBox.y, compactPanel.y) + 18);
    const scrollBefore = await id('graphs').evaluate(panel => panel.scrollTop);
    const compactRaster = await raster();
    await page.mouse.wheel(0, 120);
    await waitForChange(compactRaster);
    check('Wheel zoom over the 3D canvas leaves the scrollable workspace in place',
      await id('graphs').evaluate(panel => panel.scrollTop) === scrollBefore);
    await largePanel.evaluate(style => style.remove());
    await page.setViewportSize(viewportBeforeResize); await ready();
    await page.evaluate(() => {
      const {paint} = window.GRZSessionStatsCharts;
      const ctx = document.getElementById('ss-chart-annotation').getContext('2d');
      const {moveTo, lineTo, stroke} = ctx;
      let path, leader;
      ctx.moveTo = function (x, y) { path = [[x, y]]; return moveTo.call(this, x, y); };
      ctx.lineTo = function (x, y) { path.push([x, y]); return lineTo.call(this, x, y); };
      ctx.stroke = function () {
        if (this.strokeStyle === '#f4d28d') leader = path;
        return stroke.call(this);
      };
      window.GRZSessionStatsCharts.paint = function (canvas, model) {
        leader = null;
        const hits = paint.apply(this, arguments);
        const max = model.mode === 'surface' && hits.find(hit => ['max','both'].includes(hit.emphasis));
        if (max) {
          window.__surfaceNote = {x:max.x, y:max.y, name:max.series.name, title:model.title,
            value:model.format(max.sample[1]), covered:max.sample[2], total:max.sample[3], leader};
        }
        return hits;
      };
    });
    await id('chart-reset').click();
    await page.waitForFunction(initial => window.__surfaceNote && !window.__surfaceView.moving &&
      window.__surfaceView.yaw === initial.yaw && window.__surfaceView.pitch === initial.pitch &&
      window.__surfaceView.zoom === initial.zoom, initialPose);
    await ready();
    const note = () => page.evaluate(() => window.__surfaceNote);
    const selected = await note(), selectedCanvas = await id('chart-canvas').boundingBox();
    const basePaintsBeforePin = (await surfaceView()).basePaints;
    await page.mouse.move(selectedCanvas.x + selected.x, selectedCanvas.y + selected.y);
    await id('chart-annotation').waitFor();
    await page.mouse.click(selectedCanvas.x + selected.x, selectedCanvas.y + selected.y);
    const callout = page.locator('.ss-chart-callout');
    await callout.waitFor();
    await page.waitForFunction(() => window.__surfaceNote.leader?.length === 2);
    const labelBounds = await callout.boundingBox(), labelText = await callout.textContent();
    const pinnedCanvas = await id('chart-canvas').boundingBox();
    const coverage = catalogs.pl['coverage.value'].replace('{0}', selected.covered).replace('{1}', selected.total);
    check('Clicking a measured point pins the series, metric, full value, time range and coverage outside the plot',
      labelText.includes(selected.name) && labelText.includes(selected.title) && labelText.includes(coverage) &&
      /\d{2}:\d{2}.*–.*\d{2}:\d{2}/.test(labelText) &&
      await callout.locator('.ss-chart-callout-value').textContent() === selected.value &&
      labelBounds.y >= pinnedCanvas.y + pinnedCanvas.height - 1 && pinnedCanvas.height === selectedCanvas.height);
    const basePaintsAfterPin = (await surfaceView()).basePaints;
    check('Highlighting and pinning the same point updates the annotation without redrawing the surface (' +
      basePaintsBeforePin + ' / ' + basePaintsAfterPin + ' base draws)', basePaintsAfterPin === basePaintsBeforePin);
    await id('chart-canvas').press('ArrowRight');
    await page.waitForFunction(previous => window.__surfaceNote.x !== previous, selected.x);
    const rotated = await note();
    await page.mouse.move(pinnedCanvas.x + 20, pinnedCanvas.y + 20);
    await page.mouse.wheel(0, -120);
    await page.waitForFunction(previous => window.__surfaceNote.x !== previous, rotated.x);
    const moved = await note();
    check('The leader tracks the same point through rotation and zoom, meeting the label at the plot edge',
      moved.leader[0][0] === moved.x && moved.leader[0][1] === moved.y &&
      Math.abs(moved.leader[1][0] + pinnedCanvas.x - labelBounds.x - labelBounds.width / 2) <= 1 &&
      moved.leader[1][1] === pinnedCanvas.height && await callout.textContent() === labelText);
    await id('chart-canvas').press('Escape');
    await callout.waitFor({state:'detached'});
    await page.waitForFunction(() => window.__surfaceNote.leader === null);
    check('Escape dismisses the point label and its leader', true);
    await id('chart-reset').click();
    check('The WN8 color scale ends with the original purple swatch', await heightScaleTop() === '90,49,117');
    await id('tab-maintenance').click();
    await category('graph_palette').click();
    const topColor = id('field-config-palette-2900');
    await topColor.fill('wrong');
    await id('config-save').click();
    await id('config-status').getByText('Wpisz kolor w formacie #RGB lub #RRGGBB.').waitFor();
    await topColor.fill('#ABC');
    await id('config-save').click();
    await id('config-status').getByText('Zapisano ustawienia.').waitFor();
    await id('tab-graphs').click(); await ready();
    check('Saving a custom 3D palette updates the rendered color scale', await heightScaleTop() === '170,187,204');
    await id('tab-maintenance').click();
    await topColor.waitFor();
    await page.waitForFunction(() => document.getElementById('ss-field-config-palette-2900').value === '#aabbcc');
    await topColor.fill('');
    await id('config-save').click();
    await id('config-status').getByText('Zapisano ustawienia.').waitFor();
    await id('tab-graphs').click(); await ready();
    check('Clearing a palette field restores the rendered WN8 color', await heightScaleTop() === '90,49,117');
    await chooseOrder('metric', 'credits_net_received'); await ready();
    await chooseOrder('statistic', 'sum'); await ready();
    check('The net credit surface has a continuous legend from near black to purple', await id('chart-canvas').evaluate(canvas => {
      const barHeight = Math.min(168, canvas.height - 52), top = (canvas.height - barHeight) / 2;
      const ctx = canvas.getContext('2d'), x = canvas.width - 75;
      const high = ctx.getImageData(x, Math.floor(top) + 4, 1, 1).data;
      const low = ctx.getImageData(x, Math.floor(top + barHeight) - 4, 1, 1).data;
      return high[3] === 255 && low[3] === 255 && high[2] > high[0] && high[0] > high[1] &&
        Math.max(low[0], low[1], low[2]) < 60;
    }));
    await page.setViewportSize({width:1530, height:880});
    const panelWidth = width => '#grz-session-stats { width:' + width + 'px !important; min-width:0 !important; }';
    const sizing = await page.addStyleTag({content:panelWidth(950)});
    const filters = () => id('sorting').evaluate(row => {
      const bounds = row.getBoundingClientRect();
      const switches = row.firstElementChild.getBoundingClientRect();
      const items = Array.from(row.children).slice(1).filter(field => field.getBoundingClientRect().height > 0);
      const fields = items.map(field => field.getBoundingClientRect());
      return {
        rows: new Set(fields.map(field => Math.round(field.bottom))).size,
        inline: fields.filter(field => Math.abs(field.bottom - switches.bottom) <= 1).length,
        fits: fields.every(field => field.right <= bounds.right + 1),
        widths: fields.map(field => Math.round(field.width)),
        labelsFit: items.every(field =>
          Array.from(field.querySelectorAll('.ss-sort-caption, .ss-select-trigger .ss-control-label'))
            .every(label => label.scrollWidth <= label.clientWidth + 2))
      };
    });
    const graphSwitchesFit = () => id('graph-switches').evaluate(row => {
      const [modes, groups] = row.children;
      const choices = [...row.querySelectorAll('button')].filter(button => button.getBoundingClientRect().width);
      const {right} = row.getBoundingClientRect();
      const groupTabs = groups.firstElementChild.getBoundingClientRect();
      return choices.length === 5 && new Set(choices.map(button => Math.round(button.getBoundingClientRect().top))).size === 1 &&
        parseFloat(getComputedStyle(groups).borderLeftWidth) > 0 && groupTabs.left - modes.getBoundingClientRect().right >= 16 &&
        choices.every(button => {
          const label = button.firstElementChild;
          return button.getBoundingClientRect().right <= right + 1 &&
            label.scrollWidth <= label.clientWidth + 1 && label.scrollHeight <= label.clientHeight + 1;
        });
    });
    const availableWidths = [];
    const categoryLabels = [];
    const switchLayouts = [];
    for (const language of ['en', 'fr', 'de', 'es', 'ru', 'uk', 'pl']) {
      await id('tab-maintenance').click();
      await category('window').click();
      await id('language').locator('[role=combobox]').click();
      await id('language').locator('[data-value=' + language + ']').click();
      const buttons = await id('config-categories').getByRole('button').evaluateAll(controls => {
        const unit = parseFloat(getComputedStyle(document.documentElement).fontSize);
        return controls.map(control => {
          const label = control.querySelector('.ss-control-label');
          return {
            key: control.id.replace('ss-config-category-', ''),
            text: label.textContent,
            fits: label.scrollWidth <= label.clientWidth + 1 && label.scrollHeight <= control.clientHeight &&
              control.getBoundingClientRect().width <= 161 * unit
          };
        });
      });
      categoryLabels.push(buttons.length && buttons.every(({key, text, fits}) =>
        fits && text === catalogs[language]['maintenance.section.' + key]));
      await id('tab-graphs').click(); await ready();
      const wide = await graphSwitchesFit();
      await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(1450));
      availableWidths.push(await filters());
      await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(625));
      switchLayouts.push(wide && await graphSwitchesFit());
      await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(950));
    }
    check('All configuration buttons fit their localized captions', categoryLabels.every(Boolean));
    check('Both separated switch groups fit one row in all seven languages at 625 and 950 pixels', switchLayouts.every(Boolean));
    check('All seven languages fit the localized filters beside the switches at 1450 pixels',
      availableWidths.every(layout => layout.inline === 6 && layout.widths.length === 6 && layout.fits && layout.labelsFit));
    check('The same filters resize to different localized labels and values',
      new Set(availableWidths.map(layout => layout.widths.join(','))).size >= 5);
    await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(850));
    const middle = await filters();
    check('The toolbar keeps the filters that fit beside the switches and wraps the rest at 850 pixels',
      middle.inline > 0 && middle.inline < 6 && middle.rows === 2 && middle.fits && middle.labelsFit);
    await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(950));
    await id('tab-maintenance').click();
    const pointsColumns = () => pointViewport.evaluate(viewport => {
      const positions = Array.from(viewport.querySelectorAll('.ss-time-point-row'), row => row.getBoundingClientRect().top);
      return positions.filter(top => Math.abs(top - positions[0]) < 1).length;
    });
    const widePoints = await pointsColumns();
    await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(625));
    const mediumPoints = await pointsColumns();
    await sizing.evaluate((style, css) => { style.textContent = css; }, panelWidth(520));
    check('Point rows reflow to three, two or one column at the tested panel widths',
      widePoints === 3 && mediumPoints === 2 && await pointsColumns() === 1);
    await category('opacity').click();
    check('On a narrow panel, settings wrap and the last row keeps the same field width',
      await id('config-fields').evaluate(fields => {
        const items = Array.from(fields.children, item => item.getBoundingClientRect());
        const right = fields.getBoundingClientRect().right;
        const rows = new Set(items.map(item => Math.round(item.top)));
        return rows.size > 1 && items.every(item => item.right <= right + 1 && Math.abs(item.width - items[0].width) <= 1);
      }));
    await id('tab-graphs').click(); await ready();
    const wrapped = await filters();
    check('The same six filters wrap below the switches without losing their text at the narrowest width',
      wrapped.inline < 6 && wrapped.rows > 1 && wrapped.widths.length === 6 && wrapped.fits && wrapped.labelsFit);
    check('The switches stay in one separated row at 520 pixels even when the filters wrap', await graphSwitchesFit());
    await sizing.evaluate(style => style.remove());
    await id('graph-pies').locator('canvas').evaluateAll(canvases => canvases.forEach(canvas => {
      const bounds = canvas.getBoundingClientRect.bind(canvas);
      let unsettled = 2;
      canvas.getBoundingClientRect = () => {
        const rect = bounds();
        if (rect.height && unsettled > 0) {
          unsettled -= 1;
          return {width:0, height:0};
        }
        return rect;
      };
    }));
    await id('graph-mode-line').click(); await ready();
    await piesPainted();
    check('Returning to 2D restores both pies after native layout delay',
      await id('outcomes-stage').isVisible() && await id('credits-stage').isVisible() && await sortTrigger('statistic').isVisible());
    await page.evaluate(() => {
      const {onAction} = window.GRZSessionStats;
      const {paint} = window.GRZSessionStatsCharts;
      window.GRZSessionStatsCharts.paint = function (canvas, model) {
        if (canvas.id === 'ss-credits-canvas') window.creditSlices = model.slices.map(slice => slice.value);
        return paint.apply(this, arguments);
      };
      window.GRZSessionStats.onAction = function (args) {
        if (args.action !== 'graph_query') return onAction(args);
        const {ids} = JSON.parse(args.query);
        window.GRZSessionStats.update({panel_update:{account_key:args.account_key, request_id:args.request_id,
          kind:args.action, series:{[ids[0]]:{points:[[0, 100, 1, 2]], outcomes:[1, 0, 0, 1], credits:{income:100,
            costs:150, net:-50, covered:1, unallocated:50, breakdown:{repair:50, ammo:50, consumables:null, directives:0}}}}}});
      };
    });
    await choose('graph-interval', 'hour'); await ready();
    await piesPainted();
    check('With a loss the ring uses expenses, keeps the signed balance and distinguishes unitemized and missing costs',
      await id('credits-net').textContent() === '-50' && await id('credits-net-label').textContent() === 'Strata' &&
      (await id('credits-detail').textContent()).includes('Dane dostępne dla 1 z 2 zapisanych bitew.') &&
      (await id('credits-detail').textContent()).includes('Koło pokazuje udział w wydatkach.') &&
      (await creditLegend()).includes('Koszty bez rozbicia') &&
      (await id('credits-legend').getByRole('row').nth(2).getByRole('cell').allTextContents())
        .every(value => value === catalogs.pl['format.missing']) &&
      await page.evaluate(() => window.creditSlices.join(',') === '50,50,,0,50'));
    await id('tab-statistics').click();
    check('Statistics and its existing cards remain accessible', await id('summary').isVisible() && await id('groups').isVisible() && !await id('graphs').isVisible());
    check('The same controls return to Statistics with the original group',
      await id('filter-panel').locator('#ss-group-tabs').isVisible() && await id('list-controls').locator('#ss-sorting').isVisible() &&
      await id('group-tiers').getAttribute('aria-pressed') === 'true' && await id('group-battles').isVisible());
    check('Statistics regains its own filter widths and children', await id('sorting').evaluate(row =>
      row.children.length === 4 && Array.from(row.children).every(field => !field.style.width)));
    check('The preview interactions produce no browser errors', errors.length === 0);
  } finally { await page.close(); }
};

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.join(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/languages.json'), 'utf8')).languages;
const battles = [
  {id:'610001234567', label:'Tank A · Map A'},
  {id:'610001234568', label:'Tank B · Map B'},
  {id:'610001234569', label:'Tank C · Map C'}
];

function prompt(language, generation, quota, width, suppliedBattles = battles) {
  const get = name => catalog[language]['exit_wait.' + name];
  const messages = Object.fromEntries([
    'pending', 'wait', 'quit_now', 'cancel', 'close', 'hint', 'connection_error',
    'bonus_use', 'bonus_order', 'bonus_up', 'bonus_down'
  ].map(name => [name, get(name)]));
  messages.wn8 = catalog[language]['metric.wn8'];
  if (quota !== null) { messages.bonus_to_assign = get('bonus_to_assign'); }
  return {
    state:'prompt', reason:'', generation, language, pending_count:suppliedBattles.length,
    title:get('title_prompt'), body:get('body_prompt'), messages,
    viewport:{width, height:640, scale:1},
    bonus:{quota, count:quota === null ? get('bonus_unavailable') : get('bonus_left').replace('{0}', String(quota)),
      battles:suppliedBattles}
  };
}

async function openExitPreview(page, errors, nativePayload = null) {
  page.on('pageerror', error => errors.push(error.message));
  await page.route('http://grz-exit.test/**', async route => {
    const file = path.basename(new URL(route.request().url()).pathname);
    if (!['ExitWait.html', 'exit_wait.js', 'exit_wait.css', 'session_stats.css', 'session_stats_camo.png', 'wn8.js'].includes(file)) {
      await route.abort();
      return;
    }
    const contentTypes = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png'};
    await route.fulfill({contentType:contentTypes[path.extname(file)], path:path.join(root, 'ui', file)});
  });
  await page.addInitScript(payload => {
    window.actions = [];
    window.model = {onAction: args => { if (args.action !== 'layout') window.actions.push(args); }};
    if (payload) {
      window.model.payload = payload;
      window.isDomBuilt = true;
      window.engine = {whenReady:Promise.resolve(), on() {}, off() {}};
      window.handledInput = 0;
      window.viewEnv = {setEventHandled() { window.handledInput += 1; }};
    }
  }, nativePayload);
  await page.goto('http://grz-exit.test/ExitWait.html');
}

async function rowCenter(page, battle) {
  const box = await page.locator('#ew-bonus-order .ew-bonus-item[data-battle="' + battle.id + '"] .ew-bonus-name').boundingBox();
  return {x:Math.round(box.x + box.width / 2), y:Math.round(box.y + box.height / 2)};
}

function waitForSettle(page) {
  return page.waitForFunction(() => !document.querySelector('#ew-bonus-order .ew-bonus-moving'));
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.GRZ_CHROME || undefined, headless:true});
  try {
    const page = await browser.newPage({viewport:{width:360, height:640}});
    const errors = [];
    await openExitPreview(page, errors);

    const draw = payload => page.evaluate(value => window.GRZExitWait.update(value), payload);
    const list = page.locator('#ew-bonus-order');
    const bonusCount = () => page.locator('#ew-bonus-count').textContent();
    const checks = list.getByRole('checkbox');
    const choice = battle => page.locator('#ew-bonus-' + battle.id + '-use');
    const arrow = (battle, direction) => page.locator('#ew-bonus-' + battle.id + '-' + direction);
    const checked = () => list.getByRole('checkbox', {checked:true}).count();
    const labels = () => list.locator('.ew-bonus-name').allTextContents();
    const wait = page.locator('#ew-wait');
    const lastAction = () => page.evaluate(() => window.actions[window.actions.length - 1]);
    const confirmation = (generation, order, quota, selected) => ({
      action:'wait', generation:String(generation), bonusOrder:order.map(battle => battle.id).join(','),
      bonusQuota:String(quota), bonusSelected:selected.map(battle => battle.id).join(',')
    });
    const polish = prompt('pl', 1, 2, 360);
    assert.equal(await draw(polish), true);
    assert.deepEqual(await labels(), battles.map(battle => battle.label));
    assert.equal(await list.getByRole('button').count(), 4);
    assert.equal(await arrow(battles[0], 'up').isVisible(), false);
    assert.equal(await arrow(battles[2], 'down').isVisible(), false);
    assert.equal((await arrow(battles[0], 'down').boundingBox()).x, (await arrow(battles[1], 'down').boundingBox()).x);
    assert.equal((await arrow(battles[2], 'up').boundingBox()).x, (await arrow(battles[1], 'up').boundingBox()).x);
    assert.equal(await checks.count(), 2);
    assert.equal(await checked(), 0);
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 2 z 2');
    const arrows = list.locator('.ew-bonus-move:not(:disabled) .ew-bonus-arrow');
    const mark = choice(battles[0]).locator('.ew-bonus-check-mark');
    assert.equal(await mark.count(), 1);
    assert.equal(await mark.isVisible(), false);
    assert.deepEqual(await arrows.evaluateAll(icons => icons.map(icon => {
      const style = getComputedStyle(icon);
      const rotation = new DOMMatrixReadOnly(style.transform);
      return [icon.textContent, style.borderBottomWidth,
        Math.round(Math.atan2(rotation.b, rotation.a) * 180 / Math.PI)];
    })), [45, -135, 45, -135].map(angle => ['', '2px', angle]));
    const background = node => node.evaluate(element => getComputedStyle(element).backgroundImage);
    const moveDown = arrow(battles[0], 'down');
    await wait.focus();
    const focusedBackground = await background(wait);
    await moveDown.focus();
    assert.equal(await background(moveDown), focusedBackground);
    assert.equal(await background(arrow(battles[1], 'down')), await background(wait));
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'1'});
    await choice(battles[0]).click();
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 1 z 2');
    assert.equal(await mark.isVisible(), true);
    assert.equal(await mark.textContent(), '');
    assert.equal(await mark.evaluate(icon => getComputedStyle(icon).borderBottomWidth), '2px');
    await choice(battles[1]).click();
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 0 z 2');
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(1, battles, 2, battles.slice(0, 2)));
    await choice(battles[0]).click();
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 1 z 2');
    assert.equal(await mark.isVisible(), false);
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(1, battles, 2, [battles[1]]));
    await list.getByRole('button', {name:'Przesuń wyżej ' + battles[2].label}).click();
    const rearranged = [battles[0], battles[2], battles[1]];
    await waitForSettle(page);
    assert.deepEqual(await labels(), rearranged.map(battle => battle.label));
    assert.equal(await choice(battles[1]).isVisible(), false);
    assert.equal(await checked(), 0);
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 2 z 2');
    await choice(battles[2]).click();
    await draw({...polish, pending_count:2});
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 1 z 2');
    assert.equal(await choice(battles[2]).getAttribute('aria-checked'), 'true');
    assert.deepEqual(await labels(), rearranged.map(battle => battle.label));
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(1, rearranged, 2, [battles[2]]));
    await draw(prompt('pl', 1, 1, 360));
    assert.equal(await checked(), 0);
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 1 z 1');

    await draw(prompt('pl', 2, 0, 360));
    assert.equal(await checks.count(), 0);
    assert.equal(await bonusCount(), 'Premie do przydzielenia: 0 z 0');
    assert.equal(await list.getByRole('button').count(), 4);
    assert.deepEqual(await labels(), battles.map(battle => battle.label));
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'2'});
    await draw(prompt('pl', 2, null, 360));
    assert.equal(await bonusCount(), catalog.pl['exit_wait.bonus_unavailable']);
    assert.equal(await list.getByRole('button').count(), 4);
    await draw(prompt('pl', 3, 2, 360, [battles[0]]));
    assert.equal(await checks.count(), 1);
    assert.equal(await list.getByRole('button').count(), 0);
    await choice(battles[0]).click();
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(3, [battles[0]], 2, [battles[0]]));

    const swapPage = await browser.newPage({viewport:{width:360, height:640}});
    try {
      const start = new Date('2026-01-01T12:00:00Z');
      await swapPage.clock.install({time:start});
      await swapPage.clock.pauseAt(new Date(start.getTime() + 1000));
      await openExitPreview(swapPage, errors);
      const model = prompt('pl', 5, 2, 360);
      const drawSwap = payload => swapPage.evaluate(data => window.GRZExitWait.update(data), payload);
      const positions = () => swapPage.evaluate(() => window.exitRowPositions());
      const swapVia = direction => swapPage.locator('#ew-bonus-' + battles[1].id + '-' + direction)
        .evaluate(button => { button.focus(); button.click(); });
      await drawSwap(model);
      const [first, second, third] = battles.map(battle => battle.id);
      await swapPage.evaluate(() => {
        const order = document.getElementById('ew-bonus-order');
        window.exitRowPositions = () => Object.fromEntries(Array.from(order.children,
          row => [row.dataset.battle, row.getBoundingClientRect().top]));
        window.originalRows = Array.from(order.children);
        window.originalLabels = window.originalRows.map(row => row.querySelector('.ew-bonus-name'));
        window.landingFrames = [];
        const insert = order.insertBefore;
        order.insertBefore = function (row, next) {
          const result = insert.call(this, row, next);
          window.landingFrames.push(window.exitRowPositions());
          return result;
        };
      });
      const assertSameRows = () => swapPage.evaluate(() => window.originalRows.every((row, at) =>
        row.parentNode === document.getElementById('ew-bonus-order') &&
        row.querySelector('.ew-bonus-name') === window.originalLabels[at]));
      const movingRows = () => swapPage.evaluate(() => Array.from(document.querySelectorAll('#ew-bonus-order > li'))
        .filter(row => row.style.transform).map(row => row.dataset.battle));
      const landingFrames = [];
      const assertLanding = async expected => {
        landingFrames.push(expected);
        assert.deepEqual(await swapPage.evaluate(() => window.landingFrames), landingFrames,
          'the first layout after the DOM move is already at the resting positions');
        assert.deepEqual(await positions(), expected);
        assert.equal(await swapPage.evaluate(() => window.originalRows.every(row =>
          getComputedStyle(row).transitionDuration === '0s' && row.getAnimations().length === 0)), true,
        'no additional transform transition is active after landing');
        await swapPage.clock.runFor(64);
        assert.deepEqual(await positions(), expected, 'later frames keep the exact final positions');
      };
      const initial = await positions();
      await swapVia('up');
      assert.deepEqual(Object.keys(await positions()), [first, second, third], 'the DOM order holds during the slide');
      assert.deepEqual(await positions(), initial);
      assert.equal(await assertSameRows(), true);
      await swapPage.clock.runFor(64);
      const during = await positions();
      assert.deepEqual(await movingRows(), [first, second]);
      assert(during[first] > initial[first] && during[first] < initial[second]);
      assert(during[second] < initial[second] && during[second] > initial[first]);
      assert.equal(during[third], initial[third]);
      await drawSwap({...model, pending_count:2});
      assert.deepEqual(await positions(), during, 'a status refresh preserves the running animation');
      await swapPage.clock.runFor(165);
      await assertLanding({[second]:initial[first], [first]:initial[second], [third]:initial[third]});
      assert.equal(await assertSameRows(), true);
      assert.deepEqual(await movingRows(), []);
      assert.equal(await swapPage.evaluate(() => document.activeElement.id), 'ew-bonus-' + second + '-down');
      assert.equal(await swapPage.locator('#ew-bonus-' + second + '-up').isVisible(), false);
      await swapVia('down');
      await swapPage.clock.runFor(64);
      const returning = await positions();
      assert.deepEqual(await movingRows(), [second, first]);
      assert(returning[first] > initial[first] && returning[first] < initial[second]);
      assert(returning[second] > initial[first] && returning[second] < initial[second]);
      assert.equal(returning[third], initial[third]);
      await swapPage.clock.runFor(165);
      await assertLanding(initial);
      assert.equal(await assertSameRows(), true);
      await swapPage.emulateMedia({reducedMotion:'reduce'});
      await swapVia('up');
      assert.deepEqual(Object.keys(await positions()), [second, first, third]);
      assert.deepEqual(await movingRows(), [], 'reduced motion moves the rows directly into their slots');
    } finally {
      await swapPage.close();
    }

    const dropPage = await browser.newPage({viewport:{width:360, height:640}});
    try {
      const start = new Date('2026-01-01T12:00:00Z');
      await dropPage.clock.install({time:start});
      await dropPage.clock.pauseAt(new Date(start.getTime() + 1000));
      await openExitPreview(dropPage, errors);
      await dropPage.evaluate(model => window.GRZExitWait.update(model), prompt('pl', 6, 2, 360));
      const duringDrag = await dropPage.evaluate(() => {
        const order = document.getElementById('ew-bonus-order');
        const [untouched, neighbor, moving] = order.children;
        const initialTop = moving.getBoundingClientRect().top;
        const initialY = Math.round(initialTop + moving.firstChild.offsetHeight / 2);
        const distance = Math.round((moving.offsetTop - neighbor.offsetTop) * 0.65);
        const input = (target, type, y) => target.dispatchEvent(new MouseEvent(type, {
          bubbles:true, cancelable:true, clientY:y, button:0
        }));
        input(moving.querySelector('.ew-bonus-name'), 'mousedown', initialY);
        input(document, 'mousemove', initialY - 7);
        const neighborDuration = getComputedStyle(neighbor).transitionDuration;
        input(document, 'mousemove', initialY - distance);
        const neighborMotion = neighbor.getAnimations()[0];
        if (neighborMotion) {
          neighborMotion.pause();
          neighborMotion.currentTime = 50;
        }
        window.dropGesture = {order, untouched, neighbor, moving, initialY, input, neighborMotion,
          targetTop:neighbor.offsetTop - moving.offsetTop + initialTop};
        return {distance, displacement:moving.getBoundingClientRect().top - initialTop,
          movingDuration:getComputedStyle(moving).transitionDuration, neighborDuration,
          neighboringAnimation:!!neighborMotion};
      });
      assert.equal(duringDrag.displacement, -duringDrag.distance);
      assert.equal(duringDrag.movingDuration, '0s');
      assert(Number.parseFloat(duringDrag.neighborDuration) > 0);
      assert.equal(duringDrag.neighboringAnimation, true);

      const release = await dropPage.evaluate(() => {
        const {order, untouched, neighbor, moving, initialY, input, neighborMotion} = window.dropGesture;
        const before = moving.getBoundingClientRect().top;
        const stationary = untouched.getBoundingClientRect().top;
        const readers = Array.from(order.children, row => [row, row.getBoundingClientRect, row.getBoundingClientRect()]);
        let geometryReads = 0;
        readers.forEach(([row, read, last]) => {
          row.getBoundingClientRect = () => { geometryReads += 1; return last; };
        });
        try {
          // A release can carry a different pointer coordinate from the last painted move.
          input(document.getElementById('ew-backdrop') || document, 'mouseup', initialY);
        } finally {
          readers.forEach(([row, read]) => { row.getBoundingClientRect = read; });
        }
        return {before, after:moving.getBoundingClientRect().top, geometryReads, stationary,
          continues:neighbor.getAnimations().includes(neighborMotion)};
      });
      assert.equal(release.geometryReads, 0, 'drop must not resample row geometry');
      assert.equal(release.after, release.before, 'the released row starts at its last painted position');
      assert.equal(release.continues, true, 'the displaced row continues the same transition');
      await dropPage.clock.runFor(64);
      const settling = await dropPage.evaluate(() => {
        const {moving, untouched, targetTop, neighborMotion} = window.dropGesture;
        const top = moving.getBoundingClientRect().top;
        neighborMotion.finish();
        return {top, targetTop, stationary:untouched.getBoundingClientRect().top};
      });
      assert(settling.targetTop < settling.top && settling.top < release.before);
      assert.equal(settling.stationary, release.stationary);
      await dropPage.clock.runFor(165);
      const landed = await dropPage.evaluate(() => {
        const {order, moving, untouched} = window.dropGesture;
        return {order:Array.from(order.children, row => row.dataset.battle),
          top:moving.getBoundingClientRect().top, stationary:untouched.getBoundingClientRect().top,
          cssMotion:getComputedStyle(moving).transitionDuration};
      });
      assert.deepEqual(landed, {order:[battles[0].id, battles[2].id, battles[1].id],
        top:settling.targetTop, stationary:release.stationary, cssMotion:'0s'});
    } finally {
      await dropPage.close();
    }

    for (const [index, language] of Object.keys(catalog).entries()) {
      const value = prompt(language, index + 10, 2, 360);
      await draw(value);
      assert.equal(await checked(), 0);
      assert.equal(await page.locator('#ew-bonus-use-label').textContent(), value.messages.bonus_use);
      await page.locator('#ew-close').focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'ew-bonus-' + battles[0].id + '-use');
      await page.keyboard.press('Space');
      assert.equal(await choice(battles[0]).getAttribute('aria-checked'), 'true');
      assert.equal(await bonusCount(), value.messages.bonus_to_assign.replace('{0}', '1').replace('{1}', '2'));
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'ew-bonus-' + battles[0].id + '-down');
      assert.equal(await list.getAttribute('aria-labelledby'), 'ew-bonus-use-label');
      const footer = await page.locator('.ew-actions').boundingBox();
      assert(footer.x >= 0 && footer.x + footer.width <= 360 && footer.y + footer.height <= 640, language);
      await page.keyboard.press('Escape');
      assert.deepEqual(await lastAction(), {action:'cancel', generation:String(index + 10)});
    }

    const estimate = {...battles[0], wn8:980, wn8_hint:catalog.pl['exit_wait.wn8_damage_hint']};
    const mousePrompt = prompt('pl', 30, 2, 360, [estimate, battles[1], battles[2]]);
    await draw(mousePrompt);
    const rating = list.locator('[data-battle="' + battles[0].id + '"] .ew-bonus-wn8');
    const figure = rating.locator('.ss-map-battle-wn8-value');
    const label = rating.locator('.ss-map-battle-wn8-label');
    const inkColor = node => node.evaluate(element => getComputedStyle(element).color);
    assert.equal(await rating.textContent(), 'WN8 980');
    assert.equal(await rating.getAttribute('title'), estimate.wn8_hint);
    assert.equal(await inkColor(figure), 'rgb(215, 182, 0)');
    assert.equal(await inkColor(label), await inkColor(figure));
    await choice(battles[0]).click();
    await choice(battles[1]).click();
    const third = await rowCenter(page, battles[2]);
    const first = await rowCenter(page, battles[0]);
    const thirdRow = list.locator('[data-battle="' + battles[2].id + '"]');
    const thirdBox = await thirdRow.boundingBox();
    await page.mouse.move(third.x, third.y);
    await page.mouse.down();
    await page.mouse.move(third.x + 70, third.y);
    assert.equal(await list.locator('.ew-bonus-dragging').count(), 0, 'sideways motion does not start reordering');
    await page.mouse.move(third.x + 70, first.y - 5, {steps:4});
    assert.equal(await list.locator('.ew-bonus-dragging').count(), 1);
    assert.equal((await thirdRow.boundingBox()).x, thirdBox.x, 'the grabbed row keeps its horizontal position');
    assert.deepEqual(await labels(), battles.map(battle => battle.label), 'hovering does not commit the order');
    assert.equal(await list.locator('[data-battle]').first().evaluate(row =>
      Number.parseFloat(getComputedStyle(row).transitionDuration) > 0 && row.style.transform !== ''), true);
    await draw({...mousePrompt, pending_count:2, bonus:{...mousePrompt.bonus,
      battles:[{...battles[0], wn8:2250}, {...battles[1], wn8:0}, battles[2]]}});
    assert.equal(await list.locator('.ew-bonus-dragging').count(), 1, 'a result refresh keeps the gesture');
    assert.equal(await list.locator('[data-battle]').first().evaluate(row =>
      Number.parseFloat(getComputedStyle(row).transitionDuration) > 0), true);
    assert.equal(await rating.textContent(), 'WN8 2250');
    assert.equal(await rating.getAttribute('title'), '');
    assert.equal(await inkColor(figure), 'rgb(74, 146, 183)');
    assert.equal(await inkColor(label), await inkColor(figure));
    const zero = list.locator('[data-battle="' + battles[1].id + '"] .ss-wn8-low-ink');
    assert.equal(await zero.textContent(), '0');
    assert.equal(await inkColor(zero), 'rgb(0, 0, 0)');
    assert.equal(await zero.evaluate(node => getComputedStyle(node).backgroundColor), 'rgba(180, 192, 166, 0.65)');
    await page.mouse.up();
    const draggedOrder = [battles[2], battles[0], battles[1]];
    await waitForSettle(page);
    assert.equal(await list.locator('[data-battle]').first().evaluate(row =>
      getComputedStyle(row).transitionDuration), '0s');
    assert.deepEqual(await labels(), draggedOrder.map(battle => battle.label));
    assert.equal(await choice(battles[0]).getAttribute('aria-checked'), 'true');
    assert.equal(await choice(battles[2]).getAttribute('aria-checked'), 'false');
    assert.equal(await choice(battles[1]).isVisible(), false);
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(30, draggedOrder, 2, [battles[0]]));
    await waitForSettle(page);
    const currentFirst = await rowCenter(page, battles[2]);
    const currentLast = await rowCenter(page, battles[1]);
    await page.mouse.move(currentFirst.x, currentFirst.y);
    await page.mouse.down();
    await page.mouse.move(currentLast.x, currentLast.y + 6, {steps:3});
    assert.equal(await list.locator('.ew-bonus-dragging').count(), 1);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await waitForSettle(page);
    assert.equal(await list.locator('.ew-bonus-dragging').count(), 0);
    assert.deepEqual(await labels(), draggedOrder.map(battle => battle.label));
    assert.deepEqual(await lastAction(), confirmation(30, draggedOrder, 2, [battles[0]]));
    const topSlot = await rowCenter(page, battles[2]);
    const nextSlot = await rowCenter(page, battles[0]);
    await page.mouse.move(topSlot.x, topSlot.y);
    await page.mouse.down();
    await page.mouse.move(topSlot.x, topSlot.y + Math.round((nextSlot.y - topSlot.y) * 0.65));
    await page.mouse.up();
    await waitForSettle(page);
    assert.deepEqual(await labels(), rearranged.map(battle => battle.label), 'crossing half a slot reorders the rows');
    assert.equal(await choice(battles[0]).getAttribute('aria-checked'), 'true');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await list.locator('[data-battle]').first().evaluate(row =>
      getComputedStyle(row).transitionDuration), '0s');

    const longList = Array.from({length:9}, (_, index) => ({id:String(610001234580 + index), label:'Battle ' + (index + 1)}));
    const scaled = prompt('pl', 31, 2, 360, longList);
    scaled.viewport.scale = 1.25;
    await draw(scaled);
    const longStart = await rowCenter(page, longList[0]);
    const longBox = await list.boundingBox();
    await page.mouse.move(longStart.x, longStart.y);
    await page.mouse.down();
    await page.mouse.move(longStart.x, longBox.y + longBox.height - 2, {steps:4});
    await page.waitForFunction(() => {
      const item = document.getElementById('ew-bonus-order');
      return item.scrollTop >= item.scrollHeight - item.clientHeight - 1;
    }, undefined, {timeout:3000});
    await page.mouse.up();
    assert.equal((await labels()).at(-1), longList[0].label);

    const touchPage = await browser.newPage({viewport:{width:360, height:640}, hasTouch:true});
    try {
      await openExitPreview(touchPage, errors);
      await touchPage.evaluate(value => window.GRZExitWait.update(value), prompt('pl', 35, 2, 360));
      const start = await rowCenter(touchPage, battles[0]);
      const last = await rowCenter(touchPage, battles[2]);
      const input = await touchPage.context().newCDPSession(touchPage);
      await input.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[start]});
      await input.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:start.x, y:last.y + 8}]});
      await input.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      await waitForSettle(touchPage);
      assert.deepEqual(await touchPage.locator('#ew-bonus-order .ew-bonus-name').allTextContents(),
        [battles[1], battles[2], battles[0]].map(battle => battle.label));
    } finally {
      await touchPage.close();
    }

    await draw(prompt('pl', 36, 2, 360));
    const wheel = (battle, deltaY, time, deltaX = 0) => list.locator('[data-battle="' + battle.id + '"]').evaluate(
      (row, event) => {
        const now = Date.now;
        Date.now = () => event.time;
        try {
          return !row.dispatchEvent(new WheelEvent('wheel', {...event, bubbles:true, cancelable:true}));
        } finally {
          Date.now = now;
        }
      }, {deltaY,time,deltaX});
    assert.equal(await wheel(battles[1], -980, 1000), true);
    const afterWheel = [battles[1], battles[0], battles[2]];
    assert.deepEqual(await labels(), afterWheel.map(row => row.label));
    assert.equal(await wheel(battles[2], -140, 1230), true);
    assert.equal(await wheel(battles[2], -140, 1599), true);
    assert.deepEqual(await labels(), afterWheel.map(row => row.label), 'a long burst keeps the cooldown active');
    assert.equal(await wheel(battles[2], -25, 1999, 100), false, 'horizontal input stays available');
    assert.equal(await wheel(battles[2], -980, 1999), true);
    const afterQuiet = [battles[1], battles[2], battles[0]];
    assert.deepEqual(await labels(), afterQuiet.map(row => row.label));
    assert.equal(await wheel(battles[2], 980, 2400), true);
    assert.deepEqual(await labels(), afterWheel.map(row => row.label));
    assert.equal(await list.evaluate(node => node.dispatchEvent(new WheelEvent('wheel', {deltaY:40, bubbles:true,
      cancelable:true}))), true, 'scrolling the gutter is left to the list');

    const nativePage = await browser.newPage({viewport:{width:800, height:640}});
    try {
      await openExitPreview(nativePage, errors, prompt('pl', 37, 2, 800));
      const nativeList = nativePage.locator('#ew-bonus-order');
      const backdrop = nativePage.locator('#ew-backdrop');
      assert.equal(await backdrop.count(), 1, 'a transparent backdrop covers the native viewport');
      assert.deepEqual(await backdrop.boundingBox(), {x:0, y:0, width:800, height:640});
      const blocked = await nativePage.evaluate(() => {
        const backdrop = document.getElementById('ew-backdrop');
        const menu = document.createElement('button');
        menu.style.cssText = 'position:absolute; left:4px; top:4px; width:90px; height:40px';
        document.body.insertBefore(menu, backdrop);
        window.backgroundClicks = 0;
        menu.addEventListener('click', () => { window.backgroundClicks += 1; });
        const hit = document.elementFromPoint(10, 10);
        const before = window.handledInput;
        const names = ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart', 'touchend'];
        const canceled = names.every(type => !hit.dispatchEvent(new Event(type, {bubbles:true, cancelable:true})));
        return {target:hit.id, canceled, native:window.handledInput - before, expected:names.length};
      });
      assert.deepEqual(blocked, {target:'ew-backdrop', canceled:true, native:blocked.expected, expected:blocked.expected});
      await nativePage.locator('#ew-wait').focus();
      await nativePage.mouse.click(10, 10);
      assert.equal(await nativePage.evaluate(() => document.activeElement.id), 'ew-wait');
      assert.equal(await nativePage.evaluate(() => window.backgroundClicks), 0);
      assert.deepEqual(await nativePage.evaluate(() => window.actions), []);
      assert.equal(await nativePage.locator('#ew-dialog').isVisible(), true);

      await nativePage.setViewportSize({width:920, height:720});
      const resized = prompt('pl', 37, 2, 920);
      resized.viewport.height = 720;
      await nativePage.evaluate(value => window.GRZExitWait.update(value), resized);
      assert.deepEqual(await backdrop.boundingBox(), {x:0, y:0, width:920, height:720});
      const centered = await nativePage.locator('#ew-dialog').boundingBox();
      assert.equal(centered.x + centered.width / 2, 460);
      assert.equal(centered.y + centered.height / 2, 360);
      await nativeList.locator('[data-battle="' + battles[1].id + '"]').dispatchEvent('wheel', {deltaY:120, cancelable:true});
      await waitForSettle(nativePage);
      assert.deepEqual(await nativeList.locator('.ew-bonus-name').allTextContents(), afterWheel.map(row => row.label));
      await nativePage.locator('#ew-cancel').click();
      assert.deepEqual(await nativePage.evaluate(() => window.actions), [{action:'return_to_garage', generation:'37'}]);
      assert.equal(await backdrop.evaluate(node => {
        window.GRZExitWait.destroy();
        return node.dispatchEvent(new Event('click', {bubbles:true, cancelable:true}));
      }), true);
    } finally {
      await nativePage.close();
    }
    assert.deepEqual(errors, []);
    console.log('Exit wait UI passed for all languages, reorder controls and the modal input backdrop');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

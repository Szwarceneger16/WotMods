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
  return {
    state:'prompt', reason:'', generation, language, pending_count:suppliedBattles.length,
    title:get('title_prompt'), body:get('body_prompt'), messages,
    viewport:{width, height:640, scale:1},
    bonus:{quota, count:quota === null ? get('bonus_unavailable') : get('bonus_left').replace('{0}', String(quota)),
      battles:suppliedBattles}
  };
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.GRZ_CHROME || undefined, headless:true});
  try {
    const page = await browser.newPage({viewport:{width:360, height:640}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('http://grz-exit.test/**', async route => {
      const file = path.basename(new URL(route.request().url()).pathname);
      if (!['ExitWait.html', 'exit_wait.js', 'exit_wait.css', 'session_stats.css', 'session_stats_camo.png'].includes(file)) {
        await route.abort();
        return;
      }
      const contentTypes = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png'};
      await route.fulfill({contentType:contentTypes[path.extname(file)], path:path.join(root, 'ui', file)});
    });
    await page.addInitScript(() => {
      window.actions = [];
      window.model = {onAction: args => { if (args.action !== 'layout') window.actions.push(args); }};
    });
    await page.goto('http://grz-exit.test/ExitWait.html');

    const draw = payload => page.evaluate(value => window.GRZExitWait.update(value), payload);
    const list = page.locator('#ew-bonus-order');
    const checks = list.getByRole('checkbox');
    const choice = battle => page.locator('#ew-bonus-' + battle.id + '-use');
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
    assert.equal(await list.getByRole('button').count(), 6);
    assert.equal(await checks.count(), 2);
    assert.equal(await checked(), 0);
    assert.equal(await page.locator('#ew-bonus-count').textContent(), 'Pozostałe premie na dziś: 2');
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'1'});
    await choice(battles[0]).click();
    await choice(battles[1]).click();
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(1, battles, 2, battles.slice(0, 2)));
    await choice(battles[0]).click();
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(1, battles, 2, [battles[1]]));
    await list.getByRole('button', {name:'Przesuń wyżej ' + battles[2].label}).click();
    const rearranged = [battles[0], battles[2], battles[1]];
    assert.deepEqual(await labels(), rearranged.map(battle => battle.label));
    assert.equal(await choice(battles[1]).count(), 0);
    assert.equal(await checked(), 0);
    await choice(battles[2]).click();
    await draw({...polish, pending_count:2});
    assert.equal(await choice(battles[2]).getAttribute('aria-checked'), 'true');
    assert.deepEqual(await labels(), rearranged.map(battle => battle.label));
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(1, rearranged, 2, [battles[2]]));

    await draw(prompt('pl', 2, 0, 360));
    assert.equal(await checks.count(), 0);
    assert.equal(await list.getByRole('button').count(), 6);
    assert.deepEqual(await labels(), battles.map(battle => battle.label));
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'2'});
    await draw(prompt('pl', 2, null, 360));
    assert.equal(await page.locator('#ew-bonus-count').textContent(), catalog.pl['exit_wait.bonus_unavailable']);
    assert.equal(await list.getByRole('button').count(), 6);
    await draw(prompt('pl', 3, 2, 360, [battles[0]]));
    assert.equal(await checks.count(), 1);
    assert.equal(await list.getByRole('button').count(), 0);
    await choice(battles[0]).click();
    await wait.click();
    assert.deepEqual(await lastAction(), confirmation(3, [battles[0]], 2, [battles[0]]));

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
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'ew-bonus-' + battles[0].id + '-down');
      assert.equal(await list.getAttribute('aria-labelledby'), 'ew-bonus-use-label');
      const footer = await page.locator('.ew-actions').boundingBox();
      assert(footer.x >= 0 && footer.x + footer.width <= 360 && footer.y + footer.height <= 640, language);
      await page.keyboard.press('Escape');
      assert.deepEqual(await lastAction(), {action:'cancel', generation:String(index + 10)});
    }
    assert.deepEqual(errors, []);
    console.log('Exit wait bonus UI passed for all catalog languages');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

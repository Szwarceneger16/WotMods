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
    bonus:{quota, count:get('bonus_left').replace('{0}', String(quota)), battles:suppliedBattles}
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
    const check = page.getByRole('checkbox');
    const list = page.locator('#ew-bonus-order');
    const wait = page.locator('#ew-wait');
    const lastAction = () => page.evaluate(() => window.actions[window.actions.length - 1]);
    const polish = prompt('pl', 1, 1, 360);
    assert.equal(await draw(polish), true);
    assert.equal(await check.getAttribute('aria-checked'), 'false');
    assert.equal(await page.locator('#ew-bonus-count').textContent(), 'Pozostałe premie na dziś: 1');
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'1'});
    await check.click();
    await list.getByRole('button', {name:'Przesuń wyżej ' + battles[1].label}).click();
    const rearranged = [battles[1], battles[0], battles[2]];
    assert.deepEqual(await list.locator('.ew-bonus-name').allTextContents(), rearranged.map(battle => battle.label));
    await draw({...polish, pending_count:2});
    assert.equal(await check.getAttribute('aria-checked'), 'true');
    assert.deepEqual(await list.locator('.ew-bonus-name').allTextContents(), rearranged.map(battle => battle.label));
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'1', bonusOrder:rearranged.map(battle => battle.id).join(','), bonusQuota:'1'});

    await draw(prompt('pl', 2, 0, 360));
    assert(await check.isDisabled());
    assert.equal(await check.getAttribute('aria-checked'), 'false');
    assert.equal(await list.isVisible(), false);
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'2'});
    await draw(prompt('pl', 3, 2, 360, [battles[0]]));
    await check.click();
    assert.equal(await list.isVisible(), false);
    await wait.click();
    assert.deepEqual(await lastAction(), {action:'wait', generation:'3', bonusOrder:battles[0].id, bonusQuota:'2'});

    for (const [index, language] of Object.keys(catalog).entries()) {
      const value = prompt(language, index + 10, 2, 360);
      await draw(value);
      assert.equal(await check.getAttribute('aria-checked'), 'false');
      assert.equal((await check.textContent()).trim(), value.messages.bonus_use);
      await page.locator('#ew-close').focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'ew-bonus-use');
      await page.keyboard.press('Space');
      assert.equal(await check.getAttribute('aria-checked'), 'true');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'ew-bonus-' + battles[0].id + '-down');
      assert.equal(await list.getAttribute('aria-labelledby'), 'ew-bonus-order-label');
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

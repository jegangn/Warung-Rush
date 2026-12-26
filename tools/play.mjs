// Dev tool: plays the real game in a real browser, by touch, with the headless bot doing the cooking.
// Usage: node tools/play.mjs [chromium|webkit] [--speed 20]   (no browser name = both). Exit code 0 when everything passed.
// Pass 1: a new save through title, Tok Wan's note, map, briefing, kitchen, receipt, shop, map, day 2.
// Pass 2: a save with three medals cooks today's Daily Special.
// Pass 3: a rich save, one day at each later venue.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DAYS, DISHES, TECHNIQUES, UPGRADES } from '../js/data/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = await import('file:///C:/dev/node_modules/playwright/index.mjs');
const args = process.argv.slice(2);
const speed = args.includes('--speed') ? +args[args.indexOf('--speed') + 1] : 20;
const browsers = ['chromium', 'webkit'].filter((b) => args.includes(b));

const KEY = 'warung-rush-2-save';
// The tutorial and the technique cards stop the clock and would stall the bot.
const seen = { intro: ['tutorial'], techniques: Object.keys(TECHNIQUES) };
const RICH = {
  v: 1, rm: 500, seen,
  medals: Object.fromEntries(DAYS.map((d) => [d.id, { medal: 1, rating: 0.5, santai: false }])),
  upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, Math.min(2, u.costs.length)])),
};
// The special copies one of the medalled days: only short ones here.
const THREE = { v: 1, rm: 50, seen: { ...seen, intro: ['tutorial', 'venue1'] }, medals: Object.fromEntries(DAYS.slice(0, 3).map((d) => [d.id, RICH.medals[d.id]])) };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return void res.writeHead(404).end('not found');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

async function run(name) {
  const browser = await pw[name].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    // This test server has no save server: the game's one question to it is expected to fail.
    page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/api/save')) errors.push(`console: ${m.text()} (${m.location().url})`); });
    page.on('pageerror', (e) => errors.push(`page: ${e.stack ?? e.message}`));

    const screen = (id) => page.waitForSelector(`.screen-${id}`);
    const tap = (selector, options) => page.locator(selector, options).first().tap();
    const savedGame = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);
    async function start(save) {
      await page.goto(url);
      await page.evaluate(([key, s]) => localStorage.setItem(key, JSON.stringify(s)), [KEY, save]);
      await page.reload();
      await screen('title');
      await tap('.chalk-line', { hasText: 'START' });
      await screen('map');
    }

    /** From the map: open the day, set a menu, let the bot cook it, end on the receipt. */
    async function playDay(id) {
      const day = DAYS.find((d) => d.id === id);
      await page.locator('.photo').nth(day.venue - 1).tap();
      await page.locator('.day-list .day').nth(day.n - 1).tap();
      await screen('briefing');
      const start = page.locator('.enamel-btn');
      const pick = (dish) => page.locator('.dish-card', { has: page.getByText(dish.name, { exact: true }) });
      const drink = (d) => d.category === 'drink';
      if (!day.required.some((r) => drink(DISHES[r]))) await pick(DISHES.teh_tarik).tap();
      while (await start.isDisabled()) await page.locator('.dish-card:not(.picked)').first().tap();
      const picked = await page.locator('.slot:not(.empty)').count();
      assert.equal(picked, day.slots, `${id}: menu size`);
      const { result, save } = await cook(id);
      assert.ok(save.medals[id].medal >= result.medal, `${id}: medal not saved`);
    }

    /** From the map: today's special, whose menu is set. Its envelope is paid on top of the till. */
    async function playDaily() {
      await tap('.daily-slate');
      await screen('briefing');
      const { before, result, save } = await cook('daily');
      assert.ok(save.daily.medal > 0, 'daily: medal not saved');
      assert.equal(await page.locator('.row.envelope span').last().textContent(), `RM ${25 * save.daily.medal}.00`);
      assert.equal((save.rm - before.rm).toFixed(2), (result.total + 25 * save.daily.medal).toFixed(2), 'daily: the till and the envelope');
    }

    /** From a briefing with a full menu: let the bot cook, end on the receipt. */
    async function cook(id) {
      const before = await savedGame();
      await tap('.enamel-btn');
      await screen('kitchen');
      await page.waitForFunction(() => window.__kitchen);
      const result = await page.evaluate((o) => Promise.race([
        window.__kitchen.bot(o),
        new Promise((_, no) => setTimeout(() => no(new Error(`the bot did not finish: phase ${window.__kitchen?.service.state.phase}, t ${window.__kitchen?.service.state.t}, paused ${window.__kitchen?.paused}`)), 180000)),
      ]), { speed });
      await screen('receipt');
      await page.waitForSelector('.medal-stamp .medal');
      const label = await page.locator('.medal-stamp .medal').getAttribute('aria-label');
      const save = await savedGame();
      assert.ok(result.medal >= 1, `${id}: medal ${result.medal}, rating ${result.rating}`);
      assert.equal(label, `${['', 'bronze', 'silver', 'gold'][result.medal]} medal`);
      assert.ok(save.rm > (before.rm ?? 0), `${id}: no money saved`);
      console.log(`  ${id}: ${label}, rating ${result.rating.toFixed(2)}, RM ${result.total.toFixed(2)}, ${result.stats.served} served`);
      return { before, result, save };
    }

    await start({ v: 1, seen });
    await tap('.venue-note .enamel-btn');
    assert.ok((await savedGame()).seen.intro.includes('venue1'), 'the note was not remembered');
    await playDay('v1d1');
    assert.ok('first_plate' in (await savedGame()).trophies, 'no trophy for the first customer');
    await page.waitForSelector('.printed .prizes');
    await tap('.torn', { hasText: 'SHOP' });
    await screen('shop');
    assert.ok((await savedGame()).rm > 0, 'no money in the shop');
    assert.notEqual(await page.locator('.cash-tin b').textContent(), 'RM 0.00');
    await tap('.shop-back');
    await screen('map');
    await playDay('v1d2');

    await start(THREE);
    await playDaily();

    await start(RICH);
    for (const id of ['v2d3', 'v3d4', 'v4d5', 'v5d8']) {
      await playDay(id);
      await tap('.torn', { hasText: 'MAP' });
      await screen('map');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

let failed = false;
for (const name of browsers.length ? browsers : ['chromium', 'webkit']) {
  console.log(name);
  const t0 = Date.now();
  try {
    await run(name);
    console.log(`  passed in ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) {
    failed = true;
    console.log(`  FAILED: ${e.stack ?? e}`);
  }
}
server.close();
process.exit(failed ? 1 : 0);

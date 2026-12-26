// Dev tool: plays out online save between a phone and an iPad against the real handler with a database in memory.
// Usage: node tools/sync.mjs [shots-dir]      Exit code 1 when a check fails.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeHandler } from '../server/save-handler.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = await import(pathToFileURL('C:/dev/node_modules/playwright/index.mjs').href);
const shots = process.argv[2];

const rows = new Map();
const sql = { async query(text, p = []) {
  if (text.startsWith('select')) return rows.has(p[0]) ? [{ data: rows.get(p[0]) }] : [];
  if (text.startsWith('insert')) rows.set(p[0], JSON.parse(p[1]));
  return [];
} };
const handle = makeHandler(sql);
let api = 'on'; // 'on' | 'down' (server errors) | 'none' (a site without a server, like GitHub Pages)

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/save' && api !== 'none') {
    if (api === 'down') return res.writeHead(500).end();
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const answer = await handle(new Request('http://x/api/save', { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
    res.writeHead(answer.status, Object.fromEntries(answer.headers));
    return res.end(await answer.text());
  }
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404, { 'content-type': 'text/html' }).end('not found');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

let failed = 0;
function check(what, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
}

const browser = await pw.webkit.launch();
async function device(w, h, save) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(`no page error at ${w}x${h}`, false, e.message));
  await page.goto(url);
  if (save) await page.evaluate((s) => localStorage.setItem('warung-rush-2-save', JSON.stringify(s)), save);
  // WebKit reports a request cut off by a reload as a page error: let the game's first question finish.
  await page.waitForFunction(() => window.__app?.cloud && window.__app.cloud.online !== null);
  await page.reload();
  await page.waitForFunction(() => window.__app?.cloud && window.__app.cloud.online !== null && document.querySelector('.screen-title'));
  page.settings = async () => { await page.evaluate(() => window.__app.go('settings')); await page.waitForSelector('.online', { state: 'attached' }); await page.waitForTimeout(400); };
  page.says = () => page.locator('.online .engraved').innerText();
  page.shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}-${w}.png`) }); };
  // Every part of the panel must lie inside it, and the panel inside the stage.
  page.fits = () => page.evaluate(() => {
    const p = document.querySelector('.panel').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect();
    const out = [...document.querySelectorAll('.panel .control, .panel .control *')].filter((n) => { const r = n.getBoundingClientRect(); return r.width && (r.left < p.left - 1 || r.right > p.right + 1 || r.top < p.top - 1 || r.bottom > p.bottom + 1); });
    return p.top >= s.top - 1 && p.bottom <= s.bottom + 1 && !out.length ? '' : `outside: ${out.map((n) => n.className || n.tagName).join()}`;
  });
  return page;
}
const gold = { medal: 3, rating: 1, santai: false };
const played = { v: 1, rm: 250.5, at: 1000, medals: { v1d1: gold, v1d2: gold }, upgrades: { bay: 1 }, dishes: [], totals: { served: 40, happy: 38, perfect: 30, rushes: 2 } };

// 1. the phone turns online save on
const phone = await device(852, 393, played);
await phone.settings();
check('phone: the row fits before it is on', !(await phone.fits()), await phone.fits());
await phone.shot('off');
await phone.locator('.online .steel-btn', { hasText: 'TURN ON' }).tap();
await phone.waitForSelector('.online output.code');
const code = await phone.locator('.online output.code').innerText();
check('phone: gets a code', /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code));
check('phone: the save is on the server', rows.get(code)?.medals?.v1d2?.medal === 3);
check('phone: the row fits with the code showing', !(await phone.fits()), await phone.fits());
await phone.shot('on');

// 2. the iPad joins with the code
const ipad = await device(1024, 768);
await ipad.settings();
// Something was tapped on the iPad before joining (the lesson, a setting): it must not count as newer play.
await ipad.evaluate(() => window.__app.commit(window.__app.save));
await ipad.locator('.online .steel-btn', { hasText: 'I HAVE A CODE' }).tap();
await ipad.locator('.online input.code').fill('abcd efgh jkmn');
await ipad.locator('.online .steel-btn', { hasText: 'OK' }).tap();
await ipad.waitForFunction(() => /No game/.test(document.querySelector('.online .engraved').textContent));
check('ipad: a wrong code is refused and makes no game', rows.size === 1, await ipad.says());
check('ipad: the row fits while typing', !(await ipad.fits()), await ipad.fits());
await ipad.shot('enter');
await ipad.locator('.online input.code').fill(code.toLowerCase().replaceAll('-', ' '));
await ipad.locator('.online input.code').press('Enter');
await ipad.waitForSelector('.online output.code');
const got = await ipad.evaluate(() => window.__app.save);
check('ipad: has the phone\'s game', got.rm === 250.5 && got.medals.v1d2?.medal === 3 && got.upgrades.bay === 1);
check('ipad: the game survives a reload', await (async () => { await ipad.evaluate(() => window.__app.cloud.sync()); await ipad.reload(); await ipad.waitForFunction(() => window.__app?.cloud && window.__app.cloud.online !== null); return ipad.evaluate(() => window.__app.save.medals.v1d1?.medal === 3 && !!window.__app.cloud.code); })());
await ipad.shot('joined');

// 3. play on the iPad, pick the phone up again
await ipad.evaluate(() => { const a = window.__app; a.commit({ ...a.save, rm: 999, medals: { ...a.save.medals, v1d3: { medal: 2, rating: 0.8, santai: false } } }); });
await ipad.waitForTimeout(3200);
check('ipad: a new day reaches the server by itself', rows.get(code).medals.v1d3?.medal === 2);
await phone.evaluate(() => window.__app.go('map', { venue: 1 }));
await phone.evaluate(() => window.__app.cloud.sync());
check('phone: has the iPad\'s day and money', await phone.evaluate(() => window.__app.save.rm === 999 && window.__app.save.medals.v1d3?.medal === 2));
check('phone: the map redrew with the new medal', await phone.evaluate(() => !!document.querySelector('.screen-map')));

// 4. the server is down: play goes on, the change arrives later
api = 'down';
await phone.evaluate(() => { const a = window.__app; a.commit({ ...a.save, rm: 1234 }); return a.cloud.sync(); });
await phone.settings();
check('phone: says there is no connection', /No connection/.test(await phone.says()), await phone.says());
api = 'on';
await phone.evaluate(() => window.__app.cloud.sync());
check('phone: the change arrives when the server is back', rows.get(code).rm === 1234);

// 5. start over on the iPad: the phone follows
await ipad.settings();
check('ipad: warns that every device is erased', /every device/.test(await ipad.locator('.danger').innerText()));
await ipad.locator('.danger .steel-btn').tap();
await ipad.locator('.danger .steel-btn.red').tap();
await ipad.waitForTimeout(3200);
await phone.evaluate(() => window.__app.cloud.sync());
check('phone: the game was started over here too', await phone.evaluate(() => window.__app.save.rm === 0 && !Object.keys(window.__app.save.medals).length));

// 6. turning it off keeps the device's copy
await phone.settings();
await phone.locator('.online .steel-btn', { hasText: 'TURN OFF' }).tap();
check('phone: off', await phone.evaluate(() => !window.__app.cloud.code && localStorage.getItem('warung-rush-2-code') === null));

// 7. a site without a server
api = 'none';
const plain = await device(852, 393, played);
await plain.settings();
await plain.waitForFunction(() => document.querySelector('.online').hidden).catch(() => {});
check('no server: the row is not shown', !(await plain.locator('.online').isVisible()));
await plain.shot('none');

await browser.close();
server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

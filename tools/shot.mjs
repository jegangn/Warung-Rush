// Dev tool: serve the repo on a random port, open a page in a headless browser, save a screenshot.
// Usage: node tools/shot.mjs <page[?query]> <out.png> [--w 1600] [--h 900] [--wait 800] [--webkit] [--eval "js"] [--full]
// Prints console errors and the --eval result. Exit code 1 when the page logged an error.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = await import(pathToFileURL('C:/dev/node_modules/playwright/index.mjs').href);

const args = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? dflt : args[i + 1];
};
const has = (name) => args.includes('--' + name);
const [page_, out] = args;
if (!page_ || !out) {
  console.error('usage: node tools/shot.mjs <page[?query]> <out.png> [--w N] [--h N] [--wait ms] [--webkit] [--eval js] [--full]');
  process.exit(2);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await (has('webkit') ? pw.webkit : pw.chromium).launch();
const ctx = await browser.newContext({
  viewport: { width: +flag('w', 1600), height: +flag('h', 900) },
  deviceScaleFactor: +flag('dpr', 1),
  hasTouch: has('touch'),
  serviceWorkers: 'block',
});
const page = await ctx.newPage();
let errors = 0;
page.on('console', (m) => { if (m.type() === 'error') { errors++; console.log('[console.error]', m.text()); } });
page.on('pageerror', (e) => { errors++; console.log('[pageerror]', e.message); });
page.on('requestfailed', (r) => console.log('[requestfailed]', r.url()));
await page.goto(`http://127.0.0.1:${port}/${page_.replace(/^\//, '')}`, { waitUntil: 'load' });
await page.waitForTimeout(+flag('wait', 800));
const js = flag('eval', null);
if (js) {
  const result = await page.evaluate(js);
  console.log('[eval]', JSON.stringify(result));
  await page.waitForTimeout(+flag('after', 300));
}
await page.screenshot({ path: out, fullPage: has('full') });
console.log('saved', out);
await browser.close();
server.close();
process.exit(errors ? 1 : 0);

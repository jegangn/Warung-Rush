// Dev tool: checks that the stage fills what is really on screen, centred, on phones and iPads:
// at load, after a turn to portrait and back, after the browser zooms the page, and that a pinch does not zoom.
// Usage: node tools/fit.mjs      Exit code 1 when a check fails.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pw = await import(pathToFileURL('C:/dev/node_modules/playwright/index.mjs').href);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const SIZES = [[852, 393], [932, 430], [667, 375], [1024, 768], [1180, 820], [1366, 1024]];
let failed = 0;

// Gaps between the stage and the visible part of the page, in real screen px.
const measure = () => {
  const vv = window.visualViewport, r = document.getElementById('stage').getBoundingClientRect();
  const k = vv.scale;
  return {
    zoom: +k.toFixed(3),
    left: Math.round((r.left - vv.offsetLeft) * k), right: Math.round((vv.offsetLeft + vv.width - r.right) * k),
    top: Math.round((r.top - vv.offsetTop) * k), bottom: Math.round((vv.offsetTop + vv.height - r.bottom) * k),
  };
};
function check(what, m) {
  const inside = Math.min(m.left, m.right, m.top, m.bottom) >= -1;
  const centred = Math.abs(m.left - m.right) <= 2 && Math.abs(m.top - m.bottom) <= 2;
  const fills = Math.min(m.left, m.top) <= 1;
  const ok = inside && centred && fills;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what} ${JSON.stringify(m)}`);
}

const browser = await pw.chromium.launch();
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector('#stage .screen'));
  check(`${w}x${h} at load`, await page.evaluate(measure));

  await page.setViewportSize({ width: h, height: w });
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(1300);
  check(`${w}x${h} after a turn and back`, await page.evaluate(measure));

  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Input.synthesizePinchGesture', { x: w / 2, y: h / 2, scaleFactor: 1.5, gestureSourceType: 'touch' }).catch(() => {});
  await page.waitForTimeout(300);
  const pinched = await page.evaluate(measure);
  if (pinched.zoom !== 1) failed++;
  console.log(`${pinched.zoom === 1 ? 'ok  ' : 'FAIL'} ${w}x${h} a pinch does not zoom (zoom ${pinched.zoom})`);

  // What iOS does and a desktop browser will not: the page left zoomed and shifted, the visible part reported apart.
  await page.evaluate(([w, h]) => {
    const k = 1.143, real = window.visualViewport;
    const fake = { scale: k, width: w / k, height: h / k, offsetLeft: 40, offsetTop: 20, addEventListener() {} };
    Object.defineProperty(window, 'visualViewport', { value: fake, configurable: true });
    real.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
  }, [w, h]);
  await page.waitForTimeout(100);
  check(`${w}x${h} left zoomed and shifted`, await page.evaluate(measure));
  await ctx.close();
}
await browser.close();
server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);

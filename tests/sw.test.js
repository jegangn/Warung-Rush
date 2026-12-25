// Runs sw.js against a fake cache and network.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../tools/precache.mjs';

const HOME = 'https://x.github.io/Warung-Rush/';

function worker(net) {
  const store = new Map(), on = {};
  const key = (r) => new URL(r.url ?? r, HOME).href;
  const cache = {
    match: async (r) => store.get(key(r))?.clone(),
    put: async (r, res) => void store.set(key(r), res),
  };
  const self = { addEventListener: (type, fn) => { on[type] = fn; } };
  new Function('self', 'caches', 'fetch', 'location', 'setTimeout', readFileSync(join(root, 'sw.js'), 'utf8'))(
    self, { open: async () => cache }, net, new URL(`${HOME}sw.js`), (fn) => setTimeout(fn, 20));
  return {
    store,
    async get(path, mode = 'no-cors') {
      let answer;
      const waits = [];
      on.fetch({ request: { url: key(path), method: 'GET', mode }, respondWith: (p) => { answer = p; }, waitUntil: (p) => waits.push(p) });
      const res = await answer;
      await Promise.all(waits);
      return res.text();
    },
  };
}
const never = () => new Promise(() => {});

test('online: the network answers and the installed version stays untouched', async () => {
  const sw = worker(async () => new Response('new'));
  sw.store.set(`${HOME}js/main.js`, new Response('old'));
  expect(await sw.get('js/main.js')).toBe('new');
  expect(await sw.store.get(`${HOME}js/main.js`).clone().text()).toBe('old');
});

test.each([
  ['offline', () => Promise.reject(new Error('offline'))],
  ['a connection that never answers', never],
  ['a server error', async () => new Response('busy', { status: 503 })],
])('%s: the installed version answers', async (_, net) => {
  const sw = worker(net);
  sw.store.set(HOME, new Response('page'));
  sw.store.set(`${HOME}js/main.js`, new Response('old'));
  expect(await sw.get('', 'navigate')).toBe('page');
  expect(await sw.get('js/main.js')).toBe('old');
});

test('after one file came from the cache, the rest of the load does too', async () => {
  let calls = 0;
  const sw = worker(async () => { if (calls++) return new Response('new'); throw new Error('offline'); });
  sw.store.set(HOME, new Response('page'));
  sw.store.set(`${HOME}js/main.js`, new Response('old'));
  await sw.get('', 'navigate');
  expect(await sw.get('js/main.js')).toBe('old');
});

test('recordings come from the cache, or from a network that may be slow', async () => {
  let calls = 0;
  const slow = async () => { calls++; await new Promise((r) => setTimeout(r, 60)); return new Response('sound'); };
  const sw = worker(slow); // the worker's own time limit is 20 ms here
  expect(await sw.get('audio/bell.mp3')).toBe('sound');
  expect(await sw.get('audio/bell.mp3')).toBe('sound');
  expect(calls).toBe(1);
});

test('fonts are kept once they load, failed answers are not', async () => {
  let status = 500;
  const sw = worker(async () => new Response('font', { status })), url = 'https://fonts.gstatic.com/a.woff2';
  await sw.get(url);
  expect(sw.store.has(url)).toBe(false);
  status = 200;
  await sw.get(url);
  expect(sw.store.has(url)).toBe(true);
});

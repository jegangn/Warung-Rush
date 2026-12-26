import { expect, test } from 'bun:test';
import { CODE, mergeSaves, newCode, readCode } from '../js/core/sync.js';
import { defaultSave } from '../js/app/save.js';
import { makeHandler } from '../server/save-handler.js';

const save = (over) => ({ ...defaultSave(), ...over });
const gold = { medal: 3, rating: 1, santai: false }, bronze = { medal: 1, rating: 0.5, santai: false };

test('a new code has the right shape and uses every byte', () => {
  expect(newCode()).toMatch(CODE);
  expect(newCode(new Uint8Array(12))).toBe('AAAA-AAAA-AAAA');
  expect(newCode(new Uint8Array(12).fill(31))).toBe('9999-9999-9999');
  expect(newCode()).not.toBe(newCode());
});

test('a typed code is tidied, a wrong one refused', () => {
  expect(readCode(' abcd efgh-jkmn ')).toBe('ABCD-EFGH-JKMN');
  for (const bad of ['', 'ABCD-EFGH', 'ABCD-EFGH-JKM1', 'ABCD-EFGH-JKMO', 'ABCD-EFGH-JKMNP']) expect(readCode(bad)).toBe('');
});

test('merging a save with itself changes nothing', () => {
  const a = save({ at: 5, rm: 40, medals: { v1d1: gold }, dishes: ['satay'], upgrades: { bay: 1 } });
  expect(JSON.stringify(mergeSaves(a, a))).toBe(JSON.stringify(a));
  expect(JSON.stringify(mergeSaves(a, JSON.parse(JSON.stringify(a))))).toBe(JSON.stringify(a));
});

test('nothing earned on either device is lost; money follows the last one played', () => {
  const phone = save({ at: 10, rm: 40, medals: { v1d1: bronze, v1d2: gold }, dishes: ['satay'], upgrades: { bay: 1 }, totals: { served: 30, happy: 20, perfect: 10, rushes: 1 }, endless: { 1: 12 } });
  const ipad = save({ at: 20, rm: 75, medals: { v1d1: gold, v1d3: bronze }, dishes: ['laksa'], upgrades: { bay: 2, well: 1 }, totals: { served: 25, happy: 25, perfect: 12, rushes: 0 }, ended: true });
  for (const m of [mergeSaves(phone, ipad), mergeSaves(ipad, phone)]) {
    expect(m.rm).toBe(75);
    expect(m.medals).toEqual({ v1d1: gold, v1d2: gold, v1d3: bronze });
    expect(m.dishes.sort()).toEqual(['laksa', 'satay']);
    expect(m.upgrades).toEqual({ bay: 2, well: 1 });
    expect(m.totals).toEqual({ served: 30, happy: 25, perfect: 12, rushes: 1 });
    expect(m.endless).toEqual({ 1: 12 });
    expect(m.ended).toBe(true);
  }
});

test('trophies of both devices are kept, with the earlier time', () => {
  const phone = save({ at: 10, trophies: { first_plate: 5, on_a_roll: 9, regulars: 0 } });
  const ipad = save({ at: 20, trophies: { first_plate: 7, on_a_roll: 3, regulars: 8, night_owl: 20 } });
  const both = { first_plate: 5, on_a_roll: 3, regulars: 0, night_owl: 20 };
  expect(mergeSaves(phone, ipad).trophies).toEqual(both);
  expect(mergeSaves(ipad, phone).trophies).toEqual(both);
  expect(mergeSaves(phone, save({ at: 30 })).trophies).toEqual(phone.trophies);
});

test('merge keeps the larger counts', () => {
  const daily = (over) => ({ ...defaultSave().daily, ...over });
  const phone = save({ at: 10, regulars: { Priya: 9, Raju: 1 }, mastery: { satay: 5 }, daily: daily({ date: '2026-12-25', medal: 3, streak: 6, best: 6, won: 4 }) });
  const ipad = save({ at: 20, regulars: { Priya: 2, Siti: 3 }, mastery: { satay: 8, pau: 1 }, daily: daily({ date: '2026-12-26', medal: 1, streak: 1, best: 2, won: 9 }) });
  for (const m of [mergeSaves(phone, ipad), mergeSaves(ipad, phone)]) {
    expect(m.regulars).toEqual({ Priya: 9, Raju: 1, Siti: 3 });
    expect(m.mastery).toEqual({ satay: 8, pau: 1 });
    expect(m.daily).toEqual(daily({ date: '2026-12-26', medal: 1, streak: 1, best: 6, won: 9 }));
  }
});

test("two devices cooked today's special: the better try and the later run are kept", () => {
  const daily = (over) => ({ ...defaultSave().daily, date: '2026-12-26', ...over });
  const phone = save({ at: 10, daily: daily({ medal: 3, rating: 0.95, streak: 4, last: '2026-12-26' }) });
  const ipad = save({ at: 20, daily: daily({ medal: 0, rating: 0, streak: 3, last: '2026-12-25' }) });
  for (const m of [mergeSaves(phone, ipad), mergeSaves(ipad, phone)]) {
    expect(m.daily).toMatchObject({ medal: 3, rating: 0.95, streak: 4, last: '2026-12-26' });
  }
});

test('settings stay this device\'s own', () => {
  const mine = save({ at: 1, settings: { ...defaultSave().settings, lefty: true } });
  const theirs = save({ at: 9, rm: 5 });
  expect(mergeSaves(mine, theirs).settings.lefty).toBe(true);
  expect(mergeSaves(mine, theirs).rm).toBe(5);
});

test('a game started over replaces the old one, on either side', () => {
  const old = save({ at: 50, rm: 900, medals: { v1d1: gold } });
  const fresh = save({ born: 60, at: 60 });
  expect(mergeSaves(old, fresh).medals).toEqual({});
  expect(mergeSaves(fresh, old).medals).toEqual({});
  expect(mergeSaves(old, fresh).rm).toBe(0);
});

// ---- the server ----

function fakeSql() {
  const rows = new Map();
  return {
    rows,
    async query(text, params = []) {
      if (text.startsWith('create')) return [];
      if (text.startsWith('select')) return rows.has(params[0]) ? [{ data: rows.get(params[0]) }] : [];
      rows.set(params[0], JSON.parse(params[1]));
      return [];
    },
  };
}
const ask = (handle, method, code, body) => handle(new Request('https://x/api/save', {
  method, headers: code ? { 'x-save-code': code } : {}, body: body && JSON.stringify(body),
}));

test('the server keeps a save under its code and gives it back', async () => {
  const sql = fakeSql(), handle = makeHandler(sql);
  expect(await (await ask(handle, 'GET')).json()).toEqual({ online: true });
  expect((await ask(handle, 'GET', 'ABCD-EFGH-JKMN')).status).toBe(404);
  const mine = save({ rm: 12, medals: { v1d1: gold } });
  expect((await ask(handle, 'PUT', 'ABCD-EFGH-JKMN', { save: mine })).status).toBe(200);
  const back = await ask(handle, 'GET', 'ABCD-EFGH-JKMN');
  expect(back.status).toBe(200);
  expect((await back.json()).save).toEqual(mine);
});

test('the server refuses bad codes, bad saves and saves that are too big', async () => {
  const sql = fakeSql(), handle = makeHandler(sql);
  expect((await ask(handle, 'GET', 'nope')).status).toBe(400);
  expect((await ask(handle, 'PUT', 'nope', { save: save() })).status).toBe(400);
  expect((await ask(handle, 'PUT', 'ABCD-EFGH-JKMN', { save: { v: 2 } })).status).toBe(400);
  expect((await ask(handle, 'PUT', 'ABCD-EFGH-JKMN', { save: save({ pad: 'x'.repeat(40000) }) })).status).toBe(413);
  expect((await handle(new Request('https://x/api/save', { method: 'PUT', headers: { 'x-save-code': 'ABCD-EFGH-JKMN' }, body: 'not json' }))).status).toBe(400);
  expect((await ask(handle, 'DELETE', 'ABCD-EFGH-JKMN')).status).toBe(405);
  // the game on another site (GitHub Pages) must be allowed to call it
  const pre = await ask(handle, 'OPTIONS');
  expect(pre.status).toBe(204);
  expect(pre.headers.get('access-control-allow-headers')).toContain('x-save-code');
  expect((await ask(handle, 'GET')).headers.get('access-control-allow-origin')).toBe('*');
  expect(sql.rows.size).toBe(0);
});

test('without a database the server says so, and a database error is not leaked', async () => {
  expect((await ask(makeHandler(null), 'GET')).status).toBe(503);
  const broken = makeHandler({ query: async () => { throw new Error('password=secret'); } });
  const res = await ask(broken, 'GET', 'ABCD-EFGH-JKMN');
  expect(res.status).toBe(500);
  expect(await res.text()).not.toContain('secret');
});

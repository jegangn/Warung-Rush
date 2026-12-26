import { beforeEach, expect, test } from 'bun:test';
import { defaultSave, loadSave, resetSave, writeSave } from '../js/app/save.js';
import { applyDayResult } from '../js/core/progress.js';

const KEY = 'warung-rush-2-save';

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

beforeEach(() => { globalThis.localStorage = fakeStorage(); });

test('no save gives the default', () => {
  expect(loadSave()).toEqual(defaultSave());
});

test.each(['not json {', '', 'null', '7', '"text"', '[]', '{"v":0}', '{"v":0,"rm":500}', '{"rm":500}'])(
  'unusable save %p gives the default',
  (raw) => {
    localStorage.setItem(KEY, raw);
    expect(loadSave()).toEqual(defaultSave());
  },
);

test('partial save keeps known fields and fills the rest', () => {
  localStorage.setItem(KEY, JSON.stringify({
    v: 1, rm: 42.5, medals: { v1d1: { medal: 3, rating: 0.95, santai: false } }, settings: { santai: true }, junk: 1,
  }));
  const want = defaultSave();
  want.rm = 42.5;
  want.medals = { v1d1: { medal: 3, rating: 0.95, santai: false } };
  want.settings.santai = true;
  expect(loadSave()).toEqual(want);
});

test('fields of the wrong type fall back to their default', () => {
  localStorage.setItem(KEY, JSON.stringify({
    v: 1, rm: null, medals: [], upgrades: 'x', dishes: {}, cosmetics: { owned: null }, settings: { sfx: '1' }, seen: 3,
  }));
  expect(loadSave()).toEqual(defaultSave());
});

test('writeSave then loadSave round-trips', () => {
  const save = defaultSave();
  save.rm = 120;
  save.upgrades.bay = 2;
  save.dishes.push('murtabak');
  save.settings.music = 0.5;
  save.seen.techniques.push('toss');
  save.lastMenu.v1d1 = ['teh_tarik', 'nasi_lemak'];
  writeSave(save);
  expect(loadSave()).toEqual(save);
});

test.each([
  ['never chose', { counter: 'counter_steel', owned: ['counter_steel', 'classic'] }, 'venue'],
  ['went back to steel after buying wood', { counter: 'counter_steel', owned: ['counter_steel', 'classic', 'counter_wood'] }, 'counter_steel'],
  ['uses a bought counter', { counter: 'counter_wood', owned: ['counter_steel', 'classic', 'counter_wood'] }, 'counter_wood'],
])('old save, counter: %s', (_, old, want) => {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, cosmetics: { plates: 'classic', ...old } }));
  const { cosmetics } = loadSave();
  expect(cosmetics.counter).toBe(want);
  expect(cosmetics.owned).toEqual(['venue', ...old.owned]);
});

test('steel chosen in a new save stays chosen', () => {
  const save = defaultSave();
  save.cosmetics.counter = 'counter_steel';
  writeSave(save);
  expect(loadSave()).toEqual(save);
});

test('an older save has its music switched off once, and the player can turn it back on', () => {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, settings: { sfx: 0.5, music: 0.8 }, seen: { intro: ['tutorial'] } }));
  const save = loadSave();
  expect(save.settings).toMatchObject({ sfx: 0.5, music: 0 });
  expect(save.seen.intro).toEqual(['tutorial', 'audio2']);
  save.settings.music = 0.6;
  writeSave(save);
  expect(loadSave()).toEqual(save);
});

test('music turned on in a new save stays on', () => {
  const save = defaultSave();
  expect(save.settings.music).toBe(0);
  save.settings.music = 1;
  writeSave(save);
  expect(loadSave()).toEqual(save);
});

test('resetSave stores and returns a fresh save', () => {
  writeSave({ ...defaultSave(), rm: 9 });
  const fresh = resetSave();
  // Stamped, so online save knows this game is newer than the one it replaces.
  expect(fresh.born).toBeGreaterThan(0);
  expect(fresh).toEqual({ ...defaultSave(), at: fresh.at, born: fresh.born });
  expect(loadSave()).toEqual(fresh);
});

test('blocked or full storage does not throw', () => {
  const fail = () => { throw new Error('blocked'); };
  globalThis.localStorage = { getItem: fail, setItem: fail };
  expect(loadSave()).toEqual(defaultSave());
  expect(() => writeSave(defaultSave())).not.toThrow();
});

test('damaged medal entries are dropped, good ones kept', () => {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, medals: { v1d1: null, v1d2: 3, v1d3: { medal: 2, rating: 0.8, santai: false } } }));
  expect(loadSave().medals).toEqual({ v1d3: { medal: 2, rating: 0.8, santai: false } });
});

test('a save from before trophies loads with none', () => {
  const { trophies: _, ...old } = defaultSave();
  localStorage.setItem(KEY, JSON.stringify({ ...old, rm: 5 }));
  expect(loadSave()).toMatchObject({ rm: 5, trophies: {} });
});

test('old save gains the new fields', () => {
  const { regulars: _, mastery: __, daily: ___, ...old } = defaultSave();
  localStorage.setItem(KEY, JSON.stringify({ ...old, rm: 5 }));
  expect(loadSave()).toEqual({ ...defaultSave(), rm: 5 });
  expect(loadSave()).toMatchObject({ regulars: {}, mastery: {},
    daily: { date: '', venue: 0, from: '', twist: '', menu: [], medal: 0, rating: 0, streak: 0, last: '', best: 0, won: 0 } });
});

test('regulars and mastery: values that are not numbers are dropped', () => {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, regulars: { Priya: 4, Raju: null, Siti: '9' }, mastery: { satay: 6, pau: {} } }));
  expect(loadSave()).toMatchObject({ regulars: { Priya: 4 }, mastery: { satay: 6 } });
  expect(Object.keys({ ...loadSave().regulars, ...loadSave().mastery })).toEqual(['Priya', 'satay']);
});

test('trophies: unknown ids are kept, values that are not numbers dropped', () => {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, trophies: { first_plate: 0, from_a_later_version: 12, regulars: null, night_owl: 'x', venue_1: true } }));
  expect(loadSave().trophies).toEqual({ first_plate: 0, from_a_later_version: 12 });
});

test.each([undefined, null, 7, { served: 'x', happy: null }])('an old save with totals %p loads and plays on', (totals) => {
  const { totals: _, ended: __, ...old } = defaultSave();
  localStorage.setItem(KEY, JSON.stringify({ ...old, rm: 80, medals: { v1d1: { medal: 2, rating: 0.8, santai: false } }, totals }));
  const save = loadSave();
  expect(save).toMatchObject({ rm: 80, totals: { served: 0, happy: 0, perfect: 0, rushes: 0 }, ended: false });
  const next = applyDayResult(save, 'v5d8', { medal: 1, rating: 0.6, total: 5, stats: { served: 4, happy: 3, sempurna: 2, rushes: 1 } }, 'normal');
  writeSave(next);
  expect(loadSave()).toMatchObject({ rm: 85, totals: { served: 4, happy: 3, perfect: 2, rushes: 1 }, ended: true });
});

test('a campaign finished before the ending existed is marked ended', () => {
  const { ended: _, ...old } = defaultSave();
  localStorage.setItem(KEY, JSON.stringify({ ...old, medals: { v5d8: { medal: 1, rating: 0.5, santai: false } } }));
  expect(loadSave().ended).toBe(true);
});

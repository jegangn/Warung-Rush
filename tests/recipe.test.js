import { test, expect } from 'bun:test';
import { makeRng } from '../js/core/rng.js';
import { resolveStages, modPrice, appliancesOf, batchesOf } from '../js/core/recipe.js';
import { DISHES, BATCHES, INGREDIENTS } from './fixtures.js';

const items = (dish, mods, stage = 0) => resolveStages(DISHES[dish], mods)[stage].items;

test('add mod appends the item', () => expect(items('mee_goreng', ['pedas'])).toEqual(['mee_kuning', 'taugeh', 'telur', 'cili_padi']));
test('remove mod drops the item', () => expect(items('nasi_lemak', ['tak_timun'])).toEqual(['nasi', 'sambal', 'kacang_bilis']));
test('swap mod replaces the item in place', () => expect(items('teh_tarik', ['kurang_manis'])).toEqual(['teh_pekat', 'susu_cair']));
test('double mod asks for the item twice', () => expect(items('nasi_lemak', ['sambal_lebih'])).toEqual(['nasi', 'sambal', 'sambal', 'timun', 'kacang_bilis']));
test('mods combine', () => expect(items('teh_tarik', ['kurang_manis', 'halia'])).toEqual(['teh_pekat', 'susu_cair', 'halia']));

test('resolveStages does not mutate or share the dish', () => {
  const before = JSON.stringify(DISHES.mee_goreng);
  const s = resolveStages(DISHES.mee_goreng, ['pedas', 'tak_limau']);
  s[1].actions[0].at = 9;
  expect(JSON.stringify(DISHES.mee_goreng)).toBe(before);
});

test('modPrice adds the priced mods', () => {
  expect(modPrice(DISHES.nasi_lemak, ['tambah_ayam', 'sambal_lebih', 'tak_timun'])).toBe(5);
  expect(modPrice(DISHES.nasi_lemak, [])).toBe(0);
});

test('appliancesOf covers cook stages and batch appliances', () => {
  expect([...appliancesOf(DISHES.mee_goreng, BATCHES)]).toEqual(['wok']);
  expect([...appliancesOf(DISHES.sup_ayam, BATCHES)]).toEqual(['fryer']);
  expect([...appliancesOf(DISHES.nasi_lemak, BATCHES)]).toEqual([]); // optional extras do not lock a dish
});
test('batchesOf includes batches that special requests can ask for', () => {
  expect([...batchesOf(DISHES.nasi_lemak, INGREDIENTS)].sort()).toEqual(['ayam_goreng', 'sambal']);
});

test('rng is seeded, in range and respects weights', () => {
  const a = makeRng(7), b = makeRng(7), c = makeRng(8);
  const seq = r => Array.from({ length: 20 }, () => r.next());
  const s = seq(a);
  expect(s).toEqual(seq(b));
  expect(s).not.toEqual(seq(c));
  expect(s.every(x => x >= 0 && x < 1)).toBe(true);
  for (let i = 0; i < 50; i++) {
    expect([0, 1, 2]).toContain(a.int(3));
    expect(a.weighted([{ w: 0, k: 'no' }, { w: 2, k: 'yes' }]).k).toBe('yes');
  }
});

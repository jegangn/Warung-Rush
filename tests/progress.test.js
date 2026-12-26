import { test, expect } from 'bun:test';
import { medalPoints, venueUnlocked, dayUnlocked, dishAvailable, kitchenConfig, applyDayResult, buy, noteDue } from '../js/core/progress.js';
import { data, DISHES, DAYS, VENUES, newSave } from './fixtures.js';

const medal = m => ({ medal: m, rating: m / 3, santai: false });
const [v1, v2] = VENUES;
const stats = { served: 10, sempurna: 6, gagal: 1, happy: 8, rushes: 2 };

test('medal points add up', () => {
  expect(medalPoints(newSave())).toBe(0);
  expect(medalPoints(newSave({ medals: { v1d1: medal(3), v1d2: medal(1), v1d3: medal(0) } }))).toBe(4);
});

test('venues unlock at their threshold', () => {
  const nine = newSave({ medals: { v1d1: medal(3), v1d2: medal(3), v1d3: medal(3) } });
  expect(venueUnlocked(newSave(), v1)).toBe(true);
  expect(venueUnlocked(nine, v2)).toBe(false);
  expect(dayUnlocked(nine, DAYS[2])).toBe(false);
  nine.medals.v1d4 = medal(1);
  expect(venueUnlocked(nine, v2)).toBe(true);
  expect(dayUnlocked(nine, DAYS[2])).toBe(true);
});

test('a day needs a medal on the day before', () => {
  expect(dayUnlocked(newSave(), DAYS[0])).toBe(true);
  expect(dayUnlocked(newSave(), DAYS[1])).toBe(false);
  expect(dayUnlocked(newSave({ medals: { v1d1: medal(0) } }), DAYS[1])).toBe(false);
  expect(dayUnlocked(newSave({ medals: { v1d1: medal(1) } }), DAYS[1])).toBe(true);
});

test('dish availability: venue, equipment, premium', () => {
  expect(dishAvailable(newSave(), DISHES.mee_goreng, v1, data)).toBe(true);
  expect(dishAvailable(newSave(), DISHES.roti_canai, v1, data)).toBe(false);
  expect(dishAvailable(newSave(), DISHES.sup_ayam, v1, data)).toBe(false);
  const owned = newSave({ dishes: ['sup_ayam'] });
  expect(dishAvailable(owned, DISHES.sup_ayam, v1, data)).toBe(true);
  expect(dishAvailable(owned, DISHES.sup_ayam, v2, data)).toBe(false); // no fryer yet
  expect(dishAvailable({ ...owned, upgrades: { bay: 2 } }, DISHES.sup_ayam, v2, data)).toBe(true);
});

test('kitchenConfig base and every upgrade level', () => {
  expect(kitchenConfig(newSave(), v1)).toEqual({ bays: ['wok', 'fryer'], wells: 2, freshMul: 1, portionsBonus: 0, cookMul: 1, patienceMul: 1, plates: 8, gasMul: 1, tipMul: 1, helper: 0, hearts: {}, stars: {} });
  const at = (id, lv) => kitchenConfig(newSave({ upgrades: { [id]: lv } }), v1);
  expect(at('bay', 1).bays).toEqual(['wok', 'fryer', 'wok']);
  expect(at('bay', 2).bays).toEqual(['wok', 'fryer', 'wok', 'fryer']);
  expect([1, 2, 3].map(l => at('well', l).wells)).toEqual([3, 4, 5]);
  expect([1, 2, 3].map(l => at('heatlamp', l).freshMul)).toEqual([1.25, 1.5, 1.75]);
  expect([1, 2, 3].map(l => at('bigpot', l).portionsBonus)).toEqual([2, 4, 6]);
  expect([1, 2, 3].map(l => at('burner', l).cookMul)).toEqual([0.9, 0.82, 0.75]);
  expect([1, 2].map(l => at('plates', l).plates)).toEqual([12, 16]);
  expect([1, 2].map(l => at('gas', l).gasMul)).toEqual([1.5, 2]);
  expect([1, 2, 3].map(l => at('fans', l).patienceMul)).toEqual([1.1, 1.2, 1.3]);
  expect([1, 2, 3].map(l => at('tipjar', l).tipMul)).toEqual([1.2, 1.4, 1.6]);
  expect([1, 2].map(l => at('helper', l).helper)).toEqual([1, 2]);
});

test('buy: money, levels, ownership; never mutates the save', () => {
  const poor = newSave({ rm: 100 });
  expect(buy(poor, 'upgrade', 'plates', data)).toMatchObject({ ok: false, reason: 'money', save: poor });
  const rich = newSave({ rm: 1000 });
  const one = buy(rich, 'upgrade', 'plates', data);
  expect(one.ok).toBe(true);
  expect(one.save.rm).toBe(850);
  expect(rich.rm).toBe(1000);
  expect(rich.upgrades).toEqual({});
  const two = buy(one.save, 'upgrade', 'plates', data);
  expect(two.save).toMatchObject({ rm: 550, upgrades: { plates: 2 } });
  expect(buy(two.save, 'upgrade', 'plates', data)).toMatchObject({ ok: false, reason: 'max' });

  const d = buy(rich, 'dish', 'sup_ayam', data);
  expect(d.save).toMatchObject({ rm: 800, dishes: ['sup_ayam'] });
  expect(buy(d.save, 'dish', 'sup_ayam', data).reason).toBe('owned');
  const c = buy(rich, 'cosmetic', 'counter_marble', data);
  expect(c.save).toMatchObject({ rm: 600, cosmetics: { counter: 'counter_marble', owned: ['counter_marble'] } });
  expect(buy(c.save, 'cosmetic', 'counter_marble', data).reason).toBe('owned');
  expect(buy(rich, 'upgrade', 'nope', data).reason).toBe('unknown');
  expect(buy(rich, 'dish', 'teh_tarik', data).reason).toBe('owned');
  expect(buy(rich, 'upgrade', 'plates').ok).toBe(false);
});

test('applyDayResult adds money and keeps the best medal', () => {
  const s0 = newSave({ rm: 10 });
  const s1 = applyDayResult(s0, 'v1d1', { medal: 2, rating: 0.8, total: 55.5, stats }, 'normal');
  expect(s0.medals).toEqual({});
  expect(s1.rm).toBe(65.5);
  expect(s1.medals.v1d1).toEqual({ medal: 2, rating: 0.8, santai: false });
  const s2 = applyDayResult(s1, 'v1d1', { medal: 1, rating: 0.6, total: 10, stats }, 'santai');
  expect(s2.rm).toBe(75.5);
  expect(s2.medals.v1d1).toEqual({ medal: 2, rating: 0.8, santai: false });
  const s3 = applyDayResult(s2, 'v1d1', { medal: 3, rating: 0.95, total: 0, stats }, 'santai');
  expect(s3.medals.v1d1).toEqual({ medal: 3, rating: 0.95, santai: true });
  const s4 = applyDayResult(s3, 'v1d1', { medal: 3, rating: 0.92, total: 0, stats }, 'normal');
  expect(s4.medals.v1d1).toEqual({ medal: 3, rating: 0.95, santai: false });
});

test('practice changes nothing; endless keeps the best score per venue', () => {
  const s = newSave({ rm: 5, endless: { 2: 9 } });
  const res = { medal: 3, rating: 1, total: 50, stats: { ...stats, served: 14, gagal: 2 } };
  expect(applyDayResult(s, 'v1d1', res, 'practice')).toEqual(s);
  const e = applyDayResult(s, 2, res, 'endless');
  expect(e).toMatchObject({ rm: 55, endless: { 2: 12 }, medals: {} });
});

test('totals add up over days and endless, not practice; a save without totals starts at zero', () => {
  const res = { medal: 1, rating: 0.6, total: 1, stats };
  const { totals: _, ...old } = newSave();
  const one = applyDayResult(old, 'v1d1', res, 'normal');
  expect(one.totals).toEqual({ served: 10, happy: 8, perfect: 6, rushes: 2 });
  const two = applyDayResult(one, 1, res, 'endless');
  expect(two.totals).toEqual({ served: 20, happy: 16, perfect: 12, rushes: 4 });
  expect(one.totals.served).toBe(10);
  expect(applyDayResult(two, 1, res, 'practice').totals).toEqual(two.totals);
});

test('kitchenConfig turns the counts into hearts and stars', () => {
  const save = newSave({ regulars: { Priya: 2, 'Uncle Lim': 8 }, mastery: { teh_tarik: 5, nasi_lemak: 50 } });
  expect(kitchenConfig(save, v1)).toMatchObject({ hearts: { Priya: 0, 'Uncle Lim': 2 }, stars: { teh_tarik: 1, nasi_lemak: 3 } });
  const { regulars: _, mastery: __, ...old } = save;
  expect(kitchenConfig(old, v1)).toMatchObject({ hearts: {}, stars: {} });
});

const loyal = { medal: 2, rating: 0.8, total: 1, stats: { ...stats, friends: { Priya: 2, 'Uncle Lim': 1 }, perfects: { teh_tarik: 4 } } };

test('a day adds to regulars and mastery', () => {
  const s0 = newSave({ regulars: { Priya: 1 }, mastery: { nasi_lemak: 7 } });
  const s1 = applyDayResult(s0, 'v1d1', loyal, 'normal');
  expect(s1).toMatchObject({ regulars: { Priya: 3, 'Uncle Lim': 1 }, mastery: { nasi_lemak: 7, teh_tarik: 4 } });
  expect(s0.regulars).toEqual({ Priya: 1 });
  for (const [id, mode] of [['v1d1', 'santai'], [1, 'endless'], ['daily', 'normal']]) {
    expect(applyDayResult(s1, id, loyal, mode)).toMatchObject({ regulars: { Priya: 5, 'Uncle Lim': 2 }, mastery: { nasi_lemak: 7, teh_tarik: 8 } });
  }
});

test('practice adds nothing', () => {
  const save = newSave();
  expect(applyDayResult(save, 'v1d1', loyal, 'practice')).toBe(save);
});

test('an old result without the new stats works', () => {
  const save = newSave({ regulars: { Priya: 1 } });
  expect(applyDayResult(save, 'v1d1', { ...loyal, stats }, 'normal')).toMatchObject({ regulars: { Priya: 1 }, mastery: {} });
  const { regulars: _, mastery: __, daily: ___, ...old } = save;
  expect(applyDayResult(old, 'v1d1', loyal, 'normal')).toMatchObject({ regulars: { Priya: 2 }, mastery: { teh_tarik: 4 } });
});

test('the campaign ends with a medal on the last day, and stays ended', () => {
  const after = (save, id, medal) => applyDayResult(save, id, { medal, rating: medal / 3, total: 0, stats }, 'normal');
  expect(after(newSave(), 'v5d7', 3).ended).toBe(false);
  expect(after(newSave(), 'v5d8', 0).ended).toBe(false);
  const done = after(newSave(), 'v5d8', 1);
  expect(done.ended).toBe(true);
  expect(after(done, 'v5d8', 0).ended).toBe(true);
});

test('Tok Wan writes when a venue opens, once, and not to someone with a medal there', () => {
  const ten = { v1d1: medal(3), v1d2: medal(3), v1d3: medal(3), v1d4: medal(1) };
  expect(noteDue(newSave(), v1)).toBe(true);
  expect(noteDue(newSave(), v2)).toBe(false); // still locked
  expect(noteDue(newSave({ medals: ten }), v2)).toBe(true);
  expect(noteDue(newSave({ medals: ten }), v1)).toBe(false);
  expect(noteDue(newSave({ medals: { ...ten, v2d1: medal(0) } }), v2)).toBe(true); // tried, no medal yet
  expect(noteDue(newSave({ medals: ten, seen: { techniques: [], intro: ['venue2'] } }), v2)).toBe(false);
});

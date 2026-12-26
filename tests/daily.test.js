import { test, expect } from 'bun:test';
import * as real from '../js/data/index.js';
import { DAILY_PAY, dailyBonus, dailyDay, dailyOpen, dailySeed, dateKey, dayBefore, rollDaily } from '../js/core/daily.js';
import { applyDayResult, dishAvailable } from '../js/core/progress.js';
import { appliancesOf } from '../js/core/recipe.js';
import { defaultSave } from '../js/app/save.js';
import { data, newSave } from './fixtures.js';

const medal = m => ({ medal: m, rating: m / 3, santai: false });
const medals = { v1d1: medal(1), v1d2: medal(2), v2d1: medal(3) };
const open = (o = {}) => newSave({ medals, ...o });
const stats = { served: 10, sempurna: 6, gagal: 1, happy: 8, rushes: 0 };
const cook = (save, m, rating = m / 3, mode = 'normal') => applyDayResult(save, 'daily', { medal: m, rating, total: 10, stats }, mode);
/** 60 dates in a row from 01/12/2026. */
const DATES = Array.from({ length: 60 }, (_, i) => dateKey(new Date(2026, 11, 1 + i)));

test('dates: local key, and the day before across month and year ends', () => {
  expect(dateKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
  expect(dateKey(new Date(2026, 11, 26, 23, 59))).toBe('2026-12-26');
  expect(['2027-01-01', '2028-03-01', '2027-03-01', '2026-12-26'].map(dayBefore)).toEqual(['2026-12-31', '2028-02-29', '2027-02-28', '2026-12-25']);
  expect(Number.isInteger(dailySeed('2026-12-26'))).toBe(true);
  expect(new Set(DATES.map(dailySeed)).size).toBe(60);
});

test('closed before 3 medals', () => {
  const two = newSave({ medals: { v1d1: medal(3), v1d2: medal(3), v2d1: medal(0) } });
  expect(dailyOpen(two)).toBe(false);
  expect(rollDaily(two, '2026-12-26', data)).toBe(two);
  expect(dailyDay(two, data)).toBeNull();
  expect(dailyOpen(open())).toBe(true);
});

test('same date, same special', () => {
  const save = open(), a = rollDaily(save, '2026-12-26', data);
  expect(save.daily.date).toBe('');
  expect(rollDaily(a, '2026-12-26', data)).toBe(a);
  expect(rollDaily(open(), '2026-12-26', data)).toEqual(a);
  // Something bought later that day does not change the menu.
  const richer = { ...a, dishes: ['sup_ayam'], upgrades: { bay: 2 } };
  expect(rollDaily(richer, '2026-12-26', data)).toBe(richer);
});

test("new date, new roll and today's medal reset", () => {
  const done = cook(rollDaily(open(), '2026-12-26', data), 2);
  const next = rollDaily(done, '2026-12-27', data);
  expect(next.daily).toMatchObject({ date: '2026-12-27', medal: 0, rating: 0, streak: 1, last: '2026-12-26', best: 1, won: 1 });
  const rolls = DATES.map(d => rollDaily(open(), d, data).daily);
  expect(new Set(rolls.map(d => d.from))).toEqual(new Set(['v1d1', 'v1d2', 'v2d1']));
  expect(new Set(rolls.map(d => d.twist))).toEqual(new Set(['', 'rain', 'kenduri', 'festival', 'gas', 'inspector', 'critic']));
});

test('menu has a drink, and a hot one in the rain', () => {
  const save = { ...defaultSave(), medals: Object.fromEntries(real.DAYS.map(d => [d.id, medal(1)])) };
  let rainy = 0;
  for (const date of DATES) {
    const { menu, twist, from } = rollDaily(save, date, real).daily;
    const dishes = menu.map(id => real.DISHES[id]);
    expect(menu.length).toBe(real.DAYS.find(d => d.id === from).slots);
    expect(new Set(menu).size).toBe(menu.length);
    expect(dishes.some(d => d.category === 'drink')).toBe(true);
    if (twist === 'rain') { rainy++; expect(dishes.some(d => d.hot)).toBe(true); }
  }
  expect(rainy).toBeGreaterThan(0);
});

test('menu only holds dishes the player can cook', () => {
  for (const date of DATES) {
    const save = rollDaily(open(), date, data), { menu, venue, from } = save.daily;
    const place = data.VENUES.find(v => v.id === venue), day = data.DAYS.find(d => d.id === from);
    const pool = Object.values(data.DISHES).filter(d => dishAvailable(save, d, place, data));
    expect(day.venue).toBe(venue);
    expect(menu.length).toBe(Math.min(day.slots, pool.length));
    for (const id of menu) expect(pool).toContain(data.DISHES[id]);
  }
});

test("dailyDay is the day it came from, with the special's menu and twist", () => {
  const save = rollDaily(open(), '2026-12-26', data), { from, venue, menu, twist } = save.daily; // a Saturday
  const { duration, spawn, maxTickets, rushes, modChance } = data.DAYS.find(d => d.id === from);
  expect(dailyDay(save, data)).toEqual({ id: 'daily', venue, n: 0, title: 'Daily Special', blurb: data.DAILY_BLURBS[6], twist: twist || null,
    duration, required: menu, slots: menu.length, spawn, maxTickets, rushes, modChance, date: '2026-12-26' });
  expect(dailyDay({ ...save, daily: { ...save.daily, twist: '' } }, data).twist).toBeNull();
});

test("dailyDay is null when the special's dish is gone", () => {
  const save = rollDaily(open(), '2026-12-26', data);
  const but = o => dailyDay({ ...save, daily: { ...save.daily, ...o } }, data);
  expect(but({})).not.toBeNull();
  expect(but({ menu: ['teh_tarik', 'gone'] })).toBeNull();
  expect(but({ menu: [] })).toBeNull();
  expect(but({ from: 'v9d9' })).toBeNull();
  expect(dailyDay(open(), data)).toBeNull();
});

test('a medal pays 25 a point once, the difference on improvement', () => {
  expect(DAILY_PAY).toBe(25);
  const s0 = rollDaily(open(), '2026-12-26', data);
  const none = cook(s0, 0, 0.3), s1 = cook(none, 1, 0.6), s2 = cook(s1, 3, 0.95), s3 = cook(s2, 2, 0.8);
  expect([s0, none, s1, s2, s3].map(s => s.rm)).toEqual([0, 10, 45, 105, 115]);
  expect([dailyBonus(s0, none), dailyBonus(none, s1), dailyBonus(s1, s2), dailyBonus(s2, s3)]).toEqual([0, 25, 50, 0]);
  expect(none.daily).toEqual(s0.daily);
  expect(s3.daily).toMatchObject({ medal: 3, rating: 0.95, streak: 1, best: 1, won: 1, last: '2026-12-26' });
  expect(cook(s1, 1, 0.65).daily).toMatchObject({ medal: 1, rating: 0.65 });
  expect(cook(s0, 3, 1, 'practice')).toBe(s0);
});

test('streak grows on consecutive dates and restarts after a gap', () => {
  const play = (save, date, m = 1) => cook(rollDaily(save, date, data), m);
  const three = ['2026-12-30', '2026-12-31', '2027-01-01'].reduce((s, d) => play(s, d), open());
  expect(three.daily).toMatchObject({ streak: 3, best: 3, won: 3, last: '2027-01-01' });
  expect(rollDaily(three, '2027-01-02', data).daily.streak).toBe(3); // still alive until the day is over
  const missed = rollDaily(three, '2027-01-03', data);
  expect(missed.daily).toMatchObject({ streak: 0, best: 3 });
  expect(cook(missed, 1).daily).toMatchObject({ streak: 1, best: 3, won: 4 });
  expect(play(play(three, '2027-01-02', 0), '2027-01-03').daily.streak).toBe(1); // a day without a medal is a gap
});

test('a special started before midnight lands on its own date', () => {
  const save = cook(rollDaily(open(), '2026-12-26', data), 2);
  expect(rollDaily(save, '2026-12-27', data).daily).toMatchObject({ streak: 1, last: '2026-12-26' });
});

test("no medal entry is written for 'daily'", () => {
  const done = cook(rollDaily(open(), '2026-12-26', data), 3);
  expect(done.medals).toEqual(medals);
  expect(done.totals).toEqual({ served: 10, happy: 8, perfect: 6, rushes: 0 });
});

test('a result with no special behind it still pays the shift', () => {
  expect(cook(open(), 3)).toMatchObject({ rm: 10, daily: newSave().daily });
});

test('a menu is never drinks alone, and low gas comes only with something on the gas', () => {
  const gasDish = d => [...appliancesOf(d, real.BATCHES)].some(a => real.APPLIANCES[a].gas);
  const all = Object.fromEntries(real.DAYS.map(d => [d.id, medal(1)]));
  let low = 0;
  for (const save of [{ ...defaultSave(), medals }, { ...defaultSave(), medals: all }]) {
    for (const date of DATES) {
      const { menu, twist } = rollDaily(save, date, real).daily, dishes = menu.map(id => real.DISHES[id]);
      expect(dishes.some(d => d.category !== 'drink')).toBe(true);
      if (twist === 'gas') { low++; expect(dishes.some(gasDish)).toBe(true); }
    }
  }
  expect(low).toBeGreaterThan(0);
});

test('the clock one date back keeps the special in hand', () => {
  const won = cook(rollDaily(open(), '2026-12-27', data), 3);
  expect(rollDaily(won, '2026-12-26', data)).toBe(won);
  expect(rollDaily(won, '2026-12-20', data).daily).toMatchObject({ date: '2026-12-20', medal: 0 });
});

test('dailyDay is null when the venue is not the one of its day', () => {
  const save = rollDaily(open(), '2026-12-26', data);
  expect(dailyDay({ ...save, daily: { ...save.daily, venue: 9 } }, data)).toBeNull();
});

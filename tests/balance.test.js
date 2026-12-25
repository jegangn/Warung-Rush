// Plays all 40 real days with skilled, practised and casual bots, and compares campaign income with the shop.
import { afterAll, describe, expect, test } from 'bun:test';
import * as data from '../js/data/index.js';
import { createService } from '../js/core/service.js';
import { runBot } from '../js/core/bot.js';
import { dishAvailable, kitchenConfig } from '../js/core/progress.js';

const { COSMETICS, DAYS, DISHES, UPGRADES, VENUES } = data;
const SEEDS = [1, 2, 3];
const SKILLED = { tapDelay: 0.35, reaction: 0.3, mistakeRate: 0 };
const PRACTISED = { tapDelay: 0.55, reaction: 0.5, mistakeRate: 0.02 }; // a good human: slower than SKILLED, slips now and then
const CASUAL = { tapDelay: 0.9, reaction: 0.8, mistakeRate: 0.06 };

// What a steady player owns by then: venue index - 1 levels of everything, no premium dishes.
const saveAt = (venue) => ({
  dishes: [],
  upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, Math.min(venue.id - 1, u.costs.length)])),
});

function menuFor(day, venue, save) {
  const extra = Object.values(DISHES)
    .filter((d) => dishAvailable(save, d, venue, data) && !day.required.includes(d.id))
    .sort((a, b) => a.price - b.price);
  const menu = [...day.required];
  if (!menu.some((id) => DISHES[id].category === 'drink')) menu.push(extra.find((d) => d.category === 'drink').id);
  for (const d of extra) if (menu.length < day.slots && !menu.includes(d.id)) menu.push(d.id);
  return menu;
}

function play(day, seed, mode, bot) {
  const venue = VENUES.find((v) => v.id === day.venue), save = saveAt(venue);
  const service = createService({ day, venue, menu: menuFor(day, venue, save), kitchen: kitchenConfig(save, venue), mode, seed, data });
  const result = runBot(service, bot);
  expect([day.id, mode, seed, service.state.phase]).toEqual([day.id, mode, seed, 'done']);
  expect(service.state.t).toBeLessThanOrEqual(day.duration + 240);
  return result;
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const rows = [];

describe('every day', () => {
  test.each(DAYS)('$id', (day) => {
    const run = (mode, bot) => SEEDS.map((seed) => play(day, seed, mode, bot));
    const skilled = run('normal', SKILLED), casual = run('normal', CASUAL), santai = run('santai', CASUAL);
    const medals = (list) => list.map((r) => r.medal);
    rows.push({ day, skilled, practised: run('normal', PRACTISED).map((r) => r.rating), casual: medals(casual), santai: medals(santai), casualRating: mean(casual.map((r) => r.rating)), income: mean(skilled.map((r) => r.total)) });
    expect(medals(skilled)).toEqual([3, 3, 3]);
    expect(Math.min(...medals(santai))).toBeGreaterThanOrEqual(1);
    if (day.venue <= 2) expect(Math.min(...medals(casual))).toBeGreaterThanOrEqual(1);
  });
});

test('late days stay hard for a casual player', () => {
  const late = rows.filter((r) => r.day.venue >= 4);
  expect(late.length).toBe(16);
  expect(mean(late.flatMap((r) => r.casual))).toBeLessThan(2.5);
  // Gold is within reach of a good human but has to be earned: a few slips away from the 0.9 line.
  const good = late.flatMap((r) => r.practised);
  expect(Math.min(...good)).toBeGreaterThanOrEqual(0.72);
  expect(mean(good)).toBeGreaterThan(0.88);
  expect(mean(good)).toBeLessThan(0.96);
});

test('one skilled pass earns 70-90% of the shop', () => {
  const shop = shopTotal(), income = rows.reduce((sum, r) => sum + r.income, 0);
  expect(income / shop).toBeGreaterThanOrEqual(0.7);
  expect(income / shop).toBeLessThanOrEqual(0.9);
});

const shopTotal = () => [...UPGRADES.flatMap((u) => u.costs), ...Object.values(DISHES).map((d) => d.premium), ...COSMETICS.map((c) => c.cost)]
  .reduce((a, b) => a + b, 0);

afterAll(() => {
  const out = ['day   skilled min/avg  medals  practised min/avg  casual avg  medals  santai  income'];
  for (const r of rows) {
    const s = r.skilled.map((x) => x.rating);
    out.push([r.day.id.padEnd(5), `${Math.min(...s).toFixed(2)}/${mean(s).toFixed(2)}`.padEnd(15), r.skilled.map((x) => x.medal).join('').padEnd(7),
      `${Math.min(...r.practised).toFixed(2)}/${mean(r.practised).toFixed(2)}`.padEnd(18), r.casualRating.toFixed(2).padEnd(11), r.casual.join('').padEnd(7), r.santai.join('').padEnd(7), `RM ${r.income.toFixed(2)}`].join(' '));
  }
  const income = rows.reduce((sum, r) => sum + r.income, 0), shop = shopTotal();
  out.push(`campaign income RM ${income.toFixed(2)}, shop total RM ${shop}, ratio ${(income / shop * 100).toFixed(0)}%`);
  console.log(out.join('\n'));
});

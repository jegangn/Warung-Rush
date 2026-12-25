import { test, expect, describe } from 'bun:test';
import { createService } from '../js/core/service.js';
import { runBot, botStep } from '../js/core/bot.js';
import { kitchenConfig } from '../js/core/progress.js';
import { data, DAYS, VENUES, newSave } from './fixtures.js';

const CASUAL = { tapDelay: 0.9, reaction: 0.8, mistakeRate: 0.06 };
const LOST = { tapDelay: 2.5, reaction: 2.5, mistakeRate: 0.5 };
const SEEDS = [1, 2, 3, 4, 5];

function service(day, { seed = 1, kitchen = {}, menu = day.required, mode, data: d = data } = {}) {
  const venue = VENUES[day.venue - 1];
  return createService({ day, venue, menu, seed, mode, data: d, kitchen: { ...kitchenConfig(newSave(), venue), ...kitchen } });
}
const inTime = (sv, day, opts) => {
  const result = runBot(sv, opts);
  expect([day.id, sv.state.phase]).toEqual([day.id, 'done']);
  expect(sv.state.t).toBeLessThanOrEqual(day.duration + 240);
  expect(result).toBe(sv.state.result);
  return result;
};

for (const day of DAYS) {
  test(`${day.id}: skilled bot takes gold, casual bot finishes`, () => {
    for (const seed of SEEDS) {
      expect([seed, inTime(service(day, { seed }), day).medal]).toEqual([seed, 3]);
      inTime(service(day, { seed }), day, CASUAL);
    }
  });
}

test('the same run twice gives the same result', () => {
  expect(runBot(service(DAYS[1]), CASUAL)).toEqual(runBot(service(DAYS[1]), CASUAL));
});

describe('never deadlocks', () => {
  for (const twist of ['rain', 'kenduri', 'critic', 'inspector', 'gas', 'festival']) {
    test(`twist ${twist}`, () => {
      for (const mode of ['normal', 'santai']) for (const opts of [undefined, CASUAL, LOST]) for (const day of DAYS) {
        if (opts === LOST && mode === 'santai') continue; // hopeless cooks may take for ever without a clock
        inTime(service({ ...day, twist }, { mode }), day, opts);
      }
    });
  }

  test('one well, one fryer, three batches wanted, extras on every ticket', () => {
    const day = { ...DAYS[1], modChance: 1 };
    for (const seed of SEEDS) for (const opts of [undefined, CASUAL])
      inTime(service(day, { seed, mode: 'santai', kitchen: { wells: 1, bays: ['wok', 'fryer'], plates: 2 }, menu: ['nasi_lemak', 'sup_ayam'] }), day, opts);
  });

  test('a pan dish that needs a batch cooked on the same single bay', () => {
    const d = structuredClone(data);
    d.BATCHES.sambal = { ...d.BATCHES.sambal, cookAt: 'wok', portions: 3, freshFor: 40 };
    d.DISHES.mee_goreng.stages[0].items = ['sambal', 'telur', 'sambal'];
    const day = { ...DAYS[1], modChance: 0 };
    for (const seed of SEEDS)
      inTime(service(day, { seed, data: d, mode: 'normal', kitchen: { wells: 2, bays: ['wok'] }, menu: ['mee_goreng'] }), day);
    const sv = service(day, { data: d, mode: 'santai', kitchen: { wells: 2, bays: ['wok'] }, menu: ['mee_goreng'] });
    runBot(sv, { maxSeconds: 900 });
    expect(sv.state.phase).toBe('done');
    expect(sv.state.stats.served).toBeGreaterThan(3);
  });
});

test('practice and endless stop at maxSeconds with a result', () => {
  for (const mode of ['practice', 'endless']) {
    const sv = service(DAYS[1], { mode });
    const r = runBot(sv, { maxSeconds: 60 });
    expect(sv.state.phase).toBe('done');
    expect(r.stats.served).toBeGreaterThan(2);
  }
});

test('botStep takes one action per tapDelay', () => {
  const sv = service(DAYS[0]);
  const bot = {};
  let acts = [];
  for (const k of ['selectTicket', 'addItem', 'tapBay', 'fillStart', 'tap', 'hit', 'serve', 'startBatch', 'choreStart']) {
    const real = sv[k]; sv[k] = (...a) => { acts.push(sv.state.t); return real(...a); };
  }
  while (sv.state.phase !== 'done') { botStep(sv, bot, { tapDelay: 0.5 }); sv.update(0.05); }
  expect(acts.length).toBeGreaterThan(20);
  for (let i = 1; i < acts.length; i++) expect(acts[i] - acts[i - 1]).toBeGreaterThan(0.45);
});

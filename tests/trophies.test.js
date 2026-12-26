import { describe, expect, test } from 'bun:test';
import * as data from '../js/data/index.js';
import { awardTrophies } from '../js/core/trophies.js';
import { defaultSave } from '../js/app/save.js';

const { DAYS, DISHES, TROPHIES, UPGRADES } = data;
const save = (over) => ({ ...defaultSave(), ...over });
const totals = (served) => ({ totals: { served, happy: 0, perfect: 0, rushes: 0 } });
const medals = (days, medal) => ({ medals: Object.fromEntries(days.map((d) => [d.id, { medal, rating: 0.9, santai: false }])) });
const venueDays = (v) => DAYS.filter((d) => d.venue === v);
const maxed = Object.fromEntries(UPGRADES.map((u) => [u.id, u.costs.length]));
const premium = Object.values(DISHES).filter((d) => d.premium).map((d) => d.id);
const noHints = { settings: { ...defaultSave().settings, hints: false } };

/** A finished day that earns nothing by itself; `over` changes the stats. */
const ctx = (over = {}, { twist = null, medal = 2, mode = 'normal' } = {}) => ({
  day: mode === 'endless' ? null : { ...DAYS[1], twist }, mode, now: 1000,
  result: { medal, rating: 0.8, total: 50, stats: {
    served: 10, sempurna: 5, sedap: 3, bolehlah: 1, gagal: 1, expired: 1, fines: 10, bestStreak: 3,
    happy: 8, sad: 1, angry: 1, rushes: 1, rushesClean: 0, criticsWon: 0, ...over } },
});
const freshOf = (s, c = null) => awardTrophies(s, c, data).fresh;

// id: [what earns it, the near miss], each as [save fields, ctx]
const CASES = {
  first_plate: [[totals(1)], [totals(0)]],
  clean_sheet: [[{}, ctx({ gagal: 0, expired: 0 })], [{}, ctx({ gagal: 0, expired: 1 })], [{}, ctx({ gagal: 1, expired: 0 })], [{}, ctx({ gagal: 0, expired: 0, served: 7 })]],
  perfect_day: [[{}, ctx({ served: 8, sempurna: 8, expired: 0 })], [{}, ctx({ served: 8, sempurna: 7, expired: 0 })], [{}, ctx({ served: 8, sempurna: 8, expired: 1 })], [{}, ctx({ served: 7, sempurna: 7, expired: 0 })]],
  on_a_roll: [[{}, ctx({ bestStreak: 15 })], [{}, ctx({ bestStreak: 14 })]],
  unstoppable: [[{}, ctx({ bestStreak: 40 })], [{}, ctx({ bestStreak: 39 })]],
  rush_tamer: [[{}, ctx({ rushes: 2, rushesClean: 2 })], [{}, ctx({ rushes: 2, rushesClean: 1 })], [{}, ctx({ rushes: 1, rushesClean: 1 })]],
  crowd_pleaser: [[{}, ctx({ served: 40, happy: 30 })], [{}, ctx({ served: 40, happy: 29 })]],
  critics_choice: [[{}, ctx({ criticsWon: 1 })], [{}, ctx({ criticsWon: 0 }, { twist: 'critic' })]],
  spotless: [[{}, ctx({ fines: 0 }, { twist: 'inspector', medal: 1 })], [{}, ctx({ fines: 10 }, { twist: 'inspector', medal: 1 })], [{}, ctx({ fines: 0 }, { twist: 'inspector', medal: 0 })], [{}, ctx({ fines: 0 })]],
  rain_or_shine: [[{}, ctx({}, { twist: 'rain', medal: 3 })], [{}, ctx({}, { twist: 'rain', medal: 2 })], [{}, ctx({}, { medal: 3 })]],
  by_heart: [[noHints, ctx({}, { medal: 3 })], [noHints, ctx({}, { medal: 2 })], [{}, ctx({}, { medal: 3 })]],
  regulars: [[totals(500)], [totals(499)]],
  feed_the_nation: [[totals(2500)], [totals(2499)]],
  gold_standard: [[medals(DAYS.slice(0, 10), 3)], [medals(DAYS.slice(0, 9), 3)], [medals(DAYS.slice(0, 10), 2)]],
  solid_gold: [[medals(DAYS, 3)], [medals(DAYS.slice(1), 3)]],
  ...Object.fromEntries([1, 2, 3, 4, 5].map((v) => [`venue_${v}`, [
    [medals(venueDays(v), 1)],
    [medals(venueDays(v).slice(1), 3)],
    [{ medals: { ...medals(venueDays(v), 1).medals, [`v${v}d8`]: { medal: 0, rating: 0.2, santai: false } } }],
  ]])),
  the_letter: [[{ ended: true }], [{ ended: false }]],
  fully_kitted: [[{ upgrades: maxed }], [{ upgrades: { ...maxed, helper: 1 } }]],
  full_menu: [[{ dishes: premium }], [{ dishes: premium.slice(1) }]],
  night_owl: [[{ endless: { 1: 3, 4: 50 } }], [{ endless: { 1: 30, 4: 49 } }]],
};
const DAY_RULES = ['clean_sheet', 'perfect_day', 'rush_tamer', 'crowd_pleaser', 'spotless', 'rain_or_shine', 'by_heart'];
const RUN_RULES = ['on_a_roll', 'unstoppable', 'critics_choice'];

test('24 trophies, each complete and with its own test here', () => {
  expect(TROPHIES.length).toBe(24);
  expect(TROPHIES.map((t) => t.id)).toEqual(Object.keys(CASES));
  for (const t of TROPHIES) {
    expect(Object.keys(t)).toEqual(['id', 'name', 'how', 'tier', 'emblem']);
    expect(['bronze', 'silver', 'gold']).toContain(t.tier);
    expect(t.name && t.how && t.emblem).toBeTruthy();
  }
});

describe.each(Object.entries(CASES))('%s', (id, [hit, ...misses]) => {
  test('is earned', () => {
    const before = save(hit[0]), { save: after, fresh } = awardTrophies(before, hit[1] ?? null, data);
    expect(fresh).toContain(id);
    expect(after.trophies[id]).toBe(hit[1] ? 1000 : 0);
    expect(before.trophies).toEqual({}); // the save given is not changed
  });
  test('a near miss does not earn it', () => {
    for (const [over, c] of misses) expect(freshOf(save(over), c)).not.toContain(id);
  });
});

test('Relaxed and practice earn no day rule, Open Late only streaks and the critic', () => {
  const inMode = (id, mode) => {
    const [over, c] = CASES[id][0];
    return freshOf(save(over), { ...c, mode, day: mode === 'endless' ? null : c.day });
  };
  for (const id of [...DAY_RULES, ...RUN_RULES]) {
    expect(inMode(id, 'santai')).toEqual([]);
    expect(inMode(id, 'practice')).toEqual([]);
    expect(inMode(id, 'endless').includes(id)).toBe(RUN_RULES.includes(id));
  }
});

test('career rules count in every mode', () => {
  for (const mode of ['normal', 'santai', 'practice', 'endless']) expect(freshOf(save(totals(500)), ctx({}, { mode }))).toEqual(['first_plate', 'regulars']);
});

test('calling twice earns nothing new and gives the same object back', () => {
  const c = ctx({ bestStreak: 15 });
  const once = awardTrophies(save(totals(1)), c, data); // one of them at time 1000
  const silent = awardTrophies(save(totals(1)), null, data); // and one at time 0
  for (const [s, x] of [[once.save, c], [silent.save, null]]) {
    const twice = awardTrophies(s, x, data);
    expect(twice.fresh).toEqual([]);
    expect(twice.save).toBe(s);
  }
});

test('an earned trophy stays, with its time, when the save no longer meets the rule', () => {
  const had = save({ trophies: { full_menu: 5, first_plate: 5, from_a_later_version: 7 } });
  expect(awardTrophies(had, null, data).save).toBe(had);
  expect(awardTrophies({ ...had, ...totals(500) }, { ...ctx(), now: 9 }, data).save.trophies)
    .toEqual({ full_menu: 5, first_plate: 5, from_a_later_version: 7, regulars: 9 });
});

test('several at once come in table order, also for a save from before trophies', () => {
  const { trophies: _, ...old } = save({ ...medals(DAYS, 3), ...totals(2500), ended: true });
  expect(freshOf(old)).toEqual(['first_plate', 'regulars', 'feed_the_nation', 'gold_standard', 'solid_gold',
    'venue_1', 'venue_2', 'venue_3', 'venue_4', 'venue_5', 'the_letter']);
});

test('a save from before the career totals existed already has its first plate', () => {
  expect(freshOf(save(medals([DAYS[0]], 1)))).toContain('first_plate');
  expect(freshOf(save(medals([DAYS[0]], 0)))).not.toContain('first_plate');
});

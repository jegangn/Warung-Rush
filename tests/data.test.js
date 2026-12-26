import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  APPLIANCES, BATCHES, COSMETICS, CUSTOMERS, DAILY_BLURBS, DAYS, DISHES, INGREDIENTS, REGULARS, TECHNIQUES, UPGRADES, VENUES,
} from '../js/data/index.js';

const dishes = Object.values(DISHES);
const venueOf = (id) => VENUES.find((v) => v.id === id);
const unique = (list) => expect(list.length).toBe(new Set(list).size);
const batchIds = (d) => d.trays.filter((i) => INGREDIENTS[i].source === 'batch'
  && (d.stages.some((s) => s.items?.includes(i)) || d.mods.some((m) => m.item === i || m.with === i)));
const direct = (d) => d.stages.flatMap((s) => s.appliance ?? []);
const appliancesOf = (d) => new Set([...direct(d), ...batchIds(d).map((b) => BATCHES[b].cookAt).filter((a) => a !== 'well')]);
const landing = (d) => d.stages.flatMap((s, i) => {
  if (s.result) return [s.result];
  if (s.target !== 'vessel') return [];
  return [...s.items, ...d.mods.filter((m) => m.stage === i).flatMap((m) => m.with ?? m.item)];
});
const VESSELS = ['leaf_plate', 'plate', 'bowl', 'glass_mug', 'cup_saucer', 'tall_glass', 'basket', 'paper', 'steel_tray', 'dessert_bowl', 'oval_plate'].map((v) => `vessel_${v}`);
const DRINK_VESSELS = ['vessel_glass_mug', 'vessel_cup_saucer', 'vessel_tall_glass', 'vessel_dessert_bowl'];
const ENUMS = {
  cook: ['toss', 'flip', 'turn', 'stir', 'baste'],
  taps: ['tebar', 'potong', 'tepuk', 'kacau', 'kisar', 'lipat', 'tumbuk'],
  timing: ['tarik', 'lipat', 'balik'],
};

describe('catalogue', () => {
  test('keys match ids and counts are within limits', () => {
    for (const table of [APPLIANCES, INGREDIENTS, BATCHES, DISHES]) {
      for (const [key, v] of Object.entries(table)) expect(v.id).toBe(key);
    }
    expect(dishes.length).toBeGreaterThanOrEqual(34);
    expect(dishes.length).toBeLessThanOrEqual(48);
    expect(Object.keys(INGREDIENTS).length).toBeLessThanOrEqual(102);
    expect(Object.keys(BATCHES).length).toBeLessThanOrEqual(16);
    expect(new Set(dishes.flatMap((d) => d.stages.flatMap((s) => s.result ?? []))).size).toBeLessThanOrEqual(37);
    unique(dishes.map((d) => d.short));
  });
  test('batch ingredients and BATCHES are the same set', () => {
    const ids = Object.values(INGREDIENTS).filter((i) => i.source === 'batch').map((i) => i.id);
    expect(ids.sort()).toEqual(Object.keys(BATCHES).sort());
  });
  test('every ingredient is used by a recipe, not only as a decoy', () => {
    const used = new Set(dishes.flatMap((d) => [
      ...d.stages.flatMap((s) => s.items ?? s.liquid ?? []), ...d.mods.flatMap((m) => m.with ?? m.item)]));
    expect(Object.keys(INGREDIENTS).filter((i) => !used.has(i))).toEqual([]);
  });
  test('stage kinds and appliances are used enough', () => {
    for (const type of ['add', 'cook', 'fill', 'taps', 'timing']) {
      expect(dishes.filter((d) => d.stages.some((s) => s.type === type)).length).toBeGreaterThanOrEqual(4);
    }
    for (const a of Object.keys(APPLIANCES)) {
      expect(dishes.filter((d) => appliancesOf(d).has(a)).length).toBeGreaterThanOrEqual(3);
    }
  });
  test('each venue introduces a new technique', () => {
    const seen = new Set();
    for (const v of VENUES) {
      const mine = dishes.filter((d) => d.venue === v.id && !d.premium)
        .flatMap((d) => d.stages.flatMap((s) => [s.type, s.action, ...(s.actions ?? []).map((a) => a.kind)].filter(Boolean)));
      expect(mine.some((k) => !seen.has(k))).toBe(true);
      mine.forEach((k) => seen.add(k));
    }
  });
});

describe('batches', () => {
  test.each(Object.values(BATCHES))('$id', (b) => {
    expect(b.cookTime).toBeGreaterThanOrEqual(4);
    expect(b.portions).toBeGreaterThan(0);
    expect(b.freshFor).toBeGreaterThan(0);
    if (b.cookAt === 'well') return expect(b.actions).toBeUndefined();
    checkCues(b.cookTime, b.actions ?? [], b.cookAt);
  });
});

function checkCues(time, actions, appliance) {
  const { cueWindow } = APPLIANCES[appliance];
  let free = 0;
  for (const { kind, at } of actions) {
    expect(ENUMS.cook).toContain(kind);
    expect(at * time * 0.75).toBeGreaterThanOrEqual(free); // cues never overlap, even with the fastest burner
    free = at * time * 0.75 + cueWindow;
    expect(at * time + cueWindow).toBeLessThanOrEqual(0.8 * time + 1e-9);
  }
}

describe.each(dishes)('$id', (d) => {
  test('stages', () => {
    let vessel = 0; // things on the vessel so far
    d.stages.forEach((s, i) => {
      if (s.type === 'add') {
        expect(s.items.length).toBeGreaterThan(0);
        unique(s.items);
        if (s.target === 'pan') {
          expect(d.stages[i + 1]).toMatchObject({ type: 'cook', appliance: s.appliance });
        } else {
          expect(s.target).toBe('vessel');
          vessel += s.items.length;
        }
      } else if (s.type === 'cook') {
        expect(APPLIANCES[s.appliance]).toBeDefined();
        expect(s.time).toBeGreaterThanOrEqual(4);
        expect(s.result).toBeString();
        checkCues(s.time, s.actions, s.appliance);
        // Without a pan add, the engine cooks what is on the vessel: there must be something there.
        if (d.stages[i - 1]?.target !== 'pan') { expect(vessel).toBeGreaterThan(0); vessel = 0; }
        vessel++;
      } else if (s.type === 'fill') {
        expect(INGREDIENTS[s.liquid]?.source).toBe('tray');
        expect(s.target + 2 * s.tol).toBeLessThan(1.08);
        expect(s.rate).toBeGreaterThan(0);
        expect(s.label).toBeString();
        expect(d.drink).not.toBeNull();
      } else if (s.type === 'taps') {
        expect(ENUMS.taps).toContain(s.action);
        expect(s.count).toBeGreaterThan(0);
        expect(s.label).toBeString();
        if (s.result) vessel++;
      } else {
        expect(s.type).toBe('timing');
        expect(ENUMS.timing).toContain(s.action);
        expect(s.hits).toBeGreaterThan(0);
        expect(s.speed).toBeGreaterThan(0);
        expect(s.zone).toBeGreaterThan(0);
        expect(s.zone).toBeLessThan(0.25);
      }
    });
  });

  test('plating covers exactly what can land on the vessel, inside the vessel', () => {
    expect(Object.keys(d.plating).sort()).toEqual([...new Set(landing(d))].sort());
    for (const [x, y, size] of Object.values(d.plating)) {
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(0.35);
      expect(size).toBeGreaterThan(0.1);
      expect(Math.max(Math.abs(x), Math.abs(y)) + size / 2).toBeLessThanOrEqual(0.5);
    }
  });

  test('mods', () => {
    expect(d.mods.length).toBeGreaterThanOrEqual(2);
    expect(d.mods.length).toBeLessThanOrEqual(4);
    unique(d.mods.map((m) => m.id));
    unique(d.mods.flatMap((m) => [m.item, ...(m.with ? [m.with] : [])]));
    for (const m of d.mods) {
      const stage = d.stages[m.stage];
      expect(stage.type).toBe('add');
      expect(['add', 'remove', 'swap', 'double']).toContain(m.kind);
      expect(stage.items.includes(m.item)).toBe(m.kind !== 'add');
      expect(m.kind === 'swap').toBe(m.with !== undefined);
      expect(m.label).toBe(m.label.toUpperCase());
    }
    d.stages.forEach((s, i) => { // removals never empty a stage
      if (s.items) expect(s.items.length).toBeGreaterThan(d.mods.filter((m) => m.kind === 'remove' && m.stage === i).length);
    });
  });

  test('trays', () => {
    unique(d.trays);
    expect(d.trays.length).toBeLessThanOrEqual(12);
    for (const i of d.trays) expect(INGREDIENTS[i]).toBeDefined();
    const needed = [...d.stages.flatMap((s) => s.items ?? []), ...d.mods.flatMap((m) => [m.item, ...(m.with ? [m.with] : [])])];
    for (const i of needed) expect(d.trays).toContain(i);
  });

  test('fields, vessel, price and home kitchen', () => {
    expect(VESSELS).toContain(d.vessel);
    expect(['drink', 'rice', 'noodle', 'bread', 'grill', 'snack', 'soup', 'dessert']).toContain(d.category);
    expect(d.short).toBe(d.short.toUpperCase());
    expect(d.desc).toBeString();
    expect(d.price).toBeGreaterThanOrEqual(2);
    expect(d.price).toBeLessThanOrEqual(18);
    expect(d.patience).toBeGreaterThanOrEqual(28);
    expect(d.patience).toBeLessThanOrEqual(75);
    expect([1, 2, 3, 4, 5]).toContain(d.difficulty);
    if (d.category === 'drink') {
      expect(d.drink).not.toBeNull();
      expect(d.stages.some((s) => s.type === 'fill')).toBe(true);
    } else expect(d.hot).toBe(false);
    if (d.drink) expect(DRINK_VESSELS).toContain(d.vessel);
    const { bays } = venueOf(d.venue); // stricter than the contract: no upgrade needed
    for (const a of appliancesOf(d)) expect(bays).toContain(a);
  });
});

describe('venues and days', () => {
  test('venues', () => {
    expect(VENUES.map((v) => v.id)).toEqual([1, 2, 3, 4, 5]);
    expect(VENUES.map((v) => v.unlockPoints)).toEqual([0, 10, 24, 40, 58]);
    for (const v of VENUES) {
      expect(v.extraBays.length).toBe(2);
      for (const a of [...v.bays, ...v.extraBays]) expect(APPLIANCES[a]).toBeDefined();
      for (const d of dishes) expect(v.crowd[d.category]).toBeGreaterThan(0);
    }
  });
  test('40 days, 8 per venue, v1d1 is the tutorial, day 8 is a festival', () => {
    expect(DAYS.map((d) => d.id)).toEqual(VENUES.flatMap((v) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `v${v.id}d${n}`)));
    expect(DAYS.filter((d) => d.tutorial).map((d) => d.id)).toEqual(['v1d1']);
    expect(DAYS[0]).toMatchObject({ required: ['teh_tarik', 'nasi_lemak'], slots: 2, duration: 150, spawn: [8, 11], maxTickets: 3 });
    for (const d of DAYS) expect(d.twist === 'festival').toBe(d.n === 8);
    expect(DAYS.slice(0, 3).every((d) => d.twist === null)).toBe(true);
    for (const v of [2, 3, 4, 5]) {
      expect(DAYS.some((d) => d.venue === v && ['rain', 'kenduri', 'critic', 'inspector', 'gas'].includes(d.twist))).toBe(true);
    }
  });
  test.each(DAYS)('$id is playable without buying anything', (day) => {
    const venue = venueOf(day.venue);
    const available = dishes.filter((d) => d.venue <= day.venue && !d.premium && [...appliancesOf(d)].every((a) => venue.bays.includes(a)));
    const required = day.required.map((id) => DISHES[id]);
    unique(day.required);
    for (const d of required) expect(available).toContain(d);
    expect(day.required.length).toBeLessThanOrEqual(day.slots);
    expect(available.length).toBeGreaterThanOrEqual(day.slots);
    expect(available.some((d) => d.category === 'drink')).toBe(true);
    // A drink must still fit in the menu, and the required batch foods must fit in the wells.
    expect(required.some((d) => d.category === 'drink') || day.required.length < day.slots).toBe(true);
    expect(new Set(required.flatMap(batchIds)).size).toBeLessThanOrEqual(venue.wells);
    expect([null, 'rain', 'kenduri', 'critic', 'inspector', 'gas', 'festival']).toContain(day.twist);
    expect(day.duration).toBeGreaterThanOrEqual(150);
    expect(day.duration).toBeLessThanOrEqual(300);
    expect(day.spawn[0]).toBeGreaterThanOrEqual(3.5);
    expect(day.spawn[0]).toBeLessThan(day.spawn[1]);
    expect(day.spawn[1]).toBeLessThanOrEqual(11);
    expect(day.maxTickets).toBeGreaterThanOrEqual(3);
    expect(day.maxTickets).toBeLessThanOrEqual(7);
  });
  test('every dish that is not bought is required on some day at its own venue', () => {
    for (const d of dishes.filter((x) => !x.premium)) {
      expect({ id: d.id, met: DAYS.some((day) => day.venue === d.venue && day.required.includes(d.id)) }).toEqual({ id: d.id, met: true });
    }
  });
});

describe('shop, customers, techniques', () => {
  test('upgrade levels and total cost', () => {
    expect(Object.fromEntries(UPGRADES.map((u) => [u.id, u.costs.length]))).toEqual({
      bay: 2, well: 3, heatlamp: 3, bigpot: 3, burner: 3, plates: 2, gas: 2, fans: 3, tipjar: 3, helper: 2 });
    for (const u of UPGRADES) expect(u.desc.length).toBe(u.costs.length);
    const costs = UPGRADES.flatMap((u) => u.costs);
    expect(Math.min(...costs)).toBe(150);
    expect(Math.max(...costs)).toBe(3000);
    const total = [...costs, ...dishes.map((d) => d.premium), ...COSMETICS.map((c) => c.cost)].reduce((a, b) => a + b);
    expect(total).toBeGreaterThanOrEqual(11000);
    expect(total).toBeLessThanOrEqual(15350);
    for (const v of VENUES) expect([1, 2, 3, 4]).toContain(dishes.filter((d) => d.venue === v.id && d.premium).length);
  });
  test('ids are unique and cards exist', () => {
    for (const list of [UPGRADES, COSMETICS, DAYS]) unique(list.map((x) => x.id));
    unique(CUSTOMERS);
    expect(CUSTOMERS.length).toBeGreaterThanOrEqual(24);
    expect(Object.keys(TECHNIQUES).sort()).toEqual(
      ['add', 'baste', 'batch', 'chores', 'cook', 'fill', 'flip', 'mods', 'stir', 'taps', 'timing', 'toss', 'turn']);
  });
});

describe('regulars', () => {
  test('every customer has a favourite that exists and is not premium', () => {
    expect(Object.keys(REGULARS)).toEqual(CUSTOMERS);
    for (const { fav } of Object.values(REGULARS)) expect(DISHES[fav]).toMatchObject({ premium: 0 });
    expect(REGULARS['Tok Wan'].fav).toBe('teh_tarik');
  });
  test('every venue has 4 favourites', () => {
    for (const v of VENUES) expect(Object.values(REGULARS).filter((r) => DISHES[r.fav].venue === v.id).length).toBeGreaterThanOrEqual(4);
  });
  test('texts fit their place', () => {
    const fits = (text, max) => {
      expect(text.length).toBeGreaterThan(0);
      expect(text.length).toBeLessThanOrEqual(max);
      expect(text).not.toContain('\u2014');
    };
    for (const { about, says } of Object.values(REGULARS)) { fits(about, 80); fits(says, 60); }
    expect(DAILY_BLURBS.length).toBe(7);
    for (const b of DAILY_BLURBS) fits(b, 80);
    unique([...Object.values(REGULARS).flatMap((r) => [r.about, r.says]), ...DAILY_BLURBS]);
  });
});

test('docs/art-ids.md lists exactly the ids in the data', () => {
  const doc = readFileSync(new URL('../docs/art-ids.md', import.meta.url), 'utf8');
  const section = (title) => [...doc.split(`## ${title}`)[1].split('\n## ')[0].matchAll(/^- `(\w+)`: \S/gm)].map((m) => m[1]);
  const tray = Object.values(INGREDIENTS).filter((i) => i.source === 'tray').map((i) => i.art);
  expect(section('Tray ingredients')).toEqual(tray.sort());
  expect(section('Batch foods')).toEqual(Object.keys(BATCHES).sort());
  expect(section('Cooked results')).toEqual([...new Set(dishes.flatMap((d) => d.stages.flatMap((s) => s.result ?? [])))].sort());
});

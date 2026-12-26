// Every customer needs a face, and every people / hatch painter must exist, or the game shows a placeholder disc.
import { afterAll, beforeAll, test, expect } from 'bun:test';
import '../js/art/painters/index.js';
import { EMBLEMS, TIERS } from '../js/art/painters/badges.js';
import { MOODS } from '../js/art/painters/people.js';
import { has, paint } from '../js/art/registry.js';
import { CUSTOMERS, LOOKS } from '../js/data/customers.js';
import { VENUES } from '../js/data/index.js';

// A canvas that throws where a browser would throw or silently paint nothing: numbers and colours made from missing fields.
let calls = 0;
const check = (name, v) => {
  if (v === undefined || Number.isNaN(v) || (typeof v === 'string' && /NaN|undefined/.test(v))) throw new Error(`${name} got ${v}`);
};
const g = new Proxy({}, {
  get: (_, name) => {
    if (name === 'canvas') return { width: 100, height: 100 };
    return (...args) => {
      calls++;
      args.forEach((v) => check(name, v));
      if (name === 'getTransform') return { a: 1, b: 0 };
      if (name.startsWith('create')) return { addColorStop: (t, c) => { check('addColorStop', t); check('addColorStop', c); } };
    };
  },
  set: (_, name, v) => { check(name, v); return true; },
});
const realDocument = globalThis.document;
beforeAll(() => { globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => g }) }; });
afterAll(() => { globalThis.document = realDocument; });

test('every customer and the critic has a look', () => {
  expect(Object.keys(LOOKS).sort()).toEqual([...CUSTOMERS, 'critic'].sort());
});

test('every people and hatch painter is registered', () => {
  const ids = ['person', 'person_far', 'mood_bubble', 'hatch_sill', ...VENUES.map((v) => `hatch_${v.ambience}`)];
  expect(ids).toHaveLength(9);
  expect(ids.filter((id) => !has(id))).toEqual([]);
});

test('every customer and the critic paints in every mood', () => {
  for (const who of Object.keys(LOOKS)) for (const mood of MOODS) {
    calls = 0;
    paint(g, 'person', 0, 0, 184, { who, mood });
    expect(calls).toBeGreaterThan(100);
  }
});

test('no two people share a face: at least three features differ besides colours and clothes', () => {
  const FEATURES = ['sex', 'age', 'w', 'jaw', 'face', 'nose', 'eyes', 'gap', 'brows', 'ears', 'lips', 'mouth', 'build', 'tall'];
  const people = Object.entries(LOOKS), alike = [];
  people.forEach(([a, A], i) => people.slice(i + 1).forEach(([b, B]) => {
    if (FEATURES.filter((f) => A[f] !== B[f]).length < 3) alike.push(`${a} / ${b}`);
  }));
  expect(alike).toEqual([]);
});

test('every trophy emblem paints in every tier, earned and locked, and an unknown one gets the plain badge', () => {
  expect(EMBLEMS).toEqual(['plate', 'tick', 'star', 'flame', 'clock', 'heart', 'notebook', 'clipboard', 'umbrella', 'book', 'crowd', 'medal', 'wok', 'lantern', 'cup', 'dough', 'fish', 'letter', 'spanner', 'menu', 'moon']);
  for (const emblem of [...EMBLEMS, 'no_such_emblem']) for (const tier of TIERS) for (const earned of [true, false]) {
    calls = 0;
    paint(g, 'badge', 0, 0, 150, { emblem, tier, earned });
    expect(calls).toBeGreaterThan(30);
  }
});

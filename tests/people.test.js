// Every customer needs a face, and every people / hatch painter must exist, or the game shows a placeholder disc.
import { test, expect } from 'bun:test';
import '../js/art/painters/index.js';
import { has } from '../js/art/registry.js';
import { CUSTOMERS, LOOKS } from '../js/data/customers.js';
import { VENUES } from '../js/data/index.js';

test('every customer and the critic has a look', () => {
  expect(Object.keys(LOOKS).sort()).toEqual([...CUSTOMERS, 'critic'].sort());
});

test('every people and hatch painter is registered', () => {
  const ids = ['person', 'person_far', 'mood_bubble', 'hatch_sill', ...VENUES.map((v) => `hatch_${v.ambience}`)];
  expect(ids).toHaveLength(9);
  expect(ids.filter((id) => !has(id))).toEqual([]);
});

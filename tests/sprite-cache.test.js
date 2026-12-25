import { afterAll, expect, test } from 'bun:test';
import { clearSprites, register, setSpriteDensity, sprite, spriteDensity } from '../js/art/registry.js';

const realDocument = globalThis.document, was = spriteDensity();
const g = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => g }) };
afterAll(() => { clearSprites(); setSpriteDensity(was); globalThis.document = realDocument; });

test('the sprite cache keeps to its memory budget and drops the least recently used', () => {
  register('test_sprite', () => {});
  setSpriteDensity(1);
  const all = Array.from({ length: 60 }, (_, i) => sprite('test_sprite', 600 + i, {}, 1.4)); // about 3 MB each
  const first = all.find((c) => c.width > 0);
  expect(all[0].width).toBe(0);
  expect(all.at(-1).width).toBeGreaterThan(0);
  expect(all.reduce((n, c) => n + c.width * c.height * 4, 0)).toBeLessThanOrEqual(120e6);
  const s = 600 + all.indexOf(first);
  expect(sprite('test_sprite', s)).toBe(first); // used again, so it outlives the next one
  sprite('test_sprite', 700);
  expect(sprite('test_sprite', s)).toBe(first);
  expect(first.width).toBeGreaterThan(0);
});

import { test, expect } from 'bun:test';
import { GRADES, orderGrade, payFor, tipFor, dayRating, medalFor } from '../js/core/grading.js';

const g = (mistakes, bad, ok, raw = false) =>
  orderGrade({ mistakes, raw, grades: [...Array(bad).fill('bad'), ...Array(ok).fill('ok'), 'perfect'] });

test('order grade follows the score table', () => {
  expect(GRADES).toEqual(['sempurna', 'sedap', 'bolehlah', 'gagal']);
  expect(g(0, 0, 0)).toBe('sempurna');
  expect(g(0, 0, 1)).toBe('sedap');
  expect(g(1, 0, 0)).toBe('sedap');
  expect(g(0, 1, 1)).toBe('bolehlah');
  expect(g(1, 1, 1)).toBe('bolehlah');
  expect(g(1, 1, 2)).toBe('gagal');
  expect(g(0, 0, 0, true)).toBe('gagal');
});

test('pay table', () => {
  expect(GRADES.map(x => payFor(10, x, false))).toEqual([10, 8, 5, 0]);
  expect(payFor(7.5, 'sedap', true)).toBe(18);
});

test('tips: only good food, rounded to 10 sen', () => {
  expect(tipFor(10, 'sempurna', 1, 0, 1, false)).toBe(2.5);
  expect(tipFor(10, 'sempurna', 0.5, 4, 1.2, false)).toBe(2.1);
  expect(tipFor(10, 'sempurna', 1, 99, 1, false)).toBe(5);
  expect(tipFor(10, 'sempurna', 1, 0, 1, true)).toBe(2.9);
  expect(tipFor(10, 'bolehlah', 1, 0, 1, false)).toBe(0);
  expect(tipFor(10, 'gagal', 1, 0, 1, false)).toBe(0);
});

test('day rating counts expired orders as zero', () => {
  expect(dayRating({ served: 4, sempurna: 2, sedap: 1, bolehlah: 1, gagal: 0, expired: 1 })).toBeCloseTo(0.6);
  expect(dayRating({ served: 0, sempurna: 0, sedap: 0, bolehlah: 0, gagal: 0, expired: 0 })).toBe(0);
});

test('medal thresholds are inclusive', () => {
  expect([0.499, 0.5, 0.719, 0.72, 0.899, 0.9, 1].map(medalFor)).toEqual([0, 1, 1, 2, 2, 3, 3]);
  expect(medalFor(dayRating({ served: 3, sempurna: 2, sedap: 1, bolehlah: 0, gagal: 0, expired: 0 }))).toBe(3); // 2.7 / 3
});

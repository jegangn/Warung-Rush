import { test, expect } from 'bun:test';
import { FAV_CHANCE, HEARTS, HEART_TIP, STARS, STAR_PAY, gains, hearts, stars, toNext } from '../js/core/loyalty.js';

test('the numbers', () => {
  expect({ HEARTS, STARS, FAV_CHANCE, HEART_TIP, STAR_PAY }).toEqual({ HEARTS: [3, 8, 15], STARS: [5, 20, 50], FAV_CHANCE: 0.5, HEART_TIP: 0.1, STAR_PAY: 0.05 });
});

test('hearts at 2, 3, 8, 15, 400', () => {
  expect([0, 2, 3, 7, 8, 14, 15, 400].map(hearts)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
});

test('stars at 4, 5, 20, 50', () => {
  expect([0, 4, 5, 19, 20, 49, 50, 900].map(stars)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
});

test('toNext', () => {
  expect([0, 2, 3, 14, 15, 99].map(n => toNext(n, HEARTS))).toEqual([3, 1, 5, 1, null, null]);
  expect([0, 5, 49, 50].map(n => toNext(n, STARS))).toEqual([5, 15, 1, null]);
});

test('gains names only those that rose', () => {
  const before = { regulars: { Priya: 2, Raju: 3, Siti: 7 }, mastery: { satay: 4, pau: 6 } };
  const after = { regulars: { Priya: 3, Raju: 7, Siti: 8, Hafiz: 2, 'Mei Ling': 4 }, mastery: { satay: 5, pau: 19, cham: 60 } };
  expect(gains(before, after)).toEqual({ regulars: ['Priya', 'Siti', 'Mei Ling'], dishes: ['satay', 'cham'] });
  expect(gains(after, after)).toEqual({ regulars: [], dishes: [] });
  expect(gains({}, {})).toEqual({ regulars: [], dishes: [] });
});

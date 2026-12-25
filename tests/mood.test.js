import { expect, test } from 'bun:test';
import { serveMood, waitMood } from '../js/core/mood.js';

test('waiting: the mood falls with patience, thresholds belong to the worse mood', () => {
  const want = [[1, 'happy'], [0.61, 'happy'], [0.6, 'calm'], [0.36, 'calm'], [0.35, 'restless'], [0.16, 'restless'], [0.15, 'angry'], [0, 'angry']];
  for (const [share, mood] of want) expect([share, waitMood(share)]).toEqual([share, mood]);
});

test('served: one mood per grade', () => {
  expect(['sempurna', 'sedap', 'bolehlah', 'gagal'].map(serveMood)).toEqual(['delighted', 'happy', 'sad', 'angry']);
});

// Offline play needs every file in the cache, and one missing file makes the whole install fail.
import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { files, modules, root } from '../tools/precache.mjs';

const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const listed = [...sw.split('// precache:start')[1].split('// precache:end')[0].matchAll(/^ {2}'(.+)',\r?$/gm)].map((m) => m[1]);

test('every precached file exists', () => {
  expect(listed.length).toBeGreaterThan(40);
  expect(listed.filter((f) => !existsSync(join(root, f)))).toEqual([]);
});

test('every module reachable from js/main.js is precached', () => {
  const reachable = modules();
  expect(reachable).toContain('js/audio/audio.js'); // a dynamic import
  expect(reachable.filter((f) => !listed.includes(f))).toEqual([]);
});

test('every recording the sound engine asks for exists and is precached', () => {
  const source = readFileSync(join(root, 'js/audio/audio.js'), 'utf8');
  const [, loops] = source.match(/LOOP_GAIN = \{ __proto__: null, (.+) \}/);
  const [, shots] = source.match(/SAMPLES = \[\.\.\.Object\.keys\(LOOP_GAIN\), (.+)\]/);
  const names = [...[...loops.matchAll(/(\w+):/g)].map((m) => m[1]), ...[...shots.matchAll(/'(\w+)'/g)].map((m) => m[1])];
  expect(listed.filter((f) => f.endsWith('.mp3'))).toEqual(names.map((n) => `audio/${n}.mp3`).sort());
});

test('the list in sw.js is current (run: node tools/precache.mjs)', () => {
  expect(listed).toEqual(files());
});

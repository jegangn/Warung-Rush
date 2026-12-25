// Dev tool: rewrites the precache list in sw.js with every file the game loads.
// Usage: node tools/precache.mjs   (run it after adding, moving or removing a module, stylesheet, icon or recording)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// import x from './a.js', import './a.js', export * from './a.js', import('./a.js')
const IMPORT = /\b(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g;

/** Every module reachable from `entry`, as paths from the repo root. */
export function modules(entry = 'js/main.js') {
  const seen = new Set([entry]);
  for (const file of seen) { // a Set visits what is added while looping
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    for (const [, to] of source.matchAll(IMPORT)) seen.add(path.posix.join(path.posix.dirname(file), to));
  }
  return [...seen].sort();
}

const folder = (dir, ext) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => `${dir}/${f}`);

export const files = () => ['./', 'index.html', 'manifest.json', ...folder('css', '.css'), ...folder('icons', '.png'), ...folder('audio', '.mp3'), ...modules()];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sw = path.join(root, 'sw.js'), old = fs.readFileSync(sw, 'utf8'), list = files();
  const block = /(\/\/ precache:start[^\n]*\n)[\s\S]*?(\/\/ precache:end)/;
  if (!block.test(old)) throw new Error('sw.js has no precache:start / precache:end block');
  fs.writeFileSync(sw, old.replace(block, (_, start, end) => `${start}const ASSETS = [\n${list.map((f) => `  '${f}',\n`).join('')}];\n${end}`));
  console.log(`sw.js: ${list.length} files`);
}

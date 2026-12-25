const KEY = 'warung-rush-2-save';

export function defaultSave() {
  return {
    v: 1,
    rm: 0,
    medals: {},
    upgrades: {},
    dishes: [],
    cosmetics: { counter: 'counter_steel', plates: 'classic', owned: ['counter_steel', 'classic'] },
    settings: { sfx: 1, music: 1, santai: false, hints: true, lefty: false },
    seen: { techniques: [], intro: [] },
    endless: {},
    lastMenu: {},
  };
}

const kind = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);

// Values of the wrong type fall back to the default; an empty default object is an open map, kept as saved.
function merge(base, saved) {
  if (kind(saved) !== kind(base)) return base;
  if (kind(base) !== 'object' || !Object.keys(base).length) return saved;
  return Object.fromEntries(Object.keys(base).map((k) => [k, merge(base[k], saved[k])]));
}

export function loadSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1) return merge(defaultSave(), saved);
  } catch (e) {
    console.warn('Save could not be read, starting fresh', e);
  }
  return defaultSave();
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (e) {
    console.warn('Save could not be written', e);
  }
}

export function resetSave() {
  const save = defaultSave();
  writeSave(save);
  return save;
}

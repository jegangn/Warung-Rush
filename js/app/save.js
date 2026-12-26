const KEY = 'warung-rush-2-save';

export function defaultSave() {
  return {
    v: 1,
    rm: 0,
    medals: {},
    upgrades: {},
    dishes: [],
    cosmetics: { counter: 'venue', plates: 'classic', owned: ['venue', 'classic'] }, // 'venue': the venue's own counter
    settings: { sfx: 1, music: 0, santai: false, hints: true, lefty: false },
    seen: { techniques: [], intro: ['audio2'] },
    endless: {},
    lastMenu: {},
    totals: { served: 0, happy: 0, perfect: 0, rushes: 0 }, // over the whole career
    regulars: {}, // customer: happy serves
    mastery: {}, // dish: perfect plates
    // The special of `date` and today's best try, then the run of dates. twist '' is none: null would not survive loading.
    daily: { date: '', venue: 0, from: '', twist: '', menu: [], medal: 0, rating: 0, streak: 0, last: '', best: 0, won: 0 },
    trophies: {}, // id: when it was earned (0 = before the game kept track)
    ended: false, // the last day has a medal
    at: 0, // when it was last written; online save keeps the money of whichever device played last
    born: 0, // when it was started over; a newer game replaces an older one on every device
  };
}

const kind = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);

// Values of the wrong type fall back to the default; an empty default object is an open map, kept as saved.
function merge(base, saved) {
  if (kind(saved) !== kind(base)) return base;
  if (kind(base) !== 'object' || !Object.keys(base).length) return saved;
  return Object.fromEntries(Object.keys(base).map((k) => [k, merge(base[k], saved[k])]));
}

// Saves from before 'venue' existed store 'counter_steel' both for "never chose" and for "chose steel".
// Without a bought counter it can only mean the first.
function migrate(save, saved) {
  // The music is off by default since the recorded sounds came in ('audio2'). Older saves are switched once.
  if (!saved.seen?.intro?.includes?.('audio2')) {
    save.settings = { ...save.settings, music: 0 };
    save.seen = { ...save.seen, intro: [...save.seen.intro.filter((x) => x !== 'audio2'), 'audio2'] };
  }
  // A damaged medal entry (null, a number) would crash every screen that reads medals.
  save.medals = Object.fromEntries(Object.entries(save.medals).filter(([, m]) => m && typeof m === 'object'));
  for (const k of ['trophies', 'regulars', 'mastery']) save[k] = Object.fromEntries(Object.entries(save[k]).filter(([, n]) => typeof n === 'number'));
  // A campaign finished before the ending existed still gets to see it.
  if (save.medals.v5d8?.medal > 0) save.ended = true;
  const { counter, owned } = save.cosmetics;
  if (owned.includes('venue')) return save;
  const bought = owned.some((id) => id.startsWith?.('counter_') && id !== 'counter_steel');
  return { ...save, cosmetics: { ...save.cosmetics, counter: counter === 'counter_steel' && !bought ? 'venue' : counter, owned: ['venue', ...owned] } };
}

/** A save from storage or from the server, made safe to use; null when it is not a save. */
export const cleanSave = (saved) => (saved?.v === 1 ? migrate(merge(defaultSave(), saved), saved) : null);

export function loadSave() {
  try {
    const save = cleanSave(JSON.parse(localStorage.getItem(KEY)));
    if (save) return save;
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
  const save = { ...defaultSave(), at: Date.now(), born: Date.now() };
  writeSave(save);
  return save;
}

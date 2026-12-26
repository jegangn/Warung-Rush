// Online save: the same game on every device that knows the save code. The save on the device stays the one the
// game plays from; this merges it with the copy on the server (api/save.js). Without a server it stays off and
// nothing else changes.
import { CODE, mergeSaves, newCode } from '../core/sync.js';
import { awardTrophies } from '../core/trophies.js';
import * as data from '../data/index.js';
import { cleanSave, writeSave } from './save.js';

// GitHub Pages cannot run the save server: from there the game talks to the copy of this site on Vercel.
// Empty until that site exists; its address must also be allowed in index.html (connect-src).
const REMOTE = '';
const KEY = 'warung-rush-2-code', API = location.hostname.endsWith('github.io') ? REMOTE : 'api/save';
// Settings are each device's own, so they do not count as a difference.
const same = (a, b) => JSON.stringify({ ...a, settings: 0 }) === JSON.stringify({ ...b, settings: 0 });

/** onPulled(): the save was replaced by a merged one; screens that show it should redraw. */
export function createCloud(app, onPulled) {
  let code = null, online = API ? null : false, failed = false, timer = 0, running = null;
  const watchers = new Set();
  try {
    const kept = localStorage.getItem(KEY);
    if (CODE.test(kept ?? '')) code = kept;
  } catch { /* storage blocked: online save stays off */ }

  const tell = () => watchers.forEach((fn) => fn());
  function keep(next) {
    code = next;
    try {
      if (next) localStorage.setItem(KEY, next);
      else localStorage.removeItem(KEY);
    } catch { /* it still works until the page closes */ }
  }

  async function call(method, forCode, save) {
    const res = await fetch(API, {
      method, cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { ...(forCode && { 'x-save-code': forCode }), ...(save && { 'content-type': 'application/json' }) },
      body: save && JSON.stringify({ save }),
    });
    const body = res.headers.get('content-type')?.includes('json') ? await res.json() : {};
    return { ...body, status: res.status };
  }

  // Fetch the server's copy, merge, keep the result here and send it back if the server lacks anything.
  // mustExist: joining someone's game must not start a new one under a mistyped code.
  async function exchange(forCode, mustExist) {
    const got = await call('GET', forCode);
    if (got.status !== 200 && got.status !== 404) throw new Error(`save server answered ${got.status}`);
    const theirs = got.status === 200 ? cleanSave(got.save) : null;
    if (!theirs && mustExist) return false;
    // Two halves of a career can add up to a trophy.
    // A device that joins takes the game's money as it is, whatever was tapped here before joining.
    const mine = mustExist ? { ...app.save, at: 0 } : app.save;
    const merged = theirs ? awardTrophies(mergeSaves(mine, theirs), null, data).save : app.save;
    if (!same(merged, app.save)) {
      app.save = merged;
      writeSave(merged);
      onPulled();
    }
    if (!theirs || !same(merged, theirs)) {
      const put = await call('PUT', forCode, merged);
      if (put.status !== 200) throw new Error(`save server answered ${put.status}`);
    }
    return true;
  }

  function sync() {
    if (!code || !API) return Promise.resolve();
    return (running ??= exchange(code)
      .then(() => { failed = false; online = true; }, (e) => { failed = true; console.warn('Online save will try again', e); })
      .finally(() => { running = null; tell(); }));
  }

  return {
    get code() { return code; },
    /** true: the server is there. false: this site has none. null: not known (no connection). */
    get online() { return online; },
    get failed() { return failed; },
    watch(fn) { watchers.add(fn); return () => watchers.delete(fn); },
    async check() {
      if (!API) return;
      try {
        online = (await call('GET')).online === true;
      } catch { /* no connection: still unknown */ }
      tell();
    },
    sync,
    /** After a change: send it soon, once, however many changes follow each other. */
    later() {
      if (!code) return;
      clearTimeout(timer);
      timer = setTimeout(sync, 2500);
    },
    /** Start saving this game online. Resolves to the new code, or '' when the server cannot be reached. */
    async turnOn() {
      const fresh = newCode();
      try {
        if ((await call('PUT', fresh, app.save)).status !== 200) return '';
      } catch { return ''; }
      keep(fresh);
      failed = false;
      tell();
      return fresh;
    },
    /** Join the game saved under a code from another device. Resolves to 'ok', 'none' (no such game) or 'offline'. */
    async join(wanted) {
      try {
        if (!(await exchange(wanted, true))) return 'none';
      } catch { return 'offline'; }
      keep(wanted);
      failed = false;
      tell();
      return 'ok';
    },
    turnOff() {
      clearTimeout(timer);
      keep(null);
      tell();
    },
  };
}

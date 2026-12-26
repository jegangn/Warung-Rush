import { initStage } from './app/stage.js';
import { loadSave, writeSave } from './app/save.js';
import { go, initRouter, redraw, registerScreen } from './app/router.js';
import { awardTrophies } from './core/trophies.js';
import { dateKey, rollDaily } from './core/daily.js';
import * as data from './data/index.js';
import { setTapSound } from './ui/widgets.js';
import * as title from './ui/screens/title.js';
import * as map from './ui/screens/map.js';
import * as briefing from './ui/screens/briefing.js';
import * as kitchen from './ui/screens/kitchen.js';
import * as receipt from './ui/screens/receipt.js';
import * as ending from './ui/screens/ending.js';
import * as shop from './ui/screens/shop.js';
import * as recipes from './ui/screens/recipes.js';
import * as settings from './ui/screens/settings.js';
import * as trophies from './ui/screens/trophies.js';
import * as regulars from './ui/screens/regulars.js';
import * as guide from './ui/screens/guide.js';

async function loadAudio() {
  try {
    return (await import('./audio/audio.js')).createAudio();
  } catch (e) {
    console.warn('Playing without sound', e);
    const off = () => {};
    return { unlock: off, hide: off, setVolumes: off, play: off, loop: off, music: off, stopAll: off };
  }
}

// WebKit can run modules before the stylesheets apply, and the stage would then be measured wrongly.
if (document.readyState !== 'complete') {
  await new Promise((done) => window.addEventListener('load', done, { once: true }));
}
initStage();

// A save from before the trophies gets what it already earned, without a fuss.
const opened = awardTrophies(loadSave(), null, data);
if (opened.fresh.length) writeSave(opened.save);

const app = {
  go,
  save: opened.save,
  /** Store a change that is not play (a note was read): the save's "last played" time stays. */
  keep(save) {
    app.save = save;
    writeSave(save);
  },
  commit(save) {
    app.save = { ...save, at: Date.now() };
    writeSave(app.save);
  },
  audio: await loadAudio(),
};

app.audio.setVolumes(app.save.settings);
setTapSound(() => app.audio.play('tap'));
// Not once: iOS suspends audio again whenever the app goes to the background.
for (const type of ['pointerdown', 'pointerup', 'keydown']) {
  window.addEventListener(type, () => app.audio.unlock(), { capture: true });
}
document.addEventListener('visibilitychange', () => app.audio.hide(document.hidden));

// The app often comes back to the front on a new date with the map still open: today's special goes up on the slate.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && rollDaily(app.save, dateKey(new Date()), data) !== app.save) redraw(['map']);
});

window.__app = app; // dev tools (tools/shot.mjs --eval)
initRouter(app);
for (const [name, screen] of Object.entries({ title, map, briefing, kitchen, receipt, ending, shop, recipes, settings, trophies, regulars, guide })) {
  registerScreen(name, screen);
}
go('title');

if (location.protocol === 'https:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Offline play unavailable', e));
}

import { el, onTap } from '../widgets.js';
import { resetSave } from '../../app/save.js';
import { readCode } from '../../core/sync.js';
import { begin, nav, surface, tag } from '../meta/kit.js';

export function mount(root, params, app) {
  begin(root, app);

  function set(key, value) {
    app.commit({ ...app.save, settings: { ...app.save.settings, [key]: value } });
    app.audio.setVolumes(app.save.settings);
    if (key === 'music') app.audio.music(value > 0);
  }

  function slider(key, label) {
    const show = el('output', null);
    const input = el('input', {
      type: 'range', min: 0, max: 100, step: 5, value: Math.round(app.save.settings[key] * 100), 'aria-label': label,
      oninput: () => { set(key, input.value / 100); paint(); },
      onchange: () => { if (key === 'sfx') app.audio.play('bell'); },
    });
    const paint = () => {
      show.textContent = input.value;
      input.style.setProperty('--fill', `${input.value}%`);
    };
    paint();
    return el('div', { class: 'control' }, el('div', { class: 'engraved' }, el('b', null, label)), input, show);
  }

  function lever(key, label, note) {
    const b = onTap(el('button', { class: 'lever', role: 'switch', 'aria-label': label }, el('i')), () => { set(key, !app.save.settings[key]); paint(); });
    const paint = () => b.setAttribute('aria-checked', app.save.settings[key]);
    paint();
    return el('div', { class: 'control' }, el('div', { class: 'engraved' }, el('b', null, label), el('span', null, note)), b);
  }

  // ---- online save: one code names the game on every device ----
  const cloud = app.cloud, online = el('div', { class: 'control online' });
  let entering = false, busy = false, note = '';
  const words = (title, sub) => el('div', { class: 'engraved', role: 'status' }, el('b', null, title), el('span', null, sub));
  const button = (label, fn) => onTap(el('button', { class: 'steel-btn', disabled: busy }, label), fn);
  // One request at a time; `note` is what it came back with.
  async function run(job) {
    busy = true;
    note = 'One moment...';
    paintOnline();
    note = await job() ?? '';
    busy = false;
    if (online.isConnected) paintOnline();
  }
  function paintOnline() {
    if (cloud.code) {
      online.replaceChildren(
        words('Online save', note || (cloud.failed ? 'No connection. It will try again.' : 'On. Enter this code on your other device.')),
        el('output', { class: 'code' }, cloud.code),
        button('TURN OFF', () => { cloud.turnOff(); note = 'Off. This device keeps its own copy.'; paintOnline(); ask(false); }));
    } else if (entering) {
      const input = el('input', { class: 'code', type: 'text', maxlength: 14, placeholder: 'XXXX-XXXX-XXXX', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Save code' });
      const go = () => {
        const code = readCode(input.value);
        if (!code) { note = 'That is not a code. Check it and try again.'; paintOnline(); return; }
        run(async () => {
          const result = await cloud.join(code);
          entering = result !== 'ok';
          if (result === 'ok') ask(false);
          return { ok: '', none: 'No game has that code. Check it and try again.', offline: 'No connection. Try again.' }[result];
        });
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      online.replaceChildren(words('Enter the code', note || 'It is in Settings on your other device.'), input,
        button('OK', go), button('CANCEL', () => { entering = false; note = ''; paintOnline(); }));
    } else if (cloud.online === false) {
      online.replaceChildren(words('Online save', 'Not set up on this site. Your game is saved on this device.'));
    } else {
      online.replaceChildren(
        words('Online save', note || 'Shares your game with your other devices.'),
        button('TURN ON', () => run(async () => { const code = await cloud.turnOn(); if (code) ask(false); return code ? '' : 'No connection. Try again.'; })),
        button('I HAVE A CODE', () => { entering = true; note = ''; paintOnline(); }));
    }
  }
  const unwatch = cloud.watch(() => { if (!busy && !entering) paintOnline(); });
  if (cloud.online === null) cloud.check();
  paintOnline();

  const danger = el('div', { class: 'control danger' });
  function ask(sure) {
    danger.replaceChildren(
      el('div', { class: 'engraved', role: 'status' }, el('b', null, sure ? 'Sure? This cannot be undone.' : 'Start over'), el('span', null, sure ? 'All medals, money and upgrades go in the bin.' : cloud.code ? 'Erases this game on every device.' : 'Erases this save.')),
      ...(sure ? [
        onTap(el('button', { class: 'steel-btn' }, 'CANCEL'), () => ask(false)),
        onTap(el('button', { class: 'steel-btn red' }, 'DELETE'), () => {
          app.commit(resetSave());
          app.audio.setVolumes(app.save.settings);
          app.audio.play('bin');
          nav(app, 'title');
        }),
      ] : [onTap(el('button', { class: 'steel-btn' }, 'DELETE ALL'), () => ask(true))]));
  }
  ask(false);

  root.append(
    surface('tile_wall'),
    el('div', { class: 'panel' },
      surface('counter_steel', 1080, 848),
      [1, 2, 3, 4].map(() => el('i', { class: 'screw' })),
      el('h1', null, 'SETTINGS'),
      slider('sfx', 'Kitchen sounds'),
      slider('music', 'Music'),
      lever('santai', 'Relaxed mode', 'Customers never lose patience.'),
      lever('hints', 'Recipe hints', 'Off pays 15% more in tips.'),
      lever('lefty', 'Left-handed', 'Puts the ingredient trays on the left.'),
      online,
      danger),
    tag('BACK', () => nav(app, params.from ?? 'title'), 'back settings-back'),
  );
  return unwatch;
}

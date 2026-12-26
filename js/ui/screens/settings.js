import { el, onTap } from '../widgets.js';
import { resetSave } from '../../app/save.js';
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

  const danger = el('div', { class: 'control danger' });
  function ask(sure) {
    danger.replaceChildren(
      el('div', { class: 'engraved', role: 'status' }, el('b', null, sure ? 'Sure? This cannot be undone.' : 'Start over'), el('span', null, sure ? 'All medals, money and upgrades go in the bin.' : 'Erases this save.')),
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
      danger),
    tag('BACK', () => nav(app, params.from ?? 'title'), 'back settings-back'),
  );
}

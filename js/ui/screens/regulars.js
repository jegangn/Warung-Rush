// The Regulars book: a photograph of every customer on the stall's painted wall, and a card about the one last tapped.
import { canvasEl, el, onTap } from '../widgets.js';
import { CUSTOMERS, DISHES, REGULARS, VENUES } from '../../data/index.js';
import { HEARTS, HEART_TIP, hearts, toNext } from '../../core/loyalty.js';
import { venueUnlocked } from '../../core/progress.js';
import { artPic, begin, dishPic, marks, nav, surface, tag, tape, woodFrame } from '../meta/kit.js';

const BOARD = { x: 28, y: 22, w: 1010, h: 856, frame: 26 };

export function mount(root, params, app) {
  begin(root, app);
  const { save } = app;
  const served = (name) => save.regulars[name] ?? 0;
  const level = (name) => hearts(served(name));
  const portrait = (name, size) => artPic('person', size, { who: name, mood: 'happy' }, 1);
  const people = [...CUSTOMERS].sort((a, b) => level(b) - level(a)); // a stable sort keeps the data order within a level

  const card = el('section', { class: 'paper regular-card', 'aria-live': 'polite' });
  const photos = new Map();

  function favourite(name) {
    const dish = DISHES[REGULARS[name].fav], open = venueUnlocked(save, VENUES[dish.venue - 1]);
    return onTap(el('button', { class: 'fav', disabled: !open }, dishPic(dish, 100),
      el('span', null, 'Favourite dish', el('b', null, dish.name), el('small', null, open ? 'See the recipe' : 'Not on your menu yet'))),
    () => nav(app, 'recipes', { dishId: dish.id, from: 'regulars', back: { from: params.from, who: name } }));
  }

  function open(name) {
    for (const [who, b] of photos) b.setAttribute('aria-pressed', who === name);
    const n = served(name), h = level(name), more = toNext(n, HEARTS), { about, says } = REGULARS[name];
    card.replaceChildren(
      tape(),
      el('header', null,
        el('figure', { class: `polaroid${h ? '' : ' stranger'}` }, portrait(name, 176)),
        el('div', null, el('h2', null, name), marks('heart', h),
          h > 0 && el('p', null, `Tips ${Math.round(HEART_TIP * h * 100)}% more`))),
      el('p', { class: 'visits' }, n ? `Served happy ${n === 1 ? 'once' : `${n} times`}` : 'Not served happy yet',
        more ? el('span', null, `${more} more for the ${h ? 'next' : 'first'} heart`) : el('b', { class: 'regular-stamp' }, 'REGULAR')),
      el('p', null, h ? about : 'Has not become a regular yet.'),
      ...(h ? [] : [el('p', { class: 'hint' }, `Every heart makes the tips ${HEART_TIP * 100}% bigger. Two hearts show the favourite dish.`)]),
      ...(h > 1 ? [favourite(name)] : []),
      ...(h > 2 ? [el('blockquote', null, `“${says}”`)] : []));
  }

  for (const name of people) {
    const h = level(name);
    photos.set(name, onTap(el('button', { class: `snap${h ? '' : ' stranger'}`, 'aria-label': `${name}, ${h} of 3 hearts` },
      tape(), portrait(name, 134), el('b', null, name), marks('heart', h)),
    () => { app.audio.play('page'); open(name); }));
  }

  const { x, y, w, h, frame } = BOARD, wood = canvasEl(w, h);
  woodFrame(wood.ctx, w, h, frame);
  root.append(
    surface('counter_wood'),
    el('section', { class: 'trophy-board', style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px` },
      el('div', { class: 'snaps scroll', style: `inset:${frame}px` }, el('div', { class: 'planks' }, [...photos.values()])),
      wood.canvas,
      el('h1', null, 'REGULARS', el('span', null, `${people.filter(level).length} of ${people.length}`))),
    card,
    tag('BACK', () => nav(app, params.from ?? 'title'), 'back trophies-back'),
  );
  open(params.who ?? people.reduce((a, b) => (served(b) > served(a) ? b : a)));
}

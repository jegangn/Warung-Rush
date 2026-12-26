import { canvasEl, el, onTap, rm } from '../widgets.js';
import * as data from '../../data/index.js';
import { sen } from '../../core/grading.js';
import { STARS, STAR_PAY, stars, toNext } from '../../core/loyalty.js';
import { venueUnlocked } from '../../core/progress.js';
import { drawTray } from '../../art/compose.js';
import { begin, dishPic, marks, nav, paintSoon, surface, tag, tape } from '../meta/kit.js';

const { APPLIANCES, DISHES, INGREDIENTS, TECHNIQUES, VENUES } = data;
const CUE = { toss: 'Toss', flip: 'Flip', turn: 'Turn', stir: 'Stir', baste: 'Baste' };
const TIMES = ['', 'once', 'twice', 'three times'];
const VESSEL = {
  vessel_glass_mug: 'Into the glass', vessel_tall_glass: 'Into the glass', vessel_cup_saucer: 'Into the cup', vessel_bowl: 'Into the bowl', vessel_dessert_bowl: 'Into the bowl',
  vessel_leaf_plate: 'Onto the leaf', vessel_paper: 'Onto the paper', vessel_basket: 'Into the basket', vessel_steel_tray: 'Onto the tray',
};

function tray(id) {
  const { canvas, ctx } = canvasEl(92, 92);
  paintSoon(canvas, () => drawTray(ctx, id, 46, 46, 88));
  return el('span', { class: 'ing' }, canvas, el('span', null, INGREDIENTS[id].name, INGREDIENTS[id].source === 'batch' && el('u', null, 'from well')));
}

// "Toss twice", "Flip once, then baste once"
function cues(actions) {
  const runs = [];
  for (const { kind } of actions) (runs.at(-1)?.kind === kind ? runs.at(-1) : (runs.push({ kind, n: 0 }), runs.at(-1))).n++;
  const text = runs.map((r) => `${CUE[r.kind].toLowerCase()} ${TIMES[r.n] ?? `${r.n} times`}`).join(', then ');
  return text ? `${text[0].toUpperCase()}${text.slice(1)}.` : 'Leave it alone.';
}

function step(stage, dish) {
  if (stage.type === 'add') return {
    title: stage.target === 'pan' ? `Into the ${APPLIANCES[stage.appliance].name}` : VESSEL[dish.vessel] ?? 'Onto the plate',
    body: el('div', { class: 'ings' }, stage.items.map(tray)),
  };
  if (stage.type === 'cook') return {
    title: `${APPLIANCES[stage.appliance].name}, ${stage.time} seconds`,
    body: el('p', null, `${cues(stage.actions)} Take it off when the ring turns green.`),
  };
  if (stage.type === 'fill') return { title: `${INGREDIENTS[stage.liquid]?.name ?? stage.label}, to the line`, body: el('p', null, TECHNIQUES.fill.text) };
  if (stage.type === 'taps') return { title: `${stage.label}, ${stage.count} taps`, body: el('p', null, 'Work it by hand until the count is done.') };
  return { title: `${stage.label.replace(/!$/, '')}, ${stage.hits} times`, body: el('p', null, TECHNIQUES.timing.text) };
}

export function mount(root, params, app) {
  begin(root, app);
  const { save } = app;
  const known = (d) => venueUnlocked(save, VENUES[d.venue - 1]) && (!d.premium || save.dishes.includes(d.id));
  const right = el('section', { class: 'paper note-right' });
  const entries = new Map();

  function open(dish) {
    for (const [id, b] of entries) {
      b.classList.toggle('open', id === dish.id);
      b.setAttribute('aria-pressed', id === dish.id);
    }
    const perfect = save.mastery[dish.id] ?? 0, got = stars(perfect), more = toNext(perfect, STARS);
    const steps = dish.stages.map((s) => step(s, dish));
    right.replaceChildren(
      el('header', null,
        el('div', { class: 'snapshot' }, dishPic(dish, 250), tape('t1'), tape('t2')),
        el('div', { class: 'dish-title' }, el('h1', null, dish.name), 
          el('p', { class: 'mastery' }, marks('star', got), el('span', null, `${perfect} perfect plate${perfect === 1 ? '' : 's'}`, el('small', null, more ? `${more} more for the ${got ? 'next' : 'first'} star` : 'All three stars'))),
          el('b', null, rm(sen(dish.price * (1 + STAR_PAY * got))), got > 0 && el('small', null, `${Math.round(STAR_PAY * got * 100)}% more with stars`)),
          el('p', null, dish.desc)),
        onTap(el('button', { class: 'enamel-btn' }, 'PRACTICE'), () => nav(app, 'kitchen', { practice: dish.id }))),
      el('div', { class: 'recipe-body' },
        el('ol', { class: 'steps scroll' }, steps.map((s, i) => el('li', null, el('b', { class: 'num' }, i + 1), el('div', null, el('h3', null, s.title), s.body)))),
        el('aside', { class: 'requests' }, el('h3', null, 'Customers say'),
          dish.mods.map((m) => el('p', null, m.label, m.price > 0 && el('span', null, `+${rm(m.price)}`))))));
  }

  const index = VENUES.map((v) => [
    el('h3', null, v.name),
    Object.values(DISHES).filter((d) => d.venue === v.id).map((d) => {
      if (!known(d)) return el('p', { class: 'entry unknown' }, '???', venueUnlocked(save, v) && el('small', null, 'in the shop'));
      const b = onTap(el('button', { class: 'entry' }, d.name), () => { app.audio.play('page'); open(d); });
      entries.set(d.id, b);
      return b;
    }),
  ]);

  root.append(
    surface('counter_wood'),
    el('div', { class: 'notebook' },
      el('section', { class: 'paper note-left' }, el('h2', null, 'Recipe Book'), el('p', { class: 'owner' }, "Tok Wan's. Hands off."), el('div', { class: 'index scroll' }, index)),
      right,
      el('div', { class: 'spiral' })),
    tag('BACK', () => nav(app, params.from ?? 'map', params.back), 'back note-back'),
  );
  if (entries.has(params.dishId)) {
    const row = entries.get(params.dishId), index = row.parentElement;
    index.scrollTop = row.offsetTop - index.offsetTop - 140;
  }
  open(entries.has(params.dishId) ? DISHES[params.dishId] : DISHES[entries.keys().next().value]);
}

// How to Play: six laminated cards. A screen of its own from the title, and an overlay over the paused kitchen.
// The order slips and the work slip in the pictures are the kitchen's own, so they always look like the real ones.
import { el, onTap, canvasEl } from '../widgets.js';
import { APPLIANCES, DISHES, INGREDIENTS } from '../../data/index.js';
import { resolveStages } from '../../core/recipe.js';
import { drawBay, drawTray, drawVessel, drawWell } from '../../art/compose.js';
import { drawSprite, paint } from '../../art/registry.js';
import { TAU } from '../../art/paint.js';
import { panRing, plate, typeScale } from '../kitchen/scene.js';
import { createBoard } from '../kitchen/board.js';
import { createTickets } from '../kitchen/tickets.js';
import { loop } from '../kitchen/coach.js';
import { begin, medal, nav, paintSoon, surface, tag } from '../meta/kit.js';

const W = 760, H = 560;
const NAVY = '#23262a', RED = '#a51226', GREEN = '#5fd46a', AMBER = '#f0b22c';
const around = (x, y, w, h = w) => ({ l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 });

const steel = (g, y = 0) => paint(g, 'counter_steel', W / 2, (H + y) / 2, W, { w: W, h: H - y });

/** A real order slip or two, in front of the customers standing at x. */
function dockets(orders, selected) {
  const box = el('div', { class: 'guide-rail' });
  createTickets(box, { onSelect() {}, spot: (id) => orders[id - 1].spot }).update({
    selected, tickets: orders.map((o, i) => ({ id: i + 1, mods: [], vip: false, patienceMax: 1, status: 'working', ...o })),
  });
  return box;
}

/** The real work slip for the first stage of a dish, with `added` already ticked off. */
function workSlip(dish, added) {
  const [stage] = resolveStages(dish, []), board = createBoard(el('div'), { vessel: {}, bell: {}, slip: {} }, { hints: true, act: {} });
  board.update({ id: 1, dishId: dish.id, stages: [stage], stageIndex: 0, status: 'working', burns: 0, added, need: stage.items.filter((id) => !added.includes(id)) });
  return board.slip;
}

const cooking = (dish) => dish.stages.find((s) => s.type === 'cook');
function pan(g, dish, x, y, s, d) {
  const { appliance, result } = cooking(dish);
  drawBay(g, { type: appliance, item: { state: 'cooking', result, contents: [], t: 1, time: 1, d } }, APPLIANCES[appliance], x, y, s, 2);
  return appliance;
}

// Each card: draw(ctx) paints the picture, over() adds the paper on it, rings are the grease-pencil loops.
const CARDS = [
  {
    title: 'Orders',
    lines: ['Tap a slip on the counter to work on that order.', 'The bar under it is the customer’s patience. When it runs out, they leave.', 'Red words change the recipe.'],
    draw(g) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, 430);
      g.clip();
      paint(g, 'hatch_morning', W / 2, 215, W, { w: W, h: 430 });
      [['Makcik Ros', 'happy'], ['Raju', 'calm'], ['Mei Ling', 'restless']].forEach(([who, mood], i) => drawSprite(g, 'person', 130 + i * 250, 200, 300, { who, mood }, 1));
      g.restore();
      steel(g, 430);
      paint(g, 'hatch_sill', W / 2, 442, W, { w: W, h: 44, material: 'wood' });
    },
    over: () => dockets([
      { no: 7, customer: 'Makcik Ros', dishId: 'nasi_lemak', patience: 0.86, spot: { x: 87, w: 158 } },
      { no: 8, customer: 'Raju', dishId: 'mee_goreng', mods: [DISHES.mee_goreng.mods[0].id], patience: 0.42, spot: { x: 253, w: 158 } },
      { no: 9, customer: 'Mei Ling', dishId: 'teh_tarik', patience: 0.2, spot: { x: 420, w: 158 } },
    ], 1),
    rings: [around(130, 366, 268, 190)],
  },
  {
    title: 'The recipe slip',
    lines: ['The slip beside the plate lists what goes in next.', 'Tap those trays in any order. A wrong one counts as a mistake.', 'When it says “Done!”, ring the bell to serve.'],
    draw(g) {
      paint(g, 'counter_wood', W / 2, H / 2, W, { w: W, h: H });
      drawVessel(g, DISHES.nasi_lemak, 136, 190, 260, { items: ['nasi', 'sambal'].map((art) => ({ art, d: 1 })) });
      drawSprite(g, 'prop_bell', 136, 440, 150);
      ['telur_rebus', 'timun', 'kacang_bilis', 'telur_mata'].forEach((id, i) => {
        const x = 652, y = 74 + i * 137;
        drawTray(g, INGREDIENTS[id].art, x, y, 128);
        plate(g, INGREDIENTS[id].name, x, y + 50, { size: 21, bg: '#d5dade', fg: '#1f2326', max: 190 });
      });
    },
    over: () => el('div', { class: 'guide-slip' }, workSlip(DISHES.nasi_lemak, ['nasi', 'sambal'])),
    rings: [around(652, 82, 184, 146)],
  },
  {
    title: 'Cooking',
    lines: ['When the slip asks for a pan, tap a free one to start.', 'A red word such as FLIP means tap the pan, quickly.', 'When the ring turns green, tap again to take the food off. Too late, and it burns.'],
    draw(g) {
      steel(g);
      const s = 290, r = s * 0.575, [ax, bx, y] = [192, 568, 262];
      const a = pan(g, DISHES.burger_jalanan, ax, y, s, 0.5);
      panRing(g, a, ax, y, r, 1, 'rgba(10,11,12,.72)', 13);
      panRing(g, a, ax, y, r, 0.45, '#ece4d2', 10);
      panRing(g, a, ax, y, r * 0.86, 1, '#fff', 12);
      plate(g, 'FLIP', ax, y, { size: 56, bg: '#c8102e', fg: '#fff', pad: 18 });
      const b = pan(g, DISHES.mee_goreng, bx, y, s, 1);
      panRing(g, b, bx, y, r, 1, 'rgba(10,11,12,.72)', 13);
      panRing(g, b, bx, y, r, 1, GREEN, 17);
      plate(g, APPLIANCES[b].pullVerb.toUpperCase(), bx, 492, { size: 36, bg: '#2f7d3b', fg: '#fff' });
    },
  },
  {
    title: 'The wells',
    lines: ['Rice, sambal and curry wait here. Fill the wells before you open.', 'When one runs out, tap it to cook more. It takes time, so do not wait.', 'Food left too long goes stale. Tap it and cook a fresh batch.'],
    draw(g) {
      steel(g);
      const wells = [['nasi', 'ready', 10, 10, 'RICE  10'], ['sambal', 'ready', 2, 8, 'SAMBAL  2'], ['kuah_kari', 'stale', 5, 8, 'STALE'], ['kuah_dal', 'empty', 0, 10, 'OUT']];
      wells.forEach(([batchId, state, portions, portionsMax, words], i) => {
        const x = 196 + (i % 2) * 368, y = 128 + Math.floor(i / 2) * 270;
        drawWell(g, { batchId, state, portions, portionsMax }, x, y, 218);
        plate(g, words, x, y + 106, { size: 28, max: 220, bg: state === 'stale' ? RED : NAVY });
      });
    },
    rings: [around(564, 402, 290, 250)],
  },
  {
    title: 'Chores',
    lines: ['Hold your finger on a chore until it is done.', 'Wash up before the clean plates run out: a new dish needs one.', 'Change the gas before the flames die. Empty the bin before it is full.'],
    draw(g) {
      paint(g, 'counter_wood', W / 2, H / 2, W, { w: W, h: H });
      const at = [[206, 170], [554, 170], [380, 410]], s = 250;
      drawSprite(g, 'prop_sink', ...at[0], s, { amount: 0.67 });
      drawSprite(g, 'prop_gas', ...at[1], s, { level: 0.1 });
      drawSprite(g, 'prop_bin', ...at[2], s, { level: 1 });
      for (const [share, color] of [[1, 'rgba(0,0,0,.6)'], [0.65, AMBER]]) {
        g.beginPath();
        g.arc(...at[0], s * 0.49, -Math.PI / 2, -Math.PI / 2 + TAU * share);
        g.lineWidth = 20;
        g.strokeStyle = color;
        g.stroke();
      }
      [['WASH 4', NAVY], ['GAS', RED], ['FULL', RED]].forEach(([words, bg], i) => plate(g, words, at[i][0], at[i][1] + 104, { size: 30, bg }));
    },
  },
  {
    title: 'Money and medals',
    lines: ['Perfect plates in a row raise your tips.', 'Get through a rush hour with nobody lost and nothing failed, and it pays a bonus.', 'Medals open new places on the map.'],
    draw(g) {
      paint(g, 'counter_wood', W / 2, H / 2, W, { w: W, h: H });
      drawSprite(g, 'prop_tipjar', 178, 178, 300);
    },
    over: () => el('div', { class: 'guide-prizes' },
      el('div', { class: 'k-note grade sempurna stays', style: 'left:520px;top:112px' }, el('b', null, 'PERFECT'), el('span', null, '+RM 6.00  tip RM 1.90')),
      el('div', { class: 'k-note good stays', style: 'left:530px;top:252px' }, el('b', null, 'RUSH CLEARED'), el('span', null, '+RM 9.00')),
      el('div', { class: 'guide-medals' }, [1, 2, 3].map((n) => medal(n, 'huge')))),
  },
];

/** The cards, with their own buttons. `onClose` runs when the player is done reading. */
function cards(app, onClose) {
  const holder = el('div', { class: `guide-set${typeScale() > 1.15 ? ' small' : ''}`, role: 'dialog', 'aria-label': 'How to play' });
  function turn(i) {
    const { title, lines, draw, over, rings = [] } = CARDS[i], { canvas, ctx } = canvasEl(W, H);
    for (const old of holder.querySelectorAll('canvas')) old.width = 0; // Safari: hand the memory back now
    const picture = el('div', { class: 'guide-picture', inert: true, 'aria-hidden': 'true' }, canvas, over?.());
    const pencil = rings.map(loop).map((d) => `<path class="under" d="${d}"/><path d="${d}"/>`).join('');
    picture.insertAdjacentHTML('beforeend', `<svg class="guide-pencil" viewBox="0 0 ${W} ${H}">${pencil}</svg>`);
    const go = (n) => () => { app.audio.play('page'); turn(n); };
    const last = i === CARDS.length - 1;
    holder.replaceChildren(
      el('article', { class: 'laminate', 'data-card': i + 1 }, el('i', { class: 'eyelet' }),
        el('header', null, el('b', null, 'HOW TO PLAY'), el('span', null, `${i + 1} of ${CARDS.length}`)),
        picture,
        el('div', { class: 'guide-text', 'aria-live': 'polite' }, el('h1', null, title), lines.map((l) => el('p', null, l)))),
      el('nav', { class: 'guide-nav' },
        tag('CLOSE', onClose, 'back'),
        i > 0 && tag('BACK', go(i - 1)),
        onTap(el('button', { class: 'enamel-btn' }, last ? 'DONE' : 'NEXT'), last ? onClose : go(i + 1))));
    paintSoon(canvas, () => draw(ctx));
  }
  turn(0);
  return holder;
}

/** Over the paused kitchen. Returns a function that takes it away. */
export function openGuide(root, app, onClose) {
  const veil = el('div', { class: 'k-veil dark meta guide-veil' }, cards(app, onClose));
  root.append(veil);
  return () => veil.remove();
}

export function mount(root, params, app) {
  begin(root, app);
  root.append(surface('counter_wood'), cards(app, () => nav(app, params.from ?? 'title')));
}

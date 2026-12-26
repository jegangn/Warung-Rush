import { el, onTap, rm, canvasEl } from '../widgets.js';
import { CUSTOMERS, DISHES, TROPHIES } from '../../data/index.js';
import { hearts } from '../../core/loyalty.js';
import { medalPoints } from '../../core/progress.js';
import { dishIcon } from '../../art/compose.js';
import { drawSteam } from '../../art/fx.js';
import { paint } from '../../art/registry.js';
import { begin, nav, surface } from '../meta/kit.js';
import { setBackdrop } from '../../app/stage.js';

// [dish, centre x, centre y, size]
const SPREAD = [
  ['nasi_lemak', 215, 505, 350],
  ['satay', 540, 440, 270],
  ['roti_canai', 778, 505, 268],
  ['mee_goreng', 470, 730, 310],
  ['teh_tarik', 760, 755, 225],
];

function counter(ctx) {
  // The tiled wall behind the counter, with the shadow it drops on the wood.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1600, 270);
  ctx.clip();
  paint(ctx, 'tile_wall', 800, 135, 1600, { w: 1600, h: 270, tile: 54 });
  ctx.fillStyle = 'rgba(40,22,8,.35)';
  ctx.fillRect(0, 0, 1600, 270);
  ctx.restore();
  const g = ctx.createLinearGradient(0, 262, 0, 330);
  g.addColorStop(0, 'rgba(15,8,3,.85)');
  g.addColorStop(1, 'rgba(15,8,3,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 262, 1600, 70);
  for (const [id, x, y, s] of SPREAD) ctx.drawImage(dishIcon(DISHES[id], s), x - s / 2, y - s / 2, s, s);
}

function steam() {
  const { canvas, ctx } = canvasEl(260, 330);
  canvas.className = 'title-steam';
  let frame;
  const draw = (ms) => {
    ctx.clearRect(0, 0, 260, 330);
    drawSteam(ctx, 130, 230, 85, ms / 1000, 1.5);
    frame = requestAnimationFrame(draw);
  };
  draw(0);
  return { canvas, stop: () => cancelAnimationFrame(frame) };
}

export function mount(root, params, app) {
  begin(root, app);
  const { save } = app;
  const vapour = steam();
  const line = (label, note, name) => onTap(
    el('button', { class: 'chalk-line' }, el('b', null, label), el('small', null, note)),
    () => nav(app, name, { from: 'title' }));
  const points = medalPoints(save);
  const { served } = save.totals;

  const top = surface('counter_wood', 1600, 900, counter);
  setBackdrop({ base: 'counter_wood', wall: { id: 'tile_wall', h: 270 } });
  root.append(
    top,
    vapour.canvas,
    el('div', { class: 'lamp' }),
    el('header', { class: 'signboard' },
      el('i', { class: 'screw' }), el('i', { class: 'screw' }), el('i', { class: 'screw' }), el('i', { class: 'screw' }),
      el('h1', null, 'WARUNG RUSH'),
      el('p', null, 'Real kitchen. Real orders.')),
    el('nav', { class: 'chalkboard' },
      line('START', 'open the stall', 'map'),
      line('RECIPE BOOK', 'how every dish is made', 'recipes'),
      line('REGULARS', `${CUSTOMERS.filter((n) => hearts(save.regulars[n])).length} of ${CUSTOMERS.length} know you`, 'regulars'),
      line('TROPHIES', `${TROPHIES.filter((t) => t.id in save.trophies).length} of ${TROPHIES.length}`, 'trophies'),
      line('HOW TO PLAY', 'six short cards', 'guide'),
      line('SETTINGS', 'sound and controls', 'settings'),
      save.ended && line('THE LETTER', 'from Tok Wan', 'ending')),
    ...(points > 0 || save.rm > 0 || served > 0 ? [el('div', { class: 'paper title-tally' },
      el('span', null, 'Medals', el('b', null, `${points} points`)),
      el('span', null, 'Cash', el('b', null, rm(save.rm))),
      served > 0 && el('span', null, 'Customers served', el('b', null, served.toLocaleString('en'))))] : []),
  );
  return vapour.stop;
}

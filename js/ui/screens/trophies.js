// The trophy board: enamel badges pinned on felt, and the record book beside it.
import { el, onTap, canvasEl } from '../widgets.js';
import { CUSTOMERS, TROPHIES } from '../../data/index.js';
import { hearts, stars } from '../../core/loyalty.js';
import { noiseTex, texture } from '../../art/paint.js';
import { artPic, begin, nav, surface, tag, woodFrame } from '../meta/kit.js';

const BOARD = { x: 28, y: 22, w: 1150, h: 856, frame: 30 };
const CELL = { x: 38, y: 60, w: 179, h: 189 }; // the first cell on the board, and the size of each
const COLS = 6, TAG = { w: 452, h: 250 };

function felt() {
  const { w, h, frame } = BOARD, { canvas, ctx } = canvasEl(w, h);
  ctx.fillStyle = '#23483a';
  ctx.fillRect(0, 0, w, h);
  texture(ctx, 0, 0, w, h, noiseTex(512, 81, 90, 90, 1.2), 0.25, 'soft-light');
  texture(ctx, 0, 0, w, h, noiseTex(512, 82, 2, 4, 1), 0.13, 'overlay'); // the nap of the cloth
  woodFrame(ctx, w, h, frame);
  return canvas;
}

export function mount(root, params, app) {
  begin(root, app);
  const { trophies, totals, medals, endless, regulars, mastery, daily } = app.save;
  const has = (t) => t.id in trophies;

  // ---- the paper tag of the badge last tapped, tied to it with a string ----
  let open = null;
  const label = el('div', { class: 'trophy-tag', role: 'status' });
  function close() {
    open?.button.setAttribute('aria-expanded', 'false');
    open = null;
    label.replaceChildren();
    label.hidden = true;
  }
  function show(t, i, button) {
    const again = open?.button === button;
    close();
    if (again) return;
    open = { button };
    button.setAttribute('aria-expanded', 'true');
    const col = i % COLS, x = BOARD.x + CELL.x + (col + 0.5) * CELL.w, y = BOARD.y + CELL.y + Math.floor(i / COLS) * CELL.h + 74;
    const right = col < COLS / 2, top = Math.min(872 - TAG.h, Math.max(28, y - TAG.h / 2));
    label.className = `trophy-tag ${right ? 'right' : 'left'}`;
    label.style.cssText = `left:${right ? x + 104 : x - 104 - TAG.w}px;top:${top}px;width:${TAG.w}px;height:${TAG.h}px;--string:${y - top}px`;
    label.replaceChildren(el('h2', null, t.name), el('p', null, t.how), el('b', { class: has(t) ? 'earned' : '' }, has(t) ? 'Earned' : 'Not yet'));
    label.hidden = false;
    app.audio.play('page');
  }
  close();
  root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.badge')) close(); });

  const badges = TROPHIES.map((t, i) => {
    const button = el('button', { class: `badge${has(t) ? '' : ' locked'}`, 'aria-expanded': 'false', 'aria-label': `${t.name}, ${has(t) ? 'earned' : 'not yet'}` },
      artPic('badge', 146, { emblem: t.emblem, tier: t.tier, earned: has(t) }, 1), el('span', null, t.name));
    return onTap(button, () => show(t, i, button));
  });

  const row = (name, value) => el('p', { class: 'row' }, el('span', null, name), el('span', null, value.toLocaleString('en')));
  root.append(
    surface('tile_wall'),
    el('section', { class: 'trophy-board', style: `left:${BOARD.x}px;top:${BOARD.y}px;width:${BOARD.w}px;height:${BOARD.h}px` }, felt(),
      el('h1', null, 'TROPHIES', el('span', null, `${TROPHIES.filter(has).length} of ${TROPHIES.length}`)),
      el('div', { class: 'badges', style: `left:${CELL.x}px;top:${CELL.y}px;grid-template-columns:repeat(${COLS},${CELL.w}px);grid-auto-rows:${CELL.h}px` }, badges)),
    el('section', { class: 'paper career records' },
      el('h2', null, 'Record book'),
      row('Customers served', totals.served),
      row('Happy customers', totals.happy),
      row('Perfect plates', totals.perfect),
      row('Rush hours worked', totals.rushes),
      row('Gold medals', Object.values(medals).filter((m) => m.medal === 3).length),
      row('Best Open Late shift', Math.max(0, ...Object.values(endless))),
      row('Regulars', `${CUSTOMERS.filter((n) => hearts(regulars[n])).length} of ${CUSTOMERS.length}`),
      row('Dishes with a star', Object.values(mastery).filter(stars).length),
      row('Daily specials won', daily.won),
      row('Longest run', `${daily.best} ${daily.best === 1 ? 'day' : 'days'}`),
      el('p', { class: 'records-note' }, 'Trophies for a single day are earned in the normal mode, not Relaxed.')),
    label,
    tag('BACK', () => nav(app, params.from ?? 'title'), 'back trophies-back'),
  );
}

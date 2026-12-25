// Choosing what goes into the holding wells: the prep clipboard before opening, and the batch menu during service.
import { APPLIANCES, BATCHES, DISHES, INGREDIENTS } from '../../data/index.js';
import { batchesOf } from '../../core/recipe.js';
import { drawSprite } from '../../art/registry.js';
import { dishIcon } from '../../art/compose.js';
import { canvasEl, el, onTap } from '../widgets.js';

const picture = (draw, s) => {
  const { canvas, ctx } = canvasEl(s, s);
  draw(ctx, s);
  return canvas;
};
const batchPicture = (id, s) => picture((ctx) => drawSprite(ctx, id, s / 2, s / 2, s * 0.94), s);
export const PREP_ICON = 104, PREP_BATCH = 84 * 0.94;

/** Batches today's menu can need, those of the standard recipes first. */
export function menuBatches({ menu, kitchen }) {
  const basic = new Set(menu.flatMap((id) => DISHES[id].stages.flatMap((s) => s.items ?? [])));
  const all = new Set(menu.flatMap((id) => [...batchesOf(DISHES[id], INGREDIENTS)]));
  return [...all]
    .filter((id) => BATCHES[id].cookAt === 'well' || kitchen.bays.includes(BATCHES[id].cookAt))
    .sort((a, b) => basic.has(b) - basic.has(a));
}

const usedBy = (menu, batch) => menu.filter((id) => batchesOf(DISHES[id], INGREDIENTS).has(batch)).map((id) => DISHES[id].name).join(', ');

/** The clipboard. onPick(batchId) puts the batch in the first free well. */
export function createPrep(root, service, layout, { title, onPick, onOpen }) {
  const { config, state } = service, batches = menuBatches(config);
  const rows = batches.map((id) => ({ id, node: onTap(el('button', { class: 'prep-batch', 'data-batch': id },
    batchPicture(id, 84), el('span', null, el('b', null, BATCHES[id].name), el('small', null, usedBy(config.menu, id))), el('i', { class: 'prep-tick' })), () => onPick(id)) }));
  const board = el('section', { class: 'prep', style: `left:${layout.trays[0].x > layout.vessel.x ? 424 : 14}px` },
    el('div', { class: 'prep-sheet' },
      el('header', null, el('h2', null, 'Prep'), el('p', null, title)),
      el('div', { class: 'prep-menu' }, config.menu.map((id) => {
        const icon = dishIcon(DISHES[id], PREP_ICON);
        return el('figure', null, picture((ctx, s) => ctx.drawImage(icon, 0, 0, s, s), PREP_ICON), el('figcaption', null, DISHES[id].name));
      })),
      el('p', { class: 'prep-how' }, batches.length ? `Fill the wells with food you cooked this morning. Tap a food, or tap a well to choose.${batches.length > 6 ? ' Slide the list up for more.' : ''}` : 'Nothing to cook ahead today. Open when you are ready.'),
      el('div', { class: 'prep-batches scroll' }, rows.map((r) => r.node))),
    onTap(el('button', { class: 'open-sign', 'data-action': 'open' }, el('small', null, 'Closed'), el('b', null, 'OPEN THE STALL')), onOpen));
  root.append(board);
  return {
    batches,
    /** Batches not in any well yet. */
    missing: () => batches.filter((id) => !state.wells.some((w) => w.batchId === id)),
    update() { for (const { id, node } of rows) node.classList.toggle('set', state.wells.some((w) => w.batchId === id)); },
    remove() { board.remove(); },
  };
}

/** Batch menu for one well. onPick(batchId), onBin() for food that is still in it. */
export function openWellMenu(root, service, layout, index, { batches, onPick, onBin }) {
  const { state } = service, w = state.wells[index], c = layout.wells[index], prep = state.phase === 'prep';
  const close = () => { if (veil.isConnected) veil.remove(); };
  const choose = (fn) => () => { close(); fn(); };
  const full = w.state === 'ready';
  const width = 420, left = Math.min(1600 - width - 10, Math.max(10, c.left > 800 ? c.left - width - 12 : c.left + c.w + 12));
  const options = full && !prep ? [] : batches.map((id) => {
    const b = BATCHES[id], a = APPLIANCES[b.cookAt];
    const how = prep ? `${b.portions + service.config.kitchen.portionsBonus} portions, ready` : a ? `${b.portions + service.config.kitchen.portionsBonus} portions, uses the ${a.name}` : `${b.portions + service.config.kitchen.portionsBonus} portions, ${Math.round(b.cookTime * service.config.kitchen.cookMul)} s`;
    return onTap(el('button', { class: 'well-option', 'data-batch': id }, batchPicture(id, 80), el('span', null, el('b', null, b.name), el('small', null, how))), choose(() => onPick(id)));
  });
  if (full) options.push(onTap(el('button', { class: 'well-option bin' }, el('span', null, el('b', null, prep ? 'Empty it' : 'Bin it'), el('small', null, prep ? 'Leave this well empty' : `Throw away ${w.portions} portions of ${BATCHES[w.batchId].name}`))), choose(onBin)));
  const tall = Math.min(620, options.length * 104 + 76);
  const card = el('section', { class: 'well-menu', style: `left:${left}px;top:${Math.max(180, Math.min(888 - tall, c.top - 40))}px;width:${width}px;max-height:${tall}px` },
    el('h3', null, full && !prep ? BATCHES[w.batchId].name : prep ? 'Fill this well' : 'Cook for this well'),
    el('div', { class: 'scroll' }, options.length ? options : el('p', null, 'This menu needs no batch food.')));
  const veil = el('div', { class: 'k-veil' }, card);
  veil.addEventListener('pointerdown', (e) => { if (e.target === veil) close(); });
  root.append(veil);
  return close;
}

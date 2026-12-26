// The work slip beside the plate: what to do next for the selected ticket, with the control for it.
import { APPLIANCES, DISHES, INGREDIENTS } from '../../data/index.js';
import { drawSprite } from '../../art/registry.js';
import { canvasEl, el } from '../widgets.js';
import { hold, press } from './input.js';

const picture = (id, s) => {
  const { canvas, ctx } = canvasEl(s, s);
  drawSprite(ctx, INGREDIENTS[id].art, s / 2, s / 2, s * 0.92);
  return canvas;
};
const knob = (word, ...extra) => el('button', { class: 'knob', 'data-action': 'main' }, el('span', null, el('b', null, word), ...extra));
// Stage actions keep their ids; these are the words on the knob.
const KNOB = { tarik: 'PULL', lipat: 'FOLD', tebar: 'SPREAD', kacau: 'STIR', potong: 'CUT', tepuk: 'FLUFF', tumbuk: 'POUND', kisar: 'SHAVE' };
const rgb = (c) => `rgb(${c.join(',')})`;

/** Side of one ingredient picture on the slip. Few items: a list with names. Many: pictures only. */
export const needSize = (n) => (n <= 5 ? Math.min(46, 180 / n) : n > 6 ? 50 : 62);

/** act: { contextDown(), contextUp(), serve(), bin() } */
export function createBoard(root, layout, { hints, act }) {
  const { vessel: V, bell: B, slip: S } = layout;
  const hit = hold(el('button', { class: 'k-hit k-round', 'aria-label': 'Work on this dish', style: `left:${V.x - 150}px;top:${V.y - 150}px;width:300px;height:300px` }), act.contextDown, act.contextUp);
  const slip = el('section', { class: 'work-slip', style: `left:${S.x}px;top:544px`, 'aria-live': 'polite' });
  const bell = press(el('button', { class: 'k-hit k-round', 'data-action': 'serve', 'aria-label': 'Serve', style: `left:${B.x - 62}px;top:${B.y - 60}px;width:124px;height:124px` }), act.serve);
  const bin = press(el('button', { class: 'scrap', 'data-action': 'bin', style: `left:${S.x}px;top:782px` }, el('b', null, 'BIN'), el('span', null, 'start over')), act.bin);
  root.append(hit, slip, bell, bin);

  let key, live = () => {};

  function build(tk) {
    slip.replaceChildren();
    live = () => {};
    slip.hidden = !tk;
    if (!tk) return;
    const dish = DISHES[tk.dishId], stage = tk.stages[tk.stageIndex];
    const head = (title, sub) => slip.append(el('h3', null, title), sub ? el('p', null, sub) : '');

    if (tk.status === 'ready') {
      head('Done!', 'Ring the bell to serve.');
      return;
    }
    if (stage.type === 'add') {
      const pan = stage.target === 'pan';
      head(pan ? `Into the ${APPLIANCES[stage.appliance].name}` : dish.drink ? 'Into the glass' : 'Onto the plate');
      if (!hints) {
        const count = slip.appendChild(el('p', { class: 'work-count' }));
        live = () => { count.textContent = `${tk.added.length} / ${stage.items.length}`; };
        return;
      }
      const n = stage.items.length, list = n <= 5, s = needSize(n);
      const cells = stage.items.map((id) => ({ id, node: el('span', { class: 'need', title: INGREDIENTS[id].name },
        el('span', { class: 'need-pic', style: `width:${s}px;height:${s}px` }, picture(id, s)), list ? el('span', { class: 'need-name' }, INGREDIENTS[id].name) : '') }));
      slip.append(el('div', { class: `needs${list ? ' list' : ''}` }, cells.map((c) => c.node)));
      live = () => {
        const left = [...tk.need];
        // Later cells stay open first, so a double item ticks off one picture at a time.
        for (const c of [...cells].reverse()) {
          const k = left.indexOf(c.id);
          if (k >= 0) left.splice(k, 1);
          c.node.classList.toggle('done', k < 0);
        }
      };
    } else if (stage.type === 'cook') {
      const name = APPLIANCES[stage.appliance].name;
      if (tk.status === 'needs_bay') head(`Needs the ${name}`, `Tap a free ${name.toLowerCase()} to start cooking.`);
      else head(`In the ${name}`, 'Tap it at every cue, then again when the ring turns green. Take another ticket meanwhile.');
    } else if (stage.type === 'fill') {
      head(stage.label);
      const level = el('i', { style: `background:${rgb(dish.drink.liquid)}` });
      const band = (tol, cls) => el('em', { class: cls, style: `bottom:${(stage.target - tol) * 90}%;height:${tol * 180}%` });
      const button = hold(knob('POUR', el('small', null, 'hold')), act.contextDown, act.contextUp);
      slip.append(el('div', { class: 'pour' }, el('div', { class: 'gauge' }, level, band(stage.tol * 2, 'near'), band(stage.tol, 'exact')), button));
      live = () => {
        level.style.height = `${Math.min(1, tk.fill?.level ?? 0) * 90}%`;
        button.classList.toggle('held', !!tk.fill?.filling);
      };
    } else {
      const total = stage.count ?? stage.hits;
      const left = el('strong');
      const button = press(knob(stage.knob ?? KNOB[stage.action], left), act.contextDown);
      head(stage.label);
      if (stage.type === 'timing') {
        const mark = el('i');
        const zone = (w, cls) => el('em', { class: cls, style: `left:${(0.5 - w) * 100}%;width:${w * 200}%` });
        slip.append(el('div', { class: 'swing' }, zone(Math.min(0.5, stage.zone * 2), 'near'), zone(stage.zone, 'exact'), mark));
        live = () => {
          mark.style.transform = `translateX(${(tk.timing?.pos ?? 0) * 208}px)`;
          left.textContent = `×${total - (tk.timing?.hits ?? total)}`;
        };
      } else live = () => { left.textContent = `×${total - tk.taps}`; };
      slip.append(button);
    }
  }

  return {
    slip,
    update(tk) {
      const next = tk ? `${tk.id}/${tk.stageIndex}/${tk.status === 'needs_bay' || tk.status === 'ready' ? tk.status : ''}/${tk.burns}` : null;
      if (next !== key) { key = next; build(tk); }
      live();
      bin.hidden = !tk?.hasPlate;
      bell.classList.toggle('on', tk?.status === 'ready');
    },
  };
}

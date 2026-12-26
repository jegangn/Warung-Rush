// The order slips standing on the ledge of the hatch, one in front of each customer.
import { DISHES } from '../../data/index.js';
import { makeCanvas } from '../../art/paint.js';
import { typeScale } from './scene.js';
import { el, GLYPH } from '../widgets.js';
import { press } from './input.js';

const PAD = 16; // the paper's left and right margin together
const pen = makeCanvas(1, 1).getContext('2d');

/** Type size at which `text` fills the slip's width, never above `max`. */
function fit(text, w, max) {
  pen.font = "700 100px 'Barlow Condensed', sans-serif";
  return `${Math.min(max, ((w - PAD) * 98) / pen.measureText(text).width).toFixed(1)}px`;
}

/** `hearts` is { customer: 0..3 }. `spot(ticketId)` says where the customer stands: { x, w }. */
export function createTickets(root, { hearts = {}, onSelect, spot }) {
  const rail = root.appendChild(el('div', { class: 'k-rail' }));
  const nodes = new Map(); // ticket id -> { node, strip, lines, key }

  function print(tk) {
    const dish = DISHES[tk.dishId];
    const mods = dish.mods.filter((m) => tk.mods.includes(m.id)).map((m) => m.label);
    const love = tk.vip ? 0 : hearts[tk.customer] ?? 0;
    const strip = el('i');
    const top = el('span', { class: 'docket-top' }, el('b', null, `#${tk.no}`), ` ${tk.vip ? 'CRITIC' : tk.customer}`,
      love > 0 && el('i', { class: 'docket-love' }, ` ${GLYPH.heart.repeat(love)}`));
    const name = el('span', { class: 'docket-dish' }, dish.short);
    const asks = mods.map((m) => el('span', { class: 'docket-mod' }, m));
    // The button reaches up over the customer, so tapping the person works too.
    const node = press(el('button', { class: `docket${tk.vip ? ' vip' : ''}`, 'data-ticket': tk.id, 'aria-label': `Ticket ${tk.no}, ${tk.vip ? 'the critic' : tk.customer}${love ? ` (${love} of 3 hearts)` : ''}, ${dish.name}${mods.length ? `, ${mods.join(', ')}` : ''}` },
      el('span', { class: 'docket-paper' }, top, name, asks,
        el('span', { class: 'docket-strip' }, strip),
        el('span', { class: 'docket-stamp' }, 'READY'))), () => onSelect(tk.id));
    rail.append(node);
    return { node, strip, lines: [[top, 21], [name, 30], ...asks.map((a) => [a, 20])] };
  }

  return {
    /** The lettering has a new size. */
    resize() {
      for (const n of nodes.values()) n.key = n.w = null;
    },
    update({ tickets, selected }) {
      const seen = new Set();
      tickets.forEach((tk, i) => {
        seen.add(tk.id);
        let n = nodes.get(tk.id);
        if (!n) nodes.set(tk.id, n = print(tk));
        const share = Math.round((tk.patience / tk.patienceMax) * 100) / 100, { x, w } = spot(tk.id);
        const key = `${x}/${w}/${share}/${selected === tk.id}/${tk.status}`;
        if (n.key === key) return;
        n.key = key;
        const { node, strip } = n;
        node.style.left = `${x - w / 2}px`;
        if (n.w !== w) {
          n.w = w;
          node.style.width = `${w}px`;
          const k = Math.min(1.2, typeScale());
          for (const [line, max] of n.lines) line.style.fontSize = fit(line.textContent, w, max * k);
        }
        node.style.zIndex = selected === tk.id ? 20 : i + 1;
        node.style.setProperty('--worn', Math.max(0, 1 - share * 1.7).toFixed(2));
        strip.style.transform = `scaleX(${share})`;
        strip.className = share > 0.5 ? '' : share > 0.25 ? 'mid' : 'low';
        node.classList.toggle('selected', selected === tk.id);
        node.classList.toggle('ready', tk.status === 'ready');
        node.classList.toggle('cooking', tk.status === 'cooking');
        node.classList.toggle('late', share <= 0.2);
      });
      for (const [id, { node }] of nodes) {
        if (seen.has(id)) continue;
        nodes.delete(id);
        node.classList.add('gone');
        node.disabled = true;
        setTimeout(() => node.remove(), 320);
      }
    },
  };
}

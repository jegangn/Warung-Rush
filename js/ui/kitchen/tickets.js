// The paper dockets hanging from the rail.
import { DISHES } from '../../data/index.js';
import { el } from '../widgets.js';
import { press } from './input.js';

const LEFT = 14, SPAN = 1372;

export function createTickets(root, { onSelect }) {
  const rail = root.appendChild(el('div', { class: 'k-rail' }));
  const nodes = new Map(); // ticket id -> { node, strip, share }
  let width = 188;

  function print(tk) {
    const dish = DISHES[tk.dishId];
    const mods = dish.mods.filter((m) => tk.mods.includes(m.id)).map((m) => m.label);
    const strip = el('i');
    const node = press(el('button', { class: `docket${tk.vip ? ' vip' : ''}`, 'data-ticket': tk.id, 'aria-label': `Ticket ${tk.no}, ${dish.name}${mods.length ? `, ${mods.join(', ')}` : ''}` },
      el('span', { class: 'docket-paper' },
        el('span', { class: 'docket-top' }, el('b', null, `#${tk.no}`), el('span', null, tk.vip ? 'CRITIC' : `TABLE ${tk.table}`)),
        el('span', { class: 'docket-who' }, tk.customer),
        el('span', { class: 'docket-dish' }, dish.short),
        mods.map((m) => el('span', { class: 'docket-mod' }, m)),
        el('span', { class: 'docket-strip' }, strip),
        el('span', { class: 'docket-stamp' }, 'READY'))), () => onSelect(tk.id));
    rail.append(node);
    return { node, strip };
  }

  return {
    /** Docket width in stage pixels; must match --docket-w in kitchen.css. */
    resize(w) {
      width = w;
      for (const n of nodes.values()) n.key = null;
    },
    update({ tickets, selected }) {
      const pitch = Math.min(width + 8, tickets.length > 1 ? (SPAN - width) / (tickets.length - 1) : width);
      const seen = new Set();
      tickets.forEach((tk, i) => {
        seen.add(tk.id);
        let n = nodes.get(tk.id);
        if (!n) nodes.set(tk.id, n = print(tk));
        const share = Math.round((tk.patience / tk.patienceMax) * 100) / 100;
        const key = `${i}/${tickets.length}/${share}/${selected === tk.id}/${tk.status}`;
        if (n.key === key) return;
        n.key = key;
        const { node, strip } = n;
        node.style.left = `${LEFT + i * pitch}px`;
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

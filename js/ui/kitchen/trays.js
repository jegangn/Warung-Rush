// Touch areas and engraved name plates over the painted ingredient trays.
import { DISHES, INGREDIENTS } from '../../data/index.js';
import { el } from '../widgets.js';
import { press, TRAY_KEYS } from './input.js';

export function createTrays(root, layout, { onTray }) {
  let dishId = null, ids = [];
  const cells = layout.trays.map((t, i) => {
    const name = el('span', { class: 'plate-name' });
    const node = press(el('button', { class: 'k-hit k-tray', disabled: true, 'aria-label': 'Empty tray', style: `left:${t.x - 74}px;top:${t.y - 62}px;width:148px;height:124px` },
      el('kbd', null, TRAY_KEYS[i]), name), () => ids[i] && onTray(ids[i], i));
    root.append(node);
    return { node, name, text: '' };
  });

  return {
    idAt: (i) => ids[i],
    indexOf: (id) => ids.indexOf(id),
    update(ticket, portionsOf) {
      if ((ticket?.dishId ?? null) !== dishId) {
        dishId = ticket?.dishId ?? null;
        ids = ticket ? DISHES[dishId].trays : [];
      }
      cells.forEach((c, i) => {
        const ing = INGREDIENTS[ids[i]];
        const left = ing?.source === 'batch' ? portionsOf(ing.id) : null;
        const text = !ing ? '' : left === null ? ing.name : `${ing.name} · ${left}`;
        if (c.text === text) return;
        c.text = text;
        // Small screens hide the count: the well shows it too
        c.name.replaceChildren(ing?.name ?? '', ...(left === null ? [] : [el('i', null, ` · ${left}`)]));
        c.node.disabled = !ing;
        c.node.setAttribute('aria-label', text || 'Empty tray');
        c.node.dataset.tray = ing?.id ?? '';
        c.name.classList.toggle('out', left === 0);
        c.name.classList.toggle('long', text.length > 16);
      });
    },
  };
}

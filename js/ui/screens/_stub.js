// Placeholder screen for navigation tests. Unused once Tasks 9 and 10 have replaced every stub.
import { el, onTap } from '../widgets.js';

const NAMES = ['title', 'map', 'briefing', 'kitchen', 'receipt', 'shop', 'recipes', 'settings'];

export const stub = (name) => (root, params, app) => {
  root.append(el('div', { class: 'card stub' },
    el('h1', null, name),
    el('nav', null, NAMES.filter((n) => n !== name).map((n) =>
      onTap(el('button', { class: 'btn' }, n), () => app.go(n)))),
  ));
};

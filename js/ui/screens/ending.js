import { el, onTap, canvasEl } from '../widgets.js';
import { DAYS } from '../../data/index.js';
import { medalPoints } from '../../core/progress.js';
import { drawSprite, paint } from '../../art/registry.js';
import { begin, nav, paintSoon, surface, tape } from '../meta/kit.js';

const LETTER = [
  'On your first day I sat in my chair and waited for you to call me. I could hear the pans. You never called.',
  'Last night I ate at your table by the sea, and I did not get up once to check the wok.',
  'So the stall is yours. The recipe book too. You may cross out “Hands off” now.',
  'Makcik Ros will ask for more sambal. Uncle Lim will say he is not hungry. Feed him anyway.',
  'Keep my chair where it is. I am coming for breakfast.',
];

// [who, mood, centre x, centre y, size], back to front.
const REGULARS = [
  ['Priya', 'delighted', 92, 190, 230],
  ['Gurdeep', 'delighted', 620, 184, 236],
  ['Uncle Lim', 'happy', 222, 200, 236],
  ['Makcik Ros', 'delighted', 490, 204, 236],
  ['Tok Wan', 'delighted', 356, 188, 272],
];

function groupPhoto() {
  const { canvas, ctx } = canvasEl(712, 318);
  paintSoon(canvas, () => paint(ctx, 'hatch_seaside', 356, 180, 712, { w: 712, h: 360 }));
  for (const [who, mood, x, y, s] of REGULARS) paintSoon(canvas, () => drawSprite(ctx, 'person', x, y, s, { who, mood }));
  return canvas;
}

export function mount(root, params, app) {
  begin(root, app);
  const { seen } = app.save;
  if (!seen.intro.includes('ending')) app.commit({ ...app.save, seen: { ...seen, intro: [...seen.intro, 'ending'] } });
  const { save } = app;
  const { served, happy, perfect, rushes } = save.totals;
  const row = (label, value) => el('p', { class: 'row' }, el('span', null, label), el('span', null, value.toLocaleString('en')));

  root.append(
    surface('counter_wood'),
    el('article', { class: 'paper letter' }, tape(),
      el('h1', null, 'To my grandchild,'),
      LETTER.map((p) => el('p', null, p)),
      el('p', { class: 'signed' }, 'Tok Wan')),
    el('figure', { class: 'regulars' }, groupPhoto(),
      el('figcaption', null, 'Priya, Uncle Lim, Tok Wan, Makcik Ros and Gurdeep')),
    el('section', { class: 'paper career' },
      el('h2', null, 'Your time at the stall'),
      ...(served ? [row('Customers served', served), row('Happy customers', happy), row('Perfect plates', perfect), row('Rush hours worked', rushes)] : []),
      row('Medal points', `${medalPoints(save)} of ${DAYS.length * 3}`)),
    el('section', { class: 'paper sticky credits' },
      el('p', null, 'Design and code: made for you with love'),
      el('p', null, 'Kitchen sounds: public-domain recordings from Wikimedia Commons')),
    onTap(el('button', { class: 'enamel-btn ending-go' }, 'KEEP COOKING'), () => nav(app, 'map')),
  );
}

import { el, onTap, rm, canvasEl } from '../widgets.js';
import * as data from '../../data/index.js';
import { dailyDay, dateKey, rollDaily } from '../../core/daily.js';
import { dayUnlocked, medalPoints, noteDue, venueUnlocked } from '../../core/progress.js';
import { dishIcon } from '../../art/compose.js';
import { paint } from '../../art/registry.js';
import { noiseTex, rng, texture } from '../../art/paint.js';
import { artPic, begin, medal, nav, paintSoon, tag, tape, woodFrame } from '../meta/kit.js';
import { peninsulaSvg } from '../meta/peninsula.js';

const { DAYS, DISHES, VENUES } = data;
const MAP = { x: 268, y: 66, w: 640, h: 757 };
// Where each photo card is pinned (left, top), its tilt, and the two dishes in the photo.
const CARDS = {
  5: [28, 44, -2, ['asam_laksa', 'ikan_bakar']],
  3: [40, 250, 1.4, ['char_kuey_teow', 'cham']],
  4: [26, 456, -1.2, ['teh_tarik', 'roti_canai']],
  1: [42, 662, 1.8, ['nasi_lemak', 'mee_goreng']],
  2: [782, 40, 2, ['satay', 'apam_balik']],
};
const TWIST = { rain: 'RAIN', kenduri: 'BIG PARTY', critic: 'CRITIC', inspector: 'INSPECTOR', gas: 'LOW GAS', festival: 'FESTIVAL' };

function cork() {
  const { canvas, ctx } = canvasEl(1600, 900);
  canvas.className = 'surface';
  const rnd = rng(7);
  ctx.fillStyle = '#bd8c56';
  ctx.fillRect(0, 0, 1600, 900);
  texture(ctx, 0, 0, 1600, 900, noiseTex(512, 71, 60, 60, 1.2), 0.3, 'soft-light');
  for (let i = 0; i < 7000; i++) {
    ctx.fillStyle = ['rgba(92,54,24,.42)', 'rgba(238,200,148,.4)', 'rgba(140,92,48,.5)', 'rgba(64,36,16,.35)'][(rnd() * 4) | 0];
    ctx.beginPath();
    ctx.ellipse(rnd() * 1600, rnd() * 900, 1 + rnd() * 5, 1 + rnd() * 2.6, rnd() * 3.2, 0, 7);
    ctx.fill();
  }
  woodFrame(ctx, 1600, 900, 18);
  return canvas;
}

function photo(venue, dishes) {
  const { canvas, ctx } = canvasEl(188, 92);
  paintSoon(canvas, () => {
    paint(ctx, venue.counter, 94, 46, 240, { w: 188, h: 92 });
    ctx.drawImage(dishIcon(DISHES[dishes[0]], 220), 2, -8, 112, 112);
    ctx.drawImage(dishIcon(DISHES[dishes[1]], 220), 88, 0, 100, 100);
    const light = ctx.createLinearGradient(0, 0, 188, 92);
    const night = venue.ambience === 'night' || venue.ambience === 'mamak';
    light.addColorStop(0, night ? 'rgba(255,190,90,.28)' : 'rgba(255,246,214,.25)');
    light.addColorStop(1, night ? 'rgba(12,16,50,.6)' : 'rgba(40,24,10,.25)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 188, 92);
  });
  return canvas;
}

/** Today's special, chalked on a small slate that hangs over the open sea. */
function slate(app, day) {
  const { medal: won, streak } = app.save.daily;
  const venue = VENUES.find((v) => v.id === day.venue);
  return onTap(el('button', { class: 'daily-slate' },
    el('i', { class: 'pin' }),
    el('span', { class: 'slate-board' },
      el('b', null, 'DAILY SPECIAL'),
      el('span', { class: 'slate-venue' }, venue.name),
      el('span', { class: 'slate-twist' }, TWIST[day.twist] ?? 'No surprises'),
      won ? medal(won) : el('span', null, 'Not cooked yet'),
      streak >= 2 && el('span', { class: 'slate-run' }, `${streak} days in a row`))), // The date can change while the map is open: then the slate is wiped and chalked again.
    () => (rollDaily(app.save, dateKey(new Date()), data) === app.save ? nav(app, 'briefing', { daily: 1 }) : app.go('map')));
}

/** Tok Wan's note for a venue, over the map until it is answered. */
function showNote(root, app, venue) {
  const veil = el('div', { class: 'note-veil' }, el('article', { class: 'paper letter venue-note', role: 'dialog', 'aria-label': `A note from Tok Wan about ${venue.name}` }, tape(),
    el('figure', { class: 'polaroid' }, artPic('person', 230, { who: 'Tok Wan', mood: 'happy' }, 1)),
    el('div', null, el('p', null, venue.note), el('p', { class: 'signed' }, 'Tok Wan')),
    onTap(el('button', { class: 'enamel-btn' }, 'OPEN UP'), () => {
      const { seen } = app.save;
      app.keep({ ...app.save, seen: { ...seen, intro: [...seen.intro, `venue${venue.id}`] } });
      app.audio.play('page');
      veil.remove();
    })));
  root.append(veil);
}

export function mount(root, params, app) {
  begin(root, app);
  const rolled = rollDaily(app.save, dateKey(new Date()), data);
  if (rolled !== app.save) app.keep(rolled);
  const { save } = app;
  const special = dailyDay(save, data);
  const points = medalPoints(save);
  const daysOf = (v) => DAYS.filter((d) => d.venue === v.id);
  const tally = (v) => daysOf(v).reduce((sum, d) => sum + (save.medals[d.id]?.medal ?? 0), 0);
  const missing = (v) => `needs ${v.unlockPoints - points} more points`;
  const asked = VENUES.find((v) => v.id === +params.venue);
  // Open on the venue being played: the latest one unlocked.
  let chosen = asked ?? VENUES.findLast((v) => venueUnlocked(save, v));

  const list = el('section', { class: 'paper day-list', 'aria-live': 'polite' });
  const cards = {}, pins = {};

  function dayRow(day) {
    const open = dayUnlocked(save, day);
    const best = save.medals[day.id];
    return onTap(el('button', { class: `day ${open ? '' : 'locked'}`, disabled: !open, 'aria-label': `Day ${day.n}, ${day.title}${open ? '' : ', locked'}` },
      el('b', { class: 'day-n' }, day.n),
      el('span', { class: 'day-title' }, day.title),
      day.twist && el('span', { class: 'day-twist' }, TWIST[day.twist]),
      open ? medal(best?.medal ?? 0) : el('i', { class: 'padlock' }),
      best?.santai && best.medal > 0 && el('span', { class: 'day-santai' }, 'relaxed'),
    ), () => nav(app, 'briefing', { dayId: day.id }));
  }

  function choose(venue) {
    chosen = venue;
    for (const v of VENUES) {
      cards[v.id].classList.toggle('chosen', v === venue);
      cards[v.id].setAttribute('aria-pressed', v === venue);
      pins[v.id].classList.toggle('chosen', v === venue);
    }
    const open = venueUnlocked(save, venue);
    const late = save.medals[`v${venue.id}d8`]?.medal > 0;
    const score = save.endless[venue.id];
    list.replaceChildren(
      el('header', null,
        el('div', null, el('h2', null, venue.name), el('p', null, venue.place)),
        el('b', { class: 'list-tally' }, open ? `${tally(venue)}/24` : missing(venue))),
      el('div', { class: 'days' }, daysOf(venue).map(dayRow)),
      late
        ? onTap(el('button', { class: 'endless' },
          el('b', null, 'OPEN LATE'),
          el('span', null, score == null ? 'No closing time' : `Best: ${score} orders`)),
        () => nav(app, 'kitchen', { endless: venue.id }))
        : el('p', { class: 'endless shut' }, open ? 'A medal on day 8 opens the late shift.' : venue.blurb),
    );
    if (noteDue(app.save, venue)) showNote(root, app, venue);
  }

  const strings = [];
  for (const v of VENUES) {
    const [x, y, tilt, dishes] = CARDS[v.id];
    const open = venueUnlocked(save, v);
    const px = MAP.x + v.mapPos[0] * MAP.w, py = MAP.y + v.mapPos[1] * MAP.h;
    // The card's pin sits on the side nearest the map, so the thread does not run over the text.
    const nail = x < MAP.x ? 184 : 28;
    strings.push(`M${x + nail} ${y + 12}Q${(x + nail + px) / 2} ${(y + py) / 2 + 26} ${px} ${py - 14}`);
    cards[v.id] = onTap(el('button', { class: `photo ${open ? '' : 'locked'}`, style: `left:${x}px;top:${y}px;rotate:${tilt}deg` },
      photo(v, dishes),
      el('b', null, v.name),
      el('span', null, open ? `${v.place.split(', ').pop()}` : missing(v), open && el('strong', null, `${tally(v)}/24`)),
      el('i', { class: 'pin', style: `left:${nail - 13}px` }),
    ), () => { if (chosen !== v) choose(v); });
    pins[v.id] = onTap(el('button', { class: `map-pin ${open ? '' : 'locked'}`, style: `left:${px}px;top:${py}px`, 'aria-label': v.name }, el('i', { class: 'pin' })), () => choose(v));
  }

  const sheet = el('div', { class: 'road-map', style: `left:${MAP.x}px;top:${MAP.y}px;width:${MAP.w}px;height:${MAP.h}px` });
  sheet.innerHTML = peninsulaSvg();
  const thread = el('div', { class: 'thread' });
  thread.innerHTML = `<svg width="1600" height="900" aria-hidden="true"><path class="thread-shadow" d="${strings.join('')}"/><path d="${strings.join('')}"/></svg>`;

  root.append(
    cork(),
    el('div', { class: 'map-sheet' }, sheet),
    ...Object.values(cards), thread, ...Object.values(pins),
    ...(special ? [slate(app, special)] : []),
    el('div', { class: 'paper sticky map-purse' },
      el('span', null, 'Medals'), el('b', null, `${points} points`),
      el('span', null, 'Cash'), el('b', null, rm(save.rm))),
    list,
    el('nav', { class: 'map-tags' },
      tag('EXIT', () => nav(app, 'title'), 'back'),
      tag('RECIPE BOOK', () => nav(app, 'recipes', { from: 'map' })),
      tag('SHOP', () => nav(app, 'shop', { from: 'map' })),
      tag('REGULARS', () => nav(app, 'regulars', { from: 'map' })),
      tag('TROPHIES', () => nav(app, 'trophies', { from: 'map' }))),
  );
  choose(chosen);
}

import { el, onTap, rm } from '../widgets.js';
import * as data from '../../data/index.js';
import { dailyDay } from '../../core/daily.js';
import { sen } from '../../core/grading.js';
import { STAR_PAY, stars } from '../../core/loyalty.js';
import { dishAvailable } from '../../core/progress.js';
import { appliancesOf } from '../../core/recipe.js';
import { CATEGORY, artPic, begin, dayDate, dishPic, nav, surface, tag, tape } from '../meta/kit.js';

const TWIST = {
  rain: ['Rain', 'Hot drinks and soup sell three times as fast.', 'Put a hot drink on the menu.'], // the last part is advice for choosing a menu
  kenduri: ['Big party', 'Twice today, three orders land at the same moment. Keep the wells full.'],
  critic: ['Food critic', 'One gold-edged docket at midday pays triple. Anything less than Perfect counts as Failed.'],
  inspector: ['Inspection', 'RM 10 fine each time the bin stays full or the clean plates run out.'],
  gas: ['Low gas', 'The cylinder drains twice as fast. Swap it before the flames die.'],
  festival: ['Festival', 'Orders come faster all day. Easy dishes keep the line moving.'],
};

// What the crowd will ask for, strongest first. Rain splits the drinks, because only hot ones gain.
function forecast(venue, twist, dishes) {
  const rows = new Map();
  for (const d of dishes) {
    const wet = twist === 'rain' && (d.hot || d.category === 'soup');
    const label = twist === 'rain' && d.category === 'drink' ? (d.hot ? 'Hot drinks' : 'Iced drinks') : CATEGORY[d.category];
    rows.set(label, (venue.crowd[d.category] ?? 1) * (wet ? 3 : 1));
  }
  return [...rows].sort((a, b) => b[1] - a[1]);
}

/** The remembered menu if it still fits today's rules, otherwise just the required dishes. */
function startingMenu(day, remembered = [], availableIds) {
  const extra = remembered.filter((id) => availableIds.includes(id) && !day.required.includes(id));
  return [...day.required, ...new Set(extra)].slice(0, Math.max(day.slots, day.required.length));
}

export function mount(root, params, app) {
  const { save } = app, { daily } = params;
  const day = daily ? dailyDay(save, data) : data.DAYS.find((d) => d.id === params.dayId) ?? data.DAYS[0];
  if (!day) return void app.go('map');
  begin(root, app);
  const venue = data.VENUES.find((v) => v.id === day.venue);
  const pool = Object.values(data.DISHES).filter((d) => dishAvailable(save, d, venue, data));
  const total = Math.min(day.slots, pool.length);
  let menu = startingMenu(day, save.lastMenu[day.id], pool.map((d) => d.id));

  const isDrink = (id) => data.DISHES[id].category === 'drink';
  const slots = el('div', { class: `slots n${total}` });
  const note = el('p', { class: 'menu-note', role: 'status' });
  const start = onTap(el('button', { class: 'enamel-btn' }, 'START COOKING'), () => {
    if (daily) return nav(app, 'kitchen', { daily: 1 });
    app.commit({ ...save, lastMenu: { ...save.lastMenu, [day.id]: menu } });
    nav(app, 'kitchen', { dayId: day.id, menu });
  });
  const cards = new Map();

  function toggle(id) {
    if (menu.includes(id)) menu = menu.filter((x) => x !== id);
    else if (menu.length >= total) return say(`The menu board is full. Take a dish off first.`, true);
    else menu = [...menu, id];
    render();
  }

  function say(text, warn) {
    note.textContent = text;
    note.classList.toggle('warn', !!warn);
    if (warn) note.animate([{ translate: '0' }, { translate: '-8px' }, { translate: '8px' }, { translate: '0' }], 220);
  }

  function render() {
    const left = total - menu.length;
    slots.replaceChildren(...Array.from({ length: total }, (_, i) => {
      const id = menu[i];
      if (!id) return el('div', { class: 'slot empty' }, el('span', null, i + 1));
      const dish = data.DISHES[id];
      if (day.required.includes(id)) return el('div', { class: 'slot fixed' }, dishPic(dish, 104), el('b', { class: 'wajib' }, 'FIXED'), el('span', { class: 'sr' }, dish.name));
      return onTap(el('button', { class: 'slot', 'aria-label': `Take ${dish.name} off the menu` }, dishPic(dish, 104), el('i', { class: 'cross' })), () => toggle(id));
    }));
    for (const [id, card] of cards) {
      card.classList.toggle('picked', menu.includes(id));
      card.setAttribute('aria-pressed', menu.includes(id));
    }
    const dry = !menu.some(isDrink);
    start.disabled = left > 0 || dry;
    if (left > 0) say(`Choose ${left} more ${left === 1 ? 'dish' : 'dishes'}${dry ? ', with at least one drink' : ''}.`);
    else if (dry) say('Nobody eats without a drink. Swap one dish for a drink.', true);
    else say('Menu is set.');
  }

  for (const dish of pool.filter((d) => !day.required.includes(d.id))) {
    cards.set(dish.id, onTap(el('button', { class: 'dish-card' },
      dishPic(dish, 118),
      el('span', { class: 'dish-text' },
        el('b', null, dish.name),
        el('span', { class: 'dish-row' }, el('em', null, rm(sen(dish.price * (1 + STAR_PAY * stars(save.mastery[dish.id] ?? 0))))), chillies(dish.difficulty)),
        el('span', { class: 'dish-row labels' }, el('i', null, CATEGORY[dish.category]),
          [...appliancesOf(dish, data.BATCHES)].map((a) => el('i', { class: 'tool' }, data.APPLIANCES[a].name)))),
      el('i', { class: 'tick' }),
    ), () => toggle(dish.id)));
  }

  const crowd = forecast(venue, day.twist, daily ? day.required.map((id) => data.DISHES[id]) : pool);
  const busiest = crowd[0][1];
  root.append(
    surface(venue.counter),
    el('div', { class: 'clipboard' }, el('i', { class: 'clip' }, el('i'))),
    el('section', { class: 'paper brief-left' },
      el('p', { class: 'form-head' }, el('span', null, daily ? day.title : venue.name), el('span', null, daily ? dayDate(day.date) : `Day ${day.n} / 8`)),
      el('h1', null, daily ? venue.name : day.title),
      el('p', { class: 'blurb' }, day.blurb),
      day.twist && el('div', { class: 'twist-slip' }, tape(), el('b', null, TWIST[day.twist][0]), el('p', null, TWIST[day.twist][1], !daily && TWIST[day.twist][2] && ` ${TWIST[day.twist][2]}`)),
      el('h3', null, 'Who is coming'),
      el('ul', { class: 'forecast' }, crowd.map(([label, w]) =>
        el('li', null, el('span', null, label), el('i', { style: `width:${Math.round((w / busiest) * 270)}px` })))),
      save.settings.santai && el('p', { class: 'santai-note' }, el('b', null, 'RELAXED'), 'Nobody loses patience.'),
      ),
    daily ? fixedMenu(day, start) : el('section', { class: 'paper brief-right' },
      el('div', { class: 'menu-head' }, el('h2', null, "Today's menu"), el('span', null, `${total} dishes, at least one drink`)),
      slots,
      el('div', { class: 'dish-grid scroll' }, [...cards.values()]),
      el('footer', null, note, start)),
    tag('MAP', () => nav(app, 'map', { venue: venue.id }), 'back brief-back'),
  );
  if (!daily) render();
}

/** The right-hand sheet of the Daily Special: Tok Wan's menu, with nothing to choose. */
const fixedMenu = (day, start) => el('section', { class: 'paper brief-right' },
  el('div', { class: 'menu-head' }, el('h2', null, "Today's menu"), el('span', null, `${day.required.length} dishes`)),
  el('ul', { class: 'set-menu' }, day.required.map((id) => el('li', null, dishPic(data.DISHES[id], 150), el('b', null, data.DISHES[id].name)))),
  el('div', { class: 'set-note' },
    el('figure', { class: 'polaroid' }, artPic('person', 110, { who: 'Tok Wan', mood: 'happy' }, 1)),
    el('div', null, el('p', null, "Tok Wan chose today's menu."), el('p', null, 'A medal pays RM 25, 50 or 75 extra, once a day.'))),
  el('footer', null, el('p', { class: 'menu-note' }, 'Menu is set.'), start));

const chillies = (n) => el('span', { class: 'chillies', role: 'img', 'aria-label': `difficulty ${n} of 5` },
  Array.from({ length: 5 }, (_, i) => el('i', { class: i < n ? 'on' : '' })));

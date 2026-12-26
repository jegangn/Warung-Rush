import { el, GLYPH, onTap, rm } from '../widgets.js';
import * as data from '../../data/index.js';
import { dailyBonus, dailyDay } from '../../core/daily.js';
import { gains, hearts, stars } from '../../core/loyalty.js';
import { dayUnlocked, noteDue } from '../../core/progress.js';
import { artPic, begin, medal, nav, surface } from '../meta/kit.js';

const { DAYS, DISHES, TROPHIES, VENUES } = data;
const PRINT_MS = 1200;

const today = () => {
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

/** The kitchen has already saved the result; `before` is the save as it was, to tell whether this is a new best. */
export function mount(root, params, app) {
  const { result, mode = 'normal', before = app.save } = params;
  if (!result || mode === 'practice') return void app.go('map');

  const endless = mode === 'endless', daily = params.dayId === 'daily';
  const key = endless ? +(params.endless ?? params.venueId ?? params.dayId) : params.dayId;
  const day = endless ? null : daily ? dailyDay(before, data) : DAYS.find((d) => d.id === key);
  if (daily && !day) return void app.go('map');
  begin(root, app);
  const venue = VENUES.find((v) => v.id === (endless ? key : day.venue));
  // Results from before the moods and rushes existed lack these fields.
  const stats = { happy: 0, sad: 0, angry: 0, rushes: 0, rushesClean: 0, rushBonus: 0, ...result.stats };

  const { save } = app;
  const score = stats.served - stats.gagal;
  // The special keeps 0 until it has a medal: then there is no earlier try to beat.
  const old = endless ? before.endless[key] : daily ? before.daily.medal > 0 && before.daily : before.medals[key];
  const best = endless ? old != null && score > old
    : !!old && (result.medal > old.medal || (result.medal === old.medal && result.rating > old.rating));

  const row = (label, value, cls = '') => el('p', { class: `row ${cls}` }, el('span', null, label), el('span', null, value));
  const rule = () => el('p', { class: 'rule' });
  const rose = gains(before, save);
  const envelope = daily ? dailyBonus(before, save) : 0;
  const news = [
    ...rose.regulars.map((name) => {
      const h = hearts(save.regulars[name]);
      return [`${h === 1 ? 'New regular' : 'Good friend'} ${GLYPH.heart.repeat(h)}`, name];
    }),
    ...rose.dishes.map((id) => [`Mastered ${GLYPH.star.repeat(stars(save.mastery[id]))}`, DISHES[id]?.name ?? id]),
  ];
  const lines = [
    el('h1', null, venue.name),
    el('p', { class: 'mid' }, venue.place),
    row(today(), mode === 'santai' ? 'RELAXED' : ''),
    el('p', { class: 'mid day-name' }, endless ? 'OPEN LATE' : daily ? 'DAILY SPECIAL' : `DAY ${day.n}: ${day.title}`),
    rule(),
    row('Perfect', stats.sempurna), row('Good', stats.sedap), row('Okay', stats.bolehlah), row('Failed', stats.gagal), row('Too late', stats.expired),
    rule(),
    row('Happy customers', stats.happy), row('Unhappy customers', stats.sad + stats.angry),
    stats.rushes > 0 && row('Rush hours cleared', `${stats.rushesClean} of ${stats.rushes}`),
    rule(),
    row('Sales', rm(result.earnings)), row('Tips', rm(result.tips)),
    stats.rushBonus > 0 && row('Rush bonus (in tips)', rm(stats.rushBonus), 'sub'),
    row('Fines', `${result.fines ? '-' : ''}${rm(result.fines)}`),
    row('TOTAL', rm(result.total), 'total'),
    rule(),
    envelope > 0 && row("Tok Wan's envelope", rm(envelope), 'envelope'),
    daily && row('Days in a row', save.daily.streak, 'gain'),
    row('Best streak', stats.bestStreak),
    news.slice(0, 3).map(([label, name]) => row(label, name, 'gain')),
    news.length > 3 && row(`+${news.length - 3} more`, '', 'gain'),
    endless ? row('Orders served', score) : row('Rating', `${Math.floor(result.rating * 100 + 1e-6)}%`),
    endless && row('Best night', save.endless[key]),
  ].flat().filter(Boolean);
  lines.forEach((l, i) => l.style.setProperty('--at', `${Math.round((i / lines.length) * PRINT_MS)}ms`));

  const verdict = endless ? el('div', { class: 'ink-stamp' }, `${score} ORDERS`)
    : result.medal ? el('div', { class: 'medal-stamp' }, medal(result.medal, 'huge'))
    : el('div', { class: 'ink-stamp' }, 'NO MEDAL');
  const slip = el('div', { class: `slip${news.length || daily ? ' long' : ''}` }, lines, el('p', { class: 'mid thanks' }, 'THANK YOU, COME AGAIN'), el('p', { class: 'mid saved' }, 'GAME SAVED'), el('p', { class: 'barcode' }));

  const fresh = TROPHIES.filter((t) => t.id in save.trophies && !(t.id in (before.trophies ?? {})));
  const prizes = fresh.length > 0 && el('section', { class: 'prizes', role: 'status' },
    el('h2', null, 'NEW TROPHY'),
    fresh.slice(0, 3).map((t) => el('p', null, artPic('badge', 170, { emblem: t.emblem, tier: t.tier, earned: true }, 1), el('b', null, t.name))),
    fresh.length > 3 && el('p', { class: 'more' }, `+${fresh.length - 3} more`));

  // Printing, then the stamp. A tap anywhere jumps to the end.
  let stamped = false;
  const stamp = () => {
    if (stamped) return;
    stamped = true;
    root.classList.add('printed');
    app.audio.play(result.medal || endless ? 'medal' : 'expire');
  };
  app.audio.play('docket');
  const timer = setTimeout(stamp, PRINT_MS + 250);
  root.addEventListener('pointerdown', stamp, { once: true });

  const next = !endless && !daily && DAYS[DAYS.indexOf(day) + 1];
  // A new place opens on the map first while Tok Wan's note is still unread.
  const toNote = next && noteDue(save, VENUES.find((v) => v.id === next.venue));
  const letter = save.ended && !save.seen.intro.includes('ending');
  const torn = (label, note, name, to, cls = '') =>
    onTap(el('button', { class: `torn ${cls}` }, el('b', null, label), note && el('span', null, note)), () => nav(app, name, to));

  root.append(
    surface(save.cosmetics.counter === 'venue' ? venue.counter : save.cosmetics.counter),
    prizes || el('div', { class: 'receipt-props' }, artPic('prop_bell', 230), artPic('prop_plates', 260, { amount: 0.6 })),
    el('div', { class: 'spike' }),
    slip,
    el('div', { class: 'verdict' }, verdict, best && el('b', { class: 'new-best' }, 'NEW BEST')),
    el('nav', { class: 'torn-tabs' },
      letter && torn('A LETTER FOR YOU', 'from Tok Wan', 'ending', {}, 'first'),
      next && dayUnlocked(save, next) && torn(next.venue === day.venue ? 'NEXT DAY' : 'NEW PLACE', next.title, toNote ? 'map' : 'briefing', toNote ? { venue: next.venue } : { dayId: next.id }, letter ? '' : 'first'),
      endless ? torn('TRY AGAIN', 'another late night', 'kitchen', { endless: key }) : torn('TRY AGAIN', day.title, 'briefing', daily ? { daily: 1 } : { dayId: key }),
      torn('SHOP', `${rm(save.rm)} in the tin`, 'shop', { from: 'map' }),
      torn('MAP', 'back to the road map', 'map', { venue: venue.id })),
  );
  return () => clearTimeout(timer);
}

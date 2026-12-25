import { el, onTap, rm } from '../widgets.js';
import { DAYS, VENUES } from '../../data/index.js';
import { applyDayResult, dayUnlocked } from '../../core/progress.js';
import { artPic, begin, medal, nav, surface } from '../meta/kit.js';

const PRINT_MS = 1200;
// A result is paid once, even if the screen is mounted again with it.
const paid = new WeakSet();

const today = () => {
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

export function mount(root, params, app) {
  const { result, mode = 'normal' } = params;
  if (!result || mode === 'practice') return void app.go('map');
  begin(root, app);

  const endless = mode === 'endless';
  const key = endless ? +(params.endless ?? params.venueId ?? params.dayId) : params.dayId;
  const day = endless ? null : DAYS.find((d) => d.id === key);
  const venue = VENUES.find((v) => v.id === (endless ? key : day.venue));
  const { stats } = result;

  const before = app.save;
  if (!paid.has(result)) {
    paid.add(result);
    app.commit(applyDayResult(before, key, result, mode));
  }
  const { save } = app;
  const score = stats.served - stats.gagal;
  const old = endless ? before.endless[key] : before.medals[key];
  const best = endless ? old != null && score > old
    : !!old && (result.medal > old.medal || (result.medal === old.medal && result.rating > old.rating));

  const row = (label, value, cls = '') => el('p', { class: `row ${cls}` }, el('span', null, label), el('span', null, value));
  const rule = () => el('p', { class: 'rule' });
  const lines = [
    el('h1', null, venue.name),
    el('p', { class: 'mid' }, venue.place),
    row(today(), mode === 'santai' ? 'SANTAI' : ''),
    el('p', { class: 'mid day-name' }, endless ? 'BUKA SAMPAI LEWAT' : `HARI ${day.n}: ${day.title}`),
    rule(),
    row('Sempurna', stats.sempurna), row('Sedap', stats.sedap), row('Boleh Lah', stats.bolehlah), row('Gagal', stats.gagal), row('Tak sempat', stats.expired),
    rule(),
    row('Jualan', rm(result.earnings)), row('Tip', rm(result.tips)), row('Denda', `${result.fines ? '-' : ''}${rm(result.fines)}`),
    row('JUMLAH', rm(result.total), 'total'),
    rule(),
    row('Best streak', stats.bestStreak),
    endless ? row('Orders served', score) : row('Rating', `${Math.floor(result.rating * 100 + 1e-6)}%`),
    endless && row('Best night', save.endless[key]),
  ].filter(Boolean);
  lines.forEach((l, i) => l.style.setProperty('--at', `${Math.round((i / lines.length) * PRINT_MS)}ms`));

  const verdict = endless ? el('div', { class: 'ink-stamp' }, `${score} ORDER`)
    : result.medal ? el('div', { class: 'medal-stamp' }, medal(result.medal, 'huge'))
    : el('div', { class: 'ink-stamp' }, 'TIADA PINGAT');
  const slip = el('div', { class: 'slip' }, lines, el('p', { class: 'mid thanks' }, 'TERIMA KASIH, DATANG LAGI'), el('p', { class: 'barcode' }));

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

  const next = !endless && DAYS[DAYS.indexOf(day) + 1];
  const torn = (label, note, name, to, cls = '') =>
    onTap(el('button', { class: `torn ${cls}` }, el('b', null, label), note && el('span', null, note)), () => nav(app, name, to));

  root.append(
    surface(save.cosmetics.counter === 'venue' ? venue.counter : save.cosmetics.counter),
    el('div', { class: 'receipt-props' }, artPic('prop_bell', 230), artPic('prop_plates', 260, { amount: 0.6 })),
    el('div', { class: 'spike' }),
    slip,
    el('div', { class: 'verdict' }, verdict, best && el('b', { class: 'new-best' }, 'NEW BEST')),
    el('nav', { class: 'torn-tabs' },
      next && dayUnlocked(save, next) && torn(next.venue === day.venue ? 'HARI SETERUSNYA' : 'TEMPAT BARU', next.title, 'briefing', { dayId: next.id }, 'first'),
      endless ? torn('CUBA LAGI', 'another late night', 'kitchen', { endless: key }) : torn('CUBA LAGI', day.title, 'briefing', { dayId: key }),
      torn('KEDAI', `${rm(save.rm)} in the tin`, 'shop', { from: 'map' }),
      torn('PETA', 'back to the road map', 'map', { venue: venue.id })),
  );
  return () => clearTimeout(timer);
}

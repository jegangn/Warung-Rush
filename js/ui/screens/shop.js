import { el, onTap, rm } from '../widgets.js';
import * as data from '../../data/index.js';
import { buy, venueUnlocked } from '../../core/progress.js';
import { artPic, begin, dishPic, nav, ringgit, surface, tag } from '../meta/kit.js';

const TABS = [['kitchen', 'DAPUR'], ['front', 'DEPAN'], ['staff', 'STAF'], ['dishes', 'HIDANGAN'], ['look', 'RUPA']];
const NOTE = {
  front: 'Happy customers wait longer and tip better.',
  staff: 'Hard-working boy. Never late.',
};
const REASON = { unknown: 'Tiada', owned: 'Dah ada', max: 'Penuh' };

// The plate painters and defaultSave() say 'floral', the shop data says 'plates_floral'. Equip the painter's name.
const lookId = (c) => c.id.replace(/^plates_/, '');

export function mount(root, params, app) {
  begin(root, app);
  let tab = TABS.some(([id]) => id === params.tab) ? params.tab : 'kitchen';
  const list = el('div', { class: 'price-list scroll' });
  const cash = el('b', { 'aria-live': 'polite' });
  const tabs = el('nav', { class: 'dividers' }, TABS.map(([id, label]) =>
    onTap(el('button', { 'data-tab': id }, label), () => { tab = id; app.audio.play('page'); list.scrollTop = 0; render(); })));

  function sticker(kind, id, cost, blocked) {
    const short = cost - app.save.rm;
    const why = blocked ?? (short > 0 ? `Kurang ${ringgit(Math.ceil(short))}` : null);
    return onTap(el('button', { class: 'sticker', disabled: !!why }, el('b', null, cost == null ? why : ringgit(cost)), cost != null && el('span', null, why ?? 'BELI')), () => {
      const out = buy(app.save, kind, id, data);
      if (!out.ok) return;
      const c = kind === 'cosmetic' && data.COSMETICS.find((x) => x.id === id);
      commit(c ? equipped(out.save, c) : out.save);
      app.audio.play('buy');
    });
  }
  const equipped = (save, c) => ({ ...save, cosmetics: { ...save.cosmetics, [c.kind]: lookId(c) } });
  function commit(save) {
    app.commit(save);
    render();
  }

  const item = (pic, name, text, extra, action, cls = '') =>
    el('article', { class: `item ${cls}` }, el('div', { class: 'item-pic' }, pic), el('div', { class: 'item-text' }, el('h3', null, name), extra, el('p', null, text)), action);

  const upgrades = (group) => data.UPGRADES.filter((u) => u.group === group).map((u) => {
    const level = app.save.upgrades[u.id] ?? 0, max = u.costs.length, full = level >= max;
    const pips = el('span', { class: 'pips', role: 'img', 'aria-label': `level ${level} of ${max}` }, u.costs.map((_, i) => el('i', { class: i < level ? 'on' : '' })));
    return item(artPic(u.art, 128, { amount: 0.7 }), u.name, u.desc[Math.min(level, max - 1)], pips,
      full ? sticker('upgrade', u.id, null, REASON.max) : sticker('upgrade', u.id, u.costs[level]));
  });

  const dishes = () => Object.values(data.DISHES).filter((d) => d.premium).map((d) => {
    const venue = data.VENUES.find((v) => v.id === d.venue);
    const owned = app.save.dishes.includes(d.id);
    return item(dishPic(d, 136), d.name, d.desc, el('span', { class: 'sells' }, `Sells for ${rm(d.price)}`),
      owned ? sticker('dish', d.id, null, REASON.owned)
        : sticker('dish', d.id, d.premium, venueUnlocked(app.save, venue) ? undefined : `Buka venue ${venue.id} dulu`));
  });

  const looks = () => data.COSMETICS.map((c) => {
    const mine = !c.cost || app.save.cosmetics.owned.includes(c.id);
    const inUse = lookId(c) === lookId({ id: app.save.cosmetics[c.kind] });
    const pic = c.kind === 'counter' ? surface(c.art, 132, 112) : artPic(c.art, 136, { variant: lookId(c) });
    const action = !mine ? sticker('cosmetic', c.id, c.cost)
      : inUse ? el('span', { class: 'in-use' }, 'DIPAKAI')
      : onTap(el('button', { class: 'sticker use' }, el('b', null, 'PAKAI')), () => commit(equipped(app.save, c)));
    return item(pic, c.name, c.kind === 'counter' ? 'Counter surface for every kitchen.' : 'Plate set for every kitchen.', null, action, c.kind);
  });

  function render() {
    cash.textContent = rm(app.save.rm);
    for (const b of tabs.children) {
      b.classList.toggle('open', b.dataset.tab === tab);
      b.setAttribute('aria-pressed', b.dataset.tab === tab);
    }
    const at = list.scrollTop;
    list.className = `price-list scroll ${tab}`;
    list.replaceChildren(...(tab === 'dishes' ? dishes() : tab === 'look' ? looks() : upgrades(tab)),
      ...(NOTE[tab] ? [el('p', { class: 'pencil' }, NOTE[tab])] : []));
    list.scrollTop = at;
  }

  root.append(
    surface('counter_wood'),
    el('div', { class: 'catalogue' }, tabs,
      el('section', { class: 'paper pages' },
        el('header', null, el('h1', null, 'SENARAI HARGA'), el('p', null, 'Pembekal Peralatan Dapur & Kedai Makan')),
        list)),
    el('div', { class: 'cash-tin' }, el('i', { class: 'handle' }), el('div', { class: 'tin-label' }, el('span', null, 'TUNAI'), cash)),
    el('div', { class: 'shop-prop' }, artPic('prop_plates', 270, { amount: 0.7 })),
    tag('KEMBALI', () => nav(app, params.from ?? 'map'), 'back shop-back'),
  );
  render();
}

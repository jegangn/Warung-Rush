// Tiny data set shaped like Contract C1 (js/data), so core tests never depend on real content.
const ing = (source, ...ids) => Object.fromEntries(ids.map(id => [id, { id, name: id, art: id, source }]));

export const APPLIANCES = {
  wok:     { id: 'wok', name: 'Wok', art: 'appliance_wok', perfectWindow: 2.5, okWindow: 2.5, cueWindow: 1.8, gas: true, pullVerb: 'Angkat' },
  fryer:   { id: 'fryer', name: 'Fryer', art: 'appliance_fryer', perfectWindow: 3, okWindow: 3, cueWindow: 1.8, gas: true, pullVerb: 'Angkat' },
  grill:   { id: 'grill', name: 'Grill', art: 'appliance_grill', perfectWindow: 3, okWindow: 3, cueWindow: 2, gas: false, pullVerb: 'Angkat' },
  griddle: { id: 'griddle', name: 'Griddle', art: 'appliance_griddle', perfectWindow: 2.5, okWindow: 2.5, cueWindow: 1.8, gas: true, pullVerb: 'Angkat' },
};

export const INGREDIENTS = {
  ...ing('tray', 'teh_pekat', 'susu_pekat', 'susu_cair', 'halia', 'air_panas', 'nasi', 'timun', 'kacang_bilis',
    'mee_kuning', 'taugeh', 'telur', 'cili_padi', 'limau', 'kuah_dal', 'kuah_kari', 'sup'),
  ...ing('batch', 'sambal', 'ayam_goreng'),
};

export const BATCHES = {
  sambal: { id: 'sambal', name: 'Sambal', cookAt: 'well', cookTime: 10, portions: 8, freshFor: 100 },
  ayam_goreng: { id: 'ayam_goreng', name: 'Ayam Goreng', cookAt: 'fryer', cookTime: 10, portions: 6, freshFor: 100, actions: [{ kind: 'turn', at: 0.4 }] },
};

const dish = (id, o) => ({ id, name: id, short: id.toUpperCase(), desc: '', venue: 1, premium: 0, hot: false, difficulty: 1,
  vessel: 'vessel_plate', drink: null, plating: {}, mods: [], ...o });

export const DISHES = {
  teh_tarik: dish('teh_tarik', {
    category: 'drink', hot: true, price: 2.5, patience: 45, vessel: 'vessel_glass_mug', drink: { liquid: [180, 110, 60], foam: true, ice: false },
    stages: [
      { type: 'add', target: 'vessel', items: ['teh_pekat', 'susu_pekat'] },
      { type: 'fill', liquid: 'air_panas', label: 'Air panas', target: 0.8, tol: 0.05, rate: 0.45 },
      { type: 'timing', action: 'tarik', label: 'Tarik!', hits: 2, speed: 1.1, zone: 0.16 },
    ],
    mods: [
      { id: 'kurang_manis', label: 'KURANG MANIS', kind: 'swap', stage: 0, item: 'susu_pekat', with: 'susu_cair' },
      { id: 'halia', label: 'HALIA', kind: 'add', stage: 0, item: 'halia', price: 0.5 },
    ],
    trays: ['teh_pekat', 'susu_pekat', 'susu_cair', 'halia'],
  }),
  nasi_lemak: dish('nasi_lemak', {
    category: 'rice', price: 5, patience: 50,
    stages: [{ type: 'add', target: 'vessel', items: ['nasi', 'sambal', 'timun', 'kacang_bilis'] }],
    mods: [
      { id: 'tambah_ayam', label: 'TAMBAH AYAM', kind: 'add', stage: 0, item: 'ayam_goreng', price: 4 },
      { id: 'sambal_lebih', label: 'SAMBAL LEBIH', kind: 'double', stage: 0, item: 'sambal', price: 1 },
      { id: 'tak_timun', label: 'TAK NAK TIMUN', kind: 'remove', stage: 0, item: 'timun' },
    ],
    trays: ['nasi', 'sambal', 'timun', 'kacang_bilis', 'ayam_goreng'],
  }),
  mee_goreng: dish('mee_goreng', {
    category: 'noodle', price: 7.5, patience: 55, difficulty: 3,
    stages: [
      { type: 'add', target: 'pan', appliance: 'wok', items: ['mee_kuning', 'taugeh', 'telur'] },
      { type: 'cook', appliance: 'wok', time: 10, actions: [{ kind: 'toss', at: 0.3 }, { kind: 'toss', at: 0.55 }], result: 'mee_goreng' },
      { type: 'add', target: 'vessel', items: ['limau'] },
    ],
    mods: [
      { id: 'pedas', label: 'PEDAS', kind: 'add', stage: 0, item: 'cili_padi' },
      { id: 'tak_limau', label: 'TAK NAK LIMAU', kind: 'remove', stage: 2, item: 'limau' },
    ],
    trays: ['mee_kuning', 'taugeh', 'telur', 'cili_padi', 'limau'],
  }),
  sup_ayam: dish('sup_ayam', {
    category: 'soup', price: 6, patience: 50, premium: 200,
    stages: [{ type: 'add', target: 'vessel', items: ['sup', 'ayam_goreng'] }],
    trays: ['sup', 'ayam_goreng'],
  }),
  roti_canai: dish('roti_canai', {
    category: 'bread', price: 3, patience: 55, venue: 2, difficulty: 4,
    stages: [
      { type: 'taps', action: 'tebar', label: 'Tebar doh', count: 4, result: 'roti_doh' },
      { type: 'cook', appliance: 'griddle', time: 6, actions: [{ kind: 'flip', at: 0.45 }], result: 'roti_canai' },
      { type: 'taps', action: 'tepuk', label: 'Tepuk', count: 2 },
      { type: 'add', target: 'vessel', items: ['kuah_dal'] },
    ],
    mods: [{ id: 'kari', label: 'KUAH KARI', kind: 'swap', stage: 3, item: 'kuah_dal', with: 'kuah_kari' }],
    trays: ['kuah_dal', 'kuah_kari'],
  }),
};

export const VENUES = [
  { id: 1, key: 'warung', name: 'Warung', bays: ['wok', 'fryer'], extraBays: ['wok', 'fryer'], wells: 2, unlockPoints: 0, crowd: { drink: 3, rice: 2, noodle: 2, soup: 1 } },
  { id: 2, key: 'mamak', name: 'Mamak', bays: ['wok', 'griddle'], extraBays: ['griddle', 'fryer'], wells: 2, unlockPoints: 10, crowd: { drink: 3, rice: 1, noodle: 1, bread: 3 } },
];

const day = (id, venue, n, o) => ({ id, venue, n, title: id, blurb: '', twist: null, slots: 3, rushes: [], modChance: 0.2, ...o });
export const DAYS = [
  day('v1d1', 1, 1, { duration: 90, required: ['teh_tarik', 'nasi_lemak'], spawn: [8, 11], maxTickets: 3, tutorial: true }),
  day('v1d2', 1, 2, { duration: 120, required: ['teh_tarik', 'mee_goreng', 'sup_ayam'], spawn: [8, 11], maxTickets: 4, rushes: [{ at: 0.5, len: 15 }] }),
  day('v2d1', 2, 1, { duration: 120, required: ['roti_canai', 'teh_tarik', 'nasi_lemak'], spawn: [8, 11], maxTickets: 4, twist: 'rain' }),
];

const up = (id, group, costs) => ({ id, group, name: id, desc: costs.map(() => ''), costs, art: id });
export const UPGRADES = [
  up('bay', 'kitchen', [600, 1200]), up('well', 'kitchen', [200, 400, 800]), up('heatlamp', 'kitchen', [150, 300, 600]),
  up('bigpot', 'kitchen', [150, 300, 600]), up('burner', 'kitchen', [300, 600, 900]), up('plates', 'kitchen', [150, 300]),
  up('gas', 'kitchen', [150, 300]), up('fans', 'front', [200, 400, 800]), up('tipjar', 'front', [200, 400, 800]), up('helper', 'staff', [500, 1000]),
];
export const COSMETICS = [
  { id: 'counter_marble', kind: 'counter', name: 'Marble', cost: 400, art: 'counter_marble' },
  { id: 'floral', kind: 'plates', name: 'Floral', cost: 200, art: 'vessel_plate' },
];
export const CUSTOMERS = ['Makcik Ros', 'Uncle Lim', 'Pak Samad', 'Priya'];

export const DAILY_BLURBS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const data = { APPLIANCES, INGREDIENTS, BATCHES, DISHES, VENUES, DAYS, UPGRADES, COSMETICS, CUSTOMERS, DAILY_BLURBS };

export const newSave = (o = {}) => ({ v: 1, rm: 0, medals: {}, upgrades: {}, dishes: [], cosmetics: { counter: 'counter_wood', plates: 'classic', owned: [] },
  seen: { techniques: [], intro: [] }, endless: {}, lastMenu: {}, totals: { served: 0, happy: 0, perfect: 0, rushes: 0 }, ended: false,
  regulars: {}, mastery: {}, daily: { date: '', venue: 0, from: '', twist: '', menu: [], medal: 0, rating: 0, streak: 0, last: '', best: 0, won: 0 }, ...o });

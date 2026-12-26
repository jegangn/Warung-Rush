// Every recipe. Plating is [x, y, size] from the vessel centre; key order = draw order.
// In drinks, items plated exactly at [0, 0] are liquids or sugar that dissolve once the glass is filled.

const pan = (appliance, ...items) => ({ type: 'add', target: 'pan', appliance, items });
const put = (...items) => ({ type: 'add', target: 'vessel', items });
const cook = (appliance, time, result, ...cues) =>
  ({ type: 'cook', appliance, time, actions: cues.map(([kind, at]) => ({ kind, at })), result });
const fill = (liquid, label, target, rate = 0.45, tol = 0.05) => ({ type: 'fill', liquid, label, target, tol, rate });
const taps = (action, label, count, result) => ({ type: 'taps', action, label, count, ...(result && { result }) });
const timing = (action, label, hits, speed, zone) => ({ type: 'timing', action, label, hits, speed, zone });

const add = (id, label, stage, item, price = 0) => ({ id, label, kind: 'add', stage, item, price });
const remove = (id, label, stage, item) => ({ id, label, kind: 'remove', stage, item });
const swap = (id, label, stage, item, to, price = 0) => ({ id, label, kind: 'swap', stage, item, with: to, price });
const double = (id, label, stage, item, price = 0) => ({ id, label, kind: 'double', stage, item, price });

// Tray layout: items in the order they are added, then mod-only items, then decoys.
function dish({ decoys = [], ...d }) {
  const trays = new Set([
    ...d.stages.flatMap((s) => s.items ?? []),
    ...d.mods.flatMap((m) => (m.with ? [m.with] : [m.item])),
    ...decoys,
  ]);
  return { premium: 0, hot: false, drink: null, ...d, trays: [...trays] };
}

const LIST = [
  // ---------- Venue 1: Warung Tok Wan ----------
  dish({
    id: 'teh_tarik', name: 'Teh Tarik', short: 'TEH TARIK', desc: 'Strong tea and condensed milk, pulled until it froths.',
    venue: 1, category: 'drink', hot: true, price: 2.5, difficulty: 1, patience: 40,
    vessel: 'vessel_glass_mug', drink: { liquid: [190, 122, 68], foam: true, ice: false },
    stages: [put('teh_pekat', 'susu_pekat'), fill('air_panas', 'Hot water', 0.8), timing('tarik', 'Pull!', 2, 0.9, 0.16)],
    plating: { teh_pekat: [0, 0, 0.5], susu_pekat: [0, 0, 0.38], susu_cair: [0, 0, 0.38], halia: [0.09, -0.1, 0.24] },
    mods: [
      swap('kurang_manis', 'LESS SWEET', 0, 'susu_pekat', 'susu_cair'),
      double('kaw', 'STRONG', 0, 'teh_pekat', 0.3),
      add('halia', 'ADD GINGER', 0, 'halia', 0.5),
    ],
    decoys: ['kopi_pekat', 'gula'],
  }),
  dish({
    id: 'kopi_o', name: 'Kopi O', short: 'KOPI O', desc: 'Black village-style coffee with sugar, stirred hot.',
    venue: 1, category: 'drink', hot: true, price: 2, difficulty: 1, patience: 38,
    vessel: 'vessel_cup_saucer', drink: { liquid: [44, 26, 16], foam: false, ice: false },
    stages: [put('kopi_pekat', 'gula'), fill('air_panas', 'Hot water', 0.8), taps('kacau', 'Stir', 3)],
    plating: { kopi_pekat: [0, 0, 0.42], gula: [0, 0, 0.26], susu_pekat: [0, 0, 0.3] },
    mods: [
      remove('kosong', 'NO SUGAR', 0, 'gula'),
      double('kaw', 'STRONG', 0, 'kopi_pekat', 0.3),
      add('susu', 'ADD MILK', 0, 'susu_pekat', 0.5),
    ],
    decoys: ['teh_pekat', 'halia'],
  }),
  dish({
    id: 'teh_o_ais_limau', name: 'Teh O Ais Limau', short: 'TEH O AIS LIMAU', desc: 'Black tea over ice with fresh lime.',
    venue: 1, category: 'drink', price: 3, difficulty: 2, patience: 42,
    vessel: 'vessel_tall_glass', drink: { liquid: [168, 84, 30], foam: false, ice: true },
    stages: [put('teh_pekat', 'gula'), fill('air_panas', 'Hot water', 0.6), taps('kacau', 'Stir', 3), put('ais', 'limau')],
    plating: { teh_pekat: [0, 0, 0.48], gula: [0, 0, 0.28], ais: [-0.05, -0.05, 0.4], limau: [0.11, 0.1, 0.26], asam_boi: [-0.13, 0.12, 0.17] },
    mods: [
      remove('tak_nak_gula', 'NO SUGAR', 0, 'gula'),
      double('limau_lebih', 'EXTRA LIME', 3, 'limau', 0.3),
      remove('suam', 'WARM, NO ICE', 3, 'ais'),
      add('asam_boi', 'ADD SOUR PLUM', 3, 'asam_boi', 0.5),
    ],
    decoys: ['susu_pekat', 'halia'],
  }),
  dish({
    id: 'nasi_lemak', name: 'Nasi Lemak', short: 'NASI LEMAK', desc: 'Coconut rice on banana leaf with sambal and all the trimmings.',
    venue: 1, category: 'rice', price: 5, difficulty: 1, patience: 45,
    vessel: 'vessel_leaf_plate',
    stages: [put('nasi', 'sambal', 'telur_rebus', 'timun', 'kacang_bilis')],
    plating: {
      nasi: [-0.06, -0.04, 0.54], sambal: [0.2, -0.14, 0.32], ayam_goreng: [-0.02, 0.24, 0.4],
      telur_rebus: [0.18, 0.16, 0.29], timun: [-0.23, 0.17, 0.26], kacang_bilis: [-0.02, -0.29, 0.3],
    },
    mods: [
      add('tambah_ayam', 'ADD FRIED CHICKEN', 0, 'ayam_goreng', 4),
      double('sambal_lebih', 'EXTRA SAMBAL', 0, 'sambal', 0.5),
      remove('tak_nak_timun', 'NO CUCUMBER', 0, 'timun'),
      remove('tak_nak_kacang', 'NO NUTS', 0, 'kacang_bilis'),
    ],
    decoys: ['telur_mata', 'bawang_goreng'],
  }),
  dish({
    id: 'mee_goreng', name: 'Mee Goreng Mamak', short: 'MEE GORENG', desc: 'Yellow noodles tossed over high heat in a sweet, spicy sauce.',
    venue: 1, category: 'noodle', price: 7, difficulty: 2, patience: 55,
    vessel: 'vessel_plate',
    stages: [
      pan('wok', 'bawang_putih', 'tauhu', 'mee_kuning', 'sos_mee', 'telur', 'taugeh'),
      cook('wok', 8, 'mee_goreng', ['toss', 0.27], ['toss', 0.575]),
      put('limau', 'bawang_goreng'),
    ],
    plating: { mee_goreng: [-0.01, 0, 0.78], telur_mata: [-0.1, -0.1, 0.4], bawang_goreng: [0.08, 0.09, 0.26], limau: [0.27, 0.2, 0.21] },
    mods: [
      add('pedas', 'SPICY', 0, 'cili_padi'),
      remove('tak_nak_taugeh', 'NO BEAN SPROUTS', 0, 'taugeh'),
      add('telur_mata', 'ADD FRIED EGG', 2, 'telur_mata', 1.5),
    ],
  }),
  dish({
    id: 'nasi_goreng_kampung', name: 'Nasi Goreng Kampung', short: 'NASI GORENG KAMPUNG', desc: 'Smoky fried rice with chilli, anchovies and water spinach.',
    venue: 1, category: 'rice', price: 7.5, difficulty: 3, patience: 55,
    vessel: 'vessel_plate',
    stages: [
      pan('wok', 'bawang_merah', 'cili_padi', 'ikan_bilis', 'telur', 'nasi', 'kangkung'),
      cook('wok', 8, 'nasi_goreng', ['toss', 0.27], ['toss', 0.575]),
      put('timun', 'bawang_goreng'),
    ],
    plating: { nasi_goreng: [-0.03, 0.02, 0.76], timun: [0.26, -0.17, 0.27], ayam_goreng: [0.2, 0.16, 0.4], telur_mata: [-0.1, -0.08, 0.4], bawang_goreng: [-0.08, 0.18, 0.24] },
    mods: [
      remove('tak_pedas', 'NOT SPICY', 0, 'cili_padi'),
      remove('tak_nak_kangkung', 'NO WATER SPINACH', 0, 'kangkung'),
      add('telur_mata', 'ADD FRIED EGG', 2, 'telur_mata', 1.5),
      add('tambah_ayam', 'ADD FRIED CHICKEN', 2, 'ayam_goreng', 4),
    ],
  }),
  dish({
    id: 'pisang_goreng', name: 'Pisang Goreng', short: 'PISANG GORENG', desc: 'Ripe banana in crisp batter with a soy chilli dip.',
    venue: 1, category: 'snack', price: 4, difficulty: 1, patience: 45,
    vessel: 'vessel_basket',
    stages: [
      pan('fryer', 'pisang', 'tepung_goreng'),
      cook('fryer', 7, 'pisang_goreng', ['turn', 0.45]),
      put('sambal_kicap'),
    ],
    plating: { pisang_goreng: [-0.04, -0.04, 0.7], susu_pekat: [-0.12, -0.04, 0.26], keju: [-0.02, -0.1, 0.3], sambal_kicap: [0.22, 0.2, 0.27] },
    mods: [
      double('pisang_lebih', 'EXTRA BANANA', 0, 'pisang', 1),
      double('sambal_lebih', 'EXTRA DIP', 2, 'sambal_kicap', 0.5),
      add('keju', 'ADD CHEESE', 2, 'keju', 1.5),
      add('susu', 'ADD MILK', 2, 'susu_pekat', 0.5),
    ],
    decoys: ['sos_cili', 'gula'],
  }),
  dish({
    id: 'cucur_udang', name: 'Cucur Udang', short: 'CUCUR UDANG', desc: 'Prawn and chive fritter, snipped into chunks and served hot.',
    venue: 1, premium: 150, category: 'snack', price: 6.5, difficulty: 3, patience: 55,
    vessel: 'vessel_plate',
    stages: [
      pan('fryer', 'tepung_goreng', 'udang', 'kucai', 'taugeh'),
      cook('fryer', 8, 'cucur_udang', ['flip', 0.45]),
      taps('potong', 'Cut the fritter', 3),
      put('sos_cili', 'timun'),
    ],
    plating: { cucur_udang: [-0.06, -0.03, 0.72], timun: [-0.16, 0.26, 0.27], sos_cili: [0.2, 0.14, 0.28] },
    mods: [
      double('udang_lebih', 'EXTRA PRAWNS', 0, 'udang', 2),
      remove('tak_nak_kucai', 'NO CHIVES', 0, 'kucai'),
      add('pedas', 'SPICY', 0, 'cili_padi'),
      double('sos_lebih', 'EXTRA SAUCE', 3, 'sos_cili'),
    ],
    decoys: ['bawang_merah'],
  }),
  dish({
    id: 'lontong', name: 'Lontong', short: 'LONTONG', desc: 'Pressed rice in yellow coconut gravy, with egg and sambal.',
    venue: 1, premium: 150, category: 'soup', price: 6.5, difficulty: 2, patience: 50,
    vessel: 'vessel_bowl',
    stages: [put('nasi_impit', 'kuah_lodeh'), put('telur_rebus', 'sambal', 'bawang_goreng')],
    plating: {
      kuah_lodeh: [0, 0, 0.86], nasi_impit: [-0.03, -0.03, 0.42], tauhu: [-0.13, 0.16, 0.24],
      telur_rebus: [0.14, 0.1, 0.27], sambal: [0.1, -0.13, 0.22], bawang_goreng: [-0.1, -0.02, 0.17],
    },
    mods: [
      double('nasi_lebih', 'EXTRA RICE CAKES', 0, 'nasi_impit', 1),
      add('tauhu', 'ADD FRIED TOFU', 0, 'tauhu', 1),
      double('kuah_banjir', 'EXTRA GRAVY', 0, 'kuah_lodeh', 0.5),
      remove('tak_pedas', 'NOT SPICY', 1, 'sambal'),
    ],
    decoys: ['kacang_bilis', 'taugeh'],
  }),
  dish({
    id: 'bubur_kacang', name: 'Bubur Kacang Hijau', short: 'BUBUR KACANG', desc: 'Warm mung bean porridge with palm sugar and coconut milk.',
    venue: 1, premium: 150, category: 'dessert', price: 4.5, difficulty: 2, patience: 45,
    vessel: 'vessel_bowl',
    stages: [put('kacang_hijau', 'gula_melaka', 'santan'), taps('kacau', 'Stir until creamy', 4, 'bubur_kacang')],
    plating: { kacang_hijau: [0, 0, 0.8], gula_melaka: [-0.15, -0.09, 0.3], santan: [0.05, 0.02, 0.32], bubur_kacang: [0, 0, 0.88], jagung: [0.15, 0.16, 0.24] },
    mods: [
      remove('kurang_manis', 'LESS SWEET', 0, 'gula_melaka'),
      double('santan_lebih', 'EXTRA COCONUT MILK', 0, 'santan', 0.5),
      add('jagung', 'ADD CORN', 0, 'jagung', 0.5),
    ],
    decoys: ['susu_pekat', 'halia'],
  }),

  // ---------- Venue 2: Pasar Malam ----------
  dish({
    id: 'satay', name: 'Satay', short: 'SATAY', desc: 'Skewers over charcoal, basted with lemongrass oil, with peanut sauce.',
    venue: 2, category: 'grill', price: 9, difficulty: 3, patience: 60,
    vessel: 'vessel_leaf_plate',
    stages: [
      pan('grill', 'satay_ayam'),
      cook('grill', 9, 'satay_masak', ['turn', 0.27], ['baste', 0.57]),
      put('kuah_kacang', 'nasi_impit', 'timun', 'bawang_merah'),
    ],
    plating: { satay_masak: [-0.08, -0.05, 0.62], kuah_kacang: [0.2, -0.17, 0.28], nasi_impit: [0.2, 0.15, 0.3], timun: [-0.03, 0.28, 0.25], bawang_merah: [-0.22, 0.21, 0.22] },
    mods: [
      swap('daging', 'MAKE IT BEEF', 0, 'satay_ayam', 'satay_daging', 1),
      double('kuah_lebih', 'EXTRA PEANUT SAUCE', 2, 'kuah_kacang', 0.5),
      remove('tak_nak_nasi', 'NO RICE CUBES', 2, 'nasi_impit'),
      remove('tak_nak_bawang', 'NO SHALLOTS', 2, 'bawang_merah'),
    ],
    decoys: ['sos_cili', 'kobis'],
  }),
  dish({
    id: 'apam_balik', name: 'Apam Balik', short: 'APAM BALIK', desc: 'Crisp-edged pancake folded over peanuts, sugar and sweetcorn.',
    venue: 2, category: 'dessert', price: 5, difficulty: 2, patience: 50,
    vessel: 'vessel_paper',
    stages: [
      pan('griddle', 'adunan_apam', 'mentega', 'gula', 'kacang_tumbuk', 'jagung'),
      cook('griddle', 6.5, 'apam_terbuka'),
      taps('lipat', 'Fold the pancake', 2, 'apam_balik'),
    ],
    plating: { apam_terbuka: [0, 0, 0.86], apam_balik: [0, 0, 0.9] },
    mods: [
      double('kacang_lebih', 'EXTRA PEANUTS', 0, 'kacang_tumbuk', 0.5),
      double('jagung_lebih', 'EXTRA CORN', 0, 'jagung', 0.5),
      add('coklat', 'ADD CHOCOLATE', 0, 'coklat', 1),
      add('keju', 'ADD CHEESE', 0, 'keju', 1.5),
    ],
    decoys: ['susu_pekat'],
  }),
  dish({
    id: 'burger_jalanan', name: 'Burger Jalanan', short: 'BURGER', desc: 'Roadside burger: patty wrapped in egg, plenty of sauce.',
    venue: 2, premium: 200, category: 'snack', price: 7.5, difficulty: 3, patience: 55,
    vessel: 'vessel_paper',
    stages: [
      pan('griddle', 'mentega', 'daging_burger', 'telur'),
      cook('griddle', 7.5, 'burger_telur', ['flip', 0.4]),
      put('roti_burger', 'kobis', 'sos_cili', 'mayonis'),
    ],
    plating: { roti_burger: [0, 0, 0.98], kobis: [-0.22, 0.03, 0.43], burger_telur: [-0.22, 0.01, 0.45], keju: [-0.22, 0, 0.36], sos_cili: [-0.26, -0.03, 0.21], mayonis: [-0.16, 0.06, 0.21] },
    mods: [
      swap('ayam', 'MAKE IT CHICKEN', 0, 'daging_burger', 'ayam_burger'),
      double('telur_lebih', 'DOUBLE EGG', 0, 'telur', 1),
      add('keju', 'ADD CHEESE', 2, 'keju', 1.5),
      remove('tak_nak_mayonis', 'NO MAYO', 2, 'mayonis'),
    ],
  }),
  dish({
    id: 'keropok_lekor', name: 'Keropok Lekor', short: 'KEROPOK LEKOR', desc: 'Terengganu fish sausage, fried and cut on the spot.',
    venue: 2, category: 'snack', price: 4.5, difficulty: 2, patience: 45,
    vessel: 'vessel_paper',
    stages: [
      pan('fryer', 'keropok_lekor'),
      cook('fryer', 6.5, 'keropok_goreng', ['turn', 0.4]),
      taps('potong', 'Slice the sausage', 3),
      put('sos_cili'),
    ],
    plating: { keropok_goreng: [-0.05, -0.04, 0.78], sos_cili: [0.24, 0.2, 0.29], cili_padi: [0.26, -0.2, 0.22] },
    mods: [
      double('keropok_lebih', 'EXTRA SAUSAGE', 0, 'keropok_lekor', 2),
      double('sos_lebih', 'EXTRA SAUCE', 3, 'sos_cili'),
      add('pedas', 'SPICY', 3, 'cili_padi'),
    ],
    decoys: ['mayonis', 'timun'],
  }),
  dish({
    id: 'ayam_berempah', name: 'Ayam Goreng Berempah', short: 'AYAM BEREMPAH', desc: 'Chicken rubbed with spices and fried with curry leaves.',
    venue: 2, category: 'snack', price: 8, difficulty: 3, patience: 60,
    vessel: 'vessel_basket',
    stages: [
      put('ayam_mentah', 'rempah', 'tepung_goreng'),
      taps('kacau', 'Mix in the spices', 4),
      cook('fryer', 9, 'ayam_goreng', ['turn', 0.28], ['turn', 0.56]),
      put('daun_kari', 'sos_cili'),
    ],
    plating: {
      ayam_mentah: [-0.05, 0, 0.6], tepung_goreng: [0.17, 0.16, 0.28], rempah: [-0.17, -0.14, 0.28], cili_padi: [0.14, -0.15, 0.17],
      nasi: [0.22, -0.15, 0.4], ayam_goreng: [-0.06, 0, 0.68], daun_kari: [-0.15, -0.22, 0.27], sos_cili: [0.22, 0.2, 0.27],
    },
    mods: [
      double('ayam_lebih', 'EXTRA CHICKEN', 0, 'ayam_mentah', 5),
      add('pedas', 'SPICY', 0, 'cili_padi'),
      add('nasi', 'ADD RICE', 3, 'nasi', 2),
      remove('tak_nak_sos', 'NO SAUCE', 3, 'sos_cili'),
    ],
    decoys: ['kobis'],
  }),
  dish({
    id: 'air_bandung', name: 'Air Bandung', short: 'BANDUNG', desc: 'Rose syrup and milk over ice, as pink as a wedding.',
    venue: 2, category: 'drink', price: 3, difficulty: 1, patience: 40,
    vessel: 'vessel_tall_glass', drink: { liquid: [238, 146, 168], foam: false, ice: true },
    stages: [put('sirap', 'susu_cair'), fill('air_sejuk', 'Cold water', 0.7, 0.5), taps('kacau', 'Stir', 3), put('ais')],
    plating: { sirap: [0, 0, 0.46], susu_cair: [0, 0, 0.32], cincau: [0.07, 0.09, 0.3], ais: [-0.05, -0.05, 0.4] },
    mods: [
      double('susu_lebih', 'EXTRA MILK', 0, 'susu_cair', 0.5),
      add('cincau', 'ADD GRASS JELLY', 3, 'cincau', 1),
      double('ais_lebih', 'EXTRA ICE', 3, 'ais'),
    ],
    decoys: ['teh_pekat', 'limau'],
  }),
  dish({
    id: 'jagung_bakar', name: 'Jagung Bakar', short: 'JAGUNG BAKAR', desc: 'Corn on the cob over charcoal, brushed with butter.',
    venue: 2, category: 'grill', price: 5, difficulty: 2, patience: 55,
    vessel: 'vessel_paper',
    stages: [
      pan('grill', 'jagung_tongkol'),
      cook('grill', 8.5, 'jagung_bakar', ['turn', 0.24], ['baste', 0.56]),
      put('mentega', 'susu_pekat'),
    ],
    plating: { jagung_bakar: [0, 0, 0.94], susu_pekat: [0.15, 0.03, 0.3], sos_cili: [-0.03, 0.06, 0.27], keju: [0.02, -0.02, 0.4], mentega: [-0.2, -0.03, 0.22] },
    mods: [
      add('pedas', 'ADD CHILLI SAUCE', 2, 'sos_cili'),
      add('keju', 'ADD CHEESE', 2, 'keju', 1.5),
      remove('tak_nak_susu', 'NO MILK', 2, 'susu_pekat'),
    ],
    decoys: ['gula', 'mayonis'],
  }),
  dish({
    id: 'ayam_percik', name: 'Ayam Percik', short: 'AYAM PERCIK', desc: 'Chicken over charcoal, basted again and again in spiced coconut sauce.',
    venue: 2, premium: 300, category: 'grill', price: 11, difficulty: 4, patience: 62,
    vessel: 'vessel_leaf_plate',
    stages: [
      pan('grill', 'ayam_mentah'),
      cook('grill', 12, 'ayam_percik', ['turn', 0.18], ['baste', 0.405], ['baste', 0.63]),
      put('kuah_percik', 'timun', 'bawang_merah'),
    ],
    plating: { kuah_percik: [-0.04, 0.02, 0.76], nasi: [-0.17, -0.2, 0.36], ayam_percik: [0, 0, 0.8], timun: [0.21, 0.2, 0.25], bawang_merah: [0.05, 0.28, 0.2] },
    mods: [
      double('ayam_lebih', 'EXTRA CHICKEN', 0, 'ayam_mentah', 5),
      double('kuah_lebih', 'EXTRA SAUCE', 2, 'kuah_percik', 0.5),
      remove('tak_nak_bawang', 'NO SHALLOTS', 2, 'bawang_merah'),
      add('nasi', 'ADD RICE', 2, 'nasi', 2),
    ],
    decoys: ['sos_cili', 'kobis'],
  }),
  dish({
    id: 'laksam', name: 'Laksam', short: 'LAKSAM', desc: 'Rolled rice noodles, sliced, in white fish gravy with raw herbs.',
    venue: 2, premium: 250, category: 'noodle', price: 8, difficulty: 3, patience: 58,
    vessel: 'vessel_bowl',
    stages: [
      put('laksam_gulung'),
      taps('potong', 'Slice the rolls', 4, 'laksam_potong'),
      put('kuah_laksam', 'kacang_panjang', 'taugeh', 'timun', 'daun_kesum', 'sambal'),
    ],
    plating: {
      kuah_laksam: [0, 0, 0.86], laksam_gulung: [-0.02, 0.02, 0.5], laksam_potong: [-0.03, 0.04, 0.6], taugeh: [0.01, -0.22, 0.24], kacang_panjang: [-0.18, -0.15, 0.22],
      timun: [0.18, -0.14, 0.22], telur_rebus: [-0.14, 0.18, 0.24], daun_kesum: [-0.05, -0.12, 0.2], sambal: [0.18, 0.09, 0.2],
    },
    mods: [
      double('kuah_banjir', 'EXTRA GRAVY', 2, 'kuah_laksam', 0.5),
      remove('tak_nak_taugeh', 'NO BEAN SPROUTS', 2, 'taugeh'),
      double('sambal_lebih', 'EXTRA SAMBAL', 2, 'sambal', 0.5),
      add('telur', 'ADD BOILED EGG', 2, 'telur_rebus', 1),
    ],
    decoys: ['kobis', 'limau'],
  }),

  // ---------- Venue 3: Kopitiam ----------
  dish({
    id: 'roti_bakar', name: 'Roti Bakar & Telur Separuh Masak', short: 'ROTI BAKAR TELUR', desc: 'Charcoal toast with kaya and butter, soft eggs on the side.',
    venue: 3, category: 'bread', price: 6.5, difficulty: 3, patience: 58,
    vessel: 'vessel_plate',
    stages: [
      pan('grill', 'roti_putih'),
      cook('grill', 5.5, 'roti_bakar', ['flip', 0.4]),
      put('mentega', 'kaya'),
      pan('pot', 'telur'),
      cook('pot', 5, 'telur_separuh'),
      put('kicap', 'lada_putih'),
    ],
    plating: { roti_bakar: [-0.13, -0.05, 0.62], kaya: [-0.17, 0.01, 0.35], mentega: [-0.09, -0.12, 0.22], telur_separuh: [0.24, 0.16, 0.4], kicap: [0.22, 0.18, 0.17], lada_putih: [0.28, 0.12, 0.15] },
    mods: [
      double('kaya_lebih', 'EXTRA KAYA', 2, 'kaya', 0.5),
      remove('tak_nak_mentega', 'NO BUTTER', 2, 'mentega'),
      double('telur_lebih', 'EXTRA EGG', 3, 'telur', 1.5),
      remove('tak_nak_lada', 'NO PEPPER', 5, 'lada_putih'),
    ],
    decoys: ['susu_pekat', 'gula'],
  }),
  dish({
    id: 'roti_kukus', name: 'Roti Kukus', short: 'ROTI KUKUS', desc: 'Thick bread steamed until fluffy, with kaya and butter.',
    venue: 3, premium: 200, category: 'bread', price: 5, difficulty: 2, patience: 50,
    vessel: 'vessel_plate',
    stages: [
      pan('steamer', 'roti_putih'),
      cook('steamer', 6, 'roti_kukus'),
      put('mentega', 'kaya'),
      taps('potong', 'Cut the bread', 2),
    ],
    plating: { roti_kukus: [0, 0, 0.76], kaya: [-0.11, 0.06, 0.4], kacang_tumbuk: [0.13, 0.11, 0.28], mentega: [0.1, -0.11, 0.25] },
    mods: [
      double('kaya_lebih', 'EXTRA KAYA', 2, 'kaya', 0.5),
      remove('tak_nak_mentega', 'NO BUTTER', 2, 'mentega'),
      add('kacang', 'ADD PEANUTS', 2, 'kacang_tumbuk', 0.5),
    ],
    decoys: ['susu_pekat', 'gula'],
  }),
  dish({
    id: 'kopi_ais', name: 'Kopi Ais', short: 'KOPI AIS', desc: 'Thick, strong coffee with condensed milk, poured over ice.',
    venue: 3, category: 'drink', price: 3.5, difficulty: 2, patience: 40,
    vessel: 'vessel_tall_glass', drink: { liquid: [122, 78, 48], foam: false, ice: true },
    stages: [put('kopi_pekat', 'susu_pekat'), fill('air_panas', 'Hot water', 0.6, 0.5), taps('kacau', 'Stir', 3), put('ais')],
    plating: { kopi_pekat: [0, 0, 0.48], susu_pekat: [0, 0, 0.34], susu_cair: [0, 0, 0.34], ais: [-0.04, -0.04, 0.42] },
    mods: [
      swap('kurang_manis', 'LESS SWEET', 0, 'susu_pekat', 'susu_cair'),
      double('kaw', 'STRONG', 0, 'kopi_pekat', 0.5),
      double('ais_lebih', 'EXTRA ICE', 3, 'ais'),
    ],
    decoys: ['teh_pekat', 'gula'],
  }),
  dish({
    id: 'cham', name: 'Kopi Cham', short: 'CHAM', desc: 'Half coffee, half tea, pulled together with milk.',
    venue: 3, category: 'drink', hot: true, price: 3.5, difficulty: 2, patience: 42,
    vessel: 'vessel_cup_saucer', drink: { liquid: [142, 88, 52], foam: true, ice: false },
    stages: [put('kopi_pekat', 'teh_pekat', 'susu_pekat'), fill('air_panas', 'Hot water', 0.75, 0.5), timing('tarik', 'Pull!', 2, 1, 0.15)],
    plating: { kopi_pekat: [0, 0, 0.42], teh_pekat: [0, 0, 0.36], susu_pekat: [0, 0, 0.28], susu_cair: [0, 0, 0.28] },
    mods: [
      swap('kurang_manis', 'LESS SWEET', 0, 'susu_pekat', 'susu_cair'),
      double('kopi_lebih', 'EXTRA COFFEE', 0, 'kopi_pekat', 0.3),
      double('teh_lebih', 'EXTRA TEA', 0, 'teh_pekat', 0.3),
    ],
    decoys: ['gula', 'ais'],
  }),
  dish({
    id: 'char_kuey_teow', name: 'Char Kuey Teow', short: 'CHAR KUEY TEOW', desc: 'Flat noodles with prawns and cockles, all about the wok heat.',
    venue: 3, category: 'noodle', price: 10, difficulty: 4, patience: 60,
    vessel: 'vessel_oval_plate',
    stages: [
      pan('wok', 'bawang_putih', 'udang', 'kuey_teow', 'kicap', 'telur', 'taugeh', 'kerang', 'kucai'),
      cook('wok', 8.5, 'char_kuey_teow', ['toss', 0.25], ['toss', 0.55]),
    ],
    plating: { char_kuey_teow: [0, 0, 0.74] },
    mods: [
      add('pedas', 'SPICY', 0, 'cili_giling'),
      remove('tak_nak_kerang', 'NO COCKLES', 0, 'kerang'),
      remove('tak_nak_taugeh', 'NO BEAN SPROUTS', 0, 'taugeh'),
      double('telur_lebih', 'EXTRA EGG', 0, 'telur', 1),
    ],
  }),
  dish({
    id: 'mi_kari', name: 'Mi Kari', short: 'MI KARI', desc: 'Yellow noodles in rich curry broth with tofu that soaks it up.',
    venue: 3, category: 'soup', price: 9, difficulty: 3, patience: 58,
    vessel: 'vessel_bowl',
    stages: [
      pan('pot', 'mee_kuning', 'taugeh'),
      cook('pot', 6, 'mi_celur', ['stir', 0.4]),
      put('kuah_kari', 'tauhu', 'telur_rebus', 'daun_pudina'),
    ],
    plating: {
      kuah_kari: [0, 0, 0.76], mi_celur: [-0.02, 0.03, 0.52], tauhu: [-0.17, -0.12, 0.26], kerang: [0.05, 0.2, 0.22],
      telur_rebus: [0.17, 0.06, 0.23], cili_giling: [-0.17, 0.15, 0.17], daun_pudina: [0.07, -0.18, 0.2],
    },
    mods: [
      remove('tak_nak_taugeh', 'NO BEAN SPROUTS', 0, 'taugeh'),
      double('kuah_banjir', 'EXTRA GRAVY', 2, 'kuah_kari', 0.5),
      add('kerang', 'ADD COCKLES', 2, 'kerang', 2),
      add('pedas', 'SPICY', 2, 'cili_giling'),
    ],
    decoys: ['limau'],
  }),
  dish({
    id: 'nasi_ayam', name: 'Nasi Ayam', short: 'NASI AYAM', desc: 'Steamed chicken chopped to order over fragrant rice.',
    venue: 3, category: 'rice', price: 9, difficulty: 3, patience: 55,
    vessel: 'vessel_plate',
    stages: [
      put('ayam_kukus'),
      taps('potong', 'Chop the chicken', 4, 'ayam_potong'),
      put('nasi_minyak', 'timun', 'kicap', 'sos_cili'),
    ],
    plating: { nasi_minyak: [-0.16, -0.08, 0.5], timun: [0.04, 0.26, 0.28], ayam_kukus: [0.15, 0.02, 0.5], ayam_potong: [0.15, 0.02, 0.56], kicap: [0.16, 0.07, 0.2], halia: [0.22, -0.22, 0.2], sos_cili: [-0.19, 0.21, 0.25] },
    mods: [
      double('nasi_tambah', 'EXTRA RICE', 2, 'nasi_minyak', 1.5),
      remove('tak_nak_timun', 'NO CUCUMBER', 2, 'timun'),
      double('sos_lebih', 'EXTRA CHILLI SAUCE', 2, 'sos_cili'),
      add('halia', 'ADD GINGER', 2, 'halia', 0.5),
    ],
    decoys: ['taugeh', 'telur_rebus'],
  }),
  dish({
    id: 'pau', name: 'Pau Ayam', short: 'PAU AYAM', desc: 'Soft bun filled, pleated by hand and steamed.',
    venue: 3, category: 'snack', price: 4.5, difficulty: 2, patience: 55,
    vessel: 'vessel_basket',
    stages: [
      put('doh_pau', 'inti_ayam'),
      taps('lipat', 'Fold the pau', 4, 'pau_mentah'),
      cook('steamer', 7, 'pau_kukus'),
    ],
    plating: { doh_pau: [0, 0, 0.64], inti_ayam: [-0.02, 0, 0.28], kacang_merah: [-0.02, 0, 0.28], telur_rebus: [0.06, 0.05, 0.18], cili_giling: [-0.07, -0.08, 0.14], pau_mentah: [0, 0, 0.7], pau_kukus: [0, 0, 0.76] },
    mods: [
      swap('kacang_merah', 'RED BEAN FILLING', 0, 'inti_ayam', 'kacang_merah'),
      add('telur', 'ADD BOILED EGG', 0, 'telur_rebus', 1),
      add('pedas', 'SPICY', 0, 'cili_giling'),
    ],
    decoys: ['kaya', 'kucai'],
  }),
  dish({
    id: 'cendol', name: 'Cendol', short: 'CENDOL', desc: 'Shaved ice, green cendol, coconut milk and palm sugar.',
    venue: 3, premium: 250, category: 'dessert', price: 6, difficulty: 2, patience: 45,
    vessel: 'vessel_dessert_bowl', drink: { liquid: [240, 238, 230], foam: false, ice: true },
    stages: [fill('ais_kisar', 'Shaved ice', 0.75, 0.5), put('cendol_hijau', 'kacang_merah', 'santan', 'gula_melaka')],
    plating: { santan: [0.03, 0.05, 0.56], cendol_hijau: [-0.13, -0.08, 0.37], kacang_merah: [0.15, -0.1, 0.3], jagung: [0.14, 0.14, 0.26], cincau: [-0.14, 0.16, 0.28], gula_melaka: [0, 0.01, 0.3] },
    mods: [
      double('gula_lebih', 'EXTRA PALM SUGAR', 1, 'gula_melaka', 0.5),
      remove('tak_nak_kacang', 'NO RED BEANS', 1, 'kacang_merah'),
      add('jagung', 'ADD CORN', 1, 'jagung', 0.5),
      add('cincau', 'ADD GRASS JELLY', 1, 'cincau', 0.5),
    ],
    decoys: ['susu_pekat', 'sirap'],
  }),
  dish({
    id: 'tau_fu_fah', name: 'Tau Fu Fah', short: 'TAU FU FAH', desc: 'Silken tofu pudding, scooped in thin layers, in palm sugar syrup.',
    venue: 3, premium: 200, category: 'dessert', price: 4.5, difficulty: 2, patience: 45,
    vessel: 'vessel_bowl',
    stages: [put('tauhu_lembut'), { ...taps('kacau', 'Scoop in thin layers', 4, 'tau_fu_fah'), knob: 'SCOOP' }, put('gula_melaka')],
    plating: { gula_melaka: [-0.02, 0.02, 0.92], sirap_halia: [0, 0, 0.88], tauhu_lembut: [0, 0, 0.6], tau_fu_fah: [0, 0, 0.7], cincau: [-0.13, 0.13, 0.24], kacang_merah: [0.14, 0.1, 0.24] },
    mods: [
      swap('halia', 'GINGER SYRUP', 2, 'gula_melaka', 'sirap_halia'),
      double('tauhu_lebih', 'EXTRA TOFU', 0, 'tauhu_lembut', 1),
      add('kacang', 'ADD RED BEANS', 2, 'kacang_merah', 0.5),
      add('cincau', 'ADD GRASS JELLY', 2, 'cincau', 0.5),
    ],
    decoys: ['susu_pekat', 'santan'],
  }),
  dish({
    id: 'hor_fun', name: 'Kai Si Hor Fun', short: 'HOR FUN', desc: 'Ipoh rice noodles, silky and flat, in clear chicken and prawn broth.',
    venue: 3, premium: 300, category: 'soup', price: 10.5, difficulty: 4, patience: 62,
    vessel: 'vessel_bowl',
    stages: [
      put('ayam_kukus'),
      { ...taps('potong', 'Shred the chicken', 4, 'ayam_suwir'), knob: 'SHRED' },
      pan('pot', 'kuey_teow', 'udang'),
      cook('pot', 5.5, 'hor_fun_rebus', ['stir', 0.4]),
      put('sup_ayam', 'kucai', 'bawang_goreng'),
    ],
    plating: {
      sup_ayam: [0, 0, 0.86], hor_fun_rebus: [-0.02, 0.03, 0.66], ayam_kukus: [0.02, -0.13, 0.32], ayam_suwir: [0.02, -0.13, 0.42],
      taugeh: [-0.2, -0.02, 0.24], kucai: [0.17, 0.08, 0.2], bawang_goreng: [0.02, -0.12, 0.15],
    },
    mods: [
      double('udang_lebih', 'EXTRA PRAWNS', 2, 'udang', 2),
      double('kuah_banjir', 'EXTRA BROTH', 4, 'sup_ayam', 0.5),
      add('taugeh', 'ADD BEAN SPROUTS', 4, 'taugeh', 1),
      remove('tak_nak_kucai', 'NO CHIVES', 4, 'kucai'),
    ],
    decoys: ['kicap', 'cili_giling'],
  }),

  // ---------- Venue 4: Mamak 24 Jam ----------
  dish({
    id: 'roti_canai', name: 'Roti Canai', short: 'ROTI CANAI', desc: 'Dough flung thin, fried flaky and clapped to open the layers.',
    venue: 4, category: 'bread', price: 3.5, difficulty: 3, patience: 42,
    vessel: 'vessel_steel_tray',
    stages: [
      taps('tebar', 'Stretch the dough', 4, 'roti_doh'),
      cook('griddle', 6, 'roti_canai', ['flip', 0.45]),
      taps('tepuk', 'Fluff it up', 2),
      put('kuah_dal'),
    ],
    plating: { roti_doh: [-0.08, 0, 0.64], roti_canai: [-0.13, 0, 0.65], telur_mata: [-0.13, 0, 0.38], gula: [-0.13, 0, 0.3], kuah_dal: [0.27, 0.02, 0.32], kuah_kari: [0.27, 0.02, 0.32] },
    mods: [
      swap('kuah_kari', 'CURRY, NOT DAL', 3, 'kuah_dal', 'kuah_kari'),
      add('telur_mata', 'ADD FRIED EGG', 3, 'telur_mata', 1.5),
      add('gula', 'ADD SUGAR', 3, 'gula', 0.3),
    ],
    decoys: ['susu_pekat', 'bawang_merah'],
  }),
  dish({
    id: 'roti_telur', name: 'Roti Telur', short: 'ROTI TELUR', desc: 'Dough folded over egg and shallots, then griddled.',
    venue: 4, category: 'bread', price: 5, difficulty: 3, patience: 48,
    vessel: 'vessel_steel_tray',
    stages: [
      taps('tebar', 'Stretch the dough', 4, 'roti_doh'),
      put('telur', 'bawang_merah'),
      taps('lipat', 'Fold the dough', 2),
      cook('griddle', 7, 'roti_telur', ['flip', 0.42]),
      put('kuah_dal', 'kuah_kari'),
    ],
    plating: { roti_doh: [-0.06, 0, 0.66], telur: [-0.1, -0.03, 0.26], bawang_merah: [0.01, 0.07, 0.2], cili_padi: [-0.05, 0.13, 0.15], roti_telur: [-0.14, 0, 0.64], kuah_dal: [0.24, -0.15, 0.27], kuah_kari: [0.22, 0.12, 0.27] },
    mods: [
      double('telur_lebih', 'DOUBLE EGG', 1, 'telur', 1),
      remove('tak_nak_bawang', 'NO SHALLOTS', 1, 'bawang_merah'),
      add('pedas', 'SPICY', 1, 'cili_padi'),
      double('kuah_banjir', 'EXTRA GRAVY', 4, 'kuah_kari'),
    ],
    decoys: ['gula', 'daun_kari'],
  }),
  dish({
    id: 'murtabak', name: 'Murtabak Daging', short: 'MURTABAK', desc: 'Thick stuffed flatbread with minced meat and egg, cut in squares.',
    venue: 4, category: 'bread', price: 10, difficulty: 5, patience: 63,
    vessel: 'vessel_steel_tray',
    stages: [
      taps('tebar', 'Stretch the dough', 4, 'roti_doh'),
      put('daging_cincang', 'telur', 'bawang_merah'),
      taps('lipat', 'Fold it over', 4),
      cook('griddle', 8.5, 'murtabak', ['flip', 0.28], ['flip', 0.565]),
      taps('potong', 'Cut the murtabak', 3),
      put('kuah_kari', 'acar_bawang'),
    ],
    plating: {
      roti_doh: [-0.06, 0, 0.64], daging_cincang: [-0.09, 0, 0.32], inti_ayam: [-0.09, 0, 0.32], telur: [0, -0.08, 0.22], bawang_merah: [0, 0.1, 0.19], keju: [-0.15, 0.08, 0.2],
      murtabak: [-0.13, 0, 0.64], kuah_kari: [0.26, 0.13, 0.29], acar_bawang: [0.26, -0.14, 0.26],
    },
    mods: [
      swap('ayam', 'MAKE IT CHICKEN', 1, 'daging_cincang', 'inti_ayam'),
      double('telur_lebih', 'EXTRA EGG', 1, 'telur', 1),
      add('keju', 'ADD CHEESE', 1, 'keju', 2),
      remove('tak_nak_acar', 'NO PICKLED ONION', 5, 'acar_bawang'),
    ],
  }),
  dish({
    id: 'tosai', name: 'Tosai', short: 'TOSAI', desc: 'Thin sour rice pancake, crisp at the edge, with coconut chutney.',
    venue: 4, category: 'bread', price: 4, difficulty: 2, patience: 44,
    vessel: 'vessel_steel_tray',
    stages: [
      pan('griddle', 'adunan_tosai'),
      cook('griddle', 6.5, 'tosai', ['baste', 0.4]),
      taps('lipat', 'Fold the tosai', 2),
      put('kuah_dal', 'chutney_kelapa'),
    ],
    plating: { tosai: [-0.13, 0, 0.66], kuah_dal: [0.26, 0.13, 0.28], kuah_kari: [0.26, 0.13, 0.28], chutney_kelapa: [0.26, -0.14, 0.26] },
    mods: [
      add('bawang', 'ADD SHALLOTS', 0, 'bawang_merah', 0.5),
      add('telur', 'ADD EGG', 0, 'telur', 1.5),
      swap('kuah_kari', 'CURRY, NOT DAL', 3, 'kuah_dal', 'kuah_kari'),
      double('chutney_lebih', 'EXTRA CHUTNEY', 3, 'chutney_kelapa', 0.5),
    ],
    decoys: ['cili_padi', 'gula'],
  }),
  dish({
    id: 'teh_ais', name: 'Teh Ais', short: 'TEH AIS', desc: 'Pulled milk tea in a tall glass packed with ice.',
    venue: 4, category: 'drink', price: 3.5, difficulty: 2, patience: 33,
    vessel: 'vessel_tall_glass', drink: { liquid: [198, 130, 76], foam: true, ice: true },
    stages: [put('teh_pekat', 'susu_pekat'), fill('air_panas', 'Hot water', 0.6, 0.55), timing('tarik', 'Pull!', 2, 1.1, 0.14), put('ais')],
    plating: { teh_pekat: [0, 0, 0.48], susu_pekat: [0, 0, 0.34], susu_cair: [0, 0, 0.34], ais: [-0.04, -0.04, 0.42] },
    mods: [
      swap('kurang_manis', 'LESS SWEET', 0, 'susu_pekat', 'susu_cair'),
      double('kaw', 'STRONG', 0, 'teh_pekat', 0.5),
      double('ais_lebih', 'EXTRA ICE', 3, 'ais'),
    ],
    decoys: ['gula', 'halia'],
  }),
  dish({
    id: 'nasi_kandar', name: 'Nasi Kandar', short: 'NASI KANDAR', desc: 'Rice, fried chicken and sides, flooded with mixed curry.',
    venue: 4, category: 'rice', price: 11, difficulty: 3, patience: 51,
    vessel: 'vessel_plate',
    stages: [
      put('nasi', 'ayam_goreng'),
      taps('potong', 'Chop the chicken', 3),
      put('bendi', 'kobis', 'telur_rebus'),
      put('kuah_kari', 'kuah_dal'),
    ],
    plating: { nasi: [-0.07, -0.01, 0.6], kuah_dal: [-0.17, 0.1, 0.3], kuah_kari: [-0.02, 0.04, 0.38], ayam_goreng: [0.14, -0.14, 0.43], kobis: [-0.16, -0.23, 0.29], bendi: [0.2, 0.2, 0.28], telur_rebus: [-0.02, 0.27, 0.24] },
    mods: [
      double('ayam_lebih', 'EXTRA CHICKEN', 0, 'ayam_goreng', 5),
      remove('tak_nak_bendi', 'NO OKRA', 2, 'bendi'),
      remove('tak_nak_telur', 'NO EGG', 2, 'telur_rebus'),
      double('kuah_banjir', 'EXTRA GRAVY', 3, 'kuah_kari'),
    ],
    decoys: ['acar_bawang'],
  }),
  dish({
    id: 'roti_tisu', name: 'Roti Tisu', short: 'ROTI TISU', desc: 'Paper-thin dough rolled into a tall, crackling cone.',
    venue: 4, premium: 250, category: 'dessert', price: 7, difficulty: 4, patience: 51,
    vessel: 'vessel_steel_tray',
    stages: [
      taps('tebar', 'Stretch it thin', 6, 'roti_doh'),
      cook('griddle', 5.5, 'roti_tisu', ['flip', 0.42]),
      timing('lipat', 'Fold the cone!', 2, 1.1, 0.14),
      put('gula', 'susu_pekat'),
    ],
    plating: { roti_doh: [0, 0, 0.7], roti_tisu: [0, 0.01, 0.78], gula: [-0.1, 0.06, 0.3], coklat: [0.02, -0.14, 0.3], susu_pekat: [0.13, 0.1, 0.3] },
    mods: [
      add('coklat', 'ADD CHOCOLATE', 3, 'coklat', 1),
      double('gula_lebih', 'EXTRA SUGAR', 3, 'gula'),
      remove('tak_nak_susu', 'NO MILK', 3, 'susu_pekat'),
    ],
    decoys: ['kaya', 'mentega'],
  }),
  dish({
    id: 'mee_rebus', name: 'Mee Rebus', short: 'MEE REBUS', desc: 'Yellow noodles under thick, glossy sweet potato gravy.',
    venue: 4, premium: 200, category: 'soup', price: 7.5, difficulty: 3, patience: 46,
    vessel: 'vessel_bowl',
    stages: [
      put('mee_kuning', 'kuah_rebus'),
      { ...taps('kacau', 'Ladle the gravy over', 3, 'mee_rebus'), knob: 'LADLE' },
      put('telur_rebus', 'tauhu', 'cili_hijau', 'bawang_goreng', 'limau'),
    ],
    plating: {
      kuah_rebus: [0, 0, 0.8], mee_kuning: [-0.02, -0.01, 0.5], mee_rebus: [0, 0, 0.9], tauhu: [-0.17, -0.1, 0.24], taugeh: [-0.16, 0.14, 0.22],
      telur_rebus: [0.14, -0.12, 0.26], cili_hijau: [0.01, 0.2, 0.19], bawang_goreng: [-0.01, 0.01, 0.18], limau: [0.19, 0.11, 0.2],
    },
    mods: [
      double('kuah_banjir', 'EXTRA GRAVY', 0, 'kuah_rebus', 0.5),
      remove('tak_pedas', 'NOT SPICY', 2, 'cili_hijau'),
      double('telur_lebih', 'EXTRA EGG', 2, 'telur_rebus', 1),
      add('taugeh', 'ADD BEAN SPROUTS', 2, 'taugeh', 0.5),
    ],
    decoys: ['timun', 'bawang_merah'],
  }),
  dish({
    id: 'pasembur', name: 'Pasembur', short: 'PASEMBUR', desc: 'Penang mamak salad: sliced fritters, tofu and egg in peanut sauce.',
    venue: 4, premium: 250, category: 'snack', price: 9, difficulty: 4, patience: 52,
    vessel: 'vessel_plate',
    stages: [
      pan('fryer', 'tepung_goreng', 'udang', 'kucai'),
      cook('fryer', 7.5, 'cucur_udang', ['flip', 0.45]),
      taps('potong', 'Slice the fritter', 4, 'cucur_potong'),
      put('sengkuang_timun', 'tauhu', 'telur_rebus', 'kuah_kacang'),
      { ...taps('kacau', 'Ladle the sauce over', 3, 'kuah_siram'), knob: 'LADLE' },
    ],
    plating: {
      sengkuang_timun: [0, 0, 0.84], cucur_udang: [0, 0, 0.66], cucur_potong: [-0.13, -0.08, 0.5], tauhu: [0.16, -0.17, 0.3],
      kuah_kacang: [-0.02, 0.0, 0.28], kuah_siram: [-0.01, 0.01, 0.63], telur_rebus: [0.2, 0.13, 0.27], cili_padi: [-0.05, 0.09, 0.19],
    },
    mods: [
      double('kuah_lebih', 'EXTRA SAUCE', 3, 'kuah_kacang', 0.5),
      double('sayur_lebih', 'EXTRA VEGETABLES', 3, 'sengkuang_timun', 1),
      add('pedas', 'SPICY', 3, 'cili_padi'),
      remove('tak_nak_telur', 'NO EGG', 3, 'telur_rebus'),
    ],
    decoys: ['sos_cili', 'kobis'],
  }),

  // ---------- Venue 5: Restoran Tepi Laut ----------
  dish({
    id: 'ikan_bakar', name: 'Ikan Bakar', short: 'IKAN BAKAR', desc: 'Whole fish in sambal, grilled on banana leaf over charcoal.',
    venue: 5, category: 'grill', price: 16, difficulty: 4, patience: 56,
    vessel: 'vessel_oval_plate',
    stages: [
      pan('grill', 'daun_pisang', 'ikan', 'sambal'),
      cook('grill', 10, 'ikan_bakar', ['flip', 0.28], ['baste', 0.56]),
      put('limau', 'bawang_merah', 'sambal_kicap'),
    ],
    plating: { ikan_bakar: [0.01, -0.03, 0.76], nasi: [-0.22, 0.15, 0.3], bawang_merah: [-0.03, 0.03, 0.21], cili_padi: [0.13, -0.04, 0.17], limau: [-0.28, -0.17, 0.19], sambal_kicap: [0.27, 0.17, 0.23] },
    mods: [
      double('sambal_lebih', 'EXTRA SAMBAL', 0, 'sambal', 1),
      add('pedas', 'SPICY', 2, 'cili_padi'),
      remove('tak_nak_bawang', 'NO SHALLOTS', 2, 'bawang_merah'),
      add('nasi', 'ADD RICE', 2, 'nasi', 2),
    ],
    decoys: ['timun'],
  }),
  dish({
    id: 'asam_laksa', name: 'Asam Laksa', short: 'ASAM LAKSA', desc: 'Penang laksa: sour fish broth, torch ginger and prawn paste.',
    venue: 5, category: 'soup', price: 10, difficulty: 4, patience: 50,
    vessel: 'vessel_bowl',
    stages: [
      pan('pot', 'mee_laksa'),
      cook('pot', 6, 'laksa_rebus', ['stir', 0.4]),
      put('kuah_laksa', 'timun', 'nanas', 'bawang_merah', 'bunga_kantan', 'daun_pudina', 'petis'),
    ],
    plating: {
      kuah_laksa: [0, 0, 0.76], laksa_rebus: [0, 0.02, 0.5], timun: [-0.18, -0.08, 0.21], nanas: [0.17, -0.09, 0.2], bawang_merah: [-0.12, 0.15, 0.18],
      telur_rebus: [0.03, 0.2, 0.19], bunga_kantan: [0, -0.17, 0.18], petis: [0.15, 0.1, 0.15], daun_pudina: [0, 0, 0.18],
    },
    mods: [
      double('kuah_banjir', 'EXTRA BROTH', 2, 'kuah_laksa', 0.5),
      remove('tak_nak_nanas', 'NO PINEAPPLE', 2, 'nanas'),
      double('petis_lebih', 'EXTRA PRAWN PASTE', 2, 'petis', 0.5),
      add('telur', 'ADD BOILED EGG', 2, 'telur_rebus', 1),
    ],
  }),
  dish({
    id: 'sambal_udang_petai', name: 'Sambal Udang Petai', short: 'SAMBAL UDANG PETAI', desc: 'Prawns and petai in thick red sambal, with white rice.',
    venue: 5, premium: 350, category: 'rice', price: 18, difficulty: 5, patience: 54,
    vessel: 'vessel_oval_plate',
    stages: [
      pan('wok', 'bawang_merah', 'cili_giling', 'belacan', 'udang', 'petai'),
      cook('wok', 8.5, 'sambal_udang_petai', ['stir', 0.27], ['toss', 0.56]),
      put('nasi', 'timun'),
    ],
    plating: { nasi: [-0.21, 0, 0.44], telur_mata: [-0.21, -0.02, 0.31], sambal_udang_petai: [0.14, -0.01, 0.56], timun: [-0.02, 0.21, 0.23] },
    mods: [
      double('petai_lebih', 'EXTRA PETAI', 0, 'petai', 2),
      swap('sotong', 'SQUID, NOT PRAWNS', 0, 'udang', 'sotong'),
      remove('tak_nak_timun', 'NO CUCUMBER', 2, 'timun'),
      add('telur_mata', 'ADD FRIED EGG', 2, 'telur_mata', 1.5),
    ],
  }),
  dish({
    id: 'kangkung_belacan', name: 'Kangkung Belacan', short: 'KANGKUNG BELACAN', desc: 'Pounded chilli and belacan, then a very fast, very hot wok.',
    venue: 5, category: 'snack', price: 9, difficulty: 4, patience: 46,
    vessel: 'vessel_plate',
    stages: [
      put('belacan', 'cili_padi', 'bawang_putih'),
      taps('tumbuk', 'Pound the belacan', 5, 'rempah_tumbuk'),
      put('kangkung'),
      cook('wok', 6, 'kangkung_belacan', ['toss', 0.4]),
    ],
    plating: {
      belacan: [-0.1, -0.07, 0.28], cili_padi: [0.1, -0.07, 0.28], bawang_putih: [0, 0.1, 0.28], rempah_tumbuk: [0, 0, 0.76],
      kangkung: [0.06, 0.05, 0.58], udang: [-0.18, 0.16, 0.26], kangkung_belacan: [0, 0, 0.82],
    },
    mods: [
      double('pedas_lebih', 'EXTRA SPICY', 0, 'cili_padi'),
      remove('tak_nak_bawang', 'NO GARLIC', 0, 'bawang_putih'),
      add('udang', 'ADD PRAWNS', 2, 'udang', 3),
      double('sayur_lebih', 'EXTRA SPINACH', 2, 'kangkung', 2),
    ],
    decoys: ['bawang_merah', 'taugeh'],
  }),
  dish({
    id: 'ais_kacang', name: 'Ais Kacang', short: 'AIS KACANG', desc: 'A mountain of shaved ice hiding beans, corn and grass jelly.',
    venue: 5, premium: 250, category: 'dessert', price: 7.5, difficulty: 3, patience: 38,
    vessel: 'vessel_dessert_bowl', drink: { liquid: [238, 214, 216], foam: false, ice: false }, // melted ice around the mountain
    stages: [
      put('kacang_merah', 'jagung', 'cincau', 'cendol_hijau'),
      taps('kisar', 'Shave the ice', 5, 'gunung_ais'),
      put('sirap', 'gula_melaka', 'susu_cair', 'kacang_tumbuk'),
    ],
    plating: {
      kacang_merah: [-0.12, -0.1, 0.28], jagung: [0.13, -0.1, 0.28], cincau: [-0.11, 0.12, 0.28], cendol_hijau: [0.12, 0.12, 0.28], gunung_ais: [0, 0, 0.78],
      sirap: [-0.12, -0.08, 0.33], gula_melaka: [0.14, 0, 0.31], susu_cair: [-0.03, 0.14, 0.29], kacang_tumbuk: [0.01, -0.03, 0.24],
    },
    mods: [
      double('jagung_lebih', 'EXTRA CORN', 0, 'jagung', 0.5),
      remove('tak_nak_cincau', 'NO GRASS JELLY', 0, 'cincau'),
      double('sirap_lebih', 'EXTRA SYRUP', 2, 'sirap'),
      remove('tak_nak_kacang_tumbuk', 'NO PEANUTS', 2, 'kacang_tumbuk'),
    ],
  }),
  dish({
    id: 'nasi_rendang', name: 'Nasi Rendang', short: 'NASI RENDANG', desc: 'Slow-cooked beef rendang and rice with a fresh crisp papadom.',
    venue: 5, category: 'rice', price: 13, difficulty: 3, patience: 46,
    vessel: 'vessel_leaf_plate',
    stages: [
      pan('fryer', 'papadom'),
      cook('fryer', 5, 'papadom_goreng', ['turn', 0.4]),
      put('nasi', 'rendang', 'sambal', 'timun'),
    ],
    plating: { papadom_goreng: [0.2, -0.2, 0.36], nasi: [-0.1, -0.05, 0.5], rendang: [0.16, 0.12, 0.42], sambal: [-0.18, 0.22, 0.25], timun: [-0.24, -0.21, 0.24], telur_rebus: [0, 0.3, 0.22] },
    mods: [
      double('rendang_lebih', 'EXTRA RENDANG', 2, 'rendang', 5),
      double('sambal_lebih', 'EXTRA SAMBAL', 2, 'sambal', 0.5),
      remove('tak_nak_timun', 'NO CUCUMBER', 2, 'timun'),
      add('telur', 'ADD BOILED EGG', 2, 'telur_rebus', 1),
    ],
    decoys: ['bawang_goreng', 'kobis'],
  }),
  dish({
    id: 'sotong_goreng_tepung', name: 'Sotong Goreng Tepung', short: 'SOTONG TEPUNG', desc: 'Squid rings in light batter, fried fast so they stay tender.',
    venue: 5, category: 'snack', price: 13, difficulty: 3, patience: 46,
    vessel: 'vessel_basket',
    stages: [
      put('sotong', 'telur', 'tepung_goreng'),
      taps('kacau', 'Coat the squid', 4),
      cook('fryer', 6.5, 'sotong_goreng', ['stir', 0.4]),
      put('limau', 'daun_kari', 'sos_cili'),
    ],
    plating: {
      sotong: [-0.05, -0.04, 0.48], telur: [0.15, -0.1, 0.24], tepung_goreng: [0.08, 0.15, 0.28], sotong_goreng: [-0.04, -0.02, 0.68],
      daun_kari: [-0.15, -0.22, 0.25], cili_padi: [0.01, 0.05, 0.16], limau: [0.23, -0.18, 0.21], mayonis: [-0.2, 0.22, 0.24], sos_cili: [0.21, 0.2, 0.27],
    },
    mods: [
      double('sos_lebih', 'EXTRA SAUCE', 3, 'sos_cili'),
      remove('tak_nak_daun_kari', 'NO CURRY LEAVES', 3, 'daun_kari'),
      add('pedas', 'SPICY', 3, 'cili_padi'),
      add('mayonis', 'ADD MAYO', 3, 'mayonis', 0.5),
    ],
  }),
  dish({
    id: 'air_kelapa', name: 'Air Kelapa', short: 'AIR KELAPA', desc: 'Fresh coconut water with strips of soft young coconut.',
    venue: 5, premium: 150, category: 'drink', price: 5, difficulty: 1, patience: 36,
    vessel: 'vessel_tall_glass', drink: { liquid: [244, 246, 226], foam: false, ice: false },
    stages: [fill('air_kelapa', 'Coconut water', 0.75, 0.5), put('ais', 'isi_kelapa')],
    plating: { ais: [0.11, 0.12, 0.32], isi_kelapa: [-0.04, -0.02, 0.46], limau: [0.14, -0.1, 0.2], asam_boi: [-0.16, 0.12, 0.16] },
    mods: [
      double('isi_lebih', 'EXTRA COCONUT', 1, 'isi_kelapa', 1),
      remove('tak_nak_ais', 'NO ICE', 1, 'ais'),
      add('limau', 'ADD LIME', 1, 'limau', 0.5),
      add('asam_boi', 'ADD SOUR PLUM', 1, 'asam_boi', 0.5),
    ],
    decoys: ['sirap', 'santan'],
  }),
  dish({
    id: 'mee_udang', name: 'Mee Udang', short: 'MEE UDANG', desc: 'Noodles in deep red prawn gravy, big prawns in the shell on top.',
    venue: 5, premium: 350, category: 'noodle', price: 17, difficulty: 5, patience: 60,
    vessel: 'vessel_bowl',
    stages: [
      pan('pot', 'mee_kuning', 'taugeh'),
      cook('pot', 5.5, 'mi_celur', ['stir', 0.4]),
      pan('wok', 'udang_besar'),
      cook('wok', 6, 'udang_masak', ['toss', 0.4]),
      put('kuah_udang', 'telur_rebus', 'kucai', 'limau'),
    ],
    plating: {
      kuah_udang: [0, 0, 0.86], mi_celur: [-0.02, 0.04, 0.68], telur_rebus: [-0.13, 0.19, 0.25], cili_giling: [-0.23, 0.04, 0.16],
      udang_masak: [0.05, -0.06, 0.62], kucai: [0.05, 0.24, 0.18], limau: [0.2, 0.19, 0.17],
    },
    mods: [
      double('udang_lebih', 'EXTRA PRAWNS', 2, 'udang_besar', 6),
      double('kuah_banjir', 'EXTRA GRAVY', 4, 'kuah_udang', 0.5),
      add('pedas', 'SPICY', 4, 'cili_giling'),
      remove('tak_nak_telur', 'NO EGG', 4, 'telur_rebus'),
    ],
    decoys: ['bawang_merah'],
  }),
];

export const DISHES = Object.fromEntries(LIST.map((d) => [d.id, d]));

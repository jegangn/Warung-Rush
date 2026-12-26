import { BATCHES } from './batches.js';

const TRAY = {
  // Drinks and ice
  teh_pekat: 'Strong Tea', kopi_pekat: 'Strong Coffee', susu_pekat: 'Condensed Milk', susu_cair: 'Evaporated Milk',
  gula: 'Sugar', ais: 'Ice', ais_kisar: 'Shaved Ice', air_panas: 'Hot Water', air_sejuk: 'Cold Water',
  halia: 'Ginger', limau: 'Lime', asam_boi: 'Sour Plum', air_kelapa: 'Coconut Water', sirap: 'Rose Syrup', cincau: 'Grass Jelly',
  // Aromatics, sauces and seasoning
  bawang_putih: 'Garlic', bawang_merah: 'Shallots', bawang_goreng: 'Fried Shallots', acar_bawang: 'Pickled Onion',
  cili_padi: "Bird's Eye Chilli", cili_hijau: 'Green Chilli', cili_giling: 'Chilli Paste', belacan: 'Belacan', rempah: 'Spice Rub', lada_putih: 'White Pepper',
  kicap: 'Soy Sauce', sos_cili: 'Chilli Sauce', sos_mee: 'Noodle Sauce', sambal_kicap: 'Soy Chilli Dip', mayonis: 'Mayonnaise',
  petis: 'Prawn Paste', mentega: 'Butter', keju: 'Cheese', chutney_kelapa: 'Chutney',
  // Meat, fish and eggs
  telur: 'Egg', telur_mata: 'Fried Egg', telur_rebus: 'Boiled Egg',
  udang: 'Prawns', udang_besar: 'Big Prawns', kerang: 'Cockles', sotong: 'Squid', ikan: 'Mackerel', ikan_bilis: 'Anchovies', kacang_bilis: 'Nuts & Anchovies',
  ayam_mentah: 'Chicken', satay_ayam: 'Chicken Satay', satay_daging: 'Beef Satay',
  daging_burger: 'Beef Patty', ayam_burger: 'Chicken Patty', daging_cincang: 'Minced Beef', inti_ayam: 'Chicken Filling',
  // Vegetables, fruit and leaves
  timun: 'Cucumber', taugeh: 'Bean Sprouts', kucai: 'Chives', kangkung: 'Water Spinach', kobis: 'Cabbage', bendi: 'Okra', petai: 'Petai',
  tauhu: 'Fried Tofu', jagung: 'Sweetcorn', jagung_tongkol: 'Corn Cob', pisang: 'Banana', nanas: 'Pineapple',
  daun_kari: 'Curry Leaves', daun_pudina: 'Mint', daun_pisang: 'Banana Leaf', bunga_kantan: 'Torch Ginger',
  kacang_panjang: 'Long Beans', daun_kesum: 'Laksa Leaves', sengkuang_timun: 'Jicama & Cucumber', isi_kelapa: 'Young Coconut',
  // Noodles, bread, dough and batter
  mee_kuning: 'Yellow Noodles', kuey_teow: 'Flat Noodles', mee_laksa: 'Laksa Noodles', nasi_impit: 'Rice Cubes', laksam_gulung: 'Laksam Rolls',
  roti_putih: 'Bread', roti_burger: 'Burger Bun', tepung_goreng: 'Frying Flour', adunan_apam: 'Pancake Batter', adunan_tosai: 'Tosai Batter',
  doh_pau: 'Pau Dough', keropok_lekor: 'Fish Sausage', papadom: 'Papadom',
  // Sweet things
  kacang_tumbuk: 'Peanuts', kacang_merah: 'Red Beans', cendol_hijau: 'Cendol', gula_melaka: 'Palm Sugar',
  santan: 'Coconut Milk', kaya: 'Kaya', coklat: 'Chocolate', sirap_halia: 'Ginger Syrup',
};

export const INGREDIENTS = Object.fromEntries([
  ...Object.entries(TRAY).map(([id, name]) => [id, { id, name, art: id, source: 'tray' }]),
  ...Object.values(BATCHES).map(({ id, name }) => [id, { id, name, art: id, source: 'batch' }]),
]);

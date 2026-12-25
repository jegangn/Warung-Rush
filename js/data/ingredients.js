import { BATCHES } from './batches.js';

const TRAY = {
  // Drinks and ice
  teh_pekat: 'Teh Pekat', kopi_pekat: 'Kopi Pekat', susu_pekat: 'Susu Pekat', susu_cair: 'Susu Cair',
  gula: 'Gula', ais: 'Ais', ais_kisar: 'Ais Kisar', air_panas: 'Air Panas', air_sejuk: 'Air Sejuk',
  halia: 'Halia', limau: 'Limau Kasturi', asam_boi: 'Asam Boi', sirap: 'Sirap Ros', cincau: 'Cincau',
  // Aromatics, sauces and seasoning
  bawang_putih: 'Bawang Putih', bawang_merah: 'Bawang Merah', bawang_goreng: 'Bawang Goreng', acar_bawang: 'Acar Bawang',
  cili_padi: 'Cili Padi', cili_giling: 'Cili Giling', belacan: 'Belacan', rempah: 'Rempah Goreng', lada_putih: 'Lada Putih',
  kicap: 'Kicap', sos_cili: 'Sos Cili', sos_mee: 'Sos Mee', sambal_kicap: 'Sambal Kicap', mayonis: 'Mayonis',
  petis: 'Petis Udang', mentega: 'Mentega', keju: 'Keju', chutney_kelapa: 'Chutney Kelapa',
  // Meat, fish and eggs
  telur: 'Telur', telur_mata: 'Telur Mata', telur_rebus: 'Telur Rebus',
  udang: 'Udang', kerang: 'Kerang', sotong: 'Sotong', ikan: 'Ikan Kembung', ikan_bilis: 'Ikan Bilis', kacang_bilis: 'Kacang & Bilis',
  ayam_mentah: 'Ayam', satay_ayam: 'Satay Ayam', satay_daging: 'Satay Daging',
  daging_burger: 'Daging Burger', ayam_burger: 'Ayam Burger', daging_cincang: 'Daging Cincang', inti_ayam: 'Inti Ayam',
  // Vegetables, fruit and leaves
  timun: 'Timun', taugeh: 'Taugeh', kucai: 'Kucai', kangkung: 'Kangkung', kobis: 'Kobis', bendi: 'Bendi', petai: 'Petai',
  tauhu: 'Tauhu Goreng', jagung: 'Jagung Manis', jagung_tongkol: 'Jagung Tongkol', pisang: 'Pisang', nanas: 'Nanas',
  daun_kari: 'Daun Kari', daun_pudina: 'Daun Pudina', daun_pisang: 'Daun Pisang', bunga_kantan: 'Bunga Kantan',
  // Noodles, bread, dough and batter
  mee_kuning: 'Mee Kuning', kuey_teow: 'Kuey Teow', mee_laksa: 'Mee Laksa', nasi_impit: 'Nasi Impit',
  roti_putih: 'Roti', roti_burger: 'Roti Burger', tepung_goreng: 'Tepung Goreng', adunan_apam: 'Adunan Apam', adunan_tosai: 'Adunan Tosai',
  doh_pau: 'Doh Pau', keropok_lekor: 'Keropok Lekor', papadom: 'Papadom',
  // Sweet things
  kacang_tumbuk: 'Kacang Tumbuk', kacang_merah: 'Kacang Merah', cendol_hijau: 'Cendol', gula_melaka: 'Gula Melaka',
  santan: 'Santan', kaya: 'Kaya', coklat: 'Coklat',
};

export const INGREDIENTS = Object.fromEntries([
  ...Object.entries(TRAY).map(([id, name]) => [id, { id, name, art: id, source: 'tray' }]),
  ...Object.values(BATCHES).map(({ id, name }) => [id, { id, name, art: id, source: 'batch' }]),
]);

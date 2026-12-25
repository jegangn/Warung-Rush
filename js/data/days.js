const early = [{ at: 0.5, len: 20 }];
const two = [{ at: 0.3, len: 22 }, { at: 0.7, len: 25 }];
const three = [{ at: 0.2, len: 25 }, { at: 0.5, len: 25 }, { at: 0.8, len: 28 }];

// [title, blurb, twist, duration, required, slots, spawn, maxTickets, rushes, modChance]
const ROWS = {
  1: [
    ['First Day', 'Tok Wan watches from his chair. Start with two things and do them well.', null, 150, ['teh_tarik', 'nasi_lemak'], 2, [8, 11], 3, [], 0],
    ['The Smell of a Hot Wok', 'Light the wok. The whole village can smell your mee goreng.', null, 165, ['mee_goreng'], 3, [8, 11], 3, early, 0.1],
    ['Afternoon Tea', 'Pisang goreng and kopi O. Pak Samad has already pulled up a chair.', null, 180, ['kopi_o', 'pisang_goreng'], 3, [7.8, 10.8], 3, early, 0.15],
    ['Heavy Rain', 'Rain on the zinc roof. Everyone wants something hot.', 'rain', 180, ['kopi_o', 'nasi_goreng_kampung'], 4, [7.6, 10.5], 4, early, 0.2],
    ['Scorching Heat', 'No wind, no clouds. Keep the ice coming.', null, 185, ['teh_o_ais_limau', 'mee_goreng'], 4, [7.4, 10.2], 4, early, 0.2],
    ["Kak Long's Wedding Feast", 'The wedding party eats here first, all of them at once.', 'kenduri', 190, ['nasi_lemak', 'teh_o_ais_limau'], 4, [7.3, 10], 4, early, 0.22],
    ['The Food Critic Comes', 'Someone with a notebook is asking for the menu. Get that plate right.', 'critic', 195, ['nasi_goreng_kampung', 'pisang_goreng'], 4, [7.2, 9.8], 4, early, 0.25],
    ['Village Festival', 'Lights in the coconut trees and the whole village in line.', 'festival', 200, ['nasi_lemak', 'mee_goreng', 'teh_tarik'], 5, [7.8, 10.4], 4, two, 0.22],
  ],
  2: [
    ['First Night', 'Get the charcoal glowing before the crowd arrives.', null, 180, ['satay', 'air_bandung'], 3, [7.6, 10.4], 4, early, 0.2],
    ["Fold, Don't Tear", 'Apam balik night. Crisp edge, soft middle.', null, 185, ['apam_balik'], 3, [7.4, 10], 4, early, 0.22],
    ['The Locals Are Here', 'They grew up on keropok lekor. They will know.', null, 190, ['keropok_lekor', 'satay'], 4, [7.2, 9.8], 4, early, 0.24],
    ['Rain at the Market', 'The canopy leaks but the queue is not moving.', 'rain', 195, ['jagung_bakar', 'teh_tarik'], 4, [7, 9.6], 5, early, 0.25],
    ['Spice in the Air', 'Spiced chicken in the oil. The next stall is jealous.', null, 200, ['ayam_berempah', 'air_bandung'], 4, [7, 9.6], 4, two, 0.24],
    ['Gas Running Low', 'The gas man is late again. Watch that cylinder.', 'gas', 205, ['keropok_lekor', 'apam_balik'], 5, [6.7, 9.2], 5, two, 0.27],
    ['The Health Officer', 'Clipboard, white shirt, straight to the sink. Keep it clean.', 'inspector', 210, ['satay', 'ayam_berempah'], 5, [6.8, 9.2], 4, two, 0.26],
    ['Independence Night', 'Fireworks at midnight, and everybody is hungry before that.', 'festival', 215, ['satay', 'jagung_bakar', 'apam_balik'], 5, [6.5, 8.8], 5, two, 0.3],
  ],
  3: [
    ['Open at Six', 'Toast, soft eggs, coffee. The uncles are already waiting.', null, 200, ['roti_bakar', 'cham'], 3, [7, 9.6], 4, early, 0.24],
    ['Hot Pau', 'First steamer of the morning. Pleat them neatly.', null, 205, ['pau', 'kopi_ais'], 4, [6.8, 9.3], 5, early, 0.26],
    ['High Flame', 'Char kuey teow needs fire and quick hands.', null, 210, ['char_kuey_teow'], 4, [6.6, 9], 5, two, 0.27],
    ['Rain in the Hills', 'Mist on the limestone hills. Curry weather.', 'rain', 215, ['mi_kari', 'cham'], 4, [6.4, 8.8], 5, two, 0.28],
    ['The Office Crowd', 'Forty minutes for lunch and they all want nasi ayam.', null, 220, ['nasi_ayam', 'kopi_ais'], 5, [6.2, 8.6], 5, two, 0.3],
    ['Class of 1978 Reunion', 'One long table, everyone talking at once.', 'kenduri', 225, ['pau', 'mi_kari'], 5, [6.1, 8.4], 5, two, 0.3],
    ['The Food Columnist', 'She has written about every coffee shop in Ipoh. Today, yours.', 'critic', 230, ['char_kuey_teow', 'roti_bakar'], 5, [6, 8.2], 6, two, 0.32],
    ['Old Street Festival', 'The old street is closed to cars and full of people.', 'festival', 235, ['nasi_ayam', 'char_kuey_teow', 'kopi_ais'], 6, [5.8, 8], 6, three, 0.33],
  ],
  4: [
    ['First Stretch', 'Flour on your arms. Let the dough fly.', null, 220, ['roti_canai', 'teh_ais'], 4, [6.2, 8.6], 5, two, 0.28],
    ['Mix It, Flood It', 'Nasi kandar crowd. Everyone wants more gravy.', null, 225, ['nasi_kandar'], 4, [6, 8.3], 5, two, 0.3],
    ['Late Breakfast', 'Tosai for breakfast, even if it is almost noon.', null, 230, ['tosai', 'roti_telur'], 5, [5.8, 8], 5, two, 0.31],
    ['Football Night', 'Big match tonight. They order at kick-off and at half-time.', 'kenduri', 235, ['roti_canai', 'teh_ais'], 5, [5.6, 7.8], 6, two, 0.32],
    ['Midnight Hunger', 'Murtabak hour. Heavy, slow and worth it.', null, 240, ['murtabak'], 5, [5.5, 7.6], 6, two, 0.33],
    ['The Last Gas Cylinder', 'Two griddles, one cylinder. Do the sums.', 'gas', 245, ['roti_telur', 'nasi_kandar'], 5, [5.3, 7.4], 6, three, 0.34],
    ['Surprise Inspection', 'Clipboards at the busiest hour. Of course.', 'inspector', 250, ['tosai', 'murtabak'], 6, [5.2, 7.2], 6, three, 0.35],
    ['Malaysia Cup Final', 'Every table full, plastic stools down the road.', 'festival', 255, ['roti_canai', 'murtabak', 'teh_ais'], 6, [5, 7], 6, three, 0.36],
  ],
  5: [
    ['Sea Breeze', 'Evening tide, charcoal ready. The fish came in an hour ago.', null, 255, ['ikan_bakar'], 4, [5.4, 7.6], 5, two, 0.32],
    ['Sour and Spicy', 'Asam laksa in Penang. No pressure.', null, 260, ['asam_laksa', 'teh_ais'], 5, [5.2, 7.3], 6, two, 0.33],
    ['The Boats Are Back', 'Fresh squid straight off the boat.', null, 265, ['sotong_goreng_tepung', 'kangkung_belacan'], 5, [5, 7], 6, two, 0.34],
    ['Evening Storm', 'Waves over the wall. The dining room is packed and shivering.', 'rain', 270, ['asam_laksa', 'nasi_rendang'], 5, [4.7, 6.7], 6, three, 0.36],
    ["Grandmother's Birthday", 'Grandmother is eighty. She ordered for everyone.', 'kenduri', 280, ['nasi_rendang', 'ikan_bakar'], 6, [4.4, 6.4], 6, three, 0.37],
    ['The Officer Returns', 'Same clipboard, bigger kitchen.', 'inspector', 285, ['kangkung_belacan', 'sotong_goreng_tepung'], 6, [4.3, 6.3], 6, three, 0.38],
    ['Table Number Seven', 'The most feared palate in the country just sat down.', 'critic', 290, ['ikan_bakar', 'asam_laksa'], 6, [3.8, 5.8], 7, three, 0.4],
    ['A Night for Tok Wan', 'Every regular from every stall is here. So is Tok Wan.', 'festival', 300, ['ikan_bakar', 'nasi_rendang', 'teh_tarik'], 7, [3.5, 5.5], 7, three, 0.4],
  ],
};

export const DAYS = Object.entries(ROWS).flatMap(([venue, rows]) => rows.map(
  ([title, blurb, twist, duration, required, slots, spawn, maxTickets, rushes, modChance], i) => ({
    id: `v${venue}d${i + 1}`, venue: +venue, n: i + 1, title, blurb, twist, duration, required, slots, spawn, maxTickets, rushes, modChance,
    ...(venue === '1' && i === 0 && { tutorial: true }),
  })));

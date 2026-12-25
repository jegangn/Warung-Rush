export const CUSTOMERS = [
  'Makcik Ros', 'Uncle Lim', 'Pak Samad', 'Aunty Chong', 'Priya', 'Raju', 'Mei Ling', 'Hafiz', 'Siti', 'Amir', 'Ah Kow', 'Tok Wan',
  'Kak Long', 'Abang Din', 'Cikgu Aminah', 'Uncle Muthu', 'Aunty Devi', 'Wei Jie', 'Farah', 'Pak Mat', 'Kavitha', 'Ah Seng', 'Nurul',
  'Encik Razak', 'Puan Salmah', 'Suresh', 'Xin Yi', 'Jelani', 'Anak Tok Ketua', 'Gurdeep',
];

// What each customer looks like. Colours are [r,g,b]. Read by js/art/painters/people.js.
// sex 'f' | 'm'      age 0 young .. 1 very old
// skin               w face width (1 = average)   jaw 0 pointed .. 1 square   len extra chin length (-1.5 .. 2)
// hat                'tudung' | 'songkok' | 'kopiah' | 'turban' | 'cap', with hatC; tudung also has wrap 'bawal' | 'shawl' | 'instant'
// hair               'side' | 'crew' | 'quiff' | 'fringe' | 'curly' | 'receding' | 'bald' | 'bob' | 'long' | 'bun' | 'pony' | 'perm', with hairC
// top                'tee' | 'polo' | 'shirt' | 'melayu' | 'kurta' | 'saree' | 'uniform' | 'blazer' | 'kurung', with topC, trim, pattern
// glasses 'round' | 'square'   moustache true | 'thick'   beard ('stubble' | 'goatee' | 'short' | 'full') with beardC   earrings, bindi, jasmine, lip, tie
const BLACK = [34, 28, 28], BROWN = [62, 40, 30], GREY = [136, 134, 134], WHITE = [222, 220, 214];
const GOLD = [214, 164, 62], PEARL = [240, 234, 224];

export const LOOKS = {
  'Makcik Ros': { sex: 'f', age: 0.75, skin: [198, 146, 108], w: 1.08, jaw: 0.7, hat: 'tudung', wrap: 'bawal', hatC: [122, 58, 104], hatPattern: 'floral', trim: [236, 186, 206], top: 'kurung', topC: [92, 46, 84] },
  'Uncle Lim': { sex: 'm', age: 0.8, skin: [226, 182, 146], w: 0.95, jaw: 0.45, len: 1, hair: 'receding', hairC: WHITE, glasses: 'square', glassC: [92, 64, 40], top: 'shirt', topC: [196, 184, 156], pattern: 'check', trim: [120, 104, 78] },
  'Pak Samad': { sex: 'm', age: 0.72, skin: [172, 120, 84], w: 1, jaw: 0.6, hat: 'songkok', hatC: [30, 28, 34], hair: 'crew', hairC: GREY, moustache: true, beardC: [168, 164, 160], top: 'melayu', topC: [44, 116, 104], trim: GOLD },
  'Aunty Chong': { sex: 'f', age: 0.65, skin: [234, 192, 158], w: 1.04, jaw: 0.6, hair: 'perm', hairC: [74, 44, 34], lip: [186, 48, 62], earrings: PEARL, top: 'polo', topC: [176, 60, 88], pattern: 'floral', trim: [250, 214, 190] },
  'Priya': { sex: 'f', age: 0.22, skin: [164, 108, 72], w: 0.95, jaw: 0.25, hair: 'long', hairC: BLACK, bindi: [170, 24, 50], earrings: GOLD, lip: [168, 56, 66], top: 'kurta', topC: [196, 46, 112], trim: GOLD },
  'Raju': { sex: 'm', age: 0.32, skin: [132, 84, 56], w: 0.98, jaw: 0.6, hair: 'curly', hairC: BLACK, moustache: true, beardC: BLACK, top: 'tee', topC: [212, 154, 48], trim: [120, 74, 20] },
  'Mei Ling': { sex: 'f', age: 0.25, skin: [242, 204, 174], w: 0.98, jaw: 0.3, hair: 'bob', hairC: [40, 28, 28], lip: [204, 84, 84], top: 'shirt', topC: [150, 204, 186], trim: [255, 255, 255] },
  'Hafiz': { sex: 'm', age: 0.28, skin: [196, 144, 104], w: 0.97, jaw: 0.6, hair: 'quiff', hairC: BLACK, beard: 'goatee', beardC: BLACK, top: 'tee', topC: [42, 62, 104], trim: [220, 226, 236] },
  'Siti': { sex: 'f', age: 0.3, skin: [212, 160, 122], w: 0.96, jaw: 0.3, hat: 'tudung', wrap: 'shawl', hatC: [214, 146, 150], lip: [186, 76, 82], top: 'kurung', topC: [132, 78, 92] },
  'Amir': { sex: 'm', age: 0.22, skin: [188, 136, 98], w: 0.96, jaw: 0.5, hat: 'cap', hatC: [184, 40, 36], trim: [244, 240, 230], hair: 'crew', hairC: BLACK, top: 'tee', topC: [142, 148, 154] },
  'Ah Kow': { sex: 'm', age: 0.6, skin: [214, 164, 124], w: 1.03, jaw: 0.85, hair: 'crew', hairC: GREY, top: 'polo', topC: [206, 108, 42], pattern: 'stripe', trim: [250, 232, 206] },
  'Tok Wan': { sex: 'm', age: 1, skin: [178, 128, 94], w: 0.94, jaw: 0.35, len: 1, hat: 'kopiah', hatC: [240, 236, 224], hair: 'crew', hairC: WHITE, moustache: true, beard: 'short', beardC: WHITE, top: 'melayu', topC: [214, 200, 168], trim: [142, 116, 74] },
  'Kak Long': { sex: 'f', age: 0.48, skin: [202, 150, 110], w: 1.1, jaw: 0.6, hat: 'tudung', wrap: 'shawl', hatC: [212, 160, 52], lip: [170, 62, 58], top: 'kurung', topC: [70, 92, 72] },
  'Abang Din': { sex: 'm', age: 0.45, skin: [170, 116, 78], w: 1.12, jaw: 0.9, hair: 'crew', hairC: BLACK, moustache: 'thick', beardC: BLACK, top: 'tee', topC: [50, 98, 66], trim: [230, 224, 200] },
  'Cikgu Aminah': { sex: 'f', age: 0.5, skin: [214, 164, 126], w: 0.98, jaw: 0.4, hat: 'tudung', wrap: 'instant', hatC: [46, 66, 118], glasses: 'square', glassC: [120, 34, 44], lip: [176, 72, 76], top: 'kurung', topC: [112, 136, 184] },
  'Uncle Muthu': { sex: 'm', age: 0.78, skin: [118, 76, 52], w: 1.02, jaw: 0.6, hair: 'bald', hairC: [204, 202, 198], moustache: 'thick', beardC: [214, 212, 208], top: 'shirt', topC: [226, 226, 218], pattern: 'stripe', trim: [120, 150, 190] },
  'Aunty Devi': { sex: 'f', age: 0.65, skin: [146, 96, 66], w: 1.06, jaw: 0.6, hair: 'bun', hairC: [86, 78, 76], bindi: [176, 26, 34], earrings: GOLD, top: 'saree', topC: [28, 118, 78], trim: GOLD },
  'Wei Jie': { sex: 'm', age: 0.2, skin: [238, 196, 164], w: 0.95, jaw: 0.45, hair: 'fringe', hairC: BLACK, glasses: 'round', glassC: [28, 28, 32], top: 'tee', topC: [104, 88, 150], trim: [228, 222, 244] },
  'Farah': { sex: 'f', age: 0.25, skin: [226, 178, 142], w: 0.95, jaw: 0.25, hat: 'tudung', wrap: 'shawl', hatC: [30, 122, 98], lip: [190, 62, 74], top: 'kurung', topC: [214, 200, 170] },
  'Pak Mat': { sex: 'm', age: 0.7, skin: [184, 132, 94], w: 1.06, jaw: 0.7, hat: 'kopiah', hatC: [92, 70, 56], hair: 'crew', hairC: GREY, beard: 'goatee', moustache: true, beardC: [150, 146, 142], top: 'shirt', topC: [44, 84, 128], pattern: 'batik', trim: [224, 190, 120] },
  'Kavitha': { sex: 'f', age: 0.35, skin: [126, 80, 54], w: 0.98, jaw: 0.35, hair: 'bun', hairC: BLACK, jasmine: true, bindi: [190, 30, 40], earrings: GOLD, lip: [160, 48, 58], top: 'saree', topC: [122, 58, 150], trim: [240, 146, 48] },
  'Ah Seng': { sex: 'm', age: 0.5, skin: [230, 184, 148], w: 1.13, jaw: 0.8, hair: 'receding', hairC: [44, 38, 38], top: 'polo', topC: [66, 126, 166], trim: [240, 244, 246] },
  'Nurul': { sex: 'f', age: 0.18, skin: [206, 154, 116], w: 1, jaw: 0.35, hat: 'tudung', wrap: 'instant', hatC: [150, 192, 222], glasses: 'round', glassC: [150, 108, 60], top: 'kurung', topC: [238, 232, 224] },
  'Encik Razak': { sex: 'm', age: 0.5, skin: [204, 152, 114], w: 1, jaw: 0.7, hair: 'side', hairC: [70, 64, 64], glasses: 'square', glassC: [40, 42, 48], top: 'shirt', topC: [184, 206, 228], tie: [122, 30, 44], trim: [255, 255, 255] },
  'Puan Salmah': { sex: 'f', age: 0.6, skin: [222, 174, 138], w: 1.03, jaw: 0.5, hat: 'tudung', wrap: 'bawal', hatC: [148, 40, 48], brooch: true, lip: [168, 44, 52], top: 'kurung', topC: [96, 30, 38] },
  'Suresh': { sex: 'm', age: 0.38, skin: [146, 96, 64], w: 1, jaw: 0.7, hair: 'side', hairC: BLACK, moustache: true, beard: 'short', beardC: BLACK, top: 'shirt', topC: [226, 178, 172], trim: [255, 255, 255] },
  'Xin Yi': { sex: 'f', age: 0.18, skin: [244, 208, 180], w: 0.95, jaw: 0.25, hair: 'pony', hairC: BROWN, earrings: PEARL, lip: [214, 98, 96], top: 'tee', topC: [240, 204, 92], trim: [255, 248, 224] },
  'Jelani': { sex: 'm', age: 0.38, skin: [154, 104, 72], w: 1.04, jaw: 0.75, hair: 'side', hairC: BLACK, beard: 'stubble', beardC: BLACK, top: 'polo', topC: [232, 190, 40], pattern: 'jersey', trim: [30, 30, 34] },
  'Anak Tok Ketua': { sex: 'm', age: 0.05, skin: [200, 148, 108], w: 0.98, jaw: 0.3, len: -1, hair: 'fringe', hairC: BROWN, top: 'uniform', topC: [242, 243, 240], tie: [30, 54, 104], trim: [30, 54, 104] },
  'Gurdeep': { sex: 'm', age: 0.42, skin: [196, 144, 106], w: 1.03, jaw: 0.7, hat: 'turban', hatC: [224, 122, 34], moustache: true, beard: 'full', beardC: [40, 32, 30], top: 'shirt', topC: [62, 74, 92], trim: [160, 170, 186] },
  critic: { sex: 'm', age: 0.55, skin: [222, 176, 142], w: 0.95, jaw: 0.55, len: 1, hair: 'quiff', hairC: [168, 168, 172], glasses: 'round', glassC: [196, 158, 76], beard: 'goatee', moustache: true, beardC: [150, 148, 150], top: 'blazer', topC: [40, 38, 46], trim: [138, 28, 46] },
};

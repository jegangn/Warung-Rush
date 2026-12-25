// Kitchen sound engine. Recordings (audio/*.mp3, see CREDITS.md) load in the background after the first tap.
// Until one is decoded, or if it never is, the synthesised version of that sound plays instead.
// Synthesised loops are looping noise/texture buffers of unrelated lengths, so they need no timers and never audibly repeat.

const MUSIC_GAIN = 0.12;
const MAX_VOICES = 48;
const REPEAT_GAP_MS = 25; // the same one-shot twice within this gap is only louder, not richer
const FADE_TAU = 0.05; // exponential fade: 95 % of the way after 150 ms

const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
const num = (x, dflt, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt);

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- buffers

// Scatters `count` grains over a buffer, wrapping at the end so it loops without a seam.
// grain(sampleRate) returns { n: length in samples, f: sample index -> value }.
function scatter(data, sr, count, grain) {
  const len = data.length;
  let centre = 0;
  for (let k = 0; k < count; k++) {
    // about half of the grains bunch up behind an earlier one: real spatter comes in bursts
    const start = Math.floor(Math.random() < 0.5 ? centre + rnd(0, 0.06) * sr : (centre = Math.random() * len));
    const { n, f } = grain(sr);
    for (let i = 0; i < n; i++) data[(start + i) % len] += f(i);
  }
}

const pop = (loMs, hiMs) => (sr) => {
  const tau = (rnd(loMs, hiMs) / 1000) * sr;
  const amp = 0.08 + 0.9 * Math.random() ** 4;
  return { n: tau * 5, f: (i) => amp * Math.exp(-i / tau) * (Math.random() * 2 - 1) };
};

const bubble = (loHz, hiHz) => (sr) => {
  const f0 = rnd(loHz, hiHz);
  const tau = 5 / f0;
  const amp = 0.1 + 0.5 * Math.random() ** 2;
  return {
    n: tau * 5 * sr,
    f: (i) => {
      const t = i / sr;
      return amp * Math.min(1, t * f0) * Math.exp(-t / tau) * Math.sin(2 * Math.PI * f0 * t * (1 + t / tau / 12));
    },
  };
};

const flare = (sr) => {
  const tau = rnd(0.12, 0.35) * sr;
  const amp = rnd(0.4, 1);
  return { n: tau * 5, f: (i) => amp * Math.min(1, i / (0.02 * sr)) * Math.exp(-i / tau) };
};

// name: [seconds, fill(data, sampleRate)]
const BUFFERS = {
  white: [2.9, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }],
  crackle: [5.3, (d, sr) => scatter(d, sr, 420, pop(0.3, 2.5))],
  fizz: [4.7, (d, sr) => scatter(d, sr, 520, bubble(350, 1500))],
  bubbles: [6.1, (d, sr) => scatter(d, sr, 95, bubble(130, 420))],
  flares: [11.3, (d, sr) => scatter(d, sr, 7, flare)],
  // smooth random curve in -1..1, ten points a second: a modulation signal
  wander: [9.7, (d) => {
    const pts = Array.from({ length: 97 }, () => rnd(-1, 1));
    for (let i = 0; i < d.length; i++) {
      const x = (i / d.length) * pts.length;
      const a = Math.floor(x);
      const s = (1 - Math.cos((x - a) * Math.PI)) / 2;
      d[i] = pts[a] * (1 - s) + pts[(a + 1) % pts.length] * s;
    }
  }],
};

// ---------------------------------------------------------------- loops
// r.layer(buffer, playbackRate, gain, [[filterType, Hz, Q], ...], [modBuffer, modRate, modDepth]?)

const LOOPS = {
  __proto__: null,
  sizzle(r) {
    r.layer('white', 1, 0.08, [['highpass', 3000, 0.5], ['lowpass', 9000, 0.5]], ['wander', 1.3, 0.035]);
    r.layer('crackle', 1, 1.1, [['bandpass', 5200, 0.5]]);
    r.layer('crackle', 0.71, 0.7, [['highpass', 3000, 0.5]]);
  },
  fry(r) {
    r.layer('white', 1, 0.16, [['bandpass', 1500, 0.6]], ['wander', 3.5, 0.13]);
    r.layer('fizz', 1, 0.28, [['lowpass', 2600, 0.5]]);
    r.layer('fizz', 1.37, 0.2, [['lowpass', 3200, 0.5]]);
    r.layer('crackle', 0.6, 0.35, [['bandpass', 2600, 0.6]]);
  },
  boil(r) {
    r.layer('bubbles', 1, 0.36, [['lowpass', 900, 0.5]]);
    r.layer('bubbles', 0.67, 0.4, [['lowpass', 700, 0.5]]);
    r.layer('white', 1, 0.16, [['lowpass', 260, 0.5]], ['wander', 0.8, 0.09]);
  },
  grill(r) {
    r.layer('white', 1, 0.045, [['highpass', 2200, 0.5], ['lowpass', 7000, 0.5]], ['wander', 0.5, 0.015]);
    r.layer('white', 0.9, 0, [['bandpass', 3600, 0.7]], ['flares', 1, 0.3]);
    r.layer('crackle', 0.8, 0.35, [['bandpass', 3800, 0.5]]);
  },
  rain(r) {
    r.layer('white', 1, 0.09, [['highpass', 350, 0.5], ['lowpass', 6500, 0.4]], ['wander', 0.12, 0.025]);
    r.layer('crackle', 0.45, 0.5, [['bandpass', 1900, 0.6]]);
    r.layer('crackle', 0.62, 0.4, [['bandpass', 3000, 0.6]]);
  },
  crowd(r) {
    r.layer('white', 1, 0.1, [['bandpass', 480, 0.8], ['lowpass', 1400, 0.5]], ['wander', 0.1, 0.05]);
    // buzzing "throats" with wandering pitch, vowel and loudness: voices without words
    for (const [hz, vowel, speed] of [[104, 420, 0.7], [122, 560, 0.85], [139, 480, 0.62], [186, 640, 0.93], [214, 720, 0.78]]) {
      const osc = r.osc('sawtooth', hz);
      r.mod(osc.frequency, 'wander', speed * 0.4, hz * 0.12);
      const f = r.filter('bandpass', vowel, 2.5);
      r.mod(f.frequency, 'wander', speed * 0.6, vowel * 0.4);
      const g = r.gain(0.03);
      r.mod(g.gain, 'wander', speed, 0.06);
      osc.connect(f).connect(r.filter('lowpass', 1300, 0.5, g));
    }
  },
  fan(r) {
    r.osc('triangle', 98).connect(r.gain(0.09));
    r.osc('sine', 147.5).connect(r.gain(0.035));
    r.layer('white', 1, 0.13, [['lowpass', 520, 0.5]], ['wander', 0.6, 0.02]);
  },
};

// ---------------------------------------------------------------- one-shots
// v.tone(at, dur, peak, Hz, { to, type, attack })
// v.noise(at, dur, peak, Hz, { to, type, q, attack, hold, buf })   hold = share of dur kept at full level
// Times are seconds at the default length; opts.duration stretches the whole sound.

const HIGH = { type: 'highpass', q: 0.5 };
const LOW = { type: 'lowpass', q: 0.5 };

function bell(v, at = 0, peak = 0.3, hz = 1870) {
  v.noise(at, 0.012, peak, 6000);
  v.tone(at, 1.2, peak, hz);
  v.tone(at, 1.1, peak * 0.4, hz * 1.003);
  v.tone(at, 0.6, peak * 0.45, hz * 2.76);
}
function spatter(v, at, dur, peak) {
  v.noise(at, dur, peak * 0.5, 4200, { ...HIGH, attack: 0.012, hold: 0.15 });
  v.noise(at, dur, peak * 2.4, 5000, { q: 0.5, buf: 'crackle', hold: 0.4 });
}
function thud(v, at, peak, hz, dur = 0.16) {
  v.tone(at, dur, peak, hz, { to: hz * 0.55 });
  v.noise(at, dur * 0.35, peak * 0.6, hz * 5, LOW);
}
function clank(v, at, peak, hz, dur = 0.25) {
  v.noise(at, 0.01, peak, 3500);
  for (const [ratio, a] of [[1, 1], [1.58, 0.7], [2.41, 0.5], [3.73, 0.3]]) v.tone(at, dur / Math.sqrt(ratio), peak * a * 0.5, hz * ratio);
}

// name: [default seconds, gain, build(v)]
const SHOTS = {
  __proto__: null,
  tap: [0.05, 3, (v) => { v.tone(0, 0.045, 0.22, 780, { to: 520 }); v.noise(0, 0.012, 0.25, 2200); }],
  wrong: [0.2, 2, (v) => thud(v, 0, 0.5, 120, 0.2)],
  add: [0.12, 2.6, (v) => { v.tone(0, 0.09, 0.3, 260, { to: 150 }); v.noise(0, 0.1, 0.3, 1300, { q: 0.7 }); }],
  chop: [0.1, 2.6, (v) => { v.noise(0, 0.014, 0.6, 4200, { q: 0.7 }); v.tone(0.004, 0.085, 0.42, 330, { to: 210 }); v.tone(0.004, 0.05, 0.15, 890); }],
  pour: [0.4, 1, (v) => {
    v.noise(0, 0.4, 0.5, 700, { to: 1500, q: 1.4, attack: 0.05, hold: 0.7 });
    v.noise(0, 0.4, 0.7, 1100, { to: 1700, q: 0.5, attack: 0.04, hold: 0.7, buf: 'fizz' });
  }],
  tarik: [0.9, 1, (v) => {
    v.noise(0, 0.9, 0.6, 500, { to: 2600, q: 1.8, attack: 0.18, hold: 0.55 });
    v.noise(0.05, 0.8, 0.12, 3000, { to: 6000, q: 0.6, attack: 0.25, hold: 0.5 });
  }],
  toss: [0.6, 1, (v) => {
    v.noise(0, 0.17, 0.5, 1500, { to: 3400, q: 2.5, attack: 0.03, hold: 0.4 });
    v.tone(0.02, 0.2, 0.05, 1230);
    v.tone(0.02, 0.16, 0.04, 1975);
    spatter(v, 0.16, 0.44, 0.35);
  }],
  flip: [0.42, 1.5, (v) => { thud(v, 0, 0.35, 190, 0.09); v.noise(0, 0.035, 0.6, 1700, { q: 0.6 }); spatter(v, 0.03, 0.39, 0.3); }],
  sizzle_in: [0.9, 1, (v) => { v.noise(0, 0.07, 0.4, 1800, { q: 0.6 }); spatter(v, 0.01, 0.89, 0.5); }],
  pull: [0.35, 1.2, (v) => {
    v.noise(0, 0.24, 0.6, 2300, { to: 3700, q: 5, attack: 0.05, hold: 0.5 });
    v.noise(0, 0.24, 0.3, 5200, { to: 6300, q: 6, attack: 0.05, hold: 0.5 });
    clank(v, 0.2, 0.14, 1150, 0.15);
  }],
  burnt: [0.8, 1, (v) => { v.noise(0, 0.8, 0.45, 1500, { to: 600, q: 0.6, attack: 0.06, hold: 0.3 }); v.noise(0, 0.6, 0.5, 1800, { buf: 'crackle', hold: 0.3 }); }],
  bell: [1.2, 1, (v) => bell(v)],
  docket: [0.42, 1.5, (v) => {
    for (let i = 0; i < 14; i++) v.noise(i * 0.026, 0.014, i % 5 === 4 ? 0.16 : 0.32, 2700, { q: 2 });
    v.noise(0, 0.37, 0.05, 900, { q: 2, hold: 0.9 });
    v.noise(0.38, 0.04, 0.3, 4500, { q: 0.6 });
  }],
  serve_sempurna: [1.6, 1, (v) => {
    bell(v, 0, 0.24);
    [587, 740, 880].forEach((hz, i) => { v.tone(0.12 + i * 0.09, 1.1, 0.12, hz, { attack: 0.006 }); v.tone(0.12 + i * 0.09, 0.5, 0.03, hz * 3); });
  }],
  serve_sedap: [1, 1, (v) => { bell(v, 0, 0.16); v.tone(0.1, 0.8, 0.11, 587, { attack: 0.006 }); }],
  serve_bolehlah: [0.4, 3, (v) => { clank(v, 0, 0.12, 1050, 0.3); thud(v, 0, 0.2, 210, 0.1); }],
  serve_gagal: [0.18, 2.4, (v) => { thud(v, 0, 0.45, 165, 0.14); v.noise(0, 0.05, 0.3, 700, { q: 0.8 }); }],
  expire: [0.6, 1, (v) => {
    v.noise(0, 0.22, 0.4, 2200, { to: 5000, q: 0.8, attack: 0.03, hold: 0.7 });
    v.noise(0, 0.22, 1, 3500, { q: 0.5, buf: 'crackle', hold: 0.8 });
    v.tone(0.16, 0.44, 0.22, 175, { to: 130, attack: 0.02 });
  }],
  coin: [0.45, 1.5, (v) => { for (const [at, a] of [[0, 1], [0.075, 0.7], [0.13, 0.35]]) { v.tone(at, 0.3, 0.12 * a, 3150); v.tone(at, 0.2, 0.09 * a, 5230); v.noise(at, 0.006, 0.2 * a, 7000); } }],
  buy: [0.9, 1, (v) => {
    clank(v, 0, 0.2, 700, 0.08);
    v.noise(0.06, 0.2, 0.3, 900, { to: 1600, q: 1.5, attack: 0.03, hold: 0.6 });
    thud(v, 0.27, 0.35, 150, 0.12);
    bell(v, 0.28, 0.1, 2350);
    clank(v, 0.3, 0.08, 3100, 0.2);
  }],
  wash: [0.8, 1, (v) => {
    v.noise(0, 0.5, 0.5, 2600, { to: 900, q: 0.6, attack: 0.03, hold: 0.25 });
    v.noise(0.1, 0.7, 0.9, 1300, { q: 0.5, buf: 'fizz', hold: 0.4 });
    v.noise(0.25, 0.45, 0.2, 1800, { to: 3000, q: 0.8, attack: 0.1 });
  }],
  gas: [0.9, 1, (v) => { clank(v, 0, 0.3, 420, 0.35); clank(v, 0.12, 0.14, 560, 0.2); v.noise(0.18, 0.7, 0.22, 4000, { ...HIGH, attack: 0.06, hold: 0.5 }); }],
  bin: [0.35, 2, (v) => { thud(v, 0, 0.45, 105, 0.2); clank(v, 0.005, 0.08, 310, 0.18); thud(v, 0.13, 0.15, 120, 0.12); }],
  rush: [1.6, 1, (v) => { for (const at of [0, 0.2, 0.4]) bell(v, at, 0.24, 2090); }],
  medal: [1.4, 1, (v) => { thud(v, 0, 0.55, 110, 0.2); v.noise(0, 0.03, 0.4, 1200); bell(v, 0.05, 0.13, 1320); }],
  page: [0.28, 1.5, (v) => { v.noise(0, 0.2, 0.3, 1800, { to: 5200, q: 0.8, attack: 0.09 }); v.noise(0.17, 0.09, 0.3, 2600, { q: 0.6, attack: 0.008 }); }],
  ignite: [0.8, 1, (v) => {
    for (const at of [0, 0.07]) v.noise(at, 0.01, 0.3, 5000);
    v.noise(0.12, 0.65, 1, 180, { to: 520, q: 0.6, type: 'lowpass', attack: 0.07, hold: 0.15 });
    v.noise(0.12, 0.4, 0.25, 900, { to: 1700, q: 0.7, attack: 0.05 });
  }],
};

// ---------------------------------------------------------------- recordings

// loops: file name = loop name -> gain at level 1
const LOOP_GAIN = { __proto__: null, sizzle: 1.3, fry: 0.9, boil: 0.8, grill: 1, rain: 0.8, crowd: 0.55 };
const SAMPLES = [...Object.keys(LOOP_GAIN), 'chop', 'pour', 'bell', 'printer', 'dishes', 'ignite', 'coin', 'till', 'clank', 'lid', 'paper', 'tear'];
const OVERLAP = 0.8; // seconds of cross-fade between two passes of a loop
const FADE_IN = Float32Array.from({ length: 33 }, (_, i) => Math.sin((i / 32) * Math.PI / 2));
const FADE_OUT = FADE_IN.slice().reverse();

// a short piece from anywhere in the sizzle loop, shaped like food hitting hot oil
const burst = (v, at, dur, peak, opts) => v.clip('sizzle', at, { from: rnd(0, 7), dur, peak, attack: 0.008, hold: 0.12, ...opts });

// One-shots with a recording: name -> [files, default seconds, gain, build(v)], same shape as SHOTS.
// v.clip(file, at, { from, dur, peak, rate, attack, hold, filter: [type, Hz, to Hz, Q] })   without dur: to the end of the file
const REAL = {
  __proto__: null,
  chop: [['chop'], 0.24, 1, (v) => v.clip('chop', 0, { from: 0.35 * Math.floor(rnd(0, 3)), dur: 0.24 })], // three chops, 0.35 s apart
  pour: [['pour'], 0.4, 0.8, (v) => v.clip('pour', 0, { from: rnd(0, 1.2), dur: 0.4, attack: 0.05, hold: 0.7 })],
  tarik: [['pour'], 0.9, 1, (v) => v.clip('pour', 0, { from: rnd(0, 1.2), dur: 0.9, rate: 1.12, attack: 0.12, hold: 0.65, filter: ['lowpass', 900, 7000, 0.8] })],
  toss: [['sizzle'], 0.6, 1, (v) => { v.noise(0, 0.17, 0.35, 1500, { to: 3400, q: 2.5, attack: 0.03, hold: 0.4 }); burst(v, 0.1, 0.5, 2.6); }],
  flip: [['sizzle'], 0.42, 1, (v) => { thud(v, 0, 0.5, 190, 0.09); v.noise(0, 0.035, 0.7, 1700, { q: 0.6 }); burst(v, 0.02, 0.4, 2.6); }],
  sizzle_in: [['sizzle'], 0.6, 1, (v) => { v.noise(0, 0.05, 0.3, 1800, { q: 0.6 }); burst(v, 0, 0.6, 3.4, { hold: 0.2 }); }],
  pull: [['lid'], 0.35, 0.5, (v) => v.clip('lid', 0, { rate: rnd(0.75, 1) })],
  burnt: [['sizzle'], 0.8, 1, (v) => burst(v, 0, 0.8, 3.5, { rate: 0.5, attack: 0.05, hold: 0.3, filter: ['lowpass', 2200, 900, 0.5] })],
  bell: [['bell'], 2.9, 0.8, (v) => v.clip('bell', 0)],
  rush: [['bell'], 2.9, 0.8, (v) => { v.clip('bell', 0, { dur: 0.24 }); v.clip('bell', 0.2, { dur: 0.24 }); v.clip('bell', 0.4); }],
  docket: [['printer'], 1.06, 0.7, (v) => v.clip('printer', 0)],
  serve_sempurna: [['bell', 'lid'], 2.9, 0.9, (v) => { v.clip('lid', 0, { peak: 0.5 }); v.clip('bell', 0.09); }],
  serve_sedap: [['bell', 'lid'], 2.9, 0.55, (v) => { v.clip('lid', 0, { peak: 0.8 }); v.clip('bell', 0.09, { filter: ['lowpass', 5000] }); }],
  serve_bolehlah: [['bell', 'lid'], 2.9, 0.4, (v) => { v.clip('lid', 0); v.clip('bell', 0.09, { peak: 0.8, dur: 1.2, filter: ['lowpass', 2600] }); }],
  serve_gagal: [['clank'], 0.72, 0.9, (v) => v.clip('clank', 0, { rate: 0.85, filter: ['lowpass', 900] })],
  expire: [['tear'], 0.6, 0.8, (v) => { v.clip('tear', 0, { rate: 0.8 }); v.tone(0.16, 0.44, 0.22, 175, { to: 130, attack: 0.02 }); }],
  coin: [['coin'], 0.36, 0.9, (v) => v.clip('coin', 0)],
  buy: [['till'], 0.9, 0.7, (v) => v.clip('till', 0)],
  wash: [['dishes', 'pour'], 1.3, 0.8, (v) => { v.clip('dishes', 0); v.clip('pour', 0, { from: rnd(0, 1.2), dur: 1.3, peak: 0.35, attack: 0.1, hold: 0.6 }); }],
  gas: [['clank'], 0.9, 0.8, (v) => { v.clip('clank', 0); v.noise(0.2, 0.5, 0.2, 4000, { ...HIGH, attack: 0.05, hold: 0.4 }); }],
  page: [['paper'], 0.82, 0.6, (v) => v.clip('paper', 0)],
  ignite: [['ignite'], 1.3, 0.5, (v) => v.clip('ignite', 0)],
};

// ---------------------------------------------------------------- engine

// folder: where the recordings are, relative to the page
export function createAudio(folder = 'audio/') {
  const vol = { sfx: 1, music: 1 };
  const voices = new Set();
  const loops = new Map(); // name -> { rack, level, timer }
  const lastPlayed = new Map();
  const warned = new Set();
  const cache = {};
  const samples = new Map(); // name -> { buffer, start: seconds of silence the MP3 encoder left in front }
  let ctx = null;
  let bus = null;
  let song = null;
  let unlockedAt = 0;
  let loading = false;

  function warnUnknown(kind, name) {
    const key = `${kind} "${String(name)}"`;
    if (warned.has(key)) return;
    warned.add(key);
    console.warn(`audio: unknown ${key}`);
  }

  function buffer(name) {
    if (!cache[name]) {
      const [secs, fill] = BUFFERS[name];
      const b = ctx.createBuffer(1, Math.floor(secs * ctx.sampleRate), ctx.sampleRate);
      fill(b.getChannelData(0), ctx.sampleRate);
      cache[name] = b;
    }
    return cache[name];
  }

  async function loadSample(name) {
    try {
      const res = await fetch(`${folder}${name}.mp3`);
      if (!res.ok) return;
      const data = await res.arrayBuffer();
      // old Safari has only the callbacks and returns nothing
      const buffer = await new Promise((ok, no) => { ctx.decodeAudioData(data, ok, no)?.catch?.(no); });
      const start = Math.max(0, buffer.getChannelData(0).findIndex((x) => Math.abs(x) > 0.01)) / buffer.sampleRate;
      samples.set(name, { buffer, start });
      const l = loops.get(name);
      if (l?.level) { // the synthesised version is playing: cross over to the recording
        const old = l.rack;
        l.rack = makeLoop(name);
        for (const [rack, level] of [[old, 0], [l.rack, l.level]]) rack.out.gain.setTargetAtTime(level, ctx.currentTime, FADE_TAU);
        setTimeout(old.free, 400);
      }
    } catch { /* offline or damaged: the synthesised version stays */ }
  }

  function loadSamples() {
    if (loading) return;
    loading = true;
    const todo = SAMPLES.filter((name) => !samples.has(name));
    const worker = async () => { while (todo.length) await loadSample(todo.shift()); };
    Promise.all([worker(), worker(), worker()]).then(() => { loading = false; });
  }

  const hz = (f) => Math.min(Math.max(f, 10), ctx.sampleRate * 0.45);

  // A group of nodes behind one gain, freed together.
  function makeRack(dest, level) {
    const out = ctx.createGain();
    out.gain.value = level;
    out.connect(dest);
    const nodes = new Set([out]);
    const sources = new Set();
    const keep = (n) => { nodes.add(n); return n; };
    const r = {
      out, dest, sources,
      gain(value, to = out) { const g = keep(ctx.createGain()); g.gain.value = value; g.connect(to); return g; },
      filter(type, freq, q, to) {
        const f = keep(ctx.createBiquadFilter());
        f.type = type; f.frequency.value = hz(freq); f.Q.value = q;
        if (to) f.connect(to);
        return f;
      },
      source(name, rate) {
        const s = keep(ctx.createBufferSource());
        s.buffer = buffer(name); s.loop = true; s.playbackRate.value = rate;
        sources.add(s);
        return s;
      },
      // endless sources, for loops
      run(name, rate) { const s = r.source(name, rate); s.start(0, Math.random() * s.buffer.duration); return s; },
      osc(type, freq) { const o = keep(ctx.createOscillator()); o.type = type; o.frequency.value = freq; sources.add(o); o.start(); return o; },
      mod(param, name, rate, depth) { const g = keep(ctx.createGain()); g.gain.value = depth; r.run(name, rate).connect(g).connect(param); },
      layer(name, rate, level, filters, mod) {
        const g = r.gain(level);
        if (mod) r.mod(g.gain, ...mod);
        let n = r.run(name, rate);
        for (const [type, freq, q] of filters) n = n.connect(r.filter(type, freq, q));
        n.connect(g);
      },
      // A recording without end: passes from a random point to the end of the file, each cross-faded into the next.
      // Two are always scheduled and the end of one adds another, so there is no timer to starve.
      recording(buf, level) {
        let next = ctx.currentTime;
        const pass = (first) => {
          const from = rnd(0.05, buf.duration * 0.3);
          const dur = buf.duration - from - 0.05;
          const s = keep(ctx.createBufferSource());
          const g = r.gain(level);
          s.buffer = buf;
          sources.add(s);
          const t = Math.max(next, ctx.currentTime);
          if (!first) g.gain.setValueCurveAtTime(FADE_IN.map((x) => x * level), t, OVERLAP);
          g.gain.setValueCurveAtTime(FADE_OUT.map((x) => x * level), t + dur - OVERLAP, OVERLAP);
          s.connect(g);
          s.start(t, from, dur);
          s.onended = () => {
            sources.delete(s);
            for (const n of [s, g]) { n.disconnect(); nodes.delete(n); }
            pass();
          };
          next = t + dur - OVERLAP;
        };
        pass(true);
        pass();
      },
      free() {
        for (const s of sources) { s.onended = null; try { s.stop(); } catch { /* already stopped */ } s.disconnect(); }
        for (const n of nodes) n.disconnect();
      },
    };
    return r;
  }

  // One sound event: a rack whose sources have scheduled ends; it frees itself after the last one.
  function makeVoice(dest, level, t0, rate = 1, stretch = 1) {
    const r = makeRack(dest, level);
    let live = 0;
    const v = { dest, out: r.out, end() { if (voices.delete(v)) r.free(); } };
    voices.add(v);

    function schedule(src, first, at, dur, peak, attack, hold, from) {
      const t = t0 + at * stretch;
      const d = dur * stretch;
      const a = Math.min(attack, d / 2);
      const g = r.gain(0);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      if (hold) g.gain.setValueAtTime(peak, t + Math.max(a, d * hold));
      g.gain.exponentialRampToValueAtTime(peak * 0.001, t + d);
      first.connect(g);
      live++;
      src.onended = () => { if (--live === 0) v.end(); };
      if (src.buffer) src.start(t, from ?? Math.random() * src.buffer.duration);
      else src.start(t);
      src.stop(t + d + 0.01);
    }
    function sweep(param, from, to, at, dur) {
      const t = t0 + at * stretch;
      param.setValueAtTime(hz(from * rate), t);
      if (to) param.exponentialRampToValueAtTime(hz(to * rate), t + dur * stretch);
    }

    v.tone = (at, dur, peak, freq, { to, type = 'sine', attack = 0.002 } = {}) => {
      const o = ctx.createOscillator();
      o.type = type;
      r.sources.add(o);
      sweep(o.frequency, freq, to, at, dur);
      schedule(o, o, at, dur, peak, attack, 0);
    };
    v.noise = (at, dur, peak, freq, { to, type = 'bandpass', q = 1, attack = 0.002, hold = 0, buf = 'white' } = {}) => {
      const s = r.source(buf, 1);
      const f = r.filter(type, freq, q);
      sweep(f.frequency, freq, to, at, dur);
      schedule(s, s.connect(f), at, dur, peak, attack, hold);
    };
    v.clip = (name, at, { from = 0, dur, peak = 1, rate: speed = 1, attack = 0.002, hold = 0.9, filter } = {}) => {
      const { buffer: buf, start } = samples.get(name);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = speed * rate;
      r.sources.add(s);
      const left = (buf.duration - start - from) / (speed * rate) / stretch;
      const d = Math.min(dur ?? left, left);
      let last = s;
      if (filter) {
        const [type, freq, to, q = 0.5] = filter;
        const f = r.filter(type, freq, q);
        sweep(f.frequency, freq, to, at, d);
        last = s.connect(f);
      }
      schedule(s, last, at, d, peak, attack, hold, start + from);
    };
    return v;
  }

  function makeLoop(name) {
    const rack = makeRack(bus.loops, 0);
    const sample = samples.get(name);
    if (sample) rack.recording(sample.buffer, LOOP_GAIN[name]);
    else LOOPS[name](rack);
    return rack;
  }

  // While the context is suspended its clock stands still and sounds would pile up and all fire on resume.
  // Right after unlock() the resume is still in flight, so sounds of that same gesture are let through.
  const audible = () => ctx && (ctx.state === 'running' || performance.now() - unlockedAt < 500);

  function build() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    let c;
    try { c = new AC(); } catch { return; }
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 6;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    // The compressor adds make-up gain and lets the first milliseconds through: trim, then a soft ceiling.
    const trim = c.createGain();
    trim.gain.value = 0.6;
    const ceiling = c.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = i / 1024 - 1;
      const a = Math.abs(x);
      return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
    });
    limiter.connect(trim).connect(ceiling).connect(c.destination);
    const gain = (value, to) => { const g = c.createGain(); g.gain.value = value; g.connect(to); return g; };
    bus = { sfx: gain(vol.sfx, limiter), loops: gain(vol.sfx, limiter), music: gain(vol.music * MUSIC_GAIN, limiter) };
    ctx = c;
    loadSamples();
  }

  function stopLoop(name) {
    const l = loops.get(name);
    loops.delete(name);
    clearTimeout(l.timer);
    l.rack.free();
  }

  // ---- music: D major pentatonic, 64 bpm, one bar scheduled at a time

  const BEAT = 60 / 64;
  const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99]; // D4 .. F#5
  const ROOTS = [73.42, 61.74, 82.41, 110]; // D2 B1 E2 A2

  function startSong() {
    const rand = mulberry32((Math.random() * 2 ** 32) | 0);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    out.connect(bus.music);
    const echo = ctx.createDelay(1);
    echo.delayTime.value = BEAT * 0.75;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    out.connect(echo).connect(feedback).connect(echo);
    feedback.connect(bus.music);

    let bar = 0;
    let next = ctx.currentTime + 0.1;
    let note = 2;
    const newNote = () => {
      if (rand() < 0.45) return -1;
      note = Math.min(SCALE.length - 1, Math.max(0, note + Math.floor(rand() * 5) - 2));
      return note;
    };
    const motif = Array.from({ length: 16 }, newNote); // two bars of eighths, -1 = rest

    function scheduleBar(t) {
      if (bar % 2 === 0) {
        if (bar) for (let i = 0; i < 3; i++) motif[Math.floor(rand() * 16)] = newNote();
        const root = ROOTS[(bar / 2) % 4];
        const pad = makeVoice(out, 1, t);
        for (const [ratio, peak] of [[2, 0.26], [3, 0.17], [4, 0.08]]) {
          pad.tone(0, BEAT * 10, peak, root * ratio, { type: 'triangle', attack: BEAT * 2 });
        }
      }
      for (let i = 0; i < 8; i++) {
        const n = motif[(bar % 2) * 8 + i];
        if (n < 0) continue;
        const peak = (i % 4 === 0 ? 0.8 : 0.55) * (0.75 + rand() * 0.25);
        const pluck = makeVoice(out, 1, t + i * BEAT / 2 + rand() * 0.018);
        pluck.tone(0, 1.5, peak, SCALE[n], { attack: 0.005 });
        pluck.tone(0, 0.5, peak * 0.3, SCALE[n] * 2, { attack: 0.004 });
        pluck.tone(0, 0.12, peak * 0.12, SCALE[n] * 4.02);
      }
      bar++;
    }
    function tick() {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.05; // timer was starved: carry on from now
      while (next < ctx.currentTime + 1.5) { scheduleBar(next); next += BEAT * 4; }
    }
    tick();
    const timer = setInterval(tick, 400);

    return function stop() {
      clearInterval(timer);
      const t = ctx.currentTime;
      for (const g of [out.gain, feedback.gain]) {
        const now = g.value;
        g.cancelScheduledValues(t);
        g.setValueAtTime(now, t);
        g.linearRampToValueAtTime(0, t + 0.5);
      }
      setTimeout(() => {
        for (const v of [...voices]) if (v.dest === out) v.end();
        for (const n of [out, echo, feedback]) n.disconnect();
      }, 600);
    };
  }

  // ---- public API

  return {
    // Call from a user gesture, as often as you like: it also revives a context iOS has interrupted.
    unlock() {
      // iOS plays Web Audio on the ringer channel, which Silent Mode mutes. 'playback' is the media channel.
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
      } catch {}
      if (!ctx) build();
      if (!ctx || ctx.state === 'running') return;
      unlockedAt = performance.now();
      ctx.resume()?.catch?.(() => {});
    },

    // The app went to the background or came back. Where iOS wants a tap before resuming, unlock() does the rest.
    hide(hidden) {
      if (!ctx) return;
      if (hidden) ctx.suspend()?.catch?.(() => {});
      else { this.unlock(); loadSamples(); } // again for those that failed
    },

    // Remembered before unlock(), so saved settings can be applied at start-up.
    setVolumes({ sfx, music } = {}) {
      vol.sfx = num(sfx, vol.sfx, 0, 1);
      vol.music = num(music, vol.music, 0, 1);
      if (!ctx) return;
      bus.sfx.gain.setTargetAtTime(vol.sfx, ctx.currentTime, 0.02);
      bus.loops.gain.setTargetAtTime(vol.sfx, ctx.currentTime, 0.02);
      bus.music.gain.setTargetAtTime(vol.music * MUSIC_GAIN, ctx.currentTime, 0.02);
    },

    // opts: gain (multiplier), rate (pitch multiplier), duration (seconds, stretches the sound)
    play(name, opts) {
      if (!SHOTS[name]) return warnUnknown('sound', name);
      if (!audible() || voices.size >= MAX_VOICES) return;
      const now = performance.now();
      if (now - (lastPlayed.get(name) ?? -Infinity) < REPEAT_GAP_MS) return;
      lastPlayed.set(name, now);
      const real = REAL[name]?.[0].every((file) => samples.has(file));
      const [secs, level, make] = real ? REAL[name].slice(1) : SHOTS[name];
      const stretch = num(opts?.duration, secs, 0.02, 10) / secs;
      // no two plays are quite the same: ±1.5 dB, ±4 % pitch
      const gain = level * num(opts?.gain, 1, 0, 2) * 10 ** (rnd(-1.5, 1.5) / 20);
      make(makeVoice(bus.sfx, gain, ctx.currentTime + 0.003, num(opts?.rate, 1, 0.25, 4) * rnd(0.96, 1.04), stretch));
    },

    loop(name, level) {
      if (!LOOPS[name]) return warnUnknown('loop', name);
      if (!ctx) return;
      level = num(level, 0, 0, 1);
      let l = loops.get(name);
      if (!l) {
        if (level === 0) return;
        l = { rack: makeLoop(name), level: 0, timer: 0 };
        loops.set(name, l);
      }
      if (l.level === level) return;
      l.level = level;
      l.rack.out.gain.setTargetAtTime(level, ctx.currentTime, FADE_TAU);
      clearTimeout(l.timer);
      if (level === 0) l.timer = setTimeout(stopLoop, 400, name);
    },

    music(on) {
      if (!ctx || !!on === !!song) return;
      if (on) song = startSong();
      else { song(); song = null; }
    },

    // For audio-test.html: the recordings that are ready, and the sounds that play one.
    status() {
      const ready = (name) => samples.has(name);
      return {
        samples: Object.fromEntries(SAMPLES.map((n) => [n, { ok: ready(n), seconds: +(samples.get(n)?.buffer.duration ?? 0).toFixed(2) }])),
        real: [...Object.keys(LOOP_GAIN).filter(ready), ...Object.keys(REAL).filter((n) => REAL[n][0].every(ready))],
      };
    },

    stopAll() {
      if (!ctx) return;
      this.music(false);
      for (const name of loops.keys()) this.loop(name, 0);
      for (const v of [...voices]) {
        if (v.dest !== bus.sfx) continue; // music voices fade with the song
        v.out.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
        setTimeout(v.end, 100);
      }
    },
  };
}

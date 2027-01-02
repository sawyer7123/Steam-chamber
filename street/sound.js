// Every sound in the game, made in code: no files and no downloads. Each sound is built once out of noise, tones and filters on an offline
// audio page (the browser does that away from the drawing) and kept as a short recording. In a fight we only press play, which costs next to nothing.
// Nothing in here changes a fight. It reads what happened in the last step (r, as sim.js leaves it) and makes noise about it.
// All the sounds, levels and timings are OURS. at = how loud, in dB, the loudest moment is meant to be; tools in `lab` measure it.
const W = globalThis,
  KEY = 'pcw-sound',
  LOAD = W.OfflineAudioContext || W.webkitOfflineAudioContext,
  LIVE = W.AudioContext || W.webkitAudioContext;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  db = (v) => Math.pow(10, v / 20),
  any = (a, b) => a + Math.random() * (b - a);
const rng = (a) => () => {
  // the same row of numbers every time, so a sound is the same on every phone as it was when it was measured
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- raw material: four kinds of noise, and how an echo comes back in four places ----------
const store = new Map(),
  kept = (k, make) => store.get(k) || (store.set(k, make()), store.get(k));
const hiss = (c, kind) =>
  kept(kind, () => {
    const sr = 32000,
      n = sr * 2.6,
      R = rng(7),
      o = c.createBuffer(1, n, sr),
      y = o.getChannelData(0);
    let a = 0,
      d = 0,
      e = 0;
    for (let i = 0; i < n; i++) {
      const x = R() * 2 - 1;
      if (kind === 'white') y[i] = x;
      else if (kind === 'pink') {
        a = 0.99765 * a + x * 0.099046;
        d = 0.963 * d + x * 0.2965164;
        e = 0.57 * e + x * 1.0526913;
        y[i] = (a + d + e + x * 0.1848) * 0.16; // less at the top, like most real noise
      } else if (kind === 'brown') y[i] = (a = (a + 0.03 * x) / 1.008) * 3.4; // mostly rumble
      else y[i] = x > 0.964 ? Math.pow(R(), 3) * (R() < 0.5 ? -1 : 1) : 0; // grit: single ticks, for gravel, splinters and sparks
    }
    return o;
  });
const PLACES = {
  // d length, tau how fast it dies, hi and lo how bright it starts and ends, gap silence first, slap the houses across the road giving it back
  street: { d: 1.1, tau: 0.24, hi: 5200, lo: 620, gap: 0.011, lv: 9, slap: [0.034, 0.057, 0.091, 0.138, 0.203, 0.29] },
  prairie: { d: 2.2, tau: 0.62, hi: 2300, lo: 260, gap: 0.05, lv: 7, slap: [0.11, 0.19, 0.33, 0.52] },
  rink: { d: 2.4, tau: 0.7, hi: 6000, lo: 1100, gap: 0.018, lv: 3, slap: [0.041, 0.063, 0.087] },
  room: { d: 0.35, tau: 0.05, hi: 6500, lo: 1800, gap: 0.002, lv: 4, slap: [0.006, 0.011, 0.017] },
  wide: { d: 2.2, of: ['prairie', 'street'] }, // both at once: first the houses, then the open land behind them
};
const place = (c, name, sr = c.sampleRate, chs = Math.min(2, c.destination.channelCount)) =>
  kept([name, sr, chs].join(), () => {
    const p = PLACES[name],
      n = Math.ceil(p.d * sr),
      o = c.createBuffer(chs, n, sr),
      w = hiss(c, 'white').getChannelData(0);
    for (let ch = 0; ch < chs; ch++) {
      const d = o.getChannelData(ch),
        from = ch * 4127;
      if (p.of) {
        for (const m of p.of) place(c, m, sr, chs).getChannelData(ch).forEach((v, i) => i < n && (d[i] += v * 0.8));
        continue;
      }
      let lp = 0,
        k = 0,
        amp = 0,
        fall = 1;
      for (let i = 0; i < n; i++) {
        if (i % 64 === 0) {
          const t = i / sr;
          k = 1 - Math.exp((-6.2832 * (p.lo + (p.hi - p.lo) * Math.exp(-t / (p.tau * 0.7)))) / sr);
          amp = Math.exp(-t / p.tau) * clamp((t - p.gap) / 0.012) * clamp((p.d - t) / (p.d * 0.2));
          fall = Math.exp(-64 / sr / p.tau);
        }
        lp += k * (w[(i + from) % w.length] - lp);
        d[i] = lp * amp * (1 - ((1 - fall) * (i % 64)) / 64);
      }
      p.slap.forEach((s, j) => {
        const at = Math.floor(s * (1 + (ch ? 0.06 : -0.05) * ((j % 3) - 1)) * sr);
        for (let i = 0; i < sr * 0.003 && at + i < n; i++) d[at + i] += p.lv * 0.1 * Math.pow(0.78, j) * (j % 2 ? -1 : 1) * Math.exp(-i / (sr * 0.0004));
      });
    }
    return o;
  });
const bend = (x) =>
  kept('bend' + x, () => {
    // pushing a sound too hard: rounds the peaks and adds the overtones a small speaker needs to hint at the lows
    const a = new Float32Array(2049),
      m = Math.tanh(x);
    for (let i = 0; i < a.length; i++) a[i] = Math.tanh(x * (i / 1024 - 1)) / m;
    return a;
  });

// ---------- the workbench: what every sound is built with ----------
function bench(c, seed, hp) {
  const R = rng(seed),
    sr = c.sampleRate,
    k = { c, sr, R };
  k.r = (a, b) => a + R() * (b - a);
  k.gain = (v, to = k.out) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  };
  k.filt = (type, hz, q = 0.7, to = k.out, boost) => {
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = clamp(hz, 15, sr * 0.47);
    f.Q.value = q;
    if (boost !== undefined) f.gain.value = boost;
    f.connect(to);
    return f;
  };
  k.out = c.destination;
  k.out = k.filt('highpass', hp || 58, 0.7); // lows nobody hears only eat room
  k.drive = (x, to = k.out) => {
    const s = c.createWaveShaper();
    s.curve = bend(x);
    s.oversample = '2x';
    s.connect(to);
    return s;
  };
  k.pan = (p, to = k.out) => {
    if (!c.createStereoPanner || c.destination.channelCount < 2) return to;
    const n = c.createStereoPanner();
    n.pan.value = p;
    n.connect(to);
    return n;
  };
  k.space = (name, wet, to = k.out) => {
    // dry straight through, and its echo beside it
    const i = k.gain(1, to),
      v = c.createConvolver();
    v.buffer = place(c, name);
    i.connect(v);
    v.connect(k.gain(wet, to));
    return i;
  };
  k.slide = (p, t, a, b, s) => {
    p.setValueAtTime(Math.max(a, 1e-4), t);
    p.exponentialRampToValueAtTime(Math.max(b, 1e-4), t + s);
  };
  k.hit = (p, t, v, up = 0.001, tau = 0.05, hold = 0) => {
    // the shape of a blow: up at once, then dying away. tau = seconds until a third is left
    p.value = 0;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(v, t + up);
    if (hold) p.setValueAtTime(v, t + up + hold);
    p.setTargetAtTime(0, t + up + hold, tau);
  };
  k.noise = (kind, t, len, to, rate = 1) => {
    const n = c.createBufferSource();
    n.buffer = hiss(c, kind);
    n.loop = true;
    n.playbackRate.value = rate;
    n.connect(to);
    n.start(t, R() * 2.4);
    n.stop(t + len);
    return n;
  };
  k.tone = (type, hz, t, len, to) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = hz;
    if (to) o.connect(to);
    o.start(t);
    o.stop(t + len);
    return o;
  };
  k.burst = (t, o) => {
    // a puff of noise through one filter that opens or closes. f = [from, to, seconds]
    const g = k.gain(0, o.to),
      f = k.filt(o.type || 'lowpass', o.f[0], o.q, g),
      tau = o.tau ?? 0.05,
      up = o.up ?? 0.001;
    if (o.f.length > 1) k.slide(f.frequency, t, o.f[0], o.f[1], o.f[2] ?? tau * 2);
    k.hit(g.gain, t, o.lv ?? 1, up, tau, o.hold);
    return k.noise(o.kind || 'white', t, up + (o.hold || 0) + tau * 7, f, o.rate);
  };
  k.drum = (t, o) => {
    // a tone that falls: the punch under every bang. hz = [from, to, seconds]
    const g = k.gain(0, o.to),
      tau = o.tau ?? 0.1,
      s = k.tone(o.type || 'sine', o.hz[0], t, (o.up ?? 0.002) + (o.hold || 0) + tau * 7, g);
    k.slide(s.frequency, t, o.hz[0], o.hz[1], o.hz[2] ?? 0.05);
    k.hit(g.gain, t, o.lv ?? 1, o.up ?? 0.002, tau, o.hold);
  };
  k.ring = (t, o) => {
    // struck metal, glass or wood: a few tones that do not quite fit together. parts = [[times the pitch, level, tau], ...]
    for (const [m, v, tau] of o.parts) {
      const g = k.gain(0, o.to);
      k.hit(g.gain, t, v * (o.lv ?? 1), o.up ?? 0.0008, tau * (o.long ?? 1));
      k.tone('sine', o.hz * m * (o.off ? k.r(1 - o.off, 1 + o.off) : 1), t, tau * (o.long ?? 1) * 7, g);
    }
  };
  k.knock = (t, o) => {
    // wood: a tap of noise that makes the plank answer
    for (const [m, v, q] of [
      [1, 1, 9],
      [1.62, 0.6, 11],
      [2.71, 0.35, 12],
    ]) {
      const f = k.filt('bandpass', o.hz * m * k.r(0.96, 1.04), q * (o.q ?? 1), k.gain((o.lv ?? 1) * v * 5, o.to)),
        g = k.gain(0, f);
      k.hit(g.gain, t, 1, 0.0004, o.tau ?? 0.0018);
      k.noise('white', t, 0.03, g);
    }
  };
  k.play = (buf, t, o = {}) => {
    const s = c.createBufferSource(),
      g = k.gain(o.lv ?? 1, k.pan(o.pan || 0, o.to));
    s.buffer = buf;
    s.playbackRate.value = o.rate || 1;
    s.connect(o.lp ? k.filt('lowpass', o.lp, 0.6, g) : g);
    s.start(t);
  };
  return k;
}
const STEEL = [
    [1, 1, 0.32],
    [1.34, 0.8, 0.26],
    [1.83, 0.75, 0.2],
    [2.41, 0.6, 0.15],
    [2.97, 0.5, 0.11],
    [3.62, 0.45, 0.08],
    [4.63, 0.35, 0.05],
    [5.94, 0.3, 0.035],
  ],
  BELL = [
    [0.5, 0.35, 0.7],
    [1, 1, 0.5],
    [2, 0.5, 0.3],
    [2.76, 0.3, 0.18],
    [4.07, 0.16, 0.1],
    [5.43, 0.1, 0.06],
  ];

function gun(k, t, o) {
  // every gun there is: a snap, a blast that closes like a door, the bark in the middle that a small speaker can give, powder burning behind it,
  // and a punch from below. Both halves are pushed hard, so a phone gets the punch as well
  const lv = o.lv ?? 1,
    top = k.drive(o.push ?? 3, k.filt('highpass', 190, 0.6, k.gain(lv * 0.8, o.to))),
    low = k.drive(2.4, k.gain(lv * (o.fat ?? 0.36), o.to));
  k.burst(t, { type: 'highpass', f: [o.snap ?? 1900], lv: 1.3, up: 0.0002, tau: 0.0018, to: top });
  k.burst(t, { f: [o.hi, o.lo, o.shut], lv: 0.9, up: 0.0005, tau: o.blast * 0.8, to: top });
  k.burst(t, { type: 'bandpass', f: [o.bark * 2.1, o.bark, o.shut * 1.4], q: 0.7, lv: 1.5, up: 0.0008, tau: o.blast * 1.4, to: top });
  k.burst(t + 0.003, { kind: 'pink', f: [o.hi * 0.4, o.lo, o.shut * 2.6], lv: 0.42, up: 0.003, tau: o.blast * 3, to: top });
  k.burst(t, { type: 'bandpass', f: [2600, 900, 0.012], q: 0.5, lv: lv * 1.5, up: 0.0002, tau: 0.0055, to: o.to }); // the edge, past the drive, so it stays sharp
  k.drum(t, { hz: [o.low * 3.2, o.low, 0.045], lv: 0.95, up: 0.0012, tau: o.boom, to: low });
}
function rack(k, t, gap, lv, to) {
  // the pump of a shotgun, or a bolt: back, then home
  for (const [d, hz] of [
    [0, 1500],
    [gap, 1950],
  ]) {
    k.burst(t + d, { type: 'bandpass', f: [hz * 1.5, hz, 0.03], q: 1.4, lv, up: 0.004, tau: 0.014, to });
    k.ring(t + d + 0.012, { hz: hz * 0.62, parts: [[1, 1, 0.012], [2.3, 0.6, 0.007]], lv: lv * 0.5, to }); // prettier-ignore
  }
}
function bang(k, t, o) {
  // something blows up: a flash, the air tearing, fire rolling up, and the ground. s = size, 1 is a keg of powder
  const s = o.s,
    lv = o.lv ?? 1,
    top = k.drive(3.4, k.filt('highpass', 150, 0.6, k.gain(lv * 0.8, o.to))),
    low = k.drive(2.6, k.gain(lv * 0.44, o.to));
  k.burst(t, { type: 'highpass', f: [1400], lv: 1.4, up: 0.0003, tau: 0.003, to: top });
  k.burst(t, { f: [6500 / s, 480, 0.16 * s], lv: 1, up: 0.0006, tau: 0.05 * s, to: top });
  k.burst(t, { type: 'bandpass', f: [1900 / Math.sqrt(s), 460, 0.42 * s], q: 0.6, lv: 1.5, up: 0.001, tau: 0.13 * s, hold: 0.02 * s, to: top });
  k.burst(t + 0.006, { kind: 'pink', f: [2600 / s, 240, 0.7 * s], lv: 1.1, up: 0.01, tau: 0.19 * s, hold: 0.03 * s, to: top });
  k.burst(t + 0.02, { kind: 'brown', f: [700, 120, 0.9 * s], lv: 1, up: 0.02, tau: 0.28 * s, to: low });
  k.drum(t, { hz: [230 / Math.sqrt(s), 68, 0.1 * s], lv: 1, up: 0.0015, tau: 0.11 * s, to: low });
  // sparks in it, then dirt and bits coming down
  for (const [at, hz, v, up, tau] of [[0.012, 1500, 5, 0.01, 0.13], [0.09, o.bits || 2100, 2.6, 0.14, 0.24]]) { // prettier-ignore
    const g = k.gain(0, k.filt('bandpass', hz, 0.6, k.gain(lv * v, o.to)));
    k.hit(g.gain, t + at, 1, up * s, tau * s);
    k.noise('grit', t + at, 1.9 * s, g, 0.8);
  }
}
function crowd(k, t, o) {
  // many throats. Each one is a buzz with its own pitch and moment, pushed through the shape of an open mouth, plus breath. There are no words in it
  const MOUTH = { a: [730, 1150, 2500], o: [520, 880, 2400], e: [560, 1750, 2500], u: [380, 760, 2250] };
  for (let i = 0; i < o.n; i++) {
    const at = t + k.r(0, o.late),
      len = o.len * k.r(0.65, 1),
      hz = k.r(105, 205) * (i % 5 === 4 ? 1.75 : 1) * (o.up || 1),
      m = MOUTH[o.say[i % o.say.length]],
      lv = k.r(0.4, 1),
      g = k.gain(0, k.pan(k.r(-0.85, 0.85), o.to)),
      B = m.map((f, j) => k.filt('bandpass', f * k.r(0.92, 1.1), [5, 7, 8][j], k.gain([1, 0.62, 0.3][j], g))),
      s = k.tone('sawtooth', hz, at, len + 0.5),
      rough = k.gain(k.r(18, 45), s.detune);
    for (const b of B) s.connect(b);
    k.noise('brown', at, len + 0.5, rough, 2); // a voice that is shouting is never steady
    for (const b of B) k.noise('pink', at, len + 0.5, k.gain(0.28, b));
    const P = o.bend || [0.86, 1.12, 0.8]; // starts low, rises, falls away
    s.frequency.setValueAtTime(hz * P[0], at);
    s.frequency.linearRampToValueAtTime(hz * P[1] * k.r(0.95, 1.08), at + len * 0.3);
    s.frequency.linearRampToValueAtTime(hz * P[2], at + len + 0.3);
    k.hit(g.gain, at, lv, o.in ?? 0.07, len * 0.28, len * 0.38);
  }
}
function brass(k, t, hz, len, o = {}) {
  // a horn: a few reeds not quite in tune, brighter when they are blown harder. bend = [from, to] in times the pitch
  const g = k.gain(0, o.to),
    f = k.filt('lowpass', 300, 0.9, k.filt('peaking', 950, 0.9, g, 5)),
    top = o.bright ?? 2600,
    up = o.up ?? 0.05,
    d = k.drive(1.6, f);
  f.frequency.setValueAtTime(hz * 1.2, t);
  f.frequency.exponentialRampToValueAtTime(top, t + up * 1.6);
  f.frequency.exponentialRampToValueAtTime(Math.max(hz * 2, top * 0.55), t + len);
  for (const c of [-7, 0, 6]) {
    const s = k.tone('sawtooth', hz, t, len + 0.4, k.gain(0.3, d));
    s.detune.setValueAtTime(c - 45, t);
    s.detune.linearRampToValueAtTime(c, t + up * 1.4);
    if (o.bend) {
      s.frequency.setValueAtTime(hz * o.bend[0], t);
      if (o.stay) s.frequency.setValueAtTime(hz * o.bend[0], t + len * o.stay);
      s.frequency.exponentialRampToValueAtTime(hz * o.bend[1], t + len);
    }
  }
  k.hit(g.gain, t, o.lv ?? 1, up, o.off ?? 0.07, Math.max(0, len - up));
}
function bell(k, t, o) {
  // two little gongs with a clapper running between them: an old telephone. Every strike rings on into the next one
  const n = Math.ceil((o.len + 0.75) * k.sr),
    b = k.c.createBuffer(1, n, k.sr),
    y = b.getChannelData(0),
    hits = [[], []];
  for (let q = 0.002, i = 0; q < o.len; q += 1 / o.rate, i++) hits[i % 2].push([Math.round((q + k.r(0, 0.003)) * k.sr), k.r(0.7, 1)]);
  [o.a, o.b].forEach((hz, g) => {
    for (const [m, v, tau] of [
      [1, 1, 0.17],
      [2.03, 0.5, 0.1],
      [2.74, 0.46, 0.075],
      [4.1, 0.26, 0.04],
      [5.6, 0.14, 0.022],
    ]) {
      const w = (6.2832 * hz * m) / k.sr,
        r = Math.exp(-1 / (tau * k.sr)),
        c = 2 * r * Math.cos(w),
        d = r * r,
        H = hits[g];
      for (let i = 0, j = 0, p = 0, q = 0; i < n; i++) {
        const z = c * p - d * q + (j < H.length && H[j][0] === i ? H[j++][1] * Math.sin(w) * v : 1e-15);
        q = p;
        p = z;
        y[i] += z;
      }
    }
    for (const [at, v] of hits[g]) for (let i = 0; i < k.sr * 0.0015 && at + i < n; i++) y[at + i] += (k.R() * 2 - 1) * v * 0.5; // the clapper itself
  });
  k.play(b, t, { lv: 0.4 * (o.lv ?? 1), to: k.drive(1.4, o.to) });
}
function buzz(k, t, len, lv, hz = 158, to) {
  // a phone shaking on a table top: the table rattles more than the phone hums
  const g = k.gain(0, k.filt('highpass', 260, 0.8, k.filt('bandpass', 760, 0.6, k.drive(2.5, k.gain(lv, to))))),
    n = k.gain(0, g);
  k.tone('square', hz, t, len + 0.1, k.gain(0.4, g));
  k.noise('pink', t, len + 0.1, n);
  k.tone('sawtooth', hz, t, len + 0.1, k.gain(1.1, n.gain));
  k.hit(g.gain, t, 1, 0.012, 0.018, len);
}
function string(sr, d, notes, o = {}) {
  // Karplus and Strong's string: a pluck of noise that goes round a loop as long as the note is low, losing a little each time.
  // notes = [[second, pitch in half steps (69 = A 440), how hard, seconds to slide there], ...]. Returns plain samples
  const n = Math.floor(d * sr),
    y = new Float32Array(n),
    M = 4096,
    L = new Float32Array(M),
    R = rng(o.seed || 5),
    hz = (m) => 440 * Math.pow(2, (m - 69) / 12),
    dull = o.dull ?? 0.3,
    life = o.life ?? 3,
    vib = o.vib ?? 0;
  let w = 0,
    f = hz(notes[0][1]),
    to = f,
    rate = 1,
    j = 0,
    last = 0,
    len = sr / f,
    loss = 1,
    since = 0,
    sh = 0;
  const shake = new Float32Array(M);
  let left = 0,
    si = 0,
    hard = 0;
  for (let i = 0; i < n; i++) {
    if (j < notes.length && i >= notes[j][0] * sr) {
      const [, m, v, s] = notes[j++];
      to = hz(m);
      if (!s) f = to;
      rate = s ? 1 - Math.exp(-32 / (s * sr * 0.4)) : 1;
      if (v) {
        // pluck it: one trip round of soft noise, with the spot where it was plucked missing
        const N = Math.min(M - 1, Math.round(sr / to)),
          at = Math.round(N * (o.at ?? 0.13));
        let lp = 0;
        for (let q = 0; q < N; q++) {
          lp += (o.soft ?? 0.5) * (R() * 2 - 1 - lp);
          shake[q] = lp;
        }
        for (let q = N - 1; q >= at; q--) shake[q] -= shake[q - at] * 0.9;
        if (o.smooth) for (let q = 0; q < N; q++) shake[q] *= 1.5 * Math.sin((3.1416 * q) / N); // a bar on a steel string: no click when it is picked
        left = N;
        si = 0;
        hard = v;
        since = 0;
      }
    }
    if (i % 32 === 0) {
      f += (to - f) * rate;
      since += 32 / sr;
      sh = vib ? vib * clamp((since - 0.35) / 0.5) * Math.sin((i / sr) * 6.2832 * 5.4) : 0;
      len = sr / (f * (1 + sh)) - dull; // the filter itself is worth a bit of length
      loss = Math.pow(0.001, 1 / (f * life));
    }
    const p = w - len + M * 2,
      a = Math.floor(p),
      q = p - a,
      x = L[a % M] * (1 - q) + L[(a + 1) % M] * q;
    let v = loss * (x * (1 - dull) + last * dull);
    last = x;
    if (left > 0) {
      v += shake[si++] * hard;
      left--;
    }
    L[w] = v;
    w = (w + 1) % M;
    y[i] = v;
  }
  return y;
}
function guitar(k, t, d, notes, o = {}) {
  // a string through a small amp: steel (slides, sings) or a low twang
  const to = o.amp || k.filt('highpass', o.thin ?? 150, 0.7, k.filt('peaking', o.tone ?? 1900, 0.8, k.filt('lowpass', o.dark ?? 5200, 0.7, k.drive(o.push ?? 1.5, k.gain(o.lv ?? 1, o.to))), o.honk ?? 5)),
    y = string(k.sr, d, notes, o),
    b = k.c.createBuffer(1, y.length, k.sr),
    s = k.c.createBufferSource(),
    g = k.gain(0, to);
  b.getChannelData(0).set(y);
  s.buffer = b;
  s.connect(g);
  if (o.swell) k.hit(g.gain, t, 1, o.swell, 9, Math.max(0, d - o.swell - 0.4));
  else g.gain.value = 1;
  if (o.trem) {
    const m = k.gain(0.35, g.gain);
    k.tone('sine', o.trem, t, d, m);
  }
  s.start(t);
}
// a plane or a truck going by: how loud and how high it is, as it comes, passes and goes. T = when it is closest, v = metres a second, h = metres away then
function pass(k, d, T, v, h, src, vol, lp) {
  const N = 160,
    lv = new Float32Array(N),
    cents = new Float32Array(N),
    cut = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * d - T,
      x = v * t,
      r = Math.hypot(x, h),
      q = h / r;
    lv[i] = Math.pow(q, 1.15) * clamp(Math.min(i, N - 1 - i) / 12);
    cents[i] = -1731 * Math.log(1 + ((v / 343) * x) / r) * 0.9;
    cut[i] = 500 + 6500 * q * q;
  }
  vol.gain.value = 0;
  vol.gain.setValueCurveAtTime(lv, 0, d);
  if (lp) lp.frequency.setValueCurveAtTime(cut, 0, d);
  for (const s of src) s.setValueCurveAtTime(cents, 0, d);
}
function timber(k, t, n, len, to) {
  // planks snapping, one after the other
  for (let i = 0; i < n; i++) {
    const at = t + len * Math.pow(k.R(), 1.3),
      hz = k.r(260, 1100);
    k.knock(at, { hz, lv: k.r(0.35, 1), q: k.r(0.5, 1.1), tau: 0.003, to });
    k.burst(at, { type: 'bandpass', f: [hz * 4, hz * 1.5, 0.03], q: 0.9, lv: k.r(0.2, 0.7), tau: 0.011, to });
  }
}
function glass(k, t, n, len, to) {
  for (let i = 0; i < n; i++) {
    const at = t + len * k.R() * k.R();
    k.ring(at, { hz: k.r(1900, 4200), off: 0.02, lv: k.r(0.1, 0.4), parts: [[1, 1, k.r(0.02, 0.12)], [1.71, 0.7, 0.05], [2.43, 0.4, 0.025]], to }); // prettier-ignore
    if (i % 3 === 0) k.burst(at, { type: 'bandpass', f: [4200], q: 0.8, lv: 0.35, tau: 0.014, to });
  }
}
function sheet(k, t, hz, lv, long, to) {
  // a steel plate that has been hit
  k.ring(t, { hz, parts: STEEL, off: 0.03, lv: lv * 0.35, long, to });
  k.burst(t, { type: 'bandpass', f: [3400, 1500, 0.05], q: 0.7, lv: lv * 0.7, tau: 0.016, to });
}
function creak(k, t, d, a, b, lv, to) {
  // dry metal or wood turning: it sticks and slips
  const g = k.gain(0, to),
    s = k.tone('sawtooth', a, t, d + 0.1);
  k.slide(s.frequency, t, a, b, d);
  k.noise('brown', t, d + 0.1, k.gain(160, s.detune), 1.5);
  for (const [hz, v] of [
    [640, 1],
    [1180, 0.8],
    [2050, 0.45],
  ])
    s.connect(k.filt('bandpass', hz * k.r(0.9, 1.1), 9, k.gain(v, g)));
  k.hit(g.gain, t, lv, d * 0.35, d * 0.18, d * 0.35);
}
const wobble = (k, d, p, base, by, seed) => {
  // slow wandering that ends where it began, so a loop has no seam
  // Each ripple starts somewhere else: when they all began together, every gust came in like a slammed door
  const R = rng(seed),
    re = new Float32Array(6),
    im = new Float32Array(6);
  p.value = base;
  for (const n of [1, 2, 3, 5]) {
    const a = (0.6 + R() * 0.6) / Math.sqrt(n),
      f = R() * 6.2832;
    re[n] = a * Math.cos(f);
    im[n] = a * Math.sin(f);
  }
  k.tone('sine', 1 / d, 0, d * 2, k.gain(by, p)).setPeriodicWave(k.c.createPeriodicWave(re, im, { disableNormalization: true }));
};

// ---------- the sounds ----------
// d seconds, n versions, at loudness, ch 2 = wide, lo = 1 or 2 built with less detail (dull sounds and long beds), loop = seconds of overlap for a bed that goes round, use = built from these
const GUN = {
  shotgun: { hi: 6200, lo: 420, shut: 0.06, blast: 0.034, bark: 540, low: 84, boom: 0.055, push: 3.4, snap: 1500 },
  rifle: { hi: 8600, lo: 700, shut: 0.04, blast: 0.016, bark: 860, low: 128, boom: 0.03, push: 4, snap: 2600, fat: 0.32 },
  light: { hi: 7200, lo: 800, shut: 0.032, blast: 0.013, bark: 1000, low: 150, boom: 0.024, push: 3.6, snap: 2400, fat: 0.3 },
  heavy: { hi: 5800, lo: 440, shut: 0.05, blast: 0.022, bark: 600, low: 94, boom: 0.045, push: 3.8, snap: 1700, fat: 0.4 },
};
const many = (n, late, gap, name, names, o = {}) => (k, v, use) => {
  // a whole squad letting go: the same guns again, near and far, never quite together. The first one has the weight, the rest only add teeth
  const thin = k.filt('highpass', 260, 0.6);
  for (let i = 0; i < n; i++)
    k.play(use(name, (i + v) % names), i ? 0.003 + i * gap + k.r(0, late) : 0.003, { rate: k.r(0.88, 1.12), lv: i ? k.r(0.3, 0.72) : 1, pan: i ? k.r(-0.8, 0.8) : 0, lp: i % 3 ? k.r(3200, 9000) : 0, to: i ? thin : k.out, ...o }); // prettier-ignore
};
const BANK = {
  // ---------- guns ----------
  shotgun: {
    d: 1.15,
    n: 3,
    at: -15,
    make(k, v) {
      const to = k.space('street', 0.3),
        p = [1, 0.92, 1.08][v],
        g = GUN.shotgun;
      gun(k, 0.003, { ...g, hi: g.hi * p, low: g.low * p, to });
      if (v === 1) rack(k, 0.43, 0.11, 0.14, to);
    },
  },
  rifle: {
    d: 1.3,
    n: 3,
    at: -16,
    make(k, v) {
      const to = k.space('wide', 0.3),
        p = [1, 0.93, 1.06][v],
        g = GUN.rifle;
      gun(k, 0.003, { ...g, hi: g.hi * p, low: g.low * p, to });
    },
  },
  sniper: {
    d: 2.4,
    n: 2,
    at: -13.5,
    make(k, v) {
      // the crack gets to you first, then the thump, then the whole prairie gives it back
      const to = k.space('wide', 1),
        p = [1, 0.94][v];
      k.burst(0.003, { type: 'highpass', f: [2200], lv: 0.9, up: 0.0002, tau: 0.004, to: k.drive(4, k.gain(0.7, to)) });
      gun(k, 0.05, { hi: 7000 * p, lo: 420, shut: 0.09, blast: 0.034, bark: 700 * p, low: 88 * p, boom: 0.075, push: 4, snap: 1600, fat: 0.42, to });
    },
  },
  auto: {
    d: 0.95,
    n: 2,
    at: -16,
    make(k, v) {
      const to = k.space('street', 0.24);
      for (let i = 0; i < 3 + v; i++) gun(k, 0.003 + i * 0.079 + k.r(0, 0.006), { ...GUN.light, hi: 7600 * k.r(0.9, 1.1), low: 150 * k.r(0.95, 1.05), lv: k.r(0.8, 1), to });
    },
  },
  shotguns: { d: 1.1, n: 3, at: -13, ch: 2, use: ['shotgun'], make: many(6, 0.035, 0.026, 'shotgun', 3) },
  rifles: { d: 1.3, n: 3, at: -14.5, ch: 2, use: ['rifle'], make: many(4, 0.045, 0.075, 'rifle', 3) },
  snipers: { d: 2.4, n: 2, at: -13, ch: 2, use: ['sniper'], make: many(3, 0.09, 0.12, 'sniper', 2) },
  autos: { d: 1.0, n: 2, at: -14, ch: 2, use: ['auto'], make: many(3, 0.05, 0.05, 'auto', 2) },
  mgun: {
    d: 1.1,
    n: 3,
    at: -15,
    make(k) {
      // a gun bolted to a truck or a quad
      const to = k.space('street', 0.22);
      for (let i = 0; i < 5; i++) gun(k, 0.003 + i * 0.088 + k.r(0, 0.005), { ...GUN.heavy, hi: 6600 * k.r(0.9, 1.1), low: 108 * k.r(0.95, 1.05), boom: 0.036, lv: k.r(0.8, 1), to });
    },
  },
  heavy: {
    d: 1.35,
    n: 3,
    at: -14,
    make(k) {
      // the nest: slow, deep and steady, with the bolt clattering and brass falling
      const to = k.space('street', 0.22);
      for (let i = 0; i < 6; i++) {
        const t = 0.003 + i * 0.104 + k.r(0, 0.004);
        gun(k, t, { ...GUN.heavy, hi: 5600 * k.r(0.92, 1.08), low: 86 * k.r(0.97, 1.04), lv: k.r(0.85, 1), to });
        k.ring(t + 0.045, { hz: 1350, parts: [[1, 1, 0.014], [1.7, 0.7, 0.009], [2.9, 0.5, 0.006]], off: 0.05, lv: 0.1, to }); // prettier-ignore
        if (i % 2) k.ring(t + 0.3 + k.r(0, 0.1), { hz: k.r(2900, 3700), parts: [[1, 1, 0.035], [1.52, 0.5, 0.02]], lv: 0.035, to }); // prettier-ignore
      }
    },
  },
  cannon: {
    d: 1.5,
    n: 3,
    at: -12.5,
    make(k, v) {
      const to = k.space('street', 0.34),
        p = [1, 0.94, 1.05][v];
      gun(k, 0.003, { hi: 4800 * p, lo: 300, shut: 0.14, blast: 0.05, bark: 520 * p, low: 74 * p, boom: 0.09, push: 3.4, snap: 1100, fat: 0.42, to });
      k.ring(0.006, { hz: 310 * p, parts: [[1, 1, 0.09], [1.52, 0.6, 0.06], [2.36, 0.4, 0.04]], lv: 0.14, to }); // prettier-ignore
    },
  },
  tank: {
    d: 2.6,
    n: 2,
    at: -10.5,
    make(k, v) {
      const to = k.space('wide', 0.75),
        p = [1, 0.93][v];
      gun(k, 0.003, { hi: 5600 * p, lo: 240, shut: 0.24, blast: 0.085, bark: 430 * p, low: 74 * p, boom: 0.13, push: 4.2, snap: 900, fat: 0.5, to });
      k.burst(0.02, { kind: 'pink', type: 'bandpass', f: [1300, 420, 0.7], q: 0.5, lv: 1.3, up: 0.02, tau: 0.17, to }); // the muzzle brake blows the dust off the road
      k.ring(0.008, { hz: 236 * p, parts: [[1, 1, 0.16], [1.47, 0.7, 0.12], [2.3, 0.4, 0.07], [3.9, 0.2, 0.04]], lv: 0.16, to }); // prettier-ignore
    },
  },
  tower: {
    d: 1.5,
    n: 3,
    at: -15,
    make(k, v) {
      // one heavy rifle from high up: more echo, less ground
      const to = k.space('prairie', 0.4),
        p = [1, 0.94, 1.07][v];
      gun(k, 0.003, { ...GUN.rifle, hi: 8200 * p, lo: 700, low: 112 * p, blast: 0.02, boom: 0.045, to });
    },
  },
  zap: {
    d: 1.0,
    n: 3,
    at: -14,
    make(k, v) {
      // the hidden gun throws its shell with current: a snatch of hum going up, a crackling snap, and the lump of metal leaving
      const to = k.space('street', 0.5),
        p = [1, 0.92, 1.09][v],
        d = k.drive(3, k.gain(0.5, k.filt('lowpass', 6200, 0.6, to))),
        s = k.tone('sawtooth', 120 * p, 0, 0.07, k.gain(0.35, d));
      k.slide(s.frequency, 0, 180 * p, 1500 * p, 0.06);
      const g = k.gain(0, k.filt('bandpass', 2300 * p, 0.7, d)),
        m = k.gain(0, g);
      k.hit(g.gain, 0.055, 1.6, 0.0008, 0.05);
      k.noise('white', 0.055, 0.4, m);
      k.tone('square', 118 * p, 0.055, 0.4, k.gain(0.8, m.gain)); // mains hum chopping it up
      k.noise('grit', 0.06, 0.5, k.gain(2.2, g), 1.4);
      gun(k, 0.056, { hi: 5200 * p, lo: 420, shut: 0.06, blast: 0.02, bark: 900 * p, low: 96 * p, boom: 0.05, push: 3.2, snap: 2600, lv: 0.8, to });
    },
  },
  tube: {
    d: 0.9,
    n: 2,
    at: -14,
    make(k, v) {
      // a mortar leaves its pipe: a hollow thoonk
      const to = k.space('street', 0.6),
        p = [1, 0.93][v],
        d = k.drive(2.6, k.gain(0.9, to));
      for (const [hz, q, lv] of [[176, 6, 3], [404, 7, 4.6], [690, 8, 3.4], [1180, 6, 1.4]]) k.burst(0.003, { type: 'bandpass', f: [hz * p * 1.12, hz * p, 0.05], q, lv, up: 0.001, tau: 0.03, to: d }); // prettier-ignore
      k.drum(0.003, { hz: [260 * p, 96 * p, 0.05], lv: 0.26, tau: 0.05, to: d });
      k.burst(0.005, { kind: 'pink', f: [3200, 600, 0.15], lv: 0.9, up: 0.003, tau: 0.06, to });
    },
  },
  whistle: {
    d: 0.72,
    n: 2,
    at: -23,
    make(k, v) {
      // and comes down again. The bang is a sound of its own
      const g = k.gain(0, k.space('street', 0.25)),
        s = k.tone('sine', 2100, 0, 0.72, k.gain(0.75, g)),
        a = [2150, 1900][v],
        f = k.filt('bandpass', a, 14, k.gain(5, g));
      k.slide(s.frequency, 0, a, a * 0.42, 0.7);
      k.slide(f.frequency, 0, a * 1.02, a * 0.43, 0.7);
      k.tone('sine', 23, 0, 0.72, k.gain(22, s.detune));
      k.noise('pink', 0, 0.72, f);
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.25, 0.2);
      g.gain.linearRampToValueAtTime(1, 0.66);
      g.gain.linearRampToValueAtTime(0, 0.7);
    },
  },
  launch: {
    d: 1.5,
    n: 2,
    at: -14,
    make(k, v) {
      const to = k.space('street', 0.5),
        p = [1, 0.92][v],
        d = k.drive(2.4, k.gain(0.8, to)),
        g = k.gain(0, d),
        f = k.filt('bandpass', 900, 0.55, g),
        m = k.gain(0.75, f);
      k.burst(0.003, { f: [5200 * p, 420, 0.08], lv: 1, tau: 0.028, to: d });
      k.drum(0.003, { hz: [260 * p, 88, 0.05], lv: 0.8, tau: 0.06, to: d });
      // the motor burns as it leaves: loud and bright, then away
      k.slide(f.frequency, 0.02, 700 * p, 2600 * p, 0.12);
      f.frequency.exponentialRampToValueAtTime(620, 0.95);
      k.noise('pink', 0.01, 1.2, m);
      k.noise('brown', 0.01, 1.2, k.gain(0.5, m.gain), 9);
      k.hit(g.gain, 0.012, 2.4, 0.035, 0.22, 0.12);
    },
  },
  // ---------- things that blow up or come down ----------
  boomS: { d: 1.4, n: 3, at: -12.5, make: (k, v) => bang(k, 0.003, { s: [0.5, 0.56, 0.46][v], to: k.space('street', 0.5) }) },
  boomM: { d: 2.2, n: 3, at: -10, make: (k, v) => bang(k, 0.003, { s: [0.9, 1, 0.82][v], to: k.space('wide', 0.45) }) },
  boomL: { d: 3.2, n: 2, at: -9, make: (k, v) => bang(k, 0.003, { s: [1.35, 1.5][v], to: k.space('wide', 0.6) }) },
  logs: {
    d: 1.2,
    n: 2,
    at: -14,
    hp: 75,
    make(k) {
      const to = k.space('street', 0.4, k.drive(1.6));
      timber(k, 0.003, 16, 0.36, k.gain(1.8, to));
      for (let i = 0; i < 3; i++) k.drum(0.16 + i * 0.1 + k.r(0, 0.03), { hz: [240, 104, 0.05], lv: 0.3, tau: 0.045, to });
      k.burst(0.004, { kind: 'pink', f: [3400, 600, 0.4], lv: 1.2, up: 0.01, tau: 0.15, to });
    },
  },
  rock: {
    d: 1.4,
    n: 2,
    at: -13.5,
    hp: 75,
    make(k) {
      const to = k.space('street', 0.4, k.drive(1.8));
      k.drum(0.003, { hz: [190, 82, 0.06], lv: 0.4, tau: 0.07, to });
      k.burst(0.003, { f: [4600, 420, 0.3], lv: 1, tau: 0.07, to });
      for (let i = 0; i < 20; i++) {
        const t = 0.02 + 0.66 * Math.pow(k.R(), 1.4);
        k.knock(t, { hz: k.r(420, 1500), q: 0.35, lv: k.r(0.5, 1.5), tau: 0.003, to });
        if (i % 5 === 0) k.drum(t, { hz: [210, 104, 0.04], lv: 0.3, tau: 0.04, to });
      }
      k.burst(0.02, { kind: 'pink', f: [2600, 520, 0.7], lv: 1.3, up: 0.03, tau: 0.2, to });
    },
  },
  steel: {
    d: 1.9,
    n: 2,
    at: -14,
    hp: 75,
    make(k, v) {
      const to = k.space('street', 0.45, k.drive(1.5));
      k.drum(0.003, { hz: [190, 88, 0.06], lv: 0.4, tau: 0.06, to });
      sheet(k, 0.003, [342, 306][v], 1.5, 0.9, to);
      sheet(k, 0.17, [518, 462][v], 1, 0.7, to);
      sheet(k, 0.36, [268, 290][v], 0.9, 0.9, to);
      for (let i = 0; i < 6; i++) k.ring(0.4 + 0.5 * k.R(), { hz: k.r(900, 2100), parts: [[1, 1, 0.05], [1.6, 0.6, 0.03]], lv: 0.16, to }); // prettier-ignore
    },
  },
  fallwood: {
    d: 3,
    n: 2,
    at: -11,
    use: ['boomS'],
    *make(k, v, use) {
      const to = k.space('street', 0.45, k.drive(1.7));
      k.play(use('boomS', v), 0, { lv: 0.8, to });
      timber(k, 0.05, 34, 1.15, k.gain(1.8, to));
      yield;
      glass(k, 0.1, 12, 0.7, k.gain(0.6, to));
      for (const t of [0.24, 0.52, 0.8, 1.06]) k.drum(t + k.r(0, 0.06), { hz: [220, 84, 0.07], lv: k.r(0.3, 0.5), tau: 0.08, to });
      k.burst(0.06, { kind: 'pink', f: [3000, 380, 1.4], lv: 1.5, up: 0.12, tau: 0.42, to });
    },
  },
  fallglass: {
    d: 2.8,
    n: 1,
    at: -11,
    use: ['boomS'],
    *make(k, v, use) {
      const to = k.space('street', 0.45, k.drive(1.7));
      k.play(use('boomS', 1), 0, { lv: 0.8, to });
      glass(k, 0.02, 46, 1.1, to);
      yield;
      timber(k, 0.1, 14, 1, to);
      for (const t of [0.3, 0.62, 0.95]) k.drum(t, { hz: [220, 86, 0.07], lv: 0.42, tau: 0.08, to });
      k.burst(0.05, { kind: 'pink', f: [2600, 420, 1.2], lv: 1.3, up: 0.1, tau: 0.38, to });
    },
  },
  fallsteel: {
    d: 3.2,
    n: 2,
    at: -11,
    use: ['boomS'],
    *make(k, v, use) {
      const to = k.space('street', 0.5, k.drive(1.7));
      k.play(use('boomS', 2), 0, { lv: 0.85, to });
      creak(k, 0.1, 0.55, [70, 84][v], 46, 0.9, to); // it bends before it goes
      for (const [t, hz, lv] of [[0.22, 246, 1.5], [0.5, 372, 1.1], [0.74, 198, 1.6], [0.98, 540, 0.7], [1.2, 292, 0.8]]) sheet(k, t + k.r(0, 0.05), hz, lv, 1.1, to); // prettier-ignore
      yield;
      for (const t of [0.24, 0.76, 1.22]) k.drum(t, { hz: [200, 82, 0.08], lv: 0.42, tau: 0.09, to });
      for (let i = 0; i < 9; i++) k.ring(0.6 + k.R(), { hz: k.r(800, 2200), parts: [[1, 1, 0.06], [1.6, 0.6, 0.03]], lv: 0.1, to }); // prettier-ignore
      k.burst(0.12, { kind: 'pink', f: [2600, 380, 1.4], lv: 1.3, up: 0.12, tau: 0.4, to });
    },
  },
  pit: {
    d: 1.1,
    n: 1,
    at: -14,
    make(k) {
      // wheels dropping onto spikes
      const to = k.space('street', 0.4, k.drive(1.8));
      k.drum(0.003, { hz: [220, 88, 0.07], lv: 0.45, tau: 0.07, to });
      sheet(k, 0.006, 520, 1.3, 0.5, to);
      sheet(k, 0.11, 360, 1.2, 0.6, to);
      k.burst(0.14, { type: 'bandpass', f: [4200, 1300, 0.5], q: 0.8, lv: 0.5, up: 0.02, tau: 0.17, to }); // and the air going out of them
    },
  },
  arm: {
    d: 0.35,
    n: 1,
    at: -20,
    hp: 200,
    make(k) {
      // somebody stepped on it
      k.ring(0.002, { hz: 1480, parts: [[1, 1, 0.02], [1.9, 0.6, 0.012]], lv: 0.8 }); // prettier-ignore
      k.ring(0.09, { hz: 1180, parts: [[1, 1, 0.03], [1.9, 0.6, 0.014]], lv: 1 }); // prettier-ignore
      k.burst(0.1, { type: 'highpass', f: [3000], lv: 0.16, up: 0.03, tau: 0.08 });
    },
  },
  rise: {
    d: 1.2,
    n: 1,
    at: -17,
    make(k) {
      // the hidden gun comes up: a hatch, a winch, and it locks
      const to = k.space('street', 0.4, k.drive(1.5));
      sheet(k, 0.003, 380, 1.1, 0.5, to);
      const g = k.gain(0, k.filt('bandpass', 1100, 0.8, k.gain(2, to))),
        s = k.tone('sawtooth', 70, 0.05, 0.75, g);
      k.slide(s.frequency, 0.05, 62, 176, 0.55);
      k.hit(g.gain, 0.05, 0.8, 0.06, 0.05, 0.42);
      sheet(k, 0.6, 470, 1.4, 0.45, to);
      k.drum(0.6, { hz: [210, 96, 0.05], lv: 0.45, tau: 0.05, to });
    },
  },
  // ---------- hits ----------
  ping: {
    d: 0.6,
    n: 3,
    at: -23,
    hp: 300,
    make(k, v) {
      // bullets off a steel plate
      const to = k.space('street', 0.3);
      k.ring(0.002, { hz: [1240, 1480, 1060][v], off: 0.02, parts: [[1, 1, 0.07], [1.47, 0.8, 0.05], [2.32, 0.6, 0.03], [3.1, 0.4, 0.016]], lv: 0.7, to }); // prettier-ignore
      k.burst(0.002, { type: 'bandpass', f: [3600], q: 0.8, lv: 0.5, tau: 0.007, to });
    },
  },
  zing: {
    d: 0.6,
    n: 2,
    at: -25,
    hp: 400,
    make(k, v) {
      // one that glanced off and went spinning away
      const g = k.gain(0, k.space('street', 0.5)),
        a = [2700, 2200][v],
        s = k.tone('triangle', a, 0, 0.55, g);
      k.slide(s.frequency, 0, a, a * 0.5, 0.45);
      k.tone('sine', 62, 0, 0.55, k.gain(60, s.detune));
      k.hit(g.gain, 0.002, 1, 0.006, 0.11, 0.03);
      k.burst(0.002, { type: 'highpass', f: [2500], lv: 0.8, tau: 0.006 });
    },
  },
  patch: {
    d: 0.5,
    n: 2,
    at: -29,
    hp: 250,
    make(k, v) {
      // tape off the roll: somebody is being looked after
      k.burst(0.002, { type: 'bandpass', f: [1500, 3600, 0.16], q: 1.6, lv: 0.8, up: 0.03, tau: 0.03, hold: 0.09 });
      k.ring(0.2, { hz: [784, 880][v], parts: [[1, 1, 0.09], [2, 0.25, 0.05]], lv: 0.35 }); // prettier-ignore
    },
  },
  // ---------- engines: short beds that go round while something moves ----------
  quads: {
    lo: 1,
    d: 2,
    n: 1,
    at: -20,
    avg: 1,
    loop: 0.25,
    hp: 75,
    make(k) {
      // two or three single-cylinder machines, each a row of pops through a short pipe
      for (const [hz, lv] of [[57, 1], [63.5, 0.75], [71, 0.55]]) { // prettier-ignore
        const d = k.drive(2.4, k.gain(lv, k.filt('lowpass', 3000, 0.7))),
          s = k.tone('sawtooth', hz, 0, 3);
        for (const [f, q, v] of [[hz * 2.1, 1.5, 0.5], [470, 2.2, 1.9], [1080, 2.6, 1.7]]) s.connect(k.filt('bandpass', f, q, k.gain(v, d))); // prettier-ignore
        const n = k.gain(0, d);
        k.noise('pink', 0, 3, k.filt('bandpass', 1400, 0.6, n));
        k.tone('sawtooth', hz, 0, 3, k.gain(0.9, n.gain));
      }
    },
  },
  diesel: {
    lo: 1,
    d: 2.5,
    n: 1,
    at: -20,
    avg: 1,
    loop: 0.3,
    hp: 75,
    make(k) {
      const d = k.drive(2.4, k.filt('lowpass', 2600, 0.7)),
        hz = 44;
      for (const [f, v] of [[hz, 0.35], [hz * 1.5, 0.3], [hz * 2, 0.3]]) k.tone('sawtooth', f, 0, 3, k.filt('peaking', 430, 0.9, k.gain(v * 0.5, d), 10)); // prettier-ignore
      const n = k.gain(0, k.filt('bandpass', 1350, 0.7, k.gain(2.6, d))); // the clatter that says diesel
      k.noise('white', 0, 3, n);
      k.tone('sawtooth', hz * 2, 0, 3, k.gain(0.6, n.gain));
      k.noise('brown', 0, 3, k.filt('lowpass', 320, 0.7, k.gain(0.45, d)));
    },
  },
  tracks: {
    lo: 1,
    d: 3,
    n: 1,
    at: -23,
    avg: 1,
    loop: 0.3,
    hp: 120,
    make(k) {
      // steel links going over their wheels, and now and then one that wants grease
      for (let i = 0; i < 36; i++) k.ring(i / 12 + 0.002, { hz: 540 + 60 * (i % 3), off: 0.04, parts: [[1, 1, 0.025], [1.9, 0.7, 0.016], [3.1, 0.4, 0.009]], lv: 0.3 }); // prettier-ignore
      for (const t of [0.5, 1.7, 2.3]) creak(k, t, 0.3, 310, 350, 0.35);
    },
  },
  props: {
    lo: 1,
    d: 2,
    n: 1,
    at: -21,
    avg: 1,
    loop: 0.25,
    hp: 120,
    make(k) {
      // drones: four small screws that never agree
      const to = k.filt('lowpass', 4800, 0.7, k.filt('peaking', 1350, 0.7, k.filt('highpass', 340, 0.8, k.out), 6)); // most of it is whine: that is what carries, and what a phone can play
      for (const [hz, v] of [[208, 1], [217.5, 0.9], [226, 0.8], [238, 0.7]]) { // prettier-ignore
        const s = k.tone('sawtooth', hz, 0, 3, k.gain(v * 0.4, to));
        k.tone('sine', k.r(2, 5) | 0, 0, 3, k.gain(k.r(12, 26), s.detune));
      }
      const n = k.gain(0.1, to);
      k.noise('white', 0, 3, k.filt('bandpass', 2400, 0.8, n));
      k.tone('sawtooth', 217.5, 0, 3, k.gain(0.1, n.gain));
    },
  },
  murmur: {
    lo: 2,
    d: 5,
    n: 1,
    at: -24,
    avg: 1,
    ch: 2,
    loop: 1,
    hp: 150,
    *make(k) {
      // the far side of a fight: a lot of people, none of them close
      const to = k.filt('lowpass', 2300, 0.6);
      for (let t = 0; t < 5.9; t += 0.5) {
        crowd(k, t, { n: 4, len: k.r(0.5, 1), late: 0.4, say: 'aoea', in: 0.12, to });
        yield;
      }
    },
  },
  rattle: {
    d: 7,
    n: 1,
    at: -26,
    avg: 1,
    ch: 2,
    lo: 2,
    loop: 1,
    hp: 120,
    use: ['rifle', 'shotgun', 'auto'],
    make(k, v, use) {
      // everybody you do not hear one by one: a firefight a few houses further on
      const to = k.space('prairie', 1.1, k.filt('lowpass', 1500, 0.5));
      for (let t = 0; t < 7.6; t += k.r(0.05, 0.34)) k.play(use(['rifle', 'shotgun', 'rifle', 'auto'][Math.floor(k.R() * 4)], Math.floor(k.R() * 3)), t, { rate: k.r(0.8, 1.1), lv: k.r(0.25, 1), pan: k.r(-0.9, 0.9), to });
    },
  },
  // ---------- people ----------
  shout: { lo: 1, d: 1.5, n: 3, at: -17, ch: 2, hp: 150, make: (k, v) => crowd(k, 0.005, { n: 16, len: [0.5, 0.42, 0.62][v], late: 0.12, say: ['ae', 'oa', 'a'][v], up: [1, 1.08, 0.96][v], to: k.space('street', 0.35) }) },
  roar: {
    d: 3.2,
    n: 1,
    at: -15.5,
    ch: 2,
    lo: 1,
    hp: 150,
    *make(k) {
      const to = k.space('street', 0.4);
      for (let i = 0; i < 5; i++) {
        crowd(k, 0.005 + i * 0.05, { n: 6, len: 1.7, late: 0.15, say: 'aaoe', in: 0.14, bend: [0.84, 1.16, 0.9], to });
        yield;
      }
    },
  },
  groan: { lo: 1, d: 1.7, n: 1, at: -19, ch: 2, hp: 150, make: (k) => crowd(k, 0.005, { n: 14, len: 0.8, late: 0.16, say: 'ou', in: 0.06, bend: [1.06, 0.98, 0.66], to: k.space('street', 0.35) }) },
  horn: {
    d: 4.4,
    n: 1,
    at: -10.5,
    ch: 2,
    lo: 1,
    hp: 70,
    use: ['roar'],
    *make(k, v, use) {
      // the goal horn. Five big pipes stacked on B flat, a hair out of tune so the air shakes, in a rink with its roof on, and then the whole place gets up
      const to = k.space('rink', 0.9, k.drive(1.3, k.gain(0.9))),
        len = 1.75,
        pipe = k.filt('peaking', 620, 0.8, k.filt('peaking', 1500, 0.9, k.filt('lowpass', 4200, 0.6, to), 4), 5);
      for (const [hz, lv] of [[116.54, 0.9], [174.61, 1], [233.08, 1], [293.66, 0.72], [349.23, 0.5]]) { // prettier-ignore
        const g = k.gain(0, pipe),
          d = k.drive(2.8, g);
        for (const c of [-5.5, 0, 6.5]) {
          const s = k.tone('sawtooth', hz, 0, len + 0.5, k.gain(0.3, d));
          s.detune.setValueAtTime(c - 95, 0);
          s.detune.linearRampToValueAtTime(c + k.r(-2, 2), 0.13); // the air has to get going first
          s.detune.setValueAtTime(c, len);
          s.detune.linearRampToValueAtTime(c - 120, len + 0.22);
        }
        k.hit(g.gain, 0.002, lv * 0.3, 0.055, 0.07, len);
        yield;
      }
      k.burst(0.004, { type: 'bandpass', f: [2600], q: 0.6, lv: 0.16, up: 0.03, tau: 0.08, hold: len, to });
      k.play(use('roar', 0), 0.35, { lv: 0.55, to });
    },
  },
  fold: {
    lo: 1,
    d: 1.7,
    n: 1,
    at: -17,
    make(k) {
      // yours are breaking: a horn that runs out of heart
      const to = k.space('street', 0.5);
      brass(k, 0.003, 294, 0.26, { lv: 0.8, bright: 2200, to });
      brass(k, 0.27, 247, 0.85, { lv: 1, bright: 1900, bend: [1, 0.66], stay: 0.35, off: 0.12, to });
    },
  },
  flee: {
    d: 1.3,
    n: 2,
    at: -19,
    hp: 250,
    make(k, v) {
      // theirs are breaking: a whistle sliding down the hill
      const to = k.space('street', 0.45),
        g = k.gain(0, to),
        a = [1560, 1390][v],
        s = k.tone('sine', a, 0, 0.9, g),
        q = k.tone('sine', a * 2, 0, 0.9, k.gain(0.18, g)),
        f = k.filt('bandpass', a, 6, k.gain(1.6, g));
      for (const [o, m] of [[s, 1], [q, 2], [f, 1]]) k.slide(o.frequency, 0.05, a * m, a * m * 0.4, 0.62); // prettier-ignore
      k.noise('pink', 0, 0.9, f);
      k.tone('sine', 7, 0, 0.9, k.gain(26, s.detune));
      k.hit(g.gain, 0.003, 1, 0.025, 0.06, 0.52);
    },
  },
  steady: { lo: 1, d: 1.1, n: 1, at: -19, make: (k) => { const to = k.space('street', 0.4); brass(k, 0.003, 196, 0.16, { lv: 0.8, to }); brass(k, 0.19, 262, 0.42, { lv: 1, bright: 2900, to }); } }, // prettier-ignore
  alarm: {
    d: 1.9,
    n: 1,
    at: -18,
    hp: 200,
    make(k) {
      // everybody up: the dinner triangle on the porch, and bolts going home all down the street
      const to = k.space('street', 0.4);
      for (let i = 0; i < 9; i++) k.ring(0.003 + i * 0.088, { hz: i % 2 ? 1490 : 1420, lv: k.r(0.5, 0.8), parts: [[1, 1, 0.22], [2.71, 0.7, 0.13], [4.2, 0.4, 0.07], [5.4, 0.25, 0.04]], up: 0.0006, to }); // prettier-ignore
      for (const t of [0.2, 0.41, 0.58, 0.83]) rack(k, t + k.r(0, 0.05), k.r(0.07, 0.11), k.r(0.3, 0.6), to);
    },
  },
  boots: {
    d: 1.0,
    n: 2,
    at: -19,
    hp: 90,
    make(k) {
      // a squad jumps down off the truck
      const to = k.space('street', 0.3, k.drive(1.6));
      for (let i = 0; i < 12; i++) {
        const t = 0.004 + i * 0.033 + k.r(0, 0.03),
          v = k.r(0.4, 1);
        k.drum(t, { hz: [240, 124, 0.03], lv: v * 0.16, tau: 0.02, to });
        k.burst(t, { kind: 'pink', f: [3600, 800, 0.05], lv: v * 1.3, tau: 0.022, to });
        k.burst(t + 0.008, { type: 'bandpass', f: [k.r(900, 1500), 700, 0.04], q: 0.8, lv: v * 0.5, tau: 0.016, to }); // gravel
        if (i % 3 === 0) k.ring(t + 0.02, { hz: k.r(1500, 2600), parts: [[1, 1, 0.02], [1.7, 0.5, 0.01]], lv: 0.14, to }); // prettier-ignore
      }
      rack(k, 0.42, 0.09, 0.45, to);
    },
  },
  flank: {
    d: 0.9,
    n: 1,
    at: -18,
    hp: 90,
    make(k) {
      // two quick knocks and a rush of air: they came in from the side
      const to = k.space('street', 0.4, k.drive(1.6));
      for (const [t, v] of [[0.003, 0.8], [0.13, 1]]) { // prettier-ignore
        k.drum(t, { hz: [330, 150, 0.05], lv: v * 0.3, tau: 0.05, to });
        k.knock(t, { hz: 520, q: 0.5, lv: v * 2.6, tau: 0.003, to });
      }
      k.burst(0.14, { type: 'bandpass', f: [800, 2600, 0.12], q: 1, lv: 1.3, up: 0.025, tau: 0.06, to });
    },
  },
  lost: {
    lo: 1,
    d: 1.5,
    n: 1,
    at: -18,
    hp: 80,
    make(k) {
      // a squad is wiped out: one drum and a low horn that gives up
      const to = k.space('street', 0.5),
        d = k.drive(1.8, k.gain(0.7, to));
      k.drum(0.003, { hz: [190, 88, 0.06], lv: 0.34, tau: 0.1, to: d });
      k.burst(0.003, { kind: 'pink', f: [2200, 460, 0.08], lv: 1.5, tau: 0.035, to: d });
      brass(k, 0.03, 233, 0.5, { lv: 0.85, bright: 2100, bend: [1, 0.82], off: 0.14, to });
    },
  },
  upagain: { d: 1.3, n: 1, at: -20, hp: 150, make: (k) => { const to = k.space('street', 0.35); [[0, 440], [0.09, 554.4], [0.18, 659.3]].forEach(([t, hz]) => k.ring(t + 0.003, { hz, parts: BELL, lv: 0.5, long: 0.55, up: 0.003, to })); } }, // prettier-ignore
  turncoat: {
    lo: 1,
    d: 2.2,
    n: 1,
    at: -14,
    *make(k) {
      // a friend turns his guns on you: two horns that should not be in the same room
      const to = k.space('wide', 0.55);
      k.drum(0.003, { hz: [220, 78, 0.09], lv: 0.5, tau: 0.14, to: k.drive(2.4, k.gain(0.7, to)) });
      yield;
      for (const hz of [138.6, 196, 277.2, 392]) brass(k, 0.003, hz, 0.75, { lv: 0.5, bright: 3000, up: 0.012, bend: [1, 0.965], stay: 0.4, off: 0.2, to });
    },
  },
  boss: {
    lo: 1,
    d: 2.4,
    n: 1,
    at: -15,
    *make(k) {
      // a Boss walks on: two boots on a plank floor and one low string
      const to = k.space('street', 0.5);
      for (const t of [0.003, 0.34]) {
        k.drum(t, { hz: [170, 74, 0.05], lv: 1, tau: 0.08, to: k.drive(2, to) });
        k.knock(t, { hz: 330, lv: 0.5, to });
        k.ring(t + 0.03, { hz: 2850, parts: [[1, 1, 0.05], [1.37, 0.6, 0.03]], lv: 0.08, to }); // prettier-ignore
      }
      yield;
      guitar(k, 0.66, 1.7, [[0, 38, 1], [0.24, 41, 0.9], [0.4, 38, 1]], { trem: 5.5, lv: 1.3, thin: 90, tone: 1300, life: 2.6, soft: 0.7, to }); // prettier-ignore
    },
  },
  bossdown: {
    lo: 1,
    d: 3.6,
    n: 1,
    at: -11,
    ch: 2,
    hp: 64,
    *make(k) {
      // everything stops for this one: a drum the size of a barn, and the air going out of the street
      const to = k.space('wide', 0.7),
        d = k.drive(3, k.gain(0.8, to));
      k.drum(0.003, { hz: [200, 74, 0.12], lv: 0.5, tau: 0.26, to: d });
      k.drum(0.003, { hz: [460, 176, 0.09], lv: 0.5, tau: 0.13, to: d });
      k.burst(0.003, { type: 'bandpass', f: [2400, 800, 0.02], q: 0.5, lv: 1.2, up: 0.0003, tau: 0.008, to });
      k.burst(0.003, { kind: 'pink', f: [3400, 320, 0.24], lv: 1.5, tau: 0.07, to: d });
      k.burst(0.003, { type: 'bandpass', f: [1100, 480, 0.2], q: 0.8, lv: 1.1, tau: 0.06, to: d });
      yield;
      for (const hz of [110, 146.8, 220, 293.7]) brass(k, 0.12, hz, 1.1, { lv: 0.17, bright: 1200, up: 0.25, bend: [1, 0.89], stay: 0.3, off: 0.35, to });
    },
  },
  // ---------- help from above ----------
  duster: {
    lo: 1,
    d: 4.4,
    n: 1,
    at: -13,
    hp: 75,
    make(k) {
      // the crop duster, flat out just over the roofs. It is closest 2.2 seconds in
      const vol = k.gain(0, k.space('street', 0.3)),
        lp = k.filt('lowpass', 3000, 0.7, vol),
        d = k.drive(2.6, lp),
        src = [];
      const pipe = k.filt('highpass', 120, 0.7, k.filt('peaking', 540, 0.8, k.filt('peaking', 1300, 0.9, d, 8), 10));
      for (const [hz, v, t] of [[92, 0.4, 'sawtooth'], [93.1, 0.36, 'sawtooth'], [184.5, 0.3, 'square'], [46, 0.2, 'square']]) src.push(k.tone(t, hz, 0, 4.4, k.gain(v * 0.5, pipe)).detune); // prettier-ignore
      const n = k.gain(0, d);
      k.noise('pink', 0, 4.4, k.filt('bandpass', 1500, 0.6, n));
      const c = k.tone('sawtooth', 92, 0, 4.4, k.gain(0.9, n.gain));
      src.push(c.detune);
      pass(k, 4.4, 2.2, 62, 42, src, vol, lp);
    },
  },
  jets: {
    d: 5,
    n: 1,
    at: -11.5,
    hp: 75,
    *make(k) {
      // two fast ones. You hear them when they are already on top of you, 1.9 seconds in, and the ground bounces them back
      const vol = k.gain(0, k.space('prairie', 0.5)),
        lp = k.filt('lowpass', 3000, 0.5, vol),
        d = k.drive(2.2, lp),
        n = k.gain(1.2, d),
        dl = k.c.createDelay(0.05),
        src = [];
      k.noise('pink', 0, 5, k.filt('highpass', 160, 0.6, k.filt('peaking', 900, 0.5, n, 5)));
      k.noise('brown', 0, 5, k.gain(0.45, d), 1.6);
      n.connect(dl);
      dl.connect(k.gain(0.75, d));
      const N = 100,
        q = new Float32Array(N);
      for (let i = 0; i < N; i++) q[i] = 0.0006 + 0.006 * (1 - 1 / (1 + Math.pow(((i / N) * 5 - 1.9) * 1.1, 2)));
      dl.delayTime.setValueCurveAtTime(q, 0, 5);
      for (const hz of [1750, 1795, 2640]) src.push(k.tone('sawtooth', hz, 0, 5, k.gain(0.035, d)).detune);
      yield;
      pass(k, 5, 1.9, 150, 95, src, vol, lp);
      k.burst(1.95, { kind: 'pink', f: [1900, 240, 2], lv: 0.9, up: 0.1, tau: 0.75, to: k.space('prairie', 0.6) }); // the roar hangs behind them
    },
  },
  crate: {
    d: 3,
    n: 1,
    at: -16,
    use: [],
    make(k) {
      // a parachute snapping in the wind, a box landing, and then somebody is glad to see it. It lands 1 second in
      const to = k.space('street', 0.35);
      for (let i = 0; i < 11; i++) {
        const t = 0.02 + i * 0.087 + k.r(0, 0.02),
          lv = 1.1 + i * 0.13;
        k.burst(t, { kind: 'pink', type: 'bandpass', f: [k.r(600, 1000), 320, 0.06], q: 0.7, lv, up: 0.008, tau: 0.026, to });
        k.burst(t, { type: 'bandpass', f: [k.r(1700, 2600), 1100, 0.03], q: 0.8, lv: lv * 0.22, up: 0.003, tau: 0.012, to });
      }
      k.drum(1, { hz: [190, 78, 0.06], lv: 1, tau: 0.08, to: k.drive(2, to) });
      timber(k, 1, 5, 0.06, k.gain(0.8, to));
      for (const [t, hz, lv] of [[1.3, 659.3, 0.55], [1.46, 987.8, 0.5], [1.46, 493.9, 0.3]]) k.ring(t, { hz, parts: BELL, lv, up: 0.004, to: k.filt('lowpass', 4200, 0.6, to) }); // prettier-ignore
    },
  },
  dark: {
    d: 1.3,
    n: 1,
    at: -17,
    make(k) {
      // the power goes: a breaker, and everything that hummed runs down
      const to = k.space('street', 0.4, k.drive(1.6));
      k.knock(0.003, { hz: 620, q: 0.5, lv: 2.4, tau: 0.003, to });
      k.drum(0.003, { hz: [220, 110, 0.03], lv: 0.4, tau: 0.03, to });
      const g = k.gain(0, k.filt('highpass', 220, 0.6, k.filt('lowpass', 2600, 1.5, to))),
        s = k.tone('sawtooth', 480, 0.02, 1, g);
      k.slide(s.frequency, 0.02, 480, 70, 0.8);
      k.hit(g.gain, 0.02, 0.55, 0.01, 0.2, 0.2);
    },
  },
  light: {
    d: 0.9,
    n: 1,
    at: -19,
    make(k) {
      const to = k.space('street', 0.4, k.drive(1.6)),
        g = k.gain(0, k.filt('highpass', 220, 0.6, k.filt('lowpass', 2800, 1.5, to))),
        s = k.tone('sawtooth', 90, 0.02, 0.8, g);
      k.knock(0.003, { hz: 700, q: 0.5, lv: 2.4, tau: 0.003, to });
      k.slide(s.frequency, 0.02, 90, 470, 0.32);
      k.hit(g.gain, 0.02, 0.6, 0.15, 0.08, 0.2);
    },
  },
  star: {
    d: 2.2,
    n: 3,
    at: -15,
    hp: 110,
    make(k, v) {
      // one, two, three, each a step higher up the hill
      const to = k.space('rink', 0.35),
        f = [587.33, 739.99, 880][v];
      k.drum(0.003, { hz: [200, 98, 0.06], lv: 0.7, tau: 0.12, to: k.drive(2, to) });
      for (const [t, m, lv] of [[0.003, 1, 0.8], [0.1, 1.5, 0.7], [0.2, 2, 0.75]]) k.ring(t, { hz: f * m, parts: BELL, lv, up: 0.002, long: 0.9, to }); // prettier-ignore
      for (const m of [0.5, 0.75, 1]) brass(k, 0.003, f * m, 0.5, { lv: 0.28, bright: 2600, up: 0.03, off: 0.18, to });
    },
  },
  // ---------- the screens ----------
  tap: { d: 0.12, n: 3, at: -25, hp: 220, make: (k, v) => { k.knock(0.001, { hz: [760, 820, 710][v], q: 0.7, lv: 1, tau: 0.0012 }); k.drum(0.001, { hz: [520, 300, 0.012], lv: 0.5, up: 0.001, tau: 0.007 }); } }, // prettier-ignore
  order: {
    d: 0.45,
    n: 3,
    at: -24,
    hp: 240,
    make(k, v) {
      // somebody keys a radio: a click, a scrap of static, two short notes, and off again
      const to = k.space('room', 0.2);
      k.knock(0.002, { hz: 1500, q: 0.7, lv: 0.6, tau: 0.0015, to });
      k.burst(0.01, { type: 'bandpass', f: [2100, 1700, 0.1], q: 1.1, lv: 0.45, up: 0.006, tau: 0.05, to });
      k.ring(0.03, { hz: [620, 660, 590][v], parts: [[1, 1, 0.05], [2, 0.25, 0.03]], lv: 0.4, up: 0.004, to }); // prettier-ignore
      k.ring(0.115, { hz: [830, 880, 790][v], parts: [[1, 1, 0.06], [2, 0.25, 0.03]], lv: 0.42, up: 0.004, to }); // prettier-ignore
      k.knock(0.2, { hz: 1200, q: 0.7, lv: 0.5, tau: 0.0015, to });
    },
  },
  open: {
    d: 0.4,
    n: 1,
    at: -25,
    hp: 180,
    make(k) {
      // a folder on a wooden desk
      const to = k.space('room', 0.35);
      k.burst(0.002, { kind: 'pink', type: 'bandpass', f: [700, 2100, 0.09], q: 1, lv: 1.2, up: 0.03, tau: 0.028, to });
      k.knock(0.075, { hz: 640, q: 0.8, lv: 0.7, to });
      k.ring(0.08, { hz: 392, parts: [[1, 1, 0.07], [2, 0.3, 0.04]], lv: 0.35, up: 0.003, to }); // prettier-ignore
    },
  },
  shut: {
    d: 0.35,
    n: 1,
    at: -26,
    hp: 200,
    make(k) {
      const to = k.space('room', 0.35);
      k.burst(0.002, { kind: 'pink', type: 'bandpass', f: [2300, 800, 0.08], q: 0.9, lv: 1.5, up: 0.015, tau: 0.024, to });
      k.knock(0.06, { hz: 590, q: 0.6, lv: 1, tau: 0.0025, to });
      k.ring(0.06, { hz: 330, parts: [[1, 1, 0.05], [2, 0.5, 0.03]], lv: 0.22, up: 0.003, to }); // prettier-ignore
    },
  },
  buy: {
    d: 1.0,
    n: 1,
    at: -20,
    hp: 160,
    make(k) {
      // the till: keys, drawer, bell
      const to = k.space('room', 0.3);
      k.knock(0.002, { hz: 420, q: 0.7, lv: 1, to });
      k.drum(0.002, { hz: [240, 130, 0.03], lv: 0.9, tau: 0.03, to });
      k.burst(0.05, { kind: 'pink', type: 'bandpass', f: [900, 1900, 0.09], q: 0.9, lv: 0.9, up: 0.02, tau: 0.03, to });
      k.knock(0.15, { hz: 300, q: 0.8, lv: 1, to });
      k.ring(0.155, { hz: 1568, parts: [[1, 1, 0.2], [2.01, 0.45, 0.11], [2.99, 0.3, 0.06]], lv: 0.5, up: 0.001, to }); // prettier-ignore
      for (const t of [0.19, 0.24]) k.ring(t, { hz: k.r(3100, 3900), parts: [[1, 1, 0.04], [1.48, 0.6, 0.025]], lv: 0.14, to }); // prettier-ignore
    },
  },
  build: {
    d: 1.6,
    n: 1,
    at: -18,
    hp: 120,
    *make(k) {
      // last nail, step back, look at it
      const to = k.space('street', 0.3);
      for (const [t, v] of [[0.002, 0.7], [0.16, 1]]) { // prettier-ignore
        k.knock(t, { hz: 480, q: 0.6, lv: v * 2, to });
        k.ring(t, { hz: 2250, parts: [[1, 1, 0.035], [1.62, 0.6, 0.02]], lv: 0.3 * v, to }); // prettier-ignore
        k.drum(t, { hz: [240, 130, 0.03], lv: v * 0.4, tau: 0.03, to });
      }
      guitar(k, 0.34, 1.2, [[0, 62, 0.9]], { lv: 0.5, life: 2, soft: 0.45, to }); // prettier-ignore
      yield;
      guitar(k, 0.37, 1.2, [[0, 66, 0.9]], { lv: 0.45, life: 2, soft: 0.45, seed: 6, to }); // prettier-ignore
      yield;
      guitar(k, 0.4, 1.2, [[0, 69, 0.9]], { lv: 0.45, life: 2, soft: 0.45, seed: 8, to }); // prettier-ignore
    },
  },
  no: {
    d: 0.42,
    n: 1,
    at: -23,
    hp: 150,
    make(k) {
      // a door that will not open: two dull knocks, the second one lower. Not a buzzer
      const to = k.filt('lowpass', 2600, 0.7, k.space('room', 0.35));
      for (const [t, hz] of [[0.002, 1], [0.13, 0.84]]) { // prettier-ignore
        k.knock(t, { hz: 470 * hz, q: 0.45, lv: 2.6, tau: 0.004, to });
        k.drum(t, { hz: [420 * hz, 300 * hz, 0.03], lv: 0.28, tau: 0.035, to });
        k.burst(t, { kind: 'pink', type: 'bandpass', f: [1200 * hz, 700 * hz, 0.04], q: 0.8, lv: 1.7, tau: 0.02, to });
      }
    },
  },
  coin: {
    d: 0.55,
    n: 3,
    at: -23,
    hp: 500,
    make(k, v) {
      const to = k.filt('lowpass', 7500, 0.7, k.space('room', 0.3));
      for (let i = 0; i < 4; i++) k.ring(0.002 + i * 0.045 + k.r(0, 0.012), { hz: 2100 * [1, 1.07, 0.95][v] * (1 + i * 0.09), off: 0.01, parts: [[1, 1, 0.06], [1.52, 0.7, 0.05], [2.35, 0.45, 0.03]], lv: 0.6, to }); // prettier-ignore
    },
  },
  ring: {
    d: 2.5,
    n: 5,
    at: -19,
    hp: 130,
    make(k, v) {
      // the phone. Everybody who calls has their own: 0 Dozer slow and heavy, 1 Nikki quick and bright, 2 Duke smooth, 3 the Fixer hardly rings at all, 4 your own people
      const to = k.space('room', 0.4),
        [a, b, rate, times, shake, lv] = [
          [870, 1010, 19, [[0, 1.25]], 0.16, 1], // prettier-ignore
          [1480, 1765, 31, [[0, 0.42], [0.62, 0.42]], 0.08, 0.9], // prettier-ignore
          [1090, 1365, 24, [[0, 1.05]], 0.08, 1], // prettier-ignore
          [655, 742, 16, [[0, 0.3], [0.55, 0.3], [1.1, 0.3]], 0.5, 0.3], // prettier-ignore
          [1180, 1485, 26, [[0, 0.75]], 0.09, 1], // prettier-ignore
        ][v];
      for (const [t, len] of times) {
        bell(k, t + 0.002, { a, b, rate, len, lv, to });
        buzz(k, t + 0.002, len, shake, v === 0 ? 118 : 156, to);
      }
    },
  },
  text: {
    d: 0.7,
    n: 1,
    at: -22,
    hp: 160,
    make(k) {
      const to = k.space('room', 0.3);
      buzz(k, 0.002, 0.07, 0.28, 156, to);
      for (const [t, hz] of [[0.05, 880], [0.15, 1174.7]]) k.ring(t, { hz, parts: [[1, 1, 0.1], [3.9, 0.22, 0.03], [9.2, 0.06, 0.01]], lv: 0.6, up: 0.0015, to }); // prettier-ignore
    },
  },
  hang: {
    d: 0.9,
    n: 1,
    at: -21,
    hp: 180,
    make(k) {
      // the handset goes back on its hook, and the bell inside answers a little, as they did
      const to = k.space('room', 0.45);
      k.knock(0.002, { hz: 840, q: 0.5, lv: 1, tau: 0.0025, to });
      k.knock(0.055, { hz: 560, q: 0.45, lv: 1.2, tau: 0.003, to });
      k.burst(0.055, { kind: 'pink', type: 'bandpass', f: [1700, 800, 0.03], q: 0.8, lv: 0.9, tau: 0.014, to });
      k.drum(0.055, { hz: [320, 190, 0.03], lv: 0.35, tau: 0.025, to });
      k.ring(0.06, { hz: 1090, parts: [[1, 1, 0.22], [2.03, 0.4, 0.12], [2.74, 0.3, 0.07]], lv: 0.2, to }); // prettier-ignore
    },
  },
  deal: {
    d: 1.8,
    n: 1,
    at: -18,
    hp: 110,
    *make(k) {
      // a stamp comes down, and a steel guitar that likes it
      const to = k.space('street', 0.3);
      k.drum(0.002, { hz: [240, 110, 0.04], lv: 0.4, tau: 0.045, to: k.drive(2, to) });
      k.knock(0.002, { hz: 430, q: 0.5, lv: 2, tau: 0.003, to });
      yield;
      guitar(k, 0.17, 1.55, [[0, 61, 0.9], [0.06, 62, 0, 0.05], [0.24, 66, 0.9]], { lv: 0.6, life: 3, vib: 0.006, soft: 0.5, to }); // prettier-ignore
      yield;
      guitar(k, 0.17, 1.55, [[0, 65, 0.9], [0.06, 66, 0, 0.05], [0.24, 69, 0.9]], { lv: 0.5, life: 3, vib: 0.006, soft: 0.5, seed: 9, to }); // prettier-ignore
    },
  },
  rat: {
    d: 1.9,
    n: 1,
    at: -18,
    hp: 130,
    *make(k) {
      // somebody shakes a spray can and writes RAT on your wall
      const to = k.space('street', 0.35);
      for (const t of [0.002, 0.11, 0.2, 0.31]) k.ring(t + k.r(0, 0.01), { hz: 1130, off: 0.04, parts: [[1, 1, 0.025], [1.83, 0.8, 0.018], [3.2, 0.5, 0.01]], lv: 0.5, to }); // prettier-ignore
      k.burst(0.46, { type: 'bandpass', f: [3900, 3300, 0.4], q: 0.6, lv: 0.55, up: 0.025, tau: 0.035, hold: 0.3, to });
      k.burst(0.9, { type: 'bandpass', f: [4000, 3300, 0.2], q: 0.6, lv: 0.5, up: 0.02, tau: 0.03, hold: 0.1, to });
      yield;
      guitar(k, 0.5, 1.3, [[0, 44, 1], [0.1, 43, 0, 0.2]], { lv: 0.9, thin: 90, tone: 1200, life: 1.8, trem: 6, to }); // prettier-ignore
    },
  },
};

// ---------- outside: what you hear when nothing is going on ----------
Object.assign(BANK, {
  wind: {
    lo: 2,
    d: 9,
    n: 1,
    at: -24,
    avg: 1,
    ch: 2,
    loop: 1.5,
    hp: 110,
    make(k) {
      // wind over open ground: mostly low and wide, with a thin edge that comes and goes
      for (const side of [-0.7, 0.7]) {
        const p = k.pan(side);
        for (const [hz, q, lv, by, sw] of [[260, 0.7, 1, 0.4, 90], [520, 2.4, 0.5, 0.3, 170], [1050, 3, 0.16, 0.13, 260]]) { // prettier-ignore
          const g = k.gain(lv, p),
            f = k.filt('bandpass', hz, q, g);
          wobble(k, 9, g.gain, lv, by, hz + side * 9);
          wobble(k, 9, f.frequency, hz, sw, hz * 2 + side * 9);
          k.noise('pink', 0, 10.5, f);
        }
      }
    },
  },
  blizzard: {
    d: 9,
    n: 1,
    at: -22,
    avg: 1,
    ch: 2,
    lo: 2,
    loop: 1.5,
    hp: 120,
    make(k) {
      // wind that has found the eaves and the power lines, with dry snow hissing in it
      for (const side of [-0.75, 0.75]) {
        const p = k.pan(side);
        for (const [hz, q, lv, by, sw] of [[330, 0.8, 1, 0.5, 120], [690, 9, 1.1, 0.8, 230], [1120, 12, 0.5, 0.45, 300], [4200, 0.8, 0.12, 0.09, 900]]) { // prettier-ignore
          const g = k.gain(lv, p),
            f = k.filt('bandpass', hz, q, g);
          wobble(k, 9, g.gain, lv, by, hz + side * 7);
          wobble(k, 9, f.frequency, hz, sw, hz * 2 + side * 7);
          k.noise('pink', 0, 10.5, f);
        }
      }
    },
  },
  crickets: {
    d: 4,
    n: 1,
    at: -32,
    avg: 1,
    ch: 2,
    lo: 1,
    wrap: 0.5,
    hp: 1500,
    make(k) {
      for (const [hz, rate, off, lv, p] of [[4320, 2.25, 0, 1, -0.6], [4650, 2, 0.21, 0.6, 0.5], [4080, 1.75, 0.33, 0.45, 0.85], [4480, 2.5, 0.1, 0.3, -0.1]]) { // prettier-ignore
        const g = k.gain(0, k.pan(p));
        k.tone('sine', hz, 0, 4.5, g);
        g.gain.setValueAtTime(0, 0);
        for (let i = 0; i < 4 * rate; i++)
          for (let j = 0; j < 3; j++) {
            const t = i / rate + off + j * 0.036;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(lv * (0.6 + 0.2 * j), t + 0.008);
            g.gain.linearRampToValueAtTime(0, t + 0.026);
          }
      }
      for (const [hz, beat, p] of [[2950, 47, -0.5], [3160, 41, 0.5]]) { // prettier-ignore
        const far = k.gain(0, k.pan(p)),
          m = k.gain(0.5, far);
        wobble(k, 4, far.gain, 0.03, 0.016, hz);
        k.tone('sine', hz, 0, 4.5, m);
        k.tone('sine', beat, 0, 4.5, k.gain(0.5, m.gain));
      }
    },
  },
  highway: {
    lo: 2,
    d: 12,
    n: 1,
    at: -26,
    avg: 1,
    loop: 2,
    hp: 120,
    make(k) {
      for (const [hz, q, lv, by] of [[240, 0.8, 0.8, 0.4], [560, 0.9, 0.5, 0.4]]) { // prettier-ignore
        const g = k.gain(lv);
        wobble(k, 12, g.gain, lv, by, hz);
        k.noise('pink', 0, 14, k.filt('bandpass', hz, q, g));
      }
    },
  },
  rain: {
    lo: 1,
    d: 4,
    n: 1,
    at: -25,
    avg: 1,
    ch: 2,
    loop: 1,
    hp: 250,
    make(k) {
      for (const p of [-0.7, 0.7]) {
        const to = k.pan(p);
        k.noise('pink', 0, 5, k.filt('bandpass', 2600, 0.4, k.gain(0.5, to)));
        for (const [hz, lv] of [[1300, 5], [2900, 6], [780, 3]]) k.noise('grit', 0, 5, k.filt('bandpass', hz, 1.6, k.gain(lv, to)), k.r(0.8, 1.2)); // prettier-ignore
      }
    },
  },
  thunder: {
    d: 6.5,
    n: 2,
    at: -17,
    lo: 2,
    hp: 75,
    make(k, v) {
      // the sky tears, and then it rolls away over the fields
      const to = k.space('prairie', 0.6, k.drive(1.4));
      if (v) for (let i = 0; i < 5; i++) k.burst(0.01 + i * 0.045 + k.r(0, 0.03), { type: 'bandpass', f: [k.r(2200, 3400), 700, 0.2], q: 0.5, lv: 1.1, up: 0.002, tau: 0.06, to });
      for (let i = 0; i < 9; i++) {
        const t = (v ? 0.1 : 0.02) + i * 0.42 + k.r(0, 0.3),
          f = Math.exp(-i / 4);
        k.burst(t, { kind: 'pink', f: [300 + 1500 * f, 180 + 200 * f, 0.9], lv: 1.6 * (0.35 + f) * k.r(0.5, 1), up: k.r(0.03, 0.16), tau: k.r(0.25, 0.5), to });
        k.burst(t, { kind: 'brown', f: [500, 130, 0.9], lv: 0.9 * (0.3 + f), up: 0.1, tau: 0.5, to });
      }
    },
  },
  pumpjack: {
    lo: 2,
    d: 6.5,
    n: 1,
    at: -24,
    hp: 90,
    make(k) {
      // one nod of the horse: up with a complaint, a knock at the top, down with another, a knock at the bottom
      const to = k.space('street', 0.6, k.filt('lowpass', 2600, 0.6)),
        g = k.gain(0, k.filt('bandpass', 420, 0.7, to));
      k.tone('sawtooth', 60, 0, 6.5, g);
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.16, 0.6);
      g.gain.setValueAtTime(0.16, 5.6);
      g.gain.linearRampToValueAtTime(0, 6.4);
      creak(k, 0.5, 0.95, 132, 196, 1.3, to);
      sheet(k, 1.75, 305, 0.3, 0.6, to);
      k.drum(1.75, { hz: [170, 92, 0.05], lv: 0.2, tau: 0.06, to });
      creak(k, 3.3, 0.8, 176, 108, 1.1, to);
      sheet(k, 4.5, 262, 0.26, 0.6, to);
      k.drum(4.5, { hz: [160, 88, 0.05], lv: 0.17, tau: 0.06, to });
    },
  },
  train: {
    lo: 2,
    d: 15,
    n: 1,
    at: -25,
    hp: 130,
    make(k) {
      // a long way off, blowing for the crossing: two long, one short, one long
      const to = k.space('prairie', 1.6, k.filt('lowpass', 1500, 0.5)),
        g = k.gain(0, to);
      wobble(k, 15, g.gain, 0.8, 0.22, 4);
      for (const [t, len] of [[0.1, 2.5], [3.5, 2.3], [6.7, 0.75], [8.3, 3.6]]) // prettier-ignore
        for (const [hz, lv] of [[311.1, 1], [370, 0.8], [415.3, 0.8], [493.9, 0.6], [622.3, 0.5]]) { // prettier-ignore
          const a = k.gain(0, g),
            f = k.filt('lowpass', 1700, 0.6, a);
          for (const c of [-4, 4]) {
            const s = k.tone('sawtooth', hz, t, len + 0.8, k.gain(0.5, f));
            s.detune.setValueAtTime(c - 60, t);
            s.detune.linearRampToValueAtTime(c, t + 0.12);
            s.detune.setValueAtTime(c, t + len);
            s.detune.linearRampToValueAtTime(c - 50, t + len + 0.25);
          }
          k.hit(a.gain, t, lv * 0.3, 0.09, 0.1, len);
        }
      const r = k.gain(0, to);
      k.noise('brown', 0, 15, r);
      r.gain.setValueAtTime(0, 0);
      r.gain.linearRampToValueAtTime(0.25, 7);
      r.gain.linearRampToValueAtTime(0, 14.5);
    },
  },
  dog: {
    d: 2.4,
    n: 3,
    at: -25,
    lo: 1,
    hp: 180,
    make(k, v) {
      // somebody's dog, three yards over
      const to = k.space('street', 0.9, k.filt('lowpass', 2100, 0.6));
      for (const [t, len, hz] of [[[0.01, 0.13, 330], [0.34, 0.12, 350]], [[0.01, 0.15, 290], [0.3, 0.13, 300], [0.56, 0.14, 285], [1.15, 0.16, 310]], [[0.01, 0.12, 430], [0.2, 0.1, 450], [0.38, 0.12, 440]]][v]) { // prettier-ignore
        const g = k.gain(0, to),
          s = k.tone('sawtooth', hz, t, len + 0.15);
        s.frequency.setValueAtTime(hz * 0.85, t);
        s.frequency.linearRampToValueAtTime(hz * 1.5, t + len * 0.3);
        s.frequency.exponentialRampToValueAtTime(hz * 0.7, t + len + 0.05);
        for (const [f, q, lv] of [[620, 4, 1], [1250, 5, 0.8], [2400, 6, 0.3]]) { // prettier-ignore
          const b = k.filt('bandpass', f, q, k.gain(lv, g));
          s.connect(b);
          k.noise('pink', t, len + 0.15, b);
        }
        k.hit(g.gain, t, 1, 0.012, len * 0.35, len * 0.35);
      }
    },
  },
  coyotes: {
    d: 6.5,
    n: 1,
    at: -27,
    lo: 1,
    hp: 260,
    make(k) {
      // past the edge of town: one of them starts, and then everybody has an opinion
      const to = k.space('prairie', 1.5, k.filt('lowpass', 2300, 0.6)),
        cry = (t, len, lv, ...P) => {
          const g = k.gain(0, to);
          for (const [type, x, v] of [['triangle', 1, 1], ['sine', 2, 0.3], ['sine', 3.01, 0.1]]) { // prettier-ignore
            const f = k.tone(type, P[0] * x, t, len + 0.2, k.gain(v, g)).frequency;
            f.setValueAtTime(P[0] * x, t);
            P.forEach((hz, i) => i && f.exponentialRampToValueAtTime(hz * x, t + (len * i) / (P.length - 1)));
          }
          k.hit(g.gain, t, lv, len > 0.3 ? 0.09 : 0.02, len * 0.12, len * 0.75);
        };
      cry(0.05, 1.8, 1, 430, 860, 930, 900, 610);
      cry(1.25, 1.6, 0.6, 520, 1060, 1090, 980, 700);
      for (let i = 0; i < 11; i++) cry(2.1 + i * 0.19 + k.r(0, 0.1), k.r(0.07, 0.13), k.r(0.5, 1), k.r(700, 900), k.r(1100, 1500), k.r(700, 950));
      cry(2.9, 1.9, 0.55, 600, 1190, 1240, 1100, 780);
    },
  },
  truck: {
    lo: 2,
    d: 9,
    n: 1,
    at: -24,
    hp: 90,
    make(k) {
      // a loaded semi on the Yellowhead, closest at 4.5 seconds
      const vol = k.gain(0),
        lp = k.filt('lowpass', 2000, 0.5, vol),
        src = [];
      for (const [hz, v] of [[87, 0.35], [130.5, 0.25], [174, 0.2]]) src.push(k.tone('sawtooth', hz, 0, 9, k.gain(v, lp)).detune); // prettier-ignore
      k.noise('pink', 0, 9, k.filt('bandpass', 620, 0.6, k.gain(1.6, lp)));
      pass(k, 9, 4.5, 27, 38, src, vol, null);
      lp.frequency.value = 1500;
    },
  },
  jake: {
    lo: 2,
    d: 4.2,
    n: 1,
    at: -26,
    hp: 110,
    make(k) {
      // gearing down for the lights with the engine brake on
      const to = k.space('prairie', 0.9, k.filt('lowpass', 1500, 0.6)),
        g = k.gain(0, to),
        m = k.gain(0, g),
        s = k.tone('sawtooth', 96, 0, 3.2, k.filt('peaking', 420, 1, m, 8)),
        l = k.tone('sawtooth', 32, 0, 3.2, k.gain(-0.9, m.gain));
      for (const [o, hz] of [[s, 96], [l, 32]]) { // prettier-ignore
        o.frequency.setValueAtTime(hz, 0);
        o.frequency.linearRampToValueAtTime(hz * 0.72, 1.3);
        o.frequency.setValueAtTime(hz * 0.95, 1.5);
        o.frequency.linearRampToValueAtTime(hz * 0.62, 3);
      }
      k.noise('pink', 0, 3.2, k.filt('bandpass', 700, 0.8, k.gain(0.6, m)));
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(1, 0.35);
      g.gain.setValueAtTime(1, 1.3);
      g.gain.linearRampToValueAtTime(0.15, 1.42);
      g.gain.linearRampToValueAtTime(0.9, 1.6);
      g.gain.linearRampToValueAtTime(0, 3);
    },
  },
  airhorn: {
    d: 1.9,
    n: 2,
    at: -13,
    ch: 2,
    hp: 110,
    make(k, v) {
      // the horns on the roof of a big truck, straight off the air tank. 0 = get that bus out of here, 1 = so long
      const to = k.space('street', 0.55, k.drive(1.4, k.gain(0.8))),
        pipe = k.filt('peaking', 900, 0.9, k.filt('lowpass', 3600, 0.6, to), 6);
      for (const [at, len] of [[[0.004, 0.17], [0.31, 0.92]], [[0.004, 0.14], [0.27, 0.24]]][v]) // prettier-ignore
        for (const [hz, lv] of [[185, 1], [233.1, 0.9], [277.2, 0.6]]) { // prettier-ignore
          const g = k.gain(0, pipe),
            d = k.drive(2.6, g);
          for (const c of [-6, 5]) {
            const s = k.tone('sawtooth', hz, at, len + 0.5, k.gain(0.4, d));
            s.detune.setValueAtTime(c - 75, at);
            s.detune.linearRampToValueAtTime(c, at + 0.07);
            s.detune.setValueAtTime(c, at + len);
            s.detune.linearRampToValueAtTime(c - 110, at + len + 0.16);
          }
          k.hit(g.gain, at, lv * 0.34, 0.03, 0.05, len);
        }
    },
  },
  brakes: {
    d: 2.5,
    n: 2,
    at: -16,
    hp: 150,
    make(k, v) {
      // forty tonnes standing on the brakes: the tires howl, the trailer groans, and when it stands still the air lets go
      const to = k.space('street', 0.45),
        g = k.gain(0, k.filt('peaking', 1150, 1.1, to, 5)),
        m = [1, 0.93][v];
      for (const hz of [590, 655, 742, 905, 1130]) {
        const s = k.tone('sawtooth', hz * m, 0, 1.4, k.filt('bandpass', hz * 1.15 * m, 3.5, k.gain(0.5, g)));
        k.noise('brown', 0, 1.4, k.gain(110, s.detune), 1.5);
        s.frequency.setValueAtTime(hz * m, 0.5);
        s.frequency.linearRampToValueAtTime(hz * m * 0.86, 1.25);
      }
      k.noise('pink', 0, 1.4, k.filt('bandpass', 1500, 0.8, k.gain(0.9, g)));
      k.hit(g.gain, 0.004, 0.5, 0.14, 0.12, 0.72);
      creak(k, 0.3, 0.9, 96 * m, 62 * m, 0.7, to);
      k.drum(1.2, { hz: [120, 60, 0.07], lv: 0.5, tau: 0.08, to }); // and it rocks back on its springs
      k.burst(1.34, { type: 'highpass', f: [2400, 1700, 0.5], lv: 1, up: 0.004, tau: 0.17, hold: 0.1, to });
      k.burst(1.86, { type: 'highpass', f: [3000], lv: 0.5, up: 0.003, tau: 0.05, to });
    },
  },
  shove: {
    d: 1.9,
    n: 3,
    at: -16,
    hp: 85,
    make(k, v) {
      // a truck that leans on a school bus: the bumper hits, tin folds, tires get dragged sideways
      const to = k.space('street', 0.45, k.drive(1.4));
      k.drum(0.003, { hz: [170, 66, 0.07], lv: 0.8, tau: 0.09, to });
      sheet(k, 0.003, [228, 204, 251][v], 1.1, 0.8, to);
      creak(k, 0.1, 0.8, [120, 104, 136][v], [82, 90, 76][v], 0.9, to);
      sheet(k, [0.44, 0.36, 0.52][v], [412, 366, 455][v], 0.5, 0.6, to);
      k.burst(0.1, { kind: 'pink', type: 'bandpass', f: [1000, 560, 0.9], q: 0.7, lv: 0.9, up: 0.16, tau: 0.2, hold: 0.4, to });
    },
  },
  rigs: {
    lo: 1,
    d: 3,
    n: 1,
    at: -19,
    avg: 1,
    loop: 0.3,
    hp: 60,
    make(k) {
      // three big diesels in low gear, none of them turning over quite like the next, and the rumble of fifty tires
      const d = k.drive(2.3, k.filt('lowpass', 1700, 0.7));
      for (const [hz, v] of [[31, 1], [34.3, 0.8], [28.6, 0.7]]) { // prettier-ignore
        for (const [m, q] of [[1, 0.35], [1.5, 0.22], [2, 0.3], [3, 0.24]]) k.tone('sawtooth', hz * m, 0, 3.5, k.filt('peaking', 310, 0.9, k.gain(v * q * 0.4, d), 9)); // prettier-ignore
        const n = k.gain(0, k.filt('bandpass', 1150, 0.7, k.gain(1.2 * v, d)));
        k.noise('white', 0, 3.5, n);
        k.tone('sawtooth', hz * 3, 0, 3.5, k.gain(0.5, n.gain));
      }
      k.noise('brown', 0, 3.5, k.filt('lowpass', 260, 0.7, k.gain(0.7, d)));
    },
  },
  lark: {
    d: 3.2,
    n: 2,
    at: -29,
    lo: 1,
    hp: 900,
    make(k, v) {
      // a meadowlark on a fence post: a few slow whistles, then it all tumbles out
      const g = k.gain(0, k.space('prairie', 0.5)),
        s = k.tone('sine', 3000, 0, 1.9, g),
        N = [[[0, 2950, 2900, 0.2], [0.27, 3500, 3350, 0.22], [0.56, 2600, 2560, 0.17], [0.78, 3900, 2700, 0.1], [0.9, 2400, 3300, 0.09], [1.01, 3600, 2200, 0.1], [1.13, 2900, 2000, 0.09], [1.24, 3100, 1900, 0.16]], [[0, 3300, 3250, 0.22], [0.3, 2700, 2650, 0.24], [0.6, 3700, 2500, 0.1], [0.72, 2300, 3500, 0.09], [0.83, 3200, 2100, 0.1], [0.95, 2500, 1900, 0.15]]][v]; // prettier-ignore
      g.gain.setValueAtTime(0, 0);
      for (const [t, a, b, d] of N) {
        s.frequency.setValueAtTime(a, t + 0.01);
        s.frequency.exponentialRampToValueAtTime(b, t + 0.01 + d);
        g.gain.setValueAtTime(0, t + 0.01);
        g.gain.linearRampToValueAtTime(1, t + 0.03);
        g.gain.linearRampToValueAtTime(0.7, t + 0.01 + d * 0.8);
        g.gain.linearRampToValueAtTime(0, t + 0.01 + d);
      }
    },
  },
  chickadee: {
    d: 2.2,
    n: 1,
    at: -30,
    lo: 1,
    hp: 900,
    make(k) {
      // the one bird that stays all winter: fee, bee
      const g = k.gain(0, k.space('street', 0.6)),
        s = k.tone('sine', 3950, 0, 1.2, g);
      g.gain.setValueAtTime(0, 0);
      for (const [t, hz, d] of [[0.01, 3950, 0.38], [0.5, 3390, 0.2], [0.73, 3390, 0.24]]) { // prettier-ignore
        s.frequency.setValueAtTime(hz * 1.01, t);
        s.frequency.linearRampToValueAtTime(hz * 0.985, t + d);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(1, t + 0.05);
        g.gain.linearRampToValueAtTime(0.8, t + d - 0.06);
        g.gain.linearRampToValueAtTime(0, t + d);
      }
    },
  },
});

// ---------- the music of a fight: four bars in D minor that go round, in layers. Everything in it is a drum, a string or a horn ----------
const BEAT = 0.7,
  BAR = BEAT * 4,
  TURN = BAR * 4,
  S16 = BEAT / 4;
const taiko = (k, t, v, to) => {
  // a big skin: the note under it, and the stick that a phone can give
  k.drum(t, { hz: [170, 78, 0.06], lv: v * 0.36, up: 0.0015, tau: 0.13, to });
  k.drum(t, { hz: [430, 214, 0.05], lv: v * 0.42, up: 0.001, tau: 0.06, to });
  k.burst(t, { kind: 'pink', f: [2800, 480, 0.08], lv: v * 1.7, tau: 0.036, to });
  k.burst(t, { type: 'bandpass', f: [1050, 640, 0.04], q: 1.2, lv: v * 1.3, tau: 0.03, to });
};
const boot = (k, t, v, to) => {
  // a heel on a plank floor, with a spur on it
  k.drum(t, { hz: [230, 112, 0.04], lv: v * 0.22, tau: 0.035, to });
  k.knock(t, { hz: 400, q: 0.5, lv: v * 2.4, tau: 0.003, to });
  k.burst(t, { kind: 'pink', type: 'bandpass', f: [1700, 640, 0.04], q: 0.7, lv: v * 1.7, tau: 0.02, to });
  k.ring(t + 0.035, { hz: 2700, off: 0.03, parts: [[1, 1, 0.05], [1.41, 0.7, 0.04], [2.1, 0.3, 0.02]], lv: v * 0.05, to }); // prettier-ignore
};
const snare = (k, t, v, to) => {
  k.burst(t, { type: 'bandpass', f: [2300, 1700, 0.05], q: 0.5, lv: v * 1.5, tau: 0.04 + v * 0.02, to });
  k.drum(t, { hz: [320, 196, 0.02], lv: v * 0.6, tau: 0.035, to });
};
const layer = (make, at, o = {}) => ({ d: TURN, n: 1, at, avg: 1, lo: 1, wrap: 2.2, ...o, make });
Object.assign(BANK, {
  drone: {
    lo: 2,
    d: TURN,
    n: 1,
    at: -25,
    avg: 1,
    ch: 2,
    loop: 2,
    hp: 64,
    make(k) {
      // the ground everything stands on: D and A, bowed slowly, with the light changing on it
      const fit = (hz) => Math.round(hz * TURN) / TURN;
      for (const side of [-0.5, 0.5]) {
        const p = k.pan(side),
          f = k.filt('lowpass', 620, 1, p);
        wobble(k, TURN, f.frequency, 640, 220, 3 + side);
        for (const [hz, lv] of [[73.42, 0.26], [110, 0.3], [146.83, 0.36], [220, 0.3], [293.66, 0.16]]) for (const c of [0.997, 1.0025]) k.tone('sawtooth', fit(hz * (c + side * 0.002)), 0, 14, k.gain(lv * 0.4, f)); // prettier-ignore
        const b = k.gain(0.1, k.filt('bandpass', 1250, 1.2, p)); // the bow
        wobble(k, TURN, b.gain, 0.11, 0.07, 9 + side);
        k.noise('pink', 0, 14, b);
      }
    },
  },
  heart: layer((k) => {
    const to = k.space('prairie', 0.3, k.drive(1.7));
    for (let b = 0; b < 4; b++) {
      taiko(k, b * BAR + 0.002, 0.95, to);
      taiko(k, b * BAR + S16 * 3, 0.45, to);
      if (b % 2) taiko(k, b * BAR + S16 * 10, 0.35, to);
    }
    taiko(k, 3 * BAR + S16 * 13, 0.5, to);
    taiko(k, 3 * BAR + S16 * 14.5, 0.6, to);
  }, -27),
  walk: layer((k) => {
    const to = k.space('street', 0.35, k.drive(1.5));
    for (let b = 0; b < 4; b++) {
      for (const s of [4, 12]) boot(k, b * BAR + S16 * s, 0.9, to);
      for (const [s, v] of [[7, 0.3], [10, 0.5], [15, 0.25]]) taiko(k, b * BAR + S16 * s, v, to); // prettier-ignore
      for (let s = 0; s < 16; s += 2) k.burst(b * BAR + S16 * s + 0.002, { type: 'highpass', f: [4600], lv: s % 4 ? 0.07 : 0.035, up: 0.014, tau: 0.018, to });
    }
  }, -28),
  gallop: layer((k) => {
    // a low guitar with the heel of the hand on it, going at a horse's pace. Four notes, each plucked once and then used over and over
    const amp = k.filt('highpass', 95, 0.7, k.filt('peaking', 620, 0.8, k.filt('lowpass', 2900, 0.7, k.drive(2, k.gain(1, k.space('street', 0.25)))), 5)),
      note = {};
    for (const m of [34, 36, 37, 38, 39, 41]) {
      const y = string(k.sr, 0.5, [[0, m, 1]], { life: 0.75, soft: 0.34, dull: 0.4, at: 0.2, seed: m }),
        b = (note[m] = k.c.createBuffer(1, y.length, k.sr));
      b.getChannelData(0).set(y);
    }
    [38, 38, 34, 36].forEach((m, b) => {
      for (let q = 0; q < 4; q++) for (const [s, v] of [[0, 1], [2, 0.55], [3, 0.75]]) k.play(note[m + (q === 3 && s === 3 ? 3 : 0)], b * BAR + q * BEAT + s * S16 + 0.002, { lv: v * (q % 2 ? 0.8 : 1), to: amp }); // prettier-ignore
    });
  }, -27, { hp: 80 }),
  war: layer((k) => {
    const to = k.space('street', 0.4, k.drive(1.6));
    for (let b = 0; b < 4; b++) {
      for (const [s, v] of [[2, 0.25], [3, 0.35], [4, 0.9], [6, 0.3], [8, 0.35], [10, 0.3], [11, 0.4], [12, 1], [14, 0.45], [15, 0.55]]) snare(k, b * BAR + S16 * s, v * 0.8, to); // prettier-ignore
      for (const [s, v] of [[0, 1], [6, 0.7], [8, 0.9], [11, 0.6]]) taiko(k, b * BAR + S16 * s + 0.002, v, to); // prettier-ignore
    }
    for (let i = 0; i < 8; i++) snare(k, 3 * BAR + S16 * (12 + i * 0.5), 0.3 + i * 0.07, to);
  }, -26),
  horns: layer((k) => {
    const to = k.space('prairie', 0.6);
    [[146.83, 220], [146.83, 261.63], [116.54, 233.08], [130.81, 196]].forEach((c, b) => c.forEach((hz) => brass(k, b * BAR + 0.01, hz, BAR * 0.86, { lv: 0.4, bright: 1150, up: 0.5, off: 0.25, to }))); // prettier-ignore
  }, -28, { lo: 2 }),
});
// short lines for the steel guitar, in D minor. [second, note, how hard, slide]
const LINES = [
  [[[0, 60, 0.9], [0.05, 62, 0, 0.12], [1.4, 65, 0.8], [1.45, 64, 0, 0.3], [2.1, 62, 0, 0.35]], 4.4], // prettier-ignore
  [[[0, 67, 0.8], [0.1, 69, 0, 0.18], [1.4, 67, 0, 0.3], [2.1, 65, 0.7], [2.2, 62, 0, 0.5]], 4.6], // prettier-ignore
  [[[0, 57, 0.9], [0.06, 58, 0, 0.1], [1.05, 57, 0, 0.25], [2.1, 53, 0.8], [2.16, 50, 0, 0.4]], 4.4], // prettier-ignore
  [[[0, 74, 0.6], [0.12, 77, 0, 0.3], [1.5, 76, 0, 0.3], [2.4, 74, 0, 0.3]], 4.6], // prettier-ignore
];
const TWANG = [
  [[[0, 50, 1], [0.35, 53, 0.9], [0.7, 55, 1], [0.78, 56, 0, 0.08], [1.05, 55, 0.8], [1.4, 53, 0.9], [1.75, 50, 1]], 3.4], // prettier-ignore
  [[[0, 57, 1], [0.35, 55, 0.8], [0.52, 53, 0.9], [0.7, 50, 1], [1.4, 48, 0.9], [1.46, 50, 0, 0.1]], 3.2], // prettier-ignore
];
BANK.steelg = {
    lo: 1,
  d: 4.9,
  n: LINES.length,
  at: -22,
  hp: 130,
  make(k, v) {
    const [L, d] = LINES[v];
    guitar(k, 0.01, d, L, { smooth: 1, swell: 0.16, vib: 0.007, life: 6, dull: 0.2, soft: 0.42, tone: 2100, honk: 4, lv: 1, to: k.space('rink', 0.5) });
  },
};
BANK.twang = {
    lo: 1,
  d: 4,
  n: TWANG.length,
  at: -22,
  hp: 90,
  make(k, v) {
    const [L, d] = TWANG[v];
    guitar(k, 0.01, d, L, { trem: 5.7, life: 2.4, dull: 0.25, soft: 0.6, thin: 110, tone: 1700, lv: 1, to: k.space('rink', 0.4) });
  },
};
BANK.win = {
  lo: 1,
  d: 6.5,
  n: 1,
  at: -14,
  ch: 2,
  hp: 70,
  use: ['roar'],
  *make(k, v, use) {
    // you took it: horns up the hill, the drum line, the steel guitar sliding home and the whole street cheering
    const to = k.space('rink', 0.5);
    [[0.01, [293.66, 440], 0.3], [0.36, [293.66, 440], 0.14], [0.53, [369.99, 554.37], 0.14], [0.7, [440, 587.33, 739.99], 2.3]].forEach(([t, c, len]) => c.forEach((hz) => brass(k, t, hz, len, { lv: 0.5, bright: 3000, up: 0.02, off: 0.25, to }))); // prettier-ignore
    yield;
    for (const hz of [73.42, 146.83, 220]) brass(k, 0.7, hz, 2.3, { lv: 0.45, bright: 1400, up: 0.03, off: 0.3, to });
    for (const [t, lv] of [[0.01, 1], [0.36, 0.6], [0.53, 0.7], [0.7, 1.1], [1.4, 0.5], [1.75, 0.6], [2.1, 1]]) taiko(k, t, lv, k.drive(1.6, k.gain(0.8, to))); // prettier-ignore
    for (let i = 0; i < 6; i++) snare(k, 0.36 + i * 0.0583, 0.35 + i * 0.1, k.gain(0.5, to));
    yield;
    guitar(k, 0.95, 4.6, [[0, 71, 0.8], [0.08, 74, 0, 0.25], [1.5, 78, 0.8], [1.58, 81, 0, 0.3]], { smooth: 1, swell: 0.1, vib: 0.008, life: 5, dull: 0.2, soft: 0.5, lv: 0.75, to }); // prettier-ignore
    yield;
    guitar(k, 0.95, 4.6, [[0, 67, 0.8], [0.08, 69, 0, 0.25], [1.5, 71, 0.8], [1.58, 74, 0, 0.3]], { smooth: 1, swell: 0.1, vib: 0.008, life: 5, dull: 0.2, soft: 0.5, seed: 9, lv: 0.6, to }); // prettier-ignore
    k.play(use('roar', 0), 0.8, { lv: 0.5, to });
    k.play(use('roar', 0), 2.1, { lv: 0.35, rate: 1.07, to });
  },
};
BANK.lose = {
  lo: 1,
  d: 6.2,
  n: 1,
  at: -16,
  ch: 2,
  hp: 70,
  *make(k) {
    // not today: one drum, a low horn going down, and a steel guitar driving home alone
    const to = k.space('prairie', 0.6);
    taiko(k, 0.01, 1, k.drive(2, k.gain(0.9, to)));
    taiko(k, 1.6, 0.6, k.drive(2, k.gain(0.8, to)));
    for (const [t, hz, len] of [[0.02, 146.83, 1.4], [0.02, 220, 1.4], [1.6, 116.54, 2.4], [1.6, 174.61, 2.4]]) brass(k, t, hz, len, { lv: 0.4, bright: 1100, up: 0.09, off: 0.4, to }); // prettier-ignore
    yield;
    guitar(k, 0.35, 5.4, [[0, 69, 0.9], [0.9, 67, 0, 0.25], [1.25, 65, 0.8], [2.1, 64, 0, 0.2], [2.5, 62, 0, 0.5]], { smooth: 1, swell: 0.12, vib: 0.008, life: 6, dull: 0.2, soft: 0.45, lv: 1, to }); // prettier-ignore
  },
};

// ---------- building them: one after the other, while nobody is waiting for anything ----------
const bank = new Map(), // name → its recordings: { b: the samples, g: how far to turn it up }
  seed = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 17);
let queue = [],
  busy = false,
  took = 0;
function level(c, b, q) {
  // closes the seam of a bed, cuts the silence behind a bang, takes any click off its end, and measures how loud it is to an ear (or a phone) that hears little below 170 Hz
  const t0 = performance.now(),
    sr = b.sampleRate,
    ch = b.numberOfChannels,
    x = Math.round((q.loop || q.wrap || 0) * sr),
    a = Math.exp((-6.2832 * 170) / sr),
    win = Math.round(sr * 0.05);
  let n = x ? Math.round(q.d * sr) : b.length,
    top = 0,
    o = b;
  for (let h = 0; h < ch; h++) {
    const d = b.getChannelData(h);
    for (let i = 0; i < d.length; i++) if (d[i] > top || -d[i] > top) top = Math.abs(d[i]);
  }
  if (x)
    // a bed: what comes after the end is folded back over the beginning, so it goes round without a seam
    for (let h = 0; h < ch; h++) {
      const d = b.getChannelData(h);
      for (let i = 0; i < x && n + i < d.length; i++) {
        const k = i / x;
        d[i] = q.loop ? d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k) : d[i] + d[n + i];
      }
    }
  else {
    let end = 0;
    for (let h = 0; h < ch; h++) {
      const d = b.getChannelData(h);
      let i = d.length - 1;
      while (i > end && Math.abs(d[i]) < top * 0.0032) i--;
      end = Math.max(end, i);
    }
    n = Math.min(n, end + Math.round(sr * 0.03));
    o = c.createBuffer(ch, n, sr);
    for (let h = 0; h < ch; h++) {
      const y = o.getChannelData(h);
      y.set(b.getChannelData(h).subarray(0, n));
      for (let i = 0, m = Math.min(n >> 2, Math.round(sr * 0.09)); i < m; i++) y[n - 1 - i] *= Math.sin((1.5708 * i) / m);
    }
  }
  const far = q.avg ? Math.min(n, sr * 5) : n, // a bed is the same all along
    E = new Float32Array(Math.ceil(far / win));
  for (let h = 0; h < ch; h++) {
    const y = o.getChannelData(h);
    let p = 0,
      v = 0;
    for (let i = 0; i < far; i++) {
      v = a * (v + y[i] - p) + 1e-15; // the tiny push keeps silence from turning into numbers that are slow to handle
      p = y[i];
      E[(i / win) | 0] += (v * v) / (win * ch);
    }
  }
  let loud = 0;
  for (const e of E) loud = q.avg ? loud + e / E.length : Math.max(loud, e);
  const g = loud ? db(q.at) / Math.sqrt(loud) : 0,
    lim = 0.8 / (g || 1);
  if (top > lim)
    // a few peaks stick out: lean them over, so that one sound alone never goes past -2 dB and the limiter stays calm
    for (let h = 0; h < ch; h++) {
      const y = o.getChannelData(h);
      for (let i = 0; i < y.length; i++) {
        const v = Math.abs(y[i]) / lim;
        if (v > 0.6) y[i] = Math.sign(y[i]) * lim * (0.6 + 0.4 * Math.tanh((v - 0.6) / 0.4));
      }
    }
  return { b: o, g, d: n / sr, top, ms: performance.now() - t0 };
}
const RATE = [32000, 24000, 16000]; // how finely each sound is built: lo = 0, 1 or 2
async function render(name, v) {
  const q = BANK[name],
    full = clamp(ac ? ac.sampleRate : 48000, 44100, 48000),
    page = (sr) => new LOAD(q.ch || 1, Math.ceil((q.d + (q.loop || q.wrap || 0)) * sr), sr);
  let c;
  try {
    c = page(RATE[q.lo || 0]);
  } catch {
    c = page(full); // some older phones only do the full rate
  }
  const steps = q.make(bench(c, seed(name) + v * 101, q.hp), v, (n, i) => bank.get(n)[i % bank.get(n).length].b);
  if (steps && steps.next) while (!steps.next().done) if (!lab.fast) await rest(); // a big one is put together in a few short goes
  const b = await new Promise((ok, no) => {
    c.oncomplete = (e) => ok(e.renderedBuffer);
    const p = c.startRendering();
    if (p && p.then) p.then(ok, no);
  });
  return level(c, b, q);
}
const rest = () =>
  // wait for a moment when the phone has nothing better to do, but not for ever. Something that was asked for this second does not wait
  new Promise((ok) => {
    const t = performance.now(),
      look = (q) => (soon.size || performance.now() - t > (held ? 900 : 220) || (!held && q.timeRemaining() > 7) ? ok() : requestIdleCallback(look, { timeout: 70 })),
      hush = () => (!soon.size && moving() && performance.now() - t < 15000 ? setTimeout(hush, 160) : requestIdleCallback(look, { timeout: 70 })); // making a sound takes long enough to see it: not while the map moves
    if (soon.size || !W.requestIdleCallback) setTimeout(ok, soon.size ? 0 : held ? 120 : 20);
    else hush();
  });
let moving = () => false;
export const shy = (f) => void (moving = f); // f says whether the player is moving the map right now
const soon = new Set();
let held = false, // a finger is on the screen
  warm = false;
function need(names, first) {
  // these are wanted: now (first) or some time. What a sound is built from goes ahead of it
  const L = [],
    add = (n) => {
      const q = BANK[n];
      if (!q || L.includes(n) || (bank.has(n) && !queue.includes(n))) return;
      for (const m of q.use || []) add(m);
      L.push(n);
    };
  names.forEach(add);
  if (!L.length) return;
  for (const n of L) if (!bank.has(n)) bank.set(n, []);
  if (first && names.length < 3) for (const n of L) soon.add(n);
  queue = queue.filter((n) => !first || !L.includes(n));
  const more = L.filter((n) => !queue.includes(n));
  queue = first ? [...more, ...queue] : [...queue, ...more];
  work();
}
async function warmUp() {
  // the raw material, one piece at a time: four kinds of noise and the echoes the fight is made with
  warm = true;
  const c = new LOAD(1, 64, 44100);
  for (const k of ['white', 'pink', 'brown', 'grit']) {
    hiss(c, k);
    if (!lab.fast) await rest();
  }
  for (const [p, r, ch] of [['room', 0, 1], ['street', 0, 1], ['prairie', 0, 1], ['wide', 0, 1], ['rink', 0, 1], ['street', 1, 1], ['street', 1, 2], ['street', 0, 2], ['prairie', 1, 2], ['rink', 1, 2]]) { // prettier-ignore
    try {
      place(c, p, RATE[r], ch);
    } catch {
      /* made later, by the sound that wants it */
    }
    if (!lab.fast) await rest();
  }
}
async function work() {
  if (busy || !LOAD) return;
  busy = true;
  const cover = DOC && DOC.getElementById('load'); // the picture over the town while it opens: nothing can be heard before your street is there, so it goes first
  while (cover && !cover.hidden && !soon.size) await new Promise((ok) => setTimeout(ok, 150));
  while (queue.length) {
    const n = queue.shift();
    if (!warm && !SCREENS.includes(n)) await warmUp();
    for (let v = 0; v < BANK[n].n; v++) {
      const t = performance.now();
      try {
        bank.get(n).push(await render(n, v));
      } catch (e) {
        if (lab.loud) console.error('sound', n, v, e); // this one stays silent, the game goes on
      }
      took += performance.now() - t;
      if (late && late.n === n && performance.now() < late.t) {
        const q = late;
        late = null;
        if (live()) q.f();
      }
      if (!lab.fast) await rest();
    }
    soon.delete(n);
  }
  busy = false;
}
const has = (n) => !!(bank.get(n) || []).length;
let late = null; // something that was wanted before its sound was ready: { n name, t until when it still makes sense, f play it }

// ---------- the live page: where everything meets ----------
let ac = null, // made at the first touch, never before
  bus = null,
  off = false, // the player turned it off
  where = () => ({ pan: 0, near: 1 }),
  air = null; // () → { night, snow, wind, rain }, if the game gives us one
try {
  off = localStorage.getItem(KEY) === 'off';
} catch {
  /* private window: on, until they turn it off */
}
const DOC = W.document,
  now = () => ac.currentTime,
  live = () => !!ac && !off && (lab.ctx || (ac.state === 'running' && !(DOC && DOC.hidden)));
function wire() {
  const g = (v, to) => {
      const n = ac.createGain();
      n.gain.value = v;
      n.connect(to);
      return n;
    },
    clip = ac.createWaveShaper(),
    lim = ac.createDynamicsCompressor(),
    hp = ac.createBiquadFilter(),
    N = 4097,
    c = new Float32Array(N);
  // the last gate: straight up to 0.62, then it leans over and never gets past 0.86, whatever happens in front of it
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1)) * 2 - 1,
      v = Math.abs(x);
    c[i] = Math.sign(x) * (v < 0.62 ? v : 0.62 + 0.24 * Math.tanh((v - 0.62) / 0.24));
  }
  clip.curve = c;
  clip.connect(ac.destination);
  for (const [k, v] of [['threshold', -9], ['knee', 5], ['ratio', 12], ['attack', 0.002], ['release', 0.12]]) lim[k].value = v; // prettier-ignore
  hp.type = 'highpass';
  hp.frequency.value = 52;
  // the limiter only leans on the peaks. It turns everything up by 4 dB by itself (measured), which the gain in front of it takes back and more
  const pre = g(0.44, lim);
  lim.connect(clip);
  hp.connect(pre);
  bus = { lim, pre };
  bus.all = g(0, hp);
  bus.hush = g(1, bus.all); // everything that stops for a Boss
  bus.duck = g(1, bus.hush); // everything that gives way to a bang
  bus.ui = g(1.4, bus.all);
  bus.top = g(1, bus.all);
  // how the fight is balanced: shooting is the floor, things that blow up stand on it, and what you must not miss stands on top of that
  bus.boom = g(0.72, bus.hush);
  bus.gun = g(0.36, bus.duck);
  bus.floor = g(1, bus.duck); // engines, the back row, the music and the wind: they dip a little under every volley in front
  bus.loop = g(0.32, bus.floor);
  // the back row: shooting that is not in front right now. Thin and soft, so the volleys in front have room around them
  const thin = ac.createBiquadFilter();
  thin.type = 'highpass';
  thin.frequency.value = 330;
  thin.Q.value = 0.5;
  thin.connect(bus.floor);
  bus.back = g(0.13, thin);
  bus.dull = ac.createBiquadFilter();
  bus.dull.type = 'lowpass';
  bus.dull.frequency.value = 9000;
  bus.dull.connect(bus.floor);
  bus.amb = g(1.25, bus.dull);
  bus.music = g(0.46, bus.floor);
}
const duck = (to, hold, back) => {
  const g = bus.duck.gain;
  g.setTargetAtTime(to, now(), 0.012);
  g.setTargetAtTime(1, now() + hold, back);
};

// ---------- pressing play ----------
const LIMIT = { gun: 5, back: 5, boom: 5, hit: 3, crowd: 3, ev: 6, ui: 5, amb: 5, music: 3 }, // how many of each may sound at once
  voices = [],
  was = {};
function hush(v, s = 0.03) {
  // let go of a sound without a click
  if (v.gone) return;
  v.gone = 1;
  try {
    v.g.gain.cancelScheduledValues(now());
    v.g.gain.setTargetAtTime(0, now(), s / 4);
    v.s.stop(now() + s);
  } catch {
    /* it had already stopped */
  }
  voices.splice(voices.indexOf(v), 1);
}
function play(name, o = {}) {
  // o: g how loud (1 = as built), pan, near 0..1, at seconds from now, rate, to which bus, k what it counts as, v which version
  const L = bank.get(name);
  if (!L || !L.length) {
    need([name], 1);
    return null;
  }
  const k = o.k || 'ev',
    lv = o.g ?? 1;
  if (lv < 0.01) return null;
  const same = voices.filter((v) => v.k === k);
  if (same.length >= (LIMIT[k] || 4)) {
    // the one that is nearly over makes room
    const old = same.reduce((a, b) => (a.lv * (a.end - now()) < b.lv * (b.end - now()) ? a : b));
    if (old.keep && !o.keep) return null;
    hush(old);
  }
  let i = o.v ?? Math.floor(Math.random() * L.length);
  if (o.v === undefined && L.length > 1 && i === was[name]) i = (i + 1) % L.length;
  i %= L.length;
  was[name] = i;
  const q = L[i],
    s = ac.createBufferSource(),
    g = ac.createGain(),
    rate = o.rate ?? any(0.96, 1.04),
    t = now() + 0.004 + (o.at || 0),
    near = o.near ?? 1;
  s.buffer = q.b;
  s.playbackRate.value = rate;
  g.gain.value = q.g * lv;
  let to = bus[o.to || 'gun'],
    pan = null;
  if (ac.createStereoPanner && (o.pan || o.fly)) {
    pan = ac.createStereoPanner();
    pan.pan.value = clamp(o.pan || 0, -1, 1) * 0.8;
    pan.connect(to);
    to = pan;
  }
  g.connect(to);
  if (near < 0.72) {
    // far off: the top goes first
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900 + 9500 * Math.pow(near, 1.4);
    f.Q.value = 0.5;
    f.connect(g);
    s.connect(f);
  } else s.connect(g);
  const v = { s, g, pan, k, lv, name, t, keep: o.keep, end: t + q.b.duration / rate };
  s.onended = () => {
    g.disconnect();
    if (pan) pan.disconnect();
    const j = voices.indexOf(v);
    if (j >= 0) voices.splice(j, 1);
  };
  s.start(t, o.from || 0);
  voices.push(v);
  return v;
}
// beds: sounds that go round and round. Say how loud you want one, and it starts, follows and stops by itself
const beds = new Map();
function bed(name, lv, o = {}) {
  let q = beds.get(name);
  const t = now(),
    tau = o.tau ?? 0.5;
  if (!q) {
    if (lv < 0.006) return;
    if (!has(name)) {
      need([name], 1);
      return;
    }
    const r = bank.get(name)[0],
      s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = r.b;
    s.loop = true;
    s.loopEnd = r.d;
    g.gain.value = 0;
    q = { s, g, k: r.g, lv: 0, pan: null, p: 0, rate: 1, to: o.to };
    let to = bus[o.to || 'amb'];
    if (o.pan !== undefined && ac.createStereoPanner) {
      q.pan = ac.createStereoPanner();
      q.pan.connect(to);
      to = q.pan;
    }
    g.connect(to);
    s.connect(g);
    // the layers of the music all count from the same moment, so one that joins later is in step
    if (o.sync !== undefined) s.start(Math.max(t, o.sync), t > o.sync ? (t - o.sync) % r.d : 0);
    else s.start(t, Math.random() * r.d);
    beds.set(name, q);
  }
  q.seen = t;
  if (Math.abs(q.lv - lv) > 0.012 || (lv < 0.006 && q.lv)) {
    q.lv = lv < 0.006 ? 0 : lv;
    q.g.gain.setTargetAtTime(q.lv * q.k, t, tau);
    q.out = q.lv ? 0 : t + tau * 6;
  }
  if (q.pan && Math.abs(q.p - o.pan) > 0.04) q.pan.pan.setTargetAtTime((q.p = o.pan) * 0.7, t, 0.1);
  if (o.rate && Math.abs(q.rate - o.rate) > 0.015) q.s.playbackRate.setTargetAtTime((q.rate = o.rate), t, 0.12);
}
function sweep() {
  // beds that have faded out are switched off
  for (const [n, q] of beds)
    if (q.out && now() > q.out) {
      try {
        q.s.stop();
        q.g.disconnect();
        if (q.pan) q.pan.disconnect();
      } catch {
        /* already gone */
      }
      beds.delete(n);
    }
}

// ---------- a fight ----------
const MANY = { goon: 10, sparky: 6, pirate: 3, drone: 4, rocket: 4, boss: 5 }, // people in a squad, for how thick a volley is
  ARMS = {
    // what each squad sounds like when it fires, by gear: [one or two left, the whole squad, how loud, pitch]
    goon: [['shotgun', 'shotguns', 1, 1], ['rifle', 'rifles', 1, 1], ['auto', 'autos', 1, 1]], // prettier-ignore
    sparky: [['rifle', 'rifles', 0.95, 0.88], ['tower', 'rifles', 1, 0.94], ['sniper', 'snipers', 1, 1]], // prettier-ignore
    ice: [['mgun', 'mgun', 1, 1], ['mgun', 'mgun', 1.1, 0.92], ['tank', 'tank', 1, 1]], // prettier-ignore
    pirate: [['rifle', 'rifles', 0.8, 1.14], ['mgun', 'mgun', 0.85, 1.14], ['mgun', 'mgun', 0.95, 1.07]], // prettier-ignore
    drone: [['auto', 'auto', 0.6, 1.3], ['auto', 'auto', 0.75, 1.24], ['auto', 'autos', 0.7, 1.2]], // prettier-ignore
    rocket: [['launch', 'launch', 0.9, 1.08], ['launch', 'launch', 1, 1], ['launch', 'launch', 1.1, 0.93]], // prettier-ignore
    boss: [['shotgun', 'shotguns', 1, 0.92], ['mgun', 'rifles', 1, 0.92], ['auto', 'autos', 1.1, 0.9]], // prettier-ignore
  },
  BASE = { cannon: 'cannon', tower: 'tower', hid: 'zap' },
  PLANK = { hq: 1, yard: 1, hut: 1 }, // what a building is made of when it comes down; the rest is steel
  PANES = { shop: 1, barracks: 1 };
let F = null; // the fight we are listening to
const loudness = (near) => 0.14 + 0.86 * Math.pow(near, 1.3);
const gone = (k, s) => {
  // not again so soon
  const t = now();
  if (F.last[k] !== undefined && t - F.last[k] < s) return true;
  F.last[k] = t;
  return false;
};
function boom(x, y, size, at = 0, lv = 1) {
  const p = where(x, y),
    n = ['boomS', 'boomM', 'boomL'][size];
  if (gone('boom' + size + (at ? 'later' : ''), [0.24, 0.2, 0.1][size])) return; // two at once are one
  play(n, { k: 'boom', to: 'boom', g: loudness(p.near) * lv, near: p.near, pan: p.pan, at, rate: any(0.92, 1.06) });
  F.noise += 0.25 + size * 0.2;
  if (at < 0.05 && size) duck([1, 0.55, 0.4][size] + 0.25 * (1 - p.near), 0.07 + size * 0.05, 0.13 + size * 0.05);
}
function guns(r) {
  // A hundred shots a second is a wall, not a fight. Every squad saves up its shots and lets them go as a volley, the nearest and the biggest first.
  // About three volleys a second stand in front, a few more play softly behind them, and everything else is in the far rumble of the 'rattle' bed
  const t = now(),
    A = F.acc;
  let steel = null;
  F.room = Math.min(3, F.room + clamp(t - F.was, 0, 0.3) * 6.5);
  F.was = t;
  for (const s of r.shots || []) {
    const p = where(s.x, s.y);
    if (s.heal) {
      if (!gone('patch', 1.1)) play('patch', { k: 'hit', g: 0.9 * loudness(p.near), near: p.near, pan: p.pan });
      continue;
    }
    F.noise += 0.05;
    let key, name, many, lv, rate;
    if (s.n !== undefined) {
      if (s.big || s.k === 'coil') {
        const land = 0.86 / F.fast,
          q = where(s.X, s.Y);
        play('tube', { k: 'boom', to: 'boom', g: 0.8 * loudness(p.near), near: p.near, pan: p.pan });
        if (F.fast < 2) play('whistle', { k: 'hit', g: loudness(q.near), near: q.near, pan: q.pan, at: land - 0.7 });
        boom(s.X, s.Y, 1, land, 0.9);
        continue;
      }
      key = 'n' + s.n;
      name = many = s.k === 'mg' ? 'heavy' : BASE[s.k] || 'cannon';
      lv = s.k === 'cannon' ? 1.15 : 1;
      rate = s.k === 'mg' ? 1 : 1 + (((s.n * 7) % 5) - 2) * 0.025; // every gun has its own voice
    } else {
      const u = (r.u || [])[s.u] || {},
        a = (ARMS[s.k] || ARMS.goon)[clamp(u.g ?? r.gear ?? 0, 0, 2)],
        w = s.v !== undefined && r.u[s.v];
      key = 'u' + s.u;
      name = a[0];
      many = a[1];
      lv = a[2];
      rate = a[3] * (1 + (((s.u * 5) % 7) - 3) * 0.012);
      if (s.t) boom(s.X, s.Y, s.k === 'rocket' ? 0 : 1, s.t / F.fast, 0.85);
      if (w && w.k === 'ice') steel = s;
    }
    let o = A.get(key);
    if (!o) A.set(key, (o = { n: 0, next: 0 }));
    if (!o.n) o.t = t;
    o.n++;
    Object.assign(o, { name, many, lv, rate, near: p.near, pan: p.pan });
  }
  const L = [];
  for (const o of A.values()) {
    if (!o.n || t < o.next) continue;
    if (t - o.t > 0.7) o.n = 0; // nobody had room for it, and by now it is over
    else L.push(o);
  }
  L.sort((a, b) => b.near * b.lv * (1 + 0.1 * b.n) - a.near * a.lv * (1 + 0.1 * a.n));
  let i = 0;
  for (const o of L) {
    if (F.room < 1 || i > 2) break;
    const all = o.n > 2 && o.many !== o.name,
      n = all ? o.many : o.name,
      lead = t >= F.lead,
      v = play(n, { k: lead ? 'gun' : 'back', to: lead ? 'gun' : 'back', g: loudness(o.near) * o.lv * (all ? Math.min(1.2, 0.85 + 0.05 * o.n) : 1), near: o.near, pan: o.pan, rate: o.rate * (n === 'heavy' ? 1 : any(0.97, 1.03)), at: i * 0.025 + any(0, 0.045) });
    o.n = 0;
    if (!v) continue;
    i++;
    if (lead) {
      F.lead = t + any(0.24, 0.44);
      bus.floor.gain.setTargetAtTime(0.5, t + 0.004, 0.006);
      bus.floor.gain.setTargetAtTime(1, t + 0.07, 0.09);
    }
    F.room -= n === 'heavy' || n === 'mgun' ? 1.5 : 1;
    // a nest fires burst, burst, breath. A squad needs a moment to load
    o.next = t + (n === 'heavy' ? (Math.random() < 0.4 ? any(1, 1.6) : 0.6) : n === 'mgun' || n === 'auto' ? any(0.45, 0.8) : all ? any(0.42, 0.7) : 0.16);
  }
  if (steel && !gone('ping', 0.45)) {
    const p = where(steel.X, steel.Y);
    play('ping', { k: 'hit', g: loudness(p.near), near: p.near, pan: p.pan, at: any(0.03, 0.09) });
  } else if (i && Math.random() < 0.05 && !gone('zing', 2.5)) play('zing', { k: 'hit', g: any(0.5, 0.9), pan: any(-0.8, 0.8), at: 0.05 });
}
function wrecks(r) {
  for (const b of r.boom || []) boom(b.x, b.y, 1);
  for (const b of r.sprung || []) {
    const p = where(b.x, b.y),
      o = { g: loudness(p.near), near: p.near, pan: p.pan };
    if (b.lit) play('arm', { ...o, k: 'hit' });
    else if (b.k === 'mine') boom(b.x, b.y, 1, 0, 1.1);
    else play(b.k === 'hid' ? 'rise' : 'pit', o);
  }
  for (const q of r.broke || []) {
    if (gone('wall', 0.12)) continue;
    const p = where(q.x, q.y),
      l = ((r.w || [])[q.w] || {}).l || 1;
    play(l < 2 ? 'logs' : l < 4 ? 'rock' : 'steel', { k: 'boom', to: 'boom', g: loudness(p.near), near: p.near, pan: p.pan });
  }
  for (const b of r.fell || []) {
    const p = where(b.x, b.y);
    if (b.load) boom(b.x, b.y, b.load === 'oil' ? 2 : 1, 0.06, 1.1); // a truck
    play(PANES[b.k] ? 'fallglass' : PLANK[b.k] || (b.k === 'tower' && b.l < 4) ? 'fallwood' : 'fallsteel', { k: 'boom', to: 'boom', g: loudness(p.near) * (b.k === 'hq' ? 1.25 : 1), near: p.near, pan: p.pan, rate: b.k === 'hq' ? 0.86 : any(0.95, 1.06) }); // prettier-ignore
    F.noise += 0.5;
    duck(0.45, 0.16, 0.25);
  }
}
const MINE = (r, e) => {
  const u = e.u !== undefined && (r.u || [])[e.u];
  return (e.o ?? (u ? u.o : 0)) === 0;
};
function road(r) {
  // a convoy. The engines are in engines(): this is what the drivers do about the bus in their way
  const W = r.way,
    b = W && !r.over && (r.b || []).find((q) => q.hp > 0 && !q.out); // the one in front
  if (!b || W.hold <= 0) return;
  const t = now(),
    p = where(b.x, b.y),
    o = { g: loudness(p.near), near: p.near, pan: p.pan },
    q = (F.road ||= { horn: t + 1, shove: 0, on: -1 }),
    room = W.bus - 16 - b.s;
  if (q.on !== b.n && room < 9 && b.v > 1) {
    q.on = b.n;
    play('brakes', o);
    q.horn = t + 1.5;
  }
  if (t > q.horn) {
    play('airhorn', { ...o, v: q.on < 0 ? 1 : 0 });
    q.horn = t + any(5, 10);
  }
  if (W.push && t > q.shove) {
    play('shove', { ...o, k: 'hit', g: o.g * 0.8 });
    q.shove = t + any(1.8, 3.6);
  }
}
const WHAT = {
  // what else can happen, and what it sounds like. p = where it is, me = one of yours
  drop: (r, e, p, me) => {
    const k = ((r.u || [])[e.u] || {}).k;
    if (k !== 'drone' && !gone('drop', 0.14)) play('boots', { ...p, g: p.g * 0.9 });
    if (me && !gone('hey', 1.6)) play('shout', { ...p, k: 'crowd', g: p.g * 0.8, at: 0.12 });
  },
  wake: (r, e, p) => {
    if (gone('wake', 7)) return;
    play('alarm', { ...p, keep: 1 });
    play('shout', { ...p, k: 'crowd', at: 0.5, rate: 0.95 });
  },
  break: (r, e, p, me) => {
    if (gone(me ? 'fold' : 'flee', 0.9)) return;
    if (me) {
      duck(0.45, 0.9, 0.4);
      play('fold', { ...p, to: 'top', near: 1, g: 0.9, pan: p.pan * 0.5 });
      play('groan', { ...p, k: 'crowd', at: 0.15 });
    } else {
      play('flee', { ...p, g: p.g * 0.9 });
      play('shout', { k: 'crowd', g: 0.55, at: 0.35, pan: 0, rate: 1.05 });
    }
  },
  steady: (r, e, p, me) => me && !gone('steady', 1.5) && play('steady', { ...p, near: 1, g: 0.9 }),
  down: (r, e, p, me) => !gone('lost', 0.8) && play('lost', { ...p, g: p.g * (me ? 1 : 0.55) }),
  up: (r, e, p) => !gone('up', 0.8) && play('upagain', { ...p, near: 1 }),
  flank: (r, e, p) => !gone('flank', 2) && play('flank', p),
  turn: () => {
    duck(0.3, 1, 0.4);
    play('turncoat', { to: 'top', keep: 1 });
  },
  dark: (r, e, p) => !gone('dark', 0.5) && play('dark', { ...p, near: 1 }),
  light: (r, e, p) => !gone('light', 0.5) && play('light', { ...p, near: 1 }),
  boss: (r, e, p) => {
    if (gone('boss', 1)) return;
    play('boss', { ...p, to: 'top', near: 1, g: 1, keep: 1 });
    F.heat = Math.max(F.heat, 0.55);
  },
  bossdown: (r, e, p, me) => {
    // the whole fight holds its breath
    bus.hush.gain.setTargetAtTime(0.06, now(), 0.02);
    bus.hush.gain.setTargetAtTime(1, now() + 1.05, 0.45);
    play('bossdown', { to: 'top', g: 1, rate: 1, keep: 1 });
    play(me ? 'groan' : 'roar', { to: 'top', k: 'crowd', g: 0.75, at: me ? 0.5 : 0.95, keep: 1 });
  },
  horn: (r, e, p, me) => {
    // theirs is a lower one, so you know whose people are about to get up again
    duck(0.22, 1.9, 0.5);
    play('horn', { to: 'top', g: me ? 1 : 0.7, rate: me ? 1 : 0.84, pan: p.pan * 0.3, keep: 1 });
    F.heat = Math.max(F.heat, 0.75);
  },
  call: (r, e) => {
    // the plane is closest when the first bomb lands. It crosses the screen the way it really flies
    const c = (r.cast || []).filter((q) => q.k === 'strike').pop() || {},
      wait = Math.max(0.4, (c.hit ?? r.time + 2) - r.time) / F.fast,
      jet = Math.max(0, ...(r.u || []).filter((u) => u && u.o === (e.o ?? c.o)).map((u) => u.g || 0)) > 1,
      n = jet ? 'jets' : 'duster',
      mid = jet ? 1.9 : 2.2,
      a = e.a ?? c.a ?? 0,
      dir = Math.sign(where(e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60).pan - where(e.x, e.y).pan) || 1,
      v = play(n, { to: 'boom', k: 'ev', g: 1, rate: 1, fly: 1, pan: -0.9 * dir, at: Math.max(0, wait - mid), from: Math.max(0, mid - wait), keep: 1 }); // prettier-ignore
    if (v && v.pan) {
      v.pan.pan.setValueAtTime(-0.9 * dir, now() + Math.max(0, wait - 1.2));
      v.pan.pan.linearRampToValueAtTime(0.9 * dir, now() + wait + 1.2);
    }
  },
  bomb: (r, e) => boom(e.x, e.y, 2, any(0, 0.03)),
  bus: (r, e, p) => {
    // out of the way with it
    play('shove', { ...p, g: p.g * 1.2, rate: 0.86 });
    play('fallsteel', { ...p, k: 'boom', to: 'boom', g: p.g * 0.9, at: 0.35 });
    play('airhorn', { ...p, v: 1, at: 1 });
  },
  past: (r, e, p) => play('shove', { ...p, g: p.g * 0.8 }),
  away: (r, e, p) => {
    play('airhorn', { ...p, v: 1 });
    play('groan', { k: 'crowd', g: 0.6, at: 0.35 });
  },
  crate: (r, e, p) => !gone('crate', 1) && play('crate', { ...p, near: 1, g: 1, from: 0.9, rate: 1 }), // somebody gave no warning: only the landing
};
function events(r) {
  for (const e of r.ev || []) {
    const f = WHAT[e.k];
    if (!f) continue;
    const q = where(e.x ?? 0, e.y ?? 0);
    f(r, e, { g: loudness(q.near), near: q.near, pan: q.pan }, MINE(r, e));
  }
  if (r.stars > F.stars) {
    duck(0.5, 0.9, 0.4);
    play('star', { to: 'top', v: clamp(r.stars, 1, 3) - 1, rate: 1, at: 0.25, keep: 1 });
    play('roar', { k: 'crowd', g: 0.4, at: 0.35 });
    F.heat = Math.min(1, F.heat + 0.12);
    F.stars = r.stars;
  }
}
function thrown(r) {
  // first aid on its way down: the parachute flaps, and the box lands one second into the recording
  for (const c of r.cast || []) {
    if (c.k !== 'patch' || F.cast.has(c)) continue;
    F.cast.add(c);
    const wait = ((c.hit ?? r.time) - r.time) / F.fast,
      q = where(c.x, c.y);
    if (wait < 0.25) continue;
    play('crate', { g: loudness(q.near), pan: q.pan, at: Math.max(0, wait - 1), from: Math.max(0, 1 - wait), rate: 1, keep: 1 });
    F.last.crate = now() + wait;
  }
}
function engines(r) {
  // one bed for each kind of machine, wherever the loudest of them is
  const L = { quads: [0, 0, 0], diesel: [0, 0, 0], tracks: [0, 0, 0], props: [0, 0, 0] };
  let fight = 0,
    all = 0;
  if (r.way) L.rigs = [0, 0, 0];
  for (const u of r.u || []) {
    if (!u || u.hp <= 0 || u.st === 'gone' || u.st === 'down') continue;
    all++;
    if (u.st ? u.st === 'fight' : u.t && u.go === false) fight++;
    const n = u.k === 'pirate' ? 'quads' : u.k === 'drone' ? 'props' : u.k === 'ice' ? 'diesel' : '';
    if (!n) continue;
    const p = where(u.x, u.y),
      v = Math.hypot(u.x - (u.px ?? u.x), u.y - (u.py ?? u.y)), // metres in this step
      g = loudness(p.near) * (n === 'props' ? 0.8 : v > 0.08 ? 1 : 0.34),
      put = (q, g) => {
        q[0] += g;
        if (g > q[2]) [q[1], q[2]] = [p.pan, g];
      };
    put(L[n], g);
    if (n === 'diesel' && (u.g ?? r.gear ?? 0) > 1 && v > 0.05) put(L.tracks, g);
  }
  if (r.way)
    for (const b of r.b) {
      // three big trucks: they pull hard, and idle while the bus is in the way
      if (b.hp <= 0 || b.out) continue;
      const p = where(b.x, b.y),
        g = loudness(p.near) * (0.45 + 0.55 * clamp(b.v / r.way.pace));
      L.rigs[0] += g;
      if (g > L.rigs[2]) [L.rigs[1], L.rigs[2]] = [p.pan, g];
    }
  for (const n in L) {
    const [sum, pan, most] = L[n];
    bed(n, r.over ? 0 : Math.min(1, most * 0.75 + sum * 0.14), { to: 'loop', tau: 0.18, pan, rate: n === 'tracks' ? 1 : 0.84 + 0.3 * clamp(most) });
  }
  bed('murmur', r.over ? 0 : clamp((fight / 9) * 0.9), { to: 'loop', tau: 0.9 });
  bed('rattle', r.over ? 0 : clamp(F.noise / 3), { to: 'loop', tau: 0.5 });
  // how hot it is: who is fighting, how much goes off, and the stars
  F.noise *= 0.93;
  const want = clamp(0.07 + 0.36 * (all ? fight / Math.max(6, all) : 0) + 0.34 * Math.min(1, F.noise / 2.4) + 0.11 * r.stars + (r.time > 150 ? 0.1 : 0));
  F.heat += (want - F.heat) * (want > F.heat ? 0.035 : 0.011);
}
function hear(r) {
  const t = now();
  if (!F || F.r !== r) F = { r, last: {}, acc: new Map(), cast: new Set(), room: 3, was: t, lead: 0, stars: r.stars || 0, noise: 0, heat: 0.08, fast: 1, at: t, time: r.time };
  // a replay can run four times as fast
  if (t - F.at > 0.4) {
    F.fast = clamp((r.time - F.time) / (t - F.at), 1, 6);
    F.at = t;
    F.time = r.time;
  }
  F.beat = t;
  thrown(r);
  events(r);
  wrecks(r);
  guns(r);
  engines(r);
  road(r);
}
export function battle(r) {
  // once a step while a fight runs
  if (!r || !live()) return;
  try {
    hear(r);
  } catch (e) {
    if (lab.loud) console.error('sound', e); // a noise must never stop a fight
  }
}

// ---------- the music and the outside, looked after five times a second ----------
const ease = (v, a, b) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  LAYERS = {
    // which layers play at which heat. At the start there is only the ground and a slow drum
    drone: (h) => 0.55 + 0.45 * ease(h, 0.1, 0.6),
    heart: (h) => ease(h, 0.02, 0.2) * (1 - 0.4 * ease(h, 0.7, 0.9)),
    walk: (h) => ease(h, 0.22, 0.42),
    gallop: (h) => ease(h, 0.4, 0.62),
    horns: (h) => ease(h, 0.55, 0.85),
    war: (h) => ease(h, 0.64, 0.88),
  };
let sc = { k: 'off', o: {} }, // the scene we are in
  clock = 0,
  M = null; // the music: when it started and which bar was looked at last
const SOME = {
  // what turns up now and then. gap = seconds between, first = how soon after you arrive
  home: [
    { n: 'dog', gap: [24, 70], first: [6, 20], g: 1.15 },
    { n: 'truck', gap: [20, 55], first: [3, 14], g: 0.7, go: 1 },
    { n: 'train', gap: [95, 210], first: [12, 40], g: 0.85 },
    { n: 'jake', gap: [110, 260], first: [40, 120], g: 0.8 },
    { n: 'coyotes', gap: [100, 240], first: [25, 110], g: 1, if: (o) => o.night > 0.5 && !o.rain && (o.wind || 0) < 35 },
    { n: 'pumpjack', gap: [6.5, 6.5], first: [1, 3], g: 0.75, run: [4, 7], off: [22, 50], pan: 0.35 },
    { n: 'lark', gap: [9, 26], first: [2, 8], g: 0.9, if: (o) => !o.night && !o.snow && !o.rain },
    { n: 'chickadee', gap: [14, 45], first: [3, 12], g: 0.9, if: (o) => !o.night && o.snow && (o.wind || 0) < 25 },
  ],
  town: [
    { n: 'truck', gap: [12, 34], first: [2, 9], g: 0.6, go: 1 },
    { n: 'train', gap: [80, 190], first: [10, 30], g: 0.75 },
  ],
};
let next = new Map();
const wild = (o) => clamp(((o.wind || 0) - 18) / 30); // 18 km/h is a normal day here, 48 is a blow
function outside(t) {
  const o = sc.o,
    w = wild(o),
    night = o.night > 0.5,
    snow = clamp(o.snow || 0),
    fight = sc.k === 'fight',
    soft = (sc.k === 'town' ? 0.6 : 1) * (1 - 0.3 * snow);
  if (sc.k === 'off') return;
  const storm = ease(w, 0.25, 0.9) * (snow > 0.1 ? 1 : 0.55);
  bed('wind', soft * (0.15 + 0.3 * w) * (1 - 0.6 * storm), { tau: 1.2 });
  bed('blizzard', soft * 0.6 * storm * (fight ? 0.7 : 1), { tau: 1.5 });
  bed('crickets', sc.k === 'home' && night && snow < 0.05 && !o.rain ? 0.55 * (1 - w) : 0, { tau: 1.5 });
  bed('highway', fight ? 0 : soft * (sc.k === 'town' ? 0.45 : 0.2), { tau: 1.5 });
  bed('rain', soft * Math.sqrt(clamp(o.rain || 0)) * 0.42, { tau: 1.2 });
  const cut = snow > 0.05 ? 9000 - 5600 * snow : 12000; // snow on the ground swallows the top
  if (cut !== sc.cut) bus.dull.frequency.setTargetAtTime((sc.cut = cut), t, 0.8);
  for (const e of SOME[sc.k] || []) {
    let q = next.get(e);
    if (!q) next.set(e, (q = { at: t + any(...e.first), left: e.run ? Math.round(any(...e.run)) : 0 }));
    if (t < q.at) continue;
    q.at = t + any(...e.gap);
    if (e.run && --q.left < 0) {
      q.left = Math.round(any(...e.run));
      q.at = t + any(...e.off);
      continue;
    }
    if (e.if && !e.if(o)) continue;
    const dir = Math.random() < 0.5 ? -1 : 1,
      v = play(e.n, { to: 'amb', k: 'amb', g: e.g * (1 - 0.45 * w), pan: e.pan ?? (e.go ? -0.8 * dir : any(-0.7, 0.7)), fly: e.go, rate: e.run ? 1 : undefined });
    if (v && v.pan && e.go) v.pan.pan.linearRampToValueAtTime(0.65 * dir, t + 8.5);
    if (!v && !has(e.n)) q.at = t + 3; // it is being made right now
  }
}
function score(t) {
  // the layers follow the heat. At the start of a bar a guitar may say something, never twice in a row
  const h = F ? F.heat : 0.06,
    quiet = !F || t - (F.beat || 0) > 1 ? 0.8 : 1; // nobody has gone in yet, or the fight is standing still
  if (!M) M = { at: t + 0.1, bar: 0, said: 0 };
  for (const n in LAYERS) bed(n, LAYERS[n](h) * quiet * (0.85 + 0.15 * h), { to: 'music', tau: 1.1, sync: M.at });
  const bar = Math.floor((t + 0.5 - M.at) / BAR);
  if (bar <= M.bar) return;
  M.bar = bar;
  if (bar - M.said < (h > 0.6 ? 3 : 2) || Math.random() > 0.55) return;
  M.said = bar;
  const at = M.at + bar * BAR - t;
  play(h > 0.45 ? 'twang' : 'steelg', { to: 'music', k: 'music', g: 0.55 + 0.35 * h, at: Math.max(0, at), rate: 1, pan: any(-0.4, 0.4) });
}
function tick() {
  if (!live()) return;
  try {
    const t = now();
    if (air) Object.assign(sc.o, air());
    if (F && t - F.beat > 0.45) for (const n of ['quads', 'diesel', 'tracks', 'props', 'murmur', 'rattle']) bed(n, 0, { to: 'loop', tau: 0.25 }); // the fight is paused
    outside(t);
    if (sc.k === 'fight' && !(F && F.r.over)) score(t);
    else if (M) {
      for (const n in LAYERS) bed(n, 0, { to: 'music', tau: 0.35 });
      M = null;
    }
    sweep();
  } catch (e) {
    if (lab.loud) console.error('sound', e);
  }
}
function end(k) {
  if (has(k)) play(k, { to: 'top', k: 'ui', g: 1, rate: 1, at: 0.1, keep: 1 });
  else {
    late = { n: k, t: performance.now() + 1500, f: () => end(k) };
    need([k], 1);
  }
}
export function scene(k, o = {}) {
  // 'home' | 'town' | 'fight' | 'win' | 'lose' | 'off'. o = { night 0..1, snow 0..1, wind km/h, rain 0..1 }: call it again when any of them changes
  if (k === sc.k && !Object.keys(o).length) return; // nothing new: may be asked as often as you like
  const old = sc.k,
    over = k === 'win' || k === 'lose';
  if (over && old === 'still') return; // asked twice: one ending is enough
  sc = { k: over ? 'still' : k, o: { ...sc.o, ...o } };
  if (k === 'fight') need(FIGHT, 1);
  if (!live()) return;
  try {
    if (k !== old) {
      next = new Map();
      if (old === 'fight') F = k === 'fight' ? F : null;
      for (const v of [...voices]) if (v.k === 'amb' || v.k === 'music') hush(v, 0.8);
      if (k === 'home' || k === 'town' || k === 'off') for (const v of [...voices]) if (v.k !== 'ui') hush(v, 0.5);
      for (const [n, q] of beds) if (k === 'off' || q.to !== 'amb') bed(n, 0, { to: q.to, tau: 0.3 });
      if (k === 'town' || k === 'fight' || k === 'off') for (const n of ['crickets']) bed(n, 0, { tau: 0.4 });
    }
    if (over) end(k);
    tick();
  } catch (e) {
    if (lab.loud) console.error('sound', e);
  }
}

// ---------- buttons ----------
const WHO = [4, 0, 1, 2, 3, 4, 4, 4], // who is calling (plot.js numbers) → which ring
  said = {}; // when each one was last asked for
export function ui(name, o) {
  // o: for 'ring' who is calling (1 Dozer, 2 Nikki, 3 Duke, 4 the Fixer, 5 to 7 your own people), for 'star' which one (1 to 3)
  if (!live() || !BANK[name]) return;
  try {
    if (name === 'thunder') {
      // it takes its time to get here, and it is softer and duller from far away. o = how near it struck, 0 to 1
      const near = o ?? 0.5;
      if (sc.k !== 'off') play('thunder', { to: 'amb', k: 'amb', g: 0.5 + 0.7 * near, near: 0.35 + 0.65 * near, at: 0.15 + 3 * (1 - near), v: near > 0.66 ? 1 : 0, pan: any(-0.5, 0.5) });
      return;
    }
    if (!has(name)) {
      late = { n: name, t: performance.now() + 250, f: () => ui(name, o) };
      need([name], 1);
      return;
    }
    if (Math.abs(now() - (said[name] ?? -1)) < 0.06) return; // asked twice in one moment: once is enough
    said[name] = now();
    if (name !== 'ring' && name !== 'tap') for (const v of voices.filter((q) => q.name === 'ring')) hush(v, 0.06); // you picked up, or did not
    if (name === 'open') for (const v of voices.filter((q) => q.name === 'shut' && now() - q.t < 0.15)) hush(v, 0.03); // one screen makes way for the next: that is one sound, not two
    const v = name === 'ring' ? WHO[clamp(o || 0, 0, 7)] : name === 'star' ? clamp((o || 1) - 1, 0, 2) : undefined;
    play(name, { to: 'ui', k: 'ui', v, g: name === 'star' ? 0.48 : 1, rate: name === 'tap' || name === 'coin' ? any(0.97, 1.04) : 1, keep: name === 'ring' ? 1 : 0 }); // on the result screen the stars share the room with the ending
  } catch (e) {
    if (lab.loud) console.error('sound', e);
  }
}

// ---------- on, off, and when the phone may make noise at all ----------
const SCREENS = ['tap', 'open', 'shut', 'no', 'buy', 'coin', 'build', 'star', 'text', 'ring', 'hang', 'deal', 'rat'],
  HOME = ['wind', 'highway', 'crickets', 'pumpjack', 'dog', 'truck'],
  FIGHT = [
    'shotgun', 'shotguns', 'rifle', 'rifles', 'cannon', 'heavy', 'mgun', 'boomS', 'boomM', 'tower', 'tube', 'whistle', 'logs', 'rock', 'steel', 'fallwood', 'fallsteel', 'fallglass',
    'drone', 'heart', 'walk', 'shout', 'boots', 'alarm', 'auto', 'autos', 'win', 'lose', 'horn', 'sniper', 'snipers', 'tank', 'launch', 'zap', 'boomL', 'diesel', 'quads', 'props', 'tracks',
    'murmur', 'rattle', 'roar', 'fold', 'flee', 'boss', 'bossdown', 'gallop', 'horns', 'war', 'steelg', 'twang', 'duster', 'jets', 'crate', 'groan', 'steady', 'lost', 'ping', 'zing', 'pit',
    'arm', 'rise', 'patch', 'flank', 'upagain', 'dark', 'light', 'turncoat', 'order',
  ]; // prettier-ignore. What is not in these lists (rain, a blizzard, the train, the birds) is made when it is first wanted
const ROAD = ['airhorn', 'brakes', 'shove', 'rigs'];
export const hauling = () => need(ROAD, 1); // somebody is about to rob a convoy
const settle = (p) => p && p.catch && p.catch(() => {});
function fade(to, s) {
  bus.all.gain.setTargetAtTime(to, now(), s / 3);
}
function open() {
  // the page where all sounds meet. Opening it takes a moment, so it is done in a quiet one; it stays silent until the first touch
  if (ac || off || !LIVE) return;
  try {
    try {
      if (W.navigator && navigator.audioSession) navigator.audioSession.type = 'ambient'; // iPhone: play along with the player's own music, and respect the silent switch
    } catch {
      /* not there */
    }
    ac = new LIVE({ latencyHint: 'balanced' });
    wire();
    ac.onstatechange = () => {
      if (ac.state === 'running' && !off) {
        fade(1, 0.25);
        tick();
      }
    };
    clock ||= setInterval(tick, 200);
  } catch {
    ac = ac || null;
  }
}
function wake() {
  // browsers only let a page speak after you touch it, and a phone call can take that away again
  if (off || !LIVE || (DOC && DOC.hidden) || (ac && ac.state === 'running')) return;
  open();
  if (ac)
    try {
      settle(ac.resume());
    } catch {
      /* not now */
    }
}
let sleeping = 0;
function sleep() {
  // quiet first, then stop: no click, and no work for the phone while nobody listens
  if (!ac || lab.ctx) return;
  try {
    fade(0, 0.05);
    clearTimeout(sleeping);
    sleeping = setTimeout(() => (off || (DOC && DOC.hidden)) && settle(ac.suspend()), 90);
  } catch {
    /* gone already */
  }
}
export const muted = () => off;
export function mute(v = true) {
  off = !!v;
  try {
    localStorage.setItem(KEY, off ? 'off' : 'on');
  } catch {
    /* private window */
  }
  if (off) sleep();
  else {
    wake();
    if (ac) fade(1, 0.15);
  }
}
let begun = false;
export function init(o = {}) {
  // o.where(x, y) → { pan -1..1, near 0..1 }: where a place on the map is on the screen. o.air() → { night, snow, wind, rain }: what it is like outside
  if (o.where)
    where = (x, y) => {
      const q = o.where(x, y) || {}; // a place behind the camera can come back as nonsense
      return { pan: clamp(q.pan || 0, -1, 1), near: q.near >= 0 ? clamp(q.near) : 0.5 };
    };
  if (o.air) air = o.air;
  if (begun) return;
  begun = true;
  if (!LIVE || !LOAD || !DOC) return; // no sound on this machine: everything else still works
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) W.addEventListener(e, wake, { capture: true, passive: true });
  // every button clicks by itself, whoever made it. What it did may add a sound of its own
  DOC.addEventListener('click', (e) => e.target && e.target.closest && e.target.closest('button,a[href],summary,[data-a],[data-h],[data-t]') && ui('tap'), true);
  DOC.addEventListener('visibilitychange', () => {
    if (DOC.hidden) sleep();
    else if (ac && !off) {
      wake();
      fade(1, 0.3);
    }
  });
  W.addEventListener('pagehide', sleep);
  const cover = DOC.getElementById('load'),
    early = () => ((cover && !cover.hidden) || moving() ? setTimeout(early, 300) : setTimeout(open, 600));
  early();
  W.addEventListener('pointerdown', () => (held = true), { capture: true, passive: true });
  for (const e of ['pointerup', 'pointercancel']) W.addEventListener(e, () => (held = false), { capture: true, passive: true });
  // the recordings are made ahead of time, in the order they are likely to be wanted
  setTimeout(() => {
    for (const n of SCREENS) soon.add(n);
    need([...SCREENS, ...HOME, ...FIGHT]);
  }, 500);
}
// for measuring and testing only: render any sound, or run the whole mix on an offline page
export const lab = {
  BANK,
  bank,
  render,
  need,
  tick,
  voices,
  beds,
  ctx: null,
  loud: false,
  fast: false,
  get fight() {
    return F;
  },
  get heat() {
    return F ? F.heat : 0;
  },
  get took() {
    return took;
  },
  get left() {
    return queue.length + (busy ? 1 : 0);
  },
  get ac() {
    return ac;
  },
  get bus() {
    return bus;
  },
  use(c) {
    lab.ctx = ac = c;
    wire();
    bus.all.gain.value = 1;
    beds.clear();
    voices.length = 0;
    F = M = null;
  },
};

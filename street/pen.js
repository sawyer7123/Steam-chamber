// What the buildings of a base are drawn on, and how a handful of them becomes one set of meshes. Worked out off the page's own thread (works.js), hung on the map by kit3.js.
import { Builder, ball } from './builder.js';
const rand = (x, y) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
export function pen(sun) {
  // the paper a building is drawn on: solid parts, flat ground, shadow, rocking parts, smoke
  const sy = Math.max(0.05, sun.y),
    kx = -sun.x / sy,
    kz = -sun.z / sy,
    sh = [],
    shadowLimit = 23 / Math.max(1, Math.hypot(kx, kz));
  let y = 0.085;
  return {
    solid: new Builder(6000),
    pad: new Builder(600),
    sh,
    moves: [],
    puffs: [],
    soft: [],
    lights: [],
    shadow(P, h) {
      if (!(h > 0) || P.length < 3) return;
      h = Math.min(h, 24, shadowLimit);
      y = Math.max(0.055, y - 0.0004);
      const S = [...P, ...P.map(([x, z]) => [x + kx * h, z + kz * h])].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
        half = (Q) => {
          const o = [];
          for (const p of Q) {
            while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop();
            o.push(p);
          }
          o.pop();
          return o;
        },
        L = [...half(S), ...half(S.reverse())];
      for (let i = 1; i < L.length - 1; i++) for (const k of [0, i, i + 1]) sh.push(L[k][0], y, L[k][1]);
    },
  };
}
const STEPS = 160, // sizes of triangle that are told apart, eight to a doubling
  rung = (v) => Math.max(0, Math.min(STEPS - 1, Math.floor(Math.log2(Math.max(v, 1e-4)) * 8) + 72));
export const least = (min) => rung(min); // triangles on a lower rung than this are too small to see
function ranked(o) {
  // biggest triangles first, so the small ones can be left out from far away (kit3.js, trim)
  const n = o.n / 3,
    P = o.p,
    K = new Uint8Array(n),
    N = new Uint32Array(STEPS + 1);
  for (let t = 0; t < n; t++) {
    const q = t * 9,
      a = (P[q] - P[q + 3]) ** 2 + (P[q + 1] - P[q + 4]) ** 2 + (P[q + 2] - P[q + 5]) ** 2,
      b = (P[q + 6] - P[q + 3]) ** 2 + (P[q + 7] - P[q + 4]) ** 2 + (P[q + 8] - P[q + 5]) ** 2,
      c = (P[q] - P[q + 6]) ** 2 + (P[q + 1] - P[q + 7]) ** 2 + (P[q + 2] - P[q + 8]) ** 2;
    K[t] = rung(Math.sqrt(Math.max(a, b, c)));
    N[STEPS - 1 - K[t]]++;
  }
  let sum = 0;
  const from = new Uint32Array(STEPS);
  for (let i = 0; i < STEPS; i++) {
    from[i] = sum;
    sum += N[i];
  }
  const upTo = new Uint32Array(STEPS); // how many triangles there are on this rung or a higher one
  for (let i = 0; i < STEPS; i++) upTo[STEPS - 1 - i] = from[i] + N[i];
  const to = new Uint32Array(n);
  for (let t = 0; t < n; t++) to[t] = from[STEPS - 1 - K[t]]++;
  for (const k of ['p', 'r', 'c', 'a', 'm', 'w']) {
    const src = o[k];
    if (!src) continue;
    const w = (src.length / o.n) * 3,
      out = new src.constructor(src.length);
    for (let t = 0; t < n; t++) for (let j = 0, a = t * w, b = to[t] * w; j < w; j++) out[b + j] = src[a + j];
    o[k] = out;
  }
  o.rungs = upTo;
  return o;
}
export function weld(L, war) {
  // L: [{ out, h, w }], the papers of a few buildings that stand close together. war: every corner also knows which building it belongs to (w), so in a fight each one shakes and falls by itself (kit3.js, hits)
  const who = { pad: [], solid: [], move: [], sh: [], puffs: [] }, // how much of each belongs to whom
    mark = (k, n, w) => war && n && who[k].push([n, w]),
    spread = (k) => {
      const A = new Float32Array(who[k].reduce((n, q) => n + q[0], 0));
      let i = 0;
      for (const [n, w] of who[k]) A.fill(w, i, (i += n));
      return A;
    };
  const pad = new Builder(3000),
    solid = new Builder(40000),
    move = new Builder(30),
    piv = [],
    ax = [],
    puffs = [],
    sh = [],
    soft = [];
  for (const { out, w } of L) {
    mark('pad', out.pad.n, w);
    mark('solid', out.solid.n, w);
    mark('sh', out.sh.length / 3, w);
    pad.add(out.pad);
    solid.add(out.solid);
    for (const m of out.moves) {
      mark('move', m.B.n, w);
      move.add(m.B);
      for (let i = 0; i < m.B.n; i++) {
        piv.push(...m.at);
        ax.push(...m.ax, (m.at[0] * 0.37) % 6.28); // moving parts carry their own pivot
      }
    }
    for (const v of out.sh) sh.push(v);
    for (const v of out.soft) soft.push(v);
    for (const [x, y, z, k, size] of out.puffs) {
      const n = k === 0 ? 8 : k === 1 ? 5 : 1;
      mark('puffs', n, w);
      for (let i = 0; i < n; i++) puffs.push([x, y, z, k, i / n, rand(x + i, z), size]);
    }
  }
  const shape = (B, k) => (war ? Object.assign(B.done(), { w: spread(k) }) : B.done()),
    o = { pad: ranked(shape(pad, 'pad')), solid: ranked(shape(solid, 'solid')), sh: new Float32Array(sh) };
  if (war) o.shw = spread('sh');
  if (move.n) o.move = { ...shape(move, 'move'), piv: new Float32Array(piv), ax: new Float32Array(ax) };
  if (puffs.length) o.puffs = { base: new Float32Array(puffs.flatMap((q) => q.slice(0, 4))), aux: new Float32Array(puffs.flatMap((q) => q.slice(4))), ...(war ? { w: spread('puffs') } : {}) };
  if (soft.length) o.soft = earth(soft);
  o.s = ball(o.solid.n ? o.solid.p : o.pad.p);
  return o;
}
export function earth(S) {
  // flat colour on the ground: [x, z, r, g, b, how strong] for every corner
  const n = S.length / 6,
    p = new Float32Array(n * 3),
    k = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    p[i * 3] = S[i * 6];
    p[i * 3 + 1] = 0.02;
    p[i * 3 + 2] = S[i * 6 + 1];
    for (let j = 0; j < 4; j++) k[i * 4 + j] = S[i * 6 + 2 + j];
  }
  return { p, k };
}

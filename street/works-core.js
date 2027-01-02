// The heavy work of the map, as plain sums on numbers: real houses, close up or from afar, and the buildings and walls of a base. Normally done by the
// works' own threads (works-thread.js); a browser without them does it on the page (works.js).
import { Builder } from './builder.js';
import { addBuilding, buildDetail, setPlace } from './arch.js';
import { take } from './pack.js';
import { pen, weld } from './pen.js';
import { drawStreet, drawWalls } from './street-art.js';
import { lite } from './lite.js';
import * as land from './land.js';

const buffers = (o, L = []) => {
  for (const k in o) {
    const v = o[k];
    if (ArrayBuffer.isView(v)) v.buffer.byteLength && !L.includes(v.buffer) && L.push(v.buffer);
    else if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) L.push(v);
    else if (v && typeof v === 'object') buffers(v, L);
  }
  return L;
};
const real = ({ bag, skip, min = 0 }) => {
  const L = take(bag);
  return (skip ? L.filter((_, i) => !skip.has(i)) : L).filter((b) => !b.gone && b[2] > min);
};
// A square of houses sorted into 16 plots of 128 m, and close up by how wide each triangle is as well, so the map only draws the plots on the screen, and far
// plots without the trim nobody could see (map.js, rows). cut: where each pile starts, the widest triangles first. cell: the ball round each plot
const WIDTH = [0.9, 0.38];
const ORDER = [0, 1, 4, 5, 2, 3, 6, 7, 8, 9, 12, 13, 10, 11, 14, 15]; // plots that touch lie close together in the row as well
function shelve(o, x, y, deep) {
  const T = o.n / 3,
    K = deep ? 3 : 1,
    at = new Uint16Array(T),
    cut = new Uint32Array(K * 16 + 1),
    box = new Float32Array(96),
    { p } = o;
  for (let i = 0; i < 16; i++) box.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i * 6);
  for (let t = 0; t < T; t++) {
    const k = t * 9,
      cx = (p[k] + p[k + 3] + p[k + 6]) / 3 - x,
      cz = (p[k + 2] + p[k + 5] + p[k + 8]) / 3 + y,
      i = Math.max(0, Math.min(3, Math.floor(cx / 128) + 2)),
      j = Math.max(0, Math.min(3, Math.floor(cz / 128) + 2)),
      c = ORDER[j * 4 + i];
    let q = 0;
    if (deep) {
      const a = p[k + 3] - p[k], b = p[k + 4] - p[k + 1], d = p[k + 5] - p[k + 2], e = p[k + 6] - p[k], f = p[k + 7] - p[k + 1], g = p[k + 8] - p[k + 2]; // prettier-ignore
      const u = b * g - d * f, v = d * e - a * g, w = a * f - b * e; // prettier-ignore
      const long = Math.max(a * a + b * b + d * d, e * e + f * f + g * g, (a - e) ** 2 + (b - f) ** 2 + (d - g) ** 2) || 1,
        wide = Math.sqrt((u * u + v * v + w * w) / long);
      q = wide >= WIDTH[0] ? 0 : wide >= WIDTH[1] ? 1 : 2;
    }
    at[t] = q * 16 + c;
    cut[at[t] + 1]++;
    for (let m = 0; m < 9; m += 3)
      for (let n = 0; n < 3; n++) {
        const v = p[k + m + n];
        if (v < box[c * 6 + n]) box[c * 6 + n] = v;
        if (v > box[c * 6 + n + 3]) box[c * 6 + n + 3] = v;
      }
  }
  for (let i = 0; i < K * 16; i++) cut[i + 1] += cut[i];
  const to = cut.slice(),
    was = { p: [o.p, 9], r: [o.r, 9], c: [o.c, 9], a: [o.a, 12] };
  if (o.m) was.m = [o.m, 6];
  for (const k in was) o[k] = new was[k][0].constructor(was[k][0].length);
  for (let t = 0; t < T; t++) {
    const n = to[at[t]]++;
    for (const k in was) {
      const [A, w] = was[k],
        O = o[k];
      for (let i = 0, a = t * w, b = n * w; i < w; i++) O[b + i] = A[a + i];
    }
  }
  for (let i = 0; i <= K * 16; i++) cut[i] *= 3;
  const cell = new Float32Array(64);
  for (let i = 0; i < 16; i++) {
    const b = box.subarray(i * 6, i * 6 + 6);
    if (b[0] > b[3]) cell[i * 4 + 3] = -1;
    else cell.set([(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2], i * 4);
  }
  return Object.assign(o, { cut, cell });
}
export const jobs = {
  // what every thread has to know: house ages and shops (arch.js), and where this map lies in the city (land.js)
  place({ place, here }) {
    if (place) setPlace(place);
    if (here) land.settle(here);
  },
  piece: land.piece,
  square: land.square,
  tall: land.tall,
  lamps: land.lamps,
  sightseeing: land.sightseeing,
  view: land.view,
  houses(q) {
    // what you see from a distance: walls and a roof. min: only what is higher (0.1 m)
    const B = new Builder(30000);
    for (const b of real(q)) addBuilding(B, q.kinds, b);
    return !B.n ? null : q.x === undefined ? B.done() : shelve(B.done(), q.x, q.y);
  },
  detail(q) {
    // close up: the same with real windows, doors, porches and shopfronts
    const job = buildDetail(real(q), q.kinds, { tiles: q.rings });
    job.step();
    return shelve(job.done(), q.x, q.y, true);
  },
  plate({ L }) {
    // the ground under a base: how far every spot is from its closest lot, less than nothing inside (base.js, plate). L: [{ x, y, a, w, d }]
    const N = 96,
      EDGE = 46,
      JOIN = 11, // two lots closer than twice this, like on both sides of a road, get one rim round the both of them
      B = L.map((r) => ({ x: r.x, y: r.y, c: Math.cos((r.a * Math.PI) / 180), s: Math.sin((r.a * Math.PI) / 180), w: r.w / 2, d: r.d / 2, k: Math.hypot(r.w, r.d) / 2 + EDGE })),
      x = Math.min(...B.map((b) => b.x - b.k)),
      y = Math.min(...B.map((b) => b.y - b.k)),
      w = Math.max(...B.map((b) => b.x + b.k)) - x,
      h = Math.max(...B.map((b) => b.y + b.k)) - y,
      X = (u) => x + ((u + 0.5) / N) * w,
      Y = (v) => y + ((v + 0.5) / N) * h,
      F = new Float32Array(N * N),
      D = new Uint8Array(N * N),
      E = [];
    for (let v = 0; v < N; v++)
      for (let u = 0; u < N; u++) {
        let m = 99;
        for (const b of B) {
          const a = X(u) - b.x,
            e = Y(v) - b.y,
            p = Math.abs(a * b.c + e * b.s) - b.w,
            q = Math.abs(e * b.c - a * b.s) - b.d;
          m = Math.min(m, Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0));
        }
        F[v * N + u] = m;
      }
    for (let v = 1; v < N - 1; v++)
      for (let u = 1; u < N - 1; u++) {
        const i = v * N + u;
        if (F[i] >= JOIN && (F[i - 1] < JOIN || F[i + 1] < JOIN || F[i - N] < JOIN || F[i + N] < JOIN)) E.push([X(u), Y(v), F[i] - JOIN]); // the edge, so many metres out
      }
    for (let v = 0; v < N; v++)
      for (let u = 0; u < N; u++) {
        let m = F[v * N + u];
        if (m < JOIN && m > -4) {
          let n = 40;
          for (const [a, b, c] of E) n = Math.min(n, Math.hypot(a - X(u), b - Y(v)) - c);
          m = JOIN - n; // and back in again
        }
        D[v * N + u] = Math.max(0, Math.min(255, (m + 20) * 4));
      }
    return { D, N, x, y, w, h };
  },
  base({ L, sun, light, war }) {
    // L: [{ r, i, k, l, seed, own, up, id, w }]. war and w: see weld
    lite.value = light;
    const guns = [],
      lights = [],
      lw = [], // whose lamp it is
      W = L.map((q) => {
        const out = pen(sun),
          h = drawStreet(out, q.r, q.i, q.k, q.l, q.seed, q.own, q.up);
        lights.push(...out.lights);
        for (const _ of out.lights) lw.push(q.w);
        if (out.gun) guns.push({ id: q.id, g: out.gun.done(), at: out.gunAt, a: ((q.r.a + 90) * Math.PI) / 180, w: q.w });
        return { out, h, w: q.w };
      });
    return { ...weld(W, war), lights, lw, guns, h: W.map((q) => q.h) };
  },
  walls({ P, own, sun, light }) {
    lite.value = light;
    const out = pen(sun),
      h = drawWalls(out, P, own);
    return { ...weld([{ out, h }]), lights: out.lights };
  },
};
export async function run(kind, q) {
  const o = await jobs[kind](q);
  return [o, o ? buffers(o) : []];
}

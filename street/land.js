// Unpacks a town's own files next to the page (works.js): houses, trees and parked cars by squares of 512 m, streets, lamps and landmarks.
// Lloyd and Fort McMurray come in one piece (town), a city in squares of 2 km (square).
import { rand } from './arch.js';
import { Builder, NOBODY, stake } from './builder.js';
import { USE, put } from './pack.js';
import { TOWN, id } from './towns.js';
import { landmarks } from './marks.js';
import { addBuilding, buildMarkers } from './arch.js';

const C = TOWN.city,
  KIND = ['house', 'row', 'apt', 'mobile', 'shed', 'metal', 'flat', 'tank', 'unit', 'stack', 'rack', 'bin'],
  STACK = 9,
  TONE = [[232, 232, 230], [226, 227, 228], [196, 199, 202], [150, 154, 158], [86, 90, 95], [58, 62, 68], [50, 54, 60], [120, 34, 32], [44, 66, 104], [98, 82, 64], [62, 80, 72]], // prettier-ignore
  SIGHTS = { calgary: () => import('./marks-calgary.js'), edmonton: () => import('./marks-edmonton.js') }[id],
  unzip = (b) => new Uint8Array(b, 0, Math.min(2, b.byteLength))[0] !== 31 ? new Response(b) : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))),
  text = (b) => JSON.parse(new TextDecoder().decode(b)),
  bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
let here = { mid: [0, 0], at: null, O: null }, // the middle of this map in city metres, block of the city -> its number on this map, the outlines landmarks stand in for
  sights = null;
export const settle = (q) => (here = q);
const marks = () => (SIGHTS ? (sights ||= SIGHTS().then((m) => m.sights(here.mid, 1e6, here.O))) : Promise.resolve(null));

// ---------- houses, trees and cars by squares of 512 m ----------
function heap(lim) {
  const L = new Map(),
    stacks = [],
    at = (x, y) => {
      let i = Math.floor(x / 512), j = Math.floor(y / 512); // prettier-ignore
      if (lim) ((i = Math.min(lim[0] + 3, Math.max(lim[0], i))), (j = Math.min(lim[1] + 3, Math.max(lim[1], j)))); // a house that hangs over the edge stays with its own square
      const k = `${i}_${j}`;
      let c = L.get(k);
      if (!c) L.set(k, (c = { k, x: (i + 0.5) * 512, y: (j + 0.5) * 512, many: 0, bag: [], box: [], tiles: new Set(), trees: [], cars: [], ccol: [] }));
      return c;
    };
  return {
    house(b) {
      const c = at(b[6][0] / 10, b[6][1] / 10),
        P = b[4];
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; // prettier-ignore
      for (let i = 0; i < P.length; i += 2) ((x0 = Math.min(x0, P[i])), (x1 = Math.max(x1, P[i])), (y0 = Math.min(y0, P[i + 1])), (y1 = Math.max(y1, P[i + 1])));
      if (b[1] === 4095 || b[1] === NOBODY) b[1] = NOBODY;
      else c.tiles.add(b[1]);
      put(c.bag, b);
      c.box.push((x0 + x1) / 20, -(y0 + y1) / 20, Math.hypot(x1 - x0, y1 - y0) / 20); // for the light round it (look.js)
      c.many++;
      if (b[0] === STACK) stacks.push(b[6][0] / 10, b[6][1] / 10, b[2] / 10);
    },
    tree: (x, y, r, spruce) => at(x, y).trees.push(x, -y, Math.floor(rand(x, y) * 4) + (spruce ? 8 : 0), r),
    car(x, y, a, c) {
      const q = at(x, y);
      q.cars.push(x, -y, a + (rand(x, y) > 0.5 ? Math.PI : 0), rand(y, x) > 0.52 ? 1 : 0);
      q.ccol.push(...c);
    },
    done: () => ({
      kinds: KIND,
      stacks,
      L: [...L.values()].map((c) => ({ ...c, bag: Float64Array.from(c.bag), box: Float32Array.from(c.box), tiles: Uint16Array.from(c.tiles), trees: Float32Array.from(c.trees), cars: Float32Array.from(c.cars), ccol: Uint8Array.from(c.ccol) })),
    }),
  };
}
const steps = (a, k, n, X, Y) => {
  const o = new Array(n * 2);
  for (let i = 0; i < n * 2; i += 2) {
    X += a[k + i];
    Y += a[k + i + 1];
    o[i] = X;
    o[i + 1] = Y;
  }
  return o;
};
function each(d, X, Y, M, f) {
  // every building of a square (or only its towers), as the game knows buildings
  for (let a = d.B, i = 0; i < a.length; ) {
    const t = a[i],
      ox = X + a[i + 4],
      oy = Y + a[i + 5],
      nr = a[i + 6],
      R = [];
    let k = i + 7;
    for (let r = 0; r < nr; r++, k += 4) R.push([a[k], a[k + 1], a[k + 2], a[k + 3]]);
    const n = a[k],
      z = a[i + 1],
      no = z ? here.at[d.bz[z - 1]] : -1,
      b = [t & 15, no >= 0 ? no : NOBODY, a[i + 2], [150, 150, 146], steps(a, k + 1, n, ox, oy), a[i + 3] / 10, [ox, oy], nr ? R : 0, 0, (t >> 4) & 3, USE[t >> 6]];
    M?.meet(b);
    f(b);
    i = k + 1 + n * 2;
  }
}
const corner = (i, j) => [(C.gx + i * 2048 - here.mid[0]) * 10, (C.gy + j * 2048 - here.mid[1]) * 10]; // a square's south-west corner on this map, 0.1 m
const run = (t, X, Y, f) => {
  if (!t || !t.length) return;
  let x = 0, y = 0; // prettier-ignore
  for (let i = 0; i < t[0].length; i++) {
    x += t[0][i];
    y += t[1][i];
    f(X / 10 + x / 5, Y / 10 + y / 5, t[2][i], t[3] && t[3][i]);
  }
};
export async function square({ buf, i, j }) {
  const [d, M] = await Promise.all([unzip(buf).json(), marks()]),
    [X, Y] = corner(i, j),
    H = heap([Math.round(X / 5120), Math.round(Y / 5120)]);
  each(d, X, Y, M, H.house);
  run(d.T, X, Y, (x, y, r) => H.tree(x, y, (r % 100) / 10, r >= 100));
  run(d.C, X, Y, (x, y, a, c) => H.car(x, y, (a / 255) * Math.PI, TONE[c]));
  const n = [], e = [], rim = [], key = new Map(), box = [X / 10, Y / 10, X / 10 + 2048, Y / 10 + 2048], // box: how far its streets reach, some run on past the square. prettier-ignore
    node = (x, y) => {
      const k = `${Math.round(x / 4)}_${Math.round(y / 4)}`;
      let q = key.get(k);
      if (q === undefined) {
        key.set(k, (q = n.length / 2));
        n.push(Math.round(x / 2), Math.round(y / 2));
        if (x < X + 30 || y < Y + 30 || x > X + 20450 || y > Y + 20450) rim.push(q, x, y); // it may go on in the next square
      }
      return q;
    };
  for (let a = d.E, k = 0; k < a.length; ) {
    const m = a[k + 4],
      P = steps(a, k + 5, m, X, Y),
      z = P.length;
    for (let i = 0; i < z; i += 2) ((box[0] = Math.min(box[0], P[i] / 10)), (box[1] = Math.min(box[1], P[i + 1] / 10)), (box[2] = Math.max(box[2], P[i] / 10)), (box[3] = Math.max(box[3], P[i + 1] / 10)));
    if (!(a[k + 2] & 4)) e.push(node(P[0], P[1]), node(P[z - 2], P[z - 1]), a[k], a[k + 1], a[k + 2] & 3, z / 2 - 2, ...P.slice(2, z - 2).map((v) => Math.round(v / 2)));
    k += 5 + m * 2;
  }
  return { ...H.done(), roads: { n: Int32Array.from(n), e: Int32Array.from(e), rim: Int32Array.from(rim), box } };
}
export async function tall({ buf }) {
  // what stands on the skyline of a city from anywhere, a mesh for every 512 m
  const [d, M] = await Promise.all([unzip(buf).json(), marks()]),
    L = new Map();
  for (const k in d) {
    const [i, j] = k.split('_').map(Number);
    each(d[k], ...corner(i, j), M, (b) => {
      const X0 = Math.round(corner(i, j)[0] / 5120), Y0 = Math.round(corner(i, j)[1] / 5120), // prettier-ignore
        x = Math.min(X0 + 3, Math.max(X0, Math.floor(b[6][0] / 5120))),
        y = Math.min(Y0 + 3, Math.max(Y0, Math.floor(b[6][1] / 5120))),
        q = `${x}_${y}`;
      if (b.gone) return;
      if (!L.has(q)) L.set(q, { k: q, x: (x + 0.5) * 512, y: (y + 0.5) * 512, B: new Builder(6000) });
      addBuilding(L.get(q).B, KIND, b);
    });
  }
  return [...L.values()].map(({ B, ...c }) => ({ ...c, g: B.done() }));
}
export async function piece({ buf }) {
  // 2 by 2 km of a small town (tools/small/split.py): its squares of 512 m, each with its place in the order of the map, its houses, trees and parked cars
  const { q: u, k, s } = await unzip(buf).json(),
    H = heap(),
    no = new Map();
  for (const [n, i, j, B, T, K] of s) {
    no.set(`${i}_${j}`, n);
    for (const b of B) {
      for (let p = 0; p < b[4].length; p++) b[4][p] += b[6][p & 1];
      H.house(b);
    }
    let x = i * 512 * u, y = j * 512 * u; // prettier-ignore
    for (let t = 0; t < T[0].length; t++) H.tree((x += T[0][t]) / u, (y += T[1][t]) / u, T[2][t] / 30, T[3][t]);
    ((x = i * 512 * u), (y = j * 512 * u));
    for (let t = 0; t < K[0].length; t++) H.car((x += K[0][t]) / u, (y += K[1][t]) / u, (K[2][t] / 255) * Math.PI, [K[3][t], K[4][t], K[5][t]]);
  }
  const r = H.done();
  for (const c of r.L) c.o = no.get(c.k);
  return { ...r, kinds: k };
}

// ---------- street lamps ----------
export async function lamps({ buf }) {
  // p: x, height, z in metres. k: what kind. net: [west, south in squares of 512 m, from, to] so the map finds the ones near you at once
  const L = [];
  if (C) {
    const b = await unzip(buf).arrayBuffer(),
      n = b.byteLength / 9,
      X = new Int32Array(b, 0, n),
      Y = new Int32Array(b, n * 4, n),
      K = new Uint8Array(b, n * 8),
      M = await marks(),
      near = new Map();
    let u = 0, v = 0; // prettier-ignore
    for (let i = 0; i < n; i++) {
      u += X[i];
      v += Y[i];
      const x = u / 2 + C.gx - here.mid[0],
        y = v / 2 + C.gy - here.mid[1],
        a = Math.floor(x / 9),
        c = Math.floor(y / 9);
      let ok = true; // tunnels and bridges have a light every metre or two: one in nine metres is plenty
      for (let p = a - 1; ok && p < a + 2; p++) for (let q = c - 1; ok && q < c + 2; q++) for (const o of near.get(p * 65536 + q) || []) if (Math.hypot(o[0] - x, o[2] + y) < 9) ok = false;
      if (!ok || M?.lit(x, y)) continue;
      const o = [x, K[i] ? 10.5 : 7.5, -y, K[i]], k = a * 65536 + c; // prettier-ignore
      near.has(k) ? near.get(k).push(o) : near.set(k, [o]);
      L.push(o);
    }
    for (const [x, y] of M?.glow || []) L.push([x, 8, -y, 2]);
  } else {
    const all = text(buf);
    for (const { q = 5, x = 0, y = 0, d } of [all, ...(all.more || [])]) {
      const v = new DataView(bytes(d));
      for (let i = 0; i < v.byteLength; i += 6) L.push([x + v.getInt16(i, true) / q, v.getUint8(i + 4) / 2, -y - v.getInt16(i + 2, true) / q, v.getUint8(i + 5)]);
    }
  }
  const key = (o) => (Math.floor(o[0] / 512) + 512) * 1024 + Math.floor(-o[2] / 512) + 512,
    net = [],
    p = new Float32Array(L.length * 3),
    k = new Uint8Array(L.length);
  for (const o of L) o.push(key(o));
  L.sort((a, b) => a[4] - b[4]);
  L.forEach((o, i) => {
    p.set(o.slice(0, 3), i * 3);
    k[i] = o[3];
    if (!i || L[i - 1][4] !== o[4]) net.push(Math.floor(o[4] / 1024) - 512, (o[4] % 1024) - 512, i, i);
    net[net.length - 1] = i + 1;
  });
  return { p, k, net: Int32Array.from(net) };
}

// ---------- landmarks ----------
export async function sightseeing({ bridges }) {
  const M = await marks(),
    L = [];
  for (const f of id === 'lloyd' ? [buildMarkers] : [...landmarks(id, bridges), ...(M ? M.marks() : [])]) {
    const B = new Builder(4000);
    f(B);
    if (!B.n) continue;
    if (C) {
      // a landmark over 50 m sinks with the towers round it
      let hi = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; // prettier-ignore
      for (let i = 0; i < B.n * 3; i += 3) ((hi = Math.max(hi, B.P[i + 1])), (x0 = Math.min(x0, B.P[i])), (x1 = Math.max(x1, B.P[i])), (z0 = Math.min(z0, B.P[i + 2])), (z1 = Math.max(z1, B.P[i + 2])));
      const m = hi < 50 ? [0, 0] : stake((x0 + x1) / 2, (z0 + z1) / 2);
      for (let i = 0; i < B.n; i++) B.M.set(m, i * 2);
    }
    L.push({ ...B.done(), ice: f.ice });
  }
  return { L, pins: M?.pins || [] };
}

// ---------- the city from high up: the small pictures of 3 by 3 squares as one ----------
export async function view({ buf }) {
  const v = new DataView(buf),
    n = v.getUint32(0, true),
    Q = [];
  let at = 4 + n * 16;
  for (let i = 0; i < n; i++) {
    const [a, b, p, q] = [0, 4, 8, 12].map((o) => v.getUint32(4 + i * 16 + o, true));
    Q.push([a % 3, b % 3, new Blob([new Uint8Array(buf, at, p)], { type: 'image/webp' }), new Blob([new Uint8Array(buf, at + p, q)], { type: 'image/webp' })]);
    at += p + q;
  }
  const w = Math.max(...Q.map((q) => q[0])) + 1,
    h = Math.max(...Q.map((q) => q[1])) + 1,
    make = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })),
    [A, B] = [400, 200].map((s) => make(w * s, h * s)),
    [g, k] = [A, B].map((c) => c.getContext('2d', { alpha: false }));
  await Promise.all(
    Q.map(async ([x, y, a, b]) => {
      const [p, q] = await Promise.all([createImageBitmap(a), createImageBitmap(b)]);
      g.drawImage(p, x * 400, y * 400, 400, 400);
      k.drawImage(q, x * 200, y * 200, 200, 200);
      p.close();
      q.close();
    }),
  );
  return { w, h, a: A.transferToImageBitmap ? A.transferToImageBitmap() : A, b: B.transferToImageBitmap ? B.transferToImageBitmap() : B };
}

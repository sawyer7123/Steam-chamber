// The countryside (country-core.js): Alberta and Saskatchewan outside the four towns with a map of their own. The whole of both provinces lies ready in bundles of
// 16 by 16 km, straight from the real map: roads, every building, water, woods, postal codes, and the land cut into turf along its real roads, a block in town and about
// a quarter section outside it. Out of the nine bundles round you this file puts together what a city has in files of its own (city.js), so the rest of the game
// can't tell the difference. Fields, shelterbelts, yards, trees and yard lights are worked out here. Always the same answer: saved games and buddy links count on it.
// Normally in a thread of its own (country-thread.js). The bundles are made by tools/country/bake.py.
import { Painter } from './paint.js';
const S = 2048,
  GI = 1088, // squares west of 110 degrees west: where the map starts
  CROP = 1, GRASS = 2, SHRUB = 3, FOREST = 4, WET = 5, // prettier-ignore
  U = 32; // metres to a dot of the land cover
let W = null, // this map: { i0, j0, n: squares each way, dir }
  Q = new Map(), // 'i_j' -> its records
  blk = [],
  rows = [], // postal codes
  st = [],
  near = [], // names of towns and hamlets
  spots = [], // gas stations, bars and so on
  cover = new Map(),
  ready = null;
const unzip = async (r) => {
  const b = await r.arrayBuffer(),
    h = new Uint8Array(b, 0, 2);
  return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json() : JSON.parse(new TextDecoder().decode(b));
};
const got = async (f) => {
  for (let t = 0; ; t++)
    try {
      const r = await fetch(f);
      if (r.status === 404) return null; // nobody lives there
      if (!r.ok) throw new Error(`${f} ${r.status}`);
      return await unzip(r);
    } catch (e) {
      if (t > 3) throw e;
      await new Promise((r) => setTimeout(r, 600 * (t + 1)));
    }
};
const rnd = (x, y) => {
  // 0 to 1, the same on every phone: whole numbers only
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const walk = (a, k, n, X, Y) => {
  const o = new Array(n * 2);
  for (let i = 0; i < n * 2; i += 2) {
    X += a[k + i];
    Y += a[k + i + 1];
    o[i] = X;
    o[i + 1] = Y;
  }
  return o;
};
const inside = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > y !== P[j + 1] > y && x < ((P[j] - P[i]) * (y - P[i + 1])) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  return c;
};
const toSeg = (x, y, a, b, c, d) => {
  const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); // prettier-ignore
  return Math.sqrt((a + dx * t - x) ** 2 + (b + dy * t - y) ** 2);
};
const way = (dx, dy) => ['East', 'Northeast', 'North', 'Northwest', 'West', 'Southwest', 'South', 'Southeast'][((Math.round((Math.atan2(dy, dx) * 180) / Math.PI / 45) % 8) + 8) % 8];
const sign = (n) => n.replace('Range Road', 'Rge Rd').replace('Township Road', 'Twp Rd').replace('Highway', 'Hwy'); // as it stands on the signs

// ---------- the nine bundles ----------
async function open(w) {
  W = w;
  const L = [],
    c = W.i0 + (W.n >> 1),
    d = W.j0 + (W.n >> 1);
  for (let b = W.i0 >> 3; b <= (W.i0 + W.n - 1) >> 3; b++) for (let r = W.j0 >> 3; r <= (W.j0 + W.n - 1) >> 3; r++) L.push([b, r]);
  const D = await Promise.all(L.map(([b, r]) => got(`${W.dir}b/${b}_${r}.bin`)));
  await Promise.all(D.map(async (q, k) => q && cover.set(L[k].join(), await dots(q.I))));
  for (let i = W.i0; i < W.i0 + W.n; i++) for (let j = W.j0; j < W.j0 + W.n; j++) Q.set(`${i}_${j}`, { i, j, x: (i - W.i0) * S, y: (j - W.j0) * S, d: {}, blk: [] });
  D.forEach((q, k) => {
    if (!q) return;
    const [b, r] = L[k],
      bx = (b * 8 - W.i0) * S,
      by = (r * 8 - W.j0) * S,
      lim = W.n * S;
    for (const s in q.s) {
      const o = Q.get(`${b * 8 + +s[0]}_${r * 8 + +s[1]}`);
      if (o) o.d = q.s[s];
    }
    for (const [n, x, y, c] of q.N || []) near.push({ n, x: x + bx, y: y + by, c });
    for (const [kd, x, y, n] of q.P || []) if (x + bx > 0 && y + by > 0 && x + bx < lim && y + by < lim) spots.push([kd, x + bx, y + by, n]);
    if (q.C) {
      const at = q.st.map((n) => {
          let i = ix.get(n);
          if (i === undefined) (ix.set(n, (i = st.length)), st.push(n));
          return i;
        }),
        [P, X, Y, T, A, B] = q.C;
      for (let i = 0; i < P.length; i++) if (X[i] + bx > 0 && Y[i] + by > 0 && X[i] + bx < lim && Y[i] + by < lim) rows.push([P[i], X[i] + bx, Y[i] + by, at[T[i]], A[i], B[i]]);
    }
  });
  turf();
  return { name: title(((c - W.i0) + 0.5) * S, (d - W.j0 + 0.5) * S), n: blk.length, far: 1 + Math.round(10 * Math.max(0, 1 - spots.length / 300)) / 20 };
}
const ix = new Map();
async function dots(b64) {
  // what grows there, a dot for every 32 m: 512 by 512 to a bundle, rows from south to north
  const im = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (q) => q.charCodeAt(0))], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
    c = canvas(512),
    g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, 512, 512).data,
    o = new Uint8Array(512 * 512);
  for (let i = 0; i < o.length; i++) o[i] = d[i * 4];
  return o;
}
const canvas = (w, h = w) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const grows = (x, y) => {
  // at a spot in metres of this map
  const i = Math.floor(x / U) + W.i0 * 64,
    j = Math.floor(y / U) + W.j0 * 64,
    c = cover.get(`${i >> 9},${j >> 9}`);
  return c ? c[(j & 511) * 512 + (i & 511)] : 0;
};
const closest = (x, y, least, most = 1e9) => {
  let o = null,
    m = most;
  for (const q of near) {
    if (q.c < least) continue;
    const d = Math.hypot(q.x - x, q.y - y) - q.c * 700; // a town reaches further than a hamlet
    if (d < m) ((m = d), (o = q));
  }
  return o;
};
const title = (x, y) => (closest(x, y, 0) || { n: 'Farm country' }).n;

// ---------- turf ----------
function turf() {
  const by = new Map(), // squares of 1 km -> blocks that may lie there
    net = new Map(); // squares of 64 m -> sides of blocks
  for (const q of Q.values()) {
    const put = (f, n, cx, cy, ring, g) => {
      const t = { i: blk.length, q, f, n, c: [cx, cy], p: walk(ring, 0, ring.length / 2, q.x * 10, q.y * 10), raw: ring, g, nb: new Set(), t: [], code: '', hx: cx - q.x + q.i * S, hy: cy - q.y + q.j * S };
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a = 0; // prettier-ignore
      const P = t.p;
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
        x0 = Math.min(x0, P[i]);
        x1 = Math.max(x1, P[i]);
        y0 = Math.min(y0, P[i + 1]);
        y1 = Math.max(y1, P[i + 1]);
        a += P[j] * P[i + 1] - P[i] * P[j + 1];
        side(t, P[j] / 10, P[j + 1] / 10, P[i] / 10, P[i + 1] / 10);
      }
      t.b = [x0 / 10, y0 / 10, x1 / 10, y1 / 10];
      t.a = Math.round(Math.abs(a) / 2e5) / 10;
      for (let i = Math.floor(t.b[0] / 1024); i * 1024 < t.b[2]; i++)
        for (let j = Math.floor(t.b[1] / 1024); j * 1024 < t.b[3]; j++) {
          const k = i * 1024 + j;
          by.has(k) ? by.get(k).push(t) : by.set(k, [t]);
        }
      blk.push(t);
      q.blk.push(t);
    };
    for (const [n, cx, cy, g, ring] of q.d.tb || []) put(0, n, q.x + cx / 10, q.y + cy / 10, ring, g);
    for (const [n, cx, cy, ...ring] of q.d.fb || []) put(1, n, q.x + cx, q.y + cy, ring, null);
  }
  function side(t, a, b, c, d) {
    const n = Math.ceil(Math.hypot(c - a, d - b) / 32) || 1;
    let was = -1;
    for (let i = 0; i <= n; i++) {
      const k = (Math.floor((a + ((c - a) * i) / n) / 64) + 8) * 4096 + Math.floor((b + ((d - b) * i) / n) / 64) + 8;
      if (k === was) continue;
      was = k;
      const o = [t, a, b, c, d];
      net.has(k) ? net.get(k).push(o) : net.set(k, [o]);
    }
  }
  const round = (x, y, r, f) => {
    // the blocks with a side within r metres
    const i = Math.floor(x / 64) + 8, j = Math.floor(y / 64) + 8; // prettier-ignore
    for (let p = i - 1; p < i + 2; p++) for (let q = j - 1; q < j + 2; q++) for (const s of net.get(p * 4096 + q) || NONE) if (toSeg(x, y, s[1], s[2], s[3], s[4]) < r) f(s[0]);
  };
  at = (x, y) => {
    for (const t of by.get(Math.floor(x / 1024) * 1024 + Math.floor(y / 1024)) || NONE) if (x >= t.b[0] && x <= t.b[2] && y >= t.b[1] && y <= t.b[3] && inside(t.p, x * 10, y * 10)) return t;
    return null;
  };
  // who lies next to whom: over a street, or straight against it
  for (const t of blk) {
    const P = t.p;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
      const l = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]) / 10,
        n = Math.ceil(l / 48) || 1;
      for (let k = 0; k < n; k++) round((P[j] + ((P[i] - P[j]) * k) / n) / 10, (P[j + 1] + ((P[i + 1] - P[j + 1]) * k) / n) / 10, 46, (o) => o !== t && (t.nb.add(o.i), o.nb.add(t.i)));
    }
  }
  // the streets along each
  const cnt = blk.map(() => new Map());
  for (const q of Q.values())
    streets(q, (P, c, w, f, n) => {
      if (!n) return;
      for (let i = 2; i < P.length; i += 2) {
        const l = Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]),
          m = Math.ceil(l / 40) || 1;
        for (let k = 0; k < m; k++) {
          const s = new Set();
          round(P[i - 2] + ((P[i] - P[i - 2]) * (k + 0.5)) / m, P[i - 1] + ((P[i + 1] - P[i - 1]) * (k + 0.5)) / m, w / 2 + 16, (o) => s.add(o));
          for (const o of s) cnt[o.i].set(n, (cnt[o.i].get(n) || 0) + l / m);
        }
      }
    });
  blk.forEach((t, i) => (t.t = [...cnt[i]].filter(([, l]) => l > (t.f ? 120 : 25)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 4).map(([n]) => n))); // prettier-ignore
  // postal codes: the one most doors on the block go by, or the closest
  const net2 = new Map();
  for (const r of rows) {
    const t = at(r[1], r[2]),
      k = Math.floor(r[1] / 1024) * 1024 + Math.floor(r[2] / 1024);
    r.push(t ? t.i : -1);
    if (t) (t.codes ||= new Map()).set(r[0], (t.codes.get(r[0]) || 0) + 1);
    net2.has(k) ? net2.get(k).push(r) : net2.set(k, [r]);
  }
  for (const t of blk) {
    if (t.codes) t.code = [...t.codes].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
    else {
      const i = Math.floor(t.c[0] / 1024), j = Math.floor(t.c[1] / 1024); // prettier-ignore
      let m = 1e9;
      for (let r = 0; r < 9 && !(m < (r - 1) * 1024); r++)
        for (let p = i - r; p <= i + r; p++)
          for (let q = j - r; q <= j + r; q += p === i - r || p === i + r ? 1 : 2 * r || 1)
            for (const v of net2.get(p * 1024 + q) || NONE) {
              const d = Math.hypot(v[1] - t.c[0], v[2] - t.c[1]);
              if (d < m) ((m = d), (t.code = v[0]));
            }
    }
  }
  // names
  const grp = new Map(),
    add = (k, t) => (grp.has(k) ? grp.get(k).push(t) : grp.set(k, [t]));
  for (const t of blk) {
    const p = closest(t.c[0], t.c[1], 0) || { n: 'The country', c: 0 };
    if (t.f) {
      t.s = `${p.n} farms`;
      const [a, b] = t.t,
        R = (n) => /^Range/.test(n);
      const k = Math.hypot(t.c[0] - p.x, t.c[1] - p.y) / 1000,
        far = k < 1 ? `by ${p.n}` : `${Math.round(k)} km ${way(t.c[0] - p.x, t.c[1] - p.y).replace(/(North|South)(e|w)?.*/, (_, n, e) => n[0] + (e || '').toUpperCase()).replace(/East|West/, (n) => n[0])} of ${p.n}`;
      t.name = a && b && R(a) !== R(b) ? `${sign(a)} & ${sign(b)}` : a ? `${sign(a)}, ${far}` : far[0] === 'b' ? `B${far.slice(1)}` : far;
      add(t.name, t);
    } else {
      const h = closest(t.c[0], t.c[1], -1, 900);
      t.s = p.c >= 3 && h && h.c < 0 ? h.n : p.n;
      add(`|${t.s}`, t);
    }
  }
  for (const [k, L] of grp) {
    if (k[0] !== '|') {
      if (L.length < 2) continue;
      const x = L.reduce((a, t) => a + (t.b[0] + t.b[2]) / 2, 0) / L.length,
        y = L.reduce((a, t) => a + (t.b[1] + t.b[3]) / 2, 0) / L.length,
        u = new Map();
      for (const t of L) {
        const n = L.length < 6 ? ((t.b[1] + t.b[3]) / 2 > y ? 'N' : 'S') + ((t.b[0] + t.b[2]) / 2 > x ? 'E' : 'W') : '';
        u.set(n, (u.get(n) || 0) + 1);
        t.name = n && u.get(n) === 1 ? `${k}, ${n}` : `${k}, no. ${u.get(n) + (n ? 1 : 0)}`;
      }
      continue;
    }
    const x = L.reduce((a, t) => a + t.c[0], 0) / L.length,
      y = L.reduce((a, t) => a + t.c[1], 0) / L.length,
      R = Math.max(...L.map((t) => Math.hypot(t.c[0] - x, t.c[1] - y))),
      u = new Map();
    for (const t of L) {
      let n = t.s;
      if (L.length > 1) n += ` ${Math.hypot(t.c[0] - x, t.c[1] - y) > 0.4 * R ? way(t.c[0] - x, t.c[1] - y) : 'Centre'}`;
      u.set(n, (u.get(n) || 0) + 1);
      t.name = u.get(n) === 1 ? n : `${n} ${u.get(n)}`;
    }
  }
}
const NONE = [];
let at = () => null;
function streets(q, f) {
  // f(points in metres of this map, class, width in metres, 1 highway 2 bridge 4 tunnel 8 gravel 16 in a town, name)
  const E = q.d.E || NONE;
  for (let k = 0; k < E.length; ) {
    const m = E[k + 4];
    f(walk(E, k + 5, m, q.x * 10, q.y * 10).map((v) => v / 10), E[k], E[k + 1] / 5, E[k + 2], q.d.en[E[k + 3]]);
    k += 5 + m * 2;
  }
}
let doors = null; // farm -> the real door on it that lies closest to its middle
function door(t) {
  if (!doors) {
    doors = new Map();
    for (const [, x, y, , , , i] of rows) {
      const b = blk[i];
      if (!b || !b.f) continue;
      const d = Math.hypot(x - b.c[0], y - b.c[1]),
        o = doors.get(i);
      if (!o || d < o[2] || (d === o[2] && x < o[0])) doors.set(i, [x, y, d]);
    }
  }
  return doors.get(t.i) || t.c;
}
function lots(t) {
  // open ground for a base round the real yard, or round the middle of a field nobody lives on: squares of 50 m along its longest side
  let L = 0,
    a = 0;
  const P = t.p;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const l = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]);
    if (l > L) ((L = l), (a = (Math.atan2(P[i + 1] - P[j + 1], P[i] - P[j]) * 180) / Math.PI));
  }
  a = Math.round((((a + 360) % 90) + (a < 0 ? 0 : 0)) * 10) / 10;
  if (a > 45) a = Math.round((a - 90) * 10) / 10;
  const C = Math.cos((a * Math.PI) / 180),
    R = Math.sin((a * Math.PI) / 180),
    [X, Y] = door(t).map(Math.round),
    wet = [];
  for (const q of [...Q.values()].filter((q) => q.x < t.b[2] && q.x + S > t.b[0] && q.y < t.b[3] && q.y + S > t.b[1])) for (const s of q.d.G?.wat || NONE) wet.push([walk(s[0], 0, s[0].length / 2, q.x * 10, q.y * 10), s.slice(1).map((r) => walk(r, 0, r.length / 2, q.x * 10, q.y * 10))]);
  for (const n of [7, 11, 17, 25]) {
    let m = '',
      k = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x + 0.5 - n / 2) * 50,
          v = (y + 0.5 - n / 2) * 50,
          ok = [[0, 0], [-25, -25], [25, -25], [25, 25], [-25, 25]].every(([p, q]) => {
            const gx = (X + (u + p) * C - (v + q) * R) * 10, gy = (Y + (u + p) * R + (v + q) * C) * 10; // prettier-ignore
            return inside(P, gx, gy) && !wet.some(([o, H]) => inside(o, gx, gy) && !H.some((h) => inside(h, gx, gy)));
          });
        m += ok ? '1' : '0';
        k += ok;
      }
    if (k >= 20 || n === 25) return [[X - t.q.x, Y - t.q.y, a, 50, 50, n, n, m]];
  }
}
const record = (t) => ({ i: t.i, n: t.name, s: t.s, h: t.n, a: t.a, f: t.f, c: [Math.round((t.c[0] - t.q.x) * 10), Math.round((t.c[1] - t.q.y) * 10)], t: t.t, b: [...t.nb].sort((a, b) => a - b), q: t.code, g: (t.g ||= lots(t)), p: t.raw, r: [t.raw] });

// ---------- one square, the way a city keeps it ----------
function bag(q, least = 0) {
  // its buildings. least: only what is at least this high (0.1 m)
  const B = [],
    bz = [],
    no = new Map(),
    own = (x, y) => {
      const t = at(q.x + x / 10, q.y + y / 10);
      if (!t) return 0;
      if (!no.has(t.i)) (bz.push(t.i), no.set(t.i, bz.length));
      return no.get(t.i);
    },
    b = q.d.b;
  if (b) {
    let x = 0;
    for (let i = 0; i < b[0].length; i++) {
      x += b[3][i];
      const h = b[1][i];
      if (h < least) continue;
      const X = x * 5, Y = b[4][i] * 5, w = b[5][i] * 5, d = b[6][i] * 5, k = b[0][i]; // prettier-ignore
      if (!d) {
        // a bin or a tank
        const n = w > 90 ? 14 : 10, r = w / 2, R = []; // prettier-ignore
        let px = 0, py = 0; // prettier-ignore
        for (let c = 0; c < n; c++) {
          const u = Math.round(Math.cos((c / n) * 2 * Math.PI) * r), v = Math.round(Math.sin((c / n) * 2 * Math.PI) * r); // prettier-ignore
          R.push(u - px, v - py);
          ((px = u), (py = v));
        }
        B.push(k, own(X, Y), h, 0, X, Y, 0, n, ...R);
        continue;
      }
      const a = b[2][i], r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), R = []; // prettier-ignore
      let px = 0, py = 0; // prettier-ignore
      for (const [u, v] of [[-w, -d], [w, -d], [w, d], [-w, d]]) {
        const gx = Math.round((u * c - v * s) / 2), gy = Math.round((u * s + v * c) / 2); // prettier-ignore
        R.push(gx - px, gy - py);
        ((px = gx), (py = gy));
      }
      B.push(k, own(X, Y), h, a * 10, X, Y, 1, -Math.round(w / 2), -Math.round(d / 2), Math.round(w / 2), Math.round(d / 2), 4, ...R);
    }
  }
  for (let a = q.d.B || NONE, i = 0; i < a.length; ) {
    const e = i + 6 + a[i + 5] * 4,
      z = e + 1 + a[e] * 2;
    if (a[i + 1] >= least) {
      B.push(a[i], own(a[i + 3], a[i + 4]), a[i + 1], a[i + 2], a[i + 3], a[i + 4]);
      for (let k = i + 5; k < z; k++) B.push(a[k]);
    }
    i = z;
  }
  return { B, bz };
}
const spread = (L, w) => {
  // [x, y, …] -> steps, as the city keeps them
  const o = Array.from({ length: w }, () => []);
  let x = 0, y = 0; // prettier-ignore
  for (const p of L) {
    o[0].push(p[0] - x);
    o[1].push(p[1] - y);
    ((x = p[0]), (y = p[1]));
    for (let k = 2; k < w; k++) o[k].push(p[k]);
  }
  return o;
};
function lights(q) {
  // street lamps in town, one light in every yard. 0.1 m from the corner of the square
  const o = [];
  streets(q, (P, c, w, f) => {
    if (!(f & 16) || f & 4) return;
    let left = 20,
      s = 1;
    for (let i = 2; i < P.length; i += 2) {
      const dx = P[i] - P[i - 2], dy = P[i + 1] - P[i - 1], l = Math.hypot(dx, dy); // prettier-ignore
      for (; left < l; left += c > 3 ? 42 : 55) {
        s = -s;
        o.push([Math.round((P[i - 2] + (dx * left) / l - (dy / l) * s * (w / 2 + 1.6) - q.x) * 10), Math.round((P[i - 1] + (dy * left) / l + (dx / l) * s * (w / 2 + 1.6) - q.y) * 10), c > 3 ? 1 : 0]);
      }
      left -= l;
    }
  });
  for (let a = q.d.y || NONE, i = 0; i < a.length; i += 4) o.push([Math.round((a[i] + a[i + 2] * 0.5) * 10), Math.round((a[i + 1] + a[i + 3] * 0.5) * 10), 0]);
  return o;
}
const FAR = new Map();
function square(q) {
  const d = q.d,
    { B, bz } = bag(q),
    N = 512, // dots of 4 m: where nothing grows
    no = new Uint8Array(N * N),
    spot = (x, y, r) => {
      const a = Math.max(0, Math.floor((x - r) / 4)), b = Math.min(N - 1, Math.floor((x + r) / 4)), e = Math.min(N - 1, Math.floor((y + r) / 4)); // prettier-ignore
      for (let j = Math.max(0, Math.floor((y - r) / 4)); j <= e; j++) for (let i = a; i <= b; i++) no[j * N + i] = 1;
    },
    line = (P, r) => {
      for (let i = 2; i < P.length; i += 2) {
        const n = Math.ceil(Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]) / 5) || 1;
        for (let k = 0; k <= n; k++) spot(P[i - 2] + ((P[i] - P[i - 2]) * k) / n, P[i - 1] + ((P[i + 1] - P[i - 1]) * k) / n, r);
      }
    },
    G = { ...(d.G || {}) },
    WW = { ...(d.W || {}) },
    T = [],
    C = [],
    bins = [];
  streets(q, (P, c, w) => line(P.map((v, i) => v - (i & 1 ? q.y : q.x)), w / 2 + 3));
  for (const k of ['trk', 'sv', 'rail']) for (const s of WW[k] || NONE) line(walk(s, 0, s.length / 2, 0, 0).map((v) => v / 10), 4);
  for (let i = 0; i < B.length; ) {
    const nr = B[i + 6],
      k = i + 7 + nr * 4,
      n = B[k],
      P = walk(B, k + 1, n, 0, 0),
      x = B[i + 4] / 10,
      y = B[i + 5] / 10;
    let r = 0;
    for (let m = 0; m < P.length; m += 2) r = Math.max(r, Math.hypot(P[m], P[m + 1]) / 10);
    spot(x, y, r + 1);
    if ((B[i] & 15) === 0) bins.push([x, y, r, B[i + 3] / 10]);
    i = k + 1 + n * 2;
  }
  for (const k of ['wat', 'lot', 'pit'])
    for (const s of G[k] || NONE) {
      const R = s.map((r) => walk(r, 0, r.length / 2, 0, 0)); // filled row by row
      let y0 = 1e9, y1 = -1e9; // prettier-ignore
      for (let i = 1; i < R[0].length; i += 2) ((y0 = Math.min(y0, R[0][i])), (y1 = Math.max(y1, R[0][i])));
      for (let j = Math.max(0, Math.floor(y0 / 40)); j < N && j * 40 < y1; j++) {
        const y = j * 40 + 20,
          X = [];
        for (const P of R) for (let i = 0, k = P.length - 2; i < P.length; k = i, i += 2) if (P[i + 1] > y !== P[k + 1] > y) X.push(((P[k] - P[i]) * (y - P[i + 1])) / (P[k + 1] - P[i + 1]) + P[i]);
        X.sort((a, b) => a - b);
        for (let i = 0; i + 1 < X.length; i += 2) for (let m = Math.max(0, Math.floor(X[i] / 40)); m < N && m * 40 < X[i + 1]; m++) no[j * N + m] = 1;
      }
    }
  const tree = (x, y, r, spruce) => {
    if (x < 0 || y < 0 || x >= S || y >= S || no[Math.floor(y / 4) * N + Math.floor(x / 4)]) return false;
    T.push([Math.round(x * 5), Math.round(y * 5), Math.min(99, Math.round(r * 10)) + (spruce ? 100 : 0)]);
    return true;
  };
  // ---- farmyards: gravel between the buildings, and a shelterbelt on the sides the wind comes from
  const pad = [],
    belt = (x, y, X, Y, seed) => {
      const l = Math.hypot(X - x, Y - y),
        n = Math.floor(l / 5.5);
      for (let k = 0; k <= n; k++) for (const o of [0, 6]) tree(x + ((X - x) * k) / (n || 1) + (o * (Y - y)) / l + rnd(k, seed) * 1.6, y + ((Y - y) * k) / (n || 1) - (o * (X - x)) / l + rnd(seed, k) * 1.6, 2.2 + rnd(k + o, seed) * 1.5, (seed & 1) === (o ? 1 : 0) || seed % 5 < 2);
    };
  for (let a = d.y || NONE, i = 0; i < a.length; i += 4) {
    const [x, y, w, h] = [a[i], a[i + 1], a[i + 2], a[i + 3]],
      z = Math.round(rnd(x + q.i * S, y + q.j * S) * 1e6),
      m = 9,
      P = [[x - m, y + h * 0.2], [x + w * 0.2, y - m], [x + w * 0.8, y - m + 3], [x + w + m, y + h * 0.25], [x + w + m - 3, y + h * 0.8], [x + w * 0.75, y + h + m], [x + w * 0.2, y + h + m - 3], [x - m + 2, y + h * 0.75]]; // prettier-ignore
    if (w * h < 4e4) {
      let px = 0, py = 0; // prettier-ignore
      pad.push([P.flatMap(([u, v]) => { const gx = Math.round(u * 10), gy = Math.round(v * 10), o = [gx - px, gy - py]; ((px = gx), (py = gy)); return o; })]); // prettier-ignore
    }
    if (z % 7) belt(x - 24, y + h + 22, x + w + 14, y + h + 22, z);
    if (z % 7 && z % 3) belt(x - 26, y - 14, x - 26, y + h + 18, z + 1);
    if (!(z % 4)) belt(x + w + 24, y + h + 14, x + w + 24, y - 6, z + 2);
    for (let k = 0; k < 3; k++) {
      // a truck or two in the yard
      const u = x + rnd(z, k) * w, v = y + rnd(k, z) * h; // prettier-ignore
      if (u > 2 && v > 2 && u < S - 2 && v < S - 2 && !no[Math.floor(v / 4) * N + Math.floor(u / 4)]) C.push([Math.round(u * 5), Math.round(v * 5), Math.floor(rnd(z + k, 5) * 255), Math.floor(rnd(5, z + k) * 11)]);
    }
  }
  if (pad.length) G.grav = [...(G.grav || []), ...pad];
  // ---- woods and bush
  const V = [];
  let n = 0;
  for (let j = -1; j < 65; j++) for (let i = -1; i < 65; i++) {
    const v = grows(q.x + i * U + 1, q.y + j * U + 1);
    V.push(v);
    if (v === FOREST && i >= 0 && j >= 0 && i < 64 && j < 64) n++;
  } // prettier-ignore
  const many = Math.min(5, 9000 / (n || 1));
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const v = V[(j + 1) * 66 + i + 1],
        X = q.i * 64 + i,
        Y = q.j * 64 + j,
        e = rnd(X, Y),
        k = v === FOREST ? many : v === SHRUB ? 1.1 : v === WET ? 0.4 : v === GRASS ? 0.12 : 0,
        m = Math.floor(k + e),
        pine = rnd(X >> 3, Y >> 3) < 0.3 || q.j % 1000 > 20 + rnd(X >> 5, Y >> 5) * 1e9;
      for (let c = 0; c < m; c++) tree((i + rnd(X + c * 977, Y)) * U, (j + rnd(X, Y + c * 977)) * U, v === FOREST ? 2.3 + rnd(X + c, Y + 7) * 2.1 : 1.3 + rnd(X + c, Y + 7) * 1.3, pine ? rnd(Y + c, X) < 0.75 : rnd(Y + c, X) < 0.12);
    }
  // ---- in town: a tree and a car by many of the houses
  for (const [x, y, r, a] of bins) {
    if (!at(q.x + x, q.y + y)?.f) {
      const s = Math.round(x * 7 + y * 13) + q.i * 31 + q.j * 17;
      for (let k = 0; k < 3; k++) {
        const w = rnd(s, k) * 6.283, l = r + 3 + rnd(k, s) * 7; // prettier-ignore
        if (rnd(s + k, 3) < 0.55) tree(x + Math.cos(w) * l, y + Math.sin(w) * l, 1.5 + rnd(s, k + 9) * 1.8, rnd(k + 9, s) < 0.35);
      }
      if (rnd(s, 77) < 0.5) {
        const w = ((a + (rnd(s, 78) < 0.5 ? 0 : 180)) * Math.PI) / 180, u = x + Math.cos(w) * (r + 2), v = y + Math.sin(w) * (r + 2); // prettier-ignore
        if (u > 2 && v > 2 && u < S - 2 && v < S - 2 && !no[Math.floor(v / 4) * N + Math.floor(u / 4)]) C.push([Math.round(u * 5), Math.round(v * 5), Math.floor(((((a + 90) % 180) + 180) % 180) / 180 * 255), Math.floor(rnd(79, s) * 11)]); // prettier-ignore
      }
    }
  }
  // ---- fields: every farm has its own crop
  const F = [];
  for (let i = q.i - 1; i < q.i + 2; i++)
    for (let j = q.j - 1; j < q.j + 2; j++)
      for (const t of Q.get(`${i}_${j}`)?.blk || NONE) {
        if (!t.f || t.b[2] < q.x - 40 || t.b[0] > q.x + S + 40 || t.b[3] < q.y - 40 || t.b[1] > q.y + S + 40) continue;
        F.push([tone(t), t.p.map((v, k) => Math.round(v - (k & 1 ? q.y : q.x) * 10))]);
      }
  T.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { B, bz, E: d.E || [], en: d.en || [], W: WW, G, F: [], S: [], T: spread(T, 3), C: spread(C, 4), L: spread(lights(q).map(([x, y, k]) => [Math.round(x / 2), Math.round(y / 2), k]), 3), V, N: F };
}
function tone(t) {
  // -1 no field at all, else which crop
  if (t.crop !== undefined) return t.crop;
  let n = 0,
    c = 0,
    w = 0;
  for (let i = 1; i < 6; i++)
    for (let j = 1; j < 6; j++) {
      const x = t.b[0] + ((t.b[2] - t.b[0]) * i) / 6, y = t.b[1] + ((t.b[3] - t.b[1]) * j) / 6; // prettier-ignore
      if (!inside(t.p, x * 10, y * 10)) continue;
      const v = grows(x, y);
      n++;
      c += v === CROP;
      w += v === FOREST || v === WET;
    }
  const r = rnd(Math.round(t.hx / 8), Math.round(t.hy / 8));
  return (t.crop = w > n * 0.6 ? -1 : c > n * 0.3 ? Math.floor(r * 7) : 7 + Math.floor(r * 3));
}

// ---------- pictures ----------
let man = null;
async function view(I, J) {
  // 3 by 3 squares from high up
  man ||= new Painter();
  const w = Math.min(3, W.n - I * 3), h = Math.min(3, W.n - J * 3), A = canvas(w * 400, h * 400), B = canvas(w * 200, h * 200), g = A.getContext('2d', { alpha: false }), k = B.getContext('2d', { alpha: false }); // prettier-ignore
  for (let a = 0; a < w; a++)
    for (let b = 0; b < h; b++) {
      const q = Q.get(`${W.i0 + I * 3 + a}_${W.j0 + J * 3 + b}`);
      await man.add('v', square(q), q.x * 10, q.y * 10);
      const [p, r] = man.paint(q.x, q.y, S, 400, 200, true);
      g.drawImage(p, a * 400, b * 400);
      k.drawImage(r, a * 200, b * 200);
      man.C.delete('v');
      await new Promise((r) => setTimeout(r));
    }
  return { w, h, a: A.transferToImageBitmap ? A.transferToImageBitmap() : A, b: B.transferToImageBitmap ? B.transferToImageBitmap() : B };
}
let wide = null;
async function picture(dark) {
  // all of it in one small picture, for the edges. Rows from south to north, like every other piece of ground
  if (!wide) {
    const N = 1024,
      s = N / (W.n * S),
      A = canvas(N),
      B = canvas(N / 2),
      g = A.getContext('2d', { alpha: false, willReadFrequently: true }),
      h = B.getContext('2d', { alpha: false }),
      im = g.createImageData(N, N),
      TONE = [[146, 142, 96], [160, 148, 100], [132, 134, 82], [104, 110, 66], [64, 78, 44], [96, 108, 66], [150, 142, 112], [120, 120, 112]]; // prettier-ignore
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i += 4) {
        const c = TONE[grows((x + 0.5) / s, (y + 0.5) / s)], r = 0.94 + rnd(x, y) * 0.12; // prettier-ignore
        for (let k = 0; k < 3; k++) im.data[i + k] = c[k] * r;
        im.data[i + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    h.fillStyle = '#ff0000';
    h.fillRect(0, 0, N, N);
    const path = (c, P, z) => {
      for (let i = 0; i < P.length; i += 2) i ? c.lineTo(P[i] * z, P[i + 1] * z) : c.moveTo(P[i] * z, P[i + 1] * z);
    };
    g.globalAlpha = 0.72;
    for (const t of blk) {
      if (!t.f || tone(t) < 0) continue;
      g.fillStyle = `rgb(${Painter.CROP[tone(t)]})`;
      g.beginPath();
      path(g, t.p, s / 10);
      g.fill();
    }
    g.globalAlpha = 1;
    for (const q of Q.values()) {
      g.fillStyle = 'rgb(46,76,90)';
      h.fillStyle = 'rgb(204,0,0)';
      for (const r of q.d.G?.wat || NONE) for (const [c, z] of [[g, s / 10], [h, s / 20]]) (c.beginPath(), path(c, walk(r[0], 0, r[0].length / 2, q.x * 10, q.y * 10), z), c.fill()); // prettier-ignore
      streets(q, (P, c, w, f) => {
        g.beginPath();
        path(g, P, s);
        g.strokeStyle = f & 8 ? 'rgb(168,152,118)' : 'rgb(104,106,102)';
        g.lineWidth = f & 1 ? 1.6 : 0.8;
        g.stroke();
      });
      h.fillStyle = 'rgba(255,0,255,.5)';
      for (const [x, y] of lights(q)) h.fillRect((q.x + x / 10) * s * 0.5 - 0.5, (q.y + y / 10) * s * 0.5 - 0.5, 1, 1);
    }
    wide = [A, B];
  }
  const c = wide[+dark];
  return (await (c.convertToBlob ? c.convertToBlob({ type: 'image/png' }) : new Promise((r) => c.toBlob(r, 'image/png')))).arrayBuffer();
}

// ---------- the files of a city ----------
const pack = (o) => new TextEncoder().encode(JSON.stringify(o)).buffer;
async function file(f) {
  let m;
  if (f === 'index.bin') return pack({ sq: blk.map((t) => (t.q.i - W.i0) * W.n + t.q.j - W.j0), gaps: [], O: {}, N: [] });
  if ((m = /^c_(\d+)_(\d+)\.bin$/.exec(f))) return pack(square(Q.get(`${m[1]}_${m[2]}`)));
  if ((m = /^y_(\d+)_(\d+)\.bin$/.exec(f))) return pack(Q.get(`${m[1]}_${m[2]}`).blk.map(record));
  if ((m = /^z_(\d+)_(\d+)\.bin$/.exec(f))) {
    const o = {};
    for (let i = +m[1] * 3; i < +m[1] * 3 + 3; i++) for (let j = +m[2] * 3; j < +m[2] * 3 + 3; j++) if (Q.has(`${i}_${j}`)) o[`${i}_${j}`] = Q.get(`${i}_${j}`).blk.map(record);
    return pack(o);
  }
  if (f === 'codes.bin') {
    const o = {},
      X = (W.i0 - GI) * S,
      Y = W.j0 * S;
    for (const [c, x, y, n, a, b, i] of rows) (o[c.slice(0, 3)] ||= []).push([c.slice(3), x + X, y + Y, i, n, a, b]);
    return pack({ st, f: o });
  }
  if (f === 'lamps.bin') {
    const L = [...Q.values()].flatMap((q) => lights(q).map(([x, y, k]) => [Math.round((q.i * S + x / 10) * 2), Math.round((q.j * S + y / 10) * 2), k])),
      b = new ArrayBuffer(L.length * 9),
      X = new Int32Array(b, 0, L.length),
      Y = new Int32Array(b, L.length * 4, L.length),
      K = new Uint8Array(b, L.length * 8);
    L.forEach(([x, y, k], i) => ((X[i] = x - (i ? L[i - 1][0] : 0)), (Y[i] = y - (i ? L[i - 1][1] : 0)), (K[i] = k)));
    return b;
  }
  if (f === 'tall.bin') {
    const o = {};
    for (const q of Q.values()) {
      const d = bag(q, 150);
      if (d.B.length) o[`${q.i}_${q.j}`] = d;
    }
    return pack(o);
  }
  if (f === 'wet.json') {
    const o = [];
    for (const q of Q.values()) for (const r of q.d.G?.wat || NONE) o.push(walk(r[0], 0, r[0].length / 2, ((q.i - GI) * S) * 10, q.j * S * 10).map((v) => Math.round(v / 50))); // prettier-ignore
    return pack(o);
  }
  if (f === 'places.json') {
    const k = {};
    for (const s of [...spots].sort((a, b) => (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[1] - b[1]))) {
      const o = (k[s[0]] ||= { n: [], d: [], l: '', x: 0, y: 0 }),
        x = s[1] + (W.i0 - GI) * S,
        y = s[2] + W.j0 * S;
      o.n.push(s[3] === o.l ? '' : s[3]);
      o.l = s[3];
      o.d.push(x - o.x, y - o.y);
      ((o.x = x), (o.y = y));
    }
    return pack({ v: 1, k: Object.fromEntries(Object.entries(k).map(([n, o]) => [n, [o.n.join('|'), o.d]])) });
  }
  if (f === 'far.webp' || f === 'dfar.webp') return picture(f[0] === 'd');
  throw new Error(f);
}
export async function job({ open: w, f, v }) {
  if (w) return (ready = open(w));
  const o = await ready;
  return v ? view(...v) : f === 'who' ? o : file(f);
}

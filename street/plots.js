// Where a base can stand and what is really there: the lots of a street, the houses around it, the roads past it. Plain numbers, nothing of the page or the
// graphics, so a thread next to the page can work it out as well (planner.js). Both always come to the same answer: saved games count on that.
import { cos, hypot, sin } from './exact.js'; // the same on every phone, so a buddy's fight plays out the same on yours
import { inside } from './geo.js';
import { prints as outlines } from './pack.js';
import { TRAP, spotOf } from './rules.js';
import { each as eachStreet, on as onStreets, parts as streets } from './streets.js';
import { TOWN } from './towns.js';
export const here = { chunks: new Map(), kinds: [], tile: () => null, inHand: () => true }; // the town, lent by the page (base.js) or sent to the thread
export const spot = (i) => {
  const c = here.tile(i).c;
  return { x: c[0] / 10, y: c[1] / 10 };
};
const near = (x0, x1, y0, y1) =>
  // the squares of houses in there, always in the same order, whichever came in first: saved games count on it
  [...here.chunks.values()].filter((c) => c.many && c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1).sort((a, b) => a.o - b.o);
export const prints = (c) => {
  // the outlines of the buildings of one square, in metres, worked out once
  if (!c.fp) {
    c.fp = outlines(c.bag);
    for (const b of c.fp) ((b.kind = here.kinds[b.kind]), (b.c = c));
  }
  return c.fp;
};
function footprints(ring) {
  // every real building whose middle is inside the block
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (const [x, z] of ring) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, -z);
    y1 = Math.max(y1, -z);
  }
  const out = [];
  for (const c of near(x0 - 300, x1 + 300, y0 - 300, y1 + 300))
    for (const b of prints(c)) if (b.x >= x0 && b.x <= x1 && b.y >= y0 && b.y <= y1 && inside(ring, b.x, -b.y, 0)) out.push(b);
  return out;
}
const known = new Map(),
  firm = new Set();
export function sure(i) {
  // has every house and street on and around this block come in? In a city the squares come one by one
  if (firm.has(i)) return true;
  const t = here.tile(i);
  if (!t || !t.ring || !t.ring.length) return false;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; // prettier-ignore
  for (const [x, z] of t.ring) ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, -z)), (y1 = Math.max(y1, -z)));
  if (!here.inHand(x0 - 170, y0 - 170, x1 + 170, y1 + 170) || (here.streetsIn && !here.streetsIn(i))) return false;
  firm.add(i);
  return true;
}
export function survey(i) {
  // every real building in a neighbourhood
  let L = known.get(i);
  if (!L) {
    const t = here.tile(i);
    L = t && t.ring ? footprints(t.ring) : [];
    if (sure(i)) known.set(i, L);
  }
  return L;
}
export function houses(list, C = 3) {
  if (!list.length) return { x: 0, y: 0, w: 1, h: 1, c: C, s: new Uint8Array(1) }; // nobody there yet
  // the houses still standing around a base, as squares nobody can walk through
  const x0 = Math.min(...list.map((b) => b.x)) - 90,
    x1 = Math.max(...list.map((b) => b.x)) + 90,
    y0 = Math.min(...list.map((b) => b.y)) - 90,
    y1 = Math.max(...list.map((b) => b.y)) + 90,
    w = Math.ceil((x1 - x0) / C),
    h = Math.ceil((y1 - y0) / C),
    s = new Uint8Array(w * h),
    gone = new Set(list.flatMap((b) => (b.r ? under(b.r).map(([k, n]) => `${k}#${n}`) : [])));
  for (const c of near(x0 - 340, x1 + 340, y0 - 340, y1 + 340))
      for (const { n, x: X, y: Y, P } of prints(c)) {
        if (X < x0 - 60 || X > x1 + 60 || Y < y0 - 60 || Y > y1 + 60 || gone.has(`${c.k}#${n}`)) continue;
        const a0 = Math.max(0, Math.floor((Math.min(...P.map((p) => p[0])) - 1 - x0) / C)),
          a1 = Math.min(w - 1, Math.floor((Math.max(...P.map((p) => p[0])) + 1 - x0) / C)),
          b0 = Math.max(0, Math.floor((Math.min(...P.map((p) => -p[1])) - 1 - y0) / C)),
          b1 = Math.min(h - 1, Math.floor((Math.max(...P.map((p) => -p[1])) + 1 - y0) / C)),
          E = edgePts(P);
        for (let j = b0; j <= b1; j++)
          for (let i = a0; i <= a1; i++) {
            const x = x0 + (i + 0.5) * C,
              y = y0 + (j + 0.5) * C;
            if (list.some((b) => hypot(b.x - x, b.y - y) < 15)) continue;
            if (inside(P, x, -y, 0) || E.some((p) => hypot(p[0] - x, -p[1] - y) < 1.3)) s[j * w + i] = 1;
          }
      }
  return { x: x0, y: y0, w, h, c: C, s };
}
const axes = (a) => {
  const r = (a * Math.PI) / 180;
  return [cos(r), sin(r)];
};
const corners = (r, g = 0) => {
  const [c, s] = axes(r.a),
    w = r.w / 2 + g,
    d = r.d / 2 + g;
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([u, v]) => [r.x + u * c - v * s, -(r.y + u * s + v * c)]);
};
const inRect = (r, x, y, g) => {
  const [c, s] = axes(r.a),
    dx = x - r.x,
    dy = y - r.y;
  return Math.abs(dx * c + dy * s) < r.w / 2 + g && Math.abs(-dx * s + dy * c) < r.d / 2 + g;
};
function edgePts(P, step = 2) {
  const o = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      n = Math.max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) o.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  });
  return o;
}
const hits = (r, P, g) => {
  const E = edgePts(corners(r, g));
  return E.some(([x, z]) => inside(P, x, z, 0)) || edgePts(P).some(([x, z]) => inRect(r, x, -z, g));
};
const seen = new Map(),
  foot = (r) => `${r.x.toFixed(1)}|${r.y.toFixed(1)}|${r.w}`;
export const clears = (r, L) => seen.set(foot(r), L);
export function under(r) {
  // the real buildings a big new one stands on: [square, number in it]
  const key = foot(r);
  let L = seen.get(key);
  if (L) return L;
  L = [];
  const R = hypot(r.w, r.d) / 2;
  for (const c of near(r.x - 340 - R, r.x + 340 + R, r.y - 340 - R, r.y + 340 + R))
      for (const { n, x, y, P } of prints(c)) {
        if (hypot(x - r.x, y - r.y) > R + 60) continue;
        if (inRect(r, x, y, 2) || hits(r, P, -1)) L.push([c.k, n]);
      }
  seen.set(key, L);
  return L;
}
export const built = (x, y, r) => near(x - r - 340, x + r + 340, y - r - 340, y + r + 340).some((c) => prints(c).some((h) => hypot(h.x - x, h.y - y) < r)); // is there a house within r metres of this spot?
export { inRect };
// ---------- where a building can go: real house lots, squared up to the street in front of them ----------
export const LOT = { w: 25, d: 27 };
// A town has tens of thousands of pieces of street (streets.js). They lie in a wide net first, and only where somebody builds the fine net is made (60 m wide, every
// piece in every mesh it comes near), in the order of the map: of two that are just as close the first one counts, and saved games count on that
let roads = new Map(),
  order1 = null; // the parts of the town, the middle one first
const WIDE = 16; // fine meshes to a wide one
onStreets(() => {
  roads.clear();
  order1 = null;
});
function widen(p) {
  const S = [],
    net = new Map(),
    w = (v) => Math.floor(v / 300 / WIDE); // streets are in fifths of a metre
  eachStreet(p, (_, __, c, ___, ____, L) => {
    const h = ROADW[c] || 5;
    for (let i = 0; i + 3 < L.length; i += 2) {
      const q = [L[i], L[i + 1], L[i + 2], L[i + 3], h],
        n = S.push(q) - 1,
        x1 = w(Math.max(q[0], q[2]) + 300),
        y1 = w(Math.max(q[1], q[3]) + 300);
      for (let x = w(Math.min(q[0], q[2]) - 300); x <= x1; x++)
        for (let y = w(Math.min(q[1], q[3]) - 300); y <= y1; y++) {
          const k = (x + 4096) * 8192 + y;
          if (!net.has(k)) net.set(k, []);
          net.get(k).push(n);
        }
    }
  });
  return { S, net, m: [] };
}
const NONE = [];
function mesh60(i, j) {
  // the pieces of street near this 60 m mesh
  const k = (i + 65536) * 131072 + j;
  let L = roads.get(k);
  if (L) return L;
  L = NONE;
  order1 ||= [...streets.values()].sort((a, b) => a.rank - b.rank);
  for (const p of order1) {
    const [x0, y0, x1, y1] = p.box; // metres
    if ((i + 2) * 60 < x0 || (i - 1) * 60 > x1 || (j + 2) * 60 < y0 || (j - 1) * 60 > y1) continue;
    if (p.wideAt !== p.rev) ((p.wide = null), (p.wideAt = p.rev));
    const { S, net, m: M } = (p.wide ||= widen(p));
    for (const n of net.get((Math.floor(i / WIDE) + 4096) * 8192 + Math.floor(j / WIDE)) || NONE) {
      const [x, y, X, Y, h] = S[n],
        m = Math.ceil(Math.hypot(X - x, Y - y) / 200) || 1;
      for (let t = 0; t <= m; t++)
        if (Math.abs(Math.floor((x + ((X - x) * t) / m) / 300) - i) < 2 && Math.abs(Math.floor((y + ((Y - y) * t) / m) / 300) - j) < 2) {
          if (L === NONE) L = [];
          L.push((M[n] ||= [x / 5, y / 5, X / 5, Y / 5, h]));
          break;
        }
    }
  }
  roads.set(k, L);
  return L;
}
const ROADW = { 1: 4, 2: 5.5, 3: 5.5, 4: 8, 5: 11 };
function road(x, y) {
  let m = 1e9,
    o = null;
  for (const s of mesh60(Math.floor(x / 60), Math.floor(y / 60))) {
    const dx = s[2] - s[0],
      dy = s[3] - s[1],
      t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1))),
      X = s[0] + dx * t,
      Y = s[1] + dy * t,
      e = Math.hypot(X - x, Y - y) - s[4];
    if (e < m) {
      m = e;
      o = { e, s, X, Y, dx, dy };
    }
  }
  return o;
}
const memo = new Map(),
  anchors = new Map();
export function anchor(i, at) {
  // your own address: the base on this block stands round it, not where the block is fullest
  const was = anchors.get(i);
  if (was && at && was[0] === at[0] && was[1] === at[1]) return;
  if (at) anchors.set(i, at);
  else if (!anchors.delete(i)) return;
  memo.delete(i);
}
export const cor = (r, g = 0) => {
  const a = (r.a * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    w = r.w / 2 + g,
    d = r.d / 2 + g;
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([u, v]) => [r.x + u * c - v * s, r.y + u * s + v * c]);
};
const FAR2 = (LOT.w * LOT.w + LOT.d * LOT.d) * 1.0001,
  NEAR2 = (Math.min(LOT.w, LOT.d) - 0.02) ** 2;
const apart = (p, q) => {
  // do two lots keep clear of each other? Far apart or right on top of each other needs no sums
  const d2 = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
  if (d2 > FAR2) return true;
  if (d2 < NEAR2) return false;
  for (let n = 0; n < 2; n++) {
    const r = n ? q : p,
      c = (r.ca ??= Math.cos((r.a * Math.PI) / 180)),
      s = (r.sa ??= Math.sin((r.a * Math.PI) / 180));
    for (let m = 0; m < 2; m++) {
      const x = m ? -s : c,
        y = m ? c : s;
      let a = 1e9, b = -1e9, e = 1e9, f = -1e9; // prettier-ignore
      for (let k = 0; k < 4; k++) {
        const u = p.k[k][0] * x + p.k[k][1] * y,
          v = q.k[k][0] * x + q.k[k][1] * y;
        if (u < a) a = u;
        if (u > b) b = u;
        if (v < e) e = v;
        if (v > f) f = v;
      }
      if (b <= e + 0.01 || f <= a + 0.01) return true;
    }
  }
  return false;
};
export const give = (i, own, L) => String(own) === String(anchors.get(i)) && !memo.has(i) && memo.set(i, L); // worked out next door
export const worked = (i) => memo.has(i);
export const mine = (i) => anchors.get(i);
export const walk = (L, m) => stand.set(mark(L), m);
export function lots(i) {
  if (memo.has(i)) return memo.get(i);
  if (!sure(i)) return []; // its part of the town has not come in yet
  const T = here.tile(i),
    own = anchors.get(i),
    c = own ? { x: own[0], y: own[1] } : spot(i),
    H = survey(i),
    L = [],
    big = H.filter((b) => b.area > 420),
    homes = H.filter((b) => b.area > 55 && b.area < 420 && b.kind !== 'shed');
  for (const b of homes) {
    const q = road(b.x, b.y);
    if (!q || q.e > 24) continue;
    const l = Math.hypot(q.dx, q.dy) || 1;
    let nx = -q.dy / l,
      ny = q.dx / l;
    if (nx * (q.X - b.x) + ny * (q.Y - b.y) < 0) {
      nx = -nx;
      ny = -ny;
    }
    for (const s of [0, -7, 7]) {
      const x = b.x + ny * s,
        y = b.y - nx * s,
        g = road(x, y);
      if (!g || (g.s !== q.s && Math.abs(g.dx * q.dy - g.dy * q.dx) > 0.2 * l * Math.hypot(g.dx, g.dy))) continue;
      const f = g.e - 1.6 - LOT.d / 2,
        r = { x: x + nx * f, y: y + ny * f, a: (Math.atan2(ny, nx) * 180) / Math.PI - 90, ...LOT };
      const K = cor(r, 0),
        M = cor(r, 5);
      if (
        !M.every(([x, y]) => inside(T.ring, x, -y, 0)) ||
        [...K, ...K.map((p, n) => [(p[0] + K[(n + 1) % 4][0]) / 2, (p[1] + K[(n + 1) % 4][1]) / 2]), [r.x, r.y]].some(
          ([x, y]) => (road(x, y) || { e: 99 }).e < 0.6,
        )
      )
        continue;
      r.k = K;
      r.home = 1;
      if (big.some((o) => Math.hypot(o.x - r.x, o.y - r.y) < 16 + Math.sqrt(o.area) / 2)) continue;
      r.e = Math.hypot(r.x - c.x, r.y - c.y) + (s ? 4 : 0) + (ny > 0.3 ? 60 : ny > -0.6 ? 35 : 0);
      L.push(r);
    }
  }
  const M = [];
  for (const g of T.g) {
    const a = (g[2] * Math.PI) / 180,
      C = Math.cos(a),
      S = Math.sin(a),
      n = 2;
    for (let x = 0; x < g[5]; x++)
      for (let y = 0; y < g[6]; y++)
        if (g[7][y * g[5] + x] === '1')
          for (let k = 0; k < n; k++) {
            const u = (x + (k + 0.5) / n - g[5] / 2) * g[3],
              v = (y + 0.5 - g[6] / 2) * g[4],
              X = g[0] + u * C - v * S,
              Y = g[1] + u * S + v * C,
              q = road(X, Y);
            let r = null; // shops, schoolyards and fields: any open lot, on its street when there is one
            if (q && q.e < 45) {
              const l = Math.hypot(q.X - X, q.Y - Y) || 1,
                nx = (q.X - X) / l,
                ny = (q.Y - Y) / l,
                f = q.e - 1.6 - LOT.d / 2;
              r = { x: X + nx * f, y: Y + ny * f, a: (Math.atan2(ny, nx) * 180) / Math.PI - 90, ...LOT };
            } else r = { x: X, y: Y, a: Math.cos(a) > 0 ? g[2] + 180 : g[2], ...LOT };
            r.k = cor(r);
            if (
              !cor(r, 5).every(([x, y]) => inside(T.ring, x, -y, 0)) ||
              [...r.k, [r.x, r.y]].some(([x, y]) => (road(x, y) || { e: 99 }).e < 0.4)
            )
              continue;
            if (H.some((o) => o.area > 600 && Math.hypot(o.x - r.x, o.y - r.y) < 16 + Math.sqrt(o.area) / 2)) continue;
            r.e = Math.hypot(r.x - c.x, r.y - c.y);
            M.push(r);
          }
  }
  // one tight base like a real village: start where the most lots sit close together, then keep taking the nearest one
  const A = [...L, ...M],
    O = [],
    cost = (h, q) => Math.hypot(q.x - h.x, q.y - h.y) + (q.home ? 0 : 14);
  let h = null,
    best = 1e9;
  for (const p of own ? A : L.length ? L : M) {
    if (own && Math.hypot(p.x - c.x, p.y - c.y) > 260 && best < 1e9) continue;
    const D = [],
      T = [];
    for (const q of A) {
      const d = cost(p, q);
      if (d < 170) D.push([d, q]);
    }
    D.sort((a, b) => a[0] - b[0]);
    let sum = 0;
    for (const [d, q] of D) {
      if (T.length >= 14) break;
      if (T.every((o) => apart(o, q))) {
        T.push(q);
        sum += d;
      }
    }
    sum += (14 - T.length) * 200 + (1 - Math.cos((p.a * Math.PI) / 180 + Math.PI)) * 90 + (own ? Math.hypot(p.x - c.x, p.y - c.y) * 9 + (p.home ? 0 : 160) : p.e * 0.3);
    if (sum < best) {
      best = sum;
      h = p;
    }
  }
  if (h) {
    for (const q of A) q.e = q === h ? -1 : cost(h, q);
    A.sort((p, q) => p.e - q.e);
    for (const q of A) if (O.length < 40 && O.every((o) => apart(o, q))) O.push(q); // the first 40 never change: saved games count on them
    // then the back yards and open ground between them, nearest first, so a block really fills up
    const t = (h.a * Math.PI) / 180,
      C = Math.cos(t),
      S = Math.sin(t),
      Y = [];
    for (let u = -13; u <= 13; u++)
      for (let v = -13; v <= 13; v++) {
        const x = h.x + (u * C - v * S) * 9,
          y = h.y + (u * S + v * C) * 9,
          g = road(x, y);
        if (g && g.e < 14) continue;
        const r = { x, y, a: h.a, ...LOT, e: Math.hypot(x - h.x, y - h.y) };
        r.k = cor(r);
        if (r.e > 120 || !cor(r, 4).every(([X, Z]) => inside(T.ring, X, -Z, 0))) continue;
        if (r.k.some(([X, Z]) => (road(X, Z) || { e: 99 }).e < 0.6)) continue;
        if (H.some((o) => o.area > 420 && Math.hypot(o.x - x, o.y - y) < 16 + Math.sqrt(o.area) / 2)) continue;
        Y.push(r);
      }
    const Z = [...Y, ...A].sort((p, q) => p.e - q.e);
    for (const q of Z) if (O.length < 72 && !O.includes(q) && O.every((o) => apart(o, q))) O.push(q);
  }
  memo.set(i, O);
  return O;
}
export const clutter = (i) => {
  // how much on a street would hide a fight: the stacks and tanks of a plant first of all, then warehouses. A street with homes on it is what a base should stand in
  const L = survey(i);
  return L.reduce((n, b) => n + (/^(tank|unit|stack|rack)$/.test(b.kind) ? 3000 : b.area > 420 ? b.area : 0), 0) + (L.filter((b) => b.kind === 'house').length < 20 ? 18000 : 0);
};
const fixed = new Map(); // 'street.lot' -> a building of a street that came with a link
export const fix = (i, L) => L.forEach((b) => fixed.set(`${i}.${b.lot}`, { x: b.x, y: b.y, a: b.a, ...(TRAP[b.k] ? { w: 6.5, d: 6.5, trap: 1 } : LOT) }));
export const place = (i, lot) => fixed.get(`${i}.${lot}`) || spotOf(lots(i), lot); // where a building stands. Traps have their own small spots beside the lots
const stand = new Map(),
  mark = (L) => L.filter((b) => !TRAP[b.k]).map((b) => `${Math.round(b.x)},${Math.round(b.y)}`).join();
export function around(all) {
  const list = all.filter((b) => !TRAP[b.k]),
    k = mark(all);
  let m = stand.get(k);
  if (!m) {
    m = houses(list.map((b) => ({ ...b, r: { x: b.x, y: b.y, a: b.a || 0, ...LOT } })));
    if (stand.size > 40) stand.delete(stand.keys().next().value);
    stand.set(k, m);
  }
  return m;
} // ordinary houses the crews have to walk round
export const onRoad = (x, y) => (road(x, y) || { e: 99 }).e < 0.3;
const BORDER = TOWN.border ?? 1e6; // the border markers stand here on the Lloyd map, and the border runs straight north and south
export const facts = (i) => {
  const H = survey(i).filter((b) => b.area > 60 && (b.kind === 'metal' || b.kind === 'shed'));
  return (q) => around1(q, H);
};
function around1(q, H) {
  // what is really around a lot: metres to a main road, to the nearest steel shed and to the border
  let main = 99;
  for (const s of mesh60(Math.floor(q.x / 60), Math.floor(q.y / 60)))
    if (s[4] >= 8) {
      const dx = s[2] - s[0],
        dy = s[3] - s[1],
        t = Math.max(0, Math.min(1, ((q.x - s[0]) * dx + (q.y - s[1]) * dy) / (dx * dx + dy * dy || 1)));
      main = Math.min(main, Math.hypot(s[0] + dx * t - q.x, s[1] + dy * t - q.y) - s[4]);
    }
  return { main, border: Math.abs(q.x - BORDER), shed: Math.min(120, ...H.map((b) => Math.hypot(b.x - q.x, b.y - q.y))) };
}

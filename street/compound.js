// One walled compound for a whole street: shared walls and rooms like a Clash base, on the real lots. Plain numbers, no screen, no chance: the same
// buildings always give the same walls. Also the lots that carry a bonus, and keeping your wall pieces when the walls move.
// From Clash (rules.js WALLS, WTOP, WHP, WPAY): how many pieces your house allows, which level, their health and price. One Clash piece is one tile, 8 m here.
// OURS: where the walls run, which buildings share a room, and every bonus lot.
import { cos, hypot, sin } from './exact.js'; // the same on every phone, so a buddy's fight plays out the same on yours
import { WALLS, WPAY, WTOP, builders, hq, wtop } from './rules.js';
export const PIECE = 8;
const W = 25,
  D = 27, // a lot, as in base.js
  C = 2, // size of a square while working out the walls, in metres
  EDGE = 2.4; // how far outside the lots the outer wall runs
const IMP = { hq: 6, coil: 4, tower: 4, hid: 4, mg: 3.5, cannon: 3.5, vault: 3, tank: 3, barracks: 2, yard: 1.5, shop: 1, pump: 1, hut: 0.6 };
const far = (f, w, h) => {
  // distance from every square to the nearest square where f is 0 (Felzenszwalb and Huttenlocher's exact two passes)
  const go = (g, n, st, o) => {
    const v = [0],
      z = [-1e9, 1e9],
      q = new Float64Array(n);
    for (let i = 0; i < n; i++) q[i] = g[o + i * st];
    let k = 0;
    for (let i = 1; i < n; i++) {
      let s;
      do {
        s = (q[i] + i * i - q[v[k]] - v[k] * v[k]) / (2 * (i - v[k]));
      } while (s <= z[k] && --k >= 0);
      v[++k] = i;
      z[k] = k ? s : -1e9;
      z[k + 1] = 1e9;
    }
    k = 0;
    for (let i = 0; i < n; i++) {
      while (z[k + 1] < i) k++;
      g[o + i * st] = (i - v[k]) * (i - v[k]) + q[v[k]];
    }
  };
  const g = Float64Array.from(f, (v) => (v ? 1e7 : 0));
  for (let x = 0; x < w; x++) go(g, h, w, x);
  for (let y = 0; y < h; y++) go(g, w, 1, y * w);
  return g.map((v) => Math.sqrt(v) * C);
};
function squares(L, LINK) {
  // who owns which square of ground. Worked out in line with your own street, so straight streets give straight walls
  const t = ((L[0].a || 0) * Math.PI) / 180,
    c = cos(t),
    s = sin(t),
    P = L.map((b) => [b.x * c + b.y * s, -b.x * s + b.y * c, ((b.a || 0) * Math.PI) / 180 - t]),
    x0 = Math.floor((Math.min(...P.map((p) => p[0])) - 34 - LINK) / C) * C,
    y0 = Math.floor((Math.min(...P.map((p) => p[1])) - 34 - LINK) / C) * C,
    w = Math.ceil((Math.max(...P.map((p) => p[0])) + 34 + LINK - x0) / C),
    h = Math.ceil((Math.max(...P.map((p) => p[1])) + 34 + LINK - y0) / C),
    d = new Float32Array(w * h).fill(1e6),
    m = new Float32Array(w * h).fill(1e6),
    l = new Int16Array(w * h),
    edge = new Float32Array(w * h).fill(1e6);
  P.forEach(([X, Y, a], n) => {
    const ca = cos(a),
      sa = sin(a),
      give = -sa * 0.31 + ca * 0.95 > 0 ? 11 : 0, // the street between two rows belongs to one side, so no wall runs down the middle of a road
      R = Math.max(52, LINK * 1.5 + 20);
    for (let j = Math.max(0, Math.floor((Y - R - y0) / C)); j < Math.min(h, (Y + R - y0) / C); j++)
      for (let i = Math.max(0, Math.floor((X - R - x0) / C)); i < Math.min(w, (X + R - x0) / C); i++) {
        const dx = x0 + (i + 0.5) * C - X,
          dy = y0 + (j + 0.5) * C - Y,
          u = Math.abs(dx * ca + dy * sa) - W / 2,
          v = Math.abs(-dx * sa + dy * ca) - D / 2,
          e = u <= 0 && v <= 0 ? Math.max(u, v) : hypot(Math.max(0, u), Math.max(0, v)),
          k = j * w + i,
          q = e < 0 ? e - 1000 : e - give;
        d[k] = Math.min(d[k], e);
        edge[k] = Math.min(edge[k], Math.max(u, v));
        if (q < m[k]) {
          m[k] = q;
          l[k] = n + 1;
        }
      }
  });
  const hull = far(
      d.map((v) => (v <= LINK ? 1 : 0)),
      w,
      h,
    ),
    open = new Uint8Array(w * h),
    Q = [0];
  const on = d.map((v, k) => (edge[k] <= EDGE || hull[k] > LINK - EDGE ? 1 : 0));
  open[0] = 1;
  while (Q.length) {
    const k = Q.pop(),
      x = k % w;
    for (const [q, ok] of [
      [k - 1, x > 0],
      [k + 1, x < w - 1],
      [k - w, k >= w],
      [k + w, k + w < w * h],
    ])
      if (ok && !open[q] && !on[q]) {
        open[q] = 1;
        Q.push(q);
      }
  }
  for (let k = 0; k < w * h; k++) if (open[k]) l[k] = 0; // yards closed in on all sides belong to the compound too
  return { l, w, h, world: (i, j) => [(x0 + i * C) * c - (y0 + j * C) * s, (x0 + i * C) * s + (y0 + j * C) * c] };
}
function trace(G, room) {
  // the lines between squares of different rooms, each from one meeting point to the next
  const { l, w, h } = G,
    at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : room[l[j * w + i]]),
    S = w + 1,
    E = new Map(),
    join = (a, b, p, q) => {
      for (const [m, n] of [
        [a, b],
        [b, a],
      ]) {
        let e = E.get(m);
        if (!e) E.set(m, (e = []));
        e.push([n, p, q]);
      }
    };
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const a = at(i, j);
      if (a !== at(i - 1, j)) join(j * S + i, (j + 1) * S + i, a, at(i - 1, j));
      if (a !== at(i, j - 1)) join(j * S + i, j * S + i + 1, a, at(i, j - 1));
    }
  const done = new Set(),
    out = [],
    key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a),
    walk = (from, e) => {
      const L = [from];
      let p = from,
        n = e;
      for (;;) {
        done.add(key(p, n[0]));
        L.push(n[0]);
        const N = E.get(n[0]);
        if (n[0] === from || N.length !== 2) break;
        const x = N[0][0] === p ? N[1] : N[0];
        p = n[0];
        n = x;
      }
      out.push({ a: Math.min(e[1], e[2]), b: Math.max(e[1], e[2]), L: L.map((k) => [k % S, Math.floor(k / S)]) });
    };
  for (const [k, N] of E) if (N.length !== 2) for (const e of N) if (!done.has(key(k, e[0]))) walk(k, e);
  for (const [k, N] of E) for (const e of N) if (!done.has(key(k, e[0]))) walk(k, e);
  return out;
}
const off = (p, a, b) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
  return hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]);
};
function plain(L, e = 2.7 / C) {
  // fewer corners (Douglas and Peucker)
  if (L.length < 3) return L;
  let m = 0,
    k = 0;
  const n = L.length - 1,
    loop = L[0][0] === L[n][0] && L[0][1] === L[n][1];
  for (let i = 1; i < n; i++) {
    const d = loop ? hypot(L[i][0] - L[0][0], L[i][1] - L[0][1]) : off(L[i], L[0], L[n]);
    if (d > m) {
      m = d;
      k = i;
    }
  }
  return m <= e ? [L[0], L[n]] : [...plain(L.slice(0, k + 1), e).slice(0, -1), ...plain(L.slice(k), e)];
}
const corner = (L) => {
  // a closed line starts at its sharpest point, so no corner is cut
  const n = L.length - 1;
  if (L[0][0] !== L[n][0] || L[0][1] !== L[n][1]) return L;
  let b = -1e9,
    k = 0;
  for (let i = 0; i < n; i++)
    if (L[i][0] + L[i][1] * 1.01 > b) {
      b = L[i][0] + L[i][1] * 1.01;
      k = i;
    }
  return [...L.slice(k, n), ...L.slice(0, k + 1)];
};
const shut = (g, x, y) => {
  if (!g) return 0;
  const i = Math.floor((x - g.x) / g.c),
    j = Math.floor((y - g.y) / g.c);
  return i < 0 || j < 0 || i >= g.w || j >= g.h ? 0 : g.s[j * g.w + i];
};
function gaps(p, q, map) {
  // the parts of a straight stretch with no real house on them: a house on the line is part of the wall
  const L = hypot(q[0] - p[0], q[1] - p[1]),
    n = Math.max(1, Math.round(L / 0.75)),
    o = [];
  let a = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      s = i < n && !shut(map, p[0] + ((q[0] - p[0]) * (i + 0.5)) / n, p[1] + ((q[1] - p[1]) * (i + 0.5)) / n);
    if (s && a < 0) a = t;
    if (!s && a >= 0) {
      const last = o.at(-1);
      if (last && (a - last[1]) * L < 1.6) last[1] = t;
      else o.push([a, t]);
      a = -1;
    }
  }
  return o
    .filter(([s, e]) => (e - s) * L > 1.4 || (o.length === 1 && s === 0 && e === 1))
    .map(([s, e]) => [Math.max(0, s - 1 / L), Math.min(1, e + 1 / L), L]);
}
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
export function layout(list, n, map, road) {
  // One wall round your whole section: the widest wrap that takes everything in, with the pieces you have. Bonus lots stay out in the open on purpose.
  const all = list.filter((b) => !b.trap && !b.bo && IMP[b.k] !== undefined && b.k !== 'mine' && b.k !== 'spikes').length;
  let best = null,
    m = -1e9;
  for (const [link, long] of [
    [13, 1.08],
    [34, 1.5],
    [55, 1.5],
    [20, 1.5],
  ]) {
    const q = plan(list, n, map, road, link, long),
      inn = q.core.filter((i) => !list[i].bo),
      v = inn.reduce((a, i) => a + 3 + IMP[list[i].k], 0) - (long > 1.1 ? 2 : 0);
    if (v > m) {
      m = v;
      best = q;
    }
    if (inn.length >= all) return q;
  }
  return best;
}
function plan(list, n, map, road, link, long) {
  // list = [{ k, x, y, a }], n = pieces to spend. Gives the pieces, outer wall first, then the rooms, then small rings round far buildings
  const L = list.map((b, i) => ({ ...b, i })).filter((b) => !b.trap && IMP[b.k] !== undefined && b.k !== 'mine' && b.k !== 'spikes');
  L.sort((a, b) => (b.k === 'hq') - (a.k === 'hq') || a.i - b.i);
  const none = { P: [], room: {}, core: [], n: 0 };
  if (!L.length || n < 8) return none;
  const G = squares(L, link),
    N = L.length,
    X = new Map(), // how many pieces lie between any two neighbours (0 = outside)
    own = Array.from({ length: N + 1 }, (_, i) => i);
  for (const t of trace(G, own)) {
    const S = plain(corner(t.L)).map((p) => G.world(...p));
    let c = 0;
    for (let i = 1; i < S.length; i++) for (const [s, e, l] of gaps(S[i - 1], S[i], map)) c += ((e - s) * l) / (PIECE * long); // pieces may stretch a little to fit
    const k = t.a * 1000 + t.b,
      q = X.get(k) || { a: t.a, b: t.b, c: 0, m: 0 };
    q.c += c;
    q.m += t.L.length * C;
    X.set(k, q);
  }
  const A = [...X.values()],
    ring = (S) => A.reduce((c, q) => c + (S.has(q.a) !== S.has(q.b) ? q.c : 0), 0),
    near = (S, i) => A.some((q) => q.a && q.m > 6 && ((q.a === i && S.has(q.b)) || (q.b === i && S.has(q.a)))),
    grow = (S) => {
      const o = new Set([1]);
      for (let k = 1; k;) {
        k = 0;
        for (const i of S)
          if (!o.has(i) && near(o, i)) {
            o.add(i);
            k = 1;
          }
      }
      return o;
    },
    imp = (i) => IMP[L[i - 1].k];
  let S = grow(new Set(own.slice(1)));
  const share = (k) => (k < 4 ? 1 : 0.88) * n; // OURS: the wall round everything comes first, the rest makes rooms inside
  const lim = () => share(S.size);
  while (S.size > 1 && ring(S) > lim()) {
    // too long for the pieces you have: leave out what matters least and saves most
    const now = ring(S);
    let b = null,
      m = 1e9;
    for (const i of S)
      if (i > 1) {
        const T = new Set(S);
        T.delete(i);
        if (grow(T).size < T.size) continue;
        const v = imp(i) * 1.7 - (now - ring(T)) - dist(L[i - 1], L[0]) / 25;
        if (v < m) {
          m = v;
          b = T;
        }
      }
    if (!b) break;
    S = b;
  }
  for (let k = 1; k;) {
    k = 0;
    const now = ring(S);
    let b = null,
      m = -1e9;
    for (const i of own.slice(1)) {
      if (S.has(i) || !near(S, i)) continue;
      const T = new Set(S).add(i),
        c = ring(T),
        v = imp(i) * 1.2 - (c - now) * 1.5;
      if (c <= share(T.size) && v > m) {
        m = v;
        b = T;
      }
    }
    if (b) {
      S = b;
      k = 1;
    }
  }
  if (ring(S) > n)
    return N > 1
      ? plan(
          list.map((b) => (b.k === 'hq' ? b : { ...b, k: '' })),
          n,
          map,
          road,
          link,
          long,
        )
      : none; // an awkward corner: walls round the house alone
  const rest = n - ring(S) - 1,
    away = [], // nothing outside gets a ring of its own
    split = (budget) => {
      // every building starts with a room of its own; the least useful walls go until the pieces are enough
      const R = own.map((i) => (S.has(i) ? i : 0)),
        w = own.map((i) => (i ? imp(i) + (i === 1 ? 5 : 0) : 0));
      for (;;) {
        const M = new Map();
        let sum = 0;
        for (const q of A) {
          const a = Math.min(R[q.a], R[q.b]),
            b = Math.max(R[q.a], R[q.b]);
          if (!a || a === b) continue;
          sum += q.c;
          const k = a * 1000 + b,
            e = M.get(k) || { a, b, c: 0 };
          e.c += q.c;
          M.set(k, e);
        }
        let b = null,
          m = 1e9;
        for (const e of M.values()) {
          const v = (w[e.a] * w[e.b]) / Math.max(0.4, e.c);
          if (v < m) {
            m = v;
            b = e;
          }
        }
        if (!b || (sum <= budget && m > 0.9)) return { R, sum };
        for (let i = 1; i <= N; i++) if (R[i] === b.b) R[i] = b.a;
        w[b.a] += w[b.b];
      }
    };
  let T = split(away.length ? rest * 0.6 : rest),
    left = rest - T.sum;
  const extra = [];
  for (const i of away.sort((a, b) => imp(b) + (L[b - 1].bo ? 3 : 0) - imp(a) - (L[a - 1].bo ? 3 : 0) || a - b)) {
    const c = ring(new Set([i])) + 0.5;
    if (c <= left) {
      left -= c;
      extra.push(i);
    }
  }
  if (extra.length) T = split(T.sum + left);
  const room = T.R.slice();
  for (const i of extra) room[i] = i;
  const F = trace(G, room).map((t) => ({ o: t.a ? 0 : extra.includes(t.b) ? 2 : 1, S: plain(corner(t.L)).map((p) => G.world(...p)) })),
    cut = (len) => {
      const P = [];
      let e = 0;
      for (const o of [1, 0, 2])
        for (const t of F)
          if (t.o === o)
            for (let i = 1; i < t.S.length; i++) {
              const p = t.S[i - 1],
                q = t.S[i],
                U = gaps(p, q, map);
              e++;
              for (const [s, f, l] of U) {
                const m = Math.max(1, Math.round(((f - s) * l) / len));
                for (let k = 0; k < m; k++) {
                  const a = s + ((f - s) * k) / m,
                    b = s + ((f - s) * (k + 1)) / m,
                    r = (v) => Math.round(v * 100) / 100;
                  P.push({
                    x1: r(p[0] + (q[0] - p[0]) * a),
                    y1: r(p[1] + (q[1] - p[1]) * a),
                    x2: r(p[0] + (q[0] - p[0]) * b),
                    y2: r(p[1] + (q[1] - p[1]) * b),
                    o,
                    e,
                    c: (k === 0 ? 1 : 0) + (k === m - 1 ? 2 : 0), // which ends are corners
                  });
                }
              }
            }
      return P;
    };
  let len = PIECE,
    P = cut(len);
  while (P.length > n && len < 14.5) P = cut((len += 0.4));
  if (P.length > n) return plan(list, n - 4, map, road, link, long); // still too many: plan a smaller one
  if (road) for (const p of P) if (road((p.x1 + p.x2) / 2, (p.y1 + p.y2) / 2)) p.g = 1; // across a street: drawn as a gate
  const where = {};
  L.forEach((b, i) => {
    where[b.i] = !room[i + 1] ? 0 : extra.includes(i + 1) ? -1 : room[i + 1];
  }); // 0 = open ground, -1 = its own ring, otherwise its room
  return { P, room: where, core: [...S].map((i) => L[i - 1].i), n: P.length };
}

// ---------- whose pieces ----------
const mid = (p) => [(p.x1 + p.x2) / 2, (p.y1 + p.y2) / 2],
  hash = (a, b) => {
    const v = Math.sin(a * 91.7 + b * 47.3) * 9731.3;
    return v - Math.floor(v);
  };
export const allowed = (s) => (s.test ? WALLS[5] : WALLS[Math.min(6, hq(s)) - 1]);
export function rivalWalls(i, x, P) {
  // a rival's pieces: the best their house allows, some stretches one level behind
  const l = Math.ceil(x - 0.001),
    f = x - l + 1,
    top = WTOP[l - 1],
    was = f > 0.99 ? top : Math.max(1, WTOP[l - 2]); // a street on its way up (R.rival) still has some of its old ones
  return top ? P.map((p) => ({ ...p, l: Math.max(1, (f > 0.99 || hash(i + 7, p.e) < f ? top : was) - (hash(i, p.e) < (p.o ? 0.35 : 0.15) ? 1 : 0)) })) : [];
}
export function keep(s, P) {
  // your own pieces: s.w = { n: how many you have put up, p: [[x, y, level]] }. When the walls move, a piece that stays put keeps its level and the rest go to the outer wall first, best ones first
  s.w ||= { n: 0, p: [] };
  const old = s.w.p.map((q) => [...q]),
    out = P.map((p) => {
      const [x, y] = mid(p);
      let b = -1,
        m = 4;
      old.forEach((q, i) => {
        const d = q[0] === null ? 9 : hypot(q[0] - x, q[1] - y);
        if (d < m) {
          m = d;
          b = i;
        }
      });
      return { ...p, l: b < 0 ? 0 : old.splice(b, 1)[0][2] };
    });
  old.sort((a, b) => b[2] - a[2]);
  for (const p of out) if (!p.l) p.l = old.length ? old.shift()[2] : 1;
  s.w.p = [
    ...out.map((p) => {
      const [x, y] = mid(p);
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10, p.l];
    }),
    ...old.filter((q) => q[2] > 1).map((q) => [null, 0, q[2]]),
  ]; // spares above level 1 wait here until there is a place for them
  return out;
}
export const price = (P, I) => {
  // what one level costs for the weakest pieces among those chosen
  const l = Math.min(...I.map((i) => P[i].l)),
    N = I.filter((i) => P[i].l === l);
  return { l, N, cost: l < 6 ? N.length * WPAY[l] : 0 };
};
export function strengthen(s, P, I, to) {
  // one level up for the weakest pieces among those chosen, or straight to a level while testing
  const { l, N, cost } = price(P, I);
  if (s.test && to) for (const i of I) P[i].l = to;
  else {
    if (l >= 6) return 'That is the top level.';
    if (l >= wtop(s)) return `Needs your house at level ${WTOP.findIndex((q) => q > l) + 1}.`;
    const w = s.cash < cost && l >= 4 && s.oil >= cost ? 'oil' : 'cash'; // Clash: from this level on, either money will do
    if (!s.test && builders(s) < 1) return 'Both builders are busy.';
    if (!s.test && s[w] < cost) return `You need ${Math.ceil(cost - s.cash).toLocaleString()} more cash.`;
    if (!s.test) s[w] -= cost;
    for (const i of N) P[i].l++;
  }
  P.forEach((p, i) => (s.w.p[i][2] = p.l));
  return '';
}
export function migrate(s) {
  // saves from before the shared walls had 12 pieces round one building (b.f)
  if (!s.w) {
    s.w = { n: 0, p: [] };
    for (const b of s.b) if (b.f) for (const l of b.f) s.w.p.push([null, 0, Math.max(1, Math.min(6, l || 1))]);
    s.w.n = s.w.p.length;
  }
  if (s.test) s.w.n = Math.max(s.w.n, WALLS[5]);
  for (const b of s.b) delete b.f;
  for (const h of s.hits || [])
    if (h.list && !h.walls) {
      h.walls = h.list.flatMap((b) => (b.f ? old12(b) : []));
      for (const b of h.list) delete b.f;
    }
  return s;
}
function old12(b) {
  // an old fence round one building as free-standing pieces, for old replays
  const a = ((b.a || 0) * Math.PI) / 180,
    c = cos(a),
    s = sin(a),
    g = (u, v) => [+(b.x + u * c - v * s).toFixed(1), +(b.y + u * s + v * c).toFixed(1)],
    K = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ].map(([u, v]) => [u * 12.2, v * 13.2]);
  return b.f.map((l, i) => {
    const p = K[Math.floor(i / 3)],
      q = K[(Math.floor(i / 3) + 1) % 4],
      t = (i % 3) / 3,
      m = (k) => g(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k),
      [x1, y1] = m(t),
      [x2, y2] = m(t + 1 / 3);
    return { x1, y1, x2, y2, l: l || 1 };
  });
}

// ---------- bonus lots (all OURS): better ones lie farther out, so you choose between more money and easier walls ----------
export const BONUS = {
  oil: { name: 'Oil seam', say: 'Heavy oil right under the lot.', for: ['pump'], gain: 'oil', col: '#2c2f3a' },
  corner: { name: 'Busy corner', say: 'Every truck in town drives by.', for: ['shop'], gain: 'cash', col: '#3f8a35' },
  border: { name: 'On the border', say: 'Shoppers come over from both provinces.', for: ['shop'], gain: 'cash', col: '#3f8a35' },
  rail: {
    name: 'By the tracks',
    say: 'Goods and oil load straight onto the train.',
    for: ['shop', 'pump'],
    gain: 'income',
    col: '#8a5a2c',
  },
  hut: { name: 'Old Quonset', say: 'A big dry shed that is already standing.', for: ['vault', 'tank'], gain: 'storage', col: '#6b7480' },
  hill: {
    name: 'High ground',
    say: 'You can see right down the street from here.',
    for: ['cannon', 'tower', 'coil', 'mg', 'hid'],
    gain: 'range',
    col: '#c2541d',
  },
};
export function bonuses(i, L, fact = () => ({})) {
  // which lots of street i carry a bonus: { lot: { t, v } }. L = its lots in order from the middle, fact(q) = what is really around that lot
  const o = {},
    used = [],
    c = L[0];
  if (!c) return o;
  const Q = L.map((q, n) => ({ q, n, d: dist(q, c), f: null })).filter((e) => e.n > 5 && e.d > 52 && e.d < 175);
  if (!Q.length) return o;
  const lo = 60,
    hi = Math.max(120, Math.min(160, Math.max(...Q.map((e) => e.d))));
  for (const e of Q) e.f = fact(e.q);
  const score = {
    border: (e) => (e.f.border < 90 ? 3 - e.f.border / 90 : -9),
    corner: (e) => 2 - e.f.main / 60 + hash(i, e.n + 7) * 0.3,
    hut: (e) => 1 - e.f.shed / 80 + hash(i, e.n + 31) * 0.5,
    oil: (e) => hash(i, e.n + 3) + e.d / 220,
    hill: (e) => hash(i, e.n + 17),
    rail: (e) => hash(i, e.n + 53) + e.d / 300,
  };
  for (const t of ['border', 'corner', 'oil', 'hut', 'hill', 'rail', 'oil']) {
    if (t === 'corner' && Object.values(o).some((b) => b.t === 'border')) continue;
    let b = null,
      m = -5;
    for (const e of Q) {
      if (o[e.n] || used.some((u) => dist(u, e.q) < 34)) continue;
      const v = score[t](e);
      if (v > m) {
        m = v;
        b = e;
      }
    }
    if (!b) continue;
    const k = Math.max(0, Math.min(1, (b.d - lo) / (hi - lo)));
    o[b.n] = { t, v: t === 'hill' ? Math.round((20 + 10 * k) / 5) * 5 : Math.round((25 + 35 * k) / 5) * 5 }; // 25 to 60%. High ground adds 20 to 30% reach, which is 45 to 70% more ground covered
    used.push(b.q);
  }
  return o;
}
export const fits = (bo, k) => !!bo && BONUS[bo.t].for.includes(k);
export const seat = (list, O) => list.map((b) => (fits(O[b.lot], b.k) ? { ...b, bo: O[b.lot] } : b.bo ? { ...b, bo: undefined } : b));
export function rivalSeats(i, l, list, O) {
  // rivals go for bonuses too: from level 2 they put a store or a pumpjack out there, from level 4 two things, from level 6 three
  const L = list.map((b) => ({ ...b })),
    taken = new Set(L.map((b) => b.lot)),
    spots = Object.keys(O)
      .map(Number)
      .sort((a, b) => hash(i, a) - hash(i, b));
  let n = l < 2 ? 0 : l < 4 ? 1 : l < 6 ? 2 : 3;
  for (const lot of spots) {
    if (!n) break;
    const b = L.findLast((q) => BONUS[O[lot].t].for.includes(q.k) && !O[q.lot]);
    if (!b) continue;
    const was = L.find((q) => q.lot === lot);
    if (was) was.lot = b.lot;
    else if (taken.has(lot)) continue;
    b.lot = lot;
    n--;
  }
  return seat(L, O);
}

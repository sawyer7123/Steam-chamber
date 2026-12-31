// The raid itself: plain numbers, 0.1 s steps, no clock and no luck, so the same drops always give the same fight. rules.js passes all of this on.
import { T } from './clash.js';
import { CREW, HIT, HP, WHP, reach, row } from './rules.js';
import { arm, fire } from './guns.js';
export const TILE = 8, // one Clash tile in metres on our streets
  TIME = 180,
  STEP = 0.1;
const EDGE = 10, // a building's edge is this far from its middle; ranges are measured from the edge
  CELL = 3;
export const BODY = { goon: 1.65, sparky: 1.65, wb: 1.65, rocket: 1.8, medic: 1.65, pirate: 2.6, ice: 5, drone: 2.2 }; // room each one takes up, in metres
let GROUND = null;
export const ground = (f) => {
  GROUND = f;
}; // the ordinary houses of a street: { x, y, w, h, c, s } = squares of c metres, s = 1 where a house stands

// ---------- walls: free-standing pieces from one point to another ----------
export const HW = 12.2,
  HD = 13.2;
const SIDE = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
export function oldFences(list) {
  // ADAPTER: the old 12-piece fence round one building, as free-standing pieces. n = whose, i = which piece. Goes away when the compound brings its own walls
  const W = [];
  list.forEach((b, n) => {
    if (!b.f) return;
    const c = Math.cos(((b.a || 0) * Math.PI) / 180),
      s = Math.sin(((b.a || 0) * Math.PI) / 180),
      at = (u, v) => [b.x + u * c - v * s, b.y + u * s + v * c];
    b.f.forEach((l, i) => {
      if (!l) return;
      const S = SIDE[(i / 3) | 0],
        t = (((i % 3) - 1) * 2) / 3,
        p =
          ((i / 3) | 0) % 2
            ? [at(S[0] * HW, (t - 1 / 3) * HD), at(S[0] * HW, (t + 1 / 3) * HD)]
            : [at((t - 1 / 3) * HW, S[1] * HD), at((t + 1 / 3) * HW, S[1] * HD)];
      W.push({ x1: p[0][0], y1: p[0][1], x2: p[1][0], y2: p[1][1], l, n, i });
    });
  });
  return W;
}

// ---------- one grid for walking: houses and buildings are solid, a standing wall can be broken through ----------
function terrain(r, map) {
  let g = map;
  if (!g) {
    const X = r.b.map((b) => b.x),
      Y = r.b.map((b) => b.y),
      x = Math.min(...X) - 110,
      y = Math.min(...Y) - 110;
    g = { x, y, c: CELL, w: Math.ceil((Math.max(...X) + 110 - x) / CELL), h: Math.ceil((Math.max(...Y) + 110 - y) / CELL), s: null };
  }
  const N = g.w * g.h,
    o = { x: g.x, y: g.y, w: g.w, h: g.h, c: g.c, s: new Uint8Array(N), k: new Int16Array(N) }; // s: 1 house, 2 building; k: wall number + 1
  if (g.s) for (let i = 0; i < N; i++) o.s[i] = g.s[i] ? 1 : 0;
  r.g = o;
  for (const b of r.b) if (!b.trap) stamp(o, b, 2);
  r.w.forEach((w, n) => {
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1),
      m = Math.max(1, Math.ceil(L / 0.6));
    let pi = -1,
      pj = -1;
    for (let q = 0; q <= m; q++) {
      const i = Math.floor((w.x1 + ((w.x2 - w.x1) * q) / m - o.x) / o.c),
        j = Math.floor((w.y1 + ((w.y2 - w.y1) * q) / m - o.y) / o.c);
      if (i === pi && j === pj) continue;
      if (pi >= 0 && i !== pi && j !== pj) lay(o, i, pj, n); // no slipping through a corner
      lay(o, i, j, n);
      pi = i;
      pj = j;
    }
  });
}
const lay = (g, i, j, n) => {
  if (i < 0 || j < 0 || i >= g.w || j >= g.h) return;
  const k = j * g.w + i;
  if (!g.k[k]) g.k[k] = n + 1;
};
function stamp(g, b, v) {
  const R = 7.6,
    n = Math.ceil(R / g.c) + 1,
    ci = Math.floor((b.x - g.x) / g.c),
    cj = Math.floor((b.y - g.y) / g.c);
  for (let i = ci - n; i <= ci + n; i++)
    for (let j = cj - n; j <= cj + n; j++) {
      if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue;
      const k = j * g.w + i;
      if (Math.hypot(g.x + (i + 0.5) * g.c - b.x, g.y + (j + 0.5) * g.c - b.y) < R && (v ? !g.s[k] : g.s[k] === 2)) g.s[k] = v;
    }
}
const cell = (g, x, y) => {
  const i = Math.floor((x - g.x) / g.c),
    j = Math.floor((y - g.y) / g.c);
  return i < 0 || j < 0 || i >= g.w || j >= g.h ? -1 : j * g.w + i;
};
const solid = (g, k) => k >= 0 && (g.s[k] || g.k[k]);
function clear(g, x, y, X, Y) {
  // can you walk there in a straight line?
  const n = Math.ceil(Math.hypot(X - x, Y - y) / 1.5);
  let free = !solid(g, cell(g, x, y));
  for (let i = 1; i <= n; i++) {
    const s = solid(g, cell(g, x + ((X - x) * i) / n, y + ((Y - y) * i) / n));
    if (s && free) return false;
    if (!s) free = true;
  }
  return true;
}
function sight(g, x, y, X, Y) {
  // is there a wall in the way of a low shot?
  const d = Math.hypot(X - x, Y - y),
    n = Math.ceil(d / 1.5),
    m = Math.floor(n * Math.max(0, 1 - 5 / Math.max(5, d)));
  for (let i = 0; i <= m; i++) {
    const k = cell(g, x + ((X - x) * i) / n, y + ((Y - y) * i) / n);
    if (k >= 0 && g.k[k]) return false;
  }
  return true;
}
const HIGH = (S) => S.range >= 3 || S.air; // OURS: rifles and rockets shoot over a wall. Everyone else has to get past it (as Clash's ground troops do)

// ---------- how far every square is from a place to shoot at a building, round the houses, and through a wall when that is quicker ----------
const BK = Array.from({ length: 1024 }, () => []);
function flood(r, t, S, soft) {
  const g = r.g,
    N = g.w * g.h,
    d = new Int32Array(N).fill(1e9),
    reach = soft ? EDGE + 3 : EDGE + S.range * TILE - 1.5,
    high = HIGH(S),
    n = Math.ceil(reach / g.c),
    ci = Math.floor((t.x - g.x) / g.c),
    cj = Math.floor((t.y - g.y) / g.c);
  let left = 0;
  const put = (k, v) => {
    d[k] = v;
    BK[v & 1023].push(k);
    left++;
  };
  for (let i = ci - n; i <= ci + n; i++)
    for (let j = cj - n; j <= cj + n; j++) {
      if (i < 0 || j < 0 || i >= g.w || j >= g.h) continue;
      const k = j * g.w + i,
        x = g.x + (i + 0.5) * g.c,
        y = g.y + (j + 0.5) * g.c;
      if (g.s[k] || g.k[k] || Math.hypot(x - t.x, y - t.y) > reach) continue;
      if (high || sight(g, x, y, t.x, t.y)) put(k, 0);
    }
  if (!left && ci >= 0 && cj >= 0 && ci < g.w && cj < g.h) put(cj * g.w + ci, 0);
  // a wall costs the walk you could do while the crew breaks it: its health against a quarter of the crew (OURS: the quarter)
  let hit = 20;
  if (!soft) for (const u of r.u) if (u.hp > 0 && u.k !== 'wb' && u.k !== 'medic' && u.k !== 'drone') hit += HIT(u.k, r.gear) * 0.25;
  const pace = (S.speed * TILE * 0.8 * 5) / g.c,
    dead = r.w.map((w) => (soft ? 40 : Math.min(700, 8 + Math.round((w.hp / hit) * pace))));
  // stop a little past the last fighter who needs it: the far side of town does not matter
  const need = [];
  for (const u of r.u)
    if (u.hp > 0 && !T[u.k].air) {
      const k = cell(g, u.x, u.y);
      if (k >= 0) need.push(k);
    }
  const w = g.w,
    h = g.h,
    s = g.s,
    W = g.k,
    OFF = [1, -1, w, -w, 1 + w, 1 - w, w - 1, -1 - w];
  let stop = 1e9,
    nx = 0;
  for (let v = 0; left > 0 && v < stop; v++) {
    const L = BK[v & 1023];
    for (let q = 0; q < L.length; q++) {
      const k = L[q];
      left--;
      if (d[k] !== v) continue;
      const x = k % w,
        y = (k / w) | 0,
        edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      for (let e = 0; e < 8; e++) {
        if (edge) {
          const X = x + (e === 0 || e === 4 || e === 5 ? 1 : e === 2 || e === 3 ? 0 : -1),
            Y = y + (e === 2 || e === 4 || e === 6 ? 1 : e < 2 ? 0 : -1);
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        }
        const o = k + OFF[e];
        let c = v + (e > 3 ? 7 : 5);
        if (d[o] <= c) continue;
        if (e > 3) {
          const a = k + (e < 6 ? 1 : -1),
            b = k + (e === 4 || e === 6 ? w : -w);
          if (s[a] || s[b] || W[a] || W[b]) continue; // no cutting corners
        }
        if (s[o]) c += 200;
        if (W[o]) c += dead[W[o] - 1];
        if (c < d[o]) put(o, c);
      }
    }
    L.length = 0;
    if (stop === 1e9 && v % 16 === 0) {
      while (nx < need.length && d[need[nx]] <= v) nx++;
      if (nx === need.length) stop = v + 60;
    }
  }
  if (left > 0) for (const L of BK) L.length = 0;
  return { d, ver: r.ver, at: r.time };
}
function field(r, t, k, u) {
  // shared by everyone who wants the same thing. At most two new ones a step, and one refresh, so nothing stutters
  const S = T[k],
    key = t.n * 100 + (k === 'wb' ? 99 : Math.round(S.range * 4)),
    F = r.f.get(key);
  const c = u && F ? cell(r.g, u.x, u.y) : -1;
  const lost = c >= 0 && F.d[c] >= 1e9;
  if (F && !lost && (F.ver === r.ver || r.nf >= 1 || r.time - F.at < 0.8)) return F;
  if ((!F || lost) && r.nf >= 2) return null;
  r.nf++;
  const G = flood(r, t, S, k === 'wb');
  r.f.set(key, G);
  return G;
}

export function raid(list, crew, gear = 0, walls = null) {
  const W = walls || oldFences(list),
    r = {
      gear,
      did: {},
      zone: zone(list),
      broke: [],
      boom: [],
      time: 0,
      n: 0,
      over: false,
      stars: 0,
      pct: 0,
      healed: 0,
      u: [],
      shots: [],
      fell: [],
      left: { ...crew },
      w: W.map((w) => ({ ...w, hp: WHP[w.l - 1], max: WHP[w.l - 1] })),
      f: new Map(), // paths
      fly: [], // rockets and shells on their way
      nf: 0,
      ver: 0,
      b: list.map((q, n) => {
        const L = row(q.k, q.l) || [0, 0, 1, 0];
        return {
          n,
          k: q.k,
          l: q.l,
          x: q.x,
          y: q.y,
          r: EDGE,
          a: ((q.a || 0) * Math.PI) / 180,
          hp: L[2],
          max: L[2],
          dps: L[3],
          range: reach(q) * TILE,
          bo: q.bo,
          cool: 0,
          hit: -9,
          ...arm(q),
        };
      }),
    };
  terrain(r, GROUND ? GROUND(list) : null);
  return r;
}
export function zone(list, m = 13) {
  // the red area: nobody can be dropped inside it. A line pulled tight around the whole base, a bit out from the walls
  const P = list
      .flatMap((b) => Array.from({ length: 10 }, (_, i) => [b.x + Math.cos(i * 0.6283) * (13 + m), b.y + Math.sin(i * 0.6283) * (13 + m)]))
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    half = (L) => {
      const o = [];
      for (const p of L) {
        while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0)
          o.pop();
        o.push(p);
      }
      o.pop();
      return o;
    };
  return [...half(P), ...half([...P].reverse())];
}
export const inZone = (Z, x, y) =>
  Z.every((p, i) => {
    const q = Z[(i + 1) % Z.length];
    return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0;
  });
// OURS (Total War's idea, Clash sends one at a time): a tap sends a squad that lines up in ranks and goes for the same target. Better gear, bigger squads
const SQUAD = {
  goon: [5, 8, 10],
  sparky: [3, 5, 6],
  ice: [1, 1, 1],
  wb: [2, 2, 2],
  pirate: [2, 3, 4],
  drone: [2, 3, 3],
  rocket: [2, 2, 2],
  medic: [2, 2, 2],
};
export const squadOf = (k, gear) => SQUAD[k][Math.min(2, gear || 0)];
export function drop(r, k, x, y, one) {
  // one: 1 = a single fighter, 2 = a squad, nothing = the handful rivals send
  if (r.over || !r.left[k]) return 'None left. Pick someone else.';
  if (r.zone ? inZone(r.zone, x, y) : r.b.some((b) => b.hp > 0 && Math.hypot(b.x - x, b.y - y) < 21))
    return 'Not inside the red area. Start from outside their base.';
  if (!r.b.some((b) => Math.hypot(b.x - x, b.y - y) < 150)) return 'Too far away. Tap closer to their street.';
  const n = Math.min(one === 2 ? squadOf(k, r.gear) : one ? 1 : CREW[k].squad, r.left[k]),
    C = r.zone ? r.zone.reduce((c, p) => [c[0] + p[0] / r.zone.length, c[1] + p[1] / r.zone.length], [0, 0]) : [r.b[0].x, r.b[0].y],
    H = Math.atan2(C[1] - y, C[0] - x),
    ch = Math.cos(H),
    sh = Math.sin(H),
    wide = n > 6 ? 5 : n > 4 ? 3 : n,
    room = 2 * BODY[k] + 0.7;
  r.sq = (r.sq || 0) + 1;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / wide),
      inRow = Math.min(wide, n - row * wide),
      side = ((i % wide) - (inRow - 1) / 2) * room;
    let back = row * room,
      X,
      Y;
    do {
      X = x - ch * back - sh * side;
      Y = y - sh * back + ch * side;
      back += 1.5;
    } while (r.zone && back < 60 && inZone(r.zone, X, Y));
    const h = Math.atan2(r.b[0].y - Y, r.b[0].x - X);
    r.u.push({
      id: r.u.length,
      sq: r.sq,
      k,
      x: X,
      y: Y,
      px: X,
      py: Y,
      hp: HP(k, r.gear),
      max: HP(k, r.gear),
      a: h,
      pa: h,
      h,
      v: 0,
      t: null,
      go: false,
      cool: 0,
    });
  }
  r.left[k] -= n;
  return '';
}

// ---------- moving: everyone gathers speed, turns, and slows down before they stop ----------
const TURN = { ice: 0.3, pirate: 0.6, drone: 0.7 },
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  face = (u, x, y, k = 0.7) => {
    const e = wrap(Math.atan2(y - u.y, x - u.x) - u.a);
    u.a = wrap(u.a + Math.max(-k, Math.min(k, e)));
    u.h = u.a;
    return Math.abs(e) <= k + 0.1;
  };
function walk(r, u, S, X, Y, end) {
  const dx = X - u.x,
    dy = Y - u.y,
    d = Math.hypot(dx, dy);
  if (d < 0.05) {
    u.v = 0;
    return;
  }
  let top = S.speed * TILE * STEP * 0.8;
  if (u.k === 'ice' && !end) {
    // trucks and tanks keep their distance from the one in front
    const c = Math.cos(u.h),
      s = Math.sin(u.h);
    for (const q of r.u) {
      if (q === u || q.k !== 'ice' || q.hp <= 0) continue;
      const f = (q.x - u.x) * c + (q.y - u.y) * s;
      if (f > 0 && f < 14 && Math.abs((q.y - u.y) * c - (q.x - u.x) * s) < 5) {
        top *= 0.45;
        break;
      }
    }
  }
  const want = Math.atan2(dy, dx),
    e = wrap(want - u.h),
    k = d < 5 ? 1.6 : TURN[u.k] || 0.9;
  u.h = wrap(u.h + Math.max(-k, Math.min(k, e)));
  const bend = Math.max(0.2, Math.cos(wrap(want - u.h)));
  u.v = Math.min(u.v + top * (u.k === 'ice' ? 0.2 : 0.35), top * bend, end ? Math.max(top * 0.22, d * 0.42) : top, d);
  let x = u.x + Math.cos(u.h) * u.v,
    y = u.y + Math.sin(u.h) * u.v;
  const c = S.air ? -1 : cell(r.g, x, y);
  if (solid(r.g, c) && !solid(r.g, cell(r.g, u.x, u.y)) && !(u.thru > r.time && r.g.s[c] === 1 && !r.g.k[c])) {
    // brush along whatever is in the way
    const sx = u.x + Math.sign(dx) * Math.min(u.v, Math.abs(dx)),
      sy = u.y + Math.sign(dy) * Math.min(u.v, Math.abs(dy));
    if (Math.abs(dx) > 0.3 && !solid(r.g, cell(r.g, sx, u.y))) [x, y] = [sx, u.y];
    else if (Math.abs(dy) > 0.3 && !solid(r.g, cell(r.g, u.x, sy))) [x, y] = [u.x, sy];
    else {
      u.v = 0;
      return;
    }
    u.h = Math.atan2(y - u.y, x - u.x);
  }
  u.x = x;
  u.y = y;
  u.a = u.h;
}
function route(r, u, S, F) {
  // the farthest point down the path that can be walked to in a straight line, a little to one side so nobody marches in single file
  const g = r.g,
    d = F.d;
  let k = cell(g, u.x, u.y),
    wall = -1,
    X = u.x,
    Y = u.y;
  if (k < 0) {
    u.wx = Math.max(g.x + 2, Math.min(g.x + g.w * g.c - 2, u.x));
    u.wy = Math.max(g.y + 2, Math.min(g.y + g.h * g.c - 2, u.y));
    return -1;
  }
  let at = k;
  for (let n = 0; n < 14 && d[k] > 0; n++) {
    const x = k % g.w,
      y = (k / g.w) | 0;
    let m = d[k],
      b = k;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        const I = x + i,
          J = y + j;
        if (I < 0 || J < 0 || I >= g.w || J >= g.h || (!i && !j)) continue;
        if (i && j && (solid(g, y * g.w + I) || solid(g, J * g.w + x))) continue;
        const e = d[J * g.w + I];
        if (e < m) {
          m = e;
          b = J * g.w + I;
        }
      }
    if (b === k) break;
    k = b;
    if (n < 2 && g.s[k] === 1) u.thru = r.time + 1; // boxed in by houses: cut through the yard rather than stand there
    if (g.k[k]) {
      wall = g.k[k] - 1;
      break;
    }
    const px = g.x + ((k % g.w) + 0.5) * g.c,
      py = g.y + (((k / g.w) | 0) + 0.5) * g.c;
    if (n && !clear(g, u.x, u.y, px, py)) break;
    X = px;
    Y = py;
    at = k;
  }
  const L = Math.hypot(X - u.x, Y - u.y);
  if (L > 9) {
    const o = (((u.id * 0.377) % 1) - 0.5) * Math.min(9, L * 0.5),
      x = X - ((Y - u.y) / L) * o,
      y = Y + ((X - u.x) / L) * o,
      c = cell(g, x, y);
    if (c >= 0 && !solid(g, c) && d[c] < d[at] + 14 && clear(g, u.x, u.y, x, y)) {
      X = x;
      Y = y;
    }
  }
  u.wx = X;
  u.wy = Y;
  return wall;
}
const onWall = (w, x, y) => {
  const dx = w.x2 - w.x1,
    dy = w.y2 - w.y1,
    t = Math.max(0.1, Math.min(0.9, ((x - w.x1) * dx + (y - w.y1) * dy) / (dx * dx + dy * dy || 1)));
  return [w.x1 + dx * t, w.y1 + dy * t];
};
const LONG = (u, S) => (u.k === 'ice' ? 9 : u.k === 'pirate' ? 6 : HIGH(S) ? 18 : 3.6 + (u.id % 4)); // how far back they stand from a wall they are breaking

// ---------- everyone gets a spot of their own, at the distance their weapon reaches ----------
function place(r, u, S, F, tight) {
  const t = u.t,
    me = BODY[u.k],
    gap = u.k === 'sparky' ? 1.2 : 0.5,
    far = EDGE + S.range * TILE - 1 - ((u.id * 0.377) % 1) * Math.min(3, S.range),
    from = Math.atan2(u.y - t.y, u.x - t.x),
    low = tight ? 8.6 : EDGE + me + 1.5,
    T0 = r.u.filter((q) => q !== u && q.hp > 0 && q.X !== undefined && !T[q.k].air === !S.air);
  let best = 1e9,
    ok = false;
  for (let ring = 0, k = far; ring < 7 && k >= low; ring++, k -= 2 * me + gap) {
    const st = (2 * me + gap) / k,
      n = Math.floor((S.air ? 2.2 : u.k === 'ice' ? 2.8 : 1.4) / st);
    for (let i = -n; i <= n; i++) {
      const a = from + (i + (ring % 2) * 0.5) * st,
        x = t.x + Math.cos(a) * k,
        y = t.y + Math.sin(a) * k,
        c = Math.hypot(x - u.x, y - u.y) + ((u.id * 7 + i * 13 + ring * 5) & 7) * 0.2 + ring * 0.8;
      if (c >= best) continue;
      if (!S.air) {
        const q = cell(r.g, x, y);
        if (solid(r.g, q) || (q >= 0 && F && F.d[q] > 0)) continue;
      }
      let free = true;
      for (const q of T0) {
        const m = me + BODY[q.k] + gap * 0.5;
        if (Math.abs(q.X - x) < m && Math.abs(q.Y - y) < m && Math.hypot(q.X - x, q.Y - y) < m) {
          free = false;
          break;
        }
      }
      if (!free || (!S.air && !clear(r.g, u.x, u.y, x, y))) continue;
      best = c;
      u.X = x;
      u.Y = y;
      ok = true;
    }
  }
  if (!ok && !tight && S.range < 2) return place(r, u, S, F, 1); // inside a fence there is only room right up against the building
  return ok;
}
function apart(r) {
  // nobody stands inside anybody (Reynolds' separation). Those who are shooting hold their ground, those on the move give way
  const L = r.u.filter((u) => u.hp > 0);
  for (const u of L) u.qx = u.qy = 0;
  for (let i = 0; i < L.length; i++) {
    const u = L[i],
      bu = BODY[u.k],
      au = T[u.k].air || 0;
    for (let j = i + 1; j < L.length; j++) {
      const q = L[j],
        m = bu + BODY[q.k];
      let dx = u.x - q.x;
      if (dx >= m || dx <= -m) continue;
      let dy = u.y - q.y;
      if (dy >= m || dy <= -m || au !== (T[q.k].air || 0)) continue;
      let d = Math.hypot(dx, dy);
      if (d >= m) continue;
      if (d < 0.05) {
        const a = (u.id * 2.4) % 6.2832;
        dx = Math.cos(a);
        dy = Math.sin(a);
        d = 1;
      }
      if (!u.go && !q.go && d > m * (bu > 4 && BODY[q.k] > 4 ? 0.85 : 0.62)) continue;
      const p = (m - Math.min(d, m)) * (u.jam > 8 || q.jam > 8 ? 0.08 : 0.35), // stuck in a crowd: squeeze through
        wu = (u.go ? 1 : 0.06) / bu,
        wq = (q.go ? 1 : 0.06) / BODY[q.k],
        w = wu + wq;
      dx /= d;
      dy /= d;
      u.qx += (dx * p * wu) / w;
      u.qy += (dy * p * wu) / w;
      q.qx -= (dx * p * wq) / w;
      q.qy -= (dy * p * wq) / w;
    }
  }
  for (const u of L) {
    const l = Math.hypot(u.qx, u.qy);
    if (l < 0.02) continue;
    const k = Math.min(1, 0.55 / l),
      x = u.x + u.qx * k,
      y = u.y + u.qy * k;
    if (!T[u.k].air && solid(r.g, cell(r.g, x, y)) && !solid(r.g, cell(r.g, u.x, u.y))) continue;
    u.x = x;
    u.y = y;
  }
}

// ---------- damage to a base ----------
function wreck(r, t, h, k) {
  if (t.hp <= 0) return;
  h = Math.min(t.hp, h);
  t.hp -= h;
  t.hit = r.time;
  r.did[k] = (r.did[k] || 0) + h;
  if (t.hp > 0) return;
  t.hp = 0;
  stamp(r.g, t, 0);
  r.fell.push(t);
}
function chip(r, i, h) {
  const w = r.w[i];
  if (w.hp <= 0) return;
  w.hp -= h;
  if (w.hp > 0) return;
  w.hp = 0;
  const g = r.g;
  for (let k = 0; k < g.k.length; k++) if (g.k[k] === i + 1) g.k[k] = 0;
  r.ver++;
  r.broke.push({ w: i, x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 });
}
const SPEED = { rocket: 50, ice: 110 }; // metres a second their shots fly; the rest hit at once
function shoot(r, u, S, X, Y, on) {
  // one shot. on = a building or { w: wall number }. The damage lands when the shot does
  const dmg = HIT(u.k, r.gear) * S.gap * (u.k === 'pirate' && on.k && WANT.pirate(on) ? 2 : 1),
    v = SPEED[u.k],
    d = Math.hypot(X - u.x, Y - u.y),
    s = { u: u.id, k: u.k, x: u.x, y: u.y, z: S.air ? 14 : 3, X, Y, Z: on.k ? 4 : 2 };
  r.shots.push(s);
  if (v) {
    s.t = d / v;
    r.fly.push({ at: r.time + s.t, on, dmg, k: u.k, X, Y });
  } else land(r, { on, dmg, k: u.k, X, Y });
}
function land(r, q) {
  if (q.on.k) wreck(r, q.on, q.dmg, q.k);
  else chip(r, q.on.w, q.dmg);
  const s = T[q.k].splash;
  if (!s) return;
  // the blast also hurts what stands close by: half damage (OURS)
  for (const b of r.b)
    if (b !== q.on && b.hp > 0 && !b.trap && !b.down && Math.hypot(b.x - q.X, b.y - q.Y) < EDGE + s * TILE) wreck(r, b, q.dmg * 0.5, q.k);
  r.w.forEach((w, i) => {
    if (w.hp <= 0 || i === q.on.w) return;
    const [x, y] = onWall(w, q.X, q.Y);
    if (Math.hypot(x - q.X, y - q.Y) < s * TILE) chip(r, i, q.dmg * 0.5);
  });
}

// ---------- who they go for ----------
const WANT = { ice: (b) => b.range > 0, pirate: (b) => ['shop', 'pump', 'vault', 'tank'].includes(b.k) };
const stands = (b) => b.hp > 0 && !b.trap && !b.down;
function pick(r, u) {
  for (const q of r.u) if (q !== u && q.sq === u.sq && q.hp > 0 && q.t && stands(q.t)) return q.t; // the squad stays on one target
  const w = WANT[u.k];
  for (const only of w ? [w, null] : [null]) {
    let m = 1e9,
      o = null;
    for (const b of r.b)
      if (stands(b) && (!only || only(b))) {
        const e = Math.hypot(b.x - u.x, b.y - u.y);
        if (e < m) {
          m = e;
          o = b;
        }
      }
    if (o) return o;
  }
  return null;
}
const FUSE = 2 * TILE; // Clash: a wall breaker hits walls 40 times as hard as anything else, two tiles around, and is gone
function rooms(r) {
  // which squares are walled off from which
  if (r.rm && r.rm.ver === r.ver) return r.rm.d;
  const g = r.g,
    N = g.w * g.h,
    d = new Int16Array(N),
    Q = new Int32Array(N);
  let id = 0;
  for (let k0 = 0; k0 < N; k0++) {
    if (d[k0] || g.k[k0] || g.s[k0] === 1) continue;
    d[k0] = ++id;
    let a = 0,
      b = 0;
    Q[b++] = k0;
    while (a < b) {
      const k = Q[a++],
        x = k % g.w;
      for (const o of [x ? k - 1 : -1, x < g.w - 1 ? k + 1 : -1, k - g.w, k + g.w])
        if (o >= 0 && o < N && !d[o] && !g.k[o] && g.s[o] !== 1) {
          d[o] = id;
          Q[b++] = o;
        }
    }
  }
  r.rm = { d, ver: r.ver };
  return d;
}
function blaster(r, u, S) {
  // runs at the wall in front of the nearest building that is still closed off; with no walls left, at any building
  if (!u.t || !stands(u.t) || (u.bv !== r.ver && (u.id + r.n) % 3 === 0)) {
    const R = rooms(r),
      me = R[cell(r.g, u.x, u.y)] || 1;
    let m = 1e9;
    u.t = null;
    for (const b of r.b)
      if (stands(b) && r.w.length) {
        const e = Math.hypot(b.x - u.x, b.y - u.y);
        if (e < m && R[cell(r.g, b.x, b.y)] !== me) {
          m = e;
          u.t = b;
        }
      }
    u.shut = !!u.t;
    u.t ||= pick(r, u);
    u.bv = r.ver;
    u.wx = undefined;
  }
  if (!u.t) return;
  u.go = true;
  const F = field(r, u.t, 'wb', u);
  if (!F) return;
  const w = route(r, u, S, F),
    near = Math.hypot(u.t.x - u.x, u.t.y - u.y) < EDGE + 4;
  let hit = near && !u.shut;
  if (w >= 0) {
    const [x, y] = onWall(r.w[w], u.x, u.y);
    hit ||= Math.hypot(x - u.x, y - u.y) < 3.4;
    if (Math.hypot(u.wx - u.x, u.wy - u.y) < 1) {
      u.wx = x;
      u.wy = y;
    }
  }
  if (!hit) {
    const x = u.x,
      y = u.y;
    walk(r, u, S, u.wx, u.wy);
    u.jam = Math.hypot(u.x - x, u.y - y) < 0.2 ? (u.jam || 0) + 1 : 0;
    if (u.jam < 8) return;
  }
  u.hp = 0;
  u.bang = 1;
  const D = HIT('wb', r.gear);
  r.w.forEach((q, i) => {
    const [x, y] = onWall(q, u.x, u.y);
    if (q.hp > 0 && Math.hypot(x - u.x, y - u.y) < FUSE) chip(r, i, D * 40);
  });
  if (near) wreck(r, u.t, D, 'wb');
  r.boom.push({ x: u.x, y: u.y });
}
function medic(r, u, S) {
  // stays behind whoever needs help most, close by, and patches up everyone around them
  if (!u.p || u.p.hp <= 0 || (u.id + r.n) % 7 === 0) {
    let m = 1e9,
      o = null;
    for (const q of r.u) {
      if (q.hp <= 0 || q.k === 'medic' || q.k === 'wb' || T[q.k].air) continue;
      const e =
        Math.hypot(q.x - u.x, q.y - u.y) -
        (1 - q.hp / q.max) * 45 -
        (q.k === 'ice' ? 12 : 0) -
        (q === u.p ? 8 : 0) +
        r.u.reduce((n, o) => n + (o !== u && o.p === q && o.hp > 0 ? 16 : 0), 0);
      if (e < m) {
        m = e;
        o = q;
      }
    }
    u.p = o;
  }
  const p = u.p;
  u.cool -= STEP;
  if (!p) {
    u.go = false;
    u.v = 0;
    return;
  }
  const d = Math.hypot(p.x - u.x, p.y - u.y),
    reach = S.range * TILE;
  if (d > reach * (u.go ? 0.7 : 0.95) || !clear(r.g, u.x, u.y, p.x, p.y)) {
    u.go = true;
    let X, Y;
    const b = p.t,
      a = (b ? Math.atan2(p.y - b.y, p.x - b.x) : 0) + ((u.id % 3) - 1) * 0.7;
    X = p.x + (b ? Math.cos(a) * reach * 0.55 : 0);
    Y = p.y + (b ? Math.sin(a) * reach * 0.55 : 0);
    if (!clear(r.g, u.x, u.y, X, Y)) {
      X = p.x;
      Y = p.y;
      if (b && !clear(r.g, u.x, u.y, X, Y)) {
        const F = field(r, b, HIGH(T[p.k]) ? 'goon' : p.k, u);
        if (F && route(r, u, S, F) < 0) {
          X = u.wx;
          Y = u.wy;
        } else {
          u.go = false;
          u.v = 0;
          return;
        }
      }
    }
    walk(r, u, S, X, Y, 1);
    if (d > reach) return;
  } else {
    u.go = false;
    u.v = 0;
    face(u, p.x, p.y, 0.5);
  }
  if (u.cool > 0) return;
  let did = 0;
  for (const q of r.u)
    if (q.hp > 0 && q.hp < q.max && q !== u && !T[q.k].air && Math.hypot(q.x - p.x, q.y - p.y) < S.heal_r * TILE) {
      const h = Math.min(q.max - q.hp, HIT('medic', r.gear) * S.gap);
      q.hp += h;
      did += h;
      r.shots.push({ heal: 1, u: u.id, k: 'medic', x: u.x, y: u.y, z: 4, X: q.x, Y: q.y, Z: 3 });
    }
  r.healed += did;
  u.cool = did ? S.gap : 0.2;
}
function fighter(r, u, S) {
  if (!u.t || !stands(u.t)) {
    u.t = pick(r, u);
    u.X = undefined;
    u.set = 0;
    u.w = undefined;
    u.jam = 0;
    u.wx = undefined;
  }
  const t = u.t;
  if (!t) {
    u.go = false;
    u.v = 0;
    return;
  }
  u.cool -= STEP;
  // breaking a wall
  if (u.w !== undefined) {
    const w = r.w[u.w];
    if (w.hp <= 0 || (u.wv !== r.ver && (u.id + r.n) % 5 === 0)) {
      u.w = undefined;
      u.wx = undefined;
    } else {
      const [x, y] = onWall(w, u.x, u.y);
      u.go = false;
      u.v = 0;
      if (face(u, x, y) && u.cool <= 0) {
        u.cool = S.gap;
        shoot(r, u, S, x, y, { w: u.w });
      }
      return;
    }
  }
  if (u.X === undefined) {
    let F = null,
      there = S.air;
    if (!S.air) {
      F = field(r, t, u.k, u);
      if (!F) {
        u.go = false;
        return;
      }
      const c = cell(r.g, u.x, u.y);
      there = c >= 0 && F.d[c] === 0;
    }
    if (there) {
      if (!place(r, u, S, F)) {
        // no room left: open the way wider, or shoot from right here
        let m = 13,
          o = -1;
        if (!HIGH(S))
          r.w.forEach((w, i) => {
            if (w.hp <= 0) return;
            const [x, y] = onWall(w, u.x, u.y),
              e = Math.hypot(x - u.x, y - u.y);
            if (e < m) {
              m = e;
              o = i;
            }
          });
        if (o >= 0) {
          u.w = o;
          u.wv = r.ver;
          return;
        }
        u.X = u.x;
        u.Y = u.y;
      }
      u.jam = 0;
      u.dl = 1e9;
    } else {
      if (u.wx === undefined || (u.id + r.n) % 3 === 0 || Math.hypot(u.wx - u.x, u.wy - u.y) < 2) {
        const w = route(r, u, S, F);
        if (w >= 0) {
          const [x, y] = onWall(r.w[w], u.x, u.y),
            e = Math.hypot(x - u.x, y - u.y);
          if (e < LONG(u, S) || (u.jam > 6 && e < (u.k === 'ice' ? 24 : 15))) {
            u.w = w;
            u.wv = r.ver;
            u.jam = 0;
            return;
          }
          if (Math.hypot(u.wx - u.x, u.wy - u.y) < 2) {
            u.wx = x;
            u.wy = y;
          }
        }
      }
      u.jam = u.go && u.net < S.speed * 0.15 ? u.jam + 1 : Math.max(0, u.jam - 1);
      u.go = true;
      walk(r, u, S, u.wx, u.wy);
      return;
    }
  }
  // walking to their own spot, then standing and shooting
  const d = Math.hypot(u.X - u.x, u.Y - u.y);
  if (u.set && d > 2 && Math.hypot(u.x - t.x, u.y - t.y) < EDGE + S.range * TILE) {
    u.X = u.x; // nudged aside but still in range: this is the new spot
    u.Y = u.y;
  } else if (!u.set || d > 3.5) {
    if (u.set) {
      u.set = 0;
      u.jam = 0;
      u.dl = 1e9;
    }
    if (d < 0.7 || (u.jam > 5 && d < 6)) {
      u.set = 1;
      u.X = u.x;
      u.Y = u.y;
      u.go = false;
      u.v = 0;
      u.cool = Math.max(u.cool, ((u.id * 0.377) % 1) * 0.5); // nobody fires in step
    } else if (u.jam > 14) {
      u.X = undefined;
      u.wx = undefined;
      u.jam = 0;
      return;
    } else {
      u.go = true;
      walk(r, u, S, u.X, u.Y, 1);
      if (d < u.dl - 0.1) {
        u.dl = d;
        u.jam = 0;
      } else u.jam++; // not getting any closer
      return;
    }
  }
  u.go = false;
  if (face(u, t.x, t.y, u.k === 'ice' ? 0.25 : 0.5) && u.cool <= 0) {
    u.cool = S.gap;
    const a = Math.atan2(u.y - t.y, u.x - t.x) + (((u.id * 0.61 + r.n * 0.13) % 1) - 0.5) * 0.8;
    shoot(r, u, S, t.x + Math.cos(a) * 6.5, t.y + Math.sin(a) * 6.5, t);
  }
}
export function step(r) {
  if (r.over) return;
  r.time += STEP;
  r.n++;
  r.nf = 0;
  r.shots.length = r.fell.length = r.broke.length = r.boom.length = 0;
  for (const u of r.u) {
    u.net = Math.hypot(u.x - u.px, u.y - u.py);
    u.px = u.x;
    u.py = u.y;
    u.pa = u.a;
    if (u.hp <= 0) continue;
    const S = T[u.k];
    if (u.k === 'wb') blaster(r, u, S);
    else if (u.k === 'medic') medic(r, u, S);
    else fighter(r, u, S);
  }
  if (r.fly.length)
    r.fly = r.fly.filter((q) => {
      if (q.at > r.time) return true;
      land(r, q);
      return false;
    });
  fire(r);
  apart(r);
  let all = 0,
    gone = 0;
  for (const b of r.b)
    if (!b.trap) {
      all++;
      if (b.hp <= 0) gone++;
    }
  r.pct = Math.floor((100 * gone) / all);
  r.stars = (r.pct >= 50 ? 1 : 0) + (r.b[0].hp <= 0 ? 1 : 0) + (r.pct === 100 ? 1 : 0);
  if (
    r.pct === 100 ||
    r.time >= TIME ||
    (!r.u.some((u) => u.hp > 0 && u.k !== 'medic') && !r.fly.length && !Object.keys(r.left).some((k) => r.left[k] && k !== 'medic'))
  )
    r.over = true;
}

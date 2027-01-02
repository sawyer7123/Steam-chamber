// The fight itself: squads of two sides, their nerve, their orders, the walls and the buildings. Plain numbers, 0.1 s steps, no clock and no luck,
// so the same orders at the same moments always give the same fight. rules.js passes all of this on.
import { atan2, cos, hypot, sin } from './exact.js'; // the same on every phone, so a buddy's fight plays out the same on yours
import { T } from './clash.js';
import { CREW, HIT, HP, WHP, reach, row } from './rules.js';
import { arm, fire, wheels } from './guns.js';
export const RULES = 4; // one higher whenever the same orders could end differently from now on, also when buildings move: a buddy's fight from before that can't be shown any more (buddy.js). 2 = bases keep clear of the real width of the streets
export const TILE = 8, // one Clash tile in metres on our streets
  TIME = 180,
  STEP = 0.1;
const EDGE = 10, // a building's edge is this far from its middle; ranges are measured from the edge
  CELL = 3;
export const BODY = { goon: 4.6, sparky: 4.2, wb: 3.2, rocket: 3.4, medic: 3, pirate: 4.4, ice: 5, drone: 3.4, boss: 3.6 }; // room each squad takes up, in metres
let GROUND = null;
// How many people are in one squad. Total War's way: the squad's health is the total of everyone in it, so they go down one at a time as it drops, and
// what is left of them does what is left of the damage. A tank is one big unit. OURS: the numbers
export const MEN = { goon: 10, sparky: 6, ice: 1, wb: 4, pirate: 3, drone: 4, rocket: 4, medic: 4, boss: 5 };
export const ground = (f) => {
  GROUND = f;
}; // the ordinary houses of a street: { x, y, w, h, c, s } = squares of c metres, s = 1 where a house stands

// ---------- OURS: squads shooting at squads, nerve and the three powers. Clash has none of the first two; its Lightning, Healing and Rage spells are the third ----------
export const OURS = {
  cover: 0.42, // the share of its damage a squad does to another squad. People duck, buildings do not
  dug: 0.45, // guards who stay put have something to stand behind. From the front less than half gets through. From the side, from behind and against rockets it is no use
  most: 0.6, // one blast never gets more than this share of a squad: they do not all stand in one spot
  stout: 1.5, // guards hold out longer than raiders, without hitting any harder
  slippers: 0.75, // one of their Bosses caught at home is this much of himself: he did not plan on fighting today. You are always all there
  side: 1.3, // hit from the side
  back: 1.6, // hit from behind
  nerve: 0.94, // losing all of its health costs a squad this many times all of its nerve
  lost: 3, // seeing another squad of theirs break or go down close by
  bossdown: 18, // everyone, wherever they are
  aura: 4.5, // tiles around a Boss where people keep their nerve
  calm: 5, // nerve that comes back each second when nobody is hitting them
  steady: 45, // a squad that ran turns round again at this much nerve. The second time it runs it does not come back
  wake: 11, // tiles at which a guard squad grabs its guns
  leash: 14, // tiles they will go from their post
  hop: 0.9, // seconds to get over their own wall
};
// how hard a hit is on the nerves. A tank hardly notices. Drones have none, and a Boss does not run
export const NERVE = { goon: 1, sparky: 1.15, wb: 0.85, pirate: 1.05, rocket: 1.1, medic: 1, ice: 0.45, drone: 0, boss: 0 };
const AA = { goon: 1, sparky: 1, boss: 1, drone: 1 }; // who can shoot at something that flies
const SOFT = { sparky: 1, rocket: 1, medic: 1, wb: 1 }; // who quads run down
// the four Bosses: health, damage and reach against the plain one, and how far people feel him. You, Dozer with his big stick, Nikki with her rifle, Duke who has people for that
export const BOSSES = [
  { hp: 1, hit: 1, range: 3.5, aura: 1 },
  { hp: 1.35, hit: 1.3, range: 1.4, aura: 0.9 },
  { hp: 0.8, hit: 1.1, range: 6, aura: 0.9 },
  { hp: 1, hit: 0.8, range: 3.5, aura: 1.5 },
  { hp: 1, hit: 1, range: 3.5, aura: 1 }, // a buddy on their own street is as good as you are
];
const TYPE = { ice: 'shell', rocket: 'blast' }; // everyone else shoots bullets
export const here = (u) => u.hp > 0 && u.st !== 'gone'; // still on the field, running or not
export const heads = (u) => (u.hp <= 0 ? 0 : Math.max(1, Math.ceil((MEN[u.k] * u.hp) / u.max - 1e-6)));
const say = (r, k, u, x) => r.ev.push({ k, ...(u ? { u: u.id, x: u.x, y: u.y, o: u.o } : {}), ...x });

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
    const c = cos(((b.a || 0) * Math.PI) / 180),
      s = sin(((b.a || 0) * Math.PI) / 180),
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
  if (!r.way) for (const b of r.b) if (!b.trap) stamp(o, b, 2);
  r.w.forEach((w, n) => {
    const L = hypot(w.x2 - w.x1, w.y2 - w.y1),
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
      if (hypot(g.x + (i + 0.5) * g.c - b.x, g.y + (j + 0.5) * g.c - b.y) < R && (v ? !g.s[k] : g.s[k] === 2)) g.s[k] = v;
    }
}
const cell = (g, x, y) => {
  const i = Math.floor((x - g.x) / g.c),
    j = Math.floor((y - g.y) / g.c);
  return i < 0 || j < 0 || i >= g.w || j >= g.h ? -1 : j * g.w + i;
};
function open(g, x, y) {
  // the nearest place to stand
  if (!g.s[cell(g, x, y)]) return [x, y];
  for (let d = 3; d < 60; d += 3)
    for (let i = 0; i < 16; i++) {
      const X = x + cos(i * 0.3927) * d,
        Y = y + sin(i * 0.3927) * d,
        k = cell(g, X, Y);
      if (k >= 0 && !g.s[k] && !g.k[k]) return [X, Y];
    }
  return [x, y];
}
export const shutAt = (r, x, y) => solid(r.g, cell(r.g, x, y)); // a wall or a house there, for drawing
const solid = (g, k, hop) => k >= 0 && (g.s[k] || (!hop && g.k[k])); // hop: somebody who climbs over walls
function clear(g, x, y, X, Y, hop) {
  // can you walk there in a straight line?
  const n = Math.ceil(hypot(X - x, Y - y) / 1.5);
  let free = !solid(g, cell(g, x, y), hop);
  for (let i = 1; i <= n; i++) {
    const s = solid(g, cell(g, x + ((X - x) * i) / n, y + ((Y - y) * i) / n), hop);
    if (s && free) return false;
    if (!s) free = true;
  }
  return true;
}
function sight(g, x, y, X, Y) {
  // is there a wall in the way of a low shot?
  const d = hypot(X - x, Y - y),
    n = Math.ceil(d / 1.5),
    m = Math.floor(n * Math.max(0, 1 - 5 / Math.max(5, d)));
  for (let i = 0; i <= m; i++) {
    const k = cell(g, x + ((X - x) * i) / n, y + ((Y - y) * i) / n);
    if (k >= 0 && g.k[k]) return false;
  }
  return true;
}
function sees(r, u, q, S) {
  // can u shoot at squad q from here? Houses stop everything, walls and buildings only low shots. Nothing stands between you and a drone
  if (S.air || T[q.k].air) return true;
  const g = r.g,
    d = hypot(q.x - u.x, q.y - u.y),
    n = Math.ceil(d / 2),
    a = Math.ceil(n * Math.min(0.5, 4 / Math.max(4, d))),
    high = HIGH(S);
  for (let i = a; i <= n - a; i++) {
    const k = cell(g, u.x + ((q.x - u.x) * i) / n, u.y + ((q.y - u.y) * i) / n);
    if (k >= 0 && (g.s[k] === 1 || (!high && (g.s[k] || g.k[k])))) return false;
  }
  return true;
}
const HIGH = (S) => S.range >= 3 || S.air; // OURS: rifles and rockets shoot over a wall. Everyone else has to get past it (as Clash's ground troops do)

// ---------- how far every square is from where somebody wants to be, round the houses, and through a wall when that is quicker ----------
const BK = Array.from({ length: 1024 }, () => []);
function flood(r, X, Y, R, low, cost, need) {
  // R = how close is close enough, low = with nothing in the way of a low shot, cost = what each wall piece costs, need = the squares it has to reach
  const g = r.g,
    N = g.w * g.h,
    d = new Int32Array(N).fill(1e9),
    n = Math.ceil(R / g.c),
    ci = Math.max(0, Math.min(g.w - 1, Math.floor((X - g.x) / g.c))),
    cj = Math.max(0, Math.min(g.h - 1, Math.floor((Y - g.y) / g.c)));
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
      if (g.s[k] || g.k[k] || hypot(x - X, y - Y) > R) continue;
      if (!low || sight(g, x, y, X, Y)) put(k, 0);
    }
  if (!left) put(cj * g.w + ci, 0);
  // stop a little past the last one who needs it: the far side of town does not matter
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
        if (W[o]) c += cost[W[o] - 1];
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
  return { d, x: X, y: Y, ver: r.ver, at: r.time };
}
function keep(r, key, X, Y, R, low, cost, u) {
  // shared by everyone who wants the same thing. At most three new ones a step, and one refresh, so nothing stutters
  const F = r.f.get(key),
    c = F ? cell(r.g, u.x, u.y) : -1,
    lost = c >= 0 && F.d[c] >= 1e9;
  if (F && !lost && ((F.ver === r.ver && hypot(F.x - X, F.y - Y) < 6) || r.nf >= 1 || r.time - F.at < 0.8)) return F;
  if ((!F || lost) && r.nf >= 3) return null;
  r.nf++;
  const need = [];
  for (const q of r.u)
    if (here(q) && !T[q.k].air && (q === u || (u.t && q.t === u.t && q.side === u.side))) {
      const k = cell(r.g, q.x, q.y);
      if (k >= 0) need.push(k);
    }
  const G = flood(r, X, Y, R, low, cost(), need);
  r.f.delete(key);
  r.f.set(key, G);
  if (r.f.size > 70) r.f.delete(r.f.keys().next().value); // the oldest one goes
  return G;
}
const thru = (r, u, S) => () => {
  // a wall costs the walk you could do while the squads break it: its health against a quarter of everybody's damage (OURS: the quarter)
  let hit = 20;
  for (const q of r.u) if (here(q) && q.side === u.side && q.k !== 'medic' && q.k !== 'drone') hit += q.pw * 0.25;
  const pace = (S.speed * TILE * 0.8 * 5) / r.g.c;
  return r.w.map((w) => Math.min(700, 8 + Math.round((w.hp / hit) * pace)));
};
const over = (r) => () => r.w.map(() => 26); // for those who climb over: a short detour is better than a climb
const about = (r) => () => r.w.map(() => 900); // for medics, who break nothing: all the way round, through a gap somebody else made
const soft = (r) => () => r.w.map(() => 40); // for a keg: straight at the wall
const field = (r, t, k, u) => {
  // the way to a place to shoot at building t from
  const S = T[k];
  return k === 'wb'
    ? keep(r, t.n * 100 + 99, t.x, t.y, EDGE + 3, 1, soft(r), u)
    : keep(r, t.n * 100 + Math.round(S.range * 4), t.x, t.y, EDGE + S.range * TILE - 1.5, !HIGH(S), thru(r, u, S), u);
};
const way = (r, u, S, key, x, y) => keep(r, key + (u.hops ? 'h' : ''), x, y, 4, 0, u.hops ? over(r) : u.k === 'medic' ? about(r) : thru(r, u, S), u); // the way to a place itself

export function raid(list, crew, gear = 0, walls = null, x = {}) {
  // crew = squads waiting to go in. x: w = how strong a squad is (camp places it stands for), by and o = whose squads and whose base, guards = [{ k, n: building they stand by, w, o: whose, if not the owner's }],
  // gd = the guards' gear, late = seconds they sleep, mad, pow = [{ strike, patch, rally }, the same for the base]
  const W = walls || oldFences(list),
    r = {
      gear,
      gd: x.gd ?? gear,
      w1: x.w || 3.3,
      by: x.by || 0,
      o: x.o || 0,
      late: x.late || 0,
      mad: x.mad ? 1 : 0,
      pow: (x.pow || [{}, {}]).map((p) => ({ strike: 0, patch: 0, rally: 0, ...p })),
      casts: 0, // powers you used
      cast: [],
      // the weather, times the normal value: people and quads, trucks and tanks, how far long guns reach at people, what drones and mortars hit
      pace: x.air ? x.air[0] : 1,
      heavy: x.air ? x.air[1] : 1,
      far: x.air ? x.air[2] : 1,
      gust: x.air ? x.air[3] : 1,
      me: x.me, // whose squads are steered by a person: 0, or undefined when nobody is watching
      ev: [],
      did: {},
      zone: zone(list),
      broke: [],
      boom: [],
      time: 0,
      n: 0,
      over: false,
      way: x.way ? paved(x.way) : null, // the road, when it is trucks you are after
      stars: 0,
      pct: 0,
      healed: 0,
      u: [],
      boss: [null, null],
      shots: [],
      fell: [],
      left: { ...crew },
      w: W.map((w) => ({ ...w, hp: WHP[w.l - 1], max: WHP[w.l - 1] })),
      f: new Map(), // paths
      fly: [], // rockets and shells on their way
      nf: 0,
      ver: 0,
      b: list.map((q, n) => {
        const L = q.tough ? [0, 0, q.tough, 0] : row(q.k, q.l) || [0, 0, 1, 0]; // tough: a truck's own health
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
          dark: 0,
          ...arm(q),
        };
      }),
    };
  if (r.way) return escort(r, x);
  terrain(r, GROUND ? GROUND(list) : null);
  const mid = list.reduce((p, b) => [p[0] + b.x / list.length, p[1] + b.y / list.length], [0, 0]);
  r.mid = mid;
  for (const q of x.guards || []) {
    // they stand beside their camp, on the side that faces out, where there is room
    const b = r.b[q.n] || r.b[0],
      from = atan2(b.y - mid[1], b.x - mid[0]);
    let X = b.x,
      Y = b.y;
    for (let i = 0, ok = 0; i < 24 && !ok; i++) {
      const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.52,
        d = 15 + 4 * Math.floor(i / 12);
      X = b.x + cos(a) * d;
      Y = b.y + sin(a) * d;
      ok = !solid(r.g, cell(r.g, X, Y)) && !r.u.some((u) => hypot(u.x - X, u.y - Y) < 11);
    }
    enlist(r, q.k, 1, q.o ?? r.o, X, Y, q.w, r.gd, from);
  }
  return r;
}
function enlist(r, k, side, o, x, y, w, g, a) {
  const B = k === 'boss' ? BOSSES[o] || BOSSES[0] : null,
    m = w / T[k].room,
    hp = HP(k, g) * m * (B ? B.hp * (side && o ? OURS.slippers : 1) : side ? OURS.stout : 1),
    u = {
      id: r.u.length,
      k,
      side,
      o,
      g,
      w,
      x,
      y,
      px: x,
      py: y,
      bx: x, // where they started: their post, or the way home
      by: y,
      a,
      pa: a,
      h: a,
      v: 0,
      hp,
      max: hp,
      pw: HIT(k, g) * m * (B ? B.hit * (side && o ? OURS.slippers : 1) : 1), // damage a second with everybody on their feet
      S: B ? { ...T.boss, range: B.range } : T[k],
      mor: 100,
      st: side ? 'post' : 'go',
      ord: null,
      t: null,
      foe: -1,
      fire: 0,
      mend: 0,
      hop: 0,
      hops: side, // climbs over its own walls
      ouch: -9,
      ran: 0, // how many times they broke
      kills: 0,
      go: false,
      cool: 0,
    };
  if (k === 'wb') u.kegs = MEN.wb;
  r.u.push(u);
  if (B) r.boss[side] = u;
  return u;
}
export function zone(list, m = 13) {
  // the red area: nobody can be dropped inside it. A line pulled tight around the whole base, a bit out from the walls
  const P = list
      .flatMap((b) => Array.from({ length: 10 }, (_, i) => [b.x + cos(i * 0.6283) * (13 + m), b.y + sin(i * 0.6283) * (13 + m)]))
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
export function drop(r, k, x, y, o = r.by) {
  // one squad goes in. o = whose, when somebody fights beside you
  if (r.over || (o === r.by && !r.left[k])) return 'None left. Pick someone else.';
  if (r.way) {
    if (r.b.some((b) => stands(b) && hypot(b.x - x, b.y - y) < WAY.near)) return 'That is right under their wheels. Tap a bit farther away.';
    if (!r.way.P.some((p) => hypot(p[0] - x, p[1] - y) < WAY.far)) return 'Too far away. Tap closer to the road.';
  } else {
    if (r.zone ? inZone(r.zone, x, y) : r.b.some((b) => b.hp > 0 && hypot(b.x - x, b.y - y) < 21))
      return 'Not inside the red area. Start from outside their base.';
    if (!r.b.some((b) => hypot(b.x - x, b.y - y) < 150)) return 'Too far away. Tap closer to their street.';
  }
  let X = x,
    Y = y;
  for (let i = 0; i < 20 && !T[k].air; i++) {
    // not on top of a house, and not on top of somebody
    const a = i * 2.4,
      d = i ? 4 + i * 1.3 : 0;
    X = x + cos(a) * d;
    Y = y + sin(a) * d;
    if (!solid(r.g, cell(r.g, X, Y)) && !r.u.some((u) => here(u) && !T[u.k].air && hypot(u.x - X, u.y - Y) < (BODY[u.k] + BODY[k]) * 0.8)) break;
  }
  const u = enlist(r, k, 0, o, X, Y, r.w1, r.gear, atan2(r.mid[1] - Y, r.mid[0] - X));
  if (o === r.by) r.left[k]--;
  say(r, 'drop', u);
  if (k === 'boss') say(r, 'boss', u);
  return '';
}

// ---------- hits, nerve, running away ----------
const pals = (r, u, R) => r.u.filter((q) => q !== u && q.side === u.side && here(q) && hypot(q.x - u.x, q.y - u.y) < R);
export function hurt(r, u, dmg, type, by) {
  // every hit on a squad comes through here. Armour only helps against bullets. by = the gun (has n) or the squad that did it
  if (!here(u)) return 0;
  if (type === 'blast') dmg = Math.min(dmg, u.max * OURS.most);
  const h = Math.min(u.hp, dmg * (1 - (type === 'bullet' ? u.S.armour || 0 : 0)));
  u.hp -= h;
  if (by) by.did = (by.did || 0) + h;
  u.ouch = r.time;
  if (by && by.side !== undefined) {
    u.from = by.id;
    u.fromt = r.time;
  }
  if (u.hp > 1e-6) {
    shake(r, u, (h / u.max) * 100 * OURS.nerve);
    return h;
  }
  u.hp = 0;
  u.st = 'down';
  u.ord = null;
  if (by) by.kills = (by.kills || 0) + 1;
  if (by && by.side !== undefined) by.mor = Math.min(100, by.mor + 12);
  say(r, u.k === 'boss' ? 'bossdown' : 'down', u);
  if (u.k === 'boss') for (const q of r.u) q.side === u.side && here(q) && shake(r, q, OURS.bossdown);
  else for (const q of pals(r, u, 48)) shake(r, q, OURS.lost);
  return h;
}
function shake(r, u, n) {
  if (!here(u) || u.st === 'run' || u.fire > r.time) return; // fired up: nothing gets to them
  u.mor = Math.max(0, u.mor - n * NERVE[u.k] * (u.calm ? 0.5 : 1) * (u.side && r.mad ? 0.7 : 1));
  if (u.mor > 0) return;
  u.ran++;
  u.st = 'run';
  u.ord = null;
  u.foe = -1;
  u.t = null;
  u.since = r.time;
  u.wx = u.X = u.w0 = undefined;
  say(r, 'break', u);
  for (const q of pals(r, u, 44)) shake(r, q, OURS.lost);
}
function heal(r, u, h) {
  const was = heads(u);
  h = Math.min(u.max - u.hp, h);
  if (h <= 0) return 0;
  u.hp += h;
  const n = heads(u) - was;
  if (n > 0) say(r, 'up', u, { n });
  return h;
}
function spirit(r) {
  // once a step: who is near their Boss, whose nerve comes back
  for (const u of r.u) {
    if (!here(u)) continue;
    const b = r.boss[u.side];
    u.calm = !!b && b !== u && here(b) && b.o === u.o && hypot(b.x - u.x, b.y - u.y) < OURS.aura * TILE * BOSSES[b.o].aura;
    if (u.st !== 'run' && r.time - u.ouch > 2.5) u.mor = Math.min(100, u.mor + OURS.calm * (u.calm ? 1.8 : 1) * STEP);
  }
}
function flee(r, u, S) {
  // away from whoever is shooting, back the way they came. Left alone for a few seconds they turn round
  let near = 1e9;
  for (const q of r.u) if (q.side !== u.side && here(q) && q.st !== 'run') near = Math.min(near, hypot(q.x - u.x, q.y - u.y));
  const safe = r.time - u.ouch > 1.2 && near > 34,
    home = hypot(u.bx - u.x, u.by - u.y);
  u.mor = Math.min(100, u.mor + (safe ? 13 : 4) * (u.calm ? 1.8 : 1) * STEP);
  if (u.ran > 1) {
    if (r.time - u.since > 4.5 || home < 8) {
      u.st = 'gone';
      say(r, 'gone', u);
      return;
    }
  } else if (u.mor >= OURS.steady) {
    u.st = u.side ? 'post' : 'go';
    u.jam = 0;
    say(r, 'steady', u);
    return;
  }
  if (home < 6) {
    u.go = false;
    u.v = 0;
    return;
  }
  march(r, u, S, `b${u.id}`, u.bx, u.by, 1.3, 1);
}

// ---------- moving: everyone gathers speed, turns, and slows down before they stop ----------
const TURN = { ice: 0.3, pirate: 0.6, drone: 0.7 },
  wrap = (a) => atan2(sin(a), cos(a)),
  face = (u, x, y, k = 0.7) => {
    const e = wrap(atan2(y - u.y, x - u.x) - u.a);
    u.a = wrap(u.a + Math.max(-k, Math.min(k, e)));
    u.h = u.a;
    return Math.abs(e) <= k + 0.1;
  },
  halt = (u) => {
    u.go = false;
    u.v = 0;
  };
function walk(r, u, S, X, Y, end, fast = 1) {
  const dx = X - u.x,
    dy = Y - u.y,
    d = hypot(dx, dy);
  if (d < 0.05) {
    u.v = 0;
    return;
  }
  const hop = u.hop > r.time;
  let top = S.speed * TILE * STEP * 0.8 * fast * (u.k === 'ice' ? r.heavy : r.pace) * (u.fire > r.time ? 1.2 : 1) * (hop ? 0.55 : 1);
  if (u.k === 'ice' && !end) {
    // trucks and tanks keep their distance from the one in front
    const c = cos(u.h),
      s = sin(u.h);
    for (const q of r.u) {
      if (q === u || q.k !== 'ice' || q.side !== u.side || !here(q)) continue;
      const f = (q.x - u.x) * c + (q.y - u.y) * s;
      if (f > 0 && f < 14 && Math.abs((q.y - u.y) * c - (q.x - u.x) * s) < 5) {
        top *= 0.45;
        break;
      }
    }
  }
  const want = atan2(dy, dx),
    e = wrap(want - u.h),
    k = d < 5 ? 1.6 : TURN[u.k] || 0.9;
  u.h = wrap(u.h + Math.max(-k, Math.min(k, e)));
  const bend = Math.max(0.2, cos(wrap(want - u.h)));
  u.v = Math.min(u.v + top * (u.k === 'ice' ? 0.2 : 0.35), top * bend, end ? Math.max(top * 0.22, d * 0.42) : top, d);
  let x = u.x + cos(u.h) * u.v,
    y = u.y + sin(u.h) * u.v;
  const c = S.air ? -1 : cell(r.g, x, y);
  if (solid(r.g, c, hop) && !solid(r.g, cell(r.g, u.x, u.y), hop) && !(u.thru > r.time && r.g.s[c] === 1 && (hop || !r.g.k[c]))) {
    // brush along whatever is in the way
    const sx = u.x + Math.sign(dx) * Math.min(u.v, Math.abs(dx)),
      sy = u.y + Math.sign(dy) * Math.min(u.v, Math.abs(dy));
    if (Math.abs(dx) > 0.3 && !solid(r.g, cell(r.g, sx, u.y), hop)) [x, y] = [sx, u.y];
    else if (Math.abs(dy) > 0.3 && !solid(r.g, cell(r.g, u.x, sy), hop)) [x, y] = [u.x, sy];
    else {
      u.v = 0;
      return;
    }
    u.h = atan2(y - u.y, x - u.x);
  }
  u.x = x;
  u.y = y;
  u.a = u.h;
}
function route(r, u, S, F, climb) {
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
  let at = k,
    up = u.hop > r.time;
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
        if (i && j && (solid(g, y * g.w + I, up) || solid(g, J * g.w + x, up))) continue;
        const e = d[J * g.w + I];
        if (e < m) {
          m = e;
          b = J * g.w + I;
        }
      }
    if (b === k) break;
    k = b;
    if (n < 2 && g.s[k] === 1) u.thru = r.time + 1; // boxed in by houses: cut through the yard rather than stand there
    if (g.k[k] && !up) {
      if (climb) {
        if (n > 1) break; // walk up to it first
        u.hop = r.time + OURS.hop;
        up = true;
      } else {
        wall = g.k[k] - 1;
        break;
      }
    }
    const px = g.x + ((k % g.w) + 0.5) * g.c,
      py = g.y + (((k / g.w) | 0) + 0.5) * g.c;
    if (n && !clear(g, u.x, u.y, px, py, up)) break;
    X = px;
    Y = py;
    at = k;
  }
  const L = hypot(X - u.x, Y - u.y);
  if (L > 9) {
    const o = (((u.id * 0.377) % 1) - 0.5) * Math.min(9, L * 0.5),
      x = X - ((Y - u.y) / L) * o,
      y = Y + ((X - u.x) / L) * o,
      c = cell(g, x, y);
    if (c >= 0 && !solid(g, c) && d[c] < d[at] + 14 && clear(g, u.x, u.y, x, y, up)) {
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
function march(r, u, S, key, x, y, fast = 1, climb = u.hops) {
  // to a place, the straight way if there is one. Returns false when there is no way yet, and a wall number when one has to come down first
  u.go = true;
  if (S.air || clear(r.g, u.x, u.y, x, y, u.hop > r.time)) {
    walk(r, u, S, x, y, 1, fast);
    u.wx = undefined;
    return true;
  }
  const was = u.hops;
  u.hops = climb; // runners climb over anything
  const F = way(r, u, S, key, x, y);
  u.hops = was;
  if (!F) {
    halt(u);
    return false;
  }
  if (u.wx === undefined || (u.id + r.n) % 3 === 0 || hypot(u.wx - u.x, u.wy - u.y) < 2) {
    const w = route(r, u, S, F, climb);
    if (w >= 0) {
      const [X, Y] = onWall(r.w[w], u.x, u.y),
        e = hypot(X - u.x, Y - u.y);
      if (e < LONG(u, S) + 2 || (u.jam > 6 && e < 15)) {
        u.w0 = w;
        u.wv = r.ver;
        u.jam = 0;
        return true;
      }
      if (hypot(u.wx - u.x, u.wy - u.y) < 2) {
        u.wx = X;
        u.wy = Y;
      }
    }
  }
  u.jam = u.net < S.speed * 0.15 ? (u.jam || 0) + 1 : Math.max(0, (u.jam || 0) - 1);
  walk(r, u, S, u.wx, u.wy, 0, fast);
  return true;
}

// ---------- everyone gets a spot of their own, at the distance their weapon reaches ----------
function place(r, u, S, F, tight) {
  const t = u.t,
    me = BODY[u.k],
    gap = u.k === 'sparky' ? 1.2 : 0.5,
    far = EDGE + S.range * TILE - 1 - ((u.id * 0.377) % 1) * Math.min(3, S.range),
    from = atan2(u.y - t.y, u.x - t.x),
    low = tight ? 8.6 : EDGE + me + 1.5,
    T0 = r.u.filter((q) => q !== u && here(q) && q.X !== undefined && !T[q.k].air === !S.air);
  let best = 1e9,
    ok = false;
  for (let ring = 0, k = far; ring < 7 && k >= low; ring++, k -= 2 * me + gap) {
    const st = (2 * me + gap) / k,
      n = Math.floor((S.air ? 2.2 : u.k === 'ice' ? 2.8 : 1.4) / st);
    for (let i = -n; i <= n; i++) {
      const a = from + (i + (ring % 2) * 0.5) * st,
        x = t.x + cos(a) * k,
        y = t.y + sin(a) * k,
        c = hypot(x - u.x, y - u.y) + ((u.id * 7 + i * 13 + ring * 5) & 7) * 0.2 + ring * 0.8;
      if (c >= best) continue;
      if (!S.air) {
        const q = cell(r.g, x, y);
        if (solid(r.g, q) || (q >= 0 && F && F.d[q] > 0)) continue;
      }
      let free = true;
      for (const q of T0) {
        const m = me + BODY[q.k] + gap * 0.5;
        if (Math.abs(q.X - x) < m && Math.abs(q.Y - y) < m && hypot(q.X - x, q.Y - y) < m) {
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
  const L = r.u.filter(here);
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
      let d = hypot(dx, dy);
      if (d >= m) continue;
      if (d < 0.05) {
        const a = (u.id * 2.4) % 6.2832;
        dx = cos(a);
        dy = sin(a);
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
    const l = hypot(u.qx, u.qy);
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
function wreck(r, t, h, k, by) {
  if (t.hp <= 0) return;
  h = Math.min(t.hp, h);
  t.hp -= h;
  t.hit = r.time;
  r.did[k] = (r.did[k] || 0) + h;
  if (by) by.did = (by.did || 0) + h;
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
const strong = (r, u) => (u.fire > r.time ? 1.3 : 1) * (u.side && r.mad ? 1.12 : 1);
function shoot(r, u, S, X, Y, on) {
  // one shot of the whole squad. on = a building, { w: wall number } or { u: squad }. The damage lands when the shot does
  const q = on.u,
    dmg = u.pw * S.gap * (heads(u) / MEN[u.k]) * strong(r, u) * (u.k === 'drone' ? r.gust : 1) * (q ? duty(r, u, q) : u.k === 'pirate' && on.k && WANT.pirate(on) ? 2 : 1),
    v = SPEED[u.k],
    d = hypot(X - u.x, Y - u.y),
    s = { u: u.id, k: u.k, x: u.x, y: u.y, z: S.air ? 14 : 3, X, Y, Z: q ? (T[q.k].air ? 14 : 3) : on.k ? 4 : 2, ...(q ? { v: q.id } : on.k ? { b: on.n } : {}) };
  r.shots.push(s);
  u.shot = r.time;
  if (v) {
    s.t = d / v;
    r.fly.push({ at: r.time + s.t, on, dmg, by: u, X, Y });
  } else land(r, { on, dmg, by: u, X, Y });
}
function duty(r, u, q) {
  // how much of its damage squad u does to squad q: who they are, how close, and which side they are hit from
  let m = OURS.cover;
  if (u.k === 'rocket' && wheels(q.k)) m *= 1.9;
  if (u.k === 'pirate' && SOFT[q.k]) m *= 1.7;
  if (u.k === 'goon' && T[q.k].air) m *= 0.8;
  if (u.k === 'sparky' && hypot(u.x - q.x, u.y - q.y) < 20) m *= 0.6; // no good with a rifle up close
  const e = Math.abs(wrap(atan2(u.y - q.y, u.x - q.x) - q.a));
  if (q.st === 'run') return m * 1.15;
  if (e > 1.2 && !T[q.k].air) {
    m *= e > 2.2 ? OURS.back : OURS.side;
    shake(r, q, e > 2.2 ? 1.2 : 0.6);
    if (!(r.time - q.flk < 6)) {
      q.flk = r.time;
      say(r, 'flank', q);
    }
  } else if (q.side && !r.way && !q.turned && q.st !== 'go' && u.k !== 'rocket' && q.k !== 'boss' && !T[q.k].air) m *= OURS.dug;
  return m;
}
function land(r, q) {
  const k = q.by.k,
    s = T[k].splash;
  if (q.on.u) hurt(r, q.on.u, q.dmg, TYPE[k] || 'bullet', q.by);
  else if (q.on.k) wreck(r, q.on, q.dmg, k, q.by);
  else chip(r, q.on.w, q.dmg);
  if (!s) return;
  // the blast also hurts what stands close by: half damage (OURS)
  for (const u of r.u)
    if (u !== q.on.u && u.side !== q.by.side && here(u) && !T[u.k].air && hypot(u.x - q.X, u.y - q.Y) < s * TILE) hurt(r, u, q.dmg * 0.5 * (q.on.u ? 1 : OURS.cover), 'blast', q.by);
  if (q.by.side) return;
  for (const b of r.b)
    if (b !== q.on && b.hp > 0 && !b.trap && !b.down && hypot(b.x - q.X, b.y - q.Y) < EDGE + s * TILE) wreck(r, b, q.dmg * 0.5, k, q.by);
  r.w.forEach((w, i) => {
    if (w.hp <= 0 || i === q.on.w) return;
    const [x, y] = onWall(w, q.X, q.Y);
    if (hypot(x - q.X, y - q.Y) < s * TILE) chip(r, i, q.dmg * 0.5);
  });
}

// ---------- squad against squad ----------
const grip = (r, S) => (S.range * TILE + 7) * (HIGH(S) ? r.far : 1), // how far they reach at people, from the middle of one squad to the middle of the other
  may = (u, q) => q.side !== u.side && here(q) && (!T[q.k].air || AA[u.k]);
const LIKE = { ice: { goon: 4, sparky: -4 }, rocket: { ice: -14, pirate: -8, drone: 0 }, pirate: { sparky: -14, rocket: -14, medic: -14, wb: -10, ice: 16 }, sparky: { ice: 14, wb: -8 }, goon: { ice: 10, wb: -6 } }; // metres closer or farther than they are: who they would rather fight
function threat(r, u, S, sight0, from) {
  // the squad of the other side worth fighting. sight0 = how far to look, from = the post they guard
  const R = grip(r, S);
  let m = 1e9,
    o = null;
  for (const q of r.u) {
    if (!may(u, q)) continue;
    const d = hypot(q.x - u.x, q.y - u.y);
    if (from ? hypot(q.x - u.bx, q.y - u.by) > from && d > R : d > sight0) continue;
    if (q.st === 'run' && d > R * 0.7) continue; // let them go
    const e = d + (LIKE[u.k]?.[q.k] || 0) + (q.st === 'run' ? 18 : 0) - (u.foe === q.id ? 7 : 0);
    if (e >= m) continue;
    if (!from && !(d < R && sees(r, u, q, S)) && (HIGH(S) || !clear(r.g, u.x, u.y, q.x, q.y))) continue; // raiders do not break walls to get at people
    m = e;
    o = q;
  }
  return o;
}
function duel(r, u, S, q, chase) {
  // fight squad q: close enough with nothing in the way, stop, turn to them, shoot. Returns false when there is no getting at them
  const d = hypot(q.x - u.x, q.y - u.y),
    R = grip(r, S);
  if (d < R * (u.go ? 0.94 : 1) && u.hop <= r.time && sees(r, u, q, S)) {
    halt(u);
    u.jam = 0;
    u.st = 'fight';
    if (face(u, q.x, q.y, u.k === 'ice' ? 0.25 : 0.5) && u.cool <= 0) {
      u.cool = S.gap;
      const a = (u.id * 2.1 + r.n) % 6.28;
      shoot(r, u, S, q.x + cos(a) * 1.6, q.y + sin(a) * 1.6, { u: q });
    }
    return true;
  }
  if (!chase) return false;
  u.st = 'go';
  if (u.w0 !== undefined) return smash(r, u, S);
  return march(r, u, S, `q${q.id}`, q.x, q.y);
}
function smash(r, u, S) {
  // breaking the wall in the way
  const w = r.w[u.w0];
  if (w.hp <= 0 || (u.wv !== r.ver && (u.id + r.n) % 5 === 0)) {
    u.w0 = undefined;
    u.wx = undefined;
    return false;
  }
  const [x, y] = onWall(w, u.x, u.y);
  halt(u);
  u.st = 'fight';
  if (face(u, x, y) && u.cool <= 0) {
    u.cool = S.gap;
    shoot(r, u, S, x, y, { w: u.w0 });
  }
  return true;
}

// ---------- who they go for ----------
const WANT = { ice: (b) => b.range > 0, pirate: (b) => ['shop', 'pump', 'vault', 'tank'].includes(b.k) };
const stands = (b) => b.hp > 0 && !b.trap && !b.down;
function pick(r, u) {
  const w = WANT[u.k];
  for (const only of w ? [w, null] : [null]) {
    let m = 1e9,
      o = null;
    for (const b of r.b)
      if (stands(b) && (!only || only(b))) {
        const e = hypot(b.x - u.x, b.y - u.y) + (b.n === u.skip ? 400 : 0);
        if (e < m) {
          m = e;
          o = b;
        }
      }
    if (o) return o;
  }
  return null;
}
const FUSE = 2 * TILE; // Clash: a wall breaker hits walls 40 times as hard as anything else, two tiles around. OURS: four kegs to a squad, and they live to tell about it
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
  // runs at the wall in front of the nearest building that is still closed off; with no walls left, they fight like anybody else
  const told = u.ord && u.ord.k === 'hit' && u.ord.n !== undefined ? r.b[u.ord.n] : null;
  if (!u.t || !stands(u.t) || (told && u.t !== told) || (u.bv !== r.ver && (u.id + r.n) % 3 === 0)) {
    const R = rooms(r),
      me = R[cell(r.g, u.x, u.y)] || 1,
      shut = (b) => R[cell(r.g, b.x, b.y)] !== me;
    let m = 1e9;
    u.t = null;
    if (told && shut(told)) u.t = told;
    else
      for (const b of r.b)
        if (stands(b) && r.w.length) {
          const e = hypot(b.x - u.x, b.y - u.y);
          if (e < m && shut(b)) {
            m = e;
            u.t = b;
          }
        }
    u.bv = r.ver;
    u.wx = undefined;
  }
  if (!u.t) return false;
  const F = field(r, u.t, 'wb', u);
  if (!F) {
    halt(u);
    return true;
  }
  const w = route(r, u, S, F);
  let hit = null;
  if (w >= 0) {
    const [x, y] = onWall(r.w[w], u.x, u.y);
    if (hypot(x - u.x, y - u.y) < 5.5) hit = [x, y];
    if (hypot(u.wx - u.x, u.wy - u.y) < 1) {
      u.wx = x;
      u.wy = y;
    }
  }
  if (!hit || u.cool > 0) {
    if (hit) halt(u);
    else {
      const x = u.x,
        y = u.y;
      u.go = true;
      u.st = 'go';
      walk(r, u, S, u.wx, u.wy);
      u.jam = hypot(u.x - x, u.y - y) < 0.2 ? (u.jam || 0) + 1 : 0;
      if (u.jam > 25) return false; // no way through here
    }
    return true;
  }
  u.kegs--;
  u.cool = 1.4;
  u.st = 'fight';
  face(u, hit[0], hit[1], 3);
  halt(u);
  const D = (u.pw * 40) / MEN.wb;
  r.w.forEach((q, i) => {
    const [x, y] = onWall(q, hit[0], hit[1]);
    if (q.hp > 0 && hypot(x - hit[0], y - hit[1]) < FUSE) chip(r, i, D);
  });
  for (const b of r.b) if (stands(b) && hypot(b.x - hit[0], b.y - hit[1]) < EDGE + 5) wreck(r, b, u.pw, 'wb', u);
  for (const q of r.u) if (may(u, q) && hypot(q.x - hit[0], q.y - hit[1]) < FUSE * 0.7) hurt(r, q, u.pw * 2, 'blast', u);
  r.boom.push({ x: hit[0], y: hit[1] });
  return true;
}
function medic(r, u, S, stay) {
  // stays behind whoever needs help most, close by, and patches up everyone around them
  if (!u.p || !here(u.p) || u.p.side !== u.side || (u.id + r.n) % 7 === 0) {
    let m = 1e9,
      o = null;
    for (const q of r.u) {
      if (!here(q) || q.side !== u.side || q.k === 'medic' || T[q.k].air || (stay && hypot(q.x - u.x, q.y - u.y) > S.range * TILE + 6)) continue;
      const e =
        hypot(q.x - u.x, q.y - u.y) -
        (1 - q.hp / q.max) * 70 -
        (q.k === 'boss' ? 10 : 0) -
        (q === u.p ? 8 : 0) +
        (q.hp > q.max * 0.97 ? 30 : 0) + // somebody who is fine can wait
        (u.no === q.id && r.time < u.nt ? 60 : 0) + // behind a wall: try the others first
        (q.st === 'run' ? 25 : 0) +
        r.u.reduce((n, o) => n + (o !== u && o.p === q && here(o) ? 20 : 0), 0);
      if (e < m) {
        m = e;
        o = q;
      }
    }
    u.p = o;
  }
  const p = u.p;
  if (!p) {
    halt(u);
    return false;
  }
  const d = hypot(p.x - u.x, p.y - u.y),
    reach = S.range * TILE + 2;
  if (!stay && (d > reach * (u.go ? 0.7 : 0.95) || !clear(r.g, u.x, u.y, p.x, p.y))) {
    // behind them, seen from what they are fighting
    const q = p.foe >= 0 ? r.u[p.foe] : p.t,
      a = q ? atan2(p.y - q.y, p.x - q.x) + ((u.id % 3) - 1) * 0.7 : 0;
    let X = p.x + (q ? cos(a) * reach * 0.55 : 0),
      Y = p.y + (q ? sin(a) * reach * 0.55 : 0);
    if (!clear(r.g, p.x, p.y, X, Y)) [X, Y] = [p.x, p.y];
    u.st = 'go';
    if (u.w0 !== undefined) {
      u.w0 = undefined; // somebody else breaks the walls
      u.no = p.id;
      u.nt = r.time + 6;
    }
    march(r, u, S, `m${p.id}`, X, Y);
    if (d > reach) return true;
  } else {
    halt(u);
    face(u, p.x, p.y, 0.5);
  }
  if (u.cool > 0) return true;
  let did = 0;
  for (const q of r.u)
    if (here(q) && q.side === u.side && q.hp < q.max && q !== u && !T[q.k].air && hypot(q.x - p.x, q.y - p.y) < S.heal_r * TILE) {
      const h = heal(r, q, u.pw * S.gap * (heads(u) / MEN.medic));
      did += h;
      if (h) r.shots.push({ heal: 1, u: u.id, k: 'medic', x: u.x, y: u.y, z: 4, X: q.x, Y: q.y, Z: 3, v: q.id });
    }
  if (did && !u.side) r.healed += did;
  if (did) u.st = 'fight';
  else if (!u.go) u.st = stay ? 'hold' : 'go';
  u.cool = did ? S.gap : 0.2;
  return true;
}
function siege(r, u, S) {
  // at the buildings: on foot to a spot in reach of the nearest one, through the wall if that is quicker
  if (r.way) return chase(r, u, S);
  if (!u.t || !stands(u.t)) {
    u.t = pick(r, u);
    u.X = undefined;
    u.set = 0;
    u.w0 = undefined;
    u.jam = 0;
    u.wx = undefined;
  }
  const t = u.t;
  if (!t) {
    halt(u);
    u.st = 'hold';
    return;
  }
  if (u.w0 !== undefined) {
    if (smash(r, u, S) || u.w0 !== undefined) return;
  }
  u.st = 'go';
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
              e = hypot(x - u.x, y - u.y);
            if (e < m) {
              m = e;
              o = i;
            }
          });
        if (o >= 0) {
          u.w0 = o;
          u.wv = r.ver;
          return;
        }
        u.X = u.x;
        u.Y = u.y;
      }
      u.jam = 0;
      u.dl = 1e9;
    } else {
      if (u.wx === undefined || (u.id + r.n) % 3 === 0 || hypot(u.wx - u.x, u.wy - u.y) < 2) {
        const w = route(r, u, S, F);
        if (w >= 0) {
          const [x, y] = onWall(r.w[w], u.x, u.y),
            e = hypot(x - u.x, y - u.y);
          if (e < LONG(u, S) || (u.jam > 6 && e < (u.k === 'ice' ? 24 : 15))) {
            u.w0 = w;
            u.wv = r.ver;
            u.jam = 0;
            return;
          }
          if (hypot(u.wx - u.x, u.wy - u.y) < 2) {
            u.wx = x;
            u.wy = y;
          }
        }
      }
      u.jam = u.go && u.net < S.speed * 0.15 ? (u.jam || 0) + 1 : Math.max(0, (u.jam || 0) - 1);
      u.go = true;
      walk(r, u, S, u.wx, u.wy);
      return;
    }
  }
  // walking to their own spot, then standing and shooting
  const d = hypot(u.X - u.x, u.Y - u.y);
  if (u.set && d > 2 && hypot(u.x - t.x, u.y - t.y) < EDGE + S.range * TILE) {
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
      halt(u);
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
  u.st = 'fight';
  if (face(u, t.x, t.y, u.k === 'ice' ? 0.25 : 0.5) && u.cool <= 0) {
    u.cool = S.gap;
    bang(r, u, S, t);
  }
}
const bang = (r, u, S, t) => {
  const a = atan2(u.y - t.y, u.x - t.x) + (((u.id * 0.61 + r.n * 0.13) % 1) - 0.5) * 0.8;
  shoot(r, u, S, t.x + cos(a) * 6.5, t.y + sin(a) * 6.5, t);
};

// ---------- orders: the player taps, and that comes first ----------
export const fits = (r, u, side) => here(u) && u.side === side && u.st !== 'run'; // listens to orders
export function order(r, ids, o) {
  // o = { k: 'go', x, y } | { k: 'hit', n: building } | { k: 'hit', u: squad } | null = do as you like. Returns how many listened
  const L = ids.map((i) => r.u[i]).filter((u) => u && fits(r, u, u.side)),
    w = Math.ceil(Math.sqrt(L.length)),
    a = L.length ? atan2(o && o.y !== undefined ? o.y - L[0].y : 0, o && o.x !== undefined ? o.x - L[0].x : 0) : 0;
  let n = 0;
  L.sort((p, q) => p.S.range - q.S.range || p.id - q.id) // the short guns in front
    .forEach((u, i) => {
      if (o && o.u !== undefined && !may(u, r.u[o.u])) return;
      if (o && o.n !== undefined && (u.side || !stands(r.b[o.n]))) return;
      let p = o && { ...o };
      if (p && p.k === 'go' && !u.S.air) [p.x, p.y] = open(r.g, p.x, p.y); // a tap on a roof means next to that house
      if (p && p.k === 'go' && L.length > 1) {
        // side by side, not on one spot
        const s = ((i % w) - (Math.min(w, L.length - Math.floor(i / w) * w) - 1) / 2) * 10.5,
          f = -Math.floor(i / w) * 10.5,
          x = o.x + cos(a) * f - sin(a) * s,
          y = o.y + sin(a) * f + cos(a) * s;
        if (u.S.air || (!solid(r.g, cell(r.g, x, y)) && clear(r.g, o.x, o.y, x, y))) ((p.x = x), (p.y = y));
      }
      u.ord = p;
      u.w0 = u.wx = undefined;
      u.X = undefined;
      u.set = 0;
      u.jam = 0;
      u.foe = -1;
      if (p && p.k === 'hit' && p.n !== undefined) u.t = u.k === 'wb' && u.kegs ? null : r.b[p.n];
      n++;
    });
  return n;
}
function obey(r, u, S) {
  // true while the order keeps them busy
  const o = u.ord;
  if (o.k === 'hit' && o.u !== undefined) {
    const q = r.u[o.u];
    if (!may(u, q) || (q.st === 'run' && q.ran > 1)) {
      u.ord = null;
      u.w0 = undefined;
      return false;
    }
    if (u.k === 'medic') return medic(r, u, S);
    u.foe = q.id;
    duel(r, u, S, q, 1);
    return true;
  }
  if (o.k === 'hit') {
    const b = r.b[o.n];
    if (!stands(b)) {
      u.ord = null;
      return false;
    }
    if (u.k === 'medic') return medic(r, u, S);
    if (u.k === 'wb' && u.kegs > 0 && blaster(r, u, S)) return true;
    // somebody in their face comes first
    if (r.time - (u.fromt ?? -9) < 1.5) {
      const q = r.u[u.from];
      if (q && may(u, q) && q.st !== 'run' && duel(r, u, S, q, 0)) return true;
    }
    if (u.t !== b) {
      u.t = b;
      u.X = u.wx = u.w0 = undefined;
      u.set = 0;
    }
    u.foe = -1;
    if (r.way) {
      // on a truck: whoever walks beside it and is in reach goes first, so sending everybody after the trucks is never a trap
      const q = threat(r, u, S, grip(r, S));
      u.foe = q ? q.id : -1;
      if (q && duel(r, u, S, q, 0)) return true;
    }
    siege(r, u, S);
    return true;
  }
  // go there, and nothing else
  const d = hypot(o.x - u.x, o.y - u.y);
  if (o.at === undefined) {
    if (u.w0 !== undefined && smash(r, u, S)) return true;
    if (d < 2.5 || (u.jam > 12 && d < 14) || u.jam > 60) {
      o.at = o.busy = r.time;
      halt(u);
      u.jam = 0;
    } else {
      u.st = 'go';
      march(r, u, S, `g${Math.round(o.x / 3)},${Math.round(o.y / 3)}`, o.x, o.y);
      if (d < (o.d ?? 1e9) - 0.3) {
        o.d = d;
        o.dt = r.time;
      } else if (r.time - o.dt > 6 && d < 30) u.jam = 99; // as close as it gets
      return true;
    }
  }
  // holding the ground: shoot at whatever comes in reach, people first
  halt(u);
  u.st = 'hold';
  if (u.k === 'medic') {
    medic(r, u, S, 1);
    if (u.st === 'fight') o.busy = r.time;
  } else {
    const q = u.foe >= 0 && may(u, r.u[u.foe]) && (u.id + r.n) % 4 ? r.u[u.foe] : threat(r, u, S, grip(r, S));
    u.foe = q ? q.id : -1;
    if (q && duel(r, u, S, q, 0)) o.busy = r.time;
    else if (!u.side) {
      let m = EDGE + S.range * TILE,
        t = null;
      for (const b of r.b) {
        const e = stands(b) ? hypot(b.x - u.x, b.y - u.y) - (b.range > 0 && GUNS.has(b.k) ? 12 : 0) : 1e9;
        if (e < m && hypot(b.x - u.x, b.y - u.y) < EDGE + S.range * TILE && (HIGH(S) || sight(r.g, u.x, u.y, b.x, b.y))) {
          m = e;
          t = b;
        }
      }
      if (t) {
        o.busy = r.time;
        u.st = 'fight';
        if (face(u, t.x, t.y, u.k === 'ice' ? 0.25 : 0.5) && u.cool <= 0) {
          u.cool = S.gap;
          bang(r, u, S, t);
        }
      }
    }
  }
  if (r.time - o.busy > (u.side ? 12 : 5) && (u.mor > 60 || r.time - o.busy > 12)) u.ord = null; // nothing to do here: back to their own ideas. Shaken people get a little longer to catch their breath
  return true;
}
const GUNS = new Set(['cannon', 'tower', 'coil', 'mg', 'hid']);

// ---------- what they do on their own ----------
function unstick(r, u) {
  // OURS: nobody stands about while there is something left to do. Six seconds on one spot without a shot, and they try something else
  if (u.at0 === undefined || u.st === 'hold' || u.ord || hypot(u.x - u.ax, u.y - u.ay) > 5) {
    u.ax = u.x;
    u.ay = u.y;
    u.at0 = r.time;
    return;
  }
  if (r.time - Math.max(u.at0, u.shot || 0) < 6) return;
  u.at0 = r.time;
  u.sick = r.time + 5; // leave those people for now
  u.foe = -1;
  u.skip = u.t ? u.t.n : -1; // and that building
  u.t = null;
  u.ld = u.X = u.wx = u.w0 = undefined;
  u.set = u.jam = 0;
}
function raider(r, u, S) {
  if (u.k !== 'medic') unstick(r, u);
  if (u.ord && obey(r, u, S)) return;
  if (u.k === 'medic') {
    medic(r, u, S);
    return;
  }
  if (u.k === 'wb' && u.kegs > 0 && r.w.length && blaster(r, u, S)) return;
  // squads first, if they can get at them without breaking anything. Tanks and quads only when it is easy
  let q = r.u[u.foe];
  if (!q || !may(u, q) || (u.id + r.n) % 4 === 0) {
    const was = u.foe,
      R = grip(r, S);
    q = r.time < (u.sick || 0) ? null : threat(r, u, S, u.k === 'ice' || u.k === 'pirate' || HIGH(S) ? R : R + 16);
    u.foe = q ? q.id : -1;
    if (u.foe !== was) {
      u.fs = r.time;
      if (was >= 0 && !q) ((u.X = u.wx = undefined), (u.set = 0));
    }
  }
  if (q) {
    if (duel(r, u, S, q, 1)) {
      if (u.st === 'fight') u.fs = r.time;
      else if (r.time - u.fs > 5) ((u.sick = r.time + 4), (u.foe = -1)); // not worth chasing any longer
      return;
    }
    u.foe = -1;
  }
  if (u.k === 'boss' && lead(r, u, S)) return;
  siege(r, u, S);
}
function lead(r, u, S) {
  // a Boss with nobody telling him what to do stays with his people: where most of them are, a little behind
  const L = r.u.filter((q) => q !== u && q.side === u.side && here(q) && q.st !== 'run' && q.o === u.o && q.k !== 'medic' && !T[q.k].air); // not a medic: they follow him
  if (!L.length) return false;
  // once he has picked his building he sticks to it. Turning back to his people every time they were 30 metres off left him walking up and down on one spot
  if (u.ld !== undefined && u.t && u.t.n === u.ld && stands(u.t)) return false;
  u.ld = undefined;
  let best = L[0],
    m = -1e9;
  for (const q of L) {
    const n = L.reduce((a, o) => a + (hypot(o.x - q.x, o.y - q.y) < 36 ? 1 : 0), 0) - hypot(q.x - u.x, q.y - u.y) / 60;
    if (n > m) {
      m = n;
      best = q;
    }
  }
  if (hypot(best.x - u.x, best.y - u.y) < 30) {
    // close enough: he helps them with what they are at, or picks a building like everyone else
    const t = best.t && stands(best.t) ? best.t : pick(r, u);
    if (!t) return false;
    if (u.t !== t) {
      u.t = t;
      u.X = u.wx = u.w0 = undefined;
      u.set = u.jam = 0;
    }
    u.ld = t.n;
    return false;
  }
  u.st = 'go';
  if (u.w0 !== undefined && smash(r, u, S)) return true;
  march(r, u, S, `l${best.id}`, best.x, best.y);
  u.X = undefined;
  return true;
}
function guard(r, u, S) {
  // stands by its camp until somebody comes close, fights them, and goes back
  const loose = u.turned, // somebody who changed sides has no post
    O = r.way ? WAY : OURS;
  if (!u.up) {
    const near = (r.time >= r.late && r.u.some((q) => q.side !== u.side && here(q) && hypot(q.x - u.bx, q.y - u.by) < O.wake * TILE)) || r.time - u.ouch < 0.5,
      hit = r.time >= r.late && r.b.some((b) => r.time - b.hit < 0.5 && hypot(b.x - u.bx, b.y - u.by) < 44);
    if (!near && !hit && !u.ord) {
      u.st = 'post';
      if (r.way) stroll(r, u, S);
      return;
    }
    u.wk ||= r.time + 0.3 + (u.id % 3) * 0.3;
    if (r.time < u.wk) return;
    u.up = 1;
    say(r, 'wake', u);
    if (u.k === 'boss') say(r, 'boss', u);
  }
  if (u.ord && obey(r, u, S)) return;
  if (u.k === 'medic') {
    if (r.u.some((q) => q !== u && q.side === u.side && here(q) && q.hp < q.max * 0.95 && hypot(q.x - u.bx, q.y - u.by) < OURS.leash * TILE)) medic(r, u, S);
    else back(r, u, S);
    return;
  }
  let q = r.u[u.foe];
  if (!q || !may(u, q) || (u.id + r.n) % 4 === 0) {
    q = threat(r, u, S, 1e9, loose ? 1e9 : O.leash * TILE * (u.k === 'boss' ? 0.8 : 1));
    u.foe = q ? q.id : -1;
  }
  if (q) {
    u.home = 0;
    duel(r, u, S, q, 1);
    return;
  }
  back(r, u, S);
}
function back(r, u, S) {
  u.home ||= r.time + 1; // look round for a moment first
  if (r.time < u.home) return halt(u);
  if (r.way) return stroll(r, u, S);
  const d = hypot(u.bx - u.x, u.by - u.y);
  if (d < 3 || (u.jam > 12 && d < 12)) {
    halt(u);
    u.st = 'post';
    return;
  }
  u.st = 'go';
  march(r, u, S, `b${u.id}`, u.bx, u.by, 0.8);
}

// ---------- the three powers ----------
export const POWER = {
  strike: { R: 22, lead: 1.7, last: 1.1 }, // a crop duster with five bombs in a line. Guns it hits are out for a few seconds
  patch: { R: 22, lead: 1.1, last: 7 }, // a crate of first aid
  rally: { R: 52, lead: 0, last: 0.9 }, // the Boss leans on the horn
};
export function cast(r, k, x, y, a = 0, side = 0) {
  const P = POWER[k],
    b = r.boss[side];
  if (r.over || !(r.pow[side][k] > 0)) return 'None left.';
  if (k === 'rally') {
    if (!b || !here(b)) return b ? 'Your Boss is down. Nobody can rally them now.' : 'Your Boss has to be on the field first.';
    x = b.x;
    y = b.y;
  }
  r.pow[side][k]--;
  const o = side ? r.o : r.by,
    q = { k, x, y, R: P.R, at: r.time, hit: r.time + P.lead, end: r.time + P.lead + P.last, a, side, o, n: 0 };
  if (!o) r.casts++;
  r.cast.push(q);
  if (k !== 'patch') say(r, k === 'rally' ? 'horn' : 'call', null, { x, y, a, R: P.R, o });
  if (k === 'rally')
    for (const u of r.u) {
      if (!here(u) || u.side !== side || u.o !== o || hypot(u.x - x, u.y - y) > P.R || u.S.air) continue;
      if (u.st === 'run') {
        u.st = 'go';
        u.ran = Math.min(u.ran, 1);
        say(r, 'steady', u);
      }
      u.mor = Math.min(100, u.mor + 45);
      u.fire = r.time + 8;
    }
  return '';
}
function powers(r) {
  for (const q of r.cast) {
    if (q.k === 'strike')
      while (q.n < 5 && r.time >= q.hit + q.n * 0.2) {
        const e = (q.n - 2) * 10.5,
          x = q.x + cos(q.a) * e,
          y = q.y + sin(q.a) * e,
          D = HP('goon', q.side ? r.gd : r.gear) * r.w1;
        q.n++;
        say(r, 'bomb', null, { x, y, R: 12, o: q.o });
        for (const u of r.u) {
          const d = hypot(u.x - x, u.y - y);
          if (u.side === q.side || !here(u) || u.S.air || d > 15) continue;
          hurt(r, u, D * (d < 8 ? 0.5 : 0.28), 'blast', null);
          shake(r, u, 20);
        }
        if (q.side) continue;
        for (const b of r.b) {
          const d = hypot(b.x - x, b.y - y);
          if (b.hp <= 0 || b.trap || b.down || d > EDGE + 6) continue;
          wreck(r, b, D * 0.8, 'strike');
          if (GUNS.has(b.k) && b.hp > 0) {
            if (!(b.dark > r.time)) say(r, 'dark', null, { x: b.x, y: b.y, n: b.n });
            b.dark = Math.max(b.dark, r.time + 4);
          }
        }
        r.w.forEach((w, i) => {
          const [X, Y] = onWall(w, x, y);
          if (w.hp > 0 && hypot(X - x, Y - y) < 9) chip(r, i, D * 1.5);
        });
      }
    else if (q.k === 'patch' && r.time >= q.hit) {
      if (!q.n) {
        q.n = 1;
        say(r, 'crate', null, { x: q.x, y: q.y, R: q.R, o: q.o });
      }
      if (r.time <= q.end)
        for (const u of r.u)
          if (here(u) && u.side === q.side && !u.S.air && hypot(u.x - q.x, u.y - q.y) < q.R) {
            u.mend = r.time + 0.3;
            u.mor = Math.min(100, u.mor + 7 * STEP);
            const h = heal(r, u, u.max * 0.085 * STEP);
            if (!q.side) r.healed += h;
          }
    }
  }
  if (r.cast.length && r.cast[0].end < r.time - 1) r.cast.shift();
}
function brains(r, side) {
  // a gang's Boss uses what he has: the horn when his people waver
  const b = r.boss[side];
  if (!b || !here(b) || !(r.pow[side].rally > 0) || (r.n + side * 5) % 10) return;
  const L = r.u.filter((u) => u !== b && u.side === side && here(u) && hypot(u.x - b.x, u.y - b.y) < POWER.rally.R);
  if (L.filter((u) => u.st === 'run' || u.mor < 45).length >= Math.min(2, L.length) && L.length) cast(r, 'rally', 0, 0, 0, side);
}
export function turn(r, o) {
  // the people who came along with you change their minds
  for (const u of r.u)
    if (u.side === 0 && u.o === o && o !== r.by && here(u)) {
      Object.assign(u, { side: 1, turned: 1, up: 1, hops: 0, st: 'go', ord: null, foe: -1, t: null, w0: undefined, wx: undefined, X: undefined, bx: u.x, by: u.y });
      say(r, 'turn', u);
    }
}
export function step(r) {
  if (r.over) return;
  r.time += STEP;
  r.n++;
  r.nf = 0;
  r.shots.length = r.fell.length = r.broke.length = r.boom.length = 0;
  r.ev.splice(0, r.seen || 0); // what was ordered since the last step stays in for this one
  powers(r);
  spirit(r);
  if (r.way) roll(r);
  for (const u of r.u) {
    u.net = hypot(u.x - u.px, u.y - u.py);
    u.px = u.x;
    u.py = u.y;
    u.pa = u.a;
    if (!here(u)) continue;
    u.cool -= STEP;
    if (u.st === 'run') flee(r, u, u.S);
    else if (u.side) guard(r, u, u.S);
    else raider(r, u, u.S);
  }
  for (const side of [0, 1]) if ((side ? r.o : r.by) !== r.me) brains(r, side);
  if (r.fly.length)
    r.fly = r.fly.filter((q) => {
      if (q.at > r.time) return true;
      land(r, q);
      return false;
    });
  fire(r);
  apart(r);
  if (r.way) return tally(r);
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
    (!r.u.some((u) => !u.side && here(u) && u.k !== 'medic') && !r.fly.length && !r.cast.some((q) => q.k === 'strike' && !q.side && q.n < 5) && !Object.keys(r.left).some((k) => r.left[k] && k !== 'medic'))
  )
    r.over = true;
  r.seen = r.ev.length;
}

// ---------- OURS: a convoy. Total War's ambush, where they are strung out along the road and you stand where you like ----------
// Three trucks drive down a road with squads walking beside them. Your people have parked a bus across it. Every truck you stop is a star, and what gets past the end of the road is gone.
export const WAY = {
  long: 25, // a truck with its trailer, in metres
  gap: 35, // from one truck to the next
  pace: 6, // metres a second on a dry road
  hold: 26, // seconds it takes them to push the bus out of the way
  jam: 7, // seconds before a driver dares to squeeze past a wreck
  swing: 8.5, // how far he swings out for that
  side: 10, // metres from a truck to the people walking beside it
  wake: 7, // tiles at which they grab their guns, and how far they go from their truck
  leash: 9,
  near: 17, // metres round a truck where you cannot drop anybody, and how far from the road you can
  far: 80,
  // by level: how much a truck can take, who walks beside them, and how strong those are next to everybody else there
  tough: [3800, 6600, 15700, 18300, 29600, 32200],
  who: [
    ['goon', 'goon'],
    ['goon', 'pirate', 'goon'],
    ['pirate', 'goon', 'sparky', 'goon'],
    ['pirate', 'goon', 'sparky', 'ice', 'goon'],
    ['pirate', 'goon', 'sparky', 'ice', 'rocket', 'goon'],
    ['pirate', 'goon', 'sparky', 'ice', 'rocket', 'goon', 'medic'],
  ],
  keen: 0.92,
};
function paved(x) {
  // x: P = [[x, y]] down the middle of the road, bus = how far along it stands, lane = metres to the right that they drive
  const D = [0];
  for (let i = 1; i < x.P.length; i++) D.push(D[i - 1] + hypot(x.P[i][0] - x.P[i - 1][0], x.P[i][1] - x.P[i - 1][1]));
  return { P: x.P, D, L: D[D.length - 1], bus: x.bus, lane: x.lane || 0, half: x.half || 9, hold: x.hold ?? WAY.hold, hold0: x.hold ?? WAY.hold, pace: x.pace || WAY.pace, push: 0 };
}
export function along(W, s, off = 0) {
  // a place on the road: metres from where it starts and metres to the right of its middle. Gives x, y and which way it runs there
  const { P, D } = W;
  let i = 1;
  while (i < P.length - 1 && D[i] < s) i++;
  const [x, y] = P[i - 1],
    dx = P[i][0] - x,
    dy = P[i][1] - y,
    t = (s - D[i - 1]) / (D[i] - D[i - 1] || 1),
    a = atan2(dy, dx);
  return [x + dx * t + sin(a) * off, y + dy * t - cos(a) * off, a];
}
function escort(r, x) {
  // everybody in their place at the start of the road: the first truck in front, squads on both sides
  const W = r.way;
  let map = x.way.map || (GROUND && GROUND(W.P.map((p) => ({ x: p[0], y: p[1], k: 'haul' }))));
  if (!map) {
    const X = W.P.map((p) => p[0]),
      Y = W.P.map((p) => p[1]),
      x0 = Math.min(...X) - 110,
      y0 = Math.min(...Y) - 110;
    map = { x: x0, y: y0, c: CELL, w: Math.ceil((Math.max(...X) + 110 - x0) / CELL), h: Math.ceil((Math.max(...Y) + 110 - y0) / CELL), s: null };
  }
  r.b.forEach((b, n) => Object.assign(b, { s: WAY.long / 2 + (r.b.length - 1 - n) * WAY.gap, off: 0, v: 0, wait: 0 }, spot(W, WAY.long / 2 + (r.b.length - 1 - n) * WAY.gap, W.lane)));
  r.zone = zone(r.b, 9);
  terrain(r, map);
  r.mid = along(W, W.bus).slice(0, 2);
  for (const q of x.guards || []) {
    const [X, Y, a] = along(W, r.b[q.n].s + q.lag, W.lane + q.sd);
    Object.assign(enlist(r, q.k, 1, r.o, X, Y, q.w, r.gd, a), { rig: q.n, lag: q.lag, sd: q.sd });
  }
  return r;
}
const spot = (W, s, off) => {
  const [x, y, a] = along(W, s, off);
  return { x, y, a };
};
function roll(r) {
  // one step down the road
  const W = r.way,
    v = W.pace * r.heavy;
  W.push = 0;
  for (const b of r.b) {
    if (!stands(b)) continue;
    b.ps = b.s; // where he was a moment ago, for the drawing
    b.po = b.off;
    let top = v,
      off = 0;
    if (W.hold > 0 && b.s < W.bus) {
      const e = W.bus - 4 - WAY.long / 2 - b.s;
      top = Math.min(top, Math.max(0, e * 0.9));
      if (e < 1) W.push = 1;
    }
    for (const q of r.b) {
      if (q === b || q.out) continue;
      const e = q.s - b.s - WAY.long; // the room between them
      if (q.hp > 0) {
        if (q.s > b.s) top = Math.min(top, Math.max(0, (e - 4) * 0.8));
      } else if (b.past === q.n) {
        if (q.s > b.s - WAY.long) ((off = WAY.swing), (top *= 0.6));
      } else if (q.s > b.s && e < 30) {
        // a wreck in the way: he stops, has a look, and then squeezes past
        top = Math.min(top, Math.max(0, (e - 3) * 0.8));
        if (e < 5 && (b.wait += STEP) > WAY.jam) {
          b.wait = 0;
          b.past = q.n;
          say(r, 'past', null, { x: b.x, y: b.y, n: b.n });
        }
      }
    }
    b.v = Math.max(0, b.v + Math.max(-9 * STEP, Math.min(2.5 * STEP, top - b.v)));
    b.s += b.v * STEP;
    b.off += Math.max(-4 * STEP, Math.min(4 * STEP, off - b.off)) * Math.min(1, b.v / 2);
    Object.assign(b, spot(W, b.s, W.lane + b.off));
    if (b.s - WAY.long / 2 > W.L) {
      b.out = b.down = 1; // gone for good
      say(r, 'away', null, { x: b.x, y: b.y, n: b.n });
    }
  }
  if (W.push && (W.hold -= STEP) <= 0) {
    const [x, y] = along(W, W.bus);
    say(r, 'bus', null, { x, y });
  }
  for (const u of r.u) {
    // the people beside them keep up. When their truck is gone they go with the next one
    if (u.rig === undefined || !here(u)) continue;
    let b = r.b[u.rig];
    if (!stands(b)) {
      b = r.b.find(stands);
      if (!b) continue;
      u.rig = b.n;
    }
    [u.bx, u.by] = along(W, b.s + u.lag, W.lane + u.sd);
  }
}
function stroll(r, u, S) {
  if (hypot(u.bx - u.x, u.by - u.y) < 1.2) return halt(u);
  march(r, u, S, `b${u.id}`, u.bx, u.by);
}
function chase(r, u, S) {
  // at the trucks. They do not stand still, so nobody gets a spot of their own: close enough, shoot, and after them
  if (!u.t || !stands(u.t)) {
    u.t = pick(r, u);
    u.wx = undefined;
    u.jam = 0;
  }
  const t = u.t;
  if (!t) {
    halt(u);
    u.st = 'hold';
    return;
  }
  const d = hypot(t.x - u.x, t.y - u.y);
  if (d < (EDGE + S.range * TILE - 1) * (u.go ? 0.9 : 1) && (S.air || HIGH(S) || sight(r.g, u.x, u.y, t.x, t.y))) {
    halt(u);
    u.jam = 0;
    u.st = 'fight';
    if (face(u, t.x, t.y, u.k === 'ice' ? 0.25 : 0.5) && u.cool <= 0) {
      u.cool = S.gap;
      bang(r, u, S, t);
    }
    return;
  }
  u.st = 'go';
  march(r, u, S, `t${t.n}`, t.x, t.y);
}
function tally(r) {
  const got = r.b.filter((b) => b.hp <= 0).length,
    out = r.b.filter((b) => b.out).length;
  r.stars = got;
  r.pct = Math.floor((100 * got) / r.b.length);
  if (
    got + out === r.b.length ||
    r.time >= TIME ||
    (!r.u.some((u) => !u.side && here(u) && u.k !== 'medic') && !r.fly.length && !r.cast.some((q) => q.k === 'strike' && !q.side && q.n < 5) && !Object.keys(r.left).some((k) => r.left[k] && k !== 'medic'))
  )
    r.over = true;
  r.seen = r.ev.length;
}
export function left(r) {
  // seconds until the last truck is out of reach, if nothing else gets in its way
  const W = r.way;
  let t = 0;
  for (const b of r.b) if (stands(b)) t = Math.max(t, (W.L + WAY.long / 2 - b.s) / (W.pace * r.heavy) + (b.s < W.bus ? Math.max(0, W.hold) : 0));
  return t;
}

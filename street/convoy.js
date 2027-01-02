// Convoys: a gang moves its goods through your town on a real main road, and you can stop it. OURS: Clash has nothing like it. It is Total War's ambush.
// This file finds the road and says what is on the trucks. The fight itself is in sim.js (WAY), how it looks in convoy-art.js, and game.js starts it and pays out.
import { chunks } from './map.js';
import { heads } from './pack.js';
import * as ST from './streets.js';
import { houses } from './plots.js';
import { place } from './base.js';
import { TOWN, grab, id } from './towns.js';
import * as R from './rules.js';
const LONG = 320, // metres of road a convoy needs
  BUS = 178, // how far along it your people parked the bus
  STEP = 8, // metres between two points of it
  MID = { 1: 4, 2: 5.5, 3: 5.5, 4: 8, 5: 11 }; // half the width of a street where the map does not say (look.js)
let big = null; // the main roads: { E: every way you can drive one, O: what starts at a corner, X: all crossings }
const SOAK = 32, // metres of the squares a river is laid out in
  key = (x, y) => (Math.floor(x / SOAK) + 2048) * 4096 + Math.floor(y / SOAK) + 2048,
  water = id === 'lloyd' ? Promise.resolve([]) : grab('wet.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), // prettier-ignore. Lloyd has no river
  middle = TOWN.city ? import('./city.js').then((m) => m.pins()) : [0, 0], // a city's map counts its metres from the square you live in
  ready = Promise.all([ST.home.then(ST.whole), water, middle])
    .then(([d, w, o]) => (big = { ...net(d), wet: soak(w, o) }))
    .catch(() => {});
export const when = (f) => ready.then(f); // once the roads are there

// ---------- a good stretch of road ----------
function soak(L, [ox, oy]) {
  // every square within 45 metres of a river or a lake. wet.json has their outlines, that much wider, in steps of 5 metres. Nobody fights in the water or on a bridge
  const C = new Set(),
    rows = new Map();
  for (const R of L)
    for (let i = 0, n = R.length; i < n; i += 2) {
      let [x, y, X, Y] = [R[i] * 5 - ox, R[i + 1] * 5 - oy, R[(i + 2) % n] * 5 - ox, R[(i + 3) % n] * 5 - oy];
      if (Y < y) [x, y, X, Y] = [X, Y, x, y];
      for (let j = Math.ceil(y / SOAK - 0.5); (j + 0.5) * SOAK < Y; j++) {
        if (!rows.has(j)) rows.set(j, []);
        rows.get(j).push(x + ((X - x) * ((j + 0.5) * SOAK - y)) / (Y - y));
      }
    }
  for (const [j, q] of rows) {
    q.sort((a, b) => a - b);
    for (let n = 0; n + 1 < q.length; n += 2) for (let i = Math.floor(q[n] / SOAK); i * SOAK < q[n + 1]; i++) C.add((i + 2048) * 4096 + j + 2048);
  }
  return C;
}
function net({ n: N, e }) {
  // roads.json: corners in fifths of a metre, and [from, to, class, points between, half the real width in 0.1 m, 1 = highway, 1 = bridge]. Odd classes run one way
  const E = [],
    O = new Map(),
    ends = new Uint8Array(N.length / 2),
    add = (a, b, P, c, half) => {
      let L = 0;
      for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (L < 1) return;
      if (!O.has(a)) O.set(a, []);
      O.get(a).push(E.length);
      E.push({ a, b, P, L, c, half });
    };
  for (const [a, b, c, mid, hw, , bridge] of e) {
    ends[a]++;
    ends[b]++;
    if (c < 4 || bridge) continue; // big ones only, and nobody fights on a bridge
    const P = [[N[a * 2] / 5, N[a * 2 + 1] / 5]];
    for (let i = 0; i < mid.length; i += 2) P.push([mid[i] / 5, mid[i + 1] / 5]);
    P.push([N[b * 2] / 5, N[b * 2 + 1] / 5]);
    const half = hw ? hw / 10 : MID[c];
    add(a, b, P, c, half);
    if (!(c & 1)) add(b, a, [...P].reverse(), c, half);
  }
  const X = [];
  ends.forEach((n, i) => n > 2 && X.push([N[i * 2] / 5, N[i * 2 + 1] / 5]));
  return { E, O, X };
}
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))),
  head = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
function drive(e, from) {
  // the road from somewhere on this stretch, always the straightest way on, as points a few metres apart
  const P = [];
  let need = LONG + 24,
    skip = from,
    c = 9,
    half = 0;
  for (let hop = 0; hop < 40; hop++) {
    for (let i = P.length ? 1 : 0; i < e.P.length; i++) {
      if (i && skip > 0) {
        const d = Math.hypot(e.P[i][0] - e.P[i - 1][0], e.P[i][1] - e.P[i - 1][1]);
        if (skip >= d) {
          skip -= d;
          P.length = 0;
        } else {
          const t = skip / d;
          P[P.length - 1] = [e.P[i - 1][0] + (e.P[i][0] - e.P[i - 1][0]) * t, e.P[i - 1][1] + (e.P[i][1] - e.P[i - 1][1]) * t];
          skip = 0;
        }
      }
      P.push(e.P[i]);
    }
    half = half ? half * 0.6 + e.half * 0.4 : e.half;
    c = Math.min(c, e.c);
    let L = 0;
    for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (L > need) break;
    const a = head(P[P.length - 2] || e.P[0], P[P.length - 1]),
      on = (big.O.get(e.b) || []).map((n) => big.E[n]).sort((p, q) => turn(head(p.P[0], p.P[1]), a) - turn(head(q.P[0], q.P[1]), a))[0];
    if (!on || turn(head(on.P[0], on.P[1]), a) > 0.6) return null;
    e = on;
  }
  // even steps, and no sharp corners: a truck of 25 metres swings wide
  let S = [P[0]],
    i = 1,
    [x, y] = P[0],
    left = STEP;
  while (i < P.length && S.length <= LONG / STEP) {
    const d = Math.hypot(P[i][0] - x, P[i][1] - y);
    if (d < left) {
      left -= d;
      [x, y] = P[i++];
    } else {
      x += ((P[i][0] - x) * left) / d;
      y += ((P[i][1] - y) * left) / d;
      S.push([x, y]);
      left = STEP;
    }
  }
  if (S.length <= LONG / STEP) return null;
  for (let k = 0; k < 3; k++) S = S.map((p, n) => (n && n < S.length - 1 ? [(S[n - 1][0] + p[0] * 2 + S[n + 1][0]) / 4, (S[n - 1][1] + p[1] * 2 + S[n + 1][1]) / 4] : p));
  return { P: S, half: Math.round(half * 10) / 10, one: c & 1 };
}
function price(S, hx, hy, mine, near, X) {
  // how good a place it is, lower is better. null = no good at all. near = gives the buildings in a box, X = the crossings round here
  const P = S.P,
    b = P[Math.round(BUS / STEP)],
    far = Math.hypot(b[0] - hx, b[1] - hy);
  let bend = 0,
    sharp = 0;
  const A = P.slice(1).map((p, i) => head(P[i], p));
  for (let i = 1; i < A.length; i++) bend += turn(A[i], A[i - 1]);
  for (let i = 4; i < A.length; i++) sharp = Math.max(sharp, turn(A[i], A[i - 4]));
  if (bend > 1.5 || sharp > 0.55) return null;
  if (P.some(([x, y]) => big.wet.has(key(x, y)))) return null;
  let yard = 1e9; // how close it comes to your own buildings
  for (const q of mine) for (let i = 0; i < P.length; i += 2) yard = Math.min(yard, Math.hypot(P[i][0] - q.x, P[i][1] - q.y));
  if (yard < 62) return null;
  let cost = Math.abs(far - 430) / 11 + bend * 14 + sharp * 30 + Math.max(0, 120 - yard) * 0.5;
  const a = A[Math.round(BUS / STEP)];
  cost += (innerHeight > innerWidth ? Math.abs(Math.cos(a)) : Math.abs(Math.sin(a))) * 26; // along the long side of the screen
  // room to fight: nothing tall, least of all on the south side, where it would stand between you and the trucks
  let n = 0;
  const x = P.map((p) => p[0]),
    y = P.map((p) => p[1]);
  for (const q of near(Math.min(...x) - 90, Math.max(...x) + 90, Math.min(...y) - 90, Math.max(...y) + 90)) {
    const d = Math.min(...[10, 14, 18, 22, 25].map((i) => Math.hypot(P[i][0] - q.x, P[i][1] - q.y)));
    if (d > 85) continue;
    n++;
    const below = P.some((p) => p[1] > q.y && p[1] - q.y < q.h + 16 && Math.abs(p[0] - q.x) < 26);
    cost += (d < 34 ? 0.7 : 0.15) + (q.h > 9 ? Math.min(26, (q.h - 7) * (below ? 1.1 : 0.35)) : 0);
  }
  if (X.some(([x, y]) => Math.hypot(x - b[0], y - b[1]) < 24)) cost += 12; // not on a crossing, where they would simply turn off
  return cost + (n ? 0 : 6); // a street with something on it beats an empty field
}
export function find(home, L) {
  // the best places for an ambush around a home, each in another spot: [{ P, half, one, cost }]
  if (!big) return [];
  const mine = L.map((b) => place(home, b.lot)).filter(Boolean),
    hx = mine.reduce((n, q) => n + q.x / mine.length, 0),
    hy = mine.reduce((n, q) => n + q.y / mine.length, 0),
    C = [];
  if (!mine.length) return [];
  // everything that stands round here, in squares of 90 metres, so nobody has to go through the whole town for every stretch of road
  const B = new Map(),
    at = (x, y) => Math.floor(x / 90) * 1e5 + Math.floor(y / 90),
    near = function* (x0, x1, y0, y1) {
      for (let x = Math.floor(x0 / 90); x * 90 < x1; x++) for (let y = Math.floor(y0 / 90); y * 90 < y1; y++) yield* B.get(x * 1e5 + y) || []; // prettier-ignore
    },
    X = big.X.filter(([x, y]) => Math.abs(x - hx) < 2100 && Math.abs(y - hy) < 2100);
  for (const c of chunks.values())
    if (c.many && Math.abs(c.x - hx) < 2100 && Math.abs(c.y - hy) < 2100)
      heads(c.bag, (x, y, h) => {
        const q = { x, y, h },
          k = at(x, y);
        if (!B.has(k)) B.set(k, []);
        B.get(k).push(q);
      });
  for (const reach of [950, 1700]) {
    for (const e of big.E) {
      const [p, q] = [e.P[0], e.P[e.P.length - 1]];
      if (Math.min(Math.hypot(p[0] - hx, p[1] - hy), Math.hypot(q[0] - hx, q[1] - hy)) > reach + 260 + e.L) continue;
      for (let at = 0; at < e.L; at += 90) {
        const S = drive(e, at);
        if (!S) continue;
        const b = S.P[Math.round(BUS / STEP)];
        if (Math.hypot(b[0] - hx, b[1] - hy) > reach) continue;
        const cost = price(S, hx, hy, mine, near, X);
        if (cost !== null) C.push({ ...S, cost });
      }
    }
    if (C.length) break;
  }
  C.sort((a, b) => a.cost - b.cost);
  const out = [];
  for (const c of C) {
    const b = c.P[22];
    if (out.length < 6 && out.every((o) => Math.hypot(o.P[22][0] - b[0], o.P[22][1] - b[1]) > 160)) out.push(c);
  }
  return out;
}

// ---------- what is on the road right now ----------
const HOUR = 3600e3;
export const EVERY = 4 * HOUR; // OURS: a new one every four hours
const LOADS = { lloyd: ['jack', 'pipe'], fortmac: ['tire', 'pipe'], calgary: ['beef', 'beam'], edmonton: ['pipe', 'beam'], country: ['jack', 'pipe'] }[id] || ['pipe', 'beam'],
  GOODS = {
    // what it is called, and what you hear when you tap the truck
    cash: ['Cash', 'Everything they collected this week, behind welded steel.'],
    oil: {
      lloyd: ['Crude', 'Heavy crude on its way to the upgrader.'],
      fortmac: ['Diesel', 'Diesel for the camps up north.'],
      calgary: ['Gasoline', 'Fuel for half the gas stations in the city.'],
      edmonton: ['Gasoline', 'Fresh from Refinery Row.'],
    }[id] || ['Oil', 'A full tank.'],
    jack: ['Pumpjack', 'A whole pumpjack in pieces.'],
    pipe: ['Pipe', 'Pipeline pipe in its yellow coat.'],
    tire: ['Tires', 'Tires for the big haul trucks at the mines. Each one is twice as tall as you.'],
    beam: ['Steel', 'Steel beams for the next tower downtown.'],
    beef: ['Beef', 'Alberta beef, packed in ice.'],
  },
  ORDER = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1], [1, 0, 2], [2, 1, 0]],
  r1 = (v) => Math.round(v * 10) / 10;
export const goods = (k) => GOODS[k] || GOODS.cash;
export const saves = (l) => [1, 2, 3, 4, 6, 8][l - 1]; // hours your builders save with a truck full of parts
export const fresh = (s) => !!big && s.cv?.key !== `${s.home}|${(s.sq || []).join()}`; // the road has to be looked for first, which takes a moment
export function waiting(s, now, gangs = []) {
  // the convoy you can rob, or null. It keeps its road, its gang and its load until it is over
  if (!big || s.home < 0 || !s.b.some((b) => b.l)) return null;
  const c = (s.cv ||= { n: 0, at: 0 });
  if (!s.test && c.at > now) return null;
  const key = `${s.home}|${(s.sq || []).join()}`;
  if (c.key !== key) {
    const L = find(s.home, s.b.filter((b) => b.l)).slice(0, 5),
      w = L[c.n % L.length] || { P: [] }; // nothing but side streets round here: looked for once, and that is it
    Object.assign(c, { key, P: w.P.map(([x, y]) => [r1(x), r1(y)]), half: w.half, one: w.one });
  }
  if (!c.P.length) return null;
  if (!c.o || (gangs.length && !gangs.includes(c.o))) c.o = gangs.length ? gangs[(c.n * 2 + s.home) % gangs.length] : 1 + (c.n % 3);
  const l = Math.min(6, R.hq(s)),
    L = R.loot(l),
    all = [
      { k: 'cash', cash: Math.round(L.cash * 0.9), oil: 0, h: 0 },
      { k: 'oil', cash: 0, oil: Math.round(L.oil * 0.9), h: 0 },
      { k: LOADS[c.n % LOADS.length], cash: Math.round(L.cash * 0.4), oil: Math.round(L.oil * 0.4), h: saves(l) }, // hours, or what it sells for when nobody is building
    ];
  return { o: c.o, l, n: c.n, P: c.P, half: c.half, one: c.one, lane: Math.max(2, c.half * (c.one ? 0.22 : 0.34)), bus: BUS, at: c.P[Math.round(BUS / STEP)], L: ORDER[c.n % 6].map((i) => all[i]) };
}
export const next = (s, now) => (s.cv && !s.test && s.cv.at > now ? s.cv.at - now : 0); // how long until the next one
export function over(s, now) {
  const c = s.cv;
  s.cv = { n: c.n + 1, at: now + EVERY };
}
export function where(c, from) {
  // 'six blocks that way' in plain words: 600 m northeast of your house
  const dx = c.at[0] - from.x,
    dy = c.at[1] - from.y,
    d = Math.hypot(dx, dy),
    way = ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'][(Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8];
  return `${d >= 950 ? `${(Math.round(d / 100) / 10).toFixed(1)} km` : `${Math.round(d / 50) * 50} m`} ${way} of your house`;
}

// ---------- the fight ----------
export const trucks = (c) => c.L.map(() => ({ k: 'haul', l: c.l, x: 0, y: 0, tough: R.WAY.tough[c.l - 1] }));
export function plan(c, share) {
  // who walks beside the trucks, and the road they take. share = how many of them turned up
  const who = R.WAY.who[c.l - 1],
    n = Math.max(1, Math.min(who.length, Math.round(who.length * share)));
  return {
    guards: who.slice(0, n).map((k, i) => ({ k, w: R.WORTH[c.l - 1] * R.WAY.keen, n: i % 3, lag: ((i / 3) | 0) % 2 ? -14 : 6, sd: i % 2 ? -R.WAY.side : R.WAY.side })),
    way: { P: c.P, bus: c.bus, lane: c.lane, half: c.half, map: houses(c.P.map(([x, y]) => ({ x, y }))) },
  };
}
export function take(s, c, r, now) {
  // what you got off them: everything on a truck you stopped, and what fell off the ones that got away
  const rows = c.L.map((q, n) => {
      const b = r.b[n],
        part = b.hp <= 0 ? 1 : Math.floor((1 - b.hp / b.max) * 60) / 100;
      return { k: q.k, got: b.hp <= 0, part, cash: q.cash * part, oil: q.oil * part, h: q.h && b.hp <= 0 ? q.h : 0 };
    }),
    p = rows.find((q) => q.h);
  let built = 0;
  if (p && (built = R.rush(s, p.h, now))) p.cash = p.oil = 0; // your builders can use it
  else if (p) p.h = 0;
  const g = R.haul(s, Math.round(rows.reduce((n, q) => n + q.cash, 0)), Math.round(rows.reduce((n, q) => n + q.oil, 0)));
  return { ...g, rows, h: built ? p.h : 0, built };
}

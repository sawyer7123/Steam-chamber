// Winning Lloyd: the town, your squad, influence and the season. Rules only, no screen, no Math.random and no clock (times are passed in).
// What is copied from where:
// - Clash's Clan Capital has 8 districts, each its own fight, and a street that is hurt stays hurt for the next attack (wiki: Raid Weekend, "damage to a district persists between attacks"). Lloyd has 8 sectors.
// - Clash's Clan Perks: the clan earns points together and everybody gets the perk; loot perks go up 10% at a time (wiki: Clan Perks, Treasury 10/20/30%). A stronger base is worth more points (1 to 15).
// - Clash's Clan War Leagues and Raid Weekend run on a fixed clock, everybody who took part is paid at the end, more for a better place, then it starts over.
// - Risk pays you for every territory and adds a bonus for a whole continent: 2 for the small ones, 7 for the biggest. Here a sector pays when your squad holds MOST of it, twice that for all of it.
// - From our own first plan: your home can't be taken, a day to answer an attack, more than one way to come back, a cap on what you can lose in a day.
// Every number in OURS below is ours, tuned with the pace test (casual, regular and heavy players).
import { cap, hq } from './rules.js';
import { id as TOWN_ID, TOWN as HERE } from './towns.js';
export const OURS = {
  days: 14, // a season
  hold: 24, // hours you must keep more than half the town
  answer: 24, // hours to answer when a gang moves in (the owner agreed to a day in the first plan)
  soft: 5, // a newcomer's first streets that are as easy as it gets
  pay: 30, // cash and oil an hour for each level of a street
  sector: 35, // cash and oil an hour, for everyone in the squad, for each street in a sector you hold most of
  bank: 24, // hours of street pay that wait for you
  lose: [0.85, 0.55, 0.25], // chance a street falls when nobody answers: just taken, settled, dug in
  cut: 0.2, // most of your streets you can lose in one day
  infl: [10, 5], // influence for a street: flat, and for each of its levels
  start: 30,
  help: 30,
  push: 90,
  perk: [80, 160, 320],
  gang: [2.2, 0.27], // moves a day against the squad: flat, and for each street the squad holds
  feud: 1.6, // streets a day the gangs take from each other
  end: { win: 72, top: 48, some: 24 }, // hours of pay you get at the end
  title: 0.05, // more street pay for each town you have won, five times at most
};
const HOUR = 3600e3;
// ---------- "trust nobody" (plot.js) plugs in here. With nothing plugged in, every number and every roll below is the same as before ----------
export const hook = {
  may: null, // (s, gang, at) may this gang move in on YOUR streets now? A truce covers yours, never your teammates'
  want: null, // (s, gang, at) how keen this gang is to hit your side of town, 1 = as always
  feud: null, // (s, a, b) how keen gang a is to take a street from gang b: 0 in a pact, more in a feud
  pay: null, // (s, at) what the town pays right now, 1 = as always (oil price, layoffs, the Ex)
};
export const PERK = {
  pay: { name: 'Better pay', say: (n) => `Every street pays the whole squad ${n * 10}% more.` },
  dig: { name: 'Dug in', say: (n) => `Your squad's streets are ${n * 10}% harder to take back.` },
  word: { name: 'Good name', say: (n) => `Everything you do earns ${n * 10}% more influence.` },
};
// Teammates are locals the game plays for now. A real friend later is the same record without `bot`.
const LOCALS = [
  { id: 'tanya', name: 'Tanya', job: 'runs the rink canteen', bot: { rate: 1.05, win: 0.74 } },
  { id: 'murray', name: 'Murray', job: 'welds for the oil patch', bot: { rate: 1.25, win: 0.62 } },
  { id: 'jas', name: 'Jas', job: 'drives a gravel truck', bot: { rate: 0.85, win: 0.82 } },
];

// ---------- the ground: 86 streets in 8 sectors, the same as the campaign game ----------
let TILES = null,
  TOWN = null;
const GM = new Map();
const WAY = '(?:(?:North|South)(?:east|west)?|East|West|Centre)';
let nth = {}; // how many blocks of each area have a number
function tidy(tiles, town) {
  // "Northwest Industrial South 4" reads like a mistake. A piece of town without a street of its own is a block of its area: "Northwest Industrial, block 10"
  const end = new RegExp(`^(.+) ${WAY}( \\d+)?$`),
    two = new RegExp(`\\b${WAY}\\b`),
    n = nth;
  tiles.forEach((t, i) => {
    const m = !t.was && end.exec(t.name);
    if (!m) return;
    n[m[1]] = (n[m[1]] || 0) + 1;
    if (!m[2] && !two.test(m[1])) return;
    t.was = t.name;
    t.name = `${m[1]}, block ${n[m[1]]}`;
    if (town.name[i]) town.name[i] = t.name;
  });
}
let pickFor = null, // in a city: picks the 86 streets around a home
  madeFor = -2;
export const setTown = (tiles, town) => {
  TILES = tiles;
  pickFor = typeof town === 'function' ? town : null;
  madeFor = -2;
  TOWN = pickFor ? null : town;
  nth = {};
  tidy(tiles, TOWN || { name: {} });
  if (pickFor) around(-1);
  GM.clear();
};
function around(home) {
  if (!pickFor || home === madeFor) return;
  TOWN = pickFor(home);
  madeFor = home;
  GM.clear();
}
export function grown(all) {
  // more of the city has come in. Blocks get their numbers once all of it is there, so they are the same every time
  if (!TOWN) return;
  if (all) tidy(TILES, { name: {} });
  GM.clear();
}
export const hasTown = () => !!TOWN;
const far = (a, b) => Math.hypot(TILES[a].c[0] - TILES[b].c[0], TILES[a].c[1] - TILES[b].c[1]);
function chain(i, set) {
  // the streets between a home outside the 86 and the nearest street inside
  if (set.has(i)) return [];
  const from = new Map([[i, -1]]),
    q = [i];
  for (const x of q)
    for (const y of TILES[x].nb) {
      if (from.has(y)) continue;
      from.set(y, x);
      if (set.has(y)) {
        const o = [];
        for (let z = x; z >= 0; z = from.get(z)) o.push(z);
        return o;
      }
      q.push(y);
    }
  return [i];
}
// Every block belongs to a street: the blocks nobody fights over by themselves go with the closest street you can take, so there is no house in town that is just scenery.
// The fight, the pay and how many streets win the town stay the same. OURS.
const REACH = TOWN_ID === 'country' ? 1500 : 700; // metres. The land of the streets at the edge stops here, and what lies past it has streets of its own (annex)
function spread(ids) {
  // block -> its street, -1 when it is past the edge
  const N = TILES.length,
    to = new Int32Array(N).fill(-1),
    n = {},
    F = []; // free blocks next to somebody's land: [street, block, metres]
  const take = (i, b) => {
    to[b] = i;
    n[i] = (n[i] || 0) + 1;
    for (const c of TILES[b].nb) if (to[c] < 0 && !TILES[c].void) F.push([i, c, far(i, c) / 10]);
  };
  for (const i of ids) to[i] = i;
  for (const i of ids) take(i, i);
  for (;;) {
    // the closest block goes first, and who already has a lot waits longer, so the land comes out about even
    let m = -1,
      least = 1e9;
    for (let k = F.length - 1; k >= 0; k--) {
      const [i, b, d] = F[k];
      if (to[b] >= 0 || d > REACH) {
        F[k] = F[F.length - 1];
        F.pop();
        if (m === F.length) m = k;
        continue;
      }
      const v = d * (1 + 0.3 * n[i]);
      if (v < least) {
        least = v;
        m = k;
      }
    }
    if (m < 0) break;
    take(F[m][0], F[m][1]);
  }
  const rest = new Set();
  for (let b = 0; b < N; b++) if (to[b] < 0 && !TILES[b].void) rest.add(b);
  const near = (b) => ids.reduce((x, y) => (far(y, b) < far(x, b) ? y : x));
  while (rest.size) {
    // what is left: past the edge, unless it is closed in all around
    const part = new Set([rest.values().next().value]);
    let on = false; // it goes on in a part of the city that has not come in yet
    for (const a of part)
      for (const c of TILES[a].nb) {
        if (rest.has(c)) part.add(c);
        on ||= !!TILES[c].void;
      }
    for (const b of part) {
      rest.delete(b);
      if (part.size < 12 && !on && far(near(b), b) < REACH * 20) to[b] = near(b);
    }
  }
  return to;
}
export function geo(x, out = []) {
  // x = the extra streets that belong to this save, out = the ones past the edge that you have been to or hold
  const key = `${x.join()}|${out.join()}`;
  let g = GM.get(key);
  if (g) return g;
  if (out.length) {
    if (GM.size > 30) GM.clear();
    GM.set(key, (g = wider(geo(x), out)));
    return g;
  }
  const set = new Set([...TOWN.ids, ...x]),
    ids = [...set],
    nb = {},
    sec = {},
    near = (i, L) => L.reduce((a, b) => (far(i, b) < far(i, a) ? b : a));
  for (const i of ids) nb[i] = TILES[i].nb.filter((j) => set.has(j));
  for (const i of ids) if (!nb[i].length) (nb[i] = [near(i, TOWN.ids)]).forEach((j) => (nb[j] = [...nb[j], i]));
  const to = spread(ids);
  TILES.forEach((t, a) => {
    for (const b of t.nb)
      if (to[a] >= 0 && to[b] >= 0 && to[a] !== to[b])
        // land that touches is next door
        for (const [i, j] of [[to[a], to[b]], [to[b], to[a]]]) if (!nb[i].includes(j)) nb[i].push(j); // prettier-ignore
  });
  for (const i of ids) sec[i] = TOWN.district[i] ?? TOWN.district[near(i, TOWN.ids)];
  const used = new Set(),
    name = {};
  for (const i of ids) {
    const n = (TILES[i].farm ? [] : TILES[i].st || []).filter((q) => !/Ray Nelson/.test(q)).find((q) => !used.has(q)) || TOWN.name[i] || TILES[i].name;
    used.add(n);
    name[i] = n;
  }
  g = {
    ids,
    nb,
    sec,
    name,
    land: to,
    N: ids.length,
    need: Math.floor(ids.length / 2) + 1,
    S: TOWN.districts.map((d, k) => ({ k, name: d.name, mark: d.landmark, ids: ids.filter((i) => sec[i] === k) })),
  };
  GM.set(key, g);
  return g;
}
// ---------- the rest of town: every street past the 86 can be looked at, hit and held as well. OURS ----------
// It joins the map the moment you tap it, under the gang that runs that part of town. It pays like any other street, and once you know the streets round it, it can be lost like any other.
// It does not count for winning the town, so that stays the same race for everybody, however far you wander.
const cells = (t) => (t.room ??= t.g.reduce((a, g) => a + g[7].split('1').length - 1, 0)),
  fit = (i) => !TILES[i].void && (TILES[i].n >= 4 || TILES[i].farm) && cells(TILES[i]) >= 14; // houses, and room for a base
function belongs(b) {
  // the street a block out there goes with: itself, or the closest one with room for a base
  if (fit(b)) return b;
  const seen = new Set([b]),
    near = (L) => L.reduce((x, y) => (x < 0 || far(y, b) < far(x, b) ? y : x), -1);
  for (let ring = [b], n = 0; n < 6 && ring.length; n++) {
    ring = [...new Set(ring.flatMap((a) => TILES[a].nb))].filter((c) => !seen.has(c) && !TILES[c].void);
    ring.forEach((c) => seen.add(c));
    const i = near(ring.filter(fit));
    if (i >= 0) return i;
  }
  return near([...TILES.keys()].filter(fit));
}
function wider(g0, out) {
  const g = { ...g0, ids: [...g0.ids, ...out], nb: { ...g0.nb }, sec: { ...g0.sec }, name: { ...g0.name }, land: g0.land.slice() },
    used = new Set(Object.values(g.name)),
    near = (i, L) => L.reduce((a, b) => (far(i, b) < far(i, a) ? b : a)),
    tie = (i, j) => {
      for (const [a, b] of [[i, j], [j, i]]) if (!g.nb[a].includes(b)) g.nb[a] = [...g.nb[a], b]; // prettier-ignore
    };
  for (const i of out) {
    g.land[i] = i;
    g.nb[i] = [];
    const seen = new Set([i]);
    for (let ring = [i], n = 0; n < 6 && ring.length; n++) {
      ring = [...new Set(ring.flatMap((a) => TILES[a].nb))].filter((c) => !seen.has(c) && !TILES[c].void && g.land[c] < 0 && !fit(c));
      ring.forEach((c) => (seen.add(c), belongs(c) === i && (g.land[c] = i)));
    }
  }
  for (const i of out) {
    TILES.forEach((t, a) => g.land[a] === i && t.nb.forEach((b) => g.land[b] >= 0 && g.land[b] !== i && tie(i, g.land[b])));
    g.sec[i] = g0.sec[near(i, TOWN.ids)];
    const n = (TILES[i].farm ? [] : TILES[i].st || []).find((q) => !used.has(q)) || TILES[i].name;
    used.add(n);
    g.name[i] = n;
  }
  return g;
}
export const closest = (x, y) => TILES.reduce((a, t, i) => ((i = t.void ? [1e9, -1] : [Math.hypot(t.c[0] / 10 - x, t.c[1] / 10 - y), i]), i[0] < a[0] ? i : a), [1e9, -1])[1]; // the block whose middle is closest
export const isOut = (s, i) => !!s.L.out && s.L.out.includes(i);
export function annex(s, b) {
  // the street under a block anywhere in town. Past the edge it joins the map here. -1: that part of town is still coming in
  const L = s.L,
    g = G(s);
  if (TILES[b].void) return -1;
  if (g.land[b] >= 0) return g.land[b];
  let i = belongs(b);
  if (i < 0) return -1;
  if (g.land[i] >= 0) return g.land[i];
  const keep = (j) => !L.own[j][0] || L.back[j] !== undefined || pushOn(L, j) || front(s, j); // the ones you only looked at are forgotten again
  for (const j of (L.out || []).filter((j) => !keep(j))) {
    delete L.own[j];
    delete L.lv[j];
    delete L.help[j];
  }
  L.out = [...(L.out || []).filter((j) => L.own[j]), i];
  const km = far(i, s.home) / 1e4,
    hi = s.test ? 6 : clamp(L.h0 + 3, 1, 6);
  L.own[i] = [1 + Math.floor(roll(11, TILES[i].s, 3) * 3), 0, 0, 0];
  L.lv[i] = clamp(Math.round(1.5 + km / 3.5 + roll(11, i, 4) * 2), 1, hi);
  L.rev++;
  return i;
}
export const G = (s) => geo(s.L.x, s.L.out);
export const land = (s) => G(s).land; // block -> its street
const hops = (g, a) => {
  const D = { [a]: 0 },
    q = [a];
  for (const x of q)
    for (const y of g.nb[x])
      if (D[y] === undefined) {
        D[y] = D[x] + 1;
        q.push(y);
      }
  return D;
};
const roll = (seed, h, n) => {
  // the same season always rolls the same numbers
  let a = (seed ^ Math.imul(h + 1, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- a new season ----------
// own[i] = [who, member, hour it was taken, extra strength]: who 0 = your squad, 1 to 3 = Dozer, Nikki and Duke
export function begin(s, now, seed) {
  const old = s.L || {},
    x = old.home === s.home ? old.x : [];
  if (!x.length) {
    const set = new Set(TOWN.ids);
    for (const i of [s.home, ...s.took]) for (const j of chain(i, set)) (set.add(j), x.push(j));
  }
  const g = geo(x),
    D = hops(g, s.home),
    sd = (seed ?? Math.floor(now / 1000)) >>> 0,
    homes = [s.home],
    marks = new Set(g.S.map((q) => q.mark)),
    spread = (n) => {
      // someone far from everyone who is already placed, in a sector of their own
      const H = homes.map((h) => hops(g, h)),
        ok = g.ids.filter((i) => !marks.has(i) && g.nb[i].length > 2 && !homes.some((h) => g.sec[h] === g.sec[i]));
      return ok.sort(
        (a, b) => Math.min(...H.map((q) => q[b])) + roll(sd, b, n) * 1.5 - (Math.min(...H.map((q) => q[a])) + roll(sd, a, n) * 1.5),
      )[0];
    };
  for (let n = 0; n < 6; n++) homes.push(spread(n));
  const squad = [{ id: 'me', name: 'You', home: s.home }, ...LOCALS.map((m, n) => ({ ...m, bot: { ...m.bot }, home: homes[n + 1] }))],
    B = homes.slice(4).map((h) => hops(g, h)),
    own = {};
  for (const i of g.ids) {
    const c = B.map((q, n) => q[i] + roll(sd, i, 20 + n) * 1.2);
    own[i] = [1 + c.indexOf(Math.min(...c)), 0, 0, 0];
  }
  squad.forEach((m, n) => {
    own[m.home] = [0, n, 0, 3];
    if (n) {
      const j = g.nb[m.home].find((i) => own[i][0] && !marks.has(i));
      if (j !== undefined) own[j] = [0, n, 0, 1];
    }
  });
  if (!old.v) for (const i of s.took) if (own[i][0] || i === s.home) own[i] = [0, 0, 0, 1]; // streets an older save already holds stay yours
  const h = hq(s),
    lo = s.test ? 1 : clamp(h - 1, 1, 6),
    hi = s.test ? 6 : clamp(h + 3, 1, 6),
    order = [...g.ids].sort((a, b) => D[a] - D[b] || a - b),
    lv = {};
  const soft = lo < 2 && !s.test ? OURS.soft : 0; // a newcomer's first streets have one gun and no walls, after that it goes up a step at a time
  order.forEach((i, n) => {
    const l = !soft ? lo + Math.floor((n / order.length) * (hi - lo + 1)) : n < soft ? 1 : 2 + Math.floor(((n - soft) / (order.length - soft)) * (hi - 1));
    lv[i] = clamp(l + (marks.has(i) ? 1 : 0), 1, 6);
  }); // easy next door, harder the farther you go, and a sector's landmark street is a level up
  s.L = {
    v: 1,
    n: (old.n || 0) + 1,
    seed: sd,
    at: now,
    h: 0,
    home: s.home,
    x,
    h0: h,
    own,
    lv,
    squad,
    push: [], // gangs moving in: { i, g, to } to = the hour it is settled
    inf: OURS.start,
    perk: { pay: 0, dig: 0, word: 0 },
    help: {}, // street -> hour until which it is a level weaker
    go: null, // the sector the squad is pushing: { k, to }
    back: {}, // streets you lost -> hour, so taking them back pays double
    bank: 0,
    act: 0,
    best: 0,
    half: -1,
    log: [],
    seen: 0,
    past: old.past || [],
    rev: (old.rev || 0) + 1,
  };
  sync(s);
  return s.L;
}
export const ensure = (s, now) => {
  if (TOWN && s.home >= 0) around(s.home);
  return TOWN && s.home >= 0 && (!s.L || s.L.v !== 1 || s.L.home !== s.home) ? begin(s, now) : s.L;
};
const sync = (s) => {
  s.took = mine(s).filter((i) => i !== s.home);
};

// ---------- reading the town ----------
export const mine = (s, by = 0) =>
  Object.keys(s.L.own)
    .filter((i) => !s.L.own[i][0] && s.L.own[i][1] === by)
    .map(Number);
export const held = (s, o = 0) =>
  Object.keys(s.L.own)
    .filter((i) => s.L.own[i][0] === o)
    .map(Number);
export const count = (s, o = 0) => held(s, o).filter((i) => !isOut(s, i)).length; // for winning the town only the streets it started with count
export const pushOn = (L, i) => L.push.find((p) => p.i === i);
const isHome = (L, i) => L.squad.some((m) => m.home === i);
export const grip = (L, i) => (isHome(L, i) ? 3 : Math.min(3, 1 + Math.floor((L.h - L.own[i][2]) / 24) + L.own[i][3])); // 1 to 3: a street settles in, one step a day
export const day = (L) => Math.floor(L.h / 24) + 1;
export function lvl(s, i) {
  // gangs dig in every five days, but never faster than your own house grows
  const L = s.L,
    up = Math.min(Math.floor(L.h / 120), Math.max(0, hq(s) - L.h0));
  return clamp(L.lv[i] + up - ((L.help[i] || 0) > L.h ? 1 : 0), 1, 6);
}
const SM = new WeakMap();
function third(s, i) {
  // where street i stands among the streets of its level, from your home outwards: 0, 1 or 2
  const L = s.L;
  if (isOut(s, i)) return Math.floor(roll(13, i, 5) * 3);
  let m = SM.get(L);
  if (!m || m.home !== s.home) {
    const g = G(s),
      D = hops(g, s.home),
      at = {};
    m = { home: s.home };
    for (let l = 1; l <= 6; l++) {
      const I = g.ids.filter((q) => !isOut(s, q) && L.lv[q] === l).sort((a, b) => D[a] - D[b] || a - b);
      I.forEach((q, n) => (at[q] = Math.floor((3 * n) / I.length)));
    }
    m.at = at;
    SM.set(L, m);
  }
  return m.at[i] ?? 2;
}
export function steps(s, i) {
  // the same with the two steps before every level (rules.js, rival): 1, 1.33, 1.67, 2, 2.33 and so on
  const l = lvl(s, i);
  return l < 2 ? 1 : [+(l - 0.67).toFixed(2), +(l - 0.33).toFixed(2), l][third(s, i)];
}
export const front = (s, i) => G(s).nb[i].some((j) => !s.L.own[j][0] !== !s.L.own[i][0]);
export const sector = (s, k) => {
  const S = G(s).S[k],
    c = [0, 0, 0, 0];
  for (const i of S.ids) c[s.L.own[i][0]]++;
  const have = c[0],
    n = S.ids.length,
    most = Math.floor(n / 2) + 1,
    who = c.indexOf(Math.max(...c));
  return {
    ...S,
    c,
    n,
    have,
    most,
    lead: c[who] >= most ? who : -1,
    ours: have === n ? 2 : have >= most ? 1 : 0,
    bonus: OURS.sector * n,
    mates: s.L.squad.filter((m) => G(s).sec[m.home] === k),
  };
};
export const sectors = (s) => G(s).S.map((q) => sector(s, q.k));
const plain = (s) => 1 + s.L.perk.pay * 0.1 + Math.min(5, s.L.past.filter((p) => p.win).length) * OURS.title,
  boost = (s) => plain(s) * (HERE.far || 1) * (hook.pay ? hook.pay(s, s.L.at + s.L.h * HOUR) : 1);
export const streetPay = (s, i, k = boost(s)) => Math.round(OURS.pay * s.L.lv[i] * k);
export function pay(s, by = 0, k = boost(s)) {
  // an hour, in cash and the same in oil
  const own = mine(s, by)
      .filter((i) => i !== s.L.squad[by].home)
      .reduce((n, i) => n + streetPay(s, i, k), 0),
    bonus = Math.round(sectors(s).reduce((n, q) => n + q.bonus * q.ours, 0) * k);
  return { own, bonus, all: own + bonus };
}
export const left = (s, now) => Math.max(0, s.L.at + OURS.days * 24 * HOUR - (s.off ? Math.min(now, s.off.at) : now)) / 1000; // it stands still while you are away
export const under = (s) => s.L.h > 72 && count(s) < G(s).need * 0.7 * (s.L.h / (OURS.days * 24)); // well behind: the comeback bonus

// ---------- what happens ----------
const note = (s, k, o) => {
  s.L.log = [{ h: s.L.h, k, ...o }, ...s.L.log].slice(0, 80);
  s.L.rev++;
};
const earn = (s, n) => {
  const g = Math.round(n * (1 + s.L.perk.word * 0.1) * (under(s) ? 1.5 : 1));
  s.L.inf += g;
  return g;
};
// Everything a member does goes through here, so a real friend's result can be fed in the same way later
export function result(s, by, i, stars) {
  const L = s.L,
    [o] = L.own[i],
    p = pushOn(L, i),
    l = lvl(s, i),
    r = { by, i, stars, l, inf: 0 };
  if (!by) L.act = L.h;
  if (!o) {
    if (p && stars >= 2) {
      L.push.splice(L.push.indexOf(p), 1);
      L.own[i][3] = 3;
      r.saved = 1;
      r.inf = earn(s, OURS.infl[0]);
      note(s, 'saved', { i, by, g: p.g });
    }
    return r;
  }
  if (stars >= 2) {
    const again = L.back[i] !== undefined && L.h - L.back[i] < 72;
    delete L.back[i];
    delete L.help[i];
    L.own[i] = [0, by, L.h, 0];
    r.took = o;
    r.again = again;
    r.inf = earn(s, (OURS.infl[0] + OURS.infl[1] * l) * (again ? 2 : 1));
    note(s, 'took', { i, by, g: o, inf: r.inf });
  } else if (stars === 1) {
    L.help[i] = L.h + 24;
    r.worn = 1;
    r.inf = earn(s, 5);
    L.rev++;
  }
  const n = count(s);
  L.best = Math.max(L.best, n);
  if (n >= G(s).need) {
    if (L.half < 0) L.half = L.h;
  } else L.half = -1;
  return r;
}
function fall(s, i, g) {
  const L = s.L,
    by = L.own[i][1];
  L.own[i] = [g, 0, L.h, 0];
  if (!by) L.back[i] = L.h;
  for (const k of ['paid', 'beat']) if (s[k]) delete s[k][i]; // new people, new loot
  if (count(s) < G(s).need) L.half = -1;
  note(s, 'lost', { i, by, g });
}
const pick = (A, w, r) => {
  let t = A.reduce((n, a) => n + w(a), 0) * r;
  for (const a of A) if ((t -= w(a)) <= 0) return a;
  return A[A.length - 1];
};
function hour(s) {
  const L = s.L,
    g = G(s),
    R = (n) => roll(L.seed, L.h, n),
    H = ++L.h,
    pushed = L.go && L.go.to > H ? L.go.k : -1;
  L.bank = Math.min(OURS.bank * pay(s, 0, plain(s)).all, L.bank + pay(s).all); // a bad week in the patch never eats what is already waiting
  // your teammates work their own sector first
  const slow = under(s) ? 1.35 : count(s) > g.need * 0.8 ? 0.8 : 1;
  L.squad.forEach((m, n) => {
    if (!m.bot) return;
    const hot = pushed >= 0;
    if (R(10 + n) > (m.bot.rate * slow * (hot ? 2 : 1)) / 24) return;
    const O = mine(s, n),
      T = [...new Set(O.flatMap((i) => g.nb[i]))].filter((i) => L.own[i][0]),
      F = hot
        ? g.S[pushed].ids.filter((i) => L.own[i][0] && front(s, i))
        : T.filter((i) => g.sec[i] === g.sec[m.home]).length
          ? T.filter((i) => g.sec[i] === g.sec[m.home])
          : T;
    if (!F.length) return;
    const i = F.sort((a, b) => lvl(s, a) - lvl(s, b) || a - b)[Math.floor(R(20 + n) * Math.min(3, F.length))];
    result(s, n, i, R(30 + n) < m.bot.win ? 2 : R(40 + n) < 0.5 ? 1 : 0);
  });
  // the gangs push back, harder the more you hold
  const ours = held(s),
    away = H - L.act,
    lostToday = L.log.filter((e) => e.k === 'lost' && !e.by && H - e.h < 24).length,
    me = ours.filter((i) => !L.own[i][1] && i !== L.home),
    room = me.length < 3 ? 0 : Math.max(1, Math.floor(me.length * OURS.cut)) - lostToday - L.push.filter((p) => !L.own[p.i][1]).length;
  const at = L.at + H * HOUR,
    may = (i, o) => L.own[i][1] || !hook.may || hook.may(s, o, at), // a gang you have a truce with leaves your own streets alone
    keen = (i) => g.nb[i].filter((j) => L.own[j][0] && may(i, L.own[j][0]));
  if (R(1) < (OURS.gang[0] + OURS.gang[1] * ours.length) / 24) {
    const C = ours.filter(
      (i) =>
        !isHome(L, i) &&
        !pushOn(L, i) &&
        L.h - L.own[i][2] >= 8 &&
        front(s, i) &&
        keen(i).length &&
        (L.own[i][1] || (room > 0 && R(2) < (away > 72 ? 0.25 : away > 24 ? 0.5 : 1))),
    );
    if (C.length) {
      const i = pick(C, (i) => (4 - grip(L, i)) * (1 + g.nb[i].filter((j) => L.own[j][0]).length * 0.5), R(3)),
        A = keen(i),
        by = L.own[hook.want ? pick(A, (j) => hook.want(s, L.own[j][0], at), R(4)) : A[Math.floor(R(4) * A.length)]][0];
      L.push.push({ i, g: by, to: H + OURS.answer });
      note(s, 'push', { i, by: L.own[i][1], g: by });
    }
  }
  for (const p of L.push.filter((q) => q.to <= H)) {
    L.push.splice(L.push.indexOf(p), 1);
    const by = L.own[p.i][1],
      m = L.squad[by],
      stop = m.bot && roll(L.seed, H, 500 + p.i) < 0.45; // teammates answer about half of these themselves
    if (!stop && roll(L.seed, H, 100 + p.i) < OURS.lose[grip(L, p.i) - 1] - L.perk.dig * 0.1) fall(s, p.i, p.g);
    else {
      L.own[p.i][3] = Math.min(3, L.own[p.i][3] + 1);
      note(s, 'held', { i: p.i, by, g: p.g });
    }
  }
  if (R(5) < OURS.feud / 24) {
    // the gangs fight each other too, and the biggest one gets picked on
    const n = [0, 1, 2, 3].map((o) => held(s, o).length),
      war = (i, j) => (hook.feud ? hook.feud(s, L.own[j][0], L.own[i][0]) : 1), // two gangs in a pact leave each other alone, two in a feud do not
      F = (i) => g.nb[i].filter((j) => L.own[j][0] && L.own[j][0] !== L.own[i][0] && war(i, j) > 0),
      E = g.ids.filter((i) => L.own[i][0] && F(i).length);
    if (E.length) {
      const i = pick(E, (i) => n[L.own[i][0]] * (hook.feud ? Math.max(...F(i).map((j) => war(i, j))) : 1), R(6)),
        A = F(i),
        o = L.own[i][0],
        to = L.own[hook.feud ? pick(A, (j) => war(i, j), R(7)) : A[Math.floor(R(7) * A.length)]][0];
      L.own[i] = [to, 0, H, 0];
      if (s.paid) delete s.paid[i];
      if (s.beat) delete s.beat[i];
      note(s, 'feud', { i, g: to, o });
    }
  }
  if (H % 24 === 0) for (const q of sectors(s)) if (q.ours) earn(s, 5 * q.ours); // a sector keeps earning you a name
  if (L.half >= 0 && H - L.half >= OURS.hold) L.over = { win: 1, h: H };
  else if (H >= OURS.days * 24) {
    const n = [0, 1, 2, 3].map((o) => count(s, o));
    L.over = { win: L.half >= 0 ? 1 : 0, top: n[0] >= Math.max(...n) ? 1 : 0, h: H };
  }
  if (L.over) L.push.length = 0;
}
// ---------- what a deal or a betrayal can do to the town (called by plot.js) ----------
export function nearest(s, o) {
  // the streets of gang o (0 = yours, home left out), closest to your home first
  const D = hops(G(s), s.home);
  return Object.keys(s.L.own)
    .map(Number)
    .filter((i) => s.L.own[i][0] === o && (o || (!s.L.own[i][1] && i !== s.home)))
    .sort((a, b) => (D[a] ?? 99) - (D[b] ?? 99) || a - b);
}
export function hand(s, i, to, back) {
  // a street changes hands without a fight. to = 0 you, 1 to 3 a gang. back = it was taken from you, so taking it back pays double
  const L = s.L,
    w = L.own[i];
  if (!w || L.over || isHome(L, i) || (to ? w[0] === to : !w[0] && !w[1])) return false;
  const p = pushOn(L, i);
  if (p) L.push.splice(L.push.indexOf(p), 1);
  if (to) {
    const mineWas = !w[0] && !w[1];
    L.own[i] = [to, 0, L.h, 0];
    if (mineWas && back) L.back[i] = L.h;
    for (const k of ['paid', 'beat']) if (s[k]) delete s[k][i];
    if (!w[0]) note(s, 'lost', { i, by: w[1], g: to });
    else note(s, 'feud', { i, g: to, o: w[0] });
  } else {
    L.own[i] = [0, 0, L.h, 1];
    delete L.help[i];
    delete L.back[i];
    note(s, 'took', { i, by: 0, g: w[0], inf: 0 });
  }
  const n = count(s);
  L.best = Math.max(L.best, n);
  if (n < G(s).need) L.half = -1;
  else if (L.half < 0) L.half = L.h;
  sync(s);
  return true;
}
export function calm(s, i) {
  // the gang moving in on street i gives up without a fight, and the street digs in a bit
  const L = s.L,
    p = L && pushOn(L, i);
  if (!p) return false;
  L.push.splice(L.push.indexOf(p), 1);
  L.own[i][3] = Math.min(3, L.own[i][3] + 1);
  note(s, 'held', { i, by: L.own[i][1], g: p.g });
  return true;
}
export function moveIn(s, g, i) {
  // gang g moves in on one of your streets, right next to theirs if there is one. You have a day to throw them out. Returns the street, or -1
  const L = s.L;
  if (!L || L.over) return -1;
  const ok = (j) => !L.own[j][0] && !L.own[j][1] && !isHome(L, j) && !pushOn(L, j),
    A = i !== undefined ? [i].filter(ok) : mine(s).filter(ok),
    beside = A.filter((j) => G(s).nb[j].some((q) => L.own[q][0] === g)),
    F = beside.length ? beside : A;
  if (!F.length) return -1;
  const j = F.sort((a, b) => grip(L, a) - grip(L, b) || a - b)[0];
  L.push.push({ i: j, g, to: L.h + OURS.answer });
  note(s, 'push', { i: j, by: 0, g });
  return j;
}
export function wake(s, ms) {
  // you were away for this long and the town waited (away.js). Your streets kept paying, up to the day's worth that can lie there. Returns what they made
  const L = s.L;
  if (!L || L.over || !TOWN) return 0;
  const was = L.bank,
    n = pay(s, 0, plain(s)).all;
  L.bank = Math.max(was, Math.min(OURS.bank * n, was + (n * ms) / HOUR));
  L.at += ms;
  L.rev++;
  return L.bank - was;
}
export function tick(s, now) {
  // catches the town up, an hour at a time. True when something changed
  const L = ensure(s, now);
  if (!L || L.over) return false;
  const to = Math.min(OURS.days * 24, Math.floor((now - L.at) / HOUR)),
    was = L.rev,
    h = L.h;
  while (L.h < to && !L.over) hour(s);
  if (L.h !== h || L.rev !== was) {
    sync(s);
    L.rev++;
  }
  return L.h !== h;
}

// ---------- spending influence, together ----------
const buy = (s, c) => {
  if (!s.test && s.L.inf < c) return `You need ${c - s.L.inf} more influence. Taking streets earns it.`;
  s.L.inf = Math.max(0, s.L.inf - c);
  s.L.rev++;
  return '';
};
export function help(s, i) {
  const L = s.L,
    o = L.own[i][0],
    p = pushOn(L, i);
  if (o ? (L.help[i] || 0) > L.h : !p && grip(L, i) > 2) return o ? 'Your squad is on it already.' : 'That street is as strong as it gets.';
  if (o && lvl(s, i) < 2) return 'That street is as easy as they come. Just go.';
  const w = buy(s, OURS.help);
  if (w) return w;
  if (o) L.help[i] = L.h + 24;
  else {
    if (p) L.push.splice(L.push.indexOf(p), 1);
    L.own[i][3] = 3;
  }
  note(s, 'help', { i, by: 0, o });
  return '';
}
export function pushSector(s, k) {
  if (s.L.go && s.L.go.to > s.L.h) return 'Your squad is already on a push. One at a time.';
  const w = buy(s, OURS.push);
  if (w) return w;
  s.L.go = { k, to: s.L.h + 24 };
  note(s, 'go', { s: k });
  return '';
}
export function perk(s, k) {
  const n = s.L.perk[k];
  if (n > 2) return 'That one is as good as it gets.';
  const w = buy(s, OURS.perk[n]);
  if (w) return w;
  s.L.perk[k]++;
  note(s, 'perk', { p: k });
  return '';
}
export const due = (s) => ['cash', 'oil'].map((w) => Math.floor(s.L.bank) + ((s.L.ow && s.L.ow[w]) || 0)); // what waits for you: cash and oil
export function collect(s) {
  // street pay goes into your vault and tank; what does not fit waits, the cash and the oil each on their own
  const L = s.L,
    n = Math.floor(L.bank),
    got = { cash: 0, oil: 0 },
    O = L.ow || got,
    most = Math.ceil(OURS.bank * pay(s, 0, plain(s)).all);
  const fit = { cash: 0, oil: 0 };
  for (const w of ['cash', 'oil']) fit[w] = Math.floor(Math.max(0, Math.min(n + O[w], cap(s, w) - s[w])));
  if (!fit.cash && !fit.oil) return got; // both full: it all stays where it is
  L.ow = { cash: Math.min(most, n + O.cash - fit.cash), oil: Math.min(most, n + O.oil - fit.oil) };
  for (const w of ['cash', 'oil']) s[w] += got[w] = fit[w];
  L.bank -= n;
  return got;
}

// ---------- the end of a season ----------
export const prize = (s, w = s.L.over) =>
  Math.round(((w.win ? OURS.end.win : w.top ? OURS.end.top : OURS.end.some) * (200 * hq(s) + pay(s, 0, plain(s)).all)) / 100) * 100;
export function claim(s, now, seed) {
  // paid even when your vault is full, then a fresh town. Your base and your trophies stay
  const L = s.L,
    n = prize(s),
    was = L.over;
  s.cash += n;
  s.oil += n;
  L.past = [{ n: L.n, win: was.win, top: was.top || 0, best: L.best, day: Math.ceil(was.h / 24) }, ...L.past].slice(0, 24);
  s.took = [];
  s.paid = {};
  s.beat = {};
  begin(s, now, seed);
  return n;
}

// ---------- for the other screens ----------
export const target = (s, i) => {
  const p = pushOn(s.L, i),
    o = s.L.own[i] && s.L.own[i][0];
  return o || p ? { i, l: lvl(s, i), x: steps(s, i), o: p ? p.g : o, ...(p ? { def: 1 } : {}) } : null;
};
export const reachable = (s, i) => !!(pushOn(s.L, i) || (s.L.own[i] && s.L.own[i][0] && (front(s, i) || isOut(s, i)))); // far out of town you can go anywhere: nobody there is waiting for you
const NM = new WeakMap();
export function near(s) {
  // the streets you can go for: the ones a gang is moving in on, then your own front line, easy ones first
  const L = s.L,
    key = `${L.rev}|${L.h}|${hq(s)}|${s.test}`,
    old = NM.get(L);
  if (old && old.key === key) return old.v;
  const g = G(s),
    D = hops(g, s.home),
    by = (a, b) => a.x - b.x || D[a.i] - D[b.i] || a.i - b.i,
    my = new Set(mine(s)),
    P = L.push
      .filter((p) => !L.own[p.i][1])
      .map((p) => target(s, p.i))
      .sort((a, b) => a.l - b.l), // a teammate's trouble is on the town map
    F = g.ids.filter((i) => L.own[i][0] && (!isOut(s, i) || front(s, i))).map((i) => target(s, i)),
    A = F.filter((q) => g.nb[q.i].some((j) => my.has(j)))
      .sort((a, b) => D[a.i] - D[b.i] || a.l - b.l)
      .slice(0, 12)
      .sort(by),
    rest = F.filter((q) => !A.includes(q)),
    M = rest.filter((q) => front(s, q.i)).sort((a, b) => D[a.i] - D[b.i] || by(a, b)),
    v = [...P.slice(0, 3), ...A];
  for (const q of M) if (v.length < 6) v.push(q);
  if (s.test) {
    const X = [];
    for (let l = 1; l < 7; l++) if (!v.some((q) => q.l === l)) X.push(...rest.filter((q) => q.l === l && !v.includes(q)).slice(0, 1));
    for (const q of [...M, ...rest.sort((a, b) => D[a.i] - D[b.i])])
      if (v.length + X.length < 18 && !X.includes(q) && !v.includes(q)) X.push(q);
    v.push(...X.slice(0, 18 - Math.min(18, v.length)));
    const n = Math.min(3, P.length);
    v.splice(n, v.length, ...v.slice(n).sort(by)); // while testing every level is always on the list
  }
  NM.set(L, { key, v });
  return v;
}
export function street(s, i) {
  if (!s.L || !TOWN) return '';
  const g = G(s),
    n = g.name[i];
  if (i === s.home) return s.st || n || '';
  if (!n || n !== s.st) return n || '';
  // another part of your own street: the next name on its list, or which way it lies from you
  const o = (TILES[i].st || []).find((q) => q !== n && !Object.values(g.name).includes(q)),
    dx = TILES[i].c[0] - TILES[s.home].c[0],
    dy = TILES[i].c[1] - TILES[s.home].c[1];
  return o || `${n}, ${Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'north' : 'south'} end`;
}
export function after(s, i, stars) {
  // call right after settle(): what this raid did for the town, as short facts for the end screen
  if (!s.L || !s.L.own[i] || s.L.over) {
    if (s.L) sync(s);
    return null;
  }
  const L = s.L,
    k = G(s).sec[i],
    b0 = sector(s, k),
    p0 = pay(s).all,
    r = result(s, 0, i, stars),
    b = sector(s, k),
    p = pay(s).all,
    n = count(s),
    need = G(s).need,
    F = [];
  sync(s);
  if (r.took) F.push(['took', r.again ? 'You took it back. That pays double influence.' : 'This street is yours now.']);
  if (r.saved)
    F.push([
      'saved',
      L.own[i][1] ? `You saved it for ${L.squad[L.own[i][1]].name}.` : 'You threw them out. The street is safe and dug in.',
    ]);
  if (r.worn) F.push(['worn', 'They are shaken: this street is one level weaker for a day.']);
  if (p > p0) F.push(['pay', `+${p - p0} cash and oil an hour`]);
  if (b.ours > b0.ours) F.push(['sector', `Your squad holds ${b.ours > 1 ? 'all' : 'most'} of ${b.name}. Everyone gets paid more.`]);
  if (r.inf) F.push(['inf', `+${r.inf} influence for the squad`]);
  return {
    facts: F.map(([k, t]) => ({ k, t })),
    took: !!r.took,
    saved: !!r.saved,
    worn: !!r.worn,
    again: !!r.again,
    pay: p - p0,
    payAll: p,
    inf: r.inf,
    infAll: L.inf,
    sector: {
      k,
      name: b.name,
      have: b.have,
      was: b0.have,
      n: b.n,
      most: b.most,
      pct: Math.round((100 * b.have) / b.n),
      ours: b.ours,
      bonus: b.bonus,
    },
    town: { have: n, need, n: G(s).N, pct: Math.round((100 * n) / G(s).N) },
  };
}
export function next(s) {
  // one thing to do, always
  const L = s.L,
    T = (i) => target(s, i);
  if (L.over) return { k: 'over' };
  const P = [...L.push].sort((a, b) => a.to - b.to),
    my = P.find((p) => !L.own[p.i][1]);
  if (my) return { k: 'save', i: my.i, q: T(my.i), h: my.to - L.h, by: 0, g: my.g };
  const A = near(s).filter((q) => !q.def && reachable(s, q.i)),
    S = sectors(s).filter((q) => !q.ours && q.have + 1 >= q.most && q.have);
  for (const q of S) {
    const t = A.filter((a) => G(s).sec[a.i] === q.k && a.l <= hq(s) + 1)[0];
    if (t) return { k: 'sector', i: t.i, q: t, s: q.k };
  }
  if (A.length && A[0].l <= hq(s)) return { k: 'take', i: A[0].i, q: A[0] };
  if (P.length) return { k: 'save', i: P[0].i, q: T(P[0].i), h: P[0].to - L.h, by: L.own[P[0].i][1], g: P[0].g };
  return A.length ? { k: 'take', i: A[0].i, q: A[0] } : { k: 'done' };
}
export function asks(s) {
  // what your teammates would spend influence on
  const L = s.L,
    o = [];
  for (const p of L.push) if (L.own[p.i][1]) o.push({ by: L.own[p.i][1], k: 'help', i: p.i, h: p.to - L.h });
  if (!(L.go && L.go.to > L.h)) {
    const S = sectors(s)
      .filter((q) => !q.ours && q.have && q.mates.some((m) => m.bot))
      .sort((a, b) => a.most - a.have - (b.most - b.have))[0];
    if (S) o.push({ by: L.squad.indexOf(S.mates.find((m) => m.bot)), k: 'push', s: S.k });
  }
  return o.slice(0, 3);
}

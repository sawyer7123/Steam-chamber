// The rules, with no screen in them. Numbers come from clash.js; the few marked OURS are not in that data.
import { B, COUNT, T } from './clash.js';
import { DECO } from './deco.js';
import { FAR, GUN, RANGE, TRAP, arm, fire, guard, setTraps, spotOf, topAt, trapSpots, versus, wheels } from './guns.js';
export { B, COUNT, T, DECO, FAR, GUN, RANGE, TRAP, guard, spotOf, trapSpots, versus, wheels };
export const NAME = {
  hq: 'Your house',
  shop: 'Corner store',
  pump: 'Pumpjack',
  vault: 'Cash vault',
  tank: 'Oil tank',
  yard: 'Camp',
  barracks: 'Armoury',
  cannon: 'Cannon',
  tower: 'Lookout tower',
  coil: 'Mortar',
  mg: 'Machine gun nest',
  hid: 'Hidden gun',
  mine: 'Buried charge',
  spikes: 'Spike pit',
  hut: 'Builder’s cabin',
  ...Object.fromEntries(Object.entries(DECO).map(([k, d]) => [k, d[0]])),
};
export const SAY = {
  hq: 'The heart of your street. Every level opens more buildings. If it falls in a raid, that is a star for the other side.',
  shop: 'Makes cash all the time, even when you are away. Tap it to collect.',
  pump: 'Pumps oil all the time, even when you are away. Tap it to collect.',
  vault: 'Lets you hold more cash.',
  tank: 'Lets you hold more oil.',
  yard: 'Where your crew hangs out. More room means a bigger crew.',
  barracks: 'Arms your neighbours. A new fighter at every level from 2 to 8, and better gear at levels 5 and 7.',
  cannon: 'Fires heavy shells at one raider at a time. Armour does not help them. It cannot aim up.',
  tower: 'Shoots farther than anyone, at people, trucks and anything that flies. Weak against armour.',
  coil: 'Lobs shells that hurt a whole group. Cannot hit anyone right beside it, or anything that flies.',
  mg: 'Sprays bullets at anyone who gets close, on the ground or in the air. Armoured trucks hardly feel it.',
  hid: 'Looks like an empty yard until someone gets close or half your street is gone. Then it comes up out of the ground.',
  mine: 'Raiders cannot see it. It goes off under the first bunch to walk over it. Ready again for the next raid.',
  spikes: 'Raiders cannot see it. Trucks and quads drive in and do not come out. Ready again for the next raid.',
  hut: 'Raiders have to knock it down to wreck everything, and stop to do it. Good cover for what matters.',
  ...Object.fromEntries(Object.entries(DECO).map(([k, d]) => [k, `${d[1]} Raiders leave it alone.`])),
};
export const ORDER = [
  'shop',
  'pump',
  'vault',
  'tank',
  'yard',
  'barracks',
  'hut',
  ...Object.keys(DECO),
  'cannon',
  'tower',
  'coil',
  'mg',
  'hid',
  'mine',
  'spikes',
  'hq',
];
// Locals who took up arms. Each town has its own crew names; the three names follow the armoury: levels 1-2, 3-4, 5 and up.
export const TOWN = {
  lloyd: {
    goon: ['Block Watch', 'Home Guard', 'Infantry'],
    sparky: ['Deer Hunter', 'Marksman', 'Sniper'],
    ice: ['Farm Truck', 'Armoured Truck', 'Tank'],
    wb: ['Stump Blaster', 'Seismic Blaster', 'Combat Engineer'],
    pirate: ['Quad Scout', 'Armed Quad', 'Strike Quad'],
    drone: ['Spray Drone', 'Armed Drone', 'Strike Drone'],
    rocket: ['Pipe Launcher', 'Rocket Crew', 'Missile Team'],
    medic: ['First Aider', 'Field Medic', 'Combat Medic'],
  },
};
export const CREW = {
  goon: {
    say: 'Neighbours with shotguns. They have to get close, but you can bring a lot of them.',
    cost: 25,
    secs: 20,
    squad: 5,
    col: '#e23d3d',
  },
  sparky: {
    say: 'Shoots a rifle from far behind everyone else, right over walls. They have very little health, so keep them back.',
    cost: 50,
    secs: 25,
    squad: 5,
    col: '#ff9a2e',
  },
  ice: {
    say: 'Slow and tough. Bullets bounce off it, but shells do not. Goes for the guns first, so send it in front.',
    cost: 250,
    secs: 120,
    squad: 1,
    col: '#a8563c',
    rig: 1,
  },
  wb: {
    say: 'Carries a powder keg to the nearest wall and blows a hole in it for everyone else. One use each. If there is no wall, any building will do.',
    cost: 100,
    secs: 60,
    squad: 2,
    col: '#b6e01a',
  },
  pirate: {
    say: 'The fastest you have, and paper thin. Goes straight for the cash and oil and hits it twice as hard.',
    cost: 25,
    secs: 30,
    squad: 5,
    col: '#3fae5a',
    rig: 2,
  },
  drone: {
    say: 'Flies over walls and houses. Cannons and mortars cannot touch it, but anything that shoots bullets can.',
    cost: 100,
    secs: 45,
    squad: 3,
    col: '#25b7c9',
    rig: 3,
  },
  rocket: {
    say: 'Heavy damage, and the blast hurts everything close to it. Fragile and slow, so keep them behind the trucks.',
    cost: 300,
    secs: 90,
    squad: 2,
    col: '#8d5be0',
  },
  medic: {
    say: 'Never shoots. Stays behind the crew and patches up everyone close by. Cannot fix drones.',
    cost: 300,
    secs: 120,
    squad: 1,
    col: '#e9e4d8',
  },
};
export const tier = (l) => (l >= 5 ? 2 : l >= 3 ? 1 : 0),
  GEAR = ['Hunting gear', 'Militia gear', 'Army gear'],
  kit = (l) => (l >= 7 ? 2 : l >= 5 ? 1 : 0),
  KITS = [1, 5, 7]; // tier goes by house level, kit by armoury level: Clash gives fighters their 2nd level at house 3 and their 3rd at house 5
const UP = {
  goon: [
    [45, 9],
    [54, 12],
    [65, 15],
  ],
  sparky: [
    [22, 8],
    [26, 10],
    [29, 13],
  ],
  ice: [
    [400, 12],
    [500, 15],
    [600, 20],
  ],
  wb: [
    [20, 10],
    [24, 20],
    [29, 25],
  ],
  pirate: [
    [25, 11],
    [30, 14],
    [36, 19],
  ],
  drone: [
    [36, 11],
    [42, 13],
    [48, 15],
  ], // OURS: Clash's Minion has 58, 63, 68 health and does 38, 41, 44, much later on
  rocket: [
    [75, 50],
    [90, 70],
    [108, 90],
  ], // Clash's Wizard
  medic: [
    [60, 9],
    [75, 12],
    [95, 15],
  ], // healing a second. OURS: Clash's Healer (500 health, heals 36, 48, 60, takes 14 room) cut down to somebody on foot
}; // health and damage a second at each, from the wiki
export const HP = (k, g) => UP[k][g][0],
  HIT = (k, g) => UP[k][g][1];
export const gear = (s) => kit(bar(s)),
  crewName = (s, k) => TOWN.lloyd[k][gear(s)];
export const RATE = [200, 400, 600, 800, 1000, 1300, 1600, 1900, 2200, 2800],
  HOLD = [1500, 3000, 6000, 12000, 25000, 45000, 100000, 225000, 450000, 850000],
  ROOM = [20, 30, 35, 40, 45, 50]; // all checked on the Clash wiki, Dec 31
export const FILL = [1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000, 75000, 100000],
  HOME = [1000, 2500, 10000, 50000, 100000, 300000]; // what a store or pump holds before it stops, and what your house itself holds
// Walls are Clash's, laid out by compound.js. How many pieces and which level your house allows, health, and price of one piece
export const WALLS = [0, 25, 50, 75, 100, 125],
  WTOP = [0, 2, 3, 4, 5, 6],
  WHP = [100, 200, 400, 800, 1200, 1800],
  WPAY = [0, 1000, 5000, 10000, 20000, 30000],
  WNAME = ['Log posts', 'Field stone', 'Concrete blocks', 'Riveted steel', 'Gold plate', 'Purple armour'];
export const hqi = (s) => Math.min(6, hq(s)) - 1,
  wtop = (s) => (s.test ? 6 : WTOP[hqi(s)]);
export const none = () => Object.fromEntries(Object.keys(CREW).map((k) => [k, 0]));
export const fresh = (at) => ({
  v: 1,
  t: at,
  home: -1,
  cash: 750,
  oil: 750,
  b: [],
  crew: none(),
  q: [],
  took: [],
  beat: {},
  step: 0,
  id: 1,
  test: false,
});
export const plus = (b) => 1 + (b.bo ? b.bo.v / 100 : 0), // a building on a bonus lot (compound.js): makes more, holds more or shoots farther
  reach = (b) => (RANGE[b.k] || 0) * plus(b);
export const row = (k, l) => B[k].L[l - 1];
export const hq = (s) => (s.b.find((b) => b.k === 'hq') || { l: 1 }).l;
export const cap = (s, w) =>
  HOME[hqi(s)] +
  s.b.filter((b) => b.k === (w === 'cash' ? 'vault' : 'tank')).reduce((n, b) => n + Math.round((HOLD[b.l - 1] || 0) * plus(b)), 0);
const camps = (s) => s.b.filter((b) => b.k === 'yard').reduce((n, b) => n + (ROOM[b.l - 1] || 0), 0);
export const room = (s) => (s.test ? Math.max(camps(s), COUNT[6].yard * ROOM[5]) : camps(s)); // testing: room for the biggest crew there is, camp or no camp
export const fullCrew = (l) => {
  const m = COUNT[Math.min(6, l)].yard * ROOM[Math.min(5, l - 1)],
    n = (p, k, low = 0) => Math.max(low, Math.floor((m * p) / T[k].room)),
    a = {
      goon: 0,
      sparky: n(0.17, 'sparky'),
      ice: n(0.24, 'ice', 1),
      wb: l > 1 ? n(0.08, 'wb', 1) : 0,
      pirate: n(0.08, 'pirate'),
      drone: n(0.1, 'drone', 1),
      rocket: n(0.13, 'rocket', l > 1 ? 1 : 0),
      medic: n(0.06, 'medic', l > 1 ? 1 : 0),
    };
  a.goon = m - Object.keys(a).reduce((q, k) => q + a[k] * T[k].room, 0);
  return a;
}; // OURS: a full mixed crew for a street of this level
export const used = (s) => Object.keys(s.crew).reduce((n, k) => n + s.crew[k] * T[k].room, 0) + s.q.reduce((n, k) => n + T[k].room, 0);
export const bar = (s) => Math.max(0, ...s.b.filter((b) => b.k === 'barracks').map((b) => b.l));
export const rate = (b) => (b.l ? Math.round(RATE[b.l - 1] * plus(b)) : 0);
export const full = (b) => (b.l ? Math.round(FILL[b.l - 1] * plus(b)) : 0); // then it waits for you
export const count = (s, k) => s.b.filter((b) => b.k === k).length;
export const builders = (s) => 2 - s.b.filter((b) => b.end).length;
const pay = (s, w, n) => {
  if (s.test) return true;
  if (s[w] < n) return false;
  s[w] -= n;
  return true;
};
const add = (s, w, n) => {
  const g = Math.max(0, Math.min(n, cap(s, w) - s[w]));
  s[w] += g;
  return g;
};
export function tick(s, now) {
  // catches up on everything since last time
  const dt = Math.max(0, now - s.t) / 1000;
  for (const b of s.b) {
    if (b.k === 'shop' || b.k === 'pump') {
      const from = b.end && !b.l ? 0 : dt;
      b.got = Math.min(full(b), (b.got || 0) + (rate(b) * from) / 3600);
    }
    if (b.end && (b.end <= now || s.test)) {
      b.l++;
      b.end = 0;
    }
  }
  s.p = (s.p || 0) + dt;
  while (s.q.length) {
    const n = s.test ? 0 : CREW[s.q[0]].secs / Math.max(1, count(s, 'barracks'));
    if (s.p < n) break;
    s.p -= n;
    s.crew[s.q.shift()]++;
  }
  if (!s.q.length) s.p = 0;
  s.t = Math.max(now, s.t);
}
export function why(s, k, b) {
  // what stops this build or upgrade, or ''
  const l = b ? b.l + 1 : 1,
    r = row(k, l);
  if (s.test) return !r ? 'That is the top level.' : !b && count(s, k) >= COUNT[6][k] ? 'That is as many as the biggest house allows.' : '';
  if (b && b.end) return 'Still being built.';
  if (!r) return 'That is as far as it goes for now.';
  if (!b && count(s, k) >= COUNT[Math.min(6, hq(s))][k]) return 'Upgrade your house to build more.';
  if (k !== 'hq' && r[4] > hq(s)) return `Needs your house at level ${r[4]}.`;
  if (builders(s) < 1) return 'Both builders are busy.';
  const w = B[k].pay;
  if (!s.test && s[w] < r[0])
    return r[0] > cap(s, w)
      ? `Needs a bigger ${w === 'cash' ? 'cash vault' : 'oil tank'}.`
      : `You need ${Math.ceil(r[0] - s[w]).toLocaleString()} more ${w}.`;
  return '';
}
export function build(s, k, lot, now) {
  if (why(s, k)) return null;
  const r = row(k, 1);
  pay(s, B[k].pay, r[0]);
  const b = { id: s.id++, k, l: 0, lot, end: now + r[1] * 1000, from: now, got: 0 };
  s.b.push(b);
  tick(s, now);
  return b;
}
export function upgrade(s, b, now) {
  if (why(s, b.k, b)) return false;
  const r = row(b.k, b.l + 1);
  pay(s, B[b.k].pay, r[0]);
  b.from = now;
  b.end = now + r[1] * 1000;
  tick(s, now);
  return true;
}
export function collect(s, b) {
  const g = Math.floor(add(s, b.k === 'shop' ? 'cash' : 'oil', b.got));
  b.got -= g;
  return g;
}
// Fighters cost nothing and are ready at once, and they are all back after every raid: Clash dropped the cost in 2022 and the wait in 2025
export function hire(s, k, n = 1) {
  if (n < 0) {
    s.crew[k] = Math.max(0, s.crew[k] + n);
    return '';
  }
  if (!s.test && T[k].need > bar(s)) return `Needs your armoury at level ${T[k].need}.`;
  if (used(s) + T[k].room > room(s)) return 'Your camp is full. Take someone out, or upgrade the camp.';
  s.crew[k] += Math.min(n, Math.floor((room(s) - used(s)) / T[k].room));
  return '';
}
export const needHouse = (s, k) => {
  for (let h = 1; h <= 6; h++) if (COUNT[h][k] > count(s, k)) return h;
  return 0;
};

// ---------- rival streets ----------
const rnd = (i, n) => {
  const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5;
  return v - Math.floor(v);
};
export const BOSS = ['Dozer', 'Nikki', 'Duke'];
export function rival(i, l) {
  // the same street always has the same base
  const L = [{ k: 'hq', l }],
    C = COUNT[l];
  for (const k of ORDER)
    if (k !== 'hq' && !TRAP[k]) {
      const top = B[k].L.filter((r) => r[4] <= l).length;
      for (let n = 0; n < C[k]; n++) if (top) L.push({ k, l: Math.max(1, top - Math.floor(rnd(i, L.length) * 2)) });
    }
  const w = (b) => (RANGE[b.k] ? 2 : DECO[b.k] ? 0 : 1),
    D = L.slice(1).sort((a, b) => w(b) - w(a) || rnd(i, a.l) - 0.5); // guns nearest the house, decorations on the outside
  return [L[0], ...D].map((b, n) => ({ ...b, lot: n }));
}
const trapsAt = (h) => Object.fromEntries(Object.keys(TRAP).map((k) => [k, { n: COUNT[Math.min(6, h)][k], l: Math.max(1, topAt(k, h)) }]));
export const trapped = (i, l, L) => [...L, ...setTraps(L, trapsAt(l), (n) => rnd(i, n + 90))]; // a rival's buildings where they stand, with the traps round them
const LT = {};
export const loot = (l) => {
  if (!LT[l]) {
    const C = COUNT[l],
      top = (k) => B[k].L.filter((r) => r[4] <= l).length;
    const n = (v, m) =>
      Math.round((Math.min(200000, (HOME[l - 1] + C[v] * HOLD[top(v) - 1]) * 0.5 * 0.2) + C[m] * FILL[top(m) - 1] * 0.3 * 0.5) / 50) * 50;
    LT[l] = { cash: n('vault', 'shop'), oil: n('tank', 'pump') };
  }
  return LT[l];
}; // Clash: a fifth of what they store (200,000 at most) and half of what is waiting in their stores and pumps. OURS: they are half full and a third full

export const extra = (l, b) => {
  // OURS: a rival's store, pump, vault or tank on a bonus lot keeps something on top, half its bonus as a share of what the street holds
  const w = { shop: 'cash', vault: 'cash', pump: 'oil', tank: 'oil' }[b.k];
  return w && b.bo ? { w, n: Math.round((loot(l)[w] * b.bo.v) / 200 / 10) * 10 } : null;
};
export const extras = (l, L, done = []) => {
  const o = { cash: 0, oil: 0 };
  L.forEach((b, n) => {
    const e = !done.includes(n) && extra(l, b);
    if (e) o[e.w] += e.n;
  });
  return o;
};
export function lone(k, l) {
  // a small base to practise on: one gun, a house and something to grab. A trap comes with a cannon to run at
  if (TRAP[k]) {
    const L = lone('cannon', topAt('cannon', row(k, l)[4]));
    return [...L, ...[1, 0, 3].slice(0, k === 'mine' ? 3 : 2).map((n) => ({ k, l, lot: FAR + n * 2 }))];
  }
  const h = Math.max(1, row(k, l)[4]),
    top = (q) => Math.max(1, B[q].L.filter((r) => r[4] <= h).length);
  return [
    { k: 'hq', l: h },
    { k, l },
    { k: 'shop', l: top('shop') },
    { k: 'vault', l: top('vault') },
  ].map((b, n) => ({ ...b, lot: n }));
}
export const squad = (l) => {
  const m = ROOM[Math.min(5, l - 1)],
    a = { ice: Math.max(1, Math.floor((m * 0.3) / 5)) };
  a.sparky = Math.round((m * 0.2) / 5) * 5;
  a.pirate = 5;
  a.wb = l > 1 ? 2 : 0;
  a.goon = Math.floor((m - a.ice * 5 - a.sparky - 5 - a.wb * 2) / 1);
  return { goon: a.goon, sparky: a.sparky, ice: a.ice, wb: a.wb, pirate: a.pirate };
}; // OURS: a mixed crew that fits one camp
const FIRST = (k) => (RANGE[k] ? 2 : k === 'vault' || k === 'tank' ? 1 : DECO[k] ? -2 : k === 'hut' ? -1 : 0); // guns next to the house, then what is worth stealing
export function fillUp(s, h, near) {
  // test mode: add whatever a house of level h still allows, each at its best level, on the free lots, nearest first (near = lot numbers in that order)
  const u = new Set(s.b.filter((b) => !TRAP[b.k]).map((b) => b.lot));
  let lot = 0,
    put = 0;
  for (const k of [...ORDER].sort((a, b) => FIRST(b) - FIRST(a)))
    if (k !== 'hq' && !TRAP[k])
      for (let i = count(s, k); i < COUNT[h][k]; i++) {
        while (u.has(near[lot])) lot++;
        if (lot >= near.length) break;
        u.add(near[lot]);
        s.b.push({ id: s.id++, k, l: Math.max(1, B[k].L.filter((r) => r[4] <= h).length), lot: near[lot], end: 0, from: 0, got: 0 });
        put++;
      }
  return put;
}
export function filled(s, h, near) {
  // test mode: every building a house of level h allows, at its best level
  s.b = s.b.filter((b) => b.k === 'hq').slice(0, 1);
  Object.assign(s.b[0], { l: h, end: 0 });
  fillUp(s, h, near);
  for (const b of setTraps(s.b, trapsAt(h), () => 0)) s.b.push({ id: s.id++, ...b, end: 0, from: 0, got: 0 });
}

// ---------- the raid itself is in sim.js ----------
export * from './sim.js';
import { raid, drop, step, zone, inZone } from './sim.js';

// ---------- what a raid pays ----------
const share = (p) => (p <= 0 ? 0 : Math.min(1, p <= 50 ? p * 0.016 : 0.8 + (p - 50) * 0.01)); // Clash: the win bonus is 80% at half the base and all of it from 70%
const bonus = (l) => Math.round((loot(l).cash * 0.2) / 10) * 10; // OURS: a fifth of what the street holds, in cash and in oil. Paid once per street, topped up when you do better. It fits even when your vault is full (Clash keeps it apart, in the Treasury)
const fallen = (r) => r.b.map((b) => (b.hp <= 0 ? b : {}));
export const spoil = (l, r) => {
  const P = loot(l),
    d = r.pct / 100,
    b = r.stars ? Math.round(bonus(l) * share(r.pct)) : 0,
    x = extras(l, fallen(r));
  return { cash: Math.round(P.cash * d) + x.cash, oil: Math.round(P.oil * d) + x.oil, bcash: b, boil: b };
}; // what a practice raid would have paid
export function settle(s, i, l, r) {
  // loot in, everyone is ready again, a beaten house takes the street. Each street only holds so much: raid it again and you get what you missed
  s.paid ||= {};
  const P = loot(l),
    was = s.paid[i] || 0,
    d = Math.max(0, r.pct - was) / 100,
    far = ((s.paidx ||= {})[i] ||= []),
    x = extras(l, fallen(r), far),
    want = { cash: P.cash * d + x.cash, oil: P.oil * d + x.oil },
    g = { cash: add(s, 'cash', want.cash), oil: add(s, 'oil', want.oil), was };
  r.b.forEach((b, n) => b.hp <= 0 && b.bo && !far.includes(n) && far.push(n)); // a bonus lot is emptied once
  const bn = bonus(l),
    up = Math.max(0, share(r.stars ? r.pct : 0) - share((s.beat || {})[i] ? was : 0));
  g.bcash = g.boil = Math.round(bn * up);
  s.cash += g.bcash;
  s.oil += g.boil;
  g.lost = g.cash < want.cash - 1 ? 'cash vault' : g.oil < want.oil - 1 ? 'oil tank' : '';
  s.paid[i] = Math.max(was, r.pct);
  if (r.stars >= 2 && !s.took.includes(i)) {
    s.took.push(i);
    g.took = true;
  }
  s.beat[i] = Math.max(s.beat[i] || 0, r.stars);
  return g;
}

// ---------- rivals raiding you: the same raid the other way round, fought by your defences while you are away ----------
const HOUR = 3600e3,
  AWAY = 2 * HOUR; // OURS: they wait until you have been gone two hours
export const SHIELD = 8 * HOUR; // Clash: eight hours, if they got at least 30% of what they could take
export function army(l, n) {
  // what a gang of level l brings, a different size each time
  const max =
      ROOM[Math.min(5, l - 1)] *
      COUNT[Math.min(6, l)].yard *
      (0.35 + 0.61 * rnd(n, 3)) *
      [0.45, 1.3, 0.72, 1.05, 0.85, 0.95][Math.min(5, l - 1)],
    a = none();
  let left = Math.floor(max);
  if (l >= 3) {
    a.wb = Math.min(4, Math.round((left * 0.1) / 2));
    left -= a.wb * 2;
    a.ice = Math.floor((left * 0.35) / 5);
    left -= a.ice * 5;
  }
  if (l >= 4) {
    a.drone = Math.floor((left * 0.15) / T.drone.room);
    left -= a.drone * T.drone.room;
    a.pirate = Math.floor(left * 0.15);
    left -= a.pirate;
  }
  if (l >= 5) {
    a.rocket = Math.floor((left * 0.25) / T.rocket.room);
    left -= a.rocket * T.rocket.room;
  }
  if (l >= 6) {
    a.medic = Math.min(3, Math.floor((left * 0.1) / T.medic.room));
    left -= a.medic * T.medic.room;
  }
  if (l >= 2) {
    a.sparky = Math.floor(left * 0.4);
    left -= a.sparky;
  }
  a.goon = left;
  return a;
}
export const LINE = ['ice', 'wb', 'goon', 'drone', 'rocket', 'medic', 'sparky', 'pirate']; // the order they go in: tough ones first, rifles last
export function plan(list, crew, n) {
  // where and when they come in: one side of the street, in waves
  const Z = zone(list),
    a = rnd(n, 5) * 6.2832,
    c = list.reduce((p, b) => [p[0] + b.x / list.length, p[1] + b.y / list.length], [0, 0]),
    out = [],
    left = { ...crew };
  let t = 0,
    w = 0;
  for (const k of LINE)
    while (left[k] > 0) {
      const e = a + (((w * 7) % 5) - 2) * 0.16;
      let d = 10,
        x,
        y;
      do {
        d += 4;
        x = c[0] + Math.cos(e) * d;
        y = c[1] + Math.sin(e) * d;
      } while (d < 600 && inZone(Z, x, y));
      out.push({ t, k, x: Math.round(x), y: Math.round(y) });
      left[k] -= CREW[k].squad;
      t += 0.8;
      w++;
    }
  return out;
}
export function script(r, drops) {
  while (r.next < drops.length && drops[r.next].t <= r.time + 1e-6) {
    const d = drops[r.next++];
    drop(r, d.k, d.x, d.y);
  }
}
export function defence(list, hit) {
  const r = raid(list, hit.crew, hit.gear, hit.walls);
  lightsOut(r, hit.dark, hit.blind);
  if (!hit.z) r.zone = null;
  r.next = 0;
  return r;
}
export function lightsOut(r, secs = 0, blind = 0) {
  // sabotage: every gun without power for the first seconds, and some of them for the whole fight, the nearest to the house first
  let n = blind;
  for (const b of r.b) if (GUN[b.k]) b.dark = n-- > 0 ? 1e9 : secs;
}
export function play(list, hit) {
  const r = defence(list, hit);
  while (!r.over) {
    script(r, hit.drops);
    step(r);
  }
  return r;
}
export function hitBy(s, who, list, now, n, lv, walls = [], x = {}) {
  // one attack from start to finish; list = your standing buildings with their places
  const l = lv || Math.min(hq(s), 6),
    crew = army(l, n),
    hit = {
      z: 1,
      e: 3,
      at: now,
      i: who.i,
      o: who.o,
      l,
      gear: tier(l),
      crew,
      ...(x.dark ? { dark: x.dark } : {}),
      ...(x.blind ? { blind: x.blind } : {}),
      drops: plan(list, crew, n),
      walls: walls.map(({ x1, y1, x2, y2, l, c, g }) => ({ x1, y1, x2, y2, l, c, ...(g ? { g } : {}) })),
      list: list.map(({ k, l, lot, x, y, a, bo }) => ({ k, l, lot, a, ...(bo ? { bo } : {}), x: +x.toFixed(1), y: +y.toFixed(1) })),
    },
    r = play(hit.list, hit);
  let could = 0;
  for (const w of ['cash', 'oil']) {
    const store = r.b.filter((b) => b.k === 'hq' || b.k === (w === 'cash' ? 'vault' : 'tank')),
      part = store.filter((b) => b.hp <= 0).length / store.length;
    could += Math.min(200000, s[w] * 0.2);
    let lost = Math.floor(Math.min(200000, s[w] * 0.2) * part);
    s[w] -= lost; // a fifth of what is stored, half of what is waiting to be collected (Clash's shares, checked)
    r.b.forEach((b, j) => {
      if (b.k === (w === 'cash' ? 'shop' : 'pump')) could += ((s.b.find((q) => q.id === list[j].id) || {}).got || 0) * 0.5;
      if (b.hp <= 0 && b.k === (w === 'cash' ? 'shop' : 'pump')) {
        const m = s.b.find((q) => q.id === list[j].id);
        if (m) {
          const g = Math.floor(m.got * 0.5);
          m.got -= g;
          lost += g;
        }
      }
    });
    hit[w] = lost;
  }
  hit.pct = r.pct;
  hit.stars = r.stars;
  if (hit.cash + hit.oil > 0 && hit.cash + hit.oil >= could * 0.3) s.shield = now + SHIELD;
  s.hits = [hit, ...(s.hits || [])].slice(0, 5);
  s.hitn = (s.hitn || 0) + 1;
  return hit;
}
export function away(s, from, now) {
  // when did they come, if they did? At most two attacks for one time away
  if (!s.took.length) return [];
  const o = [];
  let t = Math.max(from + AWAY, s.shield || 0);
  for (let n = 0; n < 2 && t < now; n++) {
    const at = t + rnd((s.hitn || 0) + n, 9) * 3 * HOUR;
    if (at >= now) break;
    o.push(at);
    t = at + SHIELD;
  }
  return o;
}

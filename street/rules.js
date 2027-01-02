// The rules, with no screen in them. Numbers come from clash.js; the few marked OURS are not in that data.
import { B, COUNT, T } from './clash.js';
import { DECO } from './deco.js';
import { id as HERE, VISIT } from './towns.js';
import { FAR, GUN, RANGE, TRAP, crowd, guard, setTraps, spotOf, topAt, trapSpots, versus, wheels } from './guns.js';
export { B, COUNT, T, DECO, FAR, GUN, RANGE, TRAP, crowd, guard, spotOf, trapSpots, versus, wheels };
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
  yard: 'Where your squads hang out. Your best camp says how many you can take, and every camp makes them all stronger. One squad from each camp guards your street.',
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
  fortmac: {
    goon: ['Camp Watch', 'Site Security', 'Infantry'],
    sparky: ['Moose Hunter', 'Marksman', 'Sniper'],
    ice: ['Site Truck', 'Armoured Truck', 'Tank'],
    wb: ['Muskeg Blaster', 'Mine Blaster', 'Combat Engineer'],
    pirate: ['Trapline Scout', 'Armed Quad', 'Strike Quad'],
    drone: ['Survey Drone', 'Armed Drone', 'Strike Drone'],
    rocket: ['Pipe Launcher', 'Rocket Crew', 'Missile Team'],
    medic: ['Site Medic', 'Field Medic', 'Combat Medic'],
  },
  calgary: {
    goon: ['White Hat', 'Home Guard', 'Infantry'], // the white hat is what Calgary hands its guests; people.js puts one on them
    sparky: ['Elk Hunter', 'Marksman', 'Sniper'],
    ice: ['Ranch Truck', 'Armoured Truck', 'Tank'],
    wb: ['Avalanche Tech', 'Tunnel Blaster', 'Combat Engineer'],
    pirate: ['Foothills Scout', 'Armed Quad', 'Strike Quad'],
    drone: ['Film Drone', 'Armed Drone', 'Strike Drone'],
    rocket: ['Pipe Launcher', 'Rocket Crew', 'Missile Team'],
    medic: ['Ski Patroller', 'Field Medic', 'Combat Medic'],
  },
  edmonton: {
    goon: ['League Watch', 'Home Guard', 'Infantry'], // every neighbourhood in Edmonton has a community league, with a hall and a rink; people.js gives them a toque
    sparky: ['Goose Hunter', 'Marksman', 'Sniper'],
    ice: ['Plow Truck', 'Armoured Truck', 'Tank'],
    wb: ['Coal Blaster', 'Tunnel Blaster', 'Combat Engineer'], // the river valley is full of old coal mines
    pirate: ['Valley Scout', 'Armed Quad', 'Strike Quad'],
    drone: ['Mosquito Drone', 'Armed Drone', 'Strike Drone'],
    rocket: ['Pipe Launcher', 'Rocket Crew', 'Missile Team'],
    medic: ['Med Student', 'Field Medic', 'Combat Medic'],
  },
};
TOWN.country = {
  goon: ['Rural Watch', 'Home Guard', 'Infantry'],
  sparky: ['Coyote Hunter', 'Marksman', 'Sniper'],
  ice: ['Grain Truck', 'Armoured Truck', 'Tank'],
  wb: ['Stump Blaster', 'Seismic Blaster', 'Combat Engineer'],
  pirate: ['Quad Scout', 'Armed Quad', 'Strike Quad'],
  drone: ['Crop Drone', 'Armed Drone', 'Strike Drone'],
  rocket: ['Pipe Launcher', 'Rocket Crew', 'Missile Team'],
  medic: ['First Aider', 'Field Medic', 'Combat Medic'],
};
export const NAMES = TOWN[HERE] || TOWN.lloyd; // what your crew is called here
// what you call them when there is more than one
const MANY = {
  'League Watch': 'League Watch',
  'Goose Hunter': 'Goose Hunters',
  'Plow Truck': 'Plow Trucks',
  'Coal Blaster': 'Coal Blasters',
  'Valley Scout': 'Valley Scouts',
  'Mosquito Drone': 'Mosquito Drones',
  'Med Student': 'Med Students',
  'White Hat': 'White Hats',
  'Elk Hunter': 'Elk Hunters',
  'Avalanche Tech': 'Avalanche Techs',
  'Tunnel Blaster': 'Tunnel Blasters',
  'Foothills Scout': 'Foothills Scouts',
  'Film Drone': 'Film Drones',
  'Ski Patroller': 'Ski Patrollers',
  'Moose Hunter': 'Moose Hunters',
  'Muskeg Blaster': 'Muskeg Blasters',
  'Mine Blaster': 'Mine Blasters',
  'Trapline Scout': 'Trapline Scouts',
  'Survey Drone': 'Survey Drones',
  'Site Medic': 'Site Medics',
  'Deer Hunter': 'Deer Hunters',
  Marksman: 'Marksmen',
  Sniper: 'Snipers',
  'Stump Blaster': 'Stump Blasters',
  'Seismic Blaster': 'Seismic Blasters',
  'Combat Engineer': 'Combat Engineers',
  'Quad Scout': 'Quad Scouts',
  'Armed Quad': 'Armed Quads',
  'Strike Quad': 'Strike Quads',
  'Spray Drone': 'Spray Drones',
  'Armed Drone': 'Armed Drones',
  'Strike Drone': 'Strike Drones',
  'Pipe Launcher': 'Pipe Launchers',
  'First Aider': 'First Aiders',
  'Field Medic': 'Field Medics',
  'Combat Medic': 'Combat Medics',
};
export const crowdName = (k, g) => (k === 'boss' ? 'You' : MANY[NAMES[k][g]] || NAMES[k][g]);
export const CREW = {
  goon: {
    say: 'Neighbours with shotguns. They have to get close, but you can bring a lot of them.',
    cost: 25,
    secs: 20,
    col: '#e23d3d',
  },
  sparky: {
    say: 'Shoots a rifle from far behind everyone else, right over walls. They have very little health, so keep them back.',
    cost: 50,
    secs: 25,
    col: '#ff9a2e',
  },
  ice: {
    say: 'Slow and tough. Bullets bounce off it, but shells do not. Goes for the guns first, so send it in front.',
    cost: 250,
    secs: 120,
    col: '#a8563c',
    rig: 1,
  },
  wb: {
    say: 'Carries a powder keg to the nearest wall and blows a hole in it for everyone else. One use each. If there is no wall, any building will do.',
    cost: 100,
    secs: 60,
    col: '#b6e01a',
  },
  pirate: {
    say: 'The fastest you have, and paper thin. Goes straight for the cash and oil and hits it twice as hard.',
    cost: 25,
    secs: 30,
    col: '#3fae5a',
    rig: 2,
  },
  drone: {
    say: 'Flies over walls and houses. Cannons and mortars cannot touch it, but anything that shoots bullets can.',
    cost: 100,
    secs: 45,
    col: '#25b7c9',
    rig: 3,
  },
  rocket: {
    say: 'Heavy damage, and the blast hurts everything close to it. Fragile and slow, so keep them behind the trucks.',
    cost: 300,
    secs: 90,
    col: '#8d5be0',
  },
  medic: {
    say: 'Never shoots. Stays behind the crew and patches up everyone close by. Cannot fix drones.',
    cost: 300,
    secs: 120,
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
    [38, 13],
    [45, 17],
    [54, 23],
  ], // OURS: people on machines. Clash's Goblin has 25, 30, 36 health and does 11, 14, 19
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
  ],
  boss: [
    [110, 14],
    [135, 18],
    [165, 23],
  ], // the medic's second number is healing a second. OURS: Clash's Healer (500 health, heals 36, 48, 60, takes 14 room) cut down to somebody on foot
}; // health and damage a second at each, from the wiki
export const HP = (k, g) => UP[k][g][0],
  HIT = (k, g) => UP[k][g][1];
export const gear = (s) => s.kit ?? kit(bar(s)), // s.kit, s.slots: the crew a buddy's street lends you (buddy.js)
  crewName = (s, k) => NAMES[k][gear(s)];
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
  crewv: 2,
});
export const plus = (b) => 1 + (b.bo ? b.bo.v / 100 : 0), // a building on a bonus lot (compound.js): makes more, holds more or shoots farther
  reach = (b) => (RANGE[b.k] || 0) * plus(b);
export const row = (k, l) => B[k].L[l - 1];
export const hq = (s) => (s.b.find((b) => b.k === 'hq') || { l: 1 }).l;
export const cap = (s, w) =>
  HOME[hqi(s)] +
  s.b.filter((b) => b.k === (w === 'cash' ? 'vault' : 'tank')).reduce((n, b) => n + Math.round((HOLD[b.l - 1] || 0) * plus(b)), 0);
// ---------- the crew. OURS, and the biggest step away from Clash: instead of a crowd of single fighters you take a handful of strong squads you can steer.
// Your best camp says how many. All your camps' places together (Clash's numbers) say how strong each one is, so an army is worth exactly what it is in Clash
export const SLOTS = [6, 7, 8, 9, 10, 11],
  WORTH = SLOTS.map((n, i) => (COUNT[i + 1].yard * ROOM[i]) / n); // places a squad stands for at each house level: about 3, 4, 9, 9, 13, 14
const camps = (s) => s.b.filter((b) => b.k === 'yard').reduce((n, b) => n + (ROOM[b.l - 1] || 0), 0),
  best = (s) => Math.min(6, Math.max(0, ...s.b.filter((b) => b.k === 'yard').map((b) => b.l)));
export const room = (s) => s.slots || (s.test ? SLOTS[5] : best(s) ? SLOTS[best(s) - 1] : 0), // how many squads you can take. Testing: as many as there are
  worth = (s, l = 1) => Math.max(best(s) ? camps(s) / SLOTS[best(s) - 1] : 0, s.test ? WORTH[Math.min(6, l) - 1] : 0); // how strong each one is. Testing: never weaker than the street you go for
const MIX = ['goon', 'ice', 'sparky', 'goon', 'pirate', 'goon', 'wb', 'rocket', 'medic', 'sparky', 'ice'];
const tally = (L) => L.reduce((a, k) => ((a[k] = (a[k] || 0) + 1), a), none());
export const fullCrew = (l, less = 0) => tally(MIX.slice(0, SLOTS[Math.min(6, l) - 1] - less)); // OURS: a good mixed crew for a street of this level
export function strength(L) {
  // OURS: how strong a buddy's street really is, 1 to 6: the lowest house level whose full street has about as many guns and as much to wreck. The crew they lend you goes by this, so a big house with one cannon is not guarded by a crew of eleven, and a small one full of guns is still a fair fight
  const sum = (f) => L.filter((b) => !TRAP[b.k] && !DECO[b.k]).reduce((n, b) => n + f(row(b.k, b.l)), 0),
    dps = sum((r) => r[3] || 0),
    hp = sum((r) => r[2]);
  for (let h = 1; h < 6; h++) {
    const K = Object.keys(B).filter((k) => !TRAP[k] && !DECO[k] && topAt(k, h)),
      most = (i) => K.reduce((n, k) => n + (COUNT[h][k] || 0) * (row(k, topAt(k, h))[i] || 0), 0);
    if (most(3) >= dps * 0.85 && most(2) >= hp * 0.85) return h;
  }
  return 6;
}
export function shrink(s) {
  // a save from before the strong squads: the same mix, in as many squads as fit now
  if (s.crewv === 2) return;
  s.crewv = 2;
  const R = room(s),
    K = Object.keys(CREW).filter((k) => s.crew[k] > 0),
    all = K.reduce((n, k) => n + s.crew[k] * T[k].room, 0);
  if (!all || !R) return void (s.crew = none());
  const part = K.map((k) => ({ k, n: (s.crew[k] * T[k].room * R) / all }));
  s.crew = none();
  for (const p of part) s.crew[p.k] = Math.floor(p.n);
  part.sort((a, b) => (b.n % 1) - (a.n % 1));
  for (let i = 0; used(s) < R; i++) s.crew[part[i % part.length].k]++;
}
export function fillCamp(s) {
  // a good mix out of what your armoury allows, next to what you picked yourself
  const want = {};
  for (let i = 0; used(s) < room(s) && i < 99; i++) {
    const k = MIX[i % MIX.length];
    if (!s.test && T[k].need > bar(s)) continue;
    want[k] = (want[k] || 0) + 1;
    if (s.crew[k] < want[k]) s.crew[k]++;
  }
}
export const powers = (h, test) => ({ strike: 0, patch: 0, rally: 0, ...Object.fromEntries(['strike', 'patch', 'rally'].map((k) => [k, test ? 3 : h >= 5 ? 3 : h >= 3 ? 2 : 1])) }); // OURS: how often you can use each in one fight, by house level
export const used = (s) => Object.keys(s.crew).reduce((n, k) => n + s.crew[k], 0) + s.q.length;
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
  if (used(s) >= room(s)) return s.test ? 'That is as many squads as the biggest camp holds. Take one out first.' : 'Your camp is full. Take a squad out, or upgrade the camp.';
  s.crew[k] += Math.min(n, room(s) - used(s));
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
export const BOSS = ['Dozer', 'Nikki', 'Duke'],
  HOMEFIGHT = !!VISIT && VISIT.mine && !!VISIT.res, // you are looking at what a buddy did to your own street: then the gold people are the ones at home
  AI = ['#465160', '#808c99', '#b7c1cb'], // the gangs the game plays are grey, three shades of it. A bright colour always means a real person (Sawyer, Jan 1, 2027)
  COL = HOMEFIGHT ? ['#22cdb6', ...AI, '#ffb21a'] : ['#ffb21a', ...AI, '#22cdb6'], // whose it is: you, the three of them, and a buddy whose link you opened
  MATE = '#e2d17c'; // the people of your own squad, who the game plays too: your own gold, washed out
// OURS: between two levels there are two steps, so the next street is always a bit harder and never a wall. x = 2.33 is a level 2+1 street that has a third of what the next level adds.
// A whole number is a street with everything its level allows
export const up = (x) => Math.ceil(x - 0.001),
  part = (x) => x - up(x) + 1;
const between = (x, f) => f(up(x) - 1) + (f(up(x)) - f(up(x) - 1)) * part(x),
  some = (x, n) => (part(x) > 0.99 ? n : Math.ceil(part(x) * n - 0.05));
export const WALLED = (x) => (part(x) > 0.99 ? WALLS[up(x) - 1] : Math.round(between(x, (l) => WALLS[l - 1])));
function has(i, x) {
  // how many of everything stand on street i: at a step between two levels only part of what is new, guns first
  const l = up(x);
  if (part(x) > 0.99) return COUNT[l];
  const C = { ...COUNT[l - 1] },
    news = ORDER.flatMap((k) => Array.from({ length: Math.max(0, COUNT[l][k] - COUNT[l - 1][k]) }, () => k)).filter((k) => !TRAP[k]),
    pick = (L) => L.map((k, n) => [rnd(i, 40 + n + l * 20), k]).sort((a, b) => a[0] - b[0]).slice(0, some(x, L.length)); // prettier-ignore
  for (const [, k] of [...pick(news.filter((k) => RANGE[k] || k === 'hid')), ...pick(news.filter((k) => !RANGE[k] && k !== 'hid'))]) C[k]++;
  return C;
}
export function rival(i, x) {
  // the same street always has the same base
  const l = up(x),
    f = part(x),
    L = [{ k: 'hq', l }],
    C = has(i, x);
  for (const k of ORDER)
    if (k !== 'hq' && !TRAP[k]) {
      const now = topAt(k, l),
        was = f > 0.99 ? now : topAt(k, l - 1) || now;
      for (let n = 0; n < C[k]; n++) if (now) L.push({ k, l: Math.max(1, (f > 0.99 || rnd(i, L.length + 60) < f ? now : was) - Math.floor(rnd(i, L.length) * 2)) });
    }
  const w = (b) => (RANGE[b.k] ? 2 : DECO[b.k] ? 0 : 1),
    D = L.slice(1).sort((a, b) => w(b) - w(a) || rnd(i, a.l) - 0.5); // guns nearest the house, decorations on the outside
  return [L[0], ...D].map((b, n) => ({ ...b, lot: n }));
}
const trapsAt = (h) => Object.fromEntries(Object.keys(TRAP).map((k) => [k, { n: COUNT[Math.min(6, h)][k], l: Math.max(1, topAt(k, h)) }]));
const trapsOn = (x) => (part(x) > 0.99 ? trapsAt(up(x)) : Object.fromEntries(Object.entries(trapsAt(up(x) - 1)).map(([k, t]) => [k, { ...t, n: Math.round(between(x, (l) => COUNT[l][k])) }])));
export const trapped = (i, x, L) => [...L, ...setTraps(L, trapsOn(x), (n) => rnd(i, n + 90))]; // a rival's buildings where they stand, with the traps round them
const LT = {};
export const loot = (l) => {
  if (!LT[l] && part(l) < 0.99) {
    const mid = (w) => Math.round(between(l, (q) => loot(q)[w]) / 50) * 50;
    LT[l] = { cash: mid('cash'), oil: mid('oil') };
  }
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
export const squad = (l) => tally(l > 1 ? ['goon', 'goon', 'sparky', 'ice', 'wb'] : ['goon', 'goon', 'sparky', 'ice']); // OURS: a few squads to practise with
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
import { raid, drop, step, zone, inZone, order, cast, turn } from './sim.js';

// ---------- what a raid pays ----------
const share = (p) => (p <= 0 ? 0 : Math.min(1, p <= 50 ? p * 0.016 : 0.8 + (p - 50) * 0.01)); // Clash: the win bonus is 80% at half the base and all of it from 70%
const bonus = (l) => Math.round((loot(l).cash * 0.2) / 10) * 10; // OURS: a fifth of what the street holds, in cash and in oil. Paid once per street, topped up when you do better. It fits even when your vault is full (Clash keeps it apart, in the Treasury)
const fallen = (r) => r.b.map((b) => (b.hp <= 0 ? b : {}));
export function haul(s, cash, oil) {
  // off the back of their trucks (convoy.js): as much as you have room for. lost = everything that was full
  const g = { cash: add(s, 'cash', cash), oil: add(s, 'oil', oil) };
  g.lost = [g.cash < cash - 1 && 'vault', g.oil < oil - 1 && 'tank'].filter(Boolean);
  return g;
}
export function rush(s, h, now) {
  // a truck full of parts: hours off everything that is being built. Gives how many buildings that helped
  const L = s.b.filter((b) => b.end > now);
  for (const b of L) b.end = Math.max(now + 1000, b.end - h * HOUR);
  return L.length;
}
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
  g.lost = [g.cash < want.cash - 1 && 'vault', g.oil < want.oil - 1 && 'tank'].filter(Boolean);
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
// ---------- who stands guard. OURS: in Clash the camps do not defend ----------
const POST = [['goon'], ['goon', 'sparky'], ['goon', 'sparky', 'goon'], ['goon', 'pirate', 'sparky'], ['goon', 'sparky', 'rocket', 'goon'], ['ice', 'goon', 'sparky', 'rocket']],
  KEEN = 0.75, // a guard squad is this strong next to one of an attacker's
  HOMELY = 1.25; // your own people a bit more than that, all together
export function guards(list, l, x = {}) {
  // a squad by every camp, and from house 2 one by the house. On your own street they stand in smaller squads, so you have something to command.
  // x: share = how many of them are there (0.25 to 1.5), kinds = who, i = street number, boss = the Boss is home, home = it is your street
  const at = list.map((b, n) => (b.k === 'yard' ? n : -1)).filter((n) => n >= 0),
    K = x.kinds && x.kinds.length ? x.kinds : POST[Math.min(6, up(l)) - 1],
    W = x.w || (part(l) > 0.99 ? WORTH[Math.min(6, l) - 1] : between(l, (q) => WORTH[q - 1])),
    w = W * KEEN;
  if (l > 1) at.push(0);
  const share = x.share ?? 1,
    all = at.length * share * (x.home ? HOMELY : 1),
    n = at.length ? Math.max(1, Math.round((x.home ? Math.min(7, at.length * 2 - (l > 1 ? 1 : 0)) : at.length) * share)) : 0,
    o = [];
  for (let j = 0; j < n; j++) o.push({ k: K[(j + (x.i || 0)) % K.length], n: at[j % at.length], w: (w * all) / n });
  if (x.boss) o.push({ k: 'boss', n: 0, w: W });
  return o;
}
const HOMEKIND = ['goon', 'ice', 'sparky', 'rocket', 'pirate', 'drone', 'medic']; // whoever is in your crew also guards your street
export const homeGuard = (s) => HOMEKIND.filter((k) => s.crew[k] > 0 || (k === 'goon' && !used(s)));

// ---------- what a gang brings ----------
const TASTE = [[], ['goon', 'ice', 'goon', 'wb', 'pirate', 'goon', 'ice', 'sparky', 'rocket', 'goon', 'medic'], ['sparky', 'pirate', 'drone', 'goon', 'sparky', 'wb', 'drone', 'pirate', 'sparky', 'rocket', 'goon'], ['goon', 'sparky', 'rocket', 'goon', 'wb', 'medic', 'ice', 'sparky', 'goon', 'rocket', 'goon']]; // Dozer likes it big, Nikki likes it fast, Duke pays for the good stuff
const FROM = { goon: 1, sparky: 1, pirate: 2, ice: 2, wb: 2, drone: 4, rocket: 5, medic: 5 }; // from what level on
export function army(l, n, o = 0, few = 0) {
  // what a gang of level l brings, a different size each time
  const m = few || Math.max(3, Math.round(SLOTS[Math.min(6, l) - 1] * (0.62 + 0.38 * rnd(n, 3)))),
    L = (TASTE[o] && TASTE[o].length ? TASTE[o] : MIX).filter((k) => FROM[k] <= l);
  return tally(Array.from({ length: m }, (_, i) => L[i % L.length]));
}
export const pals = (o, l, n) => {
  // OURS: n squads of somebody who fights beside you. Each gang sends its own kind of people, your own friends send a bit of everything
  const L = (TASTE[o] && TASTE[o].length ? TASTE[o] : MIX).filter((k) => FROM[k] <= l && k !== 'wb' && k !== 'medic');
  return Array.from({ length: n }, (_, i) => L[i % L.length]);
};
export const LINE = ['ice', 'goon', 'wb', 'boss', 'rocket', 'medic', 'sparky', 'drone', 'pirate']; // the order they go in: tough ones first, rifles behind them
export function plan(list, crew, n) {
  // where and when they come in: most of them on one side of the street in waves, the fast ones from another side a little later
  const Z = zone(list),
    a = rnd(n, 5) * 6.2832,
    b = a + (rnd(n, 6) < 0.5 ? 1 : -1) * (1.3 + rnd(n, 7)),
    c = list.reduce((p, b) => [p[0] + b.x / list.length, p[1] + b.y / list.length], [0, 0]),
    out = [],
    left = { ...crew };
  let t = 0.5,
    w = 0;
  for (const k of LINE)
    while (left[k] > 0) {
      const late = k === 'pirate' || k === 'drone',
        e = (late ? b : a) + (((w * 7) % 5) - 2) * 0.13;
      let d = 10,
        x,
        y;
      do {
        d += 4;
        x = c[0] + Math.cos(e) * d;
        y = c[1] + Math.sin(e) * d;
      } while (d < 600 && (inZone(Z, x, y) || inZone(Z, Math.round(x), Math.round(y)))); // a spot that only looks clear before it is rounded would leave that squad at home
      out.push({ t: Math.round((late ? t + 6 : t) * 10) / 10, k, x: Math.round(x), y: Math.round(y) });
      left[k]--;
      t += k === 'ice' ? 1.6 : 1;
      w++;
    }
  return out.sort((p, q) => p.t - q.t);
}
export function script(r, hit) {
  // what was decided beforehand, or what you did last time, at the moment it happened
  for (; r.next < hit.drops.length && hit.drops[r.next].t <= r.time + 1e-6; r.next++) {
    const d = hit.drops[r.next];
    drop(r, d.k, d.x, d.y, d.o);
  }
  for (const c = hit.cmd || []; r.nc < c.length && c[r.nc][0] <= r.n; r.nc++) {
    const [, k, ...a] = c[r.nc];
    if (k === 'o') order(r, a[0], a[1]);
    else if (k === 'c') cast(r, a[0], a[1], a[2], a[3], 1);
  }
  if (hit.turn && !r.turned && r.time >= hit.turn[0]) {
    r.turned = 1;
    turn(r, hit.turn[1]);
  }
}
export function again(r, T, at, g0) {
  // a buddy's fight once more: every order at the step it was given. T = what the link brought (buddy-code.js), at = where the house stands, g0 = how many guards stood there
  for (r.nc ??= 0; r.nc < T.length && T[r.nc][0] <= r.n && !r.over; r.nc++) {
    const [, k, a, x, y, z] = T[r.nc];
    if (k === 'd') drop(r, a, at[0] + x, at[1] + y);
    else if (k === 'c') cast(r, a, at[0] + x, at[1] + y, z, 0);
    else if (k === 'e') r.over = true;
    else order(r, Array.from({ length: 12 }, (_, i) => i).filter((i) => (a >> i) & 1).map((i) => i + g0), x.k === 'go' ? { k: 'go', x: at[0] + x.x, y: at[1] + x.y } : x);
  }
}
export function defence(list, hit) {
  const r = raid(list, hit.crew, hit.gear, hit.walls, { w: hit.w, by: hit.o, o: 0, gd: hit.gd, guards: hit.guards, late: hit.late, pow: [{ rally: hit.crew.boss ? 1 : 0 }, hit.pow || { rally: 1 }], me: hit.live ? 0 : undefined, air: hit.air });
  lightsOut(r, hit.dark, hit.blind);
  r.next = r.nc = 0;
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
    script(r, hit);
    step(r);
  }
  return r;
}
export function onYou(s, who, list, now, n, lv, walls = [], x = {}) {
  // a gang is at the gate: what they bring and what you have, before anybody moves. list = your standing buildings with their places
  const l = lv || (s.test ? Math.min(hq(s), 6) : Math.min(hq(s), best(s) || 1)), // as strong as your own camp, so a new house alone does not bring you a bigger army than you can answer
    few = lv ? null : FEW[seen(s)],
    crew = { ...army(l, n, who.o, few && few[0]), ...(x.boss && !few ? { boss: 1 } : {}) },
    h = Math.min(6, hq(s)),
    w = Math.max(worth(s), s.test ? WORTH[h - 1] : 0),
    post = [0, ...list.map((b, i) => (b.k === 'yard' ? i : -1)).filter((i) => i > 0)],
    G = guards(list, h, { share: x.share, kinds: homeGuard(s), boss: 1, w, home: 1 });
  if (x.ally) pals(x.ally.o, h, x.ally.n).forEach((k, i) => G.push({ k, n: post[i % post.length], w, o: x.ally.o })); // somebody who has your back sent people to your gate
  return {
    z: 1,
    e: 5, // one more whenever an old replay would not fit any more: the buildings stand elsewhere, or the same fight ends differently
    at: now,
    i: who.i,
    o: who.o,
    l,
    gear: tier(l),
    crew,
    w: +(WORTH[l - 1] * PUSH[l - 1] * (few ? few[1] : 1)).toFixed(2),
    gd: Math.max(gear(s), s.test ? tier(h) : 0),
    guards: G.map((g) => ({ ...g, w: +g.w.toFixed(2) })),
    ...(x.live ? { live: 1 } : {}), // you were there and gave the orders
    ...(x.pow ? { pow: x.pow } : {}),
    ...(x.air ? { air: x.air } : {}),
    ...(x.dark ? { dark: x.dark } : {}),
    ...(x.blind ? { blind: x.blind } : {}),
    ...(x.late ? { late: x.late } : {}),
    drops: plan(list, crew, n).map((d) => (x.live ? { ...d, t: d.t + HEADS } : d)),
    walls: walls.map(({ x1, y1, x2, y2, l, c, g }) => ({ x1, y1, x2, y2, l, c, ...(g ? { g } : {}) })),
    list: list.map(({ k, l, lot, x, y, a, bo }) => ({ k, l, lot, a, ...(bo ? { bo } : {}), x: +x.toFixed(1), y: +y.toFixed(1) })),
  };
}
export const seen = (s) => (s.hitn || 0) - (s.gh || 0); // how often somebody came, the guide's own visit (s.gh) not counted
const FEW = [[3, 1.25], [4, 1.15], [5, 1.05]]; // OURS: the first three times anybody comes to your street they come to have a look: this many squads, this strong, and the Boss stays home
const HEADS = 5; // OURS: seconds you get to put your people where you want them, when you are there yourself
const PUSH = [0.8, 1.3, 1.25, 1.35, 1.12, 1.2]; // OURS: how strong their squads are next to yours at the same level. You have a whole street of guns on your side
export function settleHit(s, hit, r, list, now) {
  // what they got away with. list = the same buildings with their ids, as in onYou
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
export function hitBy(s, who, list, now, n, lv, walls = [], x = {}) {
  // one attack from start to finish, while nobody is watching
  const hit = onYou(s, who, list, now, n, lv, walls, x);
  return settleHit(s, hit, play(hit.list, hit), list, now);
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

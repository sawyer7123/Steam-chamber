// turn.js
import {
  IDS, NB, NAME, SIZE, MARK, HOME, START, hops,
  MAP, DISTRICT, DISTRICTS, LANDMARKS, useMap
} from './corner.js';

import * as raidSim from './raid-sim.js';

export const GANG = {
  1: { name: 'You' },
  2: { name: 'Dozer', boss: 'Dozer', colour: '#e8336d' },
  3: { name: 'Nikki', boss: 'Nikki', colour: '#22a6d6' },
  4: { name: 'Duke', boss: 'Duke', colour: '#8a5cf0', style: 'money' }
};

export const STYLE = {
  muscle: {
    name: 'Muscle',
    strength: 'Your crews are 8% stronger.',
    weakness: 'Your Fixer has 10 points less chance of success.',
    move: 'Rampage: after a win, that crew can act again. Every 5 turns.'
  },
  schemer: {
    name: 'Schemer',
    strength: 'Your Fixer gets 10 extra points and is ready every 2 turns.',
    weakness: 'Your guards are 10% weaker.',
    move: 'Force a feud: end a truce between two other gangs. Every 6 turns.'
  },
  money: {
    name: 'Money',
    strength: 'Your income is 10% higher.',
    weakness: 'Your crews gain experience and ranks half as fast.',
    move: 'Buy out: buy one neighbouring locals’ block for six turns of its pay.'
  }
};

export const LANDMARK_PERK = {
  134: { name: 'Downtown trade', text: 'Earn an extra $3,000 a turn.' },
  188: { name: 'Recovery', text: 'Crews here or next door heal fully each turn.' },
  152: { name: 'Long reach', text: 'Crews here can attack one link farther.' },
  158: { name: 'Connections', text: 'Your Fixer is ready one turn sooner.' },
  299: { name: 'Refinery income', text: 'Earn an extra $4,000 a turn.' },
  63: { name: 'Neighbourhood watch', text: 'Your Westwood guards are 25% stronger.' },
  70: { name: 'Fast travel', text: 'Move one crew anywhere on your land each turn.' },
  16: { name: 'Counterintelligence', text: 'Rival schemes lose 15 points against you.' }
};

const SPECIAL = {
  muscle: {
    kind: 'wrecking',
    name: 'Wrecking crew',
    text: 'Stronger against Shields.'
  },
  schemer: {
    kind: 'masked',
    name: 'Masked crew',
    text: 'Ignores the first guard bonus.'
  },
  money: {
    kind: 'security',
    name: 'Hired security',
    text: 'Stronger when defending.'
  }
};

const PERKS = {
  roadboss: 'Road boss',
  bulldog: 'Bulldog',
  ghost: 'Ghost',
  collector: 'Collector',
  medic: 'Medic',
  veteran: 'Veteran'
};

const BATTLE_KIND = {
  wrecking: 'run_bruiser',
  masked: 'run_riders',
  security: 'zai_riot'
};

const BASIC_SQUADS = {
  shields: { name: 'Riot shields', text: 'Beat Bikers. Lose to Bruisers.' },
  bikers: { name: 'Bikers', text: 'Beat Shooters. Lose to Riot shields.' },
  shooters: { name: 'Shooters', text: 'Beat Bruisers and Drones. Lose to Bikers.' },
  bruisers: { name: 'Bruisers', text: 'Beat Riot shields. Lose to Shooters.' }
};

const ADVANCED = {
  drone: {
    name: 'Drones',
    text: '1.1× strength. Beat Tanks. Lose to Shooters.',
    level: 5,
    strength: 1.1,
    battleKind: 'run_drone'
  },
  tank: {
    name: 'Tank',
    text: '1.6× strength. Beats all four basic squads. Loses to Drones. Slows the crew by one link.',
    level: 6,
    strength: 1.6,
    battleKind: 'zai_juggernaut'
  }
};

const advancedKind = k => Object.hasOwn(ADVANCED, k);

export function specialSquad(style) {
  return Object.hasOwn(SPECIAL, style) ? { ...SPECIAL[style] } : null;
}

export const TUNE = {
  version: 2,
  cash: 6000,
  nikkiCash: 4000,
  maxBlocks: 12,
  move: 3,
  attack: 4,
  hold: 3,
  peace: 3,
  out: 2,
  lootTurns: 3,
  noPay: 2,
  cooldown: 5,
  pay: { small: 1000, medium: 1500, large: 2000 },
  landmarkPay: 2,
  districtPay: 1.5,
  townWin: 44,
  border: 22,
  hqRoom: [5, 8, 12, 16, 21, 27, 33, 40, 48, 86],
  hqCost: [6000, 9000, 13000, 18000, 24000, 31000, 39000, 48000, 58000],
  shop: 1200,
  shopGrowth: 1.25,
  cost: { shop: 4000, barracks: 5500, guards: 4500 },
  costGrowth: 2.2,
  costRound: 100,
  levels: 5,
  townBarracks: 7,
  needBlocks: [0, 0, 5, 7, 9, 12, 16],
  strength: [100, 130, 165, 205, 250, 280, 310],
  defence: [45, 62, 84, 112, 145],
  locals: { small: 49, medium: 58, large: 67 },
  distance: 7,
  landmarkGuard: 280,
  comebackBlocks: 3,
  townComebackBlocks: 5,
  comeback: 1.25,
  helper: 0.5,
  maxHp: 100,
  heal: 25,
  homeHeal: 50,
  revive: 25,
  maxRank: 5,
  rank: 0.04,
  match: 0.20,
  damage: 12,
  closeDamage: 29,
  counterDamage: 1.35,
  losingDamage: 1.25,
  exponent: 3,
  certain: 92,
  impossible: 8,
  secondCrew: 3,
  thirdCrew: 6,
  fourthSquad: 4,
  fifthSquad: 6,
  initialSquads: 3,
  guardCount: 2,
  kinds: ['shields', 'bikers', 'shooters', 'bruisers'],
  initial: {
    1: ['shields', 'bikers', 'shooters'],
    2: ['bruisers', 'shields', 'bikers'],
    3: ['shooters', 'bruisers', 'shields'],
    4: ['shields', 'shooters', 'security']
  },
  names: {
    1: ['Your crew', "Tess Boyko's crew", "Cal Reid's crew"],
    2: ["Dozer's crew", "Moose Lavoie's crew", "Wade Hill's crew"],
    3: ["Nikki's crew", "Rae Park's crew", "Jo Bell's crew"],
    4: ["Duke's crew", "Ivy Shaw's crew", "Len Frost's crew"]
  },
  leaderNames: {
    1: ['Alex Ward', 'Tess Boyko', 'Cal Reid'],
    2: ['Dozer', 'Moose Lavoie', 'Wade Hill'],
    3: ['Nikki', 'Rae Park', 'Jo Bell'],
    4: ['Duke', 'Ivy Shaw', 'Len Frost']
  },
  truce: 10,
  grudge: 8,
  wordWindow: 20,
  rat: 8,
  rampage: 5,
  feud: 6,
  planFloor: 40,
  logLimit: 80,
  buyTurns: 6,
  moneyIncome: 1.10,
  moneyXp: 0.5,
  maxLeader: 7,
  leaderXp: 3,
  digTurns: 3,
  dugIn: 1.65,
  homeGuard: 1.45,
  lateTurn: 40,
  closeBlocks: 36,
  closeFactor: 0.8,
  hqGuard: 22,
  playerHqGuard: 12,
  nearbyGuard: 0.12,
  townExponent: 1.65,
  townCertain: 98,
  townImpossible: 3,
  ambush: 0.85,
  tribute: 0.20,
  challengeHq: 6,
  challengeBlocks: 8,
  challengeWindow: 5,
  challengeLock: 10,
  securityDefence: 1.5,
  wreckingStrength: 1.15,
  ai: {
    easy: {
      mil: 0.56, wait: 9, pay: 0.9, risk: 65, retreat: 47, noise: 32,
      mark: 40, pressure: 9, defence: 12, buildChance: 0.78,
      order: ['shop', 'guards', 'barracks', 'barracks', 'shop', 'guards']
    },
    normal: {
      mil: 0.72, wait: 7, pay: 1, risk: 58, retreat: 53, noise: 12,
      mark: 65, pressure: 20, defence: 25, buildChance: 1,
      order: ['barracks', 'shop', 'barracks', 'guards', 'barracks', 'shop']
    },
    hard: {
      mil: 0.96, wait: 5, pay: 1, risk: 44, retreat: 58, noise: 3,
      mark: 85, pressure: 32, defence: 40, buildChance: 1,
      order: ['barracks', 'barracks', 'guards', 'shop', 'barracks', 'guards']
    }
  },
  townAI: {
    easy: {
      mil: 0.30, risk: 65, retreat: 48, noise: 30,
      buildChance: 0.65, neutral: 30, watch: 42, pressure: 5
    },
    normal: {
      mil: 0.38, risk: 58, retreat: 52, noise: 14,
      buildChance: 0.90, neutral: 22, watch: 65, pressure: 13
    },
    hard: {
      mil: 0.58, risk: 51, retreat: 55, noise: 5,
      buildChance: 1, neutral: 16, watch: 85, pressure: 20
    }
  }
};

const T = TUNE;
const KEYS = ['shop', 'barracks', 'guards'];
const WORKS = {
  // Extra buildings for the town map. Level 0 means it isn't built yet.
  pump: { name: 'Pumpjack', hq: 1, max: 5, cost: 3000, pay: 900, growth: 1.25,
    say: 'Pumps oil. Pays you every turn.' },
  garage: { name: 'Motor pool', hq: 2, max: 3, cost: 5000, heal: 8,
    say: 'Medics and mechanics. Hurt crews recover faster.' },
  refinery: { name: 'Refinery', hq: 3, max: 5, cost: 9000, rate: 0.04,
    say: 'Turns oil into more money. Raises all your pay.' },
  depot: { name: 'Tank depot', hq: 4, max: 5, cost: 10000, rate: 0.03,
    say: 'Armour and heavy guns. Every crew hits harder.' },
  tower: { name: 'Watchtower', hq: 2, max: 5, cost: 6000, raid: true,
    say: 'A gun with a long reach. Shoots at gangs that raid your base.' },
  coil: { name: 'Missile battery', hq: 5, max: 5, cost: 14000, raid: true,
    say: 'Slow, huge blasts that hit a whole group of raiders.' }
};
// Raids on home bases. Stars: half the base, the HQ, everything.
const RAID = {
  loot: [0, 1, 1.5, 2.5], hurt: [0, 0.4, 0.7, 1], shield: 4, mine: 6, from: 8, shaken: 3, soft: 0.8, bounty: 0.5,
  vow: 3, even: 5, double: 2,
  chance: { easy: 0.05, normal: 0.09, hard: 0.14 },
  guns: { easy: 1, normal: 1.25, hard: 1.4 }, foe: { easy: 0.7, normal: 0.8, hard: 0.95 }
};
const WORK_KEYS = Object.keys(WORKS);
const isWork = k => Object.hasOwn(WORKS, k);
const TOWN_KEYS = [...KEYS, 'hq', ...WORK_KEYS];
const builders = (s, o) => town(s) ? (s.G[o].hq >= 6 ? 3 : 2) : 1;
const LABEL = {
  shop: 'Shop', barracks: 'Barracks', guards: 'Guards', hq: 'HQ',
  ...Object.fromEntries(WORK_KEYS.map(k => [k, WORKS[k].name]))
};

const town = s => s.map === 'town';
const selectMap = s => useMap(s?.map || 'corner');
const settings = s => town(s) ? T.townAI[s.level] : T.ai[s.level];
const who = o => GANG[o].name;
const subject = o => o === 1 ? 'you' : who(o);
const money = x => '$' + String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const army = (s, id) => s.armies.find(a => a.id === id);
const count = (s, o) => IDS.reduce((n, i) => n + (s.own[i] === o), 0);
const held = (s, o) => count(s, o) -
  Number(!town(s) && s.own[MARK] === o);
const maximum = (s, o) => town(s) ?
  T.hqRoom[s.G[o].hq - 1] : T.maxBlocks;
const full = (s, o, i) =>
  (town(s) || i !== MARK) && held(s, o) >= maximum(s, o);
const landmark = i => LANDMARKS.includes(i);
const rate = i => T.pay[SIZE[i]] * (landmark(i) ? T.landmarkPay : 1);
const crewCount = (s, level) => town(s) && level >= T.thirdCrew ?
  3 : level >= T.secondCrew ? 2 : 1;
const slots = (s, level) => T.initialSquads +
  Number(level >= T.fourthSquad) +
  Number(town(s) && level >= T.fifthSquad);
const capacity = (s, o) => slots(s, s.G[o].barracks);
const maxLevel = (s, k) => isWork(k) ? WORKS[k].max : k === 'hq' ? T.hqRoom.length :
  town(s) && k === 'barracks' ? T.townBarracks : T.levels;
const hp = a => a.squads.reduce((n, q) => n + q.hp, 0) / a.squads.length;
const live = a => !a.out && !a.resting && a.squads.some(q => q.hp > 0);
const ready = a => live(a) && !a.done;
const decimal = n => Math.round(n * 10) / 10;
const validTile = i => Number.isInteger(i) && IDS.includes(i);
const clone = s => JSON.parse(JSON.stringify(s));
const home = (s, o) => s.home[o];
const safe = (s, i) => s.gangs.some(o => home(s, o) === i);
const rivals = (s, o) => s.gangs.filter(b => b !== o);
const styleOf = (s, o) => o === 1 ? s.style :
  o === 2 ? 'muscle' : o === 3 ? 'schemer' : 'money';
const schemer = (s, o) => styleOf(s, o) === 'schemer';
const rich = (s, o) => town(s) && styleOf(s, o) === 'money';
const muscle = (s, o) => styleOf(s, o) === 'muscle';
const active = (s, v) => !!v && v.until > s.turn;
const pair = (v, a, b) =>
  (v.a === a && v.b === b) || (v.a === b && v.b === a);
const validRival = (s, o, b) => b !== o && s.gangs.includes(b);
const factor = (s, o) => o === 1 ? 1 : T.ai[s.level].pay;
const validHp = (v, n) =>
  Array.isArray(v) && v.length === n && Array.from(v).every(Number.isFinite);
const owns = (s, o, i) => town(s) && !!o && s.own[i] === o;
const perk = (a, k) => !!a?.leader?.perks.includes(k);
const master = (s, o) => town(s) && s.boss?.[o] || 0;
const side = (s, o) => master(s, o) || o;
const allied = (s, a, b) => !!a && !!b && side(s, a) === side(s, b);
const frozenPair = (s, a, b) => !!(master(s, a) || master(s, b));
const subjects = (s, o) => s.gangs.filter(b => master(s, b) === o);
const totalBlocks = (s, o) => !town(s) ? count(s, o) :
  master(s, o) ? 0 :
    count(s, o) + subjects(s, o).reduce((n, b) => n + count(s, b), 0);
const treaty = (s, a, b, turn = s.turn) =>
  s.truce.find(v => pair(v, a, b) && (v.frozen || v.until > turn));
const specialKind = k => Object.hasOwn(BATTLE_KIND, k);
const extraCount = a => a.squads.filter(q => q.boss != null).length;
const normalCount = a => a.squads.length - extraCount(a);
const hasKind = (a, kind) => a.squads.some(q => q.kind === kind && q.hp > 0);
const hidden = (s, a) => town(s) && a.stance === 'ambush' && live(a);
const xpGain = (s, o) => rich(s, o) ? T.moneyXp : 1;
const levelFor = xp =>
  Math.min(T.maxLeader, 1 + Math.floor(xp / T.leaderXp));
const lootValue = (a, i) => rate(i) * T.lootTurns *
  (perk(a, 'collector') ? 1.5 : 1);

function squad(kind) {
  const q = { kind, hp: T.maxHp, rank: 0 };
  if (specialKind(kind)) {
    const info = Object.values(SPECIAL).find(v => v.kind === kind);
    q.name = info.name;
    q.battleKind = BATTLE_KIND[kind];
  } else if (advancedKind(kind)) {
    q.name = ADVANCED[kind].name;
    q.battleKind = ADVANCED[kind].battleKind;
  }
  return q;
}

function unlockedKind(s, o, kind) {
  return T.kinds.includes(kind) || (town(s) && (
    kind === SPECIAL[styleOf(s, o)].kind ||
    (advancedKind(kind) && s.G[o].barracks >= ADVANCED[kind].level)
  ));
}

function squadWhy(s, a, kind, n) {
  if (!a || a.o !== 1) return 'Choose one of your crews.';
  if (s.phase !== 'you' || s.pick) return 'Finish the current choice first.';
  if (!ready(a)) return unavailable(s, a, a.at);
  if (a.at !== home(s, 1)) return 'Squad changes are available at home.';
  if (!unlockedKind(s, a.o, kind)) {
    return town(s) && advancedKind(kind) ?
      `Upgrade Barracks to level ${ADVANCED[kind].level}.` :
      'Choose a squad and a kind.';
  }
  if (n !== undefined) {
    if (!Number.isInteger(n) || !a.squads[n]) return 'Choose a squad and a kind.';
    if (a.squads[n].boss != null) return 'This squad belongs to a recruited boss.';
    if (a.squads[n].kind === kind) return 'That squad is already set.';
  }
  if (advancedKind(kind) && a.squads.some(q => q.kind === kind)) {
    return kind === 'tank' ? 'One Tank per crew.' : 'One Drone squad per crew.';
  }
  if (specialKind(kind) &&
      a.squads.some(q => q.boss == null && specialKind(q.kind))) {
    return 'One special squad per crew.';
  }
  if (n === undefined &&
      !a.squads.some(q => q.boss == null && q.kind !== kind)) {
    return 'That squad is already set.';
  }
  return '';
}

export function squadKinds(S, armyId, n) {
  const s = migrate(S);
  const a = army(s, typeof armyId === 'object' ? armyId?.id : armyId);
  if (!a || a.o !== 1) return [];
  const list = T.kinds.map(kind => ({ kind, ...BASIC_SQUADS[kind] }));
  if (town(s)) {
    list.push(specialSquad(s.style));
    for (const [kind, { name, text }] of Object.entries(ADVANCED)) {
      list.push({ kind, name, text });
    }
  }
  return list.map(info => {
    const why = squadWhy(s, a, info.kind, n);
    return { ...info, can: !why, why };
  });
}

function changeKind(q, kind) {
  const next = squad(kind);
  next.hp = q.hp;
  delete q.name;
  delete q.battleKind;
  Object.assign(q, next);
}

function hash(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

function random(s) {
  s.rng = (s.rng + 0x9e3779b9) >>> 0;
  return hash(s.rng) / 4294967296;
}

function roll(s) {
  return Math.floor(random(s) * 100);
}

function guards(s, i) {
  const x = hash(s.seed ^ Math.imul(i, 0x9e3779b1));
  return Array.from({ length: T.guardCount }, (_, n) =>
    T.kinds[hash(x + n) % T.kinds.length]);
}

function emit(s, events, k, text, data = {}) {
  const e = { ...data, k, t: k, text };
  if (e.by == null && e.o != null) e.by = e.o;
  events.push(e);
  s.log.push({
    turn: s.turn, k, text, i: e.i ?? null, by: e.by ?? null
  });
  if (s.log.length > T.logLimit) s.log.shift();
  return e;
}

function say(s, events, o, text, data = {}) {
  emit(s, events, 'say', `${who(o)}: ${text}`, { by: o, ...data });
}

function group(o) {
  return {
    cash: T.cash + (o === 3 ? T.nikkiCash : 0),
    shop: 1, barracks: 1, guards: 1, built: false, hold: 0,
    fixerAt: 1, fails: 0, rampageAt: null, feudAt: null,
    brokeAt: null, ratUntil: 0, offerAt: null
  };
}

function crewId(o, n) {
  if (o === 4) return 10 + n;
  if (n === 2) return 6 + o;
  return o === 3 ? 5 + n : o + n * 2;
}

function newLeader(o, n) {
  return { name: T.leaderNames[o][n], xp: 0, level: 1, perks: [] };
}

function initCrew(a, n) {
  a.leader ??= newLeader(a.o, n);
  a.stance ??= 'guard';
  a.stunAt ??= null;
}

function makeArmy(s, o, n) {
  const a = {
    id: crewId(o, n),
    o, name: T.names[o][n],
    at: home(s, o),
    squads: T.initial[o].map(squad),
    done: false, held: false, out: 0, resting: false
  };
  if (town(s)) initCrew(a, n);
  return a;
}

function politics(s) {
  s.op = {};
  s.word = {};
  s.truce = [];
  s.offer = null;
  s.scout = {};
  s.sab = {};
  s.incidents = {};
  s.rampage = null;
  s.plans = {};
  for (const o of s.gangs) {
    s.op[o] = {};
    s.word[o] = 'solid';
    s.incidents[o] = {};
    for (const b of rivals(s, o)) s.op[o][b] = [];
  }
}

function initTown(s) {
  s.townRules = 7;
  s.since ??= Object.fromEntries(
    IDS.filter(i => s.own[i]).map(i => [i, s.turn])
  );
  s.pressure ??= { turn: s.turn, gangs: [], attacks: 0 };
  s.boss ??= {};
  s.raids ??= { shield: {}, best: {}, soft: {}, now: null, done: 0 };
  s.taken ??= {};
  s.locks ??= {};
  s.frozenOpinions ??= {};
  s.pick ??= null;
  for (const o of s.gangs) {
    s.taken[o] ??= {};
    s.locks[o] ??= {};
    s.G[o].buyAt ??= null;
    s.G[o].travelAt ??= null;
    s.G[o].hq ??= 1;
    for (const k of WORK_KEYS) s.G[o][k] ??= 0;
    s.G[o].used ??= s.G[o].built ? ['old'] : [];
    s.G[o].built = s.G[o].used.length >= builders(s, o);
    for (const a of s.armies.filter(a => a.o === o)) {
      const n = [0, 1, 2].find(n => crewId(o, n) === a.id);
      initCrew(a, n ?? 0);
    }
  }
}

export function newGame({
  seed = 1, level = 'normal', free = false, style = 'muscle',
  map = 'corner'
} = {}) {
  useMap(map);
  seed = Number(seed) >>> 0;
  if (!Object.hasOwn(T.ai, level)) level = 'normal';
  if (!Object.hasOwn(STYLE, style) ||
      (map !== 'town' && style === 'money')) style = 'muscle';
  const s = {
    v: T.version, seed, rng: hash(seed), turn: 1, level, free: !!free,
    style, gangs: [1, 2, 3], home: { ...HOME },
    phase: 'you', G: {},
    own: Object.fromEntries(IDS.map(i => [i, 0])),
    armies: [], claim: null, defend: null, looted: {}, plan: null, log: [],
    stats: {
      fights: 0, wins: 0, losses: 0, takes: 0, loots: 0,
      changes: 0, completed: 0, endless: false, winner: 0
    }
  };
  if (map === 'town') {
    s.map = 'town';
    s.gangs.push(4);
    s.stats.border = false;
  }
  politics(s);
  for (const o of s.gangs) {
    s.G[o] = group(o);
    if (town(s)) s.G[o].hq = 1;
    for (const i of START[o]) s.own[i] = o;
    s.armies.push(makeArmy(s, o, 0));
  }
  if (town(s)) initTown(s);
  pay(s, 1, []);
  announce(s, []);
  return s;
}

function migrateTown(S) {
  if (S.townRules === 7) return S;
  const s = clone(S);
  if ([5, 6].includes(S.townRules)) {
    initTown(s);
    return s;
  }

  // Keep old levels, earned abilities and progress towards the next level.
  for (const a of s.armies) {
    if (!a.leader) continue;
    const l = a.leader;
    const old = l.xp;
    const levels = Math.floor(old / 2);
    l.xp = levels * T.leaderXp +
      Math.round((old - levels * 2) * T.leaderXp) / 2;
    l.level = levelFor(l.xp);
    // A saved choice must remain available, never create a new one here.
    if (l.level > Math.min(T.maxLeader, levels + 1)) {
      l.xp = (levels + 1) * T.leaderXp - 0.5;
      l.level = levelFor(l.xp);
    }
  }

  if (S.townRules !== 4 && !s.gangs.includes(4)) {
    delete s.home[4];
    const free = START[4].every(i =>
      s.own[i] === 0 && s.claim?.i !== i);
    if (free) {
      s.gangs.push(4);
      s.home[4] = HOME[4];
      s.G[4] = { ...group(4), hq: 1 };
      s.word[4] = 'solid';
      s.op[4] = {};
      s.incidents[4] = {};
      for (const o of rivals(s, 4)) {
        s.op[o][4] = [];
        s.op[4][o] = [];
      }
      for (const i of START[4]) s.own[i] = 4;
      s.armies.push(makeArmy(s, 4, 0));
    }
  }
  initTown(s);
  if (s.defend) {
    const d = s.defend;
    const a = army(s, d.army);
    if (a) {
      const shown = forecast(s, a, d.i, d.path);
      const actual = forecast(s, a, d.i, d.path, true);
      d.pct = actual.pct;
      if (actual.ambush) d.shownPct = shown.pct;
    }
  }
  return s;
}

export function migrate(S) {
  selectMap(S);
  if (S?.map === 'town') return migrateTown(S);
  if (S?.v !== 1) return S;
  const s = clone(S);
  s.v = 2;
  s.style = 'muscle';
  s.gangs = [1, 2];
  s.home = { 1: HOME[1], 2: HOME[2] };
  for (const o of s.gangs) s.G[o] = { ...group(o), ...s.G[o] };

  const free = i => !s.own[i] && i !== MARK && i !== s.claim?.i;
  const place = [57, 58].find(free) ??
    IDS.find(i => free(i) && hops(i, HOME[1]) === 2 &&
      hops(i, HOME[2]) === 2);

  if (place != null) {
    s.gangs.push(3);
    s.home[3] = place;
    s.G[3] = group(3);
    s.own[place] = 3;
    if (place === 57 && free(58)) s.own[58] = 3;
    s.armies.push(makeArmy(s, 3, 0));
  }
  politics(s);
  if (s.plan) s.plans[2] = { ...s.plan };
  if (s.defend) {
    s.defend.by = 2;
    const d = s.defend;
    d.pct = forecast(s, army(s, d.army), d.i, d.path).pct;
  }
  return s;
}

function perkOptions(a) {
  const l = a.leader;
  if (!l) return null;
  if (l.level >= 3 && !l.perks.length) return ['roadboss', 'bulldog'];
  if (l.level >= 6 && l.perks.length === 1) {
    return a.id % 2 ? ['ghost', 'collector'] : ['medic', 'veteran'];
  }
  return null;
}

function findPick(s) {
  if (!town(s) || s.phase !== 'you') return;
  s.pick = null;
  for (const a of s.armies) {
    if (a.o !== 1) continue;
    const options = perkOptions(a);
    if (options) {
      s.pick = { army: a.id, options };
      return;
    }
  }
}

function earn(s, a, events) {
  if (!town(s) || !a) return;
  const l = a.leader;
  const before = l.level;
  l.xp += xpGain(s, a.o);
  l.level = levelFor(l.xp);
  if (l.level > before) {
    emit(s, events, 'level',
      `${l.name} reached level ${l.level}.`,
      { o: a.o, army: a.id, level: l.level });
  }
  if (a.o !== 1) {
    let options;
    while ((options = perkOptions(a))) {
      l.perks.push(options[0]);
      emit(s, events, 'perk', `${l.name} learned ${PERKS[options[0]]}.`,
        { o: a.o, army: a.id, perk: options[0] });
    }
  }
}

function choosePerk(s, action, events) {
  const p = s.pick;
  if (!p || action.army !== p.army || !p.options.includes(action.k)) {
    return 'Choose one of the two abilities for this leader.';
  }
  const a = army(s, p.army);
  a.leader.perks.push(action.k);
  emit(s, events, 'perk',
    `${a.leader.name} learned ${PERKS[action.k]}.`,
    { o: 1, army: a.id, perk: action.k });
  findPick(s);
  return '';
}

export function leaders(S, o = 1) {
  const s = migrate(S);
  if (!town(s)) return [];
  return s.armies.filter(a => a.o === o).map(a => {
    const { name, level, xp, perks } = a.leader;
    return {
      army: a.id, name, level, xp,
      next: level < T.maxLeader ? level * T.leaderXp : null,
      perks: perks.slice(),
      canPick: s.phase === 'you' && s.pick?.army === a.id
    };
  });
}

export function vassals(S) {
  const s = migrate(S);
  return town(s) ? { ...s.boss } : {};
}

function districtInfo(s, k) {
  const { name, landmark, ids } = DISTRICTS[k];
  const counts = { 1: 0, 2: 0, 3: 0 };
  if (s.gangs.includes(4)) counts[4] = 0;
  let total = 0;
  for (const i of ids) {
    if (safe(s, i)) continue;
    total++;
    const o = s.own[i];
    if (o) counts[o]++;
  }
  const owner = total ? s.gangs.find(o => counts[o] === total) || 0 : 0;
  return { k, name, landmark, ids: ids.slice(), owner, counts };
}

export function districts(S) {
  const s = migrate(S);
  return DISTRICTS.map((d, k) => districtInfo(s, k));
}

export function room(S, o = 1) {
  const s = migrate(S);
  const nextAt = town(s) && s.G[o].hq < T.hqRoom.length ?
    s.G[o].hq + 1 : null;
  return {
    held: held(s, o), max: maximum(s, o),
    nextAt, nextMax: nextAt === null ? null : T.hqRoom[nextAt - 1]
  };
}

function previewRoom(s, o) {
  const have = held(s, o);
  if (!town(s)) return { have, max: T.maxBlocks };
  return { have, ...room(s, o) };
}

function roomInfo(s, a, i) {
  const space = previewRoom(s, a.o);
  const lootOnly = full(s, a.o, i);
  const upgrade = town(s) && lootOnly ?
    base(s, a.o).find(b => b.k === 'hq') : null;
  return {
    ...space,
    lootOnly,
    canTake: !lootOnly,
    canLoot: !(s.looted[i]?.until > s.turn),
    text: lootOnly ? 'No room: you can only loot this' : '',
    upgrade: upgrade ? {
      ...upgrade,
      action: upgrade.can && a.o === 1 ? { t: 'build', k: 'hq' } : null
    } : null
  };
}

export function roomBlock(S, armyId, i) {
  const s = migrate(S);
  const id = typeof armyId === 'object' ? armyId?.id : armyId;
  const a = army(s, id);
  if (!a || !validTile(i) || safe(s, i) || s.own[i] === a.o) return null;
  return roomInfo(s, a, i);
}

export function goal(S) {
  const s = migrate(S);
  return {
    kind: MAP.goal,
    need: town(s) ? T.townWin : T.hold,
    hold: Object.fromEntries(s.gangs.map(o => [o, s.G[o].hold])),
    ...(town(s) ? {
      blocks: Object.fromEntries(s.gangs.map(o => [o, totalBlocks(s, o)]))
    } : {}),
    text: town(s) ?
      `Hold ${T.townWin} blocks for ${T.hold} turns in a row.` :
      `Hold Downtown West for ${T.hold} turns in a row.`
  };
}

function reason(s, a, b, why, n, turns = 0) {
  if (!validRival(s, a, b) || frozenPair(s, a, b)) return;
  const r = { why, n };
  if (turns) r.until = s.turn + turns;
  s.op[a][b].push(r);
}

function leader(s) {
  return s.gangs.slice().sort((a, b) =>
    totalBlocks(s, b) - totalBlocks(s, a) ||
    (!town(s) ? Number(s.own[MARK] === b) - Number(s.own[MARK] === a) : 0) ||
    a - b)[0];
}

function watching(s) {
  return town(s) && s.stats.border &&
    totalBlocks(s, 1) >= T.border &&
    rivals(s, 1).every(o => totalBlocks(s, 1) > totalBlocks(s, o));
}

function pressureAllowed(s, o, owner) {
  if (!town(s) || !owner || side(s, owner) !== 1) return true;
  const p = s.pressure;
  if (!p || p.turn !== s.turn || !p.attacks) return true;

  // A second gang only joins while the player has a clear lead.
  if (!watching(s) && !p.gangs.includes(o)) return false;
  if (s.turn > T.lateTurn + 20) return p.attacks < 1;
  const limit = s.level === 'easy' ? 1 :
    s.level === 'hard' ? (watching(s) ? 4 : 2) :
      watching(s) ? 2 : 1;
  return p.attacks < limit;
}

function recordPressure(s, o, owner) {
  if (!town(s) || o === 1 || !owner || side(s, owner) !== 1) return;
  if (s.pressure.turn !== s.turn) {
    s.pressure = { turn: s.turn, gangs: [], attacks: 0 };
  }
  s.pressure.attacks++;
  if (!s.pressure.gangs.includes(o)) s.pressure.gangs.push(o);
}

function border(s, events) {
  if (!town(s) || s.stats.border || totalBlocks(s, 1) < T.border) return;
  s.stats.border = true;
  emit(s, events, 'border',
    `Boss of the Border! You hold ${T.border} blocks.`, { o: 1 });
  emit(s, events, 'watch', s.gangs.includes(4) ?
    'Dozer, Nikki and Duke are watching you now.' :
    'Dozer and Nikki are watching you now.', { o: 1 });
}

function rawOpinion(s, a, b) {
  return (s.op[a]?.[b] || []).filter(r => r.until == null || active(s, r));
}

function atWar(s, a, b) {
  return a !== b && !allied(s, a, b) && !treaty(s, a, b) &&
    [...rawOpinion(s, a, b), ...rawOpinion(s, b, a)]
      .some(r => r.n < 0);
}

export function opinion(S, a, b) {
  const s = migrate(S);
  if (!s.gangs.includes(a) || !validRival(s, a, b)) {
    return { score: 0, reasons: [] };
  }
  const saved = s.frozenOpinions?.[`${a}/${b}`];
  if (saved) return clone(saved);
  const reasons = rawOpinion(s, a, b).map(({ why, n }) => ({ why, n }));
  if (treaty(s, a, b)) reasons.push({ why: 'Truce', n: 2 });
  if (s.word[b] === 'rat') reasons.push({ why: 'Rat', n: -2 });
  const l = leader(s);
  if (a !== l && b !== l && atWar(s, a, l) && atWar(s, b, l)) {
    reasons.push({ why: 'We share an enemy', n: 1 });
  }
  return { score: reasons.reduce((v, r) => v + r.n, 0), reasons };
}

function cannotDeal(s, a, b) {
  if (!validRival(s, a, b)) return 'Choose another gang.';
  if (frozenPair(s, a, b)) return 'This gang works for another boss.';
  if (treaty(s, a, b)) return 'You already have a truce.';
  if (s.word[a] === 'rat' || s.word[b] === 'rat') {
    return 'No deals while either gang has a bad name.';
  }
  return '';
}

export function deals(S) {
  const s = migrate(S);
  return rivals(s, 1).map(o => {
    const v = treaty(s, 1, o);
    const why = s.phase !== 'you' || s.pick ? 'Finish this choice first.' :
      cannotDeal(s, 1, o);
    return {
      with: o, kind: 'truce', active: !!v, until: v?.until ?? null,
      canOffer: !why, why,
      ...(town(s) ? { frozen: frozenPair(s, 1, o) } : {})
    };
  });
}

function makeTruce(s, a, b, events) {
  const until = s.turn + T.truce;
  s.truce.push({ a, b, until });
  for (const [x, y] of [[a, b], [b, a]]) {
    s.op[x][y] = s.op[x][y].filter(r => r.why !== 'You took my block');
  }
  if (s.offer && pair({ a, b }, 1, s.offer.from)) s.offer = null;
  emit(s, events, 'truce',
    `${who(a)} and ${who(b)} agreed to a truce for ${T.truce} turns.`,
    { by: a, with: b, until });
}

function considering(s, o, from) {
  const view = opinion(s, o, from);
  const fewest = rivals(s, o).every(b => count(s, o) < count(s, b));
  const top = view.reasons.slice().sort((a, b) => Math.abs(b.n) - Math.abs(a.n))[0];
  const yes = !cannotDeal(s, o, from) && (view.score >= 0 || fewest);
  let line;
  if (o === 4) line = yes ? 'Those terms are acceptable.' : 'The price is too high.';
  else if (fewest && view.score < 0) line = 'I need time to get back on my feet.';
  else if (top) line = `${top.why}.`;
  else line = o === 3 ? 'We can help each other.' : 'Fine by me.';
  return { yes, line };
}

function offerTo(s, from, to, events) {
  const why = cannotDeal(s, from, to);
  if (why) return why;
  const { yes, line } = considering(s, to, from);
  emit(s, events, 'offer',
    `${who(to)}: ${yes ? 'Yes.' : 'No.'} ${line}`,
    { by: to, from, to, kind: 'truce', yes });
  if (yes) makeTruce(s, from, to, events);
  return '';
}

function answer(s, yes, events) {
  const v = s.offer;
  if (!v || v.until < s.turn) return 'There is no offer to answer.';
  if (typeof yes !== 'boolean') return 'Choose Yes or No.';
  if (yes) {
    const why = cannotDeal(s, 1, v.from);
    if (why) return why;
    makeTruce(s, 1, v.from, events);
  } else {
    emit(s, events, 'answer', `You turned down ${who(v.from)}.`, {
      by: 1, with: v.from, yes
    });
  }
  s.offer = null;
  return '';
}

function breakTruce(s, o, b, events) {
  if (frozenPair(s, o, b)) return 'This truce is frozen.';
  if (!treaty(s, o, b)) return 'There is no truce to break.';
  s.truce = s.truce.filter(v => !pair(v, o, b));
  const g = s.G[o];
  const repeat = g.brokeAt != null && s.turn - g.brokeAt < T.wordWindow;
  g.brokeAt = s.turn;
  if (repeat) {
    g.ratUntil = s.turn + T.rat;
    s.word[o] = 'rat';
    if (o === 1 || s.offer?.from === o) s.offer = null;
  } else {
    s.word[o] = 'shaky';
  }
  reason(s, b, o, 'Broke our truce', -4);
  emit(s, events, 'breakTruce',
    `${who(o)} broke the truce with ${subject(b)}. ` +
    (repeat ? 'Rat for 8 turns. Guards lose 25% and deals are off.' :
      'One more broken promise within 20 turns makes a rat.'),
    { by: o, with: b, word: s.word[o] });
  return '';
}

function incident(s, o, target, kind, i) {
  if (!target || target === o || frozenPair(s, o, target)) return;
  s.incidents[o][target] = {
    turn: s.turn, kind, i, used: false
  };
}

function canFrame(s, o, target, as) {
  const v = s.incidents[o]?.[target];
  return validRival(s, o, target) && validRival(s, o, as) &&
    !frozenPair(s, o, target) && !master(s, as) &&
    target !== as && v && !v.used && s.turn - v.turn <= 3;
}

function odds(s, o, target) {
  const den = s.G[o].guards - s.G[target].guards;
  const style = schemer(s, o) ? 10 : rich(s, o) ? 0 : -10;
  const protection = owns(s, target, 16) ? 15 : 0;
  return Math.max(20, Math.min(95,
    Math.round(65 + 5 * den + style - protection)));
}

const JOBS = {
  scout: {
    name: 'Scout',
    text: 'See their cash, plan and squads for 3 turns.'
  },
  sabotage: {
    name: 'Sabotage',
    text: 'Cut a block’s guard strength by 30% for 2 turns.'
  },
  frame: {
    name: 'Frame',
    text: 'Blame another gang for your last hit. Their opinion drops by 3.'
  }
};

export function schemes(S, o = 1) {
  const s = migrate(S);
  if (!s.gangs.includes(o)) return [];
  const g = s.G[o];
  return Object.entries(JOBS).map(([kind, job]) => {
    const targets = [];
    for (const target of rivals(s, o)) {
      if (frozenPair(s, o, target)) continue;
      const pct = odds(s, o, target);
      if (kind === 'scout') {
        targets.push({ target, pct, name: who(target) });
      } else if (kind === 'sabotage') {
        for (const i of IDS) {
          if (s.own[i] !== target) continue;
          targets.push({ target, i, pct, name: NAME[i] });
        }
      } else {
        for (const as of rivals(s, o)) {
          if (canFrame(s, o, target, as)) {
            targets.push({
              target, as, pct,
              name: `Blame ${subject(as)} for the hit on ${subject(target)}`
            });
          }
        }
      }
    }
    const why = s.phase !== 'you' || s.pick ? 'Finish this choice first.' :
      s.turn < g.fixerAt ? `Your Fixer is back on turn ${g.fixerAt}.` :
      !targets.length ? (kind === 'frame' ?
        'You need a recent hit and another gang to blame.' :
        'There is no target.') : '';
    return {
      kind, ...job, ready: !why, why,
      pct: targets[0]?.pct ?? 0, targets
    };
  });
}

function scheme(s, o, action, events) {
  const { kind, target, i, as } = action;
  const job = schemes(s, o).find(x => x.kind === kind);
  if (!job) return 'Choose a job for your Fixer.';
  if (!job.ready) return job.why;
  const pick = job.targets.find(x => x.target === target &&
    (kind !== 'sabotage' || x.i === i) &&
    (kind !== 'frame' || x.as === as));
  if (!pick) return 'Choose a valid target for this job.';

  const g = s.G[o];
  const pct = pick.pct;
  const r = roll(s);
  const won = r < pct;
  const sooner = Number(owns(s, o, 158));
  g.fixerAt = s.turn + (schemer(s, o) ? 2 : 3) - sooner;
  const data = { by: o, o, kind, target, pct, roll: r, won };
  if (kind === 'sabotage') data.i = i;
  if (kind === 'frame') data.as = as;

  let text;
  if (!won) {
    reason(s, target, o, 'Caught your Fixer', -2, T.grudge);
    g.fails++;
    text = o === 1 ? `${who(target)} caught your Fixer.` :
      `${who(o)}'s Fixer got caught by ${subject(target)}.`;
    if (g.fails >= 2) {
      g.fails = 0;
      g.fixerAt = s.turn + 3 - sooner;
      text += ` The Fixer is out for ${3 - sooner} turns.`;
    }
  } else {
    g.fails = 0;
    if (kind === 'scout') {
      s.scout[o] = { target, until: s.turn + 3 };
      text = o === 1 ? `You can see ${who(target)}'s plans for 3 turns.` :
        `${who(o)}: I know where to look.`;
    } else if (kind === 'sabotage') {
      s.sab[i] = { until: s.turn + 2 };
      incident(s, o, target, kind, i);
      text = o === 1 ? `You weakened the guards at ${NAME[i]}.` :
        `Someone cut the guards at ${NAME[i]} by 30%.`;
    } else {
      s.incidents[o][target].used = true;
      reason(s, target, as, `Framed by ${who(as)}`, -3);
      text = o === 1 ?
        `${who(target)} blames ${who(as)} for your last hit.` :
        target === 1 ? `The proof points to ${who(as)}.` :
          `${who(target)}: Somebody told me it was ${subject(as)}.`;
    }
  }
  emit(s, events, 'scheme', text, data);
  return '';
}

function cooldown(s, at, turns) {
  return at == null ? 0 : Math.max(0, at + turns - s.turn);
}

function buyCost(s, i) {
  return s.free ? 0 : rate(i) * T.buyTurns;
}

function buyWhy(s, o, i) {
  if (!rich(s, o)) return 'Buy out belongs to the Money style.';
  if (s.G[o].buyAt === s.turn) return 'You already bought a block this turn.';
  if (!validTile(i) || s.own[i] !== 0 || safe(s, i)) {
    return 'Choose a block held by locals.';
  }
  if (!NB[i].some(j => s.own[j] === o)) {
    return 'Choose a block next to your land.';
  }
  if (full(s, o, i)) return 'Upgrade your HQ for more room.';
  const cost = buyCost(s, i);
  if (s.G[o].cash < cost) return `Save ${money(cost - s.G[o].cash)} more.`;
  return '';
}

function buyTargets(s, o) {
  if (!rich(s, o)) return [];
  return IDS.filter(i => !buyWhy(s, o, i))
    .map(i => ({ i, cost: buyCost(s, i), pay: rate(i), name: NAME[i] }));
}

function buyout(s, o, i, events) {
  const why = buyWhy(s, o, i);
  if (why) return why;
  const cost = buyCost(s, i);
  s.G[o].cash -= cost;
  s.G[o].buyAt = s.turn;
  s.own[i] = o;
  s.since[i] = s.turn;
  s.stats.takes++;
  if (o === 4) say(s, events, o, 'Everything has a price.', { i });
  emit(s, events, 'buyout',
    `${who(o)} bought ${NAME[i]} for ${money(cost)}.`,
    { o, i, cost, previous: 0 });
  if (o === 1) border(s, events);
  return '';
}

function feudTreaty(s, o) {
  return s.truce.find(x => x.a !== o && x.b !== o &&
    !frozenPair(s, x.a, x.b) && active(s, x));
}

export function specials(S, o = 1) {
  const s = migrate(S);
  if (!s.gangs.includes(o)) return [];
  const g = s.G[o];
  const pending = s.phase !== 'you' || !!s.pick;
  if (rich(s, o)) {
    const targets = buyTargets(s, o);
    const why = pending ? 'Finish this choice first.' :
      g.buyAt === s.turn ? 'You already bought a block this turn.' :
      held(s, o) >= maximum(s, o) ? 'Upgrade your HQ for more room.' :
      !targets.length ? 'There is no affordable neighbouring block.' : '';
    return [{
      kind: 'buyout', name: 'Buy out', text: STYLE.money.move,
      ready: !why, why, targets
    }];
  }
  const feud = schemer(s, o);
  const kind = feud ? 'feud' : 'rampage';
  const wait = feud ? cooldown(s, g.feudAt, T.feud) :
    cooldown(s, g.rampageAt, T.rampage);
  const v = feudTreaty(s, o);
  const a = army(s, s.rampage?.army);
  const why = pending ? 'Finish this choice first.' :
    master(s, o) && feud ? 'This gang works for another boss.' :
    wait ? `Ready on turn ${s.turn + wait}.` :
    feud && !v ? 'The other gangs need a truce first.' :
    !feud && (!a || a.o !== o || !live(a) || !a.done ||
      s.rampage.turn !== s.turn) ? 'Win an attack first.' : '';
  return [{
    kind, name: feud ? 'Force a feud' : 'Rampage',
    text: STYLE[styleOf(s, o)].move, ready: !why, why
  }];
}

function special(s, o, action, events) {
  const move = specials(s, o)[0];
  if (!move || action.t !== move.kind) return 'That move belongs to another style.';
  if (!move.ready) return move.why;
  if (action.t === 'buyout') return buyout(s, o, action.i, events);
  if (action.t === 'rampage') {
    if (action.army !== s.rampage.army) return 'Choose the crew that just won.';
    const a = army(s, action.army);
    a.done = false;
    a.held = false;
    s.G[o].rampageAt = s.turn;
    s.rampage = null;
    emit(s, events, 'rampage',
      o === 1 ? `${a.name} can act again.` : 'Dozer: We’re going again!',
      { by: o, army: a.id });
  } else {
    const { a, b } = action;
    if (!validRival(s, o, a) || !validRival(s, o, b) ||
        a === b || frozenPair(s, a, b) || !treaty(s, a, b)) {
      return 'Choose two other gangs with a truce.';
    }
    s.truce = s.truce.filter(v => !pair(v, a, b));
    reason(s, a, b, 'Forced into a feud', -2);
    reason(s, b, a, 'Forced into a feud', -2);
    s.G[o].feudAt = s.turn;
    emit(s, events, 'feud',
      o === 1 ? `You ended the truce between ${who(a)} and ${who(b)}.` :
        `Nikki: ${who(a)} and ${who(b)} won’t be friends for long.`,
      { by: o, a, b });
  }
  return '';
}

function expire(s, events) {
  for (const v of s.truce) {
    if (v.frozen) continue;
    if (!active(s, v)) {
      emit(s, events, 'expired',
        `The truce between ${who(v.a)} and ${who(v.b)} ended.`,
        { by: v.a, with: v.b });
    }
  }
  s.truce = s.truce.filter(v => v.frozen || active(s, v));
  for (const o of s.gangs) {
    const g = s.G[o];
    for (const b of rivals(s, o)) {
      if (!frozenPair(s, o, b)) s.op[o][b] = rawOpinion(s, o, b);
      const v = s.incidents[o][b];
      if (v && s.turn - v.turn > 3) delete s.incidents[o][b];
    }
    if (s.word[o] === 'rat' && s.turn >= g.ratUntil) {
      s.word[o] = 'solid';
      emit(s, events, 'word', `${who(o)} can make deals again.`, { by: o });
    }
    if (s.word[o] === 'shaky' && s.turn - g.brokeAt >= T.wordWindow) {
      s.word[o] = 'solid';
    }
    if (!active(s, s.scout[o])) delete s.scout[o];
  }
  for (const [i, v] of Object.entries(s.sab)) {
    if (!active(s, v)) delete s.sab[i];
  }
  if (s.offer && s.offer.until < s.turn) s.offer = null;
  s.rampage = null;
}

function grossIncome(s, o) {
  const f = factor(s, o);
  const owners = town(s) ? districts(s).map(d => d.owner) : [];
  let blocks = 0;
  for (const i of IDS) {
    if (s.own[i] !== o || s.looted[i]?.noPay > s.turn) continue;
    const bonus = owners[DISTRICT[i]] === o ? T.districtPay : 1;
    blocks += rate(i) * bonus;
  }
  blocks = Math.round(blocks * f);
  const shop = Math.round(T.shop * T.shopGrowth ** (s.G[o].shop - 1) * f);
  if (!town(s)) return { total: blocks + shop, blocks, shop };
  const landmarks = (owns(s, o, 134) ? 3000 : 0) +
    (owns(s, o, 299) ? 4000 : 0);
  const g = s.G[o];
  const oil = g.pump ?
    Math.round(WORKS.pump.pay * WORKS.pump.growth ** (g.pump - 1) * f) : 0;
  const base = blocks + shop + landmarks + oil;
  const refined = Math.round(base * WORKS.refinery.rate * g.refinery);
  const gross = Math.round((base + refined) * (rich(s, o) ? T.moneyIncome : 1));
  return {
    blocks, shop, landmarks, oil, refined, bonus: gross - base - refined, gross,
    tribute: master(s, o) ? Math.round(gross * T.tribute) : 0
  };
}

export function income(S, o = 1) {
  const s = migrate(S);
  const v = grossIncome(s, o);
  if (!town(s)) return v;
  const received = subjects(s, o).reduce((n, b) =>
    n + grossIncome(s, b).tribute, 0);
  return { ...v, received, total: v.gross - v.tribute + received };
}

function pay(s, o, events) {
  const v = grossIncome(s, o);
  const amount = town(s) ? v.gross - v.tribute : v.total;
  s.G[o].cash += amount;
  emit(s, events, 'pay', `${who(o)} got ${money(amount)}.`, { o, amount });
  if (v.tribute) {
    const to = master(s, o);
    s.G[to].cash += v.tribute;
    emit(s, events, 'tribute',
      `${who(o)} paid ${subject(to)} ${money(v.tribute)}.`,
      { o, to, amount: v.tribute });
  }
}

function effect(s, k, level, f) {
  if (isWork(k)) {
    const w = WORKS[k];
    if (!level) return 'Not built yet';
    if (k === 'pump') return `${money(Math.round(w.pay * w.growth ** (level - 1) * f))} a turn`;
    if (w.raid) {
      const [near, power] = raidSim.gunStats(k, V5[level]);
      return `${power} damage a second, reaches ${near} m`;
    }
    if (k === 'garage') return `Hurt crews heal ${w.heal * level}% more each turn`;
    if (k === 'refinery') return `${Math.round(w.rate * level * 100)}% more pay from everything`;
    return `Crews fight ${Math.round(w.rate * level * 100)}% harder`;
  }
  if (k === 'shop') {
    return `${money(Math.round(T.shop * T.shopGrowth ** (level - 1) * f))} a turn`;
  }
  if (k === 'hq') return `Room for ${T.hqRoom[level - 1]} blocks`;
  if (k === 'guards') return `${T.defence[level - 1]} guard strength`;
  const crews = crewCount(s, level);
  const unlock = !town(s) ? '' :
    level === ADVANCED.drone.level ? ', unlocks Drones' :
    level === ADVANCED.tank.level ? ', unlocks Tanks' : '';
  return `${T.strength[level - 1]} strength, ${crews} ` +
    `${crews === 1 ? 'crew' : 'crews'}, ${slots(s, level)} squads each${unlock}`;
}

function upgradeCost(s, k, level) {
  if (level >= maxLevel(s, k) || s.free) return 0;
  if (k === 'hq') return T.hqCost[level - 1];
  if (isWork(k)) {
    return Math.round(WORKS[k].cost * 1.8 ** level / T.costRound) * T.costRound;
  }
  return Math.round(T.cost[k] * T.costGrowth ** (level - 1) /
    T.costRound) * T.costRound;
}

function hqNeed(g) {
  return Math.ceil(g.hq / 2);
}

export function base(S, o = 1) {
  const s = migrate(S);
  const g = s.G[o];
  const f = factor(s, o);
  const n = count(s, o);
  return (town(s) ? TOWN_KEYS : KEYS).map(k => {
    const level = g[k];
    const max = maxLevel(s, k);
    const need = k === 'hq' || isWork(k) ? 0 : T.needBlocks[level] || 0;
    const needHq = isWork(k) ? WORKS[k].hq + level : 0;
    const cost = upgradeCost(s, k, level);
    const required = k === 'hq' ? hqNeed(g) : 0;
    const why = level === max ? 'Fully upgraded.' :
      s.phase !== 'you' || s.pick ? 'Finish this turn first.' :
      g.built ? (town(s) ? 'Your builders are done for this turn.' :
        'One upgrade each turn.') :
      town(s) && g.used.includes(k) ? 'Done for now. Upgrade it again next turn.' :
      needHq > g.hq ? `Needs HQ level ${needHq}.` :
      g.barracks < required || g.guards < required ?
        `Upgrade Barracks and Guards to level ${required} first.` :
      n < need ? `Hold ${need} blocks first. You have ${n}.` :
      g.cash < cost ? `Save ${money(cost - g.cash)} more.` : '';
    return {
      k, name: LABEL[k], level, max,
      now: effect(s, k, level, f),
      next: level < max ? effect(s, k, level + 1, f) : null,
      cost, can: !why, why,
      ...(isWork(k) ? { say: WORKS[k].say } : {})
    };
  });
}

function build(s, o, k, events) {
  const b = base(s, o).find(x => x.k === k);
  if (!b?.can) return b?.why || 'Choose a base upgrade.';
  const g = s.G[o];
  g.cash -= b.cost;
  if (town(s)) {
    g.used.push(k);
    g.built = g.used.length >= builders(s, o);
  } else g.built = true;
  g[k]++;
  let text = g[k] === 1 ? `${who(o)} built a ${b.name}.` :
    `${who(o)} upgraded the ${b.name} to level ${g[k]}.`;
  if (k === 'barracks') {
    if (g[k] === T.secondCrew || town(s) && g[k] === T.thirdCrew) {
      const a = makeArmy(s, o, crewCount(s, g[k]) - 1);
      s.armies.push(a);
      text += ` ${a.name} arrived at home.`;
    }
    if (g[k] === T.fourthSquad || town(s) && g[k] === T.fifthSquad) {
      text += ' Each crew has room for one more squad.';
    }
    if (town(s) && g[k] === ADVANCED.drone.level) {
      text += ' Drones are now available.';
    }
    if (town(s) && g[k] === ADVANCED.tank.level) {
      text += ' Tanks are now available.';
    }
  }
  emit(s, events, 'build', text, { o, upgrade: k, level: g[k], cost: b.cost });
  return '';
}

function occupied(s, a, i) {
  return i !== home(s, a.o) &&
    s.armies.some(b => b !== a && b.o === a.o && b.at === i);
}

function canTarget(s, o, i, turn = s.turn) {
  const b = s.own[i];
  return b !== o && !safe(s, i) &&
    (!b || (!master(s, o) && !allied(s, o, b) && !treaty(s, o, b, turn))) &&
    (!master(s, o) || !full(s, o, i)) &&
    (town(s) || i !== MARK || o === 1 || b || turn >= T.ai[s.level].wait) &&
    !(o !== 1 && turn <= T.peace && side(s, b) === 1) &&
    (!full(s, o, i) || !(s.looted[i]?.until > turn));
}

function tankSlow(s, a) {
  return Number(town(s) && hasKind(a, 'tank'));
}

function moveRange(s, a) {
  return T.move - tankSlow(s, a);
}

function attackRange(s, a) {
  return T.attack - tankSlow(s, a) + Number(perk(a, 'roadboss')) +
    Number(a.at === 152 && owns(s, a.o, 152));
}

function routes(s, a, turn = s.turn, ignoreDone = false) {
  const result = { move: [], attack: [] };
  if (!a || !live(a) || (!ignoreDone && a.done)) return result;
  const range = attackRange(s, a);
  const movement = moveRange(s, a);
  const seen = new Set([a.at]);
  const queue = [[a.at]];
  for (let n = 0; n < queue.length; n++) {
    const path = queue[n];
    const at = path[path.length - 1];
    for (const i of NB[at]) {
      if (seen.has(i)) continue;
      if (s.own[i] === a.o) {
        if (path.length > Math.max(movement, range - 1)) continue;
        seen.add(i);
        const next = [...path, i];
        queue.push(next);
        if (path.length <= movement && !occupied(s, a, i)) {
          result.move.push({ i, path: next });
        }
      } else if (path.length <= range && canTarget(s, a.o, i, turn)) {
        seen.add(i);
        result.attack.push({ i, path: [...path, i] });
      }
    }
  }
  if (owns(s, a.o, 70) && s.G[a.o].travelAt !== turn) {
    const normal = new Set(result.move.map(r => r.i));
    for (const i of IDS) {
      if (s.own[i] !== a.o || i === a.at || normal.has(i) ||
          occupied(s, a, i)) continue;
      result.move.push({ i, path: [a.at, i], travel: true });
    }
  }
  return result;
}

export function moves(S, armyId) {
  const s = migrate(S);
  return s.phase === 'you' && !s.pick ? routes(s, army(s, armyId)) :
    { move: [], attack: [] };
}

function raw(s, a, defending = false) {
  const value = a.squads.reduce((sum, q) => {
    const bonus = town(s) && advancedKind(q.kind) ? ADVANCED[q.kind].strength :
      q.kind === 'wrecking' ? T.wreckingStrength :
      q.kind === 'security' && defending ? T.securityDefence : 1;
    return sum + q.hp / T.maxHp * (1 + q.rank * T.rank) * bonus;
  }, 0);
  let mil = a.o === 1 ? 1 : settings(s).mil;
  if (town(s) && a.o !== 1 && s.level === 'normal') {
    // Let small gangs clear nearby locals before their Barracks grow.
    const early = [0.82, 0.70, 0.58, 0.48, 0.42, 0.38, 0.38];
    mil = Math.max(mil, early[s.G[a.o].barracks - 1]);
  }
  const power = (muscle(s, a.o) ? 1.08 : 1) *
    (town(s) ? 1 + WORKS.depot.rate * s.G[a.o].depot : 1);
  return T.strength[s.G[a.o].barracks - 1] *
    mil * power * value / T.initialSquads *
    (perk(a, 'veteran') ? 1.10 : 1) *
    (defending && perk(a, 'bulldog') ? 1.25 : 1);
}

function ordinaryKind(k) {
  return k === 'wrecking' ? 'bruisers' :
    k === 'masked' ? 'bikers' :
    k === 'security' ? 'shields' : k;
}

function counter(a, b) {
  const left = ordinaryKind(a);
  const right = ordinaryKind(b);
  if (left === right) return 0;

  if (left === 'drone') {
    return right === 'tank' ? 1 : right === 'shooters' ? -1 : 0;
  }
  if (right === 'drone') {
    return left === 'tank' ? -1 : left === 'shooters' ? 1 : 0;
  }
  if (left === 'tank') return T.kinds.includes(right) ? 1 : 0;
  if (right === 'tank') return T.kinds.includes(left) ? -1 : 0;

  if (a === 'wrecking' && right === 'shields') return 2;
  if (b === 'wrecking' && left === 'shields') return -2;
  const x = T.kinds.indexOf(left);
  const y = T.kinds.indexOf(right);
  if (x < 0 || y < 0) return 0;
  return (x + 1) % T.kinds.length === y ? 1 :
    (y + 1) % T.kinds.length === x ? -1 : 0;
}

function matchup(kinds, opponents) {
  if (!kinds.length || !opponents.length) return 0;
  let value = 0;
  for (const k of kinds) {
    for (const enemy of opponents) value += counter(k, enemy);
  }
  return value / (kinds.length * opponents.length);
}

function defender(s, o, i, reveal = false) {
  if (!o) return null;
  let best = null;
  for (const a of s.armies) {
    if (a.o !== o || !live(a) || hops(a.at, i) > 1) continue;
    if (!reveal && hidden(s, a)) continue;
    if (!best || raw(s, a, true) > raw(s, best, true) ||
        (raw(s, a, true) === raw(s, best, true) && a.at === i)) best = a;
  }
  return best;
}

function ambusher(s, attacker, i) {
  if (!town(s)) return null;
  const owner = s.own[i];
  return s.armies.filter(a =>
    hidden(s, a) && !allied(s, a.o, attacker.o) &&
    !treaty(s, a.o, attacker.o) &&
    (!master(s, a.o) || a.o === owner) &&
    hops(a.at, i) <= 1)
    .sort((a, b) =>
      Number(b.o === owner) - Number(a.o === owner) ||
      raw(s, b, true) - raw(s, a, true) || a.id - b.id)[0] || null;
}

function guardFactor(s, o, i) {
  return (o && schemer(s, o) ? 0.9 : 1) *
    (o && s.word[o] === 'rat' ? 0.75 : 1) *
    (active(s, s.sab[i]) ? 0.7 : 1) *
    (shaken(s, o) ? RAID.soft : 1);
}
const shaken = (s, o) => town(s) && !!o && s.raids.soft[o] > s.turn;

function comeback(s, o) {
  return !!o && count(s, o) <=
    (town(s) ? T.townComebackBlocks : T.comebackBlocks);
}

function guardBonuses(s, o, i, attacker) {
  const west = owns(s, o, 63) && DISTRICT[i] === DISTRICT[63];
  const small = comeback(s, o);
  let masked = !!attacker && hasKind(attacker, 'masked');
  const result = [];
  function add(t, f) {
    if (masked) {
      masked = false;
      return;
    }
    result.push({ t, f });
  }

  if (west) add('Neighbourhood watch', 1.25);
  if (small) add('Last few blocks', T.comeback);
  if (!town(s) || !o) return result;

  const since = s.since?.[i];
  const atHome = i === home(s, o);

  // A home challenge is a fight against the boss, not a siege.
  if (!atHome && since != null && s.turn - since >= T.digTurns) {
    add('Dug in', o === 1 ? T.dugIn : 1.18);
  }
  if (o !== 1 && !atHome && small && s.turn < T.lateTurn &&
      hops(i, home(s, o)) <= 2) {
    add('Close to home', T.homeGuard);
  }
  return result;
}

function townGuard(s, owner, i, helper) {
  if (!owner) return { hq: 0, nearby: 0 };
  const g = s.G[owner];
  const homeFight = i === home(s, owner);
  const perLevel = owner === 1 ? T.playerHqGuard : T.hqGuard;
  const hq = (g.hq - 1) * perLevel * (homeFight ? 0.5 : 1);

  // Only count crews the player can see. The best helper fights separately.
  const nearby = s.armies.filter(a =>
    a.o === owner && a !== helper && live(a) && !hidden(s, a) &&
    hops(a.at, i) <= 2
  ).reduce((sum, a) => sum + raw(s, a, true) * T.nearbyGuard, 0);
  return { hq, nearby: homeFight ? nearby * 0.5 : nearby };
}

function battleSquad(q, defending) {
  const v = { ...q };
  if (advancedKind(q.kind)) {
    const info = ADVANCED[q.kind];
    v.name = info.name;
    v.battleKind = info.battleKind;
    v.strength = info.strength;
  } else if (specialKind(q.kind)) {
    v.battleKind = BATTLE_KIND[q.kind];
    v.name = Object.values(SPECIAL).find(x => x.kind === q.kind).name;
    v.strength = q.kind === 'wrecking' ? T.wreckingStrength :
      q.kind === 'security' && defending ? T.securityDefence : 1;
  }
  return v;
}

function defendingSquads(s, i, includeArmy, attacker = null, reveal = false) {
  const owner = s.own[i];
  const rank = owner ? s.G[owner].guards - 1 : landmark(i) ? 2 : 0;
  const trap = reveal && attacker ? ambusher(s, attacker, i) : null;
  const h = trap || defender(s, owner, i, reveal);
  const bonuses = town(s) ? guardBonuses(s, owner, i, attacker) : [];
  const bonus = bonuses.reduce((v, x) => v * x.f, 1);
  const list = guards(s, i).map(kind => ({
    kind, hp: T.maxHp, rank, from: 'guard',
    strength: guardFactor(s, owner, i) * bonus
  }));
  if (h) {
    for (const q of h.squads) {
      if (q.hp > 0) {
        const v = { ...battleSquad(q, true), from: 'crew' };
        if (includeArmy) v.army = h.id;
        if (town(s) && (perk(h, 'bulldog') || perk(h, 'veteran'))) {
          v.strength = (v.strength ?? 1) *
            (perk(h, 'bulldog') ? 1.25 : 1) *
            (perk(h, 'veteran') ? 1.1 : 1);
        }
        list.push(v);
      }
    }
  }
  return list;
}

export function foeSquads(S, armyId, i, reveal = false) {
  const s = migrate(S);
  const a = army(s, armyId);
  return a && validTile(i) ?
    defendingSquads(s, i, false, a, reveal) : [];
}

export function defenders(S) {
  const s = migrate(S);
  return s.phase === 'defend' && s.defend ?
    defendingSquads(s, s.defend.i, true, army(s, s.defend.army), true) : [];
}

// Call when entering a live battle, after the player commits to it.
export function battleInfo(S, armyId, i) {
  const s = migrate(S);
  const a = army(s, armyId);
  if (!a || !validTile(i)) return null;
  const d = s.defend;
  let path;
  if (d && d.army === armyId && d.i === i) path = d.path;
  else {
    const b = s.gangs.find(o => home(s, o) === i);
    if (b && town(s)) {
      const c = challengeInfo(s, a.o, b, a);
      if (!c.can) return null;
      path = c.path;
    } else {
      path = routes(s, a).attack.find(r => r.i === i)?.path;
    }
  }
  if (!path) return null;
  const p = forecast(s, a, i, path, true);
  return {
    army: a.id, i, pct: p.pct, helper: p.helper,
    ambush: !!p.ambush, flanked: p.ambush ? [0, 1] : [],
    attackers: a.squads.map((q, n) => {
      const v = battleSquad(q, false);
      if (perk(a, 'veteran')) v.strength = (v.strength ?? 1) * 1.1;
      if (p.ambush && n < 2) v.flanked = true;
      return v;
    }),
    defenders: defendingSquads(s, i, true, a, true)
  };
}

function damageFor(a, enemies, pct, won) {
  const close = 1 - Math.abs(pct - 50) / 50;
  return a.squads.map(q => {
    const bad = enemies.some(k => counter(q.kind, k) < 0);
    const hurt = (T.damage + close * T.closeDamage) *
      (bad ? T.counterDamage : 1) * (won ? 1 : T.losingDamage);
    return Math.min(q.hp, Math.round(hurt));
  });
}

function forecast(s, a, i, path, reveal = false) {
  const o = a.o;
  const owner = s.own[i];
  const g = guards(s, i);
  const trap = reveal ? ambusher(s, a, i) : null;
  const h = trap || defender(s, owner, i, reveal);
  const kinds = a.squads.filter(q => q.hp).map(q => q.kind);
  const opposing = [...g, ...(h ? h.squads.filter(q => q.hp).map(q => q.kind) : [])];
  const bias = matchup(kinds, opposing);
  const strength = raw(s, a);
  const plain = owner ? T.defence[s.G[owner].guards - 1] :
    landmark(i) ? T.landmarkGuard :
    T.locals[SIZE[i]] + T.distance * Math.max(0, hops(home(s, o), i) - 1);
  const support = town(s) ? townGuard(s, owner, i, h) :
    { hq: 0, nearby: 0 };
  const guard = (plain + support.hq + support.nearby) *
    guardFactor(s, owner, i);
  const bonuses = guardBonuses(s, owner, i, a);
  let defended = guard;
  for (const x of bonuses) defended *= x.f;
  const bonus = town(s) ? defended - guard :
    comeback(s, owner) ? guard * (T.comeback - 1) : 0;
  const help = h ? raw(s, h, true) * T.helper : 0;
  const matched = strength * (1 + bias * T.match);
  const atk = matched * (trap ? T.ambush : 1);
  const tired = town(s) && owner && s.turn > T.lateTurn ?
    Math.max(0.45, 1 - (s.turn - T.lateTurn) * 0.018) : 1;
  const closing = town(s) && owner && count(s, o) >= T.closeBlocks ? T.closeFactor : 1;
  const def = (guard + bonus + help) * (1 - bias * T.match) * tired * closing;
  const townAttack = town(s) && o === 1;
  const exponent = townAttack ? T.townExponent : T.exponent;
  let pct = atk <= 0 ? 0 :
    Math.round(100 / (1 + (def / atk) ** exponent));
  if (pct >= (townAttack ? T.townCertain : T.certain)) pct = 100;
  if (pct <= (townAttack ? T.townImpossible : T.impossible)) pct = 0;
  const match = bias > 0 ? 'good' : bias < 0 ? 'bad' : 'even';
  const parts = {
    atk: [{ t: 'Crew', v: decimal(strength) }],
    def: [{ t: owner ? 'Guards' : 'Locals', v: decimal(plain) }]
  };
  let value = plain;
  if (support.hq) {
    parts.def.push({ t: 'HQ guards', v: decimal(support.hq) });
    value += support.hq;
  }
  if (support.nearby) {
    parts.def.push({ t: 'Nearby crews', v: decimal(support.nearby) });
    value += support.nearby;
  }
  function adjust(text, f) {
    parts.def.push({ t: text, v: decimal(value * (f - 1)) });
    value *= f;
  }
  if (owner && schemer(s, owner)) adjust('Schemer', 0.9);
  if (owner && s.word[owner] === 'rat') adjust('Broken promises', 0.75);
  if (active(s, s.sab[i])) adjust('Sabotage', 0.7);
  if (shaken(s, owner)) adjust('Base raided', RAID.soft);
  if (town(s)) {
    for (const x of bonuses) adjust(x.t, x.f);
  } else if (bonus) {
    parts.def.push({ t: 'Last few blocks', v: decimal(bonus) });
  }
  if (h) parts.def.push({ t: h.name, v: decimal(help) });
  if (bias) {
    parts.atk.push({ t: 'Squad match', v: decimal(matched - strength) });
    parts.def.push({ t: 'Squad match', v: decimal(def - guard - bonus - help) });
  }
  if (trap) parts.atk.push({ t: 'Ambush', v: decimal(atk - matched) });
  return {
    ok: true, why: '', i, path, owner, pct,
    sure: pct === 0 || pct === 100,
    atk: decimal(atk), def: decimal(def), parts,
    guards: g, helper: h?.id ?? null, match,
    matchText: match === 'good' ? 'Your squads have an edge.' :
      match === 'bad' ? 'Their squads have an edge.' : 'The squads are evenly matched.',
    pay: rate(i),
    loot: s.looted[i]?.until > s.turn ? 0 : lootValue(a, i),
    room: previewRoom(s, o), wear: damageFor(a, opposing, pct, true),
    ...(trap ? { ambush: trap.id } : {})
  };
}

function unavailable(s, a, i) {
  if (!a) return 'Choose a crew.';
  if (s.phase !== 'you' || s.pick) return 'Finish the current choice first.';
  if (a.out || a.resting) return `${a.name} is resting at home.`;
  if (a.stunAt === s.turn) return 'This crew is stunned until next turn.';
  if (a.done) return 'This crew has finished for the turn.';
  if (!live(a)) return 'This crew needs to heal.';
  if (!validTile(i)) return 'Choose a block on the map.';
  if (safe(s, i)) return 'Home blocks are safe.';
  if (s.own[i] === a.o) return 'This block already belongs to this crew’s side.';
  if (allied(s, a.o, s.own[i])) return 'This gang is on your side.';
  if (master(s, a.o) && s.own[i]) return 'This crew can only take locals’ blocks.';
  if (treaty(s, a.o, s.own[i])) return 'Break the truce before attacking.';
  if (a.o !== 1 && s.turn <= T.peace && s.own[i] === 1) {
    return `${who(a.o)} is giving you a head start.`;
  }
  if (full(s, a.o, i) && s.looted[i]?.until > s.turn) {
    return 'There’s no room to take this block and it needs time to recover.';
  }
  return 'This block is out of reach.';
}

export function preview(S, armyId, i) {
  const s = migrate(S);
  const a = army(s, armyId);
  const r = s.phase === 'you' && !s.pick && a ?
    routes(s, a).attack.find(x => x.i === i) : null;
  if (r) {
    const p = forecast(s, a, i, r.path);
    if (town(s)) p.room = roomInfo(s, a, i);
    return p;
  }
  return {
    ok: false, why: unavailable(s, a, i), i: validTile(i) ? i : null,
    path: [], owner: s.own[i] ?? 0, pct: 0, sure: false,
    atk: 0, def: 0, parts: { atk: [], def: [] },
    guards: validTile(i) ? guards(s, i) : [],
    helper: null, match: 'even', matchText: '',
    pay: validTile(i) ? rate(i) : 0, loot: 0,
    room: previewRoom(s, a?.o ?? 1), wear: []
  };
}

function wound(s, a, damage, won) {
  a.squads.forEach((q, n) => {
    q.hp = Math.max(0, q.hp - damage[n]);
    if (!q.hp) q.rank = 0;
    else if (won) q.rank = Math.min(T.maxRank, q.rank + xpGain(s, a.o));
  });
}

function sendHome(s, a, events) {
  a.at = home(s, a.o);
  a.out = T.out;
  a.resting = true;
  a.done = true;
  a.held = false;
  if (town(s)) a.stance = 'guard';
  emit(s, events, 'home',
    `${a.name} went home to rest for ${T.out} turns.`,
    { o: a.o, army: a.id, i: a.at, out: a.out });
}

function battleDamage(a, values) {
  return a.squads.map((q, n) =>
    q.hp - Math.max(0, Math.min(q.hp, Math.round(values[n]))));
}

function validBattle(s, a, p, action) {
  const h = p.helper === null ? null : army(s, p.helper);
  return typeof action.win === 'boolean' &&
    validHp(action.hp, a.squads.length) &&
    validHp(action.foeHp, h ? h.squads.length : 0);
}

function fight(s, a, shown, events, fought = null, challenge = false) {
  const p = town(s) ? forecast(s, a, shown.i, shown.path, true) : shown;
  const h = p.helper === null ? null : army(s, p.helper);
  const before = a.squads.map(q => q.hp);
  const helperBefore = h ? h.squads.map(q => q.hp) : [];
  const attackingKinds = a.squads.filter(q => q.hp).map(q => q.kind);
  const enemies = [...p.guards, ...(h ? h.squads.filter(q => q.hp).map(q => q.kind) : [])];
  const r = fought ? null : roll(s);
  const won = fought ? fought.win : r < p.pct;
  if (p.owner) {
    reason(s, p.owner, a.o, 'You hit my blocks', -1, T.grudge);
    if (won) incident(s, a.o, p.owner, 'attack', p.i);
  }
  a.done = true;
  a.held = false;
  if (town(s)) a.stance = 'guard';
  if (p.ambush) {
    h.stance = 'guard';
    if (perk(h, 'ghost')) {
      a.stunAt = s.turn + 1;
      emit(s, events, 'stun',
        `${a.name} will miss its next turn.`,
        { o: h.o, army: a.id, until: a.stunAt });
    }
  }
  wound(s, a, fought ? battleDamage(a, fought.hp) :
    damageFor(a, enemies, p.pct, won), won);
  if (h) wound(s, h, fought ? battleDamage(h, fought.foeHp) :
    damageFor(h, attackingKinds, p.pct, !won), !won);
  if (won) earn(s, a, events);
  else if (h) earn(s, h, events);
  s.stats.fights++;
  if (a.o === 1) s.stats[won ? 'wins' : 'losses']++;
  emit(s, events, 'fight',
    (p.ambush ? 'Ambush! ' : '') +
    `${a.name} ${won ? 'won' : 'lost'} at ${NAME[p.i]} with a ${p.pct}% chance.`,
    {
      o: a.o, army: a.id, i: p.i, path: p.path, pct: p.pct,
      won, roll: r, helper: p.helper, before,
      after: a.squads.map(q => q.hp), defender: p.owner,
      helperBefore, helperAfter: h ? h.squads.map(q => q.hp) : [],
      ...(p.ambush ? {
        ambush: p.ambush, flanked: [0, 1], shownPct: shown.pct
      } : {}),
      ...(challenge ? { challenge: true } : {})
    });
  if (!won) {
    sendHome(s, a, events);
    return false;
  }
  if (h) sendHome(s, h, events);
  if (!challenge) {
    s.claim = { army: a.id, i: p.i, from: a.at };
    s.phase = 'claim';
  }
  return true;
}

function claim(s, how, events) {
  const { army: id, i, from } = s.claim;
  const a = army(s, id);
  const o = a.o;
  const old = s.own[i];
  if (safe(s, i)) return 'Home blocks are safe.';
  if (how === 'take') {
    if (full(s, o, i)) return 'Your blocks are full. Loot this one instead.';
    if (old) {
      if (town(s)) s.taken[o][old] = s.turn;
      reason(s, old, o, 'You took my block', -2);
      emit(s, events, 'lost', `${who(old)} lost ${NAME[i]}.`, { o: old, i });
      for (const b of s.armies) {
        if (b.o === old && b.at === i && !b.resting) sendHome(s, b, events);
      }
    }
    s.own[i] = o;
    if (town(s)) s.since[i] = s.turn;
    a.at = i;
    if (landmark(i) && old && old !== o) s.stats.changes++;
    if (!town(s) && i === MARK) {
      for (const side of s.gangs) s.G[side].hold = 0;
    }
    s.stats.takes++;
    emit(s, events, 'take', `${who(o)} took ${NAME[i]}.`, {
      o, army: id, i, from, previous: old
    });
    if (o === 1) border(s, events);
  } else if (how === 'loot') {
    if (s.looted[i]?.until > s.turn) return 'This block needs time to recover.';
    const amount = lootValue(a, i);
    s.G[o].cash += amount;
    a.at = from;
    const first = s.turn + (old && old > o ? 0 : 1);
    s.looted[i] = { until: s.turn + T.cooldown, noPay: first + T.noPay };
    s.stats.loots++;
    emit(s, events, 'loot',
      `${who(o)} got ${money(amount)} from ${NAME[i]} and pulled back.`,
      { o, army: id, i, from, amount });
  } else return 'Choose Take or Loot.';
  s.claim = null;
  s.phase = 'you';
  s.rampage = muscle(s, o) && live(a) ?
    { army: id, turn: s.turn } : null;
  return '';
}

function challengeInfo(s, o, b, chosen = null) {
  const no = why => ({ gang: b, can: false, why, pct: 0 });
  if (!town(s) || !validRival(s, o, b) || b === 1) {
    return no('Choose a rival boss.');
  }
  if (s.phase !== 'you' || s.pick) return no('Finish this choice first.');
  if (master(s, o)) return no('You already work for another boss.');
  if (master(s, b)) return no('This boss already works for someone.');
  if (subjects(s, b).length) return no('Another gang works for this boss.');
  if (s.G[o].hq < T.challengeHq) return no('Upgrade your HQ to level 6.');
  if (count(s, b) > T.challengeBlocks) return no('Reduce this gang to 8 blocks.');
  if (treaty(s, o, b)) return no('Break the truce first.');
  const until = s.locks[o][b];
  if (until > s.turn) return no(`Try again on turn ${until}.`);
  const taken = s.taken[o][b];
  if (taken == null || taken > s.turn || s.turn - taken >= T.challengeWindow) {
    return no('Take one of their blocks within the last 5 turns.');
  }
  const i = home(s, b);
  const crews = s.armies.filter(a =>
    a.o === o && ready(a) && hops(a.at, i) === 1 &&
    (!chosen || a.id === chosen.id));
  if (!crews.length) return no('Bring a ready crew next to their home.');
  const options = crews.map(a => {
    const path = [a.at, i];
    const p = forecast(s, a, i, path);
    return { gang: b, can: true, why: '', pct: p.pct, army: a.id, i, path };
  });
  return options.sort((x, y) => y.pct - x.pct || x.army - y.army)[0];
}

export function challenges(S) {
  const s = migrate(S);
  if (!town(s)) return [];
  return rivals(s, 1).map(b => challengeInfo(s, 1, b));
}

function recruit(s, o, b, a, events) {
  for (const x of rivals(s, b)) {
    for (const [left, right] of [[b, x], [x, b]]) {
      const key = `${left}/${right}`;
      s.frozenOpinions[key] ??= opinion(s, left, right);
    }
  }
  s.boss[b] = o;
  s.G[b].hold = 0;
  for (const v of s.truce) {
    if (v.a === b || v.b === b) v.frozen = true;
  }
  if (s.offer?.from === b) s.offer = null;
  delete s.plans[b];
  if (s.plan?.by === b) s.plan = null;

  const info = specialSquad(styleOf(s, b));
  const q = squad(info.kind);
  q.boss = b;
  q.leader = who(b);
  a.squads.push(q);

  const former = s.armies.find(x => x.o === b && x.id === crewId(b, 0));
  if (former) {
    former.leader.name = `${who(b)}’s deputy`;
    former.name = `${who(b)}’s home crew`;
  }
  emit(s, events, 'vassal',
    `${who(b)} works for ${subject(o)} now and pays 20% of their income. ` +
    `${who(b)} joined ${a.name} with a ${info.name}.`,
    { o, gang: b, army: a.id, kind: info.kind });
  if (o === 1) border(s, events);
}

function challenge(s, o, b, events, fought = null, chosen = null) {
  const c = challengeInfo(s, o, b, chosen);
  if (!c.can) return c.why;
  const a = army(s, c.army);
  const shown = forecast(s, a, c.i, c.path);
  const actual = forecast(s, a, c.i, c.path, true);
  if (fought && !validBattle(s, a, actual, fought)) {
    return 'That battle could not be counted.';
  }
  emit(s, events, 'challenge',
    `${who(o)} challenged ${who(b)} at home.`,
    { o, gang: b, army: a.id, i: c.i, pct: c.pct });
  if (fight(s, a, shown, events, fought, true)) {
    recruit(s, o, b, a, events);
  } else {
    const until = s.turn + T.challengeLock;
    s.locks[o][b] = until;
    emit(s, events, 'locked',
      `${who(o)} cannot challenge ${who(b)} again until turn ${until}.`,
      { o, gang: b, until });
  }
  return '';
}

function march(s, a, r, events, text = '') {
  a.at = r.i;
  a.done = true;
  a.held = false;
  if (town(s)) a.stance = 'guard';
  if (r.travel) s.G[a.o].travelAt = s.turn;
  emit(s, events, 'march',
    text || `${a.name} moved to ${NAME[r.i]}.`,
    { o: a.o, army: a.id, i: r.i, path: r.path,
      ...(r.travel ? { travel: true } : {}) });
}

function hold(s, a, events, text = '', stance = 'guard') {
  a.done = true;
  a.held = true;
  if (town(s)) {
    if (a.o !== 1 && stance === 'guard') {
      const chance = a.o === 4 ? 0.45 : 0.25;
      if (random(s) < chance) stance = 'ambush';
    }
    a.stance = stance;
  }
  const ambush = town(s) && stance === 'ambush';
  if (ambush && a.o !== 1) return;
  emit(s, events, 'hold',
    ambush ? `${a.name} set an ambush at ${NAME[a.at]}.` :
      text || `${a.name} held ${NAME[a.at]}.`,
    { o: a.o, army: a.id, i: a.at,
      ...(town(s) ? { stance } : {}) });
}

function begin(s, o, events) {
  s.G[o].built = false;
  if (town(s)) s.G[o].used = [];
  for (const a of s.armies) {
    if (a.o !== o) continue;
    const before = a.squads.map(q => q.hp);
    const fullHeal = owns(s, o, 188) && hops(a.at, 188) <= 1;
    const extra = perk(a, 'medic') ? 25 : 0;
    const amount = (a.at === home(s, o) ? T.homeHeal : T.heal) + extra +
      (town(s) ? WORKS.garage.heal * s.G[o].garage : 0);
    for (const q of a.squads) {
      if (!q.hp) {
        q.hp = Math.min(T.maxHp, T.revive + extra);
        q.rank = 0;
      } else q.hp = Math.min(T.maxHp, q.hp + amount);
      if (fullHeal) q.hp = T.maxHp;
    }
    a.held = false;
    a.resting = a.out > 0;
    a.done = a.resting || a.stunAt === s.turn;
    if (a.out) a.out--;
    if (town(s)) {
      a.stance = 'guard';
      if (a.stunAt != null && a.stunAt < s.turn) a.stunAt = null;
    }
    if (before.some((v, n) => v !== a.squads[n].hp)) {
      emit(s, events, 'heal', `${a.name} rested and healed.`, {
        o, army: a.id, i: a.at, before, after: a.squads.map(q => q.hp)
      });
    }
  }
  pay(s, o, events);
}

function danger(s, o, i) {
  return s.armies.filter(a => a.o !== o && !allied(s, a.o, o) &&
    !master(s, a.o) && !treaty(s, a.o, o) && !hidden(s, a) &&
    live(a) && hops(a.at, i) <= 1).length;
}

function urgent(s, o) {
  if (town(s)) {
    return !s.stats.endless && rivals(s, o).some(b =>
      !allied(s, o, b) && s.G[b].hold >= T.hold - 1 &&
      totalBlocks(s, b) >= T.townWin);
  }
  const b = s.own[MARK];
  return !s.stats.endless && b && b !== o && s.G[b].hold >= T.hold - 1;
}

function townScore(s, a, p, view) {
  if (!p.pct) return -10000;
  const cfg = settings(s);
  const o = a.o;
  const i = p.i;
  const d = view.districts[DISTRICT[i]];
  const left = d.total - d.counts[o];

  let score = p.pct - Math.max(0, cfg.risk - p.pct) * 2;
  score += rate(i) / 110;
  score -= (p.path.length - 2) * 5;
  score += 12 * d.counts[o] / d.total;
  if (left === 1) score += 42;
  else if (left === 2) score += 15;

  if (!p.owner) {
    score += cfg.neutral;
  } else {
    const boss = side(s, p.owner);
    score += cfg.pressure;
    if (!p.helper) score += 12;
    if (d.owner === p.owner) score += 12;
    if (boss === view.leader) score += 8;
    if (boss === 1 && view.watch) score += cfg.watch;
    if (s.G[boss].hold >= T.hold - 1) score += 500;
    if (o === 3) {
      const opinion = view.opinion[p.owner] || 0;
      score -= Math.max(-3, Math.min(3, opinion)) * 3;
    }
    if (o === 4) {
      score += Math.max(0, 25 - count(s, p.owner)) * 2;
      score += p.pct * 0.5;
    }
  }

  const distance = hops(home(s, o), i);
  if (count(s, o) < T.townComebackBlocks) {
    score += Math.max(0, 5 - distance) * 18;
    if (!p.owner) score += 40;
  }

  if (o === 2) {
    // Dozer pushes through defended streets.
    if (p.owner && p.pct >= cfg.risk) score += 16;
    if (p.helper && p.pct >= cfg.risk) score += 10;
  } else if (o === 3) {
    // Nikki takes exposed blocks and uses her Fixer to open a route.
    if (p.owner && !p.helper) score += 22;
    if (active(s, s.sab[i])) score += 28;
    if (landmark(i)) score += 12;
  } else if (o === 4) {
    // Duke wants the best paying streets.
    score += rate(i) / 80;
    if (landmark(i)) score += 22;
  }

  if (hp(a) < cfg.retreat) score -= 35;
  const noise = hash(s.rng ^ Math.imul(s.turn, 7919) ^ (a.id * 101 + i));
  return score + cfg.noise * (noise / 4294967296 - 0.5);
}

function townView(s, o) {
  const list = districts(s);
  for (const d of list) {
    d.total = d.ids.filter(i => !safe(s, i)).length;
  }
  return {
    districts: list,
    leader: leader(s),
    watch: watching(s),
    opinion: Object.fromEntries(rivals(s, o).map(b =>
      [b, o === 3 ? opinion(s, o, b).score : 0]))
  };
}

function aiScore(s, a, p) {
  const o = a.o;
  const cfg = T.ai[s.level];
  const i = p.i;
  const distance = hops(i, MARK);
  if (!p.pct) return -10000;
  let score = p.pct - Math.max(0, cfg.risk - p.pct) * 2;
  score += rate(i) / 180 + (3 - distance) * 8;
  if (i === MARK) {
    score += cfg.mark + (s.G[p.owner]?.hold || 0) * 28;
    if (urgent(s, o)) score += 1000;
  }
  if (p.owner) {
    score += cfg.pressure;
    if (!p.helper) score += 12;
    if (distance === 1 && s.own[MARK] === o) score += cfg.defence;
    if (o === 3) score -= opinion(s, o, p.owner).score * 8;
  }
  if (s.turn >= 3 && distance === 1 && s.own[MARK] !== o) score += 20;
  if (a.at === MARK && danger(s, o, MARK) && distance > 1) {
    score -= cfg.defence * 2;
  }
  if (hp(a) < cfg.retreat) score -= 35;
  const noise = hash(s.seed ^ Math.imul(s.turn, 7919) ^ (a.id * 101 + i));
  return score + cfg.noise * (noise / 4294967296 - 0.5);
}

function candidates(s, a) {
  const view = town(s) ? townView(s, a.o) : null;
  const options = routes(s, a).attack.filter(r => {
    if (!view) return true;
    const owner = s.own[r.i];
    if (!pressureAllowed(s, a.o, owner)) return false;

    // Rivals leave a struggling gang's last five blocks alone.
    // The player can still take them and challenge the boss.
    if (owner && owner !== 1 && !master(s, owner) &&
        count(s, owner) <= T.townComebackBlocks &&
        s.turn < T.lateTurn && !urgent(s, a.o)) return false;
    return true;
  }).map(r => {
    const p = forecast(s, a, r.i, r.path);
    return { p, score: view ? townScore(s, a, p, view) : aiScore(s, a, p) };
  });
  if (!town(s) && a.o === 3) {
    const rivalsHere = options.filter(x =>
      x.p.owner && x.p.pct >= T.planFloor && x.p.i !== MARK);
    if (rivalsHere.length) {
      const worst = Math.min(...rivalsHere.map(x => opinion(s, 3, x.p.owner).score));
      for (const x of rivalsHere) {
        if (opinion(s, 3, x.p.owner).score > worst) x.score -= 500;
      }
    }
  }
  return options.sort((x, y) => y.score - x.score || x.p.i - y.p.i);
}

function townBuild(s, o, events) {
  const g = s.G[o];
  const cfg = settings(s);
  const choices = base(s, o);
  const n = count(s, o);
  const space = maximum(s, o) - n;
  const required = hqNeed(g);
  const can = k => choices.find(b => b.k === k)?.can;

  if (space <= 0 && g.hq < T.hqRoom.length) {
    const k = g.barracks < required ? 'barracks' :
      g.guards < required ? 'guards' : 'hq';
    if (can(k)) build(s, o, k, events);
    return;
  }

  if (cfg.buildChance < 1 && random(s) >= cfg.buildChance) return;

  const order = [];
  if (o === 4) {
    if (g.shop < 2) order.push('shop');
    if (g.guards < 2) order.push('guards');
    if (g.barracks >= 3 && g.shop < 3) order.push('shop');
    if (g.barracks >= 4 && g.guards < 4) order.push('guards');
  }
  if (g.barracks < T.secondCrew) order.push('barracks');
  if (space <= crewCount(s, g.barracks)) {
    if (g.barracks < required) order.push('barracks');
    if (g.guards < required) order.push('guards');
    order.push('hq');
  }

  if (g.guards < 2 && g.barracks >= 3) order.push('guards');
  if (g.barracks < 4) order.push('barracks');
  if (g.guards < 3 && n >= 7) order.push('guards');
  if (g.barracks < T.thirdCrew) order.push('barracks');
  if (g.guards < 5 && n >= 12) order.push('guards');
  if (space <= 5) order.push('hq');
  order.push('barracks', 'guards', 'shop', 'hq');

  for (const k of order) {
    const b = choices.find(x => x.k === k);
    if (b.can) {
      build(s, o, k, events);
      return;
    }
    if (b.level >= b.max) continue;
    if (k !== 'hq' && n < (T.needBlocks[b.level] || 0)) continue;
    if (k === 'hq' &&
        (g.barracks < required || g.guards < required)) continue;
    if (b.cost > g.cash && b.cost <= g.cash + income(s, o).total) return;
  }
}

// Rivals upgrade one main building a turn. Their other builders put up the works.
function aiBuild(s, o, events) {
  if (town(s)) {
    const g = s.G[o];
    townBuild(s, o, events);
    for (let n = builders(s, o); n > 1 && !g.built; n--) {
      const b = base(s, o).find(b => isWork(b.k) && !WORKS[b.k].raid && b.can &&
        (s.free || b.cost * 1.5 <= g.cash));
      if (b) build(s, o, b.k, events);
    }
    return;
  }
  const cfg = T.ai[s.level];
  if (cfg.buildChance < 1 && random(s) >= cfg.buildChance) return;
  const choices = base(s, o);
  const g = s.G[o];
  const desired = { shop: 1, barracks: 1, guards: 1 };
  let target = null;
  const order = o === 3 && s.level !== 'easy' ?
    ['barracks', 'guards', 'barracks', 'shop', 'barracks', 'guards'] :
    cfg.order;
  for (const k of order) {
    desired[k]++;
    if (g[k] < desired[k]) {
      target = k;
      break;
    }
  }
  if (s.own[MARK] === o && danger(s, o, MARK) && g.guards < 3) {
    target = 'guards';
  }
  const preferred = choices.find(b => b.k === target && b.can);
  if (preferred) {
    build(s, o, preferred.k, events);
    return;
  }
  const wanted = choices.find(b => b.k === target);
  if (wanted && wanted.level < wanted.max &&
      count(s, o) >= (T.needBlocks[wanted.level] || 0) &&
      wanted.cost <= g.cash + income(s, o).total) return;
  const possible = choices.filter(b => b.can).sort((a, b) => {
    const value = x => (x.k === 'barracks' ? 1.6 :
      x.k === 'guards' && s.own[MARK] === o ? 1.5 : 1) / Math.max(1, x.cost);
    return value(b) - value(a);
  });
  if (possible.length) build(s, o, possible[0].k, events);
}

function aiBuy(s, o, events) {
  if (!rich(s, o)) return;
  const targets = buyTargets(s, o);
  const value = x => x.pay +
    Number(landmark(x.i)) * 5000 +
    Number(x.i === 134 || x.i === 299) * 3000;
  targets.sort((a, b) => value(b) - value(a) || a.i - b.i);
  if (targets.length) buyout(s, o, targets[0].i, events);
}

function aiPrepare(s, o, events) {
  begin(s, o, events);
  aiBuy(s, o, events);
  aiBuild(s, o, events);
  aiBuy(s, o, events);
}

function refitAdvanced(s, a, enemies) {
  for (const kind of ['tank', 'drone']) {
    if (!unlockedKind(s, a.o, kind) ||
        a.squads.some(q => q.kind === kind)) continue;

    if (normalCount(a) < capacity(s, a.o)) {
      a.squads.push(squad(kind));
      continue;
    }

    // Keep style squads, recruited bosses and the other advanced kind.
    // Prefer replacing low-ranked basics with poor matchups.
    const options = a.squads.filter(q =>
      q.boss == null && T.kinds.includes(q.kind));
    const keep = q => q.rank * 2 + matchup([q.kind], enemies) +
      (q.kind === 'shooters' ? 0.25 : 0);
    options.sort((x, y) => keep(x) - keep(y));
    if (options.length) changeKind(options[0], kind);
  }
}

function refit(s, a, target) {
  if (a.at !== home(s, a.o) || a.out) return;
  const enemies = target ? guards(s, target) : [];
  if (town(s) && s.G[a.o].barracks >= ADVANCED.drone.level) {
    const h = target ? defender(s, s.own[target], target) : null;
    if (h) enemies.push(...h.squads.filter(q => q.hp > 0).map(q => q.kind));
    refitAdvanced(s, a, enemies);
  }
  const picks = T.kinds.slice().sort((x, y) =>
    matchup([y], enemies) - matchup([x], enemies));
  while (normalCount(a) < capacity(s, a.o)) a.squads.push(squad(picks[0]));
  if (town(s) && !a.squads.some(q => !q.boss && specialKind(q.kind))) {
    const q = a.squads.find(q =>
      !q.boss && !q.rank && T.kinds.includes(q.kind));
    if (q) changeKind(q, SPECIAL[styleOf(s, a.o)].kind);
  }
  if (s.level === 'easy' || !target) return;
  for (const q of a.squads) {
    if (q.boss || specialKind(q.kind) || advancedKind(q.kind) ||
        q.rank > 1 || matchup([q.kind], enemies) >= 0) continue;
    q.kind = picks[0];
    q.rank = 0;
    if (s.level === 'normal') break;
  }
}

function futureSide(s, o) {
  const f = clone(s);
  aiPrepare(f, o, []);
  return f;
}

function announce(s, events) {
  s.plan = null;
  s.plans = {};
  if (s.phase !== 'you') return;
  for (const o of rivals(s, 1)) {
    const f = futureSide(s, o);
    let best = null;
    for (const a of f.armies) {
      if (a.o !== o || !ready(a)) continue;
      if (town(f)) refit(f, a, null);
      if (!urgent(f, o) && hp(a) < settings(s).retreat &&
          a.at !== home(f, o)) continue;
      if (!town(f) && a.at === MARK && danger(f, o, MARK) && !urgent(f, o)) continue;
      for (const c of candidates(f, a)) {
        if (c.p.pct < T.planFloor &&
            !((town(f) ? c.p.owner && f.G[side(f, c.p.owner)].hold >= T.hold - 1 :
              c.p.i === MARK) && urgent(f, o) && c.p.pct)) continue;
        if (!best || c.score > best.score) best = { ...c, army: a.id };
      }
    }
    if (!best) continue;
    const plan = { army: best.army, i: best.p.i };
    s.plans[o] = plan;
    if (!s.plan) s.plan = { ...plan, by: o };
    emit(s, events, 'plan',
      o === 2 ? `Dozer has his eye on ${NAME[plan.i]}.` :
        o === 4 ? `Duke is interested in ${NAME[plan.i]}.` :
        `Nikki is watching ${NAME[plan.i]}.`,
      { o, ...plan, path: best.p.path, pct: best.p.pct });
  }
}

export function threats(S) {
  const s = migrate(S);
  const out = [];
  if (s.phase !== 'you' || s.pick) return out;
  for (const by of rivals(s, 1)) {
    const plan = s.plans[by];
    if (!plan) continue;
    const f = futureSide(s, by);
    const a = army(f, plan.army);
    if (!a || !ready(a)) continue;
    refit(f, a, plan.i);
    const r = routes(f, a).attack.find(x => x.i === plan.i);
    if (!r) continue;
    const p = forecast(f, a, r.i, r.path);
    const stop = town(f) ? p.owner && f.G[side(f, p.owner)].hold >= T.hold - 1 :
      r.i === MARK;
    if (p.pct < T.planFloor && !(stop && urgent(f, by) && p.pct)) continue;
    out.push({ by, army: a.id, armyId: a.id, i: r.i, path: r.path, pct: p.pct });
  }
  return out;
}

export function threat(s) {
  selectMap(s);
  return threats(s)[0] ?? null;
}

function weak(s, o, b) {
  return count(s, b) < count(s, o) ||
    !s.armies.some(a => a.o === b && !hidden(s, a) && live(a) && hp(a) >= 50);
}

function aiDeals(s, o, events) {
  if (master(s, o)) return;
  const g = s.G[o];
  const l = leader(s);
  if (o === 3) {
    for (const b of rivals(s, o)) {
      if (!frozenPair(s, o, b) && treaty(s, o, b) &&
          opinion(s, o, b).score < 0 && weak(s, o, b)) {
        say(s, events, o, 'Nothing personal.');
        breakTruce(s, o, b, events);
        return;
      }
    }
    const v = feudTreaty(s, o);
    if (v && specials(s, o)[0].ready &&
        (l !== o || urgent(s, o))) {
      special(s, o, { t: 'feud', a: v.a, b: v.b }, events);
    }
  }
  if (s.turn < 3 || g.offerAt != null && s.turn - g.offerAt < 5) return;
  const choices = rivals(s, o).filter(b =>
    b !== l && !cannotDeal(s, o, b) && (b !== 1 || !s.offer && (!town(s) || s.turn >= 4)));
  if (!choices.length) return;
  if (random(s) >= (o === 3 ? 0.42 : 0.08)) return;
  const b = choices.sort((a, b) =>
    count(s, a) - count(s, b) || a - b)[0];
  g.offerAt = s.turn;
  if (b === 1) {
    s.offer = { from: o, kind: 'truce', until: s.turn + 1 };
    const line = o === 4 ? 'A truce would save us both money.' :
      l !== o ? `Truce? ${who(l)} is getting greedy.` :
        'Truce? We both need a break.';
    emit(s, events, 'offer', `${who(o)}: ${line}`,
      { by: o, to: 1, kind: 'truce', until: s.offer.until });
  } else {
    say(s, events, o, o === 4 ?
      `Let's discuss terms, ${who(b)}.` : `How about a truce, ${who(b)}?`);
    offerTo(s, o, b, events);
  }
}

function aiScheme(s, o, events) {
  if (master(s, o) || s.turn < s.G[o].fixerAt) return;
  const jobs = schemes(s, o);

  if (town(s)) {
    const first = { 2: 3, 3: 1, 4: 2 }[o];
    if (!s.G[o].contact && s.turn >= first && s.turn <= 10) {
      const scout = jobs.find(j => j.kind === 'scout');
      if (scout?.ready && scout.targets.some(x => x.target === 1)) {
        const why = scheme(s, o, { kind: 'scout', target: 1 }, events);
        if (!why) {
          s.G[o].contact = true;
          say(s, events, o, o === 2 ?
            'I want to know what stands between us.' :
            o === 3 ? 'Let’s see what you’re planning.' :
              'I want to know what your land is worth.');
          return;
        }
      }
    }
  }
  const picks = kind => jobs.find(x => x.kind === kind).targets;
  const l = leader(s);
  const plan = s.plans[o];
  const near = i => NB[i].some(j => s.own[j] === o);
  const enemy = rivals(s, o).filter(b => !master(s, b)).sort((a, b) =>
    opinion(s, o, a).score - opinion(s, o, b).score ||
    count(s, b) - count(s, a))[0];
  let kind;
  let pick;
  if (o === 2 || o === 4) {
    if (!plan || !s.own[plan.i] || random(s) >= (o === 4 ? 0.25 : 0.18)) return;
    kind = random(s) < 0.7 ? 'sabotage' : 'scout';
    pick = picks(kind).find(x => kind === 'sabotage' ?
      x.i === plan.i : x.target === s.own[plan.i]);
  } else {
    const frame = picks('frame').find(x => x.as === l);
    const sab = picks('sabotage').filter(x =>
      x.target === l && near(x.i) && !safe(s, x.i) &&
      !active(s, s.sab[x.i]) && !treaty(s, o, x.target))
      .sort((a, b) => Number(landmark(b.i)) - Number(landmark(a.i)) ||
        Number(b.i === plan?.i) - Number(a.i === plan?.i) ||
        rate(b.i) - rate(a.i))[0];
    if (frame) {
      kind = 'frame';
      pick = frame;
    } else if (sab) {
      kind = 'sabotage';
      pick = sab;
    } else {
      kind = 'scout';
      const target = plan && s.own[plan.i] || (l !== o ? l : enemy);
      pick = picks(kind).find(x => x.target === target) || picks(kind)[0];
    }
  }
  if (pick) scheme(s, o, { kind, ...pick }, events);
}

function frontier(s, a, moves, focus) {
  const o = a.o;
  const seen = new Set([a.at]);
  const queue = [[a.at]];
  let best = null;
  const legal = new Set(moves.map(r => r.i));

  for (let n = 0; n < queue.length; n++) {
    const path = queue[n];
    const at = path[path.length - 1];
    for (const i of NB[at]) {
      if (s.own[i] === o) {
        if (!seen.has(i)) {
          seen.add(i);
          queue.push([...path, i]);
        }
        continue;
      }
      if (!canTarget(s, o, i)) continue;
      const owner = s.own[i];
      let score = rate(i) / 250 - path.length * 8;
      if (!owner) score += 12;
      if (focus && side(s, owner) === focus) score += 55;
      if (owner && s.G[side(s, owner)].hold >= T.hold - 1) score += 120;
      if (path.length <= attackRange(s, a)) continue;
      const step = path.slice(1, moveRange(s, a) + 1).reverse()
        .find(j => legal.has(j));
      if (step == null) continue;
      if (!best || score > best.score) best = { step, score };
    }
  }
  for (const r of moves) {
    if (!r.travel) continue;
    const targets = NB[r.i].filter(i => canTarget(s, o, i));
    if (!targets.length) continue;
    const score = Math.max(...targets.map(i =>
      rate(i) / 250 + (focus && side(s, s.own[i]) === focus ? 55 : 0)));
    if (!best || score > best.score) best = { step: r.i, score };
  }
  return best ? moves.find(r => r.i === best.step) : null;
}

function townOrder(s, a, events, plan) {
  const o = a.o;
  const cfg = settings(s);
  const r = routes(s, a);
  const options = candidates(s, a);
  const stop = urgent(s, o);
  const watch = watching(s);
  const back = r.move.find(x => x.i === home(s, o));

  const last = options.find(x => x.p.owner &&
    s.G[side(s, x.p.owner)].hold >= T.hold - 1 && x.p.pct > 0);
  if (stop && last) return last.p;

  if (hp(a) < cfg.retreat && !stop) {
    if (back) march(s, a, back, events, `${who(o)} pulled back to heal.`);
    else hold(s, a, events, `${a.name} stayed to heal.`);
    return;
  }

  const floor = Math.max(T.planFloor, cfg.risk - 8);
  const focus = watch ? 1 : stop ? leader(s) : 0;

  if (o === 4) {
    const weak = options.filter(x => x.p.owner && x.p.pct >= floor)
      .sort((x, y) =>
        count(s, x.p.owner) - count(s, y.p.owner) ||
        y.p.pct - x.p.pct || y.score - x.score)[0];
    if (weak) return weak.p;
    if (danger(s, o, a.at) && hp(a) < 75) {
      hold(s, a, events, `${a.name} stayed to guard ${NAME[a.at]}.`);
      return;
    }
  }

  const target = focus && options.find(x =>
    side(s, x.p.owner) === focus && x.p.pct >= floor);
  if (target) return target.p;

  const promised = plan?.army === a.id ?
    options.find(x => x.p.i === plan.i) : null;
  const best = options.find(x => x.p.pct >= cfg.risk);
  if (promised && promised.p.pct >= floor &&
      (!best || promised.score >= best.score - 10)) return promised.p;
  if (best) return best.p;

  const position = frontier(s, a, r.move, focus);
  if (position) {
    march(s, a, position, events);
    return;
  }

  const fallback = options.find(x => x.p.pct >= floor);
  if (fallback) return fallback.p;
  if (back && (hp(a) < 75 || normalCount(a) < capacity(s, o))) {
    march(s, a, back, events, `${who(o)} pulled back to regroup.`);
    return;
  }

  const chance = options.find(x => x.p.pct >= 25);
  if (chance && hp(a) >= 85 && !full(s, o, chance.p.i)) return chance.p;
  hold(s, a, events, `${a.name} stayed to guard ${NAME[a.at]}.`);
}

function aiOrder(s, a, events, plan) {
  if (town(s)) return townOrder(s, a, events, plan);
  const o = a.o;
  const cfg = T.ai[s.level];
  const r = routes(s, a);
  const options = candidates(s, a);
  const stop = urgent(s, o);
  const mark = options.find(x => x.p.i === MARK);
  if (mark && mark.p.pct > 0 &&
      (stop || mark.p.pct >= cfg.risk - 10)) return mark.p;

  const back = r.move.find(x => x.i === home(s, o));
  if (hp(a) < cfg.retreat && !stop && a.at !== MARK) {
    if (back) {
      march(s, a, back, events, `${who(o)} pulled back to heal.`);
      return;
    }
    if (a.at === home(s, o)) {
      hold(s, a, events, `${a.name} stayed home to heal.`);
      return;
    }
  }

  if (s.own[MARK] === o && danger(s, o, MARK)) {
    const reinforce = r.move.find(x => x.i === MARK);
    const covered = s.armies.some(b =>
      b !== a && b.o === o && live(b) && hops(b.at, MARK) <= 1);
    if (reinforce && !covered) {
      march(s, a, reinforce, events, `${who(o)} moved in to guard Downtown West.`);
      return;
    }
    if (hops(a.at, MARK) <= 1 && !covered) {
      const nearby = options.find(x =>
        hops(x.p.i, MARK) <= 1 && x.p.pct >= cfg.risk);
      if (nearby) return nearby.p;
      hold(s, a, events, `${who(o)} stayed close to guard Downtown West.`);
      return;
    }
  }

  const promised = plan?.army === a.id ?
    options.find(x => x.p.i === plan.i) : null;
  const floor = o === 3 ? Math.max(T.planFloor, cfg.risk - 5) : T.planFloor;
  if (promised && promised.p.pct >= floor &&
      (o !== 3 || promised.score >= options[0].score - 15)) {
    return promised.p;
  }
  const pick = options.find(x => x.p.pct >= cfg.risk && x.score > -200);
  if (pick) return pick.p;
  const position = r.move.slice().sort((x, y) =>
    hops(x.i, MARK) - hops(y.i, MARK) ||
    danger(s, o, y.i) - danger(s, o, x.i))[0];
  if (position && hops(position.i, MARK) < hops(a.at, MARK)) {
    march(s, a, position, events,
      `${who(o)} moved to ${NAME[position.i]} to get closer to Downtown West.`);
    return;
  }
  const fallback = options.find(x => x.p.pct >= floor && x.score > -200);
  if (fallback && hp(a) >= cfg.retreat) return fallback.p;
  if (back && hp(a) < 75) {
    march(s, a, back, events, `${who(o)} pulled back to heal.`);
    return;
  }
  hold(s, a, events, `${a.name} stayed to guard ${NAME[a.at]}.`);
}

function aiAttack(s, a, p, events, fought = null) {
  const o = a.o;
  recordPressure(s, o, p.owner);
  const packed = full(s, o, p.i);
  const exposed = danger(s, o, p.i) > 0 && hp(a) < 65 && p.i !== MARK;
  if (!fight(s, a, p, events, fought)) return false;
  const loot = packed || (!town(s) && p.loot && exposed);
  const why = claim(s, loot ? 'loot' : 'take', events);
  if (why) throw new Error(why);
  if (o === 2 && specials(s, o)[0].ready && hp(a) >= 55 &&
      routes(s, a, s.turn, true).attack.length) {
    special(s, o, { t: 'rampage', army: a.id }, events);
    return true;
  }
  s.rampage = null;
  return false;
}

function aiChallenge(s, a, events) {
  if (!town(s) || master(s, a.o) || s.G[a.o].hq < T.challengeHq) return false;
  const best = rivals(s, a.o).filter(b => b !== 1 && !master(s, b))
    .map(b => challengeInfo(s, a.o, b, a))
    .filter(c => c.can && c.pct >= 25)
    .sort((x, y) => y.pct - x.pct || x.gang - y.gang)[0];
  if (!best) return false;
  const why = challenge(s, a.o, best.gang, events, null, a);
  if (why) throw new Error(why);
  return true;
}

function startAI(s, o, events, liveDefence) {
  if (!s.gangs.includes(o)) {
    finish(s, events);
    return;
  }
  s.plan = null;
  s.rampage = null;
  aiPrepare(s, o, events);
  aiDeals(s, o, events);
  aiScheme(s, o, events);
  const plan = s.plans[o] || null;
  const crews = s.armies.filter(a => a.o === o && ready(a));
  crews.sort((a, b) => Number(b.id === plan?.army) - Number(a.id === plan?.army));
  continueAI(s, o, events, liveDefence, plan, crews.map(a => a.id));
}

function continueAI(s, o, events, liveDefence, plan, ids) {
  const queue = ids.slice();
  while (queue.length) {
    const a = army(s, queue.shift());
    if (!a || !ready(a)) continue;
    const target = a.id === plan?.army ? plan.i : town(s) ? null : MARK;
    refit(s, a, target);
    if (aiChallenge(s, a, events)) continue;
    const p = aiOrder(s, a, events, plan);
    if (!p) continue;
    if (p.owner) {
      const line = o === 4 ? 'Everything has a price.' :
        p.i === MARK ? 'Downtown West is mine.' :
        o === 3 ? `I want ${NAME[p.i]}.` : `Move over, ${subject(p.owner)}.`;
      say(s, events, o, line, { i: p.i });
    }
    if (liveDefence && p.owner === 1) {
      const actual = town(s) ? forecast(s, a, p.i, p.path, true) : p;
      s.phase = 'defend';
      s.defend = {
        by: o, army: a.id, i: p.i, from: p.path[p.path.length - 2],
        pct: actual.pct, path: p.path.slice(), plan, remaining: queue.slice(),
        ...(actual.ambush ? {
          ambush: actual.ambush, flanked: [0, 1], shownPct: p.pct
        } : {})
      };
      return;
    }
    if (aiAttack(s, a, p, events)) queue.unshift(a.id);
  }
  const next = s.gangs[s.gangs.indexOf(o) + 1];
  if (next != null) startAI(s, next, events, liveDefence);
  else finish(s, events);
}

function resolveDefence(s, action, events) {
  const d = s.defend;
  const a = army(s, d.army);
  const p = forecast(s, a, d.i, d.path);
  const actual = town(s) ? forecast(s, a, d.i, d.path, true) : p;
  let fought = null;
  if (action.t === 'defended') {
    const list = defenders(s);
    if (typeof action.win !== 'boolean' ||
        !validHp(action.hp, a.squads.length) ||
        !validHp(action.foeHp, list.length)) {
      return 'That battle could not be counted.';
    }
    const h = actual.helper === null ? null : army(s, actual.helper);
    const survivors = action.foeHp.filter((v, n) => list[n].from === 'crew');
    let n = 0;
    const foeHp = h ? h.squads.map(q => q.hp > 0 ? survivors[n++] : 0) : [];
    fought = { win: !action.win, hp: action.hp, foeHp };
  }
  s.defend = null;
  s.phase = 'you';
  const queue = d.remaining.slice();
  if (aiAttack(s, a, p, events, fought)) queue.unshift(a.id);
  continueAI(s, d.by, events, true, d.plan, queue);
  return '';
}

function finish(s, events) {
  s.stats.completed++;
  s.plans = {};
  s.plan = null;
  s.rampage = null;
  border(s, events);
  if (!s.stats.endless) {
    for (const o of s.gangs) {
      const g = s.G[o];
      const n = town(s) ? totalBlocks(s, o) : 0;
      const qualifies = town(s) ? n >= T.townWin : s.own[MARK] === o;
      g.hold = qualifies ? g.hold + 1 : 0;
      if (g.hold) {
        const text = town(s) ?
          `${who(o)} held ${n} blocks for ${g.hold} of ${T.hold} turns.` :
          `${who(o)} held Downtown West for ${g.hold} of ${T.hold} turns.`;
        emit(s, events, 'hold', text, town(s) ?
          { o, blocks: n, hold: g.hold } : { o, i: MARK, hold: g.hold });
      }
      if (g.hold >= T.hold) {
        s.phase = o === 1 ? 'won' : 'lost';
        s.stats.winner = o;
        const place = town(s) ? 'Lloydminster' : 'downtown Lloydminster';
        emit(s, events, o === 1 ? 'win' : 'lose',
          o === 1 ? `You run ${place}.` : `${who(o)} runs ${place}.`,
          town(s) ? { o, blocks: n } : { o, i: MARK });
        return;
      }
    }
  }
  nextTurn(s, events);
}

function nextTurn(s, events) {
  s.turn++;
  s.phase = 'you';
  if (town(s)) {
    s.pressure = { turn: s.turn, gangs: [], attacks: 0 };
  }
  for (const [i, v] of Object.entries(s.looted)) {
    if (v.until <= s.turn && v.noPay <= s.turn) delete s.looted[i];
  }
  expire(s, events);
  emit(s, events, 'turn', `Turn ${s.turn} has started.`, { o: 1, turn: s.turn });
  begin(s, 1, events);
  announce(s, events);
  planRaid(s);
  findPick(s);
}

// ---------- raids ----------
// What stands on a home base: [type, strength from 1 to 10].
const V5 = [0, 1, 4, 6, 8, 10], V7 = [0, 1, 3, 5, 6, 8, 9, 10];
function homeBase(s, o) {
  const g = s.G[o];
  const list = [['hq', g.hq], ['cannon', V5[g.guards]], ['shop', V5[g.shop]], ['barracks', V7[g.barracks]]];
  const works = { pump: g.pump, garage: g.garage, refinery: g.refinery, depot: g.depot };
  if (o === 1) Object.assign(works, { tower: g.tower, coil: g.coil });
  else {
    if (g.guards >= 3) list.push(['cannon', V5[g.guards] - 2]);
    list.push(['house', Math.min(10, g.hq + 1)]);
    works.tower = Math.min(5, g.hq - 1);
    works.coil = Math.max(0, Math.min(5, g.hq - 4));
  }
  for (const [t, l] of Object.entries(works)) if (l > 0) list.push([t, V5[l]]);
  return list.map(([t, l]) => ({ t, l }));
}
export const raidBase = (S, o) => homeBase(migrate(S), o);

const raidPower = (s, o) => T.strength[s.G[o].barracks - 1] / 100 *
  (1 + WORKS.depot.rate * s.G[o].depot);
const raidLoot = (s, o, stars) => Math.round(
  grossIncome(s, o).gross * (o === 1 ? RAID.hurt : RAID.loot)[stars] / 100) * 100;

// Revenge: raid a boss and they come for you, warned a few turns ahead. After that you can get even once, for double.
const owed = (s, o) => (s.raids?.debt?.[o] || 0) > s.turn;
const feuding = (s, o) => validRival(s, 1, o) && !master(s, o) && !allied(s, 1, o) && !treaty(s, 1, o);
const raider = (s, o) => s.armies.filter(a => a.o === o && live(a) && hp(a) >= 45)
  .sort((x, y) => hp(y) - hp(x) || x.id - y.id)[0];
export function revenge(S) {
  const s = migrate(S);
  if (!town(s)) return { vow: null, debts: [], even: 0 };
  const v = s.raids.vow;
  return {
    vow: v && feuding(s, v.by) ? { by: v.by, turns: Math.max(1, v.turn - s.turn) } : null,
    debts: rivals(s, 1).filter(o => owed(s, o) && feuding(s, o)).map(o => ({ o, turns: s.raids.debt[o] - s.turn })),
    even: s.raids.even || 0
  };
}
// A new real day: crews wake up healed, and one boss who came by in the night owes you.
function morning(s, events) {
  const list = rivals(s, 1).filter(o => feuding(s, o) && raider(s, o));
  for (const a of s.armies) if (a.o === 1 && live(a)) a.squads.forEach(q => { if (q.hp > 0) q.hp = 100; });
  s.raids.days = (s.raids.days || 0) + 1;
  const o = list.length ? list[Math.floor(random(s) * list.length)] : 0;
  const r = o ? quickRaid(raidSetup(s, { by: o, on: 1, army: raider(s, o).id })) : null;
  if (o) (s.raids.debt ??= {})[o] = s.turn + RAID.even;
  emit(s, events, 'morning', o ? `${who(o)} hit your base overnight. You lost nothing, and you can get even.` :
    'A quiet night. Your crews are healed.', { o: 1, target: o, stars: r?.stars || 0, pct: r?.pct || 0, day: s.raids.days });
}

// Everything the raid itself needs. The map adds where each building stands.
export function raidSetup(S, { by = 1, on, army: id }) {
  const s = migrate(S);
  const a = army(s, id);
  const mine = by === 1;
  return {
    by, on, army: id, buildings: homeBase(s, on),
    squads: a.squads.map(q => ({ kind: q.kind, hp: q.hp, rank: Math.floor(q.rank) })),
    power: raidPower(s, by) * (mine ? 1 : RAID.foe[s.level]),
    guards: mine ? RAID.guns[s.level] : 1, seed: s.turn * 7 + id
  };
}
// Places the buildings on a plain grid, for results worked out without the map.
const SPOTS = [[0, 0], [79, 21], [-79, 21], [0, 79], [79, -37], [-79, -37], [0, -79], [74, 79], [-74, 79], [-84, -89], [84, -89], [150, 30], [-150, 30]];
function quickRaid(setup) {
  const wide = { hq: [96, 96], barracks: [96, 48], refinery: [96, 48], depot: [96, 48] };
  const r = raidSim.autoRun(raidSim.create({
    ...setup,
    buildings: setup.buildings.map((q, n) => {
      const [w, d] = wide[q.t] || [48, 48];
      return { ...q, w, d, a: 0, x: SPOTS[n][0], y: SPOTS[n][1] };
    })
  }), setup.seed);
  return { stars: r.stars, pct: r.pct, hp: raidSim.health(r, setup.squads) };
}

export function raidInfo(S, o) {
  const s = migrate(S);
  const crews = town(s) ? s.armies.filter(a => a.o === 1 && ready(a) && hp(a) >= 20) : [];
  const until = s.raids?.shield[o] || 0;
  const pact = town(s) && treaty(s, 1, o);
  const why = !town(s) || !validRival(s, 1, o) ? 'Choose a rival boss.' :
    s.phase !== 'you' || s.pick ? 'Finish this choice first.' :
    master(s, o) === 1 ? 'They work for you.' :
    allied(s, 1, o) ? 'They are on your side.' :
    pact ? 'You have a truce. Break it first.' :
    until > s.turn && !owed(s, o) ? `On guard until turn ${until}. Try again then.` :
    !crews.length ? 'No crew is ready. Crews can raid again next turn.' : '';
  return {
    gang: o, can: !why, why, until, crews: crews.map(a => a.id), best: s.raids?.best[o] || 0,
    loot: town(s) ? [1, 2, 3].map(n => raidLoot(s, o, n) * (owed(s, o) ? RAID.double : 1)) : [],
    even: town(s) && owed(s, o), turns: RAID.shaken,
    guns: town(s) ? homeBase(s, o).filter(q => raidSim.isGun(q.t) && q.t !== 'hq').length : 0
  };
}
const goodResult = (r, a) => Number.isInteger(r?.stars) && r.stars >= 0 && r.stars <= 3 &&
  Number.isInteger(r.pct) && r.pct >= 0 && r.pct <= 100 && validHp(r.hp, a.squads.length);

function raid(s, action, events) {
  const o = Number(action.gang);
  const info = raidInfo(s, o);
  if (!info.can) return info.why;
  const a = army(s, action.army);
  if (!a || !info.crews.includes(a.id)) return 'Choose a ready crew.';
  const fought = action.result;
  if (fought && !goodResult(fought, a)) return 'That raid could not be counted.';
  const r = fought || quickRaid(raidSetup(s, { on: o, army: a.id }));
  const before = a.squads.map(q => q.hp);
  a.squads.forEach((q, n) => { q.hp = Math.max(q.hp ? 1 : 0, Math.min(q.hp, Math.round(r.hp[n]))); });
  a.done = true;
  a.held = false;
  a.stance = 'guard';
  s.raids.done++;
  s.raids.shield[o] = s.turn + (r.stars ? RAID.shield : 2);
  s.raids.best[o] = Math.max(s.raids.best[o] || 0, r.stars);
  const even = owed(s, o) && r.stars > 0;
  const cash = raidLoot(s, o, r.stars) * (even ? RAID.double : 1);
  if (even) {
    delete s.raids.debt[o];
    s.raids.even = (s.raids.even || 0) + 1;
    if (s.raids.vow?.by === o) s.raids.vow = null;
  } else if (r.stars && !s.raids.vow && !owed(s, o)) {
    s.raids.vow = { by: o, turn: Math.max(s.turn + RAID.vow, RAID.from, s.raids.shield[1] || 0) };
  }
  s.G[1].cash += cash;
  s.G[o].cash = Math.max(0, s.G[o].cash - cash);
  if (r.stars >= 2) s.raids.soft[o] = s.turn + RAID.shaken;
  reason(s, o, 1, 'You raided my base', -1, T.grudge);
  if (r.stars) earn(s, a, events);
  if (even && !s.pick) earn(s, a, events);
  emit(s, events, 'raid',
    r.stars ? `${a.name} raided ${who(o)} for ${r.stars} ${r.stars === 1 ? 'star' : 'stars'} and ${money(cash)}.` :
      `${who(o)} held off ${a.name}.`,
    { o: 1, target: o, army: a.id, stars: r.stars, pct: r.pct, amount: cash,
      soft: r.stars >= 2, even, vow: !even && r.stars && s.raids.vow?.by === o ? s.raids.vow.turn : 0, before, after: a.squads.map(q => q.hp) });
  return '';
}

// Now and then a rival comes for your base. One raid at a time, with a long break after it.
function planRaid(s) {
  const v = town(s) && s.raids.vow;
  if (v && !s.raids.now) {
    if (!feuding(s, v.by)) s.raids.vow = null;
    else {
      if (s.turn < v.turn || (s.raids.shield[1] || 0) > s.turn) return;
      const a = raider(s, v.by);
      if (a) s.raids.now = { by: v.by, army: a.id, vow: true };
      if (a || s.turn >= v.turn + 3) s.raids.vow = null;
      return;
    }
  }
  if (!town(s) || s.turn < RAID.from || s.raids.now || (s.raids.shield[1] || 0) > s.turn) return;
  for (const o of rivals(s, 1)) {
    if (master(s, o) || treaty(s, 1, o)) continue;
    const a = raider(s, o);
    if (!a || random(s) >= RAID.chance[s.level]) continue;
    s.raids.now = { by: o, army: a.id };
    return;
  }
}
function raided(s, result, events) {
  const { by, army: id } = s.raids.now;
  const a = army(s, id);
  s.raids.now = null;
  s.raids.shield[1] = s.turn + RAID.mine;
  if (!a) return '';
  if (result && !goodResult(result, a)) return 'That raid could not be counted.';
  const r = result || quickRaid(raidSetup(s, { by, on: 1, army: id }));
  a.squads.forEach((q, n) => { q.hp = Math.max(q.hp ? 1 : 0, Math.min(q.hp, Math.round(r.hp[n]))); });
  const lost = Math.min(s.G[1].cash, raidLoot(s, 1, r.stars));
  const won = r.stars ? 0 : Math.round(grossIncome(s, by).gross * RAID.bounty / 100) * 100;
  s.G[1].cash += won - lost;
  s.G[by].cash += lost;
  (s.raids.debt ??= {})[by] = s.turn + RAID.even;
  emit(s, events, 'raided',
    r.stars ? `${who(by)} raided your base for ${r.stars} ${r.stars === 1 ? 'star' : 'stars'} and took ${money(lost)}.` :
      `Your base beat ${who(by)}. You kept ${money(won)} they left behind.`,
    { o: by, target: 1, playerTarget: true, stars: r.stars, pct: r.pct, amount: r.stars ? lost : won });
  return '';
}

export function act(S, action) {
  selectMap(S);
  const fail = why => ({ S, ok: false, why, events: [] });
  if (!action || typeof action !== 'object') return fail('Choose an order.');
  const t = action.t;
  const s = clone(migrate(S));
  const events = [];
  const success = () => {
    if (town(s) && s.phase === 'you') findPick(s);
    return { S: s, ok: true, events, why: '' };
  };

  if (s.phase === 'won' || s.phase === 'lost') {
    if (t !== 'keepPlaying') return fail('The campaign is over.');
    s.stats.endless = true;
    for (const o of s.gangs) s.G[o].hold = 0;
    nextTurn(s, events);
    return success();
  }

  // A raid on you is settled before anything else. Headless play settles it by itself.
  if (town(s) && s.raids.now) {
    const why = raided(s, t === 'raided' ? action.result : null, events);
    if (why) return fail(why);
    if (t === 'raided') return success();
  } else if (t === 'raided') return fail('Nobody is raiding you.');

  if (s.pick) {
    if (t !== 'perk') return fail('Choose your leader’s ability first.');
    const why = choosePerk(s, action, events);
    return why ? fail(why) : success();
  }
  if (t === 'perk') return fail('There is no ability to choose.');

  const defending = t === 'defended' || t === 'roll';
  if (s.phase === 'defend' && !defending) return fail('Defend your block first.');
  if (s.phase !== 'defend' && defending) return fail('There’s no attack to defend.');
  if (s.phase === 'claim' && t !== 'claim') return fail('Choose Take or Loot first.');
  if (s.phase !== 'claim' && t === 'claim') return fail('There’s no block to claim.');

  if (t !== 'rampage') s.rampage = null;
  let why = '';
  if (defending) {
    why = resolveDefence(s, action, events);
  } else if (t === 'claim') {
    why = claim(s, action.how, events);
  } else if (t === 'end') {
    for (const a of s.armies) {
      if (a.o === 1 && ready(a)) hold(s, a, events);
    }
    if (s.offer && s.offer.until <= s.turn) s.offer = null;
    startAI(s, 2, events, action.live === true);
  } else if (t === 'build') {
    why = build(s, 1, action.k, events);
  } else if (t === 'scheme') {
    why = scheme(s, 1, action, events);
  } else if (t === 'offer') {
    if (action.kind !== 'truce') return fail('Choose a truce.');
    why = offerTo(s, 1, action.to, events);
  } else if (t === 'answer') {
    why = answer(s, action.yes, events);
  } else if (t === 'breakTruce') {
    why = breakTruce(s, 1, action.with, events);
  } else if (t === 'rampage' || t === 'feud' || t === 'buyout') {
    why = special(s, 1, action, events);
  } else if (t === 'style') {
    // A guided game picks its style after a few turns, once the choice means something.
    if (!town(s) || !Object.hasOwn(STYLE, action.k)) return fail('Choose a style.');
    if (s.turn > 12 || s.armies.some(a => a.o === 1 && a.squads.some(q => specialKind(q.kind)))) {
      return fail('Your style is already set.');
    }
    s.style = action.k;
    emit(s, events, 'style', `Your gang’s style is ${STYLE[action.k].name}.`, { o: 1 });
  } else if (t === 'morning') {
    if (!town(s) || s.phase !== 'you') return fail('Finish this turn’s choice first.');
    morning(s, events);
  } else if (t === 'raid') {
    why = raid(s, action, events);
  } else if (t === 'challenge') {
    if (!town(s)) return fail('Challenges are available in town.');
    why = challenge(s, 1, action.gang, events);
  } else if (['move', 'attack', 'fought', 'hold', 'stance', 'squad', 'fill'].includes(t)) {
    const a = army(s, action.army);
    if (!a || a.o !== 1) return fail('Choose one of your crews.');
    if (!ready(a)) return fail(unavailable(s, a, action.i));
    if (t === 'move') {
      const r = routes(s, a).move.find(x => x.i === action.i);
      if (!r) return fail(tankSlow(s, a) ?
        'Choose a free block within two links on your land.' :
        'Choose a free block within three links on your land.');
      march(s, a, r, events);
    } else if (t === 'attack' || t === 'fought') {
      const b = town(s) && t === 'fought' ?
        rivals(s, 1).find(o => home(s, o) === action.i) : null;
      if (b) {
        why = challenge(s, 1, b, events, action, a);
      } else {
        const p = preview(s, a.id, action.i);
        if (!p.ok) return fail(p.why);
        if (t === 'fought') {
          const actual = town(s) ? forecast(s, a, p.i, p.path, true) : p;
          if (!validBattle(s, a, actual, action)) {
            return fail('That battle could not be counted.');
          }
        }
        fight(s, a, p, events, t === 'fought' ? action : null);
      }
    } else if (t === 'hold') {
      hold(s, a, events);
    } else if (t === 'stance') {
      if (!town(s) || !['guard', 'ambush'].includes(action.k)) {
        return fail('Choose Guard or Ambush in town.');
      }
      hold(s, a, events, '', action.k);
    } else {
      if (a.at !== home(s, 1)) return fail('Squad changes are available at home.');
      if (t === 'fill') {
        if (normalCount(a) >= capacity(s, 1)) return fail('All squad spots are full.');
        while (normalCount(a) < capacity(s, 1)) {
          a.squads.push(squad(T.initial[1][normalCount(a) % T.initialSquads]));
        }
        emit(s, events, 'heal', `${a.name} welcomed a new squad.`, {
          o: 1, army: a.id, i: a.at
        });
      } else {
        const { n, kind } = action;
        if (!Number.isInteger(n) || typeof kind !== 'string') {
          return fail('Choose a squad and a kind.');
        }
        const reason = squadWhy(s, a, kind, n);
        if (reason) return fail(reason);
        changeKind(a.squads[n], kind);
        const label = a.squads[n].name || kind;
        emit(s, events, 'heal', `${a.name} switched squad ${n + 1} to ${label}.`, {
          o: 1, army: a.id, i: a.at, n, kind
        });
      }
    }
  } else return fail('Choose an available order.');
  return why ? fail(why) : success();
}

function townAdvice(s, tip) {
  if (s.phase === 'won' || s.phase === 'lost') {
    const result = s.phase === 'won' ?
      'You run Lloydminster.' : `${who(s.stats.winner)} won the town.`;
    return tip(`${result} Keep playing to carry on.`,
      { t: 'keepPlaying' });
  }

  if (s.phase === 'defend') {
    const { i, by } = s.defend;
    return tip(`Defend ${NAME[i]} from ${who(by)}. Roll the fight.`,
      { t: 'roll' }, i);
  }

  if (s.pick) {
    const a = army(s, s.pick.army);
    const k = s.pick.options[0];
    return tip(`Choose ${PERKS[k]} for ${a.leader.name}.`,
      { t: 'perk', army: a.id, k });
  }

  if (s.phase === 'claim') {
    const i = s.claim.i;
    if (full(s, 1, i)) {
      return tip(`Loot ${NAME[i]}. Your HQ is full.`,
        { t: 'claim', how: 'loot' }, i);
    }
    const d = districtInfo(s, DISTRICT[i]);
    const left = d.ids.filter(j => !safe(s, j) && s.own[j] !== 1).length;
    const text = left === 1 ?
      `Take ${NAME[i]} to finish ${d.name} and earn 50% more there.` :
      landmark(i) ? `Take ${NAME[i]} for double pay. ${LANDMARK_PERK[i].text}` :
        `Take ${NAME[i]} for ${money(rate(i))} a turn.`;
    return tip(text, { t: 'claim', how: 'take' }, i);
  }

  const g = s.G[1];
  const space = room(s);
  const packed = space.held >= space.max;
  const upgrades = base(s);
  const building = k => upgrades.find(b => b.k === k);
  const crews = s.armies.filter(a => a.o === 1 && ready(a));
  const plans = crews.map(a => ({ a, r: routes(s, a) }));
  const options = plans.flatMap(({ a, r }) =>
    r.attack.map(x => ({ ...forecast(s, a, x.i, x.path), army: a.id }))
  ).filter(p => p.pct > 0).sort((a, b) =>
    b.pct - a.pct || b.pay - a.pay || a.i - b.i);

  const attack = (p, text) =>
    tip(text, { t: 'attack', army: p.army, i: p.i }, p.i);
  const build = (b, text) => tip(text, { t: 'build', k: b.k });

  const boss = challenges(s).filter(c => c.can)
    .sort((a, b) => b.pct - a.pct || a.gang - b.gang)[0];

  if (boss && boss.pct >= 50) {
    const n = count(s, boss.gang);
    return tip(`Challenge ${who(boss.gang)} at home. Win their help and ` +
      `${n} blocks at ${boss.pct}%.`,
      { t: 'challenge', gang: boss.gang }, boss.i);
  }

  if (s.rampage && specials(s)[0].ready) {
    return tip('Use Rampage now to send that crew out again.',
      { t: 'rampage', army: s.rampage.army });
  }

  if (packed && space.nextAt) {
    const hq = building('hq');
    if (hq.can) {
      return build(hq, `Upgrade your HQ for room for ${space.nextMax} blocks.`);
    }
    const needed = ['barracks', 'guards'].map(building)
      .find(b => b.level < hqNeed(g) && b.can);
    if (needed) {
      return build(needed, `Upgrade ${needed.name} to make the next HQ upgrade possible.`);
    }
  }

  if (!packed) {
    const stop = options.find(p => p.owner &&
      s.G[side(s, p.owner)].hold >= T.hold - 1);
    if (stop) {
      return attack(stop,
        `Attack ${NAME[stop.i]} to stop ${who(side(s, stop.owner))} winning.`);
    }
  }

  const warning = threats(s).filter(x => s.own[x.i] === 1)
    .sort((a, b) => b.pct - a.pct)[0];
  if (warning) {
    const { i, by } = warning;
    const guard = crews.find(a => hops(a.at, i) <= 1);
    if (guard) {
      return tip(`${who(by)} may attack ${NAME[i]}. Keep ${guard.name} there to help.`,
        { t: 'hold', army: guard.id }, i);
    }
    for (const { a, r } of plans) {
      const move = r.move.filter(x => hops(x.i, i) <= 1)
        .sort((x, y) => hops(x.i, i) - hops(y.i, i))[0];
      if (move) {
        return tip(`${who(by)} may attack ${NAME[i]}. Move ${a.name} to ${NAME[move.i]}.`,
          { t: 'move', army: a.id, i: move.i }, move.i);
      }
    }
    if (building('guards').can) {
      return build(building('guards'),
        `${who(by)} may attack ${NAME[i]}. Upgrade your Guards.`);
    }
  }

  const empty = crews.find(a => a.at === home(s, 1) &&
    normalCount(a) < capacity(s, 1));
  if (empty) {
    return tip(`Fill the empty squad spots in ${empty.name}.`,
      { t: 'fill', army: empty.id });
  }

  if (!packed) {
    const almost = districts(s).map(d => ({
      ...d,
      left: d.ids.filter(i => !safe(s, i) && s.own[i] !== 1).length
    })).filter(d => d.left > 0 && d.left <= 2)
      .sort((a, b) => a.left - b.left);

    for (const d of almost) {
      const p = options.find(p => DISTRICT[p.i] === d.k && p.pct >= 50);
      if (p) {
        const why = d.left === 1 ? `finish ${d.name}` :
          `leave just one block in ${d.name}`;
        return attack(p, `Attack ${NAME[p.i]} at ${p.pct}% to ${why}.`);
      }
    }

    if (g.hq >= T.challengeHq) {
      for (const b of rivals(s, 1)) {
        if (master(s, b) || subjects(s, b).length ||
            treaty(s, 1, b) || s.locks[1][b] > s.turn ||
            count(s, b) > T.challengeBlocks + 1) continue;

        const recent = s.taken[1][b] != null &&
          s.turn - s.taken[1][b] < T.challengeWindow;
        if (recent && count(s, b) <= T.challengeBlocks) {
          for (const { a, r } of plans) {
            const move = r.move.find(x => hops(x.i, home(s, b)) === 1);
            if (move && s.turn + 1 - s.taken[1][b] < T.challengeWindow) {
              return tip(`Move ${a.name} to ${NAME[move.i]} to challenge ${who(b)} next turn.`,
                { t: 'move', army: a.id, i: move.i }, move.i);
            }
          }
        }

        const p = options.find(p => p.owner === b && p.pct >= 50 &&
          hops(p.i, home(s, b)) === 1);
        if (p) {
          return attack(p, `Take ${NAME[p.i]} at ${p.pct}% to set up a challenge against ${who(b)}.`);
        }
      }
    }
  }

  if (boss && boss.pct > 0) {
    return tip(`Challenge ${who(boss.gang)} at home. It is risky at ${boss.pct}%.`,
      { t: 'challenge', gang: boss.gang }, boss.i);
  }

  if (s.offer) {
    const yes = !cannotDeal(s, 1, s.offer.from) &&
      !s.G[s.offer.from].hold && !watching(s);
    return tip(`${yes ? 'Accept' : 'Turn down'} ${who(s.offer.from)}’s truce.`,
      { t: 'answer', yes });
  }

  if (rich(s, 1)) {
    const target = buyTargets(s, 1).sort((a, b) => b.pay - a.pay)[0];
    if (target) {
      return tip(`Buy ${target.name} for ${money(target.cost)}.`,
        { t: 'buyout', i: target.i }, target.i);
    }
  }

  const barracks = building('barracks');
  if (!packed && barracks.can && barracks.level < T.thirdCrew) {
    return build(barracks, 'Upgrade the Barracks to strengthen your crews.');
  }

  const best = options.find(p => p.pct >= 50);
  if (best) {
    return attack(best, packed ?
      `Attack ${NAME[best.i]} at ${best.pct}%. Your HQ is full, so loot it.` :
      `Send ${army(s, best.army).name} to attack ${NAME[best.i]} at ${best.pct}%.`);
  }

  if (!packed) {
    const upgrade = ['hq', 'barracks', 'guards', 'shop']
      .map(building).find(b => b.can);
    if (upgrade) {
      return build(upgrade, `Upgrade ${upgrade.name} to level ${upgrade.level + 1}.`);
    }
  }

  for (const { a, r } of plans) {
    const step = frontier(s, a, r.move, 0);
    if (step) {
      return tip(`Move ${a.name} to ${NAME[step.i]} to reach more blocks.`,
        { t: 'move', army: a.id, i: step.i }, step.i);
    }
    const back = r.move.find(x => x.i === home(s, 1));
    if (back && (hp(a) < T.maxHp || normalCount(a) < capacity(s, 1))) {
      return tip(`Move ${a.name} home to heal and fill squad spots.`,
        { t: 'move', army: a.id, i: back.i }, back.i);
    }
  }

  if (crews.length) {
    const a = crews[0];
    return tip(`Keep ${a.name} at ${NAME[a.at]} to guard it.`,
      { t: 'hold', army: a.id }, a.at);
  }

  return tip(packed && space.nextAt ?
    'End your turn. Save for more room at HQ.' :
    'End your turn to collect pay and heal your crews.',
    { t: 'end', live: true });
}

export function advice(S) {
  const s = migrate(S);
  if (town(s)) {
    return townAdvice(s, (text, action, i) => ({
      text, action, do: action,
      ...(i != null ? { i } : {})
    }));
  }
  const tip = (text, action = null) => ({ text, do: action });
  if (s.phase === 'defend') {
    return tip(`Defend ${NAME[s.defend.i]} from ${who(s.defend.by)}.`);
  }
  if (s.phase === 'won') return tip('Downtown West is yours.');
  if (s.phase === 'lost') {
    return tip(`${who(s.stats.winner)} held Downtown West for three turns.`);
  }
  if (s.phase === 'claim') {
    if (full(s, 1, s.claim.i)) return tip('Loot this block while your land is full.');
    if (s.claim.i === MARK) return tip('Take Downtown West to start the count.');
    return tip('Take the block for steady pay or loot it for cash now.');
  }
  if (s.rampage && specials(s, 1)[0].ready) {
    return tip('Use Rampage now to send that crew out again.',
      { t: 'rampage', army: s.rampage.army });
  }
  const crews = s.armies.filter(a => a.o === 1 && ready(a));
  const dangerNow = threats(s).find(x => s.own[x.i] === 1);
  if (dangerNow && crews.length && gHold(s)) {
    return tip(`${who(dangerNow.by)} is heading for ${NAME[dangerNow.i]}.`,
      { t: 'look', i: dangerNow.i });
  }
  const options = [];
  for (const a of crews) {
    for (const r of routes(s, a).attack) {
      options.push({ a, p: forecast(s, a, r.i, r.path) });
    }
  }
  const mark = options.filter(x => x.p.i === MARK)
    .sort((a, b) => b.p.pct - a.p.pct)[0];
  if (mark && mark.p.pct && (urgent(s, 1) || mark.p.pct >= 55)) {
    return tip(`Downtown West is within reach at ${mark.p.pct}%.`,
      { t: 'look', i: MARK });
  }
  if (urgent(s, 1) && treaty(s, 1, s.own[MARK])) {
    return tip(`Your truce with ${who(s.own[MARK])} is protecting Downtown West.`);
  }
  if (s.offer) return tip(`${who(s.offer.from)} wants a truce.`);
  if (dangerNow && crews.length) {
    return tip(`${who(dangerNow.by)} is heading for ${NAME[dangerNow.i]}.`,
      { t: 'look', i: dangerNow.i });
  }
  const barracks = base(s, 1).find(b => b.k === 'barracks');
  if (barracks.can && barracks.level < T.secondCrew) {
    return tip('Upgrade the Barracks to strengthen your crews.', { t: 'base' });
  }
  const hurt = crews.find(a => hp(a) < 50 && a.at !== home(s, 1));
  if (hurt) return tip(`${hurt.name} can heal faster at home.`,
    { t: 'select', army: hurt.id });
  if (s.own[MARK] === 1 && crews.some(a => hops(a.at, MARK) <= 1)) {
    return tip('Keep a crew near Downtown West to guard it.', { t: 'look', i: MARK });
  }
  const best = options.sort((a, b) =>
    b.p.pct - a.p.pct || hops(a.p.i, MARK) - hops(b.p.i, MARK))[0];
  if (best && best.p.pct >= 55) {
    return tip(`${NAME[best.p.i]} looks good at ${best.p.pct}%.`,
      { t: 'look', i: best.p.i });
  }
  if (base(s, 1).some(b => b.can)) {
    return tip('There’s room for a base upgrade.', { t: 'base' });
  }
  if (crews.length) return tip('Move closer to Downtown West or hold to heal.',
    { t: 'select', army: crews[0].id });
  return tip('Your crews are ready for the next turn.', { t: 'end' });
}

// The corner advice keeps its original order of suggestions.
function gHold(s) {
  return town(s) && s.G[1].hold;
}

export function check(S) {
  const errors = [];
  const test = (ok, text) => { if (!ok) errors.push(text); };
  const integer = (x, min, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(x) && x >= min && x <= max;
  if (!S || typeof S !== 'object') return ['Missing state.'];
  try {
    const s = migrate(S);
    test(s.v === T.version, 'Wrong state version.');
    test(s.map == null || ['corner', 'town'].includes(s.map), 'Bad map.');
    test(integer(s.seed, 0, 0xffffffff) && integer(s.rng, 0, 0xffffffff), 'Bad seed.');
    test(integer(s.turn, 1), 'Bad turn.');
    test(Object.hasOwn(T.ai, s.level), 'Bad level.');
    test(Object.hasOwn(STYLE, s.style) &&
      (town(s) || s.style !== 'money'), 'Bad style.');
    test((town(s) ? ['1,2,3', '1,2,3,4'] : ['1,2', '1,2,3'])
      .includes(s.gangs.join(',')), 'Bad gangs.');
    if (town(s)) {
      test(s.townRules === 7, 'Wrong town rules.');
      test(typeof s.stats.border === 'boolean', 'Bad border flag.');
      test(s.since && typeof s.since === 'object', 'Missing block history.');
      for (const [i, turn] of Object.entries(s.since || {})) {
        test(validTile(Number(i)) && integer(turn, 1, s.turn),
          'Bad block history.');
      }
      const pressure = s.pressure;
      test(pressure && integer(pressure.turn, 1, s.turn) &&
        integer(pressure.attacks, 0) && Array.isArray(pressure.gangs) &&
        new Set(pressure.gangs).size === pressure.gangs.length &&
        pressure.gangs.every(o => validRival(s, 1, o)),
        'Bad rival attack history.');
      test(s.raids && integer(s.raids.done, 0) && ['shield', 'best', 'soft'].every(k => s.raids[k] &&
        Object.entries(s.raids[k]).every(([o, n]) => s.gangs.includes(Number(o)) && integer(n, 0, k === 'best' ? 3 : s.turn + 9))),
        'Bad raid record.');
      if (s.raids?.vow) test(s.gangs.includes(s.raids.vow.by) && s.raids.vow.by !== 1 &&
        integer(s.raids.vow.turn, 1, s.turn + 9), 'Bad revenge.');
      test(Object.entries(s.raids?.debt || {}).every(([o, n]) => s.gangs.includes(Number(o)) && integer(n, 0, s.turn + 9)) &&
        integer(s.raids?.even || 0, 0) && integer(s.raids?.days || 0, 0), 'Bad score to settle.');
      if (s.raids?.now) test(validRival(s, 1, s.raids.now.by) &&
        army(s, s.raids.now.army)?.o === s.raids.now.by, 'Bad raid on you.');
      test(!s.boss[1], 'The player cannot work for a rival.');
      for (const [key, owner] of Object.entries(s.boss)) {
        const b = Number(key);
        test(s.gangs.includes(b) && b !== 1 && validRival(s, b, owner) &&
          !master(s, owner) && !subjects(s, b).length, 'Bad boss agreement.');
        const joined = s.armies.filter(a => a.o === owner)
          .flatMap(a => a.squads.filter(q => q.boss === b));
        test(joined.length === 1, 'Missing recruited boss.');
        test(!s.G[b].hold, 'A recruited boss cannot win alone.');
      }
      if (s.pick) {
        const a = army(s, s.pick.army);
        test(s.phase === 'you' && a?.o === 1 &&
          JSON.stringify(s.pick.options) === JSON.stringify(perkOptions(a)),
          'Bad ability choice.');
      }
      if (s.phase === 'you') {
        const pending = s.armies.find(a => a.o === 1 && perkOptions(a));
        test((pending?.id ?? null) === (s.pick?.army ?? null),
          'Missing ability choice.');
      }
    }
    test(typeof s.free === 'boolean', 'Bad free setting.');
    test(['you', 'claim', 'defend', 'won', 'lost'].includes(s.phase), 'Bad phase.');
    test(Object.keys(s.own).length === IDS.length, 'Wrong block count.');
    for (const i of IDS) {
      test(s.own[i] === 0 || s.gangs.includes(s.own[i]), `Bad owner at ${i}.`);
    }
    const ids = new Set();
    const places = new Set();
    const homes = new Set();
    for (const o of s.gangs) {
      const g = s.G[o];
      const i = home(s, o);
      test(validTile(i) && i !== MARK && !homes.has(i), `Bad home for ${o}.`);
      if (town(s)) test(i === HOME[o], `Wrong town home for ${o}.`);
      homes.add(i);
      test(s.own[i] === o, `Bad home owner for ${o}.`);
      test(held(s, o) <= maximum(s, o), `Too many blocks for ${o}.`);
      test(integer(g.cash, 0), `Bad cash for ${o}.`);
      test(typeof g.built === 'boolean', `Bad upgrade flag for ${o}.`);
      for (const k of town(s) ? TOWN_KEYS : KEYS) {
        test(integer(g[k], isWork(k) ? 0 : 1, maxLevel(s, k)), `Bad ${k} for ${o}.`);
      }
      if (town(s)) test(Array.isArray(g.used) && g.used.length <= 3 &&
        (g.built || g.used.length < builders(s, o)), `Bad builders for ${o}.`);
      test(integer(g.hold, 0, T.hold), `Bad hold for ${o}.`);
      if (!town(s)) {
        test(!g.hold || s.own[MARK] === o, `Wrong landmark holder ${o}.`);
      } else {
        for (const k of ['buyAt', 'travelAt']) {
          test(g[k] === null || integer(g[k], 1, s.turn), `Bad ${k}.`);
        }
        for (const [key, turn] of Object.entries(s.taken[o])) {
          test(validRival(s, o, Number(key)) &&
            integer(turn, 1, s.turn), 'Bad capture record.');
        }
        for (const [key, turn] of Object.entries(s.locks[o])) {
          test(validRival(s, o, Number(key)) && Number(key) !== 1 &&
            integer(turn, 1, s.turn + T.challengeLock), 'Bad challenge lock.');
        }
      }
      test(s.armies.filter(a => a.o === o).length ===
        crewCount(s, g.barracks), `Wrong crew count for ${o}.`);
      test(['solid', 'shaky', 'rat'].includes(s.word[o]), 'Bad word.');
      test(integer(g.fixerAt, 1) && integer(g.fails, 0, 1), 'Bad Fixer timer.');
      test(integer(g.ratUntil, 0), 'Bad word timer.');
      for (const k of ['rampageAt', 'feudAt', 'brokeAt', 'offerAt']) {
        test(g[k] === null || integer(g[k], 1, s.turn), `Bad ${k}.`);
      }
      for (const b of rivals(s, o)) {
        test(Array.isArray(s.op[o][b]), 'Missing opinion.');
        for (const r of s.op[o][b]) {
          test(typeof r.why === 'string' && Number.isInteger(r.n) &&
            (r.until == null || integer(r.until, 1)), 'Bad opinion reason.');
        }
        const v = s.incidents[o][b];
        if (v) test(integer(v.turn, 1, s.turn) && typeof v.used === 'boolean' &&
          validTile(v.i) && ['attack', 'sabotage'].includes(v.kind), 'Bad incident.');
      }
      if (s.scout[o]) {
        test(validRival(s, o, s.scout[o].target) &&
          integer(s.scout[o].until, 1), 'Bad scouting report.');
      }
    }
    for (const a of s.armies) {
      test(s.gangs.includes(a.o), 'Bad crew owner.');
      const allowed = Array.from({
        length: crewCount(s, s.G[a.o].barracks)
      }, (_, n) => crewId(a.o, n));
      test(!ids.has(a.id) && allowed.includes(a.id), 'Bad crew number.');
      ids.add(a.id);
      test(validTile(a.at) && s.own[a.at] === a.o, `Crew ${a.id} is off its land.`);
      const place = `${a.o}/${a.at}`;
      test(a.at === home(s, a.o) || !places.has(place), `Crews overlap at ${a.at}.`);
      places.add(place);
      test(integer(a.out, 0, T.out), `Bad rest for ${a.id}.`);
      test(!a.out || (a.done && a.at === home(s, a.o)), `Resting crew ${a.id} moved.`);
      test(typeof a.done === 'boolean' && typeof a.held === 'boolean' &&
        typeof a.resting === 'boolean', 'Bad order flags.');
      test(!a.held || a.done, `Bad hold for crew ${a.id}.`);
      test(integer(normalCount(a), T.initialSquads, capacity(s, a.o)),
        'Bad squad count.');
      if (town(s)) {
        const l = a.leader;
        test(typeof l.name === 'string' && !!l.name &&
          integer(l.xp * 2, 0) && l.level === levelFor(l.xp),
          'Bad crew leader.');
        test(Array.isArray(l.perks) && l.perks.length <= 2 &&
          new Set(l.perks).size === l.perks.length &&
          l.perks.every(k => Object.hasOwn(PERKS, k)), 'Bad abilities.');
        if (l.perks.length) {
          test(l.level >= 3 && ['roadboss', 'bulldog'].includes(l.perks[0]),
            'Bad level 3 ability.');
        }
        if (l.perks.length > 1) {
          test(l.level >= 6 &&
            (a.id % 2 ? ['ghost', 'collector'] : ['medic', 'veteran'])
              .includes(l.perks[1]), 'Bad level 6 ability.');
        }
        test(['guard', 'ambush'].includes(a.stance), 'Bad stance.');
        test(a.stance !== 'ambush' || a.done && a.held, 'Bad ambush order.');
        test(a.stunAt === null || integer(a.stunAt, 1, s.turn + 1),
          'Bad stun timer.');
        test(a.squads.filter(q => !q.boss && specialKind(q.kind)).length <= 1,
          'Too many special squads.');
        for (const kind of Object.keys(ADVANCED)) {
          test(a.squads.filter(q => q.kind === kind).length <= 1,
            `Too many ${kind} squads.`);
        }
      }
      for (const q of a.squads) {
        const special = town(s) && specialKind(q.kind);
        const advanced = town(s) && advancedKind(q.kind);
        test(typeof q.kind === 'string' &&
          (T.kinds.includes(q.kind) || special || advanced), 'Bad squad kind.');
        if (advanced) {
          const info = ADVANCED[q.kind];
          test(s.G[a.o].barracks >= info.level, 'Locked squad kind.');
          test(q.boss == null, 'Advanced squad cannot be a recruited boss.');
          test(q.name === info.name && q.battleKind === info.battleKind,
            'Bad advanced battle squad.');
        }
        if (special) {
          const owner = q.boss ?? a.o;
          test(s.gangs.includes(owner) &&
            SPECIAL[styleOf(s, owner)].kind === q.kind, 'Wrong special squad.');
          test(q.battleKind === BATTLE_KIND[q.kind] &&
            typeof q.name === 'string', 'Bad battle squad.');
        }
        if (q.boss != null) {
          test(special && master(s, q.boss) === a.o &&
            q.leader === who(q.boss), 'Bad recruited squad.');
        }
        test(integer(q.hp, 0, T.maxHp), 'Bad squad health.');
        test(integer(q.rank * (rich(s, a.o) ? 2 : 1), 0,
          T.maxRank * (rich(s, a.o) ? 2 : 1)) &&
          (q.hp > 0 || !q.rank), 'Bad squad rank.');
      }
    }
    const pairs = new Set();
    for (const v of s.truce) {
      const key = [v.a, v.b].sort().join('/');
      test(s.gangs.includes(v.a) && validRival(s, v.a, v.b) &&
        integer(v.until, v.frozen ? 1 : s.turn + 1) &&
        (!v.frozen || frozenPair(s, v.a, v.b)) &&
        !pairs.has(key), 'Bad truce.');
      pairs.add(key);
    }
    if (s.offer) {
      test(validRival(s, 1, s.offer.from) && s.offer.kind === 'truce' &&
        !master(s, s.offer.from) && integer(s.offer.until, s.turn), 'Bad offer.');
    }
    for (const [i, v] of Object.entries(s.sab)) {
      test(validTile(Number(i)) && integer(v.until, 1), 'Bad sabotage timer.');
    }
    if (s.rampage) {
      const a = army(s, s.rampage.army);
      test(a && a.done && muscle(s, a.o) && s.rampage.turn === s.turn &&
        s.phase === 'you', 'Bad Rampage.');
    }
    test((s.phase === 'claim') === (s.claim != null), 'Claim and phase disagree.');
    test((s.phase === 'defend') === (s.defend != null),
      'Defence and phase disagree.');
    if (s.phase === 'defend') {
      const d = s.defend;
      const a = army(s, d.army);
      test(!s.plan && validRival(s, 1, d.by) && a?.o === d.by && ready(a),
        'Bad attacking crew.');
      test(validTile(d.i) && s.own[d.i] === 1, 'Bad defence target.');
      const r = routes(s, a).attack.find(x => x.i === d.i);
      test(r && Array.isArray(d.path) && d.path.length === r.path.length &&
        r.path.every((i, n) => d.path[n] === i) &&
        d.from === r.path[r.path.length - 2], 'Bad attack path.');
      test(r && integer(d.pct, town(s) ? 0 : 1, 100) &&
        forecast(s, a, d.i, r.path, true).pct === d.pct, 'Bad attack odds.');
      test(d.plan === null || (army(s, d.plan.army)?.o === d.by &&
        validTile(d.plan.i)), 'Bad saved plan.');
      const left = s.armies.filter(b =>
        b.o === d.by && b.id !== d.army && ready(b));
      test(Array.isArray(d.remaining) && d.remaining.length === left.length &&
        new Set(d.remaining).size === left.length &&
        left.every(b => d.remaining.includes(b.id)), 'Bad remaining crews.');
    }
    if (s.claim) {
      const a = army(s, s.claim.army);
      test(a?.o === 1 && a.done && a.at === s.claim.from, 'Bad claiming crew.');
      test(validTile(s.claim.i) && s.own[s.claim.i] !== 1 &&
        !safe(s, s.claim.i), 'Bad claim target.');
      test(!full(s, 1, s.claim.i) || !(s.looted[s.claim.i]?.until > s.turn),
        'No legal claim.');
    }
    for (const [o, p] of Object.entries(s.plans)) {
      const side = Number(o);
      const own = army(s, p.army)?.o === side ||
        (!army(s, p.army) && (p.army === crewId(side, 1) ||
          town(s) && p.army === crewId(side, 2)));
      test(validRival(s, 1, side) && own && validTile(p.i), 'Bad plan.');
    }
    if (s.plan) {
      test(validRival(s, 1, s.plan.by ?? army(s, s.plan.army)?.o) &&
        validTile(s.plan.i), 'Bad first plan.');
    }
    for (const [i, v] of Object.entries(s.looted)) {
      test(validTile(Number(i)) && integer(v.until, 1) && integer(v.noPay, 1),
        'Bad loot timer.');
    }
    test(Array.isArray(s.log) && s.log.length <= T.logLimit, 'Bad log.');
    test(integer(s.stats.completed, 0), 'Bad completed turn count.');
    test(s.stats.completed === s.turn - (['won', 'lost'].includes(s.phase) ? 0 : 1),
      'Turn count disagrees.');
    if (s.phase === 'won' || s.phase === 'lost') {
      const o = s.stats.winner;
      test(s.gangs.includes(o) && (s.phase === 'won') === (o === 1) &&
        s.G[o].hold === T.hold, 'Bad winner.');
      if (town(s)) test(totalBlocks(s, o) >= T.townWin,
        'Winner has too few blocks.');
      test(s.turn >= T.hold, 'Campaign ended too early.');
    }
  } catch (error) {
    errors.push(`Incomplete state: ${error.message}`);
  }
  return errors;
}
// How many upgrades are left this turn, and how many builders you have.
export function builderCount(S, o = 1) {
  const s = migrate(S);
  const all = builders(s, o);
  return { all, left: town(s) ? Math.max(0, all - s.G[o].used.length) :
    Number(!s.G[o].built) };
}

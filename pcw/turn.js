// turn.js
import {
  IDS, NB, NAME, SIZE, MARK, HOME, START, hops,
  MAP, DISTRICT, DISTRICTS, LANDMARKS, useMap
} from './corner.js';

export const GANG = {
  1: { name: 'You' },
  2: { name: 'Dozer', boss: 'Dozer', colour: '#e8336d' },
  3: { name: 'Nikki', boss: 'Nikki', colour: '#22a6d6' }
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
  }
};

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
    3: ['shooters', 'bruisers', 'shields']
  },
  names: {
    1: ['Your crew', "Tess Boyko's crew", "Cal Reid's crew"],
    2: ["Dozer's crew", "Moose Lavoie's crew", "Wade Hill's crew"],
    3: ["Nikki's crew", "Rae Park's crew", "Jo Bell's crew"]
  },
  truce: 10,
  grudge: 8,
  wordWindow: 20,
  rat: 8,
  rampage: 5,
  feud: 6,
  planFloor: 40,
  logLimit: 80,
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
const TOWN_KEYS = [...KEYS, 'hq'];
const LABEL = {
  shop: 'Shop', barracks: 'Barracks', guards: 'Guards', hq: 'HQ'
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
const maxLevel = (s, k) => k === 'hq' ? T.hqRoom.length :
  town(s) && k === 'barracks' ? T.townBarracks : T.levels;
const hp = a => a.squads.reduce((n, q) => n + q.hp, 0) / a.squads.length;
const live = a => !a.out && !a.resting && a.squads.some(q => q.hp > 0);
const ready = a => live(a) && !a.done;
const squad = kind => ({ kind, hp: T.maxHp, rank: 0 });
const decimal = n => Math.round(n * 10) / 10;
const validTile = i => Number.isInteger(i) && IDS.includes(i);
const clone = s => JSON.parse(JSON.stringify(s));
const home = (s, o) => s.home[o];
const safe = (s, i) => s.gangs.some(o => home(s, o) === i);
const rivals = (s, o) => s.gangs.filter(b => b !== o);
const styleOf = (s, o) => o === 1 ? s.style : o === 2 ? 'muscle' : 'schemer';
const schemer = (s, o) => styleOf(s, o) === 'schemer';
const active = (s, v) => !!v && v.until > s.turn;
const pair = (v, a, b) =>
  (v.a === a && v.b === b) || (v.a === b && v.b === a);
const treaty = (s, a, b, turn = s.turn) =>
  s.truce.find(v => pair(v, a, b) && v.until > turn);
const validRival = (s, o, b) => b !== o && s.gangs.includes(b);
const factor = (s, o) => o === 1 ? 1 : T.ai[s.level].pay;
const validHp = (v, n) =>
  Array.isArray(v) && v.length === n && Array.from(v).every(Number.isFinite);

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
  // Keep t for the old battle and animation screens.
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
  if (n === 2) return 6 + o;
  return o === 3 ? 5 + n : o + n * 2;
}

function makeArmy(s, o, n) {
  return {
    id: crewId(o, n),
    o, name: T.names[o][n],
    at: home(s, o),
    squads: T.initial[o].map(squad),
    done: false, held: false, out: 0, resting: false
  };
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

export function newGame({
  seed = 1, level = 'normal', free = false, style = 'muscle',
  map = 'corner'
} = {}) {
  useMap(map);
  seed = Number(seed) >>> 0;
  if (!Object.hasOwn(T.ai, level)) level = 'normal';
  if (!Object.hasOwn(STYLE, style)) style = 'muscle';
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
  // Leave the shape and key order of corner saves alone.
  if (map === 'town') {
    s.map = 'town';
    s.stats.border = false;
  }
  politics(s);
  for (const o of s.gangs) {
    s.G[o] = group(o);
    if (town(s)) s.G[o].hq = 1;
    for (const i of START[o]) s.own[i] = o;
    s.armies.push(makeArmy(s, o, 0));
  }
  pay(s, 1, []);
  announce(s, []);
  return s;
}

// Call on parsed saves before handing them to the map.
export function migrate(S) {
  selectMap(S);
  if (S?.v !== 1) return S;
  const s = clone(S);
  s.v = 2;
  s.style = 'muscle';
  s.gangs = [1, 2];
  s.home = { 1: HOME[1], 2: HOME[2] };
  for (const o of s.gangs) s.G[o] = { ...group(o), ...s.G[o] };

  // Do not turn a pending claim into an attack on a new home.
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

function districtInfo(s, k) {
  const { name, landmark, ids } = DISTRICTS[k];
  const counts = { 1: 0, 2: 0, 3: 0 };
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

// The existing preview screen reads room.have.
function previewRoom(s, o) {
  const have = held(s, o);
  if (!town(s)) return { have, max: T.maxBlocks };
  return { have, ...room(s, o) };
}

export function goal(S) {
  const s = migrate(S);
  return {
    kind: MAP.goal,
    need: town(s) ? T.townWin : T.hold,
    hold: Object.fromEntries(s.gangs.map(o => [o, s.G[o].hold])),
    text: town(s) ?
      `Hold ${T.townWin} blocks for ${T.hold} checks in a row.` :
      `Hold Downtown West for ${T.hold} checks in a row.`
  };
}

function reason(s, a, b, why, n, turns = 0) {
  if (!validRival(s, a, b)) return;
  const r = { why, n };
  if (turns) r.until = s.turn + turns;
  s.op[a][b].push(r);
}

function leader(s) {
  return s.gangs.slice().sort((a, b) =>
    count(s, b) - count(s, a) ||
    (!town(s) ? Number(s.own[MARK] === b) - Number(s.own[MARK] === a) : 0) ||
    a - b)[0];
}

function watching(s) {
  return town(s) && s.stats.border &&
    rivals(s, 1).every(o => count(s, 1) > count(s, o));
}

function border(s, events) {
  if (!town(s) || s.stats.border || count(s, 1) < T.border) return;
  s.stats.border = true;
  emit(s, events, 'border',
    `Boss of the Border! You hold ${T.border} blocks.`, { o: 1 });
  emit(s, events, 'watch',
    'Dozer and Nikki are watching you now.', { o: 1 });
}

function rawOpinion(s, a, b) {
  return (s.op[a]?.[b] || []).filter(r => r.until == null || active(s, r));
}

function atWar(s, a, b) {
  return a !== b && !treaty(s, a, b) &&
    [...rawOpinion(s, a, b), ...rawOpinion(s, b, a)]
      .some(r => r.n < 0);
}

export function opinion(S, a, b) {
  const s = migrate(S);
  if (!s.gangs.includes(a) || !validRival(s, a, b)) {
    return { score: 0, reasons: [] };
  }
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
    const why = s.phase !== 'you' ? 'Finish this choice first.' :
      cannotDeal(s, 1, o);
    return {
      with: o, kind: 'truce', active: !!v, until: v?.until ?? null,
      canOffer: !why, why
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
  if (fewest && view.score < 0) line = 'I need time to get back on my feet.';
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
  if (!target || target === o) return;
  s.incidents[o][target] = {
    turn: s.turn, kind, i, used: false
  };
}

function canFrame(s, o, target, as) {
  const v = s.incidents[o]?.[target];
  return validRival(s, o, target) && validRival(s, o, as) &&
    target !== as && v && !v.used && s.turn - v.turn <= 3;
}

function odds(s, o, target) {
  const den = s.G[o].guards - s.G[target].guards;
  return Math.max(20, Math.min(95,
    Math.round(65 + 5 * den + (schemer(s, o) ? 10 : -10))));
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
    const why = s.phase !== 'you' ? 'Finish this choice first.' :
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
  g.fixerAt = s.turn + (schemer(s, o) ? 2 : 3);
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
      g.fixerAt = s.turn + 3;
      text += ' The Fixer is out for 3 turns.';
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

export function specials(S, o = 1) {
  const s = migrate(S);
  if (!s.gangs.includes(o)) return [];
  const g = s.G[o];
  const feud = schemer(s, o);
  const kind = feud ? 'feud' : 'rampage';
  const wait = feud ? cooldown(s, g.feudAt, T.feud) :
    cooldown(s, g.rampageAt, T.rampage);
  const v = s.truce.find(x => x.a !== o && x.b !== o && active(s, x));
  const a = army(s, s.rampage?.army);
  const why = s.phase !== 'you' ? 'Finish this choice first.' :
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
        a === b || !treaty(s, a, b)) return 'Choose two other gangs with a truce.';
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
    if (!active(s, v)) {
      emit(s, events, 'expired',
        `The truce between ${who(v.a)} and ${who(v.b)} ended.`,
        { by: v.a, with: v.b });
    }
  }
  s.truce = s.truce.filter(v => active(s, v));
  for (const o of s.gangs) {
    const g = s.G[o];
    for (const b of rivals(s, o)) {
      s.op[o][b] = rawOpinion(s, o, b);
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

export function income(S, o) {
  const s = migrate(S);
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
  return { total: blocks + shop, blocks, shop };
}

function pay(s, o, events) {
  const amount = income(s, o).total;
  s.G[o].cash += amount;
  emit(s, events, 'pay', `${who(o)} got ${money(amount)}.`, { o, amount });
}

function effect(s, k, level, f) {
  if (k === 'shop') {
    return `${money(Math.round(T.shop * T.shopGrowth ** (level - 1) * f))} a turn`;
  }
  if (k === 'hq') return `Room for ${T.hqRoom[level - 1]} blocks`;
  if (k === 'guards') return `${T.defence[level - 1]} guard strength`;
  const crews = crewCount(s, level);
  return `${T.strength[level - 1]} strength, ${crews} ` +
    `${crews === 1 ? 'crew' : 'crews'}, ${slots(s, level)} squads each`;
}

function upgradeCost(s, k, level) {
  if (level >= maxLevel(s, k) || s.free) return 0;
  if (k === 'hq') return T.hqCost[level - 1];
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
    const need = k === 'hq' ? 0 : T.needBlocks[level] || 0;
    const cost = upgradeCost(s, k, level);
    const required = k === 'hq' ? hqNeed(g) : 0;
    const why = level === max ? 'Fully upgraded.' :
      s.phase !== 'you' ? 'Finish this turn first.' :
      g.built ? 'One upgrade each turn.' :
      g.barracks < required || g.guards < required ?
        `Upgrade Barracks and Guards to level ${required} first.` :
      n < need ? `Hold ${need} blocks first. You have ${n}.` :
      g.cash < cost ? `Save ${money(cost - g.cash)} more.` : '';
    return {
      k, name: LABEL[k], level, max,
      now: effect(s, k, level, f),
      next: level < max ? effect(s, k, level + 1, f) : null,
      cost, can: !why, why
    };
  });
}

function build(s, o, k, events) {
  const b = base(s, o).find(x => x.k === k);
  if (!b?.can) return b?.why || 'Choose a base upgrade.';
  const g = s.G[o];
  g.cash -= b.cost;
  g.built = true;
  g[k]++;
  let text = `${who(o)} upgraded the ${b.name} to level ${g[k]}.`;
  if (k === 'barracks') {
    if (g[k] === T.secondCrew || town(s) && g[k] === T.thirdCrew) {
      const a = makeArmy(s, o, crewCount(s, g[k]) - 1);
      s.armies.push(a);
      text += ` ${a.name} arrived at home.`;
    }
    if (g[k] === T.fourthSquad || town(s) && g[k] === T.fifthSquad) {
      text += ' Each crew has room for one more squad.';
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
    (!b || !treaty(s, o, b, turn)) &&
    (town(s) || i !== MARK || o === 1 || b || turn >= T.ai[s.level].wait) &&
    !(o !== 1 && turn <= T.peace && b === 1) &&
    (!full(s, o, i) || !(s.looted[i]?.until > turn));
}

function routes(s, a, turn = s.turn, ignoreDone = false) {
  const result = { move: [], attack: [] };
  if (!a || !live(a) || (!ignoreDone && a.done)) return result;
  const seen = new Set([a.at]);
  const queue = [[a.at]];
  for (let n = 0; n < queue.length; n++) {
    const path = queue[n];
    const at = path[path.length - 1];
    for (const i of NB[at]) {
      if (seen.has(i)) continue;
      if (s.own[i] === a.o) {
        if (path.length > T.move) continue;
        seen.add(i);
        const next = [...path, i];
        queue.push(next);
        if (!occupied(s, a, i)) result.move.push({ i, path: next });
      } else if (path.length <= T.attack && canTarget(s, a.o, i, turn)) {
        seen.add(i);
        result.attack.push({ i, path: [...path, i] });
      }
    }
  }
  return result;
}

export function moves(S, armyId) {
  const s = migrate(S);
  return s.phase === 'you' ? routes(s, army(s, armyId)) :
    { move: [], attack: [] };
}

function raw(s, a) {
  const value = a.squads.reduce((sum, q) =>
    sum + q.hp / T.maxHp * (1 + q.rank * T.rank), 0);
  const mil = a.o === 1 ? 1 : settings(s).mil;
  const power = schemer(s, a.o) ? 1 : 1.08;
  return T.strength[s.G[a.o].barracks - 1] *
    mil * power * value / T.initialSquads;
}

function counter(a, b) {
  const x = T.kinds.indexOf(a);
  const y = T.kinds.indexOf(b);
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

function defender(s, o, i) {
  if (!o) return null;
  let best = null;
  for (const a of s.armies) {
    if (a.o !== o || !live(a) || hops(a.at, i) > 1) continue;
    if (!best || raw(s, a) > raw(s, best) ||
        (raw(s, a) === raw(s, best) && a.at === i)) best = a;
  }
  return best;
}

function guardFactor(s, o, i) {
  return (o && schemer(s, o) ? 0.9 : 1) *
    (o && s.word[o] === 'rat' ? 0.75 : 1) *
    (active(s, s.sab[i]) ? 0.7 : 1);
}

function comeback(s, o) {
  return !!o && count(s, o) <=
    (town(s) ? T.townComebackBlocks : T.comebackBlocks);
}

function defendingSquads(s, i, includeArmy) {
  const owner = s.own[i];
  const rank = owner ? s.G[owner].guards - 1 : landmark(i) ? 2 : 0;
  const h = defender(s, owner, i);
  const bonus = town(s) && comeback(s, owner) ? T.comeback : 1;
  const list = guards(s, i).map(kind => ({
    kind, hp: T.maxHp, rank, from: 'guard',
    strength: guardFactor(s, owner, i) * bonus
  }));
  if (h) {
    for (const q of h.squads) {
      if (q.hp > 0) {
        const v = { ...q, from: 'crew' };
        if (includeArmy) v.army = h.id;
        list.push(v);
      }
    }
  }
  return list;
}

export function foeSquads(S, armyId, i) {
  const s = migrate(S);
  return army(s, armyId) && validTile(i) ? defendingSquads(s, i, false) : [];
}

export function defenders(S) {
  const s = migrate(S);
  return s.phase === 'defend' && s.defend ?
    defendingSquads(s, s.defend.i, true) : [];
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

function forecast(s, a, i, path) {
  const o = a.o;
  const owner = s.own[i];
  const g = guards(s, i);
  const h = defender(s, owner, i);
  const kinds = a.squads.filter(q => q.hp).map(q => q.kind);
  const opposing = [...g, ...(h ? h.squads.filter(q => q.hp).map(q => q.kind) : [])];
  const bias = matchup(kinds, opposing);
  const strength = raw(s, a);
  const plain = owner ? T.defence[s.G[owner].guards - 1] :
    landmark(i) ? T.landmarkGuard :
    T.locals[SIZE[i]] + T.distance * Math.max(0, hops(home(s, o), i) - 1);
  const guard = plain * guardFactor(s, owner, i);
  const bonus = comeback(s, owner) ? guard * (T.comeback - 1) : 0;
  const help = h ? raw(s, h) * T.helper : 0;
  const atk = strength * (1 + bias * T.match);
  const def = (guard + bonus + help) * (1 - bias * T.match);
  let pct = atk <= 0 ? 0 :
    Math.round(100 / (1 + (def / atk) ** T.exponent));
  if (pct >= T.certain) pct = 100;
  if (pct <= T.impossible) pct = 0;
  const match = bias > 0 ? 'good' : bias < 0 ? 'bad' : 'even';
  const parts = {
    atk: [{ t: 'Crew', v: decimal(strength) }],
    def: [{ t: owner ? 'Guards' : 'Locals', v: decimal(plain) }]
  };
  let value = plain;
  function adjust(text, f) {
    parts.def.push({ t: text, v: decimal(value * (f - 1)) });
    value *= f;
  }
  if (owner && schemer(s, owner)) adjust('Schemer', 0.9);
  if (owner && s.word[owner] === 'rat') adjust('Broken promises', 0.75);
  if (active(s, s.sab[i])) adjust('Sabotage', 0.7);
  if (bonus) parts.def.push({ t: 'Last few blocks', v: decimal(bonus) });
  if (h) parts.def.push({ t: h.name, v: decimal(help) });
  if (bias) {
    parts.atk.push({ t: 'Squad match', v: decimal(atk - strength) });
    parts.def.push({ t: 'Squad match', v: decimal(def - guard - bonus - help) });
  }
  return {
    ok: true, why: '', i, path, owner, pct,
    sure: pct === 0 || pct === 100,
    atk: decimal(atk), def: decimal(def), parts,
    guards: g, helper: h?.id ?? null, match,
    matchText: match === 'good' ? 'Your squads have an edge.' :
      match === 'bad' ? 'Their squads have an edge.' : 'The squads are evenly matched.',
    pay: rate(i),
    loot: s.looted[i]?.until > s.turn ? 0 : rate(i) * T.lootTurns,
    room: previewRoom(s, o), wear: damageFor(a, opposing, pct, true)
  };
}

function unavailable(s, a, i) {
  if (!a) return 'Choose a crew.';
  if (s.phase !== 'you') return 'Finish the current choice first.';
  if (a.out || a.resting) return `${a.name} is resting at home.`;
  if (a.done) return 'This crew has finished for the turn.';
  if (!live(a)) return 'This crew needs to heal.';
  if (!validTile(i)) return 'Choose a block on the map.';
  if (safe(s, i)) return 'Home blocks are safe.';
  if (s.own[i] === a.o) return 'This block already belongs to this crew’s side.';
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
  const r = s.phase === 'you' && a ?
    routes(s, a).attack.find(x => x.i === i) : null;
  if (r) return forecast(s, a, i, r.path);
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

function wound(a, damage, won) {
  a.squads.forEach((q, n) => {
    q.hp = Math.max(0, q.hp - damage[n]);
    if (!q.hp) q.rank = 0;
    else if (won) q.rank = Math.min(T.maxRank, q.rank + 1);
  });
}

function sendHome(s, a, events) {
  a.at = home(s, a.o);
  a.out = T.out;
  a.resting = true;
  a.done = true;
  a.held = false;
  emit(s, events, 'home',
    `${a.name} went home to rest for ${T.out} turns.`,
    { o: a.o, army: a.id, i: a.at, out: a.out });
}

function battleDamage(a, values) {
  return a.squads.map((q, n) =>
    q.hp - Math.max(0, Math.min(q.hp, Math.round(values[n]))));
}

function fight(s, a, p, events, fought = null) {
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
  wound(a, fought ? battleDamage(a, fought.hp) :
    damageFor(a, enemies, p.pct, won), won);
  if (h) wound(h, fought ? battleDamage(h, fought.foeHp) :
    damageFor(h, attackingKinds, p.pct, !won), !won);
  s.stats.fights++;
  if (a.o === 1) s.stats[won ? 'wins' : 'losses']++;
  emit(s, events, 'fight',
    `${a.name} ${won ? 'won' : 'lost'} at ${NAME[p.i]} with a ${p.pct}% chance.`,
    {
      o: a.o, army: a.id, i: p.i, path: p.path, pct: p.pct,
      won, roll: r, helper: p.helper, before,
      after: a.squads.map(q => q.hp), defender: p.owner,
      helperBefore, helperAfter: h ? h.squads.map(q => q.hp) : []
    });
  if (!won) {
    sendHome(s, a, events);
    return false;
  }
  if (h) sendHome(s, h, events);
  s.claim = { army: a.id, i: p.i, from: a.at };
  s.phase = 'claim';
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
      reason(s, old, o, 'You took my block', -2);
      emit(s, events, 'lost', `${who(old)} lost ${NAME[i]}.`, { o: old, i });
      for (const b of s.armies) {
        if (b.o === old && b.at === i && !b.resting) sendHome(s, b, events);
      }
    }
    s.own[i] = o;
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
    const amount = rate(i) * T.lootTurns;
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
  s.rampage = !schemer(s, o) && live(a) ?
    { army: id, turn: s.turn } : null;
  return '';
}

function march(s, a, r, events, text = '') {
  a.at = r.i;
  a.done = true;
  a.held = false;
  emit(s, events, 'march',
    text || `${a.name} moved to ${NAME[r.i]}.`,
    { o: a.o, army: a.id, i: r.i, path: r.path });
}

function hold(s, a, events, text = '') {
  a.done = true;
  a.held = true;
  emit(s, events, 'hold',
    text || `${a.name} held ${NAME[a.at]}.`,
    { o: a.o, army: a.id, i: a.at });
}

function begin(s, o, events) {
  s.G[o].built = false;
  for (const a of s.armies) {
    if (a.o !== o) continue;
    const before = a.squads.map(q => q.hp);
    const amount = a.at === home(s, o) ? T.homeHeal : T.heal;
    for (const q of a.squads) {
      if (!q.hp) {
        q.hp = T.revive;
        q.rank = 0;
      } else q.hp = Math.min(T.maxHp, q.hp + amount);
    }
    a.held = false;
    a.resting = a.out > 0;
    a.done = a.resting;
    if (a.out) a.out--;
    if (before.some((v, n) => v !== a.squads[n].hp)) {
      emit(s, events, 'heal', `${a.name} rested and healed.`, {
        o, army: a.id, i: a.at, before, after: a.squads.map(q => q.hp)
      });
    }
  }
  pay(s, o, events);
}

function danger(s, o, i) {
  return s.armies.filter(a => a.o !== o && !treaty(s, a.o, o) &&
    live(a) && hops(a.at, i) <= 1).length;
}

function urgent(s, o) {
  if (town(s)) {
    return !s.stats.endless && rivals(s, o).some(b =>
      s.G[b].hold >= T.hold - 1 && count(s, b) >= T.townWin);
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
    score += cfg.pressure;
    if (!p.helper) score += 12;
    if (d.owner === p.owner) score += 12;
    if (p.owner === view.leader) score += 8;
    if (p.owner === 1 && view.watch) score += cfg.watch;
    if (s.G[p.owner].hold >= T.hold - 1) score += 500;
    if (o === 3) {
      const opinion = view.opinion[p.owner] || 0;
      score -= Math.max(-3, Math.min(3, opinion)) * 3;
    }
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
  const options = routes(s, a).attack.map(r => {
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

  // Save for an upgrade that is holding up expansion.
  if (space <= 0 && g.hq < T.hqRoom.length) {
    const k = g.barracks < required ? 'barracks' :
      g.guards < required ? 'guards' : 'hq';
    if (can(k)) build(s, o, k, events);
    return;
  }

  if (cfg.buildChance < 1 && random(s) >= cfg.buildChance) return;

  const order = [];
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

function aiBuild(s, o, events) {
  if (town(s)) return townBuild(s, o, events);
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

function refit(s, a, target) {
  if (a.at !== home(s, a.o) || a.out) return;
  const enemies = target ? guards(s, target) : [];
  const picks = T.kinds.slice().sort((x, y) =>
    matchup([y], enemies) - matchup([x], enemies));
  while (a.squads.length < capacity(s, a.o)) a.squads.push(squad(picks[0]));
  if (s.level === 'easy' || !target) return;
  for (const q of a.squads) {
    if (q.rank > 1 || matchup([q.kind], enemies) >= 0) continue;
    q.kind = picks[0];
    q.rank = 0;
    if (s.level === 'normal') break;
  }
}

function futureSide(s, o) {
  const f = clone(s);
  begin(f, o, []);
  aiBuild(f, o, []);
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
            !((town(f) ? c.p.owner && f.G[c.p.owner].hold >= T.hold - 1 :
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
        `Nikki is watching ${NAME[plan.i]}.`,
      { o, ...plan, path: best.p.path, pct: best.p.pct });
  }
}

export function threats(S) {
  const s = migrate(S);
  const out = [];
  if (s.phase !== 'you') return out;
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
    const stop = town(f) ? p.owner && f.G[p.owner].hold >= T.hold - 1 :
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
    !s.armies.some(a => a.o === b && live(a) && hp(a) >= 50);
}

function aiDeals(s, o, events) {
  const g = s.G[o];
  const l = leader(s);
  if (o === 3) {
    for (const b of rivals(s, o)) {
      if (treaty(s, o, b) && opinion(s, o, b).score < 0 && weak(s, o, b)) {
        say(s, events, o, 'Nothing personal.');
        breakTruce(s, o, b, events);
        return;
      }
    }
    const v = s.truce.find(x => x.a !== o && x.b !== o && active(s, x));
    if (v && specials(s, o)[0].ready &&
        (l !== o || urgent(s, o))) {
      special(s, o, { t: 'feud', a: v.a, b: v.b }, events);
    }
  }
  if (s.turn < 3 || g.offerAt != null && s.turn - g.offerAt < 5) return;
  const choices = rivals(s, o).filter(b =>
    b !== l && !cannotDeal(s, o, b) && (b !== 1 || !s.offer));
  if (!choices.length) return;
  if (random(s) >= (o === 3 ? 0.42 : 0.08)) return;
  const b = choices.sort((a, b) =>
    count(s, a) - count(s, b) || a - b)[0];
  g.offerAt = s.turn;
  if (b === 1) {
    s.offer = { from: o, kind: 'truce', until: s.turn + 1 };
    const line = l !== o ?
      `Truce? ${who(l)} is getting greedy.` : 'Truce? We both need a break.';
    emit(s, events, 'offer', `${who(o)}: ${line}`,
      { by: o, to: 1, kind: 'truce', until: s.offer.until });
  } else {
    say(s, events, o, `How about a truce, ${who(b)}?`);
    offerTo(s, o, b, events);
  }
}

function aiScheme(s, o, events) {
  if (s.turn < s.G[o].fixerAt) return;
  const jobs = schemes(s, o);
  const picks = kind => jobs.find(x => x.kind === kind).targets;
  const l = leader(s);
  const plan = s.plans[o];
  const near = i => NB[i].some(j => s.own[j] === o);
  const enemy = rivals(s, o).sort((a, b) =>
    opinion(s, o, a).score - opinion(s, o, b).score ||
    count(s, b) - count(s, a))[0];
  let kind;
  let pick;
  if (o === 2) {
    if (!plan || !s.own[plan.i] || random(s) >= 0.18) return;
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

// Find a frontier through owned land. The actual march still uses routes().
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
      if (focus && owner === focus) score += 55;
      if (owner && s.G[owner].hold >= T.hold - 1) score += 120;
      if (path.length <= T.attack) continue;
      const step = path.slice(1, T.move + 1).reverse().find(j => legal.has(j));
      if (step == null) continue;
      if (!best || score > best.score) best = { step, score };
    }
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
    s.G[x.p.owner].hold >= T.hold - 1 && x.p.pct > 0);
  if (stop && last) return last.p;

  if (hp(a) < cfg.retreat && !stop) {
    if (back) march(s, a, back, events, `${who(o)} pulled back to heal.`);
    else hold(s, a, events, `${a.name} stayed to heal.`);
    return;
  }

  const floor = Math.max(T.planFloor, cfg.risk - 8);
  const focus = watch ? 1 : stop ? leader(s) : 0;
  const target = focus && options.find(x =>
    x.p.owner === focus && x.p.pct >= floor);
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
  if (back && (hp(a) < 75 || a.squads.length < capacity(s, o))) {
    march(s, a, back, events, `${who(o)} pulled back to regroup.`);
    return;
  }

  // A weak crew can be stranded behind a landmark.
  // Let a healthy crew take a calculated risk if no other route exists.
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

function startAI(s, o, events, liveDefence) {
  if (!s.gangs.includes(o)) {
    finish(s, events);
    return;
  }
  s.plan = null;
  s.rampage = null;
  begin(s, o, events);
  aiBuild(s, o, events);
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
    const p = aiOrder(s, a, events, plan);
    if (!p) continue;
    if (p.owner) {
      const line = p.i === MARK ? 'Downtown West is mine.' :
        o === 3 ? `I want ${NAME[p.i]}.` : `Move over, ${subject(p.owner)}.`;
      say(s, events, o, line, { i: p.i });
    }
    if (liveDefence && p.owner === 1) {
      s.phase = 'defend';
      s.defend = {
        by: o, army: a.id, i: p.i, from: p.path[p.path.length - 2],
        pct: p.pct, path: p.path.slice(), plan, remaining: queue.slice()
      };
      return;
    }
    if (aiAttack(s, a, p, events)) queue.unshift(a.id);
  }
  if (o === 2 && s.gangs.includes(3)) startAI(s, 3, events, liveDefence);
  else finish(s, events);
}

function resolveDefence(s, action, events) {
  const d = s.defend;
  const a = army(s, d.army);
  const p = forecast(s, a, d.i, d.path);
  let fought = null;
  if (action.t === 'defended') {
    const list = defenders(s);
    if (typeof action.win !== 'boolean' ||
        !validHp(action.hp, a.squads.length) ||
        !validHp(action.foeHp, list.length)) {
      return 'That battle could not be counted.';
    }
    const h = p.helper === null ? null : army(s, p.helper);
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
      const n = town(s) ? count(s, o) : 0;
      const qualifies = town(s) ? n >= T.townWin : s.own[MARK] === o;
      g.hold = qualifies ? g.hold + 1 : 0;
      if (g.hold) {
        const text = town(s) ?
          `${who(o)} held ${n} blocks for ${g.hold} of ${T.hold} checks.` :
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
  for (const [i, v] of Object.entries(s.looted)) {
    if (v.until <= s.turn && v.noPay <= s.turn) delete s.looted[i];
  }
  expire(s, events);
  emit(s, events, 'turn', `Turn ${s.turn} has started.`, { o: 1, turn: s.turn });
  begin(s, 1, events);
  announce(s, events);
}

export function act(S, action) {
  selectMap(S);
  const fail = why => ({ S, ok: false, why, events: [] });
  if (!action || typeof action !== 'object') return fail('Choose an order.');
  const t = action.t;
  const s = clone(migrate(S));
  const events = [];
  const success = () => ({ S: s, ok: true, events, why: '' });

  if (s.phase === 'won' || s.phase === 'lost') {
    if (t !== 'keepPlaying') return fail('The campaign is over.');
    s.stats.endless = true;
    for (const o of s.gangs) s.G[o].hold = 0;
    nextTurn(s, events);
    return success();
  }

  const defending = t === 'defended' || t === 'roll';
  if (s.phase === 'defend' && !defending) return fail('Defend your block first.');
  if (s.phase !== 'defend' && defending) return fail('There’s no attack to defend.');
  if (s.phase === 'claim' && t !== 'claim') return fail('Choose Take or Loot first.');
  if (s.phase !== 'claim' && t === 'claim') return fail('There’s no block to claim.');

  // A failed order leaves the opportunity intact because S is unchanged.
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
  } else if (t === 'rampage' || t === 'feud') {
    why = special(s, 1, action, events);
  } else if (['move', 'attack', 'fought', 'hold', 'squad', 'fill'].includes(t)) {
    const a = army(s, action.army);
    if (!a || a.o !== 1) return fail('Choose one of your crews.');
    if (!ready(a)) return fail(unavailable(s, a, action.i));
    if (t === 'move') {
      const r = routes(s, a).move.find(x => x.i === action.i);
      if (!r) return fail('Choose a free block within three links on your land.');
      march(s, a, r, events);
    } else if (t === 'attack' || t === 'fought') {
      const p = preview(s, a.id, action.i);
      if (!p.ok) return fail(p.why);
      if (t === 'fought') {
        const h = p.helper === null ? null : army(s, p.helper);
        if (typeof action.win !== 'boolean' ||
            !validHp(action.hp, a.squads.length) ||
            !validHp(action.foeHp, h ? h.squads.length : 0)) {
          return fail('That battle could not be counted.');
        }
      }
      fight(s, a, p, events, t === 'fought' ? action : null);
    } else if (t === 'hold') {
      hold(s, a, events);
    } else {
      if (a.at !== home(s, 1)) return fail('Squad changes are available at home.');
      if (t === 'fill') {
        if (a.squads.length >= capacity(s, 1)) return fail('All squad spots are full.');
        while (a.squads.length < capacity(s, 1)) {
          a.squads.push(squad(T.initial[1][a.squads.length % T.initialSquads]));
        }
        emit(s, events, 'heal', `${a.name} welcomed a new squad.`, {
          o: 1, army: a.id, i: a.at
        });
      } else {
        const { n, kind } = action;
        if (!Number.isInteger(n) || !a.squads[n] || !T.kinds.includes(kind)) {
          return fail('Choose a squad and a kind.');
        }
        if (a.squads[n].kind === kind) return fail('That squad is already set.');
        a.squads[n].kind = kind;
        a.squads[n].rank = 0;
        emit(s, events, 'heal', `${a.name} switched squad ${n + 1} to ${kind}.`, {
          o: 1, army: a.id, i: a.at, n, kind
        });
      }
    }
  } else return fail('Choose an available order.');
  return why ? fail(why) : success();
}

function townAdvice(s, tip) {
  if (s.phase === 'won') return tip('You run Lloydminster.');
  if (s.phase === 'lost') {
    return tip(`${who(s.stats.winner)} held ${T.townWin} blocks for three checks.`);
  }
  if (s.phase === 'claim') {
    if (full(s, 1, s.claim.i)) return tip('Loot this block and upgrade your HQ.');
    if (landmark(s.claim.i)) return tip('Take this landmark for double pay.');
    const d = districtInfo(s, DISTRICT[s.claim.i]);
    const total = d.ids.filter(i => !safe(s, i)).length;
    if (d.counts[1] === total - 1) {
      return tip(`Take this block to finish ${d.name} and earn 50% more there.`);
    }
    return tip('Take the block for steady pay or loot it for cash now.');
  }
  if (s.rampage && specials(s, 1)[0].ready) {
    return tip('Use Rampage now to send that crew out again.',
      { t: 'rampage', army: s.rampage.army });
  }
  const space = room(s, 1);
  const upgrades = base(s, 1);
  const hq = upgrades.find(b => b.k === 'hq');
  const g = s.G[1];
  if (space.held >= space.max && space.nextAt && !g.built) {
    return tip(hq.can ? `Upgrade your HQ for room for ${space.nextMax} blocks.` :
      hq.why, { t: 'base' });
  }
  const crews = s.armies.filter(a => a.o === 1 && ready(a));
  const options = [];
  for (const a of crews) {
    for (const r of routes(s, a).attack) {
      options.push(forecast(s, a, r.i, r.path));
    }
  }
  const stop = options.filter(p => p.owner &&
    s.G[p.owner].hold >= T.hold - 1 && p.pct > 0)
    .sort((a, b) => b.pct - a.pct)[0];
  if (stop) {
    return tip(`Take ${NAME[stop.i]} to stop ${who(stop.owner)} winning.`,
      { t: 'look', i: stop.i });
  }
  if (s.offer) return tip(`${who(s.offer.from)} wants a truce.`);
  const b = upgrades.find(x => x.k === 'barracks');
  if (b.can && b.level < T.thirdCrew) {
    return tip('Upgrade the Barracks to strengthen your crews.', { t: 'base' });
  }
  const dangerNow = threats(s).find(x => s.own[x.i] === 1);
  if (dangerNow && crews.length && g.hold) {
    return tip(`${who(dangerNow.by)} is heading for ${NAME[dangerNow.i]}.`,
      { t: 'look', i: dangerNow.i });
  }
  const best = options.filter(p => p.pct >= 55).sort((a, b) =>
    b.pct + b.pay / 150 - a.pct - a.pay / 150)[0];
  if (best) {
    return tip(`${NAME[best.i]} looks good at ${best.pct}%.`,
      { t: 'look', i: best.i });
  }
  if (upgrades.some(x => x.can)) {
    return tip('There’s room for a base upgrade.', { t: 'base' });
  }
  if (crews.length) {
    return tip('Move towards the edge of your land or hold to heal.',
      { t: 'select', army: crews[0].id });
  }
  return tip('Your crews are ready for the next turn.', { t: 'end' });
}

export function advice(S) {
  const s = migrate(S);
  const tip = (text, action = null) => ({ text, do: action });
  if (s.phase === 'defend') {
    return tip(`Defend ${NAME[s.defend.i]} from ${who(s.defend.by)}.`);
  }
  if (town(s)) return townAdvice(s, tip);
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
  const barracks = base(s, 1).find(x => x.k === 'barracks');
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
  if (crews.length) return tip('Move closer to Downtown West or hold your ground.',
    { t: 'select', army: crews[0].id });
  return tip('Your crews are ready for the next turn.', { t: 'end' });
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
    test(Object.hasOwn(STYLE, s.style), 'Bad style.');
    test(['1,2', '1,2,3'].includes(s.gangs.join(',')), 'Bad gangs.');
    if (town(s)) {
      test(s.gangs.join(',') === '1,2,3', 'Missing town gang.');
      test(typeof s.stats.border === 'boolean', 'Bad border flag.');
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
        test(integer(g[k], 1, maxLevel(s, k)), `Bad ${k} for ${o}.`);
      }
      test(integer(g.hold, 0, T.hold), `Bad hold for ${o}.`);
      // A town streak records completed checks. Ownership may change mid-round.
      if (!town(s)) {
        test(!g.hold || s.own[MARK] === o, `Wrong landmark holder ${o}.`);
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
      test(integer(a.squads.length, T.initialSquads, capacity(s, a.o)), 'Bad squad count.');
      for (const q of a.squads) {
        test(T.kinds.includes(q.kind), 'Bad squad kind.');
        test(integer(q.hp, 0, T.maxHp), 'Bad squad health.');
        test(integer(q.rank, 0, T.maxRank) && (q.hp > 0 || !q.rank), 'Bad squad rank.');
      }
    }
    const pairs = new Set();
    for (const v of s.truce) {
      const key = [v.a, v.b].sort().join('/');
      test(s.gangs.includes(v.a) && validRival(s, v.a, v.b) &&
        integer(v.until, s.turn + 1) && !pairs.has(key), 'Bad truce.');
      pairs.add(key);
    }
    if (s.offer) {
      test(validRival(s, 1, s.offer.from) && s.offer.kind === 'truce' &&
        integer(s.offer.until, s.turn), 'Bad offer.');
    }
    for (const [i, v] of Object.entries(s.sab)) {
      test(validTile(Number(i)) && integer(v.until, 1), 'Bad sabotage timer.');
    }
    if (s.rampage) {
      const a = army(s, s.rampage.army);
      test(a && a.done && !schemer(s, a.o) && s.rampage.turn === s.turn &&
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
      test(r && integer(d.pct, 1, 100) &&
        forecast(s, a, d.i, r.path).pct === d.pct, 'Bad attack odds.');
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
      if (town(s)) test(count(s, o) >= T.townWin, 'Winner has too few blocks.');
      test(s.turn >= T.hold, 'Campaign ended too early.');
    }
  } catch (error) {
    errors.push(`Incomplete state: ${error.message}`);
  }
  return errors;
}
// turn.js
import { IDS, NB, NAME, SIZE, MARK, HOME, START, hops } from './corner.js';

export const TUNE = {
  version: 1,
  cash: 6000,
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
  shop: 1200,
  shopGrowth: 1.25,
  cost: { shop: 4000, barracks: 5500, guards: 4500 },
  costGrowth: 2.2,
  costRound: 100,
  levels: 5,
  needBlocks: [0, 0, 5, 7, 9],
  strength: [100, 130, 165, 205, 250],
  defence: [45, 62, 84, 112, 145],
  locals: { small: 49, medium: 58, large: 67 },
  distance: 7,
  landmarkGuard: 280,
  comebackBlocks: 3,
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
  fourthSquad: 4,
  initialSquads: 3,
  guardCount: 2,
  kinds: ['shields', 'bikers', 'shooters', 'bruisers'],
  initial: {
    1: ['shields', 'bikers', 'shooters'],
    2: ['bruisers', 'shields', 'bikers']
  },
  names: {
    1: ['Your crew', "Tess Boyko's crew"],
    2: ["Dozer's crew", "Moose Lavoie's crew"]
  },
  planFloor: 40,
  logLimit: 80,
  ai: {
    easy: {
      mil: 0.6, wait: 8, pay: 0.9, risk: 65, retreat: 47, noise: 32,
      mark: 40, pressure: 9, defence: 12, buildChance: 0.78,
      order: ['shop', 'guards', 'barracks', 'barracks', 'shop', 'guards']
    },
    normal: {
      mil: 0.72, wait: 7, pay: 1, risk: 58, retreat: 53, noise: 12,
      mark: 65, pressure: 20, defence: 25, buildChance: 1,
      order: ['barracks', 'shop', 'barracks', 'guards', 'barracks', 'shop']
    },
    hard: {
      mil: 1, wait: 5, pay: 1, risk: 44, retreat: 58, noise: 3,
      mark: 85, pressure: 32, defence: 40, buildChance: 1,
      order: ['barracks', 'barracks', 'guards', 'shop', 'barracks', 'guards']
    }
  }
};

const T = TUNE;
const SIDES = [1, 2];
const KEYS = ['shop', 'barracks', 'guards'];
const LABEL = { shop: 'Shop', barracks: 'Barracks', guards: 'Guards' };
const other = o => 3 - o;
const who = o => o === 1 ? 'You' : 'Dozer';
const money = x => '$' + String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const army = (s, id) => s.armies.find(a => a.id === id);
const count = (s, o) => IDS.reduce((n, i) => n + (s.own[i] === o), 0);
// Downtown West never uses up a spot, so a full side can still go for the win.
const held = (s, o) => count(s, o) - (s.own[MARK] === o ? 1 : 0);
const full = (s, o, i) => i !== MARK && held(s, o) >= T.maxBlocks;
const room = (s, o) => ({ have: held(s, o), max: T.maxBlocks });
const rate = i => T.pay[SIZE[i]] * (i === MARK ? T.landmarkPay : 1);
const capacity = (s, o) =>
  T.initialSquads + (s.G[o].barracks >= T.fourthSquad ? 1 : 0);
const hp = a => a.squads.reduce((n, q) => n + q.hp, 0) / a.squads.length;
const live = a =>
  !a.out && !a.resting && a.squads.some(q => q.hp > 0);
const ready = a => live(a) && !a.done;
const squad = kind => ({ kind, hp: T.maxHp, rank: 0 });
const decimal = n => Math.round(n * 10) / 10;
const validTile = i => Number.isInteger(i) && IDS.includes(i);

function hash(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

function random(s) {
  s.rng = (s.rng + 0x9e3779b9) >>> 0;
  return hash(s.rng) / 4294967296;
}

function guards(s, i) {
  const x = hash(s.seed ^ Math.imul(i, 0x9e3779b1));
  return Array.from({ length: T.guardCount }, (_, n) =>
    T.kinds[hash(x + n) % T.kinds.length]);
}

function clone(s) {
  return {
    ...s,
    G: { 1: { ...s.G[1] }, 2: { ...s.G[2] } },
    own: { ...s.own },
    armies: s.armies.map(a => ({
      ...a, squads: a.squads.map(q => ({ ...q }))
    })),
    claim: s.claim && { ...s.claim },
    defend: s.defend ? {
      ...s.defend,
      path: s.defend.path.slice(),
      remaining: s.defend.remaining.slice(),
      plan: s.defend.plan && { ...s.defend.plan }
    } : null,
    plan: s.plan && { ...s.plan },
    looted: Object.fromEntries(
      Object.entries(s.looted).map(([i, v]) => [i, { ...v }])
    ),
    log: s.log.slice(),
    stats: { ...s.stats }
  };
}

function emit(s, events, t, text, data = {}) {
  const e = { t, ...data, text };
  events.push(e);
  s.log.push({ turn: s.turn, text, i: data.i ?? null });
  if (s.log.length > T.logLimit) s.log.shift();
  return e;
}

function makeArmy(o, n) {
  return {
    id: o + n * 2,
    o, name: T.names[o][n],
    at: HOME[o],
    squads: T.initial[o].map(squad),
    done: false, held: false, out: 0, resting: false
  };
}

export function newGame({ seed = 1, level = 'normal', free = false } = {}) {
  seed = Number(seed) >>> 0;
  if (!Object.hasOwn(T.ai, level)) level = 'normal';
  const group = () => ({
    cash: T.cash, shop: 1, barracks: 1, guards: 1, built: false, hold: 0
  });
  const s = {
    v: T.version, seed, rng: hash(seed), turn: 1, level, free: !!free,
    phase: 'you',
    G: { 1: group(), 2: group() },
    own: Object.fromEntries(IDS.map(i => [i, 0])),
    armies: [makeArmy(1, 0), makeArmy(2, 0)],
    claim: null, defend: null, looted: {}, plan: null, log: [],
    stats: {
      fights: 0, wins: 0, losses: 0, takes: 0, loots: 0,
      changes: 0, completed: 0, endless: false, winner: 0
    }
  };
  for (const o of SIDES) for (const i of START[o]) s.own[i] = o;
  const events = [];
  pay(s, 1, events);
  announce(s, events);
  return s;
}

export function income(s, o) {
  const factor = o === 2 ? T.ai[s.level].pay : 1;
  let blocks = 0;
  for (const i of IDS) {
    if (s.own[i] === o && !(s.looted[i]?.noPay > s.turn)) {
      blocks += rate(i);
    }
  }
  blocks = Math.round(blocks * factor);
  const shop = Math.round(T.shop * T.shopGrowth ** (s.G[o].shop - 1) * factor);
  return { total: blocks + shop, blocks, shop };
}

function pay(s, o, events) {
  const amount = income(s, o).total;
  s.G[o].cash += amount;
  emit(s, events, 'pay', `${who(o)} got ${money(amount)}.`, { o, amount });
}

function effect(k, level, factor) {
  if (k === 'shop') {
    return `${money(Math.round(T.shop * T.shopGrowth ** (level - 1) * factor))} a turn`;
  }
  if (k === 'guards') return `${T.defence[level - 1]} guard strength`;
  const crews = level >= T.secondCrew ? 2 : 1;
  const slots = T.initialSquads + (level >= T.fourthSquad ? 1 : 0);
  return `${T.strength[level - 1]} strength, ${crews} ${crews === 1 ? 'crew' : 'crews'}, ${slots} squads each`;
}

export function base(s, o) {
  const g = s.G[o];
  const factor = o === 2 ? T.ai[s.level].pay : 1;
  return KEYS.map(k => {
    const level = g[k];
    const max = T.levels;
    const need = T.needBlocks[level] || 0; // blocks you must hold for the next level
    const cost = level === max || s.free ? 0 :
      Math.round(T.cost[k] * T.costGrowth ** (level - 1) / T.costRound) * T.costRound;
    const why = level === max ? 'Fully upgraded.' :
      s.phase !== 'you' ? 'Finish this turn first.' :
      g.built ? 'One upgrade each turn.' :
      count(s, o) < need ? `Hold ${need} blocks first. You have ${count(s, o)}.` :
      g.cash < cost ? `Save ${money(cost - g.cash)} more.` : '';
    return {
      k, name: LABEL[k], level, max,
      now: effect(k, level, factor),
      next: level < max ? effect(k, level + 1, factor) : null,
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
  if (k === 'barracks' && g[k] === T.secondCrew) {
    const a = makeArmy(o, 1);
    s.armies.push(a);
    text += ` ${a.name} arrived at home.`;
  }
  if (k === 'barracks' && g[k] === T.fourthSquad) {
    text += ' Each crew has room for one more squad.';
  }
  emit(s, events, 'build', text, { o, k, level: g[k], cost: b.cost });
  return '';
}

function occupied(s, a, i) {
  return i !== HOME[a.o] &&
    s.armies.some(b => b !== a && b.o === a.o && b.at === i);
}

function canTarget(s, o, i, turn = s.turn) {
  return s.own[i] !== o && i !== HOME[1] && i !== HOME[2] &&
    (i !== MARK || o === 1 || s.own[MARK] === 1 || turn >= T.ai[s.level].wait) &&
    !(o === 2 && turn <= T.peace && s.own[i] === 1) &&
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

export function moves(s, armyId) {
  return s.phase === 'you' ? routes(s, army(s, armyId)) :
    { move: [], attack: [] };
}

function raw(s, a) {
  const value = a.squads.reduce((sum, q) =>
    sum + q.hp / T.maxHp * (1 + q.rank * T.rank), 0);
  return T.strength[s.G[a.o].barracks - 1] * (a.o === 2 ? T.ai[s.level].mil : 1) * value / T.initialSquads;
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

export function foeSquads(s, armyId, i) {
  const a = army(s, armyId);
  if (!a || !validTile(i)) return [];
  const owner = s.own[i];
  const rank = i === MARK ? 2 : owner ? s.G[owner].guards - 1 : 0;
  const h = defender(s, owner, i);
  const list = guards(s, i).map(kind => ({
    kind, hp: T.maxHp, rank, from: 'guard'
  }));
  if (h) {
    for (const q of h.squads) {
      if (q.hp > 0) list.push({ ...q, from: 'crew' });
    }
  }
  return list;
}

export function defenders(s) {
  if (s.phase !== 'defend' || !s.defend) return [];
  const { i } = s.defend;
  const rank = s.G[1].guards - 1;
  const list = guards(s, i).map(kind => ({
    kind, hp: T.maxHp, rank, from: 'guard'
  }));
  const h = defender(s, 1, i);
  if (h) {
    for (const q of h.squads) {
      if (q.hp > 0) list.push({ ...q, from: 'crew', army: h.id });
    }
  }
  return list;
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
  const guard = owner ? T.defence[s.G[owner].guards - 1] :
    i === MARK ? T.landmarkGuard :
    T.locals[SIZE[i]] + T.distance * Math.max(0, hops(HOME[o], i) - 1);
  const bonus = owner && count(s, owner) <= T.comebackBlocks ?
    guard * (T.comeback - 1) : 0;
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
    def: [{ t: owner ? 'Guards' : 'Locals', v: decimal(guard) }]
  };
  if (bonus) parts.def.push({ t: 'Last few blocks', v: decimal(bonus) });
  if (h) parts.def.push({ t: h.name, v: decimal(help) });
  if (bias) {
    parts.atk.push({ t: 'Squad match', v: decimal(atk - strength) });
    parts.def.push({ t: 'Squad match', v: decimal(def - guard - bonus - help) });
  }
  const wear = damageFor(a, opposing, pct, true);
  return {
    ok: true, why: '', i, path, owner, pct,
    sure: pct === 0 || pct === 100,
    atk: decimal(atk), def: decimal(def), parts,
    guards: g, helper: h?.id ?? null, match,
    matchText: match === 'good' ? 'Your squads have an edge.' :
      match === 'bad' ? 'Their squads have an edge.' : 'The squads are evenly matched.',
    pay: rate(i),
    loot: s.looted[i]?.until > s.turn ? 0 : rate(i) * T.lootTurns,
    room: room(s, o), wear
  };
}

function unavailable(s, a, i) {
  if (!a) return 'Choose a crew.';
  if (s.phase !== 'you') return 'Finish the current choice first.';
  if (a.out || a.resting) return `${a.name} is resting at home.`;
  if (a.done) return 'This crew has finished for the turn.';
  if (!live(a)) return 'This crew needs to heal.';
  if (!validTile(i)) return 'Choose a block on the map.';
  if (i === HOME[1] || i === HOME[2]) return 'Home blocks are safe.';
  if (s.own[i] === a.o) return 'This block already belongs to this crew’s side.';
  if (a.o === 2 && s.turn <= T.peace && s.own[i] === 1) {
    return 'Dozer is giving you a head start.';
  }
  if (full(s, a.o, i) && s.looted[i]?.until > s.turn) {
    return 'There’s no room to take this block and it needs time to recover.';
  }
  return 'This block is out of reach.';
}

export function preview(s, armyId, i) {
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
    room: room(s, a?.o ?? 1), wear: []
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
  a.at = HOME[a.o];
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
  const roll = fought ? null : Math.floor(random(s) * 100);
  const won = fought ? fought.win : roll < p.pct;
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
      won, roll, helper: p.helper, before,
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
  if (how === 'take') {
    if (full(s, o, i)) return 'Your blocks are full. Loot this one instead.';
    if (old) {
      emit(s, events, 'lost', `${who(old)} lost ${NAME[i]}.`, { o: old, i });
      for (const b of s.armies) {
        if (b.o === old && b.at === i && !b.resting) sendHome(s, b, events);
      }
    }
    s.own[i] = o;
    a.at = i;
    if (i === MARK) {
      if (old && old !== o) s.stats.changes++;
      for (const side of SIDES) s.G[side].hold = 0;
    }
    s.stats.takes++;
    emit(s, events, 'take', `${who(o)} took ${NAME[i]}.`, {
      o, army: id, i, from, previous: old
    });
  } else if (how === 'loot') {
    if (s.looted[i]?.until > s.turn) return 'This block needs time to recover.';
    const amount = rate(i) * T.lootTurns;
    s.G[o].cash += amount;
    a.at = from;
    // The owner's next two paydays are skipped.
    const first = s.turn + (o === 1 && old === 2 ? 0 : 1);
    s.looted[i] = {
      until: s.turn + T.cooldown,
      noPay: first + T.noPay
    };
    s.stats.loots++;
    emit(s, events, 'loot',
      `${who(o)} got ${money(amount)} from ${NAME[i]} and pulled back.`,
      { o, army: id, i, from, amount });
  } else return 'Choose Take or Loot.';
  s.claim = null;
  s.phase = 'you';
  return '';
}

function march(s, a, r, events, reason = '') {
  a.at = r.i;
  a.done = true;
  a.held = false;
  emit(s, events, 'march',
    reason || `${a.name} moved to ${NAME[r.i]}.`,
    { o: a.o, army: a.id, i: r.i, path: r.path });
}

function hold(s, a, events, reason = '') {
  a.done = true;
  a.held = true;
  emit(s, events, 'hold',
    reason || `${a.name} held ${NAME[a.at]}.`,
    { o: a.o, army: a.id, i: a.at });
}

function begin(s, o, events) {
  s.G[o].built = false;
  for (const a of s.armies) {
    if (a.o !== o) continue;
    const before = a.squads.map(q => q.hp);
    const amount = a.at === HOME[o] ? T.homeHeal : T.heal;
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

function nextDozer(s) {
  const future = clone(s);
  // A plan made during the human turn refers to this round's Dozer turn.
  begin(future, 2, []);
  return future;
}

function danger(s, i) {
  return s.armies.filter(a => a.o === 1 && live(a) && hops(a.at, i) <= 1).length;
}

function aiScore(s, a, p) {
  const cfg = T.ai[s.level];
  const i = p.i;
  const distance = hops(i, MARK);
  let score = p.pct - Math.max(0, cfg.risk - p.pct) * 2;
  score += rate(i) / 180;
  score += (3 - distance) * 8;
  if (i === MARK) score += cfg.mark + s.G[1].hold * 28;
  if (p.owner === 1) {
    score += cfg.pressure;
    if (!p.helper) score += 12;
    if (hops(i, MARK) === 1 && s.own[MARK] === 2) score += cfg.defence;
  }
  if (s.turn >= 3 && distance === 1 && s.own[MARK] !== 2) score += 20;
  if (a.at === MARK && danger(s, MARK) && distance > 1) score -= cfg.defence * 2;
  if (hp(a) < cfg.retreat) score -= 35;
  if (!p.pct) return -10000;
  const noise = hash(s.seed ^ Math.imul(s.turn, 7919) ^ (a.id * 101 + i));
  return score + cfg.noise * (noise / 4294967296 - 0.5);
}

function candidates(s, a) {
  return routes(s, a).attack.map(r => {
    const p = forecast(s, a, r.i, r.path);
    return { p, score: aiScore(s, a, p) };
  }).sort((x, y) => y.score - x.score || x.p.i - y.p.i);
}

function announce(s, events) {
  s.plan = null;
  if (s.phase !== 'you') return;
  const f = nextDozer(s);
  const cfg = T.ai[s.level];
const urgent = !f.stats.endless &&
  f.own[MARK] === 1 &&
  f.G[1].hold >= T.hold - 1;

let best = null;

if (urgent) {
  for (const a of f.armies) {
    if (a.o !== 2 || !ready(a)) continue;
    const r = routes(f, a).attack.find(x => x.i === MARK);
    if (!r) continue;
    const p = forecast(f, a, MARK, r.path);
    if (p.pct > 0 && (!best || p.pct > best.p.pct)) {
      best = { army: a.id, p, score: Infinity };
    }
  }
}

for (const a of f.armies) {
    if (a.o !== 2 || !ready(a)) continue;
    if (hp(a) < cfg.retreat && a.at !== HOME[2]) continue;
    if (a.at === MARK && danger(f, MARK) &&
        f.armies.some(b => b.o === 2 && b !== a && ready(b))) continue;
    for (const c of candidates(f, a)) {
      if (c.p.pct < T.planFloor) continue;
      if (!best || c.score > best.score) best = { ...c, army: a.id };
    }
  }
  if (best) {
    s.plan = { army: best.army, i: best.p.i };
    emit(s, events, 'plan', `Dozer has his eye on ${NAME[best.p.i]}.`, {
      o: 2, army: best.army, i: best.p.i, path: best.p.path, pct: best.p.pct
    });
  }
}

export function threat(s) {
  if (!s.plan || s.phase !== 'you') return null;

  const f = nextDozer(s);
  aiBuild(f, []);

  const a = army(f, s.plan.army);
  if (!a || !ready(a)) return null;

  refit(f, a, s.plan.i);

  const r = routes(f, a).attack.find(x => x.i === s.plan.i);
  if (!r) return null;

  const p = forecast(f, a, r.i, r.path);
  const mustStopWin = !f.stats.endless &&
    r.i === MARK &&
    f.own[MARK] === 1 &&
    f.G[1].hold >= T.hold - 1;

  if (p.pct < T.planFloor && !(mustStopWin && p.pct > 0)) {
    return null;
  }

  return { armyId: a.id, i: r.i, path: r.path, pct: p.pct };
}

function aiBuild(s, events) {
  const cfg = T.ai[s.level];
  if (cfg.buildChance < 1 && random(s) >= cfg.buildChance) return;
  const choices = base(s, 2);
  const g = s.G[2];
  const desired = { shop: 1, barracks: 1, guards: 1 };
  let target = null;
  for (const k of cfg.order) {
    desired[k]++;
    if (g[k] < desired[k]) {
      target = k;
      break;
    }
  }
  if (s.own[MARK] === 2 && danger(s, MARK) && g.guards < 3) {
    target = 'guards';
  }
  const preferred = choices.find(b => b.k === target && b.can);
  if (preferred) {
    build(s, 2, preferred.k, events);
    return;
  }
  const wanted = choices.find(b => b.k === target);
  if (wanted && wanted.level < wanted.max &&
      wanted.cost <= g.cash + income(s, 2).total) return;
  const possible = choices.filter(b => b.can).sort((a, b) => {
    const value = x => (x.k === 'barracks' ? 1.6 :
      x.k === 'guards' && s.own[MARK] === 2 ? 1.5 : 1) / x.cost;
    return value(b) - value(a);
  });
  if (possible.length) build(s, 2, possible[0].k, events);
}

function refit(s, a, target) {
  if (a.at !== HOME[a.o] || a.out) return;
  const enemies = target ? guards(s, target) : [];
  const picks = T.kinds.slice().sort((x, y) =>
    matchup([y], enemies) - matchup([x], enemies));
  while (a.squads.length < capacity(s, a.o)) {
    a.squads.push(squad(picks[0]));
  }
  if (s.level === 'easy' || !target) return;
  for (let n = 0; n < a.squads.length; n++) {
    const q = a.squads[n];
    if (q.rank > 1 || matchup([q.kind], enemies) >= 0) continue;
    q.kind = picks[0];
    q.rank = 0;
    if (s.level === 'normal') break;
  }
}

function aiAttack(s, a, p, events, fought = null) {
  const packed = full(s, 2, p.i);
  const exposed = danger(s, p.i) > 0 && hp(a) < 65 && p.i !== MARK;
  if (!fight(s, a, p, events, fought)) return;
  const loot = packed || (p.loot && exposed && p.owner !== 2);
  const why = claim(s, loot ? 'loot' : 'take', events);
  if (why) throw new Error(why);
}

function aiOrder(s, a, events, plan) {
  const cfg = T.ai[s.level];
  const r = routes(s, a);
  if (plan && plan.army === a.id) {
    const promised = r.attack.find(x => x.i === plan.i);
    if (promised) {
      const p = forecast(s, a, promised.i, promised.path);
      const mustStopWin = !s.stats.endless &&
  promised.i === MARK &&
  s.own[MARK] === 1 &&
  s.G[1].hold >= T.hold - 1;

if (p.pct >= T.planFloor || (mustStopWin && p.pct > 0)) {
        return p;
      }
    }
  }
  const home = r.move.find(x => x.i === HOME[2]);
  const urgent = s.own[MARK] === 1 && s.G[1].hold >= T.hold - 1;
  if (hp(a) < cfg.retreat && !urgent && a.at !== MARK) {
    if (home) {
      march(s, a, home, events, 'Dozer pulled back to heal.');
      return;
    }
    if (a.at === HOME[2]) {
      hold(s, a, events, `${a.name} stayed home to heal.`);
      return;
    }
  }
  const options = candidates(s, a);
  const mark = options.find(x => x.p.i === MARK);
  if (mark && mark.p.pct > 0 &&
      (urgent || mark.p.pct >= cfg.risk - 10)) {
    return mark.p;
  }
  if (s.own[MARK] === 2 && danger(s, MARK)) {
    const reinforce = r.move.find(x => x.i === MARK);
    const covered = s.armies.some(b =>
      b !== a && b.o === 2 && live(b) && hops(b.at, MARK) <= 1);
    if (reinforce && !covered) {
      march(s, a, reinforce, events, 'Dozer moved in to guard Downtown West.');
      return;
    }
    if (hops(a.at, MARK) <= 1 && !covered) {
      const nearby = options.find(x =>
        hops(x.p.i, MARK) <= 1 && x.p.pct >= cfg.risk);
      if (nearby) return nearby.p;
      hold(s, a, events, 'Dozer stayed close to guard Downtown West.');
      return;
    }
  }
  const pick = options.find(x => x.p.pct >= cfg.risk);
  if (pick) {
    return pick.p;
  }
  const position = r.move.slice().sort((x, y) =>
    hops(x.i, MARK) - hops(y.i, MARK) ||
    danger(s, y.i) - danger(s, x.i))[0];
  if (position && hops(position.i, MARK) < hops(a.at, MARK)) {
    march(s, a, position, events,
      `Dozer moved to ${NAME[position.i]} to get closer to Downtown West.`);
    return;
  }
  const fallback = options.find(x => x.p.pct >= T.planFloor);
  if (fallback && hp(a) >= cfg.retreat) {
    return fallback.p;
  }
  if (home && hp(a) < 75) {
    march(s, a, home, events, 'Dozer pulled back to heal.');
    return;
  }
  hold(s, a, events, `${a.name} stayed to guard ${NAME[a.at]}.`);
}

function dozer(s, events, liveDefence) {
  const plan = s.plan;
  s.plan = null;
  begin(s, 2, events);
  aiBuild(s, events);
  const crews = s.armies.filter(a => a.o === 2 && ready(a));
  crews.sort((a, b) => Number(b.id === plan?.army) - Number(a.id === plan?.army));
  continueDozer(s, events, liveDefence, plan, crews.map(a => a.id));
}

function continueDozer(s, events, liveDefence, plan, crews) {
  for (let n = 0; n < crews.length; n++) {
    const a = army(s, crews[n]);
    if (!ready(a)) continue;
    refit(s, a, a.id === plan?.army ? plan.i : MARK);
    const p = aiOrder(s, a, events, plan);
    if (!p) continue;

    if (liveDefence && p.owner === 1) {
      s.phase = 'defend';
      s.defend = {
        army: a.id, i: p.i, from: p.path[p.path.length - 2],
        pct: p.pct, path: p.path.slice(),
        plan, remaining: crews.slice(n + 1)
      };
      return;
    }
    aiAttack(s, a, p, events);
  }
  finish(s, events);
}

function resolveDefence(s, action, events) {
  const d = s.defend;
  const a = army(s, d.army);
  const p = forecast(s, a, d.i, d.path);
  let fought = null;

  if (action.t === 'defended') {
    const list = defenders(s);
    const valid = (values, length) =>
      Array.isArray(values) && values.length === length &&
      Array.from(values).every(Number.isFinite);
    if (typeof action.win !== 'boolean' ||
        !valid(action.hp, a.squads.length) ||
        !valid(action.foeHp, list.length)) {
      return 'That battle could not be counted.';
    }

    // Only the helper's live squads went into the battle.
    const h = p.helper === null ? null : army(s, p.helper);
    const survivors = action.foeHp.filter((v, n) => list[n].from === 'crew');
    let n = 0;
    const foeHp = h ? h.squads.map(q => q.hp > 0 ? survivors[n++] : 0) : [];
    fought = { win: !action.win, hp: action.hp, foeHp };
  }

  s.defend = null;
  s.phase = 'you';
  aiAttack(s, a, p, events, fought);
  continueDozer(s, events, true, d.plan, d.remaining);
  return '';
}

function finish(s, events) {
  s.stats.completed++;
  if (!s.stats.endless) {
    for (const o of SIDES) {
      const g = s.G[o];
      g.hold = s.own[MARK] === o ? g.hold + 1 : 0;
      if (g.hold) {
        emit(s, events, 'hold',
          `${who(o)} held Downtown West for ${g.hold} of ${T.hold} turns.`,
          { o, i: MARK, hold: g.hold });
      }
      if (g.hold >= T.hold) {
        s.phase = o === 1 ? 'won' : 'lost';
        s.stats.winner = o;
        s.plan = null;
        emit(s, events, o === 1 ? 'win' : 'lose',
          o === 1 ? 'You run downtown Lloydminster.' :
            'Dozer runs downtown Lloydminster.', { o, i: MARK });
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
  emit(s, events, 'turn', `Turn ${s.turn} has started.`, { o: 1, turn: s.turn });
  begin(s, 1, events);
  announce(s, events);
}

export function act(S, action) {
  const fail = why => ({ S, ok: false, why, events: [] });
  if (!action || typeof action !== 'object') return fail('Choose an order.');
  const t = action.t;
  if (S.phase === 'won' || S.phase === 'lost') {
    if (t !== 'keepPlaying') return fail('The campaign is over.');
    const s = clone(S);
    const events = [];
    s.stats.endless = true;
    s.G[1].hold = s.G[2].hold = 0;
    nextTurn(s, events);
    return { S: s, ok: true, events };
  }
  const defending = t === 'defended' || t === 'roll';
  if (S.phase === 'defend' && !defending) return fail('Defend your block first.');
  if (S.phase !== 'defend' && defending) return fail('There’s no attack to defend.');
  if (S.phase === 'claim' && t !== 'claim') return fail('Choose Take or Loot first.');
  if (S.phase !== 'claim' && t === 'claim') return fail('There’s no block to claim.');
  const s = clone(S);
  const events = [];
  if (defending) {
    const why = resolveDefence(s, action, events);
    if (why) return fail(why);
  } else if (t === 'claim') {
    const why = claim(s, action.how, events);
    if (why) return fail(why);
  } else if (t === 'end') {
    for (const a of s.armies) {
      if (a.o === 1 && ready(a)) hold(s, a, events);
    }
    dozer(s, events, action.live === true);
  } else if (t === 'build') {
    const why = build(s, 1, action.k, events);
    if (why) return fail(why);
  } else if (['move', 'attack', 'fought', 'hold', 'squad', 'fill'].includes(t)) {
    const a = army(s, action.army);
    if (!a || a.o !== 1) return fail('Choose one of your crews.');
    if (a.out || a.done || !live(a)) return fail(unavailable(s, a, action.i));
    if (t === 'move') {
      const r = routes(s, a).move.find(x => x.i === action.i);
      if (!r) return fail('Choose a free block within three links on your land.');
      march(s, a, r, events);
    } else if (t === 'attack' || t === 'fought') {
      const p = preview(s, a.id, action.i);
      if (!p.ok) return fail(p.why);
      if (t === 'fought') {
        const h = p.helper === null ? null : army(s, p.helper);
        const valid = (values, length) =>
          Array.isArray(values) && values.length === length &&
          Array.from(values).every(Number.isFinite);
        if (typeof action.win !== 'boolean' ||
            !valid(action.hp, a.squads.length) ||
            !valid(action.foeHp, h ? h.squads.length : 0)) {
          return fail('That battle could not be counted.');
        }
      }
      fight(s, a, p, events, t === 'fought' ? action : null);
    } else if (t === 'hold') {
      hold(s, a, events);
    } else {
      if (a.at !== HOME[1]) return fail('Squad changes are available at home.');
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
  return { S: s, ok: true, events };
}

export function advice(s) {
  const tip = (text, action = null) => ({ text, do: action });
  if (s.phase === 'defend') return tip(`Defend ${NAME[s.defend.i]}.`);
  if (s.phase === 'won') return tip('Downtown West is yours.');
  if (s.phase === 'lost') return tip('Dozer held Downtown West for three turns.');
  if (s.phase === 'claim') {
    if (full(s, 1, s.claim.i)) return tip('Loot this block while your land is full.');
    if (s.claim.i === MARK) return tip('Take Downtown West to start the count.');
    return tip('Take the block for steady pay or loot it for cash now.');
  }
  const crews = s.armies.filter(a => a.o === 1 && ready(a));
  const dangerNow = threat(s);
  const options = [];
  for (const a of crews) {
    for (const r of routes(s, a).attack) {
      options.push({ a, p: forecast(s, a, r.i, r.path) });
    }
  }
  const mark = options.filter(x => x.p.i === MARK)
    .sort((a, b) => b.p.pct - a.p.pct)[0];
  if (mark && mark.p.pct && (s.G[2].hold || mark.p.pct >= 55)) {
    return tip(`Downtown West is within reach at ${mark.p.pct}%.`, { t: 'look', i: MARK });
  }
  if (dangerNow && s.own[dangerNow.i] === 1 && crews.length) {
    return tip(`Dozer is heading for ${NAME[dangerNow.i]}.`,
      { t: 'look', i: dangerNow.i });
  }
  const barracks = base(s, 1).find(x => x.k === 'barracks');
  if (barracks.can && barracks.level < T.secondCrew) {
    return tip('Upgrade the Barracks to strengthen your crews.', { t: 'base' });
  }
  const hurt = crews.find(a => hp(a) < 50 && a.at !== HOME[1]);
  if (hurt) return tip(`${hurt.name} can heal faster at home.`, { t: 'select', army: hurt.id });
  if (s.own[MARK] === 1 && crews.some(a => hops(a.at, MARK) <= 1)) {
    return tip('Keep a crew near Downtown West to guard it.', { t: 'look', i: MARK });
  }
  const best = options.sort((a, b) =>
    b.p.pct - a.p.pct || hops(a.p.i, MARK) - hops(b.p.i, MARK))[0];
  if (best && best.p.pct >= 55) {
    return tip(`${NAME[best.p.i]} looks good at ${best.p.pct}%.`,
      { t: 'look', i: best.p.i });
  }
  if (base(s, 1).some(b => b.can)) return tip('There’s room for a base upgrade.', { t: 'base' });
  if (crews.length) return tip('Move closer to Downtown West or hold your ground.',
    { t: 'select', army: crews[0].id });
  return tip('Your crews are ready for the next turn.', { t: 'end' });
}

export function check(s) {
  const errors = [];
  const test = (ok, text) => { if (!ok) errors.push(text); };
  const integer = (x, min, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(x) && x >= min && x <= max;
  if (!s || typeof s !== 'object') return ['Missing state.'];
  try {
    test(s.v === T.version, 'Wrong state version.');
    test(integer(s.seed, 0, 0xffffffff) && integer(s.rng, 0, 0xffffffff), 'Bad seed.');
    test(integer(s.turn, 1), 'Bad turn.');
    test(Object.hasOwn(T.ai, s.level), 'Bad level.');
    test(typeof s.free === 'boolean', 'Bad free setting.');
    test(['you', 'claim', 'defend', 'won', 'lost'].includes(s.phase), 'Bad phase.');
    test(Object.keys(s.own).length === IDS.length, 'Wrong block count.');
    for (const i of IDS) test([0, 1, 2].includes(s.own[i]), `Bad owner at ${i}.`);
    const ids = new Set();
    const places = new Set();
    for (const o of SIDES) {
      const g = s.G[o];
      test(o === 1 ? SIDES.includes(s.own[HOME[o]]) : s.own[HOME[o]] === o,
        `Bad home owner for ${o}.`);
      test(held(s, o) <= T.maxBlocks, `Too many blocks for ${o}.`);
      test(integer(g.cash, 0), `Bad cash for ${o}.`);
      test(typeof g.built === 'boolean', `Bad upgrade flag for ${o}.`);
      for (const k of KEYS) test(integer(g[k], 1, T.levels), `Bad ${k} for ${o}.`);
      test(integer(g.hold, 0, T.hold), `Bad hold for ${o}.`);
      test(!g.hold || s.own[MARK] === o, `Wrong landmark holder ${o}.`);
      test(s.armies.filter(a => a.o === o).length ===
        (g.barracks >= T.secondCrew ? 2 : 1), `Wrong crew count for ${o}.`);
    }
    for (const a of s.armies) {
      test(SIDES.includes(a.o), 'Bad crew owner.');
      test(!ids.has(a.id) && [a.o, a.o + 2].includes(a.id), 'Bad crew number.');
      ids.add(a.id);
      // Your home remains the place your crews return to if Dozer takes it.
      test(validTile(a.at) && (s.own[a.at] === a.o ||
        (a.o === 1 && a.at === HOME[1])), `Crew ${a.id} is off its land.`);
      const place = `${a.o}/${a.at}`;
      test(a.at === HOME[a.o] || !places.has(place), `Crews overlap at ${a.at}.`);
      places.add(place);
      test(integer(a.out, 0, T.out), `Bad rest for ${a.id}.`);
      test(!a.out || (a.done && a.at === HOME[a.o]), `Resting crew ${a.id} moved.`);
      test(typeof a.done === 'boolean' && typeof a.held === 'boolean', 'Bad order flags.');
      test(!a.held || a.done, `Bad hold for crew ${a.id}.`);
      test(integer(a.squads.length, T.initialSquads, capacity(s, a.o)), 'Bad squad count.');
      for (const q of a.squads) {
        test(T.kinds.includes(q.kind), 'Bad squad kind.');
        test(integer(q.hp, 0, T.maxHp), 'Bad squad health.');
        test(integer(q.rank, 0, T.maxRank) && (q.hp > 0 || !q.rank), 'Bad squad rank.');
      }
    }
    test((s.phase === 'defend') === (s.defend != null),
      'Defence and phase disagree.');
    if (s.phase === 'defend') {
      const d = s.defend;
      const a = army(s, d.army);
      test(!s.plan && a?.o === 2 && ready(a), 'Bad attacking crew.');
      test(validTile(d.i) && s.own[d.i] === 1, 'Bad defence target.');
      const r = routes(s, a).attack.find(x => x.i === d.i);
      test(r && Array.isArray(d.path) && d.path.length === r.path.length &&
        r.path.every((i, n) => d.path[n] === i) &&
        d.from === r.path[r.path.length - 2], 'Bad attack path.');
      test(r && integer(d.pct, 1, 100) &&
        forecast(s, a, d.i, r.path).pct === d.pct, 'Bad attack odds.');
      test(d.plan === null || (army(s, d.plan.army)?.o === 2 &&
        validTile(d.plan.i)), 'Bad saved Dozer plan.');
      const left = s.armies.filter(b =>
        b.o === 2 && b.id !== d.army && ready(b));
      left.sort((x, y) =>
        Number(y.id === d.plan?.army) - Number(x.id === d.plan?.army));
      test(Array.isArray(d.remaining) && d.remaining.length === left.length &&
        left.every((b, n) => d.remaining[n] === b.id), 'Bad remaining crews.');
    }
    test((s.phase === 'claim') === !!s.claim, 'Claim and phase disagree.');
    if (s.claim) {
      const a = army(s, s.claim.army);
      test(a?.o === 1 && a.done && a.at === s.claim.from, 'Bad claiming crew.');
      test(validTile(s.claim.i) && s.own[s.claim.i] !== 1, 'Bad claim target.');
      test(!full(s, 1, s.claim.i) || !(s.looted[s.claim.i]?.until > s.turn),
        'No legal claim.');
    }
    if (s.plan) {
      test(army(s, s.plan.army)?.o === 2 && validTile(s.plan.i), 'Bad Dozer plan.');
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
      const o = s.phase === 'won' ? 1 : 2;
      test(s.G[o].hold === T.hold && s.stats.winner === o, 'Bad winner.');
      test(s.turn >= T.hold, 'Campaign ended too early.');
    }
  } catch (error) {
    errors.push(`Incomplete state: ${error.message}`);
  }
  return errors;
}

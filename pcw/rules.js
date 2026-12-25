// Postal Code Wars rules engine. No screen, no 3D: the game, the simulator and later the server all run this same file.
// Eight crew kinds, counter wheels, waves, automatic defence and a safe home.

// ================= every number in the game =================
export const SET = {
  place: { floor: .35, half: .5, radar: .05, radarMax: .5, trapMax: [1, 2, 2, 3, 3, 4, 5, 6, 7, 8], perZone: 2, trapBack: 3600, trapBackTest: 20, trapCut: .1, trapGood: .16, trapCutMax: .3 },
  tech: { each: .04, cost: [1400, 160], grow: 2.1, time: [0, 20, 120, 600, 1800, 5400, 14400, 28800, 57600, 115200, 172800] },
  start: { cash: 4000, mat: 600, energy: 200, food: 300 },
  time: [0, 5, 20, 120, 900, 3600, 14400, 36000, 86400, 172800, 259200], // seconds to reach each level
  growCost: 2.45, growMake: 1.62, builders: [2, 2, 2, 3, 3, 3, 4, 4, 4, 5], holdHours: 8,
  fight: { force: 0.5, plan: 0.35, luck: 0.15, counter: 0.5, winLoss: 0.14, loseLoss: 0.42 },
  combat: {
    units: {
      enf: { name: 'Bruisers', beds: 1, w: 1, cost: [90, 14, 0], secs: 4, oil: 3, need: null, vs: { sht: 1.5, bik: 0.67 }, post: 1, say: 'Tough up close. Good against shooters.' },
      sht: { name: 'Shooters', beds: 1, w: 1, cost: [100, 13, 0], secs: 4, oil: 3, need: null, vs: { bik: 1.5, drn: 1.5, enf: 0.67 }, post: 1, say: 'Pick off bikers and drones from a distance.' },
      sab: { name: 'Saboteurs', beds: 1, w: 0.6, cost: [110, 11, 0], secs: 5, oil: 3, need: null, vs: {}, post: 1.5, say: 'Shut off guns and roadblocks.' },
      bik: { name: 'Bikers', beds: 1, w: 1, cost: [130, 12, 5], secs: 5, oil: 4, need: { t: 'garage', l: 1 }, vs: { enf: 1.5, art: 1.5, sht: 0.67 }, post: 1, say: 'Fast enough to catch bruisers and artillery.' },
      med: { name: 'Medics', beds: 1, w: 0.3, cost: [140, 12, 0], secs: 6, oil: 3, need: { t: 'barracks', l: 3 }, vs: {}, post: 1, say: 'Save crew in fights and speed up recovery at home.' },
      tnk: { name: 'Tanks', beds: 4, w: 5, cost: [900, 40, 160], secs: 20, oil: 14, need: { t: 'depot', l: 1 }, vs: { enf: 1.25, sht: 1.25, bik: 1.25, art: 0.67 }, post: 1.6, say: 'Soak up hits and smash roadblocks.' },
      art: { name: 'Artillery', beds: 3, w: 4, cost: [750, 30, 130], secs: 18, oil: 10, need: { t: 'artillery', l: 1 }, vs: { tnk: 1.5, bik: 0.67, drn: 0.67 }, post: 1.5, say: 'Break tanks and speed up sieges.' },
      drn: { name: 'Drones', beds: 2, w: 3, cost: [600, 10, 90], secs: 14, oil: 8, need: { t: 'radar', l: 1 }, vs: { art: 1.5, sht: 0.67 }, post: 1, say: 'Fly over roadblocks and hunt artillery. Watch for radar.' },
    },
    mix: { 2: { enf: 0.6, sht: 0.4 }, 3: { bik: 0.6, sab: 0.2, sht: 0.2 }, 4: { sht: 0.6, enf: 0.4 } }, heavy: { 2: 'tnk', 3: 'drn', 4: 'art' }, heavyHQ: 5, heavyShare: 0.35, late: 1.2,
    softMin: 0.4, softMax: 1.1, basic: 0.12, hit: 1, hitLand: 0.006, hitCap: 30, coverMax: 1.3, back: 3600, backTest: 90, backGuard: 0.65, arrive: 600, arriveTest: 25,
    medMax: 0.25, hurtMax: 0.9, healEach: 0.01, healMax: 0.3, gunMax: 4, gunHQ: 3, gunWeight: 12,
    ally: 0.6, friendly: 30, turn: 0.35, trust: 300, turnMin: 0.05, turnMax: 0.5, rat: 0.2,
    waves: 3, out: 2, winner: 0.92, loser: 0.76, line: 0.5, grab: 25, grabHQ: 12, take: [0, 30, 60, 100], waveLoot: 0.35,
    defendWin: 0.08, defendLose: 0.3, base: 0.5, unattended: 0.9, truck: 0.85, truckMin: 0.15, truckWave: 0.2,
    scout: 400, scoutEach: 60, distance: 0.02, cash: 190, people: 12, mat: 16, bossLoot: 3, heldCash: 90, heldMat: 9, lossMax: 1.6, lossBase: 0.25,
    open: { grab: 0, take: 2, buy: 3, sab: 4, fake: 6, siege: 8, air: 10 },
    siege: { min: 0.5, grip: 10, art: 4, speed: 100, hit: 10800, hitTest: 40, window: 21600, windowTest: 60, guard: 0.6, loot: 0.5, memory: -6 },
    sab: { need: 3, odds: 0.45, max: 0.9, soft: 0.7, life: 10800, purse: 0.04, quiet: 0.7, seen: -12, fail: -15, losses: 2 },
    air: { need: 2, oil: 60, each: 10, soft: 0.72, life: 7200, low: 0.1, high: 0.35 },
    fake: { need: 4, oil: 40, life: 1200, cool: 3600, odds: 0.75, nikki: 0.5, soft: 0.7, alert: 1.1, memory: -2 },
    buy: { hours: 30, inf: 5, grip: 60, xp: 20 }, suggest: [0.35, 0.6], bossOut: 86400, bossOutTest: 45,
  },
  turf: { rent: 11, crowd: 0.05, section: 0.2, window: 86400, shield: 28800, lossCap: 0.1, reach: 900, fade: 0.00009, maxFade: 0.45, fuel: 40, fuelEach: 3, minHomes: 25, maxHa: 60 },
  rival: { hitBack: [900, 2400], hitBackTest: 25, spread: 9000, grow: 0.006, most: 11, mostTop: 17 },
  crown: { m: 0.33, p: 0.6, d: 0.6, win: 25, deals: 0.55, top: 2.2, back: 259200, cool: 86400, friends: 2 }, // the month: how each score bends, what a fight is worth, deals an hour for a rival, the one having a big month
  world: {
    storage: 1.3, vault: 0.1, oil: 600, tank: 350, pump: 60, food: 600, bed: 70, safe: 0.15, safeVault: 0.03, safeMax: 0.45, steal: 0.2, stealPot: 0.5,
    eat: 4, hungry: 0.75, hurt: 0.6, heal: 1500, healTest: 20, hospital: 0.04,
    grip: 100, startGrip: 35, recover: 2, recoverTest: 120, tower: 0.4, knock: 45, extra: 12, extraMax: 1.5, auto: 50, homeGrip: 0.6, lastStand: 2, defence: 60, rentFloor: 0.5,
    reach: 3, hq: 1.6, boss: 4, district: 1, foeStage: 0.85, freeStage: 0.65, hitBase: 8, hitLand: 2, hitPar: 0.46, hitRoll: [0.55, 1.9], raid: 0.12, raidHQ: 0.3, live: 0.6, size: [[0.8, 1], [0.5, 0.75], [0.25, 0.5], [0, 0.3]],
    income: 2600, person: 16, floor: 0.5, purse: 14, startPurse: 6, recruit: 0.1, guards: 0.55, force: 0.6, beaten: 0.12, beatenHQ: 0.25, resisted: 0.05, failed: 0.2, hit: 0.06, strong: 1.1,
    normal: { 2: -15, 3: 0, 4: 10 }, memories: 8, drift: 8, ratDrift: 3, day: 86400, payback: 86400, revenge: 1.5, shield: 43200, shieldTest: 60, shieldCost: 10800,
    leader: 0.42, release: 0.36, large: 8, pact: 86400, pactGuard: 0.85, rebuild: 0.45, weak: 0.75, firstHit: 3, spreadTest: 70,
    trade: 0.3, value: 0.7, willing: -20, prices: { cash: 1, mat: 7, energy: 5, food: 4 },
  },
};
const n = (...v) => v;
// size in lots (a lot is about 50 m, so a building covers what was four to eight houses), cost at level 1 [cash, materials], what it makes an hour at level 1, how many you may own at HQ levels 1 to 10
export const B = {
  hq:       { name: 'HQ', group: 'Home', size: n(2, 2), cost: n(2200, 200), grow: 3.2, num: n(1, 1, 1, 1, 1, 1, 1, 1, 1, 1), say: 'Unlocks more buildings. Nothing can pass its level.' },
  shop:     { name: 'Shop', group: 'Money', size: n(1, 1), cost: n(900, 60), make: ['cash', 1200], num: n(1, 2, 2, 3, 3, 4, 4, 5, 5, 6), say: 'Makes cash.' },
  house:    { name: 'Housing', group: 'Money', size: n(1, 1), cost: n(700, 90), make: ['cash', 900], room: 3, num: n(1, 1, 2, 2, 3, 3, 4, 4, 5, 5), say: 'Rent, and room for more crew.' },
  pump:     { name: 'Pumpjack', group: 'Industry', size: n(1, 1), cost: n(800, 80), make: ['energy', 130], num: n(1, 1, 2, 2, 3, 3, 4, 4, 5, 6), say: 'Pumps oil. Trucks burn it on every attack.' },
  refinery: { name: 'Refinery', group: 'Industry', size: n(2, 1), cost: n(9000, 900), make: ['cash', 4200], num: n(0, 0, 0, 0, 1, 1, 1, 2, 2, 2), say: 'Makes big cash without using up oil.' },
  tank:     { name: 'Tank farm', group: 'Industry', size: n(1, 1), cost: n(1500, 160), boost: 0.04, num: n(0, 0, 1, 1, 2, 2, 3, 3, 4, 4), say: 'Every pumpjack makes more.' },
  yard:     { name: 'Salvage yard', group: 'Industry', size: n(2, 1), cost: n(800, 0), make: ['mat', 230], num: n(1, 1, 1, 2, 2, 2, 2, 3, 3, 3), say: 'Makes materials for building.' },
  grain:    { name: 'Grain elevator', group: 'Industry', size: n(1, 1), cost: n(800, 80), make: ['food', 150], num: n(1, 1, 1, 2, 2, 2, 2, 3, 3, 3), say: 'Makes supplies that feed your crew.' },
  vault:    { name: 'Vault', group: 'Money', size: n(1, 1), cost: n(2000, 200), hold: 1.6, num: n(0, 1, 1, 1, 1, 1, 1, 1, 1, 1), say: 'Holds more hours of earnings while you are away.' },
  garage:   { name: 'Motor pool', group: 'Industry', size: n(1, 1), cost: n(2500, 260), quick: 0.03, num: n(0, 0, 1, 1, 1, 1, 1, 1, 1, 1), say: 'Every build finishes faster.' },
  power:    { name: 'Power plant', group: 'Industry', size: n(2, 1), cost: n(4000, 420), all: 0.02, num: n(0, 0, 0, 1, 1, 1, 1, 1, 1, 1), say: 'Everything you own makes more.' },
  barracks: { name: 'Barracks', group: 'Forces', size: n(2, 1), cost: n(900, 100), room: 10, num: n(1, 1, 1, 1, 2, 2, 2, 2, 3, 3), say: 'Trains your crew and gives them beds.' },
  lab:      { name: 'Workshop', group: 'Forces', size: n(1, 1), cost: n(2200, 240), num: n(0, 1, 1, 1, 1, 1, 1, 1, 1, 1), say: 'Levels up each kind of crew.' },
  heli:     { name: 'Helipad', group: 'Forces', size: n(1, 1), cost: n(60000, 6000), strike: 0.02, num: n(0, 0, 0, 0, 0, 0, 0, 1, 1, 1), say: 'Every attack hits harder.' },
  depot:    { name: 'Tank depot', group: 'Forces', size: n(2, 1), cost: n(14000, 1800), strike: 0.015, num: n(0, 0, 0, 0, 1, 1, 1, 1, 2, 2), say: 'Tanks. Every attack hits harder.' },
  cannon:   { name: 'Gun turret', group: 'Defence', size: n(1, 1), cost: n(900, 120), guard: 9, range: 550, num: n(1, 1, 2, 2, 3, 4, 5, 6, 7, 8), say: 'Guards nearby turf. Starts with 550 m of range.' },
  tower:    { name: 'Watchtower', group: 'Defence', size: n(1, 1), cost: n(1400, 180), guard: 12, range: 750, num: n(0, 1, 2, 2, 3, 4, 4, 5, 5, 6), say: 'Guards nearby turf and helps grip recover. Starts with 750 m of range.' },
  coil:     { name: 'Missile battery', group: 'Defence', size: n(1, 1), cost: n(12000, 1500), guard: 34, range: 1300, num: n(0, 0, 0, 0, 0, 1, 1, 2, 2, 3), say: 'Your strongest guard. Starts with 1300 m of range.' },
  bunker:   { name: 'Bunker', group: 'Defence', size: n(1, 1), cost: n(2400, 320), guard: 8, range: 450, room: 2, num: n(0, 0, 1, 1, 2, 2, 3, 3, 4, 4), say: 'Guards nearby turf and gives crew beds. Starts with 450 m of range.' },
  artillery: { name: 'Artillery', group: 'Defence', size: n(1, 1), cost: n(5200, 700), guard: 18, range: 1100, num: n(0, 0, 0, 1, 1, 2, 2, 3, 3, 4), say: 'Big guns with 1100 m of starting range.' },
  radar:    { name: 'Radar base', group: 'Defence', size: n(1, 1), cost: n(8000, 1000), guard: 15, range: 700, num: n(0, 0, 0, 0, 1, 1, 1, 1, 1, 2), say: 'Guards turf within 700 m. Each level adds 5% gun range, up to 50%.' },
  wall:     { name: 'Steel wall', group: 'Defence', size: null, cost: n(1000, 220), guard: 10, num: n(1, 1, 1, 1, 1, 1, 1, 1, 1, 1), say: 'Guards every neighbourhood equally.' },
};
export const U = {
  ...SET.combat.units,
};
export const PLANS = { rush: { name: 'Rush the gate', beats: 'spread', loses: 'gate' }, sneak: { name: 'Sneak in the back', beats: 'gate', loses: 'trap' }, wait: { name: 'Wait them out', beats: 'trap', loses: 'spread' } };
export const STANCE = { gate: 'Guarding the gate', trap: 'Setting a trap', spread: 'Spread out' };
export const KINDS = Object.keys(U);
export const TRAPS = {
  spk: { name: 'Spike strip', cost: [300, 40], vs: ['bik', 'tnk'], say: 'Shreds tires. Best against bikers and tanks.' },
  gas: { name: 'Propane tanks', cost: [450, 60], vs: ['enf', 'sht', 'sab', 'med'], say: 'Goes boom. Best against crew on foot.' },
  jam: { name: 'Signal jammer', cost: [600, 80], vs: ['drn', 'art'], say: 'Scrambles radios. Best against drones and artillery.' },
};
export const RIVALS = [null, { name: 'You' },
  { name: "Dozer's Outfit", color: '#e8336d', likes: 'gate', mix: SET.combat.mix[2], k: 1.12 },
  { name: 'Northside Crew', color: '#19b7e6', likes: 'trap', mix: SET.combat.mix[3], k: 0.92 },
  { name: 'Border Kings', color: '#9a6bff', likes: 'spread', mix: SET.combat.mix[4], k: 1 }];
export const RES = { cash: 'Cash', mat: 'Materials', energy: 'Oil', food: 'Supplies' };

// people, deals, weather and perks live in plot.js. They reach the rules only through here
const W = SET.world, C = SET.combat, H = 3600;
const P = SET.place, T = SET.tech;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v, fallback = 0) => Number.isFinite(v) ? v : fallback, heads = (v) => Math.max(0, Math.floor(num(v)));
const blank = () => Object.fromEntries(KINDS.map((k) => [k, 0])), known = (k) => KINDS.includes(k), oldKind = (k) => k === 'sec' ? 'sht' : k === 'law' ? 'bik' : k;
function roster(u) { if (!u || typeof u !== 'object' || Array.isArray(u)) u = {}; for (const k of KINDS) u[k] = heads(u[k]); for (const k of ['sec', 'law']) if (Object.hasOwn(u, k)) { u[oldKind(k)] += heads(u[k]); delete u[k]; } return u; }
const origin = (S, i, o, tiles = land) => { const L = held(S, o); if (!tiles?.[i]) return S.hqs?.[o] ?? L[0] ?? i; const p = mid(tiles[i]); return L.filter((j) => tiles[j]).sort((a, b) => dist(mid(tiles[a]), p) - dist(mid(tiles[b]), p))[0] ?? S.hqs?.[o] ?? i; };
export function mend(S) {
  S.clock = Math.max(0, num(S.clock)); S.id = Math.max(1, heads(S.id)); S.wins = heads(S.wins); S.best = heads(S.best); S.shield = num(S.shield); S.next = num(S.next); S.seed = num(S.seed, 1) | 0;
  S.units = roster(S.units); S.own ||= {}; S.hqs ||= {}; S.grip ||= {}; S.soft ||= {}; S.garrison ||= {}; S.lostAt ||= {}; S.fake ||= {}; S.news ||= []; S.lost ||= []; S.b ||= []; S.res ||= {}; S.pot ||= {};
  S.tech = Object.fromEntries(KINDS.map((k) => [k, techOf(S, k)]));
  const study = S.study; S.study = study && known(study.k) && techOf(S, study.k) < 10 && Number.isFinite(study.end) && study.end >= 0 ? { k: study.k, from: clamp(num(study.from, S.clock), 0, Math.min(S.clock, study.end)), end: study.end } : null;
  const traps = S.traps; S.traps = {}; let left = trapLimit(S);
  for (const i of held(S)) { if (!left || i === S.home || !Number.isInteger(i) || i < 0 || !Array.isArray(traps?.[i])) continue; const list = []; for (const q of traps[i]) { if (!q || typeof q.k !== 'string' || !Object.hasOwn(TRAPS, q.k) || !Number.isFinite(q.x) || !Number.isFinite(q.y)) continue; q.a = num(q.a); q.at = Math.max(0, num(q.at)); list.push(q); left--; if (!left || list.length >= P.perZone) break; } if (list.length) S.traps[i] = list; }
  for (const k in RES) { S.res[k] = Math.max(0, num(S.res[k])); S.pot[k] = Math.max(0, num(S.pot[k])); }
  for (const key of ['queue', 'hurt', 'hits', 'ops']) if (!Array.isArray(S[key])) S[key] = [];
  for (const key of ['queue', 'hurt']) S[key] = S[key].filter((q) => { if (!q) return false; q.u = oldKind(q.u ?? q.k); q.n = heads(q.n); if (!known(q.u) || !q.n) return false; if (key === 'queue') q.t = Math.max(0, num(q.t, U[q.u].secs)); else q.at = num(q.at, S.clock); return true; });
  S.hits = S.hits.filter((h) => h && h.o > 1 && RIVALS[h.o] && +h.i !== S.home); for (const h of S.hits) { h.i = +h.i; h.o = +h.o; h.u = roster(h.u); h.end = num(h.end, S.clock + SET.turf.window); h.arrive = num(h.arrive, h.end - SET.turf.window + (S.test ? C.arriveTest : C.arrive)); h.from ??= origin(S, h.i, h.o); h.st ??= land[h.i]?.name || 'your turf'; h.way ||= 'gate'; }
  S.ops = S.ops.filter((op) => op && typeof op === 'object'); for (const op of S.ops) { op.u = roster(op.u || op.units); delete op.units; op.k ||= 'siege'; op.id ??= S.id++; S.id = Math.max(S.id, heads(op.id) + 1); op.from = num(op.from, S.clock); op.broke = num(op.broke); op.hitAt = num(op.hitAt, S.clock + (S.test ? C.siege.hitTest : C.siege.hit)); op.est = num(op.est, S.clock); }
  for (const i in S.garrison) S.garrison[i] = oldKind(S.garrison[i]); for (const i in S.grip) { const g = S.grip[i]; if (typeof g === 'number') S.grip[i] = { v: clamp(num(g), 0, W.grip), at: S.clock }; else if (!g || !Number.isFinite(g.v)) delete S.grip[i]; else g.at = num(g.at, S.clock); }
  return S;
}
export const ext = { mod: () => 1, quiet: () => false, fought: null, pass: null, turn: null, did: null, board: null, next: null, purse: () => null, muscle: () => 1, even: (S, o) => (S.pay?.[o] || 0) > S.clock, reach: () => 0, strong: () => false, pact: () => null };

// ================= the saved game =================
export const rng = (s) => { let t = (s.seed = (s.seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mid = (t) => ({ x: t.c[0] / 10, y: t.c[1] / 10 }), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const can = (t) => t.n >= SET.turf.minHomes && t.a <= SET.turf.maxHa; // neighbourhoods worth holding
// ---------- the ground: every real block carries a grid of big lots, [middle x, y, angle, lot width, depth, across, deep, which lots are clear of roads]
let land = []; export const use = (tiles) => { land = tiles; };
const open = (g, x, y) => x >= 0 && y >= 0 && x < g[5] && y < g[6] && g[7][y * g[5] + x] === '1';
export function rect(t, p) { const g = land[p.z].g[p.g], [w, d] = B[t].size, u = (p.x + w / 2 - g[5] / 2) * g[3], v = (p.y + d / 2 - g[6] / 2) * g[4], a = (g[2] * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return { x: g[0] + u * c - v * s, y: g[1] + u * s + v * c, a: g[2] + (p.y + d / 2 < g[6] / 2 ? 180 : 0), w: w * g[3], d: d * g[4] }; }
export function fresh({ name, code, seed, tiles, at, test }) {
  use(tiles); const S = { v: 2, name, code, seed: seed | 0 || 1, test: !!test, clock: 0, last: Date.now(), res: { ...SET.start }, pot: { cash: 0, mat: 0, energy: 0, food: 0 }, id: 1, b: [], units: { ...blank(), enf: 6, sht: 2 }, queue: [], own: {}, home: 0, hits: [], next: 0, spread: test ? W.spreadTest : SET.rival.spread, lost: [], shield: 0, news: [], done: {}, wins: 0, best: 0, grip: {}, hurt: [], hungry: false, ops: [], soft: {}, garrison: {}, lostAt: {}, fake: {} };
  S.traps = {}; S.tech = blank(); S.study = null;
  // a random neighbourhood in your postal area, never an address. You start with all of it
  const T = tiles.map((t, i) => ({ t, i })).filter(({ t }) => t.n >= 90 && t.a < 26 && lots(t) >= 44 && Math.hypot(t.c[0] / 10 + 300, t.c[1] / 10 + 900) < 1900 && t.nb.filter((k) => can(tiles[k])).length >= 4), side = T.filter(({ t }) => (code === 'S9V' ? t.c[0] > 1500 : t.c[0] < -1500)), pool = side.length ? side : T; let h = pool[Math.floor(rng(S) * pool.length)].i;
  if (at) h = T.slice().sort((a, b) => dist(mid(a.t), at) - dist(mid(b.t), at))[0].i; S.home = h; S.own[h] = 1; deal(S, tiles);
  const c = mid(tiles[h]), add = (t) => S.b.push({ id: S.id++, t, l: 1, ...(t === 'wall' ? { z: h, g: 0, x: -1, y: -1 } : spot(S, t, t === 'hq' ? c : null)) }); for (const t of ['hq', 'barracks', 'pump', 'shop', 'cannon', 'wall']) add(t); S.shield = 0; note(S, `${name} set up shop in ${tiles[h].name}.`, 1); return S;
}
const lots = (t) => t.g.reduce((a, g) => a + g[7].split('1').length - 1, 0);
function deal(S, tiles) { // three computer outfits set up around you; the neighbourhoods next door are nobody's
  const at = mid(tiles[S.home]), near = tiles.map((t, i) => ({ i, t, p: mid(t) })).filter((q) => q.i !== S.home && can(q.t)).map((q) => ({ ...q, d: dist(q.p, at) })), next = new Set(tiles[S.home].nb), a0 = rng(S) * 6.28, n = {}; S.hqs = {};
  for (const [k, o] of [[0, 2], [1, 3], [2, 4]]) { const a = a0 + k * 2.09 + rng(S) * 0.5, want = { x: at.x + Math.cos(a) * 1250, y: at.y + Math.sin(a) * 1250 }, q = near.filter((e) => e.t.n >= 60 && lots(e.t) >= 30 && !S.own[e.i] && e.d > 700 && !next.has(e.i)).sort((e, f) => dist(e.p, want) - dist(f.p, want))[0]; if (q) { S.own[q.i] = o; S.hqs[o] = q.i; n[o] = 1; } }
  for (const q of near.sort((a, b) => a.d - b.d)) { if (S.own[q.i] || next.has(q.i)) continue; const s = Object.entries(S.hqs).map(([o, i]) => [dist(q.p, mid(tiles[i])), +o]).sort((e, f) => e[0] - f[0])[0]; if (s && s[0] < 1200 && n[s[1]] < 6 && rng(S) < 0.8) { S.own[q.i] = s[1]; n[s[1]]++; } }
}
export const note = (S, text, o = 0) => { S.news.unshift({ text, o, at: S.clock }); S.news.length = Math.min(S.news.length, 40); };

// ================= the base =================
export const lvl = (S, t) => Math.max(0, ...S.b.filter((q) => q.t === t).map((q) => q.l)), sum = (S, k) => S.b.reduce((a, q) => a + (q.z < 0 ? 0 : (B[q.t][k] || 0) * q.l), 0);
export const hq = (S) => lvl(S, 'hq'), limit = (S, t) => B[t].num[hq(S) - 1], count = (S, t) => S.b.filter((q) => q.t === t).length;
export const price = (t, l) => { const k = (B[t].grow || SET.growCost) ** (l - 1) * (t === 'hq' && l > 1 ? 0.75 : 1); return { cash: Math.round((B[t].cost[0] * k) / 10) * 10, mat: Math.round((B[t].cost[1] * k) / 10) * 10 }; };
export const secs = (S, t, l) => (S.test ? 0 : Math.max(3, SET.time[l] * (t === 'hq' ? 1.5 : 1) * (1 - Math.min(0.35, sum(S, 'quick')))));
export const busy = (S) => S.b.filter((q) => q.end), builders = (S) => SET.builders[hq(S) - 1];
const fed = (S) => { S.hungry = !S.test && S.res.food <= 0 && eats(S) > 0; };
const pay = (S, p) => { if (S.test) return true; for (const k in p) if (S.res[k] < p[k]) return false; for (const k in p) S.res[k] -= p[k]; fed(S); return true; };
export const short = (S, p) => (S.test ? null : Object.keys(p).find((k) => S.res[k] < p[k]) || null);
export const makes = (S, q) => { const m = B[q.t].make; if (!m || !q.l || q.z < 0) return 0; return m[1] * SET.growMake ** (q.l - 1) * (1 + sum(S, 'all')) * (m[0] === 'energy' ? 1 + sum(S, 'boost') : 1) * ext.mod(S, m[0]); };
export function rates(S, tiles) { const r = { cash: 0, mat: 0, energy: 0, food: 0 }; for (const q of S.b) if (B[q.t].make) r[B[q.t].make[0]] += makes(S, q); if (tiles) r.cash += turfPay(S, tiles).total; return r; }
export const hours = (S) => SET.holdHours + sum(S, 'hold');
const levels = (S, t) => S.b.reduce((a, q) => a + (q.t === t && q.z >= 0 ? q.l : 0), 0);
const costs = [];
function dearest(l) { if (costs[l]) return costs[l]; const c = price('hq', Math.min(10, l + 1)); for (const t in B) if (B[t].num[l - 1]) { const p = price(t, l); for (const k in c) c[k] = Math.max(c[k], p[k]); } return costs[l] = c; }
export function capOf(S, k) { if (k === 'energy') return W.oil + W.tank * levels(S, 'tank') + W.pump * levels(S, 'pump'); if (k === 'food') return W.food + W.bed * room(S); const l = Math.max(1, hq(S)); return Math.ceil(dearest(l)[k] * W.storage * (1 + W.vault * levels(S, 'vault'))); }
export const safeOf = (S, k) => Math.floor(capOf(S, k) * Math.min(W.safeMax, W.safe + W.safeVault * levels(S, 'vault')));
function robbery(S, take) { const g = {}; for (const k in RES) { const a = S.test ? 0 : Math.max(0, S.res[k] - safeOf(S, k)) * W.steal, b = S.test ? 0 : S.pot[k] * W.stealPot; g[k] = Math.floor(a + b); if (take && g[k]) { const v = Math.min(b, g[k]); S.pot[k] -= v; S.res[k] -= g[k] - v; } } if (take) fed(S); return g; }
export const robbed = (S) => robbery(S, false);
// a building goes on any clear lots of land you hold. The HQ never leaves your home neighbourhood
const overlaps = (q, t, p, skip) => { const a = B[q.t].size, b = B[t].size; return q.id !== skip && a && b && q.z === p.z && q.g === p.g && p.x < q.x + a[0] && q.x < p.x + b[0] && p.y < q.y + a[1] && q.y < p.y + b[1]; };
export const blockers = (S, t, p, skip) => p ? S.b.filter((q) => overlaps(q, t, p, skip)) : [];
const usable = (S, t, p) => { const g = p && land[p.z] && land[p.z].g[p.g], [w, d] = B[t].size; if (!g || S.own[p.z] !== 1 || (t === 'hq' && p.z !== S.home)) return false; for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) if (!open(g, p.x + i, p.y + k)) return false; return true; };
export const fits = (S, t, p, skip) => usable(S, t, p) && !S.b.some((q) => overlaps(q, t, p, skip));
export function spot(S, t, near, skip, only) { if (!near && B[t].range) { const i = weakest(S); if (i != null) return guardSpot(S, t, i, skip, only); } let best = null, m = 1e9; const H = S.b.find((q) => q.t === 'hq'); near ||= H && H.id !== skip ? rect('hq', H) : mid(land[S.home]); for (const z of only != null ? [only] : held(S)) land[z].g.forEach((g, k) => { for (let x = 0; x < g[5]; x++) for (let y = 0; y < g[6]; y++) { if (!open(g, x, y)) continue; const p = { z, g: k, x, y }, r = rect(t, p), e = dist(r, near); if (e < m && fits(S, t, p, skip)) { m = e; best = p; } } }); return best; }
// All guns use one lot. Check the weakest turf first and stop as soon as it gets full cover.
function guardSpot(S, t, i, skip, only) {
  const target = mid(land[i]), range = rangeOf(S, t), zones = only != null ? [only] : [i, ...held(S).filter((z) => z !== i)], taken = new Map(); let best = null, m = Infinity;
  for (const q of S.b) { const size = B[q.t].size; if (!size || q.z < 0 || q.id === skip) continue; const g = land[q.z]?.g[q.g]; if (!g) continue; if (!taken.has(g)) taken.set(g, new Set()); const cells = taken.get(g); for (let x = q.x; x < q.x + size[0]; x++) for (let y = q.y; y < q.y + size[1]; y++) cells.add(y * g[5] + x); }
  for (const z of zones) { if (S.own[z] !== 1 || !land[z]) continue; const grids = land[z].g; for (let k = 0; k < grids.length; k++) { const g = grids[k], cells = taken.get(g), a = g[2] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = target.x - g[0], dy = target.y - g[1], u = dx * c + dy * s, v = dy * c - dx * s;
    for (let x = 0; x < g[5]; x++) for (let y = 0; y < g[6]; y++) { const j = y * g[5] + x; if (g[7][j] !== '1' || cells?.has(j)) continue; const d = ((x + .5 - g[5] / 2) * g[3] - u) ** 2 + ((y + .5 - g[6] / 2) * g[4] - v) ** 2; if (z === i || (d <= range * range && reachAt(S, t, { z, g: k, x, y }, i) >= 1)) return { z, g: k, x, y }; if (d < m) { m = d; best = { z, g: k, x, y }; } }
  } } return best; }
const lotOf = (q) => ({ z: q.z, g: q.g, x: q.x, y: q.y });
export function shove(S, t, p, skip) {
  if (!usable(S, t, p)) return null;
  const block = blockers(S, t, p, skip), old = S.b.find((q) => q.id === skip), list = [];
  if (!block.length) return { list };
  const trial = { ...S, b: S.b.filter((q) => q.id !== skip && !block.includes(q)) };
  trial.b.push({ id: null, t, ...lotOf(p) });
  if (old && old.z >= 0 && block.length === 1 && fits(trial, block[0].t, old)) return { list: [{ q: block[0], p: lotOf(old) }], swap: true };
  const area = (q) => B[q.t].size[0] * B[q.t].size[1];
  block.sort((a, b) => Number(b.t === 'hq') - Number(a.t === 'hq') || area(b) - area(a));
  // Try the closest lots first. Leave room for the rest if the first choice traps one.
  const choices = block.map((q) => { const near = rect(q.t, q), options = []; for (const z of q.t === 'hq' ? [S.home] : held(S)) land[z].g.forEach((g, k) => { for (let x = 0; x < g[5]; x++) for (let y = 0; y < g[6]; y++) { const at = { z, g: k, x, y }; if (fits(trial, q.t, at)) options.push({ at, d: dist(rect(q.t, at), near) }); } }); return options.sort((a, b) => a.d - b.d); });
  if (choices.some((a) => !a.length)) return null;
  const find = (i) => { if (i === block.length) return true; const q = block[i]; for (const { at } of choices[i]) { if (!fits(trial, q.t, at)) continue; trial.b.push({ ...q, ...at }); list.push({ q, p: at }); if (find(i + 1)) return true; list.pop(); trial.b.pop(); } return false; };
  return find(0) ? { list } : null;
}
export function applyShove(S, plan) { for (const { q, p } of plan.list) Object.assign(q, lotOf(p)); }
export function cellAt(S, t, x, y) { let b = null, m = 1e9; const [w, d] = B[t].size; for (const z of held(S)) { if (t === 'hq' && z !== S.home) continue; land[z].g.forEach((g, k) => { const n = land[z].c; if (Math.hypot(n[0] / 10 - x, n[1] / 10 - y) > 1200) return; for (let i = 0; i + w <= g[5]; i++) for (let j = 0; j + d <= g[6]; j++) { let ok = true; for (let e = 0; e < w; e++) for (let f = 0; f < d; f++) if (!open(g, i + e, j + f)) ok = false; if (!ok) continue; const p = { z, g: k, x: i, y: j }, e = dist(rect(t, p), { x, y }); if (e < m) { m = e; b = p; } } }); } return b; } // the lot under a finger
export function place(S, t, p, plan = null) { if (count(S, t) >= limit(S, t)) return 'You have as many as your HQ allows'; const trial = plan ? { ...S, b: S.b.map((q) => { const move = plan.list.find((e) => e.q === q); return move ? { ...q, ...move.p } : q; }) } : S; if (!fits(trial, t, p) || (plan && plan.list.some(({ q, p }) => !S.b.includes(q) || !fits(trial, q.t, p, q.id)))) return 'No room there'; if (!S.test && busy(S).length >= builders(S)) return 'All builders are busy'; const c = price(t, 1), s = short(S, c); if (s) return `Not enough ${RES[s].toLowerCase()}`; if (plan) applyShove(S, plan); pay(S, c); const q = { id: S.id++, t, l: 0, z: p.z, g: p.g, x: p.x, y: p.y, end: S.clock + secs(S, t, 1), from: S.clock }; S.b.push(q); if (ext.did) ext.did(S, 'build'); settle(S, q); return q; }
export function rehome(S) { saveGrip(S); let n = 0; for (const q of S.b) if (B[q.t].size && (q.z < 0 || S.own[q.z] !== 1)) { q.z = -1; const p = spot(S, q.t, null, q.id); if (p) Object.assign(q, p); n++; } return n; }
export function why(S, q) { if (q.z < 0) return 'Needs a free lot'; if (q.end) return 'Building'; if (q.l >= 10) return 'Top level'; if (q.t !== 'hq' && q.l >= hq(S)) return `Needs HQ level ${q.l + 1}`; if (!S.test && busy(S).length >= builders(S)) return 'All builders are busy'; const s = short(S, price(q.t, q.l + 1)); return s ? `Not enough ${RES[s].toLowerCase()}` : null; }
export function upgrade(S, q) { const w = why(S, q); if (w) return w; pay(S, price(q.t, q.l + 1)); q.from = S.clock; q.end = S.clock + secs(S, q.t, q.l + 1); if (ext.did) ext.did(S, 'build'); settle(S, q); return null; }
function settle(S, instant) { const out = []; for (const q of S.b) if ((q.end || (S.test && q === instant)) && q.end <= S.clock + 1e-6) { if (q.t === 'tower') saveGrip(S); q.l++; q.end = 0; if (q.t === 'hq') note(S, `HQ reached level ${q.l}.`, 1); out.push(q); } if (out.length) (S.fin ||= []).push(...out.map((q) => q.id)); return out; }
export function collect(S) { const g = {}; for (const k in RES) { g[k] = S.test ? 0 : Math.min(S.pot[k], Math.max(0, capOf(S, k) - S.res[k])); S.res[k] += g[k]; S.pot[k] -= g[k]; } fed(S); return g; }

// ================= crew =================
export const total = (u) => Object.values(u || {}).reduce((a, b) => a + Math.max(0, num(b)), 0), seats = (u) => KINDS.reduce((a, k) => a + Math.max(0, num(u?.[k])) * U[k].beds, 0), weigh = (u) => KINDS.reduce((a, k) => a + Math.max(0, num(u?.[k])) * U[k].w, 0);
export const room = (S) => sum(S, 'room') + 4, strength = (S) => (1 + 0.09 * (lvl(S, 'barracks') - 1) + sum(S, 'strike')) * ext.mod(S, 'strike') * (!S.test && S.res.food <= 0 ? W.hungry : 1);
export const awayCount = (S) => (S.ops || []).reduce((a, q) => a + total(q.u), 0), awaySeats = (S) => (S.ops || []).reduce((a, q) => a + seats(q.u), 0);
const listSeats = (L) => (L || []).reduce((a, q) => a + heads(q.n) * (U[oldKind(q.u)]?.beds || 1), 0);
export const queuedSeats = (S) => listSeats(S.queue), hurtSeats = (S) => listSeats(S.hurt), usedBeds = (S) => seats(S.units) + queuedSeats(S) + hurtSeats(S) + awaySeats(S);
export const opened = (S, k) => { if (!known(k)) return false; const q = U[k].need; return !q || S.b.some((b) => b.t === q.t && b.z !== -1 && b.l >= q.l) || !!(S.test && hq(S) >= q.l && B[q.t].num[hq(S) - 1]); };
const needText = (k) => { const q = U[k]?.need; if (!q) return 'Unknown crew kind'; const name = B[q.t].name.toLowerCase(); return q.l > 1 ? `Needs ${name} level ${q.l}` : `Needs ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`; };
// The workshop trains one kind at a time.
export const techOf = (S, k) => known(k) ? Math.min(10, heads(S.tech?.[k])) : 0;
export const techMax = (S) => Math.min(10, levels(S, 'lab'));
export const boostOf = (S, k) => 1 + T.each * techOf(S, k);
export function techPrice(S, k) { const v = T.grow ** techOf(S, k) * (U[k]?.beds > 1 ? 1.5 : 1); return { cash: Math.round(T.cost[0] * v), mat: Math.round(T.cost[1] * v) }; }
export const techSecs = (S, k) => S.test ? 0 : T.time[techOf(S, k) + 1] || 0;
export function techWhy(S, k) { if (!known(k)) return 'Unknown crew kind'; const l = techOf(S, k), max = techMax(S); if (l >= 10) return 'Top level'; if (!max) return 'Build a workshop'; if (S.study) return `Already working on ${U[S.study.k].name}`; if (!opened(S, k)) return needText(k); if (l >= max) return `Needs workshop level ${l + 1}`; const s = short(S, techPrice(S, k)); return s ? `Not enough ${RES[s].toLowerCase()}` : null; }
function finishStudy(S) { const q = S.study; if (!q || q.end > S.clock + 1e-7) return null; (S.tech ||= blank())[q.k] = Math.min(10, techOf(S, q.k) + 1); S.study = null; return q.k; }
export function learn(S, k) { const no = techWhy(S, k); if (no) return no; pay(S, techPrice(S, k)); S.study = { k, from: S.clock, end: S.clock + techSecs(S, k) }; if (S.test) finishStudy(S); return null; }
export const hurtCount = (S) => (S.hurt || []).reduce((a, q) => a + heads(q.n), 0), eats = (S) => (seats(S.units) + hurtSeats(S) + awaySeats(S)) * W.eat;
const medicShare = (u) => Math.min(C.medMax, heads(u?.med) / Math.max(1, total(u)));
export function injuries(S, losses, sent = {}) { const lost = {}, hurt = {}, share = Math.min(C.hurtMax, W.hurt + medicShare(sent)), speed = 1 - Math.min(C.healMax, heads(S.units?.med) * C.healEach), at = S.clock + (S.test ? W.healTest : W.heal) * Math.max(0, 1 - W.hospital * lvl(S, 'barracks')) * speed; let n = 0, back = 0; for (const k in losses) { const u = oldKind(k); if (!known(u)) continue; const count = heads(losses[k]); n += count; const v = Math.round(n * share) - back; back += v; lost[u] = (lost[u] || 0) + count - v; hurt[u] = (hurt[u] || 0) + v; if (v) (S.hurt ||= []).push({ u, n: v, at }); } fed(S); return { lost, hurt }; }
function recover(S) { if (!S.hurt?.length) return; S.hurt = S.hurt.filter((q) => { if (q.at > S.clock + 1e-7) return true; S.units[q.u] += q.n; return false; }); fed(S); }
export const queued = (S) => (S.queue || []).reduce((a, q) => a + heads(q.n), 0);
export function train(S, u, k) { if (!known(u)) return 'Unknown crew kind'; if (!opened(S, u)) return needText(u); k = Math.min(heads(k), Math.floor((room(S) - usedBeds(S)) / U[u].beds)); if (k <= 0) return 'No beds left. Upgrade the barracks or housing'; const c = ext.mod(S, 'train'), [cash, food, mat] = U[u].cost, p = { cash: Math.round(cash * k * c), food: Math.round(food * k * c), mat: Math.round(mat * k * c) }, s = short(S, p); if (s) return `Not enough ${RES[s].toLowerCase()}`; pay(S, p); if (ext.did) ext.did(S, 'train', k); if (S.test) S.units[u] = heads(S.units[u]) + k; else S.queue.push({ u, n: k, t: U[u].secs }); fed(S); return null; }

// ================= turf and fights =================
export const held = (S, o = 1) => Object.keys(S.own).filter((i) => S.own[i] === o).map(Number);
// Hidden traps stay on their road until pulled or the turf changes hands.
export const trapLimit = (S) => P.trapMax[clamp(hq(S), 1, 10) - 1];
export const trapsOn = (S, i) => S.traps?.[i] || [];
export const trapCount = (S) => Object.values(S.traps || {}).reduce((a, list) => a + list.length, 0);
export const readyTraps = (S, i) => trapsOn(S, i).filter((q) => q.at <= S.clock);
const trapPrice = (k) => ({ cash: TRAPS[k].cost[0], mat: TRAPS[k].cost[1] });
export function trapWhy(S, i, k) { if (typeof k !== 'string' || !Object.hasOwn(TRAPS, k)) return 'Pick a trap'; if (+i === S.home) return 'Home is already safe'; if (!Number.isInteger(+i) || +i < 0 || S.own[i] !== 1) return 'You do not hold this place'; if (trapsOn(S, i).length >= P.perZone) return 'Two traps here already'; if (trapCount(S) >= trapLimit(S)) return 'You have as many traps as your HQ allows'; const s = short(S, trapPrice(k)); return s ? `Not enough ${RES[s].toLowerCase()}` : null; }
export function layTrap(S, i, k, p) { const no = trapWhy(S, i, k); if (no) return no; if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y) || !Number.isFinite(p?.a)) return 'Pick a road'; const q = { k, x: p.x, y: p.y, a: p.a, at: 0 }; pay(S, trapPrice(k)); ((S.traps ||= {})[i] ||= []).push(q); return q; }
export function pullTrap(S, i, n) { const list = trapsOn(S, i); if (!Number.isInteger(n) || n < 0 || n >= list.length) return false; const [q] = list.splice(n, 1); if (!list.length) delete S.traps[i]; if (!S.test) { const p = trapPrice(q.k); S.res.cash += p.cash / 2; S.res.mat += p.mat / 2; } return true; }
export function trapCutOf(S, i, u) { const w = weigh(u); if (!w) return 0; let cut = 0; for (const q of readyTraps(S, i)) { const good = TRAPS[q.k].vs.reduce((a, k) => a + Math.max(0, num(u?.[k])) * U[k].w, 0); cut += good * 3 + 1e-9 >= w ? P.trapGood : P.trapCut; } return Math.min(P.trapCutMax, cut); }
export function springTraps(S, i) { const list = readyTraps(S, i), at = S.clock + (S.test ? P.trapBackTest : P.trapBack); for (const q of list) q.at = at; return list; }
// one rival has a big month: it earns more and spreads wider
export const most = (S, o) => (S.w?.top === o ? SET.rival.mostTop : SET.rival.most);
export const reach = (S) => W.reach + Math.floor(W.hq * hq(S)) + Math.floor((S.p?.lv || 0) / W.boss) + ext.reach(S);
export const stretched = (S) => held(S).length >= reach(S);
const growth = (S, i) => (S.ops || []).some((q) => q.k === 'siege' && +q.i === +i && S.own[i] === q.o) ? 0 : ((S.test ? W.recoverTest : W.recover) + (S.own[i] === 1 ? W.tower * levels(S, 'tower') : 0)) / H;
export const softOf = (S, i) => { const q = S.soft?.[i]; return q && q.until > S.clock ? clamp(num(q.v, 1), C.softMin, C.softMax) : 1; };
export function soften(S, i, v, secs, why) { if (+i === S.home || !(secs > 0) || !Number.isFinite(secs) || !Number.isFinite(v)) return softOf(S, i); const value = clamp(softOf(S, i) * v, C.softMin, C.softMax); (S.soft ||= {})[i] = { v: value, until: S.clock + secs, why: why || '' }; return value; }
export const backWindow = (S, i) => +i !== S.home && S.own[i] !== 1 && (S.lostAt?.[i]?.until || 0) > S.clock;
export function setGuard(S, i, k) { if (S.own[i] !== 1) return 'You do not hold this place'; if (!['enf', 'sht', 'bik', 'tnk'].includes(k)) return 'Pick bruisers, shooters, bikers or tanks'; if (k === 'tnk' && !opened(S, k)) return needText(k); (S.garrison ||= {})[i] = k; return null; }
export function guardOf(S, i) { let k = S.garrison?.[i]; if (!['enf', 'sht', 'bik', 'tnk'].includes(k) || (k === 'tnk' && !opened(S, k))) k = 'enf'; return { k, n: Math.max(1, Math.round(parCrew(Math.max(1, hq(S))) * C.basic / U[k].w)) }; }
export function gripOf(S, i, at = S.clock) { const g = S.grip?.[i]; return !g || +i === S.home ? W.grip : Math.min(W.grip, Math.max(0, g.v + Math.max(0, at - g.at) * growth(S, i))); }
export function hitGrip(S, i, v) { if (+i === S.home) return W.grip; const left = Math.max(0, gripOf(S, i) - Math.max(0, v)); (S.grip ||= {})[i] = { v: left, at: S.clock }; return left; }
function saveGrip(S) { for (const i in S.grip || {}) if (S.own[i] === 1) { const v = gripOf(S, i); if (v >= W.grip) delete S.grip[i]; else S.grip[i] = { v, at: S.clock }; } }
export function recall(S, op) { const j = S.ops?.indexOf(op) ?? -1; if (j < 0) return false; const v = gripOf(S, op.i); S.ops.splice(j, 1); if (S.own[op.i] === op.o && +op.i !== S.home) (S.grip ||= {})[op.i] = { v, at: S.clock }; for (const k of KINDS) S.units[k] = heads(S.units[k]) + heads(op.u?.[k]); fed(S); return true; }
export function occupy(S, i, o, lostTo = o) { i = +i; if (i === S.home || !Number.isInteger(i) || i < 0) return false; const q = S.own[i] || 0; if (q === o) return false;
  for (const op of [...(S.ops || [])]) if (+op.i === i) recall(S, op); for (const key of ['soft', 'garrison', 'lostAt', 'seen', 'traps']) if (S[key]) delete S[key][i];
  if (q === 1 && lostTo > 1) (S.lostAt ||= {})[i] = { o: lostTo, until: S.clock + (S.test ? C.backTest : C.back) };
  if (q > 1 && S.hqs?.[q] === i) delete S.hqs[q]; if (o) { S.own[i] = o; (S.grip ||= {})[i] = { v: W.startGrip, at: S.clock }; } else { delete S.own[i]; if (S.grip) delete S.grip[i]; }
  if (q === 1) S.hits = (S.hits || []).filter((h) => h.i !== i); if (q > 1 && !held(S, q).length) { S.hits = (S.hits || []).filter((h) => h.o !== q); if (S.angry === q) S.next = 0; } ext.moved?.(S, i, q, o); return true; }
export function turfPay(S, tiles, at = S.clock) { const mine = held(S); let total = 0; for (const i of mine) if (i !== S.home) total += tiles[i].n * SET.turf.rent * (W.rentFloor + (1 - W.rentFloor) * gripOf(S, i, at) / W.grip); return { total: total * ext.mod(S, 'rent'), blocks: mine.length }; }
export const people = (S, tiles, o) => held(S, o).reduce((a, i) => a + tiles[i].n, 0);
export function sizePay(S, tiles, o, you = 1) { if (o < 2) return 1; const r = people(S, tiles, o) / Math.max(1, people(S, tiles, you)); return W.size.find(([n]) => r >= n)[1]; }
export const far = (S, tiles, i) => { const p = mid(tiles[i]); return Math.min(...held(S).map((k) => dist(p, mid(tiles[k])))); };
export const fade = (S, tiles, i) => 1 - Math.min(SET.turf.maxFade, Math.max(0, far(S, tiles, i) - SET.turf.reach) * SET.turf.fade);
const hash = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
// the town grows up with you: how big a crew an outfit with this HQ should have, next to one that just started
const beds = (l) => 4 + Object.values(B).reduce((a, b) => a + (b.room || 0) * b.num[l - 1] * (l > 1 ? l * 0.7 : 1), 0), late = (l) => l >= C.heavyHQ ? C.late : 1, stage = (l) => beds(l) * (1 + 0.063 * (l - 1)) * late(l) / beds(1);
const rivalPace = (S) => 1 + T.each * .55 * (Math.max(1, hq(S)) - 1);
export function mixOf(S, o) { const mix = RIVALS[o]?.mix; if (!mix) return {}; if (hq(S) < C.heavyHQ) return { ...mix }; const u = {}; for (const k in mix) u[k] = mix[k] * (1 - C.heavyShare); u[C.heavy[o]] = C.heavyShare; return u; }
function budget(p, mix) { const u = blank(), w = total(mix) || 1; p = Math.max(0, num(p)); let fill = null; for (const k of KINDS) if (mix[k] > 0) { u[k] = Math.round(p * mix[k] / w / U[k].w); if (U[k].w === 1 && (!fill || mix[k] > mix[fill])) fill = k; } if (fill) u[fill] = Math.max(0, u[fill] + Math.round(p - weigh(u))); if (p > 0 && !total(u)) u[fill || 'enf'] = 1; return u; }
export function scaled(u, v) { const mix = {}; for (const k of KINDS) mix[k] = heads(u?.[k]) * U[k].w; const out = budget(weigh(u) * Math.max(0, num(v)), mix); if (v <= 1) for (const k of KINDS) out[k] = Math.min(out[k], heads(u?.[k])); return out; }
export function guard(S, tiles, i) { // who stands on a block: bigger, farther and rival-HQ blocks are tougher, and outfits slowly grow
  const o = S.own[i] || 0, d = dist(mid(tiles[i]), mid(tiles[S.home])), age = 1 + (S.clock / H) * SET.rival.grow; let p = (o ? 7 : 3.2) + (d / 400) * (o ? 2.1 : 1.1) + tiles[i].n * 0.02 + hash(i, 3) * 3; p *= 1 + Math.max(0, held(S).length - 2) * SET.turf.crowd; if (o > 1) p *= RIVALS[o].k * age; if (S.hqs?.[o] === +i) p = p * 2.6 + 14; p *= stage(Math.max(1, hq(S))) ** (o > 1 ? W.foeStage : W.freeStage); if (o > 1) p *= (W.guards + (1 - W.guards) * ext.muscle(S, o)) * (ext.strong(S, o) ? W.strong : 1) * (ext.pact(S)?.on === o ? W.pactGuard : 1); p *= ext.mod(S, 'foe', o, i) * softOf(S, i) * (backWindow(S, i) ? C.backGuard : 1);
  const mix = o > 1 ? mixOf(S, o) : { enf: hash(i, 5), sht: hash(i, 6), bik: hash(i, 7) }; return budget(p * (o > 1 ? rivalPace(S) : 1), mix); }
export const stanceOf = (S, i) => { const o = S.own[i] || 0, h = hash(i, 11 + (S.tries?.[i] || 0)), L = RIVALS[o]?.likes, K = ['gate', 'trap', 'spread']; return L && h < 0.6 ? L : K[Math.floor(hash(i, 17 + (S.tries?.[i] || 0)) * 3)]; };
export function power(a, d) { const T = weigh(d) || 1; let p = 0; for (const k of KINDS) { const n = Math.max(0, num(a?.[k])); if (!n) continue; let m = 1; for (const b in U[k].vs) m += Math.max(0, num(d?.[b])) * U[b].w / T * (U[k].vs[b] - 1); p += n * U[k].w * m; } return p; }
export function force(S, u, d) { const boosted = {}; for (const k of KINDS) boosted[k] = Math.max(0, num(u?.[k])) * boostOf(S, k); return power(boosted, d); }
export const edge = (a, d) => { const r = Math.max(0.05, a) / Math.max(0.05, d); return Math.min(1, Math.max(0, 0.5 + 0.55 * Math.log2(r))); };
export const planScore = (plan, stance) => !PLANS[plan] ? C.line : PLANS[plan].beats === stance ? 1 : PLANS[plan].loses === stance ? 0 : C.line;
// score over one half wins. Overwhelming numbers always count: twice their power cannot lose on a coin flip alone
export function score(a, d, p, luck) { const f = SET.fight; return f.force * edge(a, d) + f.plan * p + f.luck * luck; }
export const chance = (a, d, p) => { const need = (0.5 - score(a, d, p, 0)) / SET.fight.luck; return Math.min(1, Math.max(0, 1 - need)); };
const waveLimit = (kind) => kind === 'grab' ? 1 : C.waves;
const finished = (n, w, limit) => n >= limit || w >= C.out || n - w >= C.out;
function waveOdds(a, d, ps, kind, n = 0, w = 0) { const limit = waveLimit(kind); if (finished(n, w, limit)) return +(w > n - w); const p = chance(a, d, ps); return (p ? p * waveOdds(a * C.winner, d * C.loser, ps, kind, n + 1, w + 1) : 0) + (p < 1 ? (1 - p) * waveOdds(a * C.loser, d * C.winner, ps, kind, n + 1, w) : 0); }
function waves(S, R, plan) { const ps = planScore(plan, R.stance), log = [], limit = waveLimit(R.kind); let a = R.a, d = R.d, w = 0; while (!finished(log.length, w, limit)) { const luck = rng(S), win = !!R.first || score(a, d, ps, luck) >= C.line; log.push({ win, luck }); if (win) w++; a *= win ? C.winner : C.loser; d *= win ? C.loser : C.winner; } return Object.assign(R, { plan, ps, luck: log[0].luck, log, waves: w, win: w > log.length - w, partial: false }); }
export function odds(S, tiles, i, send, plan, kind = 'take') { if (!weigh(send) || !tiles[i] || +i === S.home || S.own[i] === 1) return 0; if (!S.wins) return 1; const d = guard(S, tiles, i), a = force(S, send, d) * strength(S) * fade(S, tiles, i), D = power(d, send), like = RIVALS[S.own[i]]?.likes, at = (s) => waveOdds(a, D, planScore(plan, s), kind); if (S.seen?.[i]) return at(stanceOf(S, i)); let p = 0; for (const s of Object.keys(STANCE)) p += (like ? (s === like ? 0.6 + 0.4 / 3 : 0.4 / 3) : 1 / 3) * at(s); return clamp(p, 0, 1); }
export const band = (S, tiles, i) => { const d = guard(S, tiles, i), r = power(d, S.units) / Math.max(1, force(S, S.units, d) * strength(S) * fade(S, tiles, i)); return r < 0.6 ? 'Weak' : r < 1.05 ? 'Even' : r < 1.8 ? 'Strong' : 'Danger'; };
export const intel = (S, tiles, i) => Math.round(C.scout + weigh(guard(S, tiles, i)) * C.scoutEach);
export const fuel = (S, tiles, i, send = S.units) => backWindow(S, i) || (S.own[i] > 1 && ext.even(S, S.own[i])) ? 0 : Math.round((SET.turf.fuel + KINDS.reduce((a, k) => a + heads(send?.[k]) * U[k].oil, 0) + far(S, tiles, i) * C.distance) * ext.mod(S, 'fuel'));
export function scout(S, tiles, i) { const p = { cash: intel(S, tiles, i) }, s = short(S, p); if (s) return 'Not enough cash'; pay(S, p); (S.seen ||= {})[i] = 1; return null; }
export function sendWhy(S, send) { if (!send || typeof send !== 'object' || !total(send)) return 'Send somebody'; for (const k in send) if (!known(k) || !Number.isInteger(send[k]) || send[k] < 0 || send[k] > heads(S.units?.[k])) return 'You do not have that many'; return null; }
const limited = (u, pool, limit) => { const out = blank(); for (const k of KINDS) out[k] = Math.min(heads(u?.[k]), heads(pool?.[k]), limit ? heads(limit[k]) : Infinity); return out; };
const reserves = (pool, sent) => Object.fromEntries(KINDS.map((k) => [k, Math.max(0, heads(pool?.[k]) - heads(sent?.[k]))]));
export function casualties(S, R, live = null, rate = 0, pool = S.units) { const cap = {}; for (const k of KINDS) cap[k] = heads(R.sent?.[k]) + heads(R.reserve?.[k]); const sent = limited(live?.sent ?? R.sent, pool, live?.sent && R.reserve ? cap : null), share = medicShare(sent), losses = {}; let sum = 0, counted = 0;
  for (const k of KINDS) { const n = sent[k]; if (!n) continue; const raw = live ? n - Math.round(n * clamp(num(live.keep?.[k], 1), 0, 1)) : Math.min(n, Math.floor(n * clamp(num(rate), 0, 1) + rng(S))); sum += raw * (1 - share); const v = Math.min(n, Math.max(0, Math.round(sum) - counted)); counted += v; losses[k] = v; pool[k] = heads(pool[k]) - v; }
  R.sent = sent; Object.assign(R, injuries(S, losses, sent)); return R; }
function allyOf(S, o) { const p = S.p; if (!p || o < 2) return null; const team = p.team, live = (q) => q > 1 && q !== o && held(S, q).length > 0; let q = team?.on === o && team.until > S.clock && live(team.with) ? team.with : 0; if (!q) q = [2, 3, 4].find((r) => live(r) && p.truce?.[r] > S.clock && p.rel?.[r] > C.friendly); if (!q || rng(S) >= C.ally) return null; const risk = clamp(C.turn - num(p.rel?.[q]) / C.trust, C.turnMin, C.turnMax) + (p.rat > S.clock ? C.rat : 0); return { o: q, turn: rng(S) < risk }; }
export function battleInfo(S, tiles, i, send, kind, d, o = S.own[i] || 0) { const sent = limited(send, send), rival = o > 1, field = kind === 'grab' || kind === 'take', guns = field && rival ? Math.min(C.gunMax, 1 + Math.floor(hq(S) / C.gunHQ), Math.ceil(weigh(d) / C.gunWeight)) : 0; return { kind, i, o, even: rival && ext.even(S, o), pay: sizePay(S, tiles, o), first: field && !S.wins, hq: rival && S.hqs?.[o] === +i, guard: { ...d }, stance: stanceOf(S, i), a: force(S, sent, d) * strength(S) * fade(S, tiles, i), d: power(d, sent), cash: Math.round(weigh(d) * C.cash + tiles[i].n * C.people), sent, reserve: reserves(S.units, sent), guns, ally: kind === 'take' ? allyOf(S, o) : null, st: tiles[i].name, tech: { ...S.tech }, traps: [] }; }
// a fight has two halves: rolling out (oil, who is there, how strong) and what it changes afterwards. A raid you run yourself sits between them
export function rollOut(S, tiles, i, send, kind = 'take') {
  i = +i; if (!tiles[i] || i === S.home || S.own[i] === 1) return 'You already hold this'; if (!['grab', 'take'].includes(kind)) return 'Pick an attack'; const no = sendWhy(S, send); if (no) return no; const o = S.own[i] || 0, p = { energy: fuel(S, tiles, i, send) }; if (!pay(S, p)) return 'Not enough oil for the trucks'; if (o > 1) S.shield = Math.max(0, S.shield - W.shieldCost);
  return battleInfo(S, tiles, i, send, kind, guard(S, tiles, i)); }
function settleRaid(S, tiles, R, more = 1) {
  const { i, o, win } = R; Object.assign(R, { took: false, spread: false, grip: gripOf(S, i), loot: null, done: true }); R.pay ??= sizePay(S, tiles, o); R.even = !!R.even; (S.tries ||= {})[i] = (S.tries[i] || 0) + 1; if (S.seen) delete S.seen[i];
  if (win) {
    const rival = o > 1, boss = R.hq ?? (rival && S.hqs?.[o] === i), v = weigh(R.guard), mul = more * R.pay * (R.even ? W.revenge : 1), share = (boss ? W.raidHQ : W.raid) * mul;
    const money = rival ? ext.purse(S, o, share) : null; R.loot = { cash: money ?? Math.round(R.cash * mul / 10) * 10 * (boss ? C.bossLoot : 1), mat: Math.round(v * C.mat * mul) }; for (const k in R.loot) S.res[k] += R.loot[k];
    const knock = R.kind === 'siege' ? W.grip : R.kind === 'grab' ? (boss ? C.grabHQ : C.grab) : C.take[clamp(heads(R.waves), 0, C.waves)] * (boss ? W.homeGrip : 1);
    const left = !rival || held(S, o).length <= W.lastStand ? 0 : hitGrip(S, i, knock); R.grip = left; S.wins++;
    if (!left && (S.own[i] || 0) === o) { R.spread = stretched(S); R.took = !R.spread; if (boss) R.boss = true; if (R.took) { occupy(S, i, 1); R.grip = gripOf(S, i); rehome(S); } else if (rival) occupy(S, i, 0); }
    if (R.even) { if (S.w?.pay) delete S.w.pay[o]; if (S.pay) delete S.pay[o]; }
    note(S, R.took ? `${S.name} took ${R.st}${rival ? ` from ${RIVALS[o].name}` : ''}.` : R.spread ? `${S.name} won at ${R.st}. No room to hold it.` : `${S.name} raided ${R.st}. Grip is down to ${Math.ceil(R.grip)}.`, 1);
    const angry = R.kind === 'siege' ? 0 : rival && held(S, o).length ? o : S.wins === 1 || rng(S) < 0.3 ? closest(S, tiles, i) : 0; if (angry && S.wins >= W.firstHit && (!S.next || S.next <= S.clock)) { const [q, r] = SET.rival.hitBack; S.next = S.clock + (S.test ? SET.rival.hitBackTest : q + rng(S) * (r - q)); S.angry = angry; }
  } else note(S, `${o > 1 ? RIVALS[o].name : 'The locals'} threw ${S.name} off ${R.st}.`, o);
  S.best = Math.max(S.best, held(S).length); if (ext.fought) ext.fought(S, R); return R; }
export function siegeWon(S, tiles, op) { if (!S.ops?.includes(op) || S.own[op.i] !== op.o || op.i === S.home) return 'That siege is over'; const R = battleInfo(S, tiles, op.i, op.u, 'siege', guard(S, tiles, op.i), op.o); Object.assign(R, { win: true, partial: false, waves: C.waves, log: [], lost: {}, hurt: {}, reserve: { ...S.units } }); return settleRaid(S, tiles, R, C.siege.loot); }
export function attack(S, tiles, i, send, plan, kind = 'take') {
  const R = rollOut(S, tiles, i, send, kind); if (typeof R === 'string') return R; waves(S, R, plan); const rate = R.win ? SET.fight.winLoss * Math.min(C.lossMax, R.d / Math.max(0.01, R.a) + C.lossBase) : SET.fight.loseLoss;
  casualties(S, R, null, rate); return settleRaid(S, tiles, R, kind === 'take' ? R.waves * C.waveLoot : 1); }
export function raided(S, tiles, R, live = {}) {
  if (!R || typeof R !== 'object') return 'No attack to finish'; if (R.done) return R; if (R.i === S.home || (S.own[R.i] || 0) !== R.o) return 'That place changed hands'; R.kind ||= 'take'; const take = R.kind === 'take', first = !!(R.first || !S.wins), count = clamp(heads(live.waves ?? (live.win ? waveLimit(R.kind) : 0)), 0, waveLimit(R.kind)), partial = !!(take && count > 0 && count < C.waves && (live.out || live.win)), win = !!(first || live.win || partial); Object.assign(R, { win, partial, waves: win ? Math.max(1, count) : count, log: Array.isArray(live.log) ? live.log : [], live }); casualties(S, R, live); return settleRaid(S, tiles, R, take ? R.waves * C.waveLoot : 1); }

const closest = (S, tiles, i) => { const p = mid(tiles[i]); let b = 0, m = 1e9; for (const o of [2, 3, 4]) for (const k of held(S, o)) { const d = dist(p, mid(tiles[k])); if (d < m) { m = d; b = o; } } return b; };
// ---------- they hit back ----------
export const defence = (S) => Math.round(sum(S, 'guard') * ext.mod(S, 'guard'));
// What counts is how much of a neighbourhood is inside the ring drawn on the map. Half of it inside gets the full guard points.
// A gun always covers its own neighbourhood.
const gunBoost = (S) => 1 + Math.min(P.radarMax, levels(S, 'radar') * P.radar);
export const rangeOf = (S, t) => (B[t]?.range || 0) * (t === 'radar' ? 1 : gunBoost(S));
const spread = new WeakMap(); // about 100 points spread evenly over each neighbourhood
function spots(tile) { let list = spread.get(tile); if (list) return list; const p = tile.p, xs = [], ys = []; for (let k = 0; k < p.length; k += 2) { xs.push(p[k] / 10); ys.push(p[k + 1] / 10); }
  let step, tries = 0; const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), size = Math.sqrt((x1 - x0) * (y1 - y0) / 80);
  do { list = []; step = size / 1.5 ** tries; for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) { let inside = false; for (let a = 0, b = xs.length - 1; a < xs.length; b = a++) if ((ys[a] > y) !== (ys[b] > y) && x < (xs[b] - xs[a]) * (y - ys[a]) / (ys[b] - ys[a]) + xs[a]) inside = !inside; if (inside) list.push(x, y); } } while (list.length < 90 && ++tries < 5);
  if (!list.length) list.push(tile.c[0] / 10, tile.c[1] / 10); spread.set(tile, list); return list; }
export function inRing(tile, p, range) { const list = spots(tile), r = range * range; let n = 0; for (let k = 0; k < list.length; k += 2) { const x = list[k] - p.x, y = list[k + 1] - p.y; if (x * x + y * y <= r) n++; } return n * 2 / list.length; }
const falloff = (tile, p, range) => P.floor + (1 - P.floor) * Math.min(1, inRing(tile, p, range) / P.half);
export function reachAt(S, t, p, i) { if (!p || p.z < 0 || !B[t]?.guard) return 0; if (t === 'wall' || +p.z === +i) return 1; if (!land[i] || !land[p.z]?.g?.[p.g]) return 0; return falloff(land[i], rect(t, p), rangeOf(S, t)); }
const turf = (S) => held(S).filter((i) => i !== S.home);
// Work out the gun positions once when comparing several neighbourhoods.
function guardMap(S) { const boost = gunBoost(S), mod = ext.mod(S, 'guard'), guns = []; let wall = 0; for (const q of S.b) { const b = B[q.t]; if (!b?.guard || !q.l || q.z < 0) continue; const v = b.guard * q.l; if (q.t === 'wall') wall += v; else guns.push({ z: q.z, v, p: land[q.z]?.g?.[q.g] ? rect(q.t, q) : null, r: b.range * (q.t === 'radar' ? 1 : boost) }); }
  return (i) => { let v = wall; for (const g of guns) v += g.v * (+g.z === +i ? 1 : land[i] && g.p ? falloff(land[i], g.p, g.r) : 0); return Math.round(v * mod); }; }
export const coverOn = (S, i) => guardMap(S)(i);
export function covers(S, t, p) { const full = [], part = []; for (const i of turf(S)) { const v = reachAt(S, t, p, i); if (v >= 1) full.push(i); else if (v > P.floor) part.push(i); } return { full, part }; }
export function weakest(S) { const mine = turf(S); if (!mine.length) return null; const points = guardMap(S); let best = null, low = Infinity; for (const i of mine) { const v = points(i); if (v < low) { low = v; best = i; } } return best; }
// what a town with an HQ this big should have in guns: rivals come sized for that, so guns left behind get robbed
const par = (l) => Object.values(B).reduce((a, b) => a + (b.guard || 0) * (b.num[l - 1] || 0) * l * 0.7, 0) * late(l);
// Hits, guards and gun cover are all measured against a full crew at your HQ level, so your crew always matters.
const parCrew = (l) => beds(l) * (1 + 0.063 * (l - 1)) * late(l);
export function cover(S, i) { const l = Math.max(1, hq(S)), base = parCrew(l) * C.base, normal = Math.max(1, par(l)), value = (v) => base * Math.min(C.coverMax, v / normal); if (i != null) return value(coverOn(S, i)); const mine = turf(S); if (!mine.length) return value(defence(S)); const points = guardMap(S); return mine.reduce((a, j) => a + value(points(j)), 0) / mine.length; }
export function hitForce(S, o, roll = 1) { const v = Math.max(W.hitBase, parCrew(Math.max(1, hq(S))) * (C.hit + Math.min(C.hitCap, held(S).length) * C.hitLand)) * (W.force + (1 - W.force) * ext.muscle(S, o)); return budget(v * (RIVALS[o]?.k || 1) * roll * rivalPace(S), mixOf(S, o)); }
export function canHit(S, o) { const n = held(S).length - 1, cap = Math.max(1, Math.floor(n * SET.turf.lossCap)) + (ext.pact(S)?.on === 1 ? 1 : 0); return o > 1 && S.wins >= W.firstHit && n > 0 && !S.hits.length && !ext.quiet(S, o) && S.shield <= S.clock && held(S, o).length > 0 && S.lost.filter((t) => t > S.clock - W.day).length < cap; }
export function startHit(S, tiles, o, sure) { // one contested block at a time, never home, never past the daily cap, never under the shield
  S.lost = S.lost.filter((t) => t > S.clock - W.day); if (!canHit(S, o)) return null; const mine = held(S).filter((i) => i !== S.home);
  const from = held(S, o).map((k) => mid(tiles[k])), points = guardMap(S), normal = Math.max(1, defence(S)), reachOf = (k) => Math.min(...from.map((p) => dist(p, mid(tiles[k])))) * (0.25 + 0.75 * gripOf(S, k) / W.grip) * (1 + .2 * points(k) / normal), i = mine.map((k) => [reachOf(k), k]).sort((a, b) => a[0] - b[0])[0][1], K = ['gate', 'trap', 'spread'];
  const h = { i, o, u: hitForce(S, o, W.hitRoll[0] + rng(S) * (W.hitRoll[1] - W.hitRoll[0])), way: K[Math.floor(rng(S) * K.length)], from: origin(S, i, o, tiles), arrive: S.clock + (S.test ? C.arriveTest : C.arrive), end: S.clock + SET.turf.window, st: tiles[i].name }; S.hits.push(h); note(S, `${RIVALS[o].name} is heading for ${h.st}. You have 24 hours to answer.`, o); return h; }
const validHit = (S, h) => !!(h && +h.i !== S.home && S.own[h.i] === 1 && h.o > 1 && RIVALS[h.o] && held(S, h.o).length && S.hits?.includes(h));
export function defending(S, h, plan, send, auto, live = false) { const sent = limited(auto ? {} : send, S.units), g = guardOf(S, h.i), u = { ...sent }; u[g.k] += g.n; const automatic = !live && !!(auto || plan), a = force(S, u, h.u) * strength(S) + cover(S, h.i) * (auto ? C.unattended : 1), d = power(h.u, u) * (automatic ? 1 - trapCutOf(S, h.i, h.u) : 1); return { kind: 'defend', defend: true, auto, i: h.i, o: h.o, plan, stance: h.way, a, d, sent, reserve: reserves(S.units, sent), guard: h.u, garrison: g, st: h.st, loot: null, grip: gripOf(S, h.i), fell: false, robbed: null, tech: { ...S.tech }, traps: readyTraps(S, h.i) }; }
export function answer(S, h, plan, send) {
  if (!validHit(S, h)) { S.hits = (S.hits || []).filter((q) => q !== h); return null; }
  const R = defending(S, h, plan, send, !plan); waves(S, R, plan); casualties(S, R, null, R.win ? C.defendWin : C.defendLose); return finishHit(S, h, R); }
export function answered(S, tiles, h, live = {}) { if (!validHit(S, h)) return null; if (tiles) use(tiles); const R = defending(S, h, live.plan || null, live.sent ?? S.units, false, true); Object.assign(R, { win: !!live.win, live, waves: clamp(heads(live.waves ?? (live.win ? C.out : 0)), 0, C.waves), log: Array.isArray(live.log) ? live.log : [], ps: planScore(live.plan, h.way), luck: num(live.luck, C.line) }); casualties(S, R, live); return finishHit(S, h, R); }
function finishHit(S, h, R) { const { win } = R; R.done = true;
  if (R.kind === 'defend') R.traps = springTraps(S, h.i).map((q) => q.k);
  S.hits = S.hits.filter((q) => q !== h); S.shield = S.clock + (S.test ? W.shieldTest : win ? SET.turf.shield : W.shield);
  R.loot = null; R.grip = gripOf(S, h.i); R.fell = false; R.robbed = null;
  if (win) { const v = weigh(R.kind === 'cutoff' ? R.guard : h.u); R.loot = { cash: Math.round(v * C.heldCash), mat: Math.round(v * C.heldMat) }; for (const k in R.loot) S.res[k] += R.loot[k]; note(S, R.kind === 'cutoff' ? `${S.name} stopped ${RIVALS[h.o].name} on the road to ${h.st}.` : `${S.name} held ${h.st} against ${RIVALS[h.o].name}.`, 1); }
  else {
    R.grip = hitGrip(S, h.i, W.defence); R.fell = R.grip <= 0; if (!S.test) R.robbed = robbery(S, true);
    const pay = S.w ? (S.w.pay ||= {}) : (S.pay ||= {}); pay[h.o] = S.clock + W.payback;
    if (R.fell) { const owner = held(S, h.o).length < most(S, h.o) ? h.o : 0; occupy(S, h.i, owner, h.o); R.grip = owner ? gripOf(S, h.i) : 0; (S.lost ||= []).push(S.clock); R.moved = rehome(S); }
    note(S, R.fell ? `${S.name} lost ${h.st} to ${RIVALS[h.o].name}.` : `${RIVALS[h.o].name} raided ${h.st}. Grip is down to ${Math.ceil(R.grip)}.`, h.o);
  }
  if (ext.fought) ext.fought(S, R); return R; }
export const holdOdds = (S, h, plan, send) => { if (!h?.u) return 0; const R = defending(S, h, plan, send, !plan); if (!plan) return waveOdds(R.a, R.d, C.line, 'defend'); return Object.keys(STANCE).reduce((a, s) => a + waveOdds(R.a, R.d, planScore(plan, s), 'defend') / 3, 0); };
export function cutOff(S, tiles, h, send) { if (!validHit(S, h)) return 'That hit is over'; if (!(S.clock < h.arrive)) return 'They are already at the gate'; const no = sendWhy(S, send); if (no) return no; const energy = ext.even(S, h.o) ? 0 : fuel(S, tiles, h.i, send); if (!pay(S, { energy })) return 'Not enough oil for the trucks'; const R = battleInfo(S, tiles, h.i, send, 'cutoff', scaled(h.u, C.truck), h.o); return Object.assign(R, { h, from: h.from, hitEnd: h.end, defend: true, auto: false, stance: h.way, guns: 0, ally: null }); }
export function cutDone(S, tiles, R, live = {}) { if (!R || R.kind !== 'cutoff') return 'No interception to finish'; if (R.done) return R; const h = S.hits?.find((q) => q === R.h || (q.i === R.i && q.o === R.o && q.end === R.hitEnd)); if (!validHit(S, h)) return 'That hit is over'; if (tiles) use(tiles); const waves = clamp(heads(live.waves), 0, C.waves); Object.assign(R, { win: !!live.win, waves, log: Array.isArray(live.log) ? live.log : [], live, loot: null, done: true, fell: false, robbed: null, grip: gripOf(S, h.i) }); casualties(S, R, live); if (R.win) return finishHit(S, h, R);
  const beaten = clamp(Math.max(C.truckMin, waves * C.truckWave, num(live.extra) * C.truckWave), C.truckMin, C.truck), target = weigh(h.u) * (1 - beaten), u = scaled(h.u, 1 - beaten); for (const k of [...KINDS].sort((a, b) => U[a].w - U[b].w)) while (u[k] && weigh(u) > target + 1e-7) u[k]--; h.u = u; R.beaten = beaten; note(S, `Their trucks got through. Fewer are coming to ${h.st}.`, h.o); return R; }

// ================= time =================
 // Between clock events rent rises in a straight line. Stop when a block reaches full grip.
function gripEnd(S) { let end = Infinity; for (const i in S.grip || {}) if (S.own[i] === 1) { const g = S.grip[i], rate = growth(S, i); if (!(rate > 0)) continue; const at = g.at + (W.grip - g.v) / rate; if (at > S.clock) end = Math.min(end, at); } return end; }
function trainEnd(S) { const q = S.queue[0]; if (!q || q.t > 1e-7) return; S.units[q.u]++; if (--q.n <= 0) S.queue.shift(); else q.t = U[q.u].secs; }
function rivalMove(S, tiles) { if (ext.turn) { const r = ext.turn(S, tiles); return r?.hit ? startHit(S, tiles, r.hit) : null; } const A = [2, 3, 4].filter((o) => held(S, o).length); if (!A.length) return null; const o = A[Math.floor(rng(S) * A.length)]; if (rng(S) < 0.35 && canHit(S, o)) return startHit(S, tiles, o); const c = held(S, o).flatMap((k) => tiles[k].nb).filter((i) => !S.own[i] && can(tiles[i])); if (c.length && held(S, o).length < most(S, o)) occupy(S, c[Math.floor(rng(S) * c.length)], o); return null; }
export function advance(S, dt, tiles) { use(tiles); mend(S); if (ext.board) ext.board(S, tiles); const end = S.clock + Math.max(0, num(dt)), out = { built: [], learned: [], fights: [], hit: null }; S.spread = num(S.spread, S.clock + (S.test ? W.spreadTest : SET.rival.spread)); fed(S);
  for (;;) {
    const next = ext.next ? ext.next(S, tiles) : Infinity, q = S.queue[0], at = Math.max(S.clock, Math.min(end, ...busy(S).map((b) => b.end), S.study?.end ?? Infinity, S.next || Infinity, ...S.hits.map((h) => h.end), S.spread, ...S.hurt.map((e) => e.at), q ? S.clock + Math.max(0, q.t) : Infinity, gripEnd(S), next)), step = at - S.clock;
    const r = rates(S, tiles), h = hours(S), a = r.cash, b = a + turfPay(S, tiles, at).total - turfPay(S, tiles).total, flow = { a, b, pot: S.pot.cash, hours: h };
    if (step > 0) { for (const k in r) { const rate = k === 'cash' ? (a + b) / 2 : r[k], cap = (k === 'cash' ? b : r[k]) * h; S.pot[k] = Math.max(S.pot[k], Math.min(S.pot[k] + rate * step / H, cap)); } if (!S.test) S.res.food = Math.max(0, S.res.food - Math.max(0, eats(S) - (S.pot.food >= r.food * h - 1e-6 ? r.food : 0)) * step / H); if (q) q.t -= step; }
    S.clock = at; const learned = finishStudy(S); if (learned) out.learned.push(learned); if (ext.pass && (step > 0 || next <= at)) ext.pass(S, tiles, step, flow); trainEnd(S); recover(S); fed(S); out.built.push(...settle(S));
    if (S.next && S.next <= S.clock) { S.next = 0; out.hit = startHit(S, tiles, S.angry) || out.hit; }
    for (const h of S.hits.filter((e) => e.end <= S.clock)) { const r = answer(S, h, null); if (r) out.fights.push(r); }
    if (S.spread <= S.clock) { S.spread = S.clock + (S.test ? W.spreadTest : SET.rival.spread) * (0.7 + rng(S) * 0.6); out.hit = rivalMove(S, tiles) || out.hit; }
    if (S.clock >= end) break; }
  return out; }

// ================= what to do next =================
export function tip(S, tiles) { // the one suggested move, always with a reason
  const h = S.hits[0]; if (h) return { k: 'hit', t: 'Defend your turf', s: `${RIVALS[h.o].name} is ${h.arrive > S.clock ? 'heading for' : 'at'} ${h.st}` };
  const has = (t) => count(S, t) > 0, free = S.test || busy(S).length < builders(S);
  if (free) for (const [t, s] of [['yard', 'Makes materials for building'], ['house', 'Rent and room for crew'], ['grain', 'Feeds your crew']]) if (!has(t) && !short(S, price(t, 1))) return { k: 'build', b: t, t: `Build ${t === 'house' ? 'housing' : `a ${B[t].name.toLowerCase()}`}`, s };
  if (free && limit(S, 'lab') && !has('lab') && !short(S, price('lab', 1)) && spot(S, 'lab')) return { k: 'build', b: 'lab', t: 'Build a workshop', s: 'Level up each kind of crew' };
  if (!S.wins && weigh(S.units) >= 5) return { k: 'turf', t: 'Take a neighbourhood', s: 'Your base grows onto it' };
  if (usedBeds(S) < Math.min(room(S), 8)) return { k: 'crew', t: 'Train more crew', s: `${usedBeds(S)} of ${room(S)} beds full` };
  if (free) { const H = S.b.find((q) => q.t === 'hq'), low = S.b.filter((q) => q.t !== 'hq' && !why(S, q)).sort((a, b) => a.l - b.l)[0]; if (!why(S, H) && (!low || low.l >= H.l - 1)) return { k: 'up', id: H.id, t: `Upgrade HQ to level ${H.l + 1}`, s: 'Unlocks new buildings' }; const nw = Object.keys(B).find((t) => B[t].size && count(S, t) < limit(S, t) && !short(S, price(t, 1)) && spot(S, t)); if (nw) return { k: 'build', b: nw, t: `Build ${nw === 'house' ? 'housing' : `another ${B[nw].name.toLowerCase()}`.replace('another', count(S, nw) ? 'another' : 'a')}`, s: B[nw].say }; if (low) return { k: 'up', id: low.id, t: `Upgrade ${B[low.t].name.toLowerCase()}`, s: `To level ${low.l + 1}` }; }
  if (weigh(S.units) >= 6) return { k: 'turf', t: stretched(S) ? 'Raid for loot' : 'Take another neighbourhood', s: stretched(S) ? 'Grow your HQ or run a district to hold more' : `You hold ${held(S).length}. Each one is room to build` };
  return { k: 'wait', t: 'Builders are working', s: 'Collect when you are back' }; }

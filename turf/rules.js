// Home Turf: the base-level rules of Postal Code Wars. Numbers in (brackets) are item numbers in Sawyer's design doc.
// Every seat (you and the computer stand-ins) plays through act(), so a friend can take over a seat later (672).
// No page code in here: the game, the tester and any future server all use this one file.
export const SET = { // every number in one place (592, 673)
  seats: 6, season: 30, newcomer: 5 * 24,                        // one month (636), 5-day shield (640)
  moves: { day: 3, bank: 21, start: 3 },                         // 3 attacks on players a day, saved up for 7 days (641)
  window: 24, calm: 10, blockShield: 8, dayLoss: 0.10, hitsDay: 3,         // 24 h to answer (639), 8 h shield, about 10% a day (396), 3 hits a day on one player (570)
  power: 50, skill: 35, luck: 15, beat: 0.25,                    // strength, smart choice, luck (211). The better pick shifts 25% of the skill part each way
  leads: ['enf', 'sab', 'law', 'sec'],                           // each beats the next one (601)
  crew: { base: 24, bed: 8, truck: 40, heal: 12, min: 5, win: 0.16, lose: 0.4 }, // at most 40 to a fight (87), all of them heal
  guard: { base: 13, level: 5, watch: 0.05, plan: 0.10, away: 2, dig: 1.3 }, // dig = a crew that broke in and is holding on
  far: { near: 500, end: 5200, low: 0.55, yard: 0.035 },         // farther = weaker, never zero (225, 429)
  boss: { power: 0.25, out: 24, rest: 6 },                       // you go along: +25%, a day out if you lose (284, 643)
  grudge: { power: 0.15, hours: 72 }, under: 0.30,               // payback bonus; bigger players hit harder walls (85)
  pay: { shop: 130, lease: 95, block: 34, grow: 1.32, blockGrow: 0.3 }, start: 1500,
  hold: { bonus: 0.12, extra: 0.02 },                            // hold a whole neighbourhood (237)
  land: { base: 6, floor: 4, extra: 4, thin: 0.7 },                                   // you can hold 6 blocks, plus one for every 2 housing levels (287). Up to 4 more if you are around to defend them: gangs come for those every day. Nobody can hit a player holding 4 or fewer (222)
  stretch: { from: 8, k: 0.93, guard: 0.012 },                   // land past 8 blocks pays less and less (81)
  bank: { base: 26, hour: 5 },                                   // hours of earnings that wait for you
  time: [0, 0.05, 0.5, 2, 6, 14, 26, 40, 56, 72, 96], queue: 2,   // real hours per level (408)
  cost: { grow: 2.35 }, blockMax: 5, blockCost: 700, blockCostGrow: 2.3, blockTime: 1,
  scout: 0.6, scoutFor: 24,                                      // paid snapshot, priced off the target's income (449)
  win: { cash: 200, inc: 0.5, full: 4, half: 8, rob: 1.6, player: 2.5 },                          // the first wins of a day pay full, then half, then a quarter (180)
  jobs: { day: 3, max: 9, cash: 320 },                           // three a day, they save up (618, 453)
  deal: { days: 7, truces: 2, trades: 2, trade: 0.08, rat: 7, fine: 0.10, sweet: 0.10 }, // (330 to 333)
  away: { days: 14, min: 24, pay: 0.5 },                         // rotation mode (397)
  gangs: { hide: 2, over: 1, hit: 17, grow: 0.9 }, // each gang has 2 hideouts: rob them any time, nobody can keep them.                      // the gangs only come for players holding more blocks than they have room for
};
export const LEAD = {
  enf: { name: 'Enforcers', beats: 'sab', say: 'They kick the door in.' }, sab: { name: 'Saboteurs', beats: 'law', say: 'They cut the power first.' },
  law: { name: 'Lawyers', beats: 'sec', say: 'They show up with papers.' }, sec: { name: 'Security', beats: 'enf', say: 'They hold the line.' },
};
export const B = { // home buildings (260). Names follow the small-town ladder (414)
  house: { name: 'Housing', cost: 500, ladder: ['Trailer', 'Bungalow', 'Walk-up', 'House on the hill'], say: 'Room for 8 more crew, and every second level lets you hold one more block.' },
  shop: { name: 'Shop', cost: 400, ladder: ['Corner store', 'Diner', 'Pub', 'Main Street block'], say: 'Makes cash all day.' },
  lease: { name: 'Oil lease', cost: 450, ladder: ['One pumpjack', 'Small battery', 'Heavy oil pad', 'Big producer'], say: 'Lloyd heavy oil. Makes cash all day.' },
  gym: { name: 'Gym', cost: 650, ladder: ['Garage weights', 'Boxing club', 'Training hall', 'Fight factory'], say: 'Your crew hits harder.' },
  watch: { name: 'Watch post', cost: 550, ladder: ['Porch light', 'Cameras', 'Watchtower', 'Command post'], say: 'The guards on every block you hold get stronger.' },
  yard: { name: 'Truck yard', cost: 550, ladder: ['Two pickups', 'Fuel stop', 'Dispatch yard', 'Freight depot'], say: 'Distance weakens your crew less. Opens outposts.' },
  safe: { name: 'Safe', cost: 350, ladder: ['Shoebox', 'Floor safe', 'Strongroom', 'Bank vault'], say: 'Holds more hours of earnings while you are away.' },
};
export const KINDS = Object.keys(B);
export const GANGS = { g1: { name: 'Border Kings', lead: 'enf' }, g2: { name: 'Yellowhead Haulers', lead: 'sec' }, g3: { name: 'Northside Crew', lead: 'sab' }, g4: { name: 'Meridian Group', lead: 'law' } }; // made up (242)
export const STAND = [ // the computer players in the friend seats: how often they check in, how hard they hit, how well they keep a deal (587)
  { name: 'Dozer', style: 'Warlord', visits: 3, push: 0.9, loyal: 0.6, love: 'gym' }, { name: 'Nikki', style: 'Schemer', visits: 3, push: 0.6, loyal: 0.45, love: 'shop' },
  { name: 'Duke', style: 'Builder', visits: 1, push: 0.35, loyal: 0.9, love: 'lease' }, { name: 'Moose', style: 'Five minutes a day', visits: 1, push: 0.5, loyal: 0.95, love: 'house' },
  { name: 'Tasha', style: 'Night shift', visits: 2, push: 0.65, loyal: 0.75, love: 'watch' },
];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), round = Math.round;
export const rng = (s) => { let t = (s.seed = (s.seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (s, L) => L[Math.floor(rng(s) * L.length)];

// ---------- the map: 86 real blocks. use() gets { ids, at:{id:[x,y]}, size:{id:'small'|'medium'|'large'}, sec:{id:n}, name:{id:''}, secName:[] } ----------
let M = null, groups = {};
export function use(map) { M = map; groups = {}; for (const i of M.ids) (groups[M.sec[i]] ||= []).push(i); for (const k in groups) if (groups[k].length < 2) delete groups[k]; }
export const map = () => M, group = (i) => groups[M.sec[i]] || null;
export const apart = (a, b) => Math.hypot(M.at[a][0] - M.at[b][0], M.at[a][1] - M.at[b][1]);
const SIZE = { small: 0.8, medium: 1, large: 1.3 };

// ---------- reading the state ----------
export const isGang = (o) => typeof o === 'string';
export const seat = (s, n) => s.seats[n];
export const landOf = (s, n) => M.ids.filter((i) => s.own[i] === n);
export const who = (s, o) => (isGang(o) ? GANGS[o].name : s.seats[o].name);
export const day = (s) => Math.floor(s.t / 24) + 1;
export const beds = (p) => SET.crew.base + SET.crew.bed * (p.b.house - 1);
export const landMax = (p) => SET.land.base + Math.floor(p.b.house / 2);
export const spare = (s, n, not) => landOf(s, n).filter((i) => i !== s.seats[n].home && i !== not && !s.wars.some((w) => w.i === i)).sort((a, b) => blockPay(s, a) - blockPay(s, b) || a - b)[0]; // the block you let go when you are full
export const over = (s, n) => Math.max(0, landOf(s, n).length - landMax(s.seats[n]));
export const full = (s, n) => over(s, n) >= SET.land.extra;
export const might = (p) => 1 + 0.05 * (p.b.gym - 1);
export const bases = (s, n) => [s.seats[n].home, ...s.seats[n].posts];
export function reachOf(s, n, i) { // 1 beside a base, down to 0.55 across town
  const d = Math.min(...bases(s, n).map((b) => apart(b, i))), F = SET.far; return 1 - (1 - F.low) * clamp((d - F.near) / (F.end - F.near), 0, 1) * (1 - F.yard * (s.seats[n].b.yard - 1));
}
export const postMax = (p) => (p.b.yard >= 7 ? 3 : p.b.yard >= 5 ? 2 : p.b.yard >= 3 ? 1 : 0);
export function guards(s, i) { // how strong a block's own guards are: automatic, nobody has to be online (228)
  const o = s.own[i], b = s.blk[i], G = SET.guard; if (isGang(o)) return b.g;
  const p = s.seats[o], n = landOf(s, o).length, thin = Math.max(0.75, 1 - SET.stretch.guard * Math.max(0, n - SET.stretch.from));
  return (G.base + G.level * (b.l - 1)) * SIZE[M.size[i]] ** 0.5 * (1 + G.watch * (p.b.watch - 1)) * (0.4 + 0.6 * reachOf(s, o, i)) * thin * (over(s, o) ? SET.land.thin : 1) * (p.plan === 'mix' ? 1 : 1 + G.plan) * (isAway(s, o) ? G.away : 1);
}
export const isAway = (s, n) => s.seats[n].away > s.t;
export const blockPay = (s, i) => SET.pay.block * SIZE[M.size[i]] * (1 + SET.pay.blockGrow * (s.blk[i].l - 1));
export const holds = (s, n, i) => { const g = group(i); return g && g.every((k) => s.own[k] === n) ? g : null; };
export function income(s, n) { // cash an hour, with the parts, so the screen can explain it
  const p = s.seats[n], P = SET.pay, home = P.shop * P.grow ** (p.b.shop - 1) + P.lease * P.grow ** (p.b.lease - 1) - (P.shop + P.lease) * 0.45;
  const L = landOf(s, n).filter((i) => i !== p.home).map((i) => { const g = holds(s, n, i); return blockPay(s, i) * (1 + (g ? SET.hold.bonus + SET.hold.extra * g.length : 0)); }).sort((a, b) => b - a);
  const land = L.reduce((a, v, k) => a + v * (k < SET.stretch.from ? 1 : SET.stretch.k ** (k - SET.stretch.from + 1)), 0);
  const trade = 1 + SET.deal.trade * p.deals.filter((d) => d.k === 'trade').length, away = isAway(s, n) ? SET.away.pay : 1;
  return { home, land, trade, away, total: (home + land) * trade * away };
}
export const bankHours = (p) => SET.bank.base + SET.bank.hour * (p.b.safe - 1);
export const cost = (t, l) => round(B[t].cost * SET.cost.grow ** (l - 1) / 10) * 10; // from level l to l + 1
export const blockCost = (s, i) => round(SET.blockCost * SIZE[M.size[i]] * SET.blockCostGrow ** (s.blk[i].l - 1) / 10) * 10;
export const nameOf = (t, l) => B[t].ladder[l >= 10 ? 3 : l >= 7 ? 2 : l >= 4 ? 1 : 0];
export const deal = (s, a, b, k) => s.seats[a].deals.find((d) => d.with === b && (!k || d.k === k));
export const pending = (s, n) => s.wars.filter((w) => w.from === n);
export const newcomer = (s, n) => s.seats[n].shield > s.t;
export const grudge = (s, a, b) => !isGang(b) && (s.seats[a].grudge[b] || 0) > s.t;
export const bossIn = (s, n) => s.seats[n].boss <= s.t;
export const convoy = (s, n) => Math.min(SET.crew.truck, Math.floor(s.seats[n].crew));

// Why a block can't be hit right now, in plain words. null = go ahead.
export function blocked(s, n, i) {
  const o = s.own[i], p = s.seats[n], b = s.blk[i];
  if (o === n) return 'This block is already yours';
  if (s.over) return 'The month is over';
  if (isAway(s, n)) return 'You are in Away mode';
  if (s.wars.some((w) => w.i === i)) return 'This block is already being fought over';
  if (!isGang(o)) {
    const q = s.seats[o];
    if (q.home === i) return `${q.name}'s home block. Nobody can ever take a home`; // (86, 206)
    if (newcomer(s, o)) return `${q.name} has the new player shield for ${hrs(q.shield - s.t)}`;
    if (deal(s, n, o, 'truce')) return `You have a ceasefire with ${q.name}`;
    if (b.shield > s.t) return `Shielded for ${hrs(b.shield - s.t)}`;
    if (q.hits >= SET.hitsDay) return `${q.name} has been hit enough today. Try tomorrow`;
    if (landOf(s, o).length - pending(s, o).length <= SET.land.floor) return `${q.name} is down to the last few blocks. Those are safe`;
    if (pending(s, o).some((w) => !isGang(w.by))) return `${q.name} is already in a fight`;
    if (q.safe > s.t) return `${q.name} was just in a fight. Safe for ${hrs(q.safe - s.t)}`;
    if (p.moves < 1) return 'No attacks left. You get 3 more tomorrow';
  } else if (b.shield > s.t) return `Shielded for ${hrs(b.shield - s.t)}`;
  if (p.crew < SET.crew.min) return 'Your crew needs to rest first';
  return null;
}
export const hrs = (h) => (h >= 48 ? `${Math.ceil(h / 24)} days` : h >= 1.5 ? `${Math.ceil(h)} hours` : `${Math.max(1, Math.ceil(h * 60))} min`);

// ---------- fights: half strength, a third smart choice, the rest luck (211) ----------
const match = (a, b) => (LEAD[a].beats === b ? 1 : LEAD[b].beats === a ? -1 : 0);
export function force(s, n, i, crew, opt = {}) { // what your crew is worth on that block
  const p = s.seats[n]; return crew * might(p) * reachOf(s, n, i) * (opt.boss ? 1 + SET.boss.power : 1) * (opt.foe != null && grudge(s, n, opt.foe) ? 1 + SET.grudge.power : 1);
}
const under = (s, a, b) => !isGang(b) && landOf(s, a).length > 2 * landOf(s, b).length; // hitting someone half your size
const edge = (A, D, m) => SET.power * (A - D) / Math.max(1, A + D) + SET.skill * SET.beat * 2 * m * 0.857; // points the attacker is ahead before luck (counter = 15 points)
const luck = (d) => { const L = SET.luck, x = clamp(d / L, -1, 1); return x < 0 ? (1 + x) ** 2 / 2 : 1 - (1 - x) ** 2 / 2; }; // two dice, so big upsets are rare
export function chances(A, D, lead, belief) { let p = 0; for (const k in belief) p += belief[k] * luck(edge(A, D, match(lead, k))); return p; }
export function belief(s, n, i) { // what you know about who guards a block: 25% each until you scout or remember
  const o = s.own[i], b = s.blk[i], even = { enf: 0.25, sab: 0.25, law: 0.25, sec: 0.25 }; if (s.seats[n].seen[i] > s.t) return { [b.lead]: 1 };
  const k = isGang(o) ? GANGS[o].lead : s.seats[n].knows[o]; if (!k) return even; const f = isGang(o) ? 0.6 : 0.7, r = {}; for (const q in even) r[q] = q === k ? f : (1 - f) / 3; return r;
}
export function defence(s, n, i) { return guards(s, i) * (under(s, n, s.own[i]) ? 1 + SET.under : 1); }
export function odds(s, n, i, { lead, crew, boss }) { return chances(force(s, n, i, crew, { boss, foe: s.own[i] }), defence(s, n, i), lead, belief(s, n, i)); }
export const warForce = (s, w) => isGang(w.by) ? w.left : SET.guard.dig * w.left * might(s.seats[w.by]) * reachOf(s, w.by, w.i);
export const hintOf = (w) => ({ [w.hint[0]]: 0.5, [w.hint[1]]: 0.5 });
export function answerOdds(s, w, { lead, crew, boss }) { const A = warForce(s, w), D = force(s, w.from, w.i, crew, { boss }); return 1 - w.hint.reduce((a, h) => a + 0.5 * luck(edge(A, D, match(h, lead))), 0); }
export const band = (p) => (p >= 0.8 ? 'Weak' : p >= 0.55 ? 'Even' : p >= 0.3 ? 'Strong' : 'Danger'); // (440)
function fight(s, A, D, la, ld) { // the attacker needs to be ahead; a tie goes to the defender (143)
  const m = match(la, ld), base = edge(A, D, m), a = rng(s), b = rng(s), diff = base + SET.luck * (a - b); return { win: diff > 0, diff, m, A, D, la, ld, luck: SET.luck * (a - b), skill: SET.skill * SET.beat * 2 * m * 0.857 };
}
const hurt = (win, diff) => (win ? SET.crew.win * clamp(1.5 - Math.abs(diff) / 25, 0.4, 1.5) : SET.crew.lose);
const roll = (s, o) => { if (isGang(o)) return rng(s) < 0.6 ? GANGS[o].lead : pick(s, SET.leads.filter((k) => k !== GANGS[o].lead)); const p = s.seats[o]; return p.plan === 'mix' ? pick(s, SET.leads) : p.plan; };

// ---------- starting ----------
const newSeat = (n, name, home, more) => ({ n, name, home, cash: SET.start, pot: 0, crew: SET.crew.base, b: Object.fromEntries(KINDS.map((k) => [k, 1])), q: [], posts: [], plan: 'mix', moves: SET.moves.start, shield: SET.newcomer, away: 0, awayLeft: SET.away.days,
  boss: 0, grudge: {}, seen: {}, knows: {}, deals: [], rat: 0, hits: 0, lost: 0, safe: 0, wins: 0, won: 0, extra: 0, earned: 0, fights: 0, pts: { money: 0, power: 0, talk: 0 }, jobs: [], titles: [], mood: {}, ...more });
export function homes(minLots = 0) { return M.ids.filter((i) => (M.lots[i] || 0) >= minLots); }
export function fresh({ name, home, seed = 1, test = false }) {
  const s = { v: 1, seed, t: 0, month: 1, over: null, own: {}, blk: {}, seats: [], wars: [], news: [], fights: [], jobN: 0, test, hist: [] };
  const spots = [home]; const cand = homes(30);
  while (spots.length < SET.seats) { let best = null, m = -1; for (const c of cand) { if (spots.includes(c)) continue; const d = Math.min(...spots.map((q) => apart(q, c))), v = Math.min(d, 1700) - Math.max(0, apart(home, c) - 3200) * 0.25 + rng(s) * 260; if (v > m) { m = v; best = c; } } spots.push(best); } // spaced apart (434)
  s.seats = spots.map((h, n) => newSeat(n, n ? STAND[n - 1].name : name, h, n ? { bot: n - 1 } : {}));
  settle(s); s.seats.forEach((p) => newJobs(s, p)); return s;
}
function settle(s) { // deal out the land: a home each, computer gangs everywhere else, tougher the farther they sit from any home
  const G = Object.keys(GANGS), mid = G.map((g, k) => M.ids[Math.floor((k + 0.5) / 4 * M.ids.length)]);
  for (const i of M.ids) { const p = s.seats.find((q) => q.home === i); s.own[i] = p ? p.n : G[mid.map((c, k) => [apart(c, i), k]).sort((a, b) => a[0] - b[0])[0][1]]; const d = Math.min(...s.seats.map((q) => apart(q.home, i))); s.blk[i] = { l: 1, g: gangGuard(s, i, d), lead: 'enf', shield: 0 }; s.blk[i].lead = roll(s, s.own[i]); }
  for (const p of s.seats) { const i = M.ids.filter((k) => isGang(s.own[k])).sort((a, b) => apart(p.home, a) - apart(p.home, b))[0]; s.blk[i].g = 5; } // a first block nobody can miss (537)
  for (const g of G) for (const i of M.ids.filter((k) => s.own[k] === g).sort((a, b) => far(s, b) - far(s, a)).slice(0, SET.gangs.hide)) { s.blk[i].hide = true; s.blk[i].g = round(s.blk[i].g * 1.15 + 4); }
}
const far = (s, i) => Math.min(...s.seats.map((q) => apart(q.home, i)));
const gangGuard = (s, i, d) => round((7 + 13 * clamp(d / 1800, 0, 1) + 6 * rng(s)) * SIZE[M.size[i]] ** 0.5);
const say = (s, n, text, more = {}) => { s.news.unshift({ t: s.t, n, text, ...more }); if (s.news.length > 160) s.news.length = 160; };
// n = whose feed it belongs in; -1 = everybody

// ---------- jobs (618): three a day, they wait for you ----------
export const JOBS = {
  grab: ['Win a block from a gang', 1], build: ['Start a build at home', 1], fix: ['Upgrade a block you hold', 1], scout: ['Scout a block', 1], hit: ['Attack another player', 1], deal: ['Offer someone a deal', 1], two: ['Win 2 fights', 2], collect: ['Collect your earnings', 1],
};
function newJobs(s, p) { const L = Object.keys(JOBS); for (let k = 0; k < SET.jobs.day && p.jobs.length < SET.jobs.max; k++) { const open = L.filter((j) => !p.jobs.some((q) => q.k === j && !q.done) && !(newcomer(s, p.n) && j === 'hit')); if (open.length) p.jobs.push({ id: ++s.jobN, k: pick(s, open), n: 0 }); } }
function did(p, k, n = 1) { for (const q of p.jobs) if (q.k === k && !q.done) { q.n += n; if (q.n >= JOBS[k][1]) q.done = true; break; } }
export function prize(s, n, i, rob) { const p = s.seats[n], W = SET.win, k = p.wins < W.full ? 1 : p.wins < W.half ? 0.5 : 0.25; return round((W.cash + W.inc * income(s, n).total) * (isGang(s.own[i]) ? (rob ? W.rob : 1) : W.player) * k / 10) * 10; }
const gain = (p, c) => { p.cash += c; p.earned += c; p.extra += c; };
export const jobPay = (s, n) => round((SET.jobs.cash + income(s, n).total * 0.8) / 10) * 10;

// ---------- everything a player can do. Returns { ok } or { no: 'why not' } ----------
export function act(s, n, a) {
  const p = s.seats[n], no = (t) => ({ no: t }), pay = (c) => { if (s.test && n === 0) return true; if (p.cash < c) return false; p.cash -= c; return true; };
  if (!p || !DO[a.t]) return no('Unknown move'); return DO[a.t](s, p, a, no, pay);
}
const DO = {
  collect(s, p) { const got = p.pot; p.cash += got; p.earned += got; p.pot = 0; if (got > 0) did(p, 'collect'); return { ok: true, got }; },
  build(s, p, a, no, pay) {
    if (!B[a.k]) return no('Unknown building'); const l = p.b[a.k] + p.q.filter((q) => q.k === a.k).length; if (l >= 10) return no('Top level');
    if (p.q.length >= SET.queue) return no('Your builders are busy. Two jobs can wait in line'); if (!pay(cost(a.k, l))) return no('Not enough cash');
    p.q.push({ k: a.k, l: l + 1, from: null, end: null }); did(p, 'build'); start(s, p); return { ok: true };
  },
  fix(s, p, a, no, pay) { const b = s.blk[a.i]; if (s.own[a.i] !== p.n || a.i === p.home) return no('Not your block'); if (b.l >= SET.blockMax) return no('Top level'); if (s.wars.some((w) => w.i === a.i)) return no('This block is being fought over'); if (!pay(blockCost(s, a.i))) return no('Not enough cash'); b.l++; did(p, 'fix'); return { ok: true }; },
  post(s, p, a, no) { if (s.own[a.i] !== p.n || a.i === p.home) return no('Hold the block first'); if (p.posts.includes(a.i)) { p.posts = p.posts.filter((i) => i !== a.i); return { ok: true }; } if (p.posts.length >= postMax(p)) return no(postMax(p) ? 'Your truck yard runs no more outposts' : 'Get the truck yard to level 3 first'); p.posts.push(a.i); return { ok: true }; }, // (423)
  plan(s, p, a, no) { if (a.k !== 'mix' && !LEAD[a.k]) return no('Unknown plan'); p.plan = a.k; for (const i of landOf(s, p.n)) s.blk[i].lead = roll(s, p.n); for (const q of s.seats) delete q.knows[p.n]; return { ok: true }; }, // the plan that fights while you are away (212)
  scout(s, p, a, no, pay) { const o = s.own[a.i]; if (o === p.n) return no('Your own block'); if (p.seen[a.i] > s.t) return no('Already scouted'); const c = scoutCost(s, p.n, a.i); if (!pay(c)) return no('Not enough cash'); p.seen[a.i] = s.t + SET.scoutFor; did(p, 'scout'); if (!isGang(o) && rng(s) < 0.35) say(s, o, `Someone has been watching ${M.name[a.i]}.`, { k: 'eye', i: a.i }); return { ok: true, lead: s.blk[a.i].lead }; }, // (445, 446)
  hit(s, p, a, no) {
    const why = blocked(s, p.n, a.i); if (why) return no(why); if (!LEAD[a.lead]) return no('Pick who leads'); const crew = Math.floor(clamp(a.crew || 0, 0, convoy(s, p.n))); if (crew < SET.crew.min) return no('Send at least 5'); if (a.boss && !bossIn(s, p.n)) return no('You are still recovering'); if (s.blk[a.i].hide) a.rob = true;
    const i = a.i, o = s.own[i], b = s.blk[i], A = force(s, p.n, i, crew, { boss: a.boss, foe: o }), D = defence(s, p.n, i), r = fight(s, A, D, a.lead, b.lead), gone = crew * hurt(r.win, r.diff);
    const f = { id: s.fights.length ? s.fights[0].id + 1 : 1, t: s.t, i, by: p.n, vs: o, crew, boss: !!a.boss, hurt: round(gone), ...r, kind: isGang(o) ? 'grab' : 'hit' }; s.fights.unshift(f); if (s.fights.length > 60) s.fights.length = 60;
    p.fights++; if (a.boss) p.boss = s.t + (r.win ? SET.boss.rest : SET.boss.out); delete p.seen[i];
    if (isGang(o)) {
      p.crew -= gone; if (r.win) { p.won++; f.rob = !!a.rob; f.cash = prize(s, p.n, i, a.rob); p.wins++; gain(p, f.cash); if (a.rob) { b.shield = s.t + SET.blockShield; b.lead = roll(s, o); } else f.let = claim(s, i, p.n); did(p, 'grab'); did(p, 'two'); } else { b.lead = roll(s, o); b.g = Math.max(5, round(b.g * 0.93)); }
      return { ok: true, fight: f };
    }
    const q = s.seats[o]; p.moves--; q.hits++; p.shield = Math.min(p.shield, s.t); did(p, 'hit'); if (q.plan !== 'mix') p.knows[o] = b.lead; q.mood[p.n] = (q.mood[p.n] || 0) - 2; f.under = under(s, p.n, o);
    if (r.win) { // contested: the owner gets a day to fight back before it changes hands (425, 447)
      p.won++; const left = crew - gone, hold = LEAD[a.hold] ? a.hold : pick(s, SET.leads), other = pick(s, SET.leads.filter((k) => k !== hold)); p.crew -= crew; f.cash = prize(s, p.n, i); p.wins++; gain(p, f.cash); s.wars.push({ i, by: p.n, from: o, at: s.t, end: s.t + SET.window, left, lead: hold, hint: rng(s) < 0.5 ? [hold, other] : [other, hold], f: f.id }); did(p, 'two');
      say(s, o, `${p.name} broke through at ${M.name[i]}. You have 24 hours to fight back.`, { k: 'war', i, f: f.id });
    } else { p.crew -= gone; q.won++; b.shield = s.t + SET.blockShield; b.lead = roll(s, o); say(s, o, `Your guards beat ${p.name} at ${M.name[i]}.`, { k: 'held', i, f: f.id }); }
    return { ok: true, fight: f };
  },
  hold(s, p, a, no) { const w = s.wars.find((q) => q.i === a.i && q.by === p.n); if (!w || !LEAD[a.lead]) return no('Nothing to hold'); w.lead = a.lead; const other = pick(s, SET.leads.filter((k) => k !== a.lead)); w.hint = rng(s) < 0.5 ? [a.lead, other] : [other, a.lead]; return { ok: true }; }, // who stays to hold it
  answer(s, p, a, no) { // fight back: settled on the spot (447)
    const w = s.wars.find((q) => q.i === a.i && q.from === p.n); if (!w) return no('Nothing to answer here'); if (!LEAD[a.lead]) return no('Pick who leads'); const crew = Math.floor(clamp(a.crew || 0, 0, convoy(s, p.n))); if (crew < SET.crew.min) return no('Send at least 5'); if (a.boss && !bossIn(s, p.n)) return no('You are still recovering');
    const A = warForce(s, w), D = force(s, p.n, w.i, crew, { boss: a.boss }), r = fight(s, A, D, w.lead, a.lead), gone = crew * hurt(!r.win, r.diff), q = isGang(w.by) ? null : s.seats[w.by]; p.crew -= gone; if (a.boss) p.boss = s.t + (r.win ? SET.boss.out : SET.boss.rest); p.fights++;
    const f = { id: s.fights[0].id + 1, t: s.t, i: w.i, by: w.by, vs: p.n, crew, boss: !!a.boss, hurt: round(gone), ...r, kind: 'answer' }; s.fights.unshift(f); if (s.fights.length > 60) s.fights.length = 60;
    if (r.win) { end(s, w, true, f.id); } else { p.won++; did(p, 'two'); end(s, w, false, f.id); if (q) q.crew = Math.max(0, q.crew - w.left * SET.crew.lose); } return { ok: true, fight: f };
  },
  leave(s, p, a, no) { if (s.own[a.i] !== p.n || a.i === p.home) return no('Not your block'); if (s.wars.some((w) => w.i === a.i)) return no('This block is being fought over'); take(s, a.i, Object.keys(GANGS)[a.i % 4]); return { ok: true }; },
  drop(s, p, a, no) { const w = s.wars.find((q) => q.i === a.i && q.from === p.n); if (!w) return no('Nothing to answer here'); end(s, w, true); return { ok: true }; },
  deal(s, p, a, no, pay) { // formal offers; the game keeps both sides to them (330, 336)
    const q = s.seats[a.with], D = SET.deal; if (!q || q === p) return no('Pick a player'); if (!['truce', 'trade'].includes(a.k)) return no('Unknown deal'); if (s.over) return no('The month is over'); if (deal(s, p.n, q.n, a.k)) return no('You already have that deal'); if (p.rat > s.t) return no(`Nobody deals with a Rat. ${hrs(p.rat - s.t)} left`); if (q.rat > s.t) return no(`${q.name} is tagged a Rat`);
    const max = a.k === 'truce' ? D.truces : D.trades; for (const z of [p, q]) if (z.deals.filter((d) => d.k === a.k).length >= max) return no(z === p ? `You can keep ${max} of those at a time` : `${q.name} has all the deals they can keep`);
    if ((p.asked?.[q.n] || 0) > s.t) return no(`${q.name} already said no today`); const c = a.sweet ? sweetCost(s, p.n) : 0; if (c && p.cash < c && !(s.test && !p.n)) return no('Not enough cash');
    did(p, 'deal'); const yes = q.bot != null ? likes(s, q, p, a.k, !!a.sweet) > rng(s) : false; if (!yes) { (p.asked ||= {})[q.n] = s.t + 20; return { ok: true, yes: false }; }
    if (c) { pay(c); q.cash += c; } for (const [x, y] of [[p, q], [q, p]]) x.deals.push({ k: a.k, with: y.n, end: s.t + D.days * 24 }); say(s, -1, `${p.name} and ${q.name} signed a ${a.k === 'truce' ? 'ceasefire' : 'trade deal'}.`, { k: 'deal' }); return { ok: true, yes: true };
  },
  snap(s, p, a, no) { const d = deal(s, p.n, a.with, a.k); if (!d) return no('No such deal'); const q = s.seats[a.with]; for (const [x, y] of [[p, q], [q, p]]) x.deals = x.deals.filter((e) => !(e.with === y.n && e.k === a.k)); const fine = round(p.cash * SET.deal.fine); p.cash -= fine; p.rat = s.t + SET.deal.rat * 24; for (const z of s.seats) if (z !== p) z.mood[p.n] = (z.mood[p.n] || 0) - (z === q ? 4 : 1); say(s, -1, `${p.name} broke a deal with ${q.name}. Tagged a Rat for 7 days.`, { k: 'rat' }); return { ok: true, fine }; }, // (331, 332)
  job(s, p, a, no) { const j = p.jobs.find((q) => q.id === a.id); if (!j || !j.done) return no('Not done yet'); const c = jobPay(s, p.n); gain(p, c); p.jobs = p.jobs.filter((q) => q !== j); return { ok: true, got: c }; },
  away(s, p, a, no) { if (a.off) { if (p.awayMin > s.t) return no(`You can come back in ${hrs(p.awayMin - s.t)}`); p.awayLeft += Math.floor((p.away - s.t) / 24); p.away = 0; return { ok: true }; } const d = clamp(Math.floor(a.days || 0), 1, 14); if (d > p.awayLeft) return no(`${p.awayLeft} away days left this month`); if (s.wars.some((w) => w.by === p.n)) return no('Finish your fight first'); p.away = s.t + d * 24; p.awayMin = s.t + SET.away.min; p.awayLeft -= d; return { ok: true }; }, // (397)
};
export const scoutCost = (s, n, i) => { const o = s.own[i]; return round((isGang(o) ? 60 + s.blk[i].g * 4 : Math.max(120, income(s, o).total * SET.scout)) / 10) * 10; };
export const sweetCost = (s, n) => round(Math.max(300, income(s, n).total * 24 * SET.deal.sweet) / 10) * 10; // capped share of a day's income (333)
export function likes(s, q, p, k, sweet) { const T = STAND[q.bot], m = (q.mood[p.n] || 0), big = landOf(s, p.n).length - landOf(s, q.n).length; return clamp((k === 'trade' ? 0.62 : 0.42 - T.push * 0.25 + clamp(big, -4, 6) * 0.03) + m * 0.08 + (sweet ? 0.3 : 0) + (T.loyal - 0.6) * 0.2, 0.03, 0.96); }
function start(s, p) { const q = p.q[0]; if (q && q.end == null) { q.from = s.t; q.end = s.t + (s.test && !p.n ? 0.001 : SET.time[q.l]); } }
function take(s, i, n) { const old = s.own[i], b = s.blk[i]; s.own[i] = n; if (!isGang(old)) { const p = s.seats[old]; p.posts = p.posts.filter((k) => k !== i); b.l = Math.max(1, b.l - 1); } else b.l = 1; if (isGang(n)) { const d = Math.min(...s.seats.map((q) => apart(q.home, i))); b.g = gangGuard(s, i, d); } b.lead = roll(s, n); b.shield = s.t + SET.blockShield; }
function claim(s, i, n) { let gone = null; if (full(s, n)) { gone = spare(s, n, i); if (gone != null) take(s, gone, Object.keys(GANGS)[gone % 4]); } take(s, i, n); return gone; } // full up: the poorest block goes back to a gang
function end(s, w, flips, f) { // a contested block is settled
  s.wars = s.wars.filter((q) => q !== w); const A = s.seats[w.by], D = s.seats[w.from], N = M.name[w.i]; if (!isGang(w.by)) A.crew = Math.min(beds(A), A.crew + w.left);
  const by = isGang(w.by) ? `the ${GANGS[w.by].name}` : A.name, By = by[0].toUpperCase() + by.slice(1);
  if (flips && isGang(w.by) && (D.safe > s.t || pending(s, w.from).length)) { s.blk[w.i].shield = s.t + SET.blockShield; say(s, w.from, `${By} gave up on ${N} and moved on.`, { k: 'held', i: w.i, f }); return; } // never more than the daily loss (396)
  if (flips) { const gone = isGang(w.by) ? (take(s, w.i, w.by), null) : claim(s, w.i, w.by); if (gone != null) say(s, w.by, `You are full, so ${M.name[gone]} went back to the gangs.`, { k: 'let', i: gone }); D.lost++; D.safe = s.t + 24 / Math.max(1, (landOf(s, w.from).length + 1) * SET.dayLoss); if (!isGang(w.by)) { D.grudge[w.by] = s.t + SET.grudge.hours; } for (const k of M.nb[w.i] || []) if (s.own[k] === w.from) s.blk[k].shield = Math.max(s.blk[k].shield, s.t + SET.blockShield); say(s, w.from, `${By} took ${N}. The blocks around it are shielded for 8 hours.`, { k: 'lost', i: w.i, f }); if (!isGang(w.by)) say(s, w.by, `${N} is yours. ${D.name} lost it.`, { k: 'won', i: w.i, f }); }
  else { s.blk[w.i].shield = s.t + SET.blockShield; if (!isGang(w.by)) D.safe = Math.max(D.safe, s.t + SET.calm); s.blk[w.i].lead = roll(s, w.from); say(s, w.from, `You threw ${by} out of ${N}.`, { k: 'held', i: w.i, f }); if (!isGang(w.by)) say(s, w.by, `${D.name} fought back and kept ${N}.`, { k: 'fail', i: w.i, f }); }
}

// ---------- time ----------
export function advance(s, to) { // runs the town up to hour `to`; the same result however often it is called
  while (s.t < to - 1e-9 && !s.over) {
    let t = Math.min(to, Math.floor(s.t + 1e-9) + 1); for (const p of s.seats) if (p.q[0] && p.q[0].end > s.t) t = Math.min(t, p.q[0].end); for (const w of s.wars) if (w.end > s.t) t = Math.min(t, w.end); flow(s, t - s.t); s.t = t;
    for (const p of s.seats) while (p.q[0] && p.q[0].end <= s.t + 1e-9) { const q = p.q.shift(); p.b[q.k] = q.l; say(s, p.n, `${B[q.k].name} is now level ${q.l}: ${nameOf(q.k, q.l)}.`, { k: 'built' }); start(s, p); }
    for (const w of [...s.wars]) if (w.end <= s.t + 1e-9) end(s, w, true);
    const h = Math.round(s.t); if (Math.abs(s.t - h) < 1e-9) { s.t = h; if (h % 24 === 0) dawn(s); if (s.over) break; for (const p of s.seats) if (p.bot != null && visits(s, p, h) && rng(s) > 0.22) play(s, p.n); if (h % 24 === 5) gangs(s); }
  }
  return s;
}
function flow(s, dt) { for (const p of s.seats) { const I = income(s, p.n).total; p.pot = Math.min(p.pot + I * dt, Math.max(p.pot, I * bankHours(p))); const out = s.wars.reduce((a, w) => a + (w.by === p.n ? w.left : 0), 0); p.crew = Math.max(p.crew, Math.min(beds(p) - out, p.crew + beds(p) / SET.crew.heal * dt)); } }
export function shares(s) { // today's standing in the three contests (602): the best gets 10, everyone else their share of it
  const V = s.seats.map((p) => ({ money: income(s, p.n).total * 24 + p.extra, power: landOf(s, p.n).length + 0.5 * Math.min(6, p.won), talk: p.rat > s.t ? 0 : 1 + 2 * p.deals.length + (p.kept || 0) * 0.5 })), top = {}; for (const k of ['money', 'power', 'talk']) top[k] = Math.max(...V.map((v) => v[k])); return V.map((v) => Object.fromEntries(Object.keys(top).map((k) => [k, 10 * v[k] / top[k]])));
}
export const score = (p) => p.pts.money + p.pts.power + p.pts.talk;
export const table = (s) => [...s.seats].sort((a, b) => score(b) - score(a));
function dawn(s) {
  const P = shares(s); s.seats.forEach((p, n) => { for (const k in p.pts) p.pts[k] += P[n][k]; p.moves = Math.min(SET.moves.bank, p.moves + SET.moves.day); p.hits = 0; p.lost = 0; p.won = 0; p.wins = 0; p.extra = 0;
    for (const d of p.deals) if (d.end <= s.t + 1e-9) { p.kept = (p.kept || 0) + 1; if (p.n < d.with) say(s, -1, `${p.name} and ${s.seats[d.with].name} kept their ${d.k === 'truce' ? 'ceasefire' : 'trade deal'} to the end.`, { k: 'deal' }); } p.deals = p.deals.filter((d) => d.end > s.t + 1e-9); for (const o in p.mood) p.mood[o] *= 0.85; newJobs(s, p); });
  s.hist.push(s.seats.map((p) => landOf(s, p.n).length)); if (s.t >= SET.season * 24) finish(s);
}
function finish(s) { // titles for the best of each contest, and one champion (344, 602)
  for (const w of [...s.wars]) end(s, w, false); const T = table(s), best = (k) => [...s.seats].sort((a, b) => b.pts[k] - a.pts[k])[0].n; s.over = { rank: T.map((p) => p.n), champ: T[0].n, baron: best('money'), warlord: best('power'), kingmaker: best('talk') };
  for (const [k, t] of [['champ', 'Champion'], ['baron', 'Baron'], ['warlord', 'Warlord'], ['kingmaker', 'Kingmaker']]) s.seats[s.over[k]].titles.push({ t, month: s.month }); s.over.pts = s.seats.map((p) => ({ ...p.pts }));
}
export function nextMonth(s) { // homes, levels and titles stay; the shared map starts over (81, 465)
  if (!s.over) return s; s.month++; s.t = 0; s.over = null; s.wars = []; s.news = []; s.fights = []; s.hist = [];
  s.seats = s.seats.map((p) => ({ ...newSeat(p.n, p.name, p.home, p.bot != null ? { bot: p.bot } : {}), b: p.b, plan: p.plan, titles: p.titles, cash: round(Math.min(p.cash, SET.start + income(s, p.n).total * 24)), crew: beds(p) })); s.own = {}; settle(s); s.seats.forEach((p) => newJobs(s, p)); return s;
}
function gangs(s) { // the gangs come for whoever holds more than they have room for: once a day, with the usual 24 hours to answer (438)
  for (const p of s.seats) { let left = Math.min(SET.gangs.over, over(s, p.n)); if (newcomer(s, p.n) || p.safe > s.t || pending(s, p.n).length) continue;
    while (left-- > 0) { const T = landOf(s, p.n).filter((i) => i !== p.home && s.blk[i].shield <= s.t && !s.wars.some((w) => w.i === i)).sort((a, b) => guards(s, a) - guards(s, b)), i = T[Math.floor(rng(s) * Math.min(4, T.length))]; if (i == null) break; const g = pick(s, Object.keys(GANGS));
      const A = SET.gangs.hit + SET.gangs.grow * p.b.gym * 2 + rng(s) * 10, r = fight(s, A, guards(s, i), GANGS[g].lead, s.blk[i].lead), f = { id: s.fights.length ? s.fights[0].id + 1 : 1, t: s.t, i, by: g, vs: p.n, crew: 0, hurt: 0, ...r, kind: 'gang' }; s.fights.unshift(f);
      if (r.win) { const lead = roll(s, g), other = pick(s, SET.leads.filter((k) => k !== lead)); s.wars.push({ i, by: g, from: p.n, at: s.t, end: s.t + SET.window, left: A, lead, hint: rng(s) < 0.5 ? [lead, other] : [other, lead], f: f.id }); say(s, p.n, `The ${GANGS[g].name} broke through at ${M.name[i]}. You have 24 hours to fight back.`, { k: 'war', i, f: f.id }); }
      else { s.blk[i].shield = s.t + SET.blockShield; say(s, p.n, `Your guards ran the ${GANGS[g].name} off ${M.name[i]}.`, { k: 'held', i, f: f.id }); } } }
}

// ---------- the stand-ins: they see and do only what a person in that seat could ----------
const HOURS = { 1: [19], 2: [7, 20], 3: [7, 13, 21] };
const visits = (s, p, h) => (HOURS[STAND[p.bot].visits] || HOURS[2]).includes((h + (STAND[p.bot].name === 'Tasha' ? 12 : 0)) % 24);
export function play(s, n, style = STAND[s.seats[n].bot]) { // one check-in
  const p = s.seats[n], go = (a) => act(s, n, a), limit = style.taps || (style.visits > 6 ? 99 : style.visits > 2 ? 12 : 9); let taps = 0; const did2 = (r) => { if (r.ok) taps++; return r.ok; };
  if (isAway(s, n)) { go({ t: 'collect' }); return; } go({ t: 'collect' }); for (const j of p.jobs.filter((q) => q.done)) go({ t: 'job', id: j.id });
  for (const w of pending(s, n)) { let best = null; for (const lead of w.hint.map((h) => SET.leads.find((k) => LEAD[k].beats === h)).concat(w.hint)) { const o = { lead, crew: convoy(s, n), boss: bossIn(s, n) }, v = o.crew >= SET.crew.min ? answerOdds(s, w, o) : 0; if (!best || v > best.v) best = { v, o }; } if (best.v > 0.25) did2(go({ t: 'answer', i: w.i, ...best.o })); }
  const spend = (late) => { // builds first, then the blocks
    const want = KINDS.map((k) => ({ k, l: p.b[k] + p.q.filter((q) => q.k === k).length })).filter((q) => q.l < 10).sort((a, b) => cost(a.k, a.l) * (a.k === style.love ? 0.45 : 1) - cost(b.k, b.l) * (b.k === style.love ? 0.45 : 1)); for (const q of want.slice(0, 3)) if (p.q.length < SET.queue && p.cash >= cost(q.k, q.l)) did2(go({ t: 'build', k: q.k }));
    if (late && p.q.length >= 1) for (const i of landOf(s, n).filter((k) => k !== p.home && s.blk[k].l < SET.blockMax).sort((a, b) => blockCost(s, a) - blockCost(s, b)).slice(0, 4)) if (taps < limit && p.cash > blockCost(s, i) * 1.4) did2(go({ t: 'fix', i }));
  }; spend(); if (p.posts.length < postMax(p)) { const L = landOf(s, n).filter((i) => i !== p.home && !p.posts.includes(i)).map((i) => [Math.min(...bases(s, n).map((b) => apart(b, i))), i]).sort((a, b) => b[0] - a[0])[0]; if (L && L[0] > 900) go({ t: 'post', i: L[1] }); }
  const best = (i) => { let b = null; for (const lead of SET.leads) { const o = { lead, crew: convoy(s, n), boss: bossIn(s, n) }; if (o.crew < SET.crew.min) return null; const v = odds(s, n, i, o); if (!b || v > b.v) b = { v, o }; } return b; };
  for (let k = 0; k < 12 && taps < limit; k++) { // land: the best mix of odds, pay and nearness; players only when it is worth a move
    if (p.crew < Math.min(beds(p), SET.crew.truck) * 0.5) break; const c = []; const mine = landOf(s, n);
    for (const i of M.ids) { if (s.own[i] === n || blocked(s, n, i)) continue; const o = s.own[i], b = best(i); if (!b || b.v < 0.55) continue; const g = group(i), fill = g ? g.filter((q) => s.own[q] === n).length / g.length : 0; let v = b.v * (0.6 + 0.4 * reachOf(s, n, i)) + fill * 0.25 ; const F = full(s, n) || mine.length >= landMax(p) + (style.visits > 6 ? 4 : style.visits > 2 ? 3 : style.visits > 1 ? 1 : 0), low = F ? spare(s, n, i) : null; let rob = false; if ((F && isGang(o)) || s.blk[i].hide) { rob = true; v -= 0.35; } else if (full(s, n) && (low == null || blockPay(s, i) <= blockPay(s, low) * 1.05)) continue; if (!isGang(o)) v += (style.push - 0.7) * 0.5 + (grudge(s, n, o) ? 0.3 : 0) + (p.moves > 9 ? 0.2 : 0) - (newcomer(s, n) ? 1 : 0); c.push({ i, v: v + rng(s) * 0.12, b, rob }); }
    c.sort((a, b) => b.v - a.v); const x = c[0]; if (!x) break; if (x.rob && p.wins >= SET.win.half) break; if (!did2(go({ t: 'hit', i: x.i, ...x.b.o, rob: x.rob }))) break;
  }
  if (rng(s) < 0.35 && !s.over) { const q = pick(s, s.seats.filter((z) => z !== p && z.bot != null)); if (q) go({ t: 'deal', with: q.n, k: rng(s) < 0.5 ? 'trade' : 'truce' }); }
  if (p.bot != null) offer(s, p, style); spend(1); for (const j of p.jobs.filter((q) => q.done)) go({ t: 'job', id: j.id });
}
function offer(s, p, style) { // stand-ins bring deals to the people playing, and now and then they break one (587)
  for (const q of s.seats) if (q.bot == null && q !== p) {
    if (!(q.offers || []).some((o) => o.by === p.n) && (q.offers || []).length < 2 && rng(s) < 0.16 && p.rat <= s.t && q.rat <= s.t) { const k = rng(s) < 0.55 ? 'trade' : 'truce'; if (!deal(s, p.n, q.n, k) && likes(s, p, q, k, false) > 0.35) (q.offers ||= []).push({ by: p.n, k, end: s.t + 48 }); }
    q.offers = (q.offers || []).filter((o) => o.end > s.t); }
  const T = p.deals.find((d) => d.k === 'truce' && d.end - s.t < 100); if (T && rng(s) < (1 - style.loyal) * 0.03) act(s, p.n, { t: 'snap', with: T.with, k: 'truce' });
}
DO.accept = (s, p, a, no) => { const o = (p.offers || []).find((q) => q.by === a.by && q.k === a.k); if (!o) return no('That offer is gone'); const q = s.seats[o.by], max = o.k === 'truce' ? SET.deal.truces : SET.deal.trades; if (p.rat > s.t) return no('Nobody deals with a Rat'); for (const z of [p, q]) if (z.deals.filter((d) => d.k === o.k).length >= max) return no(z === p ? `You can keep ${max} of those at a time` : `${q.name} has all the deals they can keep`); if (deal(s, p.n, q.n, o.k)) return no('You already have that deal'); p.offers = p.offers.filter((z) => z !== o); did(p, 'deal'); for (const [x, y] of [[p, q], [q, p]]) x.deals.push({ k: o.k, with: y.n, end: s.t + SET.deal.days * 24 }); say(s, -1, `${q.name} and ${p.name} signed a ${o.k === 'truce' ? 'ceasefire' : 'trade deal'}.`, { k: 'deal' }); return { ok: true }; };
DO.refuse = (s, p, a) => { p.offers = (p.offers || []).filter((q) => !(q.by === a.by && q.k === a.k)); return { ok: true }; };

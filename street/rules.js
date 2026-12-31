// The rules, with no screen in them. Numbers come from clash.js; the few marked OURS are not in that data.
import { B, COUNT, T } from './clash.js';
export { B, COUNT, T };
export const NAME = { hq: 'Your house', shop: 'Corner store', pump: 'Pumpjack', vault: 'Cash vault', tank: 'Oil tank', yard: 'Camp', barracks: 'Armoury', cannon: 'Cannon', tower: 'Lookout tower', coil: 'Mortar' };
export const SAY = { hq: 'The heart of your street. Every level opens more buildings. If it falls in a raid, that is a star for the other side.', shop: 'Makes cash all the time, even when you are away. Tap it to collect.', pump: 'Pumps oil all the time, even when you are away. Tap it to collect.', vault: 'Lets you hold more cash.', tank: 'Lets you hold more oil.', yard: 'Where your crew hangs out. More room means a bigger crew.', barracks: 'Arms your neighbours. New fighters at levels 2, 3 and 4, and better gear at levels 3 and 5.', cannon: 'Shoots one raider at a time, hard.', tower: 'Shoots a long way.', coil: 'Lobs shells that hurt a whole group. Cannot hit anyone right beside it.' };
export const ORDER = ['shop', 'pump', 'vault', 'tank', 'yard', 'barracks', 'cannon', 'tower', 'coil', 'hq'];
// Locals who took up arms. Each town has its own crew names; the three names follow the armoury: levels 1-2, 3-4, 5 and up.
export const TOWN = { lloyd: { goon: ['Block Watch', 'Home Guard', 'Infantry'], sparky: ['Deer Hunter', 'Marksman', 'Sniper'], ice: ['Farm Truck', 'Armoured Truck', 'Tank'], wb: ['Stump Blaster', 'Seismic Blaster', 'Combat Engineer'], pirate: ['Quad Scout', 'Armed Quad', 'Strike Quad'] } };
export const CREW = { goon: { say: 'Neighbours with shotguns. They go for whatever is closest.', cost: 25, secs: 20, squad: 5, col: '#e23d3d' }, sparky: { say: 'Shoots a rifle from a distance. Goes down easily.', cost: 50, secs: 25, squad: 5, col: '#ff9a2e' }, ice: { say: 'Slow and tough. Soaks up hits and goes for the defences first.', cost: 250, secs: 120, squad: 1, col: '#a8563c', rig: 1 }, wb: { say: 'Carries a powder keg to the nearest fence and blows a hole in it for everyone else. One use each. If there is no fence, any building will do.', cost: 100, secs: 60, squad: 2, col: '#b6e01a' }, pirate: { say: 'The fastest you have. Goes straight for the cash and oil.', cost: 25, secs: 30, squad: 5, col: '#3fae5a', rig: 2 } };
export const tier = (l) => (l >= 5 ? 2 : l >= 3 ? 1 : 0), GEAR = ['Hunting gear', 'Militia gear', 'Army gear'], kit = (l) => (l >= 7 ? 2 : l >= 5 ? 1 : 0), KITS = [1, 5, 7]; // tier goes by house level, kit by armoury level: Clash gives fighters their 2nd level at house 3 and their 3rd at house 5
const UP = { goon: [[45, 9], [54, 12], [65, 15]], sparky: [[22, 8], [26, 10], [29, 13]], ice: [[400, 12], [500, 15], [600, 20]], wb: [[20, 10], [24, 20], [29, 25]], pirate: [[25, 11], [30, 14], [36, 19]] }; // health and damage a second at each, from the wiki
export const HP = (k, g) => UP[k][g][0], HIT = (k, g) => UP[k][g][1];
export const gear = (s) => kit(bar(s)), crewName = (s, k) => TOWN.lloyd[k][gear(s)];
export const RATE = [200, 400, 600, 800, 1000, 1300, 1600, 1900, 2200, 2800], HOLD = [1500, 3000, 6000, 12000, 25000, 45000, 100000, 225000, 450000, 850000], ROOM = [20, 30, 35, 40, 45, 50]; // all checked on the Clash wiki, Dec 31
export const FILL = [1000, 2000, 3000, 5000, 10000, 20000, 30000, 50000, 75000, 100000], HOME = [1000, 2500, 10000, 50000, 100000, 300000]; // what a store or pump holds before it stops, and what your house itself holds
// Fences are Clash's walls: 12 pieces go round one building. How many pieces and which level your house allows, health, and price of one piece
export const WALLS = [0, 25, 50, 75, 100, 125], WTOP = [0, 2, 3, 4, 5, 6], WHP = [100, 200, 400, 800, 1200, 1800], WPAY = [0, 1000, 5000, 10000, 20000, 30000], WNAME = ['Log posts', 'Field stone', 'Concrete blocks', 'Riveted steel', 'Gold plate', 'Purple armour'];
export const hqi = (s) => Math.min(6, hq(s)) - 1, rings = (h) => Math.floor(WALLS[Math.min(6, h) - 1] / 12), fenced = (s) => s.b.filter((b) => b.f).length, wtop = (s) => (s.test ? 6 : WTOP[hqi(s)]);
export function fence(s, b) { if (b.f) return 'It has a fence already.'; if (!s.test) { if (hq(s) < 2) return 'Needs your house at level 2.'; if (fenced(s) >= rings(hq(s))) return hq(s) > 5 ? 'All your fences are up. Take one down to move it.' : 'All your fences are up. Upgrade your house for more.'; } b.f = Array(12).fill(1); return ''; }
export const nextUp = (b, n) => b.f.map((l, i) => [l, i]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).filter((q, i, A) => q[0] === A[0][0]).slice(0, n); // the weakest pieces first
export const fenceCost = (b, n) => nextUp(b, n).reduce((c, [l]) => c + (WPAY[l] || 0), 0);
export function fenceUp(s, b, n) { const L = nextUp(b, n), l = L[0][0]; if (l >= 6) return 'That is the top level.'; if (l >= wtop(s)) return `Needs your house at level ${l + 1}.`; const c = fenceCost(b, n), w = s.cash < c && l >= 4 && s.oil >= c ? 'oil' : 'cash'; if (!s.test && builders(s) < 1) return 'Both builders are busy.'; if (!s.test && s[w] < c) return `You need ${Math.ceil(c - s.cash).toLocaleString()} more cash.`; pay(s, w, c); for (const [, i] of L) b.f[i]++; return ''; }
export const RANGE = { cannon: 9, tower: 10, coil: 11 };
export const fresh = (at) => ({ v: 1, t: at, home: -1, cash: 750, oil: 750, b: [], crew: { goon: 0, sparky: 0, ice: 0, wb: 0, pirate: 0 }, q: [], took: [], beat: {}, step: 0, id: 1, test: false });
export const row = (k, l) => B[k].L[l - 1];
export const hq = (s) => (s.b.find((b) => b.k === 'hq') || { l: 1 }).l;
export const cap = (s, w) => HOME[hqi(s)] + s.b.filter((b) => b.k === (w === 'cash' ? 'vault' : 'tank')).reduce((n, b) => n + (HOLD[b.l - 1] || 0), 0);
const camps = (s) => s.b.filter((b) => b.k === 'yard').reduce((n, b) => n + (ROOM[b.l - 1] || 0), 0);
export const room = (s) => (s.test ? Math.max(camps(s), COUNT[6].yard * ROOM[5]) : camps(s)); // testing: room for the biggest crew there is, camp or no camp
export const fullCrew = (l) => { const m = COUNT[Math.min(6, l)].yard * ROOM[Math.min(5, l - 1)], a = { goon: 0, sparky: Math.floor(m * 0.25), ice: Math.max(1, Math.floor((m * 0.3) / 5)), wb: l > 1 ? Math.floor((m * 0.12) / 2) : 0, pirate: Math.floor(m * 0.1) }; a.goon = m - a.sparky - a.ice * 5 - a.wb * 2 - a.pirate; return a; }; // OURS: a full mixed crew for a street of this level
export const used = (s) => Object.keys(s.crew).reduce((n, k) => n + s.crew[k] * T[k].room, 0) + s.q.reduce((n, k) => n + T[k].room, 0);
export const bar = (s) => Math.max(0, ...s.b.filter((b) => b.k === 'barracks').map((b) => b.l));
export const rate = (b) => (b.l ? RATE[b.l - 1] : 0);
export const full = (b) => (b.l ? FILL[b.l - 1] : 0); // then it waits for you
export const count = (s, k) => s.b.filter((b) => b.k === k).length;
export const builders = (s) => 2 - s.b.filter((b) => b.end).length;
const pay = (s, w, n) => { if (s.test) return true; if (s[w] < n) return false; s[w] -= n; return true; };
const add = (s, w, n) => { const g = Math.max(0, Math.min(n, cap(s, w) - s[w])); s[w] += g; return g; };
export function tick(s, now) { // catches up on everything since last time
  const dt = Math.max(0, now - s.t) / 1000;
  for (const b of s.b) { if (b.k === 'shop' || b.k === 'pump') { const from = b.end && !b.l ? 0 : dt; b.got = Math.min(full(b), (b.got || 0) + (rate(b) * from) / 3600); } if (b.end && (b.end <= now || s.test)) { b.l++; b.end = 0; } }
  s.p = (s.p || 0) + dt; while (s.q.length) { const n = s.test ? 0 : CREW[s.q[0]].secs / Math.max(1, count(s, 'barracks')); if (s.p < n) break; s.p -= n; s.crew[s.q.shift()]++; } if (!s.q.length) s.p = 0; s.t = Math.max(now, s.t);
}
export function why(s, k, b) { // what stops this build or upgrade, or ''
  const l = b ? b.l + 1 : 1, r = row(k, l); if (s.test) return r ? '' : 'That is the top level.'; if (b && b.end) return 'Still being built.'; if (!r) return 'That is as far as it goes for now.';
  if (!b && count(s, k) >= COUNT[Math.min(6, hq(s))][k]) return 'Upgrade your house to build more.'; if (k !== 'hq' && r[4] > hq(s)) return `Needs your house at level ${r[4]}.`;
  if (builders(s) < 1) return 'Both builders are busy.'; const w = B[k].pay; if (!s.test && s[w] < r[0]) return r[0] > cap(s, w) ? `Needs a bigger ${w === 'cash' ? 'cash vault' : 'oil tank'}.` : `You need ${Math.ceil(r[0] - s[w]).toLocaleString()} more ${w}.`; return '';
}
export function build(s, k, lot, now) { if (why(s, k)) return null; const r = row(k, 1); pay(s, B[k].pay, r[0]); const b = { id: s.id++, k, l: 0, lot, end: now + r[1] * 1000, from: now, got: 0 }; s.b.push(b); tick(s, now); return b; }
export function upgrade(s, b, now) { if (why(s, b.k, b)) return false; const r = row(b.k, b.l + 1); pay(s, B[b.k].pay, r[0]); b.from = now; b.end = now + r[1] * 1000; tick(s, now); return true; }
export function collect(s, b) { const g = Math.floor(add(s, b.k === 'shop' ? 'cash' : 'oil', b.got)); b.got -= g; return g; }
// Fighters cost nothing and are ready at once, and they are all back after every raid: Clash dropped the cost in 2022 and the wait in 2025
export function hire(s, k, n = 1) { if (n < 0) { if (s.crew[k]) s.crew[k]--; return ''; } if (!s.test && T[k].need > bar(s)) return `Needs your armoury at level ${T[k].need}.`; if (used(s) + T[k].room > room(s)) return 'Your camp is full. Take someone out, or upgrade the camp.'; s.crew[k]++; return ''; }
export const needHouse = (s, k) => { for (let h = 1; h <= 6; h++) if (COUNT[h][k] > count(s, k)) return h; return 0; };

// ---------- rival streets ----------
const rnd = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };
export const BOSS = ['Dozer', 'Nikki', 'Duke'];
export function rival(i, l) { // the same street always has the same base
  const L = [{ k: 'hq', l }], C = COUNT[l]; for (const k of ORDER) if (k !== 'hq') { const top = B[k].L.filter((r) => r[4] <= l).length; for (let n = 0; n < Math.min(C[k], 4); n++) if (top) L.push({ k, l: Math.max(1, top - Math.floor(rnd(i, L.length) * 2)) }); }
  const D = L.slice(1).sort((a, b) => (RANGE[b.k] ? 1 : 0) - (RANGE[a.k] ? 1 : 0) || rnd(i, a.l) - 0.5); return wall([L[0], ...D].map((b, n) => ({ ...b, lot: n })), l, (n) => rnd(i, n + 50) < 0.35);
}
const GUARD = ['hq', 'coil', 'tower', 'cannon', 'vault', 'tank', 'barracks', 'yard', 'shop', 'pump'];
export function wall(L, h, low = () => false, top = WTOP[Math.min(6, h) - 1]) { const n = Math.max(rings(h), top && !rings(h) ? 1 : 0); if (top) [...L].sort((a, b) => GUARD.indexOf(a.k) - GUARD.indexOf(b.k)).slice(0, n).forEach((b, i) => { b.f = Array(12).fill(Math.max(1, top - (low(i) ? 1 : 0))); }); return L; } // the house first, then the guns, then the cash and oil
const LT = {}; export const loot = (l) => { if (!LT[l]) { const C = COUNT[l], top = (k) => B[k].L.filter((r) => r[4] <= l).length; const n = (v, m) => Math.round((Math.min(200000, (HOME[l - 1] + C[v] * HOLD[top(v) - 1]) * 0.5 * 0.2) + C[m] * FILL[top(m) - 1] * 0.3 * 0.5) / 50) * 50; LT[l] = { cash: n('vault', 'shop'), oil: n('tank', 'pump') }; } return LT[l]; }; // Clash: a fifth of what they store (200,000 at most) and half of what is waiting in their stores and pumps. OURS: they are half full and a third full

export function lone(k, l) { // a small base to practise on: one gun, a house and something to grab
  const h = Math.max(1, row(k, l)[4]), top = (q) => Math.max(1, B[q].L.filter((r) => r[4] <= h).length); return [{ k: 'hq', l: h }, { k, l }, { k: 'shop', l: top('shop') }, { k: 'vault', l: top('vault') }].map((b, n) => ({ ...b, lot: n, ...(b.k === k && h > 1 ? { f: Array(12).fill(WTOP[h - 1]) } : {}) })); }
export const squad = (l) => { const m = ROOM[Math.min(5, l - 1)], a = { ice: Math.max(1, Math.floor((m * 0.3) / 5)) }; a.sparky = Math.round((m * 0.2) / 5) * 5; a.pirate = 5; a.wb = l > 1 ? 2 : 0; a.goon = Math.floor((m - a.ice * 5 - a.sparky - 5 - a.wb * 2) / 1); return { goon: a.goon, sparky: a.sparky, ice: a.ice, wb: a.wb, pirate: a.pirate }; }; // OURS: a mixed crew that fits one camp
export function filled(s, h, n) { // test mode: every building a house of level h allows, at its best level
  s.b = s.b.filter((b) => b.k === 'hq').slice(0, 1); Object.assign(s.b[0], { l: h, end: 0 }); const u = new Set([s.b[0].lot]); let lot = 0; for (const k of ORDER) if (k !== 'hq') for (let i = 0; i < COUNT[h][k]; i++) { while (u.has(lot)) lot++; if (lot >= n) break; u.add(lot); s.b.push({ id: s.id++, k, l: Math.max(1, B[k].L.filter((r) => r[4] <= h).length), lot, end: 0, from: 0, got: 0 }); } for (const b of s.b) delete b.f; wall(s.b, h); }

// ---------- the raid: plain numbers, 0.1 s steps. TILE = one Clash tile in metres on our streets ----------
export const TILE = 8, TIME = 180, STEP = 0.1;
export function raid(list, crew, gear = 0) { return { gear, zone: zone(list), broke: [], boom: [], time: 0, over: false, stars: 0, pct: 0, u: [], shots: [], fell: [], left: { ...crew }, b: list.map((q, n) => ({ n, k: q.k, l: q.l, x: q.x, y: q.y, r: 10, a: ((q.a || 0) * Math.PI) / 180, f: q.f ? q.f.map((l) => WHP[l - 1]) : null, hp: row(q.k, q.l)[2], max: row(q.k, q.l)[2], dps: row(q.k, q.l)[3], range: (RANGE[q.k] || 0) * TILE, cool: 0, hit: -9 })) }; }
export function zone(list, m = 13) { // the red area: nobody can be dropped inside it. A line pulled tight around the whole base, a bit out from the walls
  const P = list.flatMap((b) => Array.from({ length: 10 }, (_, i) => [b.x + Math.cos(i * 0.6283) * (13 + m), b.y + Math.sin(i * 0.6283) * (13 + m)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(P), ...half([...P].reverse())]; }
export const inZone = (Z, x, y) => Z.every((p, i) => { const q = Z[(i + 1) % Z.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0; });
export function drop(r, k, x, y, one) { // a tap sends one, rivals send a handful
  if (r.over || !r.left[k]) return 'None left. Pick someone else.'; if (r.zone ? inZone(r.zone, x, y) : r.b.some((b) => b.hp > 0 && Math.hypot(b.x - x, b.y - y) < 21)) return 'Not inside the red area. Start from outside their base.'; if (!r.b.some((b) => Math.hypot(b.x - x, b.y - y) < 150)) return 'Too far away. Tap closer to their street.';
  const n = Math.min(one ? 1 : CREW[k].squad, r.left[k]); for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? 5 : 0; r.u.push({ id: r.u.length, k, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, hp: HP(k, r.gear), max: HP(k, r.gear), a: 0, t: null, go: false }); } r.left[k] -= n; return '';
}
// ---------- fences: a box of 12 pieces round a building, 3 a side. Nobody on foot or wheels gets through a piece that still stands ----------
export const HW = 12.2, HD = 13.2, SIDE = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const loc = (b, x, y) => { const c = Math.cos(b.a), s = Math.sin(b.a), X = x - b.x, Y = y - b.y; return [X * c + Y * s, -X * s + Y * c]; }, glo = (b, u, v) => { const c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + u * c - v * s, b.y + u * s + v * c]; };
const within = (p) => Math.abs(p[0]) < HW && Math.abs(p[1]) < HD, third = (t) => Math.max(0, Math.min(2, Math.floor(((t + 1) / 2) * 3)));
const side = (p) => (Math.abs(p[0]) / HW > Math.abs(p[1]) / HD ? (p[0] > 0 ? 1 : 3) : p[1] > 0 ? 0 : 2), piece = (p) => { const n = side(p); return n * 3 + third(n % 2 ? p[1] / HD : p[0] / HW); };
export const mid = (i, out = 0) => { const n = Math.floor(i / 3), t = ((i % 3) - 1) * (2 / 3), S = SIDE[n]; return n % 2 ? [S[0] * (HW + out), t * HD] : [t * HW, S[1] * (HD + out)]; };
function way(u, b, X, Y) { // where to walk next to end up at X, Y beside or inside a fenced building b. w = the piece to break
  const p = loc(b, u.x, u.y), to = loc(b, X, Y), a = within(p), z = within(to); if (a === z && a) return [X, Y]; if (!a && !z) return [X, Y]; let G = -1, m = 1e9; const q = a ? p : p, me = side(p);
  for (let i = 0; i < 12; i++) if (b.f[i] <= 0) { const c = mid(i), n = Math.floor(i / 3), o = a ? 0 : (Math.abs(n - me) % 2 ? 6 : n === me ? 0 : 26), d = Math.hypot(c[0] - q[0], c[1] - q[1]) + o; if (d < m) { m = d; G = i; } }
  if (G >= 0 && (a || m < 42)) { const n = Math.floor(G / 3), c = mid(G), near = Math.hypot(c[0] - p[0], c[1] - p[1]) < 4.5; if (a) return glo(b, ...mid(G, 5)); if (near) return [X, Y]; if (n === me || Math.hypot(c[0] - p[0], c[1] - p[1]) < 9) return glo(b, ...(Math.abs(p[n % 2 ? 1 : 0] - c[n % 2 ? 1 : 0]) < 2.5 ? c : mid(G, 3))); const S = SIDE[n], M = SIDE[me], opp = (n + 2) % 4 === me; const cx = opp ? (n % 2 ? [M[0] * (HW + 4), (p[1] > 0 ? 1 : -1) * (HD + 4)] : [(p[0] > 0 ? 1 : -1) * (HW + 4), M[1] * (HD + 4)]) : [(S[0] + M[0]) * (HW + 4), (S[1] + M[1]) * (HD + 4)]; return glo(b, ...cx); }
  const w = piece(p), c = mid(w, 2.2); const n = Math.floor(w / 3), s = p[n % 2 ? 1 : 0], L = (n % 2 ? HD : HW) - 1.5; c[n % 2 ? 1 : 0] = Math.max(-L, Math.min(L, s)); const g = glo(b, ...c); g.w = piece(c); return g; }
const FUSE = 2 * TILE; // Clash: a wall breaker hits walls 40 times as hard as anything else, two tiles around, and is gone
function blast(r, u, S) { // runs at the nearest fence nobody has opened yet
  if (!u.f || u.f.b.f[u.f.i] <= 0 || u.f.b.f.some((h) => h <= 0)) { u.f = null; let m = 1e9; for (const b of r.b) if (b.f && b.hp > 0 && b.f.every((h) => h > 0)) for (let i = 0; i < 12; i++) { const [x, y] = glo(b, ...mid(i, 1.5)), d = Math.hypot(x - u.x, y - u.y); if (d < m) { m = d; u.f = { b, i, x, y }; } } }
  if (!u.f) return false; const dx = u.f.x - u.x, dy = u.f.y - u.y, d = Math.hypot(dx, dy) || 1, v = S.speed * TILE * STEP * 0.8; u.go = true; u.a = Math.atan2(dy, dx); if (d > v + 0.5) { u.x += (dx / d) * v; u.y += (dy / d) * v; return true; }
  u.hp = 0; for (const b of r.b) if (b.f) for (let i = 0; i < 12; i++) if (b.f[i] > 0) { const [x, y] = glo(b, ...mid(i)); if (Math.hypot(x - u.x, y - u.y) < FUSE) { b.f[i] = Math.max(0, b.f[i] - HIT('wb', r.gear) * 40); if (!b.f[i]) r.broke.push({ n: b.n, i, x, y }); } } r.boom.push({ x: u.x, y: u.y }); return true; }
const WANT = { ice: (b) => b.range > 0, pirate: (b) => ['shop', 'pump', 'vault', 'tank'].includes(b.k) };
export function step(r) {
  if (r.over) return; r.time += STEP; r.shots.length = r.fell.length = r.broke.length = r.boom.length = 0; const up = r.b.filter((b) => b.hp > 0);
  for (const u of r.u) { if (u.hp <= 0) continue; const S = T[u.k]; if (u.k === 'wb' && blast(r, u, S)) continue;
    if (!u.t || u.t.hp <= 0) { const w = WANT[u.k], L = w ? up.filter((b) => b.hp > 0 && w(b)) : []; let m = 1e9; u.t = null; for (const b of L.length ? L : up) { const e = Math.hypot(b.x - u.x, b.y - u.y); if (b.hp > 0 && e < m) { m = e; u.t = b; } } u.rot = 0; u.stop = 0; u.off = (u.x * 7 + u.y * 3) % 1.2 - 0.6; if (u.t) { const a = Math.atan2(u.y - u.t.y, u.x - u.t.x) + (((u.id * 5) % 11) - 5) * 0.22, k = u.t.f && S.range < 2 ? 9.5 + (u.id % 3) * 0.8 : u.t.r + S.range * TILE * 0.7 * (0.7 + (u.id % 4) * 0.1); u.X = u.t.x + Math.cos(a) * k; u.Y = u.t.y + Math.sin(a) * k; } if (!u.t) continue; }
    const t = u.t; if (u.w && u.w.b.f[u.w.i] <= 0) u.w = null;
    if (!u.w) { let gx = u.X, gy = u.Y, cut = null; const cage = r.b.find((b) => b !== t && b.f && within(loc(b, u.x, u.y))); if (cage) { const g = way(u, cage, u.X, u.Y); gx = g[0]; gy = g[1]; if (g.w !== undefined) cut = { b: cage, i: g.w }; } else if (t.f && S.range < 2) { const g = way(u, t, u.X, u.Y); gx = g[0]; gy = g[1]; if (g.w !== undefined) cut = { b: t, i: g.w }; }
      const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy) || 1, last = gx === u.X && gy === u.Y; u.go = d > (last ? 3 : 1);
      if (u.go && r.time - (u.mt || 0) >= 1.5) { if (u.mt && Math.hypot(u.x - u.mx, u.y - u.my) < 4) { u.push = r.time + 2; u.stop = 9; } u.mt = r.time; u.mx = u.x; u.my = u.y; } // going nowhere: stop walking round things, and hit any fence in the way
      if (!u.go && cut) u.w = cut; else if (u.go) { let vx = dx / d, vy = dy / d; for (const b of up) if (b !== t && b.hp > 0 && !b.f && !(u.push > r.time) && Math.hypot(gx - b.x, gy - b.y) > b.r + 7) { const ox = u.x - b.x, oy = u.y - b.y, e = Math.hypot(ox, oy); if (e < b.r + 6) { const side = ox * vy - oy * vx > 0 ? 1 : -1; vx += (ox / e) * 0.5 + (oy / e) * side; vy += (oy / e) * 0.5 - (ox / e) * side; } } const L = Math.hypot(vx, vy) || 1, v = S.speed * TILE * STEP * 0.8; let x = u.x + (vx / L) * v, y = u.y + (vy / L) * v; u.a = Math.atan2(vy, vx);
        for (let turn = 0; turn < 2; turn++) for (const b of r.b) if (b.f && Math.abs(b.x - x) < 20 && Math.abs(b.y - y) < 20) { const p = loc(b, u.x, u.y), q = loc(b, x, y), a = within(p); if (a === within(q)) continue; const i = piece(a ? q : p), open = b.f[i] <= 0; if (open && (a || b === t || u.stop > 3)) continue; const n = Math.floor(i / 3), S = SIDE[n]; // a fence is in the way: follow it round, always the same way
          if (!u.rot) { const D = loc(b, u.X, u.Y); u.rot = S[0] * (D[1] - p[1]) - S[1] * (D[0] - p[0]) >= 0 ? 1 : -1; } [x, y] = glo(b, p[0] - S[1] * u.rot * v, p[1] + S[0] * u.rot * v); u.stop = (u.stop || 0) + STEP / 2; if (u.stop > (b === t ? 0.6 : 3) && !open) { u.w = { b, i }; u.stop = 0; } }
        if (r.b.some((b) => b.f && Math.abs(b.x - x) < 20 && Math.abs(b.y - y) < 20 && within(loc(b, x, y)) && !within(loc(b, u.x, u.y)) && b.f[piece(loc(b, u.x, u.y))] > 0)) { x = u.x; y = u.y; u.rot = -u.rot; } u.x = x; u.y = y; }
      if (u.go || u.w) continue; }
    const beat = Math.floor(r.time + u.off + 1) !== Math.floor(r.time + u.off + 1 - STEP);
    if (u.w) { u.go = false; const { b, i } = u.w, [X, Y] = glo(b, ...mid(i)); u.a = Math.atan2(Y - u.y, X - u.x); b.f[i] -= HIT(u.k, r.gear) * STEP; if (beat) r.shots.push({ x: u.x, y: u.y, z: 3, X, Y, Z: 2 }); if (b.f[i] <= 0) { b.f[i] = 0; r.broke.push({ n: b.n, i, x: X, y: Y }); u.w = null; } continue; }
    u.a = Math.atan2(t.y - u.y, t.x - u.x); t.hp -= HIT(u.k, r.gear) * STEP * (u.k === 'pirate' && WANT.pirate(t) ? 2 : 1); t.hit = r.time; if (beat) r.shots.push({ x: u.x, y: u.y, z: 3, X: t.x, Y: t.y, Z: 4, big: u.k === 'ice' && r.gear === 2 && Math.floor(r.time) % 2 === 0 }); if (t.hp <= 0) { t.hp = 0; r.fell.push(t); } }
  for (const b of up) { if (!b.range || b.hp <= 0) continue; b.cool -= STEP; if (b.cool > 0) continue; const gap = b.k === 'coil' ? 5 : 0.8; let t = null, m = b.range; for (const u of r.u) if (u.hp > 0) { const e = Math.hypot(u.x - b.x, u.y - b.y); if (e < m && !(b.k === 'coil' && e < 4 * TILE)) { m = e; t = u; } } if (!t) { b.cool = 0.2; continue; } b.cool = gap; r.shots.push({ n: b.n, x: b.x, y: b.y, z: 16, X: t.x, Y: t.y, Z: 3, big: b.k === 'coil' }); for (const u of b.k === 'coil' ? r.u.filter((q) => Math.hypot(q.x - t.x, q.y - t.y) < 1.5 * TILE) : [t]) u.hp -= b.dps * gap; }
  const gone = r.b.filter((b) => b.hp <= 0); r.pct = Math.floor((100 * gone.length) / r.b.length); r.stars = (r.pct >= 50 ? 1 : 0) + (r.b[0].hp <= 0 ? 1 : 0) + (r.pct === 100 ? 1 : 0);
  if (r.pct === 100 || r.time >= TIME || (!r.u.some((u) => u.hp > 0) && !Object.values(r.left).some(Boolean))) r.over = true;
}
export function settle(s, i, l, r) { // loot in, everyone is ready again, a beaten house takes the street. Each street only holds so much: raid it again and you get what you missed
  s.paid ||= {}; const P = loot(l), was = s.paid[i] || 0, d = Math.max(0, r.pct - was) / 100, g = { cash: add(s, 'cash', P.cash * d), oil: add(s, 'oil', P.oil * d), was }; g.lost = g.cash < P.cash * d - 1 ? 'cash vault' : g.oil < P.oil * d - 1 ? 'oil tank' : ''; s.paid[i] = Math.max(was, r.pct); if (r.stars >= 2 && !s.took.includes(i)) { s.took.push(i); g.took = true; } s.beat[i] = Math.max(s.beat[i] || 0, r.stars); return g;
}

// ---------- rivals raiding you: the same raid the other way round, fought by your defences while you are away ----------
const HOUR = 3600e3, AWAY = 2 * HOUR; // OURS: they wait until you have been gone two hours
export const SHIELD = 8 * HOUR; // Clash: eight hours, if they got at least 30% of what they could take
export function army(l, n) { // what a gang of level l brings, a different size each time
  const max = ROOM[Math.min(5, l - 1)] * COUNT[Math.min(6, l)].yard * (0.22 + 0.38 * rnd(n, 3)) * [0.45, 1.3, 0.72, 1.05, 0.85, 0.95][Math.min(5, l - 1)], a = { goon: 0, sparky: 0, ice: 0, wb: 0, pirate: 0 }; let left = Math.floor(max); if (l >= 3) { a.wb = Math.min(4, Math.round((left * 0.1) / 2)); left -= a.wb * 2; a.ice = Math.floor((left * 0.35) / 5); left -= a.ice * 5; } if (l >= 4) { a.pirate = Math.floor(left * 0.2); left -= a.pirate; } if (l >= 2) { a.sparky = Math.floor(left * 0.4); left -= a.sparky; } a.goon = left; return a;
}
export function plan(list, crew, n) { // where and when they come in: one side of the street, in waves
  const Z = zone(list), a = rnd(n, 5) * 6.2832, c = list.reduce((p, b) => [p[0] + b.x / list.length, p[1] + b.y / list.length], [0, 0]), out = [], left = { ...crew }; let t = 0, w = 0;
  for (const k of ['ice', 'wb', 'goon', 'sparky', 'pirate']) while (left[k] > 0) { const e = a + (((w * 7) % 5) - 2) * 0.16; let d = 10, x, y; do { d += 4; x = c[0] + Math.cos(e) * d; y = c[1] + Math.sin(e) * d; } while (d < 600 && inZone(Z, x, y)); out.push({ t, k, x: Math.round(x), y: Math.round(y) }); left[k] -= CREW[k].squad; t += 0.8; w++; } return out;
}
export function script(r, drops) { while (r.next < drops.length && drops[r.next].t <= r.time + 1e-6) { const d = drops[r.next++]; drop(r, d.k, d.x, d.y); } }
export function defence(list, hit) { const r = raid(list, hit.crew, hit.gear); if (!hit.z) r.zone = null; r.next = 0; return r; }
export function play(list, hit) { const r = defence(list, hit); while (!r.over) { script(r, hit.drops); step(r); } return r; }
export function hitBy(s, who, list, now, n, lv) { // one attack from start to finish; list = your standing buildings with their places
  const l = lv || Math.min(hq(s), 6), crew = army(l, n), hit = { z: 1, at: now, i: who.i, o: who.o, l, gear: tier(l), crew, drops: plan(list, crew, n), list: list.map(({ k, l, lot, x, y, a, f }) => ({ k, l, lot, a, ...(f ? { f: [...f] } : {}), x: +x.toFixed(1), y: +y.toFixed(1) })) }, r = play(hit.list, hit);
  let could = 0; for (const w of ['cash', 'oil']) { const store = r.b.filter((b) => b.k === 'hq' || b.k === (w === 'cash' ? 'vault' : 'tank')), part = store.filter((b) => b.hp <= 0).length / store.length; could += Math.min(200000, s[w] * 0.2); let lost = Math.floor(Math.min(200000, s[w] * 0.2) * part); s[w] -= lost; // a fifth of what is stored, half of what is waiting to be collected (Clash's shares, checked)
    r.b.forEach((b, j) => { if (b.k === (w === 'cash' ? 'shop' : 'pump')) could += ((s.b.find((q) => q.id === list[j].id) || {}).got || 0) * 0.5; if (b.hp <= 0 && b.k === (w === 'cash' ? 'shop' : 'pump')) { const m = s.b.find((q) => q.id === list[j].id); if (m) { const g = Math.floor(m.got * 0.5); m.got -= g; lost += g; } } }); hit[w] = lost; }
  hit.pct = r.pct; hit.stars = r.stars; if (hit.cash + hit.oil > 0 && hit.cash + hit.oil >= could * 0.3) s.shield = now + SHIELD; s.hits = [hit, ...(s.hits || [])].slice(0, 5); s.hitn = (s.hitn || 0) + 1; return hit;
}
export function away(s, from, now) { // when did they come, if they did? At most two attacks for one time away
  if (!s.took.length) return []; const o = []; let t = Math.max(from + AWAY, s.shield || 0); for (let n = 0; n < 2 && t < now; n++) { const at = t + rnd((s.hitn || 0) + n, 9) * 3 * HOUR; if (at >= now) break; o.push(at); t = at + SHIELD; } return o;
}

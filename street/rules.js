// The rules, with no screen in them. Numbers come from clash.js; the few marked OURS are not in that data.
import { B, COUNT, T } from './clash.js';
export { B, COUNT, T };
export const NAME = { hq: 'Your house', shop: 'Corner store', pump: 'Pumpjack', vault: 'Cash vault', tank: 'Oil tank', yard: 'Camp', barracks: 'Armoury', cannon: 'Cannon', tower: 'Lookout tower', coil: 'Mortar' };
export const SAY = { hq: 'The heart of your street. Every level opens more buildings. If it falls in a raid, that is a star for the other side.', shop: 'Makes cash all the time, even when you are away. Tap it to collect.', pump: 'Pumps oil all the time, even when you are away. Tap it to collect.', vault: 'Lets you hold more cash.', tank: 'Lets you hold more oil.', yard: 'Where your crew hangs out. More room means a bigger crew.', barracks: 'Arms your neighbours. New fighters at levels 2, 3 and 4, and better gear at levels 3 and 5.', cannon: 'Shoots one raider at a time, hard.', tower: 'Shoots a long way.', coil: 'Lobs shells that hurt a whole group. Cannot hit anyone right beside it.' };
export const ORDER = ['shop', 'pump', 'vault', 'tank', 'yard', 'barracks', 'cannon', 'tower', 'coil', 'hq'];
// Locals who took up arms. Each town has its own crew names; the three names follow the armoury: levels 1-2, 3-4, 5 and up.
export const TOWN = { lloyd: { goon: ['Block Watch', 'Home Guard', 'Infantry'], sparky: ['Deer Hunter', 'Marksman', 'Sniper'], ice: ['Farm Truck', 'Armoured Truck', 'Tank'], pirate: ['Quad Scout', 'Armed Quad', 'Strike Quad'] } };
export const CREW = { goon: { say: 'Neighbours with shotguns. They go for whatever is closest.', cost: 25, secs: 20, squad: 5, col: '#e23d3d' }, sparky: { say: 'Shoots a rifle from a distance. Goes down easily.', cost: 50, secs: 25, squad: 5, col: '#ff9a2e' }, ice: { say: 'Slow and tough. Soaks up hits and goes for the defences first.', cost: 250, secs: 120, squad: 1, col: '#a8563c', rig: 1 }, pirate: { say: 'The fastest you have. Goes straight for the cash and oil.', cost: 25, secs: 30, squad: 5, col: '#3fae5a', rig: 2 } };
export const tier = (l) => (l >= 5 ? 2 : l >= 3 ? 1 : 0), GEAR = ['Hunting gear', 'Militia gear', 'Army gear'], POWER = [1, 1.25, 1.55];
export const gear = (s) => tier(bar(s)), crewName = (s, k) => TOWN.lloyd[k][gear(s)];
export const RATE = [200, 400, 600, 800, 1000, 1300, 1600, 1900, 2200, 2500], HOLD = [1500, 3000, 6000, 12000, 25000, 45000, 75000, 100000, 225000, 450000], ROOM = [20, 30, 35, 40, 45, 50]; // OURS until checked against the real game
export const RANGE = { cannon: 9, tower: 10, coil: 11 }, LOOT = [0, 800, 2500, 9000, 30000, 80000, 200000];
export const fresh = (at) => ({ v: 1, t: at, home: -1, cash: 750, oil: 750, b: [], crew: { goon: 0, sparky: 0, ice: 0, pirate: 0 }, q: [], took: [], beat: {}, step: 0, id: 1, test: false });
export const row = (k, l) => B[k].L[l - 1];
export const hq = (s) => (s.b.find((b) => b.k === 'hq') || { l: 1 }).l;
export const cap = (s, w) => 1000 + s.b.filter((b) => b.k === (w === 'cash' ? 'vault' : 'tank')).reduce((n, b) => n + (HOLD[b.l - 1] || 0), 0);
export const room = (s) => s.b.filter((b) => b.k === 'yard').reduce((n, b) => n + (ROOM[b.l - 1] || 0), 0);
export const used = (s) => Object.keys(s.crew).reduce((n, k) => n + s.crew[k] * T[k].room, 0) + s.q.reduce((n, k) => n + T[k].room, 0);
export const bar = (s) => Math.max(0, ...s.b.filter((b) => b.k === 'barracks').map((b) => b.l));
export const rate = (b) => (b.l ? RATE[b.l - 1] : 0);
export const full = (b) => rate(b) * 8; // eight hours, then it waits for you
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
  const D = L.slice(1).sort((a, b) => (RANGE[b.k] ? 1 : 0) - (RANGE[a.k] ? 1 : 0) || rnd(i, a.l) - 0.5); return [L[0], ...D].map((b, n) => ({ ...b, lot: n }));
}
export const loot = (l) => ({ cash: LOOT[l], oil: LOOT[l] });

export function lone(k, l) { // a small base to practise on: one gun, a house and something to grab
  const h = Math.max(1, row(k, l)[4]), top = (q) => Math.max(1, B[q].L.filter((r) => r[4] <= h).length); return [{ k: 'hq', l: h }, { k, l }, { k: 'shop', l: top('shop') }, { k: 'vault', l: top('vault') }].map((b, n) => ({ ...b, lot: n })); }
export const squad = (l) => { const m = ROOM[Math.min(5, l - 1)], a = { ice: Math.max(1, Math.floor((m * 0.3) / 5)) }; a.sparky = Math.round((m * 0.2) / 5) * 5; a.pirate = 5; a.goon = Math.ceil((m - a.ice * 5 - a.sparky - 5) / 5) * 5; return { goon: a.goon, sparky: a.sparky, ice: a.ice, pirate: a.pirate }; }; // OURS: a mixed crew that fits one camp
export function filled(s, h, n) { // test mode: every building a house of level h allows, at its best level
  s.b = s.b.filter((b) => b.k === 'hq').slice(0, 1); Object.assign(s.b[0], { l: h, end: 0 }); const u = new Set([s.b[0].lot]); let lot = 0; for (const k of ORDER) if (k !== 'hq') for (let i = 0; i < COUNT[h][k]; i++) { while (u.has(lot)) lot++; if (lot >= n) return; u.add(lot); s.b.push({ id: s.id++, k, l: Math.max(1, B[k].L.filter((r) => r[4] <= h).length), lot, end: 0, from: 0, got: 0 }); } }

// ---------- the raid: plain numbers, 0.1 s steps. TILE = one Clash tile in metres on our streets ----------
export const TILE = 8, TIME = 180, STEP = 0.1;
export function raid(list, crew, gear = 0) { return { gear, zone: zone(list), time: 0, over: false, stars: 0, pct: 0, u: [], shots: [], fell: [], left: { ...crew }, b: list.map((q, n) => ({ n, k: q.k, l: q.l, x: q.x, y: q.y, r: 10, hp: row(q.k, q.l)[2], max: row(q.k, q.l)[2], dps: row(q.k, q.l)[3], range: (RANGE[q.k] || 0) * TILE, cool: 0, hit: -9 })) }; }
export function zone(list, m = 13) { // the red area: nobody can be dropped inside it. A line pulled tight around the whole base, a bit out from the walls
  const P = list.flatMap((b) => Array.from({ length: 10 }, (_, i) => [b.x + Math.cos(i * 0.6283) * (13 + m), b.y + Math.sin(i * 0.6283) * (13 + m)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(P), ...half([...P].reverse())]; }
export const inZone = (Z, x, y) => Z.every((p, i) => { const q = Z[(i + 1) % Z.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0; });
export function drop(r, k, x, y, one) { // a tap sends one, rivals send a handful
  if (r.over || !r.left[k]) return 'None left. Pick someone else.'; if (r.zone ? inZone(r.zone, x, y) : r.b.some((b) => b.hp > 0 && Math.hypot(b.x - x, b.y - y) < 21)) return 'Not inside the red area. Start from outside their base.'; if (!r.b.some((b) => Math.hypot(b.x - x, b.y - y) < 150)) return 'Too far away. Tap closer to their street.';
  const n = Math.min(one ? 1 : CREW[k].squad, r.left[k]); for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? 5 : 0; r.u.push({ id: r.u.length, k, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, hp: T[k].hp * POWER[r.gear], max: T[k].hp * POWER[r.gear], a: 0, t: null, go: false }); } r.left[k] -= n; return '';
}
const WANT = { ice: (b) => b.range > 0, pirate: (b) => ['shop', 'pump', 'vault', 'tank'].includes(b.k) };
export function step(r) {
  if (r.over) return; r.time += STEP; r.shots.length = r.fell.length = 0; const up = r.b.filter((b) => b.hp > 0);
  for (const u of r.u) { if (u.hp <= 0) continue; const S = T[u.k];
    if (!u.t || u.t.hp <= 0) { const w = WANT[u.k], L = w ? up.filter((b) => b.hp > 0 && w(b)) : []; let m = 1e9; u.t = null; for (const b of L.length ? L : up) { const e = Math.hypot(b.x - u.x, b.y - u.y); if (b.hp > 0 && e < m) { m = e; u.t = b; } } u.off = (u.x * 7 + u.y * 3) % 1.2 - 0.6; if (u.t) { const a = Math.atan2(u.y - u.t.y, u.x - u.t.x) + (((u.id * 5) % 11) - 5) * 0.22, k = u.t.r + S.range * TILE * 0.7 * (0.7 + (u.id % 4) * 0.1); u.X = u.t.x + Math.cos(a) * k; u.Y = u.t.y + Math.sin(a) * k; } if (!u.t) continue; }
    const t = u.t, dx = u.X - u.x, dy = u.Y - u.y, d = Math.hypot(dx, dy) || 1; u.go = d > 3;
    if (u.go) { let vx = dx / d, vy = dy / d; for (const b of up) if (b !== t && b.hp > 0) { const ox = u.x - b.x, oy = u.y - b.y, e = Math.hypot(ox, oy); if (e < b.r + 6) { const side = ox * vy - oy * vx > 0 ? 1 : -1; vx += (ox / e) * 0.5 + (oy / e) * side; vy += (oy / e) * 0.5 - (ox / e) * side; } } const L = Math.hypot(vx, vy) || 1, v = S.speed * TILE * STEP * 0.8; u.x += (vx / L) * v; u.y += (vy / L) * v; u.a = Math.atan2(vy, vx); }
    else { u.a = Math.atan2(t.y - u.y, t.x - u.x); t.hp -= S.dps * POWER[r.gear] * STEP * (u.k === 'pirate' && WANT.pirate(t) ? 2 : 1); t.hit = r.time; if (Math.floor(r.time + u.off + 1) !== Math.floor(r.time + u.off + 1 - STEP)) r.shots.push({ x: u.x, y: u.y, z: 3, X: t.x, Y: t.y, Z: 4, big: u.k === 'ice' && r.gear === 2 && Math.floor(r.time) % 2 === 0 }); if (t.hp <= 0) { t.hp = 0; r.fell.push(t); } } }
  for (const b of up) { if (!b.range || b.hp <= 0) continue; b.cool -= STEP; if (b.cool > 0) continue; const gap = b.k === 'coil' ? 5 : 0.8; let t = null, m = b.range; for (const u of r.u) if (u.hp > 0) { const e = Math.hypot(u.x - b.x, u.y - b.y); if (e < m && !(b.k === 'coil' && e < 4 * TILE)) { m = e; t = u; } } if (!t) { b.cool = 0.2; continue; } b.cool = gap; r.shots.push({ n: b.n, x: b.x, y: b.y, z: 16, X: t.x, Y: t.y, Z: 3, big: b.k === 'coil' }); for (const u of b.k === 'coil' ? r.u.filter((q) => Math.hypot(q.x - t.x, q.y - t.y) < 1.5 * TILE) : [t]) u.hp -= b.dps * gap; }
  const gone = r.b.filter((b) => b.hp <= 0); r.pct = Math.floor((100 * gone.length) / r.b.length); r.stars = (r.pct >= 50 ? 1 : 0) + (r.b[0].hp <= 0 ? 1 : 0) + (r.pct === 100 ? 1 : 0);
  if (r.pct === 100 || r.time >= TIME || (!r.u.some((u) => u.hp > 0) && !Object.values(r.left).some(Boolean))) r.over = true;
}
export function settle(s, i, l, r) { // loot in, everyone is ready again, a beaten house takes the street. Each street only holds so much: raid it again and you get what you missed
  s.paid ||= {}; const P = loot(l), was = s.paid[i] || 0, d = Math.max(0, r.pct - was) / 100, g = { cash: add(s, 'cash', P.cash * d), oil: add(s, 'oil', P.oil * d), was }; g.lost = g.cash < P.cash * d - 1 ? 'cash vault' : g.oil < P.oil * d - 1 ? 'oil tank' : ''; s.paid[i] = Math.max(was, r.pct); if (r.stars >= 2 && !s.took.includes(i)) { s.took.push(i); g.took = true; } s.beat[i] = Math.max(s.beat[i] || 0, r.stars); return g;
}

// ---------- rivals raiding you: the same raid the other way round, fought by your defences while you are away ----------
const HOUR = 3600e3, AWAY = 2 * HOUR; // OURS: they wait until you have been gone two hours
export const shieldFor = (pct) => (pct >= 90 ? 16 : pct >= 60 ? 14 : pct >= 30 ? 12 : 4) * HOUR; // 12, 14 and 16 are Clash's; the short one after a weak hit is OURS
export function army(l, n) { // what a gang of level l brings, a different size each time
  const max = ROOM[Math.min(5, l - 1)] * COUNT[Math.min(6, l)].yard * (0.22 + 0.38 * rnd(n, 3)) * [0.45, 1.3, 0.72, 1.05, 0.85, 0.95][Math.min(5, l - 1)], a = { goon: 0, sparky: 0, ice: 0, pirate: 0 }; let left = Math.floor(max); if (l >= 3) { a.ice = Math.floor((left * 0.35) / 5); left -= a.ice * 5; } if (l >= 4) { a.pirate = Math.floor(left * 0.2); left -= a.pirate; } if (l >= 2) { a.sparky = Math.floor(left * 0.4); left -= a.sparky; } a.goon = left; return a;
}
export function plan(list, crew, n) { // where and when they come in: one side of the street, in waves
  const Z = zone(list), a = rnd(n, 5) * 6.2832, c = list.reduce((p, b) => [p[0] + b.x / list.length, p[1] + b.y / list.length], [0, 0]), out = [], left = { ...crew }; let t = 0, w = 0;
  for (const k of ['ice', 'goon', 'sparky', 'pirate']) while (left[k] > 0) { const e = a + (((w * 7) % 5) - 2) * 0.16; let d = 10, x, y; do { d += 4; x = c[0] + Math.cos(e) * d; y = c[1] + Math.sin(e) * d; } while (d < 600 && inZone(Z, x, y)); out.push({ t, k, x: Math.round(x), y: Math.round(y) }); left[k] -= CREW[k].squad; t += 0.8; w++; } return out;
}
export function script(r, drops) { while (r.next < drops.length && drops[r.next].t <= r.time + 1e-6) { const d = drops[r.next++]; drop(r, d.k, d.x, d.y); } }
export function defence(list, hit) { const r = raid(list, hit.crew, hit.gear); if (!hit.z) r.zone = null; r.next = 0; return r; }
export function play(list, hit) { const r = defence(list, hit); while (!r.over) { script(r, hit.drops); step(r); } return r; }
export function hitBy(s, who, list, now, n, lv) { // one attack from start to finish; list = your standing buildings with their places
  const l = lv || Math.min(hq(s), 6), crew = army(l, n), hit = { z: 1, at: now, i: who.i, o: who.o, l, gear: tier(l), crew, drops: plan(list, crew, n), list: list.map(({ k, l, lot, x, y }) => ({ k, l, lot, x: +x.toFixed(1), y: +y.toFixed(1) })) }, r = play(hit.list, hit);
  for (const w of ['cash', 'oil']) { const store = r.b.filter((b) => b.k === 'hq' || b.k === (w === 'cash' ? 'vault' : 'tank')), part = store.filter((b) => b.hp <= 0).length / store.length; let lost = Math.floor(s[w] * 0.2 * part); s[w] -= lost; // a fifth of what is stored, half of what is waiting to be collected (from memory, OURS until checked)
    r.b.forEach((b, j) => { if (b.hp <= 0 && b.k === (w === 'cash' ? 'shop' : 'pump')) { const m = s.b.find((q) => q.id === list[j].id); if (m) { const g = Math.floor(m.got * 0.5); m.got -= g; lost += g; } } }); hit[w] = lost; }
  hit.pct = r.pct; hit.stars = r.stars; s.shield = now + shieldFor(r.pct); s.hits = [hit, ...(s.hits || [])].slice(0, 5); s.hitn = (s.hitn || 0) + 1; return hit;
}
export function away(s, from, now) { // when did they come, if they did? At most two attacks for one time away
  if (!s.took.length) return []; const o = []; let t = Math.max(from + AWAY, s.shield || 0); for (let n = 0; n < 2 && t < now; n++) { const at = t + rnd((s.hitn || 0) + n, 9) * 3 * HOUR; if (at >= now) break; o.push(at); t = at + 16 * HOUR; } return o;
}

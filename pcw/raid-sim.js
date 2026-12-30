// The raid itself, as plain numbers: squads run in, guns shoot back, buildings fall. No screen in here, so tests can play thousands.
// Metres and seconds. The same steps always give the same result.
export const TIME = 75, STEP = 0.1, NEAR = 26, FAR = 190;
export const KIND = {
  shields: { name: 'Shields', hp: 1150, dps: 46, range: 7, speed: 15, likes: 'guns', men: 5, body: 'man', say: 'Tough. They go for the guns first.' },
  bikers: { name: 'Bikers', hp: 620, dps: 62, range: 7, speed: 30, likes: 'money', men: 4, body: 'bike', say: 'Fast. They hit shops and oil first.' },
  shooters: { name: 'Shooters', hp: 520, dps: 72, range: 48, speed: 16, likes: 'any', men: 5, body: 'man', say: 'Shoot from far away. Keep something tough in front.' },
  bruisers: { name: 'Bruisers', hp: 860, dps: 92, range: 7, speed: 17, likes: 'any', men: 5, body: 'man', say: 'Wreck whatever is closest.' },
  tank: { name: 'Tank', hp: 2300, dps: 135, range: 44, speed: 12, likes: 'guns', men: 1, body: 'tank', say: 'Slow and very tough. Goes for the guns.' },
  drone: { name: 'Drones', hp: 460, dps: 105, range: 26, speed: 34, likes: 'guns', men: 3, body: 'drone', say: 'Fast. They hunt guns. Easy to shoot down.' }
};
const LIKE = { wrecking: ['bruisers', 1.15], masked: ['bikers', 1.15], security: ['shields', 1.15] };
const HP = { hq: 2400, cannon: 1050, tower: 850, coil: 1150, barracks: 1250, depot: 1350, refinery: 1200 };
const GUN = {
  cannon: { dps: 58, range: 88, shot: 0.8 }, tower: { dps: 46, range: 125, shot: 0.6 },
  coil: { dps: 82, range: 150, shot: 2.2, splash: 20 }, hq: { dps: 36, range: 78, shot: 0.7 }
};
const MONEY = ['shop', 'pump', 'refinery', 'house', 'tank', 'vault', 'yard', 'grain'];
const grow = (l, k) => 1 + k * (Math.max(1, l) - 1);
export const isGun = (t) => !!GUN[t];
export const gunStats = (t, l) => [GUN[t].range, Math.round(GUN[t].dps * grow(l, 0.13))];
export const gunRange = (t) => GUN[t]?.range || 0;

// buildings: [{t, l, x, y, w, d, a}] squads: [{kind, hp 0-100, rank}] power: how strong the barracks makes them (1 = level 1)
export function create({ buildings, squads, power = 1, guards = 1, seed = 1 }) {
  return {
    time: 0, over: false, stars: 0, pct: 0, seed, smokes: 1, clouds: [], focus: null, shots: [], fell: [],
    b: buildings.map((q, id) => {
      const hp = Math.round((HP[q.t] || 760) * grow(q.l, 0.17)), a = (q.a || 0) * Math.PI / 180, g = GUN[q.t];
      return { id, t: q.t, l: q.l, x: q.x, y: q.y, w: q.w * 0.42, d: q.d * 0.42, c: Math.cos(a), s: Math.sin(a), hp, max: hp, cool: (id * 0.37) % 1,
        gun: g ? { ...g, dps: g.dps * grow(q.l, 0.13) * guards } : null };
    }),
    u: squads.map((q, n) => {
      const [kind, k] = LIKE[q.kind] || [q.kind, 1], K = KIND[kind], up = power * k * (1 + (q.rank || 0) * 0.04);
      const max = Math.round(K.hp * up), hp = Math.round(max * q.hp / 100);
      return { n, kind, max, hp, start: hp, dps: K.dps * up, range: K.range, speed: K.speed, likes: K.likes, x: 0, y: 0, a: 0, in: false, target: null, cool: 0, hit: 0 };
    })
  };
}
// how far a point is from the edge of a building
export function gap(b, x, y) {
  const u = (x - b.x) * b.c + (y - b.y) * b.s, v = -(x - b.x) * b.s + (y - b.y) * b.c;
  return Math.hypot(Math.max(0, Math.abs(u) - b.w), Math.max(0, Math.abs(v) - b.d));
}
export function canDrop(r, x, y) {
  let near = 1e9;
  for (const b of r.b) { const e = gap(b, x, y); if (b.hp > 0 && e < NEAR) return 'Too close. Drop them outside the red line.'; near = Math.min(near, e); }
  return near > FAR ? 'Too far away. Tap closer to the base.' : '';
}
export function drop(r, n, x, y) {
  const u = r.u[n]; if (!u || u.in || u.hp <= 0 || r.over || canDrop(r, x, y)) return false;
  Object.assign(u, { in: true, x, y }); return true;
}
export function smoke(r, x, y) { if (r.smokes < 1 || r.over) return false; r.smokes--; r.clouds.push({ x, y, r: 48, until: r.time + 8 }); return true; }
const hidden = (r, b) => r.clouds.some((c) => c.until > r.time && Math.hypot(c.x - b.x, c.y - b.y) < c.r);

function choose(r, u) {
  let best = null, m = 1e9;
  const left = r.b.filter((b) => b.hp > 0), want = u.likes === 'guns' ? left.filter((b) => b.gun && b.t !== 'hq') : u.likes === 'money' ? left.filter((b) => MONEY.includes(b.t)) : left;
  for (const b of want.length ? want : left) { const e = gap(b, u.x, u.y); if (e < m) { m = e; best = b; } }
  return best;
}
export function tick(r) {
  if (r.over) return;
  r.time += STEP; r.shots.length = 0; r.fell.length = 0;
  for (const u of r.u) {
    if (!u.in || u.hp <= 0) continue;
    if (!u.target || u.target.hp <= 0) u.target = choose(r, u);
    const t = u.target; if (!t) break;
    const e = gap(t, u.x, u.y); u.a = Math.atan2(t.y - u.y, t.x - u.x); u.moving = e > u.range; u.hit = Math.max(0, u.hit - STEP);
    if (u.moving) {
      let dx = Math.cos(u.a), dy = Math.sin(u.a);
      if (u.kind !== 'drone') for (const b of r.b) { // go round the buildings in the way
        if (b === t || b.hp <= 0) continue; const g = gap(b, u.x, u.y); if (g > 11) continue;
        const ox = u.x - b.x, oy = u.y - b.y, L = Math.hypot(ox, oy) || 1, side = Math.sign(ox * dy - oy * dx) || 1, k = (11 - g) / 11;
        dx += (ox / L) * k * 1.6 - (oy / L) * side * k * -1.1; dy += (oy / L) * k * 1.6 + (ox / L) * side * k * -1.1;
      }
      const L = Math.hypot(dx, dy) || 1; u.x += (dx / L) * u.speed * STEP; u.y += (dy / L) * u.speed * STEP; u.a = Math.atan2(dy, dx);
    } else {
      t.hp -= u.dps * STEP; u.cool -= STEP;
      if (u.cool <= 0) { u.cool = u.range > 10 ? 0.35 : 0.5; r.shots.push({ from: u, to: t, mine: true }); }
      if (t.hp <= 0) { t.hp = 0; r.fell.push(t); }
    }
  }
  for (const b of r.b) {
    if (!b.gun || b.hp <= 0) continue; b.cool -= STEP; if (b.cool > 0) continue;
    if (hidden(r, b)) { b.cool = 0.3; continue; }
    let t = null, m = b.gun.range; const f = r.focus != null && r.u[r.focus];
    if (f && f.in && f.hp > 0 && gap(b, f.x, f.y) < m * 1.12) t = f;
    else for (const u of r.u) { if (!u.in || u.hp <= 0) continue; const e = gap(b, u.x, u.y); if (e < m) { m = e; t = u; } }
    if (!t) { b.cool = 0.2; continue; }
    b.cool = b.gun.shot; const hurt = b.gun.dps * b.gun.shot; r.shots.push({ from: b, to: t, big: b.t === 'coil' });
    for (const u of b.gun.splash ? r.u.filter((u) => u.in && u.hp > 0 && Math.hypot(u.x - t.x, u.y - t.y) < b.gun.splash) : [t]) { u.hp = Math.max(0, u.hp - hurt); u.hit = 0.25; }
  }
  const all = r.b.reduce((n, b) => n + b.max, 0), gone = r.b.filter((b) => b.hp <= 0).reduce((n, b) => n + b.max, 0);
  r.pct = Math.floor(100 * gone / all + 1e-9);
  const hq = r.b.find((b) => b.t === 'hq');
  r.stars = Number(r.pct >= 50) + Number(!!hq && hq.hp <= 0) + Number(r.b.every((b) => b.hp <= 0));
  if (r.stars === 3 || r.time >= TIME - 1e-6 || r.u.every((u) => u.hp <= 0)) r.over = true;
}
// what is left of each squad, 0-100. Raids bruise a crew, they never wipe it out.
export const health = (r, squads) => squads.map((q, n) => { const u = r.u[n]; if (!u.in || !u.start) return q.hp; return Math.max(Math.min(q.hp, 15), Math.round(q.hp * (0.35 + 0.65 * u.hp / u.start))); });

// A plain computer attacker: tough squads first, from the side with the fewest guns.
export function autoDrops(r, seed = 1) {
  const cx = r.b.reduce((n, b) => n + b.x, 0) / r.b.length, cy = r.b.reduce((n, b) => n + b.y, 0) / r.b.length;
  let best = null, score = 1e9;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + seed * 0.7; let d = 30; while (canDrop(r, cx + Math.cos(a) * d, cy + Math.sin(a) * d) && d < 420) d += 6;
    const x = cx + Math.cos(a) * (d + 8), y = cy + Math.sin(a) * (d + 8), s = r.b.reduce((n, b) => n + (b.gun && gap(b, x, y) < b.gun.range ? b.gun.dps : 0), 0) + ((seed * 31 + i * 17) % 23);
    if (s < score) { score = s; best = { x, y, a }; }
  }
  const order = ['tank', 'shields', 'bruisers', 'shooters', 'bikers', 'drone'];
  return r.u.filter((u) => u.hp > 0).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).map((u, i) => ({ n: u.n, at: 0.5 + i * 1.4, x: best.x - Math.sin(best.a) * ((i % 3) - 1) * 16, y: best.y + Math.cos(best.a) * ((i % 3) - 1) * 16 }));
}
export function autoRun(r, seed = 1) {
  const plan = autoDrops(r, seed);
  while (!r.over) { while (plan.length && plan[0].at <= r.time) { const p = plan.shift(); if (!drop(r, p.n, p.x, p.y)) r.u[p.n].in = true, r.u[p.n].x = p.x, r.u[p.n].y = p.y; } tick(r); }
  return r;
}

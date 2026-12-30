// A raid you watch and steer, on the real base on the map. The numbers come from raid-sim.js, this file only draws them.
import * as sim from './raid-sim.js';
import * as war from './war.js';
import { THREE, cam, camera, flyTo, groundAt, redraw, scene, world } from './map.js';

const $ = (id) => document.getElementById(id), small = () => innerWidth < 760;
const NAMES = { hq: 'HQ', cannon: 'Gun turret', tower: 'Watchtower', coil: 'Missile battery', barracks: 'Barracks', shop: 'Shop', house: 'Housing', pump: 'Pumpjack', garage: 'Motor pool', refinery: 'Refinery', depot: 'Tank depot' };
let live = null;
export const running = () => !!live;

function plan(setup) { // match what stands on the map with how strong the rules say it is
  const left = setup.buildings.slice(), out = [];
  for (const e of war.site(setup.on)) {
    const n = left.findIndex((q) => q.t === e.t); if (n < 0) continue; const [q] = left.splice(n, 1);
    out.push({ e, b: { t: q.t, l: q.l, x: e.r.x, y: e.r.y, w: e.r.w, d: e.r.d, a: e.r.a } });
  }
  return out;
}
const result = (r, setup) => ({ stars: r.stars, pct: r.pct, hp: sim.health(r, setup.squads) });
// Nobody watching: the same raid on the same base, worked out at once.
export function quick(setup) { return result(sim.autoRun(sim.create({ ...setup, buildings: plan(setup).map((q) => q.b) }), setup.seed), setup); }

// ---------- people, bikes, tanks and drones ----------
const BODY = {
  man: { size: 3.6, fly: 0 }, bike: { size: 3.4, fly: 0 }, tank: { size: 3.5, fly: 0 }, drone: { size: 3.6, fly: 13 }
};
function shape(kind) {
  const b = war.boxes();
  if (kind === 'man') return war.people.geometry;
  if (kind === 'bike') {
    for (const x of [-0.95, 0.95]) b.box(x - 0.42, x + 0.42, 0, 0.84, -0.12, 0.12, 0);
    b.box(-0.9, 0.7, 0.62, 1.05, -0.2, 0.2, 1); b.box(0.55, 0.75, 1, 1.5, -0.42, 0.42, 0); b.box(-0.45, 0.05, 1.05, 1.85, -0.3, 0.3, 1);
    b.box(-0.1, 0.6, 1.35, 1.52, -0.42, -0.28, 1); b.box(-0.1, 0.6, 1.35, 1.52, 0.28, 0.42, 1); b.box(-0.32, 0.1, 1.88, 2.3, -0.21, 0.21, 3);
  } else if (kind === 'tank') {
    for (const z of [-1, 1]) { b.box(-2.7, 2.7, 0.15, 1.05, z * 1.35 - 0.38, z * 1.35 + 0.38, 0); for (let x = -2.2; x < 2.6; x += 0.88) b.box(x - 0.3, x + 0.3, 0.1, 0.7, z * 1.76 - 0.05, z * 1.76 + 0.05, 4); }
    b.box(-2.5, 2.45, 0.8, 1.45, -1.3, 1.3, 1); b.box(-1.5, 1.05, 1.45, 2.15, -0.95, 0.95, 1); b.box(-0.9, 0.3, 2.15, 2.32, -0.6, 0.6, 3); b.box(1.05, 3.9, 1.68, 1.92, -0.12, 0.12, 0); b.box(3.75, 4.1, 1.6, 2, -0.2, 0.2, 0); b.box(-2.4, -1.6, 1.45, 1.75, -0.9, 0.9, 4);
  } else {
    b.box(-0.6, 0.6, 0.1, 0.5, -0.35, 0.35, 1); b.box(0.45, 0.75, 0.15, 0.4, -0.15, 0.15, 3); b.box(-1.1, 1.1, 0.35, 0.47, -0.08, 0.08, 0); b.box(-0.08, 0.08, 0.35, 0.47, -1.1, 1.1, 0);
    for (const [x, z] of [[-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) b.box(x - 0.45, x + 0.45, 0.55, 0.62, z - 0.45, z + 0.45, 3);
  }
  return war.geom({ position: [b.p, 3], normal: [b.n, 3], aux: [b.a, 2] });
}
function crowd(units, side) { // one mesh for each kind of body
  const g = new THREE.Group(), all = [];
  for (const body in BODY) {
    const who = units.filter((u) => sim.KIND[u.kind].body === body); if (!who.length) continue;
    const src = shape(body), geo = new THREE.InstancedBufferGeometry(), n = who.reduce((a, u) => a + sim.KIND[u.kind].men, 0), col = war.rgb(side);
    for (const k of ['position', 'normal', 'aux']) geo.setAttribute(k, src.attributes[k]);
    geo.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1e6), 4)); geo.setAttribute('icol', new THREE.InstancedBufferAttribute(new Float32Array(Array(n).fill(col).flat()), 3)); geo.instanceCount = n;
    const mat = war.people.material.clone(); mat.uniforms = { ...war.people.material.uniforms, size: { value: BODY[body].size }, fly: { value: BODY[body].fly } };
    mat.vertexShader = 'uniform float fly;' + mat.vertexShader.replace('p*=size;', 'p*=size; p.y+=fly;');
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 12; g.add(m); all.push({ body, who, m });
  }
  return { g, all };
}
const PLACE = { 1: [[0, 0]], 3: [[6, 0], [-5, -8], [-5, 8]], 4: [[7, -5], [7, 5], [-8, -7], [-8, 7]], 5: [[8, 0], [1, -8], [1, 8], [-8, -4], [-8, 5]] };
const SPR = 240;

export function start({ setup, mine, side, foeName, word, onEnd }) {
  const L = plan(setup), list = war.stage(setup.on), r = sim.create({ ...setup, buildings: L.map((q) => q.b) });
  const piece = L.map((q) => list.find((e) => Math.hypot(e.r.x - q.e.r.x, e.r.y - q.e.r.y) < 1)), g = new THREE.Group(), men = crowd(r.u, side), marks = new THREE.Group(); g.add(men.g, marks); scene.add(g);
  const mid = { x: (Math.min(...r.b.map((b) => b.x)) + Math.max(...r.b.map((b) => b.x))) / 2, y: (Math.min(...r.b.map((b) => b.y)) + Math.max(...r.b.map((b) => b.y))) / 2 };
  const wide = Math.max(...r.b.map((b) => Math.abs(b.x - mid.x) + 60)), tall = Math.max(...r.b.map((b) => Math.abs(b.y - mid.y) + 60));
  window.pcw.goal.a = 0; const d = Math.max(520, Math.min(1000, small() ? Math.max(wide * 4.6, tall * 3.1) : Math.max(wide * 2, tall * 3.2)));
  flyTo({ x: mid.x, y: mid.y - d * (small() ? 0.05 : 0.02), d });
  if (mine) { // the red ground is too close to drop anyone, the yellow rings are how far guns shoot
    const p = [], c = 7, x0 = Math.min(...r.b.map((b) => b.x)) - 110, x1 = Math.max(...r.b.map((b) => b.x)) + 110, y0 = Math.min(...r.b.map((b) => b.y)) - 110, y1 = Math.max(...r.b.map((b) => b.y)) + 110;
    for (let y = y0; y < y1; y += c) { let from = null; for (let x = x0; x <= x1; x += c) { const red = r.b.some((b) => sim.gap(b, x + c / 2, y + c / 2) < sim.NEAR); if (red) from ??= x; else if (from != null) { p.push(from, 0.12, -y, x, 0.12, -y, x, 0.12, -y - c, from, 0.12, -y, x, 0.12, -y - c, from, 0.12, -y - c); from = null; } } }
    const red = new THREE.Mesh(war.geom({ position: [p, 3] }), new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: 0.26, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); red.renderOrder = 6.4; red.frustumCulled = false; marks.add(red);
    r.b.forEach((b, n) => b.gun && war.reach(marks, L[n].e.r, b.gun.range + Math.min(b.w, b.d), 0xffd95c, 0.1, 6.2, true));
  }
  const sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  for (const k of ['at', 'tone']) sg.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(SPR * 4), 4)); sg.instanceCount = SPR;
  const spark = new THREE.Mesh(sg, war.spriteMat); spark.renderOrder = 15; spark.frustumCulled = false; g.add(spark);

  // ---------- the screen around it ----------
  const box = $('raid'), bars = document.createElement('div'); bars.className = 'raid-bars'; box.replaceChildren(); box.hidden = false; box.append(bars);
  const add = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; box.append(e); return e; };
  box.classList.toggle('defend', !mine);
  const top = add('raid-top'), hint = add('raid-hint'), foot = add('raid-foot'), row = document.createElement('div'), cards = document.createElement('div'); row.className = 'raid-row'; cards.className = 'raid-cards'; foot.append(cards, row);
  const say = (t, bad) => { if (hint.textContent !== t) hint.textContent = t; hint.classList.toggle('bad', !!bad); hint.hidden = !t; };
  const btn = (label, cls, fn) => { const e = document.createElement('button'); e.innerHTML = label; e.className = cls; e.onclick = fn; row.append(e); return e; };
  let pick = mine ? r.u.findIndex((u) => u.hp > 0) : -1, speed = 1, smoking = false, over = 0, stars = 0, shownTop = '', shake = 0;
  const fx = [], bar = (cls) => { const e = document.createElement('div'); e.className = `raid-bar ${cls}`; e.innerHTML = '<i></i>'; bars.append(e); return e; };
  const bBar = r.b.map((b) => bar(b.gun ? 'gun' : '')), uBar = r.u.map(() => bar(mine ? 'us' : 'them'));
  const kindName = (u) => setup.squads[u.n].name || sim.KIND[u.kind].name;
  const card = mine ? r.u.map((u, n) => { const e = document.createElement('button'); e.className = 'raid-card'; e.innerHTML = `${setup.squads[n].icon || ''}<b>${kindName(u)}</b><i class="raid-life"><i></i></i><small></small>`; e.onclick = () => { if (u.in || u.hp <= 0) return; pick = n; smoking = false; tell(); draw(true); }; cards.append(e); return e; }) : [];
  const smokeBtn = mine && btn('Smoke', 'secondary', () => { if (!r.smokes) return; smoking = !smoking; tell(); draw(true); });
  const speedBtn = btn('Speed 1x', 'secondary', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; speedBtn.textContent = `Speed ${speed}x`; });
  const endBtn = btn(mine ? 'Leave' : 'Skip', mine ? 'secondary' : 'secondary', () => { if (over) return; if (!mine) { while (!r.over) step(); return; } if (!r.u.some((u) => u.in)) return close(null); r.over = true; });
  const waves = mine ? [] : sim.autoDrops(r, setup.seed);
  function tell() {
    if (r.over) return say(''); if (!mine) return say(r.focus == null ? `Tap a ${foeName} squad and every gun shoots at it.` : 'Your guns are on them. Tap another squad to switch.');
    if (smoking) return say('Tap a gun. Smoke stops guns inside it from shooting for 8 seconds.');
    const u = r.u[pick]; if (u && !u.in && u.hp > 0) return say(`Tap outside the red ground to send in ${kindName(u)}. ${sim.KIND[u.kind].say}`);
    say(r.b.some((b) => b.gun && b.hp > 0) && r.smokes ? 'All in. Use Smoke on the guns that hurt you most.' : '');
  }
  const next = () => { pick = r.u.findIndex((u) => !u.in && u.hp > 0); };
  const v = new THREE.Vector3(), at = (x, y, h) => { v.set(x, h, -y).project(camera); return [((v.x + 1) / 2) * world.size.w, ((1 - v.y) / 2) * world.size.h]; };
  function tap(px, py) {
    if (r.over || over) return; const p = groundAt(px, py); if (!p) return;
    if (!mine) { let best = null, m = 60; for (const u of r.u) if (u.in && u.hp > 0) { const [x, y] = at(u.x, u.y, 5), e = Math.hypot(x - px, y - py); if (e < m) { m = e; best = u; } } if (best) { r.focus = best.n; tell(); } return; }
    if (smoking) { if (sim.smoke(r, p.x, p.y)) smoking = false; tell(); draw(true); return; }
    if (pick < 0) return; const why = sim.canDrop(r, p.x, p.y); if (why) { say(why, true); return; }
    sim.drop(r, pick, p.x, p.y); fx.push({ k: 'puff', x: p.x, y: p.y, t: 0, life: 0.7, s: 12 }); next(); tell(); draw(true);
  }
  const gunTip = (b, n) => (b.t === 'coil' ? piece[n].h * 0.8 : Math.min(piece[n].h * 0.7, 26));
  const spot = (o) => ('likes' in o ? [o.x, o.y, sim.KIND[o.kind].body === 'drone' ? 16 : 6] : [o.x, o.y, gunTip(o, o.id)]);
  function step() {
    while (waves.length && waves[0].at <= r.time) { const w = waves.shift(); if (!sim.drop(r, w.n, w.x, w.y)) Object.assign(r.u[w.n], { in: true, x: w.x, y: w.y }); }
    sim.tick(r);
    if (fx.length < 90) for (const s of r.shots) { const A = spot(s.from), B = spot(s.to); if (s.mine && 'max' in s.to) { B[0] += Math.sin(r.time * 9 + s.from.n) * s.to.w * 0.7; B[1] += Math.cos(r.time * 7 + s.from.n) * s.to.d * 0.7; B[2] *= 0.5; } fx.push({ k: s.big ? 'rocket' : 'shot', A, B, t: 0, life: s.big ? 0.75 : 0.16, mine: s.mine, tank: s.from.kind === 'tank' }); }
    for (const b of r.fell) { fx.push({ k: 'fall', n: b.id, t: 0, life: 0.6 }); for (let i = 0; i < 7; i++) fx.push({ k: 'boom', x: b.x + Math.sin(i * 2.4) * b.w * 0.8, y: b.y + Math.cos(i * 3.1) * b.d * 0.8, t: -i * 0.07, life: 0.9, s: 20 }); shake = 0.35; bBar[b.id].remove(); }
    if (r.stars > stars) { stars = r.stars; const e = document.createElement('div'); e.className = 'raid-star'; e.textContent = '★'; box.append(e); setTimeout(() => e.remove(), 1300); }
  }
  let last = 0, acc = 0;
  function draw(force) {
    const began = !mine || r.u.some((u) => u.in), left = Math.ceil(sim.TIME - r.time);
    const html = `<div class="raid-stars" role="img" aria-label="${r.stars} of 3 stars">${[1, 2, 3].map((n) => `<b class="${n <= r.stars ? 'on' : ''}">★</b>`).join('')}</div><div><strong>${r.pct}% wrecked</strong><small>${began ? `${left} seconds left` : `Guns: ${r.b.filter((b) => b.gun && b.t !== 'hq').length}. Look around first.`}</small></div><p>A star each for half the base, the HQ, and everything.</p>`;
    if (html !== shownTop) top.innerHTML = shownTop = html;
    card.forEach((e, n) => { const u = r.u[n]; e.className = `raid-card${n === pick && !smoking ? ' on' : ''}${u.in ? ' in' : ''}${u.hp <= 0 ? ' gone' : ''}`; e.querySelector('.raid-life i').style.width = `${100 * u.hp / u.max}%`; const t = u.hp <= 0 ? 'Down' : u.in ? 'Fighting' : 'Ready'; const s = e.querySelector('small'); if (s.textContent !== t) s.textContent = t; });
    if (smokeBtn) { smokeBtn.classList.toggle('on', smoking); smokeBtn.disabled = !r.smokes; smokeBtn.textContent = r.smokes ? 'Smoke' : 'Smoke used'; }
    if (force && mine) endBtn.textContent = began ? 'End raid' : 'Leave';
  }
  function frame(now) {
    if (!live) return; requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; const go = !mine || r.u.some((u) => u.in);
    if (go && !r.over) { acc += dt * speed; let n = 0; while (acc >= sim.STEP && n++ < 8) { acc -= sim.STEP; step(); } } else r.shots.length = 0;
    // squads, eased between steps
    for (const { who, m } of men.all) { const I = m.geometry.attributes.inst; let q = 0; for (const u of who) { const K = sim.KIND[u.kind], P = PLACE[K.men]; if (u.in) { u.sx = u.sx == null ? u.x : u.sx + (u.x - u.sx) * Math.min(1, dt * 9 * speed); u.sy = u.sy == null ? u.y : u.sy + (u.y - u.sy) * Math.min(1, dt * 9 * speed); let e = u.a - (u.sa ?? u.a); e = Math.atan2(Math.sin(e), Math.cos(e)); u.sa = (u.sa ?? u.a) + e * Math.min(1, dt * 7); }
      const alive = Math.ceil(K.men * u.hp / u.start - 1e-6); for (let i = 0; i < K.men; i++, q++) { if (!u.in || i >= alive) { I.array.set([1e6, 0, 0, 0], q * 4); continue; } const [f, s] = P[i], c = Math.cos(u.sa), z = Math.sin(u.sa), hit = !u.moving && K.range < 10 ? Math.sin(now / 90 + i * 2) * 2.4 : 0; I.array.set([u.sx + c * (f + hit) - z * s, -(u.sy + z * (f + hit) + c * s), u.sa, K.body === 'man' && u.moving ? 100 + ((now / 75 + i * 1.9) % 6.283) : 0], q * 4); } } I.needsUpdate = true; }
    // shots, blasts, smoke
    const At = sg.attributes.at, Tn = sg.attributes.tone; let q = 0; const spr = (x, y, h, s, a, b, c, al) => { if (q < SPR) { At.array.set([x, h, -y, s], q * 4); Tn.array.set([a, b, c, al], q * 4); q++; } };
    for (const c of r.clouds) if (c.until > r.time) for (let i = 0; i < 16; i++) { const a = i * 2.4 + now / 4000, e = c.r * Math.sqrt((i + 0.5) / 16); spr(c.x + Math.cos(a) * e, c.y + Math.sin(a) * e, 12 + (i % 3) * 7, 26, 0.72, 0.75, 0.77, 0.55 * Math.min(1, c.until - r.time)); }
    if (r.focus != null && r.u[r.focus].hp > 0) { const u = r.u[r.focus]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + now / 500; spr((u.sx ?? u.x) + Math.cos(a) * 19, (u.sy ?? u.y) + Math.sin(a) * 19, 3, 3, 1, 0.25, 0.15, -1); } }
    for (const f of fx) {
      f.t += dt * Math.min(2, speed); const k = f.t / f.life; if (k < 0) continue;
      if (f.k === 'fall') piece[f.n].fall(Math.min(1, k)); else if (k >= 1) { if (f.k === 'rocket') fx.push({ k: 'boom', x: f.B[0], y: f.B[1], t: 0, life: 0.7, s: 17 }); continue; }
      if (f.k === 'shot') { const [A, B] = [f.A, f.B]; for (let i = 0; i < 3; i++) { const e = Math.min(1, k + i * 0.05); spr(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e, f.tank ? 5 : 2.6, 1, f.mine ? 0.85 : 0.45, f.mine ? 0.4 : 0.2, -1); } spr(...A, 6 * (1 - k), 1, 0.8, 0.4, -1); if (k > 0.6) spr(...B, 7 * k, 1, 0.55, 0.2, -0.8); }
      if (f.k === 'rocket') { const [A, B] = [f.A, f.B]; for (let i = 0; i < 6; i++) { const e = Math.max(0, k - i * 0.045); spr(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e + Math.sin(e * 3.14) * 58, i ? 5 : 4, i ? 0.8 : 1, i ? 0.78 : 0.6, i ? 0.75 : 0.2, i ? 0.4 - i * 0.05 : -1); } }
      if (f.k === 'boom') { spr(f.x, f.y, 8 + k * 26, f.s * (0.6 + k), 0.24, 0.23, 0.23, 0.6 * (1 - k)); if (k < 0.5) spr(f.x, f.y, 7, f.s * (0.3 + k * 1.6), 1, 0.6, 0.2, -(1 - k * 2)); }
      if (f.k === 'puff') spr(f.x, f.y, 3, f.s * (0.5 + k * 1.6), 0.8, 0.76, 0.66, 0.5 * (1 - k));
    }
    for (let i = fx.length; i--;) if (fx[i].t >= fx[i].life) fx.splice(i, 1);
    r.b.forEach((b, n) => { if (b.hp <= 0 && !fx.some((f) => f.k === 'fall' && f.n === n)) for (let i = 0; i < 2; i++) { const k = (now / 2600 + n * 0.37 + i * 0.5) % 1; spr(b.x + k * 12, b.y, 6 + k * 34, 7 + k * 13, 0.2, 0.2, 0.21, 0.42 * (1 - k)); if (!i) spr(b.x - 4, b.y, 6, 6 + Math.sin(now / 90 + n) * 1.5, 1, 0.5, 0.15, -0.7); } });
    while (q < SPR) { At.array.set([0, -999, 0, 0], q * 4); q++; } At.needsUpdate = Tn.needsUpdate = true;
    shake = Math.max(0, shake - dt); marks.visible = mine && !r.over && (pick >= 0 || !go);
    redraw(); draw();
    r.b.forEach((b, n) => { if (b.hp <= 0) return; const [x, y] = at(b.x, b.y, piece[n].h * 0.75), e = bBar[n]; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; e.hidden = b.hp >= b.max && !b.gun; e.firstChild.style.width = `${100 * b.hp / b.max}%`; });
    r.u.forEach((u, n) => { const e = uBar[n]; e.hidden = !u.in || u.hp <= 0; if (e.hidden) return; const [x, y] = at(u.sx ?? u.x, u.sy ?? u.y, sim.KIND[u.kind].body === 'drone' ? 24 : 14); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; e.firstChild.style.width = `${100 * u.hp / u.max}%`; });
    if (r.over && !over) { over = now; say(''); foot.hidden = true; }
    if (over && now - over > 1700) close(result(r, setup));
  }
  function close(out) { if (!live) return; live = null; scene.remove(g); men.all.forEach(({ m }) => { if (m.geometry !== war.people?.geometry) m.geometry.dispose(); m.material.dispose(); }); sg.dispose(); marks.children.forEach((m) => m.geometry.dispose()); box.hidden = true; box.replaceChildren(); war.unstage(); onEnd(out); }
  live = { tap, r, get speed() { return speed; } }; tell(); draw(true); requestAnimationFrame(frame);
}
export const tap = (x, y) => live && live.tap(x, y);
export const peek = () => live && live.r; // for tests

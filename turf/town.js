// What stands on the map in Home Turf: six home blocks, flags on every held block, outposts, hideouts, and the fights.
import { THREE, cam, camera, flyTo, hooks, redraw, scene, setOwner, setOutfits, uni, world } from './map.js';
import { drawBase } from './base-art.js';
import { rand } from './arch.js';
import { clear, under, war } from './lots.js';
import { U, geom, SOLID, FLAT, HAZE, pen, seal, mats, trim, join, boxes, instanced, unitFrag } from './kit3.js';
import { street } from './street.js';
import * as R from './rules.js';

export const COLOURS = ['#ffb21a', '#e8336d', '#3b8df0', '#9a5cf0', '#62bd3a', '#17b8a0'], GANG = '#7d8790';
const num = (h) => parseInt(h.slice(1), 16), rgb = (h) => [(num(h) >> 16) / 255, ((num(h) >> 8) & 255) / 255, (num(h) & 255) / 255];
export const colour = (o) => (R.isGang(o) ? GANG : COLOURS[o]);
const still = matchMedia('(prefers-reduced-motion:reduce)');
export const spot = (i) => { const c = world.turf.tiles[i].c; return { x: c[0] / 10, y: c[1] / 10 }; };
setOutfits([...COLOURS, GANG].map((c, k) => ({ name: '', color: num(c) })));
let s = null, sig = '', built = new THREE.Group(), flags = null; scene.add(built);

// ---------- lots: the free ones nearest the middle of a block ----------
const lotMemo = new Map();
export function lots(i, n) {
  if (!lotMemo.has(i)) { const T = world.turf.tiles[i], c = spot(i), L = []; T.g.forEach((g) => { const a = (g[2] * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a); for (let x = 0; x < g[5]; x++) for (let y = 0; y < g[6]; y++) { if (g[7][y * g[5] + x] !== '1') continue; const u = (x + 0.5 - g[5] / 2) * g[3], v = (y + 0.5 - g[6] / 2) * g[4], q = { x: g[0] + u * C - v * S, y: g[1] + u * S + v * C, a: g[2] + (y + 0.5 < g[6] / 2 ? 180 : 0), w: g[3], d: g[4] }; q.e = Math.hypot(q.x - c.x, q.y - c.y); L.push(q); } }); L.sort((p, q) => p.e - q.e);
    const O = []; for (const q of L) if (O.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > (o.w + q.w) * 0.42)) O.push(q); if (O.length) { const h = O[0]; O.sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y)); } lotMemo.set(i, O); }
  return lotMemo.get(i).slice(0, n);
}
export const ART = { house: 'house', shop: 'shop', lease: 'pump', gym: 'lab', watch: 'tower', yard: 'garage', safe: 'vault' };
const ORDER = ['house', 'shop', 'watch', 'lease', 'gym', 'yard', 'safe'];
function want() { // every building that should stand on the map right now
  const L = []; for (const p of s.seats) { const S = lots(p.home, 7); ORDER.forEach((k, n) => { if (!S[n]) return; const up = p.q[0] && p.q[0].k === k && p.q[0].end != null; L.push({ i: p.home, o: p.n, k, t: ART[k], l: p.b[k], r: S[n], up: up ? Math.min(3, Math.floor(4 * (s.t - p.q[0].from) / Math.max(1e-6, p.q[0].end - p.q[0].from))) : null }); }); }
  for (const i of R.map().ids) { const o = s.own[i], b = s.blk[i]; if (!R.isGang(o) && s.seats[o].home === i) continue; const T = b.hide ? ['bunker', 'tower', 'garage'] : R.isGang(o) ? [] : [...(s.seats[o].posts.includes(i) ? ['tower', 'garage'] : []), ...['shop', 'house', 'tower', 'yard'].slice(0, b.l - 1)]; lots(i, T.length).forEach((r, n) => L.push({ i, o, t: T[n], l: b.hide ? 4 : 1 + b.l, r, up: null })); }
  return L;
}
const baked = new Map(); let tops = [];
function bake(q) {
  let r = q.r; if (Math.cos((r.a * Math.PI) / 180) > 0) r = { ...r, a: r.a + 180 }; const key = [q.t, q.l, r.x.toFixed(1), r.y.toFixed(1), q.o, q.up, uni.sun.value.x.toFixed(2)].join('|'); let b = baked.get(key); if (b) return b;
  const out = pen(); out.rich = q.k != null; const h = drawBase(out, r, q.i, q.t, q.l, Math.abs(Math.round(r.x * 7 + r.y * 3)) % 997, rgb(colour(q.o)).map((v) => v * 255), q.up == null ? null : (q.up + 0.5) / 4); b = seal(out, h); if (baked.size > 300) baked.delete(baked.keys().next().value); baked.set(key, b); return b;
}
const wipe = (g) => { for (const m of [...g.children]) { g.remove(m); m.geometry.dispose(); } };
export function sync(state, force) { // redraw only what changed
  s = state; if (!world.bMat || !s) return; const ids = R.map().ids; for (const i of ids) { const o = s.own[i], k = shown.get(i) ?? (R.isGang(o) ? 7 : o + 1); if (world.owner(i) !== k) setOwner(i, k); }
  const L = want(), key = JSON.stringify(L.map((q) => [q.i, q.o, q.t, q.l, q.up])) + uni.sun.value.x.toFixed(2); if (!force && key === sig) { place(); return; } sig = key;
  mats(); wipe(built); war.hide.clear(); war.rects.length = 0; tops = []; const B = L.map((q) => { for (const b of under(q.r)) war.hide.add(b); war.rects.push({ ...q.r, f: 0 }); const b = bake(q); tops.push({ ...q, h: b.h }); return b; }); if (B.length) join(built, B); clear(); place(); redraw();
}
export const pieces = () => tops;

// ---------- flags ----------
const shown = new Map(); // a block mid-fight keeps its old colours until the show is over
const FLAG = (() => { const o = boxes(); o.box(-0.18, 0.18, 0, 17, -0.18, 0.18, 0); o.box(-0.4, 0.4, 17, 17.8, -0.4, 0.4, 0); for (let i = 0; i < 8; i++) for (const [e, f] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const u = (i + e) / 8; o.p.push(0.2 + u * 9, 10.6 + f * 5.8, 0); o.n.push(0, 0, 1); o.a.push(1, u); } return geom({ position: [o.p, 3], normal: [o.n, 3], aux: [o.a, 2] }); })();
const flagMat = new THREE.ShaderMaterial({ uniforms: Object.assign(U, { big: { value: 1 }, yaw: { value: 0 } }), ...SOLID,
  vertexShader: 'attribute vec4 inst; attribute vec3 icol; attribute vec2 aux; uniform float big,time,yaw; varying vec3 c; varying float li; void main(){ vec3 p=position; li=1.; c=icol; if(aux.x>.5){ float f=aux.y*6.-time*4.2+inst.x; p.z+=sin(f)*aux.y*1.1; p.y+=sin(f*.5)*aux.y*.35-aux.y*.5; li=.93+.24*cos(f)*aux.y; } else c=vec3(.80,.82,.82); p.xz=vec2(p.x*cos(yaw)-p.z*sin(yaw),p.x*sin(yaw)+p.z*cos(yaw)); gl_Position=projectionMatrix*viewMatrix*vec4(p*inst.w*big+inst.xyz,1.); }',
  fragmentShader: `${HAZE} varying vec3 c; varying float li; void main(){ gl_FragColor=vec4(c*li*mix(1.,.62,night),1.); }` });
const ownerOf = (i) => shown.get(i) ?? s.own[i];
function place() {
  const inst = [], col = []; for (const i of R.map().ids) { const o = s.own[i], k = shown.has(i) ? shown.get(i) - 1 : R.isGang(o) ? 6 : o, home = k < 6 && s.seats[k] && s.seats[k].home === i; if (k === 6 && !s.blk[i].hide) continue; const T = home ? tops.find((q) => q.i === i) : null, c = T ? T.r : spot(i); inst.push(c.x, T ? T.h : 0, -c.y, home ? 1.5 : s.blk[i].hide ? 1.1 : 0.9); col.push(...rgb(k === 6 ? GANG : COLOURS[k])); }
  if (flags) { scene.remove(flags); flags.geometry.dispose(); } if (!inst.length) return; flags = new THREE.Mesh(instanced(FLAG, { inst: [inst, 4], icol: [col, 3] }), flagMat); flags.renderOrder = 12; flags.frustumCulled = false; scene.add(flags); redraw();
}

// ---------- name plates that sit on the map ----------
const box = document.getElementById('plates'), v3 = new THREE.Vector3(); let plates = []; export const taps = { plate: null };
export function setPlates(L) { // [{ i, html, cls, far }]
  const key = JSON.stringify(L); if (box.dataset.key === key) return; box.dataset.key = key; box.textContent = ''; plates = L.map((q) => { const e = document.createElement('button'); e.className = `plate ${q.cls || ''}`; e.innerHTML = q.html; if (q.c) e.style.setProperty('--c', q.c); e.onclick = () => taps.plate && taps.plate(q.i); box.append(e); const T = tops.filter((t) => t.i === q.i), c = T[0] ? T[0].r : spot(q.i); return { ...q, e, x: c.x, y: c.y, h: Math.max(18, ...T.map((t) => t.h)) + 14, w: e.offsetWidth }; }); redraw();
}
function step() {
  U.big.value = Math.min(4.2, Math.max(1, cam.d / 620)); U.yaw.value = -cam.a; trim();
  const W = innerWidth, H = innerHeight, used = []; for (const p of plates) { v3.set(p.x, p.h * Math.max(1, U.big.value * 0.75), -p.y).project(camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, on = v3.z < 1 && x > -40 && x < W + 40 && y > 40 && y < H && cam.d < (p.far || 1e9) && !used.some((u) => Math.abs(u.x - x) < (u.w + p.w) / 2 + 2 && Math.abs(u.y - y) < 26); if (on) { used.push({ x, y, w: p.w }); p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } if (on !== p.on) { p.e.style.visibility = on ? 'visible' : 'hidden'; p.on = on; } }
}
const before = hooks.drawn; hooks.drawn = (now) => { before && before(now); if (s) step(); };

// ---------- the fight: trucks roll in, both crews go at it, somebody runs ----------
const MAN = (() => { const m = boxes(); m.box(-0.16, 0.16, 0, 0.9, 0.05, 0.33, 0, 1); m.box(-0.16, 0.16, 0, 0.9, -0.33, -0.05, 0, -1); m.box(-0.24, 0.24, 0.85, 1.6, -0.42, 0.42, 1); m.box(-0.13, 0.13, 0.85, 1.55, 0.44, 0.66, 1, -0.7); m.box(-0.13, 0.13, 0.85, 1.55, -0.66, -0.44, 1, 0.7); m.box(-0.22, 0.22, 1.62, 2.0, -0.22, 0.22, 2); m.box(-0.25, 0.32, 1.92, 2.1, -0.25, 0.25, 3); m.box(0.1, 1.15, 0.92, 1.06, 0.48, 0.62, 4); return geom({ position: [m.p, 3], normal: [m.n, 3], aux: [m.a, 2] }); })();
const RIG = (() => { const t = boxes(); for (const x of [-2.0, 1.9]) for (const z of [-1, 1]) t.box(x - 0.55, x + 0.55, 0, 1.1, z * 1.05 - 0.2, z * 1.05 + 0.2, 0); t.box(-3.2, 3.1, 0.6, 1.3, -1.05, 1.05, 4); t.box(1.1, 3.0, 1.3, 1.9, -1.0, 1.0, 1); t.box(-0.1, 1.5, 1.3, 2.75, -0.95, 0.95, 1); t.box(0.0, 1.58, 1.9, 2.5, -1.0, 1.0, 0); t.box(-0.05, 1.2, 2.72, 2.85, -0.97, 0.97, 1); t.box(-3.2, -0.3, 1.3, 3.1, -1.1, 1.1, 3); t.box(-3.25, -0.25, 1.9, 2.4, -1.14, 1.14, 1); t.box(3.0, 3.35, 0.6, 1.7, -1.1, 1.1, 0); return geom({ position: [t.p, 3], normal: [t.n, 3], aux: [t.a, 2] }); })();
const body = (tall) => new THREE.ShaderMaterial({ uniforms: U, ...SOLID, vertexShader: `attribute vec4 inst; attribute vec4 icol; attribute vec2 aux; varying vec3 n,c; void main(){ vec3 p=position; float down=icol.a; ${tall ? 'float ph=inst.w, st=step(.01,abs(ph)); float hip=aux.x>.5?1.5:.9; p.x+=sin(ph)*aux.y*(hip-p.y)*.75*st; float a=down*1.45; p.xy=vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a)); p*=3.;' : 'p*=2.1;'} float s=sin(inst.z),k=cos(inst.z); gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k+p.z*s+inst.x,p.y+.15,-p.x*s+p.z*k+inst.y,1.); n=vec3(normal.x*k+normal.z*s,normal.y,-normal.x*s+normal.z*k); ${tall ? 'c=aux.x<.5?vec3(.10,.12,.15):aux.x<1.5?icol.rgb*.92:aux.x<2.5?vec3(.80,.60,.47):aux.x<3.5?mix(icol.rgb,vec3(1.),.55):vec3(.30,.27,.22);' : 'c=aux.x<.5?vec3(.10,.12,.14):aux.x<1.5?icol.rgb:aux.x<3.5?vec3(.86,.87,.85):vec3(.24,.27,.29);'} }`, fragmentShader: unitFrag });
const puffs = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'attribute vec4 inst,icol; varying vec2 q; varying vec4 c; void main(){ q=position.xy*2.; c=icol; vec4 v=viewMatrix*vec4(inst.xyz,1.); v.xy+=position.xy*2.*inst.w; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 q; varying vec4 c; void main(){ float r=length(q); if(r>1.) discard; gl_FragColor=vec4(c.rgb,c.a*pow(1.-r,.8)); }' });
const QUAD = geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] });
let show = null; export const showing = () => !!show;
export function skipShow() { show && show.end(); }
export function fight(f, state, { onEnd, before: was } = {}) { // f = a fight from the rules. was = who the block looked like it belonged to
  if (show) show.end(); s = state; const i = f.i, c = spot(i), L = lots(i, 1)[0] || { ...c, w: 40, d: 40 }, at = { x: L.x, y: L.y };
  const ac = R.isGang(f.by) ? GANG : COLOURS[f.by], dc = R.isGang(f.vs) ? GANG : COLOURS[f.vs], from = f.by === null || R.isGang(f.by) ? { x: c.x + (c.x > 0 ? 900 : -900), y: c.y + 300 } : spot(f.kind === 'answer' && f.vs != null ? f.by : s.seats[f.by].home);
  // the crew that shows up: the attacker, or on an answer the owner coming back
  const come = f.kind === 'answer' ? { c: dc, from: spot(s.seats[f.vs].home), win: !f.win, n: f.crew } : { c: ac, from, win: f.win, n: f.crew || 24 }, stay = { c: f.kind === 'answer' ? ac : dc };
  let P = null; let tail = 0; try { const w = street(window.pcw.fx().net, come.from, at, i); P = w.p; tail = w.tail; } catch { /* no roads yet */ } if (!P || P.length < 2) P = [[at.x - 200, at.y - 60], [at.x - 20, at.y]];
  const len = [0]; for (let k = 1; k < P.length; k++) len.push(len[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const total = len.at(-1), run = Math.min(230, total); const on = (d) => { d = Math.max(0, Math.min(total, d)); let k = 1; while (k < len.length - 1 && len[k] < d) k++; const a = P[k - 1], b = P[k], t = (d - len[k - 1]) / (len[k] - len[k - 1] || 1); return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const stop = on(total - tail - 17), nT = Math.max(2, Math.min(5, Math.ceil(come.n / 9))), dir = stop.a, far = 34, mid = { x: stop.x + Math.cos(dir) * far * 0.5, y: stop.y + Math.sin(dir) * far * 0.5 }; // they meet on the street, in the open
  const nA = Math.min(22, Math.max(6, Math.round(come.n / 2))), nD = Math.min(20, Math.max(5, Math.round((f.kind === 'answer' ? f.A : f.D) / 2))), men = []; const cs = Math.cos(dir), sn = Math.sin(dir);
  for (let k = 0; k < nA + nD; k++) { const a = k < nA, n = a ? k : k - nA, N = a ? nA : nD, row = Math.floor(n / 4), cN = Math.min(4, N - row * 4), v = (n % 4 - (cN - 1) / 2) * 4.2 + (rand(k, 3) - 0.5) * 1.4, u = (a ? -9 - row * 4.6 : 9 + row * 4.6) + (rand(k, 7) - 0.5) * 4; men.push({ a, x: mid.x + cs * u - sn * v, y: mid.y + sn * u + cs * v, out: a ? on(total - tail - 31 - 16 - (k % nT) * 15) : { x: mid.x + cs * (u + 26) - sn * v, y: mid.y + sn * (u + 26) + cs * v }, ph: rand(k, 1) * 6, fall: rand(k, 5) }); }
  const lose = come.win ? (m) => !m.a : (m) => m.a, col = (h) => rgb(h), inst = new Float32Array(men.length * 4), icol = new Float32Array(men.length * 4), ri = new Float32Array(nT * 4), rc = new Float32Array(nT * 4), NP = 70, pi = new Float32Array(NP * 4), pc = new Float32Array(NP * 4);
  men.forEach((m, k) => icol.set([...col(m.a ? come.c : stay.c), 0], k * 4)); for (let k = 0; k < nT; k++) rc.set([...col(come.c), 0], k * 4);
  const g = new THREE.Group(), mk = (base, a, b, mat, o) => { const m = new THREE.Mesh(instanced(base, { inst: [a, 4], icol: [b, 4] }), mat); m.renderOrder = o; m.frustumCulled = false; g.add(m); return m; }, mm = mk(MAN, inst, icol, body(true), 10), mr = mk(RIG, ri, rc, body(false), 10), mp = mk(QUAD, pi, pc, puffs, 14); scene.add(g);
  const old = world.owner(i), T0 = 2.0, T1 = 5.6, T2 = 7.6; let t0 = 0, ended = false; if (was != null) { shown.set(i, was); setOwner(i, was); place(); }
  flyTo({ x: mid.x, y: mid.y - 8, d: 200, a: 0 });
  const upd = (m) => { for (const k of ['inst', 'icol']) m.geometry.attributes[k].needsUpdate = true; };
  function frame(now) {
    if (ended) return; t0 ||= now; const t = (now - t0) / 1000, ease = (q) => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    const A = mm.geometry.attributes.inst.array, C = mm.geometry.attributes.icol.array, Q = mr.geometry.attributes.inst.array, X = mp.geometry.attributes.inst.array, Y = mp.geometry.attributes.icol.array;
    for (let k = 0; k < nT; k++) { let d = total - tail - 31 - 16 - run + run * ease(t / T0) - k * 15; if (!come.win && t > T1 + 0.6) d -= ease((t - T1 - 0.6) / 1.6) * 160; const p = on(d); Q.set([p.x, -p.y, p.a, 1], k * 4); }
    men.forEach((m, k) => { const e = ease((t - T0 + 0.4 - (k % 5) * 0.08) / 1.1), back = lose(m) ? ease((t - T1) / 1.6) : 0, gone = m.a ? m.out : { x: m.x + cs * 60, y: m.y + sn * 60 }; let x = m.out.x + (m.x - m.out.x) * e, y = m.out.y + (m.y - m.out.y) * e; const fell = m.fall < (lose(m) ? 0.45 : 0.16) ? ease((t - T0 - 1.2 - m.fall * 6) * 3) : 0; if (!fell) { x += (gone.x - x) * back; y += (gone.y - y) * back; } if (m.a && t < T0 - 0.35) y = 1e6; const moving = (e > 0.02 && e < 0.98) || (back > 0.02 && back < 0.98); const face = (m.a ? dir : dir + Math.PI) + (back > 0.02 ? Math.PI : 0); A.set([x, -y, face, moving && !fell ? t * 13 + m.ph : 0], k * 4); C[k * 4 + 3] = fell; });
    for (let k = 0; k < NP; k++) { const fire = t > T0 + 0.8 && t < T1 + 0.2, cyc = (t * 2.6 + rand(k, 2) * 7) % 1, sh = men[Math.floor(rand(k, Math.floor(t * 2.6 + rand(k, 2) * 7)) * men.length)], smoke = k % 3 === 0; if (!fire || !sh) { X[k * 4 + 1] = -999; Y[k * 4 + 3] = 0; continue; } const f2 = (sh.a ? 1 : -1) * (smoke ? 5 + cyc * 6 : 4 + cyc * 22); X.set([sh.x + cs * f2, smoke ? 4 + cyc * 7 : 3.4, -(sh.y + sn * f2), smoke ? 2 + cyc * 4 : cyc < 0.3 ? 1.5 : 0.7], k * 4); Y.set(smoke ? [0.75, 0.74, 0.72, 0.42 * (1 - cyc)] : [1, 0.82, 0.35, 1 - cyc * 0.8], k * 4); }
    for (const m of [mm, mr, mp]) upd(m); redraw(); if (t > T1 && shown.has(i)) { shown.delete(i); if (onEnd && onEnd.turn) onEnd.turn(); sync(s, true); } if (t > T2) { end(); return; } requestAnimationFrame(frame);
  }
  function end() { if (ended) return; ended = true; show = null; shown.delete(i); scene.remove(g); for (const m of [mm, mr, mp]) { m.geometry.dispose(); if (m !== mp) m.material.dispose(); } sync(s, true); redraw(); onEnd && (onEnd.done || onEnd)(); }
  show = { end }; if (still.matches) setTimeout(end, 400); else requestAnimationFrame(frame);
}

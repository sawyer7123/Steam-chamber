// The turf war on the map: outfits holding real blocks, glowing front lines, walled bases, banners, crews, convoys and a block under attack.
// It draws whatever the rules say right now (window.pcwGame.S) and never changes the game itself.
import * as R from './rules.js';
import { drawBase, drawCorner, drawFence, drawGate } from './base-art.js';
import { rand } from './arch.js';
import { gunRange, isGun } from './raid-sim.js';
import { clear, survey, under, war } from './lots.js';
import { THREE, Builder, cam, camera, flyTo, groundAt, hooks, inside, ray, redraw, scene, setOwner, uni, world } from './map.js';

const OUTFITS = [null,
  { name: 'Your outfit', color: 0xffb21a, note: '' },
  { name: "Dozer's Outfit", color: 0xe8336d, note: '' },
  { name: 'Northside Crew', color: 0x19b7e6, note: '' },
  { name: 'Border Kings', color: 0x9a6bff, note: '' },
];
const RED = 5, rgb = (o) => (o === RED ? [1, 0.2, 0.12] : [(OUTFITS[o].color >> 16) / 255, ((OUTFITS[o].color >> 8) & 255) / 255, (OUTFITS[o].color & 255) / 255]), b255 = (o, k = 1) => rgb(o).map((v) => Math.min(255, v * 255 * k));
const HAZE = 'uniform float night; uniform vec3 amb,sunC,sun;';
const group = new THREE.Group(); scene.add(group);
const add = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; m.matrixAutoUpdate = false; group.add(m); return m; };
const geom = (attrs) => { const g = new THREE.BufferGeometry(); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; };
const SOLID = { transparent: true, blending: THREE.NoBlending, forceSinglePass: true, side: THREE.DoubleSide };
const FLAT = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true };

// ================= crests, painted once into one picture =================
const CELL = 256, atlas = document.createElement('canvas'); atlas.width = CELL * 4; atlas.height = CELL * 2;
function crest(g, o, x, y, s, cloth) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); const css = `#${OUTFITS[o].color.toString(16).padStart(6, '0')}`;
  if (cloth) { g.fillStyle = css; g.fillRect(0, 0, 100, 100); g.fillStyle = '#0c1517'; g.fillRect(0, 0, 100, 7); g.fillRect(0, 93, 100, 7); }
  const ink = cloth ? '#0c1517' : css; g.fillStyle = g.strokeStyle = ink; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round'; const poly = (P) => { g.beginPath(); P.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); };
  if (o === 1) { // pumpjack
    poly([[16, 78], [84, 78], [84, 85], [16, 85]]); poly([[46, 36], [56, 36], [70, 78], [60, 78], [51, 48], [42, 78], [32, 78]]); g.lineWidth = 9; g.beginPath(); g.moveTo(24, 42); g.lineTo(80, 28); g.stroke(); poly([[14, 32], [27, 28], [31, 50], [20, 56]]); g.lineWidth = 4; g.beginPath(); g.moveTo(18, 50); g.lineTo(18, 80); g.stroke(); g.beginPath(); g.arc(79, 38, 10, 0, 7); g.fill();
  } else if (o === 2) { // bull skull
    poly([[36, 34], [64, 34], [68, 54], [58, 84], [42, 84], [32, 54]]); g.lineWidth = 9; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(50 + k * 14, 38); g.quadraticCurveTo(50 + k * 38, 42, 50 + k * 38, 16); g.stroke(); } g.fillStyle = cloth ? css : '#0c1517'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(50 + k * 9, 52, 4.5, 6.5, k * 0.4, 0, 7); g.fill(); } poly([[46, 74], [54, 74], [50, 66]]);
  } else if (o === 3) { // north star
    poly([[50, 12], [58, 42], [88, 50], [58, 58], [50, 88], [42, 58], [12, 50], [42, 42]]); g.lineWidth = 5; g.beginPath(); g.arc(50, 50, 28, 0, 7); g.stroke();
  } else { // crown over the border line
    poly([[18, 66], [14, 28], [34, 46], [50, 20], [66, 46], [86, 28], [82, 66]]); poly([[18, 72], [82, 72], [82, 82], [18, 82]]);
  } g.restore();
}
function paintAtlas() {
  const g = atlas.getContext('2d'); g.clearRect(0, 0, atlas.width, atlas.height); for (let o = 1; o < 5; o++) crest(g, o, (o - 1) * CELL, 0, CELL, true);
  // spray paint: soft, uneven, with a few drips
  for (let o = 1; o < 3; o++) { const x = (o + 1) * CELL; g.save(); g.beginPath(); g.rect(x, CELL, CELL, CELL); g.clip(); g.shadowColor = `#${OUTFITS[o].color.toString(16).padStart(6, '0')}`; g.shadowBlur = 12; crest(g, o, x + 28, CELL + 28, 200, false); g.restore(); }
  g.fillStyle = '#12191b'; g.fillRect(0, CELL, CELL * 2, CELL); crest(g, 2, 14, CELL + 48, 150, false); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '800 40px Overpass, Arial Black, sans-serif'; g.fillText("DOZER'S", 176, CELL + 82, 320); g.font = '800 66px Overpass, Arial Black, sans-serif'; g.fillStyle = '#ff4b82'; g.fillText('TURF NOW', 174, CELL + 140, 322); g.fillStyle = '#fff'; g.font = '600 27px Overpass, Arial, sans-serif'; g.fillText('Took it Tuesday. Keep driving.', 24, CELL + 218, 470);
}
paintAtlas(); const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
document.fonts && document.fonts.load('800 40px Overpass').then(() => { paintAtlas(); tex.needsUpdate = true; redraw(); }).catch(() => {});
const U = { ...uni, atlas: { value: tex }, big: { value: 1 }, yaw: { value: 0 } };

// ================= who holds what =================
let sites = [], own = new Map(), fight = null, old = null;
const mid = (i) => { const c = world.turf.tiles[i].c; return { x: c[0] / 10, y: c[1] / 10 }; }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tileAt = (x, y) => near.find((i) => { const c = world.turf.tiles[i].c; return Math.abs(c[0] / 10 - x) < 900 && Math.abs(c[1] / 10 - y) < 900 && inside(world.turf.tiles[i].ring, x, -y, 0); }); let near = [];
let foe = 2; const game = () => window.pcwGame, foeSite = () => sites.find((s) => s.o === foe) || { x: sites[0].x + 260, y: sites[0].y + 160, gates: [], posts: [] };
function deal() { // the board as the rules have it
  const S = game().S, T = world.turf.tiles, at = mid(S.home); if (old) { for (const i of old.keys()) if (!S.own[i]) setOwner(i, 0); } else T.forEach((_, i) => { if (world.owner(i)) setOwner(i, 0); }); own = new Map(Object.entries(S.own).map(([i, o]) => [+i, o]));
  near = T.map((_, i) => i).filter((i) => own.has(i) || dist(mid(i), at) < 3200); const H = R.rect('hq', S.b.find((q) => q.t === 'hq')); sites = [{ o: 1, i: S.home, x: H.x, y: H.y }, ...Object.entries(S.hqs).map(([o, i]) => ({ o: +o, i, ...mid(i) }))];
  const h = S.hits[0]; fight = h ? h.i : null; foe = h ? h.o : 2; for (const [i, o] of own) setOwner(i, o); old = own;
}

// ================= front lines: a wall of light wherever an outfit's land ends =================
const inset = (P, w) => { const n = P.length; return P.map((p, k) => { const a = P[(k + n - 1) % n], b = P[(k + 1) % n], l = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, m = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, u = [(p[0] - a[0]) / l, (p[1] - a[1]) / l], v = [(b[0] - p[0]) / m, (b[1] - p[1]) / m]; let x = -u[1] - v[1], z = u[0] + v[0]; const q = Math.hypot(x, z) || 1; x /= q; z /= q; const c = Math.max(0.5, x * -u[1] + z * u[0]); return [p[0] + (x / c) * w, p[1] + (z / c) * w]; }); };
function frontLines() {
  const pos = [], aux = [], col = [];
  for (const [i, o] of own) { const P = inset(world.turf.tiles[i].ring, 0.4), C = rgb(i === fight ? RED : o); let u = 0;
    for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, n = Math.max(1, Math.round(L / 30));
      for (let j = 0; j < n; j++) { const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n], q = [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n], l = L / n, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; let other; for (const r of [22, 34]) other ??= tileAt(mx + nx * r, -(mz + nz * r)); const same = i !== fight && other != null && own.get(other) === o && other !== fight; if (!same) for (const [e, h] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const v = e ? q : p; pos.push(v[0], h, v[1]); aux.push(u + e * l, h); col.push(...C); } u += l; } } }
  add(geom({ position: [pos, 3], aux: [aux, 2], color: [col, 3] }), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: 'attribute vec2 aux; attribute vec3 color; uniform float big; varying vec2 q; varying vec3 c; void main(){ q=aux; c=color; vec3 p=position; p.y*=6.5*big; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform float time,night,tint; varying vec2 q; varying vec3 c; void main(){ float up=1.-q.y, base=smoothstep(.86,.95,up); float run=.5+.5*sin(q.x*.16-time*2.2); float a=pow(up,1.7)*(.40+.16*run)+base*.55; gl_FragColor=vec4(mix(c,vec3(1.),base*.45)*(1.+night*.15),min(a,.95)*tint); }' }), 11);
}

// ================= big buildings on the real lots =================
// Every building is baked once into plain arrays, then all of them are joined into a few meshes, so a full base costs a handful of draw calls.
const baked = new Map(), mine = new THREE.Group(), hand = new THREE.Group(); scene.add(mine, hand); const COL = [null, [255, 178, 26], [226, 52, 104], [34, 166, 214], [148, 104, 236]];
const wipe = (g) => { for (const m of [...g.children]) { g.remove(m); m.geometry.dispose(); } };
function pen() { // the paper a building is drawn on: solid parts, flat ground, shadow, rocking parts, smoke
  const sun = uni.sun.value, sy = Math.max(0.05, sun.y);
  const kx = -sun.x / sy, kz = -sun.z / sy, sh = [];
  const shadowLimit = 23 / Math.max(1, Math.hypot(kx, kz));
  let y = 0.085;
  return { solid: new Builder(), pad: new Builder(), sh, moves: [], puffs: [], shadow(P, h) { if (!(h > 0) || P.length < 3) return; h = Math.min(h, 24, shadowLimit); y = Math.max(0.055, y - 0.0004); const S = [...P, ...P.map(([x, z]) => [x + kx * h, z + kz * h])].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (Q) => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }, L = [...half(S), ...half(S.reverse())]; for (let i = 1; i < L.length - 1; i++) for (const k of [0, i, i + 1]) sh.push(L[k][0], y, L[k][1]); } };
}
const flatten = (B) => ({ p: new Float32Array(B.p), n: new Int8Array(B.n.map((v) => v * 127)), c: new Uint8Array(B.c), a: new Float32Array(B.a) });
function seal(out, h) { // moving parts carry their own pivot
  const M = new Builder(), piv = [], ax = []; for (const m of out.moves) { for (const k of ['p', 'n', 'c', 'a']) for (const v of m.B[k]) M[k].push(v); for (let i = 0; i < m.B.p.length / 3; i++) { piv.push(...m.at); ax.push(...m.ax, (m.at[0] * 0.37) % 6.28); } }
  return { solid: flatten(out.solid), pad: flatten(out.pad), sh: new Float32Array(out.sh), move: { ...flatten(M), piv: new Float32Array(piv), ax: new Float32Array(ax) }, puffs: out.puffs, h };
}
function bake(t, l, r, tile, o, seed, prog, rich = true) {
  if (Math.cos(r.a * Math.PI / 180) > 0) r = { ...r, a: r.a + 180 }; // fronts face the player
  const key = [t, l, r.x.toFixed(1), r.y.toFixed(1), r.a, o, prog == null ? '' : Math.floor(prog * 4), uni.sun.value.x.toFixed(2)].join('|'); let b = baked.get(key); if (b) return b;
  const out = pen(); out.rich = rich; const h = drawBase(out, r, tile, t, l, seed, COL[o], prog); b = seal(out, h); if (baked.size > 260) baked.delete(baked.keys().next().value); baked.set(key, b); return b;
}
const glue = (L, T) => { const o = new T(L.reduce((a, q) => a + q.length, 0)); let i = 0; for (const q of L) { o.set(q, i); i += q.length; } return o; };
let padMat, moveMat, shadeMat, puffMat;
function mats() {
  if (padMat) return; padMat = Object.assign(world.bMat.clone(), { uniforms: uni, depthWrite: false, depthTest: false }); shadeMat = new THREE.MeshBasicMaterial({ color: 0x141c28, transparent: true, opacity: 0.38, depthTest: true, depthWrite: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, forceSinglePass: true });
  moveMat = Object.assign(world.bMat.clone(), { uniforms: uni }); moveMat.vertexShader = `uniform float time; attribute vec3 piv,ax; vec3 rock(){ float a=sin(time*1.5+ax.z)*.30; vec3 p=position-piv; float u=dot(p.xz,ax.xy); p.xz+=ax.xy*(u*(cos(a)-1.)-p.y*sin(a)); p.y=u*sin(a)+p.y*cos(a); return p+piv; }\n${world.bMat.vertexShader.replace('vP=position', 'vP=rock()').replace('vec4(position,1.)', 'vec4(rock(),1.)')}`;
  puffMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 base; attribute vec3 aux; uniform float time; varying vec2 q; varying float t,f,sd; void main(){ f=base.w; sd=aux.y; float s=aux.z; t=fract(aux.x+time*(f>1.5?1.7:f>.5?.9:.10)); vec3 o; float r; if(f>1.5){ o=vec3(0.); r=(3.+2.*sin(time*23.+sd*40.))*s; } else if(f>.5){ o=vec3(sin(time*5.+sd*6.)*.5+t*2.,t*7.,0.)*s; r=2.9*(1.-t*.75)*s; } else { o=vec3(t*26.+(sd-.5)*4.,t*34.,-t*12.)*s; r=(2.4+t*11.)*s; } vec4 v=viewMatrix*vec4(base.xyz+o,1.); q=position.xy*2.; v.xy+=position.xy*r*2.; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float night; varying vec2 q; varying float t,f,sd; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ float r=length(q); if(r>1.) discard; if(f>1.5){ float a=pow(1.-r,2.5)*(.35+.65*step(.45,h(vec2(floor(t*9.),sd)))); gl_FragColor=vec4(vec3(.45,.85,1.)*a,a*.2); return; } if(f>.5){ float a=pow(1.-r,1.4)*(1.-t*.6); vec3 c=mix(vec3(1.,.9,.5),vec3(1.,.32,.06),clamp(t*1.4+r*.5,0.,1.)); gl_FragColor=vec4(c*a*1.35,a*.3); return; } float k=n(q*1.8+sd*9.)*.65+n(q*4.+sd*4.)*.35, a=smoothstep(1.,.1,r+(k-.5)*.75)*smoothstep(0.,.08,t)*pow(1.-t,1.3)*.55; vec3 c=mix(vec3(.62,.64,.66),vec3(.90,.91,.92),k)*mix(1.,.34,night); gl_FragColor=vec4(c*a,a); }' });
}
// Big joined meshes are cut into map squares, so what is off screen is skipped, and sorted large to small, so far-off squares leave out bits too small to see.
const cells = new Set(), CELL_M = 420;
function carve(g, e, mat, order) {
  const P = e.attributes.position.array, n = P.length / 9, box = new Map(), size = new Float32Array(n);
  for (let t = 0; t < n; t++) { const o = t * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8]; size[t] = Math.sqrt(Math.max((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, (cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2, (ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2)); const k = `${Math.floor((ax + bx + cx) / 3 / CELL_M)}_${Math.floor((az + bz + cz) / 3 / CELL_M)}`; let q = box.get(k); if (!q) box.set(k, q = []); q.push(t); }
  for (const T of box.values()) {
    T.sort((a, b) => size[b] - size[a]); const q = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(e.attributes)) { const w = a.itemSize * 3, src = a.array, out = new src.constructor(T.length * w); T.forEach((t, i) => { for (let j = 0; j < w; j++) out[i * w + j] = src[t * w + j]; }); q.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); }
    q.computeBoundingSphere(); const m = new THREE.Mesh(q, mat); m.renderOrder = order; m.matrixAutoUpdate = false; m.userData.size = Float32Array.from(T, (t) => size[t]); g.add(m); cells.add(m);
  }
  e.dispose();
}
function trim() { // how much of each square is worth drawing from here
  const k = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, world.size.h), E = camera.position;
  for (const m of cells) { if (!m.parent) { cells.delete(m); continue; } const b = m.geometry.boundingSphere, d = Math.max(60, b.center.distanceTo(E) - b.radius), min = d * k * 1.6, S = m.userData.size; let lo = 0, hi = S.length; while (lo < hi) { const j = (lo + hi) >> 1; if (S[j] >= min) lo = j + 1; else hi = j; } m.geometry.setDrawRange(0, lo * 3); }
}
function join(g, L, whole = false) { // a list of baked buildings becomes one set of meshes
  mats(); const put = (parts, mat, order, extra) => { if (!parts.some((q) => q.p.length)) return; const e = new THREE.BufferGeometry(), at = (k, T, n, norm) => new THREE.BufferAttribute(glue(parts.map((q) => q[k]), T), n, norm); e.setAttribute('position', at('p', Float32Array, 3)); e.setAttribute('normal', at('n', Int8Array, 3, true)); e.setAttribute('color', at('c', Uint8Array, 3, true)); e.setAttribute('aux', at('a', Float32Array, 4)); if (extra) { e.setAttribute('piv', at('piv', Float32Array, 3)); e.setAttribute('ax', at('ax', Float32Array, 3)); } if (!whole && !extra) { carve(g, e, mat, order); return; } const m = new THREE.Mesh(e, mat); m.renderOrder = order; m.frustumCulled = false; g.add(m); };
  put(L.map((b) => b.pad), padMat, 8); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(glue(L.map((b) => b.sh), Float32Array), 3)); const m = new THREE.Mesh(s, shadeMat); m.renderOrder = 9; m.frustumCulled = false; g.add(m); put(L.map((b) => b.solid), world.bMat, 10); put(L.map((b) => b.move), moveMat, 10, 1);
  const base = [], aux = []; for (const b of L) for (const [x, y, z, k, size] of b.puffs) { const n = k === 0 ? 8 : k === 1 ? 5 : 1; for (let i = 0; i < n; i++) { base.push(x, y, z, k); aux.push(i / n, rand(x + i, z), size); } } if (base.length) { const e = new THREE.Mesh(instanced(geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] }), { base: [base, 4], aux: [aux, 3] }), puffMat); e.renderOrder = 13; e.frustumCulled = false; g.add(e); }
}

// ---------- the other outfits: a full base at each HQ, a few buildings on everything else they hold ----------
const plans = new Map(), pickOf = (L, k) => L[Math.floor(rand(k, 9) * L.length)];
function layout(i, o, boss) {
  const team = boss && game().S.rb?.[o], key = `${i}|${o}|${boss}|${team ? JSON.stringify(team) : ''}`; if (plans.has(key)) return plans.get(key); const T = world.turf.tiles[i], out = [], full = new Set();
  const free = (t, near) => { const [w, d] = R.B[t].size; let b = null, m = 1e9; T.g.forEach((g, k) => { for (let x = 0; x + w <= g[5]; x++) for (let y = 0; y + d <= g[6]; y++) { let ok = true; for (let e = 0; e < w; e++) for (let f = 0; f < d; f++) if (g[7][(y + f) * g[5] + x + e] !== '1' || full.has(`${k}|${x + e}|${y + f}`)) ok = false; if (!ok) continue; const p = { z: i, g: k, x, y }, r = R.rect(t, p), e = dist(r, near); if (e < m) { m = e; b = { p, r }; } } }); if (b) for (let e = 0; e < w; e++) for (let f = 0; f < d; f++) full.add(`${b.p.g}|${b.p.x + e}|${b.p.y + f}`); return b; };
  const add = (t, l, near) => { const b = free(t, near); if (b) out.push({ t, l, r: b.r }); return b && b.r; }, c = mid(i), K = ['shop', 'house', 'yard', 'grain', 'pump', 'garage', 'power', 'barracks', 'tank'];
  if (team) { let h = c; for (const q of team) { const r = add(q.t, Math.max(1, Math.min(10, q.l)), h); if (q.t === 'hq' && r) h = r; } }
  else if (boss) { const h = add('hq', 5 + (o % 3), c) || c; for (const [t, l] of [['tower', 6], ['refinery', 5], ['cannon', 6], ['barracks', 5], ['tank', 7], ['shop', 7], ['garage', 5], ['house', 7], ['tower', 5], ['cannon', 5], ['power', 5]]) add(t, l, h); }
  else for (let k = 0; k < 4; k++) { const a = rand(i, k) * 6.28; add(k ? pickOf(K, i * 3.1 + k * 7.7) : 'cannon', 3 + Math.floor(rand(i, k + 5) * 4), { x: c.x + Math.cos(a) * 110 * (k ? 1 : 0.2), y: c.y + Math.sin(a) * 110 * (k ? 1 : 0.2) }); }
  plans.set(key, out); return out;
}

// ---------- the fence runs along the outside of joined land, with a gate wherever a real street crosses it ----------
function edge(i, o, visit) {
  const T = world.turf.tiles[i], P = inset(T.ring, 1.4), n = P.length, blocks = (T.b || []).map((b) => { const Q = []; for (let k = 0; k < b.length; k += 2) Q.push([b[k] / 10, -b[k + 1] / 10]); return Q; });
  for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, m = Math.max(1, Math.round(L / 6)); let run = null; const flush = () => { if (run) visit(run); run = null; };
    for (let j = 0; j < m; j++) { const e = (j + 0.5) / m, x = a[0] + (b[0] - a[0]) * e, z = a[1] + (b[1] - a[1]) * e; let near2; for (const r of [20, 34]) near2 ??= tileAt(x + nx * r, -(z + nz * r)); const kind = near2 != null && own.get(near2) === o ? 0 : blocks.length && !blocks.some((Q) => inside(Q, x - nx * 5, z - nz * 5, 0)) ? 2 : 1; const s = [a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m], t = [a[0] + ((b[0] - a[0]) * (j + 1)) / m, a[1] + ((b[1] - a[1]) * (j + 1)) / m]; if (run && run.kind === kind) run.q = t; else { flush(); run = { kind, p: s, q: t, nx, nz }; } } flush(); }
}

let theirs = [], tops = new Map();

const fortTurnCos = Math.cos(35 * Math.PI / 180);
const fortStraightCos = Math.cos(12 * Math.PI / 180);

// edge() supplies x/z coordinates. A fort's +v in rules coordinates is
// (-sin(a), cos(a)), so its outward direction is (nx, -nz).
function fortAngle(nx, nz) {
  return Math.atan2(-nx, -nz) * 180 / Math.PI;
}

function fortConnected(a, b) {
  return Math.hypot(a.q[0] - b.p[0], a.q[1] - b.p[1]) < 0.05;
}

function gateDistance(x, y, g) {
  const dx = x - g.x, dy = y - g.y;
  const along = Math.max(0, Math.abs(dx * g.tx + dy * g.ty) - g.half);
  return Math.hypot(along, dx * g.ty - dy * g.tx);
}

// Clip in the gate's local frame, including short adjoining map edges.
// The cut ends sit inside the gate drums, leaving no exposed seam.
function drawClearFence(out, p, q, tile, color, level, gates) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const length = Math.hypot(dx, dy);
  let spans = [[0, 1]];
  for (const g of gates) {
    const x = p[0] - g.x, y = p[1] - g.y;
    if (Math.hypot(x, y) > length + g.half + 16) continue;
    let lo = 0, hi = 1;
    for (const [a, b, limit] of [
      [x * g.tx + y * g.ty, dx * g.tx + dy * g.ty, g.half + 10],
      [x * g.ty - y * g.tx, dx * g.ty - dy * g.tx, 7.5]
    ]) {
      if (Math.abs(b) < 1e-8) {
        if (Math.abs(a) > limit) { hi = -1; break; }
      } else {
        const s = (-limit - a) / b, t = (limit - a) / b;
        lo = Math.max(lo, Math.min(s, t));
        hi = Math.min(hi, Math.max(s, t));
      }
    }
    if (lo >= hi) continue;
    const next = [];
    for (const [a, b] of spans) {
      if (b <= lo || a >= hi) next.push([a, b]);
      else {
        if (a < lo) next.push([a, lo]);
        if (b > hi) next.push([hi, b]);
      }
    }
    spans = next;
    if (!spans.length) return;
  }
  const at = t => [p[0] + dx * t, p[1] + dy * t];
  for (const [a, b] of spans) {
    if ((b - a) * length > 3) drawFence(out, at(a), at(b), tile, color, level);
  }
}

function fortCandidates(edges, tile, owner, level, corners, straights) {
  const count = edges.length;
  if (!count) return;
  const eligible = (e) => e.kind === 1 || e.kind === 2;
  const dot = (a, b) => a.nx * b.nx + a.nz * b.nz;
  const straight = (a, b) => eligible(a) && eligible(b)
    && fortConnected(a, b) && dot(a, b) >= fortStraightCos;
  const candidate = (x, z, nx, nz, priority) => ({
    x, y: -z, a: fortAngle(nx, nz), tile, owner, level, priority
  });

  // Preserve the original ring order for convexity and adjacency tests.
  // Outward normals are the right-hand normals of the x/z outline.
  let start = 0;
  for (let j = 0; j < count; j++) {
    const prev = edges[(j + count - 1) % count], next = edges[j];
    if (!straight(prev, next)) start = j;
    if (prev.kind !== 1 || next.kind !== 1 || !fortConnected(prev, next)) continue;
    const turn = prev.nx * next.nz - prev.nz * next.nx;
    const cosine = dot(prev, next);
    if (turn <= 0 || cosine > fortTurnCos + 1e-8) continue;
    const nx = prev.nx + next.nx, nz = prev.nz + next.nz;
    if (Math.hypot(nx, nz) < 1e-6) continue;
    corners.push(candidate(next.p[0], next.p[1], nx, nz, 1 - cosine));
  }

  // Join collinear map segments across the ring seam. Gates contribute
  // to run length but an intermediate tower must stand on wall steel.
  let run = [], length = 0;
  function flush() {
    if (length > 160) {
      const divisions = Math.ceil(length / 160);
      const spacing = length / divisions;
      for (let j = 1; j < divisions; j++) {
        const target = j * spacing;
        let best = null, error = Infinity;
        for (const part of run) {
          const e = part.edge;
          if (e.kind !== 1 || e.len <= 3) continue;
          const lo = part.at + (part.beforeGate ? 25 : 0);
          const hi = part.at + e.len - (part.afterGate ? 25 : 0);
          if (lo > hi) continue;
          const at = Math.max(lo, Math.min(hi, target));
          const delta = Math.abs(at - target);
          if (delta >= error || delta > spacing * 0.4) continue;
          const f = (at - part.at) / e.len;
          best = candidate(
            e.p[0] + (e.q[0] - e.p[0]) * f,
            e.p[1] + (e.q[1] - e.p[1]) * f,
            e.nx, e.nz, length
          );
          error = delta;
        }
        if (best) straights.push(best);
      }
    }
    run = [];
    length = 0;
  }

  for (let j = 0; j < count; j++) {
    const k = (start + j) % count, e = edges[k];
    const prev = edges[(k + count - 1) % count], next = edges[(k + 1) % count];
    if (!eligible(e)) { flush(); continue; }
    if (run.length && (!straight(prev, e) || dot(run[0].edge, e) < fortStraightCos)) flush();
    run.push({
      edge: e, at: length,
      beforeGate: prev.kind === 2 && prev.len > 5 && fortConnected(prev, e),
      afterGate: next.kind === 2 && next.len > 5 && fortConnected(e, next)
    });
    length += e.len;
  }
  flush();
}

function drawLandForts(out, corners, straights, openings) {
  const counts = new Map(), grid = new Map();
  const order = (a, b) => b.priority - a.priority || a.tile - b.tile || a.x - b.x || a.y - b.y;
  function place(f) {
    const count = counts.get(f.tile) || 0;
    if (count >= 10) return;
    if (openings.some(g => gateDistance(f.x, f.y, g) < 25)) return;
    const gx = Math.floor(f.x / 45), gy = Math.floor(f.y / 45);
    for (let x = gx - 1; x <= gx + 1; x++) {
      for (let y = gy - 1; y <= gy + 1; y++) {
        const cell = grid.get(x + ',' + y);
        if (cell && cell.some((p) => (p.x - f.x) ** 2 + (p.y - f.y) ** 2 < 45 ** 2)) return;
      }
    }
    drawCorner(out, f.x, f.y, f.a, f.tile, COL[f.owner], f.level);
    counts.set(f.tile, count + 1);
    const key = gx + ',' + gy;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(f);
  }
  corners.sort(order).forEach(place);
  straights.sort(order).forEach(place);
}
function bases() {
  mats(); const S = game().S, out = pen(), up = (p) => [p[0], -p[1]], wl = R.lvl(S, 'wall'), L = []; theirs = [];
  const corners = [], straights = [], openings = [], fences = [];
  for (const [i, o] of own) {
    const s = sites.find((q) => q.i === i), gates = [], edges = [];
    const fenced = o === 1 ? !!wl : !!s, level = o === 1 ? wl : 5;
    edge(i, o, (e) => {
      const len = Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]);
      if (fenced) edges.push({ ...e, len });

      // The left normal of p -> q in x/y-north must point outside.
      let p = up(e.p), q = up(e.q);
      const dx = q[0] - p[0], dy = q[1] - p[1];
      if (-dy * e.nx - dx * e.nz < 0) [p, q] = [q, p];

      if (e.kind === 2 && len > 5) {
        openings.push({
          x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2,
          tx: (q[0] - p[0]) / len, ty: (q[1] - p[1]) / len, half: len / 2
        });
        if (o === 1 || s) drawGate(out, p, q, i, COL[o]);
        const c = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2];
        gates.push({ x: c[0], y: -c[1], nx: e.nx, ny: -e.nz });
      } else if (e.kind === 1 && fenced && len > 3) {
        fences.push([p, q, i, COL[o], level]);
      }
    });
    if (fenced) fortCandidates(edges, i, o, level, corners, straights);
    if (s) { s.gates = gates.length ? gates : s.gates || []; s.posts = gates.slice(0, 6).map((g) => [g.x, -g.y]); }
    if (o > 1 && i !== fight) for (const q of layout(i, o, !!s)) { const b = bake(q.t, q.l, q.r, i, o, Math.abs(Math.round(q.r.x * 7 + q.r.y * 3)) % 997, null, !!s); if (staged?.i !== i) L.push(b); theirs.push({ r: q.r, h: b.h, i, t: q.t, l: q.l, b }); if (q.t === 'hq' && s) Object.assign(s, { x: q.r.x, y: q.r.y, h: b.h }); } }
  for (const fence of fences) drawClearFence(out, ...fence, openings);
  drawLandForts(out, corners, straights, openings);
  for (const s of sites) { s.gates ||= []; s.posts ||= []; } L.push(seal(out, 0)); join(group, L); sync(true);
}

// ---------- your own buildings: redrawn only when one of them changes ----------
let ghost = null, picked = null; const held = { key: '' };
export function sync(force) {
  const S = game() && game().S; if (!S || !world.bMat || !R.rect || show) return; const key = JSON.stringify(S.b.map((q) => [q.t, q.l, q.z, q.g, q.x, q.y, q.end ? Math.floor(4 * (1 - (q.end - S.clock) / Math.max(1, q.end - q.from))) : 0])) + (ghost && ghost.id) + uni.sun.value.x.toFixed(2); if (!force && key === held.key) return; held.key = key;
  const L = []; tops = new Map(); war.hide.clear(); war.rects.length = 0; const stand = (r) => { for (const b of under(r)) war.hide.add(b); war.rects.push({ ...r, f: 0 }); };
  for (const q of S.b) { if (!R.B[q.t].size || q.z < 0) continue; const r = R.rect(q.t, q); stand(r); if (ghost && ghost.id === q.id) continue; const b = bake(q.t, q.l, r, q.z, 1, q.id * 37 % 997, q.end ? Math.min(0.99, 1 - (q.end - S.clock) / Math.max(1, q.end - q.from)) : null); if (staged?.o !== 1 || !near2hq(r)) L.push(b); tops.set(q.id, { q, r, h: b.h, b }); if (q.t === 'hq' && sites[0]) Object.assign(sites[0], { x: r.x, y: r.y, h: b.h }); }
  for (const q of theirs) stand(q.r); wipe(mine); if (L.length) join(mine, L); clear(); if (picked) select2(S.b.find((q) => q.id === picked.id)); for (const p of plates) if (p.home && sites[0].h) { p.x = sites[0].x; p.y = sites[0].y; p.h = sites[0].h + 30; } redraw();
}

// ---------- a base under raid: every building becomes its own piece, so it can be knocked down ----------
let staged = null; const near2hq = (r) => dist(r, sites[0]) < 330;
// What stands on a gang's home base right now: [{ t, l, r, h }]
export const site = (o) => (o === 1 ? [...tops.values()].filter((e) => near2hq(e.r)).map((e) => ({ t: e.q.t, l: e.q.l, r: e.r, h: e.h, b: e.b })) : theirs.filter((e) => e.i === game().S.hqs[o]));
export function stage(o) {
  if (held.key === '' && o === 1) sync(true); staged = { o, i: o === 1 ? -1 : game().S.hqs[o], g: new THREE.Group() }; const list = site(o); build(); scene.add(staged.g);
  return list.map((e) => { const g = new THREE.Group(); staged.g.add(g); join(g, [e.b], true); const parts = g.children.map((m) => ({ m, y: m.geometry.attributes.position.array.slice() }));
    return { t: e.t, l: e.l, r: e.r, h: e.h, fall(k) { parts.forEach(({ m, y }, n) => { if (m.geometry.attributes.base || n < 2) { m.visible = k <= 0; return; } const p = m.geometry.attributes.position, a = p.array; for (let i = 1; i < a.length; i += 3) a[i] = y[i] * (1 - 0.86 * k) + (k > 0 ? Math.sin(y[i - 1] * 1.7 + y[i + 1] * 2.3) * k * 1.4 : 0); p.needsUpdate = true; }); redraw(); } }; });
}
export function unstage() { if (!staged) return; const g = staged.g; staged = null; scene.remove(g); g.traverse((m) => m.geometry && m.geometry.dispose()); build(); }

// ---------- picking, carrying, placing ----------
const quadAt = (r, g = 0) => { const a = (r.a * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), w = r.w / 2 + g, d = r.d / 2 + g; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [r.x + u * c - v * s, 0.14, -(r.y + u * s + v * c)]); };
const sheet = (g, rects, color, opacity, order, gap = -1.2) => { const p = []; for (const r of rects) { const Q = quadAt(r, gap); for (const k of [0, 1, 2, 0, 2, 3]) p.push(...Q[k]); } const m = new THREE.Mesh(geom({ position: [p, 3] }), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); m.renderOrder = order; m.frustumCulled = false; g.add(m); return m; };
const rim = (g, r, color, order, t = 1.6) => { const A = quadAt(r, 1.5), B2 = quadAt(r, 1.5 - t), p = []; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; for (const q of [A[k], A[j], B2[j], A[k], B2[j], B2[k]]) p.push(...q); } const m = new THREE.Mesh(geom({ position: [p, 3] }), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); m.renderOrder = order; m.frustumCulled = false; g.add(m); };
export const reach = (g, r, m, color, opacity, order, edge) => { const p = [], n = 56; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; p.push(r.x, 0.1, -r.y, r.x + Math.cos(a) * m, 0.1, -(r.y + Math.sin(a) * m), r.x + Math.cos(b) * m, 0.1, -(r.y + Math.sin(b) * m)); } const e = new THREE.Mesh(geom({ position: [p, 3] }), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); e.renderOrder = order; e.frustumCulled = false; g.add(e); if (edge) { const q = []; for (let i = 0; i < 72; i += 2) { const [a, b] = [i, i + 1.1].map((v) => (v / 72) * 6.2832), at = (t, d) => [r.x + Math.cos(t) * d, 0.11, -(r.y + Math.sin(t) * d)]; q.push(...at(a, m), ...at(b, m), ...at(b, m - 2.4), ...at(a, m), ...at(b, m - 2.4), ...at(a, m - 2.4)); } const l = new THREE.Mesh(geom({ position: [q, 3] }), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); l.renderOrder = order + 0.1; l.frustumCulled = false; g.add(l); } return e; };
function townRims(g, buildings) {
  const p = [];
  for (const raw of buildings) { const a = raw[4]; for (let i = 0; i < a.length; i += 2) { const j = (i + 2) % a.length, x = a[i] / 10, z = -a[i + 1] / 10, u = a[j] / 10, v = -a[j + 1] / 10, d = Math.hypot(u - x, v - z); if (!d) continue; const dx = (v - z) * 0.85 / d, dz = (x - u) * 0.85 / d; p.push(x + dx, 0.18, z + dz, u + dx, 0.18, v + dz, u - dx, 0.18, v - dz, x + dx, 0.18, z + dz, u - dx, 0.18, v - dz, x - dx, 0.18, z - dz); } }
  if (!p.length) return;
  const m = new THREE.Mesh(geom({ position: [p, 3] }), new THREE.MeshBasicMaterial({ color: 0xffb52e, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); m.renderOrder = 13; m.frustumCulled = false; g.add(m);
}
export function select2(q) { picked = q || null; if (ghost) return; wipe(hand); if (q && R.B[q.t].size && q.z >= 0) rim(hand, R.rect(q.t, q), 0xffffff, 14); redraw(); }
export function pick(px, py) { // which of your buildings is under the finger
  ray.setFromCamera({ x: (px / world.size.w) * 2 - 1, y: 1 - (py / world.size.h) * 2 }, camera); const O = ray.ray.origin, D = ray.ray.direction; let best = null, m = 1e9;
  for (const { q, r, h } of tops.values()) { const a = (r.a * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), dx = O.x - r.x, dy = -O.z - r.y, o = [dx * c + dy * s, O.y, -dx * s + dy * c], d = [D.x * c - D.z * s, D.y, -D.x * s - D.z * c], lo = [-r.w / 2, 0, -r.d / 2], hi = [r.w / 2, Math.min(h * 0.7, 40), r.d / 2]; let t0 = 0, t1 = 1e9; for (let i = 0; i < 3; i++) { const e = (lo[i] - o[i]) / d[i], f = (hi[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(e, f)); t1 = Math.min(t1, Math.max(e, f)); } if (t0 <= t1 && t0 < m) { m = t0; best = q; } } return best;
}
export function screen(q) { const e = tops.get(q.id); if (!e) return [world.size.w / 2, world.size.h / 2]; v3.set(e.r.x, e.h * 0.6, -e.r.y).project(camera); return [((v3.x + 1) / 2) * world.size.w, ((1 - v3.y) / 2) * world.size.h]; }
export const where = (x, y) => { v3.set(x, 0, -y).project(camera); return [((v3.x + 1) / 2) * world.size.w, ((1 - v3.y) / 2) * world.size.h]; };
export const look = (q, d = 430, up = 0.13) => { if (q.z < 0) return; const r = R.rect(q.t, q), c = window.pcw.goal.a; flyTo({ x: r.x - Math.sin(c) * d * up, y: r.y - Math.cos(c) * d * up, d }); };
export const carry = { on: null, held: () => ghost, start(t, q) { const S = game().S; carry.drop(); const near = { x: cam.x, y: cam.y }, p = q && q.z >= 0 ? { z: q.z, g: q.g, x: q.x, y: q.y } : R.spot(S, t, near) || R.cellAt(S, t, near.x, near.y); if (!p) return false; ghost = { t, id: q ? q.id : null, l: q ? Math.max(1, q.l) : 1, p }; picked = null; sync(); carry.draw(); const d = 520; if (Math.abs(cam.d - d) > 220) look({ t, ...p }, d); return true; },
  draw() {
    const S = game().S, { t, p, id } = ghost, r = R.rect(t, p), block = R.blockers(S, t, p, id), plan = block.length ? R.shove(S, t, p, id) : null, ok = block.length ? !!plan : R.fits(S, t, p, id);
    const tags = S.b.filter((q) => q.id !== id && q.z >= 0 && R.B[q.t].size), hidden = new Set(war.hide), town = new Set();
    for (const q of S.b) if (q.z >= 0 && R.B[q.t].size) for (const raw of under(R.rect(q.t, q))) hidden.add(raw);
    const clearing = (a) => { for (const raw of under(a)) if (!hidden.has(raw)) town.add(raw); };
    clearing(r); if (plan) for (const e of plan.list) clearing(R.rect(e.q.t, e.p));
    const info = { ok, block, plan, town: town.size, t }; Object.assign(ghost, info, { r, tags });
    wipe(hand); if (isGun(t)) reach(hand, r, gunRange(t), 0xffd15c, 0.13, 6.5, true); const cells = [];
    for (const z of R.held(S)) world.turf.tiles[z].g.forEach((g, k) => { for (let x = 0; x < g[5]; x++) for (let y = 0; y < g[6]; y++) if (g[7][y * g[5] + x] === '1') { const at = { z, g: k, x, y }; if (R.fits(S, 'shop', at, id)) cells.push(R.rect('shop', at)); } });
    if (cells.length) sheet(hand, cells, 0x4fe0bd, 0.2, 7, -2.5);
    const color = !ok ? 0xff4b3a : block.length ? 0xffb52e : 0x39d98a, occupied = block.map((q) => R.rect(q.t, q));
    if (occupied.length) sheet(hand, occupied, 0xff3026, 0.48, 8, 0);
    sheet(hand, [r], color, 0.55, 8.5, 1); townRims(hand, town);
    for (const a of occupied) rim(hand, a, 0xff3026, 14, 4.5);
    rim(hand, r, color, 15, 1.8);
    join(hand, [bake(t, ghost.l, r, p.z, 1, (id || 5) * 37 % 997, null)], true);
    if (carry.on) carry.on(info); redraw();
  },
  drop() { if (!ghost) return null; const o = ghost; ghost = null; wipe(hand); sync(); return o; },
  to(x, y) { const p = R.cellAt(game().S, ghost.t, x, y); if (p && JSON.stringify(p) !== JSON.stringify(ghost.p)) { ghost.p = p; carry.draw(); } } };
let grip = null; hooks.grab = (px, py) => { if (!ghost) return false; const g = groundAt(px, py); if (!g) return false; const r = ghost.r, d = Math.hypot(g.x - r.x, g.y - r.y); if (d > Math.max(r.w, r.d) * 0.75 + 12 && pick(px, py) == null && d > 60) return false; grip = { x: r.x - g.x, y: r.y - g.y }; return true; }; hooks.move = (px, py) => { const g = ghost && groundAt(px, py); if (g) carry.to(g.x + grip.x, g.y + grip.y); };

// ---------- coins and barrels over the buildings that are ready to collect ----------
const pinBox = document.getElementById('pins'), pinOf = new Map(); export const onPin = { tap: null, icon: null };
function pins() {
  const S = game() && game().S; if (!S || !onPin.icon) return; const on = cam.d < 1300 && !ghost && !show && !document.querySelector('.panel:not([hidden])') && document.getElementById('card').hidden, live = new Set(); if (on) { const hrs = R.hours(S), rate = R.rates(S); for (const { q, r, h } of tops.values()) { const m = R.B[q.t].make; if (!m || q.end || !q.l || S.pot[m[0]] < Math.max(5, rate[m[0]] * Math.min(hrs * 0.04, 0.02))) continue; v3.set(r.x, Math.min(h, 60) + 4, -r.y).project(camera); const x = ((v3.x + 1) / 2) * world.size.w, y = ((1 - v3.y) / 2) * world.size.h; if (x < 20 || x > world.size.w - 20 || y < 150 || y > world.size.h - 170) continue; live.add(q.id); let e = pinOf.get(q.id); if (!e) { e = document.createElement('button'); e.className = `pin ${m[0]}`; e.setAttribute('aria-label', `Collect ${R.RES[m[0]].toLowerCase()}`); e.innerHTML = onPin.icon(m[0]); e.onclick = (v) => onPin.tap([v.clientX, v.clientY]); pinBox.append(e); pinOf.set(q.id, e); } e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } }
  for (const [id, e] of pinOf) if (!live.has(id)) { e.remove(); pinOf.delete(id); }
}

// ================= a fight, played out on the real streets =================
let show = null; export const pcwShow = () => show; export const setShow = (s) => { show = s; held.key = ''; }; const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const spriteMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 at,tone; varying vec2 q; varying vec4 c; void main(){ q=position.xy*2.; c=tone; vec4 v=viewMatrix*vec4(at.xyz,1.); v.xy+=position.xy*at.w*2.; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 q; varying vec4 c; void main(){ float r=length(q); if(r>1.) discard; float a=pow(1.-r,1.3)*abs(c.a); gl_FragColor=vec4(c.rgb*a*1.6,c.a<0.?a*.1:a); }' });
export function play(r, o) { // r = what the rules already decided; the map only acts it out
  return new Promise((done) => {
    const S = game().S, T = world.turf.tiles, net = window.pcw.fx().net, ring = T[r.i].ring, c = mid(r.i), def = !!r.defend, foeO = Math.max(0, o), att = def ? foeO : 1, dfn = def ? 1 : foeO, from = (def ? R.held(S, o) : R.held(S).filter((i) => i !== r.i)).map(mid).sort((a, b) => dist(a, c) - dist(b, c))[0] || { x: c.x + 300, y: c.y };
    // fight at a real crossing on the side you come from
    const dir = Math.atan2(from.y - c.y, from.x - c.x), want = { x: c.x + Math.cos(dir) * 60, y: c.y + Math.sin(dir) * 60 }, inn = net.N.filter((n) => n.out.length && inside(ring, n.x, -n.y, 0)).sort((a, b) => (dist(a, want) - (a.out.length > 2 ? 60 : 0)) - (dist(b, want) - (b.out.length > 2 ? 60 : 0)))[0], X = inn ? { x: inn.x, y: inn.y } : want;
    const way = def ? { rush: [0], sneak: [0], wait: [0] }[r.plan || 'rush'] : { rush: [0], sneak: [Math.PI * 0.8], wait: [0, 2.1, 4.2] }[r.plan], paths = way.map((e) => { const a = dir + e, N = net.N.filter((n) => { const d = dist(n, X); return n.out.length && d > 130 && d < 330; }).sort((p, q) => { const f = (n) => Math.abs(Math.atan2(Math.sin(Math.atan2(n.y - X.y, n.x - X.x) - a), Math.cos(Math.atan2(n.y - X.y, n.x - X.x) - a))) * 100 + Math.abs(dist(n, X) - 210); return f(p) - f(q); }); let P = N[0] ? road(net, N[0], X) : []; if (P.length < 2) P = [[X.x + Math.cos(a) * 200, X.y + Math.sin(a) * 200], [X.x, X.y]]; const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const cut = Math.max(0, len.at(-1) - 250); return { P, len, L: len.at(-1), cut }; });
    const cap = (n) => Math.min(48, Math.max(14, Math.round(n * 1.8))), nA = cap(R.total(def ? r.guard : r.sent)), nB = cap(R.total(def ? r.sent : r.guard) + (def ? 6 : 0)), loserA = def ? r.win : !r.win, M = [], tone = (k) => (k ? rgb(k) : [0.62, 0.66, 0.68]);
    for (let i = 0; i < nA; i++) { const p = paths[i % paths.length], j = Math.floor(i / paths.length); M.push({ side: 1, p, row: Math.floor(j / 4), lane: (j % 4) - 1.5, die: (loserA ? i % 5 : i % 6 === 2 ? 0 : 9) < 4 ? 3.1 + rand(i, 2) * 2.2 : 99, ph: rand(i, 4) * 6 }); }
    for (let i = 0; i < nB; i++) { const e = r.stance === 'spread' ? (i / nB) * 6.28 : dir + ((i % 9) / 8 - 0.5) * (r.stance === 'trap' ? 5 : 2.2), k = r.stance === 'spread' ? 26 + (i % 3) * 9 : 13 + Math.floor(i / 9) * 9; M.push({ side: 0, x: X.x + Math.cos(e) * k + (rand(i, 11) - 0.5) * 6, y: X.y + Math.sin(e) * k + (rand(i, 12) - 0.5) * 6, die: (!loserA ? i % 5 : i % 6 === 2 ? 0 : 9) < 4 ? 3.1 + rand(i, 8) * 2.2 : 99, ph: rand(i, 6) * 6 }); }
    const g = new THREE.Group(); scene.add(g); const pg = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aux']) pg.setAttribute(k, people.geometry.attributes[k]); pg.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(M.length * 4), 4)); pg.setAttribute('icol', new THREE.InstancedBufferAttribute(new Float32Array(M.flatMap((m) => tone(m.side ? att : dfn))), 3)); pg.instanceCount = M.length; const pm2 = people.material.clone(); pm2.uniforms = { ...people.material.uniforms, size: { value: 4.4 } }; const crowd = new THREE.Mesh(pg, pm2); crowd.renderOrder = 10; crowd.frustumCulled = false; g.add(crowd);
    const nT = paths.length * 3, tg = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aux']) tg.setAttribute(k, rigs.geometry.attributes[k]); tg.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(nT * 4), 4)); tg.setAttribute('icol', new THREE.InstancedBufferAttribute(new Float32Array(Array(nT).fill(tone(att)).flat()), 3)); tg.instanceCount = nT; const wheels = new THREE.Mesh(tg, rigs.material); wheels.renderOrder = 10; wheels.frustumCulled = false; g.add(wheels);
    const NS = 96, sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); for (const k of ['at', 'tone']) sg.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4)); sg.instanceCount = NS; const spark = new THREE.Mesh(sg, spriteMat); spark.renderOrder = 15; spark.frustumCulled = false; g.add(spark);
    const boom = Array.from({ length: 12 }, (_, i) => ({ t: 2.7 + i * 0.27, x: X.x + (rand(i, 1) - 0.5) * 60, y: X.y + (rand(i, 2) - 0.5) * 60 })), END = 7.6, A0 = cam.a, w0 = { x: cam.x, y: cam.y }; let a1 = dir + 0.5; a1 = Math.atan2(-Math.cos(a1), -Math.sin(a1)); a1 = A0 + Math.atan2(Math.sin(a1 - A0), Math.cos(a1 - A0)); let start = null; const O = {}, G2 = window.pcw.goal;
    const frame = (now) => { start ??= now; const t = (now - start) / 1000; if (t > END) return show.end(); redraw(); const e = ease(t / 1.6), k3 = t > 2.6 ? 1 : 0; Object.assign(G2, { x: X.x + Math.cos(dir) * 34 * (1 - k3), y: X.y + Math.sin(dir) * 34 * (1 - k3), d: 400 - 130 * ease((t - 1.4) / 3), a: A0 + (a1 - A0) * e });
      const I = crowd.geometry.attributes.inst; M.forEach((m, i) => { let x, y, a, run = 0; if (m.side) { const s = Math.min(m.p.L - 10 - m.row * 9.5, m.p.cut + 40 - m.row * 9.5 + Math.max(0, t - 0.1) * ((m.p.L - m.p.cut) / 2.5)); a = along(m.p.P, m.p.len, Math.max(0, s), O); x = O.x - Math.sin(a) * m.lane * 9; y = O.y + Math.cos(a) * m.lane * 9; run = t < 2.9; if (loserA && t > 5.6 && m.die > 90) { const b = (t - 5.6) * 34; along(m.p.P, m.p.len, Math.max(0, s - b), O); x = O.x - Math.sin(a) * m.lane * 9; y = O.y + Math.cos(a) * m.lane * 9; a += Math.PI; run = 1; } }
        else { x = m.x; y = m.y; a = Math.atan2(from.y - X.y, from.x - X.x); if (!loserA && t > 5.6 && m.die > 90) { const b = (t - 5.6) * 34; a += Math.PI; x += Math.cos(a) * b; y += Math.sin(a) * b; run = 1; } }
        const hit = t > 2.7 && t < 5.6; if (hit) { x += Math.cos(a) * Math.sin(t * 9 + m.ph) * 1.6; y += Math.sin(a) * Math.sin(t * 9 + m.ph) * 1.6; run = 1; } if (t > m.die) { const f = Math.min(1, (t - m.die) * 3); I.array.set([f < 1 ? x : 1e6, -y, a + f * 5, 0], i * 4); } else I.array.set([x, -y, a, run ? 100 + ((t * 13 + m.ph) % 6.283) : 0], i * 4); m.at = [x, y]; }); I.needsUpdate = true;
      const Tr = wheels.geometry.attributes.inst; for (let i = 0; i < nT; i++) { const p = paths[i % paths.length], j = Math.floor(i / paths.length), s = Math.min(p.L - 62 - j * 19, p.cut + 40 - j * 19 + t * ((p.L - p.cut) / 2.2)), a = along(p.P, p.len, Math.max(0, s), O); Tr.array.set([O.x - Math.sin(a) * 6, -(O.y + Math.cos(a) * 6), a, s > 0 ? 2.1 : 0], i * 4); } Tr.needsUpdate = true;
      const At = sg.attributes.at, Tn = sg.attributes.tone; let q = 0; const spr = (x, y, z, s, r2, g2, b2, al) => { if (q < NS) { At.array.set([x, y, z, s], q * 4); Tn.array.set([r2, g2, b2, al], q * 4); q++; } };
      for (const b of boom) { const k = (t - b.t) / 1.1; if (k < 0 || k > 1) continue; for (let i = 0; i < 2; i++) spr(b.x + i * k * 8, 8 + k * 26, -b.y, 9 + k * 17, 0.26, 0.25, 0.25, 0.5 * (1 - k)); if (k < 0.45) spr(b.x, 5, -b.y, 7 + k * 34, 1, 0.62, 0.2, -(1 - k / 0.45)); }
      if (t > 2.4 && t < 5.5) for (let i = 0; i < 30; i++) { const c1 = t * 2.1 + i / 30, k = c1 % 1, A = M[(i * 7 + Math.floor(c1) * 3) % nA], B = M[nA + ((i * 5 + Math.floor(c1)) % nB)], [P, Q] = i % 2 ? [A, B] : [B, A]; spr(P.at[0] + (Q.at[0] - P.at[0]) * k, 6 + Math.sin(k * 3.14) * 7, -(P.at[1] + (Q.at[1] - P.at[1]) * k), 1.9, 1, i % 2 ? 0.85 : 0.5, 0.3, -1); }
      if (r.win && t > 5.7) for (let i = 0; i < 26; i++) { const k = ((t - 5.7) * 0.9 + rand(i, 3) * 0.2) % 1, a = (i / 26) * 6.28; spr(X.x + Math.cos(a) * k * 58, 8 + Math.sin(k * 3) * 34, -(X.y + Math.sin(a) * k * 58), 2.4, 1, 0.75, 0.2, -(1 - k)); } while (q < NS) { At.array.set([0, -999, 0, 0], q * 4); q++; } At.needsUpdate = Tn.needsUpdate = true; };
    show = { frame, end() { if (!show) return; show = null; scene.remove(g); for (const m of [pg, tg, sg]) m.dispose(); pm2.dispose(); const a = Math.atan2(Math.sin(cam.a), Math.cos(cam.a)); cam.a = G2.a = a; flyTo({ x: X.x, y: X.y, d: 620 }); held.key = ''; done(); } }; redraw();
  });
}

// ================= banners, paint on the road, a billboard =================
const boxes = () => { const o = { p: [], n: [], a: [] }; o.box = (x0, x1, y0, y1, z0, z1, part, sw = 0) => { const c = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; for (const [n, q] of [[[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]]) for (const k of [0, 1, 2, 0, 2, 3]) { o.p.push(...c(...q[k])); o.n.push(...n); o.a.push(part, sw); } }; return o; };
const instanced = (base, attrs) => { const g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = Object.values(attrs)[0][0].length / Object.values(attrs)[0][1]; return g; };
const paint = (x0, x1, y0, y1) => `vec2(mix(${x0.toFixed(4)},${x1.toFixed(4)},u),mix(${y0.toFixed(4)},${y1.toFixed(4)},v))`;
function banners() {
  const o = boxes(); o.box(-0.18, 0.18, 0, 17, -0.18, 0.18, 0); o.box(-0.4, 0.4, 17, 17.8, -0.4, 0.4, 0); const uv = []; for (let i = 0; i < o.a.length / 2; i++) uv.push(0, 0);
  for (let i = 0; i < 8; i++) for (const [e, f] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const u = (i + e) / 8; o.p.push(0.2 + u * 9, 9.6 + f * 6.6, 0); o.n.push(0, 0, 1); o.a.push(1, u); uv.push(u, f); }
  const inst = [], F = (x, y, h, s, who) => inst.push(x, h, -y, Math.round(s * 10) * 10 + who);
  for (const s of sites) { F(s.x, s.y, (s.h || 20) + 1, 0.8, s.o); for (const [x, z] of s.posts) F(x, -z, 12, 0.7, s.o); }
  for (const [i, w] of own) if (!sites.some((s) => s.i === i)) { const c = mid(i); F(c.x, c.y, 0, 0.9, w); }
  if (fight != null) { const c = mid(fight), d = foeSite(), l = dist(c, d); F(c.x + ((d.x - c.x) / l) * 20, c.y + ((d.y - c.y) / l) * 20, 0, 1, foe); }
  add(instanced(geom({ position: [o.p, 3], normal: [o.n, 3], aux: [o.a, 2], uv2: [uv, 2] }), { inst: [inst, 4] }), new THREE.ShaderMaterial({ uniforms: U, ...SOLID,
    vertexShader: 'attribute vec4 inst; attribute vec2 aux,uv2; uniform float big,time,yaw; varying vec2 q; varying float k,w,li; void main(){ float who=mod(inst.w,10.), s=(inst.w-who)*.01*big; vec3 p=position; k=aux.x; w=who; q=uv2; li=1.; if(k>.5){ float f=aux.y*6.-time*4.2+inst.x; p.z+=sin(f)*aux.y*1.1; p.y+=sin(f*.5)*aux.y*.35-aux.y*.5; li=.93+.24*cos(f)*aux.y; } p.xz=vec2(p.x*cos(yaw)-p.z*sin(yaw),p.x*sin(yaw)+p.z*cos(yaw)); gl_Position=projectionMatrix*viewMatrix*vec4(p*s+inst.xyz,1.); }',
    fragmentShader: `uniform sampler2D atlas; ${HAZE} varying vec2 q; varying float k,w,li; void main(){ vec3 c=k>.5?texture2D(atlas,vec2((w-1.+clamp(q.x,.01,.99))/4.,.5+q.y*.495)).rgb:vec3(.80,.82,.82); gl_FragColor=vec4(c*li*mix(1.,.62,night),1.); }` }), 12);
  // crests sprayed on the crossings outside each base
  const pos = [], uv3 = []; for (const s of sites) { const P = world.turf.tiles[s.i].ring, side = s.o === 1 ? 0 : 1; if (s.o > 2) continue; for (const [x, z] of s.posts) { const dx = x - s.x, dz = z + s.y, l = Math.hypot(dx, dz), cx = x + (dx / l) * 17, cz = z + (dz / l) * 17, r = 7.5; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(cx + (u * 2 - 1) * r, 0.12, cz - (v * 2 - 1) * r); uv3.push((2 + side + u) / 4, v / 2); } } }
  add(geom({ position: [pos, 3], uv2: [uv3, 2] }), new THREE.ShaderMaterial({ uniforms: U, ...FLAT, vertexShader: 'attribute vec2 uv2; varying vec2 q; void main(){ q=uv2; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D atlas; ${HAZE} varying vec2 q; void main(){ vec4 t=texture2D(atlas,q); gl_FragColor=vec4(t.rgb/max(t.a,.01)*mix(1.,.5,night),t.a*.8); }` }), 7);
  // one billboard, on Dozer's land and turned to your side
  const d = sites.find((s) => s.o === 2); if (!d) return; const e = d.gates.slice().sort((a, b) => a.y - b.y)[0] || { x: d.x, y: d.y - 50 }, x = e.x + 27, z = -e.y - 4, W = 12, A = [], N = [], K = [], q3 = []; const b = boxes(); for (const k of [-7, 7]) b.box(x + k - 0.5, x + k + 0.5, 0, 9, z - 1, z, 0); b.box(x - W - 0.5, x + W + 0.5, 7.5, 20.5, z - 0.9, z - 0.1, 0); A.push(...b.p); for (let i = 0; i < b.p.length / 3; i++) { q3.push(0, 0); K.push(0); }
  for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { A.push(x - W + u * 2 * W, 8 + v * 12, z); q3.push(u / 2, v / 2); K.push(1); }
  add(geom({ position: [A, 3], uv2: [q3, 2], k: [K, 1] }), new THREE.ShaderMaterial({ uniforms: U, ...SOLID, vertexShader: 'attribute vec2 uv2; attribute float k; varying vec2 q; varying float w; void main(){ q=uv2; w=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D atlas; ${HAZE} varying vec2 q; varying float w; void main(){ gl_FragColor=vec4(w>.5?texture2D(atlas,q).rgb*1.05:vec3(.24,.27,.28)*mix(1.,.5,night),1.); }` }), 12);
}

// ================= crews and trucks =================
const unitFrag = `${HAZE} varying vec3 n,c; void main(){ float l=max(dot(normalize(n),sun),0.); vec3 L=amb*1.12+sunC*l*1.35+vec3(.10)+vec3(1.,.8,.5)*night*.35; gl_FragColor=vec4(c*L,1.); }`;
let men = [], people, blobs, trucks = [], rigs, rigBlobs;
function units() {
  const m = boxes(); m.box(-0.16, 0.16, 0, 0.9, 0.05, 0.33, 0, 1); m.box(-0.16, 0.16, 0, 0.9, -0.33, -0.05, 0, -1); m.box(-0.24, 0.24, 0.85, 1.6, -0.42, 0.42, 1); m.box(-0.13, 0.13, 0.85, 1.55, 0.44, 0.66, 1, -0.7); m.box(-0.13, 0.13, 0.85, 1.55, -0.66, -0.44, 1, 0.7); m.box(-0.22, 0.22, 1.62, 2.0, -0.22, 0.22, 2); m.box(-0.25, 0.32, 1.92, 2.1, -0.25, 0.25, 3); m.box(0.1, 1.15, 0.92, 1.06, 0.48, 0.62, 4);
  men = []; const squad = (x, y, a, cols, rows, o, o2 = {}) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const u = -j * 6.4 + rand(x + i, j) * 1.6, v = (i - (cols - 1) / 2) * 5.6 + rand(j, y + i) * 1.6; men.push({ x: x + Math.cos(a) * u - Math.sin(a) * v, y: y + Math.sin(a) * u + Math.cos(a) * v, a, o, ph: rand(x + i, y + j) * 9, ...o2 }); } };
  const big = Math.min(5, 1 + Math.floor(R.total(game().S.units) / 16)); for (const s of sites) for (const g of s.gates.slice(0, 4)) { const a = Math.atan2(g.ny, g.nx); const back = 5; squad(g.x - g.nx * back, g.y - g.ny * back, a, 5, s.o === 1 ? big : 2, s.o); }
  // patrols walk the edge of each base
  for (const s of sites) { const P = inset(world.turf.tiles[s.i].ring, -3.2), len = [0]; P.forEach((p, k) => len.push(len[k] + Math.hypot(P[(k + 1) % P.length][0] - p[0], P[(k + 1) % P.length][1] - p[1]))); for (let q = 0; q < 2; q++) for (let k = 0; k < 6; k++) men.push({ x: 0, y: 0, a: 0, o: s.o, ph: k * 1.7, walk: { P, len, s: (q * len.at(-1)) / 2 - (k >> 1) * 6.5, side: (k % 2) * 5 - 2.5 } }); }
  if (fight != null) { const d = foeSite(), c = mid(fight), l = dist(c, d), a = Math.atan2(c.y - d.y, c.x - d.x), R = world.turf.tiles[fight].ring; let e = 0; while (e < 500 && inside(R, c.x - Math.cos(a) * e, -(c.y - Math.sin(a) * e), 0)) e += 2; const X = c.x - Math.cos(a) * (e + 7), Y = c.y - Math.sin(a) * (e + 7); squad(X - Math.cos(a) * 5, Y - Math.sin(a) * 5, a, 7, 2, foe, { clash: 1 }); squad(X + Math.cos(a) * 5, Y + Math.sin(a) * 5, a + Math.PI, 6, 2, 1, { clash: 1 }); fightAt = { x: X, y: Y }; }
  const col = men.flatMap((q) => rgb(q.o)); people = add(instanced(geom({ position: [m.p, 3], normal: [m.n, 3], aux: [m.a, 2] }), { inst: [new Float32Array(men.length * 4), 4], icol: [col, 3] }), new THREE.ShaderMaterial({ uniforms: { ...U, size: { value: 3 } }, ...SOLID,
    vertexShader: 'attribute vec4 inst; attribute vec3 icol; attribute vec2 aux; uniform float size; varying vec3 n,c; void main(){ vec3 p=position; float st=abs(inst.w)>=100.?1.:0., ph=inst.w-st*100.; float hip=aux.x>.5?1.5:.9; p.x+=sin(ph)*aux.y*(hip-p.y)*.75*st; p.y+=abs(cos(ph))*.08*st; p*=size; float s=sin(inst.z),k=cos(inst.z); gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k+p.z*s+inst.x,p.y,-p.x*s+p.z*k+inst.y,1.); n=vec3(normal.x*k+normal.z*s,normal.y,-normal.x*s+normal.z*k); c=aux.x<.5?vec3(.10,.12,.15):aux.x<1.5?(position.y<1.12||abs(position.y-1.4)<.02?vec3(.12,.14,.17):icol*.92):aux.x<2.5?vec3(.80,.60,.47):aux.x<3.5?mix(icol,vec3(1.),.55):vec3(.55,.45,.33); }', fragmentShader: unitFrag }), 10);
  const t = boxes(); for (const x of [-2.0, 1.9]) for (const z of [-1, 1]) t.box(x - 0.55, x + 0.55, 0, 1.1, z * 1.05 - 0.2, z * 1.05 + 0.2, 0); t.box(-3.2, 3.1, 0.6, 1.3, -1.05, 1.05, 4); t.box(1.1, 3.0, 1.3, 1.9, -1.0, 1.0, 1); t.box(-0.1, 1.5, 1.3, 2.75, -0.95, 0.95, 1); t.box(0.0, 1.58, 1.9, 2.5, -1.0, 1.0, 0); t.box(-0.05, 1.2, 2.72, 2.85, -0.97, 0.97, 1); t.box(-3.2, -0.3, 1.3, 3.1, -1.1, 1.1, 3); t.box(-3.25, -0.25, 1.9, 2.4, -1.14, 1.14, 1); t.box(3.0, 3.35, 0.6, 1.7, -1.1, 1.1, 0);
  const n = trucks.length; rigs = add(instanced(geom({ position: [t.p, 3], normal: [t.n, 3], aux: [t.a, 2] }), { inst: [new Float32Array(n * 4), 4], icol: [trucks.flatMap((q) => rgb(q.o)), 3] }), new THREE.ShaderMaterial({ uniforms: U, ...SOLID, vertexShader: 'attribute vec4 inst; attribute vec3 icol; attribute vec2 aux; varying vec3 n,c; void main(){ vec3 p=position*inst.w; float s=sin(inst.z),k=cos(inst.z); gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k+p.z*s+inst.x,p.y,-p.x*s+p.z*k+inst.y,1.); n=vec3(normal.x*k+normal.z*s,normal.y,-normal.x*s+normal.z*k); c=aux.x<.5?vec3(.10,.12,.14):aux.x<1.5?icol:aux.x<3.5?vec3(.86,.87,.85):vec3(.24,.27,.29); }', fragmentShader: unitFrag }), 10);
  const quad = geom({ position: [[-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1], 3] }), blob = (src, a, b) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.setAttribute('inst', src.geometry.attributes.inst); g.instanceCount = src.geometry.instanceCount; return add(g, new THREE.ShaderMaterial({ uniforms: { ...U, size: src.material.uniforms.size || { value: 1 } }, ...FLAT, vertexShader: `attribute vec4 inst; uniform float size; varying vec2 q; void main(){ q=position.xz; vec2 p=position.xz*vec2(${a},${b})*${a > 2 ? 'inst.w' : 'size'}; float s=sin(inst.z),k=cos(inst.z); gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k+p.y*s+inst.x+.6,.1,-p.x*s+p.y*k+inst.y-.4,1.); }`, fragmentShader: 'varying vec2 q; void main(){ gl_FragColor=vec4(.04,.06,.09,.55*(1.-smoothstep(.45,1.,length(q)))); }' }), 9); };
  blobs = blob(people, '1.05', '0.95'); rigBlobs = blob(rigs, '4.4', '2.2');
}
let fightAt = null;

// ================= convoys on the real streets =================
let routes = [];
function road(net, a, b) { // quickest way along real streets
  const near1 = (p) => { let k = 0, d = 1e9; net.N.forEach((n, i) => { const e = dist(n, p); if (n.out.length && e < d) { d = e; k = i; } }); return k; }, s = near1(a), t = near1(b), D = new Map([[s, 0]]), via = new Map(), open = new Set([s]);
  while (open.size) { let u, m = 1e9; for (const k of open) if (D.get(k) < m) { m = D.get(k); u = k; } open.delete(u); if (u === t) break; if (m > 3000) break; for (const l of net.N[u].out) { const e = m + l.len; if (e < (D.get(l.to) ?? 1e9)) { D.set(l.to, e); via.set(l.to, l); open.add(l.to); } } }
  const L = []; for (let k = t; via.has(k) && k !== s; k = via.get(k).from) L.unshift(via.get(k)); const P = []; for (const l of L) for (const p of l.p) if (!P.length || Math.hypot(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) > 0.5) P.push(p); return P;
}
function convoys(net) {
  routes = []; trucks = []; if (window.pcwCampaignMap || !net) return; // the campaign draws its own crews const g = (s, p) => s.gates.slice().sort((a, b) => dist(a, p) - dist(b, p))[0] || s, [h, ...r] = sites, k = (o) => r.find((s) => s.o === o), go = (o, a, b, n, hot) => { if (!a || !b) return; const P = road(net, a, b); if (P.length < 2) return; const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); if (len.at(-1) < 60) return; const R = { P, len, o, hot, L: len.at(-1) }; routes.push(R); for (let i = 0; i < n; i++) trucks.push({ R, i, o, x: 0, y: 0, a: 0 }); };
  const far = (s, x, y) => ({ x: s.x + x, y: s.y + y }); go(1, far(h, -420, -60), g(h, far(h, -420, -60)), 4); if (fight != null && k(foe)) go(foe, g(k(foe), mid(fight)), mid(fight), 5, 1); const S = game().S; for (const o of [2, 3, 4]) { const s = k(o); if (!s || (fight != null && o === foe)) continue; const out = R.held(S, o).filter((i) => i !== s.i).map(mid).filter((p) => dist(p, s) > 250).sort((a, b) => dist(a, h) - dist(b, h))[0] || far(s, (h.x - s.x) * 0.5, (h.y - s.y) * 0.5); go(o, out, g(s, out), 3); }
  const pos = [], aux = [], col = []; for (const R of routes) { const C = rgb(R.hot ? RED : R.o), w = 1.9; for (let i = 0; i < R.P.length - 1; i++) { const [ax, ay] = R.P[i], [bx, by] = R.P[i + 1], l = R.len[i + 1] - R.len[i] || 1, nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; for (const [e, f] of [[0, 1], [1, 1], [1, -1], [0, 1], [1, -1], [0, -1]]) { pos.push((e ? bx : ax) + nx * f, 0.11, -((e ? by : ay) + ny * f)); aux.push(R.len[i] + e * l, f, R.L); col.push(...C); } } }
  if (pos.length) add(geom({ position: [pos, 3], aux: [aux, 3], color: [col, 3] }), new THREE.ShaderMaterial({ uniforms: U, ...FLAT, vertexShader: 'attribute vec3 aux,color; varying vec3 q,c; void main(){ q=aux; c=color; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float time; varying vec3 q,c; void main(){ float s=fract((q.x+abs(q.y)*2.4-time*9.)/9.); float a=smoothstep(.0,.06,s)*(1.-smoothstep(.42,.48,s)); a*=smoothstep(0.,14.,q.x)*smoothstep(0.,10.,q.z-q.x); gl_FragColor=vec4(mix(c,vec3(1.),.18),a*.88+.10); }' }), 7);
}

// ================= the block under attack =================
function battle() {
  if (fight == null) return; const R = world.turf.tiles[fight].ring, pos = []; for (const f of THREE.ShapeUtils.triangulateShape(R.map((q) => new THREE.Vector2(q[0], q[1])), [])) for (const k of f) pos.push(R[k][0], 0.1, R[k][1]);
  add(geom({ position: [pos, 3] }), new THREE.ShaderMaterial({ uniforms: U, ...FLAT, vertexShader: 'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float time; varying vec2 q; void main(){ float s=fract((q.x+q.y-time*3.)/13.); float a=smoothstep(.0,.05,s)*(1.-smoothstep(.46,.51,s)); gl_FragColor=vec4(.95,.13,.08,.16+a*.26+.07*sin(time*3.4)); }' }), 6);
  const L = survey(fight).filter((q) => !war.hide.has(q.raw)), f = fightAt, burn = L.slice().sort((a, b) => dist(a, f) - dist(b, f)).filter((_, i) => i === 0 || i === 3 || i === 5).slice(0, 3), base = [], aux = [];
  for (const [n, b] of burn.entries()) { for (let i = 0; i < 9; i++) { base.push(b.x, b.h - 0.5, -b.y, 0); aux.push(i / 9, rand(b.x, i), rand(b.y, i), n ? 0.85 : 1.25); } for (let i = 0; i < 7; i++) { base.push(b.x + (rand(i, b.x) - 0.5) * 6, b.h - 1.5, -b.y + (rand(i, b.y) - 0.5) * 5, 1); aux.push(i / 7, rand(b.x, i), 0.5, n ? 0.8 : 1.2); } }
  for (let i = 0; i < 8; i++) { base.push(f.x + (rand(i, 1) - 0.5) * 22, 1, -f.y + (rand(i, 2) - 0.5) * 22, 2); aux.push(i / 8, rand(i, 3), rand(i, 5), 1); }
  add(instanced(geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] }), { base: [base, 4], aux: [aux, 4] }), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 base,aux; uniform float time; varying vec2 q; varying float t,f,sd; void main(){ f=base.w; sd=aux.y; t=fract(aux.x+time*(f>1.5?.35:f>.5?.8:.12)); vec3 o; float r; if(f>1.5){ o=vec3(0.,t*5.,0.); r=2.+t*5.; } else if(f>.5){ o=vec3(sin(time*6.+sd*6.)*.4,t*6.,0.); r=3.6*(1.-t*.7)*aux.w; } else { o=vec3(t*24.+(sd-.5)*5.,t*52.,-t*12.)*aux.w; r=(3.6+t*16.)*aux.w; } vec4 v=viewMatrix*vec4(base.xyz+o,1.); q=position.xy*2.; v.xy+=position.xy*r*2.; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float night; varying vec2 q; varying float t,f,sd; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ float r=length(q); if(r>1.) discard; float k=n(q*1.8+sd*9.)*.65+n(q*4.+sd*4.)*.35; if(f>1.5){ float a=smoothstep(1.,.2,r+(k-.5)*.7)*pow(1.-t,1.4)*.42*smoothstep(0.,.1,t); gl_FragColor=vec4(vec3(.72,.66,.56)*a,a); return; } if(f>.5){ float a=pow(1.-r,1.4)*(1.-t*.6); vec3 c=mix(vec3(1.,.9,.5),vec3(1.,.32,.06),clamp(t*1.4+r*.5,0.,1.)); gl_FragColor=vec4(c*a*1.35,a*.3); return; } float a=smoothstep(1.,.2,r+(k-.5)*.75)*smoothstep(0.,.08,t)*pow(1.-t,1.1)*.8; vec3 c=mix(vec3(.10,.10,.11),vec3(.34,.33,.33),k*.7+t*.3)+vec3(.9,.35,.08)*(1.-smoothstep(0.,.2,t))*.6; gl_FragColor=vec4(c*a,a); }' }), 13);
}

// ================= name plates =================
const box = document.getElementById('wtags'); let plates = []; const v3 = new THREE.Vector3();
function signs() {
  box.textContent = ''; plates = []; const plate = (x, y, h, cls, color, pic, a, b) => { const e = document.createElement('div'); e.className = cls; if (color) e.style.setProperty('--c', color); e.innerHTML = `<div class="wt">${pic === 9 ? '<svg class="i" viewBox="0 0 24 24"><path d="M12 2 1.500 21h21L12 2zm-1.300 7h2.600v6h-2.600V9zm0 7.500h2.600V19h-2.600z"/></svg>' : '<canvas width="96" height="96"></canvas>'}<span><b></b><small></small></span></div><div class="wstem"></div>`; e.querySelector('b').textContent = a; e.querySelector('small').textContent = b; const c = e.querySelector('canvas'); if (c) crest(c.getContext('2d'), pic, 0, 0, 96, true); box.append(e); plates.push({ e, x, y, h, home: pic === 1, w: e.offsetWidth, t: e.offsetHeight, s: e.querySelector('small'), hot: pic === 9 }); };
  if (fight != null) plate(mid(fight).x, mid(fight).y, 9, 'wx', '', 9, 'Under attack', ''); for (const s of sites) plate(s.x, s.y, (s.h || 20) + 30, '', `#${OUTFITS[s.o].color.toString(16).padStart(6, '0')}`, s.o, s.o === 1 ? game().S.name : OUTFITS[s.o].name, s.o === 1 ? game().S.b.length ? `HQ level ${game().hq}` : '' : game().band(s.i));
}
function place(now) {
  if (!plates.length) return; const W = world.size.w, H = world.size.h, open = !!document.querySelector('.panel:not([hidden])'), used = [], hit = game().S.hits[0], left = hit ? Math.max(0, hit.end - game().S.clock) : 0;
  for (const p of plates) { v3.set(p.x, p.h * U.big.value, -p.y).project(camera); const x = ((v3.x + 1) / 2) * W, y = ((1 - v3.y) / 2) * H, b = [x - p.w / 2, y - p.t, x + p.w / 2, y], on = !open && uni.tint.value > 0 && cam.d < 4200 && !show && v3.z < 1 && b[0] > 4 && b[2] < W - 4 && b[1] > 60 && b[3] < H - 70 && !hooks.zones.some((z) => b[2] > z[0] && b[0] < z[2] && b[3] > z[1] && b[1] < z[3]) && !used.some((z) => b[2] > z[0] && b[0] < z[2] && b[3] > z[1] && b[1] < z[3]); if (on) used.push(b); const o = on ? 'visible' : 'hidden'; if (p.e.style.visibility !== o) p.e.style.visibility = o; if (on) p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; if (p.hot) { const s = `${OUTFITS[foe].name} · ${Math.floor(left / 3600)} h ${Math.floor((left % 3600) / 60)} min`; if (p.s.textContent !== s) { p.s.textContent = s; p.w = p.e.offsetWidth; } } }
}

// ================= every frame =================
const along = (P, len, s, o) => { let i = 0; while (i < len.length - 2 && len[i + 1] < s) i++; const a = P[i], b = P[(i + 1) % P.length], t = (s - len[i]) / (len[i + 1] - len[i] || 1); o.x = a[0] + (b[0] - a[0]) * t; o.y = a[1] + (b[1] - a[1]) * t; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, tmp = {}; let sec = 0;
function step(now) { if (!game() || !game().S) return;
  group.visible = uni.tint.value > 0; trim(); place(now); if (show) show.frame(now); pins(); if (!people) return; const dt = Math.min(0.1, now / 1000 - sec); sec = now / 1000; U.yaw.value = cam.a; U.big.value = Math.min(6, Math.max(0.8, cam.d / 600));
  const close = cam.d < 1100, size = Math.min(2.6, Math.max(1.4, cam.d / 330)); const quietly = show && show.solo || staged; people.visible = blobs.visible = close && !quietly; rigs.visible = rigBlobs.visible = cam.d < 2600 && !quietly; if (!group.visible) return;
  if (close) { people.material.uniforms.size.value = size; const A = people.geometry.attributes.inst; men.forEach((m, i) => { let x = m.x, y = m.y, a = m.a, w = 0; if (m.walk) { const L = m.walk.len.at(-1); m.walk.s = (m.walk.s + dt * 3.4) % L; const z = along(m.walk.P, m.walk.len, (m.walk.s + L) % L, tmp); a = -z; x = tmp.x - Math.sin(z) * m.walk.side; y = -(tmp.y + Math.cos(z) * m.walk.side); w = 100 + ((sec * 7 + m.ph) % 6.283); } else if (m.clash) { const k = Math.sin(sec * 2.6 + m.ph); x += Math.cos(a) * k * 1.6; y += Math.sin(a) * k * 1.6; w = 100 + ((sec * 10 + m.ph) % 6.283); } A.array.set([x, -y, a, w], i * 4); }); A.needsUpdate = true; }
  const robbed = game().S.p ? game().S.p.conv : {}, on2 = game().S.p ? game().S.p.on : 0; const A = rigs.geometry.attributes.inst, k = Math.min(5, Math.max(1.35, cam.d / 260)); trucks.forEach((t, i) => { const s = (sec * (t.R.hot ? 13 : 10)) % (t.R.L + 50) - t.i * 9.2 * k, in1 = Math.min(1, Math.max(0, s / 12)) * Math.min(1, Math.max(0, (t.R.L - s) / 12)), a = along(t.R.P, t.R.len, Math.min(t.R.L, Math.max(0, s)), tmp); t.a += Math.atan2(Math.sin(a - t.a), Math.cos(a - t.a)) * Math.min(1, dt * 6 + (in1 < 0.1 ? 1 : 0)); const gone = t.o > 1 && !t.R.hot && robbed[t.o] > on2; t.x = tmp.x; t.y = tmp.y; t.seen = in1 > 0.5 && !gone; A.array.set([tmp.x, -tmp.y, t.a, gone ? 0 : in1 * k], i * 4); }); A.needsUpdate = true; for (const m of boards) { m.rotation.y = -cam.a; m.scale.setScalar(Math.min(3.2, Math.max(1, cam.d / 480))); }
}
export const truckAt = (o) => { const t = trucks.find((q) => q.o === o && !q.R.hot && q.i === 1 && q.seen); return t ? { x: t.x, y: t.y } : null; };

// ================= billboards =================
let boards = []; export const boardAt = (z) => { const m = boards.find((b) => b.userData.z === z); return m ? { x: m.position.x, y: -m.position.z } : null; };
function billboards() { // real boards on posts, turned to face you, with whatever somebody paid to say
  boards = []; const S = game().S; for (const b of (S.p && S.p.boards) || []) { const c = document.createElement('canvas'); c.width = 512; c.height = 224; const g = c.getContext('2d'), col = `#${OUTFITS[b.o].color.toString(16).padStart(6, '0')}`; g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 512, 224); g.fillStyle = col; g.fillRect(0, 0, 512, 16); g.fillRect(0, 178, 512, 46); crest(g, b.o, 10, 182, 38, true); g.fillStyle = b.o === 1 ? '#1b1405' : '#fff'; g.font = '800 24px Overpass, sans-serif'; g.textBaseline = 'middle'; g.fillText(b.o === 1 ? S.name : OUTFITS[b.o].name, 60, 203); g.fillStyle = '#17191f'; g.textAlign = 'center'; let f = 52, L; do { g.font = `800 ${f}px Overpass, sans-serif`; L = ['']; for (const w of b.t.split(' ')) { const t = `${L.at(-1)} ${w}`.trim(); if (g.measureText(t).width > 470 && L.at(-1)) L.push(w); else L[L.length - 1] = t; } f -= 4; } while (L.length * (f + 6) > 150 && f > 24); L.forEach((t, i) => g.fillText(t, 256, 98 + (i - (L.length - 1) / 2) * (f + 8)));
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 4; const T = world.turf.tiles[b.z], own = sites.find((s) => s.i === b.z), H = b.z === S.home && S.b.find((q) => q.t === 'hq'), at = H ? R.rect('hq', H) : own || { x: T.c[0] / 10, y: T.c[1] / 10 }, gate = own && own.gates.slice().sort((q, w) => dist(q, at) - dist(w, at))[b.o === 1 || own.gates.length < 2 ? 0 : 1], x = gate ? gate.x + gate.nx * 16 + gate.ny * 26 : at.x - 60, z = -(gate ? gate.y + gate.ny * 16 - gate.nx * 26 : at.y - 60), G2 = new THREE.Group(); G2.position.set(x, 0, z); const W2 = 62, H2 = 27, y = 20 + H2 / 2; const mk = (w, h, d, X, Y, Z, m) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(X, Y, Z); e.renderOrder = 11; e.frustumCulled = false; G2.add(e); return e; }, dark = new THREE.MeshBasicMaterial({ color: 0x23292b, transparent: true }), post = new THREE.MeshBasicMaterial({ color: 0x4a5256, transparent: true }); for (const q of [-20, 20]) mk(2, 22, 2, q, 11, -1.5, post); mk(W2 + 3, H2 + 3, 2, 0, y, -1.2, dark); const face = new THREE.Mesh(new THREE.PlaneGeometry(W2, H2), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); face.position.set(0, y, 0.1); face.renderOrder = 12; face.frustumCulled = false; G2.add(face); mk(W2, 1.2, 3, 0, y - H2 / 2 - 2.2, 1, post); G2.geometry = { dispose() { tx.dispose(); } }; G2.userData.z = b.z; group.add(G2); boards.push(G2); } }

// ================= start, and again when you move house =================
let at = '';
function build() {
  at = game().turf; if (show) return; for (const m of [...group.children]) { group.remove(m); m.geometry.dispose(); } people = null;
  deal(); held.key = ''; bases(); frontLines(); banners(); convoys(window.pcw.fx() && window.pcw.fx().net); units(); battle(); billboards(); signs(); uni.war.value = 1; redraw();
}
const before = hooks.drawn; hooks.drawn = (now) => { before && before(now); step(now); };
setInterval(() => { if (!hooks.paused && window.pcwReady && game() && game().S && window.pcw.fx() && window.pcw.fx().net && at !== game().turf && !show) build(); }, 150);
window.pcwWar = { boardAt, sync, carry, play, pick, get show() { return show; }, get sites() { return sites; }, get fight() { return fight; }, get routes() { return routes; }, get at() { return at; }, OUTFITS };
export { sheet, along, boxes, geom, mid, people, rgb, rigs, spriteMat }; // for raid.js, which draws with the same trucks and people

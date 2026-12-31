// Draws your base, rival bases and raids on the real Lloyd map.
import { THREE, cam, camera, hooks, redraw, scene, setOwner, setOutfits, uni, world } from './map.js';
import { drawBase } from './base-art.js';
import { clear, under, war } from './lots.js';
import { pen, seal, mats, trim, join, U } from './kit3.js';
import { MAN, RIG, body, puffs, QUAD, instanced } from './people.js';
import { CREW } from './rules.js';
export const COL = ['#ffb21a', '#e8336d', '#3b8df0', '#9a5cf0'];
const num = (h) => parseInt(h.slice(1), 16), rgb = (h) => [num(h) >> 16, (num(h) >> 8) & 255, num(h) & 255];
setOutfits(COL.map((c) => ({ name: '', color: num(c) })));
export const spot = (i) => { const c = world.turf.tiles[i].c; return { x: c[0] / 10, y: c[1] / 10 }; };
const memo = new Map();
export function lots(i) { // free building spots on a real street, nearest the middle first
  if (!memo.has(i)) { const T = world.turf.tiles[i], c = spot(i), L = []; T.g.forEach((g) => { const a = (g[2] * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a); for (let x = 0; x < g[5]; x++) for (let y = 0; y < g[6]; y++) { if (g[7][y * g[5] + x] !== '1') continue; const u = (x + 0.5 - g[5] / 2) * g[3], v = (y + 0.5 - g[6] / 2) * g[4], q = { x: g[0] + u * C - v * S, y: g[1] + u * S + v * C, a: g[2] + (y + 0.5 < g[6] / 2 ? 180 : 0), w: g[3], d: g[4] }; q.e = Math.hypot(q.x - c.x, q.y - c.y); L.push(q); } }); L.sort((p, q) => p.e - q.e);
    const O = []; for (const q of L) if (O.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > (o.w + q.w) * 0.42)) O.push(q); if (O.length) { const h = O[0]; O.sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y)); } memo.set(i, O.slice(0, 40)); }
  return memo.get(i);
}
const baked = new Map(), group = new THREE.Group(); scene.add(group); let sig = '';
function bake(q) { let r = q.r; if (Math.cos((r.a * Math.PI) / 180) > 0) r = { ...r, a: r.a + 180 }; const key = [q.k, q.l, r.x.toFixed(1), r.y.toFixed(1), q.o, q.up, uni.sun.value.x.toFixed(2)].join('|'); let b = baked.get(key); if (b) return b; const out = pen(); out.rich = true; const h = drawBase(out, r, q.i, q.k, q.l, Math.abs(Math.round(r.x * 7 + r.y * 3)) % 997, rgb(COL[q.o]), q.up); b = seal(out, h); if (baked.size > 300) baked.delete(baked.keys().next().value); baked.set(key, b); return b; }
export function show(list, owners) { // list: [{ i, o, k, l, lot, up, dead }], owners: Map tile -> owner
  if (!world.bMat) return; world.turf.tiles.forEach((_, i) => { const o = owners.has(i) ? owners.get(i) + 1 : 0; if (world.owner(i) !== o) setOwner(i, o); });
  const L = list.map((q) => ({ ...q, r: lots(q.i)[q.lot] })).filter((q) => q.r), key = JSON.stringify(L.map((q) => [q.i, q.k, q.l, q.lot, q.up, q.dead])) + uni.sun.value.x.toFixed(2); if (key === sig) return; sig = key; mats(); for (const m of [...group.children]) { group.remove(m); m.geometry.dispose(); }
  war.hide.clear(); war.rects.length = 0; const B = []; for (const q of L) { for (const b of under(q.r)) war.hide.add(b); war.rects.push({ ...q.r, f: 0 }); const b = bake(q); q.h = b.h; B.push(q.dead ? { ...b, solid: { p: [], n: [], c: [], a: [] }, sh: [], move: { p: [], n: [], c: [], a: [], piv: [], ax: [] }, puffs: [[q.r.x, 1, -q.r.y, 0, 0.8], [q.r.x + 5, 1, -q.r.y - 4, 1, 1]] } : b); } if (B.length) join(group, B); clear(); redraw();
}
const v3 = new THREE.Vector3(); export const at = (x, y, h = 0) => { v3.set(x, h, -y).project(camera); return [((v3.x + 1) / 2) * innerWidth, ((1 - v3.y) / 2) * innerHeight, v3.z < 1]; };
const box = document.getElementById('plates'); let plates = [];
export function setPlates(L) { // [{ x, y, h, html, cls, on }]
  const key = JSON.stringify(L.map((q) => [q.x, q.y, q.html, q.cls])); if (box.dataset.key === key) return; box.dataset.key = key; box.textContent = ''; plates = L.map((q) => { const e = document.createElement(q.on ? 'button' : 'div'); e.className = `plate ${q.cls || ''}`; e.innerHTML = q.html; e.style.visibility = 'hidden'; if (q.on) e.onclick = q.on; box.append(e); return { ...q, e }; }); redraw();
}
const before = hooks.drawn; hooks.drawn = (now) => { before && before(now); trim(); for (const p of plates) { const [x, y, ok] = at(p.x, p.y, p.h || 0), on = ok && cam.d < (p.far || 1400) && x > -30 && x < innerWidth + 30 && y > 30 && y < innerHeight; p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; p.e.style.visibility = on ? '' : 'hidden'; } };

// ---------- the crew in a raid ----------
const MAX = 260, NP = 260; let army = null;
export function open() { close(); const mk = (base, n, mat, o) => { const m = new THREE.Mesh(instanced(base, { inst: [new Float32Array(n * 4), 4], icol: [new Float32Array(n * 4), 4] }), mat); m.renderOrder = o; m.frustumCulled = false; scene.add(m); return m; }; army = { men: mk(MAN, MAX, body(true), 10), rigs: mk(RIG, 24, body(false), 10), fx: mk(QUAD, NP, puffs, 14), sh: [], t: 0 }; }
export function close() { if (!army) return; for (const m of [army.men, army.rigs, army.fx]) { scene.remove(m); m.geometry.dispose(); if (m !== army.fx) m.material.dispose(); } army = null; redraw(); }
export function boom(x, y) { for (let i = 0; i < 9; i++) army.sh.push({ b: 1, x: x + Math.sin(i * 2.4) * 12, y: y + Math.cos(i * 3.1) * 12, t: -i * 0.05 }); }
export function shot(s) { if (army.sh.length < 230) army.sh.push({ ...s, t: 0 }); }
export function draw(r, dt) {
  const A = army; A.t += dt; const M = A.men.geometry.attributes, R = A.rigs.geometry.attributes, F = A.fx.geometry.attributes; let m = 0, g = 0, f = 0;
  for (const u of r.u) { const rig = CREW[u.k].rig; if (u.hp <= 0 && (u.dead = (u.dead || 0) + dt) > 3) continue; const c = rgb(CREW[u.k].col).map((v) => v / 255), down = u.hp <= 0 ? Math.min(1, u.dead * 4) : 0; if (rig) { if (g < 24) { R.inst.array.set([u.x, -u.y, u.a, 1], g * 4); R.icol.array.set([...c, 0], g * 4); g++; } } else if (m < MAX) { M.inst.array.set([u.x, -u.y, u.a, down ? 0 : A.t * (u.go ? 13 : 9) + u.x], m * 4); M.icol.array.set([...c, down], m * 4); m++; } }
  A.sh = A.sh.filter((q) => (q.t += dt) < (q.b ? 0.9 : q.big ? 0.9 : 0.3)); for (const q of A.sh) { if (f >= NP || q.t < 0) continue; if (q.b) { const k = q.t / 0.9; F.inst.array.set([q.x, 5 + k * 14, -q.y, 6 + k * 10], f * 4); F.icol.array.set(k < 0.3 ? [1, 0.75, 0.3, 0.9] : [0.45, 0.43, 0.42, 0.7 * (1 - k)], f * 4); } else { const k = q.t / (q.big ? 0.9 : 0.3); F.inst.array.set([q.x + (q.X - q.x) * k, q.z + (q.Z - q.z) * k + (q.big ? Math.sin(k * 3.14) * 45 : 0), -(q.y + (q.Y - q.y) * k), q.big ? 3.4 : 1.7], f * 4); F.icol.array.set([1, 0.82, 0.35, 1], f * 4); if (q.big && k > 0.93) { q.b = 1; q.t = 0; q.x = q.X; q.y = q.Y; } } f++; }
  A.men.geometry.instanceCount = m; A.rigs.geometry.instanceCount = g; A.fx.geometry.instanceCount = f; for (const q of [M, R, F]) for (const k of ['inst', 'icol']) q[k].needsUpdate = true; redraw();
}

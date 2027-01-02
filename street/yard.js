// Fortress yards: the slab, floodlights and wall round every base building. u along the street, v toward it, metres.
import { C } from './home-art.js';
import { lite } from './lite.js';
const WALL = 3, METAL = 7, LAMP = 9, STUCCO = 12, FLOOD = [255, 246, 226], k = (c, f) => c.map((x) => Math.min(255, x * f));
const CON = [146, 144, 137], DARK = [58, 63, 70], STEEL = [92, 100, 110], YEL = [236, 178, 44], BLK = [34, 35, 38], TAN = [176, 156, 116], BRASS = [196, 150, 62];
export function yard(P, l, top, W, F, kind) { // before the building: the ground it stands on
  const f = (P.f = l / top), S = P.S, c = (f > 0.45 ? [112, 112, 109] : f > 0.2 ? [110, 106, 98] : [106, 98, 82]).map((x, i) => x * 0.62 + P.own[i] * 0.38); P.S = P.out.pad; const w = W - 0.5, d = F - 0.5, q = (a, b, e, g, y, col) => P.face([[a, b], [e, b], [e, g], [a, g]].map(([u, v]) => P.p(u, y, v)), P.p(0, -9, 0), col, WALL);
  q(-w, -d, w, d, 0.02, c); const n = 3; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = -w + (2 * w * i) / n, b = -d + (2 * d * j) / n; q(a + 0.07, b + 0.07, a + (2 * w) / n - 0.07, b + (2 * d) / n - 0.07, 0.03, k(c, 1.02 + P.rnd() * 0.14)); }
  for (let i = 0; i < 7; i++) { const u = (P.rnd() - 0.5) * w * 1.6, v = (P.rnd() - 0.5) * d * 1.6, r = 0.6 + P.rnd() * 1.4; q(u - r, v - r * 0.6, u + r, v + r * 0.6, 0.04, k(c, 0.86)); } P.S = S;
  rim(P, W + 0.4, F + 0.4, 1.6, [104, 92, 68], 0.8);
  flood(P, -W + 0.9, -F + 0.9, 8.4, 1); flood(P, W - 0.9, -F + 0.9, 8.4, -1); const m = P.p(0, 0, 0), L = P.out.lights; L.push([m[0], m[2], 25, 0.33, 0.28, 0.20, 0]); if (f > 0.3) { const a = P.p(0, 0, F * 0.6); L.push([a[0], a[2], 13, 0.42, 0.29, 0.13, 0.1]); }
  const cast = P.out.shadow; P.out.shadow = () => {}; // small things don't cast shadows: it doubled the work
  // what every guarded yard has: stores against the wall, drums, a sandbag post by the gate
  const e = W - 1.5, g = F - 1.6; for (let i = 0; i < 1 + Math.round(f * 3); i++) P.crate(-e + i * 1.15, g, 1, 0, P.pick([[104, 110, 74], [126, 96, 62], [92, 98, 70]])); if (f > 0.4) P.crate(-e + 0.5, g, 0.9, 0.85, [110, 116, 80]); for (let i = 0; i < 2 + Math.round(f * 2); i++) P.barrel(e - i * 0.95, g + 0.2, P.pick([[176, 62, 44], [70, 92, 116], [196, 150, 50]])); if (f > 0.25) P.bags(e - 0.6, 1.5, 1.3, 1.9, 4.4, 3);
  if (f > 0.3) { P.man(-2.6, g, 1, 1); P.man(e - 1.2, -1.5, 1, 1); }
  P.out.shadow = cast;
  if (kind === 'hq' && f > 0.3) { const u = -W + 3, v = -F + 2.6, h = 11 + f * 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.bar([u + i * 0.9, 0, v + j * 0.9], [u + i * 0.35, h, v + j * 0.35], 0.18, STEEL); for (let y = 1.6; y < h; y += 2) { const z = 0.9 - (0.55 * y) / h; P.bar([u - z, y, v + z], [u + z, y + 1.6, v + z], 0.1, STEEL); P.bar([u + z, y, v + z], [u + z, y + 1.6, v - z], 0.1, STEEL); } P.box(u - 1, v - 1, u + 1, v + 1, h, h + 0.25, DARK); for (const [y, R] of [[0.25, 0.9], [0.75, 1.35], [1.45, 1.45], [2.1, 1.1], [2.55, 0.6]]) P.tank(u, v, R, h + y, h + y + 0.68, [226, 228, 226], 9); P.box(u - 0.14, v - 0.14, u + 0.14, v + 0.14, h + 3.3, h + 3.6, [255, 70, 50], LAMP); }
  if (kind === 'tank' && f > 0.25) { const u = W - 1.7, v = -F + 3.4, h = 12.5, a = P.p(u, 0, v); P.bar([u, 0, v], [u, h, v], 0.42, STEEL); for (const s of [-1, 1]) P.bar([u + s * 0.9, 0, v + 0.8], [u, h * 0.7, v], 0.14, DARK); P.tank(u, v, 0.42, h - 0.6, h + 0.2, DARK, 8); P.puff(u, h + 0.7, v, 1.25, 1); L.push([a[0], a[2], 19, 1.0, 0.46, 0.12, 0.3, h + 2, 0, 0, 15]); }
  const glowAt = (u, v, r, R, g2, b2, q = 0.4) => { const a = P.p(u, 0, v); L.push([a[0], a[2], r, R, g2, b2, q]); }, lit = (u0, v0, u1, v1, y0, y1) => P.box(u0, v0, u1, v1, y0, y1, [255, 188, 100], LAMP);
  if (kind === 'vault') glowAt(0, 6, 8, 0.6, 0.4, 0.16); if (kind === 'barracks') { glowAt(0, 5, 9, 0.8, 0.5, 0.2); if (l === 4) { lit(-1.7, 2.82, 1.7, 2.9, 0.6, 3.2); for (const u of [-3.6, 3.6]) lit(u - 0.6, 2.62, u + 0.6, 2.7, 1.9, 3); } } if (kind === 'shop' || kind === 'hq') glowAt(0, 4, 11, 0.7, 0.5, 0.24); if (kind === 'yard' && l === 4) for (const u of [-7.8, 0, 7.8]) { lit(u - 0.5, -3.1, u + 0.5, -3.02, 0.5, 2.6); glowAt(u, -2, 5, 0.6, 0.36, 0.14); }
  if (kind === 'yard') { const a = P.p(-3, 0, 2); L.push([a[0], a[2], 11, 0.95, 0.46, 0.14, 0.5]); }
}
// Round every guarded yard: a knee-high ring of road barriers, higher and better armed with every level, open on the street side. OURS: it is scenery, like the chain link it replaces. Your crew steps over it, and only the walls you put up yourself stop anyone.
export function ring(P, a, b, g, v1) {
  const f = P.f || 0, cast = P.out.shadow, low = lite.value, h = f > 0.6 ? 1.35 : 1.05, hi = f > 0.6, c0 = hi ? [136, 137, 134] : CON; P.out.shadow = () => {};
  const run = (u0, v0, u1, v1) => { // along u or along v
    const L = Math.hypot(u1 - u0, v1 - v0); if (L < 1) return; const n = Math.max(1, Math.round(L / (low ? 8 : 4))), x = Math.abs(u1 - u0) > Math.abs(v1 - v0), bx = (t0, t1, w, y0, y1, c, st = STUCCO) => { const A = [u0 + (u1 - u0) * t0, v0 + (v1 - v0) * t0], B = [u0 + (u1 - u0) * t1, v0 + (v1 - v0) * t1], [p0, p1] = [Math.min(A[0], B[0]), Math.max(A[0], B[0])], [q0, q1] = [Math.min(A[1], B[1]), Math.max(A[1], B[1])]; x ? P.box(p0, q0 - w, p1, q1 + w, y0, y1, c, st) : P.box(p0 - w, q0, p1 + w, q1, y0, y1, c, st); };
    for (let i = 0; i < n; i++) { const t0 = i / n + 0.07 / L, t1 = (i + 1) / n - 0.07 / L, e = 0.95 + P.rnd() * 0.12; if (!low) bx(t0, t1, 0.40, 0, 0.30, k(c0, 0.84 * e)); bx(t0, t1, 0.23, low ? 0 : 0.30, h, k(c0, 1.10 * e)); if (hi && !low) bx(t0, t1, 0.05, h + 0.42, h + 0.50, STEEL, WALL); }
    if (hi && !low) for (let i = 0; i <= n; i++) bx(i / n - 0.05 / L, i / n + 0.05 / L, 0.05, h, h + 0.5, STEEL, WALL);
  };
  run(-a, b, a, b); run(-a, b, -a, v1); run(a, b, a, v1); run(-a, v1, -g, v1); run(g, v1, a, v1);
  const pier = (u, v, s, H, stripe) => { P.box(u - s, v - s, u + s, v + s, 0, H, k(c0, 0.98), STUCCO); P.box(u - s - 0.1, v - s - 0.1, u + s + 0.1, v + s + 0.1, H, H + 0.18, k(c0, 1.18), STUCCO); if (stripe) { P.box(u - s - 0.03, v - s - 0.03, u + s + 0.03, v + s + 0.03, 0.45, 0.85, YEL); if (!low) for (const e of [-1, 1]) P.box(u + e * s * 0.5 - s * 0.24, v - s - 0.05, u + e * s * 0.5 + s * 0.24, v + s + 0.05, 0.45, 0.85, BLK); } };
  for (const [u, v] of [[-a, b], [a, b], [-a, v1], [a, v1]]) pier(u, v, hi ? 0.62 : 0.5, h + (hi ? 0.75 : 0.45), true); for (const u of [-g, g]) pier(u, v1, 0.42, h + 0.55, true);
  P.out.shadow = cast;
}
function rim(P, a, b, f, col, al) { // worn earth fading into the lawn, only round the edge: the slab covers the middle
  const S = P.out.soft, c = [[-a, -b], [a, -b], [a, b], [-a, b]], g = c.map(([u, v]) => [u + Math.sign(u) * f, v + Math.sign(v) * f]), put = ([u, v], k) => { const p = P.p(u, 0, v); S.push(p[0], p[2], ...col, k * 255); };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; put(c[i], al); put(g[i], 0); put(g[j], 0); put(c[i], al); put(g[j], 0); put(c[j], al); }
}
function flood(P, u, v, h, s) { P.box(u - 0.35, v - 0.35, u + 0.35, v + 0.35, 0, 0.7, CON); P.bar([u, 0, v], [u, h, v], 0.26, DARK); P.bar([u - 0.9, h, v], [u + 0.9, h, v], 0.2, DARK); for (const e of [-0.62, 0.62]) P.box(u + e - 0.46, v - 0.1, u + e + 0.46, v + 0.42, h, h + 0.75, FLOOD, LAMP, DARK); const a = P.p(u + s * 4.6, 0, v + 4.8), b = P.p(u, 0, v); P.out.lights.push([a[0], a[2], 14, 0.80, 0.77, 0.68, 0.9, h + 0.35, b[0] - a[0], b[2] - a[2], 9]); }
function lamp(P, u, v, y, z = 1) { // corner searchlight: squat plinth, fork, a drum with a lens at both ends, so it reads as a lamp from inside the base too. Nothing up here ever shoots, so it must not look like a gun
  P.tank(u, v, 0.95 * z, y, y + 0.3 * z, BLK, 6); for (const s of [-1, 1]) P.box(u + s * 0.78 * z - 0.08, v - 0.2 * z, u + s * 0.78 * z + 0.08, v + 0.2 * z, y + 0.3 * z, y + 1.3 * z, DARK);
  P.box(u - 0.68 * z, v - 0.45 * z, u + 0.68 * z, v + 0.55 * z, y + 0.45 * z, y + 1.75 * z, STEEL, METAL); P.box(u - 0.58 * z, v - 0.55 * z, u + 0.58 * z, v + 0.65 * z, y + 0.53 * z, y + 1.66 * z, FLOOD, LAMP, FLOOD); }
export const WALLH = [1.7, 2.1, 2.7, 3.0, 3.3, 3.8]; // six walls you can tell apart: scrap steel, earth baskets, concrete, concrete with wire, plated with lamps, armoured with corner searchlights
const flat = (P, u, _, h, fn) => { const cast = P.out.shadow; P.out.shadow = () => {}; fn(); P.out.shadow = cast; const [a, b, c, d] = u; P.out.shadow([[a, c], [b, c], [b, d], [a, d]].map(([x, z]) => { const q = P.p(x, 0, z); return [q[0], q[2]]; }), h); }; // one shadow for the whole thing
export const wallPiece = (P, l, len) => flat(P, [-len / 2, len / 2, -0.45, 0.45], 0, WALLH[l - 1], () => piece(P, l, len));
export const wallPost = (P, l, t, h, w) => { const s = l < 3 ? 0.5 : w.g ? 0.7 : 1.3; flat(P, [t - s, t + s, -s, s], 0, h + 0.8, () => post(P, l, t, h, w)); };
function piece(P, l, len) { // one straight piece along u, centred on the lot
  const a = -len / 2, b = len / 2, h = WALLH[l - 1], x = 1, y = 0, at = (t) => [t, 0], bx = (t0, t1, w, y0, y1, c, st = WALL, top) => P.box(t0, -w, t1, w, y0, y1, c, st, top);
  const wire = (y0) => { if (lite.value) return; const n = Math.round(len / 1.9); for (let i = 0; i < n; i++) { const p = at(a + (i * len) / n), q = at(a + ((i + 1) * len) / n), s = i % 2 ? 1 : -1; P.bar([p[0] + y * 0.22 * s, y0 + (i % 2) * 0.55, p[1] + x * 0.22 * s], [q[0] - y * 0.22 * s, y0 + (1 - (i % 2)) * 0.55, q[1] - x * 0.22 * s], 0.07, [170, 174, 178]); } for (const t of [a + 0.1, 0]) { const p = at(t); P.bar([p[0], y0, p[1]], [p[0], y0 + 0.75, p[1]], 0.1, DARK); } };
  const stripes = (y0, y1, w) => { const n = lite.value ? 1 : Math.round(len / 1.1); bx(a, b, w - 0.015, y0, y1, BLK); for (let i = 0; i < n; i += 2) bx(a + (i * len) / n, a + ((i + 1) * len) / n, w, y0, y1, YEL); };
  if (l === 1) { const n = 4; for (let i = 0; i < n; i++) bx(a + (i * len) / n, a + ((i + 1) * len) / n - 0.05, 0.09, 0.05, h * (0.86 + P.rnd() * 0.2), P.pick([[122, 116, 106], [134, 92, 66], [104, 112, 118], [112, 104, 92]]), METAL); for (const t of [a, 0]) bx(t - 0.1, t + 0.1, 0.16, 0, h + 0.2, DARK); }
  if (l === 2) { const n = Math.round(len / 1.5); for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) bx(a + (i * len) / n + 0.05, a + ((i + 1) * len) / n - 0.05, 0.62 - r * 0.1, r * h * 0.52, h * (r ? 1 : 0.5) - P.rnd() * 0.1, k(TAN, 0.84 + P.rnd() * 0.24)); }
  if (l >= 3) { const n = lite.value ? 1 : 2, c = l === 6 ? [96, 101, 106] : l === 5 ? [128, 130, 130] : CON; for (let i = 0; i < n; i++) { const t0 = a + (i * len) / n + 0.05, t1 = a + ((i + 1) * len) / n - 0.05, e = 0.94 + P.rnd() * 0.12; bx(t0, t1, 0.72, 0, 0.55, k(c, 0.82 * e), STUCCO); bx(t0, t1, 0.36, 0.55, h - 0.22, k(c, e), STUCCO); bx(t0 - 0.04, t1 + 0.04, 0.46, h - 0.22, h, k(c, 1.14 * e)); bx(t0 + 0.5, t1 - 0.5, 0.39, 0.95, h - 0.75, k(c, 0.9 * e), STUCCO); }
    P.box(-0.22, -0.46, 0.22, 0.46, h - 0.75, h - 0.45, [255, 200, 120], LAMP);
    if (l === 3 || l === 4) stripes(0.58, 0.86, 0.40); if (l >= 4) wire(h);
    if (l >= 5) { bx(a, b, 0.5, h - 0.75, h - 0.3, l === 6 ? STEEL : [104, 112, 120], METAL); for (const t of [a + 0.4, 0]) bx(t - 0.3, t + 0.3, 0.66, 0, h + 0.18, l === 6 ? DARK : STEEL); stripes(0.58, 0.9, l === 6 ? 0.56 : 0.44); }
    if (l === 6) { bx(a, b, 0.62, 0.9, 1.7, [70, 76, 84], METAL); for (let i = 0; i < 4; i++) bx(a + ((i + 0.5) * len) / 4 - 0.12, a + ((i + 0.5) * len) / 4 + 0.12, 0.68, 1.15, 1.42, BRASS); } }
}
function post(P, l, t, h, w) { // where walls meet, and either side of a gate. Searchlights from level 4
  const s = l < 3 ? 0.7 : w.g ? 0.62 : l < 5 ? 1.2 : 1.4, H = h + (l < 3 ? 0.3 : 0.5), c = l < 3 ? DARK : l < 5 ? k(CON, 0.96) : l === 5 ? [120, 124, 128] : [84, 90, 98];
  if (l < 3) { P.box(t - 0.45, -0.45, t + 0.45, 0.45, 0, H, c); return; }
  P.box(t - s - 0.2, -s - 0.2, t + s + 0.2, s + 0.2, 0, 0.6, k(c, 0.8), STUCCO); P.box(t - s, -s, t + s, s, 0.6, H, c, STUCCO); P.box(t - s - 0.15, -s - 0.15, t + s + 0.15, s + 0.15, H, H + 0.25, k(c, 1.14));
  if (!w.g) { const z = (2 * s) / 5; P.box(t - s - 0.03, -s - 0.03, t + s + 0.03, s + 0.03, 0.7, 1.15, YEL); for (const g of [-s + z, -s + 3 * z]) { P.box(t + g, -s - 0.05, t + g + z, s + 0.05, 0.7, 1.15, BLK); P.box(t - s - 0.05, g, t + s + 0.05, g + z, 0.7, 1.15, BLK); } }
  if (w.o === 0 && !w.g) return; // inside corners stay plain
  if (w.g || l < 4) P.box(t - 0.3, -0.3, t + 0.3, 0.3, H + 0.25, H + 0.6, [255, 190, 96], LAMP); else lamp(P, t, 0, H + 0.25, l === 6 ? 1.45 : l === 5 ? 1.3 : 1.2);
  if (l >= 5 && !w.g) { const p = P.p(t, 0, 0); P.out.lights.push([p[0], p[2], 8, 0.6, 0.42, 0.18, 0.4]); }
}

// ---------- small working parts on the buildings themselves, seen close up. Not drawn on the light version ----------
export function dress(P, t, l, W, F) {
  if (lite.value) return; const cast = P.out.shadow; P.out.shadow = () => {};
  const vent = (u, v, y, s = 1) => { P.box(u - 0.8 * s, v - 0.6 * s, u + 0.8 * s, v + 0.6 * s, y, y + 0.8 * s, [148, 152, 154], METAL, DARK); P.tank(u, v, 0.45 * s, y + 0.8 * s, y + 0.95 * s, BLK, 7); };
  const spot = (u, v, y) => { P.bar([u, y, v], [u, y + 1.1, v], 0.1, DARK); P.box(u - 0.3, v - 0.12, u + 0.3, v + 0.2, y + 1.1, y + 1.5, FLOOD, LAMP, DARK); };
  if (t === 'hq' && l === 4) { vent(2.4, -6.4, 6.2, 1.1); P.bags(7.6, 2.4, 1.9, 0, 6.2832, 1, 9.9); P.bar([-7.8, 8, -3], [-7.8, 13.6, -3], 0.12, STEEL); for (const y of [11, 12, 13]) P.bar([-8.7, y, -3], [-6.9, y, -3], 0.08, STEEL); spot(-9, 2.4, 4.3); spot(6.4, 4.8, 9.9); }
  if (t === 'vault' && l === 4) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spot(i * 6.2, -1.4 + j * 5.3, 4.2);
  if (t === 'barracks' && l === 4) { vent(-7.4, -4, 6.1, 1.1); vent(7.2, -4, 6.1, 1.1); P.table(-6, 7.6); }
  if (t === 'yard' && l === 4) { P.table(-3, 9.4); P.bar([-9.8, 0, -2], [-9.8, 3, -2], 0.12, DARK); P.bar([-9.8, 0, 4], [-9.8, 3, 4], 0.12, DARK); P.bar([-9.8, 2.8, -2], [-9.8, 2.8, 4], 0.05, BLK); for (const [i, c] of [[0, TAN], [1, [92, 104, 72]], [2, [120, 60, 48]]]) P.box(-9.86, -1.2 + i * 1.7, -9.74, 0 + i * 1.7, 1.5, 2.75, c); }
  if (t === 'shop' && l === 4) { vent(-6, -6.6, 4.7, 1.2); vent(-2, -4, 4.7, 0.9); }
  if (t === 'tank' && l > 2) { P.bar([-W + 2, 0.5, F - 4], [W - 3, 0.5, F - 4], 0.4, STEEL); for (const u of [-5, 0, 5]) { P.bar([u, 0.5, F - 4], [u, 0.5, F - 8], 0.3, STEEL); P.tank(u, F - 4, 0.5, 0.7, 0.85, [190, 60, 44], 8); } }
  P.out.shadow = cast;
}

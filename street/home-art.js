// Postal Code Wars: what each building looks like at each level. Sizes in metres, colours 0-255.
// Looks follow the aerial view and photos of Lloydminster: low pitched roofs and siding, three and four storey wood-frame walk-ups,
// flat strip malls with a painted sign band and stalls out front, light steel shops on gravel yards with tanks and trucks.
import { addBuilding, facade, windows, curtain, litSign } from './arch.js';

const KINDS = ['house', 'row', 'apt', 'mobile', 'shed', 'metal', 'flat', 'tank', 'unit', 'stack', 'rack', 'bin'];
const WALL = 3, HOUSE = 4, SHOP = 5, APT = 6, METAL = 7, FLAT = 2, STEEL = 1, LAMP = 9, TRIM = 10, BRICK = 11, STUCCO = 12; // wall and roof styles the map shader knows
export const C = {
  asphalt: [104, 106, 106], gravel: [172, 162, 142], dirt: [150, 128, 98], concrete: [178, 176, 168], line: [214, 214, 206], lawn: [104, 122, 72], white: [226, 226, 220], dark: [58, 62, 66], black: [44, 46, 48],
  yellow: [232, 176, 38], orange: [222, 110, 38], red: [186, 48, 42], blue: [48, 92, 150], green: [44, 112, 80], steel: [150, 156, 160], glass: [92, 122, 142], wood: [186, 152, 104], brick: [150, 98, 76], roof: [92, 90, 86], tan: [196, 180, 154], pipe: [128, 88, 64],
};
export const SIGN = [C.red, C.blue, C.green, C.orange, [122, 52, 104], [24, 118, 128]];
export const SIDE = [[206, 198, 182], [170, 176, 178], [188, 172, 146], [150, 158, 160], [214, 210, 200]];
const TRUCK = [C.white, C.red, C.blue, [210, 212, 214], C.black, C.orange];

const TALLER = 1.12, WIDER = 1.05; // your own buildings stand a little prouder than the town around them
export class Pen { // draws in a lot's own frame: u along the street, v toward the street, y up
  constructor(out, r, tile, seed) { Object.assign(this, { S: out.solid, G: out.pad, out, r, tile, seed, k: 0 }); const a = (r.a * Math.PI) / 180; this.c = Math.cos(a); this.s = Math.sin(a); this.top = 0; this.hs = TALLER; }
  true(fn) { const h = this.hs; this.hs = 1; fn(); this.hs = h; } // cars and people-sized things keep their real height
  rnd() { const x = Math.sin(this.seed * 12.9898 + ++this.k * 78.233) * 43758.5453; return x - Math.floor(x); }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  p(u, y, v) { return [this.r.x + u * this.c - v * this.s, y * this.hs, -(this.r.y + u * this.s + v * this.c)]; }
  // flat face, turned so it looks away from the point `from`
  face(Q, from, col, st, uv, B = this.S) {
    const m = [0, 1, 2].map((i) => Q.reduce((a, q) => a + q[i], 0) / Q.length), a = Q[0], b = Q[1], c = Q[2], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], d = n[0] * (m[0] - from[0]) + n[1] * (m[1] - from[1]) + n[2] * (m[2] - from[2]);
    const o = Q.map((_, i) => i); if (d < 0) o.reverse(); uv = uv || Q.map((q) => [q[0], q[2]]);
    for (let i = 1; i < o.length - 1; i++) B.tri(Q[o[0]], Q[o[i]], Q[o[i + 1]], col, st, this.tile, [uv[o[0]], uv[o[i]], uv[o[i + 1]]]);
  }
  box(u0, v0, u1, v1, y0, y1, wall, ws = WALL, roof = wall, rs = WALL) {
    const R = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], mid = this.p((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), h = y1 - y0;
    for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.face([this.p(a[0], y0, a[1]), this.p(b[0], y0, b[1]), this.p(b[0], y1, b[1]), this.p(a[0], y1, a[1])], mid, wall, ws, [[0, 0], [L, 0], [L, h], [0, h]]); }
    this.face(R.map(([u, v]) => this.p(u, y1, v)), mid, roof, rs, R);
    if (y0 > 1) this.face(R.map(([u, v]) => this.p(u, y0, v)), mid, wall.map((q) => q * 0.8), WALL);
    this.top = Math.max(this.top, y1 * this.hs);
  }
  mass(u0, v0, u1, v1, y1) { this.out.shadow([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const q = this.p(u, 0, v); return [q[0], q[2]]; }), y1 * this.hs); }
  // thin bar between two points
  bar(a, b, t, col) {
    const A = this.p(...a), B = this.p(...b), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, n = d.map((q) => q / l), k = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let s = X(n, k); const m = Math.hypot(...s); s = s.map((q) => (q / m) * t * 0.5); const w = X(n, s), mid = A.map((q, i) => (q + B[i]) / 2), at = (p, i, j) => p.map((q, e) => q + s[e] * i + w[e] * j);
    for (const [i, j, I, J] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.face([at(A, i, j), at(A, I, J), at(B, I, J), at(B, i, j)], mid, col, WALL);
  }
  tank(u, v, rad, y0, y1, col, n = 14) { // standing tank
    const mid = this.p(u, (y0 + y1) / 2, v), q = (i, y, k = 1) => this.p(u + Math.cos((i / n) * 6.2832) * rad * k, y, v + Math.sin((i / n) * 6.2832) * rad * k), t = this.p(u, y1 + rad * 0.12, v);
    for (let i = 0; i < n; i++) { this.face([q(i, y0), q(i + 1, y0), q(i + 1, y1), q(i, y1)], mid, col, WALL); this.face([q(i, y1), q(i + 1, y1), t], mid, col.map((c) => c * 0.94), WALL); }
    this.top = Math.max(this.top, y1 * this.hs);
  }
  drum(a, b, rad, col, n = 8) { // lying tank along the line a-b (both [u,y,v], level)
    const du = b[0] - a[0], dv = b[2] - a[2], l = Math.hypot(du, dv) || 1, nu = -dv / l, nv = du / l, mid = this.p((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2), q = (e, i, k = 1) => { const t = (i / n) * 6.2832; return this.p(e[0] + nu * Math.cos(t) * rad * k, e[1] + Math.sin(t) * rad * k, e[2] + nv * Math.cos(t) * rad * k); };
    for (let i = 0; i < n; i++) this.face([q(a, i), q(a, i + 1), q(b, i + 1), q(b, i)], mid, col, WALL);
    for (const e of [a, b]) this.face(Array.from({ length: n }, (_, i) => q(e, i)), mid, col.map((c) => c * 0.88), WALL);
  }
  roofed(kind, u0, v0, u1, v1, h, roof, wall) { // the map's own pitched-roof buildings
    const m = this.p((u0 + u1) / 2, 0, (v0 + v1) / 2), x = m[0], y = -m[2], R = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const q = this.p(u, 0, v); return [q[0] * 10, -q[2] * 10]; }).flat(), a = (u1 - u0) * 5, b = (v1 - v0) * 5;
    addBuilding(this.S, KINDS, [KINDS.indexOf(kind), this.tile, h * 10 * this.hs, roof, R, this.r.a, [x * 10, y * 10], [[-a, -b, a, b]], wall], 'near', [-this.s, -this.c]); this.top = Math.max(this.top, (h + Math.min(a, b) / 25) * this.hs); this.mass(u0, v0, u1, v1, h + 1);
  }
  // one side of a box as a wall: f front, b back, l left, r right. Returned as two ground points that look outward
  side(k, u0, v0, u1, v1) { const [a, b] = { f: [[u0, v1], [u1, v1]], r: [[u1, v1], [u1, v0]], b: [[u1, v0], [u0, v0]], l: [[u0, v0], [u0, v1]] }[k].map(([u, v]) => { const q = this.p(u, 0, v); return [q[0], q[2]]; }); return [b, a]; }
  glass(u0, v0, u1, v1, y0, y1, col, fin = C.white, fins = 1) { // glass block with fins, plus a flat roof
    this.box(u0, v0, u1, v1, y0, y1, col.map((c) => c * 0.7), WALL, [138, 138, 134], FLAT); for (const k of 'frbl') curtain(this.S, this.tile, ...this.side(k, u0, v0, u1, v1), { y0: y0 * this.hs, y1: y1 * this.hs, col, fin, fins, seed: this.seed }); this.parapet(u0, v0, u1, v1, y1, fin);
  }
  sign(u0, u1, v, y0, y1, col, legs) { litSign(this.S, this.tile, ...this.side('f', u0, v - 1, u1, v), y0 * this.hs, y1 * this.hs, col, null, this.seed + u0, legs && legs * this.hs); this.top = Math.max(this.top, y1 * this.hs); }
  plinth(u0, v0, u1, v1) { this.box(u0 - 0.25, v0 - 0.25, u1 + 0.25, v1 + 0.25, 0, 0.35, C.concrete, TRIM); }
  planter(u, v, w = 1.4) { this.box(u - w, v - 0.5, u + w, v + 0.5, 0, 0.55, C.concrete, TRIM); this.box(u - w + 0.12, v - 0.38, u + w - 0.12, v + 0.38, 0.55, 1.05, [86, 118, 62]); }
  pad(u0, v0, u1, v1, col, y = 0.02) { const Q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; this.face(Q.map(([u, v]) => this.p(u, y, v)), this.p((u0 + u1) / 2, -5, (v0 + v1) / 2), col, FLAT, Q, this.G); }
  stalls(u0, u1, v, d, fill) { // painted stalls along u, with some parked
    for (let u = u0; u <= u1 + 0.1; u += 2.7) this.pad(u - 0.08, v - d / 2, u + 0.08, v + d / 2, C.line, 0.04);
    for (let u = u0 + 1.35; u < u1; u += 2.7) if (this.rnd() < fill) this.car(u, v + this.rnd() * 0.5 - 0.25, true);
  }
  car(u, v, across) { this.true(() => this.car_(u, v, across)); }
  car_(u, v, across) { const c = this.pick(TRUCK), l = this.rnd() > 0.5 ? 2.7 : 2.25, [a, b] = across ? [0.92, l] : [l, 0.92]; this.box(u - a, v - b, u + a, v + b, 0.3, 1, c); const s = this.rnd() > 0.5 ? 0.35 : -0.35, m = across ? [u, v + s * 1.4] : [u + s * 1.4, v], [e, f] = across ? [0.8, l * 0.42] : [l * 0.42, 0.8]; this.box(m[0] - e, m[1] - f, m[0] + e, m[1] + f, 1, 1.7, C.dark, WALL, c); }
  // heavy truck pointing along +u (d=1) or -u: kinds pressure, vac, flat, flushby
  truck(u, v, d, kind, col = this.pick(TRUCK)) { this.true(() => this.truck_(u, v, d, kind, col)); }
  truck_(u, v, d, kind, col) {
    const X = (a) => u + a * d, bx = (a, b, w, y0, y1, k) => this.box(Math.min(X(a), X(b)), v - w, Math.max(X(a), X(b)), v + w, y0, y1, k);
    bx(-5, 4.6, 1, 0.5, 1.15, C.black); bx(2.2, 4.8, 1.2, 1.1, 3, col); bx(3.7, 4.86, 1.02, 2, 2.8, C.dark);
    if (kind === 'pressure') { this.drum([X(-4.8), 2.2, v], [X(-0.6), 2.2, v], 1.05, C.steel); bx(-0.3, 1.9, 1.15, 1.1, 2.6, C.red); }
    if (kind === 'vac') this.drum([X(-5), 2.5, v], [X(1.7), 2.5, v], 1.35, [198, 202, 204], 10);
    if (kind === 'flat') { bx(-5.2, 1.9, 1.25, 1.1, 1.35, C.wood); for (let i = -2; i < 3; i++) this.drum([X(-5), 1.6, v + i * 0.42], [X(1.6), 1.6, v + i * 0.42], 0.2, C.pipe, 5); }
    if (kind === 'flushby') { this.drum([X(-3.6), 2, v], [X(0.4), 2, v], 0.85, C.steel); bx(0.7, 1.9, 1.1, 1.1, 2.4, C.yellow); this.mast(X(-4.7), v, 15, 0.55, col); }
  }
  mast(u, v, h, w, col) { // open lattice mast, as on a service rig
    const T = w * 0.55, L = (y) => w + (T - w) * (y / h); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.bar([u + i * w, 0.8, v + j * w], [u + i * T, h, v + j * T], 0.2, col);
    const n = Math.round(h / 2.6); for (let k = 0; k < n; k++) { const a = (k / n) * h + 0.8, b = Math.min(h, a + h / n), p = L(a), q = L(b), s = k % 2 ? 1 : -1; for (const e of [-1, 1]) { this.bar([u - p * s, a, v + e * p], [u + q * s, b, v + e * q], 0.12, col); this.bar([u + e * p, a, v - p * s], [u + e * q, b, v + q * s], 0.12, col); } }
    this.box(u - T * 1.3, v - T * 1.3, u + T * 1.3, v + T * 1.3, h, h + 0.7, C.dark); this.top = Math.max(this.top, h);
  }
  fence(u0, v0, u1, v1, gate) { // chain link: posts and rails, open on the street side at the gate
    const seg = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4)); for (let i = 0; i <= n; i++) { const u = a[0] + ((b[0] - a[0]) * i) / n, v = a[1] + ((b[1] - a[1]) * i) / n; this.bar([u, 0, v], [u, 2, v], 0.12, C.steel); } for (const y of [1, 2]) this.bar([a[0], y, a[1]], [b[0], y, b[1]], 0.07, C.steel); };
    seg([u0, v0], [u1, v0]); seg([u0, v0], [u0, v1]); seg([u1, v0], [u1, v1]); if (gate) { const m = (u0 + u1) / 2; seg([u0, v1], [m - gate, v1]); seg([m + gate, v1], [u1, v1]); }
  }
  hvac(u0, v0, u1, v1, y, n) { for (let i = 0; i < n; i++) { const u = u0 + 2 + this.rnd() * (u1 - u0 - 4), v = v0 + 2 + this.rnd() * (v1 - v0 - 4), a = 0.8 + this.rnd() * 0.7; this.box(u - a, v - a * 0.8, u + a, v + a * 0.8, y, y + 1.3, C.steel); } }
  crane(u, v, h, jib, dir = 1) { // yellow tower crane
    this.mast(u, v, h, 0.8, C.yellow); const J = (a) => [u + a * dir, h + 1.2, v]; this.bar(J(-9), J(jib), 0.55, C.yellow); this.bar([u, h + 5, v], J(jib * 0.7), 0.16, C.yellow); this.bar([u, h + 5, v], J(-8), 0.16, C.yellow); this.bar([u, h, v], [u, h + 5, v], 0.5, C.yellow);
    this.box(u - 9 * dir - 1.2, v - 0.8, u - 9 * dir + 1.2, v + 0.8, h - 1, h + 1, C.concrete); this.bar(J(jib * 0.6), [u + jib * 0.6 * dir, h * 0.55, v], 0.1, C.black); this.box(u - 0.9, v + 0.8, u + 0.9, v + 2.2, h - 1.6, h + 0.4, C.white); this.top = Math.max(this.top, h + 5);
  }
  lumber(u, v) { for (let i = 0; i < 3; i++) this.box(u - 2.4, v - 0.7 + i * 0.05, u + 2.4, v + 0.7, i * 0.75, i * 0.75 + 0.6, C.wood); }
  // storefront block: flat roof, big windows, painted sign band and awnings facing the street
  store(u0, v0, u1, v1, h, wall, signs, look) {
    const brick = wall === C.brick, st = brick ? BRICK : STUCCO; this.box(u0, v0, u1, v1, 0, h, wall, st, [142, 142, 138], FLAT); this.mass(u0, v0, u1, v1, h); this.plinth(u0, v0, u1, v1); this.parapet(u0, v0, u1, v1, h, wall);
    facade(this.S, this.tile, look || (signs > 3 ? 'stripmall' : 'mainstreet'), ...this.side('f', u0, v0, u1, v1 + 0.02), { h: h * this.hs, wall, seed: this.seed, sign: Math.floor(this.seed) % 7 });
    for (const k of 'lrb') if ((k === 'b' ? u1 - u0 : v1 - v0) > 5) windows(this.S, this.tile, ...this.side(k, u0, v0, u1, v1), { y0: 0.4, y1: h * this.hs - 0.3, floors: 1, bay: 5, seed: this.seed + 9 });
    this.hvac(u0, v0, u1, v1, h, Math.ceil(((u1 - u0) * (v1 - v0)) / 130));
  }
  // floors of flats with balconies front and back
  flats(u0, v0, u1, v1, y0, floors, wall, balc = C.white, roof = [128, 128, 124]) {
    const h = y0 + floors * 3.05, k = this.hs; this.box(u0, v0, u1, v1, y0, h, wall, STUCCO, roof, FLAT); this.mass(u0, v0, u1, v1, h);
    for (const q of 'frbl') windows(this.S, this.tile, ...this.side(q, u0, v0, u1, v1), { y0: y0 * k, y1: h * k, floors, bay: 'fb'.includes(q) ? 5.6 : 3.6, balcony: 'fb'.includes(q), trim: balc, seed: this.seed, belt: floors > 6 ? 4 : 0, rail: C.dark });
    return h;
  }
  parapet(u0, v0, u1, v1, y, col) { this.box(u0 - 0.2, v0 - 0.2, u1 + 0.2, v0 + 0.2, y, y + 0.9, col); this.box(u0 - 0.2, v1 - 0.2, u1 + 0.2, v1 + 0.2, y, y + 0.9, col); this.box(u0 - 0.2, v0, u0 + 0.2, v1, y, y + 0.9, col); this.box(u1 - 0.2, v0, u1 + 0.2, v1, y, y + 0.9, col); }
}

// ---------- the four ladders. w,d = building ground, f = distance from its front wall to the street edge ----------
const ART = {
  home(P, l, w, d, f) {
    const a = -w / 2, b = w / 2, e = -d / 2, g = d / 2, wall = P.pick(SIDE), shingle = P.pick([[88, 84, 80], [70, 76, 82], [104, 90, 76]]);
    if (l === 2) { P.pad(b - 3.2, g, b, g + f, C.concrete); P.box(a + 0.6, g, a + 2.8, g + 1.7, 0, 2.5, C.white, WALL, shingle, 0); P.pad(a + 0.7, g + 1.7, a + 1.9, g + f, C.concrete); P.car(b - 1.6, g + 3, true); P.box(a + 3.4, g, a + 5, g + 0.7, 0, 0.45, C.steel); return; }
    if (l <= 4) { P.pad(a, g, b, g + f, C.lawn); const n = l === 3 ? 2 : 4, W = w / n, h = l === 3 ? 5.6 : 6.1; P.roofed('row', a, e, b, g, h, shingle, wall); for (let i = 0; i < n; i++) { const m = a + W * (i + 0.5); P.planter(m + W * 0.3, g + 2.6, 0.7); P.pad(m - W * 0.4, g + 1.5, m + W * 0.3, g + f, C.concrete, 0.03); if (P.rnd() < 0.75) P.car(m - W * 0.05, g + 4.4, true); } return; }
    P.pad(a - 1, g, b + 1, g + f, C.lawn); P.pad(a - 1.5, e - 6.5, b + 1.5, e, C.asphalt); P.stalls(a, b, e - 3.6, 4.8, 0.7); P.pad(-1.4, g, 1.4, g + f, C.concrete, 0.03);
    if (l <= 6) { // wood-frame walk-ups with pitched roofs, like the ones all over town
      const n = l === 5 ? 3 : 4, h = n * 3.05 + 0.2; P.roofed('apt', a, e, b, g, h, shingle, wall); for (const u of [-6, 6]) P.planter(u, g + 2.4); P.sign(-3, 3, g + 2.55, 3, 3.9, [38, 92, 84]); for (const u of [a + 2, b - 2]) P.bar([u, 0, g + f * 0.6], [u, 3.6, g + f * 0.6], 0.14, C.dark); return;
    }
    const gls = [168, 178, 184];
    if (l <= 8) { const n = l === 7 ? 6 : 8; P.box(a, e, b, g, 0, 3.6, C.brick, BRICK); P.plinth(a, e, b, g); facade(P.S, P.tile, 'modernfront', ...P.side('f', a, e, b, g), { h: 3.9, wall: C.brick, seed: P.seed, sign: 1 }); const h = P.flats(a + 0.6, e + 0.6, b - 0.6, g - 0.6, 3.6, n - 1, l === 7 ? wall : [206, 204, 198]); for (const u of [a + 0.3, b - 0.3]) for (const v of [e + 1.6, g - 1.6]) P.box(u - 0.5, v - 1.3, u + 0.5, v + 1.3, 0, h + 0.7, C.brick, BRICK); P.parapet(a + 0.6, e + 0.6, b - 0.6, g - 0.6, h, C.white); P.box(-3, -3, 3, 2, h, h + 3, C.steel); P.hvac(a + 2, e + 2, b - 2, g - 2, h, 4); P.box(-3, g - 0.6, 3, g + 2.6, 3.1, 3.5, C.dark); if (l === 8) { P.glass(a + 3, e + 2, a + w * 0.36, g - 2.5, h, h + 3.1, gls); P.glass(b - w * 0.36, e + 2, b - 3, g - 2.5, h, h + 3.1, gls); P.sign(-4, 4, 2.4, h + 3.2, h + 5.2, [30, 84, 96], 0); } else P.sign(-3, 3, 2.4, h + 3.1, h + 4.6, [150, 54, 44], 0); for (const u of [a + 4, b - 4]) P.planter(u, g + 2.6); return; }
    const n = l === 9 ? 13 : 20, tw = Math.min(w * 0.6, 26), u0 = a + w * 0.08, u1 = u0 + tw, v0 = e + 1.2, v1 = g - 1.6; P.box(a, e, b, g, 0, 7.2, C.brick, BRICK, [140, 142, 136], FLAT); P.plinth(a, e, b, g); facade(P.S, P.tile, 'mainstreet', ...P.side('f', a, e, b, g), { h: 7, wall: C.brick, seed: P.seed, sign: 5 }); for (const k of 'lrb') windows(P.S, P.tile, ...P.side(k, a, e, b, g), { y0: 0.6, y1: 7.6, floors: 2, bay: 4.4, seed: P.seed }); P.mass(a, e, b, g, 7.2); P.parapet(a, e, b, g, 7.2, C.white); // podium with a roof garden
    P.box(u1 + 2.5, e + 2, b - 2, g - 2, 7.2, 7.5, C.lawn); P.box(u1 + 4, e + 4, b - 4, 0, 7.5, 7.7, l === 10 ? [70, 150, 176] : C.wood);
    const h = P.flats(u0, v0, u1, v1, 7.2, n, l === 9 ? [196, 192, 184] : [186, 194, 198]); for (const u of [u0, u1]) P.box(u - 0.35, -2.6, u + 0.35, 2.2, 7.2, h + 1, l === 9 ? C.brick : [150, 160, 166]); P.parapet(u0, v0, u1, v1, h, C.white);
    if (l === 9) { P.glass(u0 + 4, v0 + 3.4, u1 - 4, v1 - 3.4, h, h + 4, gls); P.sign(u0 + 4.5, u1 - 4.5, v1 - 3, h + 4.2, h + 6.4, [168, 58, 44], 0.4); P.hvac(u0, v0, u1, v1, h, 3); }
    else { P.glass(u0 + 2.5, v0 + 2.5, u1 - 2.5, v1 - 2.5, h, h + 4, gls); P.glass(u0 + 6, v0 + 4.5, u1 - 6, v1 - 4.5, h + 4, h + 8, gls); P.box(u0 + 1.8, v0 + 1.8, u1 - 1.8, v1 - 1.8, h + 4, h + 4.4, C.white); P.box(u0 + 5.8, v0 + 4.3, u1 - 5.8, v1 - 4.3, h + 8.6, h + 9.4, [255, 206, 104], LAMP, C.dark); P.sign(u0 + 6.5, u1 - 6.5, v1 - 4, h + 4.8, h + 7.4, [24, 74, 92]); P.bar([0.5 * (u0 + u1), h + 8, 0], [0.5 * (u0 + u1), h + 15, 0], 0.3, C.white); P.box(0.5 * (u0 + u1) - 0.35, -0.35, 0.5 * (u0 + u1) + 0.35, 0.35, h + 15, h + 15.7, [255, 92, 64], LAMP); }
  },
  shop(P, l, w, d, f) {
    const a = -w / 2, b = w / 2, e = -d / 2, g = d / 2, wall = P.pick([C.tan, [202, 196, 184], C.brick, [168, 166, 158]]);
    if (l === 2) { P.pad(a, g, b, g + f, C.concrete); P.box(a + 0.5, g, a + 5, g + 1.2, 0, 2.8, C.white); P.box(a + 0.5, g + 1.2, a + 5, g + 1.45, 2.1, 3.1, C.red); P.box(a + 0.2, g + 2.2, a + 5.2, g + 1.4, 2, 2.15, C.red); for (const [y, c] of [[1.2, C.red], [1.5, C.white], [1.8, C.blue]]) P.box(a + 5.5, g + 0.3, a + 5.9, g + 0.7, y - 0.3, y, c); P.car(b - 2, g + 3.4, true); return; }
    P.pad(a - 1.5, g, b + 1.5, g + f, C.concrete); P.pad(a - 1.5, e - 5, b + 1.5, e, C.asphalt);
    if (f > 6) { P.pad(a - 1, g + 1.8, b + 1, g + f, C.asphalt, 0.03); P.stalls(a, b, g + f - 3, 4.8, 0.65); } else P.stalls(a, b, e - 2.6, 4.6, 0.6);
    for (const u of [a + 1.8, b - 1.8]) P.planter(u, g + Math.min(f - 0.7, 3.2), 1);
    if (l === 3) return P.store(a, e, b, g, 4.6, wall, 1, 'mainstreet');
    if (l === 4) { P.store(a, e, b, g, 4.8, wall, 2, 'mainstreet'); P.sign(a + w * 0.3, b - w * 0.3, g - 0.5, 6.6, 8.2, [168, 58, 44], 0.9); P.box(-1, e + 1, 0.2, e + 2.2, 4.8, 7, C.steel); return; }
    if (l === 5) { P.store(a, e, b, g, 5, wall, 4); for (const u of [b - 0.9, b + 0.9]) P.bar([u, 0, g + f - 1.4], [u, 7, g + f - 1.4], 0.25, C.white); P.sign(b - 1.6, b + 1.6, g + f - 1.3, 4.4, 7.4, [34, 88, 128]); return; }
    if (l === 6) { P.store(a, e, b - w * 0.34, g, 5, wall, 3); P.store(b - w * 0.34, e, b, g + 1, 6.6, C.brick, 1, 'mainstreet'); P.sign(b - w * 0.29, b - w * 0.05, g + 0.4, 8.6, 10.4, [46, 108, 78], 0.8); P.box(b - w * 0.34, e - 3.6, b, e, 0, 0.3, C.wood); return; }
    if (l === 7) { P.store(a, e, b, g, 4.6, wall, 4); P.box(a + 1, e + 1, b - 1, g - 1.2, 4.6, 8.8, [204, 200, 190], STUCCO, [138, 138, 134], FLAT); for (const k of 'frbl') windows(P.S, P.tile, ...P.side(k, a + 1, e + 1, b - 1, g - 1.2), { y0: 5.2, y1: 9.8, floors: 1, bay: 3, seed: P.seed }); P.parapet(a + 1, e + 1, b - 1, g - 1.2, 8.8, C.white); P.hvac(a + 1, e + 1, b - 1, g - 1, 8.8, 5); P.box(-3, g - 1.4, 3, g + 0.5, 0, 10, C.brick, BRICK); P.sign(-2.6, 2.6, g + 0.66, 6.8, 9.2, [176, 58, 44]); P.box(-3.3, g - 1.7, 3.3, g + 0.8, 10, 10.4, C.white); return; }
    if (l === 8) { P.store(a, e, b, g, 5, C.brick, 5); P.glass(a + 1, e + 1, b - 1, g - 1.5, 5, 17, C.glass, C.white, 2); P.mass(a + 1, e + 1, b - 1, g - 1.5, 17); P.sign(-w * 0.2, w * 0.2, g - 2, 18.2, 20.6, [34, 84, 126], 0.5); P.hvac(a + 2, e + 2, b - 2, g - 2, 17, 6); return; }
    const hot = l === 9; P.store(a, e, b, g, 6, hot ? C.brick : [196, 194, 188], hot ? 3 : 5); P.box(-6, g, 6, g + Math.min(4.5, f - 0.5), 4, 4.5, C.dark); for (const u of [-5.4, 5.4]) P.box(u - 0.3, g + 3, u + 0.3, g + 3.6, 0, 4, C.white);
    if (hot) { const h = P.flats(a + 1.5, e + 1.5, b - 7, g - 2.5, 6, 8, [210, 200, 178], C.white); P.parapet(a + 1.5, e + 1.5, b - 7, g - 2.5, h, C.red); P.box(b - 7, e + 2, b - 1.5, g - 3, 6, h + 4, C.brick, BRICK); P.sign(b - 6.6, b - 1.9, g - 2.8, h - 4.5, h + 3, [186, 52, 42]); P.box(b - 7.3, e + 1.7, b - 1.2, g - 2.7, h + 4, h + 4.5, [255, 206, 104], LAMP, C.dark); P.hvac(a + 2, e + 2, b - 8, g - 3, h, 5); return; }
    // Border City Centre: glass towers on a shopping podium, one for each province
    P.glass(a + 1.5, e + 1.5, b - 1.5, g - 3, 6, 11, [150, 166, 172], C.white, 2); for (const [m, H, c] of [[a + w * 0.27, 52, [84, 116, 146]], [b - w * 0.27, 43, [98, 140, 122]]]) { const r = w * 0.17; P.glass(m - r, e + 3, m + r, g - 5, 11, H, c, C.white, 2); P.mass(m - r, e + 3, m + r, g - 5, H); for (const u of [m - r, m + r]) P.box(u - 0.4, e + 2.6, u + 0.4, g - 4.6, 11, H + 1.6, C.white); P.glass(m - r * 0.6, e + 6, m + r * 0.6, g - 8, H, H + 4, c); P.box(m - r * 0.62, e + 5.8, m + r * 0.62, g - 7.8, H + 4.9, H + 5.7, [255, 206, 104], LAMP, C.dark); P.sign(m - r * 0.8, m + r * 0.8, g - 4.6, H - 4, H - 0.8, [30, 74, 104]); }
    P.glass(a + w * 0.4, -2, b - w * 0.4, 2, 28, 31, C.glass); P.sign(-6, 6, g + 0.4, 6.8, 9.2, [168, 58, 44]); P.bar([a + w * 0.27, 55, 0], [a + w * 0.27, 66, 0], 0.35, C.orange);
  },
  yard(P, l, w, d, f) {
    let a = -w / 2, b = w / 2, e = -d / 2, g = d / 2; const roof = P.pick([[196, 200, 200], [178, 188, 196], [206, 200, 186]]), wall = P.pick([[204, 206, 202], [172, 184, 194], [200, 188, 166]]), trim = P.pick([C.blue, C.red, C.green]);
    if (l === 2) { P.pad(a, g, b, g + f, C.gravel); P.box(a + 0.5, g, a + 5, g + 0.4, 0, 2.7, C.steel); P.box(a + 0.7, g + 0.3, a + 4.8, g + 0.5, 0, 2.3, C.dark); P.box(b - 4, g + 1.6, b - 1.4, g + 3, 0.4, 0.8, C.black); P.drum([b - 3.8, 1.3, g + 2.3], [b - 2.3, 1.3, g + 2.3], 0.4, C.orange); P.tank(a + 5.7, g + 0.6, 0.25, 0, 1.6, C.red, 6); P.tank(a + 6.3, g + 0.6, 0.25, 0, 1.6, C.green, 6); return; }
    P.pad(a - 1, e - 1, b + 1, g + f, C.gravel); P.fence(a - 0.8, e - 0.8, b + 0.8, g + Math.min(f - 0.6, 3), 4);
    const sw = w * (l < 5 ? 0.46 : l < 8 ? 0.42 : 0.5), sd = d * (l < 8 ? 0.5 : 0.52), h = [0, 0, 0, 5, 5.6, 6, 6.6, 7, 8, 11, 10][l]; // steel shop across the back
    P.roofed('metal', a + 0.5, e + 0.5, a + 0.5 + sw, e + 0.5 + sd, h, roof, wall); const s1 = e + 0.5 + sd; P.sign(a + sw * 0.62, a + sw * 0.96, s1 + 0.15, h - 0.9, h + 0.5, trim); 
    const y0 = s1 + 2.6, yv = (i, k) => y0 + ((g - y0 + 1) * (i + 0.5)) / k, R = b - 1;
    const pipes = (u, v, c = C.pipe) => { for (const q of [-2.2, 2.2]) P.box(u + q - 0.15, v - 1.6, u + q + 0.15, v + 1.6, 0, 0.8, C.steel); for (let i = 0; i < 6; i++) P.drum([u - 3.4, 1.02, v - 1.4 + i * 0.55], [u + 3.4, 1.02, v - 1.4 + i * 0.55], 0.24, c, 5); };
    const tanks = (k, u, v, H = 6) => { for (let i = 0; i < k; i++) P.tank(u - i * 4.4, v, 1.9, 0, H, i % 2 ? C.black : [198, 202, 202]); };
    if (l === 3) { P.truck(a + 7, yv(0, 1), 1, 'flat'); pipes(R - 4, e + 4); P.car(R - 4, yv(0, 1)); return; }
    if (l === 4) { P.truck(a + 7, yv(0, 1), 1, 'pressure'); P.truck(R - 6, yv(0, 1), 1, 'pressure'); tanks(2, R - 1.5, e + 3); return; }
    if (l === 5) { for (const u of [a + 7, a + 19]) P.truck(u, yv(0, 1), 1, 'vac'); tanks(3, R - 1.5, e + 3, 7); P.truck(R - 6, e + 9.5, -1, 'vac'); return; }
    if (l === 6) { pipes(R - 4, e + 3); pipes(R - 4, e + 7.5, C.steel); pipes(R - 12, e + 3, C.steel); P.truck(a + 7, yv(0, 1), 1, 'flat'); for (let i = 0; i < 4; i++) { const u = a + 18 + i * 3; P.box(u - 0.7, yv(0, 1) - 0.7, u + 0.7, yv(0, 1) + 0.7, 0, 1, C.green); P.tank(u, yv(0, 1), 0.35, 1, 2.6, C.yellow, 6); } return; }
    if (l === 7) { for (const u of [a + 8, a + 21, a + 34]) if (u < R - 4) P.truck(u, yv(0, 1), 1, 'flushby'); tanks(3, R - 1.5, e + 3); pipes(R - 5, e + 9); return; }
    if (l === 8) { P.truck(a + 7, yv(0, 1), 1, 'vac'); P.truck(a + 20, yv(0, 1), 1, 'pressure'); P.box(R - 14, e + 4, R - 1, e + 7, 0.8, 2.2, C.blue); P.mast(R - 3, e + 5.5, 30, 0.9, C.red); P.box(R - 12, e + 4.2, R - 8, e + 6.8, 2.2, 3.6, C.yellow); tanks(2, R - 1.5, e + 11); pipes(R - 6, yv(0, 1)); return; }
    if (l === 9) { for (const [u, v] of [[R - 3.5, e + 5], [R - 12, e + 5]]) P.tank(u, v, 3.4, 0, 8.5, [206, 208, 206], 18); for (const v of [e + 12, e + 15.5]) P.drum([R - 15, 1.9, v], [R - 1, 1.9, v], 1.4, [120, 128, 132], 10); for (const u of [a + 4, b - 4]) for (const v of [y0 - 0.5, g + 0.5]) P.bar([u, 0, v], [u, 9, v], 0.5, C.yellow); for (const v of [y0 - 0.5, g + 0.5]) P.bar([a + 4, 9, v], [b - 4, 9, v], 0.6, C.yellow); P.bar([0, 9.6, y0 - 0.5], [0, 9.6, g + 0.5], 1, C.yellow); P.drum([-6, 2, yv(0, 1)], [6, 2, yv(0, 1)], 1.6, C.steel, 10); P.top = Math.max(P.top, 11); return; }
    // services office: glass office, big shop, tank row, rig mast and a pumpjack out front
    P.glass(R - 19, e + 1, R, e + 14, 0, 19, C.glass, C.white, 2); P.mass(R - 19, e + 1, R, e + 14, 19); for (const u of [R - 19, R]) P.box(u - 0.5, e + 0.6, u + 0.5, e + 14.4, 0, 20.5, C.white); P.sign(R - 15, R - 4, e + 14.6, 20.2, 23, [214, 104, 38], 0.6); P.hvac(R - 18, e + 2, R - 1, e + 13, 19, 4); P.pad(R - 21, e + 14, R + 1, g + f, C.asphalt, 0.03); P.stalls(R - 19, R, e + 19, 4.8, 0.7);
    P.mast(a + sw + 3.4, e + 4, 32, 0.9, C.red); P.truck(a + 7, yv(0, 1), 1, 'vac'); P.truck(a + 19, yv(0, 1), 1, 'flushby'); const u = R - 9, v = g - 1.5; P.box(u - 4, v - 1.2, u + 4.5, v + 1.2, 0, 0.5, C.concrete); for (const q of [-0.9, 0.9]) { P.bar([u - 1.6, 0.5, v + q], [u, 6, v], 0.35, C.green); P.bar([u + 1.6, 0.5, v + q], [u, 6, v], 0.35, C.green); } P.bar([u - 4.2, 5, v], [u + 4, 7, v], 0.7, C.green); P.box(u - 4.9, v - 0.45, u - 3.7, v + 0.45, 3.6, 6, C.green); P.bar([u - 4.4, 0, v], [u - 4.4, 3.8, v], 0.12, C.black); P.box(u + 2.8, v - 0.7, u + 4.4, v + 0.7, 0.5, 3, C.yellow); P.bar([u + 3.6, 2.4, v], [u + 3.6, 6.7, v], 0.25, C.black);
  },
  build(P, l, w, d, f) {
    const a = -w / 2, b = w / 2, e = -d / 2, g = d / 2, R = b - 1;
    if (l === 2) { P.pad(a, g, b, g + f, C.gravel); P.box(a + 1, g + 1.5, a + 5.4, g + 3.7, 0.6, 2.7, C.yellow, WALL, C.white); P.box(a + 1.2, g + 1.7, a + 5.2, g + 3.5, 0.2, 0.6, C.black); P.lumber(b - 3, g + 1.4); P.car(b - 2.6, g + 4, false); return; }
    P.pad(a - 1, e - 1, b + 1, g + f, C.gravel); if (l > 3) P.fence(a - 0.8, e - 0.8, b + 0.8, g + Math.min(f - 0.6, 3), 4);
    const sw = w * [0, 0, 0, 0.62, 0.45, 0.36, 0.5, 0.42, 0.72, 0.7, 0.4][l], sd = d * [0, 0, 0, 0.8, 0.5, 0.46, 0.5, 0.45, 0.6, 0.62, 0.42][l], h = [0, 0, 0, 3.6, 4.8, 5.4, 6, 6.6, 9, 9.5, 8][l], s1 = e + 0.5 + sd, y = (s1 + g) / 2 + 1.5;
    P.roofed(l === 3 ? 'house' : 'metal', a + 0.5, e + 0.5, a + 0.5 + sw, s1, h, l === 3 ? C.roof : [206, 190, 150], l === 3 ? C.tan : [222, 196, 120]); if (l > 3) P.sign(a + sw * 0.55, a + sw * 0.95, s1 + 0.15, h - 0.8, h + 0.7, [206, 116, 34]);
    const pile = (u, v, r, H, c) => { const m = P.p(u, -9, v), t = P.p(u, H, v), q = (i) => P.p(u + Math.cos((i / 9) * 6.2832) * r, 0, v + Math.sin((i / 9) * 6.2832) * r); for (let i = 0; i < 9; i++) P.face([q(i), q(i + 1), t], m, c, FLAT); };
    const mobile = (u, v, H = 11, r = 10) => { P.box(u - 4.5, v - 1.3, u + 4.5, v + 1.3, 0.6, 1.8, C.yellow); P.box(u + 2.4, v - 1.2, u + 4.4, v + 1.2, 1.8, 3.2, C.yellow); P.bar([u - 1, 2.4, v], [u + r, H + 2, v], 0.6, C.yellow); P.bar([u + r, H + 2, v], [u + r, H * 0.5, v], 0.1, C.black); P.top = Math.max(P.top, H + 2); };
    const frame = (u, v, W, D, H) => { for (let i = 0; i <= 4; i++) for (const q of [0, D]) P.bar([u + (W * i) / 4, 0, v + q], [u + (W * i) / 4, H, v + q], 0.2, C.wood); for (const q of [0, D]) for (const yy of [0.1, H]) P.bar([u, yy, v + q], [u + W, yy, v + q], 0.2, C.wood); for (let i = 0; i <= 4; i++) { P.bar([u + (W * i) / 4, H, v], [u + (W * i) / 4, H + D * 0.28, v + D / 2], 0.16, C.wood); P.bar([u + (W * i) / 4, H, v + D], [u + (W * i) / 4, H + D * 0.28, v + D / 2], 0.16, C.wood); } };
    if (l === 3) { P.lumber(R - 2.4, e + 3); P.car(R - 2, g - 1, true); return; }
    if (l === 4) { frame(R - 9, e + 1.5, 8.5, 6, 2.8); P.lumber(a + 4, y); P.lumber(a + 10, y); P.truck(R - 5, y, 1, 'flat'); return; }
    if (l === 5) { pile(R - 4, e + 4.5, 4, 3.4, C.gravel.map((c) => c * 0.9)); pile(R - 12, e + 4.5, 3.6, 3, [196, 170, 124]); for (const u of [R - 9, R - 5.5]) P.tank(u, e + 13, 1.5, 3, 11, C.white, 12); P.box(R - 11, e + 11.6, R - 4, e + 14.4, 2.6, 3, C.steel); P.truck(a + 7, y, 1, 'vac', C.yellow); return; }
    if (l === 6) { P.lumber(R - 3, e + 2); P.lumber(R - 3, e + 5); mobile(R - 9, e + 11, 9, 7); P.truck(a + 7, y, 1, 'flat'); P.truck(a + 19, y, 1, 'flat'); return; }
    if (l === 7) { mobile(R - 14, e + 4, 20, 12); mobile(a + 6, y, 13, 10); mobile(a + 21, y, 16, 11); P.lumber(R - 3, e + 9); return; }
    if (l === 8) { for (let i = 0; i < 3; i++) P.roofed('mobile', a + 2 + i * 14, y - 2, a + 14 + i * 14, y + 1.8, 3, C.roof, SIDE[i]); frame(R - 9, e + 2, 8, 6, 2.8); P.lumber(R - 4, e + 12); return; }
    if (l === 9) { for (let i = 0; i < 4; i++) for (const v of [e + 3, e + 6, e + 9]) if (R - 3 - i * 5.6 > a + sw + 3) P.lumber(R - 3 - i * 5.6, v); P.box(a + 0.4, s1, a + 0.6 + sw, s1 + 0.3, h - 2.4, h + 0.4, C.orange); P.stalls(a + 2, b - 2, g - 1, 4.8, 0.6); P.truck(R - 6, e + 14, -1, 'flat'); return; }
    P.box(R - 17, e + 1, R, e + 13, 0, 23, [214, 206, 188], STUCCO, [138, 138, 134], FLAT); P.plinth(R - 17, e + 1, R, e + 13); for (const k of 'frbl') windows(P.S, P.tile, ...P.side(k, R - 17, e + 1, R, e + 13), { y0: 0.4, y1: 23 * P.hs, floors: 7, bay: 2.8, seed: P.seed, belt: 2 }); P.sign(R - 14, R - 3, e + 13.4, 24, 26.6, [222, 150, 36], 0.6); P.mass(R - 17, e + 1, R, e + 13, 23); for (const u of [R - 17, R]) P.box(u - 0.5, e + 0.6, u + 0.5, e + 13.4, 0, 24, C.yellow); P.hvac(R - 16, e + 2, R - 1, e + 12, 23, 3); P.crane(a + sw + 4, e + 5, 34, 20, -1); P.lumber(a + 4, y); P.lumber(a + 10, y); mobile(a + 20, y, 14, 10); P.stalls(R - 16, R, e + 18, 4.8, 0.7);
  },
};
const TALL = { home: [0, 0, 3, 5.6, 6.1, 9.4, 12.4, 19, 25, 47, 68], shop: [0, 0, 3, 4.6, 4.8, 5, 6.6, 8.8, 17, 30, 52], yard: [0, 0, 3, 5, 5.6, 6, 6.6, 7, 8, 11, 19], build: [0, 0, 3, 3.6, 4.8, 5.4, 6, 6.6, 9, 9.5, 23] };

// building site: grows floor by floor as the timer runs
function site(P, type, l, w, d, f, prog) {
  const a = -w / 2, b = w / 2, e = -d / 2, g = d / 2, H = TALL[type][l], fl = Math.max(1, Math.round(H / 3.1)), fh = H / fl, up = Math.min(fl, Math.floor(prog * fl + 0.35)), front = Math.min(f - 0.6, 3.5);
  if (l === 2) { for (let u = a; u <= b + 0.1; u += w / 3) for (const v of [g + 0.5, g + 1.7]) P.bar([u, 0, v], [u, 4.4, v], 0.14, C.orange); for (const y of [1.6, 3.3]) P.box(a, g + 0.5, b, g + 1.7, y, y + 0.12, C.wood); P.pad(a, g, b, g + f, C.dirt); P.lumber(a + 3, g + 3); return; }
  P.pad(a - 1.5, e - 1.5, b + 1.5, g + f, C.dirt); P.pad(a, e, b, g, C.concrete, 0.03);
  for (const [x0, y0, x1, y1] of [[a - 1.3, e - 1.3, b + 1.3, e - 1.1], [a - 1.3, e - 1.3, a - 1.1, g + front], [b + 1.1, e - 1.3, b + 1.3, g + front], [a - 1.3, g + front, -3, g + front + 0.2], [3, g + front, b + 1.3, g + front + 0.2]]) P.box(x0, y0, x1, y1, 0, 1.9, C.blue);
  // which part of the ground the frame covers: yards only build the shop, towers narrow above the podium
  const steel = type === 'yard' || type === 'build', tower = type === 'home' && l > 8, wood = !steel && H < 14, k = wood ? C.wood : steel ? [176, 92, 66] : C.concrete; let t = 0;
  const storey = (u0, u1, v0, v1, y0, y1, clad) => { const n = Math.max(2, Math.round((u1 - u0) / 6)), m = Math.max(1, Math.round((v1 - v0) / 7)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) P.bar([u0 + 0.6 + ((u1 - u0 - 1.2) * i) / n, y0, v0 + 0.6 + ((v1 - v0 - 1.2) * j) / m], [u0 + 0.6 + ((u1 - u0 - 1.2) * i) / n, y1, v0 + 0.6 + ((v1 - v0 - 1.2) * j) / m], wood ? 0.22 : 0.5, k);
    if (steel) { for (let i = 0; i <= n; i++) P.bar([u0 + 0.6 + ((u1 - u0 - 1.2) * i) / n, y1, v0 + 0.6], [u0 + 0.6 + ((u1 - u0 - 1.2) * i) / n, y1, v1 - 0.6], 0.4, k); for (const v of [v0 + 0.6, v1 - 0.6]) P.bar([u0 + 0.6, y1, v], [u1 - 0.6, y1, v], 0.4, k); } else P.box(u0 + 0.3, v0 + 0.3, u1 - 0.3, v1 - 0.3, y1 - 0.25, y1, k, WALL, k, FLAT);
    if (clad) P.box(u0 + 0.5, v0 + 0.5, u1 - 0.5, v1 - 0.5, y0, y1 - 0.3, wood ? [214, 200, 160] : [152, 160, 160], wood ? HOUSE : steel ? METAL : APT); t = y1; };
  const area = (y) => (steel ? [a + 0.5, a + 0.5 + w * (l < 8 ? 0.46 : 0.5), e + 0.5, e + 0.5 + d * 0.52] : tower && y > 1 ? [a + w * 0.08, a + w * 0.08 + Math.min(w * 0.6, 26), e + 1.2, g - 1.6] : [a, b, e, g]);
  for (let y = 0; y < up; y++) storey(...area(y), y * fh, (y + 1) * fh, y < up - 2 || (steel && prog > 0.6));
  if (t > 2) { const [u0, u1, v0, v1] = area(up - 1), n = Math.max(2, Math.round((u1 - u0) / 6)), lo = tower && up > 2 ? 2 * fh : 0; P.mass(u0, v0, u1, v1, t); for (let i = 0; i <= n; i++) P.bar([u0 + ((u1 - u0) * i) / n, lo, v1 + 1.1], [u0 + ((u1 - u0) * i) / n, t + 1, v1 + 1.1], 0.13, C.orange); for (let y = lo ? 3 : 1; y <= up; y++) P.box(u0, v1 + 0.2, u1, v1 + 1.1, y * fh - 0.9, y * fh - 0.78, C.wood); }
  P.lumber(a + 3.4, g + 2); if (H > 12 && !steel) { const q = P.rnd() > 0.5 ? 1 : -1; P.crane(q > 0 ? a - 1 : b + 1, e + 1, H + 12, Math.max(16, w * 0.6), q); } else { P.box(b - 6, g + 1, b - 2.6, g + 2.9, 0.5, 2.2, C.yellow); P.bar([b - 4, 1.8, g + 2], [b - 8, 4.6, g + 2], 0.45, C.yellow); P.bar([b - 8, 4.6, g + 2], [b - 9.4, 1.2, g + 2], 0.4, C.yellow); }
}

// draws one lot and returns how tall it stands
export function drawLot(out, r, tile, type, level, prog, seed) {
const P = new Pen(out, r, tile, seed), w = level > 2 ? r.w * WIDER : r.w; if (level < 3) P.hs = 1; // level 2 only dresses up the house that is already there
  if (prog == null) ART[type](P, level, w, r.d, r.f); else site(P, type, level, w, r.d, r.f, prog); return P.top;
}

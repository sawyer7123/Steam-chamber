// What stands on your turf: a steel fortress. This file holds the pen every base building is drawn with; the military pieces are in fort-art.js,
// the oil, money and home buildings in town-works-art.js. One lot is about 50 m across, where four to eight houses used to be. Sizes in metres, u along the street, v toward it, y up.
import { Builder } from './map.js';
import { windows } from './arch.js';
import { C, Pen } from './home-art.js';
import { FORT, cornerFort, gateHouse, wallRun } from './fort-art.js';
import { WORKS } from './town-works-art.js';
import { dress } from './dress-art.js';
const LAMP = 9, TRIM = 10, STUCCO = 12, FLAT = 2, METAL = 7, WARM = [255, 214, 140];

export class Site extends Pen {
  constructor(out, r, tile, seed, own) { super(out, r, tile, seed); this.own = own; this.dim = own.map((v) => v * 0.55); this.hs = 1; }
  spin(piv, fn) { const S = this.S, B = new Builder(); this.S = B; fn(); this.S = S; const q = this.p(...piv); if (this.out.moves) this.out.moves.push({ B, at: q, ax: [this.c, -this.s] }); else for (const k of ['p', 'n', 'c', 'a']) for (const v of B[k]) S[k].push(v); }
  puff(u, y, v, size, kind = 0) { const q = this.p(u, y, v); this.out.puffs && this.out.puffs.push([...q, kind, size]); } // kind 0 smoke, 1 flame
  lamp(u, v, h = 13) { this.bar([u, 0, v], [u, h, v], 0.45, C.steel); this.box(u - 1.7, v - 0.35, u + 1.7, v + 0.35, h, h + 1.3, WARM, LAMP, C.dark); }
  jersey(u0, v0, u1, v1) { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 4)); for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n, v = v0 + ((v1 - v0) * (i + 0.5)) / n, a = Math.abs(u1 - u0) > Math.abs(v1 - v0) ? [L / n / 2 - 0.2, 0.6] : [0.6, L / n / 2 - 0.2]; this.box(u - a[0], v - a[1], u + a[0], v + a[1], 0, 1.6, i % 3 ? C.concrete : this.own, TRIM); } }
  can(u, v, across, col, y = 0, L = 6.1) { const [a, b] = across ? [1.35, L] : [L, 1.35]; this.box(u - a, v - b, u + a, v + b, y, y + 2.9, col, METAL); }
  trailer(u, v, L, y = 0, col = [222, 220, 210]) { this.box(u - L / 2, v - 2.2, u + L / 2, v + 2.2, y + 0.4, y + 3.5, col, STUCCO, [168, 170, 168], FLAT); windows(this.S, this.tile, ...this.side('f', u - L / 2, v - 2.2, u + L / 2, v + 2.22), { y0: y + 0.6, y1: y + 3.6, floors: 1, bay: 3.4, seed: this.seed + u }); windows(this.S, this.tile, ...this.side('b', u - L / 2, v - 2.22, u + L / 2, v + 2.2), { y0: y + 0.6, y1: y + 3.6, floors: 1, bay: 3.4, seed: this.seed + v }); }
  hall(u0, v0, u1, v1, h, doors, wall, roof) { // steel shop with a painted band and big doors
    this.box(u0, v0, u1, v1, 0, h, wall, METAL, roof, 1); const m = (v0 + v1) / 2, t = h + (v1 - v0) * 0.13, q = (u, y, v) => this.p(u, y, v), mid = q((u0 + u1) / 2, 0, m), o = 0.7; for (const v of [v0 - o, v1 + o]) this.face([q(u0 - o, h, v), q(u1 + o, h, v), q(u1 + o, t, m), q(u0 - o, t, m)], mid, roof, 1, [[0, 0], [u1 - u0, 0], [u1 - u0, 9], [0, 9]]); for (const u of [u0, u1]) this.face([q(u, h, v0), q(u, h, v1), q(u, t, m)], mid, wall, METAL, [[0, h], [v1 - v0, h], [(v1 - v0) / 2, t]]);
    this.mass(u0, v0, u1, v1, h + 2); this.top = Math.max(this.top, t); this.box(u0 - 0.12, v0 - 0.12, u1 + 0.12, v1 + 0.12, h - 1.5, h - 0.3, this.own); const w = (u1 - u0) / doors; for (let i = 0; i < doors; i++) { const a = u0 + w * (i + 0.5), e = Math.min(w * 0.36, 4.4); this.box(a - e, v1, a + e, v1 + 0.2, 0, Math.min(h - 2, 6.2), i % 2 ? [92, 100, 104] : [206, 206, 198], METAL); } }
  stack(u, v, r, h, puff) { this.tank(u, v, r, 0, h, [188, 188, 182], 12); for (const y of [h - 3, h - 7]) this.tank(u, v, r * 1.05, y, y + 1.8, C.red, 12); if (puff) this.puff(u, h + 1, v, puff); this.mass(u - r, v - r, u + r, v + r, h); }
  silo(u, v, r, h, col = [206, 206, 198]) { this.tank(u, v, r, 0, h, col, 16); this.tank(u, v, r * 1.015, h - 1.6, h - 0.5, this.own, 16); const t = this.p(u, h + r * 0.62, v), mid = this.p(u, h * 0.5, v), n = 16, q = (i) => this.p(u + Math.cos((i / n) * 6.2832) * r * 1.04, h, v + Math.sin((i / n) * 6.2832) * r * 1.04); for (let i = 0; i < n; i++) this.face([q(i), q(i + 1), t], mid, [176, 180, 180]); this.mass(u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8, h); }
  store2(u, v, r, h, col = [218, 220, 216]) { this.tank(u, v, r, 0, h, col, 22); this.tank(u, v, r * 1.012, h - 2.2, h - 0.7, this.own, 22); this.tank(u, v, r * 1.03, 0, 0.6, C.concrete, 22); this.mass(u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8, h); const n = 7; for (let i = 0; i < n; i++) { const f = (k) => [u + Math.cos(1.2 + (k / n) * 1.3) * (r + 0.7), (h * k) / n, v + Math.sin(1.2 + (k / n) * 1.3) * (r + 0.7)]; this.bar(f(i), f(i + 1), 0.7, C.steel); } }
  flag(u, v, h) { this.bar([u, 0, v], [u, h, v], 0.5, C.white); const f = [[0.2, h - 6], [11, h - 6.8], [11, h - 0.6], [0.2, h]].map(([a, y]) => this.p(u + a, y, v)); this.face(f, this.p(u, h, v - 9), this.own); this.face(f, this.p(u, h, v + 9), this.own); this.box(u + 3.6, v - 0.12, u + 7.4, v + 0.12, h - 5, h - 2, C.dark); this.top = Math.max(this.top, h); }
  jack(u, v, k, col, ph) { // a pumpjack k times real size; its beam really rocks
    const b = (a, c, t, l) => this.bar([u + a[0] * k, a[1] * k, v + a[2] * k], [u + c[0] * k, c[1] * k, v + c[2] * k], t * k, l); this.box(u - 5.4 * k, v - 1.4 * k, u + 5 * k, v + 1.4 * k, 0, 0.6 * k, C.concrete, TRIM); for (const q of [-1.1, 1.1]) { b([-1.7, 0.5, q], [0, 6.2, 0], 0.42, col); b([1.7, 0.5, q], [0, 6.2, 0], 0.42, col); } b([-1, 2.8, -0.7], [-1, 2.8, 0.7], 0.3, col);
    this.box(u + 2.6 * k, v - 0.8 * k, u + 4.8 * k, v + 0.8 * k, 0.6 * k, 2.6 * k, C.yellow); b([-4.9, 0, 0], [-4.9, 2.2, 0], 0.34, C.black); this.mass(u - 4 * k, v - k, u + 4 * k, v + k, 6 * k); this.top = Math.max(this.top, 7.6 * k);
    this.spin([u, 6.2 * k, v], () => { b([-4.4, 6.2, 0], [3.9, 6.2, 0], 0.85, col); for (const [a, y0, y1] of [[-5.15, 4.7, 7.7], [-5.5, 5.1, 7.3], [-5.75, 5.6, 6.8]]) this.box(u + a * k, v - 0.5 * k, u + (a + 0.95) * k, v + 0.5 * k, y0 * k, y1 * k, col); for (const y of [5.72, 6.58]) this.box(u - 4.2 * k, v - 0.62 * k, u + 3.9 * k, v + 0.62 * k, y * k, (y + 0.14) * k, col.map((q) => q * 0.72)); b([-4.95, 2, 0], [-4.95, 5.2, 0], 0.13, C.black); for (const q of [-0.75, 0.75]) b([3.7, 3.4, q], [3.7, 6.2, q], 0.24, C.steel); this.box(u + 2.7 * k, v - 1.05 * k, u + 4.7 * k, v + 1.05 * k, 2.8 * k, 4 * k, this.own); }); }
}
const ART = { ...WORKS, ...FORT, wall(P, l, w) { wallRun(P, w, l, P.own); } };
const between = (out, p, q, tile, own) => new Site(out, { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, a: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI }, tile, 1, own), len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export function drawFence(out, p, q, tile, own, l) { wallRun(between(out, p, q, tile, own), len(p, q), l, own); }
export function drawGate(out, p, q, tile, own) { gateHouse(between(out, p, q, tile, own), len(p, q), own); }
export function drawCorner(out, x, y, a, tile, own, l) { cornerFort(new Site(out, { x, y, a }, tile, 1, own), l, own); }

// draws a building at level l (0 = still being built) and returns how tall it stands. own = the owner's colour
export function drawBase(out, r, tile, t, l, seed, own, prog = null) {
  const P = new Site(out, r, tile, seed, own), w = r.w - 5, d = r.d - 5;
  if (!(w > 0 && d > 0) || !Number.isFinite(w + d)) return 0;
  if (prog == null) { ART[t](P, Math.max(1, l), w, d); if (out.rich !== false) dress(P, t, Math.max(1, l), w, d); return P.top; }
  // a building site: scaffold and frame go up with the timer, over the old building if there was one
  if (l) ART[t](P, l, w, d); else P.pad(-w / 2, -d / 2, w / 2, d / 2, C.dirt); const h = l ? Math.min(P.top * 0.7, 30) : 6 + prog * 14, a = w * 0.42, b = d * 0.36; for (let u = -a; u <= a + 0.1; u += a / 3) for (const v of [-b, b]) P.bar([u, 0, v], [u, h, v], 0.5, l ? C.orange : [176, 92, 66]); for (let y = 5; y <= h; y += 5) { for (const v of [-b, b]) P.bar([-a, y, v], [a, y, v], 0.5, l ? C.wood : [176, 92, 66]); for (const u of [-a, a]) P.bar([u, y, -b], [u, y, b], 0.4, C.wood); } P.crane(a + 1, -b, h + 16, Math.min(30, w * 0.6), -1); P.lumber(-a + 3, b + 5); return Math.max(P.top, h + 20);
}

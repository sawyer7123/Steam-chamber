// Things in town that aren't ordinary buildings: bridge railings, and the machines and planes people drive out to look at.
// Real places and real sizes in metres, read off the picture from the air. Every landmark is its own mesh, so only the ones in view are drawn.
import { NOBODY } from './builder.js';
const PLAIN = 3,
  LAMP = 9,
  TRIM = 10,
  UV = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  dim = (c, k) => c.map((v) => Math.min(255, v * k));
// a small workbench standing at (x, y) and turned to a (radians, from east): u ahead, v up, w to the right
export class Bench {
  constructor(buf, x, y, a = 0) {
    Object.assign(this, { b: buf, x, z: -y, c: Math.cos(a), s: Math.sin(a) });
  }
  at(q) {
    return [this.x + q[0] * this.c + q[2] * this.s, q[1], this.z - q[0] * this.s + q[2] * this.c];
  }
  // flat piece through local points, always looking away from `from`
  face(L, from, col, st = PLAIN) {
    const [a, b, c] = L,
      n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])],
      out = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]) >= 0,
      P = (out ? L : [...L].reverse()).map((q) => this.at(q));
    for (let i = 1; i < P.length - 1; i++) this.b.tri(P[0], P[i], P[i + 1], col, st, NOBODY, [UV[0], UV[1], UV[2]]);
  }
  box(u0, u1, v0, v1, w0, w1, col, top = col, st = PLAIN) {
    const m = [(u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2],
      q = (a, b, c) => [a ? u1 : u0, b ? v1 : v0, c ? w1 : w0];
    this.face([q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(0, 1, 0)], m, col, st);
    this.face([q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1)], m, col, st);
    this.face([q(0, 0, 0), q(0, 0, 1), q(0, 1, 1), q(0, 1, 0)], m, col, st);
    this.face([q(1, 0, 0), q(1, 0, 1), q(1, 1, 1), q(1, 1, 0)], m, col, st);
    this.face([q(0, 1, 0), q(1, 1, 0), q(1, 1, 1), q(0, 1, 1)], m, top, st);
    if (v0 > 1) this.face([q(0, 0, 0), q(1, 0, 0), q(1, 0, 1), q(0, 0, 1)], m, dim(col, 0.6), st);
  }
  // square bar from p to q, t thick
  bar(p, q, t, col) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
      l = Math.hypot(...d) || 1,
      n = d.map((v) => v / l),
      up = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      a = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]],
      k = (t / 2) / (Math.hypot(...a) || 1),
      A = a.map((v) => v * k),
      B = [(n[1] * A[2] - n[2] * A[1]), (n[2] * A[0] - n[0] * A[2]), (n[0] * A[1] - n[1] * A[0])],
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2],
      c = (o, i, j) => [o[0] + A[0] * i + B[0] * j, o[1] + A[1] * i + B[1] * j, o[2] + A[2] * i + B[2] * j];
    for (const [[i, j], [e, f]] of [
      [[-1, -1], [1, -1]],
      [[1, -1], [1, 1]],
      [[1, 1], [-1, 1]],
      [[-1, 1], [-1, -1]],
    ]) this.face([c(p, i, j), c(p, e, f), c(q, e, f), c(q, i, j)], m, col, TRIM);
  }
  // outline in the u-v plane, pushed out sideways from w0 to w1
  slab(O, w0, w1, col, rim = col) {
    const m = [0, 1, 2].map((i) => (i === 2 ? (w0 + w1) / 2 : O.reduce((s, q) => s + q[i], 0) / O.length));
    for (const w of [w0, w1]) this.face(O.map((q) => [q[0], q[1], w]), m, col);
    O.forEach((q, i) => {
      const r = O[(i + 1) % O.length];
      this.face([[q[0], q[1], w0], [r[0], r[1], w0], [r[0], r[1], w1], [q[0], q[1], w1]], m, rim);
    });
  }
  // outline on the ground (u-w), standing from v0 to v1; `k` shrinks the top
  tower(O, v0, v1, col, top = col, k = 1) {
    const c = [0, 1].map((i) => O.reduce((s, q) => s + q[i], 0) / O.length),
      m = [c[0], (v0 + v1) / 2, c[1]],
      T = O.map((q) => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
    this.face(T.map((q) => [q[0], v1, q[1]]), m, top);
    O.forEach((q, i) => {
      const j = (i + 1) % O.length;
      this.face([[q[0], v0, q[1]], [O[j][0], v0, O[j][1]], [T[j][0], v1, T[j][1]], [T[i][0], v1, T[i][1]]], m, col);
    });
  }
  wheel(u, v, w, r, t, col, hub, n = 12) {
    const ring = (k) => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * 6.2832) * r * k, v + Math.sin((i / n) * 6.2832) * r * k]);
    this.slab(ring(1), w - t / 2, w + t / 2, col);
    if (hub) this.slab(ring(0.52).filter((_, i) => i % 2 === 0), w - t / 2 - 0.08, w + t / 2 + 0.08, hub);
  }
  // four long bars with zigzags between them, from p to q; h high, d wide
  truss(p, q, h, d, n, col, t = 0.34, h1 = h) {
    const L = (k, i, j) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k + j * (h + (h1 - h) * k), p[2] + (q[2] - p[2]) * k + (i * d) / 2];
    for (const i of [-1, 1]) for (const j of [0, 1]) this.bar(L(0, i, j), L(1, i, j), t, col);
    for (let k = 0; k < n; k++) {
      for (const i of [-1, 1]) this.bar(L(k / n, i, k % 2), L((k + 1) / n, i, 1 - (k % 2)), t * 0.62, dim(col, 0.9));
      this.bar(L(k / n, -1, 1), L((k + 1) / n, 1, 1), t * 0.55, dim(col, 0.84));
    }
    for (let k = 0; k <= n; k += 2) this.bar(L(k / n, -1, 0), L(k / n, 1, 0), t * 0.6, dim(col, 0.8));
  }
}

const CONC = [196, 191, 179],
  STEEL = [150, 157, 160],
  CREAM = [212, 206, 188],
  RUST = [134, 84, 58],
  DARK = [62, 61, 60],
  YELLOW = [222, 178, 62],
  GLASS = [70, 92, 108],
  WHITE = [232, 232, 226];

// ---------- bridges: the deck is painted, the walls and the railing along it stand ----------
function bridge(d) {
  return (buf) => {
    for (const e of d.e) {
      const P = [];
      for (let i = 0; i < e.length; i += 2) P.push([e[i], e[i + 1]]);
      for (let i = 0; i < P.length - 1; i++) {
        const [x, y] = P[i],
          [X, Y] = P[i + 1],
          L = Math.hypot(X - x, Y - y);
        if (L < 0.4) continue;
        const b = new Bench(buf, x, y, Math.atan2(Y - y, X - x));
        b.box(-0.1, L + 0.1, 0, 0.95, -0.28, 0.28, CONC, dim(CONC, 1.12));
        b.box(0, L, 1.34, 1.46, -0.07, 0.07, STEEL);
        for (let u = 1; u < L; u += 5) b.box(u - 0.07, u + 0.07, 0.95, 1.36, -0.07, 0.07, STEEL);
      }
    }
  };
}

// ---------- Fort McMurray ----------
// Cyrus, the 850-tonne bucketwheel excavator behind the Oil Sands Discovery Centre, seven storeys tall
function cyrus(buf) {
  const b = new Bench(buf, 3719, -4994, 2.9);
  // crawlers and the turning ring
  for (const w of [-5.4, 5.4]) {
    b.slab([[-7.4, 1.2], [-6.4, 0], [6.4, 0], [7.4, 1.2], [6.6, 2.5], [-6.6, 2.5]], w - 1.5, w + 1.5, DARK, [84, 78, 72]);
    for (let u = -5.2; u <= 5.3; u += 2.1) b.wheel(u, 1, w + Math.sign(w) * 1.52, 0.72, 0.12, [98, 92, 84], null, 8);
    b.box(-5.6, 5.6, 2.5, 3.1, w - 0.9, w + 0.9, dim(CREAM, 0.78));
  }
  b.box(-4, 4, 2.3, 3.5, -4.4, 4.4, dim(CREAM, 0.7));
  const ring = (r) => Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * 6.2832) * r, Math.sin((i / 14) * 6.2832) * r]);
  b.tower(ring(4.6), 3.5, 4.7, dim(RUST, 1.1), DARK);
  // upper deck and machine house
  b.box(-9.5, 5, 4.7, 5.5, -4.2, 4.2, dim(CREAM, 0.86));
  b.box(-9, 0.5, 5.5, 10.4, -3.7, 3.7, CREAM, [168, 166, 158]);
  for (const w of [-3.74, 3.74]) for (let u = -8; u < 0; u += 2.2) b.box(u, u + 1.2, 7.6, 8.9, w - 0.05, w + 0.05, GLASS);
  for (const w of [-3.76, 3.76]) b.box(-9, 0.5, 5.9, 6.25, w - 0.05, w + 0.05, RUST);
  for (const w of [-4.1, 4.1]) {
    b.box(-9.5, 5, 6.45, 6.56, w - 0.05, w + 0.05, YELLOW);
    for (let u = -9.4; u < 5.1; u += 2.4) b.box(u - 0.05, u + 0.05, 5.5, 6.5, w - 0.05, w + 0.05, YELLOW);
  }
  // tower, high counterweight behind it, and the ropes that hold both booms
  for (const w of [-2.6, 2.6]) {
    b.bar([3.4, 5.5, w], [-1.6, 23.4, w * 0.55], 0.7, CREAM);
    b.bar([-6.6, 10.4, w], [-1.6, 23.4, w * 0.55], 0.6, CREAM);
    b.bar([0.6, 15.6, w * 0.77], [-4.6, 15.6, w * 0.77], 0.4, dim(CREAM, 0.9));
  }
  for (const v of [12, 17, 23.3]) b.bar([-1.6 + (v < 20 ? 3.2 : 0), v, -2], [-1.6 + (v < 20 ? 3.2 : 0), v, 2], 0.45, dim(CREAM, 0.9));
  b.truss([-4, 12.2, 0], [-16.5, 14.2, 0], 2, 4.4, 5, CREAM, 0.36);
  b.box(-19.4, -14.6, 12.4, 17.6, -4.4, 4.4, dim(CREAM, 0.94), [176, 172, 160]);
  for (const w of [-4.45, 4.45]) b.box(-19.2, -14.8, 14.2, 14.9, w - 0.05, w + 0.05, RUST);
  for (const w of [-1.5, 1.5]) {
    b.bar([-1.6, 23.3, w], [-16, 17.6, w * 1.6], 0.2, DARK);
    b.bar([-1.6, 23.3, w], [17.6, 10.6, w], 0.2, DARK);
    b.bar([-1.6, 23.3, w], [9.4, 12.6, w], 0.2, DARK);
  }
  // the wheel boom with its belt, and the wheel: ten buckets
  b.truss([2.4, 9, 0], [19, 6.9, 0], 2.9, 3.6, 8, CREAM, 0.4, 2.4);
  b.box(3, 18.6, 8.2, 8.5, -0.9, 0.9, DARK);
  const U = 20.6, V = 6.2, W = 2.1, R = 3.9;
  b.wheel(U, V, W, R * 0.8, 1, dim(RUST, 1.05), [92, 62, 48], 14);
  b.bar([18.4, V + 1, -2], [U, V, 2.4], 0.7, dim(CREAM, 0.8));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 + 0.2,
      c = Math.cos(a),
      s = Math.sin(a),
      q = (r, k) => [U + c * r - s * k, V + s * r + c * k];
    b.slab([q(R * 0.74, -0.7), q(R * 1.12, -0.95), q(R * 1.16, 0.5), q(R * 0.74, 0.8)], W - 0.75, W + 0.75, i % 2 ? RUST : dim(RUST, 0.84), dim(RUST, 1.25));
  }
  b.box(15.2, 17.6, 9.6, 12.2, -3.9, -1.9, WHITE, [170, 170, 164]); // the operator rides out here
  b.box(15.1, 17.7, 10.5, 11.6, -3.95, -1.85, GLASS);
  // the belt that carried the sand away
  b.truss([-3, 6.6, 3.9], [-14, 8.6, 15.5], 1.6, 2.2, 6, CREAM, 0.3);
  b.bar([-9.6, 0, 11.2], [-10.4, 8.2, 11.2], 0.5, dim(CREAM, 0.8));
  // stairs
  for (let i = 0; i < 8; i++) b.box(5 + i * 0.5, 5.5 + i * 0.5, 4.9 - i * 0.62, 5.05 - i * 0.62, 2.4, 3.8, YELLOW);
}
// a 150-ton mine truck beside it
function hauler(x, y, a, body = [206, 196, 170], box = [150, 112, 84]) {
  return (buf) => {
    const b = new Bench(buf, x, y, a);
    b.box(-4.6, 4.6, 1.5, 2.5, -1.3, 1.3, DARK);
    for (const w of [-2.75, 2.75]) b.wheel(3.3, 1.55, w, 1.55, 1.1, [44, 43, 42], [176, 168, 148], 12);
    for (const w of [-2.35, 2.35]) b.wheel(-2.9, 1.55, w, 1.55, 1.9, [44, 43, 42], [176, 168, 148], 12);
    b.box(2.5, 5.1, 2.3, 3.7, -3.2, 3.2, body, dim(body, 0.92)); // front deck
    b.box(4.9, 5.25, 1.2, 3.5, -2, 2, DARK);
    for (const w of [-2.5, 2.5]) b.box(5.05, 5.2, 2.6, 3.05, w - 0.35, w + 0.35, [255, 236, 180], undefined, LAMP);
    b.box(2.7, 4.4, 3.7, 5.5, -3.1, -1.2, body, dim(body, 0.8));
    b.box(2.64, 4.46, 4.4, 5.15, -3.16, -1.14, GLASS);
    b.slab([[-5.3, 3.6], [-3.9, 2.6], [1.6, 2.9], [2.3, 5.9], [5, 6.3], [5, 6.6], [1.9, 6.6], [-5.6, 5.5]], -3.2, 3.2, box, dim(box, 0.86));
    for (const w of [-3.28, 3.28]) for (let u = -4.4; u < 1.6; u += 1.45) b.box(u, u + 0.26, 3.1, 5.6, w - 0.1, w + 0.1, dim(box, 0.8));
    b.box(-5, 1.7, 5.56, 5.9, -2.9, 2.9, [74, 56, 44]); // a last load of oil sand
    for (const w of [-3.1, 3.1]) b.box(2.5, 5.1, 4.55, 4.64, w - 0.04, w + 0.04, YELLOW);
  };
}
// bush planes on the Snye: floats while the water is open, skis once it is under snow (map.js shows the right one)
function bushplane(x, y, a, stripe, ski) {
  const f = (buf) => {
    const b = new Bench(buf, x, y, a),
      e = ski ? 0.5 : 0.9;
    for (const w of [-1.25, 1.25]) {
      if (ski) b.slab([[-1.9, 0.12], [1.9, 0.12], [2.3, 0.45], [2.2, 0.5], [1.8, 0.24], [-1.9, 0.24]], w - 0.22, w + 0.22, [70, 74, 78]);
      else b.slab([[-3.1, 0.75], [-1, 0.1], [2.4, 0.1], [3.2, 0.7], [2.9, 0.85], [-3, 0.85]], w - 0.34, w + 0.34, [214, 218, 218]);
      b.bar([0.9, e - 0.2, w], [0.7, e + 0.9, w * 0.4], 0.1, STEEL);
      b.bar([-0.9, e - 0.2, w], [-0.6, e + 0.9, w * 0.4], 0.1, STEEL);
      b.bar([0.5, e + 0.8, w * 0.46], [0.4, e + 2.05, w * 2.2], 0.1, WHITE);
    }
    const v = e + 0.5;
    b.slab([[3.1, v + 0.2], [3.1, v + 1.05], [1.6, v + 1.25], [1.1, v + 1.85], [-0.9, v + 1.85], [-4.2, v + 0.95], [-4.2, v + 0.55], [-0.9, v]], -0.56, 0.56, WHITE, dim(WHITE, 0.95));
    b.box(-4, 3, v + 0.52, v + 0.74, -0.59, 0.59, stripe);
    for (const w of [-0.59, 0.59]) b.slab([[1.35, v + 1.15], [0.98, v + 1.72], [-0.9, v + 1.72], [-1.5, v + 1.2]], w - 0.02, w + 0.02, GLASS);
    b.slab([[1.66, v + 1.25], [1.14, v + 1.84], [1.1, v + 1.84], [1.6, v + 1.25]], -0.5, 0.5, GLASS);
    b.box(-0.8, 0.85, v + 1.85, v + 2, -5.5, 5.5, WHITE, dim(WHITE, 1.05));
    for (const w of [-4.9, 4.9]) b.box(-0.82, 0.87, v + 1.84, v + 2.02, w - 0.6, w + 0.6, stripe);
    b.box(-4.3, -3.3, v + 0.8, v + 0.9, -1.7, 1.7, WHITE);
    b.slab([[-3.3, v + 0.9], [-4, v + 2.2], [-4.5, v + 2.2], [-4.3, v + 0.9]], -0.06, 0.06, stripe);
    b.box(3.1, 3.3, v + 0.5, v + 0.75, -0.12, 0.12, DARK);
    b.box(3.2, 3.26, v + 0.56, v + 0.68, -1, 1, DARK);
  };
  f.ice = ski;
  return f;
}
const plane = (...p) => [false, true].map((ski) => bushplane(...p, ski));
// the two public docks by the boat launch: a long T of aluminium with a gangway down to it
const dock = (x, y, a, half, stem) => (buf) => {
  const b = new Bench(buf, x, y, a),
    deck = [206, 206, 198];
  b.box(-half, half, 0, 0.55, -1.2, 1.2, [132, 138, 142], deck);
  for (let u = 1.2 - half; u < half; u += 1.2) b.box(u, u + 0.07, 0.55, 0.57, -1.2, 1.2, dim(deck, 0.8));
  for (let u = -half + 0.4; u <= half; u += (half * 2 - 0.8) / 4) b.box(u - 0.15, u + 0.15, 0, 1.3, 1.2, 1.5, STEEL);
  b.box(stem - 0.9, stem + 0.9, 0.3, 0.6, 1.2, 15, [132, 138, 142], deck);
  for (const u of [stem - 0.9, stem + 0.9]) {
    b.box(u - 0.04, u + 0.04, 1.5, 1.58, 1.4, 15, WHITE);
    for (let w = 1.5; w < 15.1; w += 2.7) b.box(u - 0.04, u + 0.04, 0.6, 1.5, w - 0.04, w + 0.04, WHITE);
  }
};
const TOWNS = {
  fortmac: () => [cyrus, hauler(3808.5, -4854, 3.1), dock(2165.1, 1938.8, -0.322, 17.6, -2.2), dock(2261, 1927, -0.06, 15.6, 0.4), ...plane(1967.5, 1988, 1.32, [186, 58, 44]), ...plane(2157, 1946, -0.27, [44, 92, 150]), ...plane(2176, 1940.6, 2.87, [214, 160, 40])],
};
export const landmarks = (id, bridges = []) => [...bridges.map(bridge), ...(TOWNS[id]?.() || [])];

// Calgary's landmarks, where they really stand and as big as they really are. Shapes and colours are read off photos and the picture from the air,
// outlines come from the city's own map. Metres; x east and y north of the middle of the city (towns.js), turned into this map's own metres by sights().
import * as THREE from './three.module.min.js';
import { Bench } from './marks.js';

const TAU = Math.PI * 2,
  NOBODY = 4095,
  STEEL = 1,
  FLAT = 2,
  PLAIN = 3,
  GRID = 6, // rows of windows in a wall
  PANE = 8,
  LAMP = 9,
  TRIM = 10,
  TILE = 12,
  GLASS = 13, // a glass tower
  dim = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k))),
  N = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  pick = (c, ...i) => (typeof c === 'function' ? c(...i) : c),
  rnd = (a, b = 0) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
const WHITE = [236, 236, 231],
  CONC = [200, 195, 183],
  RED = [200, 36, 44],
  DARK = [54, 58, 64],
  ROOF = [140, 141, 139],
  STONE = [206, 184, 146],
  ZINC = [188, 194, 198];
// letters three dots wide and five high
const FONT = { A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [7, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7] }; // prettier-ignore

// a bench with bigger tools: u ahead, v up, w to the right
class Shop extends Bench {
  constructor(buf, x, y, a = 0) {
    super(buf, x, y, a);
    this.a = a;
  }
  // another bench standing at (u, w) on this one, turned a further a
  sub(u, w, a = 0) {
    const [x, , z] = this.at([u, 0, w]);
    return new Shop(this.b, x, -z, this.a + a);
  }
  // upright sheet from p to q, with real metres on it so that windows come out the right size
  wall(p, q, v0, v1, col, st = PLAIN, u = 0) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      [a, b, c, d] = [[p[0], v0, p[1]], [q[0], v0, q[1]], [q[0], v1, q[1]], [p[0], v1, p[1]]].map((k) => this.at(k)); // prettier-ignore
    this.b.tri(a, b, c, col, st, NOBODY, [[u, v0], [u + L, v0], [u + L, v1]]);
    this.b.tri(a, c, d, col, st, NOBODY, [[u, v0], [u + L, v1], [u, v1]]);
    return u + L;
  }
  // a flat roof over any outline
  lid(O, v, col, st = FLAT, down) {
    for (const f of THREE.ShapeUtils.triangulateShape(O.map((q) => new THREE.Vector2(q[0], q[1])), [])) this.face(f.map((i) => [O[i][0], v, O[i][1]]), [O[f[0]][0], down ? v + 9 : v - 9, O[f[0]][1]], col, st);
  }
  prism(O, v0, v1, col, st = PLAIN, top = ROOF) {
    let u = 0;
    O.forEach((p, i) => (u = this.wall(p, O[(i + 1) % O.length], v0, v1, pick(col, i), st, u)));
    if (top) this.lid(O, v1, top);
  }
  // a shape turned on a lathe: [[radius, height], ...] from the bottom up, n sides, standing at c
  spin(L, n, col, st = PLAIN, c = [0, 0], k = [1, 1]) {
    for (let j = 0; j < L.length - 1; j++) {
      const [r0, v0] = L[j],
        [r1, v1] = L[j + 1],
        level = Math.abs(v1 - v0) < 0.05,
        from = [c[0], level ? (r1 < r0 ? v0 - 9 : v0 + 9) : (v0 + v1) / 2, c[1]],
        q = (i, r, v) => [c[0] + Math.cos((i / n) * TAU) * r * k[0], v, c[1] + Math.sin((i / n) * TAU) * r * k[1]];
      for (let i = 0; i < n; i++) {
        const C = pick(col, i, j);
        if (st === PANE || st === GLASS) this.wall([q(i, r0, 0)[0], q(i, r0, 0)[2]], [q(i + 1, r0, 0)[0], q(i + 1, r0, 0)[2]], v0, v1, C, st, st === PANE ? rnd(i, j) * 9 : (i / n) * TAU * r0);
        else this.face(r1 < 0.01 ? [q(i, r0, v0), q(i + 1, r0, v0), q(i, r1, v1)] : r0 < 0.01 ? [q(i, r0, v0), q(i + 1, r1, v1), q(i, r1, v1)] : [q(i, r0, v0), q(i + 1, r0, v0), q(i + 1, r1, v1), q(i, r1, v1)], from, C, st);
      }
    }
  }
  // a round limb along a path of [u, v, w], with a radius at every point
  tube(P, R, n, col, st = PLAIN, flat = 1) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      unit = (a) => a.map((v) => v / (Math.hypot(...a) || 1)),
      rad = (i) => (Array.isArray(R) ? R[i] : R),
      ring = P.map((p, i) => {
        const t = unit(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)])),
          s = unit(cross(t, Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
          o = cross(s, t);
        return N(n, (k) => [0, 1, 2].map((e) => p[e] + (s[e] * Math.cos((k / n) * TAU) * flat + o[e] * Math.sin((k / n) * TAU)) * rad(i)));
      });
    for (let i = 0; i < P.length - 1; i++) {
      const from = [0, 1, 2].map((e) => (P[i][e] + P[i + 1][e]) / 2);
      for (let k = 0; k < n; k++) this.face([ring[i][k], ring[i][(k + 1) % n], ring[i + 1][(k + 1) % n], ring[i + 1][k]], from, pick(col, i, k), st);
    }
    for (const [i, j] of [[0, 1], [P.length - 1, P.length - 2]]) if (rad(i) > 0.05) this.face(ring[i], P[j], pick(col, i, 0), st); // prettier-ignore
  }
  // sloping roof between two rectangles [u0, u1, w0, w1]
  hip(A, v0, B, v1, col, st = STEEL, top = ROOF) {
    const q = (R, i, v) => [R[i === 1 || i === 2 ? 1 : 0], v, R[i > 1 ? 3 : 2]],
      from = [(A[0] + A[1]) / 2, v0 - 4, (A[2] + A[3]) / 2];
    for (let i = 0; i < 4; i++) this.face([q(A, i, v0), q(A, (i + 1) % 4, v0), q(B, (i + 1) % 4, v1), q(B, i, v1)], from, pick(col, i), st);
    if (top && B[1] - B[0] > 0.2) this.face(N(4, (i) => q(B, i, v1)), from, top, FLAT);
  }
  // upright letters along w on a wall at u, the middle at w0, one dot d metres
  text(T, u, v, w0, d, col, st = LAMP) {
    let w = w0 - ((T.length * 4 - 1) * d) / 2;
    for (const c of T) {
      (FONT[c] || []).forEach((row, j) => {
        for (let i = 0; i < 3; i++) {
          if (!((row >> (2 - i)) & 1)) continue;
          let k = i;
          while (k < 2 && (row >> (1 - k)) & 1) k++;
          const a = w + i * d, b = w + (k + 1) * d, y = v + (4 - j) * d; // prettier-ignore
          this.face([[u, y, -a], [u, y, -b], [u, y + d, -b], [u, y + d, -a]], [u - 5, y, -a], col, st); // read from outside, so they run against w
          i = k;
        }
      });
      w += 4 * d;
    }
  }
}
// steel triangles over a glass wall: `path` is where the wall runs, out is which side is outside
function strands(b, path, v0, v1, step, levels, t, off, col) {
  const S = [0];
  for (let i = 1; i < path.length; i++) S.push(S[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const L = S[S.length - 1],
    n = Math.round(L / step),
    g = L / n,
    at = (s, v) => {
      s = Math.max(0, Math.min(L, s));
      let i = 1;
      while (i < S.length - 1 && S[i] < s) i++;
      const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1),
        [p, q] = [path[i - 1], path[i]],
        d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [p[0] + (q[0] - p[0]) * k + ((q[1] - p[1]) / d) * off, v, p[1] + (q[1] - p[1]) * k - ((q[0] - p[0]) / d) * off];
    },
    h = (v1 - v0) / levels;
  for (let k = 0; k < levels; k++) {
    const o = k % 2 ? 0.5 : 0,
      v = v0 + k * h;
    for (let j = 0; j <= n; j++) {
      const s = (j + o) * g;
      if (s > L + 0.1) continue;
      for (const e of [-0.5, 0.5]) if (s + e * g > -0.1 && s + e * g < L + 0.1) b.bar(at(s, v), at(s + e * g, v + h), t, col);
    }
    for (let j = 0; j < n * 2; j++) b.bar(at((j * g) / 2, v + h), at(((j + 1) * g) / 2, v + h), t * 0.8, dim(col, 0.94));
  }
  for (const s of [0, L]) b.bar(at(s, v0), at(s, v1), t * 1.7, col);
}

// ---------- downtown ----------
function calgaryTower(b) {
  const r = (v) => 5 + 2.6 * (1 - v / 137) ** 1.7,
    brown = [92, 62, 50];
  for (let i = 0; i < 11; i++) b.spin([[r(i * 12.45), i * 12.45], [r((i + 1) * 12.45), (i + 1) * 12.45]], 24, i % 2 ? CONC : dim(CONC, 0.955)); // prettier-ignore
  for (const [t, v] of [[0.5, 34], [0.5, 66], [0.5, 98], [3.6, 50], [3.6, 82], [2, 24]]) b.sub(Math.cos(t) * (r(v) - 0.25), Math.sin(t) * (r(v) - 0.25), -t).box(0, 0.4, v, v + 2.6, -0.8, 0.8, [150, 120, 66], undefined, TRIM); // prettier-ignore
  b.spin([[6.2, 136.6], [7, 136.9], [7.2, 138.2]], 32, dim(CONC, 0.8));
  b.spin([[7.2, 138.2], [9.6, 139.8], [11.8, 141.9]], 64, (i) => (i % 2 ? dim(CONC, 0.72) : CONC)); // the ribs that carry the pod
  b.spin([[11.95, 141.9], [13.1, 148]], 48, (i) => (i % 3 ? RED : dim(RED, 0.86)), TRIM);
  b.spin([[12.95, 148], [12.95, 150.3]], 48, DARK, PANE); // the restaurant that turns
  b.spin([[13.35, 150.3], [13.7, 152.8]], 48, (i) => (i % 3 ? RED : dim(RED, 0.86)), TRIM);
  b.spin([[13.3, 152.8], [13.3, 153.7]], 48, DARK, PANE);
  b.spin([[13.2, 153.7], [15.6, 153.8], [15.8, 155.4], [14.7, 155.5]], 32, brown);
  b.spin([[15.86, 154.4], [15.86, 154.8]], 32, [255, 112, 92], LAMP);
  b.spin([[14.7, 155.5], [12.6, 157.4], [9.4, 159], [5.4, 159.6]], 32, (i) => (i % 2 ? WHITE : dim(WHITE, 0.97)));
  for (let i = 0; i < 12; i++) {
    const s = b.sub(Math.cos((i / 12) * TAU) * 11.1, Math.sin((i / 12) * TAU) * 11.1, (-i / 12) * TAU); // round windows in its white roof
    s.face(N(8, (k) => [Math.cos((k / 8) * TAU) * 0.95, 158.28 - Math.cos((k / 8) * TAU) * 0.46, Math.sin((k / 8) * TAU) * 0.95]), [-3, 150, 0], [86, 120, 150], TRIM);
  }
  b.spin([[5.2, 159.2], [4.9, 161], [5.6, 162.4], [5.6, 163], [0, 163]], 20, brown);
  b.spin([[0.95, 163], [0.95, 165.2]], 10, WHITE);
  b.spin([[0.9, 165.2], [2.6, 165.5], [2.6, 166.8], [0.7, 167.2]], 18, ZINC);
  b.spin([[0.5, 167.2], [0.42, 179]], 8, WHITE);
  b.spin([[0.36, 179], [0.14, 190.2]], 6, (i, j) => ZINC);
  b.box(-0.4, 0.4, 190.2, 190.9, -0.4, 0.4, [255, 66, 44], undefined, LAMP);
}
function bow(b, [O]) {
  const C = [104, 134, 150],
    zinc = [206, 212, 214];
  b.prism(O, 0, 231.5, C, GLASS, [126, 130, 134]);
  b.prism(O, 231.5, 236, [150, 166, 176], PLAIN, null);
  for (const v of [92, 164, 212]) O.forEach((p, i) => b.wall(p, O[(i + 1) % O.length], v, v + 1.1, zinc, TRIM)); // the three gardens in the sky
  // the wall that faces the sun bends inward, and the steel stands in front of it
  strands(b, [[-39, 10.4], [-31, 8.3], [-22, 8], [-14, 9], [-6, 12], [0, 16], [6, 22], [10.4, 30], [14, 38]], 0, 235, 16.7, 10, 1.25, -0.9, zinc); // prettier-ignore
  for (const [u, w, x, y, h] of [[-26, -8, 7, 4, 4], [-8, -16, 9, 5, 5.5], [12, -14, 8, 5, 4.5], [26, 2, 5, 8, 5]]) b.box(u - x, u + x, 231.5, 231.5 + h, w - y, w + y, [168, 170, 170], [150, 152, 152]); // prettier-ignore
  b.box(-0.4, 0.4, 236, 241, -18.4, -17.6, ZINC);
  b.box(-0.5, 0.5, 241, 241.8, -18.5, -17.5, [255, 66, 44], undefined, LAMP);
}
// Wonderland, the girl's head of white wire in front of The Bow, 12 m high
function wonderland(b) {
  const T = [0, 1.5, 3, 4.1, 5.2, 6.3, 7.6, 9.2, 10.8, 11.8],
    F = [2.1, 2, 2.5, 3.7, 3.9, 4.5, 4, 4.1, 3.1, 0.9],
    K = [2.1, 1.9, 2, 2.6, 3.5, 4.1, 4.4, 4.2, 3, 0.9],
    S = [1.9, 1.7, 1.9, 2.6, 3, 3.2, 3.3, 3.1, 2.3, 0.7],
    M = 14,
    at = (i, j) => {
      const t = (j / M) * TAU,
        c = Math.cos(t);
      return [c * (c > 0 ? F[i] : K[i]), T[i], Math.sin(t) * S[i]];
    };
  for (let i = 0; i < T.length; i++) for (let j = 0; j < M; j++) {
    b.bar(at(i, j), at(i, (j + 1) % M), 0.13, WHITE);
    if (i < T.length - 1) b.bar(at(i, j), at(i + 1, j), 0.13, WHITE);
  } // prettier-ignore
}
function bankersHall(b, L) {
  L.forEach((O, i) => {
    const x = O.map((q) => q[0]),
      y = O.map((q) => q[1]),
      [a, c, d, e] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)],
      m = (a + c) / 2,
      n = (d + e) / 2,
      silver = i === 0,
      cap = silver ? (k) => [[112, 138, 160], [150, 172, 190], [176, 192, 202], [136, 160, 180]][k] : (k) => [[128, 134, 92], [178, 176, 116], [216, 206, 164], [164, 162, 104]][k], // prettier-ignore
      stone = silver ? [190, 182, 170] : [196, 176, 150];
    b.prism(O, 0, 172, stone, GRID, null);
    O.forEach((p, k) => b.wall(p, O[(k + 1) % O.length], 172, 177, [118, 142, 158], GLASS, k));
    b.lid(O, 177, ROOF);
    for (const v of [60, 118, 171.4]) O.forEach((p, k) => b.wall(p, O[(k + 1) % O.length], v, v + 0.8, dim(stone, 1.12), TRIM));
    b.hip([a + 0.6, c - 0.6, d + 1, e - 1], 177, [m - 4.6, m + 4.6, n - 11, n + 11], 196, cap, STEEL, [44, 46, 50]); // the hat
    for (let k = -8; k <= 8; k += 4) b.box(m - 4.6, m + 4.6, 196, 196.7, n + k - 0.25, n + k + 0.25, dim(cap(1), 0.9));
    for (const s of [-1, 1]) {
      const u = m + s * (c - a) * 0.36,
        w = n + s * 5;
      if (silver) b.spin([[6.6, 177], [6.6, 183.5], [5.6, 187], [3.2, 189.4], [0, 190.2]], 16, [184, 196, 204], PLAIN, [u, w]);
      else b.tower([[u - 5.5, w - 7], [u + 5.5, w - 7], [u + 5.5, w + 7], [u - 5.5, w + 7]], 177, 188, [206, 194, 160], [176, 170, 124], 0.84);
    }
  });
}
function telusSky(b) {
  const ne = [[-8, 0], [5, 7], [17, 13], [99, 19]], // how far the north-east and south-west corners step back at the top
    sw = [[-12, 14], [2, 9], [14, 4], [99, 0]],
    plate = (t, j) => {
      const x0 = -29 + 7 * t, x1 = 32 - 5 * t, A = [], B = []; // prettier-ignore
      let x = x0;
      for (const [e, d] of ne) {
        const X = Math.min(e, x1);
        if (X > x) A.push([x, -17 + t * d + j], [X, -17 + t * d + j]);
        x = Math.max(x, X);
      }
      x = x0;
      for (const [e, d] of sw) {
        const X = Math.min(e, x1);
        if (X > x) B.push([x, 18 - t * d - j], [X, 18 - t * d - j]);
        x = Math.max(x, X);
      }
      return [...A, ...B.reverse()];
    };
  b.prism(plate(0, 0), 0, 84, [92, 116, 134], GLASS);
  for (let i = 0; i < 20; i++) {
    const t = (i + 1) / 20,
      v = 84 + i * 6.5;
    b.prism(plate(t, i % 2 ? 0.7 : 0), v, v + 6.5, i % 2 ? [150, 162, 172] : [104, 122, 138], GLASS, [196, 198, 198]);
  }
  b.box(2, 26, 214, 219, 1, 10, [170, 178, 184], [204, 206, 206]);
  b.box(12, 26, 219, 222.3, 2, 9, [170, 178, 184], [204, 206, 206]);
}
function cityHall(b, [O]) {
  const red = [170, 58, 54],
    STONE = [190, 174, 146],
    A = [-18, 18.6, -14.2, 14.2];
  b.prism(O, 0, 12.4, STONE, GRID, null);
  b.prism(O.map(([u, w]) => [u * 1.018, w * 1.022]), 12.4, 13.1, dim(STONE, 1.12), TRIM, dim(STONE, 1.05));
  b.hip(A, 13.1, [A[0] + 3.8, A[1] - 3.8, A[2] + 3.8, A[3] - 3.8], 17.4, (i) => dim(red, [1.08, 0.94, 1, 0.9][i]), STEEL, [164, 172, 172]);
  for (const [u, w, s, h] of [[-15, -11.4, 3.2, 21], [15.4, -11.4, 3.2, 21], [-15, 11.4, 3.2, 21], [15.4, 11.4, 3.2, 21], [-4, -12.6, 2.8, 19.5], [6, 12.6, 2.8, 19.5], [-5, 12.6, 2.8, 19.5]]) { // prettier-ignore
    b.box(u - s, u + s, 12.4, 15.4, w - s, w + s, dim(STONE, 0.97));
    b.hip([u - s - 0.3, u + s + 0.3, w - s - 0.3, w + s + 0.3], 15.4, [u - 0.1, u + 0.1, w - 0.1, w + 0.1], h, (i) => dim(red, [1.1, 0.95, 1.02, 0.9][i]), STEEL, null);
  }
  b.spin([[2.8, 17.4], [2.8, 18.6], [0, 21]], 8, (i, j) => (j ? [118, 150, 150] : [214, 214, 206]));
  // the clock tower over the west door
  const t = b.sub(-20, -0.9),
    s = 3;
  t.prism([[-s, -s], [s, -s], [s, s], [-s, s]], 0, 25, STONE, GRID, null);
  for (const v of [13, 19.4, 25]) t.box(-s - 0.3, s + 0.3, v, v + 0.7, -s - 0.3, s + 0.3, dim(STONE, 1.12));
  for (let i = 0; i < 4; i++) {
    const f = t.sub(0, 0, (i / 4) * TAU),
      disc = (r, o, c, st) => f.face(N(14, (k) => [s + o, 22.6 + Math.sin((k / 14) * TAU) * r, Math.cos((k / 14) * TAU) * r]), [0, 22.6, 0], c, st);
    disc(1.95, 0.05, dim(STONE, 0.7), TRIM);
    disc(1.65, 0.09, [250, 240, 212], LAMP);
    f.box(s + 0.1, s + 0.14, 22.6, 23.9, -0.09, 0.09, DARK, undefined, TRIM);
    f.box(s + 0.1, s + 0.14, 22.52, 22.7, 0, 0.95, DARK, undefined, TRIM);
  }
  t.hip([-s - 0.4, s + 0.4, -s - 0.4, s + 0.4], 25.7, [-0.1, 0.1, -0.1, 0.1], 33, (i) => dim(red, [1.1, 0.95, 1.02, 0.9][i]), STEEL, null);
  t.box(-0.07, 0.07, 33, 37.5, -0.07, 0.07, WHITE);
  t.box(0, 2.2, 36.1, 37.4, -0.03, 0.03, RED, undefined, TRIM);
}
// the Central Library: a white shell of six-sided shapes like ice crystals, over an arch of cedar
function library(b, [O]) {
  const c = [0, 1].map((i) => O.reduce((s, q) => s + q[i], 0) / O.length),
    small = (k) => O.map((q) => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]),
    shell = [232, 235, 236];
  b.prism(small(0.9), 0, 5.4, [84, 100, 112], GLASS, null);
  b.lid(O, 5.4, [176, 116, 68], PLAIN, true);
  b.prism(O, 5.4, 22.4, shell, PLAIN, null);
  b.lid(small(0.985), 21.6, [172, 188, 184]);
  O.forEach((p, i) => b.wall(p, O[(i + 1) % O.length], 5.2, 5.7, [176, 116, 68], TRIM));
  let n = 0;
  O.forEach((p, i) => {
    const q = O[(i + 1) % O.length],
      L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      m = Math.round(L / 3.7),
      d = [(q[0] - p[0]) / (L || 1), (q[1] - p[1]) / (L || 1)];
    for (let k = 0; k < m; k++)
      for (let j = 0; j < 4; j++) {
        const s = ((k + 0.5 + (j % 2 ? 0.25 : -0.25)) * L) / m,
          v = 7.6 + j * 4.05,
          z = rnd(++n, i);
        if (z < 0.16 || s < 1.4 || s > L - 1.4) continue;
        const r = z < 0.4 ? 1.1 : z < 0.75 ? 1.6 : 1.95, // the more sun a room needs, the bigger its windows
          F = z < 0.55 ? 6 : z < 0.8 ? 3 : 4,
          up = rnd(n, 7) * 2;
        for (const o of [-0.07, 0.07])
          b.face(N(F, (e) => { const t = (e / F) * TAU + up, a = s + Math.cos(t) * r, y = v + Math.sin(t) * r; return [p[0] + d[0] * a - d[1] * o, y, p[1] + d[1] * a + d[0] * o]; }), [c[0], v, c[1]], [74, 100, 120], z > 0.3 ? PANE : TRIM); // prettier-ignore
      }
  });
  b.spin([[1, 21.7], [1, 22.6], [0, 22.7]], 20, (i) => (i % 2 ? [92, 130, 156] : [120, 156, 176]), PLAIN, [0, -14], [6, 17]); // the eye of glass over the main hall
}
// Studio Bell, the National Music Centre: bronze tile, two halves and a bridge of rooms over 4 Street
function studioBell(b) {
  const tile = (i) => [[152, 122, 74], [134, 104, 64], [166, 138, 88]][i % 3],
    west = [[-44, -21], [-55, -21], [-56, 15], [-45, 16], [-41.5, 9], [-40, 2], [-40.4, -7], [-42.6, -14]], // prettier-ignore
    east = [[42, -16], [0, -18], [-2.4, -11], [-3.6, -3], [-3, 6], [-1, 12], [-1, 18], [40, 20]],
    over = [[-41, -9], [-26, -6], [-11, -5], [-3, -8], [-3, 7], [-18, 3], [-37, 3], [-41, 7]]; // prettier-ignore
  b.prism(west, 0, 25, tile, TILE, [204, 206, 204]);
  b.prism(east, 0, 27, tile, TILE, [204, 206, 204]);
  b.prism(over, 13, 24.5, tile, TILE, [212, 214, 212]);
  b.lid(over, 13, dim(tile(1), 0.7), PLAIN, true);
  b.spin([[1, 27], [1.04, 30], [1, 33.4]], 28, (i, j) => dim(tile(i), j ? 1.05 : 0.9), PLAIN, [18, 1.4], [17, 11.4]);
  b.spin([[0.94, 33.2], [0, 33.3]], 28, [232, 234, 232], PLAIN, [18, 1.4], [17, 11.4]);
  for (const O of [west, east, over])
    O.forEach((p, i) => {
      const q = O[(i + 1) % O.length],
        L = Math.hypot(q[0] - p[0], q[1] - p[1]),
        d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
      for (let s = 3.4; s < L - 2; s += 6.2) {
        const lo = O === over ? 15 : 3 + rnd(s, i) * 6,
          hi = O === over ? 21.5 : lo + 7 + rnd(i, s) * 7;
        for (const o of [-0.08, 0.08]) b.wall([p[0] + d[0] * (s - 0.8) - d[1] * o, p[1] + d[1] * (s - 0.8) + d[0] * o], [p[0] + d[0] * (s + 0.8) - d[1] * o, p[1] + d[1] * (s + 0.8) + d[0] * o], lo, hi, DARK, PANE, rnd(s, i + 3) * 9);
      }
    });
}
function saddledome(b) {
  // u runs between the two high ends of the saddle
  const R = 70,
    M = 56,
    P = (i, k) => {
      const t = (i / M) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      return [c * R * k, 33 + 11 * k * k * (c * c - s * s), s * R * k];
    },
    K = [0, 0.3, 0.56, 0.8, 1],
    out = (p, k, v) => [p[0] * k, v, p[2] * k];
  for (let i = 0; i < M; i++) {
    for (let j = 0; j < 4; j++) {
      const c = (i + (j > 1 ? i >> 1 : 0)) % 2 ? WHITE : dim(WHITE, 0.975);
      b.face(j ? [P(i, K[j]), P(i + 1, K[j]), P(i + 1, K[j + 1]), P(i, K[j + 1])] : [P(i, 0), P(i, K[1]), P(i + 1, K[1])], [0, -60, 0], c, FLAT);
    }
    const p = P(i, 1),
      q = P(i + 1, 1),
      o = [0, 20, 0],
      rib = i % 2 ? 1 : 0.9,
      at = (e, t) => out(e, 1 - 0.13 * t, e[1] - 2.6 - (e[1] - 2.6 - 9) * t), // the underside of the seats leans in
      band = (t0, t1, c, st) => b.face([at(p, t0), at(q, t0), at(q, t1), at(p, t1)], o, c, st);
    b.face([out(p, 1.008, p[1] + 0.3), out(q, 1.008, q[1] + 0.3), out(q, 1.008, q[1] - 2.6), out(p, 1.008, p[1] - 2.6)], o, [222, 220, 212], TRIM);
    band(0, 0.5, dim([188, 184, 174], rib));
    band(0.5, 0.6, DARK, TRIM);
    band(0.6, 1, dim([176, 172, 162], rib));
  }
  b.spin([[60.9, 9], [66, 9], [66.6, 8.2], [66, 7.2], [59, 7.2]].reverse(), M, CONC);
  b.spin([[66.1, 9], [66.1, 10.1]], M, [150, 152, 150], TRIM);
  b.spin([[59, 0], [59, 7.2]], M, DARK, PANE);
  for (let i = 0; i < M; i += 2) b.sub(Math.cos((i / M) * TAU) * 65, Math.sin((i / M) * TAU) * 65, (-i / M) * TAU).box(-0.5, 0.5, 0, 7.2, -0.5, 0.5, CONC);
  for (let i = 0; i < 4; i++) {
    const t = ((i + 0.5) / 4) * TAU,
      d = b.sub(Math.cos(t) * 67, Math.sin(t) * 67, -t);
    d.spin([[5.6, 0], [5.6, 21]], 18, (k) => dim(RED, k % 2 ? 1 : 0.92), TRIM);
    d.spin([[5.7, 21], [4.4, 24.6], [0, 25.4]], 18, WHITE);
    for (const w of [-8.4, 8.4]) d.box(-6, 1.6, 0, 27, w - 0.7, w + 0.7, [240, 190, 44], undefined, TRIM);
  }
  for (const s of [-1, 1]) {
    const f = b.sub(0, s * 69.4, (-s * TAU) / 4); // the name on both low sides
    f.text('SADDLEDOME', 0.6, 13.4, 0, 0.84, [224, 40, 48]);
    f.box(0.3, 0.55, 12.4, 18.6, -18, 18, [206, 204, 196], undefined, TRIM);
  }
}
function peaceBridge(b) {
  // u runs across the river, 121 m. Two sets of red steel wind round it, crossing over and over
  const L = 121,
    W = 4,
    H = 5.9,
    C = [214, 30, 38],
    q = (u, t) => [u, 0.5 + Math.max(-0.12, Math.sin(t)) * (H - 0.5), Math.cos(t) * W],
    K = 8,
    step = 5.76;
  for (let i = -1; i < 21; i++)
    for (const s of [-1, 1])
      for (let k = 0; k < K; k++) {
        const t = (e) => -0.1 + ((Math.PI + 0.2) * e) / K,
          f = (e) => q(Math.max(0, Math.min(L, i * step + (e / K) * step * 2)), s > 0 ? t(e) : Math.PI - t(e));
        if (f(k)[0] !== f(k + 1)[0]) b.bar(f(k), f(k + 1), 0.46, C);
      }
  for (let i = 0; i < 21; i++)
    for (let k = 0; k < 4; k++) {
      const t = (e) => 0.62 + ((Math.PI - 1.24) * e) / 4,
        u = (i * L) / 21,
        p = (x, e) => q(x, t(e)).map((v, j) => (j === 1 ? v - 0.25 : v));
      b.face([p(u + 0.2, k), p(u + L / 21 - 0.2, k), p(u + L / 21 - 0.2, k + 1), p(u + 0.2, k + 1)], [u, 0, 0], [206, 220, 226], TRIM);
    }
  for (const u of [0, L]) for (let k = 0; k < 10; k++) b.bar(q(u, (k / 10) * Math.PI), q(u, ((k + 1) / 10) * Math.PI), 0.95, dim(C, 0.92));
  b.bar(q(0, Math.PI / 2), q(L, Math.PI / 2), 0.4, C);
  for (const w of [-3.7, 3.7]) {
    b.box(0, L, 0, 0.5, w - 0.35, w + 0.35, C);
    b.box(0.5, L - 0.5, 1.5, 1.66, w * 0.9 - 0.06, w * 0.9 + 0.06, [255, 246, 226], undefined, LAMP);
  }
  b.box(0, L, 0.02, 0.24, -3.4, 3.4, [166, 168, 168]);
  b.box(0, L, 0.24, 0.27, -1.3, 1.3, [92, 96, 104], undefined, TRIM);
}
// the four concrete lions of the Centre Street Bridge, each lying on top of a small stone house
function lion(b) {
  const K = [198, 190, 172],
    v = 6.3;
  for (const [u, w] of [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]) b.box(u - 0.45, u + 0.45, 0, 4.9, w - 0.45, w + 0.45, K); // prettier-ignore
  b.box(-2.2, 2.2, 0, 0.9, -2.2, 2.2, dim(K, 0.92));
  b.box(-1.4, 1.4, 0.9, 4.9, -1.4, 1.4, dim(K, 0.6));
  b.box(-2.3, 2.3, 4.9, 5.7, -2.3, 2.3, dim(K, 1.06));
  b.box(-2.4, 2.4, 5.7, v, -1.3, 1.3, K);
  b.tube([[-2, v + 0.75, 0], [-1.2, v + 1, 0], [0.1, v + 1, 0], [1, v + 1.35, 0]], [0.5, 0.82, 0.74, 0.72], 8, K); // prettier-ignore
  b.tube([[0.7, v + 1.4, 0], [1.2, v + 2.1, 0], [1.45, v + 2.5, 0]], [0.84, 0.98, 0.56], 9, dim(K, 0.88));
  b.tube([[1.4, v + 2.25, 0], [2.15, v + 2.05, 0]], [0.52, 0.32], 7, K);
  for (const w of [-0.55, 0.55]) {
    b.tube([[0.8, v + 0.5, w], [2.5, v + 0.34, w]], [0.34, 0.25], 6, K);
    b.tube([[-1.9, v + 0.5, w * 1.35], [-0.6, v + 0.42, w * 1.5]], [0.52, 0.3], 6, dim(K, 0.95));
  }
  b.tube([[-2.1, v + 0.5, 0], [-2.4, v + 0.15, 0.6], [-1.6, v + 0.12, 1.1]], [0.16, 0.13, 0.2], 5, K);
}

// ---------- further out ----------
function mcmahon(b) {
  // u along the field, up to the north end. Two stands, red in the middle and blue beside it, silver benches at the ends
  const C = (i) => [[168, 172, 176], [178, 150, 138], [40, 84, 156], [188, 36, 42], [188, 36, 42], [188, 36, 42], [40, 84, 156], [178, 150, 138], [168, 172, 176]][i]; // prettier-ignore
  const line = (u0, u1, w0, w1, c = WHITE) => b.face([[u0, 0.42, w0], [u1, 0.42, w0], [u1, 0.42, w1], [u0, 0.42, w1]], [u0, -9, w0], c, TRIM); // prettier-ignore
  b.box(-75, 75, 0.02, 0.36, -33, 33, [58, 110, 62], [66, 126, 70], TRIM);
  for (let u = -50; u < 50; u += 20) b.face([[u, 0.39, -29.7], [u + 10, 0.39, -29.7], [u + 10, 0.39, 29.7], [u, 0.39, 29.7]], [u, -9, 0], [74, 136, 78], TRIM); // a Canadian field: 110 yards long and 65 wide
  for (let u = -50; u < 51; u += 4.572) line(u - 0.09, u + 0.09, -29.7, 29.7);
  for (const w of [-29.7, 29.5]) line(-68.6, 68.6, w, w + 0.25);
  for (const u of [-68.6, -50.3, 50.3, 68.6]) line(u - 0.15, u + 0.15, -29.7, 29.7);
  for (const s of [-1, 1]) {
    b.bar([s * 50.3, 0, 0], [s * 50.3, 3, 0], 0.3, [240, 200, 50]);
    b.bar([s * 50.3, 3, -2.8], [s * 50.3, 3, 2.8], 0.25, [240, 200, 50]);
    for (const w of [-2.8, 2.8]) b.bar([s * 50.3, 3, w], [s * 50.3, 12, w], 0.2, [240, 200, 50]);
  }
  for (const w of [-6, 6]) b.bar([-82, 0, w], [-82, 9, w], 0.8, RED);
  b.box(-83, -81.4, 7, 16, -10, 10, [40, 42, 46]);
  b.sub(-81.4, 0).text('CALGARY', 0.06, 12, 0, 0.62, [255, 96, 84]);
  b.box(-81.4, -81.34, 7.8, 11.4, -9, 9, [120, 30, 34], undefined, LAMP);
  for (const s of [-1, 1]) {
    const E = [-86, -68, -51, -35, -12, 12, 35, 51, 68, 86],
      bend = (u) => Math.max(0, Math.abs(u) - 51) * 0.42, // the ends curl in round the field
      at = (u, d, v) => [u * (1 - d * 0.0012), v, s * (34 + d - bend(u))],
      R = [[0, 1.6, 26, 9], [28.5, 11.5, 56, 24]]; // prettier-ignore
    for (let i = 0; i < 9; i++) {
      for (const [d0, v0, d1, v1] of R)
        for (let k = 0; k < 7; k++) {
          const a = k / 7,
            e = (k + 1) / 7,
            d = (t) => d0 + (d1 - d0) * t,
            v = (t) => v0 + (v1 - v0) * t,
            g = 0.7;
          b.face([at(E[i] + g, d(a), v(a)), at(E[i + 1] - g, d(a), v(a)), at(E[i + 1] - g, d(e), v(e)), at(E[i] + g, d(e), v(e))], [0, -90, 0], dim(C(i), k % 2 ? 1 : 0.88), FLAT);
        }
      for (const [d0, d1, v] of [[26, 28.5, 9]]) b.face([at(E[i], d0, v), at(E[i + 1], d0, v), at(E[i + 1], d1, v), at(E[i], d1, v)], [0, -90, 0], CONC, FLAT); // prettier-ignore
      b.face([at(E[i], 28.5, 9), at(E[i + 1], 28.5, 9), at(E[i + 1], 28.5, 11.6), at(E[i], 28.5, 11.6)], [0, 10, s * 200], dim(CONC, 0.8));
      b.face([at(E[i], 56, 0), at(E[i + 1], 56, 0), at(E[i + 1], 56, 24.6), at(E[i], 56, 24.6)], [0, 10, 0], dim(CONC, i % 2 ? 0.9 : 0.82));
      b.face([at(E[i], 0, 0), at(E[i + 1], 0, 0), at(E[i + 1], 0, 1.6), at(E[i], 0, 1.6)], [0, 1, s * 90], [196, 40, 44], TRIM);
    }
    for (const u of E) {
      const [a, c, d, f] = [at(u, 0, 0), at(u, 56, 0), at(u, 56, 24.4), at(u, 0, 1.6)];
      if (Math.abs(u) > 80) b.face([a, c, d, f], [0, 8, a[2]], dim(CONC, 0.86));
      b.bar(at(u, 57, 0), at(u, 57, 25), 0.9, s > 0 ? RED : WHITE);
    }
    for (let i = 0; i < 9; i += 1) b.bar(at(E[i], 56, 25.4), at(E[i + 1], 56, 25.4), 0.3, ZINC);
    if (s < 0) b.box(-42, 42, 22, 29.5, -94, -86, [226, 226, 222], [206, 208, 206]); // where the press sits
    if (s < 0) b.sub(0, -86, -TAU / 4).text('STAMPEDERS', 0.1, 23.6, 0, 0.9, RED, TRIM);
    for (const u of [-62, 62]) {
      const p = at(u, 60, 0),
        m = b.sub(p[0], p[2], (s * TAU) / 4);
      m.bar([0, 0, 0], [0, 46, 0], 1, RED);
      m.box(0.3, 0.9, 42, 49, -5.5, 5.5, [110, 116, 122]);
      for (let k = 0; k < 4; k++) m.box(0.9, 1.1, 42.5 + k * 1.6, 43.6 + k * 1.6, -5, 5, [255, 250, 232], undefined, LAMP);
    }
  }
}
function oval(b) {
  // the Olympic Oval: a long vault of white concrete in a lattice of triangles. u runs the long way, 200 m
  const A = 100,
    R = 43,
    I = 18,
    J = 8,
    wide = (u) => R * Math.sqrt(Math.max(0, 1 - (Math.max(0, Math.abs(u) - (A - R)) / R) ** 2)),
    at = (i, j) => {
      const u = -A + (2 * A * i) / I,
        k = (2 * j) / J - 1,
        h = wide(u);
      return [u, 9.5 + 11.5 * (1 - k * k) * Math.min(1, 0.25 + h / R), k * h];
    };
  for (let i = 0; i < I; i++)
    for (let j = 0; j < J; j++) {
      const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
        flip = (i + j) % 2;
      for (const [T, k] of flip ? [[[0, 1, 2], 1.02], [[0, 2, 3], 0.9]] : [[[0, 1, 3], 0.94], [[1, 2, 3], 1.04]]) b.face(T.map((e) => p[e]), [0, -40, 0], dim([214, 220, 224], k), FLAT); // prettier-ignore
    }
  for (let i = 0; i < I; i++)
    for (const j of [0, J]) {
      const p = at(i, j),
        q = at(i + 1, j);
      b.wall([p[0], p[2]], [q[0], q[2]], 0, 6.4, [176, 178, 176], PLAIN);
      b.wall([p[0], p[2]], [q[0], q[2]], 6.4, 9.5, DARK, PANE, rnd(i, j) * 9);
      b.bar([p[0], 0, p[2] * 1.06], [p[0], 9.6, p[2]], 0.9, WHITE);
    }
}
function planetarium(b) {
  b.spin([[14.4, 15.5], [14.4, 17.5], [12.6, 21], [8.6, 23.8], [4, 25], [0, 25.2]], 24, (i) => (i % 2 ? [222, 220, 212] : [212, 210, 202]));
}
function skiJump(b) {
  // the 90 metre jump of the 1988 Olympics, all white concrete: u runs up from the take-off to the tower, which the top of the run leans on
  const T = [0, 16, 34, 54, 76, 98, 119],
    V = [3.5, 5.3, 9.2, 16.6, 27, 38.6, 50.5],
    K = [214, 213, 206];
  for (let i = 0; i < 6; i++) {
    for (const w of [-2.4, 2.4]) b.bar([T[i], V[i] - 1.7, w], [T[i + 1], V[i + 1] - 1.7, w], 1.3, dim(K, 0.92));
    b.face([[T[i], V[i], -3.2], [T[i + 1], V[i + 1], -3.2], [T[i + 1], V[i + 1], 3.2], [T[i], V[i], 3.2]], [T[i], -60, 0], [204, 214, 218], FLAT);
    b.face([[T[i], V[i] - 1, -3.2], [T[i + 1], V[i + 1] - 1, -3.2], [T[i + 1], V[i + 1] - 1, 3.2], [T[i], V[i] - 1, 3.2]], [T[i], 90, 0], dim(K, 0.7));
    for (const w of [-3.3, 3.3]) b.face([[T[i], V[i] - 1.2, w], [T[i + 1], V[i + 1] - 1.2, w], [T[i + 1], V[i + 1] + 1.2, w], [T[i], V[i] + 1.2, w]], [T[i], V[i], 0], K, TRIM);
    for (const w of [-0.9, 0.9]) b.face([[T[i], V[i] + 0.05, w - 0.16], [T[i + 1], V[i + 1] + 0.05, w - 0.16], [T[i + 1], V[i + 1] + 0.05, w + 0.16], [T[i], V[i] + 0.05, w + 0.16]], [T[i], -60, 0], [70, 92, 112], TRIM); // the two tracks
    if (i === 2 || i === 4) b.tower([[T[i] - 1.6, -2.4], [T[i] + 1.6, -2.4], [T[i] + 1.6, 2.4], [T[i] - 1.6, 2.4]], 0, V[i] - 1.6, dim(K, 0.95));
  }
  b.box(-9, 0.4, 0, 3.4, -3.3, 3.3, dim(K, 0.95), [204, 214, 218]); // the table they take off from
  b.tower([[118, -4], [131, -4], [131, 4], [118, 4]], 0, 52, K, K, 0.94);
  for (let v = 8; v < 50; v += 8) b.box(118.2, 130.8, v, v + 0.35, -4, 4, dim(K, 0.78));
  b.box(115.5, 133, 52, 59.5, -5.2, 5.2, dim(K, 1.06), dim(K, 0.9));
  for (const w of [-5.26, 5.26]) b.box(116.2, 132.3, 54.2, 57.4, w - 0.05, w + 0.05, [84, 110, 134], undefined, TRIM);
  for (const u of [115.44, 133.06]) b.box(u - 0.05, u + 0.05, 54.2, 57.4, -4.7, 4.7, [84, 110, 134], undefined, TRIM);
  b.box(121, 130, 59.5, 63, -3.4, 3.4, K, dim(K, 0.9));
  b.bar([126, 63, 0], [126, 72, 0], 0.3, WHITE);
  b.box(125.7, 126.3, 72, 72.7, -0.3, 0.3, [255, 66, 44], undefined, LAMP);
}
function dinny(b) {
  // Dinny, the 120 tonne concrete brontosaurus at the zoo since 1938. Head up, tail dragging behind
  const K = (i, k) => dim([138, 144, 122], k > 3 ? 1.04 : 0.9);
  b.tube([[-20, 0.5, 2.4], [-16, 0.9, 1.2], [-12, 1.8, 0.3], [-8.4, 3.4, 0], [-5, 5, 0], [-1, 5.8, 0], [3, 5.6, 0], [6, 5.4, 0], [8.4, 6.6, 0], [10.2, 8.4, 0.2], [11.4, 10, 0.4], [12.2, 10.8, 0.5]], [0.15, 0.4, 0.8, 1.5, 2.3, 2.8, 2.6, 1.9, 1.2, 0.85, 0.66, 0.6], 10, K); // prettier-ignore
  b.tube([[11.7, 10.9, 0.45], [13, 10.9, 0.6], [14.1, 10.5, 0.7]], [0.62, 0.72, 0.4], 8, K);
  for (const w of [0.05, 1.05]) b.box(13, 13.25, 11.2, 11.45, w - 0.08, w + 0.08, [30, 30, 28]);
  for (const [u, w] of [[-4.6, -1.9], [-3.4, 1.9], [3.6, -1.8], [4.8, 1.8]]) b.tube([[u, 0, w], [u + 0.1, 1.2, w], [u + 0.2, 3, w * 0.94], [u + 0.2, 5, w * 0.8]], [1.15, 0.85, 1, 1.25], 9, K); // prettier-ignore
}
function blueRing(b) {
  // Travelling Light, the blue ring by Airport Trail with two street lamps on top, 17 m high
  const C = [36, 104, 196],
    R = 8.1;
  b.tube(N(41, (i) => [Math.cos((i / 40) * TAU) * R, 8.9 + Math.sin((i / 40) * TAU) * R, 0]), 0.42, 8, C, TRIM);
  b.box(-2.4, 2.4, 0, 0.9, -1.4, 1.4, CONC);
  for (const s of [-1, 1]) {
    b.bar([s * 0.6, 17.2, 0], [s * 0.6, 19.6, 0], 0.2, C);
    b.bar([s * 0.6, 19.6, 0], [s * 2.6, 20, 0], 0.18, C);
    b.box(s * 2.6 - 0.5, s * 2.6 + 0.5, 19.8, 20, -0.2, 0.2, [255, 236, 190], undefined, LAMP);
  }
}
function moyie(b) {
  // the S.S. Moyie, the paddle steamer on the Glenmore Reservoir: u is ahead, the red wheel behind
  const O = (k) => [[13.5 * k, 0], [9, 3.4], [-10, 3.6], [-11, 3], [-11, -3], [-10, -3.6], [9, -3.4]],
    H = WHITE;
  b.prism(O(1), 0, 1.5, H, TRIM, [170, 138, 104]);
  b.prism(O(1).map(([u, w]) => [u * 1.01, w * 1.03]), 1.1, 1.35, [150, 34, 36], TRIM, null);
  b.box(-9, 8, 1.5, 4, -2.6, 2.6, H, H);
  b.box(-10.4, 9.6, 4, 4.25, -3.7, 3.7, [214, 210, 200]);
  b.box(-8, 6, 4.25, 6.6, -2.3, 2.3, H, H);
  b.box(-10, 8.4, 6.6, 6.8, -3.5, 3.5, [214, 210, 200]);
  b.box(2, 5, 6.8, 9, -1.4, 1.4, H, [150, 34, 36]);
  for (const w of [-1.45, 1.45]) b.box(2.3, 4.7, 7.6, 8.6, w - 0.04, w + 0.04, [70, 92, 108], undefined, TRIM);
  for (const s of [-1, 1]) for (let u = -8; u < 7.4; u += 1.9) {
    b.box(u, u + 1, 2.2, 3.4, s * 2.64 - 0.04, s * 2.64 + 0.04, [70, 92, 108], undefined, TRIM);
    if (u < 5) b.box(u + 0.3, u + 1.2, 4.9, 6, s * 2.34 - 0.04, s * 2.34 + 0.04, [70, 92, 108], undefined, TRIM);
    b.box(u - 0.06, u + 0.06, 1.5, 6.6, s * 3.5 - 0.06, s * 3.5 + 0.06, H);
  } // prettier-ignore
  b.spin([[0.75, 6.8], [0.7, 11.2], [0.95, 11.3], [0.95, 11.8], [0, 11.8]], 12, (i, j) => (j > 0 ? DARK : [40, 40, 42]), PLAIN, [-1.5, 0]);
  for (let k = 0; k < 10; k++) {
    const t = (k / 10) * TAU;
    b.face([[-13 + Math.cos(t) * 0.5, 2.4 + Math.sin(t) * 0.5, -2.5], [-13 + Math.cos(t) * 2.3, 2.4 + Math.sin(t) * 2.3, -2.5], [-13 + Math.cos(t) * 2.3, 2.4 + Math.sin(t) * 2.3, 2.5], [-13 + Math.cos(t) * 0.5, 2.4 + Math.sin(t) * 0.5, 2.5]], [-13, 9, 0], [186, 40, 40], TRIM); // prettier-ignore
  }
  for (const w of [-2.5, 2.5]) for (let k = 0; k < 10; k++) b.bar([-13 + Math.cos((k / 10) * TAU) * 2.1, 2.4 + Math.sin((k / 10) * TAU) * 2.1, w], [-13 + Math.cos(((k + 1) / 10) * TAU) * 2.1, 2.4 + Math.sin(((k + 1) / 10) * TAU) * 2.1, w], 0.16, [150, 30, 32]);
  for (const s of [-1, 1]) b.bar([-10.6, 3.4, s * 2.9], [-13, 2.4, s * 2.9], 0.3, H);
  b.bar([9.4, 4, 0], [9.4, 9, 0], 0.14, H);
  b.box(8, 9.3, 7.8, 8.8, -0.03, 0.03, RED, undefined, TRIM);
}
function wheel(R, C, n) {
  // a Ferris wheel in the u-v plane
  return (b) => {
    const h = R + 1.6,
      at = (i, k = 1, w = 0) => [Math.cos((i / n) * TAU) * R * k, h + Math.sin((i / n) * TAU) * R * k, w];
    for (const w of [-0.9, 0.9]) {
      for (let i = 0; i < n; i++) {
        b.bar(at(i, 1, w), at(i + 1, 1, w), 0.16, WHITE);
        b.bar(at(i, 0.05, w), at(i, 1, w), 0.12, C[i % C.length]);
        b.bar(at(i, 0.55, w), at(i + 1, 0.55, w), 0.1, WHITE);
      }
      for (const u of [-1, 1]) b.bar([u * R * 0.55, 0, w * 1.6], [0, h, w * 1.2], 0.26, [190, 44, 44]);
    }
    for (let i = 0; i < n; i++) {
      const [u, v] = at(i);
      b.box(u - 0.6, u + 0.6, v - 1.3, v - 0.55, -0.75, 0.75, C[(i + 1) % C.length], undefined, TRIM);
      b.box(u - 0.14, u + 0.14, v - 0.1, v + 0.16, -1.02, 1.02, [255, 236, 170], undefined, LAMP);
    }
  };
}
// The Family of Man: ten giants of bare metal, 6.5 m tall, standing in a ring
function family(b) {
  const K = [176, 180, 182];
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * TAU,
      m = b.sub(Math.cos(t) * (7 + (i % 3)), Math.sin(t) * 6, Math.PI - t + (i % 2 ? 0.3 : -0.3)),
      lift = (i % 3) * 0.5;
    for (const w of [-0.42, 0.42]) m.tube([[0, 0, w], [0.05, 1.6, w * 0.95], [0, 3.1, w * 0.8]], [0.2, 0.26, 0.34], 6, K);
    m.tube([[0, 3, 0], [0.05, 3.9, 0], [0, 4.9, 0], [0, 5.3, 0]], [0.5, 0.42, 0.56, 0.2], 7, K, PLAIN, 1.35);
    m.tube([[0, 5.3, 0], [0.04, 5.95, 0], [0, 6.45, 0]], [0.2, 0.36, 0.16], 7, K);
    for (const s of [-1, 1]) m.tube([[0, 4.95, s * 0.7], [0.5, 4.3 + lift, s * 1.15], [1.35, 4.2 + lift * 1.5, s * 1.3]], [0.2, 0.17, 0.12], 5, K);
  }
}

// ---------- the list ----------
// n: its name on the map; x, y; a: turned this many radians from east; own: plain buildings it takes the place of, by the middle of their corners; f draws it
const LIST = [
  { n: 'Calgary Tower', x: 480.4, y: -77.8, f: calgaryTower },
  { n: 'Saddledome', x: 1262, y: -845, a: 0.5236, own: [[1245.5, -856.9]], f: saddledome },
  { n: 'The Bow', x: 568.7, y: 323.9, own: [[566.4, 316.8]], f: bow },
  { x: 554.6, y: 297, a: -2.2, f: wonderland },
  { n: 'Bankers Hall', x: 69, y: 22, own: [[102.1, 13.2], [35.8, 30.2]], f: bankersHall },
  { n: 'Telus Sky', x: 451, y: 198, own: [[423.4, 192.5], [451.7, 196.3], [470.2, 225.8], [478.5, 183.4], [472.5, 178.3], [479.7, 183.4]], f: telusSky },
  { n: 'City Hall', x: 885.2, y: 118.1, own: [[884, 118]], f: cityHall },
  { n: 'Central Library', x: 1048.6, y: 43.8, own: [[1047.1, 58]], f: library },
  { n: 'Studio Bell', x: 1193, y: -46, own: [[1173.5, -45.1]], f: studioBell },
  { n: 'Peace Bridge', x: -664, y: 1036.6, a: -0.8376, own: [[-623.6, 991.7]], f: peaceBridge },
  { x: 529, y: 808, a: -1.5708, f: lion },
  { x: 511, y: 818, a: -1.5708, f: lion },
  { x: 532, y: 960, a: 1.5708, f: lion },
  { x: 514, y: 969, a: 1.5708, f: lion },
  { n: 'The Family of Man', x: 703, y: 307, f: family },
  { n: 'McMahon Stadium', x: -3602, y: 2823, a: 1.9775, own: [[-3668, 2805], [-3553.1, 2863.7]], f: mcmahon },
  { n: 'Olympic Oval', x: -4603, y: 3562, a: 2.0874, own: [[-4573.5, 3579.2]], f: oval },
  { n: 'Planetarium', x: -1386.4, y: 269.8, f: planetarium },
  { n: 'Ski jump', x: -10000.5, y: 3656.5, a: -1.7244, own: [[-10016.3, 3530], [-10013.5, 3618]], f: skiJump },
  { n: 'Dinny the dinosaur', x: 2569, y: 46, a: 0.95, f: dinny },
  { n: 'Travelling Light', x: 1960.7, y: 10843.4, a: -0.286, f: blueRing },
  { n: 'S.S. Moyie', x: -2885.8, y: -6745.4, a: 1.66, f: moyie },
  { x: -2713, y: -6779, a: 0.4, f: wheel(6.4, [[196, 44, 44], [240, 196, 60], [44, 96, 176]], 12) },
  { x: -2689, y: -6775, a: 0.4, f: wheel(3.4, [[44, 96, 176], [240, 196, 60]], 8) },
];
const PINS = [
  ['Stampede Park', 1060, -1110], ["Prince's Island", -45, 1133], ['The Confluence', 1750, 0], ['Calgary Zoo', 3060, 90], ['TELUS Spark', 3189, 987], ['SAIT', -1300, 2120], ['University of Calgary', -4130, 3900], // prettier-ignore
  ['Foothills Hospital', -4495, 2337], ["Children's Hospital", -5463, 3301], ['Market Mall', -5974, 4416], ['Canada Olympic Park', -10250, 4050], ['Nose Hill', -3000, 7000], ['Calgary Airport', 4050, 9700], ['Hangar Flight Museum', 3936, 5449], // prettier-ignore
  ['Peter Lougheed Hospital', 5850, 3950], ['Sunridge Mall', 5809, 3115], ['CrossIron Mills', 5400, 17600], ['Chinook Centre', -260, -5200], ['Heritage Park', -2560, -6650], ['Rockyview Hospital', -1898, -6025], ['Glenmore Reservoir', -3900, -6500], // prettier-ignore
  ['Military Museums', -3227, -3502], ['Mount Royal University', -4050, -3750], ['Grey Eagle', -5412, -4256], ['Southcentre Mall', 280, -10458], ['Fish Creek Park', -1500, -12900], ['Spruce Meadows', -2310, -17022], ['South Health Campus', 8189, -18135], // prettier-ignore
  ['Edworthy Park', -6089, 2114], ['Bowness Park', -10638, 5785], ['Century Downs', 6300, 17390], // prettier-ignore
];
// whole buildings that only need their real colours: [the area they stand in, higher than, wall, what the wall is made of]
const TINT = [
  [[[855, -12], [1005, -12], [1005, 132], [968, 132], [930, 90], [855, 32]], 9, [84, 134, 190], GLASS], // the Municipal Building, blue steps of mirror glass
  ...[[278, 243, 30, [62, 88, 116]], [-166, 31, 28, [88, 122, 154]], [-238, 47, 28, [88, 122, 154]], [381, 436, 40, [126, 148, 164]], [-64, 163, 26, [84, 66, 54]], [36, 158, 24, [76, 60, 50]], [62, 109, 24, [76, 60, 50]], [219, 464, 32, [46, 56, 70]], [301, 444, 32, [46, 56, 70]], [387, 334, 34, [132, 64, 50]], [458, 341, 34, [132, 64, 50]], [123, 555, 36, [150, 164, 172]], [-150, 652, 34, [96, 136, 150]], [-212, 682, 34, [96, 136, 150]], [201, 663, 30, [120, 138, 152]]].map(([x, y, r, c]) => [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], 30, c, GLASS]), // prettier-ignore
  ...[[290, 360, 26, [222, 216, 204]], [212, 311, 26, [222, 216, 204]], [-59, 561, 36, [180, 146, 128]]].map(([x, y, r, c]) => [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], 30, c, GRID]), // prettier-ignore
];
const inside = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};

// everything that stands on this map: mid is the middle of the map in city metres, half how far it reaches
export function sights(mid, half) {
  const on = (x, y, m = 200) => Math.abs(x - mid[0]) < half + m && Math.abs(y - mid[1]) < half + m,
    L = LIST.filter((s) => on(s.x, s.y)).map((s) => ({ ...s, O: [] })),
    T = TINT.filter((t) => on(...t[0][0]));
  return {
    pins: [...L.filter((s) => s.n).map((s) => [s.n, s.x - mid[0], s.y - mid[1]]), ...PINS.filter((p) => on(p[1], p[2], -60)).map((p) => [p[0], p[1] - mid[0], p[2] - mid[1]])],
    // the bridge lights itself: no street lights inside it
    lit: (x, y) => L.some((s) => s.f === peaceBridge && Math.abs((x + mid[0] - s.x) * Math.sin(s.a) - (y + mid[1] - s.y) * Math.cos(s.a)) < 9 && Math.hypot(x + mid[0] - s.x, y + mid[1] - s.y) < 132),
    // a building has come in: does a landmark stand here instead, or does it have a colour of its own? P: its corners in this map's 0.1 m
    meet(b) {
      const P = b[4],
        n = P.length / 2;
      let x = 0,
        y = 0;
      for (let i = 0; i < n; i++) {
        x += P[2 * i];
        y += P[2 * i + 1];
      }
      x = x / n / 10 + mid[0];
      y = y / n / 10 + mid[1];
      for (const s of L)
        (s.own || []).forEach((q, i) => {
          if (Math.abs(q[0] - x) > 1.5 || Math.abs(q[1] - y) > 1.5) return;
          b.gone = true;
          const c = Math.cos(s.a || 0),
            e = Math.sin(s.a || 0);
          s.O[i] = N(n, (k) => {
            const X = P[2 * k] / 10 + mid[0] - s.x,
              Y = P[2 * k + 1] / 10 + mid[1] - s.y;
            return [X * c + Y * e, X * e - Y * c];
          });
        });
      for (const [A, h, col, st] of T) if (b[2] > h * 10 && inside(A, x, y)) b.skin = [col, st];
    },
    marks: () => L.map((s) => (buf) => s.f(new Shop(buf, s.x - mid[0], s.y - mid[1], s.a || 0), s.O)),
  };
}

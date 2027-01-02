// The workshop behind every city's landmarks (marks-calgary.js, marks-edmonton.js): a bench with bigger tools, and how a landmark gets onto the map.
import { ShapeUtils, Vector2 } from './three.core.min.js';
import { Bench } from './marks.js';
import { NOBODY as NONE } from './builder.js';

export const TAU = Math.PI * 2,
  NOBODY = NONE,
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
export const WHITE = [236, 236, 231],
  CONC = [200, 195, 183],
  RED = [200, 36, 44],
  DARK = [54, 58, 64],
  ROOF = [140, 141, 139],
  STONE = [206, 184, 146],
  ZINC = [188, 194, 198];
// letters three dots wide and five high
export const FONT = { A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [7, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7] }; // prettier-ignore

// a bench with bigger tools: u ahead, v up, w to the right
export class Shop extends Bench {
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
  // one pane of glass through local points. Its number decides what it mirrors by day and whether somebody is home at night
  pane(L, from, no, col = DARK) {
    const [a, b, c] = L,
      n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])],
      P = (n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]) >= 0 ? L : [...L].reverse()).map((q) => this.at(q)),
      u = [no, 0];
    for (let i = 1; i < P.length - 1; i++) this.b.tri(P[0], P[i], P[i + 1], col, PANE, NOBODY, [u, u, u]);
  }
  // a sheet seen from both sides, between two edges of as many points
  sheet(A, B, col, st = STEEL, back = col) {
    for (let i = 1; i < A.length; i++) {
      const q = [A[i - 1], A[i], B[i], B[i - 1]],
        m = [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e] + q[3][e]) / 4),
        [x, y] = [[0, 1, 2].map((e) => q[2][e] - q[0][e]), [0, 1, 2].map((e) => q[3][e] - q[1][e])],
        n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      this.face(q, [0, 1, 2].map((e) => m[e] - n[e]), pick(col, i), st);
      this.face(q, [0, 1, 2].map((e) => m[e] + n[e]), pick(back, i), st);
    }
  }
  // a roof or a wall that leans: from one outline to another with as many corners
  skirt(O, v0, Q, v1, col, st = PLAIN) {
    const t = turn(O);
    O.forEach((p, i) => {
      const j = (i + 1) % O.length,
        q = O[j],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        from = [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / l) * t * 30, Math.min(v0, v1) - 20, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / l) * t * 30], // well inside, behind this side
        L = [[p[0], v0, p[1]], [q[0], v0, q[1]], [Q[j][0], v1, Q[j][1]]];
      if (Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]) > 0.05) L.push([Q[i][0], v1, Q[i][1]]);
      this.face(L, from, pick(col, i), st);
    });
  }
  // a flat roof over any outline
  lid(O, v, col, st = FLAT, down) {
    for (const f of ShapeUtils.triangulateShape(O.map((q) => new Vector2(q[0], q[1])), [])) this.face(f.map((i) => [O[i][0], v, O[i][1]]), [O[f[0]][0], down ? v + 9 : v - 9, O[f[0]][1]], col, st);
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
// which way round an outline runs, the outline pushed out by d, and its middle
export const turn = (O) => (O.reduce((s, p, i) => s + p[0] * O[(i + 1) % O.length][1] - p[1] * O[(i + 1) % O.length][0], 0) > 0 ? 1 : -1),
  grow = (O, d) => {
    const t = turn(O),
      n = O.length,
      out = (p, q) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [((q[1] - p[1]) / l) * t, (-(q[0] - p[0]) / l) * t];
      };
    return O.map((p, i) => {
      const a = out(O[(i + n - 1) % n], p),
        b = out(p, O[(i + 1) % n]),
        k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
      return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
    });
  },
  middle = (O) => [0, 1].map((i) => O.reduce((s, q) => s + q[i], 0) / O.length),
  // the rubber band round an outline
  hull = (O) => {
    const P = [...O].sort((p, q) => p[0] - q[0] || p[1] - q[1]),
      half = (L) => {
        const H = [];
        for (const p of L) {
          while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) <= 0.01) H.pop();
          H.push(p);
        }
        return H.slice(0, -1);
      };
    return [...half(P), ...half(P.reverse())];
  },
  toward = (O, c, k) => O.map((q) => [q[0] + (c[0] - q[0]) * k, q[1] + (c[1] - q[1]) * k]),
  // a plain rectangle, turned a round its own middle
  rect = (u, w, a, b, t = 0) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [u + x * Math.cos(t) - y * Math.sin(t), w + x * Math.sin(t) + y * Math.cos(t)]);
// steel triangles over a glass wall: `path` is where the wall runs, out is which side is outside
export function strands(b, path, v0, v1, step, levels, t, off, col) {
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
export const inside = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};

// everything that stands on this map: mid is the middle of the map in city metres, half how far it reaches
export function sightsOf(LIST, PINS, TINT, mid, half, O = null) {
  // O: the outlines of the buildings they stand in for, worked out when the city was packed (tools/city/c6_marks.mjs). Without it they are found as the buildings come in (meet)
  const on = (x, y, m = 200) => Math.abs(x - mid[0]) < half + m && Math.abs(y - mid[1]) < half + m,
    L = LIST.map((s, i) => ({ ...s, O: (O && O[i]) || [] })).filter((s) => on(s.x, s.y)),
    T = TINT.filter((t) => on(...t[0][0]));
  return {
    outlines: () => L.map((s) => s.O),
    // light on the ground around a landmark at night, with no lamp post of its own
    glow: L.flatMap((s) => (s.glow || []).map(([x, y]) => [x - mid[0], y - mid[1]])),
    pins: [...L.filter((s) => s.n).map((s) => [s.n, s.x - mid[0], s.y - mid[1]]), ...PINS.filter((p) => on(p[1], p[2], -60)).map((p) => [p[0], p[1] - mid[0], p[2] - mid[1]])],
    // some bridges light themselves: no street lights inside them (lit: [half as wide, as far from its point])
    lit: (x, y) => L.some((s) => s.lit && Math.abs((x + mid[0] - s.x) * Math.sin(s.a) - (y + mid[1] - s.y) * Math.cos(s.a)) < s.lit[0] && Math.hypot(x + mid[0] - s.x, y + mid[1] - s.y) < s.lit[1]),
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
    // (one that stands just past the edge, where its building hasn't come in, waits until you are closer)
    marks: () => L.filter((s) => !s.own || on(s.x, s.y, 0) || s.own.every((_, i) => s.O[i])).map((s) => (buf) => { try { s.f(new Shop(buf, s.x - mid[0], s.y - mid[1], s.a || 0), s.O); } catch (e) { console.warn('landmark', s.n, e.message); } }), // prettier-ignore
  };
}

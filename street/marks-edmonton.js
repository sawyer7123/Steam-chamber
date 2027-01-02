// Edmonton's landmarks, where they really stand and as big as they really are. Shapes and colours are read off photos and the picture from the air,
// outlines come from the city's own map. Metres; x east and y north of the middle of the city (towns.js), turned into this map's own metres by sights().
import { CONC, DARK, FLAT, GLASS, GRID, LAMP, N, PANE, PLAIN, RED, ROOF, STEEL, TAU, TILE, TRIM, WHITE, ZINC, dim, grow, middle, hull, rect, rnd, sightsOf, toward, turn } from './marks-kit.js';

const BEACON = [255, 66, 44],
  GOLD = [236, 180, 44],
  GREEN = [28, 84, 56];

// ---------- over the river ----------
// a streetcar of the old city railway, u ahead
function streetcar(b, u, v, C) {
  const part = (u0, u1, v0, v1, w, c, st = TRIM) => b.box(u + u0, u + u1, v + v0, v + v1, -w, w, c, undefined, st);
  for (const k of [-3.4, 3.4]) part(k - 1.3, k + 1.3, 0.1, 0.75, 0.95, DARK);
  part(-6.9, 6.9, 0.7, 1.75, 1.3, C);
  part(-6.9, 6.9, 1.75, 2.8, 1.24, [238, 224, 186]);
  part(-7.1, 7.1, 2.8, 3, 1.36, dim(C, 0.86));
  part(-6.5, 6.5, 3, 3.3, 1.02, [92, 90, 88]);
  part(-5, 5, 3.3, 3.6, 0.52, [104, 102, 98]);
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) b.pane([[u - 6.3 + k * 1.6, v + 1.85, s * 1.27], [u - 5 + k * 1.6, v + 1.85, s * 1.27], [u - 5 + k * 1.6, v + 2.65, s * 1.27], [u - 6.3 + k * 1.6, v + 2.65, s * 1.27]], [u, v + 2, 0], 0.3 + k * 0.01); // prettier-ignore
  for (const s of [-1, 1]) b.pane([[u + s * 6.93, v + 1.8, -0.9], [u + s * 6.93, v + 1.8, 0.9], [u + s * 6.93, v + 2.65, 0.9], [u + s * 6.93, v + 2.65, -0.9]], [u, v + 2, 0], 0.3);
  b.box(u + 6.9, u + 7.05, v + 1.2, v + 1.5, -0.16, 0.16, [255, 244, 214], undefined, LAMP);
  b.bar([u - 0.6, v + 3.6, 0], [u - 5, v + 6.2, 0], 0.1, DARK);
}
function highLevel(b) {
  // the black bridge of 1913: cars inside the steel, the railway deck on top with a streetcar on it. u runs north along it
  const K = [66, 58, 54], // black paint and a hundred winters of rust
    L = 664,
    W = 5.9,
    T = 8.8, // how high the top deck is
    n = 60,
    g = L / n,
    bar = (p, q, t, c = K) => b.bar(p, q, t, c);
  b.box(-14, L + 18, T, T + 0.9, -6.9, 6.9, K, [96, 84, 72]);
  b.box(-14, L + 18, T + 0.9, T + 0.96, -1.6, 1.6, [104, 82, 62], undefined, TRIM); // ties
  for (const w of [-0.72, 0.72]) b.box(-14, L + 18, T + 0.96, T + 1.14, w - 0.08, w + 0.08, [168, 160, 150], undefined, TRIM);
  for (const s of [-1, 1]) {
    b.box(-14, L + 18, T + 2, T + 2.14, s * 6.8 - 0.07, s * 6.8 + 0.07, K, undefined, TRIM);
    for (let u = -14; u < L + 18; u += 5.6) b.box(u - 0.06, u + 0.06, T + 0.9, T + 2, s * 6.8 - 0.06, s * 6.8 + 0.06, K, undefined, TRIM);
    b.box(0, L, 0, 0.8, s * W - 0.35, s * W + 0.35, K);
    b.box(0, L, T - 0.9, T, s * W - 0.35, s * W + 0.35, K);
    for (let i = 0; i <= n; i++) {
      const u = i * g,
        river = u > 314 && u < 588;
      bar([u, 0.8, s * W], [u, T - 0.8, s * W], river ? 0.62 : 0.74);
      b.box(u - 0.08, u + 0.08, 1.2, T - 1.3, s * (W + 0.42) - 0.05, s * (W + 0.42) + 0.05, (i >> 2) % 2 ? [255, 138, 52] : [70, 132, 255], undefined, LAMP); // sixty thousand lights, in the Oilers' colours tonight
      if (i === n) break;
      if (river) bar(i % 2 ? [u, 0.6, s * W] : [u, T - 0.6, s * W], i % 2 ? [u + g, T - 0.6, s * W] : [u + g, 0.6, s * W], 0.58);
      else if (i % 3 === 0) (bar([u, 0.6, s * W], [u + g, T - 0.6, s * W], 0.34), bar([u, T - 0.6, s * W], [u + g, 0.6, s * W], 0.34)); // the towers over the valley
      else b.box(u, u + g, T - 2.1, T - 0.8, s * W - 0.22, s * W + 0.22, dim(K, 0.9)); // plate girders between them
    }
  }
  for (let i = 0; i < n; i += 2) bar([i * g, T - 0.3, -W], [(i + 1) * g, T - 0.3, W], 0.24);
  for (let u = 6; u < L; u += 33.2) {
    bar([u, T + 0.9, -2.6], [u, T + 7.2, -2.6], 0.2, [84, 80, 76]);
    bar([u, T + 6.8, -2.6], [u, T + 6.8, 0.1], 0.12, [84, 80, 76]);
  }
  b.box(0, L, T + 6.62, T + 6.68, -0.03, 0.03, [70, 70, 70], undefined, TRIM); // the wire
  // both ends stand on stone and come down to the street on a bank
  const bank = (P) =>
    P.slice(1).forEach((q, i) => {
      const p = P[i],
        w = 3;
      b.face([[p[0], p[1], p[2] - w], [q[0], q[1], q[2] - w], [q[0], q[1], q[2] + w], [p[0], p[1], p[2] + w]], [p[0], -40, p[2]], [150, 142, 126], FLAT);
      for (const s of [-1, 1]) {
        b.face([[p[0], 0, p[2] + s * w], [q[0], 0, q[2] + s * w], [q[0], q[1], q[2] + s * w], [p[0], p[1], p[2] + s * w]], [p[0], 2, p[2] - s * 40], CONC);
        b.bar([p[0], p[1] + 0.1, p[2] + s * 0.72], [q[0], q[1] + 0.1, q[2] + s * 0.72], 0.16, [168, 160, 150]);
      }
    });
  bank([[L + 18, T + 0.9, -1.4], [L + 44, 5.4, -2.4], [L + 74, 0.15, -5.4]]);
  bank([[-14, T + 0.9, 1], [-33, 6.9, 2], [-50, 4.2, 4.4], [-82, 0.15, 11.5]]);
  for (const u of [-14, L + 18]) b.box(u - 1.2, u + 1.2, 0, T + 1.2, -3.3, 3.3, dim(CONC, 0.95));
  streetcar(b, 436, T + 1.12, [140, 34, 40]);
}

// ---------- the Legislature ----------
function legislature(b, [O, D]) {
  const S = [198, 170, 128], // sandstone from the Glenbow quarry
    cap = dim(S, 1.14),
    bronze = (i) => dim([122, 90, 68], i % 3 ? 1 : 1.16);
  b.prism(grow(O, 0.5), 0, 3.2, dim(S, 0.86), PLAIN, dim(S, 0.9));
  b.prism(O, 3.2, 19.4, S, GRID, null);
  b.prism(grow(O, 0.35), 14.6, 15.2, cap, TRIM, cap);
  b.prism(grow(O, 0.9), 19.4, 20.4, cap, TRIM, dim(S, 1.02));
  b.prism(grow(O, 0.1), 20.4, 21.4, S, PLAIN, [176, 160, 132]);
  // the front door: a wide stair, six tall columns and a gable
  for (let i = 0; i < 8; i++) b.box(-13 + i * 0.3, 13 - i * 0.3, 0, 0.4 * (i + 1), -36 + i * 1.1, -23, dim(S, 1.06 - (i % 2) * 0.05));
  b.box(-12.4, 12.4, 3.2, 4, -27.4, -22.6, cap);
  for (let i = 0; i < 6; i++) b.spin([[1.15, 4], [1.15, 4.5], [0.95, 4.7], [0.82, 16.4], [1.2, 17.6]], 12, i % 2 ? S : dim(S, 1.04), PLAIN, [-10.6 + i * 4.24, -26]); // prettier-ignore
  b.box(-12.6, 12.6, 17.6, 20.4, -27.6, -22, cap);
  b.face([[-13.2, 20.4, -27.7], [13.2, 20.4, -27.7], [0, 25.8, -27.7]], [0, 21, 0], S);
  b.face([[-9.6, 21, -27.78], [9.6, 21, -27.78], [0, 24.8, -27.78]], [0, 21, 0], dim(S, 0.86));
  for (const s of [-1, 1]) b.face([[s * 13.4, 20.3, -28.1], [0, 26, -28.1], [0, 26, -8], [s * 13.4, 20.3, -8]], [0, 0, -18], dim(S, 1.06), FLAT);
  for (let i = 0; i < 5; i++) b.pane([[-9.3 + i * 4.24, 4.4, -22.7], [-7.7 + i * 4.24, 4.4, -22.7], [-7.7 + i * 4.24, 8.6, -22.7], [-9.3 + i * 4.24, 8.6, -22.7]], [0, 6, 0], 0.4 + i);
  // square shoulders, the drum with its tall windows, and the dome
  const E = [-15.4, 15.4, -15.4, 15.4];
  b.prism([[E[0], E[2]], [E[1], E[2]], [E[1], E[3]], [E[0], E[3]]], 19.4, 24.4, S, PLAIN, cap);
  b.prism(rect(0, 0, 14.6, 14.6), 24.4, 25.6, cap, TRIM, dim(S, 0.98));
  const drum = N(8, (i) => [Math.cos(((i + 0.5) / 8) * TAU) * 11.2, Math.sin(((i + 0.5) / 8) * TAU) * 11.2]);
  b.prism(drum, 25.6, 35.2, dim(S, 0.97), PLAIN, null);
  b.prism(grow(drum, 0.9), 35.2, 36.5, cap, TRIM, cap);
  drum.forEach((p, i) => {
    const q = drum[(i + 1) % 8],
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      f = b.sub(m[0], m[1], -Math.atan2(m[1], m[0]));
    f.pane([[0.12, 27.4, -1.5], [0.12, 27.4, 1.5], [0.12, 32, 1.5], [0.12, 33.2, 0.9], [0.12, 33.6, 0], [0.12, 33.2, -0.9], [0.12, 32, -1.5]], [-5, 30, 0], 0.7 + i);
    for (const w of [-3.5, 3.5]) f.spin([[0.62, 25.6], [0.5, 34.2], [0.8, 35.2]], 8, cap, PLAIN, [0.5, w]);
  });
  b.spin([[10.5, 36.5], [10.3, 38.6], [9.2, 41.6], [7.2, 44.2], [4.7, 46], [3, 46.7]], 24, bronze, STEEL);
  b.spin([[3.3, 46.7], [3.3, 47.6], [2.7, 47.7]], 16, cap);
  b.spin([[2.3, 47.7], [2.3, 52.6]], 16, (i) => (i % 2 ? S : [58, 48, 40]), TRIM);
  b.spin([[2.9, 52.6], [2.9, 53.4], [2.3, 54.6], [1.1, 55.9], [0.35, 56.5], [0.12, 58.4]], 12, bronze);
  b.spin([[0.5, 58.1], [0.5, 58.4], [0, 58.5]], 8, [255, 236, 190], LAMP);
  // the library behind: a low round roof of its own
  b.spin([[10.4, 20.4], [10.4, 23], [9.9, 23.2], [3, 26], [2.6, 27.4], [0, 28.4]], 24, (i, j) => (j < 2 ? S : dim([206, 200, 186], i % 2 ? 1 : 0.95)), PLAIN, [0, 37.5]);
  for (const u of [-56, 60]) b.spin([[6.4, 0], [6.4, 6.4], [5.6, 7.6], [0, 8.8]], 14, (i, j) => (j ? [214, 218, 214] : i % 2 ? [150, 170, 172] : [214, 212, 202]), TRIM, [u, 0]); // the round sunrooms at both ends
  for (const [u, C, D_] of [[-34, [34, 66, 148], GOLD], [34, RED, WHITE]]) {
    b.box(u - 0.1, u + 0.1, 21, 32, -14.1, -13.9, WHITE);
    b.box(u, u + 3.6, 29.8, 31.9, -14.04, -13.96, C, undefined, TRIM);
    b.box(u + 1.2, u + 2.4, 30.3, 31.4, -14.08, -13.92, D_, undefined, TRIM);
  }
  // the two long pools in front, where people wade in summer and skate in winter
  b.box(-16, 19, 0, 0.16, -140, -33, dim(CONC, 0.95), dim(CONC, 1.02));
  for (const [w0, w1] of [[-106, -46], [-134, -111]]) {
    b.box(-9, 12, 0.16, 0.6, w0, w1, dim(CONC, 1.08));
    b.box(-7.8, 10.8, 0.6, 0.63, w0 + 1.2, w1 - 1.2, [98, 166, 190], undefined, TRIM);
  }
  for (const [u, w, v] of [[1.5, -122, 6], ...N(6, (i) => [1.5, -98 + i * 9, 3])]) { b.spin([[0.3, 0.6], [0.16, v], [0, v + 0.4]], 6, [226, 240, 246], TRIM, [u, w]); N(5, (k) => b.tube(N(5, (i) => [u + Math.cos((k / 5) * TAU) * i * 0.5, v * (1 - (i / 4) ** 2 * 0.9) + 0.4, w + Math.sin((k / 5) * TAU) * i * 0.5]), 0.07, 3, [226, 240, 246], TRIM)); } // prettier-ignore
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { b.spin([[0.9, 0], [1.1, 0.9], [0, 0.95]], 8, dim(CONC, 1.05), PLAIN, [1.5 + s * 15, -40 - k * 13]); b.spin([[0.9, 0.9], [0.75, 1.6], [0, 1.9]], 7, k % 2 ? [204, 60, 88] : [238, 178, 52], TRIM, [1.5 + s * 15, -40 - k * 13]); } // prettier-ignore
}

// ---------- the Muttart Conservatory ----------
function muttart(b) {
  // four glass pyramids round a square of concrete, all turned on their corners
  const frame = [232, 236, 236],
    pyramid = (u, w, r, h, no) => {
      const p = b.sub(u, w),
        R = 7,
        lean = (v) => r * (1 - v / h),
        base = 1;
      p.box(-r - 0.5, r + 0.5, 0, base, -r - 0.5, r + 0.5, dim(CONC, 0.96));
      for (let f = 0; f < 4; f++) {
        const s = p.sub(0, 0, (f / 4) * TAU),
          at = (v, k) => [lean(v), base + v, k * lean(v)];
        for (let j = 0; j < R; j++) {
          const v0 = (j / R) * h * 0.84,
            v1 = ((j + 1) / R) * h * 0.84,
            m = Math.max(2, Math.round((lean(v0) * 2) / 3.2));
          for (let i = 0; i < m; i++) {
            const k0 = -1 + (2 * i) / m,
              k1 = -1 + (2 * (i + 1)) / m;
            s.pane([at(v0, k0), at(v0, k1), at(v1, k1), at(v1, k0)], [-2, h / 3, 0], rnd(no + f * 9 + j, i) * 7);
          }
          s.bar(at(v1, -1), at(v1, 1), 0.16, frame);
        }
        const m = Math.round((r * 2) / 3.2);
        for (let i = 1; i < m; i++) {
          const w0 = -r + (2 * r * i) / m, // straight up the slope until it meets the edge
            v = h * (1 - Math.abs(w0) / r);
          s.bar([r, base, w0], [lean(Math.min(v, h * 0.84)), base + Math.min(v, h * 0.84), w0], 0.14, frame);
        }
        s.face([at(h * 0.84, -1), at(h * 0.84, 1), at(h * 0.93, 1), at(h * 0.93, -1)], [-3, h / 2, 0], [156, 128, 96], TRIM); // the vents near the top
        s.face([at(h * 0.93, -1), at(h * 0.93, 1), [0, base + h, 0]], [-3, h / 2, 0], [92, 116, 128], TRIM);
        s.bar(at(0, 1), [0, base + h, 0], 0.34, frame);
        s.bar(at(0, -1), at(0, 1), 0.4, frame);
      }
    };
  pyramid(25.5, -25.5, 12.9, 18, 1);
  pyramid(-24.7, 24.7, 12.9, 18, 2);
  pyramid(-23.3, -23.3, 10.1, 14, 3);
  pyramid(23.3, 23.3, 10.1, 14, 4);
  b.prism(rect(0, 0, 16.5, 16.5), 0, 1.9, dim(CONC, 0.9), PLAIN, [176, 172, 162]);
  for (const s of [-1, 1]) for (const e of [0, 1]) b.box(...(e ? [-3, 3] : s > 0 ? [16, 19] : [-19, -16]), 0, 1.9, ...(e ? (s > 0 ? [16, 19] : [-19, -16]) : [-3, 3]), dim(CONC, 0.88), [176, 172, 162]); // prettier-ignore
  b.spin([[2.6, 1.9], [2.6, 2.9], [0, 4.2]], 8, [150, 176, 184], TRIM);
}

// ---------- where the Elks play ----------
function commonwealth(b) {
  // u runs north along the field, w east. Green seats and gold ones, mixed the way they really are
  const seat = (p, a, c) => (rnd(a * 3.1, c * 7.7) < p ? dim(GOLD, 0.92 + rnd(c, a) * 0.12) : dim(GREEN, 0.9 + rnd(c, a) * 0.35)),
    line = (u0, u1, w0, w1, c = WHITE, v = 0.42) => b.face([[u0, v, w0], [u1, v, w0], [u1, v, w1], [u0, v, w1]], [u0, -9, w0], c, TRIM),
    oval = (t, A, B, R) => {
      // a rectangle with round corners: t goes once round, 0 in the middle of the east side
      const a = t * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        k = 1 / (Math.abs(s / A) ** R + Math.abs(c / B) ** R) ** (1 / R);
      return [s * k, c * k];
    };
  b.box(-82, 82, 0.02, 0.34, -46, 46, [120, 74, 62], [132, 82, 68], TRIM);
  b.box(-78, 78, 0.34, 0.38, -37, 37, [52, 112, 62], undefined, TRIM);
  for (let u = -50; u < 50; u += 20) line(u, u + 10, -29.7, 29.7, [62, 126, 70], 0.4);
  for (const s of [-1, 1]) line(s > 0 ? 50.3 : -68.6, s > 0 ? 68.6 : -50.3, -29.7, 29.7, dim(GREEN, 1.1), 0.4);
  for (let u = -50; u < 51; u += 4.572) line(u - 0.09, u + 0.09, -29.7, 29.7);
  for (const w of [-29.8, 29.5]) line(-68.6, 68.6, w, w + 0.3);
  for (const u of [-68.6, -50.3, 50.3, 68.6]) line(u - 0.16, u + 0.16, -29.7, 29.7);
  N(28, (i) => b.face([0, 1].flatMap((e) => (e ? [8.2, 7.3] : [7.3, 8.2]).map((r) => [Math.cos(((i + e) / 28) * TAU) * r, 0.44, Math.sin(((i + e) / 28) * TAU) * r])), [0, -9, 0], GOLD, TRIM));
  for (const s of [-1, 1]) {
    b.bar([s * 50.3, 0, 0], [s * 50.3, 3, 0], 0.3, GOLD);
    b.bar([s * 50.3, 3, -2.8], [s * 50.3, 3, 2.8], 0.25, GOLD);
    for (const w of [-2.8, 2.8]) b.bar([s * 50.3, 3, w], [s * 50.3, 12, w], 0.2, GOLD);
  }
  // the lower bowl, all the way round
  const M = 72,
    low = [0, 0.1, 0.28, 0.5, 0.78, 0.9],
    ring = (t, k) => {
      const e = Math.cos(t * TAU) ** 2, // the ends are shallower than the sides
        [u, w] = oval(t, 85 + (16 + 6 * e) * k, 50 + 28 * k, 3.2);
      return [u, 1.6 + 9.4 * k, w];
    };
  for (let i = 0; i < M; i++)
    for (let j = 0; j < 6; j++)
      for (let c = 0; c < 2; c++) {
        const t0 = (i + c / 2) / M,
          t1 = (i + (c + 1) / 2 - (c ? 0.07 : 0)) / M;
        b.face([ring(t0, j / 6), ring(t1, j / 6), ring(t1, (j + 1) / 6), ring(t0, (j + 1) / 6)], [0, -200, 0], seat(low[j], i * 2 + c, j), FLAT);
        if (c) b.face([ring(t1, j / 6), ring((i + 1) / M, j / 6), ring((i + 1) / M, (j + 1) / 6), ring(t1, (j + 1) / 6)], [0, -200, 0], CONC, FLAT);
      }
  for (let i = 0; i < M; i++) {
    const p = ring(i / M, 0),
      q = ring((i + 1) / M, 0),
      P = ring(i / M, 1),
      Q = ring((i + 1) / M, 1);
    b.face([[p[0], 0, p[2]], [q[0], 0, q[2]], q, p], [p[0] * 2, 1, p[2] * 2], i % 4 ? GREEN : GOLD, TRIM);
    b.face([[P[0], 0, P[2]], [Q[0], 0, Q[2]], Q, P], [0, 5, 0], i % 2 ? dim(CONC, 0.9) : dim(CONC, 0.84));
  }
  // an upper deck on each side: ribs of concrete that lean out, green wall below, flags along the top
  const high = [0.94, 0.9, 0.84, 0.7, 0.42, 0.16, 0.05],
    G = 26;
  for (const s of [-1, 1]) {
    const at = (t, k, v) => {
      // t -1..1 along, k 0 at the front row, 1 at the back
      const a = Math.abs(t),
        u = t * (90 + 24 * k),
        w = 78.5 - 11 * a ** 2.6 + k * (41 - 16 * a ** 2.4);
      return [u, v ?? 12.4 + 13.2 * k, s * w];
    };
    for (let i = 0; i < G; i++) {
      const T = (c) => -1 + (2 * (i + c)) / G;
      for (let j = 0; j < 7; j++)
        for (let c = 0; c < 3; c++) {
          const a = T(c / 3),
            d = T((c + 1) / 3 - (c === 2 ? 0.05 : 0));
          b.face([at(a, j / 7), at(d, j / 7), at(d, (j + 1) / 7), at(a, (j + 1) / 7)], [0, -200, 0], seat(high[j], i * 3 + c + s * 50, j + 9), FLAT);
          if (c === 2) b.face([at(d, j / 7), at(T(1), j / 7), at(T(1), (j + 1) / 7), at(d, (j + 1) / 7)], [0, -200, 0], CONC, FLAT);
        }
      const A = T(0),
        B = T(1),
        o = [0, 14, 0],
        quad = (k0, v0, k1, v1, c, st, from = o) => b.face([at(A, k0, v0), at(B, k0, v0), at(B, k1, v1), at(A, k1, v1)], from, c, st);
      quad(0, 9.6, 0, 12.6, i % 3 ? GREEN : dim(GREEN, 1.3), TRIM, [0, 11, s * 300]); // the front of the deck
      quad(1.01, 23.4, 1.01, 27, [214, 206, 180], PLAIN);
      quad(1, 23.6, 0.7, 11.6, i % 2 ? [112, 108, 100] : [102, 98, 92], PLAIN); // underneath
      quad(0.7, 11.6, 0.78, 8.2, [206, 196, 166], PLAIN);
      quad(0.78, 8.2, 0.84, 0, GREEN, TRIM);
      b.bar(at(A, 1.02, 27.4), at(A, 0.69, 11), 1.1, [196, 186, 160]);
      b.bar(at(A, 0.69, 11.6), at(A, 0.88, 0), 1.1, [196, 186, 160]);
      b.bar(at(A, 1, 27), at(A, 1, 31.4), 0.12, WHITE);
      b.face([at(A, 1, 31.3), at(A + 0.017, 1, 31.3), at(A + 0.017, 1, 30.2), at(A, 1, 30.2)], [0, 30, 0], i % 2 ? GOLD : GREEN, TRIM);
    }
    for (const t of [-1, 1]) b.face([at(t, 0, 0), at(t, 0), at(t, 1, 27), at(t, 0.7, 11.6), at(t, 0.84, 0)], [0, 9, at(0, 0.5)[2]], dim(CONC, 0.8));
    // the lights: a steel frame the length of the stand
    const F = (t, v) => [t * 74, v, s * 113];
    for (let i = 0; i <= 10; i++) {
      const t = -1 + i / 5;
      b.bar([t * 74, 25, s * 110], F(t, 38), 0.5, [70, 72, 74]);
      if (i < 10) for (const [v0, v1] of [[38, 40], [40, 38]]) b.bar(F(t, v0), F(t + 0.2, v1), 0.24, [70, 72, 74]); // prettier-ignore
    }
    for (const v of [38, 40]) b.bar(F(-1, v), F(1, v), 0.45, [70, 72, 74]);
    for (let i = 0; i < 20; i++) b.box(-72 + i * 7.5, -69 + i * 7.5, 38.3, 39.7, s * 112.4 - 0.2, s * 112.4 + 0.2, [255, 250, 232], undefined, LAMP);
  }
  // the big board at the north end
  for (const w of [-14, 14]) b.bar([113, 0, w], [113, 14, w], 1, [70, 72, 74]);
  b.box(112, 115, 12, 26, -20, 20, [30, 40, 38]);
  b.box(111.86, 112, 13, 21.4, -18.6, 18.6, [34, 96, 66], undefined, LAMP);
  const board = b.sub(111.84, 0, Math.PI);
  board.text('EDMONTON', 0.08, 22.1, 0, 0.66, [255, 214, 92]);
  board.text('ELKS', 0.1, 14.6, 0, 1.2, [255, 214, 92]);
}

// ---------- Ice District ----------
function rogersPlace(b, [O]) {
  // a drop of polished steel that pours out over 104 Avenue. O starts at its south-west corner
  const skin = [150, 157, 166],
    X = (p) => [p[0] - 504, 183 - p[1]],
    heart = [-16, -32],
    spine = (p) => {
      const [x, y] = X(p);
      if (y > 166 || x < -506) return heart;
      const t = Math.max(0, Math.min(1, (176 - y) / 82));
      return [26 + 16 * t, 7 + 82 * t];
    },
    fall = (p) => {
      const t = Math.max(0, Math.min(1, (205 - X(p)[1]) / 130)) * (X(p)[0] > -512 ? 1 : 0.12); // how far down the tail
      return 1 - 0.42 * t * t * (3 - 2 * t);
    },
    S = O.map(spine),
    H = O.map(fall),
    ring = (k, v, flat) => O.map((p, i) => [p[0] + (S[i][0] - p[0]) * k, v * (flat ? 1 : H[i]), p[1] + (S[i][1] - p[1]) * k]),
    band = (A, B, col, st = STEEL) =>
      O.forEach((p, i) => {
        const j = (i + 1) % O.length,
          m = S[i];
        b.face([A[i], A[j], B[j], B[i]], [m[0], Math.min(A[i][1], B[i][1]) - 12, m[1]], typeof col === 'function' ? col(i) : col, st);
      });
  O.forEach((p, i) => {
    const [q, r] = [ring(0.05, 0), ring(0.05, 0)],
      j = (i + 1) % O.length;
    b.wall([q[i][0], q[i][2]], [r[j][0], r[j][2]], 0, 6.6, [150, 176, 168], GLASS, i * 3.1);
  });
  const shine = (k) => (i) => dim(skin, k + 0.07 * Math.sin(i * 1.3 + k * 20) + (rnd(i, k * 9) - 0.5) * 0.05),
    groove = [44, 48, 54],
    R = [[0, 6], [-0.012, 9], [-0.014, 15.6], [-0.006, 16.2], [-0.012, 16.3], [-0.01, 24], [0, 24.6], [-0.004, 24.7], [0.02, 30.4], [0.035, 30.9], [0.03, 31], [0.09, 35.4], [0.17, 37.6], [0.26, 38.6]]; // prettier-ignore
  for (let k = 0; k < R.length - 1; k++) {
    const dark = [3, 6, 9].includes(k);
    if (k === 10) {
      // a long window under the edge of the roof, on the side of the street
      const A = ring(...R[k]),
        B = ring(...R[k + 1]);
      O.forEach((p, i) => {
        const j = (i + 1) % O.length,
          [x, y] = X(p);
        const L = [A[i], A[j], B[j], B[i]],
          from = [S[i][0], 10, S[i][1]];
        if (y < 205 && x > -500) b.pane(L, from, rnd(i, 4) * 6);
        else b.face(L, from, shine(1.02)(i), STEEL);
      });
    } else band(ring(...R[k]), ring(...R[k + 1]), dark ? groove : shine(0.92 + k * 0.012), dark ? TRIM : STEEL);
  }
  const T = ring(...R[R.length - 1]);
  O.forEach((p, i) => {
    const j = (i + 1) % O.length,
      s = S[i],
      e = S[j];
    b.face([T[i], T[j], [e[0], 41.5 * fall(e), e[1]], ...(s === e ? [] : [[s[0], 41.5 * fall(s), s[1]]])], [0, -90, 0], [226, 228, 228], FLAT); // the white roof
  });
  for (const [u, w] of [[-60, -60], [-52, -22], [-30, -66], [4, -66], [22, -46], [16, -8], [-22, 4], [-44, 2]]) b.box(u - 1.6, u + 1.6, 38, 42.2, w - 1.6, w + 1.6, ZINC); // prettier-ignore
  const s = b.sub(-44, 31.9, -TAU / 4); // the name, over the avenue
  s.text('ROGERS PLACE', 1.5, 17.4, 2, 1.02, [232, 48, 40]);
  s.box(0.2, 1.2, 7.2, 13.4, -20, 22, [34, 38, 46]);
  s.box(1.2, 1.3, 7.6, 13, -19.4, 21.4, [22, 48, 110], undefined, LAMP);
  s.text('OILERS', 1.36, 8.2, 1, 0.82, [255, 122, 40]);
}
function stantec(b) {
  // the tallest tower between Toronto and Vancouver: white edges, two strips of balconies, a crown of glass
  const E = [[-10, 25.6], [10, 25.6], [10, -26.4], [-10.6, -26.4]]; // prettier-ignore
  for (const [u, w] of E) b.box(u - 0.5, u + 0.5, 0, 254.6, w - 0.5, w + 0.5, [232, 238, 242], undefined, TRIM);
  for (const s of [-1, 1]) {
    for (const w of [-9, 8]) {
      b.box(s > 0 ? 10 : -10.9, s > 0 ? 10.3 : -10.5, 128, 236, w - 2, w + 2, [38, 54, 72], undefined, TRIM);
      for (let v = 128; v < 236; v += 6.8) b.box(s > 0 ? 10 : -11.6, s > 0 ? 11 : -10.5, v, v + 0.5, w - 2.1, w + 2.1, [206, 214, 220], undefined, TRIM);
    }
    b.box(s > 0 ? 10 : -10.9, s > 0 ? 10.2 : -10.5, 240, 245, -26, 25.4, [30, 42, 58], undefined, TRIM);
  }
  for (const s of [-1, 1]) b.box(-10.2, 10, 240, 245, s > 0 ? 25.6 : -26.7, s > 0 ? 25.8 : -26.5, [30, 42, 58], undefined, TRIM);
  b.sub(10.1, 15).text('STANTEC', 0.25, 120, 0, 0.62, [246, 250, 252]);
  b.sub(0, 25.7, -TAU / 4).text('STANTEC', 0.25, 120, 0, 0.56, [246, 250, 252]);
  b.box(-4, 4, 250.8, 253.6, -14, 12, [150, 160, 168]);
  b.box(-0.35, 0.35, 253.6, 260, -0.35, 0.35, ZINC);
  b.box(-0.5, 0.5, 260, 261, -0.5, 0.5, BEACON, undefined, LAMP);
}
function icePlaza(b) {
  // where the whole city watches the playoffs: a round floor (ice in winter), strings of lights, a big screen. u east, w south
  b.box(-38, 30, 0, 0.1, -48, 62, [176, 170, 160], undefined, TILE);
  const at = (r, v, i, n) => [-8 + Math.cos((i / n) * TAU) * r, v, 27 + Math.sin((i / n) * TAU) * r * 1.24],
    ring = (r, v, c) => b.face(N(36, (i) => at(r, v, i, 36)), [-8, -9, 27], c, TRIM);
  ring(16.6, 0.14, [120, 124, 130]);
  ring(16, 0.18, [206, 222, 230]);
  ring(6.4, 0.2, [226, 236, 240]);
  for (let i = 0; i < 12; i++) {
    const [u, , w] = at(18, 0, i + 0.5, 12);
    b.bar([u, 0, w], [u, 8, w], 0.24, DARK);
    for (let k = 0; k < 9; k++) {
      const x = -8 + (u + 8) * (1 - k / 9),
        z = 27 + (w - 27) * (1 - k / 9),
        y = 8 - 2.2 * Math.sin((k / 9) * 1.5);
      b.box(x - 0.14, x + 0.14, y, y + 0.28, z - 0.14, z + 0.14, i % 2 ? [255, 236, 190] : [255, 214, 140], undefined, LAMP);
    }
  }
  // the big screen looks down the square
  const q = b.sub(-25, 0, -TAU / 4);
  for (const w of [-6, 6]) q.bar([-0.5, 0, w], [-0.5, 5, w], 0.5, DARK);
  q.box(-1, 0, 4.4, 12.4, -8, 8, [30, 34, 42]);
  q.box(0, 0.08, 4.8, 12, -7.6, 7.6, [24, 60, 140], undefined, LAMP);
  q.text('GO', 0.12, 8.8, 0, 0.52, [255, 255, 255]);
  q.text('OILERS', 0.12, 5.4, 0, 0.52, [255, 132, 48]);
  for (const [u, w, c] of [[-31, 10, RED], [-31, 22, [44, 110, 190]], [-31, 34, GOLD], [-31, 46, GREEN]]) { b.box(u - 2, u + 2, 0.1, 2.6, w - 3, w + 3, WHITE); b.hip([u - 2.6, u + 2.6, w - 3.6, w + 3.6], 2.6, [u - 0.4, u + 0.4, w - 2.4, w + 2.4], 4, c, TRIM, c); } // prettier-ignore
}
function commercePlace(b, [O]) {
  // the one with the green copper hat
  b.prism(O, 0, 113, [204, 194, 172], GRID, [150, 150, 146]);
  for (let v = 20; v < 113; v += 31) b.prism(grow(O, 0.3), v, v + 1.6, [176, 196, 190], TRIM, null);
  b.prism(grow(O, 0.9), 112.2, 114, [190, 182, 162], TRIM, [150, 150, 146]);
  const C = (i) => [[118, 156, 160], [134, 172, 176], [150, 190, 196], [126, 164, 168]][i];
  b.hip([-17.6, 17.6, -24.6, 24.6], 114, [-5.4, 5.4, -12, 12], 127.5, C, TILE, null);
  b.box(-5.4, 5.4, 122, 125, -12, 12, [86, 92, 96], [120, 124, 124]);
  b.box(-5.8, 5.8, 127, 128, -12.4, -11.8, [170, 200, 204]);
}
// ---------- the Art Gallery of Alberta ----------
function artGallery(b, [O]) {
  // dark zinc boxes, a hall of glass on the corner, and a ribbon of steel blown round it like the northern lights. u east, w south
  const box = [96, 100, 108],
    steel = (i) => dim([204, 206, 210], 1 - (i % 3) * 0.03);
  b.prism(O, 0, 14.5, box, TILE, [150, 152, 150]);
  b.box(-31.6, -21, 8.4, 20.5, -18.6, 1.5, dim(box, 0.92), [132, 134, 134], TILE); // the room that hangs over the sidewalk
  b.box(-31.7, -31.5, 13.6, 17.6, -12.4, -10, DARK, undefined, TRIM);
  b.box(-18, 16, 14.5, 19, -17, 0, dim(box, 1.06), [150, 152, 150], TILE);
  for (let i = 0; i < 2; i++) b.box(-14 + i * 15, -3 + i * 15, 19, 19.3, -12, -7, [210, 226, 234], undefined, TRIM);
  // the glass hall
  const A = [[-29, 2], [-27, 13], [-20, 21], [-9, 24], [0, 23]], // prettier-ignore
    B = [[-24, 3], [-21, 10], [-16, 14], [-9, 15.5], [-2, 15]]; // prettier-ignore
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++)
      for (let c = 0; c < 2; c++) {
        const q = (e, k) => {
          const u = (i + (c + e) / 2) - i,
            p = [A[i][0] + (A[i + 1][0] - A[i][0]) * u, A[i][1] + (A[i + 1][1] - A[i][1]) * u],
            t = [B[i][0] + (B[i + 1][0] - B[i][0]) * u, B[i][1] + (B[i + 1][1] - B[i][1]) * u];
          return [p[0] + (t[0] - p[0]) * k, k * 21, p[1] + (t[1] - p[1]) * k];
        };
        b.pane([q(0, j / 5), q(1, j / 5), q(1, (j + 1) / 5), q(0, (j + 1) / 5)], [-5, 4, -4], rnd(i * 3 + c, j) * 8);
        b.bar(q(0, j / 5), q(0, (j + 1) / 5), 0.2, [66, 70, 76]);
        b.bar(q(0, (j + 1) / 5), q(1, (j + 1) / 5), 0.18, [66, 70, 76]);
      }
  b.lid(B, 21, [120, 140, 150]);
  // the ribbon: low across the front, then over the top of the hall
  const sweep = (P, W) => b.sheet(P.map(([u, v, w], i) => [u, v - W[i], w]), P.map(([u, v, w], i) => [u + 0.6, v + W[i], w - 0.8]), steel, STEEL, [132, 130, 130]); // prettier-ignore
  sweep([[-29, 10, -3], [-32, 11.4, 3], [-31.6, 11.8, 10], [-27, 12.4, 17], [-20, 13.8, 23.4], [-13, 15, 26.6], [-7, 14.6, 27.4], [-2, 12.4, 27], [3, 11, 25.6], [8, 12.6, 24.4], [13, 15.4, 24.4]], [3.4, 3.2, 2.8, 2.7, 2.6, 2.4, 2.6, 4.2, 6.4, 3.4, 0.4]); // prettier-ignore
  sweep([[-16, 21, 15], [-22, 20.6, 15], [-27, 21, 11], [-29, 21.8, 4], [-27, 22.6, -2], [-22, 23, -5], [-16, 23, -4], [-11, 22.8, 1], [-8, 22.6, 7], [-3, 22.4, 11], [3, 21.6, 11], [9, 20, 8], [15, 18, 6]], [2.2, 2.7, 3, 3, 2.7, 2.4, 2.2, 2.4, 2.6, 2.6, 2.4, 2, 1]); // prettier-ignore
  sweep([[-15, 24, -2], [-10, 27.4, 2], [-5, 28.4, 4], [0, 26.4, 5], [6, 23, 5.4], [12, 20.6, 6]], [0.6, 2, 2.8, 2.8, 2.2, 0.6]); // prettier-ignore
  for (let i = 0; i < 5; i++) b.box(-24 + i, -2 - i * 0.4, 0, 0.9 - i * 0.18, 22, 27 + i * 0.7, dim(CONC, 1.05 - (i % 2) * 0.06)); // the steps
}

// ---------- City Hall ----------
// glass in diamonds on one side of a pyramid: A on top, P and Q at its foot
function diamonds(b, A, P, Q, n, from, no, frame, t = 0.24) {
  const at = (i, j) => [0, 1, 2].map((e) => A[e] + ((P[e] - A[e]) * i + (Q[e] - A[e]) * j) / n);
  for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) b.pane(i + j < n - 1 ? [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] : [at(i, j), at(i + 1, j), at(i, j + 1)], from, rnd(no + i, j) * 8);
  for (let k = 0; k < n; k++) {
    b.bar(at(k, 0), at(k, n - k), k ? t : t * 2, frame);
    b.bar(at(0, k), at(n - k, k), k ? t : t * 2, frame);
  }
  b.bar(at(n, 0), at(0, n), t * 2, frame);
}
function pyramidOf(b, B, v, A, n, no, frame) {
  B.forEach((p, i) => diamonds(b, A, [p[0], v, p[1]], [B[(i + 1) % 4][0], v, B[(i + 1) % 4][1]], n, [A[0], v + 2, (B[0][1] + B[2][1]) / 2], no + i * 20, frame));
}
function cityHall(b, [O]) {
  // two pyramids of glass back to back on a house of sandstone, the pool in front of it, and a bell tower. w runs south to Churchill Square
  const S = [206, 190, 156],
    granite = [146, 62, 52],
    frame = [184, 200, 208],
    main = O.filter((p) => p[1] < 26.2),
    link = O.filter((p) => p[1] > 26.2);
  b.prism(main, 0, 12.4, S, GRID, [172, 172, 168]);
  b.prism(grow(main, 0.25), 11.7, 12.9, dim(S, 1.06), TRIM, null);
  b.prism(link, 0, 4.8, [176, 186, 188], GLASS, [150, 154, 154]);
  pyramidOf(b, [[-18.5, 21.5], [17.2, 21.5], [17.2, -23.8], [-18.5, -24.4]], 12.4, [-0.6, 43, 17.6], 10, 1, frame); // prettier-ignore
  pyramidOf(b, [[-14.5, -29], [11, -29], [11.3, -53.4], [-14.5, -54]], 12.4, [-1.6, 29, -48.6], 7, 200, frame); // prettier-ignore
  // the front: a long wall of stone on six red granite piers, all glass behind them
  b.box(-43.6, 38.8, 11.4, 15, 26.9, 28.8, S, dim(S, 1.08));
  for (const [a, c] of [[-43.6, -24], [22.8, 38.8]]) b.box(a, c, 0, 11.4, 27, 28.4, dim(S, 0.97)); // prettier-ignore
  for (let i = 0; i < 6; i++) b.box(-20.6 + i * 7.6, -18.6 + i * 7.6, 0, 13.6, 27.6, 30, i % 2 ? granite : dim(granite, 1.08));
  for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) b.pane([[-24 + i * 2.92, j * 3.8, 27.4], [-21.3 + i * 2.92, j * 3.8, 27.4], [-21.3 + i * 2.92, j * 3.8 + 3.5, 27.4], [-24 + i * 2.92, j * 3.8 + 3.5, 27.4]], [0, 5, 0], rnd(i, j + 40) * 8); // prettier-ignore
  for (const u of [-9.2, 6]) b.box(u - 1.4, u + 1.4, 6.4, 10.6, 28.9, 29, [150, 40, 72], undefined, TRIM); // banners
  const pave = (u0, u1, w0, w1, k = 1) => b.box(u0, u1, 0, 0.1, w0, w1, dim([176, 168, 156], k), undefined, TILE);
  pave(-24, 36, 30, 47.9);
  pave(-15, -12, 47.9, 103);
  pave(11.2, 15, 47.9, 103);
  for (const u of [-14, -2, 10]) { b.bar([u, 0, 37], [u, 3, 37], 0.14, WHITE); b.spin([[2.3, 2.6], [0.1, 3.5]], 8, (i) => (i % 2 ? RED : dim(RED, 1.15)), TRIM, [u, 37]); } // prettier-ignore
  // the pool: a wading pool in summer, a rink in winter
  b.box(-12, 11.2, 0.02, 0.4, 48, 99, [176, 166, 152], [188, 178, 164]);
  b.box(-10.3, 9.5, 0.4, 0.44, 50, 97, [96, 176, 208], undefined, TRIM);
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) b.tube(N(6, (i) => [s * (9 - i * 1.5), 0.4 + 3.6 * (1 - ((i - 2.5) / 2.5) ** 2), 56 + k * 5.6]), 0.11, 4, [224, 240, 248], TRIM); // prettier-ignore
  // the Friendship Tower, with its bells and clocks
  const t = b.sub(-29, 81.8);
  t.box(-2.8, 2.8, 0, 38, -2.8, 2.8, S);
  for (let f = 0; f < 4; f++) {
    const s = t.sub(0, 0, (f / 4) * TAU);
    s.box(2.8, 2.9, 3, 36, -0.8, 0.8, [76, 96, 108], undefined, TRIM);
    for (const w of [-2.3, 2.3]) s.bar([2.3, 38, w], [2.3, 47, w], 0.9, dim(S, 0.94));
    s.face([[2.95, 42.4, -2], [2.95, 42.4, 2], [2.95, 46.4, 2], [2.95, 46.4, -2]], [0, 44, 0], [250, 246, 226], LAMP);
    s.box(2.96, 3.06, 44.3, 46, -0.12, 0.12, DARK, undefined, TRIM);
    s.box(2.96, 3.06, 44.3, 44.54, -0.1, 1.2, DARK, undefined, TRIM);
  }
  for (const v of [39, 41]) for (const s of [-1, 1]) t.spin([[0.75, v], [0.6, v + 0.7], [0.2, v + 1]], 8, [150, 112, 58], TRIM, [s, 0]); // prettier-ignore
  t.box(-3, 3, 46.8, 47.8, -3, 3, dim(S, 1.08));
  t.hip([-2.9, 2.9, -2.9, 2.9], 47.8, [0, 0.01, 0, 0.01], 53, [150, 184, 198], TRIM, null);
}

function churchillSquare(b) {
  // the city's front room: pale stone with brown bands, umbrellas, a stage. u east, w south
  const P = [214, 205, 190];
  b.box(-13, 25, 0, 0.12, -40, 44, P, undefined, TILE);
  for (let i = 0; i < 7; i++) b.face([[-13, 0.14, -33 + i * 12.4], [25, 0.14, -29.6 + i * 12.4], [25, 0.14, -28.7 + i * 12.4], [-13, 0.14, -32.1 + i * 12.4]], [0, -9, 0], [150, 118, 98], TRIM);
  for (const [u, w] of [[10.5, -33], [8.5, -16.5], [7, -1.5], [-4, 9], [16, 12]]) { b.bar([u, 0, w], [u, 3.1, w], 0.16, WHITE); b.spin([[2.6, 2.7], [0.1, 3.8]], 8, (i) => (i % 2 ? RED : dim(RED, 1.18)), TRIM, [u, w]); for (const a of [0, 2.1, 4.2]) b.box(u + Math.cos(a) * 1.5 - 0.3, u + Math.cos(a) * 1.5 + 0.3, 0.1, 0.55, w + Math.sin(a) * 1.5 - 0.3, w + Math.sin(a) * 1.5 + 0.3, [150, 112, 76]); } // prettier-ignore
  for (const [u, w, l] of [[6, -12, 10], [3, 14, 10], [14, 26, 8]]) b.box(u, u + l, 0.1, 0.6, w - 0.5, w + 0.5, [92, 74, 60]);
  // the stage and the way down to the trains
  b.box(-26, -14, 0, 0.9, 10, 34, [196, 178, 150], [206, 190, 164]);
  for (const [u, w] of [[-25, 11], [-15, 11], [-25, 33], [-15, 33]]) b.bar([u, 0.9, w], [u, 6, w], 0.35, WHITE);
  b.hip([-27, -13, 9, 35], 6, [-22, -18, 16, 28], 9, (i) => (i % 2 ? [226, 230, 230] : [240, 242, 240]), TRIM, WHITE);
  for (const [u0, u1] of [[-4, 18], [20, 40]]) { b.box(u0, u1, 0, 3.4, 42, 52, [140, 168, 176], undefined, GLASS); b.box(u0 - 0.8, u1 + 0.8, 3.4, 3.9, 41, 53, [150, 172, 176], [132, 158, 164], TRIM); } // prettier-ignore
  b.sub(8, 53.1, -TAU / 4).text('LRT', 0.1, 1, 0, 0.44, [255, 255, 255]);
}

// ---------- the Hotel Macdonald ----------
function macdonald(b, [F, A, E, M, S, T]) {
  // a castle of Indiana limestone under steep copper roofs, 1915. u east, w south; the door looks north-west
  const L = [214, 194, 152],
    trim = dim(L, 1.1),
    C = [88, 118, 102],
    copper = (i) => dim(C, 0.9 + (i % 3) * 0.08),
    dormer = (p, q, v, tall, out) => {
      // little gabled windows along the foot of a roof
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = Math.floor(l / 5.4),
        a = -Math.atan2((-(q[0] - p[0]) / l) * out, ((q[1] - p[1]) / l) * out);
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n,
          d = b.sub(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, a),
          h = i === (n >> 1) && tall ? 4.4 : 2.4;
        d.box(-2.6, 0.4, v, v + h, -1.05, 1.05, h > 3 ? L : dim(C, 0.9));
        d.pane([[0.46, v + 0.5, -0.7], [0.46, v + 0.5, 0.7], [0.46, v + h - 0.3, 0.7], [0.46, v + h - 0.3, -0.7]], [-3, v, 0], rnd(k * 31, l) * 6);
        d.face([[0.45, v + h, -1.3], [0.45, v + h, 1.3], [0.45, v + h + 1.9, 0]], [-3, v, 0], h > 3 ? trim : dim(C, 1.05), TRIM);
        for (const s of [-1, 1]) d.face([[0.6, v + h - 0.1, s * 1.45], [0.6, v + h + 2, 0], [-3.4, v + h + 2, 0], [-3.4, v + h - 0.1, s * 1.45]], [-1, v - 3, 0], copper(i), TRIM);
      }
    },
    wing = (O, eave, ridge, k) => {
      const H = hull(O),
        m = middle(H),
        R = toward(H, m, k),
        t = turn(H);
      b.prism(O, 0, eave, L, GRID, null);
      b.prism(grow(H, 0.2), 8.2, 8.8, trim, TRIM, null);
      b.prism(grow(H, 0.25), eave - 4.2, eave - 3.7, trim, TRIM, null);
      b.prism(grow(H, 0.75), eave - 0.2, eave + 0.7, trim, TRIM, dim(C, 0.7));
      b.skirt(grow(H, 0.5), eave + 0.7, R, ridge, copper, TILE);
      b.lid(R, ridge, dim(C, 0.78));
      b.prism(R, ridge, ridge + 0.5, dim(C, 1.1), TRIM, null);
      H.forEach((p, i) => dormer(p, H[(i + 1) % H.length], eave + 0.7, true, t));
      for (const q of [0, 1]) {
        const c = [m[0] + (R[q * 2 % R.length][0] - m[0]) * 0.6, m[1] + (R[(q * 2) % R.length][1] - m[1]) * 0.6];
        b.box(c[0] - 1.1, c[0] + 1.1, ridge - 3, ridge + 3.2, c[1] - 0.8, c[1] + 0.8, L, trim);
      }
    },
    turret = (u, w, r, v0, v1, tip) => {
      b.spin([[r * 0.4, v0 - 2.4], [r, v0], [r, v1], [r + 0.4, v1 + 0.3]], 12, L, PLAIN, [u, w]);
      b.spin([[r + 0.5, v1 + 0.3], [r * 0.52, v1 + (tip - v1) * 0.5], [0, tip]], 12, copper, TILE, [u, w]);
      for (let i = 0; i < 6; i++) b.sub(u, w, (i / 6) * TAU).pane([[r + 0.05, v1 - 2.6, -0.35], [r + 0.05, v1 - 2.6, 0.35], [r + 0.05, v1 - 0.8, 0.35], [r + 0.05, v1 - 0.8, -0.35]], [0, v1, 0], i);
      b.bar([u, tip - 0.3, w], [u, tip + 2.4, w], 0.16, dim(C, 0.8));
    };
  b.prism(F, 0, 7.6, L, PLAIN, [176, 168, 148]);
  b.prism(grow(F, 0.2), 6.9, 7.7, trim, TRIM, null);
  F.forEach((p, i) => {
    // tall round-topped windows along the ground floor and a rail of stone over them
    const q = F[(i + 1) % F.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      t = turn(F),
      n = Math.floor(l / 4.4);
    if (!n) return;
    const a = -Math.atan2((-(q[0] - p[0]) / l) * t, ((q[1] - p[1]) / l) * t);
    for (let k = 0; k < n; k++) {
      const d = b.sub(p[0] + ((q[0] - p[0]) * (k + 0.5)) / n, p[1] + ((q[1] - p[1]) * (k + 0.5)) / n, a);
      d.pane([[0.08, 0.9, -1.2], [0.08, 0.9, 1.2], [0.08, 4.4, 1.2], [0.08, 5.3, 0.8], [0.08, 5.7, 0], [0.08, 5.3, -0.8], [0.08, 4.4, -1.2]], [-4, 2, 0], rnd(i, k) * 9);
      for (const w of [-1.7, 1.7]) d.box(-0.2, 0.3, 0, 6.9, w - 0.28, w + 0.28, trim);
      for (let j = 0; j < 4; j++) d.box(-0.3, 0, 7.7, 8.6, -1.9 + j * 1.1, -1.6 + j * 1.1, trim, undefined, TRIM);
      d.box(-0.35, 0.1, 8.6, 8.8, -l / n / 2, l / n / 2, trim, undefined, TRIM);
    }
  });
  wing(A, 27, 38.4, 0.55);
  wing(E, 28, 40.6, 0.6);
  wing(S, 27, 38, 0.55);
  wing(T, 29, 41.6, 0.66);
  // the middle, with its great gable over the door
  const H = hull(M),
    m = middle(H);
  b.prism(M, 0, 33, L, GRID, null);
  b.prism(grow(H, 0.7), 32.6, 33.6, trim, TRIM, dim(C, 0.7));
  b.skirt(grow(H, 0.5), 33.6, toward(H, m, 0.68), 45.6, copper, TILE);
  b.lid(toward(H, m, 0.68), 45.6, dim(C, 0.8));
  const g = b.sub(-13, -7, 2.43); // u looks out over the door
  g.box(-5, 1.6, 27, 36, -5.6, 5.6, L, L, GRID);
  g.face([[1.7, 36, -6], [1.7, 36, 6], [1.7, 47.6, 0]], [-4, 30, 0], dim(L, 1.04));
  for (const s of [-1, 1]) g.face([[2, 35.8, s * 6.3], [2, 48, 0], [-9, 48, 0], [-9, 35.8, s * 6.3]], [-2, 20, 0], copper(1), TILE);
  for (const [w, v, h] of [[-2.6, 36.4, 2.4], [0, 36.4, 2.8], [2.6, 36.4, 2.4], [0, 40.6, 2.2]]) g.pane([[1.78, v, w - 0.7], [1.78, v, w + 0.7], [1.78, v + h, w + 0.7], [1.78, v + h, w - 0.7]], [-4, 30, 0], w + v); // prettier-ignore
  g.box(1.6, 3, 26.6, 27.4, -6, 6, trim);
  g.bar([-4, 48, 0], [-4, 54, 0], 0.18, WHITE);
  g.face([[-4, 53.8, 0.02], [-7.4, 53.6, 0.02], [-7.4, 51.8, 0.02], [-4, 52, 0.02]], [-5, 53, 9], RED, TRIM);
  g.face([[-4, 53.8, -0.02], [-7.4, 53.6, -0.02], [-7.4, 51.8, -0.02], [-4, 52, -0.02]], [-5, 53, -9], RED, TRIM);
  g.box(6, 14, 4.4, 5, -5, 5, [40, 44, 48]); // the awning
  g.text('MACDONALD', 14.1, 4.5, 0, 0.26, [255, 226, 160]);
  turret(-22.4, 31.6, 2, 24, 31, 42.5);
  turret(29.4, 0.4, 1.9, 24, 31.5, 42);
}

// ---------- the Convention Centre ----------
function conventionCentre(b, [, A, B]) {
  // a hall of glass that starts at Jasper Avenue and steps down the riverbank. u runs down the hill
  const frame = [206, 212, 214],
    K = 13,
    top = (i) => [15.4, 16, 16, 15, 15, 12.6, 12.6, 10.2, 10.2, 7.8, 7.8, 5.4, 5.4, 4][i],
    half = 12.6;
  for (let i = 0; i < K; i++) {
    const u0 = -30.7 + (61.4 * i) / K,
      u1 = -30.7 + (61.4 * (i + 1)) / K,
      h = top(i),
      e = h * 0.56,
      r = half - (h - e) * 1.05;
    for (const s of [-1, 1]) {
      for (const [u, x] of [[u0, (u0 + u1) / 2], [(u0 + u1) / 2, u1]]) {
        b.pane([[u, 0.4, s * half], [x, 0.4, s * half], [x, e, s * half], [u, e, s * half]], [0, 2, 0], rnd(u, s) * 9);
        b.pane([[u, e, s * half], [x, e, s * half], [x, h, s * r], [u, h, s * r]], [0, 0, 0], rnd(u, s + 4) * 9);
      }
      b.bar([u0, 0, s * half], [u0, e, s * half], 0.3, frame);
      b.bar([u0, e, s * half], [u0, h, s * r], 0.3, frame);
      b.bar([u0, e, s * half], [u1, e, s * half], 0.24, frame);
      b.bar([u0, h, s * r], [u1, h, s * r], 0.3, frame);
    }
    for (let k = 0; k < 4; k++) b.pane([[u0, h, -r + (r * k) / 2], [u1, h, -r + (r * k) / 2], [u1, h, -r + (r * (k + 1)) / 2], [u0, h, -r + (r * (k + 1)) / 2]], [0, -9, 0], rnd(i, k + 9) * 9);
    b.bar([u0, h, -r], [u0, h, r], 0.3, frame);
    const end = (u, H, o) => {
      // the end of a step
      const E = H * 0.56,
        R = half - (H - E) * 1.05;
      b.pane([[u, 0.4, -half], [u, 0.4, half], [u, E, half], [u, H, R], [u, H, -R], [u, E, -half]], [u - o * 9, 2, 0], rnd(u, 3) * 9);
      for (const w of [-half, -R, 0, R, half]) b.bar([u, 0.4, w], [u, Math.abs(w) < half ? H : E, w], 0.26, frame);
      b.bar([u, E, -half], [u, E, half], 0.26, frame);
    };
    if (!i) end(u0, h, -1);
    if (i === K - 1 || top(i + 1) < h) end(u1, h, 1);
  }
  // the halls lie in the bank, with gardens on their roofs
  for (const [O, v] of [[B, 4.8], [A, 12.6]]) { // prettier-ignore
    b.prism(O, 0, v, dim(CONC, 0.9), PLAIN, dim(CONC, 1.02));
    b.prism(grow(O, 0.35), v - 1.6, v + 0.5, dim(CONC, 1.04), TRIM, null);
    b.lid(grow(O, -3.2), v + 0.34, [96, 128, 66]);
    b.prism(grow(O, -3), v, v + 0.5, dim(CONC, 0.96), TRIM, null);
  }
  // the door on the avenue
  b.box(-45, -29, 5.2, 6.2, -15, 15, [70, 76, 82], [96, 100, 104]);
  b.box(-45.1, -45, 5, 7.2, -14, 14, [34, 62, 150], undefined, LAMP);
  b.sub(-45.15, 0, Math.PI).text('CONVENTION CENTRE', 0.04, 5.4, 0, 0.3, [250, 250, 250]);
  for (const w of [-14, -7, 0, 7, 14]) b.bar([-44, 0, w], [-44, 5.2, w], 0.4, DARK);
  for (const [w, c] of [[-20, RED], [-23, [34, 66, 148]], [20, GOLD], [23, WHITE]]) { b.bar([-42, 0, w], [-42, 11, w], 0.16, WHITE); b.box(-42, -39.4, 9.2, 10.9, w - 0.03, w + 0.03, c, undefined, TRIM); } // prettier-ignore
}

// ---------- the Butterdome ----------
function butterdome(b, [O]) {
  // the university's field house, and yes, it really is that yellow
  const Y = (k = 1) => dim([246, 184, 30], k),
    top = 18.4,
    R = 4.6,
    curve = N(6, (i) => [R - Math.sin((i / 5) * (TAU / 4)) * R, top - R + Math.sin((i / 5) * (TAU / 4)) * R, R - Math.cos((i / 5) * (TAU / 4)) * R]); // [-, height, how far back from the face]
  b.prism(O, 0, 3, [176, 168, 150], PLAIN, null);
  b.prism(O, 3, 7.4, Y(0.97), TRIM, [168, 164, 154]);
  b.prism(grow(O, 0.1), 6.6, 7.6, Y(0.94), TRIM, null);
  const [u0, u1, n, s] = [-43, 43, -41.2, 40.3]; // the big box
  b.box(u0, u1, 7.4, top - 0.1, n + R, s - R, [186, 178, 158], [186, 178, 156], FLAT);
  for (const [w, o, bays] of [[s, 1, 5], [n, -1, 1]]) {
    const g = (u1 - u0) / bays;
    for (let i = 0; i < bays; i++) {
      const a = u0 + i * g,
        d = a + g - (bays > 1 ? 3.2 : 0),
        m = Math.round((d - a) / 3.4);
      for (let k = 0; k < m; k++) {
        const x0 = a + ((d - a) * k) / m,
          x1 = a + ((d - a) * (k + 1)) / m,
          sh = 0.97 + ((i * 5 + k) % 3) * 0.03;
        for (const [v0, v1] of [[0, 3.4], [3.4, 6.9], [6.9, 10.4], [10.4, top - R]]) b.face([[x0, v0, w], [x1, v0, w], [x1, v1 - 0.12, w], [x0, v1 - 0.12, w]], [x0, 5, w - o * 9], Y(sh * (v0 > 9 ? 1 : 0.97)), TRIM); // prettier-ignore
        for (let c = 0; c < 5; c++) b.face([[x0, curve[c][1], w - o * curve[c][2]], [x1, curve[c][1], w - o * curve[c][2]], [x1, curve[c + 1][1], w - o * curve[c + 1][2]], [x0, curve[c + 1][1], w - o * curve[c + 1][2]]], [x0, 5, w - o * 12], Y(sh + c * 0.012), TRIM); // prettier-ignore
      }
      for (let v = 3.4; v < 14; v += 3.5) b.box(a, d, v - 0.12, v, w - 0.05, w + 0.02, Y(0.72), undefined, TRIM);
      for (const u of [a, d]) b.face([[u, 0, w], [u, top - R, w], ...curve.slice(1).map((q) => [u, q[1], w - o * q[2]]), [u, 0, w - o * R]], [(a + d) / 2, 5, w], Y(0.84), TRIM);
      if (bays > 1) {
        b.box(d, a + g, 0, top - 3, w - o * 2.6 - 0.1, w - o * 2.6 + 0.1, Y(0.86), undefined, TRIM);
        b.pane([[d, top - 3, w - o * 2.5], [a + g, top - 3, w - o * 2.5], [a + g, top - 0.2, w - o * 2.8], [d, top - 0.2, w - o * 2.8]], [a, 5, w - o * 9], i + 2.2);
      }
    }
  }
  for (const [u, o] of [[u1, 1], [u0, -1]]) {
    for (let k = 0; k < 22; k++) for (const [v0, v1] of [[7.5, 11], [11, 14.6], [14.6, top]]) b.face([[u, v0, n + 3 + k * 3.4], [u, v0, n + 6.3 + k * 3.4], [u, v1 - 0.1, n + 6.3 + k * 3.4], [u, v1 - 0.1, n + 3 + k * 3.4]], [u - o * 9, 9, 0], Y(0.96 + (k % 3) * 0.025), TRIM); // prettier-ignore
    b.box(u - 0.5, u + 0.06, top - 0.4, top + 0.5, n + 1.2, s - 1.2, Y(), undefined, TRIM);
  }
  for (let i = 0; i < 6; i++) b.box(-36 + i * 13, -33 + i * 13, top - 0.1, top + 1.4, -20 + (i % 3) * 16, -17.6 + (i % 3) * 16, ZINC);
}

// ---------- the old home of the Oilers ----------
function coliseum(b) {
  const C = [188, 182, 168],
    n = 40;
  b.spin([[62.6, 0], [62.6, 4.6]], n, (i) => (i % 2 ? [112, 126, 134] : [96, 110, 118]), TRIM);
  b.spin([[61.5, 4.6], [64.5, 7], [64.5, 17.4], [60.4, 17.4], [60.4, 15.6], [54.6, 15.6]], n * 2, (i, j) => dim(j > 2 ? [104, 106, 106] : C, 1 - (i % 2) * 0.05), PLAIN);
  for (let i = 0; i < n; i++) b.sub(0, 0, ((i + 0.5) / n) * TAU).box(61, 66, 0, 18.4, -0.7, 0.7, dim(C, 1.05), dim(C, 1.1)); // ribs, like the teeth of a gear
  b.spin([[54.8, 14], [54.8, 21.4], [55.4, 21.5], [55.4, 22.4]], n * 2, dim(C, 0.94), PLAIN);
  b.spin([[55.4, 22.4], [40, 24], [20, 25.2], [0, 25.8]], n, (i) => (i % 2 ? [240, 240, 236] : [232, 233, 230]), FLAT);
  for (const [u, w] of [[-27, -14], [-35, -5], [19, -30], [13, -36], [31, 10], [25, 20], [-22, 19], [-12, 27]]) b.box(u - 1.6, u + 1.6, 22.4, 25.9, w - 1.6, w + 1.6, ZINC); // prettier-ignore
  [...'COLISEUM'].forEach((c, i) => b.sub(0, 0, -TAU / 4 + (i - 3.5) * 0.082).text(c, 66.3, 8.6, 0, 1.3, [255, 196, 84])); // round the drum, letter by letter
}

// ---------- TELUS World of Science ----------
function science(b, [O]) {
  // a white drum with a dark eye, a fan of white petals behind it, and a wing like a folded paper plane. u east, w south
  const W = [238, 240, 238],
    P = (x, y) => [x + 4871, 1768 - y],
    wing = [[-4970, 1801], [-4976, 1792], [-4973, 1780], [-4957, 1748], [-4940, 1762], [-4904, 1776], [-4900, 1802], [-4908, 1814], [-4928, 1833], [-4936, 1827]].map((q) => P(...q)), // prettier-ignore
    hall = [[-4928, 1833], [-4908, 1814], [-4893, 1825], [-4851, 1854], [-4866, 1876], [-4905, 1848], [-4928, 1839]].map((q) => P(...q)); // prettier-ignore
  b.prism(O, 0, 4.4, [150, 168, 176], GLASS, [176, 180, 180]);
  b.prism(hall, 0, 10, [196, 200, 200], STEEL, [206, 208, 206]);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) b.sub(-2, -82, -0.58).box(-16 + i * 3.6, -12.8 + i * 3.6, 10.4, 10.7, -6 + j * 3.4, -3 + j * 3.4, [34, 52, 92], undefined, TRIM); // the sun's own power plant
  // the folded wing: every corner its own height
  const H = [9, 15, 17, 24, 17, 9, 8, 9, 10, 10],
    m = [...middle(wing), 15];
  wing.forEach((p, i) => {
    const j = (i + 1) % wing.length,
      q = wing[j];
    b.face([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], H[j], q[1]], [p[0], H[i], p[1]]], [m[0], 4, m[1]], i % 2 ? [172, 186, 194] : [186, 198, 204], STEEL);
    b.face([[p[0], H[i], p[1]], [q[0], H[j], q[1]], [m[0], m[2], m[1]]], [m[0], -60, m[1]], i % 2 ? [196, 206, 210] : [212, 218, 220], STEEL);
  });
  for (const [i, k] of [[2, 3], [3, 4]]) for (let c = 0; c < 6; c++) { const [p, q] = [wing[i], wing[k]], at = (e, f) => [p[0] + (q[0] - p[0]) * ((c + e) / 6) + (i === 2 ? -0.08 : 0.04), f * (H[i] + (H[k] - H[i]) * ((c + e) / 6)), p[1] + (q[1] - p[1]) * ((c + e) / 6) + 0.1]; b.pane([at(0.06, 0.05), at(0.94, 0.05), at(0.94, 0.62), at(0.06, 0.62)], [m[0], 4, m[1]], c + i * 3); } // prettier-ignore
  // the drum
  b.spin([[26.4, 0], [26.4, 5]], 32, (i) => (i % 2 ? [120, 140, 150] : [136, 154, 162]), TRIM);
  b.spin([[27, 5], [27.2, 8.6], [25, 10.6], [15.4, 15.4]], 32, (i, j) => dim(W, 1 - (i % 2) * 0.05 - (j ? 0 : 0.03)), PLAIN);
  b.spin([[15.4, 15.4], [15.4, 17], [14.4, 17.3], [14.2, 16.6]], 32, dim(W, 0.96), TRIM);
  b.spin([[14.3, 16.7], [9, 19.4], [0, 20.6]], 32, [86, 98, 100], FLAT);
  for (let i = 0; i < 12; i++) b.sub(0, 0, ((i + 0.5) / 12) * TAU).box(26.8, 31.5, 0, 0.9 + (i % 2) * 5, -0.3, 0.3, W);
  for (const a of [-2.2, -0.93]) b.sub(0, 0, a).spin([[2.5, 9.4], [2.5, 13], [1.9, 13.2], [0, 13.3]], 14, (i, j) => (j ? [150, 158, 160] : dim(W, 0.9)), TRIM, [21, 0], [0.6, 1]);
  // the petals, each a step higher than the last one inwards
  for (let i = 0; i < 7; i++) {
    const a0 = 1.01 + i * 0.175,
      a1 = a0 + 0.168,
      q = (r, a, v) => [Math.cos(a) * r, v, -Math.sin(a) * r];
    for (const [r0, r1, v0, v1] of [[15, 28, 17, 14], [28, 41, 13, 8.4]]) b.face([q(r0, a0, v0), q(r0, a1, v0), q(r1, a1, v1), q(r1, a0, v1)], [0, -90, -20], dim([226, 234, 238], 1 - (i % 2) * 0.06), FLAT); // prettier-ignore
    b.face([q(28, a0, 13), q(28, a1, 13), q(28, a1, 14), q(28, a0, 14)], [0, 9, 0], DARK, TRIM);
    for (let c = 0; c < 2; c++) b.pane([q(41, a0 + 0.084 * c, 0.4), q(41, a0 + 0.084 * (c + 0.94), 0.4), q(41, a0 + 0.084 * (c + 0.94), 8), q(41, a0 + 0.084 * c, 8)], [0, 3, 0], i * 2 + c + 0.4);
    b.bar(q(15, a0, 17.2), q(44, a0, 7.6), 0.5, W);
  }
  b.bar([Math.cos(2.235) * 15, 17.2, -Math.sin(2.235) * 15], [Math.cos(2.235) * 44, 7.6, -Math.sin(2.235) * 44], 0.5, W);
}

// ---------- West Edmonton Mall ----------
function westEd(b) {
  // what stands on the roof of the biggest mall in the country: the fun fair, the rink, the lake and the wave pool. u east, w south
  const at = (x, y) => [x + 8781, -2513 - y],
    R = 9.6,
    tan = [204, 186, 150],
    frame = [214, 218, 216],
    vault = (c, L, W, v0, h, bays, no, rib = frame) => {
      // a long barrel of glass with round ends
      const K = 6,
        q = (u, k) => [u, v0 + Math.sin((k / K) * Math.PI) * h, -Math.cos((k / K) * Math.PI) * (W / 2)];
      for (let i = 0; i < bays; i++) {
        const [u0, u1] = [-L / 2 + (L * i) / bays, -L / 2 + (L * (i + 1)) / bays];
        for (let k = 0; k < K; k++) c.pane([q(u0, k), q(u1, k), q(u1, k + 1), q(u0, k + 1)], [(u0 + u1) / 2, v0 - 4, 0], rnd(no + i, k) * 9);
        for (let k = 0; k < K; k++) c.bar(q(u0, k), q(u0, k + 1), 0.34, rib);
        c.bar(q(u0, K / 2), q(u1, K / 2), 0.5, rib);
      }
      for (let k = 0; k < K; k++) c.bar(q(L / 2, k), q(L / 2, k + 1), 0.34, rib);
    },
    ends = (c, L, W, v0, h, no, rib = frame) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++)
          for (let k = 0; k < 3; k++) {
            const q = (e, f) => [s * (L / 2 + Math.cos(((i + e) / 6 - 0.5) * Math.PI) * Math.cos(((k + f) / 6) * Math.PI) * (W / 2)), v0 + Math.sin(((k + f) / 6) * Math.PI) * h, Math.sin(((i + e) / 6 - 0.5) * Math.PI) * Math.cos(((k + f) / 6) * Math.PI) * (W / 2)];
            c.pane(k < 2 ? [q(0, 0), q(1, 0), q(1, 1), q(0, 1)] : [q(0, 0), q(1, 0), q(0, 1)], [s * (L / 2), v0 - 4, 0], rnd(no + i, k + s * 9) * 9);
            c.bar(q(0, 0), q(0, 1), 0.26, rib);
          }
    },
    stadium = (L, W, n = 10) => [...N(n + 1, (i) => [L / 2 + Math.cos((i / n - 0.5) * Math.PI) * (W / 2), Math.sin((i / n - 0.5) * Math.PI) * (W / 2)]), ...N(n + 1, (i) => [-L / 2 - Math.cos((i / n - 0.5) * Math.PI) * (W / 2), -Math.sin((i / n - 0.5) * Math.PI) * (W / 2)])];
  // Galaxyland: a long tan drum with dark windows along its back
  let c = b.sub(...at(-8647, -2360), TAU / 4);
  let S = stadium(75, 41, 12);
  c.prism(S, R - 0.6, 21, tan, PLAIN, dim(tan, 0.96));
  c.prism(grow(S, 0.35), 19.6, 21.4, dim(tan, 1.08), TRIM, null);
  for (let i = 0; i < 6; i++) c.box(-44 + i * 15, -33 + i * 15, 21, 22.4, -5, 5, [66, 78, 88], [58, 74, 88], TRIM);
  S.forEach((p, i) => i % 3 === 0 && c.sub(p[0], p[1], 0).box(-0.5, 0.5, R, 21, -0.5, 0.5, dim(tan, 0.9)));
  c.sub(-10, 20.9, -TAU / 4).text('GALAXYLAND', 0.1, 13, 0, 1.1, [255, 92, 180]);
  // the glass street beside it
  c = b.sub(...at(-8609, -2362), TAU / 4);
  vault(c, 82, 14, R - 0.4, 6, 20, 30);
  // the Ice Palace: a rink under a lozenge of glass
  c = b.sub(0, 0, 0.785);
  c.prism(stadium(50, 29, 8), R - 0.4, 11.6, dim(tan, 0.9), PLAIN, null);
  vault(c, 50, 25, 11.4, 7.5, 12, 60);
  ends(c, 50, 25, 11.4, 7.5, 80);
  // the lake, with the Santa Maria under the glass
  c = b.sub(...at(-9006, -2484), 0.03);
  c.prism(stadium(66, 38, 8), R - 0.4, 11.4, dim(tan, 0.9), PLAIN, null);
  vault(c, 66, 34, 11.2, 9, 16, 100);
  ends(c, 66, 34, 11.2, 9, 130);
  // the World Waterpark: a hangar of dark glass over the wave pool, on tan walls, with slides sticking out
  const [p, q] = [at(-9110, -2530), at(-8925, -2612)];
  b.box(p[0], q[0], 0, 13, p[1], q[1], tan, dim(tan, 0.93));
  b.box(p[0] - 0.3, q[0] + 0.3, 11.8, 13.5, p[1] - 0.3, q[1] + 0.3, dim(tan, 1.07), dim(tan, 0.93), TRIM);
  c = b.sub(...at(-9017.5, -2571.5));
  const K = 8,
    y = (u, k) => [u, 13 + Math.sin((k / K) * Math.PI) ** 0.8 * 16, -Math.cos((k / K) * Math.PI) * 28.5];
  for (let i = 0; i < 18; i++) {
    const [u0, u1] = [-64.5 + i * 7.166, -64.5 + (i + 1) * 7.166];
    for (let k = 0; k < K; k++) for (const e of [0, 1]) { const x0 = u0 + e * 3.583, x1 = x0 + 3.583; c.pane([y(x0, k), y(x1, k), y(x1, k + 1), y(x0, k + 1)], [x0, 4, 0], rnd(i * 2 + e + 200, k) * 9); } // prettier-ignore
    for (let k = 0; k < K; k++) c.bar(y(u0, k), y(u0, k + 1), 0.5, WHITE);
    for (const k of [2, 4, 6]) c.bar(y(u0, k), y(u1, k), 0.4, WHITE);
  }
  for (const s of [-1, 1]) {
    c.face(N(K + 1, (k) => y(s * 64.5, k)), [0, 13, 0], [150, 172, 182], GLASS);
    for (let k = 1; k < K; k++) c.bar([s * 64.6, 13, y(0, k)[2]], [s * 64.6, y(0, k)[1], y(0, k)[2]], 0.5, WHITE);
  }
  c.box(-64.5, 64.5, 28.8, 30, -2.4, 2.4, WHITE, [240, 240, 238]);
  const coil = (u, w, C, t) => c.tube(N(22, (i) => [u + Math.cos(i * 0.62 + t) * 5, 24 - i * 0.62, w + Math.sin(i * 0.62 + t) * 5]), 1.05, 7, C, TRIM); // prettier-ignore
  coil(72, 16, [236, 76, 60], 0);
  coil(73, 2, [46, 150, 214], 1.4);
  c.box(70, 76, 12, 25, 6, 12, [214, 206, 188], [230, 226, 214]);
  // the name, on a frame along the edge of the roof
  const sign = b.sub((p[0] + q[0]) / 2 + 20, q[1] - 1, -TAU / 4);
  for (let w = -34; w <= 34; w += 6.8) { sign.bar([-0.3, 13, w], [-0.3, 20, w], 0.24, DARK); sign.bar([-3, 13, w], [-0.3, 17.6, w], 0.2, DARK); } // prettier-ignore
  for (const v of [14.2, 19.4]) sign.bar([-0.3, v, -35], [-0.3, v, 35], 0.2, DARK);
  sign.text('WEST EDMONTON MALL', 0.1, 14.6, 0, 0.92, [255, 232, 168]);
}

// ---------- old steel over the river ----------
// two trusses over a road, span after span: L long, W wide, h high, n panels in each span; `bow` makes the top chord a bow
function trusses(b, L, W, h, spans, n, c, bow = 0) {
  const l = L / spans,
    g = l / n;
  for (let k = 0; k < spans; k++) {
    const top = (i) => (i <= 0 || i >= n ? 0.9 : h * (bow ? 1 - bow * ((i - n / 2) / (n / 2)) ** 2 : 1)),
      u = (i) => k * l + i * g;
    for (const s of [-1, 1]) {
      const z = (s * W) / 2,
        at = (i, t) => [u(i), t ? top(i) : 0.6, z];
      b.box(u(0) + 0.2, u(n) - 0.2, 0.1, 0.9, z - 0.28, z + 0.28, c, undefined, TRIM);
      for (let i = 0; i < n; i++) b.bar(at(i, 1), at(i + 1, 1), 0.62, c);
      for (let i = 1; i < n; i++) b.bar(at(i, 0), at(i, 1), 0.34, c);
      for (let i = 1; i < n - 1; i++) { const d = i < n / 2; b.bar(at(d ? i : i + 1, 1), at(d ? i + 1 : i, 0), 0.34, c); } // prettier-ignore
    }
    for (let i = 1; i < n; i++) b.bar([u(i), top(i), -W / 2], [u(i), top(i), W / 2], 0.34, c);
    for (let i = 1; i < n - 1; i++) for (const s of [-1, 1]) b.bar([u(i), top(i), (-s * W) / 2], [u(i + 1), top(i + 1), (s * W) / 2], 0.16, c);
  }
}
function lowLevel(b) {
  // the first bridge over the river in Edmonton (1900) and its twin beside it
  const c = [176, 184, 186];
  trusses(b, 214, 8.4, 8.6, 4, 8, c);
  trusses(b.sub(0, 10), 214, 8.4, 8.6, 4, 8, dim(c, 0.95));
}
function dawson(b) {
  // 1912, built for a coal mine and still the narrow way across
  trusses(b, 237, 7.6, 9, 5, 8, [70, 78, 82], 0.34);
}

// ---------- trains and their bridges ----------
// a deck along a line: P in (u, w), half as wide, v high, with tracks at these distances from its middle. Gives back a way to find a spot on it
function deck(b, P, half, v, tracks, C = CONC, foot = 0) {
  const n = P.length,
    S = [0],
    O = P.map((p, i) => {
      const [a, c] = [P[Math.max(i - 1, 0)], P[Math.min(i + 1, n - 1)]],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (i) S.push(S[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]));
      return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    }),
    at = (i, s, h) => [P[i][0] + O[i][0] * s, h, P[i][1] + O[i][1] * s],
    spot = (s) => {
      let i = 1;
      while (i < n - 1 && S[i] < s) i++;
      const [p, q] = [P[i - 1], P[i]],
        k = (s - S[i - 1]) / (S[i] - S[i - 1]);
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(-(q[1] - p[1]), q[0] - p[0])];
    };
  for (let i = 0; i < n - 1; i++) {
    const strip = (s0, s1, h, col, st) => b.face([at(i, s0, h), at(i + 1, s0, h), at(i + 1, s1, h), at(i, s1, h)], [P[i][0], h - 50, P[i][1]], col, st);
    strip(-half, half, v, dim(C, 0.92), FLAT);
    for (const t of tracks) for (const r of [-0.72, 0.72]) strip(t + r - 0.09, t + r + 0.09, v + 0.1, [196, 190, 182], TRIM); // prettier-ignore
    for (const s of [-1, 1]) {
      b.face([at(i, s * half, foot), at(i + 1, s * half, foot), at(i + 1, s * half, v + 0.6), at(i, s * half, v + 0.6)], at(i, -s * 60, 1), C);
      b.face([at(i, s * (half - 0.4), v), at(i + 1, s * (half - 0.4), v), at(i + 1, s * (half - 0.4), v + 0.6), at(i, s * (half - 0.4), v + 0.6)], at(i, s * 60, 1), C);
      strip(s * half, s * (half - 0.4), v + 0.6, dim(C, 1.1), TRIM);
      b.bar(at(i, s * (half - 0.2), v + 1.6), at(i + 1, s * (half - 0.2), v + 1.6), 0.14, ZINC);
    }
    if (tracks.length) b.bar(at(i, tracks[0], v + 5.6), at(i + 1, tracks[0], v + 5.6), 0.06, DARK);
    if (tracks.length > 1) b.bar(at(i, tracks[1], v + 5.6), at(i + 1, tracks[1], v + 5.6), 0.06, DARK);
  }
  for (let s = 10; s < S[n - 1]; s += 34) {
    const [u, w, a] = spot(s),
      p = b.sub(u, w, a);
    p.bar([0, v, 0], [0, v + 7, 0], 0.24, ZINC);
    p.bar([0, v + 6.2, -half * 0.55], [0, v + 6.2, half * 0.55], 0.12, ZINC);
  }
  for (let s = 0; s < S[n - 1]; s += 3.4) for (const e of [-1, 1]) { const [u, w, a] = spot(s); b.sub(u, w, a).bar([0, v + 0.6, e * (half - 0.2)], [0, v + 1.6, e * (half - 0.2)], 0.1, ZINC); } // prettier-ignore
  return spot;
}
function train(b, spot, s, v, side, cars, C) {
  for (let i = 0; i < cars; i++) {
    const [u, w, a] = spot(s + i * 24.6),
      t = b.sub(u, w, a).sub(0, side);
    for (const k of [-8, 0, 8]) t.box(k - 1.4, k + 1.4, v + 0.1, v + 0.8, -1.05, 1.05, DARK, undefined, TRIM);
    t.box(-11.9, 11.9, v + 0.7, v + 1.7, -1.34, 1.34, C[0], undefined, TRIM);
    t.box(-11.9, 11.9, v + 1.7, v + 1.95, -1.36, 1.36, C[1], undefined, TRIM);
    t.box(-11.8, 11.8, v + 1.95, v + 3.6, -1.3, 1.3, C[2], [176, 180, 182], TRIM);
    t.box(-9, 9, v + 3.6, v + 3.95, -0.8, 0.8, [120, 126, 130], undefined, TRIM);
    for (const e of [-1, 1]) for (let k = 0; k < 10; k++) t.pane([[-11 + k * 2.26, v + 2.05, e * 1.33], [-9.2 + k * 2.26, v + 2.05, e * 1.33], [-9.2 + k * 2.26, v + 3.2, e * 1.33], [-11 + k * 2.26, v + 3.2, e * 1.33]], [0, v + 2, 0], 0.3 + k * 0.01); // prettier-ignore
    for (const e of [-1, 1]) t.pane([[e * 11.93, v + 1.95, -1.1], [e * 11.93, v + 1.95, 1.1], [e * 11.85, v + 3.3, 1.05], [e * 11.85, v + 3.3, -1.05]], [0, v + 2, 0], 0.3);
  }
}
function menzies(b) {
  // the LRT leaves its tunnel under the Legislature and crosses the river here
  const P = [[-1377, -1374], [-1406, -1464], [-1494, -1711], [-1505, -1743], [-1517, -1770], [-1541, -1815], [-1565, -1848], [-1594, -1881], [-1615, -1900], [-1652, -1929], [-1693, -1962]].map(([x, y]) => [x + 1377, -(y + 1374)]), // prettier-ignore
    spot = deck(b, P, 5.4, 2.2, [-2.1, 2.1]);
  train(b, spot, 150, 2.2, 2.1, 4, [[30, 72, 140], [244, 190, 40], [238, 238, 232]]);
}
function tawatina(b) {
  // the Valley Line's bridge, hung from two tall slabs of concrete on the south bank. u runs south
  const spot = deck(b, [[-8, 0], [60, 0], [200, 0], [362, 0]], 6.2, 2, [-2.1, 2.1]),
    U = 262,
    C = [206, 203, 194];
  for (const s of [-1, 1]) {
    const z = s * 7.6;
    b.slab([[U - 2.4, 0], [U + 2.4, 0], [U + 2, 20], [U + 3.4, 37], [U - 3.4, 37], [U - 2, 20]], z - 0.9, z + 0.9, C, dim(C, 0.92));
    for (let i = 0; i < 10; i++) for (const e of [-1, 1]) b.bar([U + e * 1.4, 35.4 - i * 1.5, z], [U + e * (100 - i * 8.6), 2.6, s * 6.4], 0.2, [236, 238, 236]); // prettier-ignore
    for (let u = 0; u < 356; u += 12) b.box(u - 1.2, u + 1.2, 2.5, 2.62, s * 5.7 - 0.1, s * 5.7 + 0.1, [150, 200, 255], undefined, LAMP);
  }
  b.box(U - 1.6, U + 1.6, 0, 1.9, -8.4, 8.4, C);
  train(b, spot, 96, 2, -2.1, 2, [[40, 44, 52], [0, 138, 206], [240, 242, 242]]);
}
// ---------- towers everybody knows ----------
function cnTower(b, [O, P]) {
  // Edmonton's first skyscraper: white ribs from top to bottom and the red letters on the roof
  const W = [232, 230, 222],
    t = turn(O);
  b.prism(grow(O, -1.4), 0, 9, [58, 66, 76], GLASS, null);
  b.prism(O, 8.4, 102, [58, 66, 78], GLASS, [150, 150, 146]);
  for (const v of [8, 100.6]) b.prism(grow(O, 0.75), v, v + 1.5, W, TRIM, W);
  O.forEach((p, i) => {
    const q = O[(i + 1) % O.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.max(1, Math.round(l / 2.9)),
      a = -Math.atan2((-(q[0] - p[0]) / l) * t, ((q[1] - p[1]) / l) * t);
    for (let k = 0; k < n; k++) b.sub(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, a).box(-0.1, 0.7, 0, 102, -0.48, 0.48, W, undefined, TRIM);
  });
  b.prism(P, 102, 108.4, dim(W, 0.9), PLAIN, [168, 168, 164]);
  const s = b.sub(...middle(P));
  for (const [u, w, a] of [[0, 11, -TAU / 4], [0, -10, TAU / 4]]) s.sub(u, w, a).text('CN', 0.2, 102.6, 0, 1.25, [232, 40, 36]); // prettier-ignore
}
function epcorTower(b) {
  // two lanterns on the roof, lit at night, and a strip of balconies down the front
  const P = [214, 222, 228];
  b.box(-22, 22, 123, 126, -10.4, 10.4, P, [176, 182, 186]);
  for (const s of [-1, 1]) {
    const t = b.sub(s * 17, 0);
    t.box(-5, 5, 125, 135, -5, 5, P, undefined, GRID);
    t.box(-4, 4, 135, 139.4, -4, 4, [196, 220, 255], dim(P, 0.94), LAMP);
    t.box(-4.5, 4.5, 139.4, 140.2, -4.5, 4.5, P);
    t.box(-2.6, 2.6, 140.2, 143, -2.6, 2.6, dim(P, 0.94));
    for (const [u, w] of [[-2, -2], [2, 2]]) t.bar([u, 143, w], [u, 155, w], 0.26, P);
  }
  b.box(-11, 11, 126, 133.6, 9, 9.6, P);
  b.sub(0, 9.7, -TAU / 4).text('EPCOR', 0.1, 127.4, 0, 0.94, [36, 84, 156]);
  for (let v = 20; v < 118; v += 3.9) b.box(-2.4, 3.6, v, v + 1.5, 11.6, 13, [224, 226, 222], undefined, TRIM);
}

// ---------- brick and domes ----------
const BRICK = 11;
function rossdale(b) {
  // the power plant that lit the city for most of a century: brick, white bands, seven steel stacks. u east, w south to the river
  const B = [134, 62, 48],
    W = [224, 218, 206],
    hall = (u0, u1, w0, w1, h, roof) => {
      const at = (d) => rect((u0 + u1) / 2, (w0 + w1) / 2, (u1 - u0) / 2 + d, (w1 - w0) / 2 + d);
      b.prism(at(0), 0, h, B, BRICK, roof);
      b.prism(at(0.25), 0, 2, dim(CONC, 0.94), PLAIN, null);
      b.prism(at(0.3), h - 3, h - 1.9, W, TRIM, null);
      b.prism(at(0.6), h - 0.6, h + 0.4, W, TRIM, null);
      b.prism(at(0.1), h, h + 0.9, B, TRIM, null);
      const tall = (f, n, l) => { for (let i = 0; i < n; i++) { const w = -l / 2 + ((i + 0.5) * l) / n; f.box(0, 0.16, 2, h * 0.62, w - 1.9, w + 1.9, W, undefined, TRIM); for (const k of [-1, 0]) for (let j = 0; j < 3; j++) { const [v0, v1] = [2.5 + (j * (h * 0.62 - 3.1)) / 3, 2.3 + ((j + 1) * (h * 0.62 - 3.1)) / 3]; f.pane([[0.2, v0, w + k * 1.5 + 0.08], [0.2, v0, w + k * 1.5 + 1.42], [0.2, v1, w + k * 1.5 + 1.42], [0.2, v1, w + k * 1.5 + 0.08]], [-3, 4, w], rnd(i * 2 + k, j + l) * 8); } f.box(0, 0.16, h * 0.72, h * 0.8, w - 1.3, w + 1.3, [60, 70, 80], undefined, TRIM); } }; // prettier-ignore
      tall(b.sub((u0 + u1) / 2, w1, -TAU / 4), Math.max(2, Math.round((u1 - u0) / 7.4)), u1 - u0);
      tall(b.sub(u1, (w0 + w1) / 2, 0), Math.round((w1 - w0) / 7.6), w1 - w0);
      tall(b.sub(u0, (w0 + w1) / 2, TAU / 2), Math.round((w1 - w0) / 7.6), w1 - w0);
    };
  hall(-31, -6, -67, 45, 21, [214, 214, 208]);
  hall(-6, 8, -66, 56, 17, [188, 172, 142]);
  hall(8, 23, -32, -2, 11, [188, 172, 142]);
  for (let i = 0; i < 7; i++) {
    const big = i === 6,
      r = big ? 2.5 : 1.7,
      w = -54 + i * 14.6;
    b.spin([[r + 0.5, 21], [r + 0.5, 23], [r, 23.3], [r, big ? 42 : 33], [r + 0.25, big ? 42 : 33], [r + 0.25, big ? 43 : 34], [r - 0.3, big ? 43 : 34], [r - 0.4, big ? 41 : 32]], 14, (k, j) => (j > 5 ? [30, 30, 32] : [150 - (k % 2) * 6, 154, 156]), STEEL, [-14, w]); // prettier-ignore
  }
  // the pump house down by the water
  b.prism(rect(-19, 73, 7, 5.6), 0, 9, dim(CONC, 0.94), PLAIN, null);
  b.prism(rect(-19, 73, 7, 5.6), 9, 14, B, BRICK, [180, 176, 166]);
  b.prism(rect(-19, 73, 7.4, 6), 13.4, 14.4, W, TRIM, null);
}
const COPPER = [70, 104, 92];
function onion(b, u, w, r, v, h, col = COPPER, n = 14) {
  // a dome with a lantern and a gold cross
  b.spin([[r, v], [r * 1.08, v + h * 0.18], [r * 0.98, v + h * 0.42], [r * 0.7, v + h * 0.68], [r * 0.3, v + h * 0.86], [r * 0.16, v + h * 0.94], [r * 0.16, v + h * 1.06], [r * 0.24, v + h * 1.08], [0, v + h * 1.22]], n, (i) => dim(col, i % 2 ? 1 : 1.13), TRIM, [u, w]); // prettier-ignore
  const t = v + h * 1.2;
  b.box(u - 0.08, u + 0.08, t, t + 2.2, w - 0.08, w + 0.08, GOLD, undefined, TRIM);
  b.box(u - 0.08, u + 0.08, t + 1.2, t + 1.38, w - 0.62, w + 0.62, GOLD, undefined, TRIM);
}
function josaphat(b) {
  // the Ukrainian cathedral with the seven domes, painted inside and out. u runs from the doors to the altar
  const B = [150, 74, 54],
    Y = [214, 186, 130],
    roof = (i) => dim(COPPER, i % 2 ? 1 : 1.1),
    hall = (u0, u1, w0, w1, h, along) => {
      const O = rect((u0 + u1) / 2, (w0 + w1) / 2, (u1 - u0) / 2, (w1 - w0) / 2);
      b.prism(O, 0, h, B, BRICK, null);
      b.prism(grow(O, 0.15), 0, 1.3, dim(CONC, 0.9), PLAIN, null);
      for (const v of [h - 3.4, h - 0.5]) b.prism(grow(O, 0.2), v, v + 0.5, Y, TRIM, null);
      const k = [(u0 + u1) / 2, (w0 + w1) / 2];
      b.hip([u0 - 0.5, u1 + 0.5, w0 - 0.5, w1 + 0.5], h, along ? [u0 + 0.1, u1 - 0.1, k[1] - 0.05, k[1] + 0.05] : [k[0] - 0.05, k[0] + 0.05, w0 + 0.1, w1 - 0.1], h + 5, roof, TRIM, null);
    },
    drum = (u, w, r, v0, v1, n, win) => {
      b.spin([[r, v0], [r, v1], [r + 0.35, v1], [r + 0.35, v1 + 0.5]], n, (i, j) => (j ? Y : i % 2 ? B : dim(B, 1.08)), PLAIN, [u, w]);
      for (let i = 0; i < win; i++) b.sub(u, w, ((i + 0.5) / win) * TAU).pane([[r + 0.06, v1 - 3.4, -0.42], [r + 0.06, v1 - 3.4, 0.42], [r + 0.06, v1 - 1.4, 0.42], [r + 0.06, v1 - 0.9, 0], [r + 0.06, v1 - 1.4, -0.42]], [0, v1 - 3, 0], i + r);
    };
  hall(-17, 16, -6.4, 6.4, 12, true);
  hall(-0.6, 10.6, -12, 12, 12, false);
  for (const [u, w, r] of [[16, 0, 5.6], [5, 12, 5], [5, -12, 5]]) { drum(u, w, r, 0, 10.4, 16, 9); b.spin([[r + 0.5, 10.9], [r * 0.6, 13.4], [0, 14.6]], 16, roof, TRIM, [u, w]); } // prettier-ignore
  drum(5, 0, 6, 13, 21.5, 16, 12);
  onion(b, 5, 0, 6.2, 22, 8.2, COPPER, 18);
  for (const [u, w] of [[-3, -8], [13, -7.4], [-3, 8], [13, 7.6]]) { drum(u, w, 2.6, 0, 17.4, 10, 6); onion(b, u, w, 2.8, 17.9, 4.4); } // prettier-ignore
  for (const w of [-5.4, 5.4]) { drum(-17.4, w, 2.3, 0, 18.4, 10, 6); onion(b, -17.4, w, 2.5, 18.9, 4); } // prettier-ignore
  for (let i = 0; i < 4; i++) b.spin([[0.62, 1.4], [0.5, 7.4], [0.75, 8]], 8, Y, PLAIN, [-20.4, -3.3 + i * 2.2]);
  b.box(-21.2, -17, 8, 9.2, -4.4, 4.4, Y);
  for (let i = 0; i < 7; i++) b.box(-25 + i * 0.6, -17, 0, 0.2 * (i + 1), -6 + i * 0.2, 6 - i * 0.2, dim(CONC, 1.04 - (i % 2) * 0.06));
}
function machines(b, u, w, v, n, turned = 0) {
  // what sits on every big flat roof: air handlers in a row, a duct along them, fans on top
  const f = b.sub(u, w, turned),
    c = [190, 192, 190];
  f.box(-n * 3.1 - 1, n * 3.1 + 1, v, v + 0.25, -3.4, 2.4, [150, 150, 146], undefined, TRIM);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 6.2;
    f.box(x - 2.4, x + 2.4, v + 0.25, v + 2.5 + (i % 2) * 0.5, -1.7, 1.7, c, [206, 208, 206], TRIM);
    for (const k of [-1.1, 1.1]) f.spin([[0.85, v + 2.5 + (i % 2) * 0.5], [0.8, v + 2.9 + (i % 2) * 0.5], [0, v + 2.84 + (i % 2) * 0.5]], 8, (a, j) => (j ? DARK : c), TRIM, [x + k, 0]);
    f.box(x - 0.4, x + 0.4, v + 0.5, v + 1.3, -2.8, -1.7, c, undefined, TRIM);
  }
  f.box(-n * 3.1, n * 3.1, v + 0.4, v + 1.4, -3.1, -2.3, dim(c, 0.94), undefined, TRIM);
}
function skylight(b, u0, u1, w0, w1, v) {
  b.hip([u0, u1, w0, w1], v, [u0 + 1, u1 - 1, (w0 + w1) / 2 - 0.05, (w0 + w1) / 2 + 0.05], v + 1.7, [150, 176, 186], GLASS, null);
  for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.round((u1 - u0) / 3.4)) for (const s of [0, 1]) b.bar([u, v + 0.06, s ? w1 : w0], [Math.min(Math.max(u, u0 + 1), u1 - 1), v + 1.76, (w0 + w1) / 2], 0.14, [226, 228, 226]); // prettier-ignore
}
function albertaMuseum(b, [O]) {
  // the biggest museum in western Canada: a stone box that hangs over its own front door. u east, w south
  const S = [214, 204, 192],
    P = (x, y) => [x - 44.8, 236.3 - y],
    G = [[29, 199], [35, 166], [74, 176], [70, 208], [51, 204]].map((q) => P(...q)), // prettier-ignore
    N_ = [[-5, 277], [0, 256], [30, 250], [34, 264], [139, 266], [135, 280], [128, 311], [67, 294]].map((q) => P(...q)); // prettier-ignore
  b.prism(O, 0, 4.4, [140, 158, 164], GLASS, null);
  b.prism(O, 4.4, 12.4, S, PLAIN, [188, 190, 186]);
  b.prism(grow(O, 0.25), 12, 12.9, [232, 232, 226], TRIM, null);
  b.prism(hull(N_), 12.4, 17, dim(S, 0.94), PLAIN, [196, 198, 194]);
  b.prism(grow(hull(N_), 0.2), 16.6, 17.4, [232, 232, 226], TRIM, null);
  machines(b, ...P(44, 276), 17, 5, -0.1);
  machines(b, ...P(104, 292), 17, 4, -0.1);
  machines(b, ...P(96, 236), 12.4, 5, -0.1);
  for (const [x, y] of [[56, 226], [56, 238], [112, 222]]) skylight(b, x - 44.8 - 9, x - 44.8 + 9, 236.3 - y - 2.2, 236.3 - y + 2.2, 12.4); // prettier-ignore
  b.prism(grow(G, -2.6), 0, 6, [128, 150, 158], GLASS, null);
  b.prism(grow(G, 1.6), 6, 21.5, dim(S, 1.05), PLAIN, [200, 200, 194]);
  machines(b, ...P(50, 190), 21.5, 3, -0.25);
  b.lid(grow(G, 1.6), 6, dim(S, 0.7), TRIM, true);
  b.prism(grow(G, 1.7), 21, 21.8, [236, 234, 226], TRIM, null);
  const c = P(13, 231);
  b.spin([[13.4, 0], [13.9, 9.6], [13.4, 9.8]], 28, (i) => dim([176, 178, 176], 0.94 + rnd(i) * 0.12), PLAIN, c, [1, 0.72]); // the curved wall of granite
  b.spin([[12.2, 9.8], [12.2, 13.6], [12.8, 13.7], [12.8, 14.3], [0, 14.6]], 28, (i, j) => (j < 1 ? [206, 176, 104] : [226, 226, 220]), TRIM, c, [1, 0.72]);
  const a = Math.atan2(10, 39),
    s = b.sub(...P(55, 169.4), -TAU / 4 + a);
  // the stone comes in big square panels
  for (const v of [9.9, 13.8, 17.7]) s.box(0.02, 0.08, v, v + 0.1, -19.6, 20, dim(S, 0.82), undefined, TRIM);
  for (let w = -16; w < 20; w += 4.4) s.box(0.02, 0.08, 6.2, 21, w, w + 0.1, dim(S, 0.82), undefined, TRIM);
  s.text('ROYAL ALBERTA', 0.14, 12.9, -5.4, 0.5, [62, 64, 68], TRIM);
  s.text('MUSEUM', 0.14, 7.6, -7.6, 0.84, [62, 64, 68], TRIM);
}
// ---------- Refinery Row ----------
const YARD = [294,341,-59,-46,287,300,-214,-201,248,261,-140,-125,266,277,-7,5,228,254,-88,-77,200,217,-74,-57,114,189,-23,-4,125,163,-128,-99,153,179,-204,-181,198,205,-234,-226,50,64,-225,-217,110,122,-161,-146,105,118,-87,-62,69,106,-62,-50,70,85,-11,0,-30,6,-69,-46,-32,-25,-182,-174,-13,-4,-178,-170,-41,-33,-198,-189,-83,-52,-160,-133,-72,-58,-118,-58,-135,-118,-83,-72,-112,-69,-216,-186,-216,-199,-192,-158,-216,-210,-138,-130,-252,-238,-2,100,-231,-215,25,68,-252,-235,103,172,-226,-208,112,152,-141,-132,137,156,-147,-137,210,218,-213,-188,198,212,-197,-190,121,130,-202,-185,106,110,-75,-55,231,251,-52,-34,210,227,-27,-13,161,188,-28,-12,189,204,108,132,35,49,123,133,172,181,68,77,287,295,161,173,263,269,203,242,255,289,231,255,168,185,162,255,217,254,140,160,218,238,133,208,136,159,146,194,165,185,143,156,10,37,162,176,11,44,178,192,32,48,295,305,24,31,243,270,67,101,243,266,111,122,286,315,233,247,285,364,79,107,291,313,258,267]; // prettier-ignore
function refinery(b) {
  // where a good part of western Canada's gas comes from: towers, heaters, racks of pipe, two flares, and at night a city of its own. u east, w south
  const LT = [255, 226, 168],
    SIL = [186, 190, 192],
    RST = [140, 104, 82],
    lamp = (u, v, w) => b.box(u - 0.34, u + 0.34, v, v + 0.5, w - 0.34, w + 0.34, LT, undefined, LAMP),
    column = (u, w, r, h, c, no = 0) => {
      b.spin([[r * 1.35, 0], [r * 1.35, 2.4], [r, 3], [r, h * 0.62], [r * 0.8, h * 0.66], [r * 0.8, h], [r * 0.45, h + r * 0.5], [0, h + r * 0.66]], 10, (i, j) => dim(c, (j === 0 ? 0.7 : 1) * (i % 2 ? 1 : 1.07)), TRIM, [u, w]); // prettier-ignore
      for (let v = 9 + (no % 3) * 2, k = 0; v < h; v += 8.5, k++) {
        const R = (v > h * 0.64 ? r * 0.8 : r) + 1.3;
        b.spin([[R - 1.2, v], [R, v], [R, v + 0.3], [R - 1.2, v + 0.3]], 8, [150, 138, 92], TRIM, [u, w]);
        for (let i = 0; i < 2; i++) lamp(u + Math.cos(k * 1.9 + i * 3.1) * R, v + 1.5, w + Math.sin(k * 1.9 + i * 3.1) * R);
      }
      b.bar([u + r * 0.7, h, w], [u + r + 2.4, h * 0.9, w], 0.5, SIL);
      b.bar([u + r + 2.4, h * 0.9, w], [u + r + 2.4, 6, w], 0.6, SIL);
      if (h > 42) b.box(u - 0.35, u + 0.35, h + r * 0.66, h + r * 0.66 + 0.8, w - 0.35, w + 0.35, BEACON, undefined, LAMP);
    },
    rack = (u0, u1, w, turned) => {
      // pipes on steel legs: along u, or along w when it is turned
      const f = (u, v, z) => (turned ? [z, v, u] : [u, v, z]),
        box = (a0, a1, v0, v1, z0, z1, c) => (turned ? b.box(w + z0, w + z1, v0, v1, a0, a1, c, undefined, TRIM) : b.box(a0, a1, v0, v1, w + z0, w + z1, c, undefined, TRIM));
      for (let u = u0; u <= u1; u += 11) { for (const s of [-3.4, 3.4]) b.bar(f(u, 0, w + s), f(u, 8.4, w + s), 0.4, RST); for (const v of [5, 8]) b.bar(f(u, v, w - 3.4), f(u, v, w + 3.4), 0.36, RST); const q = f(u, 8.7, w + 3.4); lamp(...q); } // prettier-ignore
      for (let i = 0; i < 6; i++) box(u0, u1, 5.2, 5.2 + 0.5 + (i % 3) * 0.16, -3 + i * 1.1, -2.5 + i * 1.1, i % 4 === 1 ? RST : dim(SIL, 0.9 + (i % 3) * 0.08));
      for (let i = 0; i < 4; i++) box(u0, u1, 8.2, 8.9, -2.8 + i * 1.6, -2.1 + i * 1.6, dim(SIL, 1 - (i % 2) * 0.12));
    },
    heater = (u, w, k = 1) => {
      b.box(u - 7 * k, u + 7 * k, 3, 14 * k, w - 4, w + 4, [158, 150, 138]);
      for (const a of [-6, 0, 6]) for (const c of [-3.4, 3.4]) b.bar([u + a * k, 0, w + c], [u + a * k, 3, w + c], 0.5, RST);
      b.hip([u - 7 * k, u + 7 * k, w - 4, w + 4], 14 * k, [u - 2, u + 2, w - 1.4, w + 1.4], 20 * k, [132, 126, 118], TRIM, null);
      b.spin([[1.5, 20 * k], [1.3, 40 * k], [1.55, 40 * k], [1.55, 41 * k], [1.1, 41 * k]], 12, (i, j) => (j > 1 ? RED : SIL), TRIM, [u, w]);
      for (let i = 0; i < 5; i++) b.box(u - 6 * k + i * 2.7 * k, u - 5 * k + i * 2.7 * k, 5, 6, w + 4, w + 4.1, [255, 150, 60], undefined, LAMP);
      lamp(u - 7 * k, 14.2 * k, w + 4);
    },
    coolers = (u, w, n) => {
      for (let i = 0; i <= n; i++) for (const s of [-3.4, 3.4]) b.bar([u + i * 6, 0, w + s], [u + i * 6, 9.6, w + s], 0.4, RST);
      b.box(u - 0.6, u + n * 6 + 0.6, 9.6, 11, w - 4, w + 4, SIL, [150, 154, 156], TRIM);
      for (let i = 0; i < n; i++) b.spin([[2.5, 11], [2.3, 11.9], [2, 11.9], [1.9, 11.2], [0, 11.2]], 12, (k, j) => (j > 2 ? DARK : dim(SIL, 1.06)), TRIM, [u + 3 + i * 6, w]);
    },
    frame = (u, w, a, d, h, c) => {
      // an open steel building with floors, and something big inside it
      for (const x of [-a, 0, a]) for (const z of [-d, d]) b.bar([u + x, 0, w + z], [u + x, h, w + z], 0.5, c);
      for (let v = 7; v <= h; v += 7) { b.box(u - a - 0.6, u + a + 0.6, v, v + 0.3, w - d - 0.6, w + d + 0.6, [140, 136, 124], [124, 122, 114], TRIM); for (const s of [-1, 1]) b.bar([u - a, v - 7, w + s * d], [u + a, v, w + s * d], 0.24, c); for (const s of [-1, 1]) lamp(u + s * a, v + 1, w + d + 0.5); } // prettier-ignore
      b.spin([[a * 0.5, 2], [a * 0.56, h * 0.7], [a * 0.3, h * 0.86], [a * 0.3, h + 5], [0, h + 6]], 10, SIL, TRIM, [u, w]);
    },
    flare = (u, w, h) => {
      b.spin([[0.9, 0], [0.6, h], [1.1, h], [1.1, h + 2]], 8, (i, j) => (j > 1 ? DARK : SIL), TRIM, [u, w]);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; for (const v of [0.55, 0.95]) b.bar([u, h * v, w], [u + Math.cos(a) * h * 0.42 * v, 0, w + Math.sin(a) * h * 0.42 * v], 0.1, SIL); } // prettier-ignore
      b.spin([[0.7, h + 2], [1.9, h + 4.4], [1.5, h + 7.4], [0.5, h + 11], [0, h + 12.6]], 7, (i, j) => [[255, 226, 140], [255, 178, 66], [255, 128, 40], [240, 86, 34]][j], LAMP, [u + 0.8, w]);
      for (const v of [0.35, 0.7]) b.box(u - 0.9, u + 0.9, h * v, h * v + 0.7, w - 0.9, w + 0.9, BEACON, undefined, LAMP);
    };
  // where everything stands was read off the picture from the air; u = x - 9100, w = 830 - y
  const pad = (x0, x1, y0, y1) => b.box(x0 - 9100, x1 - 9100, -0.3, 0.14, 830 - y1, 830 - y0, [172, 166, 152], [164, 158, 144], PLAIN);
  for (const q of [[8842, 8984, 698, 800], [9000, 9052, 600, 790], [9064, 9276, 604, 648], [9144, 9276, 656, 782], [9144, 9300, 832, 888], [9144, 9300, 906, 1034], [9122, 9344, 1062, 1104], [9150, 9232, 1104, 1144], [9286, 9350, 682, 784], [9340, 9396, 814, 846]]) pad(...q); // prettier-ignore
  const R = (x0, x1, y) => rack(x0 - 9100, x1 - 9100, 830 - y),
    V = (y0, y1, x) => rack(830 - y1, 830 - y0, x - 9100, true);
  V(600, 812, 8992), R(8992, 9100, 812), R(9100, 9322, 790), V(790, 1014, 9322), R(9322, 9362, 1012), V(1012, 1200, 9362), V(600, 788, 9280), V(930, 1180, 9115), R(8920, 9114, 938), R(9160, 9318, 985), R(9118, 9344, 1080), R(9064, 9278, 622), R(9146, 9318, 845), R(8850, 8988, 819), R(8902, 8990, 726); // prettier-ignore
  // the long racks out to the tanks
  V(-330, 560, 8770), R(8770, 8990, 590), R(8430, 8768, -322), V(-320, -60, 8372), R(8770, 9100, 50); // prettier-ignore
  // what stands on the ground between the towers: drums on saddles, exchangers, small vessels, pumps, a shelter
  const busy = [];
  for (let i = 0; i < YARD.length; i += 4) busy.push([YARD[i] - 2, YARD[i + 1] + 2, -YARD[i + 3] - 2, -YARD[i + 2] + 2]);
  const litter = (x0, x1, y0, y1, n) => {
    for (let i = 0; i < n; i++) {
      const u = x0 + 5 + rnd(i + x0, y0) * (x1 - x0 - 10) - 9100,
        w = 830 - (y0 + 4 + rnd(y1, i * 3 + x0) * (y1 - y0 - 8)),
        k = rnd(i * 7, x1 + y0),
        t = rnd(i, i + y1) < 0.5;
      if (busy.some((q) => u + 5 > q[0] && u - 5 < q[1] && w + 3.4 > q[2] && w - 3.4 < q[3])) continue;
      busy.push([u - 5, u + 5, w - 3.4, w + 3.4]);
      const c = k < 0.4 ? [212, 212, 206] : k < 0.7 ? SIL : [176, 168, 154];
      if (k < 0.34) {
        const r = 1.2 + k * 2.6; // a drum
        for (const e of [-2.8, 2.8]) b.box(u + e - 0.3, u + e + 0.3, 0.1, 1.6, w - r * 0.8, w + r * 0.8, CONC);
        b.tube([[u - 4.8, 1.5 + r, w], [u + 4.8, 1.5 + r, w]], r, 10, c, TRIM);
        for (const e of [-4.8, 4.8]) b.spin([[0, 1.5], [r * 0.9, 1.5 + r * 0.3], [r * 0.98, 1.5 + r], [r * 0.9, 1.5 + r * 1.7], [0, 1.5 + r * 2]], 8, dim(c, 0.94), TRIM, [u + e, w], [0.5, 1]);
        b.bar([u, 1.5 + r * 2, w], [u, 4 + r * 2, w], 0.5, SIL);
      } else if (k < 0.6) {
        const r = 1 + (k - 0.34) * 3.4, h = 6 + rnd(i, 3) * 9; // a small standing vessel
        b.spin([[r * 1.2, 0], [r, 1.4], [r, h], [r * 0.6, h + r * 0.5], [0, h + r * 0.66]], 10, (a) => dim(c, a % 2 ? 1 : 1.06), TRIM, [u, w]);
        b.spin([[r, h * 0.6], [r + 0.9, h * 0.6], [r + 0.9, h * 0.6 + 0.25], [r, h * 0.6 + 0.25]], 8, [150, 138, 92], TRIM, [u, w]);
        b.bar([u, h + r * 0.6, w], [u + 3.4, h + r * 0.6, w], 0.36, SIL), b.bar([u + 3.4, h + r * 0.6, w], [u + 3.4, 0, w], 0.36, SIL);
      } else if (k < 0.8) {
        for (const [v, e] of [[1.5, -1], [1.5, 1], [3.3, -1], [3.3, 1]]) { b.tube([[u - 3.6, v, w + e], [u + 3.6, v, w + e]], 0.72, 8, c, TRIM); b.box(u - 4.1, u - 3.5, v - 0.9, v + 0.9, w + e - 0.9, w + e + 0.9, dim(c, 0.86), undefined, TRIM); } // prettier-ignore
        for (const e of [-2, 2]) b.box(u + e - 0.2, u + e + 0.2, 0.1, 3.4, w - 1.9, w + 1.9, RST, undefined, TRIM);
      } else if (k < 0.92) {
        for (let j = 0; j < 4; j++) { b.box(u - 4 + j * 2.4, u - 2.6 + j * 2.4, 0.1, 0.5, w - 1.4, w + 1.4, CONC); b.box(u - 3.8 + j * 2.4, u - 2.8 + j * 2.4, 0.5, 1.4, w - 1.1, w + 0.5, j % 2 ? [60, 104, 150] : [196, 120, 44], undefined, TRIM); b.bar([u - 3.3 + j * 2.4, 1.2, w - 0.4], [u - 3.3 + j * 2.4, 2.8, w - 2.4], 0.3, SIL); } // prettier-ignore
      } else b.box(u - 3.4, u + 3.4, 0, 3, w - 1.8, w + 1.8, [216, 210, 196], [150, 150, 146], PLAIN);
      if (!t) lamp(u + 1.4, 5.4, w + 2.6), b.bar([u + 1.4, 0, w + 2.6], [u + 1.4, 5.4, w + 2.6], 0.16, SIL);
    }
  };
  const TW = [[8852, 712, 3.2, 50], [8858, 735, 2.4, 44], [8886, 742, 4.4, 58], [8897, 752, 2, 40], [8904, 738, 2, 36], [8850, 771, 2.4, 42], [8853, 787, 2, 36], [8951, 758, 1.6, 32], [8962, 758, 1.6, 32], [9004, 612, 2.4, 44], [9038, 611, 2.4, 44], [9162, 722, 2.6, 46], [9162, 706, 1.8, 36], [9186, 722, 3.2, 44], [9200, 729, 2, 36], [9190, 638, 4.2, 60], [9177, 637, 2.2, 44], [9206, 637, 2.2, 40], [9240, 634, 2.4, 44], [9262, 634, 2, 36], [9160, 1009, 3, 50], [9172, 1001, 2.2, 40], [9162, 966, 2.4, 44], [9176, 956, 2, 36], [9188, 1009, 2.6, 46], [9212, 1013, 3.4, 52], [9228, 1019, 2.2, 38], [9252, 1017, 3, 46], [9266, 1013, 2, 36], [9190, 1128, 2.6, 48], [9206, 1122, 2, 40], [9152, 1096, 2, 38], [9172, 1091, 2.6, 42], [9205, 1093, 2.4, 40], [9226, 1096, 2.8, 48], [9242, 1092, 2, 34], [9360, 836, 2.6, 46], [9374, 831, 2, 38], [9362, 770, 2.2, 36]]; // prettier-ignore
  const HE = [[9086, 634, 1], [9110, 634, 0.9], [9150, 634, 0.9], [8930, 772, 1.1], [9166, 862, 1], [9196, 862, 0.9], [9304, 764, 0.9], [9130, 1094, 0.9]], // prettier-ignore
    FR = [[8868, 752, 10, 9, 49, RST], [8972, 747, 7, 7, 28, [150, 154, 156]], [9020, 634, 13, 9, 56, [70, 104, 156]], [9224, 700, 9, 8, 28, RST], [9232, 1128, 8, 7, 28, [150, 154, 156]], [9318, 704, 20, 12, 21, RST]]; // prettier-ignore
  for (const [x, y, r] of TW) busy.push([x - 9100 - r - 1, x - 9100 + r + 3, 830 - y - r - 1, 830 - y + r + 1]);
  for (const [x, y] of HE) busy.push([x - 9109, x - 9091, 825 - y, 835 - y]);
  for (const [x, y, a, d] of FR) busy.push([x - 9100 - a - 1, x - 9100 + a + 1, 830 - y - d - 1, 830 - y + d + 1]);
  for (const [x0, x1, y] of [[9100, 9322, 790], [9160, 9318, 985], [9118, 9344, 1080], [9064, 9278, 622], [9146, 9318, 845], [8902, 8990, 726], [9218, 9276, 938], [9210, 9270, 924]]) busy.push([x0 - 9100, x1 - 9100, 826 - y, 834 - y]); // prettier-ignore
  litter(8842, 8984, 698, 800, 60), litter(9000, 9052, 600, 660, 12), litter(9064, 9276, 604, 648, 46), litter(9144, 9276, 656, 782, 74), litter(9144, 9300, 832, 888, 34), litter(9144, 9300, 906, 1034, 84), litter(9122, 9344, 1062, 1104, 40), litter(9150, 9232, 1104, 1144, 16), litter(9286, 9350, 720, 784, 18), litter(9340, 9396, 814, 846, 8); // prettier-ignore
  TW.forEach(([x, y, r, h], i) => column(x - 9100, 830 - y, r, h, [SIL, [206, 206, 200], [168, 160, 148]][i % 3], i)); // prettier-ignore
  for (let i = 0; i < 6; i++) column(122 + i * 10, 830 - 938, 1.3, 25 + (i % 2) * 3, SIL, i);
  for (const [x, y, k] of HE) heater(x - 9100, 830 - y, k); // prettier-ignore
  for (const [x, y, n] of [[9232, 985, 9], [9214, 924, 9], [9262, 1080, 12], [8906, 726, 7], [9150, 790, 7], [9210, 790, 6], [9170, 845, 5]]) coolers(x - 9100, 830 - y, n); // prettier-ignore
  for (const [x, y, a, d, h, c] of FR) frame(x - 9100, 830 - y, a, d, h, c); // prettier-ignore
  flare(8800 - 9100, 830 - 1150, 74);
  flare(9420 - 9100, 830 - 1150, 58);
  // a round cooling pond tank, four white balls of gas, and the little plant across the tracks
  b.spin([[12, 0], [12, 9], [11.2, 9], [11.2, 8], [0, 8.4]], 24, (i, j) => (j > 1 ? [150, 146, 138] : SIL), TRIM, [70, 830 - 1127]);
  for (const y of [1127, 1117, 1107]) for (const x of [9281, 9291]) b.spin([[1.6, 0], [1.6, 1.4], [3.4, 3], [4.2, 5.4], [3.4, 7.8], [0.4, 9.4]], 12, [238, 240, 238], TRIM, [x - 9100, 830 - y]); // prettier-ignore
  [[9302, 1690, 2.4, 42], [9314, 1692, 1.8, 34], [9338, 1672, 2.2, 38], [9382, 1688, 1.6, 30], [9402, 1676, 2, 34]].forEach(([x, y, r, h], i) => column(x - 9100, 830 - y, r, h, SIL, i)); // prettier-ignore
  R(9280, 9440, 1656);
  coolers(9312 - 9100, 830 - 1656, 6);
  // round tanks for gas on legs
  for (const [u, w] of [[-60, -232], [-43, -215]]) { b.spin([[0.3, 1.8], [5.4, 4], [7.6, 9], [5.4, 14], [0.3, 16.4]], 14, (i) => (i % 2 ? [232, 234, 232] : [240, 242, 240]), TRIM, [u, w]); for (let k = 0; k < 7; k++) b.bar([u + Math.cos(k * 0.898) * 6.8, 0, w + Math.sin(k * 0.898) * 6.8], [u + Math.cos(k * 0.898) * 6.8, 8, w + Math.sin(k * 0.898) * 6.8], 0.44, SIL); } // prettier-ignore
}

// ---------- by the road ----------
function talusDome(b) {
  // a pile of a thousand steel balls by the Quesnell Bridge, shaped like a heap of stones sliding down a bank
  const hill = (u, w) => Math.max(0, 4.1 * (1 - Math.hypot(u / 3.9, (w + 1.6) / 2.9) ** 1.5), 3.3 * (1 - Math.hypot((u - 1) / 2.5, (w - 2.7) / 2.6) ** 1.5)),
    r = 0.52;
  let n = 0;
  for (let j = -6; j <= 7; j++)
    for (let i = -5; i <= 5; i++) {
      const u = i * 0.92 + (j % 2) * 0.46,
        w = j * 0.8,
        h = hill(u, w);
      if (h < 0.15) continue;
      const v = h + (rnd(i, j) - 0.5) * 0.3,
        k = 0.93 + rnd(j, i) * 0.14;
      b.spin([[0.1, v - r], [r * 0.8, v - r * 0.6], [r, v], [r * 0.78, v + r * 0.62], [0.06, v + r]], 7, (a, e) => dim([[112, 120, 120], [128, 142, 138], [190, 210, 226], [236, 244, 250]][e], k * (a % 3 ? 1 : 1.1)), TRIM, [u, w]); // prettier-ignore
      n++;
    }
  b.spin([[5.6, 0.02], [5.6, 0.12], [0, 0.14]], 16, [150, 146, 134], FLAT, [0.3, 0.3]);
}
function manulife(b) {
  // the tower with the scalloped sides, the tallest in town for thirty years
  const E = [[-15, 37], [15, 37], [26, 23], [26, -23], [15, -37], [-15, -37], [-26, -23], [-26, 23]], // prettier-ignore
    c = [212, 196, 170],
    O = E.flatMap((p, i) => {
      const q = E[(i + 1) % 8],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = Math.max(1, Math.round(l / 10.4)),
        o = [(-(q[1] - p[1]) / l) * -1, ((q[0] - p[0]) / l) * -1], // straight out
        s = o[0] * p[0] + o[1] * p[1] > 0 ? 1 : -1;
      return N(n * 5, (k) => {
        const t = k / 5 / n,
          f = Math.sin((((k % 5) + 0) / 5) * Math.PI) * 2.3 * s;
        return [p[0] + (q[0] - p[0]) * t + o[0] * f, p[1] + (q[1] - p[1]) * t + o[1] * f];
      });
    });
  b.prism(O, 0, 140, c, GLASS, null);
  for (let v = 14; v < 139; v += 3.9) b.prism(grow(O, 0.16), v, v + 1.5, (i) => dim(c, 1.04 + Math.sin(((i % 5) / 5) * Math.PI) * 0.06), TRIM, null); // the steel between the floors
  b.prism(grow(O, 0.3), 138.6, 142.4, dim(c, 1.06), TRIM, [206, 198, 180]);
  b.box(-8, 8, 142.3, 147, -16, 16, dim(c, 0.9), [150, 150, 146]);
  for (const s of [-1, 1]) b.box(-5, 5, 147, 148.4, s * 9 - 4, s * 9 + 4, ZINC);
  b.box(-0.2, 0.2, 147, 156, -0.2, 0.2, ZINC);
  b.box(-0.4, 0.4, 156, 156.8, -0.4, 0.4, BEACON, undefined, LAMP);
}
function walterdale(b) {
  // two white arches over the river, leaning in until they nearly touch. u runs north over the water
  const W = [240, 242, 240],
    U0 = 20,
    U1 = 232,
    top = 47,
    n = 26,
    at = (k, s) => {
      const t = k * 2 - 1,
        h = 1 - t * t;
      return [U0 + (U1 - U0) * k, h * top, s * (17.5 - 11 * h)];
    };
  for (const s of [-1, 1]) {
    const P = N(n + 1, (i) => at(i / n, s));
    b.tube(P, N(n + 1, (i) => 1.75 - 0.6 * Math.sin((i / n) * Math.PI)), 6, (i, k) => dim(W, [1, 0.96, 0.9, 0.86, 0.92, 0.98][k]), PLAIN);
    b.box(U0 - 12, U1 + 12, 0.1, 1, s * 11.8 - 0.5, s * 11.8 + 0.5, W);
    for (let i = 3; i < 2 * n - 2; i++) {
      const [u, v, w] = at(i / 2 / n, s);
      if (v > 4) b.bar([u, 1, s * 11.8], [u, v, w], 0.13, [214, 220, 222]);
    }
    for (const u of [U0, U1]) b.spin([[4, 0], [3.4, 2], [1.6, 3]], 10, CONC, PLAIN, [u, s * 17.5]);
    for (let u = U0 - 8; u < U1 + 10; u += 9) { b.box(u - 0.06, u + 0.06, 1, 2.2, s * 11.8 - 0.06, s * 11.8 + 0.06, ZINC, undefined, TRIM); b.box(u - 0.5, u + 0.5, 0.96, 1.06, s * 11.3 - 0.12, s * 11.3 + 0.12, [120, 190, 255], undefined, LAMP); } // prettier-ignore
    b.box(U0 - 12, U1 + 12, 2.16, 2.3, s * 11.8 - 0.05, s * 11.8 + 0.05, ZINC, undefined, TRIM);
  }
  for (let i = 7; i <= n - 7; i += 2) b.bar(at(i / n, -1), at(i / n, 1), 1.1, W);
  // the footbridge that swings out on its own, on the side of the sunrise
  const F = [[-698, -1736], [-707, -1749], [-717, -1764], [-726, -1780], [-735, -1795], [-746, -1820], [-751, -1832], [-757, -1849], [-765, -1875], [-768, -1891], [-771, -1906], [-774, -1921], [-776, -1951], [-777, -1963], [-776, -1987]].map(([x, y]) => { const [dx, dy, c, s] = [x + 814, y + 1974, Math.cos(1.2696), Math.sin(1.2696)]; return [dx * c + dy * s, dx * s - dy * c]; }); // prettier-ignore
  F.slice(1).forEach((q, i) => {
    const p = F[i],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      o = [(-(q[1] - p[1]) / l) * 2.4, ((q[0] - p[0]) / l) * 2.4],
      c = (r, s, v) => [r[0] + o[0] * s, v, r[1] + o[1] * s];
    b.face([c(p, -1, 1), c(q, -1, 1), c(q, 1, 1), c(p, 1, 1)], [p[0], -40, p[1]], [150, 134, 116], FLAT);
    for (const s of [-1, 1]) {
      b.face([c(p, s, 0.2), c(q, s, 0.2), c(q, s, 1.05), c(p, s, 1.05)], c(p, -s * 9, 1), W, TRIM);
      b.bar(c(p, s, 2.2), c(q, s, 2.2), 0.12, ZINC);
      b.bar(c(p, s, 1), c(p, s, 2.2), 0.1, ZINC);
    }
  });
}
function boot(b) {
  // the biggest cowboy boot in the world, 12 m from heel to top, in front of the boot factory
  const L = [142, 92, 54],
    D = [92, 58, 36],
    CRM = [226, 204, 158],
    ring = (c, a, e, v, n = 14) => N(n, (i) => [c + Math.cos((i / n) * TAU) * a, v, Math.sin((i / n) * TAU) * e]),
    R = [ring(1.3, 3.5, 1.15, 0.9), ring(1.2, 3.6, 1.3, 1.6), ring(0.6, 3, 1.3, 2.6), ring(-0.4, 2, 1.25, 3.7), ring(-0.9, 1.55, 1.3, 5), ring(-0.9, 1.7, 1.45, 7.4), ring(-0.9, 1.95, 1.6, 9.8), ring(-0.9, 2.05, 1.66, 11.2)];
  b.box(-4.4, 5.6, 0, 0.35, -2.4, 2.4, CONC);
  b.slab([[1, 0.35], [4.9, 0.35], [4.9, 0.9], [1, 0.9]], -1.2, 1.2, D);
  b.slab([[-2.2, 0.35], [-0.4, 0.35], [-0.2, 1.1], [-2.3, 1.1]], -1, 1, D);
  for (let j = 0; j < R.length - 1; j++) R[j].forEach((p, i) => { const k = (i + 1) % 14, m = R[j].reduce((s, q) => s + q[0], 0) / 14; b.face([p, R[j][k], R[j + 1][k], R[j + 1][i]], [m, (p[1] + R[j + 1][i][1]) / 2, 0], j === 6 ? CRM : j === 3 || (j > 3 && i % 7 === 3) ? dim(L, 1.22) : L, TRIM); }); // prettier-ignore
  for (const s of [-1, 1]) {
    b.slab([[-1.7, 10.4], [-0.1, 10.4], [-0.3, 12], [-1.5, 12]], s * 1.6 - 0.1, s * 1.6 + 0.1, CRM); // the pull straps
    for (const [u, v] of [[-0.9, 6.2], [-0.9, 8.2]]) { b.bar([u - 0.9, v, s * 1.56], [u, v + 1, s * 1.62], 0.16, CRM); b.bar([u + 0.9, v, s * 1.56], [u, v + 1, s * 1.62], 0.16, CRM); b.bar([u - 0.9, v, s * 1.56], [u, v - 0.9, s * 1.5], 0.16, CRM); b.bar([u + 0.9, v, s * 1.56], [u, v - 0.9, s * 1.5], 0.16, CRM); } // prettier-ignore
  }
}
function bat(b) {
  // a baseball bat as tall as a five-storey building, standing on its handle
  b.spin([[6, 0], [6, 0.3], [0, 0.32]], 20, [196, 190, 176], FLAT);
  b.spin([[0.62, 0.3], [0.62, 0.8], [0.3, 1.1], [0.27, 4.4], [0.34, 6.4], [0.58, 9], [0.74, 11.4], [0.76, 14.4], [0.6, 15.1], [0, 15.3]], 14, (i, j) => (j < 3 ? [70, 72, 76] : dim([176, 180, 184], i % 2 ? 0.94 : 1.05)), TRIM);
  for (const v of [9.4, 12.6]) b.spin([[v > 10 ? 0.78 : 0.63, v], [v > 10 ? 0.79 : 0.65, v + 0.24]], 14, [40, 42, 46], TRIM);
  for (let i = 0; i < 4; i++) b.sub(0, 0, 0.7 + i * 1.57).spin([[0.7, 0.3], [0.8, 0.9], [0.55, 1.5], [0, 1.72]], 10, [236, 232, 222], TRIM, [4, 0]); // a few balls to sit on
}
function neonWall(b) {
  // the Neon Sign Museum: old shop signs on a brick wall, all lit. u looks out over 104 Street
  let f = b;
  const sign = (w, v, a, h, T, C, ring, d) => {
    const b = f;
    b.box(0, 0.5, v, v + h, w - a / 2, w + a / 2, [26, 28, 34], undefined, TRIM);
    for (const y of [v + 0.12, v + h - 0.3]) b.box(0.5, 0.62, y, y + 0.18, w - a / 2 + 0.1, w + a / 2 - 0.1, ring, undefined, LAMP);
    for (const z of [w - a / 2 + 0.1, w + a / 2 - 0.28]) b.box(0.5, 0.62, v + 0.12, v + h - 0.12, z, z + 0.18, ring, undefined, LAMP);
    b.text(T, 0.66, v + (h - 5 * d) / 2, -w, d, C); // letters run against w
  };
  b.box(-0.3, 0, 0, 13, -29, 29, [134, 74, 58], undefined, 11);
  sign(-24, 7.4, 8, 3.2, 'DARLING', [255, 84, 84], [255, 210, 96], 0.26);
  sign(-14, 8.4, 9, 2.6, 'CANADIAN', [120, 220, 255], [255, 96, 160], 0.26);
  sign(-3.4, 7, 9.4, 3.8, 'DRUGS', [120, 255, 150], [255, 84, 84], 0.42);
  sign(8, 8.2, 9.6, 2.8, 'FURNITURE', [255, 170, 70], [120, 220, 255], 0.24);
  sign(19.4, 7, 9, 4, 'HOTEL', [255, 90, 190], [255, 230, 120], 0.42);
  sign(-19, 3.2, 7.4, 2.6, 'CAFE', [255, 220, 110], [120, 255, 200], 0.36);
  sign(-8, 3, 8, 2.8, 'SHOES', [110, 190, 255], [255, 150, 60], 0.36);
  sign(13.6, 3, 9, 2.8, 'GAINERS', [255, 84, 84], [255, 255, 240], 0.28);
  const wheel = ([w, v, r, C]) => N(10, (i) => f.bar([0.3, v + Math.sin((i / 10) * TAU) * r, w + Math.cos((i / 10) * TAU) * r], [0.3, v + Math.sin(((i + 1) / 10) * TAU) * r, w + Math.cos(((i + 1) / 10) * TAU) * r], 0.2, C, undefined, LAMP)); // prettier-ignore
  for (const q of [[3, 4.4, 1.5, [255, 210, 96]], [26, 9.2, 1.7, [120, 255, 200]], [22, 3.8, 1.3, [255, 84, 84]]]) wheel(q);
  // and round the corner, on the side that looks south
  f = b.sub(-17.7, 29.4, -TAU / 4);
  f.box(-0.3, 0, 0, 17, -18, 18, [134, 74, 58], undefined, 11);
  sign(-11.4, 11.6, 11, 3.6, 'DARLING', [255, 84, 84], [255, 210, 96], 0.36);
  sign(1.4, 12.2, 10.4, 3.2, 'DRUGS', [120, 255, 150], [255, 84, 84], 0.46);
  sign(12.6, 11.4, 9, 4, 'HOTEL', [255, 90, 190], [255, 230, 120], 0.42);
  sign(-12, 6.6, 9.4, 3, 'CAFE', [255, 220, 110], [120, 255, 200], 0.46);
  sign(0.6, 7, 12.4, 3.2, 'FURNITURE', [255, 170, 70], [120, 220, 255], 0.32);
  sign(12.6, 6.4, 8.4, 3, 'SHOES', [110, 190, 255], [255, 150, 60], 0.38);
  wheel([-15, 3.2, 1.7, [120, 255, 200]]);
  wheel([8, 4.2, 1.4, [255, 84, 84]]);
}

const REFLIT = [[8858, 706], [8878, 730], [8868, 778], [8900, 760], [8930, 740], [8960, 720], [8972, 776], [9010, 606], [9034, 642], [9080, 626], [9106, 612], [9134, 640], [9160, 612], [9186, 626], [9214, 612], [9244, 640], [9270, 616], [9156, 676], [9180, 708], [9204, 742], [9236, 682], [9260, 714], [9160, 764], [9228, 770], [9160, 850], [9190, 876], [9240, 838], [9284, 852], [9160, 930], [9196, 918], [9236, 944], [9278, 916], [9160, 986], [9196, 1000], [9230, 1026], [9262, 996], [9140, 1086], [9176, 1076], [9214, 1098], [9256, 1086], [9300, 1076], [9190, 1122], [9310, 700], [9336, 730], [9366, 830], [8800, 1150], [9420, 1150]]; // prettier-ignore
const LIST = [
  { n: 'High Level Bridge', x: -1527, y: -2030, a: 1.2363, lit: [9, 690], f: highLevel },
  { n: 'Walterdale Bridge', x: -814, y: -1974, a: 1.2696, f: walterdale },
  { n: 'Legislature', x: -1102, y: -1258, own: [[-1100.2, -1266], [-1102, -1258.2], [-1101.4, -1257.8]], f: legislature, glow: [[-1120, -1222], [-1084, -1222], [-1102, -1196], [-1140, -1250], [-1064, -1250], [-1102, -1296]] },
  { n: 'Muttart Conservatory', x: 843, y: -1088.5, a: TAU / 8, f: muttart, glow: [[815, -1090], [843, -1060], [870, -1090], [843, -1118], [843, -1088]] },
  { n: 'Commonwealth Stadium', x: 917, y: 1634, a: TAU / 4, own: [[912.8, 1625.6]], f: commonwealth },
  { n: 'Rogers Place', x: -504, y: 183, own: [[-503.9, 183.2]], f: rogersPlace, glow: [[-460, 110], [-442, 150], [-450, 200], [-560, 110]] },
  { x: -462, y: 84, f: icePlaza, glow: [[-480, 50], [-452, 60], [-466, 92]] },
  { n: 'Commerce Place', x: -340, y: -334, own: [[-340, -334]], f: commercePlace },
  { n: 'Stantec Tower', x: -412, y: 5.6, f: stantec },
  { n: 'Art Gallery', x: 97.1, y: -3.6, own: [[97.1, -3.6]], f: artGallery, glow: [[64, -14], [70, 14]] },
  { n: 'City Hall', x: -11, y: 65, a: 0.0846, own: [[-21.2, 50.9]], f: cityHall, glow: [[-14, 24], [10, 24], [-14, 2], [12, 2], [-38, 30]] },
  { n: 'Churchill Square', x: 0, y: -110, f: churchillSquare, glow: [[-16, -70], [18, -84], [-14, -112], [18, -130], [-10, -150]] },
  { n: 'Hotel Macdonald', x: 31, y: -523, own: [[31.4, -523.6], [44.8, -507.2], [66.5, -510.2], [25.9, -523.5], [14.6, -537.9], [16.4, -550.9], [50.8, -503.4], [35.2, -520.5]], f: macdonald }, // prettier-ignore
  { n: 'Convention Centre', x: 258.5, y: -401.2, a: -1.0416, own: [[258.5, -401.2], [282.5, -416.8], [286.7, -433.9]], f: conventionCentre },
  { n: 'Butterdome', x: -2524, y: -2403, own: [[-2503.9, -2415.7]], f: butterdome },
  { n: 'Coliseum', x: 2255.5, y: 2926, own: [[2255.5, 2925.9]], f: coliseum },
  { n: 'TELUS World of Science', x: -4871, y: 1768, own: [[-4889.2, 1780.9]], f: science },
  { n: 'West Edmonton Mall', x: -8781, y: -2513, f: westEd },
  { n: 'Talus Dome', x: -5031, y: -4492, f: talusDome },
  { n: 'Manulife Place', x: -290, y: -255, f: manulife },
  { n: 'Low Level Bridge', x: 126, y: -731, a: -0.5075, f: lowLevel },
  { n: 'Dawson Bridge', x: 1401, y: 374, a: 0.3671, f: dawson },
  { x: -1377, y: -1374, f: menzies },
  { n: 'Tawatin\u00e2 Bridge', x: 853, y: -388, a: -1.5762, f: tawatina },
  { n: 'CN Tower', x: -92, y: 215, own: [[-92.3, 215.7], [-90.9, 215.1]], f: cnTower },
  { n: 'Epcor Tower', x: -189.6, y: 275.7, a: 0.11, f: epcorTower },
  { n: 'Rossdale Power Plant', x: -575, y: -1771.5, own: [[-575, -1771.5]], f: rossdale, glow: [[-594, -1824], [-572, -1834], [-556, -1800], [-556, -1724], [-612, -1760], [-612, -1800], [-612, -1720]] },
  { n: "St. Josaphat's", x: 16, y: 1048, a: 0.24, own: [[15.8, 1048.1]], f: josaphat, glow: [[-10, 1040], [-6, 1052], [14, 1030], [36, 1036], [6, 1068]] },
  { n: 'Royal Alberta Museum', x: 44.8, y: 236.3, own: [[44.8, 236.3]], f: albertaMuseum, glow: [[30, 180], [56, 162], [6, 214], [22, 198], [84, 192]] },
  { n: 'Refinery Row', x: 9100, y: 830, f: refinery, glow: REFLIT },
  { n: "World's Largest Cowboy Boot", x: -7893, y: -620, a: -2.4, f: boot },
  { n: 'Giant Baseball Bat', x: -174.5, y: 2848.5, f: bat },
  { n: 'Neon Sign Museum', x: -629.3, y: 89, f: neonWall },
];
const PINS = [
  ['Kingsway Mall', -1037, 1913], ['Southgate Centre', -1600, -6593], ['Alberta Aviation Museum', -1816, 2265], ['Blatchford', -1700, 2760], ['NAIT', -900, 2500], ['MacEwan University', -1163, 262], ['University of Alberta', -2287, -2023], // prettier-ignore
  ['Royal Alex Hospital', -530, 1390], ['University Hospital', -2201, -2722], ['Misericordia Hospital', -8082, -2672], ['Grey Nuns Hospital', 4044, -9246], ['Sturgeon Hospital', -9039, 12329], ['Servus Place', -5592, 11082], // prettier-ignore
  ['Fort Edmonton Park', -6007, -4854], ['RE/MAX Field', -377, -1467], ['Kinsmen Centre', -1096, -2099], ["Old Strathcona Farmers' Market", -380, -2815], ['Accidental Beach', 1205, -620], ['Edmonton Ski Club', 997, -1237], // prettier-ignore
  ['South Edmonton Common', 582, -10536], ['IKEA', 47, -11269], ['Rabbit Hill', -11928, -18420], ['Big Lake', -12619, 6321], ['Jubilee Auditorium', -2567, -2579], ['EXPO Centre', 2154, 2616], ['Princess Theatre', -423, -3032], // prettier-ignore
  ['Al Rashid Mosque', -1704, 5145], ["St. Joseph's Basilica", -1771, -491], ];
const at = (x, y, a, b = a) => [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]]; // prettier-ignore
const TINT = [
  [at(-188, 275, 44, 30), 60, [116, 132, 160], GLASS], // Epcor Tower
  [at(-306, 78, 36), 60, [134, 170, 196], GLASS], // Edmonton Tower
  [at(-202, -284, 36), 60, [122, 156, 186], GLASS], // Enbridge Centre
  [at(-400, 95, 34), 60, [88, 108, 130], GLASS], // JW Marriott
  [at(-285, -3, 32), 60, [96, 128, 134], GLASS], // Bell Tower
  [at(-93, -547, 36), 60, [122, 106, 90], GRID], // ATB Place
  [at(-410, 6, 34), 60, [104, 142, 176], GLASS], // Stantec Tower
];
export const sights = (mid, half, O) => sightsOf(LIST, PINS, TINT, mid, half, O);

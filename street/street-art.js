// Your base, drawn as part of the street: the same roofs, siding and yards as the houses next door, on real house lots.
// u runs along the street, v toward it, sizes in metres. The front of the lot (v = d/2) is the sidewalk.
import { C } from './home-art.js';
import { Site } from './base-art.js';
import { windows } from './arch.js';
import { Builder } from './map.js';
import { LEVELS } from './street-levels.js';
import { GUNART } from './guns-art.js';
const WALL = 3,
  METAL = 7,
  FLAT = 2,
  LAMP = 9,
  TRIM = 10,
  BRICK = 11,
  STUCCO = 12,
  WARM = [255, 214, 140];
const G = {
  gravel: [150, 134, 104],
  dirt: [128, 102, 70],
  worn: [140, 122, 78],
  drive: [164, 146, 112],
  oil: [96, 86, 72],
  walk: [176, 158, 122],
  ash: [82, 78, 74],
};
const RED = [178, 84, 52],
  GREY = [104, 106, 112],
  BROWN = [122, 88, 66],
  CREAM = [226, 214, 188],
  SAGE = [158, 168, 140],
  SKY = [160, 180, 190],
  CEDAR = [168, 122, 78],
  TIMBER = [132, 98, 66],
  SAND = [196, 176, 130],
  IRON = [66, 70, 76],
  LEAF = [84, 118, 54];

class Lot extends Site {
  // ---- ground: soft edged, so it fades into the lawn ----
  soft(u, v, a, b, col, alpha = 0.9, f = 1.6, wob = 0.5, sq = 5) {
    // rounded patch, half sizes a and b
    const n = 32,
      I = [],
      O = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 6.2832,
        c = Math.cos(t),
        s = Math.sin(t),
        q = 1 / Math.pow(Math.abs(c) ** sq + Math.abs(s) ** sq, 1 / sq),
        j = 1 + (this.rnd() - 0.5) * wob * 0.22;
      I.push([u + c * q * a * j, v + s * q * b * j]);
      O.push([u + c * q * (a * j + f), v + s * q * (b * j + f)]);
    }
    const S = this.out.soft,
      put = ([x, y], k) => {
        const p = this.p(x, 0, y);
        S.push(p[0], p[2], ...col.map((c, i) => c * 0.9 + this.own[i] * 0.1), k * 255);
      };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      put([u, v], alpha);
      put(I[i], alpha);
      put(I[j], alpha);
      put(I[i], alpha);
      put(O[i], 0);
      put(O[j], 0);
      put(I[i], alpha);
      put(O[j], 0);
      put(I[j], alpha);
    }
  }
  drive(u, v0, w = 3.4) {
    this.soft(u, (v0 + this.F + 1.4) / 2, w / 2, (this.F + 1.4 - v0) / 2, G.drive, 0.95, 0.5, 0.05, 14);
    for (const s of [-0.8, 0.8]) this.soft(u + s, (v0 + this.F) / 2, 0.22, (this.F - v0) / 2, G.oil, 0.22, 0.3);
  }
  walk(u, v0) {
    this.soft(u, (v0 + this.F + 1) / 2, 0.75, (this.F + 1 - v0) / 2, G.walk, 0.95, 0.2, 0.1);
  }
  // ---- yard things ----
  shrub(u, v, r = 0.8, h = r * 1.7) {
    this.tank(u, v, r * 0.86, 0, h * 0.55, LEAF, 7);
    this.tank(
      u,
      v,
      r,
      h * 0.2,
      h * 0.62,
      LEAF.map((c) => c * 1.12),
      7,
    );
    this.tank(
      u,
      v,
      r * 0.6,
      h * 0.6,
      h,
      LEAF.map((c) => c * 1.25),
      7,
    );
  }
  hedge(u0, v0, u1, v1) {
    const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / 1.5));
    for (let i = 0; i <= n; i++)
      this.shrub(u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n, 0.8 + this.rnd() * 0.25, 1.5 + this.rnd() * 0.5);
  }
  bed(u, v, w) {
    this.soft(u, v, w, 0.6, G.dirt, 0.95, 0.2);
    for (let i = -w + 0.4; i < w; i += 0.75) {
      this.tank(u + i, v, 0.3, 0, 0.6, LEAF, 5);
      this.box(
        u + i - 0.14,
        v - 0.14,
        u + i + 0.14,
        v + 0.14,
        0.6,
        0.86,
        this.pick([[224, 80, 92], [246, 196, 62], [236, 236, 228], this.own]),
      );
    }
  }
  picket(u0, v0, u1, v1, col = C.white, h = 1.1) {
    const L = Math.hypot(u1 - u0, v1 - v0),
      n = Math.max(1, Math.round(L / 1.1)),
      at = (k) => [u0 + (u1 - u0) * k, v0 + (v1 - v0) * k];
    for (let i = 0; i <= n; i++) {
      const [u, v] = at(i / n);
      this.bar([u, 0, v], [u, h, v], 0.2, col);
    }
    for (const y of [h * 0.35, h * 0.78]) this.bar([u0, y, v0], [u1, y, v1], 0.12, col);
  }
  board(u0, v0, u1, v1, h = 1.8, col = CEDAR) {
    const L = Math.hypot(u1 - u0, v1 - v0),
      n = Math.max(1, Math.round(L / 2.2));
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        A = [u0 + (u1 - u0) * a, v0 + (v1 - v0) * a],
        B = [u0 + (u1 - u0) * b, v0 + (v1 - v0) * b],
        k = 0.9 + this.rnd() * 0.18;
      this.box(
        Math.min(A[0], B[0]) - 0.07,
        Math.min(A[1], B[1]) - 0.07,
        Math.max(A[0], B[0]) + 0.07,
        Math.max(A[1], B[1]) + 0.07,
        0,
        h,
        col.map((c) => c * k),
      );
      this.bar(
        [A[0], 0, A[1]],
        [A[0], h + 0.2, A[1]],
        0.22,
        col.map((c) => c * 0.8),
      );
    }
  }
  back(kind = 'board') {
    const a = this.W - 0.6,
      b = -this.F + 0.6,
      m = this.F * 0.15;
    if (kind === 'link') {
      this.fence(-a, b, a, this.F - 1.2, 3.4);
      return;
    }
    this.board(-a, b, a, b);
    this.board(-a, b, -a, m);
    this.board(a, b, a, m);
  }
  barrel(u, v, col = this.own, y = 0) {
    this.tank(u, v, 0.42, y, y + 1.15, col, 8);
    this.tank(
      u,
      v,
      0.45,
      y + 0.5,
      y + 0.6,
      col.map((c) => c * 0.7),
      8,
    );
  }
  crate(u, v, s = 1, y = 0, col = C.wood) {
    this.box(u - s / 2, v - s / 2, u + s / 2, v + s / 2, y, y + s * 0.85, col);
    this.box(
      u - s / 2 - 0.05,
      v - s / 2 - 0.05,
      u + s / 2 + 0.05,
      v + s / 2 + 0.05,
      y + s * 0.34,
      y + s * 0.48,
      col.map((c) => c * 0.75),
    );
  }
  tires(u, v, n = 4) {
    for (let i = 0; i < n; i++) this.tank(u + (this.rnd() - 0.5) * 0.15, v, 0.55, i * 0.32, i * 0.32 + 0.28, C.black, 9);
  }
  tube(a, b, r, col, n = 9) {
    // round pipe at any angle
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d) || 1,
      k = d.map((q) => q / l),
      X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let s = X(k, Math.abs(k[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const m = Math.hypot(...s);
    s = s.map((q) => q / m);
    const w = X(k, s),
      q = (e, i, f = 1) => {
        const t = (i / n) * 6.2832;
        return this.p(...e.map((c, j) => c + (s[j] * Math.cos(t) + w[j] * Math.sin(t)) * r * f));
      },
      mid = this.p(...a.map((c, j) => (c + b[j]) / 2));
    for (let i = 0; i < n; i++) this.face([q(a, i), q(a, i + 1), q(b, i + 1), q(b, i)], mid, col, WALL);
    for (const [e, c] of [
      [a, 0.85],
      [b, 0.35],
    ])
      this.face(
        Array.from({ length: n }, (_, i) => q(e, i)),
        mid,
        col.map((x) => x * c),
        WALL,
      );
    this.top = Math.max(this.top, a[1], b[1]);
  }
  bags(u, v, r, a0 = 0, a1 = 6.2832, rows = 3) {
    for (let y = 0; y < rows; y++) {
      const n = Math.max(3, Math.round((r * (a1 - a0)) / 1.05));
      for (let i = 0; i < n; i++) {
        const t = a0 + ((a1 - a0) * (i + (y % 2) * 0.5)) / n,
          e = 0.46 / r,
          k = 0.9 + this.rnd() * 0.16,
          q = r - y * 0.1;
        this.drum(
          [u + Math.cos(t - e) * q, y * 0.5 + 0.28, v + Math.sin(t - e) * q],
          [u + Math.cos(t + e) * q, y * 0.5 + 0.28, v + Math.sin(t + e) * q],
          0.32,
          SAND.map((c) => c * k),
          6,
        );
      }
    }
  }
  lights(a, b, n = 9) {
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * 3.14) * 0.7, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const p = at(i / n),
        q = at((i + 1) / n),
        m = at((i + 0.5) / n);
      this.bar(p, q, 0.07, C.black);
      this.box(m[0] - 0.16, m[2] - 0.16, m[0] + 0.16, m[2] + 0.16, m[1] - 0.38, m[1] - 0.05, WARM, LAMP);
    }
  }
  pole(u, v, h = 5) {
    this.bar([u, 0, v], [u, h, v], 0.2, IRON);
    this.box(u - 0.7, v - 0.25, u + 0.7, v + 0.35, h, h + 0.45, WARM, LAMP, IRON);
  }
  pennant(u, v, h = 7) {
    this.bar([u, 0, v], [u, h, v], 0.18, C.white);
    this.tank(u, v, 0.2, h, h + 0.3, C.yellow, 6);
    const f = [
      [0.1, h - 2.1],
      [3.4, h - 2.3],
      [3.4, h - 0.2],
      [0.1, h],
    ].map(([a, y]) => this.p(u + a, y, v));
    this.face(f, this.p(u, h, v - 5), this.own);
    this.face(f, this.p(u, h, v + 5), this.own);
    this.top = Math.max(this.top, h);
  }
  awning(u0, u1, v, y, out = 1.7) {
    const n = Math.max(3, Math.round((u1 - u0) / 1.1));
    for (let i = 0; i < n; i++) {
      const a = u0 + ((u1 - u0) * i) / n,
        b = u0 + ((u1 - u0) * (i + 1)) / n,
        c = i % 2 ? C.white : this.own;
      this.face([this.p(a, y, v), this.p(b, y, v), this.p(b, y - 0.9, v + out), this.p(a, y - 0.9, v + out)], this.p(a, y - 5, v), c);
      this.face(
        [this.p(a, y - 0.9, v + out), this.p(b, y - 0.9, v + out), this.p(b, y - 1.3, v + out), this.p(a, y - 1.3, v + out)],
        this.p(a, y, v - 2),
        c.map((q) => q * 0.88),
      );
    }
  }
  porch(u0, u1, v, out = 2, roof = GREY) {
    this.box(u0, v, u1, v + out, 0, 0.45, CEDAR);
    this.box((u0 + u1) / 2 - 0.9, v + out, (u0 + u1) / 2 + 0.9, v + out + 0.6, 0, 0.22, CEDAR);
    const n = Math.max(2, Math.round((u1 - u0) / 2.6));
    for (let i = 0; i <= n; i++) {
      const u = u0 + 0.15 + ((u1 - u0 - 0.3) * i) / n;
      this.bar([u, 0.45, v + out - 0.15], [u, 2.75, v + out - 0.15], 0.2, C.white);
    }
    for (const [a, b] of [
      [u0, (u0 + u1) / 2 - 0.9],
      [(u0 + u1) / 2 + 0.9, u1],
    ])
      if (b > a) this.bar([a, 1.25, v + out - 0.15], [b, 1.25, v + out - 0.15], 0.12, C.white);
    this.face(
      [this.p(u0 - 0.3, 3.5, v), this.p(u1 + 0.3, 3.5, v), this.p(u1 + 0.3, 2.75, v + out + 0.3), this.p(u0 - 0.3, 2.75, v + out + 0.3)],
      this.p(0, -9, v),
      roof,
    );
    this.box(u0 - 0.3, v + out + 0.15, u1 + 0.3, v + out + 0.32, 2.55, 2.8, C.white);
  }
  shed(u, v, w = 3, d = 2.6, wall = SAGE) {
    this.true(() => this.roofed('shed', u - w / 2, v - d / 2, u + w / 2, v + d / 2, 2.3, GREY, wall));
  }
  fire(u, v) {
    this.soft(u, v, 1.6, 1.6, G.ash, 0.8, 1);
    for (let i = 0; i < 8; i++)
      this.box(
        u + Math.cos(i * 0.785) * 0.85 - 0.22,
        v + Math.sin(i * 0.785) * 0.85 - 0.22,
        u + Math.cos(i * 0.785) * 0.85 + 0.22,
        v + Math.sin(i * 0.785) * 0.85 + 0.22,
        0,
        0.4,
        [132, 130, 126],
      );
    this.bar([u - 0.5, 0.25, v - 0.3], [u + 0.5, 0.3, v + 0.3], 0.22, TIMBER);
    this.puff(u, 0.5, v, 0.7, 1);
  }
  chair(u, v, s = 1, col = this.own) {
    this.box(u - 0.35, v - 0.35, u + 0.35, v + 0.35, 0.35, 0.5, col);
    this.box(u - 0.35, v - 0.38 * s - 0.06, u + 0.35, v - 0.38 * s + 0.06, 0.5, 1.2, col);
  }
  table(u, v) {
    this.box(u - 1.1, v - 0.45, u + 1.1, v + 0.45, 0.72, 0.86, CEDAR);
    for (const s of [-0.9, 0.9]) this.box(u - 1.1, v + s - 0.18, u + 1.1, v + s + 0.18, 0.38, 0.5, CEDAR);
    for (const s of [-0.7, 0.7])
      (this.bar([u + s, 0, v - 0.7], [u + s, 0.75, v + 0.2], 0.12, TIMBER),
        this.bar([u + s, 0, v + 0.7], [u + s, 0.75, v - 0.2], 0.12, TIMBER));
  }
  pickup(u, v, across = true, col = this.pick([this.own, C.red, C.blue, C.white, C.black])) {
    // nose toward the street
    const b = (a0, a1, w, y0, y1, c, st, rf) =>
      across ? this.box(u - w, v + a0, u + w, v + a1, y0, y1, c, st, rf) : this.box(u + a0, v - w, u + a1, v + w, y0, y1, c, st, rf);
    for (const a of [-1.7, 1.6])
      for (const s of [-0.86, 0.86]) {
        const q = across ? [u + s, v + a] : [u + a, v + s];
        this.box(
          q[0] - (across ? 0.16 : 0.42),
          q[1] - (across ? 0.42 : 0.16),
          q[0] + (across ? 0.16 : 0.42),
          q[1] + (across ? 0.42 : 0.16),
          0,
          0.84,
          C.black,
        );
      }
    b(-2.8, 2.8, 0.92, 0.5, 1.15, col);
    b(-0.5, 1.2, 0.84, 1.15, 1.95, C.dark, WALL, col);
    b(
      -2.75,
      -0.55,
      0.9,
      1.15,
      1.42,
      col,
      WALL,
      col.map((c) => c * 0.55),
    );
    b(2.72, 2.86, 0.8, 0.62, 0.9, WARM, LAMP);
    this.mass(u - (across ? 1 : 2.8), v - (across ? 2.8 : 1), u + (across ? 1 : 2.8), v + (across ? 2.8 : 1), 1.6);
  }
  net(u, v) {
    for (const s of [-0.9, 0.9]) {
      this.bar([u + s, 0, v], [u + s, 1.2, v], 0.12, C.red);
      this.bar([u + s, 1.2, v], [u + s, 0, v - 0.9], 0.08, C.white);
    }
    this.bar([u - 0.9, 1.2, v], [u + 0.9, 1.2, v], 0.12, C.red);
  }
  bin(u, v, col = [58, 96, 78]) {
    this.box(u - 1.2, v - 0.75, u + 1.2, v + 0.75, 0.15, 1.35, col);
    this.box(u - 1.25, v - 0.8, u + 1.25, v + 0.8, 1.35, 1.5, C.black);
  }
  man(u, v, tier = 0, a = 0) {
    // a neighbour on watch
    const cloth = [
        this.pick([
          [168, 52, 44],
          [52, 84, 130],
          [200, 110, 40],
          [70, 104, 66],
        ]),
        [106, 108, 74],
        [78, 86, 62],
      ][tier],
      c = Math.cos(a),
      s = Math.sin(a);
    for (const q of [-0.17, 0.17]) this.box(u + q - 0.13, v - 0.15, u + q + 0.13, v + 0.15, 0, 0.9, tier ? [92, 90, 66] : [54, 66, 88]);
    this.box(u - 0.36, v - 0.22, u + 0.36, v + 0.22, 0.9, 1.6, cloth);
    if (tier) this.box(u - 0.3, v - 0.27, u + 0.3, v + 0.27, 1, 1.5, [58, 62, 50]);
    this.box(u - 0.17, v - 0.17, u + 0.17, v + 0.17, 1.6, 2, [214, 164, 128]);
    this.box(u - 0.23, v - 0.23, u + 0.23, v + 0.3, 1.9, 2.12, tier ? [74, 80, 58] : this.own);
    this.bar([u - c * 0.35, 1.05, v + 0.32], [u + c * 0.7, 1.5, v + 0.34 + s * 0.4], 0.1, C.black);
  }
  wire(u0, v0, u1, v1) {
    const n = Math.max(2, Math.round(Math.hypot(u1 - u0, v1 - v0) / 0.8)),
      p = (i) => {
        const t = i * 2.1;
        return [u0 + ((u1 - u0) * i) / n, 0.6 + Math.sin(t) * 0.45, v0 + ((v1 - v0) * i) / n + Math.cos(t) * 0.4];
      };
    for (let i = 0; i < n; i++) this.bar(p(i), p(i + 1), 0.08, C.steel);
  }
  wall(u0, u1, v) {
    const n = Math.max(1, Math.round((u1 - u0) / 2.4)),
      w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const a = u0 + i * w;
      this.box(a + 0.08, v - 0.4, a + w - 0.08, v + 0.4, 0, 0.4, C.concrete);
      this.box(a + 0.08, v - 0.2, a + w - 0.08, v + 0.2, 0.4, 1.25, C.concrete);
      if (i % 2) this.box(a + 0.3, v + 0.2, a + w - 0.3, v + 0.23, 0.6, 0.95, this.own);
    }
  }
  net2(u, v, a, b, h = 3) {
    const N = 5,
      y = (i, j) => h - 0.55 * Math.sin((i / N) * 3.14) * Math.sin((j / N) * 3.14);
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      this.bar([u + i * a, 0, v + j * b], [u + i * a, h, v + j * b], 0.16, TIMBER);
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const q = (e, f) => this.p(u - a + (2 * a * e) / N, y(e, f), v - b + (2 * b * f) / N);
        this.face(
          [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)],
          this.p(u, -9, v),
          this.pick([
            [92, 100, 64],
            [112, 112, 76],
            [74, 84, 56],
          ]),
        );
      }
  }
  win(k, u0, v0, u1, v1, y0, y1, floors = 1, bay = 2.8) {
    windows(this.S, this.tile, ...this.side(k, u0, v0, u1, v1), { y0, y1, floors, bay, seed: this.seed });
  }
}

const ART = {
  ...LEVELS, // every other building is in street-levels.js
  ...GUNART,
  cannon(P, l, W, F) {
    // seven guns: a welded pipe on farm wheels up to a twin gun on a concrete fort. The gun itself is drawn apart so it can turn and kick
    const v = 3.6,
      OL = [98, 108, 66],
      SD = [180, 160, 116],
      CON = [172, 170, 162],
      ring = (n, r, h, t, c, st = WALL, gap = -1) => {
        for (let i = 0; i < n; i++) {
          if (i === gap) continue;
          const A = (i / n) * 6.2832 + 0.2,
            B = ((i + 1) / n) * 6.2832 + 0.2,
            q = (t, r, y) => P.p(Math.cos(t) * r, y, v + Math.sin(t) * r),
            mid = P.p(Math.cos((A + B) / 2) * (r - t / 2), h / 2, v + Math.sin((A + B) / 2) * (r - t / 2)),
            k = c.map((x) => x * (i % 2 ? 1 : 0.94)),
            a = A + 0.015,
            b = B - 0.015;
          P.face([q(a, r, 0), q(b, r, 0), q(b, r - 0.25, h), q(a, r - 0.25, h)], mid, k, st);
          P.face(
            [q(a, r - t, 0), q(b, r - t, 0), q(b, r - t, h), q(a, r - t, h)],
            mid,
            k.map((x) => x * 0.8),
            st,
          );
          P.face(
            [q(a, r - 0.25, h), q(b, r - 0.25, h), q(b, r - t, h), q(a, r - t, h)],
            P.p(0, -9, v),
            k.map((x) => Math.min(255, x * 1.08)),
            WALL,
          );
          for (const e of [a, b])
            P.face(
              [q(e, r, 0), q(e, r - t, 0), q(e, r - t, h), q(e, r - 0.25, h)],
              mid,
              k.map((x) => x * 0.72),
              WALL,
            );
        }
        P.mass(-r * 0.8, v - r * 0.8, r * 0.8, v + r * 0.8, h);
      };
    P.back();
    P.soft(0, v, 9.4, 8, G.dirt, 0.9, 2.4);
    P.soft(0, v, 5.6, 5, G.worn, 0.5, 1.6);
    P.drive(W - 2.2, -4, 3);
    P.pickup(W - 2.4, -5, true, l >= 3 ? OL : [150, 78, 52]);
    // what stands behind the gun: a neighbour's house, then a taped-up one, then an ammo bunker, then a command post
    if (l <= 2) {
      P.roofed('house', -W + 2.4, -F + 2.4, W - 5, -5.4, 2.9, BROWN, SAGE);
      P.walk(-9.4, -4.6);
      P.bed(-3, -4.8, 2.2);
    } else if (l <= 4) {
      P.roofed('house', -W + 2.4, -F + 2.4, W - 5, -5.4, 3, l === 3 ? [92, 96, 74] : GREY, l === 3 ? [150, 146, 116] : [138, 134, 120]);
      for (const u of [-7.6, -3.8, 0.2, 4]) {
        P.box(u - 0.9, -5.4, u + 0.9, -5.26, 1, 2.3, TIMBER);
        P.box(u - 1, -5.26, u + 1, -5.18, 1.5, 1.75, CEDAR);
      }
      P.bags(-4, -6.8, 2.6, 0.35, 2.8, 3);
      if (l === 4) {
        P.box(-2, -10, 2, -8, 4.6, 5.2, CEDAR);
        P.bags(0, -9, 1.7, 0, 6.28, 2);
      }
    } else {
      const c = l < 7 ? OL : CON;
      P.drum([-W + 3, 0.2, -9], [W - 5.6, 0.2, -9], 3.9, c, 18);
      for (let i = 0; i < 5; i++)
        P.drum(
          [-W + 3.6 + i * 3.4, 0.2, -9],
          [-W + 3.9 + i * 3.4, 0.2, -9],
          4.05,
          c.map((x) => x * 0.8),
          18,
        );
      P.box(-3, -5.6, 1, -4.6, 0, 3.4, CON);
      P.box(-2.2, -4.62, 0.2, -4.5, 0, 2.6, IRON);
      P.box(-2.2, -4.52, 0.2, -4.46, 1.9, 2.4, C.yellow);
      P.mass(-W + 3, -12.4, W - 5.6, -5.6, 4);
      if (l >= 6) {
        P.bar([-7, 3.8, -9], [-7, 9.5, -9], 0.2, C.steel);
        P.box(-7.2, -9.2, -6.8, -8.8, 9.4, 9.9, C.red, LAMP);
      }
      if (l === 7) {
        P.box(-5, -11, 3, -7, 3.6, 6.4, CON);
        P.box(-5.1, -7.05, 3.1, -6.9, 4.8, 5.7, C.dark);
        P.box(-5.4, -11.3, 3.4, -6.7, 6.4, 6.8, P.own);
      }
    }
    const H = [0.4, 0.5, 0.6, 1, 1.1, 1.3, 2.6][l - 1]; // how high the gun sits
    if (l === 1) {
      for (let i = -3; i <= 3; i++) P.box(-2.7, v + i * 0.8 - 0.36, 2.7, v + i * 0.8 + 0.36, 0, 0.36, i % 2 ? C.wood : CEDAR);
      P.bags(0, v + 0.4, 5, 0.15, 3, 2);
      P.crate(-4.6, 0, 1.3);
      P.tires(4.7, 0.4, 3);
      P.barrel(5.6, 2, [160, 74, 46]);
    }
    if (l === 2) {
      P.tank(0, v, 4.7, 0, 0.42, [186, 182, 168], 8);
      P.tank(0, v, 3.4, 0.4, 0.5, [206, 202, 188], 8);
      P.bags(0, v, 5.7, -0.95, 4.1, 3);
      for (const [u, y] of [
        [0, 0],
        [0.8, 0],
        [1.6, 0],
        [0.4, 0.62],
        [1.2, 0.62],
        [0.8, 1.24],
      ])
        P.tank(6.4 + u, 0, 0.4, y, y + 0.62, C.black, 9);
      P.crate(-7, 0.6, 1.5);
      P.crate(-7, 2.3, 1.2);
    }
    if (l === 3) {
      P.tank(0, v, 4.6, 0, 0.5, TIMBER, 22);
      P.bags(0, v, 6.3, -1.05, 4.2, 5);
      for (let i = 0; i < 9; i++) {
        const t = -1 + i * 0.64;
        P.bar([Math.cos(t) * 6.9, 0, v + Math.sin(t) * 6.9], [Math.cos(t) * 6.9, 2.9, v + Math.sin(t) * 6.9], 0.34, TIMBER);
      }
      for (let i = 0; i < 4; i++) P.crate(-9.4 + (i % 2) * 1.5, -1 + (i >> 1) * 1.6, 1.35, 0, OL);
      P.crate(-9.1, -0.6, 1.2, 1.15, OL);
      P.wire(-9, F - 1.6, 9, F - 1.6);
    }
    if (l === 4) {
      P.tank(0, v, 5, 0, 0.9, CON, 24);
      P.tank(0, v, 3.6, 0.9, 1, IRON, 24);
      ring(12, 7, 1.9, 1.1, CON, STUCCO, 8);
      P.wall(-W + 1, -5.4, F - 1);
      P.wall(5.4, W - 1, F - 1);
      for (let i = 0; i < 7; i++) {
        P.tank(-9.6 + i * 0.62, -1.6, 0.27, 0, 1.6, [196, 160, 70], 8);
        P.tank(-9.6 + i * 0.62, -1.6, 0.2, 1.6, 2.1, IRON, 8);
      }
      P.pole(-9.6, 8);
      P.pole(9.6, 8);
    }
    if (l === 5) {
      P.tank(0, v, 5.4, 0, 1, CON, 24);
      P.tank(0, v, 4, 1, 1.12, IRON, 24);
      ring(14, 7.6, 2.6, 1.5, CON, STUCCO, 9);
      for (let i = 0; i < 14; i += 2) {
        const t = (i / 14) * 6.2832 + 0.42;
        P.box(Math.cos(t) * 7 - 0.5, v + Math.sin(t) * 7 - 0.5, Math.cos(t) * 7 + 0.5, v + Math.sin(t) * 7 + 0.5, 2.6, 2.85, C.yellow);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          P.box(
            s * 10.2 - 0.9,
            2 + i * 2 - 0.95,
            s * 10.2 + 0.9,
            2 + i * 2 + 0.95,
            0,
            1.9,
            SD.map((x) => x * (0.92 + i * 0.05)),
          );
      P.pole(-9.6, F - 2, 6);
      P.pole(9.6, F - 2, 6);
    }
    if (l === 6) {
      P.tank(0, v, 5.8, 0, 1.2, [120, 124, 128], 24);
      P.tank(0, v, 4.4, 1.2, 1.32, C.yellow, 24);
      ring(16, 8.2, 2.9, 1.5, [112, 118, 122], WALL, 10);
      for (let i = 0; i < 16; i++)
        if (i !== 10) {
          const t = ((i + 0.5) / 16) * 6.2832 + 0.2;
          P.tube([Math.cos(t) * 8, 1.6, v + Math.sin(t) * 8], [Math.cos(t) * 9.7, 2.4, v + Math.sin(t) * 9.7], 0.34, C.steel, 6);
          P.tube([Math.cos(t) * 9.6, 2.35, v + Math.sin(t) * 9.6], [Math.cos(t) * 10.6, 2.8, v + Math.sin(t) * 10.6], 0.13, C.white, 5);
        }
      P.net2(W - 3.4, 1.4, 2.6, 3, 3.6);
    }
    if (l === 7) {
      P.tank(0, v, 9, 0, 1.4, CON, 8);
      P.tank(0, v, 7.4, 1.4, 2.5, [150, 150, 146], 8);
      P.tank(0, v, 7.55, 2.1, 2.35, [236, 178, 44], 8);
      P.tank(0, v, 4.9, 2.5, 2.7, IRON, 24);
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * 6.2832;
        P.box(Math.cos(t) * 8.2 - 0.6, v + Math.sin(t) * 8.2 - 0.6, Math.cos(t) * 8.2 + 0.6, v + Math.sin(t) * 8.2 + 0.6, 1.4, 3, CON);
        P.box(
          Math.cos(t) * 8.2 - 0.3,
          v + Math.sin(t) * 8.2 - 0.3,
          Math.cos(t) * 8.2 + 0.3,
          v + Math.sin(t) * 8.2 + 0.3,
          3,
          3.45,
          WARM,
          LAMP,
        );
      }
      P.mass(-8, v - 8, 8, v + 8, 2.6);
      P.pennant(-W + 1.4, F - 2, 11);
      P.pennant(W - 1.4, F - 2, 11);
      P.tank(7.6, -5.6, 0.3, 0, 5.4, C.steel, 8);
      P.tube([7.6, 5.4, -5.6], [7, 6.4, -4.4], 1.7, C.white, 16);
    }
    // ---- the gun ----
    const S = P.S;
    P.S = P.out.gun = new Builder();
    P.out.gunAt = P.p(0, 0, v);
    const T = (z0, y0, z1, y1, r, c, u = 0, n = 16) => P.tube([u, H + y0, v + z0], [u, H + y1, v + z1], r, c, n),
      bx = (u0, z0, u1, z1, y0, y1, c, s = WALL) => P.box(u0, v + z0, u1, v + z1, H + y0, H + y1, c, s),
      wheel = (u, r, c, z = 0) => {
        P.tube([u - 0.2, H + r, v + z], [u + 0.2, H + r, v + z], r, c, 16);
        for (const e of [-1, 1]) {
          P.tube([u + e * 0.2, H + r, v + z], [u + e * 0.24, H + r, v + z], r * 0.68, l < 3 ? C.wood : C.steel, 14);
          P.tube([u + e * 0.22, H + r, v + z], [u + e * 0.34, H + r, v + z], r * 0.24, P.own, 8);
        }
      };
    if (l === 1) {
      const c = [146, 84, 54];
      for (const s of [-1.35, 1.35]) wheel(s, 1.1, [96, 66, 44]);
      P.bar([0, H + 1.1, v], [0, H, v - 3], 0.5, TIMBER);
      bx(-1.2, -0.3, 1.2, 0.3, 0.9, 1.25, TIMBER);
      T(-1.4, 1.35, 2.9, 2.2, 0.55, c);
      T(2.7, 2.16, 3.1, 2.24, 0.66, [110, 62, 42]);
      T(-1.5, 1.33, -1.1, 1.41, 0.64, [110, 62, 42]);
      T(0.3, 1.68, 0.6, 1.74, 0.62, C.steel);
    }
    if (l === 2) {
      for (const s of [-1.8, 1.8]) wheel(s, 1.5, C.black);
      for (const s of [-0.7, 0.7]) P.bar([s, H + 1.3, v], [s * 1.6, H, v - 4], 0.45, CEDAR);
      bx(-1.6, -0.5, 1.6, 0.5, 1.1, 1.6, P.own);
      T(-1.9, 1.7, 4.2, 2.9, 0.82, IRON);
      T(-2.1, 1.66, -1.4, 1.8, 0.98, C.black);
      T(3.7, 2.8, 4.6, 2.98, 1.08, [112, 116, 122]);
      for (let i = 0; i < 6; i++) {
        const t = i * 1.047;
        bx(
          Math.cos(t) * 1.06 - 0.13,
          3.9,
          Math.cos(t) * 1.06 + 0.13,
          4.5,
          2.88 + Math.sin(t) * 1.06 - 0.13,
          2.88 + Math.sin(t) * 1.06 + 0.13,
          C.yellow,
        );
      }
      T(0.8, 2.23, 1.2, 2.31, 0.92, C.yellow);
    }
    if (l === 3) {
      for (const s of [-2.1, 2.1]) wheel(s, 1.35, C.black);
      for (const s of [-1, 1]) {
        P.bar([s * 0.8, H + 1.2, v - 0.4], [s * 3, H + 0.2, v - 4.6], 0.55, OL);
        bx(s * 3 - 0.5, -5, s * 3 + 0.5, -4.4, 0, 0.7, IRON);
      }
      P.face(
        [P.p(-2.5, H + 0.7, v + 0.9), P.p(2.5, H + 0.7, v + 0.9), P.p(2.1, H + 3.6, v + 0.4), P.p(-2.1, H + 3.6, v + 0.4)],
        P.p(0, H + 1, v - 6),
        OL.map((x) => x * 1.15),
      );
      P.face(
        [P.p(-2.5, H + 0.7, v + 0.84), P.p(2.5, H + 0.7, v + 0.84), P.p(2.1, H + 3.6, v + 0.34), P.p(-2.1, H + 3.6, v + 0.34)],
        P.p(0, H + 1, v + 6),
        OL.map((x) => x * 0.7),
      );
      bx(-2.4, 0.95, -1.4, 1.02, 1.2, 2.2, P.own);
      T(
        -2.2,
        1.75,
        5.8,
        2.7,
        0.6,
        OL.map((x) => x * 0.85),
      );
      T(-1.2, 1.35, 3.2, 1.9, 0.36, C.steel);
      T(5.2, 2.6, 6.2, 2.74, 0.84, IRON);
    }
    if (l === 4) {
      P.tank(0, v, 2.6, H, H + 0.5, IRON, 20);
      for (const s of [-1, 1]) bx(s * 1.2 - 0.25, -1.6, s * 1.2 + 0.25, 1.4, 0.4, 2.7, SD);
      bx(
        -2.6,
        0.9,
        2.6,
        1.15,
        0.6,
        3.5,
        SD.map((x) => x * 1.05),
      );
      bx(-2.6, 1.14, 2.6, 1.2, 2.7, 3.1, P.own);
      T(
        -3,
        2,
        7.6,
        3.1,
        0.62,
        SD.map((x) => x * 0.86),
      );
      T(-3.4, 1.96, -1.8, 2.13, 0.95, IRON);
      T(-1.6, 2.75, 3.6, 3.35, 0.32, C.steel);
      T(-1.6, 1.5, 3.6, 2, 0.32, C.steel);
      T(7.2, 3.06, 8.8, 3.22, 0.95, IRON);
      T(7.75, 3.12, 7.95, 3.14, 1.1, C.black);
      T(8.2, 3.16, 8.4, 3.18, 1.1, C.black);
    }
    if (l === 5) {
      P.tank(0, v, 3.4, H, H + 0.7, IRON, 22);
      bx(-3, -3, 3, 1.4, 0.6, 3.4, OL);
      bx(
        -2.4,
        -2.4,
        2.4,
        0.9,
        3.4,
        3.9,
        OL.map((x) => x * 1.12),
      );
      bx(-3.04, -2, 3.04, -1, 1.2, 2.6, P.own);
      for (const u of [-1.25, 1.25]) {
        T(1, 2, 7.6, 2.9, 0.62, IRON, u);
        T(
          1.2,
          2.03,
          2.6,
          2.24,
          0.95,
          OL.map((x) => x * 0.8),
          u,
        );
        T(7, 2.82, 8.2, 2.98, 0.92, [88, 92, 98], u);
        T(5, 2.55, 5.3, 2.6, 0.78, C.yellow, u);
      }
      bx(-0.6, -1.4, 0.6, -0.2, 3.9, 4.5, IRON);
      bx(-0.35, -0.24, 0.35, -0.16, 4.05, 4.35, WARM, LAMP);
    }
    if (l === 6) {
      const A = [92, 100, 104];
      P.tank(0, v, 4, H, H + 0.8, IRON, 22);
      bx(-3.4, -4, 3.4, 1.2, 0.7, 3.3, A);
      P.face(
        [P.p(-3.4, H + 0.7, v + 1.2), P.p(3.4, H + 0.7, v + 1.2), P.p(2.2, H + 3.3, v + 0.2), P.p(-2.2, H + 3.3, v + 0.2)],
        P.p(0, H, v - 6),
        A.map((x) => x * 1.15),
      );
      bx(
        -2.6,
        -3.4,
        2.6,
        0,
        3.3,
        4.2,
        A.map((x) => x * 1.1),
      );
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          bx(s * 3.4 - 0.3, -3.6 + i * 1.6, s * 3.4 + 0.3, -2.3 + i * 1.6, 0.9, 3, i === 1 ? P.own : A.map((x) => x * 0.8));
      T(0.4, 2.1, 9.4, 3.1, 1, IRON);
      T(
        0.6,
        2.12,
        3,
        2.4,
        1.4,
        A.map((x) => x * 0.85),
      );
      T(
        4.6,
        2.57,
        5.6,
        2.68,
        1.25,
        A.map((x) => x * 0.85),
      );
      T(8.6, 3, 10.4, 3.2, 1.5, [70, 74, 80]);
      T(9.2, 3.07, 9.5, 3.1, 1.62, C.yellow);
      P.tank(1.4, v - 2, 0.8, H + 4.2, H + 4.7, IRON, 12);
      T(-2, 5, 0.8, 5.2, 0.2, C.black, 1.4, 8);
    }
    if (l === 7) {
      const A = [206, 204, 196],
        Y = [236, 178, 44];
      P.tank(0, v, 4.6, H, H + 0.8, IRON, 24);
      bx(-4.2, -4.4, 4.2, 1.6, 0.8, 4, A);
      P.face(
        [P.p(-4.2, H + 0.8, v + 1.6), P.p(4.2, H + 0.8, v + 1.6), P.p(3, H + 4, v + 0.6), P.p(-3, H + 4, v + 0.6)],
        P.p(0, H, v - 6),
        A.map((x) => Math.min(255, x * 1.1)),
      );
      bx(
        -3,
        -3.6,
        3,
        0.2,
        4,
        5.1,
        A.map((x) => x * 0.94),
      );
      bx(-4.26, -2.6, 4.26, -1.4, 0.8, 4.04, P.own);
      bx(-4.3, -2.8, 4.3, -2.6, 0.8, 4.1, Y);
      bx(-4.3, -1.4, 4.3, -1.2, 0.8, 4.1, Y);
      for (const u of [-1.9, 1.9]) {
        T(0.6, 2.4, 11, 3.7, 0.85, [74, 78, 86], u);
        T(
          0.8,
          2.42,
          3.4,
          2.75,
          1.3,
          A.map((x) => x * 0.82),
          u,
        );
        T(5.4, 3, 6, 3.08, 1.06, Y, u);
        T(10, 3.58, 11.8, 3.8, 1.25, [58, 62, 70], u);
        T(10.5, 3.64, 10.8, 3.68, 1.38, Y, u);
      }
      P.tank(-1.6, v - 2, 0.9, H + 5.1, H + 5.8, IRON, 12);
      bx(-2.1, -1.2, -1.1, -1.05, 5.25, 5.7, WARM, LAMP);
      P.bar([2.2, H + 5, v - 3], [2.2, H + 8.4, v - 3], 0.14, C.steel);
    }
    if (l < 3) {
      const p = P.out.gun.p,
        g = P.out.gunAt,
        k = 1.4;
      for (let i = 0; i < p.length; i += 3) {
        p[i] = g[0] + (p[i] - g[0]) * k;
        p[i + 1] = H + (p[i + 1] - H) * k;
        p[i + 2] = g[2] + (p[i + 2] - g[2]) * k;
      }
    }
    P.S = S;
    P.mass(-1.6, v - 1, 1.6, v + 4 + l * 0.5, H + 2.6);
    P.top = Math.max(P.top, H + 5);
  },
  rubble(P, l, W, F) {
    // what is left after it falls
    P.soft(0, -1, 9, 8, G.ash, 0.85, 3, 1);
    P.soft(1, 0, 5, 4, [46, 42, 40], 0.7, 2.4, 1);
    for (const [u0, v0, u1, v1, h] of [
      [-6.5, -6, -6.1, -1, 2.2],
      [-6.5, -6.2, -1, -5.8, 1.6],
      [5.2, -5, 5.6, 1, 1.1],
      [2, -6.2, 5.6, -5.8, 2.6],
    ])
      P.box(u0, v0, u1, v1, 0, h, [116, 98, 84]);
    for (let i = 0; i < 26; i++) {
      const a = P.rnd() * 6.28,
        r = P.rnd() * 6.5,
        u = Math.cos(a) * r,
        v = Math.sin(a) * r - 1,
        k = 0.3 + P.rnd() * 0.6;
      if (i % 3)
        P.box(
          u - k,
          v - k * 0.7,
          u + k,
          v + k * 0.7,
          0,
          k * 0.9,
          P.pick([
            [104, 92, 82],
            [70, 66, 64],
            [134, 78, 60],
            [88, 72, 58],
          ]),
        );
      else P.bar([u, 0.1, v], [u + Math.cos(a * 3) * 2.4, 0.5 + P.rnd() * 1.6, v + Math.sin(a * 3) * 2.4], 0.24, [84, 66, 50]);
    }
    P.puff(-2, 0.8, -2, 1, 1);
    P.puff(3, 0.8, 0, 0.7, 1);
    P.puff(0, 2, -1, 2);
  },
};
function arm(P, t, l, W, F) {
  if (t === 'cannon') {
    const k = l >= 5 ? 2 : l >= 3 ? 1 : 0,
      n = 1 + Math.ceil(l / 2);
    for (let i = 0; i < n; i++)
      P.man(
        ...[
          [-10.8, F - 3],
          [10.6, F - 3],
          [-10.6, 0.4],
          [3.6, -3.6],
          [-1.6, F - 0.6],
        ][i],
        k,
        i,
      );
    return;
  } // neighbours on watch, better geared as it levels up
  const top = { hq: 6, yard: 6, barracks: 8, tower: 7, coil: 4, mg: 4, hid: 3 }[t] || 10,
    f = l / top,
    k = f > 0.7 ? 2 : f > 0.35 ? 1 : 0,
    S = [
      [-7, F - 1.4],
      [4.6, F - 1.2],
      [-W + 1.4, 4],
    ];
  for (let i = 0; i <= k; i++) P.man(...S[i], k, i * 0.9);
}
const BARE = new Set(['rubble', 'mine', 'spikes', 'pit', 'crater', 'empty']); // nobody stands guard here
export function drawStreet(out, r, tile, t, l, seed, own, prog = null) {
  // draws a building and says how tall it stands
  const P = new Lot(out, r, tile, seed, own);
  P.W = r.w / 2;
  P.F = r.d / 2;
  const W = P.W,
    F = P.F;
  if (l) {
    ART[t](P, l, W, F);
    if (!BARE.has(t)) arm(P, t, l, W, F);
  }
  if (prog == null) return P.top;
  if (!l) {
    P.soft(0, 0, W - 2, F - 3, G.dirt, 0.92, 2.4);
    P.drive(W - 5, 4, 4);
    const up = Math.round(prog * 4);
    P.box(-8, -7, 5, 2, 0, 0.3, C.concrete);
    for (let i = 0; i <= 5; i++) for (const v of [-6.8, 1.8]) P.bar([-7.8 + i * 2.52, 0.3, v], [-7.8 + i * 2.52, 3.2, v], 0.2, C.wood);
    for (const v of [-6.8, 1.8]) P.bar([-7.8, 3.2, v], [4.8, 3.2, v], 0.24, C.wood);
    if (up > 0)
      for (let i = 0; i <= 5; i++) for (const s of [-6.8, 1.8]) P.bar([-7.8 + i * 2.52, 3.2, s], [-7.8 + i * 2.52, 5.6, -2.5], 0.2, C.wood);
    if (up > 1) P.box(-7.9, -6.9, 4.9, 1.9, 0.3, 3, [214, 196, 150]);
    if (up > 2) P.roofed('house', -8, -7, 5, 2, 3.1, [150, 142, 128], [214, 200, 160]);
  } else {
    for (let u = -8; u <= 6; u += 3.5) P.bar([u, 0, 4.6], [u, P.top * 0.6, 4.6], 0.18, C.orange);
    for (let y = 2; y < P.top * 0.6; y += 2.2) P.box(-8, 4.1, 6, 5, y, y + 0.14, C.wood);
  }
  P.lumber(-W + 4, F - 4);
  P.crate(W - 9.4, F - 3);
  P.pickup(W - 5, F - 5, true, C.white);
  for (const u of [-W + 1, -5, 1]) {
    P.box(u, F - 1.2, u + 3.4, F - 1, 0.5, 1.1, C.orange);
    P.bar([u + 0.4, 0, F - 1.1], [u + 0.4, 1.1, F - 1.1], 0.14, C.white);
    P.bar([u + 3, 0, F - 1.1], [u + 3, 1.1, F - 1.1], 0.14, C.white);
  }
  return Math.max(P.top, 7);
}

// ---------- walls: free-standing pieces anywhere on the street, six looks you can tell apart from the air. Level 0 = broken ----------
const FH = [2.7, 2.5, 3, 3.8, 3.6, 4.4],
  POST = [
    [150, 100, 54],
    [142, 140, 134],
    [214, 212, 204],
    [70, 76, 86],
    [255, 206, 74],
    [74, 60, 100],
  ];
export function drawWalls(out, L, own) {
  // L = [{ x1, y1, x2, y2, l, c, g }]: c = which ends turn a corner (1 start, 2 end), g = it crosses a street, so it is a gate
  let top = 0;
  for (const w of L) {
    const l = w.l,
      len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1),
      seed = Math.abs(Math.round(w.x1 * 7 + w.y1 * 13)) % 997,
      r = { x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2, a: (Math.atan2(w.y2 - w.y1, w.x2 - w.x1) * 180) / Math.PI, w: len, d: 2 },
      P = new Lot(out, r, 0, seed, own),
      a = -len / 2,
      b = len / 2,
      bx = (t0, t1, v, y0, y1, c, st = WALL, cap) => P.box(t0, -v, t1, v, y0, y1, c, st, cap),
      tk = (t, rr, y0, y1, c, n) => P.tank(t, 0, rr, y0, y1, c, n);
    P.W = len / 2;
    P.F = 1;
    if (!l) {
      for (let k = 0; k < len / 1.4; k++) {
        const t = a + 0.6 + k * 1.4,
          e = 0.25 + P.rnd() * 0.35,
          v = (P.rnd() - 0.5) * 2.4;
        P.box(t - e, v - e, t + e, v + e, 0, e, [118, 108, 96]);
      }
      continue;
    }
    const h = FH[l - 1];
    P.mass(a, -0.5, b, 0.5, h);
    top = Math.max(top, h);
    if (w.g) gate(P, a, b, h, l, own);
    else if (l === 1) {
      const n = Math.max(2, Math.round(len / 1.05));
      for (let k = 0; k < n; k++) {
        const t = a + ((k + 0.5) * len) / n,
          e = 0.92 + P.rnd() * 0.14,
          c = [166, 112, 62].map((q) => q * (0.86 + P.rnd() * 0.26));
        tk(t, 0.5, 0, h * e, c, 7);
        tk(t, 0.3, h * e, h * e + 0.4, [214, 170, 108], 6);
      }
      bx(a, b, 0.62, h * 0.52, h * 0.52 + 0.34, [226, 206, 150]);
    } else if (l === 2) {
      const n = Math.max(2, Math.round(len / 1.5));
      for (let k = 0; k < n; k++) {
        const t = a + (k * len) / n,
          v = len / n,
          j = P.rnd(),
          tone = (c) => c.map((q) => q * (0.88 + P.rnd() * 0.24));
        bx(t + 0.05, t + v - 0.05, 0.72, 0, 1.15 + j * 0.3, tone([132, 130, 124]));
        bx(t + v * 0.18, t + v * 0.92, 0.56, 1.15 + j * 0.3, h - P.rnd() * 0.5, tone([156, 153, 144]));
      }
    } else if (l === 3) {
      const n = Math.max(1, Math.round(len / 4.2));
      for (let k = 0; k < n; k++) {
        const v = len / n,
          t = a + k * v;
        bx(t + 0.06, t + v - 0.06, 0.95, 0, 0.7, [176, 174, 166], STUCCO);
        bx(t + 0.06, t + v - 0.06, 0.6, 0.7, h, [204, 202, 194], STUCCO);
        bx(t + 0.6, t + v - 0.6, 0.64, 1.5, 2, [226, 176, 40]);
      }
      bx(a, b, 0.7, h, h + 0.25, [222, 220, 212]);
    } else if (l === 4) {
      bx(a, b, 0.55, 0, h, [92, 100, 110], METAL);
      for (const t of [a + 0.35, 0, b - 0.35]) bx(t - 0.35, t + 0.35, 0.85, 0, h + 0.55, [66, 72, 80]);
      bx(a, b, 0.62, h - 0.7, h - 0.35, [150, 158, 168]);
      bx(a, b, 0.62, 0.5, 0.85, [150, 158, 168]);
      for (let k = 0; k < len; k++) P.bar([a + k + 0.5, h, 0], [a + k + 0.5, h + 0.7, 0], 0.16, [120, 126, 134]);
    } else if (l === 5) {
      bx(a, b, 0.8, 0, 1, [150, 104, 28]);
      bx(a, b, 0.6, 1, h, [246, 188, 46]);
      bx(a, b, 0.78, h, h + 0.35, [255, 222, 112]);
      for (const t of [a + 0.7, 0, b - 0.7]) {
        bx(t - 0.55, t + 0.55, 1, 0, h - 0.4, [224, 160, 30]);
        bx(t - 0.4, t + 0.4, 0.7, h + 0.35, h + 1.05, [255, 226, 126]);
      }
    } else {
      bx(a, b, 0.95, 0, 1.1, [58, 50, 76]);
      bx(a, b, 0.62, 1.1, h - 0.6, [150, 62, 214]);
      bx(a, b, 0.7, 2.1, 2.45, [244, 150, 255], LAMP);
      const n = Math.max(2, Math.round(len / 2.1));
      for (let k = 0; k < n; k++) {
        const t = a + ((k + 0.5) * len) / n;
        tk(t, 0.75, 0, h - 0.2, [176, 72, 236], 5);
        tk(t, 0.42, h - 0.2, h + 1.1, [226, 140, 255], 5);
      }
    }
    for (const [t, on] of [
      [a, w.c & 1],
      [b, w.c & 2],
    ])
      if (on || w.g) {
        const e = l === 1 ? 0.75 : 0.95;
        P.box(t - e, -e, t + e, e, 0, h + 0.5, POST[l - 1]);
        if (l === 1) P.box(t - 0.95, -0.95, t + 0.95, 0.95, h + 0.5, h + 0.75, [214, 170, 108]);
        if (l > 4) P.box(t - 0.5, -0.5, t + 0.5, 0.5, h + 0.5, h + 1.3, l === 6 ? [244, 150, 255] : WARM, LAMP);
      }
  }
  return top;
}
function gate(P, a, b, h, l, own) {
  // two leaves with cross braces and a stripe in the owner's colour, made of what the wall is made of
  const c = [
      [150, 100, 54],
      [128, 90, 54],
      [120, 126, 130],
      [84, 92, 102],
      [214, 158, 40],
      [112, 52, 166],
    ][l - 1],
    t = [
      [206, 160, 100],
      [96, 94, 90],
      [226, 176, 40],
      [170, 178, 188],
      [255, 226, 126],
      [244, 150, 255],
    ][l - 1];
  for (const [p, q] of [
    [a + 0.7, -0.12],
    [0.12, b - 0.7],
  ]) {
    if (q - p < 0.6) continue;
    P.box(p, -0.22, q, 0.22, 0.35, h - 0.25, c, l > 2 ? METAL : WALL);
    for (const y of [0.55, h - 0.75]) P.box(p, -0.34, q, 0.34, y, y + 0.32, t);
    for (const v of [-0.34, 0.34]) P.bar([p, 0.7, v], [q, h - 0.6, v], 0.26, t);
  }
  P.box(a + 0.7, -0.3, b - 0.7, 0.3, h * 0.52, h * 0.52 + 0.3, own);
}

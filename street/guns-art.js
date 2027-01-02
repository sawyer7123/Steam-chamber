// The machine gun nest, the hidden gun and the traps, drawn the same way as every other building on the street. u runs along the street, v toward it, metres.
// The part that turns goes in P.out.gun, like the cannon's (see gunMesh in base.js).
import { C } from './home-art.js';
import { Builder } from './builder.js';
const WALL = 3,
  METAL = 7,
  LAMP = 9,
  BRICK = 11,
  STUCCO = 12,
  WARM = [255, 214, 140],
  TAU = 6.2832;
const TIMBER = [132, 98, 66],
  CEDAR = [168, 122, 78],
  OL = [98, 108, 66],
  SD = [186, 166, 122],
  CON = [178, 176, 168],
  DARK = [62, 68, 78],
  IRON = [66, 70, 76],
  GOLD = [184, 146, 70],
  BRASS = [206, 164, 72],
  SAGE = [158, 168, 140],
  GREY = [104, 106, 112],
  RUST = [150, 86, 54],
  DIRT = [128, 102, 70],
  WORN = [140, 122, 78],
  SOIL = [92, 70, 48],
  HOLE = [34, 28, 24];
const k = (c, f) => c.map((x) => Math.min(255, x * f));

function gun(P, H, v, fn) {
  const S = P.S,
    q = (z, y) => [0, H + y, v + z];
  P.S = P.out.gun = new Builder();
  P.out.gunAt = P.p(0, H, v);
  fn(
    (z0, y0, z1, y1, r, c, u = 0, n = 14) => {
      const a = q(z0, y0),
        b = q(z1, y1);
      a[0] = b[0] = u;
      P.tube(a, b, r, c, n);
    },
    (u0, z0, u1, z1, y0, y1, c, s = WALL) => P.box(u0, v + z0, u1, v + z1, H + y0, H + y1, c, s),
    (pts, away, c) =>
      P.face(
        pts.map(([u, y, z]) => P.p(u, H + y, v + z)),
        P.p(away[0], H + away[1], v + away[2]),
        c,
      ),
  );
  P.S = S;
  P.mass(-1.4, v - 1.4, 1.4, v + 3, H + 2);
}
const plate = (F, w, y0, y1, z, c) => {
  // a sloped steel shield, both faces
  F(
    [
      [-w, y0, z],
      [w, y0, z],
      [w * 0.8, y1, z - 0.7],
      [-w * 0.8, y1, z - 0.7],
    ],
    [0, y0, z - 6],
    c,
  );
  F(
    [
      [-w, y0, z - 0.06],
      [w, y0, z - 0.06],
      [w * 0.8, y1, z - 0.76],
      [-w * 0.8, y1, z - 0.76],
    ],
    [0, y0, z + 6],
    k(c, 0.68),
  );
};
function mg(T, B, u, L, r, y, c) {
  // one machine gun: receiver, fat cooling jacket with rings, barrel, cone, ammo box and belt
  B(u - r * 1.5, -2.2, u + r * 1.5, 0.6, y - r * 1.3, y + r * 1.5, k(c, 0.9));
  T(0.5, y, L * 0.62, y + 0.12, r, c, u);
  for (let i = 0; i < 5; i++) T(0.9 + i * L * 0.11, y + 0.02 * i, 1.12 + i * L * 0.11, y + 0.02 * i, r * 1.22, k(c, 0.7), u);
  T(L * 0.6, y + 0.12, L, y + 0.2, r * 0.5, k(c, 0.6), u);
  T(L - 0.1, y + 0.2, L + 0.55, y + 0.22, r * 0.85, k(c, 0.45), u);
  B(u + r * 1.5, -1.6, u + r * 1.5 + 0.9, -0.2, y - 1, y + 0.35, OL);
  for (let i = 0; i < 4; i++) B(u + r * 1.2 + i * 0.16, -1.3, u + r * 1.2 + 0.12 + i * 0.16, -0.5, y + 0.35, y + 0.62 - i * 0.05, BRASS);
}
const ringOf = (P, n, r, v, fn, skip = []) => {
  for (let i = 0; i < n; i++)
    if (!skip.includes(i)) {
      const t = (i / n) * TAU + 0.2;
      fn(Math.cos(t) * r, v + Math.sin(t) * r, i, t);
    }
};
function shells(P, u, v, n) {
  for (let i = 0; i < n; i++) {
    const a = u + (i % 4) * 0.62,
      b = v + (i >> 2) * 0.7;
    P.tank(a, b, 0.26, 0, 1.2, BRASS, 8);
    P.tank(a, b, 0.18, 1.2, 1.7, IRON, 8);
  }
}
const lawn = (P, W, F) => {
  P.back();
  P.soft(0, 0, W - 2, F - 2.5, WORN, 0.28, 2.6);
};
function flags(P, r, n = 4) {
  // little marker flags: only the owner ever sees these
  ringOf(P, n, r, 0, (u, v) => {
    P.bar([u, 0, v], [u, 1.7, v], 0.1, C.white);
    P.box(u, v - 0.04, u + 0.8, v + 0.04, 1.1, 1.7, [226, 62, 44]);
  });
}
const mound = (P, r) => {
  P.soft(0, 0, r, r, SOIL, 0.95, 1, 0.8);
  for (let i = 0; i < 12; i++) {
    const t = i * 0.55,
      q = r * (0.75 + P.rnd() * 0.3),
      s = 0.3 + P.rnd() * 0.35,
      u = Math.cos(t) * q,
      v = Math.sin(t) * q;
    P.box(u - s, v - s, u + s, v + s, 0, s * 0.8, k(SOIL, 0.9 + P.rnd() * 0.4));
  }
};
function pit(P, l, full) {
  // a hole with something sharp in it: cut poles, then steel bars, then dragon's teeth
  const r = 2.9,
    rim = [CEDAR, CON, DARK][l - 1],
    e = [0.32, 0.5, 0.6][l - 1];
  P.soft(0, 0, 3.4, 3.4, SOIL, 0.95, 1.1, 0.8);
  P.box(-r, -r, r, r, 0, 0.05, HOLE);
  for (const s of [-1, 1]) {
    P.box(-r - e, s * r - e, r + e, s * r + e, 0, 0.3 + l * 0.14, rim, l === 2 ? STUCCO : WALL);
    P.box(s * r - e, -r, s * r + e, r, 0, 0.3 + l * 0.14, rim, l === 2 ? STUCCO : WALL);
  }
  const n = [4, 5, 4][l - 1],
    d = (r * 2) / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const u = -r + d * (i + 0.5) + (P.rnd() - 0.5) * 0.3,
        v = -r + d * (j + 0.5) + (P.rnd() - 0.5) * 0.3,
        h = [1.5, 1.7, 2][l - 1] * (0.85 + P.rnd() * 0.3);
      if (l === 1) {
        P.bar([u, 0, v], [u, h * 0.75, v + 0.15], 0.34, k(TIMBER, 0.9 + P.rnd() * 0.3));
        P.bar([u, h * 0.75, v + 0.15], [u, h, v + 0.2], 0.17, [226, 196, 142]);
      } else if (l === 2) P.bar([u, 0, v], [u + 0.1, h, v + 0.3], 0.2, i % 2 ? RUST : C.steel);
      else {
        P.tank(u, v, 0.55, 0, h * 0.45, C.steel, 6);
        P.tank(u, v, 0.34, h * 0.45, h * 0.8, k(C.steel, 1.15), 6);
        P.tank(u, v, 0.14, h * 0.8, h * 1.15, C.white, 6);
      }
    }
  if (l === 3) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.box(i * r - 0.75, j * r - 0.75, i * r + 0.75, j * r + 0.75, 0, 1, C.yellow); // prettier-ignore
  if (full) {
    // branches and sod half pulled over it, and a wrecked wheel or two
    P.tube([-1.4, 1, 0.4], [-1, 1.3, 1], 1.1, C.black, 12);
    P.tube([1.2, 0.7, -1.2], [1.7, 1.1, -1], 1, C.black, 12);
    P.box(-0.6, -1.4, 1.6, 0.4, 0.9, 1.3, k(RUST, 0.7));
    P.puff(0, 1, 0, 0.7);
    return;
  }
  for (let i = 0; i < 5; i++)
    P.bar([-r - 0.3, 0.75, -r + i * 0.55], [r * 0.5, 0.8, -r + 0.3 + i * 0.5], 0.16, k(TIMBER, 0.8 + P.rnd() * 0.4));
  for (let i = 0; i < 7; i++) P.shrub(-r + 0.5 + i * 0.6, -r + 0.5 + (i % 3) * 0.6, 0.45, 0.9);
  flags(P, 4.2);
}

export const GUNART = {
  mg(P, l, W, F) {
    // a gun behind sandbags, a farm truck with a gun in the box, a concrete ring with a shield, then four barrels in a steel turret
    P.back();
    const v = 2.2;
    P.soft(0, v, 9, 8, DIRT, 0.85, 2.4);
    if (l === 1) {
      P.roofed('shed', -W + 2.6, -F + 2.2, 0.6, -6.4, 2.7, GREY, SAGE);
      for (let i = -3; i <= 3; i++) P.box(-3.2, v + i * 0.9 - 0.4, 3.2, v + i * 0.9 + 0.4, 0, 0.35, i % 2 ? C.wood : CEDAR);
      P.bags(0, v, 4.6, -0.75, 3.9, 4);
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.bar([i * 4.6, 0, v + j * 4.2 - 1], [i * 4.6, 4.6, v + j * 4.2 - 1], 0.24, TIMBER); // prettier-ignore
      for (let i = 0; i < 4; i++)
        P.box(-5 + i * 2.5, v - 5.6, -2.6 + i * 2.5, v - 1.4, 4.6 + (i % 2) * 0.07, 4.75 + (i % 2) * 0.07, i % 2 ? P.own : [74, 104, 138]); // a tarp over the back half
      P.crate(6.6, v + 2, 1.4, 0, OL);
      P.crate(6.6, v + 0.4, 1.2, 0, OL);
      P.barrel(-6.8, v + 2, [160, 74, 46]);
      P.tires(6.9, v - 3, 4);
      gun(P, 1.5, v, (T, B) => {
        for (const s of [-1, 1]) P.bar([0, 1.6, v], [s * 1.3, 0.35, v + 1], 0.24, IRON);
        P.bar([0, 1.6, v], [0, 0.35, v - 1.8], 0.24, IRON);
        mg(T, B, 0, 5.4, 0.5, 0.9, IRON);
      });
    }
    if (l === 2) {
      P.roofed('house', -W + 2.4, -F + 2.2, 4, -6.6, 3, GREY, [150, 146, 116]);
      const R = [152, 62, 44];
      for (const a of [-3.4, 3.2])
        for (const s of [-1.75, 1.75]) P.tube([s - 0.35, 0.95, v + a], [s + 0.35, 0.95, v + a], 0.95, C.black, 14);
      P.box(-1.9, v - 5, 1.9, v + 5.2, 0.9, 1.9, R); // a farm truck with a flat deck, nose to the street
      P.box(-1.75, v + 1.5, 1.75, v + 3.6, 1.9, 3.4, C.dark, WALL, R);
      P.box(-1.7, v + 5.1, 1.7, v + 5.35, 1.1, 1.7, WARM, LAMP);
      P.box(-2.3, v - 5.4, 2.3, v + 1.2, 1.9, 2.2, CEDAR);
      for (const s of [-1, 1]) P.box(s * 2.2 - 0.12, v - 5.4, s * 2.2 + 0.12, v + 1.2, 2.2, 3, C.steel);
      P.box(-2.3, v - 5.5, 2.3, v - 5.3, 2.2, 3, C.steel);
      P.bags(0, v, 7.2, -0.7, 3.85, 4);
      shells(P, 7.6, -2.4, 8);
      P.crate(-8.6, -1.8, 1.5, 0, OL);
      P.crate(-8.6, 0, 1.5, 0, OL);
      gun(P, 2.2, v - 2.2, (T, B, Q) => {
        P.tank(0, v - 2.2, 0.35, 2.2, 3.6, IRON, 10);
        P.tank(0, v - 2.2, 1.3, 2.2, 2.45, IRON, 14);
        plate(Q, 1.7, 0.9, 2.9, 1.2, k(OL, 1.1));
        mg(T, B, -0.55, 6.6, 0.46, 1.9, IRON);
        mg(T, B, 0.55, 6.6, 0.46, 1.9, IRON);
      });
    }
    if (l === 3) {
      P.drum([-W + 3, 0.2, -9.2], [W - 5.6, 0.2, -9.2], 3.5, OL, 18);
      for (let i = 0; i < 5; i++) P.drum([-W + 3.6 + i * 3.4, 0.2, -9.2], [-W + 3.9 + i * 3.4, 0.2, -9.2], 3.65, k(OL, 0.8), 18);
      P.tank(0, v, 7.4, 0, 0.7, CON, 16);
      P.tank(0, v, 4, 0.7, 1.5, k(CON, 0.86), 16);
      ringOf(
        P,
        14,
        6.7,
        v,
        (u, w, i) => {
          P.box(u - 1.15, w - 1.15, u + 1.15, w + 1.15, 0.7, 2.7, i % 2 ? CON : k(CON, 0.88), STUCCO);
          if (i % 2) P.box(u - 0.7, w - 0.7, u + 0.7, w + 0.7, 2.7, 3.1, SD);
        },
        [2, 3, 10],
      );
      P.net2(-W + 4, 2, 2.4, 4, 3.8);
      shells(P, 8.6, -3.6, 12);
      P.wire(-9.5, F - 1.4, 9.5, F - 1.4);
      P.pole(9.8, 6, 6);
      gun(P, 1.5, v, (T, B, Q) => {
        P.tank(0, v, 2.1, 1.5, 2.1, IRON, 16);
        B(-0.9, -0.8, 0.9, 0.8, 0.6, 1.8, OL);
        plate(Q, 2.6, 0.7, 3.5, 1.5, k(OL, 1.15));
        for (const s of [-1, 1]) B(s * 2.6 - 0.12, -1, s * 2.6 + 0.12, 1.5, 0.7, 2.6, OL);
        B(-2.3, 1.42, -1.5, 1.55, 1, 1.7, P.own);
        mg(T, B, -0.85, 7.6, 0.56, 2.1, IRON);
        mg(T, B, 0.85, 7.6, 0.56, 2.1, IRON);
      });
    }
    if (l === 4) {
      P.box(-W + 2.4, -F + 2, W - 3, -6.6, 0, 3.8, k(DARK, 1.25), METAL, DARK);
      P.box(-W + 2.2, -6.7, W - 2.8, -6.5, 2.8, 3.4, P.own);
      P.tank(7, -10, 0.25, 3.8, 9, C.steel, 8);
      P.tube([7, 9, -10], [6.6, 9.7, -9], 1.6, C.white, 16);
      P.tank(0, v, 8.6, 0, 0.8, CON, 8);
      P.tank(0, v, 6.6, 0.8, 2, DARK, 8);
      P.tank(0, v, 6.75, 1.4, 1.75, GOLD, 8);
      P.tank(0, v, 4.2, 2, 2.3, IRON, 20);
      ringOf(P, 8, 7.9, v, (u, w) => {
        P.box(u - 0.8, w - 0.8, u + 0.8, w + 0.8, 0.8, 2.6, CON);
        P.box(u - 0.4, w - 0.4, u + 0.4, w + 0.4, 2.6, 3.1, WARM, LAMP);
      });
      P.pennant(-W + 1.6, F - 2, 9);
      shells(P, -10.8, -4.6, 8);
      gun(P, 2.3, v, (T, B, Q) => {
        P.tank(0, v, 3, 2.3, 3.2, DARK, 12);
        B(-2.2, -2.8, 2.2, 1.5, 0.9, 3.6, k(DARK, 1.3), METAL);
        B(-2.35, -2.9, 2.35, -2.2, 1.2, 3, GOLD);
        B(-1.3, -2, 1.3, 0.8, 3.6, 4.3, DARK);
        B(-0.5, 0.8, 0.5, 0.95, 3.75, 4.15, WARM, LAMP);
        plate(Q, 3, 0.7, 4, 2.1, k(DARK, 1.5));
        for (const u of [-1.5, 1.5]) for (const y of [1.5, 3]) {
          mg(T, B, u, 8.6, 0.5, y, IRON);
          T(4.6, y + 0.14, 5, y + 0.15, 0.78, GOLD, u);
        } // prettier-ignore
        P.tank(-1.7, v - 2, 0.12, 6, 8.6, C.steel, 6);
      });
    }
  },
  hid(P, l, W, F) {
    // up out of the ground: two steel doors thrown open, a lift, and a heavy gun on top. A dirt pit, then concrete, then dark steel and gold
    lawn(P, W, F);
    const v = 1.4,
      r = [4.4, 5, 5.6][l - 1],
      rim = [CEDAR, CON, DARK][l - 1],
      H = [1.2, 1.7, 2.3][l - 1];
    P.soft(0, v, r + 2, r + 2, SOIL, 0.95, 2, 0.8);
    P.shed(-W + 4, -F + 4, 4, 3.4, SAGE);
    P.shrub(W - 3, -F + 4);
    P.box(-r, v - r, r, v + r, 0, 0.06, HOLE);
    for (const s of [-1, 1]) {
      P.box(-r - 0.5, v + s * r - 0.5, r + 0.5, v + s * r + 0.5, 0, 0.7, rim, l === 2 ? STUCCO : WALL);
      P.box(s * r - 0.5, v - r, s * r + 0.5, v + r, 0, 0.7, rim, l === 2 ? STUCCO : WALL);
      // a door each side, still with the lawn on top of it
      const a = r + 0.4,
        q = (e, y, z) => P.p(s * (a + e), y, v + z),
        h = r * 1.02;
      P.face([q(0, 0.7, -r), q(0, 0.7, r), q(h * 0.5, h * 0.86, r), q(h * 0.5, h * 0.86, -r)], q(9, 0, 0), [66, 72, 80], METAL, [[0, 0], [r * 2, 0], [r * 2, h], [0, h]]); // prettier-ignore
      P.face(
        [q(0.35, 0.7, -r), q(0.35, 0.7, r), q(h * 0.5 + 0.35, h * 0.86, r), q(h * 0.5 + 0.35, h * 0.86, -r)],
        q(-9, 6, 0),
        [104, 130, 62],
      );
      for (const z of [-r * 0.6, r * 0.6]) P.bar([s * a, 0.5, v + z], [s * (a + h * 0.36), h * 0.62, v + z], 0.24, C.steel);
      if (l > 1)
        for (let i = 0; i < 5; i++)
          P.box(
            s * (r + 0.05) - 0.52,
            v - r + i * r * 0.42,
            s * (r + 0.05) + 0.52,
            v - r + i * r * 0.42 + 0.9,
            0.7,
            0.76,
            l > 2 ? GOLD : C.yellow,
          );
      P.mass(s * r - (s < 0 ? h * 0.5 : 0), v - r, s * r + (s > 0 ? h * 0.5 : 0), v + r, h * 0.8);
    }
    P.top = Math.max(P.top, r);
    P.box(-r * 0.7, v - r * 0.7, r * 0.7, v + r * 0.7, 0.05, H, k(IRON, 0.9), METAL);
    P.tank(0, v, r * 0.66, H, H + 0.25, l > 2 ? GOLD : IRON, 18);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.bar([i * r * 0.62, 0, v + j * r * 0.62], [i * r * 0.62, H + 0.9, v + j * r * 0.62], 0.3, l > 2 ? GOLD : C.yellow); // prettier-ignore
    if (l > 1) for (const s of [-1, 1]) P.pole(s * (W - 1.6), F - 2, 5);
    if (l > 2) ringOf(P, 4, 9.8, v, (u, w) => P.box(u - 0.5, w - 0.5, u + 0.5, w + 0.5, 0, 0.9, WARM, LAMP));
    gun(P, H + 0.25, v, (T, B, Q) => {
      const c = [IRON, OL, k(DARK, 1.3)][l - 1],
        L = [6.6, 7.8, 9.2][l - 1],
        rr = [0.5, 0.52, 0.72][l - 1];
      P.tank(0, v, 1.7 + l * 0.2, H + 0.25, H + 1, k(c, 0.8), 14);
      B(-1.2 - l * 0.2, -2.2, 1.2 + l * 0.2, 1.2, 0.7, 2.5 + l * 0.15, c, l > 2 ? METAL : WALL);
      if (l === 1) plate(Q, 1.9, 0.6, 3, 1.5, k(RUST, 1.1));
      else plate(Q, 2.4, 0.5, 3.4, 1.7, k(c, 1.2));
      for (const u of l === 2 ? [-0.8, 0.8] : [0]) {
        T(1, 1.7, L, 2, rr, k(c, 0.75), u);
        T(1, 1.7, 2.6, 1.75, rr * 1.5, l > 2 ? GOLD : k(c, 1.1), u);
        T(L - 0.9, 1.95, L + 0.3, 2, rr * 1.55, l > 2 ? GOLD : IRON, u);
      }
      T(L * 0.5, 1.85, L * 0.5 + 0.4, 1.87, rr * 1.3, P.own, l === 2 ? -0.8 : 0);
      B(-0.6, -2.35, 0.6, -2.2, 1.3, 2, WARM, LAMP);
      if (l > 2) for (const s of [-1, 1]) T(-1.4, 2.6, 1.6, 2.7, 0.5, C.steel, s * 1.5);
    });
  },
  mine(P, l) {
    // what is under the dirt, half dug out so you can see it: propane, more propane, drums, then the big ones
    mound(P, 3.2);
    const prop = (u, v, col = C.white) => {
      P.drum([u - 1.5, 0.55, v], [u + 1.5, 0.55, v], 0.75, col, 14);
      P.drum([u - 0.3, 0.55, v], [u + 0.3, 0.55, v], 0.79, C.red, 14);
      P.tank(u, v, 0.26, 1.2, 1.65, BRASS, 8);
    };
    const wire = (a, b) => P.bar([a[0], 0.3, a[1]], [b[0], 0.3, b[1]], 0.12, C.red);
    if (l === 1) prop(0, 0);
    if (l === 2) {
      for (let i = 0; i < 5; i++) P.box(-2.8, -2.7 + i * 1.15, 2.8, -1.7 + i * 1.15, 0, 0.22, k(CEDAR, 0.9 + (i % 2) * 0.2));
      prop(0, -1.7, [120, 170, 190]);
      prop(0.2, 0, [206, 210, 214]);
      prop(0, 1.7, [120, 170, 190]);
      wire([1.6, -1.7], [1.8, 1.7]);
    }
    if (l === 3) {
      P.box(-2.9, -2.5, 2.9, 2.5, 0, 0.25, DARK);
      for (let i = 0; i < 6; i++) {
        const u = -1.8 + (i % 3) * 1.8,
          v = i > 2 ? 1.1 : -1.1;
        P.tank(u, v, 0.8, 0.25, 2, [196, 64, 40], 10);
        P.tank(u, v, 0.84, 0.9, 1.15, C.white, 10);
        P.tank(u, v, 0.26, 2, 2.25, C.yellow, 8);
      }
      P.box(-0.6, -0.4, 0.6, 0.4, 0.25, 2.5, C.black);
      P.box(-0.25, 0.4, 0.25, 0.45, 1.9, 2.3, [120, 255, 120], LAMP);
    }
    if (l > 3) {
      const g = l > 4;
      P.tank(0, 0, g ? 2.3 : 2, 0, 0.45, g ? DARK : CON, 16);
      P.tank(0, 0, g ? 1.7 : 1.4, 0.45, g ? 1.9 : 1.6, g ? IRON : OL, 16);
      P.tank(0, 0, g ? 1.78 : 1.46, 0.8, 1.1, g ? GOLD : C.yellow, 16);
      P.tank(0, 0, 0.6, g ? 1.9 : 1.6, g ? 2.4 : 2, C.red, 10);
      ringOf(P, g ? 8 : 6, g ? 1.9 : 1.6, 0, (u, v) => {
        P.bar([u * 0.9, g ? 1.4 : 1.2, v * 0.9], [u * 1.5, g ? 1.9 : 1.5, v * 1.5], 0.3, g ? GOLD : IRON);
      });
      if (g) ringOf(P, 4, 2.7, 0, (u, v) => P.barrel(u, v, [184, 60, 40]));
    }
    flags(P, 3.9, 4);
    P.top = Math.max(P.top, 2);
  },
  spikes(P, l) {
    pit(P, l, 0);
  },
  pit(P, l) {
    pit(P, l, 1);
  },
  crater(P) {
    P.soft(0, 0, 5.4, 5.4, [58, 52, 48], 0.85, 3, 1);
    P.soft(0, 0, 3, 3, [30, 27, 26], 0.95, 1.2, 1);
    for (let i = 0; i < 16; i++) {
      const t = i * 0.41 * 2.4,
        r = 2.6 + P.rnd() * 2.6,
        s = 0.25 + P.rnd() * 0.45,
        u = Math.cos(t) * r,
        v = Math.sin(t) * r;
      P.box(u - s, v - s, u + s, v + s, 0, s, k(SOIL, 0.7 + P.rnd() * 0.5));
    }
    P.puff(0, 0.5, 0, 0.9);
  },
  empty(P, l, W, F) {
    // what raiders see where a hidden gun is waiting: somebody's back yard
    lawn(P, W, F);
    P.shed(-W + 4, -F + 4, 4, 3.4, SAGE);
    P.shrub(W - 3, -F + 4);
    P.shrub(W - 4.6, -F + 3.4, 0.7);
    P.bed(-4, F - 4, 2.4);
    P.table(4.4, -3);
    P.net(-3.6, 1.6);
    P.walk(3, 2);
  },
};

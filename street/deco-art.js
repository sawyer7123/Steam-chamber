// Drawings of the builder's cabin and the decorations in deco.js.
import { C } from './home-art.js';
const G = { gravel: [150, 134, 104], dirt: [128, 102, 70], worn: [140, 122, 78] },
  STEEL = [196, 202, 206],
  WOOD = [132, 98, 66],
  STAKE = [206, 42, 34],
  dim = (c, f) => c.map((x) => Math.min(255, x * f));
const tree = (P, u, v, h) => {
  P.tank(u, v, 0.4, 0, h * 0.35, WOOD, 5);
  for (const [r, a, b, f] of [
    [2.3, 0.22, 0.5, 0.9],
    [1.7, 0.45, 0.72, 1.05],
    [1, 0.68, 0.98, 1.2],
  ])
    P.tank(u, v, r, h * a, h * b, dim([62, 96, 52], f), 7);
};
export const DECOART = {
  hut(P, l, W, F) {
    // a builder's place: a small cabin with a tool lean-to, lumber and a truck
    P.back();
    P.soft(0, 1, W - 2, F - 3.4, G.dirt, 0.8, 2);
    P.drive(6.4, 2);
    P.walk(-3, 1);
    P.roofed('house', -8, -7, 2, 1, 3, [92, 108, 122], [176, 150, 112]);
    P.porch(-6, 0, 1.05, 2, WOOD);
    P.box(2.2, -6.4, 7, -0.4, 2.9, 3.2, STEEL);
    for (const v of [-6, -0.8]) P.bar([6.7, 0, v], [6.7, 2.9, v], 0.3, WOOD);
    P.box(2.6, -5.6, 5.6, -4.4, 0, 1.1, WOOD);
    P.box(-1.4, 1.05, 0.6, 1.2, 1.4, 2.6, P.own);
    P.lumber(-7.4, 5.4);
    P.crate(3.4, -2);
    P.pickup(6.4, 5, false, C.orange);
  },
  park(P, l, W, F) {
    P.soft(0, 0, 9.6, 9, G.worn, 0.55, 2.4);
    P.soft(0, 0.5, 3, 3, G.dirt, 0.95, 0.8);
    for (let i = 0; i < 8; i++) P.tank(Math.cos(i * 0.785) * 1.5, 0.5 + Math.sin(i * 0.785) * 1.5, 0.45, 0, 0.5, [142, 140, 134], 6);
    P.bar([-0.8, 0.2, 0], [0.8, 0.7, 1], 0.35, WOOD);
    P.bar([0.8, 0.2, 0], [-0.8, 0.7, 1], 0.35, WOOD);
    P.tank(0, 0.5, 0.6, 0.4, 1.3, [255, 158, 46], 6);
    P.tank(0, 0.5, 0.3, 1.2, 2, [255, 214, 90], 5);
    for (const [u, v, a, b] of [
      [-4.6, 0.5, 0.5, 1.9],
      [4.6, 0.5, 0.5, 1.9],
      [0, -4, 1.9, 0.5],
    ]) {
      P.box(u - a, v - b, u + a, v + b, 0.6, 0.85, [168, 122, 78]);
      P.box(u - a * 0.7, v - b * 0.7, u + a * 0.7, v + b * 0.7, 0, 0.6, WOOD);
    }
    tree(P, -8, -7, 9);
    tree(P, 7.6, -7.6, 11);
    tree(P, -8.6, 6.6, 7.6);
    P.shrub(7.8, 6.6, 1.1);
  },
  bins(P, l, W, F) {
    P.soft(0, 0, 10, 9, G.gravel, 0.85, 1.8);
    for (const [u, v, r, h] of [
      [-5.6, -3.4, 3.5, 7.4],
      [2.4, -4, 4, 8.8],
      [-0.6, 4.6, 2.8, 5.6],
    ]) {
      P.tank(u, v, r + 0.2, 0, 0.5, [150, 148, 142], 14);
      P.tank(u, v, r, 0.5, h, STEEL, 14);
      P.tank(u, v, r + 0.08, h * 0.55, h * 0.55 + 0.35, dim(STEEL, 0.82), 14);
      P.tank(u, v, r + 0.12, h - 0.7, h, P.own, 14);
      P.tank(u, v, r * 0.72, h, h + r * 0.28, dim(STEEL, 0.95), 12);
      P.tank(u, v, r * 0.34, h + r * 0.28, h + r * 0.56, dim(STEEL, 0.88), 8);
      P.mass(u - r * 0.8, v - r * 0.8, u + r * 0.8, v + r * 0.8, h);
    }
    P.bar([8.8, 0.8, 6.4], [3, 10.6, -3.4], 0.6, C.yellow);
    P.bar([8.6, 0, 6.8], [6, 5.4, 1.6], 0.25, C.black);
  },
  fleet(P, l, W, F) {
    P.soft(0, 0, 11, 9.6, G.gravel, 0.9, 1.4, 0.2, 10);
    const X = [C.red, C.white, C.blue, C.black, C.orange, STEEL];
    for (let i = 0; i < 3; i++) for (const v of [-4.6, 4.6]) P.pickup(-7 + i * 7, v, false, X[(i + (v > 0 ? 3 : 0)) % 6]);
    for (const u of [-10.6, -3.5, 3.5, 10.6]) P.pad(u - 0.08, -8, u + 0.08, 8, C.line || C.white, 0.05);
  },
  light(P, l, W, F) {
    P.soft(0, 0, 5.4, 5, G.gravel, 0.85, 1.8);
    P.box(-1.7, -1.7, 1.7, 1.7, 0, 0.8, [150, 148, 142]);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      P.bar([a * 1.2, 0.8, b * 1.2], [a * 0.5, 13, b * 0.5], 0.3, [84, 92, 100]);
    for (let y = 2.4; y < 13; y += 2.6)
      P.box(-1.05 + y * 0.04, -1.05 + y * 0.04, 1.05 - y * 0.04, 1.05 - y * 0.04, y, y + 0.18, [84, 92, 100]);
    P.box(-3, -0.9, 3, 0.9, 13, 13.4, C.black);
    for (const u of [-2.1, 0, 2.1]) {
      P.box(u - 0.85, 0.2, u + 0.85, 1, 13.4, 15, C.black);
      P.box(u - 0.7, 1, u + 0.7, 1.12, 13.5, 14.9, [255, 236, 170]);
    }
    P.box(3.4, -2, 6.4, 0.2, 0.4, 2.2, C.yellow);
    P.bar([3.4, 0.9, -1], [1.6, 0.5, 0], 0.18, C.black);
  },
  rig(P, l, W, F) {
    P.soft(0, 0, 8, 8, [96, 86, 72], 0.85, 2);
    P.box(-4.6, -4.6, 4.6, 4.6, 0, 0.6, WOOD);
    const w = (y) => 4 * (1 - y / 26),
      c = [152, 112, 70];
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      P.bar([i * 4, 0.6, j * 4], [i * w(19), 19, j * w(19)], 0.5, c);
    for (let y = 1; y < 18; y += 4.4) {
      const a = w(y),
        b = w(y + 4.4);
      for (const s of [-1, 1]) {
        P.bar([-a, y, s * a], [b, y + 4.4, s * b], 0.24, c);
        P.bar([a, y, s * a], [-b, y + 4.4, s * b], 0.24, c);
        P.bar([s * a, y, -a], [s * b, y + 4.4, b], 0.24, c);
        P.bar([-b, y + 4.4, s * b], [b, y + 4.4, s * b], 0.28, c);
        P.bar([s * b, y + 4.4, -b], [s * b, y + 4.4, b], 0.28, c);
      }
    }
    P.box(-1.6, -1.6, 1.6, 1.6, 19, 19.6, WOOD);
    P.pennant(0, 0, 24);
    P.box(5, -3, 8.4, 0, 0, 2.6, [122, 88, 66]);
  },
  stakes(P, l, W, F) {
    // Lloydminster's border markers: four tall red posts, like the iron stakes surveyors drove in
    P.soft(0, 0, 9.6, 7, [150, 148, 142], 0.9, 1.6, 0.1, 10);
    for (const u of [-7.2, -2.4, 2.4, 7.2]) {
      P.box(u - 1.3, -1.3, u + 1.3, 1.3, 0, 0.9, [186, 184, 178]);
      P.box(u - 0.75, -0.75, u + 0.75, 0.75, 0.9, 17, STAKE);
      P.box(u - 0.95, -0.95, u + 0.95, 0.95, 16.2, 17.2, dim(STAKE, 0.8));
      P.box(u - 0.5, 0.75, u + 0.5, 0.85, 6, 11, C.white);
      P.mass(u - 1, -1, u + 1, 1, 17);
    }
    P.shrub(-9, 5.4, 0.8);
    P.shrub(9, 5.4, 0.8);
  },
};

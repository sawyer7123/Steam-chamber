// Drawings of the builder's cabin and the decorations in deco.js.
import { C } from './home-art.js';
import { id as HERE } from './towns.js';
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
// the one big thing people put up to show where they are from: Lloyd has its border markers, other towns have their own
const LOCAL = {
  fortmac(P) {
    // a 400-ton mine truck at its real size: 15 m long, 9 m wide, tires twice as tall as you
    const Y = [226, 172, 44],
      RUB = [46, 45, 44],
      BED = [204, 150, 38],
      SAND = [66, 52, 42];
    P.soft(0, 0, 9.4, 7.4, G.gravel, 0.9, 2);
    P.true(() => {
      P.box(-6, -1.6, 6.2, 1.6, 2, 3.3, C.black);
      for (const s of [-1, 1]) {
        P.drum([4.3, 2, s * 2.9], [4.3, 2, s * 4.5], 2, RUB, 14);
        P.drum([4.3, 2, s * 4.4], [4.3, 2, s * 4.62], 1.05, Y, 8);
        P.drum([-3.5, 2, s * 1.8], [-3.5, 2, s * 4.6], 2, RUB, 14);
        P.drum([-3.5, 2, s * 4.5], [-3.5, 2, s * 4.72], 1.05, Y, 8);
        P.box(3, s * 4.5 - 0.06, 6.7, s * 4.5 + 0.06, 5.75, 5.85, C.white); // railings up on the deck
        for (const u of [3.1, 4.9, 6.6]) P.box(u - 0.05, s * 4.5 - 0.05, u + 0.05, s * 4.5 + 0.05, 4.9, 5.8, C.white);
        P.box(6.72, s * 3.2 - 0.5, 6.86, s * 3.2 + 0.5, 3.9, 4.5, [255, 240, 196]);
      }
      P.box(2.9, -4.6, 6.7, 4.6, 3.7, 4.9, Y);
      P.box(6.4, -2.7, 7, 2.7, 1.5, 4.7, [58, 60, 62]);
      for (let y = 2; y < 4.6; y += 0.5) P.box(7, -2.4, 7.06, 2.4, y, y + 0.16, [92, 96, 98]);
      P.box(3.5, 1.3, 5.7, 4.2, 4.9, 7, Y); // the cab
      P.box(3.44, 1.24, 5.76, 4.26, 5.75, 6.7, [58, 84, 102]);
      for (const v of [-4, -3.1]) P.bar([7.9, 0.1, v], [6.7, 4.9, v], 0.14, C.white);
      for (let i = 0; i < 9; i++) P.box(7.75 - i * 0.13, -4, 7.95 - i * 0.13, -3.1, 0.3 + i * 0.52, 0.42 + i * 0.52, C.white);
      P.box(-7.3, -4.5, 2.3, 4.5, 4.5, 7.1, BED); // the box, its ribs, and the lip over the cab
      for (const s of [-1, 1]) for (let u = -6.6; u < 2; u += 1.7) P.box(u, s * 4.6 - 0.14, u + 0.4, s * 4.6 + 0.14, 4.4, 7.2, dim(BED, 0.84));
      P.box(-5.8, -3.6, 1.4, 3.6, 3.7, 4.5, dim(BED, 0.74));
      P.box(2.3, -4.5, 7, 4.5, 7.05, 7.4, BED);
      P.box(-6.9, -4.1, 2.1, 4.1, 7.1, 7.4, SAND);
      P.box(-5.2, -2.9, 0.9, 2.9, 7.4, 7.9, dim(SAND, 1.12));
      P.box(-3.8, -1.6, -0.4, 1.6, 7.9, 8.3, dim(SAND, 1.2));
    });
    P.mass(-7.2, -4.5, 6.9, 4.5, 6);
  },
  calgary(P) {
    // the white hat Calgary gives its guests, as big as a garage, like the other giant things along Alberta's roads
    const FELT = [246, 243, 235],
      LOW = [196, 191, 180],
      n = 28,
      ring = (k, a, b, y) => P.p(Math.cos((k / n) * 6.2832) * a, y, Math.sin((k / n) * 6.2832) * b),
      brim = (k, f, y) => {
        const c = Math.cos((k / n) * 6.2832),
          s = Math.sin((k / n) * 6.2832);
        return ring(k, 4.1 + 4.6 * f, 3.1 + 3.5 * f, y + (s * s * 2.5 - c * c * 0.75) * f * f);
      },
      crest = (k) => 7.5 - 1.15 * (1 - Math.abs(Math.sin((k / n) * 6.2832))) - 0.5 * Math.max(0, Math.cos((k / n) * 6.2832));
    P.soft(0, 0, 10, 7.6, [150, 148, 142], 0.9, 1.8, 0.1, 10);
    P.tank(0, 0, 5.2, 0, 1.1, [188, 184, 176], 24);
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 3; j++) {
        const Q = [brim(k, j / 3, 1.7), brim(k + 1, j / 3, 1.7), brim(k + 1, (j + 1) / 3, 1.7), brim(k, (j + 1) / 3, 1.7)];
        P.face(Q, P.p(0, -60, 0), FELT);
        P.face(Q.map((q) => [q[0], q[1] - 0.22, q[2]]), P.p(0, 90, 0), LOW);
      }
      P.face([brim(k, 1, 1.48), brim(k + 1, 1, 1.48), brim(k + 1, 1, 1.7), brim(k, 1, 1.7)], P.p(0, 2, 0), FELT);
      for (const [a, b, c, d, e, f, col] of [
        [4.1, 3.1, 1.6, 4, 3.02, 2.75, P.own], // the band, in your colour
        [3.96, 2.98, 2.75, 3.6, 2.66, 5, FELT],
      ])
        P.face([ring(k, a, b, c), ring(k + 1, a, b, c), ring(k + 1, d, e, f), ring(k, d, e, f)], P.p(0, (c + f) / 2, 0), col);
      // the crown closes in and is pinched along the middle
      const up = (i) => ring(i, 2.9, 2.05, crest(i)),
        dip = (i) => P.p(Math.cos((i / n) * 6.2832) * 2.3, 5.5, 0);
      P.face([ring(k, 3.6, 2.66, 5), ring(k + 1, 3.6, 2.66, 5), up(k + 1), up(k)], P.p(0, 4, 0), FELT);
      P.face([up(k), up(k + 1), dip(k + 1), dip(k)], P.p(0, -30, 0), FELT.map((c) => c * 0.96));
    }
    for (const u of [-8.6, 8.6]) {
      // two lights that shine up at it
      P.box(u - 0.5, 5.6, u + 0.5, 6.5, 0, 0.6, C.black);
      P.box(u - 0.4, 5.55, u + 0.4, 5.62, 0.1, 0.55, [255, 236, 170]);
    }
    P.mass(-8, -5.6, 8, 5.6, 2.4);
    P.mass(-3.6, -2.7, 3.6, 2.7, 7);
  },
  edmonton(P) {
    // a streetcar of the Edmonton Radial Railway on its own bit of track, bell, lamp, trolley pole and all
    const CR = [232, 216, 176],
      LOW = [150, 36, 42],
      IRON = [62, 60, 58],
      GL = [70, 96, 112],
      ROOFC = [96, 92, 88];
    P.soft(0, 0, 10.4, 4.6, G.gravel, 0.95, 1.6);
    P.true(() => {
      for (let u = -8.4; u <= 8.4; u += 1.05) P.box(u - 0.14, -1.5, u + 0.14, 1.5, 0, 0.14, [96, 70, 50]);
      for (const s of [-1, 1]) P.box(-8.8, s * 0.72 - 0.06, 8.8, s * 0.72 + 0.06, 0.14, 0.3, [168, 160, 150]);
      for (const k of [-3.6, 3.6]) {
        P.box(k - 1.5, -0.9, k + 1.5, 0.9, 0.55, 0.85, IRON);
        for (const e of [-0.85, 0.85]) for (const s of [-1, 1]) P.drum([k + e, 0.7, s * 0.6], [k + e, 0.7, s * 0.82], 0.42, IRON, 10);
      }
      P.box(-6.2, -1.3, 6.2, 1.3, 0.95, 2, LOW); // the red below, cream above, a stripe in your colour between them
      P.box(-6.24, -1.34, 6.24, 1.34, 1.94, 2.12, P.own);
      P.box(-6.2, -1.3, 6.2, 1.3, 2.12, 3.35, CR);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) P.box(-5.7 + i * 1.28, s * 1.31 - 0.03, -4.7 + i * 1.28, s * 1.31 + 0.03, 2.28, 3.05, GL);
        for (let i = 0; i < 10; i++) P.box(-5.86 + i * 1.28, s * 1.34 - 0.02, -5.76 + i * 1.28, s * 1.34 + 0.02, 2.12, 3.3, dim(CR, 0.88));
      }
      for (const e of [-1, 1]) {
        // the round ends where the driver stands
        for (const [v, w] of [[-0.72, 0.5], [0, 0.72], [0.72, 0.5]]) P.box(e * 6.95 - 0.04, v - 0.3, e * 6.95 + 0.04, v + 0.3, 2.28, 3.05, GL); // prettier-ignore
        P.box(e > 0 ? 6.2 : -6.9, -1.06, e > 0 ? 6.9 : -6.2, 1.06, 0.95, 2.12, LOW);
        P.box(e > 0 ? 6.2 : -6.9, -1.06, e > 0 ? 6.9 : -6.2, 1.06, 2.12, 3.3, CR);
        P.box(e * 7.02 - 0.08, -0.2, e * 7.02 + 0.08, 0.2, 1.45, 1.85, [255, 240, 196]); // the lamp
        P.box(e * 7.2 - 0.3, -0.95, e * 7.2 + 0.3, 0.95, 0.45, 0.62, IRON); // what pushes the cows off
      }
      P.box(-7.2, -1.42, 7.2, 1.42, 3.35, 3.52, ROOFC);
      P.box(-5.4, -0.72, 5.4, 0.72, 3.52, 3.9, dim(CR, 0.94));
      P.box(-5.6, -0.86, 5.6, 0.86, 3.9, 4.02, ROOFC);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) P.box(-5 + i * 1.2, s * 0.73 - 0.02, -4.3 + i * 1.2, s * 0.73 + 0.02, 3.58, 3.84, GL);
      P.bar([-0.6, 4.05, 0], [-5.6, 6.1, 0], 0.09, IRON); // the pole that used to reach for the wire
      P.box(-1, -0.3, -0.2, 0.3, 4.02, 4.2, IRON);
      P.box(-1.5, 1.33, 1.5, 1.37, 1.25, 1.7, [226, 184, 72]); // its number, in gold
      for (const u of [-9.2, 9.2]) { P.box(u - 0.18, -1.5, u + 0.18, 1.5, 0, 0.9, [150, 104, 62]); P.box(u - 0.2, -1.6, u + 0.2, 1.6, 0.9, 1.2, [204, 52, 40]); } // prettier-ignore
    });
    P.mass(-7.2, -1.4, 7.2, 1.4, 3.6);
  },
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
    if (LOCAL[HERE]) return LOCAL[HERE](P, l, W, F);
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

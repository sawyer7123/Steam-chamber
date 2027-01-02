// What a convoy looks like: a highway tractor with three kinds of trailers, the old school bus your people parked across the road, and what is left of them afterwards.
// The rules are in sim.js (WAY, roll), finding a road and what is on the trucks in convoy.js. Measures are metres, a little wide and tall for their length, like everything on wheels here.
import { uni } from './map.js';
import { INK, GLASS, HAZARD, LAMP, OWN, STEEL, VBIG, WHITE, WOOD, props } from './people.js';
import { M, P } from './war-art.js';
import { along } from './sim.js';
const PLATE = [0.45, 0.48, 0.52, 0],
  ALU = [0.84, 0.86, 0.88, 0], // a polished crude oil trailer
  RED = [0.82, 0.14, 0.1, 0],
  AMBER = [1, 0.62, 0.12, 0],
  BUS = [0.98, 0.69, 0.06, 0], // school bus yellow
  PRIMER = [0.5, 0.2, 0.14, 0],
  RUST = [0.47, 0.33, 0.26, 0],
  PINE = [0.25, 0.55, 0.33, 0],
  BLUE = [0.16, 0.36, 0.66, 0];
const wheels = (t, xs, z, w = 0.5) => {
  for (const x of xs) for (const s of [-1, 1]) t.wheel(x, s * z, 1, w);
};
const bogie = (t) => {
  // what every trailer stands on: three axles at the back, the legs it stands on when it is parked, lights and mudflaps
  t.box(-9, 8.6, 1.5, 1.95, -0.85, 0.85, INK);
  wheels(t, [-8, -5.9, -3.8], 1.75, 0.5);
  for (const s of [-1, 1]) {
    t.cyl([5.2, 0.5, s * 1.2], [5.2, 1.7, s * 1.2], 0.16, 0.16, STEEL, 6);
    t.box(4.9, 5.5, 0.36, 0.5, s * 1.2 - 0.3, s * 1.2 + 0.3, STEEL);
    t.box(-9.25, -9.15, 0.5, 1.7, s * 1.75 - 0.5, s * 1.75 + 0.5, INK);
    t.box(-9.46, -9.3, 1.62, 1.92, s * 1.7 - 0.42, s * 1.7 + 0.42, RED);
  }
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) t.box(-7.6 + k * 3.1, -7.3 + k * 3.1, 1.66, 1.86, s * 2.3 - 0.06, s * 2.3 + 0.06, AMBER); // marker lights down the side
};
const deck = (t) => {
  bogie(t);
  t.box(-9.3, 9.3, 1.92, 2.26, -2.25, 2.25, INK);
  t.box(-9.25, 9, 2.26, 2.34, -2.1, 2.1, WOOD);
  t.box(8.95, 9.25, 2.26, 4.7, -2.15, 2.15, OWN(0.8), 0.02, 0.1); // the headboard, in their colour
  for (let k = 0; k < 3; k++) t.box(9.24, 9.32, 2.6 + k * 0.7, 2.78 + k * 0.7, -1.8, 1.8, OWN(0.55));
};
const strap = (t, x, P) => {
  // a ratchet strap over the load: points [y, z] from one side to the other
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    t.face([[x - 0.12, a[0], a[1]], [x + 0.12, a[0], a[1]], [x + 0.12, b[0], b[1]], [x - 0.12, b[0], b[1]]], [x, 2, 0], HAZARD);
  }
};
const dollar = (t, put, paint) => {
  // a big $ made of bars: put(u0, u1, v0, v1) lays one flat on whatever it is painted on
  for (const [a, b, c, d] of [[-1, 1, 1.02, 1.42], [-1, 1, -0.2, 0.2], [-1, 1, -1.42, -1.02], [-1, -0.56, 0, 1.3], [0.56, 1, -1.3, 0], [-0.17, 0.17, -1.85, 1.85]]) put(a, b, c, d, paint);
};
props({
  semi(t) {
    // a long-nosed highway tractor with a moose bar, the way they run up here: two chrome stacks, a sleeper, amber lights on the roof, and steel over the side windows
    t.box(-4.8, 4.3, 1.05, 1.6, -0.8, 0.8, INK);
    wheels(t, [-2.1, -4], 1.7, 0.52);
    for (const s of [-1, 1]) t.wheel(3, s * 1.86, 1, 0.34);
    t.box(1.3, 4.45, 1.6, 3.55, -1.3, 1.3, OWN(0.88), 0.1, 0.16);
    t.box(1.6, 4.1, 3.55, 3.66, -0.22, 0.22, OWN(1), 0.05, 0.03);
    t.box(4.36, 4.62, 1.6, 3.42, -1.06, 1.06, STEEL, 0.02, 0.06);
    for (let k = 0; k < 6; k++) t.box(4.6, 4.66, 1.74, 3.28, -0.92 + k * 0.33, -0.78 + k * 0.33, INK);
    for (const s of [-1, 1]) {
      t.box(1.75, 4.3, 2.0, 2.55, s * 1.78 - 0.5, s * 1.78 + 0.5, OWN(0.78), 0.34, 0.06); // mudguards
      t.cyl([4.2, 2.24, s * 1.78], [4.42, 2.24, s * 1.78], 0.34, 0.34, LAMP, 10);
      t.cyl([-0.72, 1.5, s * 2.16], [-0.72, 6.5, s * 2.16], 0.22, 0.22, STEEL, 9);
      t.cyl([-0.72, 6.45, s * 2.16], [-1.15, 7.05, s * 2.16], 0.22, 0.24, STEEL, 9);
      t.cyl([-0.35, 1.45, s * 1.72], [1.55, 1.45, s * 1.72], 0.56, 0.56, STEEL, 10);
      for (const x of [0.1, 1.1]) t.cyl([x, 1.45, s * 1.72], [x + 0.1, 1.45, s * 1.72], 0.59, 0.59, INK, 10);
      t.box(0.05, 1.15, 3.6, 4.7, s * 2.03 - 0.03, s * 2.03 + 0.03, GLASS, 0.1);
      t.box(-0.02, 1.3, 3.5, 4.1, s * 2.09 - 0.04, s * 2.09 + 0.04, PLATE); // steel over half the window
      t.box(1.5, 1.7, 3.3, 4.3, s * 2.42 - 0.16, s * 2.42 + 0.16, STEEL); // mirrors
      t.cyl([5.02, 0.9, s * 1.5], [5.02, 3.3, s * 1.25], 0.1, 0.1, STEEL, 7);
      t.cyl([5.02, 3.3, s * 1.25], [4.5, 3.55, s * 1.2], 0.1, 0.1, STEEL, 7);
    }
    t.box(4.6, 4.95, 0.62, 1.5, -2.25, 2.25, STEEL, 0.03, 0.14);
    for (const y of [1.75, 2.45, 3.1]) t.cyl([5.02, y, -1.42 + (y - 1.75) * 0.1], [5.02, y, 1.42 - (y - 1.75) * 0.1], 0.085, 0.085, STEEL, 7);
    t.box(-0.55, 1.6, 1.6, 5.15, -2, 2, OWN(0.86), 0.16, 0.16);
    t.box(1.32, 1.62, 3.62, 4.8, -1.66, 1.66, GLASS, 0.12, 0.05);
    t.box(1.34, 2.05, 4.84, 5, -1.78, 1.78, STEEL, 0.06); // visor
    t.box(-2.6, -0.5, 1.6, 5.6, -2, 2, OWN(0.78), 0.06, 0.14); // the sleeper
    t.box(-2.2, -0.9, 3.5, 4.3, -2.04, 2.04, PLATE);
    for (let k = 0; k < 5; k++) t.box(0.9, 1.16, 5.15, 5.36, -1.45 + k * 0.66, -1.2 + k * 0.66, AMBER);
    for (const s of [-1, 1]) t.cyl([0.2, 5.3, s * 0.7], [1, 5.3, s * 0.7], 0.1, 0.17, STEEL, 7); // air horns
    t.cyl([-3, 1.6, 0], [-3, 1.86, 0], 0.95, 0.9, INK, 12);
    t.cyl([-2.5, 5.5, -1.6], [-2.6, 8.3, -1.6], 0.045, 0.03, INK, 5);
    t.box(-4.1, -2.62, 7.3, 8.2, -1.63, -1.57, OWN(1));
  },
  van(t) {
    // their money: a trailer with steel plates welded all round it and a big $ so nobody puts it on the wrong truck
    bogie(t);
    t.box(-9.3, 9.3, 1.95, 7, -2.25, 2.25, PLATE, 0.03, 0.06);
    for (const s of [-1, 1]) {
      const z = s * 2.28;
      t.box(-9.3, 9.3, 2.05, 2.9, z - 0.05, z + 0.05, OWN(0.84));
      t.box(-9.3, 9.3, 6.3, 6.95, z - 0.1, z + 0.02, OWN(0.84));
      for (let k = 0; k < 7; k++) t.box(-9 + k * 2.95, -8.84 + k * 2.95, 2.9, 6.3, z - 0.07, z + 0.07, [0.34, 0.37, 0.41, 0]);
      dollar(t, (a, b, c, d, p) => t.box(s * a * 1.15 > s * b * 1.15 ? b * 1.15 : a * 1.15, s * a * 1.15 > s * b * 1.15 ? a * 1.15 : b * 1.15, 4.6 + c * 0.95, 4.6 + d * 0.95, z - 0.12, z + 0.12, p), HAZARD);
      t.box(-9.42, -9.28, 2.2, 6.7, s * 1.08 - 0.98, s * 1.08 + 0.98, STEEL); // the doors
      t.cyl([-9.46, 2.3, s * 0.42], [-9.46, 6.6, s * 0.42], 0.08, 0.08, INK, 6);
    }
    for (let k = 0; k < 5; k++) t.box(-8.2 + k * 3.9, -7.9 + k * 3.9, 7, 7.12, -2.05, 2.05, [0.36, 0.39, 0.43, 0]);
    dollar(t, (a, b, c, d, p) => t.box(-c * 1.5 < -d * 1.5 ? -c * 1.5 : -d * 1.5, -c * 1.5 < -d * 1.5 ? -d * 1.5 : -c * 1.5, 7.1, 7.2, a * 1.55, b * 1.55, p), HAZARD); // and one on the roof, for whoever looks down
    for (const x of [-6.2, 6.2]) t.box(x - 0.8, x + 0.8, 7.02, 7.5, -0.8, 0.8, STEEL, 0.1, 0.1); // hatches
  },
  tank(t) {
    // a crude oil trailer: polished aluminium, a walkway and hatches on top, a ladder at the back, a red diamond on the side
    bogie(t);
    t.cyl([-8.9, 4.35, 0], [8.7, 4.35, 0], 2.2, 2.2, ALU, 18);
    t.cyl([8.7, 4.35, 0], [9.25, 4.35, 0], 2.2, 1.3, ALU, 18);
    t.cyl([-8.9, 4.35, 0], [-9.4, 4.35, 0], 2.2, 1.3, ALU, 18);
    for (const x of [-7.2, -4.6, 4.4, 7]) t.cyl([x - 0.12, 4.35, 0], [x + 0.12, 4.35, 0], 2.27, 2.27, STEEL, 18);
    t.cyl([-2.3, 4.35, 0], [2.3, 4.35, 0], 2.25, 2.25, OWN(0.88), 18);
    for (const x of [-7.5, -3, 2, 6.4]) t.box(x - 0.4, x + 0.4, 1.9, 2.9, -1.3, 1.3, INK);
    t.box(-7.6, 7.6, 6.5, 6.66, -0.62, 0.62, INK);
    for (const x of [-5.9, 0, 5.9]) {
      t.cyl([x, 6.5, 0], [x, 7.02, 0], 0.62, 0.58, STEEL, 12);
      t.cyl([x, 7.02, 0], [x, 7.14, 0], 0.4, 0.34, RED, 10);
    }
    t.cyl([-7.6, 7.5, 0.78], [7.6, 7.5, 0.78], 0.05, 0.05, STEEL, 5);
    for (let k = 0; k < 6; k++) t.cyl([-7.4 + k * 2.96, 6.5, 0.72], [-7.4 + k * 2.96, 7.5, 0.78], 0.05, 0.05, STEEL, 5);
    for (const s of [-1, 1]) {
      t.cyl([-9.5, 1.9, s * 0.42 + 1.2], [-9.2, 7, s * 0.42 + 0.4], 0.07, 0.07, STEEL, 5);
      const z = s * 2.3;
      t.face([[-0.95, 4.35, z], [0, 5.3, z * 0.95], [0.95, 4.35, z], [0, 3.4, z * 0.95]], [0, 4.35, 0], WHITE);
      t.face([[-0.72, 4.35, z * 1.01], [0, 5.07, z * 0.965], [0.72, 4.35, z * 1.01], [0, 3.63, z * 0.965]], [0, 4.35, 0], RED);
    }
    for (let k = 0; k < 7; k++) t.cyl([-9.48 + k * 0.045, 2.3 + k * 0.68, 0.72 - k * 0.12], [-9.48 + k * 0.045, 2.3 + k * 0.68, 1.56 - k * 0.12], 0.05, 0.05, STEEL, 5);
    t.cyl([-1, 1.5, 1.2], [1.4, 1.5, 1.2], 0.42, 0.42, STEEL, 9); // the pump and its valves
    for (const x of [-0.6, 0.2, 1]) t.cyl([x, 1.5, 1.5], [x, 1.5, 2.1], 0.2, 0.26, RED, 8);
  },
  pipe(t) {
    // pipeline pipe in its yellow jacket, black where it will be welded: you see it in every yard from Nisku to Hardisty
    deck(t);
    const r = 0.5;
    [[5, 0], [4, 1], [3, 2]].forEach(([n, k]) => {
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * r * 1.72,
          y = 2.34 + r + k * r * 1.62;
        t.cyl([-7.6, y, z], [7.4, y, z], r * 0.94, r * 0.94, HAZARD, 9);
        for (const s of [-1, 1]) t.cyl([s > 0 ? 7.4 : -7.6, y, z], [s > 0 ? 8.2 : -8.4, y, z], r * 0.86, r * 0.86, INK, 9);
      }
    });
    for (const x of [-5.4, 0, 5.4]) {
      for (const s of [-1, 1]) t.box(x - 0.12, x + 0.12, 2, 4.2, s * 2.3 - 0.1, s * 2.3 + 0.1, STEEL);
      strap(t, x + 0.9, [[2.3, -2.2], [3.5, -2.05], [5, -1.1], [5, 1.1], [3.5, 2.05], [2.3, 2.2]]);
    }
  },
  tire(t) {
    // three tires for the big haul trucks at the mines, each twice as tall as a man
    deck(t);
    for (const x of [-5.7, 0.1, 5.9]) {
      const y = 5,
        r = 2.66;
      t.cyl([x, y, -1.35], [x, y, 1.35], r, r, INK, 20);
      for (let k = 0; k < 14; k++) {
        const a = k * 0.4488,
          c = Math.cos(a),
          s = Math.sin(a);
        t.cyl([x + c * r, y + s * r, -1.2], [x + c * r, y + s * r, 1.2], 0.17, 0.17, [0.2, 0.2, 0.22, 0], 5);
      }
      for (const s of [-1, 1]) {
        t.cyl([x, y, s * 1.35], [x, y, s * 1.5], r * 0.78, r * 0.7, [0.24, 0.24, 0.26, 0], 20);
        t.cyl([x, y, s * 1.5], [x, y, s * 1.52], r * 0.5, r * 0.5, [0.05, 0.05, 0.06, 0], 16);
        t.box(x - 1.9, x - 1.2, 2.34, 3.1, s * 0.9 - 0.3, s * 0.9 + 0.3, WOOD, 0.1);
        t.box(x + 1.2, x + 1.9, 2.34, 3.1, s * 0.9 - 0.3, s * 0.9 + 0.3, WOOD, 0.1);
      }
      strap(t, x, [[2.3, -2.2], [7.62, -1.1], [7.72, 0], [7.62, 1.1], [2.3, 2.2]]);
    }
  },
  jack(t) {
    // a pumpjack in pieces: the beam with its horse head, the post, and the counterweights
    deck(t);
    t.box(-7.6, 3.6, 3.3, 4.3, -0.62, 0.62, BLUE);
    t.box(-7.6, 3.6, 3.14, 3.3, -0.85, 0.85, BLUE);
    t.box(-7.6, 3.6, 4.3, 4.46, -0.85, 0.85, BLUE);
    for (let k = 0; k < 5; k++) t.face([[3.6, 2.5 + k * 0.9, -0.9], [3.6, 2.5 + k * 0.9, 0.9], [3.6, 3.4 + k * 0.9, 0.9], [3.6, 3.4 + k * 0.9, -0.9]], [6, 4.6, 0], HAZARD);
    const H = [[3.6, 2.5], [5.9, 2.45], [6.7, 3.5], [7, 4.8], [6.7, 6.1], [5.9, 7.1], [3.6, 7]]; // the horse head
    for (const s of [-1, 1]) t.face(H.map(([x, y]) => [x, y, s * 0.9]), [5, 4.7, 0], HAZARD);
    for (let k = 1; k < H.length; k++) t.face([[H[k - 1][0], H[k - 1][1], -0.9], [H[k][0], H[k][1], -0.9], [H[k][0], H[k][1], 0.9], [H[k - 1][0], H[k - 1][1], 0.9]], [5, 4.7, 0], HAZARD);
    for (const s of [-1, 1]) {
      t.cyl([-6.4, 3.5, s * 1.55], [-6.4, 3.5, s * 1.95], 1.15, 1.15, RED, 12);
      t.box(-6.9, -3.2, 3.2, 3.8, s * 1.5 - 0.16, s * 1.5 + 0.16, BLUE);
      t.cyl([-1.4, 2.6, s * 1.6], [7.4, 2.6, s * 1.75], 0.24, 0.24, BLUE, 7);
    }
    for (const x of [-4.4, 1.6]) strap(t, x, [[2.3, -2.2], [4.5, -0.9], [4.5, 0.9], [2.3, 2.2]]);
  },
  beam(t) {
    // steel for the next tower downtown, in red primer
    deck(t);
    for (const [y, L] of [[2.34, [-1.5, 0, 1.5]], [3.66, [-0.8, 0.8]], [4.98, [0]]])
      for (const z of L) {
        t.box(-8.2, 7.9, y, y + 0.16, z - 0.62, z + 0.62, PRIMER);
        t.box(-8.2, 7.9, y + 0.16, y + 1.14, z - 0.1, z + 0.1, [0.42, 0.16, 0.11, 0]);
        t.box(-8.2, 7.9, y + 1.14, y + 1.3, z - 0.62, z + 0.62, PRIMER);
      }
    for (const x of [-5.4, 0, 5.4]) strap(t, x, [[2.3, -2.25], [3.7, -2.15], [6.3, -0.66], [6.3, 0.66], [3.7, 2.15], [2.3, 2.25]]);
  },
  side(t) {
    // a cold trailer with Alberta beef: white, with a red stripe and its own cooling up front
    bogie(t);
    t.box(-9.3, 9, 1.95, 7, -2.25, 2.25, WHITE, 0.02, 0.05);
    t.box(8.95, 9.5, 3.6, 6.8, -1.5, 1.5, STEEL, 0.06, 0.06);
    t.cyl([9.5, 5.3, 0], [9.56, 5.3, 0], 1, 1, INK, 12);
    for (const s of [-1, 1]) {
      const z = s * 2.28;
      t.box(-9.3, 9, 3.1, 3.9, z - 0.03, z + 0.04, RED);
      t.box(-9.3, 9, 2, 2.5, z - 0.03, z + 0.04, OWN(0.84));
      // a steer's head, made of five simple shapes, so you know what is inside
      t.face([[-0.9, 5.9, z * 1.02], [0.9, 5.9, z * 1.02], [0.5, 4.3, z * 1.02], [-0.5, 4.3, z * 1.02]], [0, 5, 0], PRIMER);
      t.face([[0.8, 5.95, z * 1.025], [1.9, 6.1, z * 1.025], [2.15, 6.75, z * 1.025], [0.7, 6.3, z * 1.025]], [0, 5, 0], INK);
      t.face([[-0.8, 5.95, z * 1.025], [-1.9, 6.1, z * 1.025], [-2.15, 6.75, z * 1.025], [-0.7, 6.3, z * 1.025]], [0, 5, 0], INK);
      t.face([[-0.45, 4.7, z * 1.03], [0.45, 4.7, z * 1.03], [0.4, 4.3, z * 1.03], [-0.4, 4.3, z * 1.03]], [0, 5, 0], [0.9, 0.72, 0.62, 0]);
    }
    for (let k = 0; k < 6; k++) t.box(-8.4 + k * 3.2, -8.2 + k * 3.2, 7, 7.1, -2.1, 2.1, [0.8, 0.82, 0.84, 0]);
    t.box(-3.2, 3.2, 7.02, 7.1, -1.2, 1.2, OWN(0.9));
  },
  bus(t) {
    // the old school bus: a long nose, black rails down the side, red lights up top, a stop sign on its arm, and steel plates where the last windows were
    wheels(t, [-3.9], 1.72, 0.5);
    for (const s of [-1, 1]) t.wheel(3.9, s * 1.8, 1, 0.34);
    t.box(-6.3, 3.1, 1.1, 5.1, -2.2, 2.2, BUS, 0.03, 0.06);
    t.box(-6.2, 3, 5.1, 5.75, -2.1, 2.1, BUS, 0.3, 0.6);
    t.box(-5.9, 2.7, 5.72, 5.8, -1.45, 1.45, WHITE);
    t.box(3, 5.9, 1.1, 3.3, -1.55, 1.55, BUS, 0.1, 0.16);
    t.box(5.82, 6, 1.5, 2.9, -1, 1, INK);
    t.box(5.9, 6.3, 0.7, 1.3, -2.15, 2.15, INK);
    t.box(-6.6, -6.25, 0.7, 1.3, -2.2, 2.2, INK);
    t.box(2.96, 3.2, 3.4, 4.9, -1.8, 1.8, GLASS, 0.02, 0.08);
    t.box(2.4, 3.25, 5.15, 5.75, -1.5, 1.5, INK, 0.05, 0.1); // the sign over the windshield
    t.box(3.2, 3.28, 5.25, 5.62, -1.3, 1.3, WHITE);
    for (const s of [-1, 1]) {
      t.box(3.1, 5.3, 1.7, 2.2, s * 1.75 - 0.42, s * 1.75 + 0.42, BUS, 0.34, 0.04);
      t.cyl([5.9, 2.2, s * 1.28], [6.05, 2.2, s * 1.28], 0.26, 0.26, LAMP, 9);
      for (const y of [1.75, 2.5, 3.15]) t.box(-6.3, 3.05, y, y + 0.16, s * 2.22 - 0.05, s * 2.22 + 0.05, INK);
      for (let k = 0; k < 8; k++) t.box(-6 + k * 1.1, -5.1 + k * 1.1, 3.5, 4.75, s * 2.2 - 0.05, s * 2.2 + 0.05, k === 2 || k === 5 ? PLATE : GLASS);
      for (const x of [-6.34, 3.24]) {
        t.cyl([x, 5.2, s * 1.9], [x + Math.sign(x) * 0.1, 5.2, s * 1.9], 0.24, 0.24, RED, 8);
        t.cyl([x, 5.2, s * 1.35], [x + Math.sign(x) * 0.1, 5.2, s * 1.35], 0.2, 0.2, AMBER, 8);
      }
    }
    t.box(-6.4, -6.28, 1.9, 4.8, -0.6, 0.6, [0.82, 0.55, 0.04, 0]); // the back door
    t.box(1.5, 1.6, 2.7, 2.86, -3.2, -2.2, INK);
    t.cyl([1.45, 2.8, -3.1], [1.55, 2.8, -3.1], 0.72, 0.72, RED, 8);
    t.cyl([1.56, 2.8, -3.1], [1.6, 2.8, -3.1], 0.5, 0.5, WHITE, 8);
    for (let k = 0; k < 3; k++) t.box(-4.6 + k * 2.9, -2.4 + k * 2.9, 5.78, 6.3, -0.7, 0.7, [0.62, 0.55, 0.4, 0], 0.2, 0.2); // sandbags on the roof
    t.cyl([-5.6, 5.7, 0], [-5.6, 9.2, 0], 0.07, 0.05, STEEL, 6);
    t.box(-7.9, -5.62, 7.9, 9.1, -0.04, 0.04, OWN(1));
  },
  jersey(t) {
    // a concrete barrier from the side of any highway job, with your colour sprayed on it
    t.box(-1.9, 1.9, 0, 0.55, -0.72, 0.72, [0.68, 0.68, 0.66, 0], 0, 0.28);
    t.box(-1.9, 1.9, 0.55, 1.75, -0.44, 0.44, [0.74, 0.74, 0.72, 0], 0, 0.2);
    t.box(-1.2, 1.2, 0.95, 1.35, -0.42, 0.42, OWN(0.9));
  },
  barrel(t) {
    // somebody lit a fire in it while they were waiting
    t.cyl([0, 0, 0], [0, 1.9, 0], 0.72, 0.72, RUST, 10);
    for (const y of [0.6, 1.25]) t.cyl([0, y, 0], [0, y + 0.1, 0], 0.77, 0.77, [0.34, 0.22, 0.17, 0], 10);
    t.cyl([0, 1.9, 0], [0, 1.92, 0], 0.6, 0.6, [1, 0.5, 0.12, 0], 10);
  },
  log(t) {
    // one pipe that came off the truck
    t.cyl([-4, 0.5, 0], [4, 0.5, 0], 0.48, 0.48, HAZARD, 9);
    for (const s of [-1, 1]) t.cyl([s * 4, 0.5, 0], [s * 4.5, 0.5, 0], 0.43, 0.43, INK, 9);
  },
});
export const TRAILER = { cash: 'van', oil: 'tank', pipe: 'pipe', tire: 'tire', jack: 'jack', beam: 'beam', beef: 'side' };
const YOU = [1, 0.73, 0.14],
  BILLS = [[0.28, 0.45, 0.72], [0.48, 0.36, 0.62], [0.3, 0.58, 0.38], [0.74, 0.32, 0.3], [0.62, 0.5, 0.34]]; // a five, a ten, a twenty, a fifty and a hundred
const mix = (a, b, k) => a + (b - a) * k,
  wob = (n) => {
    const v = Math.sin(n * 91.7) * 4375.5;
    return v - Math.floor(v) - 0.5;
  };
// where a truck stands between two steps of the fight: [tractor x, y, heading], [trailer x, y, heading]
function pose(W, s, off, tail) {
  const F = along(W, s + 12.5, W.lane + off),
    H = along(W, s + 4.9, W.lane + mix(off, tail, 0.35)),
    B = along(W, s - 12, W.lane + tail),
    a = Math.atan2(F[1] - H[1], F[0] - H[0]),
    b = Math.atan2(H[1] - B[1], H[0] - B[0]);
  return [
    [H[0] + Math.cos(a) * 3, H[1] + Math.sin(a) * 3, a],
    [H[0] - Math.cos(b) * 7.9, H[1] - Math.sin(b) * 7.9, b],
  ];
}
export function trucks(A, r, dt, k, { thing, shade, blast, after, ringOut }) {
  const W = r.way,
    F = A.sky,
    size = 1 + (VBIG.value - 1) * 0.42, // they grow with everybody else as you pull back, but not so much that they run into each other
    night = uni.night.value;
  for (const b of r.b) {
    const q = (b.q ||= { tail: b.off, t: -1, hop: 0, turn: 0 });
    if (b.out) {
      q.fade = Math.min(1, (q.fade || 0) + dt * 1.2);
      if (q.fade >= 1) continue;
    }
    const s = mix(b.ps ?? b.s, b.s, k) + (b.out ? q.fade * 10 : 0),
      off = mix(b.po ?? b.off, b.off, k);
    q.tail += (off - q.tail) * Math.min(1, dt * b.v * 0.11);
    const [T, L] = pose(W, s, off, q.tail),
      c = A.col[r.o] || A.col[1],
      dead = b.hp <= 0;
    if (dead && q.t < 0) {
      // stopped for good: the cab swings round, the load goes up, over or all over the road
      q.t = A.t;
      q.turn = (b.n % 2 ? -1 : 1) * 0.62;
      for (const [x, y, big] of [[T[0], T[1], 1.5], [L[0], L[1], 2]]) A.wrecks.push({ x, y, t: A.t + (b.load === 'oil' ? 0 : 1.5), big, next: 0 });
      if (b.load === 'oil') {
        blast(L[0], L[1], 20);
        blast(L[0] - Math.cos(L[2]) * 6, L[1] - Math.sin(L[2]) * 6, 15, 0.18);
        blast(L[0] + Math.cos(L[2]) * 6, L[1] + Math.sin(L[2]) * 6, 13, 0.34);
        after(L[0], L[1], 22);
      } else if (b.load === 'cash')
        for (let i = 0; i < 44; i++) {
          const a = i * 2.4,
            v = 5 + (i % 7) * 2.4;
          F.puff(P.DIRT, L[0] + Math.cos(L[2]) * (i % 9) - 4, L[1] + Math.sin(L[2]) * (i % 9), 5, 0.6, 0, 2.2 + (i % 5) * 0.5, [...BILLS[i % 5], 1], 1, (i % 6) * 0.05, Math.cos(a) * v, Math.sin(a) * v, 11 + (i % 6) * 2.4);
        }
    }
    const e = dead ? Math.min(1, (A.t - q.t) / 0.7) : 0,
      ease = 1 - (1 - e) * (1 - e),
      char = dead ? -Math.min(1, 0.25 + e * 0.75) : 0,
      go = b.v > 0.5 && !dead ? 1 : 0,
      shake = go * Math.sin(A.t * 23 + b.n * 2) * 0.006;
    shade(T[0], T[1], 5.2 * size, 2.6 * size, T[2], 0.5, 0);
    shade(L[0], L[1], 9.6 * size, 2.7 * size, L[2], 0.5, 0);
    thing('semi', T[0], T[1], 0, size, T[2] + ease * q.turn, shake + ease * 0.03, -ease * 0.1 * Math.sign(q.turn || 1), 0, c, char);
    thing(TRAILER[b.load] || 'van', L[0], L[1], 0, size, L[2] - ease * q.turn * 0.3, shake * 0.5, ease * 0.16 * Math.sign(q.turn || 1), 0, c, char);
    if (dead && ['pipe', 'beam', 'jack'].includes(b.load))
      for (let i = 0; i < 4; i++) {
        const a = L[2] + wob(i + b.n) * 1.1,
          d = (i % 2 ? 1 : -1) * mix(1.5, 5.5 + i * 1.5, ease),
          f = (i - 1.5) * 3.2;
        thing('log', L[0] + Math.cos(L[2]) * f - Math.sin(L[2]) * d, L[1] + Math.sin(L[2]) * f + Math.cos(L[2]) * d, (1 - ease) * 3, size, a, 0, ease * 9, 0, c, -0.25);
      }
    if (dead) continue;
    // black smoke out of the stacks when he pulls away, headlights and red tail lights after dark
    q.hop -= dt;
    if (go && q.hop <= 0) {
      q.hop = 0.16;
      const pull = b.v < W.pace * 0.8;
      F.puff(P.SMOKE, T[0] - Math.cos(T[2]) * 0.8, T[1] - Math.sin(T[2]) * 0.8, 7 * size, pull ? 1.2 : 0.7, 1.7, pull ? 1.3 : 0.8, pull ? [0.13, 0.12, 0.12, 0.7] : [0.5, 0.5, 0.5, 0.4], pull ? 0.6 : 0.25, 0, -Math.cos(T[2]) * 2, -Math.sin(T[2]) * 2, 7);
    }
    if (night > 0.1) {
      A.floor.put(M.LIT, T[0] + Math.cos(T[2]) * 15, T[1] + Math.sin(T[2]) * 15, 17, 12, T[2], [1, 0.92, 0.72], 0.75 * night);
      A.floor.put(M.LIT, L[0] - Math.cos(L[2]) * 11, L[1] - Math.sin(L[2]) * 11, 6, 6, 0, [1, 0.16, 0.08], 0.55 * night);
    }
  }
  // the bus across the road, a barrier on each side of it, and a fire in a barrel
  const B = (A.bus ||= { t: -1, next: 0 }),
    [x, y, a] = along(W, W.bus, W.mid || 0),
    C = Math.cos(a),
    N = Math.sin(a),
    gone = W.hold <= 0;
  if (gone && B.t < 0) {
    B.t = A.t;
    after(x, y, 9);
    for (let i = 0; i < 10; i++) F.puff(P.DUST, x + wob(i) * 9, y + wob(i * 3) * 9, 1, 2.6, 1.5, 1, [0.6, 0.53, 0.43, 0.62], 0.6, i * 0.03, C * 8 + wob(i) * 8, N * 8 + wob(i * 5) * 8, 3);
  }
  const g = gone ? Math.min(1, (A.t - B.t) / 1.5) : 0,
    u = 1 - (1 - g) * (1 - g),
    shove = W.push && !gone ? Math.sin(A.t * 11) * 0.02 + (1 - W.hold / W.hold0) * 0.16 : gone ? 0.16 : 0, // they lean on it, and it gives a little every time
    side = -(W.half || 9) - 5;
  const bx = x + C * (shove * 6 + u * 7) + -N * -side * u,
    by = y + N * (shove * 6 + u * 7) + C * -side * u,
    ba = a + Math.PI / 2 - shove - u * 1.15;
  shade(bx, by, 6.6 * size, 2.6 * size, ba, 0.5, 0);
  thing('bus', bx, by, 0, size, ba, 0, W.push && !gone ? Math.sin(A.t * 11) * 0.025 : 0, 0, YOU, 0);
  const H = W.half || 9;
  for (const [o, z, turn] of [[H - 1.2, 1, 0], [-H + 1.2, 1, 0], [H + 1.6, -2.4, 0.5], [-H - 1.6, -2.4, -0.5]]) {
    const kx = x - C * z + N * o,
      ky = y - N * z - C * o;
    thing('jersey', kx + (gone && Math.abs(o) < H ? C * u * 5 * Math.abs(wob(o)) : 0), ky + (gone && Math.abs(o) < H ? N * u * 5 * Math.abs(wob(o + 1)) : 0), 0, size, a + Math.PI / 2 + turn + (Math.abs(o) < H ? u * wob(o + 2) * 2 : 0), 0, 0, 0, YOU, 0);
  }
  for (const o of [H + 5.5, -H - 5.5]) {
    const kx = x + N * o,
      ky = y - C * o;
    thing('barrel', kx, ky, 0, size, 0, 0, 0, 0, YOU, 0);
    A.floor.put(M.LIT, kx, ky, 15, 15, 0, [1, 0.56, 0.2], (0.3 + 0.5 * night) * (0.85 + 0.15 * Math.sin(A.t * 13 + o)));
  }
  B.next -= dt;
  if (B.next <= 0) {
    B.next = 0.1;
    for (const o of [H + 5.5, -H - 5.5]) F.puff(P.FIRE, x + N * o + wob(A.t) * 0.7, y - C * o + wob(A.t * 3) * 0.7, 2 * size, 1, 0.2, 0.45, [1, 0.56, 0.16, 0.95], 0.95, 0, 0.5, 0.2, 7);
  }
}

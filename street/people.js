// Little people, trucks and drones: their shapes, and how they bend. Who stands where is decided in raid-art.js.
import { THREE } from './map.js';
import { U, geom, SOLID, HAZE, instanced } from './kit3.js';
import { id as HERE } from './towns.js';
// Shapes are made of round and tapered pieces. x is forward, y up, z to the right-hand side.
// Every piece has a paint and a bone. Bones: 0 body, 1 and -1 legs, 2 and -2 arms, 3 head, 4 weapon, 5 coat tails, 6 what turns on top of a vehicle.
// A paint is [red, green, blue, kind]: kind 0 as it is, 1 the owner's colour times the first number, 0.5 skin (everyone gets their own tone).
const OWN = (v = 0.8) => [v, v, v, 1], // 0.8 is the plain colour, less is darker, 1 is brighter
  INK = [0.12, 0.13, 0.16, 0],
  SKIN = [1, 1, 1, 0.5],
  WOOD = [0.5, 0.32, 0.19, 0],
  LEATHER = [0.33, 0.23, 0.16, 0],
  STEEL = [0.58, 0.61, 0.65, 0],
  GLASS = [0.3, 0.46, 0.58, 0],
  LAMP = [1, 0.94, 0.78, 0],
  WHITE = [0.95, 0.95, 0.92, 0],
  GREEN = [0.08, 0.6, 0.3, 0], // the first aid sign from every shop and oil lease: a white cross on green
  HAZARD = [0.98, 0.78, 0.1, 0],
  PANTS = [[0.2, 0.25, 0.36, 0], [0.36, 0.33, 0.25, 0], [0.19, 0.21, 0.23, 0]],
  VEST = [[0.3, 0.26, 0.22, 0], [0.5, 0.44, 0.32, 0], [0.2, 0.22, 0.25, 0]];
let lite = false; // while a light model is being made: fewer sides, and nothing too small to see from battle height
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((v) => v / l);
  };
const kit = (tier = 0) => {
  const o = { p: [], n: [], c: [], b: [], bone: 0, tier };
  const put = (q, n, c) => {
    o.p.push(...q);
    o.n.push(...n);
    o.c.push(...c);
    o.b.push(o.bone);
  };
  o.on = (b) => {
    o.bone = b;
    return o;
  };
  o.face = (Q, from, paint) => {
    let n = unit(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0])));
    const m = Q.reduce((s, q) => s.map((v, k) => v + q[k] / Q.length), [0, 0, 0]),
      d = sub(m, from);
    if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) n = n.map((v) => -v);
    for (let k = 1; k < Q.length - 1; k++) for (const q of [Q[0], Q[k], Q[k + 1]]) put(q, n, paint);
  };
  // a pipe or a cone from a to b, ra and rb wide at its ends; flat squeezes it
  o.cyl = (a, b, ra, rb, paint, n = 8, flat = 1) => {
    if (lite) {
      const r = Math.max(ra, rb),
        l = Math.hypot(...sub(a, b));
      if (r < 0.03 || (r < 0.1 && l < 0.18)) return;
      n = r < 0.09 ? 3 : r < 0.17 ? 4 : Math.min(n, 6);
    }
    const L = sub(b, a),
      d = unit(L),
      s = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      w = cross(d, s),
      lean = (ra - rb) / (Math.hypot(...L) || 1),
      at = (e, r, k) => {
        const t = ((k + 0.5) / n) * 6.2832;
        return e.map((v, h) => v + s[h] * Math.cos(t) * r + w[h] * Math.sin(t) * r * flat);
      },
      out = (k) => {
        const t = ((k + 0.5) / n) * 6.2832;
        return unit(d.map((v, h) => v * lean + s[h] * Math.cos(t) + w[h] * Math.sin(t)));
      },
      mid = a.map((v, h) => (v + b[h]) / 2);
    for (let k = 0; k < n; k++) {
      const A = at(a, ra, k),
        B = at(a, ra, k + 1),
        C = at(b, rb, k + 1),
        D = at(b, rb, k),
        m = out(k),
        q = out(k + 1);
      if (ra > 0.001) for (const [v, e] of [[A, m], [B, q], [C, q]]) put(v, e, paint);
      if (rb > 0.001) for (const [v, e] of [[A, m], [C, q], [D, m]]) put(v, e, paint);
    }
    const lid = (e, r) =>
      o.face(
        Array.from({ length: n }, (_, k) => at(e, r, k)),
        mid,
        paint,
      );
    if (ra > 0.02 && !(lite && (ra < 0.17 || b[1] - a[1] > 0.02))) lid(a, ra);
    if (rb > 0.02 && !(lite && rb < 0.13)) lid(b, rb);
  };
  o.box = (x0, x1, y0, y1, z0, z1, paint, tx = 0, tz = 0) => {
    if (lite && [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b)[1] < 0.11) return;
    const L = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      T = [
        [x0 + tx, y1, z0 + tz],
        [x1 - tx, y1, z0 + tz],
        [x1 - tx, y1, z1 - tz],
        [x0 + tx, y1, z1 - tz],
      ],
      m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    o.face(T, m, paint);
    if (!lite) o.face(L, m, paint);
    for (let k = 0; k < 4; k++) o.face([L[k], L[(k + 1) % 4], T[(k + 1) % 4], T[k]], m, paint);
  };
  o.wheel = (x, z, r, w, hub = STEEL) => {
    o.cyl([x, r, z - w], [x, r, z + w], r, r, INK, 14);
    const e = Math.sign(z) || 1;
    o.cyl([x, r, z + e * w], [x, r, z + e * (w + 0.04)], r * 0.58, r * 0.5, hub, 10);
  };
  o.done = () => {
    const g = new THREE.BufferGeometry(),
      n = o.b.length,
      c = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      // a little darker low down, as if the light did not get there
      const e = Math.min(1, 0.8 + o.p[i * 3 + 1] * 0.14);
      for (let k = 0; k < 3; k++) c[i * 4 + k] = Math.min(255, o.c[i * 4 + k] * e * 255);
      c[i * 4 + 3] = o.c[i * 4 + 3] * 255;
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(o.n.map((v) => v * 127)), 3, true));
    g.setAttribute('tint', new THREE.BufferAttribute(c, 4, true));
    g.setAttribute('bone', new THREE.BufferAttribute(new Float32Array(o.b), 1));
    return g;
  };
  return o;
};

// ---------- a person, piece by piece. w = how wide they are built ----------
function legs(t, pants, boot, knee, w = 1) {
  for (const s of [-1, 1]) {
    t.on(s);
    t.cyl([0, 0.94, s * 0.17 * w], [0.02, 0.5, s * 0.19 * w], 0.19 * w, 0.145 * w, pants);
    t.cyl([0.02, 0.485, s * 0.19 * w], [0, 0.18, s * 0.19 * w], 0.145 * w, 0.115 * w, pants);
    t.box(-0.14, 0.28, 0, 0.25, s * 0.19 * w - 0.125, s * 0.19 * w + 0.125, boot, 0.03, 0.02);
    if (knee) t.box(0.08, 0.21, 0.4, 0.62, s * 0.19 * w - 0.11, s * 0.19 * w + 0.11, knee);
  }
  t.on(0);
}
function trunk(t, top, belt, w = 1) {
  t.cyl([0, 0.84, 0], [0, 1.0, 0], 0.28 * w, 0.29 * w, belt, 10, 0.88);
  t.cyl([0, 0.99, 0], [0, 1.24, 0], 0.285 * w, 0.3 * w, top, 10, 0.86);
  t.cyl([0, 1.23, 0], [0, 1.54, 0], 0.3 * w, 0.385 * w, top, 10, 0.8);
  t.cyl([0, 1.53, 0], [0, 1.69, 0], 0.38 * w, 0.17 * w, top, 10, 0.8);
}
const limb = (t, bone, P, ra, rb, rc, sleeve, hand) => {
  // shoulder, elbow, hand
  t.on(bone);
  t.cyl(P[0], P[1], ra, rb, sleeve);
  t.cyl(P[1], P[2], rb, rc, sleeve);
  const d = unit(sub(P[2], P[1]));
  t.cyl(
    P[2],
    P[2].map((v, k) => v + d[k] * 0.16),
    rc * 1.22,
    rc * 0.7,
    hand,
  );
  t.on(0);
};
function gunArms(t, sleeve, hand, w = 1, y = 1.32) {
  limb(t, 2, [[0, 1.5, 0.37 * w], [0.18, 1.2, 0.48 * w], [0.34, y - 0.05, 0.24]], 0.145 * w, 0.115 * w, 0.085, sleeve, hand);
  limb(t, -2, [[0, 1.5, -0.37 * w], [0.4, 1.24, -0.34 * w], [0.68, y - 0.03, 0.06]], 0.145 * w, 0.11 * w, 0.085, sleeve, hand);
}
function head(t, skin = SKIN, hair = null) {
  t.on(3);
  t.cyl([0, 1.62, 0], [0.01, 1.76, 0], 0.11, 0.11, skin);
  t.cyl([0.02, 1.72, 0], [0.02, 1.87, 0], 0.15, 0.205, skin, 10);
  t.cyl([0.02, 1.87, 0], [0.02, 2.07, 0], 0.205, 0.19, skin, 10);
  t.box(0.2, 0.27, 1.85, 1.95, -0.035, 0.035, skin, 0.02);
  for (const z of [-0.085, 0.085]) {
    t.box(0.19, 0.216, 1.94, 1.985, z - 0.032, z + 0.032, INK);
    t.box(0.18, 0.222, 2.0, 2.02, z - 0.045, z + 0.045, hair || LEATHER);
  }
  if (hair) t.cyl([-0.03, 1.8, 0], [-0.02, 2.04, 0], 0.205, 0.205, hair, 10);
}
const HAIR = [0.2, 0.14, 0.1, 0];
function rifle(t, { long = 0, wood = null, scope = 0, mag = 0, legs: bi = 0, y = 1.32 } = {}) {
  const g = wood || INK,
    x = 1.12 + long;
  t.on(4);
  t.box(-0.14, 0.34, y - 0.14, y + 0.05, 0.125, 0.225, g, 0.02, 0);
  t.box(0.3, 0.66, y - 0.06, y + 0.09, 0.115, 0.235, INK);
  t.cyl([0.62, y + 0.03, 0.175], [x, y + 0.03, 0.175], 0.05, 0.042, long ? STEEL : INK);
  t.cyl([0.66, y - 0.05, 0.175], [0.98, y - 0.05, 0.175], 0.07, 0.065, g);
  if (mag) t.box(0.5, 0.61, y - 0.34, y - 0.02, 0.13, 0.22, INK);
  if (scope) {
    t.cyl([0.24, y + 0.17, 0.175], [0.7, y + 0.17, 0.175], 0.055, 0.068, INK);
    t.cyl([0.7, y + 0.17, 0.175], [0.72, y + 0.17, 0.175], 0.05, 0.05, GLASS);
  }
  if (bi) for (const s of [-1, 1]) t.cyl([x - 0.35, y, 0.175], [x - 0.24, y - 0.3, 0.175 + s * 0.16], 0.02, 0.02, INK);
  t.on(0);
}
const helmet = (t, paint, band) => {
  t.on(3);
  t.cyl([-0.01, 1.95, 0], [-0.01, 2.07, 0], 0.275, 0.27, paint, 12);
  t.cyl([-0.01, 2.07, 0], [-0.01, 2.21, 0], 0.27, 0.2, paint, 12);
  t.cyl([-0.01, 2.21, 0], [-0.01, 2.28, 0], 0.2, 0.08, paint, 12);
  if (band) t.cyl([-0.01, 1.99, 0], [-0.01, 2.05, 0], 0.285, 0.285, band, 12);
};
const cap = (t, paint, badge = WHITE) => {
  t.on(3);
  t.cyl([0, 1.98, 0], [0, 2.12, 0], 0.235, 0.225, paint, 10);
  t.cyl([0, 2.12, 0], [-0.01, 2.22, 0], 0.225, 0.1, paint, 10);
  t.box(0.14, 0.48, 1.98, 2.035, -0.17, 0.17, paint, 0.02, 0.03);
  if (badge) t.box(0.205, 0.24, 2.03, 2.14, -0.075, 0.075, badge);
};
// a knitted toque: a thick rim, a stripe, and the pompom
const toque = (t, paint) => {
  t.on(3);
  t.cyl([0, 1.96, 0], [0, 2.08, 0], 0.25, 0.25, [0.95, 0.94, 0.9, 0], 10);
  t.cyl([0, 2.08, 0], [0, 2.2, 0], 0.235, 0.215, paint, 10);
  t.cyl([0, 2.2, 0], [-0.01, 2.31, 0], 0.215, 0.1, paint, 10);
  t.cyl([-0.01, 2.3, 0], [-0.01, 2.36, 0], 0.06, 0.095, [0.97, 0.96, 0.93, 0], 7);
  t.cyl([-0.01, 2.36, 0], [-0.01, 2.43, 0], 0.095, 0.03, [0.97, 0.96, 0.93, 0], 7);
};
// a cowboy hat: brim turned up at the sides, a tall pinched crown. R is how wide the brim is
const stetson = (t, felt, band, R = 0.64, under = felt) => {
  t.on(3);
  const n = lite ? 8 : 16,
    rim = (k, r) => {
      const a = (k / n) * 6.2832,
        s = Math.sin(a);
      return [Math.cos(a) * r * 1.12, 2.04 + s * s * 0.14 * (r / 0.6) - Math.cos(a) * 0.03, s * r * 0.92];
    };
  for (let k = 0; k < n; k++) {
    const Q = [rim(k, 0.22), rim(k + 1, 0.22), rim(k + 1, R), rim(k, R)];
    t.face(Q, [0, 0, 0], felt);
    if (!lite) t.face(Q.map((q) => [q[0], q[1] - 0.025, q[2]]), [0, 9, 0], under);
  }
  t.cyl([0, 2.03, 0], [0, 2.1, 0], 0.245, 0.24, band, 12);
  t.cyl([0, 2.1, 0], [0.01, 2.32, 0], 0.24, 0.2, felt, 12);
  t.cyl([0.01, 2.32, 0], [0.02, 2.37, 0], 0.2, 0.1, felt, 12, 1.2);
};
// the white cross on green, on the back of a pack, front of a case, top of a helmet
const aid = (t, x, y, z, s, flat) => {
  if (flat) {
    t.box(x - s, x + s, y, y + 0.02, z - s * 0.32, z + s * 0.32, WHITE);
    t.box(x - s * 0.32, x + s * 0.32, y, y + 0.021, z - s, z + s, WHITE);
  } else {
    t.box(x, x + 0.02, y - s, y + s, z - s * 0.32, z + s * 0.32, WHITE);
    t.box(x, x + 0.021, y - s * 0.32, y + s * 0.32, z - s, z + s, WHITE);
  }
};
function fighter(kind, tier, t = kit(tier)) {
  // a local: ball cap or toque first, then a helmet and vest, then full army kit. Jacket and hat are always in their street's colour
  const pants = PANTS[tier],
    vest = VEST[tier],
    glove = tier ? INK : SKIN,
    gun = kind === 'goon' || kind === 'wb';
  legs(t, pants, tier > 1 ? INK : LEATHER, tier ? vest : null);
  trunk(t, OWN(0.78), LEATHER);
  if (tier && kind !== 'sparky') {
    t.box(-0.33, 0.35, 1.06, 1.5, -0.27, 0.27, vest, 0.05, 0.03);
    for (const z of [-0.19, 0, 0.19]) t.box(0.33, 0.45, 1.06, 1.24, z - 0.08, z + 0.08, LEATHER);
  } else if (kind === 'goon') {
    for (const z of [-0.17, 0.17]) t.box(0.24, 0.33, 1, 1.58, z - 0.035, z + 0.035, LEATHER);
    t.box(0.28, 0.335, 1.26, 1.33, -0.24, 0.24, LAMP);
  }
  if (tier > 1 && (gun || kind === 'rocket')) {
    t.box(-0.64, -0.3, 1.0, 1.58, -0.27, 0.27, vest, 0.05, 0.05);
    t.cyl([-0.47, 1.66, -0.3], [-0.47, 1.66, 0.3], 0.12, 0.12, OWN(0.6));
    t.cyl([-0.5, 1.5, 0.22], [-0.56, 2.45, 0.24], 0.018, 0.012, INK, 5);
  }
  if (kind !== 'rocket') gunArms(t, OWN(0.72), glove);
  if (kind === 'goon') {
    rifle(t, { wood: tier ? null : WOOD, mag: tier, scope: tier > 1 });
    head(t, SKIN, tier ? null : HAIR);
    if (!tier) HERE === 'calgary' ? stetson(t, [0.97, 0.96, 0.93, 0], OWN(0.95), 0.54, [0.74, 0.72, 0.68, 0]) : HERE === 'edmonton' ? toque(t, OWN(0.95)) : cap(t, OWN(0.95)); // Calgary's white hat, with the street's colour round it; Edmonton's toque
    else helmet(t, OWN(tier > 1 ? 0.72 : 0.85), INK);
    if (tier > 1) t.on(3).box(0.19, 0.3, 2.06, 2.16, -0.15, 0.15, GLASS);
  } else if (kind === 'sparky') {
    // a long cloak and a very long rifle
    t.on(5);
    t.cyl([-0.1, 0.5, 0], [-0.04, 1.18, 0], 0.56, 0.42, OWN(0.5), 10, 0.86);
    t.cyl([-0.04, 1.17, 0], [0, 1.62, 0], 0.42, 0.25, OWN(0.58), 10, 0.84);
    if (tier)
      for (let k = 0; k < (lite ? 5 : 11); k++) {
        // strips of cloth and grass
        const a = 1.1 + k * (lite ? 1.02 : 0.45),
          y = 0.75 + ((k * 7) % 5) * 0.14;
        t.cyl([Math.cos(a) * 0.4 - 0.05, y + 0.18, Math.sin(a) * 0.44], [Math.cos(a) * 0.68 - 0.05, y - 0.16, Math.sin(a) * 0.7], 0.1, 0.03, k % 2 ? OWN(0.4) : [0.36, 0.4, 0.22, 0], 4);
      }
    t.on(0);
    rifle(t, { long: 0.95, wood: tier > 1 ? null : WOOD, scope: 1, bi: tier > 1 });
    head(t, SKIN, HAIR);
    t.cyl([0, 1.99, 0], [0, 2.03, 0], 0.42, 0.4, OWN(0.66), 12); // a wide brim
    t.cyl([0, 2.03, 0], [-0.01, 2.2, 0], 0.235, 0.19, OWN(0.66), 10);
    t.cyl([0, 2.04, 0], [0, 2.09, 0], 0.245, 0.24, INK, 10);
  } else if (kind === 'wb') {
    // a powder keg held out in front, fuse lit
    t.on(4);
    t.cyl([0.78, 0.82, 0], [0.78, 1.7, 0], 0.42, 0.42, HAZARD, 12);
    for (const y of [0.9, 1.22, 1.54]) t.cyl([0.78, y, 0], [0.78, y + 0.12, 0], 0.44, 0.44, INK, 12);
    t.cyl([0.78, 1.7, 0], [0.78, 1.72, 0], 0.4, 0.36, LEATHER, 12);
    t.cyl([0.78, 1.72, 0], [0.9, 2.0, 0.1], 0.04, 0.035, LAMP, 5);
    head(t, SKIN, HAIR);
    t.cyl([0, 1.98, 0], [0, 2.05, 0], 0.3, 0.27, OWN(0.95), 12); // hard hat
    t.cyl([0, 2.05, 0], [0, 2.24, 0], 0.255, 0.1, OWN(0.95), 12);
    t.box(-0.25, 0.25, 2.1, 2.26, -0.035, 0.035, WHITE, 0.1);
    if (tier) t.box(0.17, 0.25, 1.9, 2.0, -0.17, 0.17, GLASS);
  } else if (kind === 'rocket') {
    // a tube on the shoulder: a welded oilfield pipe, then a real rocket launcher, then a boxy missile launcher with a sight
    const y = 1.84,
      z = 0.3,
      m = tier > 1 ? [0.34, 0.38, 0.36, 0] : tier ? [0.5, 0.52, 0.42, 0] : STEEL,
      R = 0.17 + tier * 0.02;
    limb(t, 2, [[0, 1.5, 0.37], [0.26, 1.3, 0.5], [0.36, 1.62, 0.34]], 0.145, 0.115, 0.085, OWN(0.72), glove);
    limb(t, -2, [[0, 1.5, -0.37], [0.42, 1.36, -0.2], [0.62, 1.66, 0.2]], 0.145, 0.11, 0.085, OWN(0.72), glove);
    t.on(4);
    t.cyl([-0.95, y, z], [1.15, y, z], R, R, m, 10);
    t.cyl([-1.18, y, z], [-0.95, y, z], R * 1.5, R, INK, 10);
    for (const x of [-0.5, 0.25]) t.cyl([x, y, z], [x + 0.14, y, z], R * 1.2, R * 1.2, OWN(0.9), 10);
    t.cyl([1.15, y, z], [1.32, y, z], R * 0.95, R * 1.15, [0.86, 0.3, 0.12, 0], 10);
    t.cyl([1.32, y, z], [1.62, y, z], R * 1.15, 0.02, [0.86, 0.3, 0.12, 0], 10);
    if (tier > 1) {
      t.box(-0.1, 0.42, y + 0.12, y + 0.42, z - 0.16, z + 0.16, INK, 0.03, 0.02);
      t.box(0.42, 0.46, y + 0.16, y + 0.36, z - 0.1, z + 0.1, GLASS);
    }
    t.on(0);
    for (const q of [-0.22, 0.1]) {
      // spare rockets on the back
      t.cyl([-0.42, 0.95, q - 0.04], [-0.47, 1.8, q - 0.06], 0.1, 0.1, m);
      t.cyl([-0.47, 1.8, q - 0.06], [-0.48, 2.04, q - 0.06], 0.1, 0.01, [0.86, 0.3, 0.12, 0]);
    }
    head(t, SKIN, HAIR);
    if (tier) helmet(t, OWN(0.78), INK);
    else {
      // a welder's mask pushed up over a hard hat
      t.cyl([0, 1.98, 0], [0, 2.06, 0], 0.27, 0.26, OWN(0.95), 12);
      t.cyl([0, 2.06, 0], [0, 2.22, 0], 0.25, 0.1, OWN(0.95), 12);
      t.box(0.12, 0.32, 2.06, 2.36, -0.17, 0.17, INK, 0.03, 0.02);
    }
  } else if (kind === 'medic') {
    // a first aid kit held out front, and a big white pack with the green sign
    t.on(4);
    t.box(0.5, 0.94, 0.98, 1.36, -0.1, 0.44, WHITE, 0.02, 0.02);
    t.box(0.935, 0.95, 1.01, 1.33, 0, 0.34, GREEN);
    aid(t, 0.945, 1.17, 0.17, 0.13);
    t.on(0);
    t.box(-0.76, -0.3, 0.92, 1.76, -0.38, 0.38, WHITE, 0.05, 0.05);
    t.box(-0.785, -0.74, 1.06, 1.62, -0.27, 0.27, GREEN);
    t.box(-0.7, -0.36, 1.755, 1.775, -0.28, 0.28, GREEN);
    aid(t, -0.805, 1.34, 0, 0.2);
    aid(t, -0.53, 1.775, 0, 0.15, 1);
    if (tier) t.cyl([-0.52, 0.86, -0.36], [-0.52, 0.86, 0.36], 0.13, 0.13, OWN(0.6));
    head(t, SKIN, HAIR);
    helmet(t, WHITE, GREEN);
    aid(t, -0.01, 2.27, 0, 0.13, 1);
  }
  return t;
}

// ---------- the four bosses, and the people round them ----------
const coat = (t, paint, y0, y1, r0, r1, open = 0, flat = 0.86) => {
  // coat tails, open at the front
  t.on(5);
  const n = lite ? 6 : 12,
    at = (k, r, y) => {
      const a = open + ((6.2832 - open * 2) * k) / n;
      return [Math.cos(a) * r * flat, y, Math.sin(a) * r];
    };
  for (let k = 0; k < n; k++) t.face([at(k, r0, y0), at(k + 1, r0, y0), at(k + 1, r1, y1), at(k, r1, y1)], [0, y1, 0], paint);
  t.on(0);
};
const ring = (t, y, r, s, paint, flat = 1, n = lite ? 7 : 12) => {
  // a soft roll round the neck or the hem
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.2832,
      b = ((k + 1) / n) * 6.2832;
    t.cyl([Math.cos(a) * r * flat, y, Math.sin(a) * r], [Math.cos(b) * r * flat, y, Math.sin(b) * r], s, s, paint, 6);
  }
};
const BOSSES = [
  (t) => {
    // you: gold cap, dark glasses, gaiter over the chin, a long gold coat. Nobody can tell who is under there
    const DARK = [0.17, 0.18, 0.21, 0];
    legs(t, DARK, INK, null, 1.05);
    trunk(t, DARK, LEATHER, 1.08);
    coat(t, OWN(0.74), 0.34, 1.1, 0.58, 0.37, 0.5);
    coat(t, OWN(0.84), 1.08, 1.6, 0.385, 0.45, 0.42, 0.84);
    t.cyl([0, 1.55, 0], [0, 1.72, 0], 0.44, 0.2, OWN(0.9), 12, 0.84);
    for (const z of [-0.2, 0.2]) t.box(0.3, 0.36, 1.06, 1.62, z - 0.05, z + 0.05, OWN(1));
    t.cyl([-0.02, 1.62, 0], [-0.04, 1.86, 0], 0.22, 0.27, OWN(0.66), 12); // collar up
    gunArms(t, OWN(0.84), INK, 1.14);
    rifle(t, { wood: WOOD, scope: 1, long: 0.25 });
    head(t, [0.8, 0.6, 0.47, 0], [0.14, 0.12, 0.12, 0]);
    t.cyl([0.03, 1.68, 0], [0.03, 1.9, 0], 0.205, 0.226, DARK, 12);
    t.cyl([0.03, 1.77, 0], [0.03, 1.82, 0], 0.228, 0.232, OWN(0.9), 12);
    t.box(0.16, 0.25, 1.925, 2.02, -0.2, 0.2, INK, 0.01, 0.01);
    t.box(0.247, 0.256, 1.95, 2.0, -0.17, 0.17, [0.34, 0.38, 0.44, 0]);
    cap(t, OWN(1), INK);
  },
  (t) => {
    // Dozer: a big man with a ginger beard, welding goggles, a rose bandana and a steel plate on his shoulder
    const BEARD = [0.82, 0.38, 0.12, 0],
      FACE = [0.88, 0.62, 0.5, 0];
    legs(t, [0.24, 0.22, 0.22, 0], LEATHER, STEEL, 1.28);
    trunk(t, OWN(0.7), LEATHER, 1.5);
    t.box(-0.46, 0.5, 1.02, 1.52, -0.36, 0.36, LEATHER, 0.06, 0.04);
    t.box(0.49, 0.53, 0.9, 1.0, -0.12, 0.12, STEEL);
    limb(t, 2, [[0, 1.52, 0.55], [0.2, 1.18, 0.7], [0.4, 1.26, 0.3]], 0.22, 0.17, 0.125, FACE, INK);
    limb(t, -2, [[0, 1.52, -0.55], [0.44, 1.22, -0.52], [0.76, 1.28, 0.04]], 0.22, 0.17, 0.125, FACE, INK);
    t.on(0);
    for (const [r, R, y] of [[0.36, 0.3, 1.5], [0.3, 0.12, 1.68]]) t.cyl([0, y, 0.6], [0, y + 0.19, 0.57], r, R, STEEL, 10);
    for (const x of [-0.18, 0.18]) t.cyl([x, 1.62, 0.84], [x * 1.1, 1.72, 1.02], 0.07, 0.01, STEEL, 6);
    t.box(-0.34, 0.34, 1.48, 1.56, 0.4, 0.94, OWN(0.9), 0.04);
    // a pipe wrench as long as a person
    t.on(4);
    t.cyl([-0.5, 1.02, 0.24], [1.45, 1.5, 0.12], 0.075, 0.085, [0.75, 0.14, 0.1, 0]);
    t.box(1.3, 1.95, 1.4, 1.62, -0.02, 0.26, STEEL, 0.04);
    t.box(1.55, 1.75, 1.6, 1.94, -0.02, 0.26, STEEL);
    t.box(1.72, 2.02, 1.78, 1.96, -0.02, 0.26, STEEL, 0.03);
    head(t, FACE, BEARD);
    t.cyl([0.06, 1.9, 0], [0.13, 1.5, 0], 0.24, 0.1, BEARD, 10);
    t.cyl([0.14, 1.52, 0], [0.18, 1.34, 0], 0.13, 0.02, BEARD, 8);
    t.cyl([0, 2.0, 0], [-0.01, 2.14, 0], 0.235, 0.22, OWN(0.95), 12);
    t.cyl([-0.01, 2.14, 0], [-0.02, 2.24, 0], 0.22, 0.09, OWN(0.95), 12);
    for (const z of [-0.07, 0.07]) t.cyl([-0.2, 2.04, z], [-0.46, 1.84, z * 2.6], 0.07, 0.04, OWN(0.8), 5); // the knot
    t.cyl([0, 1.97, 0], [0, 2.03, 0], 0.242, 0.242, LEATHER, 12);
    for (const z of [-0.095, 0.095]) {
      t.cyl([0.19, 2.0, z], [0.3, 2.0, z], 0.09, 0.085, STEEL, 10);
      t.cyl([0.3, 2.0, z], [0.31, 2.0, z], 0.065, 0.06, [0.12, 0.34, 0.24, 0], 10);
    }
  },
  (t) => {
    // Nikki: toque, black hair, blue parka with a fur collar
    const FUR = [0.93, 0.87, 0.76, 0],
      HAIRB = [0.07, 0.07, 0.1, 0],
      FACE = [0.9, 0.69, 0.55, 0];
    legs(t, [0.13, 0.14, 0.18, 0], [0.55, 0.43, 0.3, 0], null, 0.96);
    trunk(t, OWN(0.76), OWN(0.5), 1.08);
    coat(t, OWN(0.66), 0.62, 1.12, 0.48, 0.36, 0.12);
    t.on(5);
    ring(t, 0.64, 0.47, 0.065, FUR, 0.86);
    t.on(0);
    t.box(0.28, 0.34, 0.98, 1.56, -0.025, 0.025, STEEL);
    ring(t, 1.68, 0.27, 0.115, FUR, 0.95);
    t.cyl([-0.18, 1.5, 0], [-0.42, 1.78, 0], 0.28, 0.16, OWN(0.58), 8); // the hood, down
    gunArms(t, OWN(0.76), [0.9, 0.9, 0.9, 0], 1.06);
    for (const b of [[2, 0.27, 1.25, 0.31], [-2, 0.58, 1.27, -0.06]]) {
      t.on(b[0]);
      t.cyl([b[1] - 0.05, b[2], b[3]], [b[1] + 0.05, b[2] + 0.01, b[3]], 0.125, 0.125, FUR, 8);
    }
    rifle(t, { long: 0.75, scope: 1, bi: 1 });
    head(t, FACE, HAIRB);
    t.cyl([-0.1, 2.0, 0], [-0.2, 1.42, 0], 0.235, 0.15, HAIRB, 10, 0.72);
    for (const z of [-0.2, 0.2]) t.cyl([0.05, 2.0, z * 0.85], [0.1, 1.5, z * 1.25], 0.085, 0.05, HAIRB, 7);
    t.cyl([0, 1.98, 0], [0, 2.08, 0], 0.255, 0.25, WHITE, 12);
    t.cyl([0, 2.07, 0], [-0.02, 2.26, 0], 0.24, 0.17, OWN(0.95), 12);
    t.cyl([-0.02, 2.26, 0], [-0.03, 2.33, 0], 0.17, 0.06, OWN(0.95), 12);
    t.cyl([-0.03, 2.3, 0], [-0.03, 2.39, 0], 0.07, 0.115, WHITE, 9);
    t.cyl([-0.03, 2.39, 0], [-0.03, 2.48, 0], 0.115, 0.05, WHITE, 9);
  },
  (t) => {
    // Duke: cream cowboy hat, silver moustache, violet suit jacket
    const CREAM = [0.96, 0.9, 0.76, 0],
      SILVER = [0.86, 0.87, 0.9, 0],
      FACE = [0.85, 0.63, 0.5, 0];
    legs(t, [0.2, 0.18, 0.25, 0], [0.42, 0.22, 0.12, 0], null, 1);
    trunk(t, WHITE, LEATHER, 1.06);
    coat(t, OWN(0.66), 0.66, 1.1, 0.5, 0.36, 0.55);
    coat(t, OWN(0.78), 1.08, 1.56, 0.37, 0.44, 0.45, 0.84);
    t.cyl([0, 1.52, 0], [0, 1.68, 0], 0.43, 0.2, OWN(0.86), 12, 0.84);
    for (const z of [-0.17, 0.17]) t.box(0.29, 0.36, 1.1, 1.6, z - 0.055, z + 0.055, OWN(0.55), 0, 0.02);
    t.box(0.3, 0.34, 1.16, 1.6, -0.03, 0.03, INK);
    t.box(0.29, 0.34, 0.9, 0.99, -0.09, 0.09, [0.95, 0.76, 0.3, 0]);
    limb(t, 2, [[0, 1.5, 0.4], [0.42, 1.36, 0.42], [0.8, 1.42, 0.3]], 0.15, 0.12, 0.09, OWN(0.78), FACE);
    limb(t, -2, [[0, 1.5, -0.4], [-0.1, 1.2, -0.66], [0.14, 1.04, -0.42]], 0.15, 0.12, 0.09, OWN(0.78), FACE);
    t.on(4); // a long silver revolver
    t.box(0.88, 1.06, 1.26, 1.5, 0.25, 0.35, WOOD, 0.02);
    t.cyl([0.98, 1.52, 0.3], [1.5, 1.55, 0.3], 0.055, 0.05, SILVER, 8);
    t.cyl([1.0, 1.5, 0.3], [1.16, 1.505, 0.3], 0.095, 0.095, SILVER, 8);
    head(t, FACE, SILVER);
    t.cyl([0.2, 1.845, -0.005], [0.17, 1.76, -0.16], 0.05, 0.025, SILVER, 6);
    t.cyl([0.2, 1.845, 0.005], [0.17, 1.76, 0.16], 0.05, 0.025, SILVER, 6);
    stetson(t, CREAM, LEATHER, 0.64, [0.7, 0.62, 0.5, 0]);
  },
];
function guard(tier, t = kit(tier)) {
  // the people round a boss: black from head to toe, with a sash and a beret in the colour of the street
  const B = [0.15, 0.16, 0.19, 0];
  legs(t, B, INK, tier ? VEST[2] : null, 1.08);
  trunk(t, B, LEATHER, 1.14);
  t.face([[0.34, 1.0, -0.24], [0.34, 1.16, -0.3], [0.36, 1.62, 0.3], [0.36, 1.44, 0.3]], [0, 1.3, 0], OWN(0.95));
  t.face([[-0.34, 1.0, -0.24], [-0.34, 1.16, -0.3], [-0.36, 1.62, 0.3], [-0.36, 1.44, 0.3]], [0, 1.3, 0], OWN(0.95));
  for (const z of [-0.36, 0.36]) t.cyl([0, 1.5, z], [0, 1.64, z * 0.9], 0.2, 0.1, OWN(0.9), 8);
  gunArms(t, B, INK, 1.1);
  rifle(t, { mag: 1, scope: tier > 1 });
  head(t, SKIN, HAIR);
  t.box(0.17, 0.235, 1.93, 1.99, -0.17, 0.17, INK);
  t.cyl([0, 2.0, 0], [0, 2.06, 0], 0.225, 0.235, INK, 12);
  t.cyl([0, 2.06, 0], [0.02, 2.17, 0.07], 0.3, 0.17, OWN(0.9), 12);
  return t;
}

// ---------- vehicles ----------
function rider(t, tier, x, y) {
  // sits on a quad
  for (const s of [-1, 1]) {
    t.cyl([x, y + 0.9, s * 0.2], [x + 0.5, y + 0.86, s * 0.34], 0.17, 0.14, PANTS[tier]);
    t.cyl([x + 0.5, y + 0.86, s * 0.34], [x + 0.5, y + 0.3, s * 0.36], 0.13, 0.11, PANTS[tier]);
    t.cyl([x, y + 1.5, s * 0.36], [x + 0.3, y + 1.24, s * 0.48], 0.14, 0.11, OWN(0.8));
    t.cyl([x + 0.3, y + 1.24, s * 0.48], [x + 0.52, y + 1.3, s * 0.38], 0.11, 0.09, OWN(0.8));
  }
  t.cyl([x, y + 0.86, 0], [x, y + 1.24, 0], 0.29, 0.3, OWN(0.8), 10);
  t.cyl([x, y + 1.23, 0], [x, y + 1.54, 0], 0.3, 0.37, OWN(0.8), 10, 0.8);
  t.cyl([x, y + 1.53, 0], [x, y + 1.68, 0], 0.37, 0.16, OWN(0.8), 10, 0.8);
  if (tier) t.box(x - 0.32, x + 0.33, y + 1.05, y + 1.48, -0.26, 0.26, VEST[tier], 0.04, 0.03);
  t.cyl([x + 0.02, y + 1.7, 0], [x + 0.02, y + 1.86, 0], 0.17, 0.27, OWN(0.95), 12); // full helmet
  t.cyl([x + 0.02, y + 1.86, 0], [x + 0.02, y + 2.08, 0], 0.27, 0.25, OWN(0.95), 12);
  t.cyl([x + 0.02, y + 2.08, 0], [x + 0.01, y + 2.2, 0], 0.25, 0.1, OWN(0.95), 12);
  t.box(x + 0.16, x + 0.3, y + 1.86, y + 2.0, -0.19, 0.19, INK, 0.02, 0.02);
}
function quad(tier) {
  const t = kit(tier);
  for (const x of [-0.78, 0.8]) for (const z of [-0.62, 0.62]) t.wheel(x, z, 0.44, 0.18);
  t.box(-1, 1, 0.5, 0.78, -0.3, 0.3, INK);
  t.box(-1.18, -0.3, 0.88, 1.03, -0.74, 0.74, OWN(0.92), 0.12, 0.14);
  t.box(0.38, 1.24, 0.88, 1.05, -0.74, 0.74, OWN(0.92), 0.14, 0.14);
  t.box(-0.62, 0.3, 0.76, 0.98, -0.22, 0.22, INK, 0.05, 0.03);
  t.box(0.3, 1.04, 0.8, 1.2, -0.25, 0.25, OWN(0.75), 0.1, 0.06);
  for (const z of [-0.28, 0.28]) t.cyl([1.18, 0.94, z], [1.26, 0.94, z], 0.12, 0.12, LAMP);
  t.cyl([0.42, 1.1, 0], [0.3, 1.34, 0], 0.05, 0.04, INK);
  t.cyl([0.28, 1.36, -0.46], [0.28, 1.36, 0.46], 0.035, 0.035, INK);
  t.box(-1.14, -0.6, 1.06, 1.42, -0.38, 0.38, tier ? VEST[tier] : LEATHER, 0.04, 0.04);
  t.cyl([-1.12, 1.5, -0.32], [-1.12, 1.5, 0.32], 0.11, 0.11, OWN(0.6));
  if (tier) {
    t.box(1.08, 1.36, 0.56, 1.14, -0.6, 0.6, STEEL, 0.1, 0.06);
    t.cyl([0.86, 1.22, 0.36], [1.8, 1.3, 0.36], 0.06, 0.05, INK);
    t.box(0.56, 0.92, 1.1, 1.34, 0.24, 0.48, VEST[tier]);
  }
  if (tier > 1)
    for (const z of [-0.56, 0.56]) {
      t.cyl([-0.5, 1.2, z], [0.4, 1.3, z], 0.12, 0.12, VEST[1]);
      t.cyl([0.4, 1.3, z], [0.66, 1.33, z], 0.12, 0.02, [0.86, 0.3, 0.12, 0]);
    }
  t.cyl([-1, 1.2, -0.4], [-1.06, 2.6, -0.4], 0.03, 0.03, STEEL, 5);
  t.box(-1.56, -1.05, 2.2, 2.56, -0.42, -0.38, OWN(1));
  rider(t, tier, -0.15, 0.1);
  return t;
}
function truck(tier) {
  // a farm truck with a gun in the box, then the same truck behind steel plate
  const t = kit(tier),
    plate = [0.44, 0.47, 0.5, 0];
  for (const x of [-1.95, 1.95]) for (const z of [-1.02, 1.02]) t.wheel(x, z, 0.64, 0.22);
  t.box(-3.1, 3, 0.62, 0.9, -0.9, 0.9, INK);
  t.box(1.15, 3, 0.9, 1.62, -1.02, 1.02, OWN(0.84), 0.12, 0.08);
  t.box(-0.35, 1.35, 0.9, 1.6, -1.05, 1.05, OWN(0.84));
  t.box(-0.35, 1.35, 1.6, 2.42, -1.02, 1.02, OWN(0.92), 0.26, 0.14);
  t.box(-0.42, 1.42, 1.72, 2.2, -0.86, 0.86, tier ? plate : GLASS, 0.18, 0.02);
  t.box(-0.16, 0.98, 1.72, 2.18, -1.03, 1.03, tier ? plate : GLASS, 0.12, 0.09);
  for (const z of [-0.98, 0.98]) t.box(-3.1, -0.35, 0.9, 1.6, z - 0.07, z + 0.07, OWN(0.84));
  t.box(-3.14, -3, 0.9, 1.6, -1, 1, OWN(0.84));
  t.box(-3, -0.4, 0.9, 0.98, -0.9, 0.9, LEATHER);
  t.box(2.96, 3.12, 0.62, 0.92, -1.1, 1.1, STEEL);
  t.box(3, 3.05, 1, 1.4, -0.6, 0.6, INK);
  for (const z of [-0.8, 0.8]) t.cyl([2.98, 1.24, z], [3.06, 1.24, z], 0.17, 0.17, LAMP);
  if (!tier) {
    t.box(3.05, 3.44, 0.5, 1.3, -1.2, 1.2, STEEL, 0.14, 0.02); // a grille guard and hay bales for cover
    for (const z of [-0.56, 0.56]) t.box(-2.98, -2.4, 0.98, 1.62, z - 0.34, z + 0.34, [0.78, 0.66, 0.34, 0], 0.03, 0.03);
    t.box(1.5, 2.7, 1.62, 1.66, -0.26, 0.26, WHITE);
  } else {
    t.box(2.6, 3.46, 0.5, 1.5, -1.24, 1.24, plate, 0.36, 0.1); // a plough on the nose
    for (const z of [-1.14, 1.14]) {
      t.box(-3.1, 2.4, 0.55, 1.4, z - 0.05, z + 0.05, plate);
      t.box(-0.3, 1.2, 1.35, 1.78, z - 0.05, z + 0.05, plate);
      for (let k = 0; k < 6; k++) t.cyl([-2.8 + k * 0.95, 1.2, z], [-2.8 + k * 0.95, 1.2, z * 1.07], 0.05, 0.05, INK, 6);
    }
    t.box(0.1, 0.9, 2.42, 2.46, -0.6, 0.6, WHITE);
  }
  // the gunner and the gun turn together
  t.on(6);
  t.cyl([-1.8, 0.98, 0], [-1.8, 1.7, 0], 0.22, 0.13, INK);
  if (tier) t.box(-1.62, -1.42, 1.5, 2.55, -0.62, 0.62, plate, 0.05, 0.06);
  t.cyl([-1.9, 2.02, 0], [0.5, 2.24, 0], 0.11, 0.08, INK);
  t.box(-2.1, -1.5, 1.84, 2.2, -0.16, 0.16, STEEL);
  for (const s of [-1, 1]) t.cyl([-2.3, 2.12, s * 0.36], [-1.95, 2.0, s * 0.16], 0.14, 0.1, OWN(0.72));
  t.cyl([-2.3, 0.98, 0], [-2.3, 1.5, 0], 0.26, 0.28, PANTS[tier], 8);
  t.cyl([-2.3, 1.5, 0], [-2.3, 2.1, 0], 0.3, 0.37, OWN(0.72), 10, 0.8);
  t.cyl([-2.3, 2.1, 0], [-2.3, 2.26, 0], 0.37, 0.16, OWN(0.72), 10, 0.8);
  t.cyl([-2.28, 2.24, 0], [-2.28, 2.5, 0], 0.17, 0.2, SKIN, 8);
  t.cyl([-2.28, 2.48, 0], [-2.28, 2.74, 0], 0.27, 0.14, OWN(0.95), 10);
  t.on(0);
  t.cyl([-3, 1.5, -0.9], [-3, 3.5, -0.9], 0.035, 0.03, STEEL, 5);
  t.box(-3.85, -3.04, 2.86, 3.42, -0.92, -0.88, OWN(1));
  return t;
}
function tank() {
  const t = kit(2),
    HULL = [0.4, 0.43, 0.42, 0],
    DARK = [0.27, 0.29, 0.3, 0];
  for (const z of [-1.4, 1.4]) {
    t.cyl([-2.6, 0.62, z - 0.34], [-2.6, 0.62, z + 0.34], 0.5, 0.5, INK, 12);
    t.cyl([2.6, 0.72, z - 0.34], [2.6, 0.72, z + 0.34], 0.5, 0.5, INK, 12);
    t.box(-2.6, 2.6, 0.12, 1.16, z - 0.34, z + 0.34, INK);
    const e = Math.sign(z);
    for (let k = 0; k < 6; k++) t.cyl([-2.1 + k * 0.84, 0.5, z + e * 0.34], [-2.1 + k * 0.84, 0.5, z + e * 0.42], 0.34, 0.3, DARK, 10);
    t.box(-3, 2.9, 1.18, 1.3, z - 0.46, z + 0.46, OWN(0.72));
    t.box(-2.8, 2.2, 0.82, 1.2, z + e * 0.42 - 0.04, z + e * 0.42 + 0.04, OWN(0.84));
  }
  t.box(-2.9, 2.2, 0.7, 1.62, -1.1, 1.1, HULL);
  t.face([[2.2, 1.62, -1.1], [2.2, 1.62, 1.1], [3.2, 0.9, 1.1], [3.2, 0.9, -1.1]], [0, 0.8, 0], HULL);
  t.face([[3.2, 0.9, -1.1], [3.2, 0.9, 1.1], [2.4, 0.4, 1.1], [2.4, 0.4, -1.1]], [0, 1, 0], DARK);
  t.box(-2.8, -2.0, 1.62, 1.72, -0.9, 0.9, DARK);
  for (const z of [-0.9, 0.9]) t.cyl([2.3, 1.5, z], [2.5, 1.44, z], 0.14, 0.14, LAMP);
  // the turret
  t.on(6);
  t.cyl([-0.5, 1.62, 0], [-0.5, 1.76, 0], 1.14, 1.14, INK, 14);
  t.box(-1.95, 0.98, 1.74, 2.46, -1.2, 1.2, HULL, 0.3, 0.26);
  t.box(-1.5, 0.45, 2.46, 2.52, -0.84, 0.84, OWN(0.95), 0.03, 0.03);
  for (const z of [-1.1, 1.1]) t.box(-1.5, 0.3, 1.84, 2.26, z - 0.1, z + 0.1, OWN(0.84), 0.06, 0);
  t.box(0.6, 1.14, 1.84, 2.36, -0.44, 0.44, DARK, 0.06, 0.06);
  t.cyl([1, 2.1, 0], [4.3, 2.22, 0], 0.18, 0.15, HULL, 10);
  t.cyl([2.5, 2.155, 0], [3, 2.17, 0], 0.24, 0.24, DARK, 10);
  t.cyl([4.2, 2.21, 0], [4.75, 2.23, 0], 0.26, 0.26, INK, 10);
  t.cyl([-0.7, 2.52, 0.44], [-0.7, 2.72, 0.44], 0.38, 0.34, DARK, 12);
  t.cyl([-0.5, 2.9, 0.44], [0.7, 2.96, 0.44], 0.06, 0.05, INK);
  t.box(-2.4, -1.82, 1.85, 2.3, -0.9, 0.9, VEST[1]);
  t.cyl([-1.6, 2.4, -0.7], [-1.75, 4.3, -0.7], 0.035, 0.03, INK, 5);
  t.box(-2.5, -1.74, 3.7, 4.22, -0.72, -0.68, OWN(1));
  return t;
}
function drone(tier) {
  // a farm sprayer drone, then one with a gun slung under it, then a black strike drone with rockets. Bones 1 to 4 are the rotors here
  const t = kit(tier),
    s = tier > 1 ? 1.12 : 1;
  t.box(-0.6, 0.6, -0.16, 0.16, -0.33, 0.33, OWN(tier > 1 ? 0.5 : 0.8), 0.1, 0.06);
  t.box(-0.46, 0.36, 0.16, 0.32, -0.25, 0.25, OWN(1), 0.08, 0.05);
  t.cyl([0.5, 0, 0], [0.7, 0, 0], 0.15, 0.12, INK, 10);
  t.cyl([0.7, 0, 0], [0.72, 0, 0], 0.09, 0.09, GLASS, 10);
  let n = 0;
  for (const x of [-0.95, 0.95])
    for (const z of [-0.95, 0.95]) {
      n++;
      t.on(0);
      t.cyl([Math.sign(x) * 0.35, 0.04, Math.sign(z) * 0.22], [x, 0.1, z], 0.1 * s, 0.09, tier ? INK : STEEL, 6);
      t.cyl([x, 0.02, z], [x, 0.24, z], 0.15, 0.12, OWN(0.9), 8);
      t.cyl([x, 0.08, z], [x, 0.09, z], 0.2, 0.2, x > 0 ? LAMP : OWN(1), 8);
      t.on(n);
      t.box(x - 0.72, x + 0.72, 0.26, 0.29, z - 0.06, z + 0.06, STEEL);
      t.box(x - 0.06, x + 0.06, 0.26, 0.29, z - 0.72, z + 0.72, STEEL);
    }
  t.on(0);
  for (const z of [-0.42, 0.42]) {
    t.cyl([-0.3, -0.1, z * 0.6], [-0.36, -0.62, z], 0.035, 0.03, STEEL, 5);
    t.cyl([0.3, -0.1, z * 0.6], [0.36, -0.62, z], 0.035, 0.03, STEEL, 5);
    t.cyl([-0.6, -0.62, z], [0.6, -0.62, z], 0.035, 0.035, STEEL, 5);
  }
  if (!tier) {
    t.cyl([-0.34, -0.3, 0], [0.28, -0.3, 0], 0.22, 0.22, WHITE, 10);
    t.cyl([0.1, -0.38, 0.05], [0.95, -0.38, 0.05], 0.05, 0.05, INK, 6);
  } else {
    t.box(-0.25, 0.3, -0.42, -0.18, -0.13, 0.13, INK);
    t.cyl([0.25, -0.36, 0], [0.98, -0.38, 0], 0.06, 0.05, INK);
    t.box(-0.15, 0.1, -0.56, -0.3, 0.13, 0.27, VEST[1]);
  }
  if (tier > 1)
    for (const z of [-0.52, 0.52]) {
      t.cyl([-0.4, -0.16, z], [0.4, -0.16, z], 0.12, 0.12, VEST[1], 8);
      t.cyl([0.4, -0.16, z], [0.66, -0.16, z], 0.12, 0.01, [0.86, 0.3, 0.12, 0], 8);
    }
  return t;
}
// ---------- what the three powers bring: planes, bombs, a crate under a parachute, and a white flag. One unit here is half of the whole thing ----------
// bones: 1 a propeller, 2 cloth in the wind (or lying on the ground, when folded is 1), 3 a parachute that folds up, 4 to 7 the sides of a crate that falls open, 8 its lid
const YELLOW = [0.99, 0.74, 0.08, 0],
  PLATE = [0.5, 0.54, 0.6, 0],
  PLATED = [0.36, 0.39, 0.45, 0];
const slab = (t, P, y, h, paint, tip = 1) => {
  // a wing: corners as [x, z], thin, thinner at the far end
  const m = P.reduce((a, b) => [a[0] + b[0] / P.length, a[1] + b[1] / P.length], [0, 0]),
    far = Math.max(...P.map((q) => Math.abs(q[1]))),
    e = (q) => h * (1 - (1 - tip) * (Math.abs(q[1]) / far));
  t.face(P.map((q) => [q[0], y + e(q), q[1]]), [m[0], y, m[1]], paint);
  t.face(P.map((q) => [q[0], y - e(q), q[1]]), [m[0], y, m[1]], paint);
  for (let k = 0; k < P.length; k++) {
    const a = P[k],
      b = P[(k + 1) % P.length];
    t.face([[a[0], y - e(a), a[1]], [b[0], y - e(b), b[1]], [b[0], y + e(b), b[1]], [a[0], y + e(a), a[1]]], [m[0], y, m[1]], paint);
  }
};
const fin = (t, P, z, w, paint, lean = 0) => {
  // an upright tail: corners as [x, y], leaning out by lean for every unit up
  const y0 = Math.min(...P.map((q) => q[1])),
    at = (q, s) => [q[0], q[1], z + (q[1] - y0) * lean + s * w],
    m = [P.reduce((a, q) => a + q[0] / P.length, 0), P.reduce((a, q) => a + q[1] / P.length, 0), z];
  for (const s of [-1, 1]) t.face(P.map((q) => at(q, s)), [m[0], m[1], z + (m[1] - y0) * lean], paint);
  for (let k = 0; k < P.length; k++) t.face([at(P[k], -1), at(P[(k + 1) % P.length], -1), at(P[(k + 1) % P.length], 1), at(P[k], 1)], m, paint);
};
const cloth = (t, y0, y1, long, paint) => {
  // cut in strips, so the wind can bend it
  t.on(2);
  for (let k = 0; k < 4; k++) {
    const a = (k * long) / 4,
      b = a + long / 4;
    for (const s of [-1, 1]) t.face([[-a, y0, 0], [-b, y0, 0], [-b, y1, 0], [-a, y1, 0]], [-a, (y0 + y1) / 2, s], paint);
  }
  t.on(0);
};
const PROPS = {
  duster(t) {
    // the yellow crop duster every farm kid knows: long nose, high cockpit, low wing, wheels hanging down
    t.cyl([0.56, 0.02, 0], [0.34, 0.03, 0], 0.085, 0.115, YELLOW, 10);
    t.cyl([0.34, 0.03, 0], [-0.02, 0.05, 0], 0.115, 0.12, YELLOW, 10, 1.1);
    t.cyl([-0.02, 0.05, 0], [-0.62, 0.07, 0], 0.12, 0.035, YELLOW, 10, 1.1);
    t.cyl([0.57, 0.02, 0], [0.5, 0.02, 0], 0.088, 0.1, INK, 10);
    t.cyl([0.57, 0.02, 0], [0.66, 0.02, 0], 0.045, 0.008, STEEL, 8);
    t.cyl([0.46, -0.07, 0.1], [0.36, -0.09, 0.12], 0.02, 0.02, INK, 6);
    t.box(0.05, 0.27, 0.13, 0.24, -0.06, 0.06, GLASS, 0.05, 0.015);
    t.box(-0.02, 0.1, 0.13, 0.235, -0.055, 0.055, YELLOW, 0.02, 0.015);
    // a stripe down the side and the tips in the owner's colour
    for (const s of [-1, 1]) {
      t.box(-0.5, 0.4, 0.03, 0.065, s * 0.118 - 0.006, s * 0.118 + 0.006, OWN(0.95), 0.02);
      slab(t, [[0.25, s * 0.08], [0.25, s * 0.74], [0.0, s * 0.74], [-0.01, s * 0.08]], -0.035, 0.022, YELLOW, 0.6);
      slab(t, [[0.25, s * 0.74], [0.22, s * 0.95], [0.02, s * 0.95], [0.0, s * 0.74]], -0.035, 0.016, OWN(0.98), 0.6);
      slab(t, [[0.15, s * 0.34], [0.15, s * 0.48], [0.0, s * 0.48], [0.0, s * 0.34]], -0.033, 0.024, INK);
      slab(t, [[-0.46, 0], [-0.48, s * 0.3], [-0.6, s * 0.3], [-0.61, 0]], 0.08, 0.012, s > 0 ? YELLOW : YELLOW);
      t.cyl([0.2, -0.05, s * 0.2], [0.24, -0.19, s * 0.22], 0.014, 0.014, STEEL, 5);
      t.cyl([0.24, -0.19, s * 0.19], [0.24, -0.19, s * 0.25], 0.055, 0.055, INK, 9);
      t.cyl([-0.04, -0.075, s * 0.1], [-0.04, -0.075, s * 0.72], 0.01, 0.01, STEEL, 4);
    }
    t.cyl([0.19, -0.035, 0.95], [0.1, -0.035, 0.97], 0.018, 0.01, [0.3, 1, 0.45, 0], 5);
    t.cyl([0.19, -0.035, -0.95], [0.1, -0.035, -0.97], 0.018, 0.01, [1, 0.25, 0.2, 0], 5);
    fin(t, [[-0.42, 0.08], [-0.55, 0.31], [-0.66, 0.31], [-0.66, 0.06]], 0, 0.012, OWN(0.98));
    t.on(1);
    for (const k of [0, 1, 2]) {
      const a = k * 2.0944,
        c = Math.cos(a),
        n = Math.sin(a);
      t.face([[0.6, 0.02 + c * 0.03 - n * 0.022, n * 0.03 + c * 0.022], [0.6, 0.02 + c * 0.25 - n * 0.02, n * 0.25 + c * 0.02], [0.61, 0.02 + c * 0.25 + n * 0.02, n * 0.25 - c * 0.02], [0.61, 0.02 + c * 0.03 + n * 0.022, n * 0.03 - c * 0.022]], [0.5, 0.02, 0], INK);
    }
    t.on(0);
  },
  jet(t) {
    // a grey air force fighter with two tails
    t.cyl([0.95, 0.0, 0], [0.72, 0.01, 0], 0.012, 0.06, PLATED, 8);
    t.cyl([0.72, 0.01, 0], [0.35, 0.02, 0], 0.06, 0.095, PLATE, 8, 1.1);
    t.box(-0.78, 0.36, -0.07, 0.08, -0.15, 0.15, PLATE, 0.02, 0.05);
    t.cyl([0.62, 0.065, 0], [0.5, 0.085, 0], 0.02, 0.05, GLASS, 8);
    t.cyl([0.5, 0.085, 0], [0.3, 0.075, 0], 0.05, 0.03, GLASS, 8);
    for (const s of [-1, 1]) {
      slab(t, [[0.6, s * 0.06], [0.3, s * 0.15], [0.24, s * 0.16], [0.24, s * 0.06]], 0.045, 0.01, PLATED); // the long edges beside the nose
      slab(t, [[0.26, s * 0.12], [0.02, s * 0.52], [-0.22, s * 0.52], [-0.28, s * 0.12]], 0.03, 0.018, PLATE, 0.5);
      slab(t, [[0.02, s * 0.52], [0.0, s * 0.62], [-0.2, s * 0.62], [-0.22, s * 0.52]], 0.03, 0.012, OWN(0.95), 0.7);
      slab(t, [[-0.55, s * 0.12], [-0.72, s * 0.36], [-0.88, s * 0.36], [-0.84, s * 0.12]], 0.0, 0.012, PLATED);
      fin(t, [[-0.36, 0.07], [-0.58, 0.36], [-0.74, 0.36], [-0.7, 0.07]], s * 0.12, 0.01, OWN(0.95), s * 0.42);
      t.cyl([-0.76, 0.0, s * 0.075], [-0.9, 0.0, s * 0.075], 0.072, 0.055, PLATED, 8);
      t.cyl([-0.9, 0.0, s * 0.075], [-0.91, 0.0, s * 0.075], 0.05, 0.05, [1, 0.62, 0.25, 0], 8);
      t.box(0.14, 0.36, -0.1, 0.03, s * 0.17 - 0.035, s * 0.17 + 0.035, PLATED, 0.01);
      t.cyl([0.06, -0.02, s * 0.36], [-0.2, -0.02, s * 0.36], 0.02, 0.02, INK, 6);
      t.cyl([-0.05, 0.02, s * 0.64], [-0.2, 0.02, s * 0.64], 0.014, 0.014, WHITE, 5);
    }
  },
  bomb(t) {
    t.cyl([0.95, 0, 0], [0.5, 0, 0], 0.08, 0.34, INK, 9);
    t.cyl([0.5, 0, 0], [-0.3, 0, 0], 0.34, 0.3, VEST[2], 9);
    t.cyl([0.2, 0, 0], [0.02, 0, 0], 0.36, 0.35, HAZARD, 9);
    t.cyl([-0.3, 0, 0], [-0.9, 0, 0], 0.3, 0.12, VEST[2], 9);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.785,
        c = Math.cos(a),
        n = Math.sin(a);
      t.face([[-0.55, c * 0.15, n * 0.15], [-0.75, c * 0.5, n * 0.5], [-1, c * 0.5, n * 0.5], [-0.9, c * 0.1, n * 0.1]], [0, c * 0.2 + n, n * 0.2 - c], STEEL);
      t.face([[-0.55, c * 0.15, n * 0.15], [-0.75, c * 0.5, n * 0.5], [-1, c * 0.5, n * 0.5], [-0.9, c * 0.1, n * 0.1]], [0, c * 0.2 - n, n * 0.2 + c], STEEL);
    }
  },
  crate(t) {
    // white boxes inside a wooden crate. The sides fall open and the lid flies off when it has landed
    t.box(-0.74, 0.74, 0, 0.12, -0.74, 0.74, WOOD);
    for (const [x, z, h] of [[-0.32, -0.3, 0.72], [0.36, -0.28, 0.56], [-0.02, 0.36, 0.64]]) {
      t.box(x - 0.3, x + 0.3, 0.12, h, z - 0.28, z + 0.28, WHITE, 0.03, 0.03);
      t.box(x - 0.25, x + 0.25, h, h + 0.015, z - 0.23, z + 0.23, GREEN);
      aid(t, x, h + 0.015, z, 0.18, 1);
    }
    for (let k = 0; k < 4; k++) {
      t.on(4 + k);
      const turn = ([x, y, z]) => (k === 0 ? [x, y, z] : k === 1 ? [-x, y, -z] : k === 2 ? [-z, y, x] : [z, y, -x]),
        side = (x0, x1, y0, y1, z0, z1, paint) => {
          const A = turn([x0, y0, z0]),
            B = turn([x1, y1, z1]);
          t.box(Math.min(A[0], B[0]), Math.max(A[0], B[0]), y0, y1, Math.min(A[2], B[2]), Math.max(A[2], B[2]), paint);
        };
      side(0.74, 0.82, 0.02, 1.3, -0.8, 0.8, WOOD);
      for (const y of [0.12, 1.12]) side(0.82, 0.86, y, y + 0.16, -0.82, 0.82, OWN(0.9));
      side(0.82, 0.85, 0.42, 0.98, -0.36, 0.36, GREEN);
      side(0.85, 0.87, 0.62, 0.78, -0.27, 0.27, WHITE);
      side(0.85, 0.87, 0.43 + 0.0, 0.97, -0.09, 0.09, WHITE);
    }
    t.on(8);
    t.box(-0.86, 0.86, 1.3, 1.4, -0.86, 0.86, WOOD, 0.03, 0.03);
    t.box(-0.6, 0.6, 1.4, 1.42, -0.6, 0.6, GREEN);
    aid(t, 0, 1.42, 0, 0.46, 1);
    for (const z of [-0.74, 0.74]) t.box(-0.84, 0.84, 1.4, 1.43, z - 0.08, z + 0.08, OWN(0.9));
    t.on(0);
  },
  chute(t) {
    // eight panels, every second one in the owner's colour. The lines meet in the middle of the crate's lid
    const n = 8;
    t.on(3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.2832,
        b = ((k + 1) / n) * 6.2832,
        at = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r],
        c = k % 2 ? WHITE : OWN(0.98);
      t.face([at(a, 1, 1.05), at(b, 1, 1.05), at(b, 0.82, 1.5), at(a, 0.82, 1.5)], [0, 1, 0], c);
      t.face([at(a, 0.82, 1.5), at(b, 0.82, 1.5), at(b, 0.42, 1.78), at(a, 0.42, 1.78)], [0, 1, 0], c);
      t.face([at(a, 0.42, 1.78), at(b, 0.42, 1.78), [0, 1.86, 0]], [0, 1, 0], c);
      t.cyl(at(a, 0.98, 1.06), [0, 0, 0], 0.014, 0.01, WHITE, 3);
    }
    t.on(0);
  },
  flag(t) {
    // somebody's shirt on a stick
    t.cyl([0, -0.9, 0], [0, 1, 0], 0.045, 0.035, WOOD, 5);
    cloth(t, 0.3, 0.98, 1.12, OWN(0.93));
  },
  standard(t) {
    // a Boss's own flag, a crown on both sides
    t.cyl([0, -1.1, 0], [0, 1.06, 0], 0.045, 0.04, WOOD, 6);
    t.cyl([0, 1.04, 0], [0, 1.16, 0], 0.075, 0.01, HAZARD, 6);
    cloth(t, 0.12, 1, 1.36, OWN(0.95));
    t.on(2);
    for (const s of [-1, 1]) {
      const at = (x, y) => [-0.68 + x, 0.56 + y, s * 0.045],
        f = (...P) => t.face(P.map((q) => at(...q)), [-0.68, 0.56, -s], WHITE);
      f([-0.3, -0.2], [0.3, -0.2], [0.3, -0.02], [-0.3, -0.02]);
      for (const x of [-0.2, 0, 0.2]) f([x - 0.12, -0.03], [x + 0.12, -0.03], [x * 1.5, x ? 0.2 : 0.27]);
    }
    t.on(0);
  },
};
export const props = (o) => Object.assign(PROPS, o); // more of them, from another file (convoy-art.js)
// kind: one of the eight, 'guard', 'boss0' to 'boss3' (whose boss), or something a power brings. Made the first time it is needed, then kept
const memo = new Map();
export const model = (kind, tier = 0, light = false) => {
  const k = `${kind}|${kind.startsWith('boss') ? 0 : tier}|${light}`;
  if (!memo.has(k)) {
    lite = light;
    memo.set(k, shape(kind, tier).done());
    lite = false;
  }
  return memo.get(k);
};
const shape = (kind, tier) => {
  if (PROPS[kind]) {
    const t = kit(2);
    PROPS[kind](t);
    return t;
  }
  if (kind.startsWith('boss')) {
    const t = kit(2);
    (BOSSES[+kind[4]] || BOSSES[0])(t); // a buddy looks like you, in their own colour
    return t;
  }
  return kind === 'drone' ? drone(tier) : kind === 'pirate' ? quad(tier) : kind === 'ice' ? (tier === 2 ? tank() : truck(tier)) : kind === 'guard' ? guard(tier) : fighter(kind, tier);
};
export const VBIG = { value: 1 }; // the same for trucks, quads and drones, by half as much
export const BIG = { value: 1 }; // everyone grows a little as you pull back, so a squad still reads as ten people from above

// ---------- how they bend. Per figure:
// inst  x, z, heading, where the legs are in their stride
// icol  the owner's colour, how dark (1 = lying on the ground or burnt out)
// act   the kick of their gun, just hit, how hard they stride (0 standing to 1.3 running), falling: 0 to 1 back, 1 to 2 forward, 2 to 3 sideways
// pose  on one knee, arms (see ARM), looking aside (radians), metres off the ground
// more  a number of their own (0 to 1), warm glow (fired up)
export const ARM = { UP: 1, PUMP: 2, RADIO: 3, WORK: 4, HELP: 5 }; // arms = one of these plus how far into it they are, 0 to 0.99
const HEAD = 'uniform float big,now,sz,tp; attribute vec4 inst,icol,act,pose,tint; attribute vec2 more; attribute float bone; varying vec3 n,c,w; varying vec2 g; vec2 rot(vec2 v,float a){ float s=sin(a),k=cos(a); return vec2(v.x*k-v.y*s,v.x*s+v.y*k); }',
  // skin tones of a prairie town, paint, and standing it in the world
  TAIL = `float hs=fract(more.x*7.31); vec3 skin=hs<.45?vec3(.89,.67,.54):hs<.7?vec3(.76,.53,.39):hs<.88?vec3(.60,.40,.28):vec3(.42,.28,.20);
  c=tint.a>.75?icol.rgb*tint.r*1.08:tint.a>.25?skin*tint.rgb:tint.rgb; c*=.93+.14*fract(more.x*3.7); c=mix(c,DEAD,icol.a); c=mix(c,vec3(1.,.97,.9),act.y*.42);
  float s=sin(inst.z),k=cos(inst.z); w=vec3(p.x*k+p.z*s+inst.x,p.y+.12,-p.x*s+p.z*k+inst.y); n=vec3(q.x*k+q.z*s,q.y,-q.x*s+q.z*k); g=vec2(more.y,icol.a); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const WALK = `void main(){ vec3 p=position,q=normal; float sd=sign(bone),b=abs(bone),kn=pose.x,mode=floor(pose.y+.004),m=(pose.y-mode)/.99,st=act.z,ph=inst.w,way=floor(act.w+.0005),down=act.w-way,sw=more.x*6.283;
  if(b>.5&&b<1.5){ float f=ph+(sd>0.?3.1416:0.), hip=mix(sin(f)*.66*st,sd>0.?1.42:-.12,kn)*(1.-down), knee=mix(max(cos(f),0.)*1.15*st,sd>0.?1.46:1.62,kn)*(1.-down)+down*(sd>0.?.5:.15);
    if(p.y<.4925){ p.xy=rot(p.xy-vec2(0.,.4925),-knee)+vec2(0.,.4925); q.xy=rot(q.xy,-knee); } p.xy=rot(p.xy-vec2(0.,.92),hip)+vec2(0.,.92); q.xy=rot(q.xy,hip); p.z+=sd*down*.16*(.92-p.y); }
  else { float up=smoothstep(.85,1.55,p.y);
    if((b>1.5&&b<2.5)||(b>3.5&&b<4.5)){ bool gun=b>3.; vec3 o=gun?vec3(0.,1.45,.1):vec3(0.,1.5,sd*.38); float a=0.,len=1.;
      if(mode<.5){} else if(mode<1.5) a=(2.05+.22*sin(now*8.+sw+sd))*m; else if(mode<2.5){ a=(-.35+sin(ph+(sd>0.?0.:3.1416))*1.15)*m; len=1.-.1*m; } else if(mode<3.5){ if(sd<0.&&!gun){ a=1.5*m; len=1.-.48*m; } }
      else if(mode<4.5) a=(.15+1.05*abs(sin(now*4.6+sw)))*m; else a=(-.62+.2*sin(now*5.+sw+sd*1.4))*m;
      a*=1.-down; if(gun&&mode>.5&&mode<2.5) len=1.-m; vec3 v=p-o; v.xy=rot(v.xy,a); if(mode>.5&&mode<1.5&&!gun) v*=vec3(1.,1.+.95*m,1.+.5*m); p=o+v*len; q.xy=rot(q.xy,a);
      if(down>.001){ if(gun){ v=p-vec3(.3,1.3,.17); v.xy=rot(v.xy,-1.5*down); p=mix(p,vec3(way<.5?-.28:.3,1.1,.72)+v,down); } else { v=p-o; float l=length(v); p=mix(p,o+vec3(v.x*.25,l*(sd>0.?.45:-.55),sd*l*.85),down); } } }
    if(b>4.5&&b<5.5){ float lo=1.-smoothstep(.5,1.1,p.y); p.x-=lo*(.10+.16*st+.05*sin(now*3.+sw))*(1.-kn*.5)*(1.-down); p.z*=1.-lo*kn*.1; }
    float yaw=pose.z*(b>2.5&&b<3.5?1.:.45*up)*(1.-down); vec2 t=rot(vec2(p.x,-p.z),yaw); p.x=t.x; p.z=-t.y; t=rot(vec2(q.x,-q.z),yaw); q.x=t.x; q.z=-t.y;
    p.y+=(abs(cos(ph))*.09-.03)*st*(1.-kn); p.x+=max(p.y-.9,0.)*(.15*st+(mode>1.5&&mode<2.5?.16*m:0.)+.16*kn+(mode>4.5?.35*m:0.)); p.z+=(1.-min(st*3.,1.))*.045*sin(now*.85+sw*3.)*max(p.y-.7,0.)*(1.-down); p.x-=up*(act.x*.17+act.y*.28); p.y-=up*act.y*.08; }
  p.y-=.43*kn*(1.-down); if(down>.001){ float a=down*1.53; if(way>1.5){ p.zy=vec2(p.z*cos(a)+p.y*sin(a),-p.z*sin(a)+p.y*cos(a)); q.zy=vec2(q.z*cos(a)+q.y*sin(a),-q.z*sin(a)+q.y*cos(a)); p.y+=.3*down; } else { if(way>.5) a=-a; p.xy=rot(p.xy,a); q.xy=rot(q.xy,a); p.y+=.26*down; } p.y=max(p.y,.04); }
  p*=sz*big*(.95+.1*fract(more.x*5.3)); p.y+=pose.w; `,
  ROLL = `void main(){ vec3 p=position,q=normal; if(bone>5.5){ vec3 o=vec3(tp,0.,0.); vec2 t=rot(vec2(p.x-o.x,-p.z),pose.z); p.x=t.x+o.x; p.z=-t.y; t=rot(vec2(q.x,-q.z),pose.z); q.x=t.x; q.z=-t.y; p.x-=act.x*.3; } float S=sz*big; p*=S; p.y+=p.x*(act.x*.045+act.y*.02+pose.x*.06)+sin(inst.w*3.+p.x*.5)*.10*min(act.z*2.,1.); if(pose.y>.01){ float a=pose.y; p.y-=.9*S; p.zy=vec2(p.z*cos(a)+p.y*sin(a),-p.z*sin(a)+p.y*cos(a)); q.zy=vec2(q.z*cos(a)+q.y*sin(a),-q.z*sin(a)+q.y*cos(a)); p.y=max(p.y+1.1*S,.05); } p.x-=act.x*.5; p.y+=pose.w; `,
  HOVER = `void main(){ vec3 p=position,q=normal; if(bone>.5){ vec2 m=vec2(bone>2.5?.95:-.95,mod(bone,2.)>.5?-.95:.95); float a=(1.-icol.a)*(now*38.+more.x*9.)*(mod(bone,2.)>.5?1.:-1.); vec2 t=rot(p.xz-m,a); p.xz=m+t; } float f=pose.x; p.xy=rot(p.xy,-.10*act.z-f*2.2); q.xy=rot(q.xy,-.10*act.z-f*2.2); p.zy=rot(p.zy,pose.y); p*=sz*big; p.y+=pose.w+sin(now*2.2+more.x*6.3)*.45*(1.-f); p.x-=act.x*.35; `;
// one light for everyone: sun and sky, lamps and floodlights on the ground at night, and never so dark that you lose somebody
const unitFrag = `${HAZE} uniform vec3 eye; varying vec3 n,c,w; varying vec2 g; void main(){ vec3 N=normalize(n),V=normalize(eye-w); float l=max(dot(N,sun),0.),up=N.y*.5+.5,rim=pow(1.-max(dot(N,V),0.),3.); vec3 P=lmAt(w.xz);
  vec3 L=amb*(.72+.52*up)+sunC*l*1.42+vec3(.07)+night*(vec3(.40,.37,.34)*(.45+.55*up)+P*(.55+.45*up)); vec3 o=c*L+rim*(amb*.30+sunC*.16+night*(vec3(.10,.13,.20)+P*.25))*(1.-g.y*.8);
  o+=g.x*(vec3(1.,.46,.10)*(.16+.55*rim+.20*(1.-up))+c*.18); float k=dot(o,vec3(.3,.59,.11)); o=max(mix(vec3(k),o,1.10),0.); float m=max(max(o.r,o.g),max(o.b,.001)),t=m<.78?m:.78+.22*(1.-exp((.78-m)*2.2)); o=mix(o*(t/m),vec3(t),clamp((m-1.)*.22,0.,.3)); vec3 e=min(o,1.); gl_FragColor=vec4(mix(o,e*e*(3.-2.*e),.34),1.); }`;
const clock = { value: 0 }; // seconds, from raid-art.js, so a paused fight stands still
// walk: people, roll: anything on wheels or tracks, fly: drones
const body = (how, size, { big = { value: 1 }, pivot = 0, now = clock } = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, big, now, sz: { value: size }, tp: { value: pivot } },
    ...SOLID,
    vertexShader: `#define DEAD ${how === 'walk' ? '(c*.52+vec3(dot(c,vec3(.3,.5,.2)))*.28)' : '(c*.12+vec3(dot(c,vec3(.3,.5,.2)))*(.10+.16*fract(sin(dot(floor(position*3.),vec3(12.9,78.2,37.7)))*437.)))'}
${HEAD}\n${how === 'walk' ? WALK : how === 'roll' ? ROLL : HOVER}${TAIL}`,
    fragmentShader: unitFrag,
  });
// planes, bombs, crates: at = place and size, rot = heading, nose up, rolled over, and how far it has opened or folded up (0 to 1). icol.a = glow, or burnt out when it is below zero
const PROP = { at: 4, rot: 4, icol: 4 };
const prop = () =>
  (prop.m ||= new THREE.ShaderMaterial({
    uniforms: { ...U, now: clock },
    ...SOLID,
    side: THREE.DoubleSide,
    vertexShader: `uniform float now; attribute vec4 at,rot,icol,tint; attribute float bone; varying vec3 n,c,w; varying vec2 g; vec2 rt(vec2 v,float a){ float s=sin(a),k=cos(a); return vec2(v.x*k-v.y*s,v.x*s+v.y*k); }
  void main(){ vec3 p=position,q=normal; float b=bone,o=rot.w;
    if(b>.5&&b<1.5){ p.y-=.02; p.yz=rt(p.yz,now*41.); p.y+=.02; }
    else if(b>1.5&&b<2.5){ float e=-p.x; p.z+=(sin(e*5.-now*11.)*(1.-o)+sin(e*5.+now*2.)*.16*o)*.22*e; p.y+=(sin(e*4.-now*9.)*.10*e-e*e*.12)*(1.-o); }
    else if(b>2.5&&b<3.5){ float e=p.y/1.8; p.y*=1.-.9*o; p.xz*=1.+(.05*sin(now*3.+p.x*2.)+.25*o*e); p.x-=o*o*2.2*e; }
    else if(b>3.5&&b<7.5){ bool x=b<5.5; float s=mod(b,2.)<.5?1.:-1.,k=min(1.,o*3.); k*=k*1.52; vec2 v=rt(vec2((x?p.x:p.z)-s*.78,p.y-.04),-s*k)+vec2(s*.78,.04),m=rt(vec2(x?q.x:q.z,q.y),-s*k); p.y=v.y; q.y=m.y; if(x){ p.x=v.x; q.x=m.x; } else { p.z=v.x; q.z=m.x; } }
    else if(b>7.5){ float e=min(1.,o*1.6); p.xy=rt(p.xy-vec2(0.,1.3),-e*2.9)+vec2(0.,1.3); p.x+=e*2.3; p.y+=4.5*e*(1.-e)-e*1.22; }
    c=tint.a>.75?icol.rgb*tint.r*1.08:tint.rgb; float dd=max(-icol.a,0.); c=mix(c,c*.12+vec3(dot(c,vec3(.3,.5,.2)))*(.10+.16*fract(sin(dot(floor(position*1.3),vec3(12.9,78.2,37.7)))*437.)),dd); p.zy=rt(p.zy,rot.z); q.zy=rt(q.zy,rot.z); p.xy=rt(p.xy,rot.y); q.xy=rt(q.xy,rot.y); p*=at.w; float s=sin(rot.x),k=cos(rot.x);
    w=vec3(p.x*k+p.z*s+at.x,p.y+at.y,-p.x*s+p.z*k+at.z); n=vec3(q.x*k+q.z*s,q.y,-q.x*s+q.z*k); g=vec2(max(icol.a,0.),dd); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: unitFrag,
  }));
// how big they are, in metres to one of the model's own units, and how they move
export const LOOK = {
  goon: ['walk', 2.05],
  sparky: ['walk', 2.05],
  wb: ['walk', 2.05],
  rocket: ['walk', 2.05],
  medic: ['walk', 2.05],
  guard: ['walk', 2.25],
  boss: ['walk', 2.75],
  pirate: ['roll', 1.4],
  ice: ['roll', 1.9],
  drone: ['fly', 1.7],
};
const QUAD = geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] });
export { body, clock, kit, prop, PROP, QUAD, instanced, OWN, INK, STEEL, WHITE, GREEN, LAMP, GLASS, HAZARD, WOOD };

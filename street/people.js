// Little people, trucks and smoke, taken from Home Turf.
import { THREE } from './map.js';
import { U, geom, SOLID, HAZE, boxes, instanced, unitFrag } from './kit3.js';
// Shapes are made of round and tapered pieces. x is forward, y up, z to the side. Paint numbers: 0 dark, 1 clothes, 2 skin, 3 the crew's colour, 4 gun wood, 5 boots and leather, 6 vest or canvas, 7 glass, 8 bare steel, 9 light
let lite = false; // while a light model is being made: fewer sides, and nothing too small to see from battle height
const kit = () => {
  const o = { p: [], n: [], a: [] };
  const sub = (a, b) => a.map((v, i) => v - b[i]),
    X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    unit = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((v) => v / l);
    };
  o.face = (Q, from, part, sw = 0) => {
    let n = unit(X(sub(Q[1], Q[0]), sub(Q[2], Q[0])));
    const m = Q.reduce((s, q) => s.map((v, k) => v + q[k] / Q.length), [0, 0, 0]),
      d = sub(m, from);
    if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) n = n.map((v) => -v);
    for (let k = 1; k < Q.length - 1; k++)
      for (const q of [Q[0], Q[k], Q[k + 1]]) {
        o.p.push(...q);
        o.n.push(...n);
        o.a.push(part, sw);
      }
  };
  o.cyl = (a, b, ra, rb, part, sw = 0, n = 8, flat = 1) => {
    if (lite) {
      const r = Math.max(ra, rb),
        l = Math.hypot(...sub(a, b));
      if (r < 0.03 || (r < 0.1 && l < 0.18)) return;
      n = r < 0.09 ? 3 : r < 0.17 ? 4 : Math.min(n, 6);
    }
    const d = unit(sub(b, a));
    let s = unit(X(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const w = X(d, s),
      q = (e, r, k) => {
        const t = ((k + 0.5) / n) * 6.2832;
        return e.map((v, h) => v + s[h] * Math.cos(t) * r + w[h] * Math.sin(t) * r * flat);
      },
      mid = a.map((v, h) => (v + b[h]) / 2);
    for (let k = 0; k < n; k++) o.face([q(a, ra, k), q(a, ra, k + 1), q(b, rb, k + 1), q(b, rb, k)], mid, part, sw);
    if (ra > 0.02 && !(lite && (ra < 0.17 || b[1] - a[1] > 0.02)))
      o.face(
        Array.from({ length: n }, (_, k) => q(a, ra, k)),
        mid,
        part,
        sw,
      );
    if (rb > 0.02 && !(lite && rb < 0.13))
      o.face(
        Array.from({ length: n }, (_, k) => q(b, rb, k)),
        mid,
        part,
        sw,
      );
  };
  o.box = (x0, x1, y0, y1, z0, z1, part, sw = 0, tx = 0, tz = 0) => {
    if (lite && [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b)[1] < 0.11) return;
    const L = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      U = [
        [x0 + tx, y1, z0 + tz],
        [x1 - tx, y1, z0 + tz],
        [x1 - tx, y1, z1 - tz],
        [x0 + tx, y1, z1 - tz],
      ],
      m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    o.face(U, m, part, sw);
    if (!lite) o.face(L, m, part, sw);
    for (let k = 0; k < 4; k++) o.face([L[k], L[(k + 1) % 4], U[(k + 1) % 4], U[k]], m, part, sw);
  };
  o.wheel = (x, z, r, w, hub = 8) => {
    o.cyl([x, r, z - w], [x, r, z + w], r, r, 0, 0, 14);
    const e = Math.sign(z) || 1;
    o.cyl([x, r, z + e * w], [x, r, z + e * (w + 0.04)], r * 0.58, r * 0.5, hub, 0, 10);
  };
  o.done = () => geom({ position: [o.p, 3], normal: [o.n, 3], aux: [o.a, 2] });
  return o;
};
function fighter(kind, tier, t = kit(), y = 0, x = 0, sit = 0) {
  // a local: ball cap or toque first, then a helmet and vest, then full army kit
  const wb = kind === 'wb',
    tube = kind === 'rocket',
    med = kind === 'medic',
    gunner = kind === 'goon' || wb,
    at = (a) => [a[0] + x, a[1] + y, a[2]],
    c = (a, b, ra, rb, part, sw = 0, n = 8, f = 1) => t.cyl(at(a), at(b), ra, rb, part, sw, n, f),
    b = (x0, x1, y0, y1, z0, z1, ...r) => t.box(x0 + x, x1 + x, y0 + y, y1 + y, z0, z1, ...r);
  for (const s of [-1, 1]) {
    if (sit) {
      c([0, 0.9, s * 0.2], [0.5, 0.86, s * 0.34], 0.17, 0.14, tier ? 1 : 5);
      c([0.5, 0.86, s * 0.34], [0.5, 0.3, s * 0.36], 0.13, 0.11, tier ? 1 : 5);
    } else {
      c([0, 0.94, s * 0.17], [0.02, 0.48, s * 0.19], 0.18, 0.13, 0, s);
      c([0.02, 0.5, s * 0.19], [0, 0.2, s * 0.19], 0.13, 0.11, 0, s);
      b(-0.13, 0.26, 0, 0.24, s * 0.19 - 0.12, s * 0.19 + 0.12, 5, s, 0.03, 0.02);
      if (tier) b(0.08, 0.2, 0.46, 0.64, s * 0.19 - 0.1, s * 0.19 + 0.1, 6, s);
    }
  }
  c([0, 0.86, 0], [0, 1.2, 0], 0.28, 0.27, 1, 0, 10, 1);
  c([0, 1.18, 0], [0, 1.56, 0], 0.28, 0.35, 1, 0, 10, 1);
  c([0, 1.54, 0], [0, 1.68, 0], 0.34, 0.15, 1, 0, 10, 1);
  c([0, 0.9, 0], [0, 0.99, 0], 0.305, 0.3, 5, 0, 10);
  if (tier) {
    b(-0.32, 0.34, 1.04, 1.52, -0.3, 0.3, 6, 0, 0.04, 0.03);
    for (const z of [-0.2, 0, 0.2]) b(0.32, 0.44, 1.06, 1.26, z - 0.08, z + 0.08, 5);
  } else if (!gunner) {
    b(-0.31, 0.32, 1.02, 1.54, -0.31, 0.31, 3, 0, 0.03, 0.04);
    b(0.3, 0.33, 1.02, 1.5, -0.03, 0.03, 9);
  } else {
    if (wb) b(-0.33, 0.35, 1.02, 1.5, -0.33, 0.33, 3, 0, 0.03, 0.04);
    for (const z of [-0.16, 0.16]) b(0.24, 0.31, 1, 1.56, z - 0.035, z + 0.035, 5);
    b(0.27, 0.33, 1.26, 1.33, -0.24, 0.24, 9);
  }
  if (tier > 1) {
    b(-0.62, -0.3, 0.98, 1.6, -0.28, 0.28, 6, 0, 0.05, 0.05);
    c([-0.46, 1.68, -0.3], [-0.46, 1.68, 0.3], 0.12, 0.12, 5);
    c([-0.5, 1.5, 0.22], [-0.56, 2.35, 0.24], 0.018, 0.012, 0, 0, 5);
  }
  // arms on the gun
  const gy = 1.32,
    gx = gunner ? 1.12 : 1.55;
  c([0, 1.5, 0.36], [0.2, 1.2, 0.46], 0.13, 0.11, 1);
  c([0.2, 1.2, 0.46], [0.36, gy - 0.04, 0.22], 0.1, 0.08, 1);
  c([0, 1.5, -0.36], [0.42, 1.26, -0.32], 0.13, 0.1, 1);
  c([0.42, 1.26, -0.32], [0.72, gy - 0.02, 0.1], 0.1, 0.08, 1);
  for (const h of [
    [0.36, gy - 0.05, 0.2],
    [0.74, gy - 0.02, 0.12],
  ])
    c([h[0] - 0.07, h[1], h[2]], [h[0] + 0.08, h[1], h[2]], 0.09, 0.08, tier ? 5 : 2);
  if (wb) {
    c([0.75, 0.86, 0], [0.75, 1.72, 0], 0.4, 0.4, 4, 0, 12);
    for (const y of [0.92, 1.24, 1.58]) c([0.75, y, 0], [0.75, y + 0.09, 0], 0.43, 0.43, 8, 0, 12);
    c([0.75, 1.72, 0], [0.85, 2.02, 0.1], 0.035, 0.03, 9, 0, 5);
    c([0.85, 2, 0.1], [0.86, 2.14, 0.1], 0.09, 0.02, 3, 0, 6);
  } else if (tube) {
    // a tube on the shoulder: a welded oilfield pipe, then a real rocket launcher, then a boxy missile launcher with a sight
    const y = 1.78,
      z = 0.27,
      m = tier ? 6 : 8;
    c([-0.85, y, z], [1.15, y, z], 0.13 + tier * 0.025, 0.13 + tier * 0.025, m, 0, 10);
    c([-1.05, y, z], [-0.85, y, z], 0.21, 0.14, 0, 0, 10);
    for (const x of [-0.35, 0.3, 0.95]) c([x, y, z], [x + 0.08, y, z], 0.17 + tier * 0.025, 0.17 + tier * 0.025, x > 0.9 ? 3 : 0, 0, 10);
    b(0.34, 0.42, 1.36, 1.7, z - 0.04, z + 0.04, 0);
    if (tier) {
      c([1.15, y, z], [1.32, y, z], 0.13, 0.15, 3, 0, 10);
      c([1.32, y, z], [1.55, y, z], 0.15, 0.02, 3, 0, 10);
    } else c([1.12, y, z], [1.16, y, z], 0.11, 0.1, 0, 0, 10);
    if (tier > 1) {
      b(-0.1, 0.42, y + 0.1, y + 0.42, z - 0.16, z + 0.16, 1, 0, 0.03, 0.02);
      b(0.42, 0.46, y + 0.16, y + 0.36, z - 0.1, z + 0.1, 7);
      b(-0.8, -0.5, y - 0.3, y + 0.24, z - 0.17, z + 0.17, 6);
    }
    for (const q of [-0.2, 0.12]) {
      // spare rockets on the back
      c([-0.42, 0.98, q - 0.02], [-0.46, 1.86, q - 0.06], 0.085, 0.085, m, 0, 8);
      c([-0.46, 1.86, q - 0.06], [-0.47, 2.06, q - 0.06], 0.085, 0.01, 3, 0, 8);
    }
  } else if (med) {
    // a first aid kit held out front, and a big pack with a red cross
    b(0.5, 0.92, 1.02, 1.36, -0.06, 0.42, 9, 0, 0.02, 0.02);
    b(0.92, 0.935, 1.15, 1.23, 0.05, 0.31, 10);
    b(0.92, 0.935, 1.06, 1.32, 0.14, 0.22, 10);
    b(-0.7, -0.3, 0.92, 1.72, -0.34, 0.34, tier > 1 ? 6 : 9, 0, 0.05, 0.05);
    b(-0.725, -0.69, 1.24, 1.38, -0.24, 0.24, 10);
    b(-0.725, -0.69, 1.07, 1.55, -0.07, 0.07, 10);
    b(-0.62, -0.36, 1.725, 1.74, -0.05, 0.05, 10);
    b(-0.56, -0.42, 1.725, 1.745, -0.18, 0.18, 10);
    if (tier) c([-0.5, 1.78, -0.3], [-0.5, 1.78, 0.3], 0.1, 0.1, 5);
    c([0.24, 1.36, 0.45], [0.18, 1.5, 0.4], 0.145, 0.15, 10, 0, 8);
    if (tier > 1) {
      b(-0.1, 0.3, 0.72, 0.98, 0.28, 0.42, 5);
      b(0.1, 0.18, 0.66, 0.9, 0.42, 0.46, 0);
    }
  } else {
    const gun = tier ? 0 : 4;
    b(-0.12, 0.34, gy - 0.13, gy + 0.05, 0.13, 0.22, gun, 0, 0.02, 0);
    b(0.3, 0.62, gy - 0.05, gy + 0.09, 0.12, 0.23, 0);
    c([0.6, gy + 0.03, 0.175], [gx, gy + 0.03, 0.175], 0.045, 0.04, gunner ? 0 : 8);
    if (gunner) {
      c([0.6, gy - 0.05, 0.175], [gx - 0.14, gy - 0.05, 0.175], 0.045, 0.045, 0);
      c([0.68, gy - 0.05, 0.175], [0.92, gy - 0.05, 0.175], 0.075, 0.075, gun);
    } else {
      b(0.6, 1, gy - 0.05, gy + 0.02, 0.13, 0.22, gun);
      c([0.26, gy + 0.17, 0.175], [0.7, gy + 0.17, 0.175], 0.055, 0.065, 0);
      c([0.7, gy + 0.17, 0.175], [0.72, gy + 0.17, 0.175], 0.05, 0.05, 7);
      if (tier > 1) for (const s of [-1, 1]) c([1.2, gy, 0.175], [1.32, gy - 0.3, 0.175 + s * 0.16], 0.02, 0.02, 0);
    }
    if (tier && gunner) b(0.5, 0.6, gy - 0.32, gy - 0.02, 0.13, 0.22, 0);
  }
  // head
  c([0, 1.62, 0], [0.01, 1.76, 0], 0.11, 0.11, 2);
  c([0.02, 1.72, 0], [0.02, 1.86, 0], 0.15, 0.205, 2, 0, 10);
  c([0.02, 1.86, 0], [0.02, 2.06, 0], 0.205, 0.19, 2, 0, 10);
  b(0.2, 0.27, 1.86, 1.95, -0.035, 0.035, 2);
  for (const z of [-0.08, 0.08]) b(0.195, 0.215, 1.94, 1.985, z - 0.03, z + 0.03, 0);
  if (tube && !tier) {
    // a welder's mask pushed up over a hard hat
    c([0, 1.98, 0], [0, 2.06, 0], 0.25, 0.25, 9, 0, 12);
    c([0, 2.06, 0], [0, 2.2, 0], 0.24, 0.1, 9, 0, 12);
    b(0.12, 0.3, 2.06, 2.34, -0.16, 0.16, 0, 0, 0.03, 0.02);
    b(0.3, 0.31, 2.18, 2.27, -0.1, 0.1, 7);
  } else if (med) {
    c([-0.01, 1.96, 0], [-0.01, 2.07, 0], 0.265, 0.26, tier > 1 ? 6 : 9, 0, 12);
    c([-0.01, 2.07, 0], [-0.01, 2.21, 0], 0.26, 0.2, tier > 1 ? 6 : 9, 0, 12);
    c([-0.01, 2.21, 0], [-0.01, 2.275, 0], 0.2, 0.08, tier > 1 ? 6 : 9, 0, 12);
    b(0.2, 0.275, 2.0, 2.18, -0.035, 0.035, 10);
    b(0.2, 0.275, 2.06, 2.12, -0.1, 0.1, 10);
    b(-0.15, 0.13, 2.275, 2.29, -0.04, 0.04, 10);
    b(-0.05, 0.03, 2.275, 2.295, -0.13, 0.13, 10);
  } else if (!tier && !gunner) {
    c([0.05, 1.7, 0], [0.05, 1.86, 0], 0.12, 0.2, 5, 0, 10);
    c([0.02, 1.98, 0], [0.02, 2.08, 0], 0.225, 0.225, 9, 0, 10);
    c([0.02, 2.08, 0], [0.01, 2.26, 0], 0.22, 0.1, 3, 0, 10);
    c([0.01, 2.25, 0], [0.01, 2.34, 0], 0.07, 0.05, 9, 0, 8);
  } else if (!tier) {
    c([0, 1.99, 0], [0, 2.12, 0], 0.22, 0.21, 3, 0, 10);
    c([0, 2.12, 0], [-0.01, 2.2, 0], 0.21, 0.1, 3, 0, 10);
    b(0.14, 0.44, 1.99, 2.04, -0.16, 0.16, 3, 0, 0.02, 0.03);
    b(0.195, 0.225, 2.04, 2.13, -0.07, 0.07, 9);
    b(0.17, 0.23, 1.79, 1.83, -0.09, 0.09, 5);
  } else {
    c([-0.01, 1.96, 0], [-0.01, 2.06, 0], 0.265, 0.26, 6, 0, 12);
    c([-0.01, 2.06, 0], [-0.01, 2.2, 0], 0.26, 0.2, 6, 0, 12);
    c([-0.01, 2.2, 0], [-0.01, 2.27, 0], 0.2, 0.08, 6, 0, 12);
    c([-0.01, 2.0, 0], [-0.01, 2.055, 0], 0.272, 0.272, 3, 0, 12);
    if (tier > 1) b(0.18, 0.27, 2.07, 2.16, -0.15, 0.15, 7);
    if (!gunner)
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7;
        c([Math.cos(a) * 0.2, 2.1, Math.sin(a) * 0.2], [Math.cos(a) * 0.36, 1.9, Math.sin(a) * 0.36], 0.05, 0.01, 1, 0, 4);
      }
  }
  return t;
}
const memo = new Map(),
  once = (k, f) => {
    if (!memo.has(k)) memo.set(k, f().done());
    return memo.get(k);
  };
function quad(tier) {
  const t = kit();
  for (const x of [-0.78, 0.8]) for (const z of [-0.6, 0.6]) t.wheel(x, z, 0.42, 0.16);
  t.box(-1, 1, 0.5, 0.78, -0.3, 0.3, 0);
  t.box(-1.15, -0.35, 0.86, 1, -0.68, 0.68, 1, 0, 0.12, 0.14);
  t.box(0.42, 1.2, 0.86, 1.02, -0.68, 0.68, 1, 0, 0.14, 0.14);
  t.box(-0.62, 0.3, 0.76, 0.98, -0.22, 0.22, 0, 0, 0.05, 0.03);
  t.box(0.3, 1, 0.78, 1.16, -0.24, 0.24, 1, 0, 0.1, 0.06);
  for (const z of [-0.26, 0.26]) t.cyl([1.16, 0.86, z], [1.22, 0.86, z], 0.1, 0.1, 9);
  t.cyl([0.42, 1.1, 0], [0.3, 1.34, 0], 0.05, 0.04, 0);
  t.cyl([0.28, 1.36, -0.42], [0.28, 1.36, 0.42], 0.035, 0.035, 0);
  for (const z of [-0.4, 0, 0.4]) {
    t.cyl([-1.2, 1.08, z], [-0.5, 1.08, z], 0.025, 0.025, 8, 0, 5);
  }
  t.box(-1.12, -0.6, 1.1, 1.42, -0.36, 0.36, tier ? 6 : 5, 0, 0.04, 0.04);
  t.cyl([-1.12, 1.5, -0.3], [-1.12, 1.5, 0.3], 0.1, 0.1, 3);
  if (tier) {
    t.box(1.05, 1.32, 0.6, 1.12, -0.56, 0.56, 8, 0, 0.1, 0.06);
    t.cyl([0.86, 1.2, 0.34], [1.7, 1.28, 0.34], 0.05, 0.045, 0);
    t.box(0.6, 0.9, 1.1, 1.3, 0.24, 0.44, 6);
  }
  if (tier > 1)
    for (const z of [-0.5, 0.5]) {
      t.cyl([-0.5, 1.2, z], [0.4, 1.3, z], 0.11, 0.11, 6);
      t.cyl([0.4, 1.3, z], [0.62, 1.325, z], 0.11, 0.02, 3);
    }
  t.cyl([-1, 1.2, -0.4], [-1.06, 2.5, -0.4], 0.015, 0.012, 8, 0, 5);
  t.box(-1.4, -1.04, 2.2, 2.48, -0.41, -0.39, 3);
  return fighter('goon', tier, t, 0.1, -0.15, 1);
}
function truck(tier) {
  const t = kit();
  for (const x of [-1.95, 1.95]) for (const z of [-1.02, 1.02]) t.wheel(x, z, 0.62, 0.2);
  t.box(-3.1, 3, 0.62, 0.9, -0.9, 0.9, 0);
  t.box(1.15, 3, 0.9, 1.62, -1.02, 1.02, 1, 0, 0.12, 0.08);
  t.box(-0.35, 1.35, 0.9, 1.6, -1.05, 1.05, 1);
  t.box(-0.35, 1.35, 1.6, 2.4, -1.02, 1.02, 1, 0, 0.26, 0.14);
  t.box(-0.42, 1.42, 1.72, 2.2, -0.86, 0.86, tier ? 8 : 7, 0, 0.18, 0.02);
  t.box(-0.16, 0.98, 1.72, 2.18, -1.03, 1.03, tier ? 8 : 7, 0, 0.12, 0.09);
  for (const z of [-0.98, 0.98]) t.box(-3.1, -0.35, 0.9, 1.6, z - 0.07, z + 0.07, tier ? 6 : 1);
  t.box(-3.14, -3, 0.9, 1.6, -1, 1, tier ? 6 : 1);
  t.box(-3, -0.4, 0.9, 0.98, -0.9, 0.9, 5);
  t.box(2.96, 3.12, 0.62, 0.92, -1.1, 1.1, 8);
  t.box(3, 3.05, 1, 1.4, -0.6, 0.6, 0);
  for (const z of [-0.8, 0.8]) t.cyl([2.98, 1.24, z], [3.06, 1.24, z], 0.15, 0.15, 9);
  t.cyl([-0.55, 0.9, -0.86], [-0.55, 2.8, -0.86], 0.07, 0.07, 8);
  if (!tier) {
    t.box(3.05, 3.4, 0.5, 1.25, -1.2, 1.2, 8, 0, 0.14, 0.02);
    for (const x of [-2.5, -1.9, -1.2]) t.cyl([x, 1.3, -0.8], [x, 1.3, -0.1], 0.34, 0.34, 4, 0, 10);
    t.cyl([-0.4, 1.7, 0.95], [-3, 1.75, 0.95], 0.045, 0.045, 8);
    t.box(1.6, 2.6, 1.62, 1.68, -0.24, 0.24, 9);
  } else {
    t.box(2.6, 3.42, 0.5, 1.5, -1.24, 1.24, 8, 0, 0.36, 0.1);
    for (const z of [-1.14, 1.14]) {
      t.box(-3.1, 2.4, 0.55, 1.35, z - 0.05, z + 0.05, 8);
      t.box(-0.3, 1.2, 1.35, 1.72, z - 0.05, z + 0.05, 6);
      for (let k = 0; k < 6; k++) t.cyl([-2.8 + k * 0.95, 1.2, z], [-2.8 + k * 0.95, 1.2, z * 1.07], 0.05, 0.05, 0, 0, 6);
    }
    t.cyl([-1.8, 0.98, 0], [-1.8, 2, 0], 0.2, 0.12, 0);
    t.box(-1.7, -1.5, 1.7, 2.6, -0.5, 0.5, 8, 0, 0.05, 0.06);
  }
  fighter('goon', tier, t, 0.55, -2.1);
  t.cyl([-1.5, 1.93, 0.17], [0.4, 2.3, 0.17], 0.06, 0.05, 0);
  t.cyl([-3, 1.5, -0.9], [-3, 3.4, -0.9], 0.03, 0.02, 8, 0, 5);
  t.box(-3.7, -3.04, 2.9, 3.35, -0.91, -0.89, 3);
  return t;
}
function tank() {
  const t = kit();
  for (const z of [-1.4, 1.4]) {
    t.cyl([-2.6, 0.62, z - 0.34], [-2.6, 0.62, z + 0.34], 0.5, 0.5, 0, 0, 12);
    t.cyl([2.6, 0.72, z - 0.34], [2.6, 0.72, z + 0.34], 0.5, 0.5, 0, 0, 12);
    t.box(-2.6, 2.6, 0.12, 1.16, z - 0.34, z + 0.34, 0);
    for (let k = 0; k < 6; k++) {
      const e = Math.sign(z);
      t.cyl([-2.1 + k * 0.84, 0.5, z + e * 0.34], [-2.1 + k * 0.84, 0.5, z + e * 0.42], 0.34, 0.3, 8, 0, 10);
    }
    t.box(-3, 2.9, 1.18, 1.28, z - 0.46, z + 0.46, 1);
    t.box(-2.8, 1.4, 0.86, 1.2, z + Math.sign(z) * 0.4 - 0.04, z + Math.sign(z) * 0.4 + 0.04, 6);
  }
  t.box(-2.9, 2.2, 0.7, 1.62, -1.1, 1.1, 1);
  t.face(
    [
      [2.2, 1.62, -1.1],
      [2.2, 1.62, 1.1],
      [3.2, 0.9, 1.1],
      [3.2, 0.9, -1.1],
    ],
    [0, 0.8, 0],
    1,
  );
  t.face(
    [
      [3.2, 0.9, -1.1],
      [3.2, 0.9, 1.1],
      [2.4, 0.4, 1.1],
      [2.4, 0.4, -1.1],
    ],
    [0, 1, 0],
    6,
  );
  t.cyl([-0.5, 1.62, 0], [-0.5, 1.74, 0], 1.12, 1.12, 0, 0, 14);
  t.box(-1.9, 0.95, 1.74, 2.5, -1.18, 1.18, 1, 0, 0.3, 0.26);
  t.box(0.6, 1.1, 1.84, 2.34, -0.42, 0.42, 6, 0, 0.06, 0.06);
  t.cyl([1, 2.1, 0], [4.3, 2.22, 0], 0.17, 0.14, 1, 0, 10);
  t.cyl([2.5, 2.155, 0], [3, 2.17, 0], 0.23, 0.23, 1, 0, 10);
  t.cyl([4.2, 2.21, 0], [4.75, 2.23, 0], 0.24, 0.24, 0, 0, 10);
  t.cyl([-0.7, 2.5, 0.44], [-0.7, 2.68, 0.44], 0.36, 0.34, 6, 0, 12);
  t.cyl([-0.5, 2.86, 0.44], [0.7, 2.92, 0.44], 0.05, 0.04, 0);
  t.box(-0.7, -0.4, 2.68, 2.94, 0.36, 0.52, 0);
  t.box(-2.35, -1.8, 1.85, 2.3, -0.9, 0.9, 6);
  t.box(-1.4, -0.4, 1.9, 2.2, 1.06, 1.14, 3);
  t.box(-1.4, -0.4, 1.9, 2.2, -1.14, -1.06, 3);
  t.cyl([-1.6, 2.4, -0.7], [-1.75, 4.2, -0.7], 0.025, 0.012, 0, 0, 5);
  t.box(-2.35, -1.74, 3.7, 4.1, -0.71, -0.69, 3);
  return t;
}
function drone(tier) {
  // a farm sprayer drone, then one with a gun slung under it, then a black strike drone with rockets. sw = which rotor the blades belong to
  const t = kit(),
    s = tier > 1 ? 1.12 : 1;
  t.box(-0.55, 0.55, -0.16, 0.16, -0.3, 0.3, tier > 1 ? 0 : 1, 0, 0.1, 0.06);
  t.box(-0.4, 0.3, 0.16, 0.3, -0.2, 0.2, 3, 0, 0.08, 0.05);
  t.cyl([0.5, 0, 0], [0.68, 0, 0], 0.13, 0.11, 0, 0, 10);
  t.cyl([0.68, 0, 0], [0.7, 0, 0], 0.09, 0.09, 7, 0, 10);
  let n = 0;
  for (const x of [-0.95, 0.95])
    for (const z of [-0.95, 0.95]) {
      n++;
      t.cyl([Math.sign(x) * 0.35, 0.04, Math.sign(z) * 0.22], [x, 0.1, z], 0.075 * s, 0.06, tier ? 0 : 8, 0, 6);
      t.cyl([x, 0.02, z], [x, 0.24, z], 0.13, 0.11, 0, 0, 8);
      t.box(x - 0.68, x + 0.68, 0.26, 0.285, z - 0.05, z + 0.05, 8, n);
      t.box(x - 0.05, x + 0.05, 0.26, 0.285, z - 0.68, z + 0.68, 8, n);
      t.cyl([x, 0.08, z], [x, 0.09, z], 0.2, 0.2, x > 0 ? 9 : 3, 0, 8);
    }
  for (const z of [-0.42, 0.42]) {
    t.cyl([-0.3, -0.1, z * 0.6], [-0.36, -0.62, z], 0.035, 0.03, 8, 0, 5);
    t.cyl([0.3, -0.1, z * 0.6], [0.36, -0.62, z], 0.035, 0.03, 8, 0, 5);
    t.cyl([-0.6, -0.62, z], [0.6, -0.62, z], 0.035, 0.035, 8, 0, 5);
  }
  if (!tier) {
    t.cyl([-0.3, -0.28, 0], [0.25, -0.28, 0], 0.2, 0.2, 9, 0, 10);
    t.cyl([0.1, -0.38, 0.05], [0.95, -0.38, 0.05], 0.04, 0.04, 0, 0, 6);
  } else {
    t.box(-0.25, 0.3, -0.42, -0.18, -0.13, 0.13, 0);
    t.cyl([0.25, -0.36, 0], [0.95, -0.38, 0], 0.05, 0.045, 0, 0, 8);
    t.box(-0.15, 0.1, -0.56, -0.3, 0.13, 0.27, 6);
  }
  if (tier > 1)
    for (const z of [-0.52, 0.52]) {
      t.cyl([-0.4, -0.16, z], [0.4, -0.16, z], 0.12, 0.12, 6, 0, 8);
      t.cyl([0.4, -0.16, z], [0.62, -0.16, z], 0.12, 0.01, 3, 0, 8);
    }
  return t;
}
export const model = (kind, tier, light = false) => once(`${kind}|${tier}|${light}`, () => ((lite = light), shape(kind, tier)));
const shape = (kind, tier) =>
  kind === 'drone'
    ? drone(tier)
    : kind === 'pirate'
      ? quad(tier)
      : kind === 'ice'
        ? tier === 2
          ? tank()
          : truck(tier)
        : fighter(kind, tier);
export const VBIG = { value: 1 }; // the same for trucks, quads and drones, by half as much
export const BIG = { value: 1 }; // everyone grows a little as you pull back, so a squad still reads as ten soldiers from above
const body = (tall, air, size = tall ? 3.2 : air ? 2.3 : 1.9, big = { value: 1 }) =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, big },
    ...SOLID,
    vertexShader: `uniform float big;
#define S (${size.toFixed(2)}*big)
 attribute vec4 inst; attribute vec4 icol; attribute vec2 aux,act; varying vec3 n,c; void main(){ vec3 p=position; float hurt=max(act.y,0.); float tr=floor(icol.a*.5+.01), down=icol.a-tr*2.; vec3 cloth=tr<.5?icol.rgb:tr<1.5?vec3(.42,.43,.29):vec3(.29,.34,.24); ${tall ? 'float amp=floor(inst.w/10.)/16., ph=inst.w-floor(inst.w/10.)*10., mv=clamp((amp-.42)/.58,0.,1.); float hip=.9; p.x+=sin(ph)*aux.y*max(hip-p.y,0.)*.75*amp; p.y+=max(0.,cos(ph)*aux.y)*step(p.y,.55)*.2*mv; p.y+=(abs(cos(ph))*.07-.035)*mv*step(.6,p.y); p.x+=max(p.y-.9,0.)*.14*mv; float up=smoothstep(.75,1.7,p.y); p.x-=up*(act.x*.17+hurt*.3); p.y-=up*hurt*.1; float a=down*1.45; if(act.y<-1.5) p.zy=vec2(p.z*cos(a)+p.y*sin(a),-p.z*sin(a)+p.y*cos(a)); else { if(act.y<-.5) a=-a; p.xy=vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a)); } p.y=max(p.y,.03); p*=S;' : air ? 'if(aux.y>.5){ vec2 m=vec2(aux.y>2.5?.95:-.95,mod(aux.y,2.)>.5?-.95:.95); float w=inst.w*38.*(mod(aux.y,2.)>.5?1.:-1.), a=sin(w),b=cos(w); vec2 q=p.xz-m; p.xz=m+vec2(q.x*b-q.y*a,q.x*a+q.y*b); } float f=max(-act.y,0.); p.xy=vec2(p.x*cos(f*2.)+p.y*sin(f*2.),-p.x*sin(f*2.)+p.y*cos(f*2.)); p*=S; p.y+=13.*(1.-f*f)+sin(inst.w*2.2)*.45*(1.-f)+f*.9; p.x-=act.x*.35;' : 'p*=S; p.y+=p.x*(act.x*.05+hurt*.02)+sin(inst.w+p.x*.4)*.09*step(1.01,inst.w); p.x-=act.x*.55;'} float s=sin(inst.z),k=cos(inst.z); gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k+p.z*s+inst.x,p.y+.15,-p.x*s+p.z*k+inst.y,1.); n=vec3(normal.x*k+normal.z*s,normal.y,-normal.x*s+normal.z*k); c=aux.x<.5?vec3(.13,.14,.17):aux.x<1.5?cloth:aux.x<2.5?vec3(.86,.64,.50):aux.x<3.5?icol.rgb:aux.x<4.5?vec3(.48,.31,.19):aux.x<5.5?vec3(.34,.24,.17):aux.x<6.5?(tr<.5?vec3(.62,.54,.40):tr<1.5?vec3(.55,.52,.38):vec3(.36,.42,.31)):aux.x<7.5?vec3(.30,.44,.54):aux.x<8.5?vec3(.52,.55,.58):aux.x<9.5?vec3(.95,.92,.82):vec3(.85,.12,.10); c=mix(c,vec3(1.,.55,.42),hurt*.45); }`,
    fragmentShader: unitFrag,
  });
const puffs = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  depthTest: false,
  vertexShader:
    'attribute vec4 inst,icol; varying vec2 q; varying vec4 c; void main(){ q=position.xy*2.; c=icol; vec4 v=viewMatrix*vec4(inst.xyz,1.); v.xy+=position.xy*2.*inst.w; gl_Position=projectionMatrix*v; }',
  fragmentShader:
    'varying vec2 q; varying vec4 c; void main(){ float r=length(q); if(r>1.) discard; gl_FragColor=vec4(c.rgb,c.a*pow(1.-r,.8)); }',
});
const QUAD = geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] });
export { body, puffs, QUAD, instanced };

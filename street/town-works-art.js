// Steel Fortress — civilian and industrial lots.
// Dimensions are in metres. The street is on the +v side.

const FLAT = 2, WALL = 3, METAL = 7, LAMP = 9, TRIM = 10, BRICK = 11, STUCCO = 12;

const STEEL = [111, 121, 133];
const WALL_STEEL = [106, 116, 128];
const BASE = [78, 86, 96];
const CAP = [140, 150, 162];
const GUN = [63, 70, 80];
const BLACK = [38, 38, 43];
const AMBER = [255, 176, 59];
const RUST = [181, 98, 58];
const GOLD = [240, 176, 42];
const YELLOW = [242, 182, 50];
const BRICK_RED = [168, 90, 58];
const TAN = [206, 184, 148];
const ROOFS = [[138, 74, 48], [160, 90, 52]];
const PAVEMENT = [96, 98, 102];
const GRAVEL = [133, 124, 108];

const WHITE = [226, 228, 224];
const SILVER = [181, 190, 197];
const STONE = [202, 200, 187];
const CREAM = [235, 225, 200];
const GLASS = [45, 70, 86];
const RED = [194, 48, 37];
const BARN = [166, 42, 34];
const COPPER = [45, 140, 112];
const LAWN = [82, 120, 63];
const BLUE = [42, 115, 173];
const TEAL = [29, 151, 145];
const PLUM = [112, 40, 78];
const TAU = Math.PI * 2;

const tier = l => l < 4 ? 0 : l < 7 ? 1 : l < 10 ? 2 : 3;

function block(P, u, v, w, d, y0, y1, col, style = METAL, roof = col) {
  P.box(u - w / 2, v - d / 2, u + w / 2, v + d / 2,
    y0, y1, col, style, roof, FLAT);
}

function shadow(P, u, v, w, d, h) {
  P.mass(u - w / 2, v - d / 2, u + w / 2, v + d / 2, h);
  P.top = Math.max(P.top, h);
}

function ground(P, w, d, col) {
  P.pad(-w / 2, -d / 2, w / 2, d / 2, col, 0.02);
}

// A profile is a sequence of [height, radius, colour, style] rings.
// Each ring supplies the material for the surface leading to the next.
// Shared edges give bands, shoulders and caps without overlapping shells.
function revolved(P, u, v, rings, sides = 12, phase = Math.PI / sides) {
  const centre = P.p(u, rings[0][0] - 1, v);
  const vectors = Array.from({ length: sides }, (_, i) => {
    const a = phase + TAU * i / sides;
    return [Math.cos(a), Math.sin(a)];
  });

  const ring = ([y, r]) => r === 0
    ? [P.p(u, y, v)]
    : vectors.map(([x, z]) => P.p(u + x * r, y, v + z * r));

  let lower = ring(rings[0]);

  for (let k = 1; k < rings.length; k++) {
    const [y0, r0, col, style = WALL] = rings[k - 1];
    const [y1, r1] = rings[k];
    const upper = ring(rings[k]);
    const mid = y0 === y1
      ? (r1 < r0 ? centre : P.p(u, y0 + 1, v))
      : P.p(u, (y0 + y1) / 2, v);

    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const face = r1 === 0
        ? [lower[i], lower[j], upper[0]]
        : r0 === 0
          ? [lower[0], upper[j], upper[i]]
          : [lower[i], lower[j], upper[j], upper[i]];
      P.face(face, mid, col, style);
    }

    lower = upper;
    P.top = Math.max(P.top, y1);
  }
}

// A front-facing inset. The dark surround is a single solid piece.
function slit(P, u, v, y, width = 3.2, height = 1.25) {
  block(P, u, v + 0.24, width + 0.9, 0.48,
    y - 0.4, y + height + 0.4, BLACK);
  block(P, u, v + 0.63, width, 0.42, y, y + height, AMBER, LAMP);
}

function door(P, u, v, width, h) {
  block(P, u, v + 0.25, width + 1.2, 0.5, 0, h + 0.8, BASE);
  block(P, u, v + 0.65, width, 0.45, 0, h, BLACK);
  block(P, u, v + 0.98, width + 0.4, 0.45, h - 1.3, h - 0.35, P.own);
  block(P, u, v + 1.3, width + 1.8, 2.8, h + 0.8, h + 1.55, GUN);
}

// Window panes are two triangles each. Their projecting brick piers,
// sills and cornices provide the depth at phone scale.
function windows(P, u, v, w, d, y0, y1, rows, bays, sides = true) {
  const mid = P.p(u, (y0 + y1) / 2, v);
  const pitch = (y1 - y0) / rows;

  function run(length, n, point) {
    const step = length / n;
    for (let j = 0; j < rows; j++) {
      const a = y0 + pitch * j + pitch * 0.16;
      const b = y0 + pitch * j + pitch * 0.79;
      for (let i = 0; i < n; i++) {
        const x = -length / 2 + step * (i + 0.5);
        const r = step * 0.31;
        const lit = (i * 3 + j * 5 + Math.floor(P.seed)) % 11 === 0;
        P.face([
          point(x - r, a), point(x + r, a),
          point(x + r, b), point(x - r, b)
        ], mid, lit ? AMBER : GLASS, lit ? LAMP : FLAT);
      }
    }
  }

  for (const s of [-1, 1]) {
    run(w, bays, (x, y) => P.p(u + x, y, v + s * (d / 2 + 0.19)));
    if (sides) {
      run(d, Math.max(2, Math.round(bays * d / w)),
        (x, y) => P.p(u + s * (w / 2 + 0.19), y, v + x));
    }
  }
}

function cornice(P, u, v, w, d, h) {
  block(P, u, v, w + 1.2, d + 1.2, h, h + 1.25, BASE);
  block(P, u, v, w + 1.65, d + 1.65, h + 1.25, h + 2.05, CAP, METAL, STEEL);
}

function gable(P, u, v, w, d, h, rise, roof, end, alongU = true) {
  const a = w / 2, b = d / 2;
  const mid = P.p(u, h - 2, v);
  const point = (x, y, z) => P.p(u + x, y, v + z);
  const t = h + rise;

  if (alongU) {
    for (const s of [-1, 1]) {
      P.face([
        point(-a - 0.65, h, s * (b + 0.65)),
        point(a + 0.65, h, s * (b + 0.65)),
        point(a + 0.65, t, 0),
        point(-a - 0.65, t, 0)
      ], mid, roof, 1, [[0, 0], [w, 0], [w, b], [0, b]]);

      P.face([
        point(s * a, h, -b), point(s * a, h, b), point(s * a, t, 0)
      ], mid, end, METAL);

      block(P, u, v + s * (b + 0.45), w + 1.3, 0.65,
        h - 0.65, h, GUN);
    }
    block(P, u, v, w + 1.5, 0.85, t - 0.25, t + 0.45, CAP);
  } else {
    for (const s of [-1, 1]) {
      P.face([
        point(s * (a + 0.65), h, -b - 0.65),
        point(s * (a + 0.65), h, b + 0.65),
        point(0, t, b + 0.65),
        point(0, t, -b - 0.65)
      ], mid, roof, 1, [[0, 0], [d, 0], [d, a], [0, a]]);

      P.face([
        point(-a, h, s * b), point(a, h, s * b), point(0, t, s * b)
      ], mid, end, METAL);

      block(P, u + s * (a + 0.45), v, 0.65, d + 1.3,
        h - 0.65, h, GUN);
    }
    block(P, u, v, 0.85, d + 1.5, t - 0.25, t + 0.45, CAP);
  }

  P.top = Math.max(P.top, t + 0.45);
}

function dome(P, u, v, r, y) {
  revolved(P, u, v, [
    [y, r * 1.08, GUN],
    [y + 0.85, r * 1.08, GOLD],
    [y + 1.5, r, GOLD],
    [y + 1.5 + r * 0.34, r * 0.94, GOLD],
    [y + 1.5 + r * 0.65, r * 0.75, GOLD],
    [y + 1.5 + r * 0.85, r * 0.44, GOLD],
    [y + 1.5 + r * 0.94, 0]
  ], 16);

  const top = y + 1.5 + r * 0.94;
  block(P, u, v, 1.1, 1.1, top - 0.35, top + 1.5, GOLD);
  shadow(P, u, v, r * 1.6, r * 1.6, top + 1.5);
}

export function kerb(P, w, d, open = 14) {
  const a = w / 2 - 1.5, b = d / 2 - 1.5;
  const gap = Math.min(Math.max(0, open / 2), a - 2.8);

  function section(u, v, width, depth) {
    if (width <= 0 || depth <= 0) return;
    block(P, u, v, width, depth, 0, 1.55, WALL_STEEL);
    block(P, u, v, width + 0.36, depth + 0.36, 1.55, 2.15, CAP);
  }

  section(0, -b, 2 * a - 2.4, 1.2);
  for (const s of [-1, 1]) {
    section(s * a, 0, 1.2, 2 * b - 2.4);

    const length = a - 1.2 - gap;
    section(s * (gap + length / 2), b, length, 1.2);

    for (const q of [-1, 1]) {
      block(P, s * a, q * b, 2.7, 2.7, 0, 2.45, BASE);
      block(P, s * a, q * b, 3, 3, 2.45, 3.15, CAP);
    }
  }
}

// Small gate defences leave the industrial silhouettes dominant.
function lot(P, l, w, d, surface, open = 14) {
  ground(P, w, d, surface);
  kerb(P, w, d, open);

  const t = tier(l);
  const x = Math.min(open / 2 + 1.65, w / 2 - 5);
  const v = d / 2 - 2.65;

  for (const s of [-1, 1]) {
    const u = s * x;
    const h = 3.8 + t * 0.65;
    block(P, u, v, 3.3, 3.9, 0, h, STEEL);
    block(P, u, v, 3.75, 4.3, h, h + 0.7, CAP);
    slit(P, u, v + 1.95, h - 1.85, 2.05, 0.85);

    if (t === 0 || (t === 1 && s < 0)) continue;

    const y = h + 0.7;
    block(P, u, v, 2.8, 2.9, y, y + 1.15, GUN);
    block(P, u, v - 0.25, 3.2, 2.8, y + 1.15, y + 2.65, BASE);
    block(P, u, v - 0.25, 2.5, 2.2, y + 2.65, y + 3.2, GUN);

    for (const offset of t === 3 ? [-0.75, 0.75] : [0]) {
      P.bar([u + offset, y + 1.95, v + 0.7],
        [u + offset - s * 0.8, y + 2.85, v + 2.55], 1.05, BLACK);
    }
    shadow(P, u, v, 3.3, 3.9, y + 3.2);
  }
}

function awning(P, u, v, width, y, col, stripes = 5) {
  const step = width / stripes;
  const mid = P.p(u, y - 3, v);
  const front = v + 3.65;

  for (let i = 0; i < stripes; i++) {
    const x0 = u - width / 2 + i * step;
    const x1 = x0 + step;
    const c = i % 2 ? CREAM : col;

    P.face([
      P.p(x0, y + 1.6, v), P.p(x1, y + 1.6, v),
      P.p(x1, y, front), P.p(x0, y, front)
    ], mid, c, FLAT);

    P.face([
      P.p(x0, y - 1.1, front), P.p(x1, y - 1.1, front),
      P.p(x1, y, front), P.p(x0, y, front)
    ], mid, c, WALL);
  }

  for (const s of [-1, 1]) {
    const x = u + s * width / 2;
    P.face([
      P.p(x, y + 1.6, v), P.p(x, y, front), P.p(x, y - 0.7, v)
    ], mid, col, WALL);
  }
  P.top = Math.max(P.top, y + 1.6);
}

function shop(P, l, w, d) {
  lot(P, l, w, d, PAVEMENT, 15);
  const t = tier(l);
  const W = w * 0.77, D = d * (0.46 + t * 0.035);
  const v = -d * 0.105, front = v + D / 2;
  const h = [8, 13, 17, 22][t] + (l - 1) % 3 * 1.15;
  const n = t === 0 ? 3 : 4;
  const bay = W / n;
  const colours = [RED, TEAL, BLUE, [219, 112, 37]];

  P.pad(-W / 2 - 1.6, front, W / 2 + 1.6, d * 0.36, CAP, 0.03);
  block(P, 0, v, W, D, 0, h, BRICK_RED, BRICK, BASE);
  block(P, 0, v, W + 0.65, D + 0.65, 0, 1.25, BASE);
  cornice(P, 0, v, W, D, h);
  shadow(P, 0, v, W, D, h + 2.05);

  for (let i = 0; i < n; i++) {
    const x = -W / 2 + bay * (i + 0.5);
    block(P, x, front + 0.28, bay - 1.45, 0.6, 1.25, 5.6, GLASS);
    block(P, x, front + 0.68, 0.65, 0.5, 1.25, 5.6, CAP);
    awning(P, x, front + 0.7, bay - 0.65, 5.25, colours[i]);
    if (t === 0) {
      block(P, x, v - D * 0.15, bay - 1.8, D * 0.63,
        h + 2.05, h + 3.05 + (i % 2) * 0.8, ROOFS[i % 2]);
    }
  }

  if (t > 0) {
    windows(P, 0, v, W, D, 7.6, h - 0.6, t, 7);
    for (const s of [-1, 1]) {
      block(P, s * (W / 2 - 1.1), v, 2.6, D + 1.25,
        0, h + 0.55, STEEL);
      block(P, s * (W / 2 - 1.1), v, 3.2, D + 1.8,
        h + 0.55, h + 1.35, CAP);
      block(P, s * (W / 2 - 1.1), front + 0.95, 1.6, 0.6,
        2, h - 1.5, RUST);
    }
    block(P, 0, front + 0.5, W - 5.2, 1.1, 6.9, 7.65, GUN);
  }

  if (t >= 2) {
    const r = Math.min(W * 0.225, D * 0.34);
    const y = h + 2.05;
    const z = front - r * 0.65;
    const drumH = y + (t === 3 ? 5.4 : 3.1);

    revolved(P, 0, z, [
      [y, r, PLUM],
      [drumH - 0.9, r, AMBER, LAMP],
      [drumH, r, GOLD],
      [drumH, 0]
    ], 16);
    dome(P, 0, z, r, drumH);

    block(P, 0, front + 0.95, W * 0.46, 1.4, h - 4.65, h - 0.8, PLUM);
    slit(P, 0, front + 1.65, h - 3.6, W * 0.34, 1.65);

    const x = -W * 0.39;
    block(P, x, front + 3.2, 1.2, 1.2, 0, h + 6, GUN);
    for (let i = 0; i < 3; i++) {
      block(P, x, front + 3.2, 4.5, 1.65,
        h - 3 + i * 3, h - 0.55 + i * 3, [GOLD, TEAL, P.own][i]);
    }

    if (t === 3) {
      for (const s of [-1, 1]) {
        const x = s * W * 0.355;
        block(P, x, v - D * 0.26, 6, 6, y, y + 5.6, STEEL);
        block(P, x, v - D * 0.26, 6.8, 6.8, y + 5.6, y + 6.5, CAP);
        slit(P, x, v - D * 0.26 + 3, y + 2, 3.6);
        shadow(P, x, v - D * 0.26, 6, 6, y + 6.5);
      }
    }
  }
}

function house(P, l, w, d) {
  lot(P, l, w, d, LAWN, 11);
  const t = tier(l);

  P.pad(-2.2, -d * 0.36, 2.2, d / 2, PAVEMENT, 0.03);
  P.pad(-w * 0.37, d * 0.285, w * 0.37, d * 0.365, PAVEMENT, 0.04);

  if (t === 0) {
    const houses = [
      [-0.215, -0.215], [0.215, -0.215],
      [-0.215, 0.145], [0.215, 0.145]
    ];
    const count = l === 1 ? 3 : 4;
    const W = w * 0.305, D = d * 0.255;

    for (let i = 0; i < count; i++) {
      const x = houses[i][0] * w, z = houses[i][1] * d;
      const h = 4.5 + (i % 2) * 1.2 + l * 0.7;
      P.roofed('row', x - W / 2, z - D / 2, x + W / 2, z + D / 2,
        h, ROOFS[i % 2], [TAN, BRICK_RED, STONE, TAN][i]);

      const front = z + D / 2;
      block(P, x, front + 0.95, W * 0.46, 2.15, 0, 0.65, BASE);
      block(P, x, front + 1.1, W * 0.5, 2.6, 3.1, 3.8, ROOFS[i % 2]);
      for (const s of [-1, 1]) {
        block(P, x + s * W * 0.19, front + 1.8, 0.55, 0.55,
          0.65, 3.1, CREAM);
      }
      if (l === 3) {
        block(P, x + W * 0.27, z - 1.3, 1.7, 1.9,
          h, h + 4.5, BRICK_RED, BRICK);
      }
    }
    return;
  }

  if (t === 1) {
    const W = w * 0.325, D = d * 0.535;
    const v = -d * 0.075;
    const h = 12.5 + (l - 4) * 3.25;

    for (const s of [-1, 1]) {
      const x = s * w * 0.205;
      const front = v + D / 2;

      block(P, x, v, W, D, 0, h, BRICK_RED, BRICK, BASE);
      block(P, x, v, W + 0.7, D + 0.7, 0, 1.3, BASE);
      windows(P, x, v, W, D, 1.5, h - 0.65, l - 1, 3);
      gable(P, x, v, W, D, h, 3.6, ROOFS[s > 0 ? 1 : 0], BRICK_RED, false);
      door(P, x, front, 3.3, 4.2);

      for (let j = 1; j < l - 1; j++) {
        const y = 1.5 + j * (h - 2.15) / (l - 1);
        block(P, x, front + 0.75, W - 1.5, 1.8, y - 0.8, y - 0.15, CAP);
      }
      shadow(P, x, v, W, D, h + 4.05);
    }
    return;
  }

  const W = w * 0.74, D = d * 0.57;
  const v = -d * 0.07, front = v + D / 2;
  const H = [0, 0, 31, 48][t] + (l - 7) % 3 * 5.5;
  const tw = W * 0.78, td = D * 0.77;
  const floors = t === 3 ? 10 : 6 + l - 7;

  block(P, 0, v, W, D, 0, 7.5, BRICK_RED, BRICK, BASE);
  windows(P, 0, v, W, D, 1.2, 6.8, 1, 7);
  cornice(P, 0, v, W, D, 7.5);
  door(P, 0, front, 6.2, 5.8);
  shadow(P, 0, v, W, D, 9.55);

  block(P, 0, v, tw, td, 9.55, H, TAN, STUCCO, BASE);
  windows(P, 0, v, tw, td, 10.1, H - 1, floors, 5);

  for (const s of [-1, 1]) {
    block(P, s * (tw / 2 - 1.3), v, 2.9, td + 1,
      9.55, H + 0.65, BRICK_RED, BRICK);
    block(P, s * (tw / 2 - 1.3), v + td / 2 + 0.8, 1.2, 0.6,
      10.5, H - 1.3, BASE);
  }

  for (let i = 1; i < floors; i++) {
    const y = 10.1 + (H - 11.1) * i / floors;
    for (const s of [-1, 1]) {
      block(P, 0, v + s * (td / 2 + 0.85), tw - 6, 2.25,
        y - 0.8, y - 0.15, CAP);
    }
  }

  block(P, 0, v, tw + 1.15, td + 1.45, H - 1.5, H - 0.4, P.own);
  cornice(P, 0, v, tw, td, H);
  shadow(P, 0, v, tw, td, H + 2.05);

  const ph = t === 3 ? 9 : 4.5;
  block(P, 0, v - 1, tw * 0.53, td * 0.55,
    H + 2.05, H + ph, BRICK_RED, BRICK);
  cornice(P, 0, v - 1, tw * 0.53, td * 0.55, H + ph);
  shadow(P, 0, v - 1, tw * 0.53, td * 0.55, H + ph + 2.05);

  if (t === 3) {
    slit(P, 0, v - 1 + td * 0.275, H + 4.5, 7, 1.7);
    for (const s of [-1, 1]) {
      block(P, s * tw * 0.36, v, 3.6, 5.6, H + 2.05, H + 5.5, STEEL);
    }
  }
}

// Segmented circular containment wall with a street-facing entrance.
function ringWall(P, u, v, rx, rz, h) {
  const n = 16;
  const mid = P.p(u, h * 0.5, v);
  const point = (i, inset, y) => {
    const a = TAU * i / n;
    return P.p(u + Math.sin(a) * (rx - inset), y,
      v + Math.cos(a) * (rz - inset));
  };

  for (let i = 1; i < n - 1; i++) {
    const j = i + 1;
    const inside = point(i + 0.5, -4, h / 2);
    P.face([
      point(i, 0, 0), point(j, 0, 0),
      point(j, 0, h), point(i, 0, h)
    ], mid, WALL_STEEL, METAL);
    P.face([
      point(i, 1.25, 0), point(j, 1.25, 0),
      point(j, 1.25, h), point(i, 1.25, h)
    ], inside, BASE, METAL);
    P.face([
      point(i, -0.18, h), point(j, -0.18, h),
      point(j, 1.43, h), point(i, 1.43, h)
    ], mid, CAP, FLAT);
  }

  for (const s of [-1, 1]) {
    const a = TAU / n;
    block(P, u + s * Math.sin(a) * (rx - 0.6),
      v + Math.cos(a) * (rz - 0.6), 2.3, 2.3, 0, h + 0.65, BASE);
  }
  P.top = Math.max(P.top, h + 0.65);
}

function oilTank(P, u, v, r, h, band = RUST, sides = 12) {
  const belt = Math.max(1.7, h * 0.18);
  revolved(P, u, v, [
    [0, r + 0.45, BASE],
    [1.05, r + 0.45, CAP],
    [1.05, r, WHITE],
    [h * 0.42, r, band],
    [h * 0.42 + belt, r, WHITE],
    [h - 0.85, r, CAP],
    [h, r, WHITE],
    [h + r * 0.14, 0]
  ], sides);
  shadow(P, u, v, r * 1.7, r * 1.7, h + r * 0.14);
}

function pump(P, l, w, d) {
  lot(P, l, w, d, GRAVEL, 13);
  const t = tier(l);
  const size = Math.min(w, d);
  const k = Math.min(w * 0.063, d * 0.075) * (0.91 + l * 0.009);
  const rows = [1, 1, 2, 2][t];
  const z = t < 2 ? d * 0.055 : d * 0.15;

  ringWall(P, 0, 0, w * 0.405, d * 0.395, 1.7 + t * 0.25);

  for (let i = 0; i < rows; i++) {
    const x = rows === 1 ? 0 : (i ? 1 : -1) * w * 0.035;
    const v = rows === 1 ? z : (i ? -z : z);
    const scale = k * (i ? 0.92 : 1);

    P.pad(x - scale * 5.55, v - scale * 1.65,
      x + scale * 5.2, v + scale * 1.65, BASE, 0.03);
    P.jack(x, v, scale, i ? P.own : RED, i * Math.PI);
    P.top = Math.max(P.top, 7.6 * scale);
  }

  if (t < 2) {
    const n = t === 0 ? 1 : 3;
    const r = size * 0.064;
    for (let i = 0; i < n; i++) {
      oilTank(P, (i - (n - 1) / 2) * r * 2.65, -d * 0.255,
        r, 5.8 + l * 0.55, RUST, 8);
    }
    if (t === 1) {
      block(P, w * 0.28, -d * 0.19, 5.5, 5.5, 0, 4.8, STEEL);
      block(P, w * 0.28, -d * 0.19, 6.2, 6.2, 4.8, 5.8, CAP);
    }
  } else {
    const n = t === 3 ? 3 : 2;
    const r = size * 0.048;
    for (let i = 0; i < n; i++) {
      oilTank(P, (i - (n - 1) / 2) * r * 2.9, -d * 0.315,
        r, t === 3 ? 10 : 7, RUST, 8);
    }
  }

  if (t === 3) {
    const x = w * 0.32, v = d * 0.25;
    block(P, x, v, 5.5, 5, 0, 7.8, RUST);
    cornice(P, x, v, 5.5, 5, 7.8);
    slit(P, x, v + 2.5, 4.5, 3);
    shadow(P, x, v, 5.5, 5, 9.85);
  }
}

function processColumn(P, u, v, r, h, accent) {
  revolved(P, u, v, [
    [0, r + 0.55, BASE],
    [2.4, r + 0.55, STEEL],
    [3.2, r, SILVER],
    [h * 0.32, r, accent],
    [h * 0.32 + 1.45, r, SILVER],
    [h * 0.65, r, accent],
    [h * 0.65 + 1.45, r, SILVER],
    [h - 3.2, r, BASE],
    [h - 1.7, r, CAP],
    [h - 0.55, r * 0.75, SILVER],
    [h, 0]
  ], 8);
  shadow(P, u, v, r * 1.9, r * 1.9, h);
}

function flare(P, u, v, h) {
  revolved(P, u, v, [
    [0, 2.05, BASE],
    [3.5, 2.05, STEEL],
    [h * 0.56, 1.3, RED],
    [h * 0.56 + 2.4, 1.3, SILVER],
    [h - 5, 1.1, RED],
    [h - 2.4, 1.1, GUN],
    [h - 0.8, 1.65, AMBER, LAMP],
    [h, 1.65, AMBER, LAMP],
    [h + 0.65, 0]
  ], 8);
  P.puff(u, h + 0.65, v, 2.35, 1);
  shadow(P, u, v, 3.5, 3.5, h + 0.65);
}

function refinery(P, l, w, d) {
  lot(P, l, w, d, GRAVEL, 18);
  const t = tier(l);
  const n = [3, 4, 5, 6][t];
  const start = -w * 0.39, end = w * 0.105;
  const back = -d * 0.205;
  const r = Math.min(w * 0.033, d * 0.078);
  const high = 25 + l * 2.25 + t * 2.5;

  P.pad(-w * 0.445, -d * 0.36, w * 0.165, d * 0.255, PAVEMENT, 0.03);

  for (let i = 0; i < n; i++) {
    const x = start + (end - start) * i / (n - 1);
    const radius = r * [1.05, 0.78, 1.14, 0.85, 1, 0.8][i];
    const h = high * [0.86, 0.68, 1, 0.76, 0.92, 0.81][i];

    processColumn(P, x, back, radius, h, i % 2 ? RUST : YELLOW);
    P.bar([x, h * 0.56, back + radius * 0.75],
      [x, 10.1, d * 0.055], 1.15, i % 2 ? RUST : CAP);
  }

  const x0 = -w * 0.415, x1 = w * 0.145;
  const z0 = d * 0.035, z1 = d * 0.175;
  const height = 9 + t * 1.5;
  const spans = 4 + (t >= 2 ? 1 : 0);

  for (let i = 0; i <= spans; i++) {
    const x = x0 + (x1 - x0) * i / spans;
    for (const z of [z0, z1]) {
      P.bar([x, 0, z], [x, height, z], 1.05, BASE);
    }
    P.bar([x, height, z0 - 0.6], [x, height, z1 + 0.6], 1.15, CAP);

    if (i < spans) {
      const next = x0 + (x1 - x0) * (i + 1) / spans;
      P.bar([x, i % 2 ? height - 1 : 1, z1],
        [next, i % 2 ? 1 : height - 1, z1], 0.8, STEEL);
    }
  }

  for (let i = 0; i < 3; i++) {
    const z = z0 + (z1 - z0) * i / 2;
    P.drum([x0 - 1, height + 1.15, z], [x1 + 1, height + 1.15, z],
      0.85, [BLUE, RUST, YELLOW][i], 6);
  }
  shadow(P, (x0 + x1) / 2, (z0 + z1) / 2,
    x1 - x0, z1 - z0, height + 2);

  const tankR = Math.min(w * 0.078, d * 0.17);
  oilTank(P, w * 0.285, d * 0.185, tankR, 10 + l * 0.9, RUST, 10);
  if (t >= 1) {
    oilTank(P, w * 0.275, -d * 0.205, tankR * 0.91,
      10 + l * 0.85, RUST, 10);
  }

  flare(P, w * 0.418, -d * 0.275, high + 6);
  if (t >= 2) flare(P, w * 0.419, d * 0.025, high * 0.79);

  const sw = w * 0.195, sd = d * 0.148;
  const sx = -w * 0.31, sv = d * 0.303;
  const sh = 6.8 + t * 1.5;
  block(P, sx, sv, sw, sd, 0, sh, BRICK_RED, BRICK, GUN);
  cornice(P, sx, sv, sw, sd, sh);
  door(P, sx, sv + sd / 2, sw * 0.38, 4.8);
  shadow(P, sx, sv, sw, sd, sh + 2.05);
}

function tank(P, l, w, d) {
  lot(P, l, w, d, GRAVEL, 12);
  const t = tier(l);
  const n = [2, 3, 4, 6][t];
  const cols = t === 3 ? 3 : 2;
  const rows = 2;
  const areaW = w * 0.79, areaD = d * 0.735;
  const pitchX = areaW / cols, pitchZ = areaD / rows;
  const r = Math.min(pitchX, pitchZ) * 0.435;
  const h = 9.5 + l * 1.05 + (t === 3 ? 3 : 0);
  const z = -d * 0.025;

  P.pad(-areaW / 2 - 0.75, z - areaD / 2 - 0.75,
    areaW / 2 + 0.75, z + areaD / 2 + 0.75, BASE, 0.03);

  const a = areaW / 2 + 0.55, b = areaD / 2 + 0.55;
  for (const s of [-1, 1]) {
    block(P, s * a, z, 1.1, b * 2, 0, 2.65, WALL_STEEL, METAL, CAP);
    block(P, 0, z + s * b, a * 2 - 1.1, 1.1, 0, 2.65, WALL_STEEL, METAL, CAP);
  }

  const positions = t === 3
    ? [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]
    : [[0, 0], [1, 1], [1, 0], [0, 1]];

  for (let i = 0; i < n; i++) {
    const [ix, iz] = positions[i];
    const x = (ix - (cols - 1) / 2) * pitchX;
    const v = z + (iz - 0.5) * pitchZ;
    const H = h + (iz === 0 ? 1.2 : 0);

    oilTank(P, x, v, r, H, RUST, 14);

    const angle = -0.7;
    const hx = x + Math.cos(angle) * r * 0.56;
    const hz = v + Math.sin(angle) * r * 0.56;
    block(P, hx, hz, 2.1, 2.1, H + 0.25, H + 1.55, GUN);
    block(P, hx, hz, 2.55, 2.55, H + 1.55, H + 2.1, CAP);
    P.bar([x - r * 0.64, H + 0.7, v],
      [x + r * 0.64, H + 0.7, v], 0.65, STEEL);
  }

  if (t < 2) {
    const x = -pitchX / 2, v = z + pitchZ / 2;
    block(P, x, v, r * 1.6, r * 1.15, 0, 4.4, STEEL);
    block(P, x, v, r * 1.75, r * 1.3, 4.4, 5.3, CAP);
    slit(P, x, v + r * 0.575, 2, r * 0.9, 1.1);
  }

  P.drum([-areaW * 0.43, 3.65, z], [areaW * 0.43, 3.65, z],
    0.7, YELLOW, 6);
}

function scrapHeap(P, u, v, width, depth, layers, index) {
  const colours = [RUST, BLUE, RED, STEEL, [69, 115, 99], YELLOW, BASE, SILVER];
  const cols = 3;
  const cw = width / cols;
  let top = 0;

  for (let j = 0; j < layers; j++) {
    const count = j === layers - 1 ? 1 : j === layers - 2 ? 2 : cols;
    const y = j * 1.85;
    for (let i = 0; i < count; i++) {
      const x = u + (i - (count - 1) / 2) * cw + (P.rnd() - 0.5) * 0.8;
      const z = v + (P.rnd() - 0.5) * depth * 0.28;
      const c = colours[(index * 3 + i * 5 + j * 2) % colours.length];
      const h = y + 1.85;
      block(P, x, z, cw * 0.88, depth * (0.62 + P.rnd() * 0.22),
        y, h, c);
      top = Math.max(top, h);
    }
  }

  P.bar([u - width * 0.35, top * 0.48, v - 0.7],
    [u + width * 0.23, top + 0.35, v + 0.7], 1.05, GUN);
  shadow(P, u, v, width * 0.85, depth * 0.8, top + 0.85);
}

// Short, heavy salvage crane with a suspended lifting magnet.
function salvageCrane(P, u, v, h, reach, dir) {
  block(P, u, v, 8.5, 7.5, 0, 2.35, GUN);
  for (const s of [-1, 1]) {
    block(P, u, v + s * 3.35, 9.3, 1.8, 0, 2.2, BLACK);
  }

  revolved(P, u, v, [
    [2.35, 3.4, STEEL],
    [4.1, 3.4, BASE],
    [4.1, 0]
  ], 8);

  block(P, u - dir * 1.3, v, 7.4, 5.8, 4.1, 8.6, YELLOW);
  block(P, u - dir * 3.6, v, 3.4, 6.3, 4.1, 7, BASE);
  block(P, u + dir * 0.65, v + 2.1, 3.8, 2.7, 6.7, 10.3, GLASS);
  block(P, u + dir * 0.65, v + 2.1, 4.3, 3.2, 10.3, 11, YELLOW);

  const root = [u + dir * 2.2, 7.7, v];
  const elbow = [u + dir * reach * 0.52, h, v];
  const tip = [u + dir * reach, h - 3.5, v];
  P.bar(root, elbow, 2.35, YELLOW);
  P.bar(elbow, tip, 2.15, YELLOW);
  P.bar([u - dir * 3.5, 7.9, v], elbow, 0.8, GUN);
  P.bar([u + dir * 4.5, 8.1, v], [elbow[0], h - 3.5, v], 0.95, SILVER);

  block(P, elbow[0], v, 2.9, 2.9, h - 1.35, h + 1.35, RUST);
  block(P, tip[0], v, 2.4, 2.5, tip[1] - 1.1, tip[1] + 1.1, GUN);

  const hook = Math.max(6, h * 0.36);
  P.bar(tip, [tip[0], hook, v], 0.55, BLACK);
  revolved(P, tip[0], v, [
    [hook - 1.5, 2.75, GUN],
    [hook - 0.55, 2.75, YELLOW],
    [hook, 1.25, GUN],
    [hook + 0.5, 0]
  ], 8);
  shadow(P, u, v, 8.5, 7.5, h + 1.35);
}

function yard(P, l, w, d) {
  lot(P, l, w, d, GRAVEL, 19);
  const t = tier(l);
  const W = w * (0.29 + t * 0.025), D = d * 0.43;
  const u = -w * 0.43 + W / 2, v = -d * 0.16;
  const h = 8.5 + l * 0.65 + t;
  const front = v + D / 2;

  P.pad(-w * 0.445, -d * 0.39, -w * 0.055, d * 0.235, PAVEMENT, 0.03);
  block(P, u, v, W, D, 0, h, RUST, METAL, BARN);
  block(P, u, v, W + 0.65, D + 0.65, 0, 1.4, BASE);
  gable(P, u, v, W, D, h, 3.8 + t * 0.6, BARN, RUST);

  const bays = t >= 2 ? 3 : 2;
  for (let i = 0; i < bays; i++) {
    const x = u + ((i + 0.5) / bays - 0.5) * W;
    door(P, x, front, W / bays * 0.64, Math.min(7.5, h - 2));
  }
  for (let i = 0; i <= bays; i++) {
    const x = u - W / 2 + W * i / bays;
    block(P, x, front + 0.35, 0.85, 0.85, 0, h - 0.7, BASE);
  }
  shadow(P, u, v, W, D, h + 4.25 + t * 0.6);

  const layers = 3 + t;
  const heapW = w * 0.158, heapD = d * 0.175;
  const count = [3, 4, 5, 6][t];
  const heaps = [
    [0.14, -0.26], [0.335, -0.26],
    [0.335, 0.01], [0.14, 0.01],
    [-0.32, 0.29], [-0.135, 0.29]
  ];

  for (let i = 0; i < count; i++) {
    const [x, z] = heaps[i];
    scrapHeap(P, x * w, z * d, heapW, heapD,
      layers - (i % 2), i);
  }

  salvageCrane(P, w * 0.045, d * 0.215, 17 + l * 1.45,
    w * 0.235, 1);

  if (t === 3) {
    const x = -w * 0.015, z = -d * 0.25;
    block(P, x, z, 6, 7.5, 0, 13, STEEL);
    cornice(P, x, z, 6, 7.5, 13);
    slit(P, x, z + 3.75, 9.2, 3.5, 1.6);
    shadow(P, x, z, 6, 7.5, 15.05);
  }
}

function grainSilo(P, u, v, r, h) {
  revolved(P, u, v, [
    [0, r + 0.35, BASE],
    [1.3, r + 0.35, STEEL],
    [1.3, r, SILVER],
    [h * 0.35, r, STEEL],
    [h * 0.35 + 0.85, r, SILVER],
    [h * 0.68, r, STEEL],
    [h * 0.68 + 0.85, r, SILVER],
    [h - 0.75, r, BASE],
    [h, r + 0.3, CAP],
    [h + r * 0.68, 0]
  ], 10);
  shadow(P, u, v, r * 1.75, r * 1.75, h + r * 0.68);
}

function grain(P, l, w, d) {
  lot(P, l, w, d, GRAVEL, 13);
  const t = tier(l);
  const h = 16 + l * 1.45 + t * 1.7;
  const H = h + 8.5 + t * 1.5;
  const x = -w * 0.225, z = -d * 0.09;
  const W = w * 0.305, D = d * 0.475;
  const front = z + D / 2;
  const r = Math.min(w * 0.092, d * 0.098);
  const n = [2, 3, 4, 6][t];

  const siloX = [w * 0.065, w * 0.275];
  const siloZ = [-d * 0.275, -d * 0.045, d * 0.185];

  for (let i = 0; i < n; i++) {
    const u = siloX[i % 2], v = siloZ[Math.floor(i / 2)];
    grainSilo(P, u, v, r, h - Math.floor(i / 2) * 1.15);
  }

  block(P, x, z, W, D, 0, H, BARN, METAL, GUN);
  block(P, x, z, W + 0.8, D + 0.8, 0, 2.6, BASE);

  for (const s of [-1, 1]) {
    block(P, x + s * (W / 2 - 0.55), z, 1.25, D + 0.8,
      2.6, H - 0.5, RED);
  }

  const shoulder = 3.8;
  gable(P, x, z, W, D, H, shoulder, BASE, BARN, false);

  const headW = W * 0.65, headD = D * 0.65;
  const headH = H + 8 + t * 1.6;
  block(P, x, z, headW, headD, H + 0.8, headH, RED, METAL);
  gable(P, x, z, headW, headD, headH, 2.8, GUN, RED, false);

  block(P, x, front + 0.36, W * 0.94, 0.75, H - 8.5, H - 3.2, CREAM);
  for (const s of [-1, 0, 1]) {
    block(P, x + s * W * 0.265, front + 0.93, W * 0.17, 0.45,
      H - 7.45, H - 4.25, GLASS);
  }
  block(P, x, z, headW + 0.7, headD + 0.7, headH - 2.4, headH - 1, P.own);
  shadow(P, x, z, W, D, H + shoulder);
  shadow(P, x, z, headW, headD, headH + 3.25);

  const bayD = d * 0.175, bayW = W * 0.86;
  const bayV = front + bayD / 2;
  block(P, x, bayV, bayW, bayD, 0, 7.8, BARN, METAL);
  gable(P, x, bayV, bayW, bayD, 7.8, 2.5, GUN, BARN, false);
  door(P, x, front + bayD, bayW * 0.63, 5.9);
  shadow(P, x, bayV, bayW, bayD, 10.75);

  const beamY = h + r * 0.68 + 1.55;
  for (let j = 0; j < Math.ceil(n / 2); j++) {
    const v = siloZ[j];
    const end = siloX[Math.min(1, n - j * 2 - 1)];
    const y = beamY - j * 1.15;
    P.bar([x + W * 0.3, H - 1.5, z], [end, y, v], 1.65, RUST);
    P.bar([end, y, v], [end, h - j * 1.15, v], 1.25, GUN);
  }
}

function copperRoof(P, u, v, w, d, y, rise) {
  const mid = P.p(u, y - 2, v);
  const a = w / 2, b = d / 2;
  const lower = [[-a, -b], [a, -b], [a, b], [-a, b]];
  const upper = lower.map(([x, z]) => [x * 0.54, z * 0.48]);
  const q = ([x, z], h) => P.p(u + x, h, v + z);

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    P.face([
      q(lower[i], y), q(lower[j], y),
      q(upper[j], y + rise), q(upper[i], y + rise)
    ], mid, COPPER, 1);
  }
  P.face(upper.map(p => q(p, y + rise)), mid, COPPER, FLAT);
  P.top = Math.max(P.top, y + rise);
}

function vault(P, l, w, d) {
  lot(P, l, w, d, PAVEMENT, 14);
  const t = tier(l);
  const W = w * (0.63 + 0.022 * t);
  const D = d * 0.495;
  const v = -d * 0.115, front = v + D / 2;
  const h = 10.5 + l * 1.05 + t * 1.2;
  const steps = 3;

  for (let i = 0; i < steps; i++) {
    const depth = 7.5 - i * 1.45;
    block(P, 0, front + depth / 2, W + 2.8 - i * 0.9, depth,
      i * 0.55, (i + 1) * 0.55, STONE, TRIM);
  }

  block(P, 0, v, W, D, 0, h, STONE, BRICK, BASE);
  block(P, 0, v, W + 1.25, D + 1.25, 0, 1.65, BASE);
  windows(P, 0, v, W, D, 3.3, h - 2.8, t >= 2 ? 2 : 1, 5);
  shadow(P, 0, v, W, D, h);

  block(P, 0, front + 0.5, W - 1.8, 1.1, 1.65, h - 1.6, GUN);
  block(P, 0, front + 1.18, 6.5, 0.65, 1.65, 8.6, BLACK);
  block(P, 0, front + 1.65, 5.6, 0.55, 6.65, 7.8, GOLD);

  const cols = t >= 2 ? 8 : 6;
  const span = W - 3.1;
  for (let i = 0; i < cols; i++) {
    let x = -span / 2 + span * i / (cols - 1);
    if (Math.abs(x) < 3.5) x = Math.sign(x) * 3.5;

    const z = front + 3.1;
    block(P, x, z, 2.55, 2.65, 1.65, 2.85, STONE, TRIM);
    block(P, x, z, 1.85, 1.95, 2.85, h - 2.4, CREAM, TRIM);
    block(P, x, z, 2.65, 2.75, h - 2.4, h - 1.25, STONE, TRIM);
  }

  block(P, 0, front + 2.35, W + 1.8, 5.4, h - 1.25, h + 0.45, CREAM, TRIM);
  block(P, 0, v + 2.1, W + 2.3, D + 5.6, h + 0.45, h + 1.25, CAP);
  block(P, 0, front + 5.25, W * 0.38, 0.5, h - 0.9, h + 0.15, GOLD);

  const roofY = h + 1.25, roofV = v + 2.1;
  const rise = 3.6 + t * 0.65;
  copperRoof(P, 0, roofV, W + 2.5, D + 5.8, roofY, rise);

  const r = Math.min(W * (0.167 + t * 0.022), (D + 5.8) * 0.225);
  const baseY = roofY + rise;
  let domeY = baseY;

  if (t >= 2) {
    const drumH = t === 3 ? 7.5 : 4.2;
    revolved(P, 0, roofV, [
      [baseY, r + 0.65, STONE],
      [baseY + drumH - 1.25, r + 0.65, COPPER],
      [baseY + drumH, r + 0.65, CAP],
      [baseY + drumH, 0]
    ], 12);
    domeY += drumH;
  }
  dome(P, 0, roofV, r, domeY);

  const pillarH = 6.7 + t * 1.55;
  for (const s of [-1, 1]) {
    const x = s * W * 0.414, z = d * 0.32;
    block(P, x, z, 4.6, 4.6, 0, 1.45, GUN);
    block(P, x, z, 3.9, 3.9, 1.45, pillarH, STEEL);
    block(P, x, z, 4.3, 4.3, pillarH - 2.85, pillarH - 1.9, P.own);
    block(P, x, z, 4.8, 4.8, pillarH, pillarH + 1, CAP);
    slit(P, x, z + 1.95, pillarH - 1.6, 2.45, 0.9);
    shadow(P, x, z, 4.6, 4.6, pillarH + 1);
  }
}

function chimney(P, u, v, r, h) {
  const top = r * 0.76;
  revolved(P, u, v, [
    [0, r + 0.65, BASE],
    [3.8, r + 0.65, STEEL],
    [5.2, r, WHITE],
    [h * 0.48, r * 0.88, RED],
    [h * 0.48 + 3.2, r * 0.865, WHITE],
    [h - 12, top + 0.22, RED],
    [h - 8.5, top + 0.15, WHITE],
    [h - 5, top + 0.08, RED],
    [h - 1.5, top, GUN],
    [h, top + 0.35, BLACK],
    [h, 0]
  ], 10);
  P.puff(u, h + 0.6, v, 2.25);
  shadow(P, u, v, r * 1.9, r * 1.9, h);
}

function transformer(P, u, v, w, h) {
  block(P, u, v, w + 0.9, 6.2, 0, 1.1, BASE);
  block(P, u, v, w, 5.3, 1.1, h, [91, 116, 113]);
  block(P, u, v, w + 0.55, 5.85, h, h + 0.85, CAP);

  for (const s of [-1, 1]) {
    const x = u + s * w * 0.32;
    block(P, x, v, 1.25, 1.25, h + 0.85, h + 3.5, BLACK);
    block(P, x, v, 1.75, 1.75, h + 2.3, h + 3.05, CREAM);
    block(P, x, v, 1.1, 1.1, h + 3.5, h + 4.25, RUST);
  }

  for (const s of [-1, 0, 1]) {
    block(P, u + s * w * 0.29, v + 2.9, 0.75, 0.75,
      1.6, h - 0.4, BASE);
  }
  shadow(P, u, v, w, 5.3, h + 4.25);
}

function power(P, l, w, d) {
  lot(P, l, w, d, GRAVEL, 18);
  const t = tier(l);
  const W = w * (0.415 + t * 0.02);
  const D = d * 0.53;
  const u = -w * 0.435 + W / 2, v = -d * 0.09;
  const front = v + D / 2;
  const h = 13.5 + l * 0.85 + t * 1.6;

  P.pad(-w * 0.45, -d * 0.38, w * 0.445, d * 0.35, PAVEMENT, 0.03);
  block(P, u, v, W, D, 0, h, BRICK_RED, BRICK, BASE);
  block(P, u, v, W + 0.85, D + 0.85, 0, 2.1, BASE);
  gable(P, u, v, W, D, h, 4.5, GUN, BRICK_RED);
  shadow(P, u, v, W, D, h + 4.95);

  const bays = 5 + (t >= 2 ? 1 : 0);
  const pitch = W / bays;
  for (let i = 0; i < bays; i++) {
    const x = u - W / 2 + pitch * (i + 0.5);
    block(P, x, front + 0.32, pitch * 0.68, 0.68, 4, h - 2.6, GLASS);
    block(P, x, front + 0.84, 0.65, 0.5, 4, h - 2.6, CAP);
    slit(P, x, front + 0.7, h - 5.3, pitch * 0.47, 1.5);
  }
  for (let i = 0; i <= bays; i++) {
    block(P, u - W / 2 + pitch * i, front + 0.42, 1.1, 1.15,
      0, h - 0.7, RUST);
  }

  const annexW = W * 0.48, annexD = d * 0.16;
  const ax = u - W * 0.16, az = front + annexD / 2;
  const ah = 7.2 + t * 1.4;
  block(P, ax, az, annexW, annexD, 0, ah, BRICK_RED, BRICK, BASE);
  cornice(P, ax, az, annexW, annexD, ah);
  door(P, ax, az + annexD / 2, annexW * 0.48, 5.8);
  shadow(P, ax, az, annexW, annexD, ah + 2.05);

  if (t >= 1) {
    const rw = W * 0.65, rd = D * 0.34;
    block(P, u, v, rw, rd, h + 2.8, h + 7.3, STEEL);
    block(P, u, v, rw + 1.25, rd + 1.25, h + 7.3, h + 8.5, CAP);
    for (let i = 0; i < 4; i++) {
      slit(P, u + (i - 1.5) * rw / 4, v + rd / 2,
        h + 4.3, rw * 0.16, 1.4);
    }
    shadow(P, u, v, rw, rd, h + 8.5);
  }

  const stacks = t >= 2 ? 3 : 2;
  const stackH = 35 + l * 2.65 + (t === 3 ? 8 : 0);
  const r = Math.min(w * 0.036, d * 0.083);
  const stackV = -d * 0.245;

  for (let i = 0; i < stacks; i++) {
    const x = w * (0.125 + i * 0.267 / (stacks - 1));
    const H = stackH * (i === 1 && stacks === 3 ? 1.09 : 1);
    chimney(P, x, stackV, r, H);
    block(P, x, stackV + r + 2.6, 6.5, 5.2, 0, 8.4, STEEL);
    block(P, x, stackV + r + 2.6, 7.1, 5.8, 8.4, 9.4, CAP);
    shadow(P, x, stackV + r + 2.6, 6.5, 5.2, 9.4);
  }

  const count = [2, 3, 3, 4][t];
  const start = w * 0.105, end = w * 0.398;
  const tv = d * 0.195;
  const th = 4.5 + t * 0.75;
  const tw = Math.min(7.2, (end - start) / (count - 1) * 0.73);

  for (let i = 0; i < count; i++) {
    const x = start + (end - start) * i / (count - 1);
    transformer(P, x, tv, tw, th);
  }

  const bus = th + 5.65;
  for (const x of [start - 3, end + 3]) {
    block(P, x, tv - 3.8, 1.2, 1.2, 0, bus + 1.1, STEEL);
    block(P, x, tv - 3.8, 2.1, 4.6, bus, bus + 0.85, CAP);
    shadow(P, x, tv - 3.8, 1.2, 1.2, bus + 1.1);
  }
  for (const z of [tv - 5.2, tv - 2.4]) {
    P.bar([start - 3, bus + 1.25, z], [end + 3, bus + 1.25, z], 0.65, GUN);
  }
  P.top = Math.max(P.top, bus + 1.575);
}

export const WORKS = { shop, house, pump, refinery, tank, yard, grain, vault, power };

// Steel Fortress. Local coordinates are u, v, elevation.
// Angles are radians, measured from +v toward +u.
const STEEL = [111, 121, 133], WALL = [106, 116, 128];
const BASE = [78, 86, 96], CAP = [140, 150, 162];
const GUN = [63, 70, 80], HULL = [75, 80, 88];
const CAMO = [HULL, [107, 90, 72], [58, 63, 71]];
const AMBER = [255, 176, 59], RUST = [181, 98, 58];
const GOLD = [240, 176, 42], YELLOW = [242, 182, 50];
const BLACK = [38, 38, 43], WHITE = [238, 240, 238];
const RED = [216, 51, 42], GLASS = [45, 65, 81];
const BRICK = [168, 90, 58], TAN = [206, 184, 148];
const PAVE = [96, 98, 102], GRAVEL = [133, 124, 108];
const BAG = [[190, 163, 117], [169, 144, 103], [202, 177, 130]];
const METAL = 7, FLAT = 2, LAMP = 9, TRIM = 10;
const PI = Math.PI, TAU = PI * 2, SIGNS = [-1, 1];
const { sin, cos, min, max, round, floor, hypot } = Math;

const tier = l => l >= 10 ? 3 : l >= 7 ? 2 : l >= 4 ? 1 : 0;
const sequence = n => Array.from({ length: n }, (_, i) => i);

function high(P, y) {
  P.top = max(P.top, y * P.hs);
}

function box(P, u, v, y, w, d, h, c, roof = c, style = METAL) {
  P.box(u - w / 2, v - d / 2, u + w / 2, v + d / 2,
    y, y + h, c, style, roof, style === LAMP ? LAMP : FLAT);
}

function shadow(P, u, v, w, d, y) {
  P.mass(u - w / 2, v - d / 2, u + w / 2, v + d / 2, y);
}

// Draw against a nominal lot while preserving the actual lot footprint.
// Site methods continue to use the original builders, tile and shadow sink.
function lot(P, w, d, W, D, ground) {
  const Q = Object.create(P);
  const sx = w / W, sz = d / D, sy = min(sx, sz);
  Q.hs = P.hs * sy;
  Q.p = (u, y, v) => P.p(u * sx, y * sy, v * sz);
  Object.defineProperty(Q, 'top', {
    get: () => P.top,
    set: y => { P.top = max(P.top, y); }
  });
  Q.puff = (u, y, v, size, kind = 0) =>
    P.puff(u * sx, y * sy, v * sz, size * sy, kind);
  Q.pad = (a, b, c, e, col, y = 0.02) =>
    P.pad(a * sx, b * sz, c * sx, e * sz, col, y);
  Q.pad(-W / 2, -D / 2, W / 2, D / 2, ground);
  return Q;
}

function face(P, points, inside, col, style = TRIM) {
  P.face(points.map(q => P.p(...q)), P.p(...inside), col, style);
}

// One outward-facing panel. Its horizontal tangent follows the wall.
function panel(P, u, v, y, w, h, a, col, style = TRIM) {
  const x = cos(a) * w / 2, z = -sin(a) * w / 2;
  const q = [
    [u - x, y, v - z], [u + x, y, v + z],
    [u + x, y + h, v + z], [u - x, y + h, v - z]
  ];
  P.face(q.map(p => P.p(...p)), P.p(u - sin(a), y, v - cos(a)),
    col, style, [[0, 0], [w, 0], [w, h], [0, h]]);
  high(P, y + h);
}

// Flat-topped polygonal drum, optionally tapered. Facets face the axes.
function cyl(P, u, v, y, r, h, col, n = 8, rt = r, roof = col,
  cap = true, style = METAL) {
  const mid = P.p(u, y + h * 0.5, v);
  const ring = (radius, z) => sequence(n).map(i => {
    const a = (i - 0.5) * TAU / n;
    return P.p(u + sin(a) * radius, z, v + cos(a) * radius);
  });
  const A = ring(r, y), B = ring(rt, y + h);
  const span = 2 * r * sin(PI / n);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    P.face([A[i], A[j], B[j], B[i]], mid, col, style,
      [[0, 0], [span, 0], [span, h], [0, h]]);
  }
  if (cap) P.face(B, mid, roof, style === LAMP ? LAMP : FLAT);
  high(P, y + h);
}

// Closed beam with square section, including inclined barrels and muzzles.
function beam(P, A, B, width, col, end = col, style = METAL) {
  const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
  const len = hypot(dx, dy, dz);
  if (len < 0.001) return;
  const flat = hypot(dx, dz), r = width / 2;
  const x = flat ? dz / flat : 1, z = flat ? -dx / flat : 0;
  const U = [x * r, 0, z * r];
  const V = [dy * z * r / len, flat * r / len, -dy * x * r / len];
  const ring = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
    ([i, j]) => p.map((q, k) => q + U[k] * i + V[k] * j)
  );
  const a = ring(A), b = ring(B);
  const mid = A.map((q, i) => (q + B[i]) / 2);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(P, [a[i], a[j], b[j], b[i]], mid, col, style);
  }
  face(P, a, mid, col, style);
  face(P, b, mid, end, style);
  high(P, max(A[1], B[1]) + Math.abs(V[1]));
}

// A rotated rectangular solid with a flat roof.
function obox(P, u, v, y, w, d, h, a, col, roof = col) {
  const X = cos(a), Z = sin(a);
  const q = (i, j, z) => [
    u + i * w * X / 2 + j * d * Z / 2,
    z,
    v - i * w * Z / 2 + j * d * X / 2
  ];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const A = corners.map(([i, j]) => q(i, j, y));
  const B = corners.map(([i, j]) => q(i, j, y + h));
  const mid = [u, y + h / 2, v];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(P, [A[i], A[j], B[j], B[i]], mid, col, METAL);
  }
  face(P, B, mid, roof, FLAT);
  high(P, y + h);
}

function banner(P, u, v, top, h, w, own = P.own) {
  box(P, u, v, top - h, w, 0.55, h, own);
  box(P, u, v + 0.35, top - h * 0.64, w * 0.5, 0.45,
    min(w * 0.68, h * 0.4), GOLD);
  box(P, u, v, top, w + 0.9, 0.85, 0.65, CAP);
}

function flag(P, u, v, y, h, k = 1, own = P.own) {
  box(P, u, v, y, 0.65, 0.65, h, CAP);
  const z = y + h - 0.5;
  const cloth = [
    [u + 0.35, z, v], [u + 4.5 * k, z + 0.35, v + 0.8],
    [u + 8.5 * k, z - 0.6, v - 0.4]
  ];
  for (let i = 0; i < 2; i++) {
    const a = cloth[i], b = cloth[i + 1];
    const q = [a, b, [b[0], b[1] - 4.2 * k, b[2]],
      [a[0], a[1] - 4.2 * k, a[2]]];
    for (const s of SIGNS) face(P, q, [u, z, v + s * 10], own);
  }
  high(P, y + h);
}

function door(P, u, v, y, w, h, own = P.own, roller = false, painted = false) {
  box(P, u, v + 0.35, y, w + 1.6, 0.9, h + 0.9, CAP);
  box(P, u, v + 0.9, y, w, 0.55, h, BLACK);
  if (roller) {
    const n = max(3, floor(h / 1.35));
    for (let i = 0; i < n; i++) {
      panel(P, u, v + 1.36, y + 0.2 + i * h / n,
        w - 0.5, h / n - 0.25, 0,
        painted ? (i % 2 ? own : own.map(c => c * 0.78))
          : (i % 2 ? BASE : STEEL), METAL);
    }
  } else {
    const n = max(3, round(w / 1.5));
    for (let i = 0; i < n; i++) {
      panel(P, u - w / 2 + (i + 0.5) * w / n, v + 1.36,
        y + 0.2, 0.55, h - 0.4, 0, BASE);
    }
  }
  if (painted) hazard(P, u, v + 1.56, y + h - 1.65, w - 0.35, 1.45, 7);
  else panel(P, u, v + 1.56, y + h * 0.64, w - 0.35, 0.85, 0, own);
}

// Stripe sheet on a vertical face. The ends are clipped to the opening.
export function hazard(P, u, v, y, w, h, n = max(3, round(w / 1.65))) {
  panel(P, u, v, y, w, h, 0, BLACK);
  const pitch = w / n, lean = min(pitch * 0.7, h * 0.75);
  const left = u - w / 2, right = u + w / 2;
  for (let i = -1; i < n; i += 2) {
    const x = left + i * pitch;
    let q = [[x, y], [x + pitch, y],
      [x + pitch + lean, y + h], [x + lean, y + h]];
    for (const [edge, s] of [[left, 1], [right, -1]]) {
      const out = [];
      for (let j = 0; j < q.length; j++) {
        const a = q[j], b = q[(j + 1) % q.length];
        const ia = (a[0] - edge) * s >= 0;
        const ib = (b[0] - edge) * s >= 0;
        if (ia) out.push(a);
        if (ia !== ib) {
          const t = (edge - a[0]) / (b[0] - a[0]);
          out.push([edge, a[1] + t * (b[1] - a[1])]);
        }
      }
      q = out;
    }
    const clean = q.filter((p, j) => {
      const b = q[(j + 1) % q.length];
      return hypot(p[0] - b[0], p[1] - b[1]) > 0.001;
    });
    if (clean.length >= 3) {
      face(P, clean.map(([x, z]) => [x, z, v + 0.17]),
        [u, y, v - 1], YELLOW);
    }
  }
}

// A row of recessed, luminous firing ports on a wall facing angle a.
export function slits(P, u, v, y, length, a = 0,
  n = max(1, round(length / 6.4)), size = 2.8, h = 1.35) {
  const dx = cos(a), dz = -sin(a), nx = sin(a), nz = cos(a);
  const w = min(size, length / n * 0.75);
  for (let i = 0; i < n; i++) {
    const q = ((i + 0.5) / n - 0.5) * length;
    const x = u + dx * q, z = v + dz * q;
    panel(P, x + nx * 0.18, z + nz * 0.18, y - 0.35,
      w + 0.9, h + 0.7, a, BLACK);
    panel(P, x + nx * 0.36, z + nz * 0.36, y, w, h, a, AMBER, LAMP);
  }
}

export function merlons(P, u, v, y, w, d, col = STEEL,
  pitch = 5, h = 2.2, t = 1.7) {
  const nx = max(1, round(w / pitch));
  const nz = max(1, round((d - 2 * t) / pitch));
  for (const s of SIGNS) {
    for (let i = 0; i < nx; i++) {
      box(P, u + ((i + 0.5) / nx - 0.5) * w,
        v + s * (d - t) / 2, y, min(3.2, w / nx * 0.62), t, h, col, CAP);
    }
    if (d > 2 * t + 2) {
      for (let i = 0; i < nz; i++) {
        box(P, u + s * (w - t) / 2,
          v + ((i + 0.5) / nz - 0.5) * (d - 2 * t),
          y, t, min(3.2, (d - 2 * t) / nz * 0.62), h, col, CAP);
      }
    }
  }
}

function roundMerlons(P, u, v, y, r, n = 8, h = 2.1) {
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * TAU / n;
    obox(P, u + sin(a) * r, v + cos(a) * r, y,
      min(3.1, TAU * r / n * 0.58), 1.7, h, a, STEEL, CAP);
  }
}

// Height h includes the cap. The return value is the usable roof elevation.
export function block(P, u, v, y, w, d, h, options = {}) {
  const {
    color = STEEL, battlements = true, buttresses = true,
    ports = true, rows = max(1, floor(h / 5.3)), rust = true,
    band = false, pitch = 5.5
  } = options;
  const cap = min(1.35, h * 0.17), foot = min(1.6, h * 0.22);
  const roof = y + h;
  box(P, u, v, y, w + 1.35, d + 1.35, foot, BASE);
  box(P, u, v, y + foot, w, d, h - foot - cap, color, BASE);
  box(P, u, v, roof - cap, w + 1.6, d + 1.6, cap, CAP, BASE);
  shadow(P, u, v, w, d, roof);

  for (let i = 1; i < rows; i++) {
    const z = y + foot + (h - foot - cap) * i / rows;
    box(P, u, v, z - 0.27, w + 0.44, d + 0.44, 0.54, GUN);
  }
  if (band) {
    box(P, u, v, roof - cap - 1.35, w + 0.8, d + 0.8, 1.15, P.own);
  }

  for (let side = 0; side < 4; side++) {
    const a = side * PI / 2, length = side % 2 ? d : w;
    const depth = side % 2 ? w : d;
    const x = u + sin(a) * depth / 2, z = v + cos(a) * depth / 2;
    const n = max(1, round(length / 7.4));
    if (ports) {
      const room = h - foot - cap - (band ? 1.4 : 0);
      for (let j = 0; j < rows; j++) {
        const ph = min(1.65, max(0.85, room / rows * 0.38));
        const py = y + foot + (j + 0.5) * room / rows - ph / 2;
        slits(P, x, z, py, length, a, n, 3.2, ph);
      }
    }
    if (buttresses && side < 2) {
      for (let j = 0; j <= n; j++) {
        const q = (j / n - 0.5) * (length - 1.5);
        const bx = x + cos(a) * q + sin(a) * 0.48;
        const bv = z - sin(a) * q + cos(a) * 0.48;
        box(P, bx, bv, y + foot, 1.35, 1.35, h - cap - foot,
          j % 3 === 1 ? BASE : WALL, CAP);
        for (const ry of [y + foot + 0.4, roof - cap - 1.05]) {
          panel(P, bx + sin(a) * 0.85, bv + cos(a) * 0.85,
            ry, 0.55, 0.55, a, CAP);
        }
      }
    }
    if (rust && side < 2 && h >= 6) {
      for (let j = 1; j < n; j += 3) {
        const q = ((j + 0.5) / n - 0.5) * length;
        panel(P, x + cos(a) * q + sin(a) * 0.2,
          z - sin(a) * q + cos(a) * 0.2, y + 0.35,
          min(4.5, length / n * 0.68), 1.0, a, RUST, METAL);
      }
    }
  }
  if (battlements) merlons(P, u, v, roof, w + 1.6, d + 1.6, STEEL, pitch);
  return roof;
}

// Gun mount with a rotating-looking mantlet, sleeve and dark muzzle.
export function turret(P, u, v, y, a = 0, k = 1, twin = true,
  elevation = 0.23, color = GUN) {
  const f = sin(a), g = cos(a);
  const point = (side, forward, z) => [
    u + (side * g + forward * f) * k,
    y + z * k,
    v + (forward * g - side * f) * k
  ];
  cyl(P, u, v, y, 3.65 * k, 1.05 * k, BLACK, 8, 3.5 * k, BASE);
  cyl(P, u, v, y + 1.05 * k, 3.1 * k, 2.65 * k,
    color, 8, 2.6 * k, HULL);
  const m = point(0, 1.65, 1.4);
  obox(P, m[0], m[2], m[1], 4.35 * k, 2.55 * k, 2.05 * k, a, BASE, STEEL);
  const rear = point(0, -2.35, 1.45);
  obox(P, rear[0], rear[2], rear[1], 3.2 * k, 1.8 * k,
    1.85 * k, a, BLACK, GUN);
  const hatch = point(-0.4, -0.5, 3.7);
  obox(P, hatch[0], hatch[2], hatch[1], 2.1 * k, 1.8 * k,
    0.55 * k, a, BASE, CAP);

  for (const s of twin ? [-1.03, 1.03] : [0]) {
    const pos = t => point(s, 2.2 + t * cos(elevation), 2.45 + t * sin(elevation));
    beam(P, pos(0), pos(8.5), max(1, 0.9 * k), GUN);
    beam(P, pos(0.2), pos(2.4), max(1.25, 1.35 * k), BASE);
    beam(P, pos(7.1), pos(8.8), max(1.3, 1.32 * k), BLACK, GUN);
  }
  shadow(P, u, v, 5.6 * k, 5.6 * k, y + 4.25 * k);
  return y + 4.25 * k;
}

export function drum(P, u, v, y, r, h, options = {}) {
  const {
    own = P.own, gun = null, scale = 1, twin = true,
    band = true, battlements = true, color = STEEL,
    rows = max(1, floor((h - 2) / 4.6))
  } = options;
  const roof = y + h, n = 8;
  const foot = min(1.9, h * 0.22);
  cyl(P, u, v, y, r + 0.95, foot, BASE, n, r + 0.2, BASE);
  cyl(P, u, v, y + foot, r, h - foot - 1.3, color, n, r * 0.96, BASE);
  cyl(P, u, v, roof - 1.3, r + 0.15, 1.3, CAP, n, r + 0.9, BASE);
  if (band) {
    cyl(P, u, v, roof - 2.8, r + 0.14, 1.15, own, n, r + 0.14, own, false);
  }
  const room = h - foot - (band ? 3.15 : 1.65);
  for (let j = 0; j < rows; j++) {
    const py = y + foot + room * (j + 0.5) / rows;
    const ph = min(1.85, max(0.9, room / rows * 0.46));
    const radius = r * (1 - 0.04 * (py - y - foot) / (h - foot - 1.3))
      * cos(PI / n);
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n;
      slits(P, u + sin(a) * radius, v + cos(a) * radius,
        py - ph / 2, r * 0.76, a, 1, min(3.5, r * 0.52), ph);
    }
  }
  if (battlements) roundMerlons(P, u, v, roof, r - 0.1, r > 8 ? 12 : 8);
  shadow(P, u, v, r * 1.7, r * 1.7, roof);
  if (gun !== null) turret(P, u, v, roof, gun, scale, twin);
  return roof;
}

export function tank(P, u, v, y = 0, a = 0, k = 1, color = HULL) {
  const at = (x, z, h) => [
    u + (x * cos(a) + z * sin(a)) * k,
    y + h * k,
    v + (z * cos(a) - x * sin(a)) * k
  ];
  function part(x, z, h, w, d, t, c, roof = c) {
    const p = at(x, z, h);
    obox(P, p[0], p[2], p[1], w * k, d * k, t * k, a, c, roof);
  }
  for (const s of SIGNS) {
    part(s * 2.25, 0, 0.08, 1.35, 9.2, 1.65, BLACK, GUN);
    part(s * 2.25, 0, 1.73, 1.55, 9.5, 0.55, CAMO[2], BASE);
  }
  part(0, 0, 0.65, 3.55, 8.8, 1.95, color, BASE);
  part(0, 3.5, 2.6, 3.2, 1.65, 0.6, CAMO[1]);
  part(0, -3.2, 2.6, 3.0, 1.9, 0.55, GUN);
  const p = at(0, -0.45, 2.6);
  cyl(P, p[0], p[2], p[1], 2.4 * k, 1.65 * k,
    color, 8, 1.85 * k, HULL);
  part(0, -2.0, 2.9, 2.35, 1.55, 1.15, CAMO[2]);
  part(-0.55, -0.6, 4.25, 1.35, 1.4, 0.5, BASE, CAP);
  beam(P, at(0, 1.1, 3.45), at(0, 7.6, 4.05), max(1, k), GUN);
  beam(P, at(0, 6.5, 3.95), at(0, 7.85, 4.08), 1.35 * k, BLACK);
  shadow(P, u, v, (5.8 * Math.abs(cos(a)) + 9 * Math.abs(sin(a))) * k,
    (9 * Math.abs(cos(a)) + 5.8 * Math.abs(sin(a))) * k, y + 4.75 * k);
}

export function sandbags(P, points, rows = 2, y = 0, size = 2.8) {
  for (let j = 1; j < points.length; j++) {
    const [x, z] = points[j - 1], [X, Z] = points[j];
    const dx = X - x, dz = Z - z, len = hypot(dx, dz);
    if (len < 0.5) continue;
    const n = max(1, round(len / size)), a = Math.atan2(-dz, dx);
    for (let row = 0; row < rows; row++) {
      const shift = row % 2 && n > 1 ? 1 : 0;
      for (let i = 0; i < n - shift; i++) {
        const t = (i + 0.5 + shift * 0.5) / n;
        obox(P, x + dx * t, z + dz * t, y + row * 0.9,
          max(0.45, len / n - 0.18), 1.55 - row * 0.1, 0.9,
          a, BAG[(i + 2 * row + j) % 3]);
      }
    }
  }
}

function bagRing(P, u, v, r, rows = 2, gap = 1, a = PI) {
  const n = max(8, round((TAU - gap) * r / 3.2));
  for (let row = 0; row < rows; row++) {
    const count = n - row % 2;
    for (let i = 0; i < count; i++) {
      const t = a + gap / 2 + (i + 0.5 + (row % 2) / 2) * (TAU - gap) / n;
      obox(P, u + sin(t) * r, v + cos(t) * r, row * 0.9,
        2 * r * sin((TAU - gap) / (2 * n)) - 0.12,
        1.65 - row * 0.1, 0.9, t, BAG[(i + row) % 3]);
    }
  }
}

// Wall sections use a shared cross-section and open-bottom battlements.
// Only the two ends of the run need end faces.
export function wallRun(P, L, l, own = P.own) {
  if (!(L > 0)) return;
  const t = (max(1, min(10, l)) - 1) / 9;
  const H = 5 + 5 * t, r = (3.2 + 1.3 * t) / 2;
  const x0 = -L / 2, x1 = L / 2;
  const foot = 0.95 + 0.3 * t, cap = 0.8 + 0.3 * t;
  // Tiny map edges cannot amortize the stepped profile and its end caps.
  if (L < 10) {
    obox(P, 0, 0, 0, L, 2 * r, H, 0, WALL, CAP);
    shadow(P, 0, 0, L, 2 * r, H);
    return;
  }
  const body = r - 0.37;
  const profile = [
    [-r, 0], [-r, foot], [-body, foot], [-body, H - cap],
    [-r, H - cap], [-r, H], [r, H], [r, H - cap],
    [body, H - cap], [body, foot], [r, foot], [r, 0]
  ];
  const colors = [BASE, BASE, WALL, GUN, CAP, CAP, CAP, GUN, WALL, BASE, BASE];
  for (let i = 0; i < profile.length - 1; i++) {
    const [v0, y0] = profile[i], [v1, y1] = profile[i + 1];
    const midV = (v0 + v1) / 2, midY = (y0 + y1) / 2;
    const du = v1 - v0, dy = y1 - y0;
    const q = [[x0, y0, v0], [x1, y0, v0], [x1, y1, v1], [x0, y1, v1]];
    P.face(q.map(p => P.p(...p)), P.p(0, midY - du, midV + dy),
      colors[i], i === 5 ? FLAT : METAL,
      [[0, 0], [L, 0], [L, hypot(du, dy)], [0, hypot(du, dy)]]);
  }
  for (const x of [x0, x1]) {
    for (const [v, a, b, c] of [
      [r, 0, foot, BASE], [body, foot, H - cap, WALL], [r, H - cap, H, CAP]
    ]) {
      face(P, [[x, a, -v], [x, a, v], [x, b, v], [x, b, -v]],
        [0, H / 2, 0], c, METAL);
    }
  }
  high(P, H);
  shadow(P, 0, 0, L, 2 * r, H);

  // At most eight triangles per metre including wall shadows for runs > 3 m.
  const count = l >= 3 ? floor(L / 44) : 0;
  const forts = sequence(count).map(i => x0 + L * (i + 0.5) / count);
  const clear = (x, margin) => {
    if (!count) return true;
    const i = max(0, min(count - 1, floor((x - x0) * count / L)));
    return Math.abs(forts[i] - x) > margin;
  };
  const n = max(1, floor(L / 4.8)), spacing = L / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * spacing;
    const w = min(3.1, spacing * 0.63);
    if (!clear(x, 4.55 + w / 2)) continue;
    obox(P, x, 0, H, w, 2 * r - 0.42, 2 + t * 0.6, 0, WALL, CAP);
  }

  const bays = max(1, floor(L / 8.2)), b = L / bays;
  for (let i = 0; i < bays; i++) {
    const x = x0 + (i + 0.5) * b;
    if (!clear(x, 7.3)) continue;
    const py = foot + (H - cap - foot) * 0.45;
    const ph = min(1.55, (H - cap - foot) * 0.42);
    for (const s of SIGNS) {
      const a = s > 0 ? 0 : PI;
      if (i % 4 === 1) {
        panel(P, x, s * (body + 0.17), foot + 0.15,
          min(5.5, b * 0.76), H - cap - foot - 0.3, a, RUST, METAL);
      }
      panel(P, x, s * (body + 0.36), py - 0.24,
        min(3.8, b * 0.83), ph + 0.48, a, BLACK);
      panel(P, x, s * (body + 0.54), py,
        min(2.9, b * 0.7), ph, a, AMBER, LAMP);
    }
    if (i % 2 === 1 && clear(x - b / 2, 5.3)) {
      obox(P, x - b / 2, 0, 0, 1.5, 2 * r + 1.1,
        H - cap - 0.18, 0, BASE, STEEL);
    }
  }

  for (const x of forts) {
    const h = H + 3.3;
    box(P, x, 0, 0, 8.5, 8.5, 1.4, BASE);
    box(P, x, 0, 1.4, 7.7, 7.7, h - 3.7, STEEL);
    box(P, x, 0, h - 2.3, 8.1, 8.1, 1.2, own);
    box(P, x, 0, h - 1.1, 9, 9, 1.1, CAP, BASE);
    for (const s of SIGNS) {
      slits(P, x, s * 3.85, h - 4.9, 7, s > 0 ? 0 : PI, 1, 3.2, 1.4);
    }
    for (const i of SIGNS) for (const j of SIGNS) {
      obox(P, x + 3.25 * i, 3.25 * j, h, 2.1, 2.1, 1.8, 0, STEEL, CAP);
    }
    shadow(P, x, 0, 8, 8, h);
    // Compact four-sided mount keeps long runs inexpensive.
    obox(P, x, 0, h, 4.9, 4.5, 1, 0, BLACK, BASE);
    obox(P, x, 0, h + 1, 4.1, 3.8, 2, 0, GUN, HULL);
    beam(P, [x, h + 2, 1.2], [x, h + 3.4, 7.1], 1.15, GUN, BLACK);
    if (l === 10) {
      beam(P, [x + 1.5, h + 2, 1.2], [x + 1.5, h + 3.4, 7.1],
        1.05, GUN, BLACK);
    }
    shadow(P, x, 0, 4.1, 3.8, h + 3);
  }
}

export function gateHouse(P, L, own = P.own) {
  const half = L / 2, r = 5.5, offset = half + r + 1.05;
  for (const s of SIGNS) {
    const x = s * offset;
    drum(P, x, 0, 0, r, 14, {
      own, gun: s * 0.12, scale: 0.98, twin: true, rows: 2
    });
    banner(P, x, 5.9, 10.7, 6.5, 3.3, own);
  }
  const span = L + 5.2;
  box(P, 0, 0, 9.65, span, 5.7, 2.75, WALL, BASE);
  box(P, 0, 0, 12.4, span + 0.6, 6.3, 1.05, CAP, BASE);
  shadow(P, 0, 0, span, 5.7, 13.45);
  const n = max(2, round((L + 1.5) / 4.3));
  for (const s of SIGNS) {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (L + 1.5);
      box(P, x, s * 2.25, 13.45, min(2.8, (L + 1.5) / n * 0.66),
        1.65, 2.05, STEEL, CAP);
    }
  }
  hazard(P, 0, 3.05, 9.95, L + 1.2, 1.65);
  const teeth = max(2, floor(L / 1.7));
  for (let i = 0; i < teeth; i++) {
    const x = -half + L * (i + 0.5) / teeth;
    const w = min(0.95, L / teeth * 0.58);
    box(P, x, 0, 8.65, w, 1.05, 1, GUN);
    const tip = [x, 8.1, 0], mid = [x, 8.48, 0];
    const q = [[x - w / 2, 8.65, -0.52], [x + w / 2, 8.65, -0.52],
      [x + w / 2, 8.65, 0.52], [x - w / 2, 8.65, 0.52]];
    for (let j = 0; j < 4; j++) {
      face(P, [q[j], q[(j + 1) % 4], tip], mid, GUN);
    }
  }
}

export function cornerFort(P, l, own = P.own) {
  const t = tier(l), r = 8.9 + t * 0.42, h = 11 + (l - 1) * 4 / 9;
  drum(P, 0, 0, 0, r, h, { own, rows: t >= 2 ? 2 : 1 });
  cyl(P, 0, 0, h, 5.35, 1.45, BASE, 10, 4.85, GUN);
  turret(P, 0, 0, h + 1.45, 0, 1.38 + 0.12 * t, true, 0.28);
  if (t >= 1) flag(P, -5.2, -4.5, h, 8.5 + t, 0.78, own);
  if (t === 3) {
    for (const s of SIGNS) {
      obox(P, s * 6.1, -1, h, 2.1, 3.7, 2.5, 0, BASE, CAP);
      panel(P, s * 6.1, 1.04, h + 1, 1.8, 1.1, 0, AMBER, LAMP);
    }
  }
}

function derrick(P, u, v, y, h, r) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const point = (i, j) => {
    const q = j / 5, a = r * (1 - 0.8 * q);
    return [u + corners[i][0] * a, y + q * h, v + corners[i][1] * a];
  };
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    beam(P, point(i, 0), point(i, 5), 1.15, GOLD);
    for (let j = 0; j < 5; j++) {
      P.bar(point(i, j), point(next, j + 1), 0.65, GOLD);
      P.bar(point(i, j + 1), point(next, j + 1), 0.75, GOLD);
    }
  }
  box(P, u, v, y + h, 3.9, 3.9, 1.25, GOLD);
  shadow(P, u, v, r * 1.5, r * 1.5, y + h + 1.25);
  flag(P, u, v, y + h + 1.25, 10, 1.15);
}

function flare(P, u, v, y, h) {
  cyl(P, u, v, y, 1.8, h, GUN, 8, 1.25, BASE);
  for (const q of [0.35, 0.7]) {
    cyl(P, u, v, y + h * q, 1.85, 1.6, RUST, 8);
  }
  cyl(P, u, v, y + h, 2.25, 1.5, BLACK, 8, 2.55, AMBER);
  cyl(P, u, v, y + h + 1.5, 1.45, 1.1, AMBER, 8, 1.1, AMBER, true, LAMP);
  P.puff(u, y + h + 2.65, v, 2.7, 1);
  shadow(P, u, v, 3, 3, y + h + 2.6);
}

function hq(site, l, w, d) {
  const P = lot(site, w, d, 95, 95, PAVE), t = tier(l);
  const step = (l - 1) % 3;
  P.pad(-44, 24, 44, 45, BASE, 0.03);
  for (const s of SIGNS) {
    P.pad(s * 7 - 0.35, 25, s * 7 + 0.35, 45, CAP, 0.04);
  }

  if (!t) {
    const h = 12 + step * 2;
    const roof = block(P, 0, -5, 0, 37, 28, h);
    const upper = block(P, 0, -8, roof, 22, 16, 8 + step, {
      buttresses: false, band: true
    });
    for (const s of SIGNS) {
      drum(P, 21 * s, 5, 0, 6.5, h + 4, {
        gun: s * 0.16, scale: 1.05, twin: l >= 3
      });
      banner(P, 10.5 * s, 10.65, h - 2, 7, 3.7);
    }
    door(P, 0, 9.8, 0, 8.5, 7.6);
    flag(P, -2, -8, upper, 12, 1.1);
    tank(P, -15, 30, 0, 0.12, 1.1);
    if (l >= 2) tank(P, 15, 30, 0, -0.12, 1.1);
    sandbags(P, [[-36, 34], [-26, 34]], 2);
    sandbags(P, [[26, 34], [36, 34]], 2);
    return;
  }

  const full = t >= 2, elite = t === 3;
  const a = [0, 29, 34, 36][t], b = [0, 19, 23, 24][t];
  const center = -7;
  const lowerH = [0, 11, 14, 17][t] + step * 0.7;
  const lower = block(P, 0, center, 0, a * 2 - 3, b * 2 - 3, lowerH, {
    pitch: 5.8, rows: 2
  });

  for (const s of SIGNS) {
    for (const f of SIGNS) {
      const h = lowerH + (f > 0 ? 7 : 12) + t * 1.5;
      drum(P, s * a, center + f * b, 0, full ? 7.7 : 6.6, h, {
        gun: s * (f > 0 ? 0.2 : 0.55),
        scale: full ? 1.25 : 1.05, twin: full, rows: full ? 4 : 3
      });
    }
  }

  const keepW = elite ? 29 : full ? 26 : 23;
  const keepD = elite ? 25 : full ? 22 : 19;
  const keepH = [0, 17, 26, 34][t] + step * 1.6;
  const ky = -10;
  const top = block(P, 0, ky, lower, keepW, keepD, keepH, {
    band: true, rows: full ? 4 : 3, pitch: 5.3
  });

  for (const s of SIGNS) {
    const x = s * (full ? 23 : 20.5);
    const sh = [0, 9, 14, 19][t] + step;
    const sw = full ? 15 : 12;
    const sideTop = block(P, x, -7, lower, sw, 16, sh, {
      rows: full ? 2 : 1, buttresses: false, pitch: 5.5
    });
    turret(P, x, -7, sideTop, s * 0.18, full ? 1.22 : 0.98, full);
    banner(P, x, 2.1, sideTop - 1.7, sh * 0.66, 4.1);

    if (full) {
      for (const f of SIGNS) {
        const z = lower + keepH * 0.42;
        drum(P, s * keepW / 2, ky + f * keepD / 2, z, 3.65,
          top - z + 3.5, {
            band: false, rows: elite ? 4 : 3, battlements: true
          });
      }
      flare(P, s * (elite ? 25 : 22.5), -21.5, lower,
        (elite ? 29 : 23) + (s < 0 ? 3 : 0));
    }
    banner(P, s * keepW * 0.25, ky + keepD / 2 + 1.65,
      lower + keepH * 0.85, keepH * 0.59, full ? 4.6 : 3.5);
  }

  const front = ky + keepD / 2;
  box(P, 0, front + 1.35, lower + keepH * 0.5, 6.4, 1.1, 6.4, GOLD);
  box(P, 0, front + 2.1, lower + keepH * 0.5 + 0.85,
    4.7, 0.55, 4.7, P.own);
  for (const s of SIGNS) {
    for (let i = 0; i < (full ? 2 : 1); i++) {
      panel(P, s * 1.85, front + 1.65, lower + 2.1 + i * 4.1,
        2.25, 2.6, 0, AMBER, LAMP);
    }
  }

  if (full) {
    cyl(P, 0, ky, top, 8.3, 1.7, GUN, 8, 7.8, BASE);
    derrick(P, 0, ky, top + 1.7, elite ? 24 : 19, elite ? 6.7 : 5.8);
  } else {
    flag(P, -2, ky, top, 13.5, 1.2);
  }

  const gateV = center + b - 0.4;
  const gateH = lowerH + 4.5;
  block(P, 0, gateV, 0, 19, 7.5, gateH, {
    ports: false, buttresses: false, rust: false, pitch: 5
  });
  door(P, 0, gateV + 4.5, 0, 9.5, 8.2);
  box(P, 0, gateV + 5.1, 9.6, 8.5, 0.75, 1.8, GOLD);
  for (const s of SIGNS) {
    drum(P, s * 11, gateV + 1.5, 0, 4.2, gateH + 2, {
      gun: full ? s * 0.08 : null, scale: 0.82,
      twin: elite, rows: 2
    });
    tank(P, s * 18, 34, 0, s * 0.08, 1.12);
    if (full) tank(P, s * 30, 34, 0, s * 0.18, 1.12);
    sandbags(P, [[s * 10, 30], [s * 10, 41]], 2);
    flag(P, s * 41, 35, 0, 15 + t, 0.7);
  }
  if (elite) {
    for (const s of SIGNS) {
      turret(P, s * 22, 9, lower, s * 0.35, 1.05, true);
    }
  }
}

function cannon(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, GRAVEL), t = tier(l);
  const r = 10.8 + t * 1.15, h = 6.6 + l * 0.65;
  drum(P, 0, -1, 0, r, h, { rows: t >= 2 ? 2 : 1 });
  const base = h + (t >= 2 ? 1.8 : 0);
  if (t >= 2) cyl(P, 0, -1, h, 7.5, 1.8, BASE, 10, 6.4, GUN);
  turret(P, 0, -1, base, -0.17, 1.38 + t * 0.16, t > 0, 0.3);
  bagRing(P, 0, -1, r + 3.7, t >= 2 ? 2 : 1, 1.2, 0);
  for (let i = 0; i <= t; i++) {
    box(P, 17.8, 5 + i * 3.5, 0, 4, 2.7, 2.1, CAMO[i % 3], BASE);
  }
  if (t === 3) {
    for (const s of SIGNS) {
      turret(P, s * 8.6, -6.5, h, s * 0.35, 0.83, false);
    }
  }
}

function tower(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, GRAVEL), t = tier(l);
  const h = 20 + l * 2.45, a = 5.3 + t * 0.6;
  const armoured = t >= 2;
  const baseW = armoured ? 32 + t : 21 + t * 2;
  const baseD = armoured ? 25 : 20 + t * 2;
  const foot = block(P, 0, 0, 0, baseW, baseD, 7 + t, {
    battlements: false, rows: 1, band: armoured,
    color: armoured ? HULL : STEEL
  });
  door(P, 0, baseD / 2, 0, 5.2, 5.3);
  if (armoured) {
    for (const i of SIGNS) for (const j of SIGNS) {
      drum(P, i * (baseW / 2 - 1.8), j * 10.2, 0, 4.7, foot + 2.4, {
        rows: 1, color: WALL
      });
    }
  }
  const shaftH = h - foot;
  box(P, 0, 0, foot, a * 2, a * 2, shaftH, WALL, BASE);
  shadow(P, 0, 0, 2 * a, 2 * a, h);
  for (const i of SIGNS) for (const j of SIGNS) {
    box(P, i * a, j * a, foot, 1.6, 1.6, shaftH, BASE, CAP);
  }
  const n = 2 + t;
  for (let i = 0; i < n; i++) {
    const y = foot + (i + 0.5) * shaftH / n;
    box(P, 0, 0, y - 1.1, a * 2 + 0.65, a * 2 + 0.65, 0.65, GUN);
    for (let j = 0; j < 4; j++) {
      const q = j * PI / 2;
      slits(P, sin(q) * a, cos(q) * a, y, a * 1.7, q, 1, 3.8, 1.65);
    }
  }
  if (t >= 1) {
    const deck = foot + shaftH * 0.42;
    const span = 30 + t * 1.5;
    box(P, 0, 0, deck - 2.3, span - 2, 15, 1.4, GUN, BASE);
    box(P, 0, 0, deck - 0.9, span, 16.5, 0.9, CAP, BASE);
    for (const s of SIGNS) {
      const x = s * (span / 2 - 4.5);
      turret(P, x, 1.8, deck, s * 0.28, 0.94 + t * 0.06, t >= 2);
      box(P, s * (span / 2 - 0.8), 0, deck, 1.6, 14, 1.65, WALL, CAP);
    }
    shadow(P, 0, 0, span, 16.5, deck);
  }
  banner(P, 0, a + 1.1, h - 2, min(11, shaftH * 0.55), 4.4);
  box(P, 0, 0, h, a * 2 + 6, a * 2 + 6, 1.6, BASE, CAP);
  const roof = block(P, 0, 0, h + 1.6, a * 2 + 4, a * 2 + 4, 7.8, {
    band: true, buttresses: false, rows: 1, rust: false
  });
  turret(P, 0, 0, roof, 0, 1.02 + t * 0.17, t >= 1, 0.27);
  for (const s of SIGNS) {
    const x = s * (a + 2.3);
    box(P, x, a + 2.5, h + 2.5, 3.8, 3, 3.6, GUN, CAP);
    box(P, x, a + 4.15, h + 3.05, 3.05, 0.55, 2.5, WHITE, WHITE, LAMP);
    if (t >= 2) {
      box(P, x, -a - 2.5, h + 2.5, 3.8, 3, 3.6, GUN, CAP);
      box(P, x, -a - 4.15, h + 3.05, 3.05, 0.55, 2.5, AMBER, AMBER, LAMP);
    }
  }
  if (t === 3) {
    for (const s of SIGNS) turret(P, s * (baseW / 2 - 1.8), 10.2,
      foot + 2.4, s * 0.3, 0.88, false);
  }
  sandbags(P, [[-18, 17], [-7, 17]], 2);
  sandbags(P, [[7, 17], [18, 17]], 2);
}

// A rocket is a cylinder in a tilted local frame with a closed conical nose.
function rocket(P, u, v, y, len, radius, angle) {
  const c = cos(angle), s = sin(angle), n = 8;
  const point = (t, i, r) => {
    const a = i * TAU / n;
    return [u + cos(a) * r, y + t * s - sin(a) * c * r,
      v + t * c + sin(a) * s * r];
  };
  const middle = point(len * 0.5, 0, 0);
  const body = len * 0.8;
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    face(P, [point(0, i, radius), point(0, j, radius),
      point(body, j, radius), point(body, i, radius)], middle, [255, 255, 255], TRIM);
    face(P, [point(body, i, radius), point(body, j, radius),
      point(len, 0, 0)], point(body, 0, 0), RED, METAL);
  }
  face(P, sequence(n).map(i => point(0, i, radius)), middle, GUN);
  beam(P, point(-0.7, 0, 0), point(1.6, 0, 0), radius * 2.5, GUN);
  high(P, max(y + len * s, y + body * s + radius * c));
}

function coil(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, PAVE), t = tier(l);
  const len = 15 + l * 0.8, angle = 1.04 + t * 0.045;
  const racks = t === 0 ? [0] : [-10.2, 10.2];
  const count = [3, 4, 6, 6][t];
  const radius = 1.12, pitch = 2.9;
  const tail = -3.2, y = 6.4 + t * 0.4;
  for (const x of racks) {
    const r = t === 0 ? 8.7 : 7.8;
    cyl(P, x, 0, 0, r, 1.6, BASE, 8, r - 0.4, GUN);
    box(P, x, -1, 1.6, 11.6, 7, 3.4, GUN, STEEL);
    for (const s of SIGNS) {
      box(P, x + s * 5, 0, 2.6, 1.8, 6, 4, BASE, CAP);
      beam(P, [x + s * 4, 4, -4.5], [x + s * 4, y - 0.6, tail - 1.5],
        1.5, BASE);
    }
    const rackW = (count - 1) * pitch + 2.8;
    box(P, x, tail - 1.1, y - 1.45, rackW, 2.4, 1.2, GUN, BASE);
    for (let i = 0; i < count; i++) {
      const u = x + (i - (count - 1) / 2) * pitch;
      // Keep the rails behind the white bodies, clear of the +v view.
      const rail = t => [u, y + t * sin(angle) + 1.55 * cos(angle),
        tail + t * cos(angle) - 1.55 * sin(angle)];
      beam(P, rail(-0.9), rail(len * 0.58), 1.1, GUN);
      rocket(P, u, tail, y, len, radius, angle);
    }
    shadow(P, x, 0, max(13, rackW), 12, y + len * sin(angle));
  }
  const h = 5.7 + t * 1.1;
  block(P, 0, -15.8, 0, 25 + t * 2, 8.5, h, {
    battlements: false, buttresses: false, rows: 1, band: true
  });
  if (t >= 2) turret(P, -8, -15.8, h, -0.38, 0.85, t === 3);
  box(P, 0, 18.5, 0, 37, 1.8, 1.65, BASE, CAP);
  hazard(P, 0, 19.6, 0.25, 36, 1.15);
}

function gable(P, u, v, y, w, d, rise, roof, wall) {
  const mid = [u, y - 1, v];
  for (const s of SIGNS) {
    const z = v + s * (d / 2 + 0.65);
    const q = [[u - w / 2 - 0.65, y, z], [u + w / 2 + 0.65, y, z],
      [u + w / 2 + 0.65, y + rise, v], [u - w / 2 - 0.65, y + rise, v]];
    P.face(q.map(p => P.p(...p)), P.p(...mid), roof, 1,
      [[0, 0], [w, 0], [w, d / 2], [0, d / 2]]);
    const x = u + s * w / 2;
    face(P, [[x, y, v - d / 2], [x, y, v + d / 2],
      [x, y + rise, v]], mid, wall, METAL);
  }
  box(P, u, v, y + rise - 0.2, w + 1.5, 0.85, 0.65, BASE, CAP);
  high(P, y + rise + 0.45);
}

function barracks(site, l, w, d) {
  const P = lot(site, w, d, 95, 45, GRAVEL), t = tier(l);
  const h = 5.7 + l * 0.58;
  P.pad(-44, 7.5, 44, 21, PAVE, 0.03);
  const hutW = 62 + t * 4;
  for (const [j, v] of [-14.6, 0].entries()) {
    const y = h + (j === 0 && t >= 2 ? 2.5 : 0);
    block(P, -3, v, 0, hutW, 10.5, y, {
      battlements: false, buttresses: false, rows: t >= 2 ? 2 : 1,
      rust: false, color: j ? WALL : STEEL
    });
    gable(P, -3, v, y, hutW + 1.6, 12.1, 3.7 + t * 0.4,
      j ? GUN : HULL, STEEL);
    shadow(P, -3, v, hutW, 10.5, y + 4 + t * 0.4);
    for (const s of SIGNS) {
      door(P, -3 + s * hutW * 0.245, v + 5.35, 0, 4.3, 4.6);
      box(P, -3 + s * hutW * 0.34, v - 2, y + 2.2,
        2.2, 2.2, 3.2, BASE, CAP);
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = -37 + i * 4.3;
    P.pad(x - 0.25, 10, x + 0.25, 19.5, CAP, 0.04);
    for (let j = 0; j < 2; j++) {
      box(P, x + 1.65, 12 + j * 4, 0, 1.35, 1.25, 1.8, CAMO[(i + j) % 3]);
      box(P, x + 1.65, 12 + j * 4, 1.8, 1.05, 1.05, 0.85, TAN, GUN);
    }
  }
  tank(P, 13, 14, 0, 0, 0.95);
  if (t >= 1) tank(P, 26, 14, 0, 0, 0.95);
  flag(P, 36, 14, 0, 15 + t * 3, 0.85);
  if (t >= 2) {
    drum(P, 38.5, -12, 0, 5.2, 12 + t * 2, {
      gun: 0.15, scale: 0.9, twin: t === 3, rows: 2
    });
  }
  if (t === 3) turret(P, 38.5, 0.6, 0, 0.15, 0.95, true);
}

function truck(P, u, v, k = 1, color = HULL) {
  const b = (x, z, y, w, d, h, c, roof = c) =>
    box(P, u + x * k, v + z * k, y * k, w * k, d * k, h * k, c, roof);
  b(0, 0, 0.8, 4.3, 11.8, 1.15, BLACK);
  for (const x of SIGNS) {
    for (const z of [-3.9, -1.3, 3.5]) {
      P.drum([u + x * 1.7 * k, 1.25 * k, v + z * k],
        [u + x * 2.6 * k, 1.25 * k, v + z * k], 1.2 * k, BLACK, 6);
    }
  }
  const canvas = color === TAN ? [179, 150, 103] : [132, 140, 87];
  b(0, -2.1, 1.95, 4.8, 7.6, 2.8, color, canvas);
  b(0, -2.1, 4.75, 4.2, 7.2, 0.85, canvas, canvas);
  b(0, 3.45, 1.95, 4.65, 3.4, 3.35, color, color);
  b(0, 4.85, 3.5, 4.05, 0.95, 1.35, GLASS);
  b(0, 5.5, 1.95, 4.25, 1.65, 1.25, color, color);
  for (const s of SIGNS) {
    b(s * 1.45, 6.4, 2.1, 0.85, 0.45, 0.75, AMBER);
  }
  shadow(P, u, v, 4.9 * k, 12 * k, 5.6 * k);
}

function garage(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, PAVE), t = tier(l);
  const n = [3, 4, 4, 5][t], W = 34.5 + t * 1.8;
  const H = 9.5 + l * 0.62, v = -9, D = 21;
  box(P, 0, v, 0, W + 1.2, D + 1.2, 1.4, BASE);
  box(P, 0, v, 1.4, W, D, H - 1.4, t ? WALL : BRICK, BASE);
  box(P, 0, v, H, W + 1.8, D + 1.8, 1.45, CAP, BASE);
  shadow(P, 0, v, W, D, H + 1.45);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * W;
    door(P, x, 1.6, 0, W / n * 0.7, min(8.3, H - 2.7), P.own, true, true);
    slits(P, x, 1.5, H - 1.95, W / n, 0, 1, 3, 1.1);
    if (i < min(n, t + 2)) truck(P, x, 12, 0.96, i % 2 ? TAN : [105, 117, 65]);
  }
  for (const s of SIGNS) {
    const x = s * W / 2;
    box(P, x, v, 1.4, 1.15, D + 0.9, H - 1.4, BASE, CAP);
    slits(P, x + s * 0.6, v, H * 0.55, D - 2, s * PI / 2, 3);
  }
  for (let i = 0; i < 2 + t; i++) {
    const x = -W * 0.35 + i * 5.8;
    box(P, x, -13.5, H + 1.45, 4.5, 5, 1.7, GUN, CAP);
    panel(P, x, -10.8, H + 1.8, 3.4, 0.85, 0, BLACK);
  }
  if (t >= 1) {
    const roof = block(P, 10, -5.2, H + 1.45, 12.6, 10.8, 5.7 + t, {
      battlements: t >= 2, buttresses: false, rust: false, rows: 1
    });
    if (t >= 2) turret(P, 10, -5.2, roof, 0.12, 0.95, t === 3);
  }
  if (t === 3) turret(P, -12, -5, H + 1.45, -0.16, 0.95, true);
}

function lab(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, PAVE), t = tier(l);
  const W = [32, 35, 36, 40][t], H = 11 + t * 1.4 + (t === 3 ? 2 : 0);
  const wall = t ? WALL : BRICK, trim = t === 3 ? GOLD : CAP, half = W / 2;
  const front = 2, back = -19, bay = 7, rise = 4 + t * 0.45;
  // A deep open bay between the two solid wings.
  box(P, 0, -15, 0, W, 8, H, wall, BASE);
  box(P, 0, -4.5, 0, bay * 2, 13, 0.35, BLACK, GUN);
  for (const s of SIGNS) {
    const x = s * (half + bay) / 2, width = half - bay;
    box(P, x, -4.5, 0, width, 13, H, wall, BASE);
    box(P, x, -8.5, 0, width + 0.5, 21.5, 1.2, BASE);
    box(P, s * (bay + 0.35), front, 0, 1.3, 1.4, H, trim);
    box(P, s * (half - 0.4), front, 0, 1.25, 1.4, H, BASE, trim);
    slits(P, x, front, H - 4.5, width - 2, 0, 2, 2.5, 1.7);
    slits(P, s * half, -8.5, H - 4.6, 18, s * PI / 2, 4, 3.2, 1.9);
    if (t) for (const v of [-18, -11, -4]) box(P, s * half, v, 0, 1, 1.15, H, BASE, trim);
    panel(P, s * (bay - 0.15), -5, 1, 11, H - 2, -s * PI / 2, GUN);
    panel(P, s * (bay - 0.3), -4, H - 3, 8, 0.8, -s * PI / 2, AMBER, LAMP);
  }
  panel(P, 0, -10.85, 0.4, 14, H - 0.4, 0, BLACK);
  box(P, 0, -8.5, H - 0.9, W + 1, 22, 0.9, BASE);
  box(P, 0, front, H - 2.1, 15, 1.6, 2.1, P.own, trim);
  hazard(P, 0, 2.95, H - 1.85, 13.5, 1.45, 9);
  shadow(P, 0, -8.5, W, 21, H + rise * 0.55);
  // Three steep glazed faces and long sloping sheets.
  for (let i = 0; i < 3; i++) {
    const a = back + i * 7, b = a + 7, x = half + 0.45, top = H + rise;
    const mid = [0, H + 0.5, b - 2];
    face(P, [[-x, H, a], [x, H, a], [x, top, b], [-x, top, b]], mid, t ? STEEL : BASE, METAL);
    for (const s of SIGNS) face(P, [[s * x, H, a], [s * x, H, b], [s * x, top, b]], mid, wall, METAL);
    panel(P, 0, b, H, W + 0.9, rise, 0, GLASS);
    for (let j = 0; j < 6; j++) panel(P, ((j + 0.5) / 6 - 0.5) * W, b + 0.12, H + 0.5, W / 6 - 0.55, rise - 1, 0, j % 3 === 1 ? AMBER : [109, 163, 183], j % 3 === 1 ? LAMP : TRIM);
    box(P, 0, b, top - 0.2, W + 1.4, 0.7, 0.55, trim);
    for (const s of SIGNS) beam(P, [s * x, H, a], [s * x, top, b], 0.48, trim);
  }
  // Scissor lift and a truck with fresh side armour.
  const lift = 2.4, v = 7.3, k = 1.12;
  box(P, 0, v, 0.1, 7.5, 14.5, 0.45, BLACK);
  for (const s of SIGNS) {
    for (const j of SIGNS) beam(P, [s * 2.5, 0.5, v + j * 4.7], [s * 2.5, lift, v - j * 4.7], 0.55, YELLOW);
    box(P, s * 2.4, v, lift - 0.45, 2.2, 14, 0.5, BASE, YELLOW);
  }
  const Q = Object.create(P);
  Q.p = (u, y, z) => P.p(u, y + lift, z);
  truck(Q, 0, v, k, HULL);
  for (const s of SIGNS) {
    for (let j = 0; j < 3; j++) box(P, s * 2.8, v - 5.2 + j * 2.65, lift + 2.3, 0.42, 2.4, 3.1, j === 2 ? BASE : STEEL, CAP);
    box(P, s * 2.7, v + 3.8, lift + 2.25, 0.45, 3.25, 1.7, STEEL, CAP);
  }
  box(P, 0, v - 2.3, lift + 6.25, 5.8, 8.5, 0.45, BASE, STEEL);
  box(P, 0, v + 7.25, lift + 1.65, 5.9, 0.65, 0.85, BASE, CAP);
  // Gantry, travelling hoist and a plate hanging beside the truck.
  const crane = 12.8 + t * 0.65;
  for (const s of SIGNS) {
    box(P, s * 6.1, 8, 0, 2.3, 6, 0.8, BLACK, BASE);
    box(P, s * 6.1, 8, 0.8, 1.15, 1.4, crane - 0.8, YELLOW);
    beam(P, [s * 6.1, crane - 3.6, 8], [s * 3.1, crane, 8], 0.7, YELLOW);
    for (const j of SIGNS) beam(P, [s * 6.1, 0.8, 8 + j * 2.4], [s * 6.1, 4.5, 8], 0.55, RUST);
  }
  box(P, 0, 8, crane, 15.5, 1.8, 1.65, YELLOW, GOLD);
  hazard(P, 0, 9.02, crane + 0.15, 14.8, 1.3, 11);
  box(P, 4.3, 8, crane - 0.6, 2.8, 2.5, 2.7, GUN, RED);
  for (const j of SIGNS) beam(P, [4.3, crane - 0.6, 8], [4.3, 8.1, 8 + j * 1.6], 0.18, BLACK);
  box(P, 4.3, 8, 5.1, 0.48, 4.5, 3, STEEL, CAP);
  box(P, 3.2, 9.4, 5.35, 1.1, 1.2, 1.2, AMBER, AMBER, LAMP);
  for (let j = 0; j < 5; j++) {
    const a = j * TAU / 5;
    beam(P, [3.2, 5.9, 9.4], [3.2 + cos(a) * 1.65, 5.9 + sin(a) * 1.65, 10.1], 0.2, AMBER, AMBER, LAMP);
  }
  // Plate rack and spare tires on the apron.
  for (const s of SIGNS) {
    box(P, -13 + s * 3.7, 12, 0, 0.8, 9, 0.65, BASE);
    box(P, -13 + s * 3.7, 9, 0, 0.8, 0.85, 5.8, RUST);
  }
  for (let j = 0; j < 4; j++) box(P, -13, 9.8 + j * 1.5, 0.65, 8.8, 0.85, 4.8 - j * 0.45, j % 2 ? BASE : STEEL, CAP);
  box(P, 13, 11, 0, 9.5, 5.6, 0.65, BASE);
  for (const s of SIGNS) {
    const x = 13 + s * 2.25;
    for (let j = 0; j < 3; j++) cyl(P, x, 11, 0.65 + j * 1.35, 2.05, 1.15, BLACK, 8, 2.05, GUN);
    cyl(P, x, 11, 4.52, 1, 0.12, BLACK, 8);
  }
  if (t >= 1) {
    box(P, -11, -8, H + 0.3, 6, 6, rise + 0.6, GUN, CAP);
    for (let j = 0; j < 4; j++) box(P, -11, -10 + j * 1.3, H + rise + 0.9, 5, 0.75, 0.6, BLACK, STEEL);
    banner(P, -12, 2.9, H - 0.8, 5.6, 3.4);
  }
  if (t >= 2) {
    box(P, 10, -5, H, 10, 10, rise + 0.7, BASE, trim);
    box(P, 10, -5, H + rise + 0.7, 9.1, 9.1, 0.65, trim, GUN);
    turret(P, 10, -5, H + rise + 1.35, 0.48, t === 3 ? 1.12 : 0.95, t === 3);
  }
  if (t === 3) {
    for (const x of [-15, -9]) {
      cyl(P, x, -15, H, 2.25, 13, BASE, 8, 1.7, BLACK);
      for (const y of [H + 7, H + 11.7]) cyl(P, x, -15, y, 2.05, 0.9, GOLD, 8, 2.05, GOLD, false);
      cyl(P, x, -15, H + 13, 2, 0.65, CAP, 8, 2, BLACK);
      P.puff(x, H + 14, -15, 2.4);
    }
    for (const s of SIGNS) box(P, s * (half + 0.3), -8.5, H - 1.8, 0.65, 21.6, 1.2, GOLD);
  }
}

function heli(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, PAVE), t = tier(l);
  const v = 4.8, r = 15.1 + t * 0.55, n = 28;
  const mid = P.p(0, -5, v);
  const point = (i, radius, y) => P.p(sin(i * TAU / n) * radius,
    y / P.hs, v + cos(i * TAU / n) * radius);
  for (let i = 0; i < n; i++) {
    P.face([point(i, r, 0.03), point(i + 1, r, 0.03),
      point(i + 1, r - 1.85, 0.03), point(i, r - 1.85, 0.03)],
      mid, P.own, FLAT, null, P.G);
    P.face([point(i, r - 1.85, 0.03), point(i + 1, r - 1.85, 0.03),
      point(0, 0, 0.03)], mid, BASE, FLAT, null, P.G);
    if (i % 4 === 0) {
      const a = i * TAU / n;
      box(P, sin(a) * (r - 0.9), v + cos(a) * (r - 0.9),
        0.1, 1.05, 1.05, 0.55, AMBER, AMBER, LAMP);
    }
  }
  for (const s of SIGNS) P.pad(s * 4 - 1, v - 6, s * 4 + 1, v + 6, WHITE, 0.04);
  P.pad(-3, v - 1, 3, v + 1, WHITE, 0.04);

  const h = 6.5 + t * 2 + l * 0.18;
  block(P, 0, -16.8, 0, 27 + t * 3.5, 8.6, h, {
    battlements: false, buttresses: false, rows: 1, band: true
  });
  door(P, 0, -12.4, 0, 7.5, 5.2, P.own, true);
  if (t >= 1) {
    cyl(P, 7, -16.8, h, 3.6, 2.6, GUN, 8, 3.3, CAP);
    cyl(P, 7, -16.8, h + 2.6, 2.8, 1.3, GLASS, 8, 3.05, CAP);
  }
  if (t >= 2) turret(P, -10, -16.8, h, -0.3, 0.9, t === 3);

  const k = 0.9 + 0.075 * t;
  const at = (x, y, z) => [x * k, y * k, v + z * k];
  const b = (x, z, y, W, D, H, c, roof = c) =>
    box(P, x * k, v + z * k, y * k, W * k, D * k, H * k, c, roof);
  P.drum(at(0, 4.1, -5.1), at(0, 4.1, 5.2), 2.8 * k, HULL, 10);
  b(0, 4.9, 2.6, 4.6, 4.3, 3.6, GLASS, GUN);
  b(0, 7, 2.9, 3.3, 1.5, 1.95, GUN, GLASS);
  b(0, -1, 6.2, 3.8, 5.8, 1.4, BASE, STEEL);
  beam(P, at(0, 4.65, -4.4), at(0, 6.25, -13.6), 1.5 * k, HULL);
  b(0, -13.2, 5.1, 0.8, 2.8, 5.4, GUN, RUST);
  b(0, -11.2, 6.3, 6, 1.45, 0.65, HULL);
  for (const s of SIGNS) {
    beam(P, at(s * 1.7, 2.6, 3), at(s * 2.8, 0.7, 3), 0.6, GUN);
    beam(P, at(s * 1.7, 2.6, -3), at(s * 2.8, 0.7, -3), 0.6, GUN);
    beam(P, at(s * 2.8, 0.65, -5), at(s * 2.8, 0.65, 5.5), 0.65, BLACK);
    b(s * 3.7, 0.5, 3.7, 3.7, 2.4, 0.85, BASE);
    P.drum(at(s * 5, 3.1, -1.5), at(s * 5, 3.1, 3.5), 0.95 * k, GUN, 6);
    if (t >= 1) beam(P, at(s * 5, 3.1, 3.4), at(s * 5, 3.1, 5.5), 1, BLACK);
    if (t === 3) {
      P.drum(at(s * 6.5, 3.25, -1), at(s * 6.5, 3.25, 3.8), 0.8 * k, RUST, 6);
    }
  }
  b(0, 0, 7.6, 1.3, 1.3, 1.8, GUN);
  const rotorY = 9.4 * k;
  for (let i = 0; i < (t >= 2 ? 3 : 2); i++) {
    const a = 0.31 + i * PI / (t >= 2 ? 3 : 2);
    obox(P, 0, v, rotorY + i * 0.18, 1.05, 26 * k,
      0.45, a, BLACK, GUN);
    for (const s of SIGNS) {
      obox(P, s * sin(a) * 12.2 * k, v + s * cos(a) * 12.2 * k,
        rotorY + i * 0.18 + 0.46, 1.05, 1.4 * k, 0.4, a, YELLOW);
    }
  }
  shadow(P, 0, v, 6 * k, 13 * k, rotorY + 0.9);
}

function bunker(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, GRAVEL), t = tier(l);
  const bunkers = [[-8.8, -3.7, 10.7], [10.5, 4.8, 8.3]];
  if (t === 3) bunkers.push([10.5, -12.7, 6.4]);
  for (const [i, [u, v, r]] of bunkers.entries()) {
    const h = (i === 0 ? 2.65 : 2.25) + l * 0.175;
    const n = 6, foot = 0.55, roof = h + 0.65;
    cyl(P, u, v, 0, r + 0.85, foot, BASE, n, r, GUN);
    cyl(P, u, v, foot, r, h - foot, WALL, n, r * 0.72, BASE);
    cyl(P, u, v, h, r * 0.8, 0.65, HULL, n, r * 0.78, HULL, false);
    const camo = [[95, 106, 70], [148, 129, 89], [65, 77, 58]];
    const rim = j => {
      const a = (j - 0.5) * TAU / n;
      return [u + sin(a) * r * 0.78, roof, v + cos(a) * r * 0.78];
    };
    const center = [u + r * 0.17, roof, v - r * 0.13];
    for (let j = 0; j < n; j++) {
      face(P, [center, rim(j), rim(j + 1)], [u, h, v],
        camo[([0, 1, 1, 2, 0, 2][j] + i) % 3], FLAT);
    }
    const py = foot + (h - foot) * 0.5;
    for (let j = 0; j < n; j++) {
      const a = j * TAU / n;
      const rad = r * 0.86 * cos(PI / n);
      const x = u + sin(a) * rad, z = v + cos(a) * rad;
      const width = r * 0.69, ph = min(0.78, (h - foot) * 0.31);
      const q = (side, sy, offset) => {
        const radius = rad - sy * 0.28 * r * cos(PI / n) / (h - foot) + offset;
        return [u + sin(a) * radius + cos(a) * side, py + sy,
          v + cos(a) * radius - sin(a) * side];
      };
      for (const [W, H, off, color, st] of [
        [width + 0.55, ph + 0.42, 0.2, BLACK, TRIM],
        [width, ph, 0.4, AMBER, LAMP]
      ]) {
        face(P, [q(-W / 2, -H / 2, off), q(W / 2, -H / 2, off),
          q(W / 2, H / 2, off), q(-W / 2, H / 2, off)],
          [x - sin(a) * 3, py, z - cos(a) * 3], color, st);
      }
    }
    shadow(P, u, v, r * 1.65, r * 1.65, roof);
    if (i < t) {
      turret(P, u, v, roof, i ? 0.25 : -0.23,
        i ? 0.58 : 0.72, t >= 2);
    } else {
      box(P, u, v, roof, 4.5, 4, 0.65, BASE, camo[0]);
      box(P, u, v + 2.2, roof + 0.1, 3.6, 0.5, 0.45, P.own);
    }
  }
  sandbags(P, [[-20, 7], [-19, 17.5], [1, 18.5]], 2 + (t >= 2));
  sandbags(P, [[-3, -18.5], [t === 3 ? 2 : 18, -18.5]], 2);
  if (t >= 1) {
    box(P, -17, -14.5, 0, 4.8, 3.5, 2.65, CAMO[1], BASE);
    flag(P, -18, -14, 2.65, 5 + t * 0.5, 0.55);
  }
}

function howitzer(P, u, v, a, k, height) {
  const q = (x, y, z) => [
    u + (x * cos(a) + z * sin(a)) * k,
    y * k, v + (z * cos(a) - x * sin(a)) * k
  ];
  for (const s of SIGNS) {
    beam(P, q(s * 0.6, 1.7, 0), q(s * 3.6, 0.65, -5), 0.95 * k, GUN);
    const A = q(s * 1.55, 1.75, 0), B = q(s * 2.95, 1.75, 0);
    P.drum(A, B, 1.7 * k, BLACK, 8);
    P.drum(q(s * 2.95, 1.75, 0), q(s * 3.25, 1.75, 0),
      0.85 * k, BASE, 8);
  }
  obox(P, u, v, 1.15 * k, 3.7 * k, 4.5 * k, 2.45 * k, a, GUN, BASE);
  const shield = q(0, 1.6, 1.1);
  obox(P, shield[0], shield[2], shield[1], 6.2 * k, 0.85 * k,
    3.3 * k, a, WALL, CAP);
  const p = t => q(0, 3.45 + t * height, 0.1 + t * 8.6);
  beam(P, p(0), p(1), 1.45 * k, GUN);
  beam(P, p(0.04), p(0.4), 2.2 * k, BASE);
  beam(P, p(0.83), p(1.04), 2.05 * k, BLACK, GUN);
  shadow(P, u, v, 5.7 * k, 5.3 * k, 5 * k);
}

function artillery(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, GRAVEL), t = tier(l);
  const sets = [
    [[0, -2]],
    [[-10.4, 0], [10.4, 0]],
    [[-10.5, 8.6], [10.5, 8.6], [0, -10.3]],
    [[-10.4, -10.4], [10.4, -10.4], [-10.4, 10.4], [10.4, 10.4]]
  ];
  const r = [13.5, 9, 8.7, 8.6][t];
  for (const [i, [u, v]] of sets[t].entries()) {
    cyl(P, u, v, 0, r + 0.45, 0.45, CAMO[1], 12, r, CAMO[1]);
    bagRing(P, u, v, r, t === 3 ? 2 : 3, 1.05, PI);
    howitzer(P, u, v, (i % 2 ? 1 : -1) * 0.32,
      t ? 1.05 : 1.34, 6.7 + l * 0.46);
  }
  if (t < 3) {
    for (let i = 0; i < 3; i++) {
      box(P, 16.8, -17.5 + i * 3, 0, 5.3, 2.5, 1.9, CAMO[i], BASE);
    }
    flag(P, -19, -18, 0, 11 + t * 2, 0.72);
  } else {
    box(P, 0, 0, 0, 6, 5, 2.7, BASE, CAP);
    panel(P, 0, 2.7, 0.8, 4, 1.1, 0, P.own);
  }
}

function archHangar(P, u, v, w, d, h, index) {
  const n = 8, half = w / 2;
  const q = (i, z) => {
    const a = i * PI / n;
    return [u - cos(a) * half, 0.25 + sin(a) * h, z];
  };
  const back = v - d / 2, front = v + d / 2;
  const mid = [u, 1.2, v];
  for (let j = 0; j < n; j++) {
    const c = CAMO[(j + index) % 3];
    for (let k = 0; k < 2; k++) {
      const a = back + k * d / 2, b = a + d / 2;
      face(P, [q(j, a), q(j + 1, a), q(j + 1, b), q(j, b)],
        mid, k ? c : CAMO[(j + index + 1) % 3], METAL);
    }
  }
  for (const z of [back, front]) {
    face(P, sequence(n + 1).map(i => q(i, z)), mid, STEEL, METAL);
  }
  const doorW = w * 0.61, doorH = h * 0.57;
  box(P, u, front + 0.3, 0, doorW, 0.65, doorH, BLACK);
  for (const s of SIGNS) {
    panel(P, u + s * doorW * 0.25, front + 0.8,
      0.3, doorW * 0.45, doorH - 0.6, 0, GUN, METAL);
  }
  hazard(P, u, front + 0.85, doorH, doorW + 0.5, 1.05);
  panel(P, u, front + 0.35, doorH + 1.35, 3.8, 1.15, 0, P.own);
  high(P, h + 0.25);
  shadow(P, u, v, w * 0.92, d, h + 0.25);
}

function depot(site, l, w, d) {
  const P = lot(site, w, d, 95, 45, PAVE), t = tier(l);
  const n = [3, 4, 4, 5][t], span = 88 / n;
  const h = 8.1 + l * 0.55;
  for (let i = 0; i < n; i++) {
    const x = -44 + (i + 0.5) * span;
    archHangar(P, x, -12.4, span * 0.9, 17.5, h, i);
  }
  const count = [5, 7, 8, 9][t];
  for (let i = 0; i < count; i++) {
    const x = -43 + (i + 0.5) * 86 / count;
    P.pad(x - 3.7, 1, x - 3.15, 20, CAP, 0.03);
    tank(P, x, t >= 2 ? 13.5 : 9.2, 0, 0, t >= 2 ? 0.92 : 1.12,
      CAMO[i % 3 === 1 ? 1 : 0]);
  }
  if (t >= 2) {
    const second = t === 3 ? 5 : 3;
    for (let i = 0; i < second; i++) {
      const x = (i - (second - 1) / 2) * 13.5;
      tank(P, x, 1.5, 0, 0, 0.78, CAMO[(i + 1) % 3]);
    }
  }
  if (t >= 1) {
    for (const s of SIGNS) {
      box(P, s * 42.8, 0.8, 0, 5.5, 6.2, 3.7, BASE, CAP);
      if (t === 3) turret(P, s * 42.8, 0.8, 3.7, s * 0.1, 0.75, false);
      else panel(P, s * 42.8, 4.1, 1.4, 3.2, 1.1, 0, AMBER, LAMP);
    }
  }
}

function sphere(P, u, v, y, r, n = 14, rows = 6) {
  const q = (i, j) => {
    const a = i * TAU / n, b = j * PI / rows - PI / 2;
    return [u + sin(a) * cos(b) * r, y + sin(b) * r,
      v + cos(a) * cos(b) * r];
  };
  const mid = [u, y, v];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      const pts = j === 0
        ? [q(i, j), q(i + 1, j + 1), q(i, j + 1)]
        : j === rows - 1
          ? [q(i, j), q(i + 1, j), q(i, j + 1)]
          : [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)];
      face(P, pts, mid, j < 2 ? [194, 203, 210] : WHITE, TRIM);
    }
  }
  high(P, y + r);
}

function dish(P, u, v, y, r) {
  const n = 12, tilt = 0.65;
  const q = (i, radius, depth) => {
    const a = TAU * i / n, x = radius * cos(a), z = radius * sin(a);
    return [u + x, y + z * cos(tilt) + depth * sin(tilt),
      v - z * sin(tilt) + depth * cos(tilt)];
  };
  const hub = q(0, 0, 0), receiver = q(0, 0, r * 0.86);
  const rim = i => q(i, r, r * 0.32);
  const inner = i => q(i, r * 0.53, r * 0.08);
  for (let i = 0; i < n; i++) {
    P.bar(rim(i), rim(i + 1), 0.72, CAP);
    P.bar(inner(i), inner(i + 1), 0.48, STEEL);
    P.bar(hub, inner(i), 0.5, CAP);
    P.bar(inner(i), rim(i), 0.5, CAP);
    P.bar(inner(i), rim(i + 1), 0.43, BASE);
    if (i % 4 === 0) P.bar(rim(i), receiver, 0.48, WHITE);
  }
  box(P, receiver[0], receiver[2], receiver[1] - 0.8,
    1.6, 1.6, 1.6, RUST, CAP);
  box(P, u, v, y - 1.35, 2.7, 2.7, 2.7, GUN, CAP);
  high(P, y + r * cos(tilt) + r * 0.32 * sin(tilt) + 0.36);
}

function radar(site, l, w, d) {
  const P = lot(site, w, d, 45, 45, GRAVEL), t = tier(l);
  const x = 7.6, v = -3.7, H = 8.5 + l * 0.78;
  const roof = block(P, x, v, 0, 21 + t * 1.2, 24.5, H, {
    rows: t >= 2 ? 2 : 1, band: true
  });
  door(P, x, v + 12.5, 0, 5.4, 5.8);
  const r = 6.1 + t * 0.95;
  cyl(P, x, v, roof, r * 0.77, 3.5, GUN, 10, r * 0.7, CAP);
  const cy = roof + 3.5 + r * 0.68;
  sphere(P, x, v, cy, r);
  cyl(P, x, v, cy - 0.36, r + 0.19, 0.72, BASE, 14, r + 0.19, BASE, false);
  shadow(P, x, v, r * 1.65, r * 1.65, cy + r);

  const u = -13, z = 2, h = 8.5 + t * 2.2 + l * 0.3;
  drum(P, u, z, 0, 5.2, h, {
    band: true, rows: t >= 2 ? 2 : 1, battlements: true
  });
  const radius = 6.8 + t * 0.55;
  cyl(P, u, z, h, 1.55, 7.3, GUN, 8, 1.25, BASE);
  dish(P, u, z, h + 7.3, radius);
  shadow(P, u, z, 4.5, 4.5, h + 7.3 + radius);
  if (t >= 1) {
    for (const s of SIGNS) {
      const a = x + s * 8.6;
      box(P, a, -13, roof, 0.65, 0.65, 7 + t * 1.8, CAP);
      box(P, a, -13, roof + 7 + t * 1.8, 1.15, 1.15, 1.2, RED, RED, LAMP);
    }
  }
  if (t >= 2) {
    const post = block(P, 11, 15.7, 0, 14, 8.2, 5.8, {
      battlements: false, buttresses: false, rows: 1
    });
    turret(P, 11, 15.7, post, 0, 0.85, t === 3);
  }
  sandbags(P, [[-19, 15], [-16, 19], [-4, 19]], 2);
}

export const FORT = {
  hq, cannon, tower, coil, barracks, lab, garage, heli,
  bunker, artillery, depot, radar
};

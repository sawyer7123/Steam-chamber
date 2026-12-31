// The lived-in layer on top of every base building: people, vehicles, lights, roof gear, pipes, stores and ground markings.
// Each entry in DRESS is [level it appears at, how to draw it], so every single upgrade adds something you can see.

const METAL = 7, FLAT = 2, LAMP = 9, TRIM = 10, WALL = 3;
const STEEL = [111, 121, 133], DARK = [63, 70, 80], BLACK = [38, 38, 43], CAP = [150, 160, 172], BASE = [78, 86, 96];
const AMBER = [255, 190, 84], GOLD = [240, 176, 42], YELLOW = [246, 190, 46], RED = [212, 58, 44], WHITE = [236, 238, 234], WOOD = [176, 132, 82], WOOD2 = [150, 108, 64];
const TAN = [206, 184, 148], GREEN = [98, 118, 66], BLUE = [58, 122, 176], TEAL = [38, 150, 142], ORANGE = [230, 118, 44], GLASS = [70, 104, 124], SKIN = [214, 166, 128], STAIN = [58, 54, 50], PALE = [178, 172, 156], RUST = [181, 98, 58];
const { sin, cos, PI, min, max, round, hypot } = Math, TAU = PI * 2;
const tier = (l) => (l >= 10 ? 3 : l >= 7 ? 2 : l >= 4 ? 1 : 0);
const each = (n, f) => { for (let i = 0; i < n; i++) f(i); };

// the same squeeze fort-art.js uses, without painting the ground again
function frame(P, w, d, W, D) {
  const Q = Object.create(P), sx = w / W, sz = d / D, sy = min(sx, sz);
  Q.hs = P.hs * sy; Q.p = (u, y, v) => P.p(u * sx, y * sy, v * sz);
  Object.defineProperty(Q, 'top', { get: () => P.top, set: (y) => { P.top = max(P.top, y); } });
  Q.puff = (u, y, v, s, k = 0) => P.puff(u * sx, y * sy, v * sz, s * sy, k); Q.pad = (a, b, c, e, col, y = 0.02) => P.pad(a * sx, b * sz, c * sx, e * sz, col, y);
  return Q;
}
// ---------- small parts ----------
const b = (P, u, v, y, w, d, h, c, st = METAL, roof = c) => P.box(u - w / 2, v - d / 2, u + w / 2, v + d / 2, y, y + h, c, st, roof, st === LAMP ? LAMP : FLAT);
const man = (P, u, v, c = GREEN, hat = YELLOW, y = 0) => { b(P, u, v, y, 0.95, 0.75, 1.5, [66, 70, 84]); b(P, u, v, y + 1.5, 1.45, 0.9, 1.45, c); b(P, u, v, y + 2.95, 0.8, 0.8, 0.65, SKIN); b(P, u, v, y + 3.55, 1.05, 1.05, 0.45, hat); };
const guard = (P, u, v, y = 0) => { man(P, u, v, P.own, DARK, y); P.bar([u - 0.7, y + 1.9, v + 0.7], [u + 1.1, y + 2.9, v + 0.8], 0.32, BLACK); };
const barrel = (P, u, v, c = RED, y = 0) => { P.tank(u, v, 0.95, y, y + 2.5, c, 7); };
const barrels = (P, u, v, n, c = RED) => each(n, (i) => barrel(P, u + (i % 3) * 2.1, v + Math.floor(i / 3) * 2.1, i % 4 === 2 ? BLUE : c));
const crate = (P, u, v, s = 2.3, y = 0, c = WOOD) => { b(P, u, v, y, s, s, s, c, TRIM, WOOD2); b(P, u, v, y + s * 0.42, s + 0.16, s + 0.16, s * 0.16, WOOD2); };
const crates = (P, u, v, n = 3) => { crate(P, u, v); if (n > 1) crate(P, u + 2.6, v + 0.3); if (n > 2) crate(P, u + 1.2, v, 2.1, 2.3); if (n > 3) crate(P, u + 0.4, v + 2.7, 2, 0, GREEN); if (n > 4) crate(P, u + 3, v + 2.8, 2.2, 0, TAN); };
const tires = (P, u, v, n = 3) => each(n, (i) => P.tank(u, v, 1.35, i * 0.85, i * 0.85 + 0.75, BLACK, 8));
const cone = (P, u, v) => { b(P, u, v, 0, 1.1, 1.1, 0.2, BLACK); P.bar([u, 0.2, v], [u, 1.6, v], 0.6, ORANGE); };
const flood = (P, u, v, h = 15, s = 1) => { P.bar([u, 0, v], [u, h, v], 0.55, CAP); b(P, u, v, 0, 1.7, 1.7, 0.8, BASE); b(P, u, v, h, 4.4, 0.7, 2.2, DARK); for (const i of [-1.1, 1.1]) for (const j of [0.2, 1.2]) b(P, u + i, v + 0.45 * s, h + j, 1.5, 0.4, 0.8, AMBER, LAMP); };
const mast = (P, u, v, y, h) => { P.bar([u, y, v], [u, y + h, v], 0.6, WHITE); each(3, (i) => b(P, u, v, y + h * (0.25 + i * 0.25), 0.95, 0.95, h * 0.09, RED)); each(3, (i) => { const a = i * TAU / 3; P.bar([u, y + h * 0.8, v], [u + cos(a) * h * 0.22, y, v + sin(a) * h * 0.22], 0.16, CAP); }); P.bar([u - 1.7, y + h * 0.9, v], [u + 1.7, y + h * 0.9, v], 0.25, CAP); b(P, u, v, y + h, 0.9, 0.9, 0.9, RED, LAMP); };
const dish = (P, u, v, y, r = 2) => { P.bar([u, y, v], [u, y + r, v], 0.5, CAP); const m = P.p(u, y + r * 1.4, v - r * 2), q = (i, k, z) => P.p(u + cos(i / 8 * TAU) * r * k, y + r * 1.4 + sin(i / 8 * TAU) * r * k, v + z); each(8, (i) => P.face([q(i, 1, 0.8), q(i + 1, 1, 0.8), P.p(u, y + r * 1.4, v)], m, i % 2 ? WHITE : CAP, WALL)); P.bar([u, y + r * 1.4, v], [u, y + r * 1.4, v + 1.9], 0.25, RED); };
const ac = (P, u, v, y, s = 3.4) => { b(P, u, v, y, s, s * 0.85, s * 0.55, PALE, METAL, CAP); P.tank(u, v, s * 0.32, y + s * 0.55, y + s * 0.66, DARK, 8); b(P, u, v + s * 0.44, y + s * 0.12, s * 0.8, 0.1, s * 0.3, DARK); };
const vent = (P, u, v, y, h = 2.4) => { P.tank(u, v, 0.55, y, y + h, CAP, 6); P.tank(u, v, 0.95, y + h, y + h + 0.6, BASE, 6); };
const ladder = (P, u, v, y0, y1, side = 0) => { for (const s of [-0.65, 0.65]) P.bar([u + (side ? 0 : s), y0, v + (side ? s : 0)], [u + (side ? 0 : s), y1, v + (side ? s : 0)], 0.24, YELLOW); each(max(2, round((y1 - y0) / 1.5)), (i) => P.bar([u - (side ? 0 : 0.65), y0 + 0.7 + i * 1.5, v - (side ? 0.65 : 0)], [u + (side ? 0 : 0.65), y0 + 0.7 + i * 1.5, v + (side ? 0.65 : 0)], 0.18, YELLOW)); };
const rail = (P, u0, v0, u1, v1, y) => { const L = hypot(u1 - u0, v1 - v0), n = max(1, round(L / 3)); P.bar([u0, y + 1.5, v0], [u1, y + 1.5, v1], 0.22, YELLOW); P.bar([u0, y + 0.8, v0], [u1, y + 0.8, v1], 0.16, YELLOW); each(n + 1, (i) => { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n; P.bar([u, y, v], [u, y + 1.5, v], 0.2, YELLOW); }); };
const wheels = (P, u, v, L, W, r) => { for (const i of [-1, 1]) for (const j of [-1, 1]) P.drum([u + i * W / 2 - i * 0.7, r, v + j * L * 0.32], [u + i * W / 2 + i * 0.05, r, v + j * L * 0.32], r, BLACK, 7); };
const pickup = (P, u, v, c, gun) => { b(P, u, v, 0.9, 3.2, 8, 1.2, c); b(P, u, v + 0.7, 2.1, 2.9, 2.7, 1.5, GLASS, METAL, c); b(P, u, v - 2.4, 2.1, 3.2, 2.9, 0.7, c, METAL, DARK); for (const s of [-1, 1]) b(P, u + s * 1.1, v + 4.05, 1.2, 0.7, 0.2, 0.55, AMBER, LAMP); wheels(P, u, v, 8, 3.3, 0.95); if (gun) { P.bar([u, 2.8, v - 2.4], [u, 4.4, v - 2.4], 0.5, BLACK); P.bar([u, 4.4, v - 3], [u, 5, v + 1.2], 0.55, DARK); } P.mass(u - 1.6, v - 4, u + 1.6, v + 4, 3.4); };
const forklift = (P, u, v) => { b(P, u, v, 0.6, 2.4, 3.6, 1.7, YELLOW); b(P, u, v - 0.5, 4.3, 2.3, 2.3, 0.3, BLACK); for (const s of [-1, 1]) { P.bar([u + s, 2.2, v - 1.4], [u + s, 4.4, v - 1.4], 0.25, BLACK); P.bar([u + s * 0.7, 0.2, v + 2], [u + s * 0.7, 5.4, v + 2], 0.35, DARK); P.bar([u + s * 0.7, 0.5, v + 2], [u + s * 0.7, 0.5, v + 4.1], 0.3, CAP); } crate(P, u, v + 3.4, 2, 0.7); wheels(P, u, v, 4, 2.6, 0.7); };
const tanker = (P, u, v, c) => { P.drum([u - 7.5, 3.3, v], [u + 3.6, 3.3, v], 1.9, WHITE, 10); P.drum([u - 4, 3.3, v], [u - 2.4, 3.3, v], 1.96, c, 10); b(P, u - 2, v, 0.9, 11.5, 2.2, 0.8, BLACK); b(P, u + 6.2, v, 0.9, 3.4, 3.3, 3.6, c); b(P, u + 7.4, v, 2.9, 1.1, 2.9, 1.3, GLASS); for (const x of [-6, -4, 2, 6.2]) for (const s of [-1, 1]) P.drum([u + x, 1, v + s * 1.1], [u + x + 0.01, 1, v + s * 1.8], 1, BLACK, 7); P.mass(u - 7.5, v - 1.9, u + 7.8, v + 1.9, 4.6); };
const box20 = (P, u, v, c, across = 1, y = 0) => { const L = 9, W = 3.6; b(P, u, v, y, across ? L : W, across ? W : L, 3.7, c, METAL, c.map((x) => x * 0.88)); each(5, (i) => { const t = (i - 2) * 1.8; b(P, u + (across ? t : 0), v + (across ? 0 : t), y + 0.2, across ? 0.35 : W + 0.2, across ? W + 0.2 : 0.35, 3.3, c.map((x) => x * 0.78)); }); if (!y) P.mass(u - (across ? L : W) / 2, v - (across ? W : L) / 2, u + (across ? L : W) / 2, v + (across ? W : L) / 2, 3.8); };
const tent = (P, u, v, c = GREEN) => { const q = (x, y, z) => P.p(u + x, y, v + z), m = P.p(u, 1, v), W = 4.4, L = 5.4, H = 4.6; for (const s of [-1, 1]) { P.face([q(s * W, 1.4, -L), q(s * W, 1.4, L), q(0, H, L), q(0, H, -L)], m, s > 0 ? c : c.map((x) => x * 0.86), WALL); P.face([q(s * W, 0, -L), q(s * W, 0, L), q(s * W, 1.4, L), q(s * W, 1.4, -L)], m, c.map((x) => x * 0.8), WALL); P.face([q(-W, 0, s * L), q(W, 0, s * L), q(W, 1.4, s * L), q(0, H, s * L), q(-W, 1.4, s * L)], m, c.map((x) => x * 0.72), WALL); } b(P, u, v + L, 0, 2.6, 0.3, 2.6, BLACK); P.mass(u - W, v - L, u + W, v + L, H * 0.8); };
const wire = (P, u0, v0, u1, v1) => { const L = hypot(u1 - u0, v1 - v0), n = max(2, round(L / 2)); let p = null; each(n + 1, (i) => { const t = i / n, q = [u0 + (u1 - u0) * t, i % 2 ? 1.7 : 0.25, v0 + (v1 - v0) * t]; if (p) P.bar(p, q, 0.2, CAP); p = q; }); P.bar([u0, 1, v0], [u1, 1, v1], 0.14, CAP); };
const dashes = (P, u0, u1, v, c = WHITE) => { for (let u = u0; u < u1 - 1; u += 5) P.pad(u, v - 0.28, u + 2.8, v + 0.28, c, 0.05); };
const stain = (P, u, v, s) => { P.pad(u - s, v - s * 0.6, u + s, v + s * 0.6, STAIN, 0.045); P.pad(u - s * 0.55, v - s, u + s * 0.7, v + s, STAIN, 0.045); };
const track = (P, u, v0, v1) => { for (const s of [-1.5, 1.5]) P.pad(u + s - 0.45, v0, u + s + 0.45, v1, STAIN, 0.04); };
const sign = (P, u, v, y, w, h, c, lit) => { b(P, u, v, y, w + 0.8, 0.6, h + 0.8, BLACK); b(P, u, v + 0.35, y + 0.4, w, 0.3, h, c, lit ? LAMP : TRIM); };
const plant = (P, u, v) => { b(P, u, v, 0, 2, 2, 1, BASE); P.tank(u, v, 1.3, 1, 2.9, [74, 128, 58], 7); P.tank(u, v, 0.8, 2.9, 3.9, [92, 148, 66], 6); };
const pipe = (P, pts, c, r = 0.75) => { for (let i = 1; i < pts.length; i++) P.bar(pts[i - 1], pts[i], r * 1.6, c); };
const dollar = (P, u, v, y, k) => { const s = (x, z, w, h) => b(P, u + x * k, v, y + z * k, w * k, 0.5, h * k, AMBER, LAMP); s(0, 0.6, 4, 0.9); s(0, 3, 4, 0.9); s(0, 5.4, 4, 0.9); s(-1.6, 3.4, 0.9, 2.4); s(1.6, 1, 0.9, 2.4); s(0, -0.7, 0.8, 1.2); s(0, 6.3, 0.8, 1.2); };
const net = (P, u, v, w, d, h) => { const q = (x, z, y) => P.p(u + x * w / 2, y, v + z * d / 2), m = P.p(u, 0, v); each(3, (i) => { const a = -1 + i * 2 / 3, e = a + 2 / 3; P.face([q(a, -1, h), q(e, -1, h + (i === 1 ? 0.6 : 0)), q(e, 1, h - 0.7), q(a, 1, h - 0.7)], m, [GREEN, TAN, [120, 128, 84]][i], WALL); }); for (const x of [-1, 1]) for (const z of [-1, 1]) P.bar([u + x * w / 2, 0, v + z * d / 2], [u + x * w / 2, h, v + z * d / 2], 0.3, WOOD2); P.mass(u - w / 2, v - d / 2, u + w / 2, v + d / 2, h); };
const shells = (P, u, v, n) => each(n, (i) => { P.tank(u + (i % 4) * 1.15, v + Math.floor(i / 4) * 1.15, 0.45, 0, 2, GOLD, 6); P.tank(u + (i % 4) * 1.15, v + Math.floor(i / 4) * 1.15, 0.32, 2, 2.7, RED, 6); });
const spool = (P, u, v) => { P.drum([u - 1.1, 1.5, v], [u - 0.8, 1.5, v], 1.5, WOOD, 9); P.drum([u + 0.8, 1.5, v], [u + 1.1, 1.5, v], 1.5, WOOD, 9); P.drum([u - 0.8, 1.5, v], [u + 0.8, 1.5, v], 0.95, BLACK, 8); };

// ---------- what goes where. fort pieces use the 95 / 45 m lot they were designed on; town works use their real size ----------
const FRAME = { hq: [95, 95], barracks: [95, 45], depot: [95, 45], cannon: [45, 45], tower: [45, 45], coil: [45, 45], garage: [45, 45], lab: [45, 45], heli: [45, 45], bunker: [45, 45], artillery: [45, 45], radar: [45, 45] };
const DRESS = {
  hq: [
    [1, (P) => { dashes(P, -44, 44, 43.5); each(5, (i) => P.pad(-0.3, 25 + i * 4, 0.3, 27.4 + i * 4, YELLOW, 0.05)); for (const s of [-1, 1]) { track(P, s * 20, 24, 44); flood(P, s * 45, 24, 15); guard(P, s * 5.5, 17 + 12 * 0.45); } }],
    [1, (P, l, t) => { if (t) return; tent(P, -36, -30); tent(P, -25, -31, TAN); mast(P, 34, -34, 0, 24); box20(P, 34, -20, ORANGE); box20(P, 35, -14, TEAL); crates(P, -40, -12, 5); barrels(P, -39, -3, 6); spool(P, 38, 2); pickup(P, -37, 14, P.own); flood(P, 0, -42, 14, -1); }],
    [2, (P, l, t) => { if (!t) { box20(P, 34, -20, BLUE, 1, 3.7); tent(P, -14, -33, [120, 128, 84]); guard(P, -28, 24); } }],
    [2, (P) => { b(P, 9.5, 41, 0, 3.4, 3.4, 4.6, P.own, METAL, DARK); b(P, 9.5, 42.7, 2.3, 2.5, 0.3, 1.5, GLASS); P.bar([7.4, 2.6, 41], [-6, 2.6, 41], 0.55, RED); each(3, (i) => b(P, 4 - i * 4, 41, 2.3, 1.7, 0.66, 0.66, WHITE)); guard(P, -8, 40); }],
    [3, (P, l, t) => { if (!t) { barrels(P, 28, -40, 6, BLUE); ac(P, -9, -16, 16); ac(P, 9, -16, 16); vent(P, -13, 4, 16); } }],
    [4, (P, l, t) => { const y = [0, 11, 14, 17][t] + (l - 1) % 3 * 0.7, k = [0, 0, 3, 5][t]; for (const s of [-1, 1]) { ac(P, s * 15, 2.5 + k * 0.4, y, 3.6); guard(P, s * 8, 5.5 + k * 0.5, y); crate(P, s * 11.6, 4 + k * 0.5, 2, y); } }],
    [4, (P) => { for (const s of [-1, 1]) { crates(P, s * 42 - 1, 29, 4); each(3, (i) => guard(P, s * (24 + i * 2.6), 41)); } }],
    [5, (P) => { for (const s of [-1, 1]) flood(P, s * 45, 44, 13); barrels(P, 34, 26, 5); pickup(P, -38, 40, TAN, 1); }],
    [6, (P, l, t) => { const y = [0, 11, 14, 17][t] + (l - 1) % 3 * 0.7; dish(P, -9, 1.6, y, 2.4); mast(P, 26 + t, -25, y, 17); wire(P, -44, 45.6, -12, 45.6); wire(P, 12, 45.6, 44, 45.6); }],
    [8, (P, l, t) => { const y = [0, 11, 14, 17][t] + (l - 1) % 3 * 0.7; mast(P, -28, -25, y, 21); dish(P, 9, 2, y, 2.8); pickup(P, 38, 40, P.own, 1); for (const s of [-1, 1]) net(P, s * 30, 34, 8, 12, 7.4); }],
    [9, (P) => { for (const s of [-1, 1]) each(4, (i) => guard(P, s * (11.5 + i * 2.4), 26)); shells(P, 23, 40, 8); }],
  ],
  barracks: [
    [1, (P, l, t) => { const h = 5.7 + l * 0.58, W = 62 + t * 4; each(4, (i) => { const u = -3 + (i - 1.5) * W * 0.19; P.box(u - 2.2, 2.4, u + 2.2, 4.9, h + 1.4, h + 1.75, GLASS, FLAT, GLASS); }); flood(P, -44, 8, 13); crates(P, -43, -18, 4); track(P, 13, 8, 21); man(P, -40, 14, P.own, DARK); }],
    [1, (P) => { P.bar([-30, 0, -7.4], [-30, 4.4, -7.4], 0.35, WOOD2); P.bar([24, 0, -7.4], [24, 4.4, -7.4], 0.35, WOOD2); P.bar([-30, 4.2, -7.4], [24, 4.2, -7.4], 0.14, WHITE); each(11, (i) => b(P, -27 + i * 4.8, -7.4, 2.6, 1.9, 0.15, 1.6, [WHITE, P.own, BLUE, GREEN, TAN][i % 5])); }],
    [2, (P) => { b(P, 36, 19.5, 0, 7, 1.2, 1, WOOD); sign(P, -33, 7.6, 2.2, 7, 2.6, P.own); for (const s of [-3, 3]) P.bar([-33 + s, 0, 7.6], [-33 + s, 2.4, 7.6], 0.4, WOOD2); }],
    [3, (P, l) => { const h = 5.7 + l * 0.58; for (const u of [-24, 18]) { P.tank(u, -16.5, 0.9, h + 1, h + 7, RUST, 7); P.puff(u, h + 7.4, -16.5, 1.4); } }],
    [4, (P) => { flood(P, 44, 8, 13); barrels(P, 40.5, -3, 6); each(3, (i) => { b(P, 40 + (i % 2) * 2, 18 - i * 3.4, 0, 0.3, 2.4, 2.8, WHITE); b(P, 39.8 + (i % 2) * 2, 18 - i * 3.4, 1, 0.3, 1, 1, RED); }); }],
    [5, (P) => { each(4, (i) => { guard(P, -34 + i * 3.6, 6.8); }); pickup(P, 33.5, 15, GREEN, 1); }],
    [6, (P, l, t) => { const h = 5.7 + l * 0.58; mast(P, -36 - t, -14, h, 14); dish(P, 26, -14, h + 3, 1.7); tent(P, 39, -14); }],
    [8, (P) => { net(P, 26, 14, 9, 12, 6.6); shells(P, 17, 18, 8); crates(P, -44, 1, 5); }],
    [9, (P) => { each(8, (i) => guard(P, 3 + i * 0.01 - (i % 2) * 2.4, 10 + Math.floor(i / 2) * 2.6)); }],
  ],
  cannon: [
    [1, (P) => { flood(P, -19, -19, 12); shells(P, -19, 16, 8); stain(P, 16, 16, 2.6); track(P, 8, 16, 22); man(P, 14.6, 15, P.own, DARK); crates(P, -20, 8, 2); }],
    [2, (P) => { barrels(P, 15.5, -20, 6, GREEN); }],
    [3, (P) => { net(P, -17, -8, 8, 9, 5.5); crate(P, -17, -8, 2.4); }],
    [4, (P) => { dish(P, 18.5, -11.5, 0, 2.3); guard(P, -10, 18.5); guard(P, 5, 19); }],
    [5, (P) => { flood(P, 19.5, 19.5, 11); wire(P, -21, 21.6, -7, 21.6); wire(P, 7, 21.6, 21, 21.6); }],
    [6, (P) => { spool(P, -12, 19.4); shells(P, -20, 12.5, 8); }],
    [8, (P) => { pickup(P, -18.5, 1, GREEN, 1); mast(P, 19.5, -17, 0, 18); }],
    [9, (P) => { each(4, (i) => guard(P, -4 + i * 2.8, 19.6)); }],
  ],
  depot: [
    [1, (P, l, t) => { const n = [3, 4, 4, 5][t], h = 8.1 + l * 0.55, s = 88 / n; each(n, (i) => { const u = -44 + (i + 0.5) * s; vent(P, u, -16, h, 1.8); vent(P, u, -9, h, 1.8); b(P, u, -3.2, h * 0.86, 1.6, 0.5, 0.6, AMBER, LAMP); }); dashes(P, -44, 44, 21.4, YELLOW); flood(P, -45.5, -1, 14); flood(P, 45.5, -1, 14); }],
    [1, (P, l, t) => { const n = [3, 4, 4, 5][t], s = 88 / n; each(n - 1, (i) => { const u = -44 + (i + 1) * s; tires(P, u, -1.6, 3); }); man(P, -9, 4, ORANGE); man(P, 26, 4.2, ORANGE); stain(P, -20, 3.5, 2.4); stain(P, 12, 4, 2); }],
    [2, (P) => { crates(P, -44.5, 5, 3); barrels(P, 40, 5.8, 3, GREEN); }],
    [3, (P) => { forklift(P, 0, 16.2); each(4, (i) => track(P, -34 + i * 22, 14, 22)); }],
    [4, (P, l) => { mast(P, 0, -21, 0, 24); shells(P, -8, 19, 8); }],
    [5, (P) => { guard(P, -45, 19); guard(P, 45, 19); each(3, (i) => guard(P, 20 + i * 2.4, 20.6)); }],
    [6, (P, l) => { dish(P, 22, -13, 8.1 + l * 0.55, 1.9); dish(P, -22, -13, 8.1 + l * 0.55, 1.9); }],
    [8, (P) => { P.pad(-46, 20.2, 46, 20.7, P.own, 0.05); wire(P, -46, 22, -10, 22); wire(P, 10, 22, 46, 22); }],
  ],
  garage: [
    [1, (P, l, t) => { const H = 9.5 + l * 0.62 + 1.45; tires(P, -20, 6, 4); tires(P, -20, 9.2, 2); stain(P, -6, 16.5, 2.2); stain(P, 9, 17, 1.8); man(P, 18.6, 6, BLUE); vent(P, 14, -16, H, 2.6); vent(P, -15, -5, H, 2.2); dashes(P, -21, 21, 21); }],
    [1, (P) => { flood(P, -20.5, 20, 12); each(4, (i) => cone(P, 8 + i * 3.2, 20)); }],
    [2, (P) => { b(P, 19.6, 11, 0, 3, 4.4, 2.3, RED, METAL, DARK); each(3, (i) => b(P, 18, 11, 0.3 + i * 0.7, 0.2, 3.8, 0.15, WHITE)); barrels(P, 17.5, 16, 4, BLUE); }],
    [3, (P, l) => { const H = 9.5 + l * 0.62 + 1.45; sign(P, -4, 1.4, H, 13, 3, P.own); b(P, -4, 1.9, H + 1.5, 9, 0.2, 0.8, AMBER, LAMP); b(P, -4, 1.9, H + 0.8, 0.9, 0.2, 2.2, WHITE, LAMP); }],
    [4, (P) => { forklift(P, -12, 18); flood(P, 20.5, 20, 12); }],
    [5, (P, l) => { mast(P, -15, -16, 9.5 + l * 0.62 + 1.45, 12); man(P, -4, 18.4, ORANGE); man(P, 4, 18, BLUE); }],
    [6, (P) => { crates(P, -21, 13, 4); spool(P, 12.4, 18); }],
    [8, (P, l) => { ac(P, 2, -13, 9.5 + l * 0.62 + 1.45, 4); wire(P, -21, 22, -8, 22); }],
  ],
  shop: [
    [1, (P, l, t, w, d) => { const f = d * 0.31; for (const s of [-1, 1]) { P.lamp(s * w * 0.41, d * 0.33, 9); plant(P, s * w * 0.35, d * 0.3); } man(P, -5, f + 1, TEAL, WOOD2); man(P, 3.5, f + 2.2, RED, BLACK); man(P, 6, f + 1.4, WHITE, WOOD2); b(P, 0, f + 0.4, 0, 3.6, 1.1, 1.1, WOOD); each(6, (i) => P.pad(-w * 0.4 + i * 3.4, d * 0.4, -w * 0.4 + i * 3.4 + 0.3, d * 0.465, WHITE, 0.05)); }],
    [1, (P, l, t, w, d) => { const h = [8, 13, 17, 22][t] + (l - 1) % 3 * 1.15 + 2.05, v = -d * 0.105; if (!t) sign(P, 0, v + d * 0.22, h, w * 0.34, 3.4, P.own); if (t === 1) { for (const s of [-1, 1]) P.bar([s * 5, h, v + d * 0.2], [s * 5, h + 3, v + d * 0.2], 0.5, DARK); sign(P, 0, v + d * 0.2, h + 1.4, 14, 7.6, [92, 32, 66]); dollar(P, 0, v + d * 0.2 + 0.7, h + 2.4, 0.95); } ac(P, w * 0.24, v - d * 0.13, h, 3.8); if (t) { ac(P, -w * 0.24, v - d * 0.13, h, 3.8); vent(P, 0, v - d * 0.16, h, 2.6); } }],
    [2, (P, l, t, w, d) => { b(P, w * 0.42, -d * 0.2, 0, 3, 5.4, 2.8, GREEN, METAL, DARK); crates(P, -w * 0.44, -d * 0.32, 3); }],
    [3, (P, l, t, w, d) => { pickup(P, -w * 0.31, d * 0.385, BLUE); pickup(P, w * 0.3, d * 0.385, RED); }],
    [5, (P, l, t, w, d) => { const h = [8, 13, 17, 22][t] + (l - 1) % 3 * 1.15 + 2.05, u = w * 0.3, v = -d * 0.02; if (t > 1) return; for (const i of [-1, 1]) for (const j of [-1, 1]) P.bar([u + i * 1.9, h, v + j * 1.9], [u + i * 1.6, h + 4, v + j * 1.6], 0.45, WOOD2); P.tank(u, v, 2.7, h + 4, h + 8.6, WOOD, 10); }],
    [6, (P, l, t, w, d) => { each(4, (i) => man(P, -9 + i * 5.4, d * 0.36, [PALE, TEAL, ORANGE, BLUE][i], i % 2 ? BLACK : RED)); }],
    [8, (P, l, t, w, d) => { const h = [8, 13, 17, 22][t] + (l - 1) % 3 * 1.15; each(12, (i) => b(P, -w * 0.36 + i * w * 0.0655, -d * 0.105 + d * (0.23 + t * 0.0175) + 0.95, h + 0.4, 0.9, 0.5, 0.9, i % 2 ? AMBER : [255, 236, 190], LAMP)); }],
  ],
  pump: [
    [1, (P, l, t, w, d) => { flood(P, -w * 0.43, -d * 0.4, 12); barrels(P, w * 0.29, d * 0.27, 3, ORANGE); man(P, -w * 0.25, d * 0.27, ORANGE); stain(P, 0, d * 0.2, 2.6); stain(P, -w * 0.2, -d * 0.05, 1.8); pipe(P, [[-w * 0.2, 0.9, 0], [-w * 0.2, 0.9, -d * 0.2], [-w * 0.05, 0.9, -d * 0.25]], YELLOW, 0.5); }],
    [2, (P, l, t, w, d) => { b(P, -w * 0.31, d * 0.1, 0, 3.8, 3, 3.6, WHITE, METAL, RED); b(P, -w * 0.31, d * 0.1 + 1.6, 1.8, 1, 0.2, 1.2, YELLOW); }],
    [3, (P, l, t, w, d) => { tanker(P, 1, d * 0.32, RED); }],
    [4, (P, l, t, w, d) => { crates(P, -w * 0.4, d * 0.34, 3); man(P, w * 0.16, -d * 0.12, BLUE); pipe(P, [[-w * 0.17, 2.6, -d * 0.255], [w * 0.17, 2.6, -d * 0.255]], CAP, 0.5); }],
    [5, (P, l, t, w, d) => { flood(P, w * 0.43, d * 0.4, 12); each(3, (i) => tires(P, w * 0.42, -d * 0.4 + i * 3.4, 2)); }],
    [7, (P, l, t, w, d) => { mast(P, w * 0.41, -d * 0.36, 0, 20); }],
  ],
  refinery: [
    [1, (P, l, t, w, d) => { const n = [3, 4, 5, 6][t], r = min(w * 0.033, d * 0.078), H = 25 + l * 2.25 + t * 2.5; each(n, (i) => { const x = -w * 0.39 + w * 0.495 * i / (n - 1), rr = r * [1.05, 0.78, 1.14, 0.85, 1, 0.8][i], h = H * [0.86, 0.68, 1, 0.76, 0.92, 0.81][i], v = -d * 0.205; ladder(P, x, v + rr + 0.6, 0, h - 3); for (const k of [0.45, 0.8]) { P.tank(x, v, rr + 1.3, h * k, h * k + 0.5, DARK, 8); each(4, (j) => b(P, x + cos(j * PI / 2 + 0.78) * (rr + 1.1), v + sin(j * PI / 2 + 0.78) * (rr + 1.1), h * k + 0.5, 0.75, 0.75, 1, AMBER, LAMP)); } b(P, x, v, h + 0.1, 0.9, 0.9, 1, RED, LAMP); if (i % 2) P.puff(x, h + 1.4, v, 1.7); }); }],
    [1, (P, l, t, w, d) => { const y = 9 + t * 1.5 + 2; rail(P, -w * 0.415, d * 0.175, w * 0.145, d * 0.175, y); man(P, -w * 0.2, d * 0.14, ORANGE, WHITE, y); man(P, w * 0.02, d * 0.14, ORANGE, WHITE, y); man(P, -w * 0.12, d * 0.28, BLUE); man(P, w * 0.12, d * 0.3, ORANGE); stain(P, w * 0.02, d * 0.31, 2.4); }],
    [2, (P, l, t, w, d) => { tanker(P, w * 0.02, d * 0.36, P.own); const r = min(w * 0.078, d * 0.17); ladder(P, w * 0.285 - r * 0.9, d * 0.185 + r * 0.75, 0, 10 + l * 0.9); }],
    [3, (P, l, t, w, d) => { flood(P, -w * 0.46, d * 0.42, 14); flood(P, w * 0.46, d * 0.42, 14); barrels(P, -w * 0.44, d * 0.17, 6, BLUE); }],
    [4, (P, l, t, w, d) => { const y = 2.4; pipe(P, [[w * 0.145, y, d * 0.1], [w * 0.21, y, d * 0.1], [w * 0.21, y, -d * 0.2], [w * 0.27, y, -d * 0.2]], ORANGE, 0.8); pipe(P, [[w * 0.145, y + 2, d * 0.14], [w * 0.23, y + 2, d * 0.14]], BLUE, 0.7); }],
    [5, (P, l, t, w, d) => { box20(P, w * 0.37, -d * 0.4, TEAL); box20(P, w * 0.25, -d * 0.4, ORANGE); crates(P, -w * 0.42, -d * 0.4, 5); }],
    [6, (P, l, t, w, d) => { pickup(P, w * 0.4, d * 0.34, WHITE); mast(P, w * 0.44, d * 0.15, 0, 22); }],
    [8, (P, l, t, w, d) => { P.drum([-w * 0.1, 3.2, -d * 0.4], [w * 0.08, 3.2, -d * 0.4], 2.6, WHITE, 12); P.drum([-w * 0.06, 3.2, -d * 0.4], [-w * 0.03, 3.2, -d * 0.4], 2.68, P.own, 12); }],
  ],
  any: [
    [1, (P, l, t, w, d) => { flood(P, -w * 0.43, -d * 0.42, 12); man(P, w * 0.2, d * 0.41, ORANGE); man(P, w * 0.25, d * 0.4, P.own, DARK); crates(P, -w * 0.42, d * 0.35, 3); }],
    [3, (P, l, t, w, d) => { barrels(P, w * 0.35, d * 0.36, 3); }],
    [5, (P, l, t, w, d) => { flood(P, w * 0.43, d * 0.42, 12); guard(P, -w * 0.2, d * 0.42); }],
    [7, (P, l, t, w, d) => { mast(P, w * 0.42, -d * 0.4, 0, 20); }],
  ],
};
export function dress(P, type, l, w, d) {
  if (type === 'wall') return;
  const f = FRAME[type], Q = f ? frame(P, w, d, ...f) : P, W = f ? f[0] : w, D = f ? f[1] : d, top = P.top;
  for (const [need, draw] of DRESS[type] || DRESS.any) if (l >= need) draw(Q, l, tier(l), W, D);
  P.top = top; // thin masts and lamps don't lift the labels
}

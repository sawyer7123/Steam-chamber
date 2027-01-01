// What stands on a real Lloydminster block, which buildings fit on its lots, and clearing the old houses away where a base stands.
import { cos, hypot, sin } from './exact.js'; // the same on every phone, so a buddy's fight plays out the same on yours
import { inside, chunks, hidden, hooks, buildChunk, redraw, world } from './map.js';
const trees = new Map();
function footprints(ring) {
  // every real building whose middle is inside the block
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (const [x, z] of ring) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, -z);
    y1 = Math.max(y1, -z);
  }
  const out = [];
  for (const c of chunks.values())
    if (c.raw && c.x + 300 > x0 && c.x - 300 < x1 && c.y + 300 > y0 && c.y - 300 < y1)
      for (const raw of c.raw) {
        const x = raw[6][0] / 10,
          y = raw[6][1] / 10;
        if (!inside(ring, x, -y, 0)) continue;
        const P = [];
        for (let i = 0; i < raw[4].length; i += 2) P.push([raw[4][i] / 10, -raw[4][i + 1] / 10]);
        let a = 0;
        for (let i = 0; i < P.length; i++) {
          const q = P[(i + 1) % P.length];
          a += P[i][0] * q[1] - q[0] * P[i][1];
        }
        out.push({ raw, c, x, y, P, area: Math.abs(a) / 2, kind: world.kinds[raw[0]], h: raw[2] / 10 });
      }
  return out;
}
export function survey(i) {
  const t = world.turf.tiles[i];
  return t ? footprints(t.ring) : [];
} // every real building in a neighbourhood
export function houses(list, C = 3) {
  // the houses still standing around a base, as squares nobody can walk through
  const x0 = Math.min(...list.map((b) => b.x)) - 90,
    x1 = Math.max(...list.map((b) => b.x)) + 90,
    y0 = Math.min(...list.map((b) => b.y)) - 90,
    y1 = Math.max(...list.map((b) => b.y)) + 90,
    w = Math.ceil((x1 - x0) / C),
    h = Math.ceil((y1 - y0) / C),
    s = new Uint8Array(w * h),
    gone = new Set(list.flatMap((b) => (b.r ? under(b.r) : [])));
  for (const c of chunks.values())
    if (c.raw && c.x + 340 > x0 && c.x - 340 < x1 && c.y + 340 > y0 && c.y - 340 < y1)
      for (const raw of c.raw) {
        const X = raw[6][0] / 10,
          Y = raw[6][1] / 10;
        if (gone.has(raw) || X < x0 - 60 || X > x1 + 60 || Y < y0 - 60 || Y > y1 + 60) continue;
        const P = [];
        for (let i = 0; i < raw[4].length; i += 2) P.push([raw[4][i] / 10, -raw[4][i + 1] / 10]);
        const a0 = Math.max(0, Math.floor((Math.min(...P.map((p) => p[0])) - 1 - x0) / C)),
          a1 = Math.min(w - 1, Math.floor((Math.max(...P.map((p) => p[0])) + 1 - x0) / C)),
          b0 = Math.max(0, Math.floor((Math.min(...P.map((p) => -p[1])) - 1 - y0) / C)),
          b1 = Math.min(h - 1, Math.floor((Math.max(...P.map((p) => -p[1])) + 1 - y0) / C));
        for (let j = b0; j <= b1; j++)
          for (let i = a0; i <= a1; i++) {
            const x = x0 + (i + 0.5) * C,
              y = y0 + (j + 0.5) * C;
            if (list.some((b) => hypot(b.x - x, b.y - y) < 15)) continue;
            if (inside(P, x, -y, 0) || edgePts(P).some((p) => hypot(p[0] - x, -p[1] - y) < 1.3)) s[j * w + i] = 1;
          }
      }
  return { x: x0, y: y0, w, h, c: C, s };
}
const axes = (a) => {
  const r = (a * Math.PI) / 180;
  return [cos(r), sin(r)];
};
const corners = (r, g = 0) => {
  const [c, s] = axes(r.a),
    w = r.w / 2 + g,
    d = r.d / 2 + g;
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([u, v]) => [r.x + u * c - v * s, -(r.y + u * s + v * c)]);
};
const inRect = (r, x, y, g) => {
  const [c, s] = axes(r.a),
    dx = x - r.x,
    dy = y - r.y;
  return Math.abs(dx * c + dy * s) < r.w / 2 + g && Math.abs(-dx * s + dy * c) < r.d / 2 + g;
};
function edgePts(P, step = 2) {
  const o = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      n = Math.max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) o.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  });
  return o;
}
const hits = (r, P, g) => {
  const E = edgePts(corners(r, g));
  return E.some(([x, z]) => inside(P, x, z, 0)) || edgePts(P).some(([x, z]) => inRect(r, x, -z, g));
};
const seen = new Map();
export function under(r) {
  // the real buildings a big new one stands on
  const key = `${r.x.toFixed(1)}|${r.y.toFixed(1)}|${r.w}`;
  let L = seen.get(key);
  if (L) return L;
  L = [];
  const R = hypot(r.w, r.d) / 2;
  for (const c of chunks.values())
    if (c.raw && Math.abs(c.x - r.x) < 340 + R && Math.abs(c.y - r.y) < 340 + R)
      for (const raw of c.raw) {
        const x = raw[6][0] / 10,
          y = raw[6][1] / 10;
        if (hypot(x - r.x, y - r.y) > R + 60) continue;
        if (inRect(r, x, y, 2)) {
          L.push(raw);
          continue;
        }
        const P = [];
        for (let i = 0; i < raw[4].length; i += 2) P.push([raw[4][i] / 10, -raw[4][i + 1] / 10]);
        if (hits(r, P, -1)) L.push(raw);
      }
  seen.set(key, L);
  return L;
}
export const war = { hide: new Set(), rects: [] };

export function clear() {
  // hide the houses, trees and parked cars that stood where bases are now
  const want = war.hide,
    touched = new Set();
  for (const c of chunks.values())
    if (c.raw)
      for (const b of c.raw)
        if (want.has(b) !== hidden.has(b)) {
          if (want.has(b)) hidden.add(b);
          else hidden.delete(b);
          touched.add(c);
        }
  touched.forEach(buildChunk);
  clearGreen(war.rects);
  redraw();
}
function clearGreen(rects) {
  for (const [m, a] of trees) {
    m.geometry.attributes.inst.array.set(a);
    m.geometry.attributes.inst.needsUpdate = true;
  }
  trees.clear();
  if (!rects.length) return;
  for (const r of rects) {
    // the part of the lot to clear, worked out once
    const f = Math.max(0, r.f || 0),
      t = (r.a * Math.PI) / 180;
    r.R = { x: r.x - (sin(t) * f) / 2, y: r.y + (cos(t) * f) / 2, a: r.a, w: r.w, d: r.d + f, q: Math.max(r.w, r.d + f) + 6 };
  }
  for (const c of chunks.values()) green(c, rects);
}
function green(c, rects) {
  const near = rects.filter((r) => r.R && Math.abs(r.x - c.x) < 310 && Math.abs(r.y - c.y) < 310);
  if (!near.length) return;
  for (const [m, tree] of [
    [c.t, true],
    [c.c, false],
  ]) {
    if (!m) continue;
    const at = m.geometry.attributes.inst,
      a = at.array;
    let kept = null;
    for (let i = 0; i < a.length; i += 4) {
      const g = tree ? 1.2 + a[i + 3] * 0.55 : 1;
      if (
        !near.some(
          ({ R, thin }) => Math.abs(R.x - a[i]) < R.q && Math.abs(R.y + a[i + 1]) < R.q && inRect(R, a[i], -a[i + 1], thin ? Math.min(g, 1.6) : g),
        )
      )
        continue;
      kept ||= a.slice();
      a[i] = 1e6;
    }
    if (kept) {
      trees.set(m, kept);
      at.needsUpdate = true;
    }
  }
}
// in a city the trees and cars of a square stand up when you come near, and are put away again when you leave
hooks.stood = (c) => green(c, war.rects);
hooks.fell = (c) => (trees.delete(c.t), trees.delete(c.c));

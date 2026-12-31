// What stands on a real Lloydminster block, which buildings fit on its lots, and clearing the old houses away where a base stands.
import { inside, chunks, hidden, buildChunk, redraw, world } from './map.js';
const trees = new Map();
function footprints(ring) { // every real building whose middle is inside the block
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, -z); y1 = Math.max(y1, -z); }
  const out = [];
  for (const c of chunks.values()) if (c.raw && c.x + 300 > x0 && c.x - 300 < x1 && c.y + 300 > y0 && c.y - 300 < y1) for (const raw of c.raw) {
    const x = raw[6][0] / 10, y = raw[6][1] / 10; if (!inside(ring, x, -y, 0)) continue;
    const P = []; for (let i = 0; i < raw[4].length; i += 2) P.push([raw[4][i] / 10, -raw[4][i + 1] / 10]);
    let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; }
    out.push({ raw, c, x, y, P, area: Math.abs(a) / 2, kind: world.kinds[raw[0]], h: raw[2] / 10 });
  }
  return out;
}
export function survey(i) { const t = world.turf.tiles[i]; return t ? footprints(t.ring) : []; } // every real building in a neighbourhood
const axes = (a) => { const r = (a * Math.PI) / 180; return [Math.cos(r), Math.sin(r)]; };
const corners = (r, g = 0) => { const [c, s] = axes(r.a), w = r.w / 2 + g, d = r.d / 2 + g; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [r.x + u * c - v * s, -(r.y + u * s + v * c)]); };
const inRect = (r, x, y, g) => { const [c, s] = axes(r.a), dx = x - r.x, dy = y - r.y; return Math.abs(dx * c + dy * s) < r.w / 2 + g && Math.abs(-dx * s + dy * c) < r.d / 2 + g; };
function edgePts(P, step = 2) { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 0; k < n; k++) o.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); }); return o; }
const hits = (r, P, g) => { const E = edgePts(corners(r, g)); return E.some(([x, z]) => inside(P, x, z, 0)) || edgePts(P).some(([x, z]) => inRect(r, x, -z, g)); };
const seen = new Map();
export function under(r) { // the real buildings a big new one stands on
  const key = `${r.x.toFixed(1)}|${r.y.toFixed(1)}|${r.w}`; let L = seen.get(key); if (L) return L; L = []; const R = Math.hypot(r.w, r.d) / 2;
  for (const c of chunks.values()) if (c.raw && Math.abs(c.x - r.x) < 340 + R && Math.abs(c.y - r.y) < 340 + R) for (const raw of c.raw) { const x = raw[6][0] / 10, y = raw[6][1] / 10; if (Math.hypot(x - r.x, y - r.y) > R + 60) continue; if (inRect(r, x, y, 2)) { L.push(raw); continue; } const P = []; for (let i = 0; i < raw[4].length; i += 2) P.push([raw[4][i] / 10, -raw[4][i + 1] / 10]); if (hits(r, P, -1)) L.push(raw); }
  seen.set(key, L); return L;
}
export const war = { hide: new Set(), rects: [] };

export function clear() { // hide the houses, trees and parked cars that stood where bases are now
  const want = war.hide, touched = new Set(); for (const c of chunks.values()) if (c.raw) for (const b of c.raw) if (want.has(b) !== hidden.has(b)) { if (want.has(b)) hidden.add(b); else hidden.delete(b); touched.add(c); }
  touched.forEach(buildChunk); clearGreen(war.rects); redraw();
}
function clearGreen(rects) {
  for (const [m, a] of trees) { m.geometry.attributes.inst.array.set(a); m.geometry.attributes.inst.needsUpdate = true; } trees.clear(); if (!rects.length) return;
  for (const c of chunks.values()) { if (!rects.some((r) => Math.abs(r.x - c.x) < 310 && Math.abs(r.y - c.y) < 310)) continue;
    for (const [m, tree] of [[c.t, true], [c.c, false]]) { if (!m) continue; const at = m.geometry.attributes.inst, a = at.array; let kept = null;
      for (let i = 0; i < a.length; i += 4) { const g = tree ? 1.2 + a[i + 3] * 0.55 : 1; if (!rects.some((r) => { const f = Math.max(0, r.f || 0), t = (r.a * Math.PI) / 180, R = { x: r.x - (Math.sin(t) * f) / 2, y: r.y + (Math.cos(t) * f) / 2, a: r.a, w: r.w, d: r.d + f }; return inRect(R, a[i], -a[i + 1], g); })) continue; kept ||= a.slice(); a[i] = 1e6; }
      if (kept) { trees.set(m, kept); at.needsUpdate = true; } } }
}
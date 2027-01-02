// What stands on a real Lloydminster block, which buildings fit on its lots, and clearing the old houses away where a base stands.
import { cos, sin } from './exact.js'; // the same on every phone, so a buddy's fight plays out the same on yours
import { chunks, hidden, hooks, buildChunk, redraw } from './map.js';
import { inRect } from './plots.js';
export const war = { hide: [], rects: [] }; // hide: the real houses a base stands on, [square, number in it]
export function clear() {
  // hide the houses, trees and parked cars that stood where bases are now
  const now = new Map();
  for (const [k, n] of war.hide) now.has(k) ? now.get(k).add(n) : now.set(k, new Set([n]));
  for (const k of new Set([...now.keys(), ...hidden.keys()])) {
    const a = hidden.get(k),
      b = now.get(k);
    if (a && b && a.size === b.size && [...a].every((n) => b.has(n))) continue;
    b ? hidden.set(k, b) : hidden.delete(k);
    if (chunks.has(k)) buildChunk(chunks.get(k));
  }
  clearGreen(war.rects);
  redraw();
}
const kept = new Map(); // a square's trees or cars -> how they stood before anything was built there
function clearGreen(rects) {
  for (const r of rects) {
    // the part of the lot to clear, worked out once
    const f = Math.max(0, r.f || 0),
      t = (r.a * Math.PI) / 180;
    r.R = { x: r.x - (sin(t) * f) / 2, y: r.y + (cos(t) * f) / 2, a: r.a, w: r.w, d: r.d + f, q: Math.max(r.w, r.d + f) + 6 };
  }
  for (const c of chunks.values()) green(c, rects);
}
function green(c, rects) {
  if (!c.t && !c.c) return;
  const near = rects.filter((r) => r.R && Math.abs(r.x - c.x) < 310 && Math.abs(r.y - c.y) < 310),
    key = near.length ? near.map((r) => `${r.x.toFixed(1)},${r.y.toFixed(1)},${r.w.toFixed(1)},${r.thin || 0}`).join() : '';
  for (const [m, tree] of [
    [c.t, true],
    [c.c, false],
  ]) {
    if (!m || (m.userData.cut || '') === key) continue;
    m.userData.cut = key;
    const at = m.geometry.attributes.inst,
      a = at.array,
      was = kept.get(m);
    if (was) a.set(was);
    else kept.set(m, a.slice());
    for (let i = 0; i < a.length; i += 4) {
      const g = tree ? 1.2 + a[i + 3] * 0.55 : 1;
      if (near.some(({ R, thin }) => Math.abs(R.x - a[i]) < R.q && Math.abs(R.y + a[i + 1]) < R.q && inRect(R, a[i], -a[i + 1], thin ? Math.min(g, 1.6) : g))) a[i] = 1e6;
    }
    at.needsUpdate = true;
  }
}
// in a city the trees and cars of a square stand up when you come near, and are put away again when you leave
hooks.stood = (c) => green(c, war.rects);
hooks.fell = (c) => (kept.delete(c.t), kept.delete(c.c));

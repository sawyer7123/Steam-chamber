import { road } from './road.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const runLen = (P) => P.reduce((a, p, k) => (k ? a + Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]) : 0), 0);
export function street(net, from, at) { // the way there, ending on a straight piece of street beside the target; tail = metres of that street past the meeting point
  let best = null; for (const l of net.L) { if (l.len < 80) continue; const m = l.p[l.p.length >> 1], a = l.p[0], b = l.p.at(-1), c = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }, bend = l.len / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); const v = Math.min(dist(c, at), Math.hypot(m[0] - at.x, m[1] - at.y)) + (bend - 1) * 400; if (!best || v < best.v - 0.01) best = { v, l: [l] }; else if (v < best.v + 0.01) best.l.push(l); }
  const ways = best.l.map((l) => { const head = road(net, from, net.N[l.from]); return { p: [...head, ...l.p.slice(head.length ? 1 : 0)], tail: Math.min(l.len * 0.45, l.len - 50) }; }).sort((x, y) => runLen(x.p) - runLen(y.p)); return ways[0];
}

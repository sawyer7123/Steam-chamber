const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function road(net, a, b) { // quickest way along real streets
  const near1 = (p) => { let k = 0, d = 1e9; net.N.forEach((n, i) => { const e = dist(n, p); if (n.out.length && e < d) { d = e; k = i; } }); return k; }, s = near1(a), t = near1(b), D = new Map([[s, 0]]), via = new Map(), open = new Set([s]);
  while (open.size) { let u, m = 1e9; for (const k of open) if (D.get(k) < m) { m = D.get(k); u = k; } open.delete(u); if (u === t) break; if (m > 3000) break; for (const l of net.N[u].out) { const e = m + l.len; if (e < (D.get(l.to) ?? 1e9)) { D.set(l.to, e); via.set(l.to, l); open.add(l.to); } } }
  const L = []; for (let k = t; via.has(k) && k !== s; k = via.get(k).from) L.unshift(via.get(k)); const P = []; for (const l of L) for (const p of l.p) if (!P.length || Math.hypot(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) > 0.5) P.push(p); return P;
}


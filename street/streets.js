// The streets of the town and the lamps along them, for everybody who needs them: where a base can stand (base.js), the light on the road (look.js), traffic (fx.js),
// convoys (convoy.js). A town's streets come in one part, a city's square by square, and streets cut at the edge of a square join up again here.
export const parts = new Map(); // key -> { key, rank, n: corners in fifths of a metre, e: [from, to, class, half the width in 0.1 m, 1 highway + 2 bridge, how many points between, the points] in one row, box }
const tell = [],
  knot = new Map(); // the same corner in two squares -> who has it: [[part, number, x, y in fifths], …]
export const on = (f) => {
  // f(part, here?): a part has come in or has gone. Those that are here already come first
  for (const p of parts.values()) f(p, true);
  tell.push(f);
};
export function lay(key, rank, { n, e, rim = [] }, box) {
  const p = { key, rank, n, e, rim, box, rev: 0 };
  for (let i = 0; i < rim.length; i += 3) {
    const k = `${Math.round(rim[i + 1] / 4)}_${Math.round(rim[i + 2] / 4)}`,
      q = rim[i];
    if (!knot.has(k)) knot.set(k, []);
    const L = knot.get(k);
    L.push([p, q, n[q * 2], n[q * 2 + 1]]);
    // the square closest to the middle of the map says where exactly it lies, whichever came in first: a base has to stand in the same place every time
    const [, , x, y] = L.reduce((a, b) => (b[0].rank < a[0].rank ? b : a));
    for (const [o, m] of L)
      if (o.n[m * 2] !== x || o.n[m * 2 + 1] !== y) {
        o.n[m * 2] = x;
        o.n[m * 2 + 1] = y;
        o.rev++;
      }
  }
  parts.set(key, p);
  for (const f of tell) f(p, true);
}
export function hand(p) {
  // a part as the page already has it (planner-thread.js)
  parts.set(p.key, p);
  for (const f of tell) f(p, true);
}
export function lift(key) {
  const p = parts.get(key);
  if (!p) return;
  parts.delete(key);
  for (let i = 0; i < p.rim.length; i += 3) {
    const k = `${Math.round(p.rim[i + 1] / 4)}_${Math.round(p.rim[i + 2] / 4)}`,
      L = (knot.get(k) || []).filter((q) => q[0] !== p);
    L.length ? knot.set(k, L) : knot.delete(k);
  }
  for (const f of tell) f(p, false);
}
export function pack({ n, e }) {
  // roads.json in the same shape: [from, to, class, points between, half the width, highway, bridge]
  const o = [];
  for (const [a, b, c, m, w, h, r] of e) o.push(a, b, c, w || 0, (h ? 1 : 0) + (r ? 2 : 0), m.length / 2, ...m);
  return { n: Int32Array.from(n), e: Int32Array.from(o) };
}
export function each(p, f) {
  // every street of a part: f(from, to, class, half width in 0.1 m (0: not known), 1 highway + 2 bridge, [x, y, x, y, …] in fifths of a metre)
  const { n, e } = p;
  for (let i = 0; i < e.length; ) {
    const a = e[i],
      b = e[i + 1],
      m = e[i + 5] * 2,
      P = new Array(m + 4);
    P[0] = n[a * 2];
    P[1] = n[a * 2 + 1];
    for (let k = 0; k < m; k++) P[k + 2] = e[i + 6 + k];
    P[m + 2] = n[b * 2];
    P[m + 3] = n[b * 2 + 1];
    f(a, b, e[i + 2], e[i + 3], e[i + 4], P);
    i += 6 + m;
  }
}
export function whole(keys) {
  // these parts as one town, the way roads.json has it (convoy.js)
  const n = [],
    e = [],
    at = new Map(),
    spot = new Map();
  for (const key of keys) {
    const p = parts.get(key);
    if (!p) continue;
    const no = new Map(),
      cut = new Map();
    for (let i = 0; i < p.rim.length; i += 3) cut.set(p.rim[i], `${Math.round(p.rim[i + 1] / 4)}_${Math.round(p.rim[i + 2] / 4)}`);
    const node = (q) => {
      if (no.has(q)) return no.get(q);
      const k = cut.get(q);
      let m = k && spot.get(k);
      if (m === undefined) {
        m = n.length / 2;
        n.push(p.n[q * 2], p.n[q * 2 + 1]);
        if (k) spot.set(k, m);
      }
      no.set(q, m);
      return m;
    };
    each(p, (a, b, c, w, t, P) => e.push([node(a), node(b), c, P.slice(2, -2), w, t & 1, t & 2]));
  }
  return { n, e, at };
}

let done = null;
export const home = new Promise((r) => (done = r)); // the streets round your base are in: the keys of their parts
export const settled = (keys) => done(keys);

// ---------- lamps ----------
export let lamps = null; // { p: x, height, z in metres, k: what kind, net } (land.js, lamps)
const lit = new Map(),
  wait = [];
export function light(q) {
  lamps = q;
  for (let i = 0; i < q.net.length; i += 4) lit.set((q.net[i] + 512) * 1024 + q.net[i + 1] + 512, [q.net[i + 2], q.net[i + 3]]);
  for (const f of wait.splice(0)) f(q);
}
export const onLamps = (f) => (lamps ? f(lamps) : wait.push(f));
export function lampsNear(x, z, r, f) {
  // f(x, height, z, kind) for every lamp in the square r metres round x, z
  if (!lamps) return;
  const { p, k } = lamps;
  for (let i = Math.floor((x - r) / 512); i * 512 < x + r; i++)
    for (let j = Math.floor((-z - r) / 512); j * 512 < -z + r; j++) {
      const c = lit.get((i + 512) * 1024 + j + 512);
      if (c) for (let n = c[0]; n < c[1]; n++) if (Math.abs(p[n * 3] - x) < r && Math.abs(p[n * 3 + 2] - z) < r) f(p[n * 3], p[n * 3 + 1], p[n * 3 + 2], k[n]);
    }
}

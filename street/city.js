// A city is too big for one map, so it is kept in squares of 2 km (city.js). Your phone fetches the five by five squares around your own street,
// puts them together as one town, paints the ground itself (paint.js) and picks the 86 streets you fight over around your home.
import { TOWN, VISIT, file, id } from './towns.js';

const C = TOWN.city,
  S = 2048,
  N = 2, // squares each way round the middle one
  KIND = ['house', 'row', 'apt', 'mobile', 'shed', 'metal', 'flat', 'tank', 'unit', 'stack', 'rack', 'bin'],
  USE = ['', 'church', 'school', 'hospital', 'fire', 'civic', 'motel', 'gas', 'auto', 'bank', 'big', 'food', 'corner', 'office', 'condo'],
  TONE = [[232, 232, 230], [226, 227, 228], [196, 199, 202], [150, 154, 158], [86, 90, 95], [58, 62, 68], [50, 54, 60], [120, 34, 32], [44, 66, 104], [98, 82, 64], [62, 80, 72]],
  AT = `pcw-${id}.at`;
const fetched = async (f) => {
    for (let t = 0; ; t++)
      try {
        const r = await fetch(file(f));
        if (!r.ok) throw new Error(`${f} ${r.status}`);
        return await r.arrayBuffer();
      } catch (e) {
        if (t > 3) throw e;
        await new Promise((r) => setTimeout(r, 600 * (t + 1)));
      }
  },
  unpack = (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json(),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  get = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  };
const fits = ([i, j]) => [clamp(i, N, C.nx - 1 - N), clamp(j, N, C.ny - 1 - N)];
export const cellOf = (x, y) => fits([Math.floor((x - C.gx) / S), Math.floor((y - C.gy) / S)]); // city metres -> square
const book = fetched('codes.bin').then(unpack),
  loose = fetch(file('gaps.bin')).then((r) => (r.ok ? r.arrayBuffer().then(unpack) : [])).catch(() => []); // blocks for the houses the city's own blocks left out. prettier-ignore

// ---------- where you are ----------
export let here = null, // the middle square
  mid = null; // its middle, in city metres: 0, 0 on the map you see
const settled = (async () => {
  let to = null;
  try {
    const c = sessionStorage.getItem('pcw-code'),
      p = JSON.parse(sessionStorage.getItem('pcw-spot') || 'null');
    if (VISIT) to = cellOf(VISIT.base.X, VISIT.base.Y); // a buddy's street, and always the same squares round it on every phone
    else if (p) to = cellOf(p.X, p.Y);
    else if (c) {
      const d = await book,
        L = d.f[c.slice(0, 3)] || [],
        q = L.find((v) => v[0] === c.slice(3)) || L[L.length >> 1];
      if (q) to = cellOf(q[1], q[2]);
    }
  } catch {
    /* no such code, or a private window */
  }
  const was = get(AT);
  if (!to && Array.isArray(was) && was.length === 2 && was.every(Number.isInteger)) to = fits(was);
  here = to || fits(C.at);
  mid = [C.gx + (here[0] + 0.5) * S, C.gy + (here[1] + 0.5) * S];
  return here;
})();
export const stay = (at = here) => {
  // from now on the map opens here
  try {
    localStorage.setItem(AT, JSON.stringify(at));
  } catch {
    /* private window */
  }
};
export const there = async (q) => {
  // can we go there? With no signal only the parts of the city you have been to are on the phone
  const [i, j] = cellOf(q.x + mid[0], q.y + mid[1]);
  try {
    return (await fetch(file(`c_${i}_${j}.bin`))).ok;
  } catch {
    return false;
  }
};
export function hop(q) {
  // a street too far from the middle of this map: open the map again around it
  try {
    sessionStorage.setItem('pcw-spot', JSON.stringify({ X: q.x + mid[0], Y: q.y + mid[1], st: q.st, code: q.code }));
  } catch {
    return false;
  }
  location.reload();
  return true;
}
export function landed() {
  // the street you picked before the map opened again, in this map's own metres
  try {
    const p = JSON.parse(sessionStorage.getItem('pcw-spot') || 'null');
    sessionStorage.removeItem('pcw-spot');
    return p && { x: Math.round(p.X - mid[0]), y: Math.round(p.Y - mid[1]), st: String(p.st || ''), code: String(p.code || '') };
  } catch {
    return null;
  }
}
export const REACH = 1900; // a home stays at least this close to the middle, so there is town on every side of it

// ---------- the painter ----------
let man = null,
  own = null,
  ask = 0;
const wait = new Map();
function hire() {
  try {
    if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap) return;
    const w = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: m }) => {
      const q = wait.get(m.n);
      wait.delete(m.n);
      if (q) m.bad ? q.no(new Error(m.bad)) : q.ok([m.a, m.b]);
    };
    w.onerror = () => {
      // no worker here after all: paint on the page
      man = null;
      for (const [n, q] of wait) (wait.delete(n), paint(...q.a).then(q.ok, q.no));
    };
    man = w;
  } catch {
    man = null;
  }
}
const kept = []; // the squares as they came, for painting on the page if it comes to that
async function self() {
  const { Painter } = await import('./paint.js'),
    P = new Painter();
  for (const k of kept) await P.add(k.id, k.buf.slice(0), k.X, k.Y);
  return P;
}
export async function paint(...a) {
  // west, south, size (metres), dots, dots of light, seen from far up
  await Promise.all(near(a[0], a[1], a[2]));
  if (man)
    return new Promise((ok, no) => {
      wait.set(++ask, { ok, no, a });
      man.postMessage({ n: ask, paint: a });
    });
  await all;
  return (await (own ??= self())).paint(...a);
}
const high = new Map(); // 'i_j' counted from the corner -> two small pictures of that square from high up, made when the city was packed
export async function far(i, j) {
  const V = high.get(`${i}_${j}`);
  high.delete(`${i}_${j}`);
  return V ? Promise.all(V.map((b) => createImageBitmap(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: 'image/webp' })))) : null;
}
const coming = new Map(); // 'i_j' -> the painter has this square
const near = (x, y, size) => {
  const L = [];
  for (const [k, p] of coming) {
    const [X, Y] = k.split('_').map(Number);
    if (X < x + size + 60 && X + S > x - 60 && Y < y + size + 60 && Y + S > y - 60) L.push(p);
  }
  return L;
};

// ---------- the squares become one town ----------
const steps = (a, k, n, X, Y) => {
  const o = new Array(n * 2);
  for (let i = 0; i < n * 2; i += 2) {
    X += a[k + i];
    Y += a[k + i + 1];
    o[i] = X;
    o[i + 1] = Y;
  }
  return o;
};
let step = () => {};
export const progress = (f) => (step = f);
const all = settled.then(async () => {
  hire();
  const Q = [];
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) Q.push([here[0] + i, here[1] + j, i, j]);
  Q.sort((a, b) => Math.hypot(a[2], a[3]) - Math.hypot(b[2], b[3]));
  const D = [];
  await Promise.all(
    Q.map(([i, j, a, b], n) => {
      const X = a * S - S / 2,
        Y = b * S - S / 2,
        p = fetched(`c_${i}_${j}.bin`).then(async (buf) => {
          kept.push({ id: `${i}_${j}`, buf, X: X * 10, Y: Y * 10 });
          if (man) man.postMessage({ add: `${i}_${j}`, buf: buf.slice(0), X: X * 10, Y: Y * 10 });
          return buf;
        });
      coming.set(`${X}_${Y}`, p);
      return p.then(unpack).then((d) => {
        D[n] = { d, X: X * 10, Y: Y * 10 };
        if (d.V) high.set(`${a + N}_${b + N}`, d.V);
        d.V = null;
        step(1 / Q.length);
      });
    }),
  );
  return build(D);
});
const SIGHTS = { calgary: () => import('./marks-calgary.js'), edmonton: () => import('./marks-edmonton.js') };
async function build(D) {
  const M = SIGHTS[id] ? (await SIGHTS[id]()).sights(mid, S * (N + 0.5)) : null; // the landmarks that stand on this map
  const tiles = [],
    sections = [],
    at = new Map(),
    sec = new Map(),
    rest = () => new Promise((r) => setTimeout(r));
  for (const { d, X, Y } of D)
    for (const z of d.Z) {
      if (!sec.has(z.s)) {
        sec.set(z.s, sections.length);
        sections.push({ name: z.s, c: [0, 0], n: 0, b: 0 });
      }
      at.set(z.i, tiles.length);
      tiles.push({
        id: z.i,
        p: steps(z.p, 0, z.p.length / 2, X, Y),
        s: sec.get(z.s),
        n: z.h,
        a: z.a,
        st: z.t,
        c: [z.c[0] + X, z.c[1] + Y],
        g: z.g.map((g) => [g[0] + X / 10, g[1] + Y / 10, ...g.slice(2)]),
        b: z.r.map((r) => steps(r, 0, r.length / 2, X, Y)),
        k: z.r.length,
        name: z.n,
        nb: z.b,
        code: z.q,
      });
    }
  const whole = tiles.length;
  for (const t of tiles) {
    t.nb = t.nb.map((i) => at.get(i)).filter((i) => i != null);
    const q = sections[t.s],
      w = t.n + 1;
    q.c[0] += t.c[0] * w;
    q.c[1] += t.c[1] * w;
    q.b += w;
    q.n++;
  }
  for (const q of sections) q.c = q.c.map((v) => Math.round(v / q.b));
  // They come after all the others, because a saved game counts blocks from the front. No base stands on one; each goes with the land of the street next to it (lloyd.js)
  const late = new Map(),
    L = await loose,
    edge = S * (N + 0.5) * 10,
    [mx, my] = mid.map((v) => Math.round(v * 10));
  L.forEach(([p, n, a, c, nb], k) => {
    const o = tiles[nb.map((i) => at.get(i)).find((i) => i != null)];
    if (!o || Math.abs(c[0] - mx) > edge || Math.abs(c[1] - my) > edge) return;
    late.set(k, tiles.length);
    const ring = steps(p, 0, p.length / 2, -mx, -my);
    tiles.push({ gap: 1, p: ring, s: o.s, n, a, st: o.st.slice(0, 2), c: [c[0] - mx, c[1] - my], g: [], b: [ring], k: 1, name: o.name, nb: nb.map((i) => at.get(i)).filter((i) => i != null), code: o.code });
  });
  for (const [k, i] of late) {
    for (const j of L[k][5]) if (late.has(j)) tiles[i].nb.push(late.get(j));
    for (const j of tiles[i].nb) if (!tiles[j].nb.includes(i)) tiles[j].nb.push(i);
  }
  const buildings = [],
    trees = [],
    cars = [],
    lamps = [],
    nodes = [],
    edges = [],
    key = new Map(),
    lit = new Map(),
    node = (x, y) => {
      // streets that were cut at the edge of a square join up again
      const k = `${Math.round(x / 4)}_${Math.round(y / 4)}`;
      if (!key.has(k)) {
        key.set(k, nodes.length / 2);
        nodes.push(Math.round(x / 2), Math.round(y / 2));
      }
      return key.get(k);
    },
    run = (t, X, Y, f) => {
      if (!t || !t.length) return;
      let x = 0,
        y = 0;
      for (let i = 0; i < t[0].length; i++) {
        x += t[0][i];
        y += t[1][i];
        f(X / 10 + x / 5, Y / 10 + y / 5, t[2][i], t[3] && t[3][i]);
      }
    };
  for (const { d, X, Y } of D) {
    for (let a = d.B, i = 0; i < a.length; ) {
      const f = a[i],
        ox = X + a[i + 4],
        oy = Y + a[i + 5],
        nr = a[i + 6],
        R = [];
      let k = i + 7;
      for (let r = 0; r < nr; r++, k += 4) R.push([a[k], a[k + 1], a[k + 2], a[k + 3]]);
      const n = a[k],
        z = a[i + 1];
      buildings.push([f & 15, z ? (at.get(d.bz[z - 1]) ?? 4095) : 4095, a[i + 2], [150, 150, 146], steps(a, k + 1, n, ox, oy), a[i + 3] / 10, [ox, oy], nr ? R : 0, 0, (f >> 4) & 3, USE[f >> 6]]);
      M?.meet(buildings[buildings.length - 1]);
      i = k + 1 + n * 2;
    }
    run(d.T, X, Y, (x, y, r) => trees.push(x, y, (r % 100) / 10, r >= 100 ? 1 : 0));
    run(d.C, X, Y, (x, y, a, c) => cars.push(x, y, (a / 255) * Math.PI, c));
    run(d.L, X, Y, (x, y, k) => {
      // tunnels and bridges have a light every metre or two: one in nine metres is plenty
      const i = Math.floor(x / 9),
        j = Math.floor(y / 9);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of lit.get(`${i + a}_${j + b}`) || []) if (Math.hypot(q.x - x, q.z + y) < 9) return;
      if (M?.lit(x, y)) return;
      const q = { x, z: -y, h: k ? 10.5 : 7.5, k },
        c = `${i}_${j}`;
      lit.has(c) ? lit.get(c).push(q) : lit.set(c, [q]);
      lamps.push(q);
    });
    for (let a = d.E, i = 0; i < a.length; ) {
      const n = a[i + 4],
        P = steps(a, i + 5, n, X, Y),
        e = P.length;
      if (!(a[i + 2] & 4)) edges.push([node(P[0], P[1]), node(P[e - 2], P[e - 1]), a[i], P.slice(2, e - 2).map((v) => Math.round(v / 2)), a[i + 1], a[i + 2] & 1, a[i + 2] & 2]);
      i += 5 + n * 2;
    }
    await rest();
  }
  for (const [x, y] of M?.glow || []) lamps.push({ x, z: -y, h: 8, k: 2 });
  const near = [];
  for (let i = 0; i < (2 * N + 1) * 4; i++) for (let j = 0; j < (2 * N + 1) * 4; j++) near.push(`${i}_${j}`);
  return { near, turf: { tiles, sections }, buildings: { kinds: KIND, buildings }, scatter: { trees, cars, tone: TONE }, roads: { n: nodes, e: edges }, lamps: { list: lamps }, place: { core: core(), bridges: [], pins: M?.pins || [], marks: M?.marks() || [] }, town: (home) => campaign(tiles.slice(0, whole), sections, home), at };
}
const core = () => (C.core || []).map(([x, y, r]) => [x - mid[0], y - mid[1], r]).filter(([x, y, r]) => Math.hypot(x, y) < 7600 + r);

// ---------- the 86 streets around your home and their 8 sectors ----------
export function campaign(T, sections, home) {
  T = T.map((t) => ({ ...t, nb: t.nb.filter((j) => j < T.length) }));
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    c0 = T[home]?.c || [0, 0],
    dist = (i) => d2(T[i].c, c0),
    room = T.map((t) => t.g.reduce((a, g) => a + g[7].split('1').length - 1, 0)),
    ok = (i) => T[i].n >= 12 && room[i] >= 14,
    ids = T.map((_, i) => i),
    best = (L, f) => L.reduce((a, b) => (f(b) < f(a) ? b : a)),
    pick = new Set([T[home] ? home : best(ids.filter(ok), dist)]);
  while (pick.size < 86) {
    let F = new Set();
    for (const i of pick) for (const j of T[i].nb) if (!pick.has(j) && ok(j)) F.add(j);
    if (!F.size) for (const i of pick) for (const j of T[i].nb) for (const k of T[j].nb) if (!pick.has(k) && ok(k)) F.add(k); // only poor ground at the edge: step over it
    if (!F.size) {
      const L = ids.filter((i) => ok(i) && !pick.has(i)); // over the river or the freeway
      if (!L.length) break;
      F = new Set([best(L, dist)]);
    }
    pick.add(best([...F], dist));
  }
  const L = [...pick].sort((a, b) => dist(a) - dist(b) || a - b),
    nb = {};
  for (const i of L) nb[i] = T[i].nb.filter((j) => pick.has(j));
  const par = new Map(L.map((i) => [i, i])),
    root = (i) => {
      while (par.get(i) !== i) i = par.get(i);
      return i;
    };
  for (const i of L) for (const j of nb[i]) par.set(root(i), root(j));
  for (let n = 0; n < 86; n++) {
    // every street can be reached: the closest two on either side of a gap count as neighbours
    const a = L.filter((i) => root(i) === root(L[0])),
      b = L.filter((i) => root(i) !== root(L[0]));
    if (!b.length) break;
    let m = null;
    for (const i of a) for (const j of b) if (!m || d2(T[i].c, T[j].c) < m[2]) m = [i, j, d2(T[i].c, T[j].c)];
    nb[m[0]].push(m[1]);
    nb[m[1]].push(m[0]);
    par.set(root(m[1]), root(m[0]));
  }
  const K = 8;
  let cent = [T[L[0]].c];
  while (cent.length < K) cent.push(T[L.reduce((a, b) => (Math.min(...cent.map((c) => d2(T[b].c, c))) > Math.min(...cent.map((c) => d2(T[a].c, c))) ? b : a))].c);
  let grp = {};
  for (let n = 0; n < 40; n++) {
    for (const i of L) grp[i] = best([...cent.keys()], (k) => d2(T[i].c, cent[k]));
    cent = cent.map((c, k) => {
      const m = L.filter((i) => grp[i] === k);
      return m.length ? [0, 1].map((a) => m.reduce((s, i) => s + T[i].c[a], 0) / m.length) : c;
    });
  }
  const used = new Set(),
    districts = cent.map((_, k) => {
      const m = L.filter((i) => grp[i] === k),
        n = new Map();
      for (const i of m) n.set(T[i].s, (n.get(T[i].s) || 0) + T[i].n + 1);
      const o = [...n].sort((a, b) => b[1] - a[1]).map(([s]) => sections[s].name),
        name = o.find((v) => !used.has(v)) || `${o[0]} ${['North', 'South', 'East', 'West'][k % 4]}`;
      used.add(name);
      return { name, landmark: best(m, (i) => -T[i].n - T[i].a / 1e3) };
    }),
    A = L.map((i) => T[i].a).sort((a, b) => a - b),
    lo = A[A.length >> 2],
    hi = A[(3 * A.length) >> 2];
  return { ids: L, nb, name: Object.fromEntries(L.map((i) => [i, T[i].name])), size: Object.fromEntries(L.map((i) => [i, T[i].a < lo ? 'small' : T[i].a >= hi ? 'large' : 'medium'])), district: { ...grp }, districts };
}

// ---------- what the other files ask for ----------
export async function data(name) {
  if (name !== 'codes') return (await all)[name];
  const [d, w] = [await book, await all],
    f = {};
  for (const a in d.f) f[a] = d.f[a].map(([c, x, y, z, ...r]) => [c, x - Math.round(mid[0]), y - Math.round(mid[1]), w.at.get(z) ?? -1, ...r]);
  return { st: d.st, f, t: w.turf.tiles.map((t) => t.code) };
}
export const pins = () => settled.then(() => mid);

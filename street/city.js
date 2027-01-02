// A city is too big for one map in one go, so it is kept in squares of 2 km (city.js). The map runs over the whole city, and its squares come in as you get near them and go
// again when you are far away. The ground is painted on the phone itself (paint.js). The 86 streets you fight over are picked around your home.
import { TOWN, VISIT, file, grab, id, lull } from './towns.js';
import { order, place } from './works.js';

const C = TOWN.city,
  S = 2048,
  N = id === 'country' ? 3 : 2, // squares each way round the middle one: the blocks in there are numbered first, and saved games count on those numbers
  AT = `pcw-${id}.at`;
const fetched = async (f, wait) => {
    // wait: nobody is looking at it yet, so it never gives up because the signal is gone
    for (let t = 0; ; t++) {
      let r = null;
      try {
        r = await grab(f);
        if (r.ok) return await r.arrayBuffer();
        throw new Error(`${f} ${r.status}`);
      } catch (e) {
        if (t > 3 && !(wait && (!r || r.ok || r.status > 499))) throw e;
        if (t > 3) await lull();
        else await new Promise((r) => setTimeout(r, 600 * (t + 1)));
      }
    }
  },
  I0 = C.i0 || 0, // the first square of this map: in the country the map is a window on both provinces
  J0 = C.j0 || 0,
  unpack = (b) => (new Uint8Array(b, 0, 2)[0] !== 31 ? new Response(b).json() : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json()),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  get = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  };
const fits = ([i, j]) => [clamp(i, I0 + N, I0 + C.nx - 1 - N), clamp(j, J0 + N, J0 + C.ny - 1 - N)];
export const cellOf = (x, y) => fits([Math.floor((x - C.gx) / S), Math.floor((y - C.gy) / S)]); // city metres -> square
let pages = null;
const book = () => (pages ||= fetched('codes.bin').then(unpack).catch((e) => ((pages = null), Promise.reject(e)))), // every postal code of the city, only when somebody asks
  index = fetched('index.bin').then(unpack); // which square every block lies in, the blocks for the houses the city's own blocks left out, and what the landmarks stand in for

// ---------- where you are ----------
export let here = null, // the middle square
  mid = null; // its middle, in city metres: 0, 0 on the map you see
let moved = false; // you are on your way to another part of the city
const settled = (async () => {
  let to = null;
  try {
    const c = sessionStorage.getItem('pcw-code'),
      p = JSON.parse(sessionStorage.getItem('pcw-spot') || 'null');
    if (VISIT) to = cellOf(VISIT.base.X, VISIT.base.Y); // a buddy's street, and always the same squares round it on every phone
    else if (p) to = cellOf(p.X, p.Y);
    else if (c) {
      const d = await book(),
        L = d.f[c.slice(0, 3)] || [],
        q = L.find((v) => v[0] === c.slice(3)) || L[L.length >> 1];
      if (q) to = cellOf(q[1], q[2]);
    }
  } catch {
    /* no such code, or a private window */
  }
  moved = !!to;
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
  if (id === 'country') return (await import('./country.js')).there(q.x + mid[0], q.y + mid[1]);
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
    sessionStorage.setItem('pcw-spot', JSON.stringify({ X: q.x + mid[0], Y: q.y + mid[1], st: q.st, code: q.code, t: id }));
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
    return p && (!p.t || p.t === id) && { x: Math.round(p.X - mid[0]), y: Math.round(p.Y - mid[1]), st: String(p.st || ''), code: String(p.code || '') };
  } catch {
    return null;
  }
}
export const REACH = 1900; // a home stays at least this close to the middle, so there is town on every side of it

// ---------- the squares ----------
const Q = new Map(); // 'i_j' -> { i, j, k, x, y: its south-west corner on this map in metres, rank: how close to the middle, st: 0 not here, 1 on its way, 2 here }
let hold = [0, 0], // your home: the squares round it always stay
  ring = 0,
  arrive = () => {},
  leave = () => {};
export const bounds = () => [C.gx + I0 * S - mid[0], C.gy + J0 * S - mid[1], C.gx + (I0 + C.nx) * S - mid[0], C.gy + (J0 + C.ny) * S - mid[1]]; // west, south, east, north of the whole city on this map
const laid = settled.then(() => {
  const L = [];
  for (let i = I0; i < I0 + C.nx; i++) for (let j = J0; j < J0 + C.ny; j++) L.push({ i, j, k: `${i}_${j}`, x: C.gx + i * S - mid[0], y: C.gy + j * S - mid[1], st: 0, buf: null, used: 0 });
  L.sort((a, b) => Math.hypot(a.i - here[0], a.j - here[1]) - Math.hypot(b.i - here[0], b.j - here[1]));
  L.forEach((q, n) => ((q.rank = n), Q.set(q.k, q)));
  return L;
});
const over = (x0, y0, x1, y1) => {
  // the squares in there
  const o = [],
    [X, Y] = bounds();
  for (let i = Math.max(0, Math.floor((x0 - X) / S)); i < C.nx && X + i * S < x1; i++) for (let j = Math.max(0, Math.floor((y0 - Y) / S)); j < C.ny && Y + j * S < y1; j++) o.push(Q.get(`${I0 + i}_${J0 + j}`));
  return o;
};
const off = (q, x, y) => Math.hypot(Math.max(q.x - x, 0, x - q.x - S), Math.max(q.y - y, 0, y - q.y - S)); // metres from a spot to a square
const raw = (q) => (q.buf ||= fetched(`c_${q.i}_${q.j}.bin`).catch((e) => ((q.buf = null), Promise.reject(e))));
const early = (L) => L.forEach((q) => q && raw(q).catch(() => {})); // on its way before anybody asks for it
laid.then(() => {
  // the squares your street stands in come first of all: we know where you were last time
  const e = VISIT ? [VISIT.base.X - mid[0], VISIT.base.Y - mid[1]] : moved ? null : get(`pcw-eye-${id}`);
  if (Array.isArray(e) && e.slice(0, 2).every(Number.isFinite)) early(over(e[0] - 700, e[1] - 700, e[0] + 700, e[1] + 700).sort((a, b) => off(a, e[0], e[1]) - off(b, e[0], e[1])).slice(0, 4));
});
export const inHand = (...b) => over(...b).every((q) => q.st === 2);
let guests = null; // blocks with a street that belongs to a square further off: block -> those squares
index.then((d) => {
  guests = new Map();
  for (let i = 0, N = d.N || []; i < N.length; i += 3) guests.has(N[i]) ? guests.get(N[i]).push(`${N[i + 1]}_${N[i + 2]}`) : guests.set(N[i], [`${N[i + 1]}_${N[i + 2]}`]);
});
export const streetsIn = (i) => !!guests && (guests.get(i) || []).every((k) => Q.get(k)?.st === 2);
export const upTo = (x, y, r) => {
  // how much of what lies round here is in, 0 to 1
  const L = over(x - r, y - r, x + r, y + r);
  return L.reduce((a, q) => a + (q.st === 2 ? 1 : 0), 0) / (L.length || 1);
};
let eye = [0, 0],
  coming = 0;
const urgent = (q) => (off(q, ...eye) < 2700 ? off(q, ...eye) + 1 : off(q, ...hold) < ring ? 4000 + off(q, ...hold) : null);
async function bring(q) {
  q.st = 1;
  coming++;
  try {
    const buf = await raw(q),
      r = await order('square', () => ({ buf, i: q.i, j: q.j }), () => urgent(q));
    q.st = 2;
    arrive(q, r);
  } catch (e) {
    q.st = 0;
    if (e) q.late = performance.now() + 3000; // no signal just now
  }
  coming--;
}
export function roam(x, y, d, now) {
  // called while you move about: brings what is close, drops what is far. True while something is on its way
  eye = [x, y];
  if (!Q.size) return true;
  const near = d < 4300 ? over(x - 2300, y - 2300, x + 2300, y + 2300) : [];
  for (const q of near) q.used = now;
  let busy = coming > 0;
  if (coming < 4) {
    const L = near.filter((q) => q && !q.st && !(q.late > now) && off(q, x, y) < 2200).sort((a, b) => off(a, x, y) - off(b, x, y));
    if (!L.length && coming < 3 && ring) L.push(...over(hold[0] - ring, hold[1] - ring, hold[0] + ring, hold[1] + ring).filter((q) => !q.st && !(q.late > now)).sort((a, b) => off(a, ...hold) - off(b, ...hold)));
    for (const q of L.slice(0, 4 - coming)) (bring(q), (busy = true));
  }
  const old = [...Q.values()].filter((q) => q.st === 2 && off(q, ...hold) >= ring && off(q, x, y) > 4200);
  if (old.length > 9) {
    const q = old.sort((a, b) => a.used - b.used)[0];
    if (leave(q)) {
      q.st = 0;
      q.buf = null;
    } else q.used = now; // somebody still needs its houses
  }
  return busy;
}
export const dwell = (x, y, r) => {
  // your base stands here
  hold = [x, y];
  ring = r;
};
export const held = () => {
  // the squares round your home, once they are all in
  const L = ring ? over(hold[0] - ring, hold[1] - ring, hold[0] + ring, hold[1] + ring) : [];
  return L.length && L.every((q) => q.st === 2) ? L.sort((a, b) => a.rank - b.rank).map((q) => q.k) : null;
};
export const onSquare = (a, b) => ((arrive = a), (leave = b));

// ---------- the painter ----------
let man = null,
  own = null,
  ask = 0;
const wait = new Map(),
  paints = new Map(); // squares the painter has: key -> { p, used }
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
      paints.clear();
      for (const [n, q] of wait) (wait.delete(n), paint(...q.a).then(q.ok, q.no));
    };
    man = w;
  } catch {
    man = null;
  }
}
const self = () => (own ||= import('./paint.js').then((m) => new m.Painter()));
function lend(q) {
  // the painter gets its own copy of a square, and keeps the last dozen
  let o = paints.get(q.k);
  if (!o) {
    paints.set(q.k, (o = { used: 0, p: null }));
    o.p = raw(q)
      .then(async (b) => {
        const m = { add: q.k, buf: b.slice(0), X: Math.round(q.x * 10), Y: Math.round(q.y * 10) };
        if (man) man.postMessage(m, [m.buf]);
        else await (await self()).add(m.add, m.buf, m.X, m.Y);
      })
      .catch((e) => (paints.delete(q.k), Promise.reject(e)));
    if (paints.size > 12) {
      const [k] = [...paints].filter(([k]) => k !== q.k).sort((a, b) => a[1].used - b[1].used)[0];
      paints.delete(k);
      if (man) man.postMessage({ drop: k });
      else self().then((m) => m.C.delete(k));
    }
  }
  o.used = performance.now();
  return o.p;
}
export async function paint(...a) {
  // west, south, size (metres), dots, dots of light, seen from far up
  const m = a[5] ? -2 : 60, // what stands next door throws its shadow in, but nobody sees that from high up
    L = over(a[0] - m, a[1] - m, a[0] + a[2] + m, a[1] + a[2] + m);
  await Promise.all(L.map(lend));
  if (man)
    return new Promise((ok, no) => {
      wait.set(++ask, { ok, no, a });
      man.postMessage({ n: ask, paint: a });
    });
  return (await self()).paint(...a);
}
export const view = (I, J, pri) => id === 'country' ? import('./country.js').then((m) => m.view(I, J)) : fetched(`v_${I}_${J}.bin`).then((buf) => order('view', () => ({ buf }), pri)); // 3 by 3 squares from high up
export const from = (f, wait) => fetched(f, wait);

// ---------- the blocks ----------
const steps = (a, n, X, Y) => {
  const o = new Array(n * 2);
  for (let i = 0; i < n * 2; i += 2) {
    X += a[i];
    Y += a[i + 1];
    o[i] = X;
    o[i + 1] = Y;
  }
  return o;
};
const VOID = () => ({ void: 1, p: [], ring: [], s: 0, n: 0, a: 0, st: [], c: [1e8, 1e8], g: [], b: [], k: 0, name: '', nb: [], code: '' }); // a block whose part of the city has not come in yet
const tiles = [],
  sections = [],
  sec = new Map(),
  late = new Map(); // one of the blocks the city left out -> its number here
let at = null, // the city's own number of a block -> its number here
  whole = 0, // the blocks a base can stand on
  first = 0, // all that are there from the start
  seat = null; // square -> its blocks
const zones = new Map();
const zone = (q, wait) => {
  const k = `${Math.floor(q.i / 3)}_${Math.floor(q.j / 3)}`;
  if (!zones.has(k)) zones.set(k, fetched(`z_${k}.bin`, wait).then(unpack).catch((e) => (zones.delete(k), Promise.reject(e)))); // prettier-ignore
  return zones.get(k);
};
function area(name) {
  if (!sec.has(name)) {
    sec.set(name, sections.length);
    sections.push({ name, c: [0, 0], n: 0, b: 0 });
  }
  return sec.get(name);
}
function fill(z, X, Y) {
  // X, Y: its square's corner, 0.1 m
  const t = tiles[at[z.i]];
  delete t.void;
  Object.assign(t, {
    id: z.i,
    p: steps(z.p, z.p.length / 2, X, Y),
    s: area(z.s),
    n: z.h,
    a: z.a,
    farm: z.f, // about a quarter section instead of a block
    st: z.t,
    c: [z.c[0] + X, z.c[1] + Y],
    g: z.g.map((g) => [g[0] + X / 10, g[1] + Y / 10, ...g.slice(2)]),
    b: z.r.map((r) => steps(r, r.length / 2, X, Y)),
    k: z.r.length,
    name: z.n,
    nb: z.b.map((i) => at[i]).filter((i) => i >= 0),
    code: z.q,
  });
}
function close(L, more) {
  // the blocks for the houses the city's own blocks left out. No base stands on one; each goes with the land of the street next to it (lloyd.js)
  const [mx, my] = mid.map((v) => Math.round(v * 10));
  for (const [k, i] of late) {
    const [p, n, a, c, nb, next] = L[k],
      t = tiles[i],
      o = tiles[nb.map((i) => at[i]).find((i) => i >= 0 && !tiles[i].void)];
    if (t.void) {
      if (!o) continue;
      const r = steps(p, p.length / 2, -mx, -my);
      delete t.void;
      Object.assign(t, { gap: 1, p: r, s: o.s, n, a, st: o.st.slice(0, 2), c: [c[0] - mx, c[1] - my], g: [], b: [r], k: 1, name: o.name, nb: nb.map((i) => at[i]).filter((i) => i >= 0), code: o.code });
      more.push(i);
    }
    for (const j of next) if (late.has(j) && !t.nb.includes(late.get(j))) t.nb.push(late.get(j));
  }
  for (const i of late.values()) if (!tiles[i].void) for (const j of tiles[i].nb) if (!tiles[j].void && !tiles[j].nb.includes(i)) tiles[j].nb.push(i);
}
function weigh() {
  // where the name of each part of town stands
  for (const q of sections) ((q.c = [0, 0]), (q.b = q.n = 0));
  for (const t of tiles) {
    if (t.void || t.gap) continue;
    const q = sections[t.s],
      w = t.n + 1;
    q.c[0] += t.c[0] * w;
    q.c[1] += t.c[1] * w;
    q.b += w;
    q.n++;
  }
  for (const q of sections) q.c = q.c.map((v) => Math.round(v / (q.b || 1)));
}
const quiet = id !== 'country' ? null : import('./country.js').then((m) => m.who()).then((o) => {
  // what it is called round here, and what a street pays: up to half as much again where there is little else to live from (ours)
  TOWN.name = TOWN.short = o.name.replace(/[<>&"]/g, '');
  TOWN.far = o.far;
  if (!VISIT && !moved) localStorage.setItem('pcw-country.nm', TOWN.name);
}).catch((e) => console.warn('country', e)); // prettier-ignore
const blocks = (async () => {
  await quiet;
  const L = await laid,
    five = L.filter((q) => Math.abs(q.i - here[0]) <= N && Math.abs(q.j - here[1]) <= N),
    groups = Promise.all(five.map((q) => grab(`y_${q.k}.bin`).then((r) => (r.ok ? r.arrayBuffer().then(unpack) : Promise.reject(r.status))).catch(() => zone(q).then((Z) => Z[q.k] || [])))), // these 25 in files of their own: the map can't open without them
    ix = await index;
  seat = new Map();
  ix.sq.forEach((n, i) => {
    if (n < 0) return;
    const k = `${I0 + Math.floor(n / C.ny)}_${J0 + (n % C.ny)}`;
    seat.has(k) ? seat.get(k).push(i) : seat.set(k, [i]);
  });
  // the numbers of the blocks: those in the 25 squares round the middle, the closest square first, then the ones in between there, then the rest of the city
  at = new Int16Array(ix.sq.length).fill(-1);
  const give = (i) => ((at[i] = tiles.length), tiles.push(VOID())),
    gap = (k) => (late.set(k, tiles.length), tiles.push(VOID())),
    edge = S * (N + 0.5) * 10,
    [mx, my] = mid.map((v) => Math.round(v * 10));
  for (const q of five) for (const i of seat.get(q.k) || []) give(i);
  whole = tiles.length;
  ix.gaps.forEach(([, , , c, nb], k) => nb.some((i) => at[i] >= 0) && Math.abs(c[0] - mx) <= edge && Math.abs(c[1] - my) <= edge && gap(k));
  first = tiles.length;
  ix.sq.forEach((n, i) => n >= 0 && at[i] < 0 && give(i));
  ix.gaps.forEach((_, k) => late.has(k) || gap(k));
  place({ here: { mid, at, O: ix.O } });
  const mine = VISIT || moved ? null : get(TOWN.save);
  if (mine && mine.home >= 0 && String(mine.sq) === String(here)) {
    const n = ix.sq[at.indexOf(mine.home)];
    if (n >= 0) early([Q.get(`${I0 + Math.floor(n / C.ny)}_${J0 + (n % C.ny)}`)]);
  }
  const G = await groups;
  five.forEach((q, n) => G[n].forEach((z) => fill(z, Math.round(q.x * 10), Math.round(q.y * 10))));
  close(ix.gaps, []);
  weigh();
  return { tiles, sections };
})();
export async function rest(pause, came, where) {
  // the blocks of the rest of the city, a few at a time, what you are looking at first. came(which, all in) after every batch, each twice the size of the one before
  const [L, ix] = await Promise.all([laid, index, blocks]),
    todo = L.filter((q) => seat.has(q.k) && tiles[at[seat.get(q.k)[0]]].void);
  let more = [],
    size = 9,
    n = 0;
  while (todo.length) {
    const c = where(),
      away = (q) => Math.max(Math.abs(q.x + S / 2 - c.x), Math.abs(q.y + S / 2 - c.y)),
      q = todo.splice(todo.reduce((a, _, i) => (away(todo[i]) < away(todo[a]) ? i : a), 0), 1)[0],
      Z = await zone(q, true).catch((e) => (console.warn(e), {})); // one part that is not there does not keep the others away
    for (const z of Z[q.k] || []) (fill(z, Math.round(q.x * 10), Math.round(q.y * 10)), more.push(at[z.i]));
    if (++n === size && todo.length) {
      came(more, false);
      more = [];
      size *= 2;
      n = 0;
    }
    await pause();
  }
  close(ix.gaps, more);
  weigh();
  zones.clear();
  came(more, true);
}
const core = () => (C.core || []).map(([x, y, r]) => [x - mid[0], y - mid[1], r]).filter(([x, y, r]) => Math.hypot(x, y) < 7600 + r);

// ---------- the 86 streets around your home and their 8 sectors ----------
export function campaign(T, sections, home) {
  T = T.map((t) => ({ ...t, nb: t.nb.filter((j) => j < T.length) }));
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    c0 = T[home]?.c || [0, 0],
    dist = (i) => d2(T[i].c, c0),
    room = T.map((t) => t.g.reduce((a, g) => a + g[7].split('1').length - 1, 0)),
    ok = (i) => (T[i].farm ? room[i] >= 20 : T[i].n >= 12 && room[i] >= 14),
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
        way = ['east', 'northeast', 'north', 'northwest', 'west', 'southwest', 'south', 'southeast'][Math.round(Math.atan2(cent[k][1] - c0[1], cent[k][0] - c0[0]) / (Math.PI / 4) + 8) % 8],
        name = o.find((v) => !used.has(v) && !(id === 'country' && / farms$/.test(v))) || (id === 'country' && [way, `far ${way}`, `further ${way}`].map((w) => `${o[0].replace(/ farms$/, '')}, ${w}`).find((v) => !used.has(v))) || `${o[0]} ${['North', 'South', 'East', 'West'][k % 4]}`;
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
  if (name === 'turf') return blocks;
  if (name === 'town') return blocks.then(() => (home) => campaign(tiles.slice(0, whole), sections, home));
  if (name === 'place') return settled.then(() => ({ core: core(), bridges: [], pins: [] }));
  if (name !== 'codes') throw new Error(name);
  const [d] = await Promise.all([book(), blocks]),
    f = {};
  for (const a in d.f) f[a] = d.f[a].map(([c, x, y, z, ...r]) => [c, x - Math.round(mid[0]), y - Math.round(mid[1]), at[z] >= 0 && at[z] < whole ? at[z] : -1, ...r]);
  return { st: d.st, f, t: [] };
}
export async function home() {
  // where you will want to look first, in metres on this map
  await blocks;
  const s = VISIT ? null : get(TOWN.save),
    c = s && s.home >= 0 && String(s.sq) === String(here) && !tiles[s.home]?.void && tiles[s.home]?.c;
  return VISIT ? [VISIT.base.X - mid[0], VISIT.base.Y - mid[1]] : c ? [c[0] / 10, c[1] / 10] : null;
}
export const pins = () => settled.then(() => mid);
settled.then(hire);

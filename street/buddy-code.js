// A whole street in one link. This file only turns it into letters and back, and needs nothing else of the game, because towns.js has to read a link before it
// knows which town to load. What is in a link: the town, where on the map the house stands, every building with its level and its place beside the house, the
// levels of the walls, a first name, and for a fight the orders that were given. No postal code, no account, nothing about the phone it came from.
// A link can come from anybody, so reading one never trusts it: every number has its own few bits and can't be bigger than they hold, unknown things are refused,
// and buddy.js checks it against the rules of the game once more.
const VERSION = 1,
  // only ever add to the end of these lists: old links count from the front
  TOWN = ['lloyd', 'fortmac', 'calgary', 'edmonton', 'country'],
  KIND = ['hq', 'shop', 'pump', 'vault', 'tank', 'yard', 'barracks', 'cannon', 'tower', 'coil', 'mg', 'hid', 'mine', 'spikes', 'hut', 'park', 'bins', 'fleet', 'light', 'rig', 'stakes'],
  BONUS = ['oil', 'corner', 'border', 'rail', 'hut', 'hill'],
  CREW = ['goon', 'sparky', 'ice', 'wb', 'pirate', 'drone', 'rocket', 'medic', 'boss'],
  POWER = ['strike', 'patch', 'rally'];
export const GRID = 2, // places are kept to half a metre
  FAR = 1000, // and never farther from the house than this
  MAXNAME = 14,
  MAXLEN = 9000;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const clean = (t) =>
  [
    ...String(t ?? '')
      .normalize('NFC')
      .replace(/[^\p{L}\p{N} '.-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim(),
  ]
    .slice(0, MAXNAME)
    .join('')
    .trim();

// ---------- letters, bits and numbers ----------
const check = (B) => {
  let h = 2166136261;
  for (const b of B) h = Math.imul(h ^ b, 16777619) >>> 0;
  return ((h >>> 16) ^ h) & 65535;
};
const letters = (B) => {
  let t = '';
  for (let i = 0; i < B.length; i += 3) {
    const v = (B[i] << 16) | ((B[i + 1] || 0) << 8) | (B[i + 2] || 0);
    t += ABC[v >> 18] + ABC[(v >> 12) & 63] + (i + 1 < B.length ? ABC[(v >> 6) & 63] : '') + (i + 2 < B.length ? ABC[v & 63] : '');
  }
  return t;
};
const bytes = (t) => {
  const B = [];
  let v = 0,
    n = 0;
  for (const c of t) {
    v = ((v << 6) | ABC.indexOf(c)) & 0xffffff;
    n += 6;
    if (n >= 8) B.push((v >> (n -= 8)) & 255);
  }
  return B;
};
class Broken extends Error {}
// One description of the format does for both ways. Given bytes it reads and the value passed in is ignored; without, it writes what it gets. Either way it gives the value back
function stream(from) {
  const B = from || [];
  let at = 0;
  const num = (v, w) => {
      if (from) {
        let o = 0;
        for (let i = 0; i < w; i++, at++) {
          if (at >> 3 >= B.length) throw new Broken('cut');
          o = o * 2 + ((B[at >> 3] >> (7 - (at & 7))) & 1);
        }
        return o;
      }
      if (!Number.isInteger(v) || v < 0 || v >= 2 ** w) throw new Broken(`${v} does not fit in ${w} bits`);
      for (let i = w - 1; i >= 0; i--, at++) {
        if (!(at & 7)) B.push(0);
        if (Math.floor(v / 2 ** i) % 2) B[at >> 3] |= 128 >> (at & 7);
      }
      return v;
    },
    sgn = (v, w) => num(from ? 0 : v + 2 ** (w - 1), w) - 2 ** (w - 1), // below zero too
    any = (v) => {
      // small numbers take few bits: three at a time
      if (from) {
        let o = 0;
        for (let m = 1, i = 0; i < 8; i++, m *= 8) {
          const q = num(0, 4);
          o += (q & 7) * m;
          if (q < 8) return o;
        }
        throw new Broken('long');
      }
      for (let q = v; ; q = Math.floor(q / 8)) {
        num((q % 8) + (q > 7 ? 8 : 0), 4);
        if (q < 8) return v;
      }
    },
    bit = (v) => num(v ? 1 : 0, 1),
    one = (L, v, w) => {
      // one of a list
      const o = L[num(from ? 0 : L.indexOf(v), w)];
      if (o === undefined) throw new Broken('unknown');
      return o;
    },
    list = (L, n, f) => Array.from({ length: n }, (_, i) => f(from ? undefined : L[i], i)),
    text = (t) => {
      const b = from ? [] : [...new TextEncoder().encode(clean(t))],
        n = num(b.length, 6);
      return clean(new TextDecoder().decode(Uint8Array.from(list(b, n, (v) => num(v, 8)))));
    },
    deg = (v) => sgn(from ? 0 : Math.round(v * GRID), 12) / GRID; // metres from the house, up to 1,000 either way
  return { B, num, sgn, any, bit, one, list, text, deg, from: !!from };
}

// ---------- what is in it ----------
function base(S, q = {}) {
  const town = S.one(TOWN, q.town, 4),
    far = town === 'country' ? [23, 28] : [19, 19], // the country is two provinces wide
    o = { town, X: S.sgn(S.from ? 0 : Math.round(q.X * GRID), far[0]) / GRID, Y: S.sgn(S.from ? 0 : Math.round(q.Y * GRID), far[1]) / GRID },
    w = S.bit(!S.from && q.b.some((b) => Math.abs(b.x) > 255 || Math.abs(b.y) > 255)) ? 12 : 10,
    n = S.num(S.from ? 0 : q.b.length, 7);
  let a = 0;
  o.b = S.list(q.b, n, (b = {}) => {
    const c = { k: S.one(KIND, b.k, 5), l: S.num(S.from ? 0 : b.l - 1, 4) + 1, x: S.sgn(S.from ? 0 : Math.round(b.x * GRID), w) / GRID, y: S.sgn(S.from ? 0 : Math.round(b.y * GRID), w) / GRID };
    if (S.bit(!S.from && b.a !== a)) a = S.num(b.a, 9); // most of a block faces the same way
    c.a = a;
    if (S.bit(b.bo)) c.bo = { t: S.one(BONUS, b.bo?.t, 3), v: S.num(S.from ? 0 : (b.bo.v - 20) / 5, 4) * 5 + 20 };
    return c;
  });
  o.n = S.num(q.n, 8); // how many wall pieces they have, which decides how wide the wall goes
  // the walls themselves: how many pieces in a row have the same level
  const N = S.num(S.from ? 0 : q.w.length, 8);
  o.w = [];
  while (o.w.length < N) {
    const i = o.w.length,
      l = S.num(S.from ? 0 : q.w[i], 3);
    let m = 1;
    if (!S.from) while (i + m < N && q.w[i + m] === l) m++;
    m = S.any(m - 1) + 1;
    if (!l || l > 6 || i + m > N) throw new Broken('walls');
    for (let j = 0; j < m; j++) o.w.push(l);
  }
  return o;
}
function tape(S, L = []) {
  // who went in where, every order, every power, step by step. Places are metres from the house
  const n = S.any(L.length);
  let t = 0;
  if (n > 3000) throw new Broken('long');
  return S.list(L, n, (c = []) => {
    t += S.any(S.from ? 0 : c[0] - t);
    const k = S.one(['d', 'o', 'c', 'e'], c[1], 2);
    if (k === 'd') return [t, k, S.one(CREW, c[2], 4), S.deg(c[3]), S.deg(c[4])];
    if (k === 'c') return [t, k, S.one(POWER, c[2], 2), S.deg(c[3]), S.deg(c[4]), S.sgn(S.from ? 0 : Math.round(c[5] * 100), 10) / 100];
    if (k === 'e') return [t, k];
    const mask = S.num(c[2], 12), // which of your squads, in the order they went in
      q = c[3] || {},
      w = S.num(S.from ? 0 : q.k === 'go' ? 0 : q.n !== undefined ? 1 : 2, 2);
    return [t, k, mask, w === 0 ? { k: 'go', x: S.deg(q.x), y: S.deg(q.y) } : w === 1 ? { k: 'hit', n: S.num(q.n, 7) } : { k: 'hit', u: S.num(q.u, 6) }];
  });
}
const score = (S, q = {}) => ({ n: S.text(q.n), s: S.num(q.s, 2), p: S.num(q.p, 7) }); // somebody's result: name, stars, percent
function all(S, q = {}) {
  const o = { rules: S.num(q.rules, 8), me: S.text(q.me), base: base(S, q.base) };
  if (S.bit(q.best)) o.best = score(S, q.best);
  if (!S.bit(q.res)) return o;
  const r = q.res || {},
    c = r.crew;
  o.res = { of: S.text(r.of), s: S.num(r.s, 2), p: S.num(r.p, 7), t: S.num(r.t, 11) };
  if (S.bit(c)) o.res.crew = Object.fromEntries(CREW.slice(0, 8).map((k) => [k, S.num(c ? c[k] || 0 : 0, 4)])); // only when it was not the crew everybody gets
  if (S.bit(r.tape)) o.res.tape = tape(S, r.tape);
  if (S.bit(r.own)) o.res.own = base(S, r.own); // the raider's own street, so you can go and get even
  return o;
}
export function pack(q) {
  const S = stream();
  all(S, q);
  const c = check(S.B);
  return `${letters([VERSION, c >> 8, c & 255, ...S.B])}z`; // the last letter is there so that no app takes a dash at the end for the end of the sentence
}
export function unpack(t) {
  // gives what was packed, or { bad: 'cut' | 'new' | 'old' }
  if (typeof t !== 'string' || t.length < 12 || t.length > MAXLEN || /[^A-Za-z0-9_-]/.test(t)) return { bad: 'cut' };
  const B = bytes(t.slice(0, -1)); // the version, two bytes to check the rest with, the rest and a z: that never changes, so a phone with an old game can still say what is wrong
  if (!t.endsWith('z') || check(B.slice(3)) !== ((B[1] << 8) | B[2])) return { bad: 'cut' };
  if (B[0] > VERSION) return { bad: 'new' };
  try {
    return all(stream(B.slice(3)));
  } catch {
    return { bad: 'cut' };
  }
}
// ---------- the link round it ----------
export const find = (t) => (/#b=([A-Za-z0-9_-]+)/.exec(String(t ?? '').replace(/%23/g, '#')) || [])[1] || ''; // the code in whatever somebody pasted
export const read = (t) => {
  const c = find(t);
  return c ? { ...unpack(c), code: c } : null;
};
export const same = (a, b) => !!a && !!b && a.town === b.town && a.X === b.X && a.Y === b.Y; // the same street
export const mark = (q) => check([...JSON.stringify([q.town, q.X, q.Y, q.b, q.w])].map((c) => c.charCodeAt(0) & 255)); // a short number for a base exactly as it stands

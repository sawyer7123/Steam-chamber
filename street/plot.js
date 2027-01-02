// Trust nobody: the three Bosses, the Fixer and your own squad, what they want, what they remember and when they sell you out.
// Rules and state only. No screen, no clock (time always comes in as `now`, in ms), no Math.random (the dice are in the save).
// Every word is in plot-words.js. Everything is kept in s.P as plain JSON, under 6 KB.
//
// Who is who: 0 you, 1 Dozer, 2 Nikki, 3 Duke, 4 the Fixer, 5 Tanya, 6 Murray, 7 Jas.
//
// For the phone:   ensure tick call hold answer ignore people deals propose jobs take drop rat favour rep boards lines roast texts read unread feed
// For the fights:  mods began facts after hit mayRaid wants
// For testing:     test
// tick, began, after and hit give back news: [{ o, text, k }], k = text deal break way cut job rat gain feud board ev help knife
// A reply (answer, propose, roast) = { o, face, text, gains: [{k,t}], costs: [{k,t}], mood, fight?: { o, secs } }
//   k of a gain or a cost: cash oil favour mood truce ally dark eye late shield map rat job board sword
import * as R from './rules.js';
import * as LL from './lloyd.js';
import * as W from './plot-words.js';
import './local.js'; // other towns' own words, before anything reads them

const H = 3600,
  D = 86400;
// ---------- our own numbers ----------
// OURS, all of it. Pairs are [while testing, in the real game], in seconds
export const OURS = {
  first: [70, 100], // the first call, once there is a town
  gap: [[240, 420], [1200, 2400]], // from the end of one call to the next one
  loud: [1800, 2700], // a call that is not urgent may ring at most this often. The others wait in your phone (Sawyer, Jan 2, 2027: the calls were too much)
  soft: [600, D], // and they wait this long. Nothing happens when you leave them
  pause: [28, 90], // never two calls in a row without at least this
  ring: [100, 8 * H],
  grace: [90, 600], // you picked up in time and are still reading
  truce: [600, 2 * D],
  half: [300, 6 * H], // the short version of everything
  trick: [780, 12 * H], // a helper or a trick waits this long for your next raid
  gang: [780, D],
  loan: [540, 1.5 * D],
  rat: [600, 2 * D],
  event: [300, 8 * H],
  between: [[780, 1260], [14 * H, 30 * H]], // from the end of one town event to the next
  board: [1200, 2 * D],
  job: [840, 1.5 * D],
  note: [480, D], // a job offer waits this long
  jobs: [[240, 480], [1.5 * H, 4 * H]], // from the end of one job to the next offer
  look: 330, // seconds of play after the guide until a newcomer's first visit sets off
  way: [75, 150], // from "they are coming" to your gate
  calm: [720, 21 * H], // the least time between two nasty surprises
  lead: [42, 240], // you get at least this long between a tell and the knife, with the game open
  text: [[300, 540], [1500, 3000]],
  talk: [[300, 480], [10 * H, 20 * H]], // how often the gangs warm up to each other or fall out
  away: 120, // no tick for longer than this = you were not looking
  sit: 1200, // gone longer than this = a new visit
  visit: 1, // calls that ring in one visit in the real game (an urgent one may come on top)
  more: 2700, // and one more for every so many seconds you stay
  day: 3, // and in one day
};
const T = (s, k) => OURS[k][s.test ? 0 : 1];
// what each of them is like. hon = keeps deals, greed = how much a full vault pulls, then what they care about more or less than others
const SOUL = [
  null,
  { like: -5, hon: 0.86, greed: 0.3, care: { fight: 0.6, sneak: 1.6, word: 1.5, gift: 0.9, nerve: 1.2, money: 0.8 } },
  { like: 5, hon: 0.36, greed: 0.55, care: { fight: 0.9, sneak: 0.6, word: 0.7, gift: 0.8, nerve: 1.6, money: 0.9 } },
  { like: 0, hon: 0.62, greed: 0.85, care: { fight: 1, sneak: 1.1, word: 1.3, gift: 1, nerve: 0.6, money: 1.4 } },
  { like: 20, hon: 0.6, greed: 0.8, care: {} },
  { like: 46, hon: 0.95, greed: 0.2, care: {} },
  { like: 46, hon: 0.95, greed: 0.2, care: {} },
  { like: 46, hon: 0.95, greed: 0.2, care: {} },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0),
  val = (f, c) => (typeof f === 'function' ? f(c) : f),
  GANGS = [1, 2, 3],
  PAIR = { 12: 0, 21: 0, 13: 1, 31: 1, 23: 2, 32: 2 };
// for the test scripts only: everything that happens goes past here
export const watch = { on: null };
const saw = (k, v) => watch.on && watch.on(k, v);

// ---------- dice ----------
const rnd = (P) => {
  P.s = (P.s + 0x6d2b79f5) | 0;
  let t = Math.imul(P.s ^ (P.s >>> 15), 1 | P.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const one = (P, A) => A[Math.floor(rnd(P) * A.length)],
  between = (P, [a, b]) => a + rnd(P) * (b - a),
  hash = (a, b = 0) => {
    // the same two numbers always give the same answer: for anything that may not change while you look at it
    let t = Math.imul((a + 1) ^ Math.imul(b + 1, 0x9e3779b1), 0x85ebca6b);
    t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
function weigh(P, A, w) {
  let t = A.reduce((n, a) => n + Math.max(0, w(a)), 0) * rnd(P);
  for (const a of A) if ((t -= Math.max(0, w(a))) <= 0) return a;
  return A[A.length - 1];
}

// ---------- the save ----------
// P = { v, s dice, b born, t last tick, on seconds you have been looking,
//   rp what was said lately, w who [0..7] { l how much they like you, m last memories [key, when, street, other], z leaves you alone until },  r [12, 13, 23] how two gangs get along,
//   dl deals, c the call that rings, q calls waiting, lo the last ones you had, h texts and calls, f news, un unread texts each,
//   j job, of job offer, dn jobs done, rat until, fav favours, bd billboards, ev what goes on in town, en the next one,
//   fx one-shot effects on your next raid (o = 0: on your own base), way who is coming, pl what somebody is planning, bad the last nasty surprise,
//   sx secrets somebody could tell, mo the one who leaks, sb who got into your place, bt a bet, dr a dare, pr a promise, fo who else the Fixer works for,
//   ls your last calls: { t when, o who, y what you said, w did it work, L [what for, 1 good or -1 bad, words], m [who, how much they liked you before, and now] },
//   cn how often each call came, one digit each, al = the last call was about something you did, st counters: how you play }
const start = (s, now) => {
  const sd = (Math.floor(now / 1000) ^ Math.imul((s.home || 0) + 7, 0x9e3779b1)) | 0;
  return {
    v: 1,
    s: sd,
    b: now,
    t: now,
    on: 0,
    w: SOUL.map((q) => (q ? { l: q.like, m: [] } : { l: 0, m: [] })),
    r: [-20, 5, -10],
    dl: [],
    c: null,
    q: [],
    lo: [],
    rp: [],
    h: [],
    f: [],
    un: [0, 0, 0, 0, 0, 0, 0, 0],
    j: null,
    of: null,
    dn: [],
    rat: 0,
    fav: 2,
    bd: [],
    id: 1,
    ev: null,
    en: now + (s.test ? 400 : 20 * H) * 1000,
    fx: [],
    way: null,
    pl: null,
    bad: 0,
    sx: [],
    mo: null,
    sb: null,
    bt: null,
    dr: null,
    pr: null,
    jd: null,
    ly: null,
    ask: null,
    hd: null,
    nb: null,
    hp: { 5: 0, 6: 0, 7: 0 },
    evl: '',
    gm: 0,
    cn: '',
    fo: 1 + Math.floor(hash(sd, 3) * 3),
    kf: 0,
    ex: 0,
    kn: 0,
    eye: 0,
    spy: 0,
    wd: 0,
    md: 0,
    rdy: 0,
    hush: 0,
    sh: 0,
    po: 0,
    op: 0,
    nx: T(s, 'first'),
    ld: 0,
    qc: null,
    lc: -999,
    hm: -999,
    tx: 45,
    hi: 0,
    nj: 0,
    al: 0,
    tk: 200,
    dir: 0,
    sea: 0,
    se: 0,
    sn: 0,
    dy: [0, 0],
    ls: [],
    fi: null,
    st: { l: 0, r: 0, x: 0, i: 0, n: 0, h: 0, lv: 0, kept: 0, broke: 0, fa: 0 },
  };
};
const good = new WeakSet(); // saves already looked over this time
const isO = (v) => v && typeof v === 'object' && !Array.isArray(v);
function mend(P, F) {
  // an older or a damaged save: keep what makes sense, take the rest new
  const o = { ...F };
  for (const k in F) {
    const a = P[k],
      b = F[k];
    if (a === undefined) continue;
    if (Array.isArray(b)) {
      if (Array.isArray(a)) o[k] = a;
    } else if (typeof b === 'number') {
      if (typeof a === 'number' && isFinite(a)) o[k] = a;
    } else if (typeof b === 'string') {
      if (typeof a === 'string') o[k] = a.slice(0, 200);
    } else if (b === null) {
      if (a === null || isO(a)) o[k] = a;
    } else if (isO(b) && isO(a)) {
      o[k] = { ...b };
      for (const q in b) if (typeof a[q] === typeof b[q] && (typeof a[q] !== 'number' || isFinite(a[q]))) o[k][q] = a[q];
    }
  }
  const keep = (A, f) => A.filter((q) => { try { return f(q); } catch { return false; } }),
    nums = (q, ...K) => K.every((k) => typeof q[k] === 'number' && isFinite(q[k]));
  o.w = F.w.map((b, i) => {
    const a = o.w[i];
    return isO(a) && nums(a, 'l') ? { l: clamp(a.l, -100, 100), m: Array.isArray(a.m) ? keep(a.m, (m) => Array.isArray(m) && W.MEM[m[0]] && nums(m, 1)).slice(0, 4) : [], ...(nums(a, 'z') ? { z: a.z } : {}) } : b;
  });
  o.r = F.r.map((b, i) => (typeof o.r[i] === 'number' && isFinite(o.r[i]) ? clamp(o.r[i], -100, 100) : b));
  o.un = F.un.map((b, i) => (o.un[i] > 0 ? Math.min(99, Math.floor(o.un[i])) : 0));
  o.dy = [num(o.dy[0]), num(o.dy[1])];
  o.cn = o.cn.replace(/\D/g, '0');
  for (const d of o.dl) if (isO(d)) for (const k of ['i', 'm', 'n', 'x', 'e', 'nx', 'td', 'ta', 'ad', 'nag', 'cut']) if (d[k] !== undefined && !nums(d, k)) delete d[k];
  o.dl = keep(o.dl, (d) => isO(d) && KINDS[d.k] && d.o >= 1 && d.o <= 7 && nums(d, 'o', 'at', 'to', ...(d.k === 'sold' ? ['i'] : ['r', 'bk', 'tl']), ...({ prot: ['n', 'e', 'nx'], shake: ['n', 'e', 'nx'], gang: ['n', 'x'], hire: ['n'], loan: ['m'], owe: ['m'] }[d.k] || []))).slice(0, 10);
  o.q = keep(o.q, (q) => isO(q) && CALLS[q.id] && isO(q.d) && nums(q, 'on', 'p', 'to')).slice(0, 8);
  o.lo = keep(o.lo, (q) => typeof q === 'string').slice(0, 14);
  o.rp = keep(o.rp, (q) => typeof q === 'string' && q.length < 16).slice(-24);
  o.h = keep(o.h, (q) => Array.isArray(q) && nums(q, 0, 1) && q[1] > 0 && q[1] < 8 && hist(o, q, {}).length).slice(-KEEP.h);
  o.f = keep(o.f, (q) => Array.isArray(q) && nums(q, 0, 1) && W.NEWS[q[2]]).slice(0, KEEP.f);
  o.fx = keep(o.fx, (f) => isO(f) && typeof f.k === 'string' && nums(f, 'o', 'n', 'to')).slice(0, 12);
  o.bd = keep(o.bd, (b) => isO(b) && nums(b, 'i', 'by', 'on', 'at', 'to') && sign(o, b)).slice(0, 6);
  o.dn = keep(o.dn, (d) => isO(d) && W.JOB[d.id] && nums(d, 'at', 'c', 'f')).slice(0, 5);
  o.ls = keep(o.ls, (q) => isO(q) && nums(q, 't', 'o') && q.o > 0 && q.o < 8 && Array.isArray(q.L) && Array.isArray(q.m) && q.L.every((a) => a.length === 3 && typeof a[2] === 'string') && q.m.every((a) => a[0] > 0 && a[0] < 8)).slice(0, KEEP.l);
  o.sx = keep(o.sx, (q) => isO(q) && W.SECRET[q.k]).slice(0, 3);
  for (const k of ['j', 'of']) if (o[k] && !(W.JOB[o[k].id] && nums(o[k], 'to', 'h', 'n', 'c', 'f', 'fr'))) o[k] = null;
  if (o.c && !(CALLS[o.c.id] && isO(o.c.d) && nums(o.c, 'o', 'at', 'un', 'v'))) o.c = null;
  if (o.qc && !(CALLS[o.qc.id] && isO(o.qc.d) && nums(o.qc, 'o', 'at', 'to', 'v') && W.WHO[o.qc.o])) o.qc = null;
  if (o.way && !nums(o.way, 'o', 'at')) o.way = null;
  if (o.ev && !(W.EVENT[o.ev.k] && nums(o.ev, 'to'))) o.ev = null;
  if (o.fi && !nums(o.fi, 'at', 'i', 'o')) o.fi = null;
  if (o.pl && !(nums(o.pl, 'o', 'on', 'y') && typeof o.pl.k === 'string')) o.pl = null;
  if (o.sb && !nums(o.sb, 'o', 'y', 'on')) o.sb = null;
  if (o.mo && !nums(o.mo, 'b', 'g')) o.mo = null;
  for (const [k, ...K] of [['bt', 'o', 'w', 'l', 'to'], ['dr', 'n', 'to'], ['pr', 'i', 'b', 'to'], ['jd', 'x', 'n', 'to'], ['ly', 'x', 'to'], ['ask', 'to', 'n'], ['hd', 'x', 'on', 'n'], ['nb', 'o', 'on']]) if (o[k] && !nums(o[k], ...K)) o[k] = null;
  if (o.fo < 1 || o.fo > 3) o.fo = 1;
  return o;
}
export function ensure(s, now) {
  // makes or repairs s.P, never throws
  if (!isO(s)) return null;
  const t = num(now) || num(s.t);
  if (isO(s.P) && good.has(s.P)) return s.P;
  let P;
  try {
    P = isO(s.P) ? mend(JSON.parse(JSON.stringify(s.P)), start(s, t)) : start(s, t);
  } catch {
    P = start(s, t);
  }
  s.P = P;
  good.add(P);
  return P;
}
const here = (s) => !!(LL.hasTown() && s.home >= 0 && s.L && s.L.own && !s.L.over); // is there a town to be sneaky in?

// ---------- words with the blanks filled in ----------
const who = (o) => (W.WHO[o] || W.WHO[4]).short,
  n0 = (v) => Math.round(num(v)).toLocaleString('en-CA'),
  cash = (v) => `$${n0(v)}`,
  some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const span = (q) => {
  q = Math.max(1, Math.round(q));
  return q < 100 ? some(q, 'second') : q < 100 * 60 ? some(Math.round(q / 60), 'minute') : q < 40 * H ? some(Math.round(q / H), 'hour') : some(Math.round((q / D) * 2) / 2, 'day');
};
const fill = (t, s, d) =>
  ((d = isO(d) ? d : {}), String(t))
    .replace(/\{(\w+)\}/g, (q, k) => {
      if (watch.on && !['home', 'code', 'for', 'half'].includes(k) && d[k === 'st' ? 'i' : /^h(e|im|is)$/i.test(k) ? 'x' : /^yh/i.test(k) ? 'y' : k] === undefined) saw('blank', `{${k}} in ${t}`);
      if (k === 'home') return LL.street(s, s.home) || 'your street';
      if (k === 'code') return s.code ? `${s.code.slice(0, 3)} ${s.code.slice(3)}` : LL.street(s, s.home) || 'your street'; // your postal code
      if (k === 'st') return LL.street(s, d.i) || 'that street';
      if (k === 'x' || k === 'y') return who(d[k]);
      const h = /^(y?)([hH])(e|im|is)$/.exec(k); // {he} {him} {his} is {x}, {yhe} is {y}, {He} starts a sentence
      if (h) return ((t) => (h[2] === 'H' ? t[0].toUpperCase() + t.slice(1) : t))((W.WHO[d[h[1] || 'x']] || {}).he?.[{ e: 0, im: 1, is: 2 }[h[3]]] || 'they');
      if (k === 'n' || k === 'm') return cash(d[k]);
      if (k === 'b') return n0(d.b);
      if (k === 'for') return span(d.f || T(s, 'truce'));
      if (k === 'half') return span(d.h || T(s, 'half'));
      return d[k] ?? '';
    })
    .replace(/'/g, '’');
const curl = (t) => String(t).replace(/'/g, '’'),
  list = (A) => (Array.isArray(A) ? A : [A]);

// ---------- one thing that happens, and everything that comes of it ----------
// c = { s, P, now, o who it is about, d the details, up gains, dn costs, lk feelings changed, N news, go who is coming now }
const ctx = (s, now, o = 0, d = {}) => ({ s, P: s.P, now: Math.round(now), o, d, up: [], dn: [], lk: {}, N: [], go: null, l0: s.P ? s.P.w.map((w) => w.l) : [] });
const plus = (c, k, t) => c.up.some((q) => q.t === t) || c.up.push({ k, t }),
  minus = (c, k, t) => c.dn.some((q) => q.t === t) || c.dn.push({ k, t });
const KEEP = { h: 22, f: 10, l: 4, b: 6400 }; // how many texts, how much news, how many calls with what came of them, and how many bytes in all we keep
const small = (d) => {
  // only what the words need, so the save stays small
  const o = {};
  for (const k of ['x', 'y', 'i', 'n', 'm', 'b', 'k', 'w', 'f', 'h']) if (d && (typeof d[k] === 'number' || typeof d[k] === 'string')) o[k] = d[k];
  return o;
};
const newsLine = (key, s, q) => fill(list(W.NEWS[key])[num(isO(q) && q.v)] || list(W.NEWS[key])[0], s, q);
function news(c, key, d = {}, k = 'ev', o = d.x || 0) {
  const q = small(d),
    A = list(W.NEWS[key]);
  if (A.length > 1) {
    // not the way you heard it last time
    const last = c.P.f.find((f) => f[2] === key);
    q.v = Math.floor(rnd(c.P) * A.length);
    if (last && isO(last[3]) && num(last[3].v) === q.v) q.v = (q.v + 1) % A.length;
  }
  const text = newsLine(key, c.s, q);
  c.P.f = [[Math.round((c.now - c.P.b) / 1000), o, key, q, k], ...c.P.f].slice(0, KEEP.f);
  c.N.push({ o, text, k });
  return text;
}
function vary(c, key, A) {
  // one of several ways to say it: not one you heard lately
  const P = c.P,
    L = list(A),
    had = new Set(P.rp),
    K = L.map((_, n) => `${key}${n}`),
    F = K.filter((k) => !had.has(k)),
    k = F.length ? one(P, F) : K.sort((a, b) => P.rp.indexOf(a) - P.rp.indexOf(b))[0]; // all of them: the one from longest ago
  saw('said', k);
  if (L.length > 1) P.rp = [...P.rp.filter((q) => q !== k), k].slice(-24);
  return L[+k.slice(key.length)] || '';
}
const words = (path) => path.split('.').reduce((a, k) => a && a[k], W.TEXT);
function text(c, o, group, d) {
  // a text message from somebody: one you have not seen lately
  const A = words(group);
  if (!A || !A.length) return;
  const had = new Set(c.P.h.map((q) => q[2])),
    L = A.map((_, n) => n).filter((n) => !had.has(`${group}.${n}`)),
    key = `${group}.${L.length ? one(c.P, L) : Math.floor(rnd(c.P) * A.length)}`;
  say(c, o, key, d);
}
function say(c, o, key, d) {
  const q = small(d);
  c.P.h = [...c.P.h, [Math.round((c.now - c.P.b) / 1000), o, key, ...(Object.keys(q).length ? [q] : [])]].slice(-KEEP.h);
  c.P.un[o] = Math.min(99, (c.P.un[o] || 0) + 1);
  const t = list(words(key)).at(-1);
  c.N.push({ o, text: fill(t, c.s, q), k: 'text' });
}

// ---------- money, in step with what you earn ----------
const level = (s) => clamp(Math.round(s.P.st.lv || Math.min(6, R.hq(s))), 1, 6);
export function unit(s) {
  // OURS: a bit under half of one raid (cash and oil together) plus an hour of everything you own
  const shops = (s.b || []).reduce((n, b) => n + (b.k === 'shop' ? R.rate(b) : 0), 0);
  return Math.max(300, 0.6 * R.loot(level(s)).cash + shops + (here(s) ? LL.pay(s).all : 0));
}
const round2 = (n) => {
  const p = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, n))) - 1);
  return Math.max(10, Math.round(n / p) * p);
};
const money = (c, k) => round2(unit(c.s) * k * (0.85 + rnd(c.P) * 0.3));
const gain = (c, n, w = 'cash') => {
  n = Math.round(num(n));
  c.s[w] = num(c.s[w]) + n;
  plus(c, w, w === 'cash' ? `+${cash(n)}` : `+${n0(n)} oil`);
  saw('money', { n, w });
};
const spend = (c, n, w = 'cash') => {
  // while testing nothing is ever out of reach: it takes what is there
  n = Math.round(Math.min(num(n), Math.max(0, num(c.s[w]))));
  c.s[w] = num(c.s[w]) - n;
  minus(c, w, w === 'cash' ? `${cash(n)} paid` : `${n0(n)} oil gone`);
  saw('money', { n: -n, w });
};
const fav = (c, n) => {
  c.P.fav = clamp(num(c.P.fav) + n, 0, 20);
  (n > 0 ? plus : minus)(c, 'favour', n > 0 ? `+${some(n, 'favour')}` : `${some(-n, 'favour')} used`);
};

// ---------- feelings ----------
const like = (c, o, v, kind, mem, i, x) => {
  // the closer to the end of the scale, the less it moves
  const w = c.P.w[o];
  if (!w || !v) return;
  v *= (kind && SOUL[o].care[kind]) || 1;
  v *= v > 0 ? 1 - Math.max(0, w.l) / 125 : 1 - Math.max(0, -w.l) / 125;
  w.l = clamp(Math.round((w.l + v) * 10) / 10, -100, 100);
  c.lk[o] = (c.lk[o] || 0) + v;
  if (mem) memo(c, o, mem, i, x);
};
const memo = (c, o, key, i, x) => {
  const w = c.P.w[o];
  w.m = [[key, Math.round((c.now - c.P.b) / 1000), ...(i !== undefined || x ? [i ?? -1] : []), ...(x ? [x] : [])], ...w.m.filter((m) => m[0] !== key)].slice(0, 4);
};
const bond = (P, a, b) => num(P.r[PAIR[`${a}${b}`]]);
const rel = (c, a, b, v, quiet) => {
  // two gangs get closer or fall out
  const n = PAIR[`${a}${b}`];
  if (n === undefined) return;
  const was = c.P.r[n];
  c.P.r[n] = clamp(Math.round(was + v), -100, 100);
  if (quiet) return;
  if (v <= -30) plus(c, 'sword', `${who(a)} and ${who(b)} are fighting`);
  else if (v >= 15) plus(c, 'mood', `${who(a)} and ${who(b)} get along better`);
  if (was > -50 && c.P.r[n] <= -50) news(c, 'war', { x: a, y: b }, 'feud');
  if (was < 60 && c.P.r[n] >= 60) news(c, 'pact', { x: a, y: b }, 'feud');
};
// how you play, and what the town calls you for it
const play = (c, st, n = 1) => {
  // the last thirty or so things you did, newer ones count more
  if (st) for (const k of ['l', 'r', 'x']) c.P.st[k] = Math.round((c.P.st[k] * 0.97 + (k === st ? n : 0)) * 100) / 100;
};
const STYLE = { l: 'loyal', r: 'ruthless', x: 'sneaky' };
function styleOf(P) {
  const { l, r, x } = P.st,
    n = l + r + x,
    [a, b] = [l, r, x].sort((q, w) => w - q);
  return n < 4 || a < n * 0.38 || a - b < n * 0.06 ? '' : a === l ? (P.rat > P.t ? '' : 'loyal') : a === r ? 'ruthless' : 'sneaky';
}
export function rep(s) {
  const P = ensure(s, s.t),
    k = P.rat > P.t ? 'rat' : styleOf(P) || 'none';
  return { k, name: curl(W.REP[k][0]), say: curl(W.REP[k][1]) };
}

// ---------- deals ----------
// what can run between you and somebody. word = you promised not to hit them, soft = it can go bad while it runs
const KINDS = {
  truce: { word: 1, soft: 1 },
  prot: { word: 1, soft: 1 }, // you pay them
  shake: { word: 1, soft: 1 }, // they pay you
  gang: {}, // they fight beside you once, against x
  hire: {}, // the same, for money, against anybody
  loan: {}, // you owe them
  owe: {}, // they owe you
  sold: { soft: 0 }, // a street you sold them
};
const on = (P, k, o) => P.dl.find((d) => d.k === k && (!o || d.o === o)),
  word = (P, o) => P.dl.find((d) => d.o === o && KINDS[d.k].word),
  end = (P, d) => (P.dl = P.dl.filter((q) => q !== d));
function deal(c, k, o, secs, x = {}) {
  const P = c.P,
    t = !!c.s.test,
    to = Math.round(c.now + secs * 1000),
    bk = Math.round(c.now + secs * 1000 * (t ? 0.5 + rnd(P) * 0.32 : 0.3 + rnd(P) * 0.35)), // in the real game you have to be around for it, so they start looking for the moment earlier
    d = { k, o, at: c.now, to, r: Math.round(rnd(P) * 1000) / 1000, bk, tl: Math.round(Math.max(c.now + 20e3, bk - (t ? 75 + rnd(P) * 45 : (3 + rnd(P) * 4) * H) * 1000)), ...x };
  if (P.kn && KINDS[k].soft) {
    // the testing button: this one goes bad, and soon
    P.kn = 0;
    Object.assign(d, { r: 0, tl: c.now + 15e3, bk: c.now + 62e3 });
  }
  if (k === 'sold') for (const q of ['r', 'bk', 'tl']) delete d[q];
  P.dl.push(d);
  saw('deal', d);
  return d;
}
function truce(c, o, secs) {
  const P = c.P,
    was = on(P, 'truce', o);
  for (const d of P.dl.filter((q) => q.o === o && (q.k === 'shake' || q.k === 'prot'))) end(P, d);
  if (was) {
    was.to += Math.round(secs * 1000);
    was.r = Math.round(rnd(P) * 1000) / 1000;
    was.bk = Math.round(c.now + (was.to - c.now) * (0.45 + rnd(P) * 0.35));
    was.tl = Math.round(was.bk - (c.s.test ? 85 : 4 * H) * 1000);
    was.td = 0;
  } else deal(c, 'truce', o, secs, c.d.r === undefined ? {} : c.s.test ? { r: c.d.r, tl: c.now + 75e3, bk: c.now + 165e3 } : { r: c.d.r });
  if (P.way && P.way.o === o) P.way = null;
  plus(c, 'truce', `Truce with ${who(o)} for ${span(secs)}`);
  if (!was) news(c, 'truce', { x: o }, 'deal');
}
const held = (s, o) => (here(s) ? LL.held(s, o).length : 20);
const full = (s) => clamp(num(s.cash) / Math.max(1, R.cap(s, 'cash')), 0, 1),
  rich = (s) => s.P.po < s.P.t && full(s) > 0.55;
function tempt(s, o) {
  // how good you look to rob right now, 0 to 1
  const P = s.P,
    last = (s.hits || [])[0];
  return clamp((P.po > P.t ? 0 : full(s) * 0.6) + (last && last.stars > 0 ? 0.25 : 0) + (held(s, o) < 14 ? 0.3 : 0) + (P.eye ? 0.15 : 0), 0, 1);
}
export function risk(s, d) {
  // the chance that this deal goes bad. d.r was rolled when you shook hands: under this number, it does
  const P = s.P,
    q = SOUL[d.o],
    l = P.w[d.o].l;
  return clamp(
    (1 - q.hon) * 0.52 +
      (Math.max(0, -l) / 100) * 0.45 -
      (Math.max(0, l) / 100) * (d.o === 2 ? 0.1 : 0.2) +
      tempt(s, d.o) * q.greed * 0.3 +
      (P.rat > P.t ? 0.12 : 0) +
      (d.o === 1 && styleOf(P) === 'sneaky' ? 0.12 : 0) + // he can't stand a sneak
      Math.min(5, P.st.broke) * 0.04 -
      Math.min(5, P.st.kept) * 0.01 -
      (styleOf(P) === 'loyal' ? 0.06 : 0) +
      num(d.ad),
    0.03,
    0.85,
  );
}
const goesBad = (s, d) => d.r < risk(s, d);

// ---------- what waits for a raid ----------
// dark seconds, blind guns, guards percent, show traps, late seconds, noboss, crew squads, grudge bonus. o = whose street, -1 anybody, 0 = your own base
const MANY = { crew: 1 };
function fx(c, k, o, n, x = {}) {
  const P = c.P,
    to = Math.round(c.now + T(c.s, 'trick') * 1000 * (x.long || 1)),
    was = !MANY[k] && P.fx.find((f) => f.k === k && f.o === o);
  delete x.long;
  if (was) Object.assign(was, { n: k === 'guards' ? Math.min(was.n, n) : Math.max(was.n, n), to, ...x });
  else P.fx = [...P.fx, { k, o, n, to, ...x }].slice(-12);
  const at = o > 0 ? `Next ${who(o)} street: ` : 'Next raid: ',
    t = o
      ? { dark: [`${at}guns dark for ${n} seconds`, 'dark'], show: [`${at}you see every trap`, 'eye'], guards: [`${at}${n < 56 ? 'half the guards' : 'fewer guards'}`, 'late'], late: [`${at}guards sleep ${n} seconds`, 'late'], noboss: [`${at}the Boss is away`, 'late'], blind: [`${at}${some(n, 'gun')} switched off`, 'dark'] }[k]
      : null;
  if (k === 'crew' && !o) return; // they stand at your gate, whoever sent them says so
  if (k === 'crew') plus(c, 'ally', `${some(n, 'extra squad')} ${x.u > 1 ? `for ${x.u} raids` : 'next raid'}`);
  else if (t && !x.hush) plus(c, t[1], t[0]);
  else if (!o && !x.hush && k === 'guards' && n > 100) plus(c, 'shield', 'Your guards are ready for the next one');
}
const ready = (P, now) => num(P.rdy) > now;
const getReady = (c) => {
  // Murray's second line: nobody gets at your guns, and a deal that was about to go bad mostly does not
  c.P.rdy = Math.round(c.now + T(c.s, 'half') * 1000 * 1.4);
  fx(c, 'guards', 0, 130, { hush: 1 });
  plus(c, 'shield', `Guns and guards ready for ${span(T(c.s, 'half') * 1.4)}`);
};
const hide = (c, secs) => {
  c.P.sh = Math.max(c.P.sh, Math.round(c.now + secs * 1000));
  if (!c.s.test) c.s.shield = Math.max(num(c.s.shield), c.P.sh);
  plus(c, 'shield', `Nobody raids you for ${span(secs)}`);
};
const spare = (c, o, secs) => {
  c.P.w[o].z = Math.max(num(c.P.w[o].z), Math.round(c.now + secs * 1000));
  plus(c, 'shield', `${who(o)} stays away for ${span(secs)}`);
};
function reason(c, o) {
  // why they come to your base: one of W.COMES
  const w = c.P.w[o];
  if (c.y && (c.o === o || c.y === 'deal' || c.y === 'lights' || c.y === 'look')) return c.y;
  return w.l < 0 && w.m.some((m) => W.SORE.has(m[0])) ? 'old' : full(c.s) > 0.5 ? 'rich' : 'bored';
}
const sore = (s, o) => {
  // the last thing they hold against you, in their own words
  const m = s.P.w[o].m.find((q) => W.SORE.has(q[0]));
  return m ? fill(W.MEM[m[0]] || '', s, { i: m[2], x: m[3] }) : '';
};
function whyWay(s) {
  const { o, y } = s.P.way,
    m = sore(s, o),
    k = W.COMES[y] && (y !== 'old' || m) ? y : 'bored',
    [q, h, z] = W.WHO[o].he;
  return curl(W.COMES[k].replace(/\{(\w+)\}/g, (_, a) => ({ he: q, him: h, his: z, He: q[0].toUpperCase() + q.slice(1), m })[a]));
}
function come(c, o, k = 1) {
  // they are on their way to your base
  const P = c.P;
  if (!P.way) {
    const secs = Math.round(T(c.s, 'way') * k);
    P.way = { o, at: Math.round(c.now + secs * 1000), y: reason(c, o) };
    news(c, 'way', { x: o, k: secs }, 'way');
    saw('way', o);
    const f = GANGS.find((x) => x !== o && P.w[x].l > 50);
    if (f && !P.fx.some((q) => q.k === 'crew' && !q.o) && rnd(P) < 0.45) {
      // somebody who has your back stands at your gate
      P.fx = [...P.fx, { k: 'crew', o: 0, n: 2, f, to: until(c, 'trick') }].slice(-12);
      news(c, 'help', { x: f }, 'help');
    }
  }
  c.go = { o: P.way.o, secs: Math.max(1, Math.round((P.way.at - c.now) / 1000)) };
}
const secret = (c, k, x, y) => {
  c.P.sx = [{ k, x, ...(y ? { y } : {}) }, ...c.P.sx.filter((q) => q.k !== k)].slice(0, 3);
};
const forget = (P, k) => (P.sx = P.sx.filter((q) => q.k !== k));
function ratOut(c, x) {
  // you broke your word, and the town heard
  const P = c.P;
  P.rat = Math.round(c.now + T(c.s, 'rat') * 1000);
  P.st.broke++;
  minus(c, 'rat', `They call you a rat for ${span(T(c.s, 'rat'))}`);
  news(c, 'broke', { x }, 'rat');
  saw('rat', x);
}
// calls that come later because of this one. secs are seconds of looking at the game
function later(c, id, d = {}, secs = 60, p = 2, re) {
  const P = c.P;
  if (P.q.some((q) => q.id === id)) return;
  P.q = [...P.q, { id, d, on: Math.round(P.on + secs), p, to: Math.round(c.now + (c.s.test ? 15 * 60 : 2 * D) * (re ? 400 : 1000)), ...(re ? { re: 1 } : {}) }].sort((a, b) => b.p - a.p).slice(0, 8);
}

// ---------- streets ----------
const mine = (c) => (here(c.s) ? LL.nearest(c.s, 0) : []),
  theirs = (c, o) => (here(c.s) ? LL.nearest(c.s, o) : []);
const close = (c, L, n = 5) => (L.length ? one(c.P, L.slice(0, n)) : undefined);
function grab(c, x, y) {
  // gang y takes a street off gang x, beside its own if it can
  const s = c.s,
    L = theirs(c, x);
  if (L.length < 4) return undefined;
  const g = LL.G(s),
    i = L.find((j) => g.nb[j].some((q) => s.L.own[q][0] === y)) ?? L[L.length - 1];
  if (!LL.hand(s, i, y)) return undefined;
  news(c, 'hitx', { x, y, i }, 'feud');
  return i;
}
const other = (c, o, f = () => 1) => weigh(c.P, GANGS.filter((x) => x !== o), (x) => Math.max(0.05, f(x))),
  third = (a, b) => 6 - a - b;
const foe = (c, o) => other(c, o, (x) => 1.2 - bond(c.P, o, x) / 60); // somebody they do not like

// ---------- the calls ----------
// o who rings, w how often when nothing special is going on (0 = only when something leads to it), if = can it ring now, d the details (null = not now),
// any = they ring about this even when they hate you (then nobody calls about a loan or a wedding),
// a the answers: A(style, what happens → which reply, { p chance that it goes well, n which amount you need, hid do not show the odds, bad it means trouble })
// style: l = straight, r = rough, x = sneaky. lost = what happens when nobody picks up
// P.cn counts the calls by their place in this list: once the game is out, new ones go at the very end
const A = (st, go, q) => ({ st, go, ...q });
const yes = (k, f) => (c, ok) => (ok ? k : f);
const quiet = (c) => !on(c.P, 'gang') && !c.P.way;
const peace = (o) => ({
  o,
  w: 1.5,
  any: 1,
  if: (c) => c.P.w[o].l > -60,
  ok: (c) => !word(c.P, o),
  d: (c) => ({ f: T(c.s, 'truce'), n: money(c, 0.35) }),
  a: [
    A('l', (c) => (truce(c, o, c.d.f), like(c, o, 5), 'yes')),
    A('r', (c, ok) => (ok ? (gain(c, c.d.n), truce(c, o, c.d.f), 'paid') : (like(c, o, -4), 'nopay')), { p: (c) => 0.45 + c.P.w[o].l / 250 }),
    A('r', (c) => (like(c, o, -7), 'nah')),
  ],
});
const gangUp = (o) => ({
  o,
  w: 1.3,
  if: (c) => quiet(c) && c.P.w[o].l > -25,
  d: (c) => ({ x: foe(c, o), k: 3, n: money(c, 0.35) }),
  a: [
    A('l', (c) => (deal(c, 'gang', o, T(c.s, 'gang'), { x: c.d.x, n: 3 }), plus(c, 'ally', `3 ${who(o)} squads against ${who(c.d.x)}`), like(c, o, 6), 'in')),
    A('r', (c, ok) => (ok ? (gain(c, c.d.n), deal(c, 'gang', o, T(c.s, 'gang'), { x: c.d.x, n: 3, ad: 0.06 }), plus(c, 'ally', `3 ${who(o)} squads against ${who(c.d.x)}`), 'paid') : (like(c, o, -6), 'nopay')), { p: 0.45 }),
    A('x', (c, ok) => (like(c, c.d.x, 15, 'word', 'warned'), ok ? (secret(c, 'tip', o), 'warn') : (like(c, o, -20, 'sneak', 'snitch', undefined, c.d.x), 'caught')), { p: 0.6 }),
  ],
});
const beside = (o) => ({
  // they saw you fight beside somebody else
  o,
  w: 0,
  ok: (c) => !on(c.P, 'gang'),
  d: (c) => ({ x: foe(c, o), k: 3, n: money(c, 0.4) }),
  a: [
    A('l', (c) => (like(c, o, 4), 'biz')),
    A('', (c) => (deal(c, 'gang', o, T(c.s, 'gang'), { x: c.d.x, n: 3 }), plus(c, 'ally', `3 ${who(o)} squads against ${who(c.d.x)}`), like(c, o, 8), 'ride')),
    A('r', (c, ok) => (ok ? (gain(c, c.d.n), 'more') : (like(c, o, -14, 'word', 'against', undefined, c.d.x), 'blow')), { p: 0.5 }),
  ],
});
const pickOne = (o) => ({
  o,
  w: 1,
  any: 1,
  if: (c) => GANGS.some((x) => x !== o && bond(c.P, o, x) < -25 && c.P.w[x].l > -20) && c.P.w[o].l > -20,
  d: (c) => ({ x: GANGS.filter((x) => x !== o).sort((a, b) => bond(c.P, o, a) - bond(c.P, o, b))[0], n: money(c, 0.4) }),
  a: [
    A('l', (c) => (like(c, o, 16, 'word', 'picked', undefined, c.d.x), like(c, c.d.x, -12, '', 'passed', undefined, o), 'you')),
    A('', (c) => (like(c, c.d.x, 15, 'word', 'picked', undefined, o), like(c, o, -13, '', 'passed', undefined, c.d.x), 'them')),
    A('x', (c) => (gain(c, c.d.n * 2), secret(c, 'both', o, c.d.x), 'both')),
  ],
});
const nervous = (o) => ({
  // you broke your word to somebody else
  o,
  w: 0,
  d: (c) => ({ x: c.d.x, n: money(c, 0.16) }),
  a: [
    A('l', (c) => (spend(c, c.d.n), like(c, o, 12, 'money'), c.P.dl.filter((d) => d.o === o).forEach((d) => (d.ad = num(d.ad) - 0.15)), 'good'), { n: 'n' }),
    A('r', (c, ok) => (ok ? (like(c, o, 6), 'nod') : (like(c, o, -10, '', 'ratx', undefined, c.d.x), 'move')), { p: 0.5 }),
    A('x', (c) => (like(c, o, 6, '', 'face'), fx(c, 'guards', o, 115, { hush: 1, up: 1 }), minus(c, 'shield', `${who(o)} has more guards next time`), 'pencil')),
  ],
});
const beggar = (o) => ({
  o,
  w: 2,
  any: 1,
  if: (c) => held(c.s, o) < 12 && !on(c.P, 'owe', o),
  d: (c) => {
    const i = close(c, theirs(c, o), 3);
    return i === undefined ? null : { k: held(c.s, o), n: money(c, 0.4), m: 0, i };
  },
  a: [
    A('l', (c) => (spend(c, c.d.n), deal(c, 'owe', o, T(c.s, 'loan'), { m: c.d.m }), like(c, o, 22, 'money', 'lent'), 'lend'), { n: 'n' }),
    A('r', (c) => (spend(c, c.d.n), hand(c, c.d.i, 0), like(c, o, -3, '', 'bstreet', c.d.i), 'street'), { n: 'n' }),
    A('r', (c) => (like(c, o, -15, '', 'wash'), 'wash')),
  ],
});
const hand = (c, i, to) => {
  if (!here(c.s) || !LL.hand(c.s, i, to)) return false;
  if (to) minus(c, 'map', `${who(to)} gets ${LL.street(c.s, i)}`);
  else plus(c, 'map', `${LL.street(c.s, i)} is yours`);
  return true;
};
// the same three answers whenever somebody warns you: ask them, get ready, feed them a lie
const TELL = [
  A('l', (c) => askThem(c, c.d.x)),
  A('r', (c) => (spend(c, c.d.n), getReady(c), { t: vary(c, 'rd', W.TELLING.ready) }), { n: 'n' }),
  A('x', (c, ok) => lieTo(c, c.d.x, ok), { p: (c) => gullible(c, c.d.x) }),
];
const warning = (o) => ({ o, w: 0, ok: (c) => !!word(c.P, c.d.x), a: TELL });
const gullible = (c, x) => clamp([0, 0.72, 0.4, 0.52][x] + (styleOf(c.P) === 'sneaky' ? 0.15 : 0), 0, 0.95);
function askThem(c, x) {
  const d = word(c.P, x) || on(c.P, 'gang', x) || on(c.P, 'hire', x),
    bad = !!((d && goesBad(c.s, d)) || (c.P.pl && c.P.pl.o === x));
  if (d) d.ad = num(d.ad) - (bad ? 0.1 : 0.03); // now they know that you know
  like(c, x, bad ? -1 : 3, 'nerve', 'askme');
  c.tip = ['You asked straight out', `How did ${W.WHO[x].he[0]} say it? If it sounded off, get your base ready.`];
  return { t: vary(c, `a${x}${bad ? 'b' : 'g'}`, W.TELLING.ask[x][bad ? 'bad' : 'ok']) };
}
function lieTo(c, x, ok) {
  const d = word(c.P, x);
  if (ok) {
    if (d) d.ly = 1;
    c.P.ly = { x, to: until(c, 'truce') };
    plus(c, 'eye', `${who(x)} looks in the wrong place`);
    return { t: vary(c, 'ly', W.TELLING.lie.yes) };
  }
  like(c, x, -6, 'sneak', 'lied');
  if (d) d.ad = num(d.ad) + 0.08;
  return { t: vary(c, 'ln', W.TELLING.lie.no) };
}
const workFor = (o) => ({
  // a job, by phone
  o,
  w: 0,
  ok: (c) => !c.P.j && !c.P.of,
  d: (c) => {
    const j = makeJob(c, o);
    return j && { j, x: j.x || other(c, o), w: ask(c.s, j), n: j.c, k: some(j.f, 'favour'), f: j.f0 };
  },
  a: [
    A('', (c) => (startJob(c, c.d.j), o < 4 && like(c, o, 4), 'yes')),
    A('', (c, ok) => {
      c.P.of = { ...c.d.j, to: Math.round(c.now + T(c.s, 'note') * 1000), ...(ok ? { kn: 1 } : {}) };
      plus(c, 'job', 'The note is in your jobs');
      c.d.y = c.d.j.cl;
      if (o < 4) return (like(c, o, 4, '', 'askme'), 'why');
      return ok ? 'who' : 'nowho';
    }, { p: o === 4 ? 0.55 : 1, hid: 1 }),
    A('', (c) => (o < 4 && like(c, o, -5), jobRest(c), 'no')),
  ],
  lost: (c) => {
    c.P.of = { ...c.d.j, to: Math.round(c.now + T(c.s, 'note') * 1000) };
    news(c, 'job', {}, 'job', o);
  },
});
const hates = (P, o) => P.w[o].l <= -40; // from here on the phone says so too
const loose = (c) => !c.P.w[1].m.some((m) => m[0] === 'thief'); // is Dozer still missing nothing?

const CALLS = {
  // ----- the Fixer -----
  hello: {
    o: 4,
    w: 0,
    a: [
      A('l', (c) => (GANGS.forEach((o) => like(c, o, 8, '', 'hi')), fav(c, 2), 'nice')),
      A('r', (c) => (fx(c, 'crew', -1, 2), 'loud')),
      A('x', (c) => (fx(c, 'dark', -1, 15), 'quiet')),
    ],
  },
  busy: {
    o: 4,
    w: 0.5,
    d: (c) => ({ x: c.P.pl ? c.P.pl.o : c.P.fo, n: money(c, 0.16) }),
    a: [
      A('', (c) => (fav(c, 1), like(c, 4, 5, '', 'dump'), 'dump')),
      A('l', (c, ok) => (ok ? (getReady(c), 'who') : 'nowho'), { p: 0.6 }),
      A('', (c) => (spend(c, c.d.n), (c.P.pl = null), like(c, 4, 6, '', 'pays'), 'pay'), { n: 'n' }),
    ],
  },
  tip: warning(4),
  tanya_tip: warning(5),
  murray_tip: warning(6),
  jas_tip: warning(7),
  bylaw: {
    o: 4,
    w: 1,
    d: (c) => ({ k: 2 + Math.floor(rnd(c.P) * 8), x: other(c, 0), n: money(c, 0.14), m: money(c, 0.1) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), hide(c, T(c.s, 'half')), 'rye'), { n: 'n' }),
      A('x', (c, ok) => (ok ? (fx(c, 'show', c.d.x, 1), 'sent') : (like(c, c.d.x, -12, 'sneak', 'snoop'), 'found')), { p: 0.65 }),
      A('r', (c, ok) => (ok ? 'fence' : (spend(c, c.d.m), 'ticket')), { p: 0.5 }),
    ],
  },
  frame: {
    o: 4,
    w: 1.2,
    d: (c) => {
      const x = other(c, 0);
      return { x, y: other(c, x) };
    },
    a: [
      A('x', (c) => (rel(c, c.d.x, c.d.y, -55), 'war')),
      A('l', (c) => (like(c, c.d.x, 8), like(c, c.d.y, 11, 'word', 'clear'), rel(c, c.d.x, c.d.y, 25), 'clear')),
      A('r', (c) => (like(c, c.d.y, 24, 'nerve', 'clear'), like(c, c.d.x, -18, 'fight'), come(c, c.d.x), 'me'), { bad: 1 }),
    ],
  },
  truth: {
    o: 4,
    w: 0,
    ok: (c) => !!c.P.sb && c.P.sb.o !== c.P.sb.y,
    d: (c) => ({ x: c.P.sb ? c.P.sb.o : 2, y: c.P.sb ? c.P.sb.y : 1 }),
    go: (c) => {
      news(c, 'truthcame', { x: c.d.x, y: c.d.y }, 'ev');
      c.P.sb = null;
    },
    a: [
      A('l', (c) => (rel(c, c.d.x, c.d.y, -60), like(c, c.d.y, 8, 'word', 'clear'), 'show')),
      A('r', (c) => (fx(c, 'dark', c.d.x, 15), 'same')),
      A('x', (c) => ((c.P.kf = 1), fav(c, 1), (c.d.x = c.P.fo), (c.d.y = other(c, c.P.fo)), plus(c, 'eye', `He also works for ${who(c.P.fo)}`), 'pays')),
    ],
  },
  fix1: {
    o: 4,
    w: 0.9,
    if: (c) => c.P.st.n > 2 && !c.P.kf,
    d: (c) => ((c.P.kf = 1), { x: c.P.fo, n: money(c, 0.28) }),
    a: [
      A('x', (c) => (fx(c, 'show', c.d.x, 1), 'wants')),
      A('l', (c) => (spend(c, c.d.n), (c.P.ex = Math.round(c.now + T(c.s, 'truce') * 3000)), like(c, 4, 12, '', 'exclusive'), plus(c, 'mood', 'The Fixer works for you, and only you'), 'only'), { n: 'n' }),
      A('r', (c) => (like(c, 4, -22, '', 'fired'), (c.P.kf = 2), (c.P.ex = 0), 'fired')), // 2: he tells them everything now
    ],
  },
  miss4: {
    o: 4,
    w: 0,
    a: [
      A('l', (c) => (GANGS.forEach((o) => like(c, o, 4)), 'shift')),
      A('', (c) => ((c.P.hush = Math.round(c.P.on + (c.s.test ? 300 : 1200))), plus(c, 'late', 'Fewer calls for a while'), 'quiet')),
      A('', (c) => (fav(c, 1), like(c, 4, 6, '', 'obit'), 'read')),
    ],
  },
  rich4: {
    o: 4,
    w: 1.3,
    if: (c) => rich(c.s),
    d: (c) => ({ n: round2(Math.min(c.s.cash * 0.1, unit(c.s) * 0.8)) }),
    a: [
      A('', (c) => (spend(c, c.d.n), plus(c, 'cash', 'Buried, not gone'), later(c, 'stash', { m: round2(c.d.n * 1.15) }, c.s.test ? 200 : 900, 1), 'bury'), { n: 'n' }),
      A('r', (c) => (fx(c, 'guards', 0, 125), (c.P.eye = 1), 'come')),
      A('x', (c, ok) => (ok ? ((c.P.po = Math.round(c.now + T(c.s, 'truce') * 1000)), plus(c, 'eye', 'Nobody thinks you are worth robbing'), 'broke') : (GANGS.forEach((o) => like(c, o, -2)), 'nobody')), { p: 0.55 }),
    ],
  },
  stash: {
    o: 4,
    w: 0,
    a: [
      A('l', (c) => (gain(c, c.d.m), 'dig')),
      A('r', (c, ok) => (ok ? (gain(c, c.d.m * 2), 'more') : (minus(c, 'cash', `${cash(c.d.m)} gone for good`), 'gone')), { p: 0.55 }),
    ],
  },
  raffle: {
    o: 4,
    w: 1,
    d: (c) => ({ n: money(c, 0.16), x: (plotter(c) || { o: 1 }).o }),
    a: [
      A('l', (c) => (spend(c, c.d.n), GANGS.forEach((o) => like(c, o, 7, 'gift', 'raffle')), 'buy'), { n: 'n' }),
      A('x', (c) => (plotter(c) ? (getReady(c), 'hear') : 'calm')),
      A('r', (c) => (fx(c, 'guards', -1, 60), 'go')),
    ],
  },
  sneaky: {
    o: 4,
    w: 2,
    if: (c) => styleOf(c.P) === 'sneaky',
    d: (c) => ({ x: other(c, 0) }),
    a: [
      A('x', (c) => (fx(c, 'dark', c.d.x, 20), 'dark')),
      A('x', (c) => (fx(c, 'guards', c.d.x, 60), 'heat')),
      A('l', (c) => (fav(c, 2), 'quit')),
    ],
  },
  trail1: {
    o: 4,
    w: 1,
    if: (c) => loose(c) && !c.P.sx.some((q) => q.k === 'trailer'),
    d: (c) => ({ n: money(c, 0.22), m: money(c, 0.8), x: 1 }),
    a: [
      A('x', (c) => (spend(c, c.d.n), gain(c, c.d.m, 'oil'), secret(c, 'trailer', 1), later(c, 'trail2', { m: c.d.m }, c.s.test ? 130 : 700), 'buy'), { n: 'n' }),
      A('l', (c) => (like(c, 1, 7, 'word', 'warned'), 'whose')),
      A('', () => 'pass'),
    ],
  },
  trail3: {
    o: 4,
    w: 0,
    d: (c) => ({ x: other(c, 1), n: money(c, 0.1) }),
    a: [
      A('x', (c, ok) => (forget(c.P, 'trailer'), ok ? (rel(c, 1, c.d.x, -55), 'plant') : (like(c, 1, -38, 'sneak', 'thief'), like(c, c.d.x, -10), come(c, 1), 'seen')), { p: 0.6 }),
      A('', (c) => (spend(c, c.d.n), forget(c.P, 'trailer'), 'sink'), { n: 'n' }),
      A('l', (c, ok) => (forget(c.P, 'trailer'), ok ? (like(c, 1, 20, 'gift', 'trailer'), 'found') : (like(c, 1, -32, 'sneak', 'thief'), 'plates')), { p: 0.55 }),
    ],
  },
  job4: workFor(4),
  twist: {
    o: 4,
    w: 0,
    a: [
      A('', (c) => (spend(c, c.d.n), 'quiet'), { n: 'n' }),
      A('l', (c) => (like(c, c.d.x, 14, 'word', 'face'), like(c, c.d.y, -14), rel(c, c.d.x, c.d.y, -40), 'tell')),
      A('r', (c, ok) => (ok ? (gain(c, c.d.n), 'bonus') : (secret(c, 'job', c.d.x), 'nobonus')), { p: 0.45 }),
    ],
  },

  // ----- Dozer -----
  peace1: peace(1),
  gang1: gangUp(1),
  side1: beside(1),
  feud1: pickOne(1),
  doubt1: nervous(1),
  beg1: beggar(1),
  toll: {
    o: 1,
    f: 'mad',
    w: 0.8,
    any: 1,
    if: (c) => !word(c.P, 1),
    d: (c) => ({ n: money(c, 0.18) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 1, 11, 'money', 'toll'), 'pay'), { n: 'n' }),
      A('r', (c, ok) => (like(c, 1, ok ? 9 : 5, 'nerve', 'mouth'), ok ? 'stay' : (come(c, 1), 'come')), { p: 0.4, hid: 1, bad: 1 }),
      A('r', (c, ok) => (ok ? (gain(c, c.d.n), like(c, 1, 6, 'nerve', 'race'), 'win') : (spend(c, c.d.n * 2), like(c, 1, 4), 'lose')), { p: 0.5 }),
    ],
  },
  brawl: {
    o: 1,
    w: 1,
    d: (c) => ({ n: money(c, 0.3), m: money(c, 0.7) }),
    a: [
      A('', (c, ok) => (ok ? (gain(c, c.d.n), like(c, 1, 4, 'nerve', 'brawl'), 'mw') : (spend(c, c.d.n), 'ml')), { p: 0.58 }),
      A('r', (c, ok) => (ok ? (gain(c, c.d.m), like(c, 1, 9, 'nerve', 'brawl'), 'yw') : (like(c, 1, 4, 'nerve'), like(c, 2, -3), like(c, 3, -3), put(c, 2, 0, 'any'), 'yl')), { p: 0.42 }),
      A('x', (c, ok) => (ok ? (gain(c, c.d.n), 'iw') : (spend(c, c.d.n), like(c, 1, -20, 'sneak', 'ice'), 'il')), { p: 0.68 }),
    ],
  },
  furnace: {
    o: 1,
    w: 1,
    if: (c) => c.P.w[6].l > 0,
    d: (c) => ({ n: money(c, 0.5) }),
    a: [
      A('l', (c) => (like(c, 1, 22, 'word', 'furnace'), 'fix')),
      A('r', (c) => (gain(c, c.d.n), like(c, 1, -8, '', 'bill'), 'bill')),
      A('x', (c, ok) => (ok ? (fx(c, 'show', 1, 1), like(c, 1, 8, '', 'furnace'), 'spy') : (like(c, 1, -20, 'sneak', 'snoop'), 'caught')), { p: 0.65 }),
    ],
  },
  took1: {
    o: 1,
    f: 'mad',
    w: 0,
    ok: (c) => owns(c, c.d.i),
    d: (c) => ({ i: c.d.i, n: money(c, 0.6) }),
    a: [
      A('l', (c) => (like(c, 1, 12, 'word', 'tub'), 'tub')),
      A('r', (c, ok) => (like(c, 1, -8, '', 'mine', c.d.i), fx(c, 'guards', 1, 70), ok || come(c, 1), 'mine'), { p: 0.45, hid: 1, bad: 1 }),
      A('', (c) => (hand(c, c.d.i, 1), gain(c, c.d.n), like(c, 1, 9, '', 'soldback'), 'sell')),
    ],
  },
  flat1: {
    o: 1,
    f: 'mad',
    w: 0,
    d: (c) => ({ n: money(c, 0.16) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 1, 17, 'gift', 'canoe'), 'sorry'), { n: 'n' }),
      A('r', (c, ok) => (ok ? (like(c, 1, 5, 'nerve'), 'shrug') : (like(c, 1, -3, '', 'better'), come(c, 1), 'better')), { p: 0.45, hid: 1, bad: 1 }),
      A('r', (c) => (gain(c, c.d.n), like(c, 1, -11, '', 'ransom'), 'ransom')),
    ],
  },
  lost1: {
    o: 1,
    f: 'glad',
    w: 0,
    d: (c) => ({ n: money(c, 0.5) }),
    a: [
      A('l', (c) => (like(c, 1, 10), 'laugh')),
      A('r', (c) => ((c.P.bt = { o: 1, w: c.d.n, l: c.d.n, to: until(c, 'gang') }), plus(c, 'sword', `Beat him next time for ${cash(c.d.n)}`), 'bet')),
      A('x', (c, ok) => (ok ? (fx(c, 'guards', 1, 65), 'gate') : 'nope'), { p: 0.5 }),
    ],
  },
  won1: {
    o: 1,
    f: 'glad',
    w: 0,
    d: (c) => ({ n: money(c, 0.3) }),
    a: [
      A('l', (c) => (like(c, 1, 12), 'thanks')),
      A('', (c, ok) => (ok ? (gain(c, c.d.n), 'door') : (like(c, 1, 2), 'nodoor')), { p: 0.55 }),
      A('r', (c, ok) => (ok ? (like(c, 1, 12, 'nerve', 'mouth'), 'loose') : (like(c, 1, -6), come(c, 1), 'back')), { p: 0.55, bad: 1 }),
    ],
  },
  held1: {
    o: 1,
    w: 0,
    d: (c) => ({ n: money(c, 0.3) }),
    a: [
      A('l', (c) => (like(c, 1, 14, '', 'held'), 'tour')),
      A('r', (c) => (gain(c, c.d.n), like(c, 1, -3), 'loader')),
      A('', (c) => (hide(c, T(c.s, 'half')), 'tell')),
    ],
  },
  rat1: {
    o: 1,
    f: 'mad',
    w: 0,
    d: (c) => ({ n: money(c, 0.26) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 1, 14, 'word', 'sorry'), 'sorry'), { n: 'n' }),
      A('x', (c) => (like(c, 1, -7, '', 'cross'), like(c, 2, 6), like(c, 3, 5), 'cross')),
      A('r', (c) => (come(c, 1), 'other'), { bad: 1 }),
    ],
  },
  sign1: {
    o: 1,
    f: 'mad',
    w: 0,
    ok: (c) => c.P.bd.some((b) => !b.by && b.on === 1),
    a: [
      A('l', (c) => (unsign(c, 1), like(c, 1, 14, '', 'down'), 'down')),
      A('r', (c) => (like(c, 1, -4, '', 'sign'), come(c, 1), 'mom'), { bad: 1 }),
      A('', (c, ok) => (like(c, 1, ok ? 9 : -6), ok ? 'heart' : 'what'), { p: 0.5 }),
    ],
  },
  peewee: {
    o: 1,
    w: 0.9,
    d: (c) => {
      const n = money(c, 0.22);
      return { n, m: round2(n / 2) };
    },
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 1, 22, 'gift', 'kids'), 'buy'), { n: 'n' }),
      A('', (c) => (spend(c, c.d.m), like(c, 1, 7, 'gift'), 'half'), { n: 'm' }),
      A('r', (c) => (like(c, 1, -14, '', 'nokids'), 'no')),
    ],
  },
  kyle: {
    o: 1,
    w: 0.9,
    if: (c) => c.P.w[1].l > -30,
    d: (c) => ({ x: other(c, 1) }),
    a: [
      A('', (c) => (fx(c, 'crew', -1, 1), like(c, 1, 5, '', 'kyle'), 'take')),
      A('x', (c) => (fx(c, 'guards', c.d.x, 65), 'send')),
      A('l', (c) => (like(c, 1, 8), 'keep')),
    ],
  },
  loader: {
    o: 1,
    w: 0.9,
    d: () => ({}),
    a: [
      A('l', (c) => (like(c, 1, 16, 'word', 'winch'), 'winch')),
      A('x', (c) => (like(c, 2, 14), like(c, 1, -14, 'sneak', 'fish'), 'nikki')),
      A('r', (c) => (fx(c, 'crew', -1, 2), like(c, 1, -6), 'borrow')),
    ],
  },
  trail2: {
    o: 1,
    f: 'mad',
    w: 0,
    ok: (c) => c.P.sx.some((q) => q.k === 'trailer'),
    d: (c) => ({ m: num(c.d.m), x: other(c, 1) }),
    a: [
      A('l', (c) => (spend(c, c.d.m, 'oil'), forget(c.P, 'trailer'), like(c, 1, 30, 'word', 'trailer'), 'back')),
      A('x', (c) => (later(c, 'trail3', {}, c.s.test ? 110 : 600), 'no')),
      A('x', (c, ok) => (rel(c, 1, c.d.x, -60), ok || later(c, 'trail3', {}, c.s.test ? 110 : 600), 'blame'), { p: 0.5, hid: 1 }),
    ],
  },
  dog1: {
    o: 1,
    f: 'mad',
    w: 0.9,
    d: (c) => ({ n: money(c, 0.4) }),
    a: [
      A('l', (c) => (like(c, 1, 17, 'word', 'look'), later(c, 'dog2', { n: c.d.n }, 100), 'help')),
      A('', (c) => (rel(c, 1, 2, -45), later(c, 'dog2', { n: c.d.n }, 100), 'ask')),
      A('r', (c) => (like(c, 1, -7, '', 'dogmoney'), later(c, 'dog2', { n: c.d.n, z: 1 }, 100), 'reward')),
    ],
  },
  dog3: {
    o: 1,
    w: 0,
    a: [
      A('', (c) => (rel(c, 1, 2, -60), like(c, 1, 10, 'word'), like(c, 2, -18, '', 'snitch', undefined, 1), 'nikki')),
      A('x', (c) => (like(c, 2, 11, '', 'quiet'), 'no')),
      A('r', (c, ok) => (like(c, 1, ok ? 16 : -14, '', ok ? 0 : 'lied'), ok ? 'knit' : 'cant'), { p: 0.5 }),
    ],
  },
  poker1: {
    o: 1,
    w: 0.9,
    if: (c) => c.P.w[1].l > -30,
    d: (c) => ({ n: money(c, 0.28), m: money(c, 0.75) }),
    a: [
      A('', (c, ok) => (ok ? (later(c, 'poker2', { n: c.d.m }, 100), plus(c, 'cash', `He owes you ${cash(c.d.m)}`), 'win') : (later(c, 'poker3', { n: c.d.n }, 120), minus(c, 'cash', `You owe him ${cash(c.d.n)}`), 'lose')), { p: 0.46 }),
      A('x', (c, ok) => (ok ? (gain(c, c.d.m * 0.7), like(c, 2, 6), 'nw') : (spend(c, c.d.n), like(c, 1, -14, 'sneak', 'cheat'), like(c, 3, -12, 'sneak', 'cheat'), 'nl')), { p: 0.62 }),
      A('l', (c) => (spend(c, c.d.n), like(c, 1, 19, 'gift', 'cards'), 'let'), { n: 'n' }),
    ],
  },
  poker2: {
    o: 1,
    w: 0,
    a: [
      A('', (c) => (fx(c, 'crew', -1, 1, { u: 2, long: 2 }), 'truck')),
      A('l', (c) => (like(c, 1, 17, 'money', 'debt'), 'owe')),
      A('r', (c) => (gain(c, c.d.n), like(c, 1, -10), 'cash')),
    ],
  },
  cut1: {
    o: 1,
    f: 'mad',
    w: 0,
    ring: 0.6,
    ok: (c) => !!word(c.P, 1),
    d: (c) => ({ n: money(c, 0.26) }),
    lost: (c) => (drop1(c, 1), news(c, 'knife1', {}, 'knife', 1), come(c, 1)),
    a: [
      A('l', (c) => (drop1(c, 1), like(c, 1, 5, 'nerve', 'face'), come(c, 1, 1.7), 'thanks'), { bad: 1 }),
      A('', (c, ok) => (ok ? (spend(c, c.d.n), steady(c, 1), 'stop') : (drop1(c, 1), come(c, 1), 'nostop')), { p: 0.55, n: 'n' }),
      A('r', (c) => (drop1(c, 1), fx(c, 'guards', 0, 125), like(c, 1, 5, 'nerve', 'mouth'), come(c, 1), 'out'), { bad: 1 }),
    ],
  },
  job1: workFor(1),
  friend1: {
    o: 1,
    w: 0,
    d: (c) => ({ x: c.d.x }),
    lost: (c) => come(c, c.d.x),
    a: [
      A('l', (c) => (fx(c, 'crew', 0, 3, { f: 1 }), come(c, c.d.x), plus(c, 'ally', '3 Dozer squads at your gate'), memo(c, 1, 'gate'), 'gate'), { bad: 1 }),
      A('x', (c, ok) => (fx(c, 'guards', 0, ok ? 145 : 112, { hush: 1 }), come(c, c.d.x), plus(c, 'shield', ok ? 'They walk into a full garage' : 'A few more guards'), ok ? 'garage' : 'horn'), { p: 0.6, bad: 1 }),
      A('r', (c) => (like(c, 1, 4, 'nerve'), come(c, c.d.x), 'alone'), { bad: 1 }),
    ],
  },
  hate1: {
    o: 1,
    f: 'mad',
    w: 1.6,
    any: 1,
    if: (c) => hates(c.P, 1),
    d: (c) => ({ n: money(c, 0.2), m: money(c, 0.5) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 1, 24, 'word', 'sorry'), 'fix'), { n: 'n' }),
      A('r', (c) => ((c.P.bt = { o: 1, w: c.d.m, l: c.d.m, to: until(c, 'gang') }), plus(c, 'sword', `Beat him next time for ${cash(c.d.m)}`), like(c, 1, 6, 'nerve'), 'bet')),
      A('r', (c) => (like(c, 1, 8, 'nerve', 'mouth'), come(c, 1), 'come'), { bad: 1 }),
    ],
  },
  miss1: {
    o: 1,
    w: 0,
    a: [
      A('l', (c) => (like(c, 1, 5), 'shop')),
      A('r', (c) => (like(c, 1, 2), 'saw')),
      A('x', (c, ok) => (like(c, 1, ok ? 9 : -8, '', ok ? 0 : 'lied'), ok ? 'soup' : 'liar'), { p: 0.5 }),
    ],
  },

  // ----- Nikki -----
  peace2: peace(2),
  gang2: gangUp(2),
  side2: beside(2),
  feud2: pickOne(2),
  doubt2: nervous(2),
  beg2: beggar(2),
  took2: {
    o: 2,
    f: 'glad',
    w: 0,
    ok: (c) => owns(c, c.d.i),
    a: [
      A('l', (c) => (like(c, 2, 6, 'nerve', 'wave'), (c.P.eye = 1), 'wave')),
      A('r', (c) => (getReady(c), like(c, 2, -5), 'rip')),
      A('x', (c, ok) => (ok ? ((c.P.po = until(c, 'truce')), plus(c, 'eye', 'She thinks your vault is empty'), 'lie') : (like(c, 2, -4, '', 'lied'), 'fail')), { p: (c) => gullible(c, 2) + 0.1 }),
    ],
  },
  flat2: {
    o: 2,
    f: 'mad',
    w: 0,
    d: (c) => ({ n: money(c, 0.11) }),
    a: [
      A('', (c) => (like(c, 2, 10, 'nerve', 'eggs'), 'eggs')),
      A('l', (c) => (spend(c, c.d.n), like(c, 2, 16, 'gift', 'tent'), 'tent'), { n: 'n' }),
      A('r', (c) => (fx(c, 'guards', 0, 130), come(c, 2), 'five'), { bad: 1 }),
    ],
  },
  lost2: {
    o: 2,
    f: 'glad',
    w: 0,
    d: (c) => ({ n: money(c, 0.1) }),
    a: [
      A('', (c) => (spend(c, c.d.n), fx(c, 'show', 2, 1), 'tell'), { n: 'n' }),
      A('l', (c) => (like(c, 2, 9), 'keep')),
      A('x', (c, ok) => (ok ? (fx(c, 'show', 2, 1), like(c, 2, 4, 'nerve'), 'bluff') : (like(c, 2, -4, '', 'lied'), 'fail')), { p: 0.5 }),
    ],
  },
  won2: {
    o: 2,
    f: 'glad',
    w: 0,
    d: (c) => ({ n: money(c, 0.17), y: c.P.sb ? c.P.sb.y : other(c, 2), h: T(c.s, 'half') }),
    a: [
      A('', (c) => (spend(c, c.d.n), getReady(c), like(c, 2, 4, 'money'), 'hire'), { n: 'n' }),
      A('l', (c) => (like(c, 2, 4), 'blame')),
      A('x', (c, ok) => (ok ? (gain(c, c.d.n), 'bluff') : (like(c, 2, 2), 'call')), { p: 0.45 }),
    ],
  },
  held2: {
    o: 2,
    w: 0,
    d: (c) => ({ n: money(c, 0.4) }),
    a: [
      A('l', (c) => (fx(c, 'guards', 0, 120), 'no')),
      A('x', (c, ok) => (ok ? (spare(c, 2, T(c.s, 'half')), 'timer') : (like(c, 2, 4), 'swear')), { p: 0.55 }),
      A('r', (c) => (gain(c, c.d.n), fx(c, 'blind', 0, 1), minus(c, 'dark', 'One of your guns is off next time'), 'sold')),
    ],
  },
  rat2: {
    o: 2,
    f: 'mad',
    w: 0,
    d: () => ({}),
    a: [
      A('', (c) => (like(c, 2, 13, 'nerve'), 'cal')),
      A('x', (c) => (fx(c, 'show', 2, 1), 'thing')),
      A('r', (c) => (like(c, 2, 8, 'nerve'), come(c, 2), 'thu'), { bad: 1 }),
    ],
  },
  sign2: {
    o: 2,
    f: 'glad',
    w: 0,
    a: [
      A('l', (c) => (put(c, 2, 0, 'back'), like(c, 2, 8), 'look')),
      A('r', (c) => (put(c, 2, 0, 'back'), like(c, 2, -6), 'shut')),
      A('x', (c) => (put(c, 2, 0, 'back'), fav(c, 1), like(c, 2, -4), 'draw')),
    ],
  },
  couch: {
    o: 2,
    w: 1,
    d: (c) => ({ x: other(c, 2) }),
    a: [
      A('x', (c, ok) => (rel(c, 2, c.d.x, -35), like(c, 2, 6, '', 'told'), grab(c, c.d.x, 2), ok || like(c, c.d.x, -14, 'sneak', 'snitch', undefined, c.d.x), ok ? 'ten' : 'snitch'), { p: 0.62 }),
      A('l', (c) => (like(c, 2, 15, '', 'told'), (c.P.eye = 1), 'you')),
      A('r', (c, ok) => (like(c, 2, ok ? 9 : -7, '', ok ? 0 : 'lied'), ok ? 'geese' : 'fail'), { p: 0.6 }),
    ],
  },
  dare1: {
    o: 2,
    w: 1,
    if: (c) => c.P.st.fa && !c.P.dr,
    d: (c) => {
      const n = money(c, 0.5);
      return { n, m: n * 2 };
    },
    a: [
      A('r', (c) => (dare(c, c.d.n), 'on')),
      A('r', (c, ok) => (dare(c, ok ? c.d.m : c.d.n), ok ? 'more' : 'same'), { p: 0.45 }),
      A('', (c) => (like(c, 2, -4, '', 'bored'), 'no')),
    ],
  },
  dare2: {
    o: 2,
    f: 'glad',
    w: 0,
    d: (c) => ({ x: other(c, 2), n: money(c, 0.9) }),
    a: [
      A('l', (c) => (like(c, 2, 9), 'act')),
      A('r', (c) => (dare(c, c.d.n), 'again')),
      A('x', (c) => (fx(c, 'show', c.d.x, 1), 'tower')),
    ],
  },
  lights: {
    o: 2,
    w: 1.1,
    if: (c) => c.P.w[2].l > -25,
    d: (c) => ({ x: foe(c, 2) }),
    a: [
      A('r', (c) => (fx(c, 'dark', c.d.x, 15), 'stand')),
      A('l', (c, ok) => (like(c, c.d.x, 17, 'word', 'warned'), ok || like(c, 2, -18, '', 'snitch', undefined, c.d.x), ok ? 'warn' : 'caught'), { p: 0.5 }),
      A('x', (c) => (fx(c, 'dark', c.d.x, 15), fx(c, 'dark', 0, 10, { hush: 1 }), minus(c, 'dark', 'Your own guns start dark next time'), like(c, 2, 10, 'nerve'), 'mine')),
    ],
  },
  driver: {
    o: 2,
    w: 0.9,
    if: (c) => !c.P.spy,
    d: (c) => ({ n: money(c, 0.08), z: rnd(c.P) < 0.45 ? 1 : 0 }),
    a: [
      A('', (c) => (fx(c, 'crew', -1, 1, { u: 2, long: 2 }), c.d.z && ((c.P.spy = 1), later(c, 'driver2', {}, c.s.test ? 260 : 900)), 'take')),
      A('x', (c) => (spend(c, c.d.n), fx(c, 'crew', -1, 1, { u: 2, long: 2 }), c.d.z ? (fx(c, 'guards', 2, 65), 'spy') : 'watch'), { n: 'n' }),
      A('', () => 'no'),
    ],
  },
  heist: {
    o: 2,
    w: 1,
    if: (c) => c.P.w[2].l > -20,
    d: (c) => {
      const m = money(c, 0.75),
        b = money(c, 0.3);
      return { n: m * 2, m, b, w: cash(b) };
    },
    a: [
      A('', (c, ok) => {
        if (!ok) return (spend(c, c.d.b), like(c, 2, 4), 'lose');
        const short = rnd(c.P) < 0.25;
        gain(c, c.d.m * (short ? 0.6 : 1));
        like(c, 2, 8, 'nerve');
        return short ? 'short' : 'win';
      }, { p: 0.62 }),
      A('r', (c) => (gain(c, c.d.n), like(c, 2, -42, '', 'bag'), ratOut(c, 2), come(c, 2), 'run'), { bad: 1 }),
      A('x', (c, ok) => (gain(c, c.d.m), ok || like(c, 2, -16, 'sneak', 'basket'), 'tip'), { p: 0.4, hid: 1 }),
    ],
  },
  secret2: {
    o: 2,
    f: 'glad',
    w: 1.6,
    any: 1,
    if: (c) => c.P.sx.length > 0,
    d: (c) => {
      const q = one(c.P, c.P.sx);
      return { w: fill(W.SECRET[q.k][0], c.s, q), z: q.k, n: money(c, 0.24) };
    },
    a: [
      A('l', (c, ok) => (spend(c, c.d.n), ok && forget(c.P, c.d.z), 'pay'), { n: 'n', p: 0.75, hid: 1 }),
      A('r', (c) => (reveal(c, c.d.z), 'up')),
      A('x', (c, ok) => (ok ? (forget(c.P, c.d.z), like(c, 2, 9), 'laugh') : (reveal(c, c.d.z), 'flat')), { p: 0.48 }),
    ],
  },
  rich2: {
    o: 2,
    w: 1.3,
    any: 1,
    if: (c) => rich(c.s),
    d: (c) => ({ n: money(c, 0.14) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), spare(c, 2, T(c.s, 'truce')), like(c, 2, 5, 'money'), 'pay'), { n: 'n' }),
      A('r', (c, ok) => (ok ? (like(c, 2, 9, 'nerve', 'mouth'), 'meh') : (come(c, 2), 'come')), { p: 0.5, hid: 1, bad: 1 }),
      A('x', (c) => (getReady(c), 'freezer')),
    ],
  },
  mole1: {
    o: 2,
    f: 'glad',
    w: 0,
    ok: (c) => !!c.P.mo,
    d: (c) => {
      const b = c.P.mo ? c.P.mo.b : 5,
        // she is right about four times out of five
        q = rnd(c.P) < 0.8 ? b : other5(c, b);
      return { w: W.MOLE[q][0], z: q, n: money(c, 0.1) };
    },
    a: [
      A('', (c) => (spend(c, c.d.n), (c.d.w = W.MOLE[c.P.mo ? c.P.mo.b : c.d.z][1]), later(c, 'mole2', {}, 70), 'clue'), { n: 'n' }),
      A('x', (c) => ([5, 6, 7].forEach((o) => like(c, o, -2)), c.P.mo && (c.P.mo.tr = Math.round(c.P.on + 60)), later(c, 'mole2', {}, 110), 'trap')),
      A('', (c) => (later(c, 'mole2', {}, 220, 1), 'liar')),
    ],
  },
  dog2: {
    o: 2,
    w: 0,
    d: (c) => ({ n: num(c.d.n), z: c.d.z }),
    a: [
      A('l', (c) => (like(c, 1, 30, 'word', 'dog'), like(c, 2, 4), c.d.z && gain(c, c.d.n), 'home')),
      A('r', (c, ok) => (gain(c, c.d.n), secret(c, 'dog', 1), like(c, 2, 4), ok || like(c, 1, -6, 'sneak', 'dogmoney'), 'sell'), { p: 0.6, hid: 1 }),
      A('x', (c) => (like(c, 2, 16, '', 'quiet'), secret(c, 'dog', 1), later(c, 'dog3', {}, c.s.test ? 140 : 700), 'keep')),
    ],
  },
  poker3: {
    o: 2,
    f: 'glad',
    w: 0,
    d: (c) => ({ n: num(c.d.n), x: other(c, 2) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 2, 6, 'money', 'paid'), 'pay'), { n: 'n' }),
      A('x', (c, ok) => (like(c, 2, 10), ok || like(c, c.d.x, -12, 'sneak', 'snitch', undefined, c.d.x), 'gossip'), { p: 0.6 }),
      A('r', (c) => (like(c, 2, -6, '', 'unpaid'), scheme(c, 2, 'dark', 50), 'none'), { bad: 1 }),
    ],
  },
  cut2: {
    o: 2,
    f: 'glad',
    w: 0,
    ring: 0.6,
    ok: (c) => !!word(c.P, 2),
    d: (c) => ({ n: round2(Math.max(50, Math.min(num(c.s.cash) * 0.08, unit(c.s) * 0.6))) }),
    lost: (c) => (drop1(c, 2), news(c, 'knife2', {}, 'knife', 2), spend(c, c.d.n), news(c, 'thief', { n: c.d.n, w: W.CLUE[2][0] }, 'knife', 2)),
    a: [
      A('l', (c, ok) => (ok ? (steady(c, 2), like(c, 2, 8, 'nerve'), 'lock') : (drop1(c, 2), fx(c, 'dark', 0, 12), come(c, 2), 'nolock')), { p: (c) => (ready(c.P, c.now) ? 0.95 : 0.36), bad: 1 }),
      A('', (c) => (drop1(c, 2), spend(c, c.d.n), 'take')),
      A('r', (c) => (drop1(c, 2), like(c, 2, 4, 'nerve'), come(c, 2), 'fight'), { bad: 1 }),
    ],
  },
  job2: workFor(2),
  friend2: {
    o: 2,
    f: 'glad',
    w: 1.2,
    if: (c) => c.P.w[2].l > 42,
    d: (c) => ({ x: other(c, 2), n: money(c, 0.4) }),
    a: [
      A('r', (c) => (gain(c, c.d.n), 'split')),
      A('x', (c) => (fx(c, 'dark', c.d.x, 15), like(c, 2, 5), 'theirs')),
      A('l', (c) => (like(c, 2, 16, '', 'thanks'), 'thanks')),
    ],
  },
  fear2: {
    o: 2,
    w: 2,
    any: 1,
    if: (c) => styleOf(c.P) === 'ruthless' && !word(c.P, 2),
    d: (c) => ({ n: money(c, 0.5), f: T(c.s, 'half') }),
    a: [
      A('', (c) => (gain(c, c.d.n), truce(c, 2, c.d.f), 'ok')),
      A('r', (c, ok) => (gain(c, c.d.n * (ok ? 2 : 1)), like(c, 2, -5, '', 'squeeze'), truce(c, 2, c.d.f), ok ? 'dbl' : 'no2'), { p: 0.5 }),
      A('l', (c) => (like(c, 2, 20, '', 'fair'), 'free')),
    ],
  },
  hate2: {
    o: 2,
    f: 'mad',
    w: 1.6,
    any: 1,
    if: (c) => hates(c.P, 2),
    d: (c) => ({ x: foe(c, 2), n: money(c, 0.2) }),
    a: [
      A('x', (c) => (rel(c, 2, c.d.x, -35), like(c, 2, 9, 'nerve', 'second'), 'second')),
      A('l', (c) => (spend(c, c.d.n), like(c, 2, 24, 'money', 'sorry'), 'off'), { n: 'n' }),
      A('r', (c) => (put(c, 2, 0, 'any'), fav(c, 1), like(c, 2, 5, 'nerve'), 'sign')),
    ],
  },
  miss2: {
    o: 2,
    w: 0,
    d: (c) => ({ n: money(c, 0.15) }),
    a: [
      A('', (c) => (gain(c, c.d.n), 'offer')),
      A('l', (c) => (like(c, 2, 7), 'sleep')),
      A('r', (c) => (like(c, 2, -6, '', 'nocall'), 'mail')),
    ],
  },

  // ----- Duke -----
  peace3: peace(3),
  gang3: gangUp(3),
  side3: beside(3),
  feud3: pickOne(3),
  doubt3: nervous(3),
  beg3: beggar(3),
  took3: {
    o: 3,
    w: 0,
    ok: (c) => owns(c, c.d.i),
    d: (c) => ({ i: c.d.i, n: money(c, 0.14), m: money(c, 0.35) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 3, 9, 'money', 'paid'), 'pay'), { n: 'n' }),
      A('', (c) => (like(c, 3, -6, '', 'shovel'), 'shovel')),
      A('r', (c, ok) => (gain(c, c.d.m), like(c, 3, -14, '', 'plow'), ok || come(c, 3), 'plow'), { p: 0.55, hid: 1, bad: 1 }),
    ],
  },
  flat3: {
    o: 3,
    f: 'mad',
    w: 0,
    d: (c) => {
      const m = money(c, 0.2);
      return { n: m * 2, m, x: other(c, 3) };
    },
    a: [
      A('l', (c) => (spend(c, c.d.m), like(c, 3, 15, 'money', 'half'), 'half'), { n: 'm' }),
      A('r', (c) => (fav(c, 1), like(c, 3, -6, '', 'frame'), 'frame')),
      A('x', (c, ok) => (ok ? (rel(c, 3, c.d.x, -45), 'bill') : (like(c, 3, -13, 'sneak', 'lied'), 'lean')), { p: 0.55 }),
    ],
  },
  lost3: {
    o: 3,
    w: 0,
    d: (c) => ({ n: money(c, 0.12), m: money(c, 0.5) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), fx(c, 'crew', -1, 1), like(c, 3, 5, 'money', 'paid'), 'pay'), { n: 'n' }),
      A('', (c) => ((c.P.eye = 1), memo(c, 3, 'box'), 'keep')),
      A('r', (c) => ((c.P.bt = { o: 3, w: c.d.m, l: 0, to: until(c, 'gang') }), plus(c, 'sword', `Beat him next time for ${cash(c.d.m)}`), fx(c, 'guards', 3, 115, { hush: 1, up: 1 }), minus(c, 'shield', 'Duke is ready for you'), 'self')),
    ],
  },
  won3: {
    o: 3,
    f: 'glad',
    w: 0,
    d: (c) => ({ n: money(c, 0.17) }),
    a: [
      A('r', (c, ok) => (ok ? (gain(c, c.d.n), 'tax') : 'notax'), { p: 0.34 }),
      A('l', (c) => (like(c, 3, 8), spare(c, 3, T(c.s, 'half')), 'frame')),
      A('', (c) => (spend(c, c.d.n), getReady(c), 'weak'), { n: 'n' }),
    ],
  },
  held3: {
    o: 3,
    w: 0,
    d: (c) => ({ n: money(c, 0.4) }),
    a: [
      A('', (c) => (gain(c, c.d.n), 'pay')),
      A('r', (c) => (put(c, 0, 3), fav(c, 1), like(c, 3, -11, '', 'plaster'), 'sign')),
      A('l', (c) => (like(c, 3, 13, 'word', 'saw'), 'free')),
    ],
  },
  rat3: {
    o: 3,
    f: 'mad',
    w: 0,
    d: (c) => ({ n: money(c, 0.26), x: other(c, 3) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 3, 14, 'money', 'sorry'), 'cost'), { n: 'n' }),
      A('r', (c) => (like(c, 3, 5), 'front')),
      A('x', (c, ok) => (like(c, 3, 16), ok || like(c, c.d.x, -15, 'sneak', 'snitch', undefined, c.d.x), 'sell'), { p: 0.55 }),
    ],
  },
  sign3: {
    o: 3,
    w: 0,
    ok: (c) => c.P.bd.some((b) => !b.by && b.on === 3),
    d: (c) => ({ n: money(c, 0.11) }),
    a: [
      A('', (c) => (spend(c, c.d.n), like(c, 3, 6, 'money'), 'pay'), { n: 'n' }),
      A('l', (c) => (unsign(c, 3), like(c, 3, 8, '', 'down'), 'down')),
      A('r', (c) => (put(c, 0, 3, '', 1), fav(c, 1), like(c, 3, -10, '', 'sign'), 'more')),
    ],
  },
  loan1: {
    o: 3,
    w: 1,
    if: (c) => !on(c.P, 'loan') && full(c.s) < 0.5,
    d: (c) => {
      const n = money(c, 1.1);
      return { n, m: round2(n * 1.2), f: T(c.s, 'loan') };
    },
    a: [
      A('', (c) => (gain(c, c.d.n), deal(c, 'loan', 3, c.d.f, { m: c.d.m }), minus(c, 'late', `${cash(c.d.m)} back in ${span(c.d.f)}`), 'yes')),
      A('l', (c, ok) => (ok ? (gain(c, c.d.n), (c.d.m = round2(c.d.n * 1.06)), deal(c, 'loan', 3, c.d.f, { m: c.d.m }), minus(c, 'late', `${cash(c.d.m)} back in ${span(c.d.f)}`), like(c, 3, 4, '', 'back'), 'better') : 'nodeal'), { p: 0.5 }),
      A('', () => 'no'),
    ],
  },
  loan2: {
    o: 3,
    w: 0,
    ok: (c) => !!on(c.P, 'loan'),
    d: (c) => {
      const q = on(c.P, 'loan');
      return { m: q ? q.m : 0, h: q ? Math.max(60, (q.to - c.now) / 1000) : 60 };
    },
    a: [
      A('l', (c) => (spend(c, c.d.m), end(c.P, on(c.P, 'loan')), like(c, 3, 12, 'money', 'paid'), c.P.st.kept++, 'pay'), { n: 'm' }),
      A('', (c, ok) => {
        const q = on(c.P, 'loan');
        if (!ok || !q) return 'nohalf';
        spend(c, q.m / 2);
        q.m = round2(q.m / 2);
        q.to += T(c.s, 'half') * 1000;
        q.nag = 0;
        return 'half';
      }, { p: 0.5 }),
      A('r', (c) => (end(c.P, on(c.P, 'loan')), like(c, 3, -28, 'money', 'noloan'), come(c, 3), 'what'), { bad: 1 }),
    ],
  },
  loan3: {
    o: 3,
    f: 'mad',
    w: 0,
    ok: (c) => !!on(c.P, 'loan'),
    d: (c) => {
      const q = on(c.P, 'loan');
      return { m: q ? q.m : 0, n: round2((q ? q.m : 0) * 1.15) };
    },
    lost: (c) => (end(c.P, on(c.P, 'loan')), like(c, 3, -18, 'money', 'unpaid'), come(c, 3)),
    a: [
      A('l', (c) => (spend(c, c.d.n), end(c.P, on(c.P, 'loan')), like(c, 3, 5, 'money', 'paid'), 'pay'), { n: 'n' }),
      A('x', (c, ok) => {
        const q = on(c.P, 'loan');
        if (!ok) return (end(c.P, q), like(c, 3, -18, 'money', 'unpaid'), come(c, 3), 'new');
        if (q) Object.assign(q, { m: round2(q.m * 1.08), to: until(c, 'half'), nag: 1 });
        return 'next';
      }, { p: 0.45, bad: 1 }),
      A('r', (c) => (end(c.P, on(c.P, 'loan')), like(c, 3, -20, 'money', 'unpaid'), come(c, 3), 'fight'), { bad: 1 }),
    ],
  },
  buyst: {
    o: 3,
    w: 1,
    if: (c) => mine(c).length > 2,
    d: (c) => ({ i: close(c, mine(c)), n: money(c, 0.8) }),
    a: [
      A('', (c) => (sellTo(c, 3, c.d.i), gain(c, c.d.n), like(c, 3, 8, '', 'street', c.d.i), 'sold')),
      A('r', (c, ok) => (ok ? (sellTo(c, 3, c.d.i), gain(c, c.d.n * 2), 'dbl') : 'no2'), { p: 0.36 }),
      A('x', (c) => (sellTo(c, 3, c.d.i), gain(c, c.d.n), fx(c, 'key', 3, 1, { i: c.d.i, long: 2 }), plus(c, 'dark', 'You kept a key to that street'), 'key')),
    ],
  },
  sellst: {
    o: 3,
    w: 1,
    d: (c) => {
      const q = here(c.s) ? LL.near(c.s).find((a) => !a.def && a.o !== 3 && LL.reachable(c.s, a.i)) : null;
      return q && { i: q.i, x: q.o, n: money(c, 0.4), m: money(c, 0.7) };
    },
    a: [
      A('r', (c) => (spend(c, c.d.n), hand(c, c.d.i, 0), like(c, c.d.x, -19, '', 'took', c.d.i), 'buy'), { n: 'n' }),
      A('', (c) => (spend(c, c.d.m), hand(c, c.d.i, 0), 'papers'), { n: 'm' }),
      A('l', (c) => (like(c, c.d.x, 14, 'word', 'deal', undefined, 3), like(c, 3, -10), rel(c, 3, c.d.x, -35), 'tell')),
    ],
  },
  wed1: {
    o: 3,
    f: 'glad',
    w: 1,
    if: (c) => !c.P.wd,
    d: (c) => ((c.P.wd = 1), { n: money(c, 0.22) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 3, 18, 'gift', 'wedding'), later(c, 'wed2', {}, 75), later(c, 'wed3', {}, c.s.test ? 260 : 900), 'gift'), { n: 'n' }),
      A('', (c) => (like(c, 3, -3, '', 'toaster'), later(c, 'wed2', {}, 75), 'toast')),
      A('r', (c) => (fx(c, 'guards', 3, 45, { wd: 1 }), fx(c, 'late', 3, 10, { hush: 1 }), 'trucks')),
    ],
  },
  wed2: {
    o: 5,
    w: 0,
    d: (c) => ({ x: foe(c, 3) }),
    a: [
      A('r', (c) => (fx(c, 'guards', 3, 45, { wd: 1 }), fx(c, 'late', 3, 10, { hush: 1 }), 'walk')),
      A('l', (c) => (like(c, 3, 12, 'word', 'away'), later(c, 'wed3', {}, c.s.test ? 200 : 700), 'stay')),
      A('x', (c) => (rel(c, 3, c.d.x, -50), grab(c, 3, c.d.x), secret(c, 'tip', 3), 'tell')),
    ],
  },
  wed3: {
    o: 3,
    f: 'glad',
    w: 0,
    ok: (c) => !c.P.w[3].m.some((m) => m[0] === 'dance'),
    d: (c) => ({ f: T(c.s, 'truce') }),
    a: [A('l', (c) => (truce(c, 3, c.d.f), 'happy')), A('', (c) => (fav(c, 1), like(c, 3, 7), 'cake'))],
  },
  wed4: {
    o: 3,
    f: 'mad',
    w: 0,
    d: (c) => ({ n: money(c, 0.26), x: foe(c, 3) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 3, 14, 'money', 'sorry'), 'sorry'), { n: 'n' }),
      A('r', (c) => (come(c, 3), 'song'), { bad: 1 }),
      A('x', (c, ok) => (ok ? (rel(c, 3, c.d.x, -50), like(c, 3, 9), 'idea') : (like(c, 3, -9, 'sneak', 'lied'), 'noidea')), { p: 0.3 }),
    ],
  },
  print: {
    o: 3,
    w: 0,
    ring: 0.6,
    ok: (c) => !!word(c.P, 3),
    d: (c) => ({ n: money(c, 0.25) }),
    lost: (c) => (drop1(c, 3), news(c, 'knife3', {}, 'knife', 3), come(c, 3)),
    a: [
      A('', (c) => (spend(c, c.d.n), steady(c, 3), 'pay'), { n: 'n' }),
      A('r', (c) => (drop1(c, 3), come(c, 3), 'tue'), { bad: 1 }),
      A('x', (c, ok) => (ok ? (steady(c, 3), like(c, 3, 8, 'nerve', 'back'), 'page') : (drop1(c, 3), come(c, 3), 'nopage')), { p: (c) => (ready(c.P, c.now) ? 0.92 : 0.38), bad: 1 }),
    ],
  },
  auction: {
    o: 3,
    w: 0.9,
    d: (c) => ({ n: money(c, 0.18), m: money(c, 0.4) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), fx(c, 'crew', -1, 1, { u: 2, long: 2 }), like(c, 3, 8, 'money'), 'with'), { n: 'n' }),
      A('r', (c, ok) => (ok ? (spend(c, c.d.m), fx(c, 'crew', -1, 3), like(c, 3, -6), 'won') : (like(c, 3, 3), 'lost')), { p: 0.5, n: 'm' }),
      A('x', (c, ok) => (ok ? (fx(c, 'guards', 3, 70), 'up') : (like(c, 3, -15, 'sneak', 'tarp'), 'seen')), { p: 0.6 }),
    ],
  },
  judas3: {
    o: 3,
    w: 1.8,
    any: 1,
    if: (c) => !c.P.jd && [1, 2].some((x) => word(c.P, x)),
    d: (c) => {
      const x = [1, 2].find((q) => word(c.P, q));
      return x && { x, n: money(c, 1.6) };
    },
    a: [
      A('r', (c) => ((c.P.jd = { x: c.d.x, n: c.d.n, to: until(c, 'truce') }), plus(c, 'cash', `${cash(c.d.n)} the day you hit ${who(c.d.x)}`), 'yes')),
      A('l', (c) => (like(c, c.d.x, 12, 'word', 'word', undefined, c.d.x), like(c, 3, -3), 'no')),
      A('x', (c, ok) => (ok ? (gain(c, c.d.n * 0.3), like(c, c.d.x, 4), 'match') : (like(c, c.d.x, -4), 'nomatch')), { p: 0.5 }),
    ],
  },
  rich3: {
    o: 3,
    w: 1.3,
    any: 1,
    if: (c) => rich(c.s),
    d: (c) => ({ n: round2(num(c.s.cash)), m: money(c, 0.16) }),
    a: [
      A('l', (c) => (spend(c, c.d.m), hide(c, T(c.s, 'half')), like(c, 3, 5, 'money'), 'safe'), { n: 'm' }),
      A('x', (c) => (spend(c, c.d.m), fx(c, 'show', 3, 1), 'bino'), { n: 'm' }),
      A('', (c) => ((c.P.po = until(c, 'truce')), plus(c, 'eye', 'Nobody knows where your vault is'), like(c, 6, -4), 'move')),
    ],
  },
  cut3: {
    o: 3,
    w: 0,
    ring: 0.6,
    ok: (c) => !!word(c.P, 3),
    d: (c) => ({ x: weigh(c.P, [1, 2], (x) => (word(c.P, x) ? 0.01 : 1)), n: money(c, 0.27) }),
    lost: (c) => (drop1(c, 3), news(c, 'knife3', {}, 'knife', 3), come(c, c.d.x)),
    a: [
      A('', (c) => (spend(c, c.d.n), steady(c, 3), 'beat'), { n: 'n' }),
      A('r', (c) => (drop1(c, 3), come(c, c.d.x), 'who'), { bad: 1 }),
      A('l', (c) => (drop1(c, 3), 'done')),
    ],
  },
  job3: workFor(3),
  friend3: {
    o: 3,
    w: 1.2,
    if: (c) => c.P.w[3].l > 42,
    d: (c) => ({ x: foe(c, 3), n: money(c, 0.14) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 3, 12, 'money', 'paid'), 'pay'), { n: 'n' }),
      A('x', (c) => (spare(c, c.d.x, T(c.s, 'half')), 'whose')),
      A('r', (c) => (like(c, 3, 6, 'nerve'), 'no')),
    ],
  },
  hate3: {
    o: 3,
    f: 'mad',
    w: 1.6,
    any: 1,
    if: (c) => hates(c.P, 3),
    d: (c) => ({ n: money(c, 0.14), m: money(c, 0.2), h: T(c.s, 'half') }),
    a: [
      A('l', (c) => (like(c, 3, 14, '', 'lunch3'), 'what')),
      A('r', (c, ok) => (gain(c, c.d.n), like(c, 3, -8, '', 'bus'), ok || come(c, 3), 'sell'), { p: 0.6, hid: 1, bad: 1 }),
      A('', (c) => (spend(c, c.d.m), spare(c, 3, T(c.s, 'half')), like(c, 3, 6, 'money'), 'go'), { n: 'm' }),
    ],
  },
  miss3: {
    o: 3,
    w: 0,
    d: (c) => ({ n: money(c, 0.15) }),
    a: [
      A('', (c) => (gain(c, c.d.n), 'what')),
      A('l', (c) => (like(c, 3, 7), 'count')),
      A('r', (c) => (like(c, 3, -9, '', 'nocall'), 'stop')),
    ],
  },

  // ----- your squad -----
  tanya_rink: {
    o: 5,
    w: 1,
    d: (c) => ({ n: money(c, 0.15) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), fav(c, 1), like(c, 5, 14, '', 'fixed'), like(c, 1, 4), 'buy'), { n: 'n' }),
      A('', (c) => (like(c, 1, 8), like(c, 5, 6), 'dozer')),
      A('r', (c, ok) => (like(c, 5, ok ? 9 : -4), ok ? 'hose' : 'bump'), { p: 0.5 }),
    ],
  },
  tanya_push: {
    o: 5,
    w: 6,
    if: (c) => !!pushed(c, 1),
    ok: (c) => !!pushed(c, 1),
    d: (c) => {
      const p = pushed(c, 1);
      return p && { i: p.i, x: p.g, n: money(c, 0.16) };
    },
    a: [
      A('l', (c) => ((c.P.pr = { i: c.d.i, b: 5, to: until(c, 'gang') }), plus(c, 'map', 'Tanya is counting on you'), 'go')),
      A('', (c) => (spend(c, c.d.n), LL.calm(c.s, c.d.i), like(c, 5, 10, '', 'saved'), plus(c, 'map', `${LL.street(c.s, c.d.i)} is safe`), 'guys'), { n: 'n' }),
      A('r', (c, ok) => (ok ? (LL.calm(c.s, c.d.i), plus(c, 'map', `${LL.street(c.s, c.d.i)} is safe`), 'fry') : (like(c, 5, -3, '', 'nocome'), 'miss')), { p: 0.5 }),
    ],
  },
  tanya_tab: {
    o: 5,
    w: 0.9,
    d: (c) => ({ n: money(c, 0.06) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, 5, 8, '', 'tab'), like(c, 6, 9, '', 'tab'), 'pay'), { n: 'n' }),
      A('', (c) => (like(c, 6, -8), like(c, 5, 3), 'own')),
      A('r', (c, ok) => (ok ? (like(c, 5, 5), like(c, 6, 7), 'win') : (spend(c, c.d.n), like(c, 6, -2), 'lose')), { p: 0.55 }),
    ],
  },
  murray_weld: {
    o: 6,
    w: 1,
    d: (c) => ({ x: other(c, 0) }),
    a: [
      A('', (c) => (fx(c, 'guards', 0, 130), like(c, 6, -7, '', 'weld'), 'weld')),
      A('l', (c) => (like(c, 6, 15, '', 'knees'), 'home')),
      A('x', (c, ok) => (ok ? (fx(c, 'guards', c.d.x, 50), 'shut') : (like(c, c.d.x, -12, 'sneak', 'snoop'), 'seen')), { p: 0.65 }),
    ],
  },
  murray_hands: {
    o: 6,
    w: 0.9,
    d: (c) => ({ n: money(c, 0.16), m: money(c, 0.1), x: other(c, 0) }),
    a: [
      A('', (c) => (spend(c, c.d.n), fx(c, 'crew', -1, 2), 'hire'), { n: 'n' }),
      A('l', (c) => (spend(c, c.d.m), fav(c, 1), like(c, 6, 8, '', 'crew'), 'feed'), { n: 'm' }),
      A('x', (c, ok) => (ok ? (fx(c, 'guards', c.d.x, 65), 'yell') : (like(c, c.d.x, -4, 'sneak'), 'nobuy')), { p: 0.45 }),
    ],
  },
  jas_truck: {
    o: 7,
    w: 1,
    d: (c) => ({ x: other(c, 0), n: money(c, 0.35) }),
    a: [
      A('r', (c, ok) => (ok ? (gain(c, c.d.n), 'grab') : (like(c, c.d.x, -12, 'sneak', 'basket'), 'seen')), { p: 0.62 }),
      A('l', (c) => (like(c, c.d.x, 12, 'word', 'tow'), 'flag')),
      A('x', (c) => (fx(c, 'show', c.d.x, 1), 'follow')),
    ],
  },
  jas_ditch: {
    o: 7,
    w: 0.9,
    d: (c) => ({ x: other(c, 0), n: money(c, 0.08) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), fx(c, 'crew', -1, 1, { f: 7 }), like(c, 7, 10, '', 'tow'), 'tow'), { n: 'n' }),
      A('', (c, ok) => (ok ? (like(c, 7, 4), like(c, c.d.x, 4), 'ask') : (like(c, 7, -5), 'no')), { p: (c) => clamp(0.5 + c.P.w[c.d.x].l / 120, 0.1, 0.95) }),
      A('x', (c) => (fx(c, 'show', c.d.x, 1), like(c, 7, -8, '', 'ditch'), 'look')),
    ],
  },
  driver2: {
    o: 7,
    w: 0,
    ok: (c) => !!c.P.spy,
    d: () => ({}),
    a: [
      A('r', (c) => ((c.P.spy = 0), 'fire')),
      A('x', (c) => ((c.P.spy = 0), fx(c, 'guards', 2, 50), 'lies')),
      A('l', (c, ok) => ((c.P.spy = 0), ok ? (fx(c, 'crew', -1, 1, { u: 2, long: 2 }), 'stays') : 'runs'), { p: 0.5 }),
    ],
  },
  mole2: {
    o: 4,
    w: 0,
    ok: (c) => !!c.P.mo,
    d: () => ({}),
    a: [5, 6, 7].map((b) =>
      A('', (c) => {
        const m = c.P.mo;
        if (!m || m.b !== b) {
          like(c, b, -24, '', 'accused');
          later(c, 'mole4', { b, x: m ? m.g : 2 }, 40, 4);
          return 'wrong';
        }
        plus(c, 'eye', `It was ${who(b)}`);
        later(c, 'mole3', { b, x: m.g }, 40, 4);
        return 'right';
      }),
    ),
  },
  mole3: {
    o: (c) => c.d.b,
    w: 0,
    d: (c) => ({ b: c.d.b, x: c.d.x || 2 }),
    lost: (c) => ((c.P.mo = null), like(c, c.d.b, -10)),
    a: [
      A('r', (c) => ((c.P.mo = null), like(c, c.d.b, -60, '', 'fired'), plus(c, 'eye', 'Your plans are safe again'), 'out')),
      A('x', (c) => ((c.P.mo = null), like(c, c.d.b, -6, '', 'lied'), fx(c, 'guards', c.d.x, 50), fx(c, 'show', c.d.x, 1), 'lie')),
      A('l', (c) => ((c.P.mo = null), like(c, c.d.b, 40, '', 'forgave'), plus(c, 'eye', 'Your plans are safe again'), 'stay')),
    ],
  },
  mole4: {
    o: (c) => c.d.b,
    w: 0,
    d: (c) => ({ b: c.d.b, x: c.d.x || 2, n: money(c, 0.08) }),
    a: [
      A('l', (c) => (spend(c, c.d.n), like(c, c.d.b, 18, '', 'sorry'), 'sorry'), { n: 'n' }),
      A('r', (c) => (like(c, c.d.b, -6), 'had')),
      A('x', (c) => (like(c, c.d.b, 8), like(c, c.d.x, -8), 'blame')),
    ],
  },

  // ----- when something happens to the whole town -----
  ev_cold: {
    o: 6,
    w: 0,
    ok: (c) => event(c.P) === 'cold',
    d: (c) => ({ x: other(c, 0), n: money(c, 0.06) }),
    a: [
      A('r', (c) => (fx(c, 'guards', c.d.x, 55), 'foot')),
      A('l', (c) => (spend(c, c.d.n), like(c, c.d.x, 18, 'word', 'boost'), 'boost'), { n: 'n' }),
      A('', (c) => (hide(c, T(c.s, 'half')), like(c, 6, 6), 'bed')),
    ],
  },
  ev_game: {
    o: 5,
    w: 0,
    ok: (c) => event(c.P) === 'game',
    d: (c) => ({ x: other(c, 0), n: money(c, 0.08) }),
    a: [
      A('r', (c) => (fx(c, 'guards', c.d.x, 50), 'go')),
      A('x', (c) => (spend(c, c.d.n), fx(c, 'show', c.d.x, 1), 'round'), { n: 'n' }),
      A('l', (c) => (GANGS.forEach((o) => like(c, o, 6)), 'game')),
    ],
  },
  ev_playoff: {
    o: 5,
    w: 0,
    ok: (c) => event(c.P) === 'playoff',
    d: (c) => ({ x: other(c, 0), n: money(c, 0.08) }),
    a: [
      A('r', (c) => (fx(c, 'guards', c.d.x, 50), 'go')),
      A('x', (c) => (spend(c, c.d.n), fx(c, 'show', c.d.x, 1), 'round'), { n: 'n' }),
      A('l', (c) => (GANGS.forEach((o) => like(c, o, 6)), 'game')),
    ],
  },
  ev_dark: {
    o: 2,
    w: 0,
    ok: (c) => event(c.P) === 'blackout',
    d: () => ({}),
    a: [
      A('l', (c) => (like(c, 2, 20, '', 'believed'), 'believe')),
      A('x', (c) => (like(c, 2, 8), rel(c, 1, 2, -32), rel(c, 2, 3, -32), 'credit')),
      A('r', (c) => (fx(c, 'dark', -1, 18), 'use')),
    ],
  },
  ev_stop: {
    o: 7,
    w: 0,
    ok: (c) => event(c.P) === 'stop',
    d: (c) => ({ x: other(c, 0), n: money(c, 0.12) }),
    a: [
      A('r', (c) => (fx(c, 'guards', c.d.x, 50), 'hit')),
      A('l', (c) => (spend(c, c.d.n), like(c, c.d.x, 14, 'gift', 'coffee'), fav(c, 1), 'coffee'), { n: 'n' }),
      A('', (c) => (hide(c, T(c.s, 'half') * 1.5), 'grid')),
    ],
  },
  ev_oil: {
    o: 3,
    f: 'glad',
    w: 0,
    ok: (c) => event(c.P) === 'oil',
    d: (c) => {
      const b = round2(Math.min(num(c.s.oil) * 0.3, unit(c.s) * 0.7));
      return { b, n: round2(b * 1.3) };
    },
    a: [
      A('l', (c) => (spend(c, c.d.b, 'oil'), gain(c, c.d.n), 'sell')),
      A('r', (c, ok) => (spend(c, c.d.b, 'oil'), gain(c, c.d.n * (ok ? 1.6 : 0.5)), ok ? 'up' : 'down'), { p: 0.52 }),
      A('x', (c, ok) => (ok ? (gain(c, c.d.n), 'water') : (like(c, 3, -18, 'sneak', 'water'), 'taste')), { p: 0.5 }),
    ],
  },
  ev_hail: {
    o: 7,
    w: 0,
    ok: (c) => event(c.P) === 'hail',
    d: (c) => ({ x: other(c, 0), n: money(c, 0.1) }),
    a: [
      A('r', (c) => (fx(c, 'show', c.d.x, 1, { long: 1.5 }), 'map')),
      A('l', (c) => (like(c, c.d.x, 15, 'word', 'hail'), 'call')),
      A('', (c) => (spend(c, c.d.n), getReady(c), 'yard'), { n: 'n' }),
    ],
  },
  ev_ex: {
    o: 4,
    w: 0,
    ok: (c) => event(c.P) === 'ex',
    d: (c) => ({ x: other(c, 0), n: money(c, 0.18), m: money(c, 0.5) }),
    a: [
      A('', (c, ok) => (ok ? (gain(c, c.d.m), 'win') : (spend(c, c.d.n), 'lose')), { p: 0.42, n: 'n' }),
      A('l', (c) => (like(c, c.d.x, 15, '', 'wheel'), 'wheel')),
      A('x', (c, ok) => (ok ? (gain(c, c.d.m), 'rob') : (GANGS.forEach((o) => like(c, o, -6, '', 'booth')), 'seen')), { p: 0.5 }),
    ],
  },
  ev_border: {
    o: 4,
    w: 0,
    ok: (c) => event(c.P) === 'border',
    d: (c) => ({ x: other(c, 0), h: T(c.s, 'half') }),
    a: [
      A('', (c) => ((c.P.op = until(c, 'half')), plus(c, 'cash', `Your stores make double for ${span(T(c.s, 'half'))}`), 'open')),
      A('x', (c, ok) => (ok ? (fx(c, 'guards', c.d.x, 75), 'yard') : (like(c, c.d.x, -11, 'sneak', 'marker'), 'seen')), { p: 0.6 }),
      A('l', (c) => (fav(c, 2), 'back')),
    ],
  },
  // ----- the guide (guide.js): he rings once, on your very first day. Never drawn by chance. New calls go below this one, because P.cn counts them by their place in this list -----
  guide: {
    o: 4,
    w: 0,
    a: [A('', (c) => ((c.s.tut = 'start'), 'yes')), A('', (c) => (delete c.s.tut, 'no'))],
    lost: (c) => delete c.s.tut,
  },
};
CALLS.hello2 = { ...CALLS.hello }; // the same hello from somebody you have met
const other5 = (c, b) => one(c.P, [5, 6, 7].filter((q) => q !== b));
const until = (c, k) => Math.round(c.now + T(c.s, k) * 1000);
const owns = (c, i) => here(c.s) && !!c.s.L.own[i] && !c.s.L.own[i][0] && !c.s.L.own[i][1];
const pushed = (c, by) => here(c.s) && c.s.L.push.find((p) => c.s.L.own[p.i][1] === by && !c.s.L.own[p.i][0]);
const event = (P) => (P.ev && P.ev.to > P.t ? P.ev.k : '');
const plotter = (c) => c.P.pl || c.P.dl.find((d) => KINDS[d.k].soft && goesBad(c.s, d)); // is anybody up to something right now?
const drop1 = (c, o) => c.P.dl.filter((d) => d.o === o && KINDS[d.k].word).forEach((d) => end(c.P, d));
const steady = (c, o) => {
  // they thought better of it: the deal goes on and will not go bad any more
  const d = word(c.P, o);
  if (d) Object.assign(d, { r: 1, td: 0, cut: 0, tl: d.to });
  plus(c, 'truce', `The deal with ${who(o)} goes on`);
};
const sellTo = (c, o, i) => {
  if (hand(c, i, o)) deal(c, 'sold', o, T(c.s, 'truce'), { i });
};
const dare = (c, n) => {
  c.P.dr = { n, to: until(c, 'gang') };
  plus(c, 'sword', `Win one without powers for ${cash(n)}`);
};
function reveal(c, k) {
  // a secret goes up on a billboard, and the ones it is about can read
  const q = c.P.sx.find((a) => a.k === k);
  if (!q) return;
  forget(c.P, k);
  put(c, 2, 0, 'sec', 0, q);
  news(c, 'secret', {}, 'board', 2);
  for (const o of new Set([q.x, q.y])) if (o) like(c, o, -20, 'word', k === 'trailer' ? 'thief' : 'lied');
  minus(c, 'board', 'The whole town knows now');
}

// ---------- billboards ----------
const sign = (P, b) => (b.w === 'sec' ? W.SECRET[b.k] && W.SECRET[b.k][1] : b.by ? (W.BOARD[b.by][b.w] || [])[b.n] : W.BOARD.me[b.on][b.n]);
function put(c, by, on, w = 'any', more, q) {
  // by writes about on. They stand beside your street when they are about you, beside theirs when they are about them
  const P = c.P,
    A = by ? W.BOARD[by][w] || W.BOARD[by].any : W.BOARD.me[on],
    had = P.bd.map((b) => b.n);
  let n = q ? 0 : Math.floor(rnd(P) * A.length);
  if (!q && had.includes(n)) n = (n + 1) % A.length;
  const where = on ? theirs(c, on).slice(0, 4) : [c.s.home, ...mine(c).slice(0, 3)],
    i = where.length ? one(P, where) : c.s.home;
  stand(c, { i, by, on, w: q ? 'sec' : by ? (W.BOARD[by][w] ? w : 'any') : 'me', n, ...(q ? { k: q.k, x: q.x, y: q.y || 0 } : {}) }, more);
  if (by && !q) news(c, 'sign', { x: by, w: fill(sign(P, P.bd[0]), c.s, P.bd[0]) }, 'board');
}
function stand(c, b, more) {
  const P = c.P;
  P.bd = [{ id: `b${P.id++}`, ...b, at: c.now, to: until(c, 'board') }, ...P.bd.filter((q) => more || q.by !== b.by || q.on !== b.on)].slice(0, 6);
  saw('board', b);
}
const unsign = (c, o) => (c.P.bd = c.P.bd.filter((b) => b.by || b.on !== o));

// ---------- jobs ----------
// w how often, pay in units, f favours, fa = needs what facts(r) says about the fight, set = fills in the details, on = how much of it this raid did
// x = it is about one gang, so they need a street you can get to. can = could you do it right now? Nobody offers you a job you can't do (Sawyer, Jan 2, 2027)
// go = where the button under it takes you
const front = (c, x) => (here(c.s) ? LL.near(c.s).filter((q) => !q.def && q.o && (!x || q.o === x)) : []),
  most = (c, x, k) => front(c, x).reduce((n, q) => Math.max(n, R.rival(q.i, q.l).filter((b) => b.k === k).length), 0), // the most of these on one of their streets
  fans = (c, f) => GANGS.filter(f).sort((a, b) => c.P.w[b].l - c.P.w[a].l)[0];
const JOBS = {
  fell: { w: 3, pay: 1.9, f: 1, fa: 1, x: 1, can: (c, j) => most(c, j.x, j.t) > 0, go: (c, j) => ({ k: 'raid', o: j.x, i: (front(c, j.x).find((q) => R.rival(q.i, q.l).some((b) => b.k === j.t)) || {}).i }), set: (c, j) => { const A = ['cannon', 'tower', 'coil', 'mg', 'vault', 'tank', 'shop', 'pump'].filter((q) => most(c, j.x, q)); if (!A.length) return false; const k = one(c.P, A); j.t = k; j.w = W.KIND[k]; j.n = j.k = Math.min(k === 'vault' || k === 'tank' ? 2 : 3, most(c, j.x, k) * 2); return j.n > 1; }, on: (c, j, q, F) => (q.o === j.x ? num(F.fell && F.fell[j.t]) : 0) },
  bossup: { w: 2, pay: 2.2, f: 2, x: 1, on: (c, j, q, F) => (q.o === j.x && F.won && F.boss !== 0 && !F.bossdown ? 1 : 0) },
  nopower: { w: 2, pay: 1.9, f: 1, fa: 1, on: (c, j, q, F) => (F.won && F.cast === 0 ? 1 : 0) },
  sector: {
    w: 2,
    pay: 2.2,
    f: 1,
    can: (c, j) => front(c).some((q) => LL.G(c.s).sec[q.i] === j.i),
    go: (c, j) => ({ k: 'raid', i: (front(c).find((q) => LL.G(c.s).sec[q.i] === j.i) || {}).i }),
    set: (c, j) => {
      const S = front(c);
      if (!S.length) return false;
      j.i = LL.G(c.s).sec[one(c.P, S).i];
      j.w = LL.G(c.s).S[j.i].name;
    },
    on: (c, j, q, F) => (here(c.s) && LL.G(c.s).sec[q.i] === j.i && F.stars >= 2 && !q.def ? 1 : 0),
  },
  novault: { w: 1.2, pay: 2.5, f: 2, fa: 1, x: 1, on: (c, j, q, F) => (q.o === j.x && F.house && !num(F.fell && F.fell.vault) ? 1 : 0) },
  dark: { w: 1.5, pay: 1.7, f: 1, on: (c, j, q, F, m) => (F.won && (num(m.dark) > 0 || num(F.night) > 0.5) ? 1 : 0) },
  truce: { w: 1, pay: 1.7, f: 2, can: (c) => GANGS.some((o) => word(c.P, o) || c.P.w[o].l > -12), go: (c) => (GANGS.some((o) => word(c.P, o)) ? null : { k: 'who', o: fans(c, () => 1) }), set: (c, j) => ((j.s = c.s.test ? 300 : D), (j.n = c.s.test ? 5 : 8)) },
  friends: { w: 0.8, pay: 3.0, f: 3, can: (c) => pals(c.P) > 1, go: (c) => { const o = fans(c, (q) => c.P.w[q].l < 20); return o ? { k: 'who', o } : null; }, set: (c, j) => ((j.n = 3), (j.h = pals(c.P))) },
  collect: { w: 2, pay: 1.9, f: 1, set: (c, j) => ((j.n = 5), (j.m = round2(R.loot(level(c.s)).cash * 4)), (j.c0 = j.m)), on: (c, j, q, F) => ((j.g = num(j.g) + num(F.cash) + num(F.oil)), Math.floor((5 * j.g) / j.m) - j.h) },
  lose: { w: 1, pay: 2.2, f: 1, x: 1, on: (c, j, q, F) => (q.o === j.x && !F.stars ? (secret(c, 'lose', j.x), like(c, j.x, 5, '', 'lost'), 1) : 0) },
  board: { w: 1.5, pay: 1.0, f: 1, go: (c, j) => ({ k: 'board', o: j.x }) },
  wall: { w: 2, pay: 1.7, f: 1, fa: 1, x: 1, can: (c, j) => front(c, j.x).some((q) => q.l > 1), go: (c, j) => ({ k: 'raid', o: j.x, i: (front(c, j.x).find((q) => q.l > 1) || {}).i }), set: (c, j) => (j.n = j.k = 6 + 2 * Math.floor(rnd(c.P) * 4)), on: (c, j, q, F) => (q.o === j.x ? num(F.broke) : 0) },
  full: { w: 2, pay: 2.5, f: 1, x: 1, on: (c, j, q, F) => (q.o === j.x && F.stars === 3 ? 1 : 0) },
  quick: { w: 1.5, pay: 2.0, f: 1, fa: 1, set: (c, j) => (j.k = 90), on: (c, j, q, F) => (F.won && num(F.secs) < j.k ? 1 : 0) },
  small: { w: 1.5, pay: 2.0, f: 1, fa: 1, set: (c, j) => (j.k = Math.max(4, Math.ceil(R.room(c.s) * 0.7))), on: (c, j, q, F) => (F.won && num(F.sent) <= j.k ? 1 : 0) },
  bossdown: { w: 2, pay: 2.4, f: 1, x: 1, on: (c, j, q, F) => (q.o === j.x && F.bossdown ? 1 : 0) },
  gift: { w: 1, pay: 1.2, f: 1, can: (c, j) => deals(c.s, j.x, c.now).some((d) => d.id === 'gift' && !d.no), go: (c, j) => ({ k: 'who', o: j.x }) },
  feud: { w: 1, pay: 1.9, f: 2, can: (c) => deals(c.s, 4, c.now).some((d) => d.id === 'pin' && !d.no), go: () => ({ k: 'who', o: 4 }), set: (c, j) => { j.x = 1 + Math.floor(rnd(c.P) * 3); j.y = GANGS.filter((q) => q !== j.x).sort((a, b) => bond(c.P, j.x, a) - bond(c.P, j.x, b))[0]; return bond(c.P, j.x, j.y) > -40; } },
  save: { w: 3, pay: 2.0, f: 1, can: (c, j) => here(c.s) && c.s.L.push.some((p) => p.i === j.i), go: (c, j) => ({ k: 'raid', i: j.i }), set: (c, j) => { const p = here(c.s) && c.s.L.push[0]; if (!p) return false; j.i = p.i; j.x = p.g; }, on: (c, j, q, F) => (q.def && q.i === j.i && F.stars >= 2 ? 1 : 0) },
  judas: { w: 1.5, pay: 3.7, f: 2, can: (c, j) => !!word(c.P, j.x) && front(c, j.x).length > 0, set: (c, j) => { const x = GANGS.filter((q) => word(c.P, q)); if (!x.length) return false; j.x = one(c.P, x); } },
  nohouse: { w: 1.5, pay: 2.2, f: 1, fa: 1, x: 1, on: (c, j, q, F) => (q.o === j.x && F.won && !F.house ? 1 : 0) },
};
const able = (c, j) => {
  // is there anything you could do about this job right now?
  const K = JOBS[j.id];
  if (K.can) return !!K.can(c, j);
  return !K.on || front(c, K.x ? j.x : 0).length > 0;
};
const jobRest = (c) => (c.P.nj = Math.round(c.now + between(c.P, T(c.s, 'jobs')) * 1000));
function offers(c) {
  // work, every now and then: by phone, or a note under your wiper
  const P = c.P;
  if (P.j || P.of || c.now < P.nj || P.dir < 4 || P.way) return;
  jobRest(c);
  const o = weigh(P, [4, 1, 2, 3, 0], (q) => (q === 4 ? 4 : !q ? 1.5 : P.w[q].l > -35 ? 1.1 : 0));
  if (o && rnd(P) < 0.55 && !P.lo.slice(0, 12).includes(`job${o}`)) return later(c, `job${o}`, {}, 0, 2);
  const j = makeJob(c, o);
  if (!j) return;
  P.of = { ...j, to: until(c, 'note') };
  news(c, 'job', {}, 'job', o || 4);
}
const pals = (P) => GANGS.filter((o) => P.w[o].l >= 20).length;
function makeJob(c, from) {
  const P = c.P,
    had = new Set([...P.dn.slice(0, 4).map((d) => d.id), P.j && P.j.id]),
    L = Object.keys(JOBS).filter((k) => !had.has(k) && (!JOBS[k].fa || P.st.fa)),
    f0 = T(c.s, 'job');
  for (let n = 0; n < 24; n++) {
    const id = weigh(P, L, (k) => JOBS[k].w),
      K = JOBS[id],
      x = from && from < 4 ? foe(c, from) : other(c, 0, (o) => (word(P, o) ? 0.3 : 1)),
      j = { id, fr: from, x, n: 1, h: 0, f0 };
    if (K.set && K.set(c, j) === false) continue;
    if (from !== 4 && !W.JOB[id][2]) continue;
    if (from && from < 4 && j.x === from) continue;
    if (!able(c, j)) continue;
    j.c = money(c, K.pay * (c.s.test ? 1 : 1.8)); // a job that takes a day pays like one
    j.f = K.f;
    // who really pays: mostly somebody who does not like them
    j.cl = from && from < 4 ? from : weigh(P, GANGS.filter((o) => o !== j.x), (o) => 1.2 - bond(P, o, j.x) / 80);
    return j;
  }
  return null;
}
function startJob(c, j) {
  c.P.j = { ...j, to: Math.round(c.now + j.f0 * 1000), z: c.now };
  c.P.of = null;
  plus(c, 'job', 'You have a secret job');
  saw('job', j.id);
}
const ask = (s, j) => fill((j.fr !== 4 && W.JOB[j.id][2]) || W.JOB[j.id][1], s, jd(j)); // the Fixer puts it his way, everybody else another
const jd = (j) => ({ ...j, n: j.id === 'collect' ? j.m : j.n, f: j.s || j.f }); // what the words of a job need
const payOf = (j) => `${cash(j.c)} and ${some(j.f, 'favour')}`;
function jobStep(c, n) {
  const P = c.P,
    j = P.j;
  if (!j || !(n > 0)) return;
  j.h = Math.min(j.n, j.h + n);
  if (j.h < j.n) {
    news(c, 'jobpart', { w: `${fill(W.JOB[j.id][0], c.s, jd(j))}: ${j.id === 'collect' ? `${cash(round2(j.g))} so far` : `${j.h} of ${j.n}`}.` }, 'job', j.fr);
    return;
  }
  P.j = null;
  jobRest(c);
  saw('jobpay', j.c);
  gain(c, j.c);
  fav(c, j.f);
  news(c, 'jobdone', { w: `${payOf(j)}.` }, 'job', j.fr);
  if (j.fr > 0 && j.fr < 4) like(c, j.fr, 9, 'word', 'jobdone');
  else if (j.fr === 4) like(c, 4, 4, '', 'jobdone');
  const d = { id: j.id, fr: j.fr, at: c.now, c: j.c, f: j.f, n: j.n };
  for (const k of ['x', 'y', 'i', 'k', 'w', 'm', 's']) if (j[k] || j[k] === 0) d[k] = j[k]; // only what its words need
  P.dn = [d, ...P.dn].slice(0, 4);
  saw('jobdone', j.id);
  if (j.fr === 4 && j.cl !== j.x && !j.kn && rnd(P) < 0.4) later(c, 'twist', { x: j.x, y: j.cl, n: money(c, 0.2) }, c.s.test ? 90 : 500, 1);
}
export function jobs(s) {
  const P = ensure(s, s.t),
    c = ctx(s, P.t),
    show = (j, left, on) => ({
      id: j.id,
      from: j.fr || null,
      t: fill(W.JOB[j.id][0], s, jd(j)),
      say: ask(s, j),
      have: j.h || 0,
      n: j.n || 1,
      pay: payOf(j),
      secret: 1,
      left: Math.max(0, left),
      ...(W.HOW[j.id] ? { how: fill(W.HOW[j.id], s, jd(j)) } : {}),
      ...(on ? { go: JOBS[j.id].go ? JOBS[j.id].go(c, j) : { k: 'raid', o: JOBS[j.id].x || j.id === 'judas' ? j.x : 0 } } : {}),
      ...(j.x ? { x: j.x } : {}),
      ...(j.kn ? { by: j.cl } : {}),
    });
  return {
    now: P.j ? show(P.j, (P.j.to - P.t) / 1000, 1) : null,
    offer: !P.j && P.of ? show(P.of, (P.of.to - P.t) / 1000, 1) : null,
    done: P.dn.map((d) => ({ ...show(d, 0), at: d.at })),
  };
}
export function take(s, now = s.t) {
  const P = ensure(s, now);
  if (!P.of || P.j) return null;
  const c = ctx(s, now, P.of.fr || 4);
  startJob(c, P.of);
  return finish(c, W.CALL.job4[2].yes);
}
export function drop(s, now = s.t) {
  // walk away from the job you have, or burn the offer
  const P = ensure(s, now);
  const c = ctx(s, now, 4),
    o = P.j ? P.j.fr : 0;
  jobRest(c);
  if (!P.j) {
    P.of = null;
    return;
  }
  P.j = null;
  if (o) like(c, o, -5, '', 'jobno');
}

// ---------- somebody rings ----------
// calls you never had come first, and the same thing said for the fifth time mostly stays unsaid
const IDS = Object.keys(CALLS),
  seen = (P, id) => num(+P.cn[IDS.indexOf(id)]),
  count = (P, id) => {
    const A = P.cn.padEnd(IDS.length, '0').split('');
    A[IDS.indexOf(id)] = Math.min(9, seen(P, id) + 1);
    P.cn = A.join('');
  },
  FRESH = [4, 1.4, 0.8, 0.5, 0.35],
  AGAIN = [1, 0.8, 0.6, 0.5, 0.4];
const maybe = (c, p, id, d, secs, pr) => {
  // a call about something you just did
  if (CALLS[id] && rnd(c.P) < p * AGAIN[Math.min(4, seen(c.P, id))]) later(c, id, d, secs, pr, 1);
};
const rawCall = (id) => W.CALL[id],
  speaker = (K, c) => val(K.o, c);
function details(c, id, d) {
  // the details of a call, or null when it makes no sense right now
  const K = CALLS[id];
  c.d = { ...d };
  c.o = speaker(K, c);
  const q = K.d ? K.d(c) : c.d;
  return q === null || q === undefined || q === false ? null : { ...d, ...q };
}
function dial(c, id, d = {}, soft = 0) {
  // soft: it does not ring. They wait in your phone until you feel like it
  const K = CALLS[id],
    P = c.P,
    q = details(c, id, d);
  if (!q) return false;
  if (id.startsWith('beg') && !q.m) q.m = round2(q.n * 1.25);
  c.d = q;
  const o = speaker(K, c);
  if (K.ok && !K.ok(c)) return false;
  const many = list(rawCall(id)[0]).length;
  const v = (Math.floor(hash(Math.floor(P.b / 1000), IDS.indexOf(id)) * many) + seen(P, id)) % many;
  P.lo = [id, ...P.lo].slice(0, 13);
  if (soft) {
    const i = num(q.i);
    P.qc = { id, o, d: q, v, at: c.now, to: until(c, 'soft'), ...(q.i !== undefined && here(c.s) && c.s.L.own[i] ? { w: c.s.L.own[i][0] } : {}) };
    saw('soft', { id, o });
    return true;
  }
  P.c = { id, o, d: q, v, at: c.now, un: Math.round(c.now + T(c.s, 'ring') * 1000 * (c.s.test ? K.ring || 1 : 1)) };
  count(P, id);
  P.sn++;
  P.dy[1]++;
  saw('call', { id, o, text: fill(list(rawCall(id)[0])[P.c.v], c.s, q) });
  return true;
}
function ring(c) {
  // one thing at a time, never in a fight, never right after another one
  const { s, P, now } = c,
    t = !!s.test;
  if (P.c) {
    if (now > P.c.un + T(s, 'grace') * 1000) missed(c);
    return;
  }
  if (P.qc && (now > P.qc.to || !fits(c, P.qc))) {
    // they gave up, or it does not matter any more. Nobody minds
    P.qc = null;
    rest(c);
  }
  if (P.dir < 1 || P.way || P.on < P.hm + (t ? 40 : 60) || P.on < P.lc + T(s, 'pause')) return; // the Fixer says hello first
  P.q = P.q.filter((q) => q.to > now || q.p > 4);
  const q = P.q.filter((a) => a.on <= P.on && !P.lo.slice(0, 12).includes(a.id)).sort((a, b) => b.p - a.p || a.on - b.on)[0],
    now2 = q && q.p >= 3 && !q.re; // it can't wait: somebody warns you, or breaks his word
  if (!now2 && (P.qc || P.on < P.nx || P.on < num(P.hush))) return; // one of them waiting for you is enough
  const soft = now2 ? 0 : +((q && q.re) || P.on < P.ld || (!t && (P.sn >= OURS.visit + Math.floor((P.on - P.se) / OURS.more) || P.dy[1] >= OURS.day)));
  if (!now2 && !soft) P.ld = Math.round(P.on + T(s, 'loud'));
  if (q && !(q.re && P.al)) {
    P.q = P.q.filter((a) => a !== q);
    c.d = q.d;
    if (dial(c, q.id, q.d, soft)) P.al = q.re ? 1 : 0;
    return;
  }
  // nothing special, or they only just had their say about your last raid: whoever has a reason to ring
  if (!q && P.q.some((a) => a.p > 2 && a.on <= P.on + 45 && !P.lo.slice(0, 12).includes(a.id))) return; // something urgent is about to come: keep the line free
  P.al = 0;
  const last = P.h.length ? P.h[P.h.length - 1][1] : 0,
    L = Object.keys(CALLS).filter((id) => {
      const K = CALLS[id];
      c.o = typeof K.o === 'number' ? K.o : 0;
      c.d = {};
      return K.w > 0 && !P.lo.slice(0, 12).includes(id) && (K.any || !GANGS.includes(K.o) || !hates(P, K.o)) && (!K.if || K.if(c));
    });
  for (let n = 0; n < 4 && L.length; n++) {
    const id = weigh(P, L, (k) => CALLS[k].w * FRESH[Math.min(4, seen(P, k))] * (CALLS[k].o === last ? 0.4 : 1));
    if (dial(c, id, {}, soft)) return;
    L.splice(L.indexOf(id), 1);
  }
}
function fits(c, q) {
  // does it still make sense, now that they have waited for a while?
  const K = CALLS[q.id];
  if (q.w !== undefined && !(here(c.s) && c.s.L.own[q.d.i] && c.s.L.own[q.d.i][0] === q.w)) return false; // the street they wanted to talk about changed hands
  c.o = q.o;
  c.d = q.d;
  try {
    return !(K.ok && !K.ok(c)) && !(K.w > 0 && K.if && !K.if(c));
  } catch {
    return false;
  }
}
export function waiting(s) {
  // who would like to talk to you, whenever you feel like it
  const P = s && s.P,
    q = P && P.qc;
  return q && q.to > P.t ? { o: q.o, id: q.id, at: q.at, left: Math.round((q.to - P.t) / 1000), about: W.PLAIN[q.id] ? fill(W.PLAIN[q.id], s, q.d) : '' } : null;
}
export function pickup(s, now) {
  // you call them back: from here on it is a call like any other
  const P = ensure(s, now),
    q = P && P.qc;
  if (!q || P.c) return false;
  const c = ctx(s, now, q.o, q.d);
  P.qc = null;
  if (!fits(c, q)) {
    rest(c);
    return false;
  }
  P.c = { id: q.id, o: q.o, d: q.d, v: q.v, at: now, un: Math.round(now + Math.max(120, T(s, 'grace')) * 1000) };
  count(P, q.id);
  saw('call', { id: q.id, o: q.o, text: '' });
  return true;
}
export function ringNow(s, id, now) {
  // somebody who does not wait for a quiet moment, and lets it ring for as long as it takes (the guide)
  const P = ensure(s, now);
  if (!P || !here(s) || P.c || !dial(ctx(s, now), id)) return false;
  P.qc = null;
  P.c.un = now + 9e8;
  return true;
}
function rest(c, k = 1) {
  // a breather after a call
  const P = c.P;
  P.lc = P.on;
  P.nx = Math.round(P.on + between(P, T(c.s, 'gap')) * k);
}
function missed(c, hung) {
  const P = c.P,
    q = P.c,
    K = CALLS[q.id];
  P.c = null;
  c.o = q.o;
  c.d = q.d;
  if (!hung) P.st.i++;
  c.y = /^(cut|print)/.test(q.id) ? 'deal' : hung ? 'hung' : 'miss';
  rest(c, P.st.i > 2 ? 1.5 : 1); // somebody who never picks up is not called all day
  saw('missed', q.id);
  if (K.lost) K.lost(c);
  else if (q.o < 4) like(c, q.o, hung ? -2 : -1.5, '', hung ? 'hangup' : P.st.i > 2 ? 'nocall' : 0);
  if (!K.lost && P.st.i < 6) text(c, q.o, `${hung ? 'hung' : 'miss'}.${q.o}`);
  if (P.st.i >= 3 && P.st.i % 3 === 0) later(c, rnd(P) < 0.5 ? 'miss4' : `miss${1 + Math.floor(rnd(P) * 3)}`, {}, 30);
}
const face = (P, o) => (o > 3 || !o ? 'calm' : P.w[o].l >= 42 ? 'glad' : P.w[o].l < -42 ? 'mad' : 'calm');
export function call(s) {
  // who is ringing right now, and what you can answer
  const P = s && s.P;
  if (!P || !P.c || P.fi || P.t > P.c.un) return null;
  const q = P.c,
    K = CALLS[q.id],
    C = rawCall(q.id);
  if (!K || !C) return null;
  const c = ctx(s, P.t, q.o, q.d);
  return {
    id: q.id,
    o: q.o,
    face: q.o > 3 ? 'calm' : K.f || face(P, q.o),
    text: fill(list(C[0])[q.v] || list(C[0])[0], s, q.d),
    about: W.PLAIN[q.id] ? fill(W.PLAIN[q.id], s, q.d) : '', // the same in plain words
    at: q.at,
    until: q.un,
    opts: C[1].map(([t, say], i) => {
      const a = K.a[i],
        poor = a.n && !s.test && num(s.cash) < num(q.d[a.n]);
      return {
        t: fill(t, s, q.d),
        s: poor ? `You need ${cash(q.d[a.n])}. You have ${cash(s.cash)}.` : fill(say, s, q.d),
        ...(a.p !== undefined && !a.hid ? { odds: odds(val(a.p, c)) } : {}),
        ...(a.bad ? { bad: 1 } : {}),
        ...(poor ? { no: 1 } : {}),
      };
    }),
  };
}
const odds = (p) => (p >= 0.9 ? 'Sure' : p >= 0.58 ? 'Likely' : p >= 0.37 ? 'Toss-up' : 'Long shot');
function mean(c, t) {
  // what a gain or a cost means for you, in plain words
  for (const [re, say] of W.MEANS) {
    const m = re.exec(t);
    if (!m) continue;
    const g = (W.WHO.find((q) => q.short === (m[1] || m[2])) || {}).he || ['he', 'him', 'his'],
      B = { he: g[0], him: g[1], his: g[2], He: g[0][0].toUpperCase() + g[0].slice(1), cash: cash(c.s.cash), oil: n0(c.s.oil), fav: some(num(c.P.fav), 'favour') };
    return curl(say.replace(/\$(\d)/g, (_, n) => m[n] || '').replace(/\{(\w+)\}/g, (_, k) => B[k]));
  }
  return '';
}
function next(c) {
  // the one thing you can go and do about it now: { k raid or jobs, o whose street, i which street }
  for (const { t } of c.up) {
    const x = / against (\w+)$|^Next (\w+) street|^Beat (him|her) next time|^Attack (\w+)/.exec(t);
    if (x) {
      const o = x[3] ? c.o : GANGS.find((q) => who(q) === (x[1] || x[2] || x[4]));
      if (o) return { k: 'raid', o };
    }
    if (/^Tanya is counting/.test(t)) return { k: 'raid', i: c.d.i };
    if (/^Next raid|extra squads? |squads next raid|^Win one without/.test(t)) return { k: 'raid', o: 0 };
    if (/ in your jobs$|a secret job$/.test(t)) return { k: 'jobs' };
  }
  return null;
}
const feels = (o, v) => curl((o === 4 ? W.MOOD_FIXER : o > 4 ? W.MOOD_MATE : W.MOOD).find((q) => Math.round(v) >= q[0])[1]);
function offNow(c) {
  // somebody who is on the way to your base has no truce with you any more
  const d = c.go && word(c.P, c.go.o);
  if (!d) return;
  end(c.P, d);
  minus(c, 'truce', `Your deal with ${who(c.go.o)} is off`);
}
function keepCall(c, r, you) {
  // what came of this call, so you can look it up again
  const P = c.P;
  P.ls = [{ t: Math.round((c.now - P.b) / 1000), o: c.o, y: String(you).slice(0, 60), ...(r.won === undefined ? {} : { w: r.won ? 1 : 0 }), L: r.rows.slice(0, 4).map((q) => [q.k, q.up, q.t]), m: r.folk.slice(0, 3).map((q) => [q.o, Math.round(q.from), Math.round(q.to)]) }, ...P.ls].slice(0, KEEP.l);
  return r;
}
export function calls(s) {
  // your last calls and what came of them, for the phone
  const P = ensure(s, s.t);
  return P.ls.map((q) => ({ at: P.b + q.t * 1000, o: q.o, you: q.y, won: q.w, rows: q.L.map(([k, up, t]) => ({ k, up, t })), folk: q.m.map(([o, from, to]) => ({ o, from, to, now: feels(o, to) })) }));
}
export function running(s) {
  // everything that goes on for you right now: { k what for, o who (0 = nobody), t what, w what it means, left seconds, up 1 good, 0 neither, -1 bad, go what you can do about it }
  const P = ensure(s, s.t),
    now = P.t,
    L = [],
    add = (k, o, t, w, to, up, go) => L.push({ k, o, t: curl(t), w: curl(w), left: to ? Math.max(1, Math.round((to - now) / 1000)) : 0, up, go }),
    he = (o) => W.WHO[o].he,
    at = (o) => (o > 0 ? `On your next ${who(o)} street.` : 'On your next raid.'),
    raid = (o) => ({ k: 'raid', o });
  if (P.way) add('fight', P.way.o, `${who(P.way.o)} is coming to attack you`, `${whyWay(s)} Your guards and guns fight back by themselves, and you can help them.`, P.way.at, -1);
  if (here(s)) for (const q of LL.near(s)) if (q.def) add('map', q.o, `${who(q.o)} wants ${LL.street(s, q.i)}`, 'It is your street. Win the fight there to keep it.', 0, -1, { k: 'raid', i: q.i });
  if (P.rat > now) add('rat', 0, 'The town calls you a rat', 'You broke your word. Everybody says no to you more often.', P.rat, -1);
  for (const d of P.dl) {
    const n = who(d.o),
      [q, m, h] = he(d.o);
    if (d.to <= now) continue;
    if (d.k === 'truce') add('truce', d.o, `Truce with ${n}`, `No raids between you two. Attack ${m} first and you are a rat.`, d.to, 1);
    if (d.k === 'prot') add('cash', d.o, `You pay ${n} ${cash(d.n)}`, `Every ${span(d.e)}, and ${q} leaves you alone.`, d.to, 0, { k: 'who', o: d.o });
    if (d.k === 'shake') add('cash', d.o, `${n} pays you ${cash(d.n)}`, `Every ${span(d.e)}. ${q === 'she' ? 'She' : 'He'} doesn't like it.`, d.to, 1);
    if (d.k === 'gang') add('ally', d.o, `${some(d.n, `${n} squad`)}`, `They join your next raid on ${who(d.x)}, if ${q} keeps ${h} word.`, d.to, 1, raid(d.x));
    if (d.k === 'hire') add('ally', d.o, `${some(d.n, `${n} squad`)}`, `They join your next raid, if ${q} keeps ${h} word.`, d.to, 1, raid(0));
    if (d.k === 'loan') add('late', d.o, `You owe ${n} ${cash(d.m)}`, `Call ${m} and pay it back before the time is up.`, d.to, -1, { k: 'who', o: d.o });
    if (d.k === 'owe') add('cash', d.o, `${n} owes you ${cash(d.m)}`, `Call ${m} and ask for it.`, d.to, 1, { k: 'who', o: d.o });
  }
  for (const f of P.fx) {
    if (f.to <= now) continue;
    const go = raid(Math.max(0, f.o)),
      own = f.o === 0;
    if (f.k === 'crew') own ? add('ally', f.f || 0, `${some(f.n, 'squad')} at your gate`, 'They help you hold your base.', f.to, 1) : add('ally', f.f || 0, `${some(f.n, 'extra squad')}`, f.u > 1 ? `They join your next ${f.u} raids.` : 'They join your next raid.', f.to, 1, go);
    else if (f.k === 'key') add('dark', 0, 'You have a key', `The guns on ${LL.street(s, f.i)} start dark for you.`, f.to, 1, { k: 'raid', i: f.i });
    else if (f.k === 'dark') add('dark', own ? 0 : Math.max(0, f.o), own ? 'Your own guns start dark' : `Guns dark for ${f.n} seconds`, own ? 'The next time somebody attacks your base.' : at(f.o), f.to, own ? -1 : 1, own ? undefined : go);
    else if (f.k === 'blind') add('dark', own ? 0 : Math.max(0, f.o), own ? `${some(f.n, 'gun')} of yours off` : `${some(f.n, 'gun')} switched off`, own ? 'The next time somebody attacks your base.' : at(f.o), f.to, own ? -1 : 1, own ? undefined : go);
    else if (f.k === 'show') add('eye', Math.max(0, f.o), 'You see every trap', at(f.o), f.to, 1, go);
    else if (f.k === 'late') add('late', Math.max(0, f.o), 'The guards start late', at(f.o), f.to, 1, go);
    else if (f.k === 'noboss') add('late', Math.max(0, f.o), 'The Boss is away', at(f.o), f.to, 1, go);
    else if (f.k === 'guards' && own && f.n > 100 && !ready(P, now)) add('shield', 0, 'Your guards are stronger', 'The next time somebody attacks your base.', f.to, 1);
    else if (f.k === 'guards' && !own) f.n < 100 ? add('late', Math.max(0, f.o), 'Fewer guards', at(f.o), f.to, 1, go) : add('shield', Math.max(0, f.o), 'More guards', at(f.o), f.to, -1);
  }
  if (P.sh > now) add('shield', 0, 'Nobody raids you', 'Your base is safe until the time is up.', P.sh, 1);
  if (ready(P, now)) add('shield', 0, 'Guns and guards ready', 'Your base is stronger, and nobody can switch your guns off.', P.rdy, 1);
  for (const o of GANGS) if (num(P.w[o].z) > now) add('shield', o, `${who(o)} stays away`, `${he(o)[0] === 'she' ? 'She' : 'He'} doesn't attack your base until then.`, P.w[o].z, 1);
  if (P.bt && P.bt.to > now) add('sword', P.bt.o, `Your bet with ${who(P.bt.o)}`, `Win your next raid on ${he(P.bt.o)[1]} and get ${cash(P.bt.w)}.`, P.bt.to, 0, raid(P.bt.o));
  if (P.dr && P.dr.to > now) add('sword', 2, 'Nikki dared you', `Win one raid without your powers for ${cash(P.dr.n)}.`, P.dr.to, 0, raid(0));
  if (P.jd && P.jd.to > now) add('cash', P.jd.x, `${cash(P.jd.n)} from Duke`, `He pays it when you break your truce with ${who(P.jd.x)}.`, P.jd.to, 0);
  if (P.j) add('job', 0, 'Your secret job', ask(s, P.j), P.j.to, 0, { k: 'jobs' });
  else if (P.of && P.of.to > now) add('job', 0, 'A secret job for you', 'Read the note, then take it or burn it.', P.of.to, 0, { k: 'jobs' });
  if (P.ev && P.ev.to > now) add('ev', 0, W.EVENT[P.ev.k][0], fill(W.EVENT[P.ev.k][2], s, { x: P.ev.x }), P.ev.to, 0);
  return L.sort((a, b) => (b.up < 0) - (a.up < 0) || (a.left || 1e9) - (b.left || 1e9));
}
function finish(c, t) {
  // everything that came of it, in one answer
  const raw = String(t || ''),
    up = [],
    dn = [],
    L = Object.entries(c.lk).map(([o, v]) => [+o, v]).filter(([, v]) => Math.abs(v) >= 1.5),
    all = GANGS.every((o) => num(c.lk[o]) >= 1.5);
  if (all) up.push({ k: 'mood', t: 'All three like you more' });
  for (const [o, v] of L)
    if (v > 0) (all && o < 4) || up.push({ k: 'mood', t: v >= 12 ? `${who(o)} won’t forget that` : `${who(o)} likes you a bit more` });
    else dn.push({ k: 'mood', t: v <= -12 ? `${who(o)} won’t forget this` : `${who(o)} remembers this` });
  const w = raw[0],
    m = c.o && c.P.w[c.o] ? moodOf(c.P, c.o) : null;
  return {
    o: c.o,
    face: c.o > 3 || !c.o ? 'calm' : w === '+' ? 'glad' : w === '-' ? 'mad' : 'calm',
    text: fill(raw.replace(/^[+-]/, ''), c.s, c.d),
    gains: [...c.up, ...up].slice(0, 4),
    costs: [...c.dn, ...dn].slice(0, 4),
    // the same for the call screen, one by one and with what it means
    rows: [...c.up.map((q) => ({ ...q, up: 1, w: mean(c, q.t) })), ...c.dn.map((q) => ({ ...q, up: -1, w: mean(c, q.t) })), ...(c.tip ? [{ k: 'eye', up: 0, t: c.tip[0], w: c.tip[1] }] : [])],
    folk: c.P.w
      .map((w, o) => ({ o, from: num(c.l0[o]), to: w.l }))
      .filter((q) => q.o && Math.abs(q.to - q.from) >= 1)
      .sort((a, b) => (b.o === c.o) - (a.o === c.o) || Math.abs(b.to - b.from) - Math.abs(a.to - a.from))
      .map((q) => ({ ...q, was: feels(q.o, q.from), now: feels(q.o, q.to) })),
    next: next(c),
    ...(m ? { mood: m } : {}),
    ...(c.go ? { fight: c.go } : {}),
  };
}
export function answer(s, i, now) {
  const P = ensure(s, now);
  if (!P || !P.c || now > P.c.un + T(s, 'grace') * 1000) return null;
  const q = P.c,
    K = CALLS[q.id],
    a = K && K.a[i];
  if (!a) return null;
  const c = ctx(s, now, q.o, { ...q.d });
  if (a.n && !s.test && num(s.cash) < num(q.d[a.n])) return { ...finish(c, 'You check your wallet. Then you check it again. It is the same wallet. Pick something else.'), short: 1 };
  P.c = null;
  P.t = Math.max(P.t, now);
  P.st.i = 0;
  const ok = a.p === undefined || rnd(P) < val(a.p, c);
  c.y = /^(cut|print)/.test(q.id) ? 'deal' : 'said';
  if (K.go) K.go(c);
  play(c, a.st);
  const r = a.go(c, ok),
    t = isO(r) ? r.t : rawCall(q.id)[2][r];
  rest(c);
  P.h = [...P.h, [Math.round((now - P.b) / 1000), q.o, '#', q.id, q.v, i, isO(r) ? '' : r, small(c.d)]].slice(-KEEP.h);
  saw('answer', { id: q.id, i, ok, r: isO(r) ? 'tell' : r, c });
  offNow(c);
  const R = finish(c, t);
  if (a.p !== undefined && !a.hid) R.won = ok;
  return keepCall(c, R, fill(rawCall(q.id)[1][i][0], s, q.d));
}
export function hold(s, now) {
  // you picked up and you are still listening: they do not hang up on you. The call screen says so once a second
  const P = s && s.P;
  if (P && P.c && now > 0) P.c.un = Math.max(P.c.un, Math.round(now + 60e3));
}
export function ignore(s, now) {
  // hang up, or let it ring out
  const P = ensure(s, now);
  if (!P || !P.c) return null;
  const c = ctx(s, now);
  missed(c, 1);
  return c.N;
}

// ---------- texts and news, for the phone ----------
function hist(P, q, s) {
  // one line of the history as messages: a text, or a call with what you answered
  const at = P.b + q[0] * 1000,
    o = q[1];
  if (q[2] !== '#') {
    const t = list(words(String(q[2]))).at(-1);
    return typeof t === 'string' ? [{ o, me: 0, text: fill(t, s, q[3] || {}), at }] : [];
  }
  const C = rawCall(q[3]);
  if (!C || !C[1][q[5]]) return [];
  const d = q[7] || {},
    r = C[2][q[6]],
    out = [
      { o, me: 0, text: fill(list(C[0])[q[4]] || list(C[0])[0], s, d), at },
      { o, me: 1, text: fill(C[1][q[5]][0], s, d), at: at + 1000 },
    ];
  if (r && !/[“”]/.test(r) && /^[+-]?[^A-Z]*[A-Z]/.test(r) && TALK.has(`${q[3]}.${q[6]}`)) out.push({ o, me: 0, text: fill(r.replace(/^[+-]/, ''), s, d), at: at + 2000 });
  return out;
}
// replies that are only what they say, nothing around it: those read well as a message too
const TALK = new Set(['hello.nice', 'hello.loud', 'hello.quiet', 'hello2.nice', 'hello2.loud', 'hello2.quiet', 'guide.yes', 'guide.no', 'busy.dump', 'busy.pay', 'miss4.shift', 'miss4.quiet', 'sneaky.quit', 'trail1.pass', 'job4.yes', 'job4.no', 'peace1.yes', 'peace1.nopay', 'peace1.nah', 'gang1.in', 'gang1.nopay', 'feud1.you', 'peace2.yes', 'peace2.paid', 'peace2.nopay', 'peace2.nah', 'gang2.in', 'gang2.paid', 'gang2.nopay', 'gang2.caught', 'lost1.laugh', 'lost1.bet', 'lost2.keep', 'rat2.cal', 'side2.ride', 'feud2.you', 'doubt2.nod', 'doubt2.pencil', 'dare1.on', 'dare1.more', 'dare1.no', 'lights.stand', 'rich2.pay', 'poker3.pay', 'job2.yes', 'job2.no', 'friend2.split', 'peace3.yes', 'peace3.nopay', 'peace3.nah', 'gang3.in', 'gang3.nopay', 'gang3.caught', 'flat3.half', 'flat3.frame', 'flat3.lean', 'lost3.self', 'won3.weak', 'rat3.cost', 'sign3.pay', 'feud3.you', 'feud3.them', 'loan1.yes', 'loan1.no', 'loan2.pay', 'loan2.what', 'buyst.sold', 'sellst.buy', 'judas3.yes', 'judas3.no', 'cut3.who', 'job3.yes', 'ev_oil.sell', 'ev_oil.taste', 'ev_dark.use']);
export function texts(s, o) {
  // what was said between you and one of them, oldest first
  const P = ensure(s, s.t),
    L = P.h.filter((q) => q[1] === o).flatMap((q) => hist(P, q, s));
  let n = P.un[o] || 0;
  for (let i = L.length - 1; i >= 0 && n > 0; i--)
    if (!L[i].me) {
      L[i].new = true;
      n--;
    }
  return L;
}
export const read = (s, o) => {
  const P = ensure(s, s.t);
  if (P.un[o]) P.un[o] = 0;
};
export const unread = (s) => {
  const P = ensure(s, s.t);
  return P.un.reduce((n, v) => n + v, 0) + (P.of && !P.j ? 1 : 0) + (P.qc && !P.qc.s ? 1 : 0);
};
export const noted = (s) => s.P && s.P.qc && (s.P.qc.s = 1); // you have seen who would like to talk, so the red dot can go
export const feed = (s) => {
  const P = ensure(s, s.t);
  return P.f.map(([t, o, key, d, k]) => ({ o, text: newsLine(key, s, d), k, at: P.b + t * 1000 }));
};

// ---------- what goes on around you, once a second ----------
// while the phone is quiet: deals run out or go bad, somebody plans something, the town has a night
function tell(c, d, real) {
  // they give themselves away. real = 0: it only looks like it
  const P = c.P,
    o = d.o;
  d.td = c.now;
  d.ta = Math.round(P.on);
  saw('tell', { o, k: d.k, real });
  const L = ['tip', 'tanya_tip', 'murray_tip', 'jas_tip'].filter((id) => !P.lo.slice(0, 12).includes(id)),
    byPhone = L.length && !P.c && (d.r0 || rnd(P) < 0.5);
  if (!byPhone || d.r0) text(c, o, `${o}.t`);
  if (byPhone) later(c, one(P, L), { x: o, n: money(c, 0.13) }, d.r0 ? 14 : 2, 3);
}
function knife(c, d) {
  // the moment they break it
  c.y = 'deal';
  const P = c.P,
    s = c.s,
    o = d.o;
  P.bad = c.now;
  if (P.ly && P.ly.x === o && P.ly.to > c.now) {
    // you told them the vault was somewhere else
    P.ly = null;
    end(P, d);
    news(c, 'pit', { x: o }, 'help', o);
    text(c, o, `pit.${o}`);
    like(c, o, -8, 'sneak');
    grudge(c, o);
    saw('knife', { o, k: d.k, how: 'pit' });
    return;
  }
  if (ready(P, c.now) && rnd(P) < 0.72) {
    news(c, 'nohit', { x: o }, 'help', o);
    text(c, o, `nohit.${o}`);
    d.r = 1;
    like(c, o, 3, 'nerve');
    saw('knife', { o, k: d.k, how: 'nohit' });
    return;
  }
  grudge(c, o);
  const r = rnd(P);
  saw('knife', { o, k: d.k, how: 'real' });
  if (d.k === 'shake') {
    end(P, d);
    text(c, o, `quit.${o}`);
    if (r < 0.35) attack(c, o);
    return;
  }
  if (o === 1) {
    if (r < 0.75) cut(c, d, 'cut1');
    else (end(P, d), news(c, 'knife1', {}, 'knife', 1), come(c, 1));
  } else if (o === 2) {
    if (r < 0.5) cut(c, d, 'cut2');
    else if (r < 0.62 && P.sx.length) (end(P, d), news(c, 'knife2', {}, 'knife', 2), reveal(c, P.sx[0].k));
    else {
      end(P, d);
      news(c, 'knife2', {}, 'knife', 2);
      land(c, { o: 2, k: r < 0.85 ? 'dark' : 'thief', y: 2 });
    }
  } else {
    const L = mine(c);
    if (r < 0.42) cut(c, d, 'print');
    else if (r < 0.75 || L.length < 4) cut(c, d, 'cut3');
    else {
      end(P, d);
      const i = L[L.length - 1];
      if (LL.hand(s, i, 3, 1)) news(c, 'flip', { i }, 'knife', 3);
      news(c, 'knife3', {}, 'knife', 3);
    }
  }
}
const cut = (c, d, id) => {
  // they ring to tell you
  d.cut = 1;
  c.P.lo = c.P.lo.filter((q) => q !== id);
  later(c, id, {}, 0, 6);
};
const grudge = (c, o) => fx(c, 'grudge', o, money(c, 0.5), { hush: 1, long: 2 }); // everybody wants to see you get them back: a bit extra when you do
function scheme(c, o, k, secs) {
  // somebody is going to do something to you. y = who it will look like
  const P = c.P,
    frame = (o === 2 || o === 3) && rnd(P) < 0.5;
  P.pl = { o, k, on: Math.round(P.on + secs), y: frame ? other(c, o) : o, td: 0 };
  saw('scheme', P.pl);
}
function land(c, q) {
  const P = c.P,
    s = c.s;
  P.pl = null;
  P.bad = c.now;
  if (ready(P, c.now)) {
    news(c, 'nohit', { x: q.o }, 'help', q.o);
    return;
  }
  const w = one(P, W.CLUE[q.y]);
  if (q.k === 'thief') {
    const n = round2(Math.max(50, Math.min(num(s.cash) * 0.06, unit(s) * 0.4)));
    spend(c, n);
    news(c, 'thief', { n, w }, 'knife', 0);
  } else if (q.k === 'drain') {
    fx(c, 'guards', 0, 60);
    news(c, 'drain', { w }, 'knife', 0);
  } else if (q.k === 'orders') {
    fx(c, 'late', 0, 10);
    news(c, 'orders', { w }, 'knife', 0);
  } else {
    fx(c, 'dark', 0, 12);
    news(c, 'dark', { w }, 'knife', 0);
  }
  saw('sabotage', { o: q.o, y: q.y, k: q.k });
  P.sb = { o: q.o, y: q.y, on: Math.round(P.on), k: q.k };
  if (q.o !== q.y) later(c, 'truth', {}, c.s.test ? 200 + rnd(P) * 150 : 900, 2);
  c.y = 'lights';
  if (q.k !== 'thief' && q.k !== 'drain' && rnd(P) < 0.55 && free(c, q.o)) come(c, q.o);
}
const free = (c, o) => mayRaid(c.s, o, c.now); // nothing holds them back
function attack(c, o) {
  // a gang decides to come. A good friend may ring first
  const P = c.P;
  if (!free(c, o) || P.way) return;
  P.bad = c.now;
  if (o !== 1 && P.w[1].l > 42 && !P.c && !P.lo.slice(0, 12).includes('friend1') && rnd(P) < 0.7) later(c, 'friend1', { x: o }, 0, 5);
  else come(c, o);
}
function look(c) {
  // the first visit a newcomer gets: one of the gangs next door sends a few people (rules.js, FEW) to see what is there. Only once, and early, so it is not a stranger with a whole army an hour in
  const { s, P } = c;
  if (P.lk || s.test || P.on < OURS.look) return;
  if (R.seen(s) > 0) return void (P.lk = 1);
  if (P.way || P.c || P.pl || !s.took.length || (s.shield || 0) > c.now) return;
  const o = GANGS.filter((q) => free(c, q)).sort((a, b) => P.w[a].l - P.w[b].l)[0];
  if (!o) return;
  P.lk = 1;
  P.bad = c.now;
  c.y = 'look';
  come(c, o);
  c.y = '';
}
function moods(c, dt) {
  // the ones who can't stand you, and Nikki when she is bored
  const { s, P, now } = c,
    t = !!s.test;
  if (P.pl || P.way || P.c || now < P.bad + T(s, 'calm') * 1000 || P.st.n < 1 || P.on < (t ? 620 : 900)) return;
  for (const o of GANGS) {
    if (!free(c, o)) continue;
    const l = P.w[o].l,
      heat = clamp((-l - 15) / 75, 0, 1) + (o === 2 ? 0.16 : 0.04) + (P.po > now ? 0 : full(s) * 0.12);
    if (rnd(P) > ((t ? 0.13 : 0.16) * heat * dt) / 60) continue;
    if (rnd(P) < [0, 0.25, 0.75, 0.5][o]) scheme(c, o, one(P, ['dark', 'dark', 'drain', 'orders', 'thief']), t ? 70 + rnd(P) * 50 : 400);
    else attack(c, o);
    return;
  }
}
function runDeals(c, live) {
  const { s, P, now } = c;
  for (const d of [...P.dl]) {
    const K = KINDS[d.k];
    if (K.soft && !d.cut && live) {
      const R = risk(s, d),
        bad = d.r < R;
      if (!d.td && now >= d.tl && now < d.to - 15e3) {
        if (bad) tell(c, d, 1);
        else if (d.r < R * 1.45) tell(c, d, 0); // about one tell in four means nothing
        else d.td = -1;
      }
      if (bad && now >= d.bk && now < d.to) {
        if (!(d.td > 0)) {
          tell(c, d, 1);
          d.bk = now + T(s, 'lead') * 1000;
        } else if (P.on - num(d.ta) >= T(s, 'lead') && now > P.bad + T(s, 'calm') * 1000 && !P.way && !P.c && !P.q.some((q) => q.p > 2 && q.p < 6)) {
          knife(c, d);
          continue;
        }
      }
    }
    if ((d.k === 'gang' || d.k === 'hire') && !d.td && live && now > d.at + (s.test ? 50 : 600) * 1000) {
      // squads that will turn on you: their Boss sounds wrong. Now and then he only has a cold
      const k = risk(s, d);
      d.td = d.r < k * 1.45 ? now : -1;
      d.ta = Math.round(P.on);
      if (d.td > 0) {
        text(c, d.o, `${d.o}.t`);
        saw('tell', { o: d.o, k: d.k, real: d.r < k ? 1 : 0 });
      }
    }
    if (d.nx && now >= d.nx && now < d.to) pay2(c, d);
    if (d.k === 'loan' && !d.nag && live && now > d.at + (d.to - d.at) * 0.62) {
      d.nag = 1;
      later(c, 'loan2', {}, 5, 2);
    }
    if (now >= d.to && P.dl.includes(d)) over(c, d, live);
  }
}
function pay2(c, d) {
  // protection money, one way or the other
  const P = c.P;
  d.nx += Math.round(d.e * 1000);
  if (c.now > d.nx) d.nx = c.now + Math.round(d.e * 1000); // you were away: one payment, not ten
  if (d.k === 'shake') {
    gain(c, d.n);
    text(c, d.o, `pay.${d.o}`, { n: d.n });
  } else {
    if (!c.s.test && c.s.cash < d.n) {
      end(P, d);
      return text(c, d.o, `quit.${d.o}`);
    }
    spend(c, d.n);
    if (rnd(P) < 0.25) {
      d.n = round2(d.n * 1.15);
      text(c, d.o, `prot.${d.o}`);
    }
  }
}
function over(c, d, live) {
  // a deal runs out
  const P = c.P,
    o = d.o;
  if (d.cut) return; // they are on the phone about it
  if (d.k === 'loan') {
    if (!live) d.to = c.now + 120e3; // you were away: a little longer
    else if (!P.q.some((q) => q.id === 'loan3') && !(P.c && P.c.id === 'loan3')) {
      P.lo = P.lo.filter((q) => q !== 'loan3');
      later(c, 'loan3', {}, 3, 4);
    }
    return;
  }
  end(P, d);
  if (KINDS[d.k].word) {
    P.st.kept++;
    play(c, 'l', 0.5);
    like(c, o, 9, 'word', 'kept');
    const n = money(c, (d.k === 'truce' ? 0.6 : 0.25) * (c.s.test ? 1 : 1.3)); // half the town had a bet on it, and so did you
    gain(c, n);
    news(c, 'trucend', { x: o, n }, 'deal');
    if (d.k === 'truce') text(c, o, `kept.${o}`);
    saw('kept', { o, k: d.k });
  } else if (d.k === 'owe') {
    const bad = goesBad(c.s, d);
    text(c, o, `${bad ? 'noowe' : 'owed'}.${o}`, { m: d.m });
    saw('owe', { o, bad });
    if (bad) grudge(c, o);
    else gain(c, d.m);
  }
}
export const hook = { game: null, soon: null }; // (at) the real Oilers or Flames game that is on, and the next one today (hockey.js)
const EVENTS = { cold: 2, oil: 2, layoff: 1.5, playoff: 2, stop: 1.5, blackout: 1.5, hail: 1.5, border: 1.5, ex: 1.2, fog: 1.3, auction: 1.3, bingo: 1.5 },
  CALLED = { cold: 'ev_cold', playoff: 'ev_playoff', game: 'ev_game', blackout: 'ev_dark', stop: 'ev_stop', oil: 'ev_oil', hail: 'ev_hail', ex: 'ev_ex', border: 'ev_border', layoff: 'murray_hands', auction: 'auction' };
function town(c, dt, live) {
  // something happens to the whole town every so often
  const { s, P, now } = c;
  if (P.ev && now >= P.ev.to) {
    P.evl = P.ev.k;
    P.ev = null;
    P.en = Math.round(now + between(P, T(s, 'between')) * 1000);
  }
  const g = live && hook.game && hook.game(now),
    n = live && !g && hook.soon && hook.soon(now);
  if (g && !(P.ev && P.ev.k === 'game')) startEvent(c, 'game', g); // a real game beats anything else that is going on
  if (n && P.gm !== n.at) {
    // today is a game day: you hear it once, in time to make plans
    P.gm = n.at;
    const w = `${one(P, W.SOON[n.ab ? 1 : 0]).replace(/\{when\}/g, n.when).replace(/\{t\}/g, n.us).replace(/\{v\}/g, n.them).replace(/^./, (c) => c.toUpperCase())}`;
    P.f = [[Math.round((now - P.b) / 1000), 0, 'jobpart', { w }, 'ev'], ...P.f].slice(0, KEEP.f);
    c.N.push({ o: 0, text: curl(w), k: 'ev' });
  }
  if (!P.ev && live && now >= P.en && !P.way && P.on > (s.test ? 240 : 400)) startEvent(c);
  const k = event(P),
    open = P.op > now,
    shop = (k === 'layoff' ? 0.7 : k === 'border' ? 1.5 : 1) * (open ? 2 : 1),
    pump = k === 'oil' ? 2 : 1;
  if (shop !== 1 || pump !== 1)
    for (const b of s.b || []) {
      // stores and pumpjacks make more or less for a while
      const m = b.k === 'shop' ? shop : b.k === 'pump' ? pump : 1;
      if (m !== 1 && b.l) b.got = clamp(num(b.got) + ((R.rate(b) * Math.min(dt, T(s, 'event'))) / 3600) * (m - 1), 0, R.full(b));
    }
}
function startEvent(c, id, g) {
  // g = a real hockey game: who plays, and when it is over
  const P = c.P,
    k = id || weigh(P, Object.keys(EVENTS).filter((q) => q !== P.evl), (q) => EVENTS[q]),
    x = other(c, 0);
  P.ev = { k, x, at: c.now, to: g ? g.to : until(c, 'event'), ...(g && g.ab ? { n: 1 } : {}) };
  const [, A, b] = W.EVENT[g && g.ab ? 'battle' : k],
    a = (g ? (t) => t.replace(/\{t\}/g, g.us).replace(/\{v\}/g, g.them) : String)(one(P, list(A)));
  P.f = [[Math.round((c.now - P.b) / 1000), 0, 'jobpart', { x, w: `${a} ${b}`.replace(/\{x\}/g, who(x)) }, 'ev'], ...P.f].slice(0, KEEP.f);
  c.N.push({ o: 0, text: fill(`${a} ${b}`, c.s, { x }), k: 'ev' });
  if (k === 'ex') GANGS.forEach((o) => like(c, o, 6));
  if (CALLED[k]) maybe(c, 1, CALLED[k], {}, c.s.test ? 20 : 60, 1.5);
  saw('event', k);
}
function gossip(c) {
  // the gangs warm up to each other, or fall out
  const P = c.P,
    n = Math.floor(rnd(P) * 3),
    [a, b] = [[1, 2], [1, 3], [2, 3]][n],
    at = bond(P, a, b);
  rel(c, a, b, (rnd(P) - 0.5) * 70 - at * 0.25, 0);
  c.up.length = 0;
  for (const o of GANGS) P.w[o].l = Math.round((P.w[o].l + (SOUL[o].like - P.w[o].l) * 0.04) * 10) / 10; // everything fades a little
  P.eye = 0;
  const f = GANGS.find((o) => P.w[o].l > 45);
  if (f && rnd(P) < 0.6 && !P.way) {
    const n = money(c, 0.4);
    gain(c, n);
    news(c, 'friendly', { x: f, n }, 'gain');
  }
}
function chatter(c) {
  // a text now and then: nice ones while a deal holds, sour ones from who can't stand you, and your squad teaching you the signs
  const { s, P } = c,
    t = !!s.test;
  if (P.hi < W.TEXT.hint.length && P.on > [t ? 130 : 200, t ? 300 : 900, t ? 480 : 2400, t ? 760 : 4200][P.hi]) {
    const n = P.hi++;
    say(c, W.TEXT.hint[n][0], `hint.${n}`);
    return;
  }
  const L = [];
  for (const o of GANGS) {
    const d = word(P, o),
      l = P.w[o].l;
    if (d && d.td > 0 && goesBad(s, d)) L.push([o, 't', 2]);
    else if (d) L.push([o, 'h', 2]);
    else if (l < -35) L.push([o, 'm', 1.6]);
    else L.push([o, 'g', 0.6]);
  }
  L.push([4, P.pl ? 't' : 'g', P.pl ? 2 : 0.7], [5, 'g', 0.5], [6, 'g', 0.5], [7, 'g', 0.5]);
  const [o, k] = weigh(P, L, (q) => q[2] * (P.h.length && P.h[P.h.length - 1][1] === q[0] ? 0.3 : 1));
  text(c, o, `${o}.${k}`, k === 'm' ? { n: money(c, 0.2) } : undefined);
}
function direct(c) {
  // OURS: the start is arranged: hello, a deal that is going to go bad, a job, the tell, the knife. Ten minutes while testing, two or three days in the real game
  const { s, P } = c,
    t = !!s.test;
  if (P.dir === 0) {
    later(c, P.lo.includes('guide') ? 'hello2' : 'hello', {}, 0, 7);
    P.nx = P.on;
    P.dir = 1;
  } else if (P.dir === 1 && P.on > (t ? 165 : 500)) {
    const o = rnd(P) < 0.55 ? 2 : 3;
    if (![2, 3].some((x) => word(P, x))) later(c, `peace${o}`, t ? { f: 340, r: 0.01 } : { r: 0.01 }, 0, 2.5);
    P.dir = 2;
  } else if (P.dir === 2 && P.on > (t ? 250 : 900)) {
    const o = [2, 3].find((x) => !P.lo.includes(`peace${x}`));
    if (o && ![2, 3].some((x) => word(P, x)) && t) later(c, `peace${o}`, { f: 300, r: 0.01 }, 0, 2.5);
    P.dir = 3;
  } else if (P.dir === 3 && P.on > (t ? 330 : 1300)) {
    if (!P.j && !P.of) later(c, 'job4', {}, 0, 2.2);
    jobRest(c);
    P.dir = 4;
  } else if (P.dir === 4 && t && P.on > 900) {
    // nobody has done anything to you yet: then one of your deals is not worth much, or somebody goes for the breaker box
    const d = [2, 3].map((x) => word(P, x)).find((a) => a && a.to > c.now + 150e3);
    if (!P.bad && !P.pl && d && !goesBad(s, d)) Object.assign(d, { r: 0.01, td: 0, tl: c.now + 10e3, bk: c.now + 75e3 });
    else if (!P.bad && !P.pl && !d) scheme(c, 2, 'dark', 80);
    P.dir = 5;
  } else if (P.dir === 4 && !t) P.dir = 5;
}
function mole(c) {
  // rare: one of your own gets bought
  const P = c.P,
    s = c.s;
  if (!P.mo) {
    if (P.md || P.st.n < (s.test ? 4 : 8) || P.on < (s.test ? 800 : 5400) || rnd(P) > (s.test ? 0.005 : 0.0004)) return;
    P.md = 1; // once a season
    P.mo = { b: weigh(P, [5, 6, 7], (b) => 110 - P.w[b].l), g: 2 };
    news(c, 'mole', {}, 'ev', 0);
    later(c, 'mole1', {}, s.test ? 45 : 300, 2.4);
    saw('mole', P.mo.b);
  }
}
function season(c) {
  // a fresh town: they remember you, only half as well, and every deal is off
  const P = c.P,
    n = c.s.L.n;
  if (P.sea && P.sea !== n) {
    for (const o of GANGS) P.w[o].l = Math.round(P.w[o].l / 2);
    P.cn = P.cn.replace(/./g, (q) => Math.floor(q / 2));
    Object.assign(P, { dl: [], fx: [], q: [], c: null, qc: null, way: null, pl: null, sb: null, pr: null, bt: null, dr: null, jd: null, j: null, of: null, bd: [], rat: 0, wd: 0, md: 0, mo: null, spy: 0 });
    news(c, 'new', { x: 1, y: 2 }, 'ev', 0);
  }
  P.sea = n;
}
function back(c, dt) {
  // you were away: nothing bad happened while you were not looking
  const { s, P, now } = c;
  if (P.c && now < P.c.at + (s.test ? 0.5 : 20) * H * 1000) P.c.un = Math.max(P.c.un, now + (s.test ? 60 : 600) * 1000); // it is still ringing when you come back, for a day
  if (P.way && P.way.at < now) {
    text(c, P.way.o, `gone.${P.way.o}`);
    P.way = null;
  }
  if (dt > OURS.sit) {
    P.se = P.on;
    P.sn = 0;
    if (P.nx < P.on + 40 || !s.test) P.nx = Math.round(P.on + 45 + rnd(P) * 70);
  }
}
export function tick(s, now) {
  // once a second while you are not in a raid, and after you were away
  const P = ensure(s, now);
  if (!P || !(now > 0)) return [];
  if (!here(s)) {
    P.t = now;
    return [];
  }
  const dt = (now - P.t) / 1000;
  if (!(dt > 0)) {
    if (dt < -60) P.t = now; // the clock of the phone was set back
    return [];
  }
  const c = ctx(s, now);
  if (P.fi) {
    if (now - P.fi.at < 360e3) {
      P.t = now;
      return [];
    }
    P.fi = null; // the game was closed in the middle of it
  }
  const live = dt <= OURS.away,
    min = Math.floor(P.on / 15);
  if (live) P.on = Math.round((P.on + dt) * 10) / 10;
  else back(c, dt);
  P.t = now;
  const day = Math.floor(now / (D * 1000));
  if (P.dy[0] !== day) P.dy = [day, 0];
  season(c);
  town(c, dt, live);
  P.fx = P.fx.filter((f) => f.to > now);
  P.bd = P.bd.filter((b) => b.to > now);
  for (const k of ['bt', 'dr', 'jd', 'ly', 'ask']) if (P[k] && P[k].to < now) P[k] = null;
  if (P.pr && P.pr.to < now) broken(c);
  runDeals(c, live);
  runJob(c, dt);
  if (P.rat && P.rat <= now) {
    P.rat = 0;
    news(c, 'ratgone', {}, 'rat', 0);
  }
  if (P.way && now > P.way.at + (s.test ? 150 : 240) * 1000) {
    // nobody fought them off and nobody lost anything: they got bored
    news(c, 'wayoff', { x: P.way.o }, 'help');
    text(c, P.way.o, `gone.${P.way.o}`);
    P.way = null;
  }
  if (live) {
    if (P.pl) planned(c);
    if (P.hd && P.on > P.hd.on && !P.way) {
      // somebody you paid goes after a gang
      const x = P.hd.x,
        y = GANGS.filter((q) => q !== x).sort((a, b) => bond(P, x, a) - bond(P, x, b))[0];
      grab(c, x, y);
      rel(c, x, y, -18, 1);
      P.hd.on = Math.round(P.on + (s.test ? 70 : 200));
      if (--P.hd.n < 1) P.hd = null;
    }
    if (P.nb && P.on > P.nb.on) {
      // they write back
      put(c, P.nb.o, 0, 'back');
      P.nb = null;
    }
    if (P.on >= T(s, 'first')) direct(c);
    if (Math.floor(P.on / 15) !== min) {
      // the slow things, four times a minute
      while (P.h.length > 10 && JSON.stringify(P).length > KEEP.b) P.h.shift(); // the save stays small, whatever happens
      look(c);
      moods(c, 15);
      offers(c);
      mole(c);
      if (P.mo && P.mo.tr && P.on > P.mo.tr) {
        P.mo.tr = 0;
        news(c, 'trap', { x: P.mo.g, w: W.TRAP[P.mo.b].replace('{x}', who(P.mo.g)) }, 'ev');
      }
      if (P.on > P.tk) {
        gossip(c);
        P.tk = Math.round(P.on + (s.test ? between(P, OURS.talk[0]) : 1500));
      }
      if (P.on > P.tx && !P.way && !P.c && P.on > P.lc + 15) {
        chatter(c);
        P.tx = Math.round(P.on + between(P, T(s, 'text')));
      }
    }
    ring(c);
  }
  return c.N;
}
function planned(c) {
  const { s, P } = c,
    q = P.pl;
  if (!q.td && P.on > q.on - (s.test ? 62 : 300)) {
    // the sign: the Fixer is suddenly busy, or somebody saw a van
    q.td = 1;
    saw('tell', { o: q.o, k: 'scheme', real: 1 });
    if (!P.lo.slice(0, 12).includes('busy') && !P.c && rnd(P) < 0.5) later(c, 'busy', {}, 0, 3);
    else text(c, 4, '4.t');
  }
  if (q.td && P.on >= q.on && !P.way && !P.c) {
    if (word(P, q.o)) P.pl = null; // you made up in the meantime
    else land(c, q);
  }
}
function runJob(c, dt) {
  const { s, P, now } = c,
    j = P.j;
  if (P.of && (P.of.to < now || !able(c, P.of))) P.of = null; // what can't be done any more is not on the table
  if (!j) return;
  if (!able(c, j)) {
    // the street is gone, or the truce: nobody blames you
    P.j = null;
    jobRest(c);
    news(c, 'joboff', {}, 'job', j.fr);
    saw('joboff', j.id);
    return;
  }
  if (j.id === 'truce' && GANGS.some((o) => word(P, o))) {
    j.g = Math.min(j.s, num(j.g) + dt);
    j.h = Math.min(j.n - 1, Math.floor((j.g * j.n) / j.s));
    if (j.g >= j.s) return jobStep(c, j.n);
  } else if (j.id === 'friends') {
    const n = pals(P);
    if (n >= 3) return ((j.h = 0), jobStep(c, 3));
    j.h = n;
  } else if (j.id === 'feud' && bond(P, j.x, j.y) <= -40) return jobStep(c, 1);
  if (now > j.to) {
    P.j = null;
    jobRest(c);
    news(c, 'jobgone', {}, 'job', j.fr);
    if (j.fr) like(c, j.fr, -2);
    saw('jobgone', j.id);
  }
}
const broken = (c) => {
  // you said you were coming
  like(c, c.P.pr.b, -12, '', 'nocome');
  c.P.pr = null;
};

// ---------- what all this does to a fight ----------
const LIVE = new WeakMap(); // while a raid runs, what was true when it started stays true
const pickLine = (A, n, k = 0) => A[(n + Math.floor(hash(k, A.length) * A.length)) % A.length]; // the next one every raid, so never the same twice running
const none = () => ({ dark: 0, blind: 0, guards: 1, show: false, ally: null, late: 0, mad: false, boss: false, face: 'calm', mood: '', taunts: [], truce: false, warn: null });
export function mods(s, q, now) {
  const M = none(),
    P = ensure(s, now);
  if (!P || !isO(q)) return M;
  const l = LIVE.get(P);
  if (P.fi && l && l.i === q.i && l.by === num(q.by)) return l.m;
  return q.o ? raidOn(s, P, q, now, M) : raidBy(s, P, q, now, M);
}
const wanted = (P, o, id) => P.j && P.j.x === o && id.includes(P.j.id);
function weather(P, M) {
  const k = event(P);
  if (k === 'cold') M.guards *= 0.8;
  if (k === 'playoff') M.guards *= 0.6;
  if (k === 'game') M.guards *= P.ev.n ? 0.3 : 0.5;
  if (k === 'blackout') M.dark = Math.max(M.dark, 12);
  if (k === 'hail') M.show = true;
  if (k === 'fog') M.late = Math.max(M.late, 6);
  return k;
}
const use = (P, o, now) => P.fx.filter((f) => f.to > now && (f.o === o || (o && f.o === -1)));
function apply(M, L, i) {
  for (const f of L) {
    if (f.k === 'dark') M.dark = Math.max(M.dark, f.n);
    if (f.k === 'blind') M.blind += f.n;
    if (f.k === 'guards') M.guards *= f.n / 100;
    if (f.k === 'show') M.show = true;
    if (f.k === 'late') M.late = Math.max(M.late, f.n);
    if (f.k === 'key' && f.i === i) (M.dark = Math.max(M.dark, 15), (M.guards *= 0.6));
  }
}
function raidOn(s, P, q, now, M) {
  // you, on street q of gang q.o
  const o = q.o,
    L = use(P, o, now),
    l = P.w[o].l,
    st = styleOf(P),
    n = P.st.n;
  apply(M, L, q.i);
  if (P.j && P.j.id === 'dark') M.dark = Math.max(M.dark, 12); // whoever gave you that job cuts their power for you, so it can be done at any hour
  const ev = weather(P, M),
    d = q.def ? null : word(P, o),
    sold = !q.def && P.dl.find((a) => a.k === 'sold' && a.i === q.i),
    beef = P.bd.some((b) => !b.by && b.on === o);
  if (ev === 'bingo' && P.ev.x === o) M.guards *= 0.45;
  if (d) {
    // they do not expect you
    M.truce = true;
    M.late = Math.max(M.late, 10);
    M.guards *= 0.7;
  }
  if (P.mo && P.mo.g === o) M.guards *= 1.2; // somebody told them
  if (P.spy && o === 2) M.guards *= 1.2;
  if (st === 'ruthless') M.guards *= 0.9;
  M.mad = l < -55 || beef;
  M.boss = !L.some((f) => f.k === 'noboss') && (beef || !!wanted(P, o, ['bossup', 'bossdown']) || hash(num(q.i) * 4 + o, Math.floor(P.st.n / 3)) < 0.25 + (l < -55 ? 0.4 : 0) + (num(q.l) >= 5 ? 0.15 : 0)); // he moves around every few raids
  M.guards = clamp(Math.round(M.guards * 100) / 100, 0.25, 1.5);
  // who fights beside you: a gang first, then anybody you hired
  const g = P.dl.find((a) => (a.k === 'gang' && a.x === o) || (a.k === 'hire' && a.o !== o)),
    crew = L.filter((f) => f.k === 'crew');
  if (g) {
    const bad = g.td > 0 && P.on > num(g.ta) + (s.test ? 15 : 60) && goesBad(s, g) && now > P.bad + T(s, 'calm') * 500; // nobody turns on you without a sign
    if (!(bad && hash(g.at, 5) < 0.3)) M.ally = { o: g.o, n: g.n || 3, turn: bad ? 35 + Math.round(hash(g.at, 9) * 35) : null };
    Object.defineProperty(M, 'allyD', { value: g }); // ours: it does not show up when somebody copies the rest
  } else if (crew.length) M.ally = { o: 0, n: Math.min(4, crew.reduce((a, f) => a + f.n, 0)), turn: null, ...(crew.every((f) => f.f === crew[0].f) && crew[0].f ? { by: crew[0].f } : {}) };
  M.face = face(P, o) === 'glad' && d ? 'mad' : face(P, o);
  M.mood = moodOf(P, o).t;
  // what gets shouted
  const B = W.TAUNT[o],
    say = (at, A, k = 0, who2 = o) => A && A.length && M.taunts.push({ at, o: who2, text: fill(pickLine(A, n, k * 8 + o), s, { i: q.i }) });
  say('start', d ? B.rat : beef && n % 3 ? W.TAUNT.board : W.TAUNT.ev[ev] && n % 2 && (ev !== 'bingo' || P.ev.x === o) ? W.TAUNT.ev[ev] : l < -42 ? B.mad : l > 42 ? B.nice : B.start);
  const shaky = M.allyD && M.allyD.td > 0 && hash(M.allyD.at, 7) < 0.55; // some of them can't keep a straight face, and some who can't are fine
  if (M.ally) {
    const a = M.ally.by || M.ally.o;
    say('start', (shaky && W.TAUNT.shaky[a]) || W.TAUNT.ally[a] || W.TAUNT.ally[0], 3, M.ally.o || M.ally.by || 4);
    if (M.ally.turn) say('turn', W.TAUNT.turn[M.ally.o], 4, M.ally.o);
  }
  if (M.dark) say('dark', B.dark, 5);
  say('half', B.half, 6);
  say('house', B.house, 7);
  if (M.boss) say('boss', B.boss, 8);
  say('win', B.win, 9);
  say('lose', B.lose, 10);
  // the one thing to know before you go
  const w = d ? (d.k === 'shake' ? 'prot' : 'truce') : sold ? 'sold' : L.some((f) => f.k === 'guards' && f.up) || L.some((f) => f.k === 'told') ? 'ready' : shaky && M.ally ? 'shaky' : M.boss && M.mad ? 'boss' : ev === 'game' || ev === 'playoff' ? 'game' : '';
  M.warn = w ? fill(W.WARN[w], s, { x: w === 'shaky' ? M.ally.o : o }) : null;
  if (sold) M.truce = true;
  return M;
}
const talks = (P, o) => (P.mo && P.mo.g === o) || (P.spy && o === 2);
function raidBy(s, P, q, now, M) {
  // gang q.by, on your own base
  const o = num(q.by) || 1,
    B = W.TAUNT[o] || W.TAUNT[1],
    n = P.st.n + P.st.h,
    L = use(P, 0, now),
    say = (at, A, k) => A && A.length && M.taunts.push({ at, o, text: fill(pickLine(A, n, k * 8 + o), s, {}) });
  apply(M, ready(P, now) ? L.filter((f) => f.k !== 'dark' && f.k !== 'blind' && f.k !== 'late') : L, -1);
  weather(P, M);
  if (ready(P, now)) M.dark = 0;
  if (word(P, 1) && on(P, 'prot')) M.guards *= 1.15;
  if (talks(P, o) && !ready(P, now)) M.guards *= 0.85; // they know where your guards stand
  M.guards = clamp(Math.round(M.guards * 100) / 100, 0.4, 1.5);
  const a = L.find((f) => f.k === 'crew' && f.f && f.f !== o);
  if (a) M.ally = { o: a.f, n: a.n, turn: null };
  M.boss = P.w[o].l < -45 || o === 1 || hash(n, o) < 0.35;
  M.mad = P.w[o].l < -55;
  M.face = face(P, o);
  M.mood = moodOf(P, o).t;
  say('start', P.w[o].l < -42 ? B.mad : B.defend, 1);
  if (M.ally) M.taunts.push({ at: 'start', o: a.f, text: fill(pickLine(W.TAUNT.ally[a.f] || W.TAUNT.ally[0], n), s, {}) });
  say('half', B.defend, 2);
  if (M.boss) say('boss', B.boss, 3);
  say('win', B.win, 4); // you held
  say('lose', B.beat, 5); // they got you
  return M;
}
export function began(s, q, now) {
  // the first squad is on the ground
  const P = ensure(s, now);
  if (!P || !isO(q)) return [];
  const c = ctx(s, now, num(q.o)),
    m = mods(s, q, now),
    o = num(q.o);
  P.fi = { at: now, i: num(q.i), o, ...(q.def ? { def: 1 } : {}) };
  LIVE.set(P, { i: q.i, by: num(q.by), m });
  if (P.c) P.c.un += 240e3; // whoever is ringing waits till you are done
  if (!o) return [];
  const sold = !q.def && P.dl.find((a) => a.k === 'sold' && a.i === q.i);
  if (m.truce && o) betray(c, o, word(P, o) || sold, q);
  // whatever was waiting for this raid is used up
  for (const f of use(P, o, now))
    if (f.k !== 'grudge' && f.k !== 'key') {
      if (f.wd) P.fi.wd = 1;
      if (f.u > 1) f.u--;
      else if (f.k !== 'crew' || (m.ally && !m.ally.o)) P.fx.splice(P.fx.indexOf(f), 1);
    }
  P.fx = P.fx.filter((f) => !(f.k === 'key' && f.i === q.i));
  const g = m.allyD;
  if (g) {
    end(P, g);
    P.fi.al = g.o;
    if (!m.ally) {
      news(c, 'nowshow', { x: g.o }, 'knife');
      grudge(c, g.o);
      P.bad = now;
      saw('knife', { o: g.o, k: g.k, how: 'noshow' });
    } else if (m.ally.turn) {
      P.fi.tu = 1;
      P.bad = now;
      saw('knife', { o: g.o, k: g.k, how: 'turn' });
    } else saw('kept', { o: g.o, k: g.k });
  }
  return c.N;
}
function betray(c, o, d, q) {
  // you hit somebody you gave your word to
  const P = c.P,
    caught = d && d.k !== 'sold' && goesBad(c.s, d) && d.td > 0; // they were about to do it to you, and there were signs
  for (const a of P.dl.filter((x) => x.o === o && (KINDS[x.k].word || x === d))) end(P, a);
  P.fi.rat = 1;
  play(c, 'r', 2);
  play(c, 'x', 0.7);
  saw('betray', { o, caught: !!caught });
  if (caught) {
    news(c, 'fairbreak', { x: o }, 'deal');
    like(c, o, -22, 'word');
  } else {
    ratOut(c, o);
    like(c, o, -55, 'word', d && d.k === 'sold' ? 'key' : 'rat', d && d.i);
    for (const x of GANGS) if (x !== o) like(c, x, bond(P, o, x) < -40 ? 3 : -9, 'word', bond(P, o, x) < -40 ? 0 : 'ratx', undefined, o);
    like(c, 5, -4);
    maybe(c, 1, `rat${o}`, {}, 25, 2.6);
    const z = GANGS.find((x) => x !== o && word(P, x)) || other(c, o);
    maybe(c, 1, `doubt${z}`, { x: o }, c.s.test ? 190 : 800, 1.6);
  }
  if (P.jd && P.jd.x === o) {
    gain(c, P.jd.n);
    news(c, 'jobdone', { w: `${cash(P.jd.n)} from Duke, in an envelope with no name on it.` }, 'gain', 3);
    P.jd = null;
  }
  if (P.j && P.j.id === 'judas' && P.j.x === o) jobStep(c, 1);
  else if (P.j && P.j.id === 'truce') P.j.g = 0;
}
// ---------- a gang's convoy on the main road (convoy.js). OURS ----------
export function escort(s, o, now) {
  // what mods() is for a street: how many walk beside the trucks, what gets shouted, and the one thing to know before you go
  const M = none(),
    P = ensure(s, now);
  if (!P) return M;
  const d = word(P, o),
    n = P.st.n + num(P.st.cv),
    B = W.TAUNT[o],
    say = (at, A, k) => M.taunts.push({ at, o, text: fill(pickLine(A, n, k * 8 + o), s, {}) });
  weather(P, M);
  M.guards = clamp(Math.round(M.guards * (d ? 0.7 : 1) * 100) / 100, 0.3, 1.2);
  Object.assign(M, { dark: 0, blind: 0, late: 0, truce: !!d, mad: P.w[o].l < -55, face: face(P, o), mood: moodOf(P, o).t });
  say('start', d ? B.rat : B.way.start, 0);
  ['bus', 'past', 'away', 'win', 'lose'].forEach((k, i) => say(k, B.way[k], i + 1));
  if (d) M.warn = fill(W.WARN.way, s, { x: o });
  return M;
}
export function ambushed(s, o, now) {
  // the first squad is on the ground. If you gave that gang your word, this is where you break it
  const P = ensure(s, now);
  if (!P) return [];
  const c = ctx(s, now, o),
    d = word(P, o);
  P.fi = { at: now, i: -1, o };
  if (P.c) P.c.un += 240e3;
  if (d) betray(c, o, d);
  return c.N;
}
export function robbed(s, o, got, now) {
  // it is over, and so many of their three trucks are yours
  const P = ensure(s, now);
  if (!P) return [];
  const c = ctx(s, now, o),
    fi = P.fi || { at: now };
  P.fi = null;
  P.on += clamp((now - fi.at) / 1000, 0, 300);
  P.t = Math.max(P.t, now);
  P.hm = P.on;
  P.st.cv = num(P.st.cv) + 1;
  if (!fi.rat) like(c, o, got ? -3 - 2 * got : 1, got ? 'fight' : 'nerve', got ? 'road' : 0);
  for (const x of GANGS) if (x !== o && got && bond(P, o, x) < -20) like(c, x, 3, '', 'friendof', undefined, o);
  news(c, got ? 'robbed' : 'slipped', { x: o, w: ['Three', 'Two', 'One', 'None'][got] }, 'ev');
  if (rnd(P) < 0.75) text(c, o, `${got ? 'way' : 'waymiss'}.${o}`);
  return c.N;
}
export function rolling(s, o, now) {
  // new trucks are on their way: the Fixer lets you know
  const P = ensure(s, now);
  if (!P) return [];
  const c = ctx(s, now, 4);
  text(c, 4, 'wayup.4', { x: o });
  return c.N;
}
export function facts(r) {
  // what after() wants to know about a fight, read from the raid itself
  const F = { won: r.stars > 0, stars: r.stars, pct: r.pct, secs: Math.round(r.time || 0), fell: {} };
  for (const b of r.b || []) if (b.hp <= 0) F.fell[b.k] = (F.fell[b.k] || 0) + 1;
  F.house = !!(r.b && r.b[0] && r.b[0].hp <= 0);
  F.broke = (r.w || []).filter((w) => w.hp <= 0).length;
  const U = (r.u || []).filter(Boolean),
    B = U.filter((u) => u.k === 'boss' && u.side === 1);
  F.boss = B.length;
  F.bossdown = B.some((u) => u.st === 'down' || u.hp <= 0);
  F.sent = U.some((u) => u.side !== undefined) ? U.filter((u) => !u.side && !u.o).length : U.length;
  F.cast = typeof r.casts === 'number' ? r.casts : (r.cast || []).filter((q) => !q.side && !q.o).length;
  return F;
}
export function after(s, q, res, now) {
  // your raid on q is over
  const P = ensure(s, now);
  if (!P || !isO(q)) return [];
  const o = num(q.o),
    early = [];
  if (!P.fi) early.push(...began(s, q, now)); // nobody told us it started
  const fi = P.fi || { at: now },
    m = (LIVE.get(P) || {}).m || none(),
    c = ctx(s, now, o),
    F = { won: num(res && res.stars) > 0, stars: 0, pct: 0, ...(res || {}) },
    st = P.st;
  P.fi = null;
  LIVE.delete(P);
  P.on += clamp((now - fi.at) / 1000, 0, 300);
  P.t = Math.max(P.t, now);
  P.hm = P.on;
  st.n++;
  st.lv = Math.round((st.lv ? st.lv * 0.6 + num(q.l) * 0.4 : num(q.l) || 1) * 100) / 100;
  if (F.fell) st.fa = 1;
  if (F.cash === undefined) {
    const a = R.loot(clamp(num(q.l) || 1, 1, 6));
    F.cash = Math.round((a.cash * F.pct) / 100);
    F.oil = Math.round((a.oil * F.pct) / 100);
  }
  if (q.def) helped(c, q, F);
  else if (o) fought(c, q, F, fi);
  // bets, dares and jobs
  if (P.bt && P.bt.o === o && !q.def) {
    const b = P.bt;
    P.bt = null;
    if (F.won) (gain(c, b.w), text(c, o, `double.${o}`, { n: b.w }));
    else if (b.l) (spend(c, b.l), text(c, o, `brave.${o}`, { n: b.l }));
  }
  if (P.dr && F.won && F.cast === 0) {
    gain(c, P.dr.n);
    P.dr = null;
    like(c, 2, 9, 'nerve', 'nerve');
    later(c, 'dare2', {}, 25, 2);
  }
  if (P.j && JOBS[P.j.id].on) jobStep(c, JOBS[P.j.id].on(c, P.j, q, F, m));
  if (F.won && F.bossdown && o && (fi.mad || m.mad)) {
    const n = money(c, 0.2);
    gain(c, n);
    news(c, 'bossdown', { x: o, n }, 'gain');
  }
  return [...early, ...c.N];
}
function helped(c, q, F) {
  // you went to throw a gang off a street of yours or of a teammate
  const P = c.P,
    i = q.i,
    w = here(c.s) && c.s.L.own[i],
    by = w ? w[1] : 0;
  like(c, q.o, -3, 'fight');
  if (F.stars >= 2) {
    if (by) like(c, 4 + by, P.pr && P.pr.i === i ? 20 : 12, '', 'saved');
    if (P.pr && P.pr.i === i) P.pr = null;
  } else if (P.pr && P.pr.i === i) P.pr.to = Math.min(P.pr.to, until(c, 'half'));
}
function fought(c, q, F, fi) {
  const { s, P } = c,
    o = q.o,
    i = q.i,
    t = !!s.test;
  // how they take it
  if (!fi.rat) like(c, o, F.stars === 3 ? -12 : F.stars === 2 ? -9 : F.stars ? -7 : 2, F.stars ? 'fight' : 'nerve', F.stars === 3 ? 'flat' : F.stars === 2 ? 'took' : F.stars ? 'sting' : 'tried', i);
  for (const x of GANGS) if (x !== o && F.won) like(c, x, bond(P, o, x) < -20 ? 4 : bond(P, o, x) > 45 ? -4 : 0, '', bond(P, o, x) < -20 ? 'friendof' : 0, undefined, o);
  // you hit somebody who never did it
  if (P.sb && P.sb.y === o && P.sb.o !== o && P.on - P.sb.on < (t ? 600 : 4000) && !P.sb.w) {
    P.sb.w = 1;
    news(c, 'wrong', { x: o }, 'feud');
    like(c, o, -6);
  }
  // a little extra
  const g = P.fx.find((f) => f.k === 'grudge' && f.o === o);
  if (F.won && (g || fi.rat)) {
    const n = num(g && g.n) + (fi.rat ? money(c, 0.55) : 0);
    gain(c, n);
    if (g) P.fx.splice(P.fx.indexOf(g), 1);
    saw('extra', n);
  }
  // who was with you
  if (fi.al && !fi.tu && F.won) {
    like(c, fi.al, 8, 'fight', 'helped', undefined, o);
    rel(c, fi.al, o, -22, 1);
    const z = third(o, fi.al);
    maybe(c, 1, `side${rnd(P) < 0.5 ? z : o}`, { x: fi.al }, 30, 1.4);
  } else if (fi.tu) news(c, 'broken', { x: fi.al }, 'knife');
  if (fi.wd) {
    like(c, 3, -26, 'word', 'dance');
    later(c, 'wed4', {}, 35, 2.5);
  }
  // somebody has something to say about it
  const id = F.stars === 3 ? `flat${o}` : F.stars === 2 ? `took${o}` : F.stars ? (o === 1 ? 'toll' : '') : `lost${o}`;
  if (!fi.rat && id) maybe(c, 0.6, id, { i }, 14, 1.3);
  if (rnd(P) < 0.22) put(c, o, 0, fi.rat ? 'rat' : F.stars ? 'lost' : 'won');
}
export function hit(s, h, now) {
  // a gang raided your base
  const P = ensure(s, now);
  if (!P || !isO(h)) return [];
  const o = clamp(num(h.o) || 1, 1, 3),
    c = ctx(s, now, o);
  if (P.fi && !P.fi.o) P.on += clamp((now - P.fi.at) / 1000, 0, 300);
  P.fi = null;
  LIVE.delete(P);
  P.way = null;
  P.t = Math.max(P.t, now);
  P.hm = P.on;
  P.st.h++;
  P.fx = P.fx.filter((f) => f.o !== 0);
  const won = num(h.stars) > 0;
  like(c, o, won ? 6 : 2, won ? '' : 'nerve', won ? 'got' : 'held');
  maybe(c, 0.75, `${won ? 'won' : 'held'}${o}`, {}, 16, 1.7);
  if (won && talks(P, o)) news(c, 'leak', { x: o }, 'ev');
  if (rnd(P) < 0.3) put(c, o, 0, won ? 'won' : 'lost');
  // somebody who likes you helps out after a bad night
  const f = GANGS.find((x) => x !== o && P.w[x].l > 50);
  if (won && f && rnd(P) < 0.6) {
    const n = money(c, 0.5);
    gain(c, n);
    news(c, 'friendly', { x: f, n }, 'gain');
  }
  return c.N;
}
export function mayRaid(s, o, now) {
  // may this gang raid you, or move in on your streets?
  const P = s && s.P;
  if (!P || !P.w || !P.w[o]) return true;
  return !(P.dl.some((d) => d.o === o && KINDS[d.k] && KINDS[d.k].word && d.to > now) || P.sh > now || num(P.w[o].z) > now || (P.ev && P.ev.k === 'stop' && P.ev.to > now));
}
export function wants(s, now) {
  // somebody is on the way to you right now. secs = 0: they are at the gate
  const P = s && s.P;
  if (!P || !P.way || P.fi) return null;
  return { o: P.way.o, secs: Math.max(0, Math.ceil((P.way.at - now) / 1000)), why: whyWay(s) };
}

// ---------- deals you start ----------
const gangs = (o) => o < 4;
const shopCost = (c, k) => k * (event(c.P) === 'auction' ? 0.6 : 1);
const trick = (c, n) => ({ favour: Math.max(1, n - (styleOf(c.P) === 'sneaky' ? 1 : 0)) });
function sting(c, f) {
  // the Fixer also works for somebody else. Point him at them and he may sell you out
  const P = c.P,
    x = c.d.x;
  if (x === P.fo && !(num(P.ex) > c.now) && rnd(P) < (P.kf > 1 ? 0.6 : 0.38)) {
    P.fx = [...P.fx, { k: 'told', o: x, n: 1, to: until(c, 'trick') }, { k: 'guards', o: x, n: 118, to: until(c, 'trick'), up: 1 }].slice(-12);
    c.up.length = 0;
    plus(c, 'eye', `${who(x)}: done. He says`);
    saw('sting', x);
  } else f();
}
const longer = (c) => (styleOf(c.P) === 'sneaky' ? 5 : 0);
// who = who you can ask, if = when it makes sense, d = details, cost, p = base chance of a yes, pick = about whom, go = what happens
const DEALS = {
  truce: { who: gangs, if: (c) => !word(c.P, c.o), st: 'l', p: (c) => [0, 0.5, 0.58, 0.55][c.o], d: (c) => ({ f: T(c.s, 'truce') }), go: (c) => (truce(c, c.o, c.d.f), like(c, c.o, 4)) },
  longer: { who: gangs, if: (c) => !!on(c.P, 'truce', c.o), st: 'l', p: 0.62, d: (c) => ({ f: T(c.s, 'half') }), go: (c) => (truce(c, c.o, c.d.f), like(c, c.o, 2)) },
  gang: {
    who: gangs,
    if: (c) => !on(c.P, 'gang'),
    pick: (c) => GANGS.filter((x) => x !== c.o),
    st: '',
    p: (c) => 0.5 - bond(c.P, c.o, c.d.x || foe0(c)) / 160,
    d: () => ({ k: 3 }),
    go: (c) => (deal(c, 'gang', c.o, T(c.s, 'gang'), { x: c.d.x, n: 3 }), plus(c, 'ally', `3 ${who(c.o)} squads against ${who(c.d.x)}`), like(c, c.o, 4)),
  },
  stay: { who: gangs, if: (c) => !!(on(c.P, 'gang', c.o) || on(c.P, 'hire', c.o)), p: 1, go: (c) => (end(c.P, on(c.P, 'gang', c.o) || on(c.P, 'hire', c.o)), like(c, c.o, -2)) },
  ask: { who: gangs, if: (c) => !!(word(c.P, c.o) || on(c.P, 'gang', c.o) || on(c.P, 'hire', c.o)), p: 1, say: (c) => askThem(c, c.o).t },
  lie: { who: gangs, if: (c) => !!word(c.P, c.o) && !(c.P.ly && c.P.ly.to > c.now), st: 'x', p: (c) => gullible(c, c.o), say: (c, ok) => ((c.d.x = c.o), lieTo(c, c.o, ok).t) },
  end: { who: gangs, if: (c) => !!on(c.P, 'truce', c.o), st: 'l', p: 1, go: (c) => (end(c.P, on(c.P, 'truce', c.o)), like(c, c.o, -6, '', 'face')) },
  prot: {
    who: gangs,
    if: (c) => !word(c.P, c.o),
    st: 'l',
    p: 0.92,
    d: (c) => ({ n: round2(unit(c.s) * 0.08), h: T(c.s, 'half') * 0.6 }),
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => (deal(c, 'prot', c.o, T(c.s, 'truce') * 1.5, { n: c.d.n, e: c.d.h, nx: Math.round(c.now + c.d.h * 1000) }), like(c, c.o, 7, 'money', 'pays'), plus(c, 'truce', `${who(c.o)} leaves you alone`)),
  },
  stop: { who: gangs, if: (c) => !!on(c.P, 'prot', c.o), p: 1, d: (c) => { const d = on(c.P, 'prot', c.o) || {}; return { n: d.n, h: d.e }; }, go: (c) => (end(c.P, on(c.P, 'prot', c.o)), like(c, c.o, -8, 'money', 'pays0')) },
  shake: {
    who: gangs,
    if: (c) => !word(c.P, c.o),
    st: 'r',
    p: (c) => 0.26 + (styleOf(c.P) === 'ruthless' ? 0.24 : 0) + clamp((20 - held(c.s, c.o)) / 40, -0.1, 0.3) - c.P.w[c.o].l / 500,
    d: (c) => ({ n: round2(unit(c.s) * (styleOf(c.P) === 'ruthless' ? 0.12 : 0.08)), h: T(c.s, 'half') * 0.6 }),
    go: (c) => (deal(c, 'shake', c.o, T(c.s, 'truce') * 1.5, { n: c.d.n, e: c.d.h, nx: Math.round(c.now + c.d.h * 1000), ad: 0.12 }), like(c, c.o, -9, '', 'squeeze'), plus(c, 'cash', `${cash(c.d.n)} every ${span(c.d.h)}`)),
    miss: (c) => like(c, c.o, -5),
  },
  buy: {
    who: gangs,
    if: (c) => c.d.i !== undefined,
    p: (c) => 0.46 + clamp((16 - held(c.s, c.o)) / 50, -0.12, 0.25),
    d: (c) => {
      const q = here(c.s) ? LL.near(c.s).find((a) => a.o === c.o && !a.def && LL.reachable(c.s, a.i)) : null;
      return { i: q ? q.i : undefined, n: round2(unit(c.s) * shopCost(c, 0.5)) };
    },
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => (hand(c, c.d.i, 0), like(c, c.o, 3, '', 'bstreet', c.d.i)),
  },
  sell: {
    who: gangs,
    if: (c) => c.d.i !== undefined,
    p: (c) => 0.72,
    d: (c) => {
      const L = mine(c);
      return { i: L.length > 1 ? L[L.length - 1] : undefined, n: round2(unit(c.s) * 0.45) };
    },
    go: (c) => (sellTo(c, c.o, c.d.i), gain(c, c.d.n), like(c, c.o, 7, '', 'street', c.d.i)),
  },
  loan: {
    who: (o) => o === 3,
    if: (c) => !on(c.P, 'loan'),
    p: 0.75,
    d: (c) => {
      const n = round2(unit(c.s) * 1.1);
      return { n, m: round2(n * 1.22), f: T(c.s, 'loan') };
    },
    go: (c) => (gain(c, c.d.n), deal(c, 'loan', c.o, c.d.f, { m: c.d.m }), minus(c, 'late', `${cash(c.d.m)} back in ${span(c.d.f)}`)),
  },
  payback: { who: gangs, if: (c) => !!on(c.P, 'loan', c.o), st: 'l', p: 1, d: (c) => ({ m: (on(c.P, 'loan', c.o) || {}).m }), cost: (c) => ({ cash: c.d.m }), go: (c) => (end(c.P, on(c.P, 'loan', c.o)), c.P.st.kept++, like(c, c.o, 13, 'money', 'paid')) },
  due: { who: gangs, if: (c) => !!on(c.P, 'owe', c.o), p: (c) => 1 - risk(c.s, on(c.P, 'owe', c.o) || { o: c.o }), d: (c) => ({ m: (on(c.P, 'owe', c.o) || {}).m }), go: (c) => (gain(c, c.d.m), end(c.P, on(c.P, 'owe', c.o))), miss: (c) => like(c, c.o, -3) },
  hire: {
    who: gangs,
    if: (c) => !on(c.P, 'hire') && !on(c.P, 'gang', c.o),
    p: 0.7,
    d: (c) => ({ k: 2, n: round2(unit(c.s) * shopCost(c, event(c.P) === 'layoff' ? 0.11 : 0.2)) }),
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => (deal(c, 'hire', c.o, T(c.s, 'gang'), { n: 2, ad: 0.04 }), plus(c, 'ally', `2 ${who(c.o)} squads next raid`), like(c, c.o, 4, 'money')),
  },
  oilout: {
    who: gangs,
    if: (c) => num(c.s.oil) > 400,
    p: 0.86,
    d: (c) => {
      const b = round2(Math.min(num(c.s.oil) * 0.25, unit(c.s) * 0.7));
      return { b, n: round2(b * (event(c.P) === 'oil' ? 1.5 : 0.8)) };
    },
    cost: (c) => ({ oil: c.d.b }),
    go: (c) => gain(c, c.d.n),
  },
  oilin: {
    who: gangs,
    if: (c) => num(c.s.cash) > 400,
    p: 0.86,
    d: (c) => {
      const n = round2(Math.min(num(c.s.cash) * 0.25, unit(c.s) * 0.7));
      return { n, b: round2(n * (event(c.P) === 'oil' ? 0.5 : 0.8)) };
    },
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => gain(c, c.d.b, 'oil'),
  },
  gift: {
    who: (o) => o < 5,
    if: () => 1,
    st: 'l',
    p: 1,
    d: (c) => ({ n: round2(unit(c.s) * 0.07), w: W.DEAL.gift.item[c.o] }),
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => {
      // the first one counts, the third one in a row is just jerky
      const P = c.P,
        again = P.w[c.o].m.some((m) => m[0] === 'gift' && c.now - P.b - m[1] * 1000 < T(c.s, 'half') * 1000);
      like(c, c.o, again ? 2.5 : 11, 'gift', 'gift');
      if (P.j && P.j.id === 'gift' && P.j.x === c.o) jobStep(c, 1);
    },
  },
  sorry: {
    who: gangs,
    if: (c) => c.P.w[c.o].l < -12,
    st: 'l',
    p: (c) => 0.85 + c.P.w[c.o].l / 400,
    d: (c) => ({ n: round2(unit(c.s) * 0.16) }),
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => like(c, c.o, c.P.w[c.o].m.some((m) => m[0] === 'sorry') ? 7 : 20, 'word', 'sorry'),
  },
  // the Fixer
  job: {
    who: (o) => o === 4,
    if: (c) => !c.P.j && !c.P.of,
    p: 1,
    go: (c) => {
      const j = makeJob(c, rnd(c.P) < 0.25 ? 0 : 4);
      if (j) c.P.of = { ...j, to: until(c, 'note') };
      plus(c, 'job', 'The note is in your jobs');
    },
  },
  info: { who: (o) => o === 4, if: () => 1, pick: () => GANGS, st: 'x', p: 1, cost: (c) => trick(c, 1), go: (c) => sting(c, () => fx(c, 'show', c.d.x, 1)) },
  dark: { who: (o) => o === 4, if: () => 1, pick: () => GANGS, st: 'x', p: 1, d: (c) => ({ k: 15 + longer(c) }), cost: (c) => trick(c, 2), go: (c) => sting(c, () => fx(c, 'dark', c.d.x, 15 + longer(c))) },
  heat: { who: (o) => o === 4, if: () => 1, pick: () => GANGS, st: 'x', p: 1, cost: (c) => trick(c, 2), go: (c) => sting(c, () => fx(c, 'guards', c.d.x, 55)) },
  bribe: { who: (o) => o === 4, if: () => 1, pick: () => GANGS, st: 'x', p: 1, cost: (c) => ({ cash: round2(unit(c.s) * 0.16) }), go: (c) => sting(c, () => (fx(c, 'show', c.d.x, 1), fx(c, 'blind', c.d.x, 2))) },
  fake: { who: (o) => o === 4, if: () => 1, pick: () => GANGS, st: 'x', p: 1, cost: (c) => trick(c, 1), go: (c) => sting(c, () => (fx(c, 'noboss', c.d.x, 1), fx(c, 'guards', c.d.x, 80, { hush: 1 }))) },
  snow: { who: (o) => o === 4, if: () => 1, pick: () => GANGS, st: 'x', p: 1, d: (c) => ({ k: 15 + longer(c) }), cost: (c) => trick(c, 1), go: (c) => sting(c, () => fx(c, 'late', c.d.x, 15 + longer(c))) },
  pin: {
    who: (o) => o === 4,
    if: () => 1,
    pick: () => GANGS,
    st: 'x',
    p: (c) => 0.7 + (styleOf(c.P) === 'sneaky' ? 0.15 : 0),
    cost: (c) => trick(c, 2),
    d: (c) => ({ y: c.d.x ? GANGS.filter((q) => q !== c.d.x).sort((a, b) => bond(c.P, c.d.x, a) - bond(c.P, c.d.x, b))[0] : 0 }),
    go: (c) => (rel(c, c.d.x, c.d.y, -60), secret(c, 'pin', c.d.x), rnd(c.P) < 0.6 && grab(c, c.d.x, c.d.y)),
    miss: (c) => (like(c, c.d.x, -14, 'sneak', 'lied'), like(c, c.d.y, -14, 'sneak', 'lied')),
  },
  head: {
    who: (o) => o === 4,
    if: () => 1,
    pick: () => GANGS,
    st: 'r',
    p: 1,
    d: (c) => ({ n: round2(unit(c.s) * 0.5), y: c.d.x ? GANGS.filter((q) => q !== c.d.x).sort((a, b) => bond(c.P, c.d.x, a) - bond(c.P, c.d.x, b))[0] : 0 }),
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => {
      const x = c.d.x;
      c.P.hd = { x, on: Math.round(c.P.on + 40), n: 2 };
      plus(c, 'sword', `Somebody goes after ${who(x)} tonight`);
      if (rnd(c.P) < 0.3) like(c, x, -10, 'sneak', 'against', undefined, c.d.y);
    },
  },
  whodid: {
    who: (o) => o === 4,
    if: (c) => !!c.P.sb,
    st: 'x',
    p: 1,
    d: (c) => (c.P.sb ? { x: c.P.sb.o, y: c.P.sb.y } : {}),
    cost: (c) => trick(c, 1),
    say: (c) => {
      const same = c.d.x === c.d.y;
      c.P.sb = null;
      c.P.q = c.P.q.filter((q) => q.id !== 'truth');
      plus(c, 'eye', `It was ${who(c.d.x)}`);
      fx(c, 'show', c.d.x, 1);
      return vary(c, same ? 'w5' : 'w4', W.DEAL.whodid.yes[same ? 5 : 4]);
    },
  },
  clean: { who: (o) => o === 4, if: (c) => c.P.rat > c.now, p: 1, d: (c) => ({ n: round2(unit(c.s) * 0.4) }), cost: (c) => ({ cash: c.d.n }), go: (c) => ((c.P.rat = 0), GANGS.forEach((o) => like(c, o, 6)), plus(c, 'rat', 'Nobody calls you a rat any more')) },
  check: {
    who: (o) => o === 4,
    if: (c) => c.P.st.n > 2,
    p: 1,
    cost: () => ({ favour: 1 }),
    say: (c) => {
      const m = c.P.mo;
      if (!m) return vary(c, 'c5', W.DEAL.check.yes[5]);
      c.d.w = who(m.b);
      c.P.q = c.P.q.filter((q) => !/^mole/.test(q.id));
      later(c, 'mole3', { b: m.b, x: m.g }, 35, 4);
      return vary(c, 'c4', W.DEAL.check.yes[4]);
    },
  },
  hide: { who: (o) => o === 4, if: (c) => c.P.sh < c.now, p: 1, cost: () => ({ favour: 2 }), go: (c) => hide(c, T(c.s, 'half')) },
  // your squad
  help: {
    who: (o) => o > 4,
    if: (c) => !c.P.fx.some((f) => f.k === 'crew' && f.f === c.o),
    p: (c) => 0.6 + c.P.w[c.o].l / 170 - (c.P.hp[c.o] > c.now ? 0.5 : 0),
    d: (c) => ({ k: c.o === 5 ? '2 squads of hockey moms' : c.o === 6 ? '1 big squad' : '1 fast squad' }),
    go: (c) => (fx(c, 'crew', -1, c.o === 5 ? 2 : 1, { f: c.o }), (c.P.hp[c.o] = until(c, 'truce'))),
  },
  hear: {
    who: (o) => o === 5,
    if: () => 1,
    p: 1,
    say: (c) => {
      const P = c.P,
        w = P.way,
        q = plotter(c),
        f = [[1, 2], [1, 3], [2, 3]].find(([a, b]) => bond(P, a, b) < -35);
      if (w) c.d.x = w.o;
      else if (q) c.d.x = q.o;
      else if (rich(c.s)) c.d.x = 1 + Math.floor(hash(Math.floor(P.on / 200), 2) * 3);
      else if (f) [c.d.x, c.d.y] = f;
      const k = w ? 'way' : q ? 'plan' : rich(c.s) ? 'owes' : f ? 'feud' : 'quiet';
      return vary(c, `h${k}`, W.HEAR[k]);
    },
  },
  ready: { who: (o) => o === 6, if: (c) => !ready(c.P, c.now), p: 1, d: (c) => ({ n: round2(unit(c.s) * 0.11), h: T(c.s, 'half') * 1.4 }), cost: (c) => ({ cash: c.d.n }), go: (c) => getReady(c) },
  scout: { who: (o) => o === 7, if: () => 1, pick: () => GANGS, st: 'x', p: (c) => 0.68 + (styleOf(c.P) === 'sneaky' ? 0.2 : 0), go: (c) => fx(c, 'show', c.d.x, 1), miss: (c) => fx(c, 'guards', c.d.x, 112, { hush: 1, up: 1 }) },
  lunch: {
    who: (o) => o > 4,
    if: () => 1,
    st: 'l',
    p: 1,
    d: (c) => ({ n: round2(unit(c.s) * 0.04) }),
    cost: (c) => ({ cash: c.d.n }),
    go: (c) => like(c, c.o, c.P.w[c.o].m.some((m) => m[0] === 'lunch' && c.now - c.P.b - m[1] * 1000 < T(c.s, 'half') * 1000) ? 2 : 9, '', 'lunch'),
  },
};
const foe0 = (c) => GANGS.filter((x) => x !== c.o).sort((a, b) => bond(c.P, c.o, a) - bond(c.P, c.o, b))[0];
const ORDER = ['due', 'payback', 'ask', 'stay', 'truce', 'longer', 'gang', 'sorry', 'hire', 'gift', 'shake', 'prot', 'stop', 'buy', 'sell', 'loan', 'oilout', 'oilin', 'lie', 'end', 'job', 'whodid', 'clean', 'info', 'dark', 'snow', 'heat', 'bribe', 'fake', 'pin', 'head', 'check', 'hide', 'help', 'hear', 'ready', 'scout', 'lunch'];
function offer(c, id, x) {
  // one deal with its details, or null when it is not on the table
  const K = DEALS[id];
  if (!K || !K.who(c.o)) return null;
  c.d = x ? { x } : {};
  if (K.d) c.d = { ...c.d, ...K.d(c) };
  return K.if(c) ? K : null;
}
function chance(c, id, K) {
  // how likely they say yes, and what speaks against it most
  const P = c.P,
    o = c.o,
    l = P.w[o].l;
  let p = val(K.p, c);
  if (p >= 1 || o > 3) return { p: clamp(p, 0.03, 1), why: 'luck' };
  const F = [];
  const less = (k, v) => {
    if (v > 0) {
      p -= v;
      F.push([k, v]);
    }
  };
  p += (Math.max(0, l) / 100) * 0.5;
  less('hate', (Math.max(0, -l) / 100) * 0.55);
  if (!['oilout', 'oilin', 'prot', 'sell', 'sorry', 'due'].includes(id)) {
    if (P.rat > c.now) less('rat', 0.28);
    const last = (P.w[o].m || []).find((m) => ['took', 'flat', 'sting'].includes(m[0]) && c.now - P.b - m[1] * 1000 < T(c.s, 'half') * 2000);
    if (last) (less('hit', 0.12), (c.hitAt = last[2]));
    const mineN = here(c.s) ? LL.held(c.s).length : 0;
    if (held(c.s, o) > mineN * 1.6 && id !== 'gang') less('strong', 0.08);
    if (id === 'gang' && bond(P, o, c.d.x || foe0(c)) > 40) less('friend', 0.35);
    if (styleOf(P) === 'loyal') p += 0.12;
  }
  const n = P.ask && P.ask.id === `${o}${id}` && P.ask.to > c.now ? P.ask.n : 0;
  if (n) less('luck', 0.18 * n); // asking again and again does not help
  F.sort((a, b) => b[1] - a[1]);
  return { p: clamp(p, 0.05, 0.97), why: F.length && F[0][1] > 0.06 ? F[0][0] : id === 'buy' || id === 'hire' ? 'price' : 'luck' };
}
const poor = (s, P, k) => {
  if (!k || s.test) return '';
  if (k.cash && num(s.cash) < k.cash) return `You need ${cash(Math.ceil(k.cash - num(s.cash)))} more.`;
  if (k.oil && num(s.oil) < k.oil) return `You need ${n0(Math.ceil(k.oil - num(s.oil)))} more oil.`;
  if (k.favour && P.fav < k.favour) return `You need ${some(k.favour - P.fav, 'more favour')}. Jobs earn them.`;
  return '';
};
export function deals(s, o, now = s.t) {
  const P = ensure(s, now);
  if (!here(s) || !W.WHO[o] || !o) return [];
  const c = ctx(s, now, o),
    out = [];
  for (const id of ORDER) {
    const K = offer(c, id);
    if (!K) continue;
    const w = W.DEAL[id],
      cost = K.cost ? K.cost(c) : null,
      no = poor(s, P, cost);
    out.push({
      id,
      name: fill(w.name, s, c.d),
      say: fill(w.say, s, { ...c.d, n: c.d.n ?? (cost && cost.cash) }),
      odds: odds(chance(c, id, K).p),
      ...(cost ? { cost } : {}),
      ...(no ? { no } : {}),
      ...(K.pick ? { pick: K.pick(c) } : {}),
      act: w.act,
    });
  }
  return out;
}
export function propose(s, o, id, arg, now = s.t) {
  const P = ensure(s, now),
    c = ctx(s, now, o);
  const x = GANGS.includes(+arg) ? +arg : undefined,
    K0 = DEALS[id],
    K = here(s) && K0 && o && W.WHO[o] && offer(c, id, K0.pick ? x || K0.pick(c)[0] : undefined);
  if (!K) return finish(c, 'They let it ring. Try again later.');
  const cost = K.cost ? K.cost(c) : null,
    no = poor(s, P, cost);
  if (no) return { ...finish(c, no), short: 1 };
  const q = chance(c, id, K),
    ok = rnd(P) < q.p,
    Y = W.DEAL[id],
    done = (r) => {
      // did they say yes, and a note of it for later
      if (q.p < 1) Object.assign(r, { won: ok, asked: 1 });
      return keepCall(c, r, `${fill(Y.name, s, c.d)}${K.pick && x ? `: ${who(x)}` : ''}`);
    };
  P.t = Math.max(P.t, now);
  saw('propose', { o, id, ok });
  if (cost && (ok || id === 'pin' || id === 'scout')) {
    if (cost.cash) spend(c, cost.cash);
    if (cost.oil) spend(c, cost.oil, 'oil');
    if (cost.favour) fav(c, -Math.min(P.fav, cost.favour));
  }
  if (ok || K.say) play(c, K.st, K.st === 'l' ? 0.25 : 0.8);
  if (K.say) return done(finish(c, K.say(c, ok)));
  if (ok) {
    P.ask = null;
    K.go(c);
    return done(finish(c, vary(c, `${id}${o}`, Y.yes[o] || Y.yes[4] || '')));
  }
  const n = P.ask && P.ask.id === `${o}${id}` && P.ask.to > now ? P.ask.n + 1 : 1;
  P.ask = { id: `${o}${id}`, to: until(c, 'half'), n: Math.min(3, n) };
  if (K.miss) K.miss(c);
  else if (o < 4) like(c, o, -1.5);
  if (Y.no && Y.no[o]) return done(finish(c, vary(c, `${id}${o}n`, Y.no[o])));
  if (q.why === 'hit') c.d.i = c.hitAt;
  if (q.why === 'rat') c.d.x = ratFor(P) || other(c, o);
  const r = finish(c, vary(c, `${q.why}${o}n`, W.NO[q.why][o]));
  r.why = q.why;
  return done(r);
}
const ratFor = (P) => GANGS.find((x) => P.w[x].m.some((m) => m[0] === 'rat'));

// ---------- who they are right now ----------
function moodOf(P, o) {
  const v = Math.round(P.w[o].l),
    A = o === 4 ? W.MOOD_FIXER : o > 4 ? W.MOOD_MATE : W.MOOD,
    d = o < 4 && word(P, o);
  const [, t, tone] = A.find((q) => v >= q[0]);
  return { t: d && d.k === 'truce' ? 'Truce' : curl(t), v, tone: d ? (v < -40 ? 'flat' : 'good') : tone };
}
export function people(s) {
  const P = ensure(s, s.t),
    now = P.t,
    c = ctx(s, now);
  return [1, 2, 3, 4, 5, 6, 7].map((o) => {
    const w = P.w[o],
      q = W.WHO[o],
      t = on(P, 'truce', o),
      tags = [];
    for (const d of P.dl) {
      if (d.o !== o || d.k === 'truce') continue;
      if (d.k === 'gang') tags.push(`${d.n} squads for your next ${who(d.x)} raid`);
      if (d.k === 'hire') tags.push(`${d.n} squads on your next raid`);
      if (d.k === 'prot') tags.push(`You pay ${cash(d.n)} to be left alone`);
      if (d.k === 'shake') tags.push(`Pays you ${cash(d.n)}`);
      if (d.k === 'loan') tags.push(`You owe ${q.he[1]} ${cash(d.m)}`);
      if (d.k === 'owe') tags.push(`Owes you ${cash(d.m)}`);
    }
    if (P.way && P.way.o === o) tags.unshift('On the way to your street');
    if (P.of && !P.j && (P.of.fr || 4) === o) tags.push('Has a job for you');
    if (o === 4) tags.push(some(P.fav, 'favour') + ' to spend', ...(P.kf ? [`Also works for ${who(P.fo)}`] : []));
    if (P.bd.some((b) => b.by === o && !b.on)) tags.push('Has a billboard about you');
    if (P.fx.some((f) => f.k === 'crew' && f.f === o && f.o)) tags.push('Comes along on your next raid');
    if (num(w.z) > now) tags.push(`Stays away for ${span((w.z - now) / 1000)}`);
    c.o = o;
    return {
      o,
      name: q.name,
      line: curl(q.line),
      face: face(P, o),
      mood: moodOf(P, o),
      feels: feels(o, w.l), // the same without the truce
      means: curl((o === 4 ? W.TRUST_FIXER : o > 4 ? W.TRUST_MATE : W.TRUST).find((a) => Math.round(w.l) >= a[0])[1].replace(/\{(\w+)\}/g, (_, k) => ({ he: q.he?.[0], him: q.he?.[1], his: q.he?.[2], He: q.he && q.he[0][0].toUpperCase() + q.he[0].slice(1) })[k])),
      truce: t ? Math.max(0, Math.round((t.to - now) / 1000)) : 0,
      tags,
      why: w.m.slice(0, 3).map(([k, , i, x]) => fill(W.MEM[k] || '', s, { i, x })),
      ...sideOf(s, P, o),
      with: o > 3 ? [] : GANGS.filter((x) => x !== o).map((x) => {
        const b = bond(P, o, x),
          k = b <= -50 ? 'war' : b < -15 ? 'bad' : b < 25 ? 'mid' : b < 60 ? 'good' : 'pact';
        return { o: x, v: b, t: fill(W.BOND[k][`${o}${x}`], s), tone: k === 'war' || k === 'bad' ? 'bad' : k === 'mid' ? 'flat' : 'good' };
      }),
      new: P.un[o] || 0,
      deals: deals(s, o, now),
    };
  });
}
function sideOf(s, P, o) {
  // side: -1 after you, 0 could go either way, 1 with you. because: the one thing behind it
  const w = P.w[o],
    m = moodOf(P, o),
    way = P.way && P.way.o === o,
    side = way || (m.tone === 'bad' && !word(P, o)) ? -1 : m.tone === 'good' && w.l >= 15 ? 1 : 0,
    mem = w.m.find((q) => (side < 0 ? W.SORE.has(q[0]) : side ? !W.SORE.has(q[0]) : 1)),
    say = mem && fill(W.MEM[mem[0]] || '', s, { i: mem[2], x: mem[3] });
  return { side, because: way ? whyWay(s) : say ? `Remembers: “${say}.”` : curl(W.SIDE[side < 0 ? 0 : side ? 2 : 1].replace(/\{(\w+)\}/g, (_, k) => ({ him: W.WHO[o].he[1], He: W.WHO[o].he[0][0].toUpperCase() + W.WHO[o].he[0].slice(1) })[k])), ...(way ? { way: Math.max(0, Math.round((P.way.at - P.t) / 1000)) } : {}) };
}
export const rat = (s) => {
  const P = ensure(s, s.t);
  return Math.max(0, Math.round((P.rat - P.t) / 1000));
};
export const favour = (s) => ensure(s, s.t).fav;
export function boards(s) {
  const P = ensure(s, s.t);
  return P.bd.map((b) => ({ id: b.id, i: b.i, by: b.by, on: b.on, text: fill(sign(P, b), s, b), at: b.at }));
}
export function lines(s, o) {
  // what you can write about them, a different one on top each time
  const P = ensure(s, s.t),
    A = (W.BOARD.me[o] || []).map((t) => fill(t, s)),
    n = A.length ? (P.id * 5) % A.length : 0;
  return [...A.slice(n), ...A.slice(0, n)];
}
export function roast(s, o, line, now = s.t) {
  // your billboard about them, beside one of their streets. line = the text, or its number in lines()
  const P = ensure(s, now),
    c = ctx(s, now, o),
    A = W.BOARD.me[o];
  if (!A || !here(s)) return finish(c, 'There is nowhere to put it yet.');
  const L = lines(s, o),
    t = typeof line === 'number' ? L[line] : line,
    n = Math.max(0, A.findIndex((a) => fill(a, s) === t)),
    had = P.bd.some((b) => !b.by && b.on === o),
    i = theirs(c, o)[0] ?? s.home;
  stand(c, { i, by: 0, on: o, w: 'me', n });
  P.t = Math.max(P.t, now);
  like(c, o, had ? -3 : -10, 'word', 'sign');
  for (const x of GANGS) if (x !== o) like(c, x, bond(P, o, x) < 0 ? 6 : 2);
  if (!had) fav(c, 1);
  plus(c, 'board', 'The whole town can read it');
  minus(c, 'sword', `${who(o)} will be there in person next time`);
  play(c, 'r', 0.5);
  maybe(c, 1, `sign${o}`, {}, s.test ? 22 : 90, 2.2);
  if (rnd(P) < 0.5) c.P.nb = { o, on: Math.round(P.on + 60 + rnd(P) * 90) };
  if (P.j && P.j.id === 'board' && P.j.x === o) jobStep(c, 1);
  return finish(c, vary(c, `ro${o}`, W.ROAST[o]));
}

// ---------- testing buttons ----------
export function test(s, what = 'ring', now = s.t) {
  const P = ensure(s, now),
    c = ctx(s, now),
    [a, b] = String(what).split(' ');
  if (!here(s)) return '';
  const soon = () => Object.assign(P, { nx: 0, hm: -999, lc: -999, hush: 0, ld: 0, c: null, qc: null, way: null, sn: 0, dy: [P.dy[0], 0] });
  P.on = Math.max(P.on, T(s, 'first') + 1);
  P.dir = Math.max(P.dir, 1);
  if (a === 'ring') {
    soon();
    P.q.forEach((q) => (q.on = 0));
    for (let n = 0; n < 5 && !P.c; n++) ring(c);
    return P.c ? `${W.WHO[P.c.o].name} is calling.` : '';
  }
  if (a === 'call' && CALLS[b]) {
    soon();
    dial(c, b, { i: mine(c)[0], x: 1 + (num(CALLS[b].o) % 3), m: money(c, 0.5), n: money(c, 0.5), b: 5 });
    return P.c ? `${W.WHO[P.c.o].name} is calling.` : 'That one makes no sense right now.';
  }
  if (a === 'knife') {
    const d = P.dl.find((q) => KINDS[q.k].soft && !q.cut);
    P.bad = 0;
    if (d) Object.assign(d, { r: 0, td: 0, tl: now, bk: now + 45e3, to: Math.max(d.to, now + 300e3) });
    else P.kn = 1;
    return d ? `${W.WHO[d.o].short} is up to something.` : 'The next deal you make goes bad.';
  }
  if (a === 'job') {
    P.j = null;
    const j = makeJob(c, 4);
    if (j) P.of = { ...j, to: until(c, 'note') };
    news(c, 'job', {}, 'job', 4);
    return 'There is a note in your jobs.';
  }
  if (a === 'event') {
    P.ev = null;
    startEvent(c, W.EVENT[b] ? b : '');
    return W.EVENT[P.ev.k][0];
  }
  if (a === 'way') {
    P.way = null;
    come(c, GANGS.includes(+b) ? +b : 1 + Math.floor(rnd(P) * 3));
    return `${who(P.way.o)} is on the way.`;
  }
  if (a === 'tell') {
    const d = P.dl.find((q) => KINDS[q.k].soft);
    if (d) tell(c, d, 1);
    return d ? 'Look at your texts.' : 'Make a deal first.';
  }
  if (a === 'mole') {
    P.md = 0;
    P.mo = { b: 5 + Math.floor(rnd(P) * 3), g: 2 };
    P.md = 1;
    P.lo = P.lo.filter((q) => !/^mole/.test(q));
    later(c, 'mole1', {}, 0, 5);
    soon();
    return 'Somebody is talking.';
  }
  if (a === 'day') {
    // a day goes by, for the town too
    const ms = D * 1000;
    shift(P, -ms);
    for (const k of ['t', 'b']) if (P[k] > 0) P[k] -= ms;
    P.c = null;
    P.dy = [0, 0];
    if (s.L) s.L.at -= ms;
    return 'A day went by.';
  }
  return '';
}

function shift(P, ms) {
  // everything that is running moves by this much. How long ago something happened stays as it was
  for (const d of P.dl) for (const k of ['at', 'to', 'bk', 'tl', 'nx', 'td']) if (d[k] > 0) d[k] += ms;
  for (const k of ['rat', 'bad', 'sh', 'po', 'op', 'en', 'rdy', 'ex', 'nj']) if (P[k] > 0) P[k] += ms;
  for (const k in P.hp) if (P.hp[k] > 0) P.hp[k] += ms;
  for (const q of [P.ev, P.way, P.qc, P.j, P.of, P.bt, P.dr, P.pr, P.jd, P.ly, P.ask]) if (q) for (const k of ['at', 'to', 'z']) if (q[k] > 0) q[k] += ms;
  for (const L of [P.fx, P.bd, P.q]) for (const q of L) for (const k of ['at', 'to']) if (q[k] > 0) q[k] += ms;
  for (const w of P.w) if (w.z) w.z += ms;
}
export function wake(s, ms, now) {
  // you were away for this long (away.js) and everybody waited: deals, tags, jobs and whoever was ringing pick up where they were
  const P = ensure(s, now);
  if (!P) return;
  shift(P, ms);
  if (P.c) for (const k of ['at', 'un']) P.c[k] += ms;
  if (P.ev && P.ev.k === 'game') P.ev = null; // the NHL waits for nobody
  P.way = null; // and whoever was on his way over has gone home
  P.t = now;
}

// ---------- the town listens: who may move in on you, who fights whom, what the streets pay ----------
LL.hook.may = (s, g, at) => mayRaid(s, g, at);
LL.hook.want = (s, g) => (s.P && s.P.w ? clamp(1 - num(s.P.w[g] && s.P.w[g].l) / 70, 0.25, 2.6) : 1);
LL.hook.feud = (s, a, b) => {
  const P = s.P;
  if (!P || !P.r) return 1;
  const v = bond(P, a, b);
  return v >= 60 ? 0 : v < 0 ? 1 - v / 40 : 1 - v / 90;
};
LL.hook.pay = (s, at) => {
  const e = s.P && s.P.ev;
  if (!e || !(e.at <= at && e.to > at)) return 1;
  return { oil: 1.5, layoff: 0.8, border: 1.3, ex: 1.2 }[e.k] || 1;
};
watch.all = { CALLS, DEALS, JOBS, EVENTS, KINDS }; // the test scripts look in here

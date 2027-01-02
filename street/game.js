// Postal Code Wars on your street: screens, taps and saving.
import { calmFor, cam, cooking, fall, hands, hold, flyTo, groundAt, hooks, inHand, inside, redraw, restless, setMood, sharp, sink, speed, tame, where, world, THREE, scene, uni } from './map.js';
import { frame as grid } from './sky.js';
import { lite } from './look.js';
import * as W from './weather.js';
import * as SND from './sound.js';
import * as R from './rules.js';
import { job, mini, reachStrip, whoCard } from './units-ui.js';
import * as D from './base.js';
import * as F from './foes.js';
import * as PN from './planner.js';
import { I } from './icons.js';
import * as LL from './lloyd.js';
import * as LU from './lloyd-ui.js';
import * as C from './compound.js';
import * as PL from './plot.js';
import * as PH from './phone.js';
import * as BD from './boards.js';
import * as RU from './raid-ui.js';
import * as ST from './start.js';
import * as BU from './buddy.js';
import * as GD from './guide.js';
import * as AW from './away.js';
import * as HK from './hockey.js';
import * as CV from './convoy.js';
import * as SC from './savecode.js';
import * as RP from './places.js';
import * as AU from './aurora.js';
import * as AF from './after.js';
import * as MP from './maps.js';
import { TRAILER } from './convoy-art.js';
import { BAD, TOWN, TOWNS, VISIT, book, id, keep } from './towns.js';
import { closeDesk, desk, draw as drawDesk, wait, fill, openDesk, pc, reachOf } from './desk.js';
const $ = (id) => document.getElementById(id),
  KEY = TOWN.save,
  esc = (t) => String(t).replace(/[<>&]/g, ''),
  CASH = new Intl.NumberFormat('en-CA'),
  n0 = (v) => CASH.format(Math.floor(v));
const ui = $('ui'),
  sheet = $('sheet'),
  hint = $('hint');
let s,
  city = null, // the map of a big city, kept in squares (city.js)
  away = null, // your real game, while you look at a street in a far part of the city to move to
  own = null, // your real game, while the Fixer shows you round on a copy (school)
  gone = false, // another save is taking over (savecode.js), so this one is not written any more
  visit = null, // the street of a buddy whose link you opened (buddy.js). Your own game is not loaded then, and nothing is saved
  sel = null,
  placing = null,
  raid = null,
  wsel = null, // wall pieces you tapped: { i: the one, m: how many of its neighbours too }
  seen = '',
  drawnKey = '';
const phone = () => {
  const p = innerWidth < 700 && !RU.flat(); // held sideways, even a small one has the width for the other layout
  document.body.classList.toggle('ph', p);
  return p;
};
let turn = 0;
const spin = () => {
  // one drawing loop, however many fights you go through without coming home
  cancelAnimationFrame(turn);
  turn = requestAnimationFrame(loop);
};
const TAB = Math.random().toString(36).slice(2),
  first = () => {
    // the page you opened last is the one that counts, the way Clash throws the other phone out
    try {
      localStorage.setItem(KEY + '.tab', TAB);
    } catch {
      /* private: nothing is kept anyway */
    }
  },
  twice = () => {
    try {
      const t = localStorage.getItem(KEY + '.tab');
      return !!t && t !== TAB;
    } catch {
      return false;
    }
  },
  dup = () => sheet.hidden && twice(), // closed it somehow: it comes back
  second = () => {
    // the game is open in another tab too: this one stops writing, or it would put an old game over the new one
    gone = true;
    card('Open in another tab', '<p>Your game is open in another tab or window, and that one is up to date. This one has stopped, so nothing gets lost.</p><button class="go big" data-a=here>Play here instead</button>', 'two');
    sheet.querySelector('.x').dataset.a = 'here';
  };
const save = () => {
  if (away || visit || own || gone) return; // nothing is settled yet, or this is not your street
  if (twice()) return second();
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    const d = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(KEY + '.day') !== d) {
      localStorage.setItem(KEY + '.bak', JSON.stringify(s));
      localStorage.setItem(KEY + '.day', d);
    }
  } catch {
    /* full or private */
  }
  if (!raid && s.home >= 0 && s.b.some((b) => b.k === 'hq' && b.l)) {
    const P = my().P;
    BU.note(mine(), P, Math.min(s.w.n, C.allowed(s)), street(s.home), city ? city.mid : undefined); // the same street, ready to go into a link
  }
};
const read = (k) => {
  try {
    const q = JSON.parse(localStorage.getItem(k));
    if (!q || q.v !== 1 || !Array.isArray(q.b) || !q.crew) return null;
    const f = R.fresh(Date.now()); // a save with something missing is put right, never left standing at the door
    f.id = 1 + Math.max(0, ...q.b.map((b) => (b && b.id) || 0));
    for (const w in f) if (q[w] === undefined || q[w] === null || Array.isArray(q[w]) !== Array.isArray(f[w])) q[w] = f[w];
    q.b = q.b.filter((b) => b && R.B[b.k]);
    return q;
  } catch {
    return null;
  }
};
let tt = 0;
const toast = (t) => {
  const e = $('toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => e.classList.remove('on'), 2600);
};
const time = (sec) => {
  sec = Math.max(0, Math.ceil(sec));
  const d = Math.floor(sec / 86400),
    h = Math.floor(sec / 3600) % 24,
    m = Math.floor(sec / 60) % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m}m ${sec % 60}s` : `${sec}s`;
};
const tile = (i) => world.turf.tiles[i],
  raw = (i) => (tile(i).st || []).filter((q) => !/Ray Nelson/.test(q)),
  street = (i) => {
    // no two streets near you share a name
    if (visit) return raw(i)[0] || tile(i).name;
    if (LL.street(s, i)) return LL.street(s, i);
    if (names.has(i)) return names.get(i);
    if (s.home < 0) return raw(i)[0] || tile(i).name;
    const used = new Set();
    for (const j of [s.home, ...rivals().map((q) => q.i)]) {
      const n = raw(j).find((q) => !used.has(q)) || tile(j).name;
      used.add(n);
      names.set(j, n);
    }
    return names.get(i) || raw(i)[0] || tile(i).name;
  },
  names = new Map();
const coin = (w, n) => `<em>${I[w]}${n ? n0(n) : 'Free'}</em>`;
function rivals() {
  // the streets you can go for, from the town: your front line first (lloyd.js)
  return LL.ensure(s, Date.now()) ? LL.near(s) : [];
}
const TESTING = true; // Sawyer, Dec 31: nothing may stand between them and a test. Off only when they say testing is over
const ready = (l) => {
  if (s.test && (!s.own || !Object.values(s.crew).some(Boolean))) {
    s.own = 0;
    s.crew = R.fullCrew(l);
  }
};
const open = () =>
  rivals()
    .filter((q) => q.def || !s.took.includes(q.i))
    .slice(0, s.test ? 18 : 4); // the ones you can raid now

function paint(force) {
  // what stands on the map
  if (s.home < 0 || raid) return;
  const now = Date.now(),
    L = s.b.map((b) => ({
      i: s.home,
      o: 0,
      k: b.k,
      l: desk && desk.b === b ? desk.l : b.l,
      lot: b.lot,
      up:
        desk && desk.b === b
          ? null
          : b.end
            ? (Math.min(3, Math.floor((4 * (now - b.from)) / Math.max(1, b.end - b.from))) + 0.5) / 4
            : null,
    }));
  const w = my(),
    W = [{ id: 'me', o: 0, P: w.P }],
    A = open().filter((q) => D.sure(q.i)), // in a city the far ones only once that part of it is in
    t = performance.now(),
    Q = A.filter((q) => F.known(q) || (PN.off && performance.now() - t < 25 && F.foe(q))); // and when their walls are planned (planner.js)
  for (const q of Q) {
    for (const b of F.foe(q).S) if (!R.TRAP[b.k]) L.push({ i: q.i, o: q.o, k: b.k === 'hid' ? 'empty' : b.k, l: b.l, lot: b.lot, up: null }); // what is hidden stays hidden
  }
  W.push(...Q.map((q) => ({ id: `f${q.i}`, o: q.o, P: F.foe(q).W })));
  const again = () => (soon ||= setTimeout(() => ((soon = 0), paint()), 120)),
    D2 = (q) => Math.hypot(D.spot(q.i).x - cam.x, D.spot(q.i).y - cam.y);
  if (Q.length < A.length) {
    if (PN.off) again();
    else for (const q of A.filter((q) => !Q.includes(q)).sort((a, b) => D2(a) - D2(b)).slice(0, 2)) PN.plan(q.i, q.l, q.x).then(again); // the closest first
  }
  D.show(L, null, W);
  LU.paint(s);
  BD.show(PL.boards(s), [s.home, ...Q.map((q) => q.i)]);
  lights(w);
  plates(now);
}
let soon = 0;
// ---------- walls and bonus lots: worked out by compound.js, remembered here ----------
const bon = F.bonus,
  placed = F.placed,
  foe = F.foe;
let mw = { key: '', P: [], room: {} };
function my() {
  // your own walls. They follow your buildings, and every piece keeps its level
  for (const b of s.b) {
    const o = bon(s.home)[b.lot];
    if (C.fits(o, b.k)) b.bo = o;
    else delete b.bo;
  }
  const n = Math.min(s.w.n, C.allowed(s)),
    key = JSON.stringify([s.home, s.at, n, ...s.b.map((b) => [b.id, b.k, b.lot])]);
  if (mw.key !== key || mw.s !== s.w) {
    const L = placed(s.home, s.b),
      l = C.layout(L, n, D.around(L), D.onRoad);
    mw = { key, s: s.w, P: C.keep(s, l.P), room: Object.fromEntries(L.map((b, i) => [b.id, l.room[i] || 0])) };
    wsel = null;
  }
  return mw;
}
const picks = () => {
  // the pieces your choice covers
  const { P } = mw,
    p = wsel && P[wsel.i];
  if (!p) return [];
  const I = P.map((_, i) => i);
  return wsel.m === 'one'
    ? [wsel.i]
    : wsel.m === 'side'
      ? I.filter((i) => P[i].e === p.e)
      : wsel.m === 'outer'
        ? I.filter((i) => P[i].o === 1)
        : wsel.m === 'rooms'
          ? I.filter((i) => P[i].o !== 1)
          : I;
};
function lights(w) {
  // free lots glow while you place something, bonus lots in gold; the wall pieces you picked glow too
  const T = placing && GD.spots();
  if (T)
    D.glow(
      T.map(({ n, gold }) => {
        const r = D.lots(s.home)[n];
        return { r: { x: r.x, y: r.y, a: r.a, w: r.w, d: r.d }, c: gold ? [255, 205, 60] : [130, 235, 90] };
      }),
    );
  else if (placing) {
    const u = new Set(s.b.filter((b) => b !== placing.b).map((b) => b.lot)),
      O = bon(s.home),
      k = placing.b ? placing.b.k : placing.k;
    D.glow(
      D.lots(s.home)
        .map((r, n) => ({ r: { x: r.x, y: r.y, a: r.a, w: r.w, d: r.d }, n }))
        .filter((q) => !u.has(q.n))
        .map((q) => ({ r: q.r, c: C.fits(O[q.n], k) ? [255, 205, 60] : [130, 235, 90] })),
    );
  } else D.glow(wsel && !desk ? picks().map((i) => ({ r: w.P[i], c: [255, 230, 90], out: 1.6 })) : []);
}
const gain = (o) => `+${o.v}%`,
  BI = { oil: 'oil', corner: 'road', border: 'cash', rail: 'rail', hut: 'hut', hill: 'hill' },
  WHAT = { shop: 'cash', pump: 'oil', vault: 'room for cash', tank: 'room for oil' };
const place = (b) => {
  // where a building stands, for its screen
  const r = my().room[b.id],
    o = bon(s.home)[b.lot],
    f = C.fits(o, b.k),
    B = o && C.BONUS[o.t];
  return `<div class=where>${mw.P.length ? `<span class="${r > 0 ? 'in' : r < 0 ? 'ring' : 'out'}">${I.fence}${r > 0 ? 'Behind your walls' : r < 0 ? 'Far out, with its own small wall' : 'Outside your walls, easy to hit'}</span>` : ''}${
    o
      ? `<span class="${f ? 'bo' : 'no'}">${I[BI[o.t]]}<b>${B.name}</b> ${
          f
            ? `${gain(o)} ${WHAT[b.k] || 'range'}`
            : `No use to this building. Good for a ${B.for
                .slice(0, 2)
                .map((k) => R.NAME[k].toLowerCase())
                .join(' or ')}.`
        }</span>`
      : ''
  }</div>`;
};
function plates(now) {
  if (desk) {
    D.setPlates([]);
    return;
  }
  const T = placing && GD.spots();
  if (T) {
    // somebody new gets one or two places to choose from, not the whole block. Two that are close together keep their words apart: one above, one below
    const low = T.some((o) => o.gold) && Math.min(...T.map(({ n }) => D.place(s.home, n).y));
    D.setPlates(
      T.map(({ n, gold }, i) => {
        const q = D.place(s.home, n);
        return {
          x: q.x,
          y: q.y,
          h: 0,
          far: 9000,
          cls: q.y === low ? 'mk lo' : 'mk',
          html: gold
            ? `<div class="bon t fit" style="--c:${C.BONUS[gold.t].col}">${I[BI[gold.t]]}<b>${gain(gold)}</b><small>${C.BONUS[gold.t].name}</small></div><div class=ping></div>`
            : `<div class=t>${i ? '' : T.some((o) => o.gold) ? 'Close to home' : 'Tap here'}</div><div class="ping ok"></div>`,
          on: () => put(n),
        };
      }),
    );
    return;
  }
  if (placing && R.TRAP[placing.k || placing.b.k]) {
    const used = s.b.filter((b) => b !== placing.b).map((b) => b.lot);
    D.setPlates(
      R.trapSpots(D.lots(s.home), used)
        .map((n) => ({ n, q: D.place(s.home, n) }))
        .map(({ q, n }) => ({ x: q.x, y: q.y, html: '<div class="spotb t">+</div>', on: () => put(n) })),
    );
    return;
  }
  if (placing) {
    const used = new Map(s.b.filter((b) => b !== placing.b).map((b) => [b.lot, b])),
      O = bon(s.home),
      k = placing.b ? placing.b.k : placing.k;
    D.setPlates(
      D.lots(s.home)
        .map((q, n) => ({ q, n, o: O[n], f: C.fits(O[n], k) }))
        .filter(({ n }) => (placing.b ? n !== placing.b.lot : !used.has(n)))
        .sort((a, b) => !!a.f - !!b.f)
        .map(({ q, n, o, f }) => ({
          x: q.x,
          y: q.y - 6,
          cls: o ? 'bo' : '',
          html: o
            ? `<div class="bon t ${f ? 'fit' : ''}" style="--c:${C.BONUS[o.t].col}">${I[BI[o.t]]}<b>${gain(o)}</b><small>${C.BONUS[o.t].name}</small></div>`
            : used.has(n)
              ? `<div class="spotb sw t">${I.mv}</div>`
              : '<div class="spotb t">+</div>',
          on: () => put(n),
        })),
    );
    return;
  }
  const L = [];
  for (const b of s.b) {
    const q = D.place(s.home, b.lot);
    if (!q) continue;
    if (b.end)
      L.push({
        x: q.x,
        y: q.y,
        h: 42,
        cls: 't',
        html: `${time((b.end - now) / 1000)}<div class=time><i style="width:${Math.round((100 * (now - b.from)) / (b.end - b.from))}%"></i></div>`,
      });
    else if (b.got >= 20)
      L.push({ x: q.x, y: q.y, h: 34, html: `<div class=bub>${I[b.k === 'shop' ? 'cash' : 'oil']}</div>`, on: () => take(b) });
  }
  const h = D.spot(s.home);
  L.push({
    ...h,
    h: 70,
    far: 9000,
    cls: cam.d > 1000 ? '' : 'gone',
    html: cam.d > 1000 ? `<div class="sign t" style="--c:#d98a10">Your street<small>${esc(street(s.home))}</small></div>` : '',
  });
  if (GD.houseUp()) {
    const b = s.b.find((b) => b.k === 'hq');
    L.push({
      ...D.place(s.home, b.lot),
      h: 0,
      far: 9000,
      cls: 'mk',
      html: '<div class=t>Your house</div><div class=ping></div>',
      on: () => {
        sel = b;
        SND.ui('tap');
        refresh();
      },
    });
  }
  const c = road();
  if (c)
    L.push({
      x: c.at[0],
      y: c.at[1],
      h: 14,
      far: 9000,
      html: `<div class="sign t cvs" style="--c:${D.COL[c.o]}">${I.truck}<span>Convoy<small>${R.BOSS[c.o - 1]}, 3 trucks</small></span></div>`,
      on: () => ambush(c),
    });
  for (const q of open().slice(0, 4))
    L.push({
      ...D.spot(q.i),
      h: 70,
      far: 9000,
      html: `<div class="sign t" style="--c:${D.COL[q.o]}">${R.BOSS[q.o - 1]}, level ${q.l}<small>${esc(street(q.i))}</small></div>`,
      on: () => scout(q),
    });
  D.setPlates(L);
}
function take(b) {
  const g = R.collect(s, b);
  SND.ui(g ? 'coin' : 'no');
  toast(g ? `+${n0(g)} ${b.k === 'shop' ? 'cash' : 'oil'}` : `Full. Build or upgrade your ${b.k === 'shop' ? 'cash vault' : 'oil tank'}.`);
  save();
  refresh();
}
function put(lot) {
  const p = placing;
  if (p.b) {
    const o = s.b.find((b) => b.lot === lot);
    if (o) o.lot = p.b.lot; // trade places
    p.b.lot = lot;
    sel = p.b;
  } else {
    const w = R.why(s, p.k);
    SND.ui(w ? 'no' : 'buy');
    if (w) toast(w);
    else sel = R.build(s, p.k, lot, Date.now());
  }
  placing = null;
  if (GD.on()) {
    // the Fixer does the talking, and nobody has to wait for the builders
    if (sel && sel.end) {
      sel.end = Date.now();
      R.tick(s, Date.now());
    }
    sel = null;
    save();
    refresh();
    home();
    GD.built();
    return;
  }
  if (sel) {
    const w = my(),
      r = w.room[sel.id],
      o = sel.bo;
    toast(
      `${o ? `${C.BONUS[o.t].name}: ${gain(o)} ${WHAT[sel.k] || 'range'}. ` : ''}${!w.P.length ? (o ? '' : 'Done.') : r > 0 ? 'It is behind your walls.' : r < 0 ? 'It has its own small wall out there.' : 'It is outside your walls, so guard it.'}`,
    );
  }
  save();
  refresh();
}
function raise() {
  // put up every piece your house allows. Level 1 is free, as in Clash
  const n = C.allowed(s) - s.w.n;
  if (n > 0) s.w.n += n;
  toast(n > 0 ? `${n} pieces up. They always go around your house and guns first.` : 'All your pieces are up.');
}
const frame = (i, L, lo, hi) => {
  const P = L.map((b) => (b.lot === undefined ? b : D.place(i, b.lot))).filter(Boolean);
  if (!P.length) return flyTo({ ...D.spot(i), d: hi });
  const x = P.map((q) => q.x),
    y = P.map((q) => q.y),
    a = Math.min(...x),
    b = Math.max(...x),
    c = Math.min(...y),
    d = Math.max(...y);
  flyTo({
    x: (a + b) / 2,
    y: (c + d) / 2 - 8,
    d: Math.max(
      lo,
      Math.min(hi, phone() ? Math.max((b - a + 40) * 2.35, (d - c + 40) * 1.9) : Math.max((b - a + 40) * 1.15, (d - c + 50) * 1.75)),
    ),
  });
};
const towers = (i, d) => {
  // in a city the high-rises on a block get out of your way while you are close (map.js, sink)
  const L = TOWN.city && i >= 0 ? D.lots(i) : [];
  if (!L.length) return sink();
  const x = L.map((q) => q.x),
    y = L.map((q) => q.y),
    a = (Math.min(...x) + Math.max(...x)) / 2,
    b = (Math.min(...y) + Math.max(...y)) / 2;
  sink(a, b, Math.max(70, Math.min(210, Math.max(...L.map((q) => Math.hypot(q.x - a, q.y - b))))), d);
};
const stage = (i, L, lo, told) => {
  // the whole street above your squad cards, with room in front of it to send people in
  if (RU.flat()) {
    // and between the two rows of a phone held sideways: the white line, and a strip of street in front of it
    const Z = raid.h ? L.map((b) => (b.lot === undefined ? b : D.place(i, b.lot))).filter(Boolean) : raid.r.zone.map(([x, y]) => ({ x, y }));
    return fit([...Z.map((q) => ({ x: q.x - 14, y: q.y - 24 })), ...Z.map((q) => ({ x: q.x + 14, y: q.y - 6 }))], told ? 132 : 66, innerHeight - 84, lo * 0.8, 660); // told = somebody explains it in a box at the top
  }
  frame(i, L, lo, phone() ? 900 : 760);
  const v = window.pcw.goal;
  v.y -= v.d * (phone() ? 0.1 : 0.07);
};
const fit = (...a) => flyTo(shot(...a)),
  shot = (P, top, low, lo, hi, mid) => {
  // the camera that puts all of these places between two rows of the screen, clear of whatever lies over the map. It looks down at 45 degrees (map.js, place)
  const x = P.map((q) => q.x),
    y = P.map((q) => q.y),
    a = Math.min(...x),
    b = Math.max(...x),
    c = Math.min(...y),
    d = Math.max(...y),
    t = Math.tan((window.pcw.camera.fov * Math.PI) / 360),
    row = (px) => {
      const n = (1 - (2 * px) / innerHeight) * t; // how far north of the middle that row is, for every metre the camera is away
      return n / (Math.SQRT1_2 * (1 - n));
    },
    u = row(top),
    v = row(low),
    wide = (1 - 120 / innerWidth) * t * (innerWidth / innerHeight) * (1 + v * Math.SQRT1_2),
    far = Math.max(lo, Math.min(hi, Math.max((d - c) / (u - v), (b - a) / 2 / wide)));
  // mid: right in the middle of those rows when there is room to spare (things further off are drawn smaller, so the middle of the ground is not the middle of the screen)
  const y0 = mid ? Math.max(d - u * far, Math.min(c - v * far, (c + d) / 2 - row((top + low) / 2) * far)) : (c + d - (u + v) * far) / 2;
  return { x: (a + b) / 2, y: y0, d: far };
};
const home = () => {
    towers(s.home);
    if (GD.on() && RU.flat()) return fit(s.b.map((b) => D.place(s.home, b.lot)).filter(Boolean), innerWidth > 760 ? 218 : 226, innerHeight - 54, 240, 620); // his box hangs over the top half of a phone held sideways
    frame(s.home, s.b, phone() ? 330 : 240, 620);
    try {
      const { x, y, d } = window.pcw.goal;
      localStorage.setItem(`pcw-eye-${id}`, JSON.stringify([x, y, d].map(Math.round))); // the next time the map starts here (map.js)
    } catch {
      /* private window */
    }
  },
  survey = () => {
    // step back far enough to see every bonus lot while you place something
    const T = GD.spots();
    if (T) {
      const flat = !phone() && innerHeight < 520, // a phone on its side: little room under his box
        L = T.map(({ n }) => ({ lot: n })),
        P = (flat ? [s.b[0], ...L] : [...s.b, ...L]).map((b) => D.place(s.home, b.lot)).filter(Boolean);
      return fit(P, phone() ? 304 : flat ? (innerWidth > 760 ? 160 : 214) : 240, innerHeight - (phone() ? 150 : flat ? 116 : 142), phone() ? 330 : 240, phone() ? 1050 : flat ? 520 : 660);
    }
    frame(s.home, [...s.b, ...Object.keys(bon(s.home)).map((lot) => ({ lot }))], phone() ? 420 : 300, phone() ? 1050 : 660);
    if (phone()) window.pcw.goal.y += 14;
  };

function next() {
  // one thing to do, always
  if (GD.at()) return ''; // the Fixer has it
  if (s.off && !placing) return AW.hint(s);
  if (s.test && !placing)
    return (s.log || []).length
      ? ''
      : 'Your crew is ready. Tap Battle to attack, or Build to put up anything. It is all free while you test.';
  const have = (k) => s.b.some((b) => b.k === k),
    ready = R.used(s) - s.q.length > 0;
  if (placing && R.TRAP[placing.k || placing.b.k])
    return 'Tap a green spot. Put it where raiders will bunch up, like in front of a gun or your house.';
  if (placing)
    return `${placing.b ? 'Tap a spot to move it there.' : `Tap a spot for your ${R.NAME[placing.k].toLowerCase()}.`} Gold ones pay more but are harder to guard.`;
  for (const [k, t] of [
    ['shop', 'Tap Build and put up a corner store. It makes cash, even while you are away.'],
    ['pump', 'Now a pumpjack. It makes oil, which pays for crew and buildings.'],
    ['yard', 'Set up a camp, so your crew has somewhere to stay.'],
    ['barracks', 'Build an armoury. That is where neighbours sign up and get their gear.'],
    ['cannon', 'Build a cannon to guard your street.'],
  ])
    if (!have(k)) return t;
  if (!s.took.length) {
    if (!ready && !s.q.length) return 'Tap Battle, then Edit army, and fill your camp. Fighters are free.';
    if (ready) return 'Tap Battle and attack the easiest street next door.';
  }
  if (s.took.length && !(s.shield > Date.now()) && !s.hits)
    return 'You hold a second street now, so rivals will hit back while you are away. Upgrade your cannon.';
  if (R.hq(s) < 2) return 'Tap your house and upgrade it. That opens more buildings and your first walls.';
  if (s.w.n < C.allowed(s)) return 'You have wall pieces waiting, and they are free. Tap Build and pick Walls.';
  return goal();
}
function goal() {
  // the first hour or so: what to save for next, the camp first and then the house. It comes back when you get closer to it, never while it is being built
  const h = s.b.find((b) => b.k === 'hq'),
    y = s.b.find((b) => b.k === 'yard');
  if (!h || !y || h.l > 2 || h.end) return '';
  const camp = y.l < h.l,
    b = camp ? y : h,
    r = R.row(b.k, b.l + 1),
    w = R.B[b.k].pay,
    say = camp ? 'a bigger camp, so more squads fight for you' : `your house at level ${h.l + 1}, for new guns and a second camp`;
  if (b.end) return '';
  if (r[0] > R.cap(s, w)) return `Next up: ${say}. Your ${w === 'cash' ? 'vault is' : 'tank is'} too small to save for it, so upgrade that first.`;
  const left = Math.ceil((r[0] - s[w]) / 500) * 500;
  if (left > 0) return `Next up: ${say}. About ${n0(left)} more ${w} to go.`;
  return R.builders(s) < 1 ? '' : `You can pay for ${say}. Tap your ${camp ? 'camp' : 'house'}.`;
}
const mine = () => (
  my(),
  placed(
    s.home,
    s.b.filter((b) => b.l),
  )
);
function attacked(now) {
  // you were gone: see who came by
  if (s.test || s.home < 0 || raid || !s.t || GD.on()) return;
  const L = R.away(s, s.t, now);
  if (!L.length) return;
  R.tick(s, now);
  const N = [];
  for (const at of L) {
    const w = open().filter((q) => PL.mayRaid(s, q.o, at)); // a truce holds while you sleep
    if (!w.length) break;
    const [h, L] = come(w[(s.hitn || 0) % Math.min(3, w.length)], at);
    N.push(h);
    PH.news(L);
  }
  save();
  if (N.length) report(N[N.length - 1], N.length);
}
const luck = (M) => ({ dark: M.dark, blind: M.blind, share: M.guards, late: M.late, boss: M.boss, ally: M.ally && M.ally.o ? M.ally : null }); // what your deals and quarrels do to a fight on your street
function come(q, at, lv = 0) {
  // one attack on your street while you are not looking
  const M = PL.mods(s, { i: s.home, o: 0, l: R.hq(s), by: q.o }, at),
    h = R.hitBy(s, q, mine(), at, (s.hitn || 0) + s.home, lv, mw.P, luck(M));
  h.M = { taunts: M.taunts };
  return [h, PL.hit(s, h, at)];
}
function defend(q, now, lv = 0) {
  // they are at the gate and you are there to do something about it
  const M = PL.mods(s, { i: s.home, o: 0, l: R.hq(s), by: q.o }, now),
    list = mine(),
    w = air(),
    h = R.onYou(s, q, list, now, (s.hitn || 0) + s.home, lv, mw.P, { ...luck(M), live: 1, pow: R.powers(R.hq(s), s.test), air: w && w.a });
  h.M = { taunts: M.taunts };
  replay(h, { M, list, say: w && w.say });
}
let gate = 0;
function atGate(now) {
  // a gang that said it was coming is here. You watch your street take it, as soon as you are back on it
  const w = PL.wants(s, now);
  if (!w || w.secs > 0) return void (gate = 0);
  gate ||= now;
  if (raid || placing || desk || !sheet.hidden || PH.isOn() || LU.isOn() || MP.isOn() || !s.b.some((b) => b.l)) {
    if (now - gate < 45e3) return;
    const [h, L] = come(whose(w.o), now); // you kept them waiting
    PH.news(L);
    save();
    if (!raid && !PH.isOn() && !desk && !placing) report(h);
    return;
  }
  save();
  defend(whose(w.o), now);
}
const whose = (o) => open().find((q) => q.o === o) || rivals().find((q) => q.o === o) || { i: s.home, o };
// ---------- what people shout across the street during a fight: one face and one line, gone after a few seconds ----------
const yells = [];
let yelling = 0;
function yell(o, text, ms = 3600) {
  if (text) yells.push([o, text, ms]);
  if (yelling || !yells.length) return;
  const e = $('yell'),
    [who, say, t] = yells.shift();
  e.innerHTML = `<img src="${PH.faceOf(who, who > 3 ? 'calm' : 'mad')}" alt=""><p>${esc(say)}</p>`;
  e.style.setProperty('--c', ['#ffb21a', ...R.AI, '#2fb9a4', '#ff8a3c', '#4fae4a', '#f2c230'][who]);
  e.hidden = false;
  yelling = setTimeout(
    () => {
      e.hidden = true;
      yelling = setTimeout(() => ((yelling = 0), yell()), 250);
    },
    Math.max(t, 1400 + say.length * 55),
  );
}
function quiet() {
  yells.length = 0;
  clearTimeout(yelling);
  yelling = 0;
  $('yell').hidden = true;
}
const taunt = (at) => {
  const M = raid && raid.M;
  if (!M || (raid.said ||= {})[at]) return;
  raid.said[at] = 1;
  for (const q of M.taunts || []) if (q.at === at) yell(q.o, q.text);
};
const starsOf = (n) => `<div class=stars>${[1, 2, 3].map((k) => (k <= n ? '<b>★</b>' : '★')).join('')}</div>`,
  crewOf = (h) =>
    Object.keys(h.crew)
      .filter((k) => h.crew[k] && k !== 'boss')
      .map((k) => `${h.crew[k]} ${R.NAMES[k][h.gear]}`)
      .join(', ');
const troops = (C, l) =>
  Object.keys(C)
    .filter((k) => C[k] && k !== 'boss')
    .map((k) => `<div class=por>${pc('@' + k, l)}<b class=t>x${C[k]}</b></div>`)
    .join('');
const spoils = (c, o) => `<div class=spoil><span>${I.cash}<b class=t>${n0(c)}</b></span><span>${I.oil}<b class=t>${n0(o)}</b></span></div>`,
  ago = (t) => time((Date.now() - t) / 1000).split(' ')[0];
function row(h, n) {
  const w = open().find((q) => q.i === h.i);
  return `<div class=lg><div class=lt><b class=t>${R.BOSS[h.o - 1]}, level ${h.l}</b><small>${h.stars ? 'broke in' : 'was held off'} ${ago(h.at)} ago</small></div>${spoils(-h.cash || 0, -h.oil || 0)}<div class=pors>${troops(h.crew, h.gear)}</div><div class="ls ${h.stars ? 'bad' : 'good'}"><b>${h.pct}%</b>${starsOf(h.stars)}</div><div class=lb>${h.e === 5 ? `<button class=go data-a=replay data-n=${n}>Replay</button>` : ''}${w ? `<button class="go red" data-a=scout data-i=${h.i}>Revenge</button>` : ''}</div></div>`;
}
function report(h, n = 1) {
  const left = s.shield - Date.now();
  sel = null;
  card(
    n > 1 ? 'You were raided twice' : h.live ? (h.stars ? 'They got in' : 'You held them off') : 'You were raided',
    `<p>${h.live ? (h.stars ? `${R.BOSS[h.o - 1]} got ${['one star', 'two stars', 'all three stars'][h.stars - 1]}.` : `${R.BOSS[h.o - 1]} went home with nothing to brag about.`) : (woke && h.at >= woke ? `Your away time ran out on ${AW.until(woke)}. Then ${R.BOSS[h.o - 1]} came for your street.` : `While you were out, ${R.BOSS[h.o - 1]} came for your street.`)} Everything is standing again.</p>${row(h, s.hits.indexOf(h))}${left > 0 ? `<p class=sh>${I.sh}<b>Shield on.</b> Nobody can hit you for ${time(left / 1000)}.</p>` : ''}<button class="go big" data-a=close>Okay</button>`,
  );
}
function replay(h, live) {
  // your own street under attack: again, or for real (live = what game.js needs to settle it afterwards)
  shut();
  D.reach([]);
  sel = null;
  D.setPlates([]);
  raid = { q: { i: s.home, o: 0 }, h, live, tut: live && live.tut, head: live && live.head, list: h.list, W: h.walls || [], r: R.defence(h.list, h), M: live ? live.M : h.M, went: 1, acc: 0, last: 0, done: false, speed: 1 };
  ui.hidden = hint.hidden = true;
  seen = '';
  if (live && live.tut) frame(s.home, [...h.list, h.drops[0]], phone() ? 215 : 170, 480); // nothing to do but watch: up close
  else stage(s.home, h.drops.length ? [...h.list, h.drops[0]] : h.list, 300);
  D.open(raid.r);
  quiet();
  taunt('start');
  redrawBase();
  RU.open(raid);
  step2back();
  if (live && !live.tut) RU.news('They are almost here. Tap a squad, then tap where it should stand.', 'tip', 5200, 2);
  spin();
}
function refresh() {
  if (!s || raid) return;
  if (visit) return void phone();
  if (ST.isOn()) return void (phone(), hud()); // nothing else goes on while you pick your block
  if (window.pcwNew && !placing && !desk && sheet.hidden && !own && !MP.isOn()) {
    window.pcwNew = false;
    save();
    location.reload();
    return;
  }
  phone();
  const u = desk && desk.b.end;
  if (s.off && Date.now() >= s.off.to) wake();
  const gone = !!s.off; // away: the town waits for you
  uni.tv.value = HK.on(Date.now()) ? 1 : 0; // on a hockey night the TVs flicker in the windows
  if (!desk && !gone) attacked(Date.now());
  const busy = s.b.filter((b) => b.end).length;
  R.tick(s, Date.now());
  if (s.b.filter((b) => b.end).length < busy) SND.ui('build');
  const T = GD.on() || gone;
  if (!T) LL.tick(s, Date.now());
  PL.ensure(s, Date.now());
  if (!T && !GD.at()) PH.news(PL.tick(s, Date.now()));
  else s.P.t = Date.now(); // nobody else calls or comes round while he is on the line
  if (!T) atGate(Date.now());
  if (raid) return;
  const c = road();
  if (c && s.cv.said !== c.n) {
    s.cv.said = c.n;
    if (!c.n || !s.test) PH.news(PL.rolling(s, c.o, Date.now())); // while testing there is always another one, so he only says it once
  }
  PH.ring(T ? null : s);
  PH.draw();
  if (!T) RP.tick(s, Date.now());
  if (LU.isOn()) {
    LU.draw();
    return;
  }
  if (desk) {
    if (u && !desk.b.end) desk.l = desk.b.l;
    if (u) {
      const e = desk.b.end && document.querySelector('#desk .dnow');
      if (e) wait(e, desk.b);
      else drawDesk();
    }
  }
  paint();
  hud();
  if (!desk) ring1();
  GD.tick();
}
let woke = 0; // when your away time ran out, if that was a while ago
function wake() {
  // you are back from being away, early or on time
  const w = AW.back(s, Date.now());
  save();
  if (!w) return;
  woke = w.late;
  if (w.ms > 36e5) AW.welcome(w);
  else toast('Welcome back. The town is moving again.');
}
function ring1() {
  const q = sel && D.place(s.home, sel.lot),
    T = placing && R.RANGE[placing.k] && GD.spots();
  D.reach(q ? reachOf(sel.k, sel.l, { ...q, bo: sel.bo }) : T ? T.flatMap(({ n }) => reachOf(placing.k, 1, D.place(s.home, n))) : []);
} // how far the building you tapped can shoot
const tips = new Map(); // how long each line of advice has been up
let tipAt = 0;
function hud() {
  if (desk || ST.isOn()) {
    ui.hidden = hint.hidden = true;
    seen = '';
    return;
  }
  const res = (w, c) =>
      `<div class=res><i style="width:${Math.min(100, (100 * s[w]) / R.cap(s, w))}%;background:${c}"></i><b class=t>${n0(s[w])}</b>${I[w]}</div>`,
    ph = phone();
  let h = '';
  if (s.home >= 0) {
    const crew = Object.values(s.crew).reduce((a, b) => a + b, 0);
    const rev = (s.hits || []).some((q) => q.stars && open().some((o) => o.i === q.i));
    h = `<div class="tl t"><div class=lv><b>${R.hq(s)}</b></div><div class="nm ${street(s.home).length > 16 ? 'lng' : ''}">${esc(street(s.home))}<small>${ST.badge(s, s.home)}${s.took.length + 1} street${s.took.length ? 's' : ''} held</small></div></div>${s.test ? '<div class=mid><button class="pill t tst" data-a=bench>Test</button></div>' : ''}<div class=tr>${res('cash', 'linear-gradient(#8fe07a,#4fae3f)')}${res('oil', 'linear-gradient(#8a7ae0,#4b3c9e)')}<button class="res sh2" data-a=off aria-label="Shield, and going away"><b class=t>${s.off ? `Away ${AW.chip(s)}` : s.shield > Date.now() ? time((s.shield - Date.now()) / 1000).replace(/ \d+s$/, '') : 'No shield'}</b>${s.off || s.shield > Date.now() ? '' : '<i class=pls>+</i>'}${I.sh}</button><button class="btn h-gear" data-a=menu aria-label="Map and settings">${PH.GEAR}</button></div>`;
    if (placing) h += '<div class=panel><button class="go grey" data-a=cancel>Cancel</button></div>';
    else {
      h += s.off
        ? `<button class="btn atk isb" data-a=isback>${I.home}<span class=t>I’m back</span></button>`
        : `<div class="tab t" style="left:14px">${I.crew}${s.test ? 'Ready' : `${R.used(s)}/${R.room(s)}`}</div><button class="btn atk" data-a=raid>${I.sword}<span class=t>Battle</span>${rev ? '<i class=dot>!</i>' : ''}</button>${PH.button(s)}${LU.button(s, ph)}`;
      if (!s.off && !GD.early()) h += RP.button(s);
      h += `<div class="tab t" style="right:14px">${I.hammer}${R.builders(s)}/2</div><button class="btn shop" data-a=shop>${I.hammer}<span class=t>Build</span></button>`;
      if (sel) {
        const b = sel,
          r = R.row(b.k, b.l + 1);
        h += `<div class=panel><h1 class=t>${R.NAME[b.k]} <em>${b.l ? `Level ${b.l}` : 'being built'}</em></h1><div class=acts><button class=act data-a=info>${I.info}<span class=t>Info</span></button>${b.end || !r ? '' : `<button class="act up" data-a=up>${I.up}<u class=t>${n0(r[0])}</u><span class=t>Upgrade</span></button>`}<button class=act data-a=move>${I.mv}<span class=t>Move</span></button></div></div>`;
      } else if (wsel) h += wallPanel();
    }
  }
  if (h !== seen) {
    ui.innerHTML = seen = h;
  }
  ui.hidden = !h;
  const t = s.home < 0 || sel || wsel || !sheet.hidden || !$('ring')?.hidden ? '' : next(); // one thing at a time: first what just came in
  if (t && !placing) tips.set(t, (tips.get(t) || 0) + (tipAt ? Math.min(1500, Date.now() - tipAt) : 0));
  tipAt = t ? Date.now() : 0;
  hint.hidden = !t || (!placing && tips.get(t) > 9000); // you have had nine seconds to read it: then the street is yours to look at again
  if (hint.textContent !== t) hint.textContent = t;
}
const card = (title, html, cls = '') => {
  document.body.classList.toggle('dock', cls === 'dock');
  sheet.className = cls;
  sheet.innerHTML = `<header><h2 class=t>${title}</h2><button class=x data-a=close aria-label="Close">X</button></header><div class=in>${html}</div>`;
  if (sheet.hidden) SND.ui('open');
  sheet.hidden = false;
  sheet.scrollTop = 0;
  hint.hidden = true;
  AF.behind(/\bendc\b/.test(cls));
  fill();
};
const shut = () => {
  document.body.classList.remove('dock');
  if (!sheet.hidden) SND.ui('shut');
  sheet.hidden = true;
  sheet.innerHTML = '';
  AF.behind(false);
};
let bt = 'all',
  at = 'raid',
  lg = 'def';
const tabs = (id, now, L) =>
  `<nav class=tabs>${L.map(([k, t, ic]) => `<button class="${k === now ? 'on' : ''}" data-a=tab data-f=${id} data-v=${k}>${ic || ''}${t}</button>`).join('')}</nav>`;
const KIND = {
    eco: ['shop', 'pump', 'vault', 'tank'],
    army: ['yard', 'barracks'],
    def: ['cannon', 'tower', 'coil', 'mg', 'hid'],
    trap: ['mine', 'spikes'],
    deco: ['hut', ...Object.keys(R.DECO)],
  },
  BT = { all: 'Buildings', eco: 'Cash and oil', army: 'Army', def: 'Defences', trap: 'Traps', deco: 'Fill your block' };
// the build list, laid out like Clash's: docked at the side with your street still live, wooden rows, tabs along the bottom
const crow = (act, kind, l, name, tm, cost, pay, o = {}) =>
  `<button class="crow ${o.no ? 'no' : ''}" ${act}><span class=ci>${pc(kind, Math.max(1, l))}${o.fresh ? '<b class=new>New</b>' : `<b>${l}</b>`}</span><b class="cn t">${name}</b><span class=cr>${tm ? `<i class=t>${tm}${I.clock}</i>` : ''}${o.lock ? '' : `<i class="t ${!s.test && pay && s[pay] < cost ? 'poor' : ''}">${cost ? n0(cost) : 'Free'}${pay ? I[pay] : ''}</i>`}</span>${o.say ? `<small>${o.say}</small>` : ''}${o.bar === undefined ? '' : `<span class=time><i style="width:${o.bar}%"></i></span>`}</button>`;
const closest = () => {
  // your lots by how near they are to your house
  const L = D.lots(s.home),
    h = L[s.b.find((b) => b.k === 'hq').lot];
  return L.map((q, i) => [Math.hypot(q.x - h.x, q.y - h.y), i])
    .sort((a, b) => a[0] - b[0])
    .map((q) => q[1]);
};
function shop() {
  const now = Date.now(),
    h = Math.min(6, R.hq(s)),
    ks = bt === 'all' ? ['hq', ...KIND.def, ...KIND.trap, ...KIND.army, ...KIND.eco, ...KIND.deco] : KIND[bt],
    top = ((sheet.classList.contains('dock') && sheet.querySelector('.scr')) || {}).scrollTop || 0,
    was = sheet.classList.contains('dock') && !sheet.hidden;
  const pays = (k) => R.B[k].pay,
    busy = s.b.filter((b) => b.end && ks.includes(b.k)).sort((a, b) => a.end - b.end),
    fresh = [],
    lock = [];
  for (const k of ks)
    if (k !== 'hq') {
      const left = R.COUNT[s.test ? 6 : h][k] - R.count(s, k),
        r = R.row(k, 1);
      if (left > 0)
        fresh.push(
          crow(`data-a=place data-k=${k}`, k, 1, `${R.NAME[k]}${left > 1 ? ` x ${left}` : ''}`, r[1] ? time(r[1]) : '', r[0], pays(k), {
            fresh: 1,
            say: R.SAY[k],
          }),
        );
      else {
        const n = R.needHouse(s, k);
        if (n && !R.count(s, k) && !s.test)
          lock.push(
            crow('data-a=gohq', k, 1, R.NAME[k], '', 0, '', { fresh: 0, no: 1, lock: 1, say: `Opens when your house is level ${n}.` }),
          );
      }
    }
  const fl = C.allowed(s) - s.w.n;
  if ((bt === 'all' || bt === 'def') && !(GD.on() && GD.at() !== 'walls')) {
    if (h < 2 && !s.test)
      lock.push(crow('data-a=gohq', 'fence', 1, 'Walls', '', 0, '', { no: 1, lock: 1, say: 'Opens when your house is level 2.' }));
    else if (fl > 0)
      fresh.unshift(
        crow('data-a=raise', 'fence', 1, `Wall pieces x ${fl}`, '', 0, '', {
          fresh: 1,
          say: 'They go around your house and guns, then split the inside into rooms.',
        }),
      );
  }
  const more = R.ORDER.reduce((n, k) => n + (k === 'hq' || R.TRAP[k] ? 0 : Math.max(0, R.COUNT[6][k] - R.count(s, k))), 0);
  if (s.test && bt === 'deco' && more)
    fresh.unshift(
      crow('data-a=fillup', 'park', 1, 'Fill my whole block', '', 0, '', {
        fresh: 1,
        say: 'Test mode: puts up everything you do not have yet.',
      }),
    );
  const up = s.b
      .filter((b) => !b.end && ks.includes(b.k) && R.row(b.k, b.l + 1))
      .map((b) => ({ b, r: R.row(b.k, b.l + 1), gate: !s.test && b.k !== 'hq' && R.row(b.k, b.l + 1)[4] > R.hq(s) })),
    can = up.filter((q) => !q.gate),
    rank = (q) => (s.test || s[pays(q.b.k)] >= q.r[0] ? 0 : 1e9) + q.r[0];
  can.sort((a, b) => rank(a) - rank(b));
  const line = ({ b, r, gate }) =>
    crow(`data-a=desk data-n=${b.id}`, b.k, b.l, R.NAME[b.k], time(r[1]), r[0], pays(b.k), {
      no: gate,
      say: gate ? `Needs your house at level ${r[4]}.` : b.k === 'hq' ? 'The heart of your street. Upgrade it to open new stuff.' : '',
    });
  const sec = (t, L) => (L.length ? `<h3>${t}</h3>${L.join('')}` : ''),
    P = my().P,
    wl =
      (bt === 'all' || bt === 'def') && P.length
        ? C.price(
            P,
            P.map((_, i) => i),
          )
        : null;
  card(
    BT[bt],
    `<div class=scr>${sec(
      'Being built',
      busy.map((b) =>
        crow(`data-a=desk data-n=${b.id}`, b.k, b.l + 1, R.NAME[b.k], time((b.end - now) / 1000), 0, '', {
          lock: 1,
          bar: Math.round((100 * (now - b.from)) / (b.end - b.from)),
        }),
      ),
    )}${wl ? sec('Walls', [crow('data-a=wallpick', 'fence', wl.l, `${R.WNAME[wl.l - 1]} x ${wl.N.length}`, '', wl.l < 6 ? R.WPAY[wl.l] : 0, wl.l < 6 ? 'cash' : '', { lock: wl.l > 5, say: wl.l > 5 ? 'Every piece is at the top level.' : 'Price of one piece. Pick a side or the whole wall.' })]) : ''}${sec('New buildings', fresh)}${sec('Suggested upgrades', can.slice(0, 2).map(line))}${sec('Other upgrades', [...can.slice(2), ...up.filter((q) => q.gate)].map(line))}${sec('Locked', lock)}</div>` +
      tabs('bt', bt, [
        ['all', `<span>${R.builders(s)}/2</span>`, I.hammer],
        ['def', '<span>Guns</span>', I.fence],
        ['trap', '<span>Traps</span>', I.aim],
        ['deco', '<span>Fill</span>', I.hut],
        ['army', '<span>Army</span>', I.crew],
        ['eco', '<span>Cash, oil</span>', I.cash],
      ]),
    'dock',
  );
  sheet.querySelector('.scr').scrollTop = was ? top : 0;
  if (!was) {
    home();
    aside();
  }
}
const aside = () => {
  const g = window.pcw.goal,
    S = Math.sin(g.a ?? cam.a),
    C = Math.cos(g.a ?? cam.a),
    ph = phone();
  if (!ph) {
    g.d *= 1.35;
    g.x += C * 0.19 * g.d;
    g.y -= S * 0.19 * g.d;
  } else {
    g.x -= S * 0.24 * g.d;
    g.y -= C * 0.24 * g.d;
  }
}; // slide the street out from under the list
const MODE = [
  ['one', 'One piece'],
  ['side', 'This side'],
  ['outer', 'Outer wall'],
  ['rooms', 'Inside walls'],
  ['all', 'Every piece'],
];
function wallPanel() {
  // the wall you tapped: how much of it to pick, then one button to make it stronger
  const J = picks();
  if (!J.length) return '';
  const { P } = mw,
    q = C.price(P, J),
    up = q.l < 6,
    lock = up && q.l >= R.wtop(s);
  return `<div class="panel wp2"><h1 class=t>${R.WNAME[q.l - 1]} <em>Level ${q.l}</em></h1><div class="seg wseg">${MODE.filter(
    ([m]) => m !== 'rooms' || P.some((p) => p.o !== 1),
  )
    .map(([m, t]) => `<button class="${m === wsel.m ? 'on' : ''}" data-a=wmode data-v=${m}>${t}</button>`)
    .join(
      '',
    )}</div><div class=acts><button class=act data-a=wcard>${I.info}<span class=t>Levels</span></button>${up ? `<button class="act up wide2" data-a=wup ${lock ? 'disabled' : ''}>${I.up}<u class=t>${lock ? `House ${R.WTOP.findIndex((v) => v > q.l) + 1}` : s.test ? 'Free' : n0(q.cost)}</u><span class=t>Upgrade ${q.N.length}</span></button>` : ''}</div></div>`;
}
function wallCard() {
  const J = picks(),
    { P } = mw;
  if (!J.length) return;
  const { l, N, cost } = C.price(P, J),
    T = R.wtop(s),
    cnt = [1, 2, 3, 4, 5, 6].map((q) => P.filter((p) => p.l === q).length);
  card(
    `Walls, ${(MODE.find((m) => m[0] === wsel.m) || MODE[0])[1].toLowerCase()}`,
    `<div class=who><div>${pc('fence', l)}</div><div><h3 style="margin-top:0">${R.WNAME[l - 1]}, level ${l}</h3><div class=st><span>Health of one piece</span><b>${n0(R.WHP[l - 1])}${l < 6 ? ` <em>+${n0(R.WHP[l] - R.WHP[l - 1])}</em>` : ''}</b><div><i style="width:${R.WHP[l - 1] / 18}%;background:#4fae3f"></i>${l < 6 ? `<i class=gain style="width:${(R.WHP[l] - R.WHP[l - 1]) / 18}%"></i>` : ''}</div></div><p>${J.length} piece${J.length > 1 ? 's' : ''} picked. Rifles shoot over walls, and trucks and people on foot have to break one piece to get through.</p>${l > 5 ? '<p><b>Top level.</b></p>' : l >= T ? `<p><b>Level ${l + 1} needs your house at level ${R.WTOP.findIndex((q) => q > l) + 1}.</b></p>` : `<button class="go big" data-a=wup data-n=card>Upgrade ${N.length} to level ${l + 1}<small>${s.test ? 'Free' : `${n0(cost)}${I.cash}`}</small></button>`}</div></div><h3>${s.test ? 'Tap a level to try it' : 'Every level'}</h3><div class="foes six">${R.WNAME.map((n, i) => `<${s.test ? `button data-a=wset data-n=${i + 1}` : 'div'} class="${i + 1 === l ? 'on' : ''}">${pc('fence', i + 1)}<b>${i + 1}</b><small>${n}<br>${n0(R.WHP[i])} health${cnt[i] ? `<br><b>${cnt[i]} up</b>` : ''}</small></${s.test ? 'button' : 'div'}>`).join('')}</div><p>${s.w.n} of ${C.allowed(s)} pieces up. They follow your buildings: the outer wall first, then the rooms, then small rings around anything far out. Real houses in the way are part of the wall.</p><button class="go big" data-a=close>Done</button>`,
    'wide',
  );
}
function army() {
  const g = R.gear(s),
    T = R.T,
    n = Object.values(s.crew).some(Boolean);
  return `<div class=cap><span class=t>${I.crew}${R.used(s)}/${R.room(s)}</span><small class=t>squads</small><div class=res2><i style="width:${Math.min(100, (100 * R.used(s)) / Math.max(1, R.room(s)))}%"></i></div></div><div class=strip2>${
    n
      ? Object.keys(s.crew)
          .filter((k) => s.crew[k])
          .map(
            (k) =>
              `<button class=por data-a=less data-k=${k} aria-label="Take one out">${pc('@' + k, g)}<b class=t>x${s.crew[k]}</b><u>-</u></button>`,
          )
          .join('')
      : `<p>${R.room(s) ? 'Empty. Tap a fighter below to add one.' : 'Build a camp and an armoury first.'}</p>`
  }</div><p>You lead them yourself, on top of these. Everyone is free, and back at full strength for the next battle.</p><div class="cards bigc">${Object.keys(
    R.CREW,
  )
    .map((k) => {
      const no = !s.test && T[k].need > R.bar(s);
      return `<div class="cardb big ${no ? 'no' : ''}"><b class=nm2>${R.crowdName(k, g)}</b><button class=add data-a=hire data-k=${k} aria-label="Add one">${pc('@' + k, g)}</button><button class=inf data-a=who data-k=${k} aria-label="About">i</button><small class=jb>${no ? `Needs your armoury at level ${T[k].need}.` : `<b>${job(k)}</b><span>${R.MEN[k] > 1 ? `${R.MEN[k]} in a squad` : 'One machine'}</span>`}</small>${mini(k, g)}<button class="price pb" data-a=hire data-k=${k} ${no ? 'disabled' : ''}>Add</button></div>`;
    })
    .join('')}</div><h3>How far each one shoots</h3>${reachStrip('', g)}<button class="go big" data-a=fill>Fill my camp</button>`;
}
function who(k) {
  card(R.crowdName(k, R.gear(s)), whoCard(s, k), 'full');
}
function menu() {
  card(
    'Postal Code Wars',
    `<p>${esc(street(s.home < 0 ? 0 : s.home))}. House level ${R.hq(s)}, ${s.took.length + 1} street${s.took.length ? 's' : ''} held.</p><button class=go data-a=school>Play the Fixer’s guide</button><button class=go data-a=home>Go to my street</button>${visit ? '' : '<button class=go data-a=maps>World map</button>'}<button class=go data-a=gate>${s.code ? 'Move to another postal code' : 'Move to my real postal code'}</button><button class=go data-a=off>${s.off ? 'I’m back' : 'I’m going away'}</button><button class="go red" data-a=${s.test ? 'bench' : 'test'}>Test anything</button>${s.test && !TESTING ? '<button class="go grey" data-a=test>Back to my real game</button>' : ''}<button class="go grey" data-a=sound>${SND.muted() ? 'Turn the sound on' : 'Turn the sound off'}</button>${SND.muted() ? '' : '<button class="go grey" data-a=hear>Play a test sound</button>'}<button class="go grey" data-a=sv-open>My save</button><p style="margin-top:12px">${s.test ? 'You are in a copy of your game. Your real one is safe and waiting.' : 'Testing uses a copy of your game, so try whatever you like.'}</p><p class=credit>Map data © OpenStreetMap contributors, Overture Maps Foundation. Postal codes from Statistics Canada’s address register. Weather by Open-Meteo. Northern lights by NOAA. The globe: NASA and Natural Earth. The land from above: contains modified Copernicus Sentinel data 2024–2026.${TOWN.credit ? ' ' + TOWN.credit : ''}</p>`,
  );
}
// ---------- test anything: any building, any crew, any enemy ----------
const tb = { foe: 'street', fl: 3, w: 3, gd: 1, boss: 0, crew: { goon: 3, sparky: 2, ice: 2, wb: 1, pirate: 1, drone: 1, rocket: 1, medic: 0 }, gear: 1, h: 3, al: 3 },
  FOE = {
    street: 'A whole street',
    cannon: 'One cannon',
    tower: 'One lookout tower',
    coil: 'One mortar',
    mg: 'One machine gun nest',
    hid: 'One hidden gun',
    mine: 'Buried charges',
    spikes: 'Spike pits',
  },
  TOP = R.SLOTS[5],
  many = () => Object.values(tb.crew).reduce((n, v) => n + v, 0);
const step2 = (id, v) =>
  `<span class=stp><button data-a=bb data-f=${id} data-v=-1 aria-label="Less">-</button><b>${v}</b><button data-a=bb data-f=${id} data-v=1 aria-label="More">+</button></span>`;
const pick2 = (f, v, L) => `<span class=seg>${L.map(([k, t]) => `<button class="${k === v ? 'on' : ''}" data-a=bb data-f=${f} data-v=${k}>${t}</button>`).join('')}</span>`;
function bench() {
  const top = (sheet.querySelector('.in') || {}).scrollTop || 0,
    fm = tb.foe === 'street' ? 6 : R.B[tb.foe].L.length;
  tb.fl = Math.min(tb.fl, fm);
  card(
    'Test anything',
    `<p>This is a copy of your game. Everything is free and instant, and your real one is not touched.</p>
<div class=bx><h3>Fight</h3><div class=chips>${Object.keys(FOE)
      .map(
        (k) =>
          `<button class="${k === tb.foe ? 'on' : ''}" data-a=bb data-f=foe data-v=${k}>${pc(k === 'street' ? 'hq' : k, k === tb.foe ? tb.fl : Math.min(3, (R.B[k] || R.B.hq).L.length), 1)}<span>${FOE[k]}</span></button>`,
      )
      .join(
        '',
      )}</div><div class=ln><span>Their level</span>${step2('fl', tb.fl)}</div><div class=ln><span>Their walls${tb.w ? `, ${R.WNAME[tb.w - 1].toLowerCase()}` : ''}</span>${step2('w', tb.w || 'None')}</div><div class=ln><span>Guards on the street</span>${pick2('gd', tb.gd, [[0, 'None'], [1, 'Yes']])}</div><div class=ln><span>Their Boss</span>${pick2('boss', tb.boss, [[0, 'Away'], [1, 'Home']])}</div>
<div class=ln><span>Your squads, and you come along</span><b class=sum>${many()}/${TOP}</b></div><div class=chips>${Object.keys(R.CREW)
      .map((k) => `<div>${pc('@' + k, tb.gear)}<span>${R.NAMES[k][tb.gear]}</span>${step2('c-' + k, tb.crew[k])}</div>`)
      .join(
        '',
      )}</div><div class=ln><span>Gear</span><span class=seg>${R.GEAR.map((g, i) => `<button class="${i === tb.gear ? 'on' : ''}" data-a=bb data-f=gear data-v=${i}>${g.split(' ')[0]}</button>`).join('')}</span></div><button class="go red big" data-a=bb data-f=go>Start the fight</button></div>
<div class=bx><h3>Your base</h3><p>Tap any building, then Info, to set it to any level. Or fill the whole street at once.</p><div class=ln><span>House level</span>${step2('h', tb.h)}</div><button class="go big" data-a=bb data-f=fill>Build a full level ${tb.h} street</button></div>
<div class=bx><h3>Get attacked</h3><p>Your guards, your guns and you against a gang. You give the orders.</p><div class=ln><span>Attacker level</span>${step2('al', tb.al)}</div><button class="go red big" data-a=bb data-f=come>Send them at me</button></div><div class=bx><h3>Real places</h3><p>While testing, every place lets you in again at once.</p><div class=chips2><button class=go data-a=bb data-f=pl data-v=belt>Every boost for the next fight</button><button class=go data-a=bb data-f=pl data-v=fill>Fill up my places</button><button class=go data-a=bb data-f=pl data-v=trouble>Trouble at one of them</button><button class=go data-a=bb data-f=pl data-v=lights>${AU.forced() ? 'Northern lights off' : 'Northern lights on'}</button></div></div>${speedBox()}<button class="go grey" data-a=test>Back to my real game</button>`,
  );
  sheet.querySelector('.in').scrollTop = top;
}
const noCard = (c) => /swiftshader|llvmpipe|basic render|software/i.test(c); // the browser draws everything on the processor
function speedBox() {
  const q = speed(),
    card = (/ANGLE \([^,]*, *(?:ANGLE Metal Renderer: *)?([^,(]+)/.exec(q.card) || [0, q.card])[1].trim().slice(0, 40);
  return `<div class=bx><h3>Speed</h3><p>Graphics: ${esc(card || 'not known')}. The picture is ${q.w} by ${q.h} dots${q.cost && !q.blind ? ` and takes ${q.cost.toFixed(1)} ms` : ''}. Your screen shows ${Math.round(1000 / q.hz)} a second.${noCard(q.card) ? ' Your browser is not using the graphics card. Turn on hardware acceleration in its settings.' : ''}</p></div>`;
}
function benchTap({ f, v }) {
  const lim2 = (n, a, b) => Math.max(a, Math.min(b, n));
  if (f === 'foe') tb.foe = v;
  else if (f === 'gear' || f === 'gd' || f === 'boss') tb[f] = +v;
  else if (f === 'fl') tb.fl = lim2(tb.fl + +v, 1, tb.foe === 'street' ? 6 : R.B[tb.foe].L.length);
  else if (f === 'w') tb.w = lim2(tb.w + +v, 0, 6);
  else if (f === 'h') tb.h = lim2(tb.h + +v, 1, 6);
  else if (f === 'al') tb.al = lim2(tb.al + +v, 1, 6);
  else if (f === 'pl') {
    if (v === 'lights') toast(AU.test() ? 'Look at your map.' : 'Back to the real ones.');
    else if (RP.test(v) && v !== 'trouble') toast({ belt: 'You are ready for your next fight.', fill: 'They are all full. Go and collect.' }[v]);
    if (v === 'trouble' || v === 'lights') return void (shut(), refresh());
  }
  else if (f.startsWith('c-')) {
    const k = f.slice(2);
    if (+v > 0 && many() >= TOP) return toast(`${TOP} squads is the most a camp holds. Take one out first.`);
    tb.crew[k] = lim2(tb.crew[k] + +v, 0, TOP);
  } else if (f === 'go') {
    if (!many()) return toast('Add a squad first.');
    practice({ k: tb.foe === 'street' ? '' : tb.foe, l: tb.fl, crew: { ...tb.crew }, gear: tb.gear, w: tb.w, gd: tb.gd, boss: tb.boss });
    return;
  } else if (f === 'fill') {
    R.filled(s, tb.h, closest());
    save();
    shut();
    refresh();
    home();
    toast(`A full level ${tb.h} street.`);
    return;
  } else if (f === 'come') {
    const w = open();
    if (!w.length || !s.b.some((b) => b.l)) return;
    save();
    defend(w[(s.hitn || 0) % Math.min(3, w.length)], Date.now(), tb.al);
    return;
  }
  bench();
}
const face = (o) => R.AI[o - 1],
  // n = what is ticked off in your save, so the order can change
  LESSON = [
    { n: 0, t: 'How a raid works', d: 'One cannon. It stops at every step and tells you what to do.', k: 'cannon', l: 1, guide: 1, gear: 0, crew: { goon: 2, sparky: 1, ice: 1 } },
    { n: 6, t: 'Take command', d: 'Two squads stand guard here. Tell yours who to fight.', k: '', l: 2, gd: 1, tip: 'They have guards. Send a few squads in, tap one, then tap the guards. Two against one, from two sides, makes them run.' },
    { n: 1, t: 'Break a wall', d: 'A cannon behind a wall. Blow a hole in it, then pour everyone in.', k: 'cannon', l: 3, gear: 0, crew: { goon: 3, sparky: 1, ice: 1, wb: 2 }, tip: 'Send your Blasters to the wall right behind the truck. Everyone else goes through the hole.' },
    { n: 2, t: 'Beat a mortar', d: 'It hits a whole crowd at once, but not anyone right beside it.', k: 'coil', l: 1, tip: 'Spread out, then rush it. Right beside the mortar it cannot touch you.' },
    { n: 4, t: 'Get past a machine gun', d: 'It mows down a crowd, but its bullets bounce off a truck.', k: 'mg', l: 1, tip: 'Trucks first. Once it shoots at them, send the crowd.' },
    { n: 5, t: 'Watch your step', d: 'There are charges under the ground you cannot see.', k: 'mine', l: 2, tip: 'Send one squad ahead to set them off. The rest follows a few seconds later.' },
    { n: 7, t: 'Their Boss is home', d: 'He keeps his people brave. Take him out and they lose heart.', k: '', l: 3, gd: 1, boss: 1, tip: 'Find their Boss, then send three squads at him. When he goes down, everyone else wavers.' },
    { n: 3, t: 'A whole street', d: 'A level 3 street with everything on it.', k: '', l: 3, gd: 1 },
  ];
const gameDay = () => {
  // the Oilers or the Flames play today: a good moment, and you can plan for it
  const now = Date.now(),
    g = HK.on(now),
    n = g || HK.soon(now);
  return n ? `<p class="gm ${g ? 'on' : ''}">${I.puck}<span><b>${n.ab ? 'The Battle of Alberta' : `${n.us} and ${n.them}`}</b>${g ? `The game is on. ${n.ab ? 'Hardly a guard is left on the street.' : 'Half the guards in town are watching.'}` : `${n.when[0].toUpperCase()}${n.when.slice(1)}. ${n.ab ? 'Hardly a guard will be left on the street.' : 'Half the guards in town will be watching.'}`}</span></p>` : '';
};
const road = () => (!s || visit || own || s.off || s.home < 0 || GD.on() || GD.early() || (CV.fresh(s) && calmFor() < 400) ? null : CV.waiting(s, Date.now(), [...new Set(open().map((q) => q.o))])); // the trucks you can rob right now
const wayCard = () => {
  // at the top of the list, because it does not wait for ever
  const c = road(),
    w = c || GD.on() ? 0 : CV.next(s, Date.now());
  if (!c) return w ? `<p class="wp cvw">${I.truck}<span>The next convoy comes through in ${time(w / 1000)}.</span></p>` : '';
  const busy = s.b.some((b) => b.end > Date.now()),
    all = (k) => n0(c.L.reduce((n, q) => n + (q.h && busy ? 0 : q[k]), 0)),
    p = c.L.find((q) => q.h);
  return `<h3>On the road</h3><button class="crow cvy" data-a=convoy style="--c:${face(c.o)}"><span class="ci flag">${pc(`#${TRAILER[c.L[2].k]}`, 0, c.o)}<b>${c.l}</b></span><b class="cn t">${R.BOSS[c.o - 1]}’s convoy</b><span class=cr><i class=t>${all('cash')}${I.cash}</i><i class=t>${all('oil')}${I.oil}</i></span><small>${s.cv.n ? '' : '<em class="hard nu">New</em>'}<span>Three trucks, ${CV.where(c, D.place(s.home, s.b[0].lot))}${busy ? `. ${CV.goods(p.k)[0]} saves your builders ${p.h} hour${p.h > 1 ? 's' : ''}` : ''}</span></small></button>`;
};
function targets() {
  sel = null;
  const have = Object.values(s.crew).some(Boolean),
    rev = (s.hits || []).some((q) => q.stars && open().some((o) => o.i === q.i));
  if (at === 'army') {
    card('Edit army', `<div class=scr>${army()}</div>`, 'full wood');
    return;
  }
  if (at === 'log') {
    const H = s.hits || [],
      M = s.log || [];
    card(
      'Battle log',
      tabs('lg', lg, [
        ['def', 'Defence log'],
        ['att', 'Attack log'],
      ]) +
        `<div class=scr>${lg === 'def' ? (H.length ? H.map(row).join('') : '<p>Nobody has raided you yet. Once you hold a second street, rivals come while you are away, and your guns and traps fight for you.</p>') : M.length ? M.map((m) => `<div class=lg><div class=lt><b class=t>${m.sp ? m.sp : m.cv ? `${R.BOSS[m.o - 1]}’s convoy` : `${R.BOSS[m.o - 1]}, level ${m.l}`}</b><small>${ago(m.at)} ago, ${m.cv ? `level ${m.l}, on the main road` : `${esc(street(m.i))} ${ST.codeOf(s, m.i)}`}</small></div>${spoils(m.cash, m.oil)}<div class=pors>${m.crew ? troops(m.crew, m.gear) : ''}</div><div class="ls ${m.stars ? 'good' : 'bad'}"><b>${m.cv ? `${m.stars} of 3` : `${m.pct}%`}</b>${starsOf(m.stars)}</div><div class=lb>${open().some((q) => q.i === m.i) ? `<button class="go red" data-a=scout data-i=${m.i}>Again</button>` : ''}</div></div>`).join('') : '<p>You have not raided anyone yet.</p>'}</div>`,
      'full log',
    );
    return;
  }
  let h;
  if (at === 'bud') h = BU.tab();
  else if (at === 'prac')
    h = `<p class=wp>Practice is free. You are lent a crew, and nothing is won or lost.</p><div class=les>${LESSON.map(({ n, t, d, k, l }, i) => `<button class=crow data-a=lesson data-n=${i}><span class=ci>${pc(k || 'hq', l, 1)}<b>${l}</b></span><b class="cn t">${t}</b><span class=cr>${(s.lesson || []).includes(n) || (!n && s.learned) ? '<i class="t done">Done</i>' : ''}</span><small>${d}</small></button>`).join('')}</div>`;
  else {
    const nu = !(s.learned || GD.on() || (s.P && s.P.st && s.P.st.n > 2)),
      notes = (GD.on() ? '' : RP.belt(s)) + (nu ? `<button class=lead data-a=learn>${pc('cannon', 1, 1)}<span>New to this? Do a practice raid first.<small>One minute, free crew, nothing to lose. It shows you how a raid works.</small></span></button>` : GD.on() ? '' : gameDay()); // one of the two, never both. The big button comes first
    h = `<div class=duo><div class=hero>${`<button class="ib" data-a=log aria-label="Battle log">${I.log}${rev ? '<i class=dot>!</i>' : ''}</button>`}<div class=art>${pc('hq', open()[0] ? open()[0].l : 1, open()[0] ? open()[0].o : 1)}${['sparky', 'ice', 'goon', 'goon', 'goon'].map((k, i) => `<span class=f${i}>${pc('@' + k, R.gear(s))}</span>`).join('')}</div><b class="hn t">Battle</b>${have || GD.lead() ? `<button class="go red big" data-a=scout data-i=${(open()[0] || {}).i}>Find a street<small>Start with the easiest</small></button>` : '<button class="go big" data-a=army>Pick a crew first<small>They are free</small></button>'}</div><div class=near>${wayCard()}${notes}<h3>Streets next to you</h3>${open()
      .map((q) => {
        const L = R.loot(q.x ?? q.l),
          p = 1 - ((s.paid || {})[q.i] || 0) / 100;
        return `<button class=crow data-a=scout data-i=${q.i} style="--c:${face(q.o)}"><span class="ci flag">${pc('hq', q.l, q.o)}<b>${q.l}</b></span><b class="cn t">${R.BOSS[q.o - 1]}</b><span class=cr><i class=t>${n0(L.cash * p)}${I.cash}</i><i class=t>${n0(L.oil * p)}${I.oil}</i></span><small>${ST.badge(s, q.i)}${esc(street(q.i))} ${s.beat[q.i] ? starsOf(s.beat[q.i]) : ''}${q.def ? '<em class=hard>Moving in on you</em>' : q.l > R.hq(s) ? '<em class=hard>Tougher than you</em>' : ''}</small></button>`;
      })
      .join(
        '',
      )}<p class=wp>One star for half the base, one for their house, one for everything. Two stars and the street is yours.</p></div></div>`;
  }
  card(
    'Battle',
    tabs('at', at, [
      ['raid', 'Battle', I.sword],
      ['prac', `Practice${s.learned || GD.on() ? '' : ' <i class=dot>!</i>'}`, I.aim],
      ['bud', 'Buddies', I.crew],
    ]) +
      `<div class=scr>${h}</div><div class=foot ${at === 'bud' || GD.lead() ? 'hidden' : ''}><button class="go" data-a=army>${I.crew}Edit army</button><div class=pors>${troops(s.crew, R.gear(s)) || '<small>Nobody yet</small>'}</div><b class=t>${s.test && !s.own ? 'Full crew' : `${R.used(s)}/${R.room(s)}`}</b></div>`,
    'full wood',
  );
}
function scout(q) {
  if (s.off) return void AW.ask();
  if (GD.early()) return void toast('Not yet. One thing at a time.');
  if (GD.lead()) return lead();
  ready(q.l);
  if (!Object.values(s.crew).some(Boolean)) {
    at = 'army';
    targets();
    toast('Pick a crew first. They are free.');
    return;
  }
  reach(q.i, () => fight(q));
}
let heading = 0;
function reach(i, f) {
  // a street far off in a city: you fly over there, and its houses come in on the way
  if (D.sure(i)) return void f();
  const q = D.spot(i),
    me = ++heading,
    t0 = performance.now();
  shut();
  flyTo({ x: q.x, y: q.y - 60, d: 600 });
  const look = () => {
    if (me !== heading || raid || !sheet.hidden) return;
    if (D.sure(i)) return void f();
    if (performance.now() - t0 > 20000) return void toast('That part of town did not come in. Check your signal and try again.');
    setTimeout(look, 80);
  };
  look();
}

// ---------- a raid on screen ----------
const rings = (L) => {
  const G = L.filter((b) => R.RANGE[b.k] && b.hp !== 0 && !b.down);
  D.reach(
    G.flatMap((b) => reachOf(b.k, b.l, b, [255, 60, 40])),
    1 / Math.max(1, G.length * 0.6),
  );
};
const deskApi = {
  s: () => s,
  save: () => save(),
  toast: (t) => toast(t),
  place: (b) => place(b),
  paint: () => paint(),
  refresh: () => {
    sel = null;
    refresh();
  },
  practice: (k, l) => practice({ k, l }),
};
const clear = (L) => L.filter((q) => D.sure(q.i)).sort((a, b) => D.clutter(a.i) - D.clutter(b.i))[0]; // the street where you see most of a fight
const nook = (i) => {
    // where on a street four lots lie closest together: [how far apart, the lots from there outward]
    const P = D.lots(i).slice(0, 24);
    let o = [1e9, []];
    P.forEach((p, n) => {
      const L = P.map((q, m) => [Math.hypot(q.x - p.x, q.y - p.y), m]).sort((a, b) => a[0] - b[0]),
        v = L[Math.min(3, L.length - 1)][0] + n / 2;
      if (v < o[0]) o = [v, L.map((q) => q[1])];
    });
    return o;
  },
  lesson = (i, L) => {
    // the few buildings of a lesson stand side by side, so nobody spends it walking. A trap stays with its building
    const N = nook(i)[1];
    return placed(
      i,
      L.map((b) => ({ ...b, lot: b.lot < R.FAR ? (N[b.lot] ?? b.lot) : R.FAR + (N[(b.lot - R.FAR) >> 1] ?? 0) * 2 + ((b.lot - R.FAR) & 1) })),
    );
  };
function practice(o) {
  // a free fight: your crew, your cash and your streets are not touched
  const q = o.k ? (rivals().filter((q) => D.sure(q.i)).map((q) => [nook(q.i)[0] * 2 + D.clutter(q.i) / 300, q]).sort((a, b) => a[0] - b[0])[0] || [0, rivals()[0]])[1] : clear(open()) || clear(rivals()) || rivals()[0],
    f = o.k ? null : foe({ ...q, l: o.l, x: o.l }),
    L = o.k ? lesson(q.i, R.lone(o.k, o.l)) : f.L,
    h = L[0].l,
    w = o.w ?? (o.guide ? 0 : R.WTOP[h - 1]);
  const W = !w
    ? []
    : f && o.w === undefined
      ? f.W
      : C.layout(L, Math.max(R.WALLS[h - 1], R.WALLS[o.k ? 1 : 2]), D.around(L), D.onRoad).P.map((p) => ({ ...p, l: w }));
  fight({ i: q.i, o: q.o, l: h }, { ...o, L, W, crew: o.crew || (o.k ? R.squad(h) : R.fullCrew(h)), gear: o.gear ?? R.tier(h) });
}
const air = () => {
  // what the weather over town does to a fight, as long as you play under the real sky
  const e = sky === 'clock' && W.effects();
  return AU.air(e && e.word ? { a: [e.speed, e.heavy, e.range, e.lob], say: e.word } : null);
};
function fight(q, free, easy, sp) {
  // free = practice, or a buddy's street. easy = a real raid on a street that is easier than it will be later (lead). sp = it is about one real place (places.js, brawl)
  shut();
  sel = null;
  const set = free || easy,
    l = Math.min(6, q.l || 1),
    crew = { ...(set ? set.crew : s.crew), boss: 1 }, // you always come along
    gear = set ? set.gear : s.test ? Math.max(R.gear(s), R.tier(l)) : R.gear(s),
    { L: list, W: walls } = set || sp || foe(q),
    M = set ? null : sp ? PL.escort(s, q.o, Date.now()) : PL.mods(s, q, Date.now()),
    up = set ? null : RP.lift(s),
    w = set ? null : lifted(air(), up);
  raid = {
    q,
    list,
    W: walls,
    free,
    crew,
    gear,
    M,
    up,
    sp,
    head: sp ? sp.head : free && free.head,
    lead: !!easy, // the Fixer talks you through this one
    rec: free && free.buddy && !free.tape ? [] : null, // a buddy gets to see every order you gave
    r: (free && free.r) || R.raid(list, crew, gear, walls, {
      w: set ? R.WORTH[l - 1] : R.worth(s, l) * up.w,
      by: 0,
      o: q.o,
      guards: R.guards(list, set ? l : (q.x ?? l), { i: q.i, share: M ? M.guards * up.guards : 1, boss: set ? set.boss : M.boss }).filter((g) => !set || set.gd || g.k === 'boss'),
      gd: R.tier(l),
      late: M ? M.late : 0,
      mad: M && M.mad,
      pow: [plus(R.powers(set ? 1 : R.hq(s), s.test && !(set && set.guide)), up), { rally: 1 }],
      me: 0,
      air: w && w.a,
    }),
    more: !set && !sp && open().length > 1,
    eye2: set ? '' : RP.eye(...(sp ? [sp.p.x, sp.p.y] : ((b) => [b.x, b.y])(list[0]))), // the real thing, in Street View. Never for a buddy's street
    go: begin,
    speed: pace0(),
    acc: 0,
    last: 0,
    done: false,
  };
  raid.g0 = raid.r.u.length;
  quiet();
  if (M) {
    R.lightsOut(raid.r, Math.max(M.dark, up.dark), M.blind);
    if (sp) RP.fighting(sp.p);
    if (M.warn) yell(4, M.warn, 7000);
  }
  D.glow([]);
  ui.hidden = hint.hidden = true;
  seen = '';
  juicy();
  if (sp) fit([...list.map((b) => D.place(q.i, b.lot)).filter(Boolean), sp.p].flatMap((b) => [{ x: b.x - 16, y: b.y - 16 }, { x: b.x + 16, y: b.y + 16 }]), RU.flat() ? 66 : phone() ? 118 : 96, innerHeight - (RU.flat() ? 100 : phone() ? 290 : 200), phone() ? 270 : 210, 900); // the place itself has to be in the picture
  else stage(q.i, list, (phone() ? 270 : 210) * (set && set.guide ? 1.3 : 1), set && set.guide);
  D.open(raid.r);
  if (free && free.tape) raid.went = 1;
  else D.zone(raid.r.zone);
  towers(q.i, 1200);
  redrawBase();
  if (set && set.guide) raid.g = 0;
  RU.open(raid);
  step2back();
  if (raid.rec) RU.news('Look around first. The clock starts when your first squad goes in.', 'tip', 4500, 2);
  else if (free && free.tip) RU.news(free.tip, 'tip', 7000, 2);
  else if (sp || (w && w.say)) RU.news((w && w.say) || sp.tip, 'tip', 5200, 2);
  spin();
}
const plus = (p, up) => (up ? Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v + (up.pow[k] || 0)])) : p),
  lifted = (w, up) => {
    // the weather and what you picked up on your rounds, together (places.js, lift)
    if (!up || !up.n) return w;
    const a = w ? w.a : [1, 1, 1, 1];
    return { a: [a[0] * up.foot, a[1] * up.wheel, a[2], a[3]], say: up.say };
  };
function brawl(p, o) {
  // a gang runs a real place and you want it: they make a stand on the lots right next to it
  if (s.off) return void AW.ask();
  if (GD.early() || GD.lead()) return void toast('Not yet. One thing at a time.');
  const b = RP.ground(p);
  if (b >= 0 && !D.sure(b)) return void reach(b, () => brawl(p, o)); // its houses first
  const c = RP.camp(s, p);
  if (!c) return void toast('There is no room for a fight there. Drop in instead.');
  ready(c.l);
  if (!Object.values(s.crew).some(Boolean)) {
    at = 'army';
    targets();
    toast('Pick a crew first. They are free.');
    return;
  }
  fight({ i: c.i, o, l: c.l }, null, null, {
    p,
    L: placed(c.i, c.L),
    W: [],
    tip: 'Wreck the cash vault and half of the rest, and the place is yours.',
    head: { small: `${R.BOSS[o - 1]} runs it`, name: esc(p.n), sub: `Level ${c.l}, ${esc(street(c.i))}`, ic: RP.icon(p) },
    left: (r) => RP.left(p, r),
  });
}
function grabbed({ r, sp, q, crew: C, gear, M }) {
  // whose place it is now
  const now = Date.now(),
    n = r.stars,
    { won, v, lost } = RP.taken(s, sp.p, r);
  SND.scene(n ? 'win' : 'lose');
  if (s.P) {
    s.P.fi = null; // that fight is over, and they do not like you any better for it
    s.P.hm = s.P.on;
    if (n && s.P.w && s.P.w[q.o]) s.P.w[q.o].l = Math.max(-100, s.P.w[q.o].l - (won ? 7 : 4));
  }
  s.log = [{ sp: esc(sp.p.n), i: q.i, o: q.o, l: q.l, stars: n, pct: r.pct, cash: v.cash, oil: v.oil, crew: Object.fromEntries(Object.keys(C).map((k) => [k, C[k] - r.left[k]])), gear, at: now }, ...(s.log || [])].slice(0, 10);
  save();
  refresh();
  const W = r.b.filter((b) => !b.trap),
    f = W.filter((b) => b.hp <= 0).length,
    st = (on, t, x) => `<div class="${on ? 'yes' : ''}"><i>${on ? '★' : '☆'}</i><span>${t}<small>${on ? 'Done' : x}</small></span></div>`;
  result(r, 0, n ? 'Victory' : 'Defeat', {
    why: `<div class=ew>${st(r.pct >= 50, 'Half of it', `${Math.ceil(W.length / 2) - f} more to wreck`)}${st(r.b[0].hp <= 0, 'Their vault', `${Math.ceil((100 * r.b[0].hp) / r.b[0].max)}% left standing`)}${st(r.pct === 100, 'Everything', `${W.length - f} still standing`)}</div>`,
    got: part(won ? `${esc(sp.p.n)} is yours` : n ? 'You won' : 'You got away with', `${RP.loot(v)}${lost.length ? `<p>${brim(lost, 'some of it was left behind')}</p>` : ''}${won ? '<p>It earns for you from now on. Tap its pin to collect.</p>' : '<p>Two stars and the place is yours.</p>'}`),
    word: lastWord(M.taunts, n ? 'win' : 'lose', q.o, n),
    next: won ? 'Three of the same kind all pay half more.' : 'Go for the vault first. That is a star on its own.',
    btns: `<button class="go red" data-a=pl-open>${won ? 'See your new place' : 'Try again'}</button><button class="go grey" data-a=pl-page>All places</button><button class=go data-a=home>Return home</button>`,
  });
}
// ---------- robbing a convoy (convoy.js). The same fight, only that what you are after is driving past. OURS, after Total War's ambush ----------
function ambush(c) {
  if (!c) return;
  if (s.off) return void AW.ask();
  if (GD.early() || GD.lead()) return void toast('Not yet. One thing at a time.');
  ready(c.l);
  if (!Object.values(s.crew).some(Boolean)) {
    at = 'army';
    targets();
    toast('Pick a crew first. They are free.');
    return;
  }
  shut();
  sel = null;
  const crew = { ...s.crew, boss: 1 },
    gear = s.test ? Math.max(R.gear(s), R.tier(c.l)) : R.gear(s),
    list = CV.trucks(c),
    M = PL.escort(s, c.o, Date.now()),
    up = RP.lift(s),
    w = lifted(air(), up);
  raid = {
    q: { i: -1, o: c.o, l: c.l },
    cv: c,
    list,
    W: [],
    crew,
    gear,
    M,
    up,
    head: { small: 'Ambush', name: `${R.BOSS[c.o - 1]}’s convoy`, sub: `Level ${c.l}, three trucks`, ic: `<img src="${PH.faceOf(c.o, M.face || 'calm')}" alt="">` },
    r: R.raid(list, crew, gear, [], {
      w: R.worth(s, c.l) * up.w,
      by: 0,
      o: c.o,
      gd: R.tier(c.l),
      mad: M.mad,
      pow: [plus(R.powers(R.hq(s), s.test), up), { rally: 1 }],
      me: 0,
      air: w && w.a,
      ...CV.plan(c, M.guards * up.guards),
    }),
    more: false,
    go: begin,
    speed: pace0(),
    acc: 0,
    last: 0,
    done: false,
  };
  const { r } = raid;
  raid.g0 = r.u.length;
  r.zone = [[1e7, 1e7], [1e7 + 1, 1e7], [1e7, 1e7 + 1]]; // there is no white line on a road, only a little room round every truck (sim.js, drop)
  r.b.forEach((b, n) => (b.load = c.L[n].k));
  hooks.hush = 1; // everybody else stays off that road
  quiet();
  if (M.warn) yell(4, M.warn, 7000);
  D.glow([]);
  ui.hidden = hint.hidden = true;
  seen = '';
  SND.hauling();
  eye(0, c.bus + 27, 190);
  if (TOWN.city) sink(...r.mid, 200, 1200);
  D.open(r);
  redrawBase();
  tags(0);
  RU.open(raid);
  step2back();
  RU.news(s.cv.n ? (w ? w.say : 'Your bus holds them up for a while. Hit them while they stand still.') : 'Three trucks, and your people parked a school bus across the road. What you stop is yours.', 'tip', s.cv.n ? 3500 : 5200, 2);
  spin();
}
function eye(a, b, lo) {
  // the camera on a stretch of that road, from a to b metres along it
  const A = [];
  for (let i = 0; i < 6; i++) for (const e of [-22, 22]) { const [x, y] = R.along(raid.r.way, a + ((b - a) * i) / 5, e); A.push({ x, y }); } // prettier-ignore
  fit(A, RU.flat() ? 70 : phone() ? 120 : 96, innerHeight - (RU.flat() ? 92 : phone() ? 236 : 176), lo, 900);
  const { x, y, d } = window.pcw.goal;
  raid.eye = { x, y, d, b, hands, n: (raid.eye ? raid.eye.n : -1) + 1 };
}
function follow() {
  // it comes closer when they stand at the bus and goes along when they roll on, until you move the map yourself. From then on it is yours
  const e = raid.eye,
    g = window.pcw.goal,
    { r, went } = raid,
    W = r.way;
  if (!e || !went) return;
  if (hands !== e.hands) return void (raid.eye = null);
  if (Math.hypot(g.x - e.x, g.y - e.y) > 1 || Math.abs(g.d - e.d) > 1) flyTo(e); // a tap on the way there only held it up
  const L = r.b.filter((b) => b.hp > 0 && !b.out).map((b) => b.s),
    a = Math.min(...L) - 24,
    b = Math.max(...L);
  if (!L.length) return;
  if (W.hold > 0) W.push && !e.n && eye(a, W.bus + 14, 170);
  else if (b + 18 > e.b && e.b < W.L) eye(a, Math.min(W.L, b + 80), 170);
}
function tags(k) {
  // over every truck: what is on it, and how much it can still take
  const { r, went } = raid,
    L = r.b
      .filter((b) => b.hp > 0 && !b.out)
      .map((b) => {
        const was = b.ps ?? b.s,
          [x, y] = R.along(r.way, was + (b.s - was) * k - 2, r.way.lane + b.off);
        return { x, y, h: 11, far: 9000, cls: 'wy', html: `<div class="wyt t">${I[{ cash: 'cash', oil: 'oil' }[b.load] || 'ham']}</div>${b.hp < b.max ? `<div class=hp><i style="width:${Math.max(4, Math.round((20 * b.hp) / b.max) * 5)}%"></i></div>` : ''}` };
      });
  if (!went) L.push({ x: r.mid[0], y: r.mid[1], h: 10, far: 9000, cls: 'wy', html: '<div class="sign t" style="--c:#d98a10">Your bus</div>' });
  D.ride(L);
}
function brim(L, end) {
  // what you had no room for, and what to do about it. Somebody without a vault has nothing to upgrade yet
  const no = L.filter((k) => !s.b.some((b) => b.k === k && b.l)),
    [k, both] = no.length ? no : L;
  if (!k) return '';
  if (no.length) return `You can only hold ${n0(R.cap(s, k === 'vault' ? 'cash' : 'oil'))} ${both ? 'of each' : k === 'vault' ? 'cash' : 'oil'}, so ${end}. Build ${both ? 'a cash vault and an oil tank' : k === 'vault' ? 'a cash vault' : 'an oil tank'} to carry more.`;
  return `Your ${both ? 'cash vault and your oil tank were' : k === 'vault' ? 'cash vault was' : 'oil tank was'} full, so ${end}. Upgrade ${both ? 'them' : 'it'} to carry more.`;
}
function looted({ r, cv: c, crew: C, gear, M }) {
  // the last truck is gone or done for: what fell off them
  const now = Date.now(),
    g = CV.take(s, c, r, now),
    n = r.stars;
  SND.scene(n ? 'win' : 'lose');
  CV.over(s, now);
  PH.news(PL.robbed(s, c.o, n, now));
  s.log = [{ cv: 1, i: -1, o: c.o, l: c.l, stars: n, pct: r.pct, cash: g.cash, oil: g.oil, crew: Object.fromEntries(Object.keys(C).map((k) => [k, C[k] - r.left[k]])), gear, at: now }, ...(s.log || [])].slice(0, 10);
  save();
  refresh();
  const w = CV.next(s, now);
  result(r, 0, n ? 'Victory' : 'Defeat', {
    tot: ['Trucks stopped', `${n} of 3`],
    why: `<div class=ew>${g.rows.map((q) => `<div class="${q.got ? 'yes' : ''}"><i>${q.got ? '★' : '☆'}</i><span>${CV.goods(q.k)[0]}<small>${q.got ? 'Stopped' : q.part ? 'Got away, but lost some' : 'Got away'}</small></span></div>`).join('')}</div>`,
    got: part(
      n ? 'You won' : 'You got away with',
      `${g.rows.map((q) => line2(CV.goods(q.k)[0], q.h ? `<b class=t>${q.h} hour${q.h > 1 ? 's' : ''}${I.ham}</b>` : `${q.cash || !q.oil ? `<b class=t>${n0(q.cash)}${I.cash}</b>` : ''}${q.oil ? `<b class=t>${n0(q.oil)}${I.oil}</b>` : ''}`)).join('')}${line2('Total', sum(g.cash, g.oil), 'all')}${
        g.built ? `<p>Your builders put the load to good use: ${g.h} hour${g.h > 1 ? 's' : ''} off ${g.built > 1 ? 'both buildings' : 'what they are building'}.</p>` : ''
      }${g.lost.length ? `<p>${brim(g.lost, `${g.cash + g.oil ? 'some of it' : 'all of it'} stayed on the road`)}</p>` : n ? '' : '<p>Only what fell off the trucks.</p>'}`,
    ),
    word: lastWord(M.taunts, n ? 'win' : 'lose', c.o, n),
    next: [
      'Send everyone in beside the bus. That is where they have to stop.',
      'Two against one on the people beside the trucks first, then everyone on the same truck.',
      'One more and nothing gets through. Keep the plane for when two trucks stand close together.',
      w ? `The next convoy comes through in ${time(w / 1000)}.` : 'Nothing got past you. Pick a street while they are sore.',
    ][n],
    btns: `${road() ? '<button class="go red" data-a=convoy>Rob the next convoy</button>' : ''}<button class="go grey" data-a=raid>Pick a street</button><button class=go data-a=home>Return home</button>`,
  });
}
// ---------- the Fixer's first lessons (guide.js) ----------
const prey = () => clear(open().filter((q) => q.o === 1).slice(0, 3)) || open()[0]; // whose street he sends you to: one of Dozer's, where you can see what happens
function lead() {
  // your first raid. It is real, but for now there is only a house with one cannon on that street
  const q = prey();
  if (!q) return practice(LESSON[0]);
  fight({ i: q.i, o: q.o, l: 1 }, null, { ...LESSON[0], L: lesson(q.i, R.lone('cannon', 1)), W: [] });
}
function gangOn(i, list, walls) {
  // the first visit you get: one squad of Dozer's that your one cannon can just handle, on any block. They come from where you can see them, and it is neither over at once
  // nor drags on. Worked out beforehand, like every attack
  const q = open().find((q) => q.o === 1) || { i, o: 1 };
  for (const w of [5, 4, 3, 2.2, 1.5, 0.9, 0.4]) {
    let h = null,
      m = 1e9;
    for (let n = 0; n < 9; n++) {
      const e = R.onYou(s, { i: q.i, o: 1 }, list, Date.now(), i + n, 1, walls, { live: 1 });
      Object.assign(e, { crew: { goon: 1 }, gear: 0, w, guards: [], drops: [{ ...e.drops[0], k: 'goon', t: 3 }] });
      const r = R.play(e.list, e);
      if (!r.u.length || r.stars || r.pct || r.time > 45 || r.b.some((b) => b.hp < b.max * 0.3)) continue;
      const v = Math.abs(r.time - 13) + Math.max(0, e.drops[0].y - list[0].y + 12) * 0.25;
      if (v < m) {
        m = v;
        h = e;
      }
    }
    if (h) return h;
  }
  return null;
}
function gang() {
  const list = mine(),
    h = gangOn(s.home, list, mw.P);
  if (!h) return GD.skip(); // not on this block
  replay(h, {
    tut: 1,
    list,
    M: { taunts: [{ at: 'start', o: 1, text: 'Hey, NEW guy! Nice house! We’ll TAKE it!' }, { at: 'over', o: 1, text: 'They have a CANNON? Since WHEN? Kyle! Truck!' }] },
    head: { small: 'Attacking you', name: 'Dozer', sub: esc(street(s.home)), ic: `<img src="${PH.faceOf(1, 'mad')}" alt="">`, end: 'Skip' },
  });
}
function swap(q) {
  // another game on the same map
  s = q;
  names.clear();
  F.forget();
  sel = wsel = placing = null;
}
function school() {
  // the guide for somebody who already has a street: the same block with nothing on it yet. Your own game waits, and nothing of this is saved
  if (s.off) wake();
  save();
  const o = s;
  own = o;
  swap({ ...R.fresh(Date.now()), w: { n: 0, p: [] }, home: o.home, at: o.at, code: o.code, st: o.st, sq: o.sq, test: o.test, gate: 1, tut: 'start' });
  s.b.push({ id: s.id++, k: 'hq', l: 1, lot: 0, end: 0, from: 0, got: 0 });
  ready(1);
  shut();
  refresh();
  home();
}
function begin() {
  // the first squad is on the ground: that is when a promise is broken and a favour is used up
  raid.went = 1;
  if (!raid.M) return;
  if (raid.up && raid.up.n) RP.spend(s);
  PH.news(raid.cv || raid.sp ? PL.ambushed(s, raid.q.o, Date.now()) : PL.began(s, raid.q, Date.now()));
  quiet();
  taunt('start');
  if (raid.M.ally) friends(raid.M.ally);
  if (raid.M.dark || raid.M.blind) taunt('dark');
}
function friends(A) {
  // squads that came along with you: they start from the far side of the street
  const { r, q } = raid,
    o = A.o || A.by || 5,
    [x, y] = r.mid,
    u = r.u.find((v) => !v.side),
    a = u ? Math.atan2(y - u.y, x - u.x) : 0;
  R.pals(o, Math.min(6, q.l || 1), A.n).forEach((k, i) => {
    const e = a + (i - (A.n - 1) / 2) * 0.3;
    let d = 20;
    while (d < 600 && R.inZone(r.zone, x + Math.cos(e) * d, y + Math.sin(e) * d)) d += 3;
    R.drop(r, k, x + Math.cos(e) * (d + 3), y + Math.sin(e) * (d + 3), o);
  });
  if (A.turn) raid.al = { o, t: A.turn };
}
function leave() {
  // everything about the battle comes off the map
  raid = null;
  RP.fighting(null);
  if (history.state && history.state.raid) history.back();
  quiet();
  RU.close();
  D.close();
  D.setPlates([]);
  D.reach([]);
  D.zone();
  towers(s.home);
  hooks.jolt = hooks.hush = 0;
}
function stop(key) {
  // the red button, the phone's own Back, or Escape. Returns 1 when that brought you back to your street
  const { r, h, free: f, live } = raid;
  if (raid.done) return 0;
  if (h && live && key && !raid.sure) {
    raid.sure = 1;
    RU.news(`${key} again to leave the rest to them.`, '', 4000, 5);
    setTimeout(() => raid && (raid.sure = 0), 4000);
    return 0;
  }
  if (f && f.tape) {
    finish();
    return 0;
  }
  if (h) {
    // leave it to them: the rest of the fight is worked out at once
    while (live && !r.over) {
      R.script(r, h);
      R.step(r);
    }
    finish();
    return 0;
  }
  if (raid.went) {
    if ((!f || f.buddy) && !raid.sure) {
      raid.sure = 1;
      RU.news(`${key || 'Tap End battle'} again to stop here. You keep your stars${f ? '' : ' and what you took'}.`, '', 4000, 5);
      setTimeout(() => raid && (raid.sure = 0), 4000);
      return 0;
    }
    r.over = true;
    if (raid.rec) raid.rec.push([r.n, 'e']);
    return 0;
  }
  leave();
  if (visit) return (yard(), BU.land(), 0);
  if (f && f.guide) s.learned = 1;
  home();
  return 1;
}
// The phone's own Back has to mean the same as the red button, or it would throw you out of the game in the middle of a fight
let stepping = 0;
function step2back() {
  if (stepping) stepping = clearTimeout(stepping);
  stepping = setTimeout(() => {
    stepping = 0;
    if (!raid || raid.done) return;
    if (!(history.state && history.state.raid)) history.pushState({ raid: 1 }, '');
    raid.back = 1;
  }, 450); // the town map needs a moment to take its own step back first. Until then a step back is not about this fight
}
addEventListener('popstate', () => {
  if (!raid || raid.done || !raid.back || (history.state && history.state.raid)) return;
  raid.back = 0;
  if (stop('Go back') === 1) (save(), refresh());
  else step2back();
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !raid && s && !LU.isOn() && !PH.isOn() && !ST.isOn()) {
    // on a computer Escape shuts whatever is open, one thing at a time
    const x = document.querySelector('[data-a=cancel]') || (!sheet.hidden && sheet.querySelector('[data-a=close]'));
    if (x) x.click();
    else if (sel || wsel) ((sel = wsel = null), refresh());
    return;
  }
  if (e.key !== 'Escape' || !raid || raid.done) return;
  if (RU.letgo()) return; // first it lets go of whoever you had picked
  if (stop('Press Escape') === 1) (save(), refresh());
});
if (history.state?.raid || history.state?.globe) history.replaceState(null, ''); // the page was loaded again in the middle of one
const standing = () => ({ id: 'raid', o: raid.h ? 0 : raid.q.o, P: raid.W.map((p, i) => (raid.r.w[i].hp > 0 ? p : { ...p, l: 0 })) });
function juicy() {
  // bonus lots a rival is using, shown before you go in
  if (raid.cv) return;
  const { q, r, free } = raid,
    done = free ? [] : (s.paidx || {})[q.i] || [];
  D.setPlates(
    r.b
      .map((b, n) => ({ b, e: !done.includes(n) && !visit && R.extra(q.x ?? (q.l || 1), b) }))
      .filter((v) => v.e || (v.b.bo && v.b.range))
      .map(({ b, e }) => ({
        x: b.x,
        y: b.y,
        h: 26,
        html: `<div class="bon t fit" style="--c:${C.BONUS[b.bo.t].col}">${I[BI[b.bo.t]]}<b>${e ? `+${n0(e.n)}` : gain(b.bo)}</b><small>${C.BONUS[b.bo.t].name}</small></div>`,
      })),
  );
}
const looks = (b, n) => {
  // how it stands right now. The other side cannot see a trap until it goes off, or a hidden gun until it comes up
  const q = raid.r.b[n];
  if (q.deco) return { k: b.k };
  if (q.trap) return { k: q.went ? (b.k === 'mine' ? 'crater' : 'pit') : b.k, gone: !raid.h && !q.lit && !(raid.M && raid.M.show) && !(raid.free && raid.free.tape) };
  return { k: q.down && !raid.h && !(raid.free && raid.free.tape) ? 'empty' : b.k, dead: q.hp <= 0 };
};
const land = () => (s.L && LL.hasTown() ? LL.land(s) : null);
function redrawBase() {
  if (raid.h) {
    D.show(
      raid.list.map((b, n) => ({
        gid: `r${n}`,
        i: s.home,
        o: 0,
        l: b.l,
        lot: b.lot,
        up: null,
        ...looks(b, n),
      })),
      new Map([[s.home, 0], ...s.took.map((i) => [i, 0])]),
      [standing()],
      land(),
    );
    return;
  }
  const { q, r } = raid,
    O = new Map(raid.cv ? [] : [[s.home, 0], ...s.took.map((i) => [i, 0]), [q.i, q.o]]);
  if (raid.cv) return D.show(s.b.filter((b) => b.l).map((b) => ({ i: s.home, o: 0, k: b.k, l: b.l, lot: b.lot, up: null })), O, [{ id: 'me', o: 0, P: mw.P }], land()); // only your own street stands there, and no coloured lines run down the road
  D.show(
    [
      ...s.b.filter((b) => b.l).map((b) => ({ i: s.home, o: 0, k: b.k, l: b.l, lot: b.lot, up: null })),
      ...raid.list
        .map((b, n) => ({
          gid: `r${n}`,
          i: q.i,
          o: q.o,
          l: b.l,
          lot: b.lot,
          up: null,
          ...looks(b, n),
        }))
        .filter((b) => !b.gone),
    ],
    O,
    [{ id: 'me', o: 0, P: mw.P }, standing()],
    land(),
  );
}
function lean(dt) {
  // OURS: once everybody is in, the camera moves in on the fighting by itself and goes along with it, in a few slow moves. Everyone of yours stays in the picture.
  // It waits while you pick or aim, and the first time you move the map yourself it is yours for good
  const { r, h } = raid,
    e = (raid.seat ||= { hands, t: 0, wait: 1.5, far: window.pcw.goal.d });
  if (e.off || raid.cv || raid.tut || raid.g !== undefined || r.over || still.matches) return;
  if (hands !== e.hands) return void (e.off = 1);
  if (e.to) {
    if (!RU.atRest()) return;
    e.t = Math.min(1, e.t + dt / 2.2);
    const k = e.t * e.t * (3 - 2 * e.t),
      at = (q) => e.from[q] + (e.to[q] - e.from[q]) * k;
    flyTo({ x: at('x'), y: at('y'), d: at('d') });
    if (e.t >= 1) {
      e.to = null;
      e.wait = 2.5;
    }
    return;
  }
  if ((e.wait -= dt) > 0) return;
  e.wait = 0.5;
  const P = [],
    n = r.u.filter((u) => !u.side).length;
  if (n !== e.n) Object.assign(e, { n, nt: r.time });
  if (!RU.atRest() || (h ? r.time < 9 : r.time - e.nt < (RU.allIn() ? 2 : 7))) return; // you may want to keep a few back
  for (const u of r.u) {
    if (u.side || !R.here(u) || u.st === 'run') continue;
    P.push(u);
    if (u.t && u.st === 'fight') P.push(u.t);
  }
  if (P.length < 2) return;
  let L = P;
  if (phone()) {
    // there is no room for everybody on a small screen: it goes where most of them are, and stays there until there is clearly more to see somewhere else
    const near = (q) => P.filter((o) => Math.hypot(o.x - q.x, o.y - q.y) < 48),
      much = (q) => near(q).length * (e.mid && Math.hypot(q.x - e.mid.x, q.y - e.mid.y) < 45 ? 1.6 : 1);
    e.mid = P.reduce((m, q) => (much(q) > much(m) ? q : m));
    L = near(e.mid);
  }
  // more room ahead of them than behind
  const g = window.pcw.goal,
    to = shot(L.flatMap((q) => [{ x: q.x - 26, y: q.y - 24 }, { x: q.x + 26, y: q.y + 52 }]), RU.flat() ? 66 : phone() ? 118 : 96, innerHeight - (RU.flat() ? 100 : phone() ? 290 : 200), phone() ? 260 : 210, phone() ? Math.min(430, e.far) : e.far, 1);
  if (Math.abs(to.d / g.d - 1) < 0.13 && Math.hypot(to.x - g.x, to.y - g.y) < g.d * 0.12) return; // close enough: it does not fidget
  e.from = { x: g.x, y: g.y, d: g.d };
  e.to = to;
  e.t = 0;
}
let last = null;
const still = matchMedia('(prefers-reduced-motion: reduce)');
function stepped(r) {
  // what one step of the fight changed on the map. true = something fell
  SND.battle(r);
  for (const q of r.shots) D.shot(q);
  for (const e of r.ev) D.ev(e, r);
  RU.stepped();
  for (const b of r.sprung || [])
    if (b.k === 'mine' && !b.lit) {
      D.fall(b.x, b.y);
      D.boom(b.x, b.y);
    } else D.dust(b.x, b.y);
  for (const b of r.boom) D.boom(b.x, b.y);
  for (const b of r.broke) D.dust(b.x, b.y);
  for (const b of r.fell) D.fall(b.x, b.y);
  if (raid.M) {
    // what gets shouted
    if (raid.cv) for (const e of r.ev) ['bus', 'past', 'away'].includes(e.k) && taunt(e.k);
    else if (r.pct >= 50) taunt('half');
    if (!raid.h && !raid.cv && r.b[0].hp <= 0) taunt('house');
    if (r.ev.some((e) => e.k === 'boss' && r.u[e.u].o)) taunt('boss');
  }
  if (raid.al && r.time >= raid.al.t && !r.over) {
    taunt('turn');
    R.turn(r, raid.al.o);
    raid.al = null;
  }
  return !!((r.sprung && r.sprung.length) || r.boom.length || r.broke.length || r.fell.length);
}
const pace0 = () => {
  // the speed you picked last time
  try {
    return +localStorage.getItem('pcw-pace') === 2 ? 2 : 1;
  } catch {
    return 1;
  }
};
function loop(now) {
  if (!raid) return;
  const { r } = raid,
    dt = Math.min(0.25, (now - (raid.last || now)) / 1000), // a slow phone draws fewer pictures, but the fight runs just as fast
    t = raid.pause || raid.stop ? 0 : dt * RU.pace(dt); // slower while you decide, faster when you ask for it
  raid.last = now;
  if (raid.went && !r.over && t) {
    raid.acc += t;
    let fell = false,
      n = 0;
    while (raid.acc >= R.STEP && !raid.pause && !r.over) {
      raid.acc -= R.STEP;
      if (raid.h) R.script(r, raid.h);
      if (raid.free && raid.free.tape) R.again(r, raid.free.tape, raid.free.at, raid.g0);
      if (r.over) break;
      R.step(r);
      fell = stepped(r) || fell;
      n++;
    }
    if (fell) redrawBase();
    const first = raid.live && raid.h.drops[0];
    if (n && !raid.pause && !raid.cv)
      D.setPlates([
        ...(first && r.time < first.t + 1.5 ? [{ x: first.x, y: first.y, h: 0, far: 9000, cls: 'mk foe', html: `<div class="t">${R.BOSS[raid.h.o - 1]} comes from here</div><div class=ping></div>` }] : []),
      ]);
  }
  if (raid.cv && !raid.done) {
    follow();
    tags(Math.min(1, raid.acc / R.STEP));
  }
  if (raid.went) lean(dt);
  hooks.jolt = still.matches ? 0 : D.kick();
  try {
    D.draw(r, t, Math.min(1, raid.acc / R.STEP));
    RU.frame(now);
  } catch (e) {
    // a mistake in a drawing must never freeze a fight
    if (!raid.oops) console.error(e);
    raid.oops = 1;
  }
  if (r.over && !raid.done) {
    raid.done = performance.now();
    taunt('over');
    const me = raid;
    setTimeout(() => raid === me && finish(), raid.tut ? 3600 : still.matches ? 1500 : 2300); // whoever won has a moment to cheer
  }
  spin();
}
const star = (on, big) => `<span class="slot ${big ? 'mid3' : ''}">${starIn(0)}${on ? `<i class=ring></i>${starIn(1)}` : ''}</span>`; // the empty place is there from the start, the star lands in it (after.js)
const starIn = (on) =>
  `<svg class="${on ? 'on' : ''}" viewBox="0 0 100 100"><path d="M50 4L63 36 97 39 71 61 79 95 50 77 21 95 29 61 3 39 37 36z" fill="${on ? 'url(#sg)' : '#1d1a18b0'}" stroke="${on ? '#5d6577' : '#0008'}" stroke-width="4" stroke-linejoin="round"/>${on ? '<path d="M50 14L58 40 86 43 66 60 50 50 34 60 14 43 42 40z" fill="#fff" opacity=".45"/>' : ''}</svg>`;
const BEAT = {
  cannon: 'It shoots one at a time. Send your tough ones in first so it wastes its shots on them.',
  tower: 'It reaches a long way. Put your tough ones in front and go for it early.',
  coil: 'It hits a whole group at once. Send people in small bunches from different sides, and get right beside it, where it cannot shoot.',
  mg: 'It mows down people but hardly scratches a truck. Send trucks at it first, or shoot it from far off with rifles.',
  hid: 'It hides until someone gets close. Send one small squad ahead to bring it up, then swarm it.',
  mine: 'You cannot see it coming. Send one small squad ahead to set it off before the crowd gets there.',
  spikes: 'It only catches wheels. Send people ahead of your trucks, or come in from another side.',
  '@goon': 'Shoot them from far off with rifles, or drop the plane on them while they stand together.',
  '@sparky': 'They go down fast when somebody gets close. Send quads round the side.',
  '@ice': 'Bullets bounce off it. Rockets go right through, and so does the plane.',
  '@rocket': 'Get to them first. Quads and rifles make short work of them.',
  '@pirate': 'They go for your rifles. Keep a crowd right beside them.',
  '@drone': 'Rifles, shotguns and you yourself can shoot up. Trucks and rockets cannot.',
  '@wb': 'They only want your walls, and whoever stands next to one when it goes up is in trouble. Shoot them while they run.',
  '@medic': 'Take the medics out first, or the rest keeps getting up again.',
  '@boss': 'Send three squads at him at once. When he goes down, his whole gang loses heart.',
};
const part = (t, h, c = '') => `<section class="eb ${c}"><h3 class=t>${t}</h3>${h}</section>`,
  line2 = (w, v, x = '') => `<div class="er ${x}"><span>${w}</span>${v}</div>`,
  sum = (c, o) => `<b class=t>${n0(c)}${I.cash}</b><b class=t>${n0(o)}${I.oil}</b>`;
const there = (u) => u.hp > 0 && u.st !== 'gone' && u.st !== 'run',
  men = (L, f) => L.reduce((n, u) => n + f(u), 0),
  top = (L) => L.filter((u) => u.did).sort((a, b) => b.did - a.did)[0],
  named = (u, us) => (u.side === undefined ? `${us ? 'Your' : 'Their'} level ${u.l} ${R.NAME[u.k].toLowerCase()}` : u.k === 'boss' ? (u.o ? R.BOSS[u.o - 1] : 'You') : `${us ? 'Your' : 'Their'} ${RU.crowd(u.k, u.g)}`),
  shown = (u) => (u.side === undefined ? pc(u.k, u.l, 0) : pc('@' + u.k, u.k === 'boss' ? u.o : u.g)),
  downs = (u) => (u.kills ? `${u.kills} squad${u.kills > 1 ? 's' : ''}` : '');
function result(r, side, win, X) {
  // Clash's result screen first (stars on a ribbon, damage, loot, bonus), then what changed, how every squad did, what stopped you and one next step.
  // side 1 = it was your own street
  const W = r.b.filter((b) => !b.trap),
    f = W.filter((b) => b.hp <= 0).length,
    home = r.b[0].hp <= 0,
    left = `${Math.ceil((100 * r.b[0].hp) / r.b[0].max)}% left standing`,
    st = (on, t, a, b) => `<div class="${on === !side ? 'yes' : on ? 'bad' : ''}"><i>${on ? '★' : '☆'}</i><span>${t}<small>${on ? a : b}</small></span></div>`;
  const why = X.why ? X.why : side
    ? `<div class=ew>${st(r.pct >= 50, 'Half your base', 'They got it', `${W.length - f} of ${W.length} still up`)}${st(home, 'Your house', 'They got it', left)}${st(r.pct === 100, 'Everything', 'They got it', 'Not even close')}</div>`
    : `<div class=ew>${st(r.pct >= 50, 'Half the base', 'Done', `${Math.ceil(W.length / 2) - f} more to wreck`)}${st(home, 'Their house', 'Done', left)}${st(r.pct === 100, 'Everything', 'Done', `${W.length - f} still standing`)}</div>`;
  const U = r.u.filter((u) => u.side === side && !u.o),
    off = U.filter((u) => u.hp > 0 && !there(u)).length,
    best = top(U);
  const crew = part(
    side ? 'Your guards' : 'Your crew',
    `<div class=e3><span><b class=t>${men(U, (u) => R.MEN[u.k])}</b>${side ? 'stood guard' : 'went in'}</span><span><b class="t good">${men(U.filter(there), R.heads)}</b>still standing</span><span><b class="t bad">${off}</b>squad${off === 1 ? '' : 's'} ran off</span></div><div class="pors sqs">${U.map(
      (u) => `<div class="por ${there(u) ? 'up' : u.hp > 0 ? 'ran' : 'out'}">${pc('@' + u.k, u.k === 'boss' ? 0 : u.g)}${u === best ? '<i class=t>★</i>' : ''}<b class=t>${u.hp <= 0 ? '' : R.MEN[u.k] > 1 ? `${R.heads(u)}/${R.MEN[u.k]}` : `${Math.ceil((100 * u.hp) / u.max)}%`}</b><u class=t>${there(u) ? 'Up' : u.hp > 0 ? 'Ran' : 'Out'}</u></div>`,
    ).join('')}</div>${best ? `<p><b>${named(best, 1)}</b> did the most${downs(best) ? ` and took out ${downs(best)}` : ''}.</p>` : ''}<p class=allb>Everyone is back and ready for the next battle.</p>`,
  );
  const worst = top([...(side ? [] : r.b), ...r.u.filter((u) => u.side !== side)]),
    tip = (G, t, x, us) => part(t, `<div class=es>${us ? shown(G) : G.side === undefined ? pc(G.k, G.l, 1) : shown(G)}<p><b>${named(G, us)}</b> ${x}</p></div>`),
    was = (G) => (G.side === undefined || G.k === 'boss' || G.k === 'ice' ? 'was' : 'were'),
    gun = side ? top(r.b) : null;
  const stop = worst
    ? tip(worst, side ? 'What hurt you most' : r.stars > 2 ? 'What hurt you most' : 'What stopped you', `${was(worst)} your biggest problem${downs(worst) ? ` and took out ${downs(worst)}` : ''}. ${BEAT[worst.side === undefined ? worst.k : '@' + worst.k] || ''}`, 0)
    : !side && r.time >= R.TIME && r.pct < 100
      ? part('What stopped you', '<p>The clock. Send more people sooner, from more than one side.</p>')
      : '';
  const guns = gun ? tip(gun, 'Your best gun', downs(gun) ? `stopped ${downs(gun)}.` : 'did the most of them all.', 1) : '';
  card(
    '',
    `<div class=endl><div class=rib><svg width=0 height=0 style="position:absolute"><linearGradient id=sg x1=0 y1=0 x2=0.6 y2=1><stop offset=0 stop-color="#fff"/><stop offset=.55 stop-color="#d5dbe6"/><stop offset=1 stop-color="#98a2b4"/></linearGradient></svg><div class=trio>${star(r.stars > 0, 0)}${star(r.stars > 1, 1)}${star(r.stars > 2, 0)}<div class="tot t"><small>${X.tot ? X.tot[0] : side ? 'Damage done' : 'Total damage'}</small>${X.tot ? X.tot[1] : `${r.pct}%`}</div></div><svg class=rb viewBox="0 0 400 110"><path d="M4 22L70 34V104L4 92 26 58z M396 22L330 34V104L396 92 374 58z" fill="var(--r2)" stroke="#17110b" stroke-width="4" stroke-linejoin="round"/><path d="M44 18Q200 66 356 18V78Q200 124 44 78z" fill="var(--r1)" stroke="#17110b" stroke-width="4" stroke-linejoin="round"/><path d="M50 27Q200 74 350 27" stroke="#fff" stroke-width="4" fill="none" opacity=".45"/></svg><b class="vic t">${win}</b></div>${X.word || ''}${why}</div><div class=endr><div class=eg>${X.got}${crew}${X.change || ''}${guns}${stop}</div>${X.extra || ''}</div><div class=ef>${X.next ? `<p class=nx><b>Next:</b> ${X.next}</p>` : ''}<div class=btns>${X.btns}</div></div>`,
    `endc ${r.stars ? (side ? 'lost' : 'won') : side ? 'won' : 'lost'}`,
  );
  AF.play(sheet, r.stars, (k, n) => (side && k === 'star') || SND.ui(k, n));
}
const lastWord = (T, at, o, mad) => {
  // what their Boss has to say about it
  const y = (T || []).find((q) => q.at === at);
  return y ? `<div class=eq style="--c:${face(o)}"><img src="${PH.faceOf(o, mad ? 'mad' : 'glad')}" alt=""><p>${esc(y.text)}</p></div>` : '';
};
function gateCard(r, h) {
  // how your own street came out of it
  const ok = !h.stars,
    safe = s.shield - Date.now(),
    back = open().some((q) => q.i === h.i);
  result(r, 1, ok ? 'You held them' : 'They got in', {
    got: part('What they took', h.cash + h.oil > 0 ? `${line2('Gone', sum(h.cash, h.oil), 'all')}<p>Everything is standing again.</p>` : '<p>Nothing at all. They went home with empty trucks.</p>'),
    word: lastWord(h.M && h.M.taunts, ok ? 'win' : 'lose', h.o, ok),
    extra: safe > 0 ? `<p class="sh shx">${I.sh}<b>Shield on.</b> Nobody can hit you for ${time(safe / 1000)}.</p>` : '',
    next: back ? `Pay ${R.BOSS[h.o - 1]} a visit at ${esc(street(h.i))}.` : ok ? 'Make your guns a level stronger before the next one.' : 'Put a gun next to your house, and send your squads to meet them.',
    btns: `${back ? `<button class="go red" data-a=scout data-i=${h.i}>Get even</button>` : ''}<button class="go grey" data-a=replay data-n=0>Watch it again</button><button class=go data-a=home>Return home</button>`,
  });
}
const prize = (t, g, note) =>
  part(
    t,
    `${line2('Taken from them', sum(g.cash, g.oil))}${line2('Win bonus', sum(g.bcash, g.boil))}${line2('Total', sum(g.cash + g.bcash, g.oil + g.boil), 'all')}${note ? `<p>${note}</p>` : ''}`,
  );
const better = (r) =>
  r.stars === 0
    ? 'Go again. Tough ones first, then the rest right behind them.'
    : r.stars === 1
      ? `One more star and the street is yours. ${r.b[0].hp > 0 ? 'Go for their house.' : 'Wreck half the base.'}`
      : r.stars === 2
        ? 'The last star is for wrecking everything.'
        : '';
let ending = false; // the result is on its way: whatever else there is to say waits for it
function finish() {
  if (!raid) return;
  ending = true;
  setTimeout(() => (ending = false));
  const { h, free: F, r, q, crew: C, gear, M, live } = raid,
    was = raid;
  AF.take();
  leave();
  if (was.cv) return looted(was);
  if (was.sp) return grabbed(was);
  if (F && F.buddy) {
    yard();
    if (!F.tape) SND.scene(r.stars ? 'win' : 'lose');
    return BU.over(r, was);
  }
  if (h) {
    home();
    if (live) {
      R.settleHit(s, h, r, live.list, Date.now());
      if (live.tut) s.gh = (s.gh || 0) + 1; // the Fixer's own lesson, not a real visit
      SND.scene(h.stars ? 'lose' : 'win');
      if (!live.tut) PH.news(PL.hit(s, h, Date.now()));
      save();
    }
    refresh();
    if (live && live.tut) {
      h.low = Math.min(...r.b.map((b) => b.hp / b.max)); // how close it was
      GD.tick(); // the Fixer has something to say about it
      return;
    }
    if (live) gateCard(r, h);
    else {
      at = 'log';
      lg = 'def';
      targets();
    }
    return;
  }
  SND.scene(r.stars ? 'win' : 'lose');
  const win = r.stars ? 'Victory' : 'Defeat',
    note = r.stars ? (r.pct < 70 ? 'The win bonus is full from 70% damage.' : '') : 'One star or more pays a win bonus on top.';
  if (F) {
    if (F.guide && r.stars) s.learned = 1;
    if (F.n !== undefined && r.stars) s.lesson = [...new Set([...(s.lesson || []), F.n])];
    save();
    refresh();
    last = F;
    result(r, 0, win, {
      got: prize('You would have won', R.spoil(q.l || 1, r), 'This was practice, so nothing was won or lost.'),
      extra: F.guide
        ? `<div class=rules><div>${pc('@ice', 0)}<span>Tough first, so the guns shoot at them.</span></div><div>${pc('@goon', 0)}<span>Then the crowd, right behind.</span></div><div>${pc('@sparky', 0)}<span>Rifles last, from farther back.</span></div><div>${pc('@boss', 0)}<span>Tap a squad any time to tell it what to do.</span></div></div>`
        : '',
      next:
        r.stars > 1
          ? 'You are ready for a real street.'
          : better(r).replace('One more star and the street is yours.', 'Two stars take a street.'),
      btns: `${r.stars ? '<button class="go red" data-a=raid>Raid a real street</button>' : ''}${s.test && !F.guide ? '<button class="go red" data-a=bench>Change the test</button>' : ''}<button class="go grey" ${F.guide ? 'data-a=learn' : 'data-a=again'}>Do it again</button><button class=go data-a=home>Return home</button>`,
    });
    return;
  }
  if (was.lead) s.learned = 1;
  const g = R.settle(s, q.i, q.x ?? q.l, r),
    T = LL.after(s, q.i, r.stars); // what it did for the town
  PH.news(PL.after(s, q, { ...PL.facts(r), cash: g.cash + g.bcash, oil: g.oil + g.boil }, Date.now()));
  s.log = [
    {
      i: q.i,
      o: q.o,
      l: q.l,
      stars: r.stars,
      pct: r.pct,
      cash: g.cash + g.bcash,
      oil: g.oil + g.boil,
      crew: Object.fromEntries(Object.keys(C).map((k) => [k, C[k] - r.left[k]])),
      gear,
      at: Date.now(),
    },
    ...(s.log || []),
  ].slice(0, 10);
  save();
  refresh();
  const all = rivals().length + 1,
    held = s.took.length + 1,
    to = open().find((o) => o.l >= q.l) || open()[0],
    full = g.lost.length
      ? brim(g.lost, `${g.cash + g.oil ? 'some' : 'all of it'} was left behind`)
      : g.was
        ? `You had already taken ${g.was}% of what this street holds.`
        : note;
  const change =
    LU.endPart(T) ||
    part(
      g.took ? 'Street taken' : 'The neighbourhood',
      `<p>${g.took ? `<b>${esc(street(q.i))} is yours now.</b>` : s.took.includes(q.i) ? `<b>${esc(street(q.i))}</b> is already yours.` : `<b>${esc(street(q.i))}</b> is still ${R.BOSS[q.o - 1]}'s. Two stars take it.`}</p><div class=res2><i style="width:${(100 * held) / all}%"></i></div><p>You hold ${held} of the ${all} streets around you.</p>`,
    );
  result(r, 0, win, {
    got: prize(r.stars ? 'You won' : 'You got away with', g, full),
    change,
    word: was.lead ? GD.word(r) : lastWord(M && M.taunts, r.stars ? 'win' : 'lose', q.o, r.stars),
    next: GD.on()
      ? '' // the Fixer is still on the line
      : g.took
        ? to
          ? `Attack ${esc(street(to.i))}, level ${to.l}.`
          : 'Every street around you is yours.'
        : T && T.saved
          ? 'Take one back from them.'
          : better(r) || 'Pick another street.',
    btns: was.lead ? '<button class=go data-a=home>Return home</button>' : `${g.took ? (to ? `<button class="go red" data-a=scout data-i=${to.i}>Attack the next street</button>` : '') : `<button class="go red" data-a=scout data-i=${q.i}>Attack again</button>`}<button class=go data-a=town>See the town</button><button class=go data-a=home>Return home</button>`,
  });
}
hooks.tap = (px, py) => {
  if (visit && !raid) return true;
  if (s && !raid && !placing && !LU.isOn() && !ST.isOn() && (sheet.hidden || !/endc|dock/.test(sheet.className)) && RP.pick(px, py, true)) return true; // right on a pin: it opens, whatever card was open before
  if (!raid && !placing && !LU.isOn() && PH.tapMap(px, py)) return true;
  if (!s) return true;
  if (raid) {
    if (raid.done) {
      if (performance.now() - raid.done > 500) finish(); // no need to wait for the cheering
    } else RU.tap(px, py);
    return true;
  }
  const g = groundAt(px, py);
  if (!g) return true;
  if (LU.isOn()) {
    if (RP.pick(px, py)) return true;
    LU.tap(g);
    return true;
  }
  if (ST.isOn()) {
    ST.tap(g);
    return true;
  }
  if (!sheet.hidden) {
    shut();
    refresh();
    return true;
  }
  if (placing) return true;
  let best = null,
    m = 16;
  for (const b of s.b) {
    const q = D.place(s.home, b.lot),
      e = Math.min(Math.hypot(q.x - g.x, q.y - g.y), Math.hypot(q.x - g.x, q.y - g.y + 14));
    if (e < m) {
      m = e;
      best = b;
    }
  }
  if ((!best || m > 9) && RP.pick(px, py)) return true;
  if (best && best.got >= 20 && !best.end) take(best);
  wsel = null;
  if (!best || Math.hypot(D.lots(s.home)[best.lot].x - g.x, D.lots(s.home)[best.lot].y - g.y) > 10.5) {
    // a wall piece? Only when it is closer than any building
    let e = 4,
      j = -1;
    my().P.forEach((p, i) => {
      const x = p.x2 - p.x1,
        y = p.y2 - p.y1,
        t = Math.max(0, Math.min(1, ((g.x - p.x1) * x + (g.y - p.y1) * y) / (x * x + y * y || 1))),
        v = Math.hypot(p.x1 + x * t - g.x, p.y1 + y * t - g.y);
      if (v < e) {
        e = v;
        j = i;
      }
    });
    if (j >= 0) {
      wsel = { i: j, m: 'side' };
      sel = null;
      refresh();
      return true;
    }
  }
  sel = best;
  if (best) SND.ui('tap');
  if (!best) {
    if (s.L)
      LU.find(s, g, (i) => {
        if (raid || placing || LU.isOn() || !sheet.hidden) return;
        const q = open().find((o) => o.i === i);
        if (q) return scout(q);
        // any other street in town: whose it is, what it pays, and the way in
        if (i >= 0 && i !== s.home && !GD.on()) s.off ? AW.ask() : LU.show(i);
      });
    if (raid || LU.isOn() || !sheet.hidden) return true;
  }
  refresh();
  return true;
};
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-a]');
  if (!e || !s) return;
  const a = e.dataset.a,
    k = e.dataset.k;
  if (a.startsWith('bud-')) return BU.click(a, e);
  if (a.startsWith('sv-')) return SC.click(a);
  if (a.startsWith('pl-')) return RP.click(a, e);
  if (a === 'au-card') return AU.card();
  if (a === 'maps') return MP.open();
  if (a === 'map-go') return MP.click(e.dataset.k);
  if (visit && a === 'close') return BU.close();
  const q = e.dataset.i && s.home >= 0 && (rivals().find((o) => o.i === +e.dataset.i) || (s.L && LL.target(s, +e.dataset.i)));
  if (a !== 'close' && !a.startsWith('w')) wsel = null;
  if (a === 'close') {
    const end = sheet.classList.contains('endc');
    shut();
    if (end) home(); // the red X on a result takes you home as well
  } else if (a === 'gate') {
    if (s.off) wake();
    shut();
    s.gate = 1;
    sel = wsel = placing = null;
    ST.open(true);
  } else if (a === 'shop') {
    sel = null;
    shop();
  } else if (a === 'place') {
    const w = R.why(s, k);
    if (w) toast(w);
    else {
      placing = { k };
      shut();
      survey();
    }
  } else if (a === 'cancel') placing = null;
  else if (a === 'army') {
    at = 'army';
    targets();
  } else if (a === 'log') {
    at = 'log';
    targets();
  } else if (a === 'tab') {
    if (e.dataset.f === 'bt') {
      bt = e.dataset.v;
      shop();
    } else if (e.dataset.f === 'lg') {
      lg = e.dataset.v;
      targets();
    } else {
      at = e.dataset.v;
      targets();
    }
  } else if (a === 'who') who(k);
  else if (a === 'desk') {
    shut();
    sel = null;
    openDesk(
      s.b.find((b) => b.id === +e.dataset.n),
      deskApi,
    );
  } else if (a === 'hire' || a === 'less') {
    const y = (sheet.querySelector('.scr') || {}).scrollTop;
    const w = R.hire(s, k, a === 'less' ? -1 : 1);
    if (w) SND.ui('no');
    s.own = 1;
    if (w) toast(w);
    targets();
    sheet.querySelector('.scr').scrollTop = y;
  } else if (a === 'fill') {
    s.own = 1;
    if (!R.room(s) || (!s.test && !R.bar(s))) toast('Build a camp and an armoury first.');
    else {
      R.fillCamp(s);
      targets();
    }
  } else if (a === 'gohq') {
    shut();
    openDesk(
      s.b.find((b) => b.k === 'hq'),
      deskApi,
    );
  } else if (a === 'fillup') {
    const n = R.fillUp(s, 6, closest());
    save();
    shut();
    refresh();
    home();
    toast(n ? `${n} new things on your block.` : 'Your block is full.');
  } else if (a === 'raise') {
    raise();
    save();
    if (GD.on()) (shut(), home());
    else shop();
    refresh();
    return;
  } else if (a === 'wallpick') {
    shut();
    sel = null;
    wsel = { i: 0, m: 'all' };
    home();
  } else if (a === 'wmode') wsel && (wsel.m = e.dataset.v);
  else if (a === 'wcard') {
    wallCard();
    return;
  } else if (a === 'wup' || a === 'wset') {
    const w = C.strengthen(s, mw.P, picks(), a === 'wset' ? +e.dataset.n : 0);
    SND.ui(w ? 'no' : 'buy');
    if (w) toast(w);
    save();
    paint();
    hud();
    if (!sheet.hidden) wallCard();
    return;
  } else if (a === 'lesson') {
    practice(LESSON[+e.dataset.n]);
    return;
  } else if (a === 'info') {
    openDesk(sel, deskApi);
    sel = null;
  } else if (a === 'school') {
    school();
    return;
  } else if (a === 'learn') {
    practice(LESSON[0]);
    return;
  } else if (a === 'again') {
    practice(last);
    return;
  } else if (a === 'gnext') {
    RU.forward();
    return;
  } else if (a === 'bench') {
    sel = null;
    bench();
  } else if (a === 'bb') {
    benchTap(e.dataset);
    return;
  } else if (a === 'up') {
    const w = R.why(s, sel.k, sel);
    SND.ui(w ? 'no' : 'buy');
    if (w) toast(w);
    else if (R.upgrade(s, sel, Date.now()) && GD.on()) {
      sel.end &&= Date.now();
      R.tick(s, Date.now());
      sel = null;
    }
  } else if (a === 'move') {
    placing = { b: sel };
    sel = null;
    survey();
  } else if (a === 'raid') {
    at = 'raid';
    targets();
  } else if (a === 'nextb') {
    const L = open(),
      i = L.findIndex((o) => o.i === raid.q.i);
    leave();
    scout(L[(i + 1) % L.length]);
    return;
  } else if (a === 'convoy') {
    ambush(road());
    if (raid) return;
  } else if (a === 'scout') {
    if (q) scout(q);
    if (raid) return;
  } else if (a === 'fight') {
    fight(q);
    return;
  } else if (a === 'replay') {
    replay(s.hits[+e.dataset.n]);
    return;
  } else if (a === 'fast') {
    raid.speed = raid.speed > ((raid.h && !raid.live) || (raid.free && raid.free.tape) ? 2 : 1) ? 1 : raid.speed * 2; // a replay goes up to four times as fast
    try {
      localStorage.setItem('pcw-pace', Math.min(2, raid.speed)); // the next fight starts the way you left this one
    } catch {}
    return;
  } else if (a === 'wpause') {
    RU.pause();
    return;
  } else if (a === 'quit') {
    if (stop() !== 1) return;
  } else if (a === 'town') {
    shut();
    sel = null;
    LU.open();
  } else if (a === 'sound') {
    SND.mute(!SND.muted());
    menu();
    return;
  } else if (a === 'hear') {
    toast(SND.demo() ? `A coin, a shot and a bang. Nothing? Turn the volume up${/iPhone|iPad/.test(navigator.userAgent) ? ', and check that your iPhone is not on silent' : ''}.` : 'This browser has no sound.');
    return;
  } else if (a === 'menu') {
    sel = null;
    menu();
  } else if (a === 'off') {
    if (GD.on() || GD.at()) return void toast('Not yet. One thing at a time.');
    sel = null;
    AW.ask();
    return;
  } else if (a === 'leave') {
    AW.go(s, +e.dataset.n, Date.now());
    SND.ui('buy');
    shut();
    save();
    home();
  } else if (a === 'isback') {
    shut();
    wake();
  } else if (a === 'home') {
    shut();
    home();
  } else if (a === 'here') {
    location.reload();
    return;
  } else if (a === 'test') {
    if (away) {
      toast('Go back to your own street first.');
      return;
    }
    if (s.test) {
      const o = read(KEY + '.real');
      if (o) {
        s = C.migrate({ ...o, test: false });
        for (const k in R.CREW) s.crew[k] ??= 0;
        R.shrink(s);
        localStorage.removeItem(KEY + '.real');
      } else s.test = false;
      R.tick(s, Date.now());
      names.clear();
      sel = null;
      shut();
      home();
      toast('Back in your real game.');
    } else {
      try {
        localStorage.setItem(KEY + '.real', JSON.stringify(s));
      } catch {
        toast('Not enough space on this device to make a copy.');
        return;
      }
      s.test = true;
      s.shield = 0;
      C.migrate(s);
      bench();
    }
  } else if (a === 'reset') {
    if (e.dataset.sure) {
      save();
      SC.mark(); // so you can go back to it
      s = C.migrate({ ...R.fresh(Date.now()), test: s.test });
      sel = null;
      names.clear();
      shut();
      D.setPlates([]);
      D.show([], new Map());
      gate0();
    } else {
      e.dataset.sure = 1;
      e.textContent = 'Tap again to wipe it';
      return;
    }
  }
  save();
  if (!raid) refresh();
});
R.ground(D.around);
RU.init({ s: () => s, street: (i) => street(i) });
PH.init({
  s: () => s,
  save: () => save(),
  toast: (t) => toast(t),
  home: () => home(),
  refresh: () => refresh(),
  fight: (q) => scout(q),
  // the closest street to attack: one of a gang's, any (o = 0), or this very one
  spot: (g) => (raid || !s.b.some((b) => b.l) ? null : open().find((q) => (g.i !== undefined ? q.i === g.i : !q.def && (!g.o || q.o === g.o)))) || null,
  flyTo,
  ui: (n, o) => SND.ui(n, o),
});
AW.init({ s: () => s, card: (...a) => card(...a), face: () => PH.faceOf(4, 'calm'), street: (i) => esc(street(i)) });
HK.cheer(TOWN.team);
PL.hook.game = HK.on;
PL.hook.soon = HK.soon;
LU.init({
  s: () => s,
  save: () => save(),
  toast: (t) => toast(t),
  home: () => home(),
  refresh: () => refresh(),
  fight: (q) => scout(q),
  fresh: () => names.clear(),
  badge: (s, i) => ST.badge(s, i),
  maps: () => MP.open(),
  warm: () => MP.warm(),
  over: () => !sheet.hidden && (shut(), true), // a page on top of the map goes first
});
const SKY = ['night', 'day', 'clock'],
  skyKey = 'pcw-sky',
  skyBtn = document.createElement('button'),
  SUN = '<circle cx="12" cy="12" r="5.200" fill="#ffd23f" stroke="#17110b" stroke-width="1.200"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" stroke="#ffd23f" stroke-width="2.200" stroke-linecap="round"/>',
  SKYPIC = {
    day: `<svg viewBox="0 0 24 24" aria-hidden=true>${SUN}</svg>`,
    night: '<svg viewBox="0 0 24 24" aria-hidden=true><path d="M20 14.500A8.800 8.800 0 0 1 9.500 4 8.800 8.800 0 1 0 20 14.500z" fill="#cfe0ff" stroke="#17110b" stroke-width="1.200"/></svg>',
    clock: `<svg viewBox="0 0 24 24" aria-hidden=true>${SUN}<path d="M7 21.500a4 4 0 0 1 .4-8 5 5 0 0 1 9.400 1.200A3.500 3.500 0 0 1 17 21.500z" fill="#eef4fb" stroke="#17110b" stroke-width="1.200"/></svg>`,
  };
let sky = localStorage.getItem(skyKey) || 'clock'; // the real sky over Lloyd until you pick another one
function skyNow() {
  setMood(sky === 'clock' ? W.mood() : { time: sky, snow: 0 });
  const t = { night: 'Night', day: 'Day', clock: 'Live' }[sky];
  skyBtn.innerHTML = `${SKYPIC[sky]}<span>${t}</span>`; // a phone shows the picture only
  skyBtn.setAttribute('aria-label', `Sky: ${t}. Tap to change`);
}
skyBtn.id = 'sky';
skyBtn.onclick = () => {
  sky = SKY[(SKY.indexOf(sky) + 1) % 3];
  localStorage.setItem(skyKey, sky);
  skyNow();
  if (sky === 'clock') toast(`${W.read().word}.`);
};
document.body.append(skyBtn);
W.init({ at: TOWN.at, mood: () => sky === 'clock' && skyNow() });
window.airE = W.show({ THREE, scene, cam, uni, lite, on: () => sky === 'clock', flash: (near) => SND.ui('thunder', near) });
SND.shy(() => calmFor() < 450);
SND.init({
  where: (x, y) => {
    // where a place on the map is on the screen, and how close we are to it
    const [px, py] = D.at(x, y),
      a = (px / innerWidth) * 2 - 1,
      b = (py / innerHeight) * 2 - 1;
    return { pan: Math.max(-1, Math.min(1, a)), near: Math.max(0, Math.min(1, 1.25 - 0.3 * Math.hypot(a, b) - cam.d / 1800)) };
  },
  air: () => (sky === 'clock' ? W.read() : { night: sky === 'night' ? 1 : 0, snow: 0, wind: 8, rain: 0 }),
});
setInterval(() => {
  skyBtn.hidden = !!raid || LU.isOn(); // on the town map its place belongs to the town's own buttons
  if (s) SND.scene(raid ? 'fight' : LU.isOn() || s.home < 0 ? 'town' : 'home');
}, 300);
function seat() {
  // every building on a lot of its own, whatever the block looks like
  const N = D.lots(s.home).length,
    U = new Set();
  for (const b of s.b) {
    if (b.lot >= R.FAR && R.TRAP[b.k] && (b.lot - R.FAR) >> 1 < N && !U.has(b.lot)) {
      U.add(b.lot);
      continue;
    }
    if (b.lot >= N || U.has(b.lot)) {
      b.lot = 0;
      while (U.has(b.lot)) b.lot++;
    }
    U.add(b.lot);
  }
}
if (TOWN.city) import('./city.js').then((m) => (city = m));
BU.init({
  s: () => s,
  card: (...a) => card(...a),
  toast: (t) => toast(t),
  street: (i) => street(i),
  ago: (t) => ago(t),
  troops: (C, g) => troops(C, g),
  part: (...a) => part(...a),
  line2: (...a) => line2(...a),
  result: (...a) => result(...a),
  fight: (q, free) => fight(q, free),
  army: () => {
    at = 'army';
    targets();
  },
});
GD.init({
  s: () => s,
  save: () => save(),
  ui: (n, o) => SND.ui(n, o),
  prey: () => prey(),
  gang: () => gang(),
  see: () => ({
    placing: placing && { k: placing.b ? '' : placing.k },
    sheet: sheet.hidden ? '' : `card ${sheet.className}`,
    tab: bt,
    page: at,
    sel: sel ? sel.k : '',
    phone: PH.isOn(),
    town: LU.isOn(),
    busy: !!raid || !!desk || PH.isOn() || LU.isOn() || ST.isOn() || MP.isOn() || !!visit,
  }),
  cover: (k) => {
    // whatever you are short of for this one, he puts on the table. True when he had to
    const b = k === 'hq' && s.b.find((b) => b.k === k),
      r = R.row(k, b ? b.l + 1 : 1),
      w = R.B[k].pay;
    if (s.test || !r || s[w] >= r[0]) return false;
    s[w] = r[0];
    return true;
  },
  seats: (k) => {
    // where he would put it: close to home, and for a store or a pumpjack also the gold lot that pays best without being miles away
    const u = new Set(s.b.map((b) => b.lot)),
      O = bon(s.home),
      N = closest().filter((n) => !u.has(n)),
      g = (k === 'shop' || k === 'pump') && N.filter((n) => C.fits(O[n], k)).slice(0, 4).sort((a, b) => O[b].v - O[a].v)[0];
    return [...N.filter((n) => !O[n]).slice(0, k === 'yard' || k === 'barracks' ? 3 : 1).map((n) => ({ n })), ...(g || g === 0 ? [{ n: g, gold: O[g] }] : [])];
  },
  bare: () => {
    s.w = { n: 0, p: [] }; // you put the walls up yourself, near the end
    bt = 'all';
    at = 'raid';
    home();
  },
  end: (all) => {
    const copy = !!own;
    if (copy) {
      swap(own);
      own = null;
    } else C.migrate(s);
    shut();
    save();
    refresh();
    home();
    toast(copy ? 'You are back on your own street.' : all ? 'The street is yours now. Hold it.' : 'He is in the gear menu if you want him back.');
  },
});
function yard() {
  // a buddy's street with nobody fighting on it
  const { i, L, W } = visit;
  D.show(
    L.filter((b) => !R.TRAP[b.k] || VISIT.mine).map((b) => ({ i, o: 4, k: b.k === 'hid' && !VISIT.mine ? 'empty' : b.k, l: b.l, lot: b.lot, up: null })),
    new Map([[i, 4]]),
    [{ id: 'v', o: 4, P: W }],
  );
  frame(i, L, phone() ? 300 : 230, 620);
  towers(i);
}
function call() {
  // you came here with a link: the street that is in it stands where your own game would be
  visit = {}; // from here on this is not your own game
  visit = BU.arrive(city ? city.mid : [0, 0]);
  if (!visit) return BU.home();
  s = visit.s;
  phone();
  yard();
  setInterval(() => !raid && phone(), 1000);
  setTimeout(() => BU.land(), 700); // a look at it first
}
const gate0 = () => {
  // a new game starts with your postal code, over the middle of town
  flyTo({ x: TOWN.over[0], y: TOWN.over[1], d: TOWN.over[2] });
  ST.open(!!away);
};
MP.init({
  card: (...a) => card(...a),
  toast: (t) => toast(t),
  save: () => save(),
  here: () => shut(),
  ui: (n) => SND.ui(n),
  view: () => tame(s.home >= 0 ? LU.overall() : { x: TOWN.over[0], y: TOWN.over[1], d: 10400 }), // where you come down from the globe
  people: () => LU.people(s),
  town: (ask) => {
    // the town map, as it lies under you right now. ask: is there one?
    if (ask || LU.isOn()) return s.home >= 0 && !away;
    LU.open('next', true);
    return true;
  },
  meet: (q) => {
    if (q.k === 'bud') BU.click('bud-open', { dataset: { f: 'L', n: book().L.findIndex((b) => b.code === q.code) } });
    else if (LU.isOn()) LU.shut();
    else home();
  },
});
hooks.far = () => {
  // pulling the map out further than it goes: from your street you get the town map, from there you rise on into the sky
  if (raid || visit || away || GD.on() || MP.isOn() || placing || desk || !sheet.hidden || PH.isOn() || ST.isOn()) return;
  if (LU.isOn()) MP.open(true);
  else if (s.home >= 0) LU.open('next', true);
};
RP.init({
  card: (...a) => card(...a),
  shut: () => shut(),
  toast: (t) => toast(t),
  save: () => save(),
  refresh: () => refresh(),
  street: (i) => street(i),
  brawl: (p, o) => brawl(p, o),
  aurora: () => AU.on(),
  lights: () => AU.line(),
  face: (o) => face(o),
  mug: (o) => PH.faceOf(o, 'calm'),
  hide: () => visit || own || away || !s || s.home < 0 || GD.early() || ST.isOn() || MP.isOn() || !!placing || !!desk, // not the moment for pins
  town: () => LU.isOn(),
  leave: () => LU.shut(true),
  calm: () => sheet.hidden && !PH.isOn(),
  still: () => !ending && !raid && sheet.hidden && !s.off && !GD.at() && !placing && !desk && !PH.isOn() && !document.hidden,
  get s() {
    return s;
  },
  get raid() {
    return raid;
  },
  R,
  D,
  LL,
  I,
});
AU.init({ card: (...a) => card(...a), live: () => sky === 'clock', hide: () => LU.isOn() || ST.isOn() || MP.isOn() || visit || (!raid && !sheet.hidden), get raid() { return raid; } });
SC.init({ card: (...a) => card(...a), toast: (t) => toast(t), save: () => save(), stop: (v) => (gone = v) });
ST.init({
  ui: (n) => SND.ui(n),
  save: () => SC.offer(),
  saved: (a) => SC.click(a),
  maps: () => MP.open(),
  over: () => !sheet.hidden && (shut(), true),
  toast: (t) => toast(t),
  at: (i) => (i === s.home ? s.at : null), // where your base on a block stands now
  closed: () => {
    if (away) return void location.reload(); // back to where your base stands
    if (s.home >= 0) {
      D.anchor(s.home, s.at); // looking round leaves no trace
      F.forget();
      home();
    }
    save();
    refresh();
  },
  done: (p) => {
    const first = s.home < 0 && !away;
    if (away) {
      s = away;
      away = null;
      for (const k of ['L', 'P', 'hits', 'log']) delete s[k]; // all of that is about streets on the other side of the city
      s.took = [];
      s.beat = {};
    } else if (!first) D.anchor(s.home);
    Object.assign(s, { home: p.i, at: p.at, code: p.code, st: p.st, gate: 1 });
    if (city) {
      s.sq = city.here; // the part of the city this base stands in
      city.stay();
    }
    D.anchor(s.home, s.at);
    F.forget();
    names.clear();
    sel = wsel = placing = null;
    if (first) s.b.push({ id: s.id++, k: 'hq', l: 1, lot: 0, end: 0, from: 0, got: 0 });
    if (first && !Object.values(TOWNS).some((t) => t !== TOWN && (read(t.save) || { home: -1 }).home >= 0)) s.tut = 'ring'; // somebody new: the Fixer rings
    seat();
    save();
    refresh();
    home();
    SND.ui('build');
    toast(first ? `${ST.codeOf(s, s.home) || street(s.home)} is yours. Hold it.` : `Your base stands on ${street(s.home)} now.`);
  },
});
const down = async (d) => {
  // you came zooming down from the globe: this map goes on where the picture on the screen leaves off (globe.js, land)
  const f = grid(),
    o = where(),
    e = document.getElementById('load');
  fall({ x: (d.lon - f.lon) * f.kx - o[0], y: (d.lat - f.lat) * f.ky - o[1], d: d.d, a: 0 });
  for (let n = 0, calm = 0; n < 70 && calm < 3; n++) {
    await new Promise((r) => setTimeout(r, 60));
    calm = restless() ? 0 : calm + 1;
  }
  e.classList.add('gone');
  fall.go();
  setTimeout(() => (e.hidden = true), 900);
};
let asked = 0;
const homeIn = () => {
  // has the land your base stands on come in?
  const v = VISIT && city && [VISIT.base.X - city.mid[0], VISIT.base.Y - city.mid[1]],
    q = VISIT ? null : read(KEY) || read(KEY + '.bak');
  if (VISIT && !city) return inHand(-1e6, -1e6, 1e6, 1e6);
  if (v) return inHand(v[0] - 500, v[1] - 500, v[0] + 500, v[1] + 500);
  if (!q || !(q.home >= 0) || (city && String(q.sq) !== String(city.here))) return true;
  if (!D.sure(q.home)) return false;
  D.anchor(q.home, q.at);
  if (D.worked(q.home) || PN.off || asked > 400) return true;
  asked++ || PN.plan(q.home); // its lots, worked out next door while the houses go up
  return false;
};
hooks.grown = () => {
  // another part of the town has come in: what the game has standing there can be drawn now
  if (!booted || grow) return;
  let n = 0;
  const go = () => {
    if (calmFor() < 250 && n++ < 9) return void (grow = setTimeout(go, 170)); // not in the middle of a move, if that can wait
    grow = 0;
    if (!raid) refresh();
  };
  grow = setTimeout(go, 150);
};
hooks.more = (all) => {
  LL.grown(all);
  if (all) setTimeout(() => (LU.allIn(), RP.allIn()), 60);
  hooks.grown();
};
let booted = false,
  grow = 0;
const curtain = (t0 = performance.now()) => {
  // the picture of the town opens once your street stands on it, not before
  const s1 = performance.now() - t0;
  if (s1 < 6000 && !((s.home < 0 || D.drawn(s.home)) && (sharp() || s1 > 2500) && !cooking())) return void setTimeout(curtain, 30, t0);
  const e = document.getElementById('load');
  if (!window.pcwDrop) e.hidden = true;
  redraw();
  setTimeout(() => {
    try {
      if (navigator.webdriver || raid || !noCard(speed().card) || localStorage.getItem('pcw-told-card')) return;
      localStorage.setItem('pcw-told-card', 1);
      toast('Your browser is not using the graphics card, so the game is slow. Turn on hardware acceleration in the browser settings.');
    } catch {
      /* private window */
    }
  }, 7000);
};
const boot = () => {
  if (!window.pcwReady || !D.ready() || !LU.ready() || (TOWN.city && !city) || !homeIn()) {
    setTimeout(boot, 25);
    return;
  }
  skyNow();
  booted = true;
  setTimeout(curtain, 0);
  if (VISIT) return call();
  s = read(KEY) || read(KEY + '.bak') || R.fresh(Date.now());
  if (city && s.home >= 0 && String(s.sq) !== String(city.here)) {
    // your base stands in another part of the city: this is a look at a place to move it to
    away = s;
    s = R.fresh(Date.now());
  }
  for (const k in R.CREW) s.crew[k] ??= 0;
  first();
  if (TESTING && !s.test) {
    try {
      // only a look at another part of the city: your real game stays what it is
      if (!away) localStorage.setItem(KEY + '.real', JSON.stringify(s));
    } catch {
      /* full: nothing is removed from the save, so it is safe either way */
    }
    s.test = true;
    s.shield = 0;
  }
  for (const k of s.q.splice(0)) s.crew[k]++;
  R.shrink(s); // a crowd from before the strong squads
  ready(((s.home >= 0 && open()[0]) || { l: 1 }).l);
  while (R.used(s) > R.room(s) && Object.keys(s.crew).some((k) => s.crew[k]))
    for (const k in s.crew) if (s.crew[k] && R.used(s) > R.room(s)) s.crew[k]--;
  if (s.test && !away && !read(KEY + '.real'))
    try {
      localStorage.setItem(KEY + '.real', JSON.stringify({ ...s, test: false }));
    } catch {
      /* full */
    }
  const up = s.tut && s.w ? s.w.n : -1;
  C.migrate(s);
  if (up >= 0) s.w.n = up; // you are still going to put them up yourself
  phone();
  keep(city && city.here);
  const drop = window.pcwDrop && window.pcwDrop.k === id ? window.pcwDrop : null;
  if (drop) down(drop);
  if (s.home >= 0) {
    D.anchor(s.home, s.at);
    seat();
    drop ? LU.open() : home();
    if (!s.code && !s.gate)
      setTimeout(() => {
        // once, for a base that was there before we asked
        if (raid || desk || placing || !sheet.hidden || LU.isOn() || PH.isOn() || ST.isOn() || MP.isOn()) return;
        s.gate = 1;
        save();
        card(
          'Your real block',
          `<p>New: type your postal code and your whole base moves to your real street. Nothing in it is lost.</p><button class="go big" data-a=gate>Type my postal code</button><button class="go grey big" data-a=close>Not now</button>`,
        );
      }, 1500);
  } else gate0();
  refresh();
  if (BAD) {
    history.replaceState(null, '', location.pathname);
    setTimeout(() => toast(BU.why(BAD)), 900);
  }
  setInterval(() => {
    if (gone ? dup() : !away && !visit && !own && twice()) return void second();
    if (!raid) {
      refresh();
      if (Date.now() % 5000 < 1000) save();
    }
  }, 1000);
};
boot();
addEventListener('pagehide', () => s && !raid && save());
addEventListener('resize', () => {
  seen = '';
  if (!raid) refresh();
});
window.game = {
  RP,
  AU,
  ST,
  BU,
  GD,
  closest,
  get s() {
    return s;
  },
  get raid() {
    return raid;
  },
  R,
  D,
  RU,
  rivals: () => rivals(),
  foe: (q) => foe(q),
  at: D.at,
  tryLead: () => {
    // for the checks: the raid he walks you through, before and after its buildings moved together
    const q = prey();
    return { i: q.i, crew: LESSON[0].crew, L: lesson(q.i, R.lone('cannon', 1)), was: placed(q.i, R.lone('cannon', 1)) };
  },
  tryGang: (i) => {
    // for the checks: the Fixer's first lesson on any block
    const near = D.lots(i).map((q, n) => [Math.hypot(q.x - D.lots(i)[0].x, q.y - D.lots(i)[0].y), n]).sort((a, b) => a[0] - b[0]),
      h = gangOn(i, placed(i, [{ id: 1, k: 'hq', l: 1, lot: 0 }, { id: 2, k: 'cannon', l: 1, lot: near[1][1] }]), []);
    if (!h) return null;
    const r = R.play(h.list, h);
    return { ok: !r.stars && !r.pct && r.u.length > 0, w: h.w, time: r.time, dy: h.drops[0].y - h.list[0].y, gun: Math.round(r.b[1].hp), n: r.u.length };
  },
};

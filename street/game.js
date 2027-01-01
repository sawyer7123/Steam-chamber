// Postal Code Wars on your street: screens, taps and saving.
import { cam, hold, flyTo, groundAt, hooks, inside, setMood, world, THREE, scene, uni } from './map.js';
import { lite } from './look.js';
import * as W from './weather.js';
import * as SND from './sound.js';
import * as R from './rules.js';
import { job, mini, reachStrip, whoCard } from './units-ui.js';
import * as D from './base.js';
import { I } from './icons.js';
import * as LL from './lloyd.js';
import * as LU from './lloyd-ui.js';
import * as C from './compound.js';
import * as PL from './plot.js';
import * as PH from './phone.js';
import * as BD from './boards.js';
import { closeDesk, desk, draw as drawDesk, wait, fill, openDesk, pc, reachOf } from './desk.js';
const $ = (id) => document.getElementById(id),
  KEY = 'pcw-street.v1',
  esc = (t) => String(t).replace(/[<>&]/g, ''),
  n0 = (v) => Math.floor(v).toLocaleString('en-CA');
const ui = $('ui'),
  sheet = $('sheet'),
  hint = $('hint');
let s,
  sel = null,
  placing = null,
  raid = null,
  wsel = null, // wall pieces you tapped: { i: the one, m: how many of its neighbours too }
  seen = '',
  drawnKey = '';
const phone = () => {
  const p = innerWidth < 700;
  document.body.classList.toggle('ph', p);
  return p;
};
const save = () => {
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
};
const read = (k) => {
  try {
    const q = JSON.parse(localStorage.getItem(k));
    return q && q.v === 1 && Array.isArray(q.b) && q.crew ? q : null;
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
const big = (i) => D.lots(i).length >= 18,
  coin = (w, n) => `<em>${I[w]}${n ? n0(n) : 'Free'}</em>`;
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
    })),
    O = new Map([[s.home, 0], ...s.took.map((i) => [i, 0])]);
  const w = my(),
    W = [{ id: 'me', o: 0, P: w.P }],
    Q = open(),
    t = performance.now();
  for (const q of Q) {
    O.set(q.i, q.o);
    for (const b of seats(q)) if (!R.TRAP[b.k]) L.push({ i: q.i, o: q.o, k: b.k === 'hid' ? 'empty' : b.k, l: b.l, lot: b.lot, up: null }); // what is hidden stays hidden
  }
  const left = Q.filter((q) => foes.has(`${q.i}.${q.l}`) || (performance.now() - t < 25 && foe(q))).length < Q.length; // rivals' walls: a few streets at a time, so nothing stalls
  if (!left) theirs = Q.map((q) => ({ id: `f${q.i}`, o: q.o, P: foe(q).W }));
  else {
    clearTimeout(soon);
    soon = setTimeout(paint, 60);
  }
  W.push(...theirs);
  D.show(L, O, W);
  BD.show(PL.boards(s), [s.home, ...Q.map((q) => q.i)]);
  lights(w);
  plates(now);
}
let theirs = [],
  soon = 0;
// ---------- walls and bonus lots: worked out by compound.js, remembered here ----------
const spots = new Map(),
  foes = new Map(),
  bon = (i) => {
    let o = spots.get(i);
    if (!o) spots.set(i, (o = C.bonuses(i, D.lots(i), D.facts(i))));
    return o;
  },
  seats = (q) => R.trapped(q.i, q.l, C.rivalSeats(q.i, q.l, R.rival(q.i, q.l).slice(0, D.lots(q.i).length), bon(q.i))),
  placed = (i, L) => L.map((b) => ({ ...b, ...(({ x, y, a }) => ({ x, y, a }))(D.place(i, b.lot) || D.spot(i)) }));
function foe(q) {
  // a rival's buildings and walls
  const k = `${q.i}.${q.l}`;
  let f = foes.get(k);
  if (!f) {
    const L = placed(q.i, seats(q));
    f = { L, W: C.rivalWalls(q.i, q.l, C.layout(L, R.WALLS[q.l - 1], D.around(L), D.onRoad).P) };
    foes.set(k, f);
  }
  return f;
}
let mw = { key: '', P: [], room: {} };
function my() {
  // your own walls. They follow your buildings, and every piece keeps its level
  for (const b of s.b) {
    const o = bon(s.home)[b.lot];
    if (C.fits(o, b.k)) b.bo = o;
    else delete b.bo;
  }
  const n = Math.min(s.w.n, C.allowed(s)),
    key = JSON.stringify([s.home, n, ...s.b.map((b) => [b.id, b.k, b.lot])]);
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
  if (placing) {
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
    cls: cam.d > 1300 ? '' : 'gone',
    html: cam.d > 1300 ? `<div class="sign t" style="--c:#d98a10">Your street<small>${esc(street(s.home))}</small></div>` : '',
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
  const P = L.map((b) => D.place(i, b.lot)).filter(Boolean);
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
const home = () => frame(s.home, s.b, phone() ? 330 : 240, 620),
  survey = () => {
    // step back far enough to see every bonus lot while you place something
    frame(s.home, [...s.b, ...Object.keys(bon(s.home)).map((lot) => ({ lot }))], phone() ? 420 : 300, phone() ? 1050 : 660);
    if (phone()) window.pcw.goal.y += 14;
  };

function next() {
  // one thing to do, always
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
  return '';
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
  if (s.test || s.home < 0 || raid || !s.t) return;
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
function come(q, at, lv = 0) {
  // one attack on your street, with everything your deals and quarrels do to it
  const M = PL.mods(s, { i: s.home, o: 0, l: R.hq(s), by: q.o }, at),
    h = R.hitBy(s, q, mine(), at, (s.hitn || 0) + s.home, lv, mw.P, { dark: M.dark, blind: M.blind });
  h.M = { taunts: M.taunts };
  return [h, PL.hit(s, h, at)];
}
let gate = 0;
function atGate(now) {
  // a gang that said it was coming is here. You watch your street take it, as soon as you are back on it
  const w = PL.wants(s, now);
  if (!w || w.secs > 0) return void (gate = 0);
  gate ||= now;
  if (raid || placing || desk || !sheet.hidden || PH.isOn() || LU.isOn() || !s.b.some((b) => b.l)) {
    if (now - gate < 45e3) return;
    const [h, L] = come(whose(w.o), now); // you kept them waiting
    PH.news(L);
    save();
    if (!raid && !PH.isOn() && !desk && !placing) report(h);
    return;
  }
  const [h, L] = come(whose(w.o), now);
  save();
  replay(h);
  raid.live = L;
  h.seen = 1;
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
  e.style.setProperty('--c', ['#ffb21a', '#e8336d', '#3b8df0', '#9a5cf0', '#2fb9a4', '#ff8a3c', '#4fae4a', '#f2c230'][who]);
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
      .filter((k) => h.crew[k])
      .map((k) => `${h.crew[k]} ${R.TOWN.lloyd[k][h.gear]}`)
      .join(', ');
const troops = (C, l) =>
  Object.keys(C)
    .filter((k) => C[k])
    .map((k) => `<div class=por>${pc('@' + k, l)}<b class=t>x${C[k]}</b></div>`)
    .join('');
const spoils = (c, o) => `<div class=spoil><span>${I.cash}<b class=t>${n0(c)}</b></span><span>${I.oil}<b class=t>${n0(o)}</b></span></div>`,
  ago = (t) => time((Date.now() - t) / 1000).split(' ')[0];
function row(h, n) {
  const w = open().find((q) => q.i === h.i);
  return `<div class=lg><div class=lt><b class=t>${R.BOSS[h.o - 1]}, level ${h.l}</b><small>${h.stars ? 'broke in' : 'was held off'} ${ago(h.at)} ago</small></div>${spoils(-h.cash || 0, -h.oil || 0)}<div class=pors>${troops(h.crew, h.gear)}</div><div class="ls ${h.stars ? 'bad' : 'good'}"><b>${h.pct}%</b>${starsOf(h.stars)}</div><div class=lb>${h.e === 3 ? `<button class=go data-a=replay data-n=${n}>Replay</button>` : ''}${w ? `<button class="go red" data-a=scout data-i=${h.i}>Revenge</button>` : ''}</div></div>`;
}
function report(h, n = 1) {
  const left = s.shield - Date.now();
  sel = null;
  card(
    n > 1 ? 'You were raided twice' : 'You were raided',
    `<p>${h.seen ? `${R.BOSS[h.o - 1]} ${h.stars ? 'got in' : 'did not get in'}.` : `While you were away, ${R.BOSS[h.o - 1]} came for your street.`} Everything is standing again.</p>${row(h, s.hits.indexOf(h))}${left > 0 ? `<p class=sh>${I.sh}<b>Shield on.</b> Nobody can hit you for ${time(left / 1000)}.</p>` : ''}<button class="go big" data-a=close>Okay</button>`,
  );
}
function replay(h) {
  shut();
  D.reach([]);
  sel = null;
  D.setPlates([]);
  raid = {
    q: { i: s.home, o: 0 },
    h,
    list: h.list,
    W: h.walls || [],
    r: R.defence(h.list, h),
    acc: 0,
    last: 0,
    key: '',
    done: false,
    speed: 1,
  };
  frame(s.home, h.list, 300, 700);
  D.open(h.gear, h.crew);
  raid.crew = h.crew;
  raid.gear = h.gear;
  raid.M = h.M;
  quiet();
  taunt('start');
  redrawBase();
  bar();
  requestAnimationFrame(loop);
}
function refresh() {
  if (!s || raid) return;
  if (window.pcwNew && !placing && !desk && sheet.hidden) {
    window.pcwNew = false;
    save();
    location.reload();
    return;
  }
  phone();
  const u = desk && desk.b.end;
  if (!desk) attacked(Date.now());
  const busy = s.b.filter((b) => b.end).length;
  R.tick(s, Date.now());
  if (s.b.filter((b) => b.end).length < busy) SND.ui('build');
  LL.tick(s, Date.now());
  PL.ensure(s, Date.now());
  PH.news(PL.tick(s, Date.now()));
  atGate(Date.now());
  if (raid) return;
  PH.ring(s);
  PH.draw();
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
}
function ring1() {
  const q = sel && D.place(s.home, sel.lot);
  D.reach(q ? reachOf(sel.k, sel.l, { ...q, bo: sel.bo }) : []);
} // how far the building you tapped can shoot
function hud() {
  if (desk) {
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
    h = `<div class="tl t"><div class=lv><b>${R.hq(s)}</b></div><div class=nm>${esc(street(s.home))}<small>${s.took.length + 1} street${s.took.length ? 's' : ''} held</small></div></div>${s.test ? '<div class=mid><button class="pill t tst" data-a=bench>Test</button></div>' : ''}<div class=tr>${res('cash', 'linear-gradient(#8fe07a,#4fae3f)')}${res('oil', 'linear-gradient(#8a7ae0,#4b3c9e)')}<div class="res sh2"><b class=t>${s.shield > Date.now() ? time((s.shield - Date.now()) / 1000).replace(/ \d+s$/, '') : 'No shield'}</b>${I.sh}</div><button class="btn h-gear" data-a=menu aria-label="Map and settings">${PH.GEAR}</button></div>`;
    if (placing) h += '<div class=panel><button class="go grey" data-a=cancel>Cancel</button></div>';
    else {
      h += `<div class="tab t" style="left:14px">${I.crew}${s.test ? 'Ready' : `${R.used(s)}/${R.room(s)}`}</div><button class="btn atk" data-a=raid>${I.sword}<span class=t>Battle</span>${rev ? '<i class=dot>!</i>' : ''}</button><div class="tab t" style="right:14px">${I.hammer}${R.builders(s)}/2</div><button class="btn shop" data-a=shop>${I.hammer}<span class=t>Build</span></button>${PH.button(s)}${LU.button(s, ph)}`;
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
  const t = s.home < 0 ? 'Find your street, then tap it. That is where your base goes.' : sel || wsel || !sheet.hidden ? '' : next();
  hint.hidden = !t;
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
  fill();
};
const shut = () => {
  document.body.classList.remove('dock');
  if (!sheet.hidden) SND.ui('shut');
  sheet.hidden = true;
  sheet.innerHTML = '';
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
  if (bt === 'all' || bt === 'def') {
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
  return `<div class=cap><span class=t>${I.crew}${R.used(s)}/${R.room(s)}</span><div class=res2><i style="width:${Math.min(100, (100 * R.used(s)) / Math.max(1, R.room(s)))}%"></i></div></div><div class=strip2>${
    n
      ? Object.keys(s.crew)
          .filter((k) => s.crew[k])
          .map(
            (k) =>
              `<button class=por data-a=less data-k=${k} aria-label="Take one out">${pc('@' + k, g)}<b class=t>x${s.crew[k]}</b><u>-</u></button>`,
          )
          .join('')
      : `<p>${R.room(s) ? 'Empty. Tap a fighter below to add one.' : 'Build a camp and an armoury first.'}</p>`
  }</div><p>Each one you add is a whole squad. Everyone is free and back at full strength for the next battle, even if you quit early.</p><div class="cards bigc">${Object.keys(
    R.CREW,
  )
    .map((k) => {
      const no = !s.test && T[k].need > R.bar(s);
      return `<div class="cardb big ${no ? 'no' : ''}"><b class=nm2>${R.crewName(s, k)}</b><button class=add data-a=hire data-k=${k} aria-label="Add one">${pc('@' + k, g)}</button><button class=inf data-a=who data-k=${k} aria-label="About">i</button><small class=jb>${no ? `Needs your armoury at level ${T[k].need}.` : `<b>${R.MEN[k] > 1 ? `Squad of ${R.MEN[k]}` : 'One big unit'}</b><span>${T[k].room} room</span>`}</small>${mini(k, g)}<button class="price pb" data-a=hire data-k=${k} ${no ? 'disabled' : ''}>Add</button></div>`;
    })
    .join('')}</div><h3>How far each one shoots</h3>${reachStrip('', g)}<button class="go big" data-a=fill>Fill my camp</button>`;
}
function who(k) {
  card(R.crewName(s, k), whoCard(s, k), 'full');
}
function menu() {
  card(
    'Postal Code Wars',
    `<p>${esc(street(s.home < 0 ? 0 : s.home))}. House level ${R.hq(s)}, ${s.took.length + 1} street${s.took.length ? 's' : ''} held.</p><button class=go data-a=learn>How raids work</button><button class=go data-a=home>Go to my street</button><button class="go red" data-a=${s.test ? 'bench' : 'test'}>Test anything</button>${s.test && !TESTING ? '<button class="go grey" data-a=test>Back to my real game</button>' : ''}<button class="go grey" data-a=sound>${SND.muted() ? 'Turn the sound on' : 'Turn the sound off'}</button><button class="go grey" data-a=reset>Start over</button><p style="margin-top:12px">${s.test ? 'You are in a copy of your game. Your real one is safe and waiting.' : 'Testing uses a copy of your game, so try whatever you like.'}</p><p class=credit>Map data © OpenStreetMap contributors. Weather by Open-Meteo.</p>`,
  );
}
// ---------- test anything: any building, any crew, any enemy ----------
const T0 = {
  w: 3,
  h: 3,
  crew: { goon: 12, sparky: 8, ice: 2, wb: 2, pirate: 4, drone: 3, rocket: 2, medic: 1 },
  gear: 0,
  foe: 'cannon',
  fl: 3,
  al: 3,
};
const tb = JSON.parse(JSON.stringify(T0)),
  FOE = {
    cannon: 'One cannon',
    tower: 'One lookout tower',
    coil: 'One mortar',
    mg: 'One machine gun nest',
    hid: 'One hidden gun',
    mine: 'Buried charges',
    spikes: 'Spike pits',
    street: 'A whole street',
  };
const step2 = (id, v) =>
  `<span class=stp><button data-a=bb data-f=${id} data-v=-1 aria-label="Less">-</button><b>${v}</b><button data-a=bb data-f=${id} data-v=1 aria-label="More">+</button></span>`;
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
      )}</div><div class=ln><span>Their level</span>${step2('fl', tb.fl)}</div><div class=ln><span>Their walls${tb.w ? `, ${R.WNAME[tb.w - 1].toLowerCase()}` : ''}</span>${step2('w', tb.w || 'None')}</div>
<div class=chips>${Object.keys(R.CREW)
      .map((k) => `<div>${pc('@' + k, tb.gear)}<span>${R.TOWN.lloyd[k][tb.gear]}</span>${step2('c-' + k, tb.crew[k])}</div>`)
      .join(
        '',
      )}</div><div class=ln><span>Gear</span><span class=seg>${R.GEAR.map((g, i) => `<button class="${i === tb.gear ? 'on' : ''}" data-a=bb data-f=gear data-v=${i}>${g.split(' ')[0]}</button>`).join('')}</span></div><button class="go red big" data-a=bb data-f=go>Start the fight</button></div>
<div class=bx><h3>Your base</h3><p>Tap any building, then Info, to set it to any level. Or fill the whole street at once.</p><div class=ln><span>House level</span>${step2('h', tb.h)}</div><button class="go big" data-a=bb data-f=fill>Build a full level ${tb.h} street</button></div>
<div class=bx><h3>Get attacked</h3><div class=ln><span>Attacker level</span>${step2('al', tb.al)}</div><button class="go red big" data-a=bb data-f=come>Send them at me</button></div><button class="go grey" data-a=test>Back to my real game</button>`,
  );
  sheet.querySelector('.in').scrollTop = top;
}
function benchTap({ f, v }) {
  const lim2 = (n, a, b) => Math.max(a, Math.min(b, n));
  if (f === 'foe') tb.foe = v;
  else if (f === 'gear') tb.gear = +v;
  else if (f === 'fl') tb.fl = lim2(tb.fl + +v, 1, tb.foe === 'street' ? 6 : R.B[tb.foe].L.length);
  else if (f === 'w') tb.w = lim2(tb.w + +v, 0, 6);
  else if (f === 'h') tb.h = lim2(tb.h + +v, 1, 6);
  else if (f === 'al') tb.al = lim2(tb.al + +v, 1, 6);
  else if (f.startsWith('c-')) {
    const k = f.slice(2),
      n = R.CREW[k].squad;
    tb.crew[k] = lim2(tb.crew[k] + n * +v, 0, k === 'ice' ? 30 : 100);
  } else if (f === 'go') {
    if (!Object.values(tb.crew).some(Boolean)) {
      toast('Add some crew first.');
      return;
    }
    practice({ k: tb.foe === 'street' ? '' : tb.foe, l: tb.fl, crew: { ...tb.crew }, gear: tb.gear, w: tb.w });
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
    const [h, L] = come(w[(s.hitn || 0) % Math.min(3, w.length)], Date.now(), tb.al);
    replay(h);
    PH.news(L);
    save();
    return;
  }
  bench();
}
const face = (o) => ['#e8336d', '#3b8df0', '#9a5cf0'][o - 1],
  LESSON = [
    ['How a raid works', 'One cannon. It stops at every step and tells you what to do.', 'cannon', 1, 1],
    ['Break a wall', 'A cannon behind a wall. Send Blasters to blow a hole, then pour everyone in.', 'cannon', 3],
    ['Beat a mortar', 'It hits a whole crowd at once, but not anyone right beside it. Spread out, then rush it.', 'coil', 1],
    ['A whole street', 'A level 3 street with everything on it.', '', 3],
    ['Get past a machine gun', 'It mows down a crowd, but its bullets bounce off a truck. Send the trucks in first.', 'mg', 1],
    ['Watch your step', 'There are charges under the ground you cannot see. Send one person ahead to set them off.', 'mine', 2],
  ];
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
        `<div class=scr>${lg === 'def' ? (H.length ? H.map(row).join('') : '<p>Nobody has raided you yet. Once you hold a second street, rivals come while you are away, and your guns and traps fight for you.</p>') : M.length ? M.map((m) => `<div class=lg><div class=lt><b class=t>${R.BOSS[m.o - 1]}, level ${m.l}</b><small>${ago(m.at)} ago, ${esc(street(m.i))}</small></div>${spoils(m.cash, m.oil)}<div class=pors>${m.crew ? troops(m.crew, m.gear) : ''}</div><div class="ls ${m.stars ? 'good' : 'bad'}"><b>${m.pct}%</b>${starsOf(m.stars)}</div><div class=lb>${open().some((q) => q.i === m.i) ? `<button class="go red" data-a=scout data-i=${m.i}>Again</button>` : ''}</div></div>`).join('') : '<p>You have not raided anyone yet.</p>'}</div>`,
      'full log',
    );
    return;
  }
  let h;
  if (at === 'prac')
    h = `<p class=wp>Practice is free. You are lent a crew, and nothing is won or lost.</p><div class=les>${LESSON.map(([n, d, k, l], i) => `<button class=crow data-a=lesson data-n=${i}><span class=ci>${pc(k || 'hq', l, 1)}<b>${l}</b></span><b class="cn t">${n}</b><span class=cr>${(s.lesson || []).includes(i) || (!i && s.learned) ? '<i class="t done">Done</i>' : ''}</span><small>${d}</small></button>`).join('')}</div>`;
  else
    h = `${s.learned ? '' : `<button class=lead data-a=learn>${pc('cannon', 1, 1)}<span>New to this? Do a practice raid first.<small>One minute, free crew, nothing to lose. It shows you how a raid works.</small></span></button>`}<div class=duo><div class=hero>${`<button class="ib" data-a=log aria-label="Battle log">${I.log}${rev ? '<i class=dot>!</i>' : ''}</button>`}<div class=art>${pc('hq', open()[0] ? open()[0].l : 1, open()[0] ? open()[0].o : 1)}${['sparky', 'ice', 'goon', 'goon', 'goon'].map((k, i) => `<span class=f${i}>${pc('@' + k, R.gear(s))}</span>`).join('')}</div><b class="hn t">Battle</b>${have ? `<button class="go red big" data-a=scout data-i=${(open()[0] || {}).i}>Find a street<small>Start with the easiest</small></button>` : '<button class="go big" data-a=army>Pick a crew first<small>They are free</small></button>'}</div><div class=near><h3>Streets next to you</h3>${open()
      .map((q) => {
        const L = R.loot(q.l),
          p = 1 - ((s.paid || {})[q.i] || 0) / 100;
        return `<button class=crow data-a=scout data-i=${q.i} style="--c:${face(q.o)}"><span class="ci flag">${pc('hq', q.l, q.o)}<b>${q.l}</b></span><b class="cn t">${R.BOSS[q.o - 1]}</b><span class=cr><i class=t>${n0(L.cash * p)}${I.cash}</i><i class=t>${n0(L.oil * p)}${I.oil}</i></span><small>${esc(street(q.i))} ${s.beat[q.i] ? starsOf(s.beat[q.i]) : ''}${q.def ? '<em class=hard>Moving in on you</em>' : q.l > R.hq(s) ? '<em class=hard>Tougher than you</em>' : ''}</small></button>`;
      })
      .join(
        '',
      )}<p class=wp>One star for half the base, one for their house, one for everything. Two stars and the street is yours.</p></div></div>`;
  card(
    'Battle',
    tabs('at', at, [
      ['raid', 'Battle', I.sword],
      ['prac', `Practice${s.learned ? '' : ' <i class=dot>!</i>'}`, I.aim],
    ]) +
      `<div class=scr>${h}</div><div class=foot><button class="go" data-a=army>${I.crew}Edit army</button><div class=pors>${troops(s.crew, R.gear(s)) || '<small>Nobody yet</small>'}</div><b class=t>${s.test && !s.own ? 'Full crew' : `${R.used(s)}/${R.room(s)}`}</b></div>`,
    'full wood',
  );
}
function scout(q) {
  ready(q.l);
  if (!Object.values(s.crew).some(Boolean)) {
    at = 'army';
    targets();
    toast('Pick a crew first. They are free.');
    return;
  }
  fight(q);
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
function practice(o) {
  // a free fight: your crew, your cash and your streets are not touched
  const wide = (i) => {
      const P = D.lots(i).slice(0, 4),
        x = P.map((p) => p.x),
        y = P.map((p) => p.y);
      return Math.max(...x) - Math.min(...x) + (Math.max(...y) - Math.min(...y)) * 0.8;
    },
    q = o.k ? [...rivals()].sort((a, b) => wide(a.i) - wide(b.i))[0] : open()[0] || rivals()[0],
    f = o.k ? null : foe({ ...q, l: o.l }),
    L = o.k ? placed(q.i, R.lone(o.k, o.l)) : f.L,
    h = L[0].l,
    w = o.w ?? (o.guide ? 0 : R.WTOP[h - 1]);
  const W = !w
    ? []
    : f && o.w === undefined
      ? f.W
      : C.layout(L, Math.max(R.WALLS[h - 1], R.WALLS[o.k ? 1 : 2]), D.around(L), D.onRoad).P.map((p) => ({ ...p, l: w }));
  fight({ i: q.i, o: q.o, l: h }, { ...o, L, W, crew: o.crew || R.squad(h), gear: o.gear ?? R.tier(h) });
}
function fight(q, free) {
  shut();
  sel = null;
  const crew = free ? free.crew : s.crew,
    gear = free ? free.gear : s.test ? Math.max(R.gear(s), R.tier(q.l)) : R.gear(s),
    { L: list, W } = free || foe(q);
  raid = {
    q,
    list,
    W,
    free,
    crew,
    gear,
    r: R.raid(list, crew, gear, W),
    pick: crew.goon ? 'goon' : R.LINE.find((k) => crew[k]),
    acc: 0,
    last: 0,
    key: '',
    done: false,
  };
  quiet();
  if (!free) {
    raid.M = PL.mods(s, q, Date.now());
    R.lightsOut(raid.r, raid.M.dark, raid.M.blind);
    if (raid.M.warn) yell(4, raid.M.warn, 7000);
  }
  D.glow([]);
  juicy();
  frame(q.i, list, (phone() ? 270 : 210) * (free && free.guide ? 1.3 : 1), 760);
  {
    const v = window.pcw.goal;
    v.y -= v.d * (phone() ? 0.05 : 0.07);
  }
  D.open(gear, crew);
  D.zone(raid.r.zone);
  redrawBase();
  if (free && free.guide) {
    raid.g = 0;
    coach();
  }
  bar();
  requestAnimationFrame(loop);
}
const standing = () => ({ id: 'raid', o: raid.h ? 0 : raid.q.o, P: raid.W.map((p, i) => (raid.r.w[i].hp > 0 ? p : { ...p, l: 0 })) });
function juicy() {
  // bonus lots a rival is using, shown before you go in
  const { q, r, free } = raid,
    done = free ? [] : (s.paidx || {})[q.i] || [];
  D.setPlates(
    r.b
      .map((b, n) => ({ b, e: !done.includes(n) && R.extra(q.l || 1, b) }))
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
  if (q.trap) return { k: q.went ? (b.k === 'mine' ? 'crater' : 'pit') : b.k, gone: !raid.h && !q.lit && !(raid.M && raid.M.show) };
  return { k: q.down && !raid.h ? 'empty' : b.k, dead: q.hp <= 0 };
};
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
    );
    return;
  }
  const { q, r } = raid,
    O = new Map([[s.home, 0], ...s.took.map((i) => [i, 0]), [q.i, q.o]]);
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
  );
  rings(raid.g !== undefined ? r.b : raid.look && raid.look.hp > 0 ? [raid.look] : []);
}
const strip = () => {
  const { r, crew: C, gear } = raid,
    L = R.LINE.filter((k) => C[k]);
  return `<div id=raidbar class="${phone() && L.length > 4 ? 'many' : ''}">${L.map((k) => `<button class="tr0 ${k === raid.pick && r.left[k] ? 'on' : ''}" data-a=pick data-k=${k} ${r.left[k] && !raid.h && (raid.g === undefined || k === raid.pick) ? '' : 'disabled'}><b class=t>x${r.left[k]}</b>${pc('@' + k, gear)}<em class=t>${R.MEN[k] > 1 ? `${R.MEN[k]} each` : 'Single'}</em><span class=t>${R.TOWN.lloyd[k][gear]}</span></button>`).join('')}${phone() ? '' : '<i class=slot></i>'.repeat(Math.max(0, 8 - L.length))}</div>`;
};
function bar(msg) {
  // laid out like Clash's battle screen: them top left, the clock top middle, damage bottom right, your crew along the bottom
  const { r, q, h: H, free } = raid,
    went = r.u.length > 0,
    o = H ? H.o : q.o,
    p = H || free ? 1 : 1 - Math.max(r.pct, (s.paid || {})[q.i] || 0) / 100,
    L = R.loot(q.l || 1),
    ex = H
      ? { cash: 0, oil: 0 }
      : R.extras(
          q.l || 1,
          r.b.map((b) => (b.hp > 0 ? b : {})),
          free ? [] : (s.paidx || {})[q.i],
        ),
    dmg = `<div class=dmg><small class=t>Overall damage</small><div>${starsOf(r.stars)}<b class=t>${r.pct}%</b></div></div>`;
  const h = `<div class="foeb t"><small>${H ? 'Attacker' : 'Defender'}</small><b>${R.BOSS[o - 1]}${q.l ? `, level ${q.l}` : ''}</b>${H ? `<span>Your street, ${esc(street(s.home))}</span>` : free ? '<span>Practice, nothing counts</span>' : `<span>${esc(street(q.i))}</span><small>Loot you can take</small><em>${I.cash}${n0(L.cash * p + ex.cash)}</em><em>${I.oil}${n0(L.oil * p + ex.oil)}</em>`}</div><div class="clk t"><small>${went || H ? 'Battle ends in' : 'Send someone in to start'}</small>${time(R.TIME - r.time)}</div>${dmg}<button class="go endb" data-a=quit>${H ? 'Return home' : went ? 'End battle' : 'Leave'}</button>${H ? `<button class="go nxt" data-a=fast>${raid.speed > 1 ? '4x' : '1x'}<small>speed</small></button>` : !went && !free && open().length > 1 ? '<button class="go red nxt" data-a=nextb>Next<small>street</small></button>' : ''}${strip()}`;
  if (h !== seen) ui.innerHTML = seen = h;
  ui.hidden = false;
  fill();
  const t =
    msg ||
    (H
      ? ''
      : raid.g !== undefined || went
        ? ''
        : `Tap outside the line to send ${R.MEN[raid.pick] > 1 ? `a squad of ${R.MEN[raid.pick]}` : 'one'} ${R.TOWN.lloyd[raid.pick][raid.gear]}. Hold to keep sending. Tap their guns to see how far they shoot.`);
  hint.hidden = !t;
  hint.textContent = t;
}
let last = null;
// ---------- the practice raid: it stops at each step and says what to do and why ----------
const GUIDE = [
  {
    say: 'This is practice, so nothing counts. That gun is a cannon. It shoots anyone inside the red circle, one at a time.',
    next: 1,
    face: ['cannon', 1, 1],
  },
  {
    say: 'Nobody can start inside the white line. Send your Farm Truck in from outside. It can take a beating, so the cannon wastes its shots on it. Tap the marker.',
    drop: 'ice',
  },
  { till: (r) => r.shots.some((q) => q.n !== undefined) && r.time > 3 },
  { say: 'See the cannon turn? It is busy with the truck. Now send in your neighbours. They hit whatever is closest.', drop: 'goon' },
  { say: 'Deer Hunters shoot from farther away, but go down easily. Send them in behind the crowd.', drop: 'sparky' },
  { till: (r) => r.b[1].hp <= 0 },
  { say: 'The cannon is down, so nothing can hurt you now. Quad Scouts are fast and go straight for the cash. Send them.', drop: 'pirate' },
  { till: (r) => r.pct >= 50 },
  {
    say: (r) =>
      r.stars > 1
        ? 'Half the base is down, that is one star. Their house is down too, that is the second. Two stars and you take the street. Wreck everything for the third.'
        : 'Half the base is down. That is one star. Their house is the second star, and wrecking everything is the third. Two stars and you take the street.',
    next: 1,
    face: ['hq', 1, 1],
  },
  { till: () => false },
];
function coach() {
  rings(raid.r.b);
  const G = GUIDE[raid.g],
    e = $('coach');
  raid.pause = !G.till;
  e.hidden = !!G.till;
  if (G.till) {
    bar();
    return;
  }
  if (G.drop) raid.pick = G.drop;
  const f = G.face || [`@${G.drop}`, 0, 0];
  e.innerHTML = `${pc(...f)}<div><p>${G.say.call ? G.say(raid.r) : G.say}</p>${G.next ? '<button class=go data-a=gnext>Got it</button>' : ''}</div>`;
  fill();
  bar();
  if (G.drop) {
    const m = mark();
    D.setPlates([
      { x: m.x, y: m.y, h: 0, far: 9000, cls: 'mk', html: '<div class="t">Tap here</div><div class=ping></div>', on: () => send(m.x, m.y) },
    ]);
  } else D.setPlates([]);
}
function mark() {
  const r = raid.r,
    c = r.b[1],
    far = raid.pick === 'sparky' ? 12 : 3;
  let m = null,
    w = 1e9;
  for (let d = 20; d < 260; d += 3)
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.2832,
        x = c.x + Math.cos(a) * d,
        y = c.y + Math.sin(a) * d;
      if (R.inZone(r.zone, x, y) || R.inZone(r.zone, x - Math.cos(a) * far, y - Math.sin(a) * far)) continue;
      const [px, py] = D.at(x, y),
        off = px < 60 || px > innerWidth - 60 || py < innerHeight * 0.3 || py > innerHeight - 200 ? 500 : 0,
        e = d + Math.sin(a) * 14 + off;
      if (e < w) {
        w = e;
        m = { x, y };
      }
    }
  return m;
} // the clearest spot outside the line, near the cannon
const GUNSAY = {
  cannon: 'One heavy shell at a time.',
  tower: 'Long reach, but bullets bounce off trucks.',
  coil: 'It hits a whole group, but not inside the blue circle.',
  mg: 'Mows people down. Send trucks.',
  hid: 'Heavy shells, up close.',
};
function friends(A) {
  // squads that came along: they start from the far side of the street
  const { r, q } = raid,
    Z = r.zone,
    c = [0, 1].map((k) => Z.reduce((n, p) => n + p[k], 0) / Z.length),
    u = r.u[0],
    a = Math.atan2(c[1] - u.y, c[0] - u.x),
    W = [3.3, 4.3, 8.8, 8.9, 13.5, 12.5][Math.min(6, q.l || 1) - 1],
    kinds = [...Array(Math.round(W * 0.55)).fill('goon'), ...Array(Math.round(W * 0.25)).fill('sparky'), ...(W > 7 ? ['ice'] : [])];
  raid.al = new Set();
  for (let n = 0; n < A.n; n++)
    kinds.forEach((k, i) => {
      const e = a + (n - (A.n - 1) / 2) * 0.35 + ((i % 5) - 2) * 0.04;
      let d = 20 + Math.floor(i / 5) * 3;
      while (d < 600 && R.inZone(Z, c[0] + Math.cos(e) * d, c[1] + Math.sin(e) * d)) d += 3;
      r.left[k] = (r.left[k] || 0) + 1;
      if (R.drop(r, k, c[0] + Math.cos(e) * d, c[1] + Math.sin(e) * d, 1)) r.left[k]--;
      else raid.al.add(r.u.length - 1);
    });
}
let hot = 0;
function send(x, y, pour) {
  const { r } = raid,
    k = raid.pick;
  if (raid.done || r.over) return;
  const on = r.b.find((b) => b.hp > 0 && !b.trap && !b.down && Math.hypot(b.x - x, b.y - y) < 15);
  if (on && !pour && raid.g === undefined) {
    raid.look = on;
    rings([on]);
    bar(
      `${R.NAME[on.k]}, level ${on.l}. ${R.RANGE[on.k] ? `${GUNSAY[on.k]} It hits for ${on.dps} a second inside the red circle.` : R.SAY[on.k].split('.')[0] + '.'}`,
    );
    raid.msg = performance.now() + 2600;
    return;
  }
  const e = R.drop(r, k, x, y, raid.g === undefined);
  raid.msg = e ? performance.now() + 1600 : 0;
  if (e && r.left[k]) {
    D.zone(r.zone, 1);
    clearTimeout(hot);
    hot = setTimeout(() => raid && D.zone(raid.r.zone), 700);
  }
  if (!e && raid.look) {
    raid.look = null;
    rings([]);
  }
  if (!r.left[k] && !pour) raid.pick = Object.keys(r.left).find((q) => r.left[q]) || k;
  if (raid.g !== undefined && !e) {
    while (r.left[k]) R.drop(r, k, x, y);
    raid.g++;
    coach();
    return;
  }
  bar(e);
}
let down = null;
const canvas = $('map'),
  stop = () => {
    if (down) {
      clearTimeout(down.t);
      clearInterval(down.i);
      const p = down.i;
      down = null;
      if (p && raid && !raid.h) {
        if (!raid.r.left[raid.pick]) raid.pick = Object.keys(raid.r.left).find((q) => raid.r.left[q]) || raid.pick;
        bar();
      }
    }
  }; // hold a finger down and they keep coming
canvas.addEventListener('pointerdown', (e) => {
  stop();
  if (!raid || raid.h || raid.g !== undefined || !e.isPrimary || e.button) return;
  down = {
    x: e.clientX,
    y: e.clientY,
    X: e.clientX,
    Y: e.clientY,
    t: setTimeout(() => {
      if (!down || !raid) return;
      hold();
      const go = () => {
        const g = down && raid && groundAt(down.x, down.y);
        if (g) send(g.x, g.y, 1);
      };
      go();
      down.i = setInterval(go, 160);
    }, 260),
  };
});
canvas.addEventListener('pointermove', (e) => {
  if (!down || !e.isPrimary) return;
  down.x = e.clientX;
  down.y = e.clientY;
  if (!down.i && Math.hypot(e.clientX - down.X, e.clientY - down.Y) > 8) stop();
});
hooks.move = () => {};
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, stop);
function loop(now) {
  if (!raid) return;
  const { r } = raid,
    dt = Math.min(0.1, (now - (raid.last || now)) / 1000);
  raid.last = now;
  if (raid.M && !raid.h && !raid.went && r.u.length) {
    // the first squad is on the ground: that is when a promise is broken and a favour is used up
    raid.went = 1;
    PH.news(PL.began(s, raid.q, Date.now()));
    quiet();
    taunt('start');
    if (raid.M.ally) friends(raid.M.ally);
    if (raid.M.dark || raid.M.blind) taunt('dark');
  }
  if (raid.M && r.pct >= 50) taunt('half');
  if (raid.M && !raid.h && r.b[0].hp <= 0) taunt('house');
  if (raid.al && raid.M.ally.turn && r.time > raid.M.ally.turn && !r.over) {
    taunt('turn');
    for (const u of r.u) if (raid.al.has(u.id) && u.hp > 0) ((u.hp = 0), (u.bang = 1));
    raid.al = null;
  }
  if ((raid.h || r.u.length) && !r.over && !raid.pause) {
    raid.acc += dt * (raid.speed || 1);
    let fell = false;
    while (raid.acc >= R.STEP && !raid.pause) {
      raid.acc -= R.STEP;
      if (raid.h) R.script(r, raid.h.drops);
      R.step(r);
      SND.battle(r);
      for (const q of r.shots) D.shot(q);
      if (raid.g !== undefined && GUIDE[raid.g].till && GUIDE[raid.g].till(r)) {
        raid.g++;
        coach();
      }
      for (const b of r.sprung || []) {
        if (b.k === 'mine' && !b.lit) {
          D.fall(b.x, b.y);
          D.boom(b.x, b.y);
        } else D.dust(b.x, b.y);
        fell = true;
      }
      for (const b of r.boom) {
        D.boom(b.x, b.y);
        fell = true;
      }
      for (const b of r.broke) {
        D.dust(b.x, b.y);
        fell = true;
      }
      for (const b of r.fell) {
        D.fall(b.x, b.y);
        fell = true;
      }
    }
    if (fell) redrawBase();
    const k = `${Math.ceil(r.time)}|${r.pct}|${r.stars}`;
    if (k !== raid.key) {
      raid.key = k;
      if (!raid.msg || now > raid.msg) bar();
    }
    if (!raid.pause)
      D.setPlates([
        ...r.b
          .filter((b) => b.hp > 0 && b.hp < b.max)
          .map((b) => ({
            x: b.x,
            y: b.y,
            h: 32,
            html: `<div class=hp><i style="width:${Math.round((20 * b.hp) / b.max) * 5}%"></i></div>`,
          })),
      ]);
  }
  D.draw(r, dt, Math.min(1, raid.acc / R.STEP));
  if (r.over && !raid.done) {
    raid.done = true;
    setTimeout(finish, 1200);
  }
  requestAnimationFrame(loop);
}
const star = (on, big, d) =>
  `<svg class="${big ? 'mid3' : ''} ${on ? 'on' : ''}" style="animation-delay:${d}s" viewBox="0 0 100 100"><path d="M50 4L63 36 97 39 71 61 79 95 50 77 21 95 29 61 3 39 37 36z" fill="${on ? 'url(#sg)' : '#1d1a18b0'}" stroke="${on ? '#5d6577' : '#0008'}" stroke-width="4" stroke-linejoin="round"/>${on ? '<path d="M50 14L58 40 86 43 66 60 50 50 34 60 14 43 42 40z" fill="#fff" opacity=".45"/>' : ''}</svg>`;
const BEAT = {
  cannon: 'It shoots one at a time. Send your tough ones in first so it wastes its shots on them.',
  tower: 'It reaches a long way. Put your tough ones in front and go for it early.',
  coil: 'It hits a whole group at once. Send people in small bunches from different sides, and get right beside it, where it cannot shoot.',
  mg: 'It mows down people but hardly scratches a truck. Send trucks at it first, or shoot it from far off with rifles.',
  hid: 'It hides until someone gets close. Send one small squad ahead to bring it up, then swarm it.',
  mine: 'You cannot see it coming. Send one small squad ahead to set it off before the crowd gets there.',
  spikes: 'It only catches wheels. Send people ahead of your trucks, or come in from another side.',
};
const part = (t, h, c = '') => `<section class="eb ${c}"><h3 class=t>${t}</h3>${h}</section>`,
  line2 = (w, v, x = '') => `<div class="er ${x}"><span>${w}</span>${v}</div>`,
  sum = (c, o) => `<b class=t>${n0(c)}${I.cash}</b><b class=t>${n0(o)}${I.oil}</b>`;
function result(r, C, gear, win, X) {
  // Clash's result screen first (stars on a ribbon, damage, loot, bonus), then what changed, how the crew did, what stopped you and one next step
  for (let i = 1; i <= r.stars; i++) setTimeout(() => SND.ui('star', i), 300 * i);
  const W = r.b.filter((b) => !b.trap),
    f = W.filter((b) => b.hp <= 0).length,
    home = r.b[0].hp <= 0,
    st = (on, t, s) => `<div class="${on ? 'yes' : ''}"><i>${on ? '★' : '☆'}</i><span>${t}<small>${on ? 'Done' : s}</small></span></div>`,
    half = Math.ceil(W.length / 2);
  const why = `<div class=ew>${st(r.pct >= 50, 'Half the base', `${half - f} more to wreck`)}${st(home, 'Their house', `${Math.ceil((100 * r.b[0].hp) / r.b[0].max)}% left standing`)}${st(r.pct === 100, 'Everything', `${W.length - f} still standing`)}</div>`;
  const K = Object.keys(C).filter((k) => C[k]),
    sent = (k) => C[k] - r.left[k],
    alive = (k) => r.u.filter((u) => u.k === k && u.hp > 0).length,
    all = K.reduce((n, k) => n + sent(k), 0),
    back = K.reduce((n, k) => n + alive(k), 0),
    D0 = Object.entries(r.did).sort((a, b) => b[1] - a[1]),
    tot = D0.reduce((n, q) => n + q[1], 0);
  const crew = part(
    'Your crew',
    `<div class=e3><span><b class=t>${all}</b>squads went in</span><span><b class="t good">${back}</b>still standing</span><span><b class="t bad">${all - back}</b>knocked out</span></div><p class=allb>Your whole crew is back and ready for the next battle.</p><div class=pors>${K.filter(
      sent,
    )
      .map(
        (k) =>
          `<div class="por two" title="${R.TOWN.lloyd[k][gear]}">${pc('@' + k, gear)}<b class=t>x${sent(k)}</b><u class="t ${alive(k) ? '' : 'none'}">${alive(k)} up</u></div>`,
      )
      .join(
        '',
      )}</div>${tot ? `<p><b>${R.TOWN.lloyd[D0[0][0]][gear]}</b> did the most: ${Math.round((100 * D0[0][1]) / tot)}% of the damage.</p>` : ''}`,
  );
  const G = r.b.filter((b) => b.kills).sort((a, b) => b.kills - a.kills)[0],
    stop = G
      ? part(
          r.stars > 2 ? 'What hurt you most' : 'What stopped you',
          `<div class=es>${pc(G.k, G.l, 1)}<p><b>Their level ${G.l} ${R.NAME[G.k].toLowerCase()}</b> took out ${G.kills} of your crew. ${BEAT[G.k] || ''}</p></div>`,
        )
      : r.time >= R.TIME && r.pct < 100
        ? part('What stopped you', '<p>The clock. Send more people sooner, from more than one side.</p>')
        : '';
  card(
    '',
    `<div class=rib><svg width=0 height=0 style="position:absolute"><linearGradient id=sg x1=0 y1=0 x2=0.6 y2=1><stop offset=0 stop-color="#fff"/><stop offset=.55 stop-color="#d5dbe6"/><stop offset=1 stop-color="#98a2b4"/></linearGradient></svg><div class=trio>${star(r.stars > 0, 0, 0.25)}${star(r.stars > 1, 1, 0.55)}${star(r.stars > 2, 0, 0.85)}<div class="tot t"><small>Total damage</small>${r.pct}%</div></div><svg class=rb viewBox="0 0 400 110"><path d="M4 22L70 34V104L4 92 26 58z M396 22L330 34V104L396 92 374 58z" fill="var(--r2)" stroke="#17110b" stroke-width="4" stroke-linejoin="round"/><path d="M44 18Q200 66 356 18V78Q200 124 44 78z" fill="var(--r1)" stroke="#17110b" stroke-width="4" stroke-linejoin="round"/><path d="M50 27Q200 74 350 27" stroke="#fff" stroke-width="4" fill="none" opacity=".45"/></svg><b class="vic t">${win}</b></div>${X.word || ''}${why}<div class=eg>${X.got}${crew}${X.change || ''}${stop}</div>${X.extra || ''}<div class=ef><p class=nx><b>Next:</b> ${X.next}</p><div class=btns>${X.btns}</div></div>`,
    `endc ${r.stars ? 'won' : 'lost'}`,
  );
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
function finish() {
  if (!raid) return;
  const { h, free: F, r, q, crew: C, gear, M, live } = raid;
  raid = null;
  quiet();
  D.close();
  D.setPlates([]);
  D.reach([]);
  D.zone();
  $('coach').hidden = true;
  if (h) {
    home();
    if (live) PH.news(live);
    refresh();
    if (live) report(h);
    else if (s.test) bench();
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
    if (F.les !== undefined && r.stars) s.lesson = [...new Set([...(s.lesson || []), F.les])];
    save();
    refresh();
    last = F;
    result(r, C, gear, win, {
      got: prize('You would have won', R.spoil(q.l || 1, r), 'This was practice, so nothing was won or lost.'),
      extra: F.guide
        ? `<div class=rules><div>${pc('@ice', 0)}<span>Tough first, so the guns shoot at them.</span></div><div>${pc('@goon', 0)}<span>Then the crowd, right behind.</span></div><div>${pc('@sparky', 0)}<span>Rifles last, from farther back.</span></div><div>${pc('@pirate', 0)}<span>Quads grab the cash once the guns are down.</span></div></div>`
        : '',
      next:
        r.stars > 1
          ? 'You are ready for a real street.'
          : better(r).replace('One more star and the street is yours.', 'Two stars take a street.'),
      btns: `${r.stars ? '<button class="go red" data-a=raid>Raid a real street</button>' : ''}${s.test && !F.guide ? '<button class="go red" data-a=bench>Change the test</button>' : ''}<button class="go grey" ${F.guide ? 'data-a=learn' : 'data-a=again'}>Do it again</button><button class=go data-a=home>Return home</button>`,
    });
    return;
  }
  const g = R.settle(s, q.i, q.l, r),
    T = LL.after(s, q.i, r.stars); // what it did for the town
  PH.news(PL.after(s, q, { ...PL.facts(r), cash: g.cash + g.bcash, oil: g.oil + g.boil }, Date.now()));
  const last1 = ((M && M.taunts) || []).find((y) => y.at === (r.stars ? 'win' : 'lose'));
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
    full = g.lost
      ? `Your ${g.lost} was full, so some was left behind. Upgrade it to carry more.`
      : g.was
        ? `You had already taken ${g.was}% of what this street holds.`
        : note;
  const change =
    LU.endPart(T) ||
    part(
      g.took ? 'Street taken' : 'The neighbourhood',
      `<p>${g.took ? `<b>${esc(street(q.i))} is yours now.</b>` : s.took.includes(q.i) ? `<b>${esc(street(q.i))}</b> is already yours.` : `<b>${esc(street(q.i))}</b> is still ${R.BOSS[q.o - 1]}'s. Two stars take it.`}</p><div class=res2><i style="width:${(100 * held) / all}%"></i></div><p>You hold ${held} of the ${all} streets around you.</p>`,
    );
  result(r, C, gear, win, {
    got: prize(r.stars ? 'You won' : 'You got away with', g, full),
    change,
    word: last1 ? `<div class=eq style="--c:${face(q.o)}"><img src="${PH.faceOf(q.o, r.stars ? 'mad' : 'glad')}" alt=""><p>${esc(last1.text)}</p></div>` : '',
    next: g.took
      ? to
        ? `Attack ${esc(street(to.i))}, level ${to.l}.`
        : 'Every street around you is yours.'
      : T && T.saved
        ? 'Take one back from them.'
        : better(r) || 'Pick another street.',
    btns: `${g.took ? (to ? `<button class="go red" data-a=scout data-i=${to.i}>Attack the next street</button>` : '') : `<button class="go red" data-a=scout data-i=${q.i}>Attack again</button>`}<button class=go data-a=town>See the town</button><button class=go data-a=home>Return home</button>`,
  });
}
hooks.tap = (px, py) => {
  if (!raid && !placing && !LU.isOn() && PH.tapMap(px, py)) return true;
  if (!s) return true;
  const g = groundAt(px, py);
  if (!g) return true;
  if (raid && raid.h) return true;
  if (raid) {
    if (raid.g === undefined || GUIDE[raid.g].drop) send(g.x, g.y);
    return true;
  }
  if (LU.isOn()) {
    LU.tap(g);
    return true;
  }
  const i = world.turf.tiles.findIndex((t) => inside(t.ring, g.x, -g.y, 0));
  if (s.home < 0) {
    if (i < 0 || !big(i)) toast('Not enough houses there for a base. Try the next street over.');
    else {
      flyTo({ ...D.spot(i), d: 760 });
      card(
        `Start on ${esc(street(i))}?`,
        `<p>Your base goes on this block. Nobody can ever take it from you.</p><button class=go data-a=start data-i=${i}>This is my street</button>`,
      );
    }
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
    const q = open().find((o) => o.i === i);
    if (q) {
      scout(q);
      return true;
    }
  }
  refresh();
  return true;
};
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-a]');
  if (!e || !s) return;
  const a = e.dataset.a,
    k = e.dataset.k,
    q = e.dataset.i && s.home >= 0 && (rivals().find((o) => o.i === +e.dataset.i) || (s.L && LL.target(s, +e.dataset.i)));
  if (a !== 'close' && !a.startsWith('w')) wsel = null;
  if (a === 'close') {
    shut();
    if (s.home < 0) flyTo({ x: cam.x, y: cam.y, d: 1500 });
  } else if (a === 'start') {
    s.home = +e.dataset.i;
    s.b.push({ id: s.id++, k: 'hq', l: 1, lot: 0, end: 0, from: 0, got: 0 });
    shut();
    home();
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
      const ok = (q) => s.test || R.T[q].need <= R.bar(s),
        m = R.room(s);
      if (!Object.values(s.crew).some(Boolean)) {
        for (const [q, p] of [
          ['ice', 0.25],
          ['wb', 0.08],
          ['sparky', 0.17],
          ['pirate', 0.08],
          ['drone', 0.1],
          ['rocket', 0.13],
          ['medic', 0.06],
        ])
          if (ok(q)) for (let i = 0; i < Math.floor((m * p) / R.T[q].room); i++) R.hire(s, q);
      }
      while (!R.hire(s, 'goon'));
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
    shop();
    refresh();
    return;
  } else if (a === 'wallpick') {
    shut();
    sel = null;
    wsel = { i: 0, m: 'all' };
    home();
  } else if (a === 'wmode') wsel.m = e.dataset.v;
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
    const n = +e.dataset.n,
      [, , k2, l2, g2] = LESSON[n];
    practice(
      g2
        ? { k: 'cannon', l: 1, guide: 1, gear: 0, crew: { goon: 10, sparky: 5, ice: 1, pirate: 5 } }
        : { k: k2, l: l2, les: n, ...(n === 1 ? { crew: { goon: 12, sparky: 5, ice: 1, wb: 3, pirate: 0 }, gear: 0 } : {}) },
    );
    return;
  } else if (a === 'info') {
    openDesk(sel, deskApi);
    sel = null;
  } else if (a === 'learn') {
    practice({ k: 'cannon', l: 1, guide: 1, gear: 0, crew: { goon: 10, sparky: 5, ice: 1, pirate: 5 } });
    return;
  } else if (a === 'again') {
    practice(last);
    return;
  } else if (a === 'gnext') {
    raid.g++;
    coach();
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
    else R.upgrade(s, sel, Date.now());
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
    raid = null;
    D.close();
    D.setPlates([]);
    fight(L[(i + 1) % L.length]);
    return;
  } else if (a === 'scout') {
    if (q) scout(q);
    if (raid) return;
  } else if (a === 'fight') {
    fight(q);
    return;
  } else if (a === 'pick') {
    raid.pick = k;
    bar();
    return;
  } else if (a === 'replay') {
    replay(s.hits[+e.dataset.n]);
    return;
  } else if (a === 'fast') {
    raid.speed = raid.speed > 1 ? 1 : 4;
    bar();
    return;
  } else if (a === 'quit') {
    if (raid.done) return;
    if (raid.h) {
      finish();
      return;
    }
    if (raid.r.u.length) {
      if (!raid.free && !raid.sure) {
        raid.sure = 1;
        bar(`Tap End battle again to stop here. You keep your stars and what you took, and your whole crew comes back.`);
        raid.msg = performance.now() + 4000;
        setTimeout(() => raid && (raid.sure = 0), 4000);
        return;
      }
      raid.r.over = true;
    } else {
      const f = raid.free;
      raid = null;
      D.close();
      D.setPlates([]);
      D.reach([]);
      D.zone();
      $('coach').hidden = true;
      if (f && f.guide) s.learned = 1;
      home();
    }
  } else if (a === 'town') {
    shut();
    sel = null;
    LU.open();
  } else if (a === 'sound') {
    SND.mute(!SND.muted());
    menu();
    return;
  } else if (a === 'menu') {
    sel = null;
    menu();
  } else if (a === 'home') {
    shut();
    home();
  } else if (a === 'test') {
    if (s.test) {
      const o = read(KEY + '.real');
      if (o) {
        s = C.migrate({ ...o, test: false });
        for (const k in R.CREW) s.crew[k] ??= 0;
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
      s = C.migrate({ ...R.fresh(Date.now()), test: s.test });
      sel = null;
      names.clear();
      shut();
      D.setPlates([]);
      D.show([], new Map());
      flyTo({ x: -1054, y: -600, d: 1500 });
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
PH.init({
  s: () => s,
  save: () => save(),
  toast: (t) => toast(t),
  home: () => home(),
  refresh: () => refresh(),
  fight: (q) => scout(q),
  flyTo,
  ui: (n, o) => SND.ui(n, o),
});
LU.init({
  s: () => s,
  save: () => save(),
  toast: (t) => toast(t),
  home: () => home(),
  refresh: () => refresh(),
  fight: (q) => scout(q),
  fresh: () => names.clear(),
});
const SKY = ['night', 'day', 'clock'],
  skyKey = 'pcw-sky',
  skyBtn = document.createElement('button');
let sky = localStorage.getItem(skyKey) || 'clock'; // the real sky over Lloyd until you pick another one
function skyNow() {
  setMood(sky === 'clock' ? W.mood() : { time: sky, snow: 0 });
  skyBtn.textContent = { night: 'Night', day: 'Day', clock: 'Live' }[sky];
  skyBtn.setAttribute('aria-label', `Sky: ${skyBtn.textContent}. Tap to change`);
}
skyBtn.id = 'sky';
skyBtn.onclick = () => {
  sky = SKY[(SKY.indexOf(sky) + 1) % 3];
  localStorage.setItem(skyKey, sky);
  skyNow();
  if (sky === 'clock') toast(`${W.read().word}.`);
};
document.body.append(skyBtn);
W.init({ at: [53.28, -110], mood: () => sky === 'clock' && skyNow() });
window.airE = W.show({ THREE, scene, cam, uni, lite, on: () => sky === 'clock', flash: (near) => SND.ui('thunder', near) });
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
const boot = () => {
  if (!window.pcwReady || !D.ready() || !LU.ready()) {
    setTimeout(boot, 60);
    return;
  }
  skyNow();
  s = read(KEY) || read(KEY + '.bak') || R.fresh(Date.now());
  for (const k in R.CREW) s.crew[k] ??= 0;
  if (TESTING && !s.test) {
    try {
      localStorage.setItem(KEY + '.real', JSON.stringify(s));
    } catch {
      /* full: nothing is removed from the save, so it is safe either way */
    }
    s.test = true;
    s.shield = 0;
  }
  for (const k of s.q.splice(0)) s.crew[k]++;
  ready(((s.home >= 0 && open()[0]) || { l: 1 }).l);
  while (R.used(s) > R.room(s) && Object.keys(s.crew).some((k) => s.crew[k]))
    for (const k in s.crew) if (s.crew[k] && R.used(s) > R.room(s)) s.crew[k]--;
  if (s.test && !read(KEY + '.real'))
    try {
      localStorage.setItem(KEY + '.real', JSON.stringify({ ...s, test: false }));
    } catch {
      /* full */
    }
  C.migrate(s);
  phone();
  if (s.home >= 0) {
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
    home();
  } else flyTo({ x: -1054, y: -600, d: 1500 });
  refresh();
  setInterval(() => {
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
  raid ? bar() : refresh();
});
window.game = {
  closest,
  get s() {
    return s;
  },
  get raid() {
    return raid;
  },
  R,
  D,
  rivals: () => rivals(),
  at: D.at,
};
// the raid bar redraws every second, which can eat a tap, so in a raid buttons act on touch and the click that follows is ignored
let mute = 0;
ui.addEventListener('pointerdown', (ev) => {
  const e = raid && ev.target.closest('[data-a]');
  if (e && !e.disabled) {
    mute = performance.now() + 500;
    seen = '';
    e.click();
  }
});
addEventListener(
  'click',
  (ev) => {
    if (ev.isTrusted && performance.now() < mute) {
      ev.stopImmediatePropagation();
      ev.preventDefault();
    }
  },
  true,
);

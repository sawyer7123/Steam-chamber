// The battle screen: a card for every squad, orders with a tap or a drag, three powers, and one line of news at a time.
// The fight itself is in sim.js and how it looks in raid-art.js. game.js starts a battle and pays out at the end of it.
import { groundAt, hold, hooks } from './map.js';
import * as R from './rules.js';
import * as D from './base.js';
import * as SND from './sound.js';
import { I } from './icons.js';
import { fill, pc, reachOf } from './desk.js';
import { faceOf } from './phone.js';
import { goods } from './convoy.js';
const $ = (id) => document.getElementById(id),
  box = $('war'),
  canvas = $('map'),
  coachBox = $('coach'),
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  esc = (t) => String(t).replace(/[<>&]/g, ''),
  n0 = (v) => Math.floor(v).toLocaleString('en-CA'),
  clock = (v) => {
    v = Math.max(0, Math.ceil(v));
    return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
  },
  svg = (d) => `<svg viewBox="0 0 48 48"><g stroke="#17110b" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${d}</g></svg>`;
const GOF = '<svg viewBox="0 0 26 20" aria-hidden=true><path d="M2 2l11 8-11 8zM13 2l11 8-11 8z"/></svg>',
  GO1 = '<svg viewBox="0 0 20 20" aria-hidden=true><path d="M4 2l13 8-13 8z"/></svg>',
  HOLD2 = '<svg viewBox="0 0 20 20" aria-hidden=true><path d="M4 3h4.500v14H4zM11.500 3H16v14h-4.500z"/></svg>';
const IC = {
  strike: svg(
    '<g transform="rotate(38 24 24)"><path d="M24 3c2.500 0 3.500 3 3.500 9v22L24 45l-3.500-11V12c0-6 1-9 3.500-9z" fill="#ffd23f"/><path d="M3 15h42c1 3 0 6-3 7H6c-3-1-4-4-3-7z" fill="#ffb21a"/><path d="M15 36h18v4.500H15z" fill="#ffb21a"/><path d="M16 5h16" stroke-width="3.400"/></g><path d="M8 33c0-3 2-5 3.500-5S15 30 15 33v6H8zM33 37c0-3 2-5 3.500-5S40 34 40 37v6h-7z" fill="#3a4049"/>',
  ),
  patch: svg(
    '<path d="M17 14V9c0-2 1-3 3-3h8c2 0 3 1 3 3v5" fill="none" stroke-width="4"/><rect x="4" y="14" width="40" height="28" rx="6" fill="#f3f6f9"/><path d="M21 19h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="#35b56a"/>',
  ),
  rally: svg(
    '<path d="M5 20v9l9 1.500 4 11h7l-3-10 13 6V9L14 18.500z" fill="#ffb21a"/><path d="M35 9v28" stroke-width="5"/><path d="M40 17c3 3 3 9 0 12M44 12c5 6 5 16 0 22" stroke="#fff" stroke-width="3.400" fill="none"/>',
  ),
  all: svg(
    '<g fill="#d8322b"><path d="M2 40c0-7 4-10 9-10s9 3 9 10zM28 40c0-7 4-10 9-10s9 3 9 10z"/></g><circle cx="11" cy="23" r="6" fill="#f0b58a"/><circle cx="37" cy="23" r="6" fill="#d99a6c"/><path d="M13 43c0-9 5-13 11-13s11 4 11 13z" fill="#ffb21a"/><circle cx="24" cy="20" r="8" fill="#f0b58a"/><path d="M15 19a9 9 0 0118 0h3v3H15z" fill="#2a2d33"/>',
  ),
  flag: svg('<path d="M12 44V5" stroke-width="5"/><path d="M13 7c8-5 13 4 24-1v20c-11 5-16-4-24 1z" fill="#fff"/>'),
  hit: svg('<circle cx="24" cy="24" r="17" fill="none" stroke-width="9"/><circle cx="24" cy="24" r="17" fill="none" stroke="#ff5a46" stroke-width="5"/><path d="M24 2v12M24 34v12M2 24h12M34 24h12" stroke-width="9"/><path d="M24 3v10M24 35v10M3 24h10M35 24h10" stroke="#ff5a46" stroke-width="5"/>'),
  go: svg('<path d="M6 18h17V6l20 18-20 18V30H6z" fill="#ffd23f" stroke-width="3.400"/>'),
  out: svg('<path d="M10 10l28 28M38 10L10 38" stroke-width="13"/><path d="M10 10l28 28M38 10L10 38" stroke="#ff5a46" stroke-width="7"/>'),
};
// what each power is called, and what you do with it
export const POWERS = {
  strike: ['Plane', 'Drag across your target. The plane flies the way you drag.'],
  patch: ['First aid', 'Tap where the crate should land. It heals everyone standing in the circle.'],
  rally: ['Horn', ''],
};
export const crowd = R.crowdName; // what a squad is called
const one = (k) => k === 'ice'; // a truck is one thing: "your Tank is", "your Snipers are"

let api = null, // what game.js lends us: s, street
  B = null; // the battle on the screen
export const on = () => !!B;
export function init(a) {
  api = a;
}

// ---------- opening and closing ----------
export function open(raid) {
  const side = raid.h ? 1 : 0;
  B = {
    raid,
    r: raid.r,
    side, // which side you are on: 1 when it is your street they came for
    watch: (!!raid.h && !raid.live) || !!raid.tut || !!(raid.free && raid.free.tape), // only looking at what happened
    gear: side ? raid.r.gd : raid.r.gear,
    cards: [],
    pick: -1, // the card that goes in with the next tap
    sel: [], // squads waiting for an order
    all: false,
    aim: null, // the power you are placing: { k, x, y, a }
    press: null, // a finger that started on a squad or on a power's target
    to: null, // where that finger points
    echo: null, // the order you just gave stays on the map for a moment
    hot: -1,
    news: null,
    think: 0,
    line: '',
    stars: 0,
    orders: 0,
  };
  if (!B.watch) deal();
  build();
  B.pick = next(-1);
  if (raid.g !== undefined) coach();
  show(1);
}
export function close() {
  B = null;
  stop();
  box.hidden = true;
  box.textContent = '';
  coachBox.hidden = true;
}
function deal() {
  // a card for everyone you have: those who still have to go in, or those who stand guard
  const { r } = B;
  if (B.side) {
    for (const u of r.u) if (mine(u)) B.cards.push({ k: u.k, id: u.id });
    return;
  }
  for (const k of R.LINE) for (let n = 0; n < (r.left[k] || 0); n++) B.cards.push({ k, id: -1 });
}
const mine = (u) => u.o === 0 && u.side === B.side,
  theirs = (u) => u.side !== B.side && R.here(u),
  live = (u) => mine(u) && R.here(u),
  next = (from) => {
    for (let i = 1; i <= B.cards.length; i++) {
      const n = (from + i + B.cards.length) % B.cards.length;
      if (B.cards[n].id < 0) return n;
    }
    return -1;
  };

export const flat = () => innerHeight < 520 && innerWidth > innerHeight; // a phone held sideways (flat.css has the same line)
// ---------- the screen. Built once; after that only what changes is touched, so a tap never lands on something that was just replaced ----------
let E = {};
function build() {
  const { raid, r, side } = B,
    { q, h, free, M } = raid,
    o = h ? h.o : q.o,
    l = h ? h.l : q.l,
    n = B.cards.length,
    per = n > 6 && innerWidth < 700 && !flat() ? Math.ceil(n / 2) : Math.max(n, 1), // upright they stand in two rows, sideways in one
    face = M && M.face,
    H = raid.head || {
      small: side ? 'Attacking you' : free ? 'Practice' : 'Defending',
      name: `${R.BOSS[o - 1]}${l ? `, level ${l}` : ''}`,
      sub: free ? 'Nothing counts here' : esc(api.street(side ? api.s().home : q.i)),
      ic: `<img src="${faceOf(o, side ? 'mad' : face || 'calm')}" alt="">`,
    };
  box.className = `${side ? 'def' : 'att'}${B.watch ? ' watch' : ''}${n > 6 ? ' two' : ''}`;
  box.innerHTML = `<div class=whead><div class="wfoe t" style="--c:${D.COL[o] || '#ffb21a'}">${H.ic}<div><small>${H.small}</small><b>${H.name}</b><span>${H.sub}</span></div></div><div class="wtime t"><b></b><div class=wst></div></div></div>
<div class=wloot hidden></div><div class=wclk hidden><button class=wpause data-a=wpause aria-label="Pause"></button><button class=wfast data-a=fast aria-label="Double speed"></button></div><div class=wstar hidden></div>${raid.eye2 || ''}
<div class=wbot><div class="wsay t" hidden></div><div class=wrow><div class=wleft><button class="go wend" data-a=quit></button><button class="go red wnext" data-a=nextb hidden>Next street</button></div><div class=wright>${
    B.watch
      ? ''
      : `<button class="pw all" data-w=all aria-label="Everyone">${IC.all}<small>Everyone</small></button>${Object.keys(POWERS)
          .map((k) => `<button class="pw ${k}" data-w=${k} aria-label="${POWERS[k][0]}">${IC[k]}<small>${POWERS[k][0]}</small><i class=t></i></button>`)
          .join('')}`
  }</div></div>${n ? `<div class=wcards style="--n:${per}">${B.cards.map((c, i) => `<button class=sq data-w=c data-n=${i} aria-label="${crowd(c.k, B.gear)}">${pc('@' + c.k, c.k === 'boss' ? 0 : B.gear)}<b class=t></b><u></u><i class=hb><i></i></i><i class=nb><i></i></i></button>`).join('')}</div>` : ''}</div>`;
  const f = (c) => box.querySelector(c);
  E = { time: f('.wtime b'), st: f('.wst'), loot: f('.wloot'), star: f('.wstar'), say: f('.wsay'), end: f('.wend'), next: f('.wnext'), clk: f('.wclk'), fast: f('.wfast'), stop: f('.wpause'), all: f('.all'), pw: Object.fromEntries(Object.keys(POWERS).map((k) => [k, f(`.${k}`)])) };
  box.querySelectorAll('.sq').forEach((e, i) => {
    const c = B.cards[i];
    Object.assign(c, { el: e, n: e.querySelector('b'), ic: e.querySelector('u'), hp: e.querySelector('.hb i'), nv: e.querySelector('.nb i'), was: {} });
  });
  B.was = {};
  box.hidden = false;
  fill();
}
const set = (o, key, v, f) => {
  // touches the page only when something is different
  if (o[key] === v) return;
  o[key] = v;
  f(v);
};
function show(now) {
  const { raid, r, side, was } = B,
    { q, h, free } = raid,
    go = !!raid.went,
    pace = raid.speed || 1;
  set(was, 't', clock(r.way ? R.left(r) : R.TIME - r.time), (v) => (E.time.textContent = v)); // on the road: until the last truck is gone
  set(was, 's', `${r.stars}|${r.pct}`, () => (E.st.innerHTML = `${[1, 2, 3].map((n) => `<i class="${n <= r.stars ? 'on' : ''}">★</i>`).join('')}<b>${r.way ? `${r.stars}/3` : `${r.pct}%`}</b>`));
  set(was, 'end', B.watch ? (raid.head && raid.head.end) || 'Return home' : side ? 'Skip' : go ? 'End battle' : 'Leave', (v) => (E.end.textContent = v));
  set(was, 'next', !go && !side && !free && raid.more, (v) => (E.next.hidden = !v));
  box.classList.toggle('went', go || raid.g !== undefined);
  set(was, 'fast', go && raid.g === undefined && !r.over ? pace : 0, (v) => {
    // it says what you get, and it is lit while you have it
    E.clk.hidden = !v;
    E.fast.innerHTML = `${GOF}<b class=t>${Math.max(2, v)}x</b>`;
    E.fast.classList.toggle('on', v > 1);
  });
  set(was, 'stop', !!raid.stop, (v) => {
    E.stop.innerHTML = v ? GO1 : HOLD2;
    E.stop.classList.toggle('on', v);
    E.stop.setAttribute('aria-label', v ? 'Go on' : 'Pause');
  });
  if (raid.went && raid.eye2) (box.querySelector('.weye')?.remove(), (raid.eye2 = '')); // no time for a look around now
  if (raid.cv) {
    // what is still on the trucks you can get
    const all = (k) => n0(raid.cv.L.reduce((n, L, i) => n + (r.b[i].out || r.b[i].hp <= 0 ? 0 : L[k]), 0));
    set(was, 'loot', `<em>${I.cash}${all('cash')}</em><em>${I.oil}${all('oil')}</em>`, (v) => {
      E.loot.innerHTML = v;
      E.loot.hidden = false;
    });
  } else if (raid.sp) {
    set(was, 'loot', raid.sp.left(r), (v) => {
      E.loot.innerHTML = v; // what is still in the safe of that place
      E.loot.hidden = false;
    });
  } else if (!side && !free) {
    const p = 1 - Math.max(r.pct, (api.s().paid || {})[q.i] || 0) / 100,
      L = R.loot(q.x ?? (q.l || 1)),
      left = (f) => R.extras(q.x ?? (q.l || 1), r.b.map((b) => (f(b) ? b : {})), (api.s().paidx || {})[q.i]),
      X = left((b) => b.hp > 0),
      all = 1 - ((api.s().paid || {})[q.i] || 0) / 100;
    // before: what there is to get. Once you are in: what you have got, and it runs up while cash flies out of their walls
    const G = (B.got ||= { cash: 0, oil: 0, at: 0 }),
      Y = go && !B.full ? (B.full = left(() => true)) : B.full;
    let rise = 0;
    for (const k of ['cash', 'oil']) {
      const to = Y ? L[k] * (all - p) + Y[k] - X[k] : 0;
      if (to - G[k] > 1) {
        rise = 1;
        G[k] += Math.max(1, (to - G[k]) * 0.3);
      } else G[k] = to;
    }
    set(was, 'loot', go ? `<u class=t>You took</u><em>${I.cash}<b>${n0(G.cash)}</b></em><em>${I.oil}<b>${n0(G.oil)}</b></em>` : `<u class=t>You can take</u><em>${I.cash}${n0(L.cash * p + X.cash)}</em><em>${I.oil}${n0(L.oil * p + X.oil)}</em>`, (v) => {
      E.loot.innerHTML = v;
      E.loot.hidden = false;
    });
    set(was, 'rise', rise, (v) => E.loot.classList.toggle('rise', !!v));
  }
  if (!B.watch) cards(go);
  say(now);
}
function cards(go) {
  const { r, was, side } = B,
    P = r.pow[side],
    boss = r.boss[side];
  B.cards.forEach((c, i) => {
    const u = c.id < 0 ? null : r.u[c.id],
      st = !u ? 'wait' : u.hp <= 0 ? 'out' : u.st === 'gone' ? 'out' : u.st === 'run' ? 'run' : 'live',
      on = B.all ? st === 'live' : u ? B.sel.includes(c.id) : i === B.pick && !B.sel.length && !B.aim;
    set(c.was, 'c', `sq ${st}${on ? ' on' : ''}${st === 'live' && r.time - u.ouch < 0.35 ? ' ouch' : ''}${st === 'live' && u.fire > r.time ? ' hot' : ''}`, (v) => (c.el.className = v));
    set(c.was, 'n', c.k === 'ice' ? '' : u ? `${st === 'out' && u.hp <= 0 ? '' : R.heads(u)}` : `${R.MEN[c.k]}`, (v) => (c.n.textContent = v));
    set(c.was, 'i', st === 'run' ? 'flag' : st === 'out' ? 'out' : u && u.ord ? (u.ord.k === 'hit' ? 'hit' : 'go') : '', (v) => (c.ic.innerHTML = v ? IC[v] : ''));
    set(c.was, 'h', u ? Math.ceil((50 * u.hp) / u.max) : 50, (v) => {
      c.hp.style.transform = `scaleX(${v / 50})`;
      c.hp.style.background = v > 27 ? '#5ecb3f' : v > 13 ? '#ffb21a' : '#ff4a3c';
    });
    set(c.was, 'm', u ? Math.round(u.mor / 4) : 25, (v) => (c.nv.style.transform = `scaleX(${v / 25})`));
  });
  for (const k in E.pw)
    set(was, k, `${P[k]}|${!(P[k] > 0) || (k === 'rally' && !(boss && R.here(boss)))}|${!!(B.aim && B.aim.k === k)}|${k === 'rally' && P[k] > 0 && r.u.some((u) => mine(u) && u.st === 'run') && !!boss && R.here(boss)}`, (v) => {
      const [n, off, on, ping] = v.split('|'),
        e = E.pw[k];
      e.lastChild.textContent = n;
      e.classList.toggle('off', off === 'true');
      e.classList.toggle('on', on === 'true');
      e.classList.toggle('ping', ping === 'true');
    });
  set(was, 'all', `${go && r.u.some((u) => live(u) && u.st !== 'run')}|${B.all}`, (v) => {
    const [ok, on] = v.split('|');
    E.all.classList.toggle('off', ok !== 'true');
    E.all.classList.toggle('on', on === 'true');
  });
}

// ---------- one line at a time: what just happened, or what you can do now ----------
export function news(t, tone = '', ms = 2200, w = 1) {
  // w = how much it matters: something that matters less waits for nobody and is simply dropped
  if (!B) return;
  const now = performance.now();
  if (B.news && now < B.news.to && w < B.news.w) return;
  B.news = { t, tone, w, to: now + ms };
  say(now);
}
const name = (u) => {
  const us = mine(u),
    k = u.k === 'boss' ? (u.o ? R.BOSS[u.o - 1] : 'You') : `${us ? 'Your' : 'Their'} ${crowd(u.k, u.g)}`;
  return [k, one(u.k) || (u.k === 'boss' && u.o) ? 'is' : 'are'];
};
function say(now = performance.now()) {
  const { raid, r } = B,
    N = B.news && now < B.news.to ? B.news : null,
    old = (api.s().told || 0) >= 4 || !!(api.s().P && api.s().P.st && api.s().P.st.n >= 6); // you have done this a few times
  let t = N ? N.t : '',
    c = N ? N.tone : 'tip';
  if (!N && !B.watch && !r.over && raid.g === undefined) {
    if (B.aim) t = POWERS[B.aim.k][1];
    else if (B.press && B.press.drag) t = 'Let go on what they should attack, or on the spot to hold.';
    else if (B.all) t = B.side ? 'Everyone. Tap who to fight, or a spot to hold.' : 'Everyone. Tap what to attack, or a spot to go to.';
    else if (B.sel.length) {
      const u = r.u[B.sel[0]];
      if (old) t = `${crowd(u.k, u.g)}${u.k === 'ice' || u.k === 'boss' ? '' : `, ${R.heads(u)} of ${R.MEN[u.k]} up`}. Tap a target.`;
      else t = `${crowd(u.k, u.g)}${u.k === 'ice' || u.k === 'boss' ? '' : `, ${R.heads(u)} of ${R.MEN[u.k]} up`}. Tap ${B.side ? 'who to fight' : 'what to attack'}, or a spot to ${B.side ? 'hold' : 'go to'}.`;
    } else if (B.pick >= 0 && !raid.went && old) t = ''; // you know how by now, and the street is easier to see without it
    else if (B.pick >= 0 && !raid.went && raid.cv) t = `Tap beside the bus to send in ${B.cards[B.pick].k === 'boss' ? 'yourself' : `your ${crowd(B.cards[B.pick].k, B.gear)}`}. Hold to send everyone. Then they start driving.`;
    else if (B.pick >= 0 && !raid.went) t = `Tap outside the white line to send in ${B.cards[B.pick].k === 'boss' ? 'yourself' : `your ${crowd(B.cards[B.pick].k, B.gear)}`}. Hold to send everyone.`;
    else if (B.pick < 0 && raid.went && !B.orders && (api.s().told || 0) < 4 && r.time > 2 && r.time < 11) t = `They fight on their own. To step in, tap a squad, then tap ${B.side ? 'who to fight' : 'what to attack'}.`;
  }
  set(B.was, 'say', `${c}|${t}`, () => {
    E.say.hidden = !t;
    E.say.className = `wsay t ${c}`;
    E.say.textContent = t;
  });
}

// ---------- squads and targets under a finger ----------
const house = (g) => {
  // the building you mean: where it stands, or its roof
  let m = 15,
    o = null;
  for (const b of B.r.b) {
    if (b.hp <= 0 || b.trap || b.down) continue;
    if (B.r.way) {
      // a truck is long: anywhere between its bumpers counts, and so does its roof
      const C = Math.cos(b.a),
        N = Math.sin(b.a);
      for (const up of [0, 5]) {
        const dx = g.x - b.x,
          dy = g.y - up - b.y,
          e = Math.hypot(Math.max(0, Math.abs(dx * C + dy * N) - 12), dy * C - dx * N);
        if (e < Math.min(m, 10)) {
          m = e;
          o = b;
        }
      }
      continue;
    }
    const e = Math.min(Math.hypot(b.x - g.x, b.y - g.y), Math.hypot(b.x - g.x, b.y - g.y + 13) * 1.1);
    if (e < m) {
      m = e;
      o = b;
    }
  }
  return o;
};
const r1 = (v) => (B.raid.rec ? Math.round(v * 2) / 2 : Math.round(v * 10) / 10), // in a buddy's fight every place is on the half metre, because that is how it goes into the link
  bound = (v, c) => (B.raid.rec ? clamp(v, c - 900, c + 900) : v); // and never farther away than fits in it
function target(px, py) {
  // what an order would mean here: a banner first, then people, then a building, then the ground
  const g = groundAt(px, py);
  if (!g) return null;
  let u = D.who(px, py, theirs, -1e9);
  if (u < 0) u = D.who(px, py, theirs, 12);
  if (u >= 0) return { k: 'hit', u };
  const b = !B.side && house(g);
  return b ? { k: 'hit', n: b.n } : { k: 'go', x: bound(r1(g.x), B.r.b[0].x), y: bound(r1(g.y), B.r.b[0].y) };
}
function mark() {
  // tells the drawing what you are doing
  const now = performance.now(),
    e = B.echo && now < B.echo.to ? B.echo : null,
    a = B.aim,
    P = a && R.POWER[a.k],
    t = B.to;
  D.marks({
    me: 0,
    sel: B.sel.length ? B.sel : e ? e.ids : [],
    all: B.all,
    to: t ? (t.n !== undefined ? { n: t.n } : t.u !== undefined ? { u: t.u } : { x: t.x, y: t.y }) : null,
    aim: a && a.x !== undefined ? { k: a.k, x: a.x, y: a.y, R: P.R, a: a.a } : null,
    hot: B.hot,
  });
}
function free() {
  // nothing picked, time runs normally again
  B.sel = [];
  B.all = false;
  B.aim = null;
  B.press = null;
  B.to = null;
}
export function letgo() {
  // Escape: whoever was picked is not picked any more. True when there was somebody
  if (!B || !(B.sel.length || B.all || B.aim)) return false;
  free();
  mark();
  show();
  return true;
}
const started = () => {
  if (!B.raid.went) B.raid.go();
};
function choose(ids) {
  free();
  B.sel = ids;
  B.think = performance.now();
  B.news = null;
  SND.ui('tap');
  look(null);
  mark();
  show();
}
function pickAll() {
  const was = B.all;
  free();
  if (!was && B.r.u.some((u) => live(u) && u.st !== 'run')) B.all = true;
  B.think = performance.now();
  B.news = null;
  SND.ui('tap');
  mark();
  show();
}
function tell(o) {
  // the order goes out
  const { r, raid } = B,
    ids = B.all ? r.u.filter((u) => live(u)).map((u) => u.id) : B.sel.slice(),
    u = r.u[ids[0]],
    n = R.order(r, ids, o);
  if (!n) {
    SND.ui('no');
    news(!u || u.st === 'run' ? 'They are running. Sound the horn to turn them round.' : o.u !== undefined ? 'They cannot shoot at drones.' : 'They cannot do that.', 'bad', 2200, 3);
    free();
    mark();
    return show();
  }
  log('o', ids, o);
  B.orders++;
  const s = api.s();
  if (B.orders === 1) s.told = (s.told || 0) + 1;
  B.echo = { ids, to: performance.now() + 1400 };
  SND.ui('order');
  free();
  mark();
  show();
}
function log(...c) {
  // when it is your own street, what you ordered is part of the story, so the replay shows it too
  const { raid, r } = B;
  if (raid.rec) return void raid.rec.push([r.n, ...c]); // for the link
  if (!raid.live) return;
  (raid.h.cmd ||= []).push([r.n, ...c]);
  r.nc = raid.h.cmd.length;
}
function look(b) {
  // one of their guns: how far it reaches
  B.gun = b ? performance.now() : 0;
  D.reach(b && R.RANGE[b.k] ? reachOf(b.k, b.l, b, [255, 60, 40]) : [], 1);
}
const GUNSAY = {
  cannon: 'One heavy shell at a time.',
  tower: 'Long reach, but bullets bounce off trucks.',
  coil: 'It hits a whole group, but not inside the blue circle.',
  mg: 'Mows people down. Send trucks.',
  hid: 'Heavy shells, up close.',
};

// ---------- sending them in ----------
let hot = 0;
function send(x, y, pour) {
  const { r } = B,
    c = B.cards[B.pick];
  if (!c || c.id >= 0) return false;
  x = r1(x);
  y = r1(y);
  const e = R.drop(r, c.k, x, y);
  if (e) {
    if (!pour) {
      SND.ui('no');
      news(e, 'bad', 1800, 3);
      if (R.inZone(r.zone, x, y)) {
        D.zone(r.zone, 1);
        clearTimeout(hot);
        hot = setTimeout(() => B && B.pick >= 0 && D.zone(B.r.zone), 700);
      }
    }
    return false;
  }
  c.id = r.u.length - 1;
  if (B.raid.rec) log('d', c.k, x, y);
  B.news = null;
  look(null);
  B.pick = next(B.pick);
  if (B.pick < 0) D.zone();
  started();
  show();
  return true;
}

// ---------- powers ----------
function power(k) {
  const { r, side } = B,
    b = r.boss[side];
  if (B.aim && B.aim.k === k) {
    free();
    mark();
    return show();
  }
  if (!(r.pow[side][k] > 0)) {
    SND.ui('no');
    return news('You have used them all.', 'bad', 1800, 3);
  }
  if (k === 'rally') {
    if (!b || !R.here(b)) {
      SND.ui('no');
      return news(b ? 'You are down. Nobody can sound the horn now.' : 'You have to be out there yourself before you can sound the horn.', 'bad', 2600, 3);
    }
    use('rally', b.x, b.y, 0);
    news('Everyone near you is fired up!', 'good', 2000, 3);
    return;
  }
  free();
  B.aim = { k, a: 0 };
  B.think = performance.now();
  B.news = null;
  SND.ui('tap');
  mark();
  show();
}
function use(k, x, y, a) {
  const { r, side } = B,
    e = R.cast(r, k, r1(x), r1(y), Math.round(a * 100) / 100, side);
  free();
  if (e) {
    SND.ui('no');
    news(e, 'bad', 2000, 3);
  } else {
    log('c', k, r1(x), r1(y), Math.round(a * 100) / 100);
    started();
  }
  mark();
  show();
  return !e;
}
function heading(x, y) {
  // without a drag: in over your own people, and on a road along it, over as many trucks as it can
  if (B.r.way) {
    const b = B.r.b.filter((b) => b.hp > 0 && !b.out).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
    if (b) return b.a;
  }
  const L = B.r.u.filter(live);
  if (!L.length) return Math.atan2(B.r.mid[1] - y, B.r.mid[0] - x) || 0;
  return Math.atan2(y - L.reduce((n, u) => n + u.y / L.length, 0), x - L.reduce((n, u) => n + u.x / L.length, 0));
}

// ---------- fingers ----------
export function pause() {
  // the clock stops, and you can look round and give orders
  if (!B || B.r.over || B.raid.done || !B.raid.went || B.raid.g !== undefined) return;
  B.raid.stop = !B.raid.stop;
  news(B.raid.stop ? (B.watch ? 'Paused.' : 'Paused. You can still give orders.') : 'Go!', '', B.raid.stop ? 1e9 : 900, 4);
  show();
}
const idle = () => !B || B.watch || B.r.over || B.raid.done;
hooks.grab = (px, py) => {
  // does this finger belong to us from the start? Yes when it lands on one of your squads, or when you are placing a power
  if (idle()) return false;
  const g = groundAt(px, py);
  if (!g) return false;
  if (B.aim) {
    B.press = { aim: 1, px, py, x: g.x, y: g.y };
    Object.assign(B.aim, { x: g.x, y: g.y, a: heading(g.x, g.y) });
    B.think = performance.now();
    mark();
    return true;
  }
  if (B.raid.g !== undefined || B.all) return false;
  if (B.pick >= 0 && !B.sel.length && !R.inZone(B.r.zone, g.x, g.y) && !(B.r.way && D.who(px, py, (u) => live(u) && u.st !== 'run', -1e9) >= 0)) return false; // still sending people in: that tap is for the next squad
  let id = D.who(px, py, (u) => live(u) && u.st !== 'run', -1e9);
  if (id < 0) id = D.who(px, py, (u) => live(u) && u.st !== 'run', 10);
  if (id < 0) return false;
  B.press = { id, px, py };
  return true;
};
hooks.move = (px, py) => {
  const p = B && B.press;
  if (!p) return;
  const d = Math.hypot(px - p.px, py - p.py);
  if (p.aim) {
    const g = groundAt(px, py);
    if (!g || !B.aim) return;
    if (B.aim.k === 'strike') {
      if (d > 14) {
        // from where the finger went down to where it is now, through the middle
        B.aim.a = Math.atan2(g.y - p.y, g.x - p.x);
        B.aim.x = (p.x + g.x) / 2;
        B.aim.y = (p.y + g.y) / 2;
      }
    } else Object.assign(B.aim, { x: g.x, y: g.y });
    B.think = performance.now();
    return mark();
  }
  if (!p.drag && d < 12) return;
  if (!p.drag) {
    p.drag = 1;
    if (!B.sel.includes(p.id)) B.sel = [p.id];
    SND.ui('tap');
  }
  B.think = performance.now();
  B.to = target(px, py);
  mark();
  show();
};
canvas.addEventListener('pointerup', (e) => {
  const p = B && B.press;
  if (!p || !e.isPrimary) return;
  B.press = null;
  B.to = null;
  if (idle()) return free();
  if (p.aim) return void (B.aim && use(B.aim.k, B.aim.x, B.aim.y, B.aim.a) && B.raid.g !== undefined && forward());
  if (p.drag) {
    const t = target(e.clientX, e.clientY);
    return t ? tell(t) : (free(), mark());
  }
  onSquad(p.id, e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', () => B && B.press && ((B.press = null), (B.to = null), mark()));
canvas.addEventListener('pointerdown', (e) => {
  if (!B) return;
  if (!e.isPrimary) {
    // a second finger: you are moving the map, not giving an order
    stop();
    if (B.press) {
      if (B.press.aim && B.aim) B.aim.x = undefined;
      B.press = B.to = null;
      mark();
    }
    return;
  }
  stop();
  if (idle() || e.button || B.press || B.aim || B.sel.length || B.all || B.pick < 0 || B.raid.g !== undefined) return;
  down = { x: e.clientX, y: e.clientY, t: setTimeout(pour, 280) }; // hold a finger down and they keep coming
});
let down = null;
function pour() {
  if (!down || !B) return;
  const go = () => {
    const g = down && B && groundAt(down.x, down.y);
    if (!g || B.pick < 0) return stop();
    if (!send(g.x, g.y, 1) && !down.n) {
      send(g.x, g.y); // says why not
      return stop();
    }
    down.n = 1;
  };
  hold();
  go();
  if (down) down.i = setInterval(go, 170);
}
function stop() {
  if (!down) return;
  clearTimeout(down.t);
  clearInterval(down.i);
  down = null;
}
canvas.addEventListener('pointermove', (e) => {
  if (!B) return;
  if (!down) {
    if (e.pointerType === 'mouse' && !e.buttons && !idle() && B.raid.g === undefined) over(e.clientX, e.clientY);
    return;
  }
  if (!e.isPrimary) return;
  if (!down.i && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) return stop();
  if (down.i) {
    down.x = e.clientX;
    down.y = e.clientY;
  }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, stop);
let lastOver = 0;
function over(px, py) {
  // a mouse on top of one of your squads lights it up, and with a squad picked the line follows the mouse
  const now = performance.now();
  if (now - lastOver < 50) return;
  lastOver = now;
  const id = D.who(px, py, (u) => live(u) && u.st !== 'run', 10),
    to = B.sel.length || B.all ? target(px, py) : null;
  if (id === B.hot && JSON.stringify(to) === JSON.stringify(B.to)) return;
  B.hot = id;
  B.to = to;
  canvas.style.cursor = id >= 0 || to ? 'pointer' : '';
  mark();
}
function onSquad(id, px, py) {
  // a tap on one of your own
  if (B.sel.length && !B.sel.includes(id)) {
    // somebody else is picked: this close to an enemy or a building you meant that, unless you hit the banner itself
    if (D.who(px, py, live, -1e9) !== id) {
      const t = target(px, py);
      if (t && t.k === 'hit') return tell(t);
    }
    return choose([id]);
  }
  if (B.sel.includes(id)) {
    const t = target(px, py);
    if (t && t.u !== undefined && D.who(px, py, live, -1e9) !== id) return tell(t);
    free();
    mark();
    return show();
  }
  choose([id]);
}
export function tap(px, py) {
  // the map was tapped, and no squad of yours was under the finger
  if (idle() || B.press) return;
  const g = groundAt(px, py);
  if (!g) return;
  if (B.raid.g !== undefined) return lesson(g, px, py);
  if (B.sel.length || B.all) {
    const t = target(px, py);
    return t && tell(t);
  }
  const b = house(g),
    out = !R.inZone(B.r.zone, g.x, g.y);
  if (b && B.raid.cv) {
    const q = B.raid.cv.L[b.n],
      [n, t] = goods(q.k);
    SND.ui('tap');
    return news(`${n}. ${t}`, 'tip', 3600, 2);
  }
  if (B.pick >= 0 && out) return void send(g.x, g.y);
  if (b && !B.side) {
    look(b);
    const x = R.RANGE[b.k];
    return news(`${R.NAME[b.k]}, level ${b.l}. ${x ? `${GUNSAY[b.k]} It hits for ${n0(b.dps)} a second inside the red circle.` : R.SAY[b.k].split('.')[0] + '.'}`, 'tip', 3600, 2);
  }
  if (B.pick >= 0) send(g.x, g.y);
}
box.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-w]');
  if (!e || !B || B.watch) return;
  if (idle()) return;
  const w = e.dataset.w,
    G = B.raid.g !== undefined ? GUIDE[B.raid.g] : null;
  if (G && !(w === G.aim || (w === 'c' && (G.sel || G.drop)))) return;
  if (w === 'all') pickAll();
  else if (w !== 'c') {
    power(w);
    if (G && G.aim && B.aim) forward();
  } else {
    const c = B.cards[+e.dataset.n],
      u = c.id < 0 ? null : B.r.u[c.id];
    if (!u) {
      if (G) return;
      free();
      B.pick = +e.dataset.n;
      SND.ui('tap');
      mark();
      return show();
    }
    if (G && G.sel !== c.k) return;
    if (u.hp <= 0 || u.st === 'gone') return news(`${name(u)[0]} ${name(u)[1]} out of this one.`, '', 1600, 2);
    if (u.st === 'run') return news(`${name(u)[0]} ${name(u)[1]} running. Sound the horn to turn them round.`, 'bad', 2400, 2);
    if (B.sel.includes(c.id)) {
      if (G) return;
      free();
      mark();
      return show();
    }
    choose([c.id]);
    if (G) forward();
  }
});
addEventListener('keydown', (e) => {
  // on a computer: 1 to 9 and 0 pick a squad, A is everyone, Q W E are the powers, space stops the clock
  if (idle() || B.raid.g !== undefined || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase(),
    n = '1234567890'.indexOf(k);
  if (n >= 0 && B.cards[n]) B.cards[n].el.click();
  else if (k === 'a') pickAll();
  else if (k === 'q') power('strike');
  else if (k === 'w') power('patch');
  else if (k === 'e') power('rally');
  else if (k === ' ' && B.raid.went) {
    e.preventDefault();
    pause();
  } else if (k === 'escape') {
    free();
    mark();
    show();
  }
});

// ---------- every frame, and after every step of the fight ----------
let slow = 1;
export function pace(dt) {
  // how fast time runs. It slows down while you decide, but not for ever
  if (!B) return 1;
  const now = performance.now(),
    think = !B.watch && (B.sel.length || B.all || B.aim || (B.press && B.press.drag)) && now - B.think < 7000;
  slow += ((think ? 0.28 : 1) - slow) * Math.min(1, dt * 12); // OURS: about a quarter of normal speed, seven seconds at most
  box.classList.toggle('slow', slow < 0.7);
  return slow * (B.raid.speed || 1);
}
let shown = 0;
export const atRest = () => !!B && !B.sel.length && !B.all && !B.aim && !B.press && B.hot < 0; // nobody is choosing anything right now
export const allIn = () => !!B && (B.watch || !B.cards.some((c) => c.id < 0));
export function frame(now) {
  if (!B) return;
  if (B.echo && now > B.echo.to) {
    B.echo = null;
    mark();
  }
  if (B.gun && now - B.gun > 5000) look(null);
  if (now - shown < 90) return;
  shown = now;
  if (B.sel.length) {
    // somebody you picked broke or went down meanwhile
    const L = B.sel.filter((i) => live(B.r.u[i]) && B.r.u[i].st !== 'run');
    if (L.length !== B.sel.length) {
      if (L.length) B.sel = L;
      else free();
      mark();
    }
  }
  show(now);
}
const STAR = `<svg viewBox="0 0 100 96" aria-hidden=true><defs><linearGradient id=sg x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color="#fff3a8"/><stop offset=.45 stop-color="#ffd23f"/><stop offset=1 stop-color="#f08a12"/></linearGradient></defs><path d="M50 5 62.5 33 93 36.500 70 57 76.500 87.500 50 72 23.500 87.500 30 57 7 36.500 37.500 33Z" fill="url(#sg)" stroke="#2a1606" stroke-width=7 stroke-linejoin=round /><path d="M50 17 58 36 50 46 41.500 36Z" fill="#fffbe0" opacity=.85 /></svg>`;
function star(n, t) {
  // a star in the middle of the screen, as big as it feels, and then it flies to its place in the corner (Clash)
  const to = E.st.children[n - 1]?.getBoundingClientRect(),
    w = E.star;
  if (!to) return;
  w.hidden = true;
  w.innerHTML = `<span>${STAR}</span><b class=t>${t}</b>`;
  const y = innerHeight * (flat() ? 0.36 : 0.34);
  w.style.cssText = `top:${y}px;--x:${to.x + to.width / 2 - innerWidth / 2}px;--y:${to.y + to.height / 2 - y}px`;
  void w.offsetWidth; // from the start again, also when the last one is still on its way
  w.hidden = false;
  clearTimeout(B.fly);
  B.fly = setTimeout(() => (w.hidden = true), 1900);
}
const seldom = (k, s) => {
  // the same kind of news at most once in so many seconds
  const t = B.r.time,
    q = (B.said ||= {});
  if (t - (q[k] ?? -99) < s) return false;
  q[k] = t;
  return true;
};
export function stepped() {
  // what happened in this step, in words
  const { r, raid, side } = B;
  for (const e of r.ev) event(e);
  if (r.way) {
    if (r.stars > B.stars) {
      const b = r.b.find((b) => b.hp <= 0 && !b.told);
      B.stars = r.stars;
      if (b) b.told = 1;
      news(r.stars > 2 ? 'That was the last one. Nothing got past you!' : `${b ? goods(raid.cv.L[b.n].k)[0] : 'That truck'} is yours! That is ${r.stars} of 3.`, 'good', 2600, 4);
      SND.ui('star', r.stars);
    }
    return;
  }
  if (r.stars > B.stars || r.pct >= 50 !== !!B.half || r.b[0].hp <= 0 !== !!B.home) {
    const first = r.pct >= 50 && !B.half,
      home = r.b[0].hp <= 0 && !B.home;
    B.half = r.pct >= 50;
    B.home = r.b[0].hp <= 0;
    B.stars = r.stars;
    if (!B.watch) {
      star(r.stars, home ? (side ? 'Your house is down' : `Their ${raid.sp ? 'vault' : 'house'} is down`) : first ? (side ? 'Half your base is down' : 'Half the base is down') : side ? 'Everything is down' : 'You wrecked everything');
      if (!side) SND.ui('star', r.stars);
    }
  }
  if (raid.g !== undefined && GUIDE[raid.g].till && GUIDE[raid.g].till(r, B)) forward();
}
function event(e) {
  if (B.watch) return;
  const { r, raid, side } = B,
    u = e.u === undefined ? null : r.u[e.u],
    us = u && mine(u),
    pal = u && !us && u.side === side,
    [n, is] = u ? name(u) : [],
    horn = r.pow[side].rally > 0 && r.boss[side] && R.here(r.boss[side]) && r.boss[side].o === 0;
  if (pal && e.k !== 'turn') return;
  if (e.k === 'bus') news('They pushed the bus out of the way!', 'bad', 2600, 3);
  else if (e.k === 'past') news('One of them squeezes past the wreck.', 'bad', 2200, 2);
  else if (e.k === 'away') news(`${goods(raid.cv.L[e.n].k)[0]} got away.`, 'bad', 2600, 3);
  else if (e.k === 'wake' && !us && !B.woke) {
    B.woke = 1;
    news(r.way ? 'The people beside the trucks have seen you.' : 'Their guards are awake and coming for you.', 'bad', 2400, 2);
  } else if (['break', 'steady', 'down', 'gone', 'flank'].includes(e.k) && !seldom(`${e.k}${us}`, { break: 9, steady: 12, flank: 25 }[e.k] || 7)) return;
  else if (e.k === 'break') us ? news(`${n} ${is} running away.${horn ? ' Sound the horn!' : ''}`, 'bad', 3000, 3) : news(`${n} ${is} running!`, 'good', 1700, 2);
  else if (e.k === 'steady' && us && !r.ev.some((q) => q.k === 'horn')) news(`${n} turned round and ${is} back in it.`, 'good', 1700, 1);
  else if (e.k === 'down') us ? news(`${n} ${is} out.`, 'bad', 2000, 2) : news(`${n} ${is} out!`, 'good', 1700, 2);
  else if (e.k === 'gone' && us) news(`${n} left the fight.`, 'bad', 2000, 2);
  else if (e.k === 'flank') us ? news(`${n} ${is} being hit from the side.`, 'bad', 1900, 1) : news('You hit them from the side. That hurts!', 'good', 1700, 1);
  else if (e.k === 'boss' && !us) news(`${R.BOSS[u.o - 1]} is here in person!`, 'bad', 2800, 3);
  else if (e.k === 'boss' && us && !side && B.raid.g === undefined) news('You are out there yourself. Your people fight better near you.', 'good', 2600, 1);
  else if (e.k === 'bossdown') us ? news('You are down! Everyone lost heart.', 'bad', 3200, 4) : news(`${n} is down! Their whole gang lost heart.`, 'good', 3200, 4);
  else if (e.k === 'turn' && !B.turned) {
    B.turned = 1;
    news(`${R.BOSS[u.o - 1]}'s people turned on you!`, 'bad', 3400, 4);
  } else if (e.k === 'horn' && e.o) news(`${R.BOSS[e.o - 1]} sounded the horn. They are fired up.`, 'bad', 2200, 2);
}

// ---------- the practice raid: it stops at every step and says what to do and why. fx = the same thing in the Fixer's words, on your first real raid (guide.js) ----------
export const GUIDE = [
  { say: 'This is practice, so nothing counts. That gun is a cannon. It shoots whoever is closest inside the red circle.', fx: "Same cannon as yours. It shoots whoever is closest inside that red circle. So let's give it something to shoot at.", ok: 1, face: ['cannon', 1, 1], ring: 1 },
  { say: `Nobody can start inside the white line. Tap the marker to send in your ${R.NAMES.ice[0]}. It can take a beating, so it goes first.`, fx: `Nobody gets dropped inside the white line. Tap the marker and send in your ${R.NAMES.ice[0]}. It can take a beating, so it goes first.`, drop: 'ice', ring: 1 },
  { till: (r) => r.shots.some((q) => q.n !== undefined) && r.time > 3 },
  { say: `See the cannon turn? It is busy with the truck. Now send in the ${R.crowdName('goon', 0)}, ten neighbours with shotguns.`, fx: `See the cannon turn? It's busy with the truck. Now the ${R.crowdName('goon', 0)}. Ten neighbours with shotguns.`, drop: 'goon' },
  { say: `${R.crowdName('sparky', 0)} shoot from far away but go down easily, so they go in last.`, fx: `${R.crowdName('sparky', 0)} shoot from far away but go down easily. So they go in last.`, drop: 'sparky' },
  { say: 'Now go in yourself. Your people keep their nerve when you are close, and they lose heart when you go down.', fx: "Now you. People stay brave when you're close, and they lose heart when you go down. So don't go down.", drop: 'boss' },
  { till: (r, B) => r.time > (B.mark ||= r.time + 1.2) },
  { say: `They all fight on their own. When you know better, step in. Tap your ${R.crowdName('sparky', 0)}.`, fx: `They fight on their own. When you know better, step in. Tap your ${R.crowdName('sparky', 0)}.`, sel: 'sparky' },
  { say: 'Time slows down while you decide. Tap the cannon, and they go for it.', fx: 'Time slows down while you think. I wish I had that. Now tap the cannon, and they go for it.', hit: 1, face: ['cannon', 1, 1] },
  { till: (r) => r.b[1].hp <= 0 || r.time > 60 },
  { say: 'You have three tricks as well: a plane, first aid, and your horn, which turns people round when they run. Tap the plane.', fx: 'You have three tricks too: a plane, first aid, and a horn that turns people round when they run. Tap the plane.', aim: 'strike', face: [] },
  { say: 'Now press on their house and drag. The plane flies the way you drag.', fx: "Press on their house and drag. The plane flies the way you drag. I know the pilot. Don't ask.", cast: 1, face: ['hq', 1, 1] },
  { till: (r) => r.pct >= 50 },
  {
    say: (r) => (r.stars > 1 ? 'Half the base is down, that is one star. Their house is down too, that is the second. Two stars and you take the street. Wreck everything for the third.' : 'Half the base is down. That is one star. Their house is the second star, and wrecking everything is the third. Two stars and you take the street.'),
    fx: (r) => (r.stars > 1 ? 'Half the base is down, that is one star. The house is down, that is two, and with two the street is yours. Wreck the rest for the third.' : 'Half the base is down. That is one star. Get the house and you have two, and with two the street is yours. The third is for wrecking everything.'),
    ok: 1,
    face: ['hq', 1, 1],
  },
  { till: () => false },
];
const here = (k) => B.r.u.find((u) => live(u) && u.k === k && u.st !== 'run');
function coach() {
  const { raid, r } = B,
    G = GUIDE[raid.g];
  raid.pause = !G.till;
  coachBox.hidden = !!G.till;
  box.classList.toggle('taught', !G.till);
  for (const e of box.querySelectorAll('.here')) e.classList.remove('here');
  D.setPlates([]);
  if (G.till) return show();
  if (G.sel && !here(G.sel)) return forward(); // they did not make it that far: skip the part about orders
  if (G.hit && !(B.sel.length && r.b[G.hit].hp > 0)) return ((raid.g = GUIDE.findIndex((q, i) => i > raid.g && q.aim)), coach());
  D.reach(G.ring ? r.b.filter((b) => R.RANGE[b.k]).flatMap((b) => reachOf(b.k, b.l, b, [255, 60, 40])) : [], 1);
  if (G.drop) B.pick = B.cards.findIndex((c) => c.k === G.drop && c.id < 0);
  const f = G.face || [`@${G.drop || G.sel}`, 0, 0],
    T = (raid.lead && G.fx) || G.say;
  coachBox.classList.toggle('fx', !!raid.lead);
  coachBox.innerHTML = `<span class=cp>${f.length ? pc(...f) : IC.strike}${raid.lead ? `<img src="${faceOf(4, 'calm')}" alt="">` : ''}</span><div>${raid.lead ? '<b class="t fx-h">The Fixer</b>' : ''}<p>${T.call ? T(r) : T}</p>${G.ok ? '<button class=go data-a=gnext>Got it</button>' : ''}</div>`;
  fill();
  const at = (x, y, h, t, f) => D.setPlates([{ x, y, h, far: 9000, cls: 'mk', html: `<div class="t">${t}</div><div class=ping></div>`, on: f }]);
  if (G.drop) {
    const m = clear(G.drop);
    at(m.x, m.y, 0, 'Tap here', () => into(m.x, m.y));
  } else if (G.sel) {
    const u = here(G.sel);
    at(u.x, u.y, 0, 'Tap them', () => (choose([u.id]), forward()));
    B.cards.forEach((c) => c.id === u.id && c.el.classList.add('here'));
  } else if (G.hit) at(r.b[G.hit].x, r.b[G.hit].y, 8, 'Tap it', () => (tell({ k: 'hit', n: G.hit }), forward()));
  else if (G.aim) E.pw[G.aim].classList.add('here');
  else if (G.cast) at(r.b[0].x, r.b[0].y, 8, 'Drag from here');
  show();
}
export function forward() {
  if (!B || B.raid.g === undefined) return;
  B.raid.g++;
  B.think = performance.now();
  coach();
}
function into(x, y) {
  // everyone of this kind goes in together
  const k = GUIDE[B.raid.g].drop;
  let n = 0;
  while ((B.pick = B.cards.findIndex((c) => c.k === k && c.id < 0)) >= 0 && n++ < 9) if (!send(x, y)) return;
  forward();
}
function lesson(g, px, py) {
  const G = GUIDE[B.raid.g];
  if (G.drop) into(g.x, g.y);
  else if (G.sel) {
    const id = D.who(px, py, (u) => live(u) && u.k === G.sel, 40);
    if (id >= 0) (choose([id]), forward());
  } else if (G.hit) {
    const b = house(g);
    if (b && b.n === G.hit) (tell({ k: 'hit', n: b.n }), forward());
  }
}
function clear(k) {
  // the clearest spot outside the line, near the cannon
  const { r } = B,
    c = r.b[1],
    far = k === 'sparky' ? 12 : 3,
    hid = flat() ? (px, py) => px < 60 || px > innerWidth - 60 || py < 150 || py > innerHeight - 96 || (py > innerHeight - 190 && px > innerWidth - 200) : (px, py) => px < 60 || px > innerWidth - 60 || py < 230 || py > innerHeight - 250; // under the box, the cards or a button
  let m = { x: c.x, y: c.y - 40 },
    w = 1e9;
  for (let d = 20; d < 260; d += 3)
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.2832,
        x = c.x + Math.cos(a) * d,
        y = c.y + Math.sin(a) * d;
      if (R.inZone(r.zone, x, y) || R.inZone(r.zone, x - Math.cos(a) * far, y - Math.sin(a) * far)) continue;
      const [px, py] = D.at(x, y),
        off = hid(px, py) ? 500 : 0,
        e = d + Math.sin(a) * 14 + off + r.u.reduce((n, u) => n + Math.max(0, 16 - Math.hypot(u.x - x, u.y - y)), 0);
      if (e < w) {
        w = e;
        m = { x, y };
      }
    }
  return m;
}
addEventListener('resize', () => {
  if (!B) return;
  build();
  if (B.raid.g !== undefined && !B.raid.done) coach(); // whatever it points at was just made again
  show();
});
// for the checks: what is picked right now
export const peek = () => B && { sel: B.sel, all: B.all, pick: B.pick, aim: B.aim, cards: B.cards.map((c) => ({ k: c.k, id: c.id })), line: E.say.hidden ? '' : E.say.textContent, slow };

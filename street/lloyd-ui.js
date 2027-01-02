// The town screen: the real map with who holds what, your squad, influence and the season. Rules are in lloyd.js.
import { blockAt, cam, flyTo, hooks, lim, redraw, tame, setLand, setOutfits, setOwner, uni, world } from './map.js';
import * as L from './lloyd.js';
import { BOSS, hq } from './rules.js';
import { COL, MATE, at, built, setPlates, spot } from './base.js';
import { I } from './icons.js';
import { fill, pc } from './desk.js';
import { TOWN as HERE, data } from './towns.js';
const num = (h) => parseInt(h.slice(1), 16),
  n0 = (v) => Math.floor(v).toLocaleString('en-CA'),
  esc = (t) => String(t).replace(/[<>&]/g, '');
setOutfits([...COL, MATE].map((c) => ({ name: '', color: num(c) }))); // your squad gets a colour of its own next to yours
let town = null;
data('town').then((d) => (town = d)); // in a city: a function that picks the 86 streets around your home
export const ready = () => {
  if (town && world.turf && !L.hasTown()) L.setTown(world.turf.tiles, town);
  return L.hasTown();
};
export function paint(S) {
  // every block in the colour of whoever holds its street. It is called on your own street too, so the land around you looks the same there as on the town map
  if (!S.L || !L.hasTown()) return;
  const to = L.land(S),
    own = S.L.own;
  setLand(to);
  for (let i = 0; i < to.length; i++) {
    const w = to[i] < 0 ? 0 : own[to[i]],
      o = !w ? 0 : w[0] ? w[0] + 1 : w[1] ? COL.length + 1 : 1;
    if (world.owner(i) !== o) setOwner(i, o);
  }
}
export const under = (S, x, y) => {
  // the street whose land this is. A finger on the road between two blocks, or on a farm with nothing round it, means the closest one. Streets
  // past the ones around your home join the map here. -1: nobody lives there, or that part of town is still coming in
  for (const r of [0, 14, 28, 60, 110, 180, 300])
    for (let k = 0; k < (r ? 8 : 1); k++) {
      const i = blockAt(x + r * Math.cos(k * 0.785), y + r * Math.sin(k * 0.785));
      if (i >= 0) return L.annex(S, i);
    }
  // a lonely building past the last street, like an airport terminal, answers for the street closest to it
  const i = built(x, -y, 70) ? L.closest(x, -y) : -1;
  return i < 0 ? i : L.annex(S, i);
};
let partly = !!HERE.city, // the far side of a city is still coming in
  asked = 0;
export const allIn = () => (partly = false);
export function find(S, g, f) {
  // the same, but when that part of the city is still on its way it waits for it
  const me = ++asked,
    t0 = performance.now(),
    look = () => {
      if (me !== asked) return;
      const i = under(S, g.x, -g.y);
      if (i >= 0 || !partly || performance.now() - t0 > 9000) return void f(i);
      setTimeout(look, 150);
    };
  look();
  if (partly && performance.now() - t0 < 5 && under(S, g.x, -g.y) < 0) api.toast('That part of town is just coming in.');
}
// ---------- icons and small pieces ----------
const svg = (b) =>
  `<svg viewBox="0 0 40 40"><g stroke="#17110b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${b}</g></svg>`;
const IC = {
  inf: svg(
    '<path d="M6 15h8L30 6v26L14 24H6z" fill="#ff9d2e"/><path d="M14 15v9l-1 0" fill="none"/><path d="M9 24l3 11h6l-3-10z" fill="#d8571c"/><path d="M34 13q3 6 0 12" fill="none" stroke="#17110b" stroke-width="6"/><path d="M34 13q3 6 0 12" fill="none" stroke="#ffe071" stroke-width="2.6"/>',
  ),
  town: svg(
    '<path d="M4 9l10-4 12 4 10-4v26l-10 4-12-4-10 4z" fill="#8fbf5a"/><path d="M14 5v26M26 9v26" fill="none"/><path d="M4 9l10-4v26l-10 4z" fill="#ffb21a"/><path d="M26 9l10-4v26l-10 4z" fill="#8d99a6"/>',
  ),
  back: svg('<path d="M22 6L6 20l16 14v-8h13V14H22z" fill="#fff"/>'),
  win: svg('<path d="M5 30L3 12l9 7 8-13 8 13 9-7-2 18z" fill="#ffd23c"/><path d="M5 30h30v5H5z" fill="#f08a17"/>'),
  flag: (c) => svg(`<path d="M9 4v33" stroke-width="5"/><path d="M11 5q9-3 13 1t11 0v16q-7 4-11 0t-13 1z" fill="${c}"/>`),
  grip: svg(
    '<path d="M20 4l14 5v11q0 11-14 17Q6 31 6 20V9z" fill="#5d9be8"/><path d="M20 4v33q14-6 14-17V9z" fill="#3b74c4" stroke="none"/><path d="M20 4l14 5v11q0 11-14 17Q6 31 6 20V9z" fill="none"/>',
  ),
};
const FACE = { tanya: ['@sparky', 1], murray: ['@goon', 1], jas: ['@ice', 0], me: ['hq', 0] },
  face = (m) => (m.id === 'me' ? pc('hq', Math.min(6, hq(api.s())), 0) : pc(...(FACE[m.id] || FACE.murray), 0)),
  who = (S, o, by) => (o ? BOSS[o - 1] : by ? S.L.squad[by].name : 'You'),
  hue = (o, by) => (o ? COL[o] : by ? MATE : COL[0]),
  hrs = (h) => (h > 1 ? `${h} hours` : 'under an hour'),
  tok = (o, by) => `<i class=tk style="background:${hue(o, by)}"></i>`;
const bar = (c, n, mark) =>
  // yours, your squad's, then the three gangs
  `<div class=tbar>${c.map((v, k) => (v ? `<i style="width:${(100 * v) / n}%;background:${[COL[0], MATE, COL[1], COL[2], COL[3]][k]}"></i>` : '')).join('')}${mark ? `<u style="left:${(100 * mark) / n}%"></u>` : ''}</div>`;
const split = (S, ids) => {
  const c = [0, 0, 0, 0, 0];
  for (const i of ids) {
    const [o, by] = S.L.own[i];
    c[o ? o + 1 : by ? 1 : 0]++;
  }
  return c;
};
const money = (n) => `<span class=mny>${I.cash}${I.oil}<b class=t>+${n0(n)}</b><small>an hour</small></span>`;
const cost = (S, n) => `<small>${n}${IC.inf}</small>`;

// ---------- the screen ----------
let api = null,
  on = false,
  tab = 'next',
  tst = false, // the testing buttons are open (phone)
  view = null, // { i } a street or { k } a sector that is open in the panel
  big = false,
  key = '',
  box,
  lines,
  pins = [];
export const isOn = () => on;
export function init(a) {
  api = a;
  box = document.createElement('section');
  box.id = 'town';
  box.hidden = true;
  box.innerHTML = '<canvas></canvas><div class=pl></div><div class=tt></div><div class=tp></div>';
  document.getElementById('world').after(box);
  lines = box.firstChild;
  box.addEventListener('click', click);
  const out = (e) => {
    if (!on) return;
    if (api.over()) return void (e.type === 'popstate' && history.pushState({ town: 1 }, ''));
    shut();
    api.save();
    api.refresh();
  };
  addEventListener('popstate', out);
  addEventListener('keydown', (e) => e.key === 'Escape' && out(e));
  if (history.state?.town) history.replaceState(null, '');
}
const low = () => innerHeight < 520 && innerWidth > innerHeight, // a phone held sideways (flat.css): the panel takes the left side, the bar the rest of the top
  wide = () => innerWidth >= 700 || low(),
  aside = (d) => (low() ? (d * 0.268 * (16 + box.querySelector('.tp').offsetWidth)) / innerHeight : d * 0.2); // how far the picture moves over, so that what you look at is beside the panel
export function overall() {
  // the whole town, between the bar on top and the panel
  const g = L.G(api.s()),
    P = g.ids.map((i) => spot(i)),
    x = P.map((p) => p.x),
    y = P.map((p) => p.y),
    a = Math.min(...x),
    b = Math.max(...x),
    c = Math.min(...y),
    d = Math.max(...y);
  if (low()) {
    const e = Math.min(10400, Math.max(5200, (b - a + 700) / 0.64, (d - c + 700) / 0.6));
    return { x: (a + b) / 2 - aside(e) * 1.1, y: (c + d) / 2 + e * 0.045, d: e };
  }
  return wide() ? { x: (a + b) / 2 - 1150, y: (c + d) / 2 + 60, d: 10300 } : { x: (a + b) / 2, y: (c + d) / 2 - 1500, d: 10400 };
}
const whole = () => flyTo(overall());
export function people(S) {
  // who is where, for the globe (who.js): you, your squad, and each gang in the middle of its own land
  if (!S.L || !L.hasTown()) return [];
  const P = S.L.squad.map((m, n) => ({ k: n ? 'mate' : 'me', n: m.name, l: n ? 0 : hq(S), s: L.street(S, m.home), ...spot(m.home) }));
  BOSS.slice(0, 3).forEach((n, o) => {
    const T = L.G(S).ids.filter((i) => S.L.own[i][0] === o + 1).map(spot);
    if (!T.length) return;
    const x = T.reduce((a, p) => a + p.x, 0) / T.length,
      y = T.reduce((a, p) => a + p.y, 0) / T.length,
      q = T.reduce((a, p) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(a.x - x, a.y - y) ? p : a));
    P.push({ k: 'gang', n, l: 1, c: o, m: T.length, x: q.x, y: q.y });
  });
  return P;
}
const look = (i, d = 1500) => {
  const p = spot(i),
    e = wide() ? 1700 : d;
  flyTo({ x: p.x - (wide() ? aside(e) : 0), y: p.y - e * (low() ? -0.05 : wide() ? 0.04 : 0.17), d: e });
};
export function open(at0 = 'next', stay = false) {
  // stay: you come down from the globe, so the map is where you want it already
  const s = api.s();
  L.tick(s, Date.now());
  on = true;
  tab = at0;
  view = null;
  big = false;
  key = '';
  document.body.classList.add('intown');
  lim.max = 10500; // far enough out to see the whole town at once
  box.hidden = false;
  if (!history.state?.town) history.pushState({ town: 1 }, ''); // the browser's or phone's own Back also leaves the map
  setPlates([]);
  if (!stay) whole();
  draw();
  if (matchMedia('(pointer:fine)').matches) setTimeout(() => on && api.warm?.(), 1500); // so the globe is there at once when you scroll on
}
export function shut(quiet) {
  if (!on) return;
  const s = api.s();
  on = false;
  if (s.L) s.L.seen = s.L.h;
  box.hidden = true;
  if (history.state?.town) history.back();
  document.body.classList.remove('intown');
  lim.max = 5600;
  uni.pick.value = -1;
  if (!quiet) api.home();
}
export const news = (s) =>
  s.L ? (s.L.over ? 1 : 0) || (s.L.push.some((p) => !s.L.own[p.i][1]) ? 1 : 0) || (s.L.log[0] && s.L.log[0].h > s.L.seen ? 1 : 0) : 0;
export const button = (s, ph) => {
  // the way in, on the main screen
  if (!s.L) return '';
  const g = L.G(s);
  return `<button class="btn sm twn" data-a=town aria-label="The town" style="right:${ph ? 118 : 140}px;bottom:16px">${IC.town}<b class=t>${Math.round((100 * L.count(s)) / g.N)}%</b>${news(s) ? '<i class=dot>!</i>' : ''}</button>`;
};
const EV = {
  took: (S, e) => [
    tok(0, e.by),
    `<b>${who(S, 0, e.by)}</b> took ${st(S, e.i)} from ${BOSS[e.g - 1]}.${e.inf ? ` +${e.inf} influence` : ''}`,
  ],
  lost: (S, e) => [
    tok(e.g),
    `<b>${BOSS[e.g - 1]}</b> took ${st(S, e.i)}${e.by ? ` from ${S.L.squad[e.by].name}` : ' back. You keep what it earned'}.`,
  ],
  push: (S, e) => [I.sword, `<b>${BOSS[e.g - 1]}</b> is moving in on ${st(S, e.i)}.`],
  held: (S, e) => [IC.grip, `${st(S, e.i)} held. <b>${BOSS[e.g - 1]}</b> gave up.`],
  saved: (S, e) => [IC.grip, `<b>${who(S, 0, e.by)}</b> threw ${BOSS[e.g - 1]} out of ${st(S, e.i)}.`],
  feud: (S, e) => [tok(e.g), `<b>${BOSS[e.g - 1]}</b> took ${st(S, e.i)} from ${BOSS[e.o - 1]}.`],
  help: (S, e) => [IC.inf, `The squad helped on ${st(S, e.i)}.`],
  go: (S, e) => [IC.inf, `The whole squad is going for ${L.G(S).S[e.s].name}.`],
  perk: (S, e) => [IC.inf, `The squad got better: ${L.PERK[e.p].name}.`],
};
const st = (S, i) => esc(L.street(S, i)),
  ev = (S, e) => {
    const [ic, t] = EV[e.k](S, e),
      h = S.L.h - e.h;
    return `<div class=nw><span>${ic}</span><p>${t}</p><small>${h < 1 ? 'now' : h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`}</small></div>`;
  };
function doNext(S) {
  const x = L.next(S),
    T = (p, t, d, b) => `<div class=do>${p}<div><b class=t>${t}</b><p>${d}</p></div>${b}</div>`,
    go = (i, t) => `<button class="go red" data-t=go data-i=${i}>${t}</button>`;
  if (x.k === 'over')
    return T(
      IC.win,
      S.L.over.win ? `${HERE.short} is yours!` : 'The season is over',
      'Everybody gets paid.',
      '<button class=go data-t=tab data-v=win>Open</button>',
    );
  if (x.k === 'done') return T(IC.win, 'Nothing left to take', 'Hold on to it.', '');
  const q = x.q,
    pic = `<span class=pq style="--c:${COL[q.o]}">${pc('hq', q.l, q.o)}<b class=t>${q.l}</b></span>`,
    k = L.G(S).sec[q.i];
  if (x.k === 'save')
    return T(
      pic,
      `Save ${st(S, x.i)}`,
      `${BOSS[x.g - 1]} is moving in${x.by ? ` on ${S.L.squad[x.by].name}` : ''}. ${hrs(x.h)[0].toUpperCase() + hrs(x.h).slice(1)} left to throw them out.`,
      go(x.i, 'Fight'),
    );
  if (x.k === 'sector') {
    const b = L.sector(S, k);
    return T(
      pic,
      `Take ${st(S, x.i)}`,
      `One more street and your squad holds most of ${b.name}. That pays everyone +${n0(b.bonus)} an hour.`,
      go(x.i, 'Attack'),
    );
  }
  return T(
    pic,
    `Take ${st(S, x.i)}`,
    `${BOSS[q.o - 1]}'s street in ${L.G(S).S[k].name}. It pays ${n0(L.streetPay(S, x.i))} cash and oil an hour.`,
    go(x.i, 'Attack'),
  );
}
const PAGE = {
  next(S) {
    const N = S.L.log.filter((e) => e.k !== 'feud' || S.L.h - e.h < 24),
      P = L.pay(S),
      [b, o] = L.due(S);
    return `${doNext(S)}<div class=bank>${b === o ? `${I.cash}${I.oil}` : ''}<div><b class=t>${b === o ? n0(b) : `${n0(b)}${I.cash} ${n0(o)}${I.oil}`}</b><small>waiting. Your land makes ${n0(P.all)} an hour, for up to a day.</small></div><button class=go data-t=bank ${b + o < 1 ? 'disabled' : ''}>Collect</button></div><div class=news>${
      N.slice(0, 12)
        .map((e) => ev(S, e))
        .join('') || `<p class=mt>Nothing yet. Every street your squad takes shows up here.</p>`
    }</div>`;
  },
  squad(S) {
    const A = L.asks(S),
      g = L.G(S);
    return `<div class=mates>${S.L.squad
      .map((m, n) => {
        const own = L.mine(S, n).length,
          k = g.sec[m.home];
        return `<button class=mate data-t=sector data-k=${k} style="--c:${hue(0, n)}">${face(m)}<div><b class=t>${m.name}</b><small>${n ? m.job : 'your home street is safe, always'}</small><small>${g.S[k].name}</small></div><u class=t>${own}<small>${own > 1 ? 'streets' : 'street'}</small></u></button>`;
      })
      .join(
        '',
      )}</div>${A.length ? `<h3>They are asking</h3>${A.map((a) => `<div class=ask>${face(S.L.squad[a.by])}<p><b>${S.L.squad[a.by].name}:</b> ${a.k === 'help' ? `"They are moving in on ${st(S, a.i)}. Send some people over?"` : `"We are close in ${g.S[a.s].name}. Let's all go for it."`}</p><button class=go data-t=${a.k === 'help' ? 'help' : 'push'} data-i=${a.i ?? ''} data-k=${a.s ?? ''}>${a.k === 'help' ? 'Send help' : 'All in'}${cost(S, a.k === 'help' ? L.OURS.help : L.OURS.push)}</button></div>`).join('')}` : ''}<p class=mt>Everyone works their own part of town. Every street anyone takes earns influence for the whole squad, and holding most of a sector pays all of you.</p>`;
  },
  inf(S) {
    const l = S.L;
    return `<div class=infb>${IC.inf}<b class=t>${n0(l.inf)}</b><p>Influence belongs to the whole squad. Taking and saving streets earns it.${L.under(S) ? ' <b>You are behind, so you earn half as much again.</b>' : ''}</p></div><h3>Make the squad better, all season</h3>${Object.entries(
      L.PERK,
    )
      .map(([k, p]) => {
        const n = l.perk[k];
        return `<div class=prk><div><b class=t>${p.name}</b><span class=pips>${[0, 1, 2].map((j) => `<i class="${j < n ? 'on' : ''}"></i>`).join('')}</span><small>${p.say(Math.min(3, n + 1))}</small></div>${n > 2 ? '<em>Done</em>' : `<button class=go data-t=perk data-k=${k}>Get it${cost(S, L.OURS.perk[n])}</button>`}</div>`;
      })
      .join(
        '',
      )}<h3>Or use it on the map</h3><div class=duo2><div>${I.crew}<b class=t>Send help</b><small>Tap any street. Theirs gets one level weaker for a day. Yours is saved and dug in.</small>${cost(S, L.OURS.help)}</div><div>${I.sword}<b class=t>All in on a sector</b><small>Tap a sector name. Your teammates all attack there, twice as often, for a day.</small>${cost(S, L.OURS.push)}</div></div>`;
  },
  win(S) {
    const l = S.L,
      g = L.G(S),
      n = L.count(S),
      o = l.over,
      R = [
        ['win', 'Win the town', `Hold ${g.need} streets for a whole day`, IC.win],
        ['top', 'Biggest crew', 'Hold more streets than any gang on the last day', IC.flag(COL[0])],
        ['', 'Took part', 'Play the season to the end', I.crew],
      ],
      mineK = o
        ? o.win
          ? 'win'
          : o.top
            ? 'top'
            : ''
        : n >= g.need
          ? 'win'
          : n >= Math.max(...[1, 2, 3].map((q) => L.count(S, q)))
            ? 'top'
            : '';
    return `${
      o
        ? `<div class="over ${o.win ? 'won' : ''}">${IC.win}<b class=t>${o.win ? `You run ${HERE.short}!` : o.top ? 'Biggest crew in town' : 'Season over'}</b><p>${o.win ? 'Your squad held more than half the town for a whole day.' : `Your squad ended with ${n} of ${g.N} streets.`} Your base and everything in it stays.</p><button class="go big" data-t=claim>Take ${n0(L.prize(S))} cash and oil, start a fresh town</button></div>`
        : `<div class=goal>${l.half >= 0 ? `<b class=t>Hold on! ${hrs(L.OURS.hold - (l.h - l.half))} to go</b><div class=tbar><i style="width:${(100 * (l.h - l.half)) / L.OURS.hold}%;background:${COL[0]}"></i></div>` : `<b class=t>${g.need - n} more streets to win</b>`}</div>`
    }<h3>What you get when the season ends</h3>${R.map(([k, t, d, ic]) => `<div class="rw ${k === mineK ? 'on' : ''}">${ic}<div><b class=t>${t}</b><small>${d}</small>${k === 'win' ? '<small>Plus 5% more street pay in every season after this.</small>' : ''}</div><span>${I.cash}${I.oil}<b class=t>${n0(L.prize(S, k === 'win' ? { win: 1 } : k ? { top: 1 } : {}))}</b>${k === mineK && !o ? '<small>If it ended now</small>' : ''}</span></div>`).join('')}${l.past.length ? `<h3>Your seasons</h3><div class=past>${l.past.map((p) => `<div class="${p.win ? 'on' : ''}">${p.win ? IC.win : IC.flag('#9a8d7a')}<b class=t>${p.n}</b><small>${p.win ? `Won on day ${p.day}` : `Best: ${p.best} streets`}</small></div>`).join('')}</div>` : ''}`;
  },
};
const intro = (S) => {
  // once, the first time the town opens
  const g = L.G(S);
  return `<h2 class=t>Take over ${HERE.short}</h2>${[
    [I.sword, 'Take streets', `Attack next to your own land. Every street you hold pays you by the hour.${HERE.far > 1 ? ` Out here it pays ${Math.round(HERE.far * 100 - 100)}% more than in the city, because there is less around.` : ''}`],
    [I.crew, 'You have a squad', 'Three locals fight in their own part of town. Hold most of a sector together and everyone gets paid.'],
    [IC.grip, 'They hit back', 'Gangs move in on your streets. You have a day to throw them out. Your home street is always safe.'],
    [
      IC.win,
      `${g.need} streets wins it`,
      `Hold them for a day before the ${L.OURS.days} days are up. Then a fresh town starts, and your base stays.`,
    ],
  ]
    .map(([ic, t, d]) => `<div class=hw>${ic}<div><b class=t>${t}</b><small>${d}</small></div></div>`)
    .join('')}<button class="go hwb" data-t=met>Got it</button>`;
};
function streetPage(S, i) {
  const l = S.L,
    [o, by] = l.own[i],
    p = L.pushOn(l, i),
    k = L.G(S).sec[i],
    lv = L.lvl(S, i),
    home = l.squad.findIndex((m) => m.home === i),
    f = L.front(S, i),
    can = o || p ? S.test || L.reachable(S, i) : false,
    weak = (l.help[i] || 0) > l.h,
    g = L.grip(l, i);
  return `<div class=sp><span class=pq style="--c:${hue(o, by)}">${pc('hq', home === 0 ? Math.min(6, hq(S)) : lv, o)}<b class=t>${home === 0 ? hq(S) : lv}</b></span><div><h2 class=t>${st(S, i)}${api.badge(S, i)}</h2><p>${tok(o, by)}${o ? `${BOSS[o - 1]}'s street` : by ? `${l.squad[by].name}'s street` : 'Your street'} in ${esc(L.isOut(S, i) ? world.turf.sections[world.turf.tiles[i].s].name : L.G(S).S[k].name)}</p>${o ? '' : `<p class=gr>${[1, 2, 3].map((n) => `<i class="${n <= g ? 'on' : ''}">${IC.grip}</i>`).join('')}<span>${home >= 0 ? 'Home. Nobody can take it' : ['Just taken, easy to lose', 'Settling in', 'Dug in'][g - 1]}</span></p>`}${home < 0 ? money(L.streetPay(S, i)) : ''}</div></div>${p ? `<p class=al>${I.sword}<b>${BOSS[p.g - 1]} is moving in.</b> ${hrs(p.to - l.h)} left, then it could fall.</p>` : weak && o ? '<p class=al>The people there are shaken: one level weaker today.</p>' : ''}<div class=btns>${o || p ? `<button class="go red" data-t=go data-i=${i} ${can && !l.over ? '' : 'disabled'}>${p ? 'Throw them out' : 'Attack'}</button>` : ''}${home < 0 && (p || (o ? !weak && lv > 1 : g < 3)) && !l.over ? `<button class=go data-t=help data-i=${i}>${o ? 'Weaken it' : 'Send help'}${cost(S, L.OURS.help)}</button>` : ''}</div>${o && !f ? `<p class=mt>${L.isOut(S, i) ? `Far from your own land, but you can hit it any time. It pays like any street. Only the ${L.G(S).N} streets around your base count for winning ${HERE.short}.` : S.test ? 'Your squad is not next to this street yet. While you are testing you can attack it anyway.' : 'Too far for now. Take the streets in between first.'}</p>` : ''}`;
}
function sectorPage(S, k) {
  const q = L.sector(S, k),
    c = split(S, q.ids),
    l = S.L,
    hot = l.go && l.go.to > l.h && l.go.k === k,
    F = q.ids
      .filter((i) => l.own[i][0] && L.front(S, i))
      .map((i) => L.target(S, i))
      .sort((a, b) => a.l - b.l)
      .slice(0, 4);
  return `<h2 class=t>${q.name}</h2><p class=mt>${q.ours > 1 ? 'Your squad holds all of it.' : q.ours ? 'Your squad holds most of it.' : q.lead > 0 ? `${BOSS[q.lead - 1]} runs this part of town.` : 'Nobody holds most of it yet.'}${q.mates.length ? ` ${q.mates.map((m) => (m.id === 'me' ? 'You live' : `${m.name} lives`)).join(' and ')} here.` : ''}</p>${bar(c, q.n, q.most)}<div class=lg2>${c.map((n, j) => (n ? `<span>${tok(j > 1 ? j - 1 : 0, j === 1 ? 1 : 0)}${['You', 'Squad', ...BOSS][j]} <b>${n}</b></span>` : '')).join('')}</div><div class="pays ${q.ours ? 'on' : ''}"><div><b class=t>Hold ${q.most} of ${q.n}</b><small>${q.ours ? 'Paid now, to everyone in your squad' : `${q.most - q.have} more and everyone in your squad gets`}</small></div>${money(q.bonus)}</div><div class="pays ${q.ours > 1 ? 'on' : ''}"><div><b class=t>Hold all ${q.n}</b><small>Twice as much</small></div>${money(q.bonus * 2)}</div><div class=btns>${hot ? `<p class=al>${I.sword}<b>All in.</b> Your squad is pushing here for ${hrs(l.go.to - l.h)}.</p>` : l.over || q.ours > 1 ? '' : `<button class=go data-t=push data-k=${k}>All in here for a day${cost(S, L.OURS.push)}</button>`}</div>${F.length ? `<h3>Easiest streets here</h3><div class=pick>${F.map((t) => `<button data-t=street data-i=${t.i} style="--c:${COL[t.o]}">${pc('hq', t.l, t.o)}<b class=t>${t.l}</b><small>${st(S, t.i)}</small></button>`).join('')}</div>` : ''}`;
}
const TABS = [
  ['next', 'Next', I.sword],
  ['squad', 'Squad', I.crew],
  ['inf', 'Influence', IC.inf],
  ['win', 'Prizes', IC.win],
];
export function draw() {
  if (!on) return;
  const S = api.s(),
    now = Date.now();
  if (!S.L) return;
  const l = S.L,
    d = L.left(S, now),
    k = [
      l.rev,
      l.h,
      tab,
      view && (view.i ?? `s${view.k}`),
      big,
      L.due(S).join(),
      wide(),
      S.cash | 0,
      d > 86400 ? Math.floor(d / 3600) : Math.floor(d / 60),
    ].join('|');
  if (k === key) return;
  key = k;
  const g = L.G(S),
    n = L.count(S),
    c = split(S, g.ids.filter((i) => !L.isOut(S, i)));
  paint(S);
  uni.pick.value = view && view.i !== undefined ? view.i : -1;
  box.querySelector('.tt').innerHTML =
    `<div class=th><button class=bk data-t=back aria-label="Back to my base">${IC.back}<span class=t>My base</span></button><div class=ti><b class=t>${l.half >= 0 && !l.over ? 'Hold on!' : `${n} of ${g.N} streets`}</b><small class=t>${l.over ? 'Season over' : l.half >= 0 ? `${hrs(L.OURS.hold - (l.h - l.half))} until ${HERE.short} is yours` : `${g.need} wins ${HERE.short}`}</small></div><div class=dl><b class=t>${l.over ? 0 : d >= 86400 ? Math.ceil(d / 86400) : Math.ceil(d / 3600)}</b><small class=t>${d >= 86400 ? 'days' : 'hours'} left</small></div><button class=x2 data-t=back aria-label="Close the map">X</button></div>${bar(c, g.N, g.need)}<div class=lgd>${['You', 'Squad', ...BOSS].map((t, j) => `<span class=t>${tok(j > 1 ? j - 1 : 0, j === 1 ? 1 : 0)}${t} ${c[j]}</span>`).join('')}</div><button class=omp data-t=maps>${IC.town}<span class=t>World map</span></button>${S.test ? `<div class="tst2 ${tst ? 'on' : ''}"><button class=tsx data-t=tst aria-label="Testing buttons">Test</button><button data-t=skip data-n=6>+6 hours</button><button data-t=skip data-n=24>+1 day</button><button data-t=skip data-n=999>End season</button></div>` : ''}`;
  const P = box.querySelector('.tp'),
    sc = P.querySelector('.ts'),
    top = sc && P.dataset.k === (view ? 'v' : tab) ? sc.scrollTop : 0;
  const met = !S.townMet;
  P.className = `tp ${big || view || met ? 'big' : ''} ${view || met ? 'fit' : ''}`;
  P.dataset.k = view ? 'v' : tab;
  P.innerHTML = met
    ? `<div class=ts>${intro(S)}</div>`
    : view
      ? `<button class=x2 data-t=unview aria-label="Close">X</button><div class=ts>${view.i !== undefined ? streetPage(S, view.i) : sectorPage(S, view.k)}</div>`
      : `<div class=ts>${PAGE[tab](S)}</div><nav>${TABS.map(([q, t, ic]) => `<button class="${q === tab ? 'on' : ''}" data-t=tab data-v=${q}>${ic}<span class=t>${q === 'inf' ? n0(l.inf) : t}</span>${q === 'win' && l.over ? '<i class=dot>!</i>' : q === 'squad' && L.asks(S).some((a) => a.k === 'help') ? '<i class=dot>!</i>' : ''}</button>`).join('')}</nav>`;
  if (wide() && !met) P.querySelector('.ts').insertAdjacentHTML('afterend', '<button class="go hwb hm2" data-t=back>Back to my base</button>');
  P.querySelector('.ts').scrollTop = top;
  fill();
  pinUp(S);
  edges(S);
  redraw();
}
// ---------- on the map: sector names with a bar, fights, homes and the front line ----------
function pinUp(S) {
  const l = S.L,
    P = [],
    H = [];
  for (const q of L.sectors(S)) {
    const p = q.ids.map(spot),
      hot = l.go && l.go.to > l.h && l.go.k === q.k;
    P.push({ x: p.reduce((a, b) => a + b.x, 0) / p.length, y: p.reduce((a, b) => a + b.y, 0) / p.length, s: 1 });
    H.push(
      `<button class="sc ${q.ours ? 'our' : ''} ${hot ? 'hot' : ''}" data-t=sector data-k=${q.k}><b class=t>${q.name.replace('Golf & Civic Centre', 'Golf course').replace('Northwest Industrial', 'NW Industrial')}</b><span>${bar(split(S, q.ids), q.n, q.most)}<small class=t>${q.have}/${q.n}</small></span></button>`,
    );
  }
  l.squad.forEach((m, n) => {
    P.push({ ...spot(m.home) });
    H.push(
      `<button class=hm data-t=street data-i=${m.home} style="--c:${hue(0, n)}" aria-label="${m.name}">${n ? `<b class=t>${m.name[0]}</b>` : I.shop}</button>`,
    );
  });
  for (const p of l.push) {
    P.push({ ...spot(p.i) });
    H.push(
      `<button class="fg ${l.own[p.i][1] ? '' : 'me'}" data-t=street data-i=${p.i} style="--c:${COL[p.g]}">${I.sword}<small class=t>${p.to - l.h}h</small></button>`,
    );
  }
  const x = L.next(S);
  if (x.q && x.k !== 'save') {
    P.push({ ...spot(x.i) });
    H.push(`<button class=nx2 data-t=street data-i=${x.i}>${I.aim}</button>`);
  }
  const e = box.querySelector('.pl');
  e.innerHTML = H.join('');
  pins = P.map((p, n) => ({ ...p, e: e.children[n], w: e.children[n].offsetWidth, h: e.children[n].offsetHeight }));
}
let F = [],
  B = [],
  ek = '';
const step = (r) => {
  const o = [];
  r.forEach((p, i) => {
    const q = r[(i + 1) % r.length],
      n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 30));
    for (let k = 0; k < n; k++) o.push([p[0] + ((q[0] - p[0]) * k) / n, -(p[1] + ((q[1] - p[1]) * k) / n)]);
  });
  return o;
};
const ringOf = new Map(),
  shared = new Map();
function share(i, j) {
  // the stretch of block i that faces block j
  const k = `${i}|${j}`;
  if (shared.has(k)) return shared.get(k);
  for (const a of [i, j]) if (!ringOf.has(a)) ringOf.set(a, step(world.turf.tiles[a].ring));
  const A = ringOf.get(i),
    J = ringOf.get(j),
    ok = A.map((p) => J.some((q) => Math.abs(q[0] - p[0]) < 42 && Math.abs(q[1] - p[1]) < 42)),
    out = [];
  let run = null,
    s0 = ok.indexOf(false);
  if (s0 < 0) s0 = 0;
  for (let n = 0; n <= A.length; n++) {
    const a = (s0 + n) % A.length;
    if (ok[a] && n < A.length) (run ||= []).push(A[a]);
    else if (run) {
      if (run.length > 2) out.push(run);
      run = null;
    }
  }
  shared.set(k, out);
  return out;
}
function edges(S) {
  const g = L.G(S),
    own = S.L.own,
    k = g.ids.map((i) => (own[i][0] ? 1 : 0)).join('');
  if (k === ek) return;
  ek = k;
  F = [];
  B = [];
  world.turf.tiles.forEach((t, a) => {
    for (const b of t.nb) {
      const i = g.land[a],
        j = g.land[b];
      if (i < 0 || j < 0 || i === j) continue;
      if (!own[i][0] && own[j][0]) F.push(...share(a, b));
      else if (a < b && g.sec[i] !== g.sec[j] && !own[i][0] === !own[j][0]) B.push(...share(a, b));
    }
  });
}
const before = hooks.drawn;
hooks.drawn = (now) => {
  before && before(now);
  if (!on || !lines) return;
  const w = innerWidth,
    h = innerHeight,
    r = Math.min(2, devicePixelRatio || 1);
  if (lines.width !== w * r || lines.height !== h * r) {
    lines.width = w * r;
    lines.height = h * r;
  }
  const c = lines.getContext('2d'),
    run = (A) => {
      c.beginPath();
      for (const q of A)
        q.forEach((p, n) => {
          const [x, y] = at(p[0], p[1]);
          n ? c.lineTo(x, y) : c.moveTo(x, y);
        });
      c.stroke();
    };
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  c.lineCap = c.lineJoin = 'round';
  c.setLineDash([2, 6]);
  c.lineWidth = 2;
  c.strokeStyle = '#fffc';
  run(B);
  c.setLineDash([]);
  c.lineWidth = wide() ? 6 : 5;
  c.strokeStyle = '#17110bcc';
  run(F);
  c.lineWidth = wide() ? 3 : 2.4;
  c.strokeStyle = '#ffffff';
  run(F);
  // the pins: sector names keep clear of each other
  const top = 130;
  for (const p of pins) {
    const [x, y] = at(p.x, p.y);
    p.X = p.s ? Math.max(p.w / 2 + 4, Math.min(w - p.w / 2 - 4, x)) : x;
    p.Y = y;
    p.off = p.s && (x < -60 || x > w + 60 || y < 40);
  }
  const Q = pins.filter((p) => p.s && !p.off);
  const fixed = pins.filter((p) => !p.s),
    apart = (a, b, f) => {
      const ox = (a.w + b.w) / 2 + 3 - Math.abs(a.X - b.X),
        oy = (a.h + b.h) / 2 + 3 - Math.abs(a.Y - b.Y);
      if (ox <= 0 || oy <= 0) return;
      const v = ox < oy ? 'X' : 'Y',
        m = (a[v] < b[v] ? -1 : 1) * Math.min(ox, oy);
      a[v] += m * f;
      if (f < 1) b[v] -= m * (1 - f);
    };
  for (let n = 0; n < 16; n++) {
    if (n < 11) for (const a of Q) for (const b of fixed) apart(a, b, 1);
    Q.forEach((a, i) => Q.slice(i + 1).forEach((b) => apart(a, b, 0.5)));
    for (const a of Q) a.X = Math.max(a.w / 2 + 4, Math.min(w - a.w / 2 - 4, a.X));
  }
  for (const p of pins) {
    p.e.style.transform = `translate(${p.X.toFixed(1)}px,${p.Y.toFixed(1)}px) translate(-50%,-50%)`;
    p.e.style.visibility = p.off || p.Y < (p.s ? 40 : top - 20) ? 'hidden' : '';
    if (p.s) p.e.classList.toggle('far', cam.d < 2200);
  }
};
export function tap(g) {
  // a finger on the map: the street under it
  const S = api.s();
  if (!S.townMet) return;
  find(S, g, (i) => {
    if (!on) return;
    view = i >= 0 ? { i } : null;
    if (!view) big = false;
    draw();
  });
}
export function show(i) {
  // a street you tapped on the map itself: its page, with the map where it is
  open('next', true);
  view = { i };
  key = '';
  look(i);
  draw();
}
function click(e) {
  const b = e.target.closest('[data-t]');
  if (!b || b.disabled) return;
  const S = api.s(),
    a = b.dataset.t,
    i = +b.dataset.i,
    k = +b.dataset.k,
    say = (w, ok) => {
      api.toast(w || ok);
      if (!w) api.save();
    };
  if (a === 'back') {
    shut();
    api.save();
    api.refresh();
    return;
  }
  if (a === 'maps') return api.maps();
  if (a === 'met') {
    S.townMet = 1;
    key = '';
    api.save();
  } else if (a === 'tab') {
    const v = b.dataset.v;
    big = v === tab ? !big : v !== 'next';
    tab = v;
    view = null;
    whole();
  } else if (a === 'unview') {
    view = null;
    whole();
  } else if (a === 'street') {
    view = { i };
    look(i);
  } else if (a === 'sector') {
    view = { k };
    const P = L.G(S).S[k].ids.map(spot),
      x = P.map((p) => p.x),
      y = P.map((p) => p.y),
      d = Math.min(4200, Math.max(1900, (Math.max(...x) - Math.min(...x)) * (wide() ? 1.4 : 2.4)));
    flyTo({
      x: (Math.min(...x) + Math.max(...x)) / 2 - (wide() ? aside(d) : 0),
      y: (Math.min(...y) + Math.max(...y)) / 2 - d * (low() ? -0.05 : wide() ? 0.04 : 0.2),
      d,
    });
  } else if (a === 'go') {
    const q = L.target(S, i);
    if (!q) return;
    shut(1);
    api.fight(q);
    return;
  } else if (a === 'help') {
    const o = S.L.own[i][0];
    say(L.help(S, i), o ? 'They are one level weaker for a day. Go get them.' : 'Your squad turned up. That street is safe and dug in.');
  } else if (a === 'push') say(L.pushSector(S, k), 'All in! Your squad attacks there for a day.');
  else if (a === 'perk') say(L.perk(S, b.dataset.k), 'Done. It helps the whole squad all season.');
  else if (a === 'bank') {
    const g = L.collect(S);
    say(g.cash + g.oil ? '' : 'Your vault and tank are full. The rest waits here.', `+${n0(g.cash)} cash, +${n0(g.oil)} oil`);
  } else if (a === 'claim') {
    const n = L.claim(S, Date.now());
    tab = 'next';
    big = false;
    api.fresh();
    whole();
    say('', `+${n0(n)} cash and oil. A fresh town is waiting.`);
  } else if (a === 'tst') {
    tst = !tst;
    b.parentNode.classList.toggle('on', tst);
  } else if (a === 'skip') {
    // testing only: move the season's clock on
    const h = Math.min(+b.dataset.n, 24 * 14 - S.L.h);
    S.L.at -= Math.max(0, h) * 3600e3;
    L.tick(S, Date.now());
    if (S.L.over) tab = 'win';
    big = !!S.L.over;
    view = null;
    whole();
    api.save();
  }
  draw();
}
// ---------- on the raid's end screen ----------
const FI = { took: IC.flag(COL[0]), saved: IC.grip, worn: IC.flag('#9a8d7a'), pay: `${I.cash}`, sector: IC.win, inf: IC.inf };
export const endPart = (T) =>
  !T
    ? ''
    : `<section class="eb twe"><h3 class=t>${T.took ? 'Street taken' : T.saved ? 'Street saved' : 'The town'}</h3>${T.facts.length ? `<div class=tf>${T.facts.map((f) => `<div>${FI[f.k]}<span>${f.t}</span></div>`).join('')}</div>` : '<p>The street is still theirs. Two stars take it.</p>'}<div class=two2>${[
        [T.sector.name, T.sector.have, T.sector.n, T.sector.most, T.sector.was],
        [`All of ${HERE.short}`, T.town.have, T.town.n, T.town.need, T.town.have - (T.took ? 1 : 0)],
      ]
        .map(
          ([t, h, n, m, w]) =>
            `<div><small>${t}</small><div class=tbar><i style="width:${(100 * w) / n}%;background:${COL[0]}"></i>${h > w ? `<i class=nw2 style="width:${(100 * (h - w)) / n}%"></i>` : ''}<u style="left:${(100 * m) / n}%"></u></div><b>${h} of ${n}</b></div>`,
        )
        .join('')}</div></section>`;
window.lloyd = { L, open, shut }; // for the checks

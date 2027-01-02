// Raid a buddy with a link: you send your street, they raid it on their own phone, and they send you back what happened. No server and no account: everything is in the
// link (buddy-code.js). It works like Clash's friendly challenge: nothing is won and nothing is lost. What is OURS: everybody gets the same crew for the same street, as
// strong as that street is (rules.js, strength), so two buddies can compare their stars. Only a long drive counts against you, and against them on the way back just the same (trip). The weather stays out of it, and whoever lives there stands guard as the Boss.
import { GRID, MAXNAME, clean, find, mark, pack, read } from './buddy-code.js';
import { BOOK, TOWN, TOWNS, VISIT, book, id } from './towns.js';
import * as R from './rules.js';
import * as C from './compound.js';
import * as D from './base.js';
import { frame } from './sky.js';
import { blockAt, calmFor, world } from './map.js';
import { pc } from './desk.js';
import { I } from './icons.js';

let G = null, // what the game lends us
  V = null, // the street you came to: { i: which, L: its buildings, W: its walls, lv: how strong it is, h: the level of the house, at: where that stands }
  last = null, // your latest raid here, ready to send
  seen = false, // a fight that came with the link plays out here the same as it did there
  at = ''; // what is on the screen: dare | crew | done | what | name
export const init = (g) => (G = g);
const esc = (t) => String(t).replace(/[<>&"]/g, ''),
  first = (t, or) => (t ? esc(t) : or),
  has = () => {
    // do you have a street of your own on this phone?
    try {
      return Object.values(TOWNS).some((t) => localStorage.getItem(t.save));
    } catch {
      return false;
    }
  },
  keep = (f) => {
    const q = book();
    f(q);
    try {
      localStorage.setItem(BOOK, JSON.stringify(q));
    } catch {
      /* full or private */
    }
    return q;
  },
  url = (code) => `${location.origin}${location.pathname}#b=${code}`,
  owner = () => VISIT.res?.of ?? VISIT.me, // whose street it is
  stars = (n) => ['no stars', 'one star', 'two stars', 'all three stars'][n],
  trio = (n) => `<span class="stars bst">${[1, 2, 3].map((k) => (k <= n ? '<b>★</b>' : '★')).join('')}</span>`,
  plate = (n, c = R.COL[4]) => `<span class="blt t" style="--c:${c}">${esc([...(n || '?')][0].toUpperCase())}</span>`; // somebody's first letter stands in for a face

// ---------- your own street, in the form a link needs ----------
const half = (v) => Math.round(v * GRID) / GRID,
  deg = (a) => ((Math.round(a || 0) % 360) + 360) % 360,
  ground = (q, mid, i = -1) =>
    // the buildings of a link where they stand on this map. Everything that is not in the rules stays behind: a link can come from anybody
    q.b.reduce(
      ([L, left], b) => {
        if (left[b.k] > 0 && (b.k === 'hq') === !L.length) {
          left[b.k]--;
          const n = L.length,
            bo = b.bo && R.B[b.k] && C.fits(b.bo, b.k) ? { bo: b.bo } : {};
          L.push({ i, k: b.k, l: Math.min(b.l, R.B[b.k].L.length), lot: R.TRAP[b.k] ? R.FAR + n * 2 : n, x: q.X - mid[0] + b.x, y: q.Y - mid[1] + b.y, a: b.a, ...bo });
        }
        return [L, left];
      },
      [[], { ...R.COUNT[6] }],
    )[0],
  walls = (L, n) => (n ? C.layout(L, n, D.around(L), D.onRoad).P : []);
const trip = (q) => {
  // OURS: how far the drive is from your own street, and how many squads stay home to watch it: none within 25 km, one up to 150 km, two beyond. The same both ways
  const my = book().my,
    ll = (b) => ((f) => [f.lon + b.X / f.kx, f.lat + b.Y / f.ky])(frame(b.town));
  if (!my || (VISIT.mine && !VISIT.res)) return { km: 0, less: 0 };
  const [a, b] = ll(my.base),
    [c, d] = ll(q),
    km = Math.round(Math.hypot((c - a) * 111.3 * Math.cos(((b + d) / 360) * Math.PI), (d - b) * 111.3));
  return { km, less: km > 150 ? 2 : km > 25 ? 1 : 0 };
};
function block(list, P, n, mid) {
  const h = list.find((b) => b.k === 'hq');
  if (!h) return null;
  const X = half(h.x + mid[0]),
    Y = half(h.y + mid[1]),
    b = list.map((b) => ({ k: b.k, l: b.l, x: half(b.x + mid[0] - X), y: half(b.y + mid[1] - Y), a: deg(b.a), ...(b.bo ? { bo: { t: b.bo.t, v: b.bo.v } } : {}) }));
  b.sort((p, q) => (q.k === 'hq') - (p.k === 'hq') || p.a - q.a);
  Object.assign(b[0], { x: 0, y: 0 });
  return { town: id, X, Y, b, n, w: P.map((p) => p.l) };
}
let was = '',
  owed = null, // the last one, not worked out yet
  turn = 0;
const pay = () => {
  clearTimeout(turn);
  turn = 0;
  const f = owed;
  owed = null;
  f && f();
};
const due = () => (calmFor() < 400 ? (turn = setTimeout(due, 300)) : pay()); // it takes a moment, so not while the map moves
export function note(...a) {
  owed = () => written(...a);
  if (document.visibilityState === 'hidden') pay();
  else turn ||= setTimeout(due, 200);
}
function written(list, P, n, st, mid = [0, 0]) {
  // every time the game is saved. A raid on somebody in another town carries your street along, so they can come and get even, and by then this town is not on the screen
  const q = block(list, P, n, mid);
  if (!q) return;
  const t = JSON.stringify(q);
  if (t === was) return;
  was = t;
  const c = P.map((p) => [(p.x1 + p.x2) / 2, (p.y1 + p.y2) / 2, p.l]);
  // the other phone works the walls out again from the same buildings: give every piece there the level of yours that stands closest
  q.w = walls(ground(q, mid), n).map((p) => {
    const x = (p.x1 + p.x2) / 2,
      y = (p.y1 + p.y2) / 2;
    return c.reduce((m, w) => ((w[0] - x) ** 2 + (w[1] - y) ** 2 < (m[0] - x) ** 2 + (m[1] - y) ** 2 ? w : m))[2];
  });
  keep((B) => (B.my = { base: q, st, l: q.b[0].l }));
}
export const neat = (t) => clean(t); // a name the way a link takes it
export const me = (n) => (n ? keep((B) => (B.me = n)).me : book().me || ''); // your first name, asked once
const best = (B, base) => B.R.filter((q) => q.mine && q.h === mark(base)).sort((a, b) => b.s - a.s || b.p - a.p)[0];

// ---------- sending ----------
async function share(text, code) {
  // the phone's own share sheet, or the clipboard where there is none
  const u = url(code);
  if (navigator.share && matchMedia('(pointer: coarse)').matches)
    try {
      await navigator.share({ title: 'Postal Code Wars', text, url: u });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // you changed your mind
    }
  copy(u);
}
async function copy(u) {
  try {
    await navigator.clipboard.writeText(u);
    G.toast('Link copied. Paste it in a message to your buddy.');
  } catch {
    at = at === 'name' ? 'dare' : at;
    G.card('Your link', `<p>Hold your finger on it, copy all of it, and paste it in a message to your buddy.</p><textarea class=blink readonly rows=6>${u}</textarea><button class="go big" data-a=close>Done</button>`, 'bud');
    const e = document.querySelector('.blink');
    e.focus();
    e.select();
  }
}
const named = () => {
  // who you are, the way you typed it in the tab. Nothing goes out without a name
  const e = document.getElementById('b-me'),
    n = clean(e ? e.value : book().me);
  if (n) keep((B) => (B.me = n));
  else if (e) {
    e.focus();
    G.toast('Type your first name, so they know who it is from.');
  }
  return n;
};
const street = (B) => {
  const b = best(B, B.my.base);
  return pack({ rules: R.RULES, me: B.me, base: B.my.base, ...(b ? { best: { n: b.n, s: b.s, p: b.p } } : {}) });
};
const went = () => {
  // the link that says how it went
  const B = book();
  return pack({ rules: R.RULES, me: B.me, base: VISIT.base, res: { of: owner(), ...last, ...(B.my ? { own: B.my.base } : {}) } });
};
function tell() {
  if (!book().me) {
    at = 'name';
    return G.card(
      'Who are you?',
      `<p>So ${first(owner(), 'your buddy')} knows who it was.</p><label class=bme>Your first name<input id=b-me maxlength=${MAXNAME} autocomplete=given-name enterkeyhint=send></label><button class="go red big" data-a=bud-tell>Send it</button>`,
      'bud',
    );
  }
  const q = last,
    how = q.s ? `I got ${stars(q.s)} on your street in Postal Code Wars, ${q.p}% of it wrecked.` : `Your street in Postal Code Wars held me off. I got ${q.p}% of it.`;
  if (at === 'name') done();
  return share(`${how} Watch it here${book().my ? ', then come and try mine' : ''}:`, went());
}

// ---------- going places. Another street can be in another town, so the page opens again over there, and your own game stays where it is ----------
const deep = () => history.state?.bud || 0, // how many streets ago you were at home
  go = (code) => {
    history.pushState({ bud: deep() || !VISIT ? deep() + 1 : 0 }, '', `#b=${code}`); // the phone's own Back brings you home again
    location.reload();
  };
export const home = () => {
  const here = () => {
    history.replaceState(null, '', location.pathname + location.search);
    location.reload();
  };
  if (!deep()) return here();
  history.go(-deep()); // back to where you came from, and the page opens again by itself
  setTimeout(here, 900); // unless the browser would not
};
if (typeof addEventListener !== 'undefined')
  addEventListener('hashchange', () => {
    if (find(location.hash) !== (VISIT ? VISIT.code : '')) location.reload(); // a link opened in a tab that had the game in it already
  });
const WHY = {
  cut: 'That link is not complete. Ask them to send it again, and copy all of it.',
  new: 'That link comes from a newer version of the game. Close the game, open it again, and try once more.',
};
export const why = (b) => WHY[b] || WHY.cut;

// ---------- the Buddies tab ----------
const ago = (t) => G.ago(t),
  steps = () =>
    `<h3>How it goes</h3><div class=bsteps>${[
      ['Send your street', 'In a text, or wherever you two talk. The link is all they need.'],
      ['They raid it', 'On their own phone, with a crew they are lent. You stand guard yourself, and nobody wins or loses anything.'],
      ['Watch it, then get even', 'They send you a link back, with the whole fight in it.'],
    ]
      .map(([t, d], n) => `<div><i class=t>${n + 1}</i><span><b class=t>${t}</b>${d}</span></div>`)
      .join('')}</div>`,
  row = (a, pic, name, right, small) => `<button class=crow ${a}><span class=ci>${pic}</span><b class="cn t">${name}</b><span class=cr>${right}</span><small>${small}</small></button>`;
export function tab() {
  pay();
  const B = book(),
    s = G.s(),
    hits = B.R.map((q, n) => ({ ...q, n })).filter((q) => q.mine),
    top = B.my && best(B, B.my.base),
    bare = B.my && !B.my.base.b.some((b) => R.RANGE[b.k]), // not one gun yet
    rows = hits.map((q) => row(`data-a=bud-open data-f=R data-n=${q.n}`, plate(q.n0), first(q.n0, 'A buddy'), trio(q.s), `${q.p}% of your street, ${ago(q.at)} ago. Watch it${q.own ? ' or get even' : ''}.`)),
    sent = B.L.map((q, n) => row(`data-a=bud-open data-f=L data-n=${n}`, `${pc('hq', Math.min(6, q.l || 1), 4)}<b>${q.l || 1}</b>`, first(q.n0, 'A buddy'), q.best ? trio(q.best.s) : '', `${esc(q.st)}, ${esc(q.town)}${q.best ? `. Your best: ${q.best.p}%` : ''}`));
  return `<div class=duo><div class="hero bhero"><div class=art>${pc('hq', Math.min(6, R.hq(s)), 0)}${['sparky', 'goon', 'goon'].map((k, i) => `<span class=f${i}>${pc('@' + k, R.gear(s), 4)}</span>`).join('')}</div><b class="hn t">Dare a buddy</b><label class=bme>From<input id=b-me maxlength=${MAXNAME} value="${esc(B.me)}" placeholder="your first name" autocomplete=given-name enterkeyhint=done></label><button class="go red big" data-a=bud-send>Send my street<small>${bare ? 'No guns up yet, so it will not last long' : 'They raid it on their phone'}</small></button><button class="go grey" data-a=bud-self>Raid it myself</button></div><div class=near>${
    rows.length ? `<h3>Who raided you</h3>${top ? `<p class=wp>Best on your street as it stands now: <b>${first(top.n, 'a buddy')}</b>, ${stars(top.s)}, ${top.p}%.</p>` : ''}${rows.join('')}` : ''
  }${sent.length ? `<h3>Streets you were sent</h3>${sent.join('')}` : ''}${rows.length || sent.length ? '' : steps()}<h3>Got a link?</h3><div class=bpaste><input id=b-in placeholder="Paste it here" autocomplete=off autocapitalize=off spellcheck=false enterkeyhint=go><button class=go data-a=bud-paste>Open</button></div><p class=wp>Anyone who has your link can see which block your base is on. Your postal code is not in it.</p></div></div>`;
}
addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.closest) return;
  const b = e.target.id === 'b-in' ? '[data-a=bud-paste]' : e.target.id === 'b-me' && at === 'name' ? '[data-a=bud-tell]' : '';
  if (b) document.querySelector(b)?.click();
  else if (e.target.id === 'b-me') e.target.blur();
});
addEventListener('change', (e) => {
  if (e.target.id === 'b-me' && clean(e.target.value)) keep((B) => (B.me = clean(e.target.value)));
});
addEventListener('paste', (e) => {
  // a link that is pasted opens by itself
  if (e.target.id === 'b-in') setTimeout(() => find(e.target.value) && open(e.target.value), 30);
});
function open(t) {
  const q = read(t);
  if (!q) return G.toast('There is no street in there. Copy the whole message they sent you.');
  if (q.bad) return G.toast(why(q.bad));
  go(q.code);
}

// ---------- on somebody's street ----------
export function arrive(mid) {
  // what the link brought, put on the map. Gives the game a player to hold the controls with, and nothing of yours is in it
  const q = VISIT.base,
    X = q.X - mid[0],
    Y = q.Y - mid[1],
    T = world.turf.tiles;
  let i = blockAt(X, -Y);
  if (i < 0) i = T.reduce((m, t, n) => (!t.void && Math.hypot(t.c[0] / 10 - X, t.c[1] / 10 - Y) < Math.hypot(T[m].c[0] / 10 - X, T[m].c[1] / 10 - Y) ? n : m), 0);
  const L = ground(q, mid, i);
  if (!L.length) return null;
  D.fix(i, L);
  V = { i, L, W: walls(L, q.w.length && q.n).map((p, n) => ({ ...p, l: q.w[Math.min(n, q.w.length - 1)] })), lv: R.strength(L), h: L[0].l, at: [X, Y], ...trip(q) };
  R.BOSS[3] = VISIT.mine && !VISIT.res ? 'Your double' : first(owner(), 'Your buddy');
  const r = VISIT.res;
  if (r) seen = check();
  keep((B) => {
    const base = { code: VISIT.code, n0: VISIT.me, st: G.street(i), town: TOWN.short, t: id, at: Date.now() };
    if (r) B.R = [{ ...base, ...(B.R.find((o) => o.code === VISIT.code) || {}), s: r.s, p: r.p, mine: !!VISIT.mine, h: mark(q), own: !!r.own, n: VISIT.me }, ...B.R.filter((o) => o.code !== VISIT.code)].slice(0, 20);
    else if (!VISIT.mine) {
      const same = (o) => o.X === q.X && o.Y === q.Y && (o.t ? o.t === id : o.town === TOWN.short),
        old = B.L.find(same);
      B.L = [{ ...base, l: V.h, X: q.X, Y: q.Y, h: mark(q), best: old && old.h === mark(q) ? old.best : null }, ...B.L.filter((o) => !same(o))].slice(0, 20);
    }
  });
  return { ...V, s: { ...R.fresh(Date.now()), test: true, own: 1, home: i, gate: 1, slots: R.SLOTS[V.lv - 1] - V.less, kit: R.tier(V.lv), crew: R.fullCrew(V.lv, V.less) } };
}
const arena = (crew) =>
  R.raid(V.L, { ...crew, boss: 1 }, R.tier(V.lv), V.W, {
    w: R.WORTH[V.lv - 1],
    by: 0,
    o: 4,
    me: 0,
    gd: R.tier(V.lv),
    guards: R.guards(V.L, V.lv, { boss: 1 }),
    pow: [R.powers(V.lv), { rally: 1 }],
  });
function check(q = VISIT.res) {
  // fight it out once without showing it: does it end here the way the link says? If not, it was played with other rules, and then there is nothing to watch
  if (VISIT.rules !== R.RULES || !q.tape) return false;
  const r = arena(q.crew || R.fullCrew(V.lv)),
    g = r.u.length;
  while (!r.over && r.n < 1900) {
    R.again(r, q.tape, V.at, g);
    if (!r.over) R.step(r);
  }
  return r.stars === q.s && r.pct === q.p;
}
const back = () => `<button class="go grey" data-a=bud-back>${has() ? 'Back to my street' : 'Get a street of my own'}</button>`,
  facts = () => {
    const n = (f) => V.L.filter(f).length,
      g = n((b) => R.RANGE[b.k] && b.k !== 'hid');
    return `<div class=bfx><span><b>${V.h}</b>house level</span><span><b>${g}</b>gun${g === 1 ? '' : 's'} in sight</span><span><b>${V.W.length}</b>wall pieces</span></div>`;
  },
  phoneNote = () =>
    // on an iPhone a link opens in the browser, and that is not where a game on the home screen keeps its things
    !has() && /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? '<p class=bsmall>Is the game on your home screen already? <button class=blk data-a=bud-copy>Copy this link</button>, open the game there, and paste it under Battle, Buddies.</p>' : '';
export function dare() {
  // the first thing you see
  at = 'dare';
  const o = owner(),
    mine = VISIT.mine && !VISIT.res,
    B = book(),
    b = VISIT.best || (VISIT.res ? { n: VISIT.me, s: VISIT.res.s, p: VISIT.res.p } : null),
    my = (B.L.find((q) => q.code === VISIT.code) || {}).best;
  G.card(
    mine ? 'Your own street' : `${first(o, 'A buddy')} dares you`,
    `<div class=btop>${pc('hq', V.h, 4)}<div><h3>${esc(G.street(V.i))}</h3><small>${TOWN.name}</small>${facts()}</div></div><p>${
      mine ? 'This is what your buddies are up against. You get the same crew as they do.' : 'Raid it, for free. You are lent a crew as strong as this street, and nobody wins or loses anything.'
    }</p>${V.less ? `<p class=bsmall>${o ? first(o) : 'This street'} is ${V.km.toLocaleString('en-CA')} km from you. On a drive that long ${V.less > 1 ? 'two squads stay' : 'one squad stays'} home to watch your street. It works the same for them.</p>` : ''}<div class=bcrew><div class=pors>${G.troops(G.s().crew, R.tier(V.lv))}</div><button class="go grey" data-a=bud-crew>Change</button></div>${b ? `<p class=bbest>To beat: <b>${first(b.n, 'a buddy')}</b> ${trio(b.s)} ${b.p}%</p>` : ''}${my ? `<p class=bbest>Your best: ${trio(my.s)} ${my.p}%</p>` : ''}<button class="go red big" data-a=bud-go>${I.sword}Raid it</button>${back()}${phoneNote()}`,
    'bud',
  );
}
const line = (q) => q.p === 100 ? 'Every last thing was wrecked.' : q.s === 2 ? 'In the real war that would have taken the street.' : q.s ? 'Not enough to take the street in the real war.' : 'The guns and the guards did their job.';
export function what() {
  // somebody sent you how it went
  at = 'what';
  const q = VISIT.res,
    n = first(VISIT.me, 'A buddy'),
    m = Math.floor(q.t / 600),
    sec = String(Math.floor(q.t / 10) % 60).padStart(2, '0');
  G.card(
    `${n} raided ${VISIT.mine ? 'you' : first(q.of, 'a buddy')}`,
    `<div class=bres><div class="stars big3">${[1, 2, 3].map((k) => (k <= q.s ? '<b>★</b>' : '★')).join('')}</div><b class="t bpc">${q.p}%</b><small>wrecked in ${m}:${sec}</small></div><p class=bmid>${VISIT.mine ? (q.s ? `${n} got ${stars(q.s)} on ${esc(G.street(V.i))}.` : `Your street held. ${n} went home with nothing.`) : `${n} got ${stars(q.s)} on ${first(q.of, 'a buddy')}’s street, ${esc(G.street(V.i))}.`} ${line(q)}</p><div class=bcrew><div class=pors>${G.troops(q.crew || R.fullCrew(V.lv), R.tier(V.lv))}</div></div>${
      seen ? `<button class="go red big" data-a=bud-watch>Watch the fight</button>` : '<p class=bsmall>It was fought in another version of the game, so it can’t be shown here.</p>'
    }${q.own ? `<button class="go big" data-a=bud-even>${VISIT.mine ? 'Get even' : `Raid ${n}’s street`}<small>${VISIT.mine ? `Raid ${n}’s own street` : 'Their own, not this one'}</small></button>` : ''}${VISIT.mine ? '' : '<button class="go big" data-a=bud-try>Do better yourself<small>Raid this street</small></button>'}${back()}${phoneNote()}`,
    'bud',
  );
}
export const land = () => (VISIT.res ? what() : dare());
function head(tape) {
  // who is on the other side, for the top of the battle screen
  const o = first(owner(), 'Your buddy'),
    st = esc(G.street(V.i));
  return tape
    ? { small: VISIT.mine ? 'Raiding you' : 'You are watching', name: first(VISIT.me, 'A buddy'), sub: VISIT.mine ? st : `on ${o}’s street`, ic: plate(VISIT.me, R.COL[0]), end: 'Close' }
    : { small: VISIT.mine ? 'Against yourself' : 'Nobody loses anything', name: VISIT.mine && !VISIT.res ? 'Your own street' : `${o}, level ${V.h}`, sub: st, ic: plate(owner()) };
}
const start = (crew, tape) => G.fight({ i: V.i, o: 4, l: V.lv }, { L: V.L, W: V.W, crew, gear: R.tier(V.lv), gd: 1, buddy: 1, r: arena(crew), at: V.at, tape, head: head(tape) });
function note2(r, rec, g) {
  // the fight in the form a link needs: places counted from the house, squads by the order they went in
  const [X, Y] = V.at,
    near = (v) => Math.max(-R1, Math.min(R1, v));
  return rec.map(([n, k, a, x, y, z]) =>
    k === 'd' || k === 'c' ? [n, k, a, near(x - X), near(y - Y), ...(k === 'c' ? [z] : [])] : k === 'e' ? [n, k] : [n, k, a.reduce((m, i) => m | (1 << (i - g)), 0), x.k === 'go' ? { k: 'go', x: near(x.x - X), y: near(x.y - Y) } : { ...x }],
  );
}
const R1 = 1000;
export function over(r, raid) {
  // the fight is done
  if (raid.free.tape) return what();
  const full = R.fullCrew(V.lv),
    crew = raid.free.crew;
  last = { s: r.stars, p: r.pct, t: Math.min(2047, r.n), tape: note2(r, raid.rec, raid.g0), ...(Object.keys(full).some((k) => (crew[k] || 0) !== full[k]) ? { crew } : {}) };
  let top = false;
  keep((B) => {
    const q = B.L.find((o) => o.code === VISIT.code),
      b = q && q.best;
    if (q && (!b || last.s > b.s || (last.s === b.s && last.p > b.p))) {
      q.best = { s: last.s, p: last.p };
      top = !!b;
    }
  });
  done(r, top);
}
let shown = null;
function done(r, top) {
  at = 'done';
  shown = r ? [r, top] : shown;
  const [q, t] = shown,
    b = VISIT.best || (VISIT.res ? { n: VISIT.me, s: VISIT.res.s, p: VISIT.res.p } : null),
    o = first(owner(), 'your buddy'),
    mine = VISIT.mine && !VISIT.res,
    beat = b && (q.stars > b.s || (q.stars === b.s && q.pct > b.p));
  G.result(q, 0, q.stars ? 'Victory' : 'Defeat', {
    got: G.part(
      mine ? 'Your own street' : `On ${o}’s street`,
      `${G.line2('This time', `<b class=t>${trio(q.stars)} ${q.pct}%</b>`)}${b ? G.line2(beat ? `${first(b.n, 'a buddy')} had` : `${first(b.n, 'a buddy')}`, `<b class=t>${trio(b.s)} ${b.p}%</b>`) : ''}<p>${beat ? `You beat ${first(b.n, 'a buddy')}!` : t ? 'That is your best one here.' : 'Nobody won or lost anything.'}</p>`,
    ),
    next: mine ? (q.stars > 1 ? 'Find the hole they came through, and put a gun there.' : 'Your street can take a beating. Send it to a buddy.') : `Send ${o} the result, so they can watch how you did it.`,
    btns: `${mine ? '<button class="go red" data-a=bud-send>Send my street to a buddy</button>' : `<button class="go red" data-a=bud-tell>Send ${o} the result</button>`}<button class=go data-a=bud-again>Try again</button>${back()}`,
  });
}

// ---------- buttons. The red X always takes you one step back, and from the first screen home ----------
export function close() {
  if (at === 'crew' || at === 'done') return VISIT.res && at === 'done' ? what() : dare();
  if (at === 'name') return done();
  home();
}
export function click(a, e) {
  const d = e.dataset;
  pay();
  if (a === 'bud-send') {
    if (!VISIT && !named()) return;
    const B = book();
    if (!B.my) return G.toast('Put up a house first. Then there is something to raid.');
    share('Raid my street in Postal Code Wars. You get a crew for free, and nobody loses anything. Think you can take it?', street(B));
  } else if (a === 'bud-self') {
    const B = book();
    if (B.my) go(street(B));
  } else if (a === 'bud-paste') open(document.getElementById('b-in').value);
  else if (a === 'bud-open') {
    const q = book()[d.f === 'R' ? 'R' : 'L'][+d.n];
    if (q) open(`#b=${q.code}`);
  } else if (a === 'bud-copy') copy(location.href);
  else if (a === 'bud-go' || a === 'bud-again') start({ ...G.s().crew });
  else if (a === 'bud-watch') start(VISIT.res.crew || R.fullCrew(V.lv), VISIT.res.tape);
  else if (a === 'bud-try') dare();
  else if (a === 'bud-even') go(pack({ rules: VISIT.rules, me: VISIT.me, base: VISIT.res.own }));
  else if (a === 'bud-crew') {
    at = 'crew';
    G.army();
  } else if (a === 'bud-tell') {
    if (at === 'name' && !named()) return;
    tell();
  } else if (a === 'bud-back') home();
}
export const peek = () => ({ at, V, last, seen, check });

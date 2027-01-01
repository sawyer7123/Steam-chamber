// The Fixer's guide for somebody new. He rings once your house stands, stays on the line, and points at the next thing to tap. The order is Clash's own first ten minutes:
// a cannon, the first gang, hit them back, money, oil, a camp, a raid alone, your name, a bigger house, walls. What is OURS: he asks first, you can hang up on him at any
// moment, and nothing is locked while he talks. He looks at what is open right now and points on from there, so a wrong turn is never a dead end.
// Where you are is one word in the save (s.tut), so it goes on after a reload. Somebody who already plays gets the same thing on a copy (game.js, school).
import * as R from './rules.js';
import * as PL from './plot.js';
import * as PH from './phone.js';
import * as BU from './buddy.js';
import { MAXNAME } from './buddy-code.js';
const esc = (t) => String(t).replace(/[<>&"]/g, ''),
  $ = (q) => document.querySelector(q);
let G = null, // what the game lends us
  saying = '', // what stands in his box right now
  sure = false, // you reached for the red button
  paid = '', // the step he put money in for
  since = 0, // how long your house has been standing
  shown = 0, // when the sheet on the screen opened
  was = '';
const s = () => G.s(),
  has = (k) => s().b.some((b) => b.k === k),
  raids = () => (s().log || []).length,
  hit = () => (s().hits || [])[0] || {};

// ---------- the lesson ----------
// say = on the street, tab and row = while the list is open, spot = while you place it. hud = how much of the screen is there: 1 Build, 2 Battle too, 3 everything
const STEPS = [
  {
    id: 'cannon',
    k: 'cannon',
    tab: 'def',
    any: 1,
    hud: 1,
    done: () => has('cannon'),
    say: 'Dozer McGraw wants your block, and his people are already in the truck. You need a cannon. Tap Build.',
    row: 'That one. The cannon.',
    spot: 'Right beside your house. The circle shows how far it shoots.',
  },
  {
    id: 'gang',
    hud: 1,
    mood: 'glad',
    done: () => (s().hits || []).length > 0,
    say: 'Now that is a welcome mat. It shoots on its own, day and night. Here they come. Stay on the porch.',
    ok: 'Let them come',
    go: () => G.gang(),
  },
  {
    id: 'held',
    hud: 1,
    mood: 'glad',
    say: () =>
      hit().pct
        ? 'They broke something, and it already put itself back together. It always does.'
        : hit().low < 0.5
          ? "Closer than I told you it would be. But look, good as new already. Whatever they break puts itself back together."
          : 'Ten of them, one cannon. I like that trade. And whatever they do break puts itself back together.',
    ok: 'Good to know',
  },
  {
    id: 'hit',
    hud: 2,
    done: () => raids() > 0,
    say: () => `Your turn. ${boss()} has a street close by with a single cannon on it. Get two stars and it's yours. Tap Battle.`,
    hero: 'The orange button. I already picked the street.',
  },
  {
    id: 'shop',
    k: 'shop',
    tab: 'eco',
    hud: 2,
    mood: () => (s().took.length ? 'glad' : 'calm'),
    done: () => has('shop'),
    say: () => `${s().took.length ? 'Two streets. Look at you.' : "You'll get him next time."} Now you need money. A corner store makes cash, even while you sleep. Tap Build.`,
    at: 'Cash, oil. Bottom right.',
    row: 'The corner store.',
    spot: () => (gold() ? "Green is close to home. Gold pays more, but it's harder to guard. Your call." : 'Close to home is fine.'),
  },
  {
    id: 'pump',
    k: 'pump',
    tab: 'eco',
    hud: 2,
    done: () => has('pump'),
    say: 'Now a pumpjack. Cash buys guns and walls. Oil buys everything for your crew.',
    at: 'Cash, oil. Same place.',
    row: 'There. The pumpjack.',
    spot: () => (gold() ? 'Same deal. Green is close to home, gold pays more.' : 'Put it close to home.'),
  },
  {
    id: 'yard',
    k: 'yard',
    tab: 'army',
    hud: 2,
    done: () => has('yard'),
    say: "Your crew is sleeping in my cousin's garage, and he wants it back. Build them a camp.",
    at: "It's under Army.",
    row: 'The camp.',
    spot: 'Anywhere there. Whoever sleeps in it guards it, too.',
  },
  {
    id: 'barracks',
    k: 'barracks',
    tab: 'army',
    hud: 2,
    done: () => has('barracks'),
    say: "And an armoury. That's where new kinds of fighters sign up, and where they get better gear.",
    at: 'Under Army again.',
    row: 'The armoury.',
    spot: "Beside the camp, wherever you like. I'm not an architect.",
  },
  {
    id: 'crew', // while testing your crew is always there
    hud: 2,
    army: 1,
    done: () => Object.values(s().crew).some(Boolean),
    say: 'Now fill that camp. Fighters are free. They just want to be asked. Tap Battle.',
    hero: 'The green button.',
    row: 'Now tap Fill my camp.',
  },
  {
    id: 'solo',
    hud: 2,
    done: () => raids() > 1,
    say: "Now take a street without me. Tough ones first, everyone else right behind them. I'll be quiet.",
    hero: "Go on. I'm not saying anything.",
  },
  {
    id: 'after',
    hud: 2,
    mood: () => (won() ? 'glad' : 'calm'),
    say: () => (won() ? "Look at that. You never needed me. Don't tell anybody." : "It happens to everybody. Your crew is back on its feet already, so go again whenever you like. You don't lose a thing."),
    ok: () => (won() ? 'Not a word' : 'I will'),
  },
  {
    id: 'name',
    hud: 2,
    done: () => !!BU.me(),
    say: "People are asking who's behind all this. What do I tell them?",
    name: 1,
  },
  {
    id: 'house',
    hud: 2,
    done: () => R.hq(s()) > 1,
    say: () => `${BU.me() ? `Nice to meet you, ${esc(BU.me())}. ` : ''}See your house? What you can build depends on how big it is. Tap it.`,
    up: 'Tap Upgrade.',
  },
  {
    id: 'walls',
    tab: 'def',
    any: 1,
    hud: 2,
    done: () => s().w.n > 0,
    say: "One more thing. Walls. They don't stop anybody. They make people walk around, right past your guns. Tap Build.",
    at: 'Under Guns.',
    row: "Take all of them. They're free.",
  },
  {
    id: 'phone',
    hud: 3,
    el: '#ui .h-btn',
    say: "That's your phone. Dozer, Nikki and Duke will call you with deals. Some of them are even real.",
    ok: 'Got it',
    open: (v) => v.phone,
  },
  {
    id: 'town',
    hud: 3,
    el: '#ui .twn',
    say: "And that's the whole town. Every street in it can be yours.",
    ok: 'Got it',
    open: (v) => v.town,
  },
  {
    id: 'bye',
    hud: 3,
    say: () => `That's all I know${BU.me() ? `, ${esc(BU.me())}` : ''}. Don't trust Dozer. Don't trust Nikki. Don't trust Duke. Don't trust me either.`,
    ok: 'Hang up',
    last: 1,
  },
];
const boss = () => {
    const q = G.prey();
    return R.BOSS[(q ? q.o : 1) - 1];
  },
  won = () => ((s().log || [])[0] || {}).stars > 0,
  gold = () => G.seats('shop').some((q) => q.gold) || G.seats('pump').some((q) => q.gold),
  val = (v, ...a) => (v && v.call ? v(...a) : v),
  step = () => {
    const q = G && s() && s().tut;
    return q ? STEPS.find((o) => o.id === q) || null : null;
  };
export const on = () => !!step(); // he has the floor: everybody else waits
export const at = () => (G && s() && s().tut) || '';
export const lead = () => at() === 'hit'; // the next raid is the one he walks you through
export const early = () => on() && ['cannon', 'gang', 'held'].includes(at()); // no raids yet

// ---------- where he points ----------
const tab = (q, t) => (paid === q.id ? `You're short, so I put in the rest. You owe me one. ${t}` : t); // OURS: nobody gets stuck on money here. Clash hands out just enough for its own first steps
const SHUT = () => {
    // a screen that has nothing to do with it: the way out of it
    const e = $('#sheet.endc [data-a=home]');
    return e ? { e, wait: 2600 } : { e: $('#sheet .x') };
  },
  build = (q, v) => {
    // from whatever is open to the spot where it goes
    if (v.placing) return q.k && v.placing.k === q.k ? { say: val(q.spot) } : { e: $('#ui [data-a=cancel]'), say: 'Not that one. Not yet.' };
    if (v.sheet.includes('dock')) {
      const e = (q.any || v.tab === q.tab) && $(q.k ? `#sheet [data-a=place][data-k=${q.k}]` : '#sheet [data-a=raise]');
      return e ? { e, say: tab(q, q.row) } : { e: $(`#sheet [data-f=bt][data-v=${q.tab}]`), say: q.at || 'Down there.' };
    }
    return v.sheet ? SHUT() : { e: $('#ui [data-a=shop]') };
  },
  battle = (q, v) => {
    if (v.placing) return { e: $('#ui [data-a=cancel]'), say: 'Later. Tap Cancel.' };
    if (q.army && v.sheet.includes('wood')) return v.page === 'army' ? { e: $('#sheet [data-a=fill]'), say: q.row, low: 1 } : { e: $('#sheet [data-a=army]'), say: q.hero, low: 1 };
    const e = $('#sheet .hero [data-a=scout]');
    if (e) return { e, say: q.hero, low: 1 };
    if ($('#sheet [data-f=at]') && !$('#sheet [data-f=at][data-v=raid].on')) return { e: $('#sheet [data-f=at][data-v=raid]'), say: 'This one.', low: 1 };
    return v.sheet ? SHUT() : { e: $('#ui [data-a=raid]') };
  },
  aim = (q, v) => {
    if (q.k || q.id === 'walls') return build(q, v);
    if (q.hero) return battle(q, v);
    if (v.sheet) return SHUT();
    if (v.placing) return { e: $('#ui [data-a=cancel]'), say: 'Later. Tap Cancel.' };
    if (q.up) return v.sel === 'hq' ? { e: $('#ui .act.up'), say: tab(q, q.up) } : {};
    return q.el ? { e: $(q.el) } : {};
  };
export function spots() {
  // the one or two places he would put it, or null when you are placing something of your own
  const q = step(),
    v = q && q.k && G.see();
  return v && v.placing && v.placing.k === q.k ? G.seats(q.k) : null;
}
export const houseUp = () => at() === 'house' && G.see().sel !== 'hq'; // your house gets a marker

// ---------- his box, and the arrow ----------
const box = document.createElement('section'),
  arrow = document.createElement('div');
box.id = 'fixer';
arrow.id = 'point';
box.hidden = arrow.hidden = true;
box.setAttribute('role', 'status');
arrow.setAttribute('aria-hidden', 'true');
arrow.innerHTML =
  '<i></i><svg viewBox="0 0 60 72"><path d="M20 4h20a4 4 0 014 4v26h9a4 4 0 013 6.600L33 67a4 4 0 01-6 0L4 40.600A4 4 0 017 34h9V8a4 4 0 014-4z" fill="#ffd23f" stroke="#17110b" stroke-width="5" stroke-linejoin="round"/><path d="M22 9h9v30h-9" fill="#fff" opacity=".45"/></svg>';
const spoken = (t) => {
  // his words come in one after the other, the way they do on a call
  const W = String(t).split(/\s+/),
    d = Math.min(0.055, 1.5 / W.length);
  return [W.map((w, i) => `<span aria-hidden=true style="animation-delay:${(0.1 + i * d).toFixed(2)}s">${w} </span>`).join(''), 0.1 + W.length * d];
};
function talk(q, a) {
  const t = sure ? "Hanging up on me? I won't be offended. Much." : val(a.say) || val(q.say),
    full = !a.say || sure,
    mood = val(q.mood) || 'calm',
    key = `${q.id}|${t}|${a.low ? 1 : 0}`;
  box.classList.toggle('low', !!a.low);
  box.classList.toggle('tight', !full);
  if (key === saying) return;
  const news = saying.split('|')[0] !== q.id;
  saying = key;
  const [h, secs] = spoken(t),
    btn = (d, l, c = '') => `<button class="go ${c}" data-fx=${d}>${l}</button>`,
    ok = val(q.ok);
  box.innerHTML = `<span class=fx-f><img src="${PH.faceOf(4, sure ? 'mad' : mood)}" alt=""></span><div class=fx-b><b class="t fx-h">The Fixer<span class=fx-w style="--n:${Math.ceil(secs / 0.5)}"><i></i><i></i><i></i><i></i></span></b><p aria-label="${esc(t)}">${h}</p>${
    sure
      ? `<div class=fx-a>${btn('bye', 'Hang up', 'red')}${btn('stay', 'Stay on')}</div>`
      : q.name && full
        ? `<form class=fx-n><input id=fx-me maxlength=${MAXNAME} autocomplete=given-name autocapitalize=words enterkeyhint=done placeholder="First name" aria-label="Your first name"><button class=go>Tell them</button></form><button class=fx-s type=button data-fx=skip>Leave my name out of it</button>`
        : ok && full
          ? `<div class=fx-a>${btn('ok', ok, q.last ? 'red' : '')}</div>`
          : ''
  }</div>${sure || q.last ? '' : `<button class=fx-x data-fx=hang aria-label="Hang up">${PH.HANG}</button>`}`;
  if (news) G.ui('text');
}
let target = null,
  over = null, // the row he pointed at last, so the list only moves once
  turn = 0,
  drawn = '';
function follow() {
  // the arrow stays with what it points at, also while a list moves
  turn = 0;
  if (!target || !target.isConnected) return void (arrow.hidden = true);
  turn = requestAnimationFrame(follow);
  const r = target.getBoundingClientRect(),
    f = target.closest('.scr'),
    w = f && f.getBoundingClientRect(),
    on = r.width > 0 && r.bottom > 0 && r.top < innerHeight && !(w && (r.top + r.height / 2 < w.top || r.top + r.height / 2 > w.bottom));
  if (arrow.hidden === on) arrow.hidden = !on;
  if (!on) return;
  const down = r.top > 96,
    k = [r.left, r.top, r.width, r.height].map(Math.round).join();
  if (k === drawn) return;
  drawn = k;
  arrow.className = `${down ? '' : 'up'}${r.width > 240 ? ' wide' : ''}`;
  arrow.style.cssText = `transform:translate(${r.left.toFixed(1)}px,${r.top.toFixed(1)}px);width:${r.width.toFixed(1)}px;height:${r.height.toFixed(1)}px`;
}
function show(e) {
  if (e && e !== target && e.closest('.scr') && over !== e) {
    over = e;
    e.scrollIntoView({ block: 'center' });
  }
  target = e || null;
  drawn = '';
  document.body.dataset.pt = (e && e.dataset.a) || ''; // what would lie under the arrow makes room
  if (!target) arrow.hidden = true;
  else if (!turn) follow();
}
function dodge() {
  // his box never lies over what he points at, on any size of screen
  box.style.top = box.style.bottom = '';
  if (!target || box.hidden) return;
  const r = target.getBoundingClientRect(),
    b = box.getBoundingClientRect(),
    t = box.offsetTop,
    h = box.offsetHeight;
  if (b.right < r.left || b.left > r.right || t + h < r.top - 74 || t > r.bottom + 16) return;
  box.style.top = `${r.bottom + 24 + h < innerHeight - 6 ? r.bottom + 24 : Math.max(6, r.top - 84 - h)}px`;
  box.style.bottom = 'auto';
}
function hide() {
  box.hidden = true;
  saying = '';
  show(null);
}
const view = (q) => {
  // how much of the screen is there, so a new player sees one thing at a time
  const v = q ? String(q.hud) : '';
  if ((document.body.dataset.tut || '') === v) return;
  if (v) document.body.dataset.tut = v;
  else delete document.body.dataset.tut;
};

// ---------- going on ----------
function to(id) {
  s().tut = id;
  sure = false;
  opened = false;
  G.save();
}
let opened = false; // you opened what he was pointing at
export function tick() {
  if (!G || !s()) return;
  if (at() === 'ring') return ring();
  if (at() === 'start') {
    G.bare();
    to('cannon');
  }
  let q = step();
  if (at() && !q) delete s().tut; // from some other version
  if (!q) {
    view(null);
    if (!box.hidden || target) hide();
    return;
  }
  while (q.done && q.done()) {
    // whatever you did yourself counts as well
    q = STEPS[STEPS.indexOf(q) + 1];
    to(q.id);
  }
  const v = G.see(),
    c = q.k || (q.up && 'hq');
  if (c && !v.busy && G.cover(c)) paid = q.id;
  view(q);
  if (q.open && q.open(v)) opened = true;
  else if (opened && !v.sheet) {
    q = STEPS[STEPS.indexOf(q) + 1];
    to(q.id);
    view(q);
  }
  if (v.busy) return hide(); // a fight, the phone, the town or a building up close: he waits
  if (v.sheet !== was) {
    was = v.sheet;
    shown = performance.now();
    sure = false; // you went on with something else, so you are still on the line
  }
  const a = aim(q, v),
    quiet = v.sheet && !a.say && !sure;
  box.hidden = quiet;
  if (quiet) saying = '';
  else talk(q, a);
  show(sure || (a.wait && performance.now() - shown < a.wait) ? null : a.e);
  dodge();
}
function ring() {
  // he gives you a moment to look at your street first
  view(null);
  const v = G.see();
  if (s().b.length > 3 || raids()) return void (delete s().tut, G.save()); // you are doing fine without him
  if (v.busy || v.sheet || v.placing) return;
  since ||= performance.now();
  if (performance.now() - since > 2400 && !PL.call(s())) PL.ringNow(s(), 'guide', Date.now());
}
export function skip() {
  // this street cannot show it: on to the next thing
  const q = step();
  to(STEPS[STEPS.indexOf(q) + (q.id === 'gang' ? 2 : 1)].id);
  tick();
}
export function built() {
  // you put up what he asked for, or something of your own: back to your street, without the plate that comes with a new building
  tick();
}
function end(all) {
  delete s().tut;
  sure = opened = false;
  since = 0;
  view(null);
  hide();
  G.ui('hang');
  G.end(all);
}
export const word = (r) =>
  // what he has to say on the result of the raid he walked you through
  `<div class=eq style="--c:#34c4a8"><img src="${PH.faceOf(4, r.stars > 1 ? 'glad' : 'calm')}" alt=""><p>${
    r.stars > 2 ? "All three stars. I've seen people do worse with a tank." : r.stars > 1 ? "Two stars, one street. That's how you take a town." : 'One street at a time. He is not going anywhere, and you lost nothing.'
  }</p></div>`;
function name(n) {
  if (n) BU.me(n);
  to('house');
  tick();
}
box.addEventListener('submit', (e) => {
  e.preventDefault();
  const i = box.querySelector('input'),
    n = BU.neat(i.value);
  if (n) name(n);
  else i.focus();
});
box.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fx]'),
    q = step();
  if (!q) return;
  if (!b) return void box.classList.add('said'); // a tap shows all of it at once
  const a = b.dataset.fx;
  if (a === 'hang') sure = true;
  else if (a === 'stay') sure = false;
  else if (a === 'bye') return end(0);
  else if (a === 'skip') return name('');
  else if (q.last) return end(1);
  else if (q.go) return (hide(), q.go());
  else to(STEPS[STEPS.indexOf(q) + 1].id);
  G.ui('tap');
  box.classList.remove('said');
  tick();
});
export function init(g) {
  G = g;
  $('#toast').before(box, arrow);
  document.addEventListener('click', () => at() && setTimeout(tick, 40)); // he sees what you tapped at once
  addEventListener('resize', () => at() && setTimeout(tick, 60));
}
// for the checks
export const peek = () => ({ at: at(), say: box.hidden ? '' : box.querySelector('p').getAttribute('aria-label'), on: target && !arrow.hidden ? target.dataset.a || target.className : '', steps: STEPS.map((q) => q.id) });

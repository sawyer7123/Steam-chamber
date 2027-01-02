// Where you start: type your postal code and your base goes up on your real block (start.js). What you type never leaves the phone.
// codes.json (tools/codes.py) knows every postal code in town from Statistics Canada's address register: where it is, its street and its house numbers.
// In a city (city.js) it knows the whole city, and a street far from the middle of this map opens the map again around that street.
import { blockAt, cam, flyTo, inHand, world } from './map.js';
import * as D from './base.js';
import { AREA, PROV } from './areas.js';
import { TOWN, TOWNS, carried, data, go, id, inCountry, touring, townOf } from './towns.js';

let H = null, // what the game lets us do
  C = null, // the town's codes
  mode = '', // '' = closed, else code | street | map | spot
  move = false, // true: you already have a base, and it moves
  typed = '',
  asked = '',
  list = [], // the places the arrows step through
  at = 0,
  box = null;
const by = new Map(), // 'T9V2C9' -> its places
  rows = [], // every place
  here = [], // the ones on this map
  tag = []; // the code each block goes by
let city = null;
const esc = (t) => String(t).replace(/[<>&"]/g, ''),
  nice = (c) => (c && c.length > 3 ? `${c.slice(0, 3)} ${c.slice(3)}` : c || '');
const far = (q) => !!city && (q.i < 0 || Math.max(Math.abs(q.x), Math.abs(q.y)) > city.REACH); // too close to the edge of this map for a base
if (TOWN.city) import('./city.js').then((m) => (city = m));
let come = null;
// a city has so many codes that they only come in when you pick a street
const loaded = () => (come ||= data('codes').then((d) => {
    C = d;
    for (const a in d.f)
      for (const [c, x, y, i, n, lo, hi] of d.f[a]) {
        const q = { code: a + c, x, y, i, st: d.st[n], lo, hi };
        rows.push(q);
        if (i >= 0) here.push(q);
        if (!by.has(q.code)) by.set(q.code, []);
        by.get(q.code).push(q);
      }
    tag.push(...d.t);
  }).catch(() => (come = null)));
if (!TOWN.city) loaded();
const codeAt = (i) => tag[i] || (TOWN.city && world.turf.tiles[i]?.code) || '';
export const isOn = () => !!mode;
export const codeOf = (s, i) => nice(i === s.home && s.code ? s.code : codeAt(i)); // the postal code a street goes by, '' out in the fields
export const badge = (s, i) => {
  // the same as a little plate, green on the Saskatchewan side
  const c = codeOf(s, i);
  return c ? `<u class="pcd ${c[0] === 'S' ? 'sk' : ''}">${c}</u>` : '';
};

// ---------- reading what you type ----------
const LET = /[ABCEGHJ-NPRSTV-Z]/; // Canada Post never uses D, F, I, O, Q or U
export function tidy(t) {
  let o = '';
  for (let c of String(t).toUpperCase().replace(/[^A-Z0-9]/g, '')) {
    if (o.length === 6) break;
    if (o.length % 2) c = { O: '0', I: '1', L: '1' }[c] || c; // a digit goes here, so this is what you meant
    if (o.length % 2 ? /\d/.test(c) : o ? LET.test(c) : PROV[c]) o += c;
  }
  return o;
}
function read(c) {
  // what a code stands for: { ok: 'here' | 'town' | 'none' | '', say }
  if (c.length < 3) return { ok: '', say: c ? PROV[c[0]][0].toUpperCase() + PROV[c[0]].slice(1) : '' };
  const a = c.slice(0, 3),
    t = townOf(a);
  if (t) return { ok: t === id ? 'here' : 'town', t, say: TOWNS[t].areas[a] };
  if (inCountry(a) && AREA[a]) return { ok: 'land', say: `${AREA[a][0].toUpperCase()}${AREA[a].slice(1)}` };
  if (a[0] === 'V' && AREA[a] !== '') return { ok: 'none', say: 'British Columbia. We are not over the mountains yet, it is next on the list. Pick any place in Alberta or Saskatchewan until then.' };
  const n = AREA[a] || (/[TS]/.test(a[0]) ? '' : PROV[a[0]]);
  return n ? { ok: 'none', say: `${n[0].toUpperCase()}${n.slice(1)}. There is no map there yet.` } : { ok: 'none', say: `Nobody lives in ${a}. Check the first three.` };
}
let stood = -1; // the block the preview stands on
const leave = () => {
  if (stood >= 0) D.anchor(stood, H.at(stood));
  stood = -1;
};
export function best(x, y, i) {
  // the block a base stands on for this address: its own, or the one over the street when that puts the base closer to the door
  leave();
  const T = [...new Set([i, ...near(x, y, 7).filter((q) => Math.hypot(q.x - x, q.y - y) < 170).map((q) => q.i)])];
  let o = null;
  for (const k of T) {
    D.anchor(k, [x, y]);
    const L = D.lots(k),
      d = L.length < 18 ? 1e9 : Math.hypot(L[0].x - x, L[0].y - y) - (k === i ? 15 : 0);
    if (!o || d < o.d) o = { i: k, d };
  }
  for (const k of T) if (k !== o.i) D.anchor(k, H.at(k));
  stood = o.i;
  return o;
}
function near(x, y, n = 8) {
  // the closest places to a spot, one for each block face
  const L = [];
  for (const q of [...here].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))) {
    if (L.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > 45)) L.push(q);
    if (L.length >= n) break;
  }
  return L;
}
export function streets(t) {
  // '36', '36 st' or '5012 36 st' -> the streets or the one house it can be
  const w = t.toLowerCase().replace(/[.,#]/g, ' ').replace(/\b(rr|rge|range)\s*(rd|road)?\s*(?=\d)/g, 'range road ').replace(/\b(tr|twp|township)\s*(rd|road)?\s*(?=\d)/g, 'township road ').replace(/\b(\d+)(st|nd|rd|th)\b/g, '$1').split(/\s+/).filter(Boolean);
  if (!w.length || !C) return [];
  const full = { st: 'street', str: 'street', ave: 'avenue', av: 'avenue', cl: 'close', cres: 'crescent', cr: 'crescent', dr: 'drive', rd: 'road', pl: 'place', crt: 'court', ct: 'court', hwy: 'highway', blvd: 'boulevard', tr: 'trail', ln: 'lane' },
    fit = (v) => {
      const L = [];
      C.st.forEach((n, k) => {
        const P = n.toLowerCase().split(' ');
        let from = 0,
          score = 0;
        for (const q of v) {
          const j = P.findIndex((p, m) => m >= from && (p === q || p === full[q] || (p.startsWith(q) && (q.length > 1 || /\D/.test(q) || v.length === 1))));
          if (j < 0) return;
          score += P[j] === q || P[j] === full[q] ? 0 : 1;
          from = j + 1;
        }
        L.push({ n, k, s: score + P.length * 0.1 });
      });
      return L.sort((a, b) => a.s - b.s || a.n.localeCompare(b.n, 'en', { numeric: true }));
    };
  const O = [];
  if (w.length > 1 && /^\d{2,6}$/.test(w[0])) {
    // a house number first
    const no = +w[0];
    for (const q of fit(w.slice(1)).slice(0, 4)) {
      const P = rows.filter((r) => r.st === q.n && no >= r.lo - 12 && no <= r.hi + 12).sort((a, b) => (a.lo % 2 === no % 2 ? 0 : 1) - (b.lo % 2 === no % 2 ? 0 : 1) || a.hi - a.lo - (b.hi - b.lo));
      if (P[0]) O.push({ n: `${no} ${q.n}`, sub: nice(P[0].code), L: [P[0]] });
    }
  }
  for (const q of fit(w)) {
    const P = rows.filter((r) => r.st === q.n);
    if (!P.length) continue;
    const L = along(P);
    O.push({ n: q.n, sub: L.length > 1 ? `${L.length} blocks` : nice(L[0].code), L });
    if (O.length >= 7) break;
  }
  return O;
}

// ---------- the screens ----------
const X = '<button class="x gx" data-g=x aria-label="Close">X</button>',
  MAPS = '<button class="lk t" data-g=maps>World map</button>', // maps.js
  tour = () => !move && touring(); // you came to look round a town where you have no base
function plate(c) {
  const p = c[0] || 'T';
  return `<label class="lp ${p === 'T' ? 'ab' : p === 'S' ? 'sk' : 'ot'}"><u></u><u></u><u></u><u></u><small>${p === 'T' ? 'Alberta' : p === 'S' ? 'Saskatchewan' : 'Out of province'}</small><input id=g-in type=text value="${nice(c)}" placeholder="${TOWN.plate}" maxlength=9 autocomplete=postal-code autocapitalize=characters autocorrect=off spellcheck=false enterkeyhint=go aria-label="Your postal code"><em>Hold your block</em></label>`;
}
function status() {
  const r = read(typed),
    e = box.querySelector('.gs'),
    b = box.querySelector('[data-g=find]'),
    l = box.querySelector('.lp');
  if (!e) return;
  e.textContent = r.say;
  e.className = `gs t ${r.ok === 'none' ? 'no' : r.ok ? 'yes' : ''}`;
  b.textContent = r.ok === 'land' ? (typed.length < 6 ? 'Show me that area' : 'Find my place') : r.ok === 'none' ? `Fight for ${TOWN.short} instead` : r.ok === 'town' ? `Go to ${TOWNS[r.t].short}` : 'Find my block';
  b.classList.toggle('off', !r.ok);
  const m = box.querySelector('.mv');
  if (m) m.textContent = r.ok === 'town' || (r.ok === 'land' && id !== 'country') ? `Your base in ${TOWN.short} stays. You start another one there. ` : 'Your whole base moves there. ';
  const p = typed[0] || 'T';
  l.className = `lp ${p === 'T' ? 'ab' : p === 'S' ? 'sk' : 'ot'}`;
  l.querySelector('small').textContent = p === 'T' ? 'Alberta' : p === 'S' ? 'Saskatchewan' : 'Out of province';
}
function draw() {
  document.body.classList.toggle('gate', !!mode);
  document.body.classList.toggle('gatef', mode === 'code' || mode === 'street'); // the map's street names stay out of the way
  if (!box) {
    box = document.createElement('section');
    box.id = 'gate';
    document.body.append(box);
    box.addEventListener('click', click);
    box.addEventListener('input', input);
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') (e.preventDefault(), mode === 'code' ? find() : mode === 'street' && box.querySelector('.rs button')?.click());
    });
    addEventListener('keydown', (e) => e.key === 'Escape' && !H.over() && deep() && back());
  }
  box.hidden = !mode;
  box.className = mode;
  if (!mode) {
    box.innerHTML = '';
    return track();
  }
  const sv = mode === 'code' && !move && H.save();
  if (mode === 'code')
    box.innerHTML = `${X}<div class=gt>${move ? '' : '<h1 class=t>Postal Code Wars</h1>'}<h2 class=t>What’s your postal code?</h2>${plate(typed)}<p class="gs t" aria-live=polite></p><button class="go big" data-g=find>Find my block</button><div class=lks><button class="lk t" data-g=street>I don’t know it</button>${move ? '' : MAPS}${sv ? `<button class="lk t" data-g=save data-v=${sv[0]}>${sv[1]}</button>` : ''}</div><p class="gp t">${move ? '<span class=mv>Your whole base moves there. </span>' : ''}Your postal code stays on this ${Math.min(innerWidth, innerHeight) < 600 ? 'phone' : 'computer'}.</p></div>`;
  else if (mode === 'street')
    box.innerHTML = `${X}<div class=gt><h2 class=t>What street are you on?</h2><input id=g-st type=text value="${esc(asked)}" placeholder="${TOWN.ask}" autocomplete=off autocorrect=off spellcheck=false enterkeyhint=search aria-label="Your street"><div class=rs></div><button class="lk t" data-g=map>Show me the map, I’ll tap it</button></div>`;
  else if (mode === 'map')
    box.innerHTML = `<div class="gc top">${X}<b class=t>${tour() ? TOWN.name : 'Tap your street'}</b><p>${tour() ? 'Look around. To start a base here, tap a street.' : 'Your base goes up right where you tap.'}</p>${move ? '' : MAPS.replace('lk t', 'go')}</div>`;
  else {
    const q = list[at];
    box.innerHTML = `<div class=gc>${X}<div class=gn><span class="lpm ${q.code[0] === 'S' ? 'sk' : 'ab'}">${nice(q.code)}</span><b class=t>${esc(q.st && id === 'country' && q.lo && q.lo === q.hi ? `${q.lo} ${q.st}` : q.st)}</b></div><p>${id === 'country' && many > 12 && !q.own ? `This code covers ${many} places. Not yours? Type your road, or tap your yard on the map.</p><p>` : ''}${q.moved ? 'There is no room for a base right at your door, so this is the closest spot that fits. ' : ''}${move ? 'Your whole base moves here. The town map starts fresh around it.' : 'Your base goes up right here. Nobody can ever take this block from you.'}</p><div class=gb>${list.length > 1 ? `<button class=ar data-g=prev aria-label="The block before">${ARROW}</button>` : ''}<button class="go big" data-g=yes>${move ? 'Move my base here' : 'This is my block'}</button>${list.length > 1 ? `<button class="ar nx" data-g=next aria-label="The next block">${ARROW}</button>` : ''}</div>${id === 'country' ? '<button class="lk t" data-g=street>Type my road instead</button>' : '<small class=t>Not it? Tap your street on the map.</small>'}</div>`;
  }
  if (mode === 'code') status();
  if (mode === 'street') hits();
  track();
}
const ARROW = '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function hits() {
  const L = streets(asked);
  box.querySelector('.rs').innerHTML = L.length
    ? L.map((q, n) => `<button data-g=pick data-n=${n}><b>${esc(q.n)}</b><small>${q.sub}</small></button>`).join('')
    : asked.trim()
      ? `<p class=t>No street like that in ${TOWN.short}.</p>`
      : '';
}
function input(e) {
  if (e.target.id === 'g-in') {
    const was = typed;
    typed = tidy(e.target.value);
    const v = nice(typed);
    if (e.target.value !== v) e.target.value = v;
    if (typed !== was) H.ui(typed.length > was.length ? 'tap' : 'off');
    status();
    const r = read(typed);
    if (typed.length >= 3 && was.slice(0, 3) !== typed.slice(0, 3) && r.ok === 'here') side(typed.slice(0, 3));
    if (typed.length === 6 && was.length < 6 && r.ok === 'here' && by.has(typed)) setTimeout(() => mode === 'code' && typed.length === 6 && find(), 450); // you see the whole code for a moment, then you are there
  } else if (e.target.id === 'g-st') {
    asked = e.target.value;
    hits();
  }
}
function side(a) {
  // the first three characters: fly to that part of town
  const L = rows.filter((q) => q.code.startsWith(a));
  if (!L.length) return;
  const mid = (k) => L.map((q) => q[k]).sort((p, q) => p - q)[L.length >> 1];
  if (city && Math.max(Math.abs(mid('x')), Math.abs(mid('y'))) > 4200) return; // on the far side of the city: you get there once we know your street
  flyTo({ x: mid('x'), y: mid('y'), d: 2400 });
}
function find() {
  const r = read(typed);
  if (!r.ok) {
    H.ui('no');
    const l = box.querySelector('.lp');
    l.classList.remove('bad');
    void l.offsetWidth;
    l.classList.add('bad');
    box.querySelector('input').focus();
    return;
  }
  if (r.ok === 'town') return void go(r.t, typed);
  if (r.ok === 'none') return turn('street');
  const L = by.get(typed);
  if (r.ok === 'land' && !(id === 'country' && L && (L.some((q) => !far(q)) || arrived === typed))) return void wander(typed);
  if (L && id === 'country') {
    // out here one code can cover a whole village and every farm round it: the door closest to the middle of this map comes first
    const c = landed_ || { x: 0, y: 0 },
      S = [...L].sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    many = L.length;
    return show(S.filter((q, n) => !n || S.slice(0, n).every((o) => Math.hypot(o.x - q.x, o.y - q.y) > 45)).slice(0, 60), 0);
  }
  if (L) return show([...L, ...near(L[0].x, L[0].y, 9).filter((q) => q.code !== typed)], 0);
  H.toast(typed.length < 6 ? 'Type all six to land on your block, or pick your street.' : 'That one is not on the list. Pick your street instead.');
  side(typed.slice(0, 3));
  turn('street');
}
let arrived = '', // the code this part of the country was opened for
  landed_ = null,
  many = 0; // how many doors share the code you typed
const books = new Map(); // first three characters -> where every code of theirs is
async function wander(c) {
  // a code out in the country: look up where it is, then open the map there
  const a = c.slice(0, 3),
    b = box.querySelector('[data-g=find]');
  b.textContent = 'Looking it up…';
  b.disabled = true;
  try {
    if (!books.has(a)) {
      const r = await fetch(`towns/country/codes/${a}.json`);
      if (!r.ok && r.status !== 404) throw new Error(r.status);
      books.set(a, r.ok ? await r.json() : null);
    }
    const B = books.get(a),
      q = B && (B.c[c.slice(3)] || null);
    if (!B || (c.length === 6 && !q)) {
      H.toast(B ? 'That code is not on the list. Opening the area it starts with, then tap your place on the map.' : 'Nobody seems to live there. Check the first three.');
      if (!B) return void status();
    }
    const [X, Y, n] = q || B.m;
    sessionStorage.setItem('pcw-spot', JSON.stringify({ X, Y, st: '', code: q ? c : '', by: n || '', t: 'country' }));
    setTimeout(() => go('country', q ? c : ''), B && !q && c.length === 6 ? 1800 : 0);
  } catch {
    H.toast('No signal. That part of the country is not on your phone yet.');
    status();
  } finally {
    b.disabled = false;
  }
}
function signs() {
  // looking for your street on the map: the real street names around the middle of the screen
  if (mode !== 'map') return;
  const r = Math.min(900, cam.d * 0.42),
    L = [];
  for (const q of [...here].sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y) - Math.hypot(b.x - cam.x, b.y - cam.y))) {
    if (Math.hypot(q.x - cam.x, q.y - cam.y) > r || L.length > 15) break;
    if (L.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > cam.d * (o.st === q.st ? 0.34 : 0.09))) L.push(q);
  }
  D.setPlates(cam.d > 2600 ? [] : L.map((q) => ({ x: q.x, y: q.y, far: 2700, html: `<span class="stn t">${esc(q.st)}</span>` })));
  setTimeout(signs, 350);
}
function turn(to) {
  const was = mode;
  mode = to;
  if (to !== 'spot') D.glow((D.setPlates([]), []));
  if (to === 'map') {
    flyTo({ x: cam.x, y: cam.y, d: Math.max(900, Math.min(1500, cam.d)) });
    if (was !== 'map') setTimeout(signs, 350);
  }
  draw();
  const e = box.querySelector('input');
  if (e && matchMedia('(pointer: fine)').matches) e.focus(); // a phone opens its keyboard only when you tap, so leave that to you
}
const along = (L) => {
  // every block of one street, from one end to the other
  const X = L.map((p) => p.x),
    Y = L.map((p) => p.y),
    wide = Math.max(...X) - Math.min(...X) > Math.max(...Y) - Math.min(...Y);
  return [...L].sort((a, b) => (wide ? a.x - b.x : b.y - a.y)).filter((p, n, A) => !n || Math.hypot(p.x - A[n - 1].x, p.y - A[n - 1].y) > 45);
};
let wait = 0;
const here1 = (q) => inHand(q.x - 500, q.y - 500, q.x + 500, q.y + 500);
function show(L, n) {
  // stand on a block and ask
  list = L;
  at = (n + L.length) % L.length;
  if (far(list[at])) {
    const q = list[at],
      was = mode;
    box.innerHTML = `<div class="gc top"><b class=t>Heading over to ${esc(q.st)}</b><p>One moment, the map opens again around it.</p></div>`;
    return void city.there(q).then((ok) => {
      if (ok && city.hop(q)) return;
      H.toast('No signal. That part of the city is not on your phone yet.');
      turn(was === 'spot' ? 'code' : was);
    });
  }
  if (!here1(list[at])) {
    // that part of the city is still on its way: walk over there, it is in by the time you arrive
    const q = list[at],
      was = mode;
    box.innerHTML = `<div class="gc top"><b class=t>Heading over to ${esc(q.st)}</b><p>One moment.</p></div>`;
    flyTo({ x: q.x, y: q.y - 60, d: 700 });
    clearTimeout(wait);
    return void (wait = setTimeout(() => mode === was && show(list, at), 120));
  }
  let g = { ...list[at], moved: false },
    o = best(g.x, g.y, g.i);
  if (o.d > 1e8) {
    // a plant or an empty field: the closest place with room for a base
    for (const q of near(g.x, g.y, 40)) {
      o = best(q.x, q.y, q.i);
      if (o.d < 1e8) {
        g = { ...q, moved: true };
        break;
      }
    }
  }
  g.i = o.i;
  g.moved ||= o.d > 120;
  list = list.map((q, k) => (k === at ? g : q));
  const P = D.lots(g.i).slice(0, 12);
  mode = 'spot';
  D.glow(P.map((r, k) => ({ r: { x: r.x, y: r.y, a: r.a, w: r.w, d: r.d }, c: k ? [130, 235, 90] : [255, 205, 60] })));
  D.setPlates([{ x: P[0].x, y: P[0].y, h: 6, cls: 'mk', far: 5000, html: `<div class="pin t">${nice(g.code) || 'Here'}</div>` }]);
  const c = P.reduce((a, r) => [a[0] + (0.3 * r.x) / P.length, a[1] + (0.3 * r.y) / P.length], [0.7 * P[0].x, 0.7 * P[0].y]), // your own door in the middle, a little towards the rest of the block
    d = innerWidth < 700 ? 470 : 360;
  flyTo({ x: c[0], y: c[1] - d * 0.13, d });
  draw();
}
export function tap(g) {
  // a finger on the map while we ask
  if (mode !== 'map' && mode !== 'spot') return;
  const i = blockAt(g.x, -g.y),
    L = near(g.x, g.y, 1)[0];
  if (i < 0 && !L) return;
  if (city && Math.max(Math.abs(g.x), Math.abs(g.y)) > city.REACH && L) return show([L], 0); // near the edge of this map: move the map there first
  const close = L && Math.hypot(L.x - g.x, L.y - g.y) < 140,
    tile = i < 0 ? L.i : i;
  if (best(g.x, g.y, tile).d > 1e8) return H.toast(id === 'country' ? 'No room for a base right there. Try a spot next to it.' : 'Not enough houses there for a base. Try the next street over.');
  const q = { own: 1, code: close ? L.code : codeAt(tile), x: Math.round(g.x), y: Math.round(g.y), i: tile, st: close ? L.st : (world.turf.tiles[tile].st || [])[0] || world.turf.tiles[tile].name };
  H.ui('tap');
  show([q], 0);
}
function back() {
  // the red X, Escape and the phone's own Back: one step at a time
  if (mode === 'code' && move) return shut();
  if (mode === 'code') return turn('map'); // nothing to go back to yet, so look round the town
  turn('code');
}
function shut() {
  leave();
  mode = '';
  D.glow([]);
  D.setPlates([]);
  draw();
  H.closed();
}
function click(e) {
  const b = e.target.closest('[data-g]');
  if (!b) return;
  const a = b.dataset.g;
  H.ui(a === 'x' ? 'shut' : 'tap');
  if (a === 'x') back();
  else if (a === 'find') find();
  else if (a === 'save') H.saved(b.dataset.v);
  else if (a === 'maps') H.maps();
  else if (a === 'street' || a === 'map') turn(a);
  else if (a === 'pick') {
    const q = streets(asked)[+b.dataset.n];
    if (q) show(q.L, q.L.length > 1 ? q.L.length >> 1 : 0);
  } else if (a === 'prev' || a === 'next') show(list, at + (a === 'next' ? 1 : -1));
  else if (a === 'yes') {
    const { i, x, y, code, st } = list[at];
    mode = '';
    D.glow([]);
    D.setPlates([]);
    draw();
    H.done({ i, at: [x, y], code, st });
  }
}
// the phone's own Back means the same as the red X here
let mine = 0;
const deep = () => !!mode && (move || mode !== 'code');
function track() {
  const on = !!(history.state && history.state.gate);
  if (deep() && !on) history.pushState({ gate: 1 }, '');
  else if (!deep() && on && !mine) {
    mine = 1;
    history.back();
  }
}
addEventListener('popstate', () => {
  if (mine) return void (mine = 0);
  if (deep()) back();
});
if (history.state && history.state.gate) history.replaceState(null, ''); // the page was loaded again in the middle of it
export function open(again = false) {
  move = again;
  typed = asked = '';
  list = [];
  const c = carried();
  turn(tour() && !c ? 'map' : 'code');
  Promise.all([loaded(), TOWN.city ? import('./city.js') : 0]).then(() => {
    const p = city && city.landed(); // the street you picked before this map opened around it
    if (!mode) return;
    if (p && id === 'country' && !p.st) {
      // you typed a postal code out in the country, or only its first three
      landed_ = p;
      arrived = p.code;
      if (p.code) {
        typed = p.code;
        return find();
      }
      return turn('map');
    }
    if (p) {
      const S = along(rows.filter((q) => q.st === p.st)),
        n = S.reduce((b, q, k) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(S[b].x - p.x, S[b].y - p.y) ? k : b), 0),
        own = { code: p.code, x: p.x, y: p.y, st: p.st, i: (near(p.x, p.y, 1)[0] || {}).i ?? -1 },
        q = rows.find((r) => r.code === p.code && Math.hypot(r.x - p.x, r.y - p.y) < 3) || own;
      if (S.length && Math.hypot(S[n].x - q.x, S[n].y - q.y) < 60) S[n] = q;
      else S.splice(n, 0, q);
      if (!far(q)) return show(S, n);
    }
    if (c) {
      typed = c;
      find();
    }
  });
}
export const close = () => mode && shut();
export const escape = () => mode && (back(), true);
export const init = (h) => (H = h);

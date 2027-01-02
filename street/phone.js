// The phone: who is calling, the people you know, texts and news, secret jobs and billboards. The rules are in plot.js, the boards in the town are in boards.js.
import * as P from './plot.js';
import * as B from './boards.js';
import { I } from './icons.js';
import { hooks } from './map.js';
const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '’' })[c]),
  n0 = (v) => Math.floor(v).toLocaleString('en-CA'),
  has = (f) => typeof P[f] === 'function',
  ask = (f, or, ...a) => (has(f) ? P[f](...a) : or); // plot.js may not know something yet: then the screen simply leaves it out
// ---------- everybody you can talk to: 0 you, 1 to 3 the gangs, 4 the Fixer, 5 to 7 your squad ----------
const WHO = ['you', 'dozer', 'nikki', 'duke', 'fixer', 'tanya', 'murray', 'jas'],
  HUE = ['255 178 26', '232 51 109', '59 141 240', '154 92 240', '52 196 168', '255 128 56', '104 196 76', '222 200 58'], // the light in their portrait
  SHORT = ['You', 'Dozer', 'Nikki', 'Duke', 'The Fixer', 'Tanya', 'Murray', 'Jas'],
  NAME = ['You', 'Dozer McGraw', 'Nikki Frost', 'Duke Borden', ...SHORT.slice(4)],
  hue = (o) => HUE[o] || '150 165 185',
  col = (o) => `style="--c:${hue(o)}"`;
// ---------- faces. A picture that is not there yet falls back to the calm one, then to a silhouette in the person's colour ----------
const gone = new Set(),
  url = (o, m) => `g/who/${WHO[o]}-${m}.webp`;
export const faceOf = (o, mood = 'calm') => (!WHO[o] ? bust(-1) : [url(o, mood), url(o, 'calm')].find((u) => !gone.has(u)) || bust(o));
export const lost = (u) => gone.add(u); // that picture is not there
const img = (o, mood, cls = '') => `<img class="h-f ${cls}" alt="" draggable=false data-o=${o} src="${faceOf(o, mood)}">`;
const BUST = {
  you: [
    'M52 384c6-74 60-98 104-112v-42h72v42c44 14 98 38 104 112z',
    'M128 172c0-60 26-84 64-84s64 24 64 84-26 88-64 88-64-28-64-88z',
    'M112 142c0-62 36-90 80-90s80 28 80 90l18 10H94z',
  ],
  dozer: [
    'M2 384c4-96 62-122 132-140v-34h116v34c70 18 128 44 132 140z',
    'M116 170c0-62 30-92 76-92s76 30 76 92-20 96-76 96-76-34-76-96z',
    'M100 190c8 26 22 14 40 12l52-4 52 4c18 2 32 14 40-12 10 74-30 142-92 142s-102-68-92-142z',
    'M104 132c0-58 38-84 88-84s88 26 88 84l34 12H92z',
    'M132 78a24 20 0 1048 0 24 20 0 10-48 0zM194 78a24 20 0 1048 0 24 20 0 10-48 0z',
  ],
  nikki: [
    'M60 384c4-66 48-88 100-102v-46h64v46c52 14 96 36 100 102z',
    'M132 176c0-60 22-88 60-88s60 28 60 88-28 86-60 86-60-26-60-86z',
    'M118 190c-14-82 12-130 74-130s88 48 74 130c-6 48 20 78 34 104-40 4-62-18-62-62v-80l-46-26-46 26v80c0 44-22 66-62 62 14-26 40-56 34-104z',
    'M118 128c0-52 32-80 74-80s74 28 74 80l-74-16z',
    'M170 36a22 22 0 1044 0 22 22 0 10-44 0z',
  ],
  duke: [
    'M36 384c4-82 62-104 120-118v-36h72v36c58 14 116 36 120 118z',
    'M128 176c0-56 24-84 64-84s64 28 64 84-26 90-64 90-64-34-64-90z',
    'M134 206c12-10 36-14 58-14s46 4 58 14c0 20-22 26-58 20-36 6-58 0-58-20z',
    'M44 124c40 22 92 30 148 30s108-8 148-30c-6 30-66 52-148 52S50 154 44 124z',
    'M118 138c-2-74 18-100 44-100 14 0 18 8 30 8s16-8 30-8c26 0 46 26 44 100-46 12-102 12-148 0z',
  ],
  fixer: [
    'M30 384c4-72 50-104 112-122l10-36h80l10 36c62 18 108 50 112 122z',
    'M130 178c0-58 24-82 62-82s62 24 62 82-26 84-62 84-62-26-62-84z',
    'M74 140c34 12 74 18 118 18s84-6 118-18c-4 26-54 42-118 42S78 166 74 140z',
    'M122 142c0-68 26-90 70-90s70 22 70 90c-44 12-96 12-140 0z',
    'M118 250l46 70-60 20zM266 250l-46 70 60 20z',
  ],
  tanya: [
    'M62 384c4-70 54-92 98-106v-40h64v40c44 14 94 36 98 106z',
    'M132 174c0-58 24-84 60-84s60 26 60 84-26 88-60 88-60-30-60-88z',
    'M112 180c-12-76 20-118 80-118s92 42 80 118c-4 20-14 24-18 4 0-44-26-60-62-60s-62 16-62 60c-4 20-14 16-18-4z',
    'M152 52a40 36 0 1080 0 40 36 0 10-80 0z',
  ],
  murray: [
    'M16 384c4-88 62-110 134-126v-38h84v38c72 16 130 38 134 126z',
    'M122 178c0-60 28-88 70-88s70 28 70 88-30 90-70 90-70-30-70-90z',
    'M104 118c0-58 34-92 88-92s88 34 88 92l-10 14H114z',
    'M124 212c16 14 44 12 68 12s52 2 68-12c4 46-28 72-68 72s-72-26-68-72z',
  ],
  jas: [
    'M46 384c4-78 58-98 110-112v-44h72v44c52 14 106 34 110 112z',
    'M128 176c0-60 26-86 64-86s64 26 64 86-28 88-64 88-64-28-64-88z',
    'M116 138c0-56 32-82 76-82s76 26 76 82l54 14H116z',
    'M132 214c14 12 40 10 60 10s46 2 60-10c2 40-24 60-60 60s-62-20-60-60z',
  ],
};
const busts = new Map();
function bust(o) {
  // a dark figure with a hard light behind it, for when there is no picture
  if (busts.has(o)) return busts.get(o);
  const c = `rgb(${hue(o).replace(/ /g, ',')})`,
    d = (BUST[WHO[o]] || BUST.fixer).map((p) => `<path d="${p}"/>`).join(''),
    u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="768" height="768"><defs><radialGradient id="a" cx=".72" cy=".3" r=".75"><stop offset="0" stop-color="${c}"/><stop offset=".5" stop-color="${c}" stop-opacity=".34"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232c3a"/><stop offset=".55" stop-color="#0d121a"/><stop offset="1" stop-color="#05070a"/></linearGradient></defs><path d="M0 0h384v384H0z" fill="#0a0f17"/><path d="M0 0h384v384H0z" fill="url(#a)"/><g fill="${c}" transform="translate(5 -3)">${d}</g><g fill="#fff" opacity=".5" transform="translate(2.500 -2)">${d}</g><g fill="url(#b)">${d}</g>${o < 0 ? '<text x="192" y="214" font-size="120" font-family="L,sans-serif" text-anchor="middle" fill="#9fb2c8">?</text>' : ''}</svg>`.replace(/"/g, "'"))}`;
  busts.set(o, u);
  return u;
}
addEventListener(
  'error',
  (e) => {
    const t = e.target;
    if (!t || !t.classList || !t.classList.contains('h-f')) return;
    gone.add(t.getAttribute('src'));
    const u = faceOf(+t.dataset.o, 'calm');
    if (t.getAttribute('src') !== u) t.src = u;
  },
  true,
);
// ---------- icons, drawn like the rest of the game ----------
const svg = (b, v = 40) =>
  `<svg viewBox="0 0 ${v} ${v}"><g stroke="#0b0e13" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${b}</g></svg>`;
const HAND =
    'M8.500 7.500l6-2.500q1.600-.6 2.300 1l2.900 7q.6 1.500-.7 2.500l-3.100 2.500q2.600 5.200 7.800 7.900l2.600-3.100q1-1.200 2.500-.6l6.900 3q1.600.7 1 2.300l-2.600 6q-.8 1.700-2.700 1.500C17.500 33.500 6.500 22.300 6.900 9.900q0-1.800 1.600-2.400z',
  IC = {
    call: svg(`<path d="${HAND}" fill="#fff"/>`),
    hang: svg(`<path d="${HAND}" fill="#fff" transform="rotate(135 20 20)"/>`),
    people: svg(
      '<path d="M21 34q0-10 8.500-10T38 34z" fill="#3b8df0"/><circle cx="29.500" cy="17.500" r="5.600" fill="#f0b58a"/><path d="M2 35q0-12 12-12t12 12z" fill="#ffb21a"/><circle cx="14" cy="15" r="7.600" fill="#f0b58a"/><path d="M6 14q0-8.500 8-8.500t8 8.500h2.500v2H6z" fill="#2a2d33"/>',
    ),
    chat: svg(
      '<path d="M4 7h28a4 4 0 014 4v13a4 4 0 01-4 4H19l-9 8v-8H8a4 4 0 01-4-4z" fill="#e9f2ff"/><path d="M11 14.500h18M11 20.500h11" stroke="#3b8df0" stroke-width="3.200"/>',
    ),
    news: svg(
      '<path d="M5 7h24v27H8a3 3 0 01-3-3z" fill="#fff6e0"/><path d="M29 13h6v18a3 3 0 01-6 0z" fill="#d9c79f"/><path d="M10 13h14" stroke-width="4" stroke="#2a2d33"/><path d="M10 20h6v6h-6z" fill="#ff8a3c"/><path d="M20 20.500h4M20 25.500h4M10 30.500h14" stroke="#8a7457"/>',
    ),
    job: svg(
      '<path d="M4 10h32v23H4z" fill="#e6c88f"/><path d="M4 10l16 13 16-13M4 33l11-12M36 33L25 21" fill="none"/><circle cx="20" cy="23" r="5.600" fill="#d2332b"/><path d="M18 23l1.500 1.700L22.500 21.500" stroke="#ffd0c4" stroke-width="2" fill="none"/>',
    ),
    board: svg(
      '<path d="M11 24v13M29 24v13" stroke-width="5"/><path d="M11 24v12M29 24v12" stroke="#8b98a8" stroke-width="2.200"/><path d="M3 8h34v17H3z" fill="#ffe9b0"/><path d="M8 14h24M8 19.500h15" stroke="#e8336d" stroke-width="3.400"/><path d="M12 4v4M28 4v4" stroke-width="3"/>',
    ),
    truce: svg('<path d="M9 4v33" stroke-width="6.500"/><path d="M9 4v33" stroke="#a9b6c4" stroke-width="2.600"/><path d="M11 5q9-3 13 1t11 0v16q-7 4-11 0t-13 1z" fill="#fff"/>'),
    mood: svg(
      '<path d="M7 8h26a3 3 0 013 3v15a3 3 0 01-3 3H22l-8 7v-7H7a3 3 0 01-3-3V11a3 3 0 013-3z" fill="#ffd66b"/><path d="M20 13v7M20 24.500v.2" stroke-width="4"/>',
    ),
    favour: svg(
      '<circle cx="20" cy="20" r="15.500" fill="#ffc53a"/><path d="M20 10.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500-5.900-3.100-5.900 3.100 1.200-6.500-4.800-4.600 6.600-.9z" fill="#fff6d8"/>',
    ),
    rat: svg(
      '<path d="M31 27q7 1 6-6-1-5-5-4" fill="none" stroke-width="5"/><path d="M31 27q7 1 6-6-1-5-5-4" fill="none" stroke="#e59aa4" stroke-width="2"/><path d="M3 27q3-9 12-10l9-1q9 1 9 10v3H8q-5 0-5-2z" fill="#8f99a8"/><circle cx="15" cy="14.500" r="5" fill="#e59aa4"/><path d="M9.500 23v.2" stroke-width="4"/>',
    ),
    dark: svg('<path d="M23 3L8 23h9.500L14 37l17-22h-9.500z" fill="#ffe03d"/>'),
    ally: svg(
      '<path d="M6 37c0-9 6-13 14-13s14 4 14 13z" fill="#4fa526"/><circle cx="20" cy="16" r="9" fill="#f0b58a"/><path d="M9.500 15a10.500 10.500 0 0121 0h3v3h-24z" fill="#2f6e1a"/>',
    ),
    gift: svg(
      '<path d="M5 15h30v7H5z" fill="#ff7a66"/><path d="M8 22h24v14H8z" fill="#e8442f"/><path d="M17 15h6v21h-6z" fill="#ffe071"/><path d="M20 15c-12 0-12-11-5-10q4 1 5 10 1-9 5-10c7-1 7 10-5 10z" fill="#ffe071"/>',
    ),
    eye: svg('<path d="M3 20q17-22 34 0-17 22-34 0z" fill="#fff"/><circle cx="20" cy="20" r="6.500" fill="#3b8df0"/><circle cx="20" cy="20" r="2" fill="#0b0e13"/>'),
    lock: svg('<path d="M12 18v-5a8 8 0 0116 0v5" fill="none" stroke-width="7"/><path d="M12 18v-5a8 8 0 0116 0v5" fill="none" stroke="#c3ccd6" stroke-width="3"/><path d="M7 18h26v17H7z" fill="#ffc53a"/><path d="M20 24v5" stroke-width="4"/>'),
    back: svg('<path d="M24 7L11 20l13 13" fill="none" stroke-width="10"/><path d="M24 7L11 20l13 13" fill="none" stroke="#fff" stroke-width="5"/>'),
    go: svg('<path d="M15 8l12 12-12 12" fill="none" stroke="#8fa3ba" stroke-width="5"/>'),
    yes: svg('<path d="M7 21l9 9L34 10" fill="none" stroke-width="11"/><path d="M7 21l9 9L34 10" fill="none" stroke="#8fe36a" stroke-width="5.500"/>'),
    no: svg('<path d="M10 10l20 20M30 10L10 30" fill="none" stroke-width="11"/><path d="M10 10l20 20M30 10L10 30" fill="none" stroke="#ff7a66" stroke-width="5.500"/>'),
    flame: svg('<path d="M20 3q3 7 8 12 5 6 4 12-2 10-12 10T8 27q-1-7 5-12 1 5 4 5-1-9 3-17z" fill="#ff8a1f"/><path d="M20 21q6 5 5 10-1 4-5 4t-5-4q-1-5 5-10z" fill="#ffe071" stroke="none"/>'),
    more: svg('<path d="M31 27A13 13 0 1131 13" fill="none" stroke-width="10"/><path d="M36 5v14H22z" fill="#dbe5f0"/><path d="M31 27A13 13 0 1130 12" fill="none" stroke="#dbe5f0" stroke-width="5"/>'),
    cold: svg('<path d="M20 3v34M5.300 11.500l29.400 17M34.700 11.500l-29.400 17" stroke-width="8"/><path d="M20 3v34M5.300 11.500l29.400 17M34.700 11.500l-29.400 17M15 6l5 4.500L25 6M15 34l5-4.500 5 4.500" stroke="#bfe6ff" stroke-width="3.400" fill="none"/>'),
    heart: svg('<path d="M20 35S4 25.500 4 14.500A8.500 8.500 0 0120 10.500a8.500 8.500 0 0116 4C36 25.500 20 35 20 35z" fill="#ff5a6e"/>'),
    spray: svg('<path d="M14 14h12v21a2 2 0 01-2 2h-8a2 2 0 01-2-2z" fill="#e8336d"/><path d="M14 20h12v8H14z" fill="#fff"/><path d="M16 9h8v5h-8z" fill="#c3ccd6"/><path d="M28 9l7-4M29 12h7" stroke="#ffb21a" stroke-width="3"/>'),
  };
export const GEAR = svg('<path d="M17 3h6l1 5 4 2 5-2 4 6-4 3v6l4 3-4 6-5-2-4 2-1 5h-6l-1-5-4-2-5 2-4-6 4-3v-6l-4-3 4-6 5 2 4-2z" fill="#c9d3de"/><circle cx="20" cy="20" r="5.500" fill="#2b3542"/>');
// what a gain or a cost looks like: the first word that fits decides
const KIND = { ev: IC.news, cash: I.cash, oil: I.oil, truce: IC.truce, favour: IC.favour, fav: IC.favour, rat: IC.rat, dark: IC.dark, blind: IC.dark, ally: IC.ally, crew: IC.ally, mood: IC.mood, sword: I.sword, fight: I.sword, mad: I.sword, show: IC.eye, eye: IC.eye, late: I.clock, time: I.clock, shield: I.sh, job: IC.job, board: IC.board, gift: IC.gift, map: I.map, wall: I.fence },
  kind = (k, or = IC.mood) => KIND[k] || or;
// ---------- time in plain words ----------
const left = (q) => {
    q = Math.max(0, Math.ceil(q));
    const d = Math.floor(q / 86400),
      h = Math.floor(q / 3600) % 24,
      m = Math.floor(q / 60) % 60;
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m} min` : `${q} s`;
  },
  clock = (q) => `${Math.floor(q / 60)}:${String(Math.floor(q) % 60).padStart(2, '0')}`,
  ago = (at) => {
    const m = (api.now() - at) / 60e3;
    return m < 1 ? 'now' : m < 60 ? `${Math.floor(m)} min` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
  };
// ---------- odds: bars like a phone signal, and the word ----------
const ODDS = { Sure: [4, 'Sure thing'], Likely: [3, 'Good chance'], 'Toss-up': [2, '50/50'], 'Long shot': [1, 'Long shot'] },
  odds = (w) => (!w ? '' : `<em class="h-od h-o${(ODDS[w] || [2])[0]}"><span><i></i><i></i><i></i><i></i></span>${(ODDS[w] || [0, esc(w)])[1]}</em>`);
const price = (c) =>
  !c || typeof c !== 'object'
    ? esc(c || '')
    : Object.entries(c)
        .filter(([, v]) => v)
        .map(([k, v]) => `<span class=h-pr>${kind(k)}${k === 'favour' ? `${v} favour${v > 1 ? 's' : ''}` : n0(v)}</span>`)
        .join('');
const deg = (v) => Math.max(-100, Math.min(100, v || 0));
const gauge = (v, was) =>
  // how they feel about you, on a pressure gauge. `was` lets the needle swing over from the old place
  `<span class="h-gg ${was === undefined ? '' : 'h-swing'}" style="--m:${deg(v)};--was:${deg(was)}"><svg viewBox="0 0 100 62"><path d="M10 54A40 40 0 0190 54" fill="none" stroke="#05070a" stroke-width="17"/><path d="M10.200 51A40 40 0 0127 21.300" stroke="#ff5a46"/><path d="M29.700 19.500A40 40 0 0146.800 14.100" stroke="#ff9d3c"/><path d="M50.800 14A40 40 0 0168.600 18.500" stroke="#ffd84a"/><path d="M71.300 20.100A40 40 0 0189.800 51" stroke="#7fd95a"/></svg><u></u></span>`;

// how much they like you, as a bar from red to green. `was` lets the mark slide over from the old place
const bar = (v, was) => `<span class="h-bar ${was === undefined ? '' : 'h-slide'}" style="--m:${(deg(v) + 100) / 2}%;--was:${(deg(was) + 100) / 2}%"><u></u></span>`;

// ---------- the screen ----------
let api = null,
  page, // the whole screen
  box, // and the phone in it
  ringer, // the banner when somebody calls
  looker, // the bar under a billboard you are looking at
  on = false,
  base = 1, // 0 when you only picked up a call: then there is no list under it to go back to
  tab = 'people',
  half = 'texts',
  stack = [], // the screens on top of the tab: { k: 'who' | 'deals' | 'chat' | 'write' | 'call', o, ... }
  html = '',
  way = '', // which way the next screen moves in
  spot = {}, // how far down you had scrolled each screen
  leaving = 0,
  knows = null; // people(s), asked once per drawing
const S = () => api.s(),
  top = () => stack[stack.length - 1],
  onCall = () => on && top() && top().k === 'call',
  sound = (n, o) => api.ui && api.ui(n, o),
  folk = () => (knows ||= ask('people', [], S(), api.now())),
  person = (o) =>
    folk().find((p) => p.o === o) || { o, name: SHORT[o] || 'Nobody you know', line: '', face: 'calm', mood: { t: '', v: 0, tone: 'flat' }, truce: 0, tags: [], why: [], deals: [] },
  he = (o) => (o === 2 || o === 5 ? ['she', 'her', 'her'] : o === 7 ? ['they', 'them', 'their'] : ['he', 'him', 'his']),
  Cap = (t) => t[0].toUpperCase() + t.slice(1),
  boardsNow = () => {
    // a sign is answered when the other one has put up a newer one
    const L = ask('boards', [], S());
    return L.map((b) => ({ ...b, out: b.out || L.some((q) => q.by === b.on && q.on === b.by && q.at > b.at) }));
  },
  linesFor = (o) => ask('lines', [], S(), o).map((l) => l.t || l);
export const isOn = () => on;
export function init(a) {
  api = { now: () => Date.now(), ...a };
  burnt = api.now();
  page = document.createElement('section');
  page.id = 'phone';
  page.hidden = true;
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-label', 'Phone');
  page.innerHTML = '<div class=h-box></div>';
  for (const k in BURN) page.style.setProperty(`--${k}`, BURN[k]);
  page.style.setProperty('--grain', grain());
  box = page.firstChild;
  ringer = document.createElement('div');
  ringer.id = 'ring';
  ringer.hidden = true;
  looker = document.createElement('div');
  looker.id = 'look';
  looker.hidden = true;
  document.getElementById('toast').before(page, ringer, looker);
  box.addEventListener('scroll', low, { capture: true, passive: true });
  document.addEventListener('click', click);
  addEventListener('popstate', back);
  addEventListener('keydown', (e) => e.key === 'Escape' && on && up());
  if (history.state && history.state.phone) history.replaceState(null, '');
}
const low = (e) => page.classList.toggle('p-low', e.target.scrollTop > 170); // the top of the page has gone
const grain = () => {
  // a little film grain over the big faces
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    d = ((c.width = c.height = 96), g.createImageData(96, 96));
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 255;
    d.data[i + 3] = Math.random() * 15;
  }
  g.putImageData(d, 0, 0);
  return `url(${c.toDataURL()})`;
};
// The browser's or phone's own Back comes up one screen at a time, and from the first one it closes the phone
const deeper = (v, same) => {
  if (same) stack[stack.length - 1] = v;
  else {
    stack.push(v);
    history.pushState({ phone: stack.length + base }, '');
  }
  way = 'in';
  draw(1);
};
let backAt = 0; // when Back was last asked for: it takes the browser a moment, and a second tap meanwhile would go back out of the game
const up = () => {
  if (!(history.state && history.state.phone)) return close();
  if (performance.now() - backAt < 500) return;
  backAt = performance.now();
  history.back();
};
function back(e) {
  backAt = 0;
  if (leaving && performance.now() - leaving < 700) {
    leaving = 0;
    return;
  }
  if (!on) return;
  const d = ((e.state && e.state.phone) || 0) - base;
  if (d < 0 || (!base && d < 1)) {
    hangUp();
    close();
    return;
  }
  if (d < stack.length) hangUp();
  stack.length = Math.min(stack.length, d);
  way = 'out';
  draw(1);
}
export function open(at) {
  // open() picks up when somebody is calling; otherwise a tab, 'news', or { o: person }
  if (leaving && performance.now() - leaving < 700) {
    setTimeout(() => open(at), 60);
    return;
  }
  const s = S(),
    c = ask('call', null, s);
  if (at === 'call' && !c) return;
  const pick = c && (!at || at === 'call');
  knows = null;
  if (!on) {
    on = true;
    html = '';
    spot = {};
    stack = [];
    base = pick ? 0 : 1;
    page.hidden = false;
    looker.hidden = true;
    document.body.classList.add('inphone');
    if (!pick) history.pushState({ phone: 1 }, '');
  }
  if (pick) {
    warm(c.o);
    sound('open');
    way = 'pick';
    stack.push({ k: 'call', o: c.o, c: { ...c }, at: api.now() });
    history.pushState({ phone: stack.length + base }, '');
  } else if (at && typeof at === 'object') {
    stack = [];
    deeper({ k: 'who', o: at.o });
  } else {
    way = 'rise';
    if (at === 'news' || at === 'texts') half = at;
    if (at) tab = at === 'news' || at === 'texts' ? 'chat' : at;
    all = 0;
  }
  draw(1);
  ring(s);
}
const rest = () => (hooks.paused = on && (innerWidth < 700 || onCall())); // the town stands still while the phone covers it
function close() {
  on = false;
  rest();
  stack = [];
  html = '';
  page.hidden = true;
  box.innerHTML = '';
  document.body.classList.remove('inphone');
  looker.hidden = !sight; // still out there beside a sign: the way home is back
  sound('shut');
  api.save();
  api.refresh();
}
export function shut() {
  if (!on) return;
  hangUp();
  const n = (history.state && history.state.phone) || 0;
  close();
  if (n) {
    leaving = performance.now();
    history.go(-n);
  }
}
const warm = (o) => ['calm', 'mad', 'glad'].forEach((m) => !gone.has(url(o, m)) && (new Image().src = url(o, m))); // the faces are there before they are needed
function hangUp() {
  // leaving a call without an answer is an answer too
  const v = top();
  if (!v || v.k !== 'call' || v.r) return;
  ask('ignore', 0, S(), api.now());
  sound('hang');
}
export const HANG = IC.hang;
// ---------- the one button on the home screen ----------
const fresh = () => folk().reduce((n, p) => n + (p.new || 0), 0);
export const unread = (s) => {
  if (has('unread')) return P.unread(s);
  knows = null;
  return fresh() + ((ask('jobs', null, s, api.now()) || {}).offer ? 1 : 0);
};
let ding = 0; // when the last text came in
export function button(s) {
  const c = ask('call', null, s),
    n = unread(s),
    say = c ? `${NAME[c.o]} is calling. Answer` : n ? `Phone, ${n} new` : 'Phone';
  return `<button class="btn h-btn ${c ? 'ringing' : api.now() - ding < 1900 ? 'h-ding' : ''}" data-h=open ${col(c ? c.o : 0)} aria-label="${esc(say)}">${c ? '<s></s><s></s>' : ''}<span class=h-dev><i class=h-scr>${c ? img(c.o, c.face) : IC.chat}</i></span><span class=t>Phone</span>${c ? '' : dot(n)}</button>`;
}
// ---------- the strip over the bottom buttons: somebody calls, somebody is on the way, or something happened that you should know ----------
// It leaves by itself, the handset keeps on ringing. phone.css hides it in a fight, in a window and while you place something
let rang = '',
  rings = 0,
  heard = null; // { o, text, k, at } what happened, until you have seen it
const LOUD = ['ev', 'help', 'deal', 'board', 'job', 'gain', 'break', 'cut', 'rat', 'knife']; // the last one matters most
export function news(L) {
  // what tick(), after() and hit() gave back: a text dings, and the loudest of the rest turns up in the strip
  for (const e of L || []) {
    const n = LOUD.indexOf(e.k);
    if (e.k === 'text') ding = api.now();
    else if (n >= 0 && (!heard || n >= LOUD.indexOf(heard.k))) heard = { ...e, at: 0, in: api.now() };
  }
  if (ding && api.now() - ding < 50) sound('text');
}
const STRIP = {
  call: (c) =>
    `<span class=h-rf>${img(c.o, c.face)}</span><div><b class=h-t>${esc(NAME[c.o])}</b><small>is calling<i>.</i><i>.</i><i>.</i></small></div><button class="h-key h-yes" data-h=open>${IC.call}<span class=h-t>Answer</span></button><button class=h-no data-h=ignore aria-label="Ignore the call">${IC.hang}</button>`,
  way: (w) => `<button class=h-heard data-h=coming data-o=${w.o}><span class=h-rf>${img(w.o, 'mad')}</span><div><b class=h-t>${SHORT[w.o]} is coming to attack you</b><small>${esc(w.why || '')}</small></div><time class=h-t></time></button>`,
  note: (e) => `<button class=h-heard data-h=heard><span class=h-rf>${e.o ? img(e.o, e.k === 'knife' ? 'mad' : 'calm') : IC.news}</span><p>${esc(e.text)}</p></button>`,
};
export function ring(s) {
  const now = api.now(),
    c = s && !onCall() ? ask('call', null, s) : null,
    w = s && !on && !c ? ask('wants', null, s, now) : null;
  if (heard && (on || now - (heard.at || heard.in) > (heard.at ? 9e3 : 18e4))) heard = null; // seen it, or old news
  const e = s && !on && !c && !w ? heard : null,
    q = c || w || e,
    how = c ? 'call' : w ? 'way' : 'note',
    k = !q ? '' : c ? `${c.id}|${c.at}|${on ? 1 : 0}` : w ? `way${w.o}` : e.text;
  if (c && rings++ % 4 === 0 && rings < 22) sound('ring', c.o);
  if (!s || (sight && now - sight.at > 4e3 && B.left(sight))) sight = null; // a fight, or you went somewhere else
  if (!sight) looker.hidden = true;
  if (k !== rang) {
    rang = k;
    ringer.hidden = !k;
    ringer.className = c && c.id === 'guide' ? 'call stay' : how; // somebody new has all the time in the world
    ringer.innerHTML = k ? STRIP[how](q) : '';
    if (!c) rings = 0;
    if (c) warm(c.o);
    if (c && rings === 1 && navigator.vibrate) navigator.vibrate([70, 60, 70]);
    ringer.style.setProperty('--c', hue(q ? q.o : 0));
  }
  if (e && !e.at && ringer.getClientRects().length) e.at = now; // it counts from when you can see it
  if (w) ringer.querySelector('time').textContent = clock(w.secs);
}
// ---------- the call ----------
const say = (t) => {
  // spoken words: they turn up one after the other, and a tap shows the rest at once
  const W = String(t).split(/\s+/),
    step = Math.min(0.085, 2.1 / W.length);
  return {
    h: `<p class="h-say ${t.length > 150 ? 'h-long' : ''}" aria-label="${esc(t)}">${W.map((w, i) => `<span aria-hidden=true style="animation-delay:${(0.28 + i * step).toFixed(2)}s">${esc(w)} </span>`).join('')}</p>`,
    secs: 0.3 + W.length * step,
  };
};
const id = (p, m, was) =>
  `<div class=h-id><div><h1 class=h-t>${esc(p.name)}</h1><p>${esc(p.line)}</p></div><span class=h-md>${gauge(m.v, was)}<b class="h-${m.tone}">${esc(m.t)}</b></span></div>`;
const plate = (q, i) =>
  `<button class="h-ans ${q.bad ? 'h-bad2' : ''} ${q.no ? 'h-poor' : ''}" data-h=say data-i=${i} style="--i:${i}" ${q.no ? 'aria-disabled=true' : ''}><span class=h-t>${q.no ? IC.lock : q.bad ? I.sword : ''}${esc(q.t)}</span>${q.no ? '' : odds(q.odds)}<small>${esc(q.s)}</small></button>`;
const won = (q, i) => `<div class="h-won h-${q.up > 0 ? 'plus' : q.up < 0 ? 'minus' : 'zero'}" style="--i:${i}"><i class=h-wi>${kind(q.k)}</i><p><b class=h-t>${esc(q.t)}</b>${q.w ? `<small>${esc(q.w)}</small>` : ''}</p></div>`,
  felt = (q, i) => {
    const d = Math.round(q.to) - Math.round(q.from),
      n = SHORT[q.o],
      lot = Math.abs(d) >= 12 ? 'a lot ' : '',
      say = d > 0 ? `${n} like${q.o === 7 ? '' : 's'} you ${lot}more` : `${n} like${q.o === 7 ? '' : 's'} you ${lot}less`;
    return `<div class="h-won h-felt h-${d > 0 ? 'plus' : 'minus'}" style="--i:${i};--c:${hue(q.o)}"><i class=h-wi>${img(q.o, d > 0 ? 'glad' : 'mad')}</i><p><b class=h-t>${say}</b>${bar(q.to, q.from)}<small>${q.was && q.was !== q.now ? `Now: ${esc(q.now)}` : `Still: ${esc(q.now)}`}</small></p><em class=h-t>${d > 0 ? '+' : ''}${d}</em></div>`;
  };
const trio = (F, i) =>
  // three people at once: side by side, so that it all fits
  `<div class="h-won h-trio" style="--i:${i}">${F.map((q) => {
    const d = Math.round(q.to) - Math.round(q.from);
    return `<div class="h-felt h-${d > 0 ? 'plus' : 'minus'}" style="--c:${hue(q.o)}"><i class=h-wi>${img(q.o, d > 0 ? 'glad' : 'mad')}</i><p><b class=h-t>${SHORT[q.o]} ${d > 0 ? '+' : ''}${d}</b>${bar(q.to, q.from)}<small>likes you ${d > 0 ? 'more' : 'less'}</small></p></div>`;
  }).join('')}</div>`;
function outcome(r, d) {
  // what came of your answer, one thing per line: what you got, what it cost, who likes you more or less
  const L = r.rows || [],
    F = (r.folk || []).slice(0, 3),
    [he0] = he(r.o),
    tag = r.won === undefined ? '' : `<em class="h-vd ${r.won ? 'h-plus' : 'h-minus'}">${r.asked ? `${Cap(he0)} said ${r.won ? 'yes' : 'no'}` : r.won ? 'It worked' : 'It didn’t work'}</em>`,
    A = r.fight ? [{ k: 'fight', up: -1, t: `${SHORT[r.fight.o]} attacks your base`, w: `${Cap(he(r.fight.o)[0])} is on the way. Your guns and guards fight back by themselves.` }, ...L] : L,
    rows = [...A.map(won), ...(F.length > 2 ? [trio(F, A.length)] : F.map((q, i) => felt(q, i + A.length)))];
  return `<div class=h-sum style="--d:${d.toFixed(2)}s"><h2><b>What changed</b>${tag}</h2>${rows.join('') || `<div class="h-won h-zero" style="--i:0"><p><b class=h-t>Nothing</b><small>No money, no deal, no hard feelings.</small></p></div>`}</div>`;
}
const WAY = {
  // the button for what you can go and do about it
  raid: (g) => (g.i !== undefined ? 'Go and help' : g.o ? `Attack ${SHORT[g.o]}` : 'Attack a street'),
  jobs: () => 'Read the note',
  who: (g) => `Call ${SHORT[g.o]}`,
  board: (g) => `Write one about ${SHORT[g.o]}`,
};
const can = (g) => g && (g.k !== 'raid' || !!(api.spot && api.spot(g))) && !S().tut; // is there a street like that to go to?
function callScreen(v) {
  const { c, r } = v,
    p = person(v.o),
    m = (r && r.mood) || p.mood || {},
    w = say((r || c).text || ''),
    f = r && r.fight,
    late = Math.min(w.secs, 0.9), // what it did shows before they are done talking
    nx = r && !f && can(r.next) ? r.next : null,
    go = f
      ? `<button class="h-key h-big h-war" data-h=done>${I.sword}<span class=h-t>Get ready, ${SHORT[f.o]} is coming<small>${clock(f.secs)} until ${he(f.o)[0]} gets to your base</small></span></button>`
      : c.id === 'guide' && S().tut
        ? `<button class="h-key h-big" data-h=done>${IC.call}<span class=h-t>Step outside</span></button>`
        : `<button class="h-key h-big" data-h=done>${IC.hang}<span class=h-t>Hang up</span></button>${nx ? `<button class="h-key h-big h-gold" data-h=next>${nx.k === 'raid' ? I.sword : kind(nx.k === 'jobs' ? 'job' : 'mood')}<span class=h-t>${WAY[nx.k](nx)}</span></button>` : ''}`,
    talk = r
      ? `${v.you ? `<p class=h-you><b>You</b>${esc(v.you)}</p>` : ''}${w.h}${c.id === 'guide' ? '' : outcome(r, late)}<div class="h-opts ${nx ? 'h-duo' : ''}" style="--d:${(late + 0.3).toFixed(2)}s">${go}</div>`
      : `${w.h}${c.about ? `<p class=h-about><b>In short</b>${esc(c.about)}</p>` : ''}<div class=h-opts style="--d:${w.secs.toFixed(2)}s">${c.opts.map(plate).join('')}</div>`;
  return `<div class=h-lit></div><div class=h-up><div class=h-pic>${img(v.o, (r || c).face, 'h-now')}</div><div class=h-flash></div>${id(p, m, r ? v.was : undefined)}</div><header class=h-cb><span class=h-wave style="--n:${Math.ceil(w.secs / 0.7)}"><i></i><i></i><i></i><i></i></span><b>On the line</b><time>0:00</time><button class="x h-x" data-h=shut aria-label="Hang up">X</button></header><div class=h-talk>${talk}</div>`;
}
function drawCall(v) {
  const k = `call${v.r ? 1 : 0}${v.n || 0}${v.at}`;
  if (html !== k) {
    html = k;
    page.className = `p-call ${v.r ? 'p-said' : ''} ${way ? 'p-pick' : ''}`;
    way = '';
    page.style.setProperty('--c', hue(v.o));
    box.innerHTML = callScreen(v);
  }
  if (!v.r) ask('hold', 0, S(), api.now()); // you are on the line, so it does not ring out
  const t = Math.floor((api.now() - v.at) / 1000),
    e = box.querySelector('.h-cb time');
  if (e) e.textContent = clock(t);
}
function answer(b, i) {
  // the button you chose stays, the others drop away, then they react
  const s = S(),
    v = top(),
    was = (person(v.o).mood || {}).v;
  page.classList.add('p-told', 'p-chose');
  b.classList.add('h-me');
  for (const q of box.querySelectorAll('.h-ans')) q.disabled = true;
  const r = P.answer(s, i, api.now()) || { o: v.o, face: v.c.face, text: 'Too slow. They hung up on you.', gains: [], costs: [] };
  api.save();
  if (r.short) {
    // not enough money: nothing was said yet, pick something else
    Object.assign(v, { c: { ...v.c, text: r.text, opts: (ask('call', null, s) || v.c).opts }, n: (v.n || 0) + 1 });
    page.classList.remove('p-chose');
    sound('no');
    draw();
    return;
  }
  setTimeout(() => top() === v && react(v, r, v.c.opts[i].t, was), 430);
}
function react(v, r, you, was) {
  const e = box.querySelector('.h-up'),
    tall = e ? e.offsetHeight : 0,
    old = v.c.face;
  if (v.o === 4 && r.mood && was !== undefined) r.face = r.mood.v > was + 1 ? 'glad' : r.mood.v < was - 1 ? 'mad' : 'calm'; // you have to look twice with him
  Object.assign(v, { r, you, was });
  knows = null;
  draw();
  if (tall) box.querySelector('.h-up').style.flexBasis = `${tall}px`; // the face stays where it was
  sound(r.fight || r.face === 'mad' ? 'no' : (r.costs || []).some((c) => c.k === 'rat') ? 'rat' : 'deal');
  if (r.face === old) return;
  const pic = box.querySelector('.h-pic'); // their face changes while you watch
  pic.insertAdjacentHTML('afterbegin', img(v.o, old, 'h-was'));
  page.classList.add('p-turn', `p-${r.face}`);
  pic.querySelector('.h-was').addEventListener('animationend', (q) => q.target.remove(), { once: true });
}
// ---------- the four tabs ----------
const empty = (ic, t, d, b = '') => `<div class=h-none>${ic}<b class=h-t>${t}</b><p>${d}</p>${b}</div>`,
  mood = (m) => (m && m.t ? `<em class="h-mw h-${m.tone}">${esc(m.t)}</em>` : ''),
  dot = (n) => (n ? `<i class=dot>${n > 9 ? '9+' : n}</i>` : '');
const tile = (p) =>
    `<button class="h-tile ${p.o < 4 ? '' : 'h-pal'}" data-h=who data-o=${p.o} ${col(p.o)}><span class=h-tf>${img(p.o, p.face)}</span>${dot(p.new)}<b class=h-t>${SHORT[p.o]}</b>${bar(p.mood.v)}${p.truce > 0 ? `<small class=h-good>Truce</small>` : `<small class="h-${p.mood.tone}">${esc(p.mood.t)}</small>`}</button>`,
  // one thing that goes on right now: a face or a picture, what it is, what it means, how long it takes
  goes = (q) => {
    const act = can(q.go) && !(q.go.k === 'who' && top() && top().k === 'who'),
      on = act ? `button data-h=go data-k=${q.go.k} data-o="${q.go.o ?? ''}" data-i="${q.go.i ?? ''}"` : 'div';
    return `<${on} class="h-run ${q.up < 0 ? 'h-r0' : q.up ? 'h-r1' : ''}" ${q.o ? col(q.o) : ''}><i class=h-wi>${q.o ? img(q.o, q.up < 0 ? 'mad' : 'calm') : kind(q.k)}</i><p><b class=h-t>${esc(q.t)}</b><small>${esc(q.w)}</small>${act ? `<em>${WAY[q.go.k](q.go)}</em>` : ''}</p>${q.left ? `<time class=h-left>${q.left < 600 ? clock(q.left) : left(q.left)}</time>` : ''}</${act ? 'button' : 'div'}>`;
  },
  // what came of a call, in a few words
  brief = (q) => {
    const L = [...q.rows.map((r) => [r.up, r.t]), ...q.folk.map((r) => [r.to - r.from, `${SHORT[r.o]} ${r.to > r.from ? '+' : ''}${r.to - r.from}`])];
    return `<span class=h-brief>${L.map(([v, t]) => `<span class="${v > 0 ? 'h-plus' : v < 0 ? 'h-minus' : ''}">${esc(t)}</span>`).join('') || '<span>Nothing changed</span>'}</span>`;
  };
// somebody who would like to talk, whenever you feel like it
const waits = (q) =>
  q ? `<button class="h-run h-wait" data-h=talk ${col(q.o)}><i class=h-wi>${img(q.o, 'calm')}</i><p><b class=h-t>${SHORT[q.o]} want${q.o === 7 ? '' : 's'} to talk</b><small>${esc(q.about || 'No rush.')}</small></p><span class="h-key h-yes">${IC.call}<span class=h-t>Call back</span></span></button>` : '';
// one of the three gang bosses: how you two stand and the one thing behind it
const stance = (p) =>
  `<button class="h-st h-s${p.side + 1}" data-h=who data-o=${p.o} ${col(p.o)}><span class=h-sf>${img(p.o, p.side < 0 ? 'mad' : p.face)}</span><span class=h-si><span class=h-sn><b class=h-t>${SHORT[p.o]}</b>${p.way !== undefined ? `<u>Here in <time class=h-left>${clock(p.way)}</time></u>` : p.truce > 0 ? `<u class=h-tc>Truce <time class=h-left>${p.truce < 600 ? clock(p.truce) : left(p.truce)}</time></u>` : `<em class="h-${p.mood.tone}">${esc(p.feels && p.mood.t === 'Truce' ? p.feels : p.mood.t)}</em>`}</span>${bar(p.mood.v)}<small>${esc(p.because || '')}</small></span>${dot(p.new)}</button>`;
const SIDES = [[-1, 'After you'], [0, 'Could go either way'], [1, 'With you']];
let all = 0; // show everything that goes on, not only the first few
const FIRST = 4;
const PAGE = {
  people() {
    const L = folk(),
      R = ask('running', [], S()).filter((q) => q.k !== 'fight'), // whoever is on the way says so in his own line
      C = ask('calls', [], S())[0],
      w = ask('waiting', null, S()),
      bad = L.filter((p) => p.side < 0),
      more = R.length - FIRST;
    if (w) ask('noted', 0, S());
    return {
      t: 'Who stands where',
      sub: bad.length ? `<em class=h-bad>${bad.map((p) => SHORT[p.o]).join(' and ')} ${bad.length > 1 ? 'are' : 'is'} after you</em>` : '<em class=h-good>Nobody is after you right now</em>',
      h: `${w ? `<div class=h-runs>${waits(w)}</div>` : ''}${SIDES.map(([n, t]) => [t, L.filter((p) => p.o < 4 && (p.side || 0) === n), n]).filter((q) => q[1].length).map(([t, Q, n]) => `<h3 class="h-sh h-s${n + 1}">${t}</h3><div class=h-sts>${Q.map(stance).join('')}</div>`).join('')}<h3>Your own people</h3><div class="h-tiles h-four">${L.filter((p) => p.o > 3).map(tile).join('')}</div><h3>Going on right now</h3><div class=h-runs>${
        (all ? R : R.slice(0, FIRST)).map(goes).join('') || '<div class=h-run><i class=h-wi>' + IC.mood + '</i><p><b class=h-t>Nothing right now</b><small>Deals, tricks and trouble show up here.</small></p></div>'
      }</div>${more > 0 && !all ? `<button class="h-key h-more2" data-h=all><span class=h-t>Show ${more} more</span></button>` : ''}${
        C ? `<h3>Your last call</h3><button class=h-last data-h=chat data-o=${C.o} ${col(C.o)}><i class=h-wi>${img(C.o, 'calm')}</i><span><b class=h-t>${SHORT[C.o]}<time>${ago(C.at)}</time></b><small>You said: ${esc(C.you)}</small>${brief(C)}</span></button>` : ''
      }`,
    };
  },
  chat() {
    const s = S(),
      T = folk()
        .map((p) => ({ p, L: ask('texts', [], s, p.o) }))
        .filter((q) => q.L.length)
        .sort((a, b) => (b.p.new ? 1 : 0) - (a.p.new ? 1 : 0) || b.L.at(-1).at - a.L.at(-1).at),
      N = ask('feed', [], s).filter((e) => e.k !== 'way' || api.now() - e.at < 15e4), // "you have 75 seconds" is no news an hour later
      row = ({ p, L }) =>
        `<button class="h-row h-msg ${p.new ? 'h-new' : ''}" data-h=chat data-o=${p.o} ${col(p.o)}><span class=h-pf>${img(p.o, p.face)}</span><span class=h-in><b class=h-t>${esc(p.name)}</b><small>${L.at(-1).me ? 'You: ' : ''}${esc(L.at(-1).text)}</small></span><time>${ago(L.at(-1).at)}</time>${dot(p.new)}</button>`,
      item = (e, i) =>
        `<div class="h-nw ${i ? '' : 'h-first'}" ${col(e.o)}><span class=h-pf>${e.o ? img(e.o, 'calm') : IC.news}</span><p>${esc(e.text)}<time>${ago(e.at)}</time></p></div>`,
      seg = (k, t, n) => `<button class="${half === k ? 'h-on' : ''}" data-h=half data-v=${k}>${t}${dot(n)}</button>`,
      w = ask('waiting', null, s);
    if (w) ask('noted', 0, s);
    return {
      t: 'Messages',
      h: `<div class=h-seg>${seg('texts', 'Texts', fresh())}${seg('news', 'News of the town')}</div>${
        half === 'texts'
          ? `${w ? `<div class=h-runs>${waits(w)}</div>` : ''}<div class=h-list>${T.map(row).join('') || empty(IC.chat, 'No texts yet', 'They will find your number.')}</div>`
          : `<div class=h-news>${N.slice(0, 30).map(item).join('') || empty(IC.news, 'Quiet town', 'Enjoy it. It will not last.')}</div>`
      }`,
    };
  },
  jobs() {
    const J = ask('jobs', null, S(), api.now()) || {},
      D = (J.done || []).slice(0, 3),
      old = D[0] && D[0].at > burnt ? D.shift() : null, // just finished: it burns while you watch, once
      j = old || J.now || J.offer,
      f = ask('favour', 0, S());
    return {
      t: 'Jobs',
      sub: `<span class=h-fav>${IC.favour}${f} favour${f === 1 ? '' : 's'} owed to you</span>`,
      foot: j && !old ? noteKeys(j, J.now ? 1 : 0) : '',
      h: `${j ? note(j, old ? 2 : J.now ? 1 : 0) : empty(IC.job, 'Nothing tonight', 'The Fixer calls when he has something. Or you call him.', `<button class="h-key h-yes" data-h=deals data-o=4>${IC.call}<span class=h-t>Call The Fixer</span></button>`)}${D.length ? `<h3>Burned</h3><div class=h-done>${D.map((d) => `<div>${IC.flame}<p>${esc(d.t || d)}</p><b>${price(d.pay)}</b></div>`).join('')}</div>` : ''}`,
    };
  },
  boards() {
    const L = boardsNow(),
      R = folk().filter((p) => p.o < 4),
      one = (b) =>
        `<button data-h=look data-n="${esc(b.id)}"><canvas data-b="${esc(b.id)}" width=720 height=340></canvas><small>${b.by ? `${SHORT[b.by]} put this up beside your street` : `You put this up beside ${SHORT[b.on]}'s street`}<b>See it</b></small></button>`;
    return {
      t: 'Billboards',
      h: `<p class=h-lead>Say it where the whole town can read it.</p><div class=h-three>${R.map((p) => `<button data-h=write data-o=${p.o} ${col(p.o)}>${img(p.o, p.face)}<b class=h-t>About ${SHORT[p.o]}</b></button>`).join('')}</div><h3>${L.length ? 'Standing in town' : 'Nothing is up right now'}</h3><div class=h-signs>${L.map(one).join('') || '<div class=h-bare><canvas data-b=none width=720 height=340></canvas></div>'}</div>`,
    };
  },
};
// the secret job: a typed note under a lamp
const tally = (k, n) => Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'h-on' : ''}"></i>`).join('');
// how it burns: one ragged edge, once as a mask for the paper and once as the glow on it
const RAG = (() => {
  let d = '',
    x = -12,
    n = 7;
  const y = () => 22 + ((n = (n * 16807) % 2147483647) % 1000) / 32;
  let p = [x, y()];
  while (x < 412) {
    const q = [(x += 9 + (n % 9)), y()];
    d += `${d ? '' : `M${p}`}Q${p} ${(p[0] + q[0]) / 2} ${((p[1] + q[1]) / 2).toFixed(1)}`;
    p = q;
  }
  return d;
})();
const edge = (b) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 80" preserveAspectRatio="none"><filter id="g" x="-5%" y="-100%" width="110%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>${b}</svg>`)}")`;
const BURN = { rag: edge(`<path d="${RAG}V-9H-20z"/>`), fire: edge(`<g fill="none"><path d="${RAG}" stroke="#2a0d02" stroke-width="30" filter="url(#g)"/><path d="${RAG}" stroke="#ff6a10" stroke-width="15" filter="url(#g)"/><path d="${RAG}" stroke="#ff9a2a" stroke-width="5"/><path d="${RAG}" stroke="#fff3bd" stroke-width="2"/></g>`) };
let burnt = 0, // notes up to this time are ash
  sure = false; // you tapped Walk away once
const note = (j, mine) => {
  // mine: 0 an offer, 1 you are on it, 2 done
  const known = typeof j.from === 'number' && j.from > 0,
    from = known ? person(j.from).name : typeof j.from === 'string' && j.from ? j.from : 'Nobody you know';
  return `<div class="h-job ${['', 'h-mine', 'h-over'][mine]}"><div class=h-lift><div class=h-sheet><div class=h-hold><div class=h-paper><span class=h-ph>${known ? img(j.from, 'calm') : `<img class=h-f alt="" src="${bust(-1)}">`}</span><p class=h-from><small>From</small>${esc(from)}${j.by ? `<em>It is for ${SHORT[j.by]}</em>` : ''}</p><u class=h-stamp>${['Secret', 'In progress', 'Done'][mine]}</u><h2>${esc(j.t)}</h2><p class=h-what>${esc(j.say)}</p>${mine === 1 && j.n > 1 ? `<div class=h-tally>${j.n < 9 ? tally(j.have, j.n) : ''}<small>${j.have} of ${j.n} done</small></div>` : ''}<div class=h-pay><span><small>${mine === 2 ? 'Paid' : 'Pays'}</small>${price(j.pay)}</span>${mine === 2 ? '' : `<span><small>${mine ? 'Time left' : 'Gone in'}</small>${left(j.left)}</span>`}</div></div></div></div><i class=h-fire></i></div></div>${mine < 2 && j.how ? `<p class="h-about h-how"><b>How</b>${esc(j.how)}</p>` : ''}`;
};
// its buttons, always in reach at the bottom
const noteKeys = (j, mine) =>
  `<div class=h-foot2>${mine === 2 ? '' : mine ? (sure ? '<button class="h-key h-war" data-h=drop><span class=h-t>Sure? They will not like it</span></button>' : `<button class="h-key" data-h=sure>Walk away</button>${can(j.go) ? `<button class="h-key h-gold" data-h=go data-k=${j.go.k} data-o="${j.go.o ?? ''}" data-i="${j.go.i ?? ''}"><span class=h-t>${j.go.k === 'raid' && j.go.i !== undefined ? (j.go.o ? `Attack ${SHORT[j.go.o]}` : 'Go there') : WAY[j.go.k](j.go)}</span></button>` : ''}`) : `<button class="h-key" data-h=drop>Burn it</button><button class="h-key h-gold" data-h=take><span class=h-t>Take the job</span></button>`}</div>`;
// ---------- one person ----------
let openDeal = '',
  about = 0, // who the deal is about
  lineN = 0; // which line goes on the sign
const FEW = 4; // lines to pick from at a time
const DEAL = Object.fromEntries(
  Object.entries({
    truce: 'truce longer end',
    ally: 'gang hire help',
    cash: 'shake loan payback due bribe',
    sh: 'prot hide ready',
    no: 'stop stay',
    map: 'buy sell',
    oil: 'oilout oilin',
    gift: 'gift lunch',
    heart: 'sorry',
    mood: 'ask',
    chat: 'hear fake',
    rat: 'lie',
    job: 'job',
    eye: 'info scout whodid',
    dark: 'dark',
    cold: 'heat snow',
    flame: 'pin',
    sword: 'head',
    spray: 'clean',
    people: 'check',
  }).flatMap(([ic, L]) => L.split(' ').map((d) => [d, IC[ic] || I[ic]])),
);
// a long list falls into short ones
const PARTS = [
  ['Between you two', 'due payback ask stay stop end'],
  ['Work', 'job'],
  ['Make nice', 'truce longer sorry gift lunch'],
  ['For your next raid', 'gang hire help scout info dark snow heat bribe fake hear'],
  ['Money and streets', 'shake prot buy sell loan oilout oilin'],
  ['Stir things up', 'lie pin head whodid'],
  ['Look after yourself', 'clean check hide ready'],
  ['Something else', ''],
].map(([t, L]) => [t, L.split(' ')]);
const inParts = (L) =>
  PARTS.map(([t, K], n) => [t, L.filter((d) => (K.includes(d.id) || (n === PARTS.length - 1 && !PARTS.some((q) => q[1].includes(d.id)))))]).filter((q) => q[1].length);
const dealIcon = (d) => DEAL[d.id] || KIND[d.k] || IC.mood;
const dealRow = (d, p) => {
  const isOpen = openDeal === d.id && !d.no,
    A = (d.pick || []).map((q) => (typeof q === 'object' ? q : { o: q })),
    face = (q) => `<button class="${about === q.o ? 'h-on' : ''}" data-h=pick data-o=${q.o} ${col(q.o)}>${img(q.o, 'calm')}<b class=h-t>${SHORT[q.o]}</b></button>`;
  return `<div class="h-deal ${d.no ? 'h-nope' : ''} ${isOpen ? 'h-on' : ''}"><button data-h=deal data-id="${esc(d.id)}" ${d.no ? 'aria-disabled=true' : ''}><i class=h-med>${d.no ? IC.lock : dealIcon(d)}</i><span><b class=h-t>${esc(d.name)}</b><small>${esc(d.say)}</small>${d.no ? `<em class=h-why>${esc(d.no)}</em>` : `<em class=h-bot>${odds(d.odds)}${price(d.cost) || '<span class=h-pr>Free</span>'}</em>`}</span></button>${isOpen ? `<div class=h-do>${A.length ? `<p>Who?</p><div class=h-pick>${A.map(face).join('')}</div>` : ''}<button class="h-key h-big h-yes" data-h=ask data-id="${esc(d.id)}" ${A.length && !about ? 'disabled' : ''}>${IC.call}<span class=h-t>${esc(typeof d.act === 'string' && d.act ? d.act : `Ask ${he(p.o)[1]}`)}</span></button></div>` : ''}</div>`;
};
const withCalls = (T, C) => {
  // the texts, and after every call what came of it
  const L = [...T];
  for (const q of C) {
    if (!L.some((m) => m.me && Math.abs(m.at - q.at) < 2500)) L.push({ me: 1, text: q.you, at: q.at + 1000 });
    L.push({ me: 2, call: q, at: q.at + 2500 });
  }
  return L.sort((a, b) => a.at - b.at);
};
const DEEP = {
  who({ o }) {
    const p = person(o),
      D = p.deals || ask('deals', [], S(), o, api.now()),
      here = o > 4, // your own people can only do a few things: those are on their page
      W = (p.with || []).slice(0, 3),
      G = ask('running', [], S()).filter((q) => q.o === o),
      [who] = he(o);
    return {
      t: esc(p.name), // you see these two once the face has scrolled away
      sub: mood(p.mood),
      o,
      h: `<div class=h-hero><div class=h-pic>${img(o, p.face, 'h-now')}</div>${id(p, p.mood)}</div><div class=h-tags>${(p.tags || []).filter((q) => /favour|Also works|billboard|a job for you/.test(q)).map((q) => `<span class="h-tag h-dim">${esc(q)}</span>`).join('')}</div>${p.means ? `<p class=h-about>${esc(p.means)}</p>` : ''}${G.length ? `<h3>Going on right now</h3><div class=h-runs>${G.map(goes).join('')}</div>` : ''}${here && D.length ? `<h3>What ${who} can do for you</h3><div class=h-deals>${D.map((d) => dealRow(d, p)).join('')}</div>` : ''}${p.why && p.why.length ? `<h3>What ${who} ${who === 'they' ? 'remember' : 'remembers'}</h3><ul class=h-mem>${p.why.slice(0, 3).map((w) => `<li>${esc(w.t || w)}</li>`).join('')}</ul>` : o < 4 ? `<h3>What ${who} remembers</h3><p class=h-lead>Nothing yet. That will change.</p>` : ''}${W.length ? `<h3>${Cap(who)} and the others</h3><div class=h-web>${W.map((w) => `<div ${col(w.o)}>${img(w.o, 'calm')}<p><b class=h-t>${SHORT[w.o]}</b><span class="h-${w.tone || 'flat'}">${esc(w.t)}</span></p></div>`).join('')}</div>` : ''}`,
      foot: `<button class="h-key" data-h=chat data-o=${o}>${IC.chat}<span class=h-t>Texts</span>${dot(p.new)}</button>${o < 4 ? `<button class="h-key" data-h=write data-o=${o}>${IC.spray}<span class=h-t>Billboard</span></button>` : ''}${here ? '' : `<button class="h-key h-yes" data-h=deals data-o=${o} ${D.length ? '' : 'disabled'}>${IC.call}<span class=h-t>Call</span></button>`}`,
    };
  },
  deals({ o }) {
    const p = person(o),
      L = ask('deals', [], S(), o, api.now()),
      f = ask('favour', 0, S()),
      favour = L.some((d) => d.cost && d.cost.favour) ? `<span class=h-fav>${IC.favour}${f} favour${f === 1 ? '' : 's'}</span>` : '';
    return {
      t: `Call ${SHORT[o]}`,
      sub: mood(p.mood),
      o,
      h: `<div class=h-ask>${img(o, p.face)}<p class=h-t>What do you want from ${he(o)[1]}?${favour}</p></div>${
        L.length > 5
          ? inParts(L)
              .map(([t, D]) => `<h3>${t}</h3><div class=h-deals>${D.map((d) => dealRow(d, p)).join('')}</div>`)
              .join('')
          : `<div class=h-deals>${L.map((d) => dealRow(d, p)).join('') || empty(IC.call, 'Nothing to talk about', 'Try again later.')}</div>`
      }`,
    };
  },
  chat({ o }) {
    const p = person(o),
      L = withCalls(ask('texts', [], S(), o), ask('calls', [], S()).filter((q) => q.o === o)).slice(-16),
      gap = (m, i) => !i || m.at - L[i - 1].at > 36e5,
      when = (m) => (ago(m.at) === 'now' ? 'just now' : `${ago(m.at)} ago`);
    return {
      t: esc(p.name),
      sub: mood(p.mood),
      o,
      h: `<div class=h-chat><div class=h-card>${img(o, p.face)}<small>${esc(p.line)}</small></div>${L.map((m, i) => `${gap(m, i) ? `<time>${when(m)}</time>` : ''}${m.call ? `<div class=h-came><b>${o < 5 ? 'What came of the call' : 'What came of it'}</b>${brief(m.call)}</div>` : `<p class="${m.me ? 'h-me2' : ''} ${!gap(m, i) && L[i - 1].me === m.me ? 'h-more' : ''}">${esc(m.text)}</p>`}`).join('') || '<time>No texts yet</time>'}</div>`,
      foot: `<button class="h-key" data-h=who data-o=${o}>${img(o, p.face)}<span class=h-t>About ${he(o)[1]}</span></button><button class="h-key h-yes" data-h=${o > 4 ? 'who' : 'deals'} data-o=${o}>${IC.call}<span class=h-t>Call</span></button>`,
    };
  },
  write(v) {
    const { o } = v,
      L = (v.L ||= linesFor(o)),
      n = Math.floor(lineN / FEW) * FEW,
      row = (l, i) => `<button class="${n + i === lineN ? 'h-on' : ''}" data-h=line data-i=${n + i}>${esc(l)}</button>`;
    return {
      t: `About ${SHORT[o]}`,
      o,
      h: `<canvas class=h-sign data-b=new width=840 height=396></canvas><div class=h-pen><p class=h-lead>Pick what it says.</p>${L.length > FEW ? `<button data-h=more>${IC.more}Others</button>` : ''}</div><div class=h-lines>${L.slice(n, n + FEW).map(row).join('')}</div>`,
      foot: `<button class="h-key h-big h-gold" data-h=put>${IC.spray}<span class=h-t>Put it up beside ${he(o)[2]} street</span></button>`,
    };
  },
};
// ---------- drawing ----------
const TABS = [
  ['people', 'People', IC.people], // everybody, and what goes on
  ['chat', 'Messages', IC.chat],
  ['jobs', 'Jobs', IC.job],
  ['boards', 'Billboards', IC.board],
];
const header = (q, v) =>
  `<header class=h-top>${v ? `<button class=h-back data-h=back aria-label="Back">${IC.back}</button>` : `<i class=h-ic>${TABS.find((n) => n[0] === tab)[2]}</i>`}<div>${q.t ? `<h1 class=h-t>${q.t}</h1>` : ''}${q.sub ? `<small>${q.sub}</small>` : ''}</div><button class="x h-x" data-h=shut aria-label="Close the phone">X</button></header>`;
const nav = () => {
  const J = ask('jobs', null, S(), api.now()) || {},
    n = { chat: fresh(), jobs: J.offer ? 1 : 0 };
  return `<nav class=h-nav>${TABS.map(([k, t, ic]) => `<button class="${k === tab ? 'h-on' : ''}" data-h=tab data-v=${k}>${ic}<span>${t}</span>${dot(n[k])}</button>`).join('')}</nav>`;
};
export function draw(now) {
  // called once a second too: it only touches the page when something on it changed
  if (!on) return;
  knows = null;
  rest();
  const v = top();
  if (v && v.k === 'call') {
    drawCall(v);
    return;
  }
  if (box.querySelector('.h-burning')) return; // let it burn first
  const s = S(),
    q = v ? DEEP[v.k](v) : PAGE[tab](),
    bare = (t) => t.replace(/<time class=h-left>[^<]*<\/time>/g, ''),
    key = v ? v.k + v.o : tab,
    h = `${header(q, v)}<div class=h-scr2>${q.h}</div>${q.foot ? `<footer class=h-foot>${q.foot}</footer>` : ''}${v ? '' : nav()}`;
  if (!now && bare(h) === bare(html)) {
    // only the clocks went on: those change by themselves, the rest stays where it is
    if (h !== html) {
      const T = [...h.matchAll(/<time class=h-left>([^<]*)</g)];
      box.querySelectorAll('.h-left').forEach((e, i) => T[i] && (e.textContent = T[i][1]));
      html = h;
    }
    return;
  }
  const old = box.querySelector('.h-scr2');
  if (old && page.dataset.key) spot[page.dataset.key] = old.scrollTop;
  html = h;
  page.className = `p-dev p-${v ? `deep p-${v.k}` : tab} ${way ? `p-go p-${way}` : ''}`;
  page.style.setProperty('--c', hue(q.o ?? 0));
  page.dataset.key = key;
  box.innerHTML = h;
  const z = box.querySelector('.h-scr2');
  z.scrollTop = v && v.k === 'chat' ? 1e6 : way === 'in' ? 0 : spot[key] || 0;
  low({ target: z });
  way = '';
  if (v && v.k === 'chat' && person(v.o).new) {
    ask('read', 0, s, v.o);
    api.save();
  }
  const e = !v && tab === 'jobs' && box.querySelector('.h-job.h-over');
  if (e && !e.dataset.lit) {
    e.dataset.lit = 1;
    setTimeout(() => e.isConnected && burn(() => ((burnt = api.now()), (way = 'rise'), draw(1))), 1700);
  }
  for (const c of box.querySelectorAll('canvas[data-b]')) {
    const k = c.dataset.b,
      b = k === 'new' ? { by: 0, on: v.o, text: v.L[lineN] || '' } : k === 'none' ? null : boardsNow().find((w) => String(w.id) === k);
    B.paint(c, b);
  }
}
// ---------- a billboard in the town ----------
let sight = null; // the one you are looking at: { x, y, at }
const weight = (g) => ['favour', 'sword', 'rat', 'cash'].indexOf(g.k) + 1 || 9; // what matters most about a sign
const see = (b, r) => {
  // go and look at it, with what they think of it, a way home and a way to answer
  const at = (B.show(boardsNow()), B.near(b.i, b));
  if (!at) return;
  api.flyTo(at);
  sight = { ...at, at: api.now() };
  const o = b.by || b.on,
    L = r ? [...r.gains.map((g) => [g, 'plus']), ...r.costs.map((g) => [g, 'minus'])].sort((p, q) => weight(p[0]) - weight(q[0])).slice(0, 2) : [],
    say = r
      ? `<p class=h-r>${esc(r.text)}</p>`
      : `<p class=h-t>${b.by ? `${SHORT[b.by]} put this up` : 'You put this up'}<small>${b.by ? 'The whole town sees it.' : b.out ? `${SHORT[o]} has answered it.` : `${SHORT[o]} drives past it every day.`}</small></p>`,
    key = (h, t, c = '') => `<button class="h-key ${c}" data-h=${h} data-o=${o}><span class=h-t>${t}</span></button>`;
  looker.style.setProperty('--c', hue(o));
  looker.innerHTML = `<span class=h-rf>${img(o, r ? r.face : b.by ? 'glad' : 'mad')}</span>${say}<div class=h-two>${L.map(([g, c]) => `<span class="h-chip h-${c}">${kind(g.k)}${esc(g.t)}</span>`).join('')}${b.by ? key('reply', 'Answer', 'h-gold') : ''}${key('home', 'Home')}</div>`;
  looker.className = r ? 'h-tall' : '';
  looker.hidden = false;
};
export function tapMap(px, py) {
  // a tap on a board in the town. true = it was one
  const b = B.tap(px, py);
  if (b) see(b);
  return !!b;
}
// ---------- taps ----------
const burn = (then) => {
  // the note goes up in flames from the bottom, then whatever comes next
  const e = box.querySelector('.h-job');
  if (!e) return then();
  e.classList.add('h-burning');
  e.insertAdjacentHTML('beforeend', `<div class=h-ember>${Array.from({ length: 12 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--i:${i}"></i>`).join('')}</div>`);
  sound('shut');
  setTimeout(() => {
    e.classList.remove('h-burning');
    then();
  }, 1150);
};
const lead = (g) => {
  // go and do something about it: a street to attack, a note to read, somebody to call
  const q = g.k === 'raid' && api.spot(g);
  if (g.k === 'who') return deeper({ k: 'who', o: g.o });
  if (g.k === 'board') return (lineN = 0), deeper({ k: 'write', o: g.o });
  if (g.k === 'jobs') {
    tab = 'jobs';
    if (!stack.length) return draw(1);
    if (base) {
      // back to the list under it, which is the jobs now
      backAt = performance.now();
      return history.go(-stack.length);
    }
  }
  shut();
  if (q) setTimeout(() => api.fight(q), 60);
  else if (g.k === 'jobs') open('jobs');
};
const TAP = {
  open: () => open(),
  coming: (b) => open({ o: +b.dataset.o }),
  talk(b, s) {
    // you call them back
    if (ask('pickup', false, s, api.now())) {
      api.save();
      return open('call');
    }
    api.save();
    api.toast('Never mind, it sorted itself out.');
    draw(1);
  },
  heard() {
    const e = heard || {},
      b = e.k === 'board' && boardsNow().find((q) => q.by === e.o && !q.on);
    heard = null;
    ring(S());
    if (b) see(b);
    else open(e.k === 'job' ? 'jobs' : e.k === 'deal' && e.o ? { o: e.o } : 'news');
  },
  home() {
    sight = null;
    looker.hidden = true;
    api.home();
  },
  reply(b) {
    lineN = 0;
    open({ o: +b.dataset.o });
    deeper({ k: 'write', o: +b.dataset.o });
  },
  ignore(b, s) {
    ask('ignore', 0, s, api.now());
    sound('hang');
    api.save();
    ring(s);
    api.refresh();
  },
  shut: () => shut(),
  back: () => up(),
  tab(b) {
    tab = b.dataset.v;
    sure = false;
    way = 'rise';
    draw(1);
  },
  half(b) {
    half = b.dataset.v;
    way = 'rise';
    draw(1);
  },
  who(b) {
    const o = +b.dataset.o,
      under = stack[stack.length - 2];
    openDeal = '';
    about = 0;
    if (under && under.k === 'who' && under.o === o) up();
    else deeper({ k: 'who', o });
  },
  chat(b) {
    const o = +b.dataset.o,
      under = stack[stack.length - 2];
    if (under && under.k === 'chat' && under.o === o) up();
    else deeper({ k: 'chat', o });
  },
  deals(b) {
    openDeal = '';
    about = 0;
    deeper({ k: 'deals', o: +b.dataset.o });
  },
  write(b) {
    lineN = 0;
    deeper({ k: 'write', o: +b.dataset.o });
  },
  deal(b) {
    openDeal = openDeal === b.dataset.id ? '' : b.dataset.id;
    about = 0;
    draw();
    const e = box.querySelector('.h-deal.h-on');
    if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  pick(b) {
    about = +b.dataset.o;
    draw();
  },
  line(b) {
    lineN = +b.dataset.i;
    draw();
  },
  more() {
    const n = (Math.floor(lineN / FEW) + 1) * FEW;
    lineN = n < top().L.length ? n : 0;
    draw();
  },
  say: (b) => answer(b, +b.dataset.i),
  ask(b, s) {
    const { o } = top(),
      p = person(o),
      d = ask('deals', [], s, o, api.now()).find((q) => q.id === b.dataset.id),
      was = p.mood.v,
      v = { k: 'call', o, c: { face: p.face, opts: [] }, at: api.now() },
      r = P.propose(s, o, d.id, about || undefined, api.now());
    api.save();
    way = 'pick';
    openDeal = '';
    if (top().k === 'deals') stack[stack.length - 1] = v;
    else {
      stack.push(v); // asked on their own page: that is where you come back to
      history.pushState({ phone: stack.length + base }, '');
    }
    warm(o);
    react(v, r || { o, face: p.face, text: 'The line went dead.', gains: [], costs: [] }, d.name + (about ? `: ${SHORT[about]}` : ''), was);
  },
  all() {
    all = 1;
    draw(1);
  },
  next() {
    const r = top() && top().r;
    if (r && r.next) lead(r.next);
  },
  go: (b) => lead({ k: b.dataset.k, ...(b.dataset.o === '' ? {} : { o: +b.dataset.o }), ...(b.dataset.i === '' ? {} : { i: +b.dataset.i }) }),
  done() {
    const r = top() && top().r;
    if ((r && r.fight) || stack.length < 2) shut();
    else up();
  },
  take(b, s) {
    P.take(s, api.now());
    api.save();
    sound('deal');
    sure = false;
    way = 'stamp';
    draw(1);
  },
  sure() {
    sure = true;
    draw();
  },
  drop(b, s) {
    sure = false;
    for (const q of box.querySelectorAll('.h-foot2 button')) q.disabled = true;
    burn(() => {
      P.drop(s, api.now());
      api.save();
      way = 'rise';
      draw(1);
    });
  },
  put(b, s) {
    const { o, L } = top(),
      r = P.roast(s, o, L[lineN], api.now()),
      n = boardsNow().find((q) => q.on === o && !q.by);
    api.save();
    shut();
    sound('build');
    if (n) see(n, r);
  },
  look(b) {
    const n = boardsNow().find((q) => String(q.id) === b.dataset.n);
    shut();
    if (n) see(n);
  },
};
function click(e) {
  const b = e.target.closest && e.target.closest('[data-h]');
  if (!b) {
    if (onCall()) page.classList.add('p-told'); // a tap anywhere: the rest of the words at once
    else if (on && e.target === page) shut(); // beside the phone, on a computer
    return;
  }
  const f = TAP[b.dataset.h];
  if (!f || b.disabled || b.getAttribute('aria-disabled')) return;
  if (!['open', 'talk', 'coming', 'heard', 'ignore', 'shut', 'say', 'ask', 'take', 'drop', 'put'].includes(b.dataset.h)) sound('tap');
  knows = null;
  f(b, S());
}
window.phone = { open, shut, isOn }; // for the checks

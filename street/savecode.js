// Your game as a code: to keep in your notes, or to take to another phone. And a way back after "Start over" or the wrong code.
// OURS: Clash keeps your village on its own servers. This game has none, so the only copy is the one on your phone, and this makes you a second one.
import { I } from './icons.js';
import { BOOK, TOWNS } from './towns.js';
const TAG = 'PCW1.',
  UNDO = 'pcw-undo',
  MOST = 4e6, // letters. A real game is a few thousand
  here = () => (Math.min(innerWidth, innerHeight) < 600 ? 'phone' : 'computer');
// everything that is you: the base in every town, your real game while you test, where you live in a city, the town you are in, and your buddies
const keys = () => ['pcw-town', BOOK, ...Object.entries(TOWNS).flatMap(([k, t]) => [t.save, `${t.save}.real`, `pcw-${k}.at`])];
const all = () => Object.fromEntries(keys().map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null));
// words only: nothing in a code can turn into a piece of the page, whoever sent it to you
const words = (v) => {
  if (typeof v === 'string') return v.replace(/[<>"=`]/g, '');
  if (!v || typeof v !== 'object') return v;
  return Array.isArray(v) ? v.map(words) : Object.fromEntries(Object.entries(v).map(([n, w]) => [words(n), words(w)]));
};
const plain = (t) => {
  let v;
  try {
    v = JSON.parse(t);
  } catch {
    return words(t); // the name of a town
  }
  return JSON.stringify(words(v));
};
const towns = (k) =>
  // the bases in it, for you to read before anything changes
  Object.values(TOWNS).flatMap((t) => {
    try {
      const s = JSON.parse(k[t.save]),
        h = s.b.find((b) => b.k === 'hq');
      return s.v === 1 && s.crew && s.home >= 0 && h ? [{ name: t.name, l: Math.max(1, h.l | 0), n: s.took.length + 1 }] : [];
    } catch {
      return [];
    }
  });
const when = (t) => new Date(t).toLocaleString('en-CA', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(/\b([ap])\.m\./, (_, q) => `${q.toUpperCase()}M`);
let G, // game.js
  code = '',
  got = null;
export const init = (g) => {
  G = { ...g, card: (h, body) => g.card(h, body, 'sv') };
  // ask the browser not to throw the game away when the phone runs low on space. Nobody gets a question for it, and where one would pop up (Firefox) we leave it
  if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {});
};
export const any = () => {
  try {
    return towns(all()).length > 0;
  } catch {
    return false;
  }
};

// ---------- the code: everything above, squeezed and written in letters ----------
async function through(what, how) {
  const r = new Blob([what]).stream().pipeThrough(how).getReader(),
    L = [];
  for (let n = 0; ; ) {
    const { done, value } = await r.read();
    if (done) return new Blob(L);
    L.push(value);
    if ((n += value.length) > MOST) {
      r.cancel();
      throw new Error('far too big for a save');
    }
  }
}
export async function pack(k = all(), at = Date.now()) {
  const z = new Uint8Array(await (await through(JSON.stringify({ v: 1, at, k }), new CompressionStream('gzip'))).arrayBuffer());
  let t = '';
  for (const c of z) t += String.fromCharCode(c);
  return TAG + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpack(text) {
  // what is in a code, or null when it is cut off, mixed up or not one of ours
  try {
    const t = text.replace(/\s+/g, ''),
      i = t.indexOf(TAG),
      b = atob(
        t
          .slice(i + TAG.length)
          .match(/^[\w-]*/)[0]
          .replace(/-/g, '+')
          .replace(/_/g, '/'),
      );
    if (i < 0) return null;
    const q = JSON.parse(await (await through(Uint8Array.from(b, (c) => c.charCodeAt(0)), new DecompressionStream('gzip'))).text()),
      k = {};
    if (q.v !== 1 || !q.k) return null;
    for (const n of keys()) if (typeof q.k[n] === 'string') k[n] = plain(q.k[n]);
    const T = towns(k);
    return T.length ? { at: +q.at || 0, k, T } : null;
  } catch {
    return null;
  }
}

// ---------- changing games ----------
export function mark() {
  // this is the game you can go back to
  try {
    if (any()) localStorage.setItem(UNDO, JSON.stringify({ at: Date.now(), k: all() }));
  } catch {
    /* no room, or a private window */
  }
}
const last = () => {
  try {
    const q = JSON.parse(localStorage.getItem(UNDO)),
      T = q ? towns(q.k) : [];
    return T.length ? { ...q, T } : null;
  } catch {
    return null;
  }
};
export const offer = () => {
  // on the very first screen: right after "Start over" a way back, and for somebody new on this phone a way in
  const u = last();
  return u && Date.now() - u.at < 36e5 ? ['sv-undo', 'Bring back my old game'] : any() ? null : ['sv-load', 'I have a save code'];
};
function put(k) {
  for (const n of keys())
    if (k[n] === undefined) localStorage.removeItem(n);
    else localStorage.setItem(n, k[n]);
}
function swap(k) {
  const was = all();
  G.stop(true); // nothing writes the old game over the new one any more
  try {
    if (any()) mark();
    else localStorage.removeItem(UNDO);
    put(k);
  } catch {
    put(was);
    G.stop(false);
    return G.toast(`There is no room for it on this ${here()}.`);
  }
  location.reload();
}

// ---------- the screens ----------
const list = (T) => `<ul class=awl>${T.map((t) => `<li>${I.home}<span><b>${t.name}</b><br>House level ${t.l}, ${t.n} street${t.n > 1 ? 's' : ''} held</span></li>`).join('')}</ul>`;
async function open() {
  const u = last();
  code = '';
  G.card(
    'My save',
    `<p>The game saves by itself on this ${here()}. A save code is a copy of it, with your base in every town. Keep it in your notes, or paste it into the game on another phone.</p><button class="go big" data-a=sv-copy>Copy my save code</button><button class=go data-a=sv-load>Load a save code</button>${
      u ? `<button class="go grey" data-a=sv-undo>Bring back the game from before<small>${u.T[0].name}, house level ${u.T[0].l}, ${when(u.at)}</small></button>` : ''
    }<button class="go grey" data-a=reset>Start over</button>`,
  );
  G.save();
  code = await pack().catch(() => ''); // ready before you tap: a phone only lets a page copy something right away
}
function copy() {
  const by = () => {
    G.card('My save code', `<p>Hold your finger on it, copy all of it, and keep it in your notes.</p><textarea class=blink readonly rows=7>${code}</textarea><button class="go big" data-a=sv-open>Done</button>`);
    const e = document.querySelector('.blink');
    e.focus();
    e.select();
  };
  if (!code) return G.toast('One moment, then tap it again.');
  try {
    navigator.clipboard.writeText(code).then(() => G.toast('Copied. Now paste it in your notes.'), by);
  } catch {
    by();
  }
}
const ask = () =>
  G.card(
    'Load a save code',
    `<p>Paste the whole code here. You see what is in it before anything changes.</p><textarea class="blink svt" rows=5 placeholder="PCW1." autocapitalize=off autocomplete=off autocorrect=off spellcheck=false aria-label="Save code"></textarea><button class="go big" data-a=sv-read>Look inside</button><button class="go grey" data-a=${any() ? 'sv-open' : 'close'}>Back</button>`,
  );
async function read() {
  const e = document.querySelector('.svt');
  got = e && (await unpack(e.value));
  if (!got) return G.toast('That code does not work. Copy all of it and try again.');
  G.card(
    'In this save',
    `<p>Saved ${when(got.at)}.</p>${list(got.T)}<p>${any() ? `It takes the place of the game on this ${here()}. The game you have now is kept, so you can go back to it.` : 'Everything is right where you left it.'}</p><button class="go big" data-a=sv-use>Use this save</button><button class="go grey" data-a=sv-load>Not now</button>`,
  );
}
export function click(a) {
  if (a === 'sv-open') open();
  else if (a === 'sv-copy') copy();
  else if (a === 'sv-load') ask();
  else if (a === 'sv-read') read();
  else if (a === 'sv-use') got && swap(got.k);
  else if (a === 'sv-undo') {
    const u = last();
    if (u) swap(u.k);
  }
}

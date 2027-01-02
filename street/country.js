// The countryside, seen from the page (country.js): asks country-core.js for the files a city would have, in a thread of its own where there is one.
import { TOWN } from './towns.js';
const C = TOWN.city,
  W = { i0: C.i0, j0: C.j0, n: C.nx, dir: new URL(TOWN.dir, location.href).href },
  wait = new Map();
let n = 0,
  man = null,
  own = null;
const self = () => (own ||= import('./country-core.js').then((m) => (m.job({ open: W }), m.job)));
const send = (q) => {
  if (!man) return self().then((job) => job(q));
  return new Promise((ok, no) => {
    wait.set(++n, { ok, no, q });
    man.postMessage({ ...q, n });
  });
};
try {
  if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.convertToBlob) {
    man = new Worker(new URL('./country-thread.js', import.meta.url), { type: 'module' });
    man.onmessage = ({ data: m }) => {
      const w = wait.get(m.n);
      wait.delete(m.n);
      if (w) m.bad ? w.no(new Error(m.bad)) : w.ok(m.o);
    };
    man.onerror = () => {
      // no thread here after all: the same work on the page
      man = null;
      for (const [k, w] of wait) (wait.delete(k), w.q.open ? w.ok(null) : send(w.q).then(w.ok, w.no));
    };
    send({ open: W }).catch((e) => console.warn('country', e));
  }
} catch {
  man = null;
}
export const grab = (f) => send({ f }).then((b) => new Response(b));
export const view = (I, J) => send({ v: [I, J] });
export const who = () => send({ f: 'who' }); // what it is called round here
export const there = (X, Y) => fetch(`${W.dir}b/${Math.floor(X / 16384) + 136}_${Math.floor(Y / 16384)}.bin`).then((r) => r.ok, () => false); // is that part of the country on the map, and in reach?

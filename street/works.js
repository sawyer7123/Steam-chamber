// The works: a few threads next to the page that draw houses and bases, so the map itself never has to wait for them. The most urgent order goes first,
// and what is no longer needed is never started.
import { id } from './towns.js';
const line = [], // orders that wait
  out = new Map(), // orders in hand
  men = [];
let n = 0,
  page = null, // no threads in this browser: the same work on the page, a piece at a time
  first = null; // what every thread has to know before it starts
function hire() {
  if (men.length || page) return;
  const many = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2));
  try {
    for (let i = 0; i < many; i++) {
      const w = new Worker(new URL('./works-thread.js', import.meta.url), { type: 'module', name: id }),
        m = { w, busy: 0 };
      w.onmessage = ({ data: q }) => done(m, q);
      w.onerror = (e) => {
        e.preventDefault?.();
        fail();
      };
      if (first) w.postMessage({ n: 0, kind: 'place', q: first });
      men.push(m);
    }
  } catch {
    fail();
  }
}
function fail() {
  // no threads here after all
  if (page) return;
  page = import('./works-core.js').then((m) => (first && m.jobs.place(first), m));
  for (const m of men) m.w.terminate();
  men.length = 0;
  for (const q of out.values()) line.push(q);
  out.clear();
  pump();
}
function done(m, q) {
  if (!q.n) return;
  m.busy--;
  const o = out.get(q.n);
  out.delete(q.n);
  pump();
  if (o) q.bad ? o.no(new Error(q.bad)) : o.ok(q.o);
}
setTimeout(hire, 0); // they get ready while the town is still on its way
let slow = false;
function pump() {
  if (!line.length) return;
  if (page) {
    if (slow) return;
    slow = true;
    setTimeout(async () => {
      const m = await page,
        q = next();
      slow = false;
      if (q)
        try {
          q.ok((await m.run(q.kind, q.make()))[0]);
        } catch (e) {
          q.no(e);
        }
      pump();
    }, 12);
    return;
  }
  for (const m of men) {
    while (m.busy < 1 && line.length) {
      const q = next();
      if (!q) return;
      m.busy++;
      out.set(q.n, q);
      m.w.postMessage({ n: q.n, kind: q.kind, q: q.make() });
    }
  }
}
function next() {
  let b = -1,
    bp = 1e12;
  for (let i = line.length - 1; i >= 0; i--) {
    const p = line[i].pri();
    if (p === null) line.splice(i, 1)[0].no(null), b > i && b--; // not wanted any more
    else if (p < bp) {
      bp = p;
      b = i;
    }
  }
  return b < 0 ? null : line.splice(b, 1)[0];
}
// kind: a job in works-core.js. make(): what it needs, asked for when it starts. pri(): how urgent, lowest first; null = forget it (then the promise fails with null)
export const order = (kind, make, pri = () => 0) =>
  new Promise((ok, no) => {
    hire();
    line.push({ n: ++n, kind, make, pri, ok, no });
    queueMicrotask(pump);
  });
export function place(q) {
  // house ages, shops and where this map lies (works-core.js, place). Call it before the first order that needs it
  first = { ...first, ...q };
  for (const m of men) m.w.postMessage({ n: 0, kind: 'place', q });
  if (page) page.then((m) => m.jobs.place(q));
}
export const busy = () => line.length + out.size;

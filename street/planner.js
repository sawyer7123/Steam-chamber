// Asks the thread next to the page to work a street out (planner-thread.js): its lots, what a gang has there and its walls. It gets the part of the town it
// needs with the question, once. Without threads in this browser the page does it itself (foes.js), a street at a time.
import * as F from './foes.js';
import * as P from './plots.js';
import { parts } from './streets.js';
import { id } from './towns.js';
let w = null,
  n = 0;
export let off = false; // no such thread here
const wait = new Map(), // number of the question -> what to do with the answer
  asked = new Map(), // street and level -> the promise
  sent = { land: new Map(), road: new Map() }; // what the thread already knows
function hire() {
  if (w || off) return;
  try {
    w = new Worker(new URL('./planner-thread.js', import.meta.url), { type: 'module', name: id });
    w.onmessage = ({ data: m }) => {
      const f = wait.get(m.n);
      wait.delete(m.n);
      if (m.bad) console.warn('planner', m.bad);
      f && f(m.bad ? null : m.o);
    };
    w.onerror = (e) => {
      e.preventDefault?.();
      quit();
    };
  } catch {
    quit();
  }
}
setTimeout(hire, 0); // it gets ready while the town is still on its way
function quit() {
  off = true;
  if (w) w.terminate();
  w = null;
  for (const f of wait.values()) f(null);
  wait.clear();
}
function town(ring) {
  // the houses and streets round this block that the thread has not seen yet, and what it can forget
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; // prettier-ignore
  for (const [x, z] of ring) ((x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, -z)), (y1 = Math.max(y1, -z)));
  const land = [],
    road = [],
    drop = [];
  for (const c of P.here.chunks.values())
    if (c.many && c.x > x0 - 460 && c.x < x1 + 460 && c.y > y0 - 460 && c.y < y1 + 460) {
      const had = sent.land.delete(c.k);
      sent.land.set(c.k, 1);
      if (!had) land.push({ k: c.k, x: c.x, y: c.y, o: c.o, many: c.many, bag: c.bag });
    }
  for (const p of parts.values())
    if (p.box[0] < x1 + 400 && p.box[2] > x0 - 400 && p.box[1] < y1 + 400 && p.box[3] > y0 - 400 && sent.road.get(p.key) !== p.rev) {
      sent.road.set(p.key, p.rev);
      road.push({ key: p.key, rank: p.rank, n: p.n, e: p.e, rim: [], box: p.box, rev: p.rev });
    }
  for (const k of sent.land.keys()) {
    if (sent.land.size <= 90) break;
    sent.land.delete(k);
    drop.push(k);
  }
  return { land, road, drop };
}
export function plan(i, l = 0, x = l) {
  // street i, and the gang of level l on it. Resolves when it is filed
  if (!P.sure(i)) return Promise.resolve(false);
  const own = P.mine(i),
    k = `${i}.${x}.${own || ''}`;
  let p = asked.get(k);
  if (p) return p;
  hire();
  if (!w) return Promise.resolve(false);
  p = new Promise((ok) => {
    const t = P.here.tile(i);
    wait.set(++n, (o) => {
      asked.delete(k);
      if (o) F.file(i, l, o, x);
      else if (!off) l ? F.foe({ i, l, x }) : P.lots(i); // it could not: here then
      ok(!!o);
    });
    w.postMessage({ n, i, l, x, own, tile: { ring: t.ring, g: t.g, c: t.c }, kinds: [...P.here.kinds], ...town(t.ring) });
  });
  asked.set(k, p);
  return p;
}

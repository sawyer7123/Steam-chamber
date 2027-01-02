// The thread that works streets out (planner.js).
import * as F from './foes.js';
import * as P from './plots.js';
import { hand } from './streets.js';
const tiles = new Map();
P.here.tile = (i) => tiles.get(i);
onmessage = ({ data: m }) => {
  try {
    const { i, l, x } = m;
    for (const k of m.drop) P.here.chunks.delete(k);
    for (const c of m.land) P.here.chunks.set(c.k, c);
    for (const p of m.road) hand(p);
    P.here.kinds = m.kinds;
    tiles.set(i, m.tile);
    P.anchor(i, m.own);
    const o = { own: m.own, lots: P.lots(i), bonus: F.bonus(i), clears: [] };
    if (l) {
      o.foe = F.foe({ i, l, x });
      o.walk = P.around(o.foe.L);
      for (const b of o.foe.S) {
        const r = P.place(i, b.lot);
        if (r) o.clears.push([{ x: r.x, y: r.y, w: r.w }, P.under(r)]);
      }
    }
    postMessage({ n: m.n, o });
  } catch (e) {
    postMessage({ n: m.n, bad: String((e && e.stack) || e) });
  }
};

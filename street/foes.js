// What a gang has on its street: which buildings on which lots, the bonus lots, and its walls. Worked out once for every street and level, mostly by the thread
// next to the page (planner.js), and always the same whoever does it.
import * as C from './compound.js';
import * as P from './plots.js';
import * as R from './rules.js';
const spots = new Map(),
  foes = new Map(),
  lv = (q) => q.x ?? q.l, // its level, or a step on the way there (R.rival)
  key = (q) => `${q.i}.${lv(q)}`;
export const bonus = (i) => {
  let o = spots.get(i);
  if (!o) {
    o = C.bonuses(i, P.lots(i), P.facts(i));
    if (P.sure(i)) spots.set(i, o);
  }
  return o;
};
export const seats = (q) => R.trapped(q.i, lv(q), C.rivalSeats(q.i, q.l, R.rival(q.i, lv(q)).slice(0, P.lots(q.i).length), bonus(q.i)));
export const placed = (i, L) => L.map((b) => ({ ...b, ...(({ x, y, a }) => ({ x, y, a }))(P.place(i, b.lot) || P.spot(i)) }));
export function foe(q) {
  // { S: its buildings by lot, L: the same where they stand, W: its walls }
  let f = foes.get(key(q));
  if (!f) {
    const S = seats(q),
      L = placed(q.i, S);
    f = { S, L, W: C.rivalWalls(q.i, lv(q), C.layout(L, R.WALLED(lv(q)), P.around(L), P.onRoad).P) };
    if (P.sure(q.i)) foes.set(key(q), f);
  }
  return f;
}
export const known = (q) => foes.has(key(q));
export function file(i, l, o, x) {
  // from the thread: everything about street i
  P.give(i, o.own, o.lots);
  spots.has(i) || spots.set(i, o.bonus);
  for (const [r, L] of o.clears) P.clears(r, L);
  if (o.foe) {
    foes.set(key({ i, l, x }), o.foe);
    P.walk(o.foe.L, o.walk);
  }
}
export function forget() {
  spots.clear();
  foes.clear();
}

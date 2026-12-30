// Lets war.js (bases, walls, front lines, flags) draw the turn-based campaign. It only reads the campaign state.
import * as R from './rules.js';
import * as W from './war.js';
import { raidBase } from './turn.js';
import { cam, redraw, world } from './map.js';
import { HOME, IDS, MAP, useMap } from './corner.js';

let S = null, turf = '', boardMap = '', hq = 4;
const mid = (i) => { const c = world.turf.tiles[i].c; return { x: c[0] / 10, y: c[1] / 10 }; };
// [building on the map, its name in the rules, its level]
const PLOTS = [['hq', 'hq', () => hq], ['shop', 'shop', (g) => g.shop], ['barracks', 'barracks', (g) => g.barracks], ['cannon', 'guards', (g) => g.guards],
  ['pump', 'pump', (g) => g.pump || 0], ['garage', 'garage', (g) => g.garage || 0], ['refinery', 'refinery', (g) => g.refinery || 0], ['depot', 'depot', (g) => g.depot || 0], ['tower', 'tower', (g) => g.tower || 0], ['coil', 'coil', (g) => g.coil || 0], ['wall', null, (g) => g.guards]];
export const typeOf = (k) => PLOTS.find((q) => q[1] === k)?.[0];
export const keyOf = (t) => PLOTS.find((q) => q[0] === t)?.[1];
export const building = (k) => S?.b.find((q) => q.t === typeOf(k));
export const state = () => S;

function make() {
  const T = world.turf.tiles;
  S = R.fresh({ name: 'Your crew', code: 'T9V', seed: 7, tiles: T, at: mid(HOME[1]), test: true });
  S.home = HOME[1];
  S.own = { [HOME[1]]: 1 };
  S.hqs = { 2: HOME[2] };
  S.b = [];
  S.units = Object.fromEntries(R.KINDS.map((k) => [k, 0]));
  boardMap = MAP.name;
  S.hits = []; S.p = null;
}

// Every building stands where the player put it, or on the free lot nearest the HQ.
function settle(campaign) {
  const lay = campaign.lay || {}, g = campaign.G[1], old = S.b; S.b = [];
  const ids = PLOTS.map(([t], n) => old.find((q) => q.t === t)?.id ?? n + 1), waiting = [];
  PLOTS.forEach(([t, k, level], n) => {
    const l = Math.min(10, level(g)); if (l < 1) return;
    const q = { id: ids[n], t, l, z: S.home, g: 0, x: -1, y: -1 }; if (t === 'wall') { S.b.push(q); return; }
    const p = lay[k]; if (p && S.own[p.z] === 1 && R.fits(S, t, p)) { Object.assign(q, { z: p.z, g: p.g, x: p.x, y: p.y }); S.b.push(q); } else waiting.push(q);
  });
  for (const q of waiting) {
    const was = old.find((o) => o.t === q.t && o.z >= 0), p = was && R.fits(S, q.t, was) ? was : R.spot(S, q.t, mid(S.home), undefined, S.home) || R.spot(S, q.t, mid(S.home));
    if (p) { Object.assign(q, { z: p.z, g: p.g, x: p.x, y: p.y }); S.b.push(q); }
  }
}

// Redraws owners and bases when the campaign has changed. Cheap when nothing did.
export function refresh(campaign) {
  if (!world.turf || !campaign) return;
  useMap(campaign.map || 'corner');
  hq = MAP.name === 'town' ? (campaign.G[1].hq ?? 1) : 4;
  if (!S || boardMap !== MAP.name || S.home !== HOME[1]) make();
  S.hqs = Object.fromEntries(campaign.gangs
    .filter(o => o !== 1 && HOME[o] != null)
    .map(o => [o, HOME[o]]));
  S.rb = MAP.name === 'town' ? Object.fromEntries(Object.keys(S.hqs).map((o) => [o, raidBase(campaign, Number(o))])) : null;
  S.own = {};
  for (const i of IDS) if (campaign.own[i]) S.own[i] = campaign.own[i];
  settle(campaign);
  const key = JSON.stringify([boardMap, S.home, S.hqs, S.rb, S.own, S.b.map((q) => [q.t, q.l, q.z, q.g, q.x, q.y])]);
  if (key !== turf) { turf = key; redraw(); }
}
// A new building or upgrade goes up behind scaffolding for a moment. Drawing only, the rules are already done.
export function raise(k, ms = 1500) {
  const q = building(k); if (!q) return Promise.resolve();
  const start = performance.now(), id = q.id;
  return new Promise((done) => { const step = () => {
    const e = S.b.find((b) => b.id === id), f = (performance.now() - start) / ms; if (!e) return done();
    if (f >= 1) { delete e.end; delete e.from; W.sync(true); redraw(); return done(); }
    e.from = S.clock - f; e.end = S.clock + 1 - f; W.sync(); requestAnimationFrame(step); }; step(); });
}
window.pcwGame = { get S() { return S; }, get turf() { return turf; }, get hq() { return hq; }, get tiles() { return world.turf.tiles; }, band: () => 'Home base', get W() { return W; } };
export { cam };

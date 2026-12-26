// Lets war.js (bases, walls, front lines, flags) draw the turn-based campaign. It only reads the campaign state.
import * as R from './rules.js';
import * as W from './war.js';
import { cam, redraw, world } from './map.js';
import { HOME, IDS, MAP, useMap } from './corner.js';

let S = null, turf = '', boardMap = '', hq = 4;
const mid = (i) => { const c = world.turf.tiles[i].c; return { x: c[0] / 10, y: c[1] / 10 }; };
const PLOTS = [['hq', () => hq], ['shop', (g) => g.shop], ['barracks', (g) => g.barracks], ['cannon', (g) => g.guards], ['wall', (g) => g.guards]];

function make() {
  const T = world.turf.tiles;
  S = R.fresh({ name: 'Your crew', code: 'T9V', seed: 7, tiles: T, at: mid(HOME[1]), test: true });
  S.home = HOME[1];
  S.own = { [HOME[1]]: 1 };
  S.hqs = { 2: HOME[2] };
  S.b = [];
  S.units = Object.fromEntries(R.KINDS.map((k) => [k, 0]));
  boardMap = MAP.name;
  for (const [t] of PLOTS) S.b.push({ id: S.id++, t, l: 1, ...(t === 'wall' ? { z: S.home, g: 0, x: -1, y: -1 } : R.spot(S, t, mid(S.home))) });
  S.hits = []; S.p = null;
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
  S.own = {};
  for (const i of IDS) if (campaign.own[i]) S.own[i] = campaign.own[i];
  for (const [t, level] of PLOTS) { const q = S.b.find((b) => b.t === t); if (q) q.l = Math.max(1, Math.min(10, level(campaign.G[1]))); }
  const key = JSON.stringify([boardMap, S.home, S.hqs, S.own, S.b.map((q) => q.l)]);
  if (key !== turf) { turf = key; redraw(); }
}
window.pcwGame = { get S() { return S; }, get turf() { return turf; }, get hq() { return hq; }, get tiles() { return world.turf.tiles; }, band: () => 'Home base', get W() { return W; } };
export { cam };

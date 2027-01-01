// Everything on a base that hurts a raider: the guns, the hidden gun and the traps. No screen in here, and no chance either: the same raid always ends the same way.
import { cos, hypot, sin } from './exact.js'; // the same on every phone, so a buddy's fight plays out the same on yours
import { DECO } from './deco.js';
import { B, T } from './clash.js';
import { here, hurt } from './sim.js';
const M = 8, // metres in a tile, the same as TILE in rules.js
  STEP = 0.1; // the same as STEP in rules.js
// Each gun has something it is great at and something it cannot do, as in Clash.
// type: bullet (armour shrugs it off), shell (goes through armour), blast (hits everyone around). gap = seconds between shots, air = can hit things that fly.
// Clash: the cannon's and lookout tower's 0.8 s, the mortar's 5 s, its 4 tile blind spot and 1.5 tile blast, and the hidden gun's 0.6 s, 7 tiles and 6 tile wake-up are its Cannon, Archer Tower, Mortar and Hidden Tesla.
// OURS: the whole machine gun nest except its cost, time and health (those are Clash's Air Defense); land = seconds a mortar shell is in the air.
export const GUN = {
  cannon: { type: 'shell', gap: 0.8, range: 9 },
  tower: { type: 'bullet', gap: 0.8, range: 10, air: 1 },
  coil: { type: 'blast', gap: 5, range: 11, min: 4, splash: 1.5, land: 0.9 },
  mg: { type: 'bullet', gap: 0.2, range: 6, air: 1 },
  hid: { type: 'shell', gap: 0.6, range: 7, air: 1, wake: 6, rise: 0.8 },
};
// Traps. near = tiles from the middle that set it off, fuse = seconds until it goes. mine: Clash's Bomb and Giant Bomb (2 and 3 to 3.5 tiles, 1.5 s). spikes: Clash's Spring Trap (1 tile, room it can take),
// but ours only catches wheels, so people walk round it (OURS).
export const TRAP = {
  mine: { type: 'blast', near: 2, fuse: 1.5, splash: [3, 3, 3, 3, 3.5] },
  spikes: { near: 1, fuse: 0.2, takes: [10, 12, 14] },
};
export const RANGE = Object.fromEntries(Object.entries(GUN).map(([k, g]) => [k, g.range]));
const WHEELS = { ice: 1, pirate: 1 };
export const wheels = (k) => T[k].wheels ?? WHEELS[k] ?? 0;
export const arm = (q) => (DECO[q.k] ? { trap: 1, deco: 1 } : TRAP[q.k] ? { trap: 1 } : q.k === 'hid' ? { down: 1 } : {}); // what a base building carries into a raid

// What goes off in the middle of people: a squad stands for w camp places, but never all of it stands close enough to a shell (OURS: six of ten, six at most)
export const crowd = (u) => Math.max(1, Math.min(6, (u.w / T[u.k].room) * 0.6));
const HIGHUP = { tower: 1 }; // who sees less in fog and blowing snow
const can = (g, u) => !u.side && here(u) && (g.air || !T[u.k].air),
  gap = (u, b) => hypot(u.x - b.x, u.y - b.y);
function pick(r, b, g) {
  // guns stay on the same target until it is gone or out of reach (Clash), then take whoever is closest
  const lo = (g.min || 0) * M,
    ok = (u) => can(g, u) && gap(u, b) < b.range * (HIGHUP[b.k] ? r.far : 1) && gap(u, b) >= lo;
  if (b.on && ok(b.on) && b.on.st !== 'run') return b.on;
  let m = 1e9;
  b.on = null;
  for (const u of r.u)
    if (ok(u)) {
      const e = gap(u, b) + (u.st === 'run' ? 60 : 0); // somebody running away can wait
      if (e < m) {
        m = e;
        b.on = u;
      }
    }
  return b.on;
}
const blast = (r, b, x, y, R, dmg, g) => {
  for (const u of r.u) if (can(g, u) && hypot(u.x - x, u.y - y) < R * M) hurt(r, u, dmg * crowd(u), 'blast', b);
};
function trap(r, b) {
  const g = TRAP[b.k];
  if (b.went) return;
  if (!b.lit) {
    // mines do not care who it is, spikes wait for wheels. Nobody in the air sets off either
    if (!r.u.some((u) => can(g, u) && (b.k !== 'spikes' || wheels(u.k)) && gap(u, b) < g.near * M)) return;
    b.lit = r.time;
    r.sprung.push({ n: b.n, k: b.k, x: b.x, y: b.y, lit: 1 });
    return;
  }
  if (r.time < b.lit + g.fuse) return;
  b.went = 1;
  if (b.k === 'mine') blast(r, b, b.x, b.y, g.splash[b.l - 1], b.dps, g);
  else {
    let room = g.takes[b.l - 1];
    for (const u of r.u.filter((u) => can(g, u) && wheels(u.k) && gap(u, b) < (g.near + 0.5) * M).sort((p, q) => q.hp - p.hp || p.id - q.id)) {
      // the biggest first (Clash), and it takes as many camp places of a squad as it holds
      const n = Math.min(room, u.w * 0.75);
      room -= n;
      if (n > 0) hurt(r, u, (u.max * n) / u.w, 'spikes', b);
    }
  }
  r.sprung.push({ n: b.n, k: b.k, x: b.x, y: b.y });
}
export function fire(r) {
  // once a step, after everyone has moved. r.sprung = what came out of the ground this step
  (r.sprung ||= []).length = 0;
  r.lob ||= [];
  for (const s of r.lob)
    if (r.time >= s.t) {
      s.done = 1;
      blast(r, r.b[s.n], s.x, s.y, s.R, s.dmg, s.g);
    }
  r.lob = r.lob.filter((s) => !s.done);
  let all = 0,
    gone = 0;
  for (const b of r.b)
    if (!b.trap) {
      all++;
      if (b.hp <= 0) gone++;
    }
  for (const b of r.b) {
    if (b.trap) {
      if (!b.deco) trap(r, b);
      continue;
    }
    const g = GUN[b.k];
    if (!g || b.hp <= 0) continue;
    if (b.dark > r.time) {
      b.off = 1;
      continue; // somebody cut its power
    }
    if (b.off) {
      b.off = 0;
      b.cool = 0.5;
      r.ev.push({ k: 'light', x: b.x, y: b.y, n: b.n });
    }
    if (b.down) {
      if (gone * 2 <= all && !r.u.some((u) => !u.side && here(u) && gap(u, b) < g.wake * M)) continue; // Clash: up when someone is close, or when 51% of the base is gone
      b.down = 0;
      b.cool = g.rise;
      r.sprung.push({ n: b.n, k: b.k, x: b.x, y: b.y });
    }
    b.cool -= STEP;
    if (b.cool > 1e-6) continue;
    const t = pick(r, b, g);
    if (!t) {
      b.cool = 0;
      continue;
    }
    b.cool += g.gap;
    r.shots.push({ n: b.n, k: b.k, type: g.type, x: b.x, y: b.y, z: 16, X: t.x, Y: t.y, Z: T[t.k].air ? 14 : 3, big: b.k === 'coil', v: t.id });
    if (g.land) r.lob.push({ t: r.time + g.land, n: b.n, x: t.x, y: t.y, R: g.splash, dmg: b.dps * g.gap * r.gust, g });
    else hurt(r, t, b.dps * g.gap, g.type, b);
  }
}

// ---------- where a trap goes: just outside a building's lot, on the street side (even numbers) or out back (odd). Lot 100 + 2n + side ----------
export const FAR = 100,
  spotOf = (lots, lot) => {
    if (lot < FAR) return lots[lot];
    const q = lots[(lot - FAR) >> 1];
    if (!q) return undefined;
    const a = (q.a * Math.PI) / 180,
      f = ((lot - FAR) & 1 ? -1 : 1) * 16.4;
    return { x: q.x - sin(a) * f, y: q.y + cos(a) * f, a: q.a, w: 6.5, d: 6.5, trap: 1 };
  };
export function trapSpots(lots, used) {
  // free places for a trap round the buildings standing on the lots in `used`, none of them on somebody else's lot
  const o = [],
    taken = new Set(used);
  for (const n of used)
    if (n < FAR)
      for (const s of [0, 1]) {
        const p = spotOf(lots, FAR + n * 2 + s);
        if (!p || taken.has(FAR + n * 2 + s)) continue;
        if (
          used.some((m) => {
            const q = lots[m];
            if (m >= FAR || !q) return false;
            const a = (q.a * Math.PI) / 180,
              x = p.x - q.x,
              y = p.y - q.y;
            return Math.abs(x * cos(a) + y * sin(a)) < 15 && Math.abs(-x * sin(a) + y * cos(a)) < 16;
          })
        )
          continue;
        o.push(FAR + n * 2 + s);
      }
  return o;
}
const BAIT = ['hq', 'vault', 'cannon', 'mg', 'tank', 'tower', 'coil', 'hid', 'shop', 'pump'];
export function setTraps(L, want, rnd) {
  // L = the buildings with their lots, want = { mine: { n, l }, spikes: { n, l } }: spikes by the guns trucks go for, mines by what everyone goes for
  const free = L.filter((b) => b.lot < FAR && !TRAP[b.k] && !DECO[b.k])
      .map((b, i) => ({ b, w: BAIT.indexOf(b.k) + 20 * (BAIT.indexOf(b.k) < 0) + rnd(i) * 5 }))
      .sort((p, q) => p.w - q.w)
      .map((q) => q.b),
    out = [];
  for (const k of ['spikes', 'mine'])
    for (let i = 0; i < (want[k] ? want[k].n : 0); i++) {
      let j = free.findIndex((b) => k !== 'spikes' || GUN[b.k]);
      if (j < 0) j = 0;
      if (!free[j]) break;
      out.push({ k, l: want[k].l, lot: FAR + free.splice(j, 1)[0].lot * 2 });
    }
  return out;
}
// ---------- who a gun beats and who beats it, for the info screens. Kinds the game does not have yet are left out ----------
const VS = {
  cannon: [
    [
      ['ice', 'Shells go right through armour'],
      ['pirate', 'Two hits and they are done'],
    ],
    [
      ['goon', 'One shot, one person. A crowd swamps it'],
      ['drone', 'It cannot aim up'],
    ],
  ],
  tower: [
    [
      ['sparky', 'Reaches farther than any rifle'],
      ['drone', 'Can shoot straight up'],
      ['rocket', 'Drops them before they get close'],
    ],
    [
      ['ice', 'Bullets bounce off the armour'],
      ['goon', 'Too many at once'],
    ],
  ],
  coil: [
    [
      ['goon', 'One shell hits the whole crowd'],
      ['sparky', 'They stand still and bunch up'],
      ['medic', 'Hits them behind the front'],
    ],
    [
      ['pirate', 'Fast. They get in close, where it cannot shoot'],
      ['drone', 'It cannot hit anything that flies'],
    ],
  ],
  mg: [
    [
      ['goon', 'Mows down a crowd'],
      ['pirate', 'Too quick to miss, too thin to live'],
      ['drone', 'Can shoot straight up'],
    ],
    [
      ['ice', 'Bullets bounce off the armour'],
      ['sparky', 'They can shoot it from out of its reach'],
    ],
  ],
  hid: [
    [
      ['ice', 'Shells go right through armour'],
      ['pirate', 'They never see it coming'],
      ['drone', 'Can shoot straight up'],
    ],
    [
      ['goon', 'One shot, one person'],
      ['sparky', 'They stand farther off than it can reach'],
    ],
  ],
  mine: [
    [
      ['goon', 'Takes out the whole bunch'],
      ['sparky', 'One blast is enough'],
      ['medic', 'Goes down with the crew'],
    ],
    [
      ['ice', 'A truck can take the hit'],
      ['drone', 'Flies right over it'],
    ],
  ],
  spikes: [
    [
      ['ice', 'Drives in, never drives out'],
      ['pirate', 'Catches several at once'],
    ],
    [
      ['goon', 'People just walk round it'],
      ['drone', 'Flies right over it'],
    ],
  ],
};
export const versus = (k) => (VS[k] || [[], []]).map((L) => L.filter(([q]) => T[q]));
export const guard = (k) => !!(GUN[k] || TRAP[k]),
  topAt = (k, h) => B[k].L.filter((r) => r[4] <= h).length;

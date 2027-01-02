// How a fight looks: everyone on both sides, their banners and orders, their shots, blasts and smoke. The fight itself is in sim.js; nothing here changes it.
import { THREE, cam, camera, redraw, world } from './map.js';
import { ARM, BIG, LOOK, PROP, VBIG, body, clock, model, prop } from './people.js';
import { FLAG, ICON, M, P, banners, batch, drop, floor, send, sparks, twin, view } from './war-art.js';
import { COL, CREW, HOMEFIGHT, MATE, MEN, STEP, shutAt } from './rules.js';
import { lite } from './look.js';
import { aim, fresh, muzzle, onRoad, tall, turn } from './base.js';
import { trucks } from './convoy-art.js';
import { bars, clean, room, wreck } from './wreck.js';
export const FLY = 13; // how high the drones are drawn
let army = null;
const TAU = 6.28319;
// people in a squad are drawn at about true size next to the houses. Metres between them: side by side, row to row, and how many stand side by side
const GAP = { goon: [2.2, 2.3], sparky: [2.9, 2.6], pirate: [4.6, 5.2], drone: [4.8, 4.4], wb: [2.6, 2.6], rocket: [3.1, 2.8], medic: [2.8, 2.8] },
  WIDE = { goon: 4, sparky: 3, pirate: 2, drone: 2, wb: 2, rocket: 2, medic: 2 },
  LINE = { goon: 5, sparky: 6, pirate: 3, drone: 4, wb: 4, rocket: 4, medic: 4 }, // how many stand side by side once they open fire
  ROUND = [[1.5, 0], [0.2, -2.1], [0.2, 2.1], [-1.9, -1.3], [-1.9, 1.3]]; // the Boss in front, four guards around: forward, to the left
// where the end of each weapon is, in the model's own measure: forward, up, to the right
const TIP = {
  goon: [1.14, 1.35, 0.175],
  sparky: [2.07, 1.35, 0.175],
  rocket: [1.62, 1.84, 0.3],
  medic: [0.94, 1.2, 0.17],
  wb: [0.9, 2, 0.1],
  guard: [1.14, 1.35, 0.175],
  boss0: [1.37, 1.35, 0.175],
  boss1: [1.9, 1.6, 0.1],
  boss2: [1.87, 1.35, 0.175],
  boss3: [1.5, 1.55, 0.3],
  pirate: [1.8, 1.3, 0.36],
  drone: [0.98, -0.38, 0],
  ice0: [0.5, 2.24, 0],
  ice1: [0.5, 2.24, 0],
  ice2: [4.75, 2.23, 0],
};
const PIVOT = [-1.8, -1.8, -0.5], // what the gun of a truck, an armoured truck and a tank turns round
  FEET = { ice: [6, 2.7, 0.6], pirate: [2.2, 1.35, 0.55], drone: [1.7, 1.7, 0.34] }, // the shadow under it: half its length, half its width, how dark
  SUN = 0.611, // which way shadows fall, the same as the houses'
  AURA = 40; // OURS: metres round a Boss where people keep their nerve, when the rules do not say
const HUE = [...COL, MATE, MATE, MATE]; // 4: a buddy whose street you are on. 5 to 7: people of your own squad who came along, in the colour the town map gives them
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const GOLD = [1, 0.82, 0.26],
  RED = [1, 0.27, 0.16],
  LIME = [0.35, 0.95, 0.5],
  BLACK = [0.02, 0.025, 0.05],
  FLASH = [1, 0.94, 0.66, 1],
  HOT = [1, 0.52, 0.14, 0.95],
  EMBER = [1, 0.62, 0.2, 1],
  DUST = [0.6, 0.53, 0.43, 0.62],
  GREY = [0.5, 0.49, 0.48, 0.55],
  VAPOUR = [0.93, 0.95, 0.98, 0.5],
  WHITEST = [1, 1, 1],
  DARK = [0.19, 0.18, 0.18, 0.6],
  EARTH = [0.24, 0.19, 0.14, 1],
  TRACER = [1, 0.8, 0.34, 1],
  HEAT = [1, 0.42, 0.18, 1],
  VOLT = [0.6, 0.88, 1, 1];
const wob = (n) => {
    const v = Math.sin(n * 91.7) * 4375.5;
    return v - Math.floor(v) - 0.5;
  },
  clip = (v, a, b) => (v < a ? a : v > b ? b : v),
  wrap = (d) => {
    d %= TAU;
    return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
  },
  mid = (a, b, k) => a + wrap(b - a) * k;

export function open(r) {
  close();
  clean();
  fresh();
  army = {
    r,
    t: 0, // our own clock. It stands still when the fight does
    k: 1,
    rt: -1,
    sq: [], // what the drawing remembers of each squad, by id
    crowd: new Map(), // one pile of copies for every kind and gear that is really here
    sky: sparks(),
    floor: floor(),
    flags: banners(),
    glim: [], // rings and light on the ground that come and go
    blasts: [], // the last few big bangs: whoever falls near one is thrown
    wrecks: [],
    rest: [], // who came to rest this frame
    m: { me: 0, sel: [], all: false, to: null, aim: null, hot: -1 },
    col: HUE.map(hex),
    coat: HUE.map((c) => (c === '#ffb21a' ? [1, 0.73, 0.14] : hex(c))), // gold cloth a little lighter than gold paint, or it goes brown in the shade
    jolt: 0,
    lost: [], // the flags of Bosses who fell, lying where they dropped
    late: [], // mortar shells on their way: where and when they land
    air: [], // planes and crates
    props: new Map(), // the batches they are drawn with
  };
  clock.value = 0;
  for (const u of r?.u || []) for (const m of know(u).men) pile(m.kind, u.g || 0); // whoever is here already is ready before the first shot
  redraw();
}
export function close() {
  if (!army) return;
  for (const c of army.crowd.values()) {
    drop(c.b);
    c.near?.dispose();
  }
  for (const b of army.props.values()) drop(b);
  army.sky.close();
  army.floor.close();
  army.flags.close();
  army = null;
  redraw();
}
export const marks = (m) => {
  if (army) Object.assign(army.m, { me: 0, sel: [], all: false, to: null, aim: null, hot: -1 }, m);
  redraw();
};
export const kick = () => (army ? army.jolt : 0); // 0 to about 1: how hard the ground shakes right now

// ---------- one pile of copies per kind and gear. Those who fell lie at the front of it: written once, then left alone ----------
const SPEC = { inst: 4, icol: 4, act: 4, pose: 4, more: 2 },
  skins = new Map();
const skin = (how, size, pivot) => {
  // kept from one fight to the next, so the phone builds these only once
  const k = `${how}|${size}|${pivot}`;
  if (!skins.has(k)) skins.set(k, body(how, size, { big: how === 'walk' ? BIG : VBIG, pivot }));
  return skins.get(k);
};
function pile(kind, g) {
  const boss = kind.startsWith('boss'),
    key = boss ? kind : kind + g;
  let c = army.crowd.get(key);
  if (c) return c;
  const [how, size] = LOOK[boss ? 'boss' : kind],
    big = how === 'walk' ? BIG : VBIG;
  c = { kind, g, how, size, big, mat: skin(how, size, kind === 'ice' ? PIVOT[g] : 0), still: [], who: [], lo: 1e9, hi: 0 };
  grow(c, kind === 'ice' ? 8 : 40);
  army.crowd.set(key, c);
  return c;
}
function grow(c, room) {
  const old = c.b;
  c.b = batch(model(c.kind, c.g, true), SPEC, room, c.mat, c.how === 'fly' ? 13 : 10);
  if (old) {
    for (const k in SPEC) c.b.a[k].set(old.a[k]);
    drop(old);
    c.near?.dispose();
  }
  c.far = c.b.g; // the light model, for the usual battle height, where nobody can tell
  c.near = null; // the full one, made the first time you come close
  c.lo = 0;
  c.hi = c.still.length;
}
function put(c, i, x, y, a, ph, col, dim, kick, hurt, stride, fall, kneel, arms, look, lift, seed, glow) {
  const { inst, icol, act, pose, more } = c.b.a,
    j = i * 4;
  inst[j] = x;
  inst[j + 1] = -y;
  inst[j + 2] = a;
  inst[j + 3] = ph;
  icol[j] = col[0];
  icol[j + 1] = col[1];
  icol[j + 2] = col[2];
  icol[j + 3] = dim;
  act[j] = kick;
  act[j + 1] = hurt;
  act[j + 2] = stride;
  act[j + 3] = fall;
  pose[j] = kneel;
  pose[j + 1] = arms;
  pose[j + 2] = look;
  pose[j + 3] = lift;
  more[i * 2] = seed;
  more[i * 2 + 1] = glow;
}
function lay(c, m, i) {
  // this one is not moving any more
  put(c, i, m.x, m.y, m.a, m.ph, m.col, 1, 0, 0, 0, c.how === 'walk' ? m.way + 0.999 : 0, c.how === 'fly' ? 1 : 0, c.how === 'roll' ? m.tip || 0 : 0, m.look, c.how === 'fly' ? 0.9 : 0, m.j, 0);
  m.lie = i;
  c.lo = Math.min(c.lo, i);
  c.hi = Math.max(c.hi, i + 1);
}
function settle() {
  // whoever came to rest this frame moves to the front of their pile, and the living one standing there takes their old place
  for (const m of army.rest) {
    const c = m.pile,
      i = c.still.length,
      o = c.who[i];
    c.still.push(m);
    if (o !== m) {
      for (const k in SPEC) {
        const a = c.b.a[k],
          n = SPEC[k];
        for (let j = 0; j < n; j++) a[m.slot * n + j] = a[i * n + j];
      }
      o.slot = m.slot;
      c.who[m.slot] = o;
    }
    lay(c, m, i);
  }
  army.rest.length = 0;
}
function rise(c, m) {
  // back on their feet: the last one in the pile takes the free place
  const last = c.still.pop();
  if (last !== m) {
    c.still[m.lie] = last;
    lay(c, last, m.lie);
  }
  m.lie = -1;
}

// ---------- a squad ----------
const own = (u) => u.o ?? 0; // whose they are. An old fight has only yours
function know(u) {
  let q = army.sq[u.id];
  if (q) return q;
  const boss = u.k === 'boss',
    n = MEN[u.k] || 1;
  q = army.sq[u.id] = {
    u,
    boss,
    col: army.col[own(u)] || army.col[0],
    rig: CREW[u.k]?.rig || 0,
    men: [],
    up: n,
    x: u.x,
    y: u.y,
    a: u.a,
    fa: u.a, // which way the ranks face
    flip: 1, // -1 after a big turn: the last row is the first now
    hx0: 3, // half of the ground they stand on, and its middle: forward, to the left
    hy0: 3,
    mf: 0,
    ms: 0,
    line: [], // who is still up, in the order they stand
    v: 0,
    st: '',
    at: army.t,
    born: army.t,
    hx: 0, // where the last hit came from
    hy: 0,
    was: 1, // health a moment ago
    ox: 0, // the banner, pushed aside by so many pixels
    oy: 0,
    show: 0,
    pop: 0,
    fire: 0,
    sel: 0,
    low: 0,
    flank: -9,
    plus: 0,
    work: -9,
    nurse: -9,
    jump: -9,
    cx: u.x,
    cy: u.y,
    reach: 3,
  };
  for (let i = 0; i < n; i++) {
    const j = wob(u.id * 3.7 + i * 1.3) + 0.5;
    q.men.push({
      i,
      row: 0,
      kind: boss ? (i ? 'guard' : `boss${own(u)}`) : u.k,
      f: 0, // their place in the squad: forward, to the left
      s: 0,
      j, // a number of their own
      x: 0,
      y: 0,
      a: u.a,
      v: 0,
      ph: j * 9,
      st: 0,
      kn: 0,
      mode: 0,
      arm: 0,
      look: 0,
      to: 0,
      next: j * 3,
      radio: -9,
      kick: -9,
      hop: -9,
      dead: 0,
      back: 0,
      way: 0,
      lie: -1,
      col: null,
      fx: 0,
      fy: 0,
      ox: 0, // pushed aside by somebody
      oy: 0,
      air: 0,
      slot: 0,
      away: false, // was not there to begin with
    });
  }
  // a squad that arrives already hurt is smaller from the start
  const big = (q.rig ? VBIG : BIG).value,
    here = u.hp <= 0 ? 0 : Math.max(1, Math.ceil((n * u.hp) / u.max - 1e-6));
  q.line = q.men.slice(0, here);
  q.up = here;
  ranks(q);
  for (const m of q.men) {
    slot(u, q, m, big);
    m.x = spot.x;
    m.y = spot.y;
    if (m.i >= here) {
      m.away = true;
      m.dead = 1;
    }
  }
  q.was = u.hp / u.max;
  return q;
}
function ranks(q) {
  // side by side, row after row, the last row in the middle. Nobody stands exactly in line. Fewer people stand closer together
  const k = q.u.k,
    N = q.men.length;
  if (q.boss || N < 2) {
    for (const m of q.men) [m.f, m.s] = N > 1 ? ROUND[m.i % 5] : [0, 0];
    return;
  }
  // on the move: a loose bunch. In a fight (F, S): one or two open lines, so everybody has a clear shot
  const [gs, gf] = GAP[k] || [2, 2],
    n = q.line.length,
    lay = (w, deal) => {
      const rows = Math.ceil(n / w);
      q.line.forEach((m, i) => {
        const row = Math.floor(i / w),
          here = Math.min(w, n - row * w);
        deal(m, row, (rows - 1) / 2 - row, (here - 1) / 2 - (i % w));
      });
    };
  lay(Math.min(WIDE[k] || 1, Math.max(1, Math.ceil(n / Math.ceil(N / (WIDE[k] || 1))))), (m, row, f, s) => {
    m.f = (f + wob(q.u.id * 3 + m.i) * 0.62) * gf;
    m.s = (s + wob(q.u.id * 5 + m.i * 2) * 0.62 + (row % 2) * 0.35 - 0.17) * gs;
  });
  lay(Math.min(n, LINE[k] || 1), (m, row, f, s) => {
    m.row = row;
    m.F = f * gf * 1.25 + wob(q.u.id * 7 + m.i) * gf * 0.5;
    m.S = (s + (row % 2) * 0.5 - 0.25) * gs * 1.25 + wob(q.u.id * 11 + m.i * 3) * gs * 0.4;
  });
}
const alive = (q, n) => {
  // the n-th of those still standing
  if (!q.up) return null;
  n = ((n % q.up) + q.up) % q.up;
  for (const m of q.men) if ((!m.dead || m.back) && !n--) return m; // somebody who is just getting up counts too
  return null;
};
function falls(u, q) {
  // someone falls each time the squad has lost another share of its health. The Boss is always the last of his five
  const n = q.men.length,
    left = u.hp <= 0 || u.st === 'down' ? 0 : Math.max(1, Math.ceil((n * u.hp) / u.max - 1e-6));
  while (q.up > left) {
    let w = (u.id * 5 + q.up * 3) % q.up;
    if (q.boss && q.up > 1) w = 1 + (w % (q.up - 1));
    const m = alive(q, w);
    if (!m) {
      q.up = left;
      break;
    }
    m.dead = 1e-4;
    m.back = 0;
    q.up--;
    // the one at the end of the line steps into the gap
    const i = q.line.indexOf(m),
      last = q.line.pop();
    if (i >= 0 && last !== m) q.line[i] = last;
    ranks(q);
    // they fall away from the shot; whoever is close to a blast is thrown
    const a = Math.atan2(-q.hy, -q.hx) - m.a,
      c = Math.cos(a);
    m.way = q.hx || q.hy ? (c > 0.5 ? 0 : c < -0.5 ? 1 : 2) : Math.floor(m.j * 2.99);
    m.fx = m.fy = m.air = 0;
    for (const b of army.blasts) {
      const dx = m.x - b.x,
        dy = m.y - b.y,
        d = Math.hypot(dx, dy) || 1;
      if (army.t - b.t > 0.5 || d > b.R * 1.5) continue;
      m.air = 2 + 3 * (1 - d / (b.R * 1.5));
      m.fx = (dx / d) * 9;
      m.fy = (dy / d) * 9;
    }
  }
}
const spot = { x: 0, y: 0 };
function slot(u, q, m, big) {
  // where this one should be standing right now
  const r = army.r,
    run = u.st === 'run',
    k = run ? 1.55 : u.st === 'hold' ? 0.9 : 1,
    c = Math.cos(q.fa),
    n = Math.sin(q.fa);
  let f = m.f * big * k * q.flip,
    s = m.s * big * k * q.flip;
  const at = u.st === 'fight' && !q.boss && q.men.length > 1 && m.F !== undefined ? u.t : null;
  if (at && at.hp > 0) {
    // the line bends round what they shoot at, and nobody stands in it
    const wall = at.k === undefined || at.id !== undefined ? 3 : 9,
      d = Math.max(Math.hypot(q.x - at.x, q.y - at.y), wall),
      a = Math.atan2(q.y - at.y, q.x - at.x) + ((m.S * big) / Math.max(d, 11)) * -1,
      e = Math.max(d - m.F * big, wall);
    spot.x = at.x + Math.cos(a) * e + m.ox;
    spot.y = at.y + Math.sin(a) * e + m.oy;
    if (q.rig === 3 || u.hop > r.time || !shutAt(r, spot.x, spot.y)) return;
  }
  if (run) {
    f += wob(m.j * 9 + Math.floor(army.t * 0.8 + m.j)) * 4 * big;
    s += wob(m.j * 17 + Math.floor(army.t * 0.7 + m.j)) * 3 * big;
  }
  let x = q.x + f * c - s * n,
    y = q.y + f * n + s * c;
  // closer together where a wall or a house is in the way
  if (q.men.length > 1 && q.rig !== 3 && !(u.hop > r.time) && shutAt(r, x, y)) {
    x = q.x + (f * c - s * n) * 0.35;
    y = q.y + (f * n + s * c) * 0.35;
  }
  spot.x = x;
  spot.y = y;
  if ((m.ox || m.oy) && (q.rig === 3 || !shutAt(r, x + m.ox, y + m.oy))) {
    spot.x += m.ox;
    spot.y += m.oy;
  }
}
const ELBOW = { goon: 1.05, sparky: 1.05, wb: 1.1, rocket: 1.2, medic: 1.1, boss: 1.35, pirate: 2.3, ice: 4.4 }, // how much room each of them needs, in metres from the middle
  bins = new Map();
function elbows(dt) {
  // nobody stands inside somebody else: whoever comes too close is pushed a step aside. Only in the drawing, the rules know squads and not men
  if (!dt) return;
  bins.clear();
  const C = 7,
    L = [];
  for (const q of army.sq) {
    if (!q || q.rig === 3 || q.u.st === 'gone') continue;
    const e = ELBOW[q.u.k] * (q.rig ? VBIG : BIG).value;
    for (const m of q.men) {
      if (m.dead || m.away || m.lie >= 0) continue;
      m.e = e;
      m.q = q;
      m.ox *= 1 - Math.min(0.5, dt * 1.6);
      m.oy *= 1 - Math.min(0.5, dt * 1.6);
      L.push(m);
      const k = Math.floor(m.x / C) * 4099 + Math.floor(m.y / C),
        b = bins.get(k);
      b ? b.push(m) : bins.set(k, [m]);
    }
  }
  for (const m of L) {
    const X = Math.floor(m.x / C),
      Y = Math.floor(m.y / C);
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const o of bins.get((X + i) * 4099 + Y + j) || []) {
          if (o === m) continue;
          let dx = m.x - o.x,
            dy = m.y - o.y;
          const need = m.e + o.e,
            d2 = dx * dx + dy * dy;
          if (d2 >= need * need) continue;
          const d = Math.sqrt(d2) || 0.01;
          if (d < 0.1) (dx = wob(m.j * 9) * 0.1), (dy = wob(m.j * 5) * 0.1);
          // heavy things push people, people do not push a tank
          const w = (1 - d / need) * need * (o.e / (m.e + o.e)) * Math.min(1, dt * 9) * (m.e > 3 && o.e < 3 ? 0 : 1);
          m.ox += (dx / d) * w;
          m.oy += (dy / d) * w;
        }
    const l = Math.hypot(m.ox, m.oy);
    if (l > 6) (m.ox *= 6 / l), (m.oy *= 6 / l);
  }
}
function arms(m, mode, dt) {
  // one thing at a time: down again before the next
  if (m.mode !== mode) {
    m.arm -= dt * 6;
    if (m.arm <= 0) {
      m.arm = 0;
      m.mode = mode;
    }
  } else if (mode) m.arm = Math.min(0.99, m.arm + dt * 5);
}
function squad(u, q, dt, k, now) {
  const A = army,
    r = A.r,
    col = A.coat[own(u)] || A.coat[0];
  if (u.st !== q.st) {
    q.st = u.st;
    q.at = A.t;
  }
  q.x = u.px + (u.x - u.px) * k;
  q.y = u.py + (u.y - u.py) * k;
  q.a = mid(u.pa, u.a, k);
  q.v += (Math.hypot(u.x - u.px, u.y - u.py) / STEP - q.v) * Math.min(1, dt * 10);
  falls(u, q);
  // the ranks wheel round slowly. For a big turn everyone just turns on the spot, so nobody has to run round the others
  let e = wrap(q.a - q.fa);
  if (Math.abs(e) > 1.75 && q.men.length > 1) {
    q.fa = wrap(q.fa + Math.PI);
    if (!q.boss) q.flip = -q.flip;
    e = wrap(q.a - q.fa);
  }
  q.fa += clip(e, -dt * 2.2, dt * 2.2);
  const glow = (q.fire += ((u.fire > now ? 1 : 0) - q.fire) * Math.min(1, dt * 4)),
    gone = u.st === 'gone';
  const C = Math.cos(q.fa),
    N = Math.sin(q.fa);
  let cx = 0,
    cy = 0,
    n = 0,
    f0 = 1e9,
    f1 = -1e9,
    s0 = 1e9,
    s1 = -1e9;
  q.reach = 1;
  for (const m of q.men) {
    if (m.lie >= 0 || m.away || (gone && !m.dead)) continue;
    const c = (m.pile ||= pile(m.kind, u.g || 0)),
      i = c.n;
    if (i >= c.b.room) {
      const was = c.n;
      grow(c, c.b.room * 2);
      c.b.n = was;
    }
    c.n++;
    c.who[i] = m;
    m.slot = i;
    m.col = col;
    (c.how === 'walk' ? person : c.how === 'roll' ? wheels : flyer)(u, q, m, c, i, dt, now, glow);
    if (!m.dead) {
      const x = m.x - q.x,
        y = m.y - q.y,
        f = x * C + y * N,
        s = y * C - x * N;
      cx += m.x;
      cy += m.y;
      n++;
      f0 = Math.min(f0, f);
      f1 = Math.max(f1, f);
      s0 = Math.min(s0, s);
      s1 = Math.max(s1, s);
    }
  }
  if (n) {
    q.cx = cx / n;
    q.cy = cy / n;
    const e = A.t - q.born < 0.3 ? 1 : Math.min(1, dt * 7);
    q.hx0 += ((f1 - f0) / 2 - q.hx0) * e;
    q.hy0 += ((s1 - s0) / 2 - q.hy0) * e;
    q.mf += ((f1 + f0) / 2 - q.mf) * e;
    q.ms += ((s1 + s0) / 2 - q.ms) * e;
    if (u.mend > now && (q.plus -= dt) <= 0) {
      q.plus = 0.5;
      const m = alive(q, Math.floor(A.t * 7 + u.id));
      if (m) A.sky.puff(P.PLUS, m.x, m.y, 6 * BIG.value, 0.85 * BIG.value, 0.15, 1, WHITEST, 0.95, 0, 0, 0, 5);
    }
  }
}
const shade = (x, y, long, wide, a, al, fade) => {
  const d = long - wide;
  army.floor.put(M.SHADE, x + Math.cos(a) * d * fade, y + Math.sin(a) * d * fade, long, wide, a, BLACK, al, fade);
};
function person(u, q, m, c, i, dt, now, glow) {
  const A = army,
    r = A.r,
    big = BIG.value,
    st = u.st,
    boss = q.boss && !m.i;
  let fall = 0,
    dim = 0,
    lift = 0,
    hurt = 0;
  if (m.dead) {
    // going down. A Boss takes their time
    const T = boss ? 1.7 : m.air ? 0.75 : 0.5;
    if (m.back) {
      m.back += dt;
      fall = Math.max(0, 1 - m.back / 0.9);
      dim = fall;
      if (!fall) m.dead = m.back = 0;
    } else {
      m.dead += dt;
      const e = Math.min(1, m.dead / T);
      fall = boss ? e * e * (3 - 2 * e) : m.air ? Math.min(1, e * 2) : e * e;
      dim = Math.max(0, e * 2 - 1);
      if (m.air && e < 1) {
        m.x += m.fx * dt;
        m.y += m.fy * dt;
        lift = m.air * 4 * e * (1 - e);
      }
      if (e >= 1) {
        A.sky.puff(P.DUST, m.x, m.y, 0.6, 1.3 * big, 1.4, 0.6, DUST, 0.4);
        if (boss) crash(m.x, m.y, m.col);
        A.rest.push(m);
      }
    }
    fall = m.way + Math.min(0.998, fall);
    if (m.back) m.v = 0;
  } else {
    // where to: their place in the squad, or next to somebody who is hurt
    slot(u, q, m, big);
    let tx = spot.x,
      ty = spot.y,
      face = q.a,
      help = false;
    if (u.k === 'medic' && A.t < q.nurse && q.care && q.care.up) {
      const o = q.care.men[(m.i * 3 + u.id) % q.care.men.length];
      const dx = o.x - q.x,
        dy = o.y - q.y,
        d = Math.hypot(dx, dy) || 1,
        go = Math.max(0, Math.min(d - 1.5 * big, 22));
      tx = q.x + (dx / d) * go - (dy / d) * (m.i - 1.5) * 1.3 * big;
      ty = q.y + (dy / d) * go + (dx / d) * (m.i - 1.5) * 1.3 * big;
      face = Math.atan2(o.y - m.y, o.x - m.x);
      help = Math.hypot(tx - m.x, ty - m.y) < 2.5;
    }
    if (Math.abs(tx - m.x) + Math.abs(ty - m.y) > 60) {
      m.x = tx;
      m.y = ty;
      m.a = face;
    }
    const dx = tx - m.x,
      dy = ty - m.y,
      d = Math.hypot(dx, dy),
      top = Math.min(d * 7, Math.max(6, q.v * 1.5 + 2)),
      v = d > 0.25 || q.v > 0.5 ? top : 0,
      go = Math.min(d, v * dt);
    if (go > 0) {
      m.x += (dx / d) * go;
      m.y += (dy / d) * go;
      m.ph += (go * 1.55) / big; // legs go only as far as the ground they cover
    }
    m.v += (v - m.v) * Math.min(1, dt * 9);
    const walking = m.v > 1.4,
      way = Math.atan2(dy, dx),
      want = walking ? (Math.abs(wrap(way - q.a)) < 0.7 ? q.a : way) : face;
    m.a = mid(m.a, want, 1 - Math.exp(-dt * (walking ? 9 : 6)));
    m.st += (clip(m.v / (4.6 * big), 0, 1.25) - m.st) * Math.min(1, dt * 9);
    // what they do with the rest of their body
    let knee = 0,
      mode = 0;
    if (A.t > m.next) {
      // a look around now and then, and one of them has a word on the radio
      const e = wob(A.t * 1.7 + m.j * 50);
      m.next = A.t + 1.2 + (wob(A.t + m.j * 9) + 0.5) * 3.5;
      m.to = st === 'post' ? e * 2.6 : st === 'hold' ? e * 1.3 : st === 'run' ? e * 2 : e * 0.5;
      if (st === 'post' && m.i === (u.id + Math.floor(A.t / 7)) % q.men.length && A.t - m.radio > 9) m.radio = A.t;
    }
    const glad = r.over && st !== 'run' && u.side === (r.stars ? 0 : 1); // it is over and they won: arms up, and jumping for joy
    if (glad) mode = (m.i + u.id) % 5 ? ARM.UP : 0;
    else if (st === 'run') mode = (m.i + u.id) % 3 === 0 || q.flag === m.i ? ARM.UP : ARM.PUMP;
    else if (walking) knee = 0;
    else if (help) {
      knee = 1;
      mode = ARM.HELP;
    } else if (st === 'hold') knee = boss ? 0 : m.row === 0 || u.k === 'sparky' || q.men.length < 5 ? 1 : 0.16;
    else if (A.t < q.work && u.k !== 'sparky' && u.k !== 'rocket') mode = ARM.WORK;
    else if (st === 'fight' && (u.k === 'sparky' || (u.k === 'goon' && m.row === 0) || (u.k === 'rocket' && m.j > 0.5))) knee = 1;
    else if (st === 'post' && A.t - m.radio < 2.6 && u.k !== 'rocket') mode = ARM.RADIO;
    m.kn += (knee - m.kn) * Math.min(1, dt * 7);
    arms(m, mode, dt);
    m.look += ((st === 'fight' && !help ? 0 : m.to) - m.look) * Math.min(1, dt * 4);
    // a hit shakes a few of them, not the whole squad, so the colour of a squad under fire stays clear
    const hit = m.j * 7 + Math.floor((u.ouch ?? -9) * 10) * 0.37;
    hurt = hit - Math.floor(hit) < 0.34 ? Math.max(0, 1 - (r.time - (u.ouch ?? -9)) / 0.3) : 0;
    lift = landing(q, m, big);
    // over their own wall
    if (u.hop > now && A.t - m.hop > 0.6 && shutAt(r, m.x, m.y)) m.hop = A.t;
    const h = (A.t - m.hop) / 0.55;
    if (h < 1 && !lift) lift = 4 * h * (1 - h) * 4.8;
    if (glad && !lift) {
      const k = (A.t * 1.7 + m.j * 7) % 1;
      if (k < 0.62 && m.v < 1.4) lift = 4 * (k / 0.62) * (1 - k / 0.62) * 2.1 * big;
    }
    q.reach = Math.max(q.reach, Math.abs(m.x - q.cx), Math.abs(m.y - q.cy));
    if (st === 'run' && q.flag === m.i) thing('flag', m.x - Math.sin(m.a) * 0.6 * big, m.y + Math.cos(m.a) * 0.6 * big, 6.1 * big, 2 * big, m.a, 0, Math.sin(A.t * 7) * 0.5, 0, WHITEST);
    if (glow > 0.3 && wob(A.t * 3.1 + m.j * 77) > 0.5 - dt * 1.6) A.sky.puff(P.MOTE, m.x + wob(A.t + m.j) * 2, m.y + wob(A.t * 2 + m.j) * 2, 0.5, 0.5 * big, 0.2, 0.9, EMBER, 0.9, 0, 0, 0, 5);
  }
  const late = A.t - m.kick,
    kick = m.dead || late < 0 ? 0 : Math.max(0, 1 - late / 0.2);
  put(c, i, m.x, m.y, m.a, m.ph % TAU, m.col, dim, kick, hurt, m.dead ? 0 : m.st, fall, m.dead ? 0 : m.kn, m.dead ? 0 : m.mode + m.arm, m.look, lift, m.j, glow);
  const w = c.size * big;
  shade(m.x, m.y, w * (m.dead ? 0.8 : 1.02 - 0.3 * m.kn), w * 0.38, SUN, lift < -50 ? 0 : Math.max(0.12, 0.5 - lift * 0.05), 1);
}
function landing(q, m, big) {
  // going in: they come down one after the other, and the dust flies up under their boots
  if (!(q.land >= 0)) return 0;
  const t = (army.t - q.land - m.i * (q.rig ? 0.12 : 0.045)) / (q.rig ? 0.34 : 0.27);
  if (t >= 1) {
    if (m.set) return 0;
    m.set = 1;
    const w = q.rig ? (q.u.k === 'ice' ? 2.6 : 1.5) : 0.8;
    for (let i = 0; i < (q.rig ? 8 : 3); i++) army.sky.puff(P.DUST, m.x, m.y, 0.6, 1.1 * w * big, 1.5, 0.6, DUST, 0.6, 0, Math.sin(i * 2.1 + m.j * 9) * 9 * w, Math.cos(i * 2.1 + m.j * 9) * 9 * w, 2);
    if (q.u.k === 'ice') {
      jolt(m.x, m.y, 0.4);
      ringOut(M.WAVE, m.x, m.y, 15, 0.45, [1, 0.9, 0.75], 0.6);
    }
    return 0;
  }
  return t < 0 ? -400 : (q.rig ? 17 : 11) * (1 - t * t); // not here yet: far below the ground
}
function wheels(u, q, m, c, i, dt, now, glow) {
  const A = army,
    r = A.r,
    big = VBIG.value,
    tank = u.k === 'ice';
  let dim = 0,
    roll = 0;
  if (m.dead) {
    if (m.dead < 0.01) {
      m.dead = 0.01;
      burst(m.x, m.y, 2, tank ? 1.9 : 1.0);
      if (tank) A.floor.scar(M.SCORCH, m.x, m.y, 9);
      m.look += wob(m.j * 31) * 2;
    }
    m.dead += dt;
    dim = Math.min(1, m.dead * 2.5);
    roll = tank ? 0 : Math.min(1, m.dead * 2) * 1.75;
    if (m.dead > 0.8) {
      m.tip = roll;
      A.rest.push(m);
      A.wrecks.push({ x: m.x, y: m.y, big: tank ? 1 : 0.55, next: 0, t: A.t });
    }
  } else {
    slot(u, q, m, big);
    if (Math.abs(spot.x - m.x) + Math.abs(spot.y - m.y) > 60) {
      m.x = spot.x;
      m.y = spot.y;
      m.a = q.a;
    }
    const dx = spot.x - m.x,
      dy = spot.y - m.y,
      d = Math.hypot(dx, dy),
      go = q.men.length > 1 ? Math.min(d, Math.min(d * 6, q.v * 1.5 + 4) * dt) : d;
    if (d > 0.01) {
      m.x += (dx / d) * go;
      m.y += (dy / d) * go;
      m.ph += go;
    }
    const v = dt ? go / dt : 0;
    m.v += (v - m.v) * Math.min(1, dt * 6);
    // the hull comes round slowly, the gun looks where it shoots
    const still = m.v < 1.2,
      turnTo = still && tank ? m.a + clip(wrap(q.a - m.a), -0.5, 0.5) * 0.4 : still ? q.a : Math.abs(wrap(Math.atan2(dy, dx) - q.a)) < 1.2 ? Math.atan2(dy, dx) : q.a;
    m.a = mid(m.a, turnTo, 1 - Math.exp(-dt * (tank ? 3.5 : 6)));
    m.look += wrap(q.a - m.a - m.look) * Math.min(1, dt * 5);
    m.st = clip(m.v / 8, 0, 1);
    q.reach = Math.max(q.reach, 3 * big, Math.abs(m.x - q.cx), Math.abs(m.y - q.cy));
    // dust from under the wheels, off the road
    if (m.v > 3 && (m.next -= dt * m.v) < 0) {
      m.next = tank ? 3.4 : 5;
      if (!onRoad(m.x, m.y)) A.sky.puff(P.DUST, m.x - Math.cos(m.a) * 2.6 * big, m.y - Math.sin(m.a) * 2.6 * big, 0.8, (tank ? 2.1 : 1.4) * big, 1.5, 1.1, DUST, 0.34, 0, wob(A.t + m.j) * 4, wob(A.t * 3 + m.j) * 4, 1.6);
    }
  }
  const late = A.t - m.kick,
    kick = m.dead || late < 0 ? 0 : Math.max(0, 1 - late / 0.35),
    hurt = m.dead ? 0 : Math.max(0, 1 - (r.time - (u.ouch ?? -9)) / 0.3) * 0.38;
  put(c, i, m.x, m.y, m.a, m.ph, m.col, dim, kick, hurt, m.st, 0, 0, roll, m.look, m.dead ? 0 : landing(q, m, big), m.j, glow);
  const f = FEET[u.k];
  shade(m.x + 0.7, m.y + 0.5, f[0] * big, f[1] * big, m.a, f[2], 0);
}
function flyer(u, q, m, c, i, dt, now, glow) {
  const A = army,
    r = A.r,
    big = VBIG.value;
  let lift = FLY,
    f = 0,
    dim = 0;
  if (m.dead) {
    m.dead += dt;
    f = Math.min(1, m.dead / 0.9);
    lift = Math.max(0.9, FLY * (1 - f * f));
    m.x += m.fx * dt + Math.cos(m.a) * 5 * dt;
    m.y += m.fy * dt + Math.sin(m.a) * 5 * dt;
    dim = f > 0.5 ? 1 : 0;
    if (wob(A.t * 9 + m.j) > 0.1) A.sky.puff(P.SMOKE, m.x, m.y, lift, 0.9, 1.4, 0.8, DARK, 0.5);
    if (f >= 1) {
      burst(m.x, m.y, 0, 0.8);
      A.rest.push(m);
    }
  } else {
    slot(u, q, m, big);
    if (Math.abs(spot.x - m.x) + Math.abs(spot.y - m.y) > 60) {
      m.x = spot.x;
      m.y = spot.y;
      m.a = q.a;
    }
    const e = 1 - Math.exp(-dt * (3.5 + m.j * 2)),
      dx = (spot.x + Math.sin(A.t * 0.9 + m.j * 9) * 0.8 - m.x) * e,
      dy = (spot.y + Math.cos(A.t * 0.7 + m.j * 9) * 0.8 - m.y) * e;
    m.x += dx;
    m.y += dy;
    m.v += ((dt ? Math.hypot(dx, dy) / dt : 0) - m.v) * Math.min(1, dt * 5);
    m.st = clip(m.v / 9, 0, 1.6);
    const turned = wrap(q.a - m.a) * (1 - Math.exp(-dt * 5));
    m.a += turned;
    m.look += ((dt ? clip(turned / dt, -1, 1) * 0.35 : 0) - m.look) * Math.min(1, dt * 5);
    q.reach = Math.max(q.reach, 2 * big, Math.abs(m.x - q.cx), Math.abs(m.y - q.cy));
  }
  const late = A.t - m.kick,
    kick = m.dead || late < 0 ? 0 : Math.max(0, 1 - late / 0.2);
  put(c, i, m.x, m.y, m.a, 0, m.col, dim, kick, 0, m.st, 0, f, m.look, 0, lift, m.j, glow);
  const s = FEET.drone;
  shade(m.x + lift * 0.45, m.y + lift * 0.31, s[0] * big, s[1] * big, m.a, s[2], 0);
}

// ---------- blasts, dust and smoke ----------
const ringOut = (kind, x, y, R, life, c, al, top = false) => {
  if (army.glim.length < 40) army.glim.push({ kind, x, y, R, life, c, al, top, t: army.t });
};
const jolt = (x, y, s) => {
  // the closer to where you look, the harder
  const d = Math.hypot(x - cam.x, y - cam.y) / cam.d;
  army.jolt = Math.min(1, army.jolt + s * Math.max(0, 1 - d));
};
function burst(x, y, z, s, wait = 0) {
  // one shell or rocket going off
  const F = army.sky;
  F.puff(P.FIRE, x, y, z + 1, 4.2 * s, 0.5, 0.13, FLASH, 1, wait);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + x,
      c = Math.cos(a),
      n = Math.sin(a);
    F.puff(P.FIRE, x + c * s, y + n * s, z + 1, 2 * s, 1.1, 0.34, HOT, 0.95, wait + 0.03, c * 9 * s, n * 9 * s, 7);
    if (i < 3) F.puff(P.SMOKE, x, y, z + 1, 1.9 * s, 1.5, 1.1, GREY, 0.42, wait + 0.1, c * 5 * s, n * 5 * s, 6);
  }
}
function blast(x, y, R, wait = 0) {
  // a big one: flash, fireball, dirt in the air, a column of smoke, and a hole that stays
  const F = army.sky,
    s = R / 10;
  F.puff(P.FIRE, x, y, 3, R * 0.95, 0.6, 0.16, FLASH, 1, wait);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + x,
      c = Math.cos(a),
      n = Math.sin(a);
    F.puff(P.FIRE, x + c * 2 * s, y + n * 2 * s, 2 + (i % 3) * 2, 3.4 * s, 1.2, 0.42 + (i % 3) * 0.1, HOT, 0.95, wait + 0.02, c * 15 * s, n * 15 * s, 10 + (i % 3) * 5);
    F.puff(P.DUST, x + c * 3, y + n * 3, 1, 3 * s, 1.3, 1.1, DUST, 0.5, wait + 0.05, c * 26 * s, n * 26 * s, 1.5);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + y;
    F.puff(P.DIRT, x, y, 1, 0.45 + (i % 3) * 0.22, 0, 1.2 + (i % 4) * 0.14, EARTH, 1, wait, Math.cos(a) * (8 + (i % 5) * 4) * s, Math.sin(a) * (8 + (i % 5) * 4) * s, 15 + (i % 4) * 5);
  }
  for (let i = 0; i < 4; i++) F.puff(P.SMOKE, x + wob(x + i) * 3, y + wob(y + i) * 3, 3 + i * 2.5, 3.2 * s, 1.5, 2.3 + i * 0.5, DARK, 0.5, wait + 0.12 + i * 0.1, 0, 0, 7 + i * 1.6);
}
const after = (x, y, R) => {
  // what goes with it at the moment it lands
  ringOut(M.LIT, x, y, R * 3, 0.35, [1, 0.6, 0.25], 0.8);
  ringOut(M.WAVE, x, y, R * 1.7, 0.5, [1, 0.9, 0.75], 0.5);
  army.blasts.push({ x, y, R, t: army.t });
  if (army.blasts.length > 8) army.blasts.shift();
  jolt(x, y, R / 26);
};
export function dust(x, y) {
  if (!army) return;
  for (let i = 0; i < 7; i++) army.sky.puff(P.DUST, x + Math.sin(i * 2.4) * 2.5, y + Math.cos(i * 3.1) * 2.5, 1.5, 2.3, 1.6, 0.9, DUST, 0.55, i * 0.02, Math.sin(i * 2.4) * 5, Math.cos(i * 3.1) * 5, 3);
}
export function boom(x, y) {
  if (!army) return;
  blast(x, y, 11);
  after(x, y, 11);
  army.floor.scar(M.CRATER, x, y, 6);
}
export function fall(x, y) {
  // a building comes down: dust rolls out along the ground
  if (!army) return;
  for (let i = 0; i < 3; i++) burst(x + Math.sin(i * 2.1) * 5, y + Math.cos(i * 2.1) * 5, 4, 1.7, i * 0.11);
  for (let i = 0; i < 14; i++) {
    const a = i * 0.4488;
    army.sky.puff(P.DUST, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 2, 3.8, 1.2, 1.5, DUST, 0.6, 0.12, Math.cos(a) * 12, Math.sin(a) * 12, 1.5);
  }
  for (let i = 0; i < 3; i++) army.sky.puff(P.SMOKE, x + wob(x + i) * 7, y + wob(y + i) * 7, 4, 4.5, 1.4, 2.6 + i * 0.4, DARK, 0.5, 0.2 + i * 0.2, 0, 0, 8);
  after(x, y, 13);
}
function crash(x, y, c) {
  // a Boss hits the ground
  for (let i = 0; i < 16; i++) {
    const a = i * 0.3927;
    army.sky.puff(P.DUST, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1, 2.8, 1.4, 1.3, DUST, 0.7, 0, Math.cos(a) * 24, Math.sin(a) * 24, 1);
  }
  ringOut(M.WAVE, x, y, 34, 1.1, c, 0.9);
  ringOut(M.WAVE, x, y, 20, 0.7, [1, 1, 1], 0.7);
  jolt(x, y, 0.55);
  if (army.lost.length < 4) army.lost.push({ x, y, c, t: army.t });
}
function ruins(r, dt) {
  // smoke from damaged buildings, guns without power, and what is left of trucks
  const A = army,
    F = A.sky;
  wreck(A, r, dt, A.col[r.o ?? 1] || A.col[1], { thing, jolt });
  for (const b of r.b) {
    if (b.trap || b.down) continue;
    const half = b.hp > 0 && b.hp < b.max / 2 && r.way;
    if (b.hp <= 0) b.gone = (b.gone || 0) + dt;
    if (half || (b.hp <= 0 && b.gone < 6)) {
      b.puff = (b.puff ?? (b.n % 5) * 0.09) - dt;
      if (b.puff <= 0) {
        b.puff = b.hp < b.max / 4 ? 0.34 : 0.5;
        const a = (b.n * 5 + A.t * 3) % TAU,
          x = b.x + Math.cos(a) * 3,
          y = b.y + Math.sin(a) * 3;
        F.puff(P.SMOKE, x, y, b.hp > 0 ? 8 : 3, 2.6, 1.6, 1.9, DARK, 0.55, 0, 1.6, 0.8, 9);
        if (b.hp > 0 && b.hp < b.max / 4) F.puff(P.FIRE, x, y, 5, 2, 0.6, 0.55, HOT, 0.9, 0, 0, 0, 6);
      }
    }
    if (b.hp > 0 && b.dark > r.time) {
      // no power: a dark patch where the light was, sparks now and then
      A.floor.put(M.DARK, b.x, b.y + 5, 17, 17, 0, BLACK, 0.55, 0, 0, true);
      b.zap = (b.zap ?? 0) - dt;
      if (b.zap <= 0) {
        b.zap = 0.25 + (wob(A.t + b.n) + 0.5) * 0.9;
        const x = b.x + wob(A.t) * 8,
          y = b.y + wob(A.t * 3) * 8;
        zap(x, y, 8);
        ringOut(M.LIT, x, y + 6, 9, 0.16, VOLT, 0.9, true);
        F.puff(P.SMOKE, b.x, b.y, 8, 1.5, 1.6, 1.5, GREY, 0.4, 0, 1.4, 0.7, 6);
      }
    }
  }
  for (const w of A.wrecks) {
    // flames at first, then only smoke
    const old = A.t - w.t,
      hot = clip((11 - old) / 4, 0, 1),
      b = w.big * VBIG.value;
    if (hot) A.floor.put(M.LIT, w.x, w.y, 11 * b, 11 * b, 0, [1, 0.5, 0.16], hot * (0.6 + 0.25 * Math.sin(A.t * 17 + w.x) * Math.sin(A.t * 11)));
    if ((w.next -= dt) > 0) continue;
    w.next = hot ? 0.11 : 0.7;
    w.n = (w.n || 0) + 1;
    if (!hot || w.n % 3 === 0) F.puff(P.SMOKE, w.x + wob(A.t) * 2, w.y + wob(A.t * 2) * 2, hot ? 6 : 2.5, (hot ? 2 : 1.5) * b, 1.9, hot ? 2.6 : 2.1, DARK, hot ? 0.6 : 0.42, 0, 1.6, 0.8, 8);
    if (hot) F.puff(P.FIRE, w.x + wob(A.t * 5) * 3 * b, w.y + wob(A.t * 7) * 3 * b, 2.4, (1.7 + 1.1 * (w.n % 2)) * b * (0.5 + 0.5 * hot), 0.1, 0.55, w.n % 2 ? HOT : EMBER, 1, 0, 0.8, 0.4, 10);
  }
  for (const f of A.lost) {
    // it tips over beside them, the cloth away from the body
    const e = Math.min(1, (A.t - f.t + 0.25) / 0.6),
      s = 3 * BIG.value,
      tipped = -e * e * 1.47;
    thing('standard', f.x + 2.6 * BIG.value, f.y + s * 0.5 * e, 0.3 + 1.1 * s * Math.cos(tipped), s * clip((A.t - f.t) * 9, 0.1, 1), Math.PI - 0.35, 0, tipped, e, f.c);
  }
}
function zap(x, y, z) {
  const F = army.sky;
  F.puff(P.FIRE, x, y, z, 2.2, 0.3, 0.12, VOLT, 0.95);
  for (let i = 0; i < 5; i++) F.puff(P.MOTE, x, y, z, 0.5, 0, 0.45 + i * 0.05, VOLT, 1, i * 0.02, wob(x + i * 3) * 22, wob(y + i * 5) * 22, 3 - i * 2);
}

// ---------- shots ----------
function tip(u, m) {
  // the end of their gun, exactly where it is drawn
  const q = army.sq[u.id],
    g = u.g || 0,
    L = TIP[u.k === 'ice' ? `ice${g}` : m ? m.kind : u.k] || TIP.goon,
    c = m && m.pile,
    s = (c ? c.size : 2.05) * (c ? c.big.value : BIG.value);
  if (!m) return [q.x, q.y, 3];
  let a = m.a,
    x = L[0] * s,
    y = L[2] * s;
  if (u.k === 'ice') {
    // the turret turns on its own
    const o = PIVOT[g] * s,
      e = m.look,
      f = x - o;
    x = o + f * Math.cos(e);
    y = -f * Math.sin(e);
  }
  const C = Math.cos(a),
    N = Math.sin(a);
  return [m.x + x * C + y * N, m.y + x * N - y * C, (L[1] - 0.43 * m.kn) * s + (u.k === 'drone' ? FLY : 0.12)];
}
const BEAT = { goon: 0.9, sparky: 0.85, pirate: 0.8, drone: 0.8, rocket: 1.1, ice: 1, boss: 0.8 }; // everybody up fires once before the squad's next shot, in this many seconds
function onWall(r, x, y) {
  for (const w of r.w) {
    if (w.hp <= 0) continue;
    const dx = w.x2 - w.x1,
      dy = w.y2 - w.y1,
      t = clip(((x - w.x1) * dx + (y - w.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    if (Math.hypot(w.x1 + dx * t - x, w.y1 + dy * t - y) < 1.6) return true;
  }
  return false;
}
export function shot(s) {
  const A = army;
  if (!A) return;
  if (s.n !== undefined) {
    gunShot(s);
    return;
  }
  const u = A.r.u[s.u];
  if (!u) return;
  const q = know(u),
    on = s.v !== undefined && s.v >= 0 && A.r.u[s.v] ? know(A.r.u[s.v]) : null;
  if (s.heal) {
    nurse(u, q, s);
    return;
  }
  if (on) {
    const d = Math.hypot(s.X - s.x, s.Y - s.y) || 1;
    on.hx = (s.X - s.x) / d;
    on.hy = (s.Y - s.y) / d;
  } else if (Math.hypot(s.X - s.x, s.Y - s.y) < 13 && u.k !== 'drone' && onWall(A.r, s.X, s.Y)) {
    // breaking a wall by hand
    q.work = A.t + 1.3;
    for (let i = 0; i < 3; i++) {
      const w = 0.1 + i * 0.25,
        x = s.X + wob(A.t + i) * 3,
        y = s.Y + wob(A.t * 2 + i) * 3;
      A.sky.puff(P.FIRE, x, y, 1.6, 0.8, 0.3, 0.1, FLASH, 0.9, w);
      A.sky.puff(P.DUST, x, y, 1.2, 1, 1.5, 0.6, DUST, 0.5, w, 0, 0, 3);
      A.sky.puff(P.DIRT, x, y, 2, 0.4, 0, 0.7, GREY, 1, w, wob(i + A.t) * 12, wob(i * 3 + A.t) * 12, 9);
    }
    if (u.k !== 'ice' && u.k !== 'rocket' && u.k !== 'pirate') return;
  }
  // everyone still up in the squad fires, one after the other, not all on the same beat
  const n = q.up || 1,
    from = Math.floor(A.t * 7 + u.id);
  for (let i = 0; i < n; i++) fire(s, u, alive(q, from + i * 3 + (n % 3 ? 0 : Math.floor(i / (n / 3)))), on, n > 1 ? ((i + 0.5 + wob(from + i * 1.7) * 0.8) / n) * (BEAT[u.k] || 0.8) : 0, n);
  if (n < 2) return;
  // their guns light up the ground, and the smoke hangs about for a moment
  const a = Math.atan2(s.Y - s.y, s.X - s.x),
    f = q.reach * 0.7;
  ringOut(M.LIT, q.cx + Math.cos(a) * 4, q.cy + Math.sin(a) * 4, 12 * VBIG.value, 0.22, [1, 0.66, 0.3], 0.42);
  for (let i = -1; i < 2; i += 2) A.sky.puff(P.SMOKE, q.cx + Math.cos(a) * f - Math.sin(a) * i * f * 0.5, q.cy + Math.sin(a) * f + Math.cos(a) * i * f * 0.5, u.k === 'drone' ? FLY : 4, 1.5 * VBIG.value, 1.5, 1.5, GREY, 0.27, 0.06, Math.cos(a) * 4, Math.sin(a) * 4, 2);
}
function flash(p, c, n, w, t) {
  w *= VBIG.value;
  army.sky.puff(P.FIRE, p[0] + c * w * 0.3, p[1] + n * w * 0.3, p[2], w * 0.85, 0.5, 0.1, FLASH, 1, t);
  army.sky.shot(p[0], p[1], p[2], p[0] + c * w * 1.9, p[1] + n * w * 1.9, p[2], 0.1, w * 1.9, w * 0.5, FLASH, t, 0, 1);
}
function fire(s, u, m, on, wait, many) {
  const A = army,
    F = A.sky,
    k = u.k,
    g = u.g || 0;
  if (m) m.kick = A.t + wait;
  const p = tip(u, m),
    spread = many > 1 ? 4 : 1.5,
    e = A.t * 7 + u.id + wait * 31,
    o = on && on.up ? alive(on, Math.floor(e * 3)) : null, // one real person over there
    H = s.b !== undefined && !A.r.way ? A.r.b[s.b] : null, // the wall of a building that looks at whoever shoots, not its middle
    h = H ? Math.atan2(p[1] - H.y, p[0] - H.x) : 0,
    X = o ? o.x + wob(e) * 1.6 : H ? H.x + Math.cos(h) * 7.5 - Math.sin(h) * wob(e) * 9 : s.X + wob(e) * spread,
    Y = o ? o.y + wob(e + 5) * 1.6 : H ? H.y + Math.sin(h) * 7.5 + Math.cos(h) * wob(e) * 9 : s.Y + wob(e + 5) * spread,
    Z = o ? (on.u.k === 'drone' ? FLY : 2.6 + wob(e + 2) * 1.6) : H ? 1.5 + (wob(e + 2) + 0.5) * Math.min(9, tall(H.n) * 0.75) : (s.Z ?? 3) + wob(e + 2) * 2,
    d = Math.hypot(X - p[0], Y - p[1]),
    a = Math.atan2(Y - p[1], X - p[0]),
    c = Math.cos(a),
    n = Math.sin(a);
  if (k === 'rocket') {
    flash(p, c, n, 2.4, wait);
    for (let i = 0; i < 3; i++) F.puff(P.SMOKE, p[0] - c * 5, p[1] - n * 5, p[2], 1.5, 1.5, 0.7, GREY, 0.45, wait + i * 0.03, -c * (5 + i * 3), -n * (5 + i * 3), 1.5);
    const T = s.t || d / 50;
    F.shot(p[0], p[1], p[2], X, Y, Z + 1, T, 4, 0.9, HEAT, wait, 2.5);
    trail(p, X, Y, Z + 1, T, 2.5, 0.8, wait);
    burst(X, Y, Z, 1.35, T + wait);
    if (Z < 6) A.floor.scar(M.SCORCH, X, Y, 4.5, 0.85, T + wait);
  } else if (k === 'ice' && g === 2) {
    flash(p, c, n, 4.4, 0);
    for (let i = 0; i < 4; i++) F.puff(P.SMOKE, p[0], p[1], p[2], 1.5, 1.8, 0.9, GREY, 0.45, 0.02, c * (4 + i * 4) + wob(e + i) * 6, n * (4 + i * 4) + wob(e + i + 9) * 6, 2);
    F.puff(P.DUST, m ? m.x : p[0], m ? m.y : p[1], 0.8, 3, 1.3, 0.8, DUST, 0.3, 0, 0, 0, 1);
    const T = s.t || d / 110;
    F.shot(p[0], p[1], p[2], X, Y, Z, T, 6, 0.75, TRACER);
    burst(X, Y, Z, 1.2, T);
    if (Z < 6) A.floor.scar(M.SCORCH, X, Y, 4, 0.8, T);
  } else if (k === 'goon' && g === 0) {
    flash(p, c, n, 1.5, wait); // a shotgun: a spray of pellets
    F.puff(P.SMOKE, p[0] + c * 2, p[1] + n * 2, p[2], 0.8, 1.4, 0.5, GREY, 0.4, 0.03 + wait, c * 4, n * 4, 2);
    for (let i = 0; i < 2; i++) F.shot(p[0], p[1], p[2], X + wob(e + i) * 5, Y + wob(e + i + 5) * 5, Z + wob(e + i) * 3, d / 130, 3, 0.2, TRACER, wait);
    hitAt(X, Y, Z, wait + d / 130, on);
  } else {
    const N = k === 'ice' ? 4 : k === 'sparky' ? 1 : k === 'boss' && m && !m.i ? 1 : 2, // a burst of two, a real shot from a rifle
      W = k === 'sparky' ? 1.7 : k === 'ice' ? 2.5 : k === 'boss' ? 1.9 : 1.3,
      L = k === 'sparky' ? 15 : k === 'ice' ? 9 : 7,
      fast = k === 'sparky' ? 220 : 120;
    for (let i = 0; i < N; i++) {
      const t = wait + i * 0.085;
      flash(p, c, n, W, t);
      F.shot(p[0], p[1], p[2], X + wob(e + i) * (N > 2 ? 4 : 1), Y + wob(e + i + 5) * (N > 2 ? 4 : 1), Z, d / fast, L, k === 'ice' ? 0.42 : 0.25, TRACER, t);
      if (i < 2) hitAt(X + wob(e + i * 3) * 2, Y + wob(e + i * 5) * 2, Z, t + d / fast, on);
    }
    if (k === 'sparky') F.puff(P.SMOKE, p[0], p[1], p[2], 0.7, 1.5, 0.7, GREY, 0.4, 0.04 + wait, c * 3, n * 3, 2);
  }
}
function trail(p, X, Y, Z, T, up, w, wait = 0) {
  // the smoke a rocket leaves, laid out ahead of time
  const n = Math.min(14, Math.ceil(T / 0.05));
  for (let i = 0; i < n; i++) {
    const e = i / n;
    army.sky.puff(P.SMOKE, p[0] + (X - p[0]) * e, p[1] + (Y - p[1]) * e, p[2] + (Z - p[2]) * e + up * 4 * e * (1 - e), w, 1.6, 0.8, GREY, 0.42, wait + T * e, 0, 0, 1.5);
  }
}
function hitAt(X, Y, Z, t, on) {
  // a bullet: a spark on steel, a kick of dirt in front of people
  const F = army.sky;
  const w = VBIG.value;
  F.puff(P.FIRE, X, Y, Z, 1.15 * w, 0.5, 0.1, FLASH, 1, t);
  F.puff(P.DUST, X, Y, on ? 0.4 : Z, 1 * w, 2, 0.5, DUST, 0.6, t + 0.02, 0, 0, 4.5);
}
function nurse(u, q, s) {
  // patching somebody up: the medics go and kneel by them
  const A = army;
  let best = null,
    b = 14;
  for (const o of A.sq) {
    if (!o || o === q || !o.up || o.u.side !== u.side) continue;
    const d = Math.hypot(o.u.x - s.X, o.u.y - s.Y);
    if (d < b) {
      b = d;
      best = o;
    }
  }
  if (best) q.care = best;
  q.nurse = A.t + 1.6;
  const m = best && alive(best, Math.floor(A.t * 5)),
    x = m ? m.x : s.X,
    y = m ? m.y : s.Y;
  for (let i = 0; i < 2; i++) A.sky.puff(P.PLUS, x + wob(A.t + i) * 3, y + wob(A.t * 3 + i) * 3, 6 + i, 0.75 * BIG.value, 0.15, 0.9, WHITEST, 0.95, i * 0.14, 0, 0, 5);
}
function gunShot(s) {
  // a gun of the base
  const id = `r${s.n}`,
    G = muzzle(id),
    a = Math.atan2(s.Y - s.y, s.X - s.x),
    c = Math.cos(a),
    n = Math.sin(a),
    F = army.sky;
  aim(id, a, 1);
  const p = G ? [G.x + c * 9, -G.z + n * 9, G.y + 1] : [s.x + c * 3, s.y + n * 3, s.z || 14],
    d = Math.hypot(s.X - p[0], s.Y - p[1]);
  for (const q of army.sq)
    if (q && q.up && Math.abs(q.x - s.X) < 6 && Math.abs(q.y - s.Y) < 6) {
      q.hx = c;
      q.hy = n;
    }
  if (s.big) {
    burst(p[0], p[1], p[2] - 1, 0.9);
    F.shot(p[0], p[1], p[2], s.X, s.Y, 1, 0.75, 3, 1.3, [0.25, 0.22, 0.2, 1], 0, 34);
    trail(p, s.X, s.Y, 1, 0.75, 34, 0.9);
    burst(s.X, s.Y, 1, 2, 0.75);
    army.floor.scar(M.CRATER, s.X, s.Y, 5, 1, 0.75);
    if (army.late.length < 12) army.late.push({ x: s.X, y: s.Y, R: 9, t: army.t + 0.75 });
    return;
  }
  const big = G || s.type === 'shell';
  F.puff(P.FIRE, p[0] + c, p[1] + n, p[2], big ? 3.4 : 1.8, 0.3, 0.1, FLASH);
  F.shot(p[0], p[1], p[2], p[0] + c * (big ? 8 : 4), p[1] + n * (big ? 8 : 4), p[2], 0.08, big ? 8 : 4, big ? 1.7 : 0.8, FLASH, 0, 0, 1);
  if (big) for (let i = 0; i < 3; i++) F.puff(P.SMOKE, p[0], p[1], p[2], 1.5, 1.7, 0.8, GREY, 0.45, 0.03, c * (4 + i * 5), n * (4 + i * 5), 2);
  const T = d / (big ? 170 : 200),
    Z = s.Z ?? 3;
  F.shot(p[0], p[1], p[2], s.X, s.Y, Z, T, big ? 7 : 9, big ? 0.85 : 0.35, big ? HEAT : TRACER);
  if (big) {
    F.puff(P.FIRE, s.X, s.Y, Z, 2.3, 0.4, 0.12, FLASH, 1, T);
    for (let i = 0; i < 3; i++) F.puff(P.DUST, s.X, s.Y, 1, 1.5, 1.6, 0.6, DUST, 0.55, T, wob(s.X + i) * 14, wob(s.Y + i) * 14, 6);
  } else hitAt(s.X + wob(army.t) * 4, s.Y + wob(army.t * 3) * 4, Z, T, 1);
}

// ---------- what happened this step ----------
export function ev(e, r) {
  const A = army;
  if (!A) return;
  A.r = r;
  const u = e.u !== undefined ? r.u[e.u] : null,
    q = u && know(u),
    c = A.col[u ? u.o : (e.o ?? 0)] || A.col[0];
  if (!q && ['wake', 'break', 'steady', 'flank', 'up', 'turn'].includes(e.k)) return;
  if (e.k === 'drop') {
    if (q && !(q.land >= 0)) {
      q.land = A.t;
      for (const m of q.men) m.set = 0;
    }
    for (let i = 0; i < 6; i++) A.sky.puff(P.DUST, e.x + Math.sin(i * 1.05) * 4, e.y + Math.cos(i * 1.05) * 4, 0.8, 1.9, 1.4, 0.9, DUST, 0.5, 0, Math.sin(i * 1.05) * 9, Math.cos(i * 1.05) * 9, 1.5);
  } else if (e.k === 'wake') q.pop = Math.min(q.pop, 0.4);
  else if (e.k === 'break') q.flag = (alive(q, 1) || {}).i;
  else if (e.k === 'steady') {
    q.flag = -1;
    ringOut(M.WAVE, q.cx, q.cy, 16, 0.6, c, 0.8);
  } else if (e.k === 'flank') q.flank = A.t;
  else if (e.k === 'up') {
    let n = e.n || 1;
    for (let i = q.men.length - 1; i >= 0 && n > 0; i--) {
      const m = q.men[i];
      if (!m.dead || m.back) continue;
      if (m.lie >= 0) rise(m.pile, m);
      m.away = false;
      m.back = 0.001;
      m.v = m.st = m.kn = m.arm = 0;
      q.line.push(m);
      q.up++;
      n--;
      A.sky.puff(P.PLUS, m.x, m.y, 4, 0.9 * BIG.value, 0.15, 1.1, WHITEST, 1, 0, 0, 0, 5);
    }
    ranks(q);
  } else if (e.k === 'boss') {
    ringOut(M.WAVE, e.x, e.y, 30, 0.9, c, 0.9);
    A.sky.puff(P.FIRE, e.x, e.y, 5, 7, 0.4, 0.3, FLASH, 0.5);
  } else if (e.k === 'horn') ringOut(M.WAVE, e.x, e.y, e.R || 40, 1, c, 1);
  else if (e.k === 'bomb') {
    const R = e.R || 11;
    blast(e.x, e.y, R);
    after(e.x, e.y, R);
    A.floor.scar(M.CRATER, e.x, e.y, R * 0.75);
  } else if (e.k === 'turn') {
    // an ally turns on you: red under their feet for a while, and their banner whips round
    q.pop = 0.15;
    q.flank = A.t + 1.5;
    for (let i = 0; i < 3; i++) ringOut(M.WAVE, q.cx, q.cy, 16 + i * 8, 0.6 + i * 0.3, RED, 1);
  } else if (e.k === 'dark') {
    zap(e.x, e.y, 8);
    zap(e.x + 3, e.y - 2, 10);
    ringOut(M.LIT, e.x, e.y, 22, 0.3, VOLT, 0.7);
  } else if (e.k === 'light') ringOut(M.LIT, e.x, e.y, 26, 0.7, [1, 0.9, 0.6], 0.8);
}

// ---------- what comes out of the sky: planes with their bombs, and a crate under a parachute ----------
const STICK = 0.25; // OURS: seconds between two bombs, until we have seen two of them land
const PLANES = { duster: [11.5, 24, 78], jet: [12.5, 30, 130] }; // half its size in metres, how low it comes, how slow it may go
function thing(kind, x, y, z, size, yaw, pitch, roll, open, c, glow = 0) {
  let b = army.props.get(kind);
  if (!b) army.props.set(kind, (b = batch(model(kind), PROP, room(kind) || (kind === 'flag' ? 26 : 12), prop(), kind === 'duster' || kind === 'jet' || kind === 'chute' ? 13 : 10)));
  if (b.n >= b.room) return;
  const { at, rot, icol } = b.a,
    j = b.n++ * 4;
  at[j] = x;
  at[j + 1] = z;
  at[j + 2] = -y;
  at[j + 3] = size;
  rot[j] = yaw;
  rot[j + 1] = pitch;
  rot[j + 2] = roll;
  rot[j + 3] = open;
  icol[j] = c[0];
  icol[j + 1] = c[1];
  icol[j + 2] = c[2];
  icol[j + 3] = glow;
}
function called(r, now) {
  // a power that has just been used: remember it, because its plane is still in the air after it is over
  const A = army;
  for (const c of r.cast || []) {
    if (c.k === 'rally' || A.air.some((p) => p.k === c.k && p.was === c.at && p.x === c.x && p.y === c.y)) continue;
    let g = c.g ?? 0;
    if (c.g === undefined) for (const u of r.u) if (u.side === c.side && u.o === c.o) g = Math.max(g, u.g || 0);
    const hit = A.t + c.hit - now,
      T = Math.max(0.6, c.hit - now + STICK * 2),
      kind = g > 1 ? 'jet' : 'duster';
    A.air.push({ k: c.k, was: c.at, x: c.x, y: c.y, a: c.a || 0, R: c.R, o: c.o, kind, hit, mid: hit + STICK * 2, from: A.t, to: hit + (c.end - c.hit), n: 0, gap: STICK, first: 0, next: 0, tips: [], v: clip((cam.d * 0.62 + 90) / T, PLANES[kind][2], 300) });
    if (A.air.length > 8) A.air.shift();
  }
}
const way = { x: 0, y: 0, z: 0, a: 0, roll: 0, pitch: 0 };
function flight(p, t, side = 0, back = 0) {
  // where a plane is: straight and low over the target, then up and away in a bend
  const e = t - p.mid - back / p.v,
    [, low] = PLANES[p.kind],
    w = 0.42,
    o = Math.max(0, e - 0.55),
    far = Math.max(0, Math.abs(e) - 0.7),
    s = p.v * Math.min(e, 0.55),
    b = o * w,
    fx = s + (p.v / w) * Math.sin(b),
    fy = (p.v / w) * (1 - Math.cos(b)) + side,
    c = Math.cos(p.a),
    n = Math.sin(p.a);
  way.x = p.x + fx * c - fy * n;
  way.y = p.y + fx * n + fy * c;
  way.z = low + (e < 0 ? 15 : 24) * far * far * 0.55;
  way.a = p.a + b;
  way.roll = Math.min(1, o * 1.6) * 0.75;
  way.pitch = clip((e < 0 ? -0.16 : 0.3) * far, -0.24, 0.4);
  return way;
}
function planes(dt) {
  const A = army,
    F = A.sky,
    big = VBIG.value;
  let keep = 0;
  for (const p of A.air) {
    const c = A.col[p.o] || GOLD,
      t = A.t;
    if (p.k === 'patch') {
      crate(p, t, dt, c, big);
      if (t < p.to + 0.5) A.air[keep++] = p;
      continue;
    }
    if (t > p.mid + 4) continue;
    A.air[keep++] = p;
    const two = p.kind === 'jet',
      size = PLANES[p.kind][0] * big;
    for (let i = 0; i < (two ? 2 : 1); i++) {
      const w = flight(p, t, i ? -26 * big : 0, i ? 30 * big : 0);
      thing(p.kind, w.x, w.y, w.z, size, w.a, w.pitch, w.roll + wob(t * 0.5) * 0.02, 0, c);
      A.floor.put(M.PLANE, w.x + w.z * 0.45, w.y + w.z * 0.31, size, size, w.a, BLACK, 0.5 * clip(1.4 - w.z / 90, 0.1, 1), two ? 1 : 0, 0, true);
      // vapour from the wing tips, and what the engines blow out
      const C = Math.cos(w.a),
        N = Math.sin(w.a),
        s = size * (two ? 0.6 : 0.93);
      for (const e of [0, 1]) {
        const h = (e ? 1 : -1) * s * Math.cos(w.roll),
          x = w.x - C * size * 0.1 - N * h,
          y = w.y - N * size * 0.1 + C * h,
          z = w.z - (e ? 1 : -1) * s * Math.sin(w.roll),
          o = (p.tips[i * 2 + e] ||= [x, y, z]);
        if (Math.hypot(x - o[0], y - o[1]) < 5) continue;
        F.shot(o[0], o[1], o[2], x, y, z, two ? 0.9 : 0.7, 1, two ? 0.5 : 0.42, VAPOUR, 0, 0, 2);
        o[0] = x;
        o[1] = y;
        o[2] = z;
      }
      if (two)
        for (const e of [-1, 1]) {
          // the flame behind each engine, longer once they pull away
          const x = w.x - C * size * 0.88 - N * size * 0.075 * e,
            y = w.y - N * size * 0.88 + C * size * 0.075 * e,
            l = (t > p.mid ? 1 : 0.35) * size;
          F.shot(x, y, w.z, x - C * l, y - N * l, w.z - l * w.pitch, 0.045, 1, size * 0.07, HEAT, 0, 0, 1);
        }
    }
    // the stick of bombs, each let go a little before its own spot
    const C = Math.cos(p.a),
      N = Math.sin(p.a);
    for (let i = p.n; i < 5; i++) {
      const s = (i - 2) * (p.R / 2),
        land = p.hit + i * p.gap,
        go = Math.min(land - 0.55, p.mid + (s - 26) / p.v);
      if (t < go || t > land + 0.3) continue;
      const w = flight(p, go),
        q = Math.min(1, (t - go) / (land - go));
      thing('bomb', w.x + (p.x + C * s - w.x) * q, w.y + (p.y + N * s - w.y) * q, (w.z - 2) * (1 - q * q) + 1, 1.9 * big, p.a, -0.15 - 1.1 * q, t * 3 + i, 0, c);
      A.floor.put(M.SHADE, p.x + C * s, p.y + N * s, 2 + 2.5 * q, 2 + 2.5 * q, 0, BLACK, 0.2 + 0.35 * q);
    }
  }
  A.air.length = keep;
}
function crate(p, t, dt, c, big) {
  // first aid: swings down under a parachute, bumps, falls open
  const A = army,
    F = A.sky,
    size = 3.1 * big,
    fall = Math.max(0.3, p.hit - p.from),
    q = clip((t - p.from) / fall, 0, 1),
    since = t - p.hit,
    z = (1 - q) * 78,
    sway = Math.sin(t * 2.6) * 0.16 * (1 - q * 0.6),
    gone = clip((p.to + 0.5 - t) * 2.5, 0, 1),
    x = p.x + sway * 9 * (1 - q),
    y = p.y + Math.cos(t * 2.1) * 1.2 * (1 - q);
  const hop = since > 0 && since < 0.3 ? Math.sin((since / 0.3) * Math.PI) * 1.3 : 0;
  thing('crate', x, y, z + hop, size * gone, 0.5 + sway, sway * 0.6, sway * 0.5, clip(since * 1.7 - 0.35, 0, 1), c);
  const fold = clip(since * 1.3, 0, 1);
  if (since < 1.6) thing('chute', x, y, z + size * 1.35 * (1 - fold) + 0.4, 7.4 * big * (1 - 0.35 * fold) * clip((1.6 - since) * 3, 0, 1) * Math.min(1, q * 7), sway, sway * 1.2, sway, fold, c);
  A.floor.put(M.SHADE, x + z * 0.45, y + z * 0.31, size * (1 + 1.1 * (1 - q)), size * (1 + 1.1 * (1 - q)), 0, BLACK, (0.2 + 0.35 * q) * gone, 0, 0, z > 6);
  if (since > 0.1 && t < p.to && (p.next -= dt) <= 0) {
    // green motes and little crosses going up out of the circle
    p.next = 0.07;
    const a = wob(t * 1.3) * TAU,
      d = Math.sqrt(wob(t * 2.7) + 0.5) * p.R * 0.94;
    F.puff(P.MOTE, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0.5, 0.55 * big, 0.1, 1.3, LIME, 0.75, 0, 0, 0, 7);
  }
}

// ---------- powers, orders and rings on the ground ----------
function glims() {
  const A = army;
  let n = 0;
  for (const g of A.glim) {
    const e = (A.t - g.t) / g.life;
    if (e >= 1) continue;
    A.glim[n++] = g;
    if (g.kind === M.WAVE) A.floor.put(M.WAVE, g.x, g.y, g.R, g.R, 0, g.c, g.al, 0.1 + 0.9 * (1 - (1 - e) * (1 - e)));
    else A.floor.put(g.kind, g.x, g.y, g.R, g.R, 0, g.c, g.al * (1 - e), 0, 0, g.top);
  }
  A.glim.length = n;
  while (A.late.length && A.t >= A.late[0].t) {
    const l = A.late.shift();
    after(l.x, l.y, l.R);
  }
}
function casts(r, now) {
  const F = army.floor;
  for (const c of r.cast || []) {
    const col = army.col[c.o] || GOLD;
    if (c.k === 'strike' && now < c.hit + 1) F.put(M.STRIP, c.x, c.y, c.R + 9, 9, c.a, c.side === mine(r) ? col : RED, clip((c.hit + 1 - now) * 2, 0, 1), 0, 0, true);
    else if (c.k === 'patch' && now < c.end) F.put(M.PATCH, c.x, c.y, c.R, c.R, 0, LIME, 0.9 * clip((c.end - now) * 2, 0, 1) * (now < c.hit ? 0.55 : 1), now < c.hit ? 0 : 1);
    else if (c.k === 'rally' && now < c.hit + 0.6) F.put(M.WAVE, c.x, c.y, c.R, c.R, 0, col, 1, clip((now - c.at) / Math.max(0.5, c.hit - c.at || 1), 0.05, 1));
  }
}
const mine = (r) => {
  // which side you are on
  if (HOMEFIGHT) return 1;
  for (const u of r.u) if (own(u) === 0) return u.side || 0;
  return r.o === 0 ? 1 : 0;
};
function towards(q, X, Y, R, c, al, w) {
  // a line of dashes from a squad to where it was sent, with an arrow head. R = how far before the middle it stops
  const F = army.floor,
    px = view.px.value,
    a = Math.atan2(Y - q.cy, X - q.cx),
    C = Math.cos(a),
    N = Math.sin(a),
    d = Math.hypot(X - q.cx, Y - q.cy),
    from = q.reach + px * 8,
    to = d - R - px * 9;
  if (to - from > px * 6) F.put(M.LINE, q.cx + (C * (from + to)) / 2, q.cy + (N * (from + to)) / 2, (to - from) / 2, px * w, a, c, al, 0, 0, true);
  if (d > R + px * 10) F.put(M.HEAD, q.cx + C * (d - R - px * 4), q.cy + N * (d - R - px * 4), px * 9, px * 8, a, c, al, 0, 0, true);
}
function orders(r) {
  const A = army,
    F = A.floor,
    { sel, to, aim: power } = A.m,
    px = view.px.value,
    seen = [];
  const at = (x, y, n, v) => {
    // a building, a squad or a spot: where it is and how much room its ring takes
    if (n !== undefined && n !== null && r.b[n]) return [r.b[n].x, r.b[n].y, 13, 1];
    const o = v !== undefined && v !== null && v >= 0 && A.sq[v];
    if (o) return [o.cx, o.cy, o.reach + 3 * BIG.value, 1];
    return [x, y, px * 21, 0];
  };
  const ids = A.m.all ? r.u.filter((u) => own(u) === A.m.me).map((u) => u.id) : sel,
    many = ids.length > 4; // thinner lines, or the map disappears under them
  for (const id of ids) {
    const u = r.u[id],
      q = A.sq[id];
    if (!u || !q || !q.up || u.st === 'run' || u.st === 'gone') continue;
    const o = to || (u.ord && u.ord.k === 'hit' ? { n: u.ord.n, u: u.ord.u } : u.ord);
    if (!o) continue;
    const [X, Y, R, hit] = at(o.x, o.y, o.n, o.u),
      c = hit ? RED : GOLD;
    if (X === undefined) continue;
    towards(q, X, Y, R, c, many ? 0.75 : 1, many ? 2.6 : 3.6);
    const key = `${Math.round(X)},${Math.round(Y)}`;
    if (seen.includes(key)) continue;
    seen.push(key);
    if (hit) F.put(M.TARGET, X, Y, R * 1.25, R * 1.25, 0, RED, 1, 0, 0, true);
    else F.put(M.FEET, X, Y, px * 21, px * 21, ids.length > 1 ? Math.PI / 2 : Math.atan2(Y - q.cy, X - q.cx), GOLD, 1, 0, 0, true);
  }
  if (!power) return;
  const c = power.no ? RED : power.k === 'patch' ? LIME : GOLD;
  if (power.k === 'strike') F.put(M.STRIP, power.x, power.y, power.R + 9, 9, power.a || 0, c, 1, 0, 0, true);
  else if (power.k === 'patch') F.put(M.PATCH, power.x, power.y, power.R, power.R, 0, c, 1, 0, 0, true);
  else F.put(M.AURA, power.x, power.y, power.R, power.R, 0, c, 1, 0, 0, true);
}
function plates(r, dt) {
  // the ground a squad stands on, so you can tell one from the next in a crowd
  const A = army,
    F = A.floor;
  for (const q of A.sq) {
    if (!q || !q.up || q.u.st === 'gone') continue;
    const u = q.u,
      truck = u.k === 'ice',
      big = (q.rig ? VBIG : BIG).value,
      m = q.men[0],
      picked = A.m.sel.includes(u.id) || A.m.hot === u.id || (A.m.all && own(u) === A.m.me) ? 1 : 0;
    q.sel += (picked - q.sel) * Math.min(1, dt * 9);
    const pad = view.px.value * 5,
      C = Math.cos(q.fa),
      N = Math.sin(q.fa),
      hx = truck ? 6.6 * big : q.hx0 + (q.rig ? 3.1 : 1.5) * big,
      hy = truck ? 3.4 * big : q.hy0 + (q.rig ? 2 : 1.35) * big,
      x = truck ? m.x + Math.cos(m.a) * big : q.x + q.mf * C - q.ms * N,
      y = truck ? m.y + Math.sin(m.a) * big : q.y + q.mf * N + q.ms * C;
    F.put(M.PLATE, x, y, hx + pad, hy + pad, truck ? m.a : q.fa, q.col, q.rig === 3 ? q.sel : u.st === 'run' ? 0.4 : 1, q.sel, clip(1 - (A.t - q.flank) * 2, 0, 1));
    if (q.boss) F.put(M.AURA, q.cx, q.cy, u.R || AURA, u.R || AURA, 0, q.col, u.st === 'run' ? 0.2 : 0.55);
    if (q.fire > 0.05) F.put(M.GLOW, q.cx, q.cy, (hx + 2) * 1.35, (hy + 2) * 1.35, q.fa, [1, 0.45, 0.1], 0.5 * q.fire, u.id);
  }
}

// ---------- banners: one over every squad, never in a heap ----------
const v3 = new THREE.Vector3(),
  SIGN = [0.55, 0.85, 1],
  LIST = [];
function flags(r, dt) {
  const A = army,
    B = A.flags,
    W = world.size.w,
    H = world.size.h,
    side = mine(r);
  B.begin();
  LIST.length = 0;
  for (const q of A.sq) {
    if (!q) continue;
    const u = q.u,
      here = q.up > 0 && u.st !== 'gone';
    q.show += ((here ? 1 : 0) - q.show) * Math.min(1, dt * (here ? 8 : q.boss ? 1.1 : 2.2));
    if (q.show < 0.03 && !here) continue;
    q.pop = Math.min(1, q.pop + dt * 2.6);
    const hp = here ? u.hp / u.max : 0;
    q.was = Math.max(hp, q.was - dt * 0.35);
    q.low += ((here && u.st !== 'run' ? clip((38 - (u.mor ?? 100)) / 30, 0, 1) : 0) - q.low) * Math.min(1, dt * 4);
    q.top = q.rig === 3 ? FLY + 3.2 : q.rig ? 3.4 * 1.9 * VBIG.value : (q.boss ? 2.5 * 2.75 : 2.35 * 2.05) * BIG.value;
    v3.set(q.cx, q.top, -q.cy).project(camera);
    q.X = (v3.x * 0.5 + 0.5) * W;
    q.Y = (v3.y * 0.5 + 0.5) * H;
    if (v3.z > 1 || q.X < -40 || q.X > W + 40 || q.Y < -60 || q.Y > H + 20) {
      q.ox = q.oy = 0;
      q.off = true;
      continue;
    }
    q.off = false;
    q.mine = (u.side || 0) === side;
    q.k = (q.boss ? 1.35 : 1) * (q.mine ? 0.8 : 0.66) * (1 + 0.25 * q.sel) * clip(1.14 - view.px.value * 0.6, 0.74, 1); // theirs a little smaller than yours
    const back = Math.exp(-dt * 6);
    q.ox *= back;
    q.oy *= back;
    LIST.push(q);
  }
  // pushed aside, sideways before up and down. Theirs give way more than yours, and yours go up
  for (let n = 0; n < 4; n++)
    for (let i = 0; i < LIST.length; i++)
      for (let j = i + 1; j < LIST.length; j++) {
        const a = LIST[i],
          b = LIST[j],
          w = ((a.k + b.k) * FLAG.w) / 2 + 2,
          h = ((a.k + b.k) * FLAG.h) / 2 + 1;
        let dx = a.X + a.ox - b.X - b.ox,
          dy = a.Y + a.oy - b.Y - b.oy;
        const px = w - Math.abs(dx),
          py = h - Math.abs(dy);
        if (px <= 0 || py <= 0) continue;
        const s = a.mine === b.mine ? 0.5 : a.mine ? 0.3 : 0.7;
        if (px * 1.15 < py || (a.mine === b.mine && Math.abs(dy) < 6)) {
          const e = (dx < 0 || (dx === 0 && i < j) ? -px : px) * 0.5;
          a.ox += e * s * 2 * 0.5;
          b.ox -= e * (1 - s) * 2 * 0.5;
        } else {
          const up = a.mine !== b.mine && Math.abs(dy) < 14 ? (a.mine ? 1 : -1) : dy < 0 ? -1 : 1,
            e = up * py * 0.5;
          a.oy += e * s;
          b.oy -= e * (1 - s);
        }
      }
  for (const q of LIST) {
    const l = Math.hypot(q.ox, q.oy);
    if (l > 95) {
      q.ox *= 95 / l;
      q.oy *= 95 / l;
    }
    if (l > 9) B.put(q.cx, q.cy, q.top, 1, q.ox, q.oy + 2, 0, 0, q.col, 0.85 * q.show, 99, 0, 0, 0, 0, 0, 0);
  }
  LIST.sort((a, b) => a.mine - b.mine || a.sel - b.sel || b.Y + b.oy - a.Y - a.oy);
  for (const q of LIST) {
    const u = q.u,
      down = !q.up,
      shook = Math.abs(A.t - q.flank),
      e = q.pop < 1 ? 1 + 0.5 * Math.sin(q.pop * Math.PI) * (1 - q.pop) * 2 : 1;
    B.put(
      q.cx,
      q.cy,
      q.top,
      q.k * e * (q.pop < 0.25 ? q.pop * 4 : 1),
      q.ox,
      q.oy - (down ? (1 - q.show) * (q.boss ? 44 : 26) : 0),
      u.hp / u.max,
      q.was,
      q.col,
      down ? q.show * q.show : Math.min(1, q.show * 1.2),
      q.boss ? ICON.boss : u.k === 'ice' && (u.g || 0) < 2 ? ICON.truck : ICON[u.k],
      u.st === 'run' ? 2 : u.st === 'hold' ? 1 : 0,
      q.sel,
      q.fire,
      down ? (1 - q.show) * 1.7 : Math.sin(A.t * 2.1 + u.id) * 0.03 * (1 + q.fire * 2) + (shook < 1.2 ? Math.sin(shook * 34) * 0.3 * Math.exp(-shook * 4) : 0), // it rattles when they are hit from the side
      q.low,
      ((u.id * 0.37) % 1) + (q.mine ? 0 : 2), // 2 more for the other side: a red bar
    );
  }
  bars(A, r, B, side === 1);
  // a gun without power says so
  for (const b of r.b) if (b.hp > 0 && b.dark > r.time) B.put(b.x, b.y, 15, 0.9, 0, 0, 1, 1, SIGN, 1, ICON.dark, 3, 0, 0, 0, 0, 0);
  B.end();
}
export function who(px, py, ok = (u) => own(u) === 0, slop = 26) {
  // the squad under a finger: its banner first, then whoever stands closest. ok = which squads count, slop = how many pixels beside them still counts
  if (!army) return -1;
  const y = world.size.h - py;
  let best = -1,
    b = slop;
  for (let i = LIST.length - 1; i >= 0; i--) {
    const q = LIST[i],
      w = (FLAG.w * q.k) / 2 + 6,
      h = FLAG.h * q.k + 6;
    if (!q.up || !ok(q.u)) continue;
    const dx = px - q.X - q.ox,
      dy = y - q.Y - q.oy;
    if (Math.abs(dx) < w && dy > -4 && dy < h) return q.u.id;
    v3.set(q.cx, 2, -q.cy).project(camera);
    const d = Math.hypot((v3.x * 0.5 + 0.5) * world.size.w - px, (v3.y * 0.5 + 0.5) * world.size.h - y) - q.reach / view.px.value;
    if (d < b) {
      b = d;
      best = q.u.id;
    }
  }
  return best;
}

export function draw(r, dt, k) {
  // k = how far we are between the last step of the fight and the next, 0 to 1: everything is drawn gliding from one to the other
  const A = army;
  if (!A) return;
  A.r = r;
  A.t += dt;
  clock.value = A.t;
  if (k === undefined) {
    if (r.time !== A.rt) {
      A.rt = r.time;
      A.k = 0;
    }
    k = A.k = Math.min(1, A.k + dt / STEP);
  }
  const now = r.time - STEP * (1 - k); // the moment you are looking at
  turn(dt);
  BIG.value = clip(1 + (cam.d * clip(700 / Math.max(1, world.size.h), 1, 1.5) - 140) / 240, 1, 2.1); // and on the low screen of a phone held sideways
  VBIG.value = 1 + (BIG.value - 1) / 2;
  view.size.value.set(world.size.w, world.size.h);
  view.px.value = (2 * cam.d * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, world.size.h);
  A.jolt = dt ? Math.max(0, A.jolt * Math.exp(-dt * 4.5) - dt * 0.05) : A.jolt;
  const light = cam.d > 170 || lite.value;
  for (const c of A.crowd.values()) c.n = c.still.length;
  for (const b of A.props.values()) b.n = 0;
  A.floor.begin();
  for (const u of r.u) squad(u, know(u), dt, k, now);
  elbows(dt);
  if (r.way) trucks(A, r, dt, k, { thing, shade, blast, after, ringOut });
  settle();
  plates(r, dt);
  glims();
  called(r, now);
  planes(dt);
  casts(r, now);
  ruins(r, dt);
  orders(r);
  flags(r, dt);
  for (const c of A.crowd.values()) {
    const g = light ? c.far : (c.near ||= twin(c.b, model(c.kind, c.g)));
    if (c.b.m.geometry !== g) c.b.m.geometry = g;
    send(c.b, Math.min(c.lo, c.still.length), Math.max(c.n, c.hi), c.n);
    c.lo = 1e9;
    c.hi = 0;
  }
  for (const b of A.props.values()) send(b, 0, b.n);
  A.sky.end();
  A.floor.end();
  redraw();
}

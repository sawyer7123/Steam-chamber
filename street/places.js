// The real places of the town: every gas station, bar, bank, store and Bitcoin ATM that is really there, as pins you can tap.
// Modelled on Pokémon GO (real spots you drop in on, and hold) with Monopoly's sets and Clash's gems. Every number in here is OURS.
// Where they come from: Overture Maps, one small file for a whole town (places.json), so it all works without a signal. Only storefronts, no homes and no names of people.
import * as M from './map.js';
import { frame } from './sky.js';
import { TOWN, file } from './towns.js';
import * as SND from './sound.js';
import { KIND, PLAY, ORDER, ICON, PIN, EYE, STATE, sheet as atlas } from './places-art.js';
const { THREE, cam, camera, hooks, redraw, scene, uni, where, world, flyTo, groundAt } = M;

// ---------- the numbers ----------
const MIN = 6e4,
  HOUR = 36e5,
  OURS = {
    hold: [3, 4, 5, 6, 8, 10], // how many places you can hold at each house level
    test: 24,
    more: 6, // spots you can buy on top
    spot: 1, // what the first one costs, as a share of what a street of your level holds. Every next one costs that much more
    shut: 30 * MIN, // how long a place is busy after you dropped in
    atm: 4 * HOUR,
    hour: 0.02, // an hour's pay and a visit, as a share of what a street of your level holds (R.loot)
    drop: 0.03,
    full: 8, // hours until a place of yours is full
    set: 3, // that many of one kind pay half more
    rush: 0.6, // the same for an hour off everything you are building
    open: 0.3, // and to have every place open again
    belt: 3, // boosts you can carry into one fight
    trouble: [9 * MIN, 16 * MIN], // of playing, between two lots of trouble
    near: 3000,
  };
// what a visit does for your next fight: n = its name, t = in words, and what fight() in game.js takes
export const GEAR = {
  food: { n: 'Fed crew', t: 'every squad is 6% stronger', w: 1.06 },
  sport: { n: 'Fresh ammo', t: 'every squad is 10% stronger', w: 1.1 },
  store: { n: 'Energy drinks', t: 'everyone on foot is 8% faster', foot: 1.08 },
  gas: { n: 'Full tanks', t: 'trucks and tanks are 15% faster', wheel: 1.15 },
  auto: { n: 'Tow truck on call', t: 'one extra air strike', pow: 'strike' },
  drug: { n: 'First aid bag', t: 'one extra first aid', pow: 'patch' },
  liquor: { n: 'Liquid courage', t: 'one extra rally', pow: 'rally' },
  tech: { n: 'Jammed cameras', t: 'their guns sleep for the first 5 seconds', dark: 5 },
  bar: { n: 'Bar talk', t: 'a third of their guards took the night off', guards: 0.67 },
};
const NOW_ = { build: 'Half an hour off everything you are building', hotel: 'An hour of shield for your street' };

// ---------- loading ----------
let G = null, // what the game lends us (game.js)
  L = [], // every place: { id, k, n, x, y (metres on this map), ax, ay (in the town), b (its block), near }
  BY = new Map(),
  cells = new Map(),
  pts = null,
  U = null,
  ready = false,
  hot = null, // the one we flew to
  only = null, // the one a fight is about
  was = null;
const C = 200,
  key = (x, y) => `${Math.floor(x / C)},${Math.floor(y / C)}`;
export const all = () => L;
export const isReady = () => ready;
export const at = (id) => BY.get(id);
const idle = () => new Promise((r) => setTimeout(r, 16));
export async function load() {
  // only once the map is open and quiet: nothing may make the start slower
  if (ready) return;
  const r = await fetch(file('places.json'));
  if (!r.ok) return;
  const J = await r.json(),
    [mx, my] = where(),
    ids = new Set(),
    A = [];
  for (const k of ORDER) {
    if (!J.k[k]) continue;
    const [names, d] = J.k[k];
    let n = '',
      x = 0,
      y = 0;
    names.split('|').forEach((t, i) => {
      n = t || n;
      x += d[2 * i];
      y += d[2 * i + 1];
      // several in one building: each has a name of its own in the save, and they stand side by side
      let id = `${x}_${y}`,
        w = 0;
      while (ids.has(id)) id = `${x}_${y}_${++w}`;
      ids.add(id);
      const ax = x + 9 * w;
      A.push({ id, k, n, ax, ay: y, x: ax - mx, y: y - my, near: 0, b: undefined, st: 0, i: 0 });
    });
  }
  L = A;
  for (const p of L) BY.set(p.id, p);
  const s = G.s;
  for (const [id, o] of Object.entries((s && s.pl && s.pl.own) || {}))
    if (!BY.has(id) && o.n) {
      // one of yours that is gone from a newer list stays yours
      const p = { id, k: KIND[o.k] ? o.k : 'store', n: o.n, ax: o.x, ay: o.y, x: o.x - mx, y: o.y - my, near: 0, b: undefined, st: 0, i: 0 };
      L.push(p);
      BY.set(id, p);
    }
  await idle();
  // how far to the nearest place that matters more. Zoomed out only those with room around them show (Pokémon GO hides the small ones the same way)
  let t = performance.now();
  const grid = new Map(),
    far = [], // the ones with a lot of room around them: they show from the very top
    g = 400;
  for (const p of L) {
    const a = Math.floor(p.x / g),
      b = Math.floor(p.y / g);
    let m = 1600;
    for (let r = 0; r <= 4 && r * g < m + g; r++)
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : Math.max(1, 2 * r)) {
          const c = grid.get(`${a + i},${b + j}`);
          if (c) for (const q of c) m = Math.min(m, Math.hypot(q.x - p.x, (q.y - p.y) * 0.72));
        }
    if (m >= 1600) {
      m = 5000;
      for (const q of far) m = Math.min(m, Math.hypot(q.x - p.x, (q.y - p.y) * 0.72));
      far.push(p);
    }
    p.near = m;
    const k = `${a},${b}`;
    grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p]);
    if (performance.now() - t > 8) {
      await idle();
      t = performance.now();
    }
  }
  for (const p of L) {
    const k = key(p.x, p.y);
    cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p]);
  }
  await draw();
  ready = true;
  recolour();
  redraw();
  if (!G.raid) G.refresh(); // its button
  blocks();
}
async function blocks() {
  // whose land each of them is on, a few at a time
  let t = performance.now();
  for (const p of L) {
    blockOf(p);
    if (performance.now() - t > 5) {
      await idle();
      while (G.raid) await new Promise((r) => setTimeout(r, 900));
      t = performance.now();
    }
  }
  recolour();
}
let coming = !!TOWN.city; // the far side of a city is still on its way
export function allIn() {
  coming = false;
  if (ready) blocks();
}
const boxes = [];
function blockOf(p) {
  if (p.b !== undefined) return p.b;
  if (M.blockAt) {
    const b = M.blockAt(p.x, -p.y);
    if (b >= 0 || !coming) p.b = b;
    return b;
  }
  const T = world.turf.tiles;
  if (!boxes.length)
    T.forEach((t) => {
      const X = t.ring.map((q) => q[0]),
        Y = t.ring.map((q) => q[1]);
      boxes.push([Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]);
    });
  p.b = -1;
  for (let i = 0; i < T.length; i++) {
    const b = boxes[i];
    if (p.x >= b[0] && p.x <= b[2] && -p.y >= b[1] && -p.y <= b[3] && M.inside(T[i].ring, p.x, -p.y, 0)) return (p.b = i);
  }
  return -1;
}

// ---------- the pins: one drawing for all of them ----------
const top = 11200; // higher up the globe takes over
async function draw() {
  const c = await atlas(),
    T = new THREE.CanvasTexture(c),
    g = new THREE.BufferGeometry(),
    n = L.length,
    P = new Float32Array(n * 3),
    Q = new Float32Array(n * 4);
  L.sort((a, b) => b.y - a.y); // the ones in front are drawn last
  L.forEach((p, i) => {
    p.i = i;
    P.set([p.x, 0.5, -p.y], i * 3);
    Q.set([ORDER.indexOf(p.k), p.near, 0, i], i * 4);
  });
  T.colorSpace = THREE.NoColorSpace;
  T.generateMipmaps = true;
  T.minFilter = THREE.LinearMipmapLinearFilter;
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('q', new THREE.BufferAttribute(Q, 4));
  U = { map: { value: T }, gap: { value: 30 }, px: { value: 40 }, h: { value: 800 }, dpr: { value: 1 }, show: { value: 1 }, wide: { value: 1 }, one: { value: -1 }, hot: { value: -1 }, t: uni.time };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `attribute vec4 q; uniform float gap,px,h,dpr,show,wide,one,hot,t; varying vec2 vC; varying float vA;
      void main(){ vC=q.xz; bool mine=q.z>1.5&&q.z<2.5||q.z>3.5;
        float on=mine?1.:smoothstep(gap*.99,gap*1.01,q.y); on*=smoothstep(12000.,11000.,wide);
        if(one>-.5) on=abs(q.w-one)<.5?1.25:0.; if(hot>-.5&&abs(q.w-hot)<.5) on=1.3; on*=show; vA=min(1.,on);
        float hop=(q.z>3.5||abs(q.w-hot)<.5)?abs(sin(t*3.2+q.w))*.16:0., s=px*on*(mine?1.18:1.);
        vec4 p=projectionMatrix*viewMatrix*vec4(position,1.); p.y+=s*(.47+hop)*2./h*p.w; gl_Position=s<5.?vec4(2.,2.,2.,1.):p; gl_PointSize=s*dpr; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vC; varying float vA; void main(){ vec2 c=gl_PointCoord; vec4 m=texture2D(map,vec2((vC.x+c.x)/${ORDER.length}.,1.-(vC.y+c.y)/${STATE.length}.)); if(m.a<.02) discard; gl_FragColor=vec4(m.rgb,m.a*vA); }`,
  });
  pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 60;
  pts.onBeforeRender = (r) => {
    const o = scale();
    U.gap.value = o.gap;
    U.px.value = o.px;
    U.h.value = innerHeight;
    U.dpr.value = r.getPixelRatio();
    U.wide.value = cam.d;
    U.show.value = shown() ? 1 : 0;
    U.one.value = G.raid && only ? only.i : -1;
    U.hot.value = hot ? hot.i : -1;
  };
  scene.add(pts);
}
const scale = () => {
  // how many metres one pin takes up at this height, and how big it is on the screen
  const m = (2 * cam.d * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight,
    px = Math.max(36, Math.min(58, 60 - (cam.d - 300) / 75)),
    town = G.town(),
    // OURS: this many pixels between two of them, so about six are on a phone and a dozen on a computer. Zoom in and more come up
    apart = innerWidth < 700 || innerHeight < 430 ? 100 : 136;
  return { m, px, gap: m * apart * (town ? 0.85 : 1), hit: town ? 26 : px * 0.5 + 9 };
};
const shown = () => ready && (G.raid ? !!only : !G.hide());
const sees = (p, o = scale()) => mine(p) || p === hot || (p.near > o.gap && cam.d < top);
function paintOne(p, v) {
  if (p.st === v) return false;
  p.st = v;
  if (pts) pts.geometry.attributes.q.array[p.i * 4 + 2] = v;
  return true;
}
function stateOf(s, p, now) {
  const P = st(s),
    o = P.own[p.id];
  if (o) return o.g ? 4 : waiting(s, p, now) >= 0.2 ? 5 : 2;
  if (P.cd[p.id] > now) return 3;
  return holder(s, p) > 0 ? 1 : 0;
}
function recolour(some) {
  // the ones you can see at once. All the others, ten thousand in a city, a little at a time while nobody is moving the map
  const s = G.s;
  if (!ready || !s) return;
  const now = Date.now();
  let n = 0;
  for (const p of some || around(cam.x, cam.y, Math.min(1200, cam.d * 1.2))) n += paintOne(p, stateOf(s, p, now)) ? 1 : 0;
  if (n) fresh();
  if (!some) rest();
}
const fresh = () => {
  pts.geometry.attributes.q.needsUpdate = true;
  redraw();
};
let pass = 0;
async function rest() {
  const me = ++pass; // a newer one takes over
  let n = 0,
    t = 0;
  for (const p of L) {
    if (performance.now() - t > 4) {
      await idle();
      while (M.calmFor && M.calmFor() < 400) await new Promise((r) => setTimeout(r, 120));
      if (me !== pass || !G.s) return void (n && fresh());
      t = performance.now();
    }
    n += paintOne(p, stateOf(G.s, p, Date.now())) ? 1 : 0;
  }
  if (n) fresh();
}
// ---------- their names, when you are close ----------
const box = document.createElement('div');
box.id = 'pzn';
(document.getElementById('world') || document.body).append(box);
const tags = [];
let spot = '';
const prev = hooks.drawn;
hooks.drawn = (now) => {
  prev && prev(now);
  name();
};
function screen(p) {
  const v = name.v;
  v.set(p.x, 0.5, -p.y).project(camera);
  return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight, v.z < 1];
}
function hint() {
  // where the line of advice is. Asking the page for it is slow, so only when it says something else
  const H = document.getElementById('hint'),
    k = H.hidden ? '' : `${innerWidth},${innerHeight},${H.className},${H.textContent}`;
  if (k !== hint.k) ((hint.k = k), (hint.r = k ? H.getBoundingClientRect() : null));
  return hint.r;
}
function name() {
  const on = shown() && !G.raid && cam.d < 900 && G.calm(),
    k = on ? `${cam.x.toFixed(1)},${cam.y.toFixed(1)},${cam.d.toFixed(0)},${cam.a.toFixed(3)}` : '';
  if (k === spot) return;
  spot = k;
  let n = 0;
  if (on) {
    const o = scale(),
      used = [],
      hr = hint(),
      A = around(cam.x, cam.y, Math.max(220, cam.d * 0.9)).filter((p) => sees(p, o));
    A.sort((a, b) => b.near - a.near);
    for (const p of A) {
      if (n > 13) break;
      const [x, y, ok] = screen(p),
        w = Math.min(130, 12 + p.n.length * 6.4) / 2;
      if (!ok || x < 20 || x > innerWidth - 20 || y < 60 || y > innerHeight - 20 || (hr && y > hr.top - 18 && y < hr.bottom)) continue;
      if (used.some((u) => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 19) || hooks.zones.some((z) => x + w > z[0] && x - w < z[2] && y + 18 > z[1] && y < z[3])) continue;
      used.push([x, y, w]);
      const e = (tags[n] ||= box.appendChild(document.createElement('span')));
      if (e.p !== p) ((e.p = p), (e.textContent = p.n));
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,1px)`;
      e.hidden = false;
      n++;
    }
  }
  for (; n < tags.length; n++) tags[n].hidden = true;
}
name.v = new THREE.Vector3();
const around = (x, y, r) => {
  const A = [];
  for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++)
    for (let j = Math.floor((y - r) / C); j <= Math.floor((y + r) / C); j++) {
      const c = cells.get(`${i},${j}`);
      if (c) A.push(...c);
    }
  return A;
};
function under(px, py, near) {
  // the pin under a finger
  const g = groundAt(px, py + 18);
  if (!g) return null;
  const o = scale(),
    R = Math.min(1500, o.m * 130 + 30);
  let best = null,
    m = near ? o.px * 0.5 : o.hit;
  for (const p of around(g.x, g.y, R)) {
    if (!sees(p, o)) continue;
    const [x, y] = screen(p),
      e = Math.hypot(x - px, (y - o.px * 0.55 - py) * 0.85);
    if (e < m) ((m = e), (best = p));
  }
  return best;
}

// ---------- the rules ----------
const own0 = () => ({ own: {}, cd: {}, b: {}, more: 0, n: 0, hi: 0, h: [], on: 0, tr: 0, run: null, hs: {}, lg: '' }); // hs: your best and your level in every quick game
export function st(s) {
  // yours, in the save. Anything odd in there is put right, never thrown away
  const P = s.pl && typeof s.pl === 'object' ? s.pl : (s.pl = own0());
  if (P === st.ok) return P; // looked at already: this is asked for every pin there is
  st.ok = P;
  for (const [k, v] of Object.entries(own0())) if (P[k] === undefined || P[k] === null || typeof P[k] !== typeof v) if (k !== 'run') P[k] = v;
  return P;
}
const mine = (p) => !!(G.s && G.s.pl && G.s.pl.own && G.s.pl.own[p.id]);
const hq = (s) => Math.min(6, Math.max(1, G.R.hq(s)));
function holder(s, p) {
  // 0 you, 1 to 3 a gang, -1 nobody. Whoever has the street has the places on it, until you take one of them for yourself
  if (mine(p)) return 0;
  const b = blockOf(p);
  if (b < 0) return -1;
  if (b === s.home) return -1;
  const i = s.L ? G.LL.land(s)[b] : undefined,
    o = i === undefined || i === null || i < 0 ? null : s.L.own[i];
  return o && o[0] > 0 ? o[0] : -1;
}
const level = (s, p) => {
  const b = blockOf(p),
    i = s.L && b >= 0 ? G.LL.land(s)[b] : -1;
  return Math.max(1, Math.min(6, i >= 0 && s.L.own[i] ? G.LL.lvl(s, i) : 1));
};
export const room = (s) => (s.test ? OURS.test : OURS.hold[hq(s) - 1]) + st(s).more;
const count = (s, k) => Object.values(st(s).own).filter((o) => !k || o.k === k).length;
const bonus = (s, k) => (count(s, k) >= OURS.set ? 1.5 : 1);
function hourly(s, k, set = bonus(s, k)) {
  const u = G.R.loot(hq(s)),
    K = KIND[k],
    f = (v, w) => (w ? Math.max(25, Math.round(v * w * OURS.hour * set)) : 0);
  return { cash: f(u.cash, K.cash), oil: f(u.oil, K.oil) };
}
function visitPay(s, p, m = 1) {
  const u = G.R.loot(hq(s)),
    K = KIND[p.k],
    k = OURS.drop * m * tired(s) * (holder(s, p) > 0 ? 0.6 : 1) * (lights() ? 2 : 1),
    f = (v, w) => (w ? Math.max(40 * m, Math.round((v * w * k) / 5) * 5) : 0);
  return { cash: f(u.cash, K.cash), oil: f(u.oil, K.oil) };
}
function tired(s, now = Date.now()) {
  // everybody knows your face after a while: every visit within the hour pays a little less
  const P = st(s);
  P.h = P.h.filter((t) => now - t < HOUR);
  return s.test ? 1 : Math.max(0.3, 1 - 0.07 * P.h.length);
}
function waiting(s, p, now = Date.now()) {
  // what lies ready at one of yours, as a share of a full load
  const o = st(s).own[p.id];
  return o && !o.g ? Math.max(0, Math.min(1, (now - o.a) / (OURS.full * HOUR))) : 0;
}
const load_ = (s, p, now) => {
  const h = waiting(s, p, now) * OURS.full,
    u = hourly(s, p.k);
  return { cash: Math.round(u.cash * h), oil: Math.round(u.oil * h) };
};
const lights = () => !!(G.aurora && G.aurora());
const more = (v, x) => ({ cash: Math.round(v.cash * x), oil: Math.round(v.oil * x) });
const sum = (A) => A.reduce((a, b) => ({ cash: a.cash + b.cash, oil: a.oil + b.oil }), { cash: 0, oil: 0 });
const n0 = (v) => Math.floor(v).toLocaleString('en-CA'),
  esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  coins = (v, big) => `<span class="pzc ${big ? 'big' : ''}">${v.cash ? `<b class=t>${n0(v.cash)}${G.I.cash}</b>` : ''}${v.oil ? `<b class=t>${n0(v.oil)}${G.I.oil}</b>` : ''}</span>`;
function give(s, v) {
  // into your stores. What does not fit is lost only for cash and oil you never held
  return G.R.haul(s, v.cash, v.oil);
}
function swap(s) {
  // there was a second kind of money for a day (sats). Whoever has some left gets the cash it was worth, all of it, full stores or not
  const P = st(s),
    v = Math.round(((P.sats / 1000) * OURS.rush * G.R.loot(hq(s)).cash) / 10) * 10;
  delete P.sats;
  if (!(v > 0)) return;
  s.cash += v;
  G.toast(`Sats are gone from the game. You got ${n0(v)} cash for yours.`);
  G.save();
  G.refresh();
}
const far = (p) => {
  const s = G.s,
    h = s.home >= 0 ? G.D.spot(s.home) : null,
    d = Math.hypot(p.x - (h ? h.x : cam.x), p.y - (h ? h.y : cam.y));
  return d;
};
const km = (d) => (d < 950 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1)} km`);

// ---------- what the next fight gets (game.js, fight) ----------
export function lift(s) {
  const B = s && s.pl ? Object.keys(st(s).b) : [],
    o = { w: 1, foot: 1, wheel: 1, dark: 0, guards: 1, pow: {}, say: '', n: B.length };
  for (const k of B) {
    const g = GEAR[k];
    if (!g) continue;
    for (const q of ['w', 'foot', 'wheel', 'guards']) if (g[q]) o[q] *= g[q];
    if (g.dark) o.dark = g.dark;
    if (g.pow) o.pow[g.pow] = 1;
  }
  if (B.length) o.say = `From your rounds: ${B.map((k) => GEAR[k].n.toLowerCase()).join(', ')}.`;
  return o;
}
export const spend = (s) => s && s.pl && (s.pl.b = {}); // the first squad is on the ground
export const belt = (s) => {
  const B = s && s.pl ? Object.keys(st(s).b) : [];
  return B.length ? `<div class=pzb><b>For your next fight</b>${B.map((k) => `<span><i>${ICON[k]}</i><b>${GEAR[k].n}</b><small>${GEAR[k].t}</small></span>`).join('')}</div>` : '';
};

// ---------- a place of somebody else's: what stands there when you come for it (game.js, brawl) ----------
export const ground = blockOf; // the block a place stands on
export function camp(s, p) {
  // the block to fight on, and the lots closest to it. [block, level, what stands there] or null
  const b = blockOf(p),
    l = level(s, p),
    near = (i) => G.D.lots(i).map((q, n) => [Math.hypot(q.x - p.x, q.y - p.y), n]).sort((x, y) => x[0] - y[0]),
    T = world.turf.tiles,
    N = [b, ...((T[b] && T[b].nb) || [])].filter((i) => i >= 0 && i !== s.home && G.D.sure(i)), // in a city only what has come in
    K = ['vault', 'cannon', ...['yard', 'tower', 'mg', 'cannon', 'coil', 'yard', 'tower', 'mg', 'hid'].slice(0, l * 2 - 1)].filter((k) => top_(k, l));
  let best = null;
  for (const i of N) {
    const q = near(i);
    if (q.length < 2) continue;
    const e = q[Math.min(q.length, K.length) - 1][0] + (q.length < K.length ? 120 : 0) + (i === b ? 0 : 60);
    if (!best || e < best.e) best = { i, e, q };
  }
  if (!best) return null;
  return { i: best.i, l, L: K.slice(0, best.q.length).map((k, n) => ({ k, l: Math.max(1, top_(k, l) - (n % 3 === 2 ? 1 : 0)), lot: best.q[n][1] })) };
}
const top_ = (k, l) => G.R.B[k].L.filter((r) => r[4] <= l).length;
export function fighting(p) {
  only = p;
  redraw();
}
export function taken(s, p, r) {
  // the fight is over. Two stars and it is yours, the same as for a street
  only = null;
  const won = r.stars > 1,
    v = pot(s, p, r.pct / 100),
    g = give(s, v);
  if (won) claim(s, p, Date.now());
  seen = p; // the card that opens next
  return { won, v: { cash: Math.round(g.cash), oil: Math.round(g.oil) }, lost: g.lost };
}
export const icon = (p) => `<i class=pzhi style="--c:${KIND[p.k].c}">${ICON[p.k]}</i>`;
export const left = (p, r) => {
  // what you have not got yet, while you fight for it
  const v = pot(G.s, p, 1 - r.pct / 100);
  return ['cash', 'oil'].map((k) => (v[k] ? `<em>${G.I[k]}${n0(v[k])}</em>` : '')).join('');
};
export const loot = (v) => `<div class=pzv>${coins(v, 1)}</div>`;
export const pot = (s, p, k = 1) => {
  // what lies in the safe behind the counter
  const a = G.R.loot(level(s, p)),
    b = G.R.loot(hq(s)),
    u = { cash: Math.max(a.cash, b.cash / 4), oil: Math.max(a.oil, b.oil / 4) },
    K = KIND[p.k];
  return { cash: Math.round(u.cash * 0.3 * k * (K.cash || 0.2)), oil: Math.round(u.oil * 0.3 * k * (K.oil || 0)) };
};
function claim(s, p, now) {
  st(s).own[p.id] = { k: p.k, n: p.n, x: p.ax, y: p.ay, a: now - 30 * MIN };
  delete st(s).cd[p.id];
  recolour([p]);
}

// ---------- once a second, from refresh() ----------
let last = 0;
export function tick(s, now = Date.now()) {
  if (!ready || !s || s.home < 0) return;
  const P = st(s),
    dt = last && now - last < 5000 ? now - last : 0;
  last = now;
  if (was !== s) {
    was = s;
    recolour();
  }
  const A = Object.keys(P.own)
    .map((id) => BY.get(id))
    .filter(Boolean);
  for (const id in P.cd)
    if (P.cd[id] <= now) {
      delete P.cd[id];
      const p = BY.get(id);
      if (p) A.push(p);
    }
  if (A.length) recolour(A);
  if (s.L && tick.rev !== s.L.rev) {
    tick.rev = s.L.rev; // a street changed hands
    recolour();
  }
  if (P.sats !== undefined && G.still()) swap(s);
  if (!P.hi && !P.n && !count(s) && G.still() && cam.d < 1500 && around(cam.x, cam.y, 600).length) {
    P.hi = 1;
    G.toast('New: every pin is a real place. Tap one.');
  }
  if (G.still() && count(s) > 1) {
    // trouble at one of your places, now and then and only while you are here. It earns nothing until you have been there, and it is never lost
    P.on += dt;
    P.tr ||= P.on + OURS.trouble[0];
    if (P.on > P.tr && !Object.values(P.own).some((o) => o.g)) trouble(s);
  }
}
export function trouble(s) {
  const P = st(s),
    A = Object.keys(P.own).filter((id) => BY.has(id) && !P.own[id].g);
  P.tr = P.on + OURS.trouble[0] + Math.random() * (OURS.trouble[1] - OURS.trouble[0]);
  if (!A.length) return false;
  const id = A[Math.floor(Math.random() * A.length)],
    p = BY.get(id),
    w = TROUBLE[Math.floor(Math.random() * TROUBLE.length)];
  P.own[id].g = { w, v: load_(s, p, Date.now()) };
  recolour([p]);
  SND.ui('no');
  G.toast(`Trouble at ${p.n}. Tap the red pin.`);
  return true;
}
const TROUBLE = ['Two guys in ski masks are emptying the till.', 'Kids from the next block are smashing the windows.', 'Somebody is “collecting protection”. That is your job.', 'A drunk has locked himself in the back and will not come out.'];

// ---------- cards ----------
let seen = null, // the place on the card
  tab = 'near',
  only2 = '';
export const showing = () => seen;
export function pick(px, py, near) {
  // near = only when the finger is right on the picture
  if (!shown() || G.raid) return false;
  const p = under(px, py, near);
  if (!p) return false;
  hot = null;
  const s = G.s,
    o = st(s).own[p.id];
  if (G.town()) {
    // from the town map: down to it first, then its card
    SND.ui('tap');
    G.leave();
    go(p);
    let n = 0;
    const open = () => hot === p && !G.raid && (G.calm() ? show(p) : ++n < 20 && setTimeout(open, 250)); // the phone may be ringing just then
    setTimeout(open, 900);
    return true;
  }
  if (o && !o.g && waiting(s, p) >= 0.05) {
    // like Clash's collectors: the first tap brings it in
    const v = collect(s, [p]);
    if (v) {
      float(px, py, v);
      return true;
    }
  }
  SND.ui('tap');
  show(p);
  return true;
}
function float(x, y, v) {
  const e = document.createElement('div');
  e.className = 'pzf t';
  e.innerHTML = coins(v);
  e.style.left = `${x}px`;
  e.style.top = `${y - 30}px`;
  document.body.append(e);
  setTimeout(() => e.remove(), 1500);
}
function collect(s, A) {
  // everything that lies ready. What does not fit stays where it is
  const now = Date.now(),
    R = G.R,
    V = [];
  let stop = false;
  for (const p of A) {
    const o = st(s).own[p.id],
      v = load_(s, p, now);
    if (!o || o.g || v.cash + v.oil < 1) continue;
    const c = Math.max(0, R.cap(s, 'cash') - s.cash),
      i = Math.max(0, R.cap(s, 'oil') - s.oil),
      k = Math.min(1, v.cash ? c / v.cash : 1, v.oil ? i / v.oil : 1);
    if (k < 0.02) {
      stop = true;
      continue;
    }
    const w = { cash: Math.round(v.cash * k), oil: Math.round(v.oil * k) };
    give(s, w);
    o.a = now - (now - Math.max(o.a, now - OURS.full * HOUR)) * (1 - k);
    V.push(w);
  }
  if (!V.length) {
    if (stop) G.toast('No room for it. Spend some first, or build more storage.');
    return null;
  }
  SND.ui('buy');
  recolour(A);
  G.save();
  G.refresh();
  return sum(V);
}
const lonlat = (p) => {
    const f = frame();
    return [f.lat + p.ay / f.ky, f.lon + p.ax / f.kx];
  },
  street = (la, lo) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la.toFixed(6)},${lo.toFixed(6)}`; // opens Street View in Google's own app or page. Free, no key, and only a link
export const look = (x, y) => {
  // the same for any spot on this map
  const [mx, my] = where(),
    f = frame();
  return street(f.lat + (y + my) / f.ky, f.lon + (x + mx) / f.kx);
};
export const eye = (x, y, t = 'See it for real') => `<a class="weye t" href="${look(x, y)}" target=_blank rel="noopener noreferrer">${EYE}<span>${t}</span></a>`;
const who = (o) => (o > 0 ? `<span class=pzh style="--c:${G.face(o)}"><img src="${G.mug(o)}" alt=""><span><b>${G.R.BOSS[o - 1]}</b> runs this place</span></span>` : '');
const low = (k) => (k === 'btc' ? 'Bitcoin ATMs' : KIND[k].m.toLowerCase());
const wait = (ms) => (ms > HOUR ? `${Math.floor(ms / HOUR)}h ${Math.ceil((ms % HOUR) / MIN)}m` : `${Math.max(1, Math.ceil(ms / MIN))}m`);
const does = (k) => (GEAR[k] ? `<b>${GEAR[k].n}:</b> ${GEAR[k].t} in your next fight` : NOW_[k] ? `${NOW_[k]}, at once` : k === 'btc' ? 'The best cash in town' : '');
export function show(p, note) {
  seen = p;
  const s = G.s,
    now = Date.now(),
    P = st(s),
    K = KIND[p.k],
    o = P.own[p.id],
    h = holder(s, p),
    cd = s.test ? 0 : Math.max(0, (P.cd[p.id] || 0) - now),
    n = count(s, p.k),
    u = hourly(s, p.k, n + (o ? 0 : 1) >= OURS.set ? 1.5 : 1),
    b = blockOf(p),
    on = b >= 0 ? G.street(b) : '',
    lo = visitPay(s, p, 1),
    hi = visitPay(s, p, 3);
  let main;
  if (o && o.g) main = `<p class=pzt>${o.g.w}</p><button class="go red big" data-a=pl-sort>Sort it out</button><p class=pzs>It earns nothing until you do. Nothing is lost.</p>`;
  else {
    const v = o && load_(s, p, now),
      any = v && v.cash + v.oil > 0;
    main = `<div class=pzw><button class="go big ${cd ? 'grey' : ''}" data-a=pl-drop ${cd ? 'disabled' : ''}>${cd ? `Busy for ${wait(cd)}` : 'Drop in'}<small>${cd ? 'They need a break from you' : PLAY[gameAt(s, p)]}</small></button><p>${does(p.k)}${does(p.k) ? '. ' : ''}${lo.cash || lo.oil ? `Pays ${range(lo, hi)}.` : ''}${lights() ? ' <b class=pza>Double while the northern lights are up.</b>' : ''}</p></div>${
      o
        ? `<div class=pzw><button class="go big ${any ? '' : 'grey'}" data-a=pl-take ${any ? '' : 'disabled'}>${any ? `Collect ${coins(v)}` : 'Nothing yet'}<small>${coins(u)} an hour, for up to ${OURS.full} hours</small></button></div>`
        : h > 0
          ? `<div class=pzw><button class="go red big" data-a=pl-fight>Take it from ${G.R.BOSS[h - 1]}<small>Level ${level(s, p)} fight. Two stars and it is yours</small></button><p>In the safe: ${coins(pot(s, p))}. Then it earns you ${coins(u)} an hour.</p></div>`
          : `<div class=pzw><button class="go big" data-a=pl-claim>Make it yours<small>${b === s.home ? 'It is on your own block' : s.L && b >= 0 && onMine(s, b) ? 'It is on your street' : 'Nobody runs this one'}</small></button><p>It earns you ${coins(u)} an hour.</p></div>`
    }`;
  }
  arcade().catch(() => 0); // ready by the time you tap Drop in
  G.card(
    K.n,
    `<div class=pzd style="--c:${K.c}"><div class=pzi>${ICON[p.k]}</div><div class=pzl><h1>${esc(p.n)}</h1><p>${on ? `${esc(on)}, ` : ''}${km(far(p))} from your house</p>${o ? '<span class="pzh you"><b>Yours</b></span>' : who(h)}</div></div>${note || ''}${main}<div class=pzk><i>${Array.from({ length: OURS.set }, (_, i) => `<u class="${i < n ? 'on' : ''}">${ICON[p.k]}</u>`).join('')}</i><span>${n >= OURS.set ? `<b>${n} ${low(p.k)}.</b> They all pay half more.` : `You hold ${n} of ${OURS.set} ${low(p.k)}. With ${OURS.set}, they all pay half more.`}</span></div><div class=pzg>${`<a class=pze href="${street(...lonlat(p))}" target=_blank rel="noopener noreferrer">${EYE}<span>See it for real</span></a>`}<button class=pze data-a=pl-page>${PIN}<span>All places</span></button>${o ? '<button class=pze data-a=pl-drop-it><span>Give it up</span></button>' : ''}</div>`,
    'pz',
  );
}
const onMine = (s, b) => {
    const i = G.LL.land(s)[b];
    return i >= 0 && s.L.own[i] && s.L.own[i][0] === 0;
  },
  range = (a, b) => ['cash', 'oil'].filter((k) => b[k]).map((k) => `<span class=pzc><b class=t>${n0(a[k])} to ${n0(b[k])}${G.I[k]}</b></span>`).join(' ');

// ---------- the page with all of them ----------
export const button = (s) => {
  // on the main screen, under the button for the sky
  if (!ready) return '';
  const P = st(s),
    bad = Object.values(P.own).some((o) => o.g),
    now = Date.now(),
    full = !bad && Object.keys(P.own).some((id) => BY.has(id) && waiting(s, BY.get(id), now) >= 0.2);
  return `<button class="btn sm pzbt" data-a=pl-page aria-label="Real places">${PIN}<b class=t>${count(s) || ''}</b>${bad ? '<i class=dot>!</i>' : full ? '<i class="dot ok">$</i>' : ''}</button>`;
};
export function page(k) {
  if (k) tab = k;
  seen = null;
  const s = G.s,
    P = st(s),
    now = Date.now(),
    keep = document.querySelector('#sheet .pzq'),
    left = keep && keep.scrollLeft,
    A = Object.keys(P.own)
      .map((id) => BY.get(id))
      .filter(Boolean)
      .sort((a, b) => !!P.own[b.id].g - !!P.own[a.id].g || waiting(s, b, now) - waiting(s, a, now)),
    V = sum(A.map((p) => load_(s, p, now))),
    E = sum(A.map((p) => hourly(s, p.k))),
    any = V.cash + V.oil > 0,
    H = s.home >= 0 ? G.D.spot(s.home) : cam;
  let list;
  if (tab === 'mine') list = A;
  else {
    const Q = L.filter((p) => !P.own[p.id] && (tab === 'near' || p.k === tab));
    list = Q.map((p) => [Math.hypot(p.x - H.x, p.y - H.y), p]).sort((a, b) => a[0] - b[0]).slice(0, 24).map((q) => q[1]); // prettier-ignore
  }
  const row = (p) => {
    const o = P.own[p.id],
      h = o ? 0 : holder(s, p),
      cd = s.test ? 0 : (P.cd[p.id] || 0) - now;
    return `<button class=pzr data-a=pl-see data-k="${p.id}" style="--c:${KIND[p.k].c}"><span class=pzi>${ICON[p.k]}</span><span class=pzl><b>${esc(p.n)}</b><small>${KIND[p.k].n}, ${km(far(p))}</small></span>${
      o ? (o.g ? '<em class=bad>Trouble</em>' : `<em class=ok>${Math.round(100 * waiting(s, p, now))}% full</em>`) : cd > 0 ? `<em>${wait(cd)}</em>` : h > 0 ? `<img src="${G.mug(h)}" alt="${G.R.BOSS[h - 1]}" style="--c:${G.face(h)}">` : '<em class=ok>Free</em>'
    }</button>`;
  };
  G.card(
    'Real places',
    `<div class=pzs1><span>${G.I.cash}<b>${n0(E.cash)}</b><small>an hour</small></span><span>${PIN}<b>${count(s)}/${room(s)}</b><small>held</small></span></div>
${any ? `<button class="go big" data-a=pl-all>Collect everything ${coins(V)}</button>` : ''}${round(s)}${belt(s)}<div class=pzg>${G.lights()}</div>
<nav class=pzq>${[['near', 'Near you'], ['mine', `Yours ${count(s) || ''}`], ...ORDER.map((k) => [k, ''])].map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-a=pl-tab data-k=${k} aria-label="${t || KIND[k].m}">${t || ICON[k]}</button>`).join('')}</nav>
<h3>${tab === 'near' ? 'Closest to your house' : tab === 'mine' ? 'Yours' : `${KIND[tab].m} in town: ${n0(L.filter((p) => p.k === tab).length)}`}</h3><div class=pzn2>${list.map(row).join('') || '<p>You hold nothing yet. Tap a pin on the map, drop in, or make it yours.</p>'}</div>
<h3>Spend some cash</h3><div class=pzy>${shop(s).map(([k, t, d, c, no]) => `<button data-a=pl-buy data-k=${k} class="${no || s.cash < c ? 'no' : ''}"><b>${t}</b><small>${no || d}</small><em class=t>${n0(c)}${G.I.cash}</em></button>`).join('')}</div>`,
    'pz full',
  );
  const q = document.querySelector('#sheet .pzq');
  if (q && left) q.scrollLeft = left;
}
const building = (s) => s.b.filter((b) => b.end > Date.now()).length,
  shop = (s) => {
    const P = st(s),
      b = building(s),
      c = (k) => Math.round((G.R.loot(hq(s)).cash * k) / 10) * 10;
    return [
      ['rush', 'An hour off your builds', `${b} building${b === 1 ? '' : 's'} on the go`, c(OURS.rush), b ? '' : 'Nothing is being built right now'],
      ['open', 'Open every place again', 'No more waiting to drop in', c(OURS.open), s.test || Object.keys(P.cd).length ? '' : 'They are all open'],
      ['more', 'Hold one more place', `${P.more} of ${OURS.more} bought`, Math.min(c(OURS.spot * (P.more + 1)), Math.round(G.R.cap(s, 'cash') * 0.9)), P.more >= OURS.more ? 'You have them all' : ''],
    ];
  };
function buy(k) {
  const s = G.s,
    P = st(s),
    q = shop(s).find((r) => r[0] === k);
  if (!q) return;
  if (q[4]) return void G.toast(`${q[4]}.`);
  if (s.cash < q[3]) return void G.toast('Not enough cash for that yet.');
  s.cash -= q[3];
  if (k === 'rush') G.R.rush(s, 1, Date.now());
  if (k === 'open') {
    P.cd = {};
    P.h = [];
    recolour();
  }
  if (k === 'more') P.more++;
  SND.ui('buy');
  G.save();
  G.refresh();
  page();
}

// ---------- the round: three kinds of places to drop in on, in any order ----------
function round(s, now = Date.now()) {
  const P = st(s),
    r = P.run;
  if (r && r.next > now && !s.test) return `<div class=pzo><b>Your round</b><small>Done. The next one is ready in ${wait(r.next - now)}.</small></div>`;
  if (!r || r.next) {
    // three different ones that are not far from home
    const H = s.home >= 0 ? G.D.spot(s.home) : cam,
      K = [...new Set(around(H.x, H.y, OURS.near).map((p) => p.k))].filter((k) => k !== 'btc').sort(() => Math.random() - 0.5);
    while (K.length < 3) K.push(ORDER.filter((k) => k !== 'btc' && !K.includes(k))[0]);
    P.run = { L: K.slice(0, 3), d: [0, 0, 0] };
  }
  const q = P.run,
    z = prize(s);
  return `<div class=pzo><b>Your round</b><small>Drop in on all three: ${coins(z)}</small><div>${q.L.map((k, i) => `<button data-a=pl-kind data-k=${k} class="${q.d[i] ? 'on' : ''}" aria-label="${KIND[k].n}">${ICON[k]}<span>${KIND[k].n}</span></button>`).join('')}</div></div>`;
}
const prize = (s) => {
  const u = G.R.loot(hq(s));
  return { cash: Math.round((u.cash * 0.2) / 10) * 10, oil: Math.round((u.oil * 0.12) / 10) * 10 };
};
function stamp(s, k) {
  const r = st(s).run,
    i = r && !r.next ? r.L.findIndex((q, n) => q === k && !r.d[n]) : -1;
  if (i < 0) return '';
  r.d[i] = 1;
  if (r.d.every(Boolean)) {
    const z = prize(s);
    give(s, z);
    r.next = Date.now() + HOUR;
    return `<p class="pzt ok"><b>Round done!</b> ${coins(z)}</p>`;
  }
  return `<p class="pzt ok">That is ${r.d.filter(Boolean).length} of 3 on your round.</p>`;
}

// ---------- doing it ----------
let AR = null; // the window the quick games are in: fetched while you look at the first card, so the start of the game does not wait for it
const arcade = () => (AR ||= import('./arcade.js').catch((e) => ((AR = null), Promise.reject(e))));
function gameAt(s, p) {
  // every place has one ready for you, and it is another one after every game you play. Never the same twice running
  const P = st(s),
    Q = KIND[p.k].g;
  let n = P.n;
  for (const c of p.id) n += c.charCodeAt(0);
  return Q[n % Q.length] === P.lg ? Q[(n + 1) % Q.length] : Q[n % Q.length];
}
async function play(s, p, game) {
  // null when you walked out, or { m: stars, pay }
  const P = st(s),
    b = P.hs[game] || [0, 1]; // your best, and how hard it is for you now
  let r = null;
  G.shut();
  try {
    r = await (await arcade()).play(p.k, { title: esc(p.n), game, best: b[0], lv: b[1], worth: (m, x) => coins(more(visitPay(s, p, m), x)) });
  } catch (e) {
    console.warn('arcade', e);
    G.toast('That game did not open. Try again in a moment.');
  }
  if (G.s !== s) return null;
  if (r) P.hs[game] = [r.best, r.lv];
  P.lg = game;
  P.n++;
  G.save();
  return r;
}
async function dropIn(p) {
  const s = G.s,
    P = st(s);
  if (!s.test && P.cd[p.id] > Date.now()) return;
  const r = await play(s, p, gameAt(s, p));
  if (G.s !== s) return;
  if (!r || !r.m) return show(p); // nothing won, nothing lost
  const m = r.m,
    v = more(visitPay(s, p, m), r.pay),
    K = KIND[p.k],
    note = `<div class=pzv><small>You got</small>${coins(v, 1)}${arm(s, K.b, m)}</div>${stamp(s, p.k)}`;
  s.cash += v.cash; // what you win always fits, full stores or not
  s.oil += v.oil;
  P.h.push(Date.now());
  if (!s.test) P.cd[p.id] = Date.now() + (p.k === 'btc' ? OURS.atm : OURS.shut);
  SND.ui('buy');
  recolour([p]);
  G.save();
  G.refresh();
  show(p, note);
}
function arm(s, k, m) {
  // what you take along
  if (!k) return '';
  const P = st(s);
  if (k === 'build') {
    const n = G.R.rush(s, 0.5 * m, Date.now());
    return `<small>${n ? `${30 * m} minutes off ${n > 1 ? 'everything you are building' : 'what you are building'}.` : 'Nothing is being built, so no time to save.'}</small>`;
  }
  if (k === 'hotel') {
    s.shield = Math.max(Date.now(), s.shield || 0) + HOUR;
    return '<small>Your street is safe for an hour longer.</small>';
  }
  if (!GEAR[k]) return '';
  const B = Object.keys(P.b);
  if (!P.b[k] && B.length >= OURS.belt) delete P.b[B[0]]; // the oldest one goes
  delete P.b[k];
  P.b[k] = 1;
  return `<span class=pzb1><i>${ICON[k]}</i><span><b>${GEAR[k].n}</b><small>Next fight: ${GEAR[k].t}</small></span></span>`;
}
export function go(p) {
  // fly there, and the pin jumps
  G.shut();
  seen = null;
  hot = p;
  flyTo({ x: p.x, y: p.y, d: Math.min(460, Math.max(300, cam.d)) });
  setTimeout(() => hot === p && ((hot = null), redraw()), 9000);
  G.refresh();
}
const closest = (k, free) => {
  const s = G.s,
    H = s.home >= 0 ? G.D.spot(s.home) : cam,
    now = Date.now(),
    P = st(s);
  let b = null,
    m = 1e9;
  for (const p of L) {
    if (p.k !== k || (free && P.cd[p.id] > now)) continue;
    const d = Math.hypot(p.x - H.x, p.y - H.y);
    if (d < m) ((m = d), (b = p));
  }
  return b;
};
export async function click(a, e) {
  const s = G.s,
    k = e.dataset.k,
    p = seen;
  if (!s) return;
  if (a === 'pl-page') return page();
  if (a === 'pl-tab') return page(k);
  if (a === 'pl-buy') return buy(k);
  if (a === 'pl-see') return BY.has(k) && go(BY.get(k));
  if (a === 'pl-kind') {
    const q = closest(k, !s.test);
    return q ? go(q) : G.toast('They are all busy right now.');
  }
  if (a === 'pl-all') {
    collect(
      s,
      Object.keys(st(s).own)
        .map((id) => BY.get(id))
        .filter(Boolean),
    );
    return page();
  }
  if (!p) return;
  const P = st(s);
  if (a === 'pl-open') return show(p);
  if (a === 'pl-drop') return dropIn(p);
  if (a === 'pl-take') return collect(s, [p]), show(p);
  if (a === 'pl-drop-it') {
    if (!e.dataset.sure) {
      e.dataset.sure = 1;
      e.querySelector('span').textContent = 'Tap again to give it up';
      return;
    }
    delete P.own[p.id];
    recolour([p]);
    G.save();
    G.refresh();
    return show(p);
  }
  if (a === 'pl-claim' || a === 'pl-fight') {
    if (count(s) >= room(s)) return void G.toast(`You hold ${room(s)} already. Give one up, or upgrade your house to hold more.`);
    if (a === 'pl-fight') return G.brawl(p, holder(s, p), level(s, p));
    claim(s, p, Date.now());
    SND.ui('build');
    G.save();
    G.refresh();
    return show(p, `<p class="pzt ok"><b>${esc(p.n)} is yours.</b> Come by to collect.</p>`);
  }
  if (a === 'pl-sort') {
    const o = P.own[p.id];
    if (!o || !o.g) return show(p);
    const r = await play(s, p, 'range');
    if (G.s !== s) return;
    if (!r || !r.m || !o.g) return show(p);
    const m = r.m,
      v = sum([o.g.v, more(visitPay(s, p, m), r.pay)]);
    delete o.g;
    o.a = Date.now();
    give(s, v);
    SND.ui('star', m);
    recolour([p]);
    G.save();
    G.refresh();
    return show(p, `<div class=pzv><small>Sorted. What was in the till, and a thank you</small>${coins(v, 1)}</div>`);
  }
}
export function test(what) {
  // from the Test panel
  const s = G.s,
    P = st(s);
  if (what === 'trouble') {
    if (!Object.keys(P.own).length) for (const p of L.filter((q) => holder(s, q) < 1).slice(0, 1)) claim(s, p, Date.now());
    return trouble(s);
  }
  if (what === 'fill') {
    for (const id in P.own) P.own[id].a = Date.now() - OURS.full * HOUR;
    recolour();
  }
  if (what === 'belt') P.b = Object.fromEntries(Object.keys(GEAR).map((k) => [k, 1]));
  G.save();
  return true;
}
export function init(g) {
  G = g;
  document.addEventListener(
    'click',
    (e) => {
      // Street View is the one thing in here that cannot work without a signal
      const a = e.target.closest && e.target.closest('a.pze, a.weye');
      if (a && navigator.onLine === false) (e.preventDefault(), G.toast('Street View needs a signal.'));
    },
    true,
  );
  // as soon as the map is open. One small file, worked through a few thousandths of a second at a time
  const go = () => {
    if (G.s && window.pcwReady && !G.raid) return void setTimeout(() => load().catch((e) => console.warn('places', e)), 300);
    setTimeout(go, 200);
  };
  go();
}
export const peek = () => ({ n: L.length, ready, scale: scale(), screen, sees, under, holder, level, hourly, visitPay, OURS, claim, collect, load_ });

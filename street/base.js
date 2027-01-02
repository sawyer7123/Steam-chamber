// Draws your base, rival bases and raids on the real Lloyd map.
import { THREE, cam, camera, chunks, hooks, inHand, streetsIn, redraw, scene, setLand, setOwner, setOutfits, uni, world } from './map.js';
import { calmFor, look, prime, setMood, getMood } from './map.js';
import { drawWalls, drawStreet } from './street-art.js';
import { clear, war } from './lots.js';
import * as P from './plots.js';
import { LOT, place, spot, under } from './plots.js';
import { HAZE, U, beat, hang, hits, mats, solidGeo, trim, warm } from './kit3.js';
import { earth, pen, weld } from './pen.js';
import { order } from './works.js';
import { lite } from './lite.js';
import { model, body, instanced, prop, LOOK } from './people.js';
import { AI, COL, MATE, TRAP, spotOf } from './rules.js';
import { TOWN } from './towns.js';
import { parts as streets } from './streets.js';
export { COL, MATE };
export { LOT, anchor, around, built, clutter, facts, fix, give, lots, onRoad, place, spot, sure, walk, worked } from './plots.js';
Object.assign(P.here, { chunks, tile: (i) => world.turf.tiles[i], inHand, streetsIn });
Object.defineProperty(P.here, 'kinds', { get: () => world.kinds });
const num = (h) => parseInt(h.slice(1), 16),
  rgb = (h) => [num(h) >> 16, (num(h) >> 8) & 255, num(h) & 255];
setOutfits(COL.map((c) => ({ name: '', color: num(c) })));
export const ready = () => streets.size > 0;
export const drawn = (i) => [...sets].every(([id, m]) => !id.startsWith(`${i}/`) || m.g); // is everything on this street on the screen?
const sunny = () => ({ x: uni.sun.value.x, y: uni.sun.value.y, z: uni.sun.value.z }),
  away = (q, own) => Math.hypot(q.x - cam.x, q.y - cam.y) + (own ? 0 : 500); // your own street is drawn first, then the ones you look at
// walls are their own meshes, a dozen pieces each in a raid, so one broken piece does not redraw the base
const wallG = new Map(); // id -> { key, g: what stands there, next: what is being drawn }
export function walls(L) {
  // L = [{ id, o, P: [{ x1, y1, x2, y2, l, c, g }] }], l = 0 when a piece is broken
  const want = new Set(),
    sun = uni.sun.value.x.toFixed(2);
  let hit = false;
  for (const w of L) {
    const BUNCH = w.id === 'raid' ? 12 : 48;
    for (let i = 0; i < w.P.length; i += BUNCH) {
      const P = w.P.slice(i, i + BUNCH),
        id = `${w.id}/${i}`,
        key = P.map((p) => `${p.x1},${p.y1},${p.x2},${p.y2},${p.l}`).join('|') + sun;
      want.add(id);
      let q = wallG.get(id);
      if (!q) wallG.set(id, (q = { key: '', g: null }));
      if (q.key === key) continue;
      q.key = key;
      const at = { x: P[0].x1, y: P[0].y1 },
        mine = w.id === 'me' || w.id === 'raid';
      order('walls', () => ({ P, own: rgb(COL[w.o]), sun: sunny(), light: lite.value }), () => (q.key === key && wallG.get(id) === q ? away(at, mine) : null))
        .then((o) => {
          if (q.key !== key || wallG.get(id) !== q) return;
          if (q.g) drop(q.g);
          q.g = hang(o);
          glowOf.set(q.g, o.lights);
          scene.add(q.g);
          lamps();
          redraw();
        })
        .catch((e) => e && console.warn('walls', e));
    }
  }
  for (const [id, q] of wallG)
    if (!want.has(id)) {
      if (q.g) drop(q.g);
      wallG.delete(id);
      hit = true;
    }
  if (hit) {
    lamps();
    redraw();
  }
}
const glowOf = new Map(); // every lamp on the base, by the mesh it belongs to
function lamps() {
  look && look.lights([...glowOf.values()].flat());
}
function drop(g) {
  glowOf.delete(g);
  scene.remove(g);
  for (const m of [...g.children]) {
    g.remove(m);
    m.geometry.dispose();
  }
}
const strip = (p) => ({
  x: (p.x1 + p.x2) / 2,
  y: (p.y1 + p.y2) / 2,
  a: (Math.atan2(p.y2 - p.y1, p.x2 - p.x1) * 180) / Math.PI,
  w: Math.hypot(p.x2 - p.x1, p.y2 - p.y1),
  d: 1.6,
});
const glowG = new THREE.Group();
scene.add(glowG);
let glowKey = '';
export function glow(L) {
  // light on the ground: free lots while you place something, and the wall pieces you picked. L = [{ r: { x, y, a, w, d } or a wall piece, c, out }]
  const key = JSON.stringify(L);
  if (key === glowKey) return;
  glowKey = key;
  for (const m of [...glowG.children]) {
    glowG.remove(m);
    m.geometry.dispose();
  }
  const S = [];
  for (const { r, c, out = 0 } of L) {
    const q = r.x1 === undefined ? r : strip(r),
      I = P.cor(q, out - 1.2),
      M = P.cor(q, out),
      O = P.cor(q, out + (out ? 1.6 : 0.4)),
      v = (p, k) => S.push(p[0], -p[1], ...c, k);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (!out) for (const p of [I[0], I[i], I[j]]) v(p, 70);
      else for (const p of [M[0], M[i], M[j]]) v(p, 150);
      for (const [A, B, k, l] of [
        [out ? M : I, out ? M : M, 255, 255],
        [M, O, out ? 150 : 255, 0],
      ]) {
        v(A[i], k);
        v(B[i], l);
        v(B[j], l);
        v(A[i], k);
        v(B[j], l);
        v(A[j], k);
      }
    }
  }
  if (S.length) glowG.add(groundMesh(S, 8.7, ringMat));
  redraw();
}
// Every base stands on a plate in its owner's colour, with a bright rim round all of it. From close by you hardly notice, from high up it is what you see first.
// OURS: in Clash a base has the whole map to itself, here it stands between real houses
const floors = new Map(); // street -> { key, m }
function bare(p) {
  if (!p.m) return;
  scene.remove(p.m);
  p.m.geometry.dispose();
  p.m.material.uniforms.map.value.dispose();
}
function plate(L) {
  const by = new Map();
  for (const q of L) if (q.n < 0 && !q.r.trap && !LOOSE.has(q.k)) by.has(q.i) ? by.get(q.i).push(q) : by.set(q.i, [q]);
  for (const [i, p] of floors)
    if (!by.has(i)) {
      bare(p);
      floors.delete(i);
    }
  for (const [i, Q] of by) {
    const key = Q[0].o + Q.map((q) => `${Math.round(q.r.x)},${Math.round(q.r.y)}`).join();
    let p = floors.get(i);
    if (p?.key === key) continue;
    if (!p) floors.set(i, (p = { key, m: null }));
    p.key = key;
    const mine = !AI.includes(COL[Q[0].o]),
      own = rgb(COL[Q[0].o]).map((v) => v / 255);
    order('plate', () => ({ L: Q.map(({ r }) => ({ x: r.x, y: r.y, a: r.a, w: r.w, d: r.d })) }), () => (p.key === key && floors.get(i) === p ? away(Q[0].r, mine) + 1 : null))
      .then(({ D, N, x, y, w, h }) => {
        if (p.key !== key || floors.get(i) !== p) return;
        bare(p);
        const t = new THREE.DataTexture(D, N, N, THREE.RedFormat),
          g = new THREE.BufferGeometry();
        t.magFilter = t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, 0, -y, x + w, 0, -y, x + w, 0, -y - h, x, 0, -y - h]), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        p.m = new THREE.Mesh(g, Object.assign(plateMat.clone(), { uniforms: { map: { value: t }, c1: { value: new THREE.Vector3(...own) }, c2: { value: new THREE.Vector3(...(mine ? [0.2, 0.1, 0] : [1, 1, 1])) } } }));
        p.m.renderOrder = 7.2;
        scene.add(p.m);
        redraw();
      })
      .catch((e) => e && console.warn('plate', e));
  }
}
const plateMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: null }, c1: { value: null }, c2: { value: null } },
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: 'varying vec2 q; varying float k; void main(){ q=uv; vec4 p=viewMatrix*vec4(position,1.); k=-p.z; gl_Position=projectionMatrix*p; }',
  fragmentShader:
    'uniform sampler2D map; uniform vec3 c1,c2; varying vec2 q; varying float k; void main(){ float d=texture2D(map,q).r*63.75-20.-4.6, f=smoothstep(120.,900.,k), px=max(fwidth(d),.02), w=max(1.1,px*(2.2+1.3*f)), o=max(.5,px*1.3), e=px*.7; float in1=1.-smoothstep(-e,e,d), line=in1*smoothstep(-w-e,-w+e,d), rim=(1.-smoothstep(o-e,o+e,d))*(1.-in1), halo=step(0.,d)*exp(-d/(5.+9.*f))*(.30+.35*f); vec3 c=mix(c1,c2,rim); float a=max(max(line,rim*.9),max(in1*mix(.28,.62,f),halo)); gl_FragColor=vec4(c,a); }',
});
export function show(list, owners, W = [], land = null) {
  // list: [{ i, o, k, l, lot, up, dead }], owners: Map street -> owner, land: which street every block belongs to (lloyd.js)
  if (!world.bMat) return;
  if (owners) {
    // without it the blocks keep the colours they have (lloyd-ui.js, paint)
    setLand(land);
    world.turf.tiles.forEach((_, n) => {
      const i = land && land[n] >= 0 ? land[n] : n,
        o = owners.has(i) ? owners.get(i) + 1 : 0;
      if (world.owner(n) !== o) setOwner(n, o);
    });
  }
  const L = list.map((q) => ({ ...q, n: /^r\d/.test(q.gid || '') ? +q.gid.slice(1) : -1, r: place(q.i, q.lot) })).filter((q) => q.r);
  walls(W);
  plate(L);
  // a few buildings that stand together are one piece, so one that changes does not redraw the street
  const sun = uni.sun.value.x.toFixed(2),
    want = new Map(),
    home = (list[0] || {}).i;
  for (const q of L) {
    // in a fight: everything that stands there from start to end is one piece, and what comes up out of the ground or goes off is another, so that one is soon drawn again
    const id = q.n >= 0 ? `${q.i}/${TRAP[q.k] || LOOSE.has(q.k) ? 'loose' : 'war'}` : `${q.i}/${q.i === home ? q.lot >> 3 : ''}`;
    if (!want.has(id)) want.set(id, []);
    want.get(id).push(q);
  }
  war3(want);
  let hit = false;
  const lane = (id) => id.slice(0, id.indexOf('/'));
  for (const [id, q] of sets)
    if (!want.has(id)) {
      // what comes in its place is still being made: it stays until that stands there, so a street never blinks
      if (q.g && [...want.keys()].some((k) => lane(k) === lane(id) && !sets.get(k)?.g)) leaving.push([lane(id), q]);
      else take(q);
      sets.delete(id);
      hit = true;
    }
  const bye = () => {
    for (const q of [...leaving]) {
      if ([...sets].some(([id, m]) => lane(id) === q[0] && !m.g)) continue;
      leaving.splice(leaving.indexOf(q), 1);
      take(q[1]);
    }
  };
  for (const [id, Q] of want) {
    const war = /\/war$/.test(id) ? 'up' : /\/ruins$/.test(id) ? 'down' : '',
      key = JSON.stringify(Q.map((q) => [q.k, q.l, q.lot, q.o, q.up, war ? 0 : q.dead, q.gid, Math.round(q.r.x), Math.round(q.r.y)])) + sun;
    let m = sets.get(id);
    if (!m) sets.set(id, (m = { key: '', g: null, hide: [], yards: [], guns: [] }));
    if (m.key === key) continue;
    m.key = key;
    const B = Q.map((q) => {
      const d = war === 'down' || (q.dead && !war) ? { k: 'rubble', l: 1 } : q,
        r = q.r;
      return { r, i: q.i, k: d.k, l: d.l, seed: Math.abs(Math.round(r.x * 7 + r.y * 3)) % 997, own: rgb(COL[q.o]), up: q.up, id: q.gid ?? `${q.i}.${q.lot}`, w: war === 'down' ? -q.n - 1 : q.n };
    });
    order('base', () => ({ L: B, sun: sunny(), light: lite.value, war: !!war }), () => (m.key === key && sets.get(id) === m ? away(Q[0].r, Q[0].i === home) : null))
      .then((o) => {
        if (m.key !== key || sets.get(id) !== m) return;
        take(m);
        m.hide = war === 'down' ? [] : Q.flatMap((q) => under(q.r));
        m.yards = war === 'down' ? [] : Q.map((q) => ({ ...q.r, w: q.r.w - (q.r.trap ? 0 : 2), d: q.r.d - (q.r.trap ? 0 : 3), f: 0 }));
        if (war === 'up') Q.forEach((q, i) => q.n < 128 && hits.at(q.n, q.r.x, q.r.y, o.h[i]));
        m.g = hang(o, war);
        if (o.soft) m.g.add(flat(o.soft, 7.5, soil));
        for (const g of o.guns) {
          const e = gunMesh(g, war ? g.w : undefined);
          scene.add(e);
          guns.set(g.id, e);
          m.guns.push([g.id, e]);
        }
        m.lamps = war && { L: o.lights, w: o.lw };
        glowOf.set(m.g, war ? o.lights.filter((_, i) => !out.has(o.lw[i])) : o.lights);
        scene.add(m.g);
        bye();
        settle();
      })
      .catch((e) => e && console.warn('base', e));
  }
  bye();
  heat();
  fence = W;
  const wkey = W.map((w) => `${w.id}${w.P.length}${(w.P[0] || {}).x1}${(w.P.at(-1) || {}).y2}`).join();
  if (hit || wkey !== wsig) settle();
  wsig = wkey;
}
const LOOSE = new Set(['hid', 'empty', 'crater', 'pit']); // a gun that hides, and what traps leave
const out = new Set(); // buildings that fell in this fight: their lamps are out
function war3(want) {
  // the rubble of every building lies ready under it from the start
  for (const [id, Q] of [...want]) if (/\/war$/.test(id)) want.set(id.replace('war', 'ruins'), Q);
}
export const tall = (n) => hits.h[n] || 0;
export const harm = hits.set; // how each building of a base in a fight is doing (raid-art.js, ruins)
export function fresh() {
  // a new fight: everything stands
  hits.clear();
  out.clear();
}
export function dark(n) {
  // it fell: no more light from there
  out.add(n);
  for (const m of sets.values()) if (m.g && m.lamps) glowOf.set(m.g, m.lamps.L.filter((_, i) => !out.has(m.lamps.w[i])));
  lamps();
}
const leaving = []; // [street, set]: being replaced
let hot = 0;
function heat() {
  // the surfaces of a fight are got ready at a quiet moment long before the first one, one at a time
  if (hot) return;
  hot = 1;
  let L = null;
  const go = () => {
    if (calmFor() < 900) return void setTimeout(go, 500);
    L ||= [...Object.values(warm()), turret([0, 0, 0], 0, 0)];
    prime(L.shift());
    if (L.length) setTimeout(go, 220);
  };
  setTimeout(go, 5000);
}
const sets = new Map(); // 'street/bunch' -> { key, g: its meshes, hide: the real houses it stands on, yards, guns }
let fence = [],
  wsig = '',
  soonTidy = 0;
function take(m) {
  // off the map again
  if (m.g) drop(m.g);
  m.g = null;
  for (const [id, e] of m.guns) {
    scene.remove(e);
    e.geometry.dispose();
    e.material.dispose();
    if (guns.get(id) === e) guns.delete(id);
  }
  m.guns = [];
  m.hide = [];
  m.yards = [];
}
function settle() {
  // after something was put up or taken down: no old houses, trees or parked cars where it stands, and its lamps lit
  redraw();
  if (soonTidy) return;
  soonTidy = 1;
  queueMicrotask(() => {
    soonTidy = 0;
    war.hide = [];
    war.rects = [];
    for (const m of [...sets.values(), ...leaving.map((q) => q[1])]) {
      war.hide.push(...m.hide);
      war.rects.push(...m.yards);
    }
    for (const w of fence) for (const p of w.P) war.rects.push({ ...strip(p), f: 0, thin: 1 }); // no trees or parked cars in the wall
    lamps();
    clear();
    look && look.stale();
    redraw();
  });
}
// ---------- guns turn and kick, so each is its own piece ----------
const guns = new Map();
function turret(at, a, w) {
  const up = w !== undefined, // it shakes and falls with the building it stands on
    src = up ? warm().solid : world.bMat;
  const M = Object.assign(src.clone(), {
    uniforms: {
      ...(up ? { ...src.uniforms, wn: { value: w } } : { ...uni, calm: { value: 0 } }),
      gp: { value: new THREE.Vector3(...at) },
      gt: { value: 0 },
      gk: { value: 0 },
      gf: { value: new THREE.Vector2(Math.cos(a), -Math.sin(a)) },
    },
  });
  M.vertexShader = `uniform vec3 gp; uniform float gt,gk; uniform vec2 gf; vec2 tn(vec2 v){ float c=cos(gt),s=sin(gt); return vec2(v.x*c+v.y*s,-v.x*s+v.y*c); } vec3 gx(){ vec3 p=position; p.xz-=gf*gk; p.xz=tn(p.xz-gp.xz)+gp.xz; return p; }\n${src.vertexShader.replace('attribute float wn', 'uniform float wn').replace('knock(position)', 'knock(gx())').replace('vN=normal', 'vN=vec3(tn(normal.xz),normal.y).xzy').replace('vP=position', 'vP=gx()').replace('vec4(position,1.)', 'vec4(gx(),1.)')}`;
  return M;
}
function gunMesh(G, w) {
  const m = new THREE.Mesh(solidGeo(G.g), turret(G.at, G.a, w));
  m.renderOrder = 10;
  m.frustumCulled = false;
  m.userData = { rest: G.a, want: G.a, now: G.a, kick: 0 };
  return m;
}
export function aim(id, a, fire) {
  const m = guns.get(id);
  if (!m) return;
  m.userData.want = a;
  if (fire) m.userData.kick = 1;
}
export const muzzle = (id) => (guns.has(id) ? guns.get(id).material.uniforms.gp.value : null); // where a turning gun pivots
export function turn(dt) {
  beat.value += dt; // what shakes and glows stands still when the fight does
  for (const m of guns.values()) {
    const u = m.userData,
      e = Math.atan2(Math.sin(u.want - u.now), Math.cos(u.want - u.now));
    if (Math.abs(e) < 0.002 && !u.kick) continue;
    u.now += e * Math.min(1, dt * 9);
    u.kick = Math.max(0, u.kick - dt * 4);
    m.material.uniforms.gt.value = u.now - u.rest;
    m.material.uniforms.gk.value = u.kick * u.kick * 1.3;
    redraw();
  }
}
// ---------- how far a defence reaches, drawn on the ground ----------
const reachG = new THREE.Group();
scene.add(reachG);
let reachKey = '';
export function reach(L, f = 1) {
  const key = JSON.stringify(L);
  if (key === reachKey) return;
  reachKey = key;
  for (const m of [...reachG.children]) {
    reachG.remove(m);
    m.geometry.dispose();
  }
  if (L.length) {
    const S = [];
    for (const { x, y, r, c } of L)
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * 6.2832,
          b = ((i + 1) / 72) * 6.2832,
          put = (t, q, k) => S.push(x + Math.cos(t) * q, -(y + Math.sin(t) * q), ...c, k),
          band = (p, q, k, l) => {
            put(a, p, k);
            put(a, q, l);
            put(b, q, l);
            put(a, p, k);
            put(b, q, l);
            put(b, p, k);
          };
        band(0, r - 1, 26 * f, 52 * f);
        band(r - 1.4, r - 1.1, 0, 255);
        band(r - 1.1, r - 0.1, 255, 255);
        band(r - 0.1, r + 0.2, 255, 0);
      }
    reachG.add(groundMesh(S, 8.6, ringMat));
  }
  redraw();
}
const zoneG = new THREE.Group();
scene.add(zoneG);
let zoneKey = '';
export function zone(Z, hot) {
  // the line around a base that nobody can be dropped inside; hot = red right now
  const key = Z ? `${Z[0]}|${Z.length}|${hot}` : '';
  if (key === zoneKey) return;
  zoneKey = key;
  for (const m of [...zoneG.children]) {
    zoneG.remove(m);
    m.geometry.dispose();
  }
  if (Z) {
    const S = [],
      put = (p, c) => S.push(p[0], -p[1], ...c),
      c = Z.reduce((a, p) => [a[0] + p[0] / Z.length, a[1] + p[1] / Z.length], [0, 0]),
      out = (p, k) => {
        const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
        return [p[0] + ((p[0] - c[0]) / d) * k, p[1] + ((p[1] - c[1]) / d) * k];
      },
      F = [235, 30, 24, hot ? 120 : 34],
      E = hot ? [255, 70, 50, 255] : [255, 255, 255, 235];
    Z.forEach((p, i) => {
      const q = Z[(i + 1) % Z.length];
      put(c, F);
      put(p, F);
      put(q, F);
      for (const v of [p, out(p, 1.1), out(q, 1.1), p, out(q, 1.1), q]) put(v, E);
    });
    zoneG.add(groundMesh(S, 8.5, ringMat));
  }
  redraw();
}
const ringMat = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: 'attribute vec4 rgba; varying vec4 c; void main(){ c=rgba; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec4 c; void main(){ gl_FragColor=c; }',
});
// ---------- small pictures of any building or fighter for the menus, taken from the same models ----------
const YARD = [
  [1, 1, 1, -1],
  [1, -1, -1, -1],
  [-1, -1, -1, 1],
  [-1, 1, 1, 1],
].map((q) => ({ x1: q[0] * 4.4, y1: q[1] * 4.4, x2: q[2] * 4.4, y2: q[3] * 4.4, c: 3 }));
// who stands where on a card: forward, to the left. Close together, like a group photo
const PHOTO = {
  goon: [[0.95, 0.12], [-0.1, 1.05], [-0.25, -0.95], [-1.3, 0.5], [-1.4, -0.45]],
  sparky: [[0.8, 0.1], [-0.5, 1.15], [-0.8, -1]],
  wb: [[0.7, -0.05], [-0.7, 1.15], [-0.9, -1.1]],
  rocket: [[0.8, 0], [-1, 1.35], [-1.1, -1.25]],
  medic: [[0.8, 0], [-0.8, 1.05], [-0.9, -1]],
  pirate: [[1.2, 0], [-1.2, 1.55], [-1.7, -1.5]],
  drone: [[1, 0.1], [-1.1, 1.6], [-1.5, -1.5]],
  ice: [[0, 0]],
  boss: [[0, 0]],
};
// how far off the camera is, how high it looks, how steeply down, which way they turn, and how far to the side it looks
const SHOT = { goon: [5.6, 1.5, 0.1], sparky: [5.7, 1.5, 0.12], wb: [6, 1.45, 0.14], rocket: [6.2, 1.6, 0.1, -0.3, -0.14], medic: [5.7, 1.5, 0.12], ice: [13.6, 1.5, 0.34], pirate: [9, 1.15, 0.28], drone: [8, 0.05, 0.12] },
  PORTRAIT = [[5.5, 1.52, 0.06, 0], [6.9, 1.5, 0.06, 0.34, 0.16], [5.6, 1.62, 0.06, 0], [5.6, 1.62, 0.06, 0.1]];
function posed(S, C, k, l, o) {
  // the front of a squad, or a Boss, in their owner's colour, close enough to fill a card
  const boss = k === 'boss',
    G = PHOTO[k],
    [how] = LOOK[k],
    [d, h, up, turned = 0, side = 0] = boss ? PORTRAIT[o] || PORTRAIT[0] : k === 'ice' && l > 1 ? [15, 1.6, 0.34] : SHOT[k],
    c = COL[o] === '#ffb21a' ? [1, 0.72, 0.13] : rgb(COL[o]).map((v) => v / 255),
    M = body(how, 1, { pivot: l > 1 ? -0.5 : -1.8 }),
    a = -1.12 + turned,
    at = G.map(([f, s]) => [f * Math.cos(a) - s * Math.sin(a), -(f * Math.sin(a) + s * Math.cos(a))]),
    who = Object.keys(PHOTO).indexOf(k) * 0.113 + 0.02, // not the same face on every card
    m = new THREE.Mesh(
      instanced(model(boss ? `boss${o}` : k, l), {
        inst: [at.flatMap(([x, z], i) => [x, z, a + (i ? (i % 2 ? 0.16 : -0.2) : 0), i * 2]), 4],
        icol: [at.flatMap(() => [...c, 0]), 4],
        act: [at.flatMap(() => [0, 0, 0.16, 0]), 4],
        pose: [at.flatMap((_, i) => [0, 0, i ? (i % 2 ? -0.35 : 0.4) : how === 'roll' ? 0.35 : 0.1, 0]), 4],
        more: [at.flatMap((_, i) => [(i * 0.317 + who) % 1, 0]), 2],
      }),
      M,
    );
  m.frustumCulled = false;
  S.add(m);
  C.position.set(d * 0.3 + side, h + d * up, d * 0.95);
  C.lookAt(side, h, 0);
  return [m.geometry, M];
}
function parked(S, C, load, o) {
  // one of their trucks with its trailer, seen from the front corner
  const c = COL[o] === '#ffb21a' ? [1, 0.72, 0.13] : rgb(COL[o]).map((v) => v / 255),
    a = -0.95,
    M = prop();
  const L = [
    ['semi', 8.2],
    [load, -2.7],
  ].map(([k, f]) => {
    const m = new THREE.Mesh(instanced(model(k), { at: [[Math.cos(a) * f, 0, -Math.sin(a) * f, 1], 4], rot: [[a, 0, 0, 0], 4], icol: [[...c, 0], 4] }), M);
    m.frustumCulled = false;
    S.add(m);
    return m.geometry;
  });
  C.position.set(13, 16, 44);
  C.lookAt(0.6, 3.2, 1);
  return [...L, M];
}
const pics = new Map(),
  W2 = 224;
let target = null;
export const seen = (k, l, o = 0) => pics.get(`${k}|${l}|${o}`) || '';
export function pic(kind, l, o = 0) {
  if (!world.bMat) return '';
  const key = `${kind}|${l}|${o}`;
  if (pics.has(key)) return pics.get(key);
  const mood0 = getMood(); // building pictures are always taken by day
  if (mood0.time !== 'day') setMood({ time: 'day', now: true });
  mats();
  const R = window.pcw.renderer,
    S = new THREE.Scene(),
    C = new THREE.PerspectiveCamera(24, 1, 1, 400);
  let kill = [];
  if (kind.startsWith('@')) {
    // the whole squad in its ranks, in its owner's colour, close enough to fill a card
    kill = posed(S, C, kind.slice(1), l, o);
  } else if (kind.startsWith('#')) kill = parked(S, C, kind.slice(1), o);
  else {
    const fe = kind === 'fence',
      r = { x: 0, y: 0, a: 180, ...LOT },
      out = pen(sunny());
    const h = fe
        ? drawWalls(
            out,
            YARD.map((p) => ({ ...p, l })),
            rgb(COL[o]),
          )
        : drawStreet(out, r, 0, kind, l, 5, rgb(COL[o]), null),
      b = weld([{ out, h }]),
      g = hang(b);
    if (b.soft) g.add(flat(b.soft, 7.5, soil));
    if (out.gun) {
      const m = gunMesh({ g: out.gun.done(), at: out.gunAt, a: -Math.PI / 2 });
      m.material.uniforms.gt.value = -0.55;
      g.add(m);
    }
    S.add(g);
    g.traverse((m) => m.geometry && kill.push(m.geometry));
    const T =
      kind === 'cannon'
        ? [0, 1.6, 3.4, [47, 47, 49, 50, 50, 57, 60][l - 1]]
        : fe
          ? [0, 1.4, 0, 33]
          : TRAP[kind]
            ? [0, 0.3, 0, 27]
            : [0, 1.5 + Math.max(0, h - 11) * 0.3, 0, 66 + Math.max(0, h - 11) * 1.9];
    C.position.set(T[0] + T[3] * 0.32, T[3] * 0.66, T[2] + T[3] * 0.68);
    C.lookAt(T[0], T[1], T[2]);
  }
  C.updateMatrixWorld();
  target ||= new THREE.WebGLRenderTarget(W2, W2, { samples: 4 });
  const e = uni.eye.value.clone(),
    k = R.getClearAlpha();
  uni.eye.value.copy(C.position);
  R.setClearAlpha(0);
  R.setRenderTarget(target);
  R.clear();
  R.render(S, C);
  const P = new Uint8Array(W2 * W2 * 4);
  R.readRenderTargetPixels(target, 0, 0, W2, W2, P);
  R.setRenderTarget(null);
  R.setClearAlpha(k);
  uni.eye.value.copy(e);
  kill.forEach((q) => q.dispose());
  if (mood0.time !== 'day') setMood({ ...mood0, now: true });
  redraw();
  const V = document.createElement('canvas');
  V.width = V.height = W2;
  const X = V.getContext('2d'),
    D = X.createImageData(W2, W2);
  for (let y = 0; y < W2; y++) D.data.set(P.subarray((W2 - 1 - y) * W2 * 4, (W2 - y) * W2 * 4), y * W2 * 4);
  X.putImageData(D, 0, 0);
  const u = V.toDataURL();
  pics.set(key, u);
  return u;
}
const soil = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide, // worn ground that fades into the lawn
  vertexShader:
    'attribute vec4 rgba; varying vec4 c; varying vec2 q; void main(){ c=rgba; q=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `${HAZE} varying vec4 c; varying vec2 q; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ float m=n(q*.55)*.6+n(q*1.9)*.4, a=c.a*smoothstep(0.,.35,c.a*1.25-m*.42+.12); vec3 L=amb+sunC*max(sun.y,0.)+lmAt(q)*night*1.35; gl_FragColor=vec4(c.rgb*L*(.9+m*.2)*(1.-wet*.3),a); }`,
});
function groundMesh(S, order, mat) {
  return flat(earth(S), order, mat);
}
function flat({ p, k }, order, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('rgba', new THREE.BufferAttribute(k, 4, true));
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = order;
  m.frustumCulled = false;
  return m;
}
const v3 = new THREE.Vector3();
export const at = (x, y, h = 0) => {
  v3.set(x, h, -y).project(camera);
  return [((v3.x + 1) / 2) * innerWidth, ((1 - v3.y) / 2) * innerHeight, v3.z < 1];
};
const box = document.getElementById('plates');
let plates = [];
export function setPlates(L) {
  // [{ x, y, h, html, cls, on }]
  const key = JSON.stringify(L.map((q) => [q.x, q.y, q.html, q.cls]));
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.textContent = '';
  plates = L.map((q) => {
    const e = document.createElement(q.on ? 'button' : 'div');
    e.className = `plate ${q.cls || ''}`;
    e.innerHTML = q.html;
    e.style.visibility = 'hidden';
    if (q.on) e.onclick = q.on;
    box.append(e);
    return { ...q, e };
  });
  redraw();
}
export function ride(L) {
  // labels on something that moves: only written again when their words change, otherwise they just go along
  const key = `ride${JSON.stringify(L.map((q) => [q.html, q.cls]))}`;
  if (box.dataset.key === key) return L.forEach((q, i) => Object.assign(plates[i], { x: q.x, y: q.y }));
  setPlates(L);
  box.dataset.key = key;
}
const before = hooks.drawn;
let bars = [], // where the buttons and the counters stand, looked up twice a second
  barred = 0,
  kept = '';
hooks.drawn = (now) => {
  before && before(now);
  trim();
  if (now - barred > 500) {
    barred = now;
    bars = [...document.querySelectorAll('#ui:not([hidden]) :is(.tl, .tr, .mid, .btn, .tab), #sky:not([hidden]), #fixer:not([hidden])')].map((e) => e.getBoundingClientRect());
    const k = bars.map((b) => `${b.left | 0},${b.top | 0},${b.right | 0},${b.bottom | 0}`).join(';');
    if (k !== kept) {
      // the names of well-known buildings keep clear of them too (map.js, layoutLabels)
      kept = k;
      hooks.zones = bars.map((b) => [b.left, b.top, b.right, b.bottom]);
      redraw();
    }
  }
  for (const p of plates) {
    const [x, y, ok] = at(p.x, p.y, p.h || 0),
      on = ok && cam.d < (p.far || 1400) && x > -30 && x < innerWidth + 30 && y > 30 && y < innerHeight;
    p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    if (on && /^mk/.test(p.cls || '')) {
      // a marker's words stay on the screen, also when the spot itself is right at the edge
      const t = p.e.firstElementChild,
        w = (p.w ||= t.offsetWidth / 2 + 8);
      t.style.transform = `translateX(${(Math.max(w, Math.min(innerWidth - w, x)) - x).toFixed(1)}px)`;
    }
    p.e.style.visibility = on ? '' : 'hidden';
    if (on && !/^mk/.test(p.cls || '')) {
      // a name over a street steps aside for your name, your money and the buttons
      const w = (p.w ||= p.e.offsetWidth) / 2 - 5,
        h = (p.hi ||= p.e.offsetHeight),
        under = bars.some((q) => x - w < q.right && x + w > q.left && y - h + 5 < q.bottom && y - 5 > q.top);
      if (under !== !!p.under) p.e.classList.toggle('under', (p.under = under));
    }
    p.X = on ? x : NaN;
    p.Y = y;
  }
  roomy();
};
function roomy() {
  // what a spot is good for is written out where there is room. Where two labels, or a label and a green plus, would run into each other it shows the picture and the number only
  const done = [];
  for (const p of plates) {
    if (p.cls !== 'bo' || !(p.X >= 0 && p.X <= innerWidth)) continue;
    const side = (w) => Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, p.X)), // and it stays on the screen
      x = side(p.w),
      bare = plates.some((q) => q !== p && q.w && Math.abs((q.X || -999) - x) < (q.w + p.w) / 2 - 4 && p.Y - p.hi < q.Y - 4 && p.Y - 4 > q.Y - q.hi);
    if (bare !== !!p.bare) p.e.classList.toggle('bare', (p.bare = bare));
    const w = bare ? (p.bw ||= p.e.offsetWidth) : p.w,
      h = bare ? (p.bh ||= p.e.offsetHeight) : p.hi,
      cx = side(w);
    let y = p.Y;
    for (const q of done) if (Math.abs(q.x - cx) < (q.w + w) / 2 + 2 && y - h < q.y + 2 && y > q.y - q.h - 2) y = q.y - q.h - 3; // two numbers on top of each other: one moves up
    done.push({ x: cx, y, w, h });
    const go = `translate(${(cx - p.X).toFixed(1)}px,${(y - p.Y).toFixed(1)}px)`;
    if (go !== p.go) p.e.firstElementChild.style.transform = p.go = go;
  }
}

// ---------- the crew in a raid: see raid-art.js ----------
export { open, close, dust, boom, fall, shot, draw, marks, ev, kick, who } from './raid-art.js';

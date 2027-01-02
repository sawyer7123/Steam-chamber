// Draws your base, rival bases and raids on the real Lloyd map.
import { THREE, cam, camera, hooks, inside, redraw, scene, setLand, setOwner, setOutfits, uni, world } from './map.js';
import { look, setMood, getMood } from './map.js';
import { drawWalls, drawStreet } from './street-art.js';
import { clear, houses, survey, under, war } from './lots.js';
import { HAZE, pen, seal, mats, trim, join, U } from './kit3.js';
import { model, body, instanced, prop, LOOK } from './people.js';
import { COL, MATE, TRAP, spotOf } from './rules.js';
import { TOWN, data } from './towns.js';
export { COL, MATE };
const num = (h) => parseInt(h.slice(1), 16),
  rgb = (h) => [num(h) >> 16, (num(h) >> 8) & 255, num(h) & 255];
setOutfits(COL.map((c) => ({ name: '', color: num(c) })));
export const spot = (i) => {
  const c = world.turf.tiles[i].c;
  return { x: c[0] / 10, y: c[1] / 10 };
};
// ---------- where a building can go: real house lots, squared up to the street in front of them ----------
export const LOT = { w: 25, d: 27 };
let roads = null;
data('roads').then((d) => {
    roads = new Map();
    const N = d.n,
      put = (x, y, X, Y, h) => {
        // roads.json is in fifths of a metre
        const s = [x / 5, y / 5, X / 5, Y / 5, h],
          n = Math.ceil(Math.hypot(X - x, Y - y) / 200) || 1,
          seen = new Set();
        for (let i = 0; i <= n; i++)
          for (let a = -1; a < 2; a++)
            for (let b = -1; b < 2; b++) {
              const k = `${Math.floor((x + ((X - x) * i) / n) / 300) + a}_${Math.floor((y + ((Y - y) * i) / n) / 300) + b}`;
              if (seen.has(k)) continue;
              seen.add(k);
              if (!roads.has(k)) roads.set(k, []);
              roads.get(k).push(s);
            }
      };
    for (const [a, b, c, m] of d.e) {
      const L = [N[a * 2], N[a * 2 + 1], ...m, N[b * 2], N[b * 2 + 1]],
        h = ROADW[c] || 5;
      for (let i = 0; i + 3 < L.length; i += 2) put(L[i], L[i + 1], L[i + 2], L[i + 3], h);
    }
  });
const ROADW = { 1: 4, 2: 5.5, 3: 5.5, 4: 8, 5: 11 };
export const ready = () => !!roads;
function road(x, y) {
  let m = 1e9,
    o = null;
  for (const s of roads.get(`${Math.floor(x / 60)}_${Math.floor(y / 60)}`) || []) {
    const dx = s[2] - s[0],
      dy = s[3] - s[1],
      t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1))),
      X = s[0] + dx * t,
      Y = s[1] + dy * t,
      e = Math.hypot(X - x, Y - y) - s[4];
    if (e < m) {
      m = e;
      o = { e, s, X, Y, dx, dy };
    }
  }
  return o;
}
const memo = new Map(),
  anchors = new Map();
export function anchor(i, at) {
  // your own address: the base on this block stands round it, not where the block is fullest
  const was = anchors.get(i);
  if (was && at && was[0] === at[0] && was[1] === at[1]) return;
  if (at) anchors.set(i, at);
  else if (!anchors.delete(i)) return;
  memo.delete(i);
}
const cor = (r, g = 0) => {
  const a = (r.a * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    w = r.w / 2 + g,
    d = r.d / 2 + g;
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([u, v]) => [r.x + u * c - v * s, r.y + u * s + v * c]);
};
const apart = (p, q) => {
  for (const r of [p, q]) {
    const a = (r.a * Math.PI) / 180;
    for (const [x, y] of [
      [Math.cos(a), Math.sin(a)],
      [-Math.sin(a), Math.cos(a)],
    ]) {
      const A = p.k.map((c) => c[0] * x + c[1] * y),
        B = q.k.map((c) => c[0] * x + c[1] * y);
      if (Math.max(...A) <= Math.min(...B) + 0.01 || Math.max(...B) <= Math.min(...A) + 0.01) return true;
    }
  }
  return false;
};
export function lots(i) {
  if (memo.has(i)) return memo.get(i);
  const T = world.turf.tiles[i],
    own = anchors.get(i),
    c = own ? { x: own[0], y: own[1] } : spot(i),
    H = survey(i),
    L = [],
    big = H.filter((b) => b.area > 420),
    homes = H.filter((b) => b.area > 55 && b.area < 420 && b.kind !== 'shed');
  if (!roads) return [];
  for (const b of homes) {
    const q = road(b.x, b.y);
    if (!q || q.e > 24) continue;
    const l = Math.hypot(q.dx, q.dy) || 1;
    let nx = -q.dy / l,
      ny = q.dx / l;
    if (nx * (q.X - b.x) + ny * (q.Y - b.y) < 0) {
      nx = -nx;
      ny = -ny;
    }
    for (const s of [0, -7, 7]) {
      const x = b.x + ny * s,
        y = b.y - nx * s,
        g = road(x, y);
      if (!g || (g.s !== q.s && Math.abs(g.dx * q.dy - g.dy * q.dx) > 0.2 * l * Math.hypot(g.dx, g.dy))) continue;
      const f = g.e - 1.6 - LOT.d / 2,
        r = { x: x + nx * f, y: y + ny * f, a: (Math.atan2(ny, nx) * 180) / Math.PI - 90, ...LOT };
      const K = cor(r, 0),
        M = cor(r, 5);
      if (
        !M.every(([x, y]) => inside(T.ring, x, -y, 0)) ||
        [...K, ...K.map((p, n) => [(p[0] + K[(n + 1) % 4][0]) / 2, (p[1] + K[(n + 1) % 4][1]) / 2]), [r.x, r.y]].some(
          ([x, y]) => (road(x, y) || { e: 99 }).e < 0.6,
        )
      )
        continue;
      r.k = K;
      r.home = 1;
      if (big.some((o) => Math.hypot(o.x - r.x, o.y - r.y) < 16 + Math.sqrt(o.area) / 2)) continue;
      r.e = Math.hypot(r.x - c.x, r.y - c.y) + (s ? 4 : 0) + (ny > 0.3 ? 60 : ny > -0.6 ? 35 : 0);
      L.push(r);
    }
  }
  const M = [];
  for (const g of T.g) {
    const a = (g[2] * Math.PI) / 180,
      C = Math.cos(a),
      S = Math.sin(a),
      n = 2;
    for (let x = 0; x < g[5]; x++)
      for (let y = 0; y < g[6]; y++)
        if (g[7][y * g[5] + x] === '1')
          for (let k = 0; k < n; k++) {
            const u = (x + (k + 0.5) / n - g[5] / 2) * g[3],
              v = (y + 0.5 - g[6] / 2) * g[4],
              X = g[0] + u * C - v * S,
              Y = g[1] + u * S + v * C,
              q = road(X, Y);
            let r = null; // shops, schoolyards and fields: any open lot, on its street when there is one
            if (q && q.e < 45) {
              const l = Math.hypot(q.X - X, q.Y - Y) || 1,
                nx = (q.X - X) / l,
                ny = (q.Y - Y) / l,
                f = q.e - 1.6 - LOT.d / 2;
              r = { x: X + nx * f, y: Y + ny * f, a: (Math.atan2(ny, nx) * 180) / Math.PI - 90, ...LOT };
            } else r = { x: X, y: Y, a: Math.cos(a) > 0 ? g[2] + 180 : g[2], ...LOT };
            r.k = cor(r);
            if (
              !cor(r, 5).every(([x, y]) => inside(T.ring, x, -y, 0)) ||
              [...r.k, [r.x, r.y]].some(([x, y]) => (road(x, y) || { e: 99 }).e < 0.4)
            )
              continue;
            if (H.some((o) => o.area > 600 && Math.hypot(o.x - r.x, o.y - r.y) < 16 + Math.sqrt(o.area) / 2)) continue;
            r.e = Math.hypot(r.x - c.x, r.y - c.y);
            M.push(r);
          }
  }
  // one tight base like a real village: start where the most lots sit close together, then keep taking the nearest one
  const A = [...L, ...M],
    O = [],
    cost = (h, q) => Math.hypot(q.x - h.x, q.y - h.y) + (q.home ? 0 : 14);
  let h = null,
    best = 1e9;
  for (const p of own ? A : L.length ? L : M) {
    if (own && Math.hypot(p.x - c.x, p.y - c.y) > 260 && best < 1e9) continue;
    const D = [],
      T = [];
    for (const q of A) {
      const d = cost(p, q);
      if (d < 170) D.push([d, q]);
    }
    D.sort((a, b) => a[0] - b[0]);
    let sum = 0;
    for (const [d, q] of D) {
      if (T.length >= 14) break;
      if (T.every((o) => apart(o, q))) {
        T.push(q);
        sum += d;
      }
    }
    sum += (14 - T.length) * 200 + (1 - Math.cos((p.a * Math.PI) / 180 + Math.PI)) * 90 + (own ? Math.hypot(p.x - c.x, p.y - c.y) * 9 + (p.home ? 0 : 160) : p.e * 0.3);
    if (sum < best) {
      best = sum;
      h = p;
    }
  }
  if (h) {
    for (const q of A) q.e = q === h ? -1 : cost(h, q);
    A.sort((p, q) => p.e - q.e);
    for (const q of A) if (O.length < 40 && O.every((o) => apart(o, q))) O.push(q); // the first 40 never change: saved games count on them
    // then the back yards and open ground between them, nearest first, so a block really fills up
    const t = (h.a * Math.PI) / 180,
      C = Math.cos(t),
      S = Math.sin(t),
      Y = [];
    for (let u = -13; u <= 13; u++)
      for (let v = -13; v <= 13; v++) {
        const x = h.x + (u * C - v * S) * 9,
          y = h.y + (u * S + v * C) * 9,
          g = road(x, y);
        if (g && g.e < 14) continue;
        const r = { x, y, a: h.a, ...LOT, e: Math.hypot(x - h.x, y - h.y) };
        r.k = cor(r);
        if (r.e > 120 || !cor(r, 4).every(([X, Z]) => inside(T.ring, X, -Z, 0))) continue;
        if (r.k.some(([X, Z]) => (road(X, Z) || { e: 99 }).e < 0.6)) continue;
        if (H.some((o) => o.area > 420 && Math.hypot(o.x - x, o.y - y) < 16 + Math.sqrt(o.area) / 2)) continue;
        Y.push(r);
      }
    const Z = [...Y, ...A].sort((p, q) => p.e - q.e);
    for (const q of Z) if (O.length < 72 && !O.includes(q) && O.every((o) => apart(o, q))) O.push(q);
  }
  memo.set(i, O);
  return O;
}
export const clutter = (i) => {
  // how much on a street would hide a fight: the stacks and tanks of a plant first of all, then warehouses. A street with homes on it is what a base should stand in
  const L = survey(i);
  return L.reduce((n, b) => n + (/^(tank|unit|stack|rack)$/.test(b.kind) ? 3000 : b.area > 420 ? b.area : 0), 0) + (L.filter((b) => b.kind === 'house').length < 20 ? 18000 : 0);
};
const fixed = new Map(); // 'street.lot' -> a building of a street that came with a link
export const fix = (i, L) => L.forEach((b) => fixed.set(`${i}.${b.lot}`, { x: b.x, y: b.y, a: b.a, ...(TRAP[b.k] ? { w: 6.5, d: 6.5, trap: 1 } : LOT) }));
export const place = (i, lot) => fixed.get(`${i}.${lot}`) || spotOf(lots(i), lot); // where a building stands. Traps have their own small spots beside the lots
const stand = new Map();
export function around(all) {
  const list = all.filter((b) => !TRAP[b.k]);
  const k = list.map((b) => `${Math.round(b.x)},${Math.round(b.y)}`).join();
  let m = stand.get(k);
  if (!m) {
    m = houses(list.map((b) => ({ ...b, r: { x: b.x, y: b.y, a: b.a || 0, ...LOT } })));
    if (stand.size > 40) stand.delete(stand.keys().next().value);
    stand.set(k, m);
  }
  return m;
} // ordinary houses the crews have to walk round
const baked = new Map(),
  group = new THREE.Group();
scene.add(group);
let sig = '',
  wsig = '',
  yards = [];
function bake(q) {
  const r = q.r;
  const key = [q.k, q.l, r.x.toFixed(1), r.y.toFixed(1), q.o, q.up, uni.sun.value.x.toFixed(2)].join('|');
  let b = baked.get(key);
  if (b) return b;
  const out = pen();
  out.soft = [];
  out.lights = [];
  const h = drawStreet(out, r, q.i, q.k, q.l, Math.abs(Math.round(r.x * 7 + r.y * 3)) % 997, rgb(COL[q.o]), q.up);
  b = seal(out, h);
  b.soft = out.soft;
  b.lights = out.lights;
  if (out.gun) b.gun = { g: out.gun, at: out.gunAt, a: ((r.a + 90) * Math.PI) / 180 };
  if (baked.size > 300) baked.delete(baked.keys().next().value);
  baked.set(key, b);
  return b;
}
// walls are their own meshes, a dozen pieces each in a raid, so one broken piece does not redraw the base
const wallG = new Map();
export function walls(L) {
  // L = [{ id, o, P: [{ x1, y1, x2, y2, l, c, g }] }], l = 0 when a piece is broken
  const want = new Set(),
    sun = uni.sun.value.x.toFixed(2);
  let hit = false;
  mats();
  for (const w of L) {
    const BUNCH = w.id === 'raid' ? 12 : 48;
    for (let i = 0; i < w.P.length; i += BUNCH) {
      const Q = w.P.slice(i, i + BUNCH),
        id = `${w.id}/${i}`,
        key = Q.map((p) => `${p.x1},${p.y1},${p.x2},${p.y2},${p.l}`).join('|') + sun;
      want.add(id);
      const old = wallG.get(id);
      if (old && old.key === key) continue;
      if (old) drop(old.g);
      const out = pen(),
        g = new THREE.Group();
      out.soft = [];
      out.lights = [];
      const h = drawWalls(out, Q, rgb(COL[w.o]));
      glowOf.set(g, out.lights);
      join(g, [seal(out, h)]);
      scene.add(g);
      wallG.set(id, { key, g });
      hit = true;
    }
  }
  for (const [id, q] of wallG)
    if (!want.has(id)) {
      drop(q.g);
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
      I = cor(q, out - 1.2),
      M = cor(q, out),
      O = cor(q, out + (out ? 1.6 : 0.4)),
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
export const onRoad = (x, y) => (road(x, y) || { e: 99 }).e < 0.3;
const BORDER = TOWN.border ?? 1e6; // the border markers stand here on the Lloyd map, and the border runs straight north and south
export const facts = (i) => {
  const H = survey(i).filter((b) => b.area > 60 && (b.kind === 'metal' || b.kind === 'shed'));
  return (q) => around1(q, H);
};
function around1(q, H) {
  // what is really around a lot: metres to a main road, to the nearest steel shed and to the border
  let main = 99;
  for (const s of roads.get(`${Math.floor(q.x / 60)}_${Math.floor(q.y / 60)}`) || [])
    if (s[4] >= 8) {
      const dx = s[2] - s[0],
        dy = s[3] - s[1],
        t = Math.max(0, Math.min(1, ((q.x - s[0]) * dx + (q.y - s[1]) * dy) / (dx * dx + dy * dy || 1)));
      main = Math.min(main, Math.hypot(s[0] + dx * t - q.x, s[1] + dy * t - q.y) - s[4]);
    }
  return { main, border: Math.abs(q.x - BORDER), shed: Math.min(120, ...H.map((b) => Math.hypot(b.x - q.x, b.y - q.y))) };
}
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
  const L = list.map((q) => ({ ...q, r: place(q.i, q.lot) })).filter((q) => q.r);
  walls(W);
  const key = JSON.stringify(L.map((q) => [q.i, q.k, q.l, q.lot, q.up, q.dead, q.gid, Math.round(q.r.x)])) + uni.sun.value.x.toFixed(2);
  const wkey = W.map((w) => `${w.id}${w.P.length}${(w.P[0] || {}).x1}${(w.P.at(-1) || {}).y2}`).join(),
    lines = () => {
      // no trees or parked cars in the wall
      wsig = wkey;
      war.rects = [...yards, ...W.flatMap((w) => w.P.map((p) => ({ ...strip(p), f: 0, thin: 1 })))];
    };
  if (key === sig) {
    if (wkey !== wsig) {
      lines();
      clear();
    }
    return;
  }
  sig = key;
  mats();
  for (const m of [...group.children]) {
    group.remove(m);
    m.geometry.dispose();
  }
  for (const m of guns.values()) {
    scene.remove(m);
    m.geometry.dispose();
    m.material.dispose();
  }
  guns.clear();
  war.hide.clear();
  yards = [];
  const B = [];
  for (const q of L) {
    for (const b of under(q.r)) war.hide.add(b);
    yards.push({ ...q.r, w: q.r.w - (q.r.trap ? 0 : 2), d: q.r.d - (q.r.trap ? 0 : 3), f: 0 });
    const b = bake(q.dead ? { ...q, k: 'rubble', l: 1 } : q);
    q.h = b.h;
    B.push(b);
    if (b.gun) {
      const m = gunMesh(b.gun);
      scene.add(m);
      guns.set(q.gid ?? `${q.i}.${q.lot}`, m);
    }
  }
  lines();
  if (B.length) {
    join(group, B);
    ground(B);
  }
  glowOf.set(
    group,
    B.flatMap((b) => b.lights),
  );
  lamps();
  clear();
  look && look.stale();
  redraw();
}
// ---------- guns turn and kick, so each is its own piece ----------
const guns = new Map();
function gunMesh(G) {
  const e = new THREE.BufferGeometry(),
    B = G.g;
  e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.p), 3));
  e.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.n), 3));
  e.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  e.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(B.a), 4));
  const M = Object.assign(world.bMat.clone(), {
    uniforms: {
      ...uni,
      gp: { value: new THREE.Vector3(...G.at) },
      gt: { value: 0 },
      gk: { value: 0 },
      gf: { value: new THREE.Vector2(Math.cos(G.a), -Math.sin(G.a)) },
    },
  });
  M.vertexShader = `uniform vec3 gp; uniform float gt,gk; uniform vec2 gf; vec2 tn(vec2 v){ float c=cos(gt),s=sin(gt); return vec2(v.x*c+v.y*s,-v.x*s+v.y*c); } vec3 gx(){ vec3 p=position; p.xz-=gf*gk; p.xz=tn(p.xz-gp.xz)+gp.xz; return p; }\n${world.bMat.vertexShader.replace('vN=normal', 'vN=vec3(tn(normal.xz),normal.y).xzy').replace('vP=position', 'vP=gx()').replace('vec4(position,1.)', 'vec4(gx(),1.)')}`;
  const m = new THREE.Mesh(e, M);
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
      out = pen();
    out.soft = [];
    out.lights = [];
    const h = fe
        ? drawWalls(
            out,
            YARD.map((p) => ({ ...p, l })),
            rgb(COL[o]),
          )
        : drawStreet(out, r, 0, kind, l, 5, rgb(COL[o]), null),
      b = seal(out, h),
      g = new THREE.Group();
    join(g, [b]);
    g.add(groundMesh(out.soft, 7.5, soil));
    if (out.gun) {
      const m = gunMesh({ g: out.gun, at: out.gunAt, a: -Math.PI / 2 });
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
  const n = S.length / 6,
    P = new Float32Array(n * 3),
    K = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    P[i * 3] = S[i * 6];
    P[i * 3 + 1] = 0.02;
    P[i * 3 + 2] = S[i * 6 + 1];
    for (let k = 0; k < 4; k++) K[i * 4 + k] = S[i * 6 + 2 + k];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('rgba', new THREE.BufferAttribute(K, 4, true));
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = order;
  m.frustumCulled = false;
  return m;
}
function ground(B) {
  group.add(
    groundMesh(
      B.flatMap((b) => b.soft),
      7.5,
      soil,
    ),
  );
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

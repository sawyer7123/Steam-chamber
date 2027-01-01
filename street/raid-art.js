// How a raid looks: the fighters, their shots, rockets, blasts, smoke and health bars. The fight itself is in sim.js; nothing here changes it.
import { THREE, cam, redraw, scene } from './map.js';
import { U, geom } from './kit3.js';
import { model, body, puffs, QUAD, instanced } from './people.js';
import { CREW, MEN, STEP, shutAt } from './rules.js';
import { lite } from './look.js';
import { BIG, VBIG } from './people.js';
import { aim, muzzle, turn } from './base.js';
const NP = 420,
  NS = 420,
  NB = 160,
  NF = 900;
let army = null;
// people in a squad are drawn at about true size next to the houses, so ten of them fit where one big one stood. Metres between them: side by side, row to row
const SIZE = { pirate: 1.35, drone: 1.6, ice: 1.9 },
  sizeOf = (k) => SIZE[k] || 2.05,
  GAP = { goon: [1.75, 2], sparky: [2.3, 2.2], pirate: [4, 5], drone: [4.4, 4], wb: [2, 2], rocket: [2.6, 2.4], medic: [2.2, 2.2] },
  WIDE = { goon: 5, sparky: 3, pirate: 3, drone: 2, wb: 2, rocket: 2, medic: 2 };
// where the end of each weapon is, in the model's own measure: forward, up, to the side, then the model's size
const TIP = {
  goon: [[1.12, 1.35, 0.175, 2.05]],
  sparky: [[1.55, 1.35, 0.175, 2.05]],
  rocket: [[1.25, 1.78, 0.27, 2.05]],
  medic: [[0.6, 1.3, 0.1, 2.05]],
  pirate: [
    [0.97, 1.45, 0.175, 1.35],
    [1.7, 1.28, 0.34, 1.35],
    [1.7, 1.28, 0.34, 1.35],
  ],
  ice: [
    [0.4, 2.3, 0.17, 1.9],
    [0.4, 2.3, 0.17, 1.9],
    [4.75, 2.23, 0, 1.9],
  ],
  drone: [[0.95, -0.38, 0, 1.6]],
};
export const FLY = 13; // how high the drones are drawn
const streak = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  depthTest: false,
  side: THREE.DoubleSide,
  vertexShader:
    'attribute vec4 sa,sb,sc; varying vec2 q; varying vec4 c; void main(){ q=vec2(position.x+.5,position.y*2.); c=sc; vec4 a=viewMatrix*vec4(sa.xyz,1.),b=viewMatrix*vec4(sb.xyz,1.); vec2 d=b.xy-a.xy; float l=length(d); d=l>.001?d/l:vec2(1.,0.); vec4 v=mix(a,b,position.x+.5); v.xy+=vec2(-d.y,d.x)*position.y*2.*mix(sb.w,sa.w,position.x+.5); gl_Position=projectionMatrix*v; }',
  fragmentShader:
    'varying vec2 q; varying vec4 c; void main(){ float e=1.-abs(q.y); float a=c.a*smoothstep(0.,.55,e)*smoothstep(0.,.35,q.x)*(1.-smoothstep(.94,1.,q.x)*.5); gl_FragColor=vec4(mix(c.rgb,vec3(1.,.98,.88),smoothstep(.45,1.,e)*q.x*.8),a); }',
});
const bars = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  depthTest: false,
  vertexShader:
    'attribute vec4 inst; attribute vec2 fill; varying vec2 q; varying float f; void main(){ q=position.xy+.5; f=fill.x; vec4 v=viewMatrix*vec4(inst.xyz,1.); v.xy+=position.xy*vec2(inst.w,fill.y); gl_Position=projectionMatrix*v; }',
  fragmentShader:
    'varying vec2 q; varying float f; void main(){ vec2 e=min(q,1.-q)*vec2(7.,1.); float b=min(e.x,e.y); vec3 g=f>.5?vec3(.36,.8,.24):f>.25?vec3(.98,.72,.14):vec3(.9,.2,.14); vec3 c=b<.2?vec3(.09,.07,.04):q.x<f?g*(q.y>.55?1.15:.92):vec3(.25,.2,.16); gl_FragColor=vec4(c,.95); }',
});
const blob = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  depthTest: false,
  side: THREE.DoubleSide,
  vertexShader:
    'attribute vec4 inst; attribute vec2 fill; varying vec2 q; varying float f; void main(){ q=position.xy*2.; f=fill.y; float s=sin(inst.w),k=cos(inst.w); vec2 p=position.xy*vec2(inst.z,fill.x)*2.; gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k-p.y*s+inst.x,.12,-(p.x*s+p.y*k)+inst.y,1.); }',
  fragmentShader:
    'varying vec2 q; varying float f; void main(){ float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(.05,.07,.1,f*(1.-r)); }',
});
// the ground a squad stands on, outlined, so you can tell one unit from the next in a crowd
const plate = new THREE.ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  depthTest: false,
  side: THREE.DoubleSide,
  vertexShader:
    'attribute vec4 inst; attribute vec2 fill; varying vec2 q,z; void main(){ q=position.xy*2.; z=vec2(inst.z,fill.x); float s=sin(inst.w),k=cos(inst.w); vec2 p=position.xy*z; gl_Position=projectionMatrix*viewMatrix*vec4(p.x*k-p.y*s+inst.x,.1,-(p.x*s+p.y*k)+inst.y,1.); }',
  fragmentShader:
    'varying vec2 q,z; void main(){ vec2 d=(1.-abs(q))*z*.5; float e=min(d.x,d.y); float a=e<.55?.8:.2; gl_FragColor=vec4(.45,.9,1.,a); }',
});
const FOOT = { ice: [7.6, 4.2, 0.6], pirate: [2.2, 1.5, 0.55], drone: [1.8, 1.8, 0.4] },
  FEET = [1.45, 1.25, 0.5];
export function open(tier = 0, crew = null) {
  close();
  const mk = (base, attrs, mat, o) => {
    const m = new THREE.Mesh(instanced(base, attrs), mat);
    m.renderOrder = o;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const f = (n, w) => [new Float32Array(n * w), w];
  army = {
    tier,
    unit: Object.fromEntries(
      Object.keys(CREW).map((k) => {
        const n = Math.max(24, Math.min(420, ((crew && crew[k]) || 40) * MEN[k] + 8)); // room for everyone you brought
        return [
          k,
          mk(
            model(k, tier),
            { inst: f(n, 4), icol: f(n, 4), act: f(n, 2) },
            body(!CREW[k].rig, CREW[k].rig === 3, sizeOf(k), CREW[k].rig ? VBIG : BIG),
            k === 'drone' ? 13 : 10,
          ),
        ];
      }),
    ),
    col: Object.fromEntries(Object.keys(CREW).map((k) => [k, new THREE.Color(CREW[k].col).convertLinearToSRGB().toArray()])),
    fx: mk(QUAD, { inst: f(NP, 4), icol: f(NP, 4) }, puffs, 14),
    st: mk(QUAD, { sa: f(NS, 4), sb: f(NS, 4), sc: f(NS, 4) }, streak, 15),
    bar: mk(QUAD, { inst: f(NB, 4), fill: f(NB, 2) }, bars, 16),
    plate: mk(QUAD, { inst: f(NB, 4), fill: f(NB, 2) }, plate, 8),
    foot: mk(QUAD, { inst: f(NF, 4), fill: f(NF, 2) }, blob, 9),
    puff: [], // smoke, sparks, flashes
    line: [], // shots on their way
    t: 0,
    k: 1,
    rt: -1,
    kick: new Map(),
    r: null,
  };
  // two models of everyone: the full one up close, and a light one for the usual battle height, where nobody can tell
  army.near = {};
  army.far = {};
  for (const k in army.unit) {
    const g = (army.near[k] = army.unit[k].geometry),
      e = (army.far[k] = new THREE.InstancedBufferGeometry()),
      b = model(k, tier, true).attributes;
    for (const q in g.attributes) e.setAttribute(q, b[q] || g.attributes[q]);
  }
}
export function close() {
  if (!army) return;
  const { unit, near, far, fx, st, bar, foot, plate: pl } = army;
  for (const m of [...Object.values(unit), fx, st, bar, foot, pl]) {
    scene.remove(m);
    m.geometry.dispose();
  }
  for (const k in near) {
    near[k].dispose();
    far[k].dispose();
  }
  for (const m of Object.values(unit)) m.material.dispose();
  army = null;
  redraw();
}
// a puff: place, drift, size, how much it grows, how long, colour, start delay
const puff = (x, y, z, w, grow, life, c, t = 0, vx = 0, vy = 0, vz = 0) => {
  if (army.puff.length < NP) army.puff.push({ x, y, z, w, grow, life, c, t: -t, vx, vy, vz });
};
const FLASH = [1, 0.95, 0.68, 1],
  HOT = [1, 0.55, 0.16, 0.95],
  DUST = [0.6, 0.54, 0.45, 0.7],
  GREY = [0.42, 0.41, 0.4, 0.6],
  DARK = [0.2, 0.19, 0.19, 0.6],
  TRACER = [1, 0.78, 0.3, 1],
  RED = [1, 0.42, 0.2, 1],
  GREEN = [0.45, 0.95, 0.45, 0.9];
export function dust(x, y) {
  for (let i = 0; i < 7; i++)
    puff(
      x + Math.sin(i * 2.4) * 2.5,
      y + Math.cos(i * 3.1) * 2.5,
      1.5,
      2.6,
      1.6,
      0.9,
      DUST,
      i * 0.02,
      Math.sin(i * 2.4) * 4,
      Math.cos(i * 3.1) * 4,
      3,
    );
}
function burst(x, y, z, s, t = 0) {
  // one shell or rocket going off
  puff(x, y, z + 1, 4.4 * s, 0.5, 0.13, FLASH, t);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + x;
    puff(x + Math.cos(a) * s, y + Math.sin(a) * s, z + 1, 2.1 * s, 1.1, 0.32, HOT, t + 0.03, Math.cos(a) * 9 * s, Math.sin(a) * 9 * s, 7);
    puff(x, y, z + 1, 2.4 * s, 1.7, 1, GREY, t + 0.1, Math.cos(a + 0.8) * 5 * s, Math.sin(a + 0.8) * 5 * s, 6);
  }
}
export function boom(x, y) {
  burst(x, y, 2, 2);
  for (let i = 0; i < 10; i++) puff(x, y, 1.5, 3.4, 1.2, 1.1, DUST, 0.05, Math.cos(i * 0.628) * 17, Math.sin(i * 0.628) * 17, 2);
}
export function fall(x, y) {
  for (let i = 0; i < 3; i++) burst(x + Math.sin(i * 2.1) * 5, y + Math.cos(i * 2.1) * 5, 4, 1.7, i * 0.11);
  for (let i = 0; i < 14; i++) {
    const a = i * 0.4488;
    puff(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 2, 4, 1.1, 1.3, DUST, 0.12, Math.cos(a) * 10, Math.sin(a) * 10, 1.5);
  }
} // a building comes down: dust rolls out along the ground
function smoke(r, dt) {
  for (const b of r.b) {
    if (b.trap || b.down) continue;
    const half = b.hp > 0 && b.hp < b.max / 2;
    if (b.hp <= 0) b.gone = (b.gone || 0) + dt;
    if (!half && !(b.hp <= 0 && b.gone < 6)) continue;
    b.puff = (b.puff ?? (b.n % 5) * 0.09) - dt;
    if (b.puff > 0 || army.puff.length > 300) continue;
    b.puff = b.hp < b.max / 4 ? 0.28 : 0.45;
    const a = (b.n * 5 + army.t * 3) % 6.28,
      x = b.x + Math.cos(a) * 3,
      y = b.y + Math.sin(a) * 3;
    puff(x, y, b.hp > 0 ? 8 : 3, 3, 1.6, 1.9, DARK, 0, 1.6, 0.8, 9);
    if (b.hp > 0 && b.hp < b.max / 4) puff(x, y, 5, 2.2, 0.6, 0.55, HOT, 0, 0, 0, 6);
  }
}
const mid = (a, b, k) => {
  let d = (b - a) % 6.28319;
  if (d > 3.14159) d -= 6.28319;
  if (d < -3.14159) d += 6.28319;
  return a + d * k;
};
function tip(s, side = 1, man = null) {
  // the end of their gun, exactly where it is drawn
  const u = army.r && army.r.u[s.u],
    L = TIP[s.k] || TIP.goon,
    [f, h, z, m0] = L[Math.min(L.length - 1, army.tier)],
    m = m0 * (CREW[s.k]?.rig ? VBIG : BIG).value,
    a = man ? man.a : u && u.sa !== undefined ? u.sa : Math.atan2(s.Y - s.y, s.X - s.x),
    x = man ? man.x : u && u.sx !== undefined ? u.sx : s.x,
    y = man ? man.y : u && u.sy !== undefined ? u.sy : s.y,
    c = Math.cos(a),
    n = Math.sin(a);
  return [x + (f * c + z * side * n) * m, y + (f * n - z * side * c) * m, h * m + (s.k === 'drone' ? FLY : 0.15)];
}
// a shot in the air: from, to, seconds, length, width, colour, what happens when it lands
const line = (p, X, Y, Z, T, len, w, c, end, t = 0, o = {}) => {
  if (army.line.length < NS) army.line.push({ x: p[0], y: p[1], z: p[2], X, Y, Z, T: Math.max(0.03, T), len, w, c, end, t: -t, ...o });
};
const wob = (n) => {
  const v = Math.sin(n * 91.7) * 4375.5;
  return v - Math.floor(v) - 0.5;
};
export function shot(s) {
  if (!army) return;
  if (s.n !== undefined) {
    base(s);
    return;
  }
  const u = army.r && army.r.u[s.u],
    up = u && u.men ? u.men.filter((m) => !m.dead) : [];
  if (s.heal) {
    const p = tip(s, 1, up[0]);
    if (s.X !== s.x || s.Y !== s.y) line(p, s.X, s.Y, 4, 0.3, 6, 0.55, GREEN);
    for (let i = 0; i < 2; i++)
      puff(s.X + wob(s.u + i) * 3, s.Y + wob(s.u * 3 + i) * 3, 3 + i, 0.9, 0.2, 0.7, GREEN, 0.15 + i * 0.12, 0, 0, 6);
    return;
  }
  // everyone still up in the squad fires, one after the other, not all on the same beat
  const n = Math.min(up.length || 1, SALVO[s.k] || 3),
    from = up.length ? Math.floor(army.t * 7 + s.u) % up.length : 0;
  for (let i = 0; i < n; i++) fire(s, up[(from + i) % up.length], i * (s.k === 'sparky' ? 0.11 : 0.06), n);
}
const SALVO = { goon: 4, sparky: 4, pirate: 3, drone: 4, rocket: 1, ice: 1 };
function fire(s, man, wait, many) {
  if (man) man.kick = army.t + wait;
  else army.kick.set(s.u, army.t);
  const g = army.tier,
    p = tip(s, 1, man),
    d = Math.hypot(s.X - p[0], s.Y - p[1]),
    a = Math.atan2(s.Y - p[1], s.X - p[0]),
    c = Math.cos(a),
    n = Math.sin(a),
    q = army.t * 7 + s.u + wait * 31;
  const flash = (w, t = 0) => {
    puff(p[0] + c * w * 0.3, p[1] + n * w * 0.3, p[2], w * 0.55, 0.5, 0.1, FLASH, t + wait);
    line(p, p[0] + c * w * 1.9, p[1] + n * w * 1.9, p[2], 0.1, w * 1.9, w * 0.5, FLASH, null, t + wait, { still: 1 });
  };
  if (s.k === 'rocket') {
    flash(2.6);
    for (let i = 0; i < 3; i++)
      puff(p[0] - c * 5, p[1] - n * 5, p[2], 1.8, 1.5, 0.7, GREY, i * 0.03, -c * (5 + i * 3), -n * (5 + i * 3), 1.5);
    line(p, s.X, s.Y, s.Z + 1, s.t || d / 50, 4, 0.9, RED, 'rocket', 0, { trail: 1, up: 2.5 });
  } else if (s.k === 'ice' && g === 2) {
    flash(4.6);
    for (let i = 0; i < 4; i++)
      puff(p[0], p[1], p[2], 1.8, 1.9, 0.9, GREY, 0.02, c * (4 + i * 4) + wob(q + i) * 6, n * (4 + i * 4) + wob(q + i + 9) * 6, 2);
    line(p, s.X, s.Y, s.Z, s.t || d / 110, 6, 0.75, TRACER, 'shell');
  } else if (s.k === 'goon' && g === 0) {
    flash(1.7); // a shotgun: a spray of pellets
    puff(p[0] + c * 2, p[1] + n * 2, p[2], 0.9, 1.4, 0.5, GREY, 0.03 + wait, c * 4, n * 4, 2);
    for (let i = 0; i < 2; i++)
      line(
        p,
        s.X + wob(q + i) * 7,
        s.Y + wob(q + i + 5) * 7,
        s.Z + wob(q + i + 2) * 5,
        d / 130,
        3,
        0.2,
        TRACER,
        i || wait ? '' : 'spark',
        wait,
      );
  } else {
    const N = s.k === 'ice' ? 4 : 1,
      W = { sparky: [1.7, 0.27, 11], ice: [2.7, 0.44, 7], drone: [1.3, 0.24, 5] }[s.k] || [1.5, 0.24, 5];
    for (let i = 0; i < N; i++) {
      const t = i * 0.085;
      flash(W[0], t);
      line(
        p,
        s.X + wob(q + i) * (many > 1 || N > 1 ? 4 : 1.5),
        s.Y + wob(q + i + 5) * (many > 1 || N > 1 ? 4 : 1.5),
        s.Z + wob(q + i + 2) * 3,
        d / (s.k === 'sparky' ? 230 : 150),
        W[2],
        W[1],
        TRACER,
        wait ? '' : 'spark',
        t + wait,
      );
    }
    if (s.k === 'sparky') puff(p[0], p[1], p[2], 0.7, 1.6, 0.7, GREY, 0.04 + wait, c * 3, n * 3, 2);
  }
}
function base(s) {
  // a gun of theirs
  const id = `r${s.n}`,
    G = muzzle(id),
    a = Math.atan2(s.Y - s.y, s.X - s.x),
    c = Math.cos(a),
    n = Math.sin(a);
  aim(id, a, 1);
  const p = G ? [G.x + c * 9, -G.z + n * 9, G.y + 1] : [s.x + c * 3, s.y + n * 3, s.z || 14],
    d = Math.hypot(s.X - p[0], s.Y - p[1]);
  if (s.big) {
    burst(p[0], p[1], p[2] - 1, 0.9);
    line(p, s.X, s.Y, 1, 0.75, 3, 1.3, [0.25, 0.22, 0.2, 1], 'mortar', 0, { up: 34, trail: 1 });
    return;
  }
  const big = G || s.type === 'shell';
  puff(p[0] + c, p[1] + n, p[2], big ? 3.6 : 2, 0.3, 0.1, FLASH);
  line(p, p[0] + c * (big ? 8 : 4), p[1] + n * (big ? 8 : 4), p[2], 0.08, big ? 8 : 4, big ? 1.7 : 0.8, FLASH, null, 0, { still: 1 });
  if (big) for (let i = 0; i < 3; i++) puff(p[0], p[1], p[2], 1.8, 1.8, 0.8, GREY, 0.03, c * (4 + i * 5), n * (4 + i * 5), 2);
  line(p, s.X, s.Y, s.Z ?? 3, d / (big ? 170 : 200), big ? 7 : 9, big ? 0.85 : 0.4, big ? RED : TRACER, big ? 'hit' : 'spark');
}
function landed(q) {
  const { X, Y, Z } = q;
  if (q.end === 'rocket') burst(X, Y, Z, 1.5);
  else if (q.end === 'shell') burst(X, Y, Z, 1.25);
  else if (q.end === 'mortar') {
    burst(X, Y, 1, 2);
    dust(X, Y);
  } else if (q.end === 'hit') {
    puff(X, Y, Z, 2.4, 0.4, 0.12, FLASH);
    for (let i = 0; i < 3; i++) puff(X, Y, 1, 1.6, 1.6, 0.6, DUST, 0, wob(X + i) * 14, wob(Y + i) * 14, 6);
  } else if (q.end === 'spark') {
    puff(X, Y, Z, 0.9, 0.4, 0.1, FLASH);
    puff(X, Y, Z, 0.8, 2, 0.45, DUST, 0.02, 0, 0, 4);
  }
}
function lineup(u) {
  // ranks, side by side, the last row in the middle; nobody stands exactly in line
  const n = MEN[u.k], // always everyone, on slow machines too: a squad that shows four of its ten reads as the wrong game
    w = WIDE[u.k] || 1,
    [gs, gf] = GAP[u.k] || [0, 0],
    rows = Math.ceil(n / w);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / w),
      m = Math.min(w, n - row * w);
    return {
      f: n > 1 ? ((rows - 1) / 2 - row) * gf + wob(u.id * 3 + i) * gf * 0.12 : 0,
      s: n > 1 ? ((i % w) - (m - 1) / 2) * gs + wob(u.id * 5 + i * 2) * gs * 0.12 : 0,
      q: 0.85 + (wob(u.id + i * 7) + 0.5) * 0.25,
      ph: u.id * 1.7 + i * 2.3,
      wk: 0,
      dead: 0,
      d: u.id + i,
    };
  });
}
export function draw(r, dt, k) {
  // k = how far we are between the last step of the fight and the next, 0 to 1: everything is drawn gliding from one to the other
  const A = army;
  A.t += dt;
  A.r = r;
  if (k === undefined) {
    if (r.time !== A.rt) {
      A.rt = r.time;
      A.k = 0;
    }
    k = A.k = Math.min(1, A.k + dt / STEP);
  }
  turn(dt);
  smoke(r, dt);
  BIG.value = Math.min(2.1, Math.max(1, 1 + (cam.d - 140) / 240));
  VBIG.value = 1 + (BIG.value - 1) / 2;
  const lod = cam.d > 170 || lite.value ? A.far : A.near;
  for (const q in A.unit) if (A.unit[q].geometry !== lod[q]) A.unit[q].geometry = lod[q];
  const N = {},
    foot = A.foot.geometry.attributes,
    bar = A.bar.geometry.attributes;
  const ground = A.plate.geometry.attributes,
    crowd = r.u.filter((u) => u.hp > 0).length > 24;
  let np = 0,
    nf = 0,
    nb = 0;
  const ease = Math.min(1, dt * 7);
  for (const u of r.u) {
    const out = u.hp <= 0;
    if (out && (u.bang || (u.dead = (u.dead || 0) + dt) > 3)) continue;
    const rig = CREW[u.k].rig,
      big = (rig ? VBIG : BIG).value,
      X = A.unit[u.k].geometry.attributes,
      I = X.inst.array,
      C = X.icol.array,
      E = X.act.array,
      c = A.col[u.k];
    if (!out || u.sx === undefined) {
      u.sx = u.px + (u.x - u.px) * k;
      u.sy = u.py + (u.y - u.py) * k;
      u.sa = mid(u.pa, u.a, k);
    }
    const M = (u.men ||= lineup(u)),
      cs = Math.cos(u.sa),
      sn = Math.sin(u.sa);
    // someone falls each time the squad has lost another share of its health
    let up = 0;
    for (const m of M) if (!m.dead) up++;
    const left = out ? 0 : Math.max(1, Math.ceil((M.length * u.hp) / u.max - 1e-6));
    for (; up > left; up--) {
      let w = (u.id * 5 + up * 3) % up;
      for (const m of M)
        if (!m.dead && !w--) {
          m.dead = 1e-4;
          break;
        }
    }
    const hurt = Math.max(0, 1 - (r.time - (u.ouch ?? -9)) / 0.3);
    for (const m of M) {
      const dead = m.dead;
      if (dead && (m.dead += dt) > 3) continue;
      const n = N[u.k] || 0;
      if (n >= X.inst.count) break;
      N[u.k] = n + 1;
      if (!dead) {
        // everyone keeps their place in the squad, and closes in where a wall or a house is in the way
        let f = m.f * big,
          s = m.s * big,
          x = u.sx + f * cs - s * sn,
          y = u.sy + f * sn + s * cs;
        if (M.length > 1 && !CREW[u.k].air && shutAt(r, x, y)) {
          x = u.sx + (f * cs - s * sn) * 0.3;
          y = u.sy + (f * sn + s * cs) * 0.3;
        }
        if (m.x === undefined) {
          m.x = x;
          m.y = y;
        }
        const e = M.length > 1 ? ease * m.q : 1,
          dx = (x - m.x) * e,
          dy = (y - m.y) * e,
          went = Math.hypot(dx, dy);
        m.x += dx;
        m.y += dy;
        const run = dt ? Math.min(1, went / dt / 6) : 0;
        m.a = mid(m.a ?? u.sa, u.sa, M.length > 1 ? ease : 1); // they march and fire as one block, all facing the same way
        m.ph += went * (u.k === 'pirate' ? 1.4 : rig ? 0.62 : 0.97); // legs go only as far as the ground they cover
        m.wk += (run - m.wk) * Math.min(1, dt * 9);
      }
      const x = m.x,
        y = m.y,
        gone = dead || 0,
        late = A.t - (m.kick ?? A.kick.get(u.id) ?? -9),
        kick = dead || late < 0 ? 0 : Math.max(0, 1 - late / (rig === 1 ? 0.35 : 0.2)),
        down = dead ? Math.min(1, gone * (rig === 3 ? 2 : 4)) : 0,
        i = n * 4,
        burnt = rig && dead ? 0.35 : 1;
      I[i] = x;
      I[i + 1] = -y;
      I[i + 2] = m.a;
      I[i + 3] =
        rig === 3
          ? A.t * (dead ? 4 : 1) + m.ph * 0.01 + u.id + m.f
          : rig
            ? dead || m.wk < 0.15
              ? 1
              : 2 + (m.ph % 6.283)
            : dead
              ? 0
              : Math.round((0.42 + 0.58 * m.wk) * 16) * 10 + (m.ph % 6.283);
      C[i] = c[0] * burnt;
      C[i + 1] = c[1] * burnt;
      C[i + 2] = c[2] * burnt;
      C[i + 3] = (rig && dead && rig !== 3 ? 0 : r.gear * 2) + (rig ? 0 : down * 0.99);
      E[n * 2] = kick;
      E[n * 2 + 1] = dead ? (rig === 3 ? -down : rig ? 0 : -(m.d % 3)) : hurt * m.q * 0.6;
      if (dead && !m.blown && rig && (rig !== 3 || down >= 1)) {
        m.blown = 1;
        burst(x, y, rig === 3 ? 0 : 2, u.k === 'ice' ? 1.8 : 0.9);
      }
      if (nf < NF) {
        const f = FOOT[u.k] || FEET;
        foot.inst.array[nf * 4] = x + (rig === 3 ? 2 : 0);
        foot.inst.array[nf * 4 + 1] = -y;
        foot.inst.array[nf * 4 + 2] = f[0] * big;
        foot.inst.array[nf * 4 + 3] = m.a;
        foot.fill.array[nf * 2] = f[1] * big;
        foot.fill.array[nf * 2 + 1] = f[2] * (dead ? Math.max(0, 1 - gone / 3) : 1);
        nf++;
      }
    }
    if (!out && M.length > 1 && rig !== 3 && np < NB) {
      const w = Math.min(WIDE[u.k] || 1, M.length),
        [gs, gf] = GAP[u.k];
      ground.inst.array.set([u.sx, -u.sy, (Math.ceil(M.length / w) * gf + 1) * big, u.sa], np * 4);
      ground.fill.array[np * 2] = (w * gs + 1) * big;
      np++;
    }
    if (!out && nb < NB && (!crowd || u.hp < u.max)) {
      // one bar over every squad: this is one unit, and that is its health
      const j = nb * 4;
      bar.inst.array[j] = u.sx;
      bar.inst.array[j + 1] = (rig === 1 ? 10 : rig === 3 ? FLY + 4 : 6.4) * (rig === 3 ? 1 : big);
      bar.inst.array[j + 2] = -u.sy;
      bar.inst.array[j + 3] = (rig === 1 ? 8 : 6) * big;
      bar.fill.array[nb * 2] = u.hp / u.max;
      bar.fill.array[nb * 2 + 1] = 0.9 * big;
      nb++;
    }
  }
  // shots
  const S = A.st.geometry.attributes,
    sa = S.sa.array,
    sb = S.sb.array,
    sc = S.sc.array;
  let ns = 0,
    keep = 0;
  for (const q of A.line) {
    q.t += dt;
    if (q.t < 0) {
      A.line[keep++] = q;
      continue;
    }
    const L = Math.hypot(q.X - q.x, q.Y - q.y, q.Z - q.z) || 1,
      T = q.T,
      e = q.still ? 1 : Math.min(1, q.t / T),
      b = q.still ? 0 : Math.max(0, e - q.len / L),
      up = q.up || 0;
    if (q.trail && army.puff.length < 330) {
      q.next = (q.next ?? 0) - dt;
      if (q.next <= 0) {
        q.next = 0.028;
        puff(
          q.x + (q.X - q.x) * b,
          q.y + (q.Y - q.y) * b,
          q.z + (q.Z - q.z) * b + up * 4 * b * (1 - b),
          0.9,
          1.7,
          0.75,
          GREY,
          0,
          0,
          0,
          1.5,
        );
      }
    }
    if (q.t >= T) {
      if (q.end) landed(q);
      continue;
    }
    A.line[keep++] = q;
    if (ns >= NS) continue;
    const i = ns * 4;
    sa[i] = q.x + (q.X - q.x) * e;
    sa[i + 1] = q.z + (q.Z - q.z) * e + up * 4 * e * (1 - e);
    sa[i + 2] = -(q.y + (q.Y - q.y) * e);
    sa[i + 3] = q.still ? q.w * 0.25 : q.w;
    sb[i] = q.x + (q.X - q.x) * b;
    sb[i + 1] = q.z + (q.Z - q.z) * b + up * 4 * b * (1 - b);
    sb[i + 2] = -(q.y + (q.Y - q.y) * b);
    sb[i + 3] = q.still ? q.w : q.w * 0.35;
    sc[i] = q.c[0];
    sc[i + 1] = q.c[1];
    sc[i + 2] = q.c[2];
    sc[i + 3] = q.c[3] * (q.still ? 1 - q.t / T : 1);
    ns++;
  }
  A.line.length = keep;
  const F = A.fx.geometry.attributes,
    fi = F.inst.array,
    fc = F.icol.array;
  let f = 0;
  keep = 0;
  for (const q of A.puff) {
    q.t += dt;
    if (q.t >= q.life) continue;
    A.puff[keep++] = q;
    if (q.t < 0 || f >= NP) continue;
    const e = q.t / q.life,
      g = (1 - (1 - e) * (1 - e)) * q.life * 0.6,
      i = f * 4;
    fi[i] = q.x + q.vx * g;
    fi[i + 1] = q.z + q.vz * q.t;
    fi[i + 2] = -(q.y + q.vy * g);
    fi[i + 3] = q.w * (1 + e * q.grow);
    fc[i] = q.c[0];
    fc[i + 1] = q.c[1];
    fc[i + 2] = q.c[2];
    fc[i + 3] = q.c[3] * (q.life < 0.2 ? 1 - e * 0.6 : Math.min(1, e * 8) * (1 - e));
    f++;
  }
  A.puff.length = keep;
  const done = (m, n) => {
    m.geometry.instanceCount = n;
    m.visible = n > 0;
    if (n)
      for (const a in m.geometry.attributes)
        if (m.geometry.attributes[a].isInstancedBufferAttribute) {
          const q = m.geometry.attributes[a];
          q.clearUpdateRanges(); // send only the part that is in use
          q.addUpdateRange(0, n * q.itemSize);
          q.needsUpdate = true;
        }
  };
  for (const q in A.unit) done(A.unit[q], N[q] || 0);
  done(A.fx, f);
  done(A.st, ns);
  done(A.plate, np);
  done(A.bar, nb);
  done(A.foot, nf);
  redraw();
}

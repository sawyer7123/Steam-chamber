// maplayer.js
import {
  THREE, scene, camera, cam, flyTo, groundAt, inside, hooks,
  redraw, uni, world
} from './map.js';
import {
  IDS, NAME, MARK, HOME, MAP, DISTRICTS, useMap
} from './corner.js';
import { preview, threats, deals, GANG, vassals, specialSquad } from './turn.js';
import { refresh } from './board.js';
import { face } from './faces.js';
import { war as lots } from './lots.js';

const COLOUR = ['#b2b9ae', '#ffb21a', '#e8336d', '#22a6d6', '#8a5cf0'];

const CREW_COLOURS = [
  '#ffb21a', '#83e5b7', '#ffe6a3', '#c4afff', '#91dbff', '#ffad91'
];

export function crewIdentity(S, a) {
  const team = S.armies.filter(b => b.o === a.o);
  const index = Math.max(0, team.findIndex(b => b.id === a.id));
  return {
    number: index + 1,
    colour: a.o === 1 ? CREW_COLOURS[index % CREW_COLOURS.length] : COLOUR[a.o]
  };
}

export function returnStatus(a) {
  if (a?.out > 0) return `Out, back in ${a.out}`;
  return a?.resting ? 'Resting' : '';
}
const vehicleKinds = {
  [specialSquad('muscle').kind]: 'bruisers',
  [specialSquad('schemer').kind]: 'bikers',
  [specialSquad('money').kind]: 'shields'
};
const homeId = o => o === 4 && MAP.name === 'town' ? 154 : HOME[o];
const visibleCrew = a =>
  MAP.name !== 'town' || a.o === 1 || a.stance !== 'ambush';
const GOLD = '#ffd36a';
const MINT = '#78efcb';
const RED = '#ff593b';
const THREAT_EDGE = '#102126';
const WHITE = '#f1ebdd';
const DARK = '#17272c';
const STEEL = '#52646a';
const GLASS = '#233e4a';
const playable = i => IDS.includes(i);
const V = THREE.Vector3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
const range = (t, a, b) => smooth((t - a) / (b - a));
const size = () => clamp(cam.d / 135, 2, 9); // lines and markers on the ground
const truck = () => clamp(cam.d / 330, 1.35, 3.4); // vehicles stay close to real size
const SEEN = 1700; // farther out the crew's badge says it all
const reduced = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function middle(i) {
  const c = world.turf?.tiles?.[i]?.c;
  return c ? new V(c[0] / 10, 0, -c[1] / 10) : null;
}

function viewport() {
  const canvas = document.querySelector('canvas');
  const r = canvas?.getBoundingClientRect();
  if (r?.width && r?.height) {
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }
  return {
    x: 0, y: 0,
    w: world.size?.w || innerWidth,
    h: world.size?.h || innerHeight
  };
}

function project(p, view = viewport()) {
  if (!p) return null;
  const q = p.clone().project(camera);
  if (!Number.isFinite(q.x + q.y + q.z) || q.z < -1 || q.z > 1) return null;
  return [
    view.x + (q.x + 1) * view.w / 2,
    view.y + (1 - q.y) * view.h / 2
  ];
}

export function screen(i) {
  return project(middle(i));
}

// Moves the camera so these blocks fill the part of the screen that no panel covers.
const eye = new THREE.PerspectiveCamera();
function safeArea() {
  const { w, h } = viewport(), box = id => {
    const e = document.getElementById(id);
    return e && !e.hidden && e.offsetHeight ? e.getBoundingClientRect() : null;
  };
  let top = 12, bottom = h - 12, left = 12;
  for (const id of ['hud', 'watch', 'notice']) {
    const el = document.getElementById(id);
    const r = box(id);
    if (!r || el.style.visibility === 'hidden') continue;
    if (r.width > w * .7 || w < 760)
      top = Math.max(top, r.bottom + 12);
    else left = Math.max(left, r.right + 16);
  }
  for (const id of ['dock', 'sheet']) {
    const r = box(id);
    if (r && r.width > w * .7) bottom = Math.min(bottom, r.top - 12);
    else if (r) left = Math.max(left, r.right + 16);
  }
  return { left, right: w - 12, top, bottom: Math.max(bottom, top + 110), w, h };
}
export function frame(ids, { min = 620, whole = false } = {}) {
  const points = [];
  for (const i of ids) {
    const ring = world.turf?.tiles?.[i]?.ring;
    if (!ring) continue;
    const m = middle(i);
    if (!m) continue;
    const k = whole ? (MAP.name === 'town' ? 1 : .92) : .6;
    for (const [x, z] of ring) points.push(new V(m.x + (x - m.x) * k, 0, m.z + (z - m.z) * k));
  }
  if (!points.length) return;
  const area = safeArea(), a = area.h > area.w ? Math.PI / 2 : 0;
  let x = 0, z = 0;
  for (const p of points) { x += p.x / points.length; z += p.z / points.length; }
  const look = d => {
    const tilt = (45 + 9 * clamp((d - 1500) / 4000, 0, 1)) * Math.PI / 180, b = Math.cos(tilt) * d;
    eye.fov = camera.fov; eye.aspect = camera.aspect; eye.near = d * .1; eye.far = d * 8;
    eye.position.set(x - Math.sin(a) * b, Math.sin(tilt) * d, z + Math.cos(a) * b);
    eye.lookAt(x, 0, z); eye.updateProjectionMatrix(); eye.updateMatrixWorld();
  };
  const box = () => {
    const o = { l: 1e9, r: -1e9, t: 1e9, b: -1e9 };
    for (const p of points) {
      const q = p.clone().project(eye), u = (q.x + 1) * area.w / 2, v = (1 - q.y) * area.h / 2;
      o.l = Math.min(o.l, u); o.r = Math.max(o.r, u); o.t = Math.min(o.t, v); o.b = Math.max(o.b, v);
    }
    return o;
  };
  const wide = area.right - area.left, high = area.bottom - area.top;
  const ground = (u, v) => {
    const q = new V(u / area.w * 2 - 1, 1 - v / area.h * 2, .5).unproject(eye).sub(eye.position);
    const t = -eye.position.y / Math.min(q.y, -1e-4);
    return new V(eye.position.x + q.x * t, 0, eye.position.z + q.z * t);
  };
  const town = MAP.name === 'town';
  const limit = town ? 32000 : 5600;
  let d = town && whole ? 10000 : min;
  for (let n = 0; n < (town ? 24 : 14); n++) {
    look(d);
    const o = box();
    const from = ground((o.l + o.r) / 2, (o.t + o.b) / 2), to = ground((area.left + area.right) / 2, (area.top + area.bottom) / 2);
    x += clamp(from.x - to.x, -900, 900); z += clamp(from.z - to.z, -900, 900);
    const need = Math.max((o.r - o.l) / wide, (o.b - o.t) / high);
    d = clamp(d * mix(1, need, .7), min, limit);
  }
  look(d);
  window.pcw.goal.a = a;
  flyTo({ x, y: -z, d });
  redraw();
}
export function focus(i, close = true) { frame([i], { min: close ? 760 : 1300 }); }
export function hide(on) { root.visible = !on; redraw(); }
export function overview() { frame(IDS, { whole: true }); }

// All map objects belong to this layer. Nothing here changes the rules state.
const root = new THREE.Group();
const units = new THREE.Group();
const orders = new THREE.Group();
const warnings = new THREE.Group();
const effects = new THREE.Group();
const permanent = new THREE.Group();
root.add(units, orders, warnings, effects, permanent);
scene.add(root);

const SOLID = {
  transparent: true,
  blending: THREE.NoBlending,
  forceSinglePass: true,
  side: THREE.DoubleSide
};
const FLAT = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  forceSinglePass: true,
  side: THREE.DoubleSide
};

function mesh(parent, geometry, material, order) {
  const m = new THREE.Mesh(geometry, material);
  m.renderOrder = order;
  parent.add(m);
  return m;
}

function dispose(object) {
  object.removeFromParent();
  object.traverse(m => {
    m.geometry?.dispose();
    if (Array.isArray(m.material)) m.material.forEach(a => a.dispose());
    else m.material?.dispose();
  });
}

function clear(group) {
  for (const child of [...group.children]) dispose(child);
}

const zoom = { value: size() };
const clock = { value: 0 };
const motion = { value: 1 };

let api = null;
let state = null;
let installed = false;
let selected = null;
let shown = {};
let layer = null;
let crown = null;
let crownLabel = null;
let landmarkKey = '';
const districtLabels = [];
const warningLabels = [];
const bossLabels = [];
const changeLabels = [];
const changeGroup = new THREE.Group();
root.add(changeGroup);

let changeTimer = 0;
let changeFrame = 0;
let changeStart = 0;

const DISTRICT_DISTANCE = 4200;
let bossKey = '';
let pulseFrame = 0;
let hasPulse = false;
let skipping = false;
let running = null;
let sequence = 0;

const crews = new Map();
const labels = new Set();
const orderLabels = [];
const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();

// One merged mesh per convoy: real shapes at close to real size, lit by the same sun as the town.
const PAINT = {
  body: ['#c9ccc8', '#4b5458', '#8d9493', '#6b5d4c'], tyre: '#17191b', rim: '#9aa09f', glass: '#2b3a44',
  frame: '#262b2e', steel: '#7f8786', lamp: '#fff1c4', tail: '#a5221c', load: '#8a6f49', tarp: '#5b6350'
};
function boxes() {
  const positions = [], normals = [], colours = [];
  function face(pts, colour) { // flat polygon, wound so its normal faces out
    const c = typeof colour === 'string' ? rgb(colour) : colour, [A, B, C] = pts;
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    for (let k = 1; k < pts.length - 1; k++) for (const q of [A, pts[k], pts[k + 1]]) {
      positions.push(...q); normals.push(n[0] / l, n[1] / l, n[2] / l); colours.push(...c);
    }
  }
  // A side view [[x, y], ...], anticlockwise, pulled across the width. Colours can differ per edge.
  function shape(x, z, side, w, colour, edges = {}, taper = 0) {
    const at = ([u, y], s) => [x + u, y, z + s * (w / 2 - taper * y)];
    face(side.map(p => at(p, 1)), edges.side || colour);
    face([...side].reverse().map(p => at(p, -1)), edges.side || colour);
    side.forEach((p, k) => {
      const q = side[(k + 1) % side.length];
      face([at(q, 1), at(p, 1), at(p, -1), at(q, -1)], edges[k] || colour);
    });
  }
  function box(x, y, z, w, h, d, colour) {
    shape(x, z, [[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]], d, colour);
  }
  function wheel(x, z, r, w) {
    const ring = [...Array(10)].map((_, k) => [Math.cos(k * .628) * r, r + Math.sin(k * .628) * r]);
    shape(x, z, ring, w, PAINT.tyre);
    shape(x, z, ring.map(([u, y]) => [u * .55, r + (y - r) * .55]), w + .06, PAINT.rim);
  }
  function drum(x0, x1, y, z, r, colour) {
    const p = (x, k) => [x, y + Math.sin(k * .628) * r, z + Math.cos(k * .628) * r];
    for (let k = 0; k < 10; k++) face([p(x0, k), p(x0, k + 1), p(x1, k + 1), p(x1, k)].reverse(), colour);
    for (const [x, s] of [[x0, -1], [x1, 1]]) { const c = [...Array(10)].map((_, k) => p(x, k)); face(s > 0 ? c.reverse() : c, colour); }
  }

  function build(parent) {
    const g = new THREE.BufferGeometry();
    for (const [name, data] of Object.entries({
      position: positions, normal: normals, paint: colours
    })) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
    }
    g.computeBoundingSphere();
    return mesh(parent, g, new THREE.ShaderMaterial({
      ...SOLID,
      uniforms: {
        sun: uni.sun, amb: uni.amb, sunC: uni.sunC, night: uni.night,
        brightness: { value: 1 },
        flash: { value: 0 }
      },
      vertexShader: `
        attribute vec3 paint;
        varying vec3 colour, norm;
        varying float high;
        void main() {
          colour = paint; high = position.y;
          norm = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 colour, norm;
        varying float high;
        uniform vec3 sun, amb, sunC;
        uniform float brightness, flash, night;
        void main() {
          vec3 n = normalize(norm);
          vec3 light = amb*(.84+.22*n.y) + sunC*min(max(dot(n,sun),0.)*1.35,1.1) + vec3(1.,.72,.4)*night*.22;
          vec3 c = colour * light * mix(.72,1.,smoothstep(0.,1.4,high)) * mix(1.,brightness,.5);
          gl_FragColor = vec4(mix(c,vec3(1.,.92,.65),flash),1.);
        }`
    }), 10);
  }
  return { box, shape, wheel, drum, build };
}

// Sizes in metres, front towards +x. The gang's colour is a stripe, a roof or a door, never the whole truck.
function vehicle(b, x, z, kind, paint, n = 0) {
  const P = PAINT, body = P.body[n % P.body.length];
  if (kind === 'bikers') {
    for (const [u, v] of [[1.6, .2], [-.9, -1.3], [-1.3, 1.4]]) {
      for (const d of [-.72, .72]) b.wheel(x + u + d, z + v, .36, .2);
      b.shape(x + u, z + v, [[-.6, .5], [.5, .5], [.62, .95], [.1, 1.05], [-.8, .9]], .34, paint);
      b.box(x + u + .55, 1.12, z + v, .1, .08, .8, P.frame);
      b.shape(x + u - .15, z + v, [[-.25, .95], [.2, .95], [.3, 1.6], [-.1, 1.65]], .5, P.frame);
      b.box(x + u + .1, 1.82, z + v, .32, .32, .32, paint);
    }
    return;
  }
  const lead = kind === 'lead';
  const cab = (u, w, high, c) => { // bonnet, sloped windscreen and roof
    b.shape(x + u, z, [[-1.2, .55], [2.1, .55], [2.15, 1.2], [1.95, 1.4], [.85, 1.5], [.25, high], [-1.2, high]], w, c, { 4: P.glass, 5: c });
    b.shape(x + u, z, [[-.95, 1.5], [.62, 1.5], [.18, high - .16], [-.95, high - .16]], w + .04, P.glass);
    b.box(x + u + 2.14, .72, z, .14, .3, w + .05, P.frame);
    for (const s of [-1, 1]) b.box(x + u + 2.13, 1.1, z + s * w * .36, .08, .18, .34, P.lamp);
  };
  if (lead || kind === 'shields') { // box truck, or an armoured one with a ram
    const w = 2.3;
    for (const u of [-2.6, -1.7, 1.9]) for (const s of [-1, 1]) b.wheel(x + u, z + s * .95, .5, .4);
    b.box(x - .4, .72, z, 6.2, .24, 1.5, P.frame);
    cab(1.5, w, 2.45, lead ? paint : P.body[1]);
    b.box(x - 1.65, 2, z, 3.6, 2.3, w + .1, lead ? P.body[0] : P.body[1]);
    b.box(x - 1.65, 1.35, z, 3.64, .42, w + .16, paint);
    for (let k = 0; k < 5; k++) b.box(x - 3.2 + k * .78, 2.1, z, .08, 2, w + .15, P.steel);
    b.box(x - 1.65, 3.2, z, 3.4, .1, w - .3, lead ? P.body[2] : P.steel);
    for (const s of [-1, 1]) b.box(x - 3.48, 1, z + s * .85, .06, .22, .3, P.tail);
    if (lead) {
      b.box(x + .9, 2.62, z, .5, .2, 1.4, '#e8842a');
      b.box(x - .1, 4, z - .9, .05, 2.6, .05, P.steel);
      b.box(x - .55, 5, z - .9, .9, .55, .05, paint);
    } else {
      b.shape(x + 3.75, z, [[-.1, .3], [.55, .3], [.1, 1.7], [-.1, 1.7]], 2.7, P.steel);
      b.box(x - 1.6, 3.4, z, 1, .35, 1, P.frame);
    }
    return;
  }
  // pickups: the bed says what they carry
  for (const u of [-1.65, 1.75]) for (const s of [-1, 1]) b.wheel(x + u, z + s * .92, .46, .34);
  cab(.55, 2.05, 2.05, body);
  b.box(x - 1.75, .92, z, 2.2, .5, 2.05, body);
  for (const s of [-1, 1]) b.box(x - 1.75, 1.3, z + s * .97, 2.2, .3, .1, body);
  b.box(x - 2.82, 1.1, z, .1, .7, 2.05, body);
  b.box(x + .1, 1.02, z, 4.6, .16, 2.12, paint);
  for (const s of [-1, 1]) b.box(x - 2.89, 1.15, z + s * .85, .05, .2, .2, P.tail);
  if (kind === 'shooters') {
    b.box(x - 1.7, 1.75, z, .16, 1.1, .16, P.frame);
    b.shape(x - 1.7, z, [[-.5, 2.2], [.4, 2.2], [.4, 2.6], [-.5, 2.6]], .4, P.frame);
    b.drum(x - 1.3, x + .7, 2.45, z, .08, P.frame);
    b.box(x - 1.45, 2.4, z, .08, .75, 1, paint);
  } else {
    b.drum(x - 2.6, x - 1, 1.6, z - .45, .38, P.steel);
    b.box(x - 1.5, 1.45, z + .5, .9, .6, .7, P.load);
    b.box(x - 2.4, 1.4, z + .5, .7, .5, .7, P.tarp);
    b.shape(x + 2.85, z, [[-.1, .35], [.35, .35], [.1, 1.25], [-.1, 1.25]], 2.3, P.steel);
  }
}

function shadow(parent, slots) {
  const p = [], uv = [];
  for (const [x, z] of slots) {
    for (const [u, v] of [
      [-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]
    ]) {
      p.push(x + u * 4.2, .15, z + v * 1.9);
      uv.push(u, v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  mesh(parent, g, new THREE.ShaderMaterial({
    ...FLAT,
    vertexShader: `
      varying vec2 q;
      void main(){
        q=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 q;
      void main(){
        gl_FragColor=vec4(.025,.045,.055,.55*(1.-smoothstep(.42,1.,length(q))));
      }`
  }), 9);
}

function convoy(owner, kinds) {
  const group = new THREE.Group();
  const b = boxes();
  const slots = [[6, 0]];
  vehicle(b, 6, 0, 'lead', COLOUR[owner]);
  const formation = [[-3.4, 0], [-11, 0], [-18.6, 0], [-26.2, 0], [-33.8, 0], [-41.4, 0], [-49, 0], [-56.6, 0]];
  kinds.slice(0, formation.length).forEach((kind, k) => {
    let [x, z] = formation[k];
    slots.push([x, z]);
    vehicle(b, x, z, vehicleKinds[kind] || kind, COLOUR[owner], k + owner);
  });
  shadow(group, slots);
  const body = b.build(group);
  group.scale.setScalar(truck());
  return { group, body };
}

// A ribbon uses metre coordinates and a camera-scaled lateral offset.
// The same geometry handles tile edges, roads and the warning arrow.
function ribbon(parent, points, colour, width, {
  closed = false, pulse = 0, opacity = 1, order = 7,
  feather = false, dash = false
} = {}) {
  const line = [];
  for (const p of points) {
    if (!line.length || p.distanceToSquared(line.at(-1)) > .0001) line.push(p);
  }
  if (closed && line.length > 1 && line[0].distanceToSquared(line.at(-1)) < .0001) {
    line.pop();
  }
  if (line.length < 2) return null;

  const pos = [], offsets = [], aux = [], index = [];
  let distance = 0;
  const count = line.length;
  const end = closed ? count + 1 : count;
  for (let k = 0; k < end; k++) {
    const j = k % count;
    const p = line[j];
    const prev = line[(j + count - 1) % count];
    const next = line[(j + 1) % count];
    const a = p.clone().sub(prev).normalize();
    const b = next.clone().sub(p).normalize();
    if (!closed && j === 0) a.copy(b);
    if (!closed && j === count - 1) b.copy(a);
    const na = new V(-a.z, 0, a.x);
    const nb = new V(-b.z, 0, b.x);
    const n = na.clone().add(nb);
    if (n.lengthSq() < .0001) n.copy(nb);
    n.normalize().multiplyScalar(1 / Math.max(.45, n.normalize().dot(nb)));
    if (k) distance += p.distanceTo(line[(k - 1) % count]);
    for (const side of [-1, 1]) {
      pos.push(p.x, .45, p.z);
      offsets.push(n.x * side, n.z * side);
      aux.push(side, distance);
    }
    if (k) {
      const i = k * 2;
      index.push(i - 2, i - 1, i, i, i - 1, i + 1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('offset', new THREE.Float32BufferAttribute(offsets, 2));
  g.setAttribute('aux', new THREE.Float32BufferAttribute(aux, 2));
  g.setIndex(index);
  const m = mesh(parent, g, new THREE.ShaderMaterial({
    ...FLAT,
    uniforms: {
      zoom, clock, motion,
      width: { value: width },
      tint: { value: new V(...rgb(colour)) },
      opacity: { value: opacity },
      pulse: { value: pulse },
      feather: { value: Number(feather) },
      dash: { value: Number(dash) }
    },
    vertexShader: `
      attribute vec2 offset,aux;
      uniform float width,zoom,clock,pulse,motion;
      varying vec2 v;
      void main(){
        v=aux;
        vec3 p=position;
        float beat=1.+pulse*motion*.15*sin(clock*4.2);
        p.xz+=offset*width*zoom*beat;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float opacity,clock,pulse,motion,feather,dash,zoom;
      varying vec2 v;
      void main(){
        float a=opacity*(1.-pulse*motion*.19*(1.-sin(clock*4.2)));
        a*=1.-smoothstep(mix(.84,.04,feather),1.,abs(v.x));
        if(dash>.5 && mod(v.y/(zoom*5.),2.)>1.3) discard;
        gl_FragColor=vec4(tint,a);
      }`
  }), order);
  m.frustumCulled = false;
  return m;
}

function outline(parent, i, colour, bold = false, soft = false) {
  const ring = world.turf?.tiles?.[i]?.ring;
  if (!ring?.length) return [];
  const pts = ring.map(([x, z]) => new V(x, 0, z));
  const result = [];
  if (bold) {
    result.push(ribbon(parent, pts, colour, 5.2, {
      closed: true, pulse: 1, opacity: .48, feather: true, order: 6
    }));
  }
  result.push(ribbon(parent, pts, colour, bold ? 1.85 : soft ? .6 : 1.05, {
    closed: true, pulse: bold ? 1 : 0, opacity: bold ? 1 : soft ? .5 : .79, order: soft ? 6 : 7
  }));
  return result.filter(Boolean);
}

function flatTriangle(parent, tip, direction, colour, length, width, order) {
  const dir = direction.clone().normalize();
  const side = new V(-dir.z, 0, dir.x);
  const base = dir.clone().multiplyScalar(-length);
  const left = base.clone().addScaledVector(side, width);
  const right = base.clone().addScaledVector(side, -width);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, left.x, 0, left.z, right.x, 0, right.z
  ], 3));
  const m = mesh(parent, g, new THREE.ShaderMaterial({
    ...FLAT,
    uniforms: { zoom, tint: { value: new V(...rgb(colour)) } },
    vertexShader: `
      uniform float zoom;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position*zoom,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.);}
    `
  }), order);
  m.position.copy(tip);
  m.position.y = .6;
  m.frustumCulled = false;
  return m;
}

function routePoints(path, start, finish) {
  const points = [];
  function push(p) {
    if (p && (!points.length || p.distanceToSquared(points.at(-1)) > 1)) {
      points.push(p.clone());
    }
  }
  push(start);
  for (const id of path || []) {
    const p = middle(typeof id === 'object' ? id.i : id);
    if (p && start && points.length === 1 && p.distanceTo(start) < 120) continue;
    push(p);
  }
  push(finish);
  return points;
}

function curveFor(points) {
  if (points.length < 2) return null;
  if (points.length === 2) return new THREE.LineCurve3(points[0], points[1]);
  return new THREE.CatmullRomCurve3(points, false, 'centripetal');
}

function drawRoute(path) {
  if (!path?.length) return;
  const start = crews.get(selected)?.group.position;
  const points = routePoints(path, start);
  const curve = curveFor(points);
  if (!curve) return;
  const line = curve.getSpacedPoints(Math.max(24, points.length * 16));
  ribbon(orders, line, DARK, 2.25, { order: 8, opacity: .82 });
  ribbon(orders, line, WHITE, 1.24, { order: 9, dash: true });
  flatTriangle(orders, line.at(-1), curve.getTangentAt(1), WHITE, 6, 3.2, 9);
}

// A new campaign can change the map without reloading the page.
function syncLandmarks() {
  const key = `${MAP.name}/${MARK}/${DISTRICTS.map(d => d.landmark).join()}`;
  if (key === landmarkKey) return;
  landmarkKey = key;

  for (const item of districtLabels) removeLabel(item);
  districtLabels.length = 0;
  removeLabel(crownLabel);
  crownLabel = null;
  if (crown) dispose(crown);
  crown = null;
  clear(permanent);

  if (MAP.name !== 'town') {
    makeCrown();
    return;
  }

  for (const d of DISTRICTS) {
    const i = d.landmark;
    if (!playable(i) || !middle(i)) continue;

    const item = label('district', 4, () => middle(i),
      () => api?.onBlock(i));
    const star = document.createElement('span');
    star.className = 'pcw-star';
    star.setAttribute('aria-hidden', 'true');
    star.textContent = '★';
    const name = document.createElement('span');
    name.textContent = d.name;
    item.el.append(star, name);
    item.el.title = `${d.name} · ${NAME[i]}`;
    item.el.setAttribute('aria-label',
      `Show ${NAME[i]}, landmark of ${d.name}. Pays double.`);
    item.dy = -14;
    districtLabels.push(item);
  }
}

function makeCrown() {
  const p = middle(MARK);
  if (!p || crown) return;
  const b = boxes();
  b.box(0, 6, 0, .58, 12, .58, '#a97a24');
  b.box(0, 12.1, 0, 9.2, 1.4, 1.9, GOLD);
  b.box(0, 13.4, 0, 8.6, 1.5, 1.5, '#e8a82b');
  for (const x of [-3.6, 0, 3.6]) {
    const h = x === 0 ? 4.9 : 3.7;
    b.box(x, 14 + h / 2, 0, 1.55, h, 1.4, GOLD);
    b.box(x, 14 + h, 0, 1.95, 1.5, 1.95, '#fff0a3');
  }
  b.box(0, 13.5, .87, 1.1, 1.1, .3, '#c55633');
  crown = b.build(permanent);
  crown.position.copy(p);
  crownLabel = label('landmark', 1, () => {
    const q = crown.position.clone();
    q.y += 20 * size();
    return q;
  }, () => api?.onBlock(MARK));
  crownLabel.el.innerHTML =
    '<svg viewBox="0 0 24 20" aria-hidden="true"><path fill="currentColor" ' +
    'd="M2 4l5 5 5-8 5 8 5-5-2 12H4zM4 17h16v2H4z"/></svg>' +
    `<span>${NAME[MARK]}</span>`;
  crownLabel.dy = -11;
}

function syncBossLabels(S) {
  const bosses = MAP.name === 'town' ? vassals(S) : {};
  const list = S.gangs.filter(o => bosses[o] && playable(homeId(o)));
  const key = `${MAP.name}/${list.map(o => `${o}:${bosses[o]}:${homeId(o)}`).join()}`;
  if (key === bossKey) return;
  bossKey = key;
  for (const item of bossLabels) removeLabel(item);
  bossLabels.length = 0;

  for (const o of list) {
    const i = homeId(o);
    const master = bosses[o];
    const name = master === 1 ? 'You' : GANG[master].name;
    const item = label('boss', 1, () => middle(i), () => api?.onBlock(i));
    item.el.style.setProperty('--team', COLOUR[o]);
    item.el.innerHTML =
      '<svg viewBox="0 0 24 20" aria-hidden="true">' +
      '<path fill="currentColor" d="M2 4l5 5 5-8 5 8 5-5-2 12H4zM4 17h16v2H4z"/>' +
      '</svg>';
    item.el.title = `${GANG[o].name} · Works for ${name}`;
    item.el.setAttribute('aria-label',
      `${GANG[o].name} works for ${name}. Show ${NAME[i]}.`);
    item.dx = 24;
    item.dy = -17;
    bossLabels.push(item);
  }
}

function drawThreat(S) {
  clear(warnings);
  for (const item of warningLabels) removeLabel(item);
  warningLabels.length = 0;

  const truces = new Set(
    deals(S).filter(d => d.active).map(d => d.with)
  );

  const plans = threats(S).filter(plan => {
    if (truces.has(plan.by)) return false;
    const a = S.armies.find(a => a.id === plan.army);
    if (a && !visibleCrew(a)) return false;
    if (!a && S.armies.some(a => a.o === plan.by && !visibleCrew(a)))
      return false;
    return true;
  });
  for (const plan of plans) {
    const o = plan.by;
    const colour = COLOUR[o];
    const crew = crews.get(plan.army);
    const from = crew?.group.position.clone() ||
      middle(S.armies.find(a => a.id === plan.army)?.at) ||
      middle(plan.path?.[0]);
    const to = middle(plan.i);
    if (!colour || !GANG[o] || !from || !to ||
        from.distanceToSquared(to) < 1) continue;

    const delta = to.clone().sub(from);
    const length = delta.length();
    const normal = new V(-delta.z, 0, delta.x).normalize();
    const shared = plans.filter(p => p.i === plan.i);
    const index = shared.indexOf(plan);
    const bend = shared.length > 1 && index % 2 ? -1 : 1;
    const control = from.clone().lerp(to, .5)
      .addScaledVector(normal, bend * clamp(length * .28, 50, 210));
    const curve = new THREE.QuadraticBezierCurve3(from, control, to);
    const line = curve.getSpacedPoints(44);
    // Keep the ground route. The screen arrow stays readable at any zoom.
    ribbon(warnings, line, THREAT_EDGE, 2.2, {
      order: 8, opacity: .85
    });
    ribbon(warnings, line, colour, 1.15, {
      order: 9, opacity: .96
    });

    const anchor = curve.getPointAt(.52);
    const item = label('warning', 2, () => anchor,
      () => api?.onBlock(plan.i));
    item.el.style.setProperty('--team', colour);
    item.el.textContent = `${GANG[o].name}: next turn`;
    item.el.setAttribute('aria-label',
      `${GANG[o].name} plans to attack ${NAME[plan.i]} next turn. ${plan.pct}% chance.`);
    item.dy = -17;

    const arrow = document.createElementNS(SVG, 'g');
    const edge = document.createElementNS(SVG, 'path');
    const shaft = document.createElementNS(SVG, 'path');
    const head = document.createElementNS(SVG, 'path');

    for (const path of [edge, shaft]) {
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
    }

    edge.setAttribute('stroke', THREAT_EDGE);
    edge.setAttribute('stroke-width', '5');
    shaft.setAttribute('stroke', colour);
    shaft.setAttribute('stroke-width', '2.5');
    head.setAttribute('fill', colour);
    head.setAttribute('stroke', THREAT_EDGE);
    head.setAttribute('stroke-width', '1.4');
    head.setAttribute('stroke-linejoin', 'round');

    arrow.append(edge, shaft, head);
    arrow.style.display = 'none';
    leaders.appendChild(arrow);

    item.intent = {
      arrow, edge, shaft, head, crew,
      from, to, control
    };

    warningLabels.push(item);
  }
}

// HTML is kept separate from the WebGL canvas for sharp text and touch input.
function installStyle() {
  if (document.getElementById('pcw-maplayer-style')) return;
  const style = document.createElement('style');
  style.id = 'pcw-maplayer-style';
  style.textContent = `
    #crew-tags {
      position:fixed;inset:0;pointer-events:none;overflow:hidden;
      z-index:3;font-family:Overpass,system-ui,sans-serif;
      color:#f1ebdd;isolation:isolate;
      --ink:rgba(15,31,34,.95);
      --ivory:#f1ebdd;
      -webkit-user-select:none;user-select:none;
    }
    #crew-tags * {box-sizing:border-box}
    #crew-tags .pcw-label {
      position:absolute;left:0;top:0;margin:0;
      appearance:none;-webkit-appearance:none;
      display:flex;align-items:center;justify-content:center;
      gap:4px;padding:4px 8px;border:1px solid #ffffff36;
      border-radius:20px;background:var(--ink);color:var(--ivory);
      font:800 12px/1.1 Overpass,system-ui,sans-serif;
      white-space:nowrap;box-shadow:0 2px 5px #07121880;
      pointer-events:auto;touch-action:manipulation;cursor:pointer;
      -webkit-tap-highlight-color:transparent;
      will-change:transform;
    }
    #crew-tags .pcw-label:focus-visible {
      outline:3px solid white;outline-offset:3px;
    }
    #crew-tags .pcw-label[hidden] {display:none!important}
    #crew-tags .pcw-crew {
      min-width:48px;min-height:48px;padding:3px;
      background:transparent;border:0;box-shadow:none;
      flex-direction:column;gap:0;z-index:5;
    }
    #crew-tags .pcw-badge {
      width:42px;height:42px;border-radius:50%;
      background:var(--ink);border:3px solid var(--team);
      display:grid;place-items:center;position:relative;
      box-shadow:0 2px 6px #000b,0 0 0 1px #102326;
    }
    #crew-tags .pcw-face {
      display:block;width:100%;height:100%;
      border-radius:50%;overflow:hidden;
    }
    #crew-tags .pcw-number {
      position:absolute;right:-5px;top:-5px;
      display:grid;place-items:center;
      min-width:19px;height:19px;padding:0 3px;
      border-radius:12px;border:2px solid #102326;
      background:var(--pin);color:#102326;
      font:900 12px/1 Overpass,system-ui,sans-serif;
      font-variant-numeric:tabular-nums;
      box-shadow:0 1px 3px #0008;
      pointer-events:none;z-index:2;
    }
    #crew-tags .pcw-crew .pcw-badge {
      border-color:var(--pin,var(--team));
    }
    #crew-tags .pcw-crew.pcw-own .pcw-badge {
      box-shadow:0 0 0 2px #17272c,0 3px 7px #0009;
    }
    #crew-tags .pcw-crew.pcw-own.pcw-selected .pcw-badge {
      box-shadow:0 0 0 3px white,0 3px 9px #000c;
    }
    #crew-tags .pcw-advice {
      z-index:7;color:#e3fff1;
      border:2px solid #83e5b7;
      background:rgba(13,44,39,.98);
      padding:5px 9px;min-height:28px;min-width:0;
      max-width:min(270px,calc(100vw - 24px));
      font-size:12px;font-weight:800;
      box-shadow:0 2px 8px #0009,0 0 0 2px #83e5b733;
    }
    #crew-tags .pcw-advice > span {
      min-width:0;overflow:hidden;text-overflow:ellipsis;
      white-space:nowrap;
    }
    #crew-tags .pcw-advice:before {
      content:"";width:7px;height:7px;border-radius:50%;
      background:#83e5b7;flex:none;
    }
    #crew-tags .pcw-face svg {display:block;width:100%;height:100%}
    #crew-tags .pcw-health {
      position:absolute;bottom:-4px;left:3px;right:3px;
      height:7px;border-radius:5px;border:2px solid #102326;
      overflow:hidden;background:#4a3135;
    }
    #crew-tags .pcw-health i {
      display:block;height:100%;background:#82e7b6;border-radius:3px;
    }
    #crew-tags .pcw-status {
      padding:3px 6px 2px;background:var(--ink);
      border-radius:10px;font-size:11px;margin-top:3px;
      color:#f1ebdd;box-shadow:0 1px 3px #0007;
    }
    #crew-tags .pcw-status:empty {display:none}
    #crew-tags .pcw-crew .pcw-face svg {
      filter:hue-rotate(var(--crew-hue,0deg));
    }
    #crew-tags .pcw-out .pcw-health {
      background:#384346;
    }
    #crew-tags .pcw-out .pcw-health i {
      background:#929da1!important;
    }
    #crew-tags .pcw-out .pcw-status {
      color:#d5dcde;
    }
    #crew-tags .pcw-change {
      min-width:23px;min-height:23px;
      padding:2px 6px;border:2px solid var(--team);
      background:#102126;color:#fff;
      font-size:17px;font-weight:900;line-height:1;
      z-index:12;pointer-events:none;
      box-shadow:0 2px 5px #000b;
    }
    #crew-tags .pcw-change.pcw-loot {
      color:#ffd36a;font-size:12px;
      padding:5px 7px;
    }
    #crew-tags .pcw-done .pcw-badge {
      filter:saturate(.55) brightness(.77);
    }
    #crew-tags .pcw-selected .pcw-badge {
      width:51px;height:51px;
      box-shadow:0 0 0 3px white,0 3px 9px #000c;
      filter:none;
    }
    #crew-tags .pcw-selected {z-index:6;padding:5px}
    #crew-tags .pcw-attack {
      color:#fff2df;border:2px solid #ff593b;
      font-size:13px;font-variant-numeric:tabular-nums;
      min-height:27px;padding:3px 7px;z-index:2;
    }
    #crew-tags .pcw-attack svg {
      width:15px;height:15px;color:#ff7955;flex:none;
    }
    #crew-tags .pcw-warning {
      border:1.5px solid var(--team);color:var(--ivory);
      font-size:11px;min-height:24px;z-index:3;
    }
    #crew-tags .pcw-warning:before {
      content:"";width:7px;height:7px;border-radius:50%;background:var(--team);
    }
    #crew-tags[inert] .pcw-label {pointer-events:none}
    #crew-tags[style*="visibility: hidden"] .pcw-label {
      visibility:hidden!important;
    }
    #crew-tags .pcw-landmark {
      border-color:#dab254;color:#ffd36a;z-index:4;
      font-size:11px;padding:4px 7px;
    }
    #crew-tags .pcw-landmark svg {width:15px;height:14px}
    #crew-tags .pcw-boss {
      min-width:27px;min-height:25px;padding:4px;
      color:#ffd36a;border:2px solid var(--team);z-index:4;
      background:var(--ink);
    }
    #crew-tags .pcw-boss svg {width:16px;height:14px}
    #crew-tags .pcw-district {
      min-width:0;min-height:0;
      padding:3px 6px;gap:4px;
      border:1px solid #d5e6db30;
      background:rgba(15,31,34,.79);
      color:#c0d0cc;font-size:11px;font-weight:600;
      letter-spacing:.15px;z-index:1;
      box-shadow:0 1px 3px #07121866;
    }
    #crew-tags .pcw-star {
      color:#ffd36a;font-size:14px;line-height:1;flex:none;
    }
    #crew-tags .pcw-district {
      width:max-content;
      max-width:min(185px,calc(100vw - 24px));
      overflow:hidden;
    }
    #crew-tags .pcw-district > span:last-child {
      display:block;min-width:0;flex:1 1 auto;
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
      font-size:clamp(10px,2.8vw,11px);
    }
    body.campaign-toast #crew-tags .pcw-district {
      visibility:hidden!important;
      pointer-events:none;
    }
    #crew-tags .pcw-district:focus-visible,
    #crew-tags .pcw-district:active {
      color:#f1ebdd;background:var(--ink);
    }
    #crew-tags .pcw-leaders {
      position:absolute;inset:0;width:100%;height:100%;
      pointer-events:none;overflow:hidden;
    }
    #crew-tags .pcw-leaders line {
      stroke:#f1ebdda6;stroke-width:1.25;stroke-linecap:round;
    }
    @media(prefers-reduced-motion:reduce) {
      #crew-tags * {transition:none!important;animation:none!important}
    }
  `;
  document.head.appendChild(style);
}

const SVG = 'http://www.w3.org/2000/svg';
let leaders;

function ensureLayer() {
  if (layer) return;
  installStyle();
  layer = document.createElement('div');
  layer.id = 'crew-tags';
  leaders = document.createElementNS(SVG, 'svg');
  leaders.setAttribute('class', 'pcw-leaders');
  leaders.setAttribute('aria-hidden', 'true');
  layer.appendChild(leaders);
  document.body.appendChild(layer);
}

function label(type, priority, anchor, click) {
  ensureLayer();
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `pcw-label pcw-${type}`;
  el.style.visibility = 'hidden';
  const line = document.createElementNS(SVG, 'line');
  line.style.display = 'none';
  leaders.appendChild(line);
  const item = { el, line, priority, anchor, dx: 0, dy: 0, type };
  for (const event of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) {
    el.addEventListener(event, e => e.stopPropagation(), { passive: true });
  }
  el.addEventListener('click', e => {
    e.stopPropagation();
    click();
  });
  layer.appendChild(el);
  labels.add(item);
  return item;
}

function removeLabel(item) {
  if (!item) return;
  item.intent?.arrow.remove();
  item.el.remove();
  item.line.remove();
  labels.delete(item);
}

function hideLabel(item) {
  item.el.style.visibility = 'hidden';
  item.line.style.display = 'none';
  if (item.intent) item.intent.arrow.style.display = 'none';
}

function layoutIntent(item, view) {
  const intent = item.intent;
  if (!intent) return;

  const start = project(
    intent.crew?.group.position || intent.from, view
  );
  const end = project(intent.to, view);
  const bend = project(intent.control, view);

  if (!start || !end || !bend) {
    hideLabel(item);
    return;
  }

  let dx = end[0] - bend[0];
  let dy = end[1] - bend[1];
  let length = Math.hypot(dx, dy);

  if (length < 1) {
    dx = end[0] - start[0];
    dy = end[1] - start[1];
    length = Math.hypot(dx, dy);
  }

  if (length < .1) {
    hideLabel(item);
    return;
  }

  dx /= length;
  dy /= length;

  const x = end[0], y = end[1];
  const bx = x - dx * 11;
  const by = y - dy * 11;
  const route = `M${start[0]},${start[1]} ` +
    `Q${bend[0]},${bend[1]} ${bx},${by}`;

  intent.edge.setAttribute('d', route);
  intent.shaft.setAttribute('d', route);
  intent.head.setAttribute('d',
    `M${x},${y} L${bx - dy * 5},${by + dx * 5} ` +
    `L${bx + dy * 5},${by - dx * 5} Z`);

  intent.arrow.style.display = '';
}

function layoutLabels() {
  if (!layer) return;
  const view = viewport();
  const vv = window.visualViewport;
  const left = Math.max(0, view.x, vv?.offsetLeft || 0) + 5;
  const top = Math.max(0, view.y, vv?.offsetTop || 0) + 5;
  const right = Math.min(innerWidth, view.x + view.w,
    vv ? vv.offsetLeft + vv.width : innerWidth) - 5;
  const bottom = Math.min(innerHeight, view.y + view.h,
    vv ? vv.offsetTop + vv.height : innerHeight) - 5;

  const items = [...labels].sort((a, b) => a.priority - b.priority);
  const occupied = [];
  const gap = 3;
  const toast = document.body.classList.contains('campaign-toast');

  // Reserve the actual screen space used by the controls.
  for (const id of ['hud', 'dock', 'sheet', 'watch', 'notice', 'tools']) {
    const panel = document.getElementById(id);
    if (!panel || panel.hidden || !panel.offsetHeight ||
        panel.style.visibility === 'hidden') continue;
    const r = panel.getBoundingClientRect();
    if (r.right <= left || r.left >= right ||
        r.bottom <= top || r.top >= bottom) continue;
    occupied.push({
      x: r.left, y: r.top, w: r.width, h: r.height
    });
  }

  for (const item of items) {
    const { el, line } = item;
    if (item.type === 'district' &&
        (toast || cam.d < DISTRICT_DISTANCE)) {
      hideLabel(item);
      continue;
    }

    const p = project(item.anchor(), view);
    const keepVisible = item.own || item.type === 'advice';

    if (!p || (!keepVisible && (
        p[0] < left - 12 || p[0] > right + 12 ||
        p[1] < top - 40 || p[1] > bottom + 12))) {
      hideLabel(item);
      continue;
    }

    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h || w > right - left || h > bottom - top) {
      hideLabel(item);
      continue;
    }
    const idealX = p[0] + item.dx - w / 2;
    const idealY = p[1] + item.dy - h / 2;
    const x0 = clamp(idealX, left, right - w);
    const y0 = clamp(idealY, top, bottom - h);

    // Every free rectangular gap has an edge at a label or viewport edge.
    const xs = new Set([x0, left, right - w]);
    const ys = new Set([y0, top, bottom - h]);
    for (const r of occupied) {
      xs.add(clamp(r.x - w - gap, left, right - w));
      xs.add(clamp(r.x + r.w + gap, left, right - w));
      ys.add(clamp(r.y - h - gap, top, bottom - h));
      ys.add(clamp(r.y + r.h + gap, top, bottom - h));
    }

    let best = null, score = Infinity;
    for (const x of xs) {
      for (const y of ys) {
        const d = (x - idealX) ** 2 + (y - idealY) ** 2;
        if (d >= score) continue;
        if (occupied.some(r =>
          x < r.x + r.w + gap && x + w + gap > r.x &&
          y < r.y + r.h + gap && y + h + gap > r.y
        )) continue;
        score = d;
        best = { x, y, w, h };
      }
    }

    if (!best) {
      hideLabel(item);
      continue;
    }
    occupied.push(best);
    el.style.transform = `translate3d(${best.x}px,${best.y}px,0)`;
    el.style.visibility = 'visible';
    if (item.intent) layoutIntent(item, view);

    if (score > 16 ** 2) {
      const x = clamp(p[0], best.x, best.x + w);
      const y = clamp(p[1], best.y, best.y + h);
      line.setAttribute('x1', p[0]);
      line.setAttribute('y1', p[1]);
      line.setAttribute('x2', x);
      line.setAttribute('y2', y);
      line.style.display = '';
    } else {
      line.style.display = 'none';
    }
  }
}

export function relayout() {
  layoutLabels();
}

function makeCrew(a) {
  const kinds = a.squads.filter(s => s.hp > 0).map(s => s.kind);
  const model = convoy(a.o, kinds);
  const c = {
    ...model, id: a.id, o: a.o, at: a.at,
    key: `${a.o}:${kinds.join(',')}`,
    parked: true, offset: 0
  };
  units.add(c.group);
  c.group.rotation.y = a.o === 1 ? 0 : Math.PI;
  c.body.userData.armyId = a.id;
  c.tag = label('crew', 0, () => {
    const p = c.group.position.clone();
    p.y += 5 * truck();
    return p;
  }, () => api?.onArmy(c.id));
  c.tag.dy = -26;
  c.tag.own = a.o === 1;
  c.tag.el.classList.toggle('pcw-own', c.tag.own);
  c.tag.el.style.setProperty('--team', COLOUR[a.o]);
  c.tag.el.innerHTML =
    '<span class="pcw-badge">' +
      `<span class="pcw-face">${face(a.o)}</span>` +
      '<b class="pcw-number" aria-hidden="true"></b>' +
      '<span class="pcw-health"><i></i></span>' +
    '</span><span class="pcw-status"></span>';
  crews.set(a.id, c);
  return c;
}

function updateTag(c, a) {
  const el = c.tag.el;
  const hp = a.squads.reduce((sum, s) => sum + s.hp, 0);
  const average = Math.round(hp / Math.max(1, a.squads.length));
  const bar = el.querySelector('.pcw-health i');
  bar.style.width = `${clamp(average, 0, 100)}%`;
  bar.style.background = a.out > 0 ? '#929da1' :
    average <= 25 ? '#ff7955' :
    average <= 50 ? '#ffd36a' : '#82e7b6';

  el.classList.toggle('pcw-out', a.out > 0);

  const pin = crewIdentity(state || api.getState(), a);
  el.style.setProperty('--pin', pin.colour);
  el.style.setProperty('--crew-hue', `${(pin.number - 1) * 55}deg`);
  el.querySelector('.pcw-number').textContent = pin.number;

  const status = returnStatus(a) ||
    (MAP.name === 'town' && a.o === 1 && a.stance === 'ambush' ? 'Ambush' : '');
  el.querySelector('.pcw-status').textContent = status;
  el.setAttribute('aria-label',
    `${GANG[a.o].name}, crew ${pin.number}, ${a.name}, ${average}% health` +
    (status ? `, ${status}` : a.done ? ', done' : ''));
  el.title = `${GANG[a.o].name} · ${pin.number} · ${a.name}` +
    (status ? ` · ${status}` : '');
  el.classList.toggle('pcw-done', Boolean(a.done || a.out || a.resting));
  c.body.material.uniforms.brightness.value = a.out ? .53 : a.done ? .76 : 1;
  updateSelection(c);
}

function updateSelection(c) {
  const on = c.id === selected;
  c.tag.el.classList.toggle('pcw-selected', on);
  c.tag.el.setAttribute('aria-pressed', String(on));
  c.tag.priority = on ? -4 : c.o === 1 ? -3 : 0;
  c.tag.dy = on ? -32 : -26;
}

// Crews park along a real street, clear of the bases, not in the middle of the block.
const curbs = new Map();
function curb(i) {
  const net = window.pcw?.fx?.()?.net, ring = world.turf?.tiles?.[i]?.ring, m = middle(i);
  if (!net || !ring || !m) return null;
  const key = `${i}:${lots.rects.length}`;
  if (curbs.has(key)) return curbs.get(key);
  let best = null, score = 1e9;
  for (const l of net.L) {
    if (l.len < 45) continue;
    const h = l.p.length >> 1, [ax, ay] = l.p[h - 1], [bx, by] = l.p[h], x = (ax + bx) / 2, z = -(ay + by) / 2;
    const d = Math.hypot(x - m.x, z - m.z);
    if (d > 700 || d >= score) continue;
    if (lots.rects.some(r => Math.hypot(r.x - x, -r.y - z) < Math.max(r.w, r.d) * .75 + 12)) continue;
    const away = inside(ring, x, z, 0) ? 0 : 160;
    if (d + away >= score) continue;
    const a = Math.atan2(by - ay, bx - ax), side = 3.2;
    score = d + away;
    best = { x: x + Math.sin(a) * side, z: z + Math.cos(a) * side, a };
  }
  if (best && score > 420) best = null;
  curbs.set(key, best);
  return best;
}
function park(c) {
  const p = middle(c.at);
  if (!p) return;
  c.group.position.copy(p);
  const q = curb(c.at);
  if (q) {
    c.group.position.set(q.x, 0, q.z);
    c.group.rotation.y = q.a;
    const k = c.offset * truck();
    c.group.position.x += Math.cos(q.a) * k; c.group.position.z -= Math.sin(q.a) * k;
    return;
  }
  c.group.position.x += c.offset * truck();
  c.group.position.z += c.offset * truck() * .23;
}

function syncCrews(S) {
  const visible = S.armies.filter(visibleCrew);
  const alive = new Set(visible.map(a => a.id));
  for (const [id, c] of crews) {
    if (!alive.has(id)) {
      removeLabel(c.tag);
      dispose(c.group);
      crews.delete(id);
    }
  }

  for (const a of visible) {
    let c = crews.get(a.id);
    const key = `${a.o}:${a.squads.filter(s => s.hp > 0).map(s => s.kind).join(',')}`;
    if (c && c.key !== key) {
      removeLabel(c.tag);
      dispose(c.group);
      crews.delete(a.id);
      c = null;
    }
    if (!c) c = makeCrew(a);
    c.at = a.at;
    c.parked = true;
    const together = visible.filter(b => b.at === a.at && b.o === a.o);
    c.offset = together.length > 1
      ? (together.findIndex(b => b.id === a.id) - (together.length - 1) / 2) * 32
      : 0;
    c.group.visible = true;
    c.group.scale.setScalar(truck());
    c.group.rotation.y = a.o === 1 ? 0 : Math.PI;
    c.body.material.uniforms.flash.value = 0;
    park(c);
    updateTag(c, a);
  }
}

function updateWorld() {
  zoom.value = size();
  clock.value = uni?.time?.value ?? performance.now() / 1000;
  motion.value = reduced() ? 0 : 1;
  for (const c of crews.values()) {
    c.group.scale.setScalar(truck());
    c.group.visible = cam.d < SEEN;
    if (c.parked) park(c);
  }
  if (crown) {
    crown.scale.setScalar(zoom.value);
    // Keep the crown broadside to the camera.
    const p = camera.position;
    crown.rotation.y = Math.atan2(
      p.x - crown.position.x, p.z - crown.position.z
    );
  }
}

function pulseLoop() {
  pulseFrame = 0;
  if (!hasPulse || document.hidden || reduced()) return;
  redraw();
  pulseFrame = requestAnimationFrame(pulseLoop);
}

function schedulePulse() {
  if (!hasPulse || reduced() || document.hidden) {
    if (pulseFrame) cancelAnimationFrame(pulseFrame);
    pulseFrame = 0;
  } else if (!pulseFrame) {
    pulseFrame = requestAnimationFrame(pulseLoop);
  }
}

function drawOrders() {
  clear(orders);
  for (const item of orderLabels) removeLabel(item);
  orderLabels.length = 0;
  const S = state || api?.getState();
  const targets = shown.targets || {};
  const attacks = targets.attack || [];
  const moves = targets.move || [];
  hasPulse = false;

  for (const entry of moves) {
    const i = typeof entry === 'number' ? entry : entry.i;
    if (playable(i)) outline(orders, i, MINT);
  }

  for (const entry of attacks) {
    const i = typeof entry === 'number' ? entry : entry.i;
    if (!playable(i) || !middle(i) || selected == null || !S) continue;
    const result = preview(S, selected, i);
    if (!result.ok) continue;
    hasPulse = true;
    outline(orders, i, RED, true);
    const item = label('attack', 3, () => middle(i), () => api?.onBlock(i));
    item.el.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="currentColor" d="M21.8 2.2l-1.6 7.1-9 9-2.1-2.1 9-9z' +
      'M18 5l-9.9 10L6 12.9l9-9zM3 11l10 10-1.8 1.8-10-10z' +
      'M6.8 16l1.5 1.5-4.6 4.6-1.5-1.5z"/></svg>' +
      `<span>${result.pct}%</span>`;
    item.el.setAttribute('aria-label', `${NAME[i]}, ${result.pct}% chance`);
    orderLabels.push(item);
  }

  if (shown.mark != null && playable(shown.mark) &&
      shown.mark !== shown.advice) {
    outline(orders, shown.mark, WHITE);
  }

  if (shown.advice != null && playable(shown.advice) && middle(shown.advice)) {
    const i = shown.advice;
    hasPulse = true;
    outline(orders, i, MINT, true);

    const item = label('advice', -2, () => middle(i),
      () => api?.onBlock(i));
    const name = document.createElement('span');
    name.textContent = NAME[i];
    item.el.appendChild(name);
    item.el.title = NAME[i];
    item.el.setAttribute('aria-label', `Advisor target. Show ${NAME[i]}.`);
    item.dy = -36;
    orderLabels.push(item);
  }

  drawRoute(shown.path);
  schedulePulse();
}

export function show({
  select = null, targets = {}, path = [], mark = null, advice = null
} = {}) {
  selected = typeof select === 'object' && select !== null ? select.id : select;
  shown = { select: selected, targets, path, mark, advice };
  for (const c of crews.values()) updateSelection(c);
  drawOrders();
  layoutLabels();
  redraw();
}

let plain = null, plainKey = '';
function drawPlain(S) { // a quiet edge round every block still in play, so you can see the board
  const free = IDS.filter(i => !S.own[i]);
  const key = `${MAP.name}/${free.join()}`;
  if (key === plainKey) return;
  plainKey = key;
  if (plain) dispose(plain);
  plain = new THREE.Group();
  root.add(plain);
  for (const i of free) outline(plain, i, '#dfe9e2', false, true);
}
export function sync(S) {
  if (!S) return;
  useMap(S.map || 'corner');
  if (state && (state.map || 'corner') !== (S.map || 'corner')) {
    selected = null;
    shown = {};
    clearChanges();
    clear(effects);
  }
  state = S;
  ensureLayer();
  drawPlain(S);
  refresh(S);
  syncLandmarks();
  syncBossLabels(S);
  syncCrews(S);
  drawThreat(S);
  drawOrders();
  updateWorld();
  layoutLabels();
  redraw();
}

function tap(...args) {
  const first = args[0];
  let x, y;
  if (typeof first === 'object' && first) {
    x = first.clientX ?? first.px ?? first.x;
    y = first.clientY ?? first.py ?? first.y;
  } else {
    [x, y] = args;
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) return true;

  if (api?.onTap?.(x, y)) return true;
  const view = viewport();
  // HTML buttons normally consume the event before it reaches the map.
  const element = document.elementFromPoint(x, y);
  if (element?.closest?.('#crew-tags .pcw-label')) return true;

  pointer.set(
    2 * (x - view.x) / view.w - 1,
    1 - 2 * (y - view.y) / view.h
  );
  camera.updateMatrixWorld();
  units.updateMatrixWorld(true);
  ray.setFromCamera(pointer, camera);
  const bodies = [...crews.values()]
    .filter(c => c.group.visible).map(c => c.body);
  const hit = ray.intersectObjects(bodies, false)[0];
  if (hit) {
    api?.onArmy(hit.object.userData.armyId);
    return true;
  }

  const ground = groundAt(x - view.x, y - view.y);
  if (!ground) return true;
  for (const i of IDS) {
    const ring = world.turf?.tiles?.[i]?.ring;
    if (ring && inside(ring, ground.x, -ground.y, 0)) {
      api?.onBlock(i);
      break;
    }
  }
  return true;
}

export function setup({ getState, onBlock, onArmy, onTap }) {
  api = { getState, onBlock, onArmy, onTap };
  ensureLayer();
  if (!installed) {
    installed = true;
    const earlier = hooks.drawn;
    hooks.drawn = function (...args) {
      earlier?.apply(this, args);
      updateWorld();
      layoutLabels();
    };
    hooks.tap = tap;

    const resize = () => {
      updateWorld();
      layoutLabels();
      redraw();
    };
    window.addEventListener('resize', resize, { passive: true });
    window.visualViewport?.addEventListener('resize', resize, { passive: true });
    document.fonts?.ready.then(resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) running?.finish();
      else {
        schedulePulse();
        resize();
      }
    });
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    preference?.addEventListener?.('change', () => {
      if (reduced()) running?.finish();
      schedulePulse();
      redraw();
    });
  }
  const S = getState();
  if (S) sync(S);
}

// Playback uses elapsed wall time. No rule advances here.
function animate(duration, frame, finish = () => {}) {
  if (running) running.finish();
  if (skipping || document.hidden) {
    frame(1);
    finish();
    redraw();
    return Promise.resolve();
  }

  return new Promise(resolve => {
    const ms = reduced() ? 200 : duration;
    const start = Date.now();
    let done = false;
    let raf = 0, timer = 0;
    const job = {
      finish() {
        if (done) return;
        done = true;
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        if (running === job) running = null;
        try {
          frame(1);
        } finally {
          try {
            finish();
          } finally {
            updateWorld();
            layoutLabels();
            redraw();
            resolve();
          }
        }
      }
    };
    running = job;

    function tick() {
      if (done) return;
      const t = clamp((Date.now() - start) / ms, 0, 1);
      if (t >= 1 || skipping || document.hidden) {
        job.finish();
        return;
      }
      try {
        frame(t);
        updateWorld();
        layoutLabels();
        redraw();
        raf = requestAnimationFrame(tick);
      } catch (error) {
        job.finish();
        console.error(error);
      }
    }

    timer = setTimeout(job.finish, ms + 100);
    tick();
  });
}

export function skip() {
  skipping = true;
  sequence++;
  running?.finish();
  clear(effects);
  redraw();
}

export function resume() {
  skipping = false;
}

function drive(c, curve, t) {
  if (!curve) return;
  const u = clamp(t, 0, 1);
  c.group.position.copy(curve.getPointAt(u));
  const tangent = curve.getTangentAt(u);
  c.group.rotation.y = Math.atan2(-tangent.z, tangent.x);
}

function finishAt(c, i, p = middle(i)) {
  if (!c || !p) return;
  c.at = i;
  c.offset = 0;
  c.group.position.copy(p);
  c.parked = true;
  const together = [...crews.values()].filter(a =>
    a.o === c.o && a.at === i && a.parked
  );
  if (together.length > 1 && i === homeId(c.o)) {
    together.forEach((a, n) => {
      a.offset = (n - (together.length - 1) / 2) * 32;
      park(a);
    });
  } else park(c);
}

function march(e, c) {
  if (!c) return Promise.resolve();
  const path = e.path || [];
  const destination = e.i ?? path.at(-1);
  const end = middle(destination);
  if (!end) return Promise.resolve();

  let start = c.group.position.clone();
  const first = middle(path[0]);
  if (first && path.length > 1 && start.distanceTo(end) < 5) start = first;
  const points = routePoints(path, start, end);
  const curve = curveFor(points);
  if (!curve) {
    finishAt(c, destination);
    return Promise.resolve();
  }

  c.parked = false;
  const track = new THREE.Group();
  effects.add(track);
  ribbon(track, curve.getSpacedPoints(48), COLOUR[c.o], 1.3,
    { order: 8, opacity: .83, dash: true });

  return animate(clamp(1150 + curve.getLength() * .45, 1200, 2300), t => {
    drive(c, curve, smooth(t));
  }, () => {
    finishAt(c, destination);
    dispose(track);
  });
}

// Dust and sparks share one billboard mesh and one draw call.
function particles(parent, p, count = 42) {
  const pos = [], uv = [], seeds = [];
  for (let k = 0; k < count; k++) {
    const seed = (k * .61803398875) % 1;
    const angle = k * 2.399963;
    for (const [u, v] of [
      [-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]
    ]) {
      pos.push(0, 0, 0);
      uv.push(u, v);
      seeds.push(seed, angle, k % 4 === 0 ? 1 : 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3));
  const progress = { value: 0 };
  const m = mesh(parent, g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true,
    forceSinglePass: true, side: THREE.DoubleSide,
    uniforms: { progress, zoom },
    vertexShader: `
      attribute vec3 seed;
      uniform float progress,zoom;
      varying vec2 q;
      varying float alpha,spark;
      void main(){
        q=uv;
        spark=seed.z;
        float age=clamp((progress-seed.x*.49)/.51,0.,1.);
        float r=(2.+age*(10.+seed.x*11.))*zoom;
        vec3 p=vec3(cos(seed.y)*r,
          (1.+sin(age*3.14159)*(5.+spark*7.))*zoom,
          sin(seed.y)*r);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float s=mix(2.5+age*4.8,1.3,spark)*zoom;
        mv.xy+=uv*s;
        alpha=sin(age*3.14159)*mix(.48,.97,spark);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 q;
      varying float alpha,spark;
      void main(){
        float a=alpha*(1.-smoothstep(.12,1.,length(q)));
        vec3 c=mix(vec3(.79,.69,.53),vec3(1.,.86,.42),spark);
        gl_FragColor=vec4(c,a);
      }`
  }), 11);
  m.position.copy(p);
  m.frustumCulled = false;
  return progress;
}

function arc(from, to, bend = .13) {
  const d = to.clone().sub(from);
  if (d.lengthSq() < 1) return null;
  const mid = from.clone().lerp(to, .5);
  mid.addScaledVector(new V(-d.z, 0, d.x), bend);
  return new THREE.QuadraticBezierCurve3(from, mid, to);
}

function fight(e, attacker) {
  const centre = middle(e.i);
  if (!attacker || !centre) return Promise.resolve();
  const fx = new THREE.Group();
  effects.add(fx);

  const helper = crews.get(e.helper);
  let defender = helper;
  if (!defender || defender === attacker) {
    const guards = Array.isArray(e.guards) && e.guards.length
      ? e.guards : ['shields', 'shooters'];
    defender = convoy(e.defender ?? 0, guards);
    fx.add(defender.group);
    defender.group.position.copy(centre);
  }

  const startA = attacker.group.position.clone();
  const startD = defender.group.position.clone();
  const angleD = defender.group.rotation.y;
  const path = e.path || [];
  const prior = middle(path.at(-2));
  let direction = centre.clone().sub(prior || startA);
  if (direction.lengthSq() < 1) direction.set(attacker.o === 1 ? 1 : -1, 0, .2);
  direction.normalize();

  const distance = Math.min(95, size() * 11);
  const left = centre.clone().addScaledVector(direction, -distance);
  const right = centre.clone().addScaledVector(direction, distance);
  const angle = Math.atan2(-direction.z, direction.x);
  const dust = particles(fx, centre);
  const loser = e.won ? defender : attacker;
  const winner = e.won ? attacker : defender;
  const loserSide = e.won ? 1 : -1;
  const pushed = centre.clone().addScaledVector(direction, loserSide * distance * 1.55);
  const home = middle(homeId(loser.o));
  const escape = home ? arc(pushed, home, loserSide * .16) : null;
  const fallback = centre.clone().addScaledVector(direction, loserSide * distance * 3);
  const winnerEnd = e.won ? centre : helper ? startD : centre;
  const winnerStart = centre.clone().addScaledVector(direction, -loserSide * distance * .25);
  const returnCurve = arc(winnerStart, winnerEnd, -.09);

  attacker.parked = false;
  if (helper) helper.parked = false;
  const flashA = attacker.body.material.uniforms.flash;
  const flashD = defender.body.material.uniforms.flash;

  return animate(2450, t => {
    const approach = range(t, 0, .23);
    const clash = range(t, .21, .57);
    const retreat = range(t, .57, 1);
    const hit = Math.sin(clash * Math.PI * 3) * Math.sin(clash * Math.PI);
    const pushing = range(t, .38, .57);
    const shake = reduced() ? 0 : hit * distance * .19;

    defender.group.scale.setScalar(truck());
    attacker.group.rotation.y = angle;
    defender.group.rotation.y = angle + Math.PI;

    if (t < .57) {
      attacker.group.position.copy(startA).lerp(left, approach);
      defender.group.position.copy(startD).lerp(right, approach);
      attacker.group.position.addScaledVector(direction, shake);
      defender.group.position.addScaledVector(direction, -shake);
      winner.group.position.lerp(winnerStart, pushing);
      loser.group.position.lerp(pushed, pushing);
    } else {
      if (escape) drive(loser, escape, retreat);
      else {
        loser.group.position.copy(pushed).lerp(fallback, retreat);
        loser.group.scale.setScalar(truck() * (1 - retreat));
      }
      if (returnCurve) drive(winner, returnCurve, retreat);
      else winner.group.position.copy(winnerEnd);
    }

    dust.value = clamp((t - .15) / .63, 0, 1);
    const lit = t > .2 && t < .55 && !reduced();
    flashA.value = lit ? Math.max(0, Math.sin(t * 43)) ** 6 * .68 : 0;
    flashD.value = lit ? Math.max(0, Math.sin(t * 43 + 2.5)) ** 6 * .72 : 0;
  }, () => {
    flashA.value = flashD.value = 0;
    if (e.won) {
      finishAt(attacker, e.i);
      if (helper) finishAt(helper, homeId(helper.o));
    } else {
      finishAt(attacker, homeId(attacker.o));
      if (helper) {
        helper.group.position.copy(startD);
        helper.group.rotation.y = angleD;
        helper.parked = true;
      }
    }
    if (Array.isArray(e.after) && e.after.length) {
      const hp = e.after.reduce((sum, n) => sum + Number(n), 0);
      const bar = attacker.tag.el.querySelector('.pcw-health i');
      if (Number.isFinite(hp)) bar.style.width = `${clamp(hp / e.after.length, 0, 100)}%`;
    }
    if (loser.tag) {
      const actual = api?.getState()?.armies.find(a => a.id === loser.id);
      loser.tag.el.classList.add('pcw-done');
      loser.tag.el.classList.toggle('pcw-out', actual?.out > 0);
      if (actual?.out > 0) {
        loser.tag.el.querySelector('.pcw-health i').style.background =
          '#929da1';
      }
      loser.tag.el.querySelector('.pcw-status').textContent =
        returnStatus(actual);
    }
    dispose(fx);
  });
}

export function clearChanges() {
  clearTimeout(changeTimer);
  cancelAnimationFrame(changeFrame);
  changeTimer = 0;
  changeFrame = 0;

  for (const item of changeLabels) removeLabel(item);
  changeLabels.length = 0;
  clear(changeGroup);
  if (layer) layoutLabels();
  redraw();
}

// All changed blocks share one clock. This does not interrupt battle playback.
export function flashChanges(changes = [], loot = []) {
  clearChanges();
  if (!changes.length && !loot.length) return;
  ensureLayer();

  const lights = [];

  function addTag(i, text, colour, isLoot = false) {
    if (!playable(i) || !middle(i)) return;
    const tag = label('change', -6, () => middle(i), () => {});
    tag.el.textContent = text;
    tag.el.style.setProperty('--team', colour);
    tag.el.tabIndex = -1;
    tag.el.setAttribute('aria-hidden', 'true');
    tag.el.classList.toggle('pcw-loot', isLoot);
    tag.dy = isLoot ? 17 : -8;
    changeLabels.push(tag);
  }

  for (const { i, from, to } of changes) {
    if (!playable(i) || from === to) continue;
    const tile = world.turf?.tiles?.[i];
    const colour = COLOUR[to];
    if (!tile?.ring?.length || !colour) continue;

    const contour = tile.ring.map(([x, z]) => new THREE.Vector2(x, z));
    if (contour.length > 1 && contour[0].equals(contour.at(-1)))
      contour.pop();
    if (contour.length < 3) continue;

    const triangles = THREE.ShapeUtils.triangulateShape(contour, []);
    const vertices = [];
    for (const tri of triangles) {
      for (const k of tri)
        vertices.push(contour[k].x, .48, contour[k].y);
    }

    const edges = outline(changeGroup, i, colour, true);
    for (const edge of edges) {
      edge.material.uniforms.pulse.value = 0;
      edge.renderOrder = 13;
    }

    const alpha = { value: .58 };
    if (vertices.length) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position', new THREE.Float32BufferAttribute(vertices, 3)
      );

      mesh(changeGroup, geometry, new THREE.ShaderMaterial({
        ...FLAT,
        uniforms: {
          alpha,
          tint: { value: new V(...rgb(colour)) }
        },
        vertexShader: `
          void main(){
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }
        `,
        fragmentShader: `
          uniform vec3 tint;
          uniform float alpha;
          void main(){gl_FragColor=vec4(tint,alpha);}
        `
      }), 12);
    }

    lights.push({ alpha, edges });

    if (to === 1) addTag(i, '+', colour);
    else if (from === 1) addTag(i, '-', colour);
  }

  for (const entry of loot) {
    addTag(
      entry.i,
      entry.full ? 'Looted (no room)' : 'Looted',
      GOLD,
      true
    );
  }

  changeStart = performance.now();

  function tick(now) {
    const t = clamp((now - changeStart) / 2000, 0, 1);
    if (t >= 1) {
      clearChanges();
      return;
    }

    const wave = reduced() ? .85 :
      .55 + .45 * Math.cos(t * Math.PI * 6);

    for (const { alpha, edges } of lights) {
      alpha.value = .22 + wave * .45;
      for (const [k, edge] of edges.entries()) {
        edge.material.uniforms.opacity.value =
          (.45 + wave * .55) * (k ? 1 : .65);
      }
    }

    redraw();
    changeFrame = requestAnimationFrame(tick);
  }

  layoutLabels();
  tick(changeStart);
  changeTimer = setTimeout(clearChanges, 2000);
}

function tileLight(e, colour, duration) {
  const tile = world.turf?.tiles?.[e.i];
  if (!tile?.ring?.length) return Promise.resolve();
  const fx = new THREE.Group();
  effects.add(fx);
  const edges = outline(fx, e.i, colour, true);
  const contour = tile.ring.map(([x, z]) => new THREE.Vector2(x, z));
  if (contour.length > 1 && contour[0].equals(contour.at(-1))) contour.pop();
  const triangles = THREE.ShapeUtils.triangulateShape(contour, []);
  const vertices = [];
  for (const tri of triangles) {
    for (const k of tri) vertices.push(contour[k].x, .38, contour[k].y);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const alpha = { value: 0 };
  mesh(fx, g, new THREE.ShaderMaterial({
    ...FLAT,
    uniforms: { alpha, tint: { value: new V(...rgb(colour)) } },
    vertexShader: `
      void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float alpha;
      void main(){gl_FragColor=vec4(tint,alpha);}
    `
  }), 6);

  return animate(duration, t => {
    const wave = Math.sin(Math.PI * t);
    alpha.value = wave * .53;
    edges.forEach((m, k) => {
      m.material.uniforms.opacity.value = wave * (k ? 1 : .65);
    });
  }, () => dispose(fx));
}

function goHome(e, c) {
  if (!c) return Promise.resolve();
  const i = homeId(c.o);
  const end = middle(i);
  if (!end) return Promise.resolve();
  const start = c.group.position.clone();
  const curve = arc(start, end);
  if (!curve) {
    finishAt(c, i);
    return tileLight({ ...e, i }, COLOUR[c.o], 1200);
  }
  c.parked = false;
  return animate(1550, t => drive(c, curve, smooth(t)), () => finishAt(c, i));
}

export async function play(event) {
  if (!event || skipping) return;
  const ticket = sequence;
  const c = crews.get(event.army);
  switch (event.t) {
    case 'march':
      await march(event, c);
      break;
    case 'fight':
      await fight(event, c);
      break;
    case 'buyout': {
      const S = api?.getState() || state;
      if (S && playable(event.i)) {
        refresh(S);
        await tileLight(event, COLOUR[S.own[event.i]] || GOLD, 1100);
      }
      break;
    }
    case 'take': {
      const S = api?.getState() || state;
      if (S && event.o != null) {
        refresh({ ...S, own: { ...S.own, [event.i]: event.o } });
      }
      if (c) finishAt(c, event.i);
      await tileLight(event, COLOUR[event.o] || GOLD, 1450);
      break;
    }
    case 'lost':
      await tileLight(event, RED, 1200);
      break;
    case 'home':
      await goHome(event, c);
      break;
    case 'loot': {
      if (!c) break;
      const S = api?.getState();
      const from = event.from ?? S?.armies.find(a => a.id === c.id)?.at;
      const end = middle(from);
      if (!end) break;
      const curve = arc(c.group.position.clone(), end);
      c.parked = false;
      await animate(1350, t => drive(c, curve, smooth(t)), () => finishAt(c, from));
      break;
    }
    default:
      return;
  }
  if (ticket !== sequence || skipping) return;
  updateWorld();
  layoutLabels();
  redraw();
}

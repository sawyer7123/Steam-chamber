// Made by assemble.py from ../app/war.js: turns drawn buildings into fast meshes.
import { rand } from './arch.js';
import { LIT } from './look.js';
import { THREE, Builder, camera, scene, uni, world } from './map.js';
const U = uni;
const geom = (attrs) => { const g = new THREE.BufferGeometry(); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; };
const SOLID = { transparent: true, blending: THREE.NoBlending, forceSinglePass: true, side: THREE.DoubleSide };
const FLAT = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true };
const HAZE = 'uniform float night; uniform vec3 amb,sunC,sun; ' + LIT;
function pen() { // the paper a building is drawn on: solid parts, flat ground, shadow, rocking parts, smoke
  const sun = uni.sun.value, sy = Math.max(0.05, sun.y);
  const kx = -sun.x / sy, kz = -sun.z / sy, sh = [];
  const shadowLimit = 23 / Math.max(1, Math.hypot(kx, kz));
  let y = 0.085;
  return { solid: new Builder(), pad: new Builder(), sh, moves: [], puffs: [], shadow(P, h) { if (!(h > 0) || P.length < 3) return; h = Math.min(h, 24, shadowLimit); y = Math.max(0.055, y - 0.0004); const S = [...P, ...P.map(([x, z]) => [x + kx * h, z + kz * h])].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (Q) => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }, L = [...half(S), ...half(S.reverse())]; for (let i = 1; i < L.length - 1; i++) for (const k of [0, i, i + 1]) sh.push(L[k][0], y, L[k][1]); } };
}
const flatten = (B) => ({ p: new Float32Array(B.p), n: new Int8Array(B.n.map((v) => v * 127)), c: new Uint8Array(B.c), a: new Float32Array(B.a) });
function seal(out, h) { // moving parts carry their own pivot
  const M = new Builder(), piv = [], ax = []; for (const m of out.moves) { for (const k of ['p', 'n', 'c', 'a']) for (const v of m.B[k]) M[k].push(v); for (let i = 0; i < m.B.p.length / 3; i++) { piv.push(...m.at); ax.push(...m.ax, (m.at[0] * 0.37) % 6.28); } }
  return { solid: flatten(out.solid), pad: flatten(out.pad), sh: new Float32Array(out.sh), move: { ...flatten(M), piv: new Float32Array(piv), ax: new Float32Array(ax) }, puffs: out.puffs, h };
}
const glue = (L, T) => { const o = new T(L.reduce((a, q) => a + q.length, 0)); let i = 0; for (const q of L) { o.set(q, i); i += q.length; } return o; };
let padMat, moveMat, shadeMat, puffMat;
function mats() {
  if (padMat) return; padMat = Object.assign(world.bMat.clone(), { uniforms: uni, depthWrite: false, depthTest: false }); shadeMat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float night; void main(){ gl_FragColor=vec4(.05,.07,.11,mix(.42,.36,night)); }', transparent: true, depthTest: true, depthWrite: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, forceSinglePass: true });
  moveMat = Object.assign(world.bMat.clone(), { uniforms: uni }); moveMat.vertexShader = `uniform float time; attribute vec3 piv,ax; vec3 rock(){ float a=sin(time*1.5+ax.z)*.30; vec3 p=position-piv; float u=dot(p.xz,ax.xy); p.xz+=ax.xy*(u*(cos(a)-1.)-p.y*sin(a)); p.y=u*sin(a)+p.y*cos(a); return p+piv; }\n${world.bMat.vertexShader.replace('vP=position', 'vP=rock()').replace('vec4(position,1.)', 'vec4(rock(),1.)')}`;
  puffMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 base; attribute vec3 aux; uniform float time; varying vec2 q; varying float t,f,sd; void main(){ f=base.w; sd=aux.y; float s=aux.z; t=fract(aux.x+time*(f>1.5?1.7:f>.5?.9:.10)); vec3 o; float r; if(f>1.5){ o=vec3(0.); r=(3.+2.*sin(time*23.+sd*40.))*s; } else if(f>.5){ o=vec3(sin(time*5.+sd*6.)*.5+t*2.,t*7.,0.)*s; r=2.9*(1.-t*.75)*s; } else { o=vec3(t*26.+(sd-.5)*4.,t*34.,-t*12.)*s; r=(2.4+t*11.)*s; } vec4 v=viewMatrix*vec4(base.xyz+o,1.); q=position.xy*2.; v.xy+=position.xy*r*2.; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float night; varying vec2 q; varying float t,f,sd; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ float r=length(q); if(r>1.) discard; if(f>1.5){ float a=pow(1.-r,2.5)*(.35+.65*step(.45,h(vec2(floor(t*9.),sd)))); gl_FragColor=vec4(vec3(.45,.85,1.)*a,a*.2); return; } if(f>.5){ float a=pow(1.-r,1.4)*(1.-t*.6); vec3 c=mix(vec3(1.,.9,.5),vec3(1.,.32,.06),clamp(t*1.4+r*.5,0.,1.)); gl_FragColor=vec4(c*a*1.35,a*.3); return; } float k=n(q*1.8+sd*9.)*.65+n(q*4.+sd*4.)*.35, a=smoothstep(1.,.1,r+(k-.5)*.75)*smoothstep(0.,.08,t)*pow(1.-t,1.3)*.55; vec3 c=mix(vec3(.62,.64,.66),vec3(.90,.91,.92),k)*mix(1.,.34,night); gl_FragColor=vec4(c*a,a); }' });
}
const cells = new Set(), CELL_M = 420;
function carve(g, e, mat, order) {
  const P = e.attributes.position.array, n = P.length / 9, box = new Map(), size = new Float32Array(n);
  for (let t = 0; t < n; t++) { const o = t * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8]; size[t] = Math.sqrt(Math.max((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, (cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2, (ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2)); const k = `${Math.floor((ax + bx + cx) / 3 / CELL_M)}_${Math.floor((az + bz + cz) / 3 / CELL_M)}`; let q = box.get(k); if (!q) box.set(k, q = []); q.push(t); }
  for (const T of box.values()) {
    T.sort((a, b) => size[b] - size[a]); const q = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(e.attributes)) { const w = a.itemSize * 3, src = a.array, out = new src.constructor(T.length * w); T.forEach((t, i) => { for (let j = 0; j < w; j++) out[i * w + j] = src[t * w + j]; }); q.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); }
    q.computeBoundingSphere(); const m = new THREE.Mesh(q, mat); m.renderOrder = order; m.matrixAutoUpdate = false; m.userData.size = Float32Array.from(T, (t) => size[t]); g.add(m); cells.add(m);
  }
  e.dispose();
}
function trim() { // how much of each square is worth drawing from here
  const k = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, world.size.h), E = camera.position;
  for (const m of cells) { if (!m.parent) { cells.delete(m); continue; } const b = m.geometry.boundingSphere, d = Math.max(60, b.center.distanceTo(E) - b.radius), min = d * k * 1.6, S = m.userData.size; let lo = 0, hi = S.length; while (lo < hi) { const j = (lo + hi) >> 1; if (S[j] >= min) lo = j + 1; else hi = j; } m.geometry.setDrawRange(0, lo * 3); }
}
function join(g, L, whole = false) { // a list of baked buildings becomes one set of meshes
  mats(); const put = (parts, mat, order, extra) => { if (!parts.some((q) => q.p.length)) return; const e = new THREE.BufferGeometry(), at = (k, T, n, norm) => new THREE.BufferAttribute(glue(parts.map((q) => q[k]), T), n, norm); e.setAttribute('position', at('p', Float32Array, 3)); e.setAttribute('normal', at('n', Int8Array, 3, true)); e.setAttribute('color', at('c', Uint8Array, 3, true)); e.setAttribute('aux', at('a', Float32Array, 4)); if (extra) { e.setAttribute('piv', at('piv', Float32Array, 3)); e.setAttribute('ax', at('ax', Float32Array, 3)); } if (!whole && !extra) { carve(g, e, mat, order); return; } const m = new THREE.Mesh(e, mat); m.renderOrder = order; m.frustumCulled = false; g.add(m); };
  put(L.map((b) => b.pad), padMat, 8); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(glue(L.map((b) => b.sh), Float32Array), 3)); const m = new THREE.Mesh(s, shadeMat); m.renderOrder = 9; m.frustumCulled = false; g.add(m); put(L.map((b) => b.solid), world.bMat, 10); put(L.map((b) => b.move), moveMat, 10, 1);
  const base = [], aux = []; for (const b of L) for (const [x, y, z, k, size] of b.puffs) { const n = k === 0 ? 8 : k === 1 ? 5 : 1; for (let i = 0; i < n; i++) { base.push(x, y, z, k); aux.push(i / n, rand(x + i, z), size); } } if (base.length) { const e = new THREE.Mesh(instanced(geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] }), { base: [base, 4], aux: [aux, 3] }), puffMat); e.renderOrder = 13; e.frustumCulled = false; g.add(e); }
}
const boxes = () => { const o = { p: [], n: [], a: [] }; o.box = (x0, x1, y0, y1, z0, z1, part, sw = 0) => { const c = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; for (const [n, q] of [[[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]]) for (const k of [0, 1, 2, 0, 2, 3]) { o.p.push(...c(...q[k])); o.n.push(...n); o.a.push(part, sw); } }; return o; };
const instanced = (base, attrs) => { const g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = Object.values(attrs)[0][0].length / Object.values(attrs)[0][1]; return g; };
const unitFrag = `${HAZE} varying vec3 n,c; void main(){ float l=max(dot(normalize(n),sun),0.); vec3 L=amb*1.12+sunC*l*1.35+vec3(.10)+vec3(1.,.8,.5)*night*.35; gl_FragColor=vec4(c*L,1.); }`;
export { U, geom, SOLID, FLAT, HAZE, pen, seal, mats, trim, join, boxes, instanced, unitFrag };
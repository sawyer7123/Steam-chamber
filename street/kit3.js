// Hangs what the works have drawn (works.js, pen.js) on the map, and the small shapes people and vehicles are made of.
import { least } from './pen.js';
import { gone, solidGeo, sphere } from './mesh.js';
import { LIT } from './look.js';
import { THREE, camera, scene, uni, world } from './map.js';
const U = uni;
const geom = (attrs) => { const g = new THREE.BufferGeometry(); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; };
const SOLID = { transparent: true, blending: THREE.NoBlending, forceSinglePass: true, side: THREE.DoubleSide };
const FLAT = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true };
const HAZE = 'uniform float night; uniform vec3 amb,sunC,sun; ' + LIT;
let padMat, moveMat, shadeMat, puffMat;
function mats() {
  if (padMat) return; padMat = Object.assign(world.bMat.clone(), { uniforms: uni, depthWrite: false, depthTest: false }); shadeMat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float night; void main(){ gl_FragColor=vec4(.05,.07,.11,mix(.42,.36,night)); }', transparent: true, depthTest: true, depthWrite: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, forceSinglePass: true });
  moveMat = Object.assign(world.bMat.clone(), { uniforms: uni }); moveMat.vertexShader = `uniform float time; attribute vec3 piv,ax; vec3 rock(){ float a=sin(time*1.5+ax.z)*.30; vec3 p=position-piv; float u=dot(p.xz,ax.xy); p.xz+=ax.xy*(u*(cos(a)-1.)-p.y*sin(a)); p.y=u*sin(a)+p.y*cos(a); return p+piv; }\n${world.bMat.vertexShader.replace('vP=position', 'vP=rock()').replace('vec4(position,1.)', 'vec4(rock(),1.)')}`;
  puffMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 base; attribute vec3 aux; uniform float time; varying vec2 q; varying float t,f,sd; void main(){ f=base.w; sd=aux.y; float s=aux.z; t=fract(aux.x+time*(f>1.5?1.7:f>.5?.9:.10)); vec3 o; float r; if(f>1.5){ o=vec3(0.); r=(3.+2.*sin(time*23.+sd*40.))*s; } else if(f>.5){ o=vec3(sin(time*5.+sd*6.)*.5+t*2.,t*7.,0.)*s; r=2.9*(1.-t*.75)*s; } else { o=vec3(t*26.+(sd-.5)*4.,t*34.,-t*12.)*s; r=(2.4+t*11.)*s; } vec4 v=viewMatrix*vec4(base.xyz+o,1.); q=position.xy*2.; v.xy+=position.xy*r*2.; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float night; varying vec2 q; varying float t,f,sd; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ float r=length(q); if(r>1.) discard; if(f>1.5){ float a=pow(1.-r,2.5)*(.35+.65*step(.45,h(vec2(floor(t*9.),sd)))); gl_FragColor=vec4(vec3(.45,.85,1.)*a,a*.2); return; } if(f>.5){ float a=pow(1.-r,1.4)*(1.-t*.6); vec3 c=mix(vec3(1.,.9,.5),vec3(1.,.32,.06),clamp(t*1.4+r*.5,0.,1.)); gl_FragColor=vec4(c*a*1.35,a*.3); return; } float k=n(q*1.8+sd*9.)*.65+n(q*4.+sd*4.)*.35, a=smoothstep(1.,.1,r+(k-.5)*.75)*smoothstep(0.,.08,t)*pow(1.-t,1.3)*.55; vec3 c=mix(vec3(.62,.64,.66),vec3(.90,.91,.92),k)*mix(1.,.34,night); gl_FragColor=vec4(c*a,a); }' });
}
const cells = new Set();
function trim() { // how much of each piece of a base is worth drawing from here: its triangles come biggest first
  const k = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, world.size.h), E = camera.position;
  for (const m of cells) { if (!m.parent) { cells.delete(m); continue; } const b = m.geometry.boundingSphere, d = Math.max(60, b.center.distanceTo(E) - b.radius); m.geometry.setDrawRange(0, m.userData.rungs[least(d * k * 1.6)] * 3); }
}
function hang(o) { // a few buildings that stand together (pen.js, weld) become one set of meshes
  mats(); const g = new THREE.Group(), add = (e, mat, order, s) => { const m = new THREE.Mesh(e, mat); m.renderOrder = order; m.matrixAutoUpdate = false; if (s) e.boundingSphere = s; g.add(m); return m; }, all = sphere(o.s, 45);
  for (const [q, mat, order] of [[o.pad, padMat, 8], [o.solid, world.bMat, 10]]) if (q.n) { const m = add(solidGeo(q), mat, order); m.userData.rungs = q.rungs; cells.add(m); }
  if (o.sh.length) { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(o.sh, 3).onUpload(gone)); add(s, shadeMat, 9, all); }
  if (o.move) { const e = solidGeo(o.move); e.setAttribute('piv', new THREE.BufferAttribute(o.move.piv, 3).onUpload(gone)); e.setAttribute('ax', new THREE.BufferAttribute(o.move.ax, 3).onUpload(gone)); add(e, moveMat, 10, all); }
  if (o.puffs) add(instanced(geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] }), { base: [o.puffs.base, 4], aux: [o.puffs.aux, 3] }), puffMat, 13, sphere(o.s, 90));
  return g;
}
const boxes = () => { const o = { p: [], n: [], a: [] }; o.box = (x0, x1, y0, y1, z0, z1, part, sw = 0) => { const c = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; for (const [n, q] of [[[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]]) for (const k of [0, 1, 2, 0, 2, 3]) { o.p.push(...c(...q[k])); o.n.push(...n); o.a.push(part, sw); } }; return o; };
const instanced = (base, attrs) => { const g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = Object.values(attrs)[0][0].length / Object.values(attrs)[0][1]; return g; };
const unitFrag = `${HAZE} varying vec3 n,c; void main(){ float l=max(dot(normalize(n),sun),0.); vec3 L=amb*1.12+sunC*l*1.35+vec3(.10)+vec3(1.,.8,.5)*night*.35; gl_FragColor=vec4(c*L,1.); }`;
export { U, geom, SOLID, FLAT, HAZE, mats, trim, hang, solidGeo, sphere, gone, boxes, instanced, unitFrag };
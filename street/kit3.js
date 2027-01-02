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
// ---------- a base in a fight is one piece for the graphics card, and still every building shakes, burns and falls by itself: what is happening to each of them
// stands in a small table that the shader looks up. Nothing is drawn again and nothing is sent, so the fight never has to wait for it ----------
const HN = 128, hitA = new Float32Array(HN * 8), hitTex = new THREE.DataTexture(hitA, HN, 2, THREE.RGBAFormat, THREE.FloatType), beat = { value: 0 };
hitTex.needsUpdate = true;
const hits = {
  h: new Float32Array(HN), // how tall each of them is
  clear() { for (let i = 0; i < HN * 4; i += 4) { hitA[i + 2] = hitA[i + 3] = 0; hitA.fill(0, i + HN * 4, i + HN * 4 + 3); } hitTex.needsUpdate = true; }, // where they stand and how tall they are stays
  at(n, x, y, h) { const i = n * 4; hitA[i] = x; hitA[i + 1] = -y; hitA[i + HN * 4 + 3] = hits.h[n] = h; hitTex.needsUpdate = true; },
  // shake, burnt and fallen from 0 to 1, and which way it leans as it goes
  set(n, shake, burnt, fallen, lx = 0, ly = 0) { const i = n * 4, j = i + HN * 4; if (Math.abs(hitA[i + 2] - shake) + Math.abs(hitA[j] - burnt) + Math.abs(hitA[i + 3] - fallen) < 0.004) return; hitA[i + 2] = shake; hitA[i + 3] = fallen; hitA[j] = burnt; hitA[j + 1] = lx; hitA[j + 2] = -ly; hitTex.needsUpdate = true; },
};
// wn: the number of a building, or minus that and one less for the rubble that waits under it
const KNOCK = `attribute float wn; uniform highp sampler2D hits; uniform float beat; varying vec3 vQ; varying vec2 vB; void row(out vec4 a,out vec4 b){ int i=int(abs(wn)+.5)-(wn<-.5?1:0); a=texelFetch(hits,ivec2(i,0),0); b=texelFetch(hits,ivec2(i,1),0); }
  vec3 knock(vec3 p){ vec4 a,b; row(a,b); float f=a.w; vB=vec2(0.); if(wn<-.5){ float u=smoothstep(.35,.9,f); if(u<.01) return vec3(a.x,-9.,a.y); p.y*=u; return p; }
  vB=vec2(b.x,f); if(f>.999) return vec3(a.x,-9.,a.y); float y=max(p.y,0.),s=a.z,sd=wn*1.7; p.xz+=vec2(sin(beat*67.+sd),cos(beat*59.+sd*2.))*s*(.05+y*.05); p.y*=1.-s*.05*(1.+sin(beat*43.+sd));
  if(f>0.){ float e=f*f*(1.5-.5*f); p.xz+=b.yz*y*e*.5+vec2(sin(p.y*3.1+p.x),cos(p.y*2.7+p.z))*min(f*3.,1.)*.5*min(y,1.); p.y-=e*(b.w+2.5); } return p; }
  vec3 lie(vec3 p){ vec4 a,b; row(a,b); float k=wn<-.5?smoothstep(.35,.9,a.w):1.-a.w; return vec3(mix(a.xy,p.xz,k),p.y).xzy; }\n`;
let wars = null, loud = null; // loud: what somebody built keeps its full colours, the town's own houses are a shade calmer (calm in map.js), so you see at once which is which
function warm() { // the surfaces of a base in a fight
  if (wars) return wars; mats(); const B = world.bMat, u = { ...uni, hits: { value: hitTex }, beat }, make = (m, o) => Object.assign(m.clone(), { uniforms: u, ...o });
  // burnt: soot eats its way in from the edges, the windows go dark and the rim of every hole still glows
  const SOOT = 'if(vB.x>.02){ float hu=vB.x,m=n(vec2(vQ.x+vQ.z*.6,vQ.y*1.5+vQ.z*.4)*.34)*.62+n(vec2(vQ.z-vQ.y,vQ.x+vQ.y)*.95)*.38,ed=.80-hu*.46,b=smoothstep(ed-.10,ed+.10,m),hot=n(vec2(vQ.x-vQ.z,vQ.y+vQ.z)*.16+beat*.12); c=mix(c*(1.-.22*hu),vec3(.085,.072,.064)*(.6+.8*m),b*.9); glow*=1.-max(b,step(.3,hu)); glow+=vec3(1.,.34,.06)*(1.-smoothstep(0.,.04,abs(m-ed-.03)))*smoothstep(.2,.6,hu)*smoothstep(.5,.72,hot)*(.7+.3*sin(beat*6.+m*50.)); } ';
  const frag = (f) => `varying vec3 vQ; varying vec2 vB; uniform float beat;\n${f.replace('void main(){ vec3 N=', 'void main(){ if(vB.y>0.&&vP.y<-.02) discard; vec3 N=').replace('c*=Lt*foot;', `${SOOT}c*=Lt*foot;`)}`, vert = (v, from) => KNOCK + v.replace(`vP=${from};`, `vQ=position; vP=knock(${from});`);
  u.calm = { value: 0 }; wars = { solid: make(B, { vertexShader: vert(B.vertexShader, 'position'), fragmentShader: frag(B.fragmentShader) }), move: make(moveMat, { vertexShader: vert(moveMat.vertexShader, 'rock()'), fragmentShader: frag(B.fragmentShader) }),
    shade: make(shadeMat, { vertexShader: KNOCK + shadeMat.vertexShader.replace('vec4(position,1.)', 'vec4(lie(position),1.)') }), puff: make(puffMat, { vertexShader: KNOCK + puffMat.vertexShader.replace('q=position.xy*2.;', 'q=position.xy*2.; { vec4 a,b; row(a,b); r*=wn<-.5?step(.6,a.w):1.-step(.05,a.w); }') }) };
  wars.pad = make(padMat, { vertexShader: wars.solid.vertexShader, fragmentShader: wars.solid.fragmentShader }); return wars;
}
const cells = new Set();
function trim() { // how much of each piece of a base is worth drawing from here: its triangles come biggest first
  const k = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, world.size.h), E = camera.position;
  for (const m of cells) { if (!m.parent) { cells.delete(m); continue; } const b = m.geometry.boundingSphere, d = Math.max(60, b.center.distanceTo(E) - b.radius); m.geometry.setDrawRange(0, m.userData.rungs[least(d * k * 1.6)] * 3); }
}
function hang(o, war) { // a few buildings that stand together (pen.js, weld) become one set of meshes. war: 'up' for a base in a fight, 'down' for the rubble under it
  mats(); const S = war ? warm() : { solid: (loud ||= Object.assign(world.bMat.clone(), { uniforms: { ...uni, calm: { value: 0 } } })), shade: shadeMat, move: moveMat, puff: puffMat }, g = new THREE.Group(), add = (e, mat, order, s) => { const m = new THREE.Mesh(e, mat); m.renderOrder = order; m.matrixAutoUpdate = false; if (s) e.boundingSphere = s; g.add(m); return m; }, all = sphere(o.s, 45);
  for (const [q, mat, order] of [[o.pad, war === 'down' ? S.pad : padMat, 8], [o.solid, S.solid, 10]]) if (q.n) { const m = add(solidGeo(q), mat, order); m.userData.rungs = q.rungs; cells.add(m); }
  if (o.sh.length) { const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(o.sh, 3).onUpload(gone)); if (war) s.setAttribute('wn', new THREE.BufferAttribute(o.shw, 1).onUpload(gone)); add(s, S.shade, 9, all); }
  if (o.move) { const e = solidGeo(o.move); e.setAttribute('piv', new THREE.BufferAttribute(o.move.piv, 3).onUpload(gone)); e.setAttribute('ax', new THREE.BufferAttribute(o.move.ax, 3).onUpload(gone)); add(e, S.move, 10, all); }
  if (o.puffs) add(instanced(geom({ position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3] }), { base: [o.puffs.base, 4], aux: [o.puffs.aux, 3], ...(war ? { wn: [o.puffs.w, 1] } : {}) }), S.puff, 13, sphere(o.s, 90));
  return g;
}
const boxes = () => { const o = { p: [], n: [], a: [] }; o.box = (x0, x1, y0, y1, z0, z1, part, sw = 0) => { const c = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; for (const [n, q] of [[[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]]) for (const k of [0, 1, 2, 0, 2, 3]) { o.p.push(...c(...q[k])); o.n.push(...n); o.a.push(part, sw); } }; return o; };
const instanced = (base, attrs) => { const g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = Object.values(attrs)[0][0].length / Object.values(attrs)[0][1]; return g; };
const unitFrag = `${HAZE} varying vec3 n,c; void main(){ float l=max(dot(normalize(n),sun),0.); vec3 L=amb*1.12+sunC*l*1.35+vec3(.10)+vec3(1.,.8,.5)*night*.35; gl_FragColor=vec4(c*L,1.); }`;
export { beat, hits, warm, U, geom, SOLID, FLAT, HAZE, mats, trim, hang, solidGeo, sphere, gone, boxes, instanced, unitFrag };
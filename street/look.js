// The steel fortress look: one light picture of the streets around you. Street lamps, floodlights, porch light and camp fires are painted
// into it once, and the ground, houses, trees, cars and base all read their light from it, so everything sits in the same light.
import * as THREE from './three.module.min.js';
import { data, TOWN } from './towns.js';
const PX = 1024, MAX = TOWN.city ? 4000 : 1400;
// The light version: same colours and lamps, without the fine grain, cracks and streaks. A device that can't keep up switches itself over and remembers it for a week.
// ?look=light or ?look=full in the address picks one by hand.
const LK = 'pcw-light', asked = new URLSearchParams(location.search).get('look'), told = () => { try { return Date.now() - (+localStorage.getItem(LK) || 0) < 6048e5; } catch { return false; } };
export const lite = { value: asked === 'light' || (asked !== 'full' && told()) ? 1 : 0 };
export function goLight(scene) {
  if (asked === 'full') return; lite.value = 1; try { localStorage.setItem(LK, Date.now()); } catch { /* private window: it works it out again next time */ }
  const done = new Set(); scene.traverse((o) => { const m = o.material; if (!m || !m.fragmentShader || done.has(m)) return; done.add(m); const f = m.fragmentShader.replace('#define LITE 0', '#define LITE 1'); if (f !== m.fragmentShader) { m.fragmentShader = f; m.needsUpdate = true; } });
}
export const LIT = `
#define LITE ${lite.value}
uniform sampler2D lm, rd; uniform vec4 lmR; uniform float wet;
  vec3 lmAt(vec2 p){ if(night<.01) return vec3(0.); vec2 q=(p-lmR.xy)*lmR.z, e=smoothstep(vec2(0.),vec2(.05),q)*(1.-smoothstep(vec2(.95),vec2(1.),q)); return texture2D(lm,q).rgb*2.4*e.x*e.y*lmR.w; }
  vec4 lmRaw(vec2 p){ return texture2D(lm,(p-lmR.xy)*lmR.z); }
  vec3 rdAt(vec2 p, out vec2 o){ vec2 q=(p-lmR.xy)*lmR.z, e=step(vec2(.002),q)*step(q,vec2(.998)); vec4 t=texture2D(rd,q); float k=e.x*e.y*step(.5,lmR.w); o=t.ba*k; return vec3(t.rg*16.-10.,k); }`; // rdAt: metres inside the road edge, metres inside a driveway, 1 where known. o: near a big building (keep its paving), near a house (that is lawn)
function grain() { const N = 256, d = new Uint8Array(N * N), t = (x) => x - Math.floor(x); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[y * N + x] = t(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) * 255; const q = new THREE.DataTexture(d, N, N, THREE.RedFormat); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q; }
export const lookUni = () => ({ lm: { value: null }, rd: { value: null }, nz: { value: grain() }, lmR: { value: new THREE.Vector4(0, 0, 1 / 512, 0) }, wet: { value: 0 } });
export function createLook({ uni, cam, renderer, scene, solid, SOLID, bMat, chunks, hidden }) {
  const rt = new THREE.WebGLRenderTarget(PX, PX, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); uni.lm.value = rt.texture;
  const rr = new THREE.WebGLRenderTarget(PX, PX, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); uni.rd.value = rr.texture;
  const S = new THREE.Scene(), C = new THREE.Camera(), at = new Float32Array(MAX * 4), col = new Float32Array(MAX * 3), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.InstancedBufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { lmR: uni.lmR }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute vec4 at; attribute vec3 col; uniform vec4 lmR; varying vec2 q; varying vec3 c; varying float k; void main(){ q=position.xy; c=col; k=at.w; vec2 p=(at.xy+q*at.z-lmR.xy)*lmR.z; gl_Position=vec4(p*2.-1.,0.,1.); }',
    fragmentShader: 'varying vec2 q; varying vec3 c; varying float k; void main(){ float r=length(q); float f=max(0.,1.-r); gl_FragColor=vec4(c*(f*f*(.60+.40*k)+k*exp(-r*r*22.)*.45)/2.4,0.); }' })); m.frustumCulled = false; S.add(m);
  // a wet road draws every lamp out into a long streak toward you. The camera always looks north, so the streak is painted here once, on the south side of the lamp, and costs the road a single lookup
  const SMAX = 1400, sa = new Float32Array(SMAX * 4), sg = new THREE.InstancedBufferGeometry(); sg.index = q.index; sg.setAttribute('position', q.attributes.position); sg.setAttribute('at', new THREE.InstancedBufferAttribute(sa, 4).setUsage(THREE.DynamicDrawUsage));
  { const sm = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: { lmR: uni.lmR }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute vec4 at; uniform vec4 lmR; varying vec2 q; varying float k; void main(){ q=position.xy; k=at.w; vec2 p=(at.xy+vec2(q.x*at.z,8.5+q.y*11.)-lmR.xy)*lmR.z; gl_Position=vec4(p*2.-1.,0.,1.); }',
    fragmentShader: 'varying vec2 q; varying float k; void main(){ float y=q.y; gl_FragColor=vec4(0.,0.,0.,k*(exp(-q.x*q.x*9.)*.75+exp(-q.x*q.x*2.6)*(1.-abs(q.x))*.25)*smoothstep(-1.,-.62,y)*(1.-smoothstep(-.35,1.,y))); }' })); sm.frustumCulled = false; S.add(sm); }
  // roads, curbs and driveways: how far each spot is from the edge, so they stay sharp however close you look
  const S2 = new THREE.Scene(), RM = new THREE.ShaderMaterial({ uniforms: { lmR: uni.lmR }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'attribute vec4 ab; attribute vec2 wk; uniform vec4 lmR; varying vec2 p; varying vec4 s; varying vec2 w; void main(){ s=ab; w=wk; vec2 d=ab.zw-ab.xy; float l=max(length(d),.01); d/=l; float e=wk.x+9.; p=mix(ab.xy,ab.zw,position.x*.5+.5)+d*position.x*e+vec2(-d.y,d.x)*position.y*e; gl_Position=vec4((p-lmR.xy)*lmR.z*2.-1.,0.,1.); }',
    fragmentShader: 'varying vec2 p; varying vec4 s; varying vec2 w; void main(){ vec2 d=s.zw-s.xy,a=p-s.xy; float t=dot(a,d)/max(dot(d,d),.01); float q; if(w.y<.5||w.y>1.5) q=w.x-length(a-d*clamp(t,0.,1.)); else { float l=length(d); float x=abs(dot(a,vec2(-d.y,d.x)/l)), y=max(-t,t-1.)*l; q=-max(x-w.x,y); } if(w.y>2.5){ gl_FragColor=vec4(0.,0.,0.,clamp(q*.15,0.,1.)); return; } if(w.y>1.5){ gl_FragColor=vec4(0.,0.,clamp(q*.12,0.,1.),0.); return; } if(w.y>.2&&w.y<.5&&q<0.) q-=4.4; float v=clamp((q+10.)/16.,0.,1.); gl_FragColor=w.y<.5?vec4(v,0.,0.,0.):vec4(0.,v,0.,0.); }' });
  const RMAX = 4000, ab = new Float32Array(RMAX * 4), wk = new Float32Array(RMAX * 2), rg = new THREE.InstancedBufferGeometry(); rg.index = q.index; rg.setAttribute('position', q.attributes.position); rg.setAttribute('ab', new THREE.InstancedBufferAttribute(ab, 4).setUsage(THREE.DynamicDrawUsage)); rg.setAttribute('wk', new THREE.InstancedBufferAttribute(wk, 2).setUsage(THREE.DynamicDrawUsage)); { const m2 = new THREE.Mesh(rg, RM); m2.frustumCulled = false; S2.add(m2); }
  // in roads.json: [from, to, class, points between, half the real width in 0.1 m, 1 = a highway], the last two only in the newer towns
  let roads = []; const HALF = { 1: 4, 2: 5.5, 3: 5.5, 4: 8, 5: 11 };
  data('roads').then((d) => { const N = d.n; for (const [a, b, c, mid, hw, open] of d.e) { const L = [N[a * 2], N[a * 2 + 1], ...mid, N[b * 2], N[b * 2 + 1]].map((v, i) => (i % 2 ? -v : v) / 5); for (let i = 0; i + 3 < L.length; i += 2) roads.push([L[i], L[i + 1], L[i + 2], L[i + 3], hw ? hw / 10 : HALF[c] || 5, c, open]); } stale = true; });
  function streets(homes, lots) {
    let n = 0; const put = (a, b, c, d, w, k) => { if (n >= RMAX) return; ab.set([a, b, c, d], n * 4); wk.set([w, k], n * 2); n++; }, L = roads.filter((s) => near((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, Math.hypot(s[0] - s[2], s[1] - s[3]) / 2 + 12)); for (const s of L) put(s[0], s[1], s[2], s[3], s[4], s[6] ? 0.3 : 0); // a highway has no kerb and no sidewalk
    if (!TOWN.city) for (const [x, z, r] of homes) { let m = 1e9, o = null; for (const s of L) { if (s[5] > 3) continue; const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))), X = s[0] + dx * t, Z = s[1] + dz * t, e = Math.hypot(X - x, Z - z) - s[4]; if (e < m) { m = e; o = [X, Z]; } } if (!o || m > 34 || m < 2) continue; const l = Math.hypot(o[0] - x, o[1] - z), ux = (o[0] - x) / l, uz = (o[1] - z) / l, sd = (Math.sin(x * 3.1 + z * 1.7) > 0 ? 1 : -1) * r * 0.42; put(x - uz * sd, z + ux * sd, o[0] - uz * sd, o[1] + ux * sd, 1.7, 1); }
    if (!TOWN.city) { // a city paints its real driveways, yards and paving (paint.js), nothing to guess
      for (const [x, z, r] of lots) put(x, z, x + 0.02, z, r + 34, 2);
      for (const [x, z, r] of homes) put(x, z, x + 0.02, z, r + 18, 3);
    }
    rg.instanceCount = n; rg.attributes.ab.needsUpdate = rg.attributes.wk.needsUpdate = true;
  }
  let lamps = [], base = [], size = 0, cx = 1e9, cz = 1e9, stale = true, posts = null, halo = null;
  const near = (x, z, r) => Math.abs(x - cx) < size / 2 + r && Math.abs(z - cz) < size / 2 + r;
  function paint() { // about a millisecond, and only when you have moved a good way or something was built
    const homes = [], lots = [], thin = Math.max(1.9, (size / PX) * 2.2); let n = 0, ns = 0; const put = (x, z, r, R, G, B, k) => { if (n >= MAX || !near(x, z, r)) return; at.set([x, z, r, k], n * 4); col.set([R, G, B], n * 3); n++; if (k >= 0.9 && ns < SMAX) sa.set([x, z, thin, 1.9 / thin], ns++ * 4); };
    for (const b of base) put(b[0], b[1], b[2], b[3], b[4], b[5], b[6] ?? 0.4);
    for (const l of lamps) put(l.x, l.z, l.k ? 20 : 17, 0.95, l.k ? 0.58 : 0.47, l.k ? 0.27 : 0.15, 1);
    for (const c of chunks.values()) { if (!c.raw || Math.abs(c.x - cx) > size / 2 + 300 || Math.abs(-c.y - cz) > size / 2 + 300) continue; for (const b of c.raw) { if (hidden.has(b)) continue; const P = b[4]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); } const w = Math.hypot(x1 - x0, y1 - y0) / 20; if (w < 4.5) continue; (w < 13 ? homes : lots).push([(x0 + x1) / 20, -(y0 + y1) / 20, w]); put((x0 + x1) / 20, -(y0 + y1) / 20, w + 5, 0.40, 0.25, 0.11, 0); } }
    g.instanceCount = n; sg.instanceCount = ns; g.attributes.at.needsUpdate = g.attributes.col.needsUpdate = sg.attributes.at.needsUpdate = true;
    const T = renderer.getRenderTarget(), k = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(S, C); streets(homes, lots); renderer.setRenderTarget(rr); renderer.clear(); renderer.render(S2, C); renderer.setRenderTarget(T); renderer.setClearColor(k, a);
    poles();
  }
  // ---------- the street lamps themselves, only the ones near you ----------
  function poles() {
    const L = lamps.filter((l) => l.k < 2 && near(l.x, l.z, 0)).slice(0, 400); if (!posts) {
      const p = [], n = [], c = [], box = (x0, x1, y0, y1, z0, z1, k) => { const v = (i, j, h) => [i ? x1 : x0, j ? y1 : y0, h ? z1 : z0]; for (const [N, Q] of [[[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]], [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]]]) for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...v(...Q[i])); n.push(...N); c.push(k); } };
      box(-0.28, 0.28, 0, 0.09, -0.28, 0.28, 0); box(-0.12, 0.12, 0, 0.94, -0.12, 0.12, 0); box(-0.5, 0.5, 0.92, 1, -0.5, 0.5, 1); box(-0.62, 0.62, 1, 1.025, -0.62, 0.62, 0);
      const e = new THREE.InstancedBufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setAttribute('lit', new THREE.Float32BufferAttribute(c, 1));
      e.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3).setUsage(THREE.DynamicDrawUsage));
      posts = solid(new THREE.Mesh(e, new THREE.ShaderMaterial({ uniforms: uni, ...SOLID, side: THREE.DoubleSide, vertexShader: 'attribute vec3 at; attribute float lit; varying float l; varying vec3 n; void main(){ l=lit; n=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position.x+at.x,position.y*at.y,position.z+at.z,1.); }', fragmentShader: 'uniform vec3 amb,sunC,sun; uniform float night; varying float l; varying vec3 n; void main(){ vec3 c=vec3(.25,.27,.29)*(amb+sunC*max(dot(n,sun),0.)*1.3); c=mix(c,mix(vec3(.80,.79,.74),vec3(1.,.80,.46),night),step(.5,l)); gl_FragColor=vec4(c,1.); }' }))); posts.frustumCulled = false;
    }
    const a = posts.geometry.attributes.at; L.forEach((l, i) => a.array.set([l.x, l.h * 0.72, l.z], i * 3)); a.needsUpdate = true; posts.geometry.instanceCount = L.length; glow(L);
  }
  // ---------- soft halo round every lamp head and floodlight ----------
  function glow(L) {
    const P = [], K = []; for (const l of L) { P.push(l.x, l.h * 0.70, l.z); K.push(1, 0.60, 0.24, 9); } for (const b of base) if (b[7]) { P.push(b[0] + (b[8] || 0), b[7], b[1] + (b[9] || 0)); K.push(b[3] / Math.max(b[3], b[4], b[5]), b[4] / Math.max(b[3], b[4], b[5]), b[5] / Math.max(b[3], b[4], b[5]), b[10] || 8); }
    if (halo) { scene.remove(halo); halo.geometry.dispose(); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('c4', new THREE.Float32BufferAttribute(K, 4));
    halo = new THREE.Points(e, (halo && halo.material) || new THREE.ShaderMaterial({ uniforms: { ...uni, px: { value: 1000 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 c4; uniform float px,night; uniform vec3 eye; varying vec3 c; void main(){ c=c4.rgb*night; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_Position.z-=.02*gl_Position.w*0.05; gl_PointSize=clamp(px*c4.w*1.87/distance(position,eye),2.,120.); }',
      fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float g=pow(max(0.,1.-r),2.6)*.62+exp(-r*r*90.)*1.1; gl_FragColor=vec4(c*g+vec3(.6)*exp(-r*r*130.),0.); }' })); halo.renderOrder = 12; halo.frustumCulled = false; scene.add(halo);
  }
  data('lamps').then((d) => { if (d.list) { lamps = d.list; stale = true; return; } const q = d.q || 5, v = new DataView(Uint8Array.from(atob(d.d), (c) => c.charCodeAt(0)).buffer); for (let i = 0; i < v.byteLength; i += 6) { const k = v.getUint8(i + 5); if (k < 2) lamps.push({ x: v.getInt16(i, true) / q, z: -v.getInt16(i + 2, true) / q, h: v.getUint8(i + 4) / 2, k }); } stale = true; });
  return {
    lights(L) { base = L; stale = true; }, stale() { stale = true; }, get count() { return g.instanceCount; },
    step() { const on = cam.d < 1500; uni.lmR.value.w = Math.min(1, Math.max(0, (1500 - cam.d) / 400)); if (halo) { halo.visible = on && uni.night.value > 0.02; halo.material.uniforms.px.value = renderer.domElement.height / 1; } if (posts) posts.visible = cam.d < 1100; if (!on) return;
      const s = cam.d < 520 ? 560 : cam.d < 900 ? 960 : 1700, x = cam.x, z = -cam.y - cam.d * 0.12; if (s === size && !stale && Math.hypot(x - cx, z - cz) < s * 0.09) return; size = s; cx = x; cz = z; uni.lmR.value.set(cx - s / 2, cz - s / 2, 1 / s, uni.lmR.value.w); stale = false; paint(); },
  };
}

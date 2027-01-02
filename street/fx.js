// Life on the map: traffic on the real streets, steam and flares at the plants, lamps at night.
// Three or four draw calls in all. Everything here follows uni.night / uni.snow, so map.js setMood() drives it.
import * as THREE from './three.module.min.js';
import * as ST from './streets.js';
import { id as TOWN } from './towns.js';

const CARS = 36, still = matchMedia('(prefers-reduced-motion: reduce)');
const PAINT = [[232, 232, 230], [226, 227, 228], [196, 199, 202], [150, 154, 158], [86, 90, 95], [58, 62, 68], [50, 54, 60], [128, 34, 32], [44, 70, 112], [110, 90, 66]];

export function createFx({ scene, uni, cam, solid, SOLID, haze, carVert, carFrag, carGeometry, rand }) {
  const add = (m, o) => { m.renderOrder = o; m.frustumCulled = false; scene.add(m); return m; };
  const GLOW = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  let net = null, cars = [], mesh, beams, lamps, plume, stacks = [];

  // ---------- traffic ----------
  // the streets come in part by part (streets.js). A corner at the edge of a part is the same corner in the next one
  const knots = new Map(), W = 256, cell = (x, y) => (Math.floor(x / W) + 2048) * 4096 + Math.floor(y / W) + 2048;
  function readNet(p, here) { // corners and one-way links with right-hand lanes
    if (!here) { if (!net) return; for (const [k, l] of p.fx || []) { const L = net.C.get(k); if (L) { L.splice(L.indexOf(l), 1); if (!L.length) net.C.delete(k); } l.from.out.splice(l.from.out.indexOf(l), 1); for (const c of l.cars) c.l = null; l.gone = true; } p.fx = null; near = null; return; }
    net ||= { C: new Map() }; const N = new Map(), cut = new Map(); p.fx = []; near = null; for (let i = 0; i < p.rim.length; i += 3) cut.set(p.rim[i], `${Math.round(p.rim[i + 1] / 4)}_${Math.round(p.rim[i + 2] / 4)}`);
    const node = (q, x, y) => { let n = N.get(q); if (n) return n; const k = cut.get(q); n = k && knots.get(k); if (!n) { n = { x, y, out: [] }; if (k) knots.set(k, n); } N.set(q, n); return n; };
    const link = (p0, from, to, c) => { const big = c >> 1 > 1, s = [0]; for (let i = 1; i < p0.length; i++) s.push(s[i - 1] + Math.hypot(p0[i][0] - p0[i - 1][0], p0[i][1] - p0[i - 1][1])); const l = { p: p0, s, len: s[s.length - 1], from, to, lane: c & 1 ? (big ? 2 : 0) : big ? 2.6 : 2.0, v: big ? 14 : 9.5, cars: [], back: null }, m = p0[p0.length >> 1], k = cell(m[0], m[1]); from.out.push(l); net.C.has(k) ? net.C.get(k).push(l) : net.C.set(k, [l]); p.fx.push([k, l]); return l; };
    ST.each(p, (a, b, c, w, t, L) => { const P = []; for (let i = 0; i < L.length; i += 2) P.push([L[i] / 5, L[i + 1] / 5]); const A = node(a, ...P[0]), B = node(b, ...P[P.length - 1]), f = link(P, A, B, c); if (!(c & 1)) { const g = link([...P].reverse(), B, A, c); f.back = g; g.back = f; } });
  }
  let near = null, nx = 0, ny = 0, nr = 0; // the links round the spot you look at, kept until you have moved on
  function close(R) {
    if (near && Math.hypot(cam.x - nx, cam.y - ny) < 40 && Math.abs(R - nr) < 40) return near; near = []; nx = cam.x; ny = cam.y; nr = R; let sum = 0;
    for (let x = Math.floor((cam.x - R) / W); x * W < cam.x + R; x++) for (let y = Math.floor((cam.y - R) / W); y * W < cam.y + R; y++) for (const l of net.C.get((x + 2048) * 4096 + y + 2048) || []) { const m = l.p[l.p.length >> 1]; if (Math.hypot(m[0] - cam.x, m[1] - cam.y) < R) { sum += l.len * (l.v > 10 ? 2.6 : 1); near.push(l); } }
    near.sum = sum; return near;
  }
  const at = (l, s, o) => { let i = 1; while (i < l.s.length - 1 && l.s[i] < s) i++; const [ax, ay] = l.p[i - 1], [bx, by] = l.p[i], d = l.s[i] - l.s[i - 1] || 1, t = (s - l.s[i - 1]) / d, ux = (bx - ax) / d, uy = (by - ay) / d; o.x = ax + (bx - ax) * t + uy * l.lane; o.y = ay + (by - ay) * t - ux * l.lane; o.a = Math.atan2(uy, ux); return o; };
  const turn = (a, b) => { const d = b - a; return Math.atan2(Math.sin(d), Math.cos(d)); }, T = {};
  function pickNext(l) { const n = l.to.out.filter((q) => q !== l.back); if (!n.length) return l.back || l.to.out[0] || l; const e = at(l, l.len, {}).a; let w = n.map((q) => (Math.abs(turn(e, at(q, 0, {}).a)) < 0.5 ? 3 : 1) * (q.v > 10 ? 2 : 1)), s = w.reduce((a, b) => a + b, 0) * Math.random(), i = 0; while (i < n.length - 1 && (s -= w[i]) > 0) i++; return n[i]; }
  const reach = () => Math.min(760, 130 + cam.d * 0.75);
  function spawn(c, first) { // put a car on a street near the view, out at the edge unless the view has just jumped
    const R = reach(), near = close(R);
    if (c.l) c.l.cars.splice(c.l.cars.indexOf(c), 1); c.l = null; if (!near.length || (TOWN === 'country' && near.sum < 900 * cars.filter((o) => o.l).length)) return; // a grid road sees one truck, not a line of them
    for (let k = 0; k < 14; k++) {
      let s = near.sum * Math.random(), i = 0; while (i < near.length - 1 && (s -= near[i].len * (near[i].v > 10 ? 2.6 : 1)) > 0) i++;
      const l = near[i], q = Math.random() * l.len; if (l.cars.some((o) => Math.abs(o.s - q) < 14)) continue; at(l, q, T); const d = Math.hypot(T.x - cam.x, T.y - cam.y); if (d > R * 1.1 || (!first && d < R * 0.72 && k < 12)) continue;
      c.l = l; c.s = q; c.v = l.v * 0.8; c.x = T.x; c.y = T.y; c.a = T.a; c.next = pickNext(l); l.cars.push(c); return;
    }
  }
  let cx = 1e9, cy = 1e9, cd = 1;
  function drive(dt) {
    const R = reach(); if (Math.hypot(cam.x - cx, cam.y - cy) > R * 0.9 || cam.d / cd > 1.6 || cam.d / cd < 0.6) { for (const c of cars) if (!c.l || Math.hypot(c.x - cam.x, c.y - cam.y) > R * 1.2) spawn(c, true); cx = cam.x; cy = cam.y; cd = cam.d; }
    cars.forEach((c, i) => {
      if (!c.l) { if (Math.random() < 0.02) spawn(c, false); else return; } if (!c.l) return; if (c.next.gone) c.next = pickNext(c.l);
      let l = c.l, want = l.v * c.pace, left = l.len - c.s; const e = at(l, l.len, T).a, bend = Math.abs(turn(e, at(c.next, 0, T).a));
      if (bend > 0.45 && left < 26) want = Math.min(want, 3.2 + Math.max(0, left - 4) * 0.38); if (l.cars.length > 1 || c.next.cars.length) { let gap = 1e9; for (const o of l.cars) if (o !== c && o.s > c.s) gap = Math.min(gap, o.s - c.s); for (const o of c.next.cars) gap = Math.min(gap, left + o.s); if (gap < 24) want = Math.min(want, Math.max(0, (gap - 8.5) * 0.7)); }
      c.v += Math.max(-7 * dt, Math.min(2.6 * dt, want - c.v)); if (c.v < 0.3 && Math.random() < dt * 0.25) c.v = 2; c.s += c.v * dt;
      if (c.s >= l.len) { c.s -= l.len; l.cars.splice(l.cars.indexOf(c), 1); c.l = l = c.next; c.s = Math.min(c.s, l.len); l.cars.push(c); c.next = pickNext(l); }
      at(l, c.s, T); const k = 1 - Math.exp(-dt * 4.2), ox = c.x, oy = c.y; c.x += (T.x + Math.cos(T.a) * c.v * 0.2 - c.x) * k; c.y += (T.y + Math.sin(T.a) * c.v * 0.2 - c.y) * k; const mv = Math.hypot(c.x - ox, c.y - oy); if (mv > 0.02 * dt * 30) c.a += turn(c.a, Math.atan2(c.y - oy, c.x - ox)) * Math.min(1, k * 2.4);
      if (Math.hypot(c.x - cam.x, c.y - cam.y) > R * 1.25) spawn(c, false);
    });
    write();
  }
  function write() { const a = mesh.geometry.attributes.inst.array; cars.forEach((c, i) => { a[i * 4] = c.l ? c.x : 1e6; a[i * 4 + 1] = -c.y; a[i * 4 + 2] = c.a; a[i * 4 + 3] = c.k; }); mesh.geometry.attributes.inst.needsUpdate = true; }
  function makeCars() {
    const g = new THREE.InstancedBufferGeometry(), b = carGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]);
    const inst = new THREE.InstancedBufferAttribute(new Float32Array(CARS * 4), 4).setUsage(THREE.DynamicDrawUsage), col = new Uint8Array(CARS * 3);
    for (let i = 0; i < CARS; i++) { col.set(PAINT[Math.floor(rand(i, 3) * PAINT.length)], i * 3); cars.push({ l: null, s: 0, v: 0, x: 1e6, y: 0, a: 0, k: rand(i, 9) > 0.5 ? 1 : 0, pace: 0.85 + rand(i, 5) * 0.3 }); }
    g.setAttribute('inst', inst); g.setAttribute('icol', new THREE.InstancedBufferAttribute(col, 3, true));
    mesh = solid(new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: carVert, fragmentShader: carFrag.replace('MOVING', '1.'), uniforms: uni, ...SOLID, side: THREE.DoubleSide }))); mesh.frustumCulled = false;
    // soft shadow by day, headlight pool and tail glow by night, one flat quad per car under it
    const q = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); q.index = p.index; q.setAttribute('position', p.attributes.position); q.setAttribute('inst', inst);
    beams = add(new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: uni, ...GLOW, depthTest: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 inst; uniform float night; varying vec2 q; void main(){ float c=cos(inst.z),s=sin(inst.z); vec2 p=position.xy*vec2(26.,9.); p.x+=6.; q=p; gl_Position=projectionMatrix*viewMatrix*vec4(p.x*c-p.y*s+inst.x,.06,-(p.x*s+p.y*c)+inst.y,1.); }`,
      fragmentShader: `uniform float night; varying vec2 q; void main(){ vec2 b=abs(q)-vec2(1.9,.7); float d=length(max(b,0.))+min(max(b.x,b.y),0.); float sh=(1.-smoothstep(-.2,.75,d))*mix(.55,.3,night);
        float x=q.x-2.2, w=.8+x*.20, cone=step(0.,x)*exp(-x*.16)*exp(-(q.y*q.y)/(w*w))*smoothstep(0.,1.2,x)*smoothstep(17.,11.,x); float t=length((q-vec2(-2.9,0.))*vec2(1.,.8)); float red=exp(-t*t*.9)*step(q.x,-1.9);
        vec3 g=(vec3(1.,.90,.68)*cone*.62+vec3(1.,.10,.05)*red*.55)*night; gl_FragColor=vec4(g,sh); }` })), 9);
  }

  // ---------- lamps: one point each, only drawn as it gets dark ----------
  function makeLamps({ p, k }) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('kind', new THREE.Uint8BufferAttribute(k, 1));
    lamps = add(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...uni, px: { value: 1000 } }, ...GLOW,
      vertexShader: `attribute float kind; uniform float night,px; uniform vec3 eye; varying vec3 c; varying float a; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); float d=distance(position,eye); float s=px*(kind>3.5?1.7:kind>2.5?4.2:3.6)/d; gl_PointSize=clamp(s,kind>3.5?1.6:2.8,40.); a=night*clamp(s/2.6,.45,1.)*(kind>2.5?.95:.85); float r=fract(position.x*.37+position.z*.71);
        c=kind>3.5?(r<.75?vec3(1.,.74,.42):vec3(1.,.88,.66)):kind>2.5?(r<.12?vec3(1.,.22,.14):r<.6?vec3(1.,.86,.62):vec3(.92,.96,1.)):kind>.5?vec3(1.,.92,.78):vec3(1.,.76,.46); }`,
      fragmentShader: `varying vec3 c; varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; float g=exp(-r*r*5.)*.36+.9*(1.-smoothstep(.12,.26,r)); g*=1.-smoothstep(.8,1.,r); gl_FragColor=vec4((c*g+vec3(.5)*(1.-smoothstep(.05,.2,r)))*a,0.); }` })), 12);
  }

  // ---------- steam and flares ----------
  let sites = [];
  function makePlumes() {
    if (plume) { scene.remove(plume); plume.geometry.dispose(); plume = null; } const S = [], pick = [], K = 9; for (let i = 0; i < stacks.length; i += 3) S.push({ x: stacks[i], y: stacks[i + 1], h: stacks[i + 2] }); S.sort((a, b) => b.h - a.h);
    for (const s of S) { if (pick.filter((q) => Math.hypot(q.x - s.x, q.y - s.y) < 90).length || pick.filter((q) => Math.hypot(q.x - s.x, q.y - s.y) < 900).length > 4) continue; pick.push(s); if (pick.length > (ST.parts.size > 1 ? 40 : 13)) break; } if (!pick.length) { sites = []; return; }
    // the tallest stack of each plant is the flare, the others give steam
    pick.forEach((s) => { s.f = !pick.some((q) => q !== s && Math.hypot(q.x - s.x, q.y - s.y) < 1000 && (q.h > s.h || (q.h === s.h && q.x > s.x))) ? 1 : 0; }); sites = pick;
    const base = [], aux = []; for (const s of pick) for (let i = 0; i < (s.f ? 5 : K); i++) { base.push(s.x, s.h, -s.y, s.f); aux.push(i / (s.f ? 5 : K), rand(s.x, i), rand(s.y, i), Math.min(1.5, 0.75 + s.h / 60)); }
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('base', new THREE.InstancedBufferAttribute(new Float32Array(base), 4)); g.setAttribute('aux', new THREE.InstancedBufferAttribute(new Float32Array(aux), 4));
    plume = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, ...GLOW,
      vertexShader: `attribute vec4 base,aux; uniform float time; varying vec2 q; varying float t,f,sd; void main(){ f=base.w; sd=aux.y; t=fract(aux.x+time*(f>.5?.75:.085)); vec3 o; float r;
        if(f>.5){ o=vec3(t*t*2.2+sin(time*7.+aux.y*6.)*.25,t*6.5,-t*1.1); r=(3.4*(1.-t*.75))*aux.w; } else { float w=t*(1.+t*.8); o=vec3(w*30.+(aux.y-.5)*7.*t,t*(26.-t*7.),-w*13.+(aux.z-.5)*7.*t)*aux.w; r=(2.6+t*15.)*aux.w*(.8+aux.y*.5); }
        vec4 v=viewMatrix*vec4(base.xyz+o,1.); q=position.xy*2.; float an=aux.z*6.+t*.8; if(f<.5) q=mat2(cos(an),sin(an),-sin(an),cos(an))*q; v.xy+=position.xy*r*2.; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform vec3 amb,sunC; uniform float night; varying vec2 q; varying float t,f,sd; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); }
        void main(){ float r=length(q); if(r>1.) discard; if(f>.5){ float a=pow(1.-r,1.6)*(1.-t*.55); vec3 c=mix(vec3(1.,.93,.62),vec3(1.,.42,.10),clamp(t*1.3+r*.4,0.,1.)); gl_FragColor=vec4(c*a*1.25,a*.35); return; }
          float k=n(q*1.7+sd*9.)*.65+n(q*3.9+sd*4.)*.35; float a=smoothstep(1.,.25,r+(k-.5)*.75)*smoothstep(0.,.08,t)*pow(1.-t,1.2)*.78; vec3 c=vec3(.97)*(amb*.95+sunC*(.55+.35*k-q.x*.12))+vec3(.55,.34,.16)*night*(1.-t)*.6; gl_FragColor=vec4(min(c,1.)*a,a); }` })), 13);
  }

  makeCars(); ST.on(readNet); ST.onLamps(makeLamps);
  const plumesNear = () => cam.d < 4200 && sites.some((s) => Math.hypot(s.x - cam.x, s.y - cam.y - cam.d * 0.25) < cam.d * 0.95 + 150);
  return {
    plumes(L) { stacks = L; makePlumes(); },
    busy: () => !still.matches && !document.hidden && ((net && cam.d < 1900) || plumesNear()),
    step(ms, hush) { // once before every drawn frame. hush = no other traffic, there is a convoy on the road
      if (mesh) { mesh.visible = !!net && cam.d < 2300 && !hush; beams.visible = mesh.visible; if (net && mesh.visible) drive(still.matches ? 0 : Math.min(0.1, ms / 1000)); }
      if (plume) plume.visible = !still.matches && plumesNear(); if (lamps) { lamps.visible = uni.night.value > 0.02; lamps.material.uniforms.px.value = innerHeight * Math.min(2, devicePixelRatio || 1); }
    },
    cars, get net() { return net; }, get sites() { return sites; },
  };
}

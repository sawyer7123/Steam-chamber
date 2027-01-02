// Postal Code Wars, piece 1: the real map of Lloydminster.
// World units are metres: +x east, +y up, -z north. Origin is City Hall.
import * as THREE from './three.module.min.js';
import { createFx } from './fx.js';
import { createLook, goLight, lite, lookUni, LIT } from './look.js';
import { data as mapData, file, id as HERE, stuck, TOWN } from './towns.js';
import * as SKY from './sky.js';
import { landmarks } from './marks.js';
import { addBuilding, buildDetail, buildMarkers, inside, rand, setPlace } from './arch.js';

const $ = (id) => document.getElementById(id);
// home.js fills these in: tap(px,py) -> true when it handled the tap, card(i) -> true when it filled the card, drawn(now) after every frame, zones = [x0,y0,x1,y1] boxes of the screen that names keep out of
export const hooks = { jolt: 0, hush: 0, tap: null, card: null, drawn: null, ready: null, paused: false, away: false, far: null, only: null, zones: [], grab: null, move: null };
for (const k of ['popstate', 'keydown']) addEventListener(k, (e) => { if (hooks.only && hooks.only(e)) e.stopImmediatePropagation(); }, true); // the globe has the keys and the phone's Back to itself. Here, because a window asks its listeners in the order they came
const CITY = TOWN.city ? import('./city.js') : null; // a city paints its own ground and only keeps the houses near you standing (city.js)
const CHUNK = 512, HALF = TOWN.half, MIN = -HALF, SUN = new THREE.Vector3(-1.40, 1, 0.98).normalize(); // low warm sun in the south-west; x/y and z/y match SUN in scripts/bake.py
const HAZE = new THREE.Color(0xd7dfdf);

// ---------- demo owners (piece 1 only shows how owned land looks) ----------
const OWNERS = [null];
export function setOutfits(L) { OWNERS.length = 1; OWNERS.push(...L); } // [{ name, color }], numbered from 1

const PLACES = [
  { name: 'Downtown', x: -60, y: 420, d: 620 },
  { name: 'City Hall', x: 0, y: -10, d: 420 },
  { name: 'Old town', x: -760, y: 380, d: 480 },
  { name: 'Suburbs', x: -2250, y: -1150, d: 620 },
  { name: 'Bud Miller Park', x: -1950, y: -2000, d: 900 },
  { name: 'Lloyd Mall', x: -430, y: -270, d: 620 },
  { name: 'Costco', x: -2960, y: -2960, d: 760 },
  { name: 'Energy Hub', x: 2130, y: -620, d: 760 },
  { name: 'Refinery', x: -1050, y: 1250, d: 900 },
  { name: 'Upgrader', x: 3780, y: -1550, d: 1500 },
  { name: 'Whole town', x: -500, y: -500, d: 5200 },
];

let pins = [
  ['City Hall', -18, 8], ['Border Markers', 56, -84], ['Costco', -2948, -3000], ['Cenovus Energy Hub', 2205, -566], ['Atrium Centre', -38, 449], ['Lloyd Mall', -410, -235],
  ['Bud Miller Park', -1950, -1980], ['Lakeland College', -1850, -2070], ['Husky refinery', -1000, 1260],
  ['Heavy oil upgrader', 3950, -1470], ['Airport', -3900, 3480], ['Hospital', 1125, -700], ['Golf course', 1500, 1500], ['Servus Sports Centre', -190, -3110],
];

const canvas = $('map');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(dpr);
renderer.setClearColor(HAZE);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the palette is authored in display colours, so nothing is converted
// solid things are drawn nearest first, so hidden walls cost nothing; see-through layers keep back to front
renderer.setTransparentSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.renderOrder === 10 ? a.z - b.z : b.z - a.z) || a.id - b.id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 5, 20000);

const uni = {
  duck: { value: new THREE.Vector4(0, 0, 1, 0) }, // x, z, how far around, how deep: where high-rises sink into the street (sink)
  sun: { value: SUN }, haze: { value: HAZE }, hazeK: { value: 0 }, eye: { value: camera.position },
  amb: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, night: { value: 0 }, snow: { value: 0 }, thick: { value: 0 }, gr: { value: new THREE.Vector2(1.14, 0.3) },
  owners: { value: null }, tint: { value: 1 }, time: { value: 0 }, tv: { value: 0 }, // tv: 1 when the hockey game is on
  town: { value: 1 }, rise: { value: 1 }, // town: how much of the map shows over the satellite's picture, rise: how far its towers and houses have grown. Both while you come down from the sky (sky.js)
  pick: { value: -1 }, goal: { value: -1 }, wide: { value: 0 }, flash: { value: 0 }, war: { value: 0 }, ...lookUni(),
};
// ---------- light, time of day and snow ----------
// amb = light in the shade, sunC = what the sun adds, sky = what glass and water reflect, gr = saturation and contrast
const MOODS = {
  golden: { amb: [0.455, 0.505, 0.625], sun: [0.705, 0.600, 0.442], sky: [0.94, 0.835, 0.71], haze: [0.845, 0.835, 0.815], night: 0, gr: [1.065, 0.36] },
  day: { amb: [0.50, 0.555, 0.635], sun: [0.72, 0.635, 0.475], sky: [0.74, 0.86, 0.96], haze: [0.80, 0.865, 0.90], night: 0, gr: [1.06, 0.42] },
  night: { amb: [0.270, 0.300, 0.350], sun: [0.250, 0.280, 0.330], sky: [0.22, 0.28, 0.40], haze: [0.020, 0.030, 0.050], night: 1, gr: [1.12, 0.62] },
};
const season = []; // landmarks that look different once everything is under snow: [mesh, in winter?]
const mood = { time: 'golden', snow: 0, hour: null, w: [1, 0, 0], s: 0, t: null };
const hourWeights = (h) => { // 0..24, local time: night, golden at both ends of the day, plain daylight between
  const st = (a, b) => { const t = Math.min(1, Math.max(0, (h - a) / (b - a))); return t * t * (3 - 2 * t); }, up = st(6, 7.5) * (1 - st(20, 21.5)), day = st(8.5, 11) * (1 - st(16, 18.5)); return [up * (1 - day), up * day, 1 - up];
};
function setMood(m = {}) { // {time:'golden'|'day'|'night', snow:0..1, hour:0..24 (blends the three, for Live), now:true to skip the fade}
  if (m.time && MOODS[m.time]) { mood.time = m.time; mood.hour = null; }
  if (m.hour != null) { mood.hour = ((m.hour % 24) + 24) % 24; const w = hourWeights(mood.hour); mood.time = ['golden', 'day', 'night'][w.indexOf(Math.max(...w))]; }
  if (m.snow != null) mood.snow = Math.min(1, Math.max(0, +m.snow || 0));
  const to = mood.hour != null ? hourWeights(mood.hour) : ['golden', 'day', 'night'].map((k) => +(k === mood.time));
  mood.t = { to, s: mood.snow }; if (m.now) { mood.w = to; mood.s = mood.snow; mood.t = null; light(); } dirty = true;
}
const getMood = () => ({ time: mood.time, snow: mood.snow, hour: mood.hour });
function light() {
  const K = [MOODS.golden, MOODS.day, MOODS.night], w = mood.w, f = (k, i) => w[0] * K[0][k][i] + w[1] * K[1][k][i] + w[2] * K[2][k][i];
  for (const [u, k] of [['amb', 'amb'], ['sunC', 'sun'], ['sky', 'sky'], ['haze', 'haze']]) uni[u].value.setRGB(f(k, 0), f(k, 1), f(k, 2), THREE.LinearSRGBColorSpace);
  uni.night.value = w[2]; uni.wet.value = w[2] * (1 - mood.s); uni.snow.value = mood.s; for (const [m, ice] of season) m.visible = ice === mood.s > 0.35; uni.gr.value.set(f('gr', 0), f('gr', 1)); renderer.setClearColor(uni.haze.value);
}
function moodStep(dt) { // eased fade, about a second and a half
  if (!mood.t) return false; const k = 1 - Math.exp(-dt / 420); let left = 0;
  mood.w = mood.w.map((v, i) => { const e = mood.t.to[i] - v; left = Math.max(left, Math.abs(e)); return v + e * k; }); { const e = mood.t.s - mood.s; left = Math.max(left, Math.abs(e)); mood.s += e * k; }
  if (left < 0.004) { mood.w = mood.t.to; mood.s = mood.t.s; mood.t = null; } light(); return true;
}
// every surface ends with air(): saturation, a soft contrast curve, then distance haze
const HAZE_GLSL = `
  uniform vec3 haze, eye, amb, sunC, sky; uniform float hazeK, night, snow, thick; uniform vec2 gr; ${LIT}
  vec3 grade(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(l),c,gr.x),0.); vec3 q=min(c,1.); float m=min(l,1.), k=mix(l,m*m*(3.-2.*m),gr.y)/max(l,.004); return mix(mix(c,q*q*(3.-2.*q),gr.y),c*k,.45); } // half of the contrast goes by brightness alone: paint stays paint, not neon
  vec3 air(vec3 c, vec3 p){ c=grade(c); float d=distance(p,eye); float f=1.-exp(-pow(d*hazeK,1.9)); return mix(c,haze,f*(.46+.5*thick)); }`;
const NOISE_GLSL = `
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  uniform sampler2D nz; float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(nz,(i+f+.5)/256.).r; } 
#if LITE
#define nd(p) .5
#else
#define nd(p) n(p)
#endif
`; // one lookup instead of four sums

// ---------- ground ----------
const loader = new THREE.TextureLoader();
const groundVert = `varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
// map = clean paint without light. info: r = how well snow lies here, g = shadow, b = lamplight
const groundFrag = `uniform sampler2D map, info; uniform float fade, time, town, rise; uniform vec4 rim; varying vec2 vUv; varying vec3 vP; ${HAZE_GLSL} ${NOISE_GLSL}
  void main(){ vec3 c=texture2D(map,vUv).rgb, k=texture2D(info,vUv).rgb; float d=distance(vP,eye), near=1.-smoothstep(150.,800.,d);
    vec3 paint=c;
    float g=0.; if(near>.01) g=n(vP.xz*4.)+nd(vP.xz*9.)-1.;
    float grain=1.+g*.10*near;
    vec3 original=paint*grain;
    float sh=smoothstep(.05,.92,k.g);
    float water=smoothstep(.07,.14,original.b-original.r)*step(original.r,.33)*(1.-snow);

    // Classify unlit paint before grain, snow, shadows and streetlights.
    float lum=dot(paint,vec3(.30,.59,.11));
    float chroma=max(max(paint.r,paint.g),paint.b)-min(min(paint.r,paint.g),paint.b);
    float mid=smoothstep(.16,.29,lum)*(1.-smoothstep(.66,.79,lum));
    float blue=1.-smoothstep(.025,.070,paint.b-paint.r);
    float grass=smoothstep(.035,.135,paint.g-paint.b)
               *smoothstep(-.060,.035,paint.g-paint.r)
               *(1.-smoothstep(.025,.105,paint.r-paint.g))
               *mid*blue;
    float neutral=(1.-smoothstep(.035,.105,chroma))*mid*blue*(1.-grass);
    float paving=smoothstep(.445,.565,lum);

    // Retain broad variations in the baked paint and protect bright markings.
    vec3 lawn=mix(vec3(100.,137.,63.),vec3(115.,137.,63.),
                  smoothstep(-.065,.045,paint.r-paint.g))/255.;
    vec2 lot; vec3 rz=rdAt(vP.xz,lot);
    float strip=${TOWN.city ? '0.' : 'rz.z*smoothstep(-9.8,-9.,rz.x)*step(rz.x,0.)*(1.-lot.x)*(1.-neutral*.8)'}; // the grass between a street and the yards: the old paint is smeared there
    lawn*=mix(clamp(1.+(lum-.415)*.88,.80,1.22),.98,strip);
    vec3 road=vec3(82.,86.,92.)/255.+vec3((lum-.425)*.42);
    vec3 concrete=vec3(143.,137.,126.)/255.+vec3((lum-.56)*.55);
    float dry=smoothstep(.07,.20,(paint.r+paint.g)*.5-paint.b)*mid*blue*(1.-grass)*(1.-neutral);${TOWN.city ? ' dry*=(1.-smoothstep(.14,.22,paint.r-paint.g))*(1.-smoothstep(.30,.40,(paint.r+paint.g)*.5-paint.b));' : ''}
    c=mix(paint,vec3(128.,129.,72.)/255.*clamp(1.+(lum-.45)*.8,.82,1.2),dry*.72);
    float turf=nd(vP.xz*.045)*.6+nd(vP.xz*.19)*.4, blade=nd(vP.xz*4.1); lawn*=mix(vec3(.80,.78,.70),vec3(.72,.64,.62),night)*(.80+turf*.34)*(1.+(blade-.5)*.42*near); lawn=mix(lawn,lawn.grr*vec3(1.05,1.12,.62),smoothstep(.60,.84,nd(vP.xz*.11+7.))*.22);
    float yard=max(strip,lot.y*(1.-lot.x)*(1.-smoothstep(.03,.09,paint.b-paint.r))*(1.-smoothstep(.62,.72,lum))); c=mix(c,lawn,max(max(grass*.94,strip*.96),yard*.80*(1.-snow)));
    road*=1.+(nd(vP.xz*5.)-.5)*1.4*.16*near; c=mix(c,mix(road,concrete*.92,paving),neutral*.94*(1.-yard*.85));
    vec3 rs=rz; float px=.10+d*.00035, big=step(.62,lum)*step(chroma,.5), onroad=rs.z*smoothstep(-px,px,rs.x), ondrive=rs.z*smoothstep(-px,px,rs.y)*(1.-smoothstep(-px,px,rs.x));
    if(rs.z>.5&&(rs.x>-4.2||rs.y>-.6)){ float o1=nd(vP.xz*6.), pat=nd(vP.xz*.07+4.), crk=(1.-smoothstep(0.,.012,abs(nd(vP.xz*.31+3.)*.7+nd(vP.xz*1.3)*.3-.5)))*step(.55,nd(vP.xz*.05+9.));
      vec3 asp=vec3(.300,.315,.340)*(.86+pat*.26+(o1-.5)*.18*near)*(1.-crk*.16*near); asp=mix(asp,paint,smoothstep(${TOWN.city ? '.50,.64' : '.60,.72'},lum)*.75); asp*=1.-.12*smoothstep(1.6,.2,rs.x);
      vec3 con=vec3(.560,.545,.510)*(.90+(o1-.5)*.20*near)*(1.-.14*near*step(.93,fract((vP.x+vP.z)*.34)));
      float verge=rs.z*(1.-smoothstep(-px,px,rs.x));
      c=mix(c,con*.86,verge*smoothstep(-3.7-px,-3.7+px,rs.x)*(1.-smoothstep(-2.3-px,-2.3+px,rs.x))*.80);
      c=mix(c,con*.80,ondrive*.88); c=mix(c,con*1.10,verge*smoothstep(-.38-px,-.38+px,rs.x)); c=mix(c,asp,onroad); }
    c*=mix(grain,1.,onroad);
    float sn=0.; if(snow>.005){ float leaf=smoothstep(.035,.08,c.r-c.b)*smoothstep(.0,.05,c.g-c.r)*smoothstep(.12,.55,snow); c=mix(c,vec3(.47,.405,.32)*(.28+dot(c,vec3(.30,.59,.11))*1.5),leaf*.82); // no green leaves and no green grass in winter, only spruce
      sn=smoothstep(.30,.74,k.r*snow+(n(vP.xz*.55)+n(vP.xz*2.1)*.5-.75)*.16); c=mix(c,vec3(.735,.785,.865)*(1.+g*.04*near+(n(vP.xz*.09)-.5)*.07),sn*.95);
      float ice=smoothstep(.07,.14,original.b-original.r)*step(original.r,.33); if(ice>.01){ // a frozen river: blue ice where the wind has swept it, pressure cracks, snow drifts between
        float w=n(vP.xz*.021)*.62+n(vP.xz*.085+3.)*.38, cr=(1.-smoothstep(0.,.030,abs(n(vP.xz*.028+n(vP.xz*.013)*4.)-.5)))*.8+(1.-smoothstep(0.,.022,abs(n(vP.xz*.11+5.)-.5)))*.35*near;
        c=mix(c,vec3(.44,.57,.67)*(.90+.20*n(vP.xz*.05+9.)),ice*sn*smoothstep(.44,.66,w)*.72); c=mix(c,vec3(.84,.90,.95),ice*sn*cr*.55); }
    float slush=smoothstep(.03,.22,k.r*snow)*(1.-sn)*smoothstep(.2,.6,snow); c=mix(c,vec3(.50,.49,.48),slush*.45); } vec3 L=amb+sunC*(1.-sh); vec3 G=lmAt(vP.xz); L+=mix(vec3(1.32,.88,.46),vec3(1.80,1.36,.82),smoothstep(.15,.85,k.b))*k.b*night*(1.05-.35*sn)*(1.-lmR.w)*(2.1-1.1*rise)+G*night*1.75;
    vec3 o=c*L;
    float damp=max(onroad,ondrive*.45)*wet*(1.-smoothstep(500.,1400.,d))*(1.-sn);
    if(damp>.02){ // a wet road: dark, every lamp drawn out into a streak toward you (look.js paints those), and the sky in long thin lines between them
      float stk=nd(vec2(vP.x*.95,vP.z*.075))*.60+nd(vec2(vP.x*2.7,vP.z*.21+9.))*.40, sheen=smoothstep(.50,.88,stk)*(.30+.70*smoothstep(.35,.70,nd(vP.xz*.038+3.))), tex=.55+.9*nd(vec2(vP.x*5.3,vP.z*2.1));
      vec4 q=lmRaw(vP.xz+vec2((nd(vec2(vP.x*.7,vP.z*2.3+time*.12))-.5)*.9,0.)); vec3 R=mix(q.rgb/(max(q.r,max(q.g,q.b))+.02),vec3(1.,.90,.74),.30+.40*q.a)*q.a*lmR.w;
      o*=1.-damp*.50; o+=(R*tex*1.15+sky*(.05+.60*sheen))*damp; }
    if(wet>.05&&onroad<.5){ vec3 V=normalize(eye-vP), H=normalize(vec3(.30,.52,-.80)+V); float gl=pow(max(H.y,0.),70.); // the moon stands in the north-east: a pale shine on wet grass, high on the right of the screen
      if(gl>.01) o+=vec3(.50,.62,.86)*.38*(1.1-lum)*gl*wet*(1.-sh*.8)*(1.-sn)*smoothstep(.40,.80,nd(vec2(vP.x*.050,vP.z*.095))*.70+nd(vec2(vP.x*.17,vP.z*.36))*.30)*(.55+.9*nd(vec2(vP.x*1.5,vP.z*3.1))); }
    if(water>.01){ vec3 V=normalize(eye-vP); float rip=n(vP.xz*.22+time*.35)+n(vP.xz*.7-time*.5)*.6; o=mix(o,sky*(.55+.16*rip),water*(.30+.25*(1.-V.y))); o+=sunC*water*smoothstep(1.05,1.6,rip)*.28; }
    vec4 e=mix(vec4(1.),smoothstep(vec4(.01),vec4(.20),vec4(vUv.x,1.-vUv.x,vUv.y,1.-vUv.y)+(n(vP.xz*.05)-.5)*.10),rim); vec2 za=${HALF.toFixed(1)}-abs(vP.xz); gl_FragColor=vec4(air(o,vP),fade*town*smoothstep(0.,800.,min(za.x,za.y)+(n(vP.xz*.006)+n(vP.xz*.021)*.5-.75)*420.)*e.x*e.y*e.z*e.w); }`; // rim: sides where no sharp square follows, so this one melts into the map around it
const tileGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function groundTile(x0, y0, size, order) {
  const mat = new THREE.ShaderMaterial({ vertexShader: groundVert, fragmentShader: groundFrag, uniforms: { ...uni, map: { value: null }, info: { value: null }, fade: { value: 0 }, rim: { value: new THREE.Vector4(0, 0, 0, 0) } }, transparent: true, depthWrite: false, depthTest: false });
  const m = new THREE.Mesh(tileGeo, mat);
  m.scale.set(size, 1, size); m.position.set(x0 + size / 2, 0, -(y0 + size / 2)); m.renderOrder = order; m.visible = false; m.updateMatrixWorld();
  scene.add(m);
  return { mesh: m, x: x0 + size / 2, y: y0 + size / 2, size, state: 0, used: 0 };
}
const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
// Pictures are unpacked off the main thread and handed over one per frame, so new streets don't make the map hitch.
const inbox = []; const unpack = () => { const f = inbox.shift(); if (f) f(); if (inbox.length) requestAnimationFrame(unpack); };
function picture(url, ok, bad) {
  if (!window.createImageBitmap) { loader.load(url, ok, undefined, bad); return; }
  fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.blob(); }).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
    .then((img) => { const x = new THREE.Texture(img); x.flipY = false; x.needsUpdate = true; inbox.push(() => ok(x)); if (inbox.length === 1) requestAnimationFrame(unpack); }).catch(bad);
}
const canvasTex = (img, i) => { const x = new THREE.Texture(img); x.flipY = false; x.colorSpace = THREE.NoColorSpace; x.anisotropy = i ? 2 : aniso; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.needsUpdate = true; return x; };
function paintTile(t, done) { // in a city the phone paints the ground from the city's own records (paint.js)
  t.state = 1; const U = t.mesh.material.uniforms, big = t.size > CHUNK;
  CITY.then((m) => m.paint(t.x - t.size / 2, t.y - t.size / 2, t.size, 1024, big ? 512 : 768, big)).then((p) => { inbox.push(() => { [U.map.value, U.info.value] = p.map(canvasTex); t.mesh.visible = true; t.state = 2; t.born = performance.now(); dirty = true; done && done(); }); if (inbox.length === 1) requestAnimationFrame(unpack); })
    .catch((e) => { console.warn('ground', e); t.state = 0; t.retry = performance.now() + 4000; setTimeout(() => { t.retry = 0; dirty = true; }, 4000); done && done(); });
}
async function paintFar() { // the whole city as you see it from high up: small pictures side by side. They come with the squares; only one that is missing is painted here, while nothing else is waiting
  const m = await CITY, N = HALF / 1024, P = 400, [A, B] = [1, 2].map((k) => { const c = document.createElement('canvas'); c.width = c.height = (N * P) / k; return c; }), g = A.getContext('2d'), h = B.getContext('2d'), L = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) L.push([i, j]);
  const put = (i, j, q) => { g.drawImage(q[0], i * P, j * P); h.drawImage(q[1], (i * P) / 2, (j * P) / 2); for (const p of q) p.close && p.close(); }, show = () => { const U = farTile.mesh.material.uniforms; U.map.value = canvasTex(A, 0); U.info.value = canvasTex(B, 1); farTile.state = 2; dirty = true; };
  const late = []; await Promise.all(L.map(async ([i, j]) => { const q = await m.far(i, j).catch(() => null); q ? put(i, j, q) : late.push([i, j]); })); if (late.length < L.length) show();
  for (const [i, j] of late) { while (loading) await new Promise((r) => setTimeout(r, 120)); put(i, j, await m.paint(MIN + i * 2048, MIN + j * 2048, 2048, P, P / 2, true)); } if (late.length) show();
}
function loadTile(t, url, done) { // the paint and its light tile (d…) arrive together
  if (CITY) return paintTile(t, done);
  t.state = 1; const got = [], U = t.mesh.material.uniforms; let over = false;
  const fail = () => { if (over) return; over = true; for (const x of got) x && x.dispose(); t.state = 0; t.retry = performance.now() + 4000; setTimeout(() => { t.retry = 0; if (t === farTile) loadTile(t, url); dirty = true; }, 4000); done && done(); };
  [url, url.replace(/(^|\/)g\//, '$1g/d')].forEach((u, i) => picture(u, (tex) => {
    if (over) { tex.dispose(); return; } tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = i ? 2 : aniso; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; got[i] = tex; if (!got[0] || !got[1]) return;
    U.map.value = got[0]; U.info.value = got[1]; t.mesh.visible = true; t.state = 2; t.born = performance.now(); dirty = true; done && done();
  }, fail));
}
const farTile = groundTile(MIN, MIN, HALF * 2, 0);
const mids = [], nears = [];
for (let i = 0; i < HALF / 1024; i++) for (let j = 0; j < HALF / 1024; j++) { const t = groundTile(MIN + i * 2048, MIN + j * 2048, 2048, 1); t.url = file(`g/m_${i}_${j}.webp`); mids.push(t); }

// Ground layers are see-through and drawn in order, so solid things join the same queue after them.
const SOLID = { transparent: true, blending: THREE.NoBlending, forceSinglePass: true };
const solid = (m) => { m.renderOrder = 10; scene.add(m); return m; };

// ---------- buildings ----------
const bVert = `attribute vec3 color; attribute vec4 aux; varying vec3 vC,vN,vP; varying vec4 vA; varying float vT; uniform sampler2D owners; uniform vec3 eye; uniform float rise;${CITY ? ' attribute vec2 mid; uniform vec4 duck;' : ''}
  varying vec4 vO; void main(){ vC=color; vN=normal; vP=position; vA=aux;${CITY ? ' if(duck.w>0.&&vP.y>8.) vP.y=mix(vP.y,8.+(vP.y-8.)*.04,duck.w*(1.-smoothstep(duck.z*.92,duck.z,distance(mid*.25-8192.,duck.xy)))); if(mid.x>.5) vP.y*=rise; else if(aux.w<4094.) vP.y*=1.-smoothstep(2700.,3550.,distance(eye,position));' : ' if(aux.w<4094.) vP.y*=1.-smoothstep(4700.,6300.,distance(eye,position));'} vO=texture2D(owners,vec2((mod(aux.w,64.)+.5)/64.,(floor(aux.w/64.)+.5)/64.));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
// aux: u (m along the wall), v (m up), style, tile.  style 0 roof shingle, 1 metal roof, 2 flat roof, 3 plain, 4 house wall, 5 shop wall, 6 apartment wall, 7 metal wall,
// 8 window pane (u = seed), 9 sign or lamp (own colour, glows at night), 10 painted trim, 11 brick or stone, 12 stucco or plain siding (no shader windows)
const bFrag = `uniform vec3 sun; uniform float tint,wide,war,tv,time; varying vec3 vC,vN,vP; varying vec4 vA,vO; ${HAZE_GLSL} ${NOISE_GLSL}
  float win(float u,float v,float pitch,float w,float floorH,float lo,float hi,float aa){ float x=abs(fract(u/pitch)-.5)*pitch; float y=mod(v,floorH);
    return (1.-smoothstep(w-aa,w+aa,x))*smoothstep(lo-aa,lo+aa,y)*(1.-smoothstep(hi-aa,hi+aa,y)); }
  vec3 lampTone(float r){ return r<.55?vec3(1.,.80,.50):r<.8?vec3(1.,.70,.38):r<.93?vec3(1.,.90,.72):vec3(.72,.84,1.); }
  // glass: day = sky and dark room by angle, some curtains; night = lit or not by its own seed
  void glass(inout vec3 c,inout vec3 glow,float w,float seed,float part,float fres){ seed=floor(seed*256.+.5)/256.; float r=h(vec2(seed*91.7,seed*13.1+2.)), q=h(vec2(seed*37.3+5.,seed*7.7)); vec3 g=mix(vec3(.13,.16,.20),sky*.78,clamp(.20+fres*.55+q*.22,0.,.85)); g=mix(g,vec3(.62,.58,.50),step(.82,q)*.5);
    c=mix(c,g,w); vec3 lit=mix(lampTone(q)*vec3(1.30,.86,.62),vec3(.50,.74,1.40)*(.78+.34*sin(time*(3.1+4.*q)+seed*90.)*sin(time*1.7+seed*31.)),tv*step(.46,h(vec2(seed*5.3+1.,2.)))); glow+=lit*w*step(r,part+.34*lmR.w+.20*tv)*(.80+.45*h(vec2(seed*3.,9.)))*night; c*=1.-w*night*.35; }
  void main(){ vec3 N=normalize(vN), V=normalize(eye-vP); if(dot(N,V)<0.&&abs(N.y)<.3) N=-N; float s=vA.z,d=distance(vP,eye),near=(1.-smoothstep(250.,900.,d)),aa=clamp(d*.00045,.03,.5); vec3 c=vC, glow=vec3(0.);
    float up=step(.3,N.y), fres=pow(1.-max(dot(N,V),0.),2.), dirt=n(vP.xz*.35)+nd(vP.xz*1.3)*.5-.75, spec=0.;
    float foot=1.-(1.-up)*.37*exp(-max(vP.y,0.)*.76), tid=mod(vA.w,97.)*.13;
    if(s<.5){ float cr=fract(vA.y*2.6); c*=1.+dirt*.16+(smoothstep(0.,.35,cr)-.8)*.12*near+(h(floor(vec2(vA.x*1.9+floor(vA.y*2.6)*.5,vA.y*2.6)))-.5)*.16*near; c*=.93+.10*smoothstep(0.,1.6,vA.y); }
    else if(s<1.5){ float rb=1.-smoothstep(0.,.10,abs(fract(vA.x/.9)-.5)); c*=1.+dirt*.07+rb*.10*near; spec=.35; }
    else if(s<2.5){ c*=(1.+(h(floor(vP.xz/23.))-.5)*.07)*(1.+(n(vP.xz*.9)+n(vP.xz*3.)*.5-.75)*.085-(1.-smoothstep(0.,.5,abs(fract(vP.x/9.)-.5)*9.))*.05*near); }
    else if(s<3.5){ float gr=nd(vP.xz*2.3+vP.y*.6); c*=1.+dirt*.12+(gr-.5)*.26*near*(1.-min(1.,1.6*(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))))-(1.-up)*.14*exp(-max(vP.y,0.)*.9); }
    else if(s<4.5){ c*=1.-(1.-smoothstep(0.,.35,vA.y))*.22; c*=1.-(1.-smoothstep(.0,.2,fract(vA.y*4.)))*.07*near; float f=win(vA.x,vA.y,3.4,.76,2.75,.81,2.24,aa); c=mix(c,vec3(.93,.92,.89),f*.75); glass(c,glow,win(vA.x,vA.y,3.4,.62,2.75,.95,2.1,aa),floor(vA.x/3.4)*.31+floor(vA.y/2.75)*.47+tid,.44,fres); }
    else if(s<5.5){ glass(c,glow,win(vA.x,vA.y,4.2,1.65,4.,.95,2.9,min(aa,.12))*.9,floor(vA.x/4.2)*.31+floor(vA.y/4.)*.47+tid,.38,fres); }
    else if(s<6.5){ c*=1.-(1.-smoothstep(0.,.16,mod(vA.y,3.05)))*.16; float f=win(vA.x,vA.y,3.1,.92,3.05,.68,2.42,aa); c=mix(c,vec3(.90,.89,.86),f*.6); glass(c,glow,win(vA.x,vA.y,3.1,.8,3.05,.8,2.3,aa),floor(vA.x/3.1)*.31+floor(vA.y/3.05)*.47+tid,.46,fres); }
    else if(s<7.5){ c*=1.-(1.-smoothstep(0.,.12,abs(fract(vA.x/.9)-.5)))*.09*near; float door=win(vA.x+2.,vA.y,11.,2.,99.,-.1,4.,aa); c=mix(c,vec3(.62,.63,.63),door*.55); glow+=vec3(1.,.82,.55)*door*night*.35*step(h(vec2(floor((vA.x+2.)/11.),tid)),.4); spec=.12; }
    else if(s<8.5){ glass(c,glow,1.,vA.x+.013,.46,fres); foot=1.; }
    else if(s<9.5){ glow+=c*night*1.05; }
    else if(s<10.5){ }
    else if(s<11.5){ float ro=floor(vA.y/.21); vec2 b=vec2(fract(vA.x/.62+mod(ro,2.)*.5),fract(vA.y/.21)); float k=1.-smoothstep(120.,420.,d); c*=1.+(h(vec2(floor(vA.x/.62+mod(ro,2.)*.5),ro))-.5)*.24*k+dirt*.10; c=mix(c,vec3(.70,.67,.62)*dot(c,vec3(.6))+.12,max(step(b.x,.07),step(b.y,.15))*.42*k); }
    else if(s>12.5){ float yf=mod(vA.y,3.9), sp=1.-smoothstep(.82-aa,.82+aa,yf), mu=(1.-smoothstep(.05,.05+aa,(.5-abs(fract(vA.x/1.6)-.5))*1.6))*near, room=floor(vA.y/3.9), lit=h(vec2(room*3.7+tid*9.,tid)); vec3 tn=c; // a glass tower: bands between the floors, thin bars, whole stretches of a floor lit at night
      vec3 g=tn*.56; glass(g,glow,1.-sp,floor(vA.x/(lit<.3?25.6:lit<.6?9.6:4.8))*.31+room*.47+tid,lit<.16?.62:.20,fres); g=mix(g,g*tn*2.2,.62*(1.-sp)); c=mix(g,tn*1.12,mu*.55); spec=.30; foot=1.; }
    else { float st=nd(vec2(vA.x*2.6,vA.y*.35)); c*=1.+(nd(vA.xy*2.3)-.5)*.12*near+dirt*.10-(1.-up)*smoothstep(.55,.85,st)*.16*near; }
    if(s<2.5){ float rl=dot(c,vec3(.3,.59,.11)), rq=smoothstep(.16,.42,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))); c=mix(c,vec3(rl)*vec3(1.06,.98,.93),.34*rq)*(1.-.15*rq); } // weathered roofs: brick red and slate, no toy colours
    // snow settles on everything that looks up
    float sn=snow*smoothstep(.35,.7,N.y)*step(s,7.5)*smoothstep(.12,.5,snow*.9+dirt*.35); if(vP.y<.12) sn*=.10+.75*smoothstep(.56,.80,nd(vP.xz*.19)*.6+nd(vP.xz*.9)*.4); c=mix(c,vec3(.75,.80,.88),sn*.94); // a guarded yard is kept ploughed
    float l=max(dot(N,sun),0.);
    float side=(1.-up)*(1.-night);
    vec3 Lt=amb*(.80+.24*N.y)*(1.+.10*(1.-up)-.075*side)
           +vec3(.075,.067,.055)*side
           +sunC*min(l*(1.34+.16*side),1.10+.055*side);
    vec3 H=normalize(sun+V); Lt+=sunC*spec*pow(max(dot(N,H),0.),18.)*(1.-sn);
    if(s>7.5&&s<8.5) Lt=mix(Lt,vec3(1.),.35);
    // street and yard light washes the lower walls at night
    Lt+=vec3(1.,.70,.38)*night*(1.-up)*.10*exp(-max(vP.y,0.)*.30); Lt+=lmAt(vP.xz+N.xz*2.2)*night*mix(2.1,1.55,up)*exp(-max(vP.y-1.,0.)*.075);
    c*=Lt*foot; if(s>2.5&&s<3.5&&up>.5&&vP.y<.5&&wet>.02){ float pd=smoothstep(.50,.72,nd(vP.xz*.33)*.65+nd(vP.xz*1.1)*.35); c+=(lmAt(vP.xz)*.16+sky*.12)*pd*wet; }
    // owned roofs pick up the owner's colour, but stay recognisable
    float lum=dot(c,vec3(.3,.59,.11));
    float ownerMix=vO.a*tint*mix(.075+.035*war,.16+.065*war,up)*(1.+.55*wide)*(1.-sn*.55);
    c=mix(c,vO.rgb*(.35+lum*.95),ownerMix*(1.-step(7.5,s)*step(s,9.5)));
    float nw=war*tint*(1.-vO.a)*step(vA.w,4094.); c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.94,.98,1.02),.15*nw)*(1.-.035*nw);
    gl_FragColor=vec4(air(c+glow*1.05,vP),1.); }`;

class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.m = []; this.mx = this.mz = 0; } // mx, mz: where the high-rise being drawn stands (arch.js, stand)
  tri(a, b, c, col, st, tile, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (st < 3 && ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    [a, b, c].forEach((q, i) => { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); this.a.push(uv[i][0], uv[i][1], st, tile); CITY && this.m.push(this.mx, this.mz); });
  }
  quad(a, b, c, d, col, st, tile, uv) { this.tri(a, b, c, col, st, tile, [uv[0], uv[1], uv[2]]); this.tri(a, c, d, col, st, tile, [uv[0], uv[2], uv[3]]); }
  // vertical wall from p to q; (nx,nz) is recomputed so it always faces away from the building
  wall(p, q, y0, y1, col, st, tile, u) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    this.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, st, tile, [[u, 0], [u + L, 0], [u + L, y1 - y0], [u, y1 - y0]]);
    return u + L;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(new Int8Array(this.n.map((v) => v * 127)), 3, true));
    g.setAttribute('color', new THREE.Uint8BufferAttribute(new Uint8Array(this.c), 3, true)); g.setAttribute('aux', new THREE.Float32BufferAttribute(this.a, 4)); if (CITY && this.m.length * 3 === this.p.length * 2) g.setAttribute('mid', new THREE.Uint16BufferAttribute(this.m, 2)); g.computeBoundingSphere();
    this.p = this.n = this.c = this.a = this.m = null; return new THREE.Mesh(g, mat);
  }
}

// ---------- trees and cars ----------
const treeVert = `attribute vec4 inst; varying vec2 vUv,vQ; varying vec3 vP; varying float vS,vK; uniform vec3 eye; uniform float wide,time;
  void main(){ float r=inst.w*.78, k=step(8.,inst.z), v=mod(inst.z,4.); vec3 base=vec3(inst.x,0.,inst.y);
    float w=r*mix(1.20,1.30,k), hh=r*mix(1.16,1.62,k), cy=mix(r*1.14,r*1.52,k); float j=fract(inst.x*.713+inst.y*1.37), j2=fract(inst.x*1.91+inst.y*.57); w*=mix(.84+j*.36,.78+j*.40,k); hh*=mix(.86+j2*.40,.88+j2*.26,k); cy*=mix(.92+j2*.22,.88+j2*.26,k); // no two crowns alike
    vec3 f=normalize(eye-base), right=normalize(cross(vec3(0.,1.,0.),f)), up=normalize(cross(f,right)); up=normalize(mix(up,vec3(0.,1.,0.),k*.6));
    vec3 p=base+vec3(0.,cy,0.)+right*position.x*w*2.+up*position.y*hh*2.;
    p+=right*(position.y+.5)*sin(time*1.3+inst.x*.21+inst.y*.17)*r*.035*(1.-smoothstep(350.,700.,distance(eye,base)));
    vUv=vec2((v+position.x*.96+.5)/4.,(1.-k)*.5+(position.y*.96+.5)*.5); vQ=position.xy; vK=k; vS=fract(inst.x*.37+inst.y*.73); vP=base; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const treeFrag = `uniform sampler2D map; varying vec2 vUv,vQ; varying vec3 vP; varying float vS,vK; ${HAZE_GLSL}
  void main(){ vec4 t=texture2D(map,vUv); if(t.a<.42) discard;
    vec3 leaf=t.rgb/max(t.a,.6);
    float l=dot(leaf,vec3(.3,.59,.11));
    float relief=clamp(.16+l*2.45,.30,1.75);
    vec3 green=mix(vec3(76.,122.,46.),vec3(46.,98.,58.),vK)/255.;
    green*=vec3(.80+vS*.36,.74+vS*.14,.74+vS*.20);
    vec3 c=mix(leaf,green*relief,.79);
    float lit=smoothstep(-.34,.40,vQ.y-vQ.x*.72);
    c*=mix(vec3(.79,.84,.88),vec3(1.13,1.09,.96),lit); { vec2 b2=vQ*2.1; float bz=sqrt(max(0.,1.-dot(b2,b2))), rd2=dot(vec3(b2,bz),vec3(-.46,.68,.57)); c*=mix(vec3(.56,.62,.66)+vec3(.72,.66,.46)*smoothstep(-.25,1.,rd2+(l-.25)*.5),vec3(1.12-.34*smoothstep(.15,.95,fract((.5-vQ.y)*5.6+abs(vQ.x)*1.3))),vK); } // round crowns, and spruce in tiers
    c=mix(c,vec3(.58,.56,.56)*(.40+l*1.3),snow*(1.-vK)*.88); c=mix(c,vec3(.80,.84,.91),snow*smoothstep(.20,.62,l+vQ.y*.26)*mix(.52,.62,vK)); // frost on bare crowns, snow on spruce
   
    vec3 L=amb*1.10+sunC*(.32+.54*lit+.39*smoothstep(.12,.48,l))
          +lmAt(vP.xz)*night*(1.35-.9*vQ.y)+vec3(.05,.06,.05)*night;
    { float dk=night*(1.-snow), fr=smoothstep(350.,1500.,distance(vP,eye)); c=mix(c,vec3(dot(c,vec3(.30,.59,.11)))*vec3(.72,.98,.70),dk*(.20+.40*fr))*(1.-dk*.36*fr); } // leaves go dark and cool at night, so trees sit in the woods around them
    gl_FragColor=vec4(air(c*L,vP),1.); }`;
export const carVert = `attribute vec4 inst; attribute vec3 icol; varying vec3 vC,vN,vP,vL; varying float vT; void main(){ float c=cos(inst.z),s=sin(inst.z),t=step(.5,mod(inst.w,2.)); vec3 p=position; vL=p; vT=t;
    if(t>.5){ if(p.x<-1.&&p.y>1.2) p.x=-.55; if(p.x<-1.&&p.y>.9) p.y=1.0; p*=vec3(1.2,1.2,1.07); } // every other one is a pickup
    vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+vec3(inst.x,0.,inst.y); vN=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c); vC=icol; vP=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
export const carFrag = `uniform vec3 sun; varying vec3 vC,vN,vP,vL; varying float vT; ${HAZE_GLSL} void main(){ vec3 N=normalize(vN),V=normalize(eye-vP); vec3 c=vC; float side=step(.6,abs(vL.z)), up=step(.75,N.y);
    float glass=step(.99,vL.y)*(1.-step(1.44,vL.y)*up); c=mix(c,mix(vec3(.10,.12,.15),sky*.7,.25+.4*pow(1.-max(dot(N,V),0.),2.)),glass*.92);
    c=mix(c,vec3(.12,.12,.13),vT*up*step(vL.x,-1.)*.7);                                                        // pickup bed
    float wheel=min(distance(vL.xy,vec2(1.38,.38)),distance(vL.xy,vec2(-1.38,.38))); c=mix(c,vec3(.07),side*(1.-smoothstep(.36,.42,wheel))); c=mix(c,vec3(.5),side*(1.-smoothstep(.16,.2,wheel)));
    c*=1.-(1.-smoothstep(.3,.6,vL.y))*.35; c=mix(c,vec3(.76,.80,.88),snow*up*step(inst0(),.5)*.85);
    vec3 L=amb*(.86+.2*N.y)+sunC*min(max(dot(N,sun),0.)*1.35,1.1)+lmAt(vP.xz)*night*1.2+.05*night; vec3 H=normalize(sun+V); c=c*L+sunC*pow(max(dot(N,H),0.),40.)*.55; gl_FragColor=vec4(air(c,vP),1.); }`.replace('step(inst0(),.5)', '(1.-MOVING)');
export function carGeometry() { // one side profile, drawn across; glass, wheels and lights come from the shader
  const P = [[-2.2, 0.32], [-2.25, 0.84], [-1.72, 0.99], [-1.18, 1.45], [0.32, 1.45], [1.08, 0.99], [2.12, 0.8], [2.25, 0.32]], z = (y) => (y > 1.2 ? 0.7 : 0.9), p = [], n = [];
  const tri = (a, b, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c), N = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); for (const q of [A, B, C]) { p.push(q.x, q.y, q.z); n.push(N.x, N.y, N.z); } };
  for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], A = [a, b, z(b)], B = [c, d, z(d)], C = [c, d, -z(d)], D = [a, b, -z(b)]; tri(A, B, C); tri(A, C, D); }
  for (const s of [1, -1]) { const V = (i) => [P[i][0], P[i][1], s * z(P[i][1])], T = (a, b, c) => (s > 0 ? tri(V(a), V(b), V(c)) : tri(V(a), V(c), V(b))); T(0, 2, 1); T(0, 5, 2); T(0, 7, 5); T(7, 6, 5); T(2, 5, 4); T(2, 4, 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}

// ---------- turf tiles ----------
const turfVert = `attribute vec3 aux; varying vec3 vP; varying float vE; varying vec4 vO; varying float vI; uniform sampler2D owners;
  void main(){ vP=position; vE=aux.y; vI=aux.z; vO=texture2D(owners,vec2((mod(aux.x,64.)+.5)/64.,(floor(aux.x/64.)+.5)/64.)); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const turfFrag = `uniform float tint,time,pick,goal,wide,flash,war,town; varying vec3 vP; varying float vE,vI; varying vec4 vO; ${HAZE_GLSL} ${NOISE_GLSL}
  void main(){ float me=step(abs(vI-pick),.5), nextTile=step(abs(vI-goal),.5), own=vO.a*tint;
    float mine=step(.5,vO.a)*step(vO.b+.12,vO.g)*step(vO.g+.08,vO.r), grey=step(max(vO.r,max(vO.g,vO.b))-min(vO.r,min(vO.g,vO.b)),.13), fill=mix(.05,.035,mine)*(1.-night*.6)+wide*mix(.34+.12*grey,.42,mine)+flash*me*.35;
    float edge=max(vE,0.), line=smoothstep(.64-.25*mine-.16*wide,.82-.22*mine-.12*wide,vE);
    float a=own*(vE<0.?fill:fill+edge*edge*.16+line*.80); vec3 c=mix(vO.rgb,vec3(1.,.66,.055),mine)*(1.+line*.28);
    if(own<.01){ c=vE<0.?vec3(.28,.31,.33):vec3(.85,.89,.90); a=tint*(vE<0.?.075*war:line*.085); }
    float pulse=.5+.5*sin(time*3.5); a=max(a,me*(vE<0.?.16:(edge*.45+line*.55)*(.65+.35*pulse))); if(me>.5) c=mix(c,vec3(1.),.40+line*.38);
    if(nextTile>.5&&vE>=0.){ float ring=smoothstep(.18,.48,vE); c=mix(c,vec3(1.,.78+.22*pulse,.32+.65*pulse),ring); a=max(a,ring*(.70+.30*pulse)); }
    if(vE>=0.) c*=1.+(nd(vP.xz*.35)*.35+nd(vP.xz*4.7)*.65-.5)*.16*(1.-wide); c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.22,.99,.34),mine*(.20+.24*night)*(1.-wide)); c*=mix(1.,.66+.60*min(1.,lmAt(vP.xz).r),night);
    if(wet>.05&&vE>=0.){ vec4 q=lmRaw(vP.xz); c+=vec3(1.,.90,.70)*q.a*lmR.w*wet*(.30+.6*nd(vec2(vP.x*5.3,vP.z*2.1))); } // the painted line is as wet as the road
    gl_FragColor=vec4(air(c,vP),a*smoothstep(.72,1.,town)); }`;

let turf, turfMesh, landOf = null, ownerTex, ownerData, ownerOf, chunks = new Map(), dirty = true;
function setOwner(i, o) {
  ownerOf[i] = o; const c = o ? new THREE.Color().setHex(OWNERS[o].color, THREE.LinearSRGBColorSpace) : null;
  ownerData.set(o ? [c.r * 255, c.g * 255, c.b * 255, 255] : [0, 0, 0, 0], i * 4); ownerTex.needsUpdate = true; dirty = true;
}
function buildTurf(data) {
  turf = data; ownerData = new Uint8Array(64 * 64 * 4); ownerTex = new THREE.DataTexture(ownerData, 64, 64); ownerOf = new Uint8Array(data.tiles.length); uni.owners.value = ownerTex;
  data.tiles.forEach((t, i) => {
    let P = []; for (let k = 0; k < t.p.length; k += 2) P.push([t.p[k] / 10, -t.p[k + 1] / 10]);
    let ar = 0; for (let k = 0; k < P.length; k++) { const q = P[(k + 1) % P.length]; ar += P[k][0] * q[1] - q[0] * P[k][1]; } if (ar < 0) P.reverse(); t.ring = P; t.ar = ar;
    t.tri = THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(q[0], q[1])), []); setOwner(i, 0);
  });
  turfMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: turfVert, fragmentShader: turfFrag, uniforms: uni, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, forceSinglePass: true }));
  turfMesh.renderOrder = 5; turfMesh.frustumCulled = false; scene.add(turfMesh); setLand(null);
}
function setLand(to) {
  // which street every block belongs to (lloyd.js, land). Blocks of one street read as one piece of land: the coloured rim runs round all of them together, not along the road between them
  if (turfMesh.geometry.attributes.position && to === landOf) return; landOf = to;
  const pos = [], aux = [], T = turf.tiles;
  T.forEach((t, i) => {
    const P = t.ring, ar = t.ar, own = to && to[i] >= 0 ? to[i] : i, kin = to && to[i] >= 0 ? t.nb.filter((j) => to[j] === own).map((j) => T[j].ring) : [];
    for (const f of t.tri) for (const k of f) { pos.push(P[k][0], 0.1, P[k][1]); aux.push(i, -1, own); }
    // glowing rim, fading inward
    const w = Math.min(15, Math.sqrt(Math.abs(ar) / 2) * 0.09), n = P.length;
    const nor = P.map((p, k) => { const a = P[(k + n - 1) % n], b = P[(k + 1) % n], u = unit(p[0] - a[0], p[1] - a[1]), v = unit(b[0] - p[0], b[1] - p[1]); let x = -u[1] - v[1], z = u[0] + v[0]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const c = Math.max(0.5, x * -u[1] + z * u[0]); return [x / c, z / c]; });
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, A = P[k], C = P[j], a = [A[0] + nor[k][0] * w, A[1] + nor[k][1] * w], c = [C[0] + nor[j][0] * w, C[1] + nor[j][1] * w];
      const put = (u, v, e) => { const at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], A1 = at(A, C, u), C1 = at(A, C, v), a1 = at(a, c, u), c1 = at(a, c, v); for (const [q, f] of [[A1, e], [C1, e], [c1, 0], [A1, e], [c1, 0], [a1, 0]]) { pos.push(q[0], 0.1, q[1]); aux.push(i, f, own); } };
      if (!kin.length) { put(0, 1, 1); continue; }
      const m = Math.max(1, Math.ceil(Math.hypot(C[0] - A[0], C[1] - A[1]) / 30)); let from = 0, was = -1;
      for (let s = 0; s <= m; s++) { const e = s < m ? (kin.some((R) => close(R, A[0] + ((C[0] - A[0]) * (s + 0.5)) / m, A[1] + ((C[1] - A[1]) * (s + 0.5)) / m, 46)) ? 0 : 1) : -2; if (e !== was) { if (was >= 0) put(from / m, s / m, was); from = s; was = e; } }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(aux, 3));
  turfMesh.geometry.dispose(); turfMesh.geometry = g; dirty = true;
}
const close = (R, x, y, r) => R.some((p, k) => { const q = R[(k + 1) % R.length], a = q[0] - p[0], b = q[1] - p[1], t = clamp(((x - p[0]) * a + (y - p[1]) * b) / (a * a + b * b || 1), 0, 1); return Math.hypot(p[0] + a * t - x, p[1] + b * t - y) < r; });
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// ---------- load ----------
const steps = { near: 0.05, turf: 0.1, buildings: 0.35, scatter: 0.3, ground: 0.2 }; let prog = 0;
const fill = (v) => { prog = Math.min(1, prog + v); $('bar').style.width = `${Math.round(prog * 100)}%`; }, bump = (k) => fill(steps[k]);
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const key = (x, y) => `${Math.floor((x - MIN) / CHUNK)}_${Math.floor((y - MIN) / CHUNK)}`;
const chunk = (x, y) => { const k = key(x, y); let c = chunks.get(k); if (!c) { const [i, j] = k.split('_').map(Number); c = { x: MIN + (i + 0.5) * CHUNK, y: MIN + (j + 0.5) * CHUNK, raw: [], trees: [], cars: [], ccol: [], tall: [] }; chunks.set(k, c); } return c; };

let bMat, kinds; const hidden = new Set(); // footprints home.js has built over
function buildChunk(c) {
  if (CITY && !c.b) { c.wip = null; c.up = false; dirty = true; return; } // not standing now: built when you get near
  if (c.b) { scene.remove(c.b); c.b.geometry.dispose(); c.b = null; }
  const raw = c.raw.filter((b) => !hidden.has(b)), had = c.n; dropDetail(c); if (raw.length) { const B = new Builder(); for (const b of raw) addBuilding(B, kinds, b); c.b = solid(B.mesh(bMat)); if (had) { c.job = buildDetail(raw, kinds, turf); c.job.step(); showDetail(c); } } dirty = true;
}
// Close to the camera a chunk is swapped for its detailed version: same walls and roofs, plus real windows, doors, porches and shopfronts.
function dropDetail(c) { if (c.n) { if (c.b) c.b.visible = true; scene.remove(c.n); c.n.geometry.dispose(); c.n = null; dirty = true; } c.job = null; }
function showDetail(c) { c.n = solid(c.job.mesh(bMat)); c.job = null; if (c.b) c.b.visible = false; dirty = true; }
function detail() { // returns true while there is more to build
  const zoomed = cam.d < 900, rim = (c) => Math.hypot(Math.max(0, Math.abs(c.x - cam.x) - CHUNK / 2), Math.max(0, Math.abs(c.y - cam.y) - CHUNK / 2)), list = [];
  for (const c of chunks.values()) { if (!c.b || (!c.n && !c.job && !zoomed)) continue; const d = rim(c); if (cam.d > 1000 || d > 850) { if (c.n || c.job) dropDetail(c); } else if (!c.n && zoomed && d < 700 && frustum.intersectsSphere(c.b.geometry.boundingSphere)) list.push([d, c]); }
  if (!list.length) return false; const c = list.sort((a, b) => a[0] - b[0])[0][1]; if (!c.job) c.job = buildDetail(c.raw.filter((b) => !hidden.has(b)), kinds, turf); else if (c.job.step(7)) showDetail(c); return true;
}
// ---------- a city has more houses than a phone can hold: the ones near you stand, the rest are painted on the ground ----------
let stock = null; const FAR = 2150, HIGH = 250; // metres; and how high (0.1 m) a building has to be to show on the skyline from anywhere
function tend() { // one small piece of work for each frame: true while there is more to do
  if (!stock) return false; const up = cam.d > 3600, t0 = performance.now(), busy = touchedAt() < 400 ? 4 : 9; let best = null, bd = 1e9;
  for (const c of chunks.values()) { const d = Math.hypot(c.x - cam.x, c.y - cam.y); if (d > FAR + 520) { if (c.b || c.wip) fell(c); } else if (!up && d < FAR && !c.up) { if (d < bd) { bd = d; best = c; } } }
  if (!best) return false; const c = best;
  if (!c.wip) { const raw = c.raw.filter((b) => !hidden.has(b)); c.wip = { raw, i: 0, B: new Builder() }; }
  const w = c.wip; while (w.i < w.raw.length && performance.now() - t0 < busy) addBuilding(w.B, kinds, w.raw[w.i++]);
  if (w.i < w.raw.length) return true;
  if (w.raw.length) c.b = solid(w.B.mesh(bMat)); c.wip = null; c.up = true; if (c.far) c.far.visible = false;
  if (c.trees.length && !c.t) c.t = stock.tree(c); if (c.cars.length && !c.c) c.c = stock.car(c); hooks.stood && hooks.stood(c); dirty = true; return true;
}
function fell(c) { hooks.fell && hooks.fell(c); dropDetail(c); for (const k of ['b', 't', 'c']) if (c[k]) { scene.remove(c[k]); c[k].geometry.dispose(); c[k] = null; } c.wip = null; c.up = false; if (c.far) c.far.visible = true; dirty = true; }
const touchedAt = () => performance.now() - still;
// The block you live on or fight for: high-rises on it, and between it and you, sink into the street while you are close, so nothing hides behind them.
let low = null;
const sink = (x, y, r, d = 600) => { low = r ? [x, -y, r, d] : null; dirty = true; }; // d: how far you can pull back before they start to rise again
function sinking(dt) { // true while they are still moving
  const D = uni.duck.value; let to = low ? 1 - clamp((cam.d / low[3] - 1) * 1.7, 0, 1) : 0;
  if (low) { const r = low[2], s = r * 0.3 + 70, x = low[0] - Math.sin(cam.a) * s, z = low[1] + Math.cos(cam.a) * s; if (D.w > 0.03 && Math.hypot(x - D.x, z - D.y) > 240) to = 0; else D.set(x, z, r + 110, D.w); } // the old block stands up again first
  const e = to - D.w; if (Math.abs(e) < 0.004) { D.w = to; return e !== 0; } D.w += e * (1 - Math.exp(-dt / 190)); return true;
}
async function start() {
  let first = null; const city = CITY && (await CITY);
  if (city) city.progress((f) => fill(f * 0.8)); else first = new Promise((res) => loadTile(farTile, file('g/far.webp'), () => { bump('ground'); res(); }));
  const ground = first || new Promise((res) => { const m = mids[mids.length >> 1]; loading++; loadTile(m, '', () => { loading--; bump('ground'); res(); }); });
  const [near, tf, bd, sc, pl] = await Promise.all([...['near', 'turf', 'buildings', 'scatter'].map((k) => mapData(k).then((v) => { if (!city) bump(k); return v; })), TOWN.place ? mapData('place') : null]), Q = sc.q || 5; // Q: how many steps to the metre trees and cars are packed in
  if (pl) { setPlace(pl); pins = pl.pins || []; }
  const sharp = new Set(near);
  for (const k of near) { const [i, j] = k.split('_').map(Number); const t = groundTile(MIN + i * CHUNK, MIN + j * CHUNK, CHUNK, 2); t.mesh.material.uniforms.rim.value.set(...[[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].map(([a, b]) => +!sharp.has(`${a}_${b}`))); t.url = file(`g/n_${k}.webp`); nears.push(t); }
  buildTurf(tf); kinds = bd.kinds;
  for (const b of bd.buildings) chunk(b[6][0] / 10, b[6][1] / 10).raw.push(b);
  if (city) {
    for (let T = sc.trees, o = 0; o < T.length; o += 4) chunk(T[o], T[o + 1]).trees.push(T[o], -T[o + 1], Math.floor(rand(T[o], T[o + 1]) * 4) + (T[o + 3] ? 8 : 0), T[o + 2]);
    for (let C = sc.cars, o = 0; o < C.length; o += 4) { const x = C[o], y = C[o + 1], c = chunk(x, y); c.cars.push(x, -y, C[o + 2] + (rand(x, y) > 0.5 ? Math.PI : 0), rand(y, x) > 0.52 ? 1 : 0); c.ccol.push(...sc.tone[C[o + 3]]); }
  } else {
  const T = new DataView(bytes(sc.trees)); for (let o = 0; o < T.byteLength; o += 6) { const x = T.getInt16(o, true) / Q, y = T.getInt16(o + 2, true) / Q, k = T.getUint8(o + 5); chunk(x, y).trees.push(x, -y, Math.floor(rand(x, y) * 4) + (k ? 8 : 0), T.getUint8(o + 4) / 30); }
  const C = new DataView(bytes(sc.cars)); for (let o = 0; o < C.byteLength; o += 8) { const x = C.getInt16(o, true) / Q, y = C.getInt16(o + 2, true) / Q, c = chunk(x, y); c.cars.push(x, -y, (C.getUint8(o + 4) / 255) * Math.PI + (rand(x, y) > 0.5 ? Math.PI : 0), rand(y, x) > 0.52 ? 1 : 0); c.ccol.push(C.getUint8(o + 5), C.getUint8(o + 6), C.getUint8(o + 7)); } }
  bMat = new THREE.ShaderMaterial({ vertexShader: bVert, fragmentShader: bFrag, uniforms: uni, ...SOLID, side: THREE.DoubleSide });
  const atlas = loader.load('trees.webp', () => { dirty = true; }); atlas.colorSpace = THREE.NoColorSpace;
  const tMat = new THREE.ShaderMaterial({ vertexShader: treeVert, fragmentShader: treeFrag, uniforms: { ...uni, map: { value: atlas } }, ...SOLID, side: THREE.DoubleSide });
  const cMat = new THREE.ShaderMaterial({ vertexShader: carVert, fragmentShader: carFrag.replace('MOVING', '0.'), uniforms: uni, ...SOLID, side: THREE.DoubleSide }), cGeo = carGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  const inst = (base, attrs, mat, c, r) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const [k, a] of attrs) g.setAttribute(k, a); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.x, 5, -c.y), r); return solid(new THREE.Mesh(g, mat)); };
  const treeMesh = (c) => inst(quad, [['inst', new THREE.InstancedBufferAttribute(new Float32Array(c.trees), 4)]], tMat, c, 390), carMesh = (c) => inst(cGeo, [['inst', new THREE.InstancedBufferAttribute(new Float32Array(c.cars), 4)], ['icol', new THREE.InstancedBufferAttribute(new Uint8Array(c.ccol), 3, true)]], cMat, c, 390);
  let t0 = performance.now(); await ground;
  const list = [...chunks.values()].sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y) - Math.hypot(b.x - cam.x, b.y - cam.y));
  markers(bMat, pl); fx = createFx({ scene, uni, cam, solid, SOLID, haze: HAZE_GLSL, carVert, carFrag, carGeometry, buildings: bd.buildings, kinds, rand }); fx.load().then(() => { dirty = true; }); look = createLook({ uni, cam, renderer, scene, solid, SOLID, bMat, chunks, hidden });
  if (CITY) middle = (await CITY).mid; ground2 = SKY.skirt({ THREE, scene, uni, haze: HAZE_GLSL, noise: NOISE_GLSL, mid: () => middle });
  if (!window.pcwDrop) $('load').hidden = true; ready = true; dirty = true; showLabels(); // pcwDrop: you are coming down from the globe, and its last picture stays up until the map is there (globe.js)
  if (city) {
    for (const c of list) { const L = c.raw.filter((b) => b[2] > HIGH); if (!L.length) continue; const B = new Builder(); for (const b of L) addBuilding(B, kinds, b); c.far = solid(B.mesh(bMat)); if (performance.now() - t0 > 12) { await new Promise((r) => setTimeout(r)); t0 = performance.now(); } }
    stock = { tree: treeMesh, car: carMesh }; look.stale(); dirty = true;
    await new Promise((r) => { const go = () => (chunkAt(cam.x, cam.y) ? r() : setTimeout(go, 30)); go(); }); // the houses right around you first
    setTimeout(() => paintFar().catch((e) => console.warn('far', e)), 250);
  } else for (const c of list) { // nearest streets first, without freezing the phone
    if (c.raw.length) buildChunk(c);
    if (c.trees.length) c.t = treeMesh(c);
    if (c.cars.length) c.c = carMesh(c);
    c.trees = c.cars = c.ccol = null; dirty = true;
    look.stale(); if (performance.now() - t0 > 12) { await new Promise((r) => setTimeout(r)); t0 = performance.now(); }
  }
  window.pcwSetMood = setMood; hooks.ready && hooks.ready(); window.pcwReady = true;
}
const chunkAt = (x, y) => { const c = chunks.get(key(x, y)); return !c || !c.raw.length || c.up; };
function stoop(B) { // a landmark over 50 m sinks with the towers round it
  let hi = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const P = B.p; for (let i = 0; i < P.length; i += 3) { hi = Math.max(hi, P[i + 1]); x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
  if (hi < 50) return; const x = Math.round(((x0 + x1) / 2 + 8192) * 4), z = Math.round(((z0 + z1) / 2 + 8192) * 4); B.m = []; for (let i = 0; i < P.length; i += 3) B.m.push(x, z);
}
function markers(mat, pl) { for (const f of HERE === 'lloyd' ? [buildMarkers] : [...landmarks(HERE, pl?.bridges), ...(pl?.marks || [])]) { const B = new Builder(); f(B); if (CITY) stoop(B); const m = solid(B.mesh(mat)); if (f.ice != null) { season.push([m, f.ice]); m.visible = f.ice === mood.s > 0.35; } } } // one mesh each: out of sight costs nothing

// ---------- camera ----------
const cam = { x: TOWN.cam[0], y: TOWN.cam[1], d: TOWN.cam[2], a: 0 }, goal = { ...cam }, vel = { x: 0, y: 0 }; let ready = false, size = { w: 1, h: 1 };
export const lim = { min: 170, max: 5600 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function tidy(c) { c.d = clamp(c.d, lim.min, lim.max); const e = Math.max(0.35, 1 - c.d / 9000); c.x = clamp(c.x, TOWN.edge[0] * e, TOWN.edge[2] * e); c.y = clamp(c.y, TOWN.edge[1] * e, TOWN.edge[3] * e); }
function place() {
  const tilt = SKY.lean(cam.d), h = Math.sin(tilt) * cam.d, b = Math.cos(tilt) * cam.d;
  camera.position.set(cam.x - Math.sin(cam.a) * b, h, -cam.y + Math.cos(cam.a) * b); camera.lookAt(cam.x, 0, -cam.y);
  if (hooks.jolt > 0.01) { const t = performance.now() / 1000, j = hooks.jolt * hooks.jolt * cam.d * 0.009; camera.position.x += Math.sin(t * 71) * j; camera.position.z += Math.sin(t * 83 + 1) * j; } // a big blast shakes the ground (raid-art.js says how hard)
  camera.near = cam.d * 0.2; camera.far = cam.d * 5 + 500; camera.fov = SKY.lens(cam.d, size.w, size.h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  uni.hazeK.value = 1 / (cam.d * 1.5 + 2600); uni.wide.value = clamp((cam.d - 900) / 2500, 0, 1);
  uni.town.value = 1 - SKY.ramp(cam.d, 15e3, 36e3); uni.rise.value = 1 - SKY.ramp(cam.d, 8e3, 26e3);
}
function resize() {
  size = { w: innerWidth, h: innerHeight }; renderer.setPixelRatio(dpr * part); renderer.setSize(size.w, size.h, false); camera.aspect = size.w / size.h; dirty = true;
}
SKY.lend({ THREE, renderer }); SKY.onTile(() => { dirty = true; });
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function groundAt(px, py) { ray.setFromCamera({ x: (px / size.w) * 2 - 1, y: 1 - (py / size.h) * 2 }, camera); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: -hit.z } : null; }
function flyTo(p) { vel.x = vel.y = 0; Object.assign(goal, { x: p.x, y: p.y, d: p.d }); tidy(goal); dirty = true; if (falling) glide(); }
// coming down out of the sky over a town whose map has only just opened: whatever the game wants to show first, it gets there in one long glide
let falling = 0, slide = null;
function glide(ms = 2600) { slide = { from: { ...cam }, t: 0, ms, hands }; }
export function fall(q) { Object.assign(cam, q); Object.assign(goal, cam); falling = 1; slide = null; dirty = true; } // hang in the air where the globe left off
fall.go = () => { if (falling) { falling = 2; if (slide) slide.from = { ...cam }; } }; // and down
export const tame = (p) => { const c = { ...p }; tidy(c); return c; };

export let hands = 0; // goes up whenever somebody moves the map themselves
const ptr = new Map(); let grip = null, moved = 0, downAt = 0, lastMove = 0;
function regrip() {
  const v = [...ptr.values()]; if (!v.length) { grip = null; return; }
  const m = mid(v); Object.assign(goal, cam); place(); grip = { n: v.length, g: groundAt(m.x, m.y), span: v[1] ? Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) : 0, ang: v[1] ? Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x) : 0, d: cam.d, a: cam.a };
}
const mid = (v) => (v[1] ? { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2 } : v[0]);
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); if (!ptr.size) { moved = 0; downAt = performance.now(); } else moved = Math.max(moved, 7); if (!ptr.size) held = !!(hooks.grab && hooks.grab(e.clientX, e.clientY)); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); vel.x = vel.y = 0; regrip(); }); let held = false; export function hold() { held = true; moved = 99; } // the finger now belongs to the game, not the map
canvas.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId); if (!p || !grip) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY; if (held && ptr.size === 1) { hooks.move(p.x, p.y); moved = 99; return; } if (moved < 7) return; hands++;
  const v = [...ptr.values()], ox = cam.x, oy = cam.y;
  if (p.b === 2) { cam.a += dx * 0.006; cam.d = clamp(cam.d * (1 + dy * 0.004), lim.min, lim.max); }
  else {
    if (v.length > 1) { const s = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y), a = Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x); cam.d = clamp((grip.d * grip.span) / Math.max(20, s), lim.min, lim.max); if (hooks.far && (grip.d * grip.span) / Math.max(20, s) > lim.max * 1.03) { hooks.far(9); if (!grip) return; } let da = a - grip.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > 0.12 || grip.twist) { if (!grip.twist) { grip.twist = true; grip.off = da; } cam.a = grip.a - (da - grip.off); } }
    place(); const m = mid(v), g = groundAt(m.x, m.y); if (g && grip.g) { cam.x += grip.g.x - g.x; cam.y += grip.g.y - g.y; }
  }
  tidy(cam); const now = performance.now(), dt = Math.max(8, now - lastMove); lastMove = now; if (v.length === 1) { vel.x = vel.x * 0.6 + ((cam.x - ox) / dt) * 0.4; vel.y = vel.y * 0.6 + ((cam.y - oy) / dt) * 0.4; }
  Object.assign(goal, cam); dirty = true;
});
// fingers that are on the screen while the globe takes over go on over there, and the other way round
export const give = () => { const L = [...ptr].map(([id, p]) => [id, { x: p.x, y: p.y }]); ptr.clear(); grip = null; vel.x = vel.y = 0; return L; };
export const take = (L) => { for (const [id, p] of L) { try { canvas.setPointerCapture(id); ptr.set(id, { ...p, b: 0 }); } catch { /* lifted just now */ } } moved = 99; held = false; if (ptr.size) regrip(); };
function up(e) { if (!ptr.delete(e.pointerId)) return; if (!ptr.size) { if (moved < 7 && performance.now() - downAt < 500 && e.type === 'pointerup') tap(e.clientX, e.clientY); if (performance.now() - lastMove > 70) vel.x = vel.y = 0; } else vel.x = vel.y = 0; regrip(); }
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); hands++; const g = groundAt(e.clientX, e.clientY), k = Math.exp(clamp(e.deltaY, -120, 120) * 0.0022), d = clamp(goal.d * k, lim.min, lim.max), f = d / goal.d; if (g) { goal.x = g.x + (goal.x - g.x) * f; goal.y = g.y + (goal.y - g.y) * f; } goal.d = d; tidy(goal); dirty = true; if (e.deltaY > 0 && goal.d > lim.max * 0.995 && hooks.far) hooks.far(Math.min(120, e.deltaY) / 100); }, { passive: false });
addEventListener('keydown', (e) => { const s = goal.d * 0.12, c = Math.cos(goal.a), n = Math.sin(goal.a), k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (e.target !== document.body && e.target !== canvas) return; if (k) { goal.x += (k[0] * c + k[1] * n) * s; goal.y += (k[1] * c - k[0] * n) * s; } else if (e.key === '+' || e.key === '=') goal.d /= 1.25; else if (e.key === '-') goal.d *= 1.25; else if (e.key === 'Escape') select(-1); else return; hands++; tidy(goal); dirty = true; });

// ---------- card ----------
let picked = -1;
function tap(px, py) { if (hooks.tap && hooks.tap(px, py)) return; const g = groundAt(px, py); if (!g || !turf) return; const z = -g.y; select(turf.tiles.findIndex((t) => inside(t.ring, g.x, z, 0))); }
function select(i) {
  picked = i; uni.pick.value = i; dirty = true; $('card').hidden = i < 0; if (i < 0) return;
  const t = turf.tiles[i], o = OWNERS[ownerOf[i]];
  $('c-title').textContent = t.name;
  $('c-owner').textContent = o ? o.name : 'Nobody yet'; $('c-dot').style.background = o ? `#${o.color.toString(16).padStart(6, '0')}` : '#8b9499';
  hooks.card && hooks.card(i);
}
$('c-x').onclick = () => select(-1);
$('b-turf').onclick = (e) => { uni.tint.value = uni.tint.value ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', !!uni.tint.value); dirty = true; };
$('b-names').onclick = (e) => { const off = document.body.classList.toggle('nonames'); e.currentTarget.setAttribute('aria-pressed', !off); };

$('b-north').onclick = () => { cam.a = Math.atan2(Math.sin(cam.a), Math.cos(cam.a)); goal.a = 0; dirty = true; };
for (const p of PLACES) { const b = document.createElement('button'); b.textContent = p.name; b.onclick = () => flyTo(p); $('go').append(b); }

// ---------- names on the map ----------
const labels = [];
function showLabels() {
  const add = (txt, x, y, cls, lo, hi, rank) => { const e = document.createElement('div'); e.className = cls; e.textContent = txt; $('names').append(e); labels.push({ e, x, y, lo, hi, rank, on: null, w: e.offsetWidth }); };
  for (const [n, x, y] of pins) add(n, x, y, 'pin', 0, 2600, 0);
  for (const s of turf.sections) if (s.b > 60) add(s.name, s.c[0] / 10, s.c[1] / 10, 'sec', 1300, 1e9, 1e5 - s.b);
  labels.sort((a, b) => a.rank - b.rank);
}
const v3 = new THREE.Vector3();
function layoutLabels() {
  const used = [];
  for (const l of labels) {
    let on = cam.d >= l.lo && cam.d < l.hi, x, y;
    if (on) { v3.set(l.x, l.rank ? 0 : 14, -l.y).project(camera); x = ((v3.x + 1) / 2) * size.w; y = ((1 - v3.y) / 2) * size.h; // keep clear of the edges and buttons
      on = x - l.w / 2 > 10 && x + l.w / 2 < size.w - 10 && y > 30 && y < size.h - 8 && !hooks.zones.some((z) => x + l.w / 2 > z[0] && x - l.w / 2 < z[2] && y > z[1] && y - 26 < z[3]) && !used.some((u) => Math.abs(u.x - x) < (u.w + l.w) / 2 && Math.abs(u.y - y) < 28); }
    if (on) { used.push({ x, y, w: l.w }); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
    if (on !== l.on) { l.e.style.opacity = on ? 1 : 0; l.on = on; }
  }
}

// ---------- streaming and drawing ----------
const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(); let loading = 0;
function stream(now) {
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); const E = camera.position;
  const see = (t) => frustum.intersectsSphere(sph.set(v3.set(t.x, 0, -t.y), t.size * 0.72)), dist = (t) => Math.hypot(t.x - E.x, E.y, -t.y - E.z);
  const run = (list, keep, reach) => {
    const want = list.filter((t) => { t.d = dist(t); t.want = t.d < reach && see(t); if (t.want) t.used = now; return t.want; }).sort((a, b) => a.d - b.d).slice(0, keep);
    for (const t of want) if (!t.state && loading < 6 && !(t.retry > now)) { loading++; loadTile(t, t.url, () => { loading--; }); }
    const have = list.filter((t) => t.state === 2); if (have.length > keep + 4) for (const t of have.filter((q) => !want.includes(q)).sort((a, b) => a.used - b.used).slice(0, have.length - keep - 4)) { for (const k of ['map', 'info']) { t.mesh.material.uniforms[k].value.dispose(); t.mesh.material.uniforms[k].value = null; } t.mesh.visible = false; t.mesh.material.uniforms.fade.value = 0; t.state = 0; }
    let fading = false; for (const t of have) { const u = t.mesh.material.uniforms.fade; if (u.value < 1) { u.value = Math.min(1, (now - t.born) / 260); fading = true; } } return fading;
  };
  const sky = CITY && cam.d > 3600; if (CITY) for (const t of nears) if (t.state === 2) t.mesh.visible = !sky; // from high up only the wide pictures, they have the roofs in them
  const a = run(mids, 14, 9000), b = !sky && run(nears, 18, 1900); farTile.mesh.material.uniforms.fade.value = 1;
  // paint each piece of ground once: a layer hidden by a finished sharper one is skipped
  const done = (t) => t.state === 2 && t.mesh.material.uniforms.fade.value >= 1; let open = false;
  for (const m of mids) { const seen = see(m); if (seen && !done(m)) open = true; if (m.state !== 2) continue; let n = 0, ok = true; for (const t of nears) if (Math.abs(t.x - m.x) < 1024 && Math.abs(t.y - m.y) < 1024) { n++; if (!done(t) && see(t)) { ok = false; break; } } m.mesh.visible = !(ok && n === 16); }
  const all = inTown(), more = ground2 && ground2.step(cam.d, !all, now); farTile.mesh.visible = farTile.state === 2 && uni.town.value > 0 && (open || !all);
  for (const c of chunks.values()) { const d = Math.hypot(c.x - E.x, E.y, -c.y - E.z); if (c.b) c.b.visible = d < 6500 && !c.n && !sky; if (c.far) c.far.visible = (sky || !c.b) && uni.rise.value > 0; if (c.t) c.t.visible = d < 5200 && !sky; if (c.c) c.c.visible = d < 1250; } // from high up a city is all paint, apart from its towers
  return (CITY && tend()) || detail() || a || b || more;
}
const inTown = () => [[0, 0], [size.w, 0], [0, size.h], [size.w, size.h]].every(([x, y]) => { const g = groundAt(x, y); return g && Math.abs(g.x) < HALF - 1100 && Math.abs(g.y) < HALF - 1100; }); // the edge itself melts into the satellite's picture
let ground2 = null, middle = [0, 0];
export let look = null; let last = 0, slow = 0, frames = 0, fx = null, drawn = 0, touched = 0;
for (const e of ['pointerdown', 'wheel', 'keydown']) addEventListener(e, () => { touched = performance.now(); }, { passive: true, capture: true });
function frame(now) {
  requestAnimationFrame(frame); if (!ready || hooks.paused || hooks.away) return; const dt = Math.min(slide ? 150 : 50, now - last); last = now;
  if (falling === 1) dirty = true; else if (slide) { // height by height, and sideways only as far as you have come down
    const q = slide; q.t = Math.min(1, q.t + dt / q.ms); const k = q.t * q.t * (3 - 2 * q.t), d = Math.exp(Math.log(q.from.d) + (Math.log(goal.d) - Math.log(q.from.d)) * k), m = Math.abs(goal.d - q.from.d) > 500 ? (q.from.d - d) / (q.from.d - goal.d) : k;
    cam.x = q.from.x + (goal.x - q.from.x) * m; cam.y = q.from.y + (goal.y - q.from.y) * m; cam.a = q.from.a + (goal.a - q.from.a) * k; cam.d = d; dirty = true; if (q.t >= 1 || ptr.size || hands !== q.hands) { slide = null; falling = 0; if (ptr.size) Object.assign(goal, cam); }
  } else if (!ptr.size) {
    if (Math.hypot(vel.x, vel.y) * 16 > cam.d * 0.0004) { cam.x += vel.x * dt; cam.y += vel.y * dt; const f = Math.exp(-dt / 260); vel.x *= f; vel.y *= f; tidy(cam); goal.x = cam.x; goal.y = cam.y; dirty = true; }
    const k = 1 - Math.exp(-dt / 170); let far = 0; for (const q of ['x', 'y', 'd', 'a']) { const e = goal[q] - cam[q]; if (Math.abs(e) > (q === 'a' ? 0.001 : cam.d * 0.0004)) { cam[q] += e * k; far = 1; } } if (far) dirty = true;
  }
  if (moodStep(dt)) dirty = true; if (CITY && sinking(dt)) dirty = true;
  // traffic, steam and swaying trees alone never need more than 30 frames a second (15 when nobody has touched the map for two minutes)
  if (part < 1 && now - still > 180) dirty = true;
  if (!dirty && picked < 0 && !loading && !(uni.goal.value >= 0 && now - drawn >= 40) && !(fx && fx.busy() && now - drawn > (now - touched > 120000 ? 64 : 31))) return; uni.time.value = (now / 1000) % 3600; uni.flash.value = Math.max(0, uni.flash.value - dt / 450); draw(now);
  // step the resolution down if this phone can't keep up, rather than stutter
  // While the map moves on a slow machine it is drawn a little softer, and sharp again the moment it stops.
  const spot = cam.x + cam.y * 3.1 + cam.d * 7.7 + cam.a * 997, went = Math.abs(spot - at) > 1e-6; at = spot; if (went) still = now; const moving = went || now - still < 180;
  if (moving && !fresh) { slow = slow * 0.9 + dt * 0.1; if (++frames > 10 && slow > 24 && !lite.value) { goLight(scene); slow = 16; frames = 0; } else if (frames > 10 && slow > 24 && soft > 0.5) { // first drop the fine detail, then the sharpness
    soft = Math.max(0.5, soft - 0.15); slow = 16; frames = 0; } } fresh = !moving;
  const want = moving ? soft : 1; if (want !== part) { part = want; resize(); draw(now); }
}
let soft = 1, part = 1, still = 0, fresh = true, at = 0;
function draw(now, bare = false) { dirty = false; place(); fx && fx.step(Math.min(120, now - drawn), hooks.hush); look && look.step(); drawn = now; if (stream(now)) dirty = true; renderer.render(scene, camera); if (bare) return; layoutLabels(); hooks.drawn && hooks.drawn(now); $('b-north').style.setProperty('--r', `${(-cam.a * 180) / Math.PI}deg`); }
// the globe has the wheel: the map draws one picture of itself from there, without its names. True when it has more to show by the next one
export function paint(now, q) { if (moodStep(40)) dirty = true; Object.assign(cam, q); Object.assign(goal, cam); vel.x = vel.y = 0; slide = null; uni.time.value = (now / 1000) % 3600; draw(now, true); return dirty || loading > 0; }
export const restless = () => dirty || loading > 0;
export const calm = () => { part = 1; resize(); }; // full sharpness, before somebody else draws
export const where = () => middle; // the middle of this map, in metres from the town's own zero (sky.js, frame)
canvas.addEventListener('webglcontextrestored', () => { dirty = true; });
addEventListener('resize', resize); resize(); tidy(cam); light();
const redraw = () => { dirty = true; };
export { THREE, renderer, Builder, addBuilding, inside, scene, camera, cam, chunks, chunk, hidden, buildChunk, setOwner, setLand, flyTo, groundAt, select, redraw, ray, uni, setMood, getMood, sink };
export const world = { get turf() { return turf; }, get bMat() { return bMat; }, get kinds() { return kinds; }, get picked() { return picked; }, get size() { return size; }, owner: (i) => ownerOf[i] };
window.pcw = { scene, camera, redraw, owner: (i) => ownerOf[i], cam, goal, draw, uni, renderer, stop() { ready = false; }, idle: () => !loading && !dirty, places: PLACES, select, turf: () => turf, setMood, getMood, fx: () => fx };
requestAnimationFrame(frame);
start().catch((e) => { console.error(e); stuck(); });

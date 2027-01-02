// The way between your street and the sky. One camera for all of it: the map (map.js) draws the low part, the globe (globe.js) the high part, and where they meet both show
// the same ground from the same spot. Asked for by Sawyer, Jan 1, 2027: "keep zooming down into that map... slowly start to see the city pop up."
// The ground round a town: Copernicus Sentinel-2 (the satellites of the European Union), in the colours of the globe. Its lights at night are the game's own street lamps.
import { TOWNS, id } from './towns.js';
export const KM = 6371, // the Earth, in kilometres
  R = 6371e3, // and in metres
  TOP = 10500, // as far up as the town map goes, in metres from the camera to the ground
  SEAM = [44e3, 56e3], // the map is laid over the globe between these two
  B = 48e3, // half the size of the wide picture round a town, in metres
  C = 12e3; // and of the close one
const { PI, atan, exp, log, max, min, tan } = Math,
  clip = (v, a, b) => (v < a ? a : v > b ? b : v),
  soft = (t) => ((t = clip(t, 0, 1)), t * t * (3 - 2 * t));
export const ramp = (d, a, b) => soft(log(d / a) / log(b / a)); // 0 at a metres up, 1 at b, every doubling the same
// how steep the camera looks down: over its shoulder in the streets, straight down from the sky
export const lean = (d) => (d <= TOP ? 45 + 9 * clip((d - 1500) / 4000, 0, 1) : 54 + 36 * ramp(d, TOP, 15e4)) * (PI / 180);
// how wide it looks, in degrees from top to bottom. A phone held upright sees more in the streets
export const lens = (d, w = innerWidth, h = innerHeight) => {
  const a = w > h ? 30 : clip((2 * atan(tan((13 * PI) / 180) / (w / h)) * 180) / PI, 30, 46);
  return a + (30 - a) * ramp(d, 2e4, 5e5);
};
// the middle of a town's pictures on Earth, and of its map: metres there = degrees here
export const SPOT = { lloyd: [-110.005, 53.278], fortmac: [-111.38, 56.727], calgary: [-114.07, 51.045], edmonton: [-113.49, 53.545], country: TOWNS.country.city.mid };
export const scale = (lat) => [111320 * Math.cos((lat * PI) / 180), 111260];
export const frame = (k = id) => {
  const t = TOWNS[k],
    c = t.city || t.geo;
  return { lon: c.lon, lat: c.lat, kx: c.kx || scale(c.lat)[0], ky: c.ky || scale(c.lat)[1] };
};
export const box = (k = id) => {
  // where the middle of those pictures lies, in metres from the middle of the map (of a city: from its own zero)
  const f = frame(k);
  return [(SPOT[k][0] - f.lon) * f.kx, (SPOT[k][1] - f.lat) * f.ky];
};
// the same ground in both worlds. c: the colour in the picture, day: 0 night, 1 day, sn: how much snow lies there, lamp: street light, s: how high the sun stands
export const LAND = `vec3 winter(vec3 c,float sn){ if(sn<.004) return c; float l=dot(c,vec3(.30,.59,.11)), w=smoothstep(.03,.20,c.b-max(c.r,c.g)), m=max(c.r,max(c.g,c.b)), u=(1.-smoothstep(.22,.34,(m-min(c.r,min(c.g,c.b)))/max(m,.05)))*smoothstep(.36,.50,l); // u: streets and roofs, which are ploughed, driven on and warm
  float k=smoothstep(.17,.38,l)*(1.-w)*(1.-.62*u); c=mix(c*(1.-.46*u*sn),vec3(.735,.785,.865)*(.74+.62*l),k*sn*.94); return mix(c,vec3(.56,.66,.76),w*sn*.90); }
  vec3 land(vec3 c,float day,float sn,float lamp,float s){ c=winter(c,sn);
  return c*1.06*mix(vec3(.30,.38,.60),vec3(.80+.28*max(s,0.)),day)+vec3(1.,.74,.36)*lamp*(1.-day); }`;

// ---------- pictures: shared by the map and the globe, thrown away once nobody has looked at them for a while ----------
let T = null, // three.js and the renderer, lent by the map
  small = false;
const had = new Map();
export const lend = (q) => ((T = q), (small = min(screen.width, screen.height) < 600 || (navigator.deviceMemory || 8) < 4));
export async function load(f, w = 0, h = w) {
  const r = await fetch(f);
  if (!r.ok) throw new Error(f);
  const b = await r.blob();
  let m = null;
  if (w) m = await createImageBitmap(b, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }).catch(() => null);
  m ||= await createImageBitmap(b);
  const { THREE, renderer } = T,
    t = new THREE.Texture(m);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  await new Promise((ok) => requestAnimationFrame(ok)); // one to a frame, so the flight never stands still
  renderer.initTexture(t);
  return t;
}
export function tile(k, n) {
  // n: b wide, c close, n its lights, r the whole region. null until it is there
  const key = n === 'r' ? 'r' : `${k}-${n}`;
  let q = had.get(key);
  if (!q) {
    had.set(key, (q = { t: null, at: 0, used: 0, sad: 0 }));
    const f = n === 'r' ? 'sky-region.webp' : `${TOWNS[k].dir}sky-${n}.webp`,
      go = () => {
        q.busy = true;
        (k === 'country' && n !== 'r' ? (n === 'b' ? around(k) : new Promise(() => {})) : small && n !== 'n' ? load(f, n === 'r' ? 2048 : 1024) : load(f)).then(
          (t) => ((q.t = t), (q.at = performance.now()), hear.forEach((f) => f())),
          () => ((q.sad = performance.now()), hear.forEach((f) => f())),
        ).finally(() => (q.busy = false));
      };
    q.go = go;
    go();
  } else if (!q.t && !q.busy && performance.now() - q.sad > 5000) q.go(); // no signal a moment ago
  q.used = performance.now();
  return q.t ? q : null;
}
async function around(k) {
  // the country has no picture of its own for every spot: the same ground out of the picture of the whole region
  const r = await fetch('sky-region.webp');
  if (!r.ok) throw new Error('region');
  const m = await createImageBitmap(await r.blob()),
    c = document.createElement('canvas'),
    g = c.getContext('2d'),
    [lon, lat] = SPOT[k],
    f = frame(k),
    w = B / f.kx,
    h = B / f.ky,
    N = (c.width = c.height = 1024),
    sx = N / (2 * w), // dots to a degree
    sy = N / (2 * h);
  g.fillStyle = '#6a7352';
  g.fillRect(0, 0, N, N);
  g.imageSmoothingQuality = 'high';
  g.drawImage(m, (-117.5 - lon + w) * sx, (lat + h - 58.2) * sy, 16 * sx, 8.6 * sy);
  m.close();
  const { THREE, renderer } = T,
    t = new THREE.Texture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  renderer.initTexture(t);
  return t;
}
const hear = new Set(); // who wants to know when one has come
export const onTile = (f) => hear.add(f);
export const shown = (q, now = performance.now()) => (q ? clip((now - q.at) / 500, 0, 1) : 0); // they fade in
export function sweep(all = false) {
  // what has not been on the screen for a minute goes; the town you are in keeps its own
  const now = performance.now();
  for (const [k, q] of had)
    if (q.t && !k.startsWith(`${id}-`) && (all || now - q.used > 60000)) {
      q.t.image.close?.();
      q.t.dispose();
      had.delete(k);
    }
}

// ---------- the ground round the town, on the map ----------
export function skirt({ THREE, scene, uni, haze, noise, mid }) {
  const U = { ...uni, wideT: { value: null }, closeT: { value: null }, lampT: { value: null }, have: { value: new THREE.Vector3() }, box: { value: new THREE.Vector2() }, high: { value: 0 }, sunH: { value: 0.5 } },
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * B, 2 * B).rotateX(-PI / 2),
      new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: `uniform sampler2D wideT,closeT,lampT; uniform vec3 have; uniform vec2 box; uniform float high,sunH; varying vec3 vP; ${haze} ${noise} ${LAND}
void main(){ vec2 q=vec2(vP.x-box.x,-vP.z-box.y), b=vec2(q.x,-q.y)/${(2 * B).toFixed(1)}+.5, c=vec2(q.x,-q.y)/${(2 * C).toFixed(1)}+.5; vec2 e=min(b,1.-b), f=min(c,1.-c);
float kb=smoothstep(0.,.05,min(e.x,e.y))*have.x, kc=smoothstep(0.,.10,min(f.x,f.y)); vec3 p=vec3(.40,.47,.33); p=mix(p,texture2D(wideT,b).rgb,kb); p=mix(p,texture2D(closeT,c).rgb,kc*have.y);
float all=max(kb,kc*have.y), lamp=texture2D(lampT,c).r*kc*have.z; float day=1.-night;
vec3 far=land(p,day,snow,lamp*1.15,sunH); // the way the globe shows it
float l=dot(p,vec3(.30,.59,.11)); vec3 g=p*(1.+(n(vP.xz*.011)+n(vP.xz*.045)*.5-.75)*.10)*.92/(1.+.45*l*l); g=winter(g,snow);
vec3 low=air(g*(amb+sunC)+vec3(1.32,.88,.46)*lamp*night*.55,vP); gl_FragColor=vec4(mix(haze,mix(low,far,high),all),1.); }`,
        depthWrite: false,
        depthTest: false,
        transparent: true,
      }),
    ),
    [x, y] = box();
  m.renderOrder = -1;
  m.frustumCulled = false;
  m.visible = false;
  const at = () => {
    const o = mid();
    U.box.value.set(x - o[0], y - o[1]);
    m.position.set(x - o[0], 0, -(y - o[1]));
  };
  scene.add(m);
  return {
    step(d, seen, now) {
      // seen: the edge of the town is on the screen. true: not finished yet, draw again
      m.visible = false;
      if (!seen) return false;
      at();
      const c = tile(id, 'c'),
        b = d > 6000 ? tile(id, 'b') : had.get(`${id}-b`)?.t ? had.get(`${id}-b`) : null,
        n = uni.night.value > 0.02 && d > 7000 ? tile(id, 'n') : null,
        v = U.have.value;
      v.set(shown(b, now), shown(c, now), shown(n, now));
      if (!b && !c) return false;
      U.wideT.value = (b || c).t;
      U.closeT.value = (c || b).t;
      U.lampT.value = n ? n.t : null;
      U.high.value = ramp(d, 13e3, 4e4);
      m.visible = true;
      return (b && v.x < 1) || (c && v.y < 1) || (n && v.z < 1);
    },
    sun: (h) => (U.sunH.value = h),
  };
}

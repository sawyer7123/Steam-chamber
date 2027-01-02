// The globe: from your street up into the sky, the whole Earth to spin, and down again into any of the towns without a break. Asked for by Sawyer, Jan 1, 2027.
// Colours: NASA's Blue Marble and Black Marble. Hills, lakes, borders and names: Natural Earth, all in the public domain. Alberta and the towns up close: see sky.js.
// It is drawn by the map's own renderer. Close to the ground the map itself draws (map.js, paint), high up the Earth in here does, and in between one lies over the other.
import { THREE, cam as below, fall, flyTo, give, grade, hooks, paint, redraw, renderer, restless, take, uni as ground, where as middle } from './map.js';
import { SHOWN, TOWNS, id } from './towns.js';
import { KM, LAND, R, SEAM, SPOT, TOP, B as WIDE, C as CLOSE, frame as grid, lean, lens, load as picture, onTile, ramp, scale, shown, sweep, tile } from './sky.js';
import * as folk from './who.js';
const { PI, abs, atan2, cos, exp, hypot, log, max, min, sin, sqrt, tan } = Math,
  RAD = PI / 180,
  LOW = 0.14, // as close as it goes where there is no town to land in, in Earth radii above the ground
  NEAR = 230, // kilometres round a town from where zooming in brings you to it
  GO = 12900, // metres above another town where its own map takes over
  FOV = 30;
const SIDE = { lloyd: 'e', fortmac: 'n', calgary: 's', edmonton: 'w', country: 'e' }; // which side a town's name hangs on, so that four names never cover each other from far up
const clip = (v, a, b) => (v < a ? a : v > b ? b : v),
  ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180,
  at = (lon, lat, r = 1, v = new THREE.Vector3()) => v.set(cos(lat * RAD) * sin(lon * RAD) * r, sin(lat * RAD) * r, cos(lat * RAD) * cos(lon * RAD) * r),
  wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

let G, // game.js
  box = null,
  on = false,
  busy = false, // flying in or out: nothing to press
  V = { lon: -111, lat: 54, h: 2, a: 0 }, // where we hang: above which place, how far up, and how the map was turned
  want = 0, // how far up the wheel wants to be; we glide there
  hold = null, // the place under the mouse, which stays under it
  close1 = id, // the town nearest to us
  away = 0, // and how many kilometres it is from the middle of the screen
  vel = { lon: 0, lat: 0 },
  trip = null,
  sel = id,
  W = 1,
  H = 1,
  up = 0, // from far up the middle of the globe lies this many pixels above the middle of the screen, to leave room for the card
  dirty = true,
  last = 0,
  laid = 0,
  A = null, // scene and everything in it
  was = null, // where the map stood
  low = 1e9; // how far up we are, in metres
const eye = new THREE.PerspectiveCamera(FOV, 1, 0.0001, 20);
export const isOn = () => on || busy;
export const init = (g) => (G = g);

// ---------- the Earth ----------
const SKY = `varying vec3 vD; void main(){ vec4 p=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vD=(inverse(viewMatrix)*vec4(p.xyz,0.)).xyz; gl_Position=vec4(position.xy,1.,1.); }`,
  SKYF = `uniform vec3 sun; uniform float thin; varying vec3 vD; float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float star(vec3 d,float n,float k){ vec3 q=d*n, c=floor(q), f=fract(q)-.5; float r=h(c); return step(k,r)*smoothstep(.34,.0,length(f-(vec3(h(c+3.),h(c+7.),h(c+11.))-.5)*.5))*(.35+.65*h(c+19.)); }
void main(){ vec3 d=normalize(vD); float b=length(cross(cameraPosition,d)), t=-dot(cameraPosition,d); vec3 c=mix(vec3(.012,.020,.045),vec3(.030,.048,.095),smoothstep(-.6,.8,d.y+d.x*.4));
c+=vec3(.85,.92,1.)*(star(d,95.,.965)*.9+star(d,210.,.975)*.5); vec3 p=normalize(cameraPosition+d*t); float lit=.22+.78*smoothstep(-.35,.35,dot(p,sun)), a=max(b-1.,0.);
if(t>0.) c+=(vec3(.30,.58,1.)*exp(-a*thin)*.85+vec3(.55,.80,1.)*exp(-a*thin*4.)*.35)*lit; gl_FragColor=vec4(c,1.); }`,
  EARTH = `varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  EARTHF = `uniform sampler2D all,here,lamps; uniform vec3 sun; uniform vec2 dusk; uniform float glow,veil; varying vec2 vU; varying vec3 vN; ${LAND}
void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vN), c=texture2D(all,vU).rgb; vec2 g=vec2(vU.x*360.-180.,90.-vU.y*180.), q=vec2((g.x+142.)/92.,(84.-g.y)/43.), e=min(q,1.-q);
float m=smoothstep(0.,.035,min(e.x,e.y)); if(m>0.) c=mix(c,texture2D(here,q).rgb,m);
float s=dot(n,sun), day=mix(smoothstep(-.14,.24,s),dusk.x,dusk.y), water=smoothstep(.03,.20,c.b-max(c.r,c.g));
vec3 o=land(c,day,0.,texture2D(lamps,vU).r*2.3*glow,mix(s,.5,dusk.y));
o+=vec3(1.,.95,.80)*water*pow(max(dot(reflect(-sun,n),v),0.),22.)*.38*day*(1.-dusk.y); float f=1.-max(dot(n,v),0.); o=mix(o,vec3(.40,.66,1.)*(.34+.66*day),pow(f,3.2)*.72*(1.-dusk.y)); gl_FragColor=vec4(o,veil); }`,
  // a sharper picture that lies on top, melting into the ground around it. lit: the street lamps of the town in it
  PATCHF = `uniform sampler2D pic,lit,lamps; uniform vec3 sun,ks; uniform vec2 dusk; uniform float glow,veil,snow,soft; varying vec2 vU; varying vec3 vN; ${LAND}
void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vN), c=texture2D(pic,vU).rgb; vec2 e=min(vU,1.-vU); float a=smoothstep(0.,soft,min(e.x,e.y))*ks.x*veil;
float s=dot(n,sun), day=mix(smoothstep(-.14,.24,s),dusk.x,dusk.y), water=smoothstep(.03,.20,c.b-max(c.r,c.g)); vec2 g=vec2(atan(n.x,n.z)/6.2831853+.5,.5-asin(n.y)/3.1415927);
vec3 o=land(c,day,snow,texture2D(lamps,g).r*2.3*glow+texture2D(lit,vU).r*ks.y*smoothstep(0.,.10,min(e.x,e.y))*1.15,mix(s,.5,dusk.y));
o+=vec3(1.,.95,.80)*water*pow(max(dot(reflect(-sun,n),v),0.),22.)*.38*day*(1.-dusk.y); float f=1.-max(dot(n,v),0.); o=mix(o,vec3(.40,.66,1.)*(.34+.66*day),pow(f,3.2)*.72*(1.-dusk.y)); gl_FragColor=vec4(o,a); }`,
  LINE = `attribute vec3 b; attribute vec3 e; uniform vec2 size; uniform float wide,rim; varying float vA,vS; void main(){ vec4 p=projectionMatrix*viewMatrix*vec4(position,1.), q=projectionMatrix*viewMatrix*vec4(b,1.); vec2 d=(q.xy/q.w-p.xy/p.w)*size; d/=max(length(d),.0001);
float w=(e.z>1.5?2.2:e.z>.5?1.35:.95)*wide+.8; vec4 o=e.x>.5?q:p; vec3 at=e.x>.5?b:position; o.xy+=vec2(-d.y,d.x)*e.y*w/size*o.w; vS=e.y*w; vA=smoothstep(1.,1.+rim,dot(at,cameraPosition))*(e.z>1.5?.95:e.z>.5?.62:.46); gl_Position=o; }`,
  LINEF = `uniform float show; varying float vA,vS; void main(){ float a=vA*show*clamp(1.6-abs(vS)*.9+.2,0.,1.); gl_FragColor=vec4(vec3(1.,.985,.94),a); }`;
function ball(nx = 192, ny = 96) {
  const P = [],
    U = [],
    I = [],
    v = new THREE.Vector3();
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      at(-180 + (360 * i) / nx, 90 - (180 * j) / ny, 1, v);
      P.push(v.x, v.y, v.z);
      U.push(i / nx, j / ny);
      if (i < nx && j < ny) {
        const a = j * (nx + 1) + i,
          b = a + nx + 1;
        I.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
const sheet = (lon, lat, w, h, n = 24) => {
  // a piece of the Earth, w by h degrees, its picture north up
  const P = [],
    U = [],
    I = [],
    v = new THREE.Vector3();
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      at(lon + (i / n - 0.5) * w, lat + (0.5 - j / n) * h, 1, v);
      P.push(v.x, v.y, v.z);
      U.push(i / n, j / n);
      if (i < n && j < n) {
        const a = j * (n + 1) + i,
          b = a + n + 1;
        I.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
};
function lines(L) {
  // thin ribbons, the same width on the screen however close you are. k: 0 a province, 1 a country, 2 Canada's own border
  const P = [],
    B = [],
    E = [],
    I = [],
    add = (list, k) => {
      for (const q of list) {
        let x = q[0] / 100,
          y = q[1] / 100,
          a = at(x, y);
        for (let i = 2; i < q.length; i += 2) {
          const u = q[i] / 100,
            v = q[i + 1] / 100,
            w = k && y + v > 41 && x + u < -66 && x + u > -142 ? 2 : k,
            m = x < -105 && x > -122 && y > 47 && y < 61 ? max(1, Math.ceil(hypot(u, v) / 0.25)) : 1; // short pieces where you can come close
          for (let j = 1; j <= m; j++) {
            const b = at(x + (u * j) / m, y + (v * j) / m),
              n = P.length / 3;
            for (const [s, t] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
              P.push(a.x, a.y, a.z);
              B.push(b.x, b.y, b.z);
              E.push(s, t, w);
            } // prettier-ignore
            I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
            a = b;
          }
          x += u;
          y += v;
        }
      }
    };
  add(L.prov, 0);
  add(L.land, 1);
  const g = new THREE.BufferGeometry();
  for (const [k, v] of [['position', P], ['b', B], ['e', E]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); // prettier-ignore
  g.setIndex(I);
  return g;
}
function light() {
  // where the sun stands: for real, or for the Day and Night button
  let k = 'clock';
  try {
    k = localStorage.getItem('pcw-sky') || k;
  } catch {
    /* private window */
  }
  if (k === 'day') return at(-88, 24);
  if (k === 'night') return at(80, -12);
  const d = new Date(),
    n = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5,
    b = (2 * PI * (n - 81)) / 365,
    eot = 9.87 * sin(2 * b) - 7.53 * cos(b) - 1.5 * sin(b);
  return at((12 - (d.getUTCHours() + d.getUTCMinutes() / 60) - eot / 60) * 15, -23.44 * cos((2 * PI * (n + 10)) / 365));
}
let getting = null;
const load = () =>
  (getting ||= (async () => {
    const small = min(innerWidth, innerHeight) < 600, // a phone: half the width for the far side of the world, Canada stays as sharp as it is
      [data, all, here, lamps] = await Promise.all([fetch('globe.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('globe.json')))), picture('globe-world.webp', small ? 2048 : 0, small ? 1024 : 0), picture('globe-canada.webp'), picture('globe-night.webp', 2048, 1024)]),
      uni = { all: { value: all }, here: { value: here }, lamps: { value: lamps }, sun: { value: light() }, thin: { value: 16 }, size: { value: new THREE.Vector2(1, 1) }, wide: { value: 1 }, show: { value: 1 }, glow: { value: 1 }, veil: { value: 1 }, rim: { value: 0.1 }, snow: { value: 0 }, dusk: { value: new THREE.Vector2() } },
      mat = (vertexShader, fragmentShader, x = {}) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader, fragmentShader, ...x }),
      scene = new THREE.Scene(),
      sky = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat(SKY, SKYF, { depthWrite: false, depthTest: false })),
      earth = new THREE.Mesh(ball(), mat(EARTH, EARTHF, { transparent: true, depthTest: false, depthWrite: false })),
      patch = (geo, soft) => new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...uni, pic: { value: lamps }, lit: { value: lamps }, ks: { value: new THREE.Vector3() }, soft: { value: soft } }, vertexShader: EARTH, fragmentShader: PATCHF, transparent: true, depthTest: false, depthWrite: false })),
      region = patch(sheet(-109.5, 53.9, 16, 8.6, 56), 0.07),
      wide = patch(new THREE.BufferGeometry(), 0.06),
      near = patch(new THREE.BufferGeometry(), 0.1),
      net = new THREE.Mesh(lines(data.L), mat(LINE, LINEF, { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    [sky, earth, region, wide, near, net].forEach((m, k) => {
      m.renderOrder = k;
      m.frustumCulled = false;
      scene.add(m);
    });
    wide.visible = near.visible = false;
    renderer.compile(scene, eye);
    return { scene, uni, sky, earth, region, wide, near, net, names: names(data.N) };
  })().catch((e) => {
    getting = null; // no signal: another time
    throw e;
  }));
function free() {
  if (!A) return;
  for (const m of [A.sky, A.earth, A.region, A.wide, A.near, A.net]) (m.geometry.dispose(), m.material.dispose());
  for (const k of ['all', 'here', 'lamps']) (A.uni[k].value.image.close?.(), A.uni[k].value.dispose());
  A = getting = null;
  sweep(true);
}

// ---------- names ----------
// kind -> [from how many kilometres a pixel each rank shows, how much it matters, size of the letters]
const KIND = {
  c: [[60, 24, 12, 6.5], 0, [19, 15, 13, 12]], // a country
  o: [[60, 10, 5, 2, 1.5], 1, [16, 14, 13, 12, 12]], // a sea
  p: [[9.5, 6, 3.4], 2, [17, 14, 12]], // a province
  t: [[11, 6.2, 3.7, 2.1, 1.25, 0.7], 3, [14, 13.5, 13, 12.5, 12, 12]], // a town in Canada
  l: [[9, 6, 4, 2.3, 1.4, 0.9], 4, [13, 13, 12, 12, 12, 12]], // a lake
  i: [[9, 6, 4.4, 2.5], 5, [13, 13, 12, 12]], // an island
  r: [[9, 7, 4.6, 2.5, 1.5], 6, [14, 14, 13, 12, 12]], // mountains and plains
  s: [[9, 6, 4], 7, [13, 13, 12.5]], // a state
  w: [[12, 9, 5.2, 2.6], 8, [13, 12.5, 12, 12]], // a city in the rest of the world
};
const FONT = { t: '600', w: '500', l: 'italic 500', o: 'italic 500', r: 'italic 600', i: 'italic 500', c: '700', p: '700', s: '600' };
const ALSO = { Canada: [[-96, 61.5], [-112, 62], [-76, 56], [-84, 51], [-72, 62], [-66, 54], [-90, 68], [-84, 74]] }; // it is where you live: its name looks for room until it has some
function names(N) {
  const x = document.createElement('canvas').getContext('2d');
  return N.map(([k, n, lon, lat, r]) => {
    const px = KIND[k][2][min(r, KIND[k][2].length - 1)],
      big = k === 'c' || k === 'p' || k === 's';
    x.font = `${FONT[k]} ${px}px system-ui, sans-serif`;
    // a long name goes on two lines
    const c = big && n.length > 15 ? n.indexOf(' ', n.length * 0.42) : -1,
      L = c > 0 ? [n.slice(0, c), n.slice(c + 1)] : [n],
      q = { k, n, L, p: at(lon, lat), r, from: KIND[k][0][min(r, KIND[k][0].length - 1)], rate: r * 10 + KIND[k][1] - (k === 'p' && !r ? 8 : 0), px, w: max(...L.map((n) => x.measureText(big ? n.toUpperCase() : n).width * (big ? 1.12 : 1.03))) + 6, dot: k === 't' || k === 'w', e: null, on: false, left: false };
    if (ALSO[n]) Object.assign(q, { all: ALSO[n].map((a) => at(...a)), rate: -30, px: innerWidth < 700 ? 17 : 21, w: q.w * (innerWidth < 700 ? 0.92 : 1.12) });
    return q;
  }).sort((a, b) => a.rate - b.rate);
}
const v3 = new THREE.Vector3();
function put(p, rim = 0.08) {
  // a place on the Earth -> the screen; null when it is round the back, or too close to the edge of the disc to hold a name
  const d = p.dot(eye.position);
  if (d < 1 + rim * V.h) return null;
  v3.copy(p).project(eye);
  return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H];
}
const kpp = () => (2 * tan((eye.fov / 2) * RAD) * V.h * KM) / H; // kilometres in one pixel, in the middle
function lay() {
  // who gets a place: the towns you can play first, then by how much a name matters. Nothing ever covers anything
  const z = kpp() / (W < 700 ? 1.45 : 1), // a small screen shows the same names, as far as there is room
    R = [],
    hit = (a, b, c, d) => R.some((q) => a < q[2] && c > q[0] && b < q[3] && d > q[1]),
    F = box.querySelector('.glc').getBoundingClientRect();
  if (low > CARD) R.push([F.left - 4, F.top - 4, F.right + 4, F.bottom + 4]);
  R.push([0, 0, W > 700 ? 0 : W, 62], [W / 2 - 150, 0, W / 2 + 150, 64]);
  box.classList.toggle('far', z > 7.5);
  const P = Object.values(PINS).filter((q) => q.xy),
    tiny = z > (W < 700 ? 2.6 : 7.5); // from far up only their names and who is there
  for (const q of P) {
    [q.w, q.h] = tiny ? q.tiny : q.big;
    q.e.classList.toggle('tiny', tiny);
  }
  P.sort((a, b) => (b.k === sel) - (a.k === sel) || a.rate - b.rate);
  for (const { xy: [x, y] } of P) R.push([x - 9, y - 9, x + 9, y + 9]); // prettier-ignore
  for (const q of P) {
    // its own side first, any other when that runs off the screen
    const [x, y] = q.xy,
      near = x > -20 && x < W + 20 && y > 0 && y < H;
    let s = q.pref,
      ok = false;
    if (near)
      for (const t of [q.pref, q.side, 's', 'n', 'w', 'e']) {
        const a = spot(q, t, x, y),
          m = t === q.side ? 4 : 10;
        if (a[0] < m || a[2] > W - m || a[1] < 66 || hit(...a)) continue;
        s = t;
        ok = true;
        break;
      }
    q.e.classList.toggle('mute', near && !ok && q.k !== sel); // no room at all: only its dot
    if (s !== q.side) {
      q.e.classList.remove(q.side);
      q.e.classList.add((q.side = s));
    }
    if (ok || q.k === sel || !near) R.push((q.at = spot(q, s, x, y - (q.lift || 0))));
  }
  R.push(...folk.lay(R));
  let n = 0;
  const most = W < 700 ? 46 : 95;
  for (const q of A.names) {
    let ok = false;
    if (n < most && z < q.from && !(q.all && z < 3)) {
      let s = null;
      if (q.all) {
        for (const p of [q.p, ...q.all]) {
          const t = put(p, 0.2);
          if (!t || hit(t[0] - q.w / 2, t[1] - 13, t[0] + q.w / 2, t[1] + 13) || t[0] < q.w / 2 || t[0] > W - q.w / 2) continue;
          q.p = p;
          s = t;
          break;
        }
      } else s = put(q.p, 0.2);
      if (s && s[0] > -20 && s[1] > 0 && s[0] < W + 20 && s[1] < H) {
        const h = q.px * 0.62 * (q.L.length > 1 ? 1.9 : 1);
        if (q.dot) {
          for (const left of q.left ? [true, false] : [false, true]) {
            const a = left ? s[0] - 7 - q.w : s[0] - 5;
            if (a > 1 && a + q.w + 12 < W && !hit(a, s[1] - h, a + q.w + 12, s[1] + h)) {
              q.left = left;
              R.push([a - 2, s[1] - h - 1, a + q.w + 14, s[1] + h + 1]);
              ok = true;
              break;
            }
          }
        } else if (s[0] > q.w / 2 && s[0] < W - q.w / 2 && !hit(s[0] - q.w / 2, s[1] - h, s[0] + q.w / 2, s[1] + h)) {
          R.push([s[0] - q.w / 2 - 3, s[1] - h - 2, s[0] + q.w / 2 + 3, s[1] + h + 2]);
          ok = true;
        }
      }
    }
    if (ok) n++;
    if (ok && !q.e) {
      q.e = document.createElement('div');
      q.e.className = `gln ${q.k}`;
      q.e.style.fontSize = `${q.px}px`;
      q.e.innerHTML = q.dot ? '<i></i><span></span>' : '<span></span>';
      q.e.lastChild.innerHTML = q.L.map((n) => `<u>${n}</u>`).join('');
      box.querySelector('.glt').append(q.e);
    }
    if (q.e && ok !== q.on) q.e.classList.toggle('on', ok);
    if (q.e && q.dot) q.e.classList.toggle('lf', q.left);
    q.on = ok;
  }
}
const spot = (q, s, x, y) => {
  // where the name of a town lies, on that side of its dot
  const { w, h } = q;
  return s === 'e' ? [x + 14, y - 26, x + 16 + w, y - 24 + h] : s === 'w' ? [x - 16 - w, y - 26, x - 14, y - 24 + h] : s === 'n' ? [x - w / 2 - 1, y - 19 - h, x + w / 2 + 1, y - 17] : [x - w / 2 - 1, y + 17, x + w / 2 + 1, y + 19 + h];
};
function move() {
  // every picture: the names that show go where their place went
  for (const q of A.names) {
    if (!q.on) continue;
    const s = put(q.p);
    if (s) q.e.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;
    else {
      q.e.classList.remove('on');
      q.on = false;
    }
  }
  for (const k in PINS) {
    const q = PINS[k];
    q.xy = put(q.p);
    q.e.hidden = !q.xy;
    if (q.xy) q.e.style.transform = `translate(${q.xy[0].toFixed(1)}px,${q.xy[1].toFixed(1)}px)`;
    if (!q.xy) continue;
    q.lift = k === close1 ? folk.spread() * min(4200 / kpp() / 1000, q.xy[1] - q.h - 30 > 0 ? q.xy[1] - q.h - 30 : 0) : 0; // over your head once the streets of the town themselves come out
    q.e.style.setProperty('--up', `${-q.lift.toFixed(1)}px`);
    q.e.style.setProperty('--dot', 1 - folk.spread());
    q.at = spot(q, q.side, q.xy[0], q.xy[1] - q.lift);
  }
  folk.move();
}

// ---------- your towns ----------
const PINS = {},
  CARD = 32e4, // closer than this the card at the bottom is in the way
  DEEP = 3e4; // and from here the map has the names
function pins() {
  const P = box.querySelector('.glp');
  P.innerHTML = '';
  for (const k of SHOWN) {
    const [lon, lat] = SPOT[k],
      side = SIDE[k],
      b = G.base(TOWNS[k]),
      L = folk.of(k),
      e = document.createElement('button');
    e.className = `glq ${side} ${b ? 'mine' : ''} ${k === id ? 'here' : ''}`;
    e.dataset.g = k;
    e.innerHTML = `<i></i><span><b class=t>${TOWNS[k].name}</b><small>${b ? `Your base, level ${b.l}` : 'No base yet'}</small>${L.length ? `<em style="width:${min(L.length, 7) * 19}px"></em>` : ''}</span>`;
    P.append(e);
    const t = e.lastChild,
      big = [t.offsetWidth, t.offsetHeight];
    e.classList.add('tiny');
    PINS[k] = { p: at(lon, lat), e, k, big, tiny: [t.offsetWidth, t.offsetHeight], w: 0, h: 0, pref: side, side, xy: null, rate: (b ? 1 : 2) + L.length * -0.01 };
    e.classList.remove('tiny');
    [PINS[k].w, PINS[k].h] = big;
  }
}
function card() {
  const t = TOWNS[sel],
    b = G.base(t),
    home = sel === id;
  box.querySelector('.glc').innerHTML = `<button class=gla data-g=prev aria-label="The town before">${ARROW}</button><img src="map-${sel}.webp" alt=""><div><b class=t>${t.name}</b><small>${b ? `Level ${b.l}, ${b.n} street${b.n > 1 ? 's' : ''}` : 'No base yet'}</small><button class=go data-g=go>${home ? 'Back down' : b ? 'Go to my base' : 'Look around'}</button></div><button class="gla nx" data-g=next aria-label="The next town">${ARROW}</button>`;
  for (const k in PINS) PINS[k].e.classList.toggle('sel', k === sel);
}
const ARROW = '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function choose(k, near = true) {
  sel = k;
  card();
  const [lon, lat] = SPOT[k];
  if (near) fly({ lon, lat, h: clip(V.h, 0.06, W > H ? 0.34 : 0.45) }, 1600);
}

// ---------- flying ----------
export const look = (to, ms = 1) => fly(to, ms), // for the checks
  where = () => ({ ...V, d: V.h * R, near: close1, away });
const full = () => {
  // from here the whole Earth fits on the screen
  const v = (FOV / 2) * RAD,
    a = min(v, Math.atan((tan(v) * W) / H));
  return 1 / sin(a * 0.9) - 1;
};
function fly(to, ms) {
  vel.lon = vel.lat = want = 0;
  const from = { ...V },
    g = { ...V, ...to };
  return new Promise((done) => {
    trip?.done();
    const far = hypot(wrap(g.lon - from.lon) * cos(g.lat * RAD), g.lat - from.lat),
      tall = abs(log(g.h / from.h)) > 1;
    trip = { from, to: g, t: 0, ms, tall, hop: tall ? 0 : clip(far / (40 + 60 * min(1, V.h)), 0, 1.2), done };
  });
}
const LAND_AT = {}; // the spot in each town where you come down: [lon, lat]
const flat = (k) => {
  // from the middle of the screen to there, in kilometres east and north
  const [lon, lat] = LAND_AT[k] || SPOT[k];
  return [wrap(V.lon - lon) * 111.32 * cos(lat * RAD), (V.lat - lat) * 111.26];
};
function nearest() {
  away = 1e9;
  for (const k of SHOWN) {
    const d = hypot(...flat(k));
    if (d < away) ((away = d), (close1 = k));
  }
}
const reach = (h) => max(1.1, 0.3 * (h * KM - TOP / 1000) + 1.1); // so far from that spot the middle of the screen may be: nothing much from high up, and less and less on the way down
const floor = () => (away < NEAR ? (close1 === id ? TOP - 100 : GO - 100) / R : min(LOW, ((away - 1.1) / 0.3 + TOP / 1000) / KM));
function tidy() {
  V.lat = clip(V.lat, -82, 84);
  V.lon = wrap(V.lon);
  nearest();
  if (trip || busy) return;
  V.h = clip(V.h, want > V.h ? 0 : floor(), A ? full() : 4e4 / R);
  const r = reach(V.h);
  if (away < NEAR && away > r) {
    // the closer you come, the more the town draws you in, so that you always end up over it and never over an empty field
    const [x, y] = flat(close1),
      [lon, lat] = LAND_AT[close1],
      f = r / away;
    V.lon = lon + (x * f) / (111.32 * cos(lat * RAD));
    V.lat = lat + (y * f) / 111.26;
    away = r;
  }
}
function size() {
  W = innerWidth;
  H = innerHeight;
  renderer.setPixelRatio(grade()); // as sharp as this device can draw it, the same as the map
  renderer.setSize(W, H, false);
  eye.aspect = W / H;
  A?.uni.size.value.set(W, H);
  dirty = true;
}
const east = new THREE.Vector3(),
  north = new THREE.Vector3(),
  spot3 = new THREE.Vector3();
function pose() {
  // the same camera the map has (map.js, place), standing on the Earth
  low = V.h * R;
  const a = V.a * (1 - ramp(low, TOP, SEAM[0])),
    t = lean(low),
    c = cos(t) * V.h;
  at(V.lon, V.lat, 1, spot3);
  east.set(cos(V.lon * RAD), 0, -sin(V.lon * RAD));
  north.crossVectors(spot3, east).normalize();
  eye.up.copy(north).multiplyScalar(cos(a)).addScaledVector(east, sin(a));
  eye.position.copy(spot3).multiplyScalar(1 + V.h * sin(t)).addScaledVector(eye.up, -c);
  eye.lookAt(spot3);
  eye.fov = lens(low, W, H);
  eye.near = V.h * 0.2;
  eye.far = V.h + 2.5;
  up = (W > H ? (H < 520 ? 14 : 34) : 60) * ramp(low, 3e5, 3e6);
  eye.setViewOffset(W, H, 0, up, W, H);
  eye.updateMatrixWorld();
}
const ray = new THREE.Vector3();
function under(x, y) {
  // the place on Earth under that spot of the screen, or null
  ray.set((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(eye).sub(eye.position).normalize();
  const b = eye.position.dot(ray),
    c = V.h * sin(lean(low)) * 2 + V.h * V.h, // how far outside the Earth we are, squared
    q = b * b - c;
  if (q < 0 || b > 0) return null;
  ray.multiplyScalar(-b - sqrt(q)).add(eye.position);
  return { lon: atan2(ray.x, ray.z) / RAD, lat: Math.asin(clip(ray.y, -1, 1)) / RAD };
}
function pull(g, x, y) {
  // turn the Earth until that place lies under that spot of the screen
  if (!g) return;
  pose();
  const o = under(x, y);
  if (!o) return;
  V.lon += wrap(g.lon - o.lon);
  V.lat += g.lat - o.lat;
}
function frame(now) {
  if (!on) return;
  requestAnimationFrame(frame);
  const dt = min(trip ? 150 : 50, now - last); // a flight keeps to its time on a slow phone too
  last = now;
  if (trip) {
    const q = trip;
    let f = 1;
    if (!A && V.h * R > 15e3) f = clip((4e4 - V.h * R) / 25e3, 0, 1); // the pictures of the Earth are not there yet: wait for them in the air, over the town
    q.t = min(1, q.t + (dt * f) / q.ms);
    const k = q.tall ? q.t * q.t * (3 - 2 * q.t) : ease(q.t);
    V.h = exp(log(q.from.h) + (log(q.to.h) - log(q.from.h)) * k) * (1 + q.hop * sin(PI * k));
    const m = q.tall ? (V.h - q.from.h) / (q.to.h - q.from.h) : k; // sideways only as far as we have come up or down, so the town stays under us
    V.lon = q.from.lon + wrap(q.to.lon - q.from.lon) * m;
    V.lat = q.from.lat + (q.to.lat - q.from.lat) * m;
    V.a = q.from.a + (q.to.a - q.from.a) * k;
    dirty = true;
    if (q.t >= 1) {
      trip = null;
      q.done();
    }
  } else {
    if (want) {
      const e = log(want / V.h);
      if (abs(e) < 0.0008) want = 0;
      else {
        V.h *= exp(e * (1 - exp(-dt / 150)));
        if (hold) pull(hold.g, hold.x, hold.y);
      }
      dirty = true;
    }
    if (!ptr.size && hypot(vel.lon, vel.lat) > 0.0004 * min(1, V.h)) {
      V.lon += vel.lon * dt;
      V.lat += vel.lat * dt;
      const f = exp(-dt / (V.h > 0.3 ? 420 : 240));
      vel.lon *= f;
      vel.lat *= f;
      dirty = true;
    }
  }
  if (low < SEAM[1] && restless()) dirty = true; // the map under us is still fetching or fading something
  if (!dirty) {
    if (laid && A) {
      laid = 0;
      lay();
      move();
    }
    return;
  }
  dirty = false;
  draw(now);
  if (A) {
    move();
    if (now - laid > 110) {
      lay();
      move();
      laid = now;
    }
  }
  if (!trip && !busy && sel !== close1 && low < 9e5 && away < 110) {
    // the card goes by the town you are looking at
    sel = close1;
    card();
  }
  if (!trip && !busy && want <= V.h) {
    if (close1 === id && low < TOP - 40) touch();
    else if (close1 !== id && low < GO) land(close1);
  }
}
const metres = () => {
  // where we are on this town's map
  const f = grid(),
    o = middle();
  return { x: (V.lon - f.lon) * f.kx - o[0], y: (V.lat - f.lat) * f.ky - o[1] };
};
const patches = {}; // which town's pictures lie on the globe
function draw(now = performance.now()) {
  pose();
  tidy();
  pose();
  box.classList.toggle('low', low < CARD);
  box.classList.toggle('deep', low < DEEP);
  const mine = close1 === id || !A,
    map = mine && low < SEAM[1],
    veil = map ? ramp(low, ...SEAM) : 1;
  if (map && paint(now, { ...metres(), d: low, a: V.a * (1 - ramp(low, TOP, SEAM[0])) })) dirty = true;
  if (!A || veil <= 0) return;
  const U = A.uni,
    z = kpp(),
    near = 1 - ramp(low, 6e4, 5e5);
  U.thin.value = clip(22 / max(V.h, 0.3), 14, 60);
  U.glow.value = clip(V.h / 0.7, 0.3, 1) * ramp(low, 5e4, 2.2e5); // up close the lights are only a soft patch, and the town's own street lamps take over
  U.show.value = clip(1.5 - z / 22, 0.45, 1) * ramp(low, SEAM[1], 1.4e5);
  U.wide.value = clip(1.5 - z / 12, 0.55, 1.25);
  U.rim.value = min(0.1, V.h * 0.5);
  U.veil.value = veil;
  U.dusk.value.set(1 - ground.night.value, near); // the light of the map you are about to land on
  U.snow.value = ground.snow.value * (1 - ramp(low, 7e4, 3e5)); // snow lies on the map and not on the globe: it comes in on the way down
  const r = V.h < 0.5 && tile('', 'r'),
    lay = (m, q, k, lit = null, n = 0) => {
      m.visible = !!q && k > 0;
      if (!m.visible) return;
      const u = m.material.uniforms,
        v = shown(q, now);
      u.pic.value = q.t;
      u.ks.value.set(k * v, lit ? n * shown(lit, now) : 0, 0);
      if (lit) u.lit.value = lit.t;
      if (v < 1 || (lit && shown(lit, now) < 1)) dirty = true;
    };
  lay(A.region, r, 1 - ramp(low, 1.1e6, 2.8e6));
  const kb = 1 - ramp(low, 1.6e5, 3.6e5),
    kc = 1 - ramp(low, 1e5, 3e5);
  if (low < 1.3e6 && away < NEAR) {
    if (patches.k !== close1) {
      patches.k = close1;
      const [lon, lat] = SPOT[close1],
        [x, y] = scale(lat);
      for (const [m, h] of [[A.wide, WIDE], [A.near, CLOSE]]) (m.geometry.dispose(), (m.geometry = sheet(lon, lat, (2 * h) / x, (2 * h) / y)));
    }
    lay(A.wide, tile(close1, 'b'), kb);
    lay(A.near, low < 6e5 && tile(close1, 'c'), kc, ground.night.value > 0.02 && low < 7e5 ? tile(close1, 'n') : null, 1 - ramp(low, 9e4, 3e5));
  } else A.wide.visible = A.near.visible = false;
  A.sky.visible = !map;
  renderer.autoClear = !map;
  renderer.render(A.scene, eye);
  renderer.autoClear = true;
}

// ---------- fingers ----------
const ptr = new Map();
let gone = 0,
  grip = 0,
  when = 0,
  tapped = 0;
const turn = (a, b, dt) => {
  // the ground goes with the finger, from a to b
  const from = V.h < 0.6 && under(a.x, a.y),
    was = { ...V };
  if (from && under(b.x, b.y)) pull(from, b.x, b.y);
  else {
    const s = (kpp() / KM / RAD) * (V.h > 1.2 ? 1.15 : 1);
    V.lon += (-(b.x - a.x) * s) / max(0.3, cos(V.lat * RAD));
    V.lat += (b.y - a.y) * s;
  }
  if (dt) {
    vel.lon = vel.lon * 0.6 + (wrap(V.lon - was.lon) / dt) * 0.4;
    vel.lat = vel.lat * 0.6 + ((V.lat - was.lat) / dt) * 0.4;
  }
  dirty = true;
};
let told = 0;
function zoom(f, x = W / 2, y = H / 2, now = false) {
  // closer or further away, around the place under the finger
  trip = null;
  vel.lon = vel.lat = 0;
  const a = floor(),
    h = clip((now ? V.h : want || V.h) * f, a, A ? full() : 4e4 / R),
    g = V.h < 1.3 ? under(x, y) : null,
    o = g && hypot(wrap(g.lon - V.lon) * cos(V.lat * RAD), g.lat - V.lat) < 55 ? g : null;
  if (f < 1 && away >= NEAR && h <= a * 1.02 && Date.now() - told > 6000) {
    told = Date.now();
    say('No map here yet. Fly over one of your towns.');
  }
  if (now) {
    V.h = h;
    want = 0;
    if (o) pull(o, x, y);
  } else {
    want = h;
    hold = o && { g: o, x, y };
  }
  dirty = true;
}
const mid = () => {
  const L = [...ptr.values()];
  return L[1] ? { x: (L[0].x + L[1].x) / 2, y: (L[0].y + L[1].y) / 2, s: hypot(L[0].x - L[1].x, L[0].y - L[1].y) } : { ...L[0], s: 0 };
};
let from = '';
const off = (k, e) => (PINS[k].xy ? hypot(PINS[k].xy[0] - e.clientX, PINS[k].xy[1] - e.clientY) : 1e9);
function pin(k) {
  G.ui('tap');
  if (k !== sel || V.h > 0.5) choose(k);
  else if (k === id) close();
  else land(k); // tapped twice: down you go
}
function down(e) {
  if (busy || e.target.closest('.glx,.glc,.gls')) return;
  box.setPointerCapture(e.pointerId);
  if (!ptr.size) {
    gone = 0;
    from = e.target.closest('.glq,.gwh')?.dataset.g || ''; // a finger that lands on a town may still be about to spin the globe
    if (from && e.target.tagName === 'I' && PINS[from]) from = Object.keys(PINS).reduce((m, k) => (off(k, e) < off(m, e) ? k : m), from); // dots close together: the nearest one is meant
  }
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  grip = mid();
  trip = null;
  vel.lon = vel.lat = want = 0;
  when = performance.now();
}
function drag(e) {
  const p = ptr.get(e.pointerId);
  if (!p) return;
  gone += abs(e.clientX - p.x) + abs(e.clientY - p.y);
  p.x = e.clientX;
  p.y = e.clientY;
  const m = mid(),
    now = performance.now();
  if (gone < 6) return;
  turn(grip, m, ptr.size === 1 ? max(8, now - when) : 0);
  if (m.s && grip.s) zoom(grip.s / max(20, m.s), m.x, m.y, true);
  grip = m;
  when = now;
  box.classList.add('used');
}
function lift(e) {
  if (!ptr.delete(e.pointerId)) return;
  if (ptr.size) return void (grip = mid());
  if (performance.now() - when > 90) vel.lon = vel.lat = 0;
  if (gone < 6 && e.type === 'pointerup') !from ? tap(e.clientX, e.clientY) : PINS[from] ? pin(from) : folk.tap(from);
}
function tap(x, y) {
  const now = performance.now();
  if (now - tapped < 320) {
    tapped = 0;
    return zoom(0.4, x, y);
  }
  tapped = now;
  let b = null;
  for (const q of A?.names || []) {
    if (!q.on || !q.dot) continue;
    const s = put(q.p),
      d = s ? hypot(clip(x, q.left ? s[0] - q.w : s[0], q.left ? s[0] : s[0] + q.w) - x, s[1] - y) : 99;
    if (d < 18 && (!b || d < b.d)) b = { d, q };
  }
  if (b) say(`${b.q.n} has no map yet.`);
}
let hush = 0;
async function meet(q) {
  // the button next to somebody's name
  if (busy) return;
  box.querySelector('.gls').classList.remove('on');
  if (q.k === 'me') await close();
  G.meet(q);
}
function say(t, go = '') {
  const e = box.querySelector('.gls');
  e.innerHTML = `<span>${t}</span>${go ? `<button class=go data-g=who>${go}</button>` : ''}`;
  e.classList.add('on');
  clearTimeout(hush);
  hush = setTimeout(() => e.classList.remove('on'), go ? 6000 : 3000);
}
function press(e) {
  const b = e.target.closest('[data-g]');
  if (!b || busy) return;
  const a = b.dataset.g,
    L = SHOWN;
  if (PINS[a]) return void (e.detail || pin(a)); // a finger or a mouse was dealt with when it lifted, this is the Enter key
  G.ui(a === 'x' ? 'shut' : 'tap');
  if (a === 'x') return void close();
  if (a === 'prev' || a === 'next') return choose(L[(L.indexOf(sel) + (a === 'next' ? 1 : L.length - 1)) % L.length]);
  if (a === 'go') return void (sel === id ? close() : land(sel));
  if (a === 'who') return folk.go();
}
function keys(e) {
  if (busy) return;
  const s = 90,
    k = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key],
    o = { x: W / 2, y: H / 2 };
  if (e.key === 'Escape') close();
  else if (k) (e.preventDefault(), turn(o, { x: o.x + k[0], y: o.y + k[1] }, 0));
  else if (e.key === '+' || e.key === '=') zoom(0.7, o.x, o.y);
  else if (e.key === '-') zoom(1.4, o.x, o.y);
}
function build() {
  box = document.createElement('section');
  box.id = 'globe';
  box.hidden = true;
  folk.init({ put, pins: PINS, far: () => low, say, size: () => [W, H], go: meet, V3: THREE.Vector3, own: G.own });
  box.innerHTML = `<div class=glt></div><div class=glp></div><div class=glw></div><div class=glh><b class=t>World map</b><small>Drag to spin, ${matchMedia('(pointer: coarse)').matches ? 'pinch' : 'scroll'} to get closer</small></div><button class="x glx" data-g=x aria-label="Back to my street">X</button><div class=gls role=status></div><div class=glc></div>`;
  document.body.append(box);
  box.addEventListener('click', press);
  box.addEventListener('pointerdown', down);
  box.addEventListener('pointermove', drag);
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(k, lift);
  box.addEventListener('wheel', (e) => (e.preventDefault(), busy || (zoom(exp(clip(e.deltaY, -120, 120) * 0.0034), e.clientX, e.clientY), box.classList.add('used'))), { passive: false });
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', () => on && size());
  hooks.only = (e) => (e.type === 'keydown' ? isOn() && (keys(e), true) : stepped());
}
// the phone's own Back means the same as the red X, and nobody else hears of it
let mine = 0;
function stepped() {
  if (mine) return ((mine = 0), true);
  if (!isOn()) return false;
  if (busy) history.pushState({ ...history.state, globe: 1 }, '');
  else close(true);
  return true;
}

// ---------- up and down ----------
const spots = (v) => {
  // where you come down in each town: here on the view of the town map, elsewhere over the part your base is in
  const f = grid(),
    o = middle();
  for (const k of SHOWN) {
    const q = k === id ? null : G.land(k),
      g = grid(k);
    LAND_AT[k] = k === id ? [f.lon + (v.x + o[0]) / f.kx, f.lat + (v.y + o[1]) / f.ky] : [g.lon + q[0] / g.kx, g.lat + q[1] / g.ky];
  }
};
const put2 = ({ x, y, d, a = 0 }) => {
  // the map's camera -> ours
  const f = grid(),
    o = middle();
  return { lon: f.lon + (x + o[0]) / f.kx, lat: f.lat + (y + o[1]) / f.ky, h: d / R, a };
};
export const warm = () => void load().catch(() => {}); // on a computer the pictures can wait in the wings
export async function open(hand = false) {
  // hand: you were zooming out yourself and go on doing that. Otherwise we fly up. True when it is there, false when its pictures could not be fetched
  if (isOn()) return true;
  if (!box) build();
  clearTimeout(later);
  was = { x: below.x, y: below.y, d: below.d, a: below.a };
  V = put2(was);
  want = 0;
  hold = null;
  trip = null;
  sel = id;
  spots(G.view());
  hooks.away = on = true;
  busy = !hand;
  document.body.classList.add('onglobe');
  box.className = hand ? 'low deep' : 'going low deep';
  box.hidden = false;
  size();
  folk.meet(G.people());
  pins();
  card();
  folk.draw(box.querySelector('.glw'));
  low = V.h * R;
  last = performance.now();
  laid = 0;
  if (!history.state?.globe) history.pushState({ ...history.state, globe: 1 }, '');
  requestAnimationFrame(frame);
  for (const [n, p] of hand ? give() : []) {
    // two fingers on the map go on pinching up here
    try {
      box.setPointerCapture(n);
      ptr.set(n, p);
    } catch {
      /* lifted just now */
    }
  }
  gone = 99;
  if (ptr.size) grip = mid();
  else if (hand) zoom(1.3);
  const sky = load().then((a) => {
    A = a;
    a.uni.sun.value.copy(light());
    size();
    return true;
  }, () => false); // prettier-ignore
  const upward = hand ? null : fly({ lon: -104, lat: 50, h: min(full(), W > H ? (H < 520 ? 1.5 : 2.15) : 3.7), a: 0 }, 3600);
  if (!(await sky)) {
    busy = true;
    if (!on) return true; // you went back down yourself in the meantime
    await fly(put2(was), 900);
    pop();
    leave(was);
    return false;
  }
  await upward;
  if (!hand && on) {
    box.classList.remove('going');
    busy = false;
  }
  laid = 1;
  return true;
}
const pop = () => {
  if (!history.state?.globe) return;
  mine = 1;
  history.back();
};
const fall1 = () => clip(430 * log(max(V.h * R, was.d * 1.2) / was.d), 500, 3600); // the higher, the longer, but never long
async function close(back = false) {
  // back to where you came from
  if (!on || busy) return;
  busy = true;
  box.classList.add('going');
  await fly(put2(was), fall1());
  if (!back) pop();
  leave(was);
}
function touch() {
  // you came down by yourself: the town map takes over in mid-air
  const m = { ...metres(), d: low, a: V.a },
    F = [...ptr].map(([n, p]) => [n, { ...p }]),
    gate = !G.town(true);
  busy = true;
  if (gate) {
    // no base here yet: on down to the screen that asks for your street
    pop();
    leave(m);
    fall(m);
    fall.go();
    flyTo(was);
    return;
  }
  const st = history.state;
  if (st?.globe && !st.town) history.replaceState({ town: 1 }, '');
  else pop();
  leave(m);
  G.town();
  take(F);
}
let later = 0;
function leave(c) {
  on = busy = false;
  trip = null;
  want = 0;
  ptr.clear();
  box.hidden = true;
  for (const q of A?.names || []) {
    q.e?.remove();
    q.e = null;
    q.on = false;
  }
  document.body.classList.remove('onglobe');
  clearTimeout(later);
  later = setTimeout(() => on || free(), 25000); // it gives its memory back when you stay down
  Object.assign(below, { x: c.x, y: c.y, d: c.d, a: c.a || 0 });
  flyTo(c);
  hooks.away = false;
  dispatchEvent(new Event('resize')); // the map takes its own sharpness back
  redraw();
}
async function land(k) {
  // another town is another map: the page opens again over there, with our last picture on the screen until its map is ready (map.js, fall)
  if (busy) return;
  busy = true;
  box.classList.add('going');
  if (low > GO * 1.2) {
    const [lon, lat] = LAND_AT[k];
    await fly({ lon, lat, h: GO / R, a: 0 }, clip(430 * log(low / GO), 700, 3400));
  }
  for (let n = 0; n < 20 && !(shown(tile(k, 'c')) >= 1); n++) await wait(100); // the ground first, when it is still on its way
  trip = null;
  dirty = false;
  draw();
  try {
    const c = renderer.domElement,
      f = min(1, 1440 / max(c.width, c.height)),
      q = Object.assign(document.createElement('canvas'), { width: c.width * f, height: c.height * f });
    q.getContext('2d').drawImage(c, 0, 0, q.width, q.height);
    sessionStorage.setItem('pcw-drop', JSON.stringify({ k, at: Date.now(), lon: V.lon, lat: V.lat, d: low, img: q.toDataURL('image/jpeg', 0.82) }));
  } catch {
    /* no room for it: you see the usual screen instead */
  }
  if (G.go(k)) return;
  sessionStorage.removeItem('pcw-drop');
  busy = false;
  box.classList.remove('going');
  say('That did not work. This browser keeps nothing in a private window.');
  choose(id);
}

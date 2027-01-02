// The globe: from the map up into the sky, the whole Earth to spin, and down again into a town. Asked for by Sawyer, Jan 1, 2027.
// Colours: NASA's Blue Marble and Black Marble. Hills, lakes, borders and names: Natural Earth. All of it is in the public domain.
// It is drawn by the map's own renderer while the map itself stands still, and it gives its memory back when you leave.
import { THREE, cam as below, flyTo, hooks, lim, redraw, renderer } from './map.js';
import { TOWNS, id } from './towns.js';
const { PI, abs, atan2, cos, exp, hypot, log, max, min, sin, sqrt, tan } = Math,
  RAD = PI / 180,
  KM = 6371,
  LOW = 0.14, // as close as the picture stays sharp, in Earth radii above the ground
  FOV = 30;
// where the towns are, and which side their name hangs on, so that four names never cover each other from far up
const SPOT = { lloyd: [-110.005, 53.278, 'e'], fortmac: [-111.38, 56.727, 'n'], calgary: [-114.07, 51.045, 's'], edmonton: [-113.49, 53.545, 'w'] };
const clip = (v, a, b) => (v < a ? a : v > b ? b : v),
  ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180,
  at = (lon, lat, r = 1, v = new THREE.Vector3()) => v.set(cos(lat * RAD) * sin(lon * RAD) * r, sin(lat * RAD) * r, cos(lat * RAD) * cos(lon * RAD) * r),
  wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

let G, // game.js
  box = null,
  on = false,
  busy = false, // flying in or out: nothing to press
  V = { lon: -111, lat: 54, h: 2 }, // where we hang
  vel = { lon: 0, lat: 0 },
  trip = null,
  sel = id,
  W = 1,
  H = 1,
  up = 0, // the middle of the globe lies this many pixels above the middle of the screen, to leave room for the card
  dirty = true,
  last = 0,
  laid = 0,
  A = null, // scene and everything in it
  was = null; // where the map stood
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
  EARTHF = `uniform sampler2D all,here,lamps; uniform vec3 sun; uniform float glow; varying vec2 vU; varying vec3 vN;
void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vN), c=texture2D(all,vU).rgb; vec2 g=vec2(vU.x*360.-180.,90.-vU.y*180.), q=vec2((g.x+142.)/92.,(84.-g.y)/43.), e=min(q,1.-q);
float m=smoothstep(0.,.035,min(e.x,e.y)); if(m>0.) c=mix(c,texture2D(here,q).rgb,m);
float s=dot(n,sun), day=smoothstep(-.14,.24,s), water=smoothstep(.03,.20,c.b-max(c.r,c.g)); c*=1.06;
vec3 o=c*mix(vec3(.30,.38,.60),vec3(1.)*(.80+.28*max(s,0.)),day); o+=vec3(1.,.74,.36)*texture2D(lamps,vU).r*2.3*glow*(1.-day);
o+=vec3(1.,.95,.80)*water*pow(max(dot(reflect(-sun,n),v),0.),22.)*.38*day; float f=1.-max(dot(n,v),0.); o=mix(o,vec3(.40,.66,1.)*(.34+.66*day),pow(f,3.2)*.72); gl_FragColor=vec4(o,1.); }`,
  LINE = `attribute vec3 b; attribute vec3 e; uniform vec2 size; uniform float wide; varying float vA,vS; void main(){ vec4 p=projectionMatrix*viewMatrix*vec4(position,1.), q=projectionMatrix*viewMatrix*vec4(b,1.); vec2 d=(q.xy/q.w-p.xy/p.w)*size; d/=max(length(d),.0001);
float w=(e.z>1.5?2.2:e.z>.5?1.35:.95)*wide+.8; vec4 o=e.x>.5?q:p; vec3 at=e.x>.5?b:position; o.xy+=vec2(-d.y,d.x)*e.y*w/size*o.w; vS=e.y*w; vA=smoothstep(1.,1.10,dot(at,cameraPosition))*(e.z>1.5?.95:e.z>.5?.62:.46); gl_Position=o; }`,
  LINEF = `uniform float show; varying float vA,vS; void main(){ float a=vA*show*clamp(1.6-abs(vS)*.9+.2,0.,1.); gl_FragColor=vec4(vec3(1.,.985,.94),a); }`;
function ball(nx = 128, ny = 64) {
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
          x += q[i] / 100;
          y += q[i + 1] / 100;
          const b = at(x, y),
            n = P.length / 3,
            w = k && y > 41 && x < -66 && x > -142 ? 2 : k;
          for (const [s, t] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
            P.push(a.x, a.y, a.z);
            B.push(b.x, b.y, b.z);
            E.push(s, t, w);
          } // prettier-ignore
          I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
          a = b;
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
async function picture(f, w = 0) {
  const r = await fetch(f);
  if (!r.ok) throw new Error(f);
  const b = await r.blob();
  let m = null;
  if (w) m = await createImageBitmap(b, { resizeWidth: w, resizeHeight: w / 2, resizeQuality: 'high' }).catch(() => null);
  m ||= await createImageBitmap(b);
  const t = new THREE.Texture(m);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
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
      [data, all, here, lamps] = await Promise.all([fetch('globe.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('globe.json')))), picture('globe-world.webp', small ? 2048 : 0), picture('globe-canada.webp'), picture('globe-night.webp', 2048)]),
      uni = { all: { value: all }, here: { value: here }, lamps: { value: lamps }, sun: { value: light() }, thin: { value: 16 }, size: { value: new THREE.Vector2(1, 1) }, wide: { value: 1 }, show: { value: 1 }, glow: { value: 1 } },
      mat = (vertexShader, fragmentShader, x = {}) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader, fragmentShader, ...x }),
      scene = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(FOV, 1, 0.01, 20),
      sky = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat(SKY, SKYF, { depthWrite: false, depthTest: false })),
      earth = new THREE.Mesh(ball(), mat(EARTH, EARTHF)),
      net = new THREE.Mesh(lines(data.L), mat(LINE, LINEF, { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    [sky, earth, net].forEach((m, k) => {
      m.renderOrder = k;
      m.frustumCulled = false;
      scene.add(m);
    });
    return { scene, cam, uni, sky, earth, net, names: names(data.N) };
  })().catch((e) => {
    getting = null; // no signal: another time
    throw e;
  }));
function free() {
  if (!A) return;
  for (const m of [A.sky, A.earth, A.net]) (m.geometry.dispose(), m.material.dispose());
  for (const k of ['all', 'here', 'lamps']) (A.uni[k].value.image.close?.(), A.uni[k].value.dispose());
  A = getting = null;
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
  const d = p.dot(A.cam.position);
  if (d < 1 + rim * V.h) return null;
  v3.copy(p).project(A.cam);
  return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H];
}
const kpp = () => (2 * tan((FOV / 2) * RAD) * V.h * KM) / H; // kilometres in one pixel, in the middle
function lay() {
  // who gets a place: the towns you can play first, then by how much a name matters. Nothing ever covers anything
  const z = kpp() / (W < 700 ? 1.45 : 1), // a small screen shows the same names, as far as there is room
    R = [],
    hit = (a, b, c, d) => R.some((q) => a < q[2] && c > q[0] && b < q[3] && d > q[1]),
    F = box.querySelector('.glc').getBoundingClientRect();
  R.push([F.left - 4, F.top - 4, F.right + 4, F.bottom + 4], [0, 0, W > 700 ? 0 : W, 62], [W / 2 - 150, 0, W / 2 + 150, 64]);
  box.classList.toggle('far', z > 7.5);
  const P = Object.values(PINS).filter((q) => q.xy);
  for (const { xy: [x, y] } of P) R.push([x - 9, y - 9, x + 9, y + 9]); // prettier-ignore
  for (const q of P) {
    // its own side first, any other when that runs off the screen
    const [x, y] = q.xy,
      near = x > -20 && x < W + 20 && y > 0 && y < H;
    let s = q.pref;
    if (near)
      for (const t of [q.pref, q.side, 's', 'n', 'w', 'e']) {
        const a = spot(q, t, x, y),
          m = t === q.side ? 4 : 10;
        if (a[0] < m || a[2] > W - m || a[1] < 66 || hit(...a)) continue;
        s = t;
        break;
      }
    if (s !== q.side) {
      q.e.classList.remove(q.side);
      q.e.classList.add((q.side = s));
    }
    R.push(spot(q, s, x, y));
  }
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
  }
}

// ---------- your towns ----------
const PINS = {};
function pins() {
  const P = box.querySelector('.glp');
  P.innerHTML = '';
  for (const k in TOWNS) {
    const [lon, lat, side] = SPOT[k],
      b = G.base(TOWNS[k]),
      e = document.createElement('button');
    e.className = `glq ${side} ${b ? 'mine' : ''} ${k === id ? 'here' : ''}`;
    e.dataset.g = k;
    e.innerHTML = `<i></i><span><b class=t>${TOWNS[k].name}</b><small>${b ? `Your base, level ${b.l}` : 'No base yet'}</small></span>`;
    P.append(e);
    PINS[k] = { p: at(lon, lat), e, w: e.lastChild.offsetWidth, h: e.lastChild.offsetHeight, pref: side, side, xy: null };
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
  if (near) fly({ lon, lat, h: clip(V.h, LOW * 1.4, W > H ? 0.5 : 0.72) }, 1500);
}

// ---------- flying ----------
export const look = (to, ms = 1) => fly(to, ms), // for the checks
  where = () => ({ ...V });
const full = () => {
  // from here the whole Earth fits on the screen
  const v = (FOV / 2) * RAD,
    a = min(v, Math.atan((tan(v) * W) / H));
  return 1 / sin(a * 0.9) - 1;
};
function fly(to, ms) {
  vel.lon = vel.lat = 0;
  const from = { ...V },
    g = { ...V, ...to };
  return new Promise((done) => {
    trip?.done();
    const far = hypot(wrap(g.lon - from.lon) * cos(g.lat * RAD), g.lat - from.lat);
    trip = { from, to: g, t: 0, ms, hop: clip(far / 90, 0, 1.2) * (abs(log(g.h / from.h)) < 1 ? 1 : 0), done };
  });
}
function tidy() {
  V.lat = clip(V.lat, -82, 84);
  V.lon = wrap(V.lon);
  V.h = clip(V.h, busy ? 0.05 : LOW, full());
}
function size() {
  W = innerWidth;
  H = innerHeight;
  up = W > H ? (H < 520 ? 14 : 34) : 60;
  renderer.setPixelRatio(min(devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  A.cam.aspect = W / H;
  A.cam.setViewOffset(W, H, 0, up, W, H);
  A.uni.size.value.set(W, H);
  dirty = true;
}
function frame(now) {
  if (!on) return;
  requestAnimationFrame(frame);
  const dt = min(50, now - last);
  last = now;
  if (trip) {
    const q = trip;
    q.t = min(1, q.t + dt / q.ms);
    const k = ease(q.t);
    V.lon = q.from.lon + wrap(q.to.lon - q.from.lon) * k;
    V.lat = q.from.lat + (q.to.lat - q.from.lat) * k;
    V.h = exp(log(q.from.h) + (log(q.to.h) - log(q.from.h)) * k) * (1 + q.hop * sin(PI * k));
    dirty = true;
    if (q.t >= 1) {
      trip = null;
      q.done();
    }
  } else if (!ptr.size && hypot(vel.lon, vel.lat) > 0.0004) {
    V.lon += vel.lon * dt;
    V.lat += vel.lat * dt;
    const f = exp(-dt / 420);
    vel.lon *= f;
    vel.lat *= f;
    dirty = true;
  }
  if (!dirty) {
    if (laid) {
      laid = 0;
      lay();
      move();
    }
    return;
  }
  dirty = false;
  draw();
  move();
  if (now - laid > 110) {
    lay();
    move();
    laid = now;
  }
}
function draw() {
  tidy();
  const c = A.cam;
  at(V.lon, V.lat, 1 + V.h, c.position);
  c.up.set(0, 1, 0);
  c.lookAt(0, 0, 0);
  c.near = max(0.01, V.h * 0.4);
  c.far = V.h + 2.5;
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  const z = kpp();
  A.uni.thin.value = clip(22 / max(V.h, 0.3), 14, 60);
  A.uni.glow.value = clip(V.h / 0.7, 0.3, 1); // up close the lights are only a soft patch
  A.uni.show.value = clip(1.5 - z / 22, 0.45, 1);
  A.uni.wide.value = clip(1.5 - z / 12, 0.55, 1.25);
  renderer.render(A.scene, c);
}

// ---------- fingers ----------
const ptr = new Map();
let gone = 0,
  grip = 0,
  when = 0,
  tapped = 0;
const turn = (dx, dy, dt) => {
  // the ground goes with the finger
  const s = (kpp() / KM / RAD) * (V.h > 1.2 ? 1.15 : 1),
    lon = (-dx * s) / max(0.3, cos(V.lat * RAD)),
    lat = dy * s;
  V.lon += lon;
  V.lat += lat;
  if (dt) {
    vel.lon = vel.lon * 0.6 + (lon / dt) * 0.4;
    vel.lat = vel.lat * 0.6 + (lat / dt) * 0.4;
  }
  dirty = true;
};
function zoom(f, x = W / 2, y = H / 2 - up) {
  // closer or further away, around the place under the finger
  trip = null;
  const h = clip(V.h * f, LOW, full()),
    s = (kpp() / KM / RAD) * (1 - h / V.h),
    r = (KM / kpp()) * 0.85; // only while the finger is on the Earth
  const dx = x - W / 2,
    dy = y - (H / 2 - up);
  if (hypot(dx, dy) < r) {
    V.lon += (dx * s) / max(0.3, cos(V.lat * RAD));
    V.lat -= dy * s;
  }
  // and further in than that, over the town you are in, is the way back down to it
  const [lon, lat] = SPOT[id];
  deep = f < 1 && h <= LOW * 1.001 && hypot((V.lon - lon) * 0.6, V.lat - lat) < 1.2 ? deep + (1 - f) : 0;
  if (deep > 0.9) ((deep = 0), close());
  V.h = h;
  dirty = true;
}
let deep = 0;
const mid = () => {
  const L = [...ptr.values()];
  return L[1] ? { x: (L[0].x + L[1].x) / 2, y: (L[0].y + L[1].y) / 2, s: hypot(L[0].x - L[1].x, L[0].y - L[1].y) } : { ...L[0], s: 0 };
};
let from = '';
const off = (k, e) => (PINS[k].xy ? hypot(PINS[k].xy[0] - e.clientX, PINS[k].xy[1] - e.clientY) : 1e9);
function pin(k) {
  G.ui('tap');
  if (k !== sel || V.h > 0.8) choose(k);
  else if (k === id) close();
  else land(k); // tapped twice: down you go
}
function down(e) {
  if (busy || e.target.closest('.glx,.glc')) return;
  box.setPointerCapture(e.pointerId);
  if (!ptr.size) {
    gone = 0;
    from = e.target.closest('.glq')?.dataset.g || ''; // a finger that lands on a town may still be about to spin the globe
    if (from && e.target.tagName === 'I') from = Object.keys(PINS).reduce((m, k) => (off(k, e) < off(m, e) ? k : m), from); // dots close together: the nearest one is meant
  }
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  grip = mid();
  trip = null;
  vel.lon = vel.lat = 0;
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
  turn(m.x - grip.x, m.y - grip.y, ptr.size === 1 ? max(8, now - when) : 0);
  if (m.s && grip.s) zoom(grip.s / max(20, m.s), m.x, m.y);
  grip = m;
  when = now;
  box.classList.add('used');
}
function lift(e) {
  if (!ptr.delete(e.pointerId)) return;
  if (ptr.size) return void (grip = mid());
  if (performance.now() - when > 90) vel.lon = vel.lat = 0;
  if (gone < 6 && e.type === 'pointerup') from ? pin(from) : tap(e.clientX, e.clientY);
}
function tap(x, y) {
  const now = performance.now();
  if (now - tapped < 320) {
    tapped = 0;
    const s = kpp() / KM / RAD,
      dx = x - W / 2,
      dy = y - (H / 2 - up);
    if (hypot(dx, dy) < (KM / kpp()) * 0.85) fly({ lon: V.lon + (dx * s * 0.55) / max(0.3, cos(V.lat * RAD)), lat: V.lat - dy * s * 0.55, h: max(LOW, V.h * 0.45) }, 700);
    return;
  }
  tapped = now;
  let b = null;
  for (const q of A.names) {
    if (!q.on || !q.dot) continue;
    const s = put(q.p),
      d = s ? hypot(clip(x, q.left ? s[0] - q.w : s[0], q.left ? s[0] : s[0] + q.w) - x, s[1] - y) : 99;
    if (d < 18 && (!b || d < b.d)) b = { d, q };
  }
  if (b) say(`${b.q.n} has no map yet.`);
}
let hush = 0;
function say(t) {
  const e = box.querySelector('.gls');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(hush);
  hush = setTimeout(() => e.classList.remove('on'), 2200);
}
function press(e) {
  const b = e.target.closest('[data-g]');
  if (!b || busy) return;
  const a = b.dataset.g,
    L = Object.keys(TOWNS);
  if (PINS[a]) return void (e.detail || pin(a)); // a finger or a mouse was dealt with when it lifted, this is the Enter key
  G.ui(a === 'x' ? 'shut' : 'tap');
  if (a === 'x') return void close();
  if (a === 'prev' || a === 'next') return choose(L[(L.indexOf(sel) + (a === 'next' ? 1 : L.length - 1)) % L.length]);
  if (a === 'go') return void (sel === id ? close() : land(sel));
}
function keys(e) {
  if (busy) return;
  const s = 90,
    k = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
  if (e.key === 'Escape') close();
  else if (k) (e.preventDefault(), turn(...k, 0));
  else if (e.key === '+' || e.key === '=') zoom(0.8);
  else if (e.key === '-') zoom(1.25);
}
function build() {
  box = document.createElement('section');
  box.id = 'globe';
  box.hidden = true;
  box.innerHTML = `<div class=glt></div><div class=glp></div><div class=glh><b class=t>World map</b><small>Drag to spin, ${matchMedia('(pointer: coarse)').matches ? 'pinch' : 'scroll'} to get closer</small></div><button class="x glx" data-g=x aria-label="Back to my street">X</button><div class=gls role=status></div><div class=glc></div>`;
  document.body.append(box);
  const f = document.createElement('div');
  f.id = 'glfog';
  f.innerHTML = '<b class=t>Up we go…</b>';
  document.body.append(f);
  box.addEventListener('click', press);
  box.addEventListener('pointerdown', down);
  box.addEventListener('pointermove', drag);
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(k, lift);
  box.addEventListener('wheel', (e) => (e.preventDefault(), busy || (zoom(exp(clip(e.deltaY, -120, 120) * 0.0024), e.clientX, e.clientY), box.classList.add('used'))), { passive: false });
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
const fog = (v, ms) => {
  const e = document.getElementById('glfog');
  e.style.transitionDuration = `${ms}ms`;
  void e.offsetWidth;
  e.classList.toggle('on', v);
  return wait(ms);
};
export async function open() {
  // true when it is there. False: the pictures could not be fetched
  if (isOn()) return true;
  if (!box) build();
  busy = true;
  was = { x: below.x, y: below.y, d: below.d, max: lim.max };
  lim.max = 10500;
  document.body.classList.add('onglobe');
  const day = light().dot(at(...SPOT[id])) > 0;
  document.getElementById('glfog').classList.toggle('nt', !day);
  flyTo({ x: below.x, y: below.y, d: max(below.d * 1.6, 7000) }); // the town falls away
  try {
    [A] = await Promise.all([load(), fog(true, 620)]);
  } catch {
    lim.max = was.max;
    flyTo(was);
    busy = false;
    document.body.classList.remove('onglobe');
    fog(false, 300);
    return false;
  }
  sel = id;
  hooks.away = true;
  on = true;
  box.className = 'going';
  box.hidden = false;
  A.uni.sun.value.copy(light());
  const [lon, lat] = SPOT[id];
  V = { lon, lat, h: 0.09 };
  size();
  pins();
  card();
  draw();
  move();
  last = performance.now();
  laid = 0;
  requestAnimationFrame(frame);
  if (!history.state?.globe) history.pushState({ ...history.state, globe: 1 }, '');
  fog(false, 900);
  await fly({ lon: -104, lat: 50, h: min(full(), W > H ? (H < 520 ? 1.5 : 2.15) : 3.7) }, 2600);
  box.classList.remove('going');
  busy = false;
  laid = 1;
  return true;
}
async function dive(k) {
  // down through the clouds
  busy = true;
  box.classList.add('going');
  const [lon, lat] = SPOT[k],
    ms = V.h > 0.8 ? 1700 : 1100,
    a = fly({ lon, lat, h: 0.07 }, ms);
  await wait(ms * 0.62);
  await Promise.all([a, fog(true, ms * 0.38)]);
}
async function close(back = false) {
  if (!on || busy) return;
  await dive(id);
  if (!back && history.state?.globe) {
    mine = 1;
    history.back();
  }
  leave();
  fog(false, 700);
}
function leave() {
  on = busy = false;
  box.hidden = true;
  box.classList.remove('going');
  for (const q of A.names) q.e?.remove();
  document.body.classList.remove('onglobe');
  free();
  hooks.away = false;
  lim.max = was.max;
  Object.assign(below, { x: was.x, y: was.y, d: max(was.d * 1.5, 2400) });
  flyTo(was);
  dispatchEvent(new Event('resize')); // the map takes its own sharpness back
  redraw();
}
async function land(k) {
  await dive(k);
  if (G.go(k)) return; // the page opens again over there
  leave();
  fog(false, 400);
}

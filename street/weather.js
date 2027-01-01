// The real weather over town, right now, from Open-Meteo: free, no key. We send the town's own coordinates and nothing else, never where a player is.
// It works with no signal: the last answer counts for 12 hours, after that we guess from the month, the hour and the town.
// Three parts: read() says what it is like out there, effects() says what that does to a fight, and show() lets it snow, rain and blow over the map.
import { TOWN as HERE } from './towns.js';
const KEY = HERE.dir ? `pcw-weather.${HERE.dir.split('/')[1]}` : 'pcw-weather', // every town has its own sky
  EVERY = 20 * 60e3, // ask at most this often, also when the last try failed
  KEEP = 12 * 3600e3, // an answer older than this is no use any more
  TOWN = HERE.at;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  ease = (v, a, b) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  two = (v) => Math.round(v * 100) / 100,
  num = (v, a, b) => (typeof v === 'number' && v >= a && v <= b ? v : null);

// ---------- the sun, worked out here, so day and night are right for the town with no signal and in any time zone ----------
const RAD = Math.PI / 180;
export function sunHeight(ms, lat, lon) {
  // degrees above the horizon, good to a tenth or so
  const d = ms / 864e5 - 10957.5, // days since noon on the first of January 2000
    g = (357.528 + 0.9856003 * d) * RAD,
    l = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD,
    tilt = 23.439 * RAD,
    up = Math.asin(Math.sin(tilt) * Math.sin(l)),
    round = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)),
    h = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD - round;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(up) + Math.cos(lat * RAD) * Math.cos(up) * Math.cos(h)) / RAD;
}

// ---------- asking ----------
let at = TOWN,
  clock = () => Date.now(),
  tell = null, // called when the picture over town should change
  last = null, // the last good answer: { at, t, feels, wind, gust, from, depth, cloud, code, wet, vis }
  asked = 0,
  busy = false,
  begun = false,
  told = '';
const ASK = 'temperature_2m,apparent_temperature,precipitation,snow_depth,cloud_cover,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,visibility';
function load() {
  try {
    const q = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!q || !q.town || Math.abs(q.town[0] - at[0]) > 0.05 || Math.abs(q.town[1] - at[1]) > 0.05) return; // that was about another town
    asked = num(q.asked, 0, clock()) || 0;
    if (q.last && num(q.last.at, 0, clock() + 6e4) && num(q.last.t, -70, 60) !== null) last = q.last;
  } catch {
    /* nothing kept, or a private window */
  }
}
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ town: at, asked, last }));
  } catch {
    /* private window: we ask again next time */
  }
}
function take(j) {
  // never trust an answer: every number has to make sense, and without a temperature there is no answer
  const c = j && j.current;
  if (!c || num(c.temperature_2m, -70, 60) === null) return false;
  const t = c.temperature_2m,
    was = last && clock() - last.at < 2 * 3600e3 ? last.wet || 0 : 0,
    fell = num(c.precipitation, 0, 200) || 0;
  last = {
    at: clock(),
    t,
    feels: num(c.apparent_temperature, -90, 70) ?? t,
    wind: num(c.wind_speed_10m, 0, 250) ?? 10,
    gust: num(c.wind_gusts_10m, 0, 350) ?? 0,
    from: num(c.wind_direction_10m, 0, 360) ?? 300,
    depth: num(c.snow_depth, 0, 10), // metres on the ground, or null when they do not know
    cloud: (num(c.cloud_cover, 0, 100) ?? 50) / 100,
    code: num(c.weather_code, 0, 99) ?? 1,
    vis: num(c.visibility, 0, 2e5) ?? 2e4, // metres
    wet: t > 0 && fell > 0 ? 1 : was * 0.6, // roads stay wet for a while after the rain
  };
  return true;
}
async function ask() {
  const t = clock();
  if (busy || t - asked < EVERY || (globalThis.document && document.hidden) || (globalThis.navigator && navigator.onLine === false) || !globalThis.fetch) return;
  busy = true;
  asked = t;
  keep();
  const stop = new AbortController(),
    late = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${at[0].toFixed(2)}&longitude=${at[1].toFixed(2)}&current=${ASK}`, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: stop.signal,
    });
    if (r.ok && take(await r.json())) keep();
  } catch {
    /* no signal, or they are having a bad day too: the last answer or a guess will do */
  }
  clearTimeout(late);
  busy = false;
  news();
}

// ---------- no answer: what would be believable here, this month, at this hour ----------
// the middle of each month in Lloydminster: [average °C, how far day and night are apart]; other towns bring their own
const YEAR = HERE.year || [[-14.5, 9], [-12, 10], [-5.5, 10], [4, 12], [10.5, 13], [15, 12], [17.5, 12], [16.5, 12.5], [10.5, 12], [4, 10.5], [-5.5, 8.5], [-12.5, 8.5]]; // prettier-ignore
const dice = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function guess(ms) {
  // the same answer for everybody in town at the same moment, changing every six hours
  const [lat, lon] = at,
    far = Math.abs(lat),
    d = new Date(ms + (lat < 0 ? 182.6 * 864e5 : 0)), // down south the year is the other way round
    m = d.getUTCMonth() + (d.getUTCDate() - 15) / 30.4,
    a = YEAR[(Math.floor(m) + 12) % 12],
    b = YEAR[(Math.floor(m) + 13) % 12],
    f = m - Math.floor(m),
    avg = a[0] + (b[0] - a[0]) * f + (HERE.year ? 0 : (53.3 - far) * 0.85),
    turn = Math.floor(ms / 216e5) + Math.round(lat * 7 + lon * 3),
    [x, y, z] = [dice(turn), dice(turn + 0.37), dice(turn + 0.71)],
    day = dice(Math.floor(ms / 864e5) + 0.13) - 0.5,
    sun = sunHeight(ms - 2 * 3600e3, lat, lon), // warmest two hours after noon
    t = avg + day * 11 + (a[1] / 2) * clamp(sun / 30, -1, 1) - 1,
    wind = 9 + 26 * y * y,
    wet = x < (avg < -2 ? 0.24 : 0.17), // how often something falls
    code = wet ? (t < 0.5 ? (z < 0.7 ? 71 : 73) : avg > 12 && z > 0.72 ? 95 : z < 0.6 ? 61 : 63) : x < 0.5 ? 1 : x < 0.78 ? 2 : 3,
    deep = far > 30 ? 0.3 * ease(-avg, -0.5, 13) : 0;
  return { at: ms, t, feels: t - (t < 8 ? Math.sqrt(wind) * 1.2 : 0), wind, gust: wind * 1.5, from: 290 + 60 * (z - 0.5), depth: deep, cloud: wet ? 0.95 : [0.15, 0.45, 0.9][code - 1], code, vis: wet ? 8000 : 3e4, wet: wet && t > 1 ? 1 : 0 }; // prettier-ignore
}

// ---------- what it is like out there ----------
// how hard it comes down, by the code they send (the world's weather stations all use the same list). OURS: the strengths
const FALL = { 71: 0.3, 73: 0.62, 75: 1, 77: 0.18, 85: 0.5, 86: 0.95 },
  RAIN = { 51: 0.18, 53: 0.28, 55: 0.42, 56: 0.25, 57: 0.45, 61: 0.35, 63: 0.65, 65: 1, 66: 0.35, 67: 0.7, 80: 0.4, 81: 0.7, 82: 1, 95: 0.75, 96: 0.85, 99: 1 };
function say(w) {
  // one short line, the way you would say it in town
  const t = Math.round(w.t),
    deg = t < 0 ? `Minus ${-t}` : t === 0 ? 'Zero' : t < 10 ? `Plus ${t}` : `${t} degrees`,
    dark = w.night > 0.6;
  let s;
  if (w.code >= 95) s = w.code > 95 ? 'thunder and hail' : 'thunderstorm';
  else if (w.ice) s = 'freezing rain';
  else if (w.drift > 0.45 && w.fall > 0.25) s = 'blizzard';
  else if (w.drift > 0.22) s = 'blowing snow';
  else if (w.fall > 0) s = w.fall > 0.8 ? 'heavy snow' : w.fall > 0.4 ? 'snow' : 'a few flakes';
  else if (w.rain > 0) s = w.rain > 0.8 ? 'pouring rain' : w.rain > 0.3 ? 'rain' : 'a bit of rain';
  else if (w.fog > 0.35) s = w.t < -12 ? 'ice fog' : 'fog';
  else if (w.feels < -39) s = 'plug in the truck';
  else if (w.wind > 58) s = 'hold on to your hat';
  else if (w.wind > 38) s = 'windy';
  else if (w.t > 29.5) s = 'find some shade';
  else if (w.cloud < 0.22) s = dark ? 'clear night' : 'clear sky';
  else if (w.cloud < 0.6) s = 'some cloud';
  else s = dark ? 'cloudy night' : 'grey sky';
  return `${deg}, ${s}`;
}
let made = null,
  madeAt = -1e9;
export function read() {
  // everything about the weather at this moment. ok = measured, not guessed. Cheap to call: it is only worked out again every few seconds
  const ms = clock();
  if (made && Math.abs(ms - madeAt) < 5000) return made;
  const ok = !!last && ms - last.at < KEEP,
    q = ok ? last : guess(ms),
    h = sunHeight(ms, at[0], at[1]),
    fall = FALL[q.code] || 0,
    rain = RAIN[q.code] || 0,
    depth = q.depth ?? guess(ms).depth,
    loose = clamp(depth / 0.05 + fall * 0.5) * (q.t < -0.5 ? 1 : 0),
    blow = Math.max(q.wind, q.gust * 0.72),
    w = {
      ok,
      at: q.at,
      t: q.t,
      feels: q.feels,
      wind: q.wind, // km/h
      gust: q.gust,
      from: q.from, // where the wind comes from: 0 north, 90 east
      snow: two(Math.max(depth > 0.004 ? 1 - Math.exp(-depth / 0.055) : 0, q.t < 1 ? fall * 0.35 : 0)), // on the ground: 12 cm is white with the road showing
      deep: two(ease(depth, 0.06, 0.4)), // enough to wade through
      fall: two(fall), // snow in the air
      drift: two(ease(blow, 27, 60) * loose), // snow the wind picks up off the fields
      rain: two(rain),
      wet: two(q.t > 0 ? Math.max(rain ? 0.55 + 0.45 * rain : 0, ms - q.at < 2 * 3600e3 ? (q.wet || 0) * 0.5 : 0) : 0), // the roads
      ice: q.code === 56 || q.code === 57 || q.code === 66 || q.code === 67,
      cloud: two(q.cloud),
      fog: 0,
      code: q.code,
      night: two(1 - ease(h, -6.5, 0.8)), // from sundown to the end of dusk
      sun: two(h),
      noon: two(ease(h, 6, 16)), // 0 low golden light, 1 plain daylight
      am: sunHeight(ms + 6e5, at[0], at[1]) > h, // the sun is on its way up
    };
  const murk = q.code === 45 || q.code === 48 ? Math.max(0.5, 1 - ease(q.vis, 100, 2500)) : fall || rain || w.drift > 0.2 ? 0 : 1 - ease(q.vis, 300, 2500);
  w.fog = two(clamp(murk));
  w.word = say(w);
  made = w;
  madeAt = ms;
  return w;
}

// ---------- what it does to a fight. Small, the same for both sides, and one plain sentence for each. All of this is OURS ----------
export function effects(w = read()) {
  // times the normal value: speed = squads on foot and on wheels, heavy = tanks and trucks on tracks, range = long rifles and towers,
  // see = how far anybody notices anybody, lob = mortars and drones. Heat and a clear day change nothing
  const cold = ease(-w.feels, 26, 44) * 0.06,
    snow = w.ice ? 0.07 : Math.max((w.deep || 0) * 0.07, (w.fall || 0) * 0.04),
    slow = Math.min(0.11, cold + snow),
    white = Math.max(w.drift || 0, (w.fall || 0) * 0.45),
    murk = Math.max(w.fog || 0, white),
    blow = ease(Math.max(w.wind || 0, (w.gust || 0) * 0.72), 36, 72),
    e = { speed: 1, heavy: 1, range: 1, see: 1, lob: 1, word: '', words: [] };
  // less than that nobody would notice, so it does not count at all
  if (murk > 0.2) {
    e.range = two(1 - 0.18 * murk);
    e.see = two(1 - 0.25 * murk);
    e.words.push(`${w.fog >= white ? 'Fog' : w.drift > 0.2 ? 'Blowing snow' : 'Thick snow'}: rifles and towers see less far.`);
  }
  if (slow > 0.02) {
    e.speed = two(1 - slow);
    e.heavy = two(1 - slow / 3);
    e.words.push(`${w.ice ? 'Ice on the roads' : cold > snow ? 'Bitter cold' : 'Snow on the ground'}: everyone is a little slower, tanks barely notice.`);
  }
  if (blow > 0.15) {
    e.lob = two(1 - 0.18 * blow);
    e.words.push('Strong wind: mortars and drones miss more often.');
  }
  e.word = e.words[0] || '';
  return e;
}

// ---------- what the sky over the map should look like ----------
const back = (y) => 0.5 - Math.sin(Math.asin(1 - 2 * clamp(y)) / 3); // undoes ease()
export function mood(w = read()) {
  // exactly what setMood in map.js takes: { hour, snow }. Its hour is not the time on your watch. The map has light for a day that starts at 6 and
  // ends at 21.5, so we give it the hour of that day that looks like the sun outside: in December noon here is still a low sun
  const up = 1 - w.night,
    day = Math.min(1, w.noon + (1 - w.noon) * 0.7 * ease(w.cloud, 0.6, 1)); // under a grey sky there is no golden hour
  const h = up < 0.999 ? 6 + 1.5 * back(up) : 8.5 + 2.5 * back(day);
  return { hour: two(w.am ? h : up < 0.999 ? 27.5 - h : 18.5 - 2.5 * back(day)), snow: w.snow };
}
function news() {
  // tell the game, but only when something you can see has changed
  made = null;
  const w = read(),
    m = mood(w),
    s = [Math.round(m.hour * 20), Math.round(m.snow * 25), w.word, w.ok].join();
  if (s === told) return;
  told = s;
  if (tell)
    try {
      tell(m, w);
    } catch {
      /* the weather must never stop the game */
    }
}
export function init(o = {}) {
  // at = [lat, lon] of the town, now = a clock (for tests), mood = called with (mood(w), w) when the light, the snow or the line on screen changes
  if (o.at) at = o.at;
  if (o.now) clock = o.now;
  if (o.mood) tell = o.mood;
  made = last = null;
  asked = 0;
  load();
  news();
  ask();
  if (begun || !globalThis.document) return;
  begun = true;
  setInterval(() => {
    if (document.hidden) return;
    news();
    ask();
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    news();
    ask();
  });
}

// ---------- the weather over the map: flakes, rain and drifting snow in front of the camera, and the light of a grey, misty or stormy day ----------
// Costs two small draws, and none when nothing falls. Flakes live on the screen, not in the town: they only drift along when you move the map.
const FLAKES = 560, // on a phone screen. A big screen gets up to twice as many
  SNAKES = 40;
const AIR = {
  vertexShader: `attribute vec4 seed; uniform vec2 off[4], go, px; uniform vec4 look; uniform float time; varying vec2 q; varying float a, soft;
  void main(){
    float n=floor(seed.z*3.999), f=(n+.5)*.25, luck=fract(seed.w*7.31); // four depths: 0 far away, 3 right in front of you
    vec2 p=fract(seed.xy+off[int(n)]+(1.-look.w)*vec2(sin(time*(.5+luck)+seed.w*40.),sin(time*(.4+luck*.6)+seed.x*31.)*.5)*.010)*1.2-.1;
    float size=mix(look.x,look.y,f*f)*(.65+.7*luck), fast=length(go*px)*(.45+f); vec2 d=normalize(go*px+vec2(1e-4,0.));
    vec2 c=d*position.y*(size+fast*look.z)+vec2(-d.y,d.x)*position.x*size;
    q=position.xy; soft=mix(.55,.05,f)*(1.-look.w); a=mix(.95,.6,f)*(.6+.4*luck);
    gl_Position=vec4((p+c/px)*2.-1.,0.,1.); }`,
  fragmentShader: `uniform vec4 tint, look; uniform float rim; varying vec2 q; varying float a, soft;
  void main(){
    if(look.w>.5){ gl_FragColor=vec4(tint.rgb,tint.a*a*(1.-abs(q.x))*smoothstep(-1.,.7,q.y)*smoothstep(1.,.8,q.y)); return; }
    float r=length(q); gl_FragColor=vec4(tint.rgb*mix(vec3(1.),vec3(.60,.69,.82),smoothstep(.25,.95,r)*rim),tint.a*a*(1.-smoothstep(soft,1.,r))); }`, // by day a flake has a bluish edge, or you would not see it against a white street
};
const DRIFT = {
  // long thin tongues of loose snow sliding over the ground with the wind
  vertexShader: `attribute vec4 seed; uniform vec2 off, way; uniform vec4 box; uniform float time; varying vec2 q; varying float a, s;
  void main(){
    vec2 g=fract(seed.xy+off)-.5, side=vec2(-way.y,way.x); float u=position.x, l=box.z*mix(.05,.13,seed.z), w=l*mix(.07,.15,seed.w);
    vec2 p=box.xy+g*box.z+way*u*l+side*(position.y*w+(sin(u*2.6+seed.w*19.+time*1.7)+sin(u*5.1+seed.z*23.-time*2.3)*.4)*w*.9);
    a=smoothstep(.5,.34,max(abs(g.x),abs(g.y)))*(.45+.55*seed.w); q=position.xy; s=seed.z*50.+time*.8;
    gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.9,-p.y,1.); }`,
  fragmentShader: `uniform vec4 tint; varying vec2 q; varying float a, s;
  void main(){ float e=1.-q.y*q.y; gl_FragColor=vec4(tint.rgb,tint.a*a*e*e*smoothstep(-1.,-.2,q.x)*smoothstep(1.,.5,q.x)*(.62+.38*sin(q.x*11.+q.y*2.5-s*3.))); }`,
};
export function show({ THREE, scene, cam, uni, lite = { value: 0 }, on = () => true, flash = null }) {
  // on() = the sky button stands on Live. flash(near 0..1) is called with every lightning, so the sound can follow
  const q = new THREE.PlaneGeometry(2, 2),
    still = globalThis.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false },
    luck = (n) => Float32Array.from({ length: n * 4 }, (_, i) => dice(i + 0.5)),
    layer = (shape, n, shader, uniforms, order) => {
      const g = new THREE.InstancedBufferGeometry();
      g.index = shape.index;
      g.setAttribute('position', shape.attributes.position);
      g.setAttribute('seed', new THREE.InstancedBufferAttribute(luck(n), 4));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...shader, uniforms, transparent: true, depthWrite: false, depthTest: order < 20, side: THREE.DoubleSide }));
      m.frustumCulled = false;
      m.renderOrder = order;
      m.visible = false;
      scene.add(m);
      return m;
    },
    V2 = () => new THREE.Vector2(),
    V4 = () => new THREE.Vector4(),
    A = { off: { value: [V2(), V2(), V2(), V2()] }, go: { value: V2() }, px: { value: V2() }, look: { value: V4() }, tint: { value: V4() }, rim: { value: 0 }, time: { value: 0 } },
    B = { off: { value: V2() }, way: { value: V2() }, box: { value: V4() }, tint: { value: V4() }, time: A.time },
    air = layer(q, FLAKES * 2, AIR, A, 24),
    low = layer(new THREE.PlaneGeometry(2, 2, 7, 1), SNAKES, DRIFT, B, 13),
    E = { fall: 0, rain: 0, drift: 0, fog: 0, cloud: 0, wet: 0 }, // what you see now, on its way to what it is
    was = { amb: new THREE.Color(), sunC: new THREE.Color(), sky: new THREE.Color(), haze: new THREE.Color(), hazeK: 0, wet: 0, thick: 0 },
    grey = new THREE.Color();
  let then = 0,
    spot = null,
    bolt = 0,
    nextBolt = 0,
    put = false;
  const before = () => {
    const now = performance.now(),
      dt = Math.min(0.1, (now - then) / 1000),
      w = read(),
      live = on(),
      k = 1 - Math.exp(-dt * 0.9);
    then = now;
    for (const n in E) E[n] += ((live ? w[n] : 0) - E[n]) * (Math.abs(E[n]) + (live ? w[n] : 0) < 0.004 ? 1 : k);
    const n = uni.night.value,
      near = 1 - ease(cam.d, 1400, 1850), // from high up there is nothing to see falling, and the map is not redrawn all the time there
      d = 0.536 * cam.d, // metres from the bottom to the top of the picture
      wide = innerWidth / innerHeight,
      sa = Math.sin(cam.a),
      ca = Math.cos(cam.a),
      to = (w.from + 180) * RAD,
      wx = Math.sin(to) * w.wind,
      wy = Math.cos(to) * w.wind,
      side = (wx * ca - wy * sa) / 40, // the wind as you see it: to the right, and away from you
      away = (wx * sa + wy * ca) / 40;
    // ---- what falls ----
    const wet = E.rain > E.fall,
      much = Math.max(E.fall, E.rain, E.drift * 0.55);
    air.visible = much > 0.02 && near > 0.01 && !lite.value && !still.matches;
    A.time.value = (now / 1000) % 1000;
    if (!spot) spot = { x: cam.x, y: cam.y };
    const mx = cam.x - spot.x,
      my = cam.y - spot.y,
      jump = Math.hypot(mx, my) > d;
    spot.x = cam.x;
    spot.y = cam.y;
    if (air.visible) {
      const vx = side * (wet ? 0.3 : 0.42),
        vy = (wet ? -1.9 : -0.13 - 0.05 * E.fall) + away * (wet ? 0.2 : 0.3),
        px = jump ? 0 : -(mx * ca - my * sa) / (d * wide),
        py = jump ? 0 : (-(mx * sa + my * ca) * 0.707) / d;
      A.go.value.set(vx, vy);
      A.px.value.set(innerWidth, innerHeight);
      A.off.value.forEach((o, i) => {
        const f = (i + 0.5) / 4;
        o.x = (o.x + (vx * (0.45 + f) * dt + px * (1 + f)) / 1.2) % 1;
        o.y = (o.y + (vy * (0.45 + f) * dt + py * (1 + f)) / 1.2) % 1;
      });
      if (wet) A.look.value.set(0.7, 1.35, 0.021, 1);
      else A.look.value.set(1.05, 5.2, 0.014, 0);
      A.rim.value = 1 - n;
      if (wet) A.tint.value.set(0.84 - 0.26 * n, 0.9 - 0.24 * n, 0.97 - 0.18 * n, (0.66 - 0.12 * n) * near);
      else A.tint.value.set(1 - 0.16 * n, 1 - 0.11 * n, 1 - 0.03 * n, (0.95 - 0.25 * n) * near);
      air.geometry.instanceCount = Math.round(FLAKES * clamp((innerWidth * innerHeight) / 33e4, 0.8, 2) * Math.min(1, Math.pow(much, 0.7)) * (wet ? 0.9 : 1));
    }
    // ---- loose snow over the ground ----
    low.visible = E.drift > 0.03 && near > 0.01 && !lite.value && !still.matches;
    if (low.visible) {
      const box = cam.d * 1.35,
        v = Math.max(1, Math.hypot(wx, wy));
      B.box.value.set(cam.x, cam.y + 0.0001, box, 0);
      B.way.value.set(wx / v, wy / v);
      B.off.value.x = (B.off.value.x + ((wx / 3.6) * dt * 1.6) / box - (jump ? 0 : mx / box)) % 1;
      B.off.value.y = (B.off.value.y + ((wy / 3.6) * dt * 1.6) / box - (jump ? 0 : my / box)) % 1;
      B.tint.value.set(0.9 - 0.2 * n, 0.95 - 0.17 * n, 1 - 0.12 * n, Math.min(1, 0.35 + E.drift) * 0.85 * near); // a little blue, so it shows on white fields and on black roads
      low.geometry.instanceCount = Math.round(SNAKES * (0.4 + 0.6 * E.drift));
    }
    // ---- the light. It is put back after the picture is drawn, so the map keeps its own ----
    const g = ease(E.cloud, 0.5, 1),
      F = (1 - (1 - E.fog * 0.9) * (1 - E.drift * 0.62) * (1 - E.fall * 0.34) * (1 - E.rain * 0.3)) * (1 - 0.55 * ease(cam.d, 1400, 4200));
    put = g > 0.01 || F > 0.01 || E.wet > 0.01;
    if (!put) return;
    for (const c of ['amb', 'sunC', 'sky', 'haze']) was[c].copy(uni[c].value);
    was.hazeK = uni.hazeK.value;
    was.wet = uni.wet.value;
    if (uni.thick) was.thick = uni.thick.value;
    const snow = uni.snow.value,
      S = uni.sky.value,
      H = uni.haze.value,
      l = S.r * 0.3 + S.g * 0.59 + S.b * 0.11;
    uni.sunC.value.multiplyScalar(1 - 0.84 * g * (1 - n));
    const M = uni.amb.value,
      m = M.r * 0.3 + M.g * 0.59 + M.b * 0.11;
    M.lerp(grey.setRGB(m, m * 1.01, m * 1.05), 0.8 * g * (1 - n)); // without the blue of the sky, or the snow would look like ice
    M.multiplyScalar(1 + 0.4 * g * (1 - n) + 0.22 * g * n * (0.3 + 0.7 * snow)); // clouds spread the light, and a snowy night under cloud is never dark
    S.lerp(grey.setRGB(l, l, l * 1.03), 0.75 * g);
    const white = 0.1 * Math.max(E.fall, E.drift) * (1 - n); // snow in the air is brighter than fog
    const lit = 0.09 * E.fog * n; // fog at night is lit from below by the street lamps
    H.lerp(grey.setRGB(0.83 - 0.7 * n + white + lit * 1.15, 0.855 - 0.71 * n + white + lit, 0.88 - 0.7 * n + white + lit), Math.min(1, g * 0.5 + F));
    uni.hazeK.value += (0.9 / cam.d - was.hazeK) * Math.pow(F, 1.15);
    if (uni.thick) uni.thick.value = F;
    uni.wet.value = Math.max(was.wet, E.wet * (1 - snow));
    // ---- lightning ----
    if (live && w.code >= 95 && !still.matches) {
      if (!nextBolt) nextBolt = now + 3000 + 6000 * Math.random();
      if (now > nextBolt) {
        bolt = now;
        nextBolt = now + 7000 + 17000 * Math.random();
        if (flash) flash(0.3 + 0.7 * Math.random());
      }
      const s = (now - bolt) / 1000,
        on = s < 0.07 ? 1 : s < 0.12 ? 0.15 : s < 0.3 ? 0.75 * (1 - (s - 0.12) / 0.18) : 0;
      if (on > 0) {
        uni.amb.value.addScalar(on * (0.22 + 0.3 * n));
        H.addScalar(on * 0.12);
      }
    }
  };
  const after = () => {
    if (!put) return;
    for (const c of ['amb', 'sunC', 'sky', 'haze']) uni[c].value.copy(was[c]);
    uni.hazeK.value = was.hazeK;
    uni.wet.value = was.wet;
    if (uni.thick) uni.thick.value = was.thick;
  };
  const b0 = scene.onBeforeRender,
    a0 = scene.onAfterRender;
  scene.onBeforeRender = function (...a) {
    b0.apply(this, a);
    before();
  };
  scene.onAfterRender = function (...a) {
    a0.apply(this, a);
    after();
  };
  return E;
}

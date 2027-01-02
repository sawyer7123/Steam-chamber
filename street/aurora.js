// The real northern lights. NOAA measures them every few minutes and says how likely they are over every spot on Earth; when they are over your town, they are over the map too.
// One small read after the map has opened, at most every half hour. Without a signal the last one counts for three hours. What they do to a fight is OURS.
import * as W from './weather.js';
import { TOWN, id as HERE } from './towns.js';
import { frame } from './sky.js';
import { AURORA } from './places-art.js';
const URL_ = 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json',
  KEY = 'pcw-lights',
  KEEP = 3 * 36e5,
  EVERY = 30 * 6e4,
  LO = 3, // the picture for the card: a dot every 3 degrees round the pole, every 2 from 40 north up
  LA = 2;
let G = null,
  now_ = null, // { at, v: over the town, n: a bit farther north, m: the picture }
  force = false,
  tried = 0;
const clamp = (v) => Math.max(0, Math.min(1, v));
const towns = () => {
  const f = frame(HERE);
  return [f.lat, (f.lon + 360) % 360];
};
function keep() {
  try {
    const q = JSON.parse(localStorage.getItem(KEY));
    if (q && q.p && Date.now() - q.at < KEEP) now_ = q;
  } catch {
    /* the next one will do */
  }
}
async function get() {
  if (Date.now() - tried < EVERY || (now_ && Date.now() - now_.at < EVERY) || navigator.onLine === false || document.hidden) return;
  tried = Date.now();
  const r = await fetch(URL_);
  if (!r.ok) return;
  const J = await r.json(),
    C = J.coordinates,
    V = new Uint8Array(360 * 51); // 40 to 90 north
  for (const [x, y, v] of C) if (y >= 40) V[x * 51 + y - 40] = Math.min(99, v);
  let m = '';
  for (let x = 0; x < 360; x += LO) for (let y = 0; y <= 50; y += LA) m += String.fromCharCode(48 + Math.round(V[x * 51 + y] / 2)); // 0 to 49 as one letter each
  const p = {}; // for all of our towns at once
  const one = (la, lo) => {
    const at = (a, b) => V[((Math.round(b) + 360) % 360) * 51 + Math.max(0, Math.min(50, Math.round(a) - 40))];
    let n = 0;
    for (let a = 1; a <= 6; a++) for (let b = -4; b <= 4; b += 2) n = Math.max(n, at(la + a, lo + b));
    return [Math.max(at(la, lo), at(la + 0.5, lo), at(la - 0.5, lo)), n];
  };
  for (const k of ['lloyd', 'fortmac', 'calgary', 'edmonton']) {
    const f = frame(k);
    p[k] = one(f.lat, (f.lon + 360) % 360);
  }
  now_ = { at: Date.now(), t: J['Forecast Time'], p, m };
  try {
    localStorage.setItem(KEY, JSON.stringify(now_));
  } catch {
    /* full or private */
  }
}
export function read() {
  // k = how strong they are over this town, 0 to 1, dark and clear = can you see them
  const q = now_ && Date.now() - now_.at < KEEP ? now_.p[HERE] || [0, 0] : null,
    w = W.read();
  return { ok: !!q, v: q ? q[0] : 0, n: q ? q[1] : 0, k: q ? clamp(Math.max(q[0] / 45, (q[1] - 12) / 75)) : 0, dark: w.night > 0.55, clear: w.cloud < 0.8 && !w.fog, at: now_ && now_.at };
}
export const on = () => {
  if (force) return true;
  const r = read();
  return r.k >= 0.2 && r.dark && r.clear && (!G || G.live());
};
const strong = () => (force ? 0.9 : read().k);
export const forced = () => force;
export function test() {
  force = !force;
  step();
  return force;
}
export function air(w) {
  // solar storms really do this to radios. Guns with spotters reach less far at people, whatever is steered by radio misses more often
  if (!on()) return w;
  const k = 0.5 + 0.5 * strong(),
    a = w ? [...w.a] : [1, 1, 1, 1];
  a[2] *= 1 - 0.1 * k;
  a[3] *= 1 - 0.2 * k;
  return { a, say: `Northern lights: the radios are jammed. Towers reach less far, drones and mortars miss more often.${w ? ` ${w.say}` : ''}` };
}

// ---------- on the screen ----------
const cv = document.createElement('canvas'),
  btn = document.createElement('button');
cv.id = 'auc';
cv.width = 72;
cv.height = 128;
btn.className = 'aub';
btn.hidden = true;
btn.dataset.a = 'au-card';
(document.getElementById('world') || document.body).append(cv); // over the map, under every button
document.body.append(btn);
const g = cv.getContext('2d');
let strip = null,
  timer = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)');
function make() {
  // one ray of light: green at the foot, violet where it runs out
  strip = document.createElement('canvas');
  strip.width = 3;
  strip.height = 64;
  const c = strip.getContext('2d');
  [[0, 90, 255, 160], [1, 120, 235, 255], [2, 190, 90, 255]].forEach(([x, r, q, b]) => {
    const f = c.createLinearGradient(0, 0, 0, 64);
    f.addColorStop(0, `rgba(150,70,230,0)`);
    f.addColorStop(0.35, `rgba(${Math.round((150 + r) / 2)},${Math.round((70 + q) / 2)},${Math.round((230 + b) / 2)},.28)`);
    f.addColorStop(0.82, `rgba(${r},${q},${b},.85)`);
    f.addColorStop(0.93, `rgba(${r},255,${b},.5)`);
    f.addColorStop(1, `rgba(${r},${q},${b},0)`);
    c.fillStyle = f;
    c.fillRect(x, 0, 1, 64);
  });
}
function wave(ms) {
  const t = ms / 1000,
    k = strong(),
    w = cv.width,
    h = cv.height;
  if (!strip) make();
  g.clearRect(0, 0, w, h);
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, `rgba(40,230,140,${0.2 * k})`);
  wash.addColorStop(0.5, `rgba(30,190,130,${0.1 * k})`);
  wash.addColorStop(1, `rgba(30,150,140,${0.05 * k})`);
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  for (let n = 0; n < 3; n++)
    for (let x = 0; x < w; x++) {
      const u = x / w + n * 0.37,
        y = h * (0.2 + 0.13 * n) + Math.sin(u * 5.2 + t * (0.21 + n * 0.07)) * h * 0.07 + Math.sin(u * 11 - t * 0.33 + n) * h * 0.025, // where the foot of this ray is
        a = (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(u * 17 + t * 0.9 + n * 2))) * (0.72 + 0.28 * Math.sin(u * 61 - t * 1.7)) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(u * 3.1 - t * 0.13 + n * 1.7))),
        l = h * (0.24 + 0.12 * (0.5 + 0.5 * Math.sin(u * 23 + t * 0.6)));
      if (a < 0.03) continue;
      g.globalAlpha = Math.min(1, a * (0.5 + 0.5 * k));
      g.drawImage(strip, n === 2 ? 1 : n, 0, 1, 64, x, y - l, 1.4, l * 1.12);
    }
  g.globalAlpha = 1;
}
function step() {
  // once a second: are they there, and is this a moment to show them
  const up = on() && !document.hidden && G && !G.hide();
  cv.classList.toggle('on', !!up);
  btn.hidden = !(up && !G.raid);
  if (up) {
    const t = `${force ? 'Test' : `${Math.max(read().v, read().n)}%`}`;
    if (btn.dataset.t !== t) ((btn.dataset.t = t), (btn.innerHTML = `${AURORA}<span>${t}</span>`), btn.setAttribute('aria-label', 'Northern lights'));
  }
  if (up && !timer) {
    wave(performance.now());
    if (!still.matches) timer = setInterval(() => wave(performance.now()), 90);
  } else if (!up && timer) timer = clearInterval(timer);
}
function oval() {
  // the ring of light round the pole as NOAA sees it, with your town on it
  const c = document.createElement('canvas'),
    R = 150;
  c.width = 640;
  c.height = 240;
  const q = c.getContext('2d'),
    at = (lo, la) => {
      const a = ((lo + 110) * Math.PI) / 180, // the pole at the top, Alberta in front
        r = ((90 - la) / 50) * R * 1.9;
      return [320 + Math.sin(a) * r, 18 + Math.cos(a) * r * 0.66];
    };
  q.fillStyle = '#081226';
  q.fillRect(0, 0, 640, 240);
  q.strokeStyle = '#ffffff1c';
  for (let la = 50; la < 90; la += 10) {
    q.beginPath();
    for (let lo = 0; lo <= 360; lo += 5) q.lineTo(...at(lo, la));
    q.stroke();
  }
  if (now_ && now_.m)
    for (let x = 0, i = 0; x < 360; x += LO)
      for (let y = 40; y <= 90; y += LA, i++) {
        const v = now_.m.charCodeAt(i) - 48;
        if (v < 2) continue;
        const [X, Y] = at(x, y);
        q.fillStyle = `rgba(${v > 24 ? 190 : 70},255,${v > 24 ? 120 : 160},${Math.min(0.85, 0.08 + v / 34)})`;
        q.beginPath();
        q.ellipse(X, Y, 3 + (90 - y) * 0.28, 5, 0, 0, 7);
        q.fill();
      }
  const [la, lo] = towns(),
    [X, Y] = at(lo, la);
  q.fillStyle = '#ffc53d';
  q.strokeStyle = '#17110b';
  q.lineWidth = 3;
  q.beginPath();
  q.arc(X, Y, 8, 0, 7);
  q.fill();
  q.stroke();
  q.font = '22px L, sans-serif';
  q.textAlign = 'center';
  q.lineWidth = 5;
  q.strokeText(TOWN.name, X, Y - 15);
  q.fillText(TOWN.name, X, Y - 15);
  return c.toDataURL('image/png');
}
export function card() {
  const r = read(),
    a = on(),
    top = Math.max(r.v, r.n),
    ago = r.at ? Math.max(1, Math.round((Date.now() - r.at) / 6e4)) : 0;
  G.card(
    'Northern lights',
    `<img class=auh src="${oval()}" alt="The ring of northern lights round the pole right now"><div class="aun t">${r.ok ? `${top}%` : '?'}<small>${r.ok ? `${r.v >= r.n ? `right over ${TOWN.name}` : `just north of ${TOWN.name}`}, ${ago} min ago` : 'No signal. They will be back'}</small></div>
<p>${force ? 'You switched them on in the Test panel.' : a ? '<b>This is real. They are out there right now, so go and look up.</b>' : !r.ok ? '' : r.k < 0.2 ? 'Too faint tonight. When they are strong, in the dark and with a clear sky, they light up your map too.' : !r.dark ? 'They are there, but it is too light out to see them.' : !r.clear ? 'They are there, above the clouds. You need a clear sky.' : 'Set the sky to Live to see them on your map.'}</p>
<div class=aul><span><b>Drop-ins pay double</b> while they are up. Everybody is outside, looking up.</span><span><b>The radios are jammed.</b> In a fight, towers reach less far and drones and mortars miss more often.</span></div><p>Measured by NOAA, updated every half hour.</p>`,
    'pz au',
  );
}
export const line = () => {
  // for the page with the places
  const r = read();
  return `<button class=pze data-a=au-card>${AURORA}<span>${on() ? 'Northern lights, right now' : r.ok ? `Northern lights: ${Math.max(r.v, r.n)}%` : 'Northern lights'}</span></button>`;
};
export function init(q) {
  G = q;
  keep();
  setTimeout(() => get().catch(() => {}), 9000);
  setInterval(() => get().catch(() => {}), 60e3);
  setInterval(step, 1000);
}

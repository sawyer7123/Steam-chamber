// Who is where: you, the buddies whose links you opened, your squad and the gangs, on the globe (globe.js). Asked for by Sawyer, Jan 1, 2027: "As it gets small, you can just
// have the players on the cities, but as you zoom in and you get closer, then you start to see where they are in the city."
// There is no server, so the real people in here are you and everybody who sent you a link. A bright colour always means a real person (rules.js, AI).
import { SHOWN, TOWNS, book, fromCountry, id } from './towns.js';
import { frame, ramp } from './sky.js';
import { MATE } from './base.js';
import { AI, COL } from './rules.js';
import { where } from './map.js';
const KEY = 'pcw-seen', // who stood where the last time you were in a town
  esc = (t) => String(t).replace(/[<>&"]/g, ''),
  HUE = ['#2f8fff', '#ff5d8f', '#a45cff', '#17c3a2', '#ff6a3d', '#3ddc55', '#e23be0'], // for buddies, one each
  OPEN = [45e3, 11e4]; // between these heights they walk from the town's name to their own streets
let G = null,
  L = [];
export const init = (g) => (G = g);
const old = () => {
  try {
    const q = JSON.parse(localStorage.getItem(KEY));
    if (q && q.v === 1) return q;
  } catch {
    /* private window, or nothing there yet */
  }
  return { v: 1 };
};
const rad = Math.PI / 180,
  point = (q) => {
    const a = q.lon * rad,
      b = q.lat * rad;
    return { x: Math.cos(b) * Math.sin(a), y: Math.sin(b), z: Math.cos(b) * Math.cos(a) };
  };
export const note = (P) => {
  // P: who is where on this map, in its own metres -> kept for when you are somewhere else
  const q = old(),
    f = frame(),
    o = where();
  q[id] = P.map((p) => ({ k: p.k, n: p.n, l: p.l, s: p.s, c: p.c, m: p.m, lon: +(f.lon + (p.x + o[0]) / f.kx).toFixed(5), lat: +(f.lat + (p.y + o[1]) / f.ky).toFixed(5) }));
  try {
    localStorage.setItem(KEY, JSON.stringify(q));
  } catch {
    /* full or private */
  }
  return q;
};
export function meet(P) {
  const q = note(P);
  L = [];
  let n = 0;
  for (const k of SHOWN) {
    const f = frame(k),
      T = Array.isArray(q[k]) ? q[k] : [];
    const me = k === id || T.length ? null : G.own?.(k); // a base from before we kept a list
    if (me) T.unshift({ k: 'me', n: 'You', l: me.l, lon: f.lon + me.x / f.kx, lat: f.lat + me.y / f.ky });
    const B = book().L.filter((b) => (b.t ? b.t === k : b.town === TOWNS[k].short)).map((b) => ({ k: 'bud', n: b.n0 || 'Buddy', l: b.l, s: b.st, code: b.code, ...(k === 'country' ? (([lon, lat]) => ({ lon, lat }))(fromCountry(b.X, b.Y)) : { lon: f.lon + b.X / f.kx, lat: f.lat + b.Y / f.ky }), c: HUE[n++ % HUE.length] }));
    for (const p of [...T.filter((p) => p.k === 'me'), ...B, ...T.filter((p) => p.k !== 'me')]) L.push({ ...p, t: k, p: null, e: null, xy: null });
  }
  for (const p of L) p.p = new G.V3().copy(point(p));
}
export const of = (k) => L.filter((p) => p.t === k);
const tone = (p) => (p.k === 'me' ? COL[0] : p.k === 'bud' ? p.c : p.k === 'mate' ? MATE : AI[p.c] || AI[0]);
export function draw(box) {
  box.innerHTML = '';
  L.forEach((p, n) => {
    const e = document.createElement('button');
    e.className = `gwh w-${p.k}`;
    e.dataset.g = `w${n}`;
    e.style.setProperty('--c', tone(p));
    e.innerHTML = `<i class=t>${p.k === 'me' ? '★' : esc([...p.n][0].toUpperCase())}</i><span class=t>${esc(p.n)}${p.l ? `<small>${p.k === 'gang' ? `${p.m} streets` : `level ${p.l}`}</small>` : ''}</span>`;
    box.append(e);
    p.e = e;
    p.w = e.lastChild.offsetWidth;
    p.at = [0, 0];
  });
}
let out = 0;
export const spread = () => (out = 1 - ramp(G.far(), ...OPEN)); // 0: on the name of the town, 1: on their own streets
export function move() {
  const t = spread(),
    N = {};
  for (const p of L) {
    const q = G.pins[p.t],
      i = (N[p.t] = (N[p.t] ?? -1) + 1),
      a = G.put(p.p),
      max = q?.at ? Math.min(7, Math.floor((q.at[2] - q.at[0] - 12) / 19)) : 0,
      row = q?.at && q.xy && !q.e.hidden && !q.e.classList.contains('mute') ? [q.at[0] + 19 + i * 19, q.at[3] - 15] : null, // its place under the name of the town
      fits = i < max;
    let x, y, o;
    if (a && (t >= 1 || !row)) [x, y, o] = [...a, t > 0 ? 1 : 0];
    else if (row && (t <= 0 || !a)) [x, y, o] = [...row, fits ? 1 : 0];
    else if (row && a) [x, y, o] = [row[0] + (a[0] - row[0]) * t, row[1] + (a[1] - row[1]) * t, fits ? 1 : t];
    else o = 0;
    p.xy = o > 0 ? [x, y] : null;
    p.o = o;
  }
  // neighbours step aside for each other
  const S = t > 0.3 ? L.filter((p) => p.xy) : [],
    gap = 33 * t;
  for (let n = 0; n < 4; n++)
    S.forEach((a, i) => {
      for (const b of S.slice(i + 1)) {
        const x = b.xy[0] - a.xy[0],
          y = b.xy[1] - a.xy[1],
          d = Math.hypot(x, y);
        if (d >= gap) continue;
        const u = d > 0.5 ? x / d : 1,
          v = d > 0.5 ? y / d : 0,
          m = (gap - d) / 2;
        a.xy = [a.xy[0] - u * m, a.xy[1] - v * m];
        b.xy = [b.xy[0] + u * m, b.xy[1] + v * m];
      }
    });
  for (const p of L) {
    p.e.style.opacity = p.o;
    p.e.classList.toggle('out', t > 0.5 && p.o > 0);
    if (p.xy) p.e.style.transform = `translate(${p.xy[0].toFixed(1)}px,${p.xy[1].toFixed(1)}px) scale(${(0.62 + 0.38 * t).toFixed(3)})`;
  }
}
export function lay(R) {
  // whose name fits next to them. Gives back the room they take
  const O = [];
  if (out < 0.5) {
    for (const p of L) p.e.classList.remove('named');
    return O;
  }
  const [W, H] = G.size(),
    hit = (a, b, c, d) => [...R, ...O].some((q) => a < q[2] && c > q[0] && b < q[3] && d > q[1]),
    S = L.filter((p) => p.xy && p.xy[0] > -20 && p.xy[0] < W + 20 && p.xy[1] > -20 && p.xy[1] < H + 20);
  for (const { xy: [x, y] } of S) O.push([x - 15, y - 15, x + 15, y + 15]); // prettier-ignore
  for (const p of S) {
    const [x, y] = p.xy;
    let side = '';
    for (const s of ['r', 'l'])
      if (!side) {
        const a = s === 'r' ? x + 16 : x - 18 - p.w;
        if (a > 4 && a + p.w < W - 4 && !hit(a, y - 15, a + p.w, y + 15)) {
          side = s;
          O.push([a, y - 15, a + p.w, y + 15]);
        }
      }
    p.e.classList.toggle('named', !!side);
    p.e.classList.toggle('lf', side === 'l');
  }
  return O;
}
let who = null;
export function tap(g) {
  const p = L[+g.slice(1)];
  if (!p) return;
  who = p;
  const n = esc(p.n),
    lv = p.l ? `, level ${p.l}` : '';
  if (p.k === 'me') G.say(`Your base${lv}.`, p.t === id ? 'Go home' : '');
  else if (p.k === 'bud') G.say(`${n}${lv}${p.s ? `, ${esc(p.s)}` : ''}.`, 'Visit');
  else if (p.k === 'mate') G.say(`${n}${lv}. In your squad, played by the game.`);
  else G.say(`${n} and the gang hold ${p.m} streets here. Played by the game.`);
}
export const go = () => who && G.go(who);

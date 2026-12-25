// Postal Code Wars: menu parts. Icons, building previews, reward effects, sounds and the mood of the map.
import { THREE, Builder, addBuilding, uni, world } from './map.js';
import { drawBase } from './base-art.js';
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)');
export const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

// ================= icons: solid road-sign pictograms on a 24 grid =================
const gear = (() => { let d = ''; for (let i = 0; i < 32; i++) { const a = ((i + 0.5) / 32) * 6.28318, r = i % 4 < 2 ? 10.6 : 7.9; d += `${i ? 'L' : 'M'}${(12 + Math.cos(a) * r).toFixed(1)} ${(12 + Math.sin(a) * r).toFixed(1)}`; } return `<path fill-rule="evenodd" d="${d}zM12 8.400a3.600 3.600 0 1 0 0 7.200 3.600 3.600 0 0 0 0-7.200z"/>`; })();
const P = (d) => `<path fill-rule="evenodd" d="${d}"/>`, circ = '<circle cx="12" cy="12" r="9.800"/>';
const ICON = {
  home: P('M12 2.500 1.800 11.200l1.700 2L5 12v9h5.300v-5.500h3.400V21H19v-9l1.500 1.200 1.700-2L19 8.500V4h-3v2z'), map: P('M2 5.500 7.800 3v15.500L2 21zM9.200 3l5.600 2.500V21l-5.600-2.500zM16.200 5.500 22 3v15.500L16.200 21z'),
  deals: P('M8 2.500 2 8.200l6 5.700v-3.700h9.500V6.300H8zM16 10.100l6 5.700-6 5.700v-3.700H6.500v-3.900H16z'), crew: P('M7.300 7.600a4.800 4.800 0 0 1 9.400 0H18v1.900H6V7.600zM8 10.700h8a4 4 0 0 1-8 0zM3.500 21.500c0-4 3-5.800 5.700-5.800L12 18.500l2.800-2.800c2.700 0 5.700 1.800 5.700 5.800z'),
  news: P('M2 3.500h15.500V19a1.200 1.200 0 0 0 2.400 0V8H22v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zM5 6.500v4.500h9.500V6.500zM5 13v2h9.500v-2zM5 17v2h9.500v-2z'), gear,
  coin: `${circ}<path class="cut" d="M15.200 9.200c-.4-1.200-1.500-1.900-3.200-1.900s-2.900.9-2.900 2.300c0 3.200 6 1.500 6 4.800 0 1.400-1.300 2.300-3.100 2.300-1.700 0-2.900-.7-3.300-2M12 5.400v13.200"/>`,
  hat: P('M3 16.200a9.200 9.200 0 0 1 6-8.500v4.800h1.700V6h2.600v6.500H15V7.700a9.200 9.200 0 0 1 6 8.500zM1.500 17.500h21v3h-21z'), clock: `${circ}<path class="cut" d="M12 6.500V12l3.600 2.400"/>`,
  warn: P('M12 1.500 23.500 21.500H.500zM10.600 8.500l.5 6.500h1.800l.5-6.500zM12 16.300a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z'),
  lock: P('M6.500 10V8a5.500 5.500 0 0 1 11 0v2H19v11.500H5V10zM9.200 10h5.600V8a2.800 2.800 0 0 0-5.600 0z'), go: P('M12.800 3.500 21.500 12l-8.700 8.500-2.300-2.300 4.500-4.500H2.500v-3.400H15l-4.500-4.500z'), up: P('M3.500 11.200 12 2.500l8.500 8.700-2.300 2.300-4.500-4.500v12.500h-3.400V9l-4.500 4.500z'),
  x: P('M5.400 3.400 12 10l6.600-6.600 2 2L14 12l6.600 6.600-2 2L12 14l-6.600 6.600-2-2L10 12 3.400 5.400z'), plus: P('M10.300 3.500h3.400v6.800h6.800v3.400h-6.800v6.800h-3.400v-6.800H3.500v-3.400h6.800z'), minus: P('M3.500 10.300h17v3.400h-17z'), check: P('M9.400 19.800 2.500 12.900l2.400-2.400 4.500 4.500 9.700-9.700 2.400 2.400z'),
  north: P('M12 1.500 19 21.500l-7-4.300-7 4.300z'), flag: P('M4 2h2.500v1.500H21L17.500 8.300 21 13H6.500v9H4z'), sign: P('M11 1.500h2V4h8.500v7H13v11h-2V11H2.500V4H11zM5 6.500v2h14v-2z'),
  sound: `${P('M2.500 8.800H7l5.500-5v16.400L7 15.200H2.500z')}<path class="ln" d="M15.700 8.700a5 5 0 0 1 0 6.600M18.700 5.700a9 9 0 0 1 0 12.600"/>`, bolt: P('M13.500 1.500 4 13.500h6.200L9 22.500l10.500-13H13z'), reset: `<path class="ln" d="M19.300 13.500a7.400 7.400 0 1 1-2-6.800"/>${P('M21 2.500v7.700h-7.700z')}`,
  pin: P('M12 1.500a7.500 7.500 0 0 1 7.500 7.500c0 5.500-7.500 13.500-7.500 13.500S4.500 14.500 4.500 9A7.500 7.500 0 0 1 12 1.500zM12 6.300a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400z'), star: P('m12 1.800 3.100 6.600 7.200.9-5.300 5 1.400 7.100-6.400-3.500-6.400 3.500L7 14.300l-5.300-5 7.200-.9z'),
  crate: P('M2.500 3h19v18h-19zM5.500 7.800v8.400l4.300-4.200zM7.800 6l4.200 4.200L16.200 6zM18.500 7.800 14.200 12l4.300 4.200zM16.200 18 12 13.800 7.800 18z'), drop: P('M12 1.500c4 5.300 7.200 9 7.200 13a7.200 7.200 0 0 1-14.400 0c0-4 3.200-7.700 7.200-13z'), wheat: P('M10.700 22V10h2.600v12zM12 1.500c2 2.200 2 4.800 0 7-2-2.200-2-4.800 0-7zM11 13c-3.600.2-5.600-1.500-5.800-5C8.800 7.800 10.800 9.500 11 13zM13 13c3.600.2 5.600-1.500 5.800-5-3.600-.2-5.600 1.500-5.800 5zM11 18.500c-3.600.2-5.600-1.500-5.800-5 3.600-.2 5.600 1.500 5.800 5zM13 18.500c3.600.2 5.600-1.500 5.800-5-3.600-.2-5.600 1.500-5.800 5z'),
  move: P('M12 1l4 4.500h-2.500v5h5V8L23 12l-4.500 4v-2.500h-5v5H16L12 23l-4-4.500h2.500v-5h-5V16L1 12l4.500-4v2.500h5v-5H8z'), eye: P('M12 4.500c5 0 8.800 3.500 11 7.500-2.200 4-6 7.500-11 7.500S3.200 16 1 12c2.200-4 6-7.500 11-7.500zM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 9.800a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z'),
  enf: P('M4 10.500V7a2.200 2.200 0 0 1 4-1.300A2.200 2.200 0 0 1 12 5a2.200 2.200 0 0 1 4 .7A2.200 2.200 0 0 1 20 7v6.500c0 3-1.500 5-3.500 6V23h-9v-3.500C5 18 4 14.500 4 10.500z'), sab: P('M9.500 7.500h5V10a7 7 0 1 1-5 0zM11 6.500V4.200C11 2.500 12.200 1.500 14 1.500h3.500V4H14v2.500zM19 1l1 2 2 1-2 1-1 2-1-2-2-1 2-1z'), law: P('M8 2.500h8V6h6v14H2V6h6zm2.500 2V6h3V4.500zM2 11.500v2h8V15h4v-1.500h8v-2h-8V10h-4v1.500z'), sec: P('M12 1.500 21 5v6.500c0 5.500-4 9.300-9 11-5-1.700-9-5.500-9-11V5zM12 5v14.500c3.200-1.500 5.800-4 5.800-8V7.200z'),
  sht: P('M2 5h20v5h-3v2h-6v3H9l-1 6H2l3-11H2zM10 10v3h2v-3z'), bik: P('M5 12a5 5 0 1 1 0 10 5 5 0 1 1 0-10zM5 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 12a5 5 0 1 1 0 10 5 5 0 1 1 0-10zM19 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 7h6l2 2h3l-2-5h-2V2h4l5 10-2 1-2-3-3 6H9l-2-5H3z'),
  med: P('M8 2h8v6h6v8h-6v6H8v-6H2V8h6z'), tnk: P('M5 13h14a4 4 0 0 1 0 8H5a4 4 0 0 1 0-8zM5 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM12 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM19 15.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM3 12V9h3l2-5h7l1 2h7v3h-5l2 3z'),
  art: P('M2 12 20 2l2 4-15 9zM8 13a5 5 0 1 1 0 10 5 5 0 1 1 0-10zM8 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM14 13l8 7v2h-4l-6-6z'),
  drn: P('M1 3h8v3H6l5 4h2l5-4h-3V3h8v3h-2l-5 6 5 6h2v3h-8v-3h3l-5-4h-2l-5 4h3v3H1v-3h2l5-6-5-6H1zM10 11v2h4v-2z'),
  siege: P('M2 3h4v4h4V3h4v4h4V3h4v8l-2 2v9h-6v-6a2 2 0 0 0-4 0v6H4v-9l-2-2z'), air: P('M12 1c1 0 2 2 2 4v4l9 5v3l-9-3v5l3 2v2l-5-1-5 1v-2l3-2v-5l-9 3v-3l9-5V5c0-2 1-4 2-4z'),
  fake: P('M10 22V12L5 7v4H2V2h9v3H7l5 5 5-5h-4V2h9v9h-3V7l-5 5v10z'), buy: P('M2 10 12 2l10 8v12H2zM12 9a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11zM11 11h2v2h2v3h-2v2h-2v-2H9v-3h2z'),
  deal: P('M1 6h4v12H1zM19 6h4v12h-4zM6 7l4-3h5l3 3v6l-5-5-3 3-2-2 3-3-1-1-4 4zM6 11l4 3 3-3 5 5-5 5h-2l-5-5z'), trap: P('M2 4h3l2 5 3-5 2 5 3-5 2 5 3-5h2v8l-5 8H7l-5-8zM5 12l4 5h6l4-5z'),
  rush: P('M2 9h9V4l11 8-11 8v-5H2z'), sneak: P('M20 21v-9a7 7 0 0 0-7-7H9V1L1.500 7 9 13V9h4a3 3 0 0 1 3 3v9z'), wait: P('M5 1.500h14V5l-5 7 5 7v3.500H5V19l5-7-5-7zM9 5l3 4 3-4z'),
  phone: P('M6.500 2 10.300 7 8 10.200c1.200 2.500 3.300 4.600 5.800 5.800L17 13.700l5 3.800-1.200 4c-.2.500-.7.800-1.300.7C10 21 3 14 1.800 4.500c-.1-.6.2-1.100.7-1.300z'), crown: P('M2 6.500l5.500 4.500L12 3l4.500 8L22 6.500 20 17H4zM4 18.500h16v3H4z'),
  truck: P('M1 5h13v11H1zM15.200 8.500h4.300L23 12.500V16h-7.800zM5.500 15a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM18 15a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'), dice: P('M3 3h18v18H3zM8 6.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM16 14.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM12 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400z'),
  storm: P('M7 16a5 5 0 0 1-.5-10A6.500 6.500 0 0 1 19 7.500 4.300 4.300 0 0 1 18.500 16zM6 18h2.500v2.500H6zM11 19.500h2.500V22H11zM16 18h2.500v2.500H16z'), list: P('M2.500 3.500h4v4h-4zM9 4h12.500v3H9zM2.500 10h4v4h-4zM9 10.500h12.500v3H9zM2.500 16.500h4v4h-4zM9 17h12.500v3H9z'), rat: P('M2 16c0-6 4-9.500 9-9.500l1.500-3 3 2.800C19 7.500 21 10 22.500 13l-3.500 3h-4l1 3h-3l-1.500-3H9l.5 3h-3L6 16.500c-2 0-3 1.200-2.800 3.500H1c-.3-1.800 0-3 1-4zM17 10a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z'),
  // building paths
  build: P('M5.500 2.500H8V5h14v2.500h-2.500V12a2.200 2.200 0 1 1-2.200 0V7.500H8V19h3v2.500H2.500V19h3V7.500H2V5h3.500z'), shop: P('M3.500 3h17L22 9.500a3 3 0 0 1-1.500 2.600v9.400h-17v-9.400A3 3 0 0 1 2 9.500zM6 13.500v4.500h5.500v-4.500zM14 13.500v8h4v-8z'),
  yard: P('M3.300 7.200 20.200 3l.7 2.600-8 2 5.300 12.400H22v2.500H2V20h4.200L10.700 8.200 6.300 9.300c-.8 2-.6 4 .4 5.700H3.500C1.900 12.400 1.800 9.500 3.300 7.200zM12 11.500 8.900 20h6.500z'),
  // places
  tower: P('M2.500 21.500V10h6v11.500zM10 21.500v-19h11.500v19zM12.500 5.500v2.200h2.300V5.500zM16.700 5.500v2.200H19V5.500zM12.500 10v2.200h2.300V10zM16.700 10v2.200H19V10zM12.500 14.500v2.200h2.300v-2.200zM16.700 14.500v2.200H19v-2.200z'), hall: P('M12 2 22 7.500V10H2V7.500zM3.800 11.300h3V18h-3zM10.500 11.300h3V18h-3zM17.200 11.300h3V18h-3zM2 19.300h20V22H2z'),
  row: P('M6.700 5 1 10v10.500h10.300V9zM4.500 13h4v3.500h-4zM17.300 5l-4.500 4v11.500H23V10zM15.500 13h4v3.500h-4z'), tree: P('m12 1.500 6.500 8.700H15L20.500 17h-7v5.500h-3V17h-7L9 10.200H5.500z'), bag: P('M6 7.500a6 6 0 0 1 12 0h3l1 14H2l1-14zM8.700 7.500h6.600a3.300 3.300 0 0 0-6.600 0z'), box: P('M12 2.500 22 8v13.500H2V8zM6 12v2.300h12V12zM6 16.300v2.200h12v-2.200z'),
  rink: P('M1.500 20v-6.500C1.500 7.500 6 4 12 4s10.500 3.500 10.500 9.500V20H17v-5.500H7V20zM9 16.500h6V20H9z'), plant: P('M2 21.500V10.500l5.500 3.500v-3.500L13 14V2.500h3.200V14H22v7.500z'), flare: P('M2 21.500V12c0-1.700 2.300-2.800 5-2.800s5 1.100 5 2.800v9.500zM14.200 21.500V9H17v12.500zM18.800 21.500V13H22v8.500zM15.600 0c2 2 2.700 3.300 2.700 4.600a2.700 2.700 0 0 1-5.400 0c0-1.300.7-2.600 2.700-4.600z'), town: P('M1.500 21.500v-8H6V8h5v5.500h1.500V3.500H18V11h4.500v10.500z'),
};
const PLACE = { Downtown: 'tower', 'City Hall': 'hall', 'Old town': 'home', Suburbs: 'row', 'Bud Miller Park': 'tree', 'Lloyd Mall': 'bag', Costco: 'box', 'Energy Hub': 'rink', Refinery: 'plant', Upgrader: 'flare', 'Whole town': 'town' };
export const PATHI = { home: 'tower', shop: 'shop', yard: 'yard', build: 'build' };
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
export const shield = (n) => `<svg viewBox="0 0 40 42" aria-hidden="true"><path class="shd-o" d="M5 0h30c1 3.500 2.500 5.500 5 7-2.500 5-2.500 8.500-1.700 13.500C39.500 30.500 32 36.500 20 42 8 36.500.500 30.500 1.700 20.500 2.500 15.500 2.500 12 0 7c2.500-1.500 4-3.500 5-7z"/><path class="shd-i" d="M6.800 2.500h26.400c1 2.500 2 4 3.900 5.300-1.800 4.500-1.900 8.200-1.200 13C36.800 28.700 30.500 34 20 39 9.500 34 3.200 28.700 4.100 20.800c.7-4.800.6-8.500-1.200-13C4.800 6.500 5.800 5 6.800 2.500z"/></svg><b>${n}</b>`;
for (const e of document.querySelectorAll('[data-i]')) e.outerHTML = icon(e.dataset.i);
for (const b of $('go').children) { const n = b.textContent; b.innerHTML = `${icon(PLACE[n] || 'pin')}<span class="t">${n}</span>`; }

// ================= small pictures of buildings, drawn by the game itself =================
// Made with the map's own renderer and materials, so a picture always matches what stands on the street.
const plainUni = Object.fromEntries(Object.entries(uni).filter(([, u]) => u.value != null && !u.value.isTexture).map(([k, u]) => [k, u.value && u.value.clone ? u.value.clone() : u.value])); // the look the map opens with, whatever the time of day is now
Object.assign(plainUni, { hazeK: 0, tint: 0, wide: 0, flash: 0, pick: -1 });
const W = 360, HH = 240, pics = new Map(), waiting = new Map(); let target, flat, shade, running = false;
const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
const NO = 4095; // a tile number nobody owns
function model({ t, l, r, seed, raw }) { // r = the lot it stands on
  const solid = new Builder(), pad = new Builder(), base = new Builder(), sh = [], a = (r.a * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), at = (u, y, v) => [r.x + u * c - v * s, y, -(r.y + u * s + v * c)];
  const sun = new THREE.Vector3(...at(-0.62, 0, 0.5)).sub(new THREE.Vector3(...at(0, 0, 0))); sun.y = 0.72; sun.normalize(); const kx = -sun.x / sun.y, kz = -sun.z / sun.y;
  const out = { solid, pad, shadow(P2, h) { const g = Math.min(h, 34), H = [...P2, ...P2.map(([x, z]) => [x + kx * g, z + kz * g])].sort((p, q) => p[0] - q[0] || p[1] - q[1]), half = (Q) => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }, L = [...half(H), ...half([...H].reverse())]; for (let i = 1; i < L.length - 1; i++) for (const k of [0, i, i + 1]) sh.push(L[k][0], 0.09, L[k][1]); } };
  if (raw) { addBuilding(solid, world.kinds, [raw[0], NO, ...raw.slice(2)]); const Q = []; for (let i = 0; i < raw[4].length; i += 2) Q.push([raw[4][i] / 10, -raw[4][i + 1] / 10]); out.shadow(Q, raw[2] / 10 + 1); }
  drawBase(out, r, NO, t, l, seed, [255, 178, 26]);
  // a slice of ground with a sidewalk, like a game piece
  const m = 1.5, f = 3, u0 = -r.w / 2 - m, u1 = r.w / 2 + m, v0 = -r.d / 2 - m, v1 = r.d / 2 + f + 2.2, thick = Math.max(1.2, (u1 - u0) * 0.035), C = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const top = (U0, V0, U1, V1, y, col) => base.quad(at(U0, y, V0), at(U1, y, V0), at(U1, y, V1), at(U0, y, V1), col, 2, NO, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  top(u0, v0, u1, v1, -0.06, [116, 128, 78]); top(u0, v1 - 1.9, u1, v1, -0.03, [190, 187, 176]);
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; base.quad(at(p[0], -thick, p[1]), at(q[0], -thick, q[1]), at(q[0], -0.06, q[1]), at(p[0], -0.06, p[1]), [112, 92, 70], 3, NO, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  // look from the street corner and fit everything in
  const dir = new THREE.Vector3(...at(0.62, 0, 1)).sub(new THREE.Vector3(...at(0, 0, 0))).normalize().multiplyScalar(0.84).setY(0.54).normalize(), mid = new THREE.Vector3(...at(0, 0, 0)), X = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), Y = dir.clone().cross(X);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const v = new THREE.Vector3(), see = (x, y, z) => { v.set(x, y, z).sub(mid); const p = v.dot(X), q = v.dot(Y); x0 = Math.min(x0, p); x1 = Math.max(x1, p); y0 = Math.min(y0, q); y1 = Math.max(y1, q); };
  for (const p of [solid.p, base.p]) for (let i = 0; i < p.length; i += 3) see(p[i], p[i + 1], p[i + 2]);
  return { solid, pad, base, sh, sun, dir, mid, X, Y, box: [x0, x1, y0, y1] };
}
function shoot(spec) {
  const M = model(spec), sc = new THREE.Scene(), R = window.pcw.renderer; const [x0, x1, y0, y1] = M.box, ky = Math.max((y1 - y0) / 2, ((x1 - x0) / 2) * (HH / W)) * 1.05, kx = (ky * W) / HH, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  Object.assign(cam2, { left: mx - kx, right: mx + kx, top: my + ky, bottom: my - ky }); cam2.position.copy(M.mid).addScaledVector(M.dir, 420); cam2.up.set(0, 1, 0); cam2.lookAt(M.mid); cam2.updateProjectionMatrix(); cam2.updateMatrixWorld();
  flat ||= Object.assign(world.bMat.clone(), { uniforms: uni, depthWrite: false, depthTest: false }); shade ||= new THREE.MeshBasicMaterial({ color: 0x141c28, transparent: true, opacity: 0.36, depthTest: true, depthWrite: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, forceSinglePass: true });
  const add = (B, mat, o) => { if (!B.p.length) return; const m = B.mesh(mat); m.renderOrder = o; m.frustumCulled = false; sc.add(m); };
  add(M.base, world.bMat, 1); add(M.pad, flat, 2); if (M.sh.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.sh, 3)); const m = new THREE.Mesh(g, shade); m.renderOrder = 3; m.frustumCulled = false; sc.add(m); } add(M.solid, world.bMat, 4);
  target ||= new THREE.WebGLRenderTarget(W, HH, { samples: 4 }); const keep = {}, ca = R.getClearAlpha(); for (const k in plainUni) if (uni[k]) { keep[k] = uni[k].value; uni[k].value = plainUni[k]; } uni.sun.value = M.sun; uni.eye.value = M.mid.clone().addScaledVector(M.dir, 160);
  const px = new Uint8Array(W * HH * 4), cv = Object.assign(document.createElement('canvas'), { width: W, height: HH });
  try { R.setClearAlpha(0); R.setRenderTarget(target); R.clear(); R.render(sc, cam2); R.readRenderTargetPixels(target, 0, 0, W, HH, px); } finally { R.setRenderTarget(null); R.setClearAlpha(ca); for (const k in keep) uni[k].value = keep[k]; }
  const im = new ImageData(W, HH); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const a = ((HH - 1 - y) * W + x) * 4, b = (y * W + x) * 4, q = px[a + 3]; im.data[b + 3] = q; const k = q ? 255 / q : 0; im.data[b] = Math.min(255, px[a] * k); im.data[b + 1] = Math.min(255, px[a + 1] * k); im.data[b + 2] = Math.min(255, px[a + 2] * k); }
  cv.getContext('2d').putImageData(im, 0, 0); sc.traverse((o) => o.geometry && o.geometry.dispose()); return cv;
}
function put(el, cv) { const w = el.clientWidth || 128, h = el.clientHeight || 100, d = Math.min(3, Math.max(2, devicePixelRatio || 1)); el.width = w * d; el.height = h * d; const g = el.getContext('2d'); g.imageSmoothingQuality = 'high'; const k = Math.min(el.width / W, el.height / HH) * (el.closest('#l-pick') ? 1.22 : 1), x = (el.width - W * k) / 2, y = (el.height - HH * k) / 2; g.drawImage(cv, x, y, W * k, HH * k); el.dataset.ok = 1; }
function work() { // one picture a frame, so opening a panel never stutters
  const n = waiting.entries().next(); if (n.done) { running = false; return; } const [key, j] = n.value; waiting.delete(key);
  try { const cv = shoot(j.spec); if (pics.size > 60) pics.delete(pics.keys().next().value); pics.set(key, cv); for (const e of j.els) if (e.isConnected && e.dataset.key === key) put(e, cv); } catch (e) { console.warn('preview', e); } requestAnimationFrame(work);
}
export function picture(el, key, spec) { // draws building `spec` = {t,l,r,seed,raw} into a canvas, from the cache when it can
  if (el.dataset.key === key && el.dataset.ok) return; el.dataset.key = key; delete el.dataset.ok; const have = pics.get(key); if (have) { put(el, have); return; } el.width = el.width;
  const j = waiting.get(key); if (j) j.els.push(el); else waiting.set(key, { spec: typeof spec === 'function' ? spec() : spec, els: [el] }); if (!running) { running = true; requestAnimationFrame(work); }
}

// ================= reward effects =================
const middle = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
export function coins(from, to, n = 9) {
  if (calm.matches) return; const [x0, y0] = Array.isArray(from) ? from : middle(from), [x1, y1] = middle(to);
  for (let i = 0; i < n; i++) { const e = document.createElement('div'); e.className = 'coin'; e.innerHTML = icon('coin'); $('fx').append(e); const a = (i / n) * 6.28, s = 26 + (i % 3) * 13, p = (x, y, k) => `translate(${x}px,${y}px) scale(${k})`;
    e.animate([{ transform: p(x0, y0, 0.4), opacity: 1 }, { transform: p(x0 + Math.cos(a) * s, y0 + Math.sin(a) * s, 1), offset: 0.3, easing: 'ease-in' }, { transform: p(x1, y1, 0.6), opacity: 1 }], { duration: 560 + i * 34, fill: 'forwards', easing: 'ease-out' }).onfinish = () => { e.remove(); if (!i) pulse(to); }; }
}
export function pulse(e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
export function burst(x, y, big) {
  if (calm.matches) return; const F = $('fx'), g = document.createElement('div'); g.className = 'ring'; F.append(g); g.animate([{ transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(${big ? 2.6 : 1.7})`, opacity: 0 }], { duration: 620, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove();
  const n = big ? 26 : 14, C = ['#ffb52e', '#f1ebdd', '#3fd0ae', '#ffd98c']; for (let i = 0; i < n; i++) { const e = document.createElement('div'); e.className = 'bit'; e.style.background = C[i % 4]; F.append(e); const a = (i / n) * 6.28 + 0.2, s = (big ? 90 : 58) * (0.7 + ((i * 7) % 5) / 8);
    e.animate([{ transform: `translate(${x}px,${y}px)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * s}px,${y + Math.sin(a) * s - 14}px) rotate(160deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x + Math.cos(a) * s * 1.1}px,${y + Math.sin(a) * s + 26}px) rotate(260deg)`, opacity: 0 }], { duration: 800, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove(); }
}
const line = []; let showing = 0;
export function celebrate(o) { line.push(o); if (line.length > 3) line.splice(0, line.length - 3); if (!showing) nextWin(); } // {top,title,sub,draw,ms}: short, never blocks the map, tap to skip
function nextWin() { clearTimeout(showing); const o = line.shift(), e = $('won'); if (!o) { showing = 0; e.hidden = true; document.body.classList.remove('win'); return; } document.body.classList.add('win'); $('w-k').textContent = o.top; $('w-l').innerHTML = shield(o.level); $('w-t').textContent = o.title; $('w-s').textContent = o.sub || ''; e.setAttribute('aria-label', `${o.top}: ${o.title}. ${o.sub || ''} Tap to close`); e.hidden = true; void e.offsetWidth; e.hidden = false; if (o.draw) o.draw(); showing = setTimeout(nextWin, o.ms || 2600); }
$('won').onclick = nextWin;

// ================= sounds: tiny, made on the spot, off until switched on =================
let ac, on = store.get('pcw-sound') === '1';
const TUNE = { tap: [[320, 0, 0.05, 0.05]], coin: [[880, 0, 0.07, 0.09], [1320, 0.07, 0.14, 0.09]], build: [[150, 0, 0.09, 0.2], [110, 0.11, 0.12, 0.2]], done: [[523, 0, 0.12, 0.1], [659, 0.1, 0.12, 0.1], [784, 0.2, 0.26, 0.1]], big: [[392, 0, 0.14, 0.1], [523, 0.12, 0.14, 0.1], [659, 0.24, 0.14, 0.1], [1047, 0.36, 0.45, 0.1]] };
export function sound(n) { if (!on) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); for (const [f, t, d, v] of TUNE[n]) { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = n === 'build' ? 'square' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0008, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); } } catch { /* no sound on this device */ } }
{ const b = $('m-snd'); b.setAttribute('aria-checked', on); b.onclick = () => { on = !on; store.set('pcw-sound', on ? '1' : '0'); b.setAttribute('aria-checked', on); sound('coin'); }; }

// ================= time and weather =================
const SKY = { golden: ['#e9a45c', '#f7d9a0', '#5d4a35', 'Sunset'], day: ['#7fb4d6', '#d8e8ea', '#4d6550', 'Day'], night: ['#0f1b33', '#2c4063', '#0a1220', 'Night'], winter: ['#a9bcc9', '#e6edf0', '#f6f8f8', 'Winter'], live: ['#7fb4d6', '#f0b56a', '#33454a', 'Live'] };
let mood = store.get('pcw-mood'); if (!SKY[mood]) mood = 'golden'; let sent = '';
let sky = null; export const weather = (m) => { sky = m; applyMood(() => 0); }; // a storm or blackout wins over the player's choice while it lasts
export function moodNow() { // what the map should look like right now
  if (sky) return sky;
  if (mood === 'winter') return { time: 'day', snow: 1 }; if (mood !== 'live') return { time: mood, snow: 0 };
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60, m = d.getMonth(), half = 6 + 2.5 * Math.cos(((m - 5.7) / 12) * 6.283), noon = 13.3 - (m < 2 || m > 9 ? 1 : 0), up = noon - half, down = noon + half; // Lloydminster sunrise and sunset, near enough
  return { time: h < up - 0.3 || h > down + 0.3 ? 'night' : h > down - 1.6 || h < up + 1.2 ? 'golden' : 'day', snow: m > 9 || m < 3 ? 1 : 0 };
}
export function applyMood(done) { const f = window.pcwSetMood; $('moodbox').hidden = !f; if (!f) return; const m = moodNow(), k = JSON.stringify(m); for (const b of $('moods').children) b.setAttribute('aria-pressed', b.dataset.m === mood); if (k === sent) return; sent = k; f(m); done && done(); }
export function moods(done) {
  for (const [k, [a, b, c, n]] of Object.entries(SKY)) { const e = document.createElement('button'); e.dataset.m = k;
    const orb = k === 'golden' ? '<circle cx="46" cy="24" r="8" fill="#fff0c4"/>' : k === 'day' ? '<circle cx="45" cy="11" r="6" fill="#fff7d6"/>' : k === 'night' ? '<path d="M47 6a6.500 6.500 0 1 0 5 9.500A7 7 0 0 1 47 6z" fill="#f1ebdd"/>' : k === 'winter' ? '<g fill="#fff"><circle cx="12" cy="8" r="2"/><circle cx="26" cy="14" r="1.600"/><circle cx="41" cy="7" r="2"/><circle cx="54" cy="15" r="1.700"/></g>' : '<circle cx="45" cy="13" r="8.500" fill="#f1ebdd"/><path d="M45 8v5l3 2" stroke="#142426" stroke-width="2" fill="none" stroke-linecap="round"/>';
    e.innerHTML = `<svg viewBox="0 0 64 38" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="g-${k}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path fill="url(#g-${k})" d="M0 0h64v38H0z"/>${orb}<path fill="${c}" d="M0 38V29h7v-5l5-4 5 4v5h6V17h9v12h5v-4l6-4 6 4v4h15v9z"/>${k === 'night' ? '<path fill="#ffcf70" d="M25 20h2v2h-2zM28.500 24h2v2h-2zM10.500 25h3v2h-3zM42 25.500h2.500v2H42z"/>' : ''}</svg><span class="t">${n}</span>`;
    e.onclick = () => { mood = k; store.set('pcw-mood', k); sound('tap'); applyMood(done); }; $('moods').append(e); }
  applyMood(done); setInterval(() => mood === 'live' && applyMood(done), 60000);
}

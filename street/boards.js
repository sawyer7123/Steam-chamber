// Billboards: what is painted on them (one painter for the phone and for the town), where they stand, and how they are drawn in the town.
import { THREE, cam, chunks, inHand, inside, redraw, scene, uni, world } from './map.js';
import { COL, at, lots, spot } from './base.js';
import { faceOf, lost } from './phone.js';
import { prints, sure } from './plots.js';
const SIGN = ['', 'Dozer', 'Nikki', 'Duke'];
// ---------- the painting ----------
const rnd = (n) => () => {
  // always the same scratches for the same board
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (a, b, k) => {
  const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)),
    B = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
const pics = new Map();
const pic = (o, then) => {
  // a portrait as an image. `then` is called once when it arrives later than the painting
  const u = faceOf(o, 'calm');
  let p = pics.get(u);
  if (!p) {
    p = new Image();
    p.wait = [];
    p.onload = () => p.wait.splice(0).forEach((f) => f());
    p.onerror = () => {
      lost(u);
      pics.delete(u);
      const q = faceOf(o, 'calm');
      if (q !== u) p.src = q;
    };
    p.src = u;
    pics.set(u, p);
  }
  if (p.complete && p.naturalWidth) return p;
  if (then) p.wait.push(then);
  return null;
};
const wrap = (g, t, w) => {
  const L = [];
  let l = '';
  for (const q of t.split(/\s+/)) {
    const n = l ? `${l} ${q}` : q;
    if (l && g.measureText(n).width > w) {
      L.push(l);
      l = q;
    } else l = n;
  }
  L.push(l);
  return L;
};
const fit = (g, t, w, h, most) => {
  // the biggest letters that still fit, in three lines at most when they can
  for (let z = most; z > 14; z -= 2) {
    g.font = `${z}px L,sans-serif`;
    const L = wrap(g, t, w);
    if (L.length * z * 1.04 <= h && L.length <= (z < most * 0.5 ? 4 : 3) && L.every((l) => g.measureText(l).width <= w)) return [L, z];
  }
  return [wrap(g, t, w), 14];
};
const spray = (g, c, w, f) => {
  // a line out of a spray can: soft edge, hard middle
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = c;
  for (const [k, a] of [[1.9, 0.16], [1.35, 0.4], [1, 1]]) {
    g.globalAlpha = a;
    g.lineWidth = w * k;
    g.beginPath();
    f(g);
    g.stroke();
  }
  g.restore();
};
// what somebody did to the face with a spray can, drawn on a picture of 384 x 384
const DOODLE = [
  (g) => {
    g.moveTo(190, 196), g.quadraticCurveTo(160, 176, 132, 200), g.quadraticCurveTo(118, 212, 104, 196);
    g.moveTo(194, 196), g.quadraticCurveTo(224, 176, 252, 200), g.quadraticCurveTo(266, 212, 280, 196);
  },
  (g) => {
    g.moveTo(132, 84), g.quadraticCurveTo(92, 66, 104, 16), g.quadraticCurveTo(126, 44, 158, 62);
    g.moveTo(252, 84), g.quadraticCurveTo(292, 66, 280, 16), g.quadraticCurveTo(258, 44, 226, 62);
  },
  (g) => {
    g.moveTo(176, 146), g.arc(150, 146, 26, 0, 7), g.moveTo(260, 146), g.arc(234, 146, 26, 0, 7), g.moveTo(176, 142), g.lineTo(208, 142);
    g.moveTo(124, 140), g.lineTo(96, 128), g.moveTo(260, 140), g.lineTo(288, 128);
  },
];
export function face(g, b, w, h, then) {
  // the board itself: their face on the left with something rude on it, the line in big letters, signed by whoever paid
  // (the scribbles go by its words: the one you saw in the phone is the one that stands there)
  const R = rnd([...`${b.text}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)),
    c = COL[b.by] || COL[0],
    d = COL[b.on] || COL[0],
    k = h / 358,
    fw = h * 0.94;
  g.save();
  const bg = g.createLinearGradient(0, 0, w * 0.4, h);
  bg.addColorStop(0, mix(c, '#000000', b.by ? 0.42 : 0.18));
  bg.addColorStop(1, mix(c, '#05070a', b.by ? 0.7 : 0.5));
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  // sun rays behind the words, like an old show poster
  g.save();
  g.translate(fw * 0.5, h * 0.5);
  g.fillStyle = c;
  g.globalAlpha = 0.2;
  for (let i = 0; i < 18; i++) {
    g.beginPath(), g.moveTo(0, 0), g.arc(0, 0, w * 1.2, (i * Math.PI) / 9, ((i + 0.5) * Math.PI) / 9), g.fill();
  }
  g.restore();
  // the face, cut off on a slant
  g.save();
  g.beginPath(), g.moveTo(0, 0), g.lineTo(fw, 0), g.lineTo(fw - 46 * k, h), g.lineTo(0, h), g.closePath(), g.clip();
  g.fillStyle = mix(d, '#05070a', 0.35);
  g.fillRect(0, 0, fw, h);
  const p = pic(b.on, then);
  if (p) g.drawImage(p, -10 * k, -6 * k, fw + 6 * k, fw + 6 * k);
  g.scale(fw / 384, fw / 384);
  spray(g, b.by ? mix(c, '#ffffff', 0.25) : '#ffe071', 11, DOODLE[Math.floor(R() * DOODLE.length)]);
  g.restore();
  g.strokeStyle = '#fff3d6';
  g.lineWidth = 9 * k;
  g.beginPath(), g.moveTo(fw, -9), g.lineTo(fw - 46 * k, h + 9), g.stroke();
  // the words
  const x = fw + 20 * k,
    tw = w - x - 30 * k,
    th = h * 0.68,
    [L, z] = fit(g, b.text, tw, th, 112 * k);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.lineJoin = 'round';
  const top = h * 0.43 - ((L.length - 1) * z * 1.04) / 2;
  L.forEach((l, i) => {
    const y = top + i * z * 1.04;
    g.lineWidth = z * 0.2;
    g.strokeStyle = '#0c0a08';
    g.strokeText(l, x, y + z * 0.05);
    g.fillStyle = '#fff6de';
    g.fillText(l, x, y);
  });
  const done = b.out || b.done || b.answered || b.crossed;
  if (done)
    spray(g, mix(d, '#ffffff', 0.15), 11 * k, (q) => {
      L.forEach((l, i) => {
        const y = top + i * z * 1.04,
          e = x + g.measureText(l).width;
        q.moveTo(x - 8 * k, y + 8 * k), q.quadraticCurveTo((x + e) / 2, y - 14 * k, e + 12 * k, y + 4 * k);
      });
    });
  // who paid for it
  const who = b.by ? SIGN[b.by] : b.sign || 'Your neighbour';
  g.font = `${34 * k}px L,sans-serif`;
  const sw = g.measureText(who).width;
  g.save();
  g.translate(w - 34 * k - sw, h - 40 * k);
  g.rotate(-0.05);
  spray(g, c, 9 * k, (q) => {
    q.moveTo(-10 * k, 22 * k), q.quadraticCurveTo(sw / 2, 12 * k, sw + 14 * k, 20 * k);
  });
  g.lineWidth = 8 * k;
  g.strokeStyle = '#0c0a08';
  g.strokeText(who, 0, 0);
  g.fillStyle = mix(c, '#ffffff', 0.45);
  g.fillText(who, 0, 0);
  g.restore();
  // paper sheets, rust and weather
  g.globalAlpha = 0.28;
  g.fillStyle = '#000';
  for (let i = 1; i < 6; i++) g.fillRect((w * i) / 6, 0, 1.6 * k, h);
  g.fillRect(0, h / 2, w, 1.6 * k);
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.05 + R() * 0.1;
    g.fillStyle = R() < 0.5 ? '#2b1608' : '#fff6de';
    g.fillRect(R() * w, R() * h, (2 + R() * 26) * k, (1 + R() * 3) * k);
  }
  for (let i = 0; i < 8; i++) {
    const X = R() * w,
      q = g.createLinearGradient(0, 0, 0, (60 + R() * 120) * k);
    q.addColorStop(0, '#3a1c0a66'), q.addColorStop(1, '#3a1c0a00');
    g.globalAlpha = 0.8;
    g.fillStyle = q;
    g.fillRect(X, 0, (3 + R() * 7) * k, h);
  }
  g.restore();
}
const bare = (g, w, h) => {
  // a board nobody rents
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#cdbf9c'), q.addColorStop(1, '#a8976f');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5b4a2c';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${h * 0.24}px L,sans-serif`;
  g.fillText('Your words here', w / 2, h * 0.45);
  g.font = `${h * 0.1}px L,sans-serif`;
  g.fillText('The whole town drives past this', w / 2, h * 0.68);
};
const sheet = document.createElement('canvas');
export function paint(c, b) {
  // the picture for the phone: the board on its posts at night, lamps on
  const w = c.width,
    h = c.height,
    g = c.getContext('2d'),
    k = w / 840,
    col = b ? COL[b.by] || COL[0] : '#ffdf9a',
    again = () => c.isConnected && paint(c, b);
  sheet.width = 840 * k;
  sheet.height = 312 * k;
  (b ? face : bare)(sheet.getContext('2d'), ...(b ? [b] : []), sheet.width, sheet.height, again);
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#060a12'), bg.addColorStop(0.72, '#16233a'), bg.addColorStop(0.9, '#3a3b48'), bg.addColorStop(1, '#0b0f0c');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const R = rnd(5);
  g.fillStyle = '#dfe8ff';
  for (let i = 0; i < 46; i++) {
    g.globalAlpha = 0.15 + R() * 0.5;
    g.fillRect(R() * w, R() * h * 0.6, 2 * k, 2 * k);
  }
  g.globalAlpha = 1;
  g.fillStyle = '#070b0c'; // spruce trees behind it
  for (let i = 0; i < 30; i++) {
    const x = (i / 29) * w + (R() - 0.5) * 30 * k,
      t = (40 + R() * 74) * k;
    g.beginPath(), g.moveTo(x - t * 0.24, h), g.lineTo(x, h - 20 * k - t), g.lineTo(x + t * 0.24, h), g.fill();
  }
  const m = 44 * k,
    bw = w - 2 * m,
    bh = (bw * 312) / 840,
    y = h * 0.1;
  for (const f of [0.2, 0.8]) {
    // steel posts
    const x = m + bw * f,
      q = g.createLinearGradient(x - 12 * k, 0, x + 12 * k, 0);
    q.addColorStop(0, '#10161e'), q.addColorStop(0.35, '#7c8a9a'), q.addColorStop(1, '#0c1117');
    g.fillStyle = q;
    g.fillRect(x - 11 * k, y + bh, 22 * k, h);
  }
  g.fillStyle = '#05070a';
  g.fillRect(m - 15 * k, y - 15 * k, bw + 30 * k, bh + 30 * k);
  g.fillStyle = '#5c6a7b';
  g.fillRect(m - 11 * k, y - 11 * k, bw + 22 * k, bh + 22 * k);
  g.fillStyle = '#1a222d';
  g.fillRect(m - 6 * k, y - 6 * k, bw + 12 * k, bh + 12 * k);
  g.drawImage(sheet, m, y, bw, bh);
  // lamps under it, shining up
  g.fillStyle = '#2a3441';
  g.fillRect(m - 4 * k, y + bh + 15 * k, bw + 8 * k, 7 * k);
  for (const f of [0.14, 0.38, 0.62, 0.86]) {
    const x = m + bw * f,
      q = g.createRadialGradient(x, y + bh + 6 * k, 0, x, y + bh + 6 * k, bh * 0.95);
    q.addColorStop(0, '#fff2c8aa'), q.addColorStop(0.35, '#ffdf9a3a'), q.addColorStop(1, '#ffdf9a00');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = q;
    g.fillRect(m, y, bw, bh);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#0a0e13';
    g.fillRect(x - 17 * k, y + bh + 9 * k, 34 * k, 15 * k);
    g.fillStyle = '#fff6dc';
    g.fillRect(x - 12 * k, y + bh + 8 * k, 24 * k, 5 * k);
  }
  const v = g.createRadialGradient(w / 2, h * 1.02, 0, w / 2, h * 1.02, w * 0.5);
  v.addColorStop(0, `${col}66`), v.addColorStop(1, `${col}00`);
  g.fillStyle = v;
  g.fillRect(0, h * 0.7, w, h * 0.3);
}
// ---------- where one stands: on the grass of a road, facing south to the camera, clear of houses, roads and bases ----------
const W = 36, // OURS: metres, about twice a real one, because you read it from high up
  H = 13.5,
  UP = 5.5, // the lower edge
  LEAN = 0.24, // it leans back a little for the same reason
  GROW = [200, 2.4]; // it grows with the square root of the height you look from, like the squads do
const grown = (d) => Math.min(GROW[1], Math.max(1, Math.sqrt(d / GROW[0])));
const boxOf = (P) => [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))];
const cross = (b, x0, x1, y0, y1) => b[0] < x1 && b[1] > x0 && b[2] < y1 && b[3] > y0;
function around(x0, x1, y0, y1) {
  // every house and every tree in there
  const S = [],
    T = [];
  for (const c of chunks.values()) {
    if (Math.abs(c.x - (x0 + x1) / 2) > 340 + (x1 - x0) / 2 || Math.abs(c.y - (y0 + y1) / 2) > 340 + (y1 - y0) / 2) continue;
    for (const b of c.many ? prints(c) : []) {
      if (c.skip && c.skip.has(b.n)) continue;
      const o = boxOf(b.P),
        q = [o[0], o[1], -o[3], -o[2]];
      if (cross(q, x0, x1, y0, y1)) S.push(q);
    }
    const t = c.t ? c.t.geometry.attributes.inst.array : c.trees;
    if (t) for (let i = 0; i < t.length; i += 4) if (t[i] > x0 && t[i] < x1 && -t[i + 1] > y0 && -t[i + 1] < y1) T.push([t[i], -t[i + 1]]);
  }
  return [S, T];
}
let busy = [], // streets with a base on them
  found = new Map(); // street -> its best places, the best one first
const plots = (i) => lots(i).slice(0, 26).map((r) => boxOf(r.k)), // where a base stands or could stand
  flat = (P) => P.map((v, k) => (k % 2 ? [P[k - 1] / 10, -v / 10] : 0)).filter(Boolean);
function places(i) {
  // along every south side of the blocks here and next door: just inside the curb, with the road in front of it
  if (found.has(i)) return found.get(i);
  if (!sure(i) || !inHand(spot(i).x - 500, spot(i).y - 500, spot(i).x + 500, spot(i).y + 500)) return []; // not all of it has come in yet
  const T = world.turf.tiles,
    c = spot(i),
    all = plots(i),
    own = all.length ? all : [[c.x - 40, c.x + 40, c.y - 30, c.y + 30]],
    core = own.slice(0, 14), // the heart of the base
    span = (L) => boxOf(L.flatMap((b) => [[b[0], b[2]], [b[1], b[3]]])),
    [x0, x1, , top] = span(core),
    R = span(own),
    near2 = busy.filter((j) => j !== i && Math.hypot(spot(j).x - c.x, spot(j).y - c.y) < 700).map(plots),
    bases = [...own, ...near2.flat()],
    show2 = [...core, ...near2.flat()],
    mx = (x0 + x1) / 2, // best of all is right behind the base, where it hides nothing
    my = top + 18,
    tries = [];
  for (const P of [i, ...T[i].nb].flatMap((j) => T[j].b.map(flat)))
    P.forEach((p, n) => {
      const q = P[(n + 1) % P.length],
        dx = q[0] - p[0],
        l = Math.hypot(dx, q[1] - p[1]);
      if (Math.abs(q[1] - p[1]) > Math.abs(dx) * 0.16 || l < 12) return; // z grows to the south
      for (let k = 6; k < l - 5; k += 6) {
        const x = p[0] + (dx * k) / l,
          y = -(p[1] + ((q[1] - p[1]) * k) / l) + 3.6;
        if (x > R[0] - 110 && x < R[1] + 110 && y > R[2] - 90 && y < R[3] + 110)
          tries.push({ x, y, P, a: Math.atan2((p[1] - q[1]) * Math.sign(dx), Math.abs(dx)), v: Math.hypot(x - mx, (y - my) * 1.2) });
      }
    });
  tries.sort((a, b) => a.v - b.v);
  const [S, G] = around(R[0] - 130, R[1] + 130, R[2] - 110, R[3] + 130),
    ok = [];
  for (const { x, y, a, P, v } of tries) {
    // the nearest ones first, and a dozen good ones are enough to choose from
    if (ok.length > 11) break;
    if (bases.some((b) => cross(b, x - 24, x + 24, y - 7, y + 7)) || S.some((b) => cross(b, x - 19, x + 19, y - 2.5, y + 1.5))) continue;
    if (![-17, -9, 0, 9, 17].every((u) => inside(P, x + u, -y, 0) && !inside(P, x + u, -y + 6.5, 0))) continue;
    const behind = show2.filter((b) => cross(b, x - 26, x + 26, y, y + 36)).length, // it would hide a part of a base
      green = G.filter((o) => Math.abs(o[0] - x) < 19 && o[1] > y - 8 && o[1] < y + 2).length;
    ok.push({ x, y, a, v: v + behind * 70 + green * 6 });
  }
  ok.sort((a, b) => a.v - b.v);
  const out = [];
  for (const q of ok) if (out.length < 4 && out.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > 52)) out.push(q);
  if (!out.length) out.push({ x: c.x, y: top + 20, a: 0, v: 999 });
  found.set(i, out);
  return out;
}
const stands = new Map(); // board id -> the board in the town
export function near(i, b) {
  // the place beside street i, and how far to step back to read it. b = a board that stands there already
  const s = b && stands.get(b.id),
    q = s ? s.at : places(i).find((p) => ![...stands.values()].some((o) => o.at === p)) || places(i)[0];
  return q ? { x: q.x, y: q.y + 7, d: innerWidth < 700 ? 185 : 175 } : null;
}
export const left = (q) => Math.hypot(cam.x - q.x, cam.y - q.y) > 160 || cam.d > 620; // you have moved on from there
// ---------- how it is drawn: one mesh with its own picture and one for its light, two draws for a board ----------
function build() {
  const p = [],
    n = [],
    c = [],
    a = [],
    lean = (y, z) => z - Math.max(0, y - UP) * LEAN,
    quad = (Q, N, C, A) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        p.push(Q[i][0], Q[i][1], lean(Q[i][1], Q[i][2]));
        n.push(...N);
        c.push(...C);
        a.push(...(A[0].length ? A[i] : A));
      }
    },
    box = (x0, x1, y0, y1, z0, z1, C, k = 0, hold = 0) => {
      const A = [0, 0, k, hold];
      quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], C, A);
      quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], C, A);
      quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], C, A);
      quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], C, A);
      quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], C, A);
    },
    STEEL = [0.34, 0.39, 0.45],
    DARK = [0.13, 0.15, 0.19],
    w = W / 2,
    t = UP + H;
  for (const x of [-10.5, 10.5]) {
    box(x - 1.5, x + 1.5, 0, 0.9, -2.9, 0.5, [0.5, 0.5, 0.48], 0, x); // concrete foot
    box(x - 0.55, x + 0.55, 0, t - 1, -1.9, -0.8, STEEL, 0, x);
  }
  quad([[-w, UP, 0], [w, UP, 0], [w, t, 0], [-w, t, 0]], [0, 0.23, 0.97], [1, 1, 1], [[0, 0, 1, 0], [1, 0, 1, 0], [1, 1, 1, 0], [0, 1, 1, 0]]);
  quad([[w, UP, -0.7], [-w, UP, -0.7], [-w, t, -0.7], [w, t, -0.7]], [0, -0.1, -0.99], [1, 1, 1], [[0, 0, 2, 0], [1, 0, 2, 0], [1, 1, 2, 0], [0, 1, 2, 0]]);
  for (const [y0, y1] of [[UP - 0.8, UP], [t, t + 0.8]]) box(-w - 0.8, w + 0.8, y0, y1, -0.9, 0.5, STEEL);
  for (const x of [-w - 0.8, w]) box(x, x + 0.8, UP, t, -0.9, 0.5, STEEL);
  box(-w + 1, w - 1, UP - 1.5, UP - 1.2, 0.5, 2.6, DARK); // the catwalk, with four lamps on it
  for (const f of LAMPS) {
    const x = (f - 0.5) * W;
    box(x - 1.1, x + 1.1, UP - 1.2, UP - 0.3, 1.7, 2.9, DARK);
    box(x - 0.85, x + 0.85, UP - 0.3, UP - 0.1, 1.8, 2.8, [1, 0.96, 0.85], 3);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, m] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['a', a, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, m));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 12, 0), 70);
  return g;
}
const LAMPS = [0.14, 0.38, 0.62, 0.86];
// light that is not a thing: the pool on the grass, the shadow under it, and the shine around the board
function shine() {
  const p = [],
    a = [],
    quad = (Q, k) =>
      [0, 1, 2, 0, 2, 3].forEach((i) => {
        p.push(...Q[i]);
        a.push([-1, 1, 1, -1][i], [-1, -1, 1, 1][i], k);
      }),
    w = W / 2;
  quad([[-w, 0.12, 2], [w, 0.12, 2], [w, 0.12, -13], [-w, 0.12, -13]], 0);
  quad([[-w * 1.25, 0.16, 20], [w * 1.25, 0.16, 20], [w * 1.25, 0.16, -5], [-w * 1.25, 0.16, -5]], 1);
  quad([[-w * 1.42, UP - 8, -1.4], [w * 1.42, UP - 8, -1.4], [w * 1.42, UP + H + 8, -6], [-w * 1.42, UP + H + 8, -6]], 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('a', new THREE.Float32BufferAttribute(a, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 12, 0), 90);
  return g;
}
const SIZE = `uniform vec3 eye; uniform float pop; float big(){ return clamp(sqrt(distance(eye,modelMatrix[3].xyz)/${GROW[0]}.),1.,${GROW[1]})*pop; }`;
let solidG = null,
  shineG = null;
function put(b, q) {
  // one board: its picture is painted once and only again when it changes or when a portrait arrives late
  solidG ||= build();
  shineG ||= shine();
  const c = document.createElement('canvas'),
    tex = new THREE.CanvasTexture(c),
    col = new THREE.Color().setStyle(COL[b.by] || COL[0], THREE.LinearSRGBColorSpace),
    own = { map: { value: tex }, pop: { value: 1 }, col: { value: col } },
    u = { ...uni, ...own },
    o = new THREE.Group();
  c.width = 1024;
  c.height = 384;
  tex.anisotropy = 4;
  const solid = new THREE.Mesh(
    solidG,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      blending: THREE.NoBlending,
      forceSinglePass: true,
      side: THREE.DoubleSide,
      vertexShader: `${SIZE} attribute vec4 a; attribute vec3 color; varying vec4 vA; varying vec3 vC,vN; void main(){ float s=big(); vec3 p=position; p.x=a.w+(p.x-a.w)*s; p.yz*=s; vA=a; vC=color; vN=normal; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform float night; uniform vec3 amb,sunC,sun,col; varying vec4 vA; varying vec3 vC,vN; void main(){ vec3 c=vC, L=amb*1.12+sunC*max(dot(vN,sun),0.)*1.35+vec3(.06)+vec3(1.,.85,.6)*night*.22; float k=vA.z;
        if(k>2.5){ c=mix(c*.8,vec3(1.),night); L=mix(L,vec3(1.),night); }
        else if(k>.5){ c=texture2D(map,vA.xy).rgb; float l=0.; for(int i=0;i<4;i++){ vec2 e=vA.xy-vec2(.14+.24*float(i),-.05); l+=exp(-e.x*e.x*34.-e.y*e.y*1.3); } L=mix(L*1.06,(vec3(.52,.53,.57)+vec3(1.,.93,.80)*l*.82)*(k>1.5?.55:1.),night); }
        gl_FragColor=vec4(c*L,1.); }`,
    }),
  );
  solid.renderOrder = 10;
  const light = new THREE.Mesh(
    shineG,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `${SIZE} attribute vec3 a; varying vec3 v; void main(){ v=a; vec3 p=position; p.xz*=big(); if(p.y>1.) p.y*=big(); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float night; uniform vec3 col; varying vec3 v; void main(){ vec2 q=abs(v.xy); float e=(1.-smoothstep(.55,1.,q.x))*(1.-smoothstep(.35,1.,q.y));
        if(v.z<.5){ gl_FragColor=vec4(0.,0.,0.,e*mix(.34,.42,night)); return; } float f=max(0.,1.-length(v.xy*vec2(1.,v.z>1.5?1.:1.05))); f=f*f*(3.-2.*f);
        gl_FragColor=vec4((v.z>1.5?col*.62:mix(col,vec3(1.,.86,.6),.55)*.42)*f*night,0.); }`,
    }),
  );
  light.renderOrder = 9.5;
  o.add(solid, light);
  o.position.set(q.x, 0, -q.y);
  o.rotation.y = q.a;
  o.updateMatrixWorld();
  scene.add(o);
  const s = { b, at: q, o, tex, own, key: '' };
  s.paint = () => {
    face(c.getContext('2d'), s.b, c.width, c.height, () => stands.get(s.b.id) === s && s.paint());
    tex.needsUpdate = true;
    redraw();
  };
  return s;
}
function away(s) {
  scene.remove(s.o);
  for (const m of s.o.children) m.material.dispose();
  s.tex.dispose();
}
const hop = (s) => {
  // a new one jumps up out of the grass
  const t0 = performance.now() + 750,
    f = () => {
      const t = Math.min(1, (performance.now() - t0) / 620);
      s.own.pop.value = t < 0 ? 0.001 : 1 - Math.exp(-6 * t) * Math.cos(9 * t) * (1 - t);
      redraw();
      if (t < 1) requestAnimationFrame(f);
    };
  f();
};
let sign = '';
export function show(list = [], bases = busy) {
  // list as from boards(s), bases = the streets with a base on them. Cheap to call again: it only does something when something changed
  const key = `${list.map((b) => `${b.id}|${b.i}|${b.text}|${b.out ? 1 : 0}`).join('~')}#${bases}`;
  if (key === sign || !world.bMat) return;
  if (`${busy}` !== `${bases}`) {
    busy = [...bases];
    found = new Map();
  }
  let all = 1;
  const inTheWay = (q) => busy.some((j) => Math.hypot(spot(j).x - q.x, spot(j).y - q.y) < 400 && plots(j).some((b) => cross(b, q.x - 20, q.x + 20, q.y - 5, q.y + 5)));
  for (const [id, s] of stands)
    if (!list.some((b) => b.id === id && b.i === s.b.i) || inTheWay(s.at)) {
      away(s);
      stands.delete(id);
    }
  for (const b of list) {
    let s = stands.get(b.id);
    if (!s) {
      const used = new Set([...stands.values()].map((o) => o.at)),
        q = places(b.i).find((p) => !used.has(p));
      if (!q) {
        all = 0; // the map is not ready yet: the next call tries again
        continue;
      }
      stands.set(b.id, (s = put(b, q)));
      if (sign && !b.by) hop(s);
    }
    const k = `${b.text}|${b.out ? 1 : 0}`;
    if (s.key !== k) {
      s.key = k;
      s.b = b;
      s.paint();
      if (document.fonts && !document.fonts.check('20px L')) document.fonts.load('20px L').then(s.paint);
    }
  }
  if (all) sign = key;
  redraw();
}
export function tap(px, py) {
  // the board under your finger, or null
  const k = grown(cam.d);
  for (const { b, at: q } of stands.values()) {
    const [x, y, ok] = at(q.x, q.y, (UP + H / 2) * k),
      w = Math.abs(at(q.x + (W / 2) * k, q.y, (UP + H / 2) * k)[0] - x) + 4,
      h = Math.abs(at(q.x, q.y, (UP + H) * k)[1] - y) + 8;
    if (ok && Math.abs(px - x) < w && Math.abs(py - y) < h) return b;
  }
  return null;
}

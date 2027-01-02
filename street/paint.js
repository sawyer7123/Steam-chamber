// Draws the ground of a city on the phone itself (paint.js): every lawn, driveway, parking lot, lane, sidewalk, road marking, river and shadow from the city's own records,
// so a whole city is a few small files instead of hundreds of megabytes of pictures. Runs in a worker (paint-worker.js), or on the page where that is missing.
// Everything is in 0.1 m from the middle of the map, y to the north. Rows run from south to north, the way the ground squares read them.
import { roofOf } from './roofs.js';

const SUN = [1.4, 0.98]; // how far a shadow reaches for every metre of height
const PAL = [
  [-2.2, 66, 74, 46],
  [-1, 86, 96, 56],
  [-0.2, 112, 116, 70],
  [0.6, 138, 130, 86],
  [1.4, 160, 146, 102],
  [2.4, 178, 162, 118],
]; // open prairie, from wet to sun-bleached
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const hash = (x, y) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const make = (w, h = w) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export async function unpack(buf) {
  // a square as it comes off the net: gzip, then json
  if (new Uint8Array(buf, 0, 2)[0] !== 31) return new Response(buf).json(); // the country comes unpacked
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}

// ---------- shapes kept as plain numbers, found again by where they are ----------
class Layer {
  constructor() {
    this.P = []; // x, y, x, y ...
    this.R = []; // first number, how many points
    this.S = [0]; // where each shape's rings start
    this.B = []; // west, south, east, north
    this.V = []; // anything else worth knowing
  }
  add(rings, v = 0) {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const r of rings) {
      this.R.push(this.P.length, r.length / 2);
      for (let i = 0; i < r.length; i += 2) {
        const x = r[i],
          y = r[i + 1];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        this.P.push(x, y);
      }
    }
    this.S.push(this.R.length);
    this.B.push(x0, y0, x1, y1);
    this.V.push(v);
  }
  seal() {
    this.P = Int32Array.from(this.P);
    this.R = Int32Array.from(this.R);
    this.S = Int32Array.from(this.S);
    this.B = Int32Array.from(this.B);
    this.n = this.V.length;
    return this;
  }
  each(b, f) {
    const B = this.B;
    for (let i = 0, k = 0; i < this.n; i++, k += 4) if (B[k] < b[2] && B[k + 2] > b[0] && B[k + 1] < b[3] && B[k + 3] > b[1]) f(i);
  }
  trace(g, i, close = false) {
    // close: a line all the way round. It runs on over the first side instead of closePath, which gets slower with everything already in the path
    const P = this.P;
    for (let r = this.S[i]; r < this.S[i + 1]; r += 2) {
      let k = this.R[r];
      const e = k + this.R[r + 1] * 2;
      const a = k;
      g.moveTo(P[k], P[k + 1]);
      for (k += 2; k < e; k += 2) g.lineTo(P[k], P[k + 1]);
      if (close) (g.lineTo(P[a], P[a + 1]), g.lineTo(P[a + 2], P[a + 3]));
    }
  }
}
const steps = (a, k, n, X, Y) => {
  // a ring written as first point and then steps
  const o = new Array(n * 2);
  let x = X,
    y = Y;
  for (let i = 0; i < n * 2; i += 2) {
    x += a[k + i];
    y += a[k + i + 1];
    o[i] = x;
    o[i + 1] = y;
  }
  return o;
};

export class Painter {
  constructor() {
    this.C = new Map();
    this.noise = null;
  }
  async add(id, buf, X, Y) {
    // X, Y: the square's south-west corner, 0.1 m
    const d = buf instanceof ArrayBuffer ? await unpack(buf) : buf,
      c = { X, Y, B: new Layer(), F: new Layer(), E: new Layer(), G: {}, W: {}, S: d.S || [], T: null, L: null };
    for (const k in d.G) {
      const l = (c.G[k] = new Layer());
      for (const s of d.G[k]) l.add(s.map((r) => steps(r, 0, r.length / 2, X, Y)));
      l.seal();
    }
    for (const k in d.W) {
      const l = (c.W[k] = new Layer());
      for (const s of d.W[k]) {
        const o = s.length % 2;
        l.add([steps(s, o, (s.length - o) / 2, X, Y)], o ? s[0] : 0);
      }
      l.seal();
    }
    for (let a = d.B, i = 0; i < a.length; ) {
      const ox = X + a[i + 4],
        oy = Y + a[i + 5],
        nr = a[i + 6],
        k = i + 7 + nr * 4,
        n = a[k];
      c.B.add([steps(a, k + 1, n, ox, oy)], [a[i] & 15, a[i + 2], ox, oy]);
      i = k + 1 + n * 2;
    }
    for (let a = d.F, i = 0; i < a.length; ) {
      const n = a[i];
      c.F.add([steps(a, i + 1, n, X, Y)], a.slice(i + 1 + n * 2, i + 1 + n * 3));
      i += 1 + n * 3;
    }
    for (let a = d.E, i = 0; i < a.length; ) {
      const n = a[i + 4];
      c.E.add([steps(a, i + 5, n, X, Y)], [a[i] >> 1, a[i] & 1, a[i + 1] * 2, a[i + 2]]); // how big, one way, width, 1 highway 2 bridge 4 tunnel
      i += 5 + n * 2;
    }
    for (const k of ['B', 'F', 'E']) c[k].seal();
    const pts = (t, m = 2) => {
      if (!t || !t.length) return null;
      const n = t[0].length,
        o = new Int32Array(n * 2);
      let x = 0,
        y = 0;
      for (let i = 0; i < n; i++) {
        x += t[0][i];
        y += t[1][i];
        o[i * 2] = X + x * m;
        o[i * 2 + 1] = Y + y * m;
      }
      return { n, p: o, v: t[2], w: t[3] };
    };
    c.T = pts(d.T);
    c.L = pts(d.L);
    c.P = pts(d.C);
    if (d.I) await this.tone(c, d.I);
    if (d.V) this.farms(c, d.N, d.V);
    this.C.set(id, c);
    return d;
  }
  farms(c, N, V) {
    // farm country: every field in the colour of its crop, with the woods, bush and sloughs of the land cover laid over them (66 by 66 dots of 32 m, one more on each side)
    const n = 704, // dots of 3 m
      m = 2112,
      a = make(n),
      g = a.getContext('2d'),
      s = n / m / 10;
    g.fillStyle = 'rgb(142,138,96)';
    g.fillRect(0, 0, n, n);
    const dot = make(66),
      k = dot.getContext('2d'),
      im = k.createImageData(66, 66),
      lay = (pick) => {
        for (let i = 0; i < V.length; i++) {
          const q = pick[V[i]] || [0, 0, 0, 0];
          for (let j = 0; j < 4; j++) im.data[i * 4 + j] = q[j];
        }
        // dots of other ground next to it keep the colour, so edges fade instead of going dark
        k.putImageData(im, 0, 0);
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        g.drawImage(dot, 0, 0, n, n);
      };
    lay({ 2: [126, 130, 80, 255], 3: [118, 122, 72, 255], 4: [92, 100, 58, 255], 5: [104, 112, 66, 255], 6: [158, 150, 124, 255], 7: [132, 134, 98, 255] });
    g.setTransform(s, 0, 0, s, 320 * s, 320 * s);
    g.lineJoin = 'round';
    for (const [t, P] of N) {
      if (t < 0) continue;
      const C = Painter.CROP[t];
      g.beginPath();
      for (let i = 0; i < P.length; i += 2) i ? g.lineTo(P[i], P[i + 1]) : g.moveTo(P[i], P[i + 1]);
      g.closePath();
      g.globalAlpha = t > 6 ? 0.6 : 0.94;
      g.fillStyle = `rgb(${C})`;
      g.fill();
      if (t < 7) {
        // the rows of the drill, and one pass of the machine round the edge
        g.save();
        g.clip();
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; // prettier-ignore
        for (let i = 0; i < P.length; i += 2) ((x0 = Math.min(x0, P[i])), (x1 = Math.max(x1, P[i])), (y0 = Math.min(y0, P[i + 1])), (y1 = Math.max(y1, P[i + 1])));
        const up = (t >> 1) & 1;
        g.beginPath();
        if (up) for (let x = x0; x < x1; x += 300) (g.moveTo(x, y0), g.lineTo(x, y1));
        else for (let y = y0; y < y1; y += 300) (g.moveTo(x0, y), g.lineTo(x1, y));
        g.globalAlpha = 0.1;
        g.lineWidth = 140;
        g.strokeStyle = t & 1 ? '#3c3210' : '#fff4c8';
        g.stroke();
        g.globalAlpha = 0.16;
        g.lineWidth = 260;
        g.strokeStyle = '#4a4420';
        g.beginPath();
        for (let i = 0; i < P.length; i += 2) i ? g.lineTo(P[i], P[i + 1]) : g.moveTo(P[i], P[i + 1]);
        g.closePath();
        g.stroke();
        g.restore();
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    lay({ 3: [112, 118, 68, 150], 4: [80, 90, 50, 245], 5: [98, 110, 64, 220] });
    c.base = a;
    c.N = N;
  }
  async tone(c, b64) {
    // the tiny picture: how light, how sunny and how green the open ground is, 16 m a dot
    const bin = Uint8Array.from(atob(b64), (q) => q.charCodeAt(0)),
      im = await createImageBitmap(new Blob([bin], { type: 'image/webp' })),
      n = im.width,
      a = make(n),
      g = a.getContext('2d', { willReadFrequently: true });
    g.translate(0, n);
    g.scale(1, -1);
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, n, n),
      D = d.data,
      lit = new ImageData(n, n),
      L = lit.data;
    for (let i = 0; i < D.length; i += 4) {
      const t = (D[i] - 128) / 48,
        s = D[i + 1] / 255 + 0.5,
        v = Math.min(1, D[i + 2] / 255);
      let k = 1;
      while (k < PAL.length - 1 && PAL[k][0] < t) k++;
      const A = PAL[k - 1],
        B = PAL[k],
        f = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))),
        w = v * v * 0.8,
        m = Math.max(0.8, Math.min(1.16, 1 + t * 0.07));
      for (let j = 0; j < 3; j++) D[i + j] = (A[j + 1] + (B[j + 1] - A[j + 1]) * f) * (1 - w) + [104, 124, 66][j] * m * w;
      L[i] = s > 1 ? 255 : 0;
      L[i + 1] = s > 1 ? 246 : 4;
      L[i + 2] = s > 1 ? 222 : 16;
      L[i + 3] = s > 1 ? (s - 1) * 190 : (1 - s) * 235;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.putImageData(d, 0, 0);
    c.base = a;
    c.lit = make(n);
    c.lit.getContext('2d').putImageData(lit, 0, 0);
  }
  cloth() {
    // soft patches of lighter and darker ground that join up at the edges
    const N = 256,
      o = make(N),
      g = o.getContext('2d'),
      d = g.createImageData(N, N),
      R = (n, s) => {
        const v = new Float32Array(n * n);
        for (let i = 0; i < n * n; i++) v[i] = hash(i * 0.37 + s, (i % 91) * 1.7 + s);
        return (x, y) => {
          x = (x * n) / N;
          y = (y * n) / N;
          const a = Math.floor(x),
            b = Math.floor(y),
            u = x - a,
            w = y - b,
            U = u * u * (3 - 2 * u),
            V = w * w * (3 - 2 * w),
            q = (i, j) => v[(j % n) * n + (i % n)];
          return (q(a, b) * (1 - U) + q(a + 1, b) * U) * (1 - V) + (q(a, b + 1) * (1 - U) + q(a + 1, b + 1) * U) * V;
        };
      },
      A = R(8, 3),
      B = R(21, 11),
      C = R(64, 29);
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i += 4) {
        const v = A(x, y) * 0.5 + B(x, y) * 0.3 + C(x, y) * 0.2 - 0.5;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0;
        d.data[i + 3] = Math.min(255, Math.abs(v) * 2 * 255 * 0.34);
      }
    g.putImageData(d, 0, 0);
    return (this.noise = o);
  }
  glow() {
    // one street light on the ground, in the blue of the second picture
    const o = make(64),
      g = o.getContext('2d'),
      d = g.createImageData(64, 64);
    for (let y = 0, i = 0; y < 64; y++) for (let x = 0; x < 64; x++, i += 4) ((d.data[i + 2] = 255), (d.data[i + 3] = 255 * Math.exp(-((x - 31.5) ** 2 + (y - 31.5) ** 2) / 210) * Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 32)));
    g.putImageData(d, 0, 0);
    return (this.spot = o);
  }
  paint(x0, y0, size, px, dpx, flat = false) {
    // x0, y0 (metres): south-west corner. Two pictures come back: the paint without any light, and what light and snow do there
    const r = size / px,
      near = r < 1,
      A = make(px),
      D = make(dpx),
      g = A.getContext('2d', { alpha: false }),
      h = D.getContext('2d', { alpha: false }),
      s = 1 / r / 10,
      q = dpx / size / 10,
      X0 = x0 * 10,
      Y0 = y0 * 10,
      M = near ? 260 : 120,
      b = [X0 - M, Y0 - M, X0 + size * 10 + M, Y0 + size * 10 + M],
      bs = [b[0] - (near ? 900 : 1600), b[1] - (near ? 700 : 1200), b[2], b[3]], // what stands south-west of here throws its shadow in
      C = [...this.C.values()].filter((c) => c.X - 200 < b[2] && c.X + 20680 > b[0] && c.Y - 200 < b[3] && c.Y + 20680 > b[1]),
      CS = [...this.C.values()].filter((c) => c.X - 200 < bs[2] && c.X + 20680 > bs[0] && c.Y - 200 < bs[3] && c.Y + 20680 > bs[1]);
    for (const [c, k] of [[g, s], [h, q]]) {
      c.fillStyle = c === g ? '#86835a' : '#ff0000';
      c.fillRect(0, 0, 9999, 9999);
      c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
      c.lineJoin = 'round';
      c.lineCap = 'butt';
      c.imageSmoothingEnabled = true;
    }
    g.imageSmoothingQuality = 'high';
    // both pictures at once: colour here, and how well snow lies there (sn)
    const fill = (L, col, sn, box = b) => {
        if (!L) return;
        let n = 0;
        g.beginPath();
        sn != null && h.beginPath();
        L.each(box, (i) => {
          L.trace(g, i);
          sn != null && L.trace(h, i);
          n++;
        });
        if (!n) return;
        g.fillStyle = col;
        g.fill('nonzero');
        if (sn != null) ((h.fillStyle = rgb(sn * 255, 0, 0)), h.fill('nonzero'));
      },
      stroke = (L, w, col, sn, pick, closed = false) => {
        if (!L) return;
        let n = 0;
        g.beginPath();
        sn != null && h.beginPath();
        L.each(b, (i) => {
          if (pick && !pick(L.V[i], i)) return;
          L.trace(g, i, closed);
          sn != null && L.trace(h, i, closed);
          n++;
        });
        if (!n) return;
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
        if (sn != null) ((h.strokeStyle = rgb(sn * 255, 0, 0)), (h.lineWidth = w), h.stroke());
      },
      all = (f) => C.forEach(f);
    all((c) => c.base && g.drawImage(c.base, c.X - 320, c.Y - 320, 132 * 160, 132 * 160));
    // ---- close up you can see the rows in a field, and where the sprayer drove
    if (r < 1.7)
      all((c) => {
        for (const [t, P] of c.N || []) {
          if (t < 0 || t > 6) continue;
          let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; // prettier-ignore
          for (let i = 0; i < P.length; i += 2) ((x0 = Math.min(x0, P[i])), (x1 = Math.max(x1, P[i])), (y0 = Math.min(y0, P[i + 1])), (y1 = Math.max(y1, P[i + 1])));
          const up = (t >> 1) & 1,
            [u0, u1, v0, v1] = [Math.max(x0 + c.X, b[0], c.X), Math.min(x1 + c.X, b[2], c.X + 20480), Math.max(y0 + c.Y, b[1], c.Y), Math.min(y1 + c.Y, b[3], c.Y + 20480)];
          if (u0 >= u1 || v0 >= v1) continue;
          g.save();
          g.beginPath();
          for (let i = 0; i < P.length; i += 2) i ? g.lineTo(P[i] + c.X, P[i + 1] + c.Y) : g.moveTo(P[i] + c.X, P[i + 1] + c.Y);
          g.closePath();
          g.clip();
          for (const [gap, w, k, col, two] of [[near ? 22 : 66, near ? 9 : 30, 0.15, t & 1 ? '#3c3210' : '#4b4a1c', 0], [near ? 22 : 66, near ? 4 : 14, 0.12, '#fff0b8', near ? 11 : 33], [360, 7, 0.3, '#5a4d2c', 0], [360, 7, 0.3, '#5a4d2c', 19]]) { // prettier-ignore
            g.beginPath();
            for (let p = Math.ceil((up ? u0 : v0) / gap) * gap + two; p < (up ? u1 : v1); p += gap) up ? (g.moveTo(p, v0), g.lineTo(p, v1)) : (g.moveTo(u0, p), g.lineTo(u1, p));
            g.globalAlpha = k;
            g.lineWidth = w;
            g.strokeStyle = col;
            g.stroke();
          }
          g.restore();
        }
      });
    // ---- lawns: one tone for every real lot, and the strip of grass out to the street
    all((c) => {
      stroke(c.F, 130, 'rgb(118,128,76)', null, null, true);
    });
    all((c) => {
      const T = Array.from({ length: 10 }, () => []);
      c.F.each(b, (i) => T[(hash(c.F.B[i * 4] * 0.01, c.F.B[i * 4 + 1] * 0.01) * 10) | 0].push(i));
      T.forEach((L, k) => {
        if (!L.length) return;
        const m = [0.12, 0.3, 0.38, 0.46, 0.52, 0.6, 0.28, 0.72, 0.2, 0.86][k],
          u = [0.97, 1.03, 0.95, 1.04, 0.99, 1.05, 1, 0.96, 1.05, 1.01][k];
        g.beginPath();
        for (const i of L) c.F.trace(g, i);
        g.fillStyle = rgb((92 + 54 * m) * u, (112 + 36 * m) * u, (64 + 32 * m) * u);
        g.fill();
      });
    });
    all((c) => {
      const G = c.G;
      fill(G.wood, 'rgba(70,82,44,.55)');
      fill(G.golf, 'rgba(104,142,64,.62)');
      fill(G.park, 'rgba(104,132,68,.34)');
      fill(G.pub, 'rgba(104,130,66,.30)');
      fill(G.ind, 'rgba(150,145,130,.90)', 0.72);
      fill(G.sand, 'rgb(206,188,146)', 0.95);
      fill(G.wet, 'rgba(100,112,66,.7)');
      fill(G.pit, 'rgba(100,140,68,.88)');
    });
    if (near) all((c) => this.field(g, c, b));
    all((c) => {
      fill(c.G.ball, 'rgb(178,142,104)', 0.9);
      fill(c.G.play, 'rgba(206,184,140,.9)', 0.9);
      // the community rink: a pale pad inside white boards. Snow gets shovelled off it, so in winter it is the one bare patch of ice
      stroke(c.G.rink, 16, 'rgba(120,118,92,.6)', null, null, true);
      fill(c.G.rink, 'rgb(170,183,189)', 0.22);
      if (near) this.rinks(g, c, b);
      stroke(c.G.rink, near ? 5 : 9, 'rgb(238,238,233)', 0.5, null, true);
    });
    // ---- water: a muddy bank, green shallows, dark in the middle
    all((c) => {
      stroke(c.G.wat, 90, 'rgba(132,122,90,.55)', null, null, true);
      stroke(c.G.wat, 46, 'rgba(130,122,84,.8)', null, null, true);
      if (c.N) stroke(c.W.str, 90, 'rgba(74,98,46,.6)', 0.8); // a creek through a field has bush along it
      stroke(c.W.str, c.N ? 32 : 24, c.N ? 'rgb(54,104,118)' : 'rgba(62,84,88,.8)', c.N ? 0.4 : 0.8);
    });
    all((c) => fill(c.G.wat, 'rgb(46,76,90)', 0.8));
    all((c) => {
      if (!c.G.wat || !c.G.wat.n) return;
      g.save();
      g.beginPath();
      let n = 0;
      c.G.wat.each(b, (i) => (c.G.wat.trace(g, i), n++));
      if (n) {
        g.clip('nonzero');
        for (const [w, a] of [[300, 0.1], [180, 0.13], [90, 0.16], [36, 0.2]]) stroke(c.G.wat, w, rgb(104, 116, 92, a), null, null, true);
      }
      g.restore();
    });
    // ---- yards and lots
    all((c) => {
      const G = c.G;
      stroke(G.lot, 14, 'rgba(182,178,166,.8)', 0.7, null, true);
      fill(G.grav, 'rgb(158,149,130)', 0.7);
      stroke(c.W.trk, 30, 'rgba(166,150,118,.8)', 0.7);
      stroke(c.W.sv, c.N ? 48 : 62, c.N ? 'rgba(118,122,74,.5)' : 'rgba(178,174,162,.55)');
      stroke(c.W.sv, c.N ? 36 : 52, c.N ? 'rgb(168,156,126)' : 'rgb(120,121,115)', c.N ? 0.6 : 0.3); // lanes and lease roads in the country are gravel
      fill(G.lot, 'rgb(116,116,110)', 0.47);
      fill(G.pthg, 'rgb(176,160,128)', 0.5);
      fill(G.pth, 'rgb(150,148,140)', 0.42);
      stroke(c.W.wk, 20, 'rgb(172,166,151)', 0.45);
      fill(G.brg, 'rgb(176,170,155)', 0.5);
      fill(G.pad, 'rgb(170,164,150)', 0.6);
      fill(G.drvg, 'rgb(168,157,134)', 0.55);
      fill(G.drvp, 'rgb(118,118,113)', 0.45);
    });
    if (near) all((c) => (stroke(c.G.drv, 7, 'rgba(110,116,80,.5)', null, null, true), stroke(c.G.pad, 5, 'rgba(110,112,80,.4)', null, null, true)));
    all((c) => {
      fill(c.G.drv, 'rgb(180,174,159)', 0.5);
      if (near) this.stalls(g, c, b);
    });
    // ---- rail: ballast, ties, two rails
    all((c) => {
      for (const k of ['rail', 'lrt']) {
        stroke(c.W[k], 50, k === 'lrt' ? 'rgb(160,154,142)' : 'rgb(150,140,124)', 0.8);
        stroke(c.W[k], 27, k === 'lrt' ? 'rgb(132,126,116)' : 'rgb(104,92,82)', 0.7);
        if (near) (stroke(c.W[k], 17.5, 'rgba(208,204,198,.85)'), stroke(c.W[k], 12.6, k === 'lrt' ? 'rgb(132,126,116)' : 'rgb(104,92,82)'));
      }
    });
    // ---- runways
    for (const [w, n] of [[160, 160], [450, 450]]) all((c) => stroke(c.W.run, n, 'rgb(112,114,114)', 0.3, (v) => v === w));
    all((c) => {
      if (!c.W.run) return;
      g.setLineDash([300, 200]);
      stroke(c.W.run, 9, 'rgba(226,226,220,.85)', null, (v) => v === 450);
      g.setLineDash([]);
      stroke(c.W.run, 3, 'rgba(226,188,80,.8)', null, (v) => v === 160);
    });
    // ---- gravel roads: a grassy ditch, a pale crown and two wheel tracks
    for (const [w, col, sn] of [[90, 'rgba(112,118,70,.55)', null], [8, 'rgba(150,140,108,.9)', 0.7], [0, 'rgb(172,160,130)', 0.6], [-44, 'rgba(146,134,106,.55)', 0.45], [-64, 'rgb(178,167,138)', 0.6]]) for (const v of [70, 84, 86, 90, 106]) all((c) => stroke(c.E, v + w, col, sn, (q) => q[3] & 8 && !(q[3] & 4) && q[2] === v));
    // ---- streets: sidewalk, kerb, road, all of one kind at a time so corners join up
    const W = new Map();
    all((c) => c.E.each(b, (i) => (c.E.V[i][3] & 12 || W.set(c.E.V[i][2], 1))));
    const wide = [...W.keys()].sort((a, d) => a - d),
      road = (over, col, sn, pick, lay = 0) => {
        for (const w of wide) all((c) => stroke(c.E, (typeof over === 'function' ? over(w) : w + over), col, sn, (v) => v[2] === w && !(v[3] & 12) && !!(v[3] & 2) === !!lay && (!pick || pick(v))));
      };
    for (const lay of [0, 1]) {
      // what runs over a bridge comes last
      if (lay) road(26, 'rgb(182,176,160)', 0.5, null, 1);
      else {
        road(70, 'rgba(112,118,74,.5)', null, (v) => !(v[3] & 1));
        road(37, 'rgb(176,170,155)', 0.45, (v) => !(v[3] & 1));
      }
      road(9, 'rgb(178,174,162)', 0.5, (v) => !(v[3] & 1), lay);
      road(0, 'rgb(95,101,101)', 0.62, null, lay);
      road(0, 'rgb(85,91,92)', 0.55, (v) => v[0] > 1, lay);
      if (r < 2.5) {
        // wheel paths: dark rubber, the first to clear when it snows
        road((w) => w * 0.72, 'rgba(70,74,78,.22)', 0.2, null, lay);
        road((w) => w * 0.34, 'rgba(104,108,108,.35)', 0.5, null, lay);
      }
      if (near) this.marks(g, C, b, lay, stroke);
    }
    if (near)
      all((c) => {
        g.setLineDash([7.5, 7.5]);
        stroke(c.W.x, 24, 'rgba(228,228,222,.8)');
        g.setLineDash([]);
      });
    // ---- fences between the yards
    if (r < 2.5) all((c) => this.fences(g, h, c, b, near));
    // ---- houses darken the ground at their feet
    all((c) => {
      if (near) (stroke(c.B, 34, 'rgba(20,22,14,.10)', null, null, true), stroke(c.B, 16, 'rgba(20,22,14,.14)', null, null, true));
      fill(c.B, 'rgb(96,92,84)', 1);
    });
    if (near) this.crowns(g, C, b);
    if (flat) this.roofs(g, C, b, r);
    // ---- patches, then the lie of the land
    const no = this.noise || this.cloth();
    for (const [m, a] of near ? [[900, 0.5], [3300, 0.55]] : [[3300, 0.5], [9000, 0.6]]) {
      g.globalAlpha = a;
      g.fillStyle = g.createPattern(no, 'repeat');
      g.save();
      g.beginPath();
      g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
      g.scale(m / 256, m / 256);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
    all((c) => c.lit && g.drawImage(c.lit, c.X - 320, c.Y - 320, 132 * 160, 132 * 160));
    // ---- the second picture: shadows in green, lamplight in blue
    h.globalCompositeOperation = 'lighten';
    this.shades(h, CS, bs, near, r);
    h.globalCompositeOperation = 'lighter';
    if (flat) this.sunny(h, C, b, r);
    const sp = this.spot || this.glow();
    all((c) => {
      if (!c.L) return;
      const P = c.L.p;
      for (let i = 0; i < c.L.n; i++) {
        const x = P[i * 2],
          y = P[i * 2 + 1];
        if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        const R = c.L.v[i] ? 260 : 210;
        h.globalAlpha = c.L.v[i] ? 0.78 : 0.62;
        h.drawImage(sp, x - R, y - R, R * 2, R * 2);
      }
    });
    h.globalAlpha = 1;
    return [A, D];
  }
  field(g, c, b) {
    // chalk lines on the pitches: a border, a halfway line and a circle
    const L = c.G.pit;
    if (!L) return;
    g.strokeStyle = 'rgba(232,234,224,.5)';
    g.lineWidth = 1.8;
    L.each(b, (i) => {
      const k = L.R[L.S[i]],
        n = L.R[L.S[i] + 1],
        P = L.P;
      if (n < 4 || n > 6 || L.S[i + 1] - L.S[i] > 2) return;
      let m = 0,
        e = 0;
      for (let j = 0; j < n; j++) {
        const l = Math.hypot(P[k + ((j + 1) % n) * 2] - P[k + j * 2], P[k + ((j + 1) % n) * 2 + 1] - P[k + j * 2 + 1]);
        if (l > m) ((m = l), (e = j));
      }
      if (m < 180) return;
      const ax = P[k + e * 2],
        ay = P[k + e * 2 + 1],
        f = (e + 1) % n,
        ux = (P[k + f * 2] - ax) / m,
        uy = (P[k + f * 2 + 1] - ay) / m,
        z = (e + 2) % n,
        w = (P[k + z * 2] - ax) * -uy + (P[k + z * 2 + 1] - ay) * ux;
      if (Math.abs(w) < 90 || Math.abs(w) > m * 1.05) return;
      const o = 12,
        q = (u, v) => [ax + ux * u - uy * v, ay + uy * u + ux * v],
        sg = Math.sign(w);
      g.beginPath();
      for (const [j, [u, v]] of [[o, o * sg], [m - o, o * sg], [m - o, w - o * sg], [o, w - o * sg]].entries()) j ? g.lineTo(...q(u, v)) : g.moveTo(...q(u, v));
      g.closePath();
      g.moveTo(...q(m / 2, o * sg));
      g.lineTo(...q(m / 2, w - o * sg));
      if (m > 600) {
        const [x, y] = q(m / 2, w / 2),
          R = Math.min(91, Math.abs(w) * 0.16);
        g.moveTo(x + R, y);
        g.arc(x, y, R, 0, 6.2832);
      }
      g.stroke();
    });
  }
  rinks(g, c, b) {
    // hockey lines: red in the middle and at the goals, two blue ones, circles where they drop the puck
    const L = c.G.rink;
    if (!L) return;
    L.each(b, (i) => {
      const k = L.R[L.S[i]],
        n = L.R[L.S[i] + 1],
        P = L.P;
      let m = 0,
        ux = 1,
        uy = 0;
      for (let j = 0; j < n; j++) {
        const e = (j + 1) % n,
          x = P[k + e * 2] - P[k + j * 2],
          y = P[k + e * 2 + 1] - P[k + j * 2 + 1],
          l = Math.hypot(x, y);
        if (l > m) ((m = l), (ux = x / l), (uy = y / l));
      }
      let u0 = 1e9,
        u1 = -1e9,
        v0 = 1e9,
        v1 = -1e9;
      for (let j = 0; j < n; j++) {
        const x = P[k + j * 2],
          y = P[k + j * 2 + 1],
          u = x * ux + y * uy,
          v = y * ux - x * uy;
        ((u0 = Math.min(u0, u)), (u1 = Math.max(u1, u)), (v0 = Math.min(v0, v)), (v1 = Math.max(v1, v)));
      }
      const l = u1 - u0,
        w = v1 - v0;
      if (l < 300 || w < 120 || l < w * 1.3 || l > w * 3.2) return;
      const q = (u, v) => [u0 * ux - v0 * uy + ux * l * u - uy * w * v, u0 * uy + v0 * ux + uy * l * u + ux * w * v],
        across = (u, col, t, in_ = 0) => {
          g.beginPath();
          g.moveTo(...q(u, in_));
          g.lineTo(...q(u, 1 - in_));
          g.strokeStyle = col;
          g.lineWidth = t;
          g.stroke();
        },
        ring = (u, v, r, col, a = 0, e = 6.2832, full) => {
          const [x, y] = q(u, v);
          g.beginPath();
          g.arc(x, y, r, a, e);
          full ? ((g.fillStyle = col), g.fill()) : ((g.strokeStyle = col), (g.lineWidth = 1.6), g.stroke());
        },
        t = Math.atan2(uy, ux),
        red = 'rgba(196,52,52,.72)',
        blue = 'rgba(48,92,176,.72)',
        R = w * 0.16;
      ring(0.065, 0.5, R * 0.42, 'rgba(120,170,214,.8)', t - 1.5708, t + 1.5708, true);
      ring(0.935, 0.5, R * 0.42, 'rgba(120,170,214,.8)', t + 1.5708, t + 4.7124, true);
      across(0.5, red, 3.2);
      for (const u of [0.35, 0.65]) across(u, blue, 3.2);
      for (const u of [0.065, 0.935]) across(u, red, 1.2, 0.09);
      ring(0.5, 0.5, R, blue);
      for (const u of [0.17, 0.83]) for (const v of [0.25, 0.75]) (ring(u, v, R, red), ring(u, v, 3, red, 0, 6.2832, true));
    });
  }
  stalls(g, c, b) {
    const S = c.S;
    g.strokeStyle = 'rgba(224,224,216,.62)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < S.length; i += 5) {
      const x = c.X + S[i],
        y = c.Y + S[i + 1],
        a = (S[i + 2] / 1800) * Math.PI,
        n = S[i + 3];
      if (x < b[0] - 900 || x > b[2] + 900 || y < b[1] - 900 || y > b[3] + 900) continue;
      const u = Math.cos(a),
        v = Math.sin(a),
        k = S[i + 4] > 0 ? 0 : 52;
      for (let j = 0; j <= n; j++) {
        const X = x + u * 27 * j,
          Y = y + v * 27 * j;
        g.moveTo(X, Y);
        g.lineTo(X - v * 52, Y + u * 52);
      }
      g.moveTo(x - v * k, y + u * k);
      g.lineTo(x - v * k + u * 27 * n, y + u * k + v * 27 * n);
    }
    g.stroke();
  }
  marks(g, C, b, lay, stroke) {
    // lane lines: yellow down the middle of a two-way street, white dashes between lanes
    const on = (v) => !!(v[3] & 2) === !!lay && !(v[3] & 12);
    for (const c of C) {
      stroke(c.E, 5, 'rgb(236,192,84)', null, (v) => on(v) && v[0] > 1 && !v[1]);
      g.setLineDash([30, 60]);
      stroke(c.E, 4.6, 'rgba(236,236,230,.92)', null, (v) => on(v) && v[1]);
      g.setLineDash([]);
    }
    for (const c of C)
      c.E.each(b, (i) => {
        // dashes between the lanes on wide two-way roads, a white edge on highways
        const v = c.E.V[i];
        if (!on(v) || v[0] < 2) return;
        const P = c.E.P,
          k = c.E.R[c.E.S[i]],
          n = c.E.R[c.E.S[i] + 1],
          off = (o) => {
            g.beginPath();
            for (let j = 0; j < n; j++) {
              const p = k + Math.max(0, j - 1) * 2,
                q = k + Math.min(n - 1, j + 1) * 2,
                dx = P[q] - P[p],
                dy = P[q + 1] - P[p + 1],
                l = Math.hypot(dx, dy) || 1,
                X = P[k + j * 2] - (dy / l) * o,
                Y = P[k + j * 2 + 1] + (dx / l) * o;
              j ? g.lineTo(X, Y) : g.moveTo(X, Y);
            }
            g.stroke();
          };
        g.strokeStyle = 'rgba(236,236,230,.92)';
        g.lineWidth = 4.4;
        if (v[3] & 1) ((g.lineWidth = 6), off(v[2] / 2 - 13), off(-v[2] / 2 + 13));
        else if (!v[1] && v[2] >= 120) (g.setLineDash([30, 45]), off(v[2] / 4 + 3), off(-v[2] / 4 - 3), g.setLineDash([]));
      });
    // no lines through the middle of a crossing
    const J = new Map();
    for (const c of C)
      c.E.each(b, (i) => {
        const v = c.E.V[i];
        if (!on(v) || v[3] & 1) return;
        const k = c.E.R[c.E.S[i]],
          n = c.E.R[c.E.S[i] + 1];
        for (const e of [k, k + (n - 1) * 2]) {
          const x = c.E.P[e],
            y = c.E.P[e + 1],
            id = `${Math.round(x / 8)}_${Math.round(y / 8)}`,
            o = J.get(id) || { x, y, n: 0, w: 0, m: 0 };
          o.n++;
          o.w = Math.max(o.w, v[2]);
          o.m = Math.max(o.m, v[0]);
          J.set(id, o);
        }
      });
    g.beginPath();
    for (const o of J.values()) if (o.n > 2 && o.m > 1) (g.moveTo(o.x + o.w * 0.5, o.y), g.arc(o.x, o.y, o.w * 0.5, 0, 6.2832));
    g.fillStyle = 'rgb(85,91,92)';
    g.fill();
  }
  fences(g, h, c, b, near) {
    const L = c.F,
      draw = (k) => {
        k.beginPath();
        L.each(b, (i) => {
          const f = L.V[i],
            s = L.R[L.S[i]],
            n = L.R[L.S[i] + 1],
            P = L.P;
          for (let j = 0; j < n; j++) {
            const v = f[j];
            if (!v) continue;
            const a = s + j * 2,
              e = s + ((j + 1) % n) * 2,
              dx = P[e] - P[a],
              dy = P[e + 1] - P[a + 1],
              u = v <= 100 ? 0 : (v - 100) / 100,
              w = v < 100 ? v / 100 : 1;
            k.moveTo(P[a] + dx * u, P[a + 1] + dy * u);
            k.lineTo(P[a] + dx * w, P[a + 1] + dy * w);
          }
        });
      };
    draw(g);
    g.strokeStyle = 'rgba(62,78,40,.26)';
    g.lineWidth = near ? 20 : 26;
    g.stroke();
    if (!near) return;
    g.strokeStyle = 'rgba(176,156,124,.85)';
    g.lineWidth = 3.2;
    g.stroke();
    draw(h);
    h.save();
    h.globalCompositeOperation = 'lighter';
    h.strokeStyle = 'rgb(0,120,0)';
    h.lineWidth = 9;
    h.stroke();
    h.restore();
  }
  crowns(g, C, b) {
    // the ground under a tree is always a little darker
    g.beginPath();
    for (const c of C) {
      if (!c.T) continue;
      const P = c.T.p,
        V = c.T.v;
      for (let i = 0; i < c.T.n; i++) {
        const x = P[i * 2],
          y = P[i * 2 + 1];
        if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        const q = (V[i] % 100) * 0.72;
        g.moveTo(x + q, y);
        g.arc(x, y, q, 0, 6.2832);
      }
    }
    g.fillStyle = 'rgba(40,48,24,.26)';
    g.fill();
  }
  roofs(g, C, b, r) {
    // seen from far up, roofs and crowns are part of the picture
    for (const c of C)
      c.B.each(b, (i) => {
        const [k, hh, ox, oy] = c.B.V[i],
          q = roofOf(k, ox / 10, oy / 10, hh / 10);
        g.beginPath();
        c.B.trace(g, i);
        g.fillStyle = rgb(Math.min(255, q[0] * 1.2), q[1] * 1.12, q[2] * 1.04); // the sunny side of it
        g.fill();
      });
    // a crown: dark at its foot, and the side that catches the sun
    for (const [spruce, k, off, col] of [[0, 1, 0, 'rgb(40,50,16)'], [1, 1, 0, 'rgb(20,40,26)'], [0, 0.66, 0.3, 'rgb(186,176,44)'], [1, 0.5, 0.2, 'rgb(44,84,50)']]) {
      g.beginPath();
      for (const c of C) {
        if (!c.T) continue;
        const P = c.T.p,
          V = c.T.v;
        for (let i = 0; i < c.T.n; i++) {
          if ((V[i] >= 100 ? 1 : 0) !== spruce) continue;
          const R = V[i] % 100,
            x = P[i * 2] - R * off,
            y = P[i * 2 + 1] - R * off * 0.7,
            q = R * k;
          if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
          if (r > 3) g.rect(x - q * 0.9, y - q * 0.9, q * 1.8, q * 1.8);
          else (g.moveTo(x + q, y), g.arc(x, y, q, 0, 6.2832));
        }
      }
      g.fillStyle = col;
      g.fill();
    }
  }
  sunny(h, C, b, r) {
    // roofs and crowns stand up into the sun, above the shadows on the ground. Snow lies on a roof, less on a tree
    h.globalCompositeOperation = 'source-over';
    h.fillStyle = 'rgb(255,0,0)';
    for (const c of C) {
      h.beginPath();
      c.B.each(b, (i) => c.B.trace(h, i));
      h.fill('nonzero');
    }
    for (const spruce of [0, 1]) {
      h.beginPath();
      for (const c of C) {
        if (!c.T) continue;
        const P = c.T.p,
          V = c.T.v;
        for (let i = 0; i < c.T.n; i++) {
          if ((V[i] >= 100 ? 1 : 0) !== spruce) continue;
          const x = P[i * 2],
            y = P[i * 2 + 1],
            q = V[i] % 100;
          if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
          if (r > 3) h.rect(x - q * 0.9, y - q * 0.9, q * 1.8, q * 1.8);
          else (h.moveTo(x + q, y), h.arc(x, y, q, 0, 6.2832));
        }
      }
      h.fillStyle = spruce ? 'rgb(88,0,0)' : 'rgb(138,0,0)';
      h.fill();
    }
    h.globalCompositeOperation = 'lighter';
  }
  shades(h, C, b, near, r) {
    // every wall throws its shadow to the north-east, as one shape for each house; a few dozen houses at a time, because one huge shape takes seconds
    let m = 0;
    const some = (n) => {
      if (++m < n) return;
      m = 0;
      h.fill('nonzero');
      h.beginPath();
    };
    h.fillStyle = 'rgb(0,255,0)';
    h.beginPath();
    for (const c of C)
      c.B.each(b, (i) => {
        const B = c.B,
          P = B.P,
          k = B.R[B.S[i]],
          n = B.R[B.S[i] + 1],
          t = B.V[i],
          up = Math.min(900, t[1] * (t[0] < 3 ? 1.22 : 1.05)),
          ox = SUN[0] * up,
          oy = SUN[1] * up;
        let a = 0;
        for (let j = 0; j < n; j++) {
          const p = k + j * 2,
            q = k + ((j + 1) % n) * 2;
          a += P[p] * P[q + 1] - P[q] * P[p + 1];
          const dx = P[q] - P[p],
            dy = P[q + 1] - P[p + 1],
            z = dx * oy - dy * ox;
          if (!z) continue;
          const A = z > 0 ? p : q,
            E = z > 0 ? q : p;
          h.moveTo(P[A], P[A + 1]);
          h.lineTo(P[E], P[E + 1]);
          h.lineTo(P[E] + ox, P[E + 1] + oy);
          h.lineTo(P[A] + ox, P[A + 1] + oy);
        }
        for (let j = 0; j < n; j++) {
          const p = k + (a > 0 ? j : n - 1 - j) * 2;
          j ? h.lineTo(P[p] + ox, P[p + 1] + oy) : h.moveTo(P[p] + ox, P[p + 1] + oy);
        }
        some(40);
      });
    h.fill('nonzero');
    if (r > 4) return;
    const K = Math.hypot(...SUN),
      ux = SUN[0] / K,
      uy = SUN[1] / K,
      an = Math.atan2(uy, ux);
    h.fillStyle = 'rgb(0,205,0)';
    h.beginPath();
    m = 0;
    for (const c of C) {
      if (!c.T) continue;
      const P = c.T.p,
        V = c.T.v;
      for (let i = 0; i < c.T.n; i++) {
        const x = P[i * 2],
          y = P[i * 2 + 1];
        if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        const q = V[i] % 100;
        if (V[i] >= 100) {
          h.moveTo(x - ux * q * 0.6, y - uy * q * 0.6);
          h.lineTo(x + uy * q * 0.95 + ux * q * 0.2, y - ux * q * 0.95 + uy * q * 0.2);
          h.lineTo(x + ux * q * 3 * K, y + uy * q * 3 * K);
          h.lineTo(x - uy * q * 0.95 + ux * q * 0.2, y + ux * q * 0.95 + uy * q * 0.2);
        } else {
          const X = x + ux * q * 1.15 * K,
            Y = y + uy * q * 1.15 * K;
          h.moveTo(X + ux * q * 1.6, Y + uy * q * 1.6);
          h.ellipse(X, Y, q * 1.6, q * (near ? 0.82 : 0.95), an, 0, 6.2832);
        }
        some(200);
      }
    }
    h.fill('nonzero');
    if (!near) return;
    h.fillStyle = 'rgb(0,235,0)';
    h.beginPath();
    m = 0;
    for (const c of C) {
      if (!c.P) continue;
      const P = c.P.p,
        V = c.P.v;
      for (let i = 0; i < c.P.n; i++) {
        const x = P[i * 2],
          y = P[i * 2 + 1];
        if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        const a = (V[i] / 255) * Math.PI,
          u = Math.cos(a),
          v = Math.sin(a),
          q = (i, j, o) => [x + u * i - v * j + SUN[0] * o, y + v * i + u * j + SUN[1] * o];
        for (const o of [1, 7, 13]) {
          h.moveTo(...q(-22, -9, o));
          h.lineTo(...q(22, -9, o));
          h.lineTo(...q(22, 9, o));
          h.lineTo(...q(-22, 9, o));
        }
        some(120);
      }
    }
    h.fill('nonzero');
  }
}
// fields, from canola to stubble, then pasture
Painter.CROP = ['196,176,96', '206,186,70', '170,150,98', '118,136,66', '182,164,112', '140,120,86', '150,154,84', '128,134,80', '138,138,88', '120,128,74'];

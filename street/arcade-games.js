// The fifteen quick games (arcade.js opens the window and draws the top line). Rules and pictures only, no page in here, so a computer player can run them too.
// Every one of them is a game people already know: NHL shootout, Duck Hunt, a lane racer, shuffleboard, Sky Burger, a sorting line, Pipe Mania, the helicopter game,
// balancing a tray, Tower Bloxx, red light green light, Pop the Lock, Whac-A-Mole, darts, and stopping a pump on the dot. All numbers are OURS.
// How hard: on level 1 somebody new gets a star in the first go or two and three stars take practice. Checked with four computer players, from slow and clumsy to sharp (tools: places/b4.mjs).
// Every three stars makes that game a level harder, so the numbers with g.lv in them are where the challenge is.
// The field is W wide and H high; the top TOP of it belongs to the score. g: px, py = the finger or the mouse, down = pressed, touch = a finger, lv = how hard (0 to 1), T = seconds played.
export const W = 360,
  H = 470,
  TOP = 46;
const INK = '#17110b',
  PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  max = Math.max,
  min = Math.min,
  hyp = Math.hypot,
  lim = (v, a, b) => max(a, min(b, v)),
  any = (a, b) => a + Math.random() * (b - a),
  pick = (L) => L[(Math.random() * L.length) | 0],
  mix = (a, b, t) => a + (b - a) * t;

// ---------- drawing: thick dark outlines, flat bright colours, the same hand as the rest of the game ----------
export function pen(c) {
  const fin = (f, w) => {
      if (f) ((c.fillStyle = f), c.fill());
      if (w) ((c.lineWidth = w), (c.strokeStyle = INK), c.stroke());
    },
    d = {
      c,
      box(x, y, w, h, r, f, o = 3) {
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        fin(f, o);
      },
      dot(x, y, r, f, o = 3) {
        c.beginPath();
        c.arc(x, y, max(0, r), 0, 7);
        fin(f, o);
      },
      egg(x, y, a, b, f, o = 3, t = 0) {
        c.beginPath();
        c.ellipse(x, y, max(0, a), max(0, b), t, 0, 7);
        fin(f, o);
      },
      shape(p, f, o = 3) {
        c.beginPath();
        for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]);
        c.closePath();
        fin(f, o);
      },
      line(p, col, w = 3) {
        c.beginPath();
        for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]);
        c.lineWidth = w;
        c.strokeStyle = col;
        c.stroke();
      },
      arc(x, y, r, a, b, col, w) {
        c.beginPath();
        c.arc(x, y, r, a, b);
        c.lineWidth = w;
        c.strokeStyle = col;
        c.stroke();
      },
      text(t, x, y, s, f = '#fff', al = 'center', o = s * 0.22) {
        c.font = `${s}px L, system-ui, sans-serif`;
        c.textAlign = al;
        c.textBaseline = 'middle';
        if (o) ((c.lineWidth = o), (c.strokeStyle = INK), c.strokeText(t, x, y));
        c.fillStyle = f;
        c.fillText(t, x, y);
      },
      sky(a, b, y0 = 0, y1 = H) {
        const q = c.createLinearGradient(0, y0, 0, y1);
        q.addColorStop(0, a);
        q.addColorStop(1, b);
        c.fillStyle = q;
        c.fillRect(0, y0, W, y1 - y0);
      },
      at(x, y, a, f, s = 1) {
        c.save();
        c.translate(x, y);
        if (a) c.rotate(a);
        if (s !== 1) c.scale(s, s);
        f();
        c.restore();
      },
      clear(v, f) {
        const o = c.globalAlpha;
        c.globalAlpha = o * v;
        f();
        c.globalAlpha = o;
      },
    };
  c.lineJoin = c.lineCap = 'round';
  return d;
}
const cross = (d, x, y, r, col = '#ffd23f') => {
  for (const [q, w] of [
    [INK, 7],
    [col, 3],
  ]) {
    d.arc(x, y, r, 0, 7, q, w);
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      d.line([x + a * r * 0.55, y + b * r * 0.55, x + a * r * 1.5, y + b * r * 1.5], q, w);
  }
};
const cash = (d, x, y, s = 1, a = 0) =>
  d.at(x, y, a, () => {
    d.box(-15, -10, 30, 20, 4, '#58b34a');
    d.box(-10, -5.500, 20, 11, 3, '#bfe8a8', 0);
    d.dot(0, 0, 4.500, '#3d8a33', 0);
  }, s);
const coin = (d, x, y, r, t = 0) => {
  const w = max(0.25, abs(cos(t)));
  d.egg(x, y, r * w, r, '#f7931a', 3);
  if (w > 0.45) d.at(x, y, 0.2, () => d.text('₿', 0, 1, r * 1.35, '#fff', 'center', 0), 1);
};
const man = (d, x, y, o = {}) =>
  // somebody, from the waist up. bad = with a mask
  d.at(x, y, o.a || 0, () => {
    d.shape([-22, 34, -20, 12, -8, 4, 8, 4, 20, 12, 22, 34], o.bad ? '#3a3f46' : o.shirt || '#4fa35a');
    d.dot(0, -12, 18, o.bad ? '#e8b48c' : o.skin || '#f0c6a0');
    if (o.bad) {
      d.c.beginPath();
      d.c.arc(0, -12, 18, PI * 1.04, PI * 1.96);
      d.c.closePath();
      d.c.fillStyle = '#22262b';
      d.c.fill();
      d.c.lineWidth = 3;
      d.c.strokeStyle = INK;
      d.c.stroke();
      d.box(-18, -15, 36, 10, 4, INK, 0);
      d.dot(-7, -10, 2.800, '#fff', 0);
      d.dot(7, -10, 2.800, '#fff', 0);
    } else {
      d.shape([-19, -15, -16, -27, 0, -32, 16, -27, 19, -15, 30, -15, 30, -11, -19, -11], o.hat || '#e5483a');
      d.dot(-6, -7, 2.200, INK, 0);
      d.dot(6, -7, 2.200, INK, 0);
      d.arc(0, -3, 7, 0.3, PI - 0.3, INK, 2.5);
    }
  }, o.s || 1);

const GAMES = {
  // ---------- hockey: beat the goalie ----------
  shoot: {
    how: 'Click to shoot. The goalie follows your aim: aim one way, then shoot the other way. Corners count double.',
    howt: 'Drag to aim, let go to shoot. The goalie follows your aim: aim one way, then shoot the other way. Corners count double.',
    time: 30,
    stars: [7, 15, 24],
    init(g) {
      Object.assign(g, { gx: 180, gd: 1, puck: null, rest: 0, hand: 0, px: 180, py: 230, T4: [1, 1, 1, 1], msg: 0 });
    },
    aim(g) {
      const A = 2 + g.lv * 7;
      return [g.px + sin(g.T * 2.7) * A + sin(g.T * 6.1) * 2, g.py - (g.touch ? 58 : 0) + cos(g.T * 3.3) * A];
    },
    step(g, dt) {
      const p = g.puck;
      if (p) {
        p.t += dt;
        if (p.t > 0.1) {
          const v = (110 + g.lv * 160 + g.T * 1.5) * dt,
            to = lim(p.x, 96, 264);
          g.gx += lim(to - g.gx, -v, v);
          g.hand = min(1, g.hand + dt * 6);
        }
        if (p.t >= 0.36) this.land(g, p);
      } else {
        const v = 62 + g.T * 2 + g.lv * 130,
          to = lim(g.px, 104, 256);
        if (abs(to - g.gx) > 5) g.gx += (g.gd = to > g.gx ? 1 : -1) * dt * v;
        g.hand = max(0, g.hand - dt * 4);
      }
      g.rest -= dt;
    },
    land(g, p) {
      const { x, y } = p,
        side = x > g.gx ? 1 : -1,
        C = [
          [95, 148],
          [265, 148],
          [95, 226],
          [265, 226],
        ];
      g.puck = null;
      g.rest = 0.3;
      if (x < 64 || x > 296 || y < 112 || y > 262) return g.say(lim(x, 60, 300), max(90, y), 'Wide', '#ffb09a');
      if (x < 70 || x > 290 || y < 118) return (g.snd('ping'), g.say(x, y, 'Off the post!', '#ffd9a0'), g.shake(4));
      if ((abs(x - g.gx) < 31 && y > 158) || hyp(x - (g.gx + side * 43), y - 182) < 21) return (g.snd('no'), g.say(x, y - 10, 'Saved', '#ffb09a'), g.miss());
      const i = C.findIndex((q, n) => g.T4[n] && hyp(q[0] - x, q[1] - y) < 23);
      if (i >= 0) {
        g.T4[i] = 0;
        if (!g.T4.some(Boolean)) g.T4 = [1, 1, 1, 1];
      }
      g.add(i < 0 ? 1 : 2, x, y, i < 0 ? 'Goal' : i < 2 ? 'Top shelf' : 'Corner');
      g.burst(x, y, i < 0 ? '#fff' : '#ffd23f', 14);
      g.snd(i < 0 ? 'coin' : 'star');
      g.lamp = 0.5;
    },
    up(g) {
      if (g.puck || g.rest > 0) return;
      const [x, y] = this.aim(g);
      g.puck = { x, y, t: 0 };
      g.snd('tap');
    },
    back(d) {
      d.sky('#1b2a44', '#31507a', 0, 120);
      for (let i = 0; i < 60; i++) d.dot(((i * 67) % 372) - 4, 52 + ((i * 29) % 52), 9, ['#c2573c', '#3c6ea8', '#d8b04a', '#6b7c8c', '#e9e0cd'][i % 5], 2);
      d.box(-10, 104, 380, 26, 0, '#f3f5f7');
      d.box(-10, 122, 380, 9, 0, '#f2c230', 0);
      d.sky('#dff0fb', '#a9cbe4', 131);
      d.box(-10, 250, 380, 6, 0, '#d8402f', 0);
      d.c.beginPath();
      d.c.ellipse(180, 256, 150, 46, 0, 0, PI);
      d.c.fillStyle = '#7cc0ec88';
      d.c.fill();
      d.c.lineWidth = 4;
      d.c.strokeStyle = '#d8402f';
      d.c.stroke();
      for (const [a, b, e, f] of [
        [30, 330, 90, 350],
        [250, 410, 330, 396],
        [60, 440, 150, 424],
        [210, 320, 300, 334],
      ])
        d.line([a, b, e, f], '#ffffffaa', 3);
      d.clear(0.5, () => {
        for (let i = 0; i <= 11; i++) d.line([73 + i * 19.500, 121, 84 + i * 17.500, 250], '#fff', 1.5);
        for (let i = 0; i <= 7; i++) d.line([73, 121 + i * 18, 287, 121 + i * 18], '#fff', 1.5);
      });
      d.line([70, 252, 70, 118, 290, 118, 290, 252], INK, 14);
      d.line([70, 252, 70, 118, 290, 118, 290, 252], '#e5392a', 8);
    },
    draw(g, d) {
      if (g.lamp > 0) ((g.lamp -= g.dt), d.clear(0.5, () => d.dot(180, 92, 34, '#ff3a2a', 0)));
      d.box(168, 82, 24, 24, 8, g.lamp > 0 ? '#ff5a46' : '#7a2018');
      [
        [95, 148],
        [265, 148],
        [95, 226],
        [265, 226],
      ].forEach(([x, y], i) => g.T4[i] && (d.dot(x, y, 19, '#ffd23f'), d.dot(x, y, 11, '#e5392a', 0), d.dot(x, y, 4, '#fff', 0)));
      const s = g.puck ? (g.puck.x > g.gx ? 1 : -1) : g.gd;
      d.at(g.gx, 250, g.hand * s * 0.16, () => {
        d.box(-31, -44, 25, 45, 6, '#f6f1e4');
        d.box(6, -44, 25, 45, 6, '#f6f1e4');
        d.line([-18, -36, -18, -6], '#2f6fa8', 4);
        d.line([18, -36, 18, -6], '#2f6fa8', 4);
        d.box(-28, -82, 56, 44, 13, '#2f6fa8');
        d.box(-28, -58, 56, 9, 0, '#f2a23a', 0);
        d.dot(-36, -62 - g.hand * (s < 0 ? 12 : 0), 12, '#8a5a34');
        d.dot(36, -62 - g.hand * (s > 0 ? 12 : 0), 12, '#8a5a34');
        d.line([46, -52, 54, 0, 30, 2], INK, 9);
        d.line([46, -52, 54, 0, 30, 2], '#d9b47a', 4);
        d.dot(0, -94, 16, '#f6f1e4');
        for (let i = -1; i < 2; i++) d.line([i * 6, -100, i * 6, -84], INK, 2);
        d.line([-12, -92, 12, -92], INK, 2);
      });
      const [x, y] = this.aim(g);
      if (g.puck) {
        const t = g.puck.t / 0.36,
          a = mix(180, g.puck.x, t),
          b = mix(428, g.puck.y, t) - sin(t * PI) * 18,
          r = mix(17, 8, t);
        d.egg(a, b, r, r * 0.6, '#22262b', 3);
      } else {
        d.egg(180, 428, 17, 10, '#22262b', 3);
        d.line([250, 470, 196, 432], INK, 13);
        d.line([250, 470, 196, 432], '#d9b47a', 7);
        cross(d, x, y, 13);
      }
    },
  },

  // ---------- clay pigeons ----------
  skeet: {
    how: 'Click every clay before it drops. Three in a row pays extra.',
    howt: 'Tap every clay before it drops. Three in a row pays extra.',
    stars: [6, 12, 19],
    init(g) {
      Object.assign(g, { L: [], wave: 0, wait: 0.7, row: 0, N: [1, 2, 2, 3, 2, 3, 4], rest: 0, bang: 0 });
    },
    step(g, dt) {
      g.rest -= dt;
      g.bang -= dt;
      if (!g.L.length && (g.wait -= dt) < 0) {
        if (g.wave >= g.N.length) return g.end();
        const n = g.N[g.wave++];
        for (let i = 0; i < n; i++) {
          const s = Math.random() < 0.5 ? 1 : -1;
          g.L.push({ x: s > 0 ? -16 : W + 16, y: any(300, 360), vx: s * any(88, 138) * (1 + g.lv * 0.55), vy: -any(260, 345), w: i * any(0.18, 0.5), a: 0 });
        }
        g.wait = 0.65;
        g.snd('open');
      }
      for (const q of g.L) {
        if ((q.w -= dt) > 0) continue;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vy += 235 * dt;
        q.a += dt * 9;
        if (q.y > 390 || q.x < -40 || q.x > W + 40) ((q.out = 1), (g.row = 0), g.miss(), g.say(lim(q.x, 40, 320), 372, 'Missed', '#ffb09a'));
      }
      g.L = g.L.filter((q) => !q.out);
    },
    press(g, x, y) {
      if (g.rest > 0) return;
      g.rest = 0.17;
      g.bang = 0.09;
      g.bx = x;
      g.by = y;
      g.snd('shotgun');
      const R = (g.touch ? 46 : 40) - g.lv * 14;
      let n = 0;
      for (const q of g.L)
        if (q.w <= 0 && hyp(q.x - x, q.y - y) < R) {
          q.out = 1;
          n++;
          g.burst(q.x, q.y, '#ff8a3a', 12);
          g.burst(q.x, q.y, '#2b2f35', 7);
          g.row++;
          g.add(g.row % 3 ? 1 : 2, q.x, q.y, n > 1 ? 'Double!' : g.row % 3 ? '' : `${g.row} in a row`);
        }
      if (!n) g.row = 0;
      g.L = g.L.filter((q) => !q.out);
    },
    back(d) {
      d.sky('#2c3a6b', '#f29a54', 0, 385);
      d.dot(262, 318, 40, '#ffd98a', 0);
      for (const [x, y, s] of [
        [60, 110, 1],
        [250, 150, 1.3],
        [150, 210, 0.8],
      ])
        d.clear(0.35, () => (d.egg(x, y, 46 * s, 9 * s, '#ffd9b0', 0), d.egg(x + 22 * s, y - 7 * s, 26 * s, 8 * s, '#ffe7c8', 0)));
      d.shape([0, 385, 0, 352, 90, 344, 190, 356, 280, 346, 360, 354, 360, 385], '#4a3a4c', 0);
      d.box(44, 282, 34, 74, 0, '#33283c', 0); // a grain elevator
      d.shape([40, 284, 61, 262, 82, 284], '#33283c', 0);
      d.box(78, 312, 24, 44, 0, '#33283c', 0);
      d.line([150, 356, 162, 318, 174, 356], '#33283c', 5); // and a pumpjack
      d.line([138, 326, 188, 308], '#33283c', 7);
      d.line([188, 306, 194, 326], '#33283c', 9);
      d.sky('#8a8a3c', '#4e5a26', 378);
      for (let i = 0; i < 46; i++) d.line([i * 8, 400 + ((i * 37) % 60), i * 8 + ((i % 3) - 1) * 4, 384 + ((i * 37) % 60)], i % 2 ? '#b5a84a' : '#6f7a30', 3);
      for (const s of [0, 1]) (d.box(s ? 322 : 2, 366, 36, 26, 5, '#4f7a3a'), d.box(s ? 318 : 26, 360, 16, 10, 3, '#8b949d'));
    },
    draw(g, d) {
      for (const q of g.L) if (q.w <= 0) d.at(q.x, q.y, sin(q.a) * 0.35, () => (d.egg(0, 3, 19, 9, '#c2410c'), d.egg(0, -1, 19, 8, '#ff8a3a'), d.egg(0, -3, 9, 3.500, '#ffd9a0', 0)));
      if (g.bang > 0) (d.dot(g.bx, g.by, 24, '#fff6c8aa', 0), d.dot(g.bx, g.by, 9, '#fff', 0));
      const x = g.px,
        a = lim((x - 180) / 260, -0.7, 0.7);
      d.at(180, 486, a, () => {
        d.line([0, 0, 0, -66 + (g.bang > 0 ? 10 : 0)], INK, 22);
        d.line([-4, 0, -4, -66 + (g.bang > 0 ? 10 : 0)], '#59626c', 7);
        d.line([5, 0, 5, -66 + (g.bang > 0 ? 10 : 0)], '#7d8893', 7);
      });
      if (!g.touch) cross(d, g.px, g.py, 15, '#fff');
      for (let i = 0; i < g.N.length; i++) d.dot(18 + i * 15, 455, 5, i < g.wave ? '#ffd23f' : '#0006', 2);
    },
  },

  // ---------- the getaway: steer, grab the cash, hit nothing ----------
  drive: {
    how: 'Steer with the mouse or the arrow keys. Grab the cash, hit nothing.',
    howt: 'Steer with your finger. Grab the cash, hit nothing.',
    time: 30,
    hearts: 3,
    stars: [14, 30, 50],
    init(g) {
      Object.assign(g, { x: 180, L: [], C: [], next: 0.3, far: 0, safe: 0, lane: 1, px: 180, tilt: 0, rows: 5, slow: 0.4 });
    },
    step(g, dt) {
      const v = (g.v = (190 + g.T * 6) * (1 + g.lv * 0.45)),
        to = lim(g.px, 74, 286),
        m = 460 * dt,
        d = lim(to - g.x, -m, m);
      g.x += d;
      g.tilt = mix(g.tilt, lim(d / dt / 460, -1, 1), min(1, dt * 12));
      g.far += v * dt;
      g.safe -= dt;
      if ((g.next -= (v * dt) / 250) < 0) {
        // the next bit of road. Five or six rows of traffic that moves along, then road works that stand still: everything in one stretch moves as one,
        // so there is always a way through, and the money shows it
        const X = [82, 147, 213, 278],
          free = lim(g.lane + pick([-1, 0, 1]), 0, 3),
          N = [0, 1, 2, 3].filter((i) => i !== free),
          n = Math.random() < 0.3 + g.T * 0.012 ? 2 : 1,
          s = g.slow;
        g.next = (1.06 - min(0.26, g.T * 0.009)) / (1 - s);
        g.lane = free;
        for (let i = 0; i < n; i++) {
          const k = s ? pick(['car', 'car', 'truck']) : pick(['cone', 'hole', 'cone']),
            a = N.splice((Math.random() * N.length) | 0, 1)[0];
          g.L.push({ k, x: X[a], y: -70, h: { car: 29, truck: 46, cone: 11, hole: 11 }[k], w: { car: 19, truck: 22, cone: 12, hole: 20 }[k], v: s, c: pick(['#3f9ad6', '#e9e0cd', '#4fa35a', '#9a4d86', '#d99a2b']) });
        }
        for (let i = 0; i < 3; i++) g.C.push({ x: X[free], y: -34 - i * 36, v: s });
        if (--g.rows <= 0) {
          // a gap with money in it, and now and then a moose
          g.rows = s ? 4 : 6;
          g.slow = s ? 0 : 0.4;
          g.next = s ? 2.6 : 1.3;
          const d = pick([-1, 1]);
          for (let i = 0; i < 6; i++) g.C.push({ x: 180 + d * (i - 2.5) * 34, y: -150 - i * 42, v: s });
          if (Math.random() < 0.5) {
            g.L.push({ k: 'moose', x: -30, y: -190, h: 15, w: 23, v: s, s: any(60, 95) });
            g.say(180, 130, 'Moose!', '#ffd23f', 30);
          }
        }
      }
      for (const q of g.L) {
        q.y += v * (1 - q.v) * dt;
        if (q.s) q.x += q.s * dt;
        if (g.safe < 0 && abs(q.x - g.x) < q.w + 15 && abs(q.y - 392) < q.h + 26) {
          g.safe = 1.3;
          g.hurt(g.x, 360);
          g.burst(g.x, 366, q.k === 'hole' ? '#6b5f4c' : '#ffb21a', 16);
        }
      }
      for (const q of g.C) {
        q.y += v * (1 - q.v) * dt;
        if (abs(q.x - g.x) < 32 && abs(q.y - 392) < 36) ((q.out = 1), g.add(1, q.x, 356, ''), g.snd('coin'));
      }
      g.L = g.L.filter((q) => q.y < 540 && q.x < 420);
      g.C = g.C.filter((q) => !q.out && q.y < 500);
    },
    keys: 420, // the arrow keys move the finger this fast
    back(d) {
      d.sky('#7fa04a', '#7fa04a');
      d.box(42, -10, 276, 500, 0, '#4b5158', 0);
    },
    draw(g, d) {
      const o = g.far;
      for (let i = 0; i < 9; i++) {
        const y = ((i * 74 + o) % 666) - 90;
        d.dot(14 + ((i * 7) % 12), y, 13, '#4f7a2e');
        d.dot(342 + ((i * 5) % 9), y + 30, 13, '#5c8a34');
      }
      for (const x of [46, 314]) d.line([x, -5, x, H + 5], '#f3f5f7', 5);
      for (const x of [115, 180, 245]) for (let y = (o % 62) - 62; y < H; y += 62) d.line([x, y, x, y + 28], x === 180 ? '#f2c230' : '#d8dde2', 5);
      for (const q of g.C) cash(d, q.x, q.y, 0.95, sin(g.T * 5 + q.y * 0.02) * 0.16);
      for (const q of g.L) {
        if (q.k === 'hole') (d.egg(q.x, q.y, 24, 12, '#24282d', 3), d.egg(q.x, q.y + 2, 15, 6, '#101214', 0));
        else if (q.k === 'cone') (d.box(q.x - 13, q.y + 6, 26, 7, 2, '#e5602a'), d.shape([q.x - 9, q.y + 7, q.x, q.y - 18, q.x + 9, q.y + 7], '#ff7a34'), d.line([q.x - 5, q.y - 3, q.x + 5, q.y - 3], '#fff', 4));
        else if (q.k === 'moose')
          d.at(q.x, q.y, 0, () => {
            d.egg(0, 0, 26, 14, '#6b4a30');
            d.dot(27, -8, 9, '#7d5738');
            d.line([24, -16, 14, -30, 30, -26, 40, -32, 34, -16], '#d9b47a', 5);
            for (const x of [-16, -6, 8, 16]) d.line([x, 10, x + sin(g.T * 14 + x) * 5, 24], INK, 5);
          });
        else if (q.k === 'truck') (d.box(q.x - 23, q.y - 48, 46, 72, 5, '#e9e0cd'), d.line([q.x - 14, q.y - 38, q.x - 14, q.y + 14], '#0003', 3), d.line([q.x + 14, q.y - 38, q.x + 14, q.y + 14], '#0003', 3), d.box(q.x - 20, q.y + 24, 40, 24, 6, q.c), d.box(q.x - 15, q.y + 36, 30, 7, 3, '#a9d2ec', 2));
        else (d.box(q.x - 20, q.y - 31, 40, 62, 11, q.c), d.box(q.x - 15, q.y - 14, 30, 27, 6, '#2b3a48', 2), d.box(q.x - 13, q.y - 8, 26, 14, 4, q.c, 0), d.box(q.x - 17, q.y - 32, 9, 5, 2, '#ff5a46', 0), d.box(q.x + 8, q.y - 32, 9, 5, 2, '#ff5a46', 0));
      }
      if (g.safe < 0 || (g.T * 12) % 2 < 1.2)
        d.at(g.x, 392, g.tilt * 0.22, () => {
          for (const [a, b] of [
            [-22, -17],
            [22, -17],
            [-22, 19],
            [22, 19],
          ])
            d.box(a - 5, b - 9, 10, 18, 3, '#17110b', 0);
          d.box(-20, -35, 40, 70, 9, '#f2a23a'); // your pickup
          d.box(-15, -12, 30, 17, 5, '#a9d2ec', 2.5);
          d.box(-15, 9, 30, 22, 3, '#6b4a30', 2.5);
          cash(d, -4, 19, 0.5, 0.3);
          cash(d, 5, 22, 0.5, -0.4);
          d.box(-16, -36, 9, 5, 2, '#fff6c8', 0);
          d.box(7, -36, 9, 5, 2, '#fff6c8', 0);
        });
    },
  },

  // ---------- shuffleboard on the bar ----------
  curl: {
    how: 'Pull the mug back and let go. Stop it on the rings. Knocking the others in counts too.',
    stars: [3, 6, 9],
    init(g) {
      const s = pick([-1, 1]);
      Object.assign(g, { n: 0, now: null, pull: null, wait: 0, M: [0, 1].map((i) => ({ x: 180 + (i ? -s : s) * any(34, 76), y: any(246, 300), vx: 0, vy: 0 })) }); // two are on the table already
      this.next(g);
    },
    next(g) {
      g.now = { x: 180, y: 396, vx: 0, vy: 0, me: 1 };
      g.pull = null;
    },
    worth: (q) => {
      const r = hyp(q.x - 180, q.y - 158);
      return r < 24 ? 4 : r < 48 ? 2 : r < 74 ? 1 : 0;
    },
    step(g, dt) {
      const A = g.now ? [...g.M, g.now] : g.M;
      let on = 0;
      for (let k = 0; k < 3; k++) {
        const t = dt / 3;
        for (const q of A) {
          const v = hyp(q.vx, q.vy);
          if (v < 3) {
            q.vx = q.vy = 0;
            continue;
          }
          on = 1;
          const f = max(0, v - (255 - g.lv * 60) * t) / v;
          q.vx *= f;
          q.vy *= f;
          q.x += q.vx * t;
          q.y += q.vy * t;
        }
        for (let i = 0; i < A.length; i++)
          for (let j = i + 1; j < A.length; j++) {
            const a = A[i],
              b = A[j],
              dx = b.x - a.x,
              dy = b.y - a.y,
              r = hyp(dx, dy) || 1;
            if (r > 34) continue;
            const nx = dx / r,
              ny = dy / r,
              v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny,
              o = (34 - r) / 2;
            a.x -= nx * o;
            a.y -= ny * o;
            b.x += nx * o;
            b.y += ny * o;
            if (v > 0) {
              a.vx -= v * nx * 0.94;
              a.vy -= v * ny * 0.94;
              b.vx += v * nx * 0.94;
              b.vy += v * ny * 0.94;
              if (v > 30) (g.snd('ping'), g.burst((a.x + b.x) / 2, (a.y + b.y) / 2, '#fff6c8', 5));
            }
          }
      }
      for (const q of A)
        if (!q.off && (q.x < 62 || q.x > 298 || q.y < 62)) {
          q.off = 1;
          g.snd('fallglass');
          g.burst(q.x, q.y, '#ffd35a', 14);
          g.say(lim(q.x, 50, 310), q.y + 14, 'Smash!', '#ffb09a');
          g.shake(5);
        }
      g.M = g.M.filter((q) => !q.off);
      const s = g.M.reduce((a, q) => a + this.worth(q), 0) + (g.now && g.n && g.gone && !g.now.off ? this.worth(g.now) : 0);
      if (!on && g.gone) {
        // it lies still
        const q = g.now;
        g.gone = 0;
        if (!q.off) {
          g.M.push(q);
          const v = this.worth(q);
          g.say(q.x, q.y - 22, v ? `+${v}` : 'Short', v ? '#ffd23f' : '#ffb09a');
          v && g.snd(v > 2 ? 'star' : 'coin');
        }
        g.now = null;
        g.score = g.M.reduce((a, m) => a + this.worth(m), 0);
        if (g.n >= 5) return (g.wait = 0.9);
        this.next(g);
      } else g.score = s;
      if (g.wait > 0 && (g.wait -= dt) <= 0) g.end();
    },
    press(g, x, y) {
      if (g.now && !g.gone) g.pull = [x, y];
    },
    up(g) {
      if (!g.pull || !g.now || g.gone) return;
      const [a, b] = this.force(g);
      g.pull = null;
      if (hyp(a, b) < 14) return;
      g.now.vx = a * 5.4;
      g.now.vy = b * 5.4;
      g.n++;
      g.gone = 1;
      g.snd('shove');
    },
    force(g) {
      const a = (g.pull[0] - g.px) * 1.5,
        b = min(0, (g.pull[1] - g.py) * 1.5);
      const r = hyp(a, b),
        m = min(1, 118 / (r || 1));
      return [a * m, b * m];
    },
    back(d) {
      d.sky('#3a2418', '#25160e');
      d.box(54, 30, 252, 470, 8, '#b5723a');
      for (let i = 0; i < 6; i++) d.line([62 + i * 46, 40, 62 + i * 46, 470], '#8f5628', 2);
      for (let i = 0; i < 20; i++) d.line([64 + ((i * 53) % 230), 60 + ((i * 97) % 400), 64 + ((i * 53) % 230), 90 + ((i * 97) % 400)], '#a3652f', 3);
      for (const [r, f] of [
        [74, '#3c6ea8'],
        [48, '#f3ead6'],
        [24, '#d8402f'],
      ])
        d.dot(180, 158, r, f);
      d.dot(180, 158, 6, '#f3ead6', 0);
      d.text('1', 180, 222, 17, '#fff', 'center', 3);
      d.text('2', 180, 196, 17, '#33281b', 'center', 0);
      d.line([66, 330, 294, 330], '#f3ead6', 4);
      for (const x of [26, 334]) for (let i = 0; i < 4; i++) (d.dot(x, 110 + i * 104, 20, '#8a2f26'), d.dot(x, 106 + i * 104, 14, '#b84435', 0));
    },
    mug(d, x, y, a) {
      d.box(x + 10, y - 7, 15, 14, 6, '#c9dbe6');
      d.dot(x, y, 17, '#c9dbe6');
      d.dot(x, y, 12.500, '#f2a72e', 2);
      d.egg(x - 3, y - 3, 8, 6, '#fff8e6', 0, a);
      d.dot(x + 5, y + 4, 3, '#fff8e6', 0);
    },
    draw(g, d) {
      for (const q of g.M) this.mug(d, q.x, q.y, 1);
      const q = g.now;
      if (q && !q.off) {
        if (g.pull) {
          const [a, b] = this.force(g),
            r = hyp(a, b) / 118;
          if (g.lv < 0.35) {
            // where it stops when nothing is in the way, for the first few levels
            const e = (hyp(a, b) * 5.4 * 5.4) / (2 * (255 - g.lv * 60)),
              x = q.x + a * e,
              y = q.y + b * e;
            if (y > 40) d.clear(0.55, () => (d.dot(x, y, 17, '#fff6c8', 3), d.dot(x, y, 5, '#ffb21a', 2)));
          }
          for (let i = 1; i < 8; i++) d.dot(q.x + a * i * 0.34, q.y + b * i * 0.34, 6 - i * 0.45, r > 0.8 ? '#ff7a5a' : '#fff6c8', 2);
          d.box(312, 410 - 190, 16, 194, 8, '#0008', 2);
          d.box(314, 412 - 190 * r, 12, 190 * r, 6, r > 0.8 ? '#ff5a46' : r > 0.35 ? '#ffd23f' : '#7ddc63', 0);
          this.mug(d, q.x - a * 0.12, q.y - b * 0.12, 1);
        } else this.mug(d, q.x, q.y, 1);
      }
      for (let i = g.n + (g.gone || !g.now ? 0 : 1); i < 5; i++) this.mug(d, 24, 452 - (i - g.n) * 8, 1);
      if (!g.pull && !g.gone && g.now && g.T < 4) d.at(180, 442 + sin(g.T * 5) * 5, 0, () => d.shape([-12, -8, 12, -8, 0, 9], '#ffd23f'));
    },
  },

  // ---------- the order: catch what is on the ticket ----------
  burger: {
    how: 'Move the plate. Catch what the ticket says, from the bottom up.',
    time: 40,
    hearts: 3,
    stars: [5, 12, 19],
    keys: 380,
    init(g) {
      Object.assign(g, { x: 180, px: 180, L: [], next: 0.2, dry: 0, done: 0 });
      this.order(g);
    },
    order(g) {
      const A = ['meat', 'cheese', 'salad', 'tomato', 'onion', 'bacon'],
        n = 4 + min(3, g.done);
      g.O = ['bun'];
      while (g.O.length < n) {
        const k = pick(A);
        if (k !== g.O[g.O.length - 1]) g.O.push(k);
      }
      g.O.push('top');
      g.S = [];
    },
    step(g, dt) {
      const m = 620 * dt;
      g.x += lim(lim(g.px, 100, 330) - g.x, -m, m);
      if ((g.next -= dt) < 0) {
        g.next = max(0.42, 0.78 - g.T * 0.008 - g.lv * 0.12);
        const need = g.O[g.S.length],
          has = g.L.some((q) => q.k === need && q.y < 250),
          k = !has && (g.dry++ > 0 || Math.random() < 0.55) ? need : pick(['meat', 'cheese', 'salad', 'tomato', 'onion', 'bacon', 'boot', 'bun', 'top'].filter((q) => q !== need));
        if (k === need) g.dry = 0;
        let x = any(108, 322);
        const last = g.L[g.L.length - 1];
        if (last && abs(last.x - x) < 56) x = last.x > 215 ? x - 90 : x + 90;
        g.L.push({ k, x: lim(x, 106, 324), y: 30, a: any(-0.3, 0.3) });
      }
      const top = 430 - g.S.length * 13,
        v = (105 + g.T * 2.6) * (1 + g.lv * 0.5),
        wide = 50 - g.lv * 9;
      for (const q of g.L) {
        const was = q.y;
        q.y += v * dt;
        if (was < top && q.y >= top && abs(q.x - g.x) < (q.k === g.O[g.S.length] ? wide : 38)) {
          q.out = 1;
          if (q.k === g.O[g.S.length]) {
            g.S.push({ k: q.k, o: (q.x - g.x) * 0.35 });
            g.add(1, q.x, top - 12, '');
            g.snd('tap');
            if (g.S.length === g.O.length) {
              g.add(2, g.x, top - 40, 'Order up!');
              g.burst(g.x, top, '#ffd23f', 18);
              g.snd('buy');
              g.done++;
              this.order(g);
            }
          } else (g.hurt(q.x, top - 10), g.say(q.x, top - 24, q.k === 'boot' ? 'A boot?' : 'Wrong', '#ffb09a'));
        }
      }
      g.L = g.L.filter((q) => !q.out && q.y < 490);
    },
    bit(d, k, x, y, a = 0, s = 1) {
      d.at(x, y, a, () => {
        if (k === 'bun') d.box(-31, -7, 62, 15, 7, '#d98f45');
        if (k === 'top') (d.c.beginPath(), d.c.arc(0, 8, 32, PI, 0), d.c.closePath(), (d.c.fillStyle = '#e09a4c'), d.c.fill(), (d.c.lineWidth = 3), (d.c.strokeStyle = INK), d.c.stroke(), [[-14, -6], [2, -13], [15, -5], [-3, -1]].forEach(([e, f]) => d.egg(e, f, 3, 1.800, '#fff3d6', 0)));
        if (k === 'meat') (d.box(-32, -7, 64, 14, 7, '#7a4526'), d.line([-20, -1, -12, -1], '#5a3018', 3), d.line([4, 2, 14, 2], '#5a3018', 3));
        if (k === 'cheese') d.shape([-34, -4, 34, -4, 30, 3, 14, 3, 6, 11, -2, 3, -30, 3], '#ffd23f');
        if (k === 'salad') d.shape([-35, 0, -28, -7, -18, -3, -8, -8, 2, -3, 12, -8, 22, -3, 31, -7, 36, 0, 28, 6, 16, 3, 6, 7, -6, 3, -18, 7, -29, 4], '#6cc24a');
        if (k === 'tomato') (d.box(-29, -5, 58, 11, 5, '#e5483a'), d.line([-18, 0, -8, 0], '#ffb09a', 3), d.line([6, 0, 16, 0], '#ffb09a', 3));
        if (k === 'onion') (d.egg(-14, 0, 15, 6, null, 7), d.egg(-14, 0, 15, 6, '#0000', 0), d.arc(-14, 0, 0.1, 0, 1, '#d9b8e8', 1), d.egg(14, 0, 15, 6, null, 7), d.line([-28, 0, -14, -6, 0, 0, -14, 6, -28, 0], '#e7c9f2', 3), d.line([0, 0, 14, -6, 28, 0, 14, 6, 0, 0], '#e7c9f2', 3));
        if (k === 'bacon') (d.line([-32, 2, -20, -4, -8, 3, 4, -4, 16, 3, 32, -3], INK, 13), d.line([-32, 2, -20, -4, -8, 3, 4, -4, 16, 3, 32, -3], '#c9432f', 8), d.line([-32, 2, -20, -4, -8, 3, 4, -4, 16, 3, 32, -3], '#ffc9b0', 2.5));
        if (k === 'boot') d.shape([-12, -20, 8, -20, 8, 0, 24, 4, 26, 14, -14, 14], '#8a5a34');
      }, s);
    },
    back(d) {
      d.sky('#e8d3a8', '#d9b982');
      for (let y = 46; y < 360; y += 34) for (let x = (y / 34) % 2 ? -20 : 0; x < W; x += 48) d.box(x, y, 48, 34, 2, '#f0dfbb', 1);
      d.box(-6, 62, 372, 20, 0, '#8b949d');
      d.box(-6, 398, 372, 90, 0, '#6b4a30');
      d.box(-6, 392, 372, 14, 4, '#a3652f');
    },
    draw(g, d) {
      d.box(8, 92, 74, 46 + g.O.length * 25, 4, '#fffdf4');
      d.text('ORDER', 45, 108, 15, '#33281b', 'center', 0);
      g.O.forEach((k, i) => {
        const y = 124 + g.O.length * 25 - 8 - i * 25,
          now = i === g.S.length;
        if (now) d.box(12, y - 12, 66, 24, 6, '#ffe08a', 2);
        d.clear(i < g.S.length ? 0.25 : 1, () => this.bit(d, k, 45, y, 0, 0.72));
      });
      const B = () => g.L.forEach((q) => this.bit(d, q.k, q.x, q.y, q.a));
      B();
      d.egg(g.x, 440, 46, 9, '#f6f1e4');
      d.egg(g.x, 438, 30, 4, '#dcd3bf', 0);
      g.S.forEach((q, i) => this.bit(d, q.k, g.x + q.o, 430 - i * 13));
    },
  },

  // ---------- the sorting line ----------
  sort: {
    how: 'Left or right? Click the side it belongs to. The signs swap, so keep looking.',
    howt: 'Left or right? Tap the side it belongs to. The signs swap, so keep looking.',
    time: 25,
    hearts: 3,
    stars: [6, 16, 30],
    init(g) {
      const K = { drug: ['red', 'blue'], liquor: ['bottle', 'can'], food: ['burger', 'coffee'] }[g.kind] || ['apple', 'fish'];
      Object.assign(g, { K, Q: [], F: [], left: 0, to: 12, slide: 0, flip: 0 });
      for (let i = 0; i < 6; i++) g.Q.push((Math.random() * 2) | 0);
    },
    step(g, dt) {
      g.slide = max(0, g.slide - dt * 9);
      g.flip = max(0, g.flip - dt * 2);
      for (const q of g.F) ((q.t += dt * 3.6), (q.out = q.t > 1));
      g.F = g.F.filter((q) => !q.out);
    },
    press(g, x) {
      this.go(g, x > W / 2 ? 1 : 0);
    },
    key(g, k) {
      if (k === 'ArrowLeft') this.go(g, 0);
      if (k === 'ArrowRight') this.go(g, 1);
    },
    go(g, side) {
      if (g.slide > 0.6 || g.flip > 0.3 + g.lv * 0.5) return; // a moment to take in that the signs swapped
      const k = g.Q.shift(),
        want = k === g.left ? 0 : 1;
      g.Q.push(Math.random() < 0.5 ? 0 : 1);
      g.slide = 1;
      g.F.push({ k, side, t: 0, ok: side === want });
      const x = side ? 290 : 70;
      if (side !== want) return void g.hurt(x, 340);
      g.add(1, x, 348, '');
      g.snd('tap');
      if (--g.to <= 0) {
        g.to = ((any(8, 13) - g.lv * 5) | 0) + 1;
        g.left = 1 - g.left;
        g.flip = 1;
        g.say(180, 230, 'Swap!', '#ffd23f', 34);
        g.snd('horn');
      }
    },
    thing(d, k, x, y, s = 1, a = 0) {
      d.at(x, y, a, () => {
        if (k === 'red' || k === 'blue') (d.box(-24, -13, 48, 26, 13, '#fffdf4'), d.c.save(), d.c.beginPath(), d.c.rect(-30, -20, 30, 40), d.c.clip(), d.box(-24, -13, 48, 26, 13, k === 'red' ? '#e5483a' : '#3f8ad6'), d.c.restore(), d.line([-14, -6, -6, -6], '#fff9', 4));
        if (k === 'bottle') (d.shape([-6, -34, 6, -34, 7, -14, 14, -2, 14, 30, -14, 30, -14, -2, -7, -14], '#6b4a24'), d.box(-14, 4, 28, 16, 0, '#f3ead6', 2), d.box(-7, -38, 14, 7, 2, '#ffd23f', 2));
        if (k === 'can') (d.box(-16, -25, 32, 52, 6, '#3f8ad6'), d.box(-16, -6, 32, 15, 0, '#fff', 2), d.egg(0, -25, 14, 4, '#dfe6ec', 2));
        if (k === 'apple') (d.egg(-7, 3, 15, 18, '#e5483a'), d.egg(8, 3, 15, 18, '#e5483a'), d.egg(0, 5, 13, 14, '#e5483a', 0), d.line([0, -12, 4, -25], INK, 5), d.egg(13, -20, 9, 5, '#6cc24a', 3, -0.5), d.line([-14, -2, -12, -7], '#fff', 4));
        if (k === 'fish') (d.shape([16, 0, 32, -14, 32, 14], '#6aa9cf'), d.egg(-3, 0, 25, 14, '#7fc0e6'), d.dot(-16, -3, 3, INK, 0), d.arc(-4, 0, 9, -1, 1, INK, 2.5));
        if (k === 'burger') GAMES.burger.bit(d, 'top', 0, -8, 0, 0.85), GAMES.burger.bit(d, 'salad', 0, 5, 0, 0.8), GAMES.burger.bit(d, 'meat', 0, 11, 0, 0.82), GAMES.burger.bit(d, 'bun', 0, 20, 0, 0.85);
        if (k === 'coffee') (d.shape([-16, -18, 16, -18, 12, 27, -12, 27], '#fffdf4'), d.shape([-15, -5, 15, -5, 13, 12, -13, 12], '#b5683a', 2), d.box(-19, -26, 38, 9, 3, '#5a3a26'));
      }, s);
    },
    back(d) {
      d.sky('#5b6b78', '#3b4750');
      for (let i = 0; i < 7; i++) d.line([0, 80 + i * 60, W, 80 + i * 60], '#0002', 3);
      d.box(132, 30, 96, 460, 0, '#2b3036');
      d.box(124, 30, 12, 460, 0, '#8b949d');
      d.box(224, 30, 12, 460, 0, '#8b949d');
    },
    draw(g, d) {
      for (let y = (g.slide * -74) % 24; y < H; y += 24) d.line([142, 46 + y, 218, 46 + y], '#3f464e', 4);
      for (const s of [0, 1]) {
        const x = s ? 297 : 63,
          k = g.K[s ? 1 - g.left : g.left],
          up = g.flip > 0 ? sin(g.flip * PI) * 14 : 0,
          hot = g.F.find((q) => q.side === s && q.t > 0.6);
        d.box(x - 52, 352, 104, 92, 10, hot ? (hot.ok ? '#6cc24a' : '#e5483a') : '#c98a4a');
        d.box(x - 52, 352, 104, 16, 6, '#e0a765');
        d.box(x - 42, 244 - up, 84, 84, 12, g.flip > 0 ? '#ffd23f' : '#fffdf4');
        d.line([x, 330, x, 350], INK, 8);
        this.thing(d, k, x, 288 - up, 1);
        d.at(x, 404, 0, () => d.shape(s ? [-16, -13, 12, 0, -16, 13] : [16, -13, -12, 0, 16, 13], '#fff6df'));
      }
      for (let i = min(4, g.Q.length - 1); i >= 0; i--) this.thing(d, g.K[g.Q[i]], 180, 378 - (i + g.slide) * 74, i ? 0.86 : 1.12);
      for (const q of g.F) this.thing(d, g.K[q.k], mix(180, q.side ? 297 : 63, q.t), mix(378, 380, q.t) - sin(q.t * PI) * 70, 1.1 - q.t * 0.3, (q.side ? 1 : -1) * q.t * 2);
    },
  },

  // ---------- pipes ----------
  pipes: {
    how: 'Click a piece to turn it. Join the two ends before time runs out.',
    howt: 'Tap a piece to turn it. Join the two ends before time runs out.',
    time: 60,
    stars: [1, 3, 5],
    init(g) {
      g.n = 0;
      g.col = { tech: '#58e0ff', gas: '#3a2f28', build: '#4bb3f0' }[g.kind] || '#4bb3f0';
      this.board(g);
    },
    board(g) {
      const [w, h] = [
          [3, 3],
          [3, 4],
          [4, 4],
          [4, 4],
          [4, 5],
          [5, 5],
          [5, 6],
        ][min(6, g.n + Math.round(g.lv * 3))],
        D = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ];
      let P;
      for (let t = 0; t < 400; t++) {
        // a walk from the top left to the bottom right that never crosses itself
        P = [[0, 0, 3]];
        const S = new Set(['0,0']);
        for (;;) {
          const [x, y] = P[P.length - 1];
          if (x === w - 1 && y === h - 1) break;
          const O = D.map(([a, b], i) => [x + a, y + b, i]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !S.has(`${a},${b}`));
          if (!O.length) {
            P = null;
            break;
          }
          const q = pick(O);
          S.add(`${q[0]},${q[1]}`);
          P[P.length - 1][3] = q[2];
          P.push([q[0], q[1], (q[2] + 2) % 4]);
        }
        if (P && P.length > w + h - 1 && P.length < w * h * 0.8 + 2) break;
      }
      P ||= [[0, 0, 3, 1]];
      P[P.length - 1][3] = 1;
      g.w = w;
      g.h = h;
      g.s = min(300 / w, 330 / h);
      g.ox = 180 - (g.s * w) / 2;
      g.oy = 262 - (g.s * h) / 2;
      // a piece: bent or straight, and how often it is turned
      g.B = Array.from({ length: w * h }, () => ({ b: Math.random() < 0.6 ? 1 : 0, r: (Math.random() * 4) | 0, v: 0 }));
      for (const [x, y, a, b] of P) g.B[y * w + x] = { b: (a + b) % 2, r: (Math.random() * 4) | 0, v: 0 };
      this.flow(g);
      if (g.ok) ((g.B[0].r += 1), this.flow(g));
      g.won = 0;
    },
    ends: (q) => (q.b ? [q.r % 4, (q.r + 1) % 4] : [q.r % 4, (q.r + 2) % 4]),
    flow(g) {
      const D = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ],
        on = (g.on = new Set());
      let x = 0,
        y = 0,
        from = 3;
      g.ok = 0;
      for (let n = 0; n < 99; n++) {
        if (x < 0 || y < 0 || x >= g.w || y >= g.h) break;
        const E = this.ends(g.B[y * g.w + x]);
        if (!E.includes(from) || on.has(y * g.w + x)) break;
        on.add(y * g.w + x);
        const o = E[0] === from ? E[1] : E[0];
        if (x === g.w - 1 && y === g.h - 1 && o === 1) return (g.ok = 1);
        x += D[o][0];
        y += D[o][1];
        from = (o + 2) % 4;
      }
    },
    step(g, dt) {
      for (const q of g.B) q.v = max(0, q.v - dt * 8);
      if (g.won && (g.won -= dt) <= 0) this.board(g);
    },
    press(g, x, y) {
      if (g.won) return;
      const i = Math.floor((x - g.ox) / g.s),
        j = Math.floor((y - g.oy) / g.s);
      if (i < 0 || j < 0 || i >= g.w || j >= g.h) return;
      const q = g.B[j * g.w + i],
        n = g.on.size;
      q.r++;
      q.v = 1;
      this.flow(g);
      g.snd(g.on.size > n ? 'coin' : 'tap');
      if (g.ok) {
        g.n++;
        g.won = 0.75;
        g.add(1, 180, 262, 'Connected!');
        g.snd('star');
        g.burst(330, g.oy + g.s * (g.h - 0.5), '#ffd23f', 18);
      }
    },
    back(d) {
      d.sky('#40515c', '#2c3841');
      for (let i = 0; i < 9; i++) for (let j = 0; j < 11; j++) d.dot(20 + i * 40, 66 + j * 40, 2.500, '#ffffff18', 0);
    },
    draw(g, d) {
      const s = g.s,
        y0 = g.oy + s / 2,
        y1 = g.oy + s * (g.h - 0.5),
        wide = s * 0.27;
      d.box(-10, y0 - s * 0.24, g.ox + 10, s * 0.48, 4, g.col);
      d.box(g.ox + s * g.w, y1 - s * 0.24, 200, s * 0.48, 4, g.ok ? g.col : '#8b949d');
      d.at(18, y0, 0, () => d.shape([-8, -9, 10, 0, -8, 9], '#fff'));
      d.at(W - 16, y1, 0, () => d.shape([-8, -9, 10, 0, -8, 9], g.ok ? '#fff' : '#cfd6dc'));
      g.B.forEach((q, n) => {
        const x = g.ox + ((n % g.w) + 0.5) * s,
          y = g.oy + (Math.floor(n / g.w) + 0.5) * s,
          on = g.on.has(n);
        d.box(x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4, 8, on ? '#55707f' : '#4a5a65', 2);
        d.at(x, y, ((q.r - q.v) * PI) / 2, () => {
          const path = () => {
            d.c.beginPath();
            if (q.b) d.c.arc(s / 2, -s / 2, s / 2, PI / 2, PI);
            else (d.c.moveTo(0, -s / 2 + 2), d.c.lineTo(0, s / 2 - 2));
          };
          d.c.lineCap = 'butt';
          for (const [c, w] of [
            [INK, wide + 9],
            [on ? '#d7e2ea' : '#aab4bc', wide + 3],
            [on ? g.col : '#77838c', wide * 0.55],
          ]) {
            path();
            d.c.lineWidth = w;
            d.c.strokeStyle = c;
            d.c.stroke();
          }
          d.c.lineCap = 'round';
        });
      });
    },
  },

  // ---------- ride the chart ----------
  chart: {
    how: 'Hold to climb, let go to drop. Grab the coins, stay off the candles.',
    time: 30,
    hearts: 3,
    stars: [10, 22, 36],
    init(g) {
      Object.assign(g, { y: 250, vy: 0, far: 0, C: [], next: 300, safe: 1, a: any(0, 6), b: any(0, 6), tr: [] });
    },
    mid(g, x) {
      const k = min(1, x / 1500);
      return 256 + (sin(x * 0.0061 + g.a) * 62 + sin(x * 0.0133 + g.b) * 38) * k;
    },
    gap: (g, x) => max(64 - g.lv * 22, 112 - g.lv * 18 - x * 0.0105),
    step(g, dt) {
      const v = (132 + g.T * 2.8) * (1 + g.lv * 0.32),
        up = g.down || g.key_;
      g.far += v * dt;
      g.vy = lim(g.vy + (up ? -560 - g.lv * 130 : 500 + g.lv * 120) * dt, -220 - g.lv * 30, 230 + g.lv * 40);
      g.y += g.vy * dt;
      g.safe -= dt;
      const X = g.far + 88,
        m = this.mid(g, X),
        w = this.gap(g, X);
      g.tr.push([g.far, g.y]);
      if (g.tr.length > 60) g.tr.shift();
      if (g.safe < 0 && abs(g.y - m) > w - 12) {
        g.hurt(88, g.y);
        g.safe = 1.3;
        g.y = m;
        g.vy = -40;
      } else if (abs(g.y - m) > w - 12) ((g.y = m + lim(g.y - m, 12 - w, w - 12)), (g.vy *= 0.4));
      while (g.next < g.far + 400) {
        g.C.push({ x: g.next, y: this.mid(g, g.next) + sin(g.next * 0.011) * (this.gap(g, g.next) - 34), n: 0 });
        g.next += 118;
      }
      for (const q of g.C) if (hyp(q.x - X, q.y - g.y) < 29) ((q.out = 1), g.add(1, 88, g.y - 20, ''), g.snd('coin'), g.burst(88, g.y, '#ffd23f', 5));
      g.C = g.C.filter((q) => !q.out && q.x > g.far - 30);
    },
    keyhold: 1, // the space bar and the up arrow count as holding
    back(d) {
      d.sky('#101a2b', '#1c2c44');
      for (let i = 0; i < 10; i++) d.line([0, 60 + i * 44, W, 60 + i * 44], '#ffffff10', 2);
    },
    draw(g, d) {
      const S = 26,
        o = g.far % S;
      for (let i = -1; i < W / S + 1; i++) {
        const x = i * S - o,
          X = g.far + x + S / 2,
          m = this.mid(g, X),
          w = this.gap(g, X),
          j = Math.floor((g.far + x + 2) / S),
          e = ((j * 37) % 11) - 2;
        d.line([x + S / 2, 40, x + S / 2, m - w + 6], '#8a2f26', 3);
        d.box(x + 3, 30, S - 6, m - w - 34 - e, 4, '#e5483a', 2.5);
        d.line([x + S / 2, H, x + S / 2, m + w - 6], '#2b6b38', 3);
        d.box(x + 3, m + w + e, S - 6, 400, 4, '#4fb35a', 2.5);
      }
      for (const q of g.C) coin(d, q.x - g.far, q.y, 13, g.T * 4 + q.x);
      const P = g.tr.flatMap(([x, y]) => [x - g.far + 88, y]);
      if (P.length > 4) (d.line(P, INK, 9), d.line(P, '#f7931a', 5));
      if (g.safe < 0 || (g.T * 12) % 2 < 1.2) d.at(88, g.y, lim(g.vy / 500, -0.5, 0.5), () => (d.shape([-20, -9, -8, 0, -20, 9], g.down || g.key_ ? '#ffd23f' : '#8b949d'), d.dot(0, 0, 17, '#f7931a'), d.text('₿', 0, 1, 23, '#fff', 'center', 0), d.line([-9, -9, -4, -12], '#fff9', 3)));
    },
  },

  // ---------- room service ----------
  tray: {
    how: 'Keep the pile upright. Go to the side it leans to, and back to the middle when it stands straight.',
    time: 30,
    hearts: 3,
    stars: [8, 16, 25],
    keys: 420,
    init(g) {
      Object.assign(g, { x: 180, vx: 0, px: 180, th: 0.05, om: 0, up: 0, rest: 0.6, kick: 5, walk: 0, hit: 0 });
    },
    step(g, dt) {
      if (g.rest > 0) {
        g.rest -= dt;
        g.x += (180 - g.x) * min(1, dt * 5);
        g.vx = 0;
        g.px = g.touch ? 180 : g.px;
        return;
      }
      // how far you stand from the middle is how hard you push it back. Before, only moving helped, so whoever ended up at the side was out of room and lost it: nobody could keep it up for long
      const to = lim(g.px, 62, 298),
        k = 0.9 + g.T * 0.03 + g.lv * 1.7;
      g.x += (to - g.x) * min(1, dt * 14);
      g.om += (k * sin(g.th) - ((g.x - 180) / 118) * (2.5 + g.lv) - g.om * (1.5 - g.lv * 0.5)) * dt;
      g.th += g.om * dt;
      g.walk += dt;
      g.hit -= dt;
      if ((g.kick -= dt) < 0) {
        // somebody opens a door
        g.kick = any(3.2, 5) - g.T * 0.03 - g.lv;
        g.side = pick([-1, 1]);
        g.om += g.side * (0.34 + g.T * 0.012 + g.lv * 0.4);
        g.hit = 0.5;
        g.snd('shut');
      }
      g.up += dt;
      if (g.up >= 1) ((g.up -= 1), g.add(1, g.x, 190, ''));
      if (abs(g.th) > 1) {
        g.snd('fallglass');
        g.burst(g.x + sin(g.th) * 110, 300, '#fff', 20);
        g.hurt(g.x, 260);
        Object.assign(g, { th: pick([-1, 1]) * 0.04, om: 0, rest: 0.9, up: 0, kick: 3 });
      }
    },
    back(d) {
      d.sky('#7a3b32', '#5e2b26');
      for (let x = 0; x < W; x += 40) d.box(x, 46, 20, 330, 0, '#84443a', 0);
      d.box(-6, 340, 372, 14, 0, '#d9b47a');
      d.box(-6, 404, 372, 80, 0, '#8a2f3c');
    },
    draw(g, d) {
      const o = (g.walk * 110) % 220;
      for (let i = -1; i < 3; i++) {
        const x = i * 220 - o + 60;
        d.box(x, 160, 84, 246, 4, '#a3652f');
        d.box(x + 10, 172, 64, 90, 3, '#8f5628', 2);
        d.box(x + 10, 274, 64, 110, 3, '#8f5628', 2);
        d.dot(x + 72, 286, 5, '#ffd23f', 2);
        d.box(x + 26, 186, 32, 20, 3, '#ffd23f', 2);
        d.text(`${((Math.floor(g.walk / 2) + i + 20) % 90) + 100}`, x + 42, 197, 13, '#33281b', 'center', 0);
        d.box(x + 130, 190, 30, 40, 4, '#ffe7a8', 2);
      }
      for (let x = -((g.walk * 110) % 60); x < W; x += 60) d.shape([x + 30, 420, x + 46, 437, x + 30, 454, x + 14, 437], '#c9a04a', 0);
      const s = sin(g.walk * 9) * (g.rest > 0 ? 0 : 1);
      if (g.hit > 0) d.at(g.x - g.side * 92, 250, 0, () => d.shape(g.side > 0 ? [-16, -9, 6, -9, 6, -19, 24, 0, 6, 19, 6, 9, -16, 9] : [16, -9, -6, -9, -6, -19, -24, 0, -6, 19, -6, 9, 16, 9], '#ffd23f'));
      d.line([g.x - 8, 400, g.x - 8 + s * 12, 446], INK, 15);
      d.line([g.x + 8, 400, g.x + 8 - s * 12, 446], INK, 15);
      d.at(g.x, 378, 0, () => {
        d.box(-22, -28, 44, 56, 12, '#c2303a');
        d.line([0, -24, 0, 24], '#ffd23f', 3);
        d.dot(0, -44, 17, '#f0c6a0');
        d.box(-14, -66, 28, 14, 4, '#c2303a');
        d.dot(-6, -44, 2.200, INK, 0);
        d.dot(6, -44, 2.200, INK, 0);
        d.line([20, -16, 27, -54, 6, -76], INK, 13);
        d.line([20, -16, 27, -54, 6, -76], '#c2303a', 7);
      });
      if (g.rest <= 0 || (g.T * 10) % 2 < 1.3)
        d.at(g.x, 300, g.th, () => {
          d.box(-50, -6, 100, 8, 4, '#dfe6ec');
          for (let i = 0; i < 5; i++) (d.egg(0, -12 - i * 11, 33 - i * 2, 6, '#fffdf4'), d.egg(0, -14 - i * 11, 20, 2.500, '#c9dbe6', 0));
          d.c.beginPath();
          d.c.arc(0, -66, 24, PI, 0);
          d.c.closePath();
          d.c.fillStyle = '#c9dbe6';
          d.c.fill();
          d.c.lineWidth = 3;
          d.c.strokeStyle = INK;
          d.c.stroke();
          d.dot(0, -92, 4, '#ffd23f');
          d.line([-13, -74, -7, -82], '#fff', 4);
        });
      const q = lim(g.th, -1, 1);
      d.box(110, 62, 140, 14, 7, '#0008', 2);
      d.box(155, 64, 50, 10, 5, '#6cc24a', 0);
      d.dot(180 + q * 64, 69, 9, abs(q) > 0.6 ? '#ff5a46' : '#ffd23f');
      if (g.lv < 0.25 && abs(q) > 0.22 && q * (g.x - 180) < 40 && g.rest <= 0) {
        // which way to go, for as long as you are learning
        const e = q > 0 ? 1 : -1;
        d.at(180 + e * (128 + sin(g.T * 9) * 6), 330, 0, () => d.shape([-e * 16, -11, e * 4, -11, e * 4, -22, e * 24, 0, e * 4, 22, e * 4, 11, -e * 16, 11], '#ffd23f'));
      }
    },
  },

  // ---------- the crane ----------
  crane: {
    how: 'Click to drop it. Land it square for an extra point.',
    howt: 'Tap to drop it. Land it square for an extra point.',
    hearts: 3,
    stars: [7, 14, 22],
    init(g) {
      Object.assign(g, { S: [{ x: 180, k: 0 }], f: null, cam: 0, row: 0, ph: 0, lean: 0 });
      g.skin = { auto: 'tire', build: 'pallet', liquor: 'case', big: 'box', store: 'crate' }[g.kind] || 'box';
    },
    hang(g) {
      const A = 118,
        a = sin(g.ph);
      return [180 + a * A, 132 + cos(g.ph * 2) * 7, a * 0.16];
    },
    step(g, dt) {
      g.ph += dt * (1.7 + g.S.length * 0.09 + g.lv * 1);
      const top = (g.S.length - 1) * 33;
      g.cam = mix(g.cam, max(0, top - 66), min(1, dt * 5));
      g.lean = sin(g.T * 1.5) * min(7, g.S.length * 0.5);
      const q = g.f;
      if (!q) return;
      q.v += 1150 * dt;
      q.y += q.v * dt;
      if (q.dead) {
        q.x += q.s * 90 * dt;
        q.a += q.s * 5 * dt;
        if (q.y > H + 60) g.f = null;
        return;
      }
      const y = 412 - g.S.length * 33 + g.cam;
      if (q.y < y) return;
      const b = g.S[g.S.length - 1],
        off = q.x - b.x - g.lean;
      if (abs(off) > 47) {
        q.dead = 1;
        q.s = off > 0 ? 1 : -1;
        q.v = -120;
        g.row = 0;
        g.snd('fallwood');
        g.hurt(q.x, y);
        return;
      }
      const ok = abs(off) < 7;
      g.S.push({ x: ok ? b.x : lim(b.x + off, 80, 280) });
      g.f = null;
      g.row = ok ? g.row + 1 : 0;
      g.add(ok ? 2 : 1, q.x, y - 20, ok ? (g.row > 1 ? `Square x${g.row}` : 'Square!') : '');
      g.snd(ok ? 'star' : 'logs');
      g.burst(q.x - 40, y + 16, '#d9c9a0', 6);
      g.burst(q.x + 40, y + 16, '#d9c9a0', 6);
      g.shake(ok ? 2 : 4);
      if (g.S.length > 14) g.end(0.7);
    },
    press(g) {
      if (g.f || g.over) return;
      const [x, y] = this.hang(g);
      g.f = { x, y: y + 24, v: 0, a: 0 };
      g.snd('tap');
    },
    block(d, k, x, y, a = 0) {
      d.at(x, y, a, () => {
        if (k === 'tire') {
          d.box(-46, -16, 92, 32, 15, '#2b3036');
          for (let i = -4; i < 5; i++) d.line([i * 10 - 2, -12, i * 10 + 2, 12], '#4a525b', 3);
        } else if (k === 'pallet') {
          for (let i = 0; i < 3; i++) d.box(-46, -16 + i * 10, 92, 9, 2, i % 2 ? '#d9a860' : '#e6bb76', 2.5);
          d.box(-28, -17, 8, 33, 1, '#4b9be0', 2);
          d.box(20, -17, 8, 33, 1, '#4b9be0', 2);
        } else if (k === 'case') {
          d.box(-46, -16, 92, 32, 4, '#c2303a');
          d.box(-46, -4, 92, 11, 0, '#fff6df', 2);
          for (let i = -3; i < 4; i++) d.dot(i * 13, -16, 4, '#8a5a24', 2);
        } else {
          d.box(-46, -16, 92, 32, 4, k === 'crate' ? '#8fbf5a' : '#d09a5c');
          d.box(-8, -16, 16, 32, 0, k === 'crate' ? '#6fa03f' : '#e9c48a', 2);
          if (k === 'crate') (d.line([-40, 0, -14, 0], '#4f7a2e', 4), d.line([14, 0, 40, 0], '#4f7a2e', 4));
        }
      });
    },
    back(d) {
      d.sky('#7fc0e6', '#d8ecf5');
      for (const [x, y, s] of [
        [70, 130, 1],
        [290, 200, 1.2],
      ])
        (d.egg(x, y, 40 * s, 13 * s, '#fff', 0), d.egg(x + 18 * s, y - 10 * s, 22 * s, 14 * s, '#fff', 0));
    },
    draw(g, d) {
      const c = g.cam;
      for (const [x, w, h, f] of [
        [-10, 74, 130, '#9fb6c4'],
        [70, 50, 90, '#b3c6d1'],
        [250, 60, 150, '#a8bdca'],
        [316, 60, 104, '#9fb6c4'],
      ])
        d.box(x, 420 - h + c * 0.4, w, h + 200, 0, f, 0);
      d.box(-6, 428 + c, 372, 300, 0, '#8a8f86');
      g.S.forEach((q, i) => {
        const y = 412 - i * 33 + c;
        if (y < H + 30) this.block(d, g.skin, q.x + (g.lean * i) / max(1, g.S.length - 1), y);
      });
      if (g.f) this.block(d, g.skin, g.f.x, g.f.y, g.f.a);
      d.box(-6, 50, 372, 15, 0, '#f2a72e');
      for (let x = 0; x < W; x += 30) d.line([x, 63, x + 15, 52], INK, 2.5);
      const [x, y, a] = this.hang(g);
      d.box(164 + (x - 180) * 0.3, 60, 32, 15, 4, '#8b949d');
      d.line([180 + (x - 180) * 0.3, 74, x, y - 14], INK, 4);
      d.dot(x, y - 10, 7, '#ffd23f');
      if (!g.f) (this.block(d, g.skin, x, y + 24, a), d.line([x - 34, y + 9, x, y - 8, x + 34, y + 9], INK, 3));
    },
  },

  // ---------- past the guard ----------
  sneak: {
    how: 'Hold to walk. Let go before the guard looks.',
    time: 36,
    hearts: 3,
    stars: [2, 4, 6],
    init(g) {
      Object.assign(g, { y: 0, st: 'off', t: 1.4, v: 0, n: 0, face: 0 });
    },
    keyhold: 1,
    step(g, dt) {
      const go = g.down || g.key_;
      g.v = go ? min(1, g.v + dt * 14) : max(0, g.v - dt * 14);
      if (g.back > 0) return void ((g.back -= dt), (g.y = max(0, g.y - dt * 2.4)), (g.v = 0));
      if (g.T > 0.3) g.y += (g.v * dt) / 2.1;
      g.t -= dt;
      if (g.st === 'off' && g.t < 0) ((g.st = 'turn'), (g.t = max(0.3, 0.9 - g.n * 0.03 - g.lv * 0.42)), g.snd('tap'));
      else if (g.st === 'turn' && g.t < 0) ((g.st = 'look'), (g.t = any(0.6, 1.3)), (g.grace = 0.1));
      else if (g.st === 'look' && g.t < 0) ((g.st = 'off'), (g.t = any(0.8, 1.9) - min(0.3, g.n * 0.04)));
      g.face = mix(g.face, g.st === 'look' ? 1 : g.st === 'turn' ? 0.45 : 0, min(1, dt * 16));
      if (g.st === 'look' && (g.grace -= dt) < 0 && g.v > 0.45) {
        g.hurt(180, 420 - g.y * 250);
        g.say(180, 120, 'Hey!', '#ff8a70', 30);
        g.snd('alarm');
        g.st = 'off';
        g.t = 1.2;
        g.back = 0.5;
      }
      if (g.y >= 1) {
        g.y = 0;
        g.n++;
        g.back = 0.25;
        g.add(1, 180, 160, 'Got a bag!');
        g.snd('buy');
        g.burst(180, 170, '#58b34a', 16);
      }
    },
    back(d) {
      d.sky('#39424b', '#4b5660');
      d.shape([96, 190, 264, 190, 372, 490, -12, 490], '#8b6a4a', 3);
      for (let i = 0; i < 7; i++) {
        const y = 196 + i * i * 7,
          k = (y - 190) / 300;
        d.line([96 - k * 108, y, 264 + k * 108, y], '#6b4e34', 2);
      }
      d.shape([150, 190, 210, 190, 252, 490, 108, 490], '#a8323c', 2);
      d.box(112, 62, 136, 130, 10, '#8b949d');
      d.dot(180, 128, 52, '#aab4bc');
      d.dot(180, 128, 40, '#77838c');
      for (let i = 0; i < 8; i++) d.dot(180 + cos((i * PI) / 4) * 46, 128 + sin((i * PI) / 4) * 46, 4, '#dfe6ec', 2);
    },
    draw(g, d) {
      const look = g.st === 'look';
      for (let i = 0; i < 4; i++) d.at(180, 128, (i * PI) / 4, () => d.line([-20, 0, 20, 0], INK, 6));
      d.dot(180, 128, 9, '#ffd23f');
      if (look) d.clear(0.35, () => d.shape([236, 150, 262, 150, 380, 480, -20, 480], '#ff5a46', 0));
      d.at(250, 176, 0, () => {
        d.box(-22, -6, 44, 46, 10, '#2f5f96');
        d.dot(0, -22, 18, '#e8b48c');
        if (g.face < 0.3) d.box(-18, -38, 36, 26, 10, '#4a3322', 2);
        d.box(-20, -44, 40, 13, 5, '#22364f');
        if (g.face > 0.3) {
          const o = (1 - g.face) * 12;
          d.box(-22 + o * 0.5, -34, 44 - o, 5, 2, '#22364f');
          d.dot(-6 + o, -22, 3, INK, 0);
          d.dot(7 + o * 0.6, -22, 3, INK, 0);
          d.line([-7 + o, -12, 6 + o, -12], INK, 3);
        }
        if (g.st === 'turn') d.text('?', 26, -50, 30, '#ffd23f');
        if (look) d.text('!', 28, -50, 34, '#ff5a46');
      });
      const y = mix(440, 214, g.y),
        s = mix(1.25, 0.72, g.y),
        w = g.v > 0.1 ? sin(g.T * 16) : 0;
      d.at(180, y, 0, () => {
        d.egg(0, 30, 24, 6, '#0004', 0);
        d.line([-8, 12, -8, 27 + w * 5], INK, 12);
        d.line([8, 12, 8, 27 - w * 5], INK, 12);
        d.box(-19, -22, 38, 38, 12, '#2b2f35');
        d.line([-19, -12, -26, 4 + w * 5], INK, 10);
        d.line([19, -12, 26, 4 - w * 5], INK, 10);
        d.dot(0, -34 + abs(w) * 2, 16, '#22262b');
        d.box(-16, -40 + abs(w) * 2, 32, 7, 3, '#e5483a', 2);
        if (g.n) d.egg(0, -4, 13, 15, '#d9b47a');
      }, s);
      d.box(20, 92, 15, 330, 7, '#0008', 2);
      d.box(22, 94 + 326 * (1 - g.y), 11, 326 * g.y, 5, '#58b34a', 0);
      d.text(look ? 'STOP' : g.st === 'turn' ? 'CAREFUL' : 'GO', 58, 76, 20, look ? '#ff7a62' : g.st === 'turn' ? '#ffd23f' : '#8fe57a');
    },
  },

  // ---------- pop the lock ----------
  lock: {
    how: 'Click when the needle is on the green. It turns around every time.',
    howt: 'Tap when the needle is on the green. It turns around every time.',
    time: 30,
    hearts: 3,
    stars: [7, 15, 27],
    init(g) {
      Object.assign(g, { a: -PI / 2, dir: 1, n: 0, pop: 0, in: 0 });
      this.next(g);
    },
    next(g) {
      g.half = max(0.17, 0.44 - g.n * 0.006 - g.lv * 0.16);
      g.z = g.a + g.dir * any(1.15, 2.7);
      g.in = 0;
    },
    step(g, dt) {
      g.a += g.dir * dt * (1.9 + g.n * 0.07 + g.lv * 1.2);
      g.pop = max(0, g.pop - dt * 5);
      const d = (g.a - g.z) * g.dir;
      if (d > g.half + 0.12) {
        // you let it go past
        g.hurt(180, 250);
        g.dir = -g.dir;
        this.next(g);
      }
    },
    press(g) {
      const d = abs(g.a - g.z);
      if (d < g.half + 0.05) {
        const ok = d < g.half * 0.35;
        g.n++;
        g.pop = 1;
        g.add(ok ? 2 : 1, 180 + cos(g.a) * 108, 258 + sin(g.a) * 108, ok ? 'Dead centre' : '');
        g.snd(ok ? 'star' : 'coin');
        g.burst(180 + cos(g.a) * 108, 258 + sin(g.a) * 108, '#8fe57a', 8);
        g.dir = -g.dir;
        this.next(g);
      } else {
        g.hurt(180, 250);
        g.dir = -g.dir;
        this.next(g);
      }
    },
    back(d) {
      d.sky('#3a434c', '#23292f');
      for (let i = 0; i < 5; i++) for (const x of [22, 338]) d.dot(x, 76 + i * 92, 7, '#77838c');
    },
    draw(g, d) {
      const s = 1 + g.pop * 0.05;
      d.at(180, 258, 0, () => {
        d.arc(0, -96 - g.pop * 12, 56, PI, 0, INK, 30);
        d.arc(0, -96 - g.pop * 12, 56, PI, 0, '#c9d2da', 21);
        d.dot(0, 0, 138, g.kind === 'btc' ? '#f7931a' : '#d9a441', 5);
        d.arc(0, 0, 108, 0, 7, '#2b3036', 42);
        d.arc(0, 0, 108, g.z - g.half, g.z + g.half, '#58d05a', 30);
        d.arc(0, 0, 108, g.z - g.half * 0.35, g.z + g.half * 0.35, '#d8ffd0', 30);
        d.line([cos(g.a) * 84, sin(g.a) * 84, cos(g.a) * 132, sin(g.a) * 132], INK, 15);
        d.line([cos(g.a) * 86, sin(g.a) * 86, cos(g.a) * 130, sin(g.a) * 130], '#ff5a46', 8);
        d.dot(0, 0, 72, '#3a434c');
        d.text(`${g.n}`, 0, 2, 62);
      }, s);
    },
  },

  // ---------- robbery ----------
  range: {
    how: 'Click the masks. Leave the customers alone.',
    howt: 'Tap the masks. Leave the customers alone.',
    time: 22,
    hearts: 3,
    stars: [11, 23, 36],
    init(g) {
      Object.assign(g, { U: [], next: 0.2, row: 0, hole: [] });
    },
    spot: (i) => [70 + (i % 3) * 110, 146 + Math.floor(i / 3) * 112],
    step(g, dt) {
      for (const q of g.U) {
        q.t += dt;
        if (q.hit) q.hit += dt;
        if (!q.hit && q.bad && q.t > q.to) ((q.out = 1), (g.row = 0), g.miss());
        if ((!q.bad && q.t > q.to) || q.hit > 0.28) q.out = 1;
      }
      g.U = g.U.filter((q) => !q.out);
      if ((g.next -= dt) < 0) {
        g.next = max(0.3, 0.66 - g.T * 0.016 - g.lv * 0.06);
        const F = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !g.U.some((q) => q.i === i));
        if (F.length && g.rem > 0.8) g.U.push({ i: pick(F), bad: Math.random() < 0.72, t: 0, to: max(0.78, 1.55 - g.T * 0.02 - g.lv * 0.35), s: pick(['#4fa35a', '#3f9ad6', '#c98a2e']), h: pick(['#e5483a', '#2f5f96', '#f2c230']) });
      }
    },
    press(g, x, y) {
      const q = g.U.find((v) => !v.hit && abs(this.spot(v.i)[0] - x) < 48 && abs(this.spot(v.i)[1] - y) < 50);
      g.snd('ping');
      if (!q) return void (g.row = 0);
      q.hit = 0.001;
      const [a, b] = this.spot(q.i);
      if (q.bad) {
        g.row++;
        g.add(g.row % 5 ? 1 : 3, a, b - 20, g.row % 5 ? '' : `${g.row} in a row`);
        g.burst(a, b - 10, '#ffd23f', 9);
      } else ((g.row = 0), g.hurt(a, b), g.say(a, b - 30, 'A customer!', '#ffb09a'));
    },
    back(d) {
      d.sky('#a8573c', '#8a4230');
      for (let y = 46, r = 0; y < H; y += 15, r++) for (let x = r % 2 ? -18 : 0; x < W; x += 36) d.box(x, y, 36, 15, 0, null, 1);
      d.box(8, 62, 344, 22, 5, '#33281b');
      for (let i = 0; i < 17; i++) d.dot(20 + i * 20, 73, 4, i % 2 ? '#ffd23f' : '#fff6c8', 0);
      for (let i = 0; i < 9; i++) {
        const [x, y] = this.spot(i);
        d.box(x - 47, y - 48, 94, 96, 6, '#e9e0cd');
        d.box(x - 40, y - 41, 80, 82, 3, '#26323c');
      }
    },
    draw(g, d) {
      for (const q of g.U) {
        const [x, y] = this.spot(q.i),
          e = q.hit ? 1 - q.hit / 0.28 : min(1, q.t / 0.12, max(0, (q.to - q.t) / 0.12));
        d.c.save();
        d.c.beginPath();
        d.c.rect(x - 39, y - 40, 78, 80);
        d.c.clip();
        man(d, x, y + 10 + (1 - e) * 74, { bad: q.bad, shirt: q.s, hat: q.h, s: 1.08, a: q.hit ? q.hit * 2 : 0 });
        d.c.restore();
        if (q.hit) d.text(q.bad ? '✕' : '!', x, y - 4, 44, q.bad ? '#ffd23f' : '#ff7a62');
      }
      for (let i = 0; i < 9; i++) {
        const [x, y] = this.spot(i);
        d.box(x - 52, y + 42, 104, 11, 3, '#fff6df');
      }
      if (!g.touch) cross(d, g.px, g.py, 13);
    },
  },

  // ---------- darts ----------
  darts: {
    how: 'Aim and click to throw. Wait until your hand is calm.',
    howt: 'Drag to aim, let go to throw. Wait until your hand is calm.',
    stars: [50, 110, 190],
    init(g) {
      Object.assign(g, { D: [], f: null, px: 180, py: 300, wait: 0 });
    },
    R: [6.5, 15, 74, 84, 120, 130],
    N: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5],
    calm: (g) => 0.5 - 0.5 * cos(g.T * 2.1), // 0 steady, 1 shaking
    aim(g) {
      const A = 2 + this.calm(g) * (13 + g.lv * 15);
      return [g.px + sin(g.T * 3.7) * A * 0.8 + sin(g.T * 9.3) * A * 0.25, g.py - (g.touch ? 62 : 0) + cos(g.T * 4.6) * A * 0.8 + sin(g.T * 7.7) * A * 0.25];
    },
    worth(x, y) {
      const r = hyp(x - 180, y - 228),
        R = this.R,
        n = this.N[Math.floor((((Math.atan2(x - 180, 228 - y) + 2 * PI + PI / 20) % (2 * PI)) / (2 * PI)) * 20) % 20];
      return r < R[0] ? [50, 'Bullseye!'] : r < R[1] ? [25, 'Bull'] : r > R[5] ? [0, 'Off the board'] : r > R[4] ? [n * 2, `Double ${n}`] : r > R[2] && r < R[3] ? [n * 3, `Triple ${n}`] : [n, ''];
    },
    step(g, dt) {
      if (g.wait > 0 && (g.wait -= dt) <= 0) return g.end();
      const f = g.f;
      if (!f) return;
      f.t += dt * 5.5;
      if (f.t < 1) return;
      const [v, t] = this.worth(f.x, f.y);
      g.D.push(f);
      g.f = null;
      if (v) g.add(v, f.x, f.y - 20, t, 1);
      else (g.say(f.x, f.y, t, '#ffb09a'), g.miss());
      g.snd(v > 24 ? 'star' : v ? 'arm' : 'no');
      if (v > 24) g.burst(f.x, f.y, '#ffd23f', 12);
      if (g.D.length > 5) g.wait = 0.9;
    },
    up(g) {
      if (g.f || g.D.length > 5) return;
      const [x, y] = this.aim(g);
      g.f = { x, y, t: 0 };
      g.snd('tap');
    },
    back(d) {
      d.sky('#4a2f22', '#33200f');
      for (let x = 0; x < W; x += 45) d.box(x, 46, 45, 440, 0, x % 90 ? '#553726' : '#4a2f22', 1);
      d.dot(180, 228, 158, '#17110b', 0);
      d.dot(180, 228, 152, '#26292d');
      const S = (a, b, r0, r1, f) => {
        d.c.beginPath();
        d.c.arc(180, 228, r1, a, b);
        d.c.arc(180, 228, r0, b, a, true);
        d.c.closePath();
        d.c.fillStyle = f;
        d.c.fill();
        d.c.lineWidth = 1;
        d.c.strokeStyle = '#8b949d';
        d.c.stroke();
      };
      this.N.forEach((n, i) => {
        const a = ((i - 0.5) * PI) / 10 - PI / 2,
          b = a + PI / 10,
          e = i % 2;
        S(a, b, 15, 74, e ? '#f3e6c4' : '#1e2226');
        S(a, b, 84, 120, e ? '#f3e6c4' : '#1e2226');
        S(a, b, 74, 84, e ? '#3f9a4a' : '#d8402f');
        S(a, b, 120, 130, e ? '#3f9a4a' : '#d8402f');
        d.text(`${n}`, 180 + sin((i * PI) / 10) * 141, 228 - cos((i * PI) / 10) * 141, 15, '#fff', 'center', 0);
      });
      d.dot(180, 228, 15, '#3f9a4a', 1);
      d.dot(180, 228, 6.500, '#d8402f', 1);
    },
    dart(d, x, y, s) {
      d.at(x, y, 0.55, () => {
        d.line([0, 0, 0, 12], '#dfe6ec', 3);
        d.line([0, 12, 0, 30], INK, 9);
        d.line([0, 12, 0, 30], '#ffb21a', 5);
        d.shape([0, 28, -9, 38, -9, 50, 0, 44, 9, 50, 9, 38], '#e5483a', 2.5);
      }, s);
    },
    draw(g, d) {
      for (const q of g.D) this.dart(d, q.x, q.y, 0.85);
      if (g.f) this.dart(d, mix(240, g.f.x, g.f.t), mix(480, g.f.y, g.f.t), mix(2, 0.85, g.f.t));
      else if (g.D.length < 6) {
        const [x, y] = this.aim(g),
          c = this.calm(g);
        cross(d, x, y, 9 + c * 12, c < 0.25 ? '#8fe57a' : c < 0.6 ? '#ffd23f' : '#ff7a62');
      }
      for (let i = g.D.length + (g.f ? 1 : 0); i < 6; i++) this.dart(d, 30 + i * 17, 410, 0.9);
    },
  },

  // ---------- the pump ----------
  pump: {
    how: 'Hold to fill. Let go exactly on the amount.',
    stars: [5, 9, 12],
    keyhold: 1,
    init(g) {
      Object.assign(g, { n: 0, v: 0, held: 0, wait: 0, was: 0, air: g.kind === 'auto', x: -220 });
      this.car(g);
    },
    car(g) {
      g.goal = [pick([10, 15, 20]), pick([25, 30, 35]), pick([40, 50, 60])][g.n];
      g.v = 0;
      g.held = 0;
      g.x = -220;
      g.col = pick(['#3f9ad6', '#e5483a', '#4fa35a', '#f2c230', '#9a4d86']);
    },
    step(g, dt) {
      const on = (g.down || g.key_) && !g.wait && g.x > 60;
      g.x = g.wait && g.wait < 0.7 ? g.x + dt * 620 : min(70, g.x + dt * 560);
      if (on) {
        g.held += dt;
        const left = g.goal - g.v;
        g.v += dt * (left > 7 ? min(g.goal * 0.7, 5 + g.held * (22 + g.lv * 10)) : left > 2 ? 5 : 2.1);
        if (g.v > g.goal + 6) this.rate(g);
      } else if (g.was && g.v > g.goal - 3) this.rate(g); // letting go early only pauses it
      g.was = on;
      if (g.wait > 0 && (g.wait -= dt) <= 0) {
        g.wait = 0;
        if (++g.n > 2) return g.end();
        this.car(g);
      }
    },
    rate(g) {
      const e = abs(g.v - g.goal),
        p = e < 0.045 ? 5 : e < 0.16 ? 4 : e < 0.5 ? 3 : e < 1.2 ? 2 : e < 3 ? 1 : 0;
      if (p) g.add(p, 180, 190, ['', 'Close', 'Good', 'Great', 'So close!', 'On the dot!'][p]);
      else (g.miss(), g.say(180, 190, 'Way over', '#ffb09a'));
      g.snd(p > 3 ? 'star' : p ? 'coin' : 'no');
      if (p > 3) g.burst(180, 160, '#ffd23f', 16);
      g.wait = 1.15;
      g.was = 0;
    },
    back(d) {
      d.sky('#253a5e', '#e58a54', 0, 330);
      d.box(-6, 62, 372, 30, 4, '#e5483a');
      d.box(-6, 84, 372, 9, 0, '#fff6df');
      d.box(-6, 330, 372, 160, 0, '#6b7178');
      d.line([0, 418, W, 418], '#f2c230', 5);
    },
    draw(g, d) {
      d.box(66, 104, 228, 138, 14, '#f3ead6');
      d.box(80, 118, 200, 66, 8, '#101a14');
      const near = abs(g.goal - g.v) < 2;
      d.text(`${g.air ? '' : '$'}${g.v.toFixed(2)}`, 180, 153, 46, g.v > g.goal + 0.05 ? '#ff7a62' : near ? '#ffd23f' : '#8fe57a', 'center', 0);
      d.text(`Stop at ${g.air ? `${g.goal}.00 psi` : `$${g.goal}.00`}`, 180, 211, 25, '#fff6df');
      d.at(g.x + 110, 340, 0, () => {
        d.shape([-104, 20, -98, -8, -52, -18, -30, -46, 30, -46, 54, -14, 98, -8, 104, 20], g.col);
        d.shape([-40, -18, -25, -39, -4, -39, -4, -18], '#bfe0f2', 2.5);
        d.shape([6, -18, 6, -39, 26, -39, 42, -18], '#bfe0f2', 2.5);
        d.box(-106, 12, 212, 14, 5, '#33281b', 0);
        for (const x of [-60, 62]) (d.dot(x, 24, 22, '#22262b'), d.dot(x, 24, 10, '#c9d2da'));
        d.box(66, -6, 14, 11, 3, '#17110b', 0);
      });
      const on = g.was;
      d.c.beginPath();
      d.c.moveTo(286, 220);
      d.c.quadraticCurveTo(346, 320, g.x + 190, 338);
      d.c.lineWidth = 11;
      d.c.strokeStyle = INK;
      if (g.x > 60 && !g.wait) (d.c.stroke(), (d.c.lineWidth = 5), (d.c.strokeStyle = on ? '#ffb21a' : '#59626c'), d.c.stroke());
      d.box(60, 396, 240, 58, 16, on ? '#b82e22' : '#e5483a', 4);
      d.text(on ? 'Filling' : g.v ? 'Hold for more' : 'Hold to fill', 180, 426 + (on ? 2 : 0), 27);
      for (let i = 0; i < 3; i++) d.dot(160 + i * 20, 256, 6, i < g.n ? '#6cc24a' : i === g.n ? '#ffd23f' : '#0006', 2);
    },
  },
};

// ---------- one go at one of them ----------
export function make(k, o = {}) {
  const G = GAMES[k],
    g = {
      G,
      k,
      kind: o.kind,
      lv: o.lv || 0,
      touch: !!o.touch,
      T: 0,
      pre: o.pre || 0,
      score: 0,
      got: 0, // stars so far
      hearts: G.hearts || 0,
      rem: G.time || 0,
      px: 180,
      py: 300,
      kx: 0,
      down: 0,
      bits: [],
      pops: [],
      jolt: 0,
      red: 0,
      bump: 0,
      over: 0,
      snd: o.snd || (() => {}),
      say(x, y, t, c = '#fff', s = 22) {
        g.pops.push({ x, y, t, c, s, a: 0 });
      },
      add(n, x, y, t) {
        if (g.over) return;
        g.score += n;
        g.bump = 1;
        g.say(lim(x, 46, W - 46), max(TOP + 30, y), `${t ? `${t} ` : ''}+${n}`, n > 1 ? '#ffd23f' : '#fff', n > 1 ? 25 : 22);
      },
      hurt(x, y) {
        if (g.over) return;
        g.hearts--;
        g.red = 1;
        g.jolt = 9;
        g.snd('no');
        g.burst(x, y, '#ff5a46', 8);
        if (g.hearts <= 0) g.end(0.9);
      },
      miss() {
        g.red = max(g.red, 0.35);
      },
      shake(n) {
        g.jolt = max(g.jolt, n);
      },
      burst(x, y, c, n) {
        for (let i = 0; i < n; i++) {
          const a = any(0, 6.3),
            v = any(50, 230);
          g.bits.push({ x, y, c, vx: cos(a) * v, vy: sin(a) * v - 70, r: any(2.5, 6), a: 0, l: any(0.35, 0.8) });
        }
      },
      end(t = 0.6) {
        if (g.over) return;
        g.over = 1;
        g.fin = t;
      },
    };
  G.init(g);
  return g;
}
export const stars = (g) => g.G.stars.filter((n) => g.score >= n).length;
export function tick(g, dt) {
  const G = g.G;
  g.dt = dt;
  g.red = max(0, g.red - dt * 2.6);
  g.jolt = max(0, g.jolt - dt * 32);
  g.bump = max(0, g.bump - dt * 5);
  for (const q of g.pops) q.a += dt;
  for (const q of g.bits) ((q.a += dt), (q.x += q.vx * dt), (q.y += q.vy * dt), (q.vy += 620 * dt));
  if (g.pops.length) g.pops = g.pops.filter((q) => q.a < 0.95);
  if (g.bits.length) g.bits = g.bits.filter((q) => q.a < q.l);
  if (g.pre > 0) return void (g.pre -= dt);
  if (g.over) return void ((g.fin -= dt) <= 0 && (g.finished = 1));
  g.T += dt;
  if (g.kx && G.keys) g.px = lim(g.px + g.kx * G.keys * dt, 30, W - 30);
  G.step(g, dt);
  const n = stars(g);
  if (n > g.got) ((g.glow = 1), g.snd('star', n));
  g.got = n;
  g.glow = max(0, (g.glow || 0) - dt * 1.6);
  if (G.time && !g.over && (g.rem -= dt) <= 0) {
    g.rem = 0;
    g.say(W / 2, 236, 'Time!', '#ffd23f', 52);
    g.snd('horn');
    g.end(0.95);
  }
}
export const press = (g, x, y) => {
  ((g.px = x), (g.py = y), (g.down = 1));
  if (!g.over && g.pre <= 0 && g.G.press) g.G.press(g, x, y);
};
export const lift = (g) => {
  const was = g.down;
  g.down = 0;
  if (was && !g.over && g.pre <= 0 && g.G.up) g.G.up(g);
};
export default GAMES;

// What a fight does to a building: it shakes when it is hit, soot and holes spread over it, flames come out of the roof, and then it goes down in planks and bricks.
// Cash and oil fly out of the ones that hold it. raid-art.js calls this every frame; nothing here changes the fight.
import { dark, harm, tall } from './base.js';
import { BIG, OWN, INK, props } from './people.js';
import { M, P } from './war-art.js';

props({
  brick(t) {
    // two bricks that still hang together
    t.box(-0.5, 0.32, -0.3, 0.06, -0.3, 0.3, OWN(0.93), 0.04, 0.03);
    t.box(-0.2, 0.52, 0.06, 0.4, -0.24, 0.32, OWN(0.78), 0.04, 0.03);
  },
  plank(t) {
    // broken off at a slant
    t.box(-0.5, 0.42, -0.02, 0.02, -0.085, 0.01, OWN(0.93));
    t.box(-0.42, 0.5, -0.02, 0.02, 0.01, 0.085, OWN(0.8));
  },
  sheet(t) {
    // bent roof steel, ribbed
    for (let k = 0; k < 5; k++) {
      const x = -0.5 + k * 0.2,
        y = (v) => 0.34 * v * v;
      t.face([[x, y(x), -0.42], [x + 0.2, y(x + 0.2), -0.42], [x + 0.2, y(x + 0.2), 0.42], [x, y(x), 0.42]], [0, 1, 0], OWN(k % 2 ? 0.93 : 0.7));
    }
  },
  bill(t) {
    // a fat bundle of cash with a paper band round it
    t.box(-0.5, 0.5, -0.13, 0.13, -0.26, 0.26, [0.36, 0.76, 0.36, 0], 0.02, 0.02);
    t.box(-0.11, 0.11, -0.145, 0.145, -0.275, 0.275, [0.97, 0.94, 0.78, 0]);
    t.box(-0.42, -0.2, 0.13, 0.136, -0.17, 0.17, [0.62, 0.93, 0.55, 0]);
    t.box(0.2, 0.42, 0.13, 0.136, -0.17, 0.17, [0.62, 0.93, 0.55, 0]);
  },
  can(t) {
    // a little oil drum
    t.cyl([0, -0.42, 0], [0, 0.42, 0], 0.3, 0.3, INK, 9);
    for (const y of [-0.2, 0.2]) t.cyl([0, y - 0.045, 0], [0, y + 0.045, 0], 0.335, 0.335, [1, 0.72, 0.1, 0], 9);
    t.cyl([0, 0.42, 0], [0, 0.43, 0], 0.27, 0.27, [0.32, 0.33, 0.36, 0], 9);
  },
});
const ROOM = { brick: 90, plank: 90, sheet: 50, bill: 60, can: 40 }; // raid-art.js, thing(): how many of each there can be
const FULL = 220;
const WOODS = [[0.72, 0.49, 0.28], [0.58, 0.38, 0.21], [0.8, 0.62, 0.4]],
  BRICKS = [[0.66, 0.29, 0.19], [0.55, 0.24, 0.17], [0.62, 0.61, 0.58]],
  PLATE = [0.5, 0.54, 0.6],
  PLAIN = [1, 1, 1],
  HOT = [1, 0.52, 0.14, 0.95],
  EMBER = [1, 0.62, 0.2, 1],
  FLASH = [1, 0.94, 0.66, 1],
  SOOT = [0.13, 0.12, 0.12, 0.7],
  DUST = [0.66, 0.58, 0.47, 0.62];
const HOLDS = { hq: ['bill', 'can'], vault: ['bill'], shop: ['bill'], tank: ['can'], pump: ['can'] }, // what flies out
  STEELY = { cannon: 1, mg: 1, coil: 1, tank: 1, pump: 1, tower: 1, yard: 1 };
const LONG = (b) => (b.k === 'hq' ? 1.3 : 0.85); // seconds it takes to come down
const wob = (n) => {
  const v = Math.sin(n * 91.7) * 4375.5;
  return v - Math.floor(v) - 0.5;
};
let bits = [],
  seed = 1;
export const clean = () => (bits = []);
function bit(kind, x, y, z, a, v, up, size, c) {
  const e = seed++;
  bits.push({ kind, x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up, a: wob(e) * 6, p: wob(e + 3) * 6, r: wob(e + 5) * 6, wa: wob(e + 7) * 9, wp: wob(e + 11) * 22, wr: wob(e + 13) * 16, s: size, c, t: 0, to: 1.5 + (wob(e + 17) + 0.5) * 1.1 });
  if (bits.length > FULL) bits.shift();
}
function shed(b, n, hard, h, own) {
  // n pieces of the building itself
  for (let i = 0; i < n; i++) {
    const e = seed,
      a = wob(e * 1.3) * 6.283,
      w = wob(e * 2.1) + 0.5,
      kind = STEELY[b.k] ? (w < 0.5 ? 'sheet' : w < 0.75 ? 'plank' : 'brick') : w < 0.46 ? 'plank' : w < 0.84 ? 'brick' : 'sheet',
      d = 2 + 4 * (wob(e * 3.3) + 0.5);
    bit(
      kind, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, h * (0.25 + 0.7 * (wob(e * 4.7) + 0.5)), a, (5 + 13 * (wob(e * 5.1) + 0.5)) * hard, (7 + 12 * (wob(e * 6.3) + 0.5)) * hard,
      kind === 'plank' ? 2.6 + 2.2 * w : kind === 'sheet' ? 1.9 + wob(e) : 0.95 + 0.9 * w,
      kind === 'plank' ? WOODS[e % 3] : kind === 'brick' ? BRICKS[e % 3] : e % 2 ? own : PLATE,
    );
  }
}
function spill(b, n, h) {
  const H = HOLDS[b.k];
  if (H) for (let i = 0; i < n; i++) bit(H[i % H.length], b.x, b.y, h * 0.7, wob(seed * 1.9) * 6.283, 6 + 9 * (wob(seed * 2.3) + 0.5), 15 + 9 * (wob(seed * 3.1) + 0.5), H[i % H.length] === 'can' ? 1.9 : 2.1, PLAIN);
}

// A = the fight as raid-art.js keeps it, f = what it lends us
export function wreck(A, r, dt, own, f) {
  const F = A.sky;
  if (!r.way)
    for (const b of r.b) {
      if (b.trap || b.down) continue;
      const q = (b.art ||= { hp: b.hp, sh: 0, hu: 0, bit: 0, cash: 0, at: -9, puff: wob(b.n) * 0.2, lx: wob(b.n * 3 + 1) * 1.4, ly: wob(b.n * 5 + 2) * 1.4, stage: 0 }),
        h = tall(b.n) || 9,
        was = q.hp;
      if (b.hp < was) {
        const e = (was - Math.max(0, b.hp)) / b.max;
        q.hp = b.hp;
        q.at = A.t;
        q.sh = Math.min(1, q.sh + 0.12 + e * 7);
        q.bit += e * 34;
        q.cash += e * 26;
        // it goes in three steps, and each of them you can see from far away
        const s = b.hp <= 0 ? 3 : b.hp < b.max * 0.34 ? 2 : b.hp < b.max * 0.67 ? 1 : 0;
        if (s > q.stage) {
          q.stage = s;
          q.sh = 1;
          if (s < 3) {
            shed(b, 7, 0.9, h, own);
            F.puff(P.FIRE, b.x, b.y, h * 0.75, 6, 0.7, 0.18, FLASH, 1);
            for (let i = 0; i < 5; i++) F.puff(P.DUST, b.x + wob(i + b.n) * 7, b.y + wob(i * 3 + b.n) * 7, h * 0.4, 3.2, 1.3, 1, DUST, 0.6, i * 0.03, wob(i * 7 + b.n) * 14, wob(i * 9 + b.n) * 14, 3);
          }
        }
        const n = Math.min(3, Math.floor(q.bit)),
          m = Math.min(3, Math.floor(q.cash));
        if (b.hp > 0 && n) (shed(b, n, 0.62, h, own), (q.bit -= n));
        if (b.hp > 0 && m) (spill(b, m, h), (q.cash -= m));
      } else if (b.hp > was) q.hp = b.hp;
      if (b.hp <= 0) {
        if (!b.gone) {
          // here it goes
          shed(b, b.k === 'hq' ? 46 : 20, b.k === 'hq' ? 1.25 : 1, h, own);
          spill(b, b.k === 'hq' ? 20 : 10, h);
          dark(b.n);
        }
        const s = LONG(b) * 0.55,
          on = b.gone || 0;
        if (on < s && on + dt >= s) {
          // the roof hits the ground
          f.jolt(b.x, b.y, b.k === 'hq' ? 0.6 : 0.3);
          for (let i = 0; i < 12; i++) {
            const a = i * 0.5236;
            F.puff(P.DUST, b.x + Math.cos(a) * 5, b.y + Math.sin(a) * 5, 1.4, 4.2, 1.5, 1.5, DUST, 0.7, 0, Math.cos(a) * 21, Math.sin(a) * 21, 1.2);
          }
        }
      }
      if (!dt) continue;
      q.sh = q.sh < 0.01 ? 0 : q.sh * Math.exp(-dt * 7);
      const want = Math.min(1, 1.04 - b.hp / b.max);
      q.hu += ((b.hp < b.max ? want : 0) - q.hu) * Math.min(1, dt * 4);
      const down = b.hp <= 0 ? Math.min(1, ((b.gone || 0) + dt) / LONG(b)) : 0;
      harm(b.n, q.sh, q.hu, down, q.lx, q.ly);
      // flames out of the roof, more of them the worse it is
      if (b.hp > 0 && b.hp < b.max * 0.67) {
        const bad = 1 - b.hp / (b.max * 0.67);
        A.floor.put(M.LIT, b.x, b.y, 20, 20, 0, [1, 0.5, 0.16], (0.16 + 0.3 * bad) * (0.8 + 0.2 * Math.sin(A.t * 17 + b.n * 3)));
        if ((q.puff -= dt) < 0) {
          q.puff = 0.15 - 0.09 * bad;
          const a = wob(A.t * 3 + b.n) * 8,
            c = wob(A.t * 5 + b.n * 2) * 8;
          F.puff(P.FIRE, b.x + a, b.y + c, h * (0.55 + 0.3 * wob(A.t + b.n)), 1.7 + 2 * bad, 0.25, 0.6, (q.n = (q.n || 0) + 1) % 3 ? HOT : EMBER, 0.95, 0, 0.8, 0.4, 9);
          if (q.n % 3 === 0) F.puff(P.SMOKE, b.x + a, b.y + c, h * 0.9, 2.6 + bad * 1.6, 1.7, 2, SOOT, 0.42 + 0.2 * bad, 0.05, 1.8, 0.9, 10);
        }
      }
    }
  // everything in the air, and what has come down and lies there for a moment
  const big = 0.8 + 0.2 * BIG.value;
  let n = 0;
  for (const p of bits) {
    p.t += dt;
    if (p.t > p.to) continue;
    bits[n++] = p;
    if (dt && !p.still) {
      p.vz -= 34 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.a += p.wa * dt;
      p.p += p.wp * dt;
      p.r += p.wr * dt;
      const low = 0.16 * p.s;
      if (p.z < low) {
        p.z = low;
        if (p.vz < -5) {
          p.vz *= -0.36;
          p.vx *= 0.55;
          p.vy *= 0.55;
          p.wa *= 0.6;
          p.wp = wob(p.t + p.x) * 9;
          p.wr = wob(p.t + p.y) * 9;
        } else {
          p.still = true;
          p.p = p.kind === 'can' ? 1.57 : 0.05;
          p.r = 0;
        }
      }
    }
    f.thing(p.kind, p.x, p.y, p.z, p.s * big * Math.min(1, (p.to - p.t) * 4), p.a, p.p, p.r, 0, p.c);
  }
  bits.length = n;
}
export const room = (kind) => ROOM[kind] || 0;

// how much is left of a building, right above its roof. Only while it is being hit and a moment longer (Clash)
export function bars(A, r, B, green) {
  if (r.way) return;
  for (const b of r.b) {
    const q = b.art;
    if (!q || b.hp <= 0) continue;
    const old = A.t - q.at;
    if (old > 3) continue;
    const v = b.hp / b.max;
    q.bar = q.bar === undefined || q.bar < v ? 1 : q.bar + (v - q.bar) * (old > 0.35 ? 0.12 : 0.02);
    B.put(b.x, b.y, (tall(b.n) || 9) + 1, b.k === 'hq' ? 1.35 : 1, 0, 0, v, q.bar, PLAIN, Math.min(1, (3 - old) * 2.5), 0, 4, 0, 0, 0, 0, green ? 0 : 2);
  }
}

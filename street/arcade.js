// The window the quick games are played in: how it works, tap to start, the score, and how it went. The games themselves are in arcade-games.js.
// It is only fetched when the first one is played (places.js), so it costs the start of the game nothing.
// play(kind, { title, game, best, lv, worth }) gives { m: 1 to 3 stars, pay, best, lv } or null when you walked out. worth(stars, pay) = what you would get, in words. Nothing ever closes by itself.
import * as SND from './sound.js';
import * as M from './map.js';
import { ICON, KIND, PLAY } from './places-art.js';
import GAMES, { W, H, TOP, pen, make, tick, press, lift, stars } from './arcade-games.js';
const el = document.createElement('section');
el.id = 'spg';
el.hidden = true;
document.body.append(el);
const LV = 10; // the hardest. Three stars = one harder and 10% more pay, no stars = one easier. OURS
let over = null, // walks out of the one that is on
  g = null,
  on = 0, // 1 while you play, 0 while there is a card over it
  raf = 0,
  mouse = null;
export const isOn = () => !el.hidden;
export const quit = () => over && over();
const buzz = (ms) => {
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* not on this phone */
    }
  },
  q = (s) => el.querySelector(s),
  fine = matchMedia('(pointer: fine)').matches,
  snd = (k, o) => {
    SND.ui(k, o);
    if (k === 'no') buzz(60);
    if (k === 'star') buzz(35);
  };

// ---------- the picture ----------
let cv, c, d, back, scale;
function fit() {
  // as big as the screen allows: the words on top on a phone held up, next to it on anything wide
  const w = innerWidth,
    h = innerHeight,
    wide = w > h * 1.15,
    side = h < 430 ? 190 : 262,
    k = wide ? Math.min((h - 22) / H, (w - side - 40) / W, 1.7) : Math.min((w - 20) / W, (h - 92) / H, 1.6),
    r = Math.min(2, devicePixelRatio || 1);
  el.firstChild.classList.toggle('wide', wide);
  el.firstChild.style.setProperty('--k', k);
  scale = k * r;
  cv.width = Math.round(W * scale);
  cv.height = Math.round(H * scale);
  cv.style.width = `${W * k}px`;
  cv.style.height = `${H * k}px`;
  const b = (back = document.createElement('canvas')),
    x = b.getContext('2d');
  b.width = cv.width;
  b.height = cv.height;
  x.scale(scale, scale);
  g.G.back(pen(x), g);
  if (!on) draw();
}
function star(x, y, r, f, o = 3) {
  const P = [];
  for (let i = 0; i < 10; i++) P.push(x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.48 : r), y - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.48 : r));
  d.shape(P, f, o);
}
function draw() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(back, 0, 0);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  if (g.jolt) c.translate((Math.random() - 0.5) * g.jolt, (Math.random() - 0.5) * g.jolt);
  g.G.draw(g, d);
  for (const b of g.bits) d.clear(1 - (b.a / b.l) ** 3, () => d.box(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, 1.5, b.c, 1.5));
  for (const p of g.pops) d.clear(Math.min(1, (0.95 - p.a) * 4), () => d.at(p.x, p.y - p.a * 46, 0, () => d.text(p.t, 0, 0, p.s, p.c), Math.min(1, 0.5 + p.a * 5)));
  c.setTransform(scale, 0, 0, scale, 0, 0);
  if (g.red) d.clear(g.red * 0.35, () => d.box(0, 0, W, H, 0, '#ff2a1a', 0));
  // the top line: points, the way to three stars, hearts, and the clock right under it
  const S = g.G.stars,
    full = S[2],
    X = (n) => 84 + 170 * Math.min(1, n / full);
  d.box(-6, -6, W + 12, TOP, 0, '#17110be8', 0);
  d.at(44, 19, 0, () => d.text(`${g.score}`, 0, 1, g.score > 99 ? 27 : 32, '#fff'), 1 + g.bump * 0.18);
  d.box(84, 13, 170, 12, 6, '#4a4036', 0);
  if (g.score) d.box(84, 13, X(g.score) - 84, 12, 6, '#ffd23f', 0);
  S.forEach((n, i) => star(X(n), 19, 11 + (g.got === i + 1 ? (g.glow || 0) * 8 : 0), g.got > i ? '#ffd23f' : '#8b8272', 2.5));
  for (let i = 0; i < (g.G.hearts || 0); i++) d.at(290 + i * 23, 19, 0, () => heart(i < g.hearts ? '#ff5a46' : '#4a4036'));
  if (g.G.time) {
    const t = g.rem / g.G.time;
    d.box(0, 38, W, 7, 0, '#17110b', 0);
    d.box(0, 39, W * t, 5, 0, g.rem < 5 && (g.rem * 4) % 2 < 1 ? '#ff5a46' : '#8fe57a', 0);
    if (!g.G.hearts) d.text(`${Math.ceil(g.rem)}`, 320, 20, 27, g.rem < 5 ? '#ff7a62' : '#fff');
  }
  if (g.pre > 0 && on) d.at(W / 2, 236, 0, () => d.text('Go!', 0, 0, 62, '#ffd23f'), 1 + g.pre);
}
const heart = (f) => {
  c.beginPath();
  c.moveTo(0, 9);
  c.bezierCurveTo(-15, -2, -9, -12, 0, -5);
  c.bezierCurveTo(9, -12, 15, -2, 0, 9);
  c.fillStyle = f;
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = '#17110b';
  c.stroke();
};
let last = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; // a picture that comes late slows the game down, it never costs you anything
  last = now;
  tick(g, dt);
  draw();
  if (g.finished) ended();
}
let ended = () => {};
const stop = () => {
  cancelAnimationFrame(raf);
  raf = last = on = 0;
};

// ---------- your hands ----------
const at = (e) => {
  const r = cv.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
};
el.addEventListener('pointerdown', (e) => {
  if (!on || e.target !== cv || e.button > 0) return;
  e.preventDefault();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* gone already */
  }
  g.touch = e.pointerType === 'touch';
  press(g, ...at(e));
});
addEventListener('pointermove', (e) => {
  if (el.hidden) return;
  mouse = e.pointerType === 'mouse' ? e : null;
  if (!on || !cv || !e.isPrimary) return;
  const [x, y] = at(e);
  g.px = Math.max(-10, Math.min(W + 10, x));
  g.py = y;
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => on && lift(g));
el.addEventListener('contextmenu', (e) => e.preventDefault());
const HIT = [' ', 'Enter', 'ArrowUp'];
addEventListener(
  'keydown',
  (e) => {
    if (el.hidden) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') return quit();
    if (/^Arrow| /.test(e.key)) e.preventDefault();
    if (e.repeat) return;
    if (!on) return void (HIT.includes(e.key) && (e.preventDefault(), q('.qgp .go')?.click()));
    if (HIT.includes(e.key)) (e.preventDefault(), g.G.keyhold ? (g.key_ = 1) : press(g, g.px, g.py));
    if (e.key === 'ArrowLeft') g.kx = -1;
    if (e.key === 'ArrowRight') g.kx = 1;
    g.G.key?.(g, e.key);
  },
  true,
);
addEventListener(
  'keyup',
  (e) => {
    if (el.hidden || !g) return;
    if (HIT.includes(e.key)) g.G.keyhold ? (g.key_ = 0) : on && lift(g);
    if ((e.key === 'ArrowLeft' && g.kx < 0) || (e.key === 'ArrowRight' && g.kx > 0)) g.kx = 0;
  },
  true,
);
addEventListener('resize', () => !el.hidden && fit());
addEventListener('blur', () => g && ((g.key_ = g.kx = 0), on && g.down && lift(g)));

// ---------- a visit ----------
const SAY = ['No star yet', 'Not bad', 'Great', 'Perfect'],
  STAR = '<svg viewBox="0 0 60 60"><path d="M30 5l8 17 18 2-13 13 3 18-16-9-16 9 3-18L4 24l18-2z" stroke="#17110b" stroke-width="5" stroke-linejoin="round"/></svg>',
  row = (S, n) => `<div class=qgs>${S.map((v, i) => `<i class="${i < n ? 'on' : ''}">${STAR}${v}</i>`).join('')}</div>`;
export const playing = () => g; // for the computer player
export function play(kind, o) {
  return new Promise((done) => {
    const k = o.game,
      G = GAMES[k],
      S = G.stars,
      how = !fine && G.howt ? G.howt : G.how;
    let best = o.best || 0,
      lv = Math.max(1, Math.min(LV, o.lv || 1)),
      m = 0, // the most stars so far, and what they pay
      pay = 1;
    el.innerHTML = `<div class=qg style="--c:${KIND[kind].c}"><header><span class=sgi>${ICON[kind]}</span><h2 class=t>${PLAY[k]}<small>${o.title}</small></h2><button class=x aria-label="Leave">X</button><p>${how}</p><div class=qgw></div></header><div class=qgm><canvas></canvas><div class=qgp></div></div></div>`;
    el.hidden = false;
    cv = q('canvas');
    c = cv.getContext('2d');
    d = pen(c);
    M.rest?.(true); // no need to draw the town while it is covered
    const shut = (r) => {
        over = null;
        stop();
        el.hidden = true;
        el.innerHTML = '';
        cv = null;
        M.rest?.(false);
        done(r);
      },
      out = () => shut(m || best !== (o.best || 0) || lv !== (o.lv || 1) ? { m, pay, best, lv } : null),
      side = () => (q('.qgw').innerHTML = `${row(S, m)}<b class=t>${best ? `Your best: ${best}` : 'No score yet'}</b>${lv > 1 ? `<b class=t>Level ${lv}, pays ${(lv - 1) * 10}% more</b>` : ''}`),
      fresh = () => (g = make(k, { kind, lv: (lv - 1) / (LV - 1), touch: !fine, pre: 0.55, snd })),
      go = () => {
        if (g.T || g.over) fresh();
        if (mouse) [g.px, g.py] = at(mouse);
        q('.qgp').innerHTML = '';
        on = 1;
        last = 0;
        raf = requestAnimationFrame(loop);
      };
    over = out;
    q('.x').onclick = out;
    ended = () => {
      stop();
      const n = stars(g),
        rec = g.score > best,
        was = lv;
      if (n > m || (n === m && n && 1 + (lv - 1) / 10 > pay)) ((m = n), (pay = 1 + (lv - 1) / 10));
      best = Math.max(best, g.score);
      lv = Math.max(1, Math.min(LV, lv + (n > 2 ? 1 : n ? 0 : -1)));
      SND.ui(n ? 'star' : 'no', n || 1);
      side();
      const more = S[n] - g.score;
      q('.qgp').innerHTML = `<div class="qgr r${n}"><b class=t>${SAY[n]}</b>${row(S, n)}<p>${g.score} point${g.score === 1 ? '' : 's'}.${rec ? ' <em>Your best yet!</em>' : best ? ` Your best is ${best}.` : ''}${n < 3 ? ` ${more} more for ${n ? 'the next' : 'a'} star.` : ''}</p>${lv > was ? `<p>Next time is level ${lv}: a bit harder, and it pays ${(lv - 1) * 10}% more.</p>` : ''}<div>${m ? `<button class="go big" data-go=take>Take it<small>${o.worth(m, pay)}</small></button>` : ''}<button class="go big ${m ? 'grey' : ''}" data-go=more>${m ? 'Go again' : 'Try again'}<small>${m ? 'Only your best one counts' : 'It costs nothing'}</small></button></div></div>`;
      const t = performance.now();
      q('.qgp').onclick = (e) => {
        const b = e.target.closest('[data-go]');
        if (!b || performance.now() - t < 350) return; // you were still tapping
        SND.ui('tap');
        b.dataset.go === 'take' ? out() : go();
      };
    };
    fresh();
    fit();
    side();
    q('.qgp').innerHTML = `<div class="qgr qg0"><p class=qgh>${how}</p>${row(S, 0)}${lv > 1 || best ? `<p>${lv > 1 ? `Level ${lv}, pays ${(lv - 1) * 10}% more. ` : ''}${best ? `Your best is ${best}.` : ''}</p>` : ''}<div><button class="go big" data-go=go>Play</button></div></div>`;
    q('.qgp').onclick = (e) => e.target.closest('[data-go]') && (SND.ui('tap'), go());
    SND.ui('open');
  });
}

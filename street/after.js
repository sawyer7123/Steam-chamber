// The end of a fight: a still picture of the street as you left it, and on top of it the result, one thing after the other. First the ribbon, then every star
// with a bang, then what you took counts up and your squads line up. A tap anywhere shows all of it at once, and the buttons work from the first moment.
// Clash of Clans does it in this order. The still picture is OURS: the map rests behind it, so nothing stutters.
import { photo, rest } from './map.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'),
  back = document.getElementById('after');
let on = false, // the picture is on the screen, the map rests
  have = false,
  now = null; // what is being shown: { root, t0, acts, nums }

export function take() {
  // the last look at the fight, before the battle comes off the map
  have = false;
  try {
    have = photo(back);
  } catch (e) {
    console.error(e);
  }
}
export function behind(show) {
  // the picture is there for as long as the result is
  show = show && have;
  if (show === on) return;
  on = show;
  back.hidden = !on;
  rest(on);
  if (!on) {
    have = false;
    back.width = back.height = 1;
  }
}
const num = (el, from) => {
  // the first piece of text in there, when it is a number
  const t = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.data));
  if (!t) return null;
  const full = t.data,
    v = +full.replace(/[^\d]/g, '');
  return v ? { t, full, v, from, for: 480, tail: full.endsWith('%') ? '%' : '' } : null;
};
const say = (v) => Math.round(v).toLocaleString('en-CA');

export function play(root, stars, sound) {
  // root = the card. Its parts wait for their turn (after.css), here is when that is
  now = null;
  if (calm.matches) return;
  root.classList.add('roll');
  const acts = [],
    nums = [],
    wait = (el, ms) => el && (el.style.animationDelay = `${Math.round(ms)}ms`);
  let t = 420;
  root.querySelectorAll('.trio .slot').forEach((q, i) => {
    if (!(i < stars)) return;
    wait(q.querySelector('.on'), t);
    wait(q.querySelector('.ring'), t + 190);
    acts.push([t + 190, () => sound('star', i + 1)]);
    t += 430;
  });
  const tot = num(root.querySelector('.tot') || root, 0);
  if (tot && tot.tail) nums.push({ ...tot, from: 260, for: Math.max(500, t - 420) });
  t += stars ? 60 : 180;
  wait(root.querySelector('.eq'), t);
  root.style.setProperty('--t', `${Math.round(t)}ms`);
  root.querySelectorAll('.ew > div').forEach((q, i) => wait(q, t + 70 * i));
  root.querySelectorAll('.eg > .eb, .endr > .rules').forEach((q, i) => wait(q, t + 110 + 110 * Math.min(i, 4)));
  let at = t + 330;
  const rows = [...root.querySelectorAll('.eb:first-child .er')];
  rows.forEach((q) => {
    wait(q, at);
    const L = [...q.querySelectorAll('b')].map((b) => num(b, at)).filter(Boolean);
    nums.push(...L);
    if (L.length) acts.push([at + 60, () => sound('coin')]);
    at += 330;
  });
  root.querySelectorAll('.pors.sqs .por').forEach((q, i) => wait(q, t + 420 + 55 * i));
  acts.sort((a, b) => a[0] - b[0]);
  for (const n of nums) n.t.data = `0${n.tail}`;
  const me = (now = { root, t0: performance.now(), acts, nums });
  requestAnimationFrame(function step(time) {
    if (now !== me) return;
    if (!root.isConnected) return void (now = null);
    const ms = time - me.t0;
    while (acts.length && acts[0][0] <= ms) acts.shift()[1]();
    for (let i = nums.length; i--; ) {
      const n = nums[i],
        k = Math.min(1, Math.max(0, (ms - n.from) / n.for));
      n.t.data = k >= 1 ? n.full : `${say(n.v * (1 - (1 - k) ** 2))}${n.tail}`;
      if (k >= 1) nums.splice(i, 1);
    }
    if (acts.length || nums.length) requestAnimationFrame(step);
    else now = null;
  });
}
export function skip() {
  // all of it at once. True when there was still something to come
  if (!now) return false;
  const { root, nums } = now;
  now = null;
  for (const n of nums) n.t.data = n.full;
  root.classList.add('all');
  return true;
}
document.addEventListener('pointerdown', (e) => now && !(e.target.closest && e.target.closest('button')) && skip(), true);

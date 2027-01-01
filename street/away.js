// Away mode: you say how long you are gone, and the whole town waits for you. From our own first plan: nobody gets wrecked just for being at work.
// OURS from start to finish. Clash only has shields, some hours at a time, and a week on a job needs something longer.
// s.off = { at: when you left, to: when you are back, b: the buildings that were being worked on }
import * as R from './rules.js';
import * as LL from './lloyd.js';
import * as PL from './plot.js';
import { I } from './icons.js';
const DAY = 864e5,
  LONG = { 1: '1 day', 3: '3 days', 7: '1 week', 14: '2 weeks', 21: '3 weeks' };
let api = { s: () => null, card: () => {}, face: () => '', street: () => '' };
export const init = (o) => (api = { ...api, ...o });
const n0 = (v) => Math.round(v).toLocaleString('en-CA'),
  some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function until(ms, now = Date.now()) {
  // Friday at 6 PM, or Friday, January 15 at 6 PM when it is not this week
  const d = new Date(ms),
    h = d.getHours(),
    far = ms - now > 6 * DAY;
  return `${d.toLocaleDateString('en-CA', far ? { weekday: 'long', month: 'long', day: 'numeric' } : { weekday: 'long' })} at ${h % 12 || 12}${d.getMinutes() ? `:${String(d.getMinutes()).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}
export function chip(s) {
  // what the shield plate says: 7d, 30h, 45m
  const h = (s.off.to - Date.now()) / 36e5;
  return h > 36 ? `${Math.ceil(h / 24)}d` : h > 1 ? `${Math.ceil(h)}h` : `${Math.max(1, Math.ceil(h * 60))}m`;
}
const span = (ms) => {
  const h = Math.floor(ms / 36e5);
  return h < 1 ? 'a few minutes' : h < 36 ? some(h, 'hour') : some(Math.round(h / 24), 'day');
};

// ---------- the rules ----------
export function go(s, days, now) {
  R.tick(s, now);
  s.off = { at: now, to: now + days * DAY, b: s.b.filter((b) => b.end).map((b) => b.id) };
}
export function back(s, now) {
  // you are back, or the time is up. The town picks up where it was, and this says what went on without you
  const o = s.off;
  if (!o) return null;
  const at = Math.max(o.at, Math.min(now, o.to)),
    ms = at - o.at;
  R.tick(s, at); // stores, pumpjacks and builders never stopped
  delete s.off;
  PL.wake(s, ms, now);
  const pay = LL.wake(s, ms),
    got = { cash: 0, oil: 0 };
  if (s.shield > o.at) s.shield += ms; // a shield waits for you too
  for (const b of s.b) if (b.k === 'shop' || b.k === 'pump') got[b.k === 'shop' ? 'cash' : 'oil'] += Math.floor(b.got || 0);
  return { ms, late: now - o.to > 6 * 36e5 ? o.to : 0, pay: Math.floor(pay), got, done: s.b.filter((b) => (o.b || []).includes(b.id) && !b.end && b.l) };
}

// ---------- what you see ----------
const line = (pic, t) => `<li>${pic}<span>${t}</span></li>`;
export const hint = (s) => `You are away until ${until(s.off.to)}. Nobody can touch your streets, and you can still build.`;
export function ask() {
  const s = api.s(),
    P = ((s.L && s.L.push) || []).filter((p) => !s.L.own[p.i][1]);
  if (s.off)
    return api.card(
      'You are away',
      `<p>Until ${until(s.off.to)} nobody raids you, nobody calls and the season stands still. Going into battle means you are back.</p><button class="go big" data-a=isback>I’m back</button><button class="go grey big" data-a=close>Not yet</button>`,
      'aw',
    );
  api.card(
    'Going away?',
    `<p>Say how long, and the whole town waits for you.</p><ul class=awl>${line(I.sh, 'Nobody raids you or moves in on your streets.')}${line(I.clock, 'The season stands still, so you lose no days.')}${line(I.hammer, 'Your stores, pumpjacks and builders keep going.')}${
      P.length ? line(I.fence, P.length > 1 ? 'The gangs moving in on you right now wait too.' : `Whoever is moving in on ${api.street(P[0].i)} waits too.`) : ''
    }</ul><div class=awd>${Object.keys(LONG)
      .map((d) => `<button class=go data-a=leave data-n=${d}>${LONG[d]}</button>`)
      .join('')}</div><p class=awn>Back early? Tap “I’m back”. You can still build while you are away.</p>`,
    'aw',
  );
}
const WORD = [
  // the Fixer looked after the place
  'I watered your plants. One of them is plastic. I watered that one too.',
  'Nobody came by. One guy did, but he had the wrong street. He knows that now.',
  'All quiet. I ate what was in your fridge, so you don’t have to look at the date.',
  'Somebody rang your bell twice. I said you were in the bath. For the whole time.',
];
export function welcome(w) {
  const pays = w.pay > 0 ? line(I.cash, `Your streets earned ${n0(w.pay)} cash and the same in oil. Collect it on the town map.`) : '',
    wait = w.got.cash + w.got.oil > 0 ? line(I.oil, `${n0(w.got.cash)} cash and ${n0(w.got.oil)} oil wait in your stores and pumpjacks.`) : '',
    done = w.done.length ? line(I.hammer, `Finished: ${w.done.slice(0, 3).map((b) => `${R.NAME[b.k].toLowerCase()} level ${b.l}`).join(', ')}.`) : '';
  api.card(
    'Welcome back',
    `<p>You were gone ${span(w.ms)}, and nobody touched a thing.${w.late ? ` Your time ran out on ${until(w.late)}, so the town is moving again.` : ''}</p><div class=eq style="--c:#2fb9a4"><img src="${api.face()}" alt=""><p>${WORD[Math.floor(w.ms / 36e5) % WORD.length]}</p></div>${pays + wait + done ? `<ul class=awl>${pays}${wait}${done}</ul>` : ''}<button class="go big" data-a=close>Good to be back</button>`,
    'aw',
  );
}

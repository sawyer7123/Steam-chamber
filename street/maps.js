// The way to the other towns. Asked for by Sawyer, Jan 1, 2027: "How do I go see the other maps?", and then: zoom out to a globe (globe.js).
// The page with the four towns in here is what you get when the globe can't be drawn or its pictures can't be fetched.
// Every town keeps its own base, each in its own save (towns.js), so nothing is lost by looking round.
import { SHOWN, TOWNS, id, go, tour } from './towns.js';
let G; // game.js
export const init = (g) => (G = g);
const middle = (t, s) => {
  // the middle of the map your base in that town stands on, in metres from the town's own zero
  const c = t.city,
    q = (c && s?.sq) || c?.at;
  return c ? [c.gx + (q[0] + 0.5) * 2048, c.gy + (q[1] + 0.5) * 2048] : [0, 0];
};
const base = (t) => {
  // your base in that town, or null
  try {
    const s = JSON.parse(localStorage.getItem(t.save)),
      h = s.home >= 0 && s.b.find((b) => b.k === 'hq'),
      o = middle(t, s);
    return h ? { l: Math.max(1, h.l | 0), n: s.took.length + 1, o, at: Array.isArray(s.at) ? [s.at[0] + o[0], s.at[1] + o[1]] : o } : null;
  } catch {
    return null;
  }
};
let globe = null;
export const isOn = () => !!globe && globe.isOn();
const get = async () => {
  if (!globe) {
    globe = await import('./globe.js');
    globe.init({
      base,
      ui: (n) => G.ui(n),
      go: (k) => (G.save(), base(TOWNS[k]) ? go(k) : tour(k)),
      land: (k) => base(TOWNS[k])?.o || [0, 0], // where the globe comes down in another town: over your part of it, or downtown
      own: (k) => {
        const b = base(TOWNS[k]);
        return b && { l: b.l, x: b.at[0], y: b.at[1] };
      },
      view: () => G.view(),
      people: () => G.people(),
      town: (ask) => G.town(ask),
      meet: (q) => G.meet(q),
    });
  }
  return globe;
};
export const warm = () => get().then((g) => g.warm()).catch(() => {});
export async function open(hand = false) {
  // hand: you pulled the town map out further than it goes, so we go on from there. Otherwise we fly up
  if (isOn()) return;
  const quiet = hand;
  try {
    await get();
    G.here();
    if (await globe.open(hand)) return;
  } catch (e) {
    console.warn(e);
  }
  if (!quiet) page();
}
function page() {
  G.card(
    'World map',
    `<div class=mps>${SHOWN.map((k) => [k, TOWNS[k]])
      .map(([k, t]) => {
        const b = base(t),
          here = k === id;
        return `<button class="mpc ${here ? 'on' : ''}" data-a=map-go data-k=${k}><img src="map-${k}.webp" alt="" width=300 height=190><b class=t>${t.name}</b><small>${b ? `House level ${b.l}, ${b.n} street${b.n > 1 ? 's' : ''}` : 'No base yet'}</small><span class=t>${here ? 'You are here' : b ? 'Go to my base' : 'Look around'}</span></button>`;
      })
      .join('')}</div><p>Every town keeps its own base, and it waits for you while you are away. The first visit to a town needs a signal.</p>`,
    'mp',
  );
}
export function click(k) {
  if (k === id) return G.here();
  G.save();
  if (!(base(TOWNS[k]) ? go(k) : tour(k))) G.toast('That did not work. This browser keeps nothing in a private window.');
}

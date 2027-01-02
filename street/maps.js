// The four towns on one page: where you have a base, where you are, and a way over there. Asked for by Sawyer, Jan 1, 2027: "How do I go see the other maps?"
// Every town keeps its own base, each in its own save (towns.js), so nothing is lost by looking round.
import { TOWNS, id, go, tour } from './towns.js';
let G; // game.js
export const init = (g) => (G = g);
const base = (t) => {
  // your base in that town, or null
  try {
    const s = JSON.parse(localStorage.getItem(t.save)),
      h = s.home >= 0 && s.b.find((b) => b.k === 'hq');
    return h ? { l: Math.max(1, h.l | 0), n: s.took.length + 1 } : null;
  } catch {
    return null;
  }
};
export function open() {
  G.card(
    'Other maps',
    `<div class=mps>${Object.entries(TOWNS)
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

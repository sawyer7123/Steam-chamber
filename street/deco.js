// What fills the rest of your block, the way Clash fills a village: builder huts, and decorations that raiders walk straight past.
// From Clash: up to five builder's huts, 250 health each, one level. Decorations have no health, never shoot, never block and do not count toward the stars.
// The number of guns still comes from your house level alone, so a full block is richer to look at and to raid, never harder than Clash makes it.
// OURS: which decorations, their prices and how many of each, and huts coming two at a time with your house.
import { B, COUNT } from './clash.js';
export const DECO = {
  park: ['Fire pit', 'Trees, benches and a fire. Somewhere to sit between raids.', 100, 2],
  bins: ['Grain bins', 'Three steel bins, straight off a farm.', 500, 2],
  fleet: ['Truck row', 'The neighbours’ pickups, washed and lined up.', 1000, 2],
  light: ['Floodlight', 'Lights up the whole corner at night.', 1500, 3],
  rig: ['Old derrick', 'A wooden oil derrick from the first boom.', 5000, 1],
  stakes: ['Border markers', 'The four big red survey stakes that mark the Alberta and Saskatchewan line.', 20000, 1],
};
const HUTS = [2, 2, 3, 4, 5, 5];
B.hut = { pay: 'oil', L: [[250, 10, 250, 0, 1]] };
for (const k in DECO) B[k] = { pay: 'cash', L: [[DECO[k][2], 0, 0, 0, 1]] };
for (let h = 1; h <= 6; h++) {
  COUNT[h].hut = HUTS[h - 1];
  for (const k in DECO) COUNT[h][k] = k === 'rig' || k === 'stakes' ? (h > 2 ? 1 : 0) : Math.min(DECO[k][3], Math.ceil(h / 2));
}

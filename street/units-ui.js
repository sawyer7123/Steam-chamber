// The fighter screens: what each one is good at, in pictures and bars. Words and pictures only; every number comes from clash.js and rules.js.
import * as R from './rules.js';
import { pc } from './desk.js';
const C = { hp: '#4fae3f', dmg: '#ef6a12', heal: '#35b56a', spd: '#3b8df0', rng: '#8a7ae0', arm: '#8b949e' };
// [picture, words]: one squad it is good against first, then buildings
const GOOD = {
  goon: [
    ['@pirate', 'Too many shotguns to drive into'],
    ['cannon', 'One shell at a time cannot stop a crowd'],
    ['shop', 'Anything outside the walls'],
  ],
  sparky: [
    ['@drone', 'Shoots them out of the sky'],
    ['fence', 'Shoots right over walls'],
    ['vault', 'Wears down big buildings from far away'],
  ],
  ice: [
    ['@goon', 'Bullets bounce off'],
    ['mg', 'Bullets bounce off'],
    ['tower', 'Bullets bounce off'],
  ],
  wb: [['fence', 'Blows a hole wide enough for everyone']],
  pirate: [
    ['@sparky', 'Runs them down'],
    ['vault', 'Double damage'],
    ['shop', 'Double damage'],
  ],
  drone: [
    ['@ice', 'Trucks cannot shoot up'],
    ['cannon', 'Cannot shoot up'],
    ['fence', 'Flies over it'],
  ],
  rocket: [
    ['@ice', 'Goes right through armour'],
    ['hq', 'Big buildings fall fast'],
    ['yard', 'The blast hurts whatever is next door too'],
  ],
  medic: [
    ['@ice', 'Keeps the tough ones rolling'],
    ['@goon', 'Gets the fallen back on their feet'],
  ],
};
const BAD = {
  goon: [
    ['@ice', 'Shotguns hardly scratch it'],
    ['coil', 'One shell hits the whole crowd'],
    ['mg', 'Mows down crowds'],
  ],
  sparky: [
    ['@pirate', 'Gets run over'],
    ['tower', 'Shoots farther than they do'],
    ['coil', 'Too slow to get out of the way'],
  ],
  ice: [
    ['@rocket', 'Goes right through the armour'],
    ['cannon', 'So do shells'],
    ['spikes', 'Stuck on the spot'],
  ],
  wb: [
    ['@sparky', 'Gets picked off on the way in'],
    ['tower', 'Gets picked off on the way in'],
    ['cannon', 'A few hits and they are down'],
  ],
  pirate: [
    ['@goon', 'Drives into a wall of shotguns'],
    ['cannon', 'A few hits and they are down'],
    ['fence', 'Has to break through first'],
  ],
  drone: [
    ['@sparky', 'Shoots them out of the sky'],
    ['tower', 'Can shoot up'],
    ['mg', 'Shreds them'],
  ],
  rocket: [
    ['@pirate', 'Gets run over'],
    ['cannon', 'A few hits and they are down'],
    ['coil', 'Too slow to dodge a shell'],
  ],
  medic: [
    ['@pirate', 'Gets run over'],
    ['tower', 'Easy to pick off'],
    ['@drone', 'Cannot fix drones, they are too high up'],
  ],
};
export const GOES = {
  goon: ['Whatever is closest', 'shop'],
  sparky: ['Whatever is closest', 'shop'],
  ice: ['Guns first', 'cannon'],
  wb: ['Walls', 'fence'],
  pirate: ['Cash and oil', 'vault'],
  drone: ['Whatever is closest', 'shop'],
  rocket: ['Whatever is closest', 'hq'],
  medic: ['Your hurt crew', '@goon'],
};
const JOB = {
  goon: 'The crowd',
  sparky: 'Long range',
  ice: 'Takes the hits',
  wb: 'Opens walls',
  pirate: 'Grabs the loot',
  drone: 'Flies',
  rocket: 'Heavy damage',
  medic: 'Heals',
};
const speed = (v) => (v >= 4 ? 'Very fast' : v >= 3 ? 'Fast' : v >= 2.2 ? 'Normal' : v >= 2 ? 'Slow' : 'Very slow');
const curve = (v, m) => Math.round(100 * Math.min(1, Math.sqrt(v / m))); // health runs from 10 to 120 for the same room, so the bars are drawn on a gentler scale
const BARS = (k, g, w = 1) => {
  // one squad next to another. w = how strong your squads are; the bars look the same at any strength
  const T = R.T[k],
    hp = R.HP(k, g) / T.room,
    hit = R.HIT(k, g) / T.room,
    n = (v) => Math.round(v * w).toLocaleString('en-CA');
  return [
    ['Health', n(hp), curve(hp, 120), C.hp],
    k === 'medic'
      ? ['Heals a second', n(hit), curve(hit, 8), C.heal]
      : k === 'wb'
        ? ['Damage to a wall', n(hit * 40), curve(hit, 13), C.dmg]
        : ['Damage a second', n(hit), curve(hit, 23), C.dmg],
    ['Speed', speed(T.speed), (100 * T.speed) / 4, C.spd],
    k === 'wb' ? ['Range', 'Touching', 4, C.rng] : ['Range', `${T.range} tile${T.range === 1 ? '' : 's'}`, (100 * T.range) / 6, C.rng],
    ['Armour', T.armour ? `Stops ${Math.round(T.armour * 100)}% of bullets` : 'None', 100 * T.armour, C.arm],
  ];
};
export const mini = (k, g) =>
  `<div class=mini>${BARS(k, g)
    .map(([n, , w, c]) => `<span>${n.split(' ')[0]}</span><i><b style="width:${w}%;background:${c}"></b></i>`)
    .join('')}</div>`;
export const job = (k) => JOB[k];
const vs = (L, g, cls) =>
  L.filter((q) => q[0][0] === '@' || q[0] === 'fence' || R.B[q[0]])
    .slice(0, 3)
    .map(([p, t]) => {
      const q = p;
      return `<div class=${cls}>${pc(q, q[0] === '@' ? g : 3, q[0] === '@' ? 0 : 1)}<b>${q[0] === '@' ? R.crowdName(q.slice(1), g) : p === 'fence' ? 'Walls' : p === 'hq' ? 'Their house' : R.NAME[p]}</b><small>${t}</small></div>`;
    })
    .join('');
export function reachStrip(k, g) {
  // everyone lined up at the distance they really shoot from
  const seen = [],
    L = Object.keys(R.CREW).filter((q) => q !== 'wb' && q !== 'medic');
  return `<div class=reach><div class=bldg>${pc('hq', 3, 1)}</div><div class=lane>${[0, 1, 2, 3, 4, 5, 6].map((n) => `<i style="left:${(n / 6.6) * 100}%"><u>${n || ''}</u></i>`).join('')}${L.map(
    (q) => {
      const x = R.T[q].range,
        n = 1 + seen.filter((v) => Math.abs(v - x) < 0.8).length;
      seen.push(x);
      return `<span class="${q === k ? 'on' : ''}" style="left:${(x / 6.6) * 100}%;bottom:${20 + (n - 1) * 42}px">${pc('@' + q, g)}</span>`;
    },
  ).join('')}</div></div>`;
}
export function whoCard(s, k) {
  const T = R.T[k],
    g = R.gear(s),
    w = Math.round(R.worth(s, R.hq(s))) || 3,
    n = (v) => Math.round((v * w) / T.room).toLocaleString('en-CA'),
    [goes, gp] = GOES[k];
  return `<div class="who u8"><div class=upic>${pc('@' + k, g)}<b class=t>${JOB[k]}</b></div><div>${BARS(k, g, w)
    .map(([n, v, w, c]) => `<div class=st><span>${n}</span><b>${v}</b><div><i style="width:${w}%;background:${c}"></i></div></div>`)
    .join(
      '',
    )}</div></div><p><b>${R.MEN[k] > 1 ? `A squad is ${R.MEN[k]} of them, sharing this health. They fall one by one as it runs down.` : 'One big machine, a squad on its own.'}</b> ${R.CREW[k].say}</p><div class="facts u8f"><div>${pc(gp, gp[0] === '@' ? g : 3, gp[0] === '@' ? 0 : 1)}<span><small>Goes for</small>${goes}</span></div><div><b class="t rm">${R.MEN[k]}</b><span><small>In one squad</small>${R.NERVE[k] === 0 ? 'Nothing scares them' : R.NERVE[k] < 0.6 ? 'Hard to scare off' : R.NERVE[k] < 1.02 ? 'Steady under fire' : 'Runs when it gets hot'}</span></div></div>
<h3 class=okh>${k === 'medic' ? 'Best next to' : 'Strong against'}</h3><div class="foes three vs">${vs(GOOD[k], g, 'ok')}</div><h3 class=noh>Weak against</h3><div class="foes three vs">${vs(BAD[k], g, 'bad')}</div>
<h3>How far each one shoots</h3>${reachStrip(k, g)}<p class=key2>In tiles. A lookout tower reaches ${R.RANGE.tower} and a cannon ${R.RANGE.cannon}, measured from the middle of the gun.</p>
<h3>Better gear as your armoury grows</h3><div class="foes three">${[0, 1, 2]
    .filter((l) => l === 2 || R.KITS[l + 1] > T.need)
    .map(
      (l) =>
        `<div class="${l === g ? 'on' : ''}">${pc('@' + k, l)}<b>${R.TOWN.lloyd[k][l]}</b><small>Armoury level ${Math.max(R.KITS[l], T.need)}<br>${n(R.HP(k, l))} health, ${k === 'medic' ? `heals ${n(R.HIT(k, l))}` : k === 'wb' ? `${n(R.HIT(k, l) * 40)} to a wall` : `${n(R.HIT(k, l))} damage`}</small></div>`,
    )
    .join('')}</div><button class="go big" data-a=army>Back to my army</button>`;
}

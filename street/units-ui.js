// The fighter screens: what each one is good at, in pictures and bars. Words and pictures only; every number comes from clash.js and rules.js.
import * as R from './rules.js';
import { pc } from './desk.js';
const C = { hp: '#4fae3f', dmg: '#ef6a12', heal: '#35b56a', spd: '#3b8df0', rng: '#8a7ae0', arm: '#8b949e' };
// [picture, words]. Anything the game does not have yet is left out
const GOOD = {
  goon: [
    ['cannon', 'Hits one person at a time, so a crowd wears it down'],
    ['shop', 'Anything standing outside the walls'],
  ],
  sparky: [
    ['fence', 'Shoots right over walls'],
    ['vault', 'Wears down big buildings from far away'],
  ],
  ice: [
    ['tower', 'Bullets bounce off'],
    ['mg', 'Bullets bounce off'],
    ['coil', 'Too tough for one shell'],
  ],
  wb: [['fence', 'Blows a hole wide enough for everyone']],
  pirate: [
    ['vault', 'Double damage'],
    ['shop', 'Double damage'],
    ['pump', 'Double damage'],
  ],
  drone: [
    ['cannon', 'Cannot shoot up'],
    ['coil', 'Cannot shoot up'],
    ['fence', 'Flies over it'],
  ],
  rocket: [
    ['hq', 'Big buildings fall fast'],
    ['fence', 'Shoots over walls'],
    ['yard', 'The blast hurts whatever is next door too'],
  ],
  medic: [
    ['@ice', 'Keeps the tough ones rolling'],
    ['@goon', 'Heals everyone standing close'],
  ],
};
const BAD = {
  goon: [
    ['coil', 'One shell hits the whole crowd'],
    ['mg', 'Mows down crowds'],
    ['fence', 'Has to break through first'],
  ],
  sparky: [
    ['tower', 'Shoots farther than they do'],
    ['coil', 'One hit and they are down'],
  ],
  ice: [
    ['cannon', 'Shells go right through armour'],
    ['fence', 'Slow to break a wall'],
  ],
  wb: [
    ['tower', 'Gets picked off on the way in'],
    ['cannon', 'One hit and they are down'],
  ],
  pirate: [
    ['cannon', 'One hit and they are down'],
    ['coil', 'One hit and they are down'],
    ['fence', 'Has to break through first'],
  ],
  drone: [
    ['tower', 'Can shoot them down'],
    ['mg', 'Shreds them'],
  ],
  rocket: [
    ['cannon', 'One or two hits and they are down'],
    ['coil', 'Too slow to dodge a shell'],
  ],
  medic: [
    ['tower', 'Easy to pick off'],
    ['drone', 'Cannot fix drones, they are too high up', '@drone'],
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
const curve = (v, m) => Math.round(100 * Math.min(1, Math.sqrt(v / m))); // health runs from 20 to 600, so the bars are drawn on a gentler scale
const BARS = (k, g) => {
  const T = R.T[k],
    top = Object.keys(R.T).reduce((m, q) => Math.max(m, q === 'medic' ? 0 : R.HIT(q, 2)), 1);
  return [
    ['Health', R.HP(k, g), curve(R.HP(k, g), 600), C.hp],
    k === 'medic'
      ? ['Heals a second', R.HIT(k, g), curve(R.HIT(k, g), 15), C.heal]
      : k === 'wb'
        ? ['Damage to a wall', R.HIT(k, g) * 40, curve(R.HIT(k, g), 25), C.dmg]
        : ['Damage a second', R.HIT(k, g), curve(R.HIT(k, g), top), C.dmg],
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
  L.filter((q) => q[0][0] === '@' || q[2] || q[0] === 'fence' || R.B[q[0]])
    .slice(0, 3)
    .map(([p, t, pic]) => {
      const q = pic || p;
      return `<div class=${cls}>${pc(q, q[0] === '@' ? g : 3, q[0] === '@' ? 0 : 1)}<b>${q[0] === '@' ? R.TOWN.lloyd[q.slice(1)][g] : p === 'fence' ? 'Walls' : p === 'hq' ? 'Their house' : R.NAME[p]}</b><small>${t}</small></div>`;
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
    [goes, gp] = GOES[k];
  return `<div class="who u8"><div class=upic>${pc('@' + k, g)}<b class=t>${JOB[k]}</b></div><div>${BARS(k, g)
    .map(([n, v, w, c]) => `<div class=st><span>${n}</span><b>${v}</b><div><i style="width:${w}%;background:${c}"></i></div></div>`)
    .join(
      '',
    )}</div></div><p><b>${R.MEN[k] > 1 ? `One unit is ${R.MEN[k]} of them, sharing this health. They fall one by one as it runs down.` : 'One big unit on its own.'}</b> ${R.CREW[k].say}</p><div class="facts u8f"><div>${pc(gp, gp[0] === '@' ? g : 3, gp[0] === '@' ? 0 : 1)}<span><small>Goes for</small>${goes}</span></div><div><b class="t rm">${T.room}</b><span><small>Takes up</small>${T.room} room in your camp</span></div></div>
<h3 class=okh>${k === 'medic' ? 'Best next to' : 'Strong against'}</h3><div class="foes three vs">${vs(GOOD[k], g, 'ok')}</div><h3 class=noh>Weak against</h3><div class="foes three vs">${vs(BAD[k], g, 'bad')}</div>
<h3>How far each one shoots</h3>${reachStrip(k, g)}<p class=key2>In tiles. A lookout tower reaches ${R.RANGE.tower} and a cannon ${R.RANGE.cannon}, measured from the middle of the gun.</p>
<h3>Better gear as your armoury grows</h3><div class="foes three">${[0, 1, 2]
    .filter((l) => l === 2 || R.KITS[l + 1] > T.need)
    .map(
      (l) =>
        `<div class="${l === g ? 'on' : ''}">${pc('@' + k, l)}<b>${R.TOWN.lloyd[k][l]}</b><small>Armoury level ${Math.max(R.KITS[l], T.need)}<br>${R.HP(k, l)} health, ${k === 'medic' ? `heals ${R.HIT(k, l)}` : k === 'wb' ? `${R.HIT(k, l) * 40} to a wall` : `${R.HIT(k, l)} damage`}</small></div>`,
    )
    .join('')}</div><button class="go big" data-a=army>Back to my army</button>`;
}

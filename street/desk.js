// The building screen: the real building up close on the map, every level to look through, and what each one changes.
import { cam, lim } from './map.js';
import * as R from './rules.js';
import * as D from './base.js';
import { I } from './icons.js';
const n0 = (v) => Math.floor(v).toLocaleString('en-CA'),
  n1 = (v) => (v % 1 && v < 20 ? v.toFixed(1) : n0(v)),
  box = document.getElementById('desk'),
  W = window.pcw;
const pend = [];
let busy = 0;
export const pc = (kind, l, o = 0) => {
  const u = D.seen(kind, l, o);
  return `<img class=pc alt="" ${u ? `src="${u}"` : `data-p="${kind}|${l}|${o}"`}>`;
}; // a picture that fills in a moment later, one a frame, so nothing stalls
export function fill() {
  if (busy) return;
  busy = 1;
  const go = () => {
    const e = document.querySelector('img[data-p]');
    if (!e) {
      busy = 0;
      return;
    }
    const [k, l, o] = e.dataset.p.split('|');
    e.src = D.pic(k, +l, +o);
    delete e.dataset.p;
    requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}
const LOOK = {
  hq: [
    'A small bungalow with a fire pit out back.',
    'A longer house with a garage and a porch.',
    'Two floors, with sandbags in the front yard.',
    'Stone walls and its first guard tower.',
    'A concrete stronghold with two guard towers.',
    'Four guard towers, a radar dish and gold trim.',
  ],
  shop: [
    'A fruit stand under a striped awning.',
    'A cedar cabin with a proper porch.',
    'A brick corner store with parking.',
    'Now it sells gas too.',
    'A second floor and a lit sign on top.',
    'A big box store with its own delivery truck.',
    'Three floors with balconies and a green roof.',
    'A blue glass tower of a store.',
    'A black department store with a lit tower.',
    'A brick landmark with a gold clock. Biggest store in town.',
  ],
  pump: [
    'One rusty pumpjack in the dirt.',
    'A bigger pumpjack on a timber deck, with a tank.',
    'A tall blue pumpjack and two tanks.',
    'Two pumpjacks working side by side.',
    'Two green pumpjacks on concrete, with a flare.',
    'A red derrick joins in.',
    'Three blue pumpjacks in a row.',
    'Two tall derricks and a pumpjack.',
    'A steam plant with three stacks.',
    'A whole refinery with gold pumpjacks.',
  ],
  vault: [
    'A wooden crate of cash.',
    'A bigger crate with iron straps.',
    'A steel container, packed full.',
    'Brick walls and a real vault door.',
    'Stone walls with heavy corners.',
    'A bank front with white columns.',
    'Army green, with four corner posts.',
    'Blue steel with four guard towers.',
    'Black steel with spikes.',
    'Thick concrete, gold trim and four big towers.',
  ],
  tank: [
    'One rusty tank.',
    'Two tanks on a timber deck.',
    'Three white tanks.',
    'Four red tanks with stairs.',
    'One giant tank inside a ring of stone.',
    'A huge green tank and a smaller one.',
    'A round pressure tank on steel legs.',
    'Two blue round tanks on steel.',
    'A black armoured dome with spikes.',
    'The biggest round tank in town, on gold legs.',
  ],
  yard: [
    'A fire and two tents.',
    'A camper trailer, and supper on the spit.',
    'A long red-roofed bunkhouse.',
    'Three army tents and sandbags.',
    'Army huts, camouflage nets and concrete.',
    'A steel base with its own guard tower.',
  ],
  barracks: [
    'A shed with a few rifles and a target.',
    'A house with a rifle rack out front.',
    'A big timber lodge.',
    'An army hut stacked with crates.',
    'A stone armoury with a solid roof.',
    'Blue steel, with a lookout beside it.',
    'A bunker with rocket racks on both sides.',
    'An army green fortress with gold trim.',
  ],
  tower: [
    'Four posts and a platform.',
    'Taller, with a rail to hide behind.',
    'A roof overhead and concrete feet.',
    'Stone feet and a flag.',
    'A stone room at the bottom.',
    'A solid stone tower.',
    'A dark steel tower with four guard posts.',
  ],
  coil: [
    'A cut-down pipe on a timber deck.',
    'A cast iron mortar behind sandbags.',
    'A big army mortar in a ring of concrete.',
    'A huge mortar with gold bands on a turning steel base.',
  ],
  cannon: [
    'A welded pipe on farm wheels. Enough to scare off a few raiders.',
    'A proper iron cannon behind a full ring of sandbags.',
    'An army field gun with a steel shield, posts and wire.',
    'A long howitzer on a concrete ring.',
    'An armoured turret with two barrels and its own ammo bunker.',
    'One huge gun in a ring of spiked steel.',
    'Twin white and gold guns on a concrete fort.',
  ],
  mg: [
    'One old machine gun behind sandbags, with a tarp for the rain.',
    'Two guns bolted to the deck of a farm truck.',
    'Twin guns and a steel shield inside a concrete ring.',
    'Four barrels in a steel turret with gold trim.',
  ],
  hid: [
    'A dirt pit under two steel doors, with one gun on a lift.',
    'A concrete pit with a twin gun and warning stripes.',
    'Dark steel and gold, with one huge gun that rises out of the lawn.',
  ],
  mine: [
    'One propane tank, buried shallow.',
    'Three tanks on boards, wired together.',
    'Six red drums and a timer.',
    'A proper army charge. Nobody small walks away from it.',
    'The big one, in gold and steel, with drums packed around it.',
  ],
  spikes: ['Sharpened poles under branches and leaves.', 'Steel bars set in concrete.', 'Rows of steel teeth that stop a tank.'],
};
const time = (s) =>
  !s
    ? 'Right away'
    : s < 60
      ? `${s}s`
      : s < 3600
        ? `${Math.round(s / 60)}m`
        : s < 86400
          ? `${+(s / 3600).toFixed(1)}h`
          : `${+(s / 86400).toFixed(1)}d`;
export const reachOf = (k, l, q, c = [255, 225, 110]) => {
  // circles for the ground: how far a gun reaches (blue = too close for a mortar), or what sets a trap off (and orange = how far it blows)
  const g = R.GUN[k],
    t = R.TRAP[k],
    at = (r, c2 = c) => ({ x: q.x, y: q.y, r: r * R.TILE, c: c2 });
  if (g) return [at(g.range * R.plus(q)), ...(g.min ? [at(g.min, [120, 220, 255])] : [])];
  return t ? [at(t.near), ...(t.splash ? [at(t.splash[Math.max(1, l) - 1], [255, 120, 60])] : [])] : [];
};
const levelOf = (k, l) => Math.min(6, Math.max(1, R.row(k, l)[4])), // the house level a gun of this level belongs to
  bite = (l) => Math.round(Math.min(75, (100 * R.TRAP.spikes.takes[l - 1]) / R.WORTH[levelOf('spikes', l) - 1]));
function stats(k, l) {
  const r = R.row(k, l),
    bo = desk && desk.b.k === k ? desk.b.bo : null, // on a bonus lot the bars show what it really gives
    o = [];
  if (r[3]) o.push([R.TRAP[k] ? 'Damage to everyone near it' : 'Damage a second', r[3], '#ef6a12']);
  if (r[2]) o.push(['Health', r[2], '#d2382e']);
  if (k === 'mine') o.push(['Blast reaches', R.TRAP.mine.splash[l - 1], '#3b8df0', ' tiles']);
  if (k === 'spikes') o.push(['Damage to a truck or quads', bite(l), '#ef6a12', '%']);
  if (R.RANGE[k]) o.push(['Range', Math.round(R.reach({ k, bo })), '#3b8df0', ' tiles']);
  if (k === 'shop' || k === 'pump')
    o.push([`${k === 'shop' ? 'Cash' : 'Oil'} an hour`, R.rate({ l, bo }), '#e8a917'], ['Holds', R.full({ l, bo }), '#8a7ae0']);
  if (k === 'vault' || k === 'tank')
    o.push([`Extra ${k === 'vault' ? 'cash' : 'oil'} you can keep`, Math.round(R.HOLD[l - 1] * R.plus({ bo })), '#e8a917']);
  if (k === 'yard') o.push(['Squads you can take', R.SLOTS[l - 1], '#e8a917'], ['Strength for your squads', R.ROOM[l - 1], '#d9402c']);
  return o;
}
const TYPE = {
  bullet: ['Bullets', 'Armour blunts them'],
  shell: ['Shells', 'Go through armour'],
  blast: ['Blast', 'Hits everyone around'],
};
function fights(k, l, now) {
  // what a gun or a trap does to each raider, what it is, who it beats and who beats it
  const g = R.GUN[k],
    t = R.TRAP[k],
    r = R.row(k, l),
    G = R.tier(r[4]),
    [good, bad] = R.versus(k),
    who = (L, c) =>
      `<div class="gvs ${c}">${L.map(([q, w]) => `<div>${pc('@' + q, G, 1)}<span><b>${R.crowdName(q, G)}</b><small>${w}</small></span></div>`).join('')}</div>`,
    card = (q) => {
      const T = R.T[q],
        w = R.WORTH[levelOf(k, l) - 1], // one squad of a street of that level
        hp = (R.HP(q, G) * w) / T.room,
        hit = r[3] * (g ? g.gap : 1) * (g && g.type === 'bullet' ? 1 - (T.armour || 0) : 1) * ((g || t).type === 'blast' ? R.crowd({ k: q, w }) : 1),
        no = T.air && !(g && g.air),
        say = no
          ? 'Cannot hit it'
          : k === 'spikes'
            ? R.wheels(q)
              ? `Loses ${bite(l)}%`
              : 'Walks past'
            : t
              ? hit < hp
                ? `Loses ${Math.round((100 * hit) / hp)}%`
                : 'One blast'
              : `${Math.max(1, Math.round(Math.ceil(hp / hit) * g.gap))} s`;
      return `<div class="${no ? 'no' : ''}">${pc('@' + q, G, 1)}<b>${say}</b><small>${R.crowdName(q, G)}</small></div>`;
    },
    fact = (a, b) => `<div><small>${a}</small>${b}</div>`;
  return `<h3>Good against</h3>${who(good, 'up')}<h3>Watch out for</h3>${who(bad, 'dn')}<h3>${t ? 'What it does to a squad' : `How long a squad lasts${l === now ? '' : ` against level ${l}`}`}</h3><div class=foes>${[
    'goon',
    'sparky',
    'ice',
    'pirate',
    'rocket',
    'medic',
    'drone',
  ]
    .filter((q) => R.T[q] && R.CREW[q])
    .map(card)
    .join('')}</div><div class=facts>${
    g
      ? fact(TYPE[g.type][0], TYPE[g.type][1]) +
        fact('One shot every', `${g.gap} s`) +
        fact('Can hit', g.air ? 'Ground and air' : 'Ground only') +
        fact(
          g.min ? 'Blind spot' : g.wake ? 'Wakes up at' : 'Picks',
          g.min ? `Closer than ${g.min} tiles` : g.wake ? `${g.wake} tiles, or when half the street is gone` : 'Whoever is closest',
        )
      : fact('Goes off', k === 'mine' ? 'When anyone walks over it' : 'When wheels roll over it') +
        fact('Seen by raiders', 'Not until it goes off') +
        fact('Used up', 'Once a raid, then ready again') +
        fact('Can hit', 'Ground only')
  }</div>`;
}
function gives(k, l) {
  // what this level opens
  const o = [];
  if (k === 'hq') {
    const a = R.COUNT[Math.min(6, l)],
      b = R.COUNT[l - 1] || {};
    for (const q of R.ORDER)
      if (q !== 'hq' && a[q] > (b[q] || 0)) o.push([pc(q, 1), `${b[q] ? '+' : ''}${a[q] - (b[q] || 0)} ${R.NAME[q]}`]);
    for (const q of R.ORDER)
      if (q !== 'hq') {
        const m = R.B[q].L.filter((r) => r[4] === l).length,
          top = R.B[q].L.filter((r) => r[4] <= l).length;
        if (m && l > 1 && b[q]) o.push([pc(q, top), `${R.NAME[q]} to level ${top}`]);
      }
  }
  if (k === 'barracks') {
    for (const q in R.CREW) if (R.T[q].need === l) o.push([pc('@' + q, R.kit(l)), R.TOWN.lloyd[q][R.kit(l)]]);
    if (l > 1 && R.kit(l) !== R.kit(l - 1))
      for (const q in R.CREW) if (R.T[q].need < l) o.push([pc('@' + q, R.kit(l)), R.TOWN.lloyd[q][R.kit(l)]]);
  }
  return o;
}
const left = (b) => {
  const T = b.end - b.from,
    z = b.end - Date.now();
  return `Being built, ${time(Math.max(0, Math.ceil(z / 1000)))} left<div class=time><i style="width:${Math.max(0, Math.min(100, Math.round((100 * (T - z)) / T)))}%"></i></div>`;
};
export const wait = (e, b) => {
  e.innerHTML = left(b);
}; // only the clock changes, so taps are never lost
export let desk = null;
let X = null;
export function openDesk(b, api) {
  X = api;
  const q = D.place(X.s().home, b.lot),
    f = ((q.a + 90) * Math.PI) / 180,
    a = Math.atan2(-Math.cos(f), -Math.sin(f));
  desk = {
    b,
    l: Math.max(1, b.l),
    q,
    a: cam.a + Math.atan2(Math.sin(a + 0.45 - cam.a), Math.cos(a + 0.45 - cam.a)),
    wide: false,
    was: { x: cam.x, y: cam.y, d: cam.d, a: cam.a },
  };
  lim.min = R.TRAP[b.k] ? 40 : 60;
  box.hidden = false;
  look();
  draw();
  X.paint();
  const on = box.querySelector('.lvb.on');
  on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
}
export function closeDesk(stay) {
  if (!desk) return;
  const w = desk.was;
  desk = null;
  box.hidden = true;
  box.innerHTML = '';
  D.reach([]);
  if (!stay) Object.assign(W.goal, w);
  W.goal.a = w.a;
  setTimeout(
    () => {
      if (!desk) lim.min = 170;
    },
    stay ? 0 : 900,
  );
  X.paint();
  W.redraw();
}
function look() {
  const { q, a } = desk,
    ph = innerWidth < 700,
    near = R.TRAP[desk.b.k] ? 0.5 : 1,
    d = desk.wide ? (ph ? 640 : 400) * (near < 1 ? 0.4 : 1) : (ph ? 125 : 100) * near,
    up = ph ? (desk.wide ? 0.21 : 0.25) : 0.02,
    rt = ph ? 0 : 0.17,
    s = Math.sin(a),
    c = Math.cos(a);
  Object.assign(W.goal, { x: q.x - s * up * d + c * rt * d, y: q.y - c * up * d - s * rt * d, d, a });
  D.reach(desk.wide ? reachOf(desk.b.k, desk.l, { ...q, bo: desk.b.bo }) : []);
  W.redraw();
}
export function draw() {
  if (!desk) return;
  const s = X.s(),
    { b, l } = desk,
    k = b.k,
    L = R.B[k].L,
    max = L.length,
    now = b.l,
    r = L[l - 1],
    next = now + 1,
    up = l > now ? l : l === now && next <= max ? next : 0,
    top = stats(k, max),
    A = stats(k, l > now && now ? now : l),
    G = up ? stats(k, up) : A,
    g = gives(k, up || l),
    house = R.hq(s),
    pay = R.B[k].pay,
    ur = up && L[up - 1],
    strip = box.querySelector('.strip'),
    sx = strip ? strip.scrollLeft : 0,
    body = box.querySelector('.db'),
    sy = body ? body.scrollTop : 0;
  const tick = (ok, t) => `<span class="rq ${ok ? 'ok' : ''}">${ok ? '✓' : '✕'} ${t}</span>`;
  let act = '';
  if (b.end) act = `<div class=dnow>${left(b)}</div>`;
  else if (s.test)
    act =
      l === now
        ? `<div class=dnow>This is what you have. Tap another level to try it.</div>`
        : `<button class="go big" data-d=set>Set to level ${l}<small>Free in test mode</small></button>`;
  else if (!up) act = `<div class=dnow>${l === max ? 'Top level. Nothing beats it.' : `You are past this. Yours is level ${now}.`}</div>`;
  else if (up > next) act = `<div class=dnow>Get level ${next} first.</div>`;
  else {
    const w = R.why(s, k, b),
      h = ur[4] <= house || k === 'hq',
      m = s[pay] >= ur[0],
      f = R.builders(s) > 0;
    act = `<div class=rqs>${k === 'hq' ? '' : tick(h, `House level ${ur[4]}`)}${tick(m, `${n0(ur[0])} ${pay}`)}${tick(f, 'Builder free')}</div>${!h ? `<button class="go red big" data-d=house>Go to your house<small>It needs level ${ur[4]} first</small></button>` : `<button class="go big" data-d=up ${w ? 'disabled' : ''}>Upgrade to level ${up}<small>${I[pay]}${n0(ur[0])} &nbsp; ${time(ur[1])}</small></button>${w ? `<div class=dwhy>${w}</div>` : ''}`}`;
  }
  const foe = R.guard(k) ? fights(k, l, now) : '';
  box.innerHTML = `<div class=spin></div><div class=plate2><b class=t>${R.NAME[k]}</b><span class=t>Level ${l} of ${max}${l === now ? ', yours' : ''}</span></div><button class="x dx" data-d=close aria-label="Close">X</button><button class="arr l" data-d=prev aria-label="Lower level" ${l < 2 ? 'disabled' : ''}>‹</button><button class="arr r" data-d=next aria-label="Higher level" ${l >= max ? 'disabled' : ''}>›</button>
<div class=dp><div class="strip ${max < 8 ? 'all' : ''}">${L.map((q, i) => `<button class="lvb ${i + 1 === l ? 'on' : ''}" data-d=lv data-l=${i + 1} aria-label="Level ${i + 1}">${pc(k, i + 1)}<b class=t>${i + 1}</b>${i + 1 === now ? '<u>Yours</u>' : i + 1 < now ? '<u class=dn>✓</u>' : k !== 'hq' && q[4] > house && !s.test ? `<u class=lk>House ${q[4]}</u>` : ''}</button>`).join('')}</div>
<div class=db><p class=lk1>${(LOOK[k] || [])[l - 1] || R.SAY[k]}</p>${X.place ? X.place(b) : ''}${G.map((q, i) => {
    const m = top[i][1],
      v = A[i][1],
      d = q[1] - v;
    return `<div class=st><span>${q[0]}</span><b>${n1(v)}${q[3] || ''}${d > 0 ? ` <em>+${n1(d)}</em>` : ''}</b><div><i style="width:${(100 * v) / m}%;background:${q[2]}"></i>${d > 0 ? `<i class=gain style="width:${(100 * d) / m}%"></i>` : ''}</div></div>`;
  }).join(
    '',
  )}${up ? `<p class=key><i></i>Green is what level ${up} adds.</p>` : ''}${g.length ? `<h3>Level ${up || l} opens</h3><div class=foes>${g.map((q) => `<div>${q[0]}<small>${q[1]}</small></div>`).join('')}</div>` : ''}${foe}</div>
<div class=da>${act}${R.guard(k) ? `<div class=two><button class="go grey" data-d=range>${desk.wide ? 'Look closer' : 'Show its reach'}</button><button class="go red" data-d=fight>${R.TRAP[k] ? 'Raid a base with some' : 'Raid one like it'}</button></div>` : ''}</div></div>`;
  const z = box.querySelector('.strip');
  z.scrollLeft = sx;
  box.querySelector('.db').scrollTop = sy;
  fill();
}
box.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-d]');
  if (!e || !desk) return;
  ev.stopPropagation();
  const a = e.dataset.d,
    { b } = desk,
    s = X.s(),
    go = (l) => {
      desk.l = Math.max(1, Math.min(R.B[b.k].L.length, l));
      if (desk.wide) look();
      X.paint();
      draw();
      const on = box.querySelector('.lvb.on');
      on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    };
  if (a === 'close') {
    closeDesk();
    X.refresh();
  } else if (a === 'prev') go(desk.l - 1);
  else if (a === 'next') go(desk.l + 1);
  else if (a === 'lv') go(+e.dataset.l);
  else if (a === 'range') {
    desk.wide = !desk.wide;
    look();
    draw();
  } else if (a === 'set') {
    b.l = desk.l;
    b.end = 0;
    X.save();
    X.toast(`${R.NAME[b.k]} is now level ${b.l}.`);
    go(b.l);
  } else if (a === 'up') {
    if (R.upgrade(s, b, Date.now())) {
      X.save();
      X.toast('Your builder is on it.');
      go(Math.max(1, b.l));
    } else draw();
  } else if (a === 'house') {
    const h = s.b.find((q) => q.k === 'hq'),
      w = desk.was;
    openDesk(h, X);
    desk.was = w;
  } else if (a === 'fight') {
    const k = b.k,
      l = desk.l;
    closeDesk(true);
    X.practice(k, l);
  }
});
let grab = null;
box.addEventListener('pointerdown', (e) => {
  if (e.target.classList.contains('spin')) {
    grab = e.clientX;
    e.target.setPointerCapture(e.pointerId);
  }
});
box.addEventListener('pointermove', (e) => {
  if (grab === null || !desk) return;
  desk.a += (e.clientX - grab) * 0.008;
  grab = e.clientX;
  look();
});
for (const n of ['pointerup', 'pointercancel'])
  box.addEventListener(n, () => {
    grab = null;
  });
addEventListener('resize', () => desk && look());
addEventListener(
  'keydown',
  (e) => {
    if (!desk) return;
    const k = { ArrowLeft: 'prev', ArrowRight: 'next', Escape: 'close' }[e.key];
    if (k) {
      e.stopImmediatePropagation();
      const q = box.querySelector(`[data-d=${k}]`);
      q && !q.disabled && q.click();
    }
  },
  true,
);

// Postal Code Wars on your street: screens, taps and saving.
import { cam, flyTo, groundAt, hooks, inside, setMood, world } from './map.js';
import * as R from './rules.js';
import * as D from './base.js';
import { I } from './icons.js';
const $ = (id) => document.getElementById(id), KEY = 'pcw-street.v1', esc = (t) => String(t).replace(/[<>&]/g, ''), n0 = (v) => Math.floor(v).toLocaleString('en-CA');
const ui = $('ui'), sheet = $('sheet'), hint = $('hint'); let s, sel = null, placing = null, raid = null, seen = '', drawnKey = '';
const phone = () => { const p = innerWidth < 700; document.body.classList.toggle('ph', p); return p; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); const d = new Date().toISOString().slice(0, 10); if (localStorage.getItem(KEY + '.day') !== d) { localStorage.setItem(KEY + '.bak', JSON.stringify(s)); localStorage.setItem(KEY + '.day', d); } } catch { /* full or private */ } };
const read = (k) => { try { const q = JSON.parse(localStorage.getItem(k)); return q && q.v === 1 && Array.isArray(q.b) && q.crew ? q : null; } catch { return null; } };
let tt = 0; const toast = (t) => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); };
const time = (sec) => { sec = Math.max(0, Math.ceil(sec)); const d = Math.floor(sec / 86400), h = Math.floor(sec / 3600) % 24, m = Math.floor(sec / 60) % 60; return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m}m ${sec % 60}s` : `${sec}s`; };
const tile = (i) => world.turf.tiles[i], raw = (i) => (tile(i).st || []).filter((q) => !/Ray Nelson/.test(q)), street = (i) => { // no two streets near you share a name
  if (names.has(i)) return names.get(i); if (s.home < 0) return raw(i)[0] || tile(i).name; const used = new Set(); for (const j of [s.home, ...rivals().map((q) => q.i)]) { const n = raw(j).find((q) => !used.has(q)) || tile(j).name; used.add(n); names.set(j, n); } return names.get(i) || raw(i)[0] || tile(i).name; }, names = new Map();
const big = (i) => D.lots(i).length >= 18, coin = (w, n) => `<em>${I[w]}${n ? n0(n) : 'Free'}</em>`;
let ring = null; function rivals() { // the nearest streets, easy ones first
  if (!ring) { const c = D.spot(s.home); ring = world.turf.tiles.map((t, i) => i).filter((i) => i !== s.home && big(i)).map((i) => ({ i, d: Math.hypot(D.spot(i).x - c.x, D.spot(i).y - c.y) * (D.lots(i).filter((q) => q.home).length > 11 ? 1 : 2.2) })).sort((a, b) => a.d - b.d).slice(0, 18).map((q, n) => ({ i: q.i, l: Math.min(6, 1 + Math.floor(n / 3)), o: 1 + (n % 3) })); }
  return ring;
}
const open = () => rivals().filter((q) => !s.took.includes(q.i)).slice(0, 4); // the ones you can raid now

function paint(force) { // what stands on the map
  if (s.home < 0 || raid) return; const now = Date.now(), L = s.b.map((b) => ({ i: s.home, o: 0, k: b.k, l: b.l, lot: b.lot, up: b.end ? (Math.min(3, Math.floor((4 * (now - b.from)) / Math.max(1, b.end - b.from))) + 0.5) / 4 : null })), O = new Map([[s.home, 0], ...s.took.map((i) => [i, 0])]);
  for (const q of open()) { O.set(q.i, q.o); for (const b of R.rival(q.i, q.l)) L.push({ i: q.i, o: q.o, k: b.k, l: b.l, lot: b.lot, up: null }); } D.show(L, O); plates(now);
}
function plates(now) {
  if (placing) { const used = new Set(s.b.filter((b) => b !== placing.b).map((b) => b.lot)); D.setPlates(D.lots(s.home).map((q, n) => ({ q, n })).filter(({ n }) => !used.has(n)).map(({ q, n }) => ({ x: q.x, y: q.y, html: '<div class="spotb t">+</div>', on: () => put(n) }))); return; }
  const L = []; for (const b of s.b) { const q = D.lots(s.home)[b.lot]; if (!q) continue; if (b.end) L.push({ x: q.x, y: q.y, h: 42, cls: 't', html: `${time((b.end - now) / 1000)}<div class=time><i style="width:${Math.round((100 * (now - b.from)) / (b.end - b.from))}%"></i></div>` }); else if (b.got >= 20) L.push({ x: q.x, y: q.y, h: 34, html: `<div class=bub>${I[b.k === 'shop' ? 'cash' : 'oil']}</div>`, on: () => take(b) }); }
  const h = D.spot(s.home); L.push({ ...h, h: 70, far: 9000, cls: cam.d > 1300 ? '' : 'gone', html: cam.d > 1300 ? `<div class="sign t" style="--c:#d98a10">Your street<small>${esc(street(s.home))}</small></div>` : '' });
  for (const q of open()) L.push({ ...D.spot(q.i), h: 70, far: 9000, html: `<div class="sign t" style="--c:${D.COL[q.o]}">${R.BOSS[q.o - 1]}, level ${q.l}<small>${esc(street(q.i))}</small></div>`, on: () => scout(q) }); D.setPlates(L);
}
function take(b) { const g = R.collect(s, b); toast(g ? `+${n0(g)} ${b.k === 'shop' ? 'cash' : 'oil'}` : `Full. Build or upgrade your ${b.k === 'shop' ? 'cash vault' : 'oil tank'}.`); save(); refresh(); }
function put(lot) { const p = placing; if (p.b) { p.b.lot = lot; sel = p.b; } else { const w = R.why(s, p.k); if (w) toast(w); else sel = R.build(s, p.k, lot, Date.now()); } placing = null; save(); refresh(); }
const frame = (i, L, lo, hi) => { const P = L.map((b) => D.lots(i)[b.lot]).filter(Boolean); if (!P.length) return flyTo({ ...D.spot(i), d: hi }); const x = P.map((q) => q.x), y = P.map((q) => q.y), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y); flyTo({ x: (a + b) / 2, y: (c + d) / 2 - 8, d: Math.max(lo, Math.min(hi, phone() ? Math.max((b - a + 40) * 2.7, (d - c + 40) * 2.1) : Math.max((b - a + 40) * 1.15, (d - c + 50) * 1.75))) }); };
const home = () => frame(s.home, s.b, phone() ? 330 : 240, 620);

function next() { // one thing to do, always
  const have = (k) => s.b.some((b) => b.k === k), ready = R.used(s) - s.q.length > 0; if (placing) return placing.b ? 'Tap a green spot to move it there.' : `Tap a green spot for your ${R.NAME[placing.k].toLowerCase()}.`;
  for (const [k, t] of [['shop', 'Tap Build and put up a corner store. It makes cash, even while you are away.'], ['pump', 'Now a pumpjack. It makes oil, which pays for crew and buildings.'], ['yard', 'Set up a camp, so your crew has somewhere to stay.'], ['barracks', 'Build an armoury. That is where neighbours sign up and get their gear.'], ['cannon', 'Build a cannon to guard your street.']]) if (!have(k)) return t;
  if (!s.took.length) { if (!ready && !s.q.length) return 'Tap the crew button at the bottom and arm a few neighbours.'; if (s.q.length && R.used(s) < 10) return 'Hire a few more. About 20 Block Watch can take the first street.'; if (ready) return 'Tap Raid and pick the easiest street next door.'; }
  if (R.hq(s) < 2) return 'Tap your house and upgrade it. That opens more buildings.'; return '';
}
function refresh() { if (!s || raid) return; phone(); R.tick(s, Date.now()); paint(); hud(); }
function hud() {
  const res = (w, c) => `<div class=res><i style="width:${Math.min(100, (100 * s[w]) / R.cap(s, w))}%;background:${c}"></i><b class=t>${n0(s[w])}</b>${I[w]}</div>`, ph = phone(); let h = '';
  if (s.home >= 0) { const crew = Object.values(s.crew).reduce((a, b) => a + b, 0);
    h = `<div class="tl t"><div class=lv><b>${R.hq(s)}</b></div><div class=nm>${esc(street(s.home))}<small>${s.took.length + 1} street${s.took.length ? 's' : ''} held</small></div></div><div class=mid><div class="pill t">${I.ham}${R.builders(s)}/2</div><div class="pill t">${I.crew}${R.used(s)}/${R.room(s)}</div></div><div class=tr>${res('cash', 'linear-gradient(#8fe07a,#4fae3f)')}${res('oil', 'linear-gradient(#8a7ae0,#4b3c9e)')}</div>`;
    if (placing) h += '<div class=panel><button class="go grey" data-a=cancel>Cancel</button></div>'; else { h += `<button class="btn atk" data-a=raid>${I.stk}<span class=t>Raid</span></button><button class="btn shop" data-a=shop>${I.shop}<span class=t>Build</span></button><button class="btn sm" data-a=crew aria-label="Crew" style="left:${ph ? 118 : 140}px;bottom:16px">${I.crew}${crew ? `<div class=dot>${crew}</div>` : ''}</button><button class="btn sm" data-a=menu aria-label="Map and settings" style="left:${ph ? 188 : 212}px;bottom:16px">${I.map}</button>`;
      if (sel) { const b = sel, r = R.row(b.k, b.l + 1); h += `<div class=panel><h1 class=t>${R.NAME[b.k]} <em>${b.l ? `Level ${b.l}` : 'being built'}</em></h1><div class=acts><button class=act data-a=info>${I.info}<span class=t>Info</span></button>${b.end || !r ? '' : `<button class="act up" data-a=up>${I.up}<u class=t>${n0(r[0])}</u><span class=t>Upgrade</span></button>`}<button class=act data-a=move>${I.mv}<span class=t>Move</span></button></div></div>`; } } }
  if (h !== seen) { ui.innerHTML = seen = h; } ui.hidden = !h; const t = s.home < 0 ? 'Find your street, then tap it. That is where your base goes.' : sel || !sheet.hidden ? '' : next(); hint.hidden = !t; if (hint.textContent !== t) hint.textContent = t;
}
const card = (title, html) => { sheet.innerHTML = `<button class=x data-a=close aria-label="Close">X</button><h2>${title}</h2>${html}`; sheet.hidden = false; sheet.scrollTop = 0; hint.hidden = true; };
const shut = () => { sheet.hidden = true; sheet.innerHTML = ''; };
function shop() { card('Build', `<div class=cards>${R.ORDER.filter((k) => k !== 'hq').map((k) => { const w = R.why(s, k), r = R.row(k, 1), C = R.COUNT[Math.min(6, R.hq(s))][k]; return `<button class="cardb ${w ? 'no' : ''}" data-a=place data-k=${k}>${R.NAME[k]}<small>${w || R.SAY[k]}</small>${coin(R.B[k].pay, r[0])}<small>${time(r[1])}, ${R.count(s, k)} of ${C} built</small></button>`; }).join('')}</div>`); }
function crew() { const T = R.T; card('Your crew', `<p>Room for ${R.room(s)}. Using ${R.used(s)}.${s.q.length ? ` ${s.q.length} on the way.` : ''} Crew you send on a raid only come home if they are still standing.</p><p><b>${R.GEAR[R.gear(s)]}.</b> ${R.gear(s) < 2 ? `Armoury level ${R.gear(s) ? 5 : 3} brings ${R.GEAR[R.gear(s) + 1].toLowerCase()}, which hits harder and lasts longer.` : 'The best there is.'}</p><div class=cards>${Object.keys(R.CREW).map((k) => { const c = R.CREW[k], no = T[k].need > R.bar(s); return `<button class="cardb ${no ? 'no' : ''}" data-a=hire data-k=${k}>${R.crewName(s, k)}<small>${no ? `Opens with your armoury at level ${T[k].need}.` : c.say}</small>${coin('oil', c.cost)}<small>${time(c.secs)}, takes ${T[k].room} room, you have ${s.crew[k]}</small></button>`; }).join('')}</div><button class=go data-a=fill>Fill up with ${R.crewName(s, 'goon')}</button>`); }
function info(b) { const r = R.row(b.k, Math.max(1, b.l)), n = R.row(b.k, b.l + 1), w = n && R.why(s, b.k, b); card(`${R.NAME[b.k]}${b.l ? `, level ${b.l}` : ''}`, `<p>${R.SAY[b.k]}</p><p>Health ${n0(r[2])}${r[3] ? `. Damage ${r[3]} a second` : ''}${R.rate(b) && (b.k === 'shop' || b.k === 'pump') ? `. Makes ${n0(R.rate(b))} an hour and holds ${n0(R.full(b))}` : ''}.</p>${n && !b.end ? `<p>Next level: ${n0(n[0])} ${R.B[b.k].pay}, ${time(n[1])}. ${w}</p>` : ''}`); }
function menu() { card('Postal Code Wars', `<p>First rough version. Not in yet: fences, rivals raiding you back, sound.</p><button class=go data-a=home>Go to my street</button><button class="go red" data-a=test>Test mode: ${s.test ? 'on' : 'off'}</button><button class="go grey" data-a=reset>Start over</button><p style="margin-top:12px">Test mode makes everything free and instant.</p><p class=credit>Map data © OpenStreetMap contributors</p>`); }
function targets() { card('Raid a street', `<p>Knock down half the base, their house, and everything: one star each. Two stars and the street is yours.</p><div class=cards>${open().map((q) => `<button class=cardb data-a=scout data-i=${q.i}>${esc(street(q.i))}<small>${R.BOSS[q.o - 1]}, level ${q.l}${s.beat[q.i] ? `, best ${s.beat[q.i]} star${s.beat[q.i] > 1 ? 's' : ''}` : ''}</small><em>${I.cash}${n0(R.loot(q.l).cash)}</em> <em>${I.oil}${n0(R.loot(q.l).oil)}</em></button>`).join('')}</div>`); }
function scout(q) { sel = null; frame(q.i, R.rival(q.i, q.l), 300, 760); const have = Object.values(s.crew).some(Boolean); card(`${R.BOSS[q.o - 1]} on ${esc(street(q.i))}`, `<p>Level ${q.l}. Up to ${n0(R.loot(q.l).cash)} cash and ${n0(R.loot(q.l).oil)} oil.</p>${have ? `<button class="go red" data-a=fight data-i=${q.i}>Start the raid</button>` : '<p>You need a crew first.</p><button class=go data-a=crew>Hire a crew</button>'}`); }

// ---------- a raid on screen ----------
function fight(q) {
  shut(); sel = null; const list = R.rival(q.i, q.l).map((b) => ({ ...b, ...(({ x, y }) => ({ x, y }))(D.lots(q.i)[b.lot] || D.spot(q.i)) })); raid = { q, list, r: R.raid(list, s.crew, R.gear(s)), pick: Object.keys(s.crew).find((k) => s.crew[k]), acc: 0, last: 0, key: '', done: false }; D.open(); redrawBase(); bar(); requestAnimationFrame(loop);
}
function redrawBase() { const { q, r } = raid, O = new Map([[s.home, 0], ...s.took.map((i) => [i, 0]), [q.i, q.o]]); D.show([...s.b.filter((b) => b.l).map((b) => ({ i: s.home, o: 0, k: b.k, l: b.l, lot: b.lot, up: null })), ...raid.list.map((b, n) => ({ i: q.i, o: q.o, k: b.k, l: b.l, lot: b.lot, up: null, dead: r.b[n].hp <= 0 }))], O); }
function bar(msg) {
  const { r } = raid, went = r.u.length > 0; const h = `<div class="tl t"><div><div class=stars>${[1, 2, 3].map((n) => (n <= r.stars ? '<b>★</b>' : '★')).join('')}</div>${r.pct}% wrecked</div></div><div class=tr><div class="pill t">${time(R.TIME - r.time)}</div><button class="go grey" data-a=quit>${went ? 'End raid' : 'Leave'}</button></div><div id=raidbar>${Object.keys(R.CREW).filter((k) => s.crew[k]).map((k) => `<button class="tr0 ${k === raid.pick ? 'on' : ''}" data-a=pick data-k=${k} ${r.left[k] ? '' : 'disabled'}><div class=dotm style="background:${R.CREW[k].col}"></div><span class=t>${R.crewName(s, k)}</span><span class=t>x${r.left[k]}</span></button>`).join('')}</div>`;
  if (h !== seen) ui.innerHTML = seen = h; ui.hidden = false; const t = msg || (went ? '' : `Tap the street near their base to send in ${R.crewName(s, raid.pick)}.`); hint.hidden = !t; hint.textContent = t;
}
function loop(now) {
  if (!raid) return; const { r } = raid, dt = Math.min(0.1, (now - (raid.last || now)) / 1000); raid.last = now;
  if (r.u.length && !r.over) { raid.acc += dt; let fell = false; while (raid.acc >= R.STEP) { raid.acc -= R.STEP; R.step(r); for (const q of r.shots) D.shot(q); for (const b of r.fell) { D.boom(b.x, b.y); fell = true; } } if (fell) redrawBase(); const k = `${Math.ceil(r.time)}|${r.pct}|${r.stars}`; if (k !== raid.key) { raid.key = k; if (!raid.msg || now > raid.msg) bar(); } D.setPlates(r.b.filter((b) => b.hp > 0 && b.hp < b.max).map((b) => ({ x: b.x, y: b.y, h: 32, html: `<div class=hp><i style="width:${Math.round((20 * b.hp) / b.max) * 5}%"></i></div>` }))); }
  D.draw(r, dt); if (r.over && !raid.done) { raid.done = true; setTimeout(finish, 1200); } requestAnimationFrame(loop);
}
function finish() {
  if (!raid) return; const { q, r } = raid, g = R.settle(s, q.i, q.l, r); raid = null; D.close(); D.setPlates([]); save(); refresh();
  card(r.stars ? (g.took ? `${esc(street(q.i))} is yours` : 'Good raid') : 'They held', `<div class=stars>${[1, 2, 3].map((n) => (n <= r.stars ? '<b>★</b>' : '★')).join('')}</div><p>${r.pct}% wrecked. You took ${n0(g.cash)} cash and ${n0(g.oil)} oil.${g.took ? ' A new street is now in reach.' : r.stars === 1 ? ' One more star and the street is yours.' : r.stars ? '' : ' Bring a bigger crew and send them in from two sides.'}</p><button class=go data-a=home>Back to my street</button>`);
}
hooks.tap = (px, py) => {
  if (!s) return true; const g = groundAt(px, py); if (!g) return true;
  if (raid) { const k = raid.pick, e = R.drop(raid.r, k, g.x, g.y); raid.msg = e ? performance.now() + 1600 : 0; if (!raid.r.left[k]) raid.pick = Object.keys(raid.r.left).find((q) => raid.r.left[q]) || k; bar(e); return true; }
  const i = world.turf.tiles.findIndex((t) => inside(t.ring, g.x, -g.y, 0));
  if (s.home < 0) { if (i < 0 || !big(i)) toast('Not enough houses there for a base. Try the next street over.'); else { flyTo({ ...D.spot(i), d: 760 }); card(`Start on ${esc(street(i))}?`, `<p>Your base goes on this block. Nobody can ever take it from you.</p><button class=go data-a=start data-i=${i}>This is my street</button>`); } return true; }
  if (!sheet.hidden) { shut(); refresh(); return true; } if (placing) return true;
  let best = null, m = 16; for (const b of s.b) { const q = D.lots(s.home)[b.lot], e = Math.min(Math.hypot(q.x - g.x, q.y - g.y), Math.hypot(q.x - g.x, q.y - g.y + 14)); if (e < m) { m = e; best = b; } } if (best && best.got >= 20 && !best.end) take(best); sel = best; if (!best) { const q = open().find((o) => o.i === i); if (q) { scout(q); return true; } } refresh(); return true;
};
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-a]'); if (!e || !s) return; const a = e.dataset.a, k = e.dataset.k, q = e.dataset.i && s.home >= 0 && rivals().find((o) => o.i === +e.dataset.i);
  if (a === 'close') { shut(); if (s.home < 0) flyTo({ x: cam.x, y: cam.y, d: 1500 }); } else if (a === 'start') { s.home = +e.dataset.i; s.b.push({ id: s.id++, k: 'hq', l: 1, lot: 0, end: 0, from: 0, got: 0 }); shut(); home(); }
  else if (a === 'shop') { sel = null; shop(); } else if (a === 'place') { const w = R.why(s, k); if (w) toast(w); else { placing = { k }; shut(); home(); } } else if (a === 'cancel') placing = null; else if (a === 'crew') { sel = null; crew(); }
  else if (a === 'hire') { const w = R.hire(s, k); if (w) toast(w); R.tick(s, Date.now()); crew(); } else if (a === 'fill') { let w = ''; while (!(w = R.hire(s, 'goon'))); if (!R.room(s) || !R.bar(s) || !s.q.length) toast(w); R.tick(s, Date.now()); crew(); }
  else if (a === 'info') info(sel); else if (a === 'up') { const w = R.why(s, sel.k, sel); if (w) toast(w); else R.upgrade(s, sel, Date.now()); } else if (a === 'move') { placing = { b: sel }; sel = null; }
  else if (a === 'raid') { sel = null; targets(); } else if (a === 'scout') scout(q); else if (a === 'fight') { fight(q); return; } else if (a === 'pick') { raid.pick = k; bar(); return; } else if (a === 'quit') { if (raid.done) return; if (raid.r.u.length) { raid.r.over = true; } else { raid = null; D.close(); home(); } }
  else if (a === 'menu') { sel = null; menu(); } else if (a === 'home') { shut(); home(); } else if (a === 'test') { s.test = !s.test; menu(); } else if (a === 'reset') { if (e.dataset.sure) { s = R.fresh(Date.now()); ring = null; names.clear(); shut(); D.setPlates([]); D.show([], new Map()); flyTo({ x: -1054, y: -600, d: 1500 }); } else { e.dataset.sure = 1; e.textContent = 'Tap again to wipe it'; return; } }
  save(); if (!raid) refresh();
});
const boot = () => { if (!window.pcwReady || !D.ready()) { setTimeout(boot, 60); return; } setMood({ time: 'day' }); s = read(KEY) || read(KEY + '.bak') || R.fresh(Date.now()); phone(); if (s.home >= 0) { const N = D.lots(s.home).length, U = new Set(); for (const b of s.b) { if (b.lot >= N || U.has(b.lot)) { b.lot = 0; while (U.has(b.lot)) b.lot++; } U.add(b.lot); } home(); } else flyTo({ x: -1054, y: -600, d: 1500 }); refresh(); setInterval(() => { if (!raid) { refresh(); if (Date.now() % 5000 < 1000) save(); } }, 1000); };
boot(); addEventListener('pagehide', () => s && !raid && save()); addEventListener('resize', () => { seen = ''; raid ? bar() : refresh(); });
window.game = { get s() { return s; }, get raid() { return raid; }, R, D, rivals: () => rivals(), at: D.at };
ui.addEventListener('pointerdown', (ev) => { const e = ev.target.closest('[data-a=pick]'); if (e && raid && !e.disabled) { raid.pick = e.dataset.k; seen = ''; bar(); } }); // the bar redraws every second, so choose on touch, not on lift

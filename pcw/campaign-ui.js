// campaign-ui.js
import * as rules from './turn.js';
import * as map from './maplayer.js';
import * as terrain from './map.js';
import {
  IDS, NAME, SIZE, HOME, MARK, MAP, DISTRICT, LANDMARKS, useMap
} from './corner.js';
import { face } from './faces.js';
import { icon, sound } from './ui.js';

const $ = id => document.getElementById(id);
const KEY = 'pcw-campaign-v1';
const BACK = KEY + '-back';
const PREF = KEY + '-preferences';
const BATTLE_REQ = 'pcw-battle-req';
const BATTLE_RES = 'pcw-battle-res';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const kinds = ['shields', 'bikers', 'shooters', 'bruisers'];
const emblems = { shields: 'sec', bikers: 'bik', shooters: 'sht', bruisers: 'enf' };
const { GANG, STYLE } = rules;
const owners = ['Locals', GANG[1].name, GANG[2].name, GANG[3].name];
const animated = new Set(['march', 'fight', 'take', 'home', 'lost', 'loot']);
const mapNames = { town: 'Whole town', corner: 'Quick game' };
const money = n => '$' + Number(n || 0).toLocaleString('en-CA');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const signed = n => n > 0 ? `+${n}` : String(n);
const svg = name => {
  try { return icon(name) || ''; } catch { return ''; }
};

let storageOK = true;
function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    storageOK = false;
    return false;
  }
}
function remove(key) {
  try { localStorage.removeItem(key); }
  catch { storageOK = false; }
}

const prefs = { sound: true, free: true, defend: true, seen: false, ...read(PREF) };
function preferences() { write(PREF, prefs); }
function fx(name) {
  if (!prefs.sound) return;
  try { Promise.resolve(sound(name)).catch(() => {}); } catch {}
}

function activate(state) {
  useMap(state.map || 'corner');
  return state;
}
function freshGame(seed, level, style, name) {
  useMap(name);
  return activate(rules.newGame({
    seed, level, free: prefs.free, style, map: name
  }));
}

// Checking another save must not change the board under the current game.
function loadSave(key, candidate) {
  const previous = MAP.name || 'corner';
  try {
    const raw = candidate === undefined ? read(key) : candidate;
    if (!raw || typeof raw !== 'object') return null;
    const { _campaignUI = {}, ...old } = raw;
    if (old.map != null && !['town', 'corner'].includes(old.map)) return null;
    activate(old);
    const state = activate(rules.migrate ? rules.migrate(old) : old);
    if (![1, 2].includes(state.v) ||
        !Array.isArray(state.armies) || !Array.isArray(state.log) ||
        !state.G?.[1] || !state.G?.[2] ||
        !['you', 'claim', 'defend', 'won', 'lost'].includes(state.phase) ||
        !IDS.every(i => [0, 1, 2, 3].includes(state.own?.[i])) ||
        (state.phase === 'claim' && !state.claim) ||
        (state.phase === 'defend' && !state.defend)) return null;

    if (rules.check(state).length) return null;
    if (state.v !== 2 || !Array.isArray(state.gangs) ||
        !state.gangs.includes(1) || !state.gangs.includes(2) ||
        !state.gangs.every(o => GANG[o] && state.G[o]) ||
        !IDS.every(i => !state.own[i] || state.gangs.includes(state.own[i])) ||
        !['muscle', 'schemer'].includes(state.style)) return null;

    const ui = _campaignUI && typeof _campaignUI === 'object' &&
      !Array.isArray(_campaignUI) ? { ..._campaignUI } : {};

    const f = ui.fight;
    const claiming = state.phase === 'claim'
      ? state.armies.find(a => a.id === state.claim.army)
      : null;
    const validHp = values =>
      Array.isArray(values) &&
      values.length === claiming?.squads.length &&
      values.every(n => Number.isInteger(n) && n >= 0 && n <= 100);

    if (!claiming || !f || f.army !== claiming.id ||
        f.i !== state.claim.i || f.won !== true ||
        !Number.isInteger(f.pct) || f.pct < 0 || f.pct > 100 ||
        !validHp(f.before) || !validHp(f.after)) {
      delete ui.fight;
      delete ui.battle;
    }

    if (state.phase !== 'you' ||
        !state.armies.some(a => a.o === 1 && a.id === ui.rampage)) {
      delete ui.rampage;
    }
    if (!Array.isArray(ui.recap)) delete ui.recap;
    if (!Array.isArray(ui.finish)) delete ui.finish;
    if (typeof ui.milestone !== 'string') delete ui.milestone;
    return { state, ui };
  } catch { return null; }
  finally { useMap(previous); }
}

// Save codes still work between the browser and the installed copy.
function toCode(raw) {
  const bytes = new TextEncoder().encode(JSON.stringify(raw));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return 'PCW1.' + btoa(binary);
}
function fromCode(text) {
  const m = String(text).replace(/\s+/g, '').match(/PCW[12]\.([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    return JSON.parse(new TextDecoder().decode(
      Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))));
  } catch { return null; }
}
function offlineNote() {
  const sw = navigator.serviceWorker;
  if (!sw || !window.pcwOffline)
    return 'This copy needs internet. The installed app works on flights.';
  return window.pcwOffline.ready ?
    'Ready to play offline on this device.' : 'Saving the town for offline play…';
}

let saved = loadSave(KEY) || loadSave(BACK);
let level = saved?.state.level || 'easy';
let style = 'muscle';
let mapChoice = 'town';
let S = saved ? activate(saved.state) : freshGame(1, level, style, mapChoice);
let ui = saved?.ui || {};
let started = false, ready = false, busy = false, skipping = false;
let selected = null, target = null, page = '', message = '', armed = false;
let result = null, recap = [], watchEvent = null, enemyTurn = false;
let ringTarget = null, wake = null, mapStarted = false;
let whyOpen = false, reopen = false;
let pending = null, reply = null;
let picks = {};

const town = () => S.map === 'town';
const army = id => S.armies.find(a => String(a.id) === String(id));
const ours = () => S.armies.filter(a => a.o === 1);
const rivals = () => S.gangs.filter(o => o !== 1);
const available = a => a && !a.done && !a.out;
const current = () => army(selected);
const blocks = o => IDS.filter(i => S.own[i] === o).length;
const here = i => NAME[i] || 'Home';
const home = a => a.at === HOME[a.o];
const health = a => Math.round(a.squads.reduce((n, q) => n + q.hp, 0) /
  Math.max(1, a.squads.length));
const legal = a => available(a) ? rules.moves(S, a.id) : { move: [], attack: [] };
const route = (a, i) => {
  const m = legal(a);
  return m.move.find(x => x.i === i) || m.attack.find(x => x.i === i);
};
const status = a => {
  if (a.out || a.resting) {
    const n = a.out + Number(!!a.resting);
    return n === 1 ? 'Back next turn' : `Back in ${n} turns`;
  }
  return a.done ? 'Done' : 'Ready';
};
const districtFor = i => town() ?
  rules.districts(S).find(d => d.k === DISTRICT[i]) : null;
const payFor = i => {
  const p = rules.preview(S, ours()[0].id, i);
  if (Number.isFinite(p?.pay)) return p.pay;
  const basic = { small: 1000, medium: 1500, large: 2000 }[SIZE[i]];
  const d = districtFor(i);
  return basic * (LANDMARKS.includes(i) ? 2 : 1) *
    (d?.owner && d.owner === S.own[i] ? 1.5 : 1);
};
const special = kind => rules.specials(S, 1).find(m => m.kind === kind);
const eventKind = e => e?.k ?? e?.t;
const eventOwner = e => e?.by ?? e?.o;
const offering = () => started && S.phase === 'you' && S.offer?.kind === 'truce';
const word = o => cap(S.word?.[o] || 'solid');
const turns = n => `${n} ${n === 1 ? 'turn' : 'turns'}`;
const milestone = e => ['boss', 'border', 'watch', 'bossOfTheBorder'].includes(eventKind(e)) ||
  /boss of the border|watching you now/i.test(e?.text || '');
const ending = e => ['win', 'won', 'lose', 'loss', 'victory', 'defeat'].includes(eventKind(e)) ||
  /\b(wins? the game|won the game|you won|you lost|held 44 blocks)\b/i.test(e?.text || '');

function rememberEvents(events) {
  const notes = events.filter(e => milestone(e) && e.text).map(e => e.text);
  if (notes.length) ui.milestone = [...new Set(notes)].join(' ');
  if (['won', 'lost'].includes(S.phase)) {
    const lines = events.filter(e => e.text &&
      (ending(e) || eventKind(e) === S.phase));
    const last = events.filter(e => e.text).at(-1);
    ui.finish = lines.length ? lines : last ? [last] : [];
  } else delete ui.finish;
}

function save() {
  const data = { ...S, _campaignUI: ui };
  if (!write(KEY, data)) return false;
  saved = { state: S, ui: { ...ui } };
  storageOK = true;
  return true;
}
function announce(text) {
  message = text || '';
  $('live').textContent = message;
}
function say(text) {
  announce(text);
  const n = $('notice');
  if (n) { n.textContent = text; n.hidden = false; }
}
function clearSelection() {
  selected = null;
  target = null;
  whyOpen = false;
}
function closePage() {
  page = '';
  target = null;
  whyOpen = false;
  pending = null;
  reply = null;
  announce('');
}
function openRivals() {
  clearSelection();
  pending = null;
  reply = null;
  page = 'rivals';
}

// Move the camera after drawing the panels.
let view = null;
function camera(...ids) {
  const list = ids.flat().filter(i => i != null).map(Number);
  if (ready && list.length)
    view = () => list.length > 1 ? map.frame(list) : map.focus(list[0]);
}
function wholeMap() { view = () => map.overview(); }
function crewView(a) {
  const m = legal(a);
  camera([a.at, ...m.attack.map(x => x.i), ...m.move.map(x => x.i)]);
}
function select(id) {
  const a = army(id);
  if (!a || a.o !== 1) return;
  selected = a.id;
  target = null;
  page = '';
  whyOpen = false;
  announce('');
  crewView(a);
}
function look(i) {
  if (!IDS.includes(Number(i))) return;
  target = Number(i);
  page = 'block';
  camera(target);
}

function button(action, label, options = {}) {
  const { value = '', cls = '', disabled = false, aria = '', attrs = '' } = options;
  return `<button type="button" data-do="${action}" data-value="${esc(value)}"
    class="${cls}" ${disabled ? 'disabled' : ''}
    ${aria ? `aria-label="${esc(aria)}"` : ''} ${attrs}>${label}</button>`;
}
const close = () => button('close', svg('x'), { cls: 'square', aria: 'Close' });
const heading = (title, dismiss = true) =>
  `<div class="heading"><h2>${esc(title)}</h2>${dismiss ? close() : ''}</div>`;
const portrait = o => `<span class="portrait face${o}" aria-hidden="true">${face(o)}</span>`;
const boss = o => `<strong class="owner${o}">${esc(owners[o])}</strong>`;
const meter = n => `<span class="meter" role="meter" aria-label="Health"
  aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}">
  <span style="width:${n}%"></span></span>`;

// Keep matching elements and their listeners, focus and scroll position.
function patch(parent, html) {
  if (parent._html === html) return;
  parent._html = html;
  const template = document.createElement('template');
  template.innerHTML = html;
  function reconcile(dst, src) {
    const key = n => n.nodeType === 1 ?
      `${n.localName}/${n.getAttribute('data-do') || ''}/${n.getAttribute('data-value') || ''}` :
      String(n.nodeType);
    let at = dst.firstChild;
    for (const original of [...src.childNodes]) {
      let node = at;
      while (node && key(node) !== key(original)) node = node.nextSibling;
      if (!node) {
        dst.insertBefore(original.cloneNode(true), at);
        continue;
      }
      if (node !== at) dst.insertBefore(node, at);
      if (node.nodeType === 3) {
        if (node.data !== original.data) node.data = original.data;
      } else if (node.nodeType === 1) {
        for (const attr of [...node.attributes])
          if (!original.hasAttribute(attr.name)) node.removeAttribute(attr.name);
        for (const attr of original.attributes)
          if (node.getAttribute(attr.name) !== attr.value)
            node.setAttribute(attr.name, attr.value);
        if (node.localName === 'svg') {
          if (!node.isEqualNode(original)) node.replaceWith(original.cloneNode(true));
        } else {
          reconcile(node, original);
          if (node.localName === 'select') node.value = original.value;
        }
      }
      at = node.parentNode === dst ? node.nextSibling : at?.nextSibling;
    }
    while (at) {
      const next = at.nextSibling;
      at.remove();
      at = next;
    }
  }
  reconcile(parent, template.content);
}
function region(id, html) {
  const el = $(id);
  el.hidden = !html;
  if (html) patch(el, html);
}

// Tutorial progress belongs to the save. Completion belongs to this browser.
function lesson() {
  if (!ui.teach || prefs.seen) return null;
  if (S.turn === 1) {
    if (S.phase === 'claim') return ['Take the block to keep its pay.', 'take'];
    const a = ours()[0];
    if (!available(a)) return ['End your turn to see your rivals move.', 'end'];
    if (selected == null) return ['Pick your crew to see where it can go.', 'select', a.id];
    if (page === 'attack') return ['Attack when you’re ready.', 'attack'];
    const choices = legal(current()).attack.map(x => rules.preview(S, selected, x.i))
      .filter(p => p.ok).sort((a, b) => b.pct - a.pct);
    if (choices.length) return ['Tap the lit block to see your odds.', 'target', choices[0].i];
    return ['Stay here and guard this block.', 'hold'];
  }
  if (S.turn === 2 && !S.G[1].built)
    return page === 'base' ? ['Pick one upgrade this turn.', 'build'] :
      ['Open your base to pick an upgrade.', 'base'];
  if (S.turn === 3) {
    const t = rules.threat(S);
    return t ? [`The arrow shows where ${owners[t.by]} plans to strike.`, 'threat', t.i] :
      ['Watch for your rivals’ next moves on the map.', 'overview'];
  }
  return null;
}
function finishTips() {
  prefs.seen = true;
  ui.teach = false;
  preferences();
  save();
}
function adviser() {
  const tip = lesson();
  const advice = rules.advice(S);
  return `<div class="adviser">
    ${button('advice', `${portrait(0)}<span>${esc(tip?.[0] || advice.text)}</span>`,
      { cls: 'advice' })}
    ${tip ? button('skipTips', 'Skip tips', { cls: 'quiet' }) : ''}
  </div>`;
}
function pips(count) {
  return `<span class="pips" aria-hidden="true">${[1, 2, 3].map(n =>
    `<b class="${count >= n ? 'filled' : ''}"></b>`).join('')}</span>`;
}
function goalLine() {
  const goal = rules.goal(S);
  if (goal.kind === 'blocks') {
    const held = blocks(1);
    const leader = S.gangs.find(o => goal.hold[o] > 0) || 1;
    const count = goal.hold[leader] || 0;
    return button('districts',
      `<span>${svg('flag')} Blocks ${held} / ${goal.need}</span>
       <span class="race owner${leader}">
         ${leader !== 1 ? esc(owners[leader]) : ''}
         ${pips(count)} ${count}/3</span>
       <span>Districts ${svg('go')}</span>`, {
        cls: 'landmark town-goal',
        aria: `Open Districts. You hold ${held} of ${goal.need} blocks. ` +
          `${owners[leader]} held the goal for ${turns(count)} out of 3.`
      });
  }
  const o = S.own[MARK], count = o ? goal.hold[o] || 0 : 0;
  return button('landmark', `<span>${svg('flag')} ${esc(here(MARK))}</span>
    <span class="race owner${o}">${esc(owners[o])}
      ${pips(count)}<span>${count}/3</span></span>`, {
      cls: 'landmark',
      aria: `Show ${here(MARK)}. ${owners[o]} held it for ${turns(count)} out of 3.`
    });
}
function hud() {
  const income = rules.income(S, 1);
  const strip = S.gangs.map(g => `<span>
    <i class="dot dot${g}"></i>${esc(owners[g])} <b>${blocks(g)}</b></span>`).join('');
  return `<div class="topline">
    <div class="funds">${svg('coin')}<strong>${S.free ? 'Unlimited' : money(S.G[1].cash)}</strong>
      <span>+${money(income.total)} / turn</span></div>
    <strong>Turn ${S.turn}</strong>
    ${button('menu', svg('list'), { cls: 'square', aria: 'Menu' })}
  </div>
  ${button('rivals', strip, {
    cls: 'gang-strip',
    aria: `Open Rivals. ${S.gangs.map(g => `${owners[g]}, ${blocks(g)} blocks`).join('. ')}`
  })}
  ${goalLine()}`;
}
function crewChip(a) {
  return button('select', `${portrait(a.o)}
    <span class="chip-text"><strong>${esc(a.name)}</strong>
    ${meter(health(a))}<span class="${available(a) ? 'good' : ''}">${status(a)}</span></span>`,
    { value: a.id, cls: `chip ${selected === a.id ? 'chosen' : ''}`,
      attrs: `aria-pressed="${selected === a.id}"` });
}
function dock() {
  const list = ours();
  return `${adviser()}
    <div class="crews ${list.length >= 3 ? 'three-crews' : ''}">
      ${list.map(crewChip).join('')}</div>
    <div class="row actions">
      ${button('base', `${svg('build')} Base`, { cls: 'secondary' })}
      ${button('rivals', 'Rivals', { cls: 'secondary' })}
      ${button('end', `${armed ? 'End turn anyway' : 'End turn'} ${svg('go')}`,
        { cls: 'primary grow' })}
    </div>`;
}
function squad(q, n, before) {
  const loss = before == null ? null : Math.max(0, before - q.hp);
  return `<div class="squad">
    <span class="kind">${svg(emblems[q.kind])}${esc(cap(q.kind))}</span>
    ${meter(q.hp)}
    <span class="squad-info">${q.hp} hp
      ${loss == null ? `<span class="stars" aria-label="Rank ${q.rank}">
        ${'★'.repeat(q.rank) || '☆'}</span>` :
        `<span class="bad">−${loss} hp</span>`}</span>
  </div>`;
}
function crewSheet() {
  const a = current();
  const m = legal(a);
  return `${heading(a.name)}
    <p class="muted">${esc(here(a.at))} · ${status(a)}</p>
    <div class="squads">${a.squads.map((q, n) => squad(q, n)).join('')}</div>
    <p>${available(a) ? `${m.move.length} places to move · ${m.attack.length} to attack` :
      (a.out || a.resting) ? 'Resting at home.' : 'This crew has finished its turn.'}</p>
    <div class="row">
      ${button('hold', `${svg('wait')} Stay here`, { disabled: !available(a), cls: 'grow' })}
      ${home(a) ? button('squads', 'Change squads', { cls: 'grow' }) : ''}
    </div>`;
}
function squadSheet() {
  const a = current();
  const barracks = S.G[1].barracks;
  const max = town() && barracks >= 6 ? 5 : barracks >= 4 ? 4 : 3;
  return `${heading('Change squads')}
    <p>New squads keep their health and start at rank 0.</p>
    ${a.squads.map((q, n) => `<div class="upgrade">
      <strong>Squad ${n + 1} · ${q.hp} hp · Rank ${q.rank}</strong>
      <div class="kind-options">${kinds.map(k => button('kind',
        `${svg(emblems[k])}${cap(k)}`, {
          value: `${n}/${k}`, cls: q.kind === k ? 'chosen' : '',
          disabled: q.kind === k
        })).join('')}</div></div>`).join('')}
    ${barracks >= 4 && a.squads.length < max ?
      button('fill', `${svg('plus')} Add a squad`, { cls: 'wide' }) : ''}
    ${button('backCrew', 'Done', { cls: 'primary wide' })}`;
}
function guardList(guards = []) {
  return guards.map(k => `<span class="kind">${svg(emblems[k])}${esc(cap(k))}</span>`).join(' ');
}
function parts(title, rows, total) {
  return `<div class="parts"><strong>${title}</strong>
    ${rows.map(r => `<div><span>${esc(r.t)}</span><b>${esc(r.v)}</b></div>`).join('')}
    <div class="sum"><span>Total</span><b>${esc(total)}</b></div></div>`;
}
function odds(pct) {
  const word = pct === 100 ? 'Sure thing' : pct >= 65 ? 'Good odds' :
    pct >= 40 ? 'Coin flip' : 'Long shot';
  return `<div class="odds ${pct >= 65 ? 'good' : pct < 40 ? 'bad' : ''}">
    <strong>${pct}%</strong><span>${word}</span></div>`;
}

// District ownership comes from the rules. Homes never complete a district.
function districtNote(i) {
  const d = districtFor(i);
  const landmark = LANDMARKS.includes(i);
  if (!d) return landmark ? '<p class="cash">★ Landmark: pays double</p>' : '';
  const homes = new Set(Object.values(HOME));
  const finishes = !homes.has(i) && S.own[i] !== 1 &&
    d.ids.every(j => j === i || homes.has(j) || S.own[j] === 1);
  return `<div class="district-note">
    <span class="muted">${esc(d.name)}</span>
    ${landmark ? '<strong class="cash">★ Landmark: pays double</strong>' : ''}
    ${finishes ? '<strong class="good">Finishes the district</strong>' : ''}
    ${d.owner ? `<span>${boss(d.owner)} · x1.5 district pay</span>` : ''}
  </div>`;
}
function districtsSheet() {
  const goal = rules.goal(S);
  const list = rules.districts(S);
  return `${heading('Districts')}
    <p>${esc(goal.text)}</p>
    <p class="muted">Homes do not count for district control.
      Tap a district to see its landmark.</p>
    ${list.map(d => button('district', `
      <span class="spread">
        <strong>${esc(d.name)}</strong>
        <span>${d.owner ? boss(d.owner) : 'No owner'}</span>
      </span>
      <span class="district-place">
        <span><b class="cash">★</b> ${esc(here(d.landmark))}</span>
        ${svg('go')}
      </span>
      <span class="district-counts">
        ${[1, 2, 3].map(o => `<span class="owner${o}">
          ${o === 1 ? 'You' : esc(owners[o])} <b>${d.counts[o] || 0}</b>
        </span>`).join('')}
      </span>
      <span class="${d.owner === 1 ? 'good' : 'muted'}">Own it all: x1.5 pay</span>`, {
        value: d.landmark, cls: 'district-row wide'
      })).join('')}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`;
}

// Rivals and deals.
function opinionText(score) {
  return score <= -3 ? 'Hates you' : score < 0 ? "Doesn't trust you" :
    score > 0 ? 'Likes you' : 'Neutral';
}
function speaker(e) {
  const text = String(e?.text || '');
  const named = rivals().find(o =>
    text.startsWith(`${owners[o]}:`) || text.startsWith(`${owners[o]} says`));
  return named ?? eventOwner(e);
}
function eventLine(e, quote = false, fallback) {
  const o = fallback ?? speaker(e);
  let text = String(e?.text || '');
  if (milestone(e) || ending(e)) return esc(text);
  if (!rivals().includes(o)) return esc(text);
  const name = owners[o];
  if (text.startsWith(`${name}:`)) text = text.slice(name.length + 1).trim();
  if (!quote && text.startsWith(`${name} `))
    return `${boss(o)}${esc(text.slice(name.length))}`;
  if (quote) text = text.replace(/^[“"]|[”"]$/g, '');
  return `${boss(o)}: ${quote ? `“${esc(text)}”` : esc(text)}`;
}
function scoutReport(o) {
  const scout = S.scout?.[1];
  if (scout?.target !== o || scout.until <= S.turn) return '';
  const g = S.G[o];
  const plans = rules.threats(S).filter(t => t.by === o);
  const plan = plans.length ? plans.map(t =>
    `Attack ${here(t.i)} at ${t.pct}%`).join('. ') :
    typeof g.plan === 'string' ? g.plan :
    g.plan?.text || (IDS.includes(g.plan?.i) ?
      `Head for ${here(g.plan.i)}.` : 'No attack planned.');
  return `<div class="scout-report">
    <strong class="good">Scouted · ${turns(scout.until - S.turn)} left</strong>
    <p>Cash · ${money(g.cash)}</p>
    <p>Plan · ${esc(plan)}</p>
    ${S.armies.filter(a => a.o === o).map(a => `
      <p><b>${esc(a.name)}</b> · ${esc(here(a.at))}</p>
      <div class="squads">${a.squads.map((q, n) => squad(q, n)).join('')}</div>
    `).join('')}
  </div>`;
}
function rivalCard(o, deal) {
  const { score, reasons } = rules.opinion(S, o, 1);
  const active = deal?.active;
  const count = blocks(o);
  return `<section class="upgrade rival-card team${o}">
    <div class="spread">
      <div class="row">${portrait(o)}
        <div>${boss(o)}
          <p class="muted">${o === 3 ? 'Schemer' : 'Muscle'}</p>
        </div>
      </div>
      <div class="rival-stats">
        <b>${count} ${count === 1 ? 'block' : 'blocks'}</b>
        <p>Word · ${esc(word(o))}</p>
      </div>
    </div>
    <div class="spread">
      <strong class="${score < 0 ? 'bad' : score > 0 ? 'good' : ''}">
        ${opinionText(score)}</strong>
      <b>${signed(score)}</b>
    </div>
    ${reasons.length ? `<div class="reasons">${reasons.map(r => `
      <div><b class="${r.n < 0 ? 'bad' : 'good'}">${signed(r.n)}</b>
        <span>${esc(r.why)}</span></div>`).join('')}</div>` :
      '<p class="muted">No history with you yet.</p>'}
    ${scoutReport(o)}
    <p>${active ? `Truce until turn ${deal.until}. No attacks between you.` :
      'No truce. You can attack each other.'}</p>
    ${active ? button('askBreak', 'Break the truce', {
      value: o, cls: 'wide', aria: `Break the truce with ${owners[o]}`
    }) : button('offer', 'Offer a truce', {
      value: o, cls: 'wide', disabled: !deal?.canOffer,
      aria: `Offer ${owners[o]} a truce for 10 turns`
    })}
    ${!active && !deal?.canOffer && deal?.why ?
      `<p class="muted">${esc(deal.why)}</p>` : ''}
  </section>`;
}
function feudSection() {
  if (S.style !== 'schemer' || rivals().length < 2) return '';
  const [a, b] = rivals();
  const truce = S.truce.find(t => t.until > S.turn &&
    ((t.a === a && t.b === b) || (t.a === b && t.b === a)));
  if (!truce) return '';
  const move = special('feud');
  if (!move) return '';
  return `<section class="upgrade">
    <strong>${boss(a)} and ${boss(b)} have a truce.</strong>
    <p>It lasts until turn ${truce.until}.</p>
    <p>${esc(move.text)}</p>
    ${button('askFeud', 'Force a feud', {
      cls: 'wide', disabled: !move.ready
    })}
    ${!move.ready ? `<p class="muted">${esc(move.why)}</p>` : ''}
  </section>`;
}

// A target may be a gang number or a row with its own odds and choices.
function targetRows(scheme) {
  return (scheme.targets || []).map(x => {
    if (typeof x === 'number') {
      return scheme.kind === 'sabotage' && IDS.includes(x) && !rivals().includes(x)
        ? { target: S.own[x], i: x } : { target: x };
    }
    return { ...x, target: x.target ?? x.o ?? x.with ?? S.own[x.i] };
  }).filter(x => rivals().includes(x.target));
}
function schemeChoice(scheme) {
  const kind = scheme.kind;
  const pick = picks[kind] || {};
  const rows = targetRows(scheme);
  const gangs = [...new Set(rows.map(r => r.target))];
  const choices = gangs.length ? gangs : rivals();
  const o = choices.includes(pick.target) ? pick.target : choices[0];
  const matching = rows.filter(r => r.target === o);
  const row = matching[0] || {};
  const action = { t: 'scheme', kind, target: o };
  let places = [], others = [];

  if (kind === 'sabotage') {
    places = [...new Set(matching.flatMap(r =>
      r.i != null ? [r.i] : (r.blocks || []).map(i => i.i ?? i)))];
    if (!places.length) places = IDS.filter(i => S.own[i] === o);
    places = places.filter(i => IDS.includes(i) && S.own[i] === o);
    action.i = places.includes(pick.i) ? pick.i : places[0];
  }
  if (kind === 'frame') {
    others = [...new Set(matching.flatMap(r =>
      Array.isArray(r.as) ? r.as : r.as != null ? [r.as] : []))];
    if (!others.length) others = rivals().filter(g => g !== o);
    others = others.filter(g => rivals().includes(g) && g !== o);
    action.as = others.includes(pick.as) ? pick.as : others[0];
  }

  const exact = matching.find(r =>
    (r.i == null || r.i === action.i) &&
    (r.as == null || Array.isArray(r.as) || r.as === action.as)) || row;
  const supplied = exact.pct ??
    (typeof scheme.pct === 'object' ? scheme.pct?.[o] : scheme.pct);
  const raw = 65 + 5 * (S.G[1].guards - S.G[o].guards) +
    (S.style === 'schemer' ? 10 : -10);
  const pct = Number.isFinite(supplied) ? supplied :
    Math.max(20, Math.min(95, Math.round(raw)));
  let why = scheme.why || '';
  let ready = scheme.ready && exact.ready !== false && !!o;
  if (exact.ready === false) why = exact.why || why;
  if (kind === 'sabotage' && action.i == null) {
    ready = false;
    why = 'No block to sabotage.';
  }
  if (kind === 'frame' && action.as == null) {
    ready = false;
    why = 'You need a third gang to frame.';
  }
  if (ready) {
    const test = rules.act(S, action);
    if (!test.ok) {
      ready = false;
      why = test.why || why;
    }
  }
  return { action, choices, places, others, pct, ready, why };
}
function picker(kind, field, title, list, selectedValue, name) {
  return `<label class="picker"><span>${esc(title)}</span>
    <select data-scheme="${kind}" data-field="${field}"
      data-value="${kind}/${field}" ${list.length ? '' : 'disabled'}>
      ${list.length ? list.map(v =>
        `<option value="${esc(v)}" ${v === selectedValue ? 'selected' : ''}>
          ${esc(name(v))}</option>`).join('') :
        '<option value="">None available</option>'}
    </select></label>`;
}
function schemeCard(scheme) {
  const { kind } = scheme;
  const c = schemeChoice(scheme);
  const a = c.action;
  return `<section class="upgrade scheme">
    <div class="spread"><strong>${esc(scheme.name)}</strong>
      <b class="cash">${c.pct}% chance</b></div>
    <p>${esc(scheme.text)}</p>
    ${picker(kind, 'target', kind === 'frame' ? 'Who to fool' : 'Target gang',
      c.choices, a.target, o => owners[o])}
    ${kind === 'sabotage' ?
      picker(kind, 'i', 'Block', c.places, a.i, i => here(i)) : ''}
    ${kind === 'frame' ?
      picker(kind, 'as', 'Who to blame', c.others, a.as, o => owners[o]) : ''}
    ${button('askScheme', `Review ${esc(scheme.name)} · ${c.pct}%`, {
      value: kind, cls: 'wide', disabled: !c.ready
    })}
    ${!c.ready ? `<p class="muted">${esc(c.why || 'Your Fixer is busy.')}</p>` : ''}
  </section>`;
}
function fixerStatus(list) {
  if (list.some(s => s.ready)) return 'Ready';
  const why = list.find(s => /ready|turn|busy|rest/i.test(s.why || ''))?.why;
  const n = why?.match(/(?:in|for)\s+(\d+)\s+turn/i);
  if (n) return `Ready in ${turns(Number(n[1]))}`;
  const at = why?.match(/turn\s+(\d+)/i);
  if (at && Number(at[1]) > S.turn)
    return `Ready in ${turns(Number(at[1]) - S.turn)}`;
  return why || 'No target available.';
}
function rivalsSheet() {
  const deals = rules.deals(S);
  const list = rules.schemes(S, 1);
  return `${heading('Rivals')}
    <div class="spread"><b>${esc(STYLE[S.style].name)}</b>
      <span>Your word · <b>${esc(word(1))}</b></span></div>
    ${S.word[1] === 'rat' ?
      '<p class="bad">Your guards are 25% weaker. No new deals. Both rivals trust you less.</p>' : ''}
    ${reply ? `<div class="reply" role="status">${reply}</div>` : ''}
    ${rivals().map(o => rivalCard(o, deals.find(d => d.with === o))).join('')}
    ${feudSection()}
    <div class="spread fixer-heading"><h3>Your Fixer</h3>
      <strong class="${list.some(s => s.ready) ? 'good' : 'muted'}">
        ${esc(fixerStatus(list))}</strong></div>
    <p class="muted">One job every ${S.style === 'schemer' ? '2' : '3'} turns.
      Get caught twice in a row and your Fixer is out for 3 turns.</p>
    ${list.map(schemeCard).join('')}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`;
}
function confirmDeal() {
  const a = pending.action;
  let title, text, label;
  if (a.t === 'breakTruce') {
    title = `Break your truce with ${owners[a.with]}?`;
    label = 'Break the truce';
    text = `<p>You can attack each other again. ${esc(owners[a.with])} loses 4 points of trust in you.</p>
      <p class="bad">${S.word[1] === 'shaky' ?
        'You have already broken your word. Another break within 20 turns makes you a Rat.' :
        S.word[1] === 'rat' ? 'Your word is already Rat.' :
        'Your word becomes Shaky. Break another truce within 20 turns and you become a Rat.'}</p>
      <p>Rat lasts 8 turns. All your guards are 25% weaker.
        You cannot make new deals. Every rival loses 2 points of trust in you.</p>`;
  } else if (a.t === 'feud') {
    title = 'Force a feud?';
    label = 'Force a feud';
    text = `<p>${boss(a.a)} and ${boss(a.b)} lose their truce.
      Each trusts the other 2 points less.</p>
      <p>You can use this move once every 6 turns.</p>`;
  } else {
    title = `${pending.name} · ${pending.pct}% chance`;
    label = `Send your Fixer · ${pending.pct}%`;
    text = `<p>${esc(pending.text)}</p>
      <p>Target · ${boss(a.target)}</p>
      ${a.i != null ? `<p>Block · ${esc(here(a.i))}</p>` : ''}
      ${a.as != null ? `<p>Blame · ${boss(a.as)}</p>` : ''}
      <p class="muted">If caught, ${owners[a.target]} loses 2 points of trust in you.
        Two failures in a row put your Fixer out for 3 turns.</p>`;
  }
  return `${heading(title, false)}${text}
    ${button('confirmDeal', esc(label), { cls: 'primary wide' })}
    ${button('backRivals', 'Cancel and return to Rivals', { cls: 'wide' })}`;
}
function offerSheet() {
  const o = S.offer.from;
  const line = [...recap, ...S.log].reverse().find(e =>
    speaker(e) === o && (eventKind(e) === 'offer' ||
      /truce\?|offer.*truce/i.test(e.text || '')));
  return `${heading(`A truce with ${owners[o]}?`, false)}
    <div class="row">${portrait(o)}
      <p>${eventLine(line || {
        text: o === 3 ? 'Truce? We both have bigger problems.' :
          'Truce? Give me ten turns.'
      }, true, o)}</p></div>
    <p>For 10 turns, neither of you can attack the other’s blocks.</p>
    <p>Breaking a truce costs your word. Break two within 20 turns
      and you become a Rat for 8 turns.</p>
    ${button('accept', 'Accept', { cls: 'primary wide' })}
    ${button('decline', 'Turn it down', { cls: 'wide' })}`;
}

// Live battles.
function battleSquads(a, i) {
  const list = S.phase === 'defend' ?
    rules.defenders(S) : rules.foeSquads(S, a.id, i);
  const guards = list.filter(q => q.from === 'guard');
  const crew = list.filter(q => q.from === 'crew');
  const extra = [];
  const owner = S.own[i];

  if (!owner && i === MARK) {
    for (let n = 0; n < 2; n++) {
      extra.push({ kind: 'shooters', hp: 100, rank: 2, from: 'guard' });
    }
  } else if (owner && guards.length) {
    for (let n = 0; n < S.G[owner].guards - 1; n++) {
      extra.push({ ...guards[n % guards.length] });
    }
  }
  return [...guards, ...extra, ...crew];
}
function battleSquad({ kind, hp, rank }) {
  return { kind, hp, rank };
}
function foeInfo(o) {
  return o === 2 || o === 3 ?
    { who: GANG[o].name.toLowerCase(), name: `${owners[o]}'s crew` } :
    { who: 'locals', name: 'The locals' };
}
function defendSheet() {
  const d = S.defend;
  const a = army(d.army);
  const list = battleSquads(a, d.i);
  const o = d.by ?? a.o;
  return `${heading(`${owners[o]} is attacking ${here(d.i)}`, false)}
    ${districtNote(d.i)}
    <p>${boss(o)} has a <strong>${d.pct}%</strong> chance to win.</p>
    <div class="lineup">
      <div><b>${esc(foeInfo(o).name)}</b>${guardList(a.squads.map(q => q.kind))}</div>
      <div><b>Your defenders</b>${guardList(list.map(q => q.kind))}</div>
    </div>
    <div class="sticky">
      ${button('defend', 'Defend it yourself', { cls: 'primary wide' })}
      ${button('roll', 'Let it play out', { cls: 'secondary wide' })}
    </div>`;
}
function sendBattle(req) {
  if (!save()) {
    say('Could not save your game. Try again.');
    return;
  }
  remove(BATTLE_RES);
  if (!write(BATTLE_REQ, { ...req, map: S.map || 'corner' })) {
    say('Could not start the battle. Try again.');
    return;
  }
  location.href = 'battle.html';
}
function startDefence() {
  if (!started || busy || S.phase !== 'defend') return;
  const d = S.defend;
  const a = army(d.army);
  sendBattle({
    id: `${S.seed}-${S.turn}-${a.id}-${d.i}-defend-${Date.now()}`,
    mode: 'defend',
    i: d.i, name: here(d.i), army: a.id,
    seed: S.seed, level: S.level,
    mine: battleSquads(a, d.i).map(battleSquad),
    foe: {
      ...foeInfo(d.by ?? a.o),
      squads: a.squads.map(battleSquad)
    },
    odds: 100 - d.pct, from: d.from, turn: S.turn
  });
}
function startBattle() {
  const a = current(), i = target;
  if (!started || busy || page !== 'attack' || !a || a.o !== 1) return;
  const p = rules.preview(S, a.id, i);
  if (!p.ok) {
    announce(p.why);
    render();
    return;
  }

  const list = battleSquads(a, i);
  const o = p.owner || army(p.helper)?.o || 0;
  const from = p.path[p.path.length - 2] ?? a.at;
  sendBattle({
    id: `${S.seed}-${S.turn}-${a.id}-${i}-${Date.now()}`,
    i, name: here(i), army: a.id,
    seed: S.seed, level: S.level,
    mine: a.squads.map(battleSquad),
    foe: { ...foeInfo(o), squads: list.map(battleSquad) },
    odds: p.pct, from, turn: S.turn
  });
}

// Keep fight details even when the rules only return a short event.
function playerFight(old, next, action, preview, events) {
  const event = events.find(e =>
    eventKind(e) === 'fight' && (eventOwner(e) ?? 1) === 1);
  const a = old.armies.find(a => a.id === action.army);
  const b = next.armies.find(a => a.id === action.army);
  return {
    ...event,
    army: action.army,
    i: action.i,
    won: next.phase === 'claim',
    pct: event?.pct ?? preview.pct,
    before: event?.before ?? a.squads.map(q => q.hp),
    after: event?.after ?? b?.squads.map(q => q.hp) ?? a.squads.map(() => 0)
  };
}
function returnFromBattle() {
  activate(S);
  const req = read(BATTLE_REQ);
  const res = read(BATTLE_RES);
  if (saved && S.phase === 'defend') {
    started = true;
    armed = false;
    reopen = false;
    result = null;
    clearSelection();
    closePage();
  }
  try {
    if (!saved || !req || !res ||
        typeof req.id !== 'string' || !req.id || req.id !== res.id ||
        (req.map || 'corner') !== (S.map || 'corner') ||
        S.turn !== req.turn ||
        S.seed !== req.seed || S.level !== req.level) return;

    const same = (sent, expected) =>
      Array.isArray(sent) && sent.length === expected.length &&
      expected.every((q, n) => sent[n]?.kind === q.kind &&
        sent[n]?.hp === q.hp && sent[n]?.rank === q.rank);
    const validHp = (values, length) =>
      Array.isArray(values) && values.length === length &&
      values.every(n => Number.isInteger(n) && n >= 0 && n <= 100);

    if (req.mode === 'defend') {
      if (S.phase !== 'defend') return;
      const d = S.defend;
      const a = army(d.army);
      const list = battleSquads(a, d.i);
      if (req.army !== d.army || req.i !== d.i || req.from !== d.from ||
          req.odds !== 100 - d.pct || req.foe?.who !== foeInfo(d.by ?? a.o).who ||
          !same(req.mine, list) || !same(req.foe.squads, a.squads) ||
          typeof res.win !== 'boolean' || typeof res.quit !== 'boolean' ||
          !validHp(res.hp, list.length) ||
          !validHp(res.foeHp, a.squads.length)) return;

      // Extra guards fight live but have no campaign health to carry over.
      const guards = rules.defenders(S).filter(q => q.from === 'guard').length;
      const foeHp = res.hp.filter((v, n) =>
        n < guards || list[n].from === 'crew');
      return act({
        t: 'defended', win: res.win && !res.quit,
        hp: res.foeHp, foeHp
      });
    }

    if (S.phase !== 'you') return;
    const failed = () => {
      announce('That battle could not be counted. Your crew is still ready.');
    };
    const a = army(req.army);
    if (!a || a.o !== 1 || a.id !== req.army || !IDS.includes(req.i)) {
      failed();
      return;
    }
    const p = rules.preview(S, a.id, req.i);
    if (!p.ok) {
      failed();
      return;
    }
    const list = battleSquads(a, req.i);
    const o = p.owner || army(p.helper)?.o || 0;
    if (req.foe?.who !== foeInfo(o).who ||
        !same(req.mine, a.squads) || !same(req.foe?.squads, list) ||
        typeof res.win !== 'boolean' || typeof res.quit !== 'boolean' ||
        !validHp(res.hp, a.squads.length) ||
        !validHp(res.foeHp, list.length)) {
      failed();
      return;
    }

    const h = p.helper == null ? null : army(p.helper);
    const survivors = res.foeHp.filter((v, n) => list[n].from === 'crew');
    let n = 0;
    const foeHp = h ? h.squads.map(q => q.hp > 0 ? survivors[n++] : 0) : [];
    const action = {
      t: 'fought', army: a.id, i: req.i,
      win: res.win && !res.quit, hp: res.hp, foeHp
    };
    const out = rules.act(S, action);
    if (!out.ok) {
      failed();
      return;
    }

    const fight = playerFight(S, out.S, action, p, out.events || []);
    S = activate(out.S);
    ui = {
      ...ui, fight,
      battle: { pay: p.pay, loot: p.loot, manual: true }
    };
    rememberEvents(out.events || []);
    delete ui.rampage;
    result = fight;
    started = true;
    armed = false;
    reopen = false;
    clearSelection();
    closePage();
    camera(req.i);
    save();
  } finally {
    remove(BATTLE_REQ);
    remove(BATTLE_RES);
  }
}

function attackSheet() {
  const p = rules.preview(S, selected, target);
  const a = current(), helper = army(p.helper);
  if (!p.ok) return `${heading(here(target))}<p>${esc(p.why)}</p>`;
  const room = rules.room(S, 1);
  return `${heading(here(target))}
    ${districtNote(target)}
    <div class="versus">${odds(p.pct)}
      <div>${boss(p.owner)}
      <p>${money(p.pay)} / turn${S.looted[target]?.noPay > S.turn + 1
        ? ` starting turn ${S.looted[target].noPay}` : ''}</p>
      <p>${room.held} of ${room.max} blocks</p></div>
    </div>
    ${town() && room.held >= room.max ?
      '<p class="bad">No room to take another block. Upgrade HQ or loot and leave.</p>' : ''}
    <div class="lineup">
      <div><b>Your crew</b>${guardList(a.squads.map(q => q.kind))}</div>
      <div><b>Guards</b>${guardList(p.guards)}</div>
    </div>
    ${sabotageNote(target)}
    <p class="${p.match === 'good' ? 'good' : p.match === 'bad' ? 'bad' : ''}">
      ${esc(p.matchText)}</p>
    <p class="muted">${helper ? `${esc(helper.name)} helps defend.` : 'No crew comes to help.'}</p>
    ${button('why', `Why? ${svg(whyOpen ? 'minus' : 'plus')}`,
      { cls: 'why', attrs: `aria-expanded="${whyOpen}"` })}
    ${whyOpen ? `<div class="breakdown">
      ${parts('Your strength', p.parts.atk, p.atk)}
      ${parts('Their strength', p.parts.def, p.def)}
      <p>One roll at ${p.pct}%. Odds of 92% or more become 100%. Odds of 8% or less become 0%.</p>
      </div>` : ''}
    <div class="sticky">
      ${button('attack', `${svg('bolt')} Attack`, { cls: 'primary wide' })}
      ${button('battle', 'Fight it yourself', { cls: 'secondary wide' })}
      <p class="muted">Play the battle on the real streets. The odds above are for a quick attack.</p>
    </div>`;
}
function sabotageNote(i) {
  const until = S.sab?.[i]?.until;
  return until > S.turn ?
    `<p class="bad">Sabotaged. Guards are 30% weaker until turn ${until}.</p>` : '';
}
function blockSheet() {
  const i = target, p = rules.preview(S, ours()[0].id, i);
  const reach = ours().filter(a => route(a, i));
  const noPay = S.looted[i]?.noPay;
  const deal = rules.deals(S).find(d => d.with === S.own[i] && d.active);
  return `${heading(here(i))}
    ${districtNote(i)}
    <div class="spread">${boss(S.own[i])}
      <span>${money(payFor(i))} / turn</span></div>
    ${noPay > S.turn ? `<p class="bad">Pay resumes on turn ${noPay}.</p>` : ''}
    ${S.looted[i]?.until > S.turn ?
      `<p class="muted">Can be looted again on turn ${S.looted[i].until}.</p>` : ''}
    ${sabotageNote(i)}
    <div class="guards"><b>Guards</b> ${guardList(p.guards)}</div>
    ${town() && S.own[i] && blocks(S.own[i]) < 6 ?
      '<p class="muted">Under 6 blocks. Guards are 25% stronger.</p>' : ''}
    ${deal ? `<p>Truce until turn ${deal.until}. You cannot attack this block.</p>
      ${button('rivals', 'View your truce', { cls: 'wide' })}` : ''}
    ${reach.length ? `<p>Can reach this block</p>${reach.map(a =>
      button('reach', `${esc(a.name)} ${svg('go')}`, { value: a.id, cls: 'wide' })).join('')}` :
      deal ? '' : '<p class="muted">No ready crew can reach this block.</p>'}
    ${town() ? button('districts', 'View all districts', { cls: 'wide' }) : ''}`;
}
function roomLine() {
  if (!town()) return '';
  const r = rules.room(S, 1);
  return `<div class="room-line">
    <strong class="${r.held >= r.max ? 'cash' : ''}">Room ${r.held} of ${r.max}</strong>
    <span class="muted">${r.nextAt != null && r.nextMax > r.max ?
      `HQ ${r.nextAt} gives ${r.nextMax}` : 'HQ fully upgraded'}</span>
  </div>`;
}
function baseSheet() {
  const g = S.G[1];
  const icons = { shop: 'shop', barracks: 'yard', guards: 'tower', hq: 'home' };
  return `${heading('Your base')}
    <div class="spread"><strong class="cash">${S.free ? 'Unlimited money' : money(g.cash)}</strong>
      <span>${g.built ? 'Built this turn' : 'One upgrade this turn'}</span></div>
    ${roomLine()}
    ${rules.base(S, 1).map(b => `<section class="upgrade">
      <div class="spread"><strong>${svg(icons[b.k] || 'build')}
        ${esc(b.name)}</strong><span>Level ${b.level} of ${b.max}</span></div>
      <p>${esc(b.now)}</p>
      ${b.next != null ? `<p class="muted">Next · ${esc(b.next)}</p>
        ${button('build', `${svg('up')} Upgrade ${esc(b.name)} · ${S.free ? 'Free' : money(b.cost)}`,
          { value: b.k, cls: 'wide', disabled: !b.can })}
        ${!b.can && b.why ? `<p class="muted">${esc(b.why)}</p>` : ''}` :
        '<p class="good">Fully upgraded</p>'}
    </section>`).join('')}`;
}
function canRampage(id) {
  return id != null && S.phase === 'you' && S.style === 'muscle' &&
    special('rampage')?.ready &&
    rules.act(S, { t: 'rampage', army: id }).ok;
}
function rampageSheet() {
  const a = army(ui.rampage);
  return `<div class="result-title good">${svg('flag')} You won</div>
    <p><strong>${esc(a?.name)}</strong> · ${esc(here(a?.at))}</p>
    <h3>Rampage</h3>
    <p>Your crew can go again this turn.</p>
    <p class="muted">You can use Rampage once every 5 turns.</p>
    ${button('rampage', 'Rampage', { cls: 'primary wide' })}
    ${button('dismiss', 'Save Rampage for later', { cls: 'wide' })}`;
}
function fightSheet() {
  if (ui.rampage != null && S.phase === 'you') return rampageSheet();
  const f = result || ui.fight;
  const won = S.phase === 'claim';
  const a = army(S.claim?.army ?? f?.army);
  const i = S.claim?.i ?? f?.i;
  const details = ui.battle || {};
  const pay = details.pay ?? payFor(i);
  const room = rules.room(S, 1);
  const full = room.held >= room.max;
  const locked = (S.looted[i]?.until ?? 0) > S.turn;
  const take = won ? rules.act(S, { t: 'claim', how: 'take' }) : null;
  const loot = won ? rules.act(S, { t: 'claim', how: 'loot' }) : null;
  const lootUntil = loot?.ok ? loot.S.looted?.[i]?.until : null;
  return `<div class="result-title ${won ? 'good' : 'bad'}">
      ${svg(won ? 'flag' : 'home')} ${won ? 'You won' : 'You lost'}
    </div>
    <div class="spread"><strong>${esc(here(i))}</strong>
      ${f ? `<span>${f.pct}% odds</span>` : ''}</div>
    ${won ? districtNote(i) : ''}
    ${details.manual ? '<p class="muted">You fought it yourself.</p>' : ''}
    ${a && f ? `<div class="squads">${a.squads.map((q, n) =>
      squad({ ...q, hp: f.after[n] ?? q.hp }, n, f.before[n])).join('')}</div>` : ''}
    ${won ? `<div class="choices">
      ${town() && full ? '<p class="cash">Your HQ is full. Upgrade it for more room.</p>' : ''}
      ${button('take', `<strong>Take it</strong>
        <span>${take.ok ?
          (S.looted[i]?.noPay > S.turn + 1 ?
            `Stay here. Earn ${money(pay)} a turn from turn ${S.looted[i].noPay}.` :
            `Stay here and earn ${money(pay)} a turn.`) :
          esc(take.why || (full ? 'No room for another block.' : 'Unavailable.'))}</span>`,
        { cls: 'primary choice', disabled: !take.ok })}
      ${button('loot', `<strong>Loot and leave</strong>
        <span>${loot.ok ? `Get ${money(details.loot ?? pay * 3)} and head back.` :
          esc(loot.why || (locked ? 'Already looted.' : 'Unavailable.'))}</span>`,
        { cls: 'choice', disabled: !loot.ok })}
      ${loot.ok ? `<p class="muted">${rivals().includes(S.own[i]) ?
        `${owners[S.own[i]]} loses two paydays.` :
        'The block pays nothing for two paydays.'}
        ${lootUntil != null ? `Loot again on turn ${lootUntil}.` : ''}</p>` : ''}
    </div>` : `<p>Your crew heads home and misses two turns.</p>
      ${button('dismiss', 'Back to the map', { cls: 'primary wide' })}`}`;
}
function switchButton(action, text, checked) {
  return button(action, `<span>${text}</span><span class="switch"></span>`, {
    cls: 'switch-row', attrs: `role="switch" aria-checked="${checked}"`
  });
}
function menu() {
  const whole = started ? town() : mapChoice === 'town';
  return `${heading('Menu')}
    ${switchButton('sound', 'Sound', prefs.sound)}
    ${switchButton('liveDefence', 'Defend live', prefs.defend)}
    ${switchButton('free', 'Unlimited money (testing)', started ? S.free : prefs.free)}
    <p class="muted">Free upgrades for every gang, one each turn.</p>
    <h3>Move your game</h3>
    <p class="muted">Copy your save code here, then paste it in the other copy of the game.</p>
    <div class="row">${button('copyCode', 'Copy save code', { cls: 'grow' })}
    ${button('pasteCode', 'Load save code', { cls: 'grow' })}</div>
    <textarea id="code-box" rows="3" aria-label="Save code" placeholder="Paste a save code here, then tap Load save code"></textarea>
    <p class="muted" id="offline-note">${offlineNote()}</p>
    ${started ? button('restart', `${svg('reset')} Start over`, { cls: 'wide' }) : ''}
    <h3>How it works</h3>
    <ol>
      <li>Collect pay at the start of your turn.</li>
      <li>Move, attack or stay with each crew.</li>
      <li>Take a block or loot it and leave.</li>
      <li>Build one upgrade each turn.</li>
      ${whole ? `
        <li>Upgrade HQ for more room. Your home counts as a block.</li>
        <li>Barracks 3 gives you a second crew. Barracks 6 gives you a third.</li>
        <li>Landmarks pay double. Own a whole district for x1.5 pay there.
          Homes do not count for district control.</li>
        <li>Tap the blocks goal to see all eight districts.</li>
        <li>Gangs with fewer than 6 blocks have 25% stronger guards.</li>
        <li>At 22 blocks you become Boss of the Border.
          Your rivals target you first when you lead.</li>` : ''}
      <li>Dozer hits hard. Nikki makes deals, weakens guards and frames her rivals.</li>
      <li>Open Rivals to see who trusts you and why.</li>
      <li>A truce stops attacks between two gangs for 10 turns.</li>
      <li>Break one and your word becomes Shaky. Break another within 20 turns and you become a Rat for 8 turns.</li>
      <li>A Rat has 25% weaker guards, cannot make new deals and loses 2 points of trust with every rival.</li>
      <li>Send your Fixer to Scout a gang, Sabotage a block or Frame another gang for your recent attack or scheme.</li>
      <li>Your guards level sets your Den level. A stronger Den improves your odds.</li>
      <li>Muscle can use Rampage after a win. Schemer can break a truce between two rivals.</li>
      <li>End your turn. Dozer moves first, then Nikki.</li>
      <li>${whole ? 'Hold 44 blocks for 3 turns in a row to win.' :
        'Hold Downtown West for 3 turns in a row to win.'}</li>
    </ol>
    <p class="credit">Map data © OpenStreetMap contributors, Overture Maps Foundation. Contains modified Copernicus Sentinel data 2026.</p>`;
}
function historySheet() {
  const entries = reopen ? S.log.slice(-3).reverse() : recap;
  return `${heading(reopen ? 'Welcome back' : 'While your rivals moved')}
    ${entries.map(e => button('log', `<span>${eventLine(e)}</span>
      ${IDS.includes(e.i) ? svg('pin') : ''}`, {
        cls: `log-row ${milestone(e) ? 'milestone' : ''}`,
        value: e.i ?? '', disabled: !IDS.includes(e.i)
      })).join('')}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`;
}
function sheet() {
  if (started && S.phase === 'defend') return defendSheet();
  if (started && (S.phase === 'claim' || result || ui.rampage != null))
    return fightSheet();
  if (offering()) return offerSheet();
  switch (page) {
    case 'menu': return menu();
    case 'confirm': return `${heading('Start over?')}
      <p>This will replace your saved campaign with a new ${mapNames[mapChoice]} game.</p>
      <div class="row">${button('cancel', 'Keep this game', { cls: 'grow' })}
      ${button('reset', 'Start over', { cls: 'primary grow' })}</div>`;
    case 'base': return baseSheet();
    case 'districts': return districtsSheet();
    case 'rivals': return rivalsSheet();
    case 'deal': return confirmDeal();
    case 'squads': return squadSheet();
    case 'attack': return attackSheet();
    case 'move': return `${heading(here(target))}
      ${districtNote(target)}
      <p>${esc(current().name)} can move here this turn.</p>
      ${button('move', `${svg('move')} Move here`, { cls: 'primary wide' })}`;
    case 'block': return blockSheet();
    case 'history': return historySheet();
    case 'endWarning': return dock();
    default: return current() ? crewSheet() : '';
  }
}
function styleCard(k) {
  const s = STYLE[k];
  return button('style', `<strong>${esc(s.name)}</strong>
    <span class="good">${esc(s.strength)}</span>
    <span class="bad">${esc(s.weakness)}</span>
    <span>${esc(s.move)}</span>`, {
      value: k, cls: `style-card ${style === k ? 'chosen' : ''}`,
      attrs: `aria-pressed="${style === k}"`
    });
}
function mapCard(k) {
  const text = k === 'town' ?
    '86 blocks, 8 districts. Hold 44 for 3 turns to win. Long game.' :
    '18 blocks downtown. Hold Downtown West for 3 turns.';
  return button('mapChoice', `<strong>${mapNames[k]}</strong>
    <span>${text}</span>`, {
      value: k, cls: `style-card map-card ${mapChoice === k ? 'chosen' : ''}`,
      attrs: `aria-pressed="${mapChoice === k}"`
    });
}
function startScreen() {
  return `<div class="start-inner">
    <div class="eyebrow">${svg('pin')} Lloydminster</div>
    <h1>Postal<br>Code Wars</h1>
    <p>You, Dozer and Nikki fight for Lloydminster.</p>
    <div class="start-controls">
      ${saved ? button('continue',
        `<span>Continue · ${mapNames[saved.state.map || 'corner']}
          <small>Turn ${saved.state.turn} · ${esc(STYLE[saved.state.style].name)}</small></span>`,
        { cls: 'primary wide continue-game', disabled: !ready }) : ''}
      <div class="levels" role="group" aria-label="Difficulty">
        ${['easy', 'normal', 'hard'].map(l => button('level', cap(l), {
          value: l, cls: l === level ? 'chosen' : '',
          attrs: `aria-pressed="${l === level}"`
        })).join('')}
      </div>
      <p class="muted">${({
        easy: 'Rival crews are much weaker than yours.',
        normal: 'Rival crews are a bit weaker than yours.',
        hard: 'Rival crews are as strong as yours.'
      })[level]}</p>
      <strong>Pick your style for a new game</strong>
      <div class="style-cards" role="group" aria-label="Gang style">
        ${styleCard('muscle')}${styleCard('schemer')}
      </div>
      <strong>Pick your map</strong>
      <div class="style-cards map-cards" role="group" aria-label="Map for a new game">
        ${mapCard('town')}${mapCard('corner')}
      </div>
      ${button('start', 'Start', {
        cls: `${saved ? '' : 'primary'} wide`, disabled: !ready,
        aria: `Start a new game. ${mapNames[mapChoice]}. ${cap(level)}. ${STYLE[style].name}.`
      })}
      ${button('menu', `${svg('list')} Menu`, { cls: 'quiet wide' })}
    </div></div>`;
}
function finishScreen() {
  const won = S.phase === 'won';
  const goal = rules.goal(S);
  const lines = ui.finish?.length ? ui.finish :
    S.log.slice(-6).filter(e => ending(e) || eventKind(e) === S.phase);
  const winner = lines.map(eventOwner).find(o => rivals().includes(o));
  const o = won ? 1 :
    rivals().find(g => goal.hold[g] >= 3) ??
    winner ??
    (goal.kind === 'landmark' ? S.own[MARK] :
      rivals().sort((a, b) => blocks(b) - blocks(a))[0]);
  const name = owners[o];
  const reason = goal.kind === 'blocks' ?
    `${name} held ${goal.need} blocks for 3 turns.` :
    `${name} held ${here(MARK)} for 3 turns.`;
  const extra = [...new Set(lines.map(e => e.text).filter(t => t &&
    t !== reason && t !== `${name} won` && t !== `${name} won.`))];
  return `<div class="start-inner">
    ${portrait(o)}
    <h1>${esc(name)} won</h1>
    <p>${esc(reason)}</p>
    ${extra.map(t => `<p class="finish-event">${esc(t)}</p>`).join('')}
    ${ui.milestone ? `<p class="cash">${esc(ui.milestone)}</p>` : ''}
    <div class="stats">
      <div><b>${S.turn}</b>Turns</div>
      <div><b>${blocks(1)}</b>Your blocks</div>
      <div><b>${money(rules.income(S, 1).total)}</b>Pay / turn</div>
    </div>
    ${button('again', 'Play again', { cls: 'primary wide' })}
    ${button('keep', 'Keep playing', { cls: 'wide' })}</div>`;
}
function render() {
  activate(S);
  const end = started && ['won', 'lost'].includes(S.phase);
  const cover = !busy && (!started || end) && !page;
  const defending = started && S.phase === 'defend';
  const offeringNow = offering();
  const fighting = started && (S.phase === 'claim' || !!result || ui.rampage != null);
  const choice = defending || fighting || offeringNow;
  const panel = !busy && !cover && (page || (started && (current() || choice)));
  const normal = started && !busy && !end;
  const modal = choice ||
    ['menu', 'confirm', 'history', 'squads', 'base', 'rivals', 'deal', 'districts'].includes(page);
  $('campaign').classList.toggle('covered', !!cover || !!modal && !busy);
  $('campaign').classList.toggle('playing', started);
  $('world').inert = !!(busy || cover || modal || end);
  region('cover', cover ? (end ? finishScreen() : startScreen()) : '');
  region('hud', normal && !modal ? hud() : '');
  region('tools', normal && !modal ? button('overview', svg('map'), {
    cls: 'square', aria: 'Show the whole map'
  }) : '');
  region('dock', normal && !panel ? dock() : '');
  const tip = started && !end && !defending && !offeringNow && ui.rampage == null ?
    lesson() : null;
  const showTip = panel && tip && !result &&
    !['menu', 'confirm', 'history', 'squads', 'rivals', 'deal', 'districts'].includes(page);
  const panelKey = defending ? `defend-${S.defend.army}-${S.defend.i}` :
    offeringNow ? 'offer' : ui.rampage != null ? 'rampage' :
    fighting ? 'fight' : page || 'crew';
  if ($('sheet').dataset.page !== panelKey) {
    $('sheet').scrollTop = 0;
    $('sheet').dataset.page = panelKey;
  }
  region('sheet', panel ? `${showTip ? adviser() : ''}${sheet()}` : '');
  region('watch', busy ? `<div class="watch-copy">
      <strong>${enemyTurn ? 'Your rivals’ turn' : 'Your turn'}</strong>
      <span>${eventLine(watchEvent)}</span></div>
      ${button('skip', 'Skip', { cls: 'secondary' })}` : '');
  const note = started && !end && ui.milestone &&
    !(page === 'history' && recap.some(milestone)) ? ui.milestone : '';
  region('notice', !busy ? esc(!storageOK ?
    'Progress is not being saved. Keep this tab open.' : message || note) : '');

  document.querySelectorAll('#campaign .hint').forEach(el => el.classList.remove('hint'));
  ringTarget = null;
  if (started && !busy && tip && !end && (!modal || showTip || page === 'base')) {
    const [, action, value] = tip;
    if (action === 'target' || action === 'threat') ringTarget = value;
    else {
      const el = [...document.querySelectorAll('#campaign button[data-do]')]
        .find(b => b.dataset.do === action && !b.disabled && !b.closest('[hidden]'));
      el?.classList.add('hint');
    }
  }
  if (ready && !busy) {
    const a = current();
    const m = a && started && !modal && !end ? legal(a) : { move: [], attack: [] };
    const path = a && target != null && !modal ? route(a, target)?.path : null;
    if (defending) {
      const d = S.defend;
      const arrow = [d.from, d.i];
      map.show({
        select: null,
        targets: { move: [], attack: [{ i: d.i, path: arrow }] },
        path: arrow, mark: d.i
      });
      camera(arrow);
    } else {
      map.show({
        select: started && !modal ? selected : null,
        targets: a && target != null && path ? {
          move: m.move.filter(x => x.i === target),
          attack: m.attack.filter(x => x.i === target)
        } : m,
        path: path || null,
        mark: target ?? (started && !town() ? MARK : null)
      });
    }
  }
  if (view && ready) { const go = view; view = null; go(); }
  const tags = $('crew-tags');
  if (tags) {
    const hide = !started || cover || modal && !busy;
    tags.style.visibility = hide ? 'hidden' : '';
    tags.inert = !!(hide || busy);
  }
  const active = document.activeElement;
  if (active && active.closest?.('[hidden]')) {
    const first = $('campaign').querySelector(
      'section:not([hidden]) button:not(:disabled),header:not([hidden]) button:not(:disabled)');
    first?.focus({ preventScroll: true });
  }
}

function positionRing() {
  const ring = $('map-ring');
  const xy = ready && ringTarget != null ? map.screen(ringTarget) : null;
  ring.hidden = !xy;
  if (xy) ring.style.transform = `translate(${xy[0]}px,${xy[1]}px) translate(-50%,-50%)`;
  requestAnimationFrame(positionRing);
}

function clearMilestone() {
  if (!ui.milestone) return;
  delete ui.milestone;
  save();
}

function onBlock(i) {
  if (!started || busy || S.phase !== 'you' || result || $('world').inert) return;
  activate(S);
  i = Number(i);
  if (!IDS.includes(i)) return;
  clearMilestone();
  armed = false;
  announce('');
  const a = current();
  if (a && available(a)) {
    const m = legal(a);
    const move = m.move.find(x => x.i === i);
    const attack = m.attack.find(x => x.i === i);
    if (move || attack) {
      target = i;
      page = move ? 'move' : 'attack';
      whyOpen = false;
      camera(a.at, i);
    } else if (i === a.at) closePage();
    else {
      const p = rules.preview(S, a.id, i);
      announce(p.why || 'This block is out of reach.');
    }
  } else look(i);
  render();
}
function onArmy(id) {
  if (!started || busy || S.phase !== 'you' || result || $('world').inert) return;
  const a = army(id);
  if (!a) return;
  clearMilestone();
  armed = false;
  if (a.o === 1) select(a.id);
  else return onBlock(a.at);
  render();
}

function begin(continuing) {
  if (!ready) return;
  if (continuing && saved) {
    S = activate(saved.state);
    ui = { ...saved.ui };
  } else {
    S = freshGame(Date.now() % 1e9, level, style, mapChoice);
    ui = { teach: !prefs.seen };
  }
  started = true;
  armed = false;
  result = null;
  picks = {};
  recap = Array.isArray(ui.recap) ? [...ui.recap] : [];
  clearSelection();
  closePage();
  reopen = !!continuing;
  if (ui.rampage != null && !canRampage(ui.rampage)) delete ui.rampage;
  if (continuing && S.phase === 'you' && S.log.length && ui.rampage == null)
    page = 'history';
  if (S.phase === 'claim') result = ui.fight || null;
  const persisted = save();
  if (persisted && !continuing) remove(BACK);
  map.sync(S);
  if (!continuing && town()) camera(HOME[1]);
  else if (S.phase === 'claim') camera(S.claim.i);
  else wholeMap();
  render();
}

function wait(ms) {
  if (skipping || motion.matches) return Promise.resolve();
  return new Promise(resolve => {
    const timer = setTimeout(finish, ms);
    function finish() {
      clearTimeout(timer);
      wake = null;
      resolve();
    }
    wake = finish;
  });
}
function skip() {
  skipping = true;
  try { map.skip(); } catch {}
  wake?.();
}
function replayEvent(e, old) {
  const t = eventKind(e);
  const o = eventOwner(e);
  const a = old.armies.find(a => a.id === e.army);
  const single = old.armies.filter(a => a.o === o);
  return {
    ...e, t, o,
    army: e.army ?? (single.length === 1 ? single[0].id : undefined),
    defender: e.defender ?? old.own[e.i],
    path: e.path ?? (a && e.i != null ? [a.at, e.i] : undefined)
  };
}
function worthShowing(e) {
  return !!e.text && (milestone(e) || ending(e) || rivals().includes(speaker(e)) ||
    ['fight', 'take', 'loot', 'lost', 'home', 'scheme', 'offer',
      'truce', 'breakTruce', 'feud', 'frame', 'sabotage', 'scout'].includes(eventKind(e)));
}
function dealReply(action, events) {
  if (action.t === 'offer') {
    const line = events.find(e => speaker(e) === action.to && e.text) ||
      events.find(e => e.text);
    if (line) return eventLine(line, true, action.to);
    const accepted = rules.deals(S).some(d => d.with === action.to && d.active);
    return `${boss(action.to)} ${accepted ? 'accepted your truce.' : 'turned down your truce.'}`;
  }
  const lines = events.filter(e => e.text);
  return lines.length ? lines.map(e => `<p>${eventLine(e)}</p>`).join('') :
    action.t === 'feud' ? 'Their truce is over.' :
    action.t === 'breakTruce' ? 'Your truce is over.' : 'Your Fixer finished the job.';
}
async function act(action) {
  if (!started || busy) return { S, ok: false, why: 'Please wait.', events: [] };
  activate(S);
  const old = S;
  const before = action.t === 'attack' ?
    rules.preview(S, action.army, action.i) : null;
  const out = rules.act(S, action);
  if (!out.ok) {
    announce(out.why);
    render();
    return out;
  }

  const rivalTurn = ['end', 'roll', 'defended'].includes(action.t);
  const diplomacy = ['offer', 'breakTruce', 'scheme', 'feud'].includes(action.t);
  const claimedArmy = old.claim?.army;
  if (action.t === 'end') {
    write(BACK, { ...old, _campaignUI: ui });
    ui.recap = [];
  }
  S = activate(out.S);
  const events = out.events || [];
  rememberEvents(events);
  if (rivalTurn) {
    recap = [
      ...(Array.isArray(ui.recap) ? ui.recap : []),
      ...events.filter(worthShowing)
    ];
    if (S.phase === 'defend' || S.offer) ui.recap = recap;
    else delete ui.recap;
  }
  if (action.t === 'answer') delete ui.recap;

  const fight = action.t === 'attack' ?
    playerFight(old, S, action, before, events) : null;
  delete ui.rampage;
  if (fight) {
    ui.fight = fight;
    ui.battle = { pay: before.pay, loot: before.loot };
  } else if (action.t === 'claim') {
    delete ui.fight;
    delete ui.battle;
    if (canRampage(claimedArmy)) ui.rampage = claimedArmy;
  }
  if (ui.teach && S.turn > 3) {
    prefs.seen = true;
    ui.teach = false;
    preferences();
  }
  save();

  armed = false;
  result = null;
  announce('');
  const keepSquads = ['squad', 'fill'].includes(action.t);
  if (!keepSquads) {
    clearSelection();
    page = '';
  }
  if (action.t === 'build') fx('build');
  if (action.t === 'claim') fx('coin');
  enemyTurn = rivalTurn;
  const playEvents = enemyTurn || events.some(e =>
    animated.has(eventKind(e)) || milestone(e) || ending(e));
  skipping = motion.matches;
  busy = playEvents;
  if (playEvents) try { map.resume(); } catch {}
  if (enemyTurn) wholeMap();
  watchEvent = events[0] || { text: 'Moving crews.' };
  if (busy) render();

  try {
    if (playEvents && !skipping) {
      for (const event of events) {
        if (skipping) break;
        const e = replayEvent(event, old);
        watchEvent = e;
        if (['march', 'fight', 'take', 'loot'].includes(e.t) && IDS.includes(e.i)) {
          const from = old.armies.find(a => a.id === e.army)?.at;
          camera(e.path?.length ? e.path : [from, e.i]);
        }
        render();
        if (animated.has(e.t)) {
          try {
            // A fight without a result can still be followed on the map.
            if (e.t !== 'fight' || typeof e.won === 'boolean') await map.play(e);
          } catch {}
        }
        if (milestone(e) || ending(e)) await wait(1800);
        else if (enemyTurn) await wait(animated.has(e.t) ? 320 : 1000);
      }
    }
  } finally {
    busy = false;
    skipping = false;
    enemyTurn = false;
    map.sync(S);
    if (rivalTurn || ['claim', 'move', 'hold'].includes(action.t)) wholeMap();
    if (S.phase === 'won' || S.phase === 'lost') {
      result = null;
      page = '';
      fx(S.phase === 'won' ? 'win' : 'lose');
    } else if (fight) {
      result = fight;
      fx(fight.won ? 'win' : 'lose');
    } else if (rivalTurn) {
      reopen = false;
      picks = {};
      if (S.phase !== 'defend' && recap.length) page = 'history';
    } else if (diplomacy) {
      pending = null;
      page = 'rivals';
      reply = dealReply(action, events);
      $('sheet').scrollTop = 0;
      $('live').textContent = events.map(e => e.text).filter(Boolean).join(' ');
    } else if (action.t === 'answer') {
      reopen = false;
      if (recap.length) page = 'history';
      announce(events.find(e => e.text)?.text ||
        (action.yes ? 'Truce accepted.' : 'You turned it down.'));
    } else if (action.t === 'rampage') {
      select(action.army);
      announce('Your crew can go again this turn.');
    } else if (action.t === 'build') {
      announce(events.find(e => eventKind(e) === 'build')?.text || 'Upgrade complete.');
    }
    if (events.some(milestone) && ui.milestone)
      $('live').textContent = ui.milestone;
    render();
  }
  return out;
}

function doAdvice() {
  const tip = lesson();
  if (tip) {
    const [, action, value] = tip;
    if (action === 'select') select(value);
    else if (action === 'target') return onBlock(value);
    else if (action === 'base') page = 'base';
    else if (action === 'threat') {
      camera(value);
      finishTips();
    } else if (action === 'overview') {
      wholeMap();
      finishTips();
    } else {
      document.querySelector('#campaign .hint')?.focus({ preventScroll: false });
    }
    return;
  }
  const d = rules.advice(S).do;
  if (!d) return;
  if (d.t === 'select') select(d.army);
  if (d.t === 'look') { clearSelection(); look(d.i); }
  if (d.t === 'base') page = 'base';
  if (d.t === 'districts' && town()) {
    clearSelection();
    page = 'districts';
  }
  if (['rivals', 'scheme', 'offer'].includes(d.t)) openRivals();
  if (d.t === 'end') return endTurn();
}
function endTurn() {
  const idle = ours().filter(available);
  if (idle.length && !armed) {
    armed = true;
    select(idle[0].id);
    announce(idle.length === 1 ? '1 crew hasn’t moved.' : `${idle.length} crews haven’t moved.`);
    page = 'endWarning';
    return;
  }
  return act({ t: 'end', live: prefs.defend });
}

$('campaign').addEventListener('change', event => {
  const el = event.target.closest('select[data-scheme]');
  if (!el || busy || page !== 'rivals' || !started || S.phase !== 'you') return;
  const { scheme, field } = el.dataset;
  if (!['scout', 'sabotage', 'frame'].includes(scheme) ||
      !['target', 'i', 'as'].includes(field)) return;
  if (field === 'target') picks[scheme] = {};
  picks[scheme] = { ...picks[scheme], [field]: Number(el.value) };
  reply = null;
  announce('');
  render();
});

$('campaign').addEventListener('click', event => {
  const b = event.target.closest('button[data-do]');
  if (!b || b.disabled || b.closest('[hidden]')) return;
  const action = b.dataset.do, value = b.dataset.value;
  if (busy) {
    if (action === 'skip') skip();
    return;
  }
  if (S.phase === 'defend' && started &&
      !['defend', 'roll'].includes(action)) return;
  if (S.phase === 'claim' && started &&
      !['take', 'loot', 'skipTips', 'advice'].includes(action)) return;
  if (offering() && !['accept', 'decline'].includes(action)) return;
  if (started && ui.rampage != null &&
      !['rampage', 'dismiss'].includes(action)) return;
  activate(S);
  if (started && ui.milestone) clearMilestone();
  if (action !== 'end' && action !== 'advice') armed = false;
  if (action !== 'sound') fx('tap');
  announce('');
  switch (action) {
    case 'level': level = value; break;
    case 'style': style = value; break;
    case 'mapChoice':
      if (['town', 'corner'].includes(value)) mapChoice = value;
      break;
    case 'continue': return begin(true);
    case 'start':
      if (saved) page = 'confirm';
      else return begin(false);
      break;
    case 'again':
      started = false;
      saved = null;
      style = 'muscle';
      mapChoice = 'town';
      clearSelection();
      closePage();
      break;
    case 'keep': return act({ t: 'keepPlaying' });
    case 'menu': page = 'menu'; break;
    case 'restart':
      started = false;
      style = 'muscle';
      mapChoice = 'town';
      level = S.level;
      clearSelection();
      closePage();
      break;
    case 'cancel': page = started ? 'menu' : ''; break;
    case 'reset': return begin(false);
    case 'sound':
      prefs.sound = !prefs.sound;
      preferences();
      $('m-snd')?.setAttribute('aria-checked', String(prefs.sound));
      if (prefs.sound) fx('tap');
      break;
    case 'liveDefence':
      prefs.defend = !prefs.defend;
      preferences();
      break;
    case 'free':
      prefs.free = !(started ? S.free : prefs.free);
      preferences();
      if (started) { S = { ...S, free: prefs.free }; save(); }
      break;
    case 'copyCode': {
      const raw = loadSave(KEY) ? read(KEY) : loadSave(BACK) ? read(BACK) : null;
      const box = $('code-box');
      if (!raw) { say('Start a game first.'); break; }
      const code = toCode(raw);
      if (box) { box.value = code; box.select(); }
      Promise.resolve().then(() => navigator.clipboard.writeText(code))
        .then(() => say('Save code copied.'), () => say('Save code is in the box. Copy it from there.'));
      return;
    }
    case 'pasteCode': {
      const raw = fromCode($('code-box')?.value || '');
      const loaded = raw && loadSave(KEY, raw);
      if (!loaded) {
        say('That save code did not work. Copy the whole code and try again. Your game is unchanged.');
        return;
      }
      try {
        const old = localStorage.getItem(KEY);
        if (old && loadSave(KEY)) localStorage.setItem(BACK, old);
        localStorage.setItem(KEY, JSON.stringify({
          ...loaded.state, _campaignUI: loaded.ui
        }));
      } catch {
        storageOK = false;
        activate(S);
        say('This browser could not store the save. Your game is unchanged.');
        return;
      }
      activate(loaded.state);
      remove(BATTLE_REQ);
      remove(BATTLE_RES);
      location.reload();
      return;
    }
    case 'close':
      if (page) closePage();
      else clearSelection();
      break;
    case 'dismiss':
      result = null;
      delete ui.fight;
      delete ui.battle;
      delete ui.rampage;
      save();
      break;
    case 'skipTips': finishTips(); break;
    case 'advice': doAdvice(); break;
    case 'overview': wholeMap(); break;
    case 'landmark': clearSelection(); look(MARK); break;
    case 'districts':
      if (!town()) return;
      clearSelection();
      closePage();
      page = 'districts';
      break;
    case 'district':
      if (!town() || !LANDMARKS.includes(Number(value))) return;
      clearSelection();
      closePage();
      look(Number(value));
      break;
    case 'select': select(value); break;
    case 'reach': {
      const i = target;
      select(value);
      return onBlock(i);
    }
    case 'log':
      clearSelection();
      closePage();
      if (value) look(Number(value));
      break;
    case 'rivals': openRivals(); break;
    case 'offer': return act({ t: 'offer', to: Number(value), kind: 'truce' });
    case 'askBreak':
      pending = { action: { t: 'breakTruce', with: Number(value) } };
      page = 'deal';
      break;
    case 'askFeud': {
      const [a, b] = rivals();
      if (!a || !b || !special('feud')?.ready) return;
      pending = { action: { t: 'feud', a, b } };
      page = 'deal';
      break;
    }
    case 'askScheme': {
      const scheme = rules.schemes(S, 1).find(s => s.kind === value);
      if (!scheme) return;
      const c = schemeChoice(scheme);
      if (!c.ready) { say(c.why); return; }
      pending = {
        action: c.action, pct: c.pct,
        name: scheme.name, text: scheme.text
      };
      page = 'deal';
      break;
    }
    case 'confirmDeal':
      if (pending) return act(pending.action);
      break;
    case 'backRivals': openRivals(); break;
    case 'accept': return act({ t: 'answer', yes: true });
    case 'decline': return act({ t: 'answer', yes: false });
    case 'rampage': return act({ t: 'rampage', army: ui.rampage });
    case 'base': page = 'base'; break;
    case 'build': return act({ t: 'build', k: value });
    case 'squads': page = 'squads'; break;
    case 'backCrew': page = ''; break;
    case 'kind': {
      const [n, kind] = value.split('/');
      return act({ t: 'squad', army: selected, n: Number(n), kind });
    }
    case 'fill': return act({ t: 'fill', army: selected });
    case 'hold': return act({ t: 'hold', army: selected });
    case 'why': whyOpen = !whyOpen; break;
    case 'move': return act({ t: 'move', army: selected, i: target });
    case 'attack': return act({ t: 'attack', army: selected, i: target });
    case 'battle': return startBattle();
    case 'defend': return startDefence();
    case 'roll': return act({ t: 'roll' });
    case 'take':
    case 'loot': return act({ t: 'claim', how: action });
    case 'end':
      endTurn();
      if (busy) return;
      break;
    default: return;
  }
  render();
});

window.pcwCampaign = {
  onBlock: i => { onBlock(i); render(); },
  get S() { return S; },
  act,
  get busy() { return busy; }
};

function mapReady() {
  if (mapStarted) return;
  mapStarted = true;
  activate(S);
  map.setup({ getState: () => S, onBlock, onArmy });
  ready = true;
  $('load').hidden = true;
  map.sync(S);
  map.overview();
  returnFromBattle();
  if (!busy) {
    map.sync(S);
    render();
  }
}
render();
positionRing();

// A cached campaign page may still show the crew before it fought.
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

if (terrain.hooks) {
  const previous = terrain.hooks.ready;
  terrain.hooks.ready = (...args) => {
    try { previous?.(...args); } finally { mapReady(); }
  };
}
if (window.pcwReady === true) mapReady();
else if (window.pcwReady?.then) window.pcwReady.then(mapReady);
else {
  const poll = setInterval(() => {
    if (ready || window.pcwReady === true) {
      clearInterval(poll);
      mapReady();
    }
  }, 100);
}
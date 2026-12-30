// campaign-ui.js
import * as rules from './turn.js';
import * as map from './maplayer.js';
import * as terrain from './map.js';
import * as corner from './corner.js';
import {
  IDS, NAME, SIZE, HOME, MARK, MAP, DISTRICT, LANDMARKS, useMap
} from './corner.js';
import { face } from './faces.js';
import { icon, sound } from './ui.js';
import * as board from './board.js';
import * as war from './war.js';
import * as raids from './raidshow.js';

const $ = id => document.getElementById(id);
const KEY = 'pcw-campaign-v1';
const BACK = KEY + '-back';
const PREF = KEY + '-preferences';
const BATTLE_REQ = 'pcw-battle-req';
const BATTLE_RES = 'pcw-battle-res';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const kinds = ['shields', 'bikers', 'shooters', 'bruisers'];
const emblems = { shields: 'sec', bikers: 'bik', shooters: 'sht', bruisers: 'enf' };
const { GANG, STYLE, LANDMARK_PERK } = rules;
const owners = ['Locals', ...[1, 2, 3, 4].map(o => GANG[o].name)];
const styles = ['muscle', 'schemer', 'money'];
const squadTypes = Object.fromEntries(styles.map((style, n) => {
  const q = rules.specialSquad(style);
  return [q.kind, {
    ...q, style, emblem: ['enf', 'bik', 'sec'][n],
    battleKind: ['wrecking', 'masked', 'security'][n]
  }];
}));
const perks = {
  roadboss: ['Road boss', 'This crew can attack one block farther.'],
  bulldog: ['Bulldog', 'This crew is 25% stronger when guarding.'],
  ghost: ['Ghost', 'An ambushed crew misses its next turn.'],
  collector: ['Collector', 'This crew gets 50% more loot.'],
  medic: ['Medic', 'Each squad heals 25 more health each turn.'],
  veteran: ['Veteran', 'This crew is 10% stronger.']
};
const animated = new Set(['march', 'fight', 'take', 'home', 'lost', 'loot', 'buyout']);
const mapNames = { town: 'Whole town', corner: 'Quick game' };
const money = n => '$' + Number(n || 0).toLocaleString('en-CA');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const signed = n => n > 0 ? `+${n}` : String(n);
const svg = name => {
  try { return icon(name) || ''; } catch { return ''; }
};

const RIVAL_EVENT_MS = 1100;
const RIVAL_REPLAY_MS = 6600;
const QUIET_RECAP_MS = 2800;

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

const prefs = { guide: true, sound: true, free: true, defend: true, seen: false, ...read(PREF) };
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
    const whole = state.map === 'town';
    const allowed = whole ? [1, 2, 3, 4] : [1, 2, 3];
    if (!Number.isInteger(state.v) || state.v < 1 ||
        !Array.isArray(state.armies) || !Array.isArray(state.log) ||
        !state.G?.[1] || !state.G?.[2] ||
        !['you', 'claim', 'defend', 'won', 'lost'].includes(state.phase) ||
        !IDS.every(i => state.own?.[i] === 0 || allowed.includes(state.own?.[i])) ||
        (state.phase === 'claim' && !state.claim) ||
        (state.phase === 'defend' && !state.defend)) return null;

    if (rules.check(state).length) return null;
    if (!Array.isArray(state.gangs) ||
        !state.gangs.includes(1) || !state.gangs.includes(2) ||
        !state.gangs.every(o => allowed.includes(o) && GANG[o] && state.G[o]) ||
        !IDS.every(i => !state.own[i] || state.gangs.includes(state.own[i])) ||
        !(whole ? styles : styles.slice(0, 2)).includes(state.style)) return null;

    if (state.pick && (!whole ||
        !state.armies.some(a => a.o === 1 && a.id === state.pick.army) ||
        !Array.isArray(state.pick.options) || state.pick.options.length !== 2 ||
        !state.pick.options.every(k => Object.hasOwn(perks, k)))) return null;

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
    for (const key of ['recap', 'elsewhere', 'finish', 'lastRecap', 'lastElsewhere']) {
      if (!Array.isArray(ui[key])) delete ui[key];
      else ui[key] = ui[key].filter(e => e && typeof e === 'object');
    }
    if (typeof ui.milestone !== 'string') delete ui.milestone;
    if (!Number.isFinite(ui.replayUsed)) delete ui.replayUsed;
    else ui.replayUsed = Math.max(0, Math.min(RIVAL_REPLAY_MS, ui.replayUsed));
    if (!Number.isInteger(ui.truceAlert)) delete ui.truceAlert;
    const validOwner = o => o === 0 || state.gangs.includes(o);
    if (!ui.turnOwners ||
        !IDS.every(i => validOwner(ui.turnOwners[i]))) {
      delete ui.turnOwners;
    }

    for (const key of ['turnLoot', 'lastLoot']) {
      if (!Array.isArray(ui[key])) delete ui[key];
      else ui[key] = ui[key]
        .filter(x => x && IDS.includes(x.i))
        .map(x => ({ i: x.i, full: x.full === true }));
    }

    if (!Array.isArray(ui.changes)) delete ui.changes;
    else ui.changes = ui.changes.filter(x =>
      x && IDS.includes(x.i) && validOwner(x.from) &&
      validOwner(x.to) && x.from !== x.to);

    if (!Array.isArray(ui.changes)) delete ui.flashPending;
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
let result = null, recap = [], elsewhere = [], watchEvent = null, enemyTurn = false;
let ringTarget = null, wake = null, mapStarted = false;
let whyOpen = false, reopen = false;
let pending = null, reply = null;
let picks = {};
let quietRecap = false, toastTimer = null;
let displayedAdvice = null;
let baseFocus = '';
let replayUsed = 0;
let moreOpen = false;
let raiding = false, raidDone = null, raidCrew = null;
const underRaid = () => started && town() && S.phase === 'you' && !!S.raids?.now;
let flashFrame = 0;

const town = () => S.map === 'town';
const army = id => S.armies.find(a => String(a.id) === String(id));
const ours = () => S.armies.filter(a => a.o === 1);
const rivals = () => S.gangs.filter(o => o !== 1);
const masters = () => town() ? rules.vassals(S) : {};
const independent = () => rivals().filter(o => !masters()[o]);
const available = a => a && !a.done && !a.out && !a.resting;
const current = () => army(selected);
const blocks = o => IDS.filter(i => S.own[i] === o).length;
const counted = o => {
  const v = masters();
  return S.gangs.reduce((n, g) =>
    n + (g === o || v[g] === o ? blocks(g) : 0), 0);
};
const worksFor = o => {
  const master = masters()[o];
  return master ? `Works for ${master === 1 ? 'You' : owners[master]}` : '';
};
const picking = () => started && town() && S.phase === 'you' && !!S.pick;
const here = i => NAME[i] || 'Home';
const homeId = o => o === 4 && town() ? 154 : HOME[o];
const homeOwner = i => rivals().find(o => homeId(o) === i);
const home = a => a.at === homeId(a.o);
const hidden = a => town() && a?.o !== 1 && a?.stance === 'ambush';
const health = a => Math.round(a.squads.reduce((n, q) => n + q.hp, 0) /
  Math.max(1, a.squads.length));
const legal = a => available(a) ? rules.moves(S, a.id) : { move: [], attack: [] };
const route = (a, i) => {
  const m = legal(a);
  return m.move.find(x => x.i === i) || m.attack.find(x => x.i === i);
};

// Both the map and the cards use the same return timer.
const status = a => map.returnStatus(a) || (a.done ? 'Done' : 'Ready');

function squadCapacity() {
  const level = S.G[1].barracks;
  return town() && level >= 6 ? 5 : level >= 4 ? 4 : 3;
}
function emptySlots(a) {
  return Math.max(0, squadCapacity() - a.squads.length);
}
function slotText(a) {
  const n = emptySlots(a);
  return n ? `${n} empty ${n === 1 ? 'slot' : 'slots'}` : '';
}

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
const ambushed = e => !!e && (eventKind(e) === 'ambush' ||
  !!e.ambush || !!e.ambushed || /\bambush(?:ed)?!/i.test(e.text || ''));
const offering = () => started && S.phase === 'you' && S.offer?.kind === 'truce';
const word = o => cap(S.word?.[o] || 'solid');
const turns = n => `${n} ${n === 1 ? 'turn' : 'turns'}`;
const milestone = e => ['boss', 'border', 'watch', 'bossOfTheBorder'].includes(eventKind(e)) ||
  /boss of the border|watching you now/i.test(e?.text || '');
const ending = e => ['win', 'won', 'lose', 'loss', 'victory', 'defeat'].includes(eventKind(e)) ||
  /\b(wins? the game|won the game|you won|you lost|held 44 blocks)\b/i.test(e?.text || '');

function snapshotOwners() {
  return Object.fromEntries(IDS.map(i => [i, S.own[i]]));
}

function ensureTurnSnapshot() {
  if (!ui.turnOwners) ui.turnOwners = snapshotOwners();
  if (!Array.isArray(ui.turnLoot)) ui.turnLoot = [];
}

function recordLoot(i, full) {
  if (!IDS.includes(i)) return;
  ensureTurnSnapshot();
  const existing = ui.turnLoot.find(x => x.i === i);
  if (existing) existing.full ||= !!full;
  else ui.turnLoot.push({ i, full: !!full });
}

function recordAutomaticLoot(action, preview, events) {
  if (!preview || S.phase === 'claim') return;
  const looted = events.some(e =>
    eventKind(e) === 'loot' &&
    (e.i == null || e.i === action.i) &&
    (eventOwner(e) == null || eventOwner(e) === 1));
  if (looted) recordLoot(action.i, preview.room?.full);
}

function finishTurnSnapshot() {
  ensureTurnSnapshot();
  ui.changes = IDS.filter(i => ui.turnOwners[i] !== S.own[i])
    .map(i => ({ i, from: ui.turnOwners[i], to: S.own[i] }));
  ui.lastLoot = ui.turnLoot.map(x => ({ ...x }));
  ui.turnLoot = [];
  ui.turnOwners = snapshotOwners();
  ui.flashPending = !!(ui.changes.length || ui.lastLoot.length);
}

function changeSummary() {
  if (!Array.isArray(ui.changes)) return '';
  const gained = ui.changes.filter(x => x.to === 1).length;
  const lost = ui.changes.filter(x => x.from === 1).length;
  return `You gained ${gained}, lost ${lost}`;
}

function changeRows() {
  const changes = ui.changes || [];
  const mine = changes.filter(x => x.from === 1 || x.to === 1);
  const loot = ui.lastLoot || [];
  return mine.map(x => button('log',
    `<span class="${x.to === 1 ? 'good' : 'bad'}">
      ${x.to === 1 ? '+' : '-'} ${esc(here(x.i))}
      · ${esc(owners[x.to])}</span>${svg('pin')}`,
    { cls: 'log-row', value: x.i })).join('') +
    loot.map(x => button('log',
      `<span class="cash">${esc(here(x.i))} · Looted${x.full ? ' (no room)' : ''}</span>${svg('pin')}`,
      { cls: 'log-row', value: x.i })).join('');
}

function scheduleTurnFlash() {
  if (!ready || !started || busy || S.phase !== 'you' ||
      !ui.flashPending || page || current() || result ||
      offering() || picking() || ui.rampage != null ||
      document.hidden || flashFrame) return;

  flashFrame = requestAnimationFrame(() => {
    flashFrame = 0;
    if (!started || busy || page || current() || result ||
        S.phase !== 'you' || offering() || picking() ||
        ui.rampage != null || !ui.flashPending ||
        document.hidden) return;
    const changes = ui.changes || [];
    const loot = ui.lastLoot || [];
    const ids = [...new Set([
      ...changes.map(x => x.i), ...loot.map(x => x.i)
    ])];
    if (ids.length) map.frame(ids, { min: 1300 });
    map.flashChanges(changes, loot);
    delete ui.flashPending;
    save();
  });
}

function canFillCrew(a) {
  return !!a && a.o === 1 && S.phase === 'you' &&
    emptySlots(a) > 0 &&
    !!rules.act(S, { t: 'fill', army: a.id }).ok;
}

function readyToFill() {
  return ours().find(a => available(a) && canFillCrew(a));
}

function fillAdvice(a) {
  return {
    text: `Fill ${a.name}’s ${slotText(a)}.`,
    action: { t: 'fill', army: a.id }
  };
}

function fullRoomAdvice() {
  if (!town()) return null;
  const room = rules.room(S, 1);
  const preview = page === 'attack' && current() && target != null ?
    rules.preview(S, selected, target) : null;
  const full = preview?.ok ?
    !!preview.room?.full : room.full === true || room.held >= room.max;
  if (!full) return null;
  const hq = rules.base(S, 1).find(b => b.k === 'hq');
  if (!hq || hq.next == null) return null;
  return {
    text: hq.can ?
      'Upgrade HQ first. You need room to keep more blocks.' :
      S.G[1].built ?
        'Your HQ is full. Upgrade it next turn for more room.' :
        'Your HQ is full. Check the next HQ upgrade.',
    action: { t: 'build', k: 'hq' }
  };
}

function crewPortrait(a) {
  const pin = map.crewIdentity(S, a);
  return `<span class="crew-portrait"
    style="--crew-colour:${pin.colour};--crew-hue:${(pin.number - 1) * 55}deg">
    ${portrait(a.o)}
    <b class="crew-number" aria-hidden="true">${pin.number}</b>
  </span>`;
}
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
  if (started) ensureTurnSnapshot();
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
  if (n) {
    n.classList.remove('recap-toast');
    n.textContent = text;
    n._html = null;
    n.hidden = false;
    positionNotice();
  }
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
  baseFocus = '';
  announce('');
}
function openRivals() {
  clearSelection();
  pending = null;
  reply = null;
  page = 'rivals';
}
function openBase(focus = '') {
  clearSelection();
  pending = null;
  reply = null;
  baseFocus = focus;
  page = 'base';
  if (town()) {
    if (focus === 'guards' || board.building(focus)) lookAt(focus);
    else lookAt('hq', true);
  }
}
// ---------- your base, built on the real block ----------
let placing = null; // the building being put down or moved
const WHAT = {
  hq: 'The heart of your base. A bigger HQ lets you hold more blocks.',
  shop: 'Sells anything. Pays you every turn.',
  barracks: 'Trains your crews. Higher levels add crews and squads.',
  guards: 'Gun turrets and walls. Protect every block you own and shoot at raiders.'
};
const pic = k => `<img src="base/${k}.webp" alt="" width="72" height="54">`;
const CARD_ORDER = ['hq', 'barracks', 'guards', 'shop', 'pump', 'tower', 'garage', 'refinery', 'depot', 'coil'];
const inBase = () => started && !busy && town() && page === 'base';
function lookAt(k, whole = false) {
  view = () => {
    const q = board.building(k) || board.building('hq');
    window.pcw.goal.a = 0; // buildings face you in the base view
    if (q) war.look(q, whole ? 560 : 330, innerWidth < 760 ? 0.24 : 0.05);
  };
}
function yardSheet() {
  const list = rules.base(S, 1).sort((a, b) => CARD_ORDER.indexOf(a.k) - CARD_ORDER.indexOf(b.k));
  const crew = rules.builderCount(S, 1);
  const b = list.find(b => b.k === baseFocus);
  const top = `<div class="spread base-top">
    <strong>${svg('build')} Builders <span class="${crew.left ? 'good' : 'muted'}">${crew.left} of ${crew.all} free</span></strong>
    <span class="cash">${S.free ? 'Unlimited money' : money(S.G[1].cash)}</span></div>`;
  const cards = `<div class="base-cards" role="group" aria-label="Your buildings">${list.map(b =>
    button('building', `<span class="base-pic">${pic(b.k)}${b.can ? '<i class="up-dot">▲</i>' : ''}</span>
      <strong>${esc(b.name)}</strong>
      <small>${b.level ? `Level ${b.level}` : b.can ? 'Build it' : esc(b.why.replace('Needs ', '').replace(/\.$/, ''))}</small>`, {
        value: b.k, cls: `base-card${b.k === baseFocus ? ' chosen' : ''}${b.level ? '' : ' unbuilt'}`,
        attrs: `aria-pressed="${b.k === baseFocus}"`,
        aria: `${b.name}. ${b.level ? `Level ${b.level}` : 'Not built'}. ${b.can ? 'Ready to upgrade' : b.why}`
      })).join('')}</div>`;
  if (!b) return `${heading('Your base')}${top}${cards}
    <p class="muted">Tap a building to upgrade it or move it.</p>`;
  const word = b.level ? `Upgrade to level ${b.level + 1}` : 'Build it';
  return `${heading(`${b.name}${b.level ? ` · Level ${b.level}` : ''}`)}
    <p>${esc(b.say || WHAT[b.k])}</p>
    <div class="then">
      <div><small>Now</small><b>${esc(b.now)}</b></div>
      ${b.next != null ? `<span>${svg('go')}</span><div><small>Level ${b.level + 1}</small><b class="good">${esc(b.next)}</b></div>` : ''}
    </div>
    <div class="row">
      ${b.next != null ? button(b.level ? 'build' : 'place',
        `${svg('up')} ${word} · ${S.free ? 'Free' : money(b.cost)}`,
        { value: b.k, cls: 'primary grow', disabled: !b.can }) :
        '<p class="good grow">Fully upgraded</p>'}
      ${b.level && b.k !== 'guards' || b.k === 'guards' ? button('moveBuilding', 'Move', { value: b.k }) : ''}
    </div>
    ${b.next != null && !b.can && b.why ? `<p class="muted">${esc(b.why)}</p>` : ''}
    ${top}${cards}`;
}
function startPlacing(k, fresh) {
  const t = board.typeOf(k);
  const q = board.building(k);
  war.carry.on = info => {
    if (!placing) return;
    placing.ok = info.ok;
    placing.swap = info.block.length;
    region('sheet', placeSheet());
  };
  placing = { k, fresh, ok: true, swap: 0 };
  if (!war.carry.start(t, fresh ? null : q)) {
    placing = null;
    say('There is no free spot. Take another block first.');
    return;
  }
  page = 'place';
}
function placeSheet() {
  const name = rules.base(S, 1).find(b => b.k === placing.k).name;
  return `<div class="heading"><h2>${placing.fresh ? 'Place' : 'Move'} your ${esc(name)}</h2></div>
    <p>${!placing.ok ? '<span class="bad">It does not fit there. Try a green square.</span>' :
      placing.swap ? 'The building there will shift to make room.' :
      'Drag it, or tap a green square on land you own.'}</p>
    <div class="row">${button('placeCancel', 'Cancel', { cls: 'grow' })}
    ${button('placeOk', placing.fresh ? 'Build here' : 'Put it here',
      { cls: 'primary grow', disabled: !placing.ok })}</div>`;
}
function stopPlacing() {
  const ghost = war.carry.drop();
  const was = placing;
  placing = null;
  war.carry.on = null;
  page = 'base';
  baseFocus = was?.k || '';
  return ghost;
}
async function finishPlacing() {
  const { k, fresh } = placing;
  const held = war.carry.held();
  const spots = {};
  // Remember where everything stands, so nothing else shuffles.
  for (const q of board.state().b) {
    const key = board.keyOf(q.t);
    if (key && q.z >= 0) spots[key] = { z: q.z, g: q.g, x: q.x, y: q.y };
  }
  for (const { q, p } of held.plan?.list || []) spots[board.keyOf(q.t)] = { z: p.z, g: p.g, x: p.x, y: p.y };
  spots[k] = { z: held.p.z, g: held.p.g, x: held.p.x, y: held.p.y };
  stopPlacing();
  S = activate({ ...S, lay: spots });
  if (fresh) return act({ t: 'build', k });
  save();
  map.sync(S);
  fx('tap');
  render();
}
// A tap on one of your buildings opens it.
function onTap(x, y) {
  if (raiding) { raids.tap(x, y); return true; }
  if (placing) {
    const g = terrain.groundAt(x, y);
    if (g) war.carry.to(g.x, g.y);
    return true;
  }
  if (!started || busy || !town() || S.phase !== 'you' || result || picking() ||
      selected != null || terrain.cam.d > 1500) return false;
  const q = war.pick(x, y);
  const k = q && board.keyOf(q.t);
  if (!k || !open('base')) return false;
  hideQuietRecap();
  openBase(k);
  render();
  return true;
}
const levelTags = new Map();
function positionLevels() {
  const box = $('base-tags');
  const on = ready && started && !busy && !raiding && town() && open('base') && !placing && terrain.cam.d < 1100 &&
    ['', 'base'].includes(page) && !result && S.phase === 'you' && $('cover').hidden;
  box.hidden = !on;
  if (!on) return;
  const list = levelTags.list ||= rules.base(S, 1);
  for (const b of list) {
    let el = levelTags.get(b.k);
    if (!el) {
      el = document.createElement('div');
      box.append(el);
      levelTags.set(b.k, el);
    }
    const q = b.level && board.building(b.k);
    el.hidden = !q;
    if (!q) continue;
    const html = `<b>${b.level}</b>${b.can ? '<i>▲</i>' : ''}`;
    if (el._html !== html) el.innerHTML = el._html = html;
    el.className = `level-tag${b.k === baseFocus && page === 'base' ? ' on' : ''}`;
    const [x, y] = war.screen(q);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  }
}
async function showBuilt(k, level) {
  levelTags.list = null;
  fx('build');
  await board.raise(k, motion.matches ? 1 : 1500);
  const q = board.building(k);
  if (!q || !inBase()) return;
  const [x, y] = war.screen(q);
  const pop = document.createElement('div');
  pop.className = 'level-pop';
  pop.textContent = level === 1 ? 'Built!' : `Level ${level}!`;
  pop.style.left = `${x}px`;
  pop.style.top = `${y}px`;
  $('campaign').append(pop);
  setTimeout(() => pop.remove(), 1500);
}

function hideQuietRecap() {
  clearTimeout(toastTimer);
  toastTimer = null;
  quietRecap = false;
}
function showQuietRecap() {
  hideQuietRecap();
  quietRecap = true;
  $('live').textContent = [
    'Your turn.', changeSummary(),
    elsewhere.length ? `Elsewhere in town, ${elsewhere.length} events.` :
      'No attacks on you.'
  ].filter(Boolean).join(' ');
  toastTimer = setTimeout(() => {
    quietRecap = false;
    toastTimer = null;
    if (!busy && started) render();
  }, QUIET_RECAP_MS);
}
function showRecap() {
  reopen = false;
  hideQuietRecap();
  if (S.phase !== 'you' || offering() || picking() ||
      result || ui.rampage != null) return;
  if (recap.length || ui.lastLoot?.length ||
      ui.changes?.some(x => x.from === 1 || x.to === 1))
    page = 'history';
  else showQuietRecap();
}
function clearSavedRecap() {
  delete ui.recap;
  delete ui.elsewhere;
  delete ui.replayUsed;
  delete ui.replaySkipped;
}

// Measure the real HUD, including safe area and wrapped goal text.
function positionNotice() {
  const hud = $('hud');
  const notice = $('notice');
  const campaign = $('campaign');
  if (!hud || !notice || !campaign) return;

  const hudVisible = !hud.hidden && hud.offsetHeight > 0;
  const top = hudVisible ?
    Math.ceil(hud.getBoundingClientRect().bottom + 7) : 0;

  if (hudVisible) {
    campaign.style.setProperty('--hud-bottom', `${top}px`);
  } else {
    campaign.style.removeProperty('--hud-bottom');
  }

  notice.style.visibility = '';
  if (!notice.hidden && hudVisible) {
    const box = notice.getBoundingClientRect();
    for (const id of ['dock', 'sheet']) {
      const panel = $(id);
      if (!panel || panel.hidden || !panel.offsetHeight) continue;
      const r = panel.getBoundingClientRect();
      if (box.left < r.right && box.right > r.left &&
          box.bottom + 5 > r.top) {
        // Keep the live announcement when there is no space for a toast.
        notice.style.visibility = 'hidden';
        break;
      }
    }
  }

  const visible = !notice.hidden && notice.style.visibility !== 'hidden';
  document.body.classList.toggle('campaign-toast', visible);
}

// Move the camera after drawing the panels.
let view = null;
function camera(...ids) {
  const list = ids.flat().filter(i => i != null).map(Number)
    .filter(i => IDS.includes(i));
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

// Tutorial highlights remain available without replacing the advisor line.
function lesson() {
  if (!ui.teach || prefs.seen || picking()) return null;
  if (S.turn === 1) {
    if (S.phase === 'claim') return ['Take the block to keep its pay.', 'take'];
    const a = ours()[0];
    if (!available(a)) {
      const fill = readyToFill();
      if (fill) return ['Fill the empty squad slots.', 'fill', fill.id];
      return ['End your turn to see your rivals move.', 'end'];
    }
    if (selected == null) return ['Pick your crew to see where it can go.', 'select', a.id];
    if (page === 'attack') return ['Choose how to fight.', 'attack'];
    const choices = legal(current()).attack.map(x => rules.preview(S, selected, x.i))
      .filter(p => p.ok).sort((a, b) => b.pct - a.pct);
    if (choices.length) return ['Tap the lit block to see your odds.', 'target', choices[0].i];
    return ['Stay here and guard this block.', 'hold'];
  }
  if (S.turn === 2 && !S.G[1].used?.length && !S.G[1].built)
      return page === 'base' ? ['Pick an upgrade.', 'build'] :
      ['Open your base to pick an upgrade.', 'base'];
  if (S.turn === 3 && raidable().length)
    return page === 'raid' ? ['Pick a base.', 'raidGo'] : page === 'raidGo' ? ['Lead the raid.', 'raidPlay'] : ['Raid a rival base.', 'raid'];
  if (S.turn === 3) {
    const truces = new Set(rules.deals(S).filter(d => d.active).map(d => d.with));
    const t = rules.threats(S).find(t =>
      !truces.has(t.by) && !hidden(army(t.army)));
    return t ? [`The arrow shows where ${owners[t.by]} plans to strike.`, 'threat', t.i] :
      ['Watch for your rivals’ next moves on the map.', 'overview'];
  }
  return null;
}
function finishTips() {
  prefs.seen = true;
  ui.teach = false;
  delete ui.ease;
  prefs.guide = false;
  preferences();
  save();
}

const baseActions = new Set([
  'base', 'build', 'upgrade', 'hq', 'upgradeHQ', 'upgradeHq'
]);

function words(value) {
  return ' ' + String(value || '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
}

function namedBlock(text) {
  const line = words(text);
  return IDS.filter(i => NAME[i] && line.includes(words(NAME[i])))
    .sort((a, b) => NAME[b].length - NAME[a].length)[0];
}

function adviceBuilding(action, text) {
  const list = rules.base(S, 1);
  const key = action.k ?? action.building;
  const explicit = list.find(b => b.k === key);
  if (explicit && baseActions.has(action.t)) return explicit;
  if (['hq', 'upgradeHQ', 'upgradeHq'].includes(action.t))
    return list.find(b => b.k === 'hq');

  const line = words(text);
  if (!baseActions.has(action.t) &&
      !/\b(upgrade|build|save|room|expand|improve)\b/i.test(text))
    return null;

  return list.find(b => line.includes(words(b.name)) ||
    line.includes(words(b.k))) ||
    (/\bmore room\b/i.test(text) ? list.find(b => b.k === 'hq') : null);
}

function defaultAdvice() {
  const a = ours().find(available);
  if (a) return {
    text: `Select ${a.name} to see where it can go.`,
    action: { t: 'select', army: a.id }
  };
  return {
    text: S.free ? 'End your turn to see your rivals move.' :
      'End your turn to collect pay and see your rivals move.',
    action: { t: 'end' }
  };
}

function normalizedAdvice() {
  const hqAdvice = fullRoomAdvice();
  if (hqAdvice) return hqAdvice;
  const recruit = readyToFill();
  const raw = rules.advice(S) || {};
  const d = raw.action ?? raw.do;
  const action = typeof d === 'string' ? { t: d } :
    d && typeof d === 'object' ? { ...d } : {};
  action.t = action.t ?? action.type ?? action.kind ?? raw.t;
  action.i = action.i ?? raw.i;
  action.army = action.army ?? raw.army;
  action.gang = action.gang ?? raw.gang;
  action.k = action.k ?? raw.k;
  action.building = action.building ?? raw.building;

  if (action.i != null && IDS.includes(Number(action.i)))
    action.i = Number(action.i);
  else delete action.i;

  let text = String(typeof raw === 'string' ? raw : raw.text || '').trim();
  if (recruit && (
      ['end', 'endTurn', 'fill'].includes(action.t) ||
      /\bend (?:your |the )?turn\b/i.test(text) ||
      /\bempty (?:squad )?slots?\b/i.test(text)))
    return fillAdvice(recruit);
  const named = namedBlock(text);
  const building = adviceBuilding(action, text);
  const fill = action.t === 'fill' ||
    /\bfill\b.*\b(slots?|squads?)\b|\bempty (?:squad )?slots?\b/i.test(text);

  if (fill) {
    const requested = army(action.army);
    const a = requested?.o === 1 && emptySlots(requested) ? requested :
      ours().find(a => emptySlots(a) && words(text).includes(words(a.name))) ||
      ours().find(a => emptySlots(a) && home(a)) ||
      ours().find(a => emptySlots(a));
    if (a) {
      return {
        text: home(a) ?
          `Fill ${a.name}’s ${slotText(a)} at home.` :
          `${a.name} has ${slotText(a)}. Return home to fill them.`,
        action: { t: 'fill', army: a.id }
      };
    }
    return defaultAdvice();
  }

  if (building && named == null) {
    action.t = 'build';
    action.k = building.k;
    delete action.i;
    if (S.free || !text) {
      if (building.next == null) return defaultAdvice();
      const reason = {
        hq: 'for more room',
        barracks: 'to strengthen your crews',
        guards: 'to strengthen your defences',
        shop: 'to improve your base'
      }[building.k] || 'at your base';
      text = building.can ?
        `Upgrade ${building.name} ${reason}.` :
        S.G[1].built ?
          `Plan your next ${building.name} upgrade ${reason}.` :
          `Check ${building.name} at your base.`;
    }
    return { text, action };
  }

  if (named != null) action.i = named;
  if (action.i == null && ['threat', 'defend'].includes(action.t)) {
    const t = rules.threat(S);
    if (t && IDS.includes(t.i)) action.i = t.i;
  }
  if (action.t === 'landmark' && action.i == null && !town())
    action.i = MARK;

  if (S.free &&
      /[$£€]|\b(save|saving|saved|saves|cash|money|afford|funds|income|earn|pay|payday|dollars?|costs?|expensive|price|budget|profit|loot)\b/i.test(text)) {
    if (action.i != null) {
      const a = army(action.army) || ours().find(a => route(a, action.i));
      const p = a && available(a) ? rules.preview(S, a.id, action.i) : null;
      text = action.t === 'attack' && p?.ok ?
        `Attack ${here(action.i)} at ${p.pct}%.` :
        `Check ${here(action.i)} on the map.`;
    } else if (baseActions.has(action.t)) {
      text = 'Check your next base upgrade.';
    } else {
      return defaultAdvice();
    }
  }

  if (action.i != null) {
    if (!action.t) action.t = 'target';
    return {
      text: text || `Check ${here(action.i)} on the map.`,
      action
    };
  }
  if (text && action.t) return { text, action };
  const fallback = defaultAdvice();
  if (recruit && fallback.action.t === 'end') return fillAdvice(recruit);
  return { text: text || fallback.text, action: fallback.action };
}

function adviser() {
  const tip = lesson();
  let advice = normalizedAdvice();
  if (!open('base') && baseActions.has(advice.action.t)) advice = defaultAdvice();
  displayedAdvice = advice;
  return `<div class="adviser">
    ${button('advice', `${portrait(0)}<span>${esc(advice.text)}</span>${svg('go')}`,
      { cls: 'advice' })}
    ${tip ? button('skipTips', 'Skip tips', { cls: 'quiet' }) : ''}
  </div>`;
}

function noticeDot(label) {
  return `<span class="action-dot" aria-hidden="true"></span>
    <span class="sr">${esc(label)}</span>`;
}

function rivalAlerts() {
  const alerts = [];
  if (S.offer) alerts.push('Rival offer');
  const endingSoon = rules.deals(S).some(d =>
    d.active && d.until != null && d.until <= S.turn + 1);
  if (endingSoon) alerts.push('Truce ending');
  if (ui.truceAlert === S.turn) alerts.push('Truce ended');
  if (open('fixer') && rules.schemes(S, 1).some(s => s.ready)) alerts.push('Fixer ready');
  return alerts;
}

function pips(count) {
  return `<span class="pips" aria-hidden="true">${[1, 2, 3].map(n =>
    `<b class="${count >= n ? 'filled' : ''}"></b>`).join('')}</span>`;
}
function goalLine() {
  const goal = rules.goal(S);
  if (goal.kind === 'blocks') {
    const held = counted(1);
    const leader = S.gangs.find(o => goal.hold[o] > 0) || 1;
    const count = goal.hold[leader] || 0;
    const checks = count ? `Held for ${count} of 3 turns` : `Get ${goal.need} to win`;
    return button('districts',
      `<span>${svg('flag')} Blocks ${held} / ${goal.need}</span>
       <span class="race owner${leader}">
         ${leader !== 1 ? esc(owners[leader]) : ''}
         ${pips(count)}<span>${checks}</span></span>
       ${open('districts') ? `<span>Districts ${svg('go')}</span>` : ''}`, {
        cls: 'landmark town-goal',
        disabled: !open('districts'),
        aria: `Open Districts. You hold ${held} of ${goal.need} blocks. ` +
          `${owners[leader]}. ${checks}. Show room and upgrades.`
      });
  }
  const o = S.own[MARK], count = o ? goal.hold[o] || 0 : 0;
  return button('landmark', `<span>${svg('flag')} ${esc(here(MARK))}</span>
    <span class="race owner${o}">${esc(owners[o])}
      ${pips(count)}<span>Held ${count} of 3 turns</span></span>`, {
      cls: 'landmark quick-goal',
      aria: `Show ${here(MARK)}. ${owners[o]}. Held ${count} of 3 turns.`
    });
}
function hud() {
  const income = rules.income(S, 1);
  const strip = S.gangs.map(g => {
    const work = worksFor(g);
    return `<span class="gang-entry">
      <span class="gang-name"><i class="dot dot${g}"></i>${esc(owners[g])}
        <b>${blocks(g)}</b></span>
      ${work ? `<small>${esc(work)}</small>` : ''}
    </span>`;
  }).join('');
  return `<div class="topline">
    <div class="funds">${svg('coin')}<strong>${S.free ? 'Unlimited' : money(S.G[1].cash)}</strong>
      <span>+${money(income.total)} / turn</span></div>
    <strong>Turn ${S.turn}</strong>
    ${button('menu', svg('list'), { cls: 'square', aria: 'Menu' })}
  </div>
  ${button('rivals', strip, {
    disabled: !open('rivals'),
    cls: `gang-strip ${S.gangs.length === 4 ? 'four-gangs' : ''}`,
    aria: `Open Rivals. ${S.gangs.map(g =>
      `${owners[g]}, ${blocks(g)} blocks. ${worksFor(g)}`).join(' ')}`
  })}
  ${goalLine()}`;
}
function crewChip(a) {
  const pin = map.crewIdentity(S, a);
  const slots = slotText(a);
  const fill = slots && canFillCrew(a);
  const chip = button('select', `
    ${crewPortrait(a)}
    <span class="chip-text"><strong>${esc(a.name)}</strong>
    ${meter(health(a))}
    <span class="${available(a) ? 'good' : ''}">${esc(status(a))}</span>
    ${slots ? `<span class="empty-slots">${slots}</span>` : ''}
    ${town() && a.stance === 'ambush' ?
      '<span class="cash">Ambush</span>' : ''}</span>`,
    { value: a.id, cls: `chip ${selected === a.id ? 'chosen' : ''}`,
      aria: `Crew ${pin.number}, ${a.name}, ${status(a)}, ${health(a)}% health` +
        (slots ? `, ${slots}` : '') +
        (town() && a.stance === 'ambush' ? ', Ambush' : ''),
      attrs: `aria-pressed="${selected === a.id}"` });

  return `<div class="crew-card${a.out > 0 ? ' crew-out' : ''}"
    data-value="${esc(a.id)}">
    ${chip}
    ${slots ? button('fill', 'Fill', {
      value: a.id,
      cls: 'fill-chip',
      disabled: !fill,
      aria: fill ? `Fill a slot for ${a.name}` :
        `${a.name} cannot fill a slot yet`,
      attrs: !fill && !home(a) ? 'title="Return home to fill slots"' : ''
    }) : ''}
  </div>`;
}
function dock() {
  const list = ours();
  const line = adviser();
  const action = displayedAdvice.action;
  const upgrade = baseActions.has(action.t);
  const alerts = rivalAlerts();
  return `${line}
    ${feudLine()}
    <div class="crews ${list.length >= 3 ? 'three-crews' : ''}">
      ${list.map(crewChip).join('')}</div>
    <div class="row actions">
      ${!open('base') ? '' : button('base', `${svg('build')} Base${upgrade ?
        noticeDot('Upgrade suggested') : ''}`, {
        cls: 'secondary', value: upgrade ? action.k || '' : ''
      })}
      ${town() && open('raid') ? button('raid', `Raid${S.turn > 1 && raidable().length ? noticeDot('You can raid') : ''}`, { cls: 'secondary' }) : ''}
      ${!open('rivals') ? '' : button('rivals', `Rivals${alerts.length ?
        noticeDot(alerts.join('. ')) : ''}`, { cls: 'secondary' })}
      ${button('end', `${armed ? 'End turn anyway' : 'End turn'} ${svg('go')}`,
        { cls: 'primary grow' })}
    </div>`;
}

function kindLabel(k) {
  if (k === 'tank') return 'Tank';
  if (k === 'drone') return 'Drones';
  return squadTypes[k]?.name || cap(k);
}
function kindIcon(k) {
  return svg(squadTypes[k]?.emblem || emblems[k] || 'sec');
}
function squad(q, n, before) {
  const loss = before == null ? null : Math.max(0, before - q.hp);
  return `<div class="squad">
    <span class="kind">${kindIcon(q.kind)}${esc(kindLabel(q.kind))}</span>
    ${meter(q.hp)}
    <span class="squad-info">${q.hp} hp
      ${loss == null ? `<span class="stars" aria-label="Rank ${q.rank}">
        ${'★'.repeat(q.rank) || '☆'}</span>` :
        `<span class="bad">−${loss} hp</span>`}</span>
  </div>`;
}

function leaderFor(a) {
  return town() && a ?
    rules.leaders(S, a.o).find(l => l.army === a.id) || a.leader : null;
}
function perkLine(k) {
  const p = perks[k];
  return p ? `<p><b>${esc(p[0])}</b> · ${esc(p[1])}</p>` : '';
}
function leaderPanel(a) {
  const l = leaderFor(a);
  if (!l) return '';
  const next = l.level + 1;
  const xp = Number(l.xp) || 0;
  const floor = 2 * (l.level - 1);
  const maxed = l.level >= 7;
  const progress = maxed ? 100 : Math.max(0, Math.min(100, (xp - floor) * 50));
  const wins = Math.max(0, Math.ceil((floor + 2 - xp) / (S.style === 'money' ? .5 : 1)));
  const text = maxed ? 'Highest level' :
    `${wins} more ${wins === 1 ? 'win' : 'wins'} to level ${next}`;
  return `<section class="leader-panel">
    <div class="spread">
      <div class="row">${crewPortrait(a)}
        <strong>${esc(l.name)}</strong></div>
      <b class="cash">Level ${l.level}</b>
    </div>
    <span class="meter xp" role="meter" aria-label="Experience"
      aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"
      aria-valuetext="${esc(text)}">
      <span style="width:${progress}%"></span>
    </span>
    <div class="spread muted"><span>${text}</span><span>${xp} XP</span></div>
    ${(l.perks || []).map(perkLine).join('')}
  </section>`;
}
function perkSheet() {
  const a = army(S.pick.army);
  const l = leaderFor(a);
  return `${heading(`${l.name} reached level ${l.level}. Pick one:`, false)}
    <p class="muted">${esc(a.name)} keeps this ability for good.</p>
    <div class="choices">
      ${S.pick.options.map(k => button('perk',
        `<strong>${esc(perks[k][0])}</strong><span>${esc(perks[k][1])}</span>`,
        { value: k, cls: 'choice wide' })).join('')}
    </div>`;
}
function stancePanel(a) {
  if (!town() || !open('ambush')) return '';
  const stance = a.stance || 'guard';
  return `<div class="stance-panel">
    <div class="row" role="group" aria-label="Crew stance">
      ${['guard', 'ambush'].map(k => button('stance', cap(k), {
        value: k, cls: `grow ${stance === k ? 'chosen' : ''}`,
        attrs: `aria-pressed="${stance === k}"`,
        disabled: !!a.out || !!a.resting
      })).join('')}
    </div>
    <p class="muted">Ambush hides your crew. Attackers next to it start flanked.</p>
  </div>`;
}
function crewSheet() {
  const a = current();
  const m = legal(a);
  const slots = slotText(a);
  return `${heading(a.name)}
    <p class="muted">${esc(here(a.at))} · ${status(a)}</p>
    ${slots ? `<p class="cash">${slots}${home(a) ?
      '. Change squads to fill them.' : '. Return home to fill them.'}</p>` : ''}
    ${leaderPanel(a)}
    <div class="squads${a.out > 0 ? ' crew-out' : ''}">${a.squads.map((q, n) => squad(q, n)).join('')}</div>
    ${stancePanel(a)}
    <p>${available(a) ? `${m.move.length} places to move · ${m.attack.length} to attack` :
      (a.out || a.resting) ? 'Resting at home.' : 'This crew has finished its turn.'}</p>
    <div class="row">
      ${button('hold', `${svg('wait')} Stay here`, { disabled: !available(a), cls: 'grow' })}
      ${home(a) ? button('squads', 'Change squads', { cls: 'grow' }) : ''}
    </div>`;
}
function squadSheet() {
  const a = current();
  const max = squadCapacity();
  const extra = town() ? rules.specialSquad(S.style) : null;
  const heavy = town() && rules.squadKinds ?
    rules.squadKinds(S, a.id).filter(x => ['tank', 'drone'].includes(x.kind))
      .map(x => x.kind) : [];
  const options = [...(extra ? [...kinds, extra.kind] : kinds), ...heavy];
  const canFill = canFillCrew(a);
  return `${heading('Change squads')}
    <p>${a.squads.length} of ${max} slots filled.</p>
    ${emptySlots(a) ? `<p class="cash">${slotText(a)}</p>` : ''}
    <p>New squads keep their health and start at rank 0.</p>
    ${extra ? `<div class="leader-panel">
      <strong class="cash">${esc(extra.name)}</strong>
      <p>${esc(extra.text)}</p>
      <p class="muted">One per crew.</p></div>` : ''}
    ${a.squads.map((q, n) => `<div class="upgrade">
      <strong>Squad ${n + 1} · ${esc(kindLabel(q.kind))} · ${q.hp} hp · Rank ${q.rank}</strong>
      <div class="kind-options">${options.map(k => {
        const duplicate = extra && k === extra.kind &&
          a.squads.some((other, j) => j !== n && other.kind === k);
        const disabled = q.kind === k || duplicate ||
          (town() && !rules.act(S, { t: 'squad', army: a.id, n, kind: k }).ok);
        return button('kind', `${kindIcon(k)}${esc(kindLabel(k))}`, {
          value: `${n}/${k}`, cls: q.kind === k ? 'chosen' : '',
          disabled
        });
      }).join('')}</div></div>`).join('')}
    ${canFill ? button('fill', `${svg('plus')} Add a squad`, { cls: 'wide' }) : ''}
    ${button('backCrew', 'Done', { cls: 'primary wide' })}`;
}
function guardList(guards = []) {
  return guards.map(q => {
    const k = typeof q === 'string' ? q : q.kind;
    return `<span class="kind">${kindIcon(k)}${esc(kindLabel(k))}</span>`;
  }).join(' ');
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
function landmarkNote(i) {
  const perk = town() && LANDMARK_PERK[i];
  return perk ? `<div class="landmark-perk">
    <strong class="cash">${esc(perk.name)}</strong>
    <p>${esc(perk.text)}</p>
  </div>` : '';
}
function districtNote(i) {
  const d = districtFor(i);
  const landmark = LANDMARKS.includes(i);
  if (!d) return landmark ?
    `<p class="cash">★ Landmark: pays double</p>${landmarkNote(i)}` : '';
  const homes = new Set(S.gangs.map(homeId));
  const finishes = !homes.has(i) && S.own[i] !== 1 &&
    d.ids.every(j => j === i || homes.has(j) || S.own[j] === 1);
  return `<div class="district-note">
    <span class="muted">${esc(d.name)}</span>
    ${landmark ? '<strong class="cash">★ Landmark: pays double</strong>' : ''}
    ${landmarkNote(i)}
    ${finishes ? '<strong class="good">Finishes the district</strong>' : ''}
    ${d.owner ? `<span>${boss(d.owner)} · x1.5 district pay</span>` : ''}
  </div>`;
}
function districtsSheet() {
  const goal = rules.goal(S);
  const list = rules.districts(S);
  const held = LANDMARKS.filter(i => S.own[i] === 1 && LANDMARK_PERK[i]);
  const extra = counted(1) - blocks(1);
  const room = rules.room(S, 1);
  const next = room.nextAt != null && room.nextMax > room.max ?
    `, HQ ${room.nextAt} gives ${room.nextMax}` : '. HQ fully upgraded';
  return `${heading('Districts')}
    <div class="goal-explanation">
      <strong>You hold ${counted(1)}. Win at ${goal.need}.</strong>
      <p>Room now: ${room.max}${next}.</p>
      <p class="muted">Your HQ limits how many blocks you can keep yourself.
        Hold ${goal.need} or more for 3 turns in a row to win.</p>
      ${extra ? `<p class="good">${blocks(1)} of your own blocks and ${extra} from gangs
        working for you. ${counted(1)} count toward ${goal.need}.</p>` : ''}
      ${room.nextAt != null && room.nextMax > room.max ?
        button('upgradeHQ', `${svg('up')} View HQ`, { cls: 'wide' }) : ''}
    </div>
    <p>${esc(goal.text)}</p>
    <h3>Your landmark perks</h3>
    ${held.length ? held.map(i => button('district',
      `<strong class="cash">★ ${esc(LANDMARK_PERK[i].name)}</strong>
       <span>${esc(LANDMARK_PERK[i].text)}</span>
       <span class="muted">${esc(here(i))}</span>`,
      { value: i, cls: 'wide choice' })).join('') :
      '<p class="muted">Take a landmark to get its perk.</p>'}
    <h3>All districts</h3>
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
        ${S.gangs.map(o => `<span class="owner${o}">
          ${o === 1 ? 'You' : esc(owners[o])} <b>${d.counts[o] || 0}</b>
        </span>`).join('')}
      </span>
      <span class="${d.owner === 1 ? 'good' : 'muted'}">Own it all: x1.5 pay</span>`, {
        value: d.landmark, cls: 'district-row wide'
      })).join('')}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`;
}

// The rules decide reach, room, cash and the once-per-turn limit.
function buyoutButton(i) {
  if (!town() || S.own[i] !== 0 || S.style !== 'money') return '';
  const test = rules.act(S, { t: 'buyout', i });
  const price = S.free ? 'Free' : money(6 * payFor(i));
  return `<div class="buyout">
    ${button('buyout', `${svg('coin')} Buy out · ${price}`, {
      value: i, cls: 'wide', disabled: !test.ok
    })}
    <p class="muted">${test.ok ?
      'Take this block without a fight. One buyout per turn.' :
      esc(test.why || 'Buy out a locals’ block next to your land.')}</p>
  </div>`;
}

// Challenges use the rules' own odds and eligibility.
function challengeFor(o) {
  return town() ? rules.challenges(S).find(c => c.gang === o) : null;
}
function challengeButton(o) {
  if (ui.ease && S.G[1].hq < 6) return ''; // comes up once you can use it
  if (!town() || !o) return '';
  const work = worksFor(o);
  if (work) return `<p class="cash work-tag">♛ ${esc(work)}</p>`;
  const c = challengeFor(o);
  if (!c) return '';
  return `<div class="challenge">
    ${button('askChallenge',
      `Challenge ${esc(owners[o])} at home${c.can ? ` · ${c.pct}%` : ''}`,
      { value: o, cls: 'wide', disabled: !c.can })}
    ${!c.can ? `<p class="muted">${esc(c.why)}</p>` : ''}
  </div>`;
}
function challengeTerms(o) {
  const name = esc(owners[o]);
  const he = o === 3 ? 'she' : 'he';
  const his = o === 3 ? 'her' : 'his';
  const style = o === 4 ? 'money' : o === 3 ? 'schemer' : 'muscle';
  const q = rules.specialSquad(style);
  return `<p>${name} works for you: ${his} blocks count toward your 44,
    ${he} pays you 20%, ${he} stops attacking you, and ${he} joins your crew.</p>
    <p>${name} keeps ${his} blocks and brings ${esc(q.name)}.</p>`;
}

// A simulated challenge is a pure query here. Nothing is committed.
function challengeArmy(c) {
  if (!c?.can) return null;
  const i = homeId(c.gang);
  const test = rules.act(S, { t: 'challenge', gang: c.gang });
  if (!test.ok) return null;
  const fight = (test.events || []).find(e =>
    eventKind(e) === 'fight' && (eventOwner(e) ?? 1) === 1 &&
    e.army != null && (e.i == null || e.i === i));
  const chosen = army(fight?.army);
  if (chosen?.o === 1) return chosen;
  const candidates = ours().filter(a => {
    if (!available(a)) return false;
    const p = rules.preview(S, a.id, i);
    return p.ok && p.path?.length === 2;
  });
  return candidates.find(a => rules.preview(S, a.id, i).pct === c.pct) ||
    (candidates.length === 1 ? candidates[0] : null);
}

function nearHome(i) {
  const h = homeId(1);
  if (i === h) return true;
  if (i == null || h == null) return false;

  const graphs = [
    corner.ADJ, corner.NEAR, corner.NEIGHBORS, corner.NEIGHBOURS,
    MAP?.adj, MAP?.near, MAP?.neighbors, MAP?.neighbours
  ];
  for (const graph of graphs) {
    if (!graph) continue;
    const row = graph instanceof Map ? graph.get(h) : graph[h];
    if (row instanceof Set) return row.has(i);
    if (Array.isArray(row))
      return row.some(n => Number(n?.i ?? n) === i);
  }

  for (const fn of [corner.neighbors, corner.neighbours, corner.near]) {
    if (typeof fn !== 'function') continue;
    try {
      const row = fn(h);
      if (row instanceof Set) return row.has(i);
      if (Array.isArray(row))
        return row.some(n => Number(n?.i ?? n) === i);
    } catch {}
  }

  const a = ours()[0];
  if (!a) return false;
  try {
    const probe = {
      ...S,
      phase: 'you',
      defend: null,
      pick: null,
      offer: null,
      armies: S.armies.map(b => b.id === a.id ?
        { ...b, at: h, done: false, out: 0, resting: false } : b)
    };
    const m = rules.moves(probe, a.id);
    return [...(m.move || []), ...(m.attack || [])]
      .some(x => x.i === i && x.path?.length === 2);
  } catch {
    return false;
  }
}

function fightButtons({
  pct, live, simulate, defence = false, i = null,
  liveDisabled = false, simulateDisabled = false, lootOnly = false
}) {
  const closeFight = Number.isFinite(pct) && pct >= 35 && pct <= 75;
  const importantDefence = defence &&
    (LANDMARKS.includes(i) || i === MARK || nearHome(i));
  const promote = !lootOnly && !liveDisabled && (closeFight || importantDefence);

  const manual = button(live, 'Fight it yourself', {
    cls: promote ? 'primary wide' : 'quiet wide fight-link',
    disabled: liveDisabled
  });
  const auto = button(simulate, lootOnly ? 'Loot it (no room)' : 'Simulate', {
    cls: promote ? 'secondary wide' : 'primary wide',
    disabled: simulateDisabled,
    aria: lootOnly ? `Loot it (no room). Simulate at ${pct}% chance to win.` :
      Number.isFinite(pct) ? `Simulate · ${pct}% chance to win` : 'Simulate'
  });
  return `<div class="fight-buttons">${promote ? manual + auto : auto + manual}</div>`;
}

function challengeSheet() {
  const o = pending.gang;
  const c = challengeFor(o);
  const a = challengeArmy(c);
  return `${heading(`Challenge ${owners[o]} at home?`, false)}
    <div class="versus">
      ${c?.can ? odds(c.pct) : '<strong>Unavailable</strong>'}
      <div>${portrait(o)}<p>${esc(here(homeId(o)))}</p></div>
    </div>
    ${a ? `<p>Your crew · ${esc(a.name)}</p>` : ''}
    <h3 class="good">If you win</h3>
    ${challengeTerms(o)}
    <h3 class="bad">If you lose</h3>
    <p>You can't try again for 10 turns.</p>
    ${!c?.can ? `<p class="muted">${esc(c?.why || 'You cannot challenge this gang.')}</p>` : ''}
    <div class="sticky">
      ${fightButtons({
        pct: c?.pct,
        live: 'liveChallenge',
        simulate: 'challenge',
        liveDisabled: !c?.can || !a,
        simulateDisabled: !c?.can
      })}
      ${c?.can && !a ?
        '<p class="muted">No crew is available for a live challenge.</p>' : ''}
      ${button('cancelChallenge', 'Cancel', { cls: 'wide' })}
    </div>`;
}
function challengeResult(f) {
  return `<div class="result-title ${f.won ? 'good' : 'bad'}">
      ${svg(f.won ? 'flag' : 'home')} ${f.won ? 'You won' : 'You lost'}
    </div>
    ${f.ambush ? '<p class="bad"><strong>Ambush!</strong></p>' : ''}
    <div class="spread">${boss(f.gang)}<span>${f.pct}% odds</span></div>
    ${f.manual ? '<p class="muted">You fought it yourself.</p>' : ''}
    ${f.won ? challengeTerms(f.gang) :
      '<p>You can’t try again for 10 turns.</p>'}
    ${button('dismiss', 'Continue', { cls: 'primary wide' })}`;
}

// ---------- raids on home bases ----------
const starRow = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(k =>
  `<b class="${k <= n ? 'on' : ''}">★</b>`).join('')}</span>`;
const raidable = () => town() ? independent().map(o => rules.raidInfo(S, o)).filter(r => r.can) : [];
function raidCard(r) {
  const o = r.gang;
  return `<section class="upgrade raid-pick team${o}">
    <div class="spread"><div class="row">${portrait(o)}<div>${boss(o)}
      <p class="muted">${r.guns} ${r.guns === 1 ? 'gun' : 'guns'} · HQ level ${S.G[o].hq}</p></div></div>
      <div class="rival-stats">${starRow(r.best)}<p>${r.best ? 'Your best' : 'Never raided'}</p></div></div>
    ${r.even ? evenLine : ''}${lootLine(r)}
    ${button('raidGo', r.can ? `${r.even ? 'Get even with' : 'Raid'} ${esc(owners[o])}` : esc(r.why), { value: o, cls: `wide${r.can ? ' primary' : ''}`, disabled: !r.can })}
  </section>`;
}
const lootLine = r => `<div class="raid-loot">${r.loot.map((n, k) =>
  `<div><small>${'★'.repeat(k + 1)}</small><b>${money(n)}</b></div>`).join('')}</div>`;
const evenLine = '<p class="cash">Time to get even. Get a star for double money and double crew experience.</p>';
const inTurns = n => n === 1 ? 'next turn' : `in ${n} turns`;
// One line above the crews, only while there is bad blood.
function feudLine() {
  if (!town() || !open('raid') || S.phase !== 'you') return '';
  const { vow, debts } = rules.revenge(S);
  const d = debts.find(x => rules.raidInfo(S, x.o).can);
  if (d) return button('raidGo', `${portrait(d.o)}<span>Get even with ${esc(owners[d.o])} for double money. ${turns(d.turns)} left.</span>${svg('go')}`,
    { value: d.o, cls: 'feud even' });
  if (vow) return button('feud', `${portrait(vow.by)}<span>${esc(owners[vow.by])} wants revenge. Raid on your base ${inTurns(vow.turns)}.</span>${svg('go')}`,
    { value: vow.by, cls: 'feud' });
  return '';
}
function feudSheet() {
  const { vow } = rules.revenge(S);
  if (!vow) return `${heading('Revenge')}<p>Nobody is coming for you right now.</p>`;
  const n = esc(owners[vow.by]);
  return `${heading(`${owners[vow.by]} wants revenge`)}
    <div class="versus"><div>${portrait(vow.by)}</div><div><strong>Raid on your base ${inTurns(vow.turns)}</strong>
      <p>You raided them, so they will raid you.</p></div></div>
    <p>Upgrade your Guards or build a Watchtower before then. You can lose some cash, never buildings. After they come, you can raid ${n} back once for double money.</p>
    <p class="muted">A truce with ${n} calls it off.</p>
    <div class="row">${button('rivals', 'Ask for a truce', { cls: 'grow', disabled: !open('rivals') })}
      ${button('raidBase', 'Get my base ready', { cls: 'primary grow' })}</div>`;
}
// The first time you open the game on a new day.
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
let dawn = null, waking = false;
async function newDay() {
  if (waking || dawn || !started || busy || !town() || S.phase !== 'you' || S.turn < 3 || !open('raid') || page || result ||
    raidDone || raiding || underRaid() || picking() || offering() || newThing() || !(today() > (ui.day || 0))) return;
  waking = true;
  ui.day = today();
  const out = await act({ t: 'morning' });
  dawn = out.ok && out.events.find(e => eventKind(e) === 'morning') || null;
  waking = false;
  render();
}
function dawnSheet() {
  const o = dawn.target;
  if (!o) return `<div class="new-thing"><small class="cash">Day ${dawn.day}</small><h2>A quiet night</h2>
    <p>Nobody came by. Your crews slept well and are fully healed.</p></div>
    ${button('dawnOk', 'Get to work', { cls: 'primary wide' })}`;
  const n = esc(owners[o]);
  return `<div class="new-thing"><small class="cash">Day ${dawn.day}</small><h2>${n} came by in the night</h2></div>
    <div class="versus"><div>${portrait(o)}</div><div>${starRow(dawn.stars)}
      <p>${dawn.stars ? `They wrecked ${dawn.pct}% of your base.` : 'Your guns chased them off.'}</p></div></div>
    <p>${dawn.stars ? 'You lost nothing. Your builders fixed it all, and your' : 'You lost nothing. Your'} crews are fully healed.</p>
    <p class="cash">Raid ${n} back in the next ${turns(5)} for double money.</p>
    <div class="row">${button('dawnOk', 'Later', { cls: 'grow' })}
      ${button('dawnGo', 'Get even', { value: o, cls: 'primary grow', disabled: !rules.raidInfo(S, o).can })}</div>`;
}
function raidSheet() {
  return `${heading('Raid a base')}
    <p>Send one crew at a boss’s home. Wreck it for up to 3 stars. More stars, more money. They will want revenge.</p>
    ${S.raids?.even ? `<p class="good">Scores settled: ${S.raids.even}</p>` : ''}
    ${independent().map(o => rules.raidInfo(S, o)).sort((a, b) => b.even - a.even).map(raidCard).join('')}
    <p class="muted">You can’t take a home block. With 2 stars or more, their guards everywhere are 20% weaker for ${turns(3)}, so their blocks are easier to take.</p>`;
}
function raidGoSheet() {
  const r = rules.raidInfo(S, pending.gang);
  const o = r.gang;
  if (!r.crews.includes(raidCrew)) raidCrew = r.crews[0];
  return `${heading(`${r.even ? 'Get even with' : 'Raid'} ${owners[o]}`)}
    ${r.even ? evenLine : ''}${lootLine(r)}
    <h3>Who goes?</h3>
    <div class="raid-crews">${r.crews.map(army).map(a => button('raidCrew', `<strong>${esc(a.name)}</strong>
      ${meter(health(a))}<small>${a.squads.filter(q => q.hp > 0).length} squads · ${health(a)}% health</small>`,
      { value: a.id, cls: a.id === raidCrew ? 'chosen' : '', attrs: `aria-pressed="${a.id === raidCrew}"` })).join('')}</div>
    <ol class="raid-how"><li>Pick a squad, then tap near their base to drop it.</li>
      <li>Squads fight on their own. Tough ones first, to soak up the guns.</li>
      <li>You have 75 seconds. Smoke stops a few guns once.</li></ol>
    <p class="muted">This is their turn’s work. The crew comes back hurt but is never lost.</p>
    <div class="row">${button('raidAuto', 'Send them', { cls: 'grow', disabled: !r.can, aria: 'Send them without you and see the result' })}
      ${button('raidPlay', 'Lead the raid', { cls: 'primary grow', disabled: !r.can })}</div>`;
}
function raidedSheet() {
  const o = S.raids.now.by;
  const a = army(S.raids.now.army);
  return `<div class="heading"><h2>${S.raids.now.vow ? `${esc(owners[o])} is here for revenge!` : `${esc(owners[o])} is raiding your base!`}</h2></div>
    <div class="versus"><div>${portrait(o)}</div><div><strong>${esc(a?.name || owners[o])}</strong>
      <p>${a ? `${a.squads.filter(q => q.hp > 0).length} squads · ${health(a)}% health` : ''}</p></div></div>
    <p>Your turrets, Watchtower and Missile battery shoot back. If they get no stars you keep what they leave behind. If they win they grab some cash. You never lose buildings.</p>
    <div class="row">${button('raidedAuto', 'Leave it to the guns', { cls: 'grow' })}
      ${button('raidedPlay', 'Defend it', { cls: 'primary grow' })}</div>`;
}
function raidResult() {
  const e = raidDone;
  const defend = e.k === 'raided';
  const o = defend ? e.o : e.target;
  const good = defend ? !e.stars : !!e.stars;
  const a = defend ? null : army(e.army);
  return `<div class="raid-end ${good ? 'good' : 'bad'}">
    <h2>${defend ? (good ? 'Your base held!' : 'They got through') : e.stars === 3 ? 'Flattened!' : e.stars ? 'Good raid!' : 'They held you off'}</h2>
    ${starRow(e.stars)}<p>${e.pct}% wrecked</p></div>
    <p>${defend ? good ? `${esc(owners[o])} ran and left ${money(e.amount)} behind. It is yours.` :
        `${esc(owners[o])} took ${money(e.amount)}. Your builders have already patched everything up.` :
      e.stars ? `You took ${money(e.amount)} from ${esc(owners[o])}.` : 'No stars, no money. Try from the side with fewer guns, or upgrade your Barracks first.'}</p>
    ${e.soft ? `<p class="good">${esc(owners[o])}’s guards are 20% weaker for ${turns(3)}. Now is the time to take their blocks.</p>` : ''}
    ${e.even ? '<p class="good">Score settled. Double money, and the crew learned twice as much.</p>' : ''}
    ${e.vow ? `<p class="cash">${esc(owners[o])} wants revenge. Expect a raid on your base ${inTurns(Math.max(1, e.vow - S.turn))}.</p>` : ''}
    ${defend ? `<p class="cash">Raid ${esc(owners[o])} back in the next ${turns(5)} for double money.</p>` : ''}
    ${defend && !good ? '<p class="muted">Upgrade your Guards or build a Watchtower in your base. Guns cover each other best when they stand close to the HQ.</p>' : ''}
    ${a ? `<div class="spread"><span>${esc(a.name)}</span><span>${health(a)}% health</span></div>${meter(health(a))}
      <p class="muted">Crews heal every turn, twice as fast at home.</p>` : ''}
    <div class="row">${defend ? button('raidBase', 'Upgrade my base', { cls: 'grow' }) : ''}
      ${button('raidOk', 'Continue', { cls: 'primary grow' })}</div>`;
}
function lookHome(o) {
  view = () => {
    const at = war.site(o)[0]?.r;
    window.pcw.goal.a = 0;
    if (at) terrain.flyTo({ x: at.x, y: at.y - (innerWidth < 760 ? 190 : 0), d: 560 });
  };
}
async function runRaid(auto) {
  const incoming = S.raids.now;
  const o = incoming ? incoming.by : pending.gang;
  const who = incoming ? { by: o, on: 1, army: incoming.army } : { on: o, army: raidCrew };
  const setup = rules.raidSetup(S, who);
  setup.squads.forEach((q, n) => {
    q.name = army(who.army).squads[n].name || kindLabel(q.kind);
    q.icon = kindIcon(q.kind);
  });
  let res;
  if (auto) res = raids.quick(setup);
  else {
    raiding = true;
    page = '';
    map.hide(true);
    render();
    res = await new Promise(done => raids.start({ setup, mine: !incoming, side: o === 1 || !incoming ? 1 : o, foeName: owners[o], onEnd: done }));
    raiding = false;
    map.hide(false);
  }
  if (!res) { page = 'raid'; render(); return; }
  const out = await act(incoming ? { t: 'raided', result: res } :
    { t: 'raid', gang: o, army: who.army, result: res });
  if (!out.ok) return;
  raidDone = out.events.find(e => ['raid', 'raided'].includes(eventKind(e))) || null;
  if (raidDone) fx((raidDone.k === 'raided' ? !raidDone.stars : raidDone.stars) ? 'win' : 'lose');
  pending = null;
  if (incoming) lookAt('hq', true);
  else lookHome(o);
  render();
}

// ---------- a gentle start: one new thing at a time ----------
const OPENS = [
  { k: 'base', turn: 2, title: 'Build your base', act: 'base', go: 'Open my base',
    text: 'You have two builders every turn. Start with the Barracks to make your crew stronger. A bigger HQ lets you hold more blocks.' },
  { k: 'raid', turn: 3, title: 'Raid a rival', act: 'raid', go: 'Pick a base to raid',
    text: 'Send a crew to smash a boss’s home base for up to 3 stars and a pile of cash. Your crew comes back hurt but is never lost.' },
  { k: 'rivals', turn: 4, title: 'Make a truce', act: 'rivals', go: 'Meet the rivals',
    text: 'You can’t fight everyone at once. A truce stops attacks between you and one boss for 10 turns. Break it and nobody trusts you.' },
  { k: 'style', turn: 5, title: 'What kind of boss are you?', act: '',
    text: 'Pick one. It lasts the whole game.' },
  { k: 'fixer', turn: 6, title: 'Meet your Fixer', act: 'fixer', go: 'See the jobs',
    text: 'The Fixer does your dirty work: scout a gang, weaken the guards on a block, or blame someone else for what you did.' },
  { k: 'ambush', turn: 7, title: 'Set an ambush', act: '', go: 'Got it',
    text: 'Tap a crew and choose Ambush to hide it. Anyone who attacks next to it gets hit from the side.' },
  { k: 'districts', turn: 8, title: 'Own a whole district', act: 'districts', go: 'Show the districts',
    text: 'Hold every block in a district and it pays 50% more. From now on rivals may raid your base too, so build a Watchtower.' }
];
const open = k => !ui.ease || !town() || S.turn >= (OPENS.find(x => x.k === k)?.turn || 0);
const newThing = () => started && !busy && town() && ui.ease && S.phase === 'you' && !page && !result && !raidDone &&
  !underRaid() && !picking() && !offering() && ui.rampage == null && S.turn > 1 ?
  OPENS.find(x => x.turn <= S.turn && !ui.met?.includes(x.k)) : null;
function newSheet(x) {
  const done = OPENS.indexOf(x) + 1;
  return `<div class="new-thing"><small class="cash">New · ${done} of ${OPENS.length}</small>
    <h2>${esc(x.title)}</h2><p>${esc(x.text)}</p></div>
    ${x.k === 'style' ? `<div class="style-list">${styles.map(k => button('meetStyle',
      `<strong>${esc(STYLE[k].name)}</strong><span class="good">${esc(STYLE[k].strength)}</span>
       <span>${esc(STYLE[k].move)}</span><span class="bad">${esc(STYLE[k].weakness)}</span>`,
      { value: k, cls: 'style-card wide' })).join('')}</div>` :
      `<div class="row">${x.act ? button('meetLater', 'Later', { cls: 'grow' }) : ''}
       ${button(x.act ? 'meet' : 'meetLater', esc(x.go), { cls: 'primary grow' })}</div>`}`;
}
function met(k) {
  ui.met = [...(ui.met || []), k];
  if (ui.met.length >= OPENS.length) {
    delete ui.ease;
    prefs.guide = false;
    preferences();
  }
  save();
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
  if (ambushed(e) && !/\bambush!/i.test(text)) text = `Ambush! ${text}`;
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
  const plans = rules.threats(S).filter(t => t.by === o && !hidden(army(t.army)));
  const plan = plans.length ? plans.map(t =>
    `Attack ${here(t.i)} at ${t.pct}%`).join('. ') :
    S.armies.some(a => a.o === o && hidden(a)) ? 'No visible attack planned.' :
    typeof g.plan === 'string' ? g.plan :
    g.plan?.text || (IDS.includes(g.plan?.i) ?
      `Head for ${here(g.plan.i)}.` : 'No attack planned.');
  return `<div class="scout-report">
    <strong class="good">Scouted · ${turns(scout.until - S.turn)} left</strong>
    <p>Cash · ${money(g.cash)}</p>
    <p>Plan · ${esc(plan)}</p>
    ${S.armies.filter(a => a.o === o && !hidden(a)).map(a => `
      <p><b>${esc(a.name)}</b> · ${esc(here(a.at))}</p>
      <div class="squads">${a.squads.map((q, n) => squad(q, n)).join('')}</div>
    `).join('')}
  </div>`;
}
function rivalCard(o, deal) {
  const { score, reasons } = rules.opinion(S, o, 1);
  const active = deal?.active;
  const count = blocks(o);
  const master = masters()[o];
  const style = o === 4 ? 'money' : o === 3 ? 'schemer' : 'muscle';
  const extra = counted(o) - count;
  return `<section class="upgrade rival-card team${o}">
    <div class="spread">
      <div class="row">${portrait(o)}
        <div>${boss(o)}
          <p class="muted">${esc(STYLE[style].name)}</p>
        </div>
      </div>
      <div class="rival-stats">
        <b>${count} ${count === 1 ? 'block' : 'blocks'}</b>
        <p>Word · ${esc(word(o))}</p>
      </div>
    </div>
    ${extra ? `<p class="cash">${counted(o)} blocks count toward 44.</p>` : ''}
    ${o === 4 ? '<p class="muted">Duke: “Everything has a price.”</p>' : ''}
    ${master ? `${challengeButton(o)}
      <p>${master === 1 ? 'Pays you 20% of each turn’s income.' :
        `Pays ${esc(owners[master])} 20% of each turn’s income.`}</p>
      <p class="muted">Opinions and truces are frozen.</p>` : `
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
    ${active && deal.until <= S.turn + 1 ?
      '<p class="cash">Your truce is about to end.</p>' : ''}
    ${active ? button('askBreak', 'Break the truce', {
      value: o, cls: 'wide', aria: `Break the truce with ${owners[o]}`
    }) : button('offer', 'Offer a truce', {
      value: o, cls: 'wide', disabled: !deal?.canOffer,
      aria: `Offer ${owners[o]} a truce for 10 turns`
    })}
    ${!active && !deal?.canOffer && deal?.why ?
      `<p class="muted">${esc(deal.why)}</p>` : ''}
    ${challengeButton(o)}`}
    ${town() ? button('rivalHome', `Show ${esc(owners[o])}’s home`,
      { value: o, cls: 'quiet wide' }) : ''}
  </section>`;
}
function feudPairs() {
  const list = independent();
  return (S.truce || []).filter(t => t.until > S.turn &&
    list.includes(t.a) && list.includes(t.b));
}
function feudSection() {
  if (S.style !== 'schemer') return '';
  const move = special('feud');
  if (!move) return '';
  return feudPairs().map(({ a, b, until }) => {
    const test = move.ready ? rules.act(S, { t: 'feud', a, b }) : null;
    return `<section class="upgrade">
      <strong>${boss(a)} and ${boss(b)} have a truce.</strong>
      <p>It lasts until turn ${until}.</p>
      <p>${esc(move.text)}</p>
      ${button('askFeud', 'Force a feud', {
        value: `${a}/${b}`, cls: 'wide', disabled: !move.ready || !test?.ok
      })}
      ${!move.ready || !test?.ok ?
        `<p class="muted">${esc(test?.why || move.why)}</p>` : ''}
    </section>`;
  }).join('');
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
  const raw = 65 + 5 * (S.G[1].guards - (S.G[o]?.guards || 0)) +
    (S.style === 'schemer' ? 10 : -10) -
    (town() && S.own[16] === o ? 15 : 0);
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
  const cooldown = (S.style === 'schemer' ? 2 : 3) -
    Number(town() && S.own[158] === 1);
  return `${heading('Rivals')}
    <div class="spread"><b>${open('style') ? esc(STYLE[S.style].name) : ''}</b>
      <span>Your word · <b>${esc(word(1))}</b></span></div>
    ${ui.truceAlert === S.turn ?
      '<p class="cash">A truce ended this turn. Check your borders.</p>' : ''}
    ${open('fixer') && list.some(s => s.ready) ?
      button('showFixer', `Your Fixer is ready ${svg('go')}`,
        { cls: 'wide' }) : ''}
    ${S.word[1] === 'rat' ?
      '<p class="bad">Your guards are 25% weaker. No new deals. Your rivals trust you less.</p>' : ''}
    ${reply ? `<div class="reply" role="status">${reply}</div>` : ''}
    ${rivals().map(o => rivalCard(o, deals.find(d => d.with === o))).join('')}
    ${feudSection()}
    ${!open('fixer') ? `${button('close', 'Back to the map', { cls: 'primary wide' })}` : `
    <div class="spread fixer-heading"><h3>Your Fixer</h3>
      <strong class="${list.some(s => s.ready) ? 'good' : 'muted'}">
        ${esc(fixerStatus(list))}</strong></div>
    <p class="muted">${cooldown === 1 ? 'One job each turn.' :
      `One job every ${cooldown} turns.`}
      Get caught twice in a row and your Fixer is out for 3 turns.</p>
    ${list.map(schemeCard).join('')}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`}`;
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
        You cannot make new deals. Every rival loses 2 points of trust with you.</p>`;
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
        text: o === 4 ? 'Ten turns of peace. A good deal for us both.' :
          o === 3 ? 'Truce? We both have bigger problems.' :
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
      extra.push({ kind: 'shooters', hp: 100, rank: 2, from: 'guard' });
      extra[extra.length - 1] = { ...guards[n % guards.length] };
    }
  }

  return [...guards, ...extra, ...crew];
}
function battleSquad(q) {
  return { kind: squadTypes[q.kind]?.battleKind || q.kind, hp: q.hp, rank: q.rank };
}
function foeInfo(o) {
  return rivals().includes(o) ?
    { who: GANG[o].name.toLowerCase(), name: `${owners[o]}'s crew` } :
    { who: 'locals', name: 'The locals' };
}
function defendSheet() {
  const d = S.defend;
  const a = army(d.army);
  const list = battleSquads(a, d.i);
  const o = d.by ?? a.o;
  const pct = 100 - d.pct;
  return `${heading(`${owners[o]} is attacking ${here(d.i)}`, false)}
    ${districtNote(d.i)}
    ${ambushed(d) ? '<p class="good"><strong>Ambush!</strong></p>' : ''}
    <p>Your chance to hold this block is <strong>${pct}%</strong>.</p>
    <div class="lineup">
      <div><b>${esc(foeInfo(o).name)}</b>${guardList(a.squads)}</div>
      <div><b>Your defenders</b>${guardList(list)}</div>
    </div>
    <div class="sticky">
      ${fightButtons({
        pct, live: 'defend', simulate: 'roll', defence: true, i: d.i
      })}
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
function startChallenge() {
  if (!started || busy || page !== 'challenge' || !pending) return;
  const o = pending.gang;
  const c = challengeFor(o);
  const a = challengeArmy(c);
  if (!c?.can || !a) {
    say(c?.why || 'No crew is ready to challenge this boss.');
    return;
  }
  const i = homeId(o);
  const list = battleSquads(a, i);
  if (!list.length) {
    say('The home defenders are unavailable.');
    return;
  }
  sendBattle({
    id: `${S.seed}-${S.turn}-${a.id}-${i}-challenge-${Date.now()}`,
    mode: 'challenge', gang: o,
    i, name: here(i), army: a.id,
    seed: S.seed, level: S.level,
    mine: a.squads.map(battleSquad),
    foe: { ...foeInfo(o), squads: list.map(battleSquad) },
    odds: c.pct, from: a.at, turn: S.turn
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
    ambush: events.some(ambushed),
    before: event?.before ?? a.squads.map(q => q.hp),
    after: event?.after ?? b?.squads.map(q => q.hp) ?? a.squads.map(() => 0)
  };
}
function bossFight(next, gang, pct, events, manual = false) {
  const fight = events.find(e => eventKind(e) === 'fight');
  return {
    gang, i: homeId(gang), challenge: true, manual,
    won: rules.vassals(next)[gang] === 1,
    pct: fight?.pct ?? pct,
    ambush: events.some(ambushed)
  };
}
function returnFromBattle() {
  activate(S);
  if (saved) ensureTurnSnapshot();
  const req = read(BATTLE_REQ);
  const res = read(BATTLE_RES);
  if (saved && S.phase === 'defend') {
    started = true;
    armed = false;
    reopen = false;
    result = null;
    recap = [...(ui.recap || [])];
    elsewhere = [...(ui.elsewhere || [])].filter(e => keepInterest(e));
    replayUsed = ui.replayUsed || 0;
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
      expected.every((q, n) => sent[n]?.kind === battleSquad(q).kind &&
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

      const guards = rules.defenders(S).filter(q => q.from === 'guard').length;
      const foeHp = res.hp.filter((v, n) =>
        n < guards || list[n].from === 'crew');
      return act({
        t: 'defended', win: res.win && !res.quit,
        hp: res.foeHp, foeHp
      });
    }

    if (S.phase !== 'you' || S.pick) return;
    const failed = () => {
      announce('That battle could not be counted. Your crew is still ready.');
    };
    const a = army(req.army);
    if (!a || a.o !== 1 || a.id !== req.army || !IDS.includes(req.i)) {
      failed();
      return;
    }
    const challenge = req.mode === 'challenge';
    const c = challenge ? challengeFor(req.gang) : null;
    const p = rules.preview(S, a.id, req.i);
    if (challenge ? (!c?.can || homeId(req.gang) !== req.i ||
        challengeArmy(c)?.id !== a.id || req.from !== a.at || req.odds !== c.pct) :
        (!p.ok || req.odds !== p.pct)) {
      failed();
      return;
    }
    const list = battleSquads(a, req.i);
    const o = challenge ? req.gang : p.owner || army(p.helper)?.o || 0;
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
    const foeHp = h ? h.squads.map(q => q.hp > 0 ? survivors[n++] : 0) :
      survivors;
    const action = {
      t: 'fought', army: a.id, i: req.i,
      win: res.win && !res.quit, hp: res.hp, foeHp
    };
    const out = rules.act(S, action);
    if (!out.ok) {
      failed();
      return;
    }

    const events = out.events || [];
    const fight = challenge ? bossFight(out.S, o, c.pct, events, true) :
      playerFight(S, out.S, action, p, events);
    S = activate(out.S);
    if (!challenge) recordAutomaticLoot(action, p, events);
    if (challenge) {
      delete ui.fight;
      delete ui.battle;
    } else {
      ui = {
        ...ui, fight,
        battle: { pay: p.pay, loot: p.loot, manual: true, full: !!p.room?.full }
      };
    }
    rememberEvents(events);
    delete ui.rampage;
    result = ['won', 'lost'].includes(S.phase) ? null : fight;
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

function roomWarning(p, room) {
  if (!p.room?.full) return '';
  const prefix = 'No room: you can only loot this.';
  const supplied = String(p.room.text || '').trim();
  const nextAt = p.room.nextAt ?? room.nextAt;
  const nextMax = p.room.nextMax ?? room.nextMax;
  const next = nextAt != null && nextMax != null && nextMax > room.max;
  let text = prefix;
  if (next) {
    text += ` HQ ${nextAt} gives ${nextMax} blocks.`;
  } else if (supplied) {
    text = /^No room: you can only loot this\./i.test(supplied) ?
      supplied : `${prefix} ${supplied}`;
  } else {
    text += ' HQ is fully upgraded.';
  }
  const hq = rules.base(S, 1).find(b => b.k === 'hq');
  const maxed = hq && hq.next == null;
  return `<div class="room-warning" role="status">
    <strong>${esc(text)}</strong>
    ${button('upgradeHQ', `${svg('up')} Upgrade HQ`, {
      cls: 'wide', disabled: !!maxed
    })}
    ${hq && !hq.can && hq.why ? `<p class="muted">${esc(hq.why)}</p>` : ''}
  </div>`;
}

function attackSheet() {
  const p = rules.preview(S, selected, target);
  const a = current(), helper = army(p.helper);
  if (!p.ok) return `${heading(here(target))}<p>${esc(p.why)}</p>
    ${buyoutButton(target)}${challengeButton(homeOwner(target))}`;
  const room = rules.room(S, 1);
  return `${heading(here(target))}
    ${roomWarning(p, room)}
    ${districtNote(target)}
    <div class="versus">${odds(p.pct)}
      <div>${boss(p.owner)}
      <p>${money(p.pay)} / turn${S.looted[target]?.noPay > S.turn + 1
        ? ` starting turn ${S.looted[target].noPay}` : ''}</p>
      <p>${room.held} of ${room.max} blocks</p></div>
    </div>
    <div class="lineup">
      <div><b>Your crew</b>${guardList(a.squads)}</div>
      <div><b>Guards</b>${guardList(p.guards)}</div>
    </div>
    ${sabotageNote(target)}
    <p class="${p.match === 'good' ? 'good' : p.match === 'bad' ? 'bad' : ''}">
      ${esc(p.matchText)}</p>
    <p class="muted">${helper && !hidden(helper) ?
      `${esc(helper.name)} helps defend.` : 'No crew comes to help.'}</p>
    ${button('why', `Why? ${svg(whyOpen ? 'minus' : 'plus')}`,
      { cls: 'why', attrs: `aria-expanded="${whyOpen}"` })}
    ${whyOpen ? `<div class="breakdown">
      ${parts('Your strength', p.parts.atk, p.atk)}
      ${parts('Their strength', p.parts.def, p.def)}
      <p>One roll at ${p.pct}%.</p>
      </div>` : ''}
    ${buyoutButton(target)}
    ${challengeButton(homeOwner(target))}
    <div class="sticky">
      ${fightButtons({
        pct: p.pct, live: 'battle', simulate: 'attack',
        lootOnly: !!p.room?.full
      })}
      ${p.room?.full ?
        '<p class="cash">A win lets you loot this block. You cannot keep it.</p>' :
        '<p class="muted">The odds above are for simulation.</p>'}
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
  const deal = !masters()[S.own[i]] &&
    rules.deals(S).find(d => d.with === S.own[i] && d.active);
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
    ${buyoutButton(i)}
    ${town() && homeOwner(i) ? button('raid', `${svg('rush')} Raid this base`, { cls: 'primary wide' }) : ''}
    ${challengeButton(homeOwner(i))}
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
  if (town()) return yardSheet();
  const g = S.G[1];
  const icons = { shop: 'shop', barracks: 'yard', guards: 'tower', hq: 'home' };
  const buildings = [...rules.base(S, 1)];
  if (baseFocus) buildings.sort((a, b) =>
    Number(b.k === baseFocus) - Number(a.k === baseFocus));
  return `${heading('Your base')}
    <div class="spread"><strong class="cash">${S.free ? 'Unlimited money' : money(g.cash)}</strong>
      <span>${g.built ? 'Built this turn' : 'One upgrade this turn'}</span></div>
    ${roomLine()}
    ${buildings.map(b => `<section class="upgrade${baseFocus === b.k ? ' focus-upgrade' : ''}">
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
  return id != null && open('style') && S.phase === 'you' && S.style === 'muscle' &&
    special('rampage')?.ready &&
    rules.act(S, { t: 'rampage', army: id }).ok;
}
function rampageSheet() {
  const a = army(ui.rampage);
  return `<div class="result-title good">${svg('flag')} You won</div>
    <p><strong>${esc(a?.name)}</strong> · ${esc(here(a?.at))}</p>
    <h3>Rampage</h3>
    <p>Your crew can go again this turn.</p>
    <p>You can use Rampage once every 5 turns.</p>
    ${button('rampage', 'Rampage', { cls: 'primary wide' })}
    ${button('dismiss', 'Save Rampage for later', { cls: 'wide' })}`;
}
function fightSheet() {
  if (result?.challenge) return challengeResult(result);
  if (ui.rampage != null && S.phase === 'you') return rampageSheet();
  const f = result || ui.fight;
  const won = S.phase === 'claim';
  const a = army(S.claim?.army ?? f?.army);
  const i = S.claim?.i ?? f?.i;
  const details = ui.battle || {};
  const pay = details.pay ?? payFor(i);
  const room = rules.room(S, 1);
  const full = details.full ?? (room.held >= room.max);
  const locked = (S.looted[i]?.until ?? 0) > S.turn;
  const take = won ? rules.act(S, { t: 'claim', how: 'take' }) : null;
  const loot = won ? rules.act(S, { t: 'claim', how: 'loot' }) : null;
  const lootUntil = loot?.ok ? loot.S.looted?.[i]?.until : null;
  const lootPay = loot?.ok && Number.isFinite(loot.S.G[1].cash - S.G[1].cash) &&
    loot.S.G[1].cash > S.G[1].cash ?
    loot.S.G[1].cash - S.G[1].cash : details.loot ?? pay * 3;
  return `<div class="result-title ${won ? 'good' : 'bad'}">
      ${svg(won ? 'flag' : 'home')} ${won ? 'You won' : 'You lost'}
    </div>
    ${f?.ambush ? '<p class="bad"><strong>Ambush!</strong></p>' : ''}
    <div class="spread"><strong>${esc(here(i))}</strong>
      ${f ? `<span>${f.pct}% odds</span>` : ''}</div>
    ${won ? districtNote(i) : ''}
    ${details.manual ? '<p class="muted">You fought it yourself.</p>' : ''}
    ${a && f ? `<div class="squads${a.out > 0 ? ' crew-out' : ''}">${a.squads.map((q, n) =>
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
      ${button('loot', `<strong>${full ? 'Loot it (no room)' : 'Loot and leave'}</strong>
        <span>${loot.ok ? `Get ${money(lootPay)} and head back.` :
          esc(loot.why || (locked ? 'Already looted.' : 'Unavailable.'))}</span>`,
        { cls: full ? 'primary choice' : 'choice', disabled: !loot.ok })}
      ${loot.ok ? `<p class="muted">${rivals().includes(S.own[i]) ?
        `${owners[S.own[i]]} loses two paydays.` :
        'The block pays nothing for two paydays.'}
        ${lootUntil != null ? `Loot again on turn ${lootUntil}.` : ''}</p>` : ''}
    </div>` : `<p>Your crew heads home. ${esc(a ? map.returnStatus(a) : '')}</p>
      ${button('dismiss', 'Back to the map', { cls: 'primary wide' })}`}`;
}
function switchButton(action, text, checked) {
  return button(action, `<span>${text}</span><span class="switch"></span>`, {
    cls: 'switch-row', attrs: `role="switch" aria-checked="${checked}"`
  });
}
function menu() {
  const whole = started ? town() : mapChoice === 'town';
  const duke = whole && (!started || S.gangs.includes(4));
  return `${heading('Menu')}
    ${switchButton('sound', 'Sound', prefs.sound)}
    ${switchButton('liveDefence', 'Defend live', prefs.defend)}
    ${switchButton('free', 'Unlimited money (testing)', started ? S.free : prefs.free)}
    <p class="muted">Free upgrades for every gang.
      ${whole ? 'Buyouts are free too.' : ''}</p>
    ${started && (recap.length || elsewhere.length || ui.changes || ui.lastLoot?.length) ?
      button('recap', 'Last rival turn', { cls: 'wide' }) : ''}
    <h3>Move your game</h3>
    <p class="muted">Copy your save code here, then paste it in the other copy of the game.</p>
    <div class="row">${button('copyCode', 'Copy save code', { cls: 'grow' })}
    ${button('pasteCode', 'Load save code', { cls: 'grow' })}</div>
    <textarea id="code-box" rows="3" aria-label="Save code" placeholder="Paste a save code here, then tap Load save code"></textarea>
    <p class="muted" id="offline-note">${offlineNote()}</p>
    ${started && ui.ease ? button('openAll', 'Open everything now', { cls: 'wide' }) : ''}
    ${started ? button('restart', `${svg('reset')} Start over`, { cls: 'wide' }) : ''}
    <h3>How it works</h3>
    <ol>
      <li>Collect pay at the start of your turn.</li>
      <li>Move, attack or stay with each crew.</li>
      <li>Take a block or loot it and leave.</li>
      <li>${whole ? 'Open Base to build. Tap a building to upgrade it, or press Move to put it somewhere else. You have two builders each turn, three from HQ 6.' : 'Build one upgrade each turn.'}</li>
      <li>Tap your advisor above the crews to follow the suggested move.</li>
      <li>Match each crew’s number to its map pin.</li>
      <li>Simulate a fight or fight it yourself on the streets.</li>
      ${whole ? `
        <li>Upgrade HQ for more room. Your home counts as a block.</li>
        <li>Barracks 3 gives you a second crew. Barracks 6 gives you a third.</li>
        <li>Landmarks pay double and give you a perk while you hold them.
          Own a whole district for x1.5 pay there.
          Homes do not count for district control.</li>
        <li>Open Raid to send a crew at a boss’s home. You get a star each for wrecking half the base, the HQ, and everything. Two stars weaken their guards for 3 turns.</li>
        <li>Raid a boss and they want revenge: they raid you a few turns later. A truce calls it off. After they come, raid them back within 5 turns for double money.</li>
        <li>The first time you play each day, your crews are healed and one boss gives you a score to settle. Miss a day and you lose nothing.</li>
        <li>From turn 8 rivals may raid you. Guards, the Watchtower and the Missile battery shoot back. You can lose cash, never buildings.</li>
        <li>Tap the blocks goal to see your room, all eight districts and your perks.</li>
        <li>Gangs with fewer than 6 blocks have 25% stronger guards.</li>
        <li>At 22 blocks you become Boss of the Border.
          Your rivals target you first when you lead.</li>
        <li>Money earns 10% more. Crews gain experience half as fast.
          Buy one locals’ block next to your land each turn for six turns of its pay.</li>
        <li>Change squads at home to take your style’s special squad.</li>
        <li>Win attacks or defences to level up your leaders.
          Pick a permanent ability at levels 3 and 6.</li>
        <li>Ambush hides your crew. Anyone attacking on or next to its block
          starts with two front squads flanked.</li>
        <li>At HQ 6, challenge a rival at home with a crew next door.
          They must have 8 blocks or fewer and nobody working for them.
          You must have taken a block from them in the last 5 turns.</li>
        <li>Win and they work for you. Their blocks count toward 44.
          They pay you 20% and bring their boss and special squad.
          Lose and wait 10 turns to try again.</li>` : ''}
      <li>Dozer hits hard. Nikki makes deals, weakens guards and frames her rivals.</li>
      ${duke ? '<li>Duke buys blocks, builds Shops and looks for weak neighbours.</li>' : ''}
      <li>Open Rivals to see who trusts you and why.</li>
      <li>A truce stops attacks between two gangs for 10 turns.</li>
      <li>Break one and your word becomes Shaky. Break two within 20 turns and you become a Rat for 8 turns.</li>
      <li>A Rat has 25% weaker guards, cannot make new deals and loses 2 points of trust with every rival.</li>
      <li>Send your Fixer to Scout a gang, Sabotage a block or Frame another gang for your recent attack or scheme.</li>
      <li>Your guards level sets your Den level. A stronger Den improves your odds.</li>
      <li>Muscle can use Rampage after a win. Schemer can break a truce between two rivals.</li>
      <li>End your turn. Dozer moves first, then Nikki${duke ? ', then Duke' : ''}.</li>
      <li>${whole ? 'Hold 44 blocks for 3 turns in a row to win.' :
        'Hold Downtown West for 3 turns in a row to win.'}</li>
    </ol>
    <p class="credit">Map data © OpenStreetMap contributors, Overture Maps Foundation. Contains modified Copernicus Sentinel data 2026.</p>`;
}

function logRow(e) {
  const hasBlock = IDS.includes(e.i);
  return button('log', `<span>${eventLine(e)}</span>
    ${hasBlock ? svg('pin') : ''}`, {
      cls: `log-row ${milestone(e) ? 'milestone' : ''}`,
      value: hasBlock ? e.i : '', disabled: !hasBlock
    });
}

// Keep scouting chatter only when it concerns the player's land.
function interestEvent(e) {
  return /\b(?:has (?:his|her|their) eye on|is watching|is interested in)\b/i
    .test(String(e.text || '')) && !milestone(e);
}

function keepInterest(e, own = S.own) {
  if (!interestEvent(e)) return true;
  if (typeof e.playerTarget === 'boolean') return e.playerTarget;
  const i = IDS.includes(e.i) ? e.i : namedBlock(e.text);
  if (i != null) return own[i] === 1;
  return e.target === 1 || e.victim === 1 || playerMention(e);
}

function recapPriority(e) {
  const t = eventKind(e);
  const text = String(e.text || '');
  if (interestEvent(e)) return 6;
  if (['attack', 'fight', 'defend', 'defended', 'ambush'].includes(t) ||
      /\battack(?:s|ed|ing)?\b.*\b(?:you|your)\b/i.test(text)) return 0;
  if (['take', 'lost', 'capture', 'buyout', 'loot'].includes(t) ||
      /\b(?:lost|took|captured|won|claimed)\b/i.test(text)) return 1;
  if (t === 'offer' || /\b(?:offer(?:s|ed)?|truce\?)/i.test(text)) return 2;
  if (truceKinds.has(t) || /\btruce\b/i.test(text)) return 3;
  if (milestone(e) || worksEvent(e) || schemeKinds.has(t)) return 4;
  return 5;
}

function recapRows(entries) {
  const ranked = entries.filter(e => keepInterest(e))
    .map((e, n) => ({ e, n, rank: recapPriority(e) }))
    .sort((a, b) => a.rank - b.rank || a.n - b.n);
  const top = [];
  const more = [];
  const seen = new Set();
  for (const { e, rank } of ranked) {
    const key = rank === 0 && e.i != null ?
      `attack/${e.i}` : `${rank}/${e.i ?? ''}/${e.text}`;
    if (top.length < 3 && !seen.has(key)) {
      top.push(e);
      seen.add(key);
    } else {
      more.push(e);
    }
  }
  return { top, more };
}

function elsewhereList(entries = elsewhere, title = 'Elsewhere in town') {
  const list = entries.filter(e => keepInterest(e));
  if (!list.length) return '';
  return `<details class="elsewhere" data-value="${esc(title)}-${S.turn}">
    <summary>${esc(title)} (${list.length})</summary>
    ${list.map(logRow).join('')}
  </details>`;
}
function historySheet() {
  let entries = recap;
  if (reopen) {
    const recent = S.log.slice().reverse();
    const lastTurn = recent.find(e => e.turn != null)?.turn;
    const list = lastTurn == null ? recent.slice(0, 12) :
      recent.filter(e => e.turn === lastTurn);
    const direct = list.filter(e => keepInterest(e) &&
      (touchesPlayer(e, S.own, S) || eventOwner(e) === 1));
    entries = direct.length ? direct : list.filter(e => keepInterest(e)).slice(0, 3);
  }
  const { top, more } = recapRows(entries);
  const summary = changeSummary();
  return `${heading(reopen ? 'Welcome back' : 'While your rivals moved')}
    ${summary ? `<div class="turn-summary">${esc(summary)}</div>` : ''}
    ${changeRows()}
    ${top.map(logRow).join('')}
    ${!reopen && !top.length ? '<p class="good">No attacks on you.</p>' : ''}
    ${elsewhereList(more, 'More updates')}
    ${reopen ? '' : elsewhereList()}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`;
}
function quietRecapHtml() {
  return `<div class="quiet-recap">
    <strong>${esc(changeSummary() || 'Your turn')}</strong>
    ${elsewhere.length ? button('recap',
      `<span>Recap (${elsewhere.length})</span> ${svg('go')}`,
      { cls: 'quiet', aria: `Open recap of ${elsewhere.length} events elsewhere in town` }) :
      '<span>No attacks on you.</span>'}
  </div>`;
}

function sheet() {
  if (raidDone) return raidResult();
  if (dawn) return dawnSheet();
  if (underRaid()) return raidedSheet();
  if (newThing()) return newSheet(newThing());
  if (started && S.phase === 'defend') return defendSheet();
  if (started && (S.phase === 'claim' || result)) return fightSheet();
  if (picking()) return perkSheet();
  if (started && ui.rampage != null) return rampageSheet();
  if (offering()) return offerSheet();
  switch (page) {
    case 'menu': return menu();
    case 'confirm': return `${heading('Start over?')}
      <p>This will replace your saved campaign with a new ${mapNames[mapChoice]} game.</p>
      <div class="row">${button('cancel', 'Keep this game', { cls: 'grow' })}
      ${button('reset', 'Start over', { cls: 'primary grow' })}</div>`;
    case 'base': return baseSheet();
    case 'place': return placeSheet();
    case 'districts': return districtsSheet();
    case 'rivals': return rivalsSheet();
    case 'raid': return raidSheet();
    case 'raidGo': return raidGoSheet();
    case 'feud': return feudSheet();
    case 'deal': return confirmDeal();
    case 'challenge': return challengeSheet();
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
  const q = mapChoice === 'town' ? rules.specialSquad(k) : null;
  return button('style', `<strong>${esc(s.name)}</strong>
    <span class="good">${esc(s.strength)}</span>
    <span class="bad">${esc(s.weakness)}</span>
    ${q ? `<span>${esc(q.name)}</span>` : ''}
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
  const whole = mapChoice === 'town';
  return `<div class="start-inner">
    <div class="eyebrow">${svg('pin')} Lloydminster</div>
    <h1>Postal<br>Code Wars</h1>
    <p>${whole ? 'You, Dozer, Nikki and Duke fight for Lloydminster.' :
      'You, Dozer and Nikki fight for Lloydminster.'}</p>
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
      ${button('start', 'Start', {
        cls: `${saved ? '' : 'primary'} wide`, disabled: !ready,
        aria: `Start a new game. ${mapNames[mapChoice]}. ${cap(level)}.`
      })}
      ${button('more', moreOpen ? 'Fewer options' : 'More options', { cls: 'quiet wide', attrs: `aria-expanded="${moreOpen}"` })}
      ${!moreOpen ? '' : `${switchButton('guide', 'Guided start', prefs.guide)}
      <p class="muted">One new thing each turn. Turn it off to have everything from turn 1.</p>
      <strong>Pick your style</strong>
      <div class="style-cards ${whole ? 'three-styles' : ''}"
        role="group" aria-label="Gang style">
        ${styleCard('muscle')}${styleCard('schemer')}${whole ? styleCard('money') : ''}
      </div>
      <strong>Pick your map</strong>
      <div class="style-cards map-cards" role="group" aria-label="Map for a new game">
        ${mapCard('town')}${mapCard('corner')}
      </div>`}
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
      independent().sort((a, b) => counted(b) - counted(a))[0]);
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
      <div><b>${counted(1)}</b>Your blocks</div>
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
  const choosing = picking() && !result;
  const offeringNow = offering() && !choosing && !result && ui.rampage == null;
  const fighting = started && (S.phase === 'claim' || !!result || ui.rampage != null);
  const raided = !!raidDone || !!dawn || underRaid();
  const fresh = newThing();
  const choice = raided || !!fresh || defending || fighting || offeringNow || choosing;
  const panel = !busy && !cover && (page || (started && (current() || choice)));
  const normal = started && !busy && !end;
  const modal = choice ||
    ['menu', 'confirm', 'history', 'squads', 'rivals', 'deal',
      'districts', 'challenge', 'raid', 'raidGo', 'feud'].includes(page) || page === 'base' && !town();
  const yard = started && town() && ['base', 'place'].includes(page);
  levelTags.list = null;
  $('campaign').classList.toggle('in-base', yard && !busy);
  $('campaign').classList.toggle('covered', !!cover || !!modal && !busy);
  $('campaign').classList.toggle('playing', started);
  $('campaign').classList.toggle('raiding', raiding);
  $('world').inert = !raiding && !!(busy || cover || modal || end);

  displayedAdvice = null;
  if (raiding) {
    for (const id of ['cover', 'hud', 'tools', 'dock', 'sheet', 'watch', 'notice']) region(id, '');
    $('crew-tags')?.style.setProperty('visibility', 'hidden');
    ringTarget = null;
    return;
  }
  region('cover', cover ? (end ? finishScreen() : startScreen()) : '');
  region('hud', normal && !modal && !yard ? hud() : '');
  region('tools', normal && !modal && !yard ? button('overview', svg('map'), {
    cls: 'square', aria: 'Show the whole map'
  }) : '');
  region('dock', normal && !panel ? dock() : '');

  const tip = started && !busy && !end && !defending && !offeringNow && !choosing &&
    ui.rampage == null && !result ? lesson() : null;
  const showAdvice = normal && panel && !modal && !choice &&
    S.phase === 'you' && page !== 'endWarning' && !yard;
  const panelKey = raided ? raidDone || !dawn ? 'raided' : 'dawn' : fresh ? `new-${fresh.k}` : defending ? `defend-${S.defend.army}-${S.defend.i}` :
    choosing ? `perk-${S.pick.army}-${S.pick.options.join('-')}` :
    offeringNow ? 'offer' : ui.rampage != null ? 'rampage' :
    fighting ? 'fight' : page === 'base' ? `base-${baseFocus}` :
    page === 'attack' ? `attack-${selected}-${target}` :
    page === 'history' ? `history-${S.turn}-${reopen}` : page || 'crew';

  if ($('sheet').dataset.page !== panelKey) {
    $('sheet').scrollTop = 0;
    $('sheet').dataset.page = panelKey;
  }
  region('sheet', panel ? `${showAdvice ? adviser() : ''}${sheet()}` : '');
  region('watch', busy ? `<div class="watch-copy">
      <strong>${enemyTurn ? 'Your rivals’ turn' : 'Your turn'}</strong>
      <span>${eventLine(watchEvent)}</span></div>
      ${button('skip', 'Skip', { cls: 'secondary' })}` : '');

  const note = started && !end && !choosing && ui.milestone &&
    !(page === 'history' && recap.some(milestone)) ? ui.milestone : '';
  const toast = quietRecap && normal && !modal && !panel &&
    !message && !note && storageOK;

  $('notice').classList.toggle('recap-toast', !!toast);
  region('notice', !busy ? (toast ? quietRecapHtml() : esc(!storageOK ?
    'Progress is not being saved. Keep this tab open.' : message || note)) : '');
  positionNotice();

  document.querySelectorAll('#campaign .hint').forEach(el => el.classList.remove('hint'));
  ringTarget = null;
  const suggested = normal && !modal ? displayedAdvice?.action.i : null;
  const adviceTarget = IDS.includes(suggested) ? suggested : null;

  if (started && !busy && tip && !end && (!modal || ['base', 'raid', 'raidGo'].includes(page))) {
    const [, action, value] = tip;
    if (action === 'target' || action === 'threat') ringTarget = value;
    else {
      const el = [...document.querySelectorAll('#campaign button[data-do]')]
        .find(b => b.dataset.do === action && !b.disabled && !b.closest('[hidden]'));
      el?.classList.add('hint');
    }
  }

  if (adviceTarget != null) ringTarget = adviceTarget;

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
        mark: target ?? (started && !town() ? MARK : null),
        advice: adviceTarget
      });
    }
  }
  if (view && ready) { const go = view; view = null; go(); }
  if (started && today() > (ui.day || 0)) setTimeout(newDay, 0);
  const tags = $('crew-tags');
  if (tags) {
    const hide = !started || cover || (modal || yard) && !busy;
    tags.style.visibility = hide ? 'hidden' : '';
    tags.inert = !!(hide || busy);
  }
  scheduleTurnFlash();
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
  positionLevels();
  if (xy) ring.style.transform = `translate(${xy[0]}px,${xy[1]}px) translate(-50%,-50%)`;
  requestAnimationFrame(positionRing);
}

function clearMilestone() {
  if (!ui.milestone) return;
  delete ui.milestone;
  save();
}

function onBlock(i) {
  if (!started || busy || S.phase !== 'you' || result || picking() || $('world').inert) return;
  activate(S);
  i = Number(i);
  if (!IDS.includes(i)) return;
  hideQuietRecap();
  clearMilestone();
  armed = false;
  announce('');
  const a = current();
  if (town() && homeOwner(i)) {
    clearSelection();
    look(i);
  } else if (a && available(a)) {
    const m = legal(a);
    const move = m.move.find(x => x.i === i);
    const attack = m.attack.find(x => x.i === i);
    if (move || attack) {
      target = i;
      page = move ? 'move' : 'attack';
      whyOpen = false;
      camera(a.at, i);
    } else if (i === a.at) closePage();
    else if (town() && ((S.style === 'money' && !S.own[i]) || LANDMARKS.includes(i))) {
      clearSelection();
      look(i);
    } else {
      const p = rules.preview(S, a.id, i);
      announce(p.why || 'This block is out of reach.');
    }
  } else look(i);
  render();
}
function onArmy(id) {
  if (!started || busy || S.phase !== 'you' || result || picking() || $('world').inert) return;
  const a = army(id);
  if (!a || hidden(a)) return;
  hideQuietRecap();
  clearMilestone();
  armed = false;
  if (a.o === 1) select(a.id);
  else return onBlock(a.at);
  render();
}

function begin(continuing) {
  if (!ready) return;
  cancelAnimationFrame(flashFrame);
  flashFrame = 0;
  map.clearChanges();
  hideQuietRecap();
  if (continuing && saved) {
    S = activate(saved.state);
    ui = { ...saved.ui };
  } else {
    S = freshGame(Date.now() % 1e9, level, style, mapChoice);
    const guided = prefs.guide && town();
    ui = { day: today(), teach: guided || !prefs.seen, ...(guided ? { ease: true, met: style === 'muscle' ? [] : ['style'] } : {}) };
    if (guided) prefs.seen = false;
  }
  started = true;
  armed = false;
  result = null;
  picks = {};
  ensureTurnSnapshot();
  recap = (ui.recap || ui.lastRecap || []).filter(e => keepInterest(e));
  elsewhere = (ui.elsewhere || ui.lastElsewhere || []).filter(e => keepInterest(e));
  replayUsed = ui.replayUsed || 0;
  clearSelection();
  closePage();
  reopen = !!continuing;
  if (ui.rampage != null && !picking() && !canRampage(ui.rampage)) delete ui.rampage;
  if (continuing && S.phase === 'you' && S.log.length && ui.rampage == null)
    page = 'history';
  if (S.phase === 'claim') result = ui.fight || null;
  const persisted = save();
  if (persisted && !continuing) remove(BACK);
  map.sync(S);
  if (!continuing && town()) camera(HOME[1]);
  else if (S.phase === 'claim') camera(S.claim.i);
  else if (S.phase !== 'defend') wholeMap();
  render();
}

function wait(ms) {
  if (skipping || motion.matches || ms <= 0) return Promise.resolve();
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
  if (enemyTurn) ui.replaySkipped = true;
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

const combatKinds = new Set([
  'march', 'attack', 'fight', 'defend', 'defended', 'take',
  'lost', 'home', 'loot', 'ambush', 'challenge', 'capture', 'buyout'
]);
const schemeKinds = new Set([
  'scheme', 'frame', 'sabotage', 'scout', 'fixer'
]);
const truceKinds = new Set([
  'truce', 'breakTruce', 'truceBroken', 'truceEnded',
  'truceExpired', 'feud', 'answer'
]);

function playerMention(e) {
  return /\b(you|your|yours|yourself)\b/i.test(String(e.text || ''));
}

function worksEvent(e) {
  return ['vassal', 'vassalage', 'worksFor', 'submit', 'submission']
    .includes(eventKind(e)) ||
    /\b(?:now\s+)?works?\s+for\b/i.test(String(e.text || ''));
}

// Combat ownership must be read before the rival move changes the board.
function touchesPlayer(e, own, old) {
  const t = eventKind(e);
  const o = eventOwner(e);
  const defender = e.defender ?? e.against ?? e.victim ?? own[e.i];
  const named = playerMention(e);
  const involved = [o, e.target, e.with, e.a, e.b, e.to, e.as,
    e.victim, e.against].includes(1);

  if (interestEvent(e)) return keepInterest(e, own);
  if (milestone(e) || ending(e) || worksEvent(e)) return true;
  if (t === 'lost' && old.phase !== 'lost' && S.phase === 'lost' &&
      e.i == null) return true;

  if (t === 'offer') {
    const recipient = e.to ?? e.target ?? e.with;
    return recipient == null || recipient === 1 || o === 1 || named;
  }

  if (schemeKinds.has(t))
    return involved || own[e.i] === 1 || named;

  if (truceKinds.has(t))
    return involved || e.from === 1 || named;

  if (combatKinds.has(t)) {
    const actor = old.armies.find(a => a.id === e.army);
    return o === 1 || actor?.o === 1 || defender === 1 ||
      e.target === 1 || named ||
      (old.phase === 'defend' && old.defend?.i === e.i);
  }

  const text = String(e.text || '');
  return named &&
    /\b(attack(?:s|ed|ing)?|took|lost|defend(?:s|ed|ing)?|truce|offer(?:s|ed)?|scheme|sabotag\w*|fram\w*|scout\w*|ambush\w*)\b/i.test(text);
}

function recapEvent(e) {
  if (e.text) return e;
  const place = IDS.includes(e.i) ? ` ${here(e.i)}` : '';
  const name = owners[eventOwner(e)] || 'A rival';
  const descriptions = {
    march: `${name} moved toward${place}.`,
    attack: `${name} attacked${place}.`,
    fight: `${name} ${e.won === true ? 'won at' :
      e.won === false ? 'lost at' : 'fought at'}${place}.`,
    take: `${name} took${place}.`,
    loot: `${name} looted${place}.`,
    lost: `${name} lost${place}.`,
    home: `${name} returned home.`,
    offer: `${name} offered a truce.`,
    truce: `${name} made a truce.`,
    breakTruce: `${name} broke a truce.`,
    truceEnded: 'A truce ended.',
    truceExpired: 'A truce expired.',
    sabotage: `${name} sabotaged${place}.`,
    scheme: `${name} used a scheme${place ? ` at${place}` : ''}.`,
    vassal: `${name} now works for ${owners[e.master ?? e.for] || 'another gang'}.`,
    buyout: `${name} bought${place}.`,
    ambush: `Ambush at${place}.`,
    boss: 'Boss of the Border.',
    won: `${name} won the game.`,
    win: `${name} won the game.`,
    loss: `${name} lost the game.`
  };
  return {
    ...e,
    text: descriptions[eventKind(e)] ||
      `${name} · ${cap(String(eventKind(e) || 'Event'))}${place}`
  };
}

function splitRivalEvents(events, old) {
  const own = { ...old.own };
  const direct = [];
  const other = [];
  const playback = [];

  for (const raw of events) {
    if (!raw || typeof raw !== 'object') continue;
    const t = eventKind(raw);
    const actor = old.armies.find(a => a.id === raw.army);
    const concealed = t === 'march' &&
      (hidden(actor) || hidden(army(raw.army)));
    if (concealed) continue;

    const interest = interestEvent(raw);
    const keep = keepInterest(raw, own);
    const relevant = touchesPlayer(raw, own, old);
    const event = {
      ...recapEvent(raw),
      ...(interest ? { playerTarget: keep } : {})
    };

    if (keep && relevant) {
      direct.push(event);
      if (!interest)
        playback.push({ ...event, defender: raw.defender ?? own[raw.i] });
    } else if (keep) {
      other.push(event);
    }

    if (['take', 'buyout', 'capture'].includes(t) &&
        IDS.includes(raw.i) && eventOwner(raw) != null)
      own[raw.i] = eventOwner(raw);
  }

  // Account for ownership changes even if the rules supplied only a fight.
  for (const i of IDS) {
    const lost = old.own[i] === 1 && S.own[i] !== 1;
    const won = old.own[i] !== 1 && S.own[i] === 1;
    if (!lost && !won) continue;
    const recorded = direct.some(e => e.i === i &&
      ['take', 'lost', 'capture', 'buyout'].includes(eventKind(e)));
    if (recorded) continue;
    direct.push({
      k: lost ? 'lost' : 'take',
      i, o: 1,
      text: lost ? `You lost ${here(i)} to ${owners[S.own[i]]}.` :
        `You won ${here(i)}.`
    });
  }

  // One camera visit per fight, with every detail preserved in the recap.
  const queue = [];
  for (const e of playback) {
    const t = eventKind(e);
    const last = queue.at(-1);
    const sameFight = last && combatKinds.has(t) &&
      combatKinds.has(eventKind(last)) &&
      e.i != null && last.i === e.i &&
      !milestone(e) && !ending(e) && !worksEvent(e) &&
      (e.army == null || last.army == null || e.army === last.army);

    if (sameFight) {
      queue[queue.length - 1] = {
        ...last, ...e,
        path: e.path ?? last.path,
        army: e.army ?? last.army,
        defender: last.defender ?? e.defender,
        text: e.text || last.text
      };
    } else {
      queue.push(e);
    }
  }

  return { direct, other, queue };
}

function updateTruceAlert(old, events) {
  const before = rules.deals(old).filter(d => d.active);
  const after = rules.deals(S);
  const ended = before.some(d =>
    !after.some(next => next.with === d.with && next.active));
  const reported = events.some(e =>
    ['truceEnded', 'truceExpired', 'truceBroken', 'breakTruce'].includes(eventKind(e)) ||
    /\btruce\b.*\b(?:ended|expired|broken|over)\b/i.test(e.text || ''));
  if (ended || reported) ui.truceAlert = S.turn;
  else if (ui.truceAlert !== S.turn) delete ui.truceAlert;
}

function eventCamera(e, old) {
  const t = eventKind(e);
  const actor = old.armies.find(a => a.id === e.army);
  const path = Array.isArray(e.path) ?
    e.path.filter(i => IDS.includes(i)) : [];
  if (IDS.includes(e.i)) {
    if (combatKinds.has(t) && path.length > 1 && !hidden(actor)) {
      camera(path);
    } else {
      camera(e.i);
    }
    return;
  }
  if (milestone(e) || ending(e)) {
    wholeMap();
    return;
  }
  const o = speaker(e) ?? e.from ?? e.gang ?? e.a;
  if (rivals().includes(o)) camera(homeId(o));
  else if (worksEvent(e) || truceKinds.has(t)) wholeMap();
  else camera(homeId(1));
}

// Rival replay uses short camera visits. No unbounded map.play() wait.
async function replayRivals(queue, old) {
  if (skipping || motion.matches || !queue.length) return;
  const budget = Math.max(0, RIVAL_REPLAY_MS - replayUsed);
  if (!budget) return;

  const start = performance.now();
  const duration = Math.min(RIVAL_EVENT_MS, budget / queue.length);

  try {
    for (const raw of queue) {
      if (skipping || motion.matches) break;
      const remaining = budget - (performance.now() - start);
      if (remaining <= 0) break;

      const e = replayEvent(raw, old);
      watchEvent = e;
      eventCamera(e, old);

      if (IDS.includes(e.i)) {
        const path = Array.isArray(e.path) && combatKinds.has(e.t) ?
          e.path.filter(i => IDS.includes(i)) : [];
        const actor = old.armies.find(a => a.id === e.army);
        const arrow = path.length > 1 && !hidden(actor) ? path : null;
        try {
          map.show({
            select: null,
            targets: { move: [], attack: arrow ? [{ i: e.i, path: arrow }] : [] },
            path: arrow,
            mark: e.i
          });
        } catch {}
      } else {
        try {
          map.show({
            select: null,
            targets: { move: [], attack: [] },
            path: null,
            mark: null
          });
        } catch {}
      }

      const shown = performance.now();
      render();
      $('live').textContent = e.text || '';
      const left = Math.min(
        duration - (performance.now() - shown),
        budget - (performance.now() - start)
      );
      await wait(left);
    }
  } finally {
    replayUsed = Math.min(RIVAL_REPLAY_MS,
      replayUsed + (performance.now() - start));
  }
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
  if (picking() && action.t !== 'perk')
    return { S, ok: false, why: 'Pick a leader ability first.', events: [] };

  hideQuietRecap();

  ensureTurnSnapshot();
  const old = S;
  const before = action.t === 'attack' ?
    rules.preview(S, action.army, action.i) : null;
  const challenge = action.t === 'challenge' ? challengeFor(action.gang) : null;
  const oldPage = page;
  const oldRampage = ui.rampage;
  const hadRecap = Array.isArray(ui.recap) || Array.isArray(ui.elsewhere);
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
    map.clearChanges();
    cancelAnimationFrame(flashFrame);
    flashFrame = 0;
    write(BACK, { ...old, _campaignUI: ui });
    delete ui.flashPending;
    clearSavedRecap();
    recap = [];
    elsewhere = [];
    replayUsed = 0;
  }

  S = activate(out.S);
  const events = out.events || [];
  if (action.t === 'claim' && old.claim &&
      (action.how === 'loot' || events.some(e =>
        eventKind(e) === 'loot' &&
        (e.i == null || e.i === old.claim.i))) &&
      S.own[old.claim.i] !== 1) {
    const room = rules.room(old, 1);
    recordLoot(old.claim.i, ui.battle?.full ?? (room.held >= room.max));
  }
  if (action.t === 'attack') recordAutomaticLoot(action, before, events);
  rememberEvents(events);

  let queue = [];
  if (rivalTurn) {
    const split = splitRivalEvents(events, old);
    recap = [...(ui.recap || []), ...split.direct].filter(e => keepInterest(e));
    elsewhere = [...(ui.elsewhere || []), ...split.other].filter(e => keepInterest(e));
    queue = split.queue;
    updateTruceAlert(old, split.direct);

    // The defence sheet itself shows this attack and frames its location.
    if (S.phase === 'defend') {
      queue = queue.filter(e =>
        !(combatKinds.has(eventKind(e)) && e.i === S.defend.i &&
          (e.army == null || e.army === S.defend.army)));
    }

    ui.recap = recap;
    ui.elsewhere = elsewhere;
    ui.replayUsed = replayUsed;
    if (S.phase !== 'defend') {
      finishTurnSnapshot();
      ui.lastRecap = recap;
      ui.lastElsewhere = elsewhere;
    }
  }

  const fight = action.t === 'attack' ?
    playerFight(old, S, action, before, events) :
    action.t === 'challenge' ?
      bossFight(S, action.gang, challenge.pct, events) : null;
  delete ui.rampage;
  if (fight && !fight.challenge) {
    ui.fight = fight;
    ui.battle = { pay: before.pay, loot: before.loot, full: !!before.room?.full };
  } else if (action.t === 'claim') {
    delete ui.fight;
    delete ui.battle;
    if (S.pick && S.style === 'muscle') ui.rampage = claimedArmy;
    else if (canRampage(claimedArmy)) ui.rampage = claimedArmy;
  } else if (action.t === 'perk') {
    if (oldRampage != null && (S.pick || canRampage(oldRampage)))
      ui.rampage = oldRampage;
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
  const keepSquads = ['squad', 'fill', 'stance'].includes(action.t);
  if (!keepSquads) {
    clearSelection();
    page = '';
  }
  if (action.t === 'build') fx('build');
  if (['claim', 'buyout'].includes(action.t)) fx('coin');

  enemyTurn = rivalTurn;
  skipping = motion.matches || (rivalTurn && !!ui.replaySkipped);

  const playEvents = rivalTurn ?
    queue.length > 0 && replayUsed < RIVAL_REPLAY_MS :
    events.some(e => animated.has(eventKind(e)) || milestone(e) || ending(e));

  busy = playEvents && !skipping;
  if (rivalTurn) view = null;

  if (busy) {
    try {
      map.resume();
      map.show();
    } catch {}
    watchEvent = (rivalTurn ? queue[0] : events[0]) || { text: 'Moving crews.' };
    render();
  }

  try {
    if (busy && rivalTurn) {
      await replayRivals(queue, old);
    } else if (busy) {
      for (const event of events) {
        if (skipping) break;
        const e = replayEvent(event, old);
        const actor = old.armies.find(a => a.id === e.army);
        if (e.t === 'march' && (hidden(actor) || hidden(army(e.army)))) continue;
        watchEvent = e;
        if (['march', 'fight', 'take', 'loot', 'buyout'].includes(e.t) && IDS.includes(e.i)) {
          const from = actor?.at;
          camera(e.t === 'buyout' ? [e.i] : e.path?.length ? e.path : [from, e.i]);
        }
        render();
        if (animated.has(e.t)) {
          try {
            if (e.t !== 'fight' || typeof e.won === 'boolean') await map.play(e);
          } catch {}
        }
        if (milestone(e) || ending(e)) await wait(1800);
      }
    }
  } finally {
    busy = false;
    skipping = false;
    enemyTurn = false;
    watchEvent = null;

    if (rivalTurn) ui.replayUsed = replayUsed;

    map.sync(S);
    if (['claim', 'move', 'hold', 'buyout'].includes(action.t)) wholeMap();

    if (S.phase === 'won' || S.phase === 'lost') {
      result = null;
      page = '';
      clearSavedRecap();
      fx(S.phase === 'won' ? 'win' : 'lose');
    } else if (fight) {
      result = fight;
      pending = null;
      fx(fight.won ? 'win' : 'lose');
    } else if (rivalTurn) {
      reopen = false;
      picks = {};
      if (S.phase !== 'defend' && !S.offer && !S.pick) {
        clearSavedRecap();
        showRecap();
      }
    } else if (diplomacy) {
      pending = null;
      page = 'rivals';
      reply = dealReply(action, events);
      $('sheet').scrollTop = 0;
      $('live').textContent = events.map(e => e.text).filter(Boolean).join(' ');
    } else if (action.t === 'answer') {
      reopen = false;
      if (!S.pick && !S.offer) {
        clearSavedRecap();
        if (hadRecap) showRecap();
      }
      announce(events.find(e => e.text)?.text ||
        (action.yes ? 'Truce accepted.' : 'You turned it down.'));
    } else if (action.t === 'rampage') {
      select(action.army);
      announce('Your crew can go again this turn.');
    } else if (action.t === 'claim' &&
        ui.turnLoot?.some(x => x.i === old.claim?.i)) {
      const loot = ui.turnLoot.find(x => x.i === old.claim.i);
      announce(`${here(loot.i)} · Looted${loot.full ? ' (no room)' : ''}.`);
    } else if (action.t === 'fill') {
      const a = army(action.army);
      announce(a ? `${a.name} · Squad added.` : 'Squad added.');
    } else if (action.t === 'build') {
      if (town()) {
        page = 'base';
        baseFocus = action.k;
        showBuilt(action.k, S.G[1][action.k]);
      } else baseFocus = '';
      announce(events.find(e => eventKind(e) === 'build')?.text || 'Upgrade complete.');
    } else if (action.t === 'stance') {
      page = '';
      announce(action.k === 'ambush' ? 'Your crew is hidden.' : 'Your crew is guarding.');
    } else if (action.t === 'buyout') {
      announce(events.find(e => e.text)?.text || `${here(action.i)} is yours.`);
    } else if (action.t === 'perk') {
      if (!S.pick && !S.offer && hadRecap) {
        clearSavedRecap();
        showRecap();
      } else if (oldPage === 'history') page = 'history';
      if (!S.pick) announce(`${perks[action.k][0]} learned.`);
    }

    if (rivalTurn || action.t === 'answer' || action.t === 'perk') save();
    if (events.some(milestone) && ui.milestone)
      $('live').textContent = ui.milestone;
    render();
  }
  return out;
}

function adviceBlock(i) {
  if (!IDS.includes(i)) return false;
  clearSelection();
  closePage();
  look(i);
  return true;
}

function adviceRoute(d) {
  const i = d.i;
  if (!IDS.includes(i)) return false;
  const requested = army(d.army);
  const candidates = [
    ...(requested?.o === 1 ? [requested] : []),
    ...ours().filter(a => a !== requested)
  ];
  for (const a of candidates) {
    if (!available(a)) continue;
    const m = legal(a);
    const attack = m.attack.find(x => x.i === i);
    const move = m.move.find(x => x.i === i);
    if (d.t === 'attack' && !attack) continue;
    if (d.t === 'move' && !move) continue;
    if (!attack && !move) continue;
    if (attack && !rules.preview(S, a.id, i).ok) continue;
    select(a.id);
    target = i;
    page = attack ? 'attack' : 'move';
    whyOpen = false;
    camera(i);
    return true;
  }
  return adviceBlock(i);
}

function doAdvice() {
  if (!started || busy || S.phase !== 'you' || picking() ||
      offering() || result || ui.rampage != null) return;

  const d = (displayedAdvice || normalizedAdvice()).action;
  const t = d.t;
  if (t !== 'end' && t !== 'endTurn') armed = false;

  if (IDS.includes(d.i) && !['challenge', 'askChallenge'].includes(t)) {
    if (['attack', 'move', 'target'].includes(t)) return adviceRoute(d);
    return adviceBlock(d.i);
  }

  switch (t) {
    case 'fill': {
      const a = army(d.army);
      if (a?.o === 1) {
        if (canFillCrew(a)) return act({ t: 'fill', army: a.id });
        select(a.id);
        if (home(a)) page = 'squads';
        else camera(a.at, homeId(1));
      }
      return;
    }
    case 'select':
    case 'crew':
    case 'stance': {
      const a = army(d.army);
      if (a?.o === 1) {
        select(a.id);
        return;
      }
      if (adviceBlock(d.i)) return;
      const next = ours().find(available);
      if (next) select(next.id);
      else return endTurn();
      return;
    }
    case 'attack':
    case 'move':
    case 'target':
      if (adviceRoute(d)) return;
      break;

    case 'base':
    case 'build':
    case 'upgrade':
    case 'hq':
    case 'upgradeHQ':
    case 'upgradeHq':
      openBase(['hq', 'upgradeHQ', 'upgradeHq'].includes(t) ? 'hq' :
        d.k ?? d.building ?? '');
      return;

    case 'district':
    case 'districts':
      if (adviceBlock(d.i)) return;
      if (town()) {
        clearSelection();
        closePage();
        page = 'districts';
      } else adviceBlock(MARK);
      return;

    case 'challenge':
    case 'askChallenge': {
      const o = Number(d.gang ?? d.o ?? d.target ?? homeOwner(d.i));
      const c = town() ? (rivals().includes(o) ? challengeFor(o) :
        rules.challenges(S).find(x => x.can)) : null;
      if (c?.can) {
        clearSelection();
        closePage();
        pending = { gang: c.gang, back: 'rivals' };
        page = 'challenge';
        camera(homeId(c.gang));
      } else if (!adviceBlock(d.i)) openRivals();
      return;
    }

    case 'rivals':
    case 'scheme':
    case 'offer':
    case 'fixer':
    case 'truce':
      openRivals();
      return;

    case 'end':
    case 'endTurn':
      return endTurn();

    case 'overview':
      clearSelection();
      closePage();
      wholeMap();
      return;

    case 'landmark':
      adviceBlock(d.i ?? MARK);
      return;

    case 'look':
    case 'block':
    case 'focus':
    case 'fly':
    case 'buyout':
    case 'threat':
    case 'defend':
    case 'guard':
      if (adviceBlock(d.i)) return;
      if (t === 'threat' || t === 'defend') {
        const threat = rules.threat(S);
        if (adviceBlock(threat?.i)) return;
      }
      break;

    case 'hold': {
      const a = army(d.army) || current() || ours().find(available);
      if (a?.o === 1 && available(a)) {
        select(a.id);
        return;
      }
      break;
    }
  }

  if (adviceBlock(d.i)) return;
  const a = ours().find(available);
  if (a) select(a.id);
  else return endTurn();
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
  if (!el || busy || page !== 'rivals' || !started || S.phase !== 'you' || picking()) return;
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
  if (raiding) return;
  if (dawn && !raidDone && !['dawnOk', 'dawnGo'].includes(action)) return;
  if (raidDone ? !['raidOk', 'raidBase'].includes(action) :
    underRaid() && !['raidedPlay', 'raidedAuto'].includes(action)) return;
  if (newThing() && !['meet', 'meetLater', 'meetStyle'].includes(action)) return;
  if (S.phase === 'defend' && started &&
      !['defend', 'roll'].includes(action)) return;
  if (S.phase === 'claim' && started &&
      !['take', 'loot', 'skipTips', 'advice'].includes(action)) return;
  if (started && S.phase === 'you' && !raidDone && !underRaid()) {
    if (result) {
      if (action !== 'dismiss') return;
    } else if (picking()) {
      if (action !== 'perk') return;
    } else if (ui.rampage != null) {
      if (!['rampage', 'dismiss'].includes(action)) return;
    } else if (offering() && !['accept', 'decline'].includes(action)) return;
  }
  activate(S);
  hideQuietRecap();
  if (started && ui.milestone) clearMilestone();
  if (action !== 'end' && action !== 'advice') armed = false;
  if (action !== 'sound') fx('tap');
  announce('');
  switch (action) {
    case 'level': level = value; break;
    case 'style':
      if (styles.includes(value) && (mapChoice === 'town' || value !== 'money'))
        style = value;
      break;
    case 'mapChoice':
      if (['town', 'corner'].includes(value)) mapChoice = value;
      if (mapChoice === 'corner' && style === 'money') style = 'muscle';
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
        if (old && loadSave(KEY, old)) localStorage.setItem(BACK, old);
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
      if (page === 'rivals' && ui.truceAlert === S.turn) {
        delete ui.truceAlert;
        save();
      }
      if (page === 'base' && town()) camera(HOME[1]);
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
    case 'perk':
      if (!picking() || !S.pick.options.includes(value)) return;
      return act({ t: 'perk', army: S.pick.army, k: value });
    case 'stance':
      if (!town() || !current() || !['guard', 'ambush'].includes(value)) return;
      if ((current().stance || 'guard') === value) return;
      return act({ t: 'stance', army: selected, k: value });
    case 'buyout':
      if (!town() || S.style !== 'money' || Number(value) !== target) return;
      return act({ t: 'buyout', i: target });
    case 'rivalHome':
      if (!town() || !rivals().includes(Number(value))) return;
      clearSelection();
      closePage();
      look(homeId(Number(value)));
      break;
    case 'askChallenge': {
      const gang = Number(value);
      const c = challengeFor(gang);
      if (!c?.can) { say(c?.why || 'You cannot challenge this gang.'); return; }
      pending = { gang, back: page };
      page = 'challenge';
      break;
    }
    case 'cancelChallenge':
      page = pending?.back || 'rivals';
      pending = null;
      break;
    case 'challenge':
      if (page !== 'challenge' || !pending) return;
      return act({ t: 'challenge', gang: pending.gang });
    case 'liveChallenge': return startChallenge();
    case 'skipTips': finishTips(); break;
    case 'advice':
      doAdvice();
      if (busy) return;
      break;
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
      if (town() && homeOwner(i)) {
        const p = rules.preview(S, selected, i);
        if (p.ok) {
          target = i;
          page = 'attack';
          camera(current().at, i);
        } else {
          clearSelection();
          look(i);
        }
        break;
      }
      return onBlock(i);
    }
    case 'recap':
      clearSelection();
      closePage();
      reopen = false;
      page = 'history';
      break;
    case 'log':
      clearSelection();
      closePage();
      if (value) look(Number(value));
      break;
    case 'meetLater': met(newThing().k); break;
    case 'meetStyle': {
      if (!styles.includes(value)) return;
      met('style');
      return act({ t: 'style', k: value });
    }
    case 'meet': {
      const x = newThing();
      met(x.k);
      clearSelection();
      closePage();
      if (x.act === 'base') openBase('barracks');
      else if (x.act === 'rivals') openRivals();
      else if (x.act === 'fixer') {
        openRivals();
        render();
        const fixer = $('sheet').querySelector('.fixer-heading');
        if (fixer) $('sheet').scrollTop = Math.max(0, fixer.offsetTop - 60);
        return;
      } else page = x.act;
      break;
    }
    case 'more': moreOpen = !moreOpen; break;
    case 'guide': prefs.guide = !prefs.guide; preferences(); break;
    case 'openAll': delete ui.ease; ui.teach = false; save(); page = ''; break;
    case 'raid': clearSelection(); closePage(); page = 'raid'; break;
    case 'raidGo': pending = { gang: Number(value) }; page = 'raidGo'; lookHome(pending.gang); break;
    case 'raidCrew': raidCrew = Number(value); break;
    case 'raidPlay': case 'raidedPlay': runRaid(false); return;
    case 'raidAuto': case 'raidedAuto': runRaid(true); return;
    case 'raidOk': raidDone = null; break;
    case 'feud': clearSelection(); closePage(); page = 'feud'; break;
    case 'dawnOk': dawn = null; break;
    case 'dawnGo': dawn = null; pending = { gang: Number(value) }; page = 'raidGo'; lookHome(pending.gang); break;
    case 'raidBase': raidDone = null; openBase('guards'); break;
    case 'rivals': openRivals(); break;
    case 'showFixer': {
      if (page !== 'rivals') return;
      const panel = $('sheet');
      const fixer = panel.querySelector('.fixer-heading');
      if (fixer) {
        panel.scrollTo({
          top: Math.max(0, fixer.offsetTop - 60),
          behavior: motion.matches ? 'auto' : 'smooth'
        });
      }
      return;
    }
    case 'offer': return act({ t: 'offer', to: Number(value), kind: 'truce' });
    case 'askBreak':
      pending = { action: { t: 'breakTruce', with: Number(value) } };
      page = 'deal';
      break;
    case 'askFeud': {
      const [a, b] = value.split('/').map(Number);
      if (!feudPairs().some(t => t.a === a && t.b === b) || !special('feud')?.ready) return;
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
    case 'rampage': return act({ t: 'rampage', army: selected ?? ui.rampage });
    case 'base': openBase(value || ''); break;
    case 'upgradeHQ': openBase('hq'); break;
    case 'build': return act({ t: 'build', k: value });
    case 'building': openBase(value); break;
    case 'place': startPlacing(value, true); break;
    case 'moveBuilding': startPlacing(value, false); break;
    case 'placeOk': return finishPlacing();
    case 'placeCancel': stopPlacing(); break;
    case 'squads': page = 'squads'; break;
    case 'backCrew': page = ''; break;
    case 'kind': {
      const [n, kind] = value.split('/');
      return act({ t: 'squad', army: selected, n: Number(n), kind });
    }
    case 'fill': {
      const a = army(value || selected);
      if (!a || a.o !== 1 || !canFillCrew(a)) return;
      if (page === 'endWarning') {
        clearSelection();
        closePage();
      }
      return act({ t: 'fill', army: a.id });
    }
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
  map.setup({ getState: () => S, onBlock, onArmy, onTap });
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

let layoutFrame = 0;
function refreshLayout() {
  if (layoutFrame) return;
  layoutFrame = requestAnimationFrame(() => {
    layoutFrame = 0;
    positionNotice();
    if (ready) map.relayout();
  });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) scheduleTurnFlash();
});
window.addEventListener('resize', refreshLayout, { passive: true });
window.visualViewport?.addEventListener('resize', refreshLayout, { passive: true });
document.fonts?.ready.then(refreshLayout);

if (typeof ResizeObserver !== 'undefined') {
  const observer = new ResizeObserver(refreshLayout);
  for (const id of ['hud', 'dock', 'sheet', 'notice']) {
    const el = $(id);
    if (el) observer.observe(el);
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
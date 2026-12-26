// campaign-ui.js
import * as rules from './turn.js';
import * as map from './maplayer.js';
import * as terrain from './map.js';
import { IDS, NAME, SIZE, HOME, MARK } from './corner.js';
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
const owners = ['Locals', 'You', 'Dozer'];
const animated = new Set(['march', 'fight', 'take', 'home', 'lost']);
const money = n => '$' + Number(n || 0).toLocaleString('en-CA');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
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

function loadSave(key, candidate) {
  try {
    const raw = candidate === undefined ? read(key) : candidate;
    if (!raw) return null;
    const { _campaignUI = {}, ...state } = raw;
    if (state.v !== 1 || !Array.isArray(state.armies) ||
        !Array.isArray(state.log) || !state.G?.[1] || !state.G?.[2] ||
        !['you', 'claim', 'defend', 'won', 'lost'].includes(state.phase) ||
        !IDS.every(i => [0, 1, 2].includes(state.own?.[i])) ||
        (state.phase === 'claim' && !state.claim) ||
        rules.check(state).length) return null;
    const ui = _campaignUI &&
  typeof _campaignUI === 'object' &&
  !Array.isArray(_campaignUI)
    ? { ..._campaignUI }
    : {};

const f = ui.fight;
const claiming = state.phase === 'claim'
  ? state.armies.find(a => a.id === state.claim.army)
  : null;

const validHp = values =>
  Array.isArray(values) &&
  values.length === claiming?.squads.length &&
  values.every(n => Number.isInteger(n) && n >= 0 && n <= 100);

if (!claiming || !f ||
    f.army !== claiming.id ||
    f.i !== state.claim.i ||
    f.won !== true ||
    !Number.isInteger(f.pct) ||
    f.pct < 0 || f.pct > 100 ||
    !validHp(f.before) ||
    !validHp(f.after)) {
  delete ui.fight;
  delete ui.battle;
}

return { state, ui };
  } catch { return null; }
}

// Save codes carry a campaign between copies of the game, such as the claude.ai page and the installed app.
function toCode(raw) {
  const bytes = new TextEncoder().encode(JSON.stringify(raw));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return 'PCW1.' + btoa(binary);
}
function fromCode(text) {
  const m = String(text).replace(/\s+/g, '').match(/PCW1\.([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)))); }
  catch { return null; }
}
function offlineNote() {
  const sw = navigator.serviceWorker;
  if (!sw || !window.pcwOffline) return 'This copy needs internet. The installed app works on flights.';
  return window.pcwOffline.ready ? 'Ready to play offline on this device.' : 'Saving the town for offline play…';
}

let saved = loadSave(KEY) || loadSave(BACK);
let level = saved?.state.level || 'easy';
let S = saved?.state || rules.newGame({ seed: 1, level, free: prefs.free });
let ui = saved?.ui || {};
let started = false, ready = false, busy = false, skipping = false;
let selected = null, target = null, page = '', message = '', armed = false;
let result = null, recap = [], watchText = '', enemyTurn = false;
let ringTarget = null, wake = null, mapStarted = false;
let whyOpen = false, reopen = false;
let lastFocus = null;

const army = id => S.armies.find(a => String(a.id) === String(id));
const ours = () => S.armies.filter(a => a.o === 1);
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
const payFor = i => {
  const p = rules.preview(S, ours()[0].id, i);
  return Number.isFinite(p?.pay) ? p.pay :
    ({ small: 1000, medium: 1500, large: 2000 }[SIZE[i]] * (i === MARK ? 2 : 1));
};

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
// Speaks and shows a line without redrawing the panel, so a typed save code stays in its box.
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
  announce('');
}
// The camera moves after the panels are drawn, so it can frame what they leave uncovered.
let view = null;
function camera(...ids) {
  const list = ids.flat().filter(i => i != null).map(Number);
  if (ready && list.length) view = () => list.length > 1 ? map.frame(list) : map.focus(list[0]);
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
const portrait = o => `<span class="portrait" aria-hidden="true">${face(o)}</span>`;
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
        } else reconcile(node, original);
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
    if (!available(a)) return ['End your turn to see Dozer move.', 'end'];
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
    return t ? ['The arrow shows where Dozer plans to strike.', 'threat', t.i] :
      ['Watch for Dozer’s next move on the map.', 'overview'];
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
function hud() {
  const o = S.own[MARK], count = o ? S.G[o].hold : 0;
  const income = rules.income(S, 1);
  return `<div class="topline">
    <div class="funds">${svg('coin')}<strong>${S.free ? 'Unlimited' : money(S.G[1].cash)}</strong>
      <span>+${money(income.total)} / turn</span></div>
    <strong>Turn ${S.turn}</strong>
    ${button('menu', svg('list'), { cls: 'square', aria: 'Menu' })}
  </div>
  ${button('landmark', `<span>${svg('flag')} Downtown West</span>
    <span class="race owner${o}">${esc(owners[o])}
      <span class="pips" aria-hidden="true">${[1, 2, 3].map(n =>
        `<b class="${count >= n ? 'filled' : ''}"></b>`).join('')}</span>
      <span>${count}/3</span></span>`, { cls: 'landmark' })}`;
}
function crewChip(a) {
  return button('select', `${portrait(a.o)}
    <span class="chip-text"><strong>${esc(a.name)}</strong>
    ${meter(health(a))}<span class="${available(a) ? 'good' : ''}">${status(a)}</span></span>`,
    { value: a.id, cls: `chip ${selected === a.id ? 'chosen' : ''}`,
      attrs: `aria-pressed="${selected === a.id}"` });
}
function dock() {
  return `${adviser()}
    <div class="crews">${ours().map(crewChip).join('')}</div>
    <div class="row actions">
      ${button('base', `${svg('build')} Base`, { cls: 'secondary' })}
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
  return `${heading('Change squads')}
    <p>New squads keep their health and start at rank 0.</p>
    ${a.squads.map((q, n) => `<div class="upgrade">
      <strong>Squad ${n + 1} · ${q.hp} hp · Rank ${q.rank}</strong>
      <div class="kind-options">${kinds.map(k => button('kind',
        `${svg(emblems[k])}${cap(k)}`, {
          value: `${n}/${k}`, cls: q.kind === k ? 'chosen' : '',
          disabled: q.kind === k
        })).join('')}</div></div>`).join('')}
    ${S.G[1].barracks >= 4 && a.squads.length < 4 ?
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

function defendSheet() {
  const d = S.defend;
  const a = army(d.army);
  const list = battleSquads(a, d.i);
  return `${heading(`Dozer is attacking ${here(d.i)}`, false)}
    <p><strong>Dozer's odds: ${d.pct}%</strong></p>
    <div class="lineup">
      <div><b>${esc(a.name)}</b>${guardList(a.squads.map(q => q.kind))}</div>
      <div><b>Your defenders</b>${guardList(list.map(q => q.kind))}</div>
    </div>
    <div class="sticky">
      ${button('defend', 'Defend it yourself', { cls: 'primary wide' })}
      ${button('roll', 'Let it play out', { cls: 'secondary wide' })}
    </div>`;
}

function startDefence() {
  if (!started || busy || S.phase !== 'defend') return;
  const d = S.defend;
  const a = army(d.army);
  const req = {
    id: `${S.seed}-${S.turn}-${a.id}-${d.i}-defend-${Date.now()}`,
    mode: 'defend',
    i: d.i, name: here(d.i), army: a.id,
    seed: S.seed, level: S.level,
    mine: battleSquads(a, d.i).map(battleSquad),
    foe: {
      who: 'dozer', name: a.name,
      squads: a.squads.map(battleSquad)
    },
    odds: 100 - d.pct, from: d.from, turn: S.turn
  };

  if (!save()) {
    say('Could not save your game. Try again.');
    return;
  }
  remove(BATTLE_RES);
  if (!write(BATTLE_REQ, req)) {
    say('Could not start the battle. Try again.');
    return;
  }
  location.href = 'battle.html';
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
  const dozer = p.owner === 2 || list.some(q => q.from === 'crew');
  const from = p.path[p.path.length - 2] ?? a.at;
  const req = {
    id: `${S.seed}-${S.turn}-${a.id}-${i}-${Date.now()}`,
    i, name: here(i), army: a.id,
    seed: S.seed, level: S.level,
    mine: a.squads.map(battleSquad),
    foe: {
      who: dozer ? 'dozer' : 'locals',
      name: dozer ? "Dozer's crew" : 'The locals',
      squads: list.map(battleSquad)
    },
    odds: p.pct, from, turn: S.turn
  };

  if (!save()) {
    say('Could not save your game. Your crew is still ready.');
    return;
  }
  remove(BATTLE_RES);
  if (!write(BATTLE_REQ, req)) {
    say('Could not start the battle. Your crew is still ready.');
    return;
  }
  location.href = 'battle.html';
}

function returnFromBattle() {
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
          req.odds !== 100 - d.pct || req.foe?.who !== 'dozer' ||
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

    if (!same(req.mine, a.squads) || !same(req.foe?.squads, list) ||
        typeof res.win !== 'boolean' || typeof res.quit !== 'boolean' ||
        !validHp(res.hp, a.squads.length) ||
        !validHp(res.foeHp, list.length)) {
      failed();
      return;
    }

    // Only live helper squads went into the battle.
    const h = p.helper === null ? null : army(p.helper);
    const survivors = res.foeHp.filter((v, n) => list[n].from === 'crew');
    let n = 0;
    const foeHp = h ? h.squads.map(q => q.hp > 0 ? survivors[n++] : 0) : [];

    const out = rules.act(S, {
      t: 'fought', army: a.id, i: req.i,
      win: res.win && !res.quit, hp: res.hp, foeHp
    });
    if (!out.ok) {
      failed();
      return;
    }

    const fight = out.events.find(e => e.t === 'fight' && e.o === 1);
    if (!fight) {
      failed();
      return;
    }
    S = out.S;
    ui = {
      ...ui,
      fight,
      battle: { pay: p.pay, loot: p.loot, max: p.room.max, manual: true }
    };
    result = fight;
    started = true;
    armed = false;
    reopen = false;
    clearSelection();
    closePage();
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
  return `${heading(here(target))}
    <div class="versus">${odds(p.pct)}
      <div><strong>${esc(owners[p.owner])}</strong>
      <p>${money(p.pay)} / turn${
  S.looted[target]?.noPay > S.turn + 1
    ? ` starting turn ${S.looted[target].noPay}`
    : ''
}</p>
      <p>${p.room.have} of ${p.room.max} blocks</p></div>
    </div>
    <div class="lineup">
      <div><b>Your crew</b>${guardList(a.squads.map(q => q.kind))}</div>
      <div><b>Guards</b>${guardList(p.guards)}</div>
    </div>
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
function blockSheet() {
  const i = target, p = rules.preview(S, ours()[0].id, i);
  const reach = ours().filter(a => route(a, i));
  const noPay = S.looted[i]?.noPay;
  return `${heading(here(i))}
    <div class="spread"><strong class="owner${S.own[i]}">${owners[S.own[i]]}</strong>
      <span>${money(payFor(i))} / turn</span></div>
    ${noPay > S.turn
  ? `<p class="bad">Pay resumes on turn ${noPay}.</p>`
  : ''}
${S.looted[i]?.until > S.turn
  ? `<p class="muted">Can be looted again on turn ${S.looted[i].until}.</p>`
  : ''}
    <div class="guards"><b>Guards</b> ${guardList(p.guards)}</div>
    ${reach.length ? `<p>Can reach this block</p>${reach.map(a =>
      button('reach', `${esc(a.name)} ${svg('go')}`, { value: a.id, cls: 'wide' })).join('')}` :
      '<p class="muted">No ready crew can reach this block.</p>'}`;
}
function baseSheet() {
  const g = S.G[1];
  return `${heading('Your base')}
    <div class="spread"><strong class="cash">${S.free ? 'Unlimited money' : money(g.cash)}</strong>
      <span>${g.built ? 'Built this turn' : 'One upgrade this turn'}</span></div>
    ${rules.base(S, 1).map(b => `<section class="upgrade">
      <div class="spread"><strong>${svg(({ shop: 'shop', barracks: 'yard', guards: 'tower' })[b.k])}
        ${esc(b.name)}</strong><span>Level ${b.level} of ${b.max}</span></div>
      <p>${esc(b.now)}</p>
      ${b.next != null ? `<p class="muted">Next · ${esc(b.next)}</p>
        ${button('build', `${svg('up')} Upgrade · ${S.free ? 'Free' : money(b.cost)}`,
          { value: b.k, cls: 'wide', disabled: !b.can })}
        ${!b.can && b.why ? `<p class="muted">${esc(b.why)}</p>` : ''}` :
        '<p class="good">Fully upgraded</p>'}
    </section>`).join('')}`;
}
function fightSheet() {
  const f = result || ui.fight;
  const won = S.phase === 'claim';
  const a = army(S.claim?.army ?? f?.army);
  const i = S.claim?.i ?? f?.i;
  const details = ui.battle || {};
  const pay = details.pay ?? payFor(i);
  const full = blocks(1) >= (details.max ?? 12);
  const locked = (S.looted[i]?.until ?? 0) > S.turn;
  // Ask the pure rules for the final verdict on both choices.
  const take = won ? rules.act(S, { t: 'claim', how: 'take' }) : null;
  const loot = won ? rules.act(S, { t: 'claim', how: 'loot' }) : null;
  return `<div class="result-title ${won ? 'good' : 'bad'}">
      ${svg(won ? 'flag' : 'home')} ${won ? 'You won' : 'You lost'}
    </div>
    <div class="spread"><strong>${esc(here(i))}</strong>
      ${f ? `<span>${f.pct}% odds</span>` : ''}</div>
    ${details.manual ? '<p class="muted">You fought it yourself.</p>' : ''}
    ${a && f ? `<div class="squads">${a.squads.map((q, n) =>
      squad({ ...q, hp: f.after[n] ?? q.hp }, n, f.before[n])).join('')}</div>` : ''}
    ${won ? `<div class="choices">
      ${button('take', `<strong>Take it</strong>
        <span>${take.ok
  ? (S.looted[i]?.noPay > S.turn + 1
      ? `Stay here. Earn ${money(pay)} a turn from turn ${S.looted[i].noPay}.`
      : `Stay here and earn ${money(pay)} a turn.`)
  :
          esc(take.why || (full ? 'No room for another block.' : 'Unavailable.'))}</span>`,
        { cls: 'primary choice', disabled: !take.ok })}
      ${button('loot', `<strong>Loot and leave</strong>
        <span>${loot.ok ? `Get ${money(details.loot ?? pay * 3)} and head back.` :
          esc(loot.why || (locked ? 'Already looted.' : 'Unavailable.'))}</span>`,
        { cls: 'choice', disabled: !loot.ok })}
      ${loot.ok ? `<p class="muted">${
  S.own[i] === 2
    ? 'Dozer loses two paydays.'
    : 'The block pays nothing for two paydays.'
} Loot again on turn ${S.turn + rules.TUNE.cooldown}.</p>` : ''}
    </div>` : `<p>Your crew heads home and misses two turns.</p>
      ${button('dismiss', 'Back to the map', { cls: 'primary wide' })}`}`;
}
function switchButton(action, text, checked) {
  return button(action, `<span>${text}</span><span class="switch"></span>`, {
    cls: 'switch-row', attrs: `role="switch" aria-checked="${checked}"`
  });
}
function menu() {
  return `${heading('Menu')}
    ${switchButton('sound', 'Sound', prefs.sound)}
    ${switchButton('liveDefence', 'Defend live', prefs.defend)}
    ${switchButton('free', 'Unlimited money (testing)', started ? S.free : prefs.free)}
    <p class="muted">Free upgrades for you and Dozer, one each turn.</p>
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
      <li>End your turn and watch Dozer move.</li>
      <li>Hold Downtown West for three turns in a row.</li>
    </ol>
    <p class="credit">Map data © OpenStreetMap contributors, Overture Maps Foundation. Contains modified Copernicus Sentinel data 2026.</p>`;
}
function historySheet() {
  const entries = reopen ? S.log.slice(-3).reverse() : recap;
  return `${heading(reopen ? 'Welcome back' : 'While Dozer moved')}
    ${entries.map(e => button('log', `<span>${esc(e.text)}</span>
      ${IDS.includes(e.i) ? svg('pin') : ''}`, {
        cls: 'log-row', value: e.i ?? '', disabled: !IDS.includes(e.i)
      })).join('')}
    ${button('close', 'Back to the map', { cls: 'primary wide' })}`;
}
function sheet() {
  if (started && S.phase === 'defend') return defendSheet();
  if (started && (S.phase === 'claim' || result)) return fightSheet();
  switch (page) {
    case 'menu': return menu();
    case 'confirm': return `${heading('Start over?')}
      <p>This will replace your saved campaign.</p>
      <div class="row">${button('cancel', 'Keep this game', { cls: 'grow' })}
      ${button('reset', 'Start over', { cls: 'primary grow' })}</div>`;
    case 'base': return baseSheet();
    case 'squads': return squadSheet();
    case 'attack': return attackSheet();
    case 'move': return `${heading(here(target))}
      <p>${esc(current().name)} can move here this turn.</p>
      ${button('move', `${svg('move')} Move here`, { cls: 'primary wide' })}`;
    case 'block': return blockSheet();
    case 'history': return historySheet();
    default: return current() ? crewSheet() : '';
  }
}
function startScreen() {
  return `<div class="start-inner">
    <div class="eyebrow">${svg('pin')} Lloydminster</div>
    <h1>Postal<br>Code Wars</h1>
    <p>Take downtown Lloydminster before Dozer does.</p>
    <div class="start-controls">
      ${saved ? button('continue', `Continue · Turn ${saved.state.turn}`,
        { cls: 'primary wide', disabled: !ready }) : ''}
      <div class="levels" role="group" aria-label="Difficulty">
        ${['easy', 'normal', 'hard'].map(l => button('level', cap(l), {
          value: l, cls: l === level ? 'chosen' : '',
          attrs: `aria-pressed="${l === level}"`
        })).join('')}
      </div>
      <p class="muted">${({
        easy: 'Dozer’s crews are much weaker than yours.',
        normal: 'Dozer’s crews are a bit weaker than yours.',
        hard: 'Dozer’s crews are as strong as yours.'
      })[level]}</p>
      ${button('start', 'Start', { cls: `${saved ? '' : 'primary'} wide`, disabled: !ready })}
      ${button('menu', `${svg('list')} Menu`, { cls: 'quiet wide' })}
    </div></div>`;
}
function finishScreen() {
  const won = S.phase === 'won';
  return `<div class="start-inner">
    ${portrait(won ? 1 : 2)}
    <h1>${won ? 'You won' : 'Dozer won'}</h1>
    <p>${won ? 'You held' : 'Dozer held'} Downtown West for three turns.</p>
    <div class="stats">
      <div><b>${S.turn}</b>Turns</div>
      <div><b>${blocks(1)}</b>Your blocks</div>
      <div><b>${money(rules.income(S, 1).total)}</b>Pay / turn</div>
    </div>
    ${button('again', 'Play again', { cls: 'primary wide' })}
    ${button('keep', 'Keep playing', { cls: 'wide' })}</div>`;
}
function render() {
  const end = started && ['won', 'lost'].includes(S.phase);
  const cover = !busy && (!started || end) && !page;
  const defending = started && S.phase === 'defend';
  const choice = defending || started && (S.phase === 'claim' || !!result);
  const panel = !busy && !cover && (page || (started && (current() || choice)));
  const normal = started && !busy && !end;
  const modal = choice || ['menu', 'confirm', 'history', 'squads', 'base'].includes(page);
  $('campaign').classList.toggle('covered', !!cover || !!modal && !busy);
  $('campaign').classList.toggle('playing', started);
  $('world').inert = !!(busy || cover || modal || end);
  region('cover', cover ? (end ? finishScreen() : startScreen()) : '');
  region('hud', normal && !modal ? hud() : '');
  region('tools', normal && !modal ? button('overview', svg('map'), {
    cls: 'square', aria: 'Show the whole map'
  }) : '');
  region('dock', normal && !panel ? dock() : '');
  const tip = started && !defending ? lesson() : null;
  const showTip = panel && tip && !result &&
    !['menu', 'confirm', 'history', 'squads'].includes(page);
  const panelKey = defending ? `defend-${S.defend.army}-${S.defend.i}` :
    choice ? 'fight' : page || 'crew';
  if ($('sheet').dataset.page !== panelKey) {
    $('sheet').scrollTop = 0;
    $('sheet').dataset.page = panelKey;
  }
  region('sheet', panel ? `${showTip ? adviser() : ''}${sheet()}` : '');
  region('watch', busy ? `<div class="watch-copy">
      <strong>${enemyTurn ? 'Dozer’s turn' : 'Your turn'}</strong>
      <span>${esc(watchText)}</span></div>
      ${button('skip', 'Skip', { cls: 'secondary' })}` : '');
  region('notice', !busy ?
  esc(!storageOK
    ? 'Progress is not being saved. Keep this tab open.'
    : message) : '');

  document.querySelectorAll('#campaign .hint').forEach(el => el.classList.remove('hint'));
  ringTarget = null;
  if (started && !busy && tip && !end) {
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
    const m = a && started && !modal ? legal(a) : { move: [], attack: [] };
    const path = a && target != null ? route(a, target)?.path : null;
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
        targets: a && target != null && path ? { move: m.move.filter(x => x.i === target), attack: m.attack.filter(x => x.i === target) } : m, path: path || null,
        mark: target ?? (started ? MARK : null)
      });
    }
  }
  if (view && ready) { const go = view; view = null; go(); }
  const tags = $('crew-tags');
  if (tags) tags.style.visibility = !started || cover || modal && !busy ? 'hidden' : '';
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

function onBlock(i) {
  if (!started || busy || S.phase !== 'you' || result || $('world').inert) return;
  armed = false;
  announce('');
  i = Number(i);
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
  armed = false;
  if (a.o === 1) select(a.id);
  else return onBlock(a.at);
  render();
}

function begin(continuing) {
  if (!ready) return;
  if (continuing && saved) {
    S = saved.state;
    ui = { ...saved.ui };
  } else {
    S = rules.newGame({ seed: Date.now() % 1e9, level, free: prefs.free });
    ui = { teach: !prefs.seen };
  }
  started = true;
  armed = false;
  result = null;
  clearSelection();
  closePage();
  reopen = !!continuing;
  if (continuing && S.phase === 'you' && S.log.length) page = 'history';
  if (S.phase === 'claim') result = ui.fight || null;
const persisted = save();
if (persisted && !continuing) remove(BACK);
map.sync(S);
  wholeMap();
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
function affectsUs(e, before) {
  return (e.t === 'fight' && e.o === 2 && e.defender === 1) ||
    (['lost', 'home'].includes(e.t) && e.o === 1) ||
    (['take', 'loot'].includes(e.t) && e.o === 2 && before.own[e.i] === 1);
}
async function act(action) {
  if (!started || busy) return { S, ok: false, why: 'Please wait.', events: [] };
  const old = S;
  const before = action.t === 'attack' ?
    rules.preview(S, action.army, action.i) : null;
  const out = rules.act(S, action);
  if (!out.ok) {
    announce(out.why);
    render();
    return out;
  }

  const dozerTurn = ['end', 'roll', 'defended'].includes(action.t);
  if (action.t === 'end') {
    write(BACK, { ...old, _campaignUI: ui });
    ui.recap = [];
  }
  S = out.S;
  const events = out.events || [];
  if (dozerTurn) {
    recap = [
      ...(Array.isArray(ui.recap) ? ui.recap : []),
      ...events.filter(e => affectsUs(e, old))
    ];
    if (S.phase === 'defend') ui.recap = recap;
    else delete ui.recap;
  }
  const fight = events.find(e => e.t === 'fight' && e.o === 1);
  if (fight) {
    ui.fight = fight;
    ui.battle = { pay: before?.pay, loot: before?.loot, max: before?.room?.max };
  } else if (action.t === 'claim') {
    delete ui.fight;
    delete ui.battle;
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
  enemyTurn = dozerTurn;
  const playEvents = enemyTurn || events.some(e => animated.has(e.t));
  skipping = motion.matches;
  busy = playEvents;
  if (playEvents) try { map.resume(); } catch {}
  if (enemyTurn) wholeMap();
  watchText = events[0]?.text || 'Moving crews.';
  if (busy) render();

  try {
    if (playEvents && !skipping) {
      for (const e of events) {
        if (skipping) break;
        watchText = e.text || '';
        render();
        if (animated.has(e.t)) {
          try { await map.play(e); } catch {}
        }
        if (enemyTurn) await wait(animated.has(e.t) ? 320 : 850);
      }
    }
  } finally {
    busy = false;
    skipping = false;
    enemyTurn = false;
    map.sync(S);
    if (dozerTurn || ['claim', 'move', 'hold'].includes(action.t)) wholeMap();
    if (fight) {
      result = fight;
      fx(fight.won ? 'win' : 'lose');
    } else if (S.phase === 'won' || S.phase === 'lost') {
      fx(S.phase === 'won' ? 'win' : 'lose');
    } else if (dozerTurn) {
      reopen = false;
      if (S.phase !== 'defend' && recap.length) page = 'history';
    } else if (action.t === 'build') {
      announce(events.find(e => e.t === 'build')?.text || 'Upgrade complete.');
    }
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
  if (d.t === 'end') return endTurn();
}
function endTurn() {
  const idle = ours().filter(available);
  if (idle.length && !armed) {
    armed = true;
    select(idle[0].id);
    announce(idle.length === 1 ? '1 crew hasn’t moved.' : `${idle.length} crews haven’t moved.`);
    // Keep the second tap in the same place while highlighting the crew.
    page = 'endWarning';
    return;
  }
  return act({ t: 'end', live: prefs.defend });
}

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
  if (action !== 'end' && action !== 'advice') armed = false;
  if (action !== 'sound') fx('tap');
  announce('');
  lastFocus = b;
  switch (action) {
    case 'level': level = value; break;
    case 'continue': return begin(true);
    case 'start':
      if (saved) page = 'confirm';
      else return begin(false);
      break;
    case 'again':
      started = false;
      saved = null;
      clearSelection();
      page = '';
      break;
    case 'keep': return act({ t: 'keepPlaying' });
    case 'menu': page = 'menu'; break;
    case 'restart': page = 'confirm'; break;
    case 'cancel': page = started ? 'menu' : ''; break;
    case 'reset': return begin(false);
    case 'sound':
      prefs.sound = !prefs.sound;
      preferences();
      $('m-snd').setAttribute('aria-checked', String(prefs.sound));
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
      if (!raw || !loadSave(KEY, raw)) {
        say('That save code did not work. Copy the whole code and try again. Your game is unchanged.');
        return;
      }
      try {
        const old = localStorage.getItem(KEY);
        if (old && loadSave(KEY)) localStorage.setItem(BACK, old);
        localStorage.setItem(KEY, JSON.stringify(raw));
      } catch {
        storageOK = false;
        say('This browser could not store the save. Your game is unchanged.');
        return;
      }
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
      save();
      break;
    case 'skipTips': finishTips(); break;
    case 'advice': doAdvice(); break;
    case 'overview': wholeMap(); break;
    case 'landmark': clearSelection(); look(MARK); break;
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

window.pcwCampaign = { onBlock: i => { onBlock(i); render(); },
  get S() { return S; },
  act,
  get busy() { return busy; }
};

// The warning uses the main controls, with the selected crew lit on the map.
const originalSheet = sheet;
sheet = function () {
  if (page === 'endWarning') return dock();
  return originalSheet();
};

function mapReady() {
  if (mapStarted) return;
  mapStarted = true;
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

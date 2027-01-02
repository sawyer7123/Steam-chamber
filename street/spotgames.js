// Six quick games, one at every kind of place (places.js). Each takes about ten seconds, one thumb, and works with no signal. All of them are OURS.
// play(kind, o) opens one and gives back how well you did: 1 fine, 2 great, 3 perfect, 0 a mess. null = you walked out, and nothing is used up.
import * as SND from './sound.js';
import { ICON, KIND } from './places-art.js';
const S = (d, v = '0 0 60 60') => `<svg viewBox="${v}"><g stroke="#17110b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">${d}</g></svg>`,
  any = (a, b) => a + Math.random() * (b - a),
  pick = (L) => L[Math.floor(Math.random() * L.length)],
  buzz = (ms) => {
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* not on this phone */
    }
  };
const THING = {
  // what you have to remember at the counter
  burger: ICON.food,
  fries: S('<path d="M16 26L12 6h7l2 18M24 24V4h7v20M35 24l3-19 7 2-5 19" fill="#ffd35a"/><path d="M10 24q20 8 40 0l-5 30H15z" fill="#e5483a"/>'),
  coffee: S('<path d="M14 16h32l-4 38H18z" fill="#fff"/><path d="M16 27h28l-2 14H18z" fill="#b5683a"/><path d="M11 8h38v9H11z" fill="#5a3a26"/>'),
  donut: S('<circle cx="30" cy="30" r="23" fill="#d9954a"/><path d="M30 9q21 0 21 20-5 5-9 0-5 7-12 1-6 6-11-1-5 5-10 0 0-20 21-20z" fill="#ff8fb8"/><circle cx="30" cy="31" r="7" fill="#3a2c22"/>'),
  pizza: S('<path d="M7 12q23-10 46 0L30 55z" fill="#ffd35a"/><path d="M7 12q23-10 46 0l-3 6q-20-8-40 0z" fill="#c9803a"/><circle cx="24" cy="25" r="4" fill="#e5483a"/><circle cx="36" cy="27" r="4" fill="#e5483a"/><circle cx="30" cy="39" r="4" fill="#e5483a"/>'),
  pop: S('<path d="M15 18h30l-4 37H19z" fill="#4b9be0"/><path d="M12 12h36v7H12z" fill="#fff"/><path d="M32 12l4-10 7 1" stroke-width="4"/><path d="M18 31h24l-1 11H19z" fill="#fff"/>'),
};
const GUY = (bad) =>
    bad
      ? S('<path d="M12 60V50q0-9 18-9t18 9v10z" fill="#3a3f46"/><circle cx="30" cy="25" r="17" fill="#e8b48c"/><path d="M12 23q0-19 18-19t18 19q-18-6-36 0z" fill="#22262b"/><path d="M12 24h36v9q-5 5-11 1-3-4-7-4t-7 4q-6 4-11-1z" fill="#17110b"/><circle cx="22" cy="28" r="2.500" fill="#fff" stroke="none"/><circle cx="38" cy="28" r="2.500" fill="#fff" stroke="none"/>')
      : S('<path d="M12 60V50q0-9 18-9t18 9v10z" fill="#4fa35a"/><circle cx="30" cy="25" r="17" fill="#f0c6a0"/><path d="M11 21q2-18 19-18t19 18h9v4H11z" fill="#e5483a"/><path d="M23 33q7 6 14 0"/><path d="M23 27v1M37 27v1" stroke-width="4"/>'),
  SAY = ['What a mess', 'Not bad', 'Great', 'Perfect'],
  BOX = {
    // what you pile up, and what it looks like
    auto: ['tires', 'zti'],
    build: ['lumber', 'zlu'],
    food: ['pizza boxes', 'zpz'],
    liquor: ['cases', 'zca'],
    gas: ['crates', 'zcr'],
    store: ['crates', 'zcr'],
    big: ['boxes', 'zbo'],
  };
const el = document.createElement('section');
el.id = 'spg';
el.hidden = true;
document.body.append(el);
let over = null, // ends the one that is on
  raf = 0,
  lastGame = '';
export const isOn = () => !el.hidden;
export const quit = () => over && over(null);
const run = (f) => {
  // f(seconds since the last picture, seconds since the start) until it says stop
  let a = 0,
    t0 = 0;
  const go = (now) => {
    t0 ||= now;
    const dt = Math.min(0.05, a ? (now - a) / 1000 : 0);
    a = now;
    if (f(dt, (now - t0) / 1000) !== false) raf = requestAnimationFrame(go);
  };
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(go);
};
export function play(kind, o = {}) {
  return new Promise((done) => {
    const L = KIND[kind].g,
      g = o.game || L.find((k) => k !== lastGame) || L[0];
    lastGame = g;
    el.innerHTML = `<div class="sg sg-${g}" style="--c:${KIND[kind].c}"><header><span class=sgi>${ICON[kind]}</span><h2 class=t>${o.title || KIND[kind].n}</h2><button class=x aria-label="Leave">X</button></header><p class=sgt></p><div class=sgm></div><div class=sgf></div></div>`;
    el.hidden = false;
    const q = (s) => el.querySelector(s),
      end = (m, note) => {
        // how it went, for a moment, and then on
        cancelAnimationFrame(raf);
        raf = 0;
        el.onpointerdown = el.onpointerup = el.onpointercancel = null;
        if (m === null) return shut(null);
        SND.ui(m ? 'star' : 'no', m || 1);
        buzz(m > 2 ? [30, 40, 60] : 30);
        q('.sgf').innerHTML = `<div class="sgr t r${m}"><b>${SAY[m]}</b><i>${[1, 2, 3].map((n) => `<u class="${n <= m ? 'on' : ''}">★</u>`).join('')}</i>${note ? `<small>${note}</small>` : ''}</div>`;
        const bye = (over = () => shut(m));
        setTimeout(() => over === bye && bye(), 1150);
      },
      shut = (m) => {
        over = null;
        cancelAnimationFrame(raf);
        el.hidden = true;
        el.innerHTML = '';
        done(m);
      };
    over = () => shut(null);
    q('.x').onclick = () => over && over(null);
    GAME[g]({ q, end, kind, say: (t) => (q('.sgt').innerHTML = t), m: q('.sgm'), f: q('.sgf'), o });
  });
}
addEventListener(
  'keydown',
  (e) => {
    if (el.hidden) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') quit();
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && el.onpointerdown) (e.preventDefault(), el.onpointerdown({ target: el, preventDefault() {} }));
  },
  true,
);
addEventListener('keyup', (e) => !el.hidden && (e.key === ' ' || e.key === 'Enter') && el.onpointerup && el.onpointerup({ target: el }), true);
const press = (f) => {
  // a tap anywhere on the game, but not on the red X
  el.onpointerdown = (e) => {
    if (e.target.closest && e.target.closest('.x')) return;
    e.preventDefault();
    f(e);
  };
};

const GAME = {
  // ---------- the gas pump: let go at exactly the right amount. Everybody has tried this for real ----------
  pump({ say, m, f, q, end, kind }) {
    const goal = pick([20, 30, 40, 50]),
      air = kind === 'auto';
    say(air ? `Fill the tire to exactly <b>${goal}.00</b> psi.` : `Stop the pump at exactly <b>$${goal}.00</b>.`);
    m.innerHTML = `<div class=pmp><small>${air ? 'Pressure' : 'This sale'}</small><b class=pm1>0.00</b><small>${air ? 'psi' : 'Litres'}</small><b class=pm2>0.000</b><i class=pmb><u></u></i></div>`;
    f.innerHTML = '<button class="go red big sgh">Hold to fill</button>';
    let v = 0,
      on = 0,
      held = 0;
    const a = q('.pm1'),
      b = q('.pm2'),
      bar = q('.pmb u');
    press(() => {
      on = 1;
      q('.sgh')?.classList.add('dn');
      SND.ui('tap');
    });
    el.onpointerup = el.onpointercancel = () => {
      if (!on) return;
      on = 0;
      q('.sgh')?.classList.remove('dn');
      const d = Math.abs(v - goal);
      end(d < 0.12 ? 3 : d < 0.7 ? 2 : d < 3 ? 1 : 0, d < 0.005 ? 'On the nose.' : `${air ? '' : '$'}${d.toFixed(2)} ${v > goal ? 'too much' : 'short'}`);
    };
    run((dt) => {
      if (on) {
        held += dt;
        const left = goal - v; // it runs fast and slows down near the end, like a real pump, so the last cents are yours
        v += dt * (left > 9 ? Math.min(goal * 0.62, 4 + held * 22) : left > 2.5 ? 5.5 : 2.4);
        a.textContent = v.toFixed(2);
        b.textContent = (air ? v * 0.07 : v / 1.379).toFixed(3);
        bar.style.width = `${Math.min(100, (100 * v) / goal)}%`;
        a.classList.toggle('near', Math.abs(left) < 2.5);
        if (v > goal + 9) el.onpointerup();
      }
    });
  },
  // ---------- pile them up: what hangs over falls off ----------
  stack({ say, m, end, kind }) {
    const [what, cls] = BOX[kind] || BOX.big,
      N = 7;
    say(`Pile up the ${what}. Tap to drop.`);
    m.innerHTML = '<div class=stk></div>';
    const box = m.firstChild,
      W = box.clientWidth,
      H = 31,
      add = (x, w, n) => {
        const e = document.createElement('div');
        e.className = `skb ${cls}`;
        e.style.cssText = `left:${x}px;width:${w}px;bottom:${10 + n * H}px`;
        box.append(e);
        return e;
      };
    let w = Math.min(190, W * 0.56),
      x0 = (W - w) / 2,
      n = 1,
      on = 0, // how many landed dead on
      x = 0,
      dir = 1,
      e = null;
    add(x0, w, 0);
    const next = () => {
      dir = n % 2 ? 1 : -1;
      x = dir > 0 ? -w * 0.3 : W - w * 0.7;
      e = add(x, w, n);
    };
    next();
    press(() => {
      if (!e) return;
      const a = Math.max(x, x0),
        b = Math.min(x + w, x0 + w),
        off = Math.abs(x - x0);
      if (b - a < 6) {
        e.classList.add('off');
        e = null;
        buzz(60);
        return void setTimeout(() => end(n > 5 ? 2 : n > 3 ? 1 : 0, `${n - 1} of ${N - 1}`), 420);
      }
      if (off < 5) {
        x = x0; // close enough: it snaps into place
        on++;
        e.classList.add('sn');
        SND.ui('star', Math.min(3, on));
      } else {
        const cut = add(x < x0 ? x : b, off, n);
        cut.classList.add('off');
        x0 = a;
        w = b - a;
        SND.ui('tap');
      }
      e.style.left = `${x0}px`;
      e.style.width = `${w}px`;
      if (++n >= N) {
        e = null;
        return void setTimeout(() => end(on > 3 || w > 120 ? 3 : 2, on > 5 ? 'Every one dead straight.' : ''), 300);
      }
      next();
    });
    run((dt) => {
      if (!e) return;
      x += dir * dt * (W * 0.62 + n * W * 0.085);
      if (x > W - w * 0.7) dir = -1;
      if (x < -w * 0.3) dir = 1;
      e.style.left = `${x}px`;
    });
  },
  // ---------- the order: what did they say again ----------
  order({ say, m, f, q, end, kind }) {
    const A = Object.keys(THING),
      N = 5,
      L = [];
    while (L.length < N) {
      const k = pick(A);
      if (k !== L[L.length - 1]) L.push(k);
    }
    say(kind === 'hotel' ? 'Room service. Remember the order.' : 'Remember the order.');
    m.innerHTML = `<div class=ord><div class=orb></div><div class=orl>${L.map(() => '<i></i>').join('')}</div></div>`;
    const b = q('.orb'),
      D = [...m.querySelectorAll('.orl i')];
    let i = 0,
      bad = 0;
    const ask = () => {
      if (el.hidden || !m.isConnected) return;
      say('Now give it back to them, in the same order.');
      b.innerHTML = '<b class=t>?</b>';
      f.innerHTML = `<div class=ork>${A.map((k) => `<button data-t=${k} aria-label="${k}">${THING[k]}</button>`).join('')}</div>`;
      i = 0;
      press((e) => {
        const t = e.target.closest && e.target.closest('[data-t]');
        if (!t) return;
        const ok = t.dataset.t === L[i];
        D[i].innerHTML = THING[L[i]];
        D[i].className = ok ? 'ok' : 'no';
        t.classList.add(ok ? 'y' : 'n');
        setTimeout(() => t.classList.remove('y', 'n'), 180);
        SND.ui(ok ? 'tap' : 'no');
        if (!ok) (bad++, buzz(50));
        if (++i >= N) {
          el.onpointerdown = null;
          setTimeout(() => end(Math.max(0, 3 - bad), bad ? `${N - bad} of ${N} right` : 'Every last thing.'), 320);
        }
      });
    };
    const show = () => {
      if (el.hidden || !m.isConnected) return;
      if (i >= N) return ask();
      b.innerHTML = THING[L[i]];
      b.classList.remove('pop');
      void b.offsetWidth;
      b.classList.add('pop');
      D[i++].className = 'seen';
      SND.ui('tap');
      setTimeout(show, 720);
    };
    setTimeout(show, 550);
  },
  // ---------- the lock: three pins, each one faster than the last ----------
  lock({ say, m, q, end, kind }) {
    const R = 86,
      N = 3,
      at = (a, r) => `${(100 + Math.sin(a) * r).toFixed(1)} ${(100 - Math.cos(a) * r).toFixed(1)}`;
    say(kind === 'btc' ? 'Crack the machine. Tap when the needle is on green.' : 'Open the lock. Tap when the needle is on green.');
    m.innerHTML = `<div class=lck><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#2b3036" stroke="#17110b" stroke-width="6"/><circle cx="100" cy="100" r="${R}" fill="none" stroke="#4a525b" stroke-width="16"/>${Array.from({ length: 40 }, (_, i) => `<path d="M${at((i * Math.PI) / 20, 70)}L${at((i * Math.PI) / 20, i % 5 ? 65 : 60)}" stroke="#8b949d" stroke-width="2"/>`).join('')}<path class=zn fill="none" stroke="#58d05a" stroke-width="16"/><path class=ctr fill="none" stroke="#d8ffd0" stroke-width="16"/><g class=nd><path d="M100 100V12" stroke="#17110b" stroke-width="10" stroke-linecap="round"/><path d="M100 100V14" stroke="#ffb21a" stroke-width="5" stroke-linecap="round"/></g><circle cx="100" cy="100" r="25" fill="#f7931a" stroke="#17110b" stroke-width="5"/></svg><div class=pns>${'<i></i>'.repeat(N)}</div></div>`;
    const zn = q('.zn'),
      mid = q('.ctr'),
      nd = q('.nd'),
      P = [...m.querySelectorAll('.pns i')];
    let n = 0,
      bad = 0,
      tip = 0, // dead centre
      a = 0,
      z = 0,
      half = 0,
      dir = 1,
      rest = 0;
    const set = () => {
      half = [0.42, 0.34, 0.27][n];
      z = a + dir * any(1.7, 4.2);
      const arc = (e, h) => e.setAttribute('d', `M${at(z - h, R)}A${R} ${R} 0 0 1 ${at(z + h, R)}`);
      arc(zn, half);
      arc(mid, half * 0.3);
    };
    set();
    press(() => {
      if (rest > 0) return;
      const d = Math.abs(Math.atan2(Math.sin(a - z), Math.cos(a - z)));
      if (d <= half + 0.03) {
        if (d <= half * 0.34) tip++;
        P[n].className = 'ok';
        SND.ui('star', n + 1);
        buzz(20);
        if (++n >= N) return end(Math.max(1, 3 - bad), bad ? `${bad} slip${bad > 1 ? 's' : ''}` : tip > 2 ? 'Dead centre, every time.' : 'Not a sound.');
        dir = -dir;
        set();
      } else {
        bad++;
        SND.ui('no');
        buzz(70);
        m.firstChild.classList.add('shk');
        setTimeout(() => m.firstChild && m.firstChild.classList.remove('shk'), 250);
        rest = 0.3;
        if (bad > 2) return end(0, 'The alarm went off.');
      }
    });
    run((dt) => {
      if (rest > 0) return void (rest -= dt);
      a += dir * dt * [2.5, 3.3, 4.1][n];
      nd.setAttribute('transform', `rotate(${((a * 180) / Math.PI).toFixed(1)} 100 100)`);
    });
  },
  // ---------- the window: shoot the robbers, leave the neighbours alone ----------
  range({ say, m, q, end, kind }) {
    const T = 9;
    say(kind === 'bank' ? 'A robbery! Tap the masks, not the customers.' : 'Troublemakers in the store! Tap the masks, not the customers.');
    m.innerHTML = `<div class=rng><div class=rgb><u></u></div><div class=rgw>${'<div class=wn></div>'.repeat(9)}</div><b class="rgn t">0</b></div>`;
    const W = [...m.querySelectorAll('.wn')],
      bar = q('.rgb u'),
      num = q('.rgn'),
      up = new Map();
    let hit = 0,
      oops = 0,
      came = 0,
      next = 0.25;
    press((e) => {
      const w = e.target.closest && e.target.closest('.wn'),
        v = w && up.get(w);
      if (!v || v.dead) return;
      v.dead = 1;
      v.to = Math.min(v.to, v.now + 0.22);
      w.classList.add(v.bad ? 'got' : 'sry');
      if (v.bad) (hit++, SND.ui('tap'), buzz(15));
      else (oops++, SND.ui('no'), buzz(80));
      num.textContent = hit;
    });
    run((dt, t) => {
      bar.style.width = `${Math.max(0, 100 - (100 * t) / T)}%`;
      for (const [w, v] of up) {
        v.now = t;
        if (t > v.to) {
          up.delete(w);
          w.className = 'wn';
          w.innerHTML = '';
        }
      }
      if (t > T) {
        const s = hit - oops * 2;
        end(s >= came * 0.82 ? 3 : s >= came * 0.6 ? 2 : s >= came * 0.3 ? 1 : 0, `${hit} of ${came}${oops ? `, and ${oops} customer${oops > 1 ? 's' : ''}` : ''}`);
        return false;
      }
      if (t > next && t < T - 0.9) {
        next = t + Math.max(0.36, 0.72 - t * 0.045);
        const F = W.filter((w) => !up.has(w));
        if (F.length) {
          const w = pick(F),
            bad = Math.random() < 0.72;
          came += bad ? 1 : 0;
          up.set(w, { bad, to: t + Math.max(0.85, 1.35 - t * 0.05), now: t });
          w.innerHTML = GUY(bad);
          w.className = 'wn on';
        }
      }
    });
  },
  // ---------- darts: three throws, a hand that is not quite steady ----------
  darts({ say, m, q, end }) {
    say('Three darts. Tap to throw.');
    const ring = (r, c) => `<circle cx="100" cy="100" r="${r}" fill="${c}"/>`,
      cut = Array.from({ length: 20 }, (_, i) => {
        const a = ((i - 0.5) * Math.PI) / 10,
          b = ((i + 0.5) * Math.PI) / 10,
          p = (v, r) => `${(100 + Math.sin(v) * r).toFixed(1)} ${(100 - Math.cos(v) * r).toFixed(1)}`;
        return `<path d="M100 100L${p(a, 84)}A84 84 0 0 1 ${p(b, 84)}z" fill="${i % 2 ? '#f3e6c4' : '#26292d'}"/><path d="M${p(a, 84)}A84 84 0 0 1 ${p(b, 84)}L${p(b, 77)}A77 77 0 0 0 ${p(a, 77)}zM${p(a, 53)}A53 53 0 0 1 ${p(b, 53)}L${p(b, 46)}A46 46 0 0 0 ${p(a, 46)}z" fill="${i % 2 ? '#3f9a4a' : '#d8402f'}"/>`;
      }).join('');
    m.innerHTML = `<div class=drt><svg viewBox="0 0 200 200">${ring(98, '#17110b')}${cut}${ring(15, '#3f9a4a')}${ring(7, '#d8402f')}<g class=ds></g><g class=ch stroke="#17110b" stroke-width="7" fill="none"><circle r="13"/><path d="M-20 0h12M8 0h12M0-20v12M0 8v12"/><g stroke="#ffd23f" stroke-width="3"><circle r="13"/><path d="M-20 0h12M8 0h12M0-20v12M0 8v12"/></g></g></svg><div class=pns>${'<i></i>'.repeat(3)}</div></div>`;
    const ch = q('.ch'),
      ds = q('.ds'),
      P = [...m.querySelectorAll('.pns i')],
      a = any(0, 6),
      b = any(0, 6);
    let n = 0,
      sum = 0,
      x = 100,
      y = 100,
      rest = 0;
    press(() => {
      if (rest > 0 || n > 2) return;
      const d = Math.hypot(x - 100, y - 100),
        v = d < 8 ? 50 : d < 16 ? 25 : d < 46 ? 15 : d < 54 ? 20 : d < 77 ? 8 : d < 85 ? 12 : 0;
      sum += v;
      ds.insertAdjacentHTML('beforeend', `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M0 0L9-13" stroke="#17110b" stroke-width="5" stroke-linecap="round"/><path d="M9-13l9-3-3 9z" fill="#ffb21a" stroke="#17110b" stroke-width="2"/></g>`);
      P[n].className = v > 19 ? 'ok' : v ? 'so' : 'no';
      P[n].textContent = v;
      SND.ui(v > 24 ? 'star' : v ? 'tap' : 'no', 2);
      buzz(v > 24 ? 40 : 15);
      rest = 0.35;
      if (++n > 2) setTimeout(() => end(sum >= 85 ? 3 : sum >= 50 ? 2 : sum >= 25 ? 1 : 0, `${sum} points`), 420);
    });
    run((dt, t) => {
      if (rest > 0) return void (rest -= dt);
      const k = 1 + n * 0.22;
      x = 100 + Math.sin(t * 2.3 * k + a) * 52 + Math.sin(t * 5.1 + b) * 12;
      y = 100 + Math.sin(t * 3.1 * k + b) * 50 + Math.cos(t * 4.3 + a) * 12;
      ch.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
  },
};
export const games = Object.keys(GAME);

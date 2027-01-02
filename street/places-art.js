// How the real places look: one small picture for every kind, and the sheet of pins the map draws from (places.js).
const S = (d) => `<svg viewBox="0 0 60 60"><g stroke="#17110b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">${d}</g></svg>`;
// n = what one is called, m = more than one, c = its colour, g = the games you play there, a few, so it is never the same twice running (arcade-games.js)
// cash, oil: what it pays, next to the others. b = what a visit does for your next fight
export const KIND = {
  btc: { n: 'Bitcoin ATM', m: 'Bitcoin ATMs', c: '#f7931a', g: ['chart', 'lock'], cash: 2, oil: 0, b: '' },
  big: { n: 'Big store', m: 'Big stores', c: '#e0574a', g: ['range', 'sort', 'crane'], cash: 1, oil: 0.6, b: '' },
  gas: { n: 'Gas station', m: 'Gas stations', c: '#3f9ad6', g: ['pump', 'drive', 'pipes'], cash: 0, oil: 1, b: 'gas' },
  bank: { n: 'Bank', m: 'Banks', c: '#4fa35a', g: ['sneak', 'lock', 'range'], cash: 1.1, oil: 0, b: '' },
  sport: { n: 'Sports and outdoors', m: 'Sports stores', c: '#b5683a', g: ['shoot', 'skeet'], cash: 0.4, oil: 0, b: 'sport' },
  build: { n: 'Building supplies', m: 'Building supply stores', c: '#d99a2b', g: ['crane', 'pipes'], cash: 0.4, oil: 0, b: 'build' },
  bar: { n: 'Bar', m: 'Bars', c: '#c98a2e', g: ['curl', 'darts', 'shoot'], cash: 0.6, oil: 0, b: 'bar' },
  hotel: { n: 'Hotel', m: 'Hotels', c: '#7c6bd0', g: ['tray', 'burger', 'curl'], cash: 0.6, oil: 0, b: 'hotel' },
  auto: { n: 'Auto shop', m: 'Auto shops', c: '#5f7f95', g: ['drive', 'pump', 'crane'], cash: 0.3, oil: 0.3, b: 'auto' },
  drug: { n: 'Pharmacy', m: 'Pharmacies', c: '#35a99a', g: ['sort', 'lock'], cash: 0.5, oil: 0, b: 'drug' },
  liquor: { n: 'Liquor and smokes', m: 'Liquor stores', c: '#9a4d86', g: ['curl', 'sort', 'drive'], cash: 0.6, oil: 0, b: 'liquor' },
  tech: { n: 'Electronics', m: 'Electronics stores', c: '#4b78d0', g: ['pipes', 'lock', 'chart'], cash: 0.4, oil: 0, b: 'tech' },
  store: { n: 'Food store', m: 'Food stores', c: '#6aa83a', g: ['sort', 'crane', 'range'], cash: 0.5, oil: 0, b: 'store' },
  food: { n: 'Restaurant', m: 'Restaurants', c: '#e07b39', g: ['burger', 'tray', 'sort'], cash: 0.4, oil: 0, b: 'food' },
};
export const PLAY = {
  // what the quick games are called
  shoot: 'Shootout',
  skeet: 'Clay pigeons',
  drive: 'Getaway',
  curl: 'Bar shuffleboard',
  burger: 'Stack the order',
  sort: 'Sort it out',
  pipes: 'Hook it up',
  chart: 'Ride the chart',
  tray: 'Room service',
  crane: 'High stack',
  sneak: 'Past the guard',
  lock: 'Pop the lock',
  range: 'Robbery!',
  darts: 'Darts',
  pump: 'On the dot',
};
export const ORDER = Object.keys(KIND); // best first
export const ICON = {
  btc: S('<circle cx="30" cy="30" r="23" fill="#f7931a"/><circle cx="30" cy="30" r="17" stroke="#ffd08a" stroke-width="2.5"/><path d="M24 19h9q6 0 6 5.500t-6 5.500h-9zM24 30h10q6.500 0 6.500 5.700T34 41.500H24zM24 19v22.500M28 15v4M33 15v4M28 41.500v4M33 41.500v4" stroke="#fff" stroke-width="3.600"/>'),
  big: S('<path d="M12 21h36l4 31H8z" fill="#ef6a5a"/><path d="M12 21h36l1 8H11z" fill="#ffd35a"/><path d="M21 26v-8a9 9 0 0 1 18 0v8" stroke-width="4"/>'),
  gas: S('<path d="M12 52V12q0-4 4-4h16q4 0 4 4v40z" fill="#e5483a"/><path d="M17 14h14v11H17z" fill="#dff1ff"/><path d="M8 52h32" stroke-width="4"/><path d="M36 30h5q3 0 3 3v9q0 4 3.500 4t3.500-4V24l-8-8" stroke-width="4"/>'),
  bank: S('<path d="M30 7l24 14v5H6v-5z" fill="#ffe08a"/><path d="M12 26h7v19h-7zM26.500 26h7v19h-7zM41 26h7v19h-7z" fill="#fff"/><path d="M6 45h48v8H6z" fill="#d9c48a"/>'),
  sport: S('<circle cx="30" cy="30" r="23" fill="#fff"/><circle cx="30" cy="30" r="15" fill="#ef5a46"/><circle cx="30" cy="30" r="6.500" fill="#fff"/><path d="M30 2v12M30 46v12M2 30h12M46 30h12" stroke-width="4"/>'),
  build: S('<path d="M26 24l7 7-19 21q-4 3-7 0t0-7z" fill="#c98b4b"/><path d="M22 14l10-7q7-3 13 3l8 9-7 7-5-4-6 7-13-12z" fill="#aeb8c2"/>'),
  bar: S('<path d="M12 20h28v32H12z" fill="#ffb52e"/><path d="M40 26h6q6 0 6 6v6q0 6-6 6h-6" stroke-width="4.500"/><path d="M9 20q-1-8 7-8 3-6 10-4 6-4 11 2 8 0 6 10-4 4-8 1-4 5-8 0-4 4-8 0-5 4-10-1z" fill="#fff"/><path d="M20 30v14M30 30v14" stroke-width="2.500"/>'),
  hotel: S('<path d="M6 12v38M54 50V34q0-6-6-6H26v14" stroke-width="5"/><path d="M26 28h22q6 0 6 6v8H26z" fill="#8f7fe8"/><path d="M6 42h48" stroke-width="5"/><circle cx="16" cy="31" r="6.500" fill="#fff"/>'),
  auto: S('<circle cx="30" cy="30" r="24" fill="#33383e"/><circle cx="30" cy="30" r="13" fill="#d5dce3"/><circle cx="30" cy="30" r="4" fill="#33383e"/><path d="M30 17v8M30 35v8M17 30h8M35 30h8" stroke-width="3"/>'),
  drug: S('<path d="M22 8h16v14h14v16H38v14H22V38H8V22h14z" fill="#3fc7ae"/>'),
  liquor: S('<path d="M25 5h10v14q7 4 7 12v21q0 3-3 3H21q-3 0-3-3V31q0-8 7-12z" fill="#5f9a5a"/><path d="M18 33h24v12H18z" fill="#fff3cf"/><path d="M25 11h10" stroke-width="3"/>'),
  tech: S('<path d="M17 5h26q4 0 4 4v42q0 4-4 4H17q-4 0-4-4V9q0-4 4-4z" fill="#2c3440"/><path d="M18 12h24v31H18z" fill="#7fd0ff"/><path d="M33 16l-9 12h7l-3 10 10-13h-7z" fill="#ffe08a" stroke-width="2"/>'),
  store: S('<path d="M6 25h48l-6 27H12z" fill="#7cc04a"/><path d="M15 25L24 8M45 25L36 8" stroke-width="4.500"/><path d="M22 33v12M30 33v12M38 33v12" stroke-width="3"/>'),
  food: S('<path d="M8 26q0-17 22-17t22 17z" fill="#f2a33c"/><path d="M6 31q4-4 8 0t8 0 8 0 8 0 8 0 8 0v5H6z" fill="#7cc04a"/><path d="M8 37h44v5H8z" fill="#8a4a2a"/><path d="M9 43h42v4q0 5-5 5H14q-5 0-5-5z" fill="#f2a33c"/><path d="M21 17h1M31 14h1M40 19h1" stroke="#fff3cf"/>'),
};
export const PIN = S('<path d="M30 4q19 0 19 19 0 12-19 33Q11 35 11 23 11 4 30 4z" fill="#ffb21a"/><circle cx="30" cy="23" r="8" fill="#fff"/>'),
  EYE = S('<path d="M4 30q26-34 52 0-26 34-52 0z" fill="#fff"/><circle cx="30" cy="30" r="10" fill="#3f9ad6"/><circle cx="30" cy="30" r="4" fill="#17110b"/>'),
  AURORA = S('<path d="M4 46q10-22 20-16t16-6 16-8v22q-10 2-18 8t-18 2-16 6z" fill="#3fd88f" stroke="none"/><path d="M4 34q10-22 20-16t16-6 16-6v18q-8 0-16 7t-18 3-18 8z" fill="#8df2b4" opacity=".85" stroke="none"/><circle cx="12" cy="10" r="1.500" fill="#fff" stroke="none"/><circle cx="34" cy="6" r="1.500" fill="#fff" stroke="none"/><circle cx="50" cy="52" r="1.500" fill="#fff" stroke="none"/>');

// ---------- the sheet of pins: a column for every kind, a row for every state ----------
export const STATE = ['free', 'gang', 'mine', 'shut', 'hit', 'full']; // nobody's, a gang's, yours, closed for now, in trouble, yours with something to collect
const CELL = 128,
  FACE = { free: '#fff6df', gang: '#9aa3ab', mine: '#ffc53d', shut: '#cfc8b8', hit: '#ff5a46', full: '#ffc53d' },
  load = (svg) =>
    new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" '))}`;
    });
export async function sheet() {
  const c = document.createElement('canvas'),
    n = ORDER.length;
  c.width = n * CELL;
  c.height = STATE.length * CELL;
  const g = c.getContext('2d'),
    P = await Promise.all(ORDER.map((k) => load(ICON[k]))),
    box = (x, y, w, r) => (g.beginPath(), g.roundRect(x, y, w, w, r));
  STATE.forEach((st, j) =>
    ORDER.forEach((k, i) => {
      const x = i * CELL,
        y = j * CELL;
      g.save();
      g.translate(x, y);
      g.globalAlpha = st === 'shut' ? 0.82 : 1;
      g.fillStyle = '#17110b';
      g.beginPath(); // the point that says where it is
      g.moveTo(44, 96);
      g.lineTo(64, 126);
      g.lineTo(84, 96);
      g.fill();
      box(12, 2, 104, 30);
      g.fill();
      box(18, 8, 92, 24);
      g.fillStyle = FACE[st];
      g.fill();
      box(26, 16, 76, 17);
      g.fillStyle = st === 'shut' ? '#5f676e' : KIND[k].c;
      g.fill();
      g.beginPath();
      g.moveTo(54, 99);
      g.lineTo(64, 116);
      g.lineTo(74, 99);
      g.fillStyle = FACE[st];
      g.fill();
      if (st === 'shut') g.filter = 'grayscale(.8)';
      if (P[i]) g.drawImage(P[i], 31, 21, 66, 66);
      g.filter = 'none';
      g.globalAlpha = 1;
      const dot = (col, t) => {
        g.beginPath();
        g.arc(101, 23, 21, 0, 7);
        g.fillStyle = '#17110b';
        g.fill();
        g.beginPath();
        g.arc(101, 23, 15, 0, 7);
        g.fillStyle = col;
        g.fill();
        g.fillStyle = '#fff';
        g.font = '900 25px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText(t, 101, 32);
      };
      if (st === 'hit') dot('#e3342b', '!');
      if (st === 'full') dot('#3f9a2f', '$');
      if (st === 'mine') dot('#3f9a2f', '✓');
      g.restore();
    }),
  );
  return c;
}

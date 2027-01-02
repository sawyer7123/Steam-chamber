// Which town you are in (towns.js). Every town is a folder of map files with the same names. Lloyd's lie next to the game itself.
import { read, same } from './buddy-code.js';
export const TOWNS = {
  lloyd: {
    name: 'Lloydminster',
    short: 'Lloyd',
    dir: '',
    team: 'E', // who the town cheers for: E Oilers, C Flames (hockey.js)
    save: 'pcw-street.v1',
    at: [53.28, -110], // for the weather and the sun
    geo: { lon: -110.0065, lat: 53.2788 }, // where the middle of the map lies on the Earth (sky.js). A city has it in city
    areas: { T9V: 'Lloydminster, Alberta side', S9V: 'Lloydminster, Saskatchewan side' },
    half: 6144, // the map runs this many metres from the middle, both ways
    cam: [-60, 380, 640], // where the map opens: x, y, how high
    over: [-1054, -600, 1900], // the view behind the postal code screen
    border: 56, // the border markers stand on this line, straight north and south
    plate: 'T9V 0A0',
    ask: '36 Street, or 5012 36 Street',
  },
  fortmac: {
    name: 'Fort McMurray',
    short: 'Fort Mac',
    dir: 'towns/fortmac/',
    team: 'E',
    save: 'pcw-fortmac.v1',
    at: [56.73, -111.38],
    geo: { lon: -111.407, lat: 56.7145 },
    areas: { T9H: 'Fort McMurray, downtown side', T9J: 'Fort McMurray, hilltop', T9K: 'Fort McMurray, Timberlea side' },
    half: 7168,
    box: [-7168, -11264, 21504, 9216], // the map: west, south, east, north. Out to the airport and Saprae Creek
    cam: [1750, 1050, 640],
    over: [-900, 2500, 2600],
    plate: 'T9H 0A0',
    ask: 'Signal Road, or 301 Signal Road',
    place: true, // its landmarks, house ages and shops are in place.json
    year: [[-17.4, 10], [-13.3, 12], [-6.3, 13], [3.4, 13], [9.9, 14], [15, 14], [17.1, 13], [15.4, 13], [9.5, 13], [2.3, 10], [-9, 9], [-15.1, 9]], // prettier-ignore
  },
  calgary: {
    name: 'Calgary',
    short: 'Calgary',
    dir: 'towns/calgary/',
    team: 'C',
    save: 'pcw-calgary.v1',
    at: [51.05, -114.07],
    areas: {
      T1Y: 'Calgary, Rundle and Monterey', T2A: 'Calgary, Forest Lawn and Marlborough', T2B: 'Calgary, Dover and Erin Woods', T2C: 'Calgary, Ogden and Riverbend', T2E: 'Calgary, Bridgeland and Renfrew', T2G: 'Calgary, Inglewood and the Stampede side', T2H: 'Calgary, Chinook and Fairview', T2J: 'Calgary, Lake Bonavista side', T2K: 'Calgary, Thorncliffe and Huntington', T2L: 'Calgary, Brentwood and Charleswood', T2M: 'Calgary, Mount Pleasant side', T2N: 'Calgary, Kensington and Hillhurst', T2P: 'Calgary, downtown', T2R: 'Calgary, Beltline', T2S: 'Calgary, Mission and Erlton', T2T: 'Calgary, Marda Loop and Altadore', T2V: 'Calgary, Haysboro and Kingsland', T2W: 'Calgary, Oakridge and Woodbine', T2X: 'Calgary, Sundance, Chaparral and Walden', T2Y: 'Calgary, Millrise and Evergreen', T2Z: 'Calgary, McKenzie Towne and New Brighton',
      T3A: 'Calgary, Dalhousie and Edgemont', T3B: 'Calgary, Bowness and Silver Springs', T3C: 'Calgary, Rosscarrock, Wildwood and Sunalta', T3E: 'Calgary, Killarney and Glenbrook', T3G: 'Calgary, Hawkwood, Royal Oak and Arbour Lake', T3H: 'Calgary, West Springs and Signal Hill', T3J: 'Calgary, Martindale and Falconridge', T3K: 'Calgary, Panorama Hills and Coventry Hills', T3L: 'Calgary, Tuscany and Scenic Acres', T3M: 'Calgary, Cranston, Auburn Bay and Seton', T3N: 'Calgary, Skyview and Cityscape', T3P: 'Calgary, Evanston side', T3R: 'Calgary, Sage Hill and Nolan Hill',
    }, // prettier-ignore
    half: 5120,
    edge: [-4300, -4300, 4300, 4300],
    cam: [0, 0, 640],
    over: [-300, 300, 2300],
    plate: 'T2P 0A0',
    ask: '17 Avenue SW, or 812 17 Avenue SW',
    credit: 'Contains information licensed under the Open Government Licence – City of Calgary.',
    place: true,
    year: [[-1.8, 8], [0.1, 9], [4.2, 9], [11, 10], [16.7, 9], [20.2, 9], [23.4, 10], [23, 11], [18, 11], [11.5, 10], [3.1, 8], [-1.5, 8]], // prettier-ignore
    // kept in squares of 2 km (city.js). gx, gy: the south-west corner in metres from lon, lat; at: the square you see before you pick a street; core: streets lined with old shops
    city: { gx: -16384, gy: -22528, nx: 17, ny: 20, at: [8, 10], lon: -114.07, lat: 51.045, kx: 69990.4, ky: 111260, core: [[480, 120, 420], [-1290, 760, 330], [2420, -640, 560], [-700, -820, 800], [330, -1330, 420], [-2300, -2420, 380], [1950, 860, 260], [-9100, 4650, 380]] },
  },
  edmonton: {
    name: 'Edmonton',
    short: 'Edmonton',
    dir: 'towns/edmonton/',
    team: 'E',
    save: 'pcw-edmonton.v1',
    at: [53.545, -113.49],
    areas: {
      T5A: 'Edmonton, Belvedere and Belmont', T5B: 'Edmonton, Alberta Avenue and Eastwood', T5C: 'Edmonton, Kilkenny and Balwin', T5E: 'Edmonton, Killarney, Evansdale and Griesbach', T5G: 'Edmonton, Westwood, Delton and Spruce Avenue', T5H: 'Edmonton, McCauley, Boyle Street and Riverdale', T5J: 'Edmonton, downtown', T5K: 'Edmonton, Oliver (Wîhkwêntôwin) and Rossdale', T5L: 'Edmonton, Calder, Athlone and Wellington', T5M: 'Edmonton, Westmount and Inglewood', T5N: 'Edmonton, Glenora, Grovenor and Crestwood', T5P: 'Edmonton, Glenwood and Jasper Place', T5R: 'Edmonton, Parkview, Laurier Heights and Meadowlark', T5S: 'Edmonton, the west industrial side', T5T: 'Edmonton, West Edmonton Mall side', T5V: 'Edmonton, Mistatim and Hawin Park', T5W: 'Edmonton, Beverly and Highlands', T5X: 'Edmonton, Castle Downs', T5Y: 'Edmonton, Fraser, Hollick-Kenyon and McConachie', T5Z: 'Edmonton, Lago Lindo and Mayliewan',
      T6A: 'Edmonton, Capilano, Gold Bar and Forest Heights', T6B: 'Edmonton, Ottewell and Kenilworth', T6C: 'Edmonton, Bonnie Doon and King Edward Park', T6E: 'Edmonton, Old Strathcona and Ritchie', T6G: 'Edmonton, Garneau and the university', T6H: 'Edmonton, Pleasantview and Allendale', T6J: 'Edmonton, Duggan, Greenfield and Twin Brooks', T6K: 'Edmonton, the north side of Mill Woods', T6L: 'Edmonton, Mill Woods', T6M: 'Edmonton, The Hamptons and Edgemont', T6N: 'Edmonton, South Edmonton Common side', T6P: 'Edmonton, Maple Ridge and Refinery Row', T6R: 'Edmonton, Terwillegar and Riverbend', T6S: 'Edmonton, Clover Bar', T6T: 'Edmonton, Silver Berry, Wild Rose and Laurel', T6V: 'Edmonton, Cumberland, Oxford and Carlton', T6W: 'Edmonton, Windermere and Rutherford', T6X: 'Edmonton, Summerside, Ellerslie and Walker',
      T4X: 'Beaumont', T7Y: 'Edmonton, the far west edge', T8A: 'Sherwood Park, the south side', T8B: 'Sherwood Park, the Estates', T8H: 'Sherwood Park, the north side', T8L: 'Fort Saskatchewan', T8N: 'St. Albert', T8T: 'St. Albert, Sturgeon Valley', T9G: 'Devon',
    }, // prettier-ignore
    half: 5120,
    edge: [-4300, -4300, 4300, 4300],
    cam: [0, 0, 640],
    over: [-300, 300, 2300],
    plate: 'T5J 0A0',
    ask: '124 Street NW, or 10803 124 Street NW',
    credit: 'Contains information licensed under the Open Government Licence – City of Edmonton. Tree heights: Meta and World Resources Institute, CC BY 4.0.',
    place: true,
    year: [[-5.5, 7], [-4, 8], [1, 9], [11.3, 11], [18.5, 11], [22.4, 10], [24.5, 10], [23.7, 10], [18.1, 11], [11.1, 10], [0.6, 8], [-4.8, 7]], // prettier-ignore
    city: { gx: -16384, gy: -20480, nx: 16, ny: 20, at: [7, 10], lon: -113.49, lat: 53.545, kx: 66288.8, ky: 111297, core: [[-650, -3000, 750], [-3090, 500, 700], [900, 2880, 700], [-640, -150, 380], [160, 600, 400], [-8950, 9850, 300], [3400, 1790, 260], [-6300, -380, 500]] },
  },
  // everywhere else in Alberta and Saskatchewan (country.js). What it is called and which part of it is on the map depend on where you live, see below
  country: {
    name: 'Farm country',
    short: 'the country',
    dir: 'towns/country/',
    team: 'E',
    save: 'pcw-country.v1',
    at: [53.35, -110.85],
    areas: {},
    half: 5120,
    edge: [-4300, -4300, 4300, 4300],
    cam: [0, 0, 640],
    over: [0, 0, 2300],
    plate: 'T0B 0A0',
    ask: 'Range Road 53, or 50 Avenue',
    credit: 'Map of the country: Overture Maps Foundation, OpenStreetMap contributors (ODbL), Microsoft, Esri, ESA WorldCover. Addresses: Statistics Canada, National Address Register.',
    city: null,
  },
};
// The country is measured in bands of one degree of latitude, each with a thousand squares of 2 km of its own on the way north, so that a metre is a metre and north is up everywhere
const KY = 111260,
  LOW = 16384, // every band starts this much early, so it joins up with the one below
  bandX = (b) => 111320 * Math.cos(((49.5 + b) * Math.PI) / 180),
  bandY = (b) => 49 + b - (LOW + b * 2048000) / KY;
export const toCountry = (lon, lat) => {
  const b = Math.floor(lat) - 49;
  return [(lon + 110) * bandX(b), (lat - bandY(b)) * KY];
};
export const fromCountry = (X, Y) => {
  const b = Math.floor(Y / 2048000);
  return [-110 + X / bandX(b), bandY(b) + Y / KY];
};
function settle([I, J], name) {
  // lays the map round one square of the country: seven squares more each way
  const T = TOWNS.country,
    b = Math.floor(J / 1000),
    [lon, lat] = fromCountry((I - 1087.5) * 2048, (J + 0.5) * 2048);
  T.city = { gx: -1088 * 2048, gy: 0, i0: I - 7, j0: J - 7, nx: 15, ny: 15, at: [I, J], lon: -110, lat: bandY(b), kx: bandX(b), ky: KY, mid: [lon, lat] };
  T.at = [lat, lon];
  T.team = lat < 52.1 && lon < -110 ? 'C' : 'E';
  if (name) T.name = T.short = name;
}
settle([1060, 4027]); // Vermilion, until we know better
// ---------- a buddy's link: you see their street instead of your own, for as long as you are there. Your own game is not touched (buddy.js) ----------
export const BOOK = 'pcw-buddies'; // on this phone: your first name, the streets you were sent, and who raided yours
export const book = () => {
  try {
    const q = JSON.parse(localStorage.getItem(BOOK));
    if (q && q.v === 1 && Array.isArray(q.L) && Array.isArray(q.R)) return q;
  } catch {
    /* private window, or nothing there yet */
  }
  return { v: 1, me: '', L: [], R: [], my: null };
};
const came = typeof location === 'undefined' ? null : read(location.hash);
export const VISIT = came && !came.bad ? came : null, // what the link brought
  BAD = came ? came.bad || '' : typeof location !== 'undefined' && location.hash.startsWith('#b=') ? 'cut' : ''; // why it can't be read
if (VISIT) {
  const q = book();
  VISIT.mine = same(q.my && q.my.base, VISIT.base) || (!!VISIT.res && !!q.me && q.me === VISIT.res.of && q.me !== VISIT.me); // it is your own street in there
}
const KEY = 'pcw-town';
let now = 'lloyd';
try {
  now = localStorage.getItem(KEY) || now;
} catch {
  /* private window: Lloyd */
}
try {
  // you were only looking round a town (maps.js) and came back another day: your base is what you want to see
  const was = localStorage.getItem('pcw-back');
  if (was && was !== now && sessionStorage.getItem('pcw-tour') !== now && !localStorage.getItem(TOWNS[now]?.save) && localStorage.getItem(TOWNS[was]?.save)) localStorage.setItem(KEY, (now = was));
} catch {
  /* private window */
}
if (VISIT) now = VISIT.base.town;
if (typeof localStorage !== 'undefined')
  try {
    // where in the country: a buddy's street, the place you just picked, or where you live
    const p = now === 'country' && JSON.parse(sessionStorage.getItem('pcw-spot') || 'null'),
      q = VISIT && now === 'country' ? VISIT.base : p && p.t === 'country' ? p : null,
      at = q ? [Math.floor(q.X / 2048) + 1088, Math.floor(q.Y / 2048)] : JSON.parse(localStorage.getItem('pcw-country.at'));
    if (Array.isArray(at) && at.length === 2 && at.every(Number.isInteger)) settle(at, q ? String(q.by || '').slice(0, 40) : (localStorage.getItem('pcw-country.nm') || '').replace(/[<>&"]/g, ''));
  } catch {
    /* private window */
  }
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.name) now = self.name; // one of the works' threads: the page says which town (works.js)
export const id = Object.keys(TOWNS).includes(now) ? now : 'lloyd',
  TOWN = TOWNS[id],
  file = (f) => TOWN.dir + f;
export const grab = (f) => (id === 'country' ? import('./country.js').then((m) => m.grab(f)) : fetch(file(f))); // any file of this town. The country puts its own together
export const SHOWN = Object.keys(TOWNS).filter((k) => {
  // the towns on the world map: the country is one of them once you live there
  if (k !== 'country' || id === k) return true;
  try {
    return !!localStorage.getItem(TOWNS[k].save);
  } catch {
    return false;
  }
});
export const lull = () =>
  new Promise((ok) => {
    // no signal: try again in a few seconds, or the moment it is back
    const go = () => (clearTimeout(t), removeEventListener('online', go), ok()),
      t = setTimeout(go, 6000);
    addEventListener('online', go);
  });
// a town's map files, read once each; a city puts them together from the squares around you (city.js)
const had = new Map();
export const data = (f) => {
  if (!had.has(f)) {
    had.set(f, TOWN.city ? import('./city.js').then((m) => m.data(f)) : fetch(file(`${f}.json`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${f} ${r.status}`)))));
    had.get(f).catch(() => had.delete(f)); // no signal: the next one who asks tries again
  }
  return had.get(f);
};
if (typeof document !== 'undefined') {
  const e = document.getElementById('l-msg');
  let to = '';
  try {
    to = (TOWN.city && JSON.parse(sessionStorage.getItem('pcw-spot') || '{}').st) || ''; // on the way to a street in another part of the city
  } catch {
    /* private window */
  }
  if (e && VISIT) e.textContent = VISIT.mine ? (VISIT.res ? `${VISIT.me} was on your street…` : 'Walking up to your own street…') : `Heading over to ${(VISIT.res ? VISIT.res.of : VISIT.me) || 'your buddy'}’s street…`;
  else if (e && id !== 'lloyd') e.textContent = to ? `Heading over to ${to}…` : `Getting ${TOWN.short} ready…`;
}
export function stuck() {
  // the map would not load, most likely because there is no signal. That is never a dead end: try again, or go where a base of yours is kept on this phone
  const e = document.getElementById('l-msg'),
    box = document.createElement('div'),
    add = (t, f, c = '') => box.append(Object.assign(document.createElement('button'), { className: `go ${c}`, textContent: t, onclick: f })),
    mine = Object.keys(TOWNS).filter((k) => {
      try {
        return localStorage.getItem(TOWNS[k].save);
      } catch {
        return false;
      }
    });
  if (!e || document.querySelector('.lgo')) return;
  e.textContent = 'The map did not load. Check your signal.';
  box.className = 'lgo';
  add('Try again', () => location.reload());
  if (VISIT)
    add(mine.length ? 'Back to my street' : 'Start a street of my own', () => {
      history.replaceState(null, '', location.pathname + location.search);
      location.reload();
    }, 'grey');
  else for (const k of mine) if (k !== id) add(`My base in ${TOWNS[k].short}`, () => go(k), 'grey');
  document.querySelector('#load .bar').hidden = true;
  e.after(box);
}
export const inCountry = (area) => /^[TS]\d[A-Z]$/.test(area) && !townOf(area); // Alberta and Saskatchewan, outside the towns with a map of their own
export const townOf = (area) => Object.keys(TOWNS).find((k) => TOWNS[k].areas[area]);
export function go(to, code = '') {
  // another town is another map, so the page opens again over there
  try {
    localStorage.setItem(KEY, to);
    if (code) sessionStorage.setItem('pcw-code', code);
  } catch {
    return false;
  }
  location.reload();
  return true;
}
export function tour(to) {
  // the same, to a town where you have no base: it opens on the map, for a look round
  try {
    sessionStorage.setItem('pcw-tour', to);
    if (localStorage.getItem(TOWN.save)) localStorage.setItem('pcw-back', id);
  } catch {
    return false;
  }
  return go(to);
}
export const touring = () => {
  try {
    return sessionStorage.getItem('pcw-tour') === id;
  } catch {
    return false;
  }
};
export function carried() {
  // the postal code you typed on the other side of that reload
  try {
    const c = sessionStorage.getItem('pcw-code') || '';
    sessionStorage.removeItem('pcw-code');
    return c;
  } catch {
    return '';
  }
}
export function keep(at) {
  // Lloyd is saved on the phone with the game itself. Any other town is saved the first time you open it, so it plays with no signal too. Of a city only the part you live in is (at: its middle square)
  if (id === 'lloyd') return;
  setTimeout(() => navigator.serviceWorker?.ready.then((r) => r.active?.postMessage(`pcw-town:${id}${at ? '@' + at.join('_') : ''}`)).catch(() => {}), 4000);
}

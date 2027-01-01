// Which town you are in (towns.js). Every town is a folder of map files with the same names. Lloyd's lie next to the game itself.
export const TOWNS = {
  lloyd: {
    name: 'Lloydminster',
    short: 'Lloyd',
    dir: '',
    save: 'pcw-street.v1',
    at: [53.28, -110], // for the weather and the sun
    areas: { T9V: 'Lloydminster, Alberta side', S9V: 'Lloydminster, Saskatchewan side' },
    half: 6144, // the map runs this many metres from the middle, both ways
    edge: [-5200, -4600, 5000, 5200], // as far as you can look: west, south, east, north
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
    save: 'pcw-fortmac.v1',
    at: [56.73, -111.38],
    areas: { T9H: 'Fort McMurray, downtown side', T9J: 'Fort McMurray, hilltop', T9K: 'Fort McMurray, Timberlea side' },
    half: 7168,
    edge: [-5400, -7000, 5400, 7000],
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
};
const KEY = 'pcw-town';
let now = 'lloyd';
try {
  now = localStorage.getItem(KEY) || now;
} catch {
  /* private window: Lloyd */
}
export const id = TOWNS[now] ? now : 'lloyd',
  TOWN = TOWNS[id],
  file = (f) => TOWN.dir + f;
// a town's map files, read once each; a city puts them together from the squares around you (city.js)
const had = new Map();
export const data = (f) => {
  if (!had.has(f)) had.set(f, TOWN.city ? import('./city.js').then((m) => m.data(f)) : fetch(file(`${f}.json`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${f} ${r.status}`)))));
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
  if (e && id !== 'lloyd') e.textContent = to ? `Heading over to ${to}…` : `Getting ${TOWN.short} ready…`;
}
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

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
if (typeof document !== 'undefined') {
  const e = document.getElementById('l-msg');
  if (e && id !== 'lloyd') e.textContent = `Getting ${TOWN.short} ready…`;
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
export function keep() {
  // Lloyd is saved on the phone with the game itself. Any other town is saved the first time you open it, so it plays with no signal too
  if (id === 'lloyd') return;
  setTimeout(() => navigator.serviceWorker?.ready.then((r) => r.active?.postMessage('pcw-town:' + id)).catch(() => {}), 4000);
}

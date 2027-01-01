// Which town you are in (towns.js). Every town is a folder of map files with the same names. Lloyd's lie next to the game itself.
export const TOWNS = {
  lloyd: {
    name: 'Lloydminster',
    short: 'Lloyd',
    dir: '',
    save: 'pcw-street.v1',
    at: [53.28, -110], // for the weather and the sun
    areas: { T9V: 'Lloydminster, Alberta side', S9V: 'Lloydminster, Saskatchewan side' },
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

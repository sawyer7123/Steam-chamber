// Numbers are neighbourhood numbers in turf.json.
import TOWN from './town.json' with { type: 'json' };

const CORNER = {
  ids: [60,59,64,133,132,41,58,57,167,134,38,351,166,47,163,162,71,72],
  nb: {"38":[41,71,132,134,351],"41":[38,132,134,167],"47":[72,162,166],"57":[58,133,166],"58":[57,59,133,166,167],"59":[58,60,132,133,167],"60":[59,64,132,133],"64":[60,132],"71":[38,72,162,163,351],"72":[47,71,162,166,351],"132":[38,41,59,60,64,134,167],"133":[57,58,59,60],"134":[38,41,132,167,351],"162":[47,71,72,163,166],"163":[71,162],"166":[47,57,58,72,162,351],"167":[41,58,59,132,134,351],"351":[38,71,72,134,166,167]},
  name: {"38":"Railway Avenue","41":"Archie Miller","47":"Jack Kemp West","57":"Lloyd Mall Southeast","58":"Lloyd Mall Northeast","59":"Lloyd Mall North","60":"Lloyd Mall West","64":"Westwood","71":"Downtown East North","72":"Downtown East South","132":"44 Street Strip","133":"Anniversary Park","134":"Downtown West","162":"E. S. Laird","163":"Legion Park","166":"48 Avenue South","167":"Lion's Park","351":"Downtown"},
  size: {"38":"medium","41":"medium","47":"small","57":"small","58":"small","59":"medium","60":"medium","64":"medium","71":"medium","72":"medium","132":"large","133":"large","134":"large","162":"medium","163":"medium","166":"medium","167":"medium","351":"medium"},
  home: { 1: 60, 2: 72, 3: 57 },
  start: { 1: [60, 59, 64], 2: [72, 71, 162], 3: [57, 58] },
  districts: [{ name: 'Lloyd Mall', landmark: 134 }]
};

export const IDS = [];
export const NB = {};
export const NAME = {};
export const SIZE = {};
export const HOME = {};
export const START = {};
export const DISTRICT = {};
export const DISTRICTS = [];
export const LANDMARKS = [];

export const MAP = { name: null, mark: 134, goal: 'landmark' };
export let MARK = 134;

export function mark() {
  return MAP.mark;
}

let D = {};

function replace(target, source) {
  for (const k of Object.keys(target)) delete target[k];
  for (const [k, v] of Object.entries(source)) {
    target[k] = Array.isArray(v) ? v.slice() : v;
  }
}

export function useMap(name = 'corner') {
  if (name !== 'corner' && name !== 'town') {
    throw new Error(`Unknown map: ${name}`);
  }
  if (MAP.name === name) return MAP;

  const data = name === 'town' ? TOWN : CORNER;
  IDS.splice(0, IDS.length, ...data.ids);
  replace(NB, data.nb);
  replace(NAME, data.name);
  replace(SIZE, data.size);
  replace(HOME, data.home);
  replace(START, data.start);
  if (name === 'town') {
    HOME[4] = 154;
    START[4] = [154, 153, 155];
  }
  replace(DISTRICT, data.district ||
    Object.fromEntries(IDS.map(i => [i, 0])));

  DISTRICTS.length = 0;
  LANDMARKS.length = 0;
  data.districts.forEach(({ name, landmark }, k) => {
    DISTRICTS.push({
      name, landmark, ids: IDS.filter(i => DISTRICT[i] === k)
    });
    LANDMARKS.push(landmark);
  });

  MAP.name = name;
  MAP.mark = LANDMARKS[0];
  MAP.goal = name === 'town' ? 'blocks' : 'landmark';
  MARK = MAP.mark;
  D = {};
  return MAP;
}

export function hops(a, b) {
  if (!D[a]) {
    const d = { [a]: 0 };
    const q = [a];
    for (let n = 0; n < q.length; n++) {
      const i = q[n];
      for (const j of NB[i]) {
        if (d[j] != null) continue;
        d[j] = d[i] + 1;
        q.push(j);
      }
    }
    D[a] = d;
  }
  return D[a][b] ?? Infinity;
}

useMap('corner');
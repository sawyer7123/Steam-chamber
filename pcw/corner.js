// The corner of Lloydminster used in step 1. Numbers are neighbourhood numbers in turf.json.
export const IDS = [60,59,64,133,132,41,58,57,167,134,38,351,166,47,163,162,71,72];
export const NB = {"38":[41,71,132,134,351],"41":[38,132,134,167],"47":[72,162,166],"57":[58,133,166],"58":[57,59,133,166,167],"59":[58,60,132,133,167],"60":[59,64,132,133],"64":[60,132],"71":[38,72,162,163,351],"72":[47,71,162,166,351],"132":[38,41,59,60,64,134,167],"133":[57,58,59,60],"134":[38,41,132,167,351],"162":[47,71,72,163,166],"163":[71,162],"166":[47,57,58,72,162,351],"167":[41,58,59,132,134,351],"351":[38,71,72,134,166,167]};
export const NAME = {"38":"Railway Avenue","41":"Archie Miller","47":"Jack Kemp West","57":"Lloyd Mall Southeast","58":"Lloyd Mall Northeast","59":"Lloyd Mall North","60":"Lloyd Mall West","64":"Westwood","71":"Downtown East North","72":"Downtown East South","132":"44 Street Strip","133":"Anniversary Park","134":"Downtown West","162":"E. S. Laird","163":"Legion Park","166":"48 Avenue South","167":"Lion's Park","351":"Downtown"};
// Both homes and both starting corners pay the same, so neither side starts ahead.
export const SIZE = {"38":"medium","41":"medium","47":"small","57":"small","58":"small","59":"medium","60":"medium","64":"medium","71":"medium","72":"medium","132":"large","133":"large","134":"large","162":"medium","163":"medium","166":"medium","167":"medium","351":"medium"};
export const MARK = 134;
export const HOME = { 1: 60, 2: 72 };
export const START = { 1: [60, 59, 64], 2: [72, 71, 162] };
const D = {};
for (const a of IDS) { const d = { [a]: 0 }; let q = [a]; while (q.length) { const m = []; for (const i of q) for (const j of NB[i]) if (d[j] == null) { d[j] = d[i] + 1; m.push(j); } q = m; } D[a] = d; }
export const hops = (a, b) => D[a][b];

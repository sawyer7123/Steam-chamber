// Postal Code Wars: what the town's own buildings look like. Sizes in metres, colours 0-255.
// Position, footprint and roof colour of every building are real. The style is matched to it by size, shape, use and part of town,
// and stays the same every time because it is picked from the position.
//   buildFar    simple walls and roof, windows come from the shader (what you see from high up)
//   buildDetail real windows, doors, porches, dormers, garages, shopfronts (what you see up close)
// Both use the same walls, heights, roof slopes and colours, so nothing jumps when one replaces the other.
import * as THREE from './three.module.min.js';
import { roofOf } from './roofs.js';
import { TOWN } from './towns.js';

// ---------- places taken from OpenStreetMap (scripts/uses.py), kind of place only, never the brand. x,y of the building in 0.1 m ----------
let USES = {auto: [-59762,-2832,-21945,29285,-18975,20129,-20630,7981,-16418,-1584,-17847,-1790,-18712,-2657,-20021,-2526,-17774,-2486,-14963,-2391,-17840,60,-6756,26447,-11573,-288,-12796,-113,-10968,-1313,-173,27235,-2258,23891,-3519,24077,16,18483,53,-14447,101,-13113,174,-12898,-1,-9962,-412,-20464,31,-15842,-464,-22064,-1702,-22042,-2365,-22011,-3561,6496,-366,-23273,7,-24880,-33,-24328,-175,-25518,2580,24009,6319,-542,1208,-18469,920,6419,966,1475,1398,-24684,1341,-32090,10790,6493,18897,3516,20843,-12,16751,-1660,24826,503,24566,-1820],big: [-36581,-3163,-39033,-3271,-35989,597,-28706,-3234,-34630,-3240,-30602,-3074,-33031,-3122,-26070,-2063,-18709,-1570,-21145,-20102,-18783,4197,-10077,3082,-11258,2885,-10387,-13472,351,8056,-1446,-3435,-217,-7767,175,-5221,-2523,-12251,65,-13600,375,5404,-510,5453,-1846,-31121,2944,9778,1324,-20676,2290,3454,965,3878],food: [-36758,-1614,-38843,-138,-38700,497,-39127,496,-35062,-1610,-34288,-1461,-30104,-1405,-29245,-1405,-22807,-1711,-28092,-5025,-21588,-1345,-26788,-4553,-20845,-1462,-14545,-394,-15162,-328,-9161,-367,-8128,-451,-8528,-489,-6467,-2280,328,-1450,173,-5781,-54,-1522,-676,-1169,-1157,-1708,163,-4341,-2124,-7779,19,-11211,-1843,-8661,-798,-19462,-2884,469,394,3617,70,-28562,103,-31631,151,-30685,34,-30063,4319,-1244,3171,-1175,1677,-1338,2322,-1420,874,-442,1610,-304,2274,500,2291,3767,1134,2236,1133,-27612,1046,-28429,9642,-566,16395,-1640,17598,-2599,1145,-30126],motel: [-39780,497,-37938,1940,-20373,-1594,-19419,-1622,-9587,-129,-10192,-108,-10945,-86,-7115,-1934,-10106,-1427,-262,5861,371,3894,-615,-31346,4713,-1213,5488,-1214,5037,-505,957,1864,8583,-564,12903,-337,14612,-2627,16674,-2769],bank: [-33509,-1432,-31234,-1446,-27947,-1384,65,-6354,-370,4431,422,2860,-565,-28462,1227,-2041,1443,4931],office: [-32633,-1501,-28092,-4333,-26783,-5041,-13935,5890,-9205,-1274,-6875,-5544,-6380,-4338,-12738,-4973,85,20605,-2152,-6622,-1154,-6341,-2415,1449,-1946,1476,-824,1937,-421,-26665,67,-29136,-636,-29094,-501,-29393,1626,-18562,1387,5731,4310,5373,1116,-30701],hospital: [-30525,-15201,11222,-6976,10743,-5908],corner: [-31044,-11845,-12019,-1288,-976,-8712,1070,-1244,869,3009],gas: [-22024,-1473,-19174,15042,-19233,7648,-14068,-1569,249,15453,-5721,-1234,-3141,-69,-1945,-1571,-160,-16716,144,-19223,-41,-27520,1643,22914,1075,9943,1219,-9828,5726,-533,10310,-481,14111,-430,17429,-1839,-17365,-1420,-38084,-188,-4238,8528,-31230,-30000],school: [-22957,-10164,-24008,-8849,-18303,-20024,-20658,-21632,-20273,-21628,-19892,-21633,-19505,-21631,-19111,-21635,-20655,-21262,-21287,-21263,-21291,-21634,-16435,-18534,-13735,-353,-12191,9,-9850,-3886,-7000,-3148,-11340,-11143,-8852,-12378,-2819,-3777,-3986,-171,-3643,-13570,5131,-13685,6540,-8062,4448,-3459,9287,3649,9527,-18183,-10106,-4509,-24400,-9910],church: [-7817,5913,-9953,1872,-9553,2302,-12820,-4258,-9198,-18934,-1186,-12546,6631,-5163,1638,-19434,2265,2815,1713,-27729,1695,-30213,8094,5347],civic: [-3787,15629,205,14511,-4193,-2329,-1329,-272,-84,69,-1312,511,-1386,5599,-2194,5524,-496,6442,3030,14011,3053,12390,6602,-2878,1691,1430,1706,2030,1682,2458,3126,4896,15261,-1706],fire: [2376,5963,32561,-344]};
let HALL = [-84, 69], POST = [884, 5367]; // City Hall, and the 1931 post office with the clock tower at 50 Ave & 50 St (both from photos)

// styles the shader knows. 12 with u >= 1000 means lap siding, u >= 2000 upright metal ribs
const SHINGLE = 0, STEEL = 1, FLAT = 2, PLAIN = 3, FLATS = 6, PANE = 8, LAMP = 9, TRIM = 10, BRICK = 11, WALL = 12, TOWER = 13;
const ROOFED = { house: 0, row: 1, apt: 2, mobile: 3, shed: 4, metal: 5, flat: 6 }; // the order roofs.js knows them in
const GLAZE = [[92, 122, 146], [84, 116, 116], [70, 84, 98], [118, 132, 142], [128, 106, 82], [60, 74, 92], [104, 136, 152]], CAST = [[206, 198, 182], [188, 182, 172], [178, 152, 126], [156, 160, 162], [214, 210, 202], [164, 128, 104], [138, 144, 150]]; // glass of the office towers, walls of the apartment towers
const OLD = [[222, 198, 158], [206, 184, 148], [232, 216, 184], [196, 158, 116], [184, 132, 92], [220, 182, 136], [228, 206, 166], [174, 120, 84], [212, 174, 128], [196, 148, 106], [156, 100, 72], [234, 220, 194]];
const NEW = [[206, 184, 148], [188, 160, 128], [224, 206, 176], [174, 142, 108], [196, 168, 136], [212, 180, 138], [232, 218, 192], [152, 116, 88], [184, 146, 110], [202, 174, 144], [218, 196, 164], [142, 100, 74]];
const SHOP = [[168, 90, 58], [206, 184, 148], [154, 76, 48], [192, 150, 108], [180, 98, 62], [216, 192, 152], [144, 78, 54], [202, 166, 120], [52, 124, 122], [88, 106, 122]];
const SHED = [[164, 68, 42], [181, 98, 58], [132, 78, 50], [108, 80, 62], [108, 116, 126], [86, 94, 106], [122, 132, 142]];
const DOOR = [[154, 42, 30], [36, 76, 116], [32, 100, 76], [100, 58, 36], [238, 224, 196], [48, 56, 68], [184, 100, 38]];
const SIGN = [[214, 48, 32], [34, 106, 164], [30, 144, 86], [232, 102, 30], [240, 176, 42], [22, 146, 148], [142, 52, 108]];
const WHITE = [236, 234, 226], CREAM = [226, 216, 194], DARK = [58, 60, 62], CONC = [172, 170, 162], WOOD = [156, 122, 84], GREY = [150, 154, 154], GLASS = [64, 78, 92], RED = [150, 92, 72], RED_ = [204, 40, 36];
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k].map((v) => Math.min(255, v));
export const rand = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------- style book ----------
// slope, hip = chance of a hipped roof, lap/stucco siding, f/b/s = openings on the front, back and sides, 2nd letter set for the upper floor
// w window, W picture window, o small window, D door, G single garage door, H double garage door, P patio door
const HOUSE = {
  cottage:    { slope: 0.55, hip: 0.35, front: 'wDw', back: 'wo', side: 'w', porch: 'hood' },
  storeyhalf: { slope: 0.86, hip: 0, front: 'wDW', back: 'wo', side: 'ww', porch: 'gable', dormer: 1, chimney: 1 },
  postwar:    { slope: 0.44, hip: 0.6, front: 'WDw', back: 'wow', side: 'ww', porch: 'stoop', chimney: 0.8 },
  stucco:     { slope: 0.36, hip: 0.5, front: 'WDW', back: 'wDw', side: 'wo', porch: 'hood', skirt: 1, chimney: 0.7, stucco: 1 },
  longbung:   { slope: 0.3, hip: 0.3, front: 'wWDww', back: 'wPow', side: 'w', porch: 'eave', skirt: 1, carport: 1, chimney: 0.6, shutter: 0.5 },
  ranch:      { slope: 0.34, hip: 0.4, front: 'wWDwG', back: 'wPw', side: 'w', porch: 'stoop', skirt: 1, chimney: 0.6 },
  bilevel:    { slope: 0.32, hip: 0.2, front: 'WDw', back: 'wPw', side: 'w', porch: 'stoop', split: 1, skirt: 1, chimney: 0.3 },
  character:  { slope: 0.8, hip: 0.15, front: 'wDw', back: 'wDw', side: 'ww', porch: 'full', chimney: 1 },
  foursquare: { slope: 0.55, hip: 1, front: 'WDw', back: 'wow', side: 'ww', porch: 'full', dormer: 1, chimney: 0.8 },
  duplex:     { slope: 0.4, hip: 0.3, front: 'WDDW', back: 'wPPw', side: 'w', porch: 'gable', skirt: 1 },
  fourplex:   { slope: 0.36, hip: 0.6, front: 'WwDwW', back: 'wwDww', side: 'ww', porch: 'gable', skirt: 1, stucco: 1 },
  splitlevel: { slope: 0.34, hip: 0.2, front: 'WDwG', back: 'wPw', side: 'w', porch: 'hood', skirt: 1, chimney: 0.6, shutter: 0.6 },
  seventies:  { slope: 0.4, hip: 0, front: 'WDw', back: 'wPw', side: 'w', porch: 'hood', skirt: 1, shutter: 0.8, chimney: 0.6 },
  snout:      { slope: 0.5, hip: 0.35, front: 'HD', back: 'wPW', side: 'w', porch: 'gable', skirt: 1, deck: 0.8 },
  porch2:     { slope: 0.55, hip: 0.3, front: 'WDw', back: 'wPw', side: 'w', porch: 'full', deck: 0.7 },
  narrow:     { slope: 0.6, hip: 0.1, front: 'DW', back: 'Pw', side: 'w', porch: 'gable', deck: 0.6 },
  executive:  { slope: 0.62, hip: 0.6, front: 'HDW', back: 'WPW', side: 'ww', porch: 'gable', skirt: 1, deck: 1, stucco: 0.6 },
  modbilevel: { slope: 0.4, hip: 0.2, front: 'HDw', back: 'wPw', side: 'w', porch: 'stoop', split: 1, deck: 0.8 },
  newbung:    { slope: 0.44, hip: 0.5, front: 'WDH', back: 'wPW', side: 'w', porch: 'gable', skirt: 1, deck: 0.8 },
  starter:    { slope: 0.42, hip: 0.2, front: 'WDw', back: 'wPw', side: 'w', porch: 'stoop', split: 1, deck: 0.5 },
  rowgable:   { slope: 0.42, hip: 0, front: 'DW', back: 'Pw', side: 'w', porch: 'gable' },
  rowgarage:  { slope: 0.45, hip: 0.3, front: 'DG', back: 'wP', side: 'w', porch: 'hood', skirt: 1 },
  walkup:     { slope: 0.3, hip: 0.5, side: 'w' },
  mobile:     { slope: 0.14, hip: 0, front: 'wwDw', back: 'wDw', side: 'W', porch: 'steps' },
};
let ERAS = null, CORE = null; // another town's own: see setPlace
const zone = (x, y) => { if (ERAS) { for (const e of ERAS) if (Math.hypot(x - e[0], y - e[1]) < e[2]) return e[3]; return 2; } return y > -250 && y < 1000 && Math.abs(x) < 1600 ? 0 : y > -1300 && y <= -250 && Math.abs(x) < 1300 ? 1 : 2; }; // old town, 1960s-70s ring, newer suburbs

function pickHouse(z, A, h, asp, n, r) {
  const two = h > 4.5;
  if (z === 0) {
    if (two) return A > 200 ? (r < 0.6 ? 'fourplex' : 'duplex') : A > 150 && r < 0.4 ? 'duplex' : r < 0.7 ? 'character' : 'foursquare';
    if (A < 58) return 'cottage'; if (A < 108) return r < 0.44 ? 'storeyhalf' : r < 0.82 ? 'postwar' : 'stucco';
    if (A < 190) return asp > 1.7 ? 'longbung' : r < 0.22 ? 'bilevel' : n > 1 && r < 0.6 ? 'ranch' : r < 0.75 ? 'stucco' : 'postwar';
    return r < 0.35 ? 'duplex' : r < 0.7 ? 'longbung' : 'ranch';
  }
  if (z === 1) {
    if (two) return A > 240 ? 'fourplex' : r < 0.5 ? 'splitlevel' : 'seventies';
    if (A < 75) return 'postwar'; if (asp > 1.65) return r < 0.75 ? 'longbung' : 'ranch';
    return r < 0.3 ? 'bilevel' : r < 0.5 ? 'splitlevel' : n > 1 ? 'ranch' : r < 0.8 ? 'longbung' : 'stucco';
  }
  if (two) return A < 105 ? 'narrow' : A > 235 ? 'executive' : n > 1 || r < 0.55 ? 'snout' : 'porch2';
  return A < 100 ? 'starter' : n > 1 ? (r < 0.6 ? 'newbung' : 'modbilevel') : r < 0.35 ? 'starter' : r < 0.6 ? 'modbilevel' : r < 0.85 ? 'newbung' : 'longbung';
}
let useAt = null;
// another town's landmarks: what stands where, how old each part of town is, its main street, bridges and the things people drive out to see (towns/<id>/place.json)
export function setPlace(p) { USES = p.uses || {}; useAt = null; HALL = p.hall || [NaN, NaN]; POST = p.post || [NaN, NaN]; ERAS = p.eras || []; CORE = p.core || []; }
const useOf = (o) => { if (!useAt) { useAt = new Map(); for (const k in USES) for (let i = 0; i < USES[k].length; i += 2) useAt.set(`${USES[k][i]},${USES[k][i + 1]}`, k); } return useAt.get(`${o[0]},${o[1]}`); };

// everything both levels need to know about one building
const known = new WeakMap();
export function plan(kinds, b) {
  let S = known.get(b); if (S) return S;
  const [ki, tile, hd, sourceRoof, ring, ang, o, rects] = b; let kind = kinds[ki], h = hd / 10, roof = sourceRoof;
  let P = []; for (let i = 0; i < ring.length; i += 2) P.push([ring[i] / 10, -ring[i + 1] / 10]);
  let area = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; area += P[i][0] * q[1] - q[0] * P[i][1]; }
  if (area > 0) P.reverse(); area = Math.abs(area) / 2; // wound so that wall normals point outward
  const cx = o[0] / 10, cz = -o[1] / 10, r1 = rand(cx, cz), r2 = rand(cz, cx + 3), r3 = rand(cx + 5, cz * 0.7), z = b[9] ?? zone(cx, -cz), own = !!b[8];
  const use = own ? null : o[0] === HALL[0] && o[1] === HALL[1] ? 'hall' : o[0] === POST[0] && o[1] === POST[1] ? 'post' : b[10] || useOf(o);
  if (use === 'church' && kind === 'flat' && rects && area < 900) { kind = 'house'; h = 4.6; }
  let asp = 1; if (rects) { const [a, c, d, e] = rects[0]; asp = Math.max(d - a, e - c) / Math.max(1, Math.min(d - a, e - c)); }
  let id = kind, T = null, wall, st, slope = 0.36 + r2 * 0.14, hip = false, over = 0.42;
  if (kind === 'house' || kind === 'row' || kind === 'apt' || kind === 'mobile') {
    id = use === 'church' ? 'church' : kind === 'house' ? pickHouse(z, area, h, asp, rects ? rects.length : 1, r3) : kind === 'row' ? (z === 2 && r3 < 0.5 ? 'rowgarage' : 'rowgable') : kind === 'apt' ? 'walkup' : 'mobile';
    T = id === 'church' ? { slope: 0.85, hip: 0, front: 'D', back: 'w', side: 'wwww' } : HOUSE[id]; slope = T.slope * (0.94 + r2 * 0.12); hip = r1 < T.hip;
    if (T.split && h < 4) h = 3.9; if (id === 'storeyhalf') h = 3.3;
    const list = z === 2 ? NEW : OLD; wall = id === 'church' ? WHITE : list[Math.floor(rand(cx + 1.7, cz + 9.1) * list.length)]; st = kind === 'apt' ? 6 : 4; if (kind === 'mobile') over = 0.2;
  } else if (kind === 'metal' || kind === 'shed') { wall = SHED[Math.floor(r1 * SHED.length)]; st = kind === 'shed' ? 3 : 7; if (kind === 'metal') { over = 0.15; slope = 0.12; id = area > 900 ? 'warehouse' : area > 260 ? 'steelshop' : 'smallshop'; } else { if (z < 2 && r2 < 0.6) wall = OLD[Math.floor(r1 * OLD.length)]; over = 0.3; id = area > 62 ? 'triplegarage' : area > 40 ? 'doublegarage' : area > 19 ? 'garage' : 'gardenshed'; } }
  else if (kind === 'unit' || kind === 'rack') { wall = roof.map((v) => v * 0.92); st = 3; }
  else if (kind === 'tank' || kind === 'stack' || kind === 'bin') { if (kind === 'tank' && b[9] != null) roof = roofOf(7, cx, -cz, h); wall = roof.map((v) => Math.min(235, v * 1.02 + 12)); st = 3; if (kind === 'tank') id = area > 60 ? 'bigtank' : 'tank'; }
  else {
    wall = SHOP[Math.floor(r1 * SHOP.length)]; st = area > 3500 ? 3 : 5; const core = CORE ? CORE.some((e) => Math.hypot(cx - e[0], -cz - e[1]) < e[2]) : Math.abs(cx) < 420 && -cz > 180 && -cz < 800;
    id = use === 'hall' || use === 'post' ? use : use === 'school' || use === 'hospital' ? 'school' : use === 'motel' ? 'motel' : use === 'auto' || use === 'fire' ? 'autoshop' : use === 'gas' || use === 'corner' ? 'cornerstore' : use === 'office' || use === 'civic' || use === 'bank' ? 'office' : use === 'condo' ? 'condo'
      : area > 2600 || use === 'big' ? 'bigbox' : core && area < 1100 ? (r3 < 0.7 ? 'mainstreet' : 'modernfront') : use === 'food' ? 'cornerstore' : area > 1200 ? (r3 < 0.6 ? 'stripmall' : 'docks') : area < 260 ? (r3 < 0.6 && area > 90 ? 'cornerstore' : 'office') : r3 < 0.3 ? 'autoshop' : r3 < 0.7 ? 'stripmall' : 'office';
    if (!own && h > 26 && kind === 'flat' && id !== 'hall') { // a tower: glass if people work in it, concrete and balconies if they live in it
      const known = b[9] != null, live = use === 'condo' || (!known && !/office|hospital|civic|motel/.test(use || '') && (h < 46 || r3 < 0.35)); id = live ? 'flats' : 'tower'; const C = live || use === 'hospital' || use === 'motel' || (r3 > 0.72 && h < 130) ? CAST : GLAZE; wall = C[Math.floor(r1 * C.length)]; st = C === CAST ? FLATS : TOWER;
    } else if (id === 'condo') { wall = CAST[Math.floor(r1 * 6)]; st = FLATS; }
    if (id === 'hall' || id === 'post') { wall = id === 'hall' ? [150, 100, 78] : [146, 84, 64]; if (id === 'post') h = 9; }
  }
  if (b.skin) { [wall, st] = b.skin; if (st === TOWER) id = 'tower'; } // a well-known building with a colour of its own
  if (own) wall = b[8];
  else if (ROOFED[kind] != null) roof = roofOf(ROOFED[kind], cx, -cz, h).slice(); // the painted ground far away uses the same colours
  S = { b, kind, tile, h, roof, P, area, cx, cz, r1, r2, r3, z, use, id, T, wall, st, slope, hip, over, own, ang, rects }; if (!own) known.set(b, S); return S;
}

// ---------- fast triangle buffer with the same calls as the map's Builder ----------
class Detail {
  constructor(n = 60000) { this.n = this.mx = this.mz = 0; this.room(n); }
  room(cap) { const g = (T, k, old) => { const a = new T(cap * k); if (old) a.set(old); return a; }; this.cap = cap; this.P = g(Float32Array, 3, this.P); this.N = g(Int8Array, 3, this.N); this.C = g(Uint8Array, 3, this.C); this.A = g(Float32Array, 4, this.A); if (TOWN.city) this.M = g(Uint16Array, 2, this.M); }
  tri(a, b, c, col, st, tile, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; let l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); if (st < 3 && y < 0) l = -l; x *= l; y *= l; z *= l;
    this.put(a, x, y, z, col, st, tile, uv[0]); this.put(b, x, y, z, col, st, tile, uv[1]); this.put(c, x, y, z, col, st, tile, uv[2]);
  }
  put(q, x, y, z, col, st, tile, uv) {
    if (this.n >= this.cap) this.room(this.cap * 2); const i = this.n++, j = i * 3, k = i * 4, { P, N, C, A } = this;
    P[j] = q[0]; P[j + 1] = q[1]; P[j + 2] = q[2]; N[j] = x; N[j + 1] = y; N[j + 2] = z; C[j] = col[0]; C[j + 1] = col[1]; C[j + 2] = col[2]; A[k] = uv[0]; A[k + 1] = uv[1]; A[k + 2] = st; A[k + 3] = tile; if (this.M) { this.M[i * 2] = this.mx; this.M[i * 2 + 1] = this.mz; }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(), n = this.n; g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.C.slice(0, n * 3), 3, true)); g.setAttribute('aux', new THREE.BufferAttribute(this.A.slice(0, n * 4), 4)); if (this.M) g.setAttribute('mid', new THREE.BufferAttribute(this.M.slice(0, n * 2), 2)); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
}
let B, tile; // the buffer and tile being drawn into: set once per building, so the small helpers below stay short
const quad = (a, b, c, d, col, st, uv) => { B.tri(a, b, c, col, st, tile, [uv[0], uv[1], uv[2]]); B.tri(a, c, d, col, st, tile, [uv[0], uv[2], uv[3]]); };
// quad turned to look along (x,y,z)
function facing(a, b, c, d, x, y, z, col, st, uv) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  if ((uy * vz - uz * vy) * x + (uz * vx - ux * vz) * y + (ux * vy - uy * vx) * z < 0) quad(a, d, c, b, col, st, [uv[0], uv[3], uv[2], uv[1]]); else quad(a, b, c, d, col, st, uv);
}
const UV0 = [[0, 0], [1, 0], [1, 1], [0, 1]];
// a wall's own frame: s metres along it, y up, o metres out from it
class Face {
  constructor(p, q) { this.p = p; const x = q[0] - p[0], z = q[1] - p[1], L = Math.sqrt(x * x + z * z) || 1e-6; this.L = L; this.tx = x / L; this.tz = z / L; this.nx = -this.tz; this.nz = this.tx; }
  at(s, y, o) { return [this.p[0] + this.tx * s + this.nx * o, y, this.p[1] + this.tz * s + this.nz * o]; }
  plate(s0, s1, y0, y1, o, col, st = TRIM, uv) { quad(this.at(s0, y0, o), this.at(s1, y0, o), this.at(s1, y1, o), this.at(s0, y1, o), col, st, uv || [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]); }
  // box standing out of the wall from o0 to o1: front, both ends, top, and the underside when it hangs
  box(s0, s1, y0, y1, o0, o1, col, st = TRIM, top = col, ts = st, ends = true) {
    this.plate(s0, s1, y0, y1, o1, col, st);
    if (ends) { const w = o1 - o0, u = [[0, y0], [w, y0], [w, y1], [0, y1]]; quad(this.at(s0, y0, o0), this.at(s0, y0, o1), this.at(s0, y1, o1), this.at(s0, y1, o0), col, st, u); quad(this.at(s1, y0, o1), this.at(s1, y0, o0), this.at(s1, y1, o0), this.at(s1, y1, o1), col, st, u); }
    quad(this.at(s0, y1, o0), this.at(s0, y1, o1), this.at(s1, y1, o1), this.at(s1, y1, o0), top, ts, [[s0, o0], [s0, o1], [s1, o1], [s1, o0]]);
  }
  // sheet sloping down and out from (y0 at o0) to (y1 at o1), with a front edge
  lean(s0, s1, y0, o0, y1, o1, col, st, edge) { const l = Math.hypot(o1 - o0, y1 - y0); quad(this.at(s0, y0, o0), this.at(s0, y1, o1), this.at(s1, y1, o1), this.at(s1, y0, o0), col, st, [[s0, l], [s0, 0], [s1, 0], [s1, l]]); if (edge) this.plate(s0, s1, y1 - 0.18, y1, o1 + 0.01, edge); }
  post(s, y0, y1, o, w, col) { this.box(s - w / 2, s + w / 2, y0, y1, o - w / 2, o + w / 2, col); }
}
// loose box on a turned frame, c = cos, s = sin
function boxAt(x, z, w, d, c, s, y0, y1, col, st = PLAIN, top = col, ts = PLAIN) {
  const Q = [[-w, -d], [-w, d], [w, d], [w, -d]].map(([i, j]) => [x + i * c - j * s, z + i * s + j * c]), H = y1 - y0;
  for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4], L = (i % 2 ? w : d) * 2; quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, st, [[0, 0], [L, 0], [L, H], [0, H]]); }
  quad([Q[0][0], y1, Q[0][1]], [Q[1][0], y1, Q[1][1]], [Q[2][0], y1, Q[2][1]], [Q[3][0], y1, Q[3][1]], top, ts, Q);
}
function cap(P, y, col, st) { for (const f of THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(q[0], q[1])), [])) { const [a, b, c] = f.map((k) => P[k]); B.tri([a[0], y, a[1]], [c[0], y, c[1]], [b[0], y, b[1]], col, st, tile, [a, c, b]); } }

// ---------- parts shared by both levels ----------
function hvac(S, near) {
  const { P, cx, cz, area, h, roof, ang } = S, a = (-ang * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), n = Math.min(360, Math.min(34, Math.floor(area / 210)) + Math.max(0, Math.floor((area - 9000) / 400))), light = (roof[0] + roof[1] + roof[2]) / 3;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of P) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
  for (let k = 0; k < n; k++) {
    const x = x0 + (x1 - x0) * rand(cx + k * 7.1, cz), z = z0 + (z1 - z0) * rand(cz + k * 3.7, cx); if (!inside(P, x, z, 2.2)) continue;
    const big = k > 33; if (big && k % 6 === 0) { boxAt(x, z, 5.4, 1.5, ca, sa, h, h + 0.8, [196, 198, 194], TRIM, [96, 128, 148], FLAT); continue; } // a mall needs more up there, and bigger: machines and strips of skylight
    const w = (1 + rand(k, cx) * 0.9) * (big ? 1.9 : 1), d = (0.8 + rand(cz, k) * 0.6) * (big ? 1.5 : 1), t = h + (1 + rand(k, cz) * 0.7) * (big ? 1.5 : 1), g = light > 170 ? [176, 178, 178] : [150, 152, 152];
    boxAt(x, z, w, d, ca, sa, h, t, g, PLAIN, g, FLAT); if (near) { boxAt(x, z, w * 0.5, d * 0.62, ca, sa, t, t + 0.12, DARK, TRIM, DARK); if (k % 3 === 0) boxAt(x + ca * (w + 1.5), z + sa * (w + 1.5), 0.28, 0.28, ca, sa, h, h + 0.8, GREY, TRIM); }
  }
}
function penthouse(S) { // the machine rooms on top of a tower, set back from the edge
  if (S.area < 420) return hvac(S); const { P, cx, cz, h, wall, r1, r2 } = S, k = 0.46 + r1 * 0.2, t = 4 + r2 * 4, Q = P.map((q) => [cx + (q[0] - cx) * k, cz + (q[1] - cz) * k]), col = S.id === 'tower' ? dim(wall, 0.72) : dim(wall, 0.86); if (!inside(P, cx, cz, 3)) return hvac(S);
  for (let i = 0; i < Q.length; i++) { const F = new Face(Q[i], Q[(i + 1) % Q.length]); F.plate(0, F.L, h, h + t, 0, col, WALL, [[2000, 0], [2000 + F.L, 0], [2000 + F.L, t], [2000, t]]); } cap(Q, h + t, dim(S.roof, 0.92), FLAT);
  if (h > 60) boxAt(cx, cz, 0.16, 0.16, 1, 0, h + t, h + t + 5 + r1 * 7, GREY, TRIM); if (h > 60) boxAt(cx, cz, 0.35, 0.35, 1, 0, h + t + 5 + r1 * 7, h + t + 5.6 + r1 * 7, RED_, LAMP); // the red light that keeps planes off it
}
// pitched roof over the maximal rectangles of the footprint. near adds fascia and barge boards
function gables(S, near, trim) {
  const { cx, cz, ang, h, roof, over, slope, hip, wall, rects, kind } = S, a = (ang * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), style = kind === 'metal' ? STEEL : SHINGLE, st_ = FLAT, W = (x, y, z) => [cx + x * ca - z * sa, y, cz - (x * sa + z * ca)], out = [];
  rects.forEach((r, ri) => {
    let x0 = r[0] / 10 - over, z0 = r[1] / 10 - over, x1 = r[2] / 10 + over, z1 = r[3] / 10 + over; const along = x1 - x0 >= z1 - z0, half = (along ? z1 - z0 : x1 - x0) / 2, k = Math.min(slope, 4.4 / half), lift = ri * 0.012, e = h - over * k + lift, t = e + half * k, inset = hip ? half * 0.95 : 0;
    const V = along ? (s, w, y) => W(s, y, w) : (s, w, y) => W(w, y, s), s0 = along ? x0 : z0, s1 = along ? x1 : z1, w0 = along ? z0 : x0, w1 = along ? z1 : x1, m = (w0 + w1) / 2, L = s1 - s0, sl = Math.hypot(half, t - e);
    for (const w of [w0, w1]) quad(V(s0, w, e), V(s1, w, e), V(s1 - inset, m, t), V(s0 + inset, m, t), roof, style, [[0, 0], [L, 0], [L - inset, sl], [inset, sl]]);
    for (const s of [s0, s1]) {
      if (hip) B.tri(V(s, w0, e), V(s, w1, e), V(s === s0 ? s0 + inset : s1 - inset, m, t), roof, style, tile, [[0, 0], [half * 2, 0], [half, sl]]);
      else { const g = s === s0 ? over : -over, f = [V(s + g, w0 + over, h - 0.02), V(s + g, w1 - over, h - 0.02), V(s + g, m, t - 0.05)], u = near ? S.lap || 0 : 0; if ((s === s0) === along) [f[0], f[1]] = [f[1], f[0]]; B.tri(...f, wall, near ? S.ws : PLAIN, tile, [[u, h], [u + half * 2, h], [u + half, t]]); }
    }
    if (near) { // edges a hand deep, standing 2 cm proud so they never fight with the roof
      const k2 = 0.27, q = 0.02 + lift, dir = (s, w) => { const o = V(0, 0, 0), p = V(s, w, 0); return [p[0] - o[0], p[2] - o[2]]; };
      for (const w of [w0, w1]) { const g = w === w0 ? -q : q, d = dir(0, g * 50), c = [V(s0, w + g, e - k2), V(s1, w + g, e - k2), V(s1, w + g, e + 0.02), V(s0, w + g, e + 0.02)]; facing(...c, d[0], 0, d[1], trim, TRIM, UV0); }
      for (const s of [s0, s1]) {
        const g = s === s0 ? -q : q, d = dir(g * 50, 0);
        if (hip) facing(V(s + g, w0, e - k2), V(s + g, w1, e - k2), V(s + g, w1, e + 0.02), V(s + g, w0, e + 0.02), d[0], 0, d[1], trim, TRIM, UV0);
        else for (const w of [w0, w1]) facing(V(s + g, w, e - k2), V(s + g, m, t - k2), V(s + g, m, t + 0.03), V(s + g, w, e + 0.03), d[0], 0, d[1], trim, TRIM, UV0);
      }
    }
    if (near) for (const g of [-1, 1]) quad(V(s0 + inset, m, t + 0.045), V(s1 - inset, m, t + 0.045), V(s1 - inset, m + g * 0.17, t - 0.17 * k + 0.045), V(s0 + inset, m + g * 0.17, t - 0.17 * k + 0.045), dim(roof, 0.82), st_, UV0);
    out.push({ V, along, s0, s1, w0, w1, m, half, k, e, t, inset });
  });
  return out;
}
function slopedIn(S, near) { // footprints that are not right-angled: slope the roof in from every wall
  const { P, cx, cz, area, h, roof, kind } = S, st = kind === 'metal' ? STEEL : SHINGLE, k = 0.45, rise = Math.min(2.6, Math.sqrt(area) * 0.13) * (st ? 0.4 : 1), Q = P.map((q) => [cx + (q[0] - cx) * k, cz + (q[1] - cz) * k]);
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; quad([P[i][0], h, P[i][1]], [P[j][0], h, P[j][1]], [Q[j][0], h + rise, Q[j][1]], [Q[i][0], h + rise, Q[i][1]], roof, st, [[0, 0], [3, 0], [3, 3], [0, 3]]); }
  cap(Q, h + rise, roof, st); if (near) for (let i = 0; i < P.length; i++) { const F = new Face(P[i], P[(i + 1) % P.length]); if (F.L > 0.5) F.plate(0, F.L, h - 0.26, h + 0.02, 0.03, WHITE); }
}
function rackLegs(S) { const { P, h } = S; for (let i = 0; i < P.length; i++) { const F = new Face(P[i], P[(i + 1) % P.length]); for (let d = 3; d < F.L - 1; d += 9) F.plate(d - 0.35, d + 0.35, 0, h - 2, 0, [120, 122, 122], PLAIN); } }
function floating(S) { // the biggest ones have no lid: the roof floats on the oil and goes up and down inside
  const { P, cx, cz, h, wall, r1, r3 } = S, n = P.length, y = h - Math.min(4.6, h * 0.42) * (0.35 + r1 * 0.65), Q = P.map((p) => [cx + (p[0] - cx) * 0.975, cz + (p[1] - cz) * 0.975]), lid = r3 < 0.55 ? [158, 142, 124] : r3 < 0.8 ? [172, 170, 162] : [134, 110, 90];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad([P[i][0], h, P[i][1]], [P[j][0], h, P[j][1]], [Q[j][0], h, Q[j][1]], [Q[i][0], h, Q[i][1]], [236, 236, 230], TRIM, UV0); quad([Q[j][0], y, Q[j][1]], [Q[i][0], y, Q[i][1]], [Q[i][0], h, Q[i][1]], [Q[j][0], h, Q[j][1]], dim(wall, 0.72), PLAIN, [[0, 0], [3, 0], [3, 2], [0, 2]]); }
  cap(Q, y, lid, FLAT); const a = r1 * 6.28, e = Math.sqrt(S.area / Math.PI) * 0.93, px = cx + Math.cos(a) * e, pz = cz + Math.sin(a) * e, nx = -Math.sin(a) * 0.5, nz = Math.cos(a) * 0.5; // the rolling ladder down to it
  quad([px + nx, h, pz + nz], [px - nx, h, pz - nz], [cx - nx, y + 0.3, cz - nz], [cx + nx, y + 0.3, cz + nz], [206, 204, 194], TRIM, UV0); quad([px - nx, h, pz - nz], [px + nx, h, pz + nz], [cx + nx, y + 0.3, cz + nz], [cx - nx, y + 0.3, cz - nz], [206, 204, 194], TRIM, UV0); return h;
}
function tankTop(S) { if (S.id === 'bigtank' && S.b[9] != null && S.area > 640 && S.r2 < 0.8) return floating(S); const { P, cx, cz, area, h, roof, kind } = S, top = h + (kind === 'bin' ? Math.sqrt(area) * 0.24 : Math.min(1.4, Math.sqrt(area) * 0.04)); for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; B.tri([P[i][0], h, P[i][1]], [q[0], h, q[1]], [cx, top, cz], roof, FLAT, tile, [P[i], q, [cx, cz]]); } return top; }
const POSTTOWER = { x: 79.6, z: -528.8, r: 2.25 };
function clock(near) { // post office tower: brick shaft, stone belt, dome (photo: "Lloydminster Post Office, 50 Ave. & 50 St.")
  const { x, z, r } = POSTTOWER, br = [146, 84, 64], stone = [214, 204, 182], ring = (R, y, n = 8) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * R, y, z + Math.sin(a) * R]; });
  boxAt(x, z, r, r, 1, 0, 0, 15.2, br, near ? BRICK : PLAIN); boxAt(x, z, r + 0.35, r + 0.35, 1, 0, 15.2, 16, stone, near ? TRIM : PLAIN); boxAt(x, z, r - 0.1, r - 0.1, 1, 0, 16, 17, stone, near ? TRIM : PLAIN);
  const L = [[r * 1.02, 17], [r * 0.95, 18.2], [r * 0.7, 19.4], [r * 0.32, 20.2]].map(([R, y]) => ring(R, y)); for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; quad(L[k][i], L[k][j], L[k + 1][j], L[k + 1][i], [206, 206, 196], STEEL, UV0); }
  for (let i = 0; i < 8; i++) B.tri(L[3][i], L[3][(i + 1) % 8], [x, 20.6, z], [206, 206, 196], STEEL, tile, UV0); boxAt(x, z, 0.1, 0.1, 1, 0, 20.5, 22, stone, TRIM);
  if (near) for (const [a, b] of [[[-r, r], [r, r]], [[-r, -r], [-r, r]], [[r, r], [r, -r]], [[r, -r], [-r, -r]]]) { const F = new Face([x + a[0], z + a[1]], [x + b[0], z + b[1]]), o = 0.06, m = F.L / 2, N = 12; const d = (R, q, col, st) => { for (let i = 0; i < N; i++) { const p = (i / N) * 6.2832, e = ((i + 1) / N) * 6.2832; B.tri(F.at(m, 13.4, q), F.at(m + Math.cos(p) * R, 13.4 + Math.sin(p) * R, q), F.at(m + Math.cos(e) * R, 13.4 + Math.sin(e) * R, q), col, st, tile, UV0); } };
    d(1.15, o, stone, TRIM); d(0.95, o + 0.03, [246, 242, 226], LAMP); F.plate(m - 0.05, m + 0.05, 13.4, 14.15, o + 0.06, DARK); F.plate(m, m + 0.55, 13.34, 13.46, o + 0.06, DARK); window_(F, m, 1.5, 9.4, 11.6, stone, 0.3, 2); window_(F, m, 1.3, 5.6, 7.6, stone, 0.6, 2); F.box(-0.05, F.L + 0.05, 8.3, 8.7, 0, 0.15, stone); }
}

// ---------- far level ----------
export function buildFar(buf, kinds, b) {
  const S = plan(kinds, b), { kind, P, h, wall, st, roof, r2 } = S; B = buf; tile = S.tile;
  const parapet = kind === 'flat' ? 0.7 : 0; let u = r2 * 3;
  for (let i = 0; i < P.length; i++) { const F = new Face(P[i], P[(i + 1) % P.length]), y0 = kind === 'rack' ? h - 2 : 0; F.plate(0, F.L, y0, h + parapet, 0, wall, st, [[u, 0], [u + F.L, 0], [u + F.L, h + parapet - y0], [u, h + parapet - y0]]); u += F.L; }
  if (kind === 'flat') { cap(P, h, roof, FLAT); if (S.id === 'tower' || S.id === 'flats') penthouse(S); else hvac(S); if (S.id === 'post') clock(false); return; }
  if (kind === 'unit' || kind === 'rack' || kind === 'stack') { cap(P, h, kind === 'stack' ? [90, 90, 90] : roof, FLAT); if (kind === 'rack') rackLegs(S); return; }
  if (kind === 'tank' || kind === 'bin') { tankTop(S); return; }
  if (!S.rects) slopedIn(S); else { const R = gables(S); if (S.id === 'church') steeple(S, R[0], false); }
}

// ---------- near level: parts ----------
function window_(F, s, w, y0, y1, trim, seed, panes = 1, o = 0.04) {
  F.plate(s - w / 2 - 0.13, s + w / 2 + 0.13, y0 - 0.15, y1 + 0.13, o, trim); const g = 0.09, W = (w - g * (panes - 1)) / panes;
  for (let i = 0; i < panes; i++) { const a = s - w / 2 + i * (W + g); F.plate(a, a + W, y0, y1, o + 0.03, GLASS, PANE, [[seed, 0], [seed, 0], [seed, 1], [seed, 1]]); }
}
function door(F, s, y, col, trim, glass, w = 1) { F.plate(s - w / 2 - 0.12, s + w / 2 + 0.12, y, y + 2.24, 0.085, trim); F.plate(s - w / 2, s + w / 2, y, y + 2.1, 0.105, col); if (glass != null) F.plate(s - w * 0.28, s + w * 0.28, y + 1.25, y + 1.85, 0.125, GLASS, PANE, [[glass, 0], [glass, 0], [glass, 1], [glass, 1]]); }
function garage(F, s, w, H, col, trim, lines = 3) { F.plate(s - w / 2 - 0.14, s + w / 2 + 0.14, 0, H + 0.14, 0.04, trim); F.plate(s - w / 2, s + w / 2, 0.02, H, 0.07, col); for (let i = 1; i < lines; i++) F.plate(s - w / 2, s + w / 2, (H * i) / lines - 0.03, (H * i) / lines + 0.03, 0.09, dim(col, 0.78)); }
function steps(F, s, y, w, col = CONC) { F.box(s - w / 2, s + w / 2, 0, y, 0, 0.95, col); if (y > 0.35) F.box(s - w / 2 + 0.08, s + w / 2 - 0.08, 0, y * 0.5, 0.95, 1.35, col); }
function hood(F, s, w, y, d, roof, trim, gable, posts) { // small roof over a door
  if (gable) { const r = w * 0.27, a = s - w / 2, b = s + w / 2; quad(F.at(a, y, -0.02), F.at(a, y, d), F.at(s, y + r, d), F.at(s, y + r, -0.02), roof, SHINGLE, UV0); quad(F.at(b, y, -0.02), F.at(b, y, d), F.at(s, y + r, d), F.at(s, y + r, -0.02), roof, SHINGLE, UV0); B.tri(F.at(a, y - 0.12, d - 0.02), F.at(b, y - 0.12, d - 0.02), F.at(s, y + r - 0.04, d - 0.02), trim, TRIM, tile, UV0); }
  else F.lean(s - w / 2, s + w / 2, y + 0.35, 0, y, d, roof, SHINGLE, trim);
  if (posts) for (const e of [-1, 1]) F.post(s + e * (w / 2 - 0.14), 0, y - 0.05, d - 0.16, 0.17, trim);
}
function rail(F, s0, s1, y, o, col) { F.plate(s0, s1, y + 0.82, y + 0.94, o, col); const n = Math.max(1, Math.round((s1 - s0) / 1.15)); for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; F.plate(s - 0.04, s + 0.04, y, y + 0.84, o, col); } }
function railSide(F, s, y, o0, o1, col) { const q = (o, y) => F.at(s, y, o); quad(q(o0, y + 0.82), q(o1, y + 0.82), q(o1, y + 0.94), q(o0, y + 0.94), col, TRIM, UV0); const m = (o0 + o1) / 2; quad(q(m - 0.04, y), q(m + 0.04, y), q(m + 0.04, y + 0.84), q(m - 0.04, y + 0.84), col, TRIM, UV0); }
const SIZE = { w: 1.15, W: 2.3, o: 0.65, D: 1, G: 2.7, H: 4.9, P: 1.8 };
// spreads openings along a wall: returns [letter, centre]
function spread(txt, L, flip) {
  let a = [...txt]; for (;;) { const t = a.reduce((v, c) => v + SIZE[c], 0), g = (L - t) / (a.length + 1); if (g > 0.34 || a.length < 2) { if (g < 0.12) return []; let s = g; if (flip) a.reverse(); return a.map((c) => { const m = s + SIZE[c] / 2; s += SIZE[c] + g; return [c, m]; }); }
    let i = a.indexOf('H'); if (i >= 0 && L <= 4.4 && a.includes('D')) { a.splice(i, 1); continue; } if (i >= 0 && L > 4.4) { a[i] = 'G'; if (a.length > 2 && L < 6) a.pop(); continue; } i = a.lastIndexOf('w'); if (i < 0) i = a.indexOf('o'); if (i < 0) { i = a.indexOf('W'); if (i >= 0) { a[i] = 'w'; continue; } } if (i < 0) i = a.length - 1; a.splice(i, 1); }
}

// ---------- which way is the street ----------
function reach(ring, x, z, nx, nz) { // metres from (x,z) along (nx,nz) to the edge of the block
  let d = 1e9; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const ax = ring[j][0] - x, az = ring[j][1] - z, bx = ring[i][0] - x, bz = ring[i][1] - z, ex = bx - ax, ez = bz - az, k = nx * ez - nz * ex; if (Math.abs(k) < 1e-9) continue; const t = (ax * ez - az * ex) / k, u = (ax * nz - az * nx) / k; if (t > 0 && u >= 0 && u <= 1 && t < d) d = t; } return d;
}
function sides(S, ctx, face) {
  const { P, cx, cz } = S, ring = ctx && ctx.turf && ctx.turf.tiles[S.tile] && ctx.turf.tiles[S.tile].ring, E = []; let best = null;
  for (let i = 0; i < P.length; i++) {
    const F = new Face(P[i], P[(i + 1) % P.length]); if (F.L < 0.3) { E.push(F); continue; } const m = F.at(F.L / 2, 0, 0.1); F.d = ring ? reach(ring, m[0], m[2], F.nx, F.nz) : 1e9; F.shut = ctx && ctx.near && ctx.near.some((q) => Math.abs(q.cx - m[0]) < q.R && Math.abs(q.cz - m[2]) < q.R && inside(q.P, m[0] + F.nx * 0.7, m[2] + F.nz * 0.7, 0));
    if (F.L > 2.4 && !F.shut) { const v = face ? -(F.nx * face[0] + F.nz * face[1]) : F.d - Math.min(F.L, 12) * 0.35; if (!best || v < best.v) best = { v, F }; } E.push(F);
  }
  const f = best ? best.F : E[0]; let main = null; for (const F of E) { const c = F.nx * f.nx + F.nz * f.nz; F.role = F.L < 0.3 ? 'none' : c > 0.7 ? 'front' : c < -0.7 ? 'back' : 'side'; F.out = (F.p[0] - cx) * f.nx + (F.p[1] - cz) * f.nz; if (F.role === 'front' && (!main || F.L > main.L)) main = F; }
  return { E, front: f, main: main || f };
}
const clear = (ctx, F, s, o) => { if (!ctx || !ctx.near) return true; const m = F.at(s, 0, o); return !ctx.near.some((q) => Math.abs(q.cx - m[0]) < q.R + 1 && Math.abs(q.cz - m[2]) < q.R + 1 && inside(q.P, m[0], m[2], 0)); };

// ---------- houses ----------
function house(S, ctx, face) {
  const { T, id, h, roof, r1, r2, r3, cx, cz, kind, area } = S, sd = (k) => rand(cx + k * 1.37, cz - k * 2.11), white = r3 < 0.72 || S.wall[0] < 150, trim = white ? WHITE : dim(S.wall, 0.62), dc = DOOR[Math.floor(sd(1) * DOOR.length)];
  const lap = !(T.stucco && sd(2) < T.stucco); S.ws = WALL; S.lap = lap ? 1000 : 0; const { E, front, main } = sides(S, ctx, face), fl = Math.max(1, Math.round((h - 0.3) / 2.8)), base = T.split ? 1.25 : 0.42, fh = (h - base) / fl, flip = sd(3) < 0.5, skirt = T.skirt && sd(4) < T.skirt * 0.75 ? 1 : 0, brick = [RED, [168, 150, 128], [128, 108, 96]][Math.floor(sd(5) * 3)], shut = T.shutter && sd(6) < T.shutter ? dc : null, fine = area > 40, bay = /longbung|postwar|ranch|splitlevel|stucco|seventies/.test(id) && sd(8) < 0.5;
  const row = kind === 'row', garageEdge = !row && /[GH]/.test(T.front) && E.filter((F) => F.role === 'front').length > 1 ? E.filter((F) => F.role === 'front' && F.L > 3.3).sort((a, b) => b.out - a.out)[0] : null;
  let u = 0, used = false, k = 0; const doorFace = garageEdge ? E.filter((F) => F.role === 'front' && F !== garageEdge).sort((a, b) => b.L - a.L)[0] || main : main;
  for (const F of E) {
    if (F.L < 0.02) continue; k++; const { L } = F, isF = F.role === 'front', sk = isF && skirt ? 1.05 : 0, cBase = T.split && lap ? dim(S.wall, 0.9) : CONC;
    F.plate(0, L, 0, base, 0, isF && sk && !T.split ? brick : cBase, isF && sk && !T.split ? BRICK : WALL); // foundation
    let y = base; if (sk && !T.split) { F.plate(0, L, y, sk, 0, brick, BRICK); F.plate(0, L, sk, sk + 0.1, 0.05, trim); y = sk; } else if (T.split && isF && skirt) F.plate(0.02, L - 0.02, 0, base, 0.02, brick, BRICK);
    F.plate(0, L, y, h, 0, S.wall, WALL, [[S.lap + u, y], [S.lap + u + L, y], [S.lap + u + L, h], [S.lap + u, h]]); u += L; if (F.shut || L < 1.3) continue;
    if (lap && fine && L > 2.2 && F.role !== 'side') { F.plate(0, 0.15, base, h - 0.1, 0.025, trim); F.plate(L - 0.15, L, base, h - 0.1, 0.025, trim); }
    const units = row && (isF || F.role === 'back') ? Math.max(1, Math.round(L / 6.4)) : 1, U = L / units;
    for (let n = 0; n < units; n++) {
      const s0 = n * U, txt = isF ? (row ? T.front : F === garageEdge ? (L > 5.6 ? 'H' : 'G') : F === doorFace ? T.front.replace(garageEdge ? /[GH]/ : /$^/, '') : 'W') : F.role === 'back' ? (L > 4 ? T.back : 'w') : L > 7 ? T.side + 'w' : T.side, items = spread(txt, U, (n + (flip ? 1 : 0)) % 2 === 1);
      items.forEach(([c, m], q) => {
        const s = s0 + m, w = SIZE[c], z = sd(k * 7 + q * 3 + n), tall = base + 2.12;
        if (c === 'w' || c === 'W' || c === 'o') { const y0 = base + (c === 'o' ? 1.25 : 0.82); if (c === 'W' && bay && isF) { const G = { at: (x, yy, o) => F.at(x, yy, o + 0.55), plate: F.plate }; F.box(s - 1.45, s + 1.45, y0 - 0.5, tall + 0.2, 0, 0.55, skirt ? brick : S.wall, skirt ? BRICK : WALL); F.lean(s - 1.6, s + 1.6, tall + 0.62, 0, tall + 0.2, 0.75, roof, SHINGLE, trim); window_(G, s, w, y0, tall, trim, z, 3); } else window_(F, s, w, y0, tall, trim, z, c === 'W' ? (isF ? 3 : 2) : c === 'w' && isF ? 2 : 1); if (shut && isF && c === 'w') for (const e of [-1, 1]) F.plate(s + e * (w / 2 + 0.34) - 0.18, s + e * (w / 2 + 0.34) + 0.18, y0 - 0.1, tall + 0.1, 0.05, shut); if (T.split) window_(F, s, Math.min(w, 1.2), 0.45, 0.98, trim, z * 0.7); }
        else if (c === 'G' || c === 'H') garage(F, s, w, 2.25, sd(9) < 0.7 ? WHITE : dim(S.wall, 0.86), trim, 3);
        else if (c === 'P') { door(F, s, base, GLASS, trim, null, 1.8); F.plate(s - 0.86, s + 0.86, base + 0.1, base + 2.02, 0.125, GLASS, PANE, [[z, 0], [z, 0], [z, 1], [z, 1]]); deck(F, s, base, S, ctx, sd(20 + n), row ? U * 0.7 : 4, trim); }
        else if (c === 'D') { door(F, s, T.split ? 0.55 : base, isF ? dc : WHITE, trim, z); if (T.split && isF) window_(F, s, 0.9, 2.95, 3.4, trim, z); if (isF && (F === doorFace || row)) { porch(F, s, base, S, T, trim, flip, row ? U : L, U * n); used = true; } else steps(F, s, T.split ? 0.55 : base, 1.3); }
        for (let v = 1; v < fl; v++) { const y1 = base + v * fh; if (c === 'P' || c === 'D' ? U < 4 && c === 'D' : false) continue; const W = c === 'o' ? 0.65 : c === 'H' || c === 'W' ? 2 : 1.15; window_(F, s, W, y1 + 0.85, y1 + 2.05, trim, sd(k * 11 + q + v * 5), W > 1.5 || (isF && c !== 'o') ? 2 : 1); }
      });
    }
    if (fl > 1 && isF && T.skirt && S.z) F.plate(0, L, base + fh - 0.06, base + fh + 0.12, 0.03, trim);
  }
  if (!S.rects) { slopedIn(S, true); return; }
  const R = gables(S, true, trim); roofBits(S, R, front, trim, T, sd);
  if (T.carport && !row) { const side = E.filter((F) => F.role === 'side' && F.L > 5 && !F.shut).sort((a, b) => a.d - b.d).find((F) => clear(ctx, F, F.L / 2, 2) && clear(ctx, F, F.L / 2, 4) && clear(ctx, F, 1, 4) && clear(ctx, F, F.L - 1, 4) && F.d > 5); if (side && sd(12) < 0.6) { const F = side, a = Math.max(0.4, F.L / 2 - 3), b = Math.min(F.L - 0.4, a + 6); F.box(a, b, 2.62, 2.86, 0, 3.3, trim, TRIM, roof, FLAT); for (const s of [a + 0.3, (a + b) / 2, b - 0.3]) F.post(s, 0, 2.62, 3.1, 0.16, trim); } }
}
function porch(F, s, base, S, T, trim, flip, L, s0) {
  const y = T.split ? 0.55 : base, { roof } = S; let kind = T.porch; if (S.z < 2 && kind !== 'full' && !T.split && S.kind === 'house' && rand(S.cz, S.cx + 8) < (S.id === 'cottage' ? 0.7 : S.id === 'postwar' || S.id === 'stucco' ? 0.35 : 0)) kind = 'vestibule';
  if (kind === 'full') { // sitting porch across most of the front
    const a = s0 + 0.15, b = s0 + L - 0.15, d = 1.75, n = Math.max(2, Math.round((b - a) / 2.6)); F.box(a, b, 0, y, 0, d, CONC, WALL, WOOD, TRIM); F.lean(a - 0.2, b + 0.2, 3.15, 0, 2.62, d + 0.25, roof, SHINGLE, trim);
    for (let i = 0; i <= n; i++) F.post(a + 0.1 + ((b - a - 0.2) * i) / n, y, 2.55, d - 0.12, 0.16, trim); for (const [p, q] of [[a, s - 0.7], [s + 0.7, b]]) if (q - p > 0.8) rail(F, p, q, y, d - 0.06, trim); F.box(s - 0.6, s + 0.6, 0, y * 0.5, d, d + 0.4, CONC); return;
  }
  if (kind === 'vestibule') { // closed-in entry against the winter wind
    const a = s - 1.2, b = s + 1.2, d = 1.5, G = { at: (q, yy, o) => F.at(q, yy, o + d), plate: F.plate, box: F.box }; F.box(a, b, 0, y, 0, d, CONC, WALL); F.box(a, b, y, 2.62, 0, d, S.wall, WALL); door(G, s, y, DOOR[0], trim, 0.7); for (const e of [-0.88, 0.88]) window_(G, s + e, 0.4, y + 0.95, y + 1.95, trim, 0.6); F.lean(a - 0.2, b + 0.2, 3, 0, 2.55, d + 0.25, roof, SHINGLE, trim); F.box(s - 0.7, s + 0.7, 0, y * 0.6, d, d + 0.7, CONC); return;
  }
  steps(F, s, y, 1.7, kind === 'steps' ? WOOD : CONC); if (kind === 'steps') { for (const e of [-0.85, 0.85]) railSide(F, s + e, y, 0.05, 0.95, trim); return; }
  if (kind === 'stoop') { hood(F, s, 1.7, 2.62 + (T.split ? 0.1 : 0), 0.9, roof, trim, false, false); if (y > 0.4) for (const e of [-0.85, 0.85]) railSide(F, s + e, y, 0.05, 0.95, DARK); }
  else if (kind === 'eave') { for (const e of [-1.1, 1.1]) F.post(s + e, 0, S.h - 0.2, 1.2, 0.15, trim); F.box(s - 1.5, s + 1.5, S.h - 0.32, S.h - 0.1, 0, 1.4, trim, TRIM, roof, SHINGLE); }
  else hood(F, s, 2.1, 2.66, 1.35, roof, trim, kind === 'gable', true);
}
function deck(F, s, base, S, ctx, r, w, trim) {
  const T = S.T, y = Math.max(0.42, base); if (r > (T.deck || 0.45) || !clear(ctx, F, s, 2.6)) { steps(F, s, y, 1.9, r < 0.7 ? WOOD : CONC); return; }
  const a = Math.max(0.1, s - w / 2), b = Math.min(F.L - 0.1, s + w / 2), d = 2.7, c = r < 0.25 ? [168, 132, 92] : r < 0.5 ? WOOD : [138, 124, 108]; F.box(a, b, y - 0.22, y, 0, d, c); if (y > 0.8) for (const e of [a + 0.15, b - 0.15]) F.post(e, 0, y - 0.2, d - 0.2, 0.15, c);
  rail(F, a, b, y, d, trim); railSide(F, a, y, 0.1, d, trim); railSide(F, b, y, 0.9, d, trim); F.box(b, b + 0.8, 0, y * 0.55, 0.2, 1.1, c);
}
// chimney, vents, dormers and gable windows
function roofBits(S, R, front, trim, T, sd) {
  const r = R[0], { V, half, k, e, t, s0, s1, w0, w1, m, inset } = r, L = s1 - s0, a = (-S.ang * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), o = V(0, 0, 0), wn = V(0, 1, 0), fs = (wn[0] - o[0]) * front.nx + (wn[2] - o[2]) * front.nz, side = fs > 0.7 ? 1 : fs < -0.7 ? -1 : 0, yAt = (q) => t - Math.abs(q) * k; // side: which long side looks at the street, 0 = gable end
  const back = side ? -side : sd(13) < 0.5 ? 1 : -1, put = (s, q, w, d, h0, h1, col, st, top) => { const p = V(s, m + q, 0); const y = S.hip ? Math.min(yAt(q), e + Math.min(s - s0, s1 - s) * ((t - e) / Math.max(0.1, inset))) : yAt(q); boxAt(p[0], p[2], r.along ? w : d, r.along ? d : w, ca, sa, y - h0, y + h1, col, st, top || dim(col, 0.8)); };
  if (T.chimney && sd(14) < T.chimney) { const s = s0 + L * (sd(15) < 0.5 ? 0.3 : 0.7), q = back * Math.min(half * 0.3, 0.9); put(s, q, 0.36, 0.45, 0.5, 1.35, sd(16) < 0.6 ? [140, 88, 70] : [168, 156, 140], BRICK, [84, 80, 76]); put(s, q, 0.2, 0.25, -1.35, 1.55, [96, 74, 64], TRIM); }
  else put(s0 + L * 0.35, back * half * 0.35, 0.13, 0.13, 0.2, 0.75, [176, 180, 180], TRIM, DARK);
  if (S.area > 90) put(s0 + L * 0.55, back * half * 0.4, 0.17, 0.17, 0.2, 0.32, DARK, TRIM);
  if (!S.hip) R.forEach((q, i) => { // small window high in each gable that is tall enough
    if (q.t - S.h < 1.5 || i > 2) return; for (const s of [q.s0, q.s1]) { const g = s === q.s0 ? S.over : -S.over, A = q.V(s + g, q.m - 1, 0), C = q.V(s + g, q.m + 1, 0), O = q.V((q.s0 + q.s1) / 2, q.m, 0); let F = new Face([A[0], A[2]], [C[0], C[2]]); if (F.nx * (A[0] - O[0]) + F.nz * (A[2] - O[2]) < 0) F = new Face([C[0], C[2]], [A[0], A[2]]);
      const big = q.t - S.h > 2.3; window_(F, 1, big ? 1.1 : 0.55, S.h + 0.25, S.h + (big ? 1.45 : 0.85), trim, sd(30 + i), big ? 2 : 1); } });
  if (T.dormer && side && half * k > 1.9) { // dormers on the street side
    const A = V(s0, side > 0 ? w1 : w0, 0), C = V(s1, side > 0 ? w1 : w0, 0); let F = new Face([A[0], A[2]], [C[0], C[2]]); if (F.nx * front.nx + F.nz * front.nz < 0) F = new Face([C[0], C[2]], [A[0], A[2]]);
    const n = S.hip ? 1 : L > 9 ? 2 : 1, w = n > 1 ? 1.7 : 2; for (let i = 0; i < n; i++) dormer(F, L * (n > 1 ? 0.27 + i * 0.46 : 0.5), w, e, k, half, S, trim, sd(40 + i));
  }
}
function dormer(F, s, w, e, k, half, S, trim, seed) {
  const q = 0.95, y0 = e + q * k, y1 = Math.min(y0 + 1.45, e + half * k - 0.45), y2 = Math.min(y1 + w * 0.3, e + half * k - 0.05), at = (v, y, d) => F.at(s + v, y, -d), h = w / 2, b1 = (y1 - e) / k, b2 = (y2 - e) / k, col = S.wall, ov = 0.16;
  F.plate(s - h, s + h, y0 - 0.1, y1, -q, col, WALL); B.tri(at(-h, y1, q), at(h, y1, q), at(0, y2, q), col, WALL, tile, UV0); window_(F, s, w * 0.52, y0 + 0.28, y1 - 0.12, trim, seed, 2, 0.04 - q);
  for (const v of [-1, 1]) { const T = [at(v * h, y0 - 0.05, q), at(v * h, y1, q), at(v * h, y1, b1)]; if (v > 0) T.reverse(); B.tri(...T, dim(col, 0.96), WALL, tile, UV0); const g = at(0, y2 + 0.04, q - ov), a = at(v * (h + ov), y1 - 0.06, q - ov); quad(a, at(v * (h + ov), y1 - 0.06, b1 + 0.1), at(0, y2 + 0.04, b2 + 0.05), g, S.roof, SHINGLE, [[0, 0], [2, 0], [2, 1], [0, 1]]); quad(at(v * (h + ov), y1 - 0.24, q - ov - 0.02), at(0, y2 - 0.14, q - ov - 0.02), at(0, y2 + 0.05, q - ov - 0.02), at(v * (h + ov), y1 - 0.05, q - ov - 0.02), trim, TRIM, UV0); }
}
function steeple(S, r, near) { // small bell tower on the ridge, near the street end
  const p = r.V(r.s0 + (r.s1 - r.s0) * 0.16, r.m, 0), a = (-S.ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), y = r.t, w = 0.95; boxAt(p[0], p[2], w, w, c, s, y - 1.6, y + 2, WHITE, near ? WALL : PLAIN); const Q = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([i, j]) => [p[0] + (i * c - j * s) * (w + 0.18), y + 2, p[2] + (i * s + j * c) * (w + 0.18)]);
  for (let i = 0; i < 4; i++) B.tri(Q[i], Q[(i + 1) % 4], [p[0], y + 5, p[2]], S.roof, SHINGLE, tile, [[0, 0], [2, 0], [1, 3]]); boxAt(p[0], p[2], 0.07, 0.07, c, s, y + 4.9, y + 6.3, WHITE, TRIM); boxAt(p[0], p[2], 0.42, 0.07, c, s, y + 5.65, y + 5.82, WHITE, TRIM);
}
function church(S, ctx, face) {
  const { h } = S, { E, main } = sides(S, ctx, face); S.ws = WALL; S.lap = 1000; for (const F of E) { F.plate(0, F.L, 0, 0.5, 0, CONC, WALL); F.plate(0, F.L, 0.5, h, 0, S.wall, WALL, [[1000, 0.5], [1000 + F.L, 0.5], [1000 + F.L, h], [1000, h]]); if (F.shut || F.L < 2) continue;
    if (F === main) { door(F, F.L / 2, 0.5, DOOR[3], WHITE, 0.5, 1.7); steps(F, F.L / 2, 0.5, 2.6); hood(F, F.L / 2, 3, 3, 1.6, S.roof, WHITE, true, true); if (F.L > 7) for (const e of [0.17, 0.83]) window_(F, F.L * e, 0.8, 1.4, 3.6, WHITE, e); } else { const n = Math.floor(F.L / 3); for (let i = 0; i < n; i++) window_(F, (F.L * (i + 0.5)) / n, 0.8, 1.4, 3.6, WHITE, rand(i, S.cx)); } }
  steeple(S, gables(S, true, WHITE)[0], true);
}
function walkup(S, ctx, face) { // three and four storey wood-frame flats: balconies, stair cores
  const { h, roof, cx, cz, r2 } = S, { E, main, front } = sides(S, ctx, face), fl = Math.max(2, Math.round(h / 2.95)), fh = h / fl, trim = WHITE, sd = (k) => rand(cx + k, cz - k * 1.3); S.ws = WALL; S.lap = 1000; let k = 0;
  for (const F of E) {
    k++; const { L } = F, wide = L > 9 && F.role !== 'side'; F.plate(0, L, 0, 0.9, 0, RED, BRICK); F.plate(0, L, 0.9, h, 0, S.wall, WALL, [[1000, 0.9], [1000 + L, 0.9], [1000 + L, h], [1000, h]]); F.plate(0, L, 0.88, 1, 0.04, trim); if (F.shut || L < 2) continue;
    const n = Math.max(1, Math.floor(L / (wide ? 6.4 : 4.5))), U = L / n, core = F === main ? n >> 1 : -1;
    for (let i = 0; i < n; i++) { const m = U * (i + 0.5); if (i === core) { F.box(m - 1.9, m + 1.9, 0, h - 0.4, 0, 0.55, RED, BRICK, CONC); const G = { at: (s, y, o) => F.at(s, y, o + 0.55), plate: F.plate }; door(G, m, 0.1, DARK, trim, 0.9, 2); F.box(m - 2.3, m + 2.3, 2.7, 2.95, 0.55, 2.4, trim); for (const e of [-2, 2]) F.post(m + e, 0, 2.7, 2.2, 0.2, trim); for (let f = 1; f < fl; f++) window_(G, m, 1.6, f * fh + 0.7, f * fh + 2.1, trim, sd(f), 2); continue; }
      for (let f = 0; f < fl; f++) { const y = f * fh + (f ? 0.1 : 0.35), z = sd(k * 9 + i * 5 + f); if (!wide) { window_(F, m, 1.5, y + 0.85, y + 2.15, trim, z, 2); continue; }
        F.plate(m - 2.35, m - 0.45, y, y + 2.15, 0.04, trim); F.plate(m - 2.25, m - 0.55, y + 0.06, y + 2.05, 0.07, GLASS, PANE, [[z, 0], [z, 0], [z, 1], [z, 1]]); window_(F, m + 1.3, 1.6, y + 0.85, y + 2.05, trim, z * 0.6 + 0.2, 2);
        if (f) { F.box(m - 2.7, m + 0.1, y - 0.16, y, 0, 1.5, trim, TRIM, [176, 170, 158]); rail(F, m - 2.7, m + 0.1, y, 1.48, r2 < 0.5 ? DARK : trim); } } }
  }
  if (S.rects) { const R = gables(S, true, trim), r = R[0]; for (let i = 0; i < 4; i++) { const p = r.V(r.s0 + ((r.s1 - r.s0) * (i + 1)) / 5, r.m + r.half * 0.3, 0); boxAt(p[0], p[2], 0.3, 0.3, 1, 0, r.t - r.half * 0.3 * r.k - 0.2, r.t - r.half * 0.3 * r.k + 0.6, GREY, TRIM); } } else slopedIn(S, true);
}
function shed(S, ctx, face) {
  const { h, area, roof, cx, cz, r2 } = S, sd = (k) => rand(cx + k, cz - k * 1.3), trim = WHITE, { E, front } = sides(S, ctx, face), lane = front.d > 13 && !face; S.ws = WALL; S.lap = 1000; let done = false; const F0 = E.filter((F) => F.L > 2.2 && !F.shut).sort((a, b) => (F_(b) - F_(a)))[0];
  function F_(F) { return (F.nx * front.nx + F.nz * front.nz) * (lane ? -1 : 1) * 10 + F.L * 0.1; }
  for (const F of E) {
    F.plate(0, F.L, 0, h, 0, S.wall, WALL, [[1000, 0], [1000 + F.L, 0], [1000 + F.L, h], [1000, h]]); if (F.shut || F.L < 1.4) continue; if (F.L > 2) { F.plate(0, 0.13, 0, h, 0.025, trim); F.plate(F.L - 0.13, F.L, 0, h, 0.025, trim); }
    if (F === F0) { done = true; if (area < 19) door(F, F.L / 2, 0.05, dim(S.wall, 0.7), trim, null, 1.3); else { const n = F.L > 9.4 ? 3 : F.L > 6.6 && r2 < 0.4 ? 2 : 1, w = n > 1 ? 2.6 : Math.min(4.9, F.L - 0.9), c = sd(3) < 0.75 ? [230, 228, 220] : dim(S.wall, 0.75); for (let i = 0; i < n; i++) garage(F, (F.L * (i + 0.5)) / n, w, 2.1, c, trim, 3); } }
    else if (area > 19 && F.L > 4 && Math.abs(F.nx * front.nx + F.nz * front.nz) < 0.5 && sd(4) < 0.7) { door(F, F.L * 0.25, 0.05, WHITE, trim, null, 0.85); window_(F, F.L * 0.65, 0.9, 1.1, 1.8, trim, 0.1); }
  }
  if (S.rects) gables(S, true, trim); else slopedIn(S, true);
}

// ---------- shops, offices, schools ----------
function flat(S, ctx, face) {
  const { h, area, roof, P, cx, cz, id, r1, r2, r3 } = S, sd = (k) => rand(cx + k * 1.7, cz - k * 1.3), { E, main } = sides(S, ctx, face), brick = S.wall[0] - S.wall[2] > 44 && S.wall[0] < 180, wst = brick ? BRICK : WALL, top = h + 0.7, light = roof[0] + roof[1] + roof[2] > 420, coping = brick ? CREAM : id === 'office' || id === 'bigbox' ? DARK : light ? WHITE : GREY, fl = Math.max(1, Math.round((h - 0.6) / 3.6)), si = Math.floor(sd(1) * 7); let k = 0;
  if (id === 'tower' || id === 'flats') return tower(S, E, sd);
  cap(P, h, roof, FLAT); hvac(S, true);
  for (const F of E) {
    k++; const { L } = F; if (L < 0.02) continue; const street = !F.shut && L > 3 && (F === main || (F.d < 17 && F.role !== 'back') || (F.role === 'front' && F.d < 60));
    F.plate(0, L, 0, 0.35, 0, CONC, WALL); F.plate(0, L, 0.35, top, 0, S.wall, wst); // wall
    quad(F.at(-0.02, top, 0.06), F.at(L + 0.02, top, 0.06), F.at(L - 0.28, top, -0.3), F.at(0.28, top, -0.3), coping, FLAT, UV0); F.plate(0, L, top - 0.22, top + 0.01, 0.06, coping); // coping
    quad(F.at(L, h, -0.3), F.at(0, h, -0.3), F.at(0, top, -0.3), F.at(L, top, -0.3), dim(S.wall, 0.9), WALL, UV0); if (F.shut || L < 2) continue;
    if (id === 'condo') front_.condo(F, S, sd, k, si, fl, street); else if (street || id === 'hall' || id === 'post') front_[id] ? front_[id](F, S, sd, k, si, fl, E) : front_.mainstreet(F, S, sd, k, si, fl);
    else backWall(F, S, sd, k, fl);
  }
  roofTop(S, sd);
  if (id === 'post') { clock(true); }
}
// towers: a glass lobby on the sidewalk, then floor after floor. The windows come from the shader, the fins and balconies are real
function tower(S, E, sd) {
  const { P, h, wall, st, roof, id } = S, live = id === 'flats', top = h + 1.1, coping = live ? dim(wall, 1.1) : dim(wall, 0.66), fh = live ? 3.05 : 3.9, y0 = live ? 3.6 : 5, fl = Math.floor((h - y0) / fh), fin = !live && sd(3) < 0.55 ? 2 + Math.floor(sd(4) * 3) : 0, bay = 5.4 + sd(6) * 2; let u = S.r2 * 3, k = 0;
  cap(P, h, roof, FLAT); penthouse(S);
  for (const F of E) {
    k++; const { L } = F; if (L < 0.02) continue; const s = Math.ceil(u / 1.6) * 1.6;
    F.plate(0, L, y0, top, 0, wall, st, [[s, 0], [s + L, 0], [s + L, top - y0], [s, top - y0]]); u += L;
    F.plate(0, L, 0, y0, 0, live ? dim(wall, 0.84) : dim(wall, 0.5), WALL); F.box(0, L, y0 - 0.45, y0, 0, 0.35, coping); F.box(0, L, top - 0.3, top, -0.35, 0.16, coping);
    if (F.shut || L < 3) continue;
    if (L > 5) { glassRow(F, 0.6, L - 0.6, 0.4, y0 - 0.8, Math.max(2, Math.round(L / 2.4)), live ? DARK : GREY, k); if (F.role === 'front') { const m = L * 0.5, w = Math.min(4, L * 0.3); F.box(m - w, m + w, y0 - 1.1, y0 - 0.8, 0, 2.6, live ? dim(wall, 0.7) : DARK); door(F, m, 0.05, DARK, GREY, 0.5, 2); F.plate(m - w + 0.3, m + w - 0.3, y0 - 1, y0 - 0.88, 2.63, [255, 236, 196], LAMP); } }
    if (fin) for (let q = (s - u + L) % (fin * 1.6) + 0.8; q < L; q += fin * 1.6) F.box(q - 0.1, q + 0.1, y0, top, 0, 0.42, dim(wall, 1.22), TRIM, GREY, TRIM, true);
    if (live && L > 7 && F.role !== 'none') { const n = Math.max(1, Math.floor(L / bay)), U = L / n, rail = sd(8) < 0.5 ? [120, 142, 152] : dim(wall, 0.8); for (let i = 0; i < n; i++) { if (n > 2 && sd(i + 40) < 0.3) continue; const m = U * (i + 0.5); for (let f = 0; f < fl; f++) { const y = y0 + 0.1 + f * fh; F.box(m - U * 0.34, m + U * 0.34, y - 0.16, y + 0.04, 0, 1.45, dim(wall, 1.1), TRIM, CONC); F.plate(m - U * 0.34, m + U * 0.34, y + 0.1, y + 1.02, 1.45, rail, TRIM); } } }
  }
}
function roofTop(S, sd) { // what else stands on a flat roof: ducts, vents, a hatch, rows of skylights on big sheds
  const { P, cx, cz, h, area, id, ang } = S, a = (-ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), put = (u, v, w, d, y, col, top, st = TRIM) => { const x = cx + u * c - v * s, z = cz + u * s + v * c; if (inside(P, x, z, Math.min(3, Math.max(w, d) + 0.6))) boxAt(x, z, w, d, c, s, h, h + y, col, TRIM, top || col, st); }, R = Math.sqrt(area) / 2;
  if (area > 120) for (let i = 0; i < Math.min(7, area / 90); i++) put((sd(i + 50) - 0.5) * 2.2 * R, (sd(i + 60) - 0.5) * 2 * R, 0.14 + sd(i) * 0.12, 0.14 + sd(i) * 0.12, 0.5 + sd(i + 3) * 0.5, [188, 190, 188], DARK);
  if (area > 240 && sd(78) < 0.55) { const duct = dim(S.roof, 1.08), u = (sd(70) - 0.5) * R, v = (sd(71) - 0.5) * R, l = Math.min(5, R * 0.4); put(u, v, l, 0.3, 0.5, dim(duct, 0.85), duct); if (sd(72) < 0.6) put(u + l - 0.3, v + 1.3, 0.3, 1.1, 0.5, dim(duct, 0.85), duct); put(u - l - 0.7, v, 0.8, 0.8, 1.3, GREY, DARK); }
  if (area > 500 && sd(73) < 0.5) put((sd(74) - 0.5) * R, (sd(75) - 0.5) * 1.4 * R, 1.5, 2, 2.2, dim(S.wall, 0.95), GREY); // stair head
  if (area > 150 && sd(76) < 0.35) { const n = Math.min(8, Math.max(1, Math.floor(area / 260))); for (let i = 0; i < n; i++) put((i - (n - 1) / 2) * 5, R * 0.35 * (sd(77) < 0.5 ? 1 : -1), 0.7, 1.1, 0.35, WHITE, [146, 168, 178]); }
}
function backWall(F, S, sd, k, fl) {
  const { h, id } = S, { L } = F, big = id === 'bigbox' || id === 'docks'; if (big) { const n = Math.min(4, Math.floor(L / 14)); for (let i = 0; i < n; i++) { const s = L * 0.2 + i * 5; garage(F, s, 3, 3.6, [206, 206, 200], DARK, 5); F.box(s - 1.6, s + 1.6, 0.9, 1.15, 0, 0.3, DARK); } }
  else if (sd(k) < 0.6) garage(F, Math.min(L - 1.7, L * 0.3 + 1), 2.5, 2.6, [196, 196, 190], DARK, 4); door(F, L * 0.72, 0.05, DARK, GREY, null, 1); F.plate(L * 0.72 - 0.25, L * 0.72 + 0.25, 2.5, 2.72, 0.12, [246, 232, 190], LAMP);
  if (!big) for (let f = 1; f < fl; f++) { const n = Math.max(1, Math.floor(L / 4)); for (let i = 0; i < n; i++) window_(F, (L * (i + 0.5)) / n, 1.1, f * 3.6 + 1, f * 3.6 + 2.5, GREY, sd(k * 5 + i), 1); }
}
const glassRow = (F, a, b, y0, y1, n, trim, seed) => { F.plate(a - 0.1, b + 0.1, y0 - 0.1, y1 + 0.1, 0.04, trim); const W = (b - a) / n; for (let i = 0; i < n; i++) { const z = rand(seed + i, a); F.plate(a + i * W + 0.05, a + (i + 1) * W - 0.05, y0, y1, 0.07, GLASS, PANE, [[z, 0], [z, 0], [z, 1], [z, 1]]); } };
const sign = (F, a, b, y0, y1, col) => { F.box(a, b, y0, y1, 0, 0.22, dim(col, 0.8), TRIM); F.plate(a + 0.1, b - 0.1, y0 + 0.1, y1 - 0.1, 0.24, col, LAMP); };
const letters = (F, a, b, y0, y1, o, col, seed) => { let s = a; while (s < b - 0.3) { const w = 0.28 + rand(s, seed) * 0.25; if (rand(seed, s) > 0.16) F.plate(s, Math.min(b, s + w), y0, y1, o, col, LAMP); s += w + 0.14; } }; // reads as a lit name from street height, says nothing
const awning = (F, a, b, y, d, col, stripes) => { const n = stripes ? Math.max(3, Math.round((b - a) / 0.7)) : 1; for (let i = 0; i < n; i++) F.lean(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, y + 0.75, 0.05, y, d, i % 2 ? [232, 228, 214] : col, TRIM, i % 2 ? [220, 216, 202] : dim(col, 0.85)); };
const front_ = {
  condo(F, S, sd, k, si, fl, street) { // four to eight floors of apartments: pairs of windows and a balcony for every second bay
    const { L } = F, { h, wall } = S, n = Math.max(1, Math.round(L / 3.6)), U = L / n, H = h / Math.max(1, Math.round(h / 3.05)), base = sd(21) < 0.5 ? RED : dim(wall, 0.72), rail = sd(22) < 0.5 ? DARK : [128, 152, 162]; F.plate(0, L, 0.35, H, 0.03, base, sd(21) < 0.5 ? BRICK : WALL);
    for (let f = 0; f * H < h - 1.5; f++) for (let i = 0; i < n; i++) { const m = U * (i + 0.5), y = f * H, z = sd(k * 7 + i * 3 + f); if (street && !f && i === n >> 1) { door(F, m, 0.05, DARK, WHITE, 0.6, 1.7); F.box(m - 1.7, m + 1.7, 2.6, 2.85, 0, 1.9, dim(wall, 0.8)); F.plate(m - 1.2, m + 1.2, 2.66, 2.78, 1.93, [255, 236, 196], LAMP); continue; }
      if (i % 2 === (k & 1) && U > 2.6) { F.plate(m - 0.95, m + 0.95, y + 0.08, y + 2.25, 0.05, WHITE); F.plate(m - 0.85, m + 0.85, y + 0.14, y + 2.17, 0.08, GLASS, PANE, [[z, 0], [z, 0], [z, 1], [z, 1]]); if (f) F.box(m - U * 0.46, m + U * 0.46, y - 0.16, y + 0.04, 0, 1.5, dim(wall, 1.08), TRIM, CONC); F.plate(m - U * 0.46, m + U * 0.46, y + 0.12, y + 1.02, 1.5, rail); if (!f) for (const e of [-1, 1]) F.post(m + e * U * 0.44, 0, 1, 1.46, 0.1, rail); } else window_(F, m, Math.min(1.9, U * 0.55), y + 0.85, y + 2.2, WHITE, z, 2); }
    F.box(0, L, h + 0.35, h + 0.72, 0, 0.3, dim(wall, 0.7)); if (street && sd(23) < 0.6) F.plate(0, L, h - H + 0.2, h + 0.3, 0.035, dim(wall, 0.8), WALL);
  },
  mainstreet(F, S, sd, k, si, fl) { // old brick or stucco block with a false front
    const { L } = F, { h } = S, n = Math.max(1, Math.round(L / 7)), U = L / n, trim = sd(2) < 0.5 ? CREAM : [82, 74, 66], gh = Math.min(3.1, h * 0.62);
    for (let i = 0; i < n; i++) {
      const a = i * U + 0.35, b = (i + 1) * U - 0.35, c = SIGN[(si + i * 3 + k) % 7], m = sd(i + k * 3) < 0.5 ? a + (b - a) * 0.5 : a + 1; F.plate(a, b, 0.05, 0.62, 0.05, dim(c, 0.7)); glassRow(F, a + 0.1, m - 0.75, 0.75, gh - 0.35, Math.max(1, Math.round((m - 0.85 - a) / 1.7)), trim, sd(i) * 9); if (b - m > 1.6) glassRow(F, m + 0.75, b - 0.1, 0.75, gh - 0.35, Math.max(1, Math.round((b - m - 0.85) / 1.7)), trim, sd(i + 4) * 9);
      door(F, m, 0.05, dim(c, 0.6), trim, sd(i + 9), 1); F.plate(m - 0.36, m + 0.36, 0.4, 1.95, 0.145, GLASS, PANE, [[0.4, 0], [0.4, 0], [0.4, 1], [0.4, 1]]);
      const y = gh + 0.1; if (sd(i + 20) < 0.6) awning(F, a, b, gh - 0.45, 1.35, c, sd(i + 30) < 0.45); sign(F, a, b, y + 0.25, y + 1.05, c); letters(F, a + 0.5, b - 0.5, y + 0.45, y + 0.85, 0.27, [250, 240, 214], i + S.cx);
      if (h > 5.2) { const w = Math.max(2, Math.round((b - a) / 2.3)); for (let j = 0; j < w; j++) { const s = a + ((b - a) * (j + 0.5)) / w; window_(F, s, 1, h - 1.35, h - 0.1, trim, sd(j + i * 9), 1); } }
      if (i % 2 === 0) F.plate(i * U - 0.0, i * U + 0.3, 0.35, h + 0.4, 0.05, dim(S.wall, 1.08), S.wall[0] < 180 ? BRICK : WALL);
    }
    const up = sd(12) < 0.4 ? 0 : 0.35 + sd(13) * 0.7; if (up) { F.box(0, L, h + 0.7, h + 0.7 + up, -0.3, 0.1, S.wall, S.wall[0] < 180 ? BRICK : WALL, trim, TRIM); F.box(-0.05, L + 0.05, h + 0.6 + up, h + 0.78 + up, -0.34, 0.3, trim); } if (sd(14) < 0.5 && L > 5) { const c = SIGN[(si + 2) % 7], x = L * (sd(15) < 0.5 ? 0.06 : 0.94); F.box(x - 0.1, x + 0.1, gh + 0.5, gh + 1.9, 0.3, 1.35, c, LAMP); F.plate(x - 0.05, x + 0.05, gh + 1.95, gh + 2.05, 0.2, DARK); }
    F.box(0, L, h + 0.35, h + 0.72, 0, 0.35, trim); if (!up) F.box(L * 0.3, L * 0.7, h + 0.7, h + 1.25, -0.28, 0.12, S.wall, S.wall[0] < 180 ? BRICK : WALL, trim); if (!up) F.box(L * 0.3 - 0.1, L * 0.7 + 0.1, h + 1.22, h + 1.4, -0.32, 0.2, trim); // stepped false front
  },
  modernfront(F, S, sd, k, si, fl) { const { L } = F, { h } = S, c = SIGN[(si + k) % 7], n = Math.max(2, Math.round(L / 2)); glassRow(F, 0.5, L - 0.5, 0.5, 2.8, n, DARK, k); door(F, L * 0.5, 0.05, DARK, GREY, 0.6, 1.8); F.box(0.2, L - 0.2, 3, 3.25, 0, 1.5, [206, 202, 192]); F.plate(0.2, L - 0.2, 3.35, h + 0.2, 0.05, sd(3) < 0.5 ? [208, 200, 184] : [112, 118, 120], WALL, [[2000, 0], [2000 + L, 0], [2000 + L, 2], [2000, 2]]); sign(F, L * 0.25, L * 0.75, 3.5, 4.4, c); letters(F, L * 0.25 + 0.6, L * 0.75 - 0.6, 3.72, 4.18, 0.27, [250, 240, 214], S.cx); for (let f = 1; f < fl; f++) if (h > 6) glassRow(F, 0.8, L - 0.8, f * 3.6 + 1.2, f * 3.6 + 2.4, n, DARK, f); },
  stripmall(F, S, sd, k, si) { // 1970s strip: covered walk, sign band, one bay per shop
    const { L } = F, { h } = S, n = Math.max(1, Math.round(L / 8)), U = L / n, band = [214, 204, 184], y = Math.min(3.05, h - 1.3); F.box(0, L, y, h + 0.75, 0, 2.1, band, WALL, [150, 146, 138], FLAT); F.plate(0, L, h + 0.55, h + 0.78, 2.14, SIGN[si]); F.plate(0, L, y, y + 0.14, 2.14, SIGN[si]);
    for (let i = 0; i < n; i++) { const a = i * U, b = a + U, c = SIGN[(si + i * 2 + 1) % 7], m = a + U * (sd(i) < 0.5 ? 0.25 : 0.75); glassRow(F, a + 0.4, b - 0.4, 0.55, 2.6, Math.max(2, Math.round(U / 1.9)), GREY, i + k); door(F, m, 0.05, DARK, GREY, 0.5, 1.5); F.post(a + 0.2, 0, y, 1.9, 0.26, band); const G = { at: (s, y, o) => F.at(s, y, o + 2.1), plate: F.plate, box: F.box }; const yy = y + 0.32, y2 = Math.min(h + 0.42, yy + 1.1); sign(G, a + U * 0.14, b - U * 0.14, yy, y2, c); letters(G, a + U * 0.2, b - U * 0.2, yy + 0.28, y2 - 0.28, 0.27, [250, 242, 220], i + S.cx); } F.post(L - 0.2, 0, y, 1.9, 0.26, band);
  },
  cornerstore(F, S, sd, k, si) { const { L } = F, { h } = S, c = SIGN[(si + 1) % 7]; const n = Math.max(2, Math.round(L / 2.2)); glassRow(F, 0.6, L - 0.6, 0.6, 2.6, n, WHITE, k); door(F, L * 0.4, 0.05, DARK, WHITE, 0.5, 1.7); F.box(-0.15, L + 0.15, h - 0.75, h + 0.75, 0, 0.5, c, TRIM, WHITE); F.plate(-0.15, L + 0.15, h + 0.35, h + 0.55, 0.53, WHITE); F.plate(L * 0.2, L * 0.8, h - 0.5, h + 0.2, 0.53, [248, 244, 232], LAMP); letters(F, L * 0.25, L * 0.75, h - 0.35, h + 0.05, 0.56, c, S.cx); F.lean(0.2, L - 0.2, 3.35, 0.05, 2.95, 1.5, dim(c, 0.9), TRIM, WHITE); for (let i = 0; i < 2; i++) F.box(L * 0.75 + i * 0.95, L * 0.75 + 0.8 + i * 0.95, 0.05, 1.5, 0.1, 0.7, i ? [206, 60, 48] : [228, 232, 232]); },
  autoshop(F, S, sd, k, si) { // bays with overhead doors, office corner
    const { L } = F, { h } = S, c = SIGN[si], bay = Math.min(6, Math.floor((L - 4) / 4.4)), dh = Math.min(3.3, h - 0.9); if (bay < 1) return front_.office(F, S, sd, k, si, 1); const o = L - 4, U = o / bay; for (let i = 0; i < bay; i++) { garage(F, U * (i + 0.5), Math.min(3.7, U - 0.6), dh, [226, 226, 218], c, 5); F.plate(U * (i + 0.5) - 1.3, U * (i + 0.5) + 1.3, dh * 0.62, dh * 0.76, 0.1, GLASS, PANE, [[0.5, 0], [0.5, 0], [0.5, 1], [0.5, 1]]); }
    glassRow(F, o + 0.4, L - 1.6, 0.8, 2.5, 1, WHITE, k); door(F, L - 0.85, 0.05, c, WHITE, 0.4, 0.95); F.plate(0, L, h - 0.35, h + 0.45, 0.04, c); sign(F, L * 0.3, L * 0.7, h - 0.45, h + 0.6, [240, 236, 224]); letters(F, L * 0.33, L * 0.67, h - 0.2, h + 0.35, 0.27, c, S.cx); for (let i = 0; i < 3; i++) F.box(o + 0.4 + i * 0.5, o + 0.85 + i * 0.5, 0, 0.75, 0.15, 0.65, DARK);
  },
  office(F, S, sd, k, si, fl, E = []) { const { L } = F, { h } = S, n = Math.max(2, Math.round(L / 2.1)); fl = Math.max(1, fl); const fh = h / fl; for (let f = 0; f < fl; f++) { glassRow(F, 0.7, L - 0.7, f * fh + 0.95, f * fh + 2.35, n, sd(1) < 0.5 ? DARK : WHITE, k + f); if (f) F.plate(0, L, f * fh - 0.1, f * fh + 0.2, 0.04, dim(S.wall, 0.8), WALL); } const m = L * 0.5; F.plate(m - 1.7, m + 1.7, 0, Math.min(h, 3.2), 0.1, dim(S.wall, 0.75), BRICK); const G = { at: (s, y, o) => F.at(s, y, o + 0.1), plate: F.plate }; door(G, m, 0.05, GREY, WHITE, 0.6, 1.8); F.box(m - 2.2, m + 2.2, 2.65, 2.95, 0, 1.9, [214, 210, 200]); for (const e of [-2, 2]) F.post(m + e, 0, 2.65, 1.7, 0.2, GREY); if (S.use !== 'civic') { sign(F, L * 0.68, L * 0.92, h - 0.75, h + 0.05, SIGN[si]); } else if (F === E.reduce((p, q) => (q.role === 'front' && (!p || q.L > p.L) ? q : p), null)) { F.post(L * 0.86, 0, h + 5, 3, 0.14, WHITE); for (const [a, b, c] of [[0, 0.5, RED_], [0.5, 1.5, WHITE], [1.5, 2, RED_]]) F.plate(L * 0.86 + a, L * 0.86 + b, h + 3.8, h + 4.9, 3, c); } },
  school(F, S, sd, k, si, fl) { const { L } = F, { h } = S, f2 = Math.max(1, Math.round(h / 4.2)), n = Math.max(1, Math.round(L / 7)), U = L / n, c = [SIGN[1], SIGN[2], SIGN[5]][Math.floor(sd(2) * 3)]; for (let f = 0; f < f2; f++) for (let i = 0; i < n; i++) if (sd(i * 3 + 7) > 0.12) { glassRow(F, i * U + 0.7, (i + 1) * U - 0.7, f * 3.8 + 1, f * 3.8 + 2.7, 3, WHITE, i + f * 7); F.plate(i * U + 0.6, (i + 1) * U - 0.6, f * 3.8 + 0.35, f * 3.8 + 0.88, 0.05, c); } if (L > 12) { const m = U * ((n >> 1) + 0.5); F.box(m - 3, m + 3, 0, Math.min(h + 0.2, 4.6), 0, 0.5, RED, BRICK, CONC); const G = { at: (s, y, o) => F.at(s, y, o + 0.5), plate: F.plate }; door(G, m - 1.05, 0.05, c, WHITE, 0.7, 1.9); door(G, m + 1.05, 0.05, c, WHITE, 0.7, 1.9); F.box(m - 3.6, m + 3.6, 2.8, 3.1, 0.5, 3.2, WHITE); for (const e of [-3.3, 3.3]) F.post(m + e, 0, 2.8, 3, 0.26, WHITE); } },
  motel(F, S, sd, k, si, fl) { // two floors of doors on an open gallery
    const { L } = F, { h } = S, f2 = h > 5 ? 2 : 1, n = Math.max(1, Math.floor(L / 4.1)), U = L / n; for (let f = 0; f < f2; f++) { const y = f * 2.85 + 0.1; if (f) { F.box(0, L, y - 0.18, y, 0, 1.5, WHITE, TRIM, [178, 172, 160]); rail(F, 0, L, y, 1.48, DARK); } for (let i = 0; i < n; i++) { door(F, i * U + 0.9, y, SIGN[si], WHITE, null, 0.95); window_(F, i * U + 2.6, 1.5, y + 0.75, y + 2.05, WHITE, sd(i + f * 40), 2); if (f === f2 - 1 && i % 2 === 0) F.post(i * U + 0.12, 0, h, 1.4, 0.16, WHITE); } } F.box(0, L, h - 0.1, h + 0.3, 0, 1.75, dim(SIGN[si], 0.9), TRIM, S.roof, FLAT); if (L > 14) { sign(F, 0.6, 4.6, h + 0.5, h + 1.9, SIGN[(si + 3) % 7]); letters(F, 1, 4.2, h + 0.95, h + 1.5, 0.27, [252, 244, 222], S.cx); }
  },
  bigbox(F, S, sd, k, si) { const { L } = F, { h } = S, c = SIGN[si], n = Math.max(1, Math.floor(L / 9)), U = L / n; F.plate(0, L, h - 1, h - 0.35, 0.04, c); F.plate(0, L, 0.35, 1.3, 0.04, dim(S.wall, 0.78), BRICK); for (let i = 0; i <= n; i++) F.box(Math.min(L - 0.7, i * U), Math.min(L, i * U + 0.7), 0, h + 0.3, 0, 0.3, dim(S.wall, 0.9), WALL, WHITE); if (L < 14) return; const m = L * (0.35 + sd(k) * 0.3), w = Math.min(7, L * 0.2); F.box(m - w, m + w, 0, h + 1.8, 0, 1.1, [222, 216, 202], WALL, WHITE); const G = { at: (s, y, o) => F.at(s, y, o + 1.1), plate: F.plate, box: F.box }; glassRow(G, m - w * 0.6, m + w * 0.6, 0.1, 3, 6, DARK, k); sign(G, m - w * 0.75, m + w * 0.75, h - 1.1, h + 0.9, c); letters(G, m - w * 0.6, m + w * 0.6, h - 0.55, h + 0.35, 0.27, [252, 246, 228], S.cx); F.box(m - w * 0.8, m + w * 0.8, 3.3, 3.6, 1.1, 3.4, WHITE); },
  docks(F, S, sd, k, si) { const { L } = F, { h } = S, n = Math.max(1, Math.floor((L - 6) / 5.2)); for (let i = 0; i < n; i++) { const s = 6 + (i + 0.5) * 5.2; if (s > L - 1.8) break; garage(F, s, 2.9, 3.7, [220, 220, 212], DARK, 6); F.box(s - 1.7, s + 1.7, 0.85, 1.2, 0, 0.35, DARK); F.lean(s - 1.9, s + 1.9, 4.3, 0.05, 4, 1.2, [120, 126, 130], TRIM, GREY); } glassRow(F, 0.6, 3.6, 0.9, 2.4, 2, WHITE, k); door(F, 4.6, 0.05, SIGN[si], WHITE, 0.5, 1); F.plate(0, L, h - 0.6, h - 0.2, 0.04, SIGN[si]); sign(F, 0.6, 5, h - 1.6, h - 0.75, SIGN[si]); },
  hall(F, S, sd, k) { // City Hall: red-brown brick, white-framed paired windows and cornices, two-storey centre with a stepped parapet (photo)
    const { L } = F, { h } = S; F.plate(0, L, 0.35, 0.95, 0.04, [206, 198, 180]); F.box(0, L, h + 0.1, h + 0.55, 0, 0.3, WHITE); F.plate(0, L, 3.65, 3.95, 0.05, WHITE); const door_ = F.nx > 0.8 && L > 6 && L < 7.5 && Math.abs(F.p[1] + 12) < 6; if (!door_) { const n = Math.floor(L / 3.4); for (let i = 0; i < n; i++) { const m = (L * (i + 0.5)) / n; window_(F, m, 1.9, 1.35, 3.1, WHITE, sd(i + k * 9), 2); window_(F, m, 1.9, 4.9, 6.7, WHITE, sd(i + k * 5 + 60), 2); } return; }
    F.box(0.1, L - 0.1, 0, h + 1.4, -3.6, 0.7, S.wall, BRICK, S.roof, FLAT); F.box(0.05, L - 0.05, h + 1.3, h + 1.5, 0.3, 0.78, WHITE); F.box(L * 0.25, L * 0.75, h + 1.4, h + 2.3, 0.1, 0.7, S.wall, BRICK, WHITE); { const K = new Face([F.at(L - 0.1, 0, -3.6)[0], F.at(L - 0.1, 0, -3.6)[2]], [F.at(0.1, 0, -3.6)[0], F.at(0.1, 0, -3.6)[2]]); K.plate(0, K.L, h, h + 1.4, 0, S.wall, BRICK); } const G = { at: (s, y, o) => F.at(s, y, o + 0.7), plate: F.plate, box: F.box, L }; G.plate(L * 0.25 - 0.1, L * 0.75 + 0.1, h + 2.2, h + 2.42, 0.06, WHITE); G.plate(0, L * 0.25, h + 1.3, h + 1.5, 0.06, WHITE); G.plate(L * 0.75, L, h + 1.3, h + 1.5, 0.06, WHITE); G.plate(L / 2 - 0.9, L / 2 + 0.9, h + 1.05, h + 1.75, 0.06, [222, 214, 196]);
    G.plate(0.9, L - 0.9, 0.05, 3.35, 0.05, WHITE); for (const e of [-1.5, 0, 1.5]) { G.plate(L / 2 + e - 0.62, L / 2 + e + 0.62, 0.1, 2.5, 0.09, [196, 76, 44]); G.plate(L / 2 + e - 0.4, L / 2 + e + 0.4, 1, 2.2, 0.12, GLASS, PANE, [[0.6, 0], [0.6, 0], [0.6, 1], [0.6, 1]]); } G.box(0.6, L - 0.6, 3.5, 4.35, 0, 0.3, WHITE); letters(G, 1.1, L - 1.1, 3.72, 4.12, 0.33, [92, 66, 54], 5); for (const e of [-1.7, 0, 1.7]) window_(G, L / 2 + e, 1.2, 5, 6.9, WHITE, e + 2.5, 1); F.box(0.4, L - 0.4, 0, 0.3, 0.7, 2.4, CONC); F.post(L + 4, 0, 11, 5, 0.16, WHITE); for (const [a, b, c] of [[4, 4.6, RED_], [4.6, 5.8, WHITE], [5.8, 6.4, RED_]]) F.plate(L + a, L + b, 9.5, 10.8, 5, c);
  },
  post(F, S, sd, k) { const { L } = F, { h } = S, st = [214, 204, 182]; F.plate(0, L, 0.35, 1.3, 0.05, st); F.box(0, L, h - 0.55, h, 0, 0.3, st); F.plate(0, L, h + 0.45, h + 0.7, 0.05, st); const n = Math.floor(L / 3.3); for (let i = 0; i < n; i++) { const m = (L * (i + 0.5)) / n; window_(F, m, 1.5, 1.7, 3.7, st, sd(i + k * 9), 2); const a = 0.88; for (let j = 0; j < 6; j++) { const p = (j / 6) * Math.PI, q = ((j + 1) / 6) * Math.PI; B.tri(F.at(m, 3.7, 0.045), F.at(m + Math.cos(p) * a, 3.7 + Math.sin(p) * a, 0.045), F.at(m + Math.cos(q) * a, 3.7 + Math.sin(q) * a, 0.045), st, TRIM, tile, UV0); B.tri(F.at(m, 3.72, 0.075), F.at(m + Math.cos(p) * 0.72, 3.72 + Math.sin(p) * 0.72, 0.075), F.at(m + Math.cos(q) * 0.72, 3.72 + Math.sin(q) * 0.72, 0.075), GLASS, PANE, tile, [[0.3, 0.9], [0.3, 0.9], [0.3, 0.9]]); } window_(F, m, 1.6, 5.6, 7.5, st, sd(i + k * 5 + 60), 2); } },
};
// ---------- industry ----------
function steelShop(S, ctx, face) {
  const { h, area, id, cx, cz, r1, r2 } = S, sd = (k) => rand(cx + k * 1.7, cz - k * 1.3), { E, main } = sides(S, ctx, face), c = [SIGN[1], [112, 44, 40], SIGN[2], DARK][Math.floor(sd(1) * 4)], dh = Math.min(4.6, h - 0.7); S.ws = WALL; S.lap = 2000; let k = 0;
  for (const F of E) {
    k++; const { L } = F; if (L < 0.02) continue; F.plate(0, L, 0, 1, 0, sd(2) < 0.6 ? c : dim(S.wall, 0.8), WALL, [[2000, 0], [2000 + L, 0], [2000 + L, 1], [2000, 1]]); F.plate(0, L, 1, h, 0, S.wall, WALL, [[2000, 1], [2000 + L, 1], [2000 + L, h], [2000, h]]); if (F.shut || L < 2.5) continue; F.plate(0, 0.24, 0, h, 0.03, c); F.plate(L - 0.24, L, 0, h, 0.03, c);
    if (F.role === 'side' && L < 30) { if (L > 6) for (let i = 0; i < Math.min(4, Math.floor(L / 6)); i++) window_(F, 3 + i * 6, 1.4, 2.2, 2.9, WHITE, sd(i + k), 2); continue; } const w = id === 'warehouse' ? 3.6 : id === 'smallshop' ? 3 : 4.3, off = L > 11 ? 4 : L > 6.5 ? 1.8 : 0, n = Math.min(id === 'warehouse' ? 8 : 5, Math.max(1, Math.floor((L - off) / (w + 1.8)))), U = (L - off) / n;
    if (w < L - 0.5) for (let i = 0; i < n; i++) { const s = off + U * (i + 0.5); garage(F, s, Math.min(w, U - 0.5), dh, sd(3) < 0.5 ? [228, 228, 222] : dim(c, 1.25), F.role === 'front' ? c : GREY, 5); F.plate(s - 0.35, s + 0.35, dh + 0.3, dh + 0.5, 0.14, [248, 234, 190], LAMP); if (id === 'warehouse' && F.role === 'back') F.box(s - w / 2, s + w / 2, 0.9, 1.2, 0, 0.35, DARK); }
    if (off) { door(F, 1, 0.05, WHITE, c, 0.4, 0.95); if (off > 3) window_(F, 2.75, 1.4, 1, 2.1, WHITE, sd(k + 9), 2); if (F === main) { F.box(0.2, Math.min(off, 3.8), 2.55, 2.75, 0, 1.2, c); if (h > 4.8) { sign(F, 0.4, Math.min(L * 0.4, 6), h - 1.45, h - 0.5, [240, 236, 226]); letters(F, 0.8, Math.min(L * 0.4, 6) - 0.4, h - 1.2, h - 0.75, 0.27, c, cx); } } }
    if (sd(6) < 0.4) for (const e of [off + 0.1]) F.post(e, 0, 1.1, 1.2, 0.2, [226, 182, 60]);
  }
  if (!S.rects) { slopedIn(S, true); return; } const R = gables(S, true, dim(S.wall, 0.86)), r = R[0], n = Math.min(6, Math.max(1, Math.floor((r.s1 - r.s0) / 9))), a = (-S.ang * Math.PI) / 180; for (let i = 0; i < n; i++) { const p = r.V(r.s0 + ((r.s1 - r.s0) * (i + 0.5)) / n, r.m, 0); boxAt(p[0], p[2], 0.45, 0.45, Math.cos(a), Math.sin(a), r.t - 0.15, r.t + 0.65, GREY, TRIM, [196, 200, 200]); }
}
function tank(S) {
  const { P, h, wall, area, kind, id, cx, cz, r1 } = S, n = P.length, big = id === 'bigtank', bin = kind === 'bin', band = dim(wall, 0.84), dirs = bin ? Math.floor(h / 1.6) : big ? 3 : 2; let u = 0; const W = [];
  for (let i = 0; i < n; i++) { const F = new Face(P[i], P[(i + 1) % n]); W.push(F); F.plate(0, F.L, 0, h, 0, wall, PLAIN); F.plate(0, F.L, h - 0.18, h + 0.04, 0.03, band); F.plate(-0.1, F.L + 0.1, 0, 0.22, 0.16, CONC); for (let k = 1; k < dirs; k++) F.plate(0, F.L, (h * k) / dirs - 0.05, (h * k) / dirs + 0.05, 0.03, band); }
  tankTop(S); if (area < 14 && !bin) return; const L0 = W[Math.floor(r1 * n) % n], m = L0.L / 2, y1 = h + 1; // ladder with a cage, and a rail round the roof
  for (const e of [-0.28, 0.28]) L0.post(m + e, 0.2, y1, 0.25, 0.07, GREY); for (let y = 0.6; y < h; y += big ? 1 : 0.8) L0.plate(m - 0.28, m + 0.28, y, y + 0.07, 0.27, GREY); if (h > 6) for (let y = 3; y < h; y += 1.6) L0.box(m - 0.42, m + 0.42, y, y + 0.09, 0.05, 0.85, [214, 172, 62]);
  if (!bin) for (const F of W) { F.plate(0, F.L, h + 0.95, h + 1.05, -0.05, GREY); F.plate(0, F.L, h + 0.5, h + 0.57, -0.05, GREY); F.plate(-0.04, 0.04, h, h + 1, -0.05, GREY); }
  if (big) { const k = Math.floor(n * 0.6), turns = Math.min(n - 2, Math.round(n * 0.4)); for (let i = 0; i < turns; i++) { const F = W[(k + i) % n], y0 = (h * i) / turns, y2 = (h * (i + 1)) / turns, g = [226, 226, 218]; quad(F.at(0, y0, 0.1), F.at(F.L, y2, 0.1), F.at(F.L, y2, 0.95), F.at(0, y0, 0.95), [150, 152, 150], FLAT, UV0); quad(F.at(0, y0 + 0.9, 0.95), F.at(F.L, y2 + 0.9, 0.95), F.at(F.L, y2 + 1, 0.95), F.at(0, y0 + 1, 0.95), g, TRIM, UV0); quad(F.at(0, y0 - 0.15, 0.95), F.at(F.L, y2 - 0.15, 0.95), F.at(F.L, y2 + 0.05, 0.95), F.at(0, y0 + 0.05, 0.95), GREY, TRIM, UV0); } }
}
function plant(S) { // process units, pipe racks and stacks
  const { P, h, wall, kind, roof, area, cx, cz } = S, sd = (k) => rand(cx + k * 1.7, cz - k * 1.3), y0 = kind === 'rack' ? h - 2 : 0, W = []; for (let i = 0; i < P.length; i++) { const F = new Face(P[i], P[(i + 1) % P.length]); W.push(F); F.plate(0, F.L, y0, h, 0, wall, kind === 'rack' ? PLAIN : WALL); }
  cap(P, h, kind === 'stack' ? [90, 90, 90] : roof, FLAT);
  if (kind === 'rack') { rackLegs(S); const F = [...W].sort((a, b) => b.L - a.L)[0], w = Math.min(...W.filter((q) => q.L > 0.5).map((q) => q.L)); for (let i = 0; i < 4; i++) { const o = -w * (0.14 + i * 0.24), r = 0.16 + sd(i) * 0.16; F.box(0, F.L, h, h + r * 2, o - r, o + r, [[196, 200, 198], [168, 172, 168], [150, 108, 82], [204, 196, 172]][i], TRIM); } return; }
  if (kind === 'stack') { for (const y of [h * 0.55, h - 1.6]) for (const F of W) { F.box(-0.3, F.L + 0.3, y - 0.12, y, 0, 0.9, GREY, TRIM, GREY, TRIM, false); F.plate(-0.3, F.L + 0.3, y + 0.85, y + 0.95, 0.9, GREY); } const F = W[0]; for (const e of [-0.25, 0.25]) F.post(F.L / 2 + e, 0, h, 0.2, 0.07, GREY); return; }
  for (const F of W) { if (F.L < 1.5) continue; F.plate(0, F.L, h + 0.9, h + 1.02, -0.05, [214, 180, 84]); F.plate(0, F.L, h + 0.45, h + 0.53, -0.05, [214, 180, 84]); if (area > 24) { const n = Math.min(5, Math.floor(F.L / 3)); for (let i = 0; i < n; i++) if (sd(i + F.L) < 0.6) F.box((F.L * (i + 0.5)) / n - 0.22, (F.L * (i + 0.5)) / n + 0.22, 0, h * (0.5 + sd(i) * 0.45), 0, 0.42, sd(i + 9) < 0.5 ? [204, 206, 202] : [168, 160, 146]); if (h > 6) F.box(0, F.L, h * 0.5 - 0.1, h * 0.5, 0, 0.9, GREY); } }
}

// ---------- near level ----------
// ctx: { turf, near } where near lists the plans of the buildings around this one. face: [x,z] the way it should look, when the caller knows
export function buildNear(buf, kinds, b, ctx, face) {
  const S = plan(kinds, b); B = buf; tile = S.tile; const k = S.kind;
  if (S.id === 'church') church(S, ctx, face); else if (k === 'house' || k === 'row' || k === 'mobile') house(S, ctx, face); else if (k === 'apt') walkup(S, ctx, face); else if (k === 'shed') shed(S, ctx, face); else if (k === 'flat') flat(S, ctx, face); else if (k === 'metal') steelShop(S, ctx, face); else if (k === 'tank' || k === 'bin') tank(S); else plant(S);
}
// a high-rise remembers where it stands, so it can sink into the street when it is in your way (map.js, sink)
function stand(buf, S) { const t = TOWN.city && S.h > 13 && !S.own; buf.mx = t ? Math.round((S.cx + 8192) * 4) : 0; buf.mz = t ? Math.round((S.cz + 8192) * 4) : 0; }
export const addBuilding = (buf, kinds, b, level = 'far', face) => b.gone ? undefined : stand(buf, plan(kinds, b)) || (level === 'near' ? buildNear(buf, kinds, b, null, face) : buildFar(buf, kinds, b));

// builds a whole chunk in slices: step(ms) until it returns true, then mesh(material)
export function buildDetail(raw, kinds, turf) {
  raw = raw.filter((b) => !b.gone);
  const buf = new Detail(Math.min(300000, 3000 + raw.length * 760)), L = raw.map((b) => { const S = plan(kinds, b); if (!S.R) { let r = 0; for (const q of S.P) r = Math.max(r, Math.abs(q[0] - S.cx), Math.abs(q[1] - S.cz)); S.R = r + 0.8; } return S; }); let i = 0;
  return {
    step(ms = 1e9) { const t = performance.now(); while (i < L.length) { const S = L[i++]; stand(buf, S); const near = L.filter((q) => q !== S && Math.abs(q.cx - S.cx) < q.R + S.R + 5 && Math.abs(q.cz - S.cz) < q.R + S.R + 5); buildNear(buf, kinds, S.b, { turf, near }); if (performance.now() - t > ms) break; } return i >= L.length; },
    mesh: (mat) => buf.mesh(mat), get triangles() { return buf.n / 3; },
  };
}
export const styleOf = (kinds, b) => plan(kinds, b).id;

// the two border markers whose bases show in the aerial view: 30 m (100 ft) steel obelisks shaped like survey stakes, split down the middle on the border line
export function buildMarkers(buf) {
  B = buf; tile = 4095; const col = [206, 74, 44]; for (const [x, y] of [[56, -60], [56, -109]]) { boxAt(x, -y, 3.4, 2.6, 1, 0, 0, 0.5, CONC, TRIM); boxAt(x, -y, 2.7, 1.9, 1, 0, 0.5, 0.9, [196, 190, 176], TRIM); for (const s of [-1, 1]) {
    const w = 0.75, d = 0.9, X = x + s * 1.05, C = [[X - w, -y - d], [X - w, -y + d], [X + w, -y + d], [X + w, -y - d]], at = (k) => C.map(([a, b]) => [x + (a - x) * k, -y + (b + y) * k]), T = at(0.55);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, inner = s > 0 ? i === 0 : i === 2; quad([C[i][0], 0.9, C[i][1]], [C[j][0], 0.9, C[j][1]], [T[j][0], 28.6, T[j][1]], [T[i][0], 28.6, T[i][1]], inner ? [132, 46, 30] : col, PLAIN, [[0, 0], [1, 0], [1, 30], [0, 30]]); const top = [x + s * 0.2, 30.4, -y]; B.tri([T[i][0], 28.6, T[i][1]], [T[j][0], 28.6, T[j][1]], top, [222, 92, 56], PLAIN, tile, UV0); }
    for (const [y0, y1] of [[6, 6.3], [12, 12.25], [18, 18.2], [24, 24.2]]) { const A = at(1.02 - 0.45 * (y0 / 28.6)), Z = at(1.02 - 0.45 * (y1 / 28.6)); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [Z[j][0], y1, Z[j][1]], [Z[i][0], y1, Z[i][1]], [236, 214, 176], TRIM, UV0); } }
  } }
}
export function inside(P, x, z, m) {
  let c = false, d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; if (!m) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
  }
  return c && (!m || d >= m);
}

// ---------- wall kits for the player's own buildings (home-art.js) ----------
// p, q: the two ends of the wall on the ground as [x, z], ordered so that it looks away from the building
export function facade(buf, tl, id, p, q, o) { B = buf; tile = tl; const F = new Face(p, q), sd = (k) => rand(o.seed + k * 1.7, k * 1.3); front_[id](F, { h: o.h, wall: o.wall, roof: o.roof || GREY, cx: o.seed, cz: 0, use: 'own', S: 1 }, sd, 1, o.sign || 0, Math.max(1, Math.round(o.h / 3.6)), []); }
// rows of real windows, with balconies when asked
export function windows(buf, tl, p, q, o) {
  B = buf; tile = tl; const F = new Face(p, q), n = Math.max(1, Math.round(F.L / (o.bay || 3.2))), U = F.L / n, trim = o.trim || WHITE, fh = (o.y1 - o.y0) / o.floors;
  for (let f = 0; f < o.floors; f++) { const y = o.y0 + f * fh; for (let i = 0; i < n; i++) { const m = U * (i + 0.5), z = rand(o.seed + i * 3.1, f * 7.7 + F.nx); if (i === o.skip) continue;
    if (o.balcony && (f || o.y0 > 3)) { F.plate(m - U * 0.36, m + U * 0.36, y + 0.05, y + fh * 0.76, 0.04, trim); for (const e of [-1, 1]) F.plate(m + (e < 0 ? -U * 0.33 : 0.04), m + (e < 0 ? -0.04 : U * 0.33), y + 0.1, y + fh * 0.72, 0.07, GLASS, PANE, [[z, 0], [z, 0], [z, 1], [z, 1]]);
      F.box(m - U * 0.42, m + U * 0.42, y - 0.14, y + 0.06, 0, 1.5, trim, TRIM, [178, 172, 160]); F.plate(m - U * 0.42, m + U * 0.42, y + 0.98, y + 1.1, 1.5, o.rail || DARK); F.plate(m - U * 0.4, m + U * 0.4, y + 0.16, y + 0.95, 1.48, o.glass || [128, 158, 172], TRIM); }
    else window_(F, m, Math.min(1.9, U * 0.56), y + fh * 0.27, y + fh * 0.76, trim, z, 2); }
    if (o.belt && f && f % o.belt === 0) F.box(0, F.L, y - 0.12, y + 0.12, 0, 0.16, trim); }
}
// glass wall: floor lines, thin fins, panes
export function curtain(buf, tl, p, q, o) {
  B = buf; tile = tl; const F = new Face(p, q), n = Math.max(2, Math.round(F.L / 2.4)), U = F.L / n, fl = Math.max(1, Math.round((o.y1 - o.y0) / 3.5)), fh = (o.y1 - o.y0) / fl, col = o.col || GLASS;
  for (let f = 0; f < fl; f++) { const y = o.y0 + f * fh; F.plate(0, F.L, y, y + 0.55, 0.03, dim(col, 0.62)); for (let i = 0; i < n; i++) { const z = rand(o.seed + i * 3.1, f * 5.3 + F.nz); F.plate(i * U + 0.05, (i + 1) * U - 0.05, y + 0.6, y + fh - 0.04, 0.04, dim(col, 0.9 + z * 0.2), PANE, [[z, 0], [z, 0], [z, 1], [z, 1]]); } }
  for (let i = 0; i <= n; i += o.fins || 1) F.box(i * U - 0.07, i * U + 0.07, o.y0, o.y1, 0, 0.22, o.fin || WHITE);
}
export function litSign(buf, tl, p, q, y0, y1, col, ink, seed, legs) { B = buf; tile = tl; const F = new Face(p, q), L = F.L, H = y1 - y0; F.box(0, L, y0, y1, -0.3, 0.12, dim(col, 0.7)); F.plate(0.12, L - 0.12, y0 + 0.12, y1 - 0.12, 0.14, col, LAMP); letters(F, L * 0.12, L * 0.88, y0 + H * 0.28, y1 - H * 0.28, 0.17, ink || [255, 246, 222], seed); if (legs) for (const s of [L * 0.15, L * 0.85]) F.post(s, y0 - legs, y0, -0.1, 0.18, DARK); }

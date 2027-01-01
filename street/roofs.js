// The colour of every roof, picked from where the house stands (roofs.js). The houses (arch.js) and the painted ground far away (paint.js) both ask here, so they always agree.
export const TOWN_ROOFS = [[188, 84, 42], [168, 74, 40], [138, 74, 48], [96, 74, 62], [112, 84, 66], [108, 116, 126], [86, 94, 106]];
export const METAL_ROOFS = [[181, 98, 58], [148, 74, 44], [86, 94, 106], [108, 116, 126], [128, 138, 150], [148, 158, 168]];
export const TOWER_ROOF = [112, 116, 120];
const rand = (x, y) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
export function roofOf(k, x, y, h = 5) {
  // k: 0 house, 1 row, 2 apartments, 3 mobile home, 4 shed, 5 metal shop, 6 flat roof. x, y in metres, north up
  const z = -y,
    r1 = rand(x, z),
    r2 = rand(z, x + 3);
  if (k <= 4) {
    // neighbouring lots lean towards one family of roofs
    const block = rand(Math.floor(x / 85) + 17, Math.floor(z / 85) - 31),
      red = 0.45 + (block - 0.5) * 0.34,
      brown = red + (1 - red) * 0.5,
      i = r1 < red ? Math.floor((r1 / red) * 3) : r1 < brown ? 3 + Math.floor(((r1 - red) / (brown - red)) * 2) : 5 + Math.floor(((r1 - brown) / (1 - brown)) * 2);
    return TOWN_ROOFS[Math.min(6, i)];
  }
  if (k === 5) return METAL_ROOFS[Math.floor(r2 * METAL_ROOFS.length)];
  if (k === 6) {
    const s = Math.round((r2 - 0.5) * 26);
    return h > 26 ? TOWER_ROOF.map((v) => v + s) : [150 + s, 140 + s, 130 + s];
  }
  if (k === 7) return r1 < 0.66 ? [226, 226, 218] : r1 < 0.84 ? [196, 204, 208] : [204, 192, 166]; // tanks: white, bare steel, sand
  return [150, 150, 146];
}

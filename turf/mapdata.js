// The 86 real blocks of Lloyd, in the shape the rules want.
export function blocks(turf, town) {
  const M = { ids: town.ids, at: {}, size: town.size, sec: {}, name: town.name, nb: town.nb, secName: turf.sections.map((q) => q.name), lots: {} };
  for (const i of town.ids) { const t = turf.tiles[i]; M.at[i] = [t.c[0] / 10, t.c[1] / 10]; M.sec[i] = t.s; M.lots[i] = t.g.reduce((a, g) => a + [...g[7]].filter((c) => c === '1').length, 0); }
  return M;
}

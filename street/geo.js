// Small sums everybody needs: the map, the works' threads and the game.
export const rand = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
// is a spot inside an outline, or closer than m metres to it?
export function inside(P, x, z, m) {
  let c = false, d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; if (!m) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
  }
  return c && (!m || d >= m);
}

// The houses of the map in one row of numbers for each 512 m square, so handing them to another thread costs nothing. A building only becomes
// a list with outlines (prints) where somebody asks for it: around your base, the streets you raid.
// One building: how many numbers, kind, tile, height (0.1 m), roof r g b, angle, middle x y, how many boxes, the boxes, 1 and a wall colour when it has its own,
// age, use, 1 and its skin (r g b, style) when it is a landmark, 1 when a landmark stands in its place, how many corners, the corners
export const USE = ['', 'church', 'school', 'hospital', 'fire', 'civic', 'motel', 'gas', 'auto', 'bank', 'big', 'food', 'corner', 'office', 'condo'];
export function put(o, b) {
  const at = o.length,
    [k, t, h, c, ring, a, m, R] = b,
    own = b[8],
    skin = b.skin;
  o.push(0, k, t, h, c[0], c[1], c[2], a, m[0], m[1], R ? R.length : 0);
  if (R) for (const r of R) o.push(r[0], r[1], r[2], r[3]);
  if (own) o.push(1, own[0], own[1], own[2]);
  else o.push(0);
  o.push(b[9] ?? -1, b[10] === undefined ? -1 : USE.indexOf(b[10]));
  if (skin) o.push(1, skin[0][0], skin[0][1], skin[0][2], skin[1]);
  else o.push(0);
  o.push(b.gone ? 1 : 0, ring.length / 2);
  for (let i = 0; i < ring.length; i++) o.push(ring[i]);
  o[at] = o.length - at;
}
export function heads(A, f) {
  // only where every building stands and how high it is, in metres: f(x, y, h)
  for (let at = 0; at < A.length; at += A[at]) f(A[at + 8] / 10, A[at + 9] / 10, A[at + 3] / 10);
}
export function prints(A) {
  // every building of a square with its outline in metres, on the map's own axes (x east, z south): { n: its number in the square, kind, x, y, h, P, area }
  const L = [];
  for (let at = 0, n = 0; at < A.length; at += A[at], n++) {
    let i = at + 11 + A[at + 10] * 4;
    i += A[i] ? 4 : 1;
    i += 2;
    i += A[i] ? 5 : 1;
    i++;
    const m = A[i++],
      P = new Array(m);
    for (let k = 0; k < m; k++, i += 2) P[k] = [A[i] / 10, -A[i + 1] / 10];
    let a = 0;
    for (let k = 0; k < m; k++) {
      const q = P[(k + 1) % m];
      a += P[k][0] * q[1] - q[0] * P[k][1];
    }
    L.push({ n, kind: A[at + 1], x: A[at + 8] / 10, y: A[at + 9] / 10, h: A[at + 3] / 10, P, area: Math.abs(a) / 2 });
  }
  return L;
}
export function take(A) {
  const L = [];
  for (let at = 0; at < A.length; at += A[at]) {
    let i = at + 11;
    const nr = A[at + 10],
      R = nr ? [] : 0;
    for (let r = 0; r < nr; r++, i += 4) R.push([A[i], A[i + 1], A[i + 2], A[i + 3]]);
    const b = [A[at + 1], A[at + 2], A[at + 3], [A[at + 4], A[at + 5], A[at + 6]], null, A[at + 7], [A[at + 8], A[at + 9]], R];
    if (A[i++]) {
      b[8] = [A[i], A[i + 1], A[i + 2]];
      i += 3;
    }
    const age = A[i++],
      use = A[i++];
    if (age >= 0) b[9] = age;
    if (use >= 0) b[10] = USE[use];
    if (A[i++]) {
      b.skin = [[A[i], A[i + 1], A[i + 2]], A[i + 3]];
      i += 4;
    }
    if (A[i++]) b.gone = true;
    const n = A[i++] * 2;
    b[4] = Array.from(A.subarray(i, i + n));
    L.push(b);
  }
  return L;
}

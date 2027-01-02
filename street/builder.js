// The pen everything solid on the map is drawn with: a growing list of triangles, ready for the graphics card. Nothing of the page or the
// graphics in here, so the same drawing code also runs off the page's own thread (works.js).
import { TOWN } from './towns.js';
const MID = !!TOWN.city; // in a city a high-rise remembers where it stands, so it can sink into the street when it is in your way (map.js, sink). In steps of 2 m, 0 = never
export const NOBODY = 16383; // the number of a building that belongs to no block
export const stake = (x, z) => [Math.round(x / 2) || 1, Math.round(z / 2)];

export class Builder {
  constructor(n = 1500) {
    this.n = this.mx = this.mz = 0;
    this.room(n);
  }
  room(cap) {
    const g = (T, k, old) => {
      const a = new T(cap * k);
      if (old) a.set(old);
      return a;
    };
    this.cap = cap;
    this.P = g(Float32Array, 3, this.P);
    this.N = g(Int8Array, 3, this.N);
    this.C = g(Uint8Array, 3, this.C);
    this.A = g(Float32Array, 4, this.A);
    if (MID) this.M = g(Int16Array, 2, this.M);
  }
  tri(a, b, c, col, st, tile, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; // prettier-ignore
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; // prettier-ignore
    let l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1);
    if (st < 3 && y < 0) l = -l;
    x *= l;
    y *= l;
    z *= l;
    this.put(a, x, y, z, col, st, tile, uv[0]);
    this.put(b, x, y, z, col, st, tile, uv[1]);
    this.put(c, x, y, z, col, st, tile, uv[2]);
  }
  put(q, x, y, z, col, st, tile, uv) {
    if (this.n >= this.cap) this.room(this.cap * 2);
    const i = this.n++, j = i * 3, k = i * 4, { P, N, C, A } = this; // prettier-ignore
    P[j] = q[0];
    P[j + 1] = q[1];
    P[j + 2] = q[2];
    N[j] = x;
    N[j + 1] = y;
    N[j + 2] = z;
    C[j] = col[0];
    C[j + 1] = col[1];
    C[j + 2] = col[2];
    A[k] = uv[0];
    A[k + 1] = uv[1];
    A[k + 2] = st;
    A[k + 3] = tile;
    if (MID) {
      this.M[i * 2] = this.mx;
      this.M[i * 2 + 1] = this.mz;
    }
  }
  quad(a, b, c, d, col, st, tile, uv) {
    this.tri(a, b, c, col, st, tile, [uv[0], uv[1], uv[2]]);
    this.tri(a, c, d, col, st, tile, [uv[0], uv[2], uv[3]]);
  }
  // vertical wall from p to q; which way it faces is worked out again, so it always looks away from the building
  wall(p, q, y0, y1, col, st, tile, u) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    this.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, st, tile, [[u, 0], [u + L, 0], [u + L, y1 - y0], [u, y1 - y0]]); // prettier-ignore
    return u + L;
  }
  add(B) { // everything another pen has drawn
    const n = this.n + B.n;
    if (n > this.cap) this.room(Math.max(n, this.cap * 2));
    this.P.set(B.P.subarray(0, B.n * 3), this.n * 3);
    this.N.set(B.N.subarray(0, B.n * 3), this.n * 3);
    this.C.set(B.C.subarray(0, B.n * 3), this.n * 3);
    this.A.set(B.A.subarray(0, B.n * 4), this.n * 4);
    if (MID) this.M.set(B.M.subarray(0, B.n * 2), this.n * 2);
    this.n = n;
  }
  done() { // what a mesh is made of (kit.js, hang)
    const n = this.n, o = { n, p: this.P.slice(0, n * 3), r: this.N.slice(0, n * 3), c: this.C.slice(0, n * 3), a: this.A.slice(0, n * 4) }; // prettier-ignore
    if (MID) o.m = this.M.slice(0, n * 2);
    o.s = ball(o.p, n);
    this.P = this.N = this.C = this.A = this.M = null;
    return o;
  }
}
// the smallest upright box round a mesh, and the ball round that: how the map knows it is out of sight
export function ball(P, n = P.length / 3) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9, R = 0; // prettier-ignore
  for (let i = 0; i < n * 3; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2]; // prettier-ignore
    if (x < a) a = x;
    if (x > b) b = x;
    if (y < c) c = y;
    if (y > d) d = y;
    if (z < e) e = z;
    if (z > f) f = z;
  }
  if (!n) return [0, 0, 0, 0];
  const X = (a + b) / 2, Y = (c + d) / 2, Z = (e + f) / 2; // prettier-ignore
  for (let i = 0; i < n * 3; i += 3) R = Math.max(R, (P[i] - X) ** 2 + (P[i + 1] - Y) ** 2 + (P[i + 2] - Z) ** 2);
  return [X, Y, Z, Math.sqrt(R)];
}

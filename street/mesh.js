// What the works have drawn (works.js, builder.js) as something the graphics card can take.
import * as THREE from './three.module.min.js';
const gone = function () { this.array = null; }; // once the graphics card has it, the page does not keep a second copy
const sphere = (s, more = 0) => new THREE.Sphere(new THREE.Vector3(s[0], s[1], s[2]), s[3] + more);
function solidGeo(o) { // what a pen has drawn (builder.js, done) as something the graphics card can take
  const g = new THREE.BufferGeometry(), put = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm).onUpload(gone)); put('position', o.p, 3); put('normal', o.r, 3, true); put('color', o.c, 3, true); put('aux', o.a, 4); if (o.m) put('mid', o.m, 2); if (o.w) put('wn', o.w, 1); g.boundingSphere = sphere(o.s); return g;
}
export { gone, sphere, solidGeo };

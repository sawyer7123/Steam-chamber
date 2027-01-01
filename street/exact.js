// Distances, angles, sines and cosines that come out the same on every phone, to the last digit. The browsers' own ones differ a hair from each other, and in a
// three-minute fight a hair is enough to change who wins. A buddy's fight has to play out on your phone exactly as it did on theirs (buddy.js), so a fight only
// uses these. Plain sums and square roots are the same everywhere; the numbers below are the ones from the public fdlibm maths library.
export const hypot = (x, y) => Math.sqrt(x * x + y * y);
const ks = (x, t) => {
    const z = x * x,
      v = z * x;
    return x - (z * (0.5 * t - v * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))) - t - v * -1.66666666666666324348e-1);
  },
  kc = (x, t) => {
    const z = x * x,
      r = z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))),
      h = 0.5 * z,
      w = 1 - h;
    return w + (1 - w - h + (z * r - x * t));
  },
  turn = (a, q) => {
    // which quarter of the circle, and how far into it
    const n = Math.round(a * 0.6366197723675814),
      r = a - n * 1.57079632673412561417,
      w = n * 6.07710050650619224932e-11,
      x = r - w,
      t = r - x - w;
    q = (((n + q) % 4) + 4) % 4;
    return q === 0 ? ks(x, t) : q === 1 ? kc(x, t) : q === 2 ? -ks(x, t) : -kc(x, t);
  };
export const sin = (a) => turn(a, 0),
  cos = (a) => turn(a, 1);
const HI = [0.46364760900080609, 0.78539816339744828, 0.98279372324732905, 1.5707963267948966],
  LO = [2.2698777452961687e-17, 3.061616997868383e-17, 1.3903311031230998e-17, 6.123233995736766e-17],
  arc = (x) => {
    // the angle of a slope of x, x not below 0
    let i = -1;
    if (x >= 1e19) return HI[3];
    if (x >= 0.4375)
      if (x < 0.6875) ((i = 0), (x = (2 * x - 1) / (2 + x)));
      else if (x < 1.1875) ((i = 1), (x = (x - 1) / (x + 1)));
      else if (x < 2.4375) ((i = 2), (x = (x - 1.5) / (1 + 1.5 * x)));
      else ((i = 3), (x = -1 / x));
    const z = x * x,
      w = z * z,
      s =
        z * (3.33333333333329318027e-1 + w * (1.42857142725034663711e-1 + w * (9.09088713343650656196e-2 + w * (6.66107313738753120669e-2 + w * (4.97687799461593236017e-2 + w * 1.62858201153657823623e-2))))) +
        w * (-1.99999999998764832476e-1 + w * (-1.11111104054623557880e-1 + w * (-7.69187620504482999495e-2 + w * (-5.83357013379057348645e-2 + w * -3.65315727442169155270e-2))));
    return i < 0 ? x - x * s : HI[i] - (x * s - LO[i] - x);
  };
export const atan2 = (y, x) => {
  if (!x && !y) return Object.is(x, -0) ? (Object.is(y, -0) ? -Math.PI : Math.PI) : y; // the same odd answers the browser gives for no distance at all
  const a = x ? arc(Math.abs(y / x)) : HI[3],
    b = x < 0 ? Math.PI - (a - 1.2246467991473532e-16) : a;
  return y < 0 || Object.is(y, -0) ? -b : b;
};

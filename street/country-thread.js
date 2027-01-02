// The thread that puts the countryside together (country-core.js, country.js).
import { job } from './country-core.js';
onmessage = async ({ data: m }) => {
  try {
    const o = await job(m),
      L = o instanceof ArrayBuffer ? [o] : o && o.a && typeof ImageBitmap !== 'undefined' && o.a instanceof ImageBitmap ? [o.a, o.b] : [];
    postMessage({ n: m.n, o }, L);
  } catch (e) {
    postMessage({ n: m.n, bad: String((e && e.stack) || e) });
  }
};

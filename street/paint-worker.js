// The painter (paint.js) off the page's own thread, so the map never stutters while new ground is drawn.
import { Painter } from './paint.js';
const P = new Painter();
let line = Promise.resolve();
onmessage = ({ data: m }) => {
  line = line.then(async () => {
    try {
      if (m.drop) return void P.C.delete(m.drop);
      if (m.add) return void (await P.add(m.add, m.buf, m.X, m.Y));
      const t = performance.now(),
        [a, b] = P.paint(...m.paint);
      const A = a.transferToImageBitmap(),
        B = b.transferToImageBitmap();
      postMessage({ n: m.n, a: A, b: B, ms: performance.now() - t, size: m.paint[2] }, [A, B]);
    } catch (e) {
      postMessage({ n: m.n, bad: String(e) });
    }
  });
};

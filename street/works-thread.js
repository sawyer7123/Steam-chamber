// One of the works' own threads (works.js).
import { run } from './works-core.js';
onmessage = async ({ data: m }) => {
  try {
    const [o, L] = await run(m.kind, m.q);
    postMessage({ n: m.n, o }, L);
  } catch (e) {
    postMessage({ n: m.n, bad: String((e && e.stack) || e) });
  }
};

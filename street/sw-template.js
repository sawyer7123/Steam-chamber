// Postal Code Wars offline copy. Every file of the town is saved when the app installs, so it opens with no signal.
// Updates: the browser checks sw.js on each online visit; a changed sw.js saves the new files, then loads itself.
const VERSION = '__VERSION__';
const C = 'pcw-street-' + VERSION;
const FILES = __FILES__; // [address, fingerprint]
const home = new URL('./', self.location.href);
const tell = async () => {
  const c = await caches.open(C), have = await c.keys();
  if (have.length < FILES.length) return;
  for (const w of await self.clients.matchAll()) w.postMessage('pcw-offline-ready');
};
self.addEventListener('install', e => {
  // Files are fetched a few at a time so a phone on slow wifi doesn't choke.
  e.waitUntil((async () => {
    const c = await caches.open(C), list = FILES.slice(), old = new Map(); // files that did not change are copied from the saved version, so an update takes seconds
    for (const k of await caches.keys()) if (k.startsWith('pcw-street-') && k !== C) { const o = await caches.open(k), m = await o.match('./__prints'); if (m) for (const [f, h] of await m.json()) old.set(f + h, o); }
    const one = async () => { for (let q; (q = list.shift());) { const [f, h] = q, o = old.get(f + h), hit = o && (await o.match(f)); hit ? await c.put(f, hit) : await c.add(new Request(f, { cache: 'reload' })); } };
    await Promise.all([one(), one(), one(), one(), one(), one()]); await c.put('./__prints', new Response(JSON.stringify(FILES)));
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  let had = 0, plain = 0; for (const k of await caches.keys()) if (k.startsWith('pcw-street-') && k !== C) { had = 1; if (!(await (await caches.open(k)).match('./__prints'))) plain = 1; await caches.delete(k); }
  await self.clients.claim();
  // tell open pages there is a new version; versions from before this know nothing about that, so they are reloaded
  if (had) for (const w of await self.clients.matchAll({ type: 'window' })) plain ? w.navigate(w.url).catch(() => {}) : w.postMessage('pcw-new');
  await tell();
})()));
self.addEventListener('message', e => { if (e.data === 'pcw-offline-check') e.waitUntil(tell()); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  // Only the game's front door is the main page; other pages (battle.html) come from the cache by their own name.
  const page = u.pathname === home.pathname || u.pathname.endsWith('/index.html');
  if (!page) {
    e.respondWith(caches.open(C).then(c => c.match(req, { ignoreSearch: true })).then(hit => hit || fetch(req)));
    return;
  }
  // The page comes from the same saved copy as the files it loads, so a new page never meets old code.
  // A new version downloads in the background, then the page loads it by itself when you are not in the middle of something.
  e.respondWith((async () => {
    const c = await caches.open(C);
    return (await c.match('./index.html')) || (await c.match('./')) || fetch(req);
  })());
});

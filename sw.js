// Steam Chamber offline cache: network first (gets updates when you have service). With no answer in 2.5 s, or none at all, the saved copy opens.
const C = 'steam-chamber-app';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const WAIT = 2500;
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  const u = new URL(req.url), home = new URL('./', location.href);
  // Folders below this one belong to other apps on the same site: leave them alone.
  if (req.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname) || u.pathname.slice(home.pathname.length).includes('/')) return;
  const page = req.mode === 'navigate', key = page ? './index.html' : req;
  const saved = () => caches.open(C).then(c => c.match(key, { ignoreSearch: true }));
  // Only a good answer from this site is kept, so a wifi login page or an error can't replace the game.
  const net = fetch(req, { cache: 'no-cache' }).then(r => {
    if (!r.ok || r.redirected) return r;
    const copy = r.clone();
    return { r, kept: caches.open(C).then(c => c.put(key, copy)).catch(() => {}) };
  });
  e.waitUntil(net.then(x => x.kept, () => {}));
  const live = net.then(x => x.r || x);
  e.respondWith((async () => {
    const first = await Promise.race([live.catch(() => null), new Promise(ok => setTimeout(ok, WAIT, null))]);
    if (first && first.ok && !first.redirected) return first;
    return (await saved()) || first || live;
  })());
});

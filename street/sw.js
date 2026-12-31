// Postal Code Wars offline copy. Every file of the town is saved when the app installs, so it opens with no signal.
// Updates: the browser checks sw.js on each online visit; a changed sw.js saves the new files, used from the next opening.
const VERSION = '055cbed331';
const C = 'pcw-street-' + VERSION;
const FILES = ["./","./arch.js","./base-art.js","./base.js","./buildings.json","./clash.js","./dress-art.js","./fort-art.js","./fx.js","./g/dfar.webp","./g/dm_0_0.webp","./g/dm_0_1.webp","./g/dm_0_2.webp","./g/dm_0_3.webp","./g/dm_0_4.webp","./g/dm_0_5.webp","./g/dm_1_0.webp","./g/dm_1_1.webp","./g/dm_1_2.webp","./g/dm_1_3.webp","./g/dm_1_4.webp","./g/dm_1_5.webp","./g/dm_2_0.webp","./g/dm_2_1.webp","./g/dm_2_2.webp","./g/dm_2_3.webp","./g/dm_2_4.webp","./g/dm_2_5.webp","./g/dm_3_0.webp","./g/dm_3_1.webp","./g/dm_3_2.webp","./g/dm_3_3.webp","./g/dm_3_4.webp","./g/dm_3_5.webp","./g/dm_4_0.webp","./g/dm_4_1.webp","./g/dm_4_2.webp","./g/dm_4_3.webp","./g/dm_4_4.webp","./g/dm_4_5.webp","./g/dm_5_0.webp","./g/dm_5_1.webp","./g/dm_5_2.webp","./g/dm_5_3.webp","./g/dm_5_4.webp","./g/dm_5_5.webp","./g/dn_0_11.webp","./g/dn_0_12.webp","./g/dn_0_17.webp","./g/dn_10_10.webp","./g/dn_10_11.webp","./g/dn_10_12.webp","./g/dn_10_13.webp","./g/dn_10_14.webp","./g/dn_10_15.webp","./g/dn_10_16.webp","./g/dn_10_17.webp","./g/dn_10_22.webp","./g/dn_10_5.webp","./g/dn_10_6.webp","./g/dn_10_7.webp","./g/dn_10_8.webp","./g/dn_10_9.webp","./g/dn_11_10.webp","./g/dn_11_11.webp","./g/dn_11_12.webp","./g/dn_11_13.webp","./g/dn_11_14.webp","./g/dn_11_15.webp","./g/dn_11_16.webp","./g/dn_11_17.webp","./g/dn_11_5.webp","./g/dn_11_6.webp","./g/dn_11_7.webp","./g/dn_11_8.webp","./g/dn_11_9.webp","./g/dn_12_10.webp","./g/dn_12_11.webp","./g/dn_12_12.webp","./g/dn_12_13.webp","./g/dn_12_14.webp","./g/dn_12_15.webp","./g/dn_12_16.webp","./g/dn_12_5.webp","./g/dn_12_6.webp","./g/dn_12_7.webp","./g/dn_12_8.webp","./g/dn_12_9.webp","./g/dn_13_10.webp","./g/dn_13_11.webp","./g/dn_13_12.webp","./g/dn_13_13.webp","./g/dn_13_22.webp","./g/dn_13_5.webp","./g/dn_13_6.webp","./g/dn_13_7.webp","./g/dn_13_8.webp","./g/dn_13_9.webp","./g/dn_14_10.webp","./g/dn_14_11.webp","./g/dn_14_12.webp","./g/dn_14_8.webp","./g/dn_14_9.webp","./g/dn_15_10.webp","./g/dn_15_11.webp","./g/dn_15_12.webp","./g/dn_15_4.webp","./g/dn_15_9.webp","./g/dn_16_10.webp","./g/dn_16_11.webp","./g/dn_16_3.webp","./g/dn_16_4.webp","./g/dn_16_8.webp","./g/dn_17_4.webp","./g/dn_18_7.webp","./g/dn_19_7.webp","./g/dn_19_8.webp","./g/dn_19_9.webp","./g/dn_20_8.webp","./g/dn_20_9.webp","./g/dn_2_12.webp","./g/dn_5_10.webp","./g/dn_5_11.webp","./g/dn_5_17.webp","./g/dn_5_6.webp","./g/dn_6_10.webp","./g/dn_6_11.webp","./g/dn_6_16.webp","./g/dn_6_17.webp","./g/dn_6_5.webp","./g/dn_6_6.webp","./g/dn_6_8.webp","./g/dn_6_9.webp","./g/dn_7_10.webp","./g/dn_7_11.webp","./g/dn_7_14.webp","./g/dn_7_17.webp","./g/dn_7_5.webp","./g/dn_7_6.webp","./g/dn_7_7.webp","./g/dn_7_8.webp","./g/dn_7_9.webp","./g/dn_8_10.webp","./g/dn_8_11.webp","./g/dn_8_12.webp","./g/dn_8_13.webp","./g/dn_8_14.webp","./g/dn_8_17.webp","./g/dn_8_5.webp","./g/dn_8_6.webp","./g/dn_8_7.webp","./g/dn_8_9.webp","./g/dn_9_10.webp","./g/dn_9_11.webp","./g/dn_9_12.webp","./g/dn_9_13.webp","./g/dn_9_14.webp","./g/dn_9_15.webp","./g/dn_9_21.webp","./g/dn_9_6.webp","./g/dn_9_7.webp","./g/dn_9_8.webp","./g/dn_9_9.webp","./g/far.webp","./g/m_0_0.webp","./g/m_0_1.webp","./g/m_0_2.webp","./g/m_0_3.webp","./g/m_0_4.webp","./g/m_0_5.webp","./g/m_1_0.webp","./g/m_1_1.webp","./g/m_1_2.webp","./g/m_1_3.webp","./g/m_1_4.webp","./g/m_1_5.webp","./g/m_2_0.webp","./g/m_2_1.webp","./g/m_2_2.webp","./g/m_2_3.webp","./g/m_2_4.webp","./g/m_2_5.webp","./g/m_3_0.webp","./g/m_3_1.webp","./g/m_3_2.webp","./g/m_3_3.webp","./g/m_3_4.webp","./g/m_3_5.webp","./g/m_4_0.webp","./g/m_4_1.webp","./g/m_4_2.webp","./g/m_4_3.webp","./g/m_4_4.webp","./g/m_4_5.webp","./g/m_5_0.webp","./g/m_5_1.webp","./g/m_5_2.webp","./g/m_5_3.webp","./g/m_5_4.webp","./g/m_5_5.webp","./g/n_0_11.webp","./g/n_0_12.webp","./g/n_0_17.webp","./g/n_10_10.webp","./g/n_10_11.webp","./g/n_10_12.webp","./g/n_10_13.webp","./g/n_10_14.webp","./g/n_10_15.webp","./g/n_10_16.webp","./g/n_10_17.webp","./g/n_10_22.webp","./g/n_10_5.webp","./g/n_10_6.webp","./g/n_10_7.webp","./g/n_10_8.webp","./g/n_10_9.webp","./g/n_11_10.webp","./g/n_11_11.webp","./g/n_11_12.webp","./g/n_11_13.webp","./g/n_11_14.webp","./g/n_11_15.webp","./g/n_11_16.webp","./g/n_11_17.webp","./g/n_11_5.webp","./g/n_11_6.webp","./g/n_11_7.webp","./g/n_11_8.webp","./g/n_11_9.webp","./g/n_12_10.webp","./g/n_12_11.webp","./g/n_12_12.webp","./g/n_12_13.webp","./g/n_12_14.webp","./g/n_12_15.webp","./g/n_12_16.webp","./g/n_12_5.webp","./g/n_12_6.webp","./g/n_12_7.webp","./g/n_12_8.webp","./g/n_12_9.webp","./g/n_13_10.webp","./g/n_13_11.webp","./g/n_13_12.webp","./g/n_13_13.webp","./g/n_13_22.webp","./g/n_13_5.webp","./g/n_13_6.webp","./g/n_13_7.webp","./g/n_13_8.webp","./g/n_13_9.webp","./g/n_14_10.webp","./g/n_14_11.webp","./g/n_14_12.webp","./g/n_14_8.webp","./g/n_14_9.webp","./g/n_15_10.webp","./g/n_15_11.webp","./g/n_15_12.webp","./g/n_15_4.webp","./g/n_15_9.webp","./g/n_16_10.webp","./g/n_16_11.webp","./g/n_16_3.webp","./g/n_16_4.webp","./g/n_16_8.webp","./g/n_17_4.webp","./g/n_18_7.webp","./g/n_19_7.webp","./g/n_19_8.webp","./g/n_19_9.webp","./g/n_20_8.webp","./g/n_20_9.webp","./g/n_2_12.webp","./g/n_5_10.webp","./g/n_5_11.webp","./g/n_5_17.webp","./g/n_5_6.webp","./g/n_6_10.webp","./g/n_6_11.webp","./g/n_6_16.webp","./g/n_6_17.webp","./g/n_6_5.webp","./g/n_6_6.webp","./g/n_6_8.webp","./g/n_6_9.webp","./g/n_7_10.webp","./g/n_7_11.webp","./g/n_7_14.webp","./g/n_7_17.webp","./g/n_7_5.webp","./g/n_7_6.webp","./g/n_7_7.webp","./g/n_7_8.webp","./g/n_7_9.webp","./g/n_8_10.webp","./g/n_8_11.webp","./g/n_8_12.webp","./g/n_8_13.webp","./g/n_8_14.webp","./g/n_8_17.webp","./g/n_8_5.webp","./g/n_8_6.webp","./g/n_8_7.webp","./g/n_8_9.webp","./g/n_9_10.webp","./g/n_9_11.webp","./g/n_9_12.webp","./g/n_9_13.webp","./g/n_9_14.webp","./g/n_9_15.webp","./g/n_9_21.webp","./g/n_9_6.webp","./g/n_9_7.webp","./g/n_9_8.webp","./g/n_9_9.webp","./game.css","./game.js","./home-art.js","./icon-192.png","./icon-512.png","./icons.js","./index.html","./kit3.js","./lamps.json","./lilita.ttf","./lots.js","./manifest.webmanifest","./map.js","./near.json","./people.js","./roads.json","./rules.js","./scatter.json","./street-art.js","./three.core.min.js","./three.module.min.js","./town-works-art.js","./town.json","./trees.webp","./turf.json"];
const home = new URL('./', self.location.href);
const tell = async () => {
  const c = await caches.open(C), have = await c.keys();
  if (have.length < FILES.length) return;
  for (const w of await self.clients.matchAll()) w.postMessage('pcw-offline-ready');
};
self.addEventListener('install', e => {
  // Files are fetched a few at a time so a phone on slow wifi doesn't choke.
  e.waitUntil((async () => {
    const c = await caches.open(C), list = FILES.slice();
    const one = async () => { for (let f; (f = list.shift());) await c.add(new Request(f, { cache: 'reload' })); };
    await Promise.all([one(), one(), one(), one()]);
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('pcw-street-') && k !== C) await caches.delete(k);
  await self.clients.claim();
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
  // A new version downloads in the background and is used from the next time the game opens.
  e.respondWith((async () => {
    const c = await caches.open(C);
    return (await c.match('./index.html')) || (await c.match('./')) || fetch(req);
  })());
});

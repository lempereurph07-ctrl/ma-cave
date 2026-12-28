const V = 'cave-6';
const L = 'lecteur-1'; // gros fichiers de lecture : gardés tels quels, à renommer si on les change
const F = ['./', 'index.html', 'style.css', 'app.js', 'donnees.js', 'ia.js', 'accords.js', 'lecture.js', 'appellations.js', 'manifest.webmanifest', 'vendor/anthropic.js', 'vendor/hanken.woff2', 'icones/192.png', 'icones/512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V && x.startsWith('cave-')).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
// Réseau d'abord pour recevoir les nouveautés, copie locale si la cave n'a pas de réseau.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/vendor/lecture/')) {
    return e.respondWith((async () => {
      const c = await caches.open(L), local = await c.match(e.request);
      if (local) return local;
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
      return r;
    })());
  }
  e.respondWith((async () => {
    const c = await caches.open(V);
    const local = await c.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!local) return reseau;
    reseau.catch(() => {});
    return Promise.race([reseau.catch(() => local), new Promise((ok) => setTimeout(() => ok(local), 2500))]);
  })());
});

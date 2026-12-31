const V = 'cave-35'; // à augmenter à chaque publication : c'est ce qui déclenche la mise à jour sur les téléphones
const L = 'lecteur-1'; // gros fichiers de lecture : gardés tels quels, à renommer si on les change
const F = ['./', 'index.html', 'style.css', 'app.js', 'donnees.js', 'compte.js', 'config.js', 'ia.js', 'accords.js', 'lecture.js', 'appellations.js', 'cepages.js', 'achats.js', 'manifest.webmanifest', 'vendor/anthropic.js', 'vendor/hanken.woff2', 'icones/accueil.avif', 'icones/180.png', 'icones/192.png', 'icones/512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V)
  .then((c) => c.addAll(F.map((f) => new Request(f, { cache: 'reload' })))) // « reload » : sans passer par la mémoire du navigateur
  .then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const vieux = (await caches.keys()).filter((x) => x !== V && x.startsWith('cave-'));
  await Promise.all(vieux.map((x) => caches.delete(x)));
  await self.clients.claim();
  // Les versions 1 à 8 ne savaient pas se recharger seules.
  if (vieux.some((x) => +x.slice(5) < 9)) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
// Tous les fichiers viennent de la copie de cette version, avec ou sans réseau : ils vont toujours ensemble.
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
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});

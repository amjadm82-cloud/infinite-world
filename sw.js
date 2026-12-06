// Service Worker: speichert das ganze Spiel beim ersten Laden. Danach läuft alles ohne Internet.
const PREFIX = 'infinite-world-';
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const liste = await (await fetch('precache.json', { cache: 'no-store' })).json();
    const cache = await caches.open(PREFIX + liste.version);
    // einzeln laden, damit eine fehlende Datei nicht alles verhindert
    await Promise.all(liste.files.map(f => cache.add(new Request(f, { cache: 'reload' })).catch(() => console.warn('nicht gespeichert', f))));
    await cache.put('precache.json', new Response(JSON.stringify(liste)));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const liste = await (await caches.match('precache.json'))?.json?.().catch(() => null);
    const behalten = liste ? PREFIX + liste.version : null;
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== behalten) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // fremde Adressen nie anfassen
  e.respondWith((async () => {
    const treffer = await caches.match(e.request, { ignoreSearch: true });
    if (treffer) return treffer;
    // Seiten-Aufruf (z. B. ?p=ryan): immer das gespeicherte Spiel liefern
    if (e.request.mode === 'navigate') { const start = await caches.match('./', { ignoreSearch: true }) || await caches.match('index.html'); if (start) return start; }
    try { return await fetch(e.request); } catch { return new Response('', { status: 504 }); }
  })());
});

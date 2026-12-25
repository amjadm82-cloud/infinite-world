// Service Worker: speichert das ganze Spiel beim ersten Laden. Danach läuft alles ohne Internet.
// VERSION wird beim Veröffentlichen von tools/build-precache.mjs eingesetzt. Dadurch ändert sich sw.js bei
// jeder neuen Spielversion – nur so merken Tablet und Browser, dass es ein Update gibt.
const VERSION = '3b7b0771b01e';
const PREFIX = 'infinite-world-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const liste = await (await fetch('precache.json', { cache: 'no-store' })).json();
    const cache = await caches.open(CACHE);
    // einzeln laden, damit eine fehlende Datei nicht alles verhindert
    await Promise.all(liste.files.map(f => cache.add(new Request(f, { cache: 'reload' })).catch(() => console.warn('nicht gespeichert', f))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // alle älteren Spielversionen löschen, nur die eigene behalten
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Bauauftrag 10: die Seite fragt, welche Version gerade läuft (für die sichtbare Versionsnummer und die Update-Prüfung)
self.addEventListener('message', e => { if (e.data && e.data.typ === 'version' && e.ports[0]) e.ports[0].postMessage({ version: VERSION }); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // fremde Adressen nie anfassen
  if (url.pathname.endsWith('/sw.js') || url.pathname.endsWith('/precache.json')) return; // Update-Prüfung immer übers Netz
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const treffer = await cache.match(e.request, { ignoreSearch: true });
    if (treffer) return treffer;
    // Seiten-Aufruf (z. B. ?p=ryan): immer das gespeicherte Spiel liefern
    if (e.request.mode === 'navigate') {
      // Kurzlinks wie /ryan/ oder /adam/: nie das Spiel unter falscher Adresse liefern (sonst fehlen alle Dateien
      // und es bleibt beim Laden hängen) – erst übers Netz, offline direkt auf ../?p=name umleiten
      const basis = new URL(self.registration.scope);
      if (url.pathname !== basis.pathname && !url.pathname.endsWith('/index.html')) {
        try { const r = await fetch(e.request); if (r.ok) return r; } catch {}
        const name = url.pathname.slice(basis.pathname.length).split('/').filter(Boolean)[0] || '';
        return Response.redirect(basis.href + (name ? '?p=' + encodeURIComponent(name) : ''), 302);
      }
      const start = await cache.match('./', { ignoreSearch: true }) || await cache.match('index.html'); if (start) return start;
    }
    try { return await fetch(e.request); } catch { return new Response('', { status: 504 }); }
  })());
});

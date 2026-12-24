// Sichtbare Spielversion (Bauauftrag 10). Bei jedem Bauauftrag erhöhen. Der Build-Code (Hash) kommt aus dem Cache-Namen des Service Workers.
export const VERSION = '10.0';
export const DATUM = '24.12.2026';
const PREFIX = 'infinite-world-';
// Version, die gerade läuft (Cache des aktiven Service Workers) und die neueste auf dem Server (precache.json, nie aus dem Cache)
export async function buildLaeuft() {
  const c = navigator.serviceWorker?.controller;
  if (c) { const v = await new Promise(res => { const ch = new MessageChannel(); ch.port1.onmessage = e => res(e.data?.version || null); try { c.postMessage({ typ: 'version' }, [ch.port2]); } catch { res(null); } setTimeout(() => res(null), 1500); }); if (v) return v; }
  return buildCache(); }
async function buildCache() { try { const k = (await caches.keys()).filter(x => x.startsWith(PREFIX)); return k.length ? k[k.length - 1].slice(PREFIX.length) : null; } catch { return null; } }
export async function buildServer() { try { const r = await fetch('precache.json?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? (await r.json()).version : null; } catch { return null; } }
export function versionText(build) { return `Version ${VERSION}` + (build ? ` · ${build.slice(0, 6)}` : ''); }
// Notfall: alles Gespeicherte des Spiels löschen (nicht den Spielstand!) und frisch laden
export async function hartNeuLaden() {
  try { for (const k of await caches.keys()) if (k.startsWith(PREFIX)) await caches.delete(k); } catch {}
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch {}
  const u = new URL(location.href); u.searchParams.set('v', Date.now().toString(36)); location.replace(u.href);
}

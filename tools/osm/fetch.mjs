// Einmaliger OSM-Export über die Overpass-API (nur beim Bauen, nie im Spiel).
// Aufruf: node tools/osm/fetch.mjs basel-innenstadt
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const id = process.argv[2] || 'basel-innenstadt';
const cfg = JSON.parse(readFileSync(new URL('./staedte.json', import.meta.url))).staedte.find(s => s.id === id);
if (!cfg) throw new Error('unbekannte Stadt ' + id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const urls = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];
async function overpass(q) {
  for (let runde = 0; runde < 4; runde++) {
    if (runde) { console.log('Warte', 20 * runde, 's …'); await sleep(20000 * runde); }
    for (const url of urls) {
      try {
        const res = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'infinite-world-build/1.0 (offline kids game)' }, signal: AbortSignal.timeout(200000) });
        const body = await res.text();
        if (res.ok && body.trim().startsWith('{')) { console.log('ok von', url); return body; }
        console.log(`::warning::Overpass ${url} → ${res.status} ${body.slice(0, 120).replace(/\s+/g, ' ')}`);
      } catch (e) { console.log(`::warning::Overpass ${url} → ${e.message} ${e.cause?.code || ''}`); }
    }
  }
  return null;
}
mkdirSync(new URL('./raw/', import.meta.url), { recursive: true });
// Ausschnitt um eine Strasse: Strasse suchen, Mitte bestimmen, Quadrat mit radiusMeter
if (!cfg.bbox && cfg.suche) {
  const [s0, w0, n0, e0] = cfg.suche.suchBox;
  const body = await overpass(`[out:json][timeout:60];way["highway"]["name"~"${cfg.suche.muster || cfg.suche.strasse}",i](${s0},${w0},${n0},${e0});out geom;`);
  const gef = body ? JSON.parse(body).elements : []; console.log('gefunden:', [...new Set(gef.map(w => w.tags?.name))].join(', ') || '–');
  const pts = gef.flatMap(w => w.geometry || []);
  if (!pts.length) { console.log('::error::Strasse nicht gefunden: ' + cfg.suche.strasse); process.exit(1); }
  const lat = pts.reduce((a, p) => a + p.lat, 0) / pts.length, lon = pts.reduce((a, p) => a + p.lon, 0) / pts.length;
  const dLat = cfg.radiusMeter / 110540, dLon = cfg.radiusMeter / (111320 * Math.cos(lat * Math.PI / 180));
  cfg.bbox = [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map(v => +v.toFixed(5));
  writeFileSync(new URL(`./raw/${id}.meta.json`, import.meta.url), JSON.stringify({ bbox: cfg.bbox, strasse: cfg.suche.strasse, mitte: [+lat.toFixed(5), +lon.toFixed(5)] }));
  console.log('Ausschnitt um', cfg.suche.strasse, cfg.bbox.join(','));
}
const b = cfg.bbox.join(',');
const q = `[out:json][timeout:180];
relation["natural"="water"](${b})->.rw;
relation["waterway"="riverbank"](${b})->.rb;
(
  way["highway"](${b});
  way["building"](${b});
  way["leisure"~"park|garden|playground|pitch"](${b});
  way["landuse"~"grass|park|forest|meadow|recreation_ground|cemetery"](${b});
  way["natural"~"water|wood|scrub|grassland"](${b});
  way["waterway"~"riverbank|river"](${b});
  way(r.rw)(${b});
  way(r.rb)(${b});
  way["railway"="tram"](${b});
  node["natural"="tree"](${b});
);
out body;
>;
out skel qt;`;
let txt = await overpass(q);
if (!txt) { // Ersatz: OSM-API (gleiches JSON-Format, liefert alles im Ausschnitt)
  const [s, w, n, e] = cfg.bbox;
  try {
    const res = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`, { headers: { 'user-agent': 'infinite-world-build/1.0 (offline kids game)' } });
    const body = await res.text();
    if (res.ok && body.trim().startsWith('{')) { txt = body; console.log('ok von OSM-API'); } else console.log(`::warning::OSM-API → ${res.status} ${body.slice(0, 120)}`);
  } catch (e) { console.log(`::warning::OSM-API → ${e.message}`); }
}
if (!txt) { console.log('::error::Kein OSM-Server hat geantwortet'); process.exit(1); }
writeFileSync(new URL(`./raw/${id}.json`, import.meta.url), txt);
console.log('gespeichert', id, (txt.length / 1e6).toFixed(1), 'MB');

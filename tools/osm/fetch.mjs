// Einmaliger OSM-Export über die Overpass-API (nur beim Bauen, nie im Spiel).
// Aufruf: node tools/osm/fetch.mjs basel-innenstadt
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const id = process.argv[2] || 'basel-innenstadt';
const cfg = JSON.parse(readFileSync(new URL('./staedte.json', import.meta.url))).staedte.find(s => s.id === id);
if (!cfg) throw new Error('unbekannte Stadt ' + id);
const b = cfg.bbox.join(',');
const q = `[out:json][timeout:180];
(
  way["highway"](${b});
  way["building"](${b});
  way["leisure"~"park|garden|playground|pitch"](${b});
  way["landuse"~"grass|park|forest|meadow|recreation_ground|cemetery"](${b});
  way["natural"~"water|wood|scrub|grassland"](${b});
  way["waterway"="riverbank"](${b});
  relation["natural"="water"](${b});
  relation["waterway"="riverbank"](${b});
  way["railway"="tram"](${b});
  node["natural"="tree"](${b});
);
out body;
>;
out skel qt;`;
const urls = process.env.OVERPASS_URL ? [process.env.OVERPASS_URL] : [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];
let txt = null;
for (const url of urls) {
  try {
    const res = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'infinite-world-build/1.0 (offline kids game)' } });
    const body = await res.text();
    if (res.ok && body.trim().startsWith('{')) { txt = body; console.log('ok von', url); break; }
    console.log(`::warning::Overpass ${url} → ${res.status} ${body.slice(0, 200).replace(/\s+/g, ' ')}`);
  } catch (e) { console.log(`::warning::Overpass ${url} → ${e.message} ${e.cause?.code || ''}`); }
}
if (!txt) { console.log('::error::Kein Overpass-Server hat geantwortet'); process.exit(1); }
mkdirSync(new URL('./raw/', import.meta.url), { recursive: true });
writeFileSync(new URL(`./raw/${id}.json`, import.meta.url), txt);
console.log('gespeichert', id, (txt.length / 1e6).toFixed(1), 'MB');

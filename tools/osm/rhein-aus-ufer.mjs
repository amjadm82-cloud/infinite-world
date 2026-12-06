// Fluss-Rechtecke (waterRects) genau aus den Ufer-Polygonen bilden statt per Flutfüllung.
// Die Flutfüllung lief durch Lücken in den Uferlinien in Strassen und den unterirdischen Birsig.
// Aufruf: node tools/osm/rhein-aus-ufer.mjs <id>   (wird auch von build-city.mjs benutzt)
import fs from 'node:fs';
const flaeche = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return Math.abs(a / 2); };
export function rechteckeAusUfer(water, bounds, minFlaeche = 20000) {
  const grosse = water.filter(w => flaeche(w.p) >= minFlaeche); if (!grosse.length) return null;
  const [x0, z0, x1, z1] = bounds, GW = Math.ceil(x1 - x0), GH = Math.ceil(z1 - z0); const g = new Uint8Array(GW * GH);
  for (const { p } of grosse) for (let j = 0; j < GH; j++) {
    const z = z0 + j + 0.5, xs = [];
    for (let k = 0; k < p.length; k++) { const [ax, az] = p[k], [bx, bz] = p[(k + 1) % p.length]; if ((az <= z) !== (bz <= z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax)); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.round(xs[k] - x0)); i < Math.min(GW, Math.round(xs[k + 1] - x0)); i++) g[j * GW + i] = 1;
  }
  const r1 = v => Math.round(v * 10) / 10, rects = [], open = new Map();
  for (let j = 0; j <= GH; j++) {
    const runs = [];
    if (j < GH) { let i = 0; while (i < GW) { if (g[j * GW + i]) { let e = i; while (e < GW && g[j * GW + e]) e++; runs.push(i + ',' + e); i = e; } else i++; } }
    const now = new Set(runs);
    for (const [k, j0] of open) if (!now.has(k)) { const [a, e] = k.split(',').map(Number); rects.push([r1(x0 + a), r1(z0 + j0), r1(x0 + e), r1(z0 + j)]); open.delete(k); }
    for (const k of runs) if (!open.has(k)) open.set(k, j);
  }
  return rects;
}
if (process.argv[1] && process.argv[1].endsWith('rhein-aus-ufer.mjs')) {
  const id = process.argv[2] || 'basel-innenstadt'; const f = new URL(`../../data/staedte/${id}.json`, import.meta.url);
  const d = JSON.parse(fs.readFileSync(f, 'utf8')); const r = rechteckeAusUfer(d.water, d.bounds);
  if (!r) { console.log('kein grosses Ufer-Polygon – unverändert'); process.exit(0); }
  console.log(`waterRects ${d.waterRects.length} → ${r.length}`); d.waterRects = r; fs.writeFileSync(f, JSON.stringify(d));
}

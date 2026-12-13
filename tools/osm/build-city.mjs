// Wandelt einen Overpass-Export in eine kompakte Spieldatei um (data/staedte/<id>.json).
// Läuft nur beim Bauen. Aufruf: node tools/osm/build-city.mjs basel-innenstadt
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { rechteckeAusUfer } from './rhein-aus-ufer.mjs';
const id = process.argv[2] || 'basel-innenstadt';
const cfg = JSON.parse(readFileSync(new URL('./staedte.json', import.meta.url))).staedte.find(s => s.id === id);
const raw = JSON.parse(readFileSync(new URL(`./raw/${id}.json`, import.meta.url)));
const meta = cfg.bbox ? null : JSON.parse(readFileSync(new URL(`./raw/${id}.meta.json`, import.meta.url)));
const [s, w, n, e] = cfg.bbox || meta.bbox;
const lat0 = (s + n) / 2, lon0 = (w + e) / 2;
const KX = Math.cos(lat0 * Math.PI / 180) * 111320, KZ = 110540;
const proj = (lat, lon) => [+((lon - lon0) * KX).toFixed(1), +(-(lat - lat0) * KZ).toFixed(1)];
const minX = (w - lon0) * KX, maxX = (e - lon0) * KX, minZ = -(n - lat0) * KZ, maxZ = -(s - lat0) * KZ;
const r1 = v => Math.round(v * 10) / 10;

const nodes = new Map(), ways = new Map(), rels = [];
for (const el of raw.elements) {
  if (el.type === 'node') nodes.set(el.id, el);
  else if (el.type === 'way') ways.set(el.id, el);
  else if (el.type === 'relation') rels.push(el);
}
const P = id => { const nd = nodes.get(id); return nd ? proj(nd.lat, nd.lon) : null; };
const wayPts = wy => wy.nodes.map(P).filter(Boolean);
const inside = ([x, z], m = 0) => x >= minX - m && x <= maxX + m && z >= minZ - m && z <= maxZ + m;

function area(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
function clipRect(poly) { // Sutherland–Hodgman gegen die Kartengrenze
  const edges = [p => p[0] >= minX, p => p[0] <= maxX, p => p[1] >= minZ, p => p[1] <= maxZ];
  const inter = (a, b, k) => { const t = k < 2 ? ((k === 0 ? minX : maxX) - a[0]) / (b[0] - a[0]) : ((k === 2 ? minZ : maxZ) - a[1]) / (b[1] - a[1]); return [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)]; };
  let out = poly;
  edges.forEach((ins, k) => {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      if (ins(cur)) { if (!ins(prev)) out.push(inter(prev, cur, k)); out.push(cur); }
      else if (ins(prev)) out.push(inter(prev, cur, k));
    }
  });
  return out;
}
function closedPoly(pts) { if (pts.length > 3 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1]) pts = pts.slice(0, -1); return pts; }
function ccw(poly) { return area(poly) < 0 ? poly.slice().reverse() : poly; }
function centroid(poly) { let x = 0, z = 0; for (const p of poly) { x += p[0]; z += p[1]; } return [x / poly.length, z / poly.length]; }
function joinRings(segs) { // Multipolygon-Ränder zusammensetzen
  segs = segs.map(sg => sg.slice()); const rings = [];
  while (segs.length) {
    let ring = segs.shift(); let guard = 0;
    while (guard++ < 5000) {
      const a = ring[0], b = ring.at(-1);
      if (a === b && ring.length > 3) break;
      const i = segs.findIndex(sg => sg[0] === b || sg.at(-1) === b);
      if (i < 0) break;
      let sg = segs.splice(i, 1)[0]; if (sg[0] !== b) sg = sg.reverse();
      ring = ring.concat(sg.slice(1));
    }
    rings.push(ring);
  }
  return rings;
}

const bankIdsEarly = new Set(); for (const r of rels) for (const m of r.members || []) if (m.type === 'way') bankIdsEarly.add(m.ref);
const ROADW = { motorway: 12, trunk: 11, primary: 10, secondary: 9, tertiary: 8, unclassified: 6.5, residential: 6.5, living_street: 6, service: 4.5, pedestrian: 7, footway: 3, path: 2.5, cycleway: 3, track: 3.5, bridleway: 2.5 };
const roads = [], buildings = [], green = [], water = [], trees = [], tram = [];
for (const wy of ways.values()) {
  const t = wy.tags || {};
  if (t.highway) {
    if (t.highway === 'steps' || t.highway === 'proposed' || t.highway === 'construction' || t.tunnel === 'yes' || t.area === 'yes' || t.indoor) continue;
    const pts = wayPts(wy); if (pts.length < 2 || !pts.some(p => inside(p, 20))) continue;
    const typ = t.highway.replace('_link', '');
    roads.push({ id: wy.id, n: wy.nodes.filter(id => nodes.has(id)), p: pts, w: ROADW[typ] || 5, t: typ, b: t.bridge === 'yes' ? 1 : 0, name: t.name || '' });
  } else if (t.building && t.building !== 'roof') {
    let poly = closedPoly(wayPts(wy)); if (poly.length < 3 || !poly.every(p => inside(p, 2))) continue;
    poly = ccw(poly); const a = Math.abs(area(poly)); if (a < 12) continue;
    let h = parseFloat(t.height); const lv = parseFloat(t['building:levels']);
    if (!h) h = lv ? lv * 3.2 + 1.5 : Math.min(22, 9 + (a > 150 ? 6 : 3) + ((wy.id % 7) * 0.9));
    if (t.building === 'church' || t.amenity === 'place_of_worship') h = Math.max(h, 22);
    if (t.building === 'garage' || t.building === 'shed' || t.building === 'kiosk') h = Math.min(h, 4);
    buildings.push({ id: wy.id, p: poly, h: r1(Math.min(h, 60)), k: t.building, a: Math.round(a), name: t.name || '' });
  } else if (t.leisure || t.landuse || (t.natural && t.natural !== 'water')) {
    let poly = closedPoly(wayPts(wy)); if (poly.length < 3) continue; poly = clipRect(poly); if (poly.length < 3) continue;
    green.push({ p: ccw(poly), t: t.leisure || t.landuse || t.natural });
  } else if ((t.natural === 'water' || t.waterway === 'riverbank') && wy.nodes[0] === wy.nodes.at(-1) && !bankIdsEarly.has(wy.id)) {
    let poly = closedPoly(wayPts(wy)); if (poly.length < 3) continue; poly = clipRect(poly); if (poly.length >= 3) water.push({ p: ccw(poly) });
  } else if (t.railway === 'tram') {
    const pts = wayPts(wy); if (pts.length >= 2) tram.push(pts);
  }
}
// Fluss (Rhein): Uferlinien als Sperre zeichnen und vom Fluss-Mittellauf aus füllen.
const bankIds = new Set();
for (const r of rels) if (r.tags && (r.tags.natural === 'water' || r.tags.waterway === 'riverbank')) for (const m of r.members) if (m.type === 'way' && m.role !== 'inner') bankIds.add(m.ref);
const usedTags = t => t.highway || t.building || t.leisure || t.landuse || t.natural || t.waterway || t.railway;
for (const wy of ways.values()) if (!wy.tags || !usedTags(wy.tags)) bankIds.add(wy.id);
const riverLines = [...ways.values()].filter(w => w.tags && w.tags.waterway === 'river').map(wayPts);
let waterRects = [];
if (riverLines.length) {
  const GW = Math.ceil(maxX - minX), GH = Math.ceil(maxZ - minZ); const g = new Uint8Array(GW * GH);
  const plot = (x, z, v) => { const i = Math.floor(x - minX), j = Math.floor(z - minZ); if (i >= 0 && j >= 0 && i < GW && j < GH) g[j * GW + i] = v; };
  const line = (pts, v, w = 0) => { for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k]; const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2) || 1; for (let s2 = 0; s2 <= n; s2++) { const x = ax + (bx - ax) * s2 / n, z = az + (bz - az) * s2 / n; for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) plot(x + dx, z + dz, v); } } };
  for (const id of bankIds) { const wy = ways.get(id); if (wy) line(wayPts(wy), 1, 1); }
  const stack = [];
  for (const pts of riverLines) for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k]; const n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let s2 = 0; s2 <= n; s2 += 5) { const x = ax + (bx - ax) * s2 / n, z = az + (bz - az) * s2 / n; const i = Math.floor(x - minX), j = Math.floor(z - minZ); if (i >= 0 && j >= 0 && i < GW && j < GH && !g[j * GW + i]) stack.push(j * GW + i); } }
  let filled = 0;
  while (stack.length) { const c = stack.pop(); if (g[c]) continue; g[c] = 2; filled++; const i = c % GW, j = (c / GW) | 0; if (i > 0) stack.push(c - 1); if (i < GW - 1) stack.push(c + 1); if (j > 0) stack.push(c - GW); if (j < GH - 1) stack.push(c + GW); }
  // Falls die Ufer fehlen und alles geflutet wurde: Mittellauf als 160 m breites Band
  if (filled > GW * GH * 0.6) { g.fill(0); for (const pts of riverLines) line(pts, 2, 80); console.warn('Ufer unvollständig – Fluss als Band'); }
  // Uferlinien-Zellen neben Wasser auch als Wasser zählen
  for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const c = j * GW + i; if (g[c] === 1 && (g[c - 1] === 2 || g[c + 1] === 2 || g[c - GW] === 2 || g[c + GW] === 2)) g[c] = 3; }
  // Rechtecke zusammenfassen (Zeilen-Läufe, vertikal verschmolzen)
  const open = new Map();
  for (let j = 0; j <= GH; j++) {
    const runs = [];
    if (j < GH) { let i = 0; while (i < GW) { const v = g[j * GW + i]; if (v === 2 || v === 3) { let e = i; while (e < GW && (g[j * GW + e] === 2 || g[j * GW + e] === 3)) e++; runs.push(i + ',' + e); i = e; } else i++; } }
    const now = new Set(runs);
    for (const [k, j0] of open) if (!now.has(k)) { const [a, e] = k.split(',').map(Number); waterRects.push([r1(minX + a), r1(minZ + j0), r1(minX + e), r1(minZ + j)]); open.delete(k); }
    for (const k of runs) if (!open.has(k)) open.set(k, j);
  }
  console.log('Fluss-Zellen', filled, 'Rechtecke', waterRects.length);
}
for (const nd of nodes.values()) if (nd.tags && nd.tags.natural === 'tree') { const p = proj(nd.lat, nd.lon); if (inside(p)) trees.push(p); }

// Erfundener Platz für die eigenen Häuser: echte Gebäude in diesem Kreis werden entfernt.
const pr = cfg.platz.radius;
let [px, pz] = cfg.platz.auto ? [0, 0] : proj(cfg.platz.lat, cfg.platz.lon);
if (cfg.platz.auto) {
  // Freie Fläche suchen: wenig Gebäude, kein Wasser, nah an einer Strasse, im Abstand [dMin, dMax] von der gesuchten Strasse.
  const [mx, mz] = proj(...meta.mitte), [dMin, dMax] = cfg.platz.abstandMeter;
  const Z = 2, GW = Math.ceil((maxX - minX) / Z), GH = Math.ceil((maxZ - minZ) / Z), occ = new Uint8Array(GW * GH);
  const fill = (poly, v) => { for (let j = 0; j < GH; j++) { const z = minZ + (j + 0.5) * Z, xs = []; for (let k = 0; k < poly.length; k++) { const [ax, az] = poly[k], [bx, bz] = poly[(k + 1) % poly.length]; if ((az <= z) !== (bz <= z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax)); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.floor((xs[k] - minX) / Z)); i < Math.min(GW, Math.ceil((xs[k + 1] - minX) / Z)); i++) occ[j * GW + i] = v; } };
  for (const b of buildings) fill(b.p, 1); for (const wt of water) fill(wt.p, 2);
  const kand = [];
  for (let x = minX + pr + 25; x < maxX - pr - 25; x += 6) for (let z = minZ + pr + 25; z < maxZ - pr - 25; z += 6) {
    const d = Math.hypot(x - mx, z - mz); if (d < dMin || d > dMax) continue;
    let bc = 0, wc = 0; for (let dx = -pr; dx <= pr; dx += Z) for (let dz = -pr; dz <= pr; dz += Z) { if (dx * dx + dz * dz > pr * pr) continue; const v = occ[Math.floor((z + dz - minZ) / Z) * GW + Math.floor((x + dx - minX) / Z)]; if (v === 1) bc++; else if (v === 2) wc++; }
    if (!wc) kand.push({ x, z, bc, d });
  }
  kand.sort((a, b) => a.bc - b.bc || a.d - b.d);
  let best = null;
  for (const k of kand.slice(0, 400)) { const rp = nearestRoadPoint(k.x, k.z, pr + 40); if (!rp) continue; const sc = k.bc * 4 + Math.max(0, rp.d - pr) * 0.6 + k.d * 0.01; if (!best || sc < best.sc) best = { ...k, sc }; }
  if (!best) throw new Error('kein freier Platz gefunden');
  px = r1(best.x); pz = r1(best.z); console.log(`Platz automatisch: ${Math.round(best.d)} m von der Strasse, ${best.bc} Gebäude-Zellen entfernt`);
}
const near = (poly, x, z, r) => poly.some(([a, b]) => Math.hypot(a - x, b - z) < r) || Math.hypot(...centroid(poly).map((v, i) => v - [x, z][i])) < r;
const keptB = buildings.filter(b => !near(b.p, px, pz, pr));

// Strassengraph (für GPS und Autopilot): alle Strassen ausser Treppen.
const nodeIdx = new Map(), gNodes = [], gEdges = new Set();
const gi = (id) => { if (!nodeIdx.has(id)) { nodeIdx.set(id, gNodes.length); gNodes.push(P(id)); } return nodeIdx.get(id); };
for (const r of roads) for (let i = 1; i < r.n.length; i++) { const a = gi(r.n[i - 1]), b = gi(r.n[i]); if (a !== b) gEdges.add(a < b ? a + ',' + b : b + ',' + a); }
// grösste zusammenhängende Komponente behalten
const adj = gNodes.map(() => []);
for (const e of gEdges) { const [a, b] = e.split(',').map(Number); adj[a].push(b); adj[b].push(a); }
const comp = new Int32Array(gNodes.length).fill(-1); let best = -1, bestN = 0;
for (let i = 0, c = 0; i < gNodes.length; i++) { if (comp[i] >= 0) continue; const st = [i]; comp[i] = c; let k = 0; while (st.length) { const v = st.pop(); k++; for (const u of adj[v]) if (comp[u] < 0) { comp[u] = c; st.push(u); } } if (k > bestN) { bestN = k; best = c; } c++; }
const remap = new Int32Array(gNodes.length).fill(-1), nodesOut = [];
gNodes.forEach((p, i) => { if (comp[i] === best && inside(p, 30)) { remap[i] = nodesOut.length; nodesOut.push(p); } });
const edgesOut = []; for (const e of gEdges) { const [a, b] = e.split(',').map(Number); if (remap[a] >= 0 && remap[b] >= 0) edgesOut.push(remap[a], remap[b]); }

// Läden, Bank und Häuser in passende Gebäude legen (deterministisch).
const SHOPS = ['autohaus', 'supermarkt', 'bank', 'kleiderladen', 'spielzeugladen', 'baeckerei', 'moebelhaus', 'tierhandlung', 'eisdiele', 'blumenladen', 'haus_stadthaus', 'haus_rheinvilla', 'haus_turmhaus']; // Polizei, Pizzeria, Doppelgänger: tools/osm/orte-nachtragen.mjs
function nearestRoadPoint(x, z, maxD) {
  let best = null;
  for (const r of roads) { if (r.w < 4.5) continue; for (let i = 1; i < r.p.length; i++) {
    const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i]; const dx = bx - ax, dz = bz - az; const L = dx * dx + dz * dz || 1;
    let t = ((x - ax) * dx + (z - az) * dz) / L; t = Math.max(0, Math.min(1, t)); const qx = ax + dx * t, qz = az + dz * t; const d = Math.hypot(qx - x, qz - z);
    if (d < maxD && (!best || d < best.d)) best = { x: qx, z: qz, d, w: r.w };
  } }
  return best;
}
function doorFor(b) { // Tür an der Wand, die der Strasse am nächsten ist
  let best = null;
  for (let i = 0; i < b.p.length; i++) {
    const [ax, az] = b.p[i], [bx, bz] = b.p[(i + 1) % b.p.length]; const len = Math.hypot(bx - ax, bz - az); if (len < 4) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2; const nx = (bz - az) / len, nz = -(bx - ax) / len; // aussen (CCW in x/z mit z nach Süden)
    const rp = nearestRoadPoint(mx + nx * 2, mz + nz * 2, 30); if (!rp) continue;
    if (!best || rp.d < best.d) best = { d: rp.d, x: r1(mx), z: r1(mz), nx: +nx.toFixed(3), nz: +nz.toFixed(3) };
  }
  return best;
}
const cand = keptB.filter(b => b.a > 140 && b.a < 2500 && !/church|cathedral|chapel|train_station/.test(b.k))
  .map(b => ({ b, door: doorFor(b), c: centroid(b.p) })).filter(c => c.door && c.door.d < 9)
  .sort((a, b) => (a.b.id % 9973) - (b.b.id % 9973));
const places = [], used = [];
for (const key of SHOPS) {
  // jeder Ort mindestens 90 m von den anderen, nicht zu nah am eigenen Platz
  // grosse Stadt (Bauauftrag 4): die Läden bleiben in erreichbarer Nähe des Platzes (laedenMaxMeter), der Rand ist zum Entdecken
  const nah = c => !cfg.laedenMaxMeter || Math.hypot(c.c[0] - px, c.c[1] - pz) < cfg.laedenMaxMeter;
  const pick = cand.find(c => !used.includes(c) && nah(c) && used.every(u => Math.hypot(u.c[0] - c.c[0], u.c[1] - c.c[1]) > 90) && Math.hypot(c.c[0] - px, c.c[1] - pz) > 60)
    || cand.find(c => !used.includes(c) && used.every(u => Math.hypot(u.c[0] - c.c[0], u.c[1] - c.c[1]) > 90) && Math.hypot(c.c[0] - px, c.c[1] - pz) > 60)
    || cand.find(c => !used.includes(c) && used.every(u => Math.hypot(u.c[0] - c.c[0], u.c[1] - c.c[1]) > 45));
  if (!pick) { console.warn('kein Gebäude für', key); continue; }
  used.push(pick); pick.b.shop = key;
  places.push({ id: key, building: pick.b.id, door: pick.door });
}
// eigene Häuser am erfundenen Platz (Ryan, Adam, Platz für ein drittes Kind)
const homes = [0, 1, 2, 3].map(i => { const ang = -Math.PI / 2 + (i - 1.5) * 0.75; return { slot: i, x: r1(px + Math.cos(ang) * (pr - 12)), z: r1(pz + Math.sin(ang) * (pr - 12)), rot: +(ang + Math.PI).toFixed(3) }; });

const start = nearestRoadPoint(px, pz + pr + 4, 80) || { x: px, z: pz };
const out = {
  id, name: cfg.name, quelle: '© OpenStreetMap-Mitwirkende (ODbL)', erzeugt: new Date().toISOString().slice(0, 10),
  bounds: [r1(minX), r1(minZ), r1(maxX), r1(maxZ)], origin: [lat0, lon0],
  roads: roads.map(r => ({ p: r.p, w: r.w, t: r.t, b: r.b, name: r.name })),
  buildings: keptB.map(b => ({ id: b.id, p: b.p, h: b.h, k: b.k, ...(b.shop ? { shop: b.shop } : {}) })),
  green: green.filter(g => Math.abs(area(g.p)) > 30), water, waterRects: rechteckeAusUfer(water, [r1(minX), r1(minZ), r1(maxX), r1(maxZ)]) || waterRects, trees, tram,
  graph: { nodes: nodesOut, edges: edgesOut },
  places, platz: { name: cfg.platz.name, x: r1(px), z: r1(pz), r: pr, homes }, start: { x: r1(start.x), z: r1(start.z) }
};
mkdirSync(new URL('../../data/staedte/', import.meta.url), { recursive: true });
const json = JSON.stringify(out);
writeFileSync(new URL(`../../data/staedte/${id}.json`, import.meta.url), json);
console.log(`${id}: ${out.roads.length} Strassen, ${out.buildings.length} Gebäude, ${out.green.length} Grünflächen, ${water.length} Wasser, ${trees.length} Bäume, Graph ${nodesOut.length} Knoten, Orte ${places.length}, ${(json.length / 1e6).toFixed(2)} MB`);

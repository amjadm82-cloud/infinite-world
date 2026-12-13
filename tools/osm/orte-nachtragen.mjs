// Neue Orte (Polizeistation, Pizzeria, Haus der Doppelgänger) in eine fertige Stadt legen,
// ohne die Stadt neu aus OSM zu laden. Gleiche Regeln wie build-city.mjs (Tür zur nächsten Strasse).
// Aufruf: node tools/osm/orte-nachtragen.mjs [stadt-id ...]   (ohne id: alle Städte in data/staedte)
import fs from 'node:fs';
const NEU = ['polizei', 'pizzeria', 'doppelgaenger'];
const r1 = v => Math.round(v * 10) / 10;
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; };
const centroid = p => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync('data/staedte').filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
for (const id of ids) {
  const datei = `data/staedte/${id}.json`, d = JSON.parse(fs.readFileSync(datei, 'utf8'));
  const fehlt = NEU.filter(k => !d.places.some(p => p.id === k)); if (!fehlt.length) { console.log(id, 'schon vollständig'); continue; }
  const roads = d.roads.filter(r => r.w >= 4.5);
  const naechste = (x, z, maxD) => { let best = null;
    for (const r of roads) for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i]; const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      let t = ((x - ax) * dx + (z - az) * dz) / L; t = Math.max(0, Math.min(1, t)); const qx = ax + dx * t, qz = az + dz * t, dd = Math.hypot(qx - x, qz - z);
      if (dd < maxD && (!best || dd < best.d)) best = { x: qx, z: qz, d: dd }; }
    return best; };
  const tuer = b => { const p = area(b.p) < 0 ? b.p.slice().reverse() : b.p; let best = null;
    for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; const len = Math.hypot(bx - ax, bz - az); if (len < 4) continue;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = (bz - az) / len, nz = -(bx - ax) / len; const rp = naechste(mx + nx * 2, mz + nz * 2, 30); if (!rp) continue;
      if (!best || rp.d < best.d) best = { d: rp.d, x: r1(mx), z: r1(mz), nx: +nx.toFixed(3), nz: +nz.toFixed(3) }; }
    return best; };
  const benutzt = d.places.map(p => { const b = d.buildings.find(x => x.id === p.building); return b ? centroid(b.p) : [p.door.x, p.door.z]; });
  const P = d.platz, [x0, z0, x1, z1] = d.bounds;
  const cand = d.buildings.filter(b => !b.shop && Math.abs(area(b.p)) > 140 && Math.abs(area(b.p)) < 2500 && !/church|cathedral|chapel|train_station/.test(b.k))
    .map(b => ({ b, c: centroid(b.p) })).filter(c => c.c[0] > x0 + 60 && c.c[0] < x1 - 60 && c.c[1] > z0 + 60 && c.c[1] < z1 - 60)
    .sort((a, b) => (a.b.id % 9973) - (b.b.id % 9973));
  for (const key of fehlt) {
    // Doppelgänger wohnen weit weg vom eigenen Platz (die Kinder müssen hinfahren), die anderen eher in der Nähe
    const passt = c => benutzt.every(u => Math.hypot(u[0] - c.c[0], u[1] - c.c[1]) > 90) && (key === 'doppelgaenger' ? Math.hypot(c.c[0] - P.x, c.c[1] - P.z) > 350 && Math.hypot(c.c[0] - P.x, c.c[1] - P.z) < 900 : Math.hypot(c.c[0] - P.x, c.c[1] - P.z) > 80 && Math.hypot(c.c[0] - P.x, c.c[1] - P.z) < 550);
    let pick = null; for (const c of cand) { if (c.b.shop || !passt(c)) continue; const t = tuer(c.b); if (t && t.d < 9) { pick = { ...c, t }; break; } }
    if (!pick) { console.warn(id, 'kein Gebäude für', key); continue; }
    pick.b.shop = key; benutzt.push(pick.c); d.places.push({ id: key, building: pick.b.id, door: pick.t });
    console.log(id, key, '→ Gebäude', pick.b.id, 'Tür', pick.t.x, pick.t.z, 'Abstand Platz', Math.round(Math.hypot(pick.c[0] - P.x, pick.c[1] - P.z)), 'm');
  }
  fs.writeFileSync(datei, JSON.stringify(d));
}

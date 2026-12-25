// Strassen-Wissen: Name und Tempolimit der Strasse an einer Stelle (schnelle Suche über ein Raster).
const LIMIT = { primary: 50, secondary: 50, tertiary: 40, unclassified: 30, residential: 30, living_street: 20, service: 20, pedestrian: 20, footway: 20, path: 20, cycleway: 20, platform: 20 };
const FUSS = new Set(['footway', 'path', 'cycleway', 'platform', 'steps']);
export class Strassen {
  constructor(daten, zelle = 20) {
    this.Z = zelle; this.raster = new Map(); this.roads = daten.roads;
    daten.roads.forEach((r, ri) => { for (let k = 1; k < r.p.length; k++) { const [ax, az] = r.p[k - 1], [bx, bz] = r.p[k];
      const i0 = Math.floor(Math.min(ax, bx) / zelle) - 1, i1 = Math.floor(Math.max(ax, bx) / zelle) + 1, j0 = Math.floor(Math.min(az, bz) / zelle) - 1, j1 = Math.floor(Math.max(az, bz) / zelle) + 1;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const key = i * 100003 + j; let l = this.raster.get(key); if (!l) this.raster.set(key, l = []); l.push(ri, k); } } });
  }
  // nächste Strasse: { road, name, typ, limit, d }
  bei(x, z, nurBenannt = false, fahrbahn = false) {
    const l = this.raster.get(Math.floor(x / this.Z) * 100003 + Math.floor(z / this.Z)); if (!l) return null;
    let best = null, bd = Infinity;
    for (let n = 0; n < l.length; n += 2) { const r = this.roads[l[n]]; if (nurBenannt && !r.name) continue; if (fahrbahn && FUSS.has(r.t)) continue; const [ax, az] = r.p[l[n + 1] - 1], [bx, bz] = r.p[l[n + 1]];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-6; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const d = Math.hypot(ax + dx * t - x, az + dz * t - z) - r.w / 2; if (d < bd) { bd = d; best = r; } }
    return best ? { road: best, name: best.name || '', typ: best.t, limit: LIMIT[best.t] || 30, d: Math.max(0, bd) } : null;
  }
}

// Baut die 3D-Stadt aus den vorab erzeugten OSM-Daten und hält das Kollisionsraster.
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';
import { mat, eigenesHaus } from './models.js';

export const FREI = 0, HAUS = 1, WASSER = 2, RAND = 3, KLEIN = 4; // KLEIN: Baum/Laterne (sperrt Laufen, nicht die Kamera)

// Sammelt Dreiecke für zusammengeführte Geometrie – in Kacheln (KACHEL Meter), damit das Tablet nur zeichnet,
// was die Kamera sieht und was nicht im Nebel verschwindet (grosse Stadt, Bauauftrag 4).
const KACHEL = 350;
export const KACHELN = []; // alle Kachel-Meshes der Stadt (für das Ausblenden in der Ferne)
class Geo {
  constructor() { this.t = new Map(); }
  get p() { let n = []; for (const k of this.t.values()) if (k.p.length) { n = k.p; break; } return n; } // «hat Inhalt?»
  tri(a, b, c, ua, ub, uc, want) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (want && n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; n = n.map(v => -v); }
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const key = Math.floor((a[0] + b[0] + c[0]) / 3 / KACHEL) + ',' + Math.floor((a[2] + b[2] + c[2]) / 3 / KACHEL);
    let k = this.t.get(key); if (!k) this.t.set(key, k = { p: [], n: [], uv: [] });
    k.p.push(...a, ...b, ...c); k.n.push(...n, ...n, ...n); k.uv.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud, want) { this.tri(a, b, c, ua, ub, uc, want); this.tri(a, c, d, ua, uc, ud, want); }
  mesh(material, shadow = true) {
    const grp = new THREE.Group();
    for (const k of this.t.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(k.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; grp.add(m);
      if (g.boundingSphere.radius < KACHEL * 1.5) KACHELN.push(m);
    }
    return grp;
  }
}
// Viele gleiche Dinge (Bäume, Laternen) pro Kachel als eigenes InstancedMesh: so fallen ferne Kacheln weg
function kachelInstanzen(geo, material, liste, schatten = false) {
  const grp = new THREE.Group(), t = new Map();
  for (const it of liste) { const key = Math.floor(it.x / KACHEL) + ',' + Math.floor(it.z / KACHEL); (t.get(key) || t.set(key, []).get(key)).push(it); }
  for (const l of t.values()) {
    const im = new THREE.InstancedMesh(geo, material, l.length); l.forEach((it, i) => { im.setMatrixAt(i, it.m); if (it.c) im.setColorAt(i, it.c); });
    im.computeBoundingSphere(); im.castShadow = schatten; im.receiveShadow = true; grp.add(im); KACHELN.push(im);
  }
  return grp;
}
const area = poly => { let a = 0; for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length]; a += x1 * z2 - x2 * z1; } return a / 2; };

export class Stadt {
  constructor(data, scene) {
    this.d = data; this.scene = scene; this.gruppe = new THREE.Group(); scene.add(this.gruppe);
    const [x0, z0, x1, z1] = data.bounds; this.x0 = x0; this.z0 = z0; this.W = Math.ceil(x1 - x0); this.H = Math.ceil(z1 - z0);
    this.grid = new Uint8Array(this.W * this.H);
    this.fensterMats = []; this.lampenMat = null; this.wasserTex = null; this.muenzen = [];
    this.gebaeudeById = new Map(data.buildings.map(b => [b.id, b]));
  }
  // Kacheln hinter dem Nebel nicht zeichnen (spart viel auf dem Tablet)
  sicht(x, z, weit) { for (const m of KACHELN) { const c = m.geometry.boundingSphere; m.visible = Math.hypot(c.center.x - x, c.center.z - z) - c.radius < weit; } }
  // ---------- Kollision ----------
  zelle(x, z) { const i = Math.floor(x - this.x0), j = Math.floor(z - this.z0); if (i < 1 || j < 1 || i >= this.W - 1 || j >= this.H - 1) return RAND; return this.grid[j * this.W + i]; }
  frei(x, z) { return this.zelle(x, z) === FREI; }
  fuellePoly(poly, v, nurWenn = -1) {
    let minZ = Infinity, maxZ = -Infinity; for (const p of poly) { minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]); }
    const j0 = Math.max(0, Math.floor(minZ - this.z0)), j1 = Math.min(this.H - 1, Math.ceil(maxZ - this.z0));
    for (let j = j0; j <= j1; j++) {
      const z = this.z0 + j + 0.5, xs = [];
      for (let k = 0; k < poly.length; k++) { const [ax, az] = poly[k], [bx, bz] = poly[(k + 1) % poly.length]; if ((az <= z) !== (bz <= z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.round(xs[k] - this.x0)), i1 = Math.min(this.W - 1, Math.round(xs[k + 1] - this.x0) - 1);
        for (let i = i0; i <= i1; i++) { const idx = j * this.W + i; if (nurWenn < 0 || this.grid[idx] === nurWenn) this.grid[idx] = v; }
      }
    }
  }
  fuelleLinie(pts, w, v, nurWenn) {
    for (let k = 1; k < pts.length; k++) {
      const [ax, az] = pts[k - 1], [bx, bz] = pts[k]; const L = Math.hypot(bx - ax, bz - az); const n = Math.ceil(L);
      for (let s = 0; s <= n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n;
        for (let dx = -w / 2; dx <= w / 2; dx += 0.7) for (let dz = -w / 2; dz <= w / 2; dz += 0.7) {
          const i = Math.floor(x + dx - this.x0), j = Math.floor(z + dz - this.z0); if (i < 0 || j < 0 || i >= this.W || j >= this.H) continue;
          const idx = j * this.W + i; if (this.grid[idx] === nurWenn) this.grid[idx] = v; } }
    }
  }
  rechteck(cx, cz, w, d, rot, v) {
    const c = Math.cos(rot), s = Math.sin(rot), pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]);
    this.fuellePoly(pts, v);
  }
  // ---------- Bauen ----------
  bauen(schoen) {
    const d = this.d;
    for (const w of d.water) this.fuellePoly(w.p, WASSER);
    for (const [ax, az, bx, bz] of d.waterRects || []) for (let j = Math.max(0, Math.floor(az - this.z0)); j < Math.min(this.H, Math.ceil(bz - this.z0)); j++) this.grid.fill(WASSER, j * this.W + Math.max(0, Math.floor(ax - this.x0)), j * this.W + Math.min(this.W, Math.ceil(bx - this.x0)));
    for (const r of d.roads) this.fuelleLinie(r.p, r.b ? r.w + 1 : r.w, FREI, WASSER); // Strassen sind nie Wasser (Brücken, unterirdische Bäche)
    for (const b of d.buildings) this.fuellePoly(b.p, HAUS);
    for (const r of d.roads) this.fuelleLinie(r.p, Math.min(r.w, 2.8), FREI, HAUS); // Durchgänge unter Häusern bleiben begehbar
    this.boden(); this.gruen(); this.wasser(); this.strassen(); this.haeuser(); this.baeume(schoen); this.lampen(); this.strassenMoebel(); this.tram(); this.platz();
  }
  boden() {
    const [x0, z0, x1, z1] = this.d.bounds, m = 400;
    const t = TX.pflasterTextur('#b3a998'); t.repeat.set((x1 - x0 + 2 * m) / 3, (z1 - z0 + 2 * m) / 3);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 2 * m, z1 - z0 + 2 * m), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); ground.receiveShadow = true; this.gruppe.add(ground);
    // Rand: Hecke, damit klar ist, wo die Stadt endet
    const g = new Geo(), hh = 1.6;
    const ring = [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x1 - 1, z1 - 1], [x0 + 1, z1 - 1]];
    for (let i = 0; i < 4; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % 4]; const L = Math.hypot(bx - ax, bz - az);
      g.quad([ax, 0, az], [bx, 0, bz], [bx, hh, bz], [ax, hh, az], [0, 0], [L / 2, 0], [L / 2, 1], [0, 1]); g.quad([ax, 0, az], [ax, hh, az], [bx, hh, bz], [bx, 0, bz], [0, 0], [0, 1], [L / 2, 1], [L / 2, 0]); }
    const ht = TX.grasTextur(); this.gruppe.add(g.mesh(new THREE.MeshStandardMaterial({ map: ht, color: '#3f7a2a' }), false));
  }
  gruen() {
    const g = new Geo();
    for (const gr of this.d.green) {
      const pts = gr.p.map(p => new THREE.Vector2(p[0], p[1]));
      let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, []); } catch { continue; }
      for (const [a, b, c] of tris) { const A = gr.p[a], Bp = gr.p[b], Cp = gr.p[c]; g.tri([A[0], 0.03, A[1]], [Bp[0], 0.03, Bp[1]], [Cp[0], 0.03, Cp[1]], [A[0] / 5, A[1] / 5], [Bp[0] / 5, Bp[1] / 5], [Cp[0] / 5, Cp[1] / 5], [0, 1, 0]); }
    }
    this.gruppe.add(g.mesh(new THREE.MeshStandardMaterial({ map: TX.grasTextur(), roughness: 1 }), false));
  }
  wasser() {
    const g = new Geo();
    for (const w of this.d.water) {
      const pts = w.p.map(p => new THREE.Vector2(p[0], p[1]));
      let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, []); } catch { continue; }
      for (const [a, b, c] of tris) { const A = w.p[a], Bp = w.p[b], Cp = w.p[c]; g.tri([A[0], 0.04, A[1]], [Bp[0], 0.04, Bp[1]], [Cp[0], 0.04, Cp[1]], [A[0] / 25, A[1] / 25], [Bp[0] / 25, Bp[1] / 25], [Cp[0] / 25, Cp[1] / 25], [0, 1, 0]); }
    }
    for (const [ax, az, bx, bz] of this.d.waterRects || []) g.quad([ax, 0.04, az], [bx, 0.04, az], [bx, 0.04, bz], [ax, 0.04, bz], [ax / 25, az / 25], [bx / 25, az / 25], [bx / 25, bz / 25], [ax / 25, bz / 25], [0, 1, 0]);
    this.wasserTex = TX.wasserTextur();
    const m = g.mesh(new THREE.MeshStandardMaterial({ map: this.wasserTex, roughness: 0.15, metalness: 0.3, color: '#cfe8ff' }), false); m.castShadow = false; this.gruppe.add(m);
  }
  strassen() {
    const asph = new Geo(), pfl = new Geo(), bruecke = new Geo();
    const ORD = { footway: 0.05, path: 0.05, cycleway: 0.05, pedestrian: 0.055, service: 0.06, living_street: 0.062, residential: 0.065, unclassified: 0.065, tertiary: 0.07, secondary: 0.072, primary: 0.075, trunk: 0.075 };
    for (const r of this.d.roads) {
      const pts = r.p; if (pts.length < 2) continue;
      const fuss = /footway|path|cycleway|pedestrian|living_street|track|bridleway/.test(r.t);
      const geo = fuss ? pfl : asph; const y = (ORD[r.t] ?? 0.06) + (r.b ? 0.25 : 0); const hw = r.w / 2;
      let v = 0;
      const offs = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        let nx = -dz, nz = dx; let k = 1;
        if (i > 0 && i < pts.length - 1) { const d1 = [p[0] - a[0], p[1] - a[1]], l1 = Math.hypot(...d1) || 1; const n1 = [-d1[1] / l1, d1[0] / l1]; const dot = n1[0] * nx + n1[1] * nz; k = 1 / Math.max(0.5, dot); }
        return [nx * hw * k, nz * hw * k];
      });
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], oa = offs[i - 1], ob = offs[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const v2 = v + L / (fuss ? 4 : 8);
        const uA = fuss ? r.w / 4 : 1;
        geo.quad([a[0] - oa[0], y, a[1] - oa[1]], [a[0] + oa[0], y, a[1] + oa[1]], [b[0] + ob[0], y, b[1] + ob[1]], [b[0] - ob[0], y, b[1] - ob[1]], [0, v], [uA, v], [uA, v2], [0, v2], [0, 1, 0]);
        if (r.b) { // Brücke: Seiten und Geländer
          for (const s of [-1, 1]) { const A = [a[0] + s * oa[0], b[0] + s * ob[0]], Z = [a[1] + s * oa[1], b[1] + s * ob[1]];
            bruecke.quad([A[0], -0.6, Z[0]], [A[1], -0.6, Z[1]], [A[1], y + 1.0, Z[1]], [A[0], y + 1.0, Z[0]], [0, 0], [L / 3, 0], [L / 3, 1], [0, 1], [s * oa[0], 0, s * oa[1]]);
            bruecke.quad([A[0], -0.6, Z[0]], [A[0], y + 1.0, Z[0]], [A[1], y + 1.0, Z[1]], [A[1], -0.6, Z[1]], [0, 0], [0, 1], [L / 3, 1], [L / 3, 0], [-s * oa[0], 0, -s * oa[1]]); }
        }
        v = v2;
      }
    }
    const at = TX.asphaltTextur(), pt = TX.pflasterTextur('#c9bfae');
    const am = asph.mesh(new THREE.MeshStandardMaterial({ map: at, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
    const pm = pfl.mesh(new THREE.MeshStandardMaterial({ map: pt, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false);
    this.gruppe.add(am, pm);
    if (bruecke.p.length) this.gruppe.add(bruecke.mesh(new THREE.MeshStandardMaterial({ color: '#b9ab94', roughness: 0.9 })));
  }
  tram() {
    const g = new Geo();
    for (const pts of this.d.tram || []) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      for (const s of [-0.72, 0.72]) { const w = 0.07; const y = 0.085;
        g.quad([a[0] + nx * (s - w), y, a[1] + nz * (s - w)], [a[0] + nx * (s + w), y, a[1] + nz * (s + w)], [b[0] + nx * (s + w), y, b[1] + nz * (s + w)], [b[0] + nx * (s - w), y, b[1] + nz * (s - w)], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]); }
    }
    if (g.p.length) this.gruppe.add(g.mesh(new THREE.MeshStandardMaterial({ color: '#8c949c', metalness: 0.8, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), false));
  }
  haeuser() {
    const N = TX.FASSADEN.length;
    const oben = [...Array(N)].map(() => new Geo()), unten = [...Array(N)].map(() => new Geo());
    const dach = new Geo(), flach = new Geo();
    for (const b of this.d.buildings) {
      const st = b.shop ? (b.id % 3 === 0 ? 1 : b.id % 3 === 1 ? 0 : 5) : (b.k === 'commercial' || b.k === 'office' || b.h > 24) && b.id % 2 ? 6 : b.id % (N - 1);
      const P = b.p, h = b.h, eg = h > 6 ? 4 : h; let u = 0;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], c = P[(i + 1) % P.length]; const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.01) continue;
        const out = [(c[1] - a[1]) / L, 0, -(c[0] - a[0]) / L]; const u2 = u + L / 3;
        unten[st].quad([a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], eg, c[1]], [a[0], eg, a[1]], [u2, 0], [u, 0], [u, 1], [u2, 1], out); // u läuft von rechts nach links: Schrift von aussen lesbar (nicht gespiegelt)
        if (h > eg) { const vt = (h - eg) / 3.2; oben[st].quad([a[0], eg, a[1]], [c[0], eg, c[1]], [c[0], h, c[1]], [a[0], h, a[1]], [u2, 0], [u, 0], [u, vt], [u2, vt], out); }
        u = Math.round(u2);
      }
      // Dach
      const L0 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), L1 = P.length === 4 ? Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) : 0;
      const rechteckig = P.length === 4 && Math.abs(Math.abs(area(P)) - L0 * L1) < 0.12 * L0 * L1 && Math.min(L0, L1) < 22;
      if (rechteckig) {
        const [p0, p1, p2, p3] = L0 >= L1 ? P : [P[1], P[2], P[3], P[0]]; const kurz = Math.min(L0, L1); const rh = h + Math.min(kurz * 0.45, 6);
        const mid = (a, c) => [(a[0] + c[0]) / 2, rh, (a[1] + c[1]) / 2];
        const rA = mid(p3, p0), rB = mid(p1, p2); const lang = Math.max(L0, L1) / 3, schr = Math.hypot(kurz / 2, rh - h) / 3;
        const v3 = (p) => [p[0], h, p[1]];
        dach.quad(v3(p0), v3(p1), rB, rA, [0, 0], [lang, 0], [lang, schr], [0, schr], [0, 1, 0]);
        dach.quad(v3(p2), v3(p3), rA, rB, [0, 0], [lang, 0], [lang, schr], [0, schr], [0, 1, 0]);
        const gw = oben[st]; const k2 = kurz / 3;
        gw.tri(v3(p1), v3(p2), rB, [0, 0], [k2, 0], [k2 / 2, (rh - h) / 3.2], [p2[1] - p1[1], 0, -(p2[0] - p1[0])]);
        gw.tri(v3(p3), v3(p0), rA, [0, 0], [k2, 0], [k2 / 2, (rh - h) / 3.2], [(p0[1] - p3[1]), 0, -(p0[0] - p3[0])]);
        b.dachH = rh;
      } else {
        const pts = P.map(p => new THREE.Vector2(p[0], p[1])); let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, []); } catch { tris = []; }
        for (const [a, c, e] of tris) flach.tri([P[a][0], h, P[a][1]], [P[c][0], h, P[c][1]], [P[e][0], h, P[e][1]], [P[a][0] / 4, P[a][1] / 4], [P[c][0] / 4, P[c][1] / 4], [P[e][0] / 4, P[e][1] / 4], [0, 1, 0]);
        b.dachH = h;
      }
    }
    for (let i = 0; i < N; i++) {
      const tag = TX.fassadenTextur(i, false), nacht = TX.fassadenTextur(i, true), egT = TX.erdgeschossTextur(i, false), egN = TX.erdgeschossTextur(i, true);
      const mo = new THREE.MeshStandardMaterial({ map: tag, emissiveMap: nacht, emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0, roughness: 0.85 });
      const mu = new THREE.MeshStandardMaterial({ map: egT, emissiveMap: egN, emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0, roughness: 0.85 });
      this.fensterMats.push(mo, mu);
      if (oben[i].p.length) this.gruppe.add(oben[i].mesh(mo)); if (unten[i].p.length) this.gruppe.add(unten[i].mesh(mu));
    }
    this.gruppe.add(dach.mesh(new THREE.MeshStandardMaterial({ map: TX.dachTextur(), roughness: 0.8 })));
    this.gruppe.add(flach.mesh(new THREE.MeshStandardMaterial({ map: TX.flachdachTextur(), roughness: 0.95 })));
  }
  baeume(schoen) {
    const pos = this.d.trees.slice();
    let seed = 42; const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (const gr of this.d.green) {
      const a = Math.abs(area(gr.p)); if (!/park|garden|wood|forest|recreation|cemetery|grass|meadow/.test(gr.t)) continue;
      let xs = gr.p.map(p => p[0]), zs = gr.p.map(p => p[1]); const [mx, Mx, mz, Mz] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const n = Math.min(80, Math.floor(a / (/wood|forest/.test(gr.t) ? 40 : 160)));
      for (let k = 0, tries = 0; k < n && tries < n * 8; tries++) { const x = mx + r() * (Mx - mx), z = mz + r() * (Mz - mz); if (this.inPoly(gr.p, x, z) && this.frei(x, z)) { pos.push([x, z]); k++; } }
    }
    const ok = pos.filter(([x, z]) => this.frei(x, z));
    const q = new THREE.Quaternion(), sc = new THREE.Vector3(); const st = [], kr = [];
    ok.forEach(([x, z]) => {
      const s = 0.8 + r() * 0.6;
      st.push({ x, z, m: new THREE.Matrix4().compose(new THREE.Vector3(x, 1.5 * s, z), q, sc.set(s, s, s)) });
      q.setFromEuler(new THREE.Euler(0, r() * 6, 0)); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 3.6 * s + 1, z), q, sc.set(s, s * (0.9 + r() * 0.4), s)); q.identity();
      kr.push({ x, z, m, c: new THREE.Color().setHSL(0.25 + r() * 0.08, 0.45, 0.32 + r() * 0.12) });
      this.fuellePoly([[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]], KLEIN);
    });
    this.gruppe.add(kachelInstanzen(new THREE.CylinderGeometry(0.18, 0.28, 3, 6), mat('#6b4a2f'), st, true),
      kachelInstanzen(new THREE.IcosahedronGeometry(2.2, schoen ? 1 : 0), new THREE.MeshStandardMaterial({ color: '#3f8a3a', flatShading: true, roughness: 0.9 }), kr, true));
  }
  // Bauauftrag 6: Bänke, Blumenkästen, Velos, Briefkästen, Café-Tische mit Schirm, Werbesäulen (nur erfundene Marken).
  // Jede Art ist EINE Geometrie mit Farben pro Ecke → pro Kachel ein Zeichenaufruf; ferne Kacheln fallen weg (sicht).
  strassenMoebel() {
    const r = (() => { let x = 4242; return () => (x = (x * 16807) % 2147483647) / 2147483647; })();
    const teile = (liste) => { const pos = [], nor = [], col = [], uv = []; for (const [geo, farbe, x, y, z, ry = 0, rx = 0] of liste) { const g = geo.clone().toNonIndexed(); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); const c = new THREE.Color(farbe);
        pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...(g.attributes.uv?.array || new Float32Array(g.attributes.position.count * 2))); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r1, r2, h, n = 10) => new THREE.CylinderGeometry(r1, r2, h, n), S = (rr) => new THREE.SphereGeometry(rr, 8, 6), T = (rr, t) => new THREE.TorusGeometry(rr, t, 5, 14);
    const holz = '#9a6a3c', metall = '#30363d';
    const arten = {
      bank: teile([[B(1.8, 0.08, 0.5), holz, 0, 0.48, 0], [B(1.8, 0.4, 0.06), holz, 0, 0.78, -0.24], [B(0.08, 0.48, 0.45), metall, -0.8, 0.24, 0], [B(0.08, 0.48, 0.45), metall, 0.8, 0.24, 0]]),
      blumen: teile([[B(1.6, 0.45, 0.6), '#7b5a3a', 0, 0.22, 0], [B(1.5, 0.08, 0.5), '#4a3322', 0, 0.46, 0], ...[...Array(9)].map((_, i) => [S(0.13), ['#ff5a7a', '#ffd23f', '#ff8c42', '#b06cff', '#ffffff', '#ff3b3b'][i % 6], -0.6 + i * 0.15, 0.6 + (i % 2) * 0.05, (i % 3 - 1) * 0.14]), ...[...Array(6)].map((_, i) => [S(0.12), '#3f8a3a', -0.55 + i * 0.22, 0.5, (i % 2 ? 0.15 : -0.15)])]),
      velo: teile([[T(0.32, 0.035), '#1d1d1d', -0.5, 0.34, 0, Math.PI / 2], [T(0.32, 0.035), '#1d1d1d', 0.5, 0.34, 0, Math.PI / 2], [B(1.0, 0.05, 0.05), '#e63946', 0, 0.55, 0], [B(0.05, 0.45, 0.05), '#e63946', -0.15, 0.5, 0], [B(0.25, 0.05, 0.12), '#222', -0.15, 0.75, 0], [B(0.05, 0.4, 0.05), '#e63946', 0.42, 0.55, 0], [B(0.05, 0.05, 0.5), '#222', 0.42, 0.78, 0]]),
      briefkasten: teile([[C(0.06, 0.06, 0.8, 6), metall, 0, 0.4, 0], [B(0.45, 0.55, 0.35), '#ffcc00', 0, 1.05, 0], [C(0.225, 0.225, 0.35, 10), '#ffcc00', 0, 1.33, 0, 0, Math.PI / 2], [B(0.3, 0.04, 0.02), '#222', 0, 1.15, 0.18], [B(0.12, 0.12, 0.01), '#2f80ed', 0, 0.9, 0.18]]),
      cafe: teile([[C(0.4, 0.4, 0.04, 14), '#f4efe6', 0, 0.75, 0], [C(0.04, 0.04, 0.75, 6), metall, 0, 0.37, 0], [C(0.25, 0.25, 0.03, 10), metall, 0, 0.015, 0], [C(0.03, 0.03, 2.2, 6), '#ddd', 0, 1.3, 0], [new THREE.ConeGeometry(1.3, 0.5, 8), '#e63946', 0, 2.35, 0],
        ...[[-0.75, 0], [0.75, 0]].flatMap(([x, z]) => [[B(0.4, 0.05, 0.4), '#5b3b22', x, 0.45, z], [B(0.04, 0.45, 0.4), '#5b3b22', x + Math.sign(x) * 0.2, 0.68, z], [B(0.04, 0.45, 0.04), metall, x, 0.22, z]])]),
    };
    // Plätze entlang der Gehsteige (andere Abstände als die Laternen)
    const plaetze = { bank: [], blumen: [], velo: [], briefkasten: [], cafe: [], saeule: [] }, typen = ['bank', 'blumen', 'velo', 'bank', 'briefkasten', 'blumen', 'cafe', 'velo', 'saeule', 'blumen'];
    for (const rd of this.d.roads) { if (rd.w < 5 || rd.b) continue; let acc = 7 + r() * 10, side = 1;
      for (let i = 1; i < rd.p.length; i++) { const a = rd.p[i - 1], b = rd.p[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
        while (acc < L) { const t = acc / L, off = rd.w / 2 + 1.9; const x = a[0] + (b[0] - a[0]) * t + nx * off * side, z = a[1] + (b[1] - a[1]) * t + nz * off * side;
          const typ = typen[Math.floor(r() * typen.length)];
          if (this.frei(x, z) && this.frei(x + 1.2, z) && this.frei(x - 1.2, z) && this.frei(x, z + 1.2) && this.frei(x, z - 1.2)) plaetze[typ].push({ x, z, ry: rot + Math.PI / 2 + (side < 0 ? Math.PI : 0) });
          side = -side; acc += 22 + r() * 14; }
        acc -= L; } }
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }), q = new THREE.Quaternion(), e = new THREE.Euler(), eins = new THREE.Vector3(1, 1, 1);
    const liste = l => l.map(p => ({ x: p.x, z: p.z, m: new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, p.z), q.setFromEuler(e.set(0, p.ry, 0)), eins) }));
    for (const [art, geo] of Object.entries(arten)) { this.gruppe.add(kachelInstanzen(geo, mt, liste(plaetze[art]), true)); for (const p of plaetze[art]) this.fuellePoly([[p.x - 0.35, p.z - 0.35], [p.x + 0.35, p.z - 0.35], [p.x + 0.35, p.z + 0.35], [p.x - 0.35, p.z + 0.35]], KLEIN); }
    // Werbesäulen mit erfundenen Marken
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); const marken = [['Sternli Limo', '#ff5a5f', '🍋'], ['Mondkeks', '#2f80ed', '🍪'], ['Raketen-Eis', '#a259ff', '🍦'], ['Rheinbrise Saft', '#27ae60', '🧃']];
    marken.forEach(([n, f, ic], i) => { x.fillStyle = f; x.fillRect(i * 256, 0, 256, 256); x.fillStyle = '#fff'; x.font = 'bold 34px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(n, i * 256 + 128, 200); x.font = '110px system-ui, sans-serif'; x.fillText(ic, i * 256 + 128, 130); });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.gruppe.add(kachelInstanzen(new THREE.CylinderGeometry(0.6, 0.6, 2.6, 16, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), plaetze.saeule.map(p => ({ x: p.x, z: p.z, m: new THREE.Matrix4().makeTranslation(p.x, 1.6, p.z) })), true),
      kachelInstanzen(new THREE.CylinderGeometry(0.72, 0.62, 0.3, 16), mat('#2b5d3a', { m: 0.3 }), plaetze.saeule.map(p => ({ x: p.x, z: p.z, m: new THREE.Matrix4().makeTranslation(p.x, 3.05, p.z) }))),
      kachelInstanzen(new THREE.CylinderGeometry(0.66, 0.7, 0.3, 16), mat('#2b5d3a', { m: 0.3 }), plaetze.saeule.map(p => ({ x: p.x, z: p.z, m: new THREE.Matrix4().makeTranslation(p.x, 0.15, p.z) }))));
    for (const p of plaetze.saeule) this.fuellePoly([[p.x - 0.6, p.z - 0.6], [p.x + 0.6, p.z - 0.6], [p.x + 0.6, p.z + 0.6], [p.x - 0.6, p.z + 0.6]], KLEIN);
    this.moebelZahl = Object.fromEntries(Object.entries(plaetze).map(([k, v]) => [k, v.length]));
  }
  inPoly(poly, x, z) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  lampen() {
    const pos = [];
    for (const r of this.d.roads) { if (r.w < 6 || r.b) continue; let acc = 14, side = 1;
      for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
        while (acc < L) { const t = acc / L; const off = r.w / 2 + 0.8; const x = a[0] + (b[0] - a[0]) * t + nx * off * side, z = a[1] + (b[1] - a[1]) * t + nz * off * side; if (this.frei(x, z) && this.frei(x + 1, z) && this.frei(x - 1, z)) pos.push([x, z]); side = -side; acc += 30; }
        acc -= L; } }
    this.lampenMat = new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#ffd27a', emissiveIntensity: 0 });
    pos.forEach(([x, z]) => this.fuellePoly([[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]], KLEIN));
    this.gruppe.add(kachelInstanzen(new THREE.CylinderGeometry(0.07, 0.1, 4.5, 6), mat('#2d3436', { m: 0.6 }), pos.map(([x, z]) => ({ x, z, m: new THREE.Matrix4().makeTranslation(x, 2.25, z) })), true),
      kachelInstanzen(new THREE.SphereGeometry(0.28, 8, 6), this.lampenMat, pos.map(([x, z]) => ({ x, z, m: new THREE.Matrix4().makeTranslation(x, 4.6, z) }))));
  }
  platz() {
    const P = this.d.platz; const g = new THREE.Group(); this.gruppe.add(g);
    const t = TX.pflasterTextur('#d8c7a8'); t.repeat.set(P.r / 2, P.r / 2);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(P.r, 48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(P.x, 0.07, P.z); disc.receiveShadow = true; g.add(disc);
    // Brunnen in der Mitte (Basel hat viele Brunnen)
    const stein = mat('#c2b8a3');
    const becken = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.8, 24), stein); becken.position.set(P.x, 0.4, P.z); becken.castShadow = becken.receiveShadow = true; g.add(becken);
    const wasser = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.1, 24), new THREE.MeshStandardMaterial({ color: '#4aa3df', roughness: 0.1, metalness: 0.2 })); wasser.position.set(P.x, 0.75, P.z); g.add(wasser);
    const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.6, 12), stein); saeule.position.set(P.x, 1.3, P.z); saeule.castShadow = true; g.add(saeule);
    const stern = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), mat('#f5c542', { m: 0.8, r: 0.25, e: '#b38700', ei: 0.3 })); stern.position.set(P.x, 3.1, P.z); g.add(stern); this.platzStern = stern;
    this.rechteck(P.x, P.z, 7, 7, 0, KLEIN);
    this.homeGruppe = new THREE.Group(); this.gruppe.add(this.homeGruppe); this.homes = [];
    // Schild mit dem Platznamen
    const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: TX.schildTextur(P.name, '⭐', '#1b2a41'), transparent: true }));
    s.position.set(P.x, 4.6, P.z); this.platzSchild = s; g.add(s);
  }
  // Eigene Häuser (je nach Spieler und Ausbaustufe)
  setzeHaus(slot, stufe, name, farbe) {
    const P = this.d.platz, h0 = P.homes[slot]; if (!h0) return null;
    // Häuser stehen im Kreis um den Brunnen und schauen zur Platzmitte
    const ang = Math.atan2(h0.z - P.z, h0.x - P.x), rad = P.r - 10; const h = { x: P.x + Math.cos(ang) * rad, z: P.z + Math.sin(ang) * rad, rot: Math.atan2(P.x - h0.x, P.z - h0.z) };
    const alt = this.homes[slot]; if (alt) { this.homeGruppe.remove(alt.obj); this.rechteck(h.x, h.z, alt.fw, alt.fd, h.rot, FREI); }
    const obj = eigenesHaus(stufe, farbe); const sk = [1, 0.85, 0.7][stufe]; obj.scale.setScalar(sk); obj.position.set(h.x, 0, h.z); obj.rotation.y = h.rot; this.homeGruppe.add(obj);
    obj.userData.tuer.multiplyScalar(sk);
    const fw = [8, 14, 22][stufe] * sk, fd = [7, 10, 14][stufe] * sk;
    // Häuser schauen zur Platzmitte; Grundfläche blockieren
    this.rechteck(h.x, h.z, fw, fd, h.rot, HAUS);
    const tl = obj.userData.tuer.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), h.rot).add(obj.position);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.1), new THREE.MeshBasicMaterial({ map: TX.schildTextur(name, '🏠', farbe), transparent: true, side: THREE.DoubleSide }));
    schild.position.set(tl.x, [4.2, 7, 8.6][stufe], tl.z); schild.rotation.y = h.rot; obj.parent.add(schild);
    obj.userData.schild = schild;
    if (alt && alt.schild) this.homeGruppe.remove(alt.schild);
    this.homes[slot] = { obj, fw, fd, tuer: tl, schild, stufe };
    return this.homes[slot];
  }
  tagNacht(nacht) { for (const m of this.fensterMats) m.emissiveIntensity = nacht * 0.9; if (this.lampenMat) this.lampenMat.emissiveIntensity = nacht * 2; }
  update(dt, t) { if (this.wasserTex) { this.wasserTex.offset.x = t * 0.01; this.wasserTex.offset.y = t * 0.004; } if (this.platzStern) this.platzStern.rotation.y = t; }
}

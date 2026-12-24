// Fehler 24.12.2026: Kamera im Haus. Nahe Kamera hinter der Figur, Kamera rückt vor Wänden vor (statt durch die Wand),
// folgt der Laufrichtung, damit die eigene Figur immer sichtbar bleibt.
import * as THREE from '../vendor/three.module.min.js';

const NAH = 3.4, MIN = 0.9, MAX = 6;
const lerp = (a, b, t) => a + (b - a) * t;
const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const _box = new THREE.Box3(), _ray = new THREE.Ray(), _p = new THREE.Vector3();

export function kamera8Einbauen(Spiel) {
  const P = Spiel.prototype;
  // Wand-ähnliche Teile (hoch, breit, unten beginnend) einmal sammeln – als Kisten in Weltkoordinaten
  P.kamWaende = function () {
    const i = this.innen; if (!i) return []; const n = i.scene.children.length;
    if (i._kw && i._kwN === n) return i._kw;
    const liste = [], fig = this.fig.group;
    i.scene.updateMatrixWorld(true);
    i.scene.traverse(o => {
      if (!o.isMesh || !o.visible || o.isSprite) return; for (let q = o; q; q = q.parent) if (q === fig || q.userData?.figur) return;
      _box.setFromObject(o); const sx = _box.max.x - _box.min.x, sy = _box.max.y - _box.min.y, sz = _box.max.z - _box.min.z;
      if (sy < 1.6 || Math.max(sx, sz) < 1.0 || _box.min.y > 1.0) return;
      if (sx > i.W * 0.9 && sz > i.D * 0.9) return;            // Raumhülle selbst
      // Begehbares (z. B. Portal-Ring, Bogen) ist keine Wand: Mitte und Ecken der Grundfläche frei → überspringen
      const cx = (_box.min.x + _box.max.x) / 2, cz = (_box.min.z + _box.max.z) / 2;
      if (i.frei(cx, cz) && i.frei(_box.min.x + 0.1, cz) && i.frei(_box.max.x - 0.1, cz) && i.frei(cx, _box.min.z + 0.1) && i.frei(cx, _box.max.z - 0.1)) return;
      liste.push(_box.clone());
    });
    i._kw = liste; i._kwN = n; return liste;
  };
  // Wie weit kann die Kamera vom Ziel in Richtung dir (normiert) zurück, ohne in eine Wand zu geraten?
  P.kamFrei = function (ziel, dir, dist) {
    const i = this.innen, W = i.W / 2 - 0.3, D = i.D / 2 - 0.3; let frei = dist;
    for (let t = 0.1; t <= dist; t += 0.1) { const x = ziel.x + dir.x * t, z = ziel.z + dir.z * t; if (x < -W || x > W || z < -D || z > D) { frei = t - 0.1; break; } }
    _ray.origin.copy(ziel); _ray.direction.copy(dir);
    for (const b of this.kamWaende()) { if (b.containsPoint(ziel)) continue; if (_ray.intersectBox(b, _p)) { const d = _p.distanceTo(ziel); if (d < frei) frei = d; } }
    return frei - 0.25;
  };
  const alt = P.kameraUpdate;
  P.kameraUpdate = function (dt) {
    if (this.wo !== 'innen' || !this.innen) return alt.call(this, dt);
    const e = this.eingabe, k = this.kam;
    k.yaw -= e.kamDx * 0.006; k.pitch = THREE.MathUtils.clamp(k.pitch + e.kamDy * 0.004, 0.12, 1.0); k.dist = THREE.MathUtils.clamp(k.dist + e.zoom * 0.5, 2.2, MAX);
    // beim Vorwärtslaufen dreht die Kamera hinter die Figur (wie draussen)
    if (Math.abs(e.y) > 0.3 && Math.abs(e.x) < 0.5) k.yaw += winkelDiff(k.yaw, this.p.rot) * Math.min(1, (dt >= 1 ? 1 : dt) * 2);
    const ziel = new THREE.Vector3(this.p.x, 1.5 + this.p.y * 0.5, this.p.z);
    // Ist hinter der Figur zu wenig Platz (Wand), steigt die Kamera und schaut von schräg oben – statt durch die Wand
    const DECKE = 4.4, maxD = p => Math.min(k.dist, (DECKE - ziel.y) / Math.max(0.05, Math.sin(p)));
    let best = null;
    for (const pt of [k.pitch, 0.6, 0.85, 1.1, 1.3, 1.45]) { if (pt < k.pitch) continue; const cp = Math.cos(pt), sp = Math.sin(pt);
      const d = new THREE.Vector3(-Math.sin(k.yaw) * cp, sp, -Math.cos(k.yaw) * cp).normalize(), w = Math.min(maxD(pt), this.kamFrei(ziel, d, maxD(pt)));
      if (!best || w > best.w + 0.01) best = { d, w }; if (w >= Math.min(k.dist, 2.4)) { best = { d, w }; break; } }
    // Steht die Figur direkt vor einer Wand (fast kein Platz), dreht die Kamera seitlich weg, statt in die Wand zu rücken
    if (best.w < 0.9) for (const dy of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const y2 = k.yaw + dy, pt = Math.max(k.pitch, 0.6), cp = Math.cos(pt), sp = Math.sin(pt);
      const d = new THREE.Vector3(-Math.sin(y2) * cp, sp, -Math.cos(y2) * cp).normalize(), w = Math.min(maxD(pt), this.kamFrei(ziel, d, maxD(pt)));
      if (w > best.w + 0.3) { best = { d, w }; if (dt < 1) k.yaw += winkelDiff(k.yaw, y2) * Math.min(1, dt * 3); if (w >= 1.5) break; } }
    const dir = best.d, dist = Math.max(0.15, best.w);
    let cx = ziel.x + dir.x * dist, cy = ziel.y + dir.y * dist, cz = ziel.z + dir.z * dist; cy = Math.min(cy, 4.4);
    const kp = this.kamera.position, vorher = Math.hypot(kp.x - ziel.x, kp.z - ziel.z), jetzt = Math.hypot(cx - ziel.x, cz - ziel.z);
    // näher heran sofort (nie durch die Wand blenden), weiter weg weich
    const glatt = dt >= 1 || jetzt < vorher - 0.05 ? 1 : Math.min(1, dt * 8);
    kp.set(lerp(kp.x, cx, glatt), lerp(kp.y, cy, glatt), lerp(kp.z, cz, glatt)); this.kamera.lookAt(ziel);
    this.kamInnenDist = dist;
  };
  // Beim Betreten: nahe Kamera hinter der Figur
  const altBet = P.betreten;
  P.betreten = function (...a) { const r = altBet.apply(this, a); if (this.wo === 'innen') { this.kam.dist = NAH; this.kam.pitch = 0.3; this.kam.yaw = this.p.rot; this.kameraUpdate(1); } return r; };
}

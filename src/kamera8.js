// Fehler 24.12.2026: Kamera im Haus. Nahe Kamera hinter der Figur, Kamera rückt vor Wänden vor (statt durch die Wand),
// folgt der Laufrichtung, damit die eigene Figur immer sichtbar bleibt.
import * as THREE from '../vendor/three.module.min.js';

const NAH = 2.3, MIN = 0.9, MAX = 3.2;  // Bauauftrag 11: im Haus nah hinter der Figur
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
      if (!o.isMesh || !o.visible || o.isSprite || o.userData?.kamOffen) return; for (let q = o; q; q = q.parent) if (q === fig || q.userData?.figur) return;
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
  // Bauauftrag 11: echte Strahlprüfung gegen alle hohen Teile (auch zusammengefügte Wände), Kamera nah (2.3 m), nicht mehr von oben
  const _rc = new THREE.Raycaster();
  P.kamHindernisse = function () {
    const i = this.innen; if (!i) return []; const n = i.scene.children.length; if (i._kh && i._khN === n) return i._kh;
    const liste = [], fig = this.fig.group; i.scene.updateMatrixWorld(true);
    i.scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh) || !o.visible || o.isSprite) return; for (let q = o; q; q = q.parent) if (q === fig || q.userData?.figur) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.transparent && m.opacity < 0.5) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (_box.max.y - _box.min.y < 1.0 || _box.max.y < 1.2) return; liste.push(o); });
    i._kh = liste; i._khN = n; return liste;
  };
  P.kamStrahl = function (ziel, dir, dist) {
    let frei = Math.min(dist, this.kamFrei(ziel, dir, dist) + 0.25);
    _rc.set(ziel, dir); _rc.near = 0.05; _rc.far = frei; const hit = _rc.intersectObjects(this.kamHindernisse(), false)[0]; if (hit) frei = Math.min(frei, hit.distance);
    return frei - 0.3;
  };
  const alt = P.kameraUpdate;
  P.kameraUpdate = function (dt) {
    if (this.wo !== 'innen' || !this.innen) { if (this.kamera.near !== 0.3) { this.kamera.near = 0.3; this.kamera.updateProjectionMatrix(); } return alt.call(this, dt); }
    if (this.kamera.near !== 0.05) { this.kamera.near = 0.05; this.kamera.updateProjectionMatrix(); }
    const e = this.eingabe, k = this.kam;
    k.yaw -= e.kamDx * 0.006; k.pitch = THREE.MathUtils.clamp(k.pitch + e.kamDy * 0.004, 0.12, 0.7); k.dist = THREE.MathUtils.clamp(k.dist + e.zoom * 0.3, 1.4, MAX);
    // beim Laufen dreht die Kamera hinter die Figur
    if (Math.abs(e.y) > 0.3 && Math.abs(e.x) < 0.5) k.yaw += winkelDiff(k.yaw, this.p.rot) * Math.min(1, (dt >= 1 ? 1 : dt) * 2.5);
    const ziel = new THREE.Vector3(this.p.x, 1.45 + this.p.y * 0.5, this.p.z);
    const DECKE = 4.3, richt = (yaw, pt) => new THREE.Vector3(-Math.sin(yaw) * Math.cos(pt), Math.sin(pt), -Math.cos(yaw) * Math.cos(pt)).normalize();
    const lang = (pt) => Math.min(k.dist, (DECKE - ziel.y) / Math.max(0.05, Math.sin(pt)));
    let best = { d: richt(k.yaw, k.pitch), w: this.kamStrahl(ziel, richt(k.yaw, k.pitch), lang(k.pitch)) };
    // zu wenig Platz direkt hinter der Figur → etwas seitlich (über die Schulter), nie durch die Wand
    if (best.w < 1.2) for (const dy of [0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) { const y2 = k.yaw + dy, d = richt(y2, k.pitch), w = this.kamStrahl(ziel, d, lang(k.pitch));
      if (w > best.w + 0.3) { best = { d, w }; if (dt < 1) k.yaw += winkelDiff(k.yaw, y2) * Math.min(1, dt * 3); if (w >= 1.6) break; } }
    const dist = Math.max(0.25, best.w);
    const cx = ziel.x + best.d.x * dist, cy = Math.min(ziel.y + best.d.y * dist, DECKE), cz = ziel.z + best.d.z * dist;
    const kp = this.kamera.position, vorher = kp.distanceTo(ziel), jetzt = Math.hypot(cx - ziel.x, cy - ziel.y, cz - ziel.z);
    const glatt = dt >= 1 || jetzt < vorher - 0.05 ? 1 : Math.min(1, dt * 8);  // näher heran sofort, weiter weg weich
    kp.set(lerp(kp.x, cx, glatt), lerp(kp.y, cy, glatt), lerp(kp.z, cz, glatt)); this.kamera.lookAt(ziel.x, ziel.y - 0.15, ziel.z);
    this.kamInnenDist = dist;
  };
  // Beim Betreten: nahe Kamera hinter der Figur
  const altBet = P.betreten;
  P.betreten = function (...a) { const r = altBet.apply(this, a); if (this.wo === 'innen') { this.kam.dist = NAH; this.kam.pitch = 0.25; this.kam.yaw = this.p.rot; this.kameraUpdate(1); } return r; };
}

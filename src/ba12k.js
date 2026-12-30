// Version 12.1 (27./28.12.2026) – NUR Kamera drinnen (Abnahme Amjad). Ursache der alten Fehler: Bei wenig Platz (Wand, Ecke) rückte
// die Kamera bis 25 cm an die Figur heran – also in die Figur hinein – statt auszuweichen; Möbel/Leute/Wände dazwischen wurden nie ausgeblendet.
// Jetzt: Kamera 1,7–2,8 m hinter/über der Figur, bei Platzmangel seitlich über die Schulter oder höher; nie in/hinter einer Wand;
// alles zwischen Kamera und Figur wird durchsichtig. Gilt in jedem Haus, Laden, Polizei, Gefängnis, Palast und in der Diamanten-Höhle.
import * as THREE from '../vendor/three.module.min.js';

export function ba12kEinbauen(Spiel) {
  const P = Spiel.prototype;
  // URSACHE (gefunden 28.12.): Hausräume liegen in der 3D-Szene VERSCHOBEN (z. B. 9 m / 4 m). Die Kamera wurde in Raum-Koordinaten gerechnet,
  // aber ohne diese Verschiebung gesetzt → in Häusern stand sie meterweit daneben (hinter/in Wänden). Jetzt wird immer umgerechnet.
  const _M = new THREE.Matrix4(), _Mi = new THREE.Matrix4();
  const raumMatrix = (g) => { const S = g.innen.scene; S.updateMatrixWorld(); _M.copy(S.matrixWorld); _Mi.copy(_M).invert(); return _M; };
  const zuWelt = (v) => v.applyMatrix4(_M), zuRaum = (v) => v.applyMatrix4(_Mi);
  // Wand-Prüfung: Raumgrenzen in Raum-Koordinaten, Wand-Kisten (Welt) mit umgerechnetem Strahl
  const _ray2 = new THREE.Ray(), _hit = new THREE.Vector3();
  P.kamFrei = function (ziel, dir, dist) {
    const i = this.innen, W = i.W / 2 - 0.3, D = i.D / 2 - 0.3; let frei = dist; raumMatrix(this);
    for (let t = 0.1; t <= dist; t += 0.1) { const x = ziel.x + dir.x * t, z = ziel.z + dir.z * t; if (x < -W || x > W || z < -D || z > D) { frei = t - 0.1; break; } }
    const zw = zuWelt(ziel.clone()); _ray2.origin.copy(zw); _ray2.direction.copy(dir).transformDirection(_M);
    for (const b of this.kamWaende()) { if (b.containsPoint(zw)) continue; if (_ray2.intersectBox(b, _hit)) { const d = _hit.distanceTo(zw); if (d < frei) frei = d; } }
    return frei - 0.25;
  };
  // ================= 1) Kamera drinnen: Hindernisse zwischen Kamera und Figur durchsichtig =================
  const _rc = new THREE.Raycaster(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _box = new THREE.Box3();
  const GLAS = 0.16;
  function durchsichtig(o, an) {
    if (an) { if (!o.userData.ba12Mat) { o.userData.ba12Mat = o.material; const mk = m => { const c = m.clone(); c.transparent = true; c.opacity = GLAS; c.depthWrite = false; return c; }; o.material = Array.isArray(o.material) ? o.material.map(mk) : mk(o.material); } }
    else if (o.userData.ba12Mat) { o.material = o.userData.ba12Mat; delete o.userData.ba12Mat; }
  }
  P.ba12Verdecker = function () {
    const i = this.innen; if (!i || this.wo !== 'innen') return [];
    const n = i.scene.children.length, jetzt = performance.now(); if (i._b12 && i._b12N === n && jetzt - (i._b12T || 0) < 500) return i._b12; i._b12T = jetzt;   // alle 0,5 s neu (Teile kommen auch in Untergruppen dazu)
    const fig = this.fig.group, liste = []; i.scene.updateMatrixWorld(true);
    i.scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh) || o.isSprite) return; for (let q = o; q; q = q.parent) if (q === fig) return;   // nur die EIGENE Figur ausnehmen (Verkäufer usw. dürfen auch durchsichtig werden)
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (_box.max.y < 0.6) return;                                            // Boden, Teppich
      if (_box.max.x - _box.min.x > i.W * 0.95 && _box.max.z - _box.min.z > i.D * 0.95 && _box.max.y - _box.min.y < 0.6) return; // flache Decke/Boden über alles
      o.userData.ba12Box = _box.clone().expandByScalar(0.06); liste.push(o); });
    i._b12 = liste; i._b12N = n; return liste;
  };
  P.ba12KameraDurchsicht = function () {
    const alt = this.ba12Glas || new Set(), neu = new Set();
    if (this.wo === 'innen' && this.innen) {
      const kp = this.kamera.position, obj = this.ba12Verdecker(); raumMatrix(this);
      // Lückenlos: Punkte alle 12 cm entlang der Sichtlinien zu Kopf … Füssen; jedes Teil, dessen Umriss einen Punkt enthält, wird durchsichtig
      const pts = []; for (let h = 0.3; h <= 1.95; h += 0.1) { zuWelt(_a.set(this.p.x, (this.p.y || 0) + h, this.p.z)); const d = _a.distanceTo(kp); const n = Math.max(2, Math.ceil(d / 0.08));
        for (let k = 1; k < n; k++) pts.push(_b.copy(kp).lerp(_a, k / n).clone()); }
      const zone = new THREE.Box3().setFromPoints([kp, zuWelt(_a.set(this.p.x, (this.p.y || 0) + 2, this.p.z)), zuWelt(_b.set(this.p.x, this.p.y || 0, this.p.z))]).expandByScalar(0.4);
      for (const o of obj) { // Umriss jedes Bild frisch (Figuren laufen herum; InstancedMesh: alle Kopien)
        o.updateWorldMatrix(true, false); let lb; if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); lb = o.boundingBox; } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); lb = o.geometry.boundingBox; }
        const bx = o.userData.ba12Box = (o.userData.ba12Box || new THREE.Box3()).copy(lb).applyMatrix4(o.matrixWorld).expandByScalar(0.06);
        if (!bx.intersectsBox(zone)) continue; for (const q of pts) if (bx.containsPoint(q)) { neu.add(o); break; } }
      // Kamera steckt IN einem Teil (z. B. Fels, Wand)? → auch durchsichtig
      for (const o of obj) { _box.copy(o.userData.ba12Box).expandByScalar(-0.06); if (_box.containsPoint(kp) && !_box.containsPoint(zuWelt(_a.set(this.p.x, 1, this.p.z))) && !(_box.max.x - _box.min.x > this.innen.W * 0.9 && _box.max.z - _box.min.z > this.innen.D * 0.9)) neu.add(o); }
    }
    for (const o of alt) if (!neu.has(o)) durchsichtig(o, false);
    for (const o of neu) durchsichtig(o, true);
    this.ba12Glas = neu; return neu.size;
  };
  // Kamera drinnen NEU (12.1): Ursache der alten Fehler – bei wenig Platz rückte die Kamera bis 25 cm an die Figur heran (in die Figur hinein)
  // statt nach oben auszuweichen. Jetzt: Abstand 1,7–2,6 m, bei Platzmangel höher und steiler von oben; nie hinter oder in einer Wand;
  // Möbel, Leute und Wände zwischen Kamera und Figur werden durchsichtig (siehe oben).
  const altKU = P.kameraUpdate;
  const DECKE = 4.2, MIN = 2.2, ZIELY = 0.95; let SOLL = 3.7;   // 12.2 (Ryan): weiter weg wie draussen, normaler Blick schräg von hinten-oben
  const _rv = (yaw, pt) => new THREE.Vector3(-Math.sin(yaw) * Math.cos(pt), Math.sin(pt), -Math.cos(yaw) * Math.cos(pt));
  const wDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  // wie weit kann die Kamera waagrecht zurück (nur Raumwände und wandartige Teile zählen)
  P.ba12KamPlatz = function (ziel, yaw) { const d = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)); const z0 = ziel.clone(); z0.y = 1.6; return Math.max(0, this.kamFrei(z0, d, SOLL + 0.5)); };
  P.kameraUpdate = function (dt) {
    if (this.wo !== 'innen' || !this.innen || !this.kamFrei) { const r = altKU.call(this, dt); try { this.ba12KameraDurchsicht(); } catch {} return r; }
    if (this.kamera.near !== 0.05) { this.kamera.near = 0.05; this.kamera.updateProjectionMatrix(); }
    const hoch = this.kamera.aspect < 1; SOLL = hoch ? 3.9 : 3.7;   // Hochformat (iPhone): etwas weiter und höher, damit der Kopf nicht unter den Knöpfen verschwindet
    const e = this.eingabe || {}, k = this.kam; k.yaw -= (e.kamDx || 0) * 0.006; k.pitch = THREE.MathUtils.clamp((k.pitch ?? 0.5) + (e.kamDy || 0) * 0.004, 0.47, 0.66);   // ca. 20–35° – nicht zu flach, nicht zu steil
    if (Math.abs(e.y || 0) > 0.3 && Math.abs(e.x || 0) < 0.5) k.yaw += wDiff(k.yaw, this.p.rot) * Math.min(1, (dt >= 1 ? 1 : dt) * 2.5);   // beim Laufen hinter die Figur
    const ziel = new THREE.Vector3(this.p.x, (this.p.y || 0) + ZIELY, this.p.z);
    // beste Richtung: gewünschte, sonst leicht seitlich (über die Schulter)
    let best = null;
    for (const dy of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, Math.PI]) { const yaw = k.yaw + dy, platz = this.ba12KamPlatz(ziel, yaw);
      // waagrecht nötig bei Soll-Abstand und gewünschter Neigung
      let pt = k.pitch, dist = SOLL; let waag = dist * Math.cos(pt);
      if (platz < waag) { // zu wenig Platz → zuerst etwas näher (Blickwinkel bleibt normal), erst dann leicht steiler (höchstens ca. 50°)
        let ok = false; for (dist = SOLL; dist >= MIN - 1e-6; dist -= 0.1) { if (dist * Math.cos(pt) <= platz) { ok = true; break; } }
        if (!ok) { dist = MIN; for (pt = k.pitch; pt <= 0.88; pt += 0.04) { if (dist * Math.cos(pt) <= platz && ziel.y + dist * Math.sin(pt) < DECKE - 0.25) { ok = true; break; } } if (!ok) pt = 0.88; }
        waag = dist * Math.cos(pt); }
      // auch schräg nach oben frei (hohe Felsen, Schränke)? – echte 3D-Prüfung
      const frei3d = this.kamFrei(ziel, _rv(yaw, pt).normalize(), dist + 0.3) + 0.25;
      const passt = waag <= platz + 0.05 && frei3d >= dist; const wert = (passt ? 100 : 0) - Math.abs(dy) * 4 - Math.max(0, pt - k.pitch) * 30 - (pt > 0.85 ? 60 : 0) + dist * 4;   // lieber seitlich über die Schulter als steil von oben
      if (!best || wert > best.wert) best = { yaw, pt, dist, wert, passt, platz };
      if (passt && dy === 0 && pt - k.pitch < 0.15) break; }
    // Notfall (alles zu eng): gerade von oben über die Figur
    if (!best.passt) { let nb = null; for (const yaw of [k.yaw, k.yaw + 1.57, k.yaw - 1.57, k.yaw + Math.PI]) for (const pt of [0.8, 0.95, 1.1, 1.3]) { const f = this.kamFrei(ziel, _rv(yaw, pt).normalize(), MIN + 0.3) + 0.25; if (!nb || f > nb.f) nb = { yaw, pt, f }; } best.yaw = nb.yaw; best.pt = nb.pt; best.dist = MIN; }
    if (dt < 1) k.yaw += wDiff(k.yaw, best.yaw) * Math.min(1, dt * 3); else k.yaw = best.yaw;
    const r = _rv(best.yaw, best.pt), c = ziel.clone().addScaledVector(r, best.dist); c.y = Math.min(c.y, DECKE - 0.25);
    const W = this.innen.W / 2 - 0.25, D = this.innen.D / 2 - 0.25; c.x = THREE.MathUtils.clamp(c.x, -W, W); c.z = THREE.MathUtils.clamp(c.z, -D, D);
    raumMatrix(this); const cw = zuWelt(c.clone()), zw = zuWelt(ziel.clone());
    const kp = this.kamera.position, glatt = dt >= 1 ? 1 : Math.min(1, dt * 7); kp.lerp(cw, glatt);
    if (kp.distanceTo(zw) < MIN - 0.05) kp.copy(cw);   // nie zu nah an/in der Figur
    this.kamera.lookAt(zw); this.kamInnenDist = kp.distanceTo(zw); this.ba12KamInfo = best;
    try { this.ba12KameraDurchsicht(); } catch {}
  };

  const altRaus = P.raus; P.raus = function (...a) { for (const o of this.ba12Glas || []) durchsichtig(o, false); this.ba12Glas = new Set(); return altRaus.apply(this, a); };
  const altBet = P.betreten; P.betreten = function (...a) { for (const o of this.ba12Glas || []) durchsichtig(o, false); this.ba12Glas = new Set(); return altBet.apply(this, a); };
}

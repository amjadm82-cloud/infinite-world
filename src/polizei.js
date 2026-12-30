// Verkehrsregeln: Ampeln an grossen Kreuzungen, Tempolimit, freundliche Polizei mit Busse (Spielgeld).
// Keine Gewalt: Die Polizei fährt mit Blaulicht hinterher, hält an und erklärt die Regel.
import * as THREE from '../vendor/three.module.min.js';
import { auto as autoModell, figur, mat } from './models.js';

const ZYKLUS = 16, GRUEN = 7, GELB = 2; // Sekunden; danach rot
export class Ampeln {
  constructor(daten, adj, strassen, stadt, scene) {
    const nodes = daten.graph.nodes, haupt = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified']);
    const kand = [];
    for (let i = 0; i < nodes.length; i++) { if (adj[i].length < 3) continue; const s = strassen.bei(nodes[i][0], nodes[i][1]); if (s && s.d < 2 && haupt.has(s.typ)) kand.push([s.typ === 'secondary' || s.typ === 'primary' ? 0 : s.typ === 'tertiary' ? 1 : 2, i]); }
    kand.sort((a, b) => a[0] - b[0]);
    this.liste = [];
    for (const [, i] of kand) { const [x, z] = nodes[i]; if (this.liste.some(a => Math.hypot(a.x - x, a.z - z) < 110)) continue; this.liste.push({ x, z, versatz: (this.liste.length * 5.3) % ZYKLUS, drin: false }); if (this.liste.length >= 18) break; }
    const kasten = mat('#20252b', { r: 0.5 }), stange = mat('#5d666f', { m: 0.6, r: 0.4 });
    for (const a of this.liste) {
      // Mast neben der Kreuzung (nur Bild, sperrt nichts)
      let px = a.x + 4, pz = a.z; for (let w = 0; w < 6.28; w += 0.5) { const x = a.x + Math.cos(w) * 5.5, z = a.z + Math.sin(w) * 5.5; if (!stadt.frei(x, z) || !stadt.frei(x + 1.5, z) || !stadt.frei(x - 1.5, z)) continue; px = x; pz = z; break; }
      const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = Math.atan2(a.x - px, a.z - pz); scene.add(g);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 10), stange); m.position.y = 1.6; g.add(m);
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.3), kasten); k.position.set(0, 3.2, 0); g.add(k);
      a.lampen = ['#e74c3c', '#f1c40f', '#2ecc71'].map((c, n) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshStandardMaterial({ color: '#222', emissive: c, emissiveIntensity: 0 })); l.position.set(0, 3.55 - n * 0.36, 0.16); g.add(l); return l; });
      // Kasten auch nach hinten sichtbar
      for (const [n, c] of ['#e74c3c', '#f1c40f', '#2ecc71'].entries()) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), a.lampen[n].material); l.position.set(0, 3.55 - n * 0.36, -0.16); g.add(l); }
      a.g = g;
    }
  }
  zustand(a, zeit) { const t = (zeit + a.versatz) % ZYKLUS; return t < GRUEN ? 'gruen' : t < GRUEN + GELB ? 'gelb' : 'rot'; }
  update(zeit) { for (const a of this.liste) { const z = this.zustand(a, zeit); a.lampen[0].material.emissiveIntensity = z === 'rot' ? 2.2 : 0; a.lampen[1].material.emissiveIntensity = z === 'gelb' ? 2.2 : 0; a.lampen[2].material.emissiveIntensity = z === 'gruen' ? 2.2 : 0; } }
  // Beim Hineinfahren in eine Kreuzung bei Rot (mit Tempo) → true
  rotGefahren(x, z, v, zeit) {
    let r = false;
    for (const a of this.liste) { const d = Math.hypot(a.x - x, a.z - z); const drin = d < 6; if (drin && !a.drin && Math.abs(v) > 3 && this.zustand(a, zeit) === 'rot') r = true; a.drin = drin; }
    return r;
  }
}

export class Polizei {
  constructor(scene) {
    this.scene = scene; this.zustand = 'aus';
    this.wagen = autoModell('limousine', '#f4f6f8');
    const b = this.wagen.userData.body;
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 4.4), mat('#1f5bd8')); st.position.set(s * 0.94, 0.8, 0); b.add(st); }
    const dach = 1.78; this.blau = new THREE.MeshStandardMaterial({ color: '#1f5bd8', emissive: '#2f7bff', emissiveIntensity: 2 }); this.rotM = new THREE.MeshStandardMaterial({ color: '#c0392b', emissive: '#ff3b3b', emissiveIntensity: 0.2 });
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.28), this.blau); l1.position.set(-0.3, dach, -0.2); b.add(l1);
    const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.28), this.rotM); l2.position.set(0.3, dach, -0.2); b.add(l2);
    this.wagen.visible = false; scene.add(this.wagen);
    this.mann = figur({ shirt: '#1f3a68', hose: '#18202c', haare: '#2b1d14', tee: '#dfe6ee' }); this.mann.setKleider({ hut: 'kappe', hutFarbe: '#1f3a68' });
    this.mann.group.visible = false; scene.add(this.mann.group);
    this.spur = [];
  }
  // Spur des Spielers mitschreiben (die Polizei fährt genau dort, wo der Spieler war – sie bleibt nie hängen)
  merke(x, z) { const l = this.spur.at(-1); if (!l || Math.hypot(l[0] - x, l[1] - z) > 1.5) { this.spur.push([x, z]); if (this.spur.length > 500) { this.spur.shift(); if (this.i > 0) this.i--; } } }
  vergiss() { this.spur = []; }
  aktiv() { return this.zustand === 'jagd' || this.zustand === 'laeuft'; }
  start(grund) {
    if (this.zustand !== 'aus' || this.spur.length < 4) return false;
    this.grund = grund; this.zustand = 'jagd'; this.i = Math.max(0, this.spur.length - 30); const [x, z] = this.spur[this.i];
    this.x = x; this.z = z; this.rot = 0; this.wagen.visible = true; this.wagen.position.set(x, 0, z); this.zeitWeg = 0; return true;
  }
  // Rückgabe: 'gefangen' wenn die Polizei den Spieler erreicht hat
  update(dt, zeit, ich, imAuto, tempo) {
    if (this.zustand === 'aus') return null;
    const blink = Math.sin(zeit * 14) > 0; this.blau.emissiveIntensity = blink ? 2.5 : 0.1; this.rotM.emissiveIntensity = blink ? 0.1 : 2.5;
    if (this.zustand === 'weg') { this.zeitWeg += dt; this.x += Math.sin(this.rot) * 10 * dt; this.z += Math.cos(this.rot) * 10 * dt; this.wagen.position.set(this.x, 0, this.z); this.mann.group.visible = false; if (this.zeitWeg > 4) { this.zustand = 'aus'; this.wagen.visible = false; } return null; }
    if (this.zustand === 'halt') return null;
    if (this.zustand === 'jagd') {
      const v = Math.min(56, Math.max(15, Math.abs(tempo) + 6)); let rest = v * dt;
      while (rest > 0 && this.i < this.spur.length - 1) { const [nx, nz] = this.spur[this.i + 1]; const d = Math.hypot(nx - this.x, nz - this.z);
        if (d <= rest) { rest -= d; this.x = nx; this.z = nz; this.i++; } else { this.x += (nx - this.x) / d * rest; this.z += (nz - this.z) / d * rest; rest = 0; }
        this.rot = Math.atan2(nx - this.x, nz - this.z) || this.rot; }
      this.wagen.position.set(this.x, 0, this.z); this.wagen.rotation.y = this.rot;
      const abstand = Math.hypot(ich.x - this.x, ich.z - this.z);
      if (imAuto && abstand < 7.5) return this.halt();
      if (!imAuto && abstand < 30) { this.zustand = 'laeuft'; this.mx = this.x + Math.cos(this.rot) * 1.5; this.mz = this.z - Math.sin(this.rot) * 1.5; this.mann.group.visible = true; }
    }
    if (this.zustand === 'laeuft') {
      if (imAuto) { this.mann.group.visible = false; this.zustand = 'jagd'; return null; }
      const dx = ich.x - this.mx, dz = ich.z - this.mz, d = Math.hypot(dx, dz); const v = 7.4;
      if (d > 0.01) { this.mx += dx / d * Math.min(d, v * dt); this.mz += dz / d * Math.min(d, v * dt); }
      this.mann.group.position.set(this.mx, 0, this.mz); this.mann.group.rotation.y = Math.atan2(dx, dz); this.mann.update(dt, v, false);
      if (d < 1.8) return this.halt();
    }
    return null;
  }
  halt() { this.zustand = 'halt'; return 'gefangen'; }
  fertig() { if (this.zustand === 'aus') return; this.zustand = 'weg'; this.zeitWeg = 0; }
  aufgeben() { if (this.zustand === 'aus') return; this.zustand = 'aus'; this.wagen.visible = false; this.mann.group.visible = false; }
}

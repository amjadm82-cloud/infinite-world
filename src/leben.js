// Bauauftrag 6 B7: Leben in der Stadt – Vogelschwärme am Himmel und Katzen auf den Gehsteigen, immer in der Nähe des Kindes
// (wenige Objekte, die mitwandern: kostet fast nichts auf dem Tablet).
import * as THREE from '../vendor/three.module.min.js';
import { tier } from './models.js';

function vogel(farbe) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8, side: THREE.DoubleSide });
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m); k.scale.set(1, 0.8, 2); g.add(k);
  const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), m); kopf.position.set(0, 0.06, 0.3); g.add(kopf);
  const schnabel = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 5), new THREE.MeshStandardMaterial({ color: '#f2a33a' })); schnabel.rotation.x = Math.PI / 2; schnabel.position.set(0, 0.05, 0.42); g.add(schnabel);
  const fl = []; for (const s of [-1, 1]) { const w = new THREE.Group(); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), m); p.rotation.x = -Math.PI / 2; p.position.x = s * 0.25; w.add(p); g.add(w); fl.push([w, s]); }
  g.userData.fluegel = fl; return g;
}
export class Leben {
  constructor(spiel) {
    this.g = spiel; this.t = 0; this.schwaerme = []; this.katzen = [];
    for (let s = 0; s < 2; s++) { const grp = new THREE.Group(), voegel = []; const farbe = s ? '#3b3f46' : '#f4f4f4';
      for (let i = 0; i < 7; i++) { const v = vogel(i % 3 ? farbe : '#8a6a4a'); v.userData.off = new THREE.Vector3((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4, (i % 3) * 0.4, -Math.ceil(i / 2) * 1.2); v.userData.ph = Math.random() * 6; grp.add(v); voegel.push(v); }
      spiel.welt.add(grp); this.schwaerme.push({ grp, voegel, r: 35 + s * 20, h: 14 + s * 6, w: Math.random() * 6, v: (s ? -1 : 1) * 0.12, mitte: null }); }
    const farben = ['#f0a35e', '#3a3a3a', '#f4f1ea', '#9a8f84', '#c97b3a'];
    for (let i = 0; i < 5; i++) { const o = tier('katze', farben[i]); o.scale.setScalar(0.8); spiel.welt.add(o); this.katzen.push({ o, x: 0, z: 0, ziel: null, t: Math.random() * 5, gesetzt: false }); }
  }
  platz(nah, weit) { const p = this.g.p; for (let n = 0; n < 60; n++) { const a = Math.random() * 6.28, r = nah + Math.random() * (weit - nah), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (this.g.stadt.frei(x, z)) return { x, z }; } return null; }
  update(dt) {
    this.t += dt; const p = this.g.p;
    for (const s of this.schwaerme) {
      if (!s.mitte || Math.hypot(s.mitte.x - p.x, s.mitte.z - p.z) > 120) s.mitte = { x: p.x + (Math.random() - 0.5) * 60, z: p.z + (Math.random() - 0.5) * 60 };
      s.w += s.v * dt; const x = s.mitte.x + Math.cos(s.w) * s.r, z = s.mitte.z + Math.sin(s.w) * s.r;
      s.grp.position.set(x, s.h + Math.sin(this.t * 0.5) * 2, z); s.grp.rotation.y = Math.atan2(-Math.sin(s.w) * Math.sign(s.v), Math.cos(s.w) * Math.sign(s.v));
      for (const v of s.voegel) { v.position.copy(v.userData.off); for (const [w, sg] of v.userData.fluegel) w.rotation.z = sg * Math.sin(this.t * 9 + v.userData.ph) * 0.7; }
    }
    for (const k of this.katzen) {
      if (!k.gesetzt || Math.hypot(k.x - p.x, k.z - p.z) > 90) { const q = this.platz(12, 45); if (!q) continue; k.x = q.x; k.z = q.z; k.gesetzt = true; k.ziel = null; }
      k.t -= dt; if (k.t < 0) { k.t = 3 + Math.random() * 6; k.ziel = Math.random() < 0.5 ? null : { x: k.x + (Math.random() - 0.5) * 8, z: k.z + (Math.random() - 0.5) * 8 }; if (k.ziel && !this.g.stadt.frei(k.ziel.x, k.ziel.z)) k.ziel = null; }
      // läuft weg, wenn das Kind ganz nah kommt
      const d = Math.hypot(k.x - p.x, k.z - p.z); if (d < 3 && !this.g.imAuto) k.ziel = { x: k.x + (k.x - p.x) / (d || 1) * 5, z: k.z + (k.z - p.z) / (d || 1) * 5 };
      let tempo = 0; if (k.ziel) { const dx = k.ziel.x - k.x, dz = k.ziel.z - k.z, l = Math.hypot(dx, dz); if (l < 0.2) k.ziel = null; else { const v = d < 3 ? 4 : 1.2, nx = k.x + dx / l * v * dt, nz = k.z + dz / l * v * dt; if (this.g.stadt.frei(nx, nz)) { k.x = nx; k.z = nz; tempo = v; k.o.rotation.y = Math.atan2(dx, dz); } else k.ziel = null; } }
      k.o.position.set(k.x, 0, k.z); const b = k.o.userData.beine; if (b) b.forEach((l, i) => l.rotation.x = tempo ? Math.sin(this.t * 10 + i * Math.PI) * 0.5 : 0);
    }
  }
}

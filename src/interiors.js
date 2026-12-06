// Begehbare Innenräume: Läden, Bank und Häuser. Jeder Raum hat eine grüne Ausgangstür.
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';
import { mat, artikel, figur, tier } from './models.js';
import { tn, t, geld } from './i18n.js';

const THEMA = {
  autohaus: { boden: ['#e8ecef', '#c9d1d9'], wand: '#dfe7ef' }, supermarkt: { boden: ['#f2efe9', '#d7d0c4'], wand: '#e9f5ec' },
  bank: { boden: ['#e9e4da', '#cfc4b0'], wand: '#e5efe9' }, kleiderladen: { boden: ['#f6e9f0', '#e0c9d6'], wand: '#fbeff5' },
  spielzeugladen: { boden: ['#fff3d6', '#ecd39a'], wand: '#fff8e8' }, baeckerei: { boden: ['#f1e2cc', '#d4bb93'], wand: '#fbf1e3' },
  moebelhaus: { boden: ['#d9c3a5', '#b59a74'], wand: '#f4ece2' }, tierhandlung: { boden: ['#e6f2dc', '#c3d9ae'], wand: '#f0f8ea' },
  eisdiele: { boden: ['#ffe6f0', '#f5bcd2'], wand: '#fff0f6' }, blumenladen: { boden: ['#eef7ea', '#cfe3c4'], wand: '#f6fbf3' },
  haus: { boden: ['#caa47a', '#a9825a'], wand: '#f7efe2' }
};

export class Innenraum {
  constructor() { this.scene = null; }
  // def: Laden/Haus-Definition; ctx: { stand, spieler, istEigenesHaus, stufe }
  bauen(def, ctx) {
    const scene = new THREE.Scene(); this.scene = scene; this.def = def; this.ctx = ctx;
    scene.background = new THREE.Color('#2a3442');
    const [W, D] = def.raum; this.W = W; this.D = D; this.hindernisse = []; this.punkte = []; this.tiere = []; this.figuren = [];
    const th = THEMA[def.id] || THEMA.haus;
    scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f6e', 1.6));
    const dl = new THREE.DirectionalLight('#fff6e8', 1.6); dl.position.set(W * 0.3, 14, D * 0.4); dl.castShadow = true;
    dl.shadow.mapSize.set(1024, 1024); Object.assign(dl.shadow.camera, { left: -W / 2 - 2, right: W / 2 + 2, top: D / 2 + 2, bottom: -D / 2 - 2, far: 40 }); scene.add(dl);
    // Boden, Wände, Decke-Rand
    const bt = TX.bodenTextur(th.boden[0], th.boden[1]); bt.repeat.set(W / 2, D / 2);
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; scene.add(boden);
    const wm = new THREE.MeshStandardMaterial({ color: th.wand, roughness: 0.9 }), H = 5;
    const wand = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, 0.3), wm); m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
    wand(W, 0, -D / 2, 0); wand(D, -W / 2, 0, Math.PI / 2); wand(D, W / 2, 0, Math.PI / 2);
    const tb = 3; wand((W - tb) / 2, -(W + tb) / 4, D / 2, 0); wand((W - tb) / 2, (W + tb) / 4, D / 2, 0);
    const ueber = new THREE.Mesh(new THREE.BoxGeometry(tb, H - 3, 0.3), wm); ueber.position.set(0, 3 + (H - 3) / 2, D / 2); scene.add(ueber);
    // grüne Ausgangstür
    const gruen = mat('#2ecc71', { e: '#1e9e55', ei: 0.6 });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.5), gruen); p.position.set(s * tb / 2, 1.5, D / 2); scene.add(p); }
    const ob = new THREE.Mesh(new THREE.BoxGeometry(tb + 0.3, 0.3, 0.5), gruen); ob.position.set(0, 3.0, D / 2); scene.add(ob);
    const matte = new THREE.Mesh(new THREE.PlaneGeometry(tb, 1.6), mat('#27ae60', { e: '#1e9e55', ei: 0.4 })); matte.rotation.x = -Math.PI / 2; matte.position.set(0, 0.02, D / 2 - 0.9); scene.add(matte);
    const ausg = this.schild('🚪 ' + t('ausgang'), '', '#27ae60', 3, 0.75); ausg.position.set(0, 3.7, D / 2 - 0.2); ausg.rotation.y = Math.PI; scene.add(ausg);
    // Ladenschild an der Rückwand
    const name = tn(def.name); const titel = this.schild(name, def.icon || '🏠', def.farbe || '#1e6fd9', Math.min(W * 0.6, 10), Math.min(W * 0.6, 10) / 4);
    titel.position.set(0, 3.9, -D / 2 + 0.2); scene.add(titel);
    this.start = new THREE.Vector3(0, 0, D / 2 - 2.2); this.startRot = Math.PI;
    if (def.id === 'bank') this.bank(); else if (ctx.haus) this.haus(); else this.laden();
    return this;
  }
  schild(text, icon, farbe, w, h) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: TX.schildTextur(text, icon, farbe), transparent: true })); return m;
  }
  block(x, z, w, d) { this.hindernisse.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); }
  verkaeufer(x, z) {
    const tresen = new THREE.Mesh(new THREE.BoxGeometry(4, 1.1, 1), mat(this.def.farbe || '#8e5b3a')); tresen.position.set(x, 0.55, z); tresen.castShadow = tresen.receiveShadow = true; this.scene.add(tresen); this.block(x, z, 4, 1);
    const f = figur({ shirt: this.def.farbe || '#16a085', hose: '#2d3436', haare: '#5a3825', haut: '#e0ac84' }); f.group.position.set(x, 0, z - 1.1); this.scene.add(f.group); this.figuren.push(f);
    return tresen;
  }
  laden() {
    const def = this.def, W = this.W, D = this.D; const autos = def.id === 'autohaus';
    this.verkaeufer(0, -D / 2 + 2.2);
    const items = def.artikel || []; const sp = autos ? 8 : 3.4;
    const proReihe = Math.max(1, Math.floor((W - 4) / sp)); const reihen = Math.ceil(items.length / proReihe);
    items.forEach((a, i) => {
      const r = Math.floor(i / proReihe), c = i % proReihe; const nInR = Math.min(proReihe, items.length - r * proReihe);
      const x = (c - (nInR - 1) / 2) * sp, z = -D / 2 + 6 + r * (autos ? 8 : 4.2);
      const g = new THREE.Group(); g.position.set(x, 0, z); this.scene.add(g);
      let y = 0;
      if (!autos) { const pod = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), mat('#ffffff')); pod.position.y = 0.45; pod.castShadow = pod.receiveShadow = true; g.add(pod); y = 0.9; this.block(x, z, 1.5, 1.5); }
      else { const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 32), mat('#d0d7de', { m: 0.3, r: 0.4 })); ring.position.y = 0.06; g.add(ring); this.block(x, z, 2.2, 4.6); }
      const model = artikel(a); const sc = autos ? 1 : (/tier|moebel/.test(a.typ) ? (a.art === 'pony' ? 0.6 : 0.75) : 1.6); model.scale.setScalar(sc); model.position.y = y + (autos ? 0.06 : 0); g.add(model);
      model.traverse(o => { if (o.isMesh) o.castShadow = true; });
      const preis = this.schild(`${tn(a.name)} · ${geld(a.preis)}`, '🪙', '#1b2a41', 3.2, 0.8); preis.position.set(0, autos ? 2.9 : 2.7, 0); g.add(preis); preis.userData.billboard = true;
      this.punkte.push({ x, z: z + (autos ? 3.2 : 1.4), r: autos ? 3.4 : 1.6, artikel: a, model: autos ? null : model, preisSchild: preis });
      if (a.typ === 'tier') this.tiere.push({ obj: model, basis: model.position.clone(), art: a.art, t: Math.random() * 6, stand: true });
    });
    // Deko-Regale an den Seitenwänden
    for (const s of [-1, 1]) for (let z = -D / 2 + 3; z < D / 2 - 4; z += 4) {
      const reg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.4, 3.4), mat('#b08d6a')); reg.position.set(s * (W / 2 - 0.6), 1.2, z); reg.castShadow = true; this.scene.add(reg); this.block(s * (W / 2 - 0.6), z, 0.8, 3.4);
      for (let k = 0; k < 3; k++) { const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 2.8), mat(['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#9b59b6'][(k + Math.round(z)) % 5 >= 0 ? (k + Math.abs(Math.round(z))) % 5 : 0])); box.position.set(s * (W / 2 - 0.7), 0.6 + k * 0.7, z); this.scene.add(box); }
    }
  }
  bank() {
    const D = this.D, W = this.W;
    const tresen = this.verkaeufer(0, -D / 2 + 3);
    const tresor = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 32), mat('#95a5a6', { m: 0.9, r: 0.3 })); tresor.rotation.x = Math.PI / 2; tresor.position.set(W / 2 - 3, 2.2, -D / 2 + 0.4); this.scene.add(tresor);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), mat('#7f8c8d', { m: 0.9 })); r.position.set(W / 2 - 3 + Math.cos(i) * 0.9, 2.2 + Math.sin(i) * 0.9, -D / 2 + 0.7); this.scene.add(r); }
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15 * (i + 1), 16), mat('#f5c542', { m: 0.8, r: 0.3 })); s.position.set(-W / 2 + 3 + i * 0.9, 0.075 * (i + 1), -D / 2 + 1.5); this.scene.add(s); }
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 16), mat('#f4f1ea')); p.position.set(s * 5, 2.5, 0); p.castShadow = true; this.scene.add(p); this.block(s * 5, 0, 0.8, 0.8); }
    this.punkte.push({ x: 0, z: -D / 2 + 4.5, r: 2.6, bank: true });
  }
  haus() {
    const D = this.D, W = this.W, st = this.ctx.stand;
    // Sofa-Ecke und Teppich als Grundausstattung
    const tep = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), mat(this.ctx.farbe || '#2f80ed')); tep.rotation.x = -Math.PI / 2; tep.position.set(0, 0.02, -1); this.scene.add(tep);
    const plaetze = []; for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 3) plaetze.push([x, -D / 2 + 1.6, 0]);
    for (let z = -D / 2 + 4.5; z < D / 2 - 3; z += 3) { plaetze.push([-W / 2 + 1.6, z, Math.PI / 2]); plaetze.push([W / 2 - 1.6, z, -Math.PI / 2]); }
    const moebel = this.ctx.eigenes ? st.moebel : [{ art: 'sofa', farbe: '#7f8c8d' }, { art: 'tisch', farbe: '#a47148' }, { art: 'lampe', farbe: '#f7dc6f' }];
    moebel.slice(0, plaetze.length).forEach((m, i) => { const [x, z, r] = plaetze[i]; const o = artikel(m); o.position.set(x, 0, z); o.rotation.y = r; this.scene.add(o); this.block(x, z, 1.6, 1.6); });
    if (this.ctx.eigenes) {
      st.sachen.slice(0, 24).forEach((s, i) => { const o = artikel(s); o.scale.setScalar(1.3); o.position.set(-3 + (i % 8) * 0.9, 0, 1.5 + Math.floor(i / 8) * 0.9); this.scene.add(o); });
      st.tiere.forEach((tr, i) => { const o = tier(tr.art, tr.farbe); o.position.set(-2 + i * 1.5, 0, 0); this.scene.add(o); this.tiere.push({ obj: o, basis: o.position.clone(), art: tr.art, t: i, frei: true }); });
      // Umbau-Station
      const stufen = this.ctx.stufen; const naechste = stufen[this.ctx.stufe + 1];
      const tafel = this.schild(naechste ? t('umbauen', { x: tn(naechste.name) }) : '🏰 ' + tn(stufen[this.ctx.stufe].name), naechste ? '🔨' : '', '#8e44ad', 4.5, 1.1);
      tafel.position.set(W / 2 - 3, 2.6, D / 2 - 3); tafel.rotation.y = -Math.PI / 2 + 0.5; this.scene.add(tafel);
      const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 24), mat('#8e44ad', { e: '#5b2c6f', ei: 0.6 })); sockel.position.set(W / 2 - 3, 0.1, D / 2 - 3); this.scene.add(sockel);
      this.punkte.push({ x: W / 2 - 3, z: D / 2 - 3, r: 1.8, umbau: true });
    }
  }
  frei(x, z) {
    const r = 0.35; if (x < -this.W / 2 + 0.5 || x > this.W / 2 - 0.5 || z < -this.D / 2 + 0.5) return false;
    if (z > this.D / 2 - 0.5 && Math.abs(x) > 1.3) return false;
    for (const [a, b, c, d] of this.hindernisse) if (x > a - r && x < c + r && z > b - r && z < d + r) return false;
    return true;
  }
  amAusgang(x, z) { return z > this.D / 2 - 0.4 && Math.abs(x) < 1.5; }
  naechsterPunkt(x, z) { let best = null, bd = 1e9; for (const p of this.punkte) { const d = Math.hypot(p.x - x, p.z - z); if (d < p.r && d < bd) { bd = d; best = p; } } return best; }
  update(dt, zeit, kamera) {
    for (const f of this.figuren) { f.update(dt, 0, false); f.winken(zeit); }
    for (const tr of this.tiere) {
      tr.t += dt; const o = tr.obj;
      if (tr.frei) { o.position.x = tr.basis.x + Math.sin(tr.t * 0.4) * 2.5; o.position.z = tr.basis.z + Math.sin(tr.t * 0.27) * 2; o.rotation.y = Math.atan2(Math.cos(tr.t * 0.4) * 0.4 * 2.5, Math.cos(tr.t * 0.27) * 0.27 * 2); }
      else o.rotation.y = Math.sin(tr.t * 0.8) * 0.8;
      (o.userData.beine || []).forEach((b, i) => b.rotation.x = Math.sin(tr.t * 8 + i * Math.PI) * (tr.frei ? 0.5 : 0.1));
    }
    for (const p of this.punkte) if (p.model) p.model.rotation.y += dt * 0.6;
    this.scene.traverse(o => { if (o.userData.billboard) o.quaternion.copy(kamera.quaternion); });
  }
}

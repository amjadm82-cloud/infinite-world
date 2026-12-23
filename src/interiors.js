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
  haus: { boden: ['#caa47a', '#a9825a'], wand: '#f7efe2' }, pizzeria: { boden: ['#f3e5d0', '#b03a2e'], wand: '#fbf3e6' },
  polizei: { boden: ['#d5dbe1', '#aab4be'], wand: '#e8eef5' }, doppelgaenger: { boden: ['#d9c3a5', '#b59a74'], wand: '#efe6f7' }
};
const GRUND_MOEBEL = [{ art: 'bett', farbe: '#2f80ed' }, { art: 'sofa', farbe: '#6b4f3a' }, { art: 'fernseher' }, { art: 'tisch', farbe: '#a47148' }, { art: 'stuhl', farbe: '#a47148' }, { art: 'stuhl', farbe: '#a47148' }, { art: 'lampe', farbe: '#f7dc6f' }, { art: 'regal', farbe: '#8e6b4a' }, { art: 'pflanze' }];

export class Innenraum {
  constructor() { this.scene = null; }
  // def: Laden/Haus-Definition; ctx: { stand, spieler, istEigenesHaus, stufe }
  bauen(def, ctx) {
    const scene = new THREE.Scene(); this.scene = scene; this.def = def; this.ctx = ctx;
    scene.background = new THREE.Color('#2a3442');
    const [W, D] = def.raum; this.W = W; this.D = D; this.hindernisse = []; this.punkte = []; this.tiere = []; this.figuren = []; this.kunden = [];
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
    this.start = new THREE.Vector3(0, 0, D / 2 - 4.5); this.startRot = Math.PI;
    if (def.id === 'bank') this.bank(); else if (def.id === 'polizei') this.polizei(); else if (def.id === 'doppelgaenger') this.doppel(); else if (def.welt8) {} else if (ctx.haus) this.haus(); else this.laden();
    if (def.job === 'pizza') this.punkte.push({ x: 4, z: -D / 2 + 3.4, r: 2.2, pizzaJob: true });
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
    if (def.id === 'supermarkt') { this.punkte.push({ x: 0, z: -D / 2 + 3.3, r: 2.4, kasse: true }); const k = this.schild('💳 ' + t('kasse'), '', '#27ae60', 2.6, 0.7); k.position.set(0, 2.6, -D / 2 + 2.2); this.scene.add(k); }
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
    this.kundschaft(autos ? 5 : Math.max(4, Math.round(this.W * this.D / 160))); // Bauauftrag 6: mehr Kundschaft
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
    this.kundschaft(2);
  }
  // Bauauftrag 5: Kundinnen und Kunden schlendern durch den Laden (Kinder, Erwachsene, Ältere)
  kundschaft(n) {
    const W = this.W, D = this.D, typen = [
      { shirt: '#c0392b', hose: '#34495e', haare: '#d4a056', haut: '#f1c27d' }, { shirt: '#2980b9', hose: '#2c3e50', haare: '#bdbdbd', haut: '#e0ac84', alt: true },
      { shirt: '#f39c12', hose: '#3d4a5c', haare: '#111', haut: '#8d5524', kind: true }, { shirt: '#8e44ad', hose: '#2b3140', haare: '#5a3825', haut: '#c68642', maedchen: true },
      { shirt: '#16a085', hose: '#1f2228', haare: '#2b1d14', haut: '#ffdbac', kind: true, maedchen: true }];
    for (let i = 0; i < n; i++) {
      const ty = typen[(i + (this.def.id || '').length) % typen.length], f = figur(ty);
      if (ty.kind) f.group.scale.setScalar(0.62 + Math.random() * 0.14); else f.group.scale.setScalar(0.9 + Math.random() * 0.18); // verschieden gross und alt
      const z = D / 2 - 5.5 - (i % 2) * 2.2, x = (i - (n - 1) / 2) * 3; f.group.position.set(x, 0, z); this.scene.add(f.group);
      this.kunden.push({ f, z, x, t: Math.random() * 6, v: ty.alt ? 0.5 : 0.9, w: Math.max(2, W / 2 - 3) });
    }
  }
  haus() {
    const D = this.D, W = this.W, st = this.ctx.stand;
    // Sofa-Ecke und Teppich als Grundausstattung
    const real8 = !!this.ctx.real8 && (this.ctx.eigenes || this.ctx.freund); // Bauauftrag 8: echte Möbel kommen aus moebel8.js
    if (!real8) { const tep = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), mat(this.ctx.farbe || '#2f80ed')); tep.rotation.x = -Math.PI / 2; tep.position.set(0, 0.02, -1); this.scene.add(tep); }
    const plaetze = []; for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 3) plaetze.push([x, -D / 2 + 1.6, 0]);
    for (let z = -D / 2 + 4.5; z < D / 2 - 3; z += 3) { plaetze.push([-W / 2 + 1.6, z, Math.PI / 2]); plaetze.push([W / 2 - 1.6, z, -Math.PI / 2]); }
    // Grundmöbel stehen immer schon da (nicht kaufen); gekaufte Möbel kommen dazu
    if (real8) { plaetze.length = 0; for (let x = -W / 2 + 5.5; x <= W / 2 - 5.5; x += 2.4) { if (Math.abs(x) > 1.6) plaetze.push([x, D / 2 - 1.5, Math.PI]); } for (let x = -W / 2 + 6; x <= W / 2 - 6; x += 2.6) if (Math.abs(x) > 2.2) plaetze.push([x, 0.2, 0]); }
    const moebel = real8 ? [...(this.ctx.moebel || st.moebel)] : this.ctx.eigenes || this.ctx.freund ? [...GRUND_MOEBEL, ...(this.ctx.moebel || st.moebel)] : GRUND_MOEBEL.slice(1, 5);
    moebel.slice(0, plaetze.length).forEach((m, i) => { const [x, z, r] = plaetze[i]; const o = artikel(m); o.position.set(x, 0, z); o.rotation.y = r; this.scene.add(o); this.block(x, z, 1.6, 1.6);
      if (m.art === 'bett' && this.ctx.eigenes) this.punkte.push({ x: x + Math.sin(r) * 1.6, z: z + Math.cos(r) * 1.6, r: 1.7, schlafen: true }); });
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
  // Polizeistation: vorne Schalter (Anzeige), hinten «Nur Polizei» mit drei Zellen. ctx.zelle = man sitzt selbst in der mittleren Zelle.
  polizei() {
    const W = this.W, D = this.D, sc = this.scene, ctx = this.ctx; this.zellen = [];
    // Schalter quer durch den Raum, rechts ein Durchgang nach hinten
    const tresen = new THREE.Mesh(new THREE.BoxGeometry(W - 5, 1.1, 1), mat('#2c3e50')); tresen.position.set(-2.5, 0.55, 0.6); tresen.castShadow = tresen.receiveShadow = true; sc.add(tresen); this.block(-2.5, 0.6, W - 5, 1);
    const beamter = figur({ shirt: '#1d4ed8', hose: '#1b2638', haare: '#3b2617', haut: '#e0ac84' }); beamter.setKleider({ shirt: '#1d4ed8', hose: '#1b2638', hut: 'kappe', hutFarbe: '#0f1f4d' });
    beamter.group.position.set(-2, 0, -0.5); sc.add(beamter.group); this.figuren.push(beamter); this.beamter = beamter;
    this.punkte.push({ x: -2, z: 1.9, r: 2.2, anzeige: true });
    const nur = this.schild('⛔ ' + t('nur_polizei'), '', '#c0392b', 3.4, 0.8); nur.position.set(W / 2 - 2.5, 3.2, 1.2); nur.rotation.y = Math.PI; sc.add(nur);
    const streifen = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.5), mat('#e74c3c')); streifen.rotation.x = -Math.PI / 2; streifen.position.set(W / 2 - 2.5, 0.03, 0.6); sc.add(streifen);
    this.sperrZ = -0.2; // wer ohne Grund weiter nach hinten geht, schleicht sich hinein (Regel 3)
    // Zellen hinten: Gitter bei z = -D/2 + 5
    const gz = -D / 2 + 5, gitterM = mat('#7f8c8d', { m: 0.9, r: 0.3 });
    for (let x = -W / 2 + 0.3; x < W / 2 - 4.5; x += 0.35) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), gitterM); st.position.set(x, 1.6, gz); sc.add(st); }
    const quer = new THREE.Mesh(new THREE.BoxGeometry(W - 4.8, 0.12, 0.12), gitterM); quer.position.set(-2.4, 3.2, gz); sc.add(quer);
    for (const wx of [-W / 2 + 5.3, -W / 2 + 10.6, W / 2 - 4.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 5), new THREE.MeshStandardMaterial({ color: '#cfd8e0' })); w.position.set(wx, 2.5, -D / 2 + 2.5); sc.add(w); this.block(wx, -D / 2 + 2.5, 0.3, 5); }
    this.block(-2.4, gz, W - 4.8, 0.3); // Gitter (Türen sind Teil davon und werden beim Öffnen herausgenommen)
    const zelle = (i, cx) => {
      const tuer = new THREE.Group(); for (let k = 0; k < 5; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 6), mat('#566573', { m: 0.9, r: 0.3 })); st.position.set(-0.8 + k * 0.4, 1.55, 0); tuer.add(st); }
      tuer.position.set(cx, 0, gz + 0.05); sc.add(tuer);
      // Möbel in der Zelle (stehen schon da): Bett, Klo, Tisch, Stuhl, Lampe
      const m = [['bett', '#566573', cx - 1.6, -D / 2 + 1.4, 0], ['klo', null, cx + 1.8, -D / 2 + 0.8, 0], ['tisch', '#8e6b4a', cx + 1.3, -D / 2 + 3.2, 0], ['stuhl', '#8e6b4a', cx + 1.3, -D / 2 + 3.9, Math.PI], ['teppich', '#7f6a55', cx, -D / 2 + 2.6, 0]];
      for (const [art, farbe, x, z, r] of m) { const o = artikel({ art, farbe }); o.position.set(x, 0, z); o.rotation.y = r; sc.add(o); if (art !== 'teppich') this.block(x, z, art === 'bett' ? 1.2 : 0.9, art === 'bett' ? 2.1 : 0.8); }
      const z = { i, cx, tuer, zu: true, frei: () => { z.zu = false; tuer.position.x = cx + 1.7; this.hindernisse = this.hindernisse.filter(h => h !== z.loch); } };
      // Tür-Lücke im Gitter: Gitterblock wird in zwei Teile geteilt, Tür ist eigener Block
      z.loch = [cx - 1, gz - 0.15, cx + 1, gz + 0.15]; this.zellen.push(z); return z;
    };
    // Gitter-Block durch Einzelblöcke ersetzen (damit Türen aufgehen können)
    this.hindernisse.pop();
    const kanten = [-W / 2, -W / 2 + 5.3 - 2.65 - 1, -W / 2 + 5.3 - 2.65 + 1, -W / 2 + 7.95 - 1, -W / 2 + 7.95 + 1, -W / 2 + 13.25 - 1, -W / 2 + 13.25 + 1, W / 2 - 4.5];
    for (let k = 0; k < kanten.length; k += 2) this.hindernisse.push([kanten[k], gz - 0.15, kanten[k + 1], gz + 0.15]);
    const zl = [zelle(0, -W / 2 + 2.65), zelle(1, -W / 2 + 7.95), zelle(2, -W / 2 + 13.25)];
    for (const z of zl) this.hindernisse.push(z.loch);
    // Fenster mit Nachthimmel / Morgen
    const fenster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ color: ctx.zelle ? '#0b1530' : '#9fd3ff' })); fenster.position.set(-W / 2 + 7.95, 3.6, -D / 2 + 0.17); sc.add(fenster); this.fenster = fenster;
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06), gitterM); st.position.set(-W / 2 + 7.15 + k * 0.55, 3.6, -D / 2 + 0.2); sc.add(st); }
    // Wache am Tisch rechts hinten (kann einschlafen)
    const tisch = artikel({ art: 'tisch', farbe: '#5d6d7e' }); tisch.position.set(W / 2 - 2.4, 0, -2); sc.add(tisch); this.block(W / 2 - 2.4, -2, 1.4, 0.9);
    const wache = figur({ shirt: '#1d4ed8', hose: '#1b2638', haare: '#2b1d14', haut: '#d9a27a' }); wache.setKleider({ shirt: '#1d4ed8', hose: '#1b2638', hut: 'kappe', hutFarbe: '#0f1f4d' });
    wache.group.position.set(W / 2 - 2.4, -0.42, -3.1); wache.sitzen(true); const stuhl = artikel({ art: 'stuhl', farbe: '#5d6d7e' }); stuhl.position.set(W / 2 - 2.4, 0, -3.2); sc.add(stuhl); sc.add(wache.group); this.wache = wache; this.block(W / 2 - 2.4, -3.1, 0.8, 0.8);
    this.zzz = this.schild('💤 Zzz', '', '#34495e', 1.4, 0.6); this.zzz.position.set(W / 2 - 2.4, 2.6, -3.1); this.zzz.visible = false; this.zzz.userData.billboard = true; sc.add(this.zzz);
    // anderer Gefangener in der linken Zelle (Bauauftrag 3: leise befreien ist erlaubt)
    const g = figur({ shirt: '#e67e22', hose: '#e67e22', haare: '#5a3825', haut: '#c68642' }); g.group.position.set(zl[0].cx, 0, -D / 2 + 3.6); sc.add(g.group); this.figuren.push(g); this.gefangenerFig = g;
    this.punkte.push({ x: zl[0].cx, z: gz + 1.3, r: 1.6, gefangener: zl[0] });
    if (ctx.zelle) { const z = zl[1]; this.meineZelle = z; this.start = new THREE.Vector3(z.cx, 0, -D / 2 + 3.4); this.startRot = 0; this.punkte.push({ x: z.cx, z: gz - 0.9, r: 1.4, zellenTuer: z }); }
    else this.start = new THREE.Vector3(0, 0, D / 2 - 3);
  }
  // Zellentür auf (Zeit um oder Schleichen)
  zelleAuf(z = this.meineZelle) { if (z && z.zu) z.frei(); }
  nacht(stark) { // Licht in der Zelle: Nacht ↔ Morgen
    this.scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 1.6 - stark * 1.1; if (o.isDirectionalLight) o.intensity = 1.6 - stark * 1.2; });
    if (this.fenster) this.fenster.material.color.set(stark > 0.5 ? '#0b1530' : '#ffd27f');
  }
  // Haus der Doppelgänger: zwei Figuren, die aussehen wie Ryan und Adam
  doppel() {
    const D = this.D, W = this.W; this.haus();
    const leute = this.ctx.doppel || [];
    leute.forEach((s, i) => { const f = figur({ shirt: s.jacke || s.farbe, haare: s.haare, haut: s.haut }); f.group.position.set(-1.5 + i * 3, 0, -D / 2 + 4); this.scene.add(f.group); this.figuren.push(f);
      const n = this.schild('🎭 ' + s.name + '?', '', '#6c5ce7', 2, 0.5); n.position.set(-1.5 + i * 3, 2.5, -D / 2 + 4); n.userData.billboard = true; this.scene.add(n); });
    if (leute.length) this.punkte.push({ x: 0, z: -D / 2 + 5.5, r: 2.6, doppel: true });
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
    for (const k of this.kunden) { k.t += dt * k.v / k.w; const x = Math.sin(k.t) * k.w, vx = Math.cos(k.t); const g = k.f.group; const stehen = Math.sin(k.t * 0.5) > 0.8;
      if (!stehen) g.position.x = x; g.rotation.y = stehen ? Math.PI : (vx > 0 ? Math.PI / 2 : -Math.PI / 2); k.f.update(dt, stehen ? 0 : k.v * 1.4, false); }
    if (this.wache) { const kopf = this.wache.kopf; if (kopf) kopf.rotation.x = this.wacheSchlaeft ? 0.5 + Math.sin(zeit) * 0.05 : 0; this.zzz.visible = !!this.wacheSchlaeft; if (this.zzz.visible) this.zzz.position.y = 2.6 + Math.sin(zeit * 2) * 0.1; }
    for (const tr of this.tiere) {
      tr.t += dt; const o = tr.obj;
      if (tr.frei) { o.position.x = tr.basis.x + Math.sin(tr.t * 0.4) * 2.5; o.position.z = tr.basis.z + Math.sin(tr.t * 0.27) * 2; o.rotation.y = Math.atan2(Math.cos(tr.t * 0.4) * 0.4 * 2.5, Math.cos(tr.t * 0.27) * 0.27 * 2); }
      else o.rotation.y = Math.sin(tr.t * 0.8) * 0.8;
      if (o.userData.update) o.userData.update(dt, tr.frei ? 0.8 : 0); else (o.userData.beine || []).forEach((b, i) => b.rotation.x = Math.sin(tr.t * 8 + i * Math.PI) * (tr.frei ? 0.5 : 0.1));
    }
    for (const p of this.punkte) if (p.model) p.model.rotation.y += dt * 0.6;
    this.scene.traverse(o => { if (o.userData.billboard) o.quaternion.copy(kamera.quaternion); });
  }
}

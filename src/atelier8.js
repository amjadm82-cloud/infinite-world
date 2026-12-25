// Bauauftrag 8, Ergänzung zu Nachtrag 9 B: Kleider-Atelier (nur in Ryans und Adams Haus).
// Eigene Kleider entwerfen: Farben, Muster (Streifen, Punkte, Karo, Sterne), Aufdrucke, Hose, Schuhe, Hut, Brille –
// Vorschau, sofort anziehen, Garderobe zum Speichern (bis 8 Outfits). Keine echten Marken.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, panel, toast, knopf } from './ui.js';
import { SFX } from './sound.js';
import { figur, mat } from './models.js';

const T = {
  de: { atelier: 'Kleider-Atelier', shirt: 'Jacke / Shirt', muster: 'Muster', musterFarbe: 'Musterfarbe', druck: 'Aufdruck', hose: 'Hose', schuhe: 'Schuhe', hut: 'Hut', hutFarbe: 'Hutfarbe', brille: 'Brille',
    anziehen: 'Anziehen', speichern: 'In die Garderobe', garderobe: 'Garderobe', normal: 'Normale Kleider', angezogen: 'Du trägst jetzt dein eigenes Outfit!', gespeichert: 'Outfit ist in der Garderobe!', voll: 'Die Garderobe ist voll – lösche zuerst ein Outfit.', leer: 'Noch keine Outfits gespeichert.',
    m_uni: 'Uni', m_streifen: 'Streifen', m_punkte: 'Punkte', m_karo: 'Karo', m_sterne: 'Sterne', h_kein: 'Keiner', h_kappe: 'Kappe', h_krone: 'Krone', h_zylinder: 'Zylinder', h_muetze: 'Mütze', b_kein: 'Keine', b_rund: 'Rund', b_sonne: 'Sonnenbrille', b_stern: 'Sternbrille', d_kein: 'Keiner' },
  en: { atelier: 'Clothes studio', shirt: 'Jacket / shirt', muster: 'Pattern', musterFarbe: 'Pattern colour', druck: 'Print', hose: 'Trousers', schuhe: 'Shoes', hut: 'Hat', hutFarbe: 'Hat colour', brille: 'Glasses',
    anziehen: 'Put on', speichern: 'To the wardrobe', garderobe: 'Wardrobe', normal: 'Normal clothes', angezogen: 'You are now wearing your own outfit!', gespeichert: 'Outfit saved in the wardrobe!', voll: 'The wardrobe is full – delete an outfit first.', leer: 'No outfits saved yet.',
    m_uni: 'Plain', m_streifen: 'Stripes', m_punkte: 'Dots', m_karo: 'Checks', m_sterne: 'Stars', h_kein: 'None', h_kappe: 'Cap', h_krone: 'Crown', h_zylinder: 'Top hat', h_muetze: 'Beanie', b_kein: 'None', b_rund: 'Round', b_sonne: 'Sunglasses', b_stern: 'Star glasses', d_kein: 'None' },
  ar: { atelier: 'مشغل الملابس', shirt: 'سترة / قميص', muster: 'النقشة', musterFarbe: 'لون النقشة', druck: 'الطبعة', hose: 'البنطال', schuhe: 'الحذاء', hut: 'القبعة', hutFarbe: 'لون القبعة', brille: 'النظارة',
    anziehen: 'البس', speichern: 'إلى الخزانة', garderobe: 'الخزانة', normal: 'ملابس عادية', angezogen: 'أنت ترتدي الآن ملابسك الخاصة!', gespeichert: 'حُفظ الزي في الخزانة!', voll: 'الخزانة ممتلئة – احذف زيًا أولًا.', leer: 'لا توجد أزياء محفوظة بعد.',
    m_uni: 'سادة', m_streifen: 'خطوط', m_punkte: 'نقاط', m_karo: 'مربعات', m_sterne: 'نجوم', h_kein: 'بدون', h_kappe: 'كاب', h_krone: 'تاج', h_zylinder: 'قبعة عالية', h_muetze: 'طاقية', b_kein: 'بدون', b_rund: 'دائرية', b_sonne: 'نظارة شمس', b_stern: 'نظارة نجوم', d_kein: 'بدون' }
};
const tx = k => (T[getLang()] || T.de)[k] ?? T.de[k] ?? k;
const FARBEN = ['#e74c3c', '#f39c12', '#f1c40f', '#2ecc71', '#1abc9c', '#3498db', '#2c3e50', '#9b59b6', '#ff7eb6', '#ffffff', '#111111', '#c9a227'];
const MUSTER = ['uni', 'streifen', 'punkte', 'karo', 'sterne'], HUETE = ['kein', 'kappe', 'krone', 'zylinder', 'muetze'], BRILLEN = ['kein', 'rund', 'sonne', 'stern'];
const DRUCKE = ['', '⭐', '🚀', '🦁', '⚽', '🌈', '❤️', '🐉', '👑'];
const MAX = 8;
export const STANDARD = { shirt: '#3498db', muster: 'streifen', musterFarbe: '#ffffff', druck: '⭐', hose: '#2c3e50', schuhe: '#e74c3c', hut: 'kappe', hutFarbe: '#f1c40f', brille: 'kein' };

const texCache = new Map();
export function musterTextur(d) {
  const key = [d.shirt, d.muster, d.musterFarbe].join('|'); if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = d.shirt; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = d.musterFarbe;
  if (d.muster === 'streifen') for (let i = 0; i < 128; i += 32) x.fillRect(0, i, 128, 12);
  else if (d.muster === 'punkte') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 7, 0, 7); x.fill(); }
  else if (d.muster === 'karo') { x.globalAlpha = 0.55; for (let i = 0; i < 128; i += 32) { x.fillRect(i, 0, 14, 128); x.fillRect(0, i, 128, 14); } x.globalAlpha = 1; }
  else if (d.muster === 'sterne') { x.font = '26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) x.fillText('★', 21 + i * 43 + (j % 2) * 10, 21 + j * 43); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); texCache.set(key, t); return t;
}
function druckTextur(z) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '96px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(z, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// Entwurf auf eine Figur anwenden (Jacke mit Muster, Aufdruck, Hose, Schuhe, Hut, Brille)
export function outfitAnwenden(f, d) {
  const shirtM = new THREE.MeshStandardMaterial({ map: musterTextur(d), roughness: 0.7 }), hoseM = new THREE.MeshStandardMaterial({ color: d.hose, roughness: 0.9 }), schuhM = new THREE.MeshStandardMaterial({ color: d.schuhe, roughness: 0.5 });
  let jacke = null;
  f.group.traverse(o => { if (!o.isMesh) return; if (o.userData.shirt) { o.material = shirtM; if (o.parent === f.koerper && !jacke && o.position.y === 0) jacke = o; } else if (o.userData.hose) o.material = hoseM;
    else if (Math.abs(o.position.y + 0.48) < 0.01 && Math.abs(o.rotation.x - Math.PI / 2) < 0.01) o.material = schuhM; });
  // Extras am Kopf neu (eigene Gruppe, die setKleider nicht anfasst)
  f.atelierExtras?.parent?.remove(f.atelierExtras); const ex = f.atelierExtras = new THREE.Group(); f.kopf.add(ex); f.extras.clear();
  const hm = mat(d.hutFarbe);
  if (d.hut === 'kappe') { const k = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), hm); k.scale.set(1, 0.9, 0.95); k.position.y = 0.3; ex.add(k); const s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.18), hm); s.position.set(0, 0.32, 0.2); ex.add(s); }
  if (d.hut === 'krone') { const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.14, 8, 1, true), mat(d.hutFarbe, { m: 0.7, r: 0.3 })); kr.material.side = THREE.DoubleSide; kr.position.y = 0.47; ex.add(kr); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, z = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), kr.material); z.position.set(Math.cos(a) * 0.16, 0.57, Math.sin(a) * 0.16); ex.add(z); } }
  if (d.hut === 'zylinder') { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24), hm); r.position.y = 0.38; ex.add(r); const z = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.38, 24), hm); z.position.y = 0.58; ex.add(z); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.192, 0.06, 24), mat('#111')); b.position.y = 0.43; ex.add(b); }
  if (d.hut === 'muetze') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), hm); m.position.y = 0.26; ex.add(m); const bo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat('#fff')); bo.position.y = 0.5; ex.add(bo); }
  if (d.brille === 'rund' || d.brille === 'sonne' || d.brille === 'stern') {
    const glas = d.brille === 'sonne' ? new THREE.MeshStandardMaterial({ color: '#111', metalness: 0.6, roughness: 0.1 }) : d.brille === 'stern' ? mat(d.brilleFarbe || '#ffd23f', { m: 0.8, r: 0.2 }) : new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.4 });
    for (const s of [-1, 1]) { const g = d.brille === 'stern' ? new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 5), glas) : new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 18), glas); g.rotation.x = Math.PI / 2; g.position.set(s * 0.085, 0.22, 0.2); ex.add(g);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 18), mat('#222')); r.position.set(s * 0.085, 0.22, 0.205); ex.add(r); }
    const steg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.015), mat('#222')); steg.position.set(0, 0.23, 0.205); ex.add(steg);
  }
  // Aufdruck vorne auf der Jacke
  f.atelierDruck?.parent?.remove(f.atelierDruck); f.atelierDruck = null;
  if (d.druck && jacke) { jacke.geometry.computeBoundingBox(); const bb = jacke.geometry.boundingBox; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: druckTextur(d.druck), transparent: true }));
    p.position.set(0, (bb.min.y + bb.max.y) * 0.55 * jacke.scale.y, bb.max.z * jacke.scale.z + 0.012); f.koerper.add(p); f.atelierDruck = p; }
  f.outfit = { ...d };
}

export function atelier8Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const altK = P.kleiderAnwenden;
  P.kleiderAnwenden = function () { altK.call(this); const a = this.stand.kleider?.atelier; if (a) outfitAnwenden(this.fig, a); else { this.fig.atelierExtras?.parent?.remove(this.fig.atelierExtras); this.fig.atelierDruck?.parent?.remove(this.fig.atelierDruck); this.fig.outfit = null; } };
  P.garderobe8 = function () { const w = (this.stand.w7 ||= {}); return (w.garderobe ||= []); };
  P.atelierPanel = function (start) {
    const d = this.atelierEntwurf = { ...STANDARD, ...(this.stand.kleider?.atelier || {}), ...(start || {}) };
    // Vorschau: Schaufensterpuppe im Atelier oder 2D
    const vorschau = el('canvas', { width: 200, height: 260, class: 'atelier-vorschau', id: 'atelier-vorschau' });
    const zeichne = () => { const x = vorschau.getContext('2d'); x.clearRect(0, 0, 200, 260); x.fillStyle = '#f4ecff'; x.fillRect(0, 0, 200, 260);
      const pat = x.createPattern(musterTextur(d).image, 'repeat'); x.fillStyle = pat; x.fillRect(55, 80, 90, 90); x.fillRect(30, 85, 25, 70); x.fillRect(145, 85, 25, 70);
      x.fillStyle = '#e0ac84'; x.beginPath(); x.arc(100, 52, 28, 0, 7); x.fill(); x.fillRect(32, 155, 21, 16); x.fillRect(147, 155, 21, 16);
      x.fillStyle = d.hose; x.fillRect(58, 170, 38, 65); x.fillRect(104, 170, 38, 65); x.fillStyle = d.schuhe; x.fillRect(54, 232, 44, 14); x.fillRect(102, 232, 44, 14);
      if (d.druck) { x.font = '36px sans-serif'; x.textAlign = 'center'; x.fillText(d.druck, 100, 138); }
      x.fillStyle = d.hutFarbe; if (d.hut === 'kappe') { x.beginPath(); x.arc(100, 40, 28, Math.PI, 0); x.fill(); x.fillRect(100, 36, 42, 7); } if (d.hut === 'krone') { x.beginPath(); x.moveTo(74, 30); for (let i = 0; i <= 4; i++) { x.lineTo(74 + i * 13, i % 2 ? 22 : 6); } x.lineTo(126, 30); x.fill(); }
      if (d.hut === 'zylinder') { x.fillRect(66, 26, 68, 6); x.fillRect(78, -4, 44, 32); } if (d.hut === 'muetze') { x.beginPath(); x.arc(100, 42, 29, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(100, 12, 7, 0, 7); x.fill(); }
      if (d.brille !== 'kein') { x.fillStyle = d.brille === 'sonne' ? '#111' : d.brille === 'stern' ? (d.brilleFarbe || '#ffd23f') : 'rgba(150,200,255,.6)'; x.strokeStyle = '#222'; x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); x.arc(100 + s * 11, 52, 8, 0, 7); x.fill(); x.stroke(); } }
      this.atelierPuppe && outfitAnwenden(this.atelierPuppe, d); };
    const farbReihe = (feld, id) => el('div', { class: 'atelier-farben', id: 'atelier-' + id }, ...FARBEN.map((f, i) => { const b = el('button', { class: 'mal-farbe' + (d[feld] === f ? ' an' : ''), id: `af-${id}-${i}`, style: `background:${f}`, onclick: () => { d[feld] = f; b.parentNode.querySelectorAll('.an').forEach(e => e.classList.remove('an')); b.classList.add('an'); zeichne(); SFX.klick(); } }); return b; }));
    const wahlReihe = (feld, liste, pref, id) => el('div', { class: 'knopf-reihe atelier-wahl', id: 'atelier-' + id }, ...liste.map(w => { const b = knopf(pref ? tx(pref + w) : (w || tx('d_kein')), () => { d[feld] = w; b.parentNode.querySelectorAll('.blau').forEach(e => e.classList.remove('blau')); b.classList.add('blau'); zeichne(); SFX.klick(); }, d[feld] === w ? 'blau' : ''); b.id = `aw-${id}-${w || 'kein'}`; return b; }));
    const zeile = (t, x) => el('div', { class: 'atelier-zeile' }, el('div', { class: 'h2' }, t), x);
    const garde = el('div', { class: 'atelier-garderobe', id: 'atelier-garderobe' });
    const gZeichnen = () => { const g = this.garderobe8(); garde.replaceChildren(...(g.length ? g.map((o, i) => el('div', { class: 'outfit-karte', id: 'outfit-' + i }, el('span', { style: `background:${o.shirt};color:${o.musterFarbe}` }, o.druck || '👕'), knopf('👕', () => { Object.assign(d, o); this.outfitAnziehen(d); zeichne(); }, 'gruen'), knopf('🗑️', () => { g.splice(i, 1); this.speichern?.(); gZeichnen(); }, 'rot'))) : [el('div', { class: 'info-zeile' }, tx('leer'))])); };
    const an = knopf('👕 ' + tx('anziehen'), () => this.outfitAnziehen(d), 'gruen bank-gross'); an.id = 'atelier-anziehen';
    const sp = knopf('🧥 ' + tx('speichern'), () => { const g = this.garderobe8(); if (g.length >= MAX) { toast('🧥 ' + tx('voll'), 2500); return; } g.push({ ...d }); this.speichern?.(); toast('🧥 ' + tx('gespeichert'), 2000); gZeichnen(); }, 'blau'); sp.id = 'atelier-speichern';
    const no = knopf('↩️ ' + tx('normal'), () => { delete this.stand.kleider.atelier; this.kleiderAnwenden(); this.speichern?.(); }, ''); no.id = 'atelier-normal';
    panel('🧵 ' + tx('atelier'), el('div', { class: 'atelier' }, el('div', { class: 'atelier-links' }, vorschau, el('div', { class: 'knopf-reihe' }, an, sp, no)),
      el('div', { class: 'atelier-rechts' }, zeile('👕 ' + tx('shirt'), farbReihe('shirt', 'shirt')), zeile('🎨 ' + tx('muster'), wahlReihe('muster', MUSTER, 'm_', 'muster')), zeile('🖌️ ' + tx('musterFarbe'), farbReihe('musterFarbe', 'musterfarbe')),
        zeile('⭐ ' + tx('druck'), wahlReihe('druck', DRUCKE, null, 'druck')), zeile('👖 ' + tx('hose'), farbReihe('hose', 'hose')), zeile('👟 ' + tx('schuhe'), farbReihe('schuhe', 'schuhe')),
        zeile('🎩 ' + tx('hut'), wahlReihe('hut', HUETE, 'h_', 'hut')), zeile('🎨 ' + tx('hutFarbe'), farbReihe('hutFarbe', 'hutfarbe')), zeile('🕶️ ' + tx('brille'), wahlReihe('brille', BRILLEN, 'b_', 'brille')),
        zeile('🧥 ' + tx('garderobe'), garde))));
    zeichne(); gZeichnen();
  };
  P.outfitAnziehen = function (d) { this.stand.kleider ||= {}; this.stand.kleider.atelier = { ...d }; this.kleiderAnwenden(); this.speichern?.(); SFX.geld?.(); toast('👕 ' + tx('angezogen'), 2200); this.outfitZahl = (this.outfitZahl || 0) + 1; };
  // Atelier im Haus: Schaufensterpuppe, Spiegel, Kleiderstange
  const altBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    altBau.call(this, innen, o); this.atelierPuppe = null;
    if (!o?.eigen || !innen.moebel8 || !this.istRA?.()) return;
    const W = innen.W, D = innen.D, sc = innen.scene, x0 = W / 2 - 1.6, z0 = D / 2 - 3.4;
    const pu = figur({ shirt: '#ddd', hose: '#ccc', haare: '#000', haut: '#e8e1d6' }); pu.group.position.set(x0, 0, z0); pu.group.rotation.y = -Math.PI / 2; sc.add(pu.group); pu.group.traverse(m => { if (m.isMesh && !m.userData.shirt && !m.userData.hose) m.castShadow = true; });
    const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.08, 20), mat('#c9a227', { m: 0.6 })); sockel.position.set(x0, 0.04, z0); sc.add(sockel);
    outfitAnwenden(pu, { ...STANDARD, ...(this.stand.kleider?.atelier || {}) }); this.atelierPuppe = pu; innen.block(x0, z0, 0.8, 0.8);
    const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), mat('#888', { m: 0.8 })); stange.rotation.x = Math.PI / 2; stange.position.set(W / 2 - 0.45, 1.7, z0 + 0.2); sc.add(stange);
    FARBEN.slice(0, 6).forEach((f, i) => { const k = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.45), mat(f)); k.position.set(W / 2 - 0.45, 1.3, z0 - 0.5 + i * 0.25); sc.add(k); });
    const spiegel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), new THREE.MeshStandardMaterial({ color: '#e8f4ff', metalness: 0.95, roughness: 0.05 })); spiegel.position.set(x0, 1.2, D / 2 - 0.08); spiegel.rotation.y = Math.PI; sc.add(spiegel);
    const s = innen.schild('🧵 ' + tx('atelier'), '', '#8e44ad', 2.6, 0.6); s.position.set(x0, 2.6, D / 2 - 0.1); s.rotation.y = Math.PI; sc.add(s);
    innen.punkte.push({ x: x0 - 1.3, z: z0, r: 1.4, w7: 'atelier8' });
  };
  const altAkt = P.w7InnenAktion;
  P.w7InnenAktion = function (pkt) { if (pkt.w7 === 'atelier8') return { text: '🧵 ' + tx('atelier'), f: () => this.atelierPanel() }; return altAkt.call(this, pkt); };
}

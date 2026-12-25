// Bauauftrag 8, Nachtrag 8 B–D:
// B) Kaufhaus mit 3 Stockwerken: Lift mit Knöpfen und Türen (auf/zu), Rolltreppen hoch und runter, Kassen, Regale, Waren zum Kaufen.
// C) Riesenhaus für Ryan und Adam: Garage (UG), Erdgeschoss (bisheriges Haus), 1. Stock (Schlafzimmer + Bad), 2. Stock (Küche, Esszimmer, Spielzimmer).
//    Lift im Haus, Zimmer mit Türen (auf/zu), Lichtschalter (an/aus), alle Möbel benutzbar (sitzen, liegen).
// D) Blöcke in der Welt (gibt es seit Bauauftrag 7): Figuren rutschen lustig ins Loch und klettern lachend heraus, an Mauern sind Leute genervt («Hey!»),
//    nach ein paar Streichen ruft jemand die Polizei → später freundlicher Besuch zu Hause («Warum hast du das gemacht?»), kein Gefängnis. «Alles wegmachen».
import * as THREE from '../vendor/three.module.min.js';
import { getLang, tn } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sprichRolle, sirene } from './sound.js';
import { mat, figur, auto as autoModell } from './models.js';
import { schildTextur } from './textures.js';
import { hoere, kannHoeren } from './ki.js';
import { bett, nachttisch, regal, stehlampe, pflanze, teppich, wandbild, sofa, sessel, couchtisch, esstisch, stuhl } from './moebel8.js';

const T = {
  de: { kaufhaus: 'Kaufhaus', rein: 'Ins Kaufhaus', lift: 'Lift', rolltreppe_hoch: 'Rolltreppe hoch', rolltreppe_runter: 'Rolltreppe runter', stock: 'Stock', eg: 'Erdgeschoss', ug: 'Garage (UG)', lift_waehlen: 'Wohin möchtest du fahren?',
    k0: 'Lebensmittel', k1: 'Kleider', k2: 'Spielzeug', kasse: 'Kasse', tuer_auf: 'Tür öffnen', tuer_zu: 'Tür schliessen', licht_an: 'Licht an', licht_aus: 'Licht aus',
    h1: 'Schlafzimmer + Bad', h2: 'Küche + Spielzimmer', schlafzimmer: 'Schlafzimmer', bad: 'Bad', kueche: 'Küche', spielzimmer: 'Spielzimmer', garage: 'Garage', haus_lift: 'Lift im Haus',
    hihi: 'Hoppla! Hihi, das war lustig!', raus_lachen: 'Haha, ich bin wieder draussen!', hey: 'Hey! Da ist ja eine Mauer!', genervt: 'Hmpf, ich muss aussen herum gehen.',
    streiche_polizei: 'Jemand hat die Polizei angerufen. Die Polizei kommt später bei dir zu Hause vorbei.', pol_frage: 'Hallo {n}! Warum hast du die Löcher und Mauern gemacht?', pol_ok: 'Okay, aber mach das nie wieder. Und mach die Löcher bitte wieder zu!',
    helfen: 'Ich wollte nur helfen', sorry: 'Es tut mir leid', alles_weg: 'Alles wegmachen', weg_ok: 'Alle Löcher und Mauern sind weg!' },
  en: { kaufhaus: 'Department store', rein: 'Into the store', lift: 'Lift', rolltreppe_hoch: 'Escalator up', rolltreppe_runter: 'Escalator down', stock: 'Floor', eg: 'Ground floor', ug: 'Garage (basement)', lift_waehlen: 'Where do you want to go?',
    k0: 'Food', k1: 'Clothes', k2: 'Toys', kasse: 'Checkout', tuer_auf: 'Open door', tuer_zu: 'Close door', licht_an: 'Light on', licht_aus: 'Light off',
    h1: 'Bedroom + bathroom', h2: 'Kitchen + playroom', schlafzimmer: 'Bedroom', bad: 'Bathroom', kueche: 'Kitchen', spielzimmer: 'Playroom', garage: 'Garage', haus_lift: 'House lift',
    hihi: 'Oops! Hehe, that was funny!', raus_lachen: 'Haha, I’m out again!', hey: 'Hey! There’s a wall here!', genervt: 'Hmph, I have to walk around.',
    streiche_polizei: 'Someone called the police. The police will visit you at home later.', pol_frage: 'Hello {n}! Why did you make the holes and walls?', pol_ok: 'Okay, but never do that again. And please close the holes!',
    helfen: 'I just wanted to help', sorry: 'I’m sorry', alles_weg: 'Remove everything', weg_ok: 'All holes and walls are gone!' },
  ar: { kaufhaus: 'المتجر الكبير', rein: 'إلى المتجر', lift: 'المصعد', rolltreppe_hoch: 'الدرج الكهربائي للأعلى', rolltreppe_runter: 'الدرج الكهربائي للأسفل', stock: 'الطابق', eg: 'الطابق الأرضي', ug: 'المرآب (تحت الأرض)', lift_waehlen: 'إلى أين تريد أن تذهب؟',
    k0: 'أطعمة', k1: 'ملابس', k2: 'ألعاب', kasse: 'الصندوق', tuer_auf: 'افتح الباب', tuer_zu: 'أغلق الباب', licht_an: 'شغّل الضوء', licht_aus: 'أطفئ الضوء',
    h1: 'غرفة النوم + الحمام', h2: 'المطبخ + غرفة اللعب', schlafzimmer: 'غرفة النوم', bad: 'الحمام', kueche: 'المطبخ', spielzimmer: 'غرفة اللعب', garage: 'المرآب', haus_lift: 'مصعد البيت',
    hihi: 'أوبس! هههه، كان ذلك مضحكًا!', raus_lachen: 'هاها، خرجت مرة أخرى!', hey: 'هيه! يوجد جدار هنا!', genervt: 'همف، يجب أن أمشي حوله.',
    streiche_polizei: 'اتصل أحدهم بالشرطة. ستزورك الشرطة في البيت لاحقًا.', pol_frage: 'مرحبًا {n}! لماذا صنعت الحفر والجدران؟', pol_ok: 'حسنًا، لكن لا تفعل ذلك مرة أخرى. ومن فضلك أغلق الحفر!',
    helfen: 'أردت فقط أن أساعد', sorry: 'أنا آسف', alles_weg: 'أزل كل شيء', weg_ok: 'اختفت كل الحفر والجدران!' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const POL = { pitch: 0.85, rate: 0.98 };
const BLOCK = 1.5; // wie die Stadt-Blöcke in wuensche7.js

// ---------- Bauteile ----------
function liftModell() { // Kabine mit zwei Schiebetüren, Knopf-Tafel, Anzeige
  const g = new THREE.Group(); const metall = mat('#c7ccd3', { m: 0.8, r: 0.25 });
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.3), mat('#5b6573', { m: 0.6 })); rahmen.position.set(0, 1.6, -0.1); g.add(rahmen);
  const innen = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.1), mat('#e8d9b0', { e: '#6b5b2a', ei: 0.3 })); innen.position.set(0, 1.25, 0.02); g.add(innen);
  const tueren = []; for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.5, 0.06), metall); t.position.set(s * 0.5, 1.25, 0.1); g.add(t); tueren.push({ m: t, s }); }
  const tafel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.6, 0.06), mat('#2b3038')); tafel.position.set(1.55, 1.3, 0.05); g.add(tafel);
  for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), mat('#ffd23f', { e: '#ffb300', ei: 0.6 })); k.rotation.x = Math.PI / 2; k.position.set(1.55, 1.1 + i * 0.13, 0.09); g.add(k); }
  const anz = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 0.05), new THREE.MeshBasicMaterial({ color: '#c0392b' })); anz.position.set(0, 2.95, 0.07); g.add(anz);
  g.userData.tueren = tueren; g.userData.auf = 1; return g;
}
function liftTuerenSetzen(lift, auf) { for (const t of lift.userData.tueren) t.m.position.x = t.s * (0.5 + auf * 0.95); lift.userData.auf = auf; }
function rolltreppe(richtung = 1) { // schräge Treppe mit laufenden Stufen und Handläufen
  const g = new THREE.Group(); const L = 6, H = 3.2; const neig = Math.atan2(H, L);
  const unter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, Math.hypot(L, H)), mat('#7f8c8d', { m: 0.6 })); unter.rotation.x = neig; unter.position.set(0, H / 2, 0); g.add(unter);
  const stufen = new THREE.Group(); g.add(stufen); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.45), mat('#3d4650', { m: 0.7 })); stufen.add(s); }
  for (const sx of [-0.72, 0.72]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, Math.hypot(L, H) + 0.4), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.45 })); h.rotation.x = neig; h.position.set(sx, H / 2 + 0.6, 0); g.add(h);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, Math.hypot(L, H) + 0.4), mat('#111')); hl.rotation.x = neig; hl.position.set(sx, H / 2 + 1.08, 0); g.add(hl); }
  g.userData = { stufen, L, H, richtung, t: 0 }; return g;
}
function rolltreppeUpdate(r, dt) { const u = r.userData; u.t = (u.t + dt * 0.5 * u.richtung + 1) % 1; u.stufen.children.forEach((s, i) => { const f = ((i / 14) + u.t) % 1; s.position.set(0, 0.25 + f * u.H, u.L / 2 - f * u.L); }); }
function lampe(sc, x, z, h = 2.95) { const l = new THREE.PointLight('#fff2d6', 1.4, 12, 1.6); l.position.set(x, h - 0.3, z); sc.add(l); const k = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe9b0', emissiveIntensity: 1 })); k.position.set(x, h - 0.15, z); sc.add(k); return { l, k, an: true }; }

export function haus8Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const setz = (sc, o, x, z, rot = 0) => { o.position.set(x, 0, z); o.rotation.y = rot; sc.add(o); return o; };

  // ================= B) KAUFHAUS =================
  P.kaufhausBauen = function () {
    const P0 = this.stadt?.d?.platz; if (!P0 || this.kaufhaus) return; const f = this.freierPlatz?.(P0.x - 60, P0.z - 45); if (!f) return;
    const B = 26, Tf = 16, H = 13; const gr = new THREE.Group();
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e9e4da'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#9fc9ec'; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) x.fillRect(10 + i * 41, 14 + j * 82, 30, 60);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const k = new THREE.Mesh(new THREE.BoxGeometry(B, H, Tf), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); k.position.y = H / 2; k.castShadow = k.receiveShadow = true; gr.add(k);
    const glas = new THREE.Mesh(new THREE.BoxGeometry(8, 3.6, 0.3), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.6, metalness: 0.4 })); glas.position.set(0, 1.8, Tf / 2 + 0.05); gr.add(glas);
    const dach = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 2.4), mat('#c0392b')); dach.position.set(0, 3.9, Tf / 2 + 1.1); gr.add(dach);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.4), new THREE.MeshBasicMaterial({ map: schildTextur(tx('kaufhaus'), '🏬', '#8e44ad'), transparent: true })); schild.position.set(0, 9.5, Tf / 2 + 0.06); gr.add(schild);
    const rot = Math.atan2(P0.x - f.x, P0.z - f.z); gr.rotation.y = rot; gr.position.set(f.x, 0, f.z); this.welt.add(gr);
    const nx = Math.sin(rot), nz = Math.cos(rot); this.kaufhaus = { gr, x: f.x, z: f.z, rot, nx, nz, tuer: { x: f.x + nx * (Tf / 2 + 2), z: f.z + nz * (Tf / 2 + 2) } };
    const KH = this.kaufhaus, altFrei = this.stadt.frei.bind(this.stadt); this.stadt.frei = (px, pz) => { const dx = px - KH.x, dz = pz - KH.z; const lx = dx * Math.cos(rot) - dz * Math.sin(rot), lz = dx * Math.sin(rot) + dz * Math.cos(rot); if (Math.abs(lx) < B / 2 + 0.3 && Math.abs(lz) < Tf / 2 + 0.3) return false; return altFrei(px, pz); };
  };
  P.kaufhausArtikel = function (n) { const L = id => CFG.laeden.laeden.find(l => l.id === id)?.artikel || []; return n === 0 ? [...L('supermarkt').slice(0, 6), ...L('baeckerei').slice(0, 2)] : n === 1 ? L('kleiderladen').slice(0, 8) : L('spielzeugladen').slice(0, 8); };
  P.kaufhausStock = function (n, an = 'eingang') {
    const KH = this.kaufhaus; if (!KH) return; if (this.wo === 'innen') this.raus();
    const name = { de: `${tx('kaufhaus')} · ${n === 0 ? 'EG' : n + '. Stock'} · ${T.de['k' + n]}`, en: `${T.en.kaufhaus} · ${n === 0 ? 'GF' : 'Floor ' + n} · ${T.en['k' + n]}`, ar: `${T.ar.kaufhaus} · ${T.ar['k' + n]}` };
    const def = { id: 'kaufhaus8', kaufhaus8: true, name, icon: '🏬', farbe: '#8e44ad', raum: [26, 22], artikel: this.kaufhausArtikel(n) };
    this.betreten({ id: 'kaufhaus8', kaufhaus8: n, def, x: KH.tuer.x, z: KH.tuer.z, nx: KH.nx, nz: KH.nz });
    this.kaufhausAktuell = n; const i = this.innen;
    if (an === 'lift') { this.p.x = -i.W / 2 + 3.5; this.p.z = 4.6; this.p.rot = Math.PI / 2; } else if (an === 'hoch') { this.p.x = i.W / 2 - 5.2; this.p.z = 0.6; this.p.rot = Math.PI; } else if (an === 'runter') { this.p.x = i.W / 2 - 3.3; this.p.z = 9; this.p.rot = Math.PI; }
    this.kam.yaw = this.p.rot;
    if (an === 'lift' && i.lift8) { liftTuerenSetzen(i.lift8, 0); i.liftOeffnen = 0; }
  };
  P.kaufhausInnenBau = function (innen, o) {
    const n = o.kaufhaus8, sc = innen.scene, W = innen.W, D = innen.D;
    // Lift links vorne
    const lift = liftModell(); lift.position.set(-W / 2 + 0.35, 0, 4.6); lift.rotation.y = Math.PI / 2; sc.add(lift); innen.lift8 = lift; innen.block(-W / 2 + 0.4, 4.6, 0.6, 2.8);
    const ls = innen.schild(`🛗 ${tx('lift')} · ${n === 0 ? 'EG' : n}`, '', '#5b6573', 2.6, 0.6); ls.position.set(-W / 2 + 0.2, 3.6, 4.6); ls.rotation.y = Math.PI / 2; sc.add(ls);
    innen.punkte.push({ x: -W / 2 + 2.2, z: 4.6, r: 1.6, w7: 'lift8' });
    // Rolltreppen rechts vorne: hoch (bis 2. Stock) und runter (ab 1. Stock)
    innen.rolltreppen8 = [];
    if (n < 2) { const r = rolltreppe(1); r.position.set(W / 2 - 5.2, 0, 4.5); sc.add(r); innen.rolltreppen8.push(r); innen.block(W / 2 - 5.2, 4.5, 1.6, 6.2); innen.punkte.push({ x: W / 2 - 5.2, z: 8.4, r: 1.5, w7: 'rolltreppe8', richtung: 1 }); }
    if (n > 0) { const r = rolltreppe(-1); r.position.set(W / 2 - 3.3, 0, 4.5); r.rotation.y = Math.PI; sc.add(r); innen.rolltreppen8.push(r); innen.block(W / 2 - 3.3, 4.5, 1.6, 6.2); innen.punkte.push({ x: W / 2 - 3.3, z: 0.5, r: 1.5, w7: 'rolltreppe8', richtung: -1 }); }
    // Kassen mit Kassiererin (im EG) – auch oben eine Kasse
    for (const kx of n === 0 ? [-3.5, 3.5] : [0]) {
      const kasse = new THREE.Group(); const theke = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.8), mat('#34495e')); theke.position.y = 0.475; kasse.add(theke);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.5), mat('#111')); band.position.set(-0.2, 0.97, 0); kasse.add(band);
      const schirm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: '#2ecc71' })); schirm.position.set(0.8, 1.3, 0); kasse.add(schirm);
      kasse.position.set(kx, 0, 7.4); sc.add(kasse); innen.block(kx, 7.4, 2.2, 0.8);
      const k = figur({ shirt: '#8e44ad', hose: '#2c3e50', haare: '#5a3825', haut: '#f1c27d' }); k.group.position.set(kx + 0.6, 0, 6.6); sc.add(k.group); innen.figuren.push(k);
      innen.punkte.push({ x: kx, z: 8.6, r: 1.4, kasse: true });
      const ks = innen.schild('💳 ' + tx('kasse'), '', '#27ae60', 1.8, 0.5); ks.position.set(kx, 2.3, 7.4); sc.add(ks);
    }
    const ab = innen.schild(`🏬 ${n === 0 ? 'EG' : n + '.'} · ${tx('k' + n)}`, '', '#8e44ad', 5, 0.9); ab.position.set(0, 3.6, -D / 2 + 0.1); sc.add(ab);
  };
  P.liftPanel = function (haus) {
    const stufen = haus ? [[-1, '🚗 ' + tx('ug')], [0, '🏠 ' + tx('eg')], [1, '🛏️ 1 · ' + tx('h1')], [2, '🍳 2 · ' + tx('h2')]] : [[0, 'EG · ' + tx('k0')], [1, '1 · ' + tx('k1')], [2, '2 · ' + tx('k2')]];
    const jetzt = haus ? (this.hausStock ?? 0) : this.kaufhausAktuell;
    panel('🛗 ' + (haus ? tx('haus_lift') : tx('lift')), el('div', {}, el('div', { class: 'info-zeile' }, tx('lift_waehlen')), el('div', { class: 'aufzug-knoepfe lift8-knoepfe' }, ...stufen.map(([n, name]) => { const b = el('button', { class: 'aufzug-knopf' + (n === jetzt ? ' an' : ''), id: (haus ? 'hlift-' : 'lift-') + n }, String(n === -1 ? 'U' : n === 0 ? 'E' : n), el('small', {}, name)); b.onclick = () => { schliessePanel(); this.liftFahren(n, haus); }; return b; }))));
  };
  // Lift fährt: Türen gehen zu, Ding, neues Stockwerk, Türen gehen auf
  P.liftFahren = function (n, haus) {
    const i = this.innen; if (!i?.lift8 || this.liftFahrt) return; const jetzt = haus ? (this.hausStock ?? 0) : this.kaufhausAktuell; if (n === jetzt) return;
    this.liftFahrt = { n, haus, t: 0, phase: 'zu' }; this.liftFahrten = (this.liftFahrten || 0) + 1; SFX.tuer?.();
    this.p.x = i.lift8.position.x + 1.4 * Math.sin(i.lift8.rotation.y); this.p.z = i.lift8.position.z + 1.4 * Math.cos(i.lift8.rotation.y);
  };
  P.liftUpdate = function (dt) {
    const i = this.innen; if (!i?.lift8) return; const f = this.liftFahrt;
    if (f) { f.t += dt; if (f.phase === 'zu') { liftTuerenSetzen(i.lift8, Math.max(0, 1 - f.t / 0.7)); if (f.t >= 0.9) { f.phase = 'fahrt'; f.t = 0; } }
      else if (f.phase === 'fahrt' && f.t >= 0.6) { this.liftFahrt = null; try { SFX.ding?.() || SFX.klick?.(); } catch {} if (f.haus) this.hausStockWechsel(f.n, 'lift'); else this.kaufhausStock(f.n, 'lift'); this.liftTuerenAuf = true; } }
    else if (i.liftOeffnen !== undefined && i.liftOeffnen < 1) { i.liftOeffnen = Math.min(1, i.liftOeffnen + dt / 0.7); liftTuerenSetzen(i.lift8, i.liftOeffnen); }
    for (const r of i.rolltreppen8 || []) rolltreppeUpdate(r, dt);
    if (this.rollFahrt) { const r = this.rollFahrt; r.t += dt; const k = Math.min(1, r.t / 1.6); this.p.x = r.von.x + (r.nach.x - r.von.x) * k; this.p.z = r.von.z + (r.nach.z - r.von.z) * k; if (k >= 1) { this.rollFahrt = null; this.kaufhausStock(this.kaufhausAktuell + r.richtung, r.richtung > 0 ? 'hoch' : 'runter'); } }
  };
  P.rolltreppeFahren = function (pkt) { if (this.rollFahrt) return; const i = this.innen; this.rollenZahl = (this.rollenZahl || 0) + 1; this.rollFahrt = { richtung: pkt.richtung, t: 0, von: { x: pkt.x, z: pkt.z }, nach: { x: pkt.x, z: pkt.richtung > 0 ? 1.4 : 7.6 } }; };

  // ================= C) RIESENHAUS =================
  P.hausStockWechsel = function (n, an) {
    const h = this.meinHaus?.(); if (!h) return; if (this.wo === 'innen') this.raus();
    this.hausStock = n;
    if (n === 0) this.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } });
    else { const name = { de: n < 0 ? tx('garage') : n + '. Stock', en: n < 0 ? 'Garage' : 'Floor ' + n, ar: n < 0 ? T.ar.garage : T.ar.stock + ' ' + n };
      this.betreten({ id: 'haus8', haus8: n, x: h.x, z: h.z, nx: h.nx, nz: h.nz, def: { id: 'haus8', welt8: 'haus8', stock: n, name, icon: '🏠', farbe: this.sp.farbe, raum: [24, 18] } }); }
    const i = this.innen; if (an === 'lift' && i.lift8) { this.p.x = i.lift8.position.x + 1.6 * Math.sin(i.lift8.rotation.y); this.p.z = i.lift8.position.z + 1.6 * Math.cos(i.lift8.rotation.y); this.p.rot = i.lift8.rotation.y; this.kam.yaw = this.p.rot; liftTuerenSetzen(i.lift8, 0); i.liftOeffnen = 0; }
  };
  P.hausLiftEinbauen = function (innen, x, z, rot) {
    const lift = liftModell(); lift.position.set(x, 0, z); lift.rotation.y = rot; innen.scene.add(lift); innen.lift8 = lift; innen.block(x, z, Math.abs(Math.sin(rot)) > 0.5 ? 0.6 : 2.8, Math.abs(Math.sin(rot)) > 0.5 ? 2.8 : 0.6);
    innen.punkte.push({ x: x + Math.sin(rot) * 1.8, z: z + Math.cos(rot) * 1.8, r: 1.5, w7: 'hauslift8' });
  };
  // Tür in einer Innenwand: Drehtür, blockiert wenn zu
  P.tuer8 = function (innen, x, z, rot, name) {
    const g = new THREE.Group(); const blatt = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.08), mat('#a0522d')); blatt.position.set(0.7, 1.15, 0); g.add(blatt);
    const griff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#ffd23f', { m: 0.8 })); griff.position.set(1.25, 1.05, 0.07); g.add(griff);
    g.position.set(x - 0.7 * Math.cos(rot), 0, z + 0.7 * Math.sin(rot)); g.rotation.y = rot; innen.scene.add(g);
    const block = Math.abs(Math.sin(rot)) > 0.5 ? [x - 0.1, z - 0.7, x + 0.1, z + 0.7] : [x - 0.7, z - 0.1, x + 0.7, z + 0.1];
    const t = { g, rot, zu: true, block, name }; innen.hindernisse.push(block); (innen.tueren8 ||= []).push(t);
    innen.punkte.push({ x: x + (Math.abs(Math.sin(rot)) > 0.5 ? 0.9 : 0), z: z + (Math.abs(Math.sin(rot)) > 0.5 ? 0 : 0.9), r: 1.3, w7: 'tuer8', tuer: t });
    return t;
  };
  P.tuerUmschalten = function (t) { const i = this.innen; t.zu = !t.zu; t.g.rotation.y = t.rot + (t.zu ? 0 : -Math.PI / 2); if (t.zu) i.hindernisse.push(t.block); else i.hindernisse = i.hindernisse.filter(h => h !== t.block); SFX.tuer?.(); this.tuerZahl = (this.tuerZahl || 0) + 1; };
  P.lichtUmschalten = function (pkt) { const L = pkt.licht; L.an = !L.an; for (const x of L.lampen) { x.l.intensity = L.an ? 1.4 : 0; x.k.material.emissiveIntensity = L.an ? 1 : 0; } SFX.klick?.(); this.lichtZahl = (this.lichtZahl || 0) + 1; };
  const wand = (innen, x, z, w, d, farbe = '#efe6d8') => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d), mat(farbe)); m.position.set(x, 1.6, z); m.receiveShadow = true; innen.scene.add(m); innen.block(x, z, w, d); };
  const sitz = (innen, art, x, z, px, pz, rot, h, r = 1.1) => innen.punkte.push({ x, z, r, sitz: art, px, pz, rot, h, moebel8: true });
  const schalter = (innen, x, z, lampen, name) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.04), mat('#fff')); s.position.set(x, 1.3, z); innen.scene.add(s); innen.punkte.push({ x, z: z + (z < 0 ? 0.8 : -0.8), r: 1.0, w7: 'licht8', licht: { an: true, lampen, name } }); };
  P.hausStockBauen = function (innen, n) {
    const sc = innen.scene, W = innen.W, D = innen.D; this.hausStock = n;
    // Lift vorne rechts (an der rechten Wand)
    this.hausLiftEinbauen(innen, W / 2 - 0.35, D / 2 - 3, -Math.PI / 2);
    const zim = innen.zimmer8 = [];
    if (n === 1) {
      // Innenwand bei x=2 mit Tür, links Schlafzimmer, rechts Bad
      wand(innen, 2, -D / 2 + 4, 0.2, 8); wand(innen, 2, D / 2 - 6.2, 0.2, 4.4); this.tuer8(innen, 2, 0.75, Math.PI / 2, 'bad');
      const l1 = [lampe(sc, -5, -3)], l2 = [lampe(sc, 7, -3)]; schalter(innen, -0.2, D / 2 - 0.15, l1, 'schlafzimmer'); schalter(innen, 2.2, 1.9, l2, 'bad');
      setz(sc, teppich(4, 3), -5, -3).position.y = 0.02;
      setz(sc, bett('#7d3c98'), -W / 2 + 1.6, -D / 2 + 1.6); innen.block(-W / 2 + 1.6, -D / 2 + 1.6, 1.7, 2.3); sitz(innen, 'liegen', -W / 2 + 3.2, -D / 2 + 2.2, -W / 2 + 1.6, -D / 2 + 1.6, 0, 0.55, 1.3);
      setz(sc, nachttisch(), -W / 2 + 3.1, -D / 2 + 0.5); setz(sc, regal(), -3, -D / 2 + 0.25); innen.block(-3, -D / 2 + 0.25, 1.7, 0.45); setz(sc, stehlampe(true), -W / 2 + 0.5, -D / 2 + 3.4);
      setz(sc, sessel('#c0392b'), -W / 2 + 1.2, 2.5, Math.PI / 2); innen.block(-W / 2 + 1.2, 2.5, 0.9, 0.9); sitz(innen, 'sitzen', -W / 2 + 2.3, 2.5, -W / 2 + 1.2, 2.5, Math.PI / 2, 0.47);
      const wb = wandbild(); wb.position.set(-5, 1.9, -D / 2 + 0.06); sc.add(wb); setz(sc, pflanze(), 0.9, -D / 2 + 0.6);
      // Bad: Fliesen, Badewanne, WC, Lavabo, Spiegel
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - 2.2, D - 0.2), mat('#d6eaf8')); fl.rotation.x = -Math.PI / 2; fl.position.set(2 + (W / 2 - 2) / 2, 0.015, 0); sc.add(fl);
      const wanne = new THREE.Group(); const w0 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.9), mat('#ffffff', { r: 0.2 })); w0.position.y = 0.3; wanne.add(w0); const wasser = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.7), new THREE.MeshStandardMaterial({ color: '#7fc8ff', transparent: true, opacity: 0.7 })); wasser.position.y = 0.55; wanne.add(wasser);
      setz(sc, wanne, W / 2 - 1.2, -D / 2 + 1.0); innen.block(W / 2 - 1.2, -D / 2 + 1.0, 1.8, 0.9); sitz(innen, 'liegen', W / 2 - 2.8, -D / 2 + 1.6, W / 2 - 1.2, -D / 2 + 1.0, 0, 0.35, 1.3);
      const wc = new THREE.Group(); const sch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.42, 16), mat('#fff')); sch.position.y = 0.21; wc.add(sch); const tank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.18), mat('#fff')); tank.position.set(0, 0.55, -0.22); wc.add(tank);
      setz(sc, wc, 5, -D / 2 + 0.5); innen.block(5, -D / 2 + 0.5, 0.5, 0.6); sitz(innen, 'sitzen', 5, -D / 2 + 1.6, 5, -D / 2 + 0.6, 0, 0.42, 0.9);
      const lav = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 0.5), mat('#fff')); lav.position.set(W / 2 - 0.4, 0.85, -1.5); sc.add(lav); innen.block(W / 2 - 0.4, -1.5, 0.5, 0.8);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshStandardMaterial({ color: '#dfefff', metalness: 0.9, roughness: 0.05 })); sp.position.set(W / 2 - 0.06, 1.6, -1.5); sp.rotation.y = -Math.PI / 2; sc.add(sp);
      zim.push('schlafzimmer', 'bad');
    } else if (n === 2) {
      // Innenwand bei x=0: links Küche + Esszimmer, rechts Spielzimmer
      wand(innen, 0, -D / 2 + 4, 0.2, 8); wand(innen, 0, D / 2 - 6.2, 0.2, 4.4); this.tuer8(innen, 0, 0.75, Math.PI / 2, 'spielzimmer');
      const l1 = [lampe(sc, -6, -3), lampe(sc, -6, 4)], l2 = [lampe(sc, 6, -2)]; schalter(innen, -1.5, D / 2 - 0.15, l1, 'kueche'); schalter(innen, 0.2, 1.9, l2, 'spielzimmer');
      // Küchenzeile: Unterschränke, Herd, Spüle, Kühlschrank
      for (let i = 0; i < 6; i++) { const x = -W / 2 + 0.9 + i * 0.95; const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.65), mat(i === 2 ? '#2c3e50' : '#f5f0e6')); s.position.set(x, 0.45, -D / 2 + 0.4); sc.add(s);
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.68), mat('#7f8c8d', { m: 0.3 })); p.position.set(x, 0.92, -D / 2 + 0.4); sc.add(p); }
      innen.block(-W / 2 + 3.3, -D / 2 + 0.4, 5.8, 0.7);
      for (const [dx, dz] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), mat('#111')); pl.position.set(-W / 2 + 0.9 + 2 * 0.95 + dx, 0.96, -D / 2 + 0.4 + dz); sc.add(pl); }
      const kuehl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.7), mat('#ecf0f1', { m: 0.5, r: 0.3 })); kuehl.position.set(-W / 2 + 0.9 + 6 * 0.95, 1.0, -D / 2 + 0.4); sc.add(kuehl); innen.block(-W / 2 + 0.9 + 6 * 0.95, -D / 2 + 0.4, 0.9, 0.7);
      setz(sc, esstisch(), -6, 3); innen.block(-6, 3, 1.8, 1.0);
      for (const [sx, sz, r] of [[-6.6, 2.2, 0], [-5.4, 2.2, 0], [-6.6, 3.8, Math.PI], [-5.4, 3.8, Math.PI]]) { setz(sc, stuhl('#b85c38'), sx, sz, r); sitz(innen, 'sitzen', sx, sz + (r ? 1 : -1), sx, sz, r, 0.47, 0.6); }
      // Spielzimmer: Sofa, Fernseher, Sessel, Teppich, Bauklötze
      setz(sc, teppich(4.4, 3), 6, 1).position.y = 0.02;
      setz(sc, sofa('#16a085'), 6, D / 2 - 0.7, Math.PI); innen.block(6, D / 2 - 0.7, 2.4, 0.9); sitz(innen, 'sitzen', 6, D / 2 - 1.9, 6.68, D / 2 - 0.8, Math.PI, 0.44, 1.3);
      const tv = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.08), mat('#111')); tv.position.set(6, 1.7, -D / 2 + 0.1); sc.add(tv); const bild = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.15), new THREE.MeshBasicMaterial({ color: '#3fa7ff' })); bild.position.set(6, 1.7, -D / 2 + 0.15); sc.add(bild);
      setz(sc, couchtisch(), 6, 3.4); innen.block(6, 3.4, 1.2, 0.6); setz(sc, sessel('#f39c12'), W / 2 - 1, -2, -Math.PI / 2); innen.block(W / 2 - 1, -2, 0.9, 0.9); sitz(innen, 'sitzen', W / 2 - 2.1, -2, W / 2 - 1, -2, -Math.PI / 2, 0.47);
      ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'].forEach((c, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat(c)); b.position.set(3 + i * 0.45, 0.2 + (i === 3 ? 0.4 : 0), -1 + (i === 3 ? 0 : 0)); if (i === 3) b.position.x = 3.6; sc.add(b); });
      setz(sc, pflanze(), -0.8, -D / 2 + 0.6); setz(sc, pflanze(), W / 2 - 0.6, -D / 2 + 0.6);
      zim.push('kueche', 'spielzimmer');
    } else {
      // Garage: grauer Boden, Garagentor, eigene Autos, Werkbank
      const b = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, D - 0.2), mat('#8a9099')); b.rotation.x = -Math.PI / 2; b.position.y = 0.015; sc.add(b);
      const tor = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 0.15), mat('#d0d5db', { m: 0.5 })); tor.position.set(0, 1.5, -D / 2 + 0.1); sc.add(tor);
      for (let k = 0; k < 8; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(8, 0.04, 0.17), mat('#aeb4bb')); r.position.set(0, 0.2 + k * 0.37, -D / 2 + 0.12); sc.add(r); }
      const autos = (this.stand.autos || []).slice(0, 3); innen.garageAutos = autos.length;
      autos.forEach((a, i) => { try { const m = autoModell(a.art || 'kleinwagen', a.farbe || '#e74c3c'); m.position.set(-6 + i * 6, 0, -2); sc.add(m); innen.block(-6 + i * 6, -2, 2.2, 4.6); } catch {} const strich = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 5.4), mat('#f1c40f')); strich.rotation.x = -Math.PI / 2; strich.position.set(-3 + i * 6, 0.02, -2); sc.add(strich); });
      const wb2 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 0.8), mat('#8b6a4a')); wb2.position.set(-W / 2 + 2, 0.45, D / 2 - 2.5); sc.add(wb2); innen.block(-W / 2 + 2, D / 2 - 2.5, 3, 0.8);
      const l = [lampe(sc, -5, 0), lampe(sc, 5, 0)]; schalter(innen, -1.6, D / 2 - 0.15, l, 'garage'); zim.push('garage');
    }
    const s = innen.schild(`🏠 ${n < 0 ? tx('garage') : n + '. ' + tx('stock') + ' · ' + tx('h' + n)}`, '', this.sp.farbe || '#2980b9', 5, 0.8); s.position.set(-3, 3.2, -D / 2 + 0.12); sc.add(s);
  };

  // ---------- Bau-Hooks ----------
  const altBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    if (o?.def?.welt8 === 'haus8') { this.hausStockBauen(innen, o.def.stock); return; }
    altBau.call(this, innen, o);
    if (o?.kaufhaus8 !== undefined && o.id === 'kaufhaus8') this.kaufhausInnenBau(innen, o);
    if (o?.eigen && innen.moebel8 && this.istRA?.()) { this.hausStock = 0; this.hausLiftEinbauen(innen, -innen.W / 2 + 0.35, innen.D / 2 - 3.2, Math.PI / 2); }
  };
  const altAkt = P.w7InnenAktion;
  P.w7InnenAktion = function (pkt) {
    if (pkt.w7 === 'lift8') return { text: '🛗 ' + tx('lift'), f: () => this.liftPanel(false) };
    if (pkt.w7 === 'hauslift8') return { text: '🛗 ' + tx('haus_lift'), f: () => this.liftPanel(true) };
    if (pkt.w7 === 'rolltreppe8') return { text: (pkt.richtung > 0 ? '⬆️ ' + tx('rolltreppe_hoch') : '⬇️ ' + tx('rolltreppe_runter')), f: () => this.rolltreppeFahren(pkt) };
    if (pkt.w7 === 'tuer8') return { text: '🚪 ' + (pkt.tuer.zu ? tx('tuer_auf') : tx('tuer_zu')), f: () => this.tuerUmschalten(pkt.tuer) };
    if (pkt.w7 === 'licht8') return { text: '💡 ' + (pkt.licht.an ? tx('licht_aus') : tx('licht_an')), f: () => this.lichtUmschalten(pkt) };
    return altAkt.call(this, pkt);
  };
  const altW7Innen = P.w7Innen; P.w7Innen = function (dt) { altW7Innen?.call(this, dt); this.liftUpdate(dt); };
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { this.kaufhausBauen(); } catch (e) { console.warn('kaufhaus', e); } return r; };
  const altWelt = P.w7WeltAktion;
  P.w7WeltAktion = function (pos) {
    const a = altWelt.call(this, pos); if (a) return a;
    const KH = this.kaufhaus; if (KH && Math.hypot(KH.tuer.x - pos.x, KH.tuer.z - pos.z) < 3.5) return { text: '🏬 ' + tx('rein'), f: () => this.kaufhausStock(0) };
    return null;
  };
  // Beim Rausgehen aus Garage/1./2. Stock: normal vor das Haus
  const altRaus = P.raus; P.raus = function (...a) { if (this.innenOrt?.id !== 'haus8' && !this.innenOrt?.eigen) this.hausStock = undefined; return altRaus.apply(this, a); };

  // ================= D) STREICHE MIT LÖCHERN UND MAUERN =================
  CFG.ba8 = Object.assign({ streicheBisPolizei: 3 }, CFG.ba8 || {});
  P.streichZaehlen = function () {
    this.streiche8 = (this.streiche8 || 0) + 1;
    if (this.streiche8 >= CFG.ba8.streicheBisPolizei && !this.streichPolizei) { this.streichPolizei = true; setTimeout(() => { sirene(true); setTimeout(() => sirene(false), 3000); const m = tx('streiche_polizei'); sprechblase('🚓 ' + m, 7000); sprich(null, m); }, 2000); }
  };
  // Ins Loch fallen: lustig rutschen, lachend herausklettern, kein sofortiger Polizeiruf
  P.lochFallen = function (n) {
    this.lochFall = { n, t: 0, y0: n.obj.position.y }; n.pause = 6; this.lochGefallen = (this.lochGefallen || 0) + 1;
    const pos = n.obj.position; this.npcSagt?.(pos, '😆 ' + tx('hihi'));
    this.streichZaehlen();
  };
  // Sobald die Figur ganz herausgeklettert ist, lacht sie
  const altFallUpd = P.w7LochFallUpdate; P.w7LochFallUpdate = function (dt) { const vor = this.lochFall; altFallUpd.call(this, dt); if (vor && !this.lochFall) this.npcSagt(vor.n.obj.position, '😄 ' + tx('raus_lachen')); };
  P.npcSagt = function (pos, text) { if (this.wo !== 'welt') return; if (Math.hypot(pos.x - this.p.x, pos.z - this.p.z) > 40) return; sprechblase(text, 3500); this.npcGesagt = (this.npcGesagt || []).concat(text).slice(-6); };
  // Mauer im Weg: Leute bleiben stehen, sind genervt und drehen um
  P.mauerCheck = function (dt) {
    const w = this.stand.w7; if (!w || !Object.keys(w.bloecke || {}).length) return; if ((this.mauerT = (this.mauerT || 0) + dt) < 0.4) return; this.mauerT = 0;
    for (const n of this.npc || []) { if (n.auto || !n.obj?.visible || (n.genervtBis || 0) > this.zeit) continue; const p = n.obj.position; const r = n.obj.rotation.y; const vx = p.x + Math.sin(r) * 1.2, vz = p.z + Math.cos(r) * 1.2;
      const k = `${Math.round(vx / BLOCK)},${Math.round(vz / BLOCK)}`; if (w.bloecke[k]?.length) { n.genervtBis = this.zeit + 8; n.pause = 2; n.obj.rotation.y += Math.PI; this.mauerGenervt = (this.mauerGenervt || 0) + 1; this.npcSagt(p, '😤 ' + tx('hey')); setTimeout(() => this.npcSagt(p, '🙄 ' + tx('genervt')), 2200); this.streichZaehlen(); return; } }
  };
  const altW7Welt = P.w7Welt; P.w7Welt = function (dt) { altW7Welt?.call(this, dt); this.mauerCheck(dt); };
  // Polizei-Besuch zu Hause: freundliche Frage, Antwort per Sprache oder grünem Knopf, «Okay, aber mach das nie wieder.»
  const altBau2 = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    if (o?.eigen && this.streichPolizei) this.hackerTuerBald = false; // wie früher: der Streich-Besuch hat Vorrang vor dem Hacker-Klopfen
    altBau2.call(this, innen, o);
    if (o?.eigen && this.streichPolizei) { this.streichPolizei = false; this.streiche8 = 0; setTimeout(() => { if (this.wo === 'innen' && this.innenOrt?.eigen) this.polizeiBesuch8(); }, 2000); }
  };
  P.polizeiBesuch8 = async function () {
    SFX.tuer?.(); setTimeout(() => SFX.tuer?.(), 350); const name = this.spielerName(this.sp); this.besuchLaeuft = true;
    const pol = el('div', { class: 'info-zeile tuer-pol', id: 'besuch-pol' }), du = el('div', { class: 'info-zeile tuer-du', id: 'besuch-du' }), reihe = el('div', { class: 'knopf-reihe', id: 'besuch-knoepfe' });
    panel('🚪👮 ' + (getLang() === 'en' ? 'Police at the door' : getLang() === 'ar' ? 'الشرطة عند الباب' : 'Polizei an der Tür'), el('div', { class: 'tuer-gespraech' }, el('div', { style: 'font-size:60px;text-align:center' }, '👮🙂'), pol, du, reihe));
    const sagt = async k => { const s = tx(k, { n: name }); pol.textContent = '👮 ' + s; await sprichRolle(s, POL, getLang()); };
    await sagt('pol_frage');
    const antwort = await new Promise(res => { let fertig = false; const ok = x => { if (fertig || !(x || '').trim()) return; fertig = true; du.textContent = '🗣️ ' + x; reihe.replaceChildren(); res(x); };
      reihe.replaceChildren(Object.assign(knopf('💚 ' + tx('helfen'), () => ok(tx('helfen')), 'gruen bank-gross'), { id: 'besuch-helfen' }), Object.assign(knopf('🙏 ' + tx('sorry'), () => ok(tx('sorry')), ''), { id: 'besuch-sorry' }));
      // Bauauftrag 11: Mikrofon nur auf Knopfdruck
      if (kannHoeren()) { const m = knopf('🎤', async () => { if (fertig || m.classList.contains('hoert')) return; m.classList.add('hoert'); const x = await hoere(z => { if (!fertig) du.textContent = '🗣️ ' + z; }); m.classList.remove('hoert'); if (x) ok(x); }, 'gruen gross-mic'); m.id = 'besuch-mic'; reihe.prepend(m); } });
    this.besuchAntwort = antwort; await sagt('pol_ok'); this.besuchFertig = (this.besuchFertig || 0) + 1; this.besuchLaeuft = false;
    reihe.replaceChildren(Object.assign(knopf('👍 OK', () => schliessePanel(), 'gruen'), { id: 'besuch-ok' }));
  };
  // Alles wegmachen: alle Löcher und Mauern weg
  P.allesWegmachen = function () { const w = this.stand.w7; if (!w) return; w.bloecke = {}; w.loecher = {}; this.w7BloeckeZeichnen(); this.speichern?.(); SFX.klick?.(); toast('🧹 ' + tx('weg_ok'), 2500); this.allesWegZahl = (this.allesWegZahl || 0) + 1; };
  const altBauStart = P.stadtBauStart;
  P.stadtBauStart = function () { altBauStart.call(this); const kn = $('sbau-knoepfe'); if (kn && !$('sb-alles-weg')) { const b = el('button', { class: 'aktion-knopf rot', id: 'sb-alles-weg' }, '🧹 ' + tx('alles_weg')); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.allesWegmachen(); }); kn.append(b); } };
}

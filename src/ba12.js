// Bauauftrag 12 (26.12.2026) – Wünsche von Ryan und Adam. Etappe 1:
// A) Mikrofon: einmal antippen (ki.js), Rayan fragt «Was möchtest du?», kindgerechte Meldung, wenn das Mikrofon nicht geht.
// B) Höhle mit Gold und Diamanten (Adam): begehbar, Fels, Licht, glitzernde Adern. Mit den Händen einsammeln
//    (hingehen + antippen → die Figur greift zu). Diamanten machen stärker: schneller laufen, höher springen, Kräfte länger.
// E) Erster Start: «Hallo, ich bin Rayan, dein Helfer. Ich bin immer da, wenn du etwas brauchst.»
// Grundregeln: keine Waffen, nichts Gruseliges (die Höhle ist hell beleuchtet), keine echten Marken.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, toast, sprechblase } from './ui.js';
import { SFX, sprich, sprichUndWarte } from './sound.js';
import { HOER } from './ki.js';
import { schildTextur } from './textures.js';

export const T12 = {
  de: { hoehle: 'Diamanten-Höhle', rein: 'In die Höhle', willkommen: 'Willkommen in der Diamanten-Höhle! Geh zu Gold oder Diamanten und tippe – dann greifst du zu.',
    gold_nehmen: 'Gold nehmen', diamant_nehmen: 'Diamant nehmen', gold_hast: 'Gold! Du hast jetzt {n} Gold.', diamant_hast: 'Ein Diamant! Du wirst stärker. Diamanten: {n}.',
    staerke: 'Stärke', alles_leer: 'Alles eingesammelt! Komm später wieder, dann glitzert es neu.', raus: 'Aus der Höhle', was: 'Was möchtest du?' },
  en: { hoehle: 'Diamond cave', rein: 'Into the cave', willkommen: 'Welcome to the diamond cave! Walk to gold or diamonds and tap – then you grab them.',
    gold_nehmen: 'Take gold', diamant_nehmen: 'Take diamond', gold_hast: 'Gold! You now have {n} gold.', diamant_hast: 'A diamond! You get stronger. Diamonds: {n}.',
    staerke: 'Strength', alles_leer: 'You collected everything! Come back later and it sparkles again.', raus: 'Out of the cave', was: 'What would you like?' },
  ar: { hoehle: 'كهف الألماس', rein: 'ادخل الكهف', willkommen: 'أهلاً في كهف الألماس! امشِ إلى الذهب أو الألماس واضغط – فتمسكه بيدك.',
    gold_nehmen: 'خذ الذهب', diamant_nehmen: 'خذ الألماسة', gold_hast: 'ذهب! عندك الآن {n} ذهب.', diamant_hast: 'ألماسة! أصبحت أقوى. الألماس: {n}.',
    staerke: 'القوة', alles_leer: 'جمعت كل شيء! عد لاحقاً وسيلمع من جديد.', raus: 'اخرج من الكهف', was: 'ماذا تريد؟' }
};
export const t12 = (k, v = {}) => String((T12[getLang()] || T12.de)[k] ?? T12.de[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

// Stärke durch Diamanten: +6 % je Diamant, höchstens +80 %
export const staerkeFaktor = (dia) => 1 + Math.min(0.8, (dia || 0) * 0.06);


// 12.1 (Ryan steckte in einer «braunen Box»): Grosse Bauten brauchen einen GANZ freien Platz – der ganze Kreis frei,
// weit weg von der Figur, von Türen/Läden und voneinander. Früher reichte 1,5 m Platz → der Fels-Hügel konnte auf der Figur landen.
export function grosserPlatz(g, x0, z0, r, meiden = []) {
  const frei = (x, z) => g.stadt.frei(x, z);
  const ok = (x, z) => { if (!frei(x, z)) return false;
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; if (!frei(x + Math.cos(a) * r, z + Math.sin(a) * r) || !frei(x + Math.cos(a) * r * 0.55, z + Math.sin(a) * r * 0.55)) return false; }
    if (Math.hypot(x - g.p.x, z - g.p.z) < r + 14) return false;
    for (const o of g.orte || []) if (Math.hypot(x - o.x, z - o.z) < r + 8) return false;
    for (const m of meiden) if (m && Math.hypot(x - m.x, z - m.z) < r + (m.r || 0) + 8) return false;
    return true; };
  for (let rr = 0; rr < 260; rr += 4) for (let a = 0; a < 6.283; a += Math.max(0.12, 4 / Math.max(rr, 4))) { const x = x0 + Math.cos(a) * rr, z = z0 + Math.sin(a) * rr; if (ok(x, z)) return { x, z }; }
  return null;
}
// Steht die Figur irgendwo eingeschlossen (in Fels, Haus, Neubau)? → an den nächsten freien Platz
export function befreien(g) {
  if (g.wo !== 'welt' || g.imAuto || !g.stadt) return false; const { x, z } = g.p;
  const eng = !g.stadt.frei(x, z) || [0, 1, 2, 3].every(k => !g.stadt.frei(x + Math.cos(k * 1.571) * 1.2, z + Math.sin(k * 1.571) * 1.2));
  if (!eng) return false; const f = g.freierPlatz(x, z); if (!f) return false; g.p.x = f.x; g.p.z = f.z; g.fig?.group.position.set(f.x, g.p.y || 0, f.z); g.ba12Befreit = (g.ba12Befreit || 0) + 1; return true;
}

export function ba12Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  let B0 = null; // Grundwerte (erst nach dem Laden der Konfiguration bekannt), damit die Stärke nie doppelt zählt
  const st12 = g => (g.stand.ba12 ||= { gold: 0, diamanten: 0, hallo: false });

  // ================= A) Mikrofon-Hilfen =================
  HOER.frage = async () => { sprechblase('🎤 ' + t12('was'), 2500); await sprichUndWarte('was_moechtest', 2600); };
  HOER.melde = (m) => { toast('🎤 ' + m, 5000); sprechblase('🎤 ' + m, 6000); sprich(null, m); };
  HOER.gehoert = (text) => { toast('🗣️ «' + text + '»', 3500); };   // 12.3: immer sichtbar, was das Mikrofon verstanden hat

  // ================= E) Begrüssung beim allerersten Start =================
  P.ba12Begruessung = function () {
    const s = st12(this); if (s.hallo) return false; s.hallo = true; this.speichern?.();
    const m = CFG.rayan?.saetze?.hallo_erst?.[getLang()] || CFG.rayan?.saetze?.hallo_erst?.de; sprich('hallo_erst'); if (m) sprechblase(m, 7000); return true;
  };

  // ================= B) Stärke =================
  P.ba12Staerke = function () {
    if (!B0 && CFG.bewegung?.laufen) B0 = { ...CFG.bewegung }; if (!B0) return 1;
    const f = staerkeFaktor(st12(this).diamanten);
    CFG.bewegung.laufen = B0.laufen * f; CFG.bewegung.sprint = (B0.sprint || B0.laufen) * f; CFG.bewegung.laufenInnen = B0.laufenInnen * f; CFG.bewegung.sprungHoehe = B0.sprungHoehe * f;
    if (CFG.ba10) CFG.ba10.kraftMinuten = 15 * f;
    this.ba12Hud(); return f;
  };
  P.ba12Hud = function () {
    const s = st12(this); if (!s.gold && !s.diamanten) { $('ba12-schatz')?.remove(); return; }
    let d = $('ba12-schatz'); if (!d) { d = el('div', { class: 'ba12-schatz', id: 'ba12-schatz' }); $('hud')?.append(d); }
    d.textContent = `🪙 ${s.gold}  💎 ${s.diamanten}  💪 ${Math.round(staerkeFaktor(s.diamanten) * 100)}%`;
  };

  // ================= B) Höhleneingang in der Stadt =================
  const felsMat = () => new THREE.MeshStandardMaterial({ color: '#6f6356', roughness: 0.95, flatShading: true });
  function felsBrocken(r, detail = 1) { const g = new THREE.IcosahedronGeometry(r, detail); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.78 + Math.random() * 0.4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return new THREE.Mesh(g, felsMat()); }
  P.ba12HoehleBauen = function () {
    if (this.ba12Hoehle || !this.stadt?.d || !this.freierPlatz) return; const P0 = this.stadt.d.platz || { x: 0, z: 0 };
    const R = 7; const f = grosserPlatz(this, P0.x - 45, P0.z + 35, R + 3, [this.ba12Flughafen && { x: this.ba12Flughafen.x, z: this.ba12Flughafen.z, r: 22 }]); if (!f) return;
    const gr = new THREE.Group();
    const berg = felsBrocken(R, 2); berg.scale.set(1, 0.75, 1); berg.position.y = R * 0.35; berg.castShadow = berg.receiveShadow = true; gr.add(berg);
    for (let i = 0; i < 7; i++) { const b = felsBrocken(1.2 + Math.random() * 1.6); const a = i / 7 * 6.28; b.position.set(Math.cos(a) * (R + 0.6), 0.6, Math.sin(a) * (R + 0.6)); b.castShadow = true; gr.add(b); }
    // dunkler Eingang mit Holzbalken und warmem Licht
    const loch = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#120d0a' })); loch.position.set(0, 0.02, R - 0.5); gr.add(loch);
    const holz = new THREE.MeshStandardMaterial({ color: '#7a4f2a', roughness: 0.8 });
    for (const x of [-2.1, 2.1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3, 0.35), holz); p.position.set(x, 1.5, R - 0.35); gr.add(p); }
    const quer = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 0.4), holz); quer.position.set(0, 3, R - 0.35); gr.add(quer);
    const lampe = new THREE.PointLight('#ffc070', 3, 9); lampe.position.set(0, 2.6, R + 0.6); gr.add(lampe);
    for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshStandardMaterial({ color: i % 2 ? '#bff4ff' : '#ffd34d', emissive: i % 2 ? '#3fd0ff' : '#ffb100', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.2 })); k.position.set(-2.6 + i * 1.05, 3.6 + (i % 2) * 0.3, R - 0.7); gr.add(k); }
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.1), new THREE.MeshBasicMaterial({ map: schildTextur(t12('hoehle'), '💎', '#3b2a1a'), transparent: true })); schild.position.set(0, 4.3, R - 0.15); gr.add(schild);
    const rot = Math.atan2(P0.x - f.x, P0.z - f.z); gr.rotation.y = rot; gr.position.set(f.x, 0, f.z); this.welt.add(gr);
    const nx = Math.sin(rot), nz = Math.cos(rot);
    this.ba12Hoehle = { gr, x: f.x, z: f.z, rot, nx, nz, tuer: { x: f.x + nx * (R + 1.6), z: f.z + nz * (R + 1.6) } };
    const H = this.ba12Hoehle, alt = this.stadt.frei.bind(this.stadt); this.stadt.frei = (px, pz) => Math.hypot(px - H.x, pz - H.z) < R + 0.8 ? false : alt(px, pz);
  };
  P.ba12HoehleRein = function () {
    const H = this.ba12Hoehle; if (!H) return;
    this.betreten({ id: 'hoehle12', x: H.tuer.x, z: H.tuer.z, nx: H.nx, nz: H.nz, def: { id: 'hoehle12', welt8: 'hoehle12', name: { de: T12.de.hoehle, en: T12.en.hoehle, ar: T12.ar.hoehle }, icon: '💎', raum: [34, 46] } });
  };

  // ================= B) Die Höhle innen =================
  const altW8 = P.welt8Bauen;
  P.welt8Bauen = function (innen, def) {
    if (def?.welt8 !== 'hoehle12') return altW8.apply(this, arguments);
    const sc = innen.scene, W = innen.W, D = innen.D;
    for (const ch of [...sc.children]) if (ch.isMesh || ch.isLight) sc.remove(ch);
    sc.background = new THREE.Color('#0d0a08'); sc.fog = new THREE.Fog('#0d0a08', 14, 46);
    sc.add(new THREE.HemisphereLight('#c8b8a0', '#2a1d12', 0.55)); sc.add(new THREE.AmbientLight('#ffffff', 0.18));
    innen.welt8 = { art: 'hoehle12', wesen: [], kisten: [], deko: [], glitzer: [], schaetze: [] };
    // Boden: unebener Fels
    const bg = new THREE.PlaneGeometry(W + 4, D + 4, 40, 50); const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) bp.setZ(i, Math.random() * 0.12); bg.computeVertexNormals();
    const boden = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: '#5b4f44', roughness: 1, flatShading: true })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; sc.add(boden);
    // Wände und Decke aus vielen Felsbrocken
    // Felswände knapp ausserhalb der Raumgrenze (die Grenze selbst ist die «Wand» für die Kamera) – 12.1
    const wand = (x, z, r) => { const b = felsBrocken(r); b.position.set(x, r * 0.6, z); b.scale.y = 1.6; b.userData.kamOffen = true; sc.add(b); };
    for (let z = -D / 2; z <= D / 2; z += 2.6) { wand(-W / 2 - 2.3, z, 2.4 + Math.random()); wand(W / 2 + 2.3, z, 2.4 + Math.random()); }
    for (let x = -W / 2; x <= W / 2; x += 2.6) { wand(x, -D / 2 - 2.3, 2.4 + Math.random()); if (Math.abs(x) > 3) wand(x, D / 2 + 2.3, 2.4 + Math.random()); }
    const decke = new THREE.Mesh(new THREE.PlaneGeometry(W + 6, D + 6, 30, 30), new THREE.MeshStandardMaterial({ color: '#3d342c', roughness: 1, flatShading: true, side: THREE.DoubleSide }));
    const dp = decke.geometry.attributes.position; for (let i = 0; i < dp.count; i++) dp.setZ(i, -Math.random() * 1.6); decke.geometry.computeVertexNormals(); decke.rotation.x = Math.PI / 2; decke.position.y = 8.5; sc.add(decke);
    // Tropfsteine (von oben und unten) und Felsen im Raum (man läuft drum herum)
    const stein = new THREE.MeshStandardMaterial({ color: '#8a7b6a', roughness: 0.9, flatShading: true });
    for (let i = 0; i < 40; i++) { const h = 0.8 + Math.random() * 2.4; const c = new THREE.Mesh(new THREE.ConeGeometry(0.15 + Math.random() * 0.35, h, 7), stein); c.rotation.x = Math.PI; c.position.set((Math.random() - 0.5) * W, 8.2 - h / 2, (Math.random() - 0.5) * D); sc.add(c); }
    const felsen = [[-8, -6], [7, -12], [-6, -16], [9, 2], [-10, 8], [3, -4]];
    for (const [x, z] of felsen) { const b = felsBrocken(1.2 + Math.random() * 0.6); b.position.set(x, 0.7, z); b.castShadow = true; sc.add(b); innen.block(x, z, 2, 2);
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.4, 7), stein); s.position.set(x + 1.5, 0.7, z + 0.8); sc.add(s); }
    // Laternen an den Wänden: warmes Licht (hell genug, nichts Gruseliges)
    const lMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 1.2 });
    for (const [x, z] of [[-W / 2 + 1.2, 12], [W / 2 - 1.2, 4], [-W / 2 + 1.2, -6], [W / 2 - 1.2, -16], [0, -D / 2 + 1.4], [-W / 2 + 1.2, -18], [W / 2 - 1.2, 16]]) {
      const l = new THREE.PointLight('#ffbf70', 9, 18, 1.6); l.position.set(x, 3.2, z); sc.add(l); const g = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), lMat); g.position.copy(l.position); sc.add(g); }
    // glitzernde Gold- und Diamant-Adern in den Wänden
    const goldMat = new THREE.MeshStandardMaterial({ color: '#ffcf3f', metalness: 1, roughness: 0.25, emissive: '#8a5a00', emissiveIntensity: 0.35 });
    const diaMat = new THREE.MeshStandardMaterial({ color: '#dff8ff', metalness: 0.3, roughness: 0.05, emissive: '#36c9ff', emissiveIntensity: 0.7, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 26; i++) { const seite = i % 2 ? 1 : -1, z = -D / 2 + 2 + Math.random() * (D - 6), y = 0.8 + Math.random() * 4.5; const ader = new THREE.Group();
      for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(i % 3 === 0 ? new THREE.OctahedronGeometry(0.12 + Math.random() * 0.1) : new THREE.DodecahedronGeometry(0.1 + Math.random() * 0.08), i % 3 === 0 ? diaMat : goldMat); m.position.set(0, k * 0.22 + Math.random() * 0.1, (Math.random() - 0.5) * 0.6); ader.add(m); }
      ader.position.set(seite * (W / 2 - 0.4), y, z); ader.rotation.z = seite * 0.5; sc.add(ader); innen.welt8.glitzer.push(ader); }
    // Funkeln (kleine Lichtpunkte)
    const fp = []; for (let i = 0; i < 160; i++) fp.push((Math.random() - 0.5) * W, Math.random() * 7, (Math.random() - 0.5) * D);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    const funken = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#fff3c4', size: 0.09, transparent: true, opacity: 0.8 })); sc.add(funken); innen.welt8.funken = funken;
    // Ein unterirdischer See mit blauem Leuchten
    const see = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshStandardMaterial({ color: '#1f6f9a', emissive: '#0f5f8a', emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.4 })); see.rotation.x = -Math.PI / 2; see.position.set(8, 0.05, -18); sc.add(see); innen.block(8, -18, 7, 7);
    const sl = new THREE.PointLight('#4fd2ff', 4, 12); sl.position.set(8, 1.5, -18); sc.add(sl);
    this.ba12SchaetzeVerteilen(innen);
    innen.start.set(0, 0, D / 2 - 3); this.welt8Knopf(true);
    setTimeout(() => { if (this.innen === innen) { sprechblase('💎 ' + t12('willkommen'), 6000); sprich(null, t12('willkommen')); } }, 500);
    this.ba12Besuche = (this.ba12Besuche || 0) + 1;
  };
  // Einsammelbare Schätze: Goldklumpen und Diamanten (bei jedem Besuch neu)
  P.ba12SchaetzeVerteilen = function (innen) {
    const sc = innen.scene, W = innen.W, D = innen.D; const S = innen.welt8.schaetze;
    const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd24a', metalness: 1, roughness: 0.22, emissive: '#7a4f00', emissiveIntensity: 0.4 });
    const diaMat = new THREE.MeshStandardMaterial({ color: '#e8fbff', metalness: 0.2, roughness: 0.02, emissive: '#3fd0ff', emissiveIntensity: 0.9, transparent: true, opacity: 0.9 });
    const plaetze = [];
    const frei = (x, z) => innen.frei(x, z) && innen.frei(x + 0.6, z) && innen.frei(x - 0.6, z) && plaetze.every(([a, b]) => Math.hypot(a - x, b - z) > 2.2) && Math.hypot(x, z - (D / 2 - 3)) > 3;
    for (const [art, n] of [['gold', 14], ['diamant', 8]]) for (let i = 0, versuch = 0; i < n && versuch < 400; versuch++) {
      const x = (Math.random() - 0.5) * (W - 4), z = (Math.random() - 0.5) * (D - 6); if (!frei(x, z)) continue; plaetze.push([x, z]); i++;
      const g = new THREE.Group();
      if (art === 'gold') { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + Math.random() * 0.08), goldMat); m.position.set((Math.random() - 0.5) * 0.4, 0.15 + k * 0.08, (Math.random() - 0.5) * 0.4); m.castShadow = true; g.add(m); } }
      else { const kr = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), diaMat); kr.scale.y = 1.5; kr.position.y = 0.6; g.add(kr); const so = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3), new THREE.MeshStandardMaterial({ color: '#6b5d50', roughness: 1, flatShading: true })); so.position.y = 0.12; so.scale.y = 0.5; g.add(so);
        const l = new THREE.PointLight('#7fe3ff', 1.6, 3); l.position.y = 0.9; g.add(l); }
      g.position.set(x, 0, z); sc.add(g);
      const pkt = { x, z, r: 2, welt8: 'h-' + art, art, g, schatz: true }; innen.punkte.push(pkt); S.push(pkt);
    }
  };
  // Zugreifen: die Figur greift mit der Hand, der Schatz fliegt in die Hand und verschwindet
  P.ba12Nehmen = function (pkt) {
    const I = this.innen; if (!pkt || pkt.weg || !I) return false; pkt.weg = true; I.punkte = I.punkte.filter(x => x !== pkt);
    const s = st12(this), f = this.fig, g = pkt.g, start = g.position.clone();
    this.p.rot = Math.atan2(pkt.x - this.p.x, pkt.z - this.p.z);
    (this.ba9Effekte ||= []).push({ t: 0, dauer: 0.7, f: (dt, t) => { const k = Math.min(1, t / 0.7); if (f?.arme) { f.arme[1].rotation.x = -1.5 * Math.sin(k * Math.PI); f.arme[0].rotation.x = -0.6 * Math.sin(k * Math.PI); this.ba12ArmMin = Math.min(this.ba12ArmMin ?? 0, f.arme[1].rotation.x); }
      const hand = new THREE.Vector3(this.p.x + Math.sin(this.p.rot) * 0.45, (this.p.y || 0) + 1.0, this.p.z + Math.cos(this.p.rot) * 0.45); g.position.lerpVectors(start, hand, Math.min(1, k * 1.4)); g.scale.setScalar(Math.max(0.05, 1 - k)); },
      ende: () => { g.parent?.remove(g); if (f?.arme) { f.arme[0].rotation.x = f.arme[1].rotation.x = 0; } } });
    if (pkt.art === 'gold') { s.gold++; this.stand.geld = (this.stand.geld || 0) + 50; SFX.muenze?.(); const m = t12('gold_hast', { n: s.gold }); sprechblase('🪙 ' + m, 2500); sprich(null, m); }
    else { s.diamanten++; SFX.wunsch?.(); this.ba12Staerke(); const m = t12('diamant_hast', { n: s.diamanten }); sprechblase('💎 ' + m, 3200); sprich(null, m); this.ba12Glitzer?.(); }
    this.hudAktualisieren?.(); this.ba12Hud(); this.speichern?.(); this.ba12Gegriffen = (this.ba12Gegriffen || 0) + 1;
    if (!I.welt8?.schaetze?.some(x => !x.weg)) setTimeout(() => { sprechblase('🎉 ' + t12('alles_leer'), 4000); sprich(null, t12('alles_leer')); }, 1500);
    return true;
  };
  P.ba12Glitzer = function () { const sc = this.innen?.scene || this.welt; if (!sc) return; const sp = []; for (let i = 0; i < 40; i++) sp.push(this.p.x, 1, this.p.z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const m = new THREE.PointsMaterial({ color: '#9feaff', size: 0.18, transparent: true }); const pts = new THREE.Points(g, m); sc.add(pts);
    const v = Array.from({ length: 40 }, () => [(Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4]);
    (this.ba9Effekte ||= []).push({ t: 0, dauer: 1.2, f: (dt, t) => { const a = g.attributes.position; for (let i = 0; i < 40; i++) a.setXYZ(i, this.p.x + v[i][0] * t, 1 + v[i][1] * t, this.p.z + v[i][2] * t); a.needsUpdate = true; m.opacity = 1 - t / 1.2; }, ende: () => sc.remove(pts) }); };
  // Antippen direkt auf einen Schatz (zusätzlich zum Aktions-Knopf)
  P.ba12TippAufSchatz = function (ev) {
    if (this.wo !== 'innen' || this.innen?.welt8?.art !== 'hoehle12' || !this.kamera) return false;
    const c = this.renderer.domElement.getBoundingClientRect(); const m = new THREE.Vector2(((ev.clientX - c.left) / c.width) * 2 - 1, -((ev.clientY - c.top) / c.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(m, this.kamera); const S = this.innen.welt8.schaetze.filter(x => !x.weg);
    const hit = ray.intersectObjects(S.map(x => x.g), true)[0]; if (!hit) return false;
    const pkt = S.find(x => { let o = hit.object; while (o) { if (o === x.g) return true; o = o.parent; } return false; });
    if (!pkt) return false; if (Math.hypot(pkt.x - this.p.x, pkt.z - this.p.z) > 3.2) { sprechblase('👣 ' + ({ de: 'Geh noch ein bisschen näher hin!', en: 'Walk a little closer!', ar: 'اقترب قليلاً!' }[getLang()]), 2000); return true; }
    return this.ba12Nehmen(pkt);
  };
  P.ba12HoehleUpdate = function (dt) {
    const W8 = this.innen?.welt8; if (W8?.art !== 'hoehle12') return; this.ba12T = (this.ba12T || 0) + dt;
    for (const s of W8.schaetze) if (!s.weg && s.art === 'diamant') { s.g.children[0].rotation.y += dt * 1.2; s.g.children[0].position.y = 0.6 + Math.sin(this.ba12T * 2 + s.x) * 0.05; }
    if (W8.funken) W8.funken.material.opacity = 0.55 + Math.sin(this.ba12T * 3) * 0.3;
  };

  // ================= Einbau =================
  const altA = P.welt8Aktion;
  P.welt8Aktion = function (pkt) {
    if (pkt?.welt8 === 'h-gold' || pkt?.welt8 === 'h-diamant') { if (pkt.weg) return null; return { text: (pkt.art === 'gold' ? '✋🪙 ' + t12('gold_nehmen') : '✋💎 ' + t12('diamant_nehmen')), f: () => this.ba12Nehmen(pkt) }; }
    return altA.apply(this, arguments);
  };
  const altWA = P.w7WeltAktion; P.w7WeltAktion = function (pos) { const H = this.ba12Hoehle; if (H && Math.hypot(H.tuer.x - pos.x, H.tuer.z - pos.z) < 3.5) return { text: '💎 ' + t12('rein'), f: () => this.ba12HoehleRein() }; return altWA?.call(this, pos); };
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { this.ba12HoehleBauen(); this.ba12Staerke(); befreien(this);
    if (!this.ba12TippAn && this.renderer) { this.ba12TippAn = true; this.renderer.domElement.addEventListener('pointerup', e => { if (this.ba12TippAufSchatz(e)) e.stopPropagation(); }); } } catch (e) { console.warn('ba12', e); } return r; };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); this.ba12HoehleUpdate(dt); };
  // Reise-Liste (Teleport) kennt die Höhle
  const altOrte = P.ba10Orte; if (altOrte) P.ba10Orte = function () { const L = altOrte.apply(this, arguments); const H = this.ba12Hoehle; if (H && !L.some(o => o.id === 'hoehle12')) L.push({ id: 'hoehle12', name: t12('hoehle'), icon: '💎', x: H.tuer.x, z: H.tuer.z }); return L; };
}

// Bauauftrag 8, Nachtrag 8 A: Mal-Wettbewerb. Weisses Blatt, Ryan malt mit dem Finger (Farben, Pinselgrösse, Radierer),
// der Gegner malt gleichzeitig sein Bild (Lina, Noah oder der Polizist), Zeitlimit mit Uhr. Danach stimmt eine freundliche
// Tier-Jury ab (Eule, Hase, Katze), der Gewinner bekommt Spielgeld, der Verlierer gratuliert. Bilder kommen in die Galerie
// (auf dem Gerät gespeichert) und hängen im eigenen Haus an der Wand.
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, toast, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';

const T = {
  de: { mal: 'Mal-Wettbewerb', thema: 'Thema: {t}', zeit: 'Zeit', fertig: 'Fertig!', radierer: 'Radierer', loeschen: 'Neu', gegner_malt: '{n} malt auch …', jury: 'Die Jury stimmt ab …', stimme: '{j} stimmt für {n}!',
    gewonnen: 'Du hast gewonnen! {n} gratuliert dir. Preis: {g}', verloren: '{n} gewinnt knapp – super gemalt! Du bekommst trotzdem {g} fürs Mitmachen.', gratuliert: 'Glückwunsch, das ist ein tolles Bild!',
    speichern: 'In die Galerie', gespeichert: 'Bild ist in deiner Galerie!', galerie: 'Galerie', leer: 'Noch keine Bilder – mach beim Mal-Wettbewerb mit!', info: 'Male ein Bild zum Thema. Die Jury findet bunte, fleissige Bilder toll. Gewinner: {g}',
    los: 'Los geht’s!', themen: ['ein Haus', 'ein Tier', 'die Sonne', 'eine Blume', 'ein Auto', 'dein Lieblingsessen', 'eine Rakete'], eule: 'Eule Olli', hase: 'Hase Hopsi', katze: 'Katze Mimi', du: 'dich' },
  en: { mal: 'Painting contest', thema: 'Topic: {t}', zeit: 'Time', fertig: 'Done!', radierer: 'Eraser', loeschen: 'New', gegner_malt: '{n} is painting too …', jury: 'The jury is voting …', stimme: '{j} votes for {n}!',
    gewonnen: 'You won! {n} congratulates you. Prize: {g}', verloren: '{n} wins by a little – great painting! You still get {g} for joining.', gratuliert: 'Congratulations, that is a great picture!',
    speichern: 'To the gallery', gespeichert: 'Picture is in your gallery!', galerie: 'Gallery', leer: 'No pictures yet – join the painting contest!', info: 'Paint a picture about the topic. The jury loves colourful, busy pictures. Winner: {g}',
    los: 'Let’s go!', themen: ['a house', 'an animal', 'the sun', 'a flower', 'a car', 'your favourite food', 'a rocket'], eule: 'Olli Owl', hase: 'Hoppy Bunny', katze: 'Mimi Cat', du: 'you' },
  ar: { mal: 'مسابقة الرسم', thema: 'الموضوع: {t}', zeit: 'الوقت', fertig: 'انتهيت!', radierer: 'ممحاة', loeschen: 'جديد', gegner_malt: '{n} يرسم أيضًا …', jury: 'لجنة التحكيم تصوّت …', stimme: '{j} يصوّت لـ {n}!',
    gewonnen: 'لقد فزت! {n} يهنئك. الجائزة: {g}', verloren: '{n} يفوز بفارق صغير – رسم رائع! تحصل مع ذلك على {g} للمشاركة.', gratuliert: 'مبروك، إنها صورة رائعة!',
    speichern: 'إلى المعرض', gespeichert: 'الصورة في معرضك!', galerie: 'المعرض', leer: 'لا توجد صور بعد – شارك في مسابقة الرسم!', info: 'ارسم صورة عن الموضوع. لجنة التحكيم تحب الصور الملونة. الفائز: {g}',
    los: 'هيا!', themen: ['بيتًا', 'حيوانًا', 'الشمس', 'زهرة', 'سيارة', 'أكلتك المفضلة', 'صاروخًا'], eule: 'البومة أولي', hase: 'الأرنب هوبسي', katze: 'القطة ميمي', du: 'لك' }
};
const L = () => T[getLang()] || T.de;
const tx = (k, v = {}) => String(L()[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const FARBEN = ['#111111', '#e74c3c', '#f39c12', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#ff7eb6', '#8b5a2b', '#ffffff'];
const KEY = id => 'iw-galerie-' + id, MAX = 12;

export function malen8Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba8 = Object.assign({ malSek: 60, malPreis: 5000, malTrost: 500 }, CFG.ba8 || {});
  P.galerie8 = function () { try { return JSON.parse(localStorage.getItem(KEY(this.sp.id))) || []; } catch { return []; } };
  P.galerieSpeichern = function (bild) { const g = this.galerie8(); g.push({ b: bild, z: Date.now() }); while (g.length > MAX) g.shift();
    for (let i = 0; i < 12; i++) { try { localStorage.setItem(KEY(this.sp.id), JSON.stringify(g)); return true; } catch { if (g.length > 1) g.shift(); else break; } } return false; };

  // Wettbewerb starten: Gegner wählen
  P.malPanel = function () {
    const gegner = [['lina', '👧 Lina'], ['noah', '👦 Noah'], ['polizist', '👮 ' + (getLang() === 'en' ? 'Police officer' : getLang() === 'ar' ? 'الشرطي' : 'Polizist')]];
    let wahl = 'lina'; const reihe = el('div', { class: 'knopf-reihe' });
    const zeichnen = () => reihe.replaceChildren(...gegner.map(([id, n]) => { const b = knopf(n, () => { wahl = id; zeichnen(); }, wahl === id ? 'blau' : ''); b.id = 'mal-gegner-' + id; return b; })); zeichnen();
    const los = knopf('🎨 ' + tx('los'), () => { schliessePanel(); this.malStart(wahl, gegner.find(g => g[0] === wahl)[1].replace(/^\S+ /, '')); }, 'gruen bank-gross'); los.id = 'mal-los';
    panel('🎨 ' + tx('mal'), el('div', {}, el('div', { class: 'info-zeile' }, tx('info', { g: geld(CFG.ba8.malPreis) })), reihe, el('div', { class: 'knopf-reihe' }, los, knopf('🖼️ ' + tx('galerie'), () => this.galeriePanel(), ''))));
  };

  P.malStart = function (gid, gname) {
    this.rayanWachStop?.(); const themen = L().themen, ti = Math.floor(Math.random() * themen.length), thema = themen[ti];
    const W = 640, H = 480; const c = el('canvas', { width: W, height: H, class: 'mal-blatt', id: 'mal-blatt' }); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    const g = el('canvas', { width: W, height: H, class: 'mal-gegner', id: 'mal-gegner-blatt' }); const gx = g.getContext('2d'); gx.fillStyle = '#fff'; gx.fillRect(0, 0, W, H); gx.lineCap = gx.lineJoin = 'round';
    const m = this.mal = { gid, gname, thema, ti, c, x, g, gx, farbe: '#e74c3c', dicke: 12, radierer: false, striche: 0, farben: new Set(), weg: 0, t: 0, dauer: CFG.ba8.malSek, fertig: false, gegnerSchritt: 0 };
    // Farbpalette, Pinselgrössen, Radierer
    const pal = el('div', { class: 'mal-palette', id: 'mal-palette' }, ...FARBEN.map((f, i) => { const b = el('button', { class: 'mal-farbe' + (f === m.farbe ? ' an' : ''), id: 'mal-farbe-' + i, style: `background:${f}`, onclick: () => { m.farbe = f; m.radierer = false; pal.querySelectorAll('.an').forEach(e => e.classList.remove('an')); b.classList.add('an'); SFX.klick(); } }); return b; }),
      ...[[6, 'S'], [12, 'M'], [26, 'L']].map(([d, n]) => el('button', { class: 'mal-dicke', id: 'mal-dicke-' + n, onclick: () => { m.dicke = d; SFX.klick(); } }, el('span', { style: `width:${d}px;height:${d}px` }))),
      el('button', { class: 'mal-werkzeug', id: 'mal-radierer', onclick: () => { m.radierer = true; pal.querySelectorAll('.an').forEach(e => e.classList.remove('an')); $('mal-radierer').classList.add('an'); } }, '🧽 ' + tx('radierer')),
      el('button', { class: 'mal-werkzeug', id: 'mal-neu', onclick: () => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); } }, '🗑️ ' + tx('loeschen')));
    const uhr = el('div', { class: 'mal-uhr', id: 'mal-uhr' }, '⏱️ ' + m.dauer);
    const fertig = el('button', { class: 'p-knopf gruen', id: 'mal-fertig', onclick: () => this.malEnde() }, '✅ ' + tx('fertig'));
    const ov = el('div', { class: 'mal-ansicht', id: 'mal-ansicht' }, el('div', { class: 'mal-kopf' }, el('b', {}, '🎨 ' + tx('thema', { t: thema })), uhr, fertig),
      el('div', { class: 'mal-flaeche' }, el('div', { class: 'mal-spalte' }, c, pal), el('div', { class: 'mal-spalte klein' }, el('div', { class: 'info-zeile' }, '🖌️ ' + tx('gegner_malt', { n: gname })), g)));
    document.body.append(ov); document.body.classList.add('ba8-vollbild');
    sprich(null, tx('thema', { t: thema }));
    // Malen mit Finger / Maus
    let zuletzt = null; const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const strich = (a, b) => { x.strokeStyle = m.radierer ? '#fff' : m.farbe; x.lineWidth = m.radierer ? m.dicke * 2 : m.dicke; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); m.weg += Math.hypot(b[0] - a[0], b[1] - a[1]); };
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (m.fertig) return; c.setPointerCapture?.(e.pointerId); zuletzt = pos(e); strich(zuletzt, [zuletzt[0] + 0.1, zuletzt[1]]); m.striche++; if (!m.radierer) m.farben.add(m.farbe); });
    c.addEventListener('pointermove', e => { if (!zuletzt || m.fertig) return; e.preventDefault(); const p = pos(e); strich(zuletzt, p); zuletzt = p; });
    const auf = () => { zuletzt = null; }; c.addEventListener('pointerup', auf); c.addEventListener('pointercancel', auf); c.addEventListener('pointerleave', auf);
    m.uhrT = setInterval(() => { if (m.fertig) return; m.t += 0.25; const rest = Math.max(0, Math.ceil(m.dauer - m.t)); uhr.textContent = '⏱️ ' + rest; uhr.classList.toggle('knapp', rest <= 10); this.malGegnerMalt(); if (rest <= 0) this.malEnde(); }, 250);
  };
  // Der Gegner malt Schritt für Schritt ein einfaches Bild passend zum Thema
  P.malGegnerMalt = function () {
    const m = this.mal, x = m.gx; const s = m.gegnerSchritt++; const p = Math.min(1, m.t / (m.dauer * 0.8));
    const schritte = [
      () => { x.fillStyle = '#bfe6ff'; x.fillRect(0, 0, 640, 300); }, () => { x.fillStyle = '#7bd36b'; x.fillRect(0, 300, 640, 180); },
      () => { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(540, 80, 45, 0, 7); x.fill(); },
      () => { if (m.ti === 1) { x.fillStyle = '#c98b5a'; x.beginPath(); x.ellipse(320, 320, 90, 60, 0, 0, 7); x.fill(); x.beginPath(); x.arc(410, 270, 40, 0, 7); x.fill(); } else if (m.ti === 3) { x.strokeStyle = '#2e8b57'; x.lineWidth = 10; x.beginPath(); x.moveTo(320, 420); x.lineTo(320, 240); x.stroke(); } else if (m.ti === 4 || m.ti === 6) { x.fillStyle = m.ti === 4 ? '#e74c3c' : '#ecf0f1'; x.fillRect(220, 260, 220, 80); } else { x.fillStyle = '#e8a87c'; x.fillRect(220, 220, 200, 160); } },
      () => { if (m.ti === 3) { x.fillStyle = '#ff7eb6'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(320 + Math.cos(i) * 35, 220 + Math.sin(i) * 35, 25, 0, 7); x.fill(); } x.fillStyle = '#f1c40f'; x.beginPath(); x.arc(320, 220, 22, 0, 7); x.fill(); } else if (m.ti === 0) { x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(200, 220); x.lineTo(320, 130); x.lineTo(440, 220); x.fill(); } else { x.fillStyle = '#333'; x.beginPath(); x.arc(260, 345, 22, 0, 7); x.arc(400, 345, 22, 0, 7); x.fill(); } },
      () => { x.fillStyle = '#5dade2'; x.fillRect(250, 260, 50, 50); x.fillRect(340, 260, 50, 50); },
      () => { x.strokeStyle = '#fff'; x.lineWidth = 6; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(110 + i * 60, 90, 25, Math.PI, 0); x.stroke(); } },
      () => { x.fillStyle = '#e74c3c'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(60 + i * 120, 440, 10, 0, 7); x.fill(); } }
    ];
    const ziel = Math.floor(p * schritte.length); while ((m.gemalt || 0) < ziel) schritte[m.gemalt = (m.gemalt || 0) + 1, m.gemalt - 1]?.();
  };
  // Bewertung: Fleiss (Strichlänge), Farben, Striche. Freundlich: der Gegner ist ungefähr «gut», Ryan gewinnt, wenn er sich Mühe gibt.
  P.malEnde = async function () {
    const m = this.mal; if (!m || m.fertig) return; m.fertig = true; clearInterval(m.uhrT); while ((m.gemalt || 0) < 8) { m.t = m.dauer; this.malGegnerMalt(); }
    const ich = Math.min(1, m.weg / 2500) * 50 + Math.min(m.farben.size, 6) * 6 + Math.min(m.striche, 20) * 0.7; const er = 52 + Math.random() * 8;
    const jury = ['eule', 'hase', 'katze']; const stimmen = jury.map((j, i) => ich + (i - 1) * 6 + Math.random() * 6 > er ? 'du' : 'gegner');
    const kopf = $('mal-ansicht').querySelector('.mal-kopf'); const zeile = el('div', { class: 'mal-jury', id: 'mal-jury' }, '🗳️ ' + tx('jury')); kopf.after(zeile);
    $('mal-fertig').remove(); const tiere = { eule: '🦉', hase: '🐰', katze: '🐱' };
    for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 900)); const s = el('span', { class: 'mal-stimme' }, `${tiere[jury[i]]} ${tx('stimme', { j: tx(jury[i]), n: stimmen[i] === 'du' ? tx('du') : m.gname })}`); zeile.append(s); SFX.klick?.(); }
    const sieg = stimmen.filter(s => s === 'du').length >= 2; const st = this.stand; const betrag = sieg ? CFG.ba8.malPreis : CFG.ba8.malTrost; st.geld += betrag; this.hudAktualisieren?.(); this.speichern?.();
    m.sieg = sieg; m.stimmen = stimmen; this.malErgebnis = { sieg, stimmen, betrag }; SFX.geld?.();
    const text = sieg ? tx('gewonnen', { n: m.gname, g: geld(betrag) }) + '. ' + tx('gratuliert') : tx('verloren', { n: m.gname, g: geld(betrag) });
    sprich(null, text); toast((sieg ? '🏆 ' : '🎉 ') + text, 6000);
    const bild = (() => { const k = document.createElement('canvas'); k.width = 320; k.height = 240; k.getContext('2d').drawImage(m.c, 0, 0, 320, 240); return k.toDataURL('image/jpeg', 0.75); })();
    const reihe = el('div', { class: 'knopf-reihe mal-schluss' }, el('div', { class: 'info-zeile', id: 'mal-ergebnis' }, (sieg ? '🏆 ' : '🎉 ') + text),
      Object.assign(knopf('🖼️ ' + tx('speichern'), () => { if (this.galerieSpeichern(bild)) { toast('🖼️ ' + tx('gespeichert'), 2500); this.galerieWandAktualisieren?.(); } }, 'blau'), { id: 'mal-speichern' }),
      Object.assign(knopf('✅ OK', () => this.malSchluss(), 'gruen'), { id: 'mal-ok' }));
    zeile.after(reihe);
  };
  P.malSchluss = function () { const m = this.mal; if (!m) return; clearInterval(m.uhrT); this.mal = null; $('mal-ansicht')?.remove(); document.body.classList.remove('ba8-vollbild'); this.hudAktualisieren?.(); };
  P.galeriePanel = function () {
    const g = this.galerie8().slice().reverse(); const gross = el('div', {});
    panel('🖼️ ' + tx('galerie'), el('div', {}, gross, g.length ? el('div', { class: 'handy-galerie', id: 'galerie-liste' }, ...g.map(b => el('img', { src: b.b, onclick: () => gross.replaceChildren(el('img', { src: b.b, style: 'width:100%;border-radius:12px' })) }))) : el('div', { class: 'info-zeile' }, tx('leer'))));
  };
  // Galerie-Wand im eigenen Haus (die neuesten 3 Bilder in Rahmen)
  P.galerieWandAktualisieren = function () {
    const innen = this.innen; if (this.wo !== 'innen' || !this.innenOrt?.eigen || !innen?.galerieRahmen) return;
    const g = this.galerie8().slice(-3).reverse();
    innen.galerieRahmen.forEach((r, i) => { const b = g[i]; if (!b) { r.bild.material.map = null; r.bild.material.color.set('#f4f1ea'); r.bild.material.needsUpdate = true; return; } const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; r.bild.material.map = t; r.bild.material.color.set('#fff'); r.bild.material.needsUpdate = true; }; img.src = b.b; });
  };
  const altBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    altBau.call(this, innen, o); if (!o.eigen || !innen.moebel8) return;
    const W = innen.W, D = innen.D, sc = innen.scene; innen.galerieRahmen = [];
    for (let i = 0; i < 3; i++) { const rg = new THREE.Group(); const rahmen = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.98, 0.05), new THREE.MeshStandardMaterial({ color: '#c9a227', metalness: 0.5, roughness: 0.4 })); rg.add(rahmen);
      const bild = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.83), new THREE.MeshBasicMaterial({ color: '#f4f1ea' })); bild.position.z = 0.03; rg.add(bild);
      rg.position.set(W / 2 - 0.06, 1.9, -1.6 + i * 1.5); rg.rotation.y = -Math.PI / 2; sc.add(rg); innen.galerieRahmen.push({ rg, bild }); }
    innen.punkte.push({ x: W / 2 - 1.3, z: -0.1, r: 1.6, w7: 'galerie8' });
    setTimeout(() => this.galerieWandAktualisieren(), 50);
  };
  const altAkt = P.w7InnenAktion;
  P.w7InnenAktion = function (pkt) { if (pkt.w7 === 'galerie8') return { text: '🖼️ ' + tx('galerie'), f: () => this.galeriePanel() }; return altAkt.call(this, pkt); };
  // Beim Malen ruht die 3D-Welt (spart Akku, Malen bleibt flüssig)
  const altModus = P.w7Modus; P.w7Modus = function (echt) { if (this.mal) return true; return altModus ? altModus.call(this, echt) : false; };
  // Im Duell-Menü: Mal-Wettbewerb
  const altWahl = P.duellWahl;
  P.duellWahl = function () { altWahl.call(this); const r = document.querySelector('#panel .knopf-reihe'); if (r && !$('wahl-mal')) r.append(Object.assign(knopf('🎨 ' + tx('mal'), () => this.malPanel(), 'gelb'), { id: 'wahl-mal' })); };
}

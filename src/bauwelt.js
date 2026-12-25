// Bauauftrag 6 (C16–C18): Bau-Modus wie Minecraft (eigene, erfundene Blockwelt – keine echte Marke).
// ⋯-Knopf → «Bau-Modus». Bäume fällen → Holz → Werkbank. Keine Waffen: nur Schild und Wassereimer.
// Inventar 27 Plätze (Stapel bis 64). 30 Herzen; sind alle weg, verliert man einen Wunsch (kein Sterben).
// Rotes Portal: Schleim + Wassereimer + Bonbon (in einer Reihe) → Wunderladen «1000 Wünsche».
// Regenbogen-Portal (schwer): Kern = Spass-Lava + Wasser + Regenbogen, Rahmen = Holz + Spass-Lava + Goldblock + Diamant
// → dahinter mit Wasserbällen 10 Ziele treffen (keine Figuren) → unendlich Wünsche. Nicht gruselig, keine Monster.
import * as THREE from '../vendor/three.module.min.js';
import { t, getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';

const W = 48, D = 48, H = 22, MAXSTAPEL = 64, PLAETZE = 27, HERZEN = 30;
const B = ['luft', 'gras', 'erde', 'stein', 'holz', 'laub', 'wasser', 'lava', 'schleim', 'bonbon', 'golderz', 'diamanterz', 'regenbogen', 'werkbank', 'goldblock', 'portal1', 'portal2', 'grund', 'sand'];
const N = Object.fromEntries(B.map((b, i) => [b, i]));
const FEST = new Set([N.gras, N.erde, N.stein, N.holz, N.laub, N.schleim, N.bonbon, N.golderz, N.diamanterz, N.regenbogen, N.werkbank, N.goldblock, N.grund, N.sand]);
const ABBAU = { gras: 'erde', erde: 'erde', sand: 'erde', stein: 'stein', holz: 'holz', schleim: 'schleim', bonbon: 'bonbon', golderz: 'gold', diamanterz: 'diamant', regenbogen: 'regenbogen', werkbank: 'werkbank', goldblock: 'goldblock', portal1: 'portal_rot', portal2: 'portal_regenbogen' };
const SETZBAR = { erde: 'erde', stein: 'stein', holz: 'holz', schleim: 'schleim', bonbon: 'bonbon', goldblock: 'goldblock', werkbank: 'werkbank', regenbogen: 'regenbogen', portal_rot: 'portal1', portal_regenbogen: 'portal2' };
export const REZEPTE = [
  { id: 'schild', zutaten: ['holz', 'holz', 'holz'] },
  { id: 'eimer', zutaten: ['stein', 'holz', 'stein'] },
  { id: 'goldblock', zutaten: ['gold', 'gold', 'gold'] },
  { id: 'portal_rot', zutaten: ['schleim', 'wassereimer', 'bonbon'], zurueck: ['eimer'] },
  { id: 'kern', zutaten: ['lavaeimer', 'wassereimer', 'regenbogen'], zurueck: ['eimer', 'eimer'] },
  { id: 'rahmen', zutaten: ['holz', 'lavaeimer', 'goldblock', 'diamant'], zurueck: ['eimer'] },
  { id: 'portal_regenbogen', zutaten: ['rahmen', 'kern'] }
];
const ICON = { erde: '🟫', stein: '🪨', holz: '🪵', schleim: '🟢', bonbon: '🍬', gold: '🟡', diamant: '💎', regenbogen: '🌈', werkbank: '🛠️', goldblock: '🟨', eimer: '🪣', wassereimer: '💧', lavaeimer: '🟠',
  schild: '🛡️', portal_rot: '🟥', kern: '🔮', rahmen: '🖼️', portal_regenbogen: '🌀' };
const TX = {
  de: { titel: 'Bau-Modus', mehr: 'Mehr', bauen: '⛏️ Bau-Modus', abbauen: 'Löschen', setzen: 'Setzen', springen: 'Springen', schild: 'Schild', giessen: 'Eimer', werkbank: 'Werkbank', tasche: 'Inventar', zurueck: 'Zurück in die Stadt',
    erde: 'Erde', stein: 'Stein', holz: 'Holz', schleim: 'Schleim', bonbon: 'Bonbon', gold: 'Gold', diamant: 'Diamant', regenbogen: 'Regenbogen-Blume', goldblock: 'Goldblock', eimer: 'Eimer', wassereimer: 'Wassereimer', lavaeimer: 'Spass-Lava-Eimer',
    portal_rot: 'Rotes Portal', kern: 'Regenbogen-Kern', rahmen: 'Wunder-Rahmen', portal_regenbogen: 'Regenbogen-Portal',
    info: 'Bäume fällen → Holz → Werkbank. Tippe auf einen Block zum Abbauen.', voll: 'Inventar ist voll!', werkbank_machen: 'Werkbank machen (4 Holz)', keine_werkbank: 'Stell zuerst eine Werkbank hin und geh nah hin.',
    herstellen: 'Herstellen', rezepte: 'Rezepte (in dieser Reihe!)', leer: 'Leg Sachen in die Reihe.', gemacht: 'Gemacht: {x}!', wunsch_weg: 'Alle Herzen weg – du verlierst einen Wunsch. Weiter geht’s!',
    autsch: 'Autsch!', lava: 'Heiss! Spass-Lava kitzelt.', boing: 'Boing! Dein Schild hält.', schleimi: 'Der Schleimi wird zu Schleim!', geloescht: 'Wasser auf Lava → Stein!', gefuellt: 'Eimer gefüllt: {x}',
    laden: 'Wunderladen «1000 Wünsche»', laden_info: 'Noch {n} Wünsche. Tippe auf einen Wunsch – gratis!', laden_leer: 'Alle 1000 Wünsche sind verbraucht.', erfuellt: 'Wunsch erfüllt: {x}',
    ziele: 'Triff alle 10 Ziele mit Wasserbällen!', werfen: 'Werfen', getroffen: 'Getroffen: {n}/10', alle: 'Alle 10 getroffen! Jetzt hast du UNENDLICH Wünsche!', zur_bauwelt: 'Zurück zur Bauwelt', herz: 'Herzen' },
  en: { titel: 'Build mode', mehr: 'More', bauen: '⛏️ Build mode', abbauen: 'Delete', setzen: 'Place', springen: 'Jump', schild: 'Shield', giessen: 'Bucket', werkbank: 'Workbench', tasche: 'Inventory', zurueck: 'Back to the city',
    erde: 'Dirt', stein: 'Stone', holz: 'Wood', schleim: 'Slime', bonbon: 'Candy', gold: 'Gold', diamant: 'Diamond', regenbogen: 'Rainbow flower', goldblock: 'Gold block', eimer: 'Bucket', wassereimer: 'Water bucket', lavaeimer: 'Fun-lava bucket',
    portal_rot: 'Red portal', kern: 'Rainbow core', rahmen: 'Wonder frame', portal_regenbogen: 'Rainbow portal',
    info: 'Chop trees → wood → workbench. Tap a block to mine it.', voll: 'Inventory is full!', werkbank_machen: 'Make a workbench (4 wood)', keine_werkbank: 'Place a workbench first and stand close to it.',
    herstellen: 'Make', rezepte: 'Recipes (in this order!)', leer: 'Put things in the row.', gemacht: 'Made: {x}!', wunsch_weg: 'All hearts gone – you lose one wish. Keep going!',
    autsch: 'Ouch!', lava: 'Hot! Fun-lava tickles.', boing: 'Boing! Your shield holds.', schleimi: 'The slimey turns into slime!', geloescht: 'Water on lava → stone!', gefuellt: 'Bucket filled: {x}',
    laden: 'Wonder shop «1000 Wishes»', laden_info: '{n} wishes left. Tap a wish – free!', laden_leer: 'All 1000 wishes are used up.', erfuellt: 'Wish granted: {x}',
    ziele: 'Hit all 10 targets with water balls!', werfen: 'Throw', getroffen: 'Hit: {n}/10', alle: 'All 10 hit! Now you have UNLIMITED wishes!', zur_bauwelt: 'Back to the build world', herz: 'Hearts' },
  ar: { titel: 'وضع البناء', mehr: 'المزيد', bauen: '⛏️ وضع البناء', abbauen: 'احذف', setzen: 'ضع', springen: 'اقفز', schild: 'درع', giessen: 'دلو', werkbank: 'طاولة الصنع', tasche: 'الحقيبة', zurueck: 'العودة إلى المدينة',
    erde: 'تراب', stein: 'حجر', holz: 'خشب', schleim: 'هلام', bonbon: 'حلوى', gold: 'ذهب', diamant: 'ألماس', regenbogen: 'زهرة قوس قزح', goldblock: 'مكعب ذهب', eimer: 'دلو', wassereimer: 'دلو ماء', lavaeimer: 'دلو حمم مرحة',
    portal_rot: 'بوابة حمراء', kern: 'قلب قوس قزح', rahmen: 'إطار العجائب', portal_regenbogen: 'بوابة قوس قزح',
    info: 'اقطع الأشجار ← خشب ← طاولة صنع. المس مكعباً لتحفره.', voll: 'الحقيبة ممتلئة!', werkbank_machen: 'اصنع طاولة (4 خشب)', keine_werkbank: 'ضع طاولة صنع أولاً وقف قربها.',
    herstellen: 'اصنع', rezepte: 'الوصفات (بهذا الترتيب!)', leer: 'ضع الأشياء في الصف.', gemacht: 'صُنع: {x}!', wunsch_weg: 'ذهبت كل القلوب – تخسر أمنية واحدة. هيا نكمل!',
    autsch: 'آخ!', lava: 'ساخن! الحمم المرحة تدغدغ.', boing: 'بوينغ! درعك يحميك.', schleimi: 'الهلامي يصبح هلاماً!', geloescht: 'ماء على الحمم ← حجر!', gefuellt: 'امتلأ الدلو: {x}',
    laden: 'متجر العجائب «1000 أمنية»', laden_info: 'بقي {n} أمنية. المس أمنية – مجاناً!', laden_leer: 'انتهت كل الأمنيات الألف.', erfuellt: 'تحققت الأمنية: {x}',
    ziele: 'أصب كل الأهداف العشرة بكرات الماء!', werfen: 'ارمِ', getroffen: 'أصبت: {n}/10', alle: 'أصبت العشرة كلها! الآن لديك أمنيات بلا حدود!', zur_bauwelt: 'العودة إلى عالم البناء', herz: 'قلوب' }
};
const tx = (k, v = {}) => (TX[getLang()]?.[k] ?? TX.de[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const name = id => (ICON[id] || '') + ' ' + tx(id);

// ---------- Pixel-Texturen (16×16, scharf) ----------
function zufall(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function pixTex(art) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), r = zufall(art.length * 977 + 13);
  const fl = (farben) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = farben[(r() * farben.length) | 0]; g.fillRect(x, y, 1, 1); } };
  const punkte = (farbe, n) => { g.fillStyle = farbe; for (let i = 0; i < n; i++) { const x = (r() * 14) | 0, y = (r() * 14) | 0; g.fillRect(x, y, 2, 2); } };
  switch (art) {
    case 'gras': fl(['#6fbf3a', '#62b032', '#7fcf48']); break;
    case 'erde': case 'grund': fl(['#8b5a2b', '#7a4e24', '#9a6a3a']); break;
    case 'sand': fl(['#e8d58c', '#dcc97e', '#f0de98']); break;
    case 'stein': fl(['#8d8d8d', '#7d7d7d', '#9a9a9a']); break;
    case 'holz': fl(['#8a5a2e', '#7a4e26', '#946436']); g.fillStyle = '#5e3a1a'; for (let x = 2; x < 16; x += 5) g.fillRect(x, 0, 1, 16); break;
    case 'laub': fl(['#3f9a32', '#358a2a', '#4cae3c', '#2f7d25']); break;
    case 'wasser': fl(['#3d8fe0', '#4a9cf0', '#3584d6']); break;
    case 'lava': fl(['#ff8a1f', '#ffb22e', '#ff6a12', '#ffd04a']); break;
    case 'schleim': fl(['#8fe06a', '#7fd35a', '#a2ec7c']); g.fillStyle = '#5bb03c'; g.strokeStyle = '#5bb03c'; g.strokeRect(3.5, 3.5, 9, 9); break;
    case 'bonbon': for (let i = 0; i < 16; i++) { g.fillStyle = i % 4 < 2 ? '#ff6fb5' : '#ffffff'; g.fillRect(i, 0, 1, 16); } break;
    case 'golderz': fl(['#8d8d8d', '#7d7d7d', '#9a9a9a']); punkte('#ffd23f', 7); break;
    case 'diamanterz': fl(['#8d8d8d', '#7d7d7d', '#9a9a9a']); punkte('#5ff0f0', 6); break;
    case 'regenbogen': ['#ff4d4d', '#ff9f1c', '#ffe14d', '#4cd964', '#3fa9f5', '#7a5cff', '#d65cff', '#ff4d9a'].forEach((f, i) => { g.fillStyle = f; g.fillRect(0, i * 2, 16, 2); }); break;
    case 'werkbank': fl(['#b07a43', '#a06c38']); g.fillStyle = '#5e3a1a'; g.fillRect(0, 0, 16, 2); g.fillRect(0, 7, 16, 1); g.fillRect(7, 0, 1, 16); g.fillStyle = '#9aa3ad'; g.fillRect(2, 3, 4, 3); g.fillRect(10, 10, 3, 4); break;
    case 'goldblock': fl(['#ffd23f', '#f4c22e', '#ffe066']); g.strokeStyle = '#d9a514'; g.strokeRect(0.5, 0.5, 15, 15); break;
    case 'portal1': fl(['#ff2d55', '#ff4d6d', '#e0003c', '#ff7a90']); break;
    case 'portal2': ['#ff4d4d', '#ff9f1c', '#ffe14d', '#4cd964', '#3fa9f5', '#7a5cff', '#d65cff', '#ff4d9a'].forEach((f, i) => { g.fillStyle = f; g.fillRect(i * 2, 0, 2, 16); }); break;
  }
  const tx = new THREE.CanvasTexture(c); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function blockMaterial(art) {
  const map = pixTex(art);
  if (art === 'wasser') return new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0.72 });
  if (art === 'lava') return new THREE.MeshLambertMaterial({ map, emissive: '#ff7a1a', emissiveIntensity: 0.6 });
  if (art === 'portal1' || art === 'portal2') return new THREE.MeshLambertMaterial({ map, emissive: art === 'portal1' ? '#ff2d55' : '#8f6bff', emissiveIntensity: 0.55, transparent: true, opacity: 0.85 });
  if (art === 'schleim') return new THREE.MeshLambertMaterial({ map, transparent: true, opacity: 0.88 });
  if (art === 'gras') { const seite = pixTex('erde'); const ctx = seite.image.getContext('2d'); ctx.fillStyle = '#6fbf3a'; ctx.fillRect(0, 0, 16, 4); seite.needsUpdate = true;
    const m = new THREE.MeshLambertMaterial({ map: seite }), o = new THREE.MeshLambertMaterial({ map }), u = new THREE.MeshLambertMaterial({ map: pixTex('erde') }); return [m, m, o, u, m, m]; }
  return new THREE.MeshLambertMaterial({ map });
}

export class BauWelt {
  constructor(spiel, CFG) { this.g = spiel; this.CFG = CFG; this.aktiv = false; this.phase = null; }
  st() { const s = this.g.stand; s.bau ||= { inv: [], herzen: HERZEN, diff: {} }; return s.bau; }
  // ---------- Welt ----------
  i(x, y, z) { return x + z * W + y * W * D; }
  get(x, y, z) { if (x < 0 || z < 0 || x >= W || z >= D || y < 0) return N.grund; if (y >= H) return 0; return this.w[this.i(x, y, z)]; }
  set(x, y, z, b, merken = true) { if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H) return; this.w[this.i(x, y, z)] = b; if (merken) this.st().diff[this.i(x, y, z)] = b; this.neu = true; }
  hoehe(x, z) { return Math.max(3, Math.min(10, Math.round(6 + 2 * Math.sin(x * 0.15) + 1.8 * Math.cos(z * 0.12) + 1.4 * Math.sin((x + z) * 0.07)))); }
  erzeugen() {
    this.w = new Uint8Array(W * D * H); const r = zufall(4242);
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { const h = this.hoehe(x, z); this.w[this.i(x, 0, z)] = N.grund;
      for (let y = 1; y <= h; y++) this.w[this.i(x, y, z)] = y === h ? N.gras : y >= h - 2 ? N.erde : N.stein; }
    const teich = (cx, cz, rad, art) => { for (let x = cx - rad - 1; x <= cx + rad + 1; x++) for (let z = cz - rad - 1; z <= cz + rad + 1; z++) { const d = Math.hypot(x - cx, z - cz); if (d > rad + 1) continue;
      for (let y = 3; y < H; y++) this.w[this.i(x, y, z)] = 0; this.w[this.i(x, 2, z)] = art === N.lava ? N.stein : N.sand;
      if (d <= rad) { this.w[this.i(x, 3, z)] = art; if (art === N.wasser) this.w[this.i(x, 4, z)] = N.wasser; } else this.w[this.i(x, 3, z)] = art === N.lava ? N.stein : N.sand; } };
    teich(11, 35, 4, N.wasser); teich(37, 12, 3, N.lava);
    this.teich = { x: 11, z: 35 }; this.lavaTeich = { x: 37, z: 12 };
    // Mine: Schacht mit Treppe nach unten, Gold und Diamanten an den Wänden
    for (let k = 0; k < 7; k++) { const x = 28 + k, z = 28; for (let y = Math.max(1, 8 - k); y < H; y++) for (const dz of [0, 1]) this.w[this.i(x, y, z + dz)] = 0; }
    for (const [x, y, z, a] of [[30, 3, 27, N.golderz], [32, 2, 27, N.golderz], [33, 2, 30, N.golderz], [34, 1, 27, N.golderz], [35, 1, 28, N.diamanterz], [35, 1, 29, N.diamanterz], [31, 3, 30, N.golderz]]) this.w[this.i(x, y, z)] = a;
    // Säule mit Regenbogen-Blume oben (man muss hinaufbauen)
    for (let y = 1; y <= 13; y++) this.w[this.i(41, y, 41)] = N.stein; this.w[this.i(41, 14, 41)] = N.regenbogen;
    // Bäume
    const baeume = []; for (let k = 0; k < 40 && baeume.length < 16; k++) { const x = 3 + ((r() * (W - 6)) | 0), z = 3 + ((r() * (D - 6)) | 0); if (Math.hypot(x - 11, z - 35) < 7 || Math.hypot(x - 37, z - 12) < 6 || Math.hypot(x - 24, z - 20) < 4 || (x > 26 && x < 37 && z > 25 && z < 32) || baeume.some(b => Math.hypot(b[0] - x, b[1] - z) < 4)) continue; baeume.push([x, z]); }
    for (const [x, z] of baeume) { const h = this.hoehe(x, z); for (let y = h + 1; y <= h + 4; y++) this.w[this.i(x, y, z)] = N.holz;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = h + 3; y <= h + 5; y++) { if ((dx || dz || y > h + 4) && Math.abs(dx) + Math.abs(dz) < (y === h + 5 ? 2 : 4) && !this.w[this.i(x + dx, y, z + dz)]) this.w[this.i(x + dx, y, z + dz)] = N.laub; } }
    this.baeume = baeume;
    // Schleim- und Bonbon-Blöcke liegen herum
    for (let k = 0; k < 14; k++) { const x = 4 + ((r() * (W - 8)) | 0), z = 4 + ((r() * (D - 8)) | 0), h = this.hoehe(x, z); if (this.w[this.i(x, h + 1, z)] || this.w[this.i(x, h, z)] !== N.gras) continue; this.w[this.i(x, h + 1, z)] = k % 2 ? N.bonbon : N.schleim; }
    this.spawn = { x: 24.5, z: 20.5 }; this.spawn.y = this.hoehe(24, 20) + 1;
    for (const [k, v] of Object.entries(this.st().diff)) this.w[+k] = v;
  }
  // ---------- Szene ----------
  szeneBauen() {
    const s = this.szene = new THREE.Scene(); s.background = new THREE.Color('#8fd0ff'); s.fog = new THREE.Fog('#8fd0ff', 40, 90);
    s.add(new THREE.HemisphereLight('#ffffff', '#5a7a3a', 1.6)); const sonne = new THREE.DirectionalLight('#fff4d6', 1.6); sonne.position.set(30, 50, 10); s.add(sonne);
    this.geo = new THREE.BoxGeometry(1, 1, 1); this.mats = {}; this.meshe = {};
    for (const b of B) if (b !== 'luft') this.mats[b] = blockMaterial(b);
    // Ziel-Rahmen
    this.markierung = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: '#ffffff' })); s.add(this.markierung);
    // Spieler: Block-Figur (Lederjacke wie Ryans Bild)
    const sp = this.g.sp, f = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c });
    const box = (w, h, d, c, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.set(x, y, z); f.add(b); return b; };
    const kopfC = document.createElement('canvas'); kopfC.width = kopfC.height = 16; const kg = kopfC.getContext('2d'); kg.fillStyle = sp.haut || '#c98e68'; kg.fillRect(0, 0, 16, 16); kg.fillStyle = sp.haare || '#2b1d14'; kg.fillRect(0, 0, 16, 4);
    kg.fillStyle = '#fff'; kg.fillRect(3, 7, 3, 2); kg.fillRect(10, 7, 3, 2); kg.fillStyle = '#3b2a1a'; kg.fillRect(4, 7, 2, 2); kg.fillRect(11, 7, 2, 2); kg.fillStyle = '#8a4b3a'; kg.fillRect(5, 11, 6, 1);
    const kt = new THREE.CanvasTexture(kopfC); kt.magFilter = THREE.NearestFilter; kt.colorSpace = THREE.SRGBColorSpace;
    const haar = m(sp.haare || '#2b1d14'), haut = m(sp.haut || '#c98e68');
    const kopf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), [haut, haut, haar, haut, new THREE.MeshLambertMaterial({ map: kt }), haut]); kopf.position.y = 1.55; f.add(kopf);
    box(0.56, 0.7, 0.3, sp.jacke || '#6b3e22', 0, 1.0, 0);
    this.arme = [box(0.2, 0.66, 0.24, sp.jacke || '#6b3e22', -0.38, 1.0, 0), box(0.2, 0.66, 0.24, sp.jacke || '#6b3e22', 0.38, 1.0, 0)];
    this.beine = [box(0.24, 0.66, 0.26, '#2b3140', -0.14, 0.33, 0), box(0.24, 0.66, 0.26, '#2b3140', 0.14, 0.33, 0)];
    for (const a of [...this.arme, ...this.beine]) { a.geometry.translate(0, -0.3, 0); a.position.y += 0.3; }
    this.schildMesh = box(0.08, 0.6, 0.5, '#8a5a2e', -0.5, 1.0, 0.18); this.schildMesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.2), m('#c9a227'))); this.schildMesh.visible = false;
    this.figur = f; s.add(f);
    // Schleimis: lustige hüpfende Schleimkugeln (nicht gruselig). Mit Wasser werden sie zu Schleim.
    this.schleimis = [];
    for (let k = 0; k < 3; k++) { const gr = new THREE.Group(); const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshLambertMaterial({ color: '#7ed957', transparent: true, opacity: 0.9 })); kugel.scale.y = 0.85; gr.add(kugel);
      for (const sx of [-0.14, 0.14]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), m('#ffffff')); a.position.set(sx, 0.1, 0.36); gr.add(a); const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), m('#1b1b2f')); p.position.set(sx, 0.1, 0.44); gr.add(p); }
      const mund = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI), m('#2a7d1d')); mund.rotation.z = Math.PI; mund.position.set(0, -0.06, 0.4); gr.add(mund);
      const x = [8, 40, 20][k] + 0.5, z = [10, 30, 40][k] + 0.5; gr.position.set(x, this.hoehe(x | 0, z | 0) + 1.4, z); s.add(gr); this.schleimis.push({ obj: gr, vy: 0, t: k, heim: { x, z }, weg: false }); }
  }
  // Sichtbare Blöcke neu als InstancedMesh (nur Blöcke mit freier Seite)
  zeichnen() {
    this.neu = false; const listen = {}; const offen = (x, y, z) => { const b = this.get(x, y, z); return !b || !FEST.has(b) || b === N.laub || b === N.schleim; };
    for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const b = this.w[this.i(x, y, z)]; if (!b) continue;
      if (!(offen(x + 1, y, z) || offen(x - 1, y, z) || offen(x, y + 1, z) || (y > 0 && offen(x, y - 1, z)) || offen(x, y, z + 1) || offen(x, y, z - 1))) continue;
      (listen[b] ||= []).push(x, y, z);
    }
    const M = new THREE.Matrix4();
    for (const [b, l] of Object.entries(listen)) { const n = l.length / 3; let me = this.meshe[b];
      if (!me || me.instanceMatrix.count < n) { if (me) { this.szene.remove(me); me.dispose(); } me = this.meshe[b] = new THREE.InstancedMesh(this.geo, this.mats[B[b]], Math.ceil(n * 1.3) + 8); me.userData.art = +b; this.szene.add(me); }
      for (let k = 0; k < n; k++) { M.makeTranslation(l[k * 3] + 0.5, l[k * 3 + 1] + 0.5, l[k * 3 + 2] + 0.5); me.setMatrixAt(k, M); }
      me.count = n; me.instanceMatrix.needsUpdate = true; me.userData.liste = l; }
    for (const [b, me] of Object.entries(this.meshe)) if (!listen[b]) me.count = 0;
  }
  // ---------- Inventar ----------
  inv() { return this.st().inv; }
  anzahl(id) { return this.inv().filter(s => s.id === id).reduce((a, s) => a + s.n, 0); }
  geben(id, n = 1) {
    const inv = this.inv();
    while (n > 0) { const s = inv.find(s => s.id === id && s.n < MAXSTAPEL); if (s) { const k = Math.min(n, MAXSTAPEL - s.n); s.n += k; n -= k; continue; }
      if (inv.length >= PLAETZE) { toast('🎒 ' + tx('voll')); return false; } inv.push({ id, n: 0 }); }
    this.leiste(); return true;
  }
  nehmen(id, n = 1) { if (this.anzahl(id) < n) return false; const inv = this.inv();
    for (let k = inv.length - 1; k >= 0 && n > 0; k--) if (inv[k].id === id) { const w = Math.min(n, inv[k].n); inv[k].n -= w; n -= w; if (!inv[k].n) inv.splice(k, 1); }
    if (this.wahl && !this.anzahl(this.wahl)) this.wahl = null; this.leiste(); return true; }
  // ---------- HUD ----------
  hud(an) {
    let h = $('bau-hud'); document.body.classList.toggle('im-bau', an);
    if (!an) { h?.remove(); return; }
    if (h) return;
    const k = (id, txt, cls = '') => el('button', { class: 'bau-knopf ' + cls, id }, txt);
    h = el('div', { id: 'bau-hud' }, el('div', { id: 'bau-herzen' }), el('div', { id: 'bau-info' }, tx('info')), el('div', { id: 'bau-ziel-info', hidden: true }),
      el('div', { id: 'bau-oben' }, k('bau-tasche', '🎒'), k('bau-werkbank', '🛠️'), k('bau-zurueck', '🏙️', 'rot')),
      el('div', { id: 'bau-knoepfe' }, k('bau-setzen', '➕🧱 ' + tx('setzen'), 'gruen ba11-gross-bau'), k('bau-abbauen', '🗑️ ' + tx('abbauen'), 'rot ba11-gross-bau'), k('bau-eimer', '🪣 ' + tx('giessen'), 'blau'), k('bau-schild', '🛡️ ' + tx('schild')), k('bau-springen', '⬆️', 'gelb'), k('bau-werfen', '💦 ' + tx('werfen'), 'blau')),
      el('div', { id: 'bau-leiste' }));
    $('hud').append(h);
    const klick = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); SFX.klick?.(); f(); });
    klick('bau-abbauen', () => this.abbauen()); klick('bau-setzen', () => this.setzen()); klick('bau-eimer', () => this.eimer()); klick('bau-tasche', () => this.taschePanel());
    klick('bau-werkbank', () => this.werkbankPanel()); klick('bau-zurueck', () => this.phase === 'ziele' ? this.zieleEnde() : this.raus()); klick('bau-werfen', () => this.werfen());
    $('bau-springen').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.sprung = true; });
    const s = $('bau-schild'); const an2 = e => { e.preventDefault(); e.stopPropagation(); if (!this.anzahl('schild')) { toast('🛡️ ' + tx('schild') + ': ' + REZEPTE[0].zutaten.map(z => ICON[z]).join(' ')); return; } this.schildOben = true; s.classList.add('an'); }, aus = () => { this.schildOben = false; s.classList.remove('an'); };
    s.addEventListener('pointerdown', an2); s.addEventListener('pointerup', aus); s.addEventListener('pointercancel', aus); s.addEventListener('pointerleave', aus);
    this.leiste(); this.herzenZeigen();
  }
  leiste() {
    const l = $('bau-leiste'); if (!l) return;
    l.replaceChildren(...this.inv().slice(0, 9).map(s => el('button', { class: 'bau-platz' + (this.wahl === s.id ? ' an' : ''), 'data-id': s.id, onclick: e => { e.stopPropagation(); this.wahl = this.wahl === s.id ? null : s.id; this.leiste(); } },
      el('span', { class: 'bp-ico' }, ICON[s.id] || '?'), el('span', { class: 'bp-n' }, String(s.n)))));
    const sb = $('bau-setzen'); if (sb) sb.disabled = !(this.wahl && SETZBAR[this.wahl]);
  }
  herzenZeigen() { const e = $('bau-herzen'); if (!e) return; const n = Math.max(0, Math.ceil(this.st().herzen)); e.textContent = '❤️'.repeat(Math.min(n, HERZEN)) + '🤍'.repeat(HERZEN - Math.min(n, HERZEN)); e.title = `${n}/${HERZEN} ${tx('herz')}`; e.dataset.n = n; }
  // ---------- Rein / Raus ----------
  mehrPanel() {
    panel('⋯ ' + tx('mehr'), el('div', {}, el('div', { class: 'knopf-reihe' }, knopf(tx('bauen'), () => { schliessePanel(); this.rein(); }, 'gruen gross-mic'))));
  }
  rein() {
    const g = this.g; if (this.aktiv || g.imAuto || g.wo !== 'welt' || g.stand.gefaengnis) { if (g.imAuto) toast('🚗 → 🚶'); return; }
    if (!this.szene) { this.erzeugen(); this.szeneBauen(); }
    this.aktiv = true; this.phase = 'bauen'; g.rayanWachStop?.();
    const sp = this.st().pos || this.spawn; this.p = { x: sp.x, y: sp.y, z: sp.z, vy: 0, boden: true, fallStart: sp.y }; this.yaw = this.st().yaw ?? 0; this.pitch = 0.32; this.lavaT = 0; this.bumpT = 0;
    if (this.st().herzen <= 0) this.st().herzen = HERZEN;
    this.zeichnen(); this.hud(true); this.modusKnoepfe(); this.tippen(true);
    g.kamera.far = Math.max(g.kamera.far, 200); toast('⛏️ ' + tx('titel'), 2000); sprich(null, tx('info'));
  }
  raus() {
    const g = this.g; if (!this.aktiv) return; this.speichernBau(); this.aktiv = false; this.phase = null; this.hud(false); this.tippen(false);
    g.kamera.up.set(0, 1, 0); g.speichern(); toast('🏙️ ' + tx('zurueck'), 1800);
  }
  speichernBau() { if (this.p && this.phase === 'bauen') { this.st().pos = { x: this.p.x, y: this.p.y, z: this.p.z }; this.st().yaw = this.yaw; } }
  modusKnoepfe() { const z = this.phase === 'ziele'; for (const id of ['bau-abbauen', 'bau-setzen', 'bau-eimer', 'bau-schild', 'bau-springen', 'bau-leiste', 'bau-tasche', 'bau-werkbank']) { const e = $(id); if (e) e.hidden = z; } const w = $('bau-werfen'); if (w) w.hidden = !z; $('bau-ziel-info').hidden = !z; $('bau-info').hidden = z; }
  // Tippen auf die Spielfläche: Block antippen = abbauen (oder setzen, wenn ein Block gewählt ist); im Zielspiel = werfen
  tippen(an) {
    const c = this.g.renderer.domElement;
    if (!an) { c.removeEventListener('pointerdown', this.tipA); c.removeEventListener('pointerup', this.tipB); return; }
    this.tipA = e => { this.tipStart = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    this.tipB = e => { const s = this.tipStart; if (!s || !this.aktiv || panelOffen() || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 12 || performance.now() - s.t > 400) return;
      const r = c.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(v, this.g.kamera);
      if (this.phase === 'ziele') { this.werfen(ray.ray.direction.clone()); return; }
      const hit = this.strahl(ray.ray.origin, ray.ray.direction, 14); if (!hit || Math.hypot(hit.x + 0.5 - this.p.x, hit.y + 0.5 - (this.p.y + 1), hit.z + 0.5 - this.p.z) > 6) return;
      this.ziel = hit; if (this.wahl && SETZBAR[this.wahl]) this.setzen(); else this.abbauen(); };
    c.addEventListener('pointerdown', this.tipA); c.addEventListener('pointerup', this.tipB);
  }
  // Voxel-Strahl (DDA): erster fester Block; flüssig = Wasser/Lava wird getroffen, wenn ein Eimer gewählt ist
  strahl(o, d, max, fluessig = false) {
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z); const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
    const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
    let tx_ = ((sx > 0 ? x + 1 : x) - o.x) / d.x, ty = ((sy > 0 ? y + 1 : y) - o.y) / d.y, tz = ((sz > 0 ? z + 1 : z) - o.z) / d.z; if (!isFinite(tx_)) tx_ = 1e9; if (!isFinite(ty)) ty = 1e9; if (!isFinite(tz)) tz = 1e9;
    let px = x, py = y, pz = z, tt = 0;
    while (tt < max) {
      const b = this.get(x, y, z);
      if (b && (FEST.has(b) || b === N.portal1 || b === N.portal2 || (fluessig && (b === N.wasser || b === N.lava))) && !(x === px && y === py && z === pz && tt === 0 && false)) return { x, y, z, b, vx: px, vy: py, vz: pz };
      px = x; py = y; pz = z;
      if (tx_ < ty && tx_ < tz) { x += sx; tt = tx_; tx_ += tdx; } else if (ty < tz) { y += sy; tt = ty; ty += tdy; } else { z += sz; tt = tz; tz += tdz; }
    }
    return null;
  }
  blick() { return new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch * 0.6 + 0.35), -Math.sin(this.pitch * 0.6 + 0.35), Math.cos(this.yaw) * Math.cos(this.pitch * 0.6 + 0.35)).normalize(); }
  zielSuchen(fluessig = false) { return this.strahl(new THREE.Vector3(this.p.x, this.p.y + 1.5, this.p.z), this.blick(), 5, fluessig); }
  // ---------- Aktionen ----------
  abbauen() {
    const z = this.ziel || this.zielSuchen(); this.ziel = null; if (!z) return false; const art = B[z.b];
    if (z.y <= 0 || art === 'wasser' || art === 'lava') return false;
    const drop = ABBAU[art]; if (drop && !this.geben(drop)) return false;
    if (art === 'portal1' || art === 'portal2') { for (const dy of [-1, 1]) if (this.get(z.x, z.y + dy, z.z) === z.b) this.set(z.x, z.y + dy, z.z, 0); }
    this.set(z.x, z.y, z.z, 0); SFX.klick?.(); this.armT = 0.3;
    // Baum: hängende Blätter verschwinden, wenn kein Holz mehr in der Nähe ist
    if (art === 'holz') for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 3; dy++) { const x = z.x + dx, y = z.y + dy, zz = z.z + dz;
      if (this.get(x, y, zz) !== N.laub) continue; let holz = false; for (let a = -2; a <= 2 && !holz; a++) for (let c = -2; c <= 2 && !holz; c++) for (let e = -2; e <= 1 && !holz; e++) if (this.get(x + a, y + e, zz + c) === N.holz) holz = true; if (!holz) this.set(x, y, zz, 0); }
    return drop || true;
  }
  setzen() {
    const id = this.wahl; const z = this.ziel || this.zielSuchen(); this.ziel = null; if (!id || !SETZBAR[id] || !z) return false;
    const x = z.vx, y = z.vy, zz = z.vz; if (this.get(x, y, zz) && ![N.wasser, N.lava].includes(this.get(x, y, zz))) return false;
    const b = N[SETZBAR[id]], hoch = b === N.portal1 || b === N.portal2;
    // nicht in sich selbst bauen
    const inMir = (yy) => Math.abs(x + 0.5 - this.p.x) < 0.8 && Math.abs(zz + 0.5 - this.p.z) < 0.8 && yy + 1 > this.p.y && yy < this.p.y + 1.8;
    if (inMir(y) || (hoch && (inMir(y + 1) || this.get(x, y + 1, zz)))) return false;
    if (!this.nehmen(id)) return false;
    this.set(x, y, zz, b); if (hoch) this.set(x, y + 1, zz, b); SFX.klick?.(); this.armT = 0.3; return true;
  }
  eimer() {
    const z = this.zielSuchen(true) || this.ziel; this.ziel = null;
    // Wasser auf einen Schleimi in der Nähe → Schleim
    if (this.anzahl('wassereimer')) { const s = this.schleimis.find(s => !s.weg && s.obj.position.distanceTo(new THREE.Vector3(this.p.x, this.p.y + 0.5, this.p.z)) < 3.2);
      if (s) { this.nehmen('wassereimer'); this.geben('eimer'); s.weg = true; s.obj.visible = false; s.zurueck = 40; this.geben('schleim', 2); sprechblase('💧 ' + tx('schleimi'), 2500); return 'schleimi'; } }
    if (!z) return false; const b = this.get(z.x, z.y, z.z);
    if (b === N.wasser && this.anzahl('eimer')) { this.nehmen('eimer'); this.geben('wassereimer'); toast('💧 ' + tx('gefuellt', { x: tx('wassereimer') })); return 'wasser'; }
    // Spass-Lava: mit gewähltem leerem Eimer (oder ohne Wassereimer) schöpfen, sonst mit Wasser löschen
    const schoepfen = b === N.lava && this.anzahl('eimer') && (this.wahl === 'eimer' || !this.anzahl('wassereimer'));
    if (b === N.lava && !schoepfen && this.anzahl('wassereimer')) { this.nehmen('wassereimer'); this.geben('eimer'); this.set(z.x, z.y, z.z, N.stein); sprechblase('💨 ' + tx('geloescht'), 2500); return 'geloescht'; }
    if (schoepfen) { this.nehmen('eimer'); this.geben('lavaeimer'); toast('🟠 ' + tx('gefuellt', { x: tx('lavaeimer') })); return 'lava'; }
    if (!this.anzahl('eimer') && !this.anzahl('wassereimer')) toast('🪣 ' + tx('eimer') + ': ' + REZEPTE[1].zutaten.map(z => ICON[z]).join(' '));
    return false;
  }
  schaden(n, grund) {
    const s = this.st(); s.herzen -= n; this.herzenZeigen(); this.rotT = 0.35;
    if (grund) sprechblase(grund, 1800);
    if (s.herzen <= 0) this.wunschVerlieren();
  }
  wunschVerlieren() {
    const g = this.g, st = g.stand, s = this.st();
    if (st.freiWuensche > 0) st.freiWuensche--; else if (!st.wunschUnendlich) st.geld = Math.max(0, st.geld - (this.CFG.bank?.wunschPreis || 1000));
    s.herzen = HERZEN; this.verloren = (this.verloren || 0) + 1; this.p.x = this.spawn.x; this.p.y = this.spawn.y; this.p.z = this.spawn.z; this.p.vy = 0; this.p.fallStart = this.p.y;
    this.herzenZeigen(); g.hudAktualisieren?.(); sprechblase('💔 ' + tx('wunsch_weg'), 4000); sprich(null, tx('wunsch_weg'));
  }
  // ---------- Werkbank ----------
  werkbankNah() { const px = Math.floor(this.p.x), py = Math.floor(this.p.y), pz = Math.floor(this.p.z);
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = -2; dy <= 2; dy++) if (this.get(px + dx, py + dy, pz + dz) === N.werkbank) return true; return false; }
  passendesRezept(reihe) { return REZEPTE.find(r => r.zutaten.length === reihe.length && r.zutaten.every((z, i) => z === reihe[i])); }
  herstellen(reihe) {
    const r = this.passendesRezept(reihe); if (!r) return null;
    const bedarf = {}; for (const z of r.zutaten) bedarf[z] = (bedarf[z] || 0) + 1; for (const [z, n] of Object.entries(bedarf)) if (this.anzahl(z) < n) return null;
    for (const [z, n] of Object.entries(bedarf)) this.nehmen(z, n); this.geben(r.id); for (const z of r.zurueck || []) this.geben(z);
    SFX.muenze?.(); sprechblase('✨ ' + tx('gemacht', { x: name(r.id) }), 2500); return r.id;
  }
  werkbankPanel() {
    if (!this.werkbankNah()) { toast('🛠️ ' + tx('keine_werkbank'), 2500); sprich(null, tx('keine_werkbank')); if (!this.anzahl('werkbank') && this.anzahl('holz') >= 4) this.taschePanel(); return; }
    const reihe = []; const inhalt = el('div');
    const render = () => {
      const r = this.passendesRezept(reihe);
      const frei = id => this.anzahl(id) - reihe.filter(x => x === id).length;
      inhalt.replaceChildren(
        el('div', { class: 'wb-reihe' }, ...[0, 1, 2, 3].map(i => el('button', { class: 'wb-slot', id: 'wb-slot-' + i, onclick: () => { reihe.splice(i, 1); render(); } }, reihe[i] ? ICON[reihe[i]] : '')),
          el('span', { class: 'wb-pfeil' }, '➡️'), el('div', { class: 'wb-slot gross', id: 'wb-ergebnis' }, r ? ICON[r.id] : '')),
        el('div', { class: 'knopf-reihe' }, knopf('✨ ' + tx('herstellen') + (r ? ': ' + name(r.id) : ''), () => { if (this.herstellen(reihe)) { reihe.length = 0; render(); } }, r ? 'gruen' : '')),
        el('div', { class: 'info-zeile' }, reihe.length ? '' : tx('leer')),
        el('div', { class: 'bau-inv' }, ...this.inv().filter(s => frei(s.id) > 0).map(s => el('button', { class: 'bau-platz', 'data-id': s.id, onclick: () => { if (reihe.length < 4) { reihe.push(s.id); render(); } } }, el('span', { class: 'bp-ico' }, ICON[s.id]), el('span', { class: 'bp-n' }, String(frei(s.id)))))),
        el('div', { class: 'h2' }, '📖 ' + tx('rezepte')),
        el('div', { class: 'wb-rezepte' }, ...REZEPTE.map(r => el('div', { class: 'wb-rezept' }, r.zutaten.map(z => ICON[z]).join(' + ') + '  ➡️  ' + name(r.id)))));
    };
    render(); panel('🛠️ ' + tx('werkbank'), inhalt);
  }
  taschePanel() {
    const inhalt = el('div'); const render = () => {
      inhalt.replaceChildren(el('div', { class: 'info-zeile' }, `${this.inv().length}/${PLAETZE}`),
        el('div', { class: 'bau-inv gross' }, ...this.inv().map(s => el('button', { class: 'bau-platz' + (this.wahl === s.id ? ' an' : ''), title: tx(s.id), onclick: () => { this.wahl = s.id; this.leiste(); render(); } }, el('span', { class: 'bp-ico' }, ICON[s.id]), el('span', { class: 'bp-n' }, String(s.n)), el('span', { class: 'bp-name' }, tx(s.id))))),
        el('div', { class: 'knopf-reihe' }, knopf('🛠️ ' + tx('werkbank_machen'), () => { if (this.nehmen('holz', 4)) { this.geben('werkbank'); this.wahl = 'werkbank'; this.leiste(); render(); } }, this.anzahl('holz') >= 4 ? 'gruen' : '')));
    };
    render(); panel('🎒 ' + tx('tasche'), inhalt);
  }
  // ---------- Portale ----------
  wunderLaden() {
    const g = this.g, st = g.stand; if (st.wunderWuensche == null) st.wunderWuensche = 1000;
    const inhalt = el('div'); const render = () => {
      const dinge = this.CFG.wuensche.dinge.filter((d, i, a) => a.findIndex(x => x.icon === d.icon) === i);
      inhalt.replaceChildren(el('div', { class: 'info-zeile', id: 'wunder-zahl' }, st.wunderWuensche > 0 ? '🎁 ' + tx('laden_info', { n: geld(st.wunderWuensche) }) : tx('laden_leer')),
        el('div', { class: 'bilder-raster' }, ...dinge.map(d => el('button', { class: 'bild-knopf', 'data-id': d.id, onclick: () => { if (st.wunderWuensche <= 0) return; st.wunderWuensche--; g.wunschErfuellen(d, null); SFX.muenze?.(); toast('✨ ' + tx('erfuellt', { x: d.icon }), 1800); render(); } }, d.icon))));
    };
    render(); panel('🛍️ ' + tx('laden'), inhalt); sprich(null, tx('laden'));
  }
  // ---------- Zielspiel hinter dem Regenbogen-Portal ----------
  zieleStart() {
    this.speichernBau(); this.phase = 'ziele'; this.treffer = 0; this.baelle = [];
    if (!this.zielSzene) {
      const s = this.zielSzene = new THREE.Scene(); s.background = new THREE.Color('#ffd9f2'); s.fog = new THREE.Fog('#ffd9f2', 40, 90);
      s.add(new THREE.HemisphereLight('#ffffff', '#c9a0ff', 2.2));
      const boden = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshLambertMaterial({ color: '#b8f0c8' })); boden.rotation.x = -Math.PI / 2; s.add(boden);
      const bogen = new THREE.Group(); ['#ff4d4d', '#ff9f1c', '#ffe14d', '#4cd964', '#3fa9f5', '#7a5cff'].forEach((f, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(34 - i * 1.4, 0.7, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: f })); bogen.add(r); }); bogen.position.set(0, 0, -45); s.add(bogen);
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); ['#e63946', '#ffffff', '#e63946', '#ffffff', '#ffd23f'].forEach((f, i) => { x.fillStyle = f; x.beginPath(); x.arc(64, 64, 62 - i * 13, 0, 7); x.fill(); });
      this.zielTex = new THREE.CanvasTexture(c); this.zielTex.colorSpace = THREE.SRGBColorSpace;
      this.ballGeo = new THREE.SphereGeometry(0.22, 12, 8); this.ballMat = new THREE.MeshLambertMaterial({ color: '#3fa9f5', transparent: true, opacity: 0.85, emissive: '#1d6fb8', emissiveIntensity: 0.3 });
    }
    for (const z of this.ziele || []) this.zielSzene.remove(z.obj);
    this.ziele = [];
    for (let k = 0; k < 10; k++) { const a = -0.9 + k * 0.2, d = 9 + (k % 4) * 4, y = 1.2 + (k % 3) * 1.1; const gr = new THREE.Group();
      const scheibe = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 28), [new THREE.MeshLambertMaterial({ color: '#ffffff' }), new THREE.MeshLambertMaterial({ map: this.zielTex }), new THREE.MeshLambertMaterial({ color: '#ffffff' })]);
      scheibe.rotation.x = Math.PI / 2; gr.add(scheibe); const pfahl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, y, 8), new THREE.MeshLambertMaterial({ color: '#8a5a2e' })); pfahl.position.y = -y / 2; gr.add(pfahl);
      gr.position.set(Math.sin(a) * d, y, -Math.cos(a) * d); gr.lookAt(0, y, 0); this.zielSzene.add(gr);
      this.ziele.push({ obj: gr, getroffen: false, basis: gr.position.clone(), wackel: k % 3 === 2 ? 1.2 : 0, t: k }); }
    this.zYaw = 0; this.zPitch = 0.05; this.modusKnoepfe(); this.zielInfo(); sprich(null, tx('ziele')); toast('🎯 ' + tx('ziele'), 3000);
  }
  zielInfo() { const e = $('bau-ziel-info'); if (e) e.textContent = '🎯 ' + tx('getroffen', { n: this.treffer }) + '  ·  ' + tx('ziele'); }
  werfen(richtung) {
    if (this.phase !== 'ziele') return; const k = this.g.kamera;
    const d = richtung || new THREE.Vector3(0, 0, -1).applyQuaternion(k.quaternion);
    const b = new THREE.Mesh(this.ballGeo, this.ballMat); b.position.copy(k.position).addScaledVector(d, 0.6); this.zielSzene.add(b);
    this.baelle.push({ obj: b, v: d.clone().multiplyScalar(22).add(new THREE.Vector3(0, 2.2, 0)), t: 0 }); SFX.klick?.();
  }
  zieleFrame(dt) {
    const g = this.g, e = g.eingabe, k = g.kamera, blockiert = panelOffen();
    this.zYaw -= (blockiert ? 0 : e.x) * 1.4 * dt + e.kamDx * 0.005; this.zPitch = Math.max(-0.3, Math.min(0.6, this.zPitch + (blockiert ? 0 : e.y) * 0.9 * dt - e.kamDy * 0.004));
    k.position.set(0, 1.6, 2); k.rotation.set(0, 0, 0); k.rotation.order = 'YXZ'; k.rotation.y = this.zYaw; k.rotation.x = this.zPitch;
    if (e.taste('Space') || e.taste('Enter')) this.werfen();
    for (const z of this.ziele) { z.t += dt; if (z.wackel && !z.getroffen) z.obj.position.x = z.basis.x + Math.sin(z.t * 1.2) * z.wackel;
      if (z.getroffen) { z.obj.rotation.x = Math.min(Math.PI / 2, z.obj.rotation.x + dt * 4); z.obj.position.y = Math.max(-2, z.obj.position.y - dt * 0.6); } }
    for (const b of [...this.baelle]) { b.t += dt; b.v.y -= 9.8 * 0.5 * dt; b.obj.position.addScaledVector(b.v, dt);
      for (const z of this.ziele) if (!z.getroffen && b.obj.position.distanceTo(z.obj.position) < 1.0) { z.getroffen = true; this.treffer++; SFX.muenze?.(); this.zielInfo(); b.t = 99;
        if (this.treffer >= 10) this.alleGetroffen(); }
      if (b.t > 4 || b.obj.position.y < 0) { this.zielSzene.remove(b.obj); this.baelle.splice(this.baelle.indexOf(b), 1); } }
    g.renderer.render(this.zielSzene, k);
  }
  alleGetroffen() {
    const st = this.g.stand; st.wunschUnendlich = true; this.g.speichern(); sprechblase('🌈 ' + tx('alle'), 6000); sprich(null, tx('alle'));
    setTimeout(() => { if (this.phase === 'ziele') panel('🌈 ♾️', el('div', {}, el('div', { class: 'info-zeile', style: 'font-size:24px' }, '🎉 ' + tx('alle')), el('div', { class: 'knopf-reihe' }, knopf('🌀 ' + tx('zur_bauwelt'), () => { schliessePanel(); this.zieleEnde(); }, 'gruen')))); }, 900);
  }
  zieleEnde() { for (const b of this.baelle || []) this.zielSzene.remove(b.obj); this.baelle = []; this.phase = 'bauen'; this.g.kamera.rotation.order = 'XYZ'; this.modusKnoepfe(); this.p.x -= Math.sin(this.yaw) * 2; this.p.z -= Math.cos(this.yaw) * 2; this.portalPause = 1.5; }
  // ---------- Bewegung ----------
  fest(x, y, z) { const b = this.get(Math.floor(x), Math.floor(y), Math.floor(z)); return FEST.has(b); }
  kollidiert(px, py, pz) { const r = 0.3; for (const dx of [-r, r]) for (const dz of [-r, r]) for (const dy of [0.05, 0.9, 1.7]) if (this.fest(px + dx, py + dy, pz + dz)) return true; return false; }
  beruehrt(art, px = this.p.x, py = this.p.y, pz = this.p.z) { const r = 0.32; for (const dx of [-r, r]) for (const dz of [-r, r]) for (const dy of [0.1, 1.0]) if (this.get(Math.floor(px + dx), Math.floor(py + dy), Math.floor(pz + dz)) === art) return true; return false; }
  frame(dt) {
    if (this.phase === 'ziele') return this.zieleFrame(dt);
    const g = this.g, e = g.eingabe, k = g.kamera, p = this.p, blockiert = panelOffen();
    this.yaw -= e.kamDx * 0.006; this.pitch = Math.max(-0.2, Math.min(1.1, this.pitch + e.kamDy * 0.004));
    const jx = blockiert ? 0 : e.x, jy = blockiert ? 0 : e.y;
    const imWasser = this.beruehrt(N.wasser), tempo = (imWasser ? 2.2 : 4.3);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    let vx = (fx * jy - fz * jx) * tempo, vz = (fz * jy + fx * jx) * tempo;
    if (e.tasten.has('Space') && p.boden) this.sprung = true;
    if (this.sprung && (p.boden || imWasser)) { p.vy = imWasser ? 4 : 7.2; p.boden = false; }
    this.sprung = false;
    p.vy -= (imWasser ? 8 : 22) * dt; if (imWasser) p.vy = Math.max(p.vy, -2.5);
    const schritte = Math.ceil(Math.max(Math.abs(vx), Math.abs(vz), Math.abs(p.vy)) * dt / 0.25) || 1;
    for (let s = 0; s < schritte; s++) { const h = dt / schritte;
      if (!this.kollidiert(p.x + vx * h, p.y, p.z)) p.x += vx * h; else if (p.boden && !this.kollidiert(p.x + vx * h, p.y + 1.05, p.z) && !this.kollidiert(p.x, p.y + 1.05, p.z)) { /* kleine Stufe nicht automatisch: Springen lernen */ }
      if (!this.kollidiert(p.x, p.y, p.z + vz * h)) p.z += vz * h;
      const ny = p.y + p.vy * h; if (!this.kollidiert(p.x, ny, p.z)) { p.y = ny; if (p.boden && p.vy < 0) { p.boden = false; p.fallStart = p.y; } }
      else { if (p.vy < 0) { if (!p.boden) { const fall = (p.fallStart ?? p.y) - p.y; if (fall > 3.5 && !imWasser) this.schaden(Math.floor(fall - 3), '🤕 ' + tx('autsch')); } p.boden = true; const ty = Math.floor(ny + 0.05) + 1; if (!this.kollidiert(p.x, ty, p.z) && ty - p.y < 1.1) p.y = ty; p.fallStart = p.y; } p.vy = 0; }
      if (!p.boden && p.vy > 0) p.fallStart = Math.max(p.fallStart ?? p.y, p.y); }
    p.x = Math.max(0.4, Math.min(W - 0.4, p.x)); p.z = Math.max(0.4, Math.min(D - 0.4, p.z)); if (p.y < -5) { p.y = this.spawn.y; p.x = this.spawn.x; p.z = this.spawn.z; }
    if (imWasser) p.fallStart = p.y;
    // Spass-Lava kitzelt: ein Herz weg und hoch hüpfen
    this.lavaT -= dt; if (this.beruehrt(N.lava) && this.lavaT <= 0) { this.lavaT = 0.7; p.vy = 6.5; p.boden = false; this.schaden(1, '🔥 ' + tx('lava')); }
    // Portale
    this.portalPause = Math.max(0, (this.portalPause || 0) - dt);
    if (!this.portalPause && !blockiert) { if (this.beruehrt(N.portal1)) { this.portalPause = 3; p.x -= fx * 1.6; p.z -= fz * 1.6; this.wunderLaden(); } else if (this.beruehrt(N.portal2)) { this.portalPause = 3; this.zieleStart(); return; } }
    // Schleimis hüpfen herum und stupsen
    this.bumpT -= dt;
    for (const s of this.schleimis) { const o = s.obj;
      if (s.weg) { s.zurueck -= dt; if (s.zurueck <= 0) { s.weg = false; o.visible = true; o.position.set(s.heim.x, this.hoehe(s.heim.x | 0, s.heim.z | 0) + 3, s.heim.z); } continue; }
      s.t += dt; const dx = p.x - o.position.x, dz = p.z - o.position.z, d = Math.hypot(dx, dz);
      const zielX = d < 9 ? dx / d : Math.sin(s.t * 0.3), zielZ = d < 9 ? dz / d : Math.cos(s.t * 0.3);
      s.vy -= 18 * dt; let ny = o.position.y + s.vy * dt; const unten = this.fest(o.position.x, ny - 0.4, o.position.z);
      if (unten) { ny = Math.floor(ny - 0.4) + 1.4; s.vy = 0; if (Math.sin(s.t * 3) > 0.9) s.vy = 6; }
      o.position.y = ny; if (!unten || s.vy > 0) { const nx = o.position.x + zielX * 1.6 * dt, nz = o.position.z + zielZ * 1.6 * dt; if (!this.fest(nx, o.position.y, nz)) { o.position.x = Math.max(1, Math.min(W - 1, nx)); o.position.z = Math.max(1, Math.min(D - 1, nz)); } }
      o.rotation.y = Math.atan2(dx, dz); o.scale.y = unten ? 0.9 : 1.1;
      if (o.position.y < 0) o.position.y = this.hoehe(o.position.x | 0, o.position.z | 0) + 2;
      if (d < 0.95 && Math.abs(o.position.y - (p.y + 0.5)) < 1.2 && this.bumpT <= 0) { this.bumpT = 1.2; o.position.x -= dx / d * 1.5; o.position.z -= dz / d * 1.5;
        if (this.schildOben) { sprechblase('🛡️ ' + tx('boing'), 1500); SFX.klick?.(); } else { p.vy = 5; p.boden = false; p.x += dx / d * 0.8; p.z += dz / d * 0.8; this.schaden(2, '🟢 ' + tx('autsch')); } } }
    // Figur
    const f = this.figur; f.position.set(p.x, p.y, p.z); const lauf = Math.hypot(vx, vz) > 0.1;
    if (lauf) f.rotation.y = Math.atan2(vx, vz); this.lt = (this.lt || 0) + dt * (lauf ? 9 : 0); const sw = lauf ? Math.sin(this.lt) * 0.7 : 0;
    this.beine[0].rotation.x = sw; this.beine[1].rotation.x = -sw; this.arme[0].rotation.x = -sw; this.armT = Math.max(0, (this.armT || 0) - dt); this.arme[1].rotation.x = this.armT > 0 ? -1.6 + this.armT * 3 : sw;
    this.schildMesh.visible = !!this.schildOben || this.anzahl('schild') > 0; this.schildMesh.position.z = this.schildOben ? 0.42 : 0.05; this.schildMesh.rotation.y = this.schildOben ? 0 : 0.3;
    // Kamera: hinter dem Spieler, nicht in Blöcken
    const kopf = new THREE.Vector3(p.x, p.y + 1.6, p.z), ziel = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    let dist = 5.5; for (let s = 0.5; s <= 5.5; s += 0.25) { const q = kopf.clone().addScaledVector(ziel, s); if (this.fest(q.x, q.y, q.z)) { dist = Math.max(0.6, s - 0.4); break; } }
    k.position.copy(kopf).addScaledVector(ziel, dist); f.visible = dist > 1.4; k.lookAt(kopf.x + Math.sin(this.yaw) * 2, kopf.y - 0.2, kopf.z + Math.cos(this.yaw) * 2);
    // Ziel-Rahmen
    if (!this.tZiel || (this.tZiel -= dt) <= 0) { this.tZiel = 0.1; const z = this.zielSuchen(); this.markierung.visible = !!z; if (z) this.markierung.position.set(z.x + 0.5, z.y + 0.5, z.z + 0.5); }
    if (this.neu) this.zeichnen();
    // rot blitzen bei Schaden
    this.rotT = Math.max(0, (this.rotT || 0) - dt); this.szene.background.set(this.rotT > 0 ? '#ffb3b3' : '#8fd0ff');
    this.speicherT = (this.speicherT || 0) + dt; if (this.speicherT > 10) { this.speicherT = 0; this.speichernBau(); g.speichern(); }
    g.renderer.render(this.szene, k);
  }
}
export { blockMaterial, pixTex };

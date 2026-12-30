// Bauauftrag 8, Nachtrag 3 (1): Polizeiwache realistischer. Empfang mit Schild, Büros mit Schreibtischen und Computern,
// Bürostühle, Warteecke (hinsetzen geht), Pflanzen, Info-Tafel mit der Spiel-Nummer 555-POLIZEI, Wasserspender.
// Polizisten an den Schreibtischen sprechen mit Stimme, wenn man in die Nähe kommt (nicht nur Text). Draussen ein drittes Polizeiauto und ein Polizist, der grüsst.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { sprechblase } from './ui.js';
import { sprichRolle } from './sound.js';
import { figur, mat } from './models.js';
import { Innenraum } from './interiors.js';
import { stuhl, pflanze, wandbild } from './moebel8.js';

const T = {
  de: { empfang: 'Empfang', info: 'Spiel-Polizei: 555-POLIZEI', p1: 'Hallo! Willkommen auf der Polizeiwache. Am Empfang hilft man dir gern.', p2: 'Ich schreibe gerade einen Bericht am Computer. Alles ruhig heute!', p3: 'Möchtest du einen Becher Wasser? Der Spender steht dort drüben.', p4: 'Wenn du Hilfe brauchst, ruf im Spiel 555-POLIZEI an.', draussen: 'Hallo! Schön, dass du da bist. Die Wache ist gleich hier.' },
  en: { empfang: 'Reception', info: 'Game police: 555-POLICE', p1: 'Hello! Welcome to the police station. The reception desk is happy to help.', p2: 'I am writing a report on the computer. All quiet today!', p3: 'Would you like a cup of water? The water cooler is over there.', p4: 'If you need help, call 555-POLICE in the game.', draussen: 'Hello! Nice to see you. The station is right here.' },
  ar: { empfang: 'الاستقبال', info: 'شرطة اللعبة: 555-شرطة', p1: 'مرحبًا! أهلًا بك في مركز الشرطة. الاستقبال يساعدك بكل سرور.', p2: 'أكتب تقريرًا على الحاسوب. كل شيء هادئ اليوم!', p3: 'هل تريد كوب ماء؟ مبرّد الماء هناك.', p4: 'إذا احتجت مساعدة، اتصل في اللعبة بـ 555-شرطة.', draussen: 'مرحبًا! سعيد برؤيتك. المركز هنا.' }
};
export const txW = k => (T[getLang()] || T.de)[k] || T.de[k];
export const POLIZEI_STIMME8 = { pitch: 0.85, rate: 0.98 };

function bildschirmTex(zeile) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#0d2a52'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#1d4ed8'; x.fillRect(0, 0, 256, 26); x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; x.fillText('🚓 ' + zeile, 8, 19);
  x.fillStyle = '#7fb3ff'; for (let i = 0; i < 6; i++) x.fillRect(12, 40 + i * 18, 80 + (i * 37) % 140, 8);
  x.fillStyle = '#2ecc71'; x.beginPath(); x.arc(220, 120, 18, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Büro-Schreibtisch: Holzplatte, Metallbeine, Bildschirm, Tastatur, Ablage, Becher
export function bueroTisch(zeile = 'Bericht') {
  const g = new THREE.Group(); const holz = mat('#8b6a4a'), metall = mat('#9aa3ad', { m: 0.7, r: 0.3 }), schwarz = mat('#1e2329');
  const platte = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.85), holz); platte.position.y = 0.76; g.add(platte);
  for (const [x, z] of [[-0.85, -0.38], [0.85, -0.38], [-0.85, 0.38], [0.85, 0.38]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.05), metall); b.position.set(x, 0.37, z); g.add(b); }
  const schrank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.7), mat('#6f8090')); schrank.position.set(0.6, 0.32, 0); g.add(schrank);
  const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.04), schwarz); fuss.position.set(0, 0.9, -0.25); g.add(fuss);
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.46, 0.04), schwarz); mon.position.set(0, 1.18, -0.27); g.add(mon);
  const schirm = new THREE.Mesh(new THREE.PlaneGeometry(0.69, 0.4), new THREE.MeshBasicMaterial({ map: bildschirmTex(zeile) })); schirm.position.set(0, 1.18, -0.248); g.add(schirm);
  const tast = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.025, 0.18), mat('#2b3038')); tast.position.set(-0.05, 0.8, 0.05); g.add(tast);
  const maus = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.11), mat('#2b3038')); maus.position.set(0.38, 0.8, 0.07); g.add(maus);
  const papier = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.22), mat('#f5f5f0')); papier.position.set(-0.65, 0.81, -0.1); g.add(papier);
  const becher = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), mat('#e74c3c')); becher.position.set(0.7, 0.84, 0.15); g.add(becher);
  return g;
}
function wasserSpender() { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), mat('#eef1f4')); k.position.y = 0.5; g.add(k);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 16), new THREE.MeshStandardMaterial({ color: '#7fc8ff', transparent: true, opacity: 0.6 })); fl.position.y = 1.25; g.add(fl); return g; }
function polizist(haut, haare) { const f = figur({ shirt: '#1d4ed8', hose: '#1b2638', haare, haut }); f.setKleider({ shirt: '#1d4ed8', hose: '#1b2638', hut: 'kappe', hutFarbe: '#0f1f4d' }); return f; }

const altPolizei = Innenraum.prototype.polizei;
Innenraum.prototype.polizei = function () {
  altPolizei.call(this);
  const sc = this.scene, W = this.W, D = this.D; this.sprecher8 = [];
  // Empfang-Schild über dem Schalter, Info-Tafel
  const emp = this.schild('🛎️ ' + txW('empfang'), '', '#1d4ed8', 3.2, 0.7); emp.position.set(-2, 2.55, 0.05); sc.add(emp);
  const info = this.schild('☎️ ' + txW('info'), '', '#0f1f4d', 4.6, 0.7); info.position.set(0, 2.6, D / 2 - 0.12); info.rotation.y = Math.PI; sc.add(info);
  // Büros hinter dem Schalter: zwei Schreibtische mit Computern und sitzenden Polizisten
  const plaetze = [[-8.6, -2.2, 'Bericht', '#c68642', '#2b1d14'], [-5.2, -2.2, 'Karte', '#8d5524', '#111']];
  for (const [x, z, zeile, haut, haare] of plaetze) {
    const t = bueroTisch(zeile); t.position.set(x, 0, z); sc.add(t); this.block(x, z, 1.8, 0.85);
    const s = stuhl('#2c3e50'); s.position.set(x, 0, z - 0.85); s.rotation.y = 0; sc.add(s);
    const p = polizist(haut, haare); p.group.position.set(x, -0.42, z - 0.8); p.group.rotation.y = 0; p.sitzen(true); sc.add(p.group); this.figuren.push(p);
  }
  // Glas-Büro vorne links mit Schreibtisch, Computer und stehender Polizistin
  const gx = -W / 2 + 3, gzv = 4.6, glas = new THREE.MeshStandardMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.25, roughness: 0.05 });
  const wand1 = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 0.06), glas); wand1.position.set(gx, 1.3, gzv - 2); sc.add(wand1);
  const wand2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 2.5), glas); wand2.position.set(gx + 3, 1.3, gzv - 0.75); sc.add(wand2);
  this.block(gx, gzv - 2, 6, 0.1); this.block(gx + 3, gzv - 0.75, 0.1, 2.5);
  const bt = bueroTisch('555'); bt.position.set(gx - 0.6, 0, gzv - 1.1); sc.add(bt); this.block(gx - 0.6, gzv - 1.1, 1.8, 0.85);
  const st2 = stuhl('#2c3e50'); st2.position.set(gx - 0.6, 0, gzv - 1.95); sc.add(st2);
  const pin = polizist('#f1c27d', '#6b3e1e'); pin.group.position.set(gx + 1.4, 0, gzv - 0.6); pin.group.rotation.y = Math.PI / 2; sc.add(pin.group); this.figuren.push(pin);
  // Warteecke rechts: drei Stühle (man kann sich hinsetzen), Pflanzen, Wasserspender, Bilder
  for (let i = 0; i < 3; i++) { const z = 3.6 + i * 1.0, x = W / 2 - 0.7; const s = stuhl('#1d4ed8'); s.position.set(x, 0, z); s.rotation.y = -Math.PI / 2; sc.add(s); this.block(x, z, 0.55, 0.55);
    this.punkte.push({ x: x - 0.9, z, r: 0.7, sitz: 'sitzen', px: x, pz: z, rot: -Math.PI / 2, h: 0.47, moebel8: true }); }
  for (const [x, z] of [[W / 2 - 0.6, 2.4], [-W / 2 + 0.6, D / 2 - 1.2], [W / 2 - 0.6, D / 2 - 1.2]]) { const pf = pflanze(); pf.position.set(x, 0, z); sc.add(pf); this.block(x, z, 0.5, 0.5); }
  const ws = wasserSpender(); ws.position.set(W / 2 - 0.6, 0, 7.0); sc.add(ws); this.block(W / 2 - 0.6, 7.0, 0.45, 0.45);
  for (const x of [-4, 3]) { const b = wandbild(); b.position.set(x, 1.9, D / 2 - 0.08); b.rotation.y = Math.PI; sc.add(b); }
  // Polizisten sprechen mit Stimme, wenn man nahe kommt
  this.sprecher8 = [{ x: -2, z: 1.9, r: 2.4, k: 'p1' }, { x: -6.9, z: 1.3, r: 2.2, k: 'p2' }, { x: W / 2 - 1.6, z: 6.8, r: 2.0, k: 'p3' }, { x: gx + 1.4, z: gzv + 0.6, r: 2.4, k: 'p4' }];
  this.wache8 = true;
};

export function wache8Einbauen(Spiel) {
  const P = Spiel.prototype;
  const altUpd = P.polizeistationUpdate;
  P.polizeistationUpdate = function () {
    altUpd?.call(this);
    const i = this.innen; if (this.wo !== 'innen' || this.innenOrt?.id !== 'polizei' || !i?.sprecher8) return;
    this.wacheGesagt ||= new Set(); const jetzt = performance.now();
    if (this.wacheSprichtBis > jetzt) return;
    for (const s of i.sprecher8) { if (this.wacheGesagt.has(s.k)) continue; if (Math.hypot(this.p.x - s.x, this.p.z - s.z) < s.r) { this.wacheGesagt.add(s.k); const text = txW(s.k); this.wacheSprichtBis = jetzt + 3500; this.wacheLetzte = s.k; sprechblase('👮 ' + text, 5000); sprichRolle(text, POLIZEI_STIMME8, getLang()); break; } }
  };
  const altRaus = P.raus; P.raus = function (...a) { if (this.innenOrt?.id === 'polizei') this.wacheGesagt = null; return altRaus.apply(this, a); };
  // Draussen: drittes Polizeiauto und ein Polizist, der grüsst
  const altParken = P.polizeiAutosParken;
  P.polizeiAutosParken = function (o) {
    altParken.call(this, o);
    const p = polizist('#e0ac84', '#3b2617'); p.group.position.set(o.x + o.nx * 3 + o.nz * 2.2, 0, o.z + o.nz * 3 - o.nx * 2.2); p.group.rotation.y = Math.atan2(o.nx, o.nz); this.welt.add(p.group); this.wachePolizist = { f: p, x: p.group.position.x, z: p.group.position.z };
  };
  P.wacheDraussenUpdate = function (dt) {
    const w = this.wachePolizist; if (!w || this.wo !== 'welt') return; w.f.update(dt, 0, false);
    const d = Math.hypot(this.p.x - w.x, this.p.z - w.z);
    if (d < 6) { w.f.group.rotation.y = Math.atan2(this.p.x - w.x, this.p.z - w.z); if (!w.gegruesst) { w.gegruesst = true; w.winkBis = this.zeit + 2.5; this.wacheGegruesst = (this.wacheGegruesst || 0) + 1; sprechblase('👮 ' + txW('draussen'), 4500); sprichRolle(txW('draussen'), POLIZEI_STIMME8, getLang()); } if (w.winkBis > this.zeit) w.f.winken(this.zeit); }
    else if (d > 25) w.gegruesst = false;
  };
}

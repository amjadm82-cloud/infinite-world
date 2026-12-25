// Einfache, freundliche 3D-Modelle aus Grundformen: Figur, Autos, Tiere, Artikel, Häuser.
import * as THREE from '../vendor/three.module.min.js';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: opts.r ?? 0.6, metalness: opts.m ?? 0, emissive: opts.e ?? 0x000000, emissiveIntensity: opts.ei ?? 1, transparent: !!opts.t, opacity: opts.o ?? 1, flatShading: !!opts.flat }));
  return matCache.get(key);
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(0.5, 16, 12),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cone: new THREE.ConeGeometry(0.5, 1, 16),
  tor: new THREE.TorusGeometry(0.35, 0.12, 10, 24)
};
function m(geo, material, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0, parent) {
  const me = new THREE.Mesh(geo, material); me.scale.set(sx, sy, sz); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true;
  if (parent) parent.add(me); return me;
}
const B = (...a) => m(G.box, ...a), S = (...a) => m(G.sph, ...a), C = (...a) => m(G.cyl, ...a), K = (...a) => m(G.cone, ...a);

// ---------- Figur ----------
// Realistischer Mann (ca. 1,85 m, kräftig): Lederjacke mit Narbung, Nähten und Stehkragen, T-Shirt, Jeans, Lederstiefel,
// kurze Haare. Gelenke an Hüfte, Knie, Schulter und Ellbogen für einen natürlichen Gang. Alles aus Formen + Canvas-Texturen
// (kein Download, läuft offline).
const texCache = new Map();
function canvasTex(key, w, h, zeichne, rx = 1, ry = 1) {
  if (!texCache.has(key)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); zeichne(g, w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    texCache.set(key, t);
  }
  return texCache.get(key);
}
let seed = 7; const zf = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function rauschen(g, w, h, n, min, max, a = 0.5) { for (let i = 0; i < n; i++) { const v = (min + zf() * (max - min)) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(zf() * w, zf() * h, 1 + zf() * 1.5, 1 + zf() * 1.5); } }
function naht(g, x0, y0, x1, y1) { g.strokeStyle = 'rgba(40,30,20,0.55)'; g.lineWidth = 1.4; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0 + 3, y0); g.lineTo(x1 + 3, y1); g.stroke(); }
const TEX = {
  leder: () => canvasTex('leder', 512, 512, (g, w, h) => {
    g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, w, h);
    rauschen(g, w, h, 26000, 160, 245, 0.35);
    for (let i = 0; i < 140; i++) {           // Falten und abgetragene Stellen
      const x = zf() * w, y = zf() * h, l = 20 + zf() * 70, d = (zf() - 0.5) * 14;
      g.strokeStyle = `rgba(0,0,0,${0.06 + zf() * 0.12})`; g.lineWidth = 1 + zf() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + d, x + l, y + d * 0.3); g.stroke();
      g.strokeStyle = `rgba(255,255,255,${0.05 + zf() * 0.1})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + l / 2, y + d + 2, x + l, y + d * 0.3 + 2); g.stroke();
    }
    const gr = g.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, w * 0.7); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    naht(g, w * 0.25, 0, w * 0.25, h); naht(g, w * 0.75, 0, w * 0.75, h); naht(g, 0, h * 0.06, w, h * 0.06); naht(g, 0, h * 0.62, w, h * 0.62);
  }),
  jeans: () => canvasTex('jeans', 256, 256, (g, w, h) => {
    g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, w, h);
    for (let i = -h; i < w; i += 3) { g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 1; g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
    rauschen(g, w, h, 9000, 150, 255, 0.3);
    for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2; const y = zf() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (zf() - 0.5) * 8); g.stroke(); }
    naht(g, w * 0.25, 0, w * 0.25, h); naht(g, w * 0.75, 0, w * 0.75, h);
  }, 2, 2),
  haar: () => canvasTex('haar', 256, 256, (g, w, h) => {
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const x = zf() * w, y = zf() * h, v = (80 + zf() * 175) | 0; g.strokeStyle = `rgba(${v},${v},${v},0.5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (zf() - 0.5) * 3, y + 3 + zf() * 4); g.stroke(); }
  }, 2, 2),
  haut: () => canvasTex('haut', 128, 128, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); rauschen(g, w, h, 3000, 215, 255, 0.4); }),
  stoff: () => canvasTex('stoff', 128, 128, (g, w, h) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h); rauschen(g, w, h, 4000, 190, 255, 0.35); })
};
const texMatCache = new Map();
function matT(color, tex, r = 0.6, m = 0) {
  const key = color + tex + r + m;
  if (!texMatCache.has(key)) { const t = TEX[tex](); texMatCache.set(key, new THREE.MeshStandardMaterial({ color, map: t, roughnessMap: t, bumpMap: t, bumpScale: tex === 'leder' ? 1.4 : tex === 'haar' ? 0.3 : 0.6, roughness: r, metalness: m })); }
  return texMatCache.get(key);
}
// Rotationskörper aus Profil [Radius, Höhe] (Höhe von oben nach unten oder umgekehrt), glatt und organisch
const dreh = (pts, seg = 20, phiStart = 0, phiLen = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLen);
const RUMPF = [[0.2, -0.12], [0.212, -0.06], [0.208, 0.04], [0.198, 0.14], [0.205, 0.26], [0.228, 0.38], [0.245, 0.48], [0.242, 0.55], [0.2, 0.6], [0.13, 0.64], [0.075, 0.655]];
const GH = {
  jacke: dreh(RUMPF, 28, 0.32, Math.PI * 2 - 0.64),                       // vorne offen
  shirt: dreh(RUMPF.map(([r, y]) => [r * 0.95, y]).slice(2), 24),
  becken: dreh([[0.001, -0.16], [0.12, -0.14], [0.19, -0.06], [0.195, 0.04], [0.18, 0.08]], 20),
  ober: dreh([[0.062, -0.47], [0.07, -0.4], [0.082, -0.26], [0.094, -0.1], [0.1, 0], [0.09, 0.05]], 16),
  unter: dreh([[0.056, -0.4], [0.058, -0.3], [0.064, -0.2], [0.068, -0.12], [0.062, -0.02], [0.06, 0.03]], 16),
  oberarm: dreh([[0.058, -0.33], [0.064, -0.28], [0.072, -0.16], [0.078, -0.05], [0.07, 0.02], [0.04, 0.05]], 16),
  unterarm: dreh([[0.056, -0.27], [0.058, -0.22], [0.062, -0.12], [0.064, -0.03], [0.062, 0.02]], 16),
  kragen: new THREE.CylinderGeometry(0.105, 0.125, 0.08, 20, 1, true, 0.55, Math.PI * 2 - 1.1),
  kaps: new THREE.CapsuleGeometry(0.5, 1, 6, 14),
  kopf: new THREE.SphereGeometry(0.5, 28, 22),
  hand: new THREE.SphereGeometry(0.5, 14, 10),
  nase: new THREE.ConeGeometry(0.5, 1, 4)
};
const KA = (...a) => m(GH.kaps, ...a);
export function figur({ haut = '#c98e68', haare = '#2b1d14', shirt = '#5a3620', hose = '#22262e', hut = null, brille = false, tee = '#1d1f24', maedchen = false } = {}) {
  const g = new THREE.Group(); const H = 0.98;
  const jackeMat = c => matT(c, 'leder', 0.55, 0.05);
  const jeansMat = c => matT(c, 'jeans', 0.92);
  const hautMat = matT(haut, 'haut', 0.55);
  const stiefelMat = matT('#3d2a1c', 'leder', 0.45, 0.05), sohleMat = mat('#16110d', { r: 0.9 });
  const mk = (geo, mt, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, parent = g) => m(geo, mt, sx, sy, sz, x, y, z, parent);

  // Becken und Beine (Hüfte → Knie → Stiefel)
  const huefte = new THREE.Group(); huefte.position.y = H; g.add(huefte);
  const becken = mk(GH.becken, jeansMat(hose), 0, 0.0, 0, 1, 1, 0.62, huefte); becken.userData.hose = true;
  const beine = [], knie = [];
  for (const s of [-1, 1]) {
    const bein = new THREE.Group(); bein.position.set(0.1 * s, 0, 0); huefte.add(bein);
    const ob = mk(GH.ober, jeansMat(hose), 0, 0, 0, 1, 1, 1.05, bein); ob.userData.hose = true;
    const kn = new THREE.Group(); kn.position.y = -0.46; bein.add(kn);
    const ub = mk(GH.unter, jeansMat(hose), 0, 0, 0, 1, 1, 1, kn); ub.userData.hose = true;
    mk(GH.kaps, stiefelMat, 0, -0.43, 0.005, 0.12, 0.06, 0.11, kn);                        // Schaft
    const fuss = mk(GH.kaps, stiefelMat, 0, -0.48, 0.045, 0.115, 0.13, 0.085, kn); fuss.rotation.x = Math.PI / 2;
    mk(G.box, sohleMat, 0, -0.51, 0.045, 0.12, 0.028, 0.31, kn);                             // Sohle
    mk(G.box, sohleMat, 0, -0.505, -0.075, 0.105, 0.04, 0.07, kn);                          // Absatz
    beine.push(bein); knie.push(kn);
  }

  // Oberkörper
  const koerper = new THREE.Group(); koerper.position.y = H; g.add(koerper);
  mk(G.cyl, mat('#2a1d14', { r: 0.5 }), 0, 0.0, 0, 0.405, 0.055, 0.255, koerper);                       // Gürtel
  mk(G.box, mat('#b8b2a4', { r: 0.25, m: 0.9 }), 0, 0.0, 0.138, 0.06, 0.045, 0.012, koerper);         // Schnalle
  mk(GH.shirt, matT(tee, 'stoff', 0.9), 0, 0, 0, 1.05, 1, 0.62, koerper);                             // T-Shirt
  const jacke = mk(GH.jacke, jackeMat(shirt), 0, 0, 0, 1.07, 1, 0.64, koerper); jacke.userData.shirt = true;
  for (const s of [-1, 1]) {                                                                           // Revers / Reissverschlusskanten
    const rv = mk(G.box, jackeMat(shirt), 0.062 * s, 0.3, 0.128, 0.035, 0.62, 0.02, koerper); rv.rotation.z = -0.07 * s; rv.rotation.x = -0.12; rv.userData.shirt = true;
    mk(G.box, mat('#8d8a82', { r: 0.3, m: 0.8 }), 0.05 * s, 0.25, 0.136, 0.006, 0.5, 0.006, koerper);  // Reissverschluss
  }
  const kragen = mk(GH.kragen, jackeMat(shirt), 0, 0.655, -0.005, 0.95, 1, 0.85, koerper); kragen.material.side = THREE.DoubleSide; kragen.userData.shirt = true;
  mk(GH.unter, hautMat, 0, 0.71, 0.005, 1.22, 0.28, 1.15, koerper);                                         // Hals

  // Arme (Schulter → Ellbogen → Hand)
  const arme = [], ellbogen = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.245 * s, 0.555, -0.005); koerper.add(arm);
    const sch = mk(G.sph, jackeMat(shirt), -0.015 * s, 0.0, 0, 0.15, 0.13, 0.15, arm); sch.userData.shirt = true;
    const oa = mk(GH.oberarm, jackeMat(shirt), 0, 0, 0, 1.05, 1, 1.05, arm); oa.userData.shirt = true;
    const el = new THREE.Group(); el.position.y = -0.31; arm.add(el);
    const ua = mk(GH.unterarm, jackeMat(shirt), 0, 0, 0, 1, 1, 1, el); ua.userData.shirt = true;
    const bund = mk(GH.kaps, jackeMat(shirt), 0, -0.265, 0, 0.12, 0.014, 0.12, el); bund.userData.shirt = true;
    mk(GH.unter, hautMat, 0, -0.27, 0, 0.75, 0.12, 0.7, el);                                         // Handgelenk
    mk(GH.hand, hautMat, 0, -0.34, 0.005, 0.055, 0.11, 0.085, el);                                   // Hand
    const da = mk(GH.kaps, hautMat, -0.022 * s, -0.33, 0.035, 0.022, 0.03, 0.022, el); da.rotation.z = 0.35 * s; // Daumen
    arme.push(arm); ellbogen.push(el);
  }

  // Kopf (in alten Einheiten gebaut und verkleinert, damit Hüte und Brillen weiter passen)
  const kopf = new THREE.Group(); kopf.position.y = 0.7; kopf.scale.setScalar(0.7); koerper.add(kopf);
  mk(GH.kopf, hautMat, 0, 0.2, -0.01, 0.31, 0.37, 0.35, kopf);                       // Schädel
  mk(GH.kopf, hautMat, 0, 0.1, 0.03, 0.25, 0.17, 0.26, kopf);                      // Kiefer
  mk(GH.kopf, hautMat, 0, 0.045, 0.085, 0.11, 0.07, 0.09, kopf);                     // Kinn
  const bart = mk(GH.kopf, mat('#000', { t: true, o: 0.13, r: 1 }), 0, 0.08, 0.04, 0.255, 0.165, 0.265, kopf); // Bartschatten (nur Junge)
  for (const s of [-1, 1]) {
    mk(GH.kopf, hautMat, 0.155 * s, 0.17, -0.01, 0.05, 0.1, 0.07, kopf);            // Ohren
    mk(GH.kopf, mat('#efe9e0', { r: 0.3 }), 0.062 * s, 0.215, 0.152, 0.05, 0.028, 0.02, kopf);  // Augen
    mk(GH.kopf, mat('#3b2a1c', { r: 0.2 }), 0.062 * s, 0.215, 0.161, 0.024, 0.024, 0.01, kopf); // Iris
    const br = mk(G.box, matT(haare, 'haar', 0.9), 0.065 * s, 0.252, 0.158, 0.085, 0.018, 0.02, kopf); br.rotation.z = -0.12 * s; // Brauen
  }
  const nase = mk(GH.kopf, hautMat, 0, 0.17, 0.162, 0.045, 0.1, 0.06, kopf); nase.rotation.x = 0.25; mk(GH.kopf, hautMat, 0, 0.135, 0.17, 0.06, 0.035, 0.045, kopf); // Nase
  mk(GH.kopf, mat('#8e5040', { r: 0.5 }), 0, 0.095, 0.158, 0.075, 0.016, 0.02, kopf);  // Mund
  const haarMat = matT(haare, 'haar', 0.95);
  const kap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), haarMat);
  kap.scale.set(0.325, 0.37, 0.365); kap.position.set(0, 0.235, -0.02); kap.rotation.x = -0.32; kap.castShadow = true; kopf.add(kap); // kurzer Haarschnitt
  mk(GH.kopf, haarMat, 0, 0.17, -0.07, 0.315, 0.26, 0.24, kopf);                                    // Hinterkopf

  // Mädchen: lange Haare mit Pferdeschwanz, Wimpern, Lippen; keine Bartschatten
  const mTeile = new THREE.Group(); mTeile.visible = false; kopf.add(mTeile);
  mk(GH.kopf, haarMat, 0, 0.19, -0.085, 0.34, 0.36, 0.3, mTeile);                                    // volleres Haar hinten oben (nicht vors Gesicht)
  for (const s of [-1, 1]) { const st = mk(GH.kaps, haarMat, 0.158 * s, 0.03, -0.05, 0.06, 0.22, 0.1, mTeile); st.rotation.z = 0.06 * s; // Strähnen seitlich bis zur Schulter
    mk(G.box, mat('#1b1410', { r: 0.4 }), 0.062 * s, 0.229, 0.163, 0.055, 0.007, 0.006, mTeile); }      // Wimpern
  const hinten = mk(GH.kaps, haarMat, 0, 0.0, -0.13, 0.27, 0.3, 0.12, mTeile);                       // lange Haare hinten
  const zopf = mk(GH.kaps, haarMat, 0, 0.05, -0.27, 0.085, 0.24, 0.085, mTeile); zopf.rotation.x = 0.5; // Pferdeschwanz
  mk(G.sph, mat('#e84393', { r: 0.5 }), 0, 0.2, -0.235, 0.075, 0.06, 0.06, mTeile);                  // Haargummi
  mk(GH.kopf, mat('#c0566a', { r: 0.45 }), 0, 0.095, 0.16, 0.07, 0.018, 0.02, mTeile);               // Lippen
  const rock = mk(new THREE.CylinderGeometry(0.17, 0.27, 0.3, 20, 1, true), jeansMat(hose), 0, -0.1, 0, 1, 1, 0.75, huefte); rock.material.side = THREE.DoubleSide; rock.visible = false; rock.userData.hose = true; // Rock
  const extras = new THREE.Group(); kopf.add(extras);
  const f = { group: g, beine, arme, koerper, kopf, extras, phase: 0, haut, hut: null, brille: false, maedchen: false };
  f.setMaedchen = (ja) => { ja = !!ja; f.maedchen = ja; mTeile.visible = ja; rock.visible = ja; bart.visible = !ja; kap.scale.set(ja ? 0.34 : 0.325, ja ? 0.38 : 0.37, ja ? 0.38 : 0.365); };
  f.setKleider = (k) => {
    g.traverse(o => { if (o.userData.shirt && k.shirt) o.material = jackeMat(k.shirt); if (o.userData.hose && k.hose) o.material = jeansMat(k.hose); });
    extras.clear();
    if (k.hut === 'kappe') { S(mat(k.hutFarbe || '#e67e22'), 0.4, 0.2, 0.38, 0, 0.36, -0.01, extras); B(mat(k.hutFarbe || '#e67e22'), 0.3, 0.03, 0.18, 0, 0.35, 0.2, extras); }
    if (k.hut === 'krone') { const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.14, 8, 1, true), mat(k.hutFarbe || '#f5c542', { m: 0.7, r: 0.3 })); kr.position.y = 0.47; extras.add(kr); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K(mat(k.hutFarbe || '#f5c542', { m: 0.7, r: 0.3 }), 0.06, 0.1, 0.06, Math.cos(a) * 0.16, 0.58, Math.sin(a) * 0.16, extras); } }
    if (k.brille) { B(mat('#111', { r: 0.2 }), 0.32, 0.07, 0.03, 0, 0.22, 0.19, extras); }
  };
  let zeit = 0;
  f.update = (dt, speed, inAir) => {
    zeit += dt; f.phase += dt * (3.2 + speed * 1.5);
    const sw = Math.min(1, speed / 3) * 0.55;
    const a = Math.sin(f.phase) * sw;
    beine[0].rotation.x = a; beine[1].rotation.x = -a;
    // Knie beugen sich, wenn das Bein nach vorne schwingt (nur beim Gehen)
    knie[0].rotation.x = (0.05 + Math.max(0, Math.sin(f.phase - 1.3))) * sw * 1.3;
    knie[1].rotation.x = (0.05 + Math.max(0, Math.sin(f.phase + Math.PI - 1.3))) * sw * 1.3;
    arme[0].rotation.x = -a * 0.75; arme[1].rotation.x = a * 0.75;
    arme[0].rotation.z = -0.07; arme[1].rotation.z = 0.07;
    ellbogen[0].rotation.x = -0.12 - sw * 0.35 - Math.max(0, a) * 0.4; ellbogen[1].rotation.x = -0.12 - sw * 0.35 - Math.max(0, -a) * 0.4;
    const atem = Math.sin(zeit * 1.6) * 0.004 * (1 - sw);                       // ruhiges Atmen im Stehen
    koerper.position.y = H + Math.abs(Math.cos(f.phase)) * 0.03 * sw + atem; koerper.rotation.y = a * 0.1; koerper.rotation.x = sw * 0.06;
    huefte.rotation.y = -a * 0.08; kopf.rotation.y = -a * 0.06;
    if (inAir) { beine[0].rotation.x = -0.6; beine[1].rotation.x = 0.1; knie[0].rotation.x = 1.1; knie[1].rotation.x = 0.6; arme[0].rotation.x = arme[1].rotation.x = -2.6; ellbogen[0].rotation.x = ellbogen[1].rotation.x = -0.3; }
  };
  if (maedchen) f.setMaedchen(true);
  f.sitzen = (ja) => { beine[0].rotation.x = beine[1].rotation.x = ja ? -1.45 : 0; knie[0].rotation.x = knie[1].rotation.x = ja ? 1.45 : 0; arme[0].rotation.x = arme[1].rotation.x = ja ? -0.6 : 0; ellbogen[0].rotation.x = ellbogen[1].rotation.x = ja ? -0.7 : 0; };
  f.winken = (t) => { arme[1].rotation.z = -2.6 + Math.sin(t * 8) * 0.3; ellbogen[1].rotation.x = -0.4; };
  return f;
}

let COOL = null;
function coolTextur() { if (COOL) return COOL; const c = document.createElement('canvas'); c.width = 512; c.height = 100; const x = c.getContext('2d');
  x.font = 'italic 900 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = '#111'; x.strokeText('COOL RYAN', 256, 52); x.fillStyle = '#ffffff'; x.fillText('COOL RYAN', 256, 52);
  COOL = new THREE.CanvasTexture(c); COOL.colorSpace = THREE.SRGBColorSpace; return COOL; }
// ---------- Autos ----------
const AUTO = {
  kleinwagen: { L: 3.6, W: 1.7, H: 0.75, cabH: 0.65, cabL: 0.55, cabZ: -0.1, rad: 0.32 },
  cabrio: { L: 4.2, W: 1.8, H: 0.7, cabH: 0, cabL: 0.45, cabZ: -0.2, rad: 0.33 },
  limousine: { L: 4.7, W: 1.85, H: 0.75, cabH: 0.6, cabL: 0.5, cabZ: -0.15, rad: 0.34 },
  suv: { L: 4.6, W: 1.95, H: 0.95, cabH: 0.75, cabL: 0.6, cabZ: -0.2, rad: 0.42 },
  bus: { L: 5.0, W: 2.0, H: 1.1, cabH: 0.95, cabL: 0.82, cabZ: -0.3, rad: 0.38 },
  jeep: { L: 4.2, W: 1.95, H: 0.95, cabH: 0.75, cabL: 0.55, cabZ: -0.3, rad: 0.46, jeep: true },
  sportwagen: { L: 4.4, W: 1.95, H: 0.6, cabH: 0.48, cabL: 0.4, cabZ: -0.25, rad: 0.36 },
  rennwagen: { L: 4.8, W: 2.0, H: 0.5, cabH: 0.0, cabL: 0.25, cabZ: -0.3, rad: 0.38, renn: true },
  supersport: { L: 4.7, W: 2.06, H: 0.5, cabH: 0.42, cabL: 0.36, cabZ: -0.12, rad: 0.37, super: true }, // Adams Supersportwagen (Bauauftrag 5)
  coolryan: { L: 4.6, W: 2.02, H: 0.46, cabH: 0.4, cabL: 0.34, cabZ: -0.1, rad: 0.37, super: true, cool: true } // Bauauftrag 6: Supersportwagen «Cool Ryan» (Fantasiemarke)
};
// Flache, keilförmige Karosserie mit Glaskuppel (Seitenprofil extrudiert, abgerundete Kanten) – Adams Supersportwagen
function superKarosserie(d, y0, lack, glas, body) {
  const L = d.L, H = d.H, W = d.W;
  const profil = (pts, breite, mt, rund) => {
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) sh.lineTo(x, y); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: breite - rund * 2, bevelEnabled: true, bevelThickness: rund, bevelSize: rund, bevelSegments: 4, curveSegments: 4 });
    geo.rotateY(-Math.PI / 2); geo.translate(breite / 2 - rund, y0, 0); const m = new THREE.Mesh(geo, mt); m.castShadow = true; body.add(m); return m;
  };
  profil([[-L / 2, 0.06], [-L / 2, H * 0.85], [-L * 0.3, H], [L * 0.18, H * 0.92], [L * 0.42, H * 0.55], [L / 2 - 0.05, H * 0.3], [L / 2 - 0.05, 0.06]], W - 0.1, lack, 0.1);
  profil([[-L * 0.27, H * 0.95], [-L * 0.1, H + 0.38], [L * 0.04, H + 0.4], [L * 0.2, H * 0.92]], W * 0.78, glas, 0.06);
  profil([[-L * 0.12, H + 0.36], [L * 0.03, H + 0.385], [L * 0.03, H + 0.42], [-L * 0.12, H + 0.4]], W * 0.6, lack, 0.04); // Dachstreifen
}
export function auto(art = 'kleinwagen', farbe = '#e74c3c') {
  const d = AUTO[art] || AUTO.kleinwagen;
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const lack = d.super ? new THREE.MeshPhysicalMaterial({ color: farbe, metalness: 0.75, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }) /* Metallic mit Klarlack: glänzt stark */ : mat(farbe, { r: 0.16, m: 0.55 }) /* glänzender Lack (Bauauftrag 3) */, glas = mat('#22303f', { r: 0.1, m: 0.6 }), chrom = mat('#cfd6dd', { r: 0.2, m: 0.9 }), schwarz = mat('#1a1a1a');
  const y0 = d.rad + 0.05;
  if (d.super) superKarosserie(d, y0, lack, glas, body);
  else { B(lack, d.W, d.H, d.L, 0, y0 + d.H / 2, 0, body);
  // abgerundete Kanten-Andeutung
  B(lack, d.W * 0.96, d.H * 0.2, d.L * 1.02, 0, y0 + d.H * 0.9, 0, body); }
  if (d.super) {} else if (d.cabH > 0) {
    const cl = d.L * d.cabL;
    B(glas, d.W * 0.9, d.cabH, cl, 0, y0 + d.H + d.cabH / 2, d.L * d.cabZ * 0.5, body);
    B(lack, d.W * 0.92, 0.08, cl * 0.95, 0, y0 + d.H + d.cabH, d.L * d.cabZ * 0.5, body);
    for (const s of [-1, 1]) B(lack, 0.08, d.cabH, 0.1, s * d.W * 0.45, y0 + d.H + d.cabH / 2, d.L * d.cabZ * 0.5 + cl / 2 - 0.05, body);
  } else {
    B(glas, d.W * 0.85, 0.35, 0.08, 0, y0 + d.H + 0.17, d.L * 0.12, body); // Windschutzscheibe
    for (const s of [-1, 1]) B(mat('#3b2f2f'), 0.5, 0.5, 0.6, s * 0.4, y0 + d.H, -d.L * 0.1, body); // Sitze
  }
  if (d.renn) { B(lack, d.W * 1.05, 0.08, 0.5, 0, y0 + d.H + 0.5, -d.L * 0.47, body); for (const s of [-1, 1]) B(schwarz, 0.06, 0.5, 0.3, s * 0.7, y0 + d.H + 0.25, -d.L * 0.47, body); }
  if (d.super) { // Heckflügel, Lufteinlässe, Frontsplitter, blaue Felgen-Akzente, Leuchtstreifen
    B(lack, d.W * 0.98, 0.06, 0.42, 0, y0 + d.H + 0.42, -d.L * 0.46, body); for (const s of [-1, 1]) B(schwarz, 0.05, 0.4, 0.2, s * 0.62, y0 + d.H + 0.2, -d.L * 0.46, body);
    for (const s of [-1, 1]) { B(schwarz, 0.04, 0.22, 0.8, s * d.W * 0.5, y0 + d.H * 0.55, -d.L * 0.08, body); B(mat('#8fd3ff', { e: '#5ab8ff', ei: 1.2 }), 0.5, 0.04, 0.04, s * d.W * 0.3, y0 + d.H * 0.75, d.L * 0.5, body); }
    B(schwarz, d.W * 0.95, 0.05, 0.25, 0, y0 + 0.05, d.L * 0.5, body);
  }
  if (d.cool) { // «Cool Ryan»: Schriftzug an beiden Seiten, Wappen vorne, zwei Rennstreifen
    const streif = mat(farbe === '#f5c542' || farbe === '#d4a017' ? '#1b1b1b' : '#f5c542', { m: 0.6, r: 0.2 });
    for (const x of [-0.18, 0.18]) B(streif, 0.14, 0.02, d.L * 0.5, x, y0 + d.H + 0.005, d.L * 0.2, body);
    const tx = coolTextur(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.24), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); p.position.set(s * (d.W / 2 + 0.035), y0 + d.H * 0.45, d.L * 0.18); p.rotation.y = s * Math.PI / 2; body.add(p); }
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.13, 6), mat('#f5c542', { m: 0.9, r: 0.15 })); w.position.set(0, y0 + d.H * 0.62, d.L / 2 - 0.02); w.rotation.x = -0.6; body.add(w);
  }
  if (d.jeep) { const sp = C(schwarz, 0.6, 0.25, 0.6, 0, y0 + d.H * 0.6, -d.L / 2 - 0.15, body); sp.rotation.x = Math.PI / 2; B(chrom, d.W * 0.95, 0.12, 0.15, 0, y0 + d.H + d.cabH + 0.1, d.L * 0.1, body); }
  // Lichter
  const lv = d.super ? 0.5 : 0.65, lz = d.super ? 0.09 : 0;
  for (const s of [-1, 1]) {
    B(mat('#fff8d0', { e: '#fff3b0', ei: 0.6 }), 0.32, d.super ? 0.07 : 0.14, 0.05, s * d.W * 0.33, y0 + d.H * lv - (d.super ? 0.05 : 0), d.L / 2 + 0.01 - lz, body);
    B(mat('#d62828', { e: '#a00', ei: 0.5 }), d.super ? 0.6 : 0.3, d.super ? 0.06 : 0.12, 0.05, s * d.W * (d.super ? 0.28 : 0.35), y0 + d.H * 0.7, -d.L / 2 - 0.06, body);
  }
  if (!d.super) { B(chrom, d.W * 1.01, 0.12, 0.12, 0, y0 + 0.08, d.L / 2, body); B(chrom, d.W * 1.01, 0.12, 0.12, 0, y0 + 0.08, -d.L / 2, body); }
  // Fantasie-Abzeichen (Stern), keine echten Marken
  const stern = new THREE.Mesh(new THREE.CircleGeometry(0.09, 5), mat('#ffd43b', { m: 0.8, r: 0.2 })); stern.position.set(0, y0 + d.H * 0.55, d.L / 2 + 0.07); body.add(stern);
  const raeder = [];
  const radGeo = new THREE.CylinderGeometry(d.rad, d.rad, 0.26, 18); radGeo.rotateZ(Math.PI / 2);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const r = new THREE.Group(); r.position.set(sx * (d.W / 2 - 0.05), d.rad, sz * d.L * 0.33); g.add(r);
    const rm = new THREE.Mesh(radGeo, schwarz); rm.castShadow = true; r.add(rm);
    const hub = C(chrom, d.rad * 1.1, 0.27, d.rad * 1.1, 0, 0, 0, r); hub.rotation.z = Math.PI / 2; hub.scale.set(d.rad * 1.1, 0.27, d.rad * 1.1);
    raeder.push(r);
  }
  g.userData = { art, farbe, L: d.L, W: d.W, raeder, body, sitzY: y0 + 0.2, sitzZ: d.L * d.cabZ * 0.5 };
  return g;
}
export const autoMasse = art => AUTO[art] || AUTO.kleinwagen;

// ---------- Tiere ----------
const TIER = {
  hund: { k: [0.35, 0.32, 0.7], bein: 0.32, kopf: 0.3, ohr: 'haengend', schwanz: 0.3 },
  katze: { k: [0.28, 0.26, 0.55], bein: 0.24, kopf: 0.26, ohr: 'spitz', schwanz: 0.45 },
  hase: { k: [0.3, 0.3, 0.42], bein: 0.1, kopf: 0.24, ohr: 'lang', schwanz: 0.1 },
  pony: { k: [0.5, 0.55, 1.1], bein: 0.75, kopf: 0.36, ohr: 'spitz', schwanz: 0.5, hals: true },
  schildkroete: { k: [0.4, 0.2, 0.5], bein: 0.08, kopf: 0.15, panzer: true },
  papagei: { vogel: true }
};
// ---------- Realistischer Hund (Bauauftrag 5, Adams Wunsch) ----------
// Weiche Körperformen (Kapseln/Kugeln), Fell-Textur, Schnauze mit Nase, Ohren je Rasse, Beine mit Gelenken und Pfoten,
// wedelnder Schwanz, Kopf nickt/schnuppert. userData.beine bleibt kompatibel, userData.update(dt, tempo) bewegt alles.
const FELL = {};
function fellTextur(farbe) {
  if (FELL[farbe]) return FELL[farbe];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = farbe; g.fillRect(0, 0, 128, 128);
  const basis = new THREE.Color(farbe);
  for (let i = 0; i < 1400; i++) { const x = Math.random() * 128, y = Math.random() * 128, l = 3 + Math.random() * 6, k = 0.75 + Math.random() * 0.5;
    g.strokeStyle = basis.clone().multiplyScalar(k).getStyle(); g.lineWidth = 0.8 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 2, y + l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (FELL[farbe] = t);
}
export const HUNDE_RASSEN = {
  labrador: { gr: 1, ohr: 'haengend', schnauze: 0.75, schwanz: 0.42, beinL: 1, fell: '#d9b26a' },
  schaefer: { gr: 1.08, ohr: 'spitz', schnauze: 0.9, schwanz: 0.48, beinL: 1.05, fell: '#7a5532', sattel: '#2a1d14' },
  dackel: { gr: 0.75, ohr: 'haengend', schnauze: 0.85, schwanz: 0.3, beinL: 0.45, lang: 1.35, fell: '#8b4a22' },
  pudel: { gr: 0.8, ohr: 'haengend', schnauze: 0.7, schwanz: 0.22, beinL: 1.05, fell: '#f2efe8', locken: true },
  husky: { gr: 1.02, ohr: 'spitz', schnauze: 0.8, schwanz: 0.45, beinL: 1, fell: '#9aa3ad', bauch: '#f3f3f3' },
  dalmatiner: { gr: 1.02, ohr: 'haengend', schnauze: 0.85, schwanz: 0.45, beinL: 1.1, fell: '#f5f5f2', punkte: '#1b1b1b' },
  mops: { gr: 0.7, ohr: 'haengend', schnauze: 0.35, schwanz: 0.18, beinL: 0.75, fell: '#cfb48a', maske: '#2b2420' },
  // Bauauftrag 6: mehr Rassen und Farben
  golden: { gr: 1.02, ohr: 'haengend', schnauze: 0.8, schwanz: 0.5, beinL: 1, fell: '#e0a24e', locken: true },
  beagle: { gr: 0.82, ohr: 'haengend', schnauze: 0.8, schwanz: 0.35, beinL: 0.8, fell: '#c47a3a', sattel: '#2a1d14', bauch: '#f4efe6' },
  collie: { gr: 0.95, ohr: 'spitz', schnauze: 0.85, schwanz: 0.5, beinL: 1, fell: '#1f1f22', bauch: '#f3f3f3' },
  spitz: { gr: 0.72, ohr: 'spitz', schnauze: 0.55, schwanz: 0.3, beinL: 0.8, fell: '#f6efe2', locken: true }
};
export function hund(farbe, rasse) {
  const R = HUNDE_RASSEN[rasse] || HUNDE_RASSEN[Object.keys(HUNDE_RASSEN).find(k => HUNDE_RASSEN[k].fell === farbe)] || HUNDE_RASSEN.labrador;
  const fc = farbe || R.fell, gr = R.gr * 0.62, lang = R.lang || 1, bl = 0.34 * R.beinL;
  const fellMat = new THREE.MeshStandardMaterial({ color: fc, map: fellTextur(fc), roughness: 0.95, bumpMap: fellTextur(fc), bumpScale: 0.6 });
  const dunkelMat = mat(R.sattel || R.maske || new THREE.Color(fc).multiplyScalar(0.55).getStyle(), { r: 0.9 });
  const bauchMat = R.bauch ? mat(R.bauch, { r: 0.95 }) : fellMat, nase = mat('#121212', { r: 0.25 }), auge = mat('#1a0f08', { r: 0.1, m: 0.2 });
  const g = new THREE.Group(), k = new THREE.Group(); k.scale.setScalar(gr); g.add(k);
  const y0 = bl + 0.2;
  const sph = new THREE.SphereGeometry(1, 18, 14), kap = new THREE.CapsuleGeometry(1, 1, 6, 14);
  const teil = (geo, mt, sx, sy, sz, x, y, z, par = k) => { const o = new THREE.Mesh(geo, mt); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
  // Rumpf: Brust vorne breiter, Bauch schmaler
  const rumpf = teil(kap, fellMat, 0.2, 0.26 * lang, 0.21, 0, y0, 0); rumpf.rotation.x = Math.PI / 2;
  teil(sph, fellMat, 0.23, 0.25, 0.26, 0, y0 + 0.02, 0.26 * lang); // Brust
  teil(sph, bauchMat, 0.17, 0.12, 0.3 * lang, 0, y0 - 0.1, 0.02);
  if (R.sattel) teil(sph, dunkelMat, 0.205, 0.14, 0.34 * lang, 0, y0 + 0.11, -0.02);
  if (R.punkte) { const pm = mat(R.punkte); for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, zz = (Math.random() - 0.5) * 0.6 * lang; teil(sph, pm, 0.035, 0.035, 0.02, Math.cos(a) * 0.2, y0 + Math.sin(a) * 0.2, zz).lookAt(0, y0, zz); } }
  if (R.locken) for (let i = 0; i < 10; i++) teil(sph, fellMat, 0.1, 0.1, 0.1, (Math.random() - 0.5) * 0.3, y0 + 0.12 + Math.random() * 0.08, (Math.random() - 0.5) * 0.5);
  // Hals + Kopf
  const hals = new THREE.Group(); hals.position.set(0, y0 + 0.12, 0.34 * lang); k.add(hals);
  const hm = teil(kap, fellMat, 0.11, 0.1, 0.11, 0, 0.08, 0.04, hals); hm.rotation.x = -0.6;
  const kopf = new THREE.Group(); kopf.position.set(0, 0.22, 0.12); hals.add(kopf);
  teil(sph, fellMat, 0.15, 0.14, 0.16, 0, 0, 0, kopf);                       // Schädel
  const sL = 0.17 * R.schnauze;
  teil(kap, R.maske ? dunkelMat : fellMat, 0.075, sL * 0.6, 0.07, 0, -0.04, 0.12 + sL * 0.35, kopf).rotation.x = Math.PI / 2; // Schnauze
  teil(sph, nase, 0.04, 0.032, 0.03, 0, -0.015, 0.14 + sL * 0.85, kopf);     // Nase
  teil(sph, mat('#5a2d2d', { r: 0.6 }), 0.05, 0.012, 0.05, 0, -0.085, 0.1 + sL * 0.5, kopf); // Maul
  for (const sx of [-1, 1]) {
    teil(sph, auge, 0.028, 0.028, 0.02, sx * 0.07, 0.04, 0.13, kopf); teil(sph, mat('#fff', { r: 0.1 }), 0.008, 0.008, 0.006, sx * 0.075, 0.05, 0.148, kopf);
    if (R.ohr === 'spitz') { const o = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 4), R.sattel ? dunkelMat : fellMat); o.position.set(sx * 0.08, 0.15, -0.02); o.rotation.z = -sx * 0.25; o.castShadow = true; o.userData.ohr = -sx; kopf.add(o); }
    else { const o = teil(sph, dunkelMat, 0.035, 0.1, 0.07, sx * 0.14, 0.0, -0.01, kopf); o.rotation.z = sx * 0.25; o.userData.ohr = sx; }
  }
  // Beine mit Knie und Pfote
  const beine = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const ob = new THREE.Group(); ob.position.set(sx * 0.12, y0 - 0.05, sz * 0.26 * lang); k.add(ob);
    teil(kap, fellMat, 0.055, bl * 0.28, 0.06, 0, -bl * 0.3, 0, ob);
    const unten = new THREE.Group(); unten.position.y = -bl * 0.6; ob.add(unten);
    teil(kap, fellMat, 0.04, bl * 0.22, 0.045, 0, -bl * 0.22, 0, unten);
    teil(sph, R.maske ? dunkelMat : fellMat, 0.055, 0.035, 0.07, 0, -bl * 0.47, 0.02, unten);
    ob.userData.unten = unten; beine.push(ob);
  }
  // Schwanz aus Segmenten (wedelt)
  const schwanz = new THREE.Group(); schwanz.position.set(0, y0 + 0.12, -0.33 * lang); k.add(schwanz); let kette = schwanz;
  for (let i = 0; i < 4; i++) { const sg = new THREE.Group(); sg.position.z = i ? -R.schwanz / 4 : 0; sg.rotation.x = 0.35; kette.add(sg);
    teil(kap, i === 3 && R.bauch ? bauchMat : fellMat, 0.035 - i * 0.005, R.schwanz / 8, 0.035 - i * 0.005, 0, 0, -R.schwanz / 8, sg).rotation.x = Math.PI / 2; kette = sg; }
  let t = Math.random() * 10;
  g.userData = { beine, hund: true, update(dt, tempo = 0) {
    t += dt; const lauf = Math.min(1, tempo); const f = 7 + tempo * 3;
    beine.forEach((b, i) => { const ph = t * f + (i === 0 || i === 3 ? 0 : Math.PI); b.rotation.x = Math.sin(ph) * 0.55 * lauf; b.userData.unten.rotation.x = Math.max(0, -Math.cos(ph)) * 0.6 * lauf; });
    schwanz.rotation.y = Math.sin(t * (lauf ? 9 : 6)) * (lauf ? 0.35 : 0.6); schwanz.rotation.x = -0.25;
    kopf.rotation.x = lauf ? Math.sin(t * f * 2) * 0.04 : Math.max(0, Math.sin(t * 0.7)) * 0.35; // stehend: schnuppert ab und zu
    kopf.children.forEach(o => { const sx = o.userData.ohr; if (sx) o.rotation.z = sx * (0.25 + (lauf ? Math.abs(Math.sin(t * f)) * 0.35 : Math.max(0, Math.sin(t * 1.3)) * 0.2)); }); // Ohren wippen
    kopf.rotation.y = lauf ? 0 : Math.sin(t * 0.4) * 0.3; k.position.y = lauf ? Math.abs(Math.sin(t * f)) * 0.02 : 0;
  } };
  return g;
}
export function tier(art = 'hund', farbe = '#c69c6d') {
  if (art === 'hund') return hund(farbe);
  const d = TIER[art] || TIER.hund; const g = new THREE.Group(); const fm = mat(farbe), dunkel = mat('#222');
  const beine = [];
  if (d.vogel) {
    S(fm, 0.28, 0.4, 0.28, 0, 0.45, 0, g); S(fm, 0.24, 0.24, 0.24, 0, 0.75, 0.05, g);
    K(mat('#f1c40f'), 0.08, 0.14, 0.08, 0, 0.73, 0.2, g).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { S(mat('#2980b9'), 0.06, 0.3, 0.2, s * 0.15, 0.45, -0.02, g); S(mat('#fff'), 0.06, 0.06, 0.04, s * 0.08, 0.8, 0.14, g); S(dunkel, 0.03, 0.03, 0.03, s * 0.09, 0.8, 0.16, g); }
    B(mat('#e74c3c'), 0.12, 0.3, 0.05, 0, 0.25, -0.15, g);
    for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * 0.07, 0.25, 0); C(mat('#e67e22'), 0.03, 0.25, 0.03, 0, -0.12, 0, b); g.add(b); beine.push(b); }
    g.userData = { beine, vogel: true }; return g;
  }
  const [kw, kh, kl] = d.k; const yb = d.bein + kh / 2;
  if (d.panzer) { S(mat('#556b2f', { flat: true }), kw * 1.2, kh * 1.6, kl * 1.2, 0, yb + 0.02, 0, g); }
  else S(fm, kw, kh, kl, 0, yb, 0, g);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const b = new THREE.Group(); b.position.set(sx * kw * 0.3, d.bein, sz * kl * 0.33); g.add(b);
    C(d.panzer ? mat('#8fbc8f') : fm, 0.09 + kw * 0.12, d.bein + 0.04, 0.09 + kw * 0.12, 0, -d.bein / 2, 0, b); beine.push(b);
  }
  const kopf = new THREE.Group(); kopf.position.set(0, yb + kh * (d.hals ? 0.9 : 0.35), kl / 2 + d.kopf * 0.3); g.add(kopf);
  if (d.hals) { const h = C(fm, 0.2, 0.6, 0.2, 0, -0.2, -0.1, kopf); h.rotation.x = 0.5; }
  S(d.panzer ? mat('#8fbc8f') : fm, d.kopf, d.kopf * 0.9, d.kopf * (d.hals ? 1.6 : 1.1), 0, 0, 0.05, kopf);
  S(mat('#222'), 0.07, 0.06, 0.05, 0, -0.02, d.kopf * (d.hals ? 0.8 : 0.58), kopf);
  for (const s of [-1, 1]) {
    S(mat('#fff'), 0.07, 0.07, 0.04, s * d.kopf * 0.25, d.kopf * 0.15, d.kopf * 0.45, kopf); S(dunkel, 0.04, 0.04, 0.03, s * d.kopf * 0.25, d.kopf * 0.15, d.kopf * 0.48, kopf);
    if (d.ohr === 'spitz') K(fm, 0.1, 0.16, 0.06, s * d.kopf * 0.3, d.kopf * 0.5, 0, kopf);
    if (d.ohr === 'haengend') { const o = S(mat(new THREE.Color(farbe).multiplyScalar(0.7).getStyle()), 0.1, 0.22, 0.06, s * d.kopf * 0.48, d.kopf * 0.05, 0, kopf); o.rotation.z = s * 0.3; }
    if (d.ohr === 'lang') S(fm, 0.08, 0.32, 0.05, s * 0.07, d.kopf * 0.75, -0.02, kopf);
  }
  if (d.schwanz) { const sw = C(fm, 0.06, d.schwanz, 0.06, 0, yb + kh * 0.2, -kl / 2 - d.schwanz * 0.35, g); sw.rotation.x = -0.9; if (art === 'hase') sw.scale.set(0.18, 0.18, 0.18); }
  g.userData = { beine };
  return g;
}

// ---------- Artikel ----------
export function artikel(a) {
  const art = a.art, farbe = a.farbe || '#e74c3c'; const g = new THREE.Group();
  switch (art) {
    case 'weltrakete': { const r = raketenModell(a.farbe); r.scale.setScalar(0.34); g.add(r); break; }
    case 'apfel': S(mat('#d62828'), 0.3, 0.3, 0.3, 0, 0.15, 0, g); C(mat('#5b3a1a'), 0.02, 0.08, 0.02, 0, 0.32, 0, g); break;
    case 'banane': { const b = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16, Math.PI * 0.8), mat('#f4d03f')); b.position.y = 0.1; b.rotation.z = Math.PI * 1.1; g.add(b); break; }
    case 'milch': B(mat('#ffffff'), 0.16, 0.3, 0.16, 0, 0.15, 0, g); B(mat('#2f80ed'), 0.165, 0.08, 0.165, 0, 0.18, 0, g); K(mat('#fff'), 0.16, 0.08, 0.16, 0, 0.34, 0, g).rotation.y = Math.PI / 4; break;
    case 'brot': S(mat(a.farbe || '#c68642'), 0.45, 0.22, 0.25, 0, 0.11, 0, g); break;
    case 'kaese': { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 3), mat('#f7d354')); k.position.y = 0.07; g.add(k); break; }
    case 'melone': S(mat('#2e8b57'), 0.4, 0.34, 0.5, 0, 0.17, 0, g); break;
    case 'saft': B(mat('#f39c12'), 0.14, 0.26, 0.1, 0, 0.13, 0, g); C(mat('#fff'), 0.02, 0.1, 0.02, 0.03, 0.3, 0, g); break;
    case 'karotte': for (let i = 0; i < 3; i++) { const k = K(mat('#e67e22'), 0.07, 0.3, 0.07, i * 0.08 - 0.08, 0.05, 0, g); k.rotation.x = Math.PI / 2; } break;
    case 'gipfeli': { const b = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.06, 8, 12, Math.PI), mat('#d4a056')); b.position.y = 0.06; b.rotation.x = -Math.PI / 2; g.add(b); break; }
    case 'brezel': { const b = new THREE.Mesh(G.tor, mat('#8b4513')); b.scale.set(0.5, 0.5, 0.5); b.position.y = 0.2; g.add(b); break; }
    case 'torte': C(mat('#f8c8dc'), 0.5, 0.25, 0.5, 0, 0.12, 0, g); C(mat('#fff'), 0.52, 0.05, 0.52, 0, 0.26, 0, g); for (let i = 0; i < 5; i++) { const an = i / 5 * 6.28; C(mat('#7fb3ff'), 0.03, 0.12, 0.03, Math.sin(an) * 0.15, 0.33, Math.cos(an) * 0.15, g); S(mat('#ffd43b', { e: '#ffb000' }), 0.04, 0.06, 0.04, Math.sin(an) * 0.15, 0.42, Math.cos(an) * 0.15, g); } break;
    case 'muffin': C(mat('#8e5b3a'), 0.18, 0.14, 0.18, 0, 0.07, 0, g); S(mat('#f8c8dc'), 0.22, 0.14, 0.22, 0, 0.16, 0, g); break;
    case 'pizza': { C(mat('#e2b26b'), 0.42, 0.04, 0.42, 0, 0.02, 0, g); C(mat('#c0392b'), 0.38, 0.02, 0.38, 0, 0.05, 0, g); C(mat('#f7e7b4'), 0.3, 0.015, 0.3, 0, 0.065, 0, g);
      for (let i = 0; i < 6; i++) { const an = i / 6 * 6.28; C(mat(farbe), 0.05, 0.02, 0.05, Math.cos(an) * 0.12, 0.08, Math.sin(an) * 0.12, g); } break; }
    case 'pizzakarton': B(mat('#d9b98a'), 0.5, 0.08, 0.5, 0, 0.04, 0, g); B(mat('#c0392b'), 0.2, 0.005, 0.2, 0, 0.083, 0, g); break;
    case 'klo': C(mat('#f4f6f7'), 0.22, 0.4, 0.26, 0, 0.2, 0, g); C(mat('#ecf0f1'), 0.26, 0.05, 0.3, 0, 0.42, 0, g); B(mat('#f4f6f7'), 0.4, 0.45, 0.16, 0, 0.6, -0.25, g); break;
    case 'regal': B(mat(farbe), 1.6, 1.8, 0.4, 0, 0.9, 0, g); for (let i = 0; i < 4; i++) B(mat(['#c0392b', '#2980b9', '#27ae60', '#f39c12'][i]), 0.25, 0.3, 0.25, -0.5 + i * 0.32, 1.25, 0.05, g); break;
    case 'teppich': { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), mat(farbe)); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; g.add(m); break; }
    case 'keks': C(mat('#b5651d'), 0.2, 0.04, 0.12, 0, 0.02, 0, g); break;
    case 'eis': K(mat('#e0b16f'), 0.14, 0.28, 0.14, 0, 0.14, 0, g).rotation.x = Math.PI; S(mat(farbe), 0.18, 0.18, 0.18, 0, 0.32, 0, g); break;
    case 'eisbecher': C(mat('#d6eaf8', { t: true, o: 0.7 }), 0.3, 0.2, 0.3, 0, 0.1, 0, g); S(mat('#ff8fab'), 0.14, 0.14, 0.14, -0.06, 0.25, 0, g); S(mat('#6f4e37'), 0.14, 0.14, 0.14, 0.06, 0.25, 0, g); S(mat('#fff3c4'), 0.14, 0.14, 0.14, 0, 0.32, 0.03, g); S(mat('#c0392b'), 0.05, 0.05, 0.05, 0, 0.42, 0.03, g); break;
    case 'shirt': B(mat(farbe), 0.45, 0.5, 0.08, 0, 0.3, 0, g); for (const s of [-1, 1]) B(mat(farbe), 0.2, 0.15, 0.08, s * 0.3, 0.47, 0, g); break;
    case 'hose': for (const s of [-1, 1]) B(mat(farbe), 0.16, 0.6, 0.12, s * 0.1, 0.3, 0, g); B(mat(farbe), 0.38, 0.12, 0.12, 0, 0.6, 0, g); break;
    case 'kappe': S(mat(farbe), 0.35, 0.2, 0.35, 0, 0.1, 0, g); B(mat(farbe), 0.26, 0.03, 0.16, 0, 0.02, 0.2, g); break;
    case 'krone': { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.16, 8, 1, true), mat(a.farbe || '#f5c542', { m: 0.8, r: 0.25 })); k.position.y = 0.1; g.add(k); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28; K(mat(a.farbe || '#f5c542', { m: 0.8, r: 0.25 }), 0.07, 0.12, 0.07, Math.sin(an) * 0.19, 0.24, Math.cos(an) * 0.19, g); } break; }
    case 'brille': for (const s of [-1, 1]) C(mat('#111'), 0.14, 0.03, 0.14, s * 0.1, 0.1, 0, g).rotation.x = Math.PI / 2; B(mat('#111'), 0.06, 0.02, 0.02, 0, 0.11, 0, g); break;
    case 'ball': { const b = S(mat(farbe), 0.35, 0.35, 0.35, 0, 0.18, 0, g); S(mat('#fff'), 0.36, 0.1, 0.36, 0, 0.18, 0, g); break; }
    case 'teddy': S(mat(farbe), 0.36, 0.42, 0.3, 0, 0.22, 0, g); S(mat(farbe), 0.3, 0.3, 0.28, 0, 0.55, 0, g); for (const s of [-1, 1]) { S(mat(farbe), 0.12, 0.12, 0.08, s * 0.13, 0.7, 0, g); S(mat(farbe), 0.12, 0.22, 0.12, s * 0.2, 0.28, 0.05, g); S(mat('#111'), 0.04, 0.04, 0.04, s * 0.06, 0.58, 0.13, g); } S(mat('#e8c9a0'), 0.12, 0.09, 0.08, 0, 0.5, 0.13, g); break;
    case 'drachen': { const d = new THREE.Mesh(new THREE.CircleGeometry(0.35, 4), mat(farbe)); d.material.side = THREE.DoubleSide; d.position.y = 0.5; d.scale.set(0.8, 1.2, 1); g.add(d); C(mat('#fff'), 0.01, 0.5, 0.01, 0, 0.1, 0, g); break; }
    case 'bausteine': ['#e74c3c', '#2f80ed', '#f1c40f', '#2ecc71'].forEach((c, i) => B(mat(c), 0.18, 0.18, 0.18, (i % 2) * 0.2 - 0.1, 0.09 + Math.floor(i / 2) * 0.18, 0, g)); break;
    case 'zug': B(mat(farbe), 0.3, 0.25, 0.5, 0, 0.18, 0, g); C(mat('#222'), 0.1, 0.18, 0.1, 0, 0.38, 0.15, g); B(mat('#c0392b'), 0.3, 0.2, 0.2, 0, 0.38, -0.15, g); for (const s of [-1, 1]) for (const z of [-0.15, 0.15]) C(mat('#222'), 0.12, 0.05, 0.12, s * 0.16, 0.06, z, g).rotation.z = Math.PI / 2; break;
    case 'rakete': C(mat('#ecf0f1'), 0.22, 0.7, 0.22, 0, 0.45, 0, g); K(mat('#e74c3c'), 0.22, 0.25, 0.22, 0, 0.92, 0, g); for (let i = 0; i < 3; i++) { const an = i / 3 * 6.28; B(mat('#e74c3c'), 0.03, 0.2, 0.15, Math.sin(an) * 0.13, 0.18, Math.cos(an) * 0.13, g).rotation.y = an; } S(mat('#2f80ed'), 0.1, 0.1, 0.04, 0, 0.6, 0.11, g); break;
    case 'puppe': C(mat(farbe), 0.25, 0.35, 0.25, 0, 0.18, 0, g); S(mat('#f1c27d'), 0.18, 0.18, 0.18, 0, 0.45, 0, g); S(mat('#f4d03f'), 0.2, 0.12, 0.2, 0, 0.52, -0.02, g); break;
    case 'sofa': B(mat(farbe), 2, 0.45, 0.9, 0, 0.3, 0, g); B(mat(farbe), 2, 0.6, 0.25, 0, 0.6, -0.35, g); for (const s of [-1, 1]) B(mat(farbe), 0.22, 0.6, 0.9, s * 0.95, 0.4, 0, g); break;
    case 'bett': B(mat('#a47148'), 1.1, 0.35, 2.0, 0, 0.2, 0, g); B(mat('#fff'), 1.0, 0.18, 1.9, 0, 0.45, 0, g); B(mat(farbe), 1.04, 0.1, 1.2, 0, 0.55, 0.35, g); B(mat('#fff'), 0.6, 0.12, 0.3, 0, 0.58, -0.75, g); B(mat('#a47148'), 1.1, 0.8, 0.08, 0, 0.45, -1.0, g); break;
    case 'tisch': B(mat(farbe), 1.4, 0.06, 0.9, 0, 0.75, 0, g); for (const [x, z] of [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]]) B(mat(farbe), 0.07, 0.75, 0.07, x, 0.37, z, g); break;
    case 'stuhl': B(mat(farbe), 0.45, 0.05, 0.45, 0, 0.45, 0, g); B(mat(farbe), 0.45, 0.5, 0.05, 0, 0.7, -0.2, g); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) B(mat(farbe), 0.05, 0.45, 0.05, x, 0.22, z, g); break;
    case 'lampe': C(mat('#555'), 0.3, 0.04, 0.3, 0, 0.02, 0, g); C(mat('#555'), 0.04, 1.5, 0.04, 0, 0.77, 0, g); K(mat(farbe, { e: '#ffe9a0', ei: 0.8 }), 0.45, 0.35, 0.45, 0, 1.55, 0, g); break;
    case 'fernseher': B(mat('#111'), 1.3, 0.78, 0.07, 0, 1.0, 0, g); B(mat('#3a7bd5', { e: '#1d4e89', ei: 0.7 }), 1.2, 0.68, 0.01, 0, 1.0, 0.04, g); B(mat('#6b4f3a'), 1.4, 0.55, 0.45, 0, 0.27, 0, g); break;
    case 'aquarium': B(mat('#6b4f3a'), 1.2, 0.6, 0.5, 0, 0.3, 0, g); B(mat('#7fd3ff', { t: true, o: 0.45, r: 0.1 }), 1.15, 0.6, 0.45, 0, 0.9, 0, g); for (let i = 0; i < 4; i++) S(mat(['#f39c12', '#e74c3c', '#f1c40f', '#9b59b6'][i]), 0.12, 0.08, 0.05, -0.35 + i * 0.22, 0.75 + (i % 2) * 0.2, 0, g); break;
    case 'pflanze': C(mat('#b5651d'), 0.35, 0.35, 0.35, 0, 0.17, 0, g); S(mat('#2e8b57', { flat: true }), 0.7, 0.9, 0.7, 0, 0.8, 0, g); break;
    case 'thron': B(mat('#8e1b1b'), 0.9, 0.5, 0.8, 0, 0.25, 0, g); B(mat(farbe, { m: 0.8, r: 0.3 }), 0.9, 1.6, 0.15, 0, 0.9, -0.35, g); for (const s of [-1, 1]) B(mat(farbe, { m: 0.8, r: 0.3 }), 0.12, 0.8, 0.8, s * 0.45, 0.5, 0, g); S(mat('#e74c3c'), 0.18, 0.18, 0.18, 0, 1.75, -0.35, g); break;
    case 'blumen': C(mat('#7f8c8d'), 0.3, 0.3, 0.3, 0, 0.15, 0, g); for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.06; C(mat('#27ae60'), 0.02, 0.4, 0.02, x, 0.45, 0, g); S(mat(farbe), 0.12, 0.12, 0.12, x, 0.67, 0, g); } break;
    case 'kaktus': C(mat('#b5651d'), 0.3, 0.25, 0.3, 0, 0.12, 0, g); C(mat('#2e8b57'), 0.16, 0.5, 0.16, 0, 0.5, 0, g); C(mat('#2e8b57'), 0.08, 0.2, 0.08, 0.12, 0.55, 0, g); break;
    case 'hund': case 'katze': case 'hase': case 'papagei': case 'schildkroete': case 'pony': return tier(art, farbe);
    default: if (AUTO[art]) return auto(art, farbe); B(mat(farbe), 0.4, 0.4, 0.4, 0, 0.2, 0, g);
  }
  return g;
}

// ---------- Eigenes Haus: Haus, Villa, Schloss ----------
export function eigenesHaus(stufe, farbe = '#2f80ed') {
  const g = new THREE.Group(); const wand = mat('#f3e9d8'), dach = mat('#b5442f'), holz = mat('#6b4f3a'), glas = mat('#9cc3e0', { r: 0.1, m: 0.3 }), akzent = mat(farbe);
  const tuer = new THREE.Vector3(0, 0, 0);
  if (stufe === 0) {
    B(wand, 8, 5, 7, 0, 2.5, 0, g);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.2, 3, 4, 1), dach); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.9); roof.position.y = 6.5; roof.castShadow = true; g.add(roof);
    B(holz, 1.4, 2.4, 0.2, 0, 1.2, 3.55, g); for (const s of [-1, 1]) B(glas, 1.4, 1.2, 0.2, s * 2.5, 2.6, 3.55, g);
    B(akzent, 1.8, 0.3, 0.3, 0, 2.6, 3.7, g); C(mat('#777'), 0.6, 1.6, 0.6, 2.2, 7, -1, g);
    tuer.set(0, 0, 4.2);
  } else if (stufe === 1) {
    B(wand, 14, 7, 10, 0, 3.5, 0, g); B(wand, 6, 4, 4, -4, 2, 6.5, g);
    B(mat('#555c66'), 14.6, 0.6, 10.6, 0, 7.3, 0, g); B(mat('#555c66'), 6.4, 0.4, 4.4, -4, 4.2, 6.5, g);
    for (let i = 0; i < 4; i++) C(mat('#ffffff'), 0.45, 6.5, 0.45, 1.5 + i * 1.7, 3.25, 5.3, g);
    B(mat('#ffffff'), 6.4, 0.5, 1.4, 4, 6.8, 5, g);
    for (let i = -2; i <= 2; i++) { B(glas, 1.4, 1.8, 0.2, i * 2.6, 5, 5.05, g); }
    B(holz, 1.6, 2.8, 0.2, 4, 1.4, 5.05, g); B(glas, 4, 2, 0.2, -4, 2, 8.55, g);
    // Pool
    const pool = B(mat('#3fb1e3', { r: 0.1 }), 5, 0.1, 3, 6, 0.06, 9, g); pool.receiveShadow = true;
    tuer.set(4, 0, 5.8);
  } else {
    const stein = mat('#d8d2c4', { flat: true }), turmdach = mat('#2f5d9e');
    B(stein, 18, 10, 12, 0, 5, 0, g);
    for (let x = -9; x <= 9; x += 2) B(stein, 1, 1.2, 12.6, x, 10.6, 0, g);
    for (let z = -6; z <= 6; z += 2) for (const sx of [-1, 1]) B(stein, 1, 1.2, 1, sx * 9, 10.6, z, g);
    for (const [x, z] of [[-9, -6], [9, -6], [-9, 6], [9, 6]]) { C(stein, 4, 15, 4, x, 7.5, z, g); K(turmdach, 5, 5, 5, x, 17.5, z, g); C(mat('#777'), 0.08, 2, 0.08, x, 21, z, g); const fl = B(akzent, 1.4, 0.8, 0.05, x + 0.7, 21.5, z, g); fl.castShadow = false; }
    C(stein, 5, 20, 5, 0, 10, -2, g); K(turmdach, 6, 6, 6, 0, 23, -2, g); C(mat('#777'), 0.1, 2.5, 0.1, 0, 27, -2, g); B(akzent, 2, 1, 0.05, 1, 27.6, -2, g);
    const bogen = B(holz, 3, 4.5, 0.4, 0, 2.25, 6.05, g); bogen.material = holz; C(holz, 3, 0.4, 3, 0, 4.5, 6.05, g).rotation.x = Math.PI / 2;
    for (let i = -3; i <= 3; i++) if (i !== 0) B(glas, 1, 2.2, 0.2, i * 2.4, 6, 6.05, g);
    for (let i = -1; i <= 1; i += 2) B(mat('#f5c542', { m: 0.8, r: 0.3 }), 1.2, 1.2, 0.1, i * 2.5, 8.5, 6.1, g);
    tuer.set(0, 0, 6.8);
  }
  g.userData.tuer = tuer;
  return g;
}

// ---------- Bauauftrag 6: echte Weltraum-Rakete (ca. 15 m hoch, Spitze rot, Fenster, 4 Flossen, Düse) ----------
export function raketenModell(farbe = '#e63946') {
  const g = new THREE.Group(), weiss = mat('#f4f6fa', { m: 0.55, r: 0.28 }), rot = mat(farbe, { m: 0.4, r: 0.35 }), gold = mat('#f5c542', { m: 0.8, r: 0.25 }), dunkel = mat('#2b2d33', { m: 0.7, r: 0.4 });
  C(weiss, 3.0, 10, 3.0, 0, 6, 0, g);                       // Rumpf
  C(weiss, 3.2, 1.6, 3.2, 0, 1.6, 0, g);                     // unterer Ring
  K(rot, 3.0, 3.8, 3.0, 0, 12.9, 0, g);                      // Spitze
  C(rot, 3.06, 0.5, 3.06, 0, 9.2, 0, g); C(gold, 3.06, 0.22, 3.06, 0, 3.4, 0, g); // Streifen
  for (const y of [7.9, 6.2]) { const f = C(mat('#7cc6ff', { m: 0.2, r: 0.05, e: '#3a8fd6', ei: 0.35 }), 0.9, 0.2, 0.9, 0, y, 1.47, g); f.rotation.x = Math.PI / 2; const r = C(gold, 1.1, 0.12, 1.1, 0, y, 1.42, g); r.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = B(rot, 0.22, 3.2, 1.9, Math.sin(a) * 1.9, 2.0, Math.cos(a) * 1.9, g); f.rotation.y = a; }
  C(dunkel, 1.9, 1.3, 1.9, 0, 0.6, 0, g).scale.set(1.9, 1.3, 1.9); // Düse
  g.userData.hoehe = 14.8; return g;
}

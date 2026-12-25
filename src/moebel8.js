// Bauauftrag 8: echte Möbel aus verschiedenen Materialien (Holz, Stoff, Metall, Glas, Keramik) statt einfarbiger Blöcke.
// Hacker-Schreibtisch mit drei Bildschirmen, Tastatur und Gaming-Stuhl, Sofa, Sessel, Couchtisch aus Glas, Esstisch mit Stühlen,
// Bett mit Nachttisch, Bücherregal, Stehlampe, Teppich, Pflanze. Keine Marken. Alles aus Formen + Canvas-Texturen (offline).
// Jeder Sitzplatz meldet einen Punkt { sitz: 'sitzen'|'liegen'|'hacker', px, pz, h, rot } für den Knopf «Sitzen».
import * as THREE from '../vendor/three.module.min.js';

const texCache = new Map();
function canvasTex(key, w, h, zeichne, rx = 1, ry = 1) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); zeichne(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
// Zufall mit festem Startwert, damit jedes Gerät gleich aussieht
const zufall = (s => () => ((s = (s * 16807) % 2147483647) / 2147483647))(7);
const TEX = {
  holz: (hell) => canvasTex('holz' + hell, 256, 256, (g, w, h) => {
    const basis = hell ? ['#c99a62', '#b8854f', '#d8ad78'] : ['#6e4527', '#5a3720', '#7f5232'];
    g.fillStyle = basis[0]; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.strokeStyle = basis[(y * 7) % 3]; g.globalAlpha = 0.35 + zufall() * 0.4; g.lineWidth = 1 + zufall() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 40 + y / 25) * 3); g.stroke(); }
    g.globalAlpha = 0.5; for (let i = 0; i < 4; i++) { g.fillStyle = basis[1]; g.beginPath(); g.ellipse(zufall() * w, zufall() * h, 8 + zufall() * 8, 3 + zufall() * 3, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  }),
  stoff: (farbe) => canvasTex('stoff' + farbe, 128, 128, (g, w, h) => {
    g.fillStyle = farbe; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = (x + y) % 4 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)'; g.fillRect(x, y, 2, 2); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${zufall() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; g.fillRect(zufall() * w, zufall() * h, 1, 1); }
  }, 3, 3),
  metall: () => canvasTex('metall', 128, 128, (g, w, h) => { g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = `rgba(255,255,255,${zufall() * 0.18})`; g.fillRect(0, y, w, 1); } }),
  teppich: () => canvasTex('teppich8', 512, 340, (g, w, h) => {
    g.fillStyle = '#e9dfcc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f4858'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36); g.strokeStyle = '#c8553d'; g.lineWidth = 5; g.strokeRect(40, 40, w - 80, h - 80);
    const f = ['#2f4858', '#c8553d', '#f2a541', '#588b8b'];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { g.fillStyle = f[(i + j) % 4]; g.save(); g.translate(80 + i * 58, 85 + j * 58); g.rotate(Math.PI / 4); g.fillRect(-14, -14, 28, 28); g.restore(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(zufall() * w, zufall() * h, 1, 2); }
  }),
  bild: () => canvasTex('bild8', 256, 180, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#f6d365'); v.addColorStop(1, '#fda085'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f4858'; g.beginPath(); g.moveTo(0, h); g.lineTo(80, 90); g.lineTo(150, h); g.fill(); g.fillStyle = '#588b8b'; g.beginPath(); g.moveTo(90, h); g.lineTo(180, 70); g.lineTo(w, h); g.fill();
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(190, 45, 20, 0, 7); g.fill();
  }),
  // Bildschirm-Inhalte (erfunden, keine Marken)
  code: (n) => canvasTex('code' + n, 256, 160, (g, w, h) => {
    g.fillStyle = '#05080f'; g.fillRect(0, 0, w, h); g.font = '9px monospace';
    const farben = n === 1 ? ['#39ff88', '#1fbf5f'] : ['#5fd3ff', '#c792ea', '#ffcb6b', '#89ddff'];
    const w0 = ['let', 'if', 'for', 'scan', 'robot', 'star', 'go', 'ok', '{', '}', '=>', 'loop', 'key', 'map', 'pixel'];
    for (let y = 12; y < h; y += 11) { let x = 6 + (zufall() < 0.4 ? 14 : 0); for (let k = 0; k < 5; k++) { g.fillStyle = farben[(k + y) % farben.length]; const s = w0[Math.floor(zufall() * w0.length)]; g.fillText(s, x, y); x += g.measureText(s).width + 6; } }
  }),
  karte: () => canvasTex('pckarte', 256, 160, (g, w, h) => {
    g.fillStyle = '#071226'; g.fillRect(0, 0, w, h); g.strokeStyle = '#123a5c'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#33e1ff'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < w; x += 8) g.lineTo(x, 110 - Math.sin(x / 20) * 30 - zufall() * 12); g.stroke();
    for (let i = 0; i < 6; i++) { g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(30 + i * 38, 40 + (i % 3) * 18, 4, 0, 7); g.fill(); }
    g.fillStyle = '#9fffcb'; g.font = 'bold 14px monospace'; g.fillText('SCAN 100%', 10, 20);
  }),
  tasten: () => canvasTex('tasten', 256, 96, (g, w, h) => { g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { g.fillStyle = '#2b2f38'; g.fillRect(4 + c * 16.8, 4 + r * 18, 14, 15); g.fillStyle = 'rgba(80,200,255,0.25)'; g.fillRect(4 + c * 16.8, 17 + r * 18, 14, 2); } }),
  buecher: () => canvasTex('buecher8', 256, 64, (g, w, h) => { const f = ['#8e2c2c', '#2c4a8e', '#2f7a4b', '#c9a227', '#5b3a87', '#d35400', '#1f6f78', '#f1e3c6', '#3d3d3d']; let x = 0; while (x < w) { const b = 8 + zufall() * 10, hh = h - zufall() * 18; g.fillStyle = f[Math.floor(zufall() * f.length)]; g.fillRect(x, h - hh, b - 1, hh); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, h - hh + 6, b - 3, 2); x += b; } })
};
const M = {
  holz: (hell, r = 0.55) => new THREE.MeshStandardMaterial({ map: TEX.holz(hell), roughness: r, metalness: 0 }),
  stoff: (farbe) => new THREE.MeshStandardMaterial({ map: TEX.stoff(farbe), roughness: 0.95 }),
  metall: (farbe = '#b9bec4', r = 0.35) => new THREE.MeshStandardMaterial({ color: farbe, map: TEX.metall(), metalness: 0.85, roughness: r }),
  schwarz: () => new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.5, metalness: 0.3 }),
  glas: () => new THREE.MeshStandardMaterial({ color: '#cfe9f5', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 }),
  farbe: (c, r = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }),
  leucht: (map, c = '#ffffff', i = 1) => new THREE.MeshStandardMaterial({ map, emissive: c, emissiveMap: map, emissiveIntensity: i, roughness: 0.3 })
};
function teil(geo, mt, x, y, z, eltern) { const m = new THREE.Mesh(geo, mt); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; eltern.add(m); return m; }
const box = (w, h, d, mt, x, y, z, e) => teil(new THREE.BoxGeometry(w, h, d), mt, x, y, z, e);
const zyl = (r1, r2, h, mt, x, y, z, e, s = 14) => teil(new THREE.CylinderGeometry(r1, r2, h, s), mt, x, y, z, e);
// abgerundetes Kissen (Kapsel-Form gestaucht)
const kissen = (w, h, d, mt, x, y, z, e) => { const k = teil(new THREE.SphereGeometry(0.5, 16, 10), mt, x, y, z, e); k.scale.set(w, h, d); return k; };

// ---------- einzelne Möbel (lokal: Vorderseite zeigt nach +z) ----------
export function hackerTisch() {
  const g = new THREE.Group(); const platte = M.holz(false, 0.4), bein = M.schwarz();
  box(2.6, 0.06, 0.8, platte, 0, 0.75, 0, g); for (const x of [-1.22, 1.22]) { box(0.06, 0.72, 0.7, bein, x, 0.36, 0, g); }
  box(2.4, 0.04, 0.04, M.leucht(null, '#00e5ff', 2), 0, 0.71, 0.38, g); // Licht-Streifen unter der Kante
  // drei Bildschirme
  const schirme = [[-0.82, 0.5, TEX.code(1)], [0, 0, TEX.karte()], [0.82, -0.5, TEX.code(2)]];
  for (const [x, rot, map] of schirme) { const s = new THREE.Group(); box(0.74, 0.46, 0.04, M.schwarz(), 0, 0, 0, s); const bild = box(0.68, 0.4, 0.01, M.leucht(map, '#ffffff', 0.95), 0, 0, 0.022, s); bild.castShadow = false;
    box(0.05, 0.22, 0.05, M.metall('#555'), 0, -0.32, -0.04, s); box(0.24, 0.02, 0.16, M.metall('#555'), 0, -0.43, -0.02, s); s.position.set(x, 1.22, -0.2 + Math.abs(rot) * 0.12); s.rotation.y = rot; g.add(s); }
  // Tastatur, Maus, Kopfhörer, Tasse
  const tast = box(0.56, 0.025, 0.18, M.schwarz(), -0.05, 0.795, 0.16, g); box(0.54, 0.002, 0.16, M.leucht(TEX.tasten(), '#58c8ff', 0.5), -0.05, 0.809, 0.16, g); tast.castShadow = false;
  kissen(0.07, 0.035, 0.11, M.schwarz(), 0.42, 0.795, 0.17, g); box(0.26, 0.004, 0.22, M.farbe('#2a2d34', 0.9), 0.42, 0.781, 0.17, g);
  const kh = teil(new THREE.TorusGeometry(0.09, 0.015, 8, 20, Math.PI), M.schwarz(), -1.0, 0.86, 0.15, g); kh.rotation.y = 0.4; for (const s of [-1, 1]) zyl(0.04, 0.04, 0.03, M.farbe('#c0392b'), -1.0 + s * 0.08, 0.8, 0.15 - s * 0.03, g).rotation.z = Math.PI / 2;
  zyl(0.04, 0.035, 0.1, M.farbe('#f4f1ea', 0.4), 0.95, 0.83, 0.1, g);
  // PC-Turm mit Glasseite und Licht
  const pc = new THREE.Group(); box(0.24, 0.5, 0.48, M.schwarz(), 0, 0.25, 0, pc); box(0.005, 0.42, 0.4, M.glas(), 0.123, 0.26, 0, pc);
  for (let i = 0; i < 3; i++) { const l = teil(new THREE.TorusGeometry(0.05, 0.008, 6, 20), M.leucht(null, ['#ff4fd8', '#00e5ff', '#7cff6b'][i], 2), 0.1, 0.13 + i * 0.13, 0.12, pc); l.rotation.y = Math.PI / 2; }
  pc.position.set(1.0, 0, -0.05); g.add(pc);
  return g;
}
export function gamingStuhl(akzent = '#c0392b') {
  const g = new THREE.Group(); const leder = M.farbe('#1d1f24', 0.45), ak = M.farbe(akzent, 0.45), met = M.metall('#30343a', 0.3);
  // Fuss mit fünf Rollen
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const arm = box(0.32, 0.04, 0.05, met, Math.cos(a) * 0.16, 0.08, Math.sin(a) * 0.16, g); arm.rotation.y = -a; zyl(0.035, 0.035, 0.04, M.schwarz(), Math.cos(a) * 0.31, 0.035, Math.sin(a) * 0.31, g, 10).rotation.z = Math.PI / 2; }
  zyl(0.03, 0.03, 0.32, met, 0, 0.26, 0, g);
  box(0.54, 0.1, 0.52, leder, 0, 0.47, 0, g); box(0.36, 0.02, 0.4, ak, 0, 0.53, 0.02, g); for (const s of [-1, 1]) box(0.07, 0.1, 0.5, ak, s * 0.25, 0.54, 0, g);
  const lehne = new THREE.Group(); box(0.52, 0.8, 0.1, leder, 0, 0.4, 0, lehne); box(0.3, 0.6, 0.02, ak, 0, 0.42, 0.055, lehne); for (const s of [-1, 1]) box(0.08, 0.78, 0.14, ak, s * 0.25, 0.4, 0.02, lehne);
  kissen(0.32, 0.12, 0.08, leder, 0, 0.7, 0.08, lehne); lehne.position.set(0, 0.52, -0.24); lehne.rotation.x = -0.12; g.add(lehne);
  for (const s of [-1, 1]) { box(0.05, 0.22, 0.05, met, s * 0.3, 0.62, -0.02, g); box(0.08, 0.03, 0.28, leder, s * 0.3, 0.74, 0.0, g); }
  return g;
}
export function sofa(stoffFarbe = '#5d7184') {
  const g = new THREE.Group(); const st = M.stoff(stoffFarbe), holz = M.holz(false);
  box(2.4, 0.22, 0.9, st, 0, 0.27, 0, g); box(2.4, 0.6, 0.22, st, 0, 0.56, -0.36, g); for (const s of [-1, 1]) box(0.2, 0.36, 0.9, st, s * 1.1, 0.5, 0, g);
  for (let i = -1; i <= 1; i++) { kissen(0.68, 0.16, 0.68, st, i * 0.68, 0.44, 0.06, g); kissen(0.68, 0.48, 0.2, st, i * 0.68, 0.72, -0.24, g); }
  kissen(0.32, 0.3, 0.12, M.stoff('#d9a441'), -0.8, 0.66, -0.1, g).rotation.z = 0.3; kissen(0.3, 0.3, 0.12, M.stoff('#b85c38'), 0.82, 0.66, -0.1, g).rotation.z = -0.25;
  for (const x of [-1.1, 1.1]) for (const z of [-0.36, 0.36]) zyl(0.035, 0.025, 0.16, holz, x, 0.08, z, g, 8);
  return g;
}
export function sessel(stoffFarbe = '#2e6b5a') {
  const g = new THREE.Group(); const st = M.stoff(stoffFarbe), holz = M.holz(true);
  box(0.9, 0.2, 0.85, st, 0, 0.32, 0, g); box(0.9, 0.62, 0.2, st, 0, 0.66, -0.33, g); for (const s of [-1, 1]) box(0.16, 0.32, 0.8, st, s * 0.41, 0.56, 0, g);
  kissen(0.62, 0.15, 0.62, st, 0, 0.47, 0.05, g); kissen(0.3, 0.28, 0.1, M.stoff('#e8d5b5'), 0, 0.7, -0.18, g);
  for (const x of [-0.38, 0.38]) for (const z of [-0.34, 0.34]) { const b = zyl(0.03, 0.02, 0.24, holz, x, 0.12, z, g, 8); b.rotation.x = z > 0 ? 0.15 : -0.15; }
  return g;
}
export function couchtisch() {
  const g = new THREE.Group(); const met = M.metall('#b08d57', 0.25);
  box(1.2, 0.03, 0.62, M.glas(), 0, 0.42, 0, g); for (const x of [-0.56, 0.56]) for (const z of [-0.27, 0.27]) zyl(0.015, 0.015, 0.4, met, x, 0.21, z, g, 8);
  box(1.12, 0.02, 0.54, M.holz(true), 0, 0.12, 0, g);
  box(0.26, 0.04, 0.2, M.farbe('#8e2c2c', 0.8), -0.25, 0.455, 0.02, g); zyl(0.045, 0.04, 0.1, M.farbe('#f4f1ea', 0.4), 0.3, 0.485, -0.05, g);
  return g;
}
export function esstisch() {
  const g = new THREE.Group(); const holz = M.holz(true, 0.45);
  box(1.5, 0.06, 0.9, holz, 0, 0.75, 0, g); for (const x of [-0.68, 0.68]) for (const z of [-0.38, 0.38]) box(0.07, 0.72, 0.07, holz, x, 0.36, z, g);
  zyl(0.12, 0.08, 0.06, M.farbe('#e8e2d6', 0.3), 0, 0.81, 0, g); for (let i = 0; i < 3; i++) kissen(0.08, 0.08, 0.08, M.farbe(['#d62828', '#f4a261', '#90be6d'][i], 0.5), -0.04 + i * 0.04, 0.86, (i - 1) * 0.04, g);
  return g;
}
export function stuhl(polster = '#b85c38') {
  const g = new THREE.Group(); const holz = M.holz(false, 0.5);
  box(0.46, 0.04, 0.46, holz, 0, 0.45, 0, g); kissen(0.42, 0.06, 0.42, M.stoff(polster), 0, 0.49, 0, g);
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) box(0.04, 0.45, 0.04, holz, x, 0.225, z, g);
  for (const x of [-0.2, 0.2]) box(0.04, 0.5, 0.04, holz, x, 0.72, -0.2, g); for (const y of [0.62, 0.84]) box(0.42, 0.06, 0.025, holz, 0, y, -0.2, g);
  return g;
}
export function bett(decke = '#2c4a6e') {
  const g = new THREE.Group(); const holz = M.holz(true, 0.5);
  box(1.3, 0.3, 2.1, holz, 0, 0.2, 0, g); box(1.24, 0.2, 2.0, M.farbe('#f6f4ef', 0.9), 0, 0.45, 0, g);
  box(1.4, 1.0, 0.1, M.stoff('#8a7f72'), 0, 0.62, -1.06, g); for (let i = -1; i <= 1; i++) kissen(0.42, 0.24, 0.12, M.stoff('#8a7f72'), i * 0.44, 0.86, -1.0, g);
  box(1.28, 0.1, 1.35, M.stoff(decke), 0, 0.6, 0.33, g); box(1.29, 0.04, 0.2, M.stoff('#e8d5b5'), 0, 0.66, -0.25, g);
  for (const s of [-1, 1]) kissen(0.5, 0.14, 0.34, M.stoff('#ffffff'), s * 0.3, 0.62, -0.76, g);
  for (const x of [-0.6, 0.6]) for (const z of [-0.98, 0.98]) box(0.08, 0.12, 0.08, holz, x, 0.06, z, g);
  return g;
}
export function nachttisch() {
  const g = new THREE.Group(); const holz = M.holz(false);
  box(0.5, 0.5, 0.42, holz, 0, 0.25, 0, g); box(0.42, 0.16, 0.01, M.holz(true), 0, 0.33, 0.211, g); zyl(0.012, 0.012, 0.04, M.metall(), 0, 0.33, 0.225, g, 6).rotation.x = Math.PI / 2;
  zyl(0.07, 0.09, 0.03, M.metall('#c9a227', 0.3), 0, 0.515, 0, g); zyl(0.012, 0.012, 0.22, M.metall('#c9a227', 0.3), 0, 0.64, 0, g);
  zyl(0.09, 0.14, 0.16, new THREE.MeshStandardMaterial({ color: '#fff2d6', emissive: '#ffcf7a', emissiveIntensity: 0.6, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.78, 0, g);
  return g;
}
export function regal() {
  const g = new THREE.Group(); const holz = M.holz(true);
  for (const s of [-1, 1]) box(0.04, 2.0, 0.36, holz, s * 0.78, 1.0, 0, g); box(1.6, 0.04, 0.36, holz, 0, 1.98, 0, g); box(1.6, 2.0, 0.02, M.holz(false), 0, 1.0, -0.17, g);
  for (let i = 0; i < 5; i++) { const y = 0.04 + i * 0.47; box(1.52, 0.035, 0.34, holz, 0, y, 0, g); if (i < 4) { const b = box(i === 2 ? 0.9 : 1.48, 0.38, 0.26, M.leucht(TEX.buecher(), '#000000', 0), i === 2 ? -0.28 : 0, y + 0.21, 0.02, g); b.material.map.offset.x = i * 0.3; } }
  const topf = zyl(0.08, 0.06, 0.14, M.farbe('#e8e2d6', 0.3), 0.5, 1.06, 0, g); for (let i = 0; i < 5; i++) kissen(0.06, 0.18, 0.06, M.farbe('#3f8f4a', 0.7), 0.5 + Math.sin(i * 1.3) * 0.05, 1.2, Math.cos(i * 1.3) * 0.05, g).rotation.z = Math.sin(i) * 0.5;
  return g;
}
export function stehlampe(licht = true) {
  const g = new THREE.Group(); const met = M.metall('#2b2b2b', 0.3);
  zyl(0.18, 0.2, 0.03, met, 0, 0.015, 0, g); zyl(0.015, 0.015, 1.55, met, 0, 0.8, 0, g);
  zyl(0.16, 0.24, 0.3, new THREE.MeshStandardMaterial({ color: '#f3e7d3', emissive: '#ffd89a', emissiveIntensity: 0.55, roughness: 0.95, side: THREE.DoubleSide }), 0, 1.62, 0, g);
  if (licht) { const l = new THREE.PointLight('#ffe2b0', 3, 7, 1.6); l.position.set(0, 1.5, 0); g.add(l); }
  return g;
}
export function pflanze() {
  const g = new THREE.Group(); const topf = M.farbe('#c96f4a', 0.55);
  zyl(0.22, 0.17, 0.42, topf, 0, 0.21, 0, g); zyl(0.2, 0.2, 0.02, M.farbe('#3b2a1c', 1), 0, 0.41, 0, g);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, h = 0.6 + (i % 4) * 0.22; const b = kissen(0.13, 0.42, 0.05, M.farbe(i % 3 ? '#2f7d3a' : '#4aa556', 0.7), Math.cos(a) * 0.14, 0.42 + h * 0.6, Math.sin(a) * 0.14, g); b.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6); }
  return g;
}
export function teppich(w = 3.4, d = 2.3) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: TEX.teppich(), roughness: 1 })); t.rotation.x = -Math.PI / 2; t.position.y = 0.025; t.receiveShadow = true; return t; }
export function wandbild() { const g = new THREE.Group(); box(1.3, 0.9, 0.05, M.holz(false), 0, 0, 0, g); const b = box(1.18, 0.78, 0.01, new THREE.MeshStandardMaterial({ map: TEX.bild(), roughness: 0.7 }), 0, 0, 0.03, g); b.castShadow = false; return g; }

// ---------- ganze Einrichtung ----------
// innen: Innenraum (scene, W, D, block, punkte). opt.edel: Ryan/Adam (etwas edler), opt.schild(text) → Mesh für Neon-Schild
export function realeMoebel(innen, opt = {}) {
  const sc = innen.scene, W = innen.W, D = innen.D; const L = -W / 2, R = W / 2, H = -D / 2, V = D / 2;
  const setz = (o, x, z, rot = 0) => { o.position.set(x, 0, z); o.rotation.y = rot; sc.add(o); return o; };
  const sitzPunkt = (art, x, z, px, pz, rot, h, r = 1.25) => innen.punkte.push({ x, z, r, sitz: art, px, pz, rot, h, moebel8: true });
  innen.moebel8 = {};
  // Hacker-Ecke hinten links
  const hx = L + 1.9, hz = H + 0.55; innen.moebel8.hacker = setz(hackerTisch(), hx, hz); innen.block(hx, hz, 2.7, 0.9);
  const gs = setz(gamingStuhl(opt.edel ? '#c9a227' : '#c0392b'), hx, H + 1.5, Math.PI); innen.block(hx, H + 1.5, 0.6, 0.6); innen.moebel8.gamingStuhl = gs;
  // Fehler 24.12.: «Hacken» erscheint, wenn man vor dem Tisch/Stuhl steht; Wunsch-Computer am linken Tischende (überlappt nicht)
  sitzPunkt('hacker', hx, H + 2.25, hx, H + 1.5, Math.PI, 0.53, 1.6);
  if (opt.computer) innen.punkte.push({ x: hx - 1.0, z: H + 1.2, r: 0.7, w7: 'computer' }); // Computer-Wünsche (Bauauftrag 7) am selben Tisch
  setz(stehlampe(true), L + 0.4, H + 1.7); innen.block(L + 0.4, H + 1.7, 0.4, 0.4);
  if (opt.schild) { const s = opt.schild; s.position.set(hx, 2.3, H + 0.08); sc.add(s); }
  // Bücherregal und Bild an der Rückwand
  setz(regal(), L + 4.2, H + 0.22); innen.block(L + 4.2, H + 0.22, 1.7, 0.45);
  const bild = wandbild(); bild.position.set(R - 3.4, 1.9, H + 0.06); sc.add(bild);
  // Wohnecke hinten rechts: Sofa, Couchtisch aus Glas, Sessel, Teppich
  const sx = R - 3.4; sc.add(Object.assign(teppich(3.8, 2.6), {})).position.set(sx + 0.2, 0.025, H + 1.6);
  innen.moebel8.sofa = setz(sofa(opt.edel ? '#4b5d8c' : '#5d7184'), sx, H + 0.55); innen.block(sx, H + 0.55, 2.4, 0.9);
  sitzPunkt('sitzen', sx - 1.65, H + 1.6, sx - 0.68, H + 0.62, 0, 0.44, 1.2);
  setz(couchtisch(), sx, H + 1.85); innen.block(sx, H + 1.85, 1.2, 0.6);
  innen.moebel8.sessel = setz(sessel(), R - 1.0, H + 2.1, -Math.PI / 2); innen.block(R - 1.0, H + 2.1, 0.9, 0.9);
  sitzPunkt('sitzen', R - 1.9, H + 3.1, R - 1.0, H + 2.1, -Math.PI / 2, 0.47, 1.0);
  setz(stehlampe(false), R - 0.5, H + 0.5);
  // Bett an der linken Wand mit Nachttisch
  const bx = L + 0.8, bz = H + 4.1; innen.moebel8.bett = setz(bett(opt.edel ? '#5b2a4e' : '#2c4a6e'), bx, bz); innen.block(bx, bz, 1.35, 2.15);
  setz(nachttisch(), L + 0.35, bz - 1.45 > H + 2.2 ? bz - 1.45 : bz + 1.4);
  sitzPunkt('liegen', bx + 1.35, bz + 0.2, bx, bz + 0.95, 0, 0.62, 1.2);
  if (innen.ctx?.eigenes) innen.punkte.push({ x: bx + 1.2, z: bz + 1.6, r: 0.8, schlafen: true });
  // Esstisch mit zwei Stühlen vorne links
  const ex = L + 2.6, ez = V - 2.4; setz(esstisch(), ex, ez); innen.block(ex, ez, 1.5, 0.9);
  const stuehle = [[ex - 1.0, ez, Math.PI / 2], [ex + 1.0, ez, -Math.PI / 2]]; innen.moebel8.stuehle = [];
  for (const [x, z, r] of stuehle) { innen.moebel8.stuehle.push(setz(stuhl(), x, z, r)); innen.block(x, z, 0.5, 0.5); sitzPunkt('sitzen', x, z + 0.9, x, z, r, 0.48, 0.7); }
  // Pflanze vorne rechts
  setz(pflanze(), R - 0.7, V - 0.9); innen.block(R - 0.7, V - 0.9, 0.5, 0.5);
  return innen.moebel8;
}

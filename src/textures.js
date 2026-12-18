// Prozedurale Texturen (auf dem Gerät gezeichnet, keine Downloads).
import * as THREE from '../vendor/three.module.min.js';

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function tex(c, rep = true) {
  const t = new THREE.CanvasTexture(c);
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function noise(g, w, h, amt, r, alpha = 0.08) {
  for (let i = 0; i < amt; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
}

// Fassaden: ein Fensterfeld (3 m breit, 1 Stockwerk 3.2 m hoch), wiederholt sich.
export const FASSADEN = [
  { wand: '#e9d8b4', rahmen: '#ffffff', laden: '#4f7942', dach: 0 },   // Basler Sandstein-Hell mit grünen Läden
  { wand: '#c96f5a', rahmen: '#f1e4d0', laden: null, dach: 1 },        // Rathaus-Rot
  { wand: '#f3efe6', rahmen: '#8a8a8a', laden: '#2c5d8a', dach: 0 },   // weiss mit blauen Läden
  { wand: '#d8c3a5', rahmen: '#6b4f3a', laden: null, dach: 2 },        // beige
  { wand: '#b7c9c4', rahmen: '#ffffff', laden: null, dach: 1 },        // mint
  { wand: '#e8b86d', rahmen: '#ffffff', laden: '#7a3b2e', dach: 0 },   // ocker
  { wand: '#9fa8b3', rahmen: '#e0e0e0', laden: null, dach: 2, modern: true }, // modern grau-glas
  { wand: '#9c4a32', rahmen: '#f4efe6', laden: null, dach: 1, backstein: true }, // Backstein rot (Bauauftrag 3: wie Ryans Vorbild)
  { wand: '#7a3a2a', rahmen: '#e9e2d6', laden: '#2f3b2f', dach: 0, backstein: true }, // Backstein dunkel
  { wand: '#b06a4a', rahmen: '#ffffff', laden: null, dach: 2, backstein: true }, // Backstein hell
  // Bauauftrag 6: mehr und wärmere Farben
  { wand: '#f6d77a', rahmen: '#ffffff', laden: '#2f6b4f', dach: 0 },   // sonnengelb
  { wand: '#f2a28a', rahmen: '#fff6ea', laden: null, dach: 1 },        // lachsrosa
  { wand: '#9cc9e8', rahmen: '#ffffff', laden: '#ffffff', dach: 2 },   // himmelblau
  { wand: '#f7c08a', rahmen: '#fff8ee', laden: '#8a3b2e', dach: 0 },   // apricot
  { wand: '#a9cf9a', rahmen: '#ffffff', laden: null, dach: 1 },        // salbeigrün
  { wand: '#d98a5f', rahmen: '#fbeee0', laden: '#2c5d8a', dach: 2 }    // terrakotta
];
// Backsteinmauer (Fugen, unterschiedliche Steine)
function backstein(g, w, h, farbe, r) {
  g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, w, h); const c = new THREE.Color(farbe);
  for (let y = 0, z = 0; y < h; y += 12, z++) for (let x = (z % 2) * -13; x < w; x += 26) { const k = 0.82 + r() * 0.3; g.fillStyle = `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`; g.fillRect(x + 1, y + 1, 24, 10); }
}
export function fassadenTextur(i, beleuchtet = false) {
  const f = FASSADEN[i], r = rnd(17 + i * 31);
  const [c, g] = cv(256, 256);
  g.fillStyle = f.wand; g.fillRect(0, 0, 256, 256); if (f.backstein) backstein(g, 256, 256, f.wand, r);
  noise(g, 256, 256, 900, r, 0.07);
  // Gesims
  g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 246, 256, 10);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 243, 256, 3);
  if (f.modern) {
    g.fillStyle = beleuchtet ? '#ffd98a' : '#5b7590'; g.fillRect(10, 30, 236, 170);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(10, 30, 236, 40);
    g.fillStyle = f.rahmen; for (let x = 10; x <= 246; x += 59) g.fillRect(x - 3, 30, 6, 170);
    return tex(c);
  }
  // Zwei Fenster pro Feld
  for (const x0 of [42, 150]) {
    const wx = x0, wy = 56, ww = 64, wh = 120;
    g.fillStyle = f.rahmen; g.fillRect(wx - 7, wy - 7, ww + 14, wh + 14);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(wx - 10, wy + wh + 7, ww + 20, 8);
    const an = beleuchtet && r() < 0.55;
    const grd = g.createLinearGradient(0, wy, 0, wy + wh);
    if (an) { grd.addColorStop(0, '#ffe9a8'); grd.addColorStop(1, '#f5b94a'); } else { grd.addColorStop(0, '#9cc3e0'); grd.addColorStop(1, '#3d5a75'); }
    g.fillStyle = grd; g.fillRect(wx, wy, ww, wh);
    g.fillStyle = f.rahmen; g.fillRect(wx + ww / 2 - 3, wy, 6, wh); g.fillRect(wx, wy + wh * 0.38, ww, 5);
    if (f.laden) { g.fillStyle = f.laden; for (const lx of [wx - 30, wx + ww + 8]) { g.fillRect(lx, wy - 4, 22, wh + 8); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = wy; y < wy + wh; y += 9) g.fillRect(lx + 2, y, 18, 2); g.fillStyle = f.laden; } }
  }
  return tex(c);
}
// Erdgeschoss: Schaufenster und Türen
export const LADEN_SCHRIFT = ['CAFÉ', 'BÄCKEREI', 'MODE', 'BÜCHER', 'BLUMEN', 'SPIELZEUG', 'OBST', 'KIOSK', 'SCHUHE', 'PIZZA'];
export function erdgeschossTextur(i, beleuchtet = false) {
  const f = FASSADEN[i], r = rnd(99 + i * 7);
  const [c, g] = cv(256, 256);
  g.fillStyle = f.wand; g.fillRect(0, 0, 256, 256); if (f.backstein) backstein(g, 256, 256, f.wand, r); noise(g, 256, 256, 700, r, 0.08);
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 228, 256, 28); // Sockel
  g.fillStyle = '#2b2622'; g.fillRect(14, 54, 228, 174); // Rahmen dunkel
  // Schaufenster links, Tür rechts
  const glas = (x, y, w, h) => { const grd = g.createLinearGradient(0, y, 0, y + h); if (beleuchtet) { grd.addColorStop(0, '#fff4cc'); grd.addColorStop(1, '#f2b866'); } else { grd.addColorStop(0, '#c8dcea'); grd.addColorStop(1, '#4f6779'); } g.fillStyle = grd; g.fillRect(x, y, w, h); };
  glas(20, 60, 150, 162); glas(180, 70, 56, 152);
  // Waren im Fenster (Regale mit bunten Dingen, Tassen beim Café)
  const art = i % LADEN_SCHRIFT.length; g.fillStyle = 'rgba(60,40,30,.85)'; g.fillRect(24, 150, 142, 6); g.fillRect(24, 196, 142, 6);
  for (const y of [130, 176]) for (let x = 30; x < 160; x += 18) { g.fillStyle = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#ecf0f1', '#9b59b6', '#e67e22'][(x + y + i) % 7]; if (art === 0) { g.fillRect(x, y + 6, 10, 14); g.fillRect(x + 10, y + 9, 4, 6); } else if (art === 1 || art === 9) { g.beginPath(); g.arc(x + 7, y + 13, 7, 0, 7); g.fill(); } else g.fillRect(x, y + (x % 3) * 2, 12, 20 - (x % 3) * 2); }
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(30, 60); g.lineTo(80, 60); g.lineTo(40, 222); g.lineTo(22, 222); g.fill();
  g.fillStyle = '#3a2f28'; g.fillRect(205, 70, 4, 152); g.fillStyle = '#c9a227'; g.fillRect(188, 140, 6, 16); // Türgriff
  // Markise mit Schrift
  const markise = ['#b03a2e', '#1f618d', '#196f3d', '#7d3c98', '#b9770e', '#2c3e50'][i % 6];
  g.fillStyle = markise; g.fillRect(8, 14, 240, 38);
  g.fillStyle = 'rgba(255,255,255,0.75)'; for (let x = 8; x < 248; x += 30) g.fillRect(x, 44, 15, 8);
  g.fillStyle = '#fff'; g.font = '900 24px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(LADEN_SCHRIFT[art], 128, 30);
  return tex(c);
}
export function dachTextur() {
  const [c, g] = cv(256, 256), r = rnd(5);
  g.fillStyle = '#9c4a32'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < 256; x += 24) {
    const v = 0.85 + r() * 0.3; g.fillStyle = `rgb(${156 * v | 0},${74 * v | 0},${50 * v | 0})`; g.fillRect(x + 1, y + 1, 22, 14);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 1, y + 13, 22, 2);
  }
  return tex(c);
}
export function flachdachTextur() {
  const [c, g] = cv(128, 128), r = rnd(8); g.fillStyle = '#6f6f6f'; g.fillRect(0, 0, 128, 128); noise(g, 128, 128, 800, r, 0.15); return tex(c);
}
export function asphaltTextur() {
  const [c, g] = cv(256, 256), r = rnd(3);
  g.fillStyle = '#4a4d52'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 4000, r, 0.12);
  g.fillStyle = '#d9d9d9'; g.fillRect(6, 0, 6, 256); g.fillRect(244, 0, 6, 256);
  g.fillStyle = '#f2f2f2'; g.fillRect(125, 0, 6, 120);
  return tex(c);
}
export function pflasterTextur(farbe = '#a89f91') {
  const [c, g] = cv(256, 256), r = rnd(11);
  g.fillStyle = '#7d766b'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < 256; x += 16) {
    const col = new THREE.Color(farbe).multiplyScalar(0.85 + r() * 0.3);
    g.fillStyle = '#' + col.getHexString(); g.beginPath(); g.roundRect ? g.roundRect(x + 1, y + 1, 14, 14, 3) : g.rect(x + 1, y + 1, 14, 14); g.fill();
  }
  return tex(c);
}
export function grasTextur() {
  const [c, g] = cv(256, 256), r = rnd(21);
  g.fillStyle = '#5b8c3a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(40,90,20,0.5)' : v < 0.85 ? 'rgba(120,170,70,0.45)' : 'rgba(200,210,90,0.35)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 2 + r() * 4); }
  return tex(c);
}
export function wasserTextur() {
  const [c, g] = cv(256, 256), r = rnd(4);
  const grd = g.createLinearGradient(0, 0, 256, 256); grd.addColorStop(0, '#2c6e8f'); grd.addColorStop(1, '#3d85a6');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.18})`; g.lineWidth = 1 + r() * 2; const x = r() * 256, y = r() * 256, l = 10 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); }
  return tex(c);
}
export function bodenTextur(farbe = '#d9cfbf', fugen = '#b8ab95') {
  const [c, g] = cv(256, 256), r = rnd(2);
  g.fillStyle = farbe; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 600, r, 0.06);
  g.strokeStyle = fugen; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  return tex(c);
}
// Schild mit Symbol und Name (für Läden, Namen über Spielern usw.)
export function schildTextur(text, icon, farbe = '#1e6fd9', textFarbe = '#fff', breite = 512) {
  const [c, g] = cv(breite, 128);
  g.fillStyle = farbe; g.beginPath(); (g.roundRect ? g.roundRect(4, 4, breite - 8, 120, 26) : g.rect(4, 4, breite - 8, 120)); g.fill();
  g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke();
  g.fillStyle = textFarbe; g.textBaseline = 'middle'; g.textAlign = 'center';
  let fs = 60; g.font = `900 ${fs}px -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", sans-serif`;
  const label = icon ? icon + ' ' + text : text;
  while (g.measureText(label).width > breite - 40 && fs > 20) { fs -= 4; g.font = `900 ${fs}px -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", sans-serif`; }
  g.fillText(label, breite / 2, 68);
  const t = tex(c, false); return t;
}
export function himmelSterne() {
  const [c, g] = cv(512, 256), r = rnd(77); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.9 ? 1 : 2; g.fillRect(r() * 512, r() * 256, s, s); }
  return tex(c, false);
}

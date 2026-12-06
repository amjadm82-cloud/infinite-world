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
const GH = { kaps: new THREE.CapsuleGeometry(0.5, 1, 6, 14), torso: new THREE.CylinderGeometry(0.5, 0.4, 1, 18), kopf: new THREE.SphereGeometry(0.5, 20, 16) };
const KA = (...a) => m(GH.kaps, ...a);
// Grosser, starker Mann (ca. 1,85 m): Lederjacke, dunkles T-Shirt, Jeans, Stiefel, kurze Haare.
export function figur({ haut = '#d9a27a', haare = '#2b1d14', shirt = '#6b3f22', hose = '#22262e', hut = null, brille = false, tee = '#1d1f24' } = {}) {
  const g = new THREE.Group(); const H = 0.98;
  const jackeMat = c => mat(c, { r: 0.42, m: 0.08 });
  const huefte = new THREE.Group(); huefte.position.y = H; g.add(huefte);
  const beine = [];
  for (const s of [-1, 1]) {
    const bein = new THREE.Group(); bein.position.set(0.12 * s, 0, 0); huefte.add(bein);
    const ob = KA(mat(hose, { r: 0.85 }), 0.19, 0.4, 0.19, 0, -0.24, 0, bein); ob.userData.hose = true;
    const ub = KA(mat(hose, { r: 0.85 }), 0.15, 0.36, 0.15, 0, -0.62, 0, bein); ub.userData.hose = true;
    B(mat('#3b2a1e', { r: 0.5 }), 0.16, 0.16, 0.3, 0, -0.9, 0.04, bein);   // Stiefel
    B(mat('#1a1410'), 0.17, 0.04, 0.31, 0, -0.97, 0.04, bein);            // Sohle
    beine.push(bein);
  }
  const koerper = new THREE.Group(); koerper.position.y = H; g.add(koerper);
  B(mat('#2b2118'), 0.4, 0.07, 0.24, 0, 0.03, 0, koerper);                  // Gürtel
  const torso = m(GH.torso, jackeMat(shirt), 0.58, 0.62, 0.32, 0, 0.36, 0, koerper); torso.userData.shirt = true;
  B(mat(tee, { r: 0.9 }), 0.13, 0.5, 0.02, 0, 0.36, 0.165, koerper);          // offene Jacke: T-Shirt
  for (const s of [-1, 1]) {
    const k = B(jackeMat(shirt), 0.09, 0.2, 0.03, 0.085 * s, 0.6, 0.15, koerper); k.rotation.z = 0.35 * s; k.userData.shirt = true; // Kragen
    const sch = S(jackeMat(shirt), 0.22, 0.2, 0.26, 0.27 * s, 0.6, 0, koerper); sch.userData.shirt = true;                            // Schultern
  }
  C(mat(haut), 0.12, 0.14, 0.12, 0, 0.72, 0, koerper);                       // Hals
  const arme = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(0.33 * s, 0.6, 0); koerper.add(arm);
    const oa = KA(jackeMat(shirt), 0.15, 0.27, 0.15, 0, -0.17, 0, arm); oa.userData.shirt = true;
    const ua = KA(jackeMat(shirt), 0.13, 0.25, 0.13, 0, -0.45, 0.01, arm); ua.userData.shirt = true;
    S(mat(haut), 0.1, 0.13, 0.08, 0, -0.66, 0.01, arm);
    arme.push(arm);
  }
  // Kopf (in alten Einheiten gebaut und verkleinert, damit Hüte und Brillen weiter passen)
  const kopf = new THREE.Group(); kopf.position.y = 0.8; kopf.scale.setScalar(0.66); koerper.add(kopf);
  m(GH.kopf, mat(haut), 0.33, 0.42, 0.36, 0, 0.19, 0, kopf);
  B(mat(haut), 0.26, 0.12, 0.26, 0, 0.03, 0.03, kopf);                       // Kinn
  for (const s of [-1, 1]) S(mat(haut), 0.07, 0.12, 0.06, 0.17 * s, 0.17, -0.01, kopf); // Ohren
  S(mat(haare, { r: 0.9 }), 0.36, 0.22, 0.39, 0, 0.32, -0.02, kopf);          // kurze Haare
  S(mat(haare, { r: 0.9 }), 0.34, 0.3, 0.18, 0, 0.24, -0.11, kopf);
  for (const s of [-1, 1]) { S(mat('#f4f1ea'), 0.065, 0.045, 0.03, 0.07 * s, 0.22, 0.165, kopf); S(mat('#3a2a1c'), 0.032, 0.035, 0.02, 0.07 * s, 0.22, 0.178, kopf); B(mat(haare), 0.09, 0.022, 0.02, 0.07 * s, 0.27, 0.17, kopf); }
  B(mat(haut), 0.05, 0.1, 0.06, 0, 0.16, 0.18, kopf);                         // Nase
  B(mat('#9c5444'), 0.08, 0.018, 0.02, 0, 0.07, 0.17, kopf);                   // Mund
  const extras = new THREE.Group(); kopf.add(extras);
  const f = { group: g, beine, arme, koerper, kopf, extras, phase: 0, haut, hut: null, brille: false };
  f.setKleider = (k) => {
    g.traverse(o => { if (o.userData.shirt && k.shirt) o.material = jackeMat(k.shirt); if (o.userData.hose && k.hose) o.material = mat(k.hose, { r: 0.85 }); });
    extras.clear();
    if (k.hut === 'kappe') { S(mat(k.hutFarbe || '#e67e22'), 0.4, 0.2, 0.38, 0, 0.36, -0.01, extras); B(mat(k.hutFarbe || '#e67e22'), 0.3, 0.03, 0.18, 0, 0.35, 0.2, extras); }
    if (k.hut === 'krone') { const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.14, 8, 1, true), mat('#f5c542', { m: 0.7, r: 0.3 })); kr.position.y = 0.47; extras.add(kr); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K(mat('#f5c542', { m: 0.7, r: 0.3 }), 0.06, 0.1, 0.06, Math.cos(a) * 0.16, 0.58, Math.sin(a) * 0.16, extras); } }
    if (k.brille) { B(mat('#111', { r: 0.2 }), 0.32, 0.07, 0.03, 0, 0.22, 0.19, extras); }
  };
  f.update = (dt, speed, inAir) => {
    f.phase += dt * (3.2 + speed * 1.5);
    const sw = Math.min(1, speed / 3) * 0.6;
    const a = Math.sin(f.phase) * sw;
    beine[0].rotation.x = a; beine[1].rotation.x = -a;
    arme[0].rotation.x = -a * 0.8; arme[1].rotation.x = a * 0.8;
    arme[0].rotation.z = -0.1; arme[1].rotation.z = 0.1;
    koerper.position.y = H + Math.abs(Math.cos(f.phase)) * 0.035 * sw; koerper.rotation.y = a * 0.12;
    if (inAir) { beine[0].rotation.x = 0.5; beine[1].rotation.x = -0.3; arme[0].rotation.x = arme[1].rotation.x = -2.6; }
  };
  f.sitzen = (ja) => { beine[0].rotation.x = beine[1].rotation.x = ja ? -1.4 : 0; arme[0].rotation.x = arme[1].rotation.x = ja ? -1.1 : 0; };
  f.winken = (t) => { arme[1].rotation.z = -2.6 + Math.sin(t * 8) * 0.3; };
  return f;
}

// ---------- Autos ----------
const AUTO = {
  kleinwagen: { L: 3.6, W: 1.7, H: 0.75, cabH: 0.65, cabL: 0.55, cabZ: -0.1, rad: 0.32 },
  cabrio: { L: 4.2, W: 1.8, H: 0.7, cabH: 0, cabL: 0.45, cabZ: -0.2, rad: 0.33 },
  limousine: { L: 4.7, W: 1.85, H: 0.75, cabH: 0.6, cabL: 0.5, cabZ: -0.15, rad: 0.34 },
  suv: { L: 4.6, W: 1.95, H: 0.95, cabH: 0.75, cabL: 0.6, cabZ: -0.2, rad: 0.42 },
  bus: { L: 5.0, W: 2.0, H: 1.1, cabH: 0.95, cabL: 0.82, cabZ: -0.3, rad: 0.38 },
  jeep: { L: 4.2, W: 1.95, H: 0.95, cabH: 0.75, cabL: 0.55, cabZ: -0.3, rad: 0.46, jeep: true },
  sportwagen: { L: 4.4, W: 1.95, H: 0.6, cabH: 0.48, cabL: 0.4, cabZ: -0.25, rad: 0.36 },
  rennwagen: { L: 4.8, W: 2.0, H: 0.5, cabH: 0.0, cabL: 0.25, cabZ: -0.3, rad: 0.38, renn: true }
};
export function auto(art = 'kleinwagen', farbe = '#e74c3c') {
  const d = AUTO[art] || AUTO.kleinwagen;
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const lack = mat(farbe, { r: 0.3, m: 0.4 }), glas = mat('#22303f', { r: 0.1, m: 0.6 }), chrom = mat('#cfd6dd', { r: 0.2, m: 0.9 }), schwarz = mat('#1a1a1a');
  const y0 = d.rad + 0.05;
  B(lack, d.W, d.H, d.L, 0, y0 + d.H / 2, 0, body);
  // abgerundete Kanten-Andeutung
  B(lack, d.W * 0.96, d.H * 0.2, d.L * 1.02, 0, y0 + d.H * 0.9, 0, body);
  if (d.cabH > 0) {
    const cl = d.L * d.cabL;
    B(glas, d.W * 0.9, d.cabH, cl, 0, y0 + d.H + d.cabH / 2, d.L * d.cabZ * 0.5, body);
    B(lack, d.W * 0.92, 0.08, cl * 0.95, 0, y0 + d.H + d.cabH, d.L * d.cabZ * 0.5, body);
    for (const s of [-1, 1]) B(lack, 0.08, d.cabH, 0.1, s * d.W * 0.45, y0 + d.H + d.cabH / 2, d.L * d.cabZ * 0.5 + cl / 2 - 0.05, body);
  } else {
    B(glas, d.W * 0.85, 0.35, 0.08, 0, y0 + d.H + 0.17, d.L * 0.12, body); // Windschutzscheibe
    for (const s of [-1, 1]) B(mat('#3b2f2f'), 0.5, 0.5, 0.6, s * 0.4, y0 + d.H, -d.L * 0.1, body); // Sitze
  }
  if (d.renn) { B(lack, d.W * 1.05, 0.08, 0.5, 0, y0 + d.H + 0.5, -d.L * 0.47, body); for (const s of [-1, 1]) B(schwarz, 0.06, 0.5, 0.3, s * 0.7, y0 + d.H + 0.25, -d.L * 0.47, body); }
  if (d.jeep) { const sp = C(schwarz, 0.6, 0.25, 0.6, 0, y0 + d.H * 0.6, -d.L / 2 - 0.15, body); sp.rotation.x = Math.PI / 2; B(chrom, d.W * 0.95, 0.12, 0.15, 0, y0 + d.H + d.cabH + 0.1, d.L * 0.1, body); }
  // Lichter
  for (const s of [-1, 1]) {
    B(mat('#fff8d0', { e: '#fff3b0', ei: 0.6 }), 0.32, 0.14, 0.05, s * d.W * 0.33, y0 + d.H * 0.65, d.L / 2 + 0.01, body);
    B(mat('#d62828', { e: '#a00', ei: 0.5 }), 0.3, 0.12, 0.05, s * d.W * 0.35, y0 + d.H * 0.7, -d.L / 2 - 0.01, body);
  }
  B(chrom, d.W * 1.01, 0.12, 0.12, 0, y0 + 0.08, d.L / 2, body); B(chrom, d.W * 1.01, 0.12, 0.12, 0, y0 + 0.08, -d.L / 2, body);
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
export function tier(art = 'hund', farbe = '#c69c6d') {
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
    case 'keks': C(mat('#b5651d'), 0.2, 0.04, 0.12, 0, 0.02, 0, g); break;
    case 'eis': K(mat('#e0b16f'), 0.14, 0.28, 0.14, 0, 0.14, 0, g).rotation.x = Math.PI; S(mat(farbe), 0.18, 0.18, 0.18, 0, 0.32, 0, g); break;
    case 'eisbecher': C(mat('#d6eaf8', { t: true, o: 0.7 }), 0.3, 0.2, 0.3, 0, 0.1, 0, g); S(mat('#ff8fab'), 0.14, 0.14, 0.14, -0.06, 0.25, 0, g); S(mat('#6f4e37'), 0.14, 0.14, 0.14, 0.06, 0.25, 0, g); S(mat('#fff3c4'), 0.14, 0.14, 0.14, 0, 0.32, 0.03, g); S(mat('#c0392b'), 0.05, 0.05, 0.05, 0, 0.42, 0.03, g); break;
    case 'shirt': B(mat(farbe), 0.45, 0.5, 0.08, 0, 0.3, 0, g); for (const s of [-1, 1]) B(mat(farbe), 0.2, 0.15, 0.08, s * 0.3, 0.47, 0, g); break;
    case 'hose': for (const s of [-1, 1]) B(mat(farbe), 0.16, 0.6, 0.12, s * 0.1, 0.3, 0, g); B(mat(farbe), 0.38, 0.12, 0.12, 0, 0.6, 0, g); break;
    case 'kappe': S(mat(farbe), 0.35, 0.2, 0.35, 0, 0.1, 0, g); B(mat(farbe), 0.26, 0.03, 0.16, 0, 0.02, 0.2, g); break;
    case 'krone': { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.16, 8, 1, true), mat('#f5c542', { m: 0.8, r: 0.25 })); k.position.y = 0.1; g.add(k); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28; K(mat('#f5c542', { m: 0.8, r: 0.25 }), 0.07, 0.12, 0.07, Math.sin(an) * 0.19, 0.24, Math.cos(an) * 0.19, g); } break; }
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

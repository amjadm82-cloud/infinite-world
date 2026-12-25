// Bauauftrag 8, Nachtrag 7: Im Weltall frei schweben statt auf einem Boden stehen.
// Aussteigen im All: Raumanzug + kleiner Jetpack, Joystick lenkt, ⬆️/⬇️ hoch und runter, langsames Treiben und Drehen,
// kein unsichtbarer Boden. Die Rakete bleibt in der Nähe: «Zur Rakete» fliegt automatisch hin, nah dran «Einsteigen».
// Nur auf dem Mond gibt es Boden: «Auf dem Mond landen» → Mondboden mit Kratern und leichter Schwerkraft.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, sprechblase } from './ui.js';
import { SFX, sprich } from './sound.js';
import { Rakete, planetTextur } from './rakete.js';

const T = {
  de: { schweben: 'Du schwebst im All! Joystick zum Steuern, ⬆️ ⬇️ für hoch und runter.', zur: 'Zur Rakete', ein: 'Einsteigen', mond: 'Auf dem Mond landen', auf_mond: 'Du bist auf dem Mond! Hier gibt es Boden – spring mal hoch!' },
  en: { schweben: 'You are floating in space! Joystick to steer, ⬆️ ⬇️ for up and down.', zur: 'To the rocket', ein: 'Get in', mond: 'Land on the moon', auf_mond: 'You are on the moon! There is ground here – try a big jump!' },
  ar: { schweben: 'أنت تطفو في الفضاء! استخدم عصا التحكم، ⬆️ ⬇️ للأعلى والأسفل.', zur: 'إلى الصاروخ', ein: 'اركب', mond: 'اهبط على القمر', auf_mond: 'أنت على القمر! هنا توجد أرض – جرّب قفزة كبيرة!' }
};
const tx = k => (T[getLang()] || T.de)[k] || T.de[k];
const P = Rakete.prototype;

const altAus = P.aussteigen;
P.aussteigen = function () {
  if (this.phase !== 'all') return;
  altAus.call(this); this.deckTeile();
  this.schweben = !this.aufMond;
  for (const m of this.deckBoden) m.visible = false; // keine Plattform: im All schweben, Boden nur auf dem Mond
  if (this.mondBoden) this.mondBoden.visible = !!this.aufMond;
  if (this.schweben) {
    this.astroP = { x: -this.deckR + 6, y: 6, z: 0, vx: 0, vy: 0, vz: 0 }; this.jetFlamme.visible = false; this.schwebZahl = (this.schwebZahl || 0) + 1;
    sprechblase('🧑‍🚀 ' + tx('schweben'), 6000); sprich(null, tx('schweben'));
  } else { this.astroP = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; sprechblase('🌙 ' + tx('auf_mond'), 6000); sprich(null, tx('auf_mond')); this.mondZahl = (this.mondZahl || 0) + 1; }
  this.jetKnoepfe(true); const mk = $('rk-mond'); if (mk) mk.hidden = true;
};
// Plattform-Teile merken (Boden, Ringe, Geländer) und Jetpack anbauen
P.deckTeile = function () {
  if (this.deckBoden) return; const d = this.deck; this.deckBoden = [];
  for (const ch of d.children) { const g = ch.geometry; if (!g) continue; const typ = g.type; if (typ === 'CylinderGeometry' && g.parameters.radiusTop > 5) this.deckBoden.push(ch); else if (typ === 'TorusGeometry' && g.parameters.radius > 5) this.deckBoden.push(ch); else if (typ === 'CylinderGeometry' && g.parameters.height === 1.1) this.deckBoden.push(ch); }
  // Mondboden (nur sichtbar auf dem Mond)
  const mb = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshStandardMaterial({ map: planetTextur('mond', (s => () => ((s = s * 16807 % 2147483647) / 2147483647))(5)), roughness: 1 })); mb.rotation.x = -Math.PI / 2; mb.position.y = 0.01; mb.visible = false; d.add(mb); this.mondBoden = mb;
  // Jetpack mit Düsen und Flamme
  const f = this.astro; const jet = new THREE.Group();
  const tank = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.7, roughness: 0.3 });
  for (const s of [-1, 1]) { const z = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 12), tank); z.position.set(s * 0.13, 1.2, -0.38); jet.add(z); }
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 10), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.85 })); fl.rotation.x = Math.PI; fl.position.set(0, 0.8, -0.38); jet.add(fl);
  f.group.add(jet); this.jetFlamme = fl;
  const licht = new THREE.PointLight('#ffffff', 8, 12); licht.position.set(1.5, 2.5, 2.5); f.group.add(licht); // Anzug gut sichtbar
};
P.jetKnoepfe = function (zeigen) {
  let r = $('rk-jet');
  if (!r && zeigen) { r = el('div', { class: 'kraft-leiste', id: 'rk-jet' }, el('button', { class: 'kraft-knopf', id: 'rk-hoch' }, '⬆️'), el('button', { class: 'kraft-knopf', id: 'rk-runter' }, '⬇️')); document.body.append(r);
    const halt = (id, w) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.jetY = w; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (this.jetY === w) this.jetY = 0; }); };
    halt('rk-hoch', 1); halt('rk-runter', -1); }
  if (r) r.hidden = !zeigen || !this.schweben;
  const sb = $('rk-springen'); if (sb) sb.hidden = !zeigen || this.schweben;
};
// Mondlandung aus dem All
P.mondLanden = function () { if (this.phase !== 'all') return; this.aufMond = true; this.aussteigen(); };
const altEin = P.wiederEinsteigen;
P.wiederEinsteigen = function () { if (this.phase !== 'aussen') return; altEin.call(this); this.schweben = false; this.aufMond = false; this.zurRakete = false; this.jetKnoepfe(false); this.eingestiegen = (this.eingestiegen || 0) + 1; this.mondKnopf(); };
P.mondKnopf = function () {
  let b = $('rk-mond'); if (!b && $('rk-knoepfe')) { b = el('button', { class: 'aktion-knopf blau', id: 'rk-mond' }, '🌙 ' + tx('mond')); $('rk-knoepfe').prepend(b); b.addEventListener('click', () => { SFX.klick(); this.mondLanden(); }); b.addEventListener('pointerdown', e => e.stopPropagation()); }
  if (b) b.hidden = this.phase !== 'all';
};
const altAllFrame = P.allFrame;
P.allFrame = function (dt) { altAllFrame.call(this, dt); const b = $('rk-mond'); if (!b || b.hidden) this.mondKnopf(); };
// «Einsteigen»-Knopf: weit weg = «Zur Rakete» (fliegt hin), nah = einsteigen
const altHud = P.hud;
P.hud = function (an) { altHud.call(this, an); const b = $('rk-aus'); if (b && !b.__ba8) { b.__ba8 = true; b.addEventListener('click', e => { if (this.phase === 'aussen' && this.schweben && this.raketeAbstand() > 9) { e.stopImmediatePropagation(); this.zurRakete = true; } }, true); } if (!an) { this.jetKnoepfe(false); const m = $('rk-mond'); if (m) m.hidden = true; } };
P.raketeAbstand = function () { const wp = this.deck.localToWorld(new THREE.Vector3(this.astroP.x, this.astroP.y + 1, this.astroP.z)); return wp.distanceTo(this.rakete.position); };
const altAussen = P.aussenFrame;
P.aussenFrame = function (dt) {
  if (!this.schweben) return altAussen.call(this, dt);
  const g = this.g, e = g.eingabe, k = g.kamera, a = this.astroP;
  this.astroYaw -= e.kamDx * 0.006; this.kamNeig = Math.max(-0.6, Math.min(1.1, (this.kamNeig ?? 0.25) + e.kamDy * 0.004));
  const fx = Math.sin(this.astroYaw), fz = Math.cos(this.astroYaw);
  let ax = (fx * e.y - fz * e.x) * 3.5, az = (fz * e.y + fx * e.x) * 3.5, ay = (this.jetY || 0) * 3.5;
  if (this.zurRakete) { const ziel = this.deck.worldToLocal(this.rakete.position.clone()); const d = new THREE.Vector3(ziel.x - a.x, ziel.y - 1 - a.y, ziel.z - a.z); const l = d.length(); if (l < 8) { this.zurRakete = false; this.wiederEinsteigen(); return; } d.multiplyScalar(4 / l); ax = d.x; ay = d.y; az = d.z; a.vx = d.x * 1.5; a.vy = d.y * 1.5; a.vz = d.z * 1.5; }
  // Schwerelos: Schub beschleunigt, ganz leichte Bremse, man treibt langsam weiter
  a.vx += ax * dt; a.vy += ay * dt; a.vz += az * dt; const br = Math.pow(0.45, dt); a.vx *= br; a.vy *= br; a.vz *= br;
  a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
  const r = Math.hypot(a.x, a.y - 6, a.z); if (r > 90) { const s = 90 / r; a.x *= s; a.z *= s; a.y = 6 + (a.y - 6) * s; } // nicht zu weit weg von der Rakete
  const schub = Math.hypot(ax, ay, az) > 0.2; this.jetFlamme.visible = schub; this.jetFlamme.scale.y = 0.8 + Math.random() * 0.5;
  const f = this.astro; f.group.position.set(a.x, a.y, a.z); f.update(dt, 0, false);
  const vh = Math.hypot(a.vx, a.vz); if (vh > 0.3) f.group.rotation.y += ((Math.atan2(a.vx, a.vz) - f.group.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 2);
  f.group.rotation.x = Math.sin(this.t * 0.6) * 0.25 + Math.min(0.6, vh * 0.12); f.group.rotation.z = Math.sin(this.t * 0.45) * 0.2; // langsames Drehen
  f.arme[0].rotation.z = 0.5 + Math.sin(this.t * 0.8) * 0.15; f.arme[1].rotation.z = -0.5 - Math.sin(this.t * 0.7) * 0.15; f.beine[0].rotation.x = Math.sin(this.t * 0.5) * 0.25; f.beine[1].rotation.x = -Math.sin(this.t * 0.5) * 0.25;
  this.satellit.rotation.y += dt * 0.4; this.maxSchwebHoehe = Math.max(this.maxSchwebHoehe || 0, Math.abs(a.y - 6));
  const nah = this.raketeAbstand() <= 9; const b = $('rk-aus'); const txt = '🚀 ' + (nah ? tx('ein') : tx('zur')); if (b && b.textContent !== txt) b.textContent = txt;
  for (const d of this.dinge) { if (this.gesehen.has(d.id)) continue; if (Math.hypot(d.pos.x - a.x, d.pos.z - a.z) < 3.5 && Math.abs(a.y - 1) < 4) { this.gesehen.add(d.id); } }
  const wp = this.deck.localToWorld(new THREE.Vector3(a.x, a.y + 1.2, a.z)), hinten = new THREE.Vector3(-fx * Math.cos(this.kamNeig), Math.sin(this.kamNeig), -fz * Math.cos(this.kamNeig));
  const kz = wp.clone().addScaledVector(hinten, 7); if (!this.kamPos) this.kamPos = kz.clone(); this.kamPos.lerp(kz, Math.min(1, dt * 4));
  k.up.set(0, 1, 0); k.position.copy(this.kamPos); k.lookAt(wp.x + fx * 2, wp.y, wp.z + fz * 2); this.himmelSterne.position.copy(k.position);
  g.renderer.render(this.all, k);
};
// Auf dem Mond: grösserer Bereich ohne Geländer
P.mondGrenze = 70;
const altAussen2 = P.aussenFrame;
P.aussenFrame = function (dt) { if (this.aufMond && !this.schweben) { const R = this.deckR; this.deckR = this.mondGrenze; try { return altAussen2.call(this, dt); } finally { this.deckR = R; } } return altAussen2.call(this, dt); };
export const raum8 = true;

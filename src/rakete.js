// Bauauftrag 6 A1–A3: Echte Rakete neben dem eigenen Haus. Einsteigen → Countdown 3-2-1 → Feuer und Rauch → senkrecht
// in den Himmel. Die Stadt wird kleiner, der Himmel dunkel, dann ist man im endlosen All: Sterne, Planeten, Mond.
// Frei fliegen (Joystick + Schub), jeder eingesammelte Stern = ein Gratis-Wunsch, schwebende Buchstaben buchstabieren
// ein Wort (luftwort.js). «Landen» bringt die Rakete zurück neben das Haus.
// Ryan und Adam bekommen sie gratis (config/spieler.json raketeGratis), alle anderen kaufen sie im Autohaus (1'000'000) oder wünschen sie sich.
import * as THREE from '../vendor/three.module.min.js';
import { t, geld } from './i18n.js';
import { $, el, schliessePanel, panelOffen, toast, sprechblase } from './ui.js';
import { SFX, sprich } from './sound.js';
import { raketenModell, figur } from './models.js';
import { LuftWort } from './luftwort.js';

const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const zufall = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

function weichTextur() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
}
// Planeten-Oberflächen: Streifen (Gasriese), Flecken (Felsplanet), Erde, Mond mit Kratern
export function planetTextur(art, rnd) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const pal = { gas: ['#e8b07a', '#c97b4a', '#f3d9b1', '#a0603a'], eis: ['#bfe8ff', '#7cc6ff', '#e8f7ff', '#5aa0d8'], lila: ['#c39bff', '#8e5bd6', '#efe0ff', '#6a3fb0'], fels: ['#c96d4a', '#9a4a32', '#e39a72', '#6e3222'], gruen: ['#7ed6a0', '#3f9e6a', '#c8f2d8', '#2a6e4a'] }[art] || ['#ccc', '#999', '#eee', '#777'];
  if (art === 'erde') { x.fillStyle = '#1d5fbf'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#3f9e4a'; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(rnd() * 256, 20 + rnd() * 88, 12 + rnd() * 30, 8 + rnd() * 18, rnd() * 3, 0, 6.3); x.fill(); } x.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd() * 256, rnd() * 128, 8 + rnd() * 24, 2 + rnd() * 5, 0, 0, 6.3); x.fill(); } x.fillStyle = '#f4f8ff'; x.fillRect(0, 0, 256, 7); x.fillRect(0, 121, 256, 7); }
  else if (art === 'mond') { x.fillStyle = '#cfd3da'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 40; i++) { const r = 2 + rnd() * 9, cx = rnd() * 256, cy = rnd() * 128; x.fillStyle = 'rgba(120,125,135,0.55)'; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.fillStyle = 'rgba(240,242,246,0.5)'; x.beginPath(); x.arc(cx - r * 0.25, cy - r * 0.25, r * 0.7, 0, 6.3); x.fill(); } }
  else if (art === 'gas' || art === 'eis' || art === 'lila') { for (let y = 0; y < 128; y += 4) { x.fillStyle = pal[(Math.floor(y / 4 + Math.sin(y * 0.2) * 2) & 3)]; x.fillRect(0, y, 256, 4 + rnd() * 6); } if (art === 'gas') { x.fillStyle = '#b5513a'; x.beginPath(); x.ellipse(170, 78, 22, 10, 0, 0, 6.3); x.fill(); } }
  else { x.fillStyle = pal[0]; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 60; i++) { x.fillStyle = pal[1 + (i % 3)]; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 128, 4 + rnd() * 22, 3 + rnd() * 12, rnd() * 3, 0, 6.3); x.fill(); } x.globalAlpha = 1; }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function sternGeo() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.1 : 2.6, a = i / 10 * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 1 }); g.center(); return g;
}

export class Rakete {
  constructor(spiel, CFG) {
    this.g = spiel; this.R = Object.assign({ preis: 1000000, startHoehe: 650, tempo: 70, schubTempo: 220, sterne: 10 }, CFG.rakete || {});
    this.aktiv = false; this.phase = null; this.schub = false;
    this.wort = new LuftWort(spiel, CFG); this.wort.danach = () => this.wortSpaeter(7000);
    this.pos = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.tempo = 0;
  }
  besitzt() { return !!(this.g.sp.raketeGratis || this.g.stand.rakete); }
  // Startplatz: frei, neben dem eigenen Haus
  platz() {
    const g = this.g, h = g.meinHaus(); if (!h) return null; const sx = h.nz, sz = -h.nx;
    const frei = (x, z) => [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5], [2.5, 2.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5]].every(([a, b]) => g.stadt.frei(x + a, z + b));
    for (let r = 0; r < 40; r += 2) for (const s of [1, -1]) for (const v of [4, 8, 12]) { const x = h.x + sx * s * (9 + r) + h.nx * v, z = h.z + sz * s * (9 + r) + h.nz * v; if (frei(x, z)) return { x, z }; }
    return { x: h.x + h.nx * 10, z: h.z + h.nz * 10 };
  }
  setzen() {
    if (!this.besitzt() || this.basis) return; const o = this.platz(); if (!o) return; this.ort = o;
    const g = new THREE.Group(); g.position.set(o.x, 0, o.z);
    const beton = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5, 0.35, 32), new THREE.MeshStandardMaterial({ color: '#8d939b', roughness: 0.85 })); beton.position.y = 0.17; beton.receiveShadow = true; g.add(beton);
    const gelb = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.9, 32), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); gelb.rotation.x = -Math.PI / 2; gelb.position.y = 0.37; g.add(gelb);
    const turm = new THREE.Group(), stahl = new THREE.MeshStandardMaterial({ color: '#c0392b', metalness: 0.5, roughness: 0.4 });
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 13, 0.16), stahl); p.position.set(x, 6.5, z); turm.add(p); }
    for (let y = 1; y < 13; y += 1.6) { const q = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.1), stahl); q.position.y = y; turm.add(q); }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.4), stahl); arm.position.set(-1.6, 9.5, 0); turm.add(arm); turm.position.set(3.6, 0, 0); g.add(turm); this.arm = arm;
    this.modell = raketenModell(); this.modell.position.y = 0.35; g.add(this.modell);
    // Feuer (nur beim Start/Landen sichtbar)
    this.feuer = new THREE.Group(); const fm = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 6, 16, 1, true), fm('#ff7a1a')); f1.rotation.x = Math.PI; f1.position.y = -3; const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4, 12, 1, true), fm('#fff0a0')); f2.rotation.x = Math.PI; f2.position.y = -2;
    this.feuer.add(f1, f2); this.feuer.visible = false; this.modell.add(this.feuer);
    this.basis = g; this.g.welt.add(g);
    this.rauchTex = weichTextur(); this.rauch = [];
  }
  aktion(pos) {
    if (!this.ort || this.aktiv || this.g.imAuto) return null;
    if (Math.hypot(this.ort.x - pos.x, this.ort.z - pos.z) < 7) return { text: '🚀 ' + t('rakete_einsteigen'), f: () => this.einsteigen() };
    return null;
  }
  // ---------- HUD ----------
  hud(an) {
    let h = $('rakete-hud');
    if (!an) { if (h) h.remove(); document.body.classList.remove('im-all'); return; }
    document.body.classList.add('im-all');
    if (!h) {
      h = el('div', { id: 'rakete-hud' },
        el('div', { id: 'rk-zahl', hidden: true }),
        el('div', { id: 'rk-info' }),
        el('div', { id: 'rk-blende' }),
        el('div', { id: 'rk-knoepfe' }, el('button', { class: 'aktion-knopf rot', id: 'rk-landen', hidden: true }, '🛬 ' + t('rakete_landen')), el('button', { class: 'aktion-knopf gelb', id: 'rk-schub', hidden: true }, '🔥 ' + t('rakete_schub')), el('button', { class: 'aktion-knopf gruen', id: 'rk-aus', hidden: true }, '🧑‍🚀 ' + t('rakete_aussteigen'))));
      $('hud').append(h);
      const s = $('rk-schub'); const an = e => { e.preventDefault(); e.stopPropagation(); this.schub = true; s.classList.add('an'); }, aus = () => { this.schub = false; s.classList.remove('an'); };
      s.addEventListener('pointerdown', an); s.addEventListener('pointerup', aus); s.addEventListener('pointercancel', aus); s.addEventListener('pointerleave', aus);
      $('rk-landen').addEventListener('click', () => { SFX.klick(); this.landen(); });
      $('rk-aus').addEventListener('click', () => { SFX.klick(); this.phase === 'aussen' ? this.wiederEinsteigen() : this.aussteigen(); });
      $('rk-aus').addEventListener('pointerdown', e => e.stopPropagation());
    }
  }
  info() {
    const e = $('rk-info'); if (!e) return; const st = this.g.stand;
    const hoehe = this.phase === 'all' ? Math.round(this.R.startHoehe + this.pos.length() * 10) : Math.round(this.hoehe || 0);
    e.textContent = `⭐ ${st.freiWuensche || 0} ${t('rakete_gratis_wuensche')} · 🪙 ${geld(st.geld)} · 🚀 ${geld(hoehe)} m`;
  }
  // ---------- Start ----------
  einsteigen() {
    const g = this.g; if (this.aktiv) return; if (g.imAuto) return; schliessePanel();
    g.fig.group.visible = false; if (g.begleiter) g.begleiter.obj.visible = false;
    this.aktiv = true; this.phase = 'countdown'; this.t = 0; this.hoehe = 0; this.vy = 0; this.hud(true);
    if (this.g.stand.raketeFluege == null) this.g.stand.raketeFluege = 0; this.g.stand.raketeFluege++;
    const z = $('rk-zahl'); z.hidden = false; this.zahl = null; // Countdown läuft in startFrame (nach Spielzeit, nicht nach Timern)
    this.info();
  }
  zuendTon() { try { SFX.bums(); setTimeout(() => SFX.bums(), 200); setTimeout(() => SFX.bums(), 450); } catch {} }
  rauchPuff(p, gross = 1) {
    let s = this.rauch.find(r => !r.s.visible);
    if (!s) { if (this.rauch.length > 60) return; s = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: this.rauchTex, color: '#d9dde3', transparent: true, depthWrite: false })) }; this.g.welt.add(s.s); this.rauch.push(s); }
    s.s.visible = true; s.s.position.copy(p); s.t = 0; s.gr = gross; s.v = new THREE.Vector3((Math.random() - 0.5) * 8 * gross, Math.random() * 2, (Math.random() - 0.5) * 8 * gross);
  }
  rauchUpdate(dt) { for (const r of this.rauch) { if (!r.s.visible) continue; r.t += dt; r.s.position.addScaledVector(r.v, dt); r.v.multiplyScalar(0.985); const sc = (2 + r.t * 4) * r.gr; r.s.scale.set(sc, sc, 1); r.s.material.opacity = Math.max(0, 0.75 - r.t / 5); if (r.t > 5) r.s.visible = false; } }
  // ---------- jedes Bild (ersetzt die normale Spielschleife, solange man in der Rakete ist) ----------
  frame(dt) {
    const g = this.g; this.t += dt;
    if (this.phase === 'countdown' || this.phase === 'start' || this.phase === 'landung') this.startFrame(dt);
    else if (this.phase === 'all') this.allFrame(dt);
    else if (this.phase === 'aussen') this.aussenFrame(dt);
    if ((this.infoT = (this.infoT || 0) + dt) > 0.25) { this.infoT = 0; this.info(); g.hudAktualisieren(); }
  }
  startFrame(dt) {
    const g = this.g, k = g.kamera, o = this.ort, m = this.modell;
    if (this.phase === 'countdown') {
      const z = $('rk-zahl'), n = 3 - Math.floor(this.t);
      if (n >= 1 && n !== this.zahl) { this.zahl = n; z.textContent = n; z.classList.remove('puls'); void z.offsetWidth; z.classList.add('puls'); SFX.klick(); sprich(null, String(n)); }
      if (this.t >= 3) { this.zahl = 0; z.textContent = '🚀 ' + t('rakete_los'); sprich(null, t('rakete_los')); this.phase = 'start'; this.t = 0; this.zuendTon(); }
    }
    if (this.phase === 'start' && this.zahl === 0 && this.t > 1.4) { $('rk-zahl').hidden = true; this.zahl = -1; }
    if (this.phase === 'start') {
      this.vy = Math.min(this.vy + 22 * dt, 160); this.hoehe += this.vy * dt;
      m.position.set((Math.random() - 0.5) * 0.08 * Math.max(0, 1 - this.t / 3), 0.35 + this.hoehe, 0);
      this.arm.rotation.z = Math.min(0.9, this.t * 0.6); this.arm.position.x = -1.6 + Math.min(0.9, this.t * 0.6);
      this.puffT = (this.puffT || 0) + dt * (this.t < 4 ? 30 : 12); while (this.puffT > 1) { this.puffT--; this.rauchPuff(new THREE.Vector3(o.x + (Math.random() - 0.5) * 2, Math.max(0.5, this.hoehe - 2 - Math.random() * 6), o.z + (Math.random() - 0.5) * 2), this.t < 3 ? 1.6 : 0.8); } // Rauch nach Zeit, nicht nach Bildern
      if (this.hoehe >= this.R.startHoehe) { this.insAll(); return; }
    } else if (this.phase === 'landung') {
      const rest = Math.max(0, 1 - this.t / 4.5); this.hoehe = 260 * rest * rest; m.position.set(0, 0.35 + this.hoehe, 0);
      if (this.hoehe < 30) this.rauchPuff(new THREE.Vector3(o.x + (Math.random() - 0.5) * 2, 0.6, o.z + (Math.random() - 0.5) * 2), 1.2);
      if (this.t >= 4.6) { this.fertigGelandet(); return; }
    } else m.position.set(0, 0.35, 0);
    this.feuer.visible = this.phase !== 'countdown'; const fl = 0.8 + Math.random() * 0.5; this.feuer.scale.set(fl, fl * (this.phase === 'start' ? 1 + Math.min(2, this.vy / 50) : 0.8), fl);
    this.rauchUpdate(dt);
    // Kamera: erst vom Boden schräg nach oben, dann unter der Rakete (die Stadt wird kleiner)
    const top = m.position.y + 7; const weg = 30 + this.hoehe * 0.25;
    // bis 60 m vom Boden nach oben schauen, danach von schräg oben auf Rakete und Stadt (die Stadt wird unten immer kleiner)
    const ob = THREE.MathUtils.smoothstep(this.hoehe, 40, 160);
    k.position.set(o.x + 0.6 * weg, Math.max(3, THREE.MathUtils.lerp(this.hoehe * 0.72 + 4, this.hoehe + 18 + this.hoehe * 0.12, ob)), o.z + 0.8 * weg); k.lookAt(o.x, THREE.MathUtils.lerp(top, m.position.y - 4, ob), o.z);
    // Himmel wird dunkel, Sterne kommen
    g.tagNacht(); const d = THREE.MathUtils.smoothstep(this.hoehe, 120, this.R.startHoehe);
    if (d > 0) { const sw = new THREE.Color('#02030a'); g.himmelMat.uniforms.oben.value.lerp(sw, d); g.himmelMat.uniforms.horizont.value.lerp(new THREE.Color('#0b1a3a'), d * 0.9); g.welt.fog.color.lerp(new THREE.Color('#203050'), d * 0.6); g.sterne.material.opacity = Math.max(g.sterne.material.opacity, d); g.sonnenScheibe.visible = true; }
    g.welt.fog.near = 140 + this.hoehe; g.welt.fog.far = (g.schoen ? 580 : 380) + this.hoehe * 2.2;
    if ((this.sichtT = (this.sichtT || 0) + dt) > 0.5) { this.sichtT = 0; g.stadt.sicht(o.x, o.z, Math.min(900, g.welt.fog.far)); }
    g.renderer.shadowMap.autoUpdate = this.hoehe < 40; // hoch oben keine Schatten neu rechnen: bleibt flüssig
    $('rk-blende').style.opacity = this.phase === 'start' ? Math.max(0, (this.hoehe - this.R.startHoehe * 0.85) / (this.R.startHoehe * 0.15)) : 0;
    g.stadt.update(dt, g.zeit); g.renderer.render(g.welt, k);
  }
  // ---------- Das All ----------
  allBauen() {
    if (this.all) return; const s = this.all = new THREE.Scene(); s.background = new THREE.Color('#02030a');
    s.add(new THREE.AmbientLight('#8090b0', 0.55)); const sonne = new THREE.DirectionalLight('#fff4e0', 2.2); sonne.position.set(1, 0.6, 0.4); s.add(sonne);
    const sternPunkte = (n, gr, farbe) => { const p = []; for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(1900); p.push(v.x, v.y, v.z); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return new THREE.Points(ge, new THREE.PointsMaterial({ color: farbe, size: gr, sizeAttenuation: false, depthWrite: false, fog: false })); };
    this.himmelSterne = new THREE.Group(); this.himmelSterne.add(sternPunkte(2500, 1.6, '#ffffff'), sternPunkte(500, 2.6, '#ffe9b0'), sternPunkte(300, 2.4, '#b0d4ff')); s.add(this.himmelSterne);
    // Sonne weit weg
    const so = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); so.position.set(1, 0.6, 0.4).multiplyScalar(1700); this.sonneFern = so; this.himmelSterne.add(so);
    // Erde unter uns, Mond voraus
    const erde = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.MeshStandardMaterial({ map: planetTextur('erde', zufall(7)), roughness: 0.8 })); erde.position.set(0, -1250, 300); s.add(erde); this.erde = erde;
    const mond = new THREE.Mesh(new THREE.SphereGeometry(140, 40, 20), new THREE.MeshStandardMaterial({ map: planetTextur('mond', zufall(11)), roughness: 0.95 })); mond.position.set(260, 120, -1300); s.add(mond); this.mond = mond;
    this.planeten = new Map(); this.planetTex = {}; this.sternGeo = sternGeo();
    this.sternMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb400', emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.35 });
    this.sterneListe = []; for (let i = 0; i < this.R.sterne; i++) { const m = new THREE.Mesh(this.sternGeo, this.sternMat); m.scale.setScalar(1.6); s.add(m); this.sterneListe.push(m); }
    this.glanz = new THREE.Sprite(new THREE.SpriteMaterial({ map: weichTextur(), color: '#ffd23f', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.rakete = new THREE.Group(); const rm = raketenModell(); rm.rotation.x = -Math.PI / 2; rm.position.z = 7; this.rakete.add(rm); // Spitze zeigt nach −Z
    const fm = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5, 16, 1, true), fm('#ff7a1a')); f1.rotation.x = -Math.PI / 2; f1.position.z = 9.8; const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.4, 12, 1, true), fm('#fff0a0')); f2.rotation.x = -Math.PI / 2; f2.position.z = 9.2;
    this.allFeuer = new THREE.Group(); this.allFeuer.add(f1, f2); this.rakete.add(this.allFeuer); s.add(this.rakete);
  }
  planetTexturVon(art) { return this.planetTex[art] ||= planetTextur(art, zufall(art.length * 97 + 13)); }
  // Endlos: Planeten werden in 2500er-Zellen um die Rakete herum erzeugt und hinter ihr wieder entfernt
  planetenUpdate() {
    const Z = 2500, ci = Math.round(this.pos.x / Z), cj = Math.round(this.pos.y / Z), ck = Math.round(this.pos.z / Z);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (let k = ck - 1; k <= ck + 1; k++) {
      const key = i + ',' + j + ',' + k; if (this.planeten.has(key)) continue; const h = hash(i, j, k); const grp = new THREE.Group();
      if (!(i === 0 && j === 0 && k === 0) && h < 0.8) {
        const r = zufall(Math.floor(h * 1e9) + 1), arten = ['gas', 'eis', 'lila', 'fels', 'gruen', 'mond'], art = arten[Math.floor(r() * arten.length)], gr = 80 + r() * 220;
        const p = new THREE.Mesh(new THREE.SphereGeometry(gr, 32, 16), new THREE.MeshStandardMaterial({ map: this.planetTexturVon(art), roughness: 0.85 }));
        p.position.set((i + (r() - 0.5) * 0.6) * Z, (j + (r() - 0.5) * 0.6) * Z, (k + (r() - 0.5) * 0.6) * Z); p.rotation.set(r() * 0.6, r() * 6, r() * 0.4); grp.add(p);
        if (art === 'gas' || art === 'lila' || r() < 0.2) { const ring = new THREE.Mesh(new THREE.RingGeometry(gr * 1.35, gr * 2.0, 48), new THREE.MeshBasicMaterial({ color: art === 'lila' ? '#d7b8ff' : '#f0d9a8', side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })); ring.position.copy(p.position); ring.rotation.set(1.2 + r() * 0.4, r(), 0); grp.add(ring); }
      }
      this.all.add(grp); this.planeten.set(key, grp);
    }
    for (const [key, grp] of this.planeten) { const [i, j, k] = key.split(',').map(Number); if (Math.abs(i - ci) > 2 || Math.abs(j - cj) > 2 || Math.abs(k - ck) > 2) { this.all.remove(grp); grp.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (!o.material.map) o.material.dispose(); else o.material.dispose(); } }); this.planeten.delete(key); } }
  }
  vorne() { return new THREE.Vector3(0, 0, -1).applyQuaternion(this.q); }
  sternSetzen(m, nah = false) {
    const v = this.vorne(), oben = new THREE.Vector3(0, 1, 0).applyQuaternion(this.q), rechts = new THREE.Vector3(1, 0, 0).applyQuaternion(this.q);
    const d = nah ? 90 + Math.random() * 200 : 250 + Math.random() * 500;
    m.position.copy(this.pos).addScaledVector(v, d).addScaledVector(rechts, (Math.random() - 0.5) * d * 0.5).addScaledVector(oben, (Math.random() - 0.5) * d * 0.4); m.visible = true;
  }
  insAll() {
    const g = this.g; this.allBauen(); this.phase = 'all'; this.t = 0; this.feuer.visible = false; this.modell.visible = false;
    for (const r of this.rauch) r.s.visible = false;
    this.pos.set(0, 0, 0); this.q.identity(); this.tempo = this.R.tempo; this.kamPos = null;
    this.sterneListe.forEach((m, i) => this.sternSetzen(m, i < 4));
    $('rk-landen').hidden = false; $('rk-schub').hidden = false; $('rk-aus').hidden = false; $('rk-aus').textContent = '🧑‍🚀 ' + t('rakete_aussteigen');
    g.welt.fog.near = 140; g.welt.fog.far = g.schoen ? 580 : 380; g.stadt.sicht(g.p.x, g.p.z, g.welt.fog.far + 20); // Stadt wieder normal
    sprechblase('🌌 ' + t('rakete_im_all'), 6000); sprich(null, t('rakete_im_all'));
    this.wortSpaeter(5000);
    setTimeout(() => { const b = $('rk-blende'); if (b) { b.style.transition = 'opacity 1.2s'; b.style.opacity = 0; setTimeout(() => b.style.transition = '', 1300); } }, 50);
  }
  wortSpaeter(ms) {
    clearTimeout(this.wortT); this.wortT = setTimeout(() => {
      if (!this.aktiv || this.phase !== 'all') return; if (panelOffen()) { this.wortSpaeter(4000); return; }
      const v = this.vorne(), oben = new THREE.Vector3(0, 1, 0).applyQuaternion(this.q), rechts = new THREE.Vector3(1, 0, 0).applyQuaternion(this.q), basis = this.pos.clone();
      this.wort.start(this.all, 'all', (i) => basis.clone().addScaledVector(v, 140 + i * 75).addScaledVector(rechts, Math.sin(i * 1.7) * 22).addScaledVector(oben, Math.cos(i * 1.3) * 12)) // etwas versetzt: man muss lenken
        .then(ok => { if (ok) sprechblase('🔤 ' + t('luft_im_all'), 4500); });
    }, ms);
  }
  allFrame(dt) {
    const g = this.g, e = g.eingabe, k = g.kamera; const blockiert = panelOffen();
    const jx = blockiert ? 0 : e.x, jy = blockiert ? 0 : e.y;
    // Lenken: Joystick links/rechts = drehen, hoch/runter = Nase hoch/runter (sanft, damit Kinder nicht schwindlig werden)
    const dq = new THREE.Quaternion();
    dq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -jx * 1.1 * dt); this.q.multiply(dq);
    dq.setFromAxisAngle(new THREE.Vector3(1, 0, 0), jy * 0.9 * dt); this.q.multiply(dq);
    // langsam wieder gerade rollen
    const oben = new THREE.Vector3(0, 1, 0).applyQuaternion(this.q), rechts = new THREE.Vector3(1, 0, 0).applyQuaternion(this.q);
    const roll = rechts.y; dq.setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll * 1.5 * dt); this.q.multiply(dq); this.q.normalize();
    const schub = this.schub || e.tasten.has('ShiftLeft') || e.tasten.has('Space');
    const ziel = blockiert ? 8 : schub ? this.R.schubTempo : this.R.tempo; this.tempo += (ziel - this.tempo) * Math.min(1, dt * (schub ? 1.2 : 0.8));
    const v = this.vorne(); this.pos.addScaledVector(v, this.tempo * dt);
    this.rakete.position.copy(this.pos); this.rakete.quaternion.copy(this.q);
    const fl = (0.7 + Math.random() * 0.4) * (0.6 + this.tempo / this.R.schubTempo); this.allFeuer.scale.set(fl, fl, fl * 1.4);
    // Kamera hinten-oben, weich nachgeführt
    const kz = this.pos.clone().addScaledVector(v, -26).addScaledVector(oben, 9);
    if (!this.kamPos) this.kamPos = kz.clone(); this.kamPos.lerp(kz, Math.min(1, dt * 4));
    k.position.copy(this.kamPos); k.up.copy(oben); k.lookAt(this.pos.clone().addScaledVector(v, 30));
    this.himmelSterne.position.copy(k.position);
    // Erde und Mond bleiben (weit weg), Planeten endlos
    if ((this.planT = (this.planT || 0) + dt) > 0.5) { this.planT = 0; this.planetenUpdate(); }
    // Sterne einsammeln: jeder Stern = ein Gratis-Wunsch. Nahe Sterne werden sanft angezogen.
    for (const m of this.sterneListe) {
      m.rotation.y += dt * 2; const d = m.position.distanceTo(this.pos);
      if (d < 95) m.position.lerp(this.pos, Math.min(1, dt * 2.6));
      if (d < 18) { this.sternGefangen(m); continue; }
      const hinten = m.position.clone().sub(this.pos).dot(v) < -60; if (hinten || d > 1100) this.sternSetzen(m);
    }
    this.wort.update(dt, this.pos, 14);
    // nicht in Planeten hineinfliegen: sanft aussen herum schieben
    for (const grp of this.planeten.values()) { const pl = grp.children[0]; if (!pl) continue; const r = pl.geometry.parameters.radius + 25, d = this.pos.distanceTo(pl.position); if (d < r) this.pos.copy(pl.position).addScaledVector(this.pos.clone().sub(pl.position).normalize(), r); }
    for (const pl of [this.mond, this.erde]) { const r = pl.geometry.parameters.radius + 25; if (this.pos.distanceTo(pl.position) < r) this.pos.copy(pl.position).addScaledVector(this.pos.clone().sub(pl.position).normalize(), r); }
    // Buchstaben zu weit hinten gelassen: neue vor die Rakete legen
    if (this.wort.aktiv && !this.wort.runde.fertig && (this.wortPruefT = (this.wortPruefT || 0) + dt) > 2) { this.wortPruefT = 0; const s = this.wort.liste.find(x => x.visible); if (s && (s.position.distanceTo(this.pos) > 1400 || s.position.clone().sub(this.pos).dot(v) < -200)) { const R = this.wort.runde, rest = this.wort.liste.filter(x => x.visible); rest.forEach((x, n) => x.position.copy(this.pos).addScaledVector(v, 140 + n * 75)); rest.forEach(x => x.userData.basisY = x.position.y); void R; } }
    g.renderer.render(this.all, k);
  }
  sternGefangen(m) {
    const st = this.g.stand; st.freiWuensche = (st.freiWuensche || 0) + 1; st.sterneGesamt = (st.sterneGesamt || 0) + 1;
    // Bauauftrag 7: deutlich sichtbare Belohnung – Wunsch UND Geld, grosse Anzeige, Funken
    // Bauauftrag 10 (B3): jeder Stern = 1 Gratis-Wunsch (kein Geld mehr statt Wunsch)
    const gld = this.R.sternGeld ?? 0; st.geld += gld; this.g.hudAktualisieren?.();
    SFX.wunsch(); SFX.muenze?.(); toast('⭐ ' + t('rakete_stern', { n: st.freiWuensche }), 2200); this.wort.funkenBei(m.position.clone(), 60, this.all);
    this.belohnung(`⭐ +1 ${t('wunsch')}` + (gld ? `   🪙 +${geld(gld)}` : '') + ` (${st.freiWuensche})`); this.sterneGefangen = (this.sterneGefangen || 0) + 1;
    if (st.sterneGesamt === 1) { sprechblase('⭐ ' + t('rakete_stern_erklaerung'), 5000); sprich(null, t('rakete_stern_erklaerung')); }
    this.sternSetzen(m); this.g.speichern(); this.info();
  }
  // ---------- Bauauftrag 7: Im All aussteigen ----------
  // Die Rakete parkt an einer Weltraum-Plattform. Man läuft mit Mondschuhen herum (leichte Schwerkraft, kann nicht wegfliegen)
  // und schaut sich Dinge an: Fernrohr, Fahne, Satellit, Erde und Mond. «Einsteigen» bringt einen zurück in die Rakete.
  deckBauen() {
    if (this.deck) return; const d = this.deck = new THREE.Group(), m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.4, ...o });
    const R0 = this.deckR = 16;
    const boden = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0 - 1, 0.8, 48), m('#9aa5b5')); boden.position.y = -0.4; d.add(boden);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(R0 - 2.5 - i * 2.2, 0.06, 6, 48), m('#4fc3f7', { emissive: '#1e88e5', emissiveIntensity: 0.8 })); r.rotation.x = Math.PI / 2; r.position.y = 0.02; d.add(r); }
    const gel = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.3, 0.08, 6, 64), m('#ffd23f')); gel.rotation.x = Math.PI / 2; gel.position.y = 1.1; d.add(gel);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), m('#ffd23f')); st.position.set(Math.cos(a) * (R0 - 0.3), 0.55, Math.sin(a) * (R0 - 0.3)); d.add(st); }
    // Fernrohr
    const fern = new THREE.Group(); const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 16), m('#e8eef5')); rohr.rotation.z = 1.0; rohr.position.y = 1.7; fern.add(rohr);
    for (const a of [0, 2.1, 4.2]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), m('#333')); b.position.set(Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35); b.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); fern.add(b); }
    fern.position.set(7, 0, -4); d.add(fern);
    // Fahne mit Stern
    const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), m('#ddd')); stange.position.set(-7, 1.5, 3); d.add(stange);
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#2f80ed'; x.fillRect(0, 0, 128, 80); x.font = '56px sans-serif'; x.textAlign = 'center'; x.fillText('⭐', 64, 60);
    const fahne = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide })); fahne.position.set(-6.2, 2.5, 3); d.add(fahne); this.fahne = fahne;
    // Satellit dreht sich langsam über der Plattform
    const sat = new THREE.Group(); sat.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.6), m('#d4af37', { metalness: 0.8 })));
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 1.2), m('#1a3d8f', { emissive: '#0d2a6b', emissiveIntensity: 0.4 })); p.position.x = sx * 2.2; sat.add(p); }
    sat.position.set(0, 9, -6); d.add(sat); this.satellit = sat;
    this.dinge = [{ id: 'fernrohr', pos: fern.position, txt: 'rk_ding_fernrohr' }, { id: 'fahne', pos: new THREE.Vector3(-7, 0, 3), txt: 'rk_ding_fahne' }, { id: 'satellit', pos: new THREE.Vector3(0, 0, -6), txt: 'rk_ding_satellit' }, { id: 'erde', pos: new THREE.Vector3(0, 0, R0 - 2), txt: 'rk_ding_erde' }];
    // Astronaut: Spielerfigur mit weissem Anzug und Glashelm
    const sp = this.g.sp; const f = this.astro = figur({ shirt: '#f2f4f7', hose: '#e3e7ee', haare: sp.haare, haut: sp.haut, tee: '#f2f4f7' });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.3 })); helm.position.y = 1.62; f.group.add(helm);
    const rucks = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.25), m('#e3e7ee')); rucks.position.set(0, 1.25, -0.25); f.group.add(rucks);
    d.add(f.group); this.all.add(d);
  }
  aussteigen() {
    if (this.phase !== 'all') return; this.deckBauen(); const g = this.g;
    // Plattform vor die Rakete legen, waagrecht; die Rakete parkt aufrecht am Rand
    const v = this.vorne(); this.deck.position.copy(this.pos).addScaledVector(v, 30); this.deck.position.y -= 6; this.deck.rotation.set(0, 0, 0);
    this.rakete.position.copy(this.deck.position).add(new THREE.Vector3(-this.deckR - 6, 7, 0)); this.rakete.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); this.allFeuer.visible = false;
    this.phase = 'aussen'; this.astroP = { x: -this.deckR + 3, y: 0, z: 0, vy: 0 }; this.astroYaw = Math.PI / 2; this.kamPos = null; this.gesehen = new Set(); this.tempo = 0;
    $('rk-schub').hidden = true; $('rk-aus').textContent = '🚀 ' + t('rakete_einsteigen_wieder'); const sb = $('rk-springen'); if (sb) sb.hidden = false;
    sprechblase('🧑‍🚀 ' + t('rakete_draussen'), 5000); sprich(null, t('rakete_draussen'));
    if (!$('rk-springen')) { const b = el('button', { class: 'aktion-knopf gelb', id: 'rk-springen' }, '⬆️'); $('rk-knoepfe').append(b); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.astroSprung = true; }); }
    else $('rk-springen').hidden = false;
  }
  wiederEinsteigen() {
    if (this.phase !== 'aussen') return; const v = this.vorne();
    this.pos.copy(this.rakete.position); this.q.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)); this.allFeuer.visible = true; this.kamPos = null; this.tempo = 10;
    this.phase = 'all'; $('rk-schub').hidden = false; $('rk-aus').textContent = '🧑‍🚀 ' + t('rakete_aussteigen'); const sb = $('rk-springen'); if (sb) sb.hidden = true; SFX.tuer?.();
  }
  aussenFrame(dt) {
    const g = this.g, e = g.eingabe, k = g.kamera, blockiert = panelOffen(), a = this.astroP, R0 = this.deckR;
    this.astroYaw -= e.kamDx * 0.006; this.kamNeig = Math.max(-0.1, Math.min(1.1, (this.kamNeig ?? 0.35) + e.kamDy * 0.004));
    const jx = blockiert ? 0 : e.x, jy = blockiert ? 0 : e.y, fx = Math.sin(this.astroYaw), fz = Math.cos(this.astroYaw);
    const vx = (fx * jy - fz * jx) * 3.2, vz = (fz * jy + fx * jx) * 3.2;
    a.x += vx * dt; a.z += vz * dt; const r = Math.hypot(a.x, a.z); if (r > R0 - 0.9) { a.x *= (R0 - 0.9) / r; a.z *= (R0 - 0.9) / r; } // Geländer: man kann nicht wegfliegen
    if ((this.astroSprung || e.tasten.has('Space')) && a.y <= 0.001) a.vy = 4.2; this.astroSprung = false;
    a.vy -= 2.2 * dt; a.y = Math.max(0, a.y + a.vy * dt); if (a.y === 0) a.vy = Math.max(0, a.vy); // Mondschwerkraft: hohe, langsame Sprünge
    const f = this.astro; f.group.position.set(a.x, a.y, a.z); const lauf = Math.hypot(vx, vz) > 0.1; if (lauf) f.group.rotation.y = Math.atan2(vx, vz); f.update(dt, lauf ? 2.2 : 0, a.y > 0.05);
    this.satellit.rotation.y += dt * 0.4; this.satellit.position.y = 9 + Math.sin(this.t * 0.8) * 0.5; this.fahne.rotation.y = Math.sin(this.t * 1.3) * 0.15;
    // Dinge ansehen: nah heran → Erklärung (einmal pro Ding)
    for (const d of this.dinge) { if (this.gesehen.has(d.id)) continue; if (Math.hypot(d.pos.x - a.x, d.pos.z - a.z) < 3.2) { this.gesehen.add(d.id); const tx = t(d.txt); sprechblase('🔭 ' + tx, 6000); sprich(null, tx); } }
    // Kamera hinter dem Astronauten
    const wp = this.deck.localToWorld(new THREE.Vector3(a.x, a.y + 1.4, a.z)), hinten = new THREE.Vector3(-fx * Math.cos(this.kamNeig), Math.sin(this.kamNeig), -fz * Math.cos(this.kamNeig));
    const kz = wp.clone().addScaledVector(hinten, 7); if (!this.kamPos) this.kamPos = kz.clone(); this.kamPos.lerp(kz, Math.min(1, dt * 5));
    k.up.set(0, 1, 0); k.position.copy(this.kamPos); k.lookAt(wp.x + fx * 2, wp.y - 0.3, wp.z + fz * 2); this.himmelSterne.position.copy(k.position);
    g.renderer.render(this.all, k);
  }
  belohnung(text) {
    const b = el('div', { class: 'stern-belohnung' }, text); $('hud').append(b); setTimeout(() => b.remove(), 2300);
  }
  // ---------- Landen: zurück neben das eigene Haus ----------
  landen() {
    if (this.phase === 'aussen') this.wiederEinsteigen();
    if (!this.aktiv || this.phase === 'landung' || this.phase === 'countdown') return; const g = this.g; const ab = $('rk-aus'); if (ab) ab.hidden = true;
    clearTimeout(this.wortT); if (this.wort.aktiv) { if (panelOffen()) schliessePanel(); this.wort.weg(); }
    $('rk-landen').hidden = true; $('rk-schub').hidden = true; this.schub = false;
    g.kamera.up.set(0, 1, 0); this.modell.visible = true; this.phase = 'landung'; this.t = 0; this.hoehe = 260;
    sprich(null, t('rakete_landet')); sprechblase('🛬 ' + t('rakete_landet'), 3500);
    const b = $('rk-blende'); if (b) { b.style.opacity = 1; setTimeout(() => { b.style.transition = 'opacity 1s'; b.style.opacity = 0; setTimeout(() => b.style.transition = '', 1100); }, 60); }
  }
  fertigGelandet() {
    const g = this.g, h = g.meinHaus(); this.aktiv = false; this.phase = null; this.feuer.visible = false; this.modell.position.set(0, 0.35, 0); this.arm.rotation.z = 0; this.arm.position.x = -1.6;
    for (const r of this.rauch) r.s.visible = false;
    g.welt.fog.near = 140; g.welt.fog.far = g.schoen ? 580 : 380; g.kamera.up.set(0, 1, 0); g.renderer.shadowMap.autoUpdate = true;
    // neben der Rakete aussteigen, Blick zum Haus
    const o = this.ort; const ax = h ? h.x - o.x : 1, az = h ? h.z - o.z : 0, l = Math.hypot(ax, az) || 1; let x = o.x + ax / l * 6, z = o.z + az / l * 6;
    if (!g.stadt.frei(x, z)) { const f = g.freierPlatz(x, z); x = f.x; z = f.z; }
    g.p.x = x; g.p.z = z; g.p.y = 0; g.p.vy = 0; g.p.rot = Math.atan2(ax, az); g.kam.yaw = g.p.rot;
    g.fig.group.visible = true; if (g.begleiter) { g.begleiter.obj.visible = true; g.begleiter.obj.position.set(x + 1, 0, z); }
    this.hud(false); g.stadt.sicht(x, z, g.welt.fog.far + 20); toast('🏠 ' + t('rakete_gelandet'), 2600); g.speichern();
  }
}

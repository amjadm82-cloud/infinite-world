// Bauauftrag 8 (Ryans Fehler-Anruf, 23.12.2026)
// 1) Admin-Wunsch erscheint IMMER sichtbar: neues Exemplar in einer anderen Farbe direkt vor dem Kind (draussen und drinnen),
//    keine «schon vorhanden»-Meldung; was gehört und erkannt wurde, wird mitgeschrieben (this.adminLog, Konsole).
// 2) Hacker an der Tür, die Polizei glaubt nicht → alle Polizisten machen Eis-Pause, die Bauklotz-Rakete fliegt sichtbar
//    (Kamera fliegt mit) zur LEEREN Wache, die Wache fällt wie Bauklötze zusammen und baut sich wieder auf. Niemand ist drin.
// 3) Gesprächszimmer statt Gefängnis nach der Rakete: helles Zimmer, Tisch, zwei Stühle, freundlicher Polizist fragt nach,
//    das Kind erklärt (Sprache, Schreiben oder Knöpfe), 1–2 Rückfragen, dann «Danke … ruf uns lieber an» – frei.
// 4) Sitzen und Liegen auf Stühlen, Sofa, Sessel, Bett (Knopf «Sitzen», «Aufstehen»); am Hacker-Schreibtisch sitzen = Hacker-Arbeit.
import * as THREE from '../vendor/three.module.min.js';
import { tn, getLang } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sprichRolle, sirene } from './sound.js';
import { figur, mat, artikel, tier } from './models.js';
import { hoere, kannHoeren, kiBereit, kiRolle, kiRolleNeu } from './ki.js';
import { TX8 } from './texte8.js';
import { TX7 } from './texte7c.js';
import { realeMoebel } from './moebel8.js';

const tx = (k, v) => { const L = TX8[getLang()] || TX8.de; let s = L[k] ?? TX8.de[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll('{' + a + '}', b); return s; };
const tx7 = (k) => { const L = TX7[getLang()] || TX7.de; return L[k] ?? TX7.de[k] ?? k; };
const POLIZEI_STIMME = { pitch: 0.85, rate: 0.98 };

export function bauauftrag8Einbauen(Spiel, CFG, E) {
  const P = Spiel.prototype;
  P.ba8tx7 = tx7; P.ba8tx = tx;

  // ================= 1) Admin-Wunsch =================
  P.adminLogSchreiben = function (eintrag) {
    this.adminLog = this.adminLog || []; const e = { zeit: new Date().toISOString(), sprache: getLang(), ...eintrag }; this.adminLog.push(e); if (this.adminLog.length > 50) this.adminLog.shift();
    try { console.info('[Admin-Wunsch]', JSON.stringify(e)); } catch {}
    return e;
  };
  // Variante: beim zweiten, dritten … gleichen Wunsch eine andere Farbe (ausser das Kind hat eine Farbe gesagt)
  P.adminVariante = function (d, gesagteFarbe) {
    this.adminZaehler = this.adminZaehler || {}; const n = (this.adminZaehler[d.id] = (this.adminZaehler[d.id] || 0) + 1);
    if (gesagteFarbe) return { n, farbe: gesagteFarbe };
    if (n === 1) return { n, farbe: d.farbe || null };
    const farben = (CFG.wuensche.farben || []).map(f => f.hex).filter(h => h !== d.farbe);
    return { n, farbe: farben[(n - 2) % farben.length] || null };
  };
  // Neues Exemplar sichtbar vor dem Kind erscheinen lassen (in der Welt oder im Haus)
  P.adminErscheinen = function (d, farbe, n) {
    const sc = this.wo === 'welt' ? this.welt : this.innen?.scene; if (!sc) return null;
    let o = null;
    if (d.typ === 'tier') o = tier(d.art, farbe || d.farbe);
    else if (d.typ === 'auto') { if (this.wo === 'welt') return null; o = artikel({ art: 'spielauto', farbe: farbe || d.farbe }); }
    else if (['kleid', 'moebel', 'spielzeug', 'essen'].includes(d.typ)) o = artikel({ art: d.art, farbe: farbe || d.farbe, typ: d.typ });
    if (!o) return null;
    const gr = new THREE.Group(); gr.add(o);
    if (d.typ === 'kleid') { o.scale.setScalar(2.4); o.position.y = 0.9; } else if (d.typ === 'spielzeug' || d.typ === 'essen') o.scale.setScalar(1.6);
    // Glitzer-Ring, damit man es sofort sieht
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; gr.add(ring);
    const p = this.p, ab = 2.2 + ((n || 1) % 3) * 0.6, seit = ((n || 1) % 2 ? 1 : -1) * 0.7;
    gr.position.set(p.x + Math.sin(p.rot) * ab + Math.cos(p.rot) * seit, 0, p.z + Math.cos(p.rot) * ab - Math.sin(p.rot) * seit); gr.rotation.y = p.rot + Math.PI;
    gr.scale.setScalar(0.01); sc.add(gr);
    this.adminDinge = (this.adminDinge || []).filter(x => x.gr.parent); this.adminDinge.push({ gr, ring, t: 0, sc, id: d.id, typ: d.typ });
    while (this.adminDinge.length > 12) { const alt = this.adminDinge.shift(); alt.gr.parent?.remove(alt.gr); }
    return gr;
  };
  P.adminDingeUpdate = function (dt) {
    for (const a of this.adminDinge || []) { a.t += dt; const s = Math.min(1, a.t / 0.5); a.gr.scale.setScalar(s < 1 ? s * (1.25 - 0.25 * s) : 1);
      a.ring.material.opacity = Math.max(0, 0.9 - a.t / 6); a.ring.scale.setScalar(1 + Math.sin(a.t * 6) * 0.08);
      if (a.typ === 'kleid') a.gr.children[0].rotation.y += dt * 1.5; else if (a.typ === 'tier') a.gr.position.y = Math.abs(Math.sin(a.t * 5)) * 0.15 * Math.max(0, 1 - a.t / 4); }
  };
  P.adminPanel = function () {
    if (!this.istRA()) return;
    const aus = el('div', { class: 'info-zeile', id: 'admin-aus', style: 'font-size:22px;min-height:2.6em' }, this.ba8tx7('admin_info'));
    const gehoert = el('div', { class: 'info-zeile', id: 'admin-gehoert', style: 'font-size:16px;opacity:.75;min-height:1.4em' });
    const geben = (text, quelle) => {
      text = (text || '').trim(); gehoert.textContent = text ? '🗣️ ' + tx('admin_gehoert', { x: text }) : '';
      if (!text) { this.adminLogSchreiben({ quelle, gehoert: '', erkannt: null }); aus.textContent = '🤔 ' + tx('admin_nichts_gehoert'); if (!window.__iwNichtsGesagt) { window.__iwNichtsGesagt = true; sprich(null, tx('admin_nichts_gehoert')); } return; }
      const r = this.w7Erkennen(text);
      if (!r) { this.adminLogSchreiben({ quelle, gehoert: text, erkannt: null }); aus.textContent = '🤔 ' + this.ba8tx7('nicht_erkannt'); sprich(null, this.ba8tx7('nicht_erkannt')); return; }
      const { n, farbe } = this.adminVariante(r.d, r.farbe);
      const icon = this.wunschErfuellen(r.d, farbe); // Admin: immer gratis, immer neu (nie «hast du schon»)
      const gr = this.adminErscheinen(r.d, farbe, n);
      this.adminLogSchreiben({ quelle, gehoert: text, erkannt: r.d.id, typ: r.d.typ, farbe, nummer: n, sichtbar: !!gr || r.d.typ === 'auto' || r.d.typ === 'hausstufe' || r.d.typ === 'rakete' });
      SFX.wunsch(); const name = tn(r.d.name) || r.d.id;
      aus.textContent = `✨ ${icon} ${n > 1 ? tx('admin_neu', { x: name, n }) : name} – ${this.ba8tx7('erschienen')}`; sprich(null, this.ba8tx7('erschienen'));
      this.w7Funken?.(); this.adminZahl = (this.adminZahl || 0) + 1;
    };
    const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'admin-feld', dir: 'auto', placeholder: this.ba8tx7('admin_schreib') });
    feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { geben(feld.value, 'tippen'); feld.value = ''; } });
    const mic = knopf('🎤 ' + this.ba8tx7('sprich'), async () => { this.rayanWachStop?.(); mic.classList.add('hoert'); const x = await this.w7WunschHoeren(aus); mic.classList.remove('hoert'); geben(x, 'mikrofon'); }, 'rot gross-mic'); mic.id = 'admin-mic';
    panel('🛡️ ' + this.ba8tx7('admin'), el('div', {}, el('div', { class: 'polizei-kopf' }, '🛡️'), aus, gehoert, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => { geben(feld.value, 'tippen'); feld.value = ''; }, 'blau'))));
  };

  // ================= 2) Hacker → Rakete auf die leere Wache =================
  const altTuer = P.tuerGespraech;
  P.tuerGespraech = function (opts = {}) {
    if (opts.grund === 'hacker' && this.istRA?.()) opts = { ...opts, schlecht: () => this.hackerRakete() };
    return altTuer.call(this, opts);
  };
  P.hackerRakete = async function () {
    const sag = async (text, ms = 6000) => { sprechblase('👮 ' + text, ms); await sprichRolle(text, POLIZEI_STIMME, getLang()); };
    this.hackerRaketeLaeuft = true;
    if (this.ba9OhneSatz) { this.ba9OhneSatz = false; await sag(this.ba9LeerText || tx('hacker_glaubt_nicht')); } else await sag(tx('hacker_glaubt_nicht')); // BA9: nach der Auswahl «Ja»
    // Alle Polizisten gehen Eis essen → Wache ganz leer (niemand drin, niemand verletzt)
    this.polizei?.aufgeben?.(); sirene(false); this.stand.gesucht = null; this.plakateWeg?.();
    if (this.wo === 'innen') this.raus();
    await new Promise(r => setTimeout(r, 600));
    sprechblase('🍦 ' + tx('wache_leer_pause'), 6000); await sprichRolle(tx('wache_leer_pause'), {}, getLang());
    if (this.stand.w7.wachenRaketen <= 0) this.stand.w7.wachenRaketen = 1; // Ryan und Adam haben immer eine Bauklotz-Rakete
    this.raketeMitKamera = true; this.wachenRakete();
    if (!this.wacheFlug) { this.raketeMitKamera = false; this.hackerRaketeLaeuft = false; return; }
    sprechblase('🚀 ' + tx('rakete_los'), 4000); sprich(null, tx('rakete_los'));
  };
  // Rakete fliegt länger und die Kamera fliegt mit (sonst sieht man es nicht)
  const altRakete = P.wachenRakete;
  P.wachenRakete = function () {
    altRakete.call(this); const f = this.wacheFlug; if (!f) return;
    const weit = f.start.distanceTo(f.end); f.dauer = Math.min(CFG.ba8?.flugSek ?? 5, Math.max(2.5, weit / 60));
    this.wacheFilm = { t: 0, phase: 'flug', ende: 0 }; this.raketeGespraechBis = Date.now() + 15 * 60000;
  };
  const altEinsturz = P.w7Einsturz;
  P.w7Einsturz = function () {
    altEinsturz.call(this);
    if (this.wacheFilm) { this.wacheFilm.phase = 'einsturz'; this.wacheFilm.ende = this.wacheFilm.t + (CFG.ba8?.einsturzSek ?? 7); }
    this.einsturzZahl = (this.einsturzZahl || 0) + 1;
    // Danach kommt die Polizei – freundlich, ins Gesprächszimmer (nicht ins Gefängnis)
    clearTimeout(this.polizeiKommtUhr); if (CFG.ba8?.polizeiNachRakete !== false) this.polizeiKommtUhr = setTimeout(() => this.polizeiKommt(), (CFG.ba8?.polizeiKommtSek ?? 14) * 1000);
  };
  const altModus = P.w7Modus;
  P.w7Modus = function (dt) {
    if (this.gz) { this.gzFrame(dt); return true; }
    if (this.wacheFilm) { this.wacheFilmFrame(dt); return true; }
    return altModus.call(this, dt);
  };
  P.wacheFilmFrame = function (dt) {
    const F = this.wacheFilm; F.t += dt; const k = this.kamera;
    this.w7WacheUpdate(dt); this.stadt.update(dt, this.zeit); this.tagNacht?.(); this.adminDingeUpdate(dt);
    const f = this.wacheFlug, z = f ? f.ziel : this.wacheKaputt?.ziel;
    if (f) { const r = f.r.position, d = f.end.clone().sub(f.start).setY(0).normalize(); k.position.set(r.x - d.x * 14, r.y + 6, r.z - d.z * 14); k.lookAt(r.x + d.x * 6, r.y, r.z + d.z * 6); }
    else if (z) { const w = F.t * 0.15; k.position.set(z.x + Math.sin(w) * 38, Math.max(18, z.h * 1.6), z.z + Math.cos(w) * 38); k.lookAt(z.x, z.h * 0.3, z.z); }
    if ((F.sichtT = (F.sichtT || 0) + dt) > 0.4) { F.sichtT = 0; this.stadt.sicht(k.position.x, k.position.z, this.welt.fog.far + 20); }
    this.renderer.render(this.welt, k);
    if (F.phase === 'einsturz' && F.t > F.ende) { this.wacheFilm = null; this.raketeMitKamera = false; this.hackerRaketeLaeuft = false; this.stadt.sicht(this.p.x, this.p.z, this.welt.fog.far + 20); }
  };

  // ================= 3) Gesprächszimmer statt Gefängnis =================
  const altGefaengnis = P.gefaengnisPanel;
  P.gefaengnisPanel = function (grund) {
    if (Date.now() < (this.raketeGespraechBis || 0)) { this.polizeiKommt(true); return; }
    return altGefaengnis.call(this, grund);
  };
  P.polizeiKommt = async function (sofort) {
    if (this.gz || this.wacheFilm) { clearTimeout(this.polizeiKommtUhr); this.polizeiKommtUhr = setTimeout(() => this.polizeiKommt(sofort), 2000); return; }
    if (panelOffen()) schliessePanel();
    if (!sofort) { sirene(true); setTimeout(() => sirene(false), 2500); sprechblase('🚓 ' + tx('polizei_kommt'), 3500); await new Promise(r => setTimeout(r, 2600)); }
    sprechblase('👮 ' + tx('pol_gefaengnis_nein'), 7000); await sprichRolle(tx('pol_gefaengnis_nein'), POLIZEI_STIMME, getLang());
    this.gespraechsZimmer();
  };
  P.gespraechsZimmer = function () {
    if (this.gz) return; const st = this.stand; st.gefaengnis = null; st.gesucht = null; this.plakateWeg?.(); sirene(false);
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#dfeefc');
    sc.add(new THREE.HemisphereLight('#ffffff', '#d9c7a8', 1.6)); const sonne = new THREE.DirectionalLight('#fff6e0', 1.6); sonne.position.set(3, 6, 4); sc.add(sonne);
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); sc.add(b); return b; };
    // helles Zimmer: Holzboden, cremefarbene Wände, grosses Fenster mit Himmel, Pflanze, Bild an der Wand
    box(9, 0.1, 8, mat('#d8b98c', { r: 0.7 }), 0, -0.05, 0); box(9, 3.4, 0.1, mat('#fbf6ec'), 0, 1.7, -4); box(0.1, 3.4, 8, mat('#f6efe0'), -4.5, 1.7, 0); box(0.1, 3.4, 8, mat('#f6efe0'), 4.5, 1.7, 0);
    box(3.2, 1.6, 0.04, mat('#9fd3ff', { e: '#bfe6ff', ei: 0.6 }), 0.8, 1.9, -3.94); box(3.4, 0.1, 0.1, mat('#ffffff'), 0.8, 2.75, -3.9); box(3.4, 0.1, 0.1, mat('#ffffff'), 0.8, 1.05, -3.9); box(0.06, 1.6, 0.06, mat('#ffffff'), 0.8, 1.9, -3.9);
    box(1.2, 0.8, 0.04, mat('#ffd166'), -4.44, 1.9, -1.2).rotation.y = Math.PI / 2; box(0.8, 0.5, 0.05, mat('#6ec6a0'), -4.42, 1.9, -1.2).rotation.y = Math.PI / 2;
    const topf = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 16), mat('#c96f4a')); topf.position.set(3.6, 0.25, -3.3); sc.add(topf);
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat(i % 2 ? '#3f9b4f' : '#55b365')); b.position.set(3.6 + Math.sin(i) * 0.25, 0.8 + (i % 3) * 0.22, -3.3 + Math.cos(i) * 0.25); sc.add(b); }
    // Tisch und zwei Stühle
    const holz = mat('#a8774a', { r: 0.6 }); box(1.8, 0.07, 1.0, holz, 0, 0.76, 0); for (const [x, z] of [[-0.82, -0.42], [0.82, -0.42], [-0.82, 0.42], [0.82, 0.42]]) box(0.06, 0.74, 0.06, holz, x, 0.37, z);
    const becher = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 12), mat('#ffffff')); becher.position.set(-0.4, 0.85, -0.1); sc.add(becher);
    const stuhl = (z, rot) => { const g = new THREE.Group(); const m = mat('#4f7cac', { r: 0.8 }); const b = (w, h, d, x, y, zz, mm = m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mm); q.position.set(x, y, zz); g.add(q); };
      b(0.5, 0.06, 0.5, 0, 0.46, 0); b(0.5, 0.5, 0.06, 0, 0.74, -0.22); for (const [x, zz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) b(0.04, 0.46, 0.04, x, 0.23, zz, mat('#c0c6cc', { m: 0.7, r: 0.3 }));
      g.position.set(0, 0, z); g.rotation.y = rot; sc.add(g); };
    stuhl(-1.05, 0); stuhl(1.05, Math.PI);
    // Polizist (freundlich, sitzt) und das Kind (sitzt)
    const pol = figur({ shirt: '#1f3a68', hose: '#18202c', haare: '#3a2a1c', tee: '#dfe6ee' }); pol.setKleider?.({ hut: 'kappe', hutFarbe: '#1f3a68' });
    const kind = figur({ shirt: this.sp.jacke || this.sp.farbe, haare: this.sp.haare, haut: this.sp.haut, maedchen: this.istMaedchen?.() });
    for (const [f, z, rot] of [[pol, -1.0, 0], [kind, 1.0, Math.PI]]) { f.update(0.01, 0, false); f.sitzen(true); f.group.position.set(0, 0.5 + SITZ_Y, z); f.group.rotation.y = rot; sc.add(f.group); }
    const k = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 60); k.position.set(3.4, 2.3, 2.9); k.lookAt(0, 0.9, 0);
    this.gz = { sc, k, pol, kind, t: 0 }; document.body.classList.add('ba8-vollbild'); this.gesprZimmerZahl = (this.gesprZimmerZahl || 0) + 1;
    this.gzGespraech();
  };
  P.gzFrame = function (dt) {
    const G = this.gz; G.t += dt; G.k.aspect = innerWidth / innerHeight; G.k.updateProjectionMatrix();
    G.k.position.set(3.4 + Math.sin(G.t * 0.15) * 0.5, 2.3, 2.9); G.k.lookAt(0, 0.9, 0);
    G.pol.group.children[0] && (G.pol.group.rotation.y = Math.sin(G.t * 0.7) * 0.05); this.renderer.render(G.sc, G.k);
  };
  P.gzGespraech = function () {
    kiRolleNeu(); const name = this.spielerName(this.sp); let fertig = false;
    const pol = el('div', { class: 'info-zeile tuer-pol', id: 'gz-pol' }), du = el('div', { class: 'info-zeile tuer-du', id: 'gz-du' }), reihe = el('div', { class: 'knopf-reihe', id: 'gz-knoepfe' });
    const inhalt = el('div', { class: 'tuer-gespraech gz-gespraech' }, el('div', { class: 'info-zeile', style: 'font-size:15px;opacity:.75' }, '🪑🪑 ' + tx('gz_info')), pol, du, reihe);
    this.gzVerlauf = [];
    const sagt = async (text) => { pol.textContent = '👮 ' + text; this.gzVerlauf.push({ wer: 'polizei', text }); await sprichRolle(text, POLIZEI_STIMME, getLang()); };
    const antwort = (schnell) => new Promise(res => {
      const ok = (x) => { x = (x || '').trim(); if (!x) return; du.textContent = '🗣️ ' + x; this.gzVerlauf.push({ wer: 'kind', text: x }); reihe.replaceChildren(); res(x); };
      const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'gz-feld', dir: 'auto' }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ok(feld.value); });
      const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const x = await hoere(z => { du.textContent = '🗣️ ' + z; }); mic.classList.remove('hoert'); ok(x); }, 'gruen gross-mic'); mic.id = 'gz-mic';
      reihe.replaceChildren(...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => ok(feld.value), 'blau'), ...schnell.map(([id, k]) => { const b = knopf(tx(k), () => ok(tx(k)), ''); b.id = id; return b; }));
      // Freihändig: das Mikrofon hört gleich zu, ohne Knopf
      if (kannHoeren() && CFG.ba8?.gzFreihaendig !== false) setTimeout(() => { if (reihe.contains(mic) && !mic.classList.contains('hoert')) mic.click(); }, 300);
    });
    const frei = async (fest, kind) => { if (kiBereit()) { try { const a = await kiRolle(`einen sehr freundlichen Polizisten im hellen Gesprächszimmer. Ein Kind hat mit einer Spielzeug-Bauklotz-Rakete die leere Polizeiwache im Spiel umgeworfen. Kein Schimpfen, keine Strafe. Kurz antworten, dann genau diese Frage stellen: «${fest}»`, kind, name); if (a) return a; } catch {} } return fest; };
    const ablauf = async () => {
      await sagt(tx('gz_frage', { name }));
      let a = await antwort([['gz-raeuber', 'gz_k_raeuber'], ['gz-hacker', 'gz_k_hacker'], ['gz-spiel', 'gz_k_spiel']]);
      if (a.split(/\s+/).length < 2 && !/raub|räuber|robber|لص|hacker|هاكر|spiel|play|ألعب/i.test(a)) { await sagt(tx('gz_mehr')); a = await antwort([['gz-raeuber', 'gz_k_raeuber'], ['gz-hacker', 'gz_k_hacker'], ['gz-spiel', 'gz_k_spiel']]); }
      const rueck = /raub|räuber|robber|dieb|thief|لص|حرامي/i.test(a) ? 'gz_rueck_raeuber' : /hack|هاكر/i.test(a) ? 'gz_rueck_hacker' : /spiel|play|spaß|spass|fun|ألعب|لعب/i.test(a) ? 'gz_rueck_spiel' : 'gz_rueck_allg';
      await sagt(await frei(tx(rueck), a));
      await antwort([['gz-weg', 'gz_k_weg'], ['gz-leer', 'gz_k_leer']]);
      await sagt(tx('gz_rueck_anrufen'));
      await antwort([['gz-ja', 'gz_k_ja']]);
      await sagt(tx('gz_danke')); this.gzErgebnis = 'frei';
      reihe.replaceChildren(Object.assign(knopf(tx('gz_gehen'), () => this.gzEnde(), 'gruen bank-gross'), { id: 'gz-gehen' }));
    };
    panel('🪑 ' + tx('gz_titel'), inhalt, () => { if (!fertig) { fertig = true; this.gzEnde(); } });
    ablauf().catch(e => { console.error('Gesprächszimmer', e); this.gzErgebnis = 'frei'; });
  };
  P.gzEnde = function () {
    if (!this.gz) return; this.gz = null; document.body.classList.remove('ba8-vollbild'); this.raketeGespraechBis = 0; this.stand.gefaengnis = null; this.stand.gesucht = null; this.schutzBis = Date.now() + 60000;
    if (panelOffen()) schliessePanel(); this.speichern(); this.hudAktualisieren(); SFX.tuer?.();
  };

  // ================= 4) Echte Möbel + Sitzen =================
  P.ba8Moebel = function (innen, o) { if (!innen || !(o.eigen || o.freund)) return; realeMoebel(innen, { computer: !!this.w7Edel?.(o), edel: this.w7Edel?.(o), farbe: this.sp.farbe, schild: innen.schild('💻 ' + tx('hacker_zimmer'), '', '#0b1f3a', 2.2, 0.5) }); };
  P.sitzAktion = function (pkt) {
    if (this.sitz) return null;
    if (pkt.sitz === 'hacker') return { text: '💻 ' + tx('am_pc_hacken'), f: () => this.hinsetzen(pkt) };
    return { text: (pkt.sitz === 'liegen' ? '🛏️ ' + tx('hinlegen') : '🪑 ' + tx('sitzen')), f: () => this.hinsetzen(pkt) };
  };
  P.hinsetzen = function (pkt) {
    if (this.sitz || this.wo !== 'innen') return; this.sitz = { ...pkt, vorher: { x: this.p.x, z: this.p.z } }; this.sitzZahl = (this.sitzZahl || 0) + 1; SFX.klick?.();
    let b = $('k-aufstehen'); if (!b) { b = el('button', { class: 'aktion-knopf gruen aufstehen-knopf', id: 'k-aufstehen' }); b.onclick = () => this.aufstehen(); $('hud').append(b); }
    b.textContent = '🧍 ' + tx('aufstehen'); b.hidden = false;
    if (pkt.sitz === 'hacker') { if (this.w7HatBeruf?.('hacker')) setTimeout(() => { if (this.sitz) { this.hackerArbeitZahl = (this.hackerArbeitZahl || 0) + 1; this.hackenGross(); } }, 500); else { sprechblase('💻 ' + tx('nur_hacker'), 6000); sprich(null, tx('nur_hacker')); } }
  };
  P.aufstehen = function () {
    const s = this.sitz; if (!s) return; this.sitz = null; const f = this.fig; f.sitzen(false); f.group.rotation.set(0, s.rot, 0);
    this.p.x = s.vorher.x; this.p.z = s.vorher.z; this.p.y = 0; f.group.position.set(this.p.x, 0, this.p.z); this.aufstehZahl = (this.aufstehZahl || 0) + 1; const b = $('k-aufstehen'); if (b) b.hidden = true; SFX.klick?.();
  };
  const altZuFuss = P.zuFuss;
  P.zuFuss = function (dt) {
    if (!this.sitz) return altZuFuss.call(this, dt);
    const e = this.eingabe; e.x = e.y = 0; altZuFuss.call(this, dt); const s = this.sitz, f = this.fig;
    this.p.x = s.vorher.x; this.p.z = s.vorher.z; this.p.rot = s.rot; // Kollision bleibt an der Stelle, wo man sich hingesetzt hat
    if (s.sitz === 'liegen') { f.sitzen(false); f.group.rotation.set(-Math.PI / 2, s.rot, 0, 'YXZ'); f.group.position.set(s.px, (s.h ?? 0.62) + 0.14, s.pz); }
    else { f.sitzen(true); f.group.rotation.set(0, s.rot, 0); f.group.position.set(s.px, (s.h ?? 0.46) + SITZ_Y, s.pz); }
  };
  const altRaus = P.raus; P.raus = function () { if (this.sitz) this.aufstehen(); return altRaus.apply(this, arguments); };
}
// Wie tief die Figur sitzt (Hüfte auf Sitzhöhe 0.46 m)
const SITZ_Y = -0.9;

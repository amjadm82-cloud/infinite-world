// Infinite World – Hauptprogramm.
import * as THREE from '../vendor/three.module.min.js';
import { T, t, tn, geld, setLang, getLang, defaultLang } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf, setzeKnopf } from './ui.js';
import { Strassen } from './strassen.js';
import { Ampeln, Polizei } from './polizei.js';
import { kiEinrichten, kiSchluessel, kiGeraeteSchluessel, kiBereit, kiVermittler, kannHoeren, kiFrage, kiSprich, hoere, kiErlauben, kiStufe, kiAnbieterSetzen, kiGeminiTest } from './ki.js';
import { LiveGespraech, liveMoeglich } from './live.js';
import { istGesperrt } from './kifilter.js';
import { ladeStand, speichereStand, loescheStand, ladeEinstellungen, speichereEinstellungen, letzterSpieler } from './save.js';
import { Stadt, FREI } from './city.js';
import { figur, auto as autoModell, tier, mat, autoMasse, HUNDE_RASSEN } from './models.js';
import { Eingabe } from './input.js';
import { Innenraum } from './interiors.js';
import { Navi, Karte } from './gps.js';
import { bankPanel, reifen } from './bank.js';
import { wunschPanel } from './wish.js';
import { Netz } from './net.js';
import { SFX, sprich, entsperren, tonAn, motorTon, setzeRayan, sirene } from './sound.js';
import { schildTextur, himmelSterne } from './textures.js';
import { regelnEinbauen } from './regeln.js';
import { rayanEinbauen } from './rayan6.js';
import { tuerEinbauen } from './tuer.js';
import { wuensche7Einbauen } from './wuensche7.js';
import { bauauftrag8Einbauen } from './bauauftrag8.js';
import { ba8bEinbauen } from './ba8b.js';
import './raum8.js';
import { wache8Einbauen } from './wache8.js'; // Bauauftrag 8: realistische Polizeiwache
import { telefon8Einbauen } from './telefon8.js';
import { malen8Einbauen } from './malen8.js';
import { haus8Einbauen } from './haus8.js';
import { atelier8Einbauen } from './atelier8.js';
import { spiele8Einbauen } from './spiele8.js';
import { wunsch8Einbauen } from './wunsch8.js';
import { ba9Einbauen } from './ba9.js'; import { ba9bEinbauen } from './ba9b.js'; // Bauauftrag 9
import { lernwelt8Einbauen } from './lernwelt8.js'; // Papa 24.12.: Lernen im Zentrum
import { ba10Einbauen } from './ba10.js';
import { ba10bEinbauen } from './ba10b.js';
import { ba12Einbauen } from './ba12.js'; import { ba12bEinbauen } from './ba12b.js'; import { ba12cEinbauen } from './ba12c.js'; import { ba12kEinbauen } from './ba12k.js'; import { ba12dEinbauen } from './ba12d.js'; import { ba12eEinbauen } from './ba12e.js'; import { ba12gEinbauen } from './ba12g.js'; import { ba12hEinbauen } from './ba12h.js'; import { ba12iEinbauen } from './ba12i.js'; import { ba12jEinbauen } from './ba12j.js'; // 12.1 Kamera, 12.2 Kräfte
import { t10 } from './texte10.js';
import { versionWeb, neuer, WEB, VERSION, buildLaeuft, buildServer, versionText, hartNeuLaden } from './version.js';
import { kamera8Einbauen } from './kamera8.js'; // Fehler 24.12.: Kamera im Haus // Bauauftrag 8: Wunsch-Helfer // Bauauftrag 8: Spiele-Macher-Computer // Bauauftrag 8: Kleider-Atelier // Bauauftrag 8: Kaufhaus, Riesenhaus, Streiche mit Blöcken // Bauauftrag 8: Mal-Wettbewerb + Galerie // Bauauftrag 8: Telefon mit Kontakten, freihändig // Bauauftrag 8: im All schweben, Mond mit Boden
import { BauWelt } from './bauwelt.js';
import { pizzaEinbauen } from './pizza.js';
import './texte2.js';
import { Bloecke } from './bloecke.js';
import { Lernen } from './lernen.js';
import { Geschichte } from './geschichte.js';
import { Streit } from './streit.js';
import { Handy } from './handy.js';
import './texte3.js';
import './texte5.js';
import { setzeLernAudio } from './sound.js';
import { Rakete } from './rakete.js';
import { Leben } from './leben.js';
import { StadtBallone } from './luftwort.js';
import './texte6.js';
import './texte7.js';

const ladeJSON = async (u, opt = false) => { try { const r = await fetch(u); if (!r.ok) throw new Error(u); return await r.json(); } catch (e) { if (opt) return null; throw e; } };
const fortschritt = (p, text) => { $('ladebalken-fuell').style.width = Math.round(p * 100) + '%'; if (text) $('laden-text').textContent = text; };
const lerp = (a, b, k) => a + (b - a) * k;
const winkelDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

// ---------- Start ----------
// Store-App (app/www/store.js setzt window.IW_STORE): kindersichere Voreinstellungen
const STORE = !!window.IW_STORE;
const E = ladeEinstellungen({ ...(STORE ? { rayanRufen: false } : {}), sprache: defaultLang(), ton: true, zusammen: !STORE, grafik: (navigator.hardwareConcurrency || 4) >= 6 ? 'schoen' : 'schnell' });
if (!E.arabisch && !STORE) { E.sprache = 'ar'; E.arabisch = true; speichereEinstellungen(E); } // Wunsch der Familie: Spiel und Rayan auf Arabisch (umstellbar in den Einstellungen)
setLang(E.sprache); tonAn(E.ton);
{ const vt = document.getElementById('version-text'); if (vt) vt.textContent = versionText(null); } // Bauauftrag 10: Versionsnummer sofort sichtbar
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !STORE) {
  // Updates: beim Start und bei jedem Zurückkehren ins Spiel nachsehen; neue Version → einmal neu laden
  const hatteAlten = !!navigator.serviceWorker.controller; let neuGeladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatteAlten && !neuGeladen) { neuGeladen = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { reg.update().catch(() => {}); updatePruefen(); } });
  }).catch(() => {});
  // Bauauftrag 10: läuft eine alte Version (iPad/Safari hält alte Dateien fest)? → Hinweis zeigen, auf die neue warten, notfalls hart neu laden
  const updatePruefen = async () => {
    const [lauf, server] = await Promise.all([buildLaeuft(), buildServer()]); window.__iwBuild = { lauf, server };
    const vt = document.getElementById('version-text'); if (vt) vt.textContent = versionText(lauf || server);
    if (!lauf || !server || lauf === server || !hatteAlten || document.getElementById('update-hinweis')) return;
    const h = el('div', { class: 'update-hinweis', id: 'update-hinweis' }, '🔄 ' + ({ de: 'Neue Version wird geladen …', en: 'Loading the new version …', ar: 'يتم تحميل النسخة الجديدة …' }[E.sprache] || 'Update …'));
    document.body.append(h); setTimeout(() => { if (!neuGeladen) { neuGeladen = true; hartNeuLaden(); } }, 25000);
  };
  setTimeout(updatePruefen, 3000);
} else setTimeout(async () => { const vt = document.getElementById('version-text'); if (vt) vt.textContent = versionText(null); }, 0);
// Bauauftrag 11: Versionsnummer IMMER klein im Spiel sichtbar (unten links) – so sieht Papa sofort, welche Version läuft
{ const vh = document.createElement('div'); vh.id = 'version-hud'; vh.className = 'version-hud'; vh.textContent = 'v' + VERSION; document.body.append(vh);
  setTimeout(() => { const b = window.__iwBuild?.lauf || window.__iwBuild?.server; if (b) vh.textContent = 'v' + VERSION + ' · ' + b.slice(0, 6); }, 6000); }
// Installierte App (iPad-App aus Xcode/TestFlight): die Dateien stecken IN der App und werden nie automatisch neu. Ist im Internet eine neuere Version, Hinweis + Link.
if (STORE || location.protocol === 'capacitor:' || window.Capacitor?.isNativePlatform?.()) setTimeout(async () => {
  const web = await versionWeb(); window.__iwWebVersion = web; if (!web || !neuer(web, VERSION)) return;
  const L = { de: [`Diese App hat noch Version ${VERSION}. Neu ist Version ${web}.`, 'Neueste Version im Browser öffnen'], en: [`This app still has version ${VERSION}. Version ${web} is new.`, 'Open the newest version in the browser'], ar: [`هذا التطبيق ما زال بالنسخة ${VERSION}. النسخة الجديدة ${web}.`, 'افتح أحدث نسخة في المتصفح'] }[E.sprache] || [];
  const h = el('div', { class: 'update-hinweis', id: 'app-alt-hinweis' }, '📲 ' + L[0] + ' ', el('a', { href: WEB + '?p=' + (new URLSearchParams(location.search).get('p') || ''), target: '_blank', style: 'color:#fff;text-decoration:underline' }, L[1]));
  document.body.append(h); setTimeout(() => h.remove(), 20000);
}, 4000);

const CFG = {};
async function laden() {
  fortschritt(0.05, t('laden'));
  [CFG.spieler, CFG.bank, CFG.laeden, CFG.rayan, CFG.wuensche, CFG.polizei] = await Promise.all(['spieler', 'bank', 'laeden', 'rayan', 'wuensche', 'polizei'].map(n => ladeJSON(`config/${n}.json`)));
  [CFG.regeln, CFG.jobs, CFG.lernBelohnung, CFG.bewegung, CFG.streit, CFG.ki] = await Promise.all(['regeln', 'jobs', 'lernen-belohnung', 'bewegung', 'streit', 'ki'].map(n => ladeJSON(`config/${n}.json`, true)));
  CFG.bewegung = Object.assign({ laufen: 10, laufenInnen: 5, sprungHoehe: 5, autoBeschleunigung: 14, tagMinuten: 2, nachtMinuten: 2, nachtHelligkeit: 0.45 }, CFG.bewegung || {});
  setzeLernAudio(await ladeJSON('audio/lernen/index.json', true));
  CFG.audio = await ladeJSON('audio/index.json', true);
  kiEinrichten(CFG.rayan.ki, []);
  kiErlauben(E.kiErlaubt ?? CFG.ki?.elternStandard ?? false); kiStufe(CFG.ki?.stufe); kiAnbieterSetzen(CFG.ki?.anbieter);
  setzeRayan(CFG.audio, CFG.rayan.saetze);
  fortschritt(0.2);
  const wahl = await ladeJSON('config/stadt.json', true) || {};
  CFG.stadt = (wahl.stadt && await ladeJSON(`data/staedte/${wahl.stadt}.json`, true)) || await ladeJSON(`data/staedte/${wahl.ersatz || 'basel-innenstadt'}.json`);
  fortschritt(0.5);
}
function storeVorbereiten() {
  // Store-App: nur die Kinder-Profile (keine Familien-Profile mit Admin und Billion), eigener Familien-Raum pro Gerät
  if (!STORE) return;
  CFG.spieler.spieler = CFG.spieler.spieler.filter(s => !['ryan', 'adam'].includes(s.id));
  let code = ''; try { code = localStorage.getItem('iw-familie') || ''; if (!code) { code = Math.random().toString(36).slice(2, 10); localStorage.setItem('iw-familie', code); } } catch {}
  CFG.spieler.raum = 'iw-app-' + (code || Math.random().toString(36).slice(2, 10));
}
function waehleSpieler() {
  const p = (new URLSearchParams(location.search).get('p') || '').toLowerCase();
  const ids = CFG.spieler.spieler.map(s => s.id);
  if (ids.includes(p)) { letzterSpieler(p); return p; }
  const l = letzterSpieler(); if (ids.includes(l)) return l;
  return null;
}

let G = null; // Spielzustand
(async () => {
  try { await laden(); } catch (e) { $('laden-text').textContent = '⚠️ ' + e.message; return; }
  storeVorbereiten(); let id = waehleSpieler();
  if (!id) {
    $('laden-text').textContent = t('wer_bist_du'); const w = $('spieler-wahl'); w.hidden = false;
    id = await new Promise(res => { for (const s of CFG.spieler.spieler) w.append(el('button', { class: 'spieler-karte', style: `background:${s.farbe}`, onclick: () => res(s.id) }, s.name)); });
    letzterSpieler(id); w.hidden = true;
  }
  const sp = CFG.spieler.spieler.find(s => s.id === id);
  $('laden-gruss').textContent = t('hallo', { name: sp.name });
  await new Promise(r => setTimeout(r, 30));
  G = new Spiel(sp);
  await G.bauen();
  fortschritt(1, '');
  await G.ba10ElternStart?.(); // Bauauftrag 10: Eltern geben Name + Alter ein (einmal pro Gerät)
  const fw = $('figur-start'); const fwBauen = () => fw.replaceChildren(el('div', { class: 'figur-frage' }, t('figur_wahl')), G.figurKnoepfe(fwBauen)); fwBauen(); fw.hidden = false;
  const b = $('start-knopf'); b.textContent = '▶ ' + t('start'); b.hidden = false;
  b.onclick = () => { entsperren(); fw.replaceChildren(); $('laden-bildschirm').hidden = true; $('hud').hidden = false; G.los(); };
  window.__iw = G; G.CFG = CFG; // für Tests
})();

class Spiel {
  constructor(sp) {
    let neu = true; try { neu = !localStorage.getItem('iw-spielstand-' + sp.id); } catch {}
    this.sp = sp; this.stand = ladeStand(sp.id, CFG.bank); this.zeit = 0;
    // Startgeld (config/spieler.json): Ryan und Adam 1 Billion, alle anderen 0 – sie verdienen ihr Geld mit Lernen
    const sg = sp.startgeld ?? CFG.spieler.startgeldAndere ?? 0;
    if (neu) this.stand.geld = sg; else if (!this.stand.startgeldV2) this.stand.geld = Math.max(this.stand.geld, sg);
    this.stand.startgeldV2 = true;
    this.korb = [];
    for (const ga of [sp.geschenkAuto, ...(sp.geschenkAutos || [])]) if (ga && !this.stand.autos.some(a => a.id === ga.id)) { this.stand.autos.push({ ...ga }); this.stand.aktivAuto = this.stand.autos.length - 1; this.stand.autoPos = null; this.stand.imAuto = false; this.geschenkParken = true; } // Bauauftrag 5/6: Geschenk-Autos (Adams Blaukomet, «Cool Ryan» gold für Ryan, blau für Adam)
    if (sp.startgeldExtra && !this.stand.extraGeldV6) { this.stand.geld += sp.startgeldExtra; this.stand.extraGeldV6 = true; } // Bauauftrag 6: Ryan bekommt 100 extra, die Billion bleibt // Bauauftrag 5: Adams blauer Supersportwagen
    if (!this.stand.autos.length) { this.stand.autos.push({ id: 'start_kometa', art: 'kleinwagen', farbe: sp.farbe, name: { de: 'Kometa Mini (Geschenk)', en: 'Kometa Mini (gift)', ar: 'كوميتا ميني (هدية)' } }); this.stand.aktivAuto = 0; } // Startauto: jeder kann sofort fahren
    if (this.stand.stadt !== CFG.stadt.id) { this.stand.pos = null; this.stand.autoPos = null; this.stand.imAuto = false; this.stand.stadt = CFG.stadt.id; } // andere Karte: auf dem Platz neu starten
    this.schoen = E.grafik === 'schoen';
  }
  async bauen() {
    const canvas = $('welt');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, this.schoen ? 2 : 1.25)); r.setSize(innerWidth, innerHeight);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = this.schoen; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.kamera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 2500);
    addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); this.kamera.aspect = innerWidth / innerHeight; this.kamera.updateProjectionMatrix(); if (!$('karte').hidden) this.karte.zeichne(); });
    const s = this.welt = new THREE.Scene();
    s.fog = new THREE.Fog('#bfe3ff', 140, this.schoen ? 580 : 380); // grosse Stadt: was dahinter liegt, wird nicht gezeichnet (Stadt.sicht)
    this.himmelBauen();
    this.hemi = new THREE.HemisphereLight('#dcefff', '#6b6152', 1.0); s.add(this.hemi);
    // Realismus (Ryans Wunsch): Himmel spiegelt sich in Autolack, Glas, Wasser. Einmal beim Laden berechnet, kostet im Spiel nichts.
    try {
      const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene();
      es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(vec3(0.85,0.92,1.0), vec3(0.32,0.55,0.9), pow(h, 0.5)) : mix(vec3(0.75,0.72,0.66), vec3(0.32,0.3,0.27), min(1.0, -h * 3.0)); gl_FragColor = vec4(c, 1.0); }' })));
      const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 5) })); sun.position.set(25, 30, 15); es.add(sun);
      s.environment = pm.fromScene(es, 0.03).texture; s.environmentIntensity = 0.55; pm.dispose(); this.hemi.intensity = 0.7;
    } catch { /* ältere Geräte: ohne Spiegelung */ }
    this.sonne = new THREE.DirectionalLight('#fff4e0', 2.4); s.add(this.sonne, this.sonne.target);
    if (this.schoen) { this.sonne.castShadow = true; this.sonne.shadow.mapSize.set(2048, 2048); Object.assign(this.sonne.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); this.sonne.shadow.bias = -0.0005; this.sonne.shadow.normalBias = 0.05; }
    fortschritt(0.6, t('laden'));
    await new Promise(r => setTimeout(r, 20));
    this.stadt = new Stadt(CFG.stadt, s); this.stadt.bauen(this.schoen);
    fortschritt(0.8);
    this.orteBauen();
    this.navi = new Navi(CFG.stadt, s); this.karte = new Karte(CFG.stadt);
    this.strassen = new Strassen(CFG.stadt); this.ampeln = new Ampeln(CFG.stadt, this.navi.adj, this.strassen, this.stadt, s); this.polizei = new Polizei(s); this.regel = { t: 0, schnell: 0, maxKmh: 0 };
    this.geschichte = new Geschichte(this, CFG); this.streitFilm = new Streit(this, CFG); this.handy = new Handy(this, CFG); this.lernen = new Lernen(this, CFG); this.bloecke = new Bloecke(this, CFG); this.buehneOrt = this.lernen.buehneBauen(); this.ballone = new StadtBallone(this, CFG); this.leben = new Leben(this);
    this.eingabe = new Eingabe(canvas);
    // Spielerfigur
    this.fig = figur({ shirt: this.sp.jacke || this.sp.farbe, haare: this.sp.haare, haut: this.sp.haut, maedchen: this.istMaedchen() }); s.add(this.fig.group); this.kleiderAnwenden();
    this.meinSchild = this.namensSchild(this.fig.group, this.spielerName(this.sp), this.sp.farbe); this.meinSchild.scale.set(0.95, 0.38, 1); this.meinSchild.position.y = 2.25; // Name über dem Kopf (auch bei mir)
    const st = this.stand; const start = st.pos || { x: CFG.stadt.start.x, z: CFG.stadt.start.z, rot: Math.PI };
    this.p = { x: start.x, z: start.z, y: 0, vy: 0, rot: start.rot || 0, tempo: 0 };
    if (!this.stadt.frei(this.p.x, this.p.z)) { const f = this.freierPlatz(this.p.x, this.p.z); this.p.x = f.x; this.p.z = f.z; }
    this.kam = { yaw: this.p.rot, pitch: 0.22, dist: 6 };
    this.wo = 'welt'; this.innen = null;
    this.auto = null; this.imAuto = false; this.autopilot = false;
    this.hausBauen(); this.bau = new BauWelt(this, CFG); this.rakete = new Rakete(this, CFG); this.rakete.setzen(); // Bauauftrag 6: echte Rakete neben dem Haus
    if (st.aktivAuto >= 0 && st.autos[st.aktivAuto]) this.autoSetzen(st.autoPos || this.geschenkPlatz());
    this.muenzenBauen(); this.verkehrBauen();
    this.begleiterSetzen();
    this.freunde = new Map();
    this.innenraum = new Innenraum();
    this.knoepfe();
    this.hudAktualisieren();
    // Mehrspieler
    this.netz = new Netz(CFG.spieler.raum, this.sp.id, CFG.spieler.spieler.map(s => s.id), (von, d) => this.netzDaten(von, d), () => this.netzStatus());
    if (E.zusammen) setTimeout(() => this.netz.start(), 1500);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.speichern(); });
    addEventListener('pagehide', () => this.speichern());
    setInterval(() => this.speichern(), 5000);
    // eine Runde zeichnen, damit die Shader fertig sind
    this.kameraUpdate(1); r.compile(s, this.kamera);
  }
  los() {
    this.lernen?.hud(); this.geschichte?.start(); setTimeout(() => this.bloecke?.start(), 2500); this.ballone?.spaeter(CFG.lernBelohnung?.luftErstNach ?? 15000);
    // Bauauftrag 6: «Rayan» rufen – Mikrofon erst nach der ersten Berührung (Browser verlangen das)
    this.w7Start?.(); this.rayanWachStart(); { const an = () => { removeEventListener('pointerdown', an, true); if (!this.rayanWach) this.rayanWachJetzt?.(); }; addEventListener('pointerdown', an, true); }
    this.uhr = new THREE.Clock(); this.renderer.setAnimationLoop(() => this.frame());
    const g = this.stand.gefaengnis; if (g) { if (g.geflohen) this.fluchtGeschafft(); else this.insGefaengnis(g.grund, Math.max(1000, g.bis - Date.now())); }
    if (this.stand.job?.art === 'pizza') { this.pizzaMarker(); setTimeout(() => this.wo === 'welt' && this.navigiere(this.pizzaOrt()), 1200); }
    setTimeout(() => { if (this.ba12Begruessung?.()) return; sprich('hallo'); sprechblase(CFG.rayan.saetze.hallo[getLang()]); }, 600); // Bauauftrag 12: beim ersten Start «Ich bin immer da»
  }
  // ---------- Himmel, Tag und Nacht ----------
  himmelBauen() {
    this.himmelMat = new THREE.ShaderMaterial({
      uniforms: { oben: { value: new THREE.Color('#3b82d6') }, horizont: { value: new THREE.Color('#bfe3ff') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 oben; uniform vec3 horizont; varying vec3 vP; void main(){ float h = max(vP.y, 0.0); gl_FragColor = vec4(mix(horizont, oben, pow(h, 0.55)), 1.0); }',
      side: THREE.BackSide, depthWrite: false, fog: false
    });
    this.himmel = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), this.himmelMat); this.himmel.renderOrder = -10; this.welt.add(this.himmel);
    this.sonnenScheibe = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false })); this.welt.add(this.sonnenScheibe);
    this.mond = new THREE.Mesh(new THREE.SphereGeometry(28, 16, 12), new THREE.MeshBasicMaterial({ color: '#e8eef8', fog: false })); this.welt.add(this.mond);
    const sp = []; for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, h = 0.1 + Math.random() * 0.9; const r = 1700; sp.push(Math.cos(a) * Math.sqrt(1 - h * h) * r, h * r, Math.sin(a) * Math.sqrt(1 - h * h) * r); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.sterne = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); this.welt.add(this.sterne);
  }
  tagNacht() {
    const h = this.stand.tageszeit; // 0..24
    const sonnenWinkel = (h - 6) / 12 * Math.PI; // 6 Uhr Aufgang, 18 Uhr Untergang
    const hoehe = Math.sin(sonnenWinkel);
    const tag = THREE.MathUtils.smoothstep(hoehe, -0.12, 0.25), abend = Math.max(0, 1 - Math.abs(hoehe) * 4) * (hoehe > -0.2 ? 1 : 0);
    const nacht = (1 - tag) * (1 - (CFG.bewegung?.nachtHelligkeit ?? 0) * 0.6); this.nacht = nacht; // Nacht nie ganz dunkel (Bauauftrag 3)
    const C = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
    const oben = C('#14254f', '#3b82d6', tag), hor = C('#2c3f66', '#bfe3ff', tag).lerp(new THREE.Color('#ff9f5a'), abend * 0.6);
    this.himmelMat.uniforms.oben.value.copy(oben); this.himmelMat.uniforms.horizont.value.copy(hor); this.welt.fog.color.copy(hor);
    const dir = new THREE.Vector3(Math.cos(sonnenWinkel) * 0.8, Math.max(0.08, hoehe), 0.45).normalize();
    const mondDir = new THREE.Vector3(-dir.x, Math.max(0.25, -hoehe), -0.3).normalize();
    const hell = CFG.bewegung?.nachtHelligkeit ?? 0; this.sonne.intensity = 0.5 + hell * 0.9 + 2.0 * tag; this.sonne.color.copy(C('#9fb6ff', '#fff4e0', tag).lerp(new THREE.Color('#ffb070'), abend * 0.5));
    this.hemi.intensity = (this.welt.environment ? 0.6 : 0.9) + hell * 0.6 + 0.3 * tag; if (this.welt.environment) this.welt.environmentIntensity = 0.08 + 0.5 * tag; this.hemi.color.copy(C('#5b6fa8', '#dcefff', tag));
    const ziel = this.wo === 'welt' ? new THREE.Vector3(this.p.x, 0, this.p.z) : new THREE.Vector3();
    this.sonne.position.copy(ziel).addScaledVector(tag > 0.05 ? dir : mondDir, 150); this.sonne.target.position.copy(ziel);
    const k = this.kamera.position;
    this.himmel.position.copy(k); this.sterne.position.copy(k);
    this.sonnenScheibe.position.copy(k).addScaledVector(dir, 1500); this.sonnenScheibe.visible = hoehe > -0.1;
    this.mond.position.copy(k).addScaledVector(mondDir, 1500); this.mond.visible = nacht > 0.3;
    this.sterne.material.opacity = Math.max(0, nacht - 0.3);
    this.renderer.toneMappingExposure = 1.05 - nacht * 0.1;
    this.stadt.tagNacht(nacht);
  }
  // ---------- Orte (Läden, Bank, Häuser) ----------
  orteBauen() {
    const alle = [...CFG.laeden.laeden, ...CFG.laeden.haeuser, ...(CFG.laeden.sonderorte || [])]; this.polizeiAutos = [];
    this.orte = [];
    for (const pl of CFG.stadt.places) {
      const def = alle.find(d => d.id === pl.id); if (!def) continue;
      const d = pl.door; const o = { id: pl.id, def, x: d.x + d.nx * 1.6, z: d.z + d.nz * 1.6, tx: d.x, tz: d.z, nx: d.nx, nz: d.nz, haus: pl.id.startsWith('haus_') };
      this.orte.push(o);
      // Tür, Schild und leuchtender Ring
      const rot = Math.atan2(d.nx, d.nz);
      const tuer = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3, 0.3), mat(def.farbe, { e: def.farbe, ei: 0.25 })); tuer.position.set(d.x + d.nx * 0.1, 1.5, d.z + d.nz * 0.1); tuer.rotation.y = rot; this.welt.add(tuer);
      const b = this.stadt.gebaeudeById.get(pl.building); const hoch = Math.min(b ? b.h - 1 : 6, 7);
      const schild = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: schildTextur(tn(def.name), def.icon, def.farbe), transparent: true, side: THREE.DoubleSide }));
      schild.position.set(d.x + d.nx * 0.5, Math.max(4.2, hoch), d.z + d.nz * 0.5); schild.rotation.y = rot; this.welt.add(schild); o.schild = schild;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 32), new THREE.MeshBasicMaterial({ color: def.farbe, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(o.x, 0.12, o.z); this.welt.add(ring); o.ring = ring;
      o.teile = [tuer, schild, ring]; if (def.versteckt) for (const m of o.teile) m.visible = false; // erst in der Geschichte sichtbar
      if (pl.id === 'polizei') this.polizeiAutosParken(o);
    }
  }
  // Zwei Polizeiautos parken vor der Polizeistation (Regel 1: nicht nehmen!)
  polizeiAutosParken(o) {
    for (const s of [-1, 1]) {
      let x = o.x + o.nx * 5 + o.nz * s * 5, z = o.z + o.nz * 5 - o.nx * s * 5; const rot = Math.atan2(o.nz * s, -o.nx * s);
      if (!this.autoPasst(x, z, rot)) { const f = this.strassenStelle(x, z, true); if (!f) continue; x = f.x; z = f.z; }
      const w = autoModell('limousine', '#f4f6f8'); const b = w.userData.body;
      for (const k of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 4.4), mat('#1f5bd8')); st.position.set(k * 0.94, 0.8, 0); b.add(st); }
      const l = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 0.28), mat('#1f5bd8', { e: '#2f7bff', ei: 0.4 })); l.position.set(0, 1.78, -0.2); b.add(l);
      w.position.set(x, 0, z); w.rotation.y = rot; this.welt.add(w); this.polizeiAutos.push({ x, z, obj: w });
    }
  }
  ortFuerGps() {
    const L = this.orte.filter(o => !o.def.versteckt || this.doppelSichtbar).map(o => ({ id: o.id, name: tn(o.def.name), icon: o.def.icon, farbe: o.def.farbe, x: o.x, z: o.z, sprach: o.haus ? 'weg_haus' : 'weg_' + o.id }));
    const h = this.meinHaus(); if (h) L.unshift({ id: 'zuhause', name: t('zuhause'), icon: '⭐', farbe: this.sp.farbe, x: h.x, z: h.z, sprach: 'weg_zuhause' });
    for (const s of CFG.spieler.spieler) if (s.id !== this.sp.id) { const fh = this.freundHaus(s); if (fh) L.push({ id: 'haus_' + s.id, name: t('haus_von', { name: this.spielerName(s) }), icon: '🏠', farbe: s.farbe, x: fh.x, z: fh.z, sprach: 'weg_haus' }); }
    const pz = this.pizzaOrt?.(); if (pz) L.unshift(pz);
    if (this.buehneOrt) L.push({ ...this.buehneOrt, name: t('buehne') });
    return L;
  }
  freundHaus(s) { const h = this.stadt.homes[s.haus]; if (!h) return null; const r = h.obj.rotation.y; const v = { x: Math.sin(r), z: Math.cos(r) }; return { x: h.tuer.x + v.x * 1.5, z: h.tuer.z + v.z * 1.5, nx: v.x, nz: v.z }; }
  spielerName(s) { return (s.id === this.sp.id ? this.stand?.anzeigeName : this.freunde?.get(s.id)?.daten?.name) || s.name; }
  meinHaus() { const h = this.stadt.homes[this.sp.haus]; if (!h) return null; const r = h.obj.rotation.y; const v = { x: Math.sin(r), z: Math.cos(r) }; return { x: h.tuer.x + v.x * 1.5, z: h.tuer.z + v.z * 1.5, nx: v.x, nz: v.z }; }
  hausBauen() {
    this.stadt.setzeHaus(this.sp.haus, this.stand.hausStufe, t('haus_von', { name: this.sp.name }), this.sp.farbe);
    for (const s of CFG.spieler.spieler) if (s.id !== this.sp.id) this.stadt.setzeHaus(s.haus, this.freundStufe?.[s.id] || 0, t('haus_von', { name: s.name }), s.farbe);
  }
  // ---------- Hilfen ----------
  freierPlatz(x, z) { for (let r = 1; r < 60; r += 1) for (let a = 0; a < 6.28; a += 0.4) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (this.stadt.frei(px, pz) && this.stadt.frei(px + 1.5, pz) && this.stadt.frei(px - 1.5, pz) && this.stadt.frei(px, pz + 1.5) && this.stadt.frei(px, pz - 1.5)) return { x: px, z: pz }; } return { x: CFG.stadt.start.x, z: CFG.stadt.start.z }; }
  namensSchild(obj, name, farbe) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: schildTextur(name, '', farbe, '#fff', 320), transparent: true, depthTest: false }));
    s.scale.set(1.6, 0.64, 1); s.position.y = 2.3; s.renderOrder = 5; obj.add(s); return s;
  }
  istMaedchen() { return (this.stand.figur || this.sp.figur) === 'maedchen'; }
  // Mädchen oder Junge wählen (Startbildschirm und Einstellungen); Freunde sehen es auch
  figurWaehlen(art) { this.stand.figur = art; this.fig.setMaedchen(art === 'maedchen'); this.speichern(); }
  figurKnoepfe(nachher) {
    const mk = (art, txt) => knopf(txt, () => { this.figurWaehlen(art); nachher?.(); }, this.istMaedchen() === (art === 'maedchen') ? 'gruen' : '');
    return el('div', { class: 'knopf-reihe figur-wahl' }, mk('junge', '👦 ' + t('junge')), mk('maedchen', '👧 ' + t('maedchen')));
  }
  kleiderAnwenden() {
    const k = this.stand.kleider; const katalog = CFG.laeden.laeden.flatMap(l => l.artikel);
    const finde = id => katalog.find(a => a.id === id) || null;
    const shirt = k.shirt ? (finde(k.shirt)?.farbe || k.shirt) : (this.sp.jacke || this.sp.farbe), hose = k.hose ? (finde(k.hose)?.farbe || k.hose) : '#22262e';
    const hut = k.hut ? (finde(k.hut)?.art || k.hut) : null; const hutFarbe = k.hutFarbe || finde(k.hut)?.farbe;
    this.fig.setKleider({ shirt, hose, hut, hutFarbe, brille: k.brille });
  }
  // ---------- Verkehrsregeln und Polizei ----------
  verkehrsRegeln(dt) {
    if (this.film) return; // während der Film läuft, fängt die Polizei niemanden
    const pos = this.imAuto ? this.auto : this.p, R = this.regel, P = CFG.polizei;
    this.polizei.merke(pos.x, pos.z); this.ampeln.update(this.zeit);
    R.t -= dt;
    if (R.t <= 0) { R.t = 0.25;
      const s = this.strassen.bei(pos.x, pos.z, false, true), sn = this.strassen.bei(pos.x, pos.z, true, this.imAuto); R.limit = CFG.regeln?.polizeiAbKmh || P.polizeiAbKmh || (s && s.d < 8 ? s.limit : 30);
      const name = sn && sn.d < 12 ? sn.name : ''; if (name !== R.name) { R.name = name; $('strasse-chip').hidden = !name; $('strasse').textContent = name; }
      $('tempo-chip').hidden = !this.imAuto; }
    const geschuetzt = (this.schutzBis && Date.now() < this.schutzBis) || this.stand.gefaengnis;
    if (this.imAuto && !geschuetzt) {
      const kmh = Math.round(Math.abs(this.auto.v) * 3.6); $('tempo').textContent = kmh; $('limit').textContent = R.limit;
      const ohneLimit = CFG.regeln?.tempolimit === false; $('tempo-chip').classList.toggle('ohne-limit', ohneLimit);
      $('tempo-chip').classList.toggle('zu-schnell', !ohneLimit && kmh > R.limit + P.toleranz);
      if (kmh > R.limit + P.toleranz) { R.schnell += dt; R.maxKmh = Math.max(R.maxKmh, kmh); R.maxLimit = R.limit; } else { R.schnell = Math.max(0, R.schnell - dt); if (R.schnell === 0) R.maxKmh = 0; }
      if (CFG.regeln?.tempolimit !== false && R.schnell > P.sekundenZuSchnell && this.polizei.start({ art: 'schnell', kmh: R.maxKmh, limit: R.maxLimit })) this.polizeiKommt();
      if (this.ampeln.rotGefahren(this.auto.x, this.auto.z, this.auto.v, this.zeit) && this.polizei.start({ art: 'rot' })) this.polizeiKommt();
    }
    const r = this.polizei.update(dt, this.zeit, pos, this.imAuto, this.imAuto ? this.auto.v : this.p.tempo || 0);
    sirene(this.polizei.aktiv());
    if (r === 'gefangen') this.polizeiStopp();
  }
  polizeiKommt() { const m = t('polizei_kommt'); sprechblase('🚓 ' + m, 4000); sprich(null, m); this.regel.schnell = 0; }
  polizeiStopp() {
    sirene(false); if (this.imAuto) { this.auto.v = 0; this.autopilot = false; }
    const g = this.polizei.grund, P = CFG.polizei, st = this.stand;
    if (g.art !== 'rot' && CFG.regeln) { this.gefaengnisPanel(g); return; } // Ryans Regeln: zu schnell (über 120), Autos nehmen usw. → Gefängnis statt Busse
    const busse = Math.min(st.geld, g.art === 'rot' ? P.busse.rot : P.busse.schnell); st.geld -= busse; this.speichern(); this.hudAktualisieren();
    const text = g.art === 'rot' ? t('polizei_rot') : t('polizei_schnell', { v: g.kmh, l: g.limit });
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '👮'), el('div', { class: 'info-zeile', style: 'font-size:22px' }, text),
      el('div', { class: 'info-zeile', style: 'font-size:24px;font-weight:900' }, busse > 0 ? t('busse_bezahlt', { x: geld(busse) }) : t('busse_frei')),
      el('div', { class: 'knopf-reihe' }, knopf('👍 ' + t('ok_langsam'), () => schliessePanel(), 'gruen')));
    panel('🚓 ' + t('polizei_titel'), inhalt, () => this.polizei.fertig());
    sprich(null, text + ' ' + (busse > 0 ? t('busse_bezahlt', { x: busse }) : t('busse_frei')));
  }
  // ---------- Beamen und Befreien ----------
  // Nächste Stelle auf dem Strassennetz, an der man stehen kann (bzw. das Auto passt). weg = so viele nächste Kandidaten überspringen.
  strassenStelle(x, z, auto = false, weg = 0) {
    const nodes = CFG.stadt.graph.nodes, kand = [];
    for (let i = 0; i < nodes.length; i++) if (this.navi.adj[i].length) kand.push([(nodes[i][0] - x) ** 2 + (nodes[i][1] - z) ** 2, i]);
    kand.sort((a, b) => a[0] - b[0]);
    const R = 0.6, steht = (x, z) => this.stadt.frei(x, z) && this.stadt.frei(x + R, z) && this.stadt.frei(x - R, z) && this.stadt.frei(x, z + R) && this.stadt.frei(x, z - R);
    for (const [, i] of kand.slice(0, 600)) {
      const [nx, nz] = nodes[i]; const nb = this.navi.adj[i][0]; const rot = nb ? Math.atan2(nodes[nb[0]][0] - nx, nodes[nb[0]][1] - nz) : 0;
      if (auto ? this.autoPasst(nx, nz, rot) : steht(nx, nz)) { if (weg-- > 0) continue; return { x: nx, z: nz, rot }; }
    }
    return null;
  }
  // Sofort an einen Ort springen (mit dem Auto, wenn man drin sitzt)
  beamen(o) {
    if (this.wo !== 'welt') return;
    const ziel = o.tuer ? { x: o.x, z: o.z } : o; const s = this.strassenStelle(ziel.x, ziel.z, this.imAuto); if (!s) return;
    if (this.imAuto) { const a = this.auto; a.x = s.x; a.z = s.z; a.rot = s.rot; a.v = 0; this.p.x = a.x; this.p.z = a.z; this.kam.yaw = a.rot; this.stand.autoPos = { x: a.x, z: a.z, rot: a.rot }; }
    else {
      let { x, z } = s; if (o.name) { const d = Math.hypot(o.x - x, o.z - z); if (d > 1 && this.stadt.frei(o.x, o.z)) ({ x, z } = { x: o.x, z: o.z }); }
      this.p.x = x; this.p.z = z; this.p.y = 0; this.p.vy = 0;
      if (o.name) { this.p.rot = Math.atan2(o.x - x, o.z - z) || this.p.rot; }
      this.kam.yaw = this.p.rot;
      if (this.begleiter) this.begleiter.obj.position.set(this.p.x + 1, 0, this.p.z);
    }
    this.navi.stop(); this.karte.route = null; this.autopilot = false; $('ziel-anzeige').hidden = true;
    this.polizei.vergiss(); if (this.polizei.aktiv()) { this.polizei.aufgeben(); sirene(false); }
    SFX.muenze?.(); toast('✨ ' + t('gebeamt', { ort: o.name ? `${o.icon || ''} ${o.name}` : '📍' })); this.hudAktualisieren();
  }
  // Steckt fest? Auf die nächste freie Stelle der Strasse setzen. Mehrmals hintereinander = jeweils weiter weg.
  befreien(automatisch = false) {
    if (this.wo !== 'welt') { this.raus(); return; }
    const jetzt = performance.now(), pos = this.imAuto ? this.auto : this.p;
    const nah = this.letztesBefreien && jetzt - this.letztesBefreien.t < 8000 && Math.hypot(this.letztesBefreien.x - pos.x, this.letztesBefreien.z - pos.z) < 4;
    this.befreiStufe = nah ? (this.befreiStufe || 0) + 2 : 0;
    const s = this.strassenStelle(pos.x, pos.z, this.imAuto, this.befreiStufe) || (this.imAuto ? null : this.freierPlatz(pos.x, pos.z));
    if (this.imAuto) { if (s) { const a = this.auto; a.x = s.x; a.z = s.z; a.rot = s.rot; a.v = 0; this.kam.yaw = a.rot; } else this.aussteigen(); }
    else if (s) { this.p.x = s.x; this.p.z = s.z; this.p.y = 0; this.p.vy = 0; }
    this.letztesBefreien = { t: jetzt, x: (s || pos).x, z: (s || pos).z }; this.steckZeit = 0;
    toast('🛟 ' + t('befreit'));
  }
  // ---------- Auto ----------
  autoSetzen(pos) {
    const a = this.stand.autos[this.stand.aktivAuto]; if (!a) return;
    if (this.auto) this.welt.remove(this.auto.obj);
    const obj = autoModell(a.art, a.farbe); this.welt.add(obj);
    let x, z, rot;
    if (pos && this.stadt.frei(pos.x, pos.z)) ({ x, z, rot } = pos);
    else { const n = this.navi ? this.strassenPlatz(this.p.x, this.p.z) : null; if (n) ({ x, z, rot } = n); else { const f = this.freierPlatz(this.p.x + 3, this.p.z); x = f.x; z = f.z; rot = this.p.rot; } }
    this.auto = { obj, x, z, rot, v: 0, lenk: 0, M: autoMasse(a.art), art: a.art, farbe: a.farbe };
    obj.position.set(x, 0, z); obj.rotation.y = rot;
  }
  // Adams Geschenk-Auto steht beim ersten Start neben seinem Haus
  geschenkPlatz() { if (!this.geschenkParken) return null; this.geschenkParken = false; const h = this.meinHaus?.(); if (!h) return null; const f = this.freierPlatz(h.x + h.nx * 2.5 + h.nz * 4, h.z + h.nz * 2.5 - h.nx * 4); return { x: f.x, z: f.z, rot: Math.atan2(-h.nz, h.nx) }; }
  // Besuch: Ist das andere Kind online, wird zuerst geklingelt und es lässt einen herein. Sonst geht man wie bisher hinein.
  freundBesuchen(s, fh) {
    const rein = () => this.betreten({ id: 'haus_' + s.id, freund: s, ...fh, def: { name: {}, icon: '🏠' } });
    if (!this.freunde.has(s.id) || this.besuchErlaubt?.[s.id]) return rein();
    SFX.klick?.(); toast('🔔 ' + t('besuch_warte'), 2500); this.netz.senden({ typ: 'klingel', an: s.id, name: this.spielerName(this.sp) });
    clearTimeout(this.klingelT); this.klingelT = setTimeout(() => toast(t('besuch_nein', { name: this.spielerName(s) }), 2500), 25000);
    this.klingelRein = () => { clearTimeout(this.klingelT); (this.besuchErlaubt ||= {})[s.id] = Date.now(); setTimeout(() => { if (this.besuchErlaubt) delete this.besuchErlaubt[s.id]; }, 120000); toast('🏠 ' + t('besuch_ok', { name: this.spielerName(s) }), 2200); rein(); };
  }
  // Gemeinsamer Raum-Schlüssel: beide Kinder im selben Haus/Laden sehen sich drinnen
  raumKey() { const o = this.innenOrt; if (this.wo !== 'innen' || !o) return null; return o.eigen ? 'haus_' + this.sp.id : o.freund ? 'haus_' + o.freund.id : o.id; }
  strassenPlatz(x, z) {
    const nodes = CFG.stadt.graph.nodes; const i = this.navi.naechsterKnoten(x, z); if (i < 0) return null;
    const [nx, nz] = nodes[i]; if (Math.hypot(nx - x, nz - z) > 60) return null;
    const nb = this.navi.adj[i][0]; let rot = this.p.rot; if (nb) { const [bx, bz] = nodes[nb[0]]; rot = Math.atan2(bx - nx, bz - nz); }
    for (const [ox, oz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (this.autoPasst(nx + ox, nz + oz, rot)) return { x: nx + ox, z: nz + oz, rot };
    return null;
  }
  autoPasst(x, z, rot, M = this.auto?.M || autoMasse('kleinwagen')) {
    const fx = Math.sin(rot), fz = Math.cos(rot), rx = -fz, rz = fx; const L = M.L / 2 - 0.1, W = M.W / 2 - 0.1;
    for (const [a, b] of [[L, W], [L, -W], [-L, W], [-L, -W], [L, 0], [0, W], [0, -W]]) if (!this.stadt.frei(x + fx * a + rx * b, z + fz * a + rz * b)) return false;
    return true;
  }
  einsteigen() {
    if (!this.auto) return; this.imAuto = true; this.fig.group.visible = false; SFX.tuer();
    this.kam.yaw = this.auto.rot; if (this.begleiter) this.begleiter.obj.visible = false;
  }
  aussteigen() {
    const a = this.auto; this.imAuto = false; this.autopilot = false; a.v = 0; SFX.tuer();
    const fx = Math.sin(a.rot), fz = Math.cos(a.rot), rx = -fz, rz = fx; let ok = false;
    for (const [s, f] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const d = s ? a.M.W / 2 + 0.9 : a.M.L / 2 + 0.9; const x = a.x + (s * rx + f * fx) * d, z = a.z + (s * rz + f * fz) * d; if (this.stadt.frei(x, z)) { this.p.x = x; this.p.z = z; ok = true; break; } }
    if (!ok) { const p = this.freierPlatz(a.x, a.z); this.p.x = p.x; this.p.z = p.z; }
    this.p.rot = a.rot; this.fig.group.visible = true; this.fig.sitzen(false); if (this.begleiter) { this.begleiter.obj.visible = true; this.begleiter.obj.position.set(this.p.x + 1, 0, this.p.z); }
    this.stand.autoPos = { x: a.x, z: a.z, rot: a.rot };
  }
  autoHolen() {
    if (!this.stand.autos.length) { sprich('kein_auto'); toast(t('kein_auto')); return; }
    if (this.stand.aktivAuto < 0) this.stand.aktivAuto = 0;
    const n = this.strassenPlatz(this.p.x, this.p.z);
    this.autoSetzen(n || null); this.stand.autoPos = { x: this.auto.x, z: this.auto.z, rot: this.auto.rot }; sprich('auto_hier'); SFX.hupe();
  }
  // ---------- Münzen ----------
  muenzenBauen() {
    const geo = new THREE.CylinderGeometry(0.45, 0.45, 0.1, 20); geo.rotateX(Math.PI / 2);
    this.muenzMat = new THREE.MeshStandardMaterial({ color: '#ffd43b', metalness: 0.9, roughness: 0.25, emissive: '#b38700', emissiveIntensity: 0.35 });
    this.muenzen = []; const N = 45; const nodes = CFG.stadt.graph.nodes;
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(geo, this.muenzMat); m.castShadow = true; this.welt.add(m); const c = { m, aktiv: true }; this.muenzeVerteilen(c, nodes); this.muenzen.push(c); }
  }
  muenzeVerteilen(c, nodes = CFG.stadt.graph.nodes) {
    for (let k = 0; k < 20; k++) { const [x, z] = nodes[(Math.random() * nodes.length) | 0]; if (this.stadt.frei(x, z) && Math.hypot(x - this.p?.x, z - this.p?.z) > 20) { c.x = x; c.z = z; break; } }
    c.m.position.set(c.x, 1, c.z); c.aktiv = true; c.m.visible = true;
  }
  // ---------- Verkehr (freundliche Autos und Fussgänger) ----------
  verkehrBauen() {
    const nodes = CFG.stadt.graph.nodes; this.npc = [];
    const farben = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#ecf0f1', '#9b59b6', '#e67e22', '#1abc9c', '#34495e'], arten = ['kleinwagen', 'limousine', 'suv', 'bus', 'cabrio'];
    const anz = this.schoen ? 14 : 8, fuss = this.schoen ? (CFG.stadt.fussgaenger || 80) : 40; // Bauauftrag 5: viel mehr Menschen (nahe werden gezeichnet, ferne nicht)
    const HAUT = ['#d9a27a', '#f1c27d', '#8d5524', '#e0ac84', '#c68642', '#5c3a21', '#ffdbac', '#a66a3f'], HAARE = ['#2b1d14', '#d4a056', '#5a3825', '#111', '#a0522d', '#e8d6a0'];
    const SHIRT = ['#4a4f3a', '#b98a86', '#3a3f48', '#7a5a3e', '#5c6b73', '#2e2e30', '#8c7b6a', '#6e2f2f', '#c0392b', '#2980b9', '#16a085', '#f39c12', '#8e44ad', '#d35400'];
    const RASSEN = Object.keys(HUNDE_RASSEN); this.passanten = [];
    for (let i = 0; i < anz + fuss; i++) {
      const auto = i < anz; let a = (Math.random() * nodes.length) | 0; for (let k = 0; k < 30 && this.navi.adj[a].length < 2; k++) a = (Math.random() * nodes.length) | 0;
      let obj, fig = null, typ = 'erw', hundObj = null, leine = null;
      if (auto) obj = autoModell(arten[i % arten.length], farben[i % farben.length]);
      else {
        const j = i - anz; typ = j % 5 === 1 ? 'kind' : j % 7 === 3 ? 'alt' : 'erw';
        fig = figur({ shirt: SHIRT[(j * 5) % SHIRT.length], hose: ['#2b3140', '#3d4a5c', '#4a3f35', '#1f2228', '#5d4037'][j % 5], haare: typ === 'alt' ? ['#d9d9d9', '#bdbdbd', '#f2f2f2'][j % 3] : HAARE[(j * 3) % HAARE.length], haut: HAUT[(j * 7) % HAUT.length], maedchen: j % 2 === 0, brille: typ === 'alt' });
        obj = fig.group; if (typ === 'kind') obj.scale.setScalar(0.6 + (j % 4) * 0.05); else if (typ === 'alt') obj.scale.setScalar(0.94); else obj.scale.setScalar(0.92 + ((j * 7) % 9) * 0.02); // Bauauftrag 6: verschieden gross
        if (typ === 'erw' && j % 4 === 2) { // Mensch mit Hund an der Leine
          hundObj = tier('hund', HUNDE_RASSEN[RASSEN[j % RASSEN.length]].fell); this.welt.add(hundObj);
          leine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#c0392b' })); this.welt.add(leine);
        }
      }
      this.welt.add(obj);
      const n = { obj, auto, fig, typ, hund: hundObj, leine, von: a, nach: this.navi.adj[a][0]?.[0] ?? a, t: Math.random(), v: auto ? 6 + Math.random() * 3 : typ === 'alt' ? 0.8 : typ === 'kind' ? 1.5 : 1.2 + Math.random() * 0.4, seite: (i % 2 ? 1 : -1) * (auto ? 0.4 : 3.1 + Math.random() * 0.6) };
      if (!auto && (i - anz) % 9 === 4) { n.frage = true; n.zeichen = this.passantZeichen(); obj.add(n.zeichen); } // Passant mit «!» stellt eine Lernaufgabe
      this.npc.push(n); if (!auto) this.passanten.push(n);
    }
  }
  // «!» über dem Kopf eines Passanten (Lernaufgabe)
  passantZeichen() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#f5c542'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#7a5a00'; g.stroke(); g.fillStyle = '#3b2a00'; g.font = '900 44px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 32, 35);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); sp.scale.set(0.7, 0.7, 0.7); sp.position.y = 2.35; sp.userData.passant = true; return sp;
  }
  passantFrage(n) {
    if (!this.lernen || this.lernen.laeuft) return; const name = ['Lina', 'Noah', 'Mia', 'Elias', 'Sara', 'Yusuf', 'Emma', 'Omar', 'Lea', 'Karim'][this.npc.indexOf(n) % 10];
    sprechblase(`🙋 ${name}: ${t('passant_frage')}`, 2500); n.pause = 30;
    const b = CFG.lernBelohnung?.passant || 25;
    setTimeout(() => this.lernen.aufgabe({ titel: '🙋 ' + t('passant_aufgabe', { name }), grund: '🙋 ' + t('passant_aufgabe', { name }), preisText: '🪙 +' + geld(b), ohneGeld: true,
      beiEnde: (r) => { if (r) { this.stand.geld += b; this.hudAktualisieren(); sprechblase(`🙋 ${name}: ${t('passant_danke')}`, 2500); n.frage = false; if (n.zeichen) n.zeichen.visible = false; setTimeout(() => { n.frage = true; if (n.zeichen) n.zeichen.visible = true; }, 120000); } } }), 900);
  }
  verkehrUpdate(dt) {
    const nodes = CFG.stadt.graph.nodes; const ich = this.imAuto ? this.auto : this.p;
    const sicht = CFG.stadt.fussgaengerSicht || 110;
    for (const n of this.npc) {
      if (!n.auto) { // Bauauftrag 5: ferne Menschen nicht zeichnen und wieder in die Nähe holen
        const d0 = Math.hypot(n.obj.position.x - ich.x, n.obj.position.z - ich.z);
        if (d0 > sicht * 1.15 && this.wo === 'welt') { this.fussgaengerNah(n, ich); }
        const zeig = d0 < sicht; n.obj.visible = zeig; if (n.hund) { n.hund.visible = zeig; n.leine.visible = zeig; }
        if (n.pause > 0) { n.pause -= dt; if (n.fig && zeig) n.fig.update(dt, 0, false); if (n.hund && zeig) n.hund.userData.update?.(dt, 0); continue; }
        if (!zeig) { n.t += n.v * dt / 30; if (n.t >= 1) n.t = 0; continue; }
      }
      const [ax, az] = nodes[n.von], [bx, bz] = nodes[n.nach]; const L = Math.hypot(bx - ax, bz - az) || 0.01;
      const dx = (bx - ax) / L, dz = (bz - az) / L; let off = n.auto ? 1.6 : n.seite;
      let x = ax + dx * n.t * L - dz * off, z = az + dz * n.t * L + dx * off;
      if (!n.auto && !this.stadt.frei(x, z)) { off = Math.sign(off) * 1.2; x = ax + dx * n.t * L - dz * off; z = az + dz * n.t * L + dx * off; } // schmale Gasse: nicht in die Hauswand
      // anhalten, wenn jemand vorne steht
      let stop = false; const vx = x + dx * (n.auto ? 5 : 1.5), vz = z + dz * (n.auto ? 5 : 1.5);
      if (this.wo === 'welt' && Math.hypot(vx - ich.x, vz - ich.z) < (n.auto ? 4.5 : 1.4)) stop = true;
      if (n.auto && !stop) for (const m of this.npc) if (m !== n && Math.hypot(m.obj.position.x - vx, m.obj.position.z - vz) < (m.auto ? 3.2 : 1.6)) { stop = true; break; }
      if (!stop) n.t += n.v * dt / L;
      if (n.t >= 1) { const nb = this.navi.adj[n.nach].filter(([u]) => u !== n.von); const w = nb.length ? nb[(Math.random() * nb.length) | 0][0] : n.von; n.von = n.nach; n.nach = w; n.t = 0; }
      n.obj.position.set(x, 0, z); const ziel = Math.atan2(dx, dz); n.obj.rotation.y += winkelDiff(n.obj.rotation.y, ziel) * Math.min(1, dt * 6);
      if (n.fig) n.fig.update(dt, stop ? 0 : n.v, false);
      if (n.hund) { // Hund läuft schräg vor dem Menschen, Leine von der Hand zum Halsband
        const hx = x + dx * 1.3 - dz * 0.7, hz = z + dz * 1.3 + dx * 0.7; n.hund.position.set(hx, 0, hz); n.hund.rotation.y = n.obj.rotation.y; n.hund.userData.update?.(dt, stop ? 0 : 1);
        const pos = n.leine.geometry.attributes.position; pos.setXYZ(0, x - dz * 0.3, 0.95, z + dx * 0.3); pos.setXYZ(1, hx + dx * 0.25, 0.5, hz + dz * 0.25); pos.needsUpdate = true; }
      else if (n.obj.userData.raeder) for (const r of n.obj.userData.raeder) r.rotation.x += (stop ? 0 : n.v) * dt / 0.35;
    }
  }
  // Fussgänger auf einen Strassenknoten 30–100 m vom Kind setzen (damit immer viele Menschen in der Nähe sind)
  fussgaengerNah(n, ich) {
    const nodes = CFG.stadt.graph.nodes;
    for (let k = 0; k < 25; k++) { const a = (Math.random() * nodes.length) | 0, [x, z] = nodes[a], d = Math.hypot(x - ich.x, z - ich.z);
      if (d > 25 && d < 90 && this.navi.adj[a].length) { n.von = a; n.nach = this.navi.adj[a][0][0]; n.t = 0; n.obj.position.set(x, 0, z); return; } }
  }
  // ---------- Begleiter-Tier ----------
  begleiterSetzen() {
    if (this.begleiter) { this.welt.remove(this.begleiter.obj); this.begleiter = null; }
    const tr = this.stand.tiere[this.stand.begleiter]; if (!tr) return;
    const obj = tier(tr.art, tr.farbe); obj.position.set(this.p.x + 1.2, 0, this.p.z); this.welt.add(obj); this.begleiter = { obj, art: tr.art, phase: 0 };
  }
  begleiterUpdate(dt) {
    const b = this.begleiter; if (!b || this.imAuto) return; const o = b.obj;
    const zx = this.p.x - Math.sin(this.p.rot) * 1.6 + Math.cos(this.p.rot) * 0.8, zz = this.p.z - Math.cos(this.p.rot) * 1.6 - Math.sin(this.p.rot) * 0.8;
    const d = Math.hypot(zx - o.position.x, zz - o.position.z);
    if (d > 25) o.position.set(zx, 0, zz);
    const sp = d > 0.4 ? Math.min(7, d * 2.5) : 0;
    if (sp) { o.position.x += (zx - o.position.x) / d * sp * dt; o.position.z += (zz - o.position.z) / d * sp * dt; o.rotation.y = Math.atan2(zx - o.position.x, zz - o.position.z); }
    b.phase += dt * (sp ? 12 : 0); if (o.userData.update) o.userData.update(dt, sp ? 1 : 0); else (o.userData.beine || []).forEach((l, i) => l.rotation.x = Math.sin(b.phase + i * Math.PI) * (sp ? 0.6 : 0));
    o.position.y = b.art === 'papagei' ? 1.2 + Math.sin(this.zeit * 6) * 0.15 : 0;
  }
  // ---------- Knöpfe ----------
  knoepfe() {
    const tap = (id, f) => $(id).addEventListener('click', () => { entsperren(); SFX.klick(); f(); });
    tap('k-gps', () => this.gpsOeffnen());
    tap('k-rayan', () => this.rayanPanel());
    tap('k-mehr', () => this.bau?.mehrPanel());
    tap('k-wunsch', () => this.wunsch());
    tap('k-tasche', () => this.tasche());
    tap('k-einst', () => this.einstellungen());
    tap('k-befreien', () => this.befreien());
    tap('k-handy', () => this.handy?.oeffnen());
    tap('k-streiten', () => this.streiten?.());
    tap('leise-knopf', () => { this.leise = !this.leise; this.leiseAnzeigen(); });
    $('minikarte').addEventListener('click', () => { entsperren(); SFX.klick(); this.gpsOeffnen(); });
    tap('k-raus', () => this.raus());
    // Springen auch während man mit dem anderen Finger rennt: pointerdown statt click (Mehrfinger-Tippen löst auf dem Tablet kein click aus)
    $('k-springen').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); entsperren(); this.springen(); });
    tap('k-auto', () => this.autoKnopf());
    tap('k-aktion', () => this.aktion && this.aktion.f());
    tap('k-ziel-weg', () => { this.navi.stop(); this.autopilot = false; this.karte.route = null; $('ziel-anzeige').hidden = true; });
    tap('k-autopilot', () => { if (!this.imAuto) return; this.autopilot = !this.autopilot; if (this.autopilot) sprich('autopilot'); this.hudAktualisieren(); });
    $('karte-zu').addEventListener('click', () => this.karte.schliesse());
    $('panel').addEventListener('pointerdown', e => e.stopPropagation());
  }
  // ---------- Mini-Karte oben rechts (Bauauftrag 3): dreht mit, Ich in der Mitte, Läden, Route, Freunde ----------
  minikarteBild() {
    if (this.miniBild) return this.miniBild; const d = CFG.stadt, [x0, z0, x1, z1] = d.bounds;
    const S = Math.min(1.4, 2400 / Math.max(x1 - x0, z1 - z0)); /* Speicher sparen (grosse Stadt) */ const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * S); c.height = Math.ceil((z1 - z0) * S); const g = c.getContext('2d');
    const P = (x, z) => [(x - x0) * S, (z - z0) * S];
    g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, c.width, c.height);
    const poly = (p, f) => { g.beginPath(); p.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fillStyle = f; g.fill(); };
    for (const w of d.green || []) poly(w.p, '#b5dc9c'); for (const w of d.water || []) poly(w.p, '#7fbfe8'); for (const b of d.buildings || []) poly(b.p, b.shop ? '#f6c98f' : '#c9c0b1');
    g.lineCap = g.lineJoin = 'round';
    for (const pass of [0, 1]) for (const r of d.roads || []) { g.beginPath(); r.p.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.strokeStyle = pass ? '#ffffff' : '#9a9286'; g.lineWidth = Math.max(1.5, (r.w || 6) * S * (pass ? 0.75 : 1.05)); g.stroke(); }
    if (d.platz) { const [a, b] = P(d.platz.x, d.platz.z); g.beginPath(); g.arc(a, b, d.platz.r * S, 0, 7); g.fillStyle = '#ffe08a'; g.fill(); }
    return (this.miniBild = { c, S, x0, z0 });
  }
  minikarteZeichnen() {
    const cv = $('minikarte'); if (!cv || cv.hidden && this.wo !== 'welt') return; const g = cv.getContext('2d'), W = cv.width, H = cv.height; const M = this.minikarteBild();
    const ich = this.imAuto ? this.auto : this.p; const zoom = this.imAuto ? 0.9 : 1.6; const blick = this.kam.yaw; // Kamera-Richtung nach oben
    g.save(); g.clearRect(0, 0, W, H); g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.clip(); g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2); g.rotate(Math.PI + blick); g.scale(zoom, zoom);
    g.drawImage(M.c, -(ich.x - M.x0) * M.S, -(ich.z - M.z0) * M.S);
    const P = (x, z) => [(x - ich.x) * M.S, (z - ich.z) * M.S];
    if (this.navi?.route) { g.beginPath(); this.navi.route.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.strokeStyle = '#2ecc71'; g.lineWidth = 6 / zoom; g.lineCap = 'round'; g.stroke(); }
    g.restore();
    // Läden und Freunde (aufrecht)
    const dreh = (x, z) => { const dx = (x - ich.x) * M.S * zoom, dz = (z - ich.z) * M.S * zoom, w = Math.PI + blick; return [W / 2 + dx * Math.cos(w) - dz * Math.sin(w), H / 2 + dx * Math.sin(w) + dz * Math.cos(w)]; };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '26px sans-serif';
    for (const o of this.orte) { if (o.def.versteckt && !this.doppelSichtbar) continue; const [a, b] = dreh(o.x, o.z); if (Math.hypot(a - W / 2, b - H / 2) > W / 2 - 14) continue; g.beginPath(); g.arc(a, b, 15, 0, 7); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill(); g.fillStyle = '#000'; g.fillText(o.def.icon, a, b + 1); }
    for (const k of this.bloecke?.liste || []) { const [a, b] = dreh(k.x, k.z); if (Math.hypot(a - W / 2, b - H / 2) > W / 2 - 8) continue; g.fillStyle = '#7cbd3c'; g.fillRect(a - 7, b - 7, 14, 14); g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.strokeRect(a - 7, b - 7, 14, 14); }
    for (const [, f] of this.freunde) { const dd = f.daten; if (!dd || dd.ort !== 'welt') continue; const [a, b] = dreh(dd.x, dd.z); if (Math.hypot(a - W / 2, b - H / 2) > W / 2 - 8) continue; g.beginPath(); g.arc(a, b, 9, 0, 7); g.fillStyle = f.farbe || '#3498db'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); }
    if (this.polizei?.aktiv?.()) { g.fillStyle = 'rgba(220,40,40,.25)'; g.fillRect(0, 0, W, H); }
    // Ich: Pfeil in der Mitte
    g.save(); g.translate(W / 2, H / 2); g.rotate(-(this.p.rot - blick)); g.beginPath(); g.moveTo(0, -20); g.lineTo(13, 14); g.lineTo(0, 7); g.lineTo(-13, 14); g.closePath(); g.fillStyle = this.sp.farbe || '#e74c3c'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  }
  streiten() { if (!CFG.streit || this.film) return; schliessePanel(); this.streitFilm.start(); }
  leiseAnzeigen() { const b = $('leise-knopf'); b.classList.toggle('an', !!this.leise); $('leise-text').textContent = this.leise ? t('leise_an') : t('leise_aus'); }
  springen() { if (this.wo === 'welt' && this.imAuto) { SFX.hupe(); return; } if (this.p.y <= 0.15 && this.p.vy <= 0.5) { const h = this.wo === 'innen' ? Math.min(1.6, CFG.bewegung.sprungHoehe) : CFG.bewegung.sprungHoehe; this.p.vy = Math.sqrt(2 * 18 * h); SFX.sprung(); } } // Ryans Wunsch: noch höher springen (config/bewegung.json), auch mitten im Rennen, nie bestraft
  autoKnopf() {
    if (this.wo !== 'welt') return;
    if (this.imAuto) this.aussteigen();
    else if (this.auto && Math.hypot(this.auto.x - this.p.x, this.auto.z - this.p.z) < 4.5) this.einsteigen();
    else this.autoHolen();
  }
  // ---------- GPS ----------
  gpsOeffnen() {
    if (this.wo !== 'welt') { toast('🚪 ' + t('raus')); return; }
    const freunde = [...this.freunde.values()].filter(f => f.daten?.ort === 'welt').map(f => ({ x: f.daten.x, z: f.daten.z, name: f.name, farbe: f.farbe }));
    const pos = this.imAuto ? this.auto : this.p;
    this.karte.oeffne(this.ortFuerGps(), { x: pos.x, z: pos.z, rot: pos.rot, farbe: this.sp.farbe }, freunde, o => { this.navigiere(o); this.karte.zeichne(); setTimeout(() => this.karte.schliesse(), 900); }, o => { this.karte.schliesse(); this.beamen(o); }, t);
  }
  navigiere(o) {
    if (typeof o === 'string') o = this.ortFuerGps().find(x => x.id === o); if (!o) return;
    const pos = this.imAuto ? this.auto : this.p;
    if (this.navi.starte(pos.x, pos.z, o)) { this.karte.route = this.navi.route; this.zielOrt = o; sprich(o.sprach); $('ziel-anzeige').hidden = false; $('ziel-text').textContent = `${o.icon} ${o.name}`; this.hudAktualisieren(); }
  }
  naviUpdate() {
    if (!this.navi.route || this.wo !== 'welt') return;
    const pos = this.imAuto ? this.auto : this.p; this.navi.update(pos.x, pos.z, this.imAuto ? 0.6 : this.p.y, this.zeit);
    const z = this.zielOrt; const d = Math.hypot(z.x - pos.x, z.z - pos.z);
    $('ziel-dist').textContent = Math.round(this.navi.restDistanz(pos.x, pos.z)) + ' ' + t('meter');
    const ab = this.navi.abbiegung(pos.x, pos.z);
    if (ab && ab.weg < 22 && this.letzteAbb !== ab.knoten) { this.letzteAbb = ab.knoten; sprich(ab.richtung); }
    if (d < (this.imAuto ? 9 : 4)) { sprich('angekommen'); toast('🎉 ' + t('angekommen')); this.navi.stop(); this.karte.route = null; this.autopilot = false; if (this.imAuto) this.auto.v = 0; $('ziel-anzeige').hidden = true; this.hudAktualisieren(); }
  }
  // ---------- Rayan ----------
  // Passende feste Frage zu einem gesprochenen/geschriebenen Satz finden (ohne Internet)
  festeFrage(text) {
    const norm = x => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/[^\p{L}\p{N} ]/gu, ' ');
    const stop = new Set('wie wo was ich ein eine der die das mein meine dein how do does the where what get can my to a an i of in is كيف اين أين ما من الى إلى في على هل انا'.split(' '));
    const woerter = s => norm(s).split(/\s+/).filter(w => w.length > 2 && !stop.has(w));
    const frag = woerter(text); if (!frag.length) return null;
    let best = null, bestP = 0;
    for (const f of [...CFG.rayan.fragen, ...(CFG.rayan.zusatzFragen || [])]) {
      const ww = new Set([...Object.values(f.frage).flatMap(woerter), ...(f.stichworte || []).map(norm)]); let p = 0;
      for (const w of frag) for (const k of ww) if (w === k) p += 2; else if (w.length > 3 && k.length > 3 && (w.startsWith(k.slice(0, 4)) || k.startsWith(w.slice(0, 4)))) p += 1;
      if (p > bestP) { bestP = p; best = f; }
    }
    return bestP >= 2 ? best : null;
  }
  rayanPanel() {
    kiEinrichten(CFG.rayan.ki, this.ortFuerGps());
    const inhalt = el('div'); let laeuft = false;
    const antwort = () => inhalt.querySelector('#rayan-antwort');
    const zeige = (antwortId, ziel) => {
      const text = CFG.rayan.saetze[antwortId][getLang()] || CFG.rayan.saetze[antwortId].de; sprich(antwortId);
      antwort().textContent = text;
      if (ziel) { schliessePanel(); if (this.wo !== 'welt') { sprechblase(text); return; } this.navigiere(ziel); sprechblase(text, 7000); }
    };
    const frage = async (text) => {
      if (!text || laeuft) return; if (this.falscherSatz?.(text)) return;
      if (this.rayanBild?.(text, antwort(), inhalt.querySelector('#rayan-bilder'))) { inhalt.querySelector('#rayan-du').textContent = '🗣️ ' + text; return; }
      inhalt.querySelector('#rayan-du').textContent = '🗣️ ' + text;
      if (istGesperrt(text)) { const m = t('ki_filter'); antwort().textContent = m; sprich(null, m); return; } // gar nicht erst an die KI schicken
      laeuft = true; antwort().textContent = '🤔 ' + t('rayan_denkt'); inhalt.querySelector('#rayan-du').textContent = '🗣️ ' + text;
      try {
        if (!kiBereit()) throw new Error('aus');
        const a = await kiFrage(text, this.sp.name); antwort().textContent = a.text;
        const ok = await kiSprich(a.text); if (!ok) sprich(null, a.text);
        if (a.ziel && this.ortFuerGps().some(o => o.id === a.ziel)) { if (this.wo === 'welt') { this.navigiere(a.ziel); sprechblase(a.text, 8000); setTimeout(() => schliessePanel(), 2500); } }
      } catch (e) {
        if (e?.filter || istGesperrt(text)) { const m = t('ki_filter'); antwort().textContent = m; sprich(null, m); laeuft = false; return; }
        // KI nicht erreichbar: Rayan sagt es freundlich und antwortet mit dem passenden festen Satz
        const f = this.festeFrage(text), vorne = navigator.onLine === false ? t('ki_offline') : (E.kiErlaubt ?? CFG.ki?.elternStandard) === false ? t('ki_eltern_aus') : (this.ba12KiKaputtText?.() || t('ki_offline'));
        if (f) { const s = CFG.rayan.saetze[f.antwort]; const tx = s[getLang()] || s.de; antwort().textContent = vorne + ' ' + tx; sprich(null, vorne + ' ' + tx);
          if (f.ziel && this.wo === 'welt') { this.navigiere(f.ziel); sprechblase(tx, 7000); setTimeout(() => schliessePanel(), 3500); } }
        else { const m = navigator.onLine === false ? t('ki_offline_nix') : (this.ba12KiKaputtText?.() || t('ki_offline_nix')); antwort().textContent = m; sprich(null, m); }
      }
      laeuft = false;
    };
    const mic = knopf('🎤 ' + t('rayan_sprich'), async () => {
      if (laeuft) return; mic.classList.add('hoert'); antwort().textContent = '👂 ' + t('rayan_hoert');
      const text = await hoere(s => { inhalt.querySelector('#rayan-du').textContent = '🗣️ ' + s; }, undefined, 1, { frage: true, knopf: mic }); mic.classList.remove('hoert');
      if (!text) { antwort().textContent = t('nicht_verstanden'); sprich(null, t('nicht_verstanden')); return; } frage(text);
    }, 'gruen gross-mic');
    const feld = el('input', { type: 'text', class: 'rayan-feld', placeholder: t('rayan_schreib'), enterkeyhint: 'send', dir: 'auto' });
    feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { frage(feld.value.trim()); feld.value = ''; } });
    const hallo = CFG.rayan.saetze.hallo[getLang()];
    inhalt.append(el('div', { class: 'rayan-kopf' }, el('div', { class: 'rayan-gesicht' }), el('div', {}, el('div', { class: 'info-zeile', id: 'rayan-du', style: 'opacity:.7;font-size:16px' }), el('div', { class: 'info-zeile', id: 'rayan-antwort' }, hallo))), el('div', { class: 'rayan-bilder', id: 'rayan-bilder' }));
    if (CFG.ki?.live) inhalt.append(this.liveKnopf(inhalt));
    inhalt.append(el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), feld, knopf('➤ ' + t('senden'), () => { frage(feld.value.trim()); feld.value = ''; }, 'blau')));
    if (CFG.regeln) inhalt.append(el('div', { class: 'knopf-reihe' }, knopf('📜 ' + t('regeln_titel'), () => this.regelnPanel(), 'blau'), ...(this.lernen ? [knopf('📚 ' + t('lernen_titel'), () => this.lernen.panel(), 'gruen')] : [])));
    inhalt.append(el('div', { class: 'knopf-reihe' }, ...CFG.rayan.fragen.map(f => knopf((f.ziel ? '🧭 ' : '💬 ') + (f.frage[getLang()] || f.frage.de), () => zeige(f.antwort, f.ziel), f.ziel ? 'gruen' : ''))));
    panel(t('fragen'), inhalt, () => this.live?.stop('zu')); sprich('hallo');
  }
  // Bauauftrag 7: «Mit Rayan reden» – natürliches Live-Gespräch (nur mit Internet und Eltern-Erlaubnis)
  liveKnopf(inhalt) {
    const antwort = () => inhalt.querySelector('#rayan-antwort'), du = () => inhalt.querySelector('#rayan-du');
    const b = knopf('🎙️ ' + t('live_reden'), async () => {
      if (this.live) { this.live.stop('fertig'); return; }
      const sag = (m) => { antwort().textContent = m; sprich(null, m); };
      if (navigator.onLine === false) return sag(t('live_offline'));
      if (!(E.kiErlaubt ?? CFG.ki?.elternStandard)) return sag(t('ki_eltern_aus'));
      if (!liveMoeglich(CFG.ki)) return sag(t('live_geht_nicht'));
      b.classList.add('hoert'); b.textContent = '⏹️ ' + t('live_fertig'); antwort().textContent = '🔌 ' + t('live_verbinde');
      const L = this.live = new LiveGespraech(CFG.ki, {
        zustand: z => { const a = antwort(); if (a && z === 'hoert' && /^🔌/.test(a.textContent)) a.textContent = '👂 ' + t('live_hoert'); },
        du: x => { const d = du(); if (d) d.textContent = '🗣️ ' + x; },
        rayan: x => { const a = antwort(); if (a) a.textContent = x; },
        filter: (art) => { const m = art === 'unklar' ? ({ de: 'Ich habe dich nicht gut verstanden. Sag es bitte nochmal!', en: 'I did not understand you well. Please say it again!', ar: 'لم أفهمك جيداً. قلها مرة أخرى من فضلك!' }[getLang()]) : t('ki_filter'); if (art === 'unklar') sprich(null, m); const a = antwort(); if (a) a.textContent = m; this.liveFilterZahl = (this.liveFilterZahl || 0) + 1; },
        ende: (g) => { this.live = null; b.classList.remove('hoert'); b.textContent = '🎙️ ' + t('live_reden'); const m = { stille: t10('live_stille'), limit: t10('live_limit') }[g]; if (m) { const a = antwort(); if (a) a.textContent = m; } }
      });
      try { await L.start(getLang()); }
      catch (e) { L.stop('fehler'); sag(e?.message === 'offline' ? t('live_offline') : e?.message === 'limit' ? t10('live_limit') : t('live_geht_nicht')); }
    }, 'gruen live-knopf');
    b.id = 'live-knopf';
    return el('div', { class: 'knopf-reihe' }, b);
  }
  // ---------- Wunsch ----------
  wunsch() { wunschPanel(this.stand, CFG.wuensche, CFG.bank.wunschPreis, (d, farbe) => this.wunschErfuellen(d, farbe)); }
  // Einen Wunsch wahr machen (Wunsch-Mikrofon und Wunderladen «1000 Wünsche»)
  wunschErfuellen(d, farbe) {
    {
      const name = d.icon;
      if (d.typ === 'auto') { this.stand.autos.push({ id: 'wunsch_' + d.id, art: d.art, farbe: farbe || d.farbe }); if (!this.imAuto) { this.stand.aktivAuto = this.stand.autos.length - 1; if (this.wo === 'welt') this.autoSetzen(null); } }
      else if (d.typ === 'tier') { this.stand.tiere.push({ art: d.art, farbe: d.farbe }); this.stand.begleiter = this.stand.tiere.length - 1; if (this.wo === 'welt') this.begleiterSetzen(); }
      else if (d.typ === 'kleid') { if (d.art === 'shirt') this.stand.kleider.shirt = farbe || d.farbe; else if (d.art === 'kappe' || d.art === 'krone') { this.stand.kleider.hut = d.art; this.stand.kleider.hutFarbe = farbe || d.farbe; } else if (d.art === 'brille') this.stand.kleider.brille = true; this.kleiderAnwenden(); }
      else if (d.typ === 'hausstufe') { if (this.stand.hausStufe < d.stufe) { this.stand.hausStufe = d.stufe; this.hausBauen(); } }
      else if (d.typ === 'moebel') this.stand.moebel.push({ art: d.art, farbe: d.farbe });
      else if (d.typ === 'spielzeug') this.stand.sachen.push({ art: d.art, farbe: d.farbe });
      else if (d.typ === 'rakete') { this.stand.rakete = true; this.rakete?.setzen(); }
      this.speichern(); this.hudAktualisieren(); return name;
    }
  }
  // ---------- Tasche ----------
  tasche() {
    const st = this.stand, inhalt = el('div'); const katalog = CFG.laeden.laeden.flatMap(l => l.artikel);
    const render = () => {
      inhalt.innerHTML = '';
      inhalt.append(el('div', { class: 'h2' }, '🚗 ' + t('autos')));
      inhalt.append(st.autos.length ? el('div', { class: 'knopf-reihe' }, ...st.autos.map((a, i) => knopf(`${'🚗'} ${tn(katalog.find(k => k.id === a.id)?.name) || tn(a.name) || a.art}`, () => { if (this.imAuto) return; st.aktivAuto = i; if (this.wo === 'welt') { const alt = this.auto ? { x: this.auto.x, z: this.auto.z, rot: this.auto.rot } : null; this.autoSetzen(alt); } render(); }, i === st.aktivAuto ? 'blau' : ''))) : el('div', {}, t('nichts')));
      inhalt.append(el('div', { class: 'h2' }, '👕 ' + t('kleider')));
      const kl = st.kleiderBesitz.map(id => katalog.find(k => k.id === id)).filter(Boolean);
      inhalt.append(kl.length ? el('div', { class: 'knopf-reihe' }, ...kl.map(a => { const an = st.kleider.shirt === a.id || st.kleider.hose === a.id || st.kleider.hut === a.id || (a.art === 'brille' && st.kleider.brille);
        return knopf(`${an ? '✅ ' : ''}${tn(a.name)}`, () => { this.anziehen(a, !an); render(); }, an ? 'gruen' : ''); })) : el('div', {}, t('nichts')));
      inhalt.append(el('div', { class: 'h2' }, '🐾 ' + t('tiere')));
      inhalt.append(st.tiere.length ? el('div', { class: 'knopf-reihe' }, ...st.tiere.map((tr, i) => knopf(`${{ hund: '🐶', katze: '🐱', hase: '🐰', papagei: '🦜', schildkroete: '🐢', pony: '🐴' }[tr.art] || '🐾'} ${i === st.begleiter ? t('zuhause_lassen') : t('mitnehmen')}`, () => { st.begleiter = i === st.begleiter ? -1 : i; this.begleiterSetzen(); render(); }, i === st.begleiter ? 'gruen' : ''))) : el('div', {}, t('nichts')));
      inhalt.append(el('div', { class: 'h2' }, '🏠 ' + t('haeuser')));
      inhalt.append(el('div', { class: 'knopf-reihe' }, el('div', { class: 'p-knopf' }, `⭐ ${tn(CFG.laeden.eigenesHaus.stufen[st.hausStufe].name)}`), ...st.haeuser.map(id => el('div', { class: 'p-knopf' }, `${CFG.laeden.haeuser.find(h => h.id === id)?.icon || '🏠'} ${tn(CFG.laeden.haeuser.find(h => h.id === id)?.name)}`))));
      inhalt.append(el('div', { class: 'h2' }, '🧸 ' + t('sachen')), el('div', { style: 'font-size:34px' }, [...st.sachen, ...st.moebel].map(s => ({ teddy: '🧸', ball: '⚽', drachen: '🪁', bausteine: '🧱', zug: '🚂', rakete: '🚀', puppe: '🪆', sofa: '🛋️', bett: '🛏️', tisch: '🪵', stuhl: '🪑', lampe: '💡', fernseher: '📺', aquarium: '🐠', pflanze: '🪴', thron: '👑', blumen: '💐', kaktus: '🌵' }[s.art] || '📦')).join(' ') || t('nichts')));
    };
    render(); panel('🎒 ' + t('tasche_titel'), inhalt);
  }
  anziehen(a, an) {
    const k = this.stand.kleider;
    if (a.art === 'shirt') k.shirt = an ? a.id : null; else if (a.art === 'hose') k.hose = an ? a.id : null;
    else if (a.art === 'brille') k.brille = an; else { k.hut = an ? a.id : null; k.hutFarbe = an ? a.farbe : null; }
    this.kleiderAnwenden(); this.speichern();
  }
  // ---------- Einstellungen ----------
  einstellungen() {
    const inhalt = el('div');
    const render = () => {
      inhalt.innerHTML = '';
      inhalt.append(el('div', { class: 'h2' }, t('sprache')), el('div', { class: 'knopf-reihe' }, ...[['de', 'Deutsch'], ['en', 'English'], ['ar', 'العربية']].map(([l, n]) => knopf(n, () => { E.sprache = l; speichereEinstellungen(E); setLang(l); this.sprachWechsel(); render(); $('panel-titel').textContent = '⚙️ ' + t('einst_titel'); }, getLang() === l ? 'blau' : ''))));
      inhalt.append(el('div', { class: 'h2' }, t('ton')), el('div', { class: 'knopf-reihe' }, knopf('🔊 ' + t('an'), () => { E.ton = true; tonAn(true); speichereEinstellungen(E); render(); }, E.ton ? 'blau' : ''), knopf('🔇 ' + t('aus'), () => { E.ton = false; tonAn(false); speichereEinstellungen(E); render(); }, !E.ton ? 'blau' : '')));
      inhalt.append(el('div', { class: 'h2' }, t('zusammen')), el('div', { class: 'knopf-reihe' }, knopf('👫 ' + t('an'), () => { E.zusammen = true; speichereEinstellungen(E); this.netz.start(); render(); }, E.zusammen ? 'blau' : ''), knopf(t('aus'), () => { E.zusammen = false; speichereEinstellungen(E); this.netz.stop(); render(); }, !E.zusammen ? 'blau' : '')));
      inhalt.append(el('div', { class: 'h2' }, t('grafik')), el('div', { class: 'knopf-reihe' }, knopf('✨ ' + t('schoen'), () => { E.grafik = 'schoen'; speichereEinstellungen(E); this.speichern(); location.reload(); }, E.grafik === 'schoen' ? 'blau' : ''), knopf('⚡ ' + t('schnell'), () => { E.grafik = 'schnell'; speichereEinstellungen(E); this.speichern(); location.reload(); }, E.grafik !== 'schoen' ? 'blau' : '')));
      inhalt.append(el('div', { class: 'h2' }, t('spieler')), el('div', { class: 'knopf-reihe' }, ...CFG.spieler.spieler.map(s => knopf(s.name, () => { if (s.id === this.sp.id) return; this.speichern(); letzterSpieler(s.id); location.href = location.pathname + '?p=' + s.id; }, s.id === this.sp.id ? 'blau' : ''))));
      { const nf = el('input', { type: 'text', class: 'rayan-feld', value: this.spielerName(this.sp), maxlength: '16', dir: 'auto' }); nf.addEventListener('keydown', e => e.stopPropagation());
        inhalt.append(el('div', { class: 'h2' }, '🏷️ ' + t('mein_name')), el('div', { class: 'knopf-reihe' }, nf, knopf('💾 ' + t('ki_speichern'), () => { const n = nf.value.trim().slice(0, 16); this.stand.anzeigeName = n && n !== this.sp.name ? n : null; this.meinSchild.material.map = schildTextur(this.spielerName(this.sp), '', this.sp.farbe, '#fff', 320); this.speichern(); toast('✅ ' + this.spielerName(this.sp)); }, 'blau'))); }
      inhalt.append(el('div', { class: 'h2' }, '🧍 ' + t('figur_wahl')), this.figurKnoepfe(() => this.einstellungen()));
      if (this.lernen) this.lernen.einstellungen(inhalt);
      this.rayanEinstellungen?.(inhalt, render);
      // Bauauftrag 10: sichtbare Versionsnummer + neueste Version laden + Eltern-Angaben (Name, Alter, Chat)
      inhalt.append(el('div', { class: 'h2' }, 'ℹ️ ' + t10('version')), el('div', { class: 'info-zeile', id: 'einst-version' }, versionText(window.__iwBuild?.lauf || window.__iwBuild?.server)),
        el('div', { class: 'knopf-reihe' }, knopf(t10('neu_laden'), () => hartNeuLaden(), 'blau'), knopf('👪 ' + t10('eltern_titel'), () => { schliessePanel(); this.ba10ElternStart(true); }, 'gruen')));
      { const f = el('input', { type: 'password', class: 'rayan-feld', placeholder: '••••••••', autocomplete: 'off' }); f.addEventListener('keydown', e => e.stopPropagation());
        inhalt.append(el('div', { class: 'h2' }, '🤖 ' + t('ki_titel')), el('div', { class: 'info-zeile', style: 'font-size:15px' }, t('ki_info')), el('div', { class: 'info-zeile' }, kiBereit() ? t('ki_ok') : t('ki_aus')),
          ...(kiVermittler() ? [] : [el('div', { class: 'knopf-reihe' }, f, knopf('💾 ' + t('ki_speichern'), () => { if (f.value.trim()) { kiGeraeteSchluessel(f.value); render(); } }, 'blau'), ...(kiGeraeteSchluessel() ? [knopf(t('ki_loeschen'), () => { kiGeraeteSchluessel(''); render(); }, 'rot')] : []))])); }
      // Bauauftrag 11: Kinder-KI = Azure. Gemini nur als Test für Erwachsene (Rechenfrage), Standard AUS.
      { const an = kiGeminiTest(); const zeile = el('div', { class: 'info-zeile', id: 'einst-ki-anbieter' }, an ? '🧪 ' + t10('gemini_an') : '🛡️ ' + t10('gemini_aus'));
        const a = 6 + ((Math.random() * 4) | 0), b2 = 3 + ((Math.random() * 6) | 0); const box = el('div', { class: 'knopf-reihe', hidden: true });
        const ff = el('input', { type: 'number', class: 'rayan-feld', id: 'einst-gemini-feld', placeholder: `${a} × ${b2} = ?` }); ff.addEventListener('keydown', e => e.stopPropagation());
        box.append(ff, knopf('✅', () => { if (+ff.value === a * b2) { kiGeminiTest(!an); render(); } else ff.value = ''; }, 'gruen'));
        inhalt.append(zeile, el('div', { class: 'knopf-reihe' }, Object.assign(knopf(t10('gemini_test') + (an ? ' – AUS' : ''), () => { box.hidden = false; }, ''), { id: 'einst-gemini' })), box); }
      inhalt.append(el('div', { class: 'info-zeile', style: 'font-size:14px;margin-top:16px' }, t('quelle')));
      inhalt.append(el('div', { class: 'knopf-reihe' }, knopf('🗑️ ' + t('neu_starten'), () => { if (confirm(t('sicher'))) { loescheStand(this.sp.id); this.stand = null; location.reload(); } }, 'rot')));
    };
    render(); panel('⚙️ ' + t('einst_titel'), inhalt);
  }
  sprachWechsel() {
    for (const o of this.orte) o.schild.material.map = schildTextur(tn(o.def.name), o.def.icon, o.def.farbe);
    this.hausBauen(); this.hudAktualisieren();
  }
  // ---------- Läden betreten / verlassen ----------
  innenBetreten(o, extra) { return this.betreten(o, extra); }
  betreten(o, extra = {}) {
    if (this.ballone?.w.aktiv) { this.ballone.w.weg(); this.ballone.spaeter(20000); } // Bauauftrag 6: Ballone bleiben draussen
    if (this.polizei?.aktiv() && o.eigen) { this.polizei.aufgeben(); sirene(false); toast('🏠 ' + tn(CFG.regeln?.extra.zuhause), 3000); } // Zuhause ist man sicher
    const st = this.stand;
    if (o.haus && !st.haeuser.includes(o.id)) { this.hausKaufen(o); return; }
    if (this.imAuto) this.aussteigen();
    this.navi.stop(); $('ziel-anzeige').hidden = true; this.autopilot = false;
    const stufen = CFG.laeden.eigenesHaus.stufen, fStufe = o.freund ? (this.freundStufe?.[o.freund.id] || 0) : 0;
    let def = o.eigen ? { id: 'haus', name: stufen[st.hausStufe].name, icon: '⭐', farbe: this.sp.farbe, raum: stufen[st.hausStufe].raum }
      : o.freund ? { id: 'haus', name: { de: t('haus_von', { name: this.spielerName(o.freund) }) }, icon: '🏠', farbe: o.freund.farbe, raum: stufen[fStufe].raum } : o.def;
    if (def?.id === 'haus' && this.w7Edel?.(o)) def = { ...def, raum: def.raum.map(v => Math.round(v * 1.4)) }; // Bauauftrag 7: Ryans und Adams Häuser sind grösser
    this.innen = this.innenraum.bauen(def, { stand: st, haus: o.haus || o.eigen || !!o.freund, eigenes: !!o.eigen, freund: !!o.freund, real8: CFG.ba8?.echteMoebel !== false, moebel: o.freund ? (this.freunde.get(o.freund.id)?.daten?.mb || []) : null, stufe: st.hausStufe, stufen, farbe: o.freund ? o.freund.farbe : this.sp.farbe, doppel: o.id === 'doppelgaenger' ? CFG.spieler.spieler.filter(x => !x.gast) : null, ...extra });
    this.w7InnenBau?.(this.innen, o);
    this.innenOrt = o; this.wo = 'innen'; this.aussenPos = { x: o.x + o.nx * 1.5, z: o.z + o.nz * 1.5, rot: Math.atan2(o.nx, o.nz) };
    this.innen.scene.add(this.fig.group); this.p.x = this.innen.start.x; this.p.z = this.innen.start.z; this.p.rot = this.innen.startRot; this.p.y = 0; this.kam.yaw = this.p.rot; this.kam.dist = 6; this.kam.pitch = 0.32;
    if (this.begleiter) { this.innen.scene.add(this.begleiter.obj); this.begleiter.obj.position.set(this.p.x + 1, 0, this.p.z); }
    if (o.eigen) this.geschichte?.zuhause();
    if (this.lernen?.st.auftrag?.laden === o.id) this.lernen.auftragImLaden(o.id);
    SFX.tuer(); if (!o.haus && !o.eigen && !o.freund && o.id !== 'bank' && !CFG.laeden.sonderorte?.some(x => x.id === o.id)) sprich('willkommen_laden');
    if (extra.zelle) { this.kam.yaw = 0; this.p.rot = 0; }
    this.hudAktualisieren();
  }
  raus() {
    if (this.wo !== 'innen') return;
    const g = this.stand.gefaengnis; if (g && !g.geflohen) { toast('🔒 ' + t('noch_im_gefaengnis'), 2500); return; }
    schliessePanel(); const warPolizei = this.innenOrt?.id === 'polizei'; const geklaut = this.innenOrt?.id === 'supermarkt' && this.korb.length;
    this.welt.add(this.fig.group); if (this.begleiter) this.welt.add(this.begleiter.obj);
    const a = this.aussenPos; let { x, z } = a; if (!this.stadt.frei(x, z)) ({ x, z } = this.freierPlatz(x, z));
    this.p.x = x; this.p.z = z; this.p.rot = a.rot; this.kam.yaw = a.rot; this.kam.dist = 9; this.wo = 'welt'; this.innen = null;
    if (this.begleiter) this.begleiter.obj.position.set(x + 1, 0, z);
    SFX.tuer(); this.hudAktualisieren(); this.speichern();
    if (warPolizei && g?.geflohen) this.fluchtGeschafft();
    if (geklaut) { const n = this.korb.length; this.korb = []; this.korbAnzeigen(); sprechblase('🚨 ' + t('nicht_bezahlt', { n }), 5000); setTimeout(() => this.regelGebrochen(4, true), 1200); }
  }
  // ---------- Supermarkt: Korb + Kasse (Regel 4) ----------
  inDenKorb(a) { this.korb.push(a); SFX.klick(); toast('🧺 ' + t('im_korb', { x: tn(a.name) }), 1800); if (this.korb.length === 1) sprechblase('🧺 ' + t('korb_tipp'), 6000); this.korbAnzeigen(); }
  korbAnzeigen() { const n = this.korb.length, sum = this.korb.reduce((x, a) => x + a.preis, 0); $('korb-chip').hidden = !n; $('korb-text').textContent = n ? `${n} · ${geld(sum)}` : ''; }
  bezahlen() {
    const st = this.stand, sum = this.korb.reduce((x, a) => x + a.preis, 0); if (!this.korb.length) { toast('🧺 ' + t('korb_leer'), 2000); return; }
    if (st.geld < sum) { SFX.fehler(); sprich('nicht_genug'); toast(t('nicht_genug', { x: geld(st.geld) }), 3200); return; }
    st.geld -= sum; const n = this.korb.length; this.korb = []; this.korbAnzeigen(); SFX.kauf(); toast('✅ ' + t('bezahlt', { n, x: geld(sum) }), 3000); sprich(null, t('bezahlt', { n, x: geld(sum) })); this.hudAktualisieren(); this.speichern();
  }
  hausKaufen(o) {
    const st = this.stand, preis = o.def.preis;
    panel(`${o.def.icon} ${tn(o.def.name)}`, [el('div', { style: 'font-size:90px;text-align:center' }, o.def.icon), el('div', { class: 'info-zeile', style: 'text-align:center' }, `${t('haus_kaufen')}: 🪙 ${geld(preis)}`), el('div', { id: 'haus-meldung' }),
      el('div', { class: 'knopf-reihe' }, knopf('✅ ' + t('kaufen'), () => {
        if (st.geld < preis) { SFX.fehler(); sprich('nicht_genug'); $('haus-meldung').replaceChildren(el('div', { class: 'meldung rot' }, t('nicht_genug', { x: geld(st.geld) }))); return; }
        st.geld -= preis; st.haeuser.push(o.id); SFX.kauf(); sprich('gekauft'); schliessePanel(); this.hudAktualisieren(); this.speichern(); this.betreten(o);
      }, 'gruen bank-gross'), knopf('🚪 ' + t('raus'), schliessePanel, 'rot bank-gross'))]);
  }
  kaufen(a, rabatt = null) {
    const st = this.stand;
    if (this.innenOrt?.id === 'supermarkt' && a.typ === 'essen' && !a.ausKorb) { this.inDenKorb(a); return; }
    if (a.typ === 'rakete' && this.rakete?.besitzt()) { toast('✅ ' + t('gekauft_schon')); return; }
    if ((a.typ === 'auto' && st.autos.some(x => x.id === a.id)) || (a.typ === 'kleid' && st.kleiderBesitz.includes(a.id))) { if (a.typ === 'kleid') this.anziehen(a, true); toast('✅ ' + t('gekauft_schon')); return; }
    if (st.geld < a.preis) { SFX.fehler(); sprich('nicht_genug'); toast(t('nicht_genug', { x: geld(st.geld) }), 3200); return; }
    // Lernen im Laden: zuerst ein Wort zum Laden → Rabatt (überspringen geht immer)
    if (rabatt === null && this.lernen && a.preis >= (CFG.lernBelohnung?.ladenAbPreis || 20) && this.innenOrt?.id) { this.lernen.ladenWort(this.innenOrt.id, a, r => this.kaufen(a, r || 0)); return; }
    st.geld -= a.preis - (rabatt || 0); SFX.kauf(); if (rabatt) toast('🏷️ −' + geld(rabatt), 2000);
    if (a.typ === 'auto') { st.autos.push({ id: a.id, art: a.art, farbe: a.farbe }); st.aktivAuto = st.autos.length - 1; this.stand.autoPos = null; this.autoNeu = true; }
    else if (a.typ === 'kleid') { st.kleiderBesitz.push(a.id); this.anziehen(a, true); }
    else if (a.typ === 'tier') { st.tiere.push({ art: a.art, farbe: a.farbe }); st.begleiter = st.tiere.length - 1; this.begleiterSetzen(); if (this.begleiter && this.wo === 'innen') { this.innen.scene.add(this.begleiter.obj); this.begleiter.obj.position.set(this.p.x + 1, 0, this.p.z); } }
    else if (a.typ === 'moebel') st.moebel.push({ art: a.art, farbe: a.farbe });
    else if (a.typ === 'spielzeug') st.sachen.push({ art: a.art, farbe: a.farbe });
    else if (a.typ === 'rakete') { st.rakete = true; this.rakete?.setzen(); sprechblase('🚀 ' + t('rakete_gekauft'), 6000); }
    if (a.typ === 'essen') { toast('😋 ' + t('essen_lecker')); } else { toast('🎉 ' + t('gekauft', { x: tn(a.name) })); sprich('gekauft'); }
    this.hudAktualisieren(); this.speichern();
  }
  umbauen() {
    const st = this.stand, stufen = CFG.laeden.eigenesHaus.stufen, n = stufen[st.hausStufe + 1];
    if (!n) { toast('🏰 ' + t('schon_schloss')); return; }
    if (st.geld < n.preis) { SFX.fehler(); sprich('nicht_genug'); toast(t('nicht_genug', { x: geld(st.geld) }), 3200); return; }
    st.geld -= n.preis; st.hausStufe++; SFX.wunsch(); sprich('umbau'); this.hausBauen(); this.speichern();
    const o = this.innenOrt; this.raus(); const h = this.meinHaus(); this.betreten({ ...o, x: h.x, z: h.z, nx: h.nx, nz: h.nz, eigen: true });
  }
  // ---------- Aktionsknopf je nach Ort ----------
  aktionBestimmen() {
    let a = null; const st = this.stand;
    if (this.wo === 'welt') {
      const pos = this.imAuto ? this.auto : this.p; const r = this.imAuto ? 7 : 3.2;
      for (const o of this.orte) if (Math.hypot(o.x - pos.x, o.z - pos.z) < r && (!o.def.versteckt || this.doppelSichtbar)) {
        const name = tn(o.def.name);
        a = o.haus && !st.haeuser.includes(o.id) ? { text: `${o.def.icon} ${t('haus_kaufen')}`, f: () => this.betreten(o) } : { text: `${o.def.icon} ${t('hinein')}: ${name}`, f: () => this.betreten(o) };
      }
      for (const s of CFG.spieler.spieler) if (s.id !== this.sp.id) { const fh = this.freundHaus(s); if (fh && Math.hypot(fh.x - pos.x, fh.z - pos.z) < r) a = { text: `🏠 ${t('hinein')}: ${t('haus_von', { name: this.spielerName(s) })}`, f: () => this.freundBesuchen(s, fh) }; if (a && this.freunde.has(s.id) && !this.besuchErlaubt?.[s.id]) a.text = `🔔 ${t('klingeln', { name: this.spielerName(s) })}`; }
      const h = this.meinHaus(); if (h && Math.hypot(h.x - pos.x, h.z - pos.z) < r) a = { text: `⭐ ${t('hinein')}: ${t('zuhause')}`, f: () => this.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }) };
      if (!this.imAuto && !a) { // Regel 1: fremde Autos und Polizeiautos nicht nehmen (der Knopf ist da – Ryan will, dass man es könnte)
        for (const pa of this.polizeiAutos || []) if (Math.hypot(pa.x - pos.x, pa.z - pos.z) < 3.6) a = { text: '🚓 ' + t('polizeiauto_nehmen'), f: () => this.regelGebrochen(1) };
        if (!a) for (const n of this.npc) if (n.auto && Math.hypot(n.obj.position.x - pos.x, n.obj.position.z - pos.z) < 3.2) { a = { text: '🚗 ' + t('fremdes_auto'), f: () => this.regelGebrochen(1) }; break; }
      }
      if (!a && !this.imAuto && this.lernen) { // Schild lesen: beim Laden stehen bleiben
        for (const o of this.orte) { const d = Math.hypot(o.x - pos.x, o.z - pos.z); if (d >= 3.2 && d < 9 && !o.def.versteckt && this.lernen.schildBereit(o)) { a = { text: `🪧 ${t('schild_lesen')}: ${tn(o.def.name)}`, f: () => this.lernen.schildLesen(o) }; break; } }
        const bu = this.lernen.buehne; if (bu && Math.hypot(bu.x - pos.x, bu.z - pos.z) < 3.5) a = { text: '🎤 ' + t('auf_die_buehne'), f: () => this.lernen.buehnePanel() };
      }
      if (!a && !this.imAuto) for (const n of this.passanten || []) if (n.frage && n.obj.visible && Math.hypot(n.obj.position.x - pos.x, n.obj.position.z - pos.z) < 2.6) { a = { text: '🙋 ' + t('passant_frage'), f: () => this.passantFrage(n) }; break; }
      if (!a && !this.imAuto) a = this.w7WeltAktion?.(pos) || a;
      if (!this.imAuto) { const pa = this.w7PlakatAktion?.(pos); if (pa) a = pa; }
      if (!a && this.rakete && !this.imAuto) a = this.rakete.aktion(pos); // Türen und Klingeln haben Vorrang
      if (this.pizzaNah?.()) a = { text: '🍕 ' + t('pizza_abgeben_kurz'), f: () => this.pizzaAbliefern() };
      if (this.geschichte?.aktion) a = this.geschichte.aktion(pos) || a;
    } else if (this.innen) {
      const pkt = this.innen.naechsterPunkt(this.p.x, this.p.z);
      if (pkt?.artikel) { const ar = pkt.artikel; const hat = (ar.typ === 'rakete' && this.rakete?.besitzt()) || (ar.typ === 'auto' && st.autos.some(x => x.id === ar.id)) || (ar.typ === 'kleid' && st.kleiderBesitz.includes(ar.id)); a = { text: hat ? `✅ ${tn(ar.name)}` : (this.innenOrt?.id === 'supermarkt' && ar.typ === 'essen') ? `🧺 ${t('in_den_korb')}: ${tn(ar.name)} · ${geld(ar.preis)}` : `🛒 ${t('kaufen')}: ${tn(ar.name)} · ${geld(ar.preis)}`, f: () => this.kaufen(ar) }; }
      else if (pkt?.bank) a = { text: '🏦 ' + t('bank_oeffnen'), f: () => bankPanel(st, CFG.bank, () => this.hudAktualisieren()) };
      else if (pkt?.kasse && this.innenOrt?.id === 'supermarkt') a = { text: '💳 ' + t('an_kasse_bezahlen', { x: geld(this.korb.reduce((x, a) => x + a.preis, 0)) }), f: () => this.bezahlen() };
      else if (pkt?.anzeige) a = { text: '📝 ' + t('anzeige_knopf'), f: () => this.anzeigePanel() };
      else if (pkt?.gefangener && !st.gefaengnis) { const pp = this.gefangenerPartner(); a = { text: '🔓 ' + (pp ? t('partner_leise_befreien', { name: this.spielerName(pp) }) : t('gefangenen_leise_befreien')), f: () => this.gefangenenBefreien(pkt.gefangener, pp) }; }
      else if (pkt?.zellenTuer && st.gefaengnis && !st.gefaengnis.geflohen) a = { text: '🔒 ' + t('zelle_knopf'), f: () => this.zellePanel() };
      else if (pkt?.schlafen) a = { text: '😴 ' + t('schlafen'), f: () => this.schlafen() };
      else if (pkt?.pizzaJob) a = { text: '🍕 ' + t('pizza_job'), f: () => this.pizzaPanel() };
      else if (pkt?.doppel && this.geschichte) a = this.geschichte.doppelAktion?.() || null;
      else if (pkt?.doppel) a = null;
      else if (pkt?.sitz) a = this.sitzAktion?.(pkt) || null; // Bauauftrag 8: Sitzen / Hinlegen
      else if (pkt?.w7 || pkt?.welt8) a = this.w7InnenAktion(pkt);
      else if (pkt?.umbau) { const n = CFG.laeden.eigenesHaus.stufen[st.hausStufe + 1]; a = n ? { text: `🔨 ${t('umbauen', { x: tn(n.name) })} · ${geld(n.preis)}`, f: () => this.umbauen() } : { text: '🏰 ' + t('schon_schloss'), f: () => {} }; }
    }
    if (this.wo === 'innen' && this.innen && this.geschichte) { const ga = this.geschichte.innenAktion(this.innen.naechsterPunkt(this.p.x, this.p.z)); if (ga) a = ga; }
    this.aktion = a; setzeKnopf('k-aktion', a?.text, !!a);
    // Auto-Knopf
    let autoText = null;
    if (this.wo === 'welt') {
      if (this.imAuto) autoText = '🚶 ' + t('aussteigen');
      else if (this.auto && Math.hypot(this.auto.x - this.p.x, this.auto.z - this.p.z) < 4.5) autoText = '🚗 ' + t('einsteigen');
      else if (st.autos.length) autoText = '🚗 ' + t('auto_holen');
    }
    setzeKnopf('k-auto', autoText, !!autoText);
  }
  hudAktualisieren() {
    const st = this.stand; $('geld').textContent = geld(st.geld); $('konto').textContent = geld(st.konto) + (st.anlagen.length ? ' ⏳' : ''); $('bank-chip').hidden = !(st.konto || st.anlagen.length);
    $('spieler-chip').innerHTML = ''; $('spieler-chip').append(el('span', { class: 'punkt', style: `background:${this.sp.farbe}` }), this.sp.name);
    $('k-raus').hidden = this.wo !== 'innen' || !!(st.gefaengnis && !st.gefaengnis.geflohen);
    if (this.meinSchild) this.meinSchild.visible = this.wo === 'welt'; // drinnen ist die Kamera zu nah
    $('k-springen').firstElementChild.textContent = this.imAuto ? t('hupen') : t('springen');
    const ap = $('k-autopilot'); ap.hidden = !(this.imAuto && this.navi?.route); ap.textContent = this.autopilot ? '🙌 ' + t('autopilot_aus') : '🤖 ' + t('autopilot');
  }
  // ---------- Bewegung ----------
  zuFuss(dt) {
    const e = this.eingabe, p = this.p; const frei = this.wo === 'welt' ? (x, z) => this.stadt.frei(x, z) : (x, z) => this.innen.frei(x, z);
    const fx = Math.sin(this.kam.yaw), fz = Math.cos(this.kam.yaw);
    let mx = fx * e.y - fz * e.x, mz = fz * e.y + fx * e.x; // vorwärts + rechts (relativ zur Kamera)
    const l = Math.hypot(mx, mz); const B = CFG.bewegung; const leise = this.leise && this.wo === 'innen';
    // Rennen: Stick ganz drücken = rennen; nach 1 s Vollgas noch schneller (Sprint, Bauauftrag 4). Drinnen gemütlich, leise = langsam.
    this.rennT = l > 0.9 && this.wo === 'welt' && !leise ? (this.rennT || 0) + dt : 0;
    const vmax = leise ? 2 : this.wo === 'welt' ? B.laufen + Math.min(1, Math.max(0, this.rennT - 1) / 1.5) * Math.max(0, (B.sprint || B.laufen) - B.laufen) : B.laufenInnen;
    const tempo = Math.min(1, l) * vmax;
    if (l > 0.05) {
      mx /= l; mz /= l; const nx = p.x + mx * tempo * dt, nz = p.z + mz * tempo * dt; const R = 0.35;
      const ok = (x, z) => frei(x + R, z) && frei(x - R, z) && frei(x, z + R) && frei(x, z - R);
      const vx = p.x, vz = p.z;
      if (ok(nx, nz)) { p.x = nx; p.z = nz; } else if (ok(nx, p.z)) p.x = nx; else if (ok(p.x, nz)) p.z = nz;
      else if (!ok(p.x, p.z) && frei(nx, nz)) { p.x = nx; p.z = nz; } // schon eingeklemmt: Herausgehen immer erlauben
      // Eingeklemmt (in keine Richtung frei) und man drückt weiter: nach 1 Sekunde automatisch befreien
      if (this.wo === 'welt' && l > 0.5 && Math.hypot(p.x - vx, p.z - vz) < 0.002) {
        this.steckZeit = (this.steckZeit || 0) + dt;
        if (this.steckZeit > 1) { let raus = false; for (let k = 0; k < 8 && !raus; k++) { const w = k * Math.PI / 4; raus = ok(p.x + Math.sin(w) * 0.5, p.z + Math.cos(w) * 0.5); } this.steckZeit = 0; if (!raus) this.befreien(true); }
      } else this.steckZeit = 0;
      p.rot += winkelDiff(p.rot, Math.atan2(mx, mz)) * Math.min(1, dt * 12);
    }
    p.vy -= 18 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vy = 0;
    p.tempo = l > 0.05 ? tempo : 0;
    this.fig.group.position.set(p.x, p.y, p.z); this.fig.group.rotation.y = p.rot; this.fig.update(dt, p.tempo, p.y > 0.05);
    if (this.wo === 'innen' && this.innen.amAusgang(p.x, p.z)) this.raus();
  }
  fahren(dt) {
    const a = this.auto, e = this.eingabe; let gas = e.y, lenk = e.x;
    if (this.autopilot && this.navi.route) {
      if (Math.abs(e.x) > 0.5 || e.y < -0.5) { this.autopilot = false; this.hudAktualisieren(); }
      else { const z = this.navi.vorausPunkt(a.x, a.z, 9); if (z) { const dw = winkelDiff(a.rot, Math.atan2(z.x - a.x, z.z - a.z)); lenk = THREE.MathUtils.clamp(-dw * 2.2, -1, 1); const soll = Math.abs(dw) > 0.6 ? 4 : 9; gas = a.v < soll ? 0.8 : 0;
        if (Math.abs(a.v) < 1) { a.steck = (a.steck || 0) + dt; if (a.steck > 0.8) { a.steck = 0; this.aufRouteSetzen(a); } } else a.steck = 0; } }
    }
    const max = (CFG.polizei?.hoechstTempoKmh || 100) / 3.6, rueck = -5;
    if (gas > 0.05) a.v += gas * (a.v < 0 ? 14 : CFG.bewegung.autoBeschleunigung * (a.v > 40 ? 0.7 : 1)) * dt; else if (gas < -0.05) a.v += gas * (a.v > 0 ? 14 : 4) * dt; else a.v *= Math.max(0, 1 - 1.6 * dt);
    a.v = THREE.MathUtils.clamp(a.v, rueck, max);
    const lenkKraft = Math.min(1, Math.abs(a.v) / 4) * Math.sign(a.v);
    a.lenk = lerp(a.lenk, lenk, Math.min(1, dt * 8)); a.rot -= a.lenk * 1.5 * lenkKraft * dt;
    const nx = a.x + Math.sin(a.rot) * a.v * dt, nz = a.z + Math.cos(a.rot) * a.v * dt;
    let npcHit = false; for (const n of this.npc) if (Math.hypot(n.obj.position.x - nx, n.obj.position.z - nz) < (n.auto ? 3.2 : 1.6)) { npcHit = true; break; }
    if (!npcHit && this.autoPasst(nx, nz, a.rot)) { a.x = nx; a.z = nz; }
    else if (!npcHit && this.autoPasst(nx, a.z, a.rot)) { a.x = nx; a.v *= 0.9; }
    else if (!npcHit && this.autoPasst(a.x, nz, a.rot)) { a.z = nz; a.v *= 0.9; }
    else { if (Math.abs(a.v) > 3) SFX.bums(); a.v = -a.v * 0.15; }
    if (!this.autopilot && Math.abs(gas) > 0.4 && Math.abs(a.v) < 0.6) {
      a.klemm = (a.klemm || 0) + dt;
      if (a.klemm > 2) { a.klemm = 0; const v = 1.2, vor = this.autoPasst(a.x + Math.sin(a.rot) * v, a.z + Math.cos(a.rot) * v, a.rot), zur = this.autoPasst(a.x - Math.sin(a.rot) * v, a.z - Math.cos(a.rot) * v, a.rot);
        const drehbar = this.autoPasst(a.x, a.z, a.rot + 0.4) || this.autoPasst(a.x, a.z, a.rot - 0.4);
        if (!vor && !zur && !drehbar) this.befreien(true); }
    } else a.klemm = 0;
    a.obj.position.set(a.x, 0, a.z); a.obj.rotation.y = a.rot;
    a.obj.userData.body.rotation.z = -a.lenk * Math.min(1, Math.abs(a.v) / 10) * 0.04; a.obj.userData.body.rotation.x = -THREE.MathUtils.clamp(gas, -1, 1) * 0.015;
    a.obj.userData.raeder.forEach((r, i) => { r.rotation.x += a.v * dt / 0.35; if (i < 2) r.rotation.y = -a.lenk * 0.4; });
    this.p.x = a.x; this.p.z = a.z; this.p.rot = a.rot; this.fig.group.position.set(a.x, 0, a.z);
    motorTon(true, a.v);
  }
  // Autopilot steckt fest: Auto ein Stück weiter vorne auf die Route stellen (kinderfreundlich, kein Schaden)
  aufRouteSetzen(a) {
    for (const d of [5, 9, 14, 20, 28, 38, 50, 65, 80, 100]) {
      const q = this.navi.vorausPunkt(a.x, a.z, d), q2 = this.navi.vorausPunkt(a.x, a.z, d + 3); if (!q || !q2) continue;
      const rot = Math.atan2(q2.x - q.x, q2.z - q.z), rx = -Math.cos(rot), rz = Math.sin(rot);
      for (const o of [0, 1.5, -1.5, 3, -3]) { const x = q.x + rx * o, z = q.z + rz * o; if (this.autoPasst(x, z, rot)) { a.x = x; a.z = z; a.rot = rot; a.v = 2; return true; } }
    }
    return false;
  }
  kameraUpdate(dt) {
    const e = this.eingabe, k = this.kam;
    k.yaw -= e.kamDx * 0.006; k.pitch = THREE.MathUtils.clamp(k.pitch + e.kamDy * 0.004, 0.1, 1.2); k.dist = THREE.MathUtils.clamp(k.dist + e.zoom, 4, this.wo === 'welt' ? 30 : 10);
    if (this.imAuto && Math.abs(this.auto.v) > 1) k.yaw += winkelDiff(k.yaw, this.auto.rot) * Math.min(1, dt * 2.5);
    else if (!this.imAuto && Math.abs(e.y) > 0.3 && Math.abs(e.x) < 0.3 && this.wo === 'welt') k.yaw += winkelDiff(k.yaw, this.p.rot) * Math.min(1, dt * 1.2);
    const ziel = new THREE.Vector3(this.p.x, (this.imAuto ? 1.6 : 1.7) + (this.imAuto ? 0 : this.p.y * 0.5), this.p.z);
    let dist = k.dist * (this.imAuto ? 1.25 : 1);
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    const cp = Math.cos(k.pitch), spch = Math.sin(k.pitch);
    if (this.wo === 'welt') { for (let d = 1.5; d < dist; d += 0.5) { const x = ziel.x - fx * cp * d, z = ziel.z - fz * cp * d, y = ziel.y + spch * d; const zl = this.stadt.zelle(x, z); if (zl === 1 && y < 14) { dist = Math.max(2.5, d - 0.5); break; } } }
    let cx = ziel.x - fx * cp * dist, cz = ziel.z - fz * cp * dist, cy = ziel.y + spch * dist;
    if (this.wo === 'innen') { const W = this.innen.W / 2 - 0.6, D = this.innen.D / 2 - 0.6; cx = THREE.MathUtils.clamp(cx, -W, W); cz = THREE.MathUtils.clamp(cz, -D, D); const hd = Math.hypot(cx - ziel.x, cz - ziel.z); cy = Math.min(cy, 4.6, ziel.y + 0.6 + hd * 0.55); }
    const kp = this.kamera.position; const glatt = dt >= 1 ? 1 : Math.min(1, dt * 10);
    kp.set(lerp(kp.x, cx, glatt), lerp(kp.y, cy, glatt), lerp(kp.z, cz, glatt)); this.kamera.lookAt(ziel);
  }
  // ---------- Mehrspieler ----------
  netzDaten(von, d) {
    if (d.typ === 'geschichte') { this.geschichte?.netz(von, d); return; }
    if (d.typ === 'klingel') { if (d.an !== this.sp.id) return; SFX.klick?.(); panel('🔔 ' + t('klingelt', { name: d.name || von }), el('div', { class: 'knopf-reihe' }, knopf('🚪 ' + t('reinlassen'), () => { schliessePanel(); this.netz.senden({ typ: 'klingel_ok', an: von }); }, 'gruen'), knopf(t('spaeter_n'), () => { schliessePanel(); this.netz.senden({ typ: 'klingel_nein', an: von }); }))); sprechblase(t('klingelt', { name: d.name || von }), 4000); return; }
    if (d.typ === 'klingel_ok') { if (d.an === this.sp.id && this.klingelRein) { const f = this.klingelRein; this.klingelRein = null; if (this.wo === 'welt') f(); } return; }
    if (d.typ === 'klingel_nein') { if (d.an === this.sp.id) { clearTimeout(this.klingelT); this.klingelRein = null; const vs = CFG.spieler.spieler.find(x => x.id === von); toast(t('besuch_nein', { name: vs ? this.spielerName(vs) : von }), 2500); } return; }
    if (d.typ === 'befreit') { if (d.an === this.sp.id) { const vs = CFG.spieler.spieler.find(x => x.id === von); const n = vs ? this.spielerName(vs) : von; if (this.geschichte?.s?.schritt === 'gefaengnis') this.geschichte.s = { ...this.geschichte.s, schritt: 'frei', fertig: true }; this.freilassen('🎉 ' + t(d.wie === 'leise' ? 'du_leise_befreit' : 'du_befreit', { name: n })); } return; }
    const s = CFG.spieler.spieler.find(x => x.id === von); if (!s) return;
    let f = this.freunde.get(von);
    if (!f) { const fig = figur({ shirt: s.jacke || s.farbe, haare: s.haare, haut: s.haut }); fig.schild = this.namensSchild(fig.group, d.name || s.name, s.farbe); this.welt.add(fig.group); f = { fig, name: s.name, farbe: s.farbe, auto: null, autoKey: '' }; this.freunde.set(von, f); sprich('freund_da'); toast('👋 ' + t('freund_online', { name: s.name })); }
    f.daten = d; f.zuletzt = performance.now();
    if (d.name && f.name !== d.name) { f.name = d.name; f.fig.schild.material.map = schildTextur(d.name, '', s.farbe, '#fff', 320); }
    if (d.kl) f.fig.setKleider(d.kl);
    if (!!d.fg !== f.fig.maedchen) f.fig.setMaedchen(!!d.fg);
    if ((this.freundStufe ||= {})[von] !== d.haus) { this.freundStufe[von] = d.haus || 0; this.stadt.setzeHaus(s.haus, d.haus || 0, t('haus_von', { name: s.name }), s.farbe); }
    const key = d.auto ? d.auto.art + d.auto.farbe : ''; // Bauauftrag 5: auch das geparkte Auto des anderen ist zu sehen
    if (key !== f.autoKey) { if (f.auto) this.welt.remove(f.auto); f.auto = key ? autoModell(d.auto.art, d.auto.farbe) : null; if (f.auto) this.welt.add(f.auto); f.autoKey = key; }
  }
  netzStatus() {
    const v = this.netz.verbunden(); const chip = $('freund-chip');
    chip.hidden = !v.length; chip.textContent = '👫 ' + v.map(id => { const s = CFG.spieler.spieler.find(x => x.id === id); return s ? this.spielerName(s) : id; }).join(', ');
    for (const [id, f] of this.freunde) if (!v.includes(id)) { f.fig.group.parent?.remove(f.fig.group); if (f.auto) this.welt.remove(f.auto); this.freunde.delete(id); }
  }
  freundeUpdate(dt) {
    for (const f of this.freunde.values()) {
      const d = f.daten; if (!d) continue;
      // Bauauftrag 5: drinnen sehen sich beide, wenn sie im selben Raum (Haus, Wohnung, Palast, Laden) sind
      const drinnen = this.wo === 'innen' && d.ort === 'innen' && d.ik && d.ik === this.raumKey() && this.innen?.scene;
      const zielSzene = drinnen ? this.innen.scene : this.welt;
      if (f.fig.group.parent !== zielSzene) { f.fig.group.parent?.remove(f.fig.group); zielSzene.add(f.fig.group); f.fig.group.position.set(d.x, d.y || 0, d.z); if (drinnen) toast('👫 ' + t('drinnen_freund', { name: f.name }), 2200); }
      const sichtbar = d.ort === 'welt' && this.wo === 'welt' || drinnen;
      if (f.auto && !d.imAuto && d.auto) { f.auto.visible = d.ort === 'welt' || this.wo === 'welt'; f.auto.position.set(d.auto.x ?? f.auto.position.x, 0, d.auto.z ?? f.auto.position.z); f.auto.rotation.y = d.auto.rot ?? f.auto.rotation.y; }
      const o = f.auto && d.imAuto ? f.auto : f.fig.group; f.fig.group.visible = sichtbar && !d.imAuto; if (f.auto && d.imAuto) f.auto.visible = sichtbar;
      const k = Math.min(1, dt * 8); o.position.x = lerp(o.position.x, d.x, k); o.position.z = lerp(o.position.z, d.z, k); o.position.y = d.imAuto ? 0 : lerp(o.position.y, d.y || 0, k);
      o.rotation.y += winkelDiff(o.rotation.y, d.rot) * k;
      if (!d.imAuto) f.fig.update(dt, d.tempo || 0, (d.y || 0) > 0.05);
    }
  }
  // ---------- Hauptschleife ----------
  frame() {
    const echt = Math.min(0.25, this.uhr.getDelta()); const st = this.stand;
    // feste Teilschritte: auch bei wenig Bildern pro Sekunde läuft das Spiel gleich schnell
    const schritte = Math.max(1, Math.ceil(echt / 0.034)); const dt = echt / schritte; this.zeit += echt;
    if (!document.hidden) { st.spielzeit += echt; if (!st.gefaengnis) st.tageszeit = (st.tageszeit + echt * 12 / ((st.tageszeit >= 6 && st.tageszeit < 18 ? CFG.bewegung.tagMinuten : CFG.bewegung.nachtMinuten) * 60)) % 24; }
    this.eingabe.frame();
    if (this.rakete?.aktiv) { this.rakete.frame(echt); this.eingabe.endFrame(); return; }
    if (this.bau?.aktiv) { this.bau.frame(echt); this.eingabe.endFrame(); return; }
    if (this.w7Modus?.(echt)) { this.eingabe.endFrame(); return; } // Bauauftrag 7: Tanz-Wettbewerb, Auto anschauen // Bauauftrag 6: Bau-Modus // Bauauftrag 6: Start, All, Landung
    const blockiert = panelOffen() || !$('karte').hidden || !!this.film;
    if (blockiert) { this.eingabe.x = this.eingabe.y = 0; }
    // Tastatur-Kürzel
    const e = this.eingabe;
    if (e.taste('Space')) this.springen();
    if (e.taste('KeyE') || e.taste('Enter')) { if (this.aktion) this.aktion.f(); }
    if (e.taste('KeyF')) this.autoKnopf();
    if (e.taste('KeyG')) $('karte').hidden ? this.gpsOeffnen() : this.karte.schliesse();
    if (e.taste('KeyH')) this.rayanPanel();
    if (e.taste('KeyM')) this.wunsch();
    if (e.taste('KeyI')) this.tasche();
    if (e.taste('Escape')) { if (!$('karte').hidden) this.karte.schliesse(); else if (panelOffen()) schliessePanel(); else this.raus(); }
    if (this.autoNeu && this.wo === 'welt') { this.autoNeu = false; this.autoSetzen(null); }
    if (this.wo === 'welt') {
      for (let i = 0; i < schritte && this.wo === 'welt'; i++) {
        if (this.imAuto) this.fahren(dt); else this.zuFuss(dt);
        this.verkehrUpdate(dt); this.begleiterUpdate(dt);
      }
      if (!this.imAuto) motorTon(false, 0);
      if (this.wo !== 'welt') { this.kameraUpdate(echt); this.renderer.render(this.innen.scene, this.kamera); e.endFrame(); return; }
      if (this.auto && !this.imAuto) { this.auto.obj.position.set(this.auto.x, 0, this.auto.z); }
      this.naviUpdate(); this.adminDingeUpdate?.(echt); this.wacheDraussenUpdate?.(echt); this.verkehrsRegeln(echt); this.gesuchtUpdate(echt); this.pizzaUpdate(echt); this.geschichte?.update?.(echt); this.bloecke?.update(echt); this.ballone?.update(echt); this.leben?.update(echt); this.w7Welt?.(echt);
      if ((this.sichtT = (this.sichtT || 0) + echt) > 0.5) { this.sichtT = 0; const k = this.kamera.position; this.stadt.sicht(k.x, k.z, this.welt.fog.far + 20); }
      $('gesucht-chip').hidden = !this.stand.gesucht;
      // Münzen
      const r = this.imAuto ? 3.2 : 1.8;
      for (const c of this.muenzen) { if (!c.aktiv) continue; c.m.rotation.y += dt * 3; c.m.position.y = 1 + Math.sin(this.zeit * 3 + c.x) * 0.15;
        if (Math.abs(c.x - this.p.x) < r && Math.abs(c.z - this.p.z) < r && this.p.y < 2.5) { c.aktiv = false; c.m.visible = false; st.geld += CFG.bank.muenzeWert; st.gesammelt++; SFX.muenze(); toast(t('muenze', { x: CFG.bank.muenzeWert }), 900); this.hudAktualisieren(); this.lernen?.muenze(); setTimeout(() => this.muenzeVerteilen(c), 60000); } }
      for (const o of this.orte) o.ring.material.opacity = 0.5 + Math.sin(this.zeit * 4) * 0.3;
      this.stadt.update(echt, this.zeit); this.freundeUpdate(echt); this.tagNacht();
    } else {
      for (let i = 0; i < schritte && this.wo === 'innen'; i++) { this.zuFuss(dt); this.begleiterUpdate(dt); }
      motorTon(false, 0); if (this.wo === 'innen') { this.innen.update(echt, this.zeit, this.kamera); this.w7Innen?.(echt); this.adminDingeUpdate?.(echt); this.polizeistationUpdate(); this.freundeUpdate(echt); } // Bauauftrag 5: Freunde auch drinnen
    }
    this.gefaengnisUpdate(echt);
    { const inPol = this.wo === 'innen' && this.innenOrt?.id === 'polizei'; const lb = $('leise-knopf'); if (lb.hidden === inPol) { lb.hidden = !inPol; if (!inPol) this.leise = false; this.leiseAnzeigen(); } }
    { const sk = $('k-streiten'); const zeigen = !!CFG.streit && !this.film && ((this.stand.gefaengnis && !this.stand.gefaengnis.geflohen) || this.polizei.aktiv?.()); if (sk.hidden === zeigen) sk.hidden = !zeigen; }
    if ((this.miniT = (this.miniT || 0) + echt) > 0.2 && this.wo === 'welt') { this.miniT = 0; this.minikarteZeichnen(); } $('minikarte').hidden = this.wo !== 'welt';
    { const aus = reifen(st, CFG.bank); if (aus) { SFX.muenze(); sprich(null, t('bank_ausgezahlt', { x: geld(aus) })); toast('🏦 ' + t('bank_ausgezahlt', { x: geld(aus) }), 4000); this.hudAktualisieren(); this.speichern(); } }
    if ((this.hudT = (this.hudT || 0) + echt) > 0.25) { this.hudT = 0; this.hudAktualisieren(); this.aktionBestimmen(); const h = Math.floor(st.tageszeit), m = Math.floor((st.tageszeit - h) * 60); $('uhr').textContent = `${h}:${String(m).padStart(2, '0')}`; }
    // Netz: Position senden
    if ((this.netzT = (this.netzT || 0) + echt) > 0.12 && this.netz.verbunden().length) { this.netzT = 0; const k = st.kleider; const kat = CFG.laeden.laeden.flatMap(l => l.artikel); const fa = id => kat.find(a => a.id === id);
      this.netz.senden({ fg: this.istMaedchen() ? 1 : 0, gf: !!(st.gefaengnis && !st.gefaengnis.geflohen), io: this.wo === 'innen' ? this.innenOrt?.id : null, name: this.spielerName(this.sp), mb: st.moebel.slice(0, 20), x: this.p.x, z: this.p.z, y: this.p.y, rot: this.p.rot, tempo: this.p.tempo, ort: this.wo, imAuto: this.imAuto, auto: this.auto ? { art: this.auto.art, farbe: this.auto.farbe, x: Math.round(this.auto.x * 10) / 10, z: Math.round(this.auto.z * 10) / 10, rot: Math.round(this.auto.rot * 100) / 100 } : null, ik: this.raumKey(), haus: st.hausStufe,
        kl: { shirt: k.shirt ? (fa(k.shirt)?.farbe || k.shirt) : (this.sp.jacke || this.sp.farbe), hose: k.hose ? (fa(k.hose)?.farbe || k.hose) : '#22262e', hut: k.hut ? (fa(k.hut)?.art || k.hut) : null, hutFarbe: k.hutFarbe, brille: k.brille } }); }
    this.kameraUpdate(echt);
    this.renderer.render(this.wo === 'welt' ? this.welt : this.innen.scene, this.kamera);
    e.endFrame();
  }
  speichern() {
    if (!this.stand) return; const st = this.stand;
    if (this.wo === 'welt') st.pos = { x: this.p.x, z: this.p.z, rot: this.p.rot }; else if (this.aussenPos) st.pos = { ...this.aussenPos };
    if (this.auto && !this.imAuto) st.autoPos = { x: this.auto.x, z: this.auto.z, rot: this.auto.rot }; else if (this.auto) st.autoPos = { x: this.auto.x, z: this.auto.z, rot: this.auto.rot };
    speichereStand(this.sp.id, st);
  }
}

regelnEinbauen(Spiel, CFG); pizzaEinbauen(Spiel, CFG); rayanEinbauen(Spiel, CFG, E); tuerEinbauen(Spiel, CFG); wuensche7Einbauen(Spiel, CFG, E); bauauftrag8Einbauen(Spiel, CFG, E); ba8bEinbauen(Spiel, CFG, E); wache8Einbauen(Spiel); telefon8Einbauen(Spiel, CFG, E); malen8Einbauen(Spiel, CFG); haus8Einbauen(Spiel, CFG); atelier8Einbauen(Spiel, CFG); spiele8Einbauen(Spiel, CFG); wunsch8Einbauen(Spiel, CFG); kamera8Einbauen(Spiel); lernwelt8Einbauen(Spiel, CFG); ba9Einbauen(Spiel, CFG); ba9bEinbauen(Spiel, CFG); ba10Einbauen(Spiel, CFG); ba10bEinbauen(Spiel, CFG); ba12Einbauen(Spiel, CFG); ba12bEinbauen(Spiel, CFG); ba12cEinbauen(Spiel, CFG); ba12kEinbauen(Spiel); ba12dEinbauen(Spiel, CFG, E); ba12eEinbauen(Spiel, CFG); ba12gEinbauen(Spiel); ba12hEinbauen(Spiel, CFG); ba12iEinbauen(Spiel, CFG); ba12jEinbauen(Spiel, CFG);

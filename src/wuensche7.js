// Bauauftrag 7 Teil C: Wünsche von Ryan und Adam.
// Admin-Knopf, Computer im Haus, Bauklotz-Rakete auf die leere Wache, Berufe (Polizei, Helfer, Hacker, Autoverkäufer, Pizza-Fahrer),
// edle Häuser, Bauen und Graben in der Stadt, Löcher, Einbruchschutz in der Nacht, Tanz-Wettbewerb, Shop-Hochhaus mit 100 Stockwerken,
// Plakate abreiben, perfekte Möbel im Dorf-Stil. Niemand wird verletzt, keine echten Marken, alles geht ohne Internet.
import * as THREE from '../vendor/three.module.min.js';
import { t, tn, geld, getLang } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sirene } from './sound.js';
import { figur, mat, auto as autoModell } from './models.js';
import { schildTextur } from './textures.js';
import { erkenne } from './wish.js';
import { hoere, kannHoeren } from './ki.js';
import { blockMaterial } from './bauwelt.js';
import { TX7 } from './texte7c.js';

const tx = (k, v) => { const L = TX7[getLang()] || TX7.de; let s = L[k] ?? TX7.de[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll('{' + a + '}', b); return s; };
export const BERUFE = [
  { id: 'polizei', icon: '👮' }, { id: 'helfer', icon: '🦺' }, { id: 'hacker', icon: '💻' }, { id: 'autoverkaeufer', icon: '🏎️' }, { id: 'pizza', icon: '🍕' }
];
// Fantasie-Autos (keine echten Marken)
export const EDEL_AUTOS = [
  { id: 'blitzfalke', name: 'Blitzfalke GT', art: 'supersport', farbe: '#e63946', kmh: 340, ps: 820 },
  { id: 'sternenpfeil', name: 'Sternenpfeil S', art: 'sportwagen', farbe: '#1d4ed8', kmh: 310, ps: 640 },
  { id: 'diamantkomet', name: 'Diamant-Komet', art: 'coolryan', farbe: '#e5e7eb', kmh: 360, ps: 900 },
  { id: 'nebelwolf', name: 'Nebelwolf RS', art: 'rennwagen', farbe: '#374151', kmh: 330, ps: 760 },
  { id: 'goldloewe', name: 'Goldlöwe X', art: 'supersport', farbe: '#d4a017', kmh: 350, ps: 880 },
  { id: 'polarblitz', name: 'Polarblitz', art: 'cabrio', farbe: '#a5f3fc', kmh: 290, ps: 520 },
  { id: 'rubinrakete', name: 'Rubin-Rakete', art: 'rennwagen', farbe: '#9b1c31', kmh: 345, ps: 840 },
  { id: 'mondgleiter', name: 'Mondgleiter', art: 'limousine', farbe: '#4b5563', kmh: 260, ps: 450 }
];
export const TAENZE = [
  { id: 'wackeln', icon: '🕺', preis: 0, punkte: 4 }, { id: 'roboter', icon: '🤖', preis: 50, punkte: 5 }, { id: 'welle', icon: '🌊', preis: 100, punkte: 6 },
  { id: 'huepfer', icon: '🦘', preis: 200, punkte: 6 }, { id: 'sitzdreh', icon: '🌀', preis: 400, punkte: 8 }, { id: 'propeller', icon: '🚁', preis: 600, punkte: 8 },
  { id: 'salto', icon: '🤸', preis: 900, punkte: 10 }, { id: 'sternsprung', icon: '🌟', preis: 1200, punkte: 10 }
];
const AUFTRAEGE = {
  polizei: [['pol_k1', 12], ['pol_k2', 10], ['pol_k3', 15], ['pol_g1', 100]],
  helfer: [['hel_k1', 12], ['hel_k2', 15], ['hel_k3', 10], ['hel_g1', 100]],
  hacker: [['hack_k1', 12], ['hack_k2', 15], ['hack_k3', 10], ['hack_g1', 100]]
};
const STOCKWERKE = 100;
const BLOCK = 1.5; // Stadt-Blöcke sind grösser als in der Bauwelt
const STADT_BLOECKE = ['gras', 'erde', 'stein', 'holz', 'laub', 'sand', 'schleim', 'bonbon', 'goldblock', 'regenbogen', 'diamanterz', 'golderz', 'wasser', 'lava', 'werkbank', 'portal1', 'portal2'];

export function wuensche7Einbauen(Spiel, CFG, E) {
  const P = Spiel.prototype;
  P.istRA = function () { return ['ryan', 'adam'].includes(this.sp?.id); };
  P.w7Edel = function (o) { return o.eigen ? this.istRA() : ['ryan', 'adam'].includes(o.freund?.id); };
  P.w7Start = function () {
    const st = this.stand; st.w7 ||= { auftrag: null, angebote: [], verkauft: 0, wachenRaketen: 0, fallen: null, gestohlen: [], bloecke: {}, loecher: {}, plakateNie: false };
    if (this.istRA()) st.beruf = 'alle';
    this.w7Hud();
    this.w7BloeckeZeichnen(); this.w7TurmBauen(); this.w7BeruehmtBauen();
    if (!st.beruf) setTimeout(() => { if (!panelOffen()) this.berufPanel(true); }, 6000);
  };
  // ---------- HUD: Admin (nur Ryan/Adam), Beruf, Bauen ----------
  P.w7Hud = function () {
    const leiste = $('k-mehr')?.parentElement; if (!leiste || $('k-admin')) return;
    if (this.istRA()) { const b = el('button', { class: 'rund-knopf admin-knopf', id: 'k-admin' }, el('span', { class: 'ico' }, '🛡️'), el('span', { class: 'lbl' }, tx('admin'))); b.onclick = () => this.adminPanel(); leiste.insertBefore(b, $('k-mehr')); }
    const chip = el('button', { class: 'beruf-chip', id: 'beruf-chip' }); chip.onclick = () => this.berufPanel(); document.getElementById('hud')?.append(chip);
    const ab = el('div', { class: 'auftrag-zeile', id: 'auftrag-zeile', hidden: true }); document.getElementById('hud')?.append(ab);
    this.w7Chip();
    // ⋯-Menü erweitern: Bauen in der Stadt, Tanz-Wettbewerb, Beruf wechseln
    if (this.bau && !this.bau._w7) { const alt = this.bau.mehrPanel.bind(this.bau); this.bau._w7 = true; this.bau.mehrPanel = () => { alt(); const r = el('div', { class: 'knopf-reihe' },
      knopf('🧱 ' + tx('stadt_bauen'), () => { schliessePanel(); this.stadtBauStart(); }, 'gruen'), knopf('💃 ' + tx('tanz_titel'), () => { schliessePanel(); this.tanzPanel(); }, 'blau'),
      knopf('💼 ' + tx('beruf_wechseln'), () => this.berufPanel(), ''), ...(this.w7HatBeruf('autoverkaeufer') ? [knopf('🏎️ ' + tx('autohandel'), () => this.autohandelPanel(), 'gelb')] : []));
      $('panel-inhalt').append(r); }; }
  };
  P.w7Chip = function () { const c = $('beruf-chip'); if (!c) return; const b = this.stand.beruf; c.textContent = b === 'alle' ? '💼 ' + tx('alle_berufe') : b ? `${BERUFE.find(x => x.id === b)?.icon} ${tx('b_' + b)}` : '💼 ' + tx('beruf_waehlen'); };
  P.w7HatBeruf = function (id) { return this.stand.beruf === 'alle' || this.stand.beruf === id; };

  // ---------- C9 Admin: sprechen → das Gewünschte erscheint (gratis, nur Ryan und Adam) ----------
  P.w7WunschHoeren = async function (ausgabe) {
    ausgabe.textContent = '👂 ' + tx('sprich_wunsch');
    const text = kannHoeren() ? await hoere(z => { ausgabe.textContent = '🗣️ ' + z; }) : '';
    return text;
  };
  P.w7Erkennen = function (text) { const r = erkenne(text || '', CFG.wuensche, getLang()); return r ? { d: r.ding, farbe: r.farbe?.hex || null } : null; };
  P.adminPanel = function () {
    if (!this.istRA()) return; const aus = el('div', { class: 'info-zeile', id: 'admin-aus', style: 'font-size:22px;min-height:2.6em' }, tx('admin_info'));
    const geben = (text) => { const r = this.w7Erkennen(text); if (!r) { aus.textContent = '🤔 ' + tx('nicht_erkannt'); sprich(null, tx('nicht_erkannt')); return; }
      const icon = this.wunschErfuellen(r.d, r.farbe); SFX.wunsch(); aus.textContent = `✨ ${icon} ${tn(r.d.name) || ''} – ${tx('erschienen')}`; sprich(null, tx('erschienen')); this.w7Funken?.(); this.adminZahl = (this.adminZahl || 0) + 1; };
    const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'admin-feld', dir: 'auto', placeholder: tx('admin_schreib') }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') geben(feld.value); });
    const mic = knopf('🎤 ' + tx('sprich'), async () => { const x = await this.w7WunschHoeren(aus); if (x) geben(x); else aus.textContent = tx('nicht_erkannt'); }, 'rot gross-mic'); mic.id = 'admin-mic';
    panel('🛡️ ' + tx('admin'), el('div', {}, el('div', { class: 'polizei-kopf' }, '🛡️'), aus, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => geben(feld.value), 'blau'))));
  };

  // ---------- C10 Computer im Haus (Ryan/Adam): Wunsch sagen, «1000 bezahlen» ----------
  P.computerPanel = function () {
    const st = this.stand, preis = 1000; const aus = el('div', { class: 'info-zeile', id: 'pc-aus', style: 'font-size:20px;min-height:2.4em' }, tx('pc_info'));
    const karte = el('div', { class: 'pc-karte', id: 'pc-karte' });
    const zeigen = (text) => { const r = this.w7Erkennen(text); karte.replaceChildren(); if (!r) { aus.textContent = '🤔 ' + tx('nicht_erkannt'); return; }
      aus.textContent = `🖥️ ${r.d.icon} ${tn(r.d.name) || ''}`;
      const b = knopf(`🪙 ${geld(preis)} ${tx('bezahlen')}`, () => { if (st.geld < preis) { toast(tx('zu_wenig')); return; } st.geld -= preis; const icon = this.wunschErfuellen(r.d, r.farbe); SFX.muenze(); karte.replaceChildren(el('div', { class: 'info-zeile' }, `✅ ${icon} ${tx('gekauft')}`)); this.hudAktualisieren(); }, 'gruen');
      b.id = 'pc-bezahlen'; if (st.geld < preis) { b.disabled = true; b.classList.add('aus'); } karte.append(el('div', { class: 'pc-ding' }, r.d.icon), b); };
    const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'pc-feld', dir: 'auto', placeholder: tx('admin_schreib') }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') zeigen(feld.value); });
    const mic = knopf('🎤 ' + tx('sprich'), async () => { const x = await this.w7WunschHoeren(aus); if (x) zeigen(x); }, 'gruen gross-mic');
    const extra = [];
    if (this.w7InAdamsHaus()) extra.push(knopf(`🚀 ${tx('wachen_rakete')} · 🪙 ${geld(5000)}`, () => { if (st.geld < 5000) { toast(tx('zu_wenig')); return; } st.geld -= 5000; st.w7.wachenRaketen++; SFX.wunsch(); toast('🚀 ' + tx('wachen_rakete_gekauft'), 3500); this.hudAktualisieren(); this.speichern(); }, 'rot'));
    if (this.w7HatBeruf('hacker')) extra.push(knopf('💻 ' + tx('hack_g1'), () => { schliessePanel(); this.hackenGross(); }, 'blau'));
    panel('🖥️ ' + tx('computer'), el('div', {}, el('div', { class: 'pc-schirm' }, '🖥️'), aus, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => zeigen(feld.value), 'blau')), karte, el('div', { class: 'knopf-reihe' }, ...extra)));
  };
  P.w7InAdamsHaus = function () { const o = this.innenOrt; return !!o && ((o.eigen && this.sp.id === 'adam') || o.freund?.id === 'adam'); };

  // ---------- C12 Berufe ----------
  P.berufPanel = function (start) {
    const st = this.stand;
    const reihe = el('div', { class: 'beruf-liste' }, ...BERUFE.map(b => { const k = knopf(`${b.icon} ${tx('b_' + b.id)}`, () => { if (st.beruf !== 'alle') st.beruf = b.id; this.w7Chip(); this.speichern(); schliessePanel(); toast(`${b.icon} ${tx('b_' + b.id)}`, 2500); this.berufLos(b.id); }, st.beruf === b.id ? 'blau' : ''); k.id = 'beruf-' + b.id; return k; }));
    panel('💼 ' + (start ? tx('beruf_waehlen') : tx('beruf_wechseln')), el('div', {}, el('div', { class: 'info-zeile' }, st.beruf === 'alle' ? tx('alle_info') : tx('beruf_info')), reihe));
  };
  P.berufLos = function (id) {
    if (id === 'pizza') { this.pizzaPanel?.(); return; }
    if (id === 'autoverkaeufer') { this.autohandelPanel(); return; }
    this.auftragNeu(id);
  };
  // Aufträge: hingehen, Knopf drücken, Lohn bekommen (klein 10–15, gross 100)
  P.auftragNeu = function (beruf, gross) {
    const st = this.stand, liste = AUFTRAEGE[beruf]; if (!liste) return;
    const wahl = gross ? liste[3] : liste[(Math.random() * 3) | 0]; const [key, lohn] = wahl;
    let ziel;
    if (key === 'hack_g1' || key === 'pol_g1') { const o = this.polizeiOrt?.(); ziel = o ? { x: o.x, z: o.z } : null; }
    if (!ziel) { const a = Math.random() * 6.28, r = 40 + Math.random() * 60; const f = this.freierPlatz(this.p.x + Math.cos(a) * r, this.p.z + Math.sin(a) * r); ziel = f ? { x: f.x, z: f.z } : { x: this.p.x + 20, z: this.p.z }; }
    st.w7.auftrag = { beruf, key, lohn, x: ziel.x, z: ziel.z }; this.w7AuftragMarker(); this.w7AuftragZeile();
    sprechblase(`${BERUFE.find(b => b.id === beruf)?.icon} ${tx(key)} (🪙 ${lohn})`, 6000); sprich(null, tx(key));
    if (this.wo === 'welt') this.navigiere?.({ x: ziel.x, z: ziel.z, name: tx(key), icon: '⭐' });
  };
  P.w7AuftragZeile = function () { const z = $('auftrag-zeile'), a = this.stand.w7?.auftrag; if (!z) return; z.hidden = !a; if (a) z.textContent = `${BERUFE.find(b => b.id === a.beruf)?.icon} ${tx(a.key)} · 🪙 ${a.lohn}`; };
  P.w7AuftragMarker = function () {
    if (this.w7Marker) { this.welt.remove(this.w7Marker); this.w7Marker = null; } const a = this.stand.w7?.auftrag; if (!a) return;
    const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 32), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: schildTextur(tx(a.key), BERUFE.find(b => b.id === a.beruf)?.icon || '⭐', '#b7791f'), transparent: true })); s.scale.set(5, 1.25, 1); s.position.y = 3.2; g.add(s);
    g.position.set(a.x, 0, a.z); this.welt.add(g); this.w7Marker = g;
  };
  P.auftragErledigen = function () {
    const st = this.stand, a = st.w7.auftrag; if (!a) return;
    if (a.key === 'hack_g1') { this.hackenGross(); return; }
    st.geld += a.lohn; st.w7.erledigt = (st.w7.erledigt || 0) + 1; SFX.muenze(); toast(`✅ ${tx(a.key)} · 🪙 +${a.lohn}`, 3000); sprich(null, tx('danke_' + a.beruf));
    st.w7.auftrag = null; this.w7AuftragMarker(); this.w7AuftragZeile(); this.hudAktualisieren(); this.speichern();
    setTimeout(() => { if (!st.w7.auftrag && (st.beruf === a.beruf || st.beruf === 'alle')) this.auftragNeu(a.beruf, Math.random() < 0.25); }, 4000);
  };

  // ---------- C13 Hacker: Polizei-Computer lustig stören (harmlos) ----------
  P.hackenGross = function () {
    const st = this.stand; if (!this.w7HatBeruf('hacker')) return;
    st.w7.hackerBis = Date.now() + 3 * 60000; st.w7.hacks = (st.w7.hacks || 0) + 1;
    const lohn = 100; st.geld += lohn; st.w7.auftrag = null; this.w7AuftragMarker(); this.w7AuftragZeile(); this.hudAktualisieren(); this.speichern();
    const bilder = ['🐱🎶', '🦄🌈', '🍕🍕🍕', '🐸💃', '🎈🎉'];
    const schirm = el('div', { class: 'pc-schirm hack', id: 'hack-schirm' }, bilder[0]); let i = 0; const uhr = setInterval(() => { if (!schirm.isConnected) return clearInterval(uhr); schirm.textContent = bilder[++i % bilder.length]; }, 500);
    panel('💻 ' + tx('hack_g1'), el('div', {}, schirm, el('div', { class: 'info-zeile' }, tx('hack_lustig')), el('div', { class: 'info-zeile' }, `🪙 +${lohn}`)));
    SFX.wunsch(); sprich(null, tx('hack_lustig'));
    setTimeout(() => { sprechblase('👮 ' + tx('pol_sucht_hacker'), 7000); sprich(null, tx('pol_sucht_hacker')); }, 4500);
    this.hackerTuerBald = Math.random() < 0.5;
  };
  // In der Wache wird der Hacker nicht erkannt; Polizei-Bildschirme zeigen Katzen-Musik
  P.w7HackerAktiv = function () { return (this.stand.w7?.hackerBis || 0) > Date.now(); };

  // ---------- C14 Autoverkäufer (Adam) ----------
  P.autohandelPanel = function () {
    const st = this.stand, ang = st.w7.angebote;
    const liste = el('div', { class: 'auto-liste' }, ...EDEL_AUTOS.map(a => { const imAng = ang.find(x => x.id === a.id);
      return el('div', { class: 'auto-karte', id: 'auto-' + a.id }, el('div', { class: 'auto-farbe', style: `background:${a.farbe}` }), el('b', {}, a.name), el('div', {}, `${a.kmh} km/h · ${a.ps} PS`),
        imAng ? el('div', { class: 'info-zeile' }, `🏷️ ${geld(imAng.preis)}`) : el('div', { class: 'knopf-reihe' },
          knopf('🔍 ' + tx('anschauen'), () => { schliessePanel(); this.autoAnschauen(a); }, 'blau'), knopf('🏎️ ' + tx('probefahrt'), () => { schliessePanel(); this.probefahrt(a); }, 'gruen'))); }));
    panel('🏎️ ' + tx('autohandel'), el('div', {}, el('div', { class: 'info-zeile' }, tx('autohandel_info', { n: ang.length, v: st.w7.verkauft || 0 })), liste));
  };
  // Realistisch anschauen: drehende Ausstellung mit Licht, wischen dreht das Auto
  P.autoAnschauen = function (a) {
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#1b1f27');
    sc.add(new THREE.HemisphereLight('#ffffff', '#30343c', 1.2)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(4, 8, 5); sc.add(l); const l2 = new THREE.PointLight('#9ad0ff', 30, 20); l2.position.set(-4, 3, -3); sc.add(l2);
    const boden = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.2, 48), new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.6, roughness: 0.25 })); boden.position.y = -0.1; sc.add(boden);
    const m = autoModell(a.art, a.farbe); sc.add(m);
    const k = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
    this.ansicht = { sc, m, k, a, w: 0.6, h: 0.35, t: 0 };
    const hud = el('div', { class: 'ansicht-hud', id: 'ansicht-hud' }, el('div', { class: 'ansicht-titel' }, `${a.name} · ${a.kmh} km/h · ${a.ps} PS`),
      el('div', { class: 'knopf-reihe' }, knopf('🏎️ ' + tx('probefahrt'), () => { this.ansichtZu(); this.probefahrt(a); }, 'gruen'), knopf('✕ ' + tx('zurueck'), () => { this.ansichtZu(); this.autohandelPanel(); }, 'rot')));
    document.body.append(hud);
  };
  P.ansichtZu = function () { this.ansicht = null; $('ansicht-hud')?.remove(); };
  P.probefahrt = function (a) {
    const st = this.stand; if (this.wo !== 'welt') { toast(tx('nur_draussen')); return; }
    st.autos.push({ id: 'probe_' + a.id, art: a.art, farbe: a.farbe, probe: true }); st.aktivAuto = st.autos.length - 1; this.autoSetzen(null);
    this.probe = { a, bis: Date.now() + 45000 }; sprechblase('🏎️ ' + tx('probe_los', { x: a.name }), 5000); sprich(null, tx('probe_los', { x: a.name }));
  };
  P.probeEnde = function () {
    const st = this.stand, pr = this.probe; if (!pr) return; this.probe = null;
    if (this.imAuto) this.aussteigen?.();
    const i = st.autos.findIndex(x => x.probe); if (i >= 0) { st.autos.splice(i, 1); st.aktivAuto = Math.max(0, st.autos.length - 1); if (this.auto) { this.welt.remove(this.auto.obj); this.auto = null; } if (st.autos.length) this.autoSetzen(null); }
    const a = pr.a; let preis = Math.min(1000, Math.round(a.ps / 1.0 / 50) * 50);
    const zahl = el('div', { class: 'preis-zahl', id: 'preis-zahl' }, '🪙 ' + geld(preis));
    const reg = el('input', { type: 'range', min: 100, max: 1000, step: 50, value: preis, id: 'preis-regler' }); reg.oninput = () => { preis = +reg.value; zahl.textContent = '🪙 ' + geld(preis); };
    const box = el('div', { hidden: true }, el('div', { class: 'info-zeile' }, tx('preis_setzen')), reg, zahl, knopf('🏷️ ' + tx('verkaufen'), () => { st.w7.angebote.push({ id: a.id, name: a.name, preis, seit: Date.now() }); this.speichern(); schliessePanel(); toast(`🏷️ ${a.name} · 🪙 ${geld(preis)}`, 3000); }, 'gruen'));
    const ja = knopf('👍 ' + tx('ja'), () => { box.hidden = false; ja.remove(); nein.remove(); }, 'gruen'), nein = knopf('👎 ' + tx('nein'), () => schliessePanel(), 'rot'); ja.id = 'probe-ja'; nein.id = 'probe-nein';
    panel('🏎️ ' + a.name, el('div', {}, el('div', { class: 'info-zeile', style: 'font-size:20px' }, tx('gefaellt')), el('div', { class: 'knopf-reihe' }, ja, nein), box));
  };
  // Kundschaft kauft Autos aus dem Angebot → Adam bekommt das Geld
  P.w7Kunden = function (dt) {
    const st = this.stand, ang = st.w7.angebote; if (!ang.length) return;
    if ((this.kundeT = (this.kundeT || 0) + dt) < (CFG.w7KundeSek ?? 60)) return; this.kundeT = 0;
    const a = ang.find(x => Date.now() - x.seit > 20000) ; if (!a || Math.random() > 0.7) return;
    ang.splice(ang.indexOf(a), 1); st.geld += a.preis; st.w7.verkauft = (st.w7.verkauft || 0) + 1; SFX.muenze(); this.hudAktualisieren(); this.speichern();
    const m = tx('verkauft', { x: a.name, p: geld(a.preis) }); toast('🎉 ' + m, 4000); sprich(null, m);
  };

  // ---------- Häuser innen: Computer, edle Sachen, perfekte Dorf-Möbel, Fallen ----------
  P.w7InnenBau = function (innen, o) {
    if (!innen || !(o.eigen || o.freund)) return; const sc = innen.scene, W = innen.W, D = innen.D;
    const edel = this.w7Edel(o);
    if (this.ba8Moebel && CFG.ba8?.echteMoebel !== false) this.ba8Moebel(innen, o); else perfekteMoebel(innen, edel); // Bauauftrag 8: echte Möbel
    if (edel) edlesHaus(innen);
    // Computer (nur bei Ryan und Adam)
    if (edel && !innen.moebel8) { const pc = computerModell(); pc.position.set(-W / 2 + 2.2, 0, D / 2 - 4.5); pc.rotation.y = Math.PI / 2; sc.add(pc); innen.block(-W / 2 + 2.2, D / 2 - 4.5, 1.6, 1.2); innen.punkte.push({ x: -W / 2 + 3.4, z: D / 2 - 4.5, r: 1.6, w7: 'computer' }); }
    // Einbruchschutz: Fallen-Tafel im eigenen Haus
    if (o.eigen) { innen.punkte.push({ x: W / 2 - 2, z: D / 2 - 6.5, r: 1.6, w7: 'fallen' }); const tafel = innen.schild('🛡️ ' + tx('fallen'), '', '#c0392b', 3.2, 0.8); tafel.position.set(W / 2 - 0.3, 2.4, D / 2 - 6.5); tafel.rotation.y = -Math.PI / 2; sc.add(tafel);
      if (this.stand.w7?.fallen) fallenZeigen(innen, this.stand.w7.fallen); }
    this.w7Diebe = null;
  };
  P.w7InnenAktion = function (pkt) {
    if (pkt.w7 === 'computer') return { text: '🖥️ ' + tx('computer'), f: () => this.computerPanel() };
    if (pkt.w7 === 'fallen') return { text: '🛡️ ' + tx('fallen'), f: () => this.fallenPanel() };
    if (pkt.w7 === 'aufzug') return { text: '🛗 ' + tx('aufzug'), f: () => this.aufzugPanel() };
    return null;
  };
  // ---------- Welt: Aktionen ----------
  P.w7WeltAktion = function (pos) {
    const st = this.stand, w = st.w7; if (!w) return null;
    if (w.auftrag && Math.hypot(w.auftrag.x - pos.x, w.auftrag.z - pos.z) < 3.2) return { text: `✅ ${tx(w.auftrag.key)} · 🪙 ${w.auftrag.lohn}`, f: () => this.auftragErledigen() };
    if (this.turm && Math.hypot(this.turm.tuer.x - pos.x, this.turm.tuer.z - pos.z) < 3.5) return { text: '🏢 ' + tx('turm'), f: () => this.aufzugPanel() };
    if (this.buehne && Math.hypot(this.buehne.x - pos.x, this.buehne.z - pos.z) < 4) return { text: '💃 ' + tx('tanz_titel'), f: () => this.tanzPanel() };
    // C11: Bauklotz-Rakete auf die leere Wache
    const wo = this.polizeiOrt?.();
    if (wo && w.wachenRaketen > 0 && !this.wacheKaputt && Math.hypot(wo.x - pos.x, wo.z - pos.z) < 45) return { text: '🚀 ' + tx('rakete_wache'), f: () => this.wachenRakete() };
    return null;
  };
  // C22: Ryan reibt ein Gesucht-Plakat ab → alle Plakate für immer weg (hat Vorrang vor Türen)
  P.w7PlakatAktion = function (pos) {
    if (this.sp.id !== 'ryan') return null;
    for (const pl of this.plakate || []) if (pl.visible && pl.userData?.geklebt !== false && Math.hypot(pl.position.x - pos.x, pl.position.z - pos.z) < 3) return { text: '🧽 ' + tx('plakat_abreiben'), f: () => this.plakatAbreiben() };
    return null;
  };
  P.plakatAbreiben = function () {
    const st = this.stand; st.w7.plakateNie = true; this.plakateWeg?.(); st.gesucht = null; SFX.wunsch(); this.speichern();
    const m = tx('plakate_weg'); sprechblase('🧽 ' + m, 6000); sprich(null, m);
  };
  // ---------- C11 Bauklotz-Rakete: nur auf die LEERE Wache, niemand drin, niemand verletzt ----------
  P.wacheLeer = function () {
    if (this.stand.gefaengnis) return false; if (this.gefangenerPartner?.()) return false;
    if (this.wo === 'innen' && this.innenOrt?.id === 'polizei') return false;
    for (const [, f] of this.freunde || []) if (f.daten?.io === 'polizei') return false;
    return true;
  };
  P.wachenRakete = function () {
    const st = this.stand, wo = this.polizeiOrt(); if (!wo || st.w7.wachenRaketen <= 0) return;
    if (!this.wacheLeer()) { const m = tx('wache_nicht_leer'); sprechblase('🚫 ' + m, 6000); sprich(null, m); return; }
    st.w7.wachenRaketen--; this.speichern(); this.polizei?.aufgeben?.(); sirene(false); st.gesucht = null; this.plakateWeg?.();
    const b = this.stadt.gebaeudeById.get(CFG.stadt.places.find(p => p.id === 'polizei')?.building);
    const ziel = b ? (() => { let x = 0, z = 0; for (const q of b.p) { x += q[0]; z += q[1]; } return { x: x / b.p.length, z: z / b.p.length, h: b.h }; })() : { x: wo.tx, z: wo.tz, h: 8 };
    // Rakete fliegt im Bogen hin
    const r = new THREE.Group(); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 12), mat('#e63946')); k.rotation.x = Math.PI / 2; r.add(k);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 12), mat('#f1c40f')); sp.rotation.x = Math.PI / 2; sp.position.z = 1.1; r.add(sp);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 10), new THREE.MeshBasicMaterial({ color: '#ff9f1a' })); fl.rotation.x = -Math.PI / 2; fl.position.z = -1.2; r.add(fl);
    const start = new THREE.Vector3(this.p.x, 1.5, this.p.z), end = new THREE.Vector3(ziel.x, ziel.h * 0.6, ziel.z); r.position.copy(start); this.welt.add(r);
    this.wacheFlug = { r, start, end, t: 0, ziel, b }; SFX.bums?.(); sprechblase('🚀 ' + tx('rakete_fliegt'), 3000);
  };
  P.w7Einsturz = function () {
    const f = this.wacheFlug; this.welt.remove(f.r); this.wacheFlug = null; const { ziel, b } = f; SFX.bums?.(); setTimeout(() => SFX.bums?.(), 250);
    // echte Gebäude-Ecken sacken zusammen
    const ecken = []; if (b) { const inPoly = (x, z) => { let c = false; const P2 = b.p; for (let i = 0, j = P2.length - 1; i < P2.length; j = i++) { const [xi, zi] = P2[i], [xj, zj] = P2[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi) c = !c; } return c; };
      const naeher = (x, z) => inPoly(x, z) || b.p.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.6);
      this.stadt.gruppe?.traverse(m => { if (!m.isMesh || !m.geometry?.attributes?.position) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const c = g.boundingSphere; if (Math.hypot(c.center.x - ziel.x, c.center.z - ziel.z) > c.radius + 40) return;
        const pa = g.attributes.position, idx = [], y0 = []; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > 0.05 && naeher(pa.getX(i), pa.getZ(i))) { idx.push(i); y0.push(y); } } if (idx.length) ecken.push({ pa, idx, y0 }); }); }
    // Bauklötze fliegen weg und fallen (wie Bauklötze, niemand drin)
    const teile = [], farben = ['#1e3a8a', '#2563eb', '#f8fafc', '#94a3b8', '#facc15'];
    for (let i = 0; i < 70; i++) { const s = 0.6 + Math.random() * 0.9; const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat(farben[i % farben.length])); const a = Math.random() * 6.28, rr = Math.random() * 4;
      m.position.set(ziel.x + Math.cos(a) * rr, 1 + Math.random() * ziel.h, ziel.z + Math.sin(a) * rr); m.userData = { v: new THREE.Vector3(Math.cos(a) * (2 + Math.random() * 5), 3 + Math.random() * 6, Math.sin(a) * (2 + Math.random() * 5)), w: new THREE.Vector3(Math.random(), Math.random(), Math.random()), start: m.position.clone() }; this.welt.add(m); teile.push(m); }
    const min = CFG.w7?.wacheAufbauMin ?? 3;
    this.wacheKaputt = { ecken, teile, t: 0, bis: Date.now() + min * 60000, ziel, phase: 'fallen' }; this.stand.w7.wacheKaputtBis = this.wacheKaputt.bis;
    const m = tx('wache_kaputt'); sprechblase('🧱 ' + m, 8000); sprich(null, m);
  };
  P.w7WacheUpdate = function (dt) {
    const f = this.wacheFlug; if (f) { f.t += dt / (f.dauer || 2); const p = f.start.clone().lerp(f.end, Math.min(1, f.t)); p.y += Math.sin(Math.min(1, f.t) * Math.PI) * 18; f.r.lookAt(p); f.r.position.copy(p); if (f.t >= 1) this.w7Einsturz(); return; }
    const k = this.wacheKaputt; if (!k) return; k.t += dt;
    const faktor = k.phase === 'fallen' ? Math.max(0.04, 1 - k.t / 1.6) : Math.min(1, k.auf);
    for (const e of k.ecken) { for (let j = 0; j < e.idx.length; j++) e.pa.setY(e.idx[j], e.y0[j] * faktor); e.pa.needsUpdate = true; }
    if (k.phase === 'fallen') { for (const m of k.teile) { const u = m.userData; if (m.position.y > s2(m)) { u.v.y -= 14 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.w.x * dt * 4; m.rotation.z += u.w.z * dt * 4; } else { m.position.y = s2(m); u.v.multiplyScalar(0.5); } }
      if (Date.now() > k.bis) { k.phase = 'aufbau'; k.auf = 0.04; const m = tx('wache_wieder'); sprechblase('🏗️ ' + m, 6000); sprich(null, m); } }
    else { k.auf += dt / 4; for (const m of k.teile) { m.position.lerp(new THREE.Vector3(k.ziel.x, k.ziel.h * k.auf, k.ziel.z), dt * 2); m.scale.setScalar(Math.max(0.01, 1 - k.auf)); }
      if (k.auf >= 1) { for (const m of k.teile) this.welt.remove(m); for (const e of k.ecken) { for (let j = 0; j < e.idx.length; j++) e.pa.setY(e.idx[j], e.y0[j]); e.pa.needsUpdate = true; } this.wacheKaputt = null; this.stand.w7.wacheKaputtBis = 0; } }
  };
  // Während die Wache weg ist, findet die Polizei den «echten Admin» nicht
  P.w7AdminVersteckt = function () { return !!this.wacheKaputt; };
  teil3(P, CFG, E);
}
const s2 = m => m.geometry.parameters.height / 2;

// ---------- Modelle ----------
function computerModell() {
  const g = new THREE.Group();
  const tisch = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.9), mat('#3b2a1a')); tisch.position.y = 0.78; g.add(tisch);
  for (const [x, z] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), mat('#222')); b.position.set(x, 0.39, z); g.add(b); }
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 256, 160); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(1, '#7c3aed'); x.fillStyle = gr; x.fillRect(0, 0, 256, 160);
  x.font = '64px sans-serif'; x.textAlign = 'center'; x.fillText('✨🛡️', 128, 100); x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.fillText('ADMIN', 128, 145);
  const schirm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.05), [mat('#111'), mat('#111'), mat('#111'), mat('#111'), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), mat('#111')]); schirm.position.set(0, 1.25, -0.25); g.add(schirm);
  const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), mat('#111')); fuss.position.set(0, 0.9, -0.25); g.add(fuss);
  const tast = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.25), mat('#d1d5db')); tast.position.set(0, 0.83, 0.15); g.add(tast);
  const stuhl = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), mat('#111827')); stuhl.position.set(0, 0.5, 0.85); g.add(stuhl);
  return g;
}
// C15: edle Häuser – Diamanten, edler Teppich, Kronleuchter, super seltener Regenbogen-Gold-Stuhl
function edlesHaus(innen) {
  const sc = innen.scene, W = innen.W, D = innen.D;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#7b1e3a'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#d4af37'; x.lineWidth = 10; x.strokeRect(12, 12, 232, 232); x.lineWidth = 4; x.strokeRect(36, 36, 184, 184);
  for (let i = 0; i < 8; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 4); x.fillStyle = '#e7c66a'; x.beginPath(); x.ellipse(0, 50, 12, 34, 0, 0, 6.3); x.fill(); x.restore(); } x.fillStyle = '#1d3557'; x.beginPath(); x.arc(128, 128, 22, 0, 6.3); x.fill();
  const tep = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1 })); tep.rotation.x = -Math.PI / 2; tep.position.set(0, 0.03, -D / 2 + 6); if (!innen.moebel8) sc.add(tep); // Bauauftrag 8: kein pinker Teppich mehr
  // Diamanten auf Sockeln (leuchten)
  const dm = new THREE.MeshStandardMaterial({ color: '#bde9ff', emissive: '#4fc3f7', emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.9 });
  innen.diamanten = [];
  for (const [dx, dz] of (innen.moebel8 ? [[-W / 2 + 4.6, D / 2 - 1.0], [W / 2 - 0.8, -D / 2 + 4.3], [W / 2 - 0.8, D / 2 - 5], [-W / 2 + 0.8, -D / 2 + 6.8]] : [[-W / 2 + 1.4, -D / 2 + 1.4], [W / 2 - 1.4, -D / 2 + 1.4], [-W / 2 + 1.4, D / 2 - 8], [W / 2 - 1.4, D / 2 - 9]])) {
    const so = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1, 16), mat('#f5f0e1')); so.position.set(dx, 0.5, dz); sc.add(so);
    const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), dm); d.position.set(dx, 1.5, dz); d.scale.y = 1.4; sc.add(d); innen.diamanten.push(d); }
  // Kronleuchter
  const kr = new THREE.Group(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), dm); k.position.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8); kr.add(k); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 8, 32), mat('#d4af37', { m: 0.9, r: 0.2 })); ring.rotation.x = Math.PI / 2; kr.add(ring); kr.position.set(0, 4.2, -D / 2 + 6); sc.add(kr);
  const licht = new THREE.PointLight('#ffe9b0', 12, 14); licht.position.set(0, 3.8, -D / 2 + 6); sc.add(licht);
  // Regenbogen-Gold-Stuhl (super selten)
  const rc = document.createElement('canvas'); rc.width = 256; rc.height = 32; const rx = rc.getContext('2d'); ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#5856d6', '#af52de'].forEach((f, i) => { rx.fillStyle = f; rx.fillRect(i * 256 / 7, 0, 256 / 7 + 1, 32); });
  const rb = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(rc), metalness: 0.5, roughness: 0.25, emissive: '#553300', emissiveIntensity: 0.25 }), gold = mat('#d4af37', { m: 0.95, r: 0.15 });
  const st = new THREE.Group(); const sitz = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.0), rb); sitz.position.y = 0.6; st.add(sitz);
  const lehne = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.15), rb); lehne.position.set(0, 1.35, -0.45); st.add(lehne);
  const krone = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.25, 8), gold); krone.position.set(0, 2.15, -0.45); st.add(krone);
  for (const [x2, z2] of [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.6, 8), gold); b.position.set(x2, 0.3, z2); st.add(b); }
  for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), gold); arm.position.set(sx * 0.55, 0.95, 0); st.add(arm); }
  st.position.set(0, 0, -D / 2 + 3.5); sc.add(st); innen.block(0, -D / 2 + 3.5, 1.3, 1.2); innen.regenbogenStuhl = st;
  if (innen.moebel8) innen.punkte.push({ x: 0, z: -D / 2 + 4.7, r: 1.0, sitz: 'sitzen', px: 0, pz: -D / 2 + 3.55, rot: 0, h: 0.69 }); // Bauauftrag 8: man kann sich draufsetzen
  // Gold-Bilderrahmen
  for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 2.2), gold); r.position.set(sx * (W / 2 - 0.2), 2.6, -D / 2 + 6); sc.add(r);
    const bild = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: schildTextur('', sx < 0 ? '🏆' : '💎', sx < 0 ? '#1d3557' : '#7b1e3a') })); bild.position.set(sx * (W / 2 - 0.26), 2.6, -D / 2 + 6); bild.rotation.y = -sx * Math.PI / 2; sc.add(bild); }
}
// Perfekte Möbel im Dorf-Stil (Pixel-Blöcke wie im Bau-Modus): Bücherregal, Truhe, Ofen, Fass, Laterne, Blumentopf, Dorf-Bett, Werkbank
function perfekteMoebel(innen, edel) {
  const sc = innen.scene, W = innen.W, D = innen.D;
  const pix = (farben, muster) => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = farben[muster(i, j) % farben.length]; x.fillRect(i, j, 1, 1); } const tx2 = new THREE.CanvasTexture(c); tx2.magFilter = THREE.NearestFilter; tx2.minFilter = THREE.NearestFilter; tx2.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: tx2 }); };
  const holz = pix(['#a0743c', '#8b6331', '#b9884a'], (i, j) => (j % 4 === 0 ? 1 : (i * 7 + j * 3) % 5 === 0 ? 2 : 0));
  const buch = pix(['#6b4a24', '#c0392b', '#2471a3', '#27ae60', '#f1c40f', '#8e44ad'], (i, j) => (j % 8 === 0 || j % 8 === 7 ? 0 : 1 + ((i >> 1) % 5)));
  const stein = pix(['#8a8a8a', '#6f6f6f', '#a3a3a3'], (i, j) => ((i * 13 + j * 7) % 7 === 0 ? 1 : (i + j) % 9 === 0 ? 2 : 0));
  const wolle = pix([edel ? '#c0392b' : '#e74c3c', edel ? '#a93226' : '#cb4335'], (i, j) => ((i + j) % 6 === 0 ? 1 : 0));
  const weiss = pix(['#f4f4f4', '#e2e2e2'], (i, j) => ((i * j) % 7 === 0 ? 1 : 0));
  const kiste = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; sc.add(b); return b; };
  const X = -W / 2 + 0.6, Z0 = -D / 2 + 0.6;
  // Bücherregal-Wand
  for (let i = 0; i < 3; i++) kiste(1, 2, 0.6, buch, -W / 2 + 4 + i, 1, -D / 2 + 0.4);
  innen.block(-W / 2 + 5, -D / 2 + 0.4, 3, 0.6);
  // Truhe
  const tr = kiste(0.9, 0.7, 0.7, holz, W / 2 - 4, 0.35, -D / 2 + 0.6); kiste(0.92, 0.12, 0.72, pix(['#7a5328'], () => 0), W / 2 - 4, 0.62, -D / 2 + 0.6); kiste(0.14, 0.18, 0.05, pix(['#c9c9c9'], () => 0), W / 2 - 4, 0.5, -D / 2 + 0.97);
  // Ofen mit Glut
  const ofen = kiste(0.95, 0.95, 0.95, stein, W / 2 - 5.4, 0.48, -D / 2 + 0.6); const glut = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.25), new THREE.MeshBasicMaterial({ color: '#ff8c1a' })); glut.position.set(W / 2 - 5.4, 0.35, -D / 2 + 1.09); sc.add(glut);
  innen.block(W / 2 - 4.7, -D / 2 + 0.6, 2.5, 1);
  // Fass + Blumentopf + Laternen
  const fass = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.9, 12), holz); fass.position.set(X + 0.2, 0.45, Z0 + 0.4); sc.add(fass);
  const topf = kiste(0.35, 0.3, 0.35, pix(['#9c4a2f', '#843d26'], (i, j) => (j % 5 === 0 ? 1 : 0)), W / 2 - 1, 0.15, -D / 2 + 3);
  const blume = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat('#ff5fa2')); blume.position.set(W / 2 - 1, 0.55, -D / 2 + 3); sc.add(blume); const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), mat('#2e7d32')); stiel.position.set(W / 2 - 1, 0.4, -D / 2 + 3); sc.add(stiel);
  for (const lx of [-W / 2 + 0.35, W / 2 - 0.35]) { const lat = new THREE.Group(); const ka = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.3), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb340', emissiveIntensity: 1.1 })); lat.add(ka);
    const dk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.36), mat('#333')); dk.position.y = 0.22; lat.add(dk); lat.position.set(lx, 2.6, 0); sc.add(lat); }
  // Dorf-Bett (Wolle + Holz)
  const bx = -W / 2 + 1.3, bz = D / 2 - 9.5; kiste(1.2, 0.35, 2.2, holz, bx, 0.18, bz); kiste(1.2, 0.2, 1.7, wolle, bx, 0.45, bz + 0.25); kiste(1.2, 0.22, 0.5, weiss, bx, 0.46, bz - 0.85);
  innen.block(bx, bz, 1.3, 2.3);
  // Werkbank
  const wb = kiste(0.9, 0.9, 0.9, holz, W / 2 - 1.2, 0.45, D / 2 - 11); kiste(0.92, 0.08, 0.92, pix(['#c08a4a', '#5a3a1a'], (i, j) => (i % 4 === 0 || j % 4 === 0 ? 1 : 0)), W / 2 - 1.2, 0.93, D / 2 - 11);
  innen.block(W / 2 - 1.2, D / 2 - 11, 1, 1);
  innen.dorfMoebel = 8;
}
function fallenZeigen(innen, f) {
  innen.laser?.forEach(l => innen.scene.remove(l)); innen.laser = [];
  const W = innen.W, D = innen.D;
  const orte = { tuer: [0, D / 2 - 1.2, 2.8], fenster: [-W / 2 + 0.6, 0, D * 0.7], treppe: [W / 2 - 0.6, -D / 4, D * 0.4] };
  for (const [k, an] of Object.entries(f)) if (an && orte[k]) { const [x, z, l] = orte[k]; for (let h = 0; h < 3; h++) { const m = new THREE.Mesh(new THREE.BoxGeometry(k === 'tuer' ? l : 0.03, 0.03, k === 'tuer' ? 0.03 : l), new THREE.MeshBasicMaterial({ color: '#ff1744', transparent: true, opacity: 0.85 })); m.position.set(x, 0.4 + h * 0.5, z); innen.scene.add(m); innen.laser.push(m); } }
  if (f.glas) { const g = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, 3), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.18, metalness: 0.4, roughness: 0 })); g.position.set(0, 1.6, -D / 2 + 0.25); innen.scene.add(g); innen.laser.push(g); }
}

function teil3(P, CFG, E) {
  // Polizei findet den «echten Admin» nicht, solange die Wache weg ist; abgeriebene Plakate kommen nie wieder
  const altGesucht = P.gesuchtUpdate; P.gesuchtUpdate = function (dt) { if (this.wacheKaputt) return; return altGesucht.call(this, dt); };
  const altPlakate = P.plakateAufhaengen; if (altPlakate) P.plakateAufhaengen = function (...a) { if (this.stand.w7?.plakateNie) return; return altPlakate.apply(this, a); };
  P.w7Funken = function () { const b = el('div', { class: 'stern-belohnung' }, '✨🎁✨'); $('hud')?.append(b); setTimeout(() => b.remove(), 2300); };

  // ---------- C18 Einbruchschutz (sanft: niemand wird verletzt) ----------
  P.fallenPanel = function () {
    const st = this.stand, f = { tuer: false, fenster: false, treppe: false, glas: false, ...(st.w7.fallen || {}) };
    const zeile = (k, icon) => { const b = knopf(`${icon} ${tx('falle_' + k)}: ${f[k] ? '✅' : '⬜'}`, () => { f[k] = !f[k]; b.textContent = `${icon} ${tx('falle_' + k)}: ${f[k] ? '✅' : '⬜'}`; b.classList.toggle('blau', f[k]); }, f[k] ? 'blau' : ''); b.id = 'falle-' + k; return b; };
    const fertig = knopf('✅ ' + tx('fertig'), () => { st.w7.fallen = { ...f }; this.speichern(); fallenZeigen(this.innen, f); schliessePanel(); const m = tx('fallen_bereit'); sprechblase('🛡️ ' + m, 6000); sprich(null, m); }, 'gruen'); fertig.id = 'fallen-fertig';
    const zurueck = st.w7.gestohlen.length ? [knopf(`🔁 ${tx('zurueckholen')} (${st.w7.gestohlen.length})`, () => { schliessePanel(); this.diebSuchen(); }, 'gelb')] : [];
    panel('🛡️ ' + tx('fallen'), el('div', {}, el('div', { class: 'info-zeile' }, tx('fallen_info')), el('div', { class: 'knopf-reihe' }, zeile('tuer', '🚪'), zeile('fenster', '🪟'), zeile('treppe', '🪜'), zeile('glas', '🛡️')),
      el('div', { class: 'info-zeile', style: 'font-size:15px' }, this.istRA() ? '💂 ' + tx('waechter_info') : ''), el('div', { class: 'knopf-reihe' }, fertig, ...zurueck)));
  };
  const altSchlafen = P.schlafen;
  P.schlafen = function () {
    const st = this.stand;
    if (this.istNacht?.() && st.w7?.fallen && this.innen && this.innenOrt?.eigen && !this.w7Diebe) { this.einbruchNacht(() => altSchlafen.call(this)); return; }
    return altSchlafen.call(this);
  };
  P.einbruchNacht = function (danach) {
    const i = this.innen, st = this.stand, f = st.w7.fallen, W = i.W, D = i.D; schliessePanel();
    const eingaenge = [{ k: 'tuer', x: 0, z: D / 2 - 0.3 }, { k: 'fenster', x: -W / 2 + 0.4, z: 0 }, { k: 'treppe', x: W / 2 - 0.4, z: -D / 4 }];
    const n = 2 + ((Math.random() * 2) | 0), diebe = [];
    for (let k = 0; k < n; k++) { const e = eingaenge[k % 3]; const fig = figur({ shirt: '#2c2c54', hose: '#1e1e1e', haare: '#111', haut: '#d7a07a', hut: 'kappe' }); fig.setKleider?.({ hut: 'kappe', hutFarbe: '#111' });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 16), mat('#ffffff')); fig.group.add(ring); ring.position.set(0, 1.25, 0.18);
      fig.group.position.set(e.x, 0, e.z); i.scene.add(fig.group); diebe.push({ fig, e, t: -k * 1.2, zustand: 'rein', geschuetzt: !!f[e.k] || (this.istRA() && e.k === 'tuer'), glas: !!f.glas }); }
    // Wächter bei Ryan und Adam
    const waechter = []; if (this.istRA()) for (const sx of [-1.8, 1.8]) { const w = figur({ shirt: '#1f3a93', hose: '#111', haare: '#3b2a1a', haut: '#e0ac84', hut: 'kappe' }); w.group.position.set(sx, 0, D / 2 - 1.5); w.group.rotation.y = Math.PI; i.scene.add(w.group); waechter.push(w); }
    this.w7Diebe = { diebe, waechter, t: 0, danach, gestohlenVor: st.w7.gestohlen.length };
    const b = el('div', { class: 'nacht-blende', id: 'nacht-blende' }, '🌙 ' + tx('nacht_diebe')); document.body.append(b);
    sprich(null, tx('nacht_diebe'));
  };
  // C15: Ryans und Adams Häuser sind berühmt: grösser, goldener Stern und Licht darüber
  P.w7BeruehmtBauen = function () {
    if (this.beruehmt) return; this.beruehmt = [];
    for (const s of CFG.spieler.spieler.filter(x => ['ryan', 'adam'].includes(x.id))) { const h = this.stadt.homes?.[s.haus]; if (!h?.obj) continue;
      h.obj.scale.multiplyScalar(1.25);
      const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: schildTextur(tx('beruehmt', { name: this.spielerName(s) }), '⭐', '#b7791f'), transparent: true })); st.scale.set(9, 2.2, 1);
      st.position.set(h.obj.position.x, 15, h.obj.position.z); this.welt.add(st);
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), new THREE.MeshStandardMaterial({ color: '#bde9ff', emissive: '#4fc3f7', emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.05 })); d.position.set(h.obj.position.x, 12, h.obj.position.z); d.scale.y = 1.4; this.welt.add(d);
      this.beruehmt.push({ st, d }); }
  };
  P.w7DiebeUpdate = function (dt) {
    const N = this.w7Diebe; if (!N) return; N.t += dt; const i = this.innen; if (!i) { this.w7Diebe = null; return; }
    for (const d of N.diebe) { d.t += dt; if (d.t < 0) continue; const gp = d.fig.group.position;
      const zx = d.e.x * 0.35, zz = d.e.z * 0.35, dx = zx - gp.x, dz = zz - gp.z, l = Math.hypot(dx, dz);
      if (d.zustand === 'rein') { gp.x += dx / (l || 1) * dt * 1.6; gp.z += dz / (l || 1) * dt * 1.6; d.fig.group.rotation.y = Math.atan2(dx, dz); d.fig.update(dt, 1.6, false);
        if (d.geschuetzt && d.t > 1.2) { d.zustand = 'zap'; d.zt = 0; SFX.bums?.(); toast('⚡ ' + tx('laser_zap'), 1600); }
        else if (!d.geschuetzt && l < 0.6) { d.zustand = 'klaut'; d.zt = 0; } }
      else if (d.zustand === 'zap') { d.zt += dt; gp.y = Math.max(0, Math.sin(d.zt * 4) * 0.8); d.fig.group.rotation.z = Math.sin(d.zt * 30) * 0.15; gp.x -= dx / (l || 1) * dt * 2.5; gp.z -= dz / (l || 1) * dt * 2.5; if (d.zt > 1.4) { d.zustand = 'weg'; d.fig.group.rotation.z = 0; } }
      else if (d.zustand === 'klaut') { d.zt += dt; if (d.zt > 0.8 && !d.hat) { d.hat = true; const st = this.stand; const sache = st.sachen.pop() || (st.moebel.length > 1 ? st.moebel.pop() : null); if (sache) st.w7.gestohlen.push(sache); } if (d.zt > 1) d.zustand = 'weg'; }
      else if (d.zustand === 'weg') { gp.x += (d.e.x - gp.x) * dt * 2; gp.z += (d.e.z - gp.z) * dt * 2; d.fig.update(dt, 3, false); if (Math.hypot(d.e.x - gp.x, d.e.z - gp.z) < 0.4) { i.scene.remove(d.fig.group); d.zustand = 'fort'; } } }
    for (const w of N.waechter) w.winken?.(N.t);
    if (N.t > 9 || N.diebe.every(d => d.zustand === 'fort')) {
      for (const d of N.diebe) i.scene.remove(d.fig.group); for (const w of N.waechter) i.scene.remove(w.group); $('nacht-blende')?.remove();
      const neu = this.stand.w7.gestohlen.length - N.gestohlenVor; this.w7Diebe = null; this.speichern();
      const m = neu > 0 ? tx('morgen_gestohlen', { n: neu }) : tx('morgen_sicher'); N.danach(); setTimeout(() => { sprechblase((neu ? '😮 ' : '🛡️ ') + m, 7000); sprich(null, m); }, 1300);
      this.einbruchErgebnis = { neu, zap: N.diebe.filter(d => d.geschuetzt).length };
    }
  };
  P.diebSuchen = function () {
    const st = this.stand; const a = Math.random() * 6.28; const f = this.freierPlatz(this.p.x + Math.cos(a) * 60, this.p.z + Math.sin(a) * 60) || { x: this.p.x + 30, z: this.p.z };
    st.w7.auftrag = { beruf: 'polizei', key: 'dieb_finden', lohn: 0, x: f.x, z: f.z, zurueck: true }; this.w7AuftragZeile(); if (this.wo === 'welt') { this.w7AuftragMarker(); this.navigiere?.({ x: f.x, z: f.z, name: tx('dieb_finden'), icon: '🔍' }); }
    else toast('🔁 ' + tx('dieb_finden'), 3000);
  };
  const altErledigen = P.auftragErledigen;
  P.auftragErledigen = function () { const st = this.stand, a = st.w7.auftrag; if (a?.zurueck) { const n = st.w7.gestohlen.length; for (const s of st.w7.gestohlen) (s.art && ['bett', 'sofa', 'tisch', 'lampe', 'schrank', 'thron', 'fernseher', 'aquarium'].includes(s.art) ? st.moebel : st.sachen).push(s); st.w7.gestohlen = []; st.w7.auftrag = null; this.w7AuftragMarker(); this.w7AuftragZeile(); this.speichern(); const m = tx('zurueck_da', { n }); sprechblase('🎉 ' + m, 6000); sprich(null, m); return; } return altErledigen.call(this); };

  // ---------- C19 Tanz-Wettbewerb ----------
  P.tanzPanel = function () {
    const st = this.stand, ra = this.istRA(), hat = st.w7.taenze ||= ['wackeln']; let wahl = st.w7.tanz || 'wackeln';
    const reihe = el('div', { class: 'beruf-liste' });
    const zeichnen = () => reihe.replaceChildren(...TAENZE.map(d => { const frei = ra || hat.includes(d.id) || d.preis === 0; const b = knopf(`${d.icon} ${(d.name || tx('tanz_' + d.id))}${frei ? '' : ' · 🪙 ' + geld(d.preis)}`, () => {
      if (!frei) { if (st.geld < d.preis) { toast(tx('zu_wenig')); return; } st.geld -= d.preis; hat.push(d.id); SFX.muenze(); this.hudAktualisieren(); }
      wahl = d.id; st.w7.tanz = d.id; zeichnen(); }, wahl === d.id ? 'blau' : ''); b.id = 'tanz-' + d.id; return b; }));
    zeichnen();
    const los = knopf(`🏆 ${tx('tanz_start')} · ${ra ? tx('gratis') : '🪙 100'}`, () => { if (!ra) { if (st.geld < 100) { toast(tx('zu_wenig')); return; } st.geld -= 100; this.hudAktualisieren(); } schliessePanel(); this.tanzStart(wahl); }, 'gruen'); los.id = 'tanz-los';
    panel('💃 ' + tx('tanz_titel'), el('div', {}, el('div', { class: 'info-zeile' }, tx('tanz_info')), reihe, el('div', { class: 'knopf-reihe' }, los)));
  };
  P.tanzStart = function (wahl) {
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#14102a'); sc.add(new THREE.HemisphereLight('#ffffff', '#302050', 1.1));
    const buehne = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 0.6, 48), mat('#2d1b69')); buehne.position.y = -0.3; sc.add(buehne);
    const lichter = []; ['#ff2d95', '#00e5ff', '#ffd23f', '#7cff6b'].forEach((c, k) => { const l = new THREE.SpotLight(c, 80, 30, 0.5, 0.5); l.position.set(Math.cos(k * 1.57) * 8, 9, Math.sin(k * 1.57) * 8); sc.add(l); sc.add(l.target); lichter.push(l); });
    const sp = this.sp, k = this.stand.kleider || {};
    const ich = figur({ shirt: k.shirt || sp.shirt || '#2f80ed', hose: k.hose || '#22262e', haare: sp.haare, haut: sp.haut, maedchen: this.istMaedchen?.() });
    const namen = ['Lina', 'Noah', 'Mia'], gegner = namen.map((n, i) => ({ n, fig: figur({ shirt: ['#e74c3c', '#27ae60', '#f39c12'][i], hose: '#333', haare: ['#5a3825', '#111', '#c68642'][i], haut: ['#f1c27d', '#8d5524', '#e0ac84'][i] }), tanz: TAENZE[(Math.random() * TAENZE.length) | 0].id }));
    const alle = [{ n: this.spielerName(this.sp), fig: ich, tanz: wahl, ich: true }, ...gegner];
    alle.forEach((a, i) => { a.fig.group.position.set(-4.5 + i * 3, 0, 0); sc.add(a.fig.group); });
    const kam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100); kam.position.set(0, 4, 11); kam.lookAt(0, 1.2, 0);
    const hud = el('div', { class: 'tanz-hud', id: 'tanz-hud' }, el('div', { class: 'tanz-titel', id: 'tanz-titel' }, '💃 ' + tx('tanz_titel')), el('div', { class: 'tanz-punkte', id: 'tanz-punkte' })); document.body.append(hud);
    this.tanz = { sc, kam, alle, lichter, dran: 0, t: 0, punkte: [] };
  };
  P.tanzFrame = function (dt) {
    const T = this.tanz; T.t += dt; const a = T.alle[T.dran];
    T.lichter.forEach((l, k) => { l.target.position.set(Math.sin(T.t * 1.3 + k) * 4, 0, Math.cos(T.t + k) * 2); });
    for (const b of T.alle) if (b !== a) { b.fig.update(dt, 0, false); b.fig.group.rotation.set(0, 0, 0); b.fig.group.position.y = 0; }
    if (a) { tanzBewegung(a, T.t, dt); $('tanz-titel').textContent = `${a.ich ? '⭐ ' : ''}${a.n}: ${TAENZE.find(d => d.id === a.tanz).icon} ${TAENZE.find(d => d.id === a.tanz).name || tx('tanz_' + a.tanz)}`;
      if (T.t > (CFG.w7?.tanzSek ?? 5)) { const d = TAENZE.find(x => x.id === a.tanz); const p = Math.min(10, d.punkte + Math.round(Math.random() * (a.ich ? 2 : 1)) - (a.ich ? 0 : 1)); T.punkte.push({ n: a.n, p, ich: a.ich }); $('tanz-punkte').textContent = T.punkte.map(x => `${x.n} ${'⭐'.repeat(Math.max(1, Math.round(x.p / 2)))} ${x.p}`).join(' · ');
        a.fig.group.rotation.set(0, 0, 0); a.fig.group.position.y = 0; a.fig.sitzen?.(false); T.dran++; T.t = 0; } }
    else if (!T.ende) { T.ende = true; const best = T.punkte.slice().sort((x, y) => y.p - x.p || (y.ich ? 1 : -1))[0]; const st = this.stand;
      const sieg = best.ich; if (sieg) { st.geld += 1000; st.w7.tanzSiege = (st.w7.tanzSiege || 0) + 1; SFX.wunsch(); this.hudAktualisieren(); this.speichern(); }
      const m = sieg ? tx('tanz_sieg') : tx('tanz_nicht', { n: best.n }); $('tanz-titel').textContent = (sieg ? '🏆 ' : '👏 ') + m; sprich(null, m); this.tanzErgebnis = { sieg, punkte: T.punkte };
      $('tanz-hud').append(el('div', { class: 'knopf-reihe' }, knopf('✅ ' + tx('fertig'), () => this.tanzEnde(), 'gruen'))); }
    this.renderer.render(T.sc, T.kam);
  };
  P.tanzEnde = function () { this.tanz = null; $('tanz-hud')?.remove(); };

  // ---------- Bildschirm-Modi (Tanz, Auto anschauen) ----------
  P.w7Modus = function (dt) {
    if (this.tanz) { this.tanzFrame(dt); return true; }
    if (this.ansicht) { const A = this.ansicht, e = this.eingabe; A.t += dt; A.w -= (e.kamDx || 0) * 0.008 + (e.kamDx ? 0 : dt * 0.3); A.h = Math.max(0.05, Math.min(1.2, A.h + (e.kamDy || 0) * 0.004)); const r = 7;
      A.k.aspect = innerWidth / innerHeight; A.k.updateProjectionMatrix(); A.k.position.set(Math.sin(A.w) * r * Math.cos(A.h), 1 + Math.sin(A.h) * r, Math.cos(A.w) * r * Math.cos(A.h)); A.k.lookAt(0, 0.6, 0); this.renderer.render(A.sc, A.k); return true; }
    return false;
  };

  // ---------- C20 Shop-Hochhaus mit 100 Stockwerken ----------
  P.w7TurmBauen = function () {
    const P0 = this.stadt?.d?.platz; if (!P0 || this.turm) return;
    const f = this.freierPlatz(P0.x + 70, P0.z + 40); if (!f) return; const B = 16, H = STOCKWERKE * 3.4;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#5b7da8'); g.addColorStop(1, '#a9c6e6'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#2b3442'; for (let i = 0; i <= 8; i++) x.fillRect(i * 32 - 2, 0, 4, 256); x.fillRect(0, 0, 256, 6); x.fillRect(0, 128, 256, 6); x.fillStyle = 'rgba(255,240,180,.55)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i * 3 + j * 5) % 4 === 0) x.fillRect(i * 32 + 3, j * 128 + 8, 26, 118);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, STOCKWERKE / 2); tex.colorSpace = THREE.SRGBColorSpace;
    const gr = new THREE.Group(); const koerper = new THREE.Mesh(new THREE.BoxGeometry(B, H, B), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.2, emissive: '#223', emissiveMap: tex, emissiveIntensity: 0.25 })); koerper.position.y = H / 2; gr.add(koerper);
    for (let k = 1; k < 5; k++) { const band = new THREE.Mesh(new THREE.BoxGeometry(B + 0.6, 1.2, B + 0.6), mat('#e5e7eb', { m: 0.7, r: 0.3 })); band.position.y = k * H / 5; gr.add(band); }
    const spitze = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.8, 30, 8), mat('#cbd5e1', { m: 0.9 })); spitze.position.y = H + 15; gr.add(spitze);
    const blink = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff1744' })); blink.position.y = H + 31; gr.add(blink);
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(6, 4.5, 0.4), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.55, metalness: 0.5 })); lobby.position.set(0, 2.25, B / 2 + 0.05); gr.add(lobby);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.2), new THREE.MeshBasicMaterial({ map: schildTextur(tx('turm'), '🏢', '#0f766e'), transparent: true })); schild.position.set(0, 6.5, B / 2 + 0.3); gr.add(schild);
    // Richtung Platz drehen
    const rot = Math.atan2(P0.x - f.x, P0.z - f.z); gr.rotation.y = rot; gr.position.set(f.x, 0, f.z); this.welt.add(gr);
    const nx = Math.sin(rot), nz = Math.cos(rot); this.turm = { gr, blink, x: f.x, z: f.z, B, rot, nx, nz, tuer: { x: f.x + nx * (B / 2 + 2), z: f.z + nz * (B / 2 + 2) } };
    const altFrei = this.stadt.frei.bind(this.stadt), T = this.turm; this.stadt.frei = (px, pz) => { const dx = px - T.x, dz = pz - T.z; const lx = dx * Math.cos(T.rot) - dz * Math.sin(T.rot), lz = dx * Math.sin(T.rot) + dz * Math.cos(T.rot); if (Math.abs(lx) < B / 2 + 0.3 && Math.abs(lz) < B / 2 + 0.3) return false; if (this.stadtBlockDa?.(px, pz)) return false; return altFrei(px, pz); };
    // Tanzbühne am Platz
    const fb = this.freierPlatz(P0.x - 30, P0.z + 25); if (fb) { const bu = new THREE.Group(); const p0 = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.3, 0.6, 32), mat('#6d28d9', { e: '#4c1d95', ei: 0.5 })); p0.position.y = 0.3; bu.add(p0);
      const s2b = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: schildTextur(tx('tanz_titel'), '💃', '#9d174d'), transparent: true, side: THREE.DoubleSide })); s2b.position.y = 4; bu.add(s2b);
      bu.position.set(fb.x, 0, fb.z); this.welt.add(bu); this.buehne = { x: fb.x, z: fb.z, gr: bu, schild: s2b }; }
  };
  P.aufzugPanel = function () {
    const T = this.turm; if (!T) return; const laeden = CFG.laeden.laeden.filter(l => l.artikel?.length);
    const knoepfe = el('div', { class: 'aufzug-knoepfe' });
    for (let n = 1; n <= STOCKWERKE; n++) { const l = laeden[(n - 1) % laeden.length]; const b = el('button', { class: 'aufzug-knopf', id: 'stock-' + n, title: tn(l.name) }, `${n}`, el('small', {}, l.icon || '🛍️')); b.onclick = () => { schliessePanel(); this.stockwerk(n); }; knoepfe.append(b); }
    panel('🛗 ' + tx('turm'), el('div', {}, el('div', { class: 'info-zeile' }, tx('turm_info')), knoepfe));
  };
  P.stockwerk = function (n) {
    const T = this.turm, laeden = CFG.laeden.laeden.filter(l => l.artikel?.length), l = laeden[(n - 1) % laeden.length];
    if (this.wo === 'innen') this.raus?.();
    const def = { ...l, name: { de: `${n}. Stock · ${tn(l.name)}`, en: `Floor ${n} · ${tn(l.name)}`, ar: `الطابق ${n} · ${tn(l.name)}` } };
    this.betreten({ id: l.id, turmStock: n, def, x: T.tuer.x, z: T.tuer.z, nx: T.nx, nz: T.nz });
    this.innen.punkte.push({ x: 3.2, z: this.innen.D / 2 - 2.5, r: 1.6, w7: 'aufzug' });
    const a = this.innen.schild('🛗 ' + tx('aufzug') + ` · ${n}/100`, '', '#0f766e', 3, 0.75); a.position.set(3.2, 3, this.innen.D / 2 - 0.3); a.rotation.y = Math.PI; this.innen.scene.add(a);
  };

  // ---------- C16 Bauen und Graben in der Stadt (unendlich Blöcke, Tag und Nacht, keine Herzen, keine Monster) ----------
  const key = (cx, cz) => cx + ',' + cz;
  P.stadtBlockDa = function (x, z) { const b = this.stand.w7?.bloecke; if (!b) return false; const k = key(Math.round(x / BLOCK), Math.round(z / BLOCK)); return !!b[k]?.length; };
  P.stadtBauStart = function () {
    if (this.wo !== 'welt') { toast(tx('nur_draussen')); return; } if (this.imAuto) this.aussteigen?.();
    this.stadtBau = { wahl: this.stand.w7.bauWahl || 'stein' }; document.body.classList.add('im-stadtbau');
    const leiste = el('div', { class: 'sbau-leiste', id: 'sbau-leiste' }, ...STADT_BLOECKE.map(b => { const k = el('button', { class: 'sbau-block' + (b === this.stadtBau.wahl ? ' an' : ''), id: 'sb-' + b, title: b }); k.style.backgroundImage = `url(${blockBild(b)})`; k.onclick = () => { this.stadtBau.wahl = b; this.stand.w7.bauWahl = b; leiste.querySelectorAll('.sbau-block').forEach(x => x.classList.toggle('an', x === k)); }; return k; }));
    // Bauauftrag 11: nur ZWEI grosse, klar beschriftete Knöpfe – «Setzen» (grün, Plus) und «Löschen» (rot, Mülleimer), dazu klein «Fertig»
    const BT = { de: ['Setzen', 'Löschen', 'Fertig'], en: ['Place', 'Delete', 'Done'], ar: ['ضع', 'احذف', 'انتهيت'] }[getLang()] || ['Setzen', 'Löschen', 'Fertig'];
    const kn = el('div', { class: 'sbau-knoepfe ba11-bau', id: 'sbau-knoepfe' }, el('button', { class: 'ba11-gross gruen', id: 'sb-setzen' }, el('span', { class: 'ba11-sym' }, '➕🧱'), el('span', {}, BT[0])), el('button', { class: 'ba11-gross rot', id: 'sb-loeschen' }, el('span', { class: 'ba11-sym' }, '🗑️'), el('span', {}, BT[1])), el('button', { class: 'aktion-knopf', id: 'sb-fertig' }, '✅ ' + BT[2]));
    document.body.append(leiste, kn);
    const fn = { 'sb-setzen': () => this.stadtSetzen(), 'sb-loeschen': () => this.stadtLoeschen(), 'sb-fertig': () => this.stadtBauEnde() };
    for (const [id, f] of Object.entries(fn)) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); }
    if (!this.sbZiel) { this.sbZiel = new THREE.Mesh(new THREE.BoxGeometry(BLOCK * 1.02, BLOCK * 1.02, BLOCK * 1.02), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.8 })); this.welt.add(this.sbZiel); }
    this.sbZiel.visible = true; sprechblase('🧱 ' + ({ de: 'Wähle oben einen Block. Grün «Setzen» baut, rot «Löschen» nimmt weg.', en: 'Pick a block at the top. Green «Place» builds, red «Delete» removes.', ar: 'اختر مكعباً في الأعلى. الأخضر «ضع» يبني، والأحمر «احذف» يزيل.' }[getLang()] || tx('bau_info')), 6000);
  };
  // Löschen: obersten Block weg; ein Loch wird wieder zugemacht; leerer Boden → kurzer Hinweis (nichts passiert)
  P.stadtLoeschen = function () { const { cx, cz } = this.stadtZiel(), w = this.stand.w7, k = key(cx, cz);
    if (w.bloecke[k]?.length) { w.bloecke[k].pop(); if (!w.bloecke[k].length) delete w.bloecke[k]; }
    else if (w.loecher[k]) { w.loecher[k]--; if (w.loecher[k] <= 0) delete w.loecher[k]; }
    else { toast('🙂 ' + ({ de: 'Hier ist nichts zum Löschen.', en: 'Nothing to delete here.', ar: 'لا يوجد شيء للحذف هنا.' }[getLang()] || '')); return false; }
    SFX.bums?.(); this.w7BloeckeZeichnen(); this.ba11Geloescht = (this.ba11Geloescht || 0) + 1; return true; };
  P.stadtBauEnde = function () { this.stadtBau = null; $('sbau-leiste')?.remove(); $('sbau-knoepfe')?.remove(); document.body.classList.remove('im-stadtbau'); if (this.sbZiel) this.sbZiel.visible = false; this.speichern(); };
  P.stadtZiel = function () { const r = this.p.rot ?? 0, x = this.p.x + Math.sin(r) * 2.4, z = this.p.z + Math.cos(r) * 2.4; return { cx: Math.round(x / BLOCK), cz: Math.round(z / BLOCK) }; };
  P.stadtSetzen = function () { const { cx, cz } = this.stadtZiel(), b = this.stand.w7.bloecke, k = key(cx, cz); if (this.stand.w7.loecher[k]) { delete this.stand.w7.loecher[k]; } else { (b[k] ||= []); if (b[k].length >= 16) return; b[k].push(this.stadtBau?.wahl || 'stein'); } SFX.klick?.(); this.w7BloeckeZeichnen(); };
  P.stadtAbbauen = function () { const { cx, cz } = this.stadtZiel(), b = this.stand.w7.bloecke, k = key(cx, cz); if (b[k]?.length) { b[k].pop(); if (!b[k].length) delete b[k]; SFX.bums?.(); this.w7BloeckeZeichnen(); } };
  P.stadtGraben = function () { const { cx, cz } = this.stadtZiel(), w = this.stand.w7, k = key(cx, cz); if (w.bloecke[k]?.length) return this.stadtAbbauen(); w.loecher[k] = Math.min(3, (w.loecher[k] || 0) + 1); SFX.bums?.(); this.w7BloeckeZeichnen();
    // jemand in der Nähe schaut nicht auf den Weg und läuft auf das Loch zu
    clearTimeout(this.lochUhr); this.lochUhr = setTimeout(() => { if (this.lochFall || !w.loecher[k]) return; let best = null, bd = 30; for (const n of this.npc || []) { if (n.auto || !n.obj?.visible) continue; const d = Math.hypot(n.obj.position.x - cx * BLOCK, n.obj.position.z - cz * BLOCK); if (d < bd) { bd = d; best = n; } }
      if (best) this.lochLauf = { n: best, von: best.obj.position.clone(), nach: new THREE.Vector3(cx * BLOCK, best.obj.position.y, cz * BLOCK), t: 0 }; }, 3000); };
  P.w7BloeckeZeichnen = function () {
    const w = this.stand.w7; if (!w || !this.welt) return; if (this.sbGruppe) this.welt.remove(this.sbGruppe); const g = this.sbGruppe = new THREE.Group(); this.welt.add(g);
    const proArt = {}; for (const [k, liste] of Object.entries(w.bloecke)) { const [cx, cz] = k.split(',').map(Number); liste.forEach((b, h) => (proArt[b] ||= []).push([cx * BLOCK, h * BLOCK + BLOCK / 2, cz * BLOCK])); }
    const geo = new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK), m4 = new THREE.Matrix4();
    for (const [art, pos] of Object.entries(proArt)) { const im = new THREE.InstancedMesh(geo, matCache(art), pos.length); pos.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); im.castShadow = im.receiveShadow = true; g.add(im); }
    for (const [k, tief] of Object.entries(w.loecher)) { const [cx, cz] = k.split(',').map(Number); const l = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, 0.02, BLOCK), new THREE.MeshBasicMaterial({ color: '#120c06' })); l.position.set(cx * BLOCK, 0.04, cz * BLOCK); g.add(l);
      const rand = new THREE.Mesh(new THREE.BoxGeometry(BLOCK * 1.25, 0.1, BLOCK * 1.25), matCache('erde')); rand.position.set(cx * BLOCK, 0.02, cz * BLOCK); g.add(rand); l.position.y = 0.075; l.userData.tief = tief; }
    this.sbZahl = Object.values(w.bloecke).reduce((a, b) => a + b.length, 0);
  };
  // C17: Jemand fällt ins Loch → Polizei wird gerufen, Ryan rennt nach Hause, Polizei klopft
  P.w7LochCheck = function (dt) {
    const w = this.stand.w7; if (!w || !Object.keys(w.loecher).length || this.lochFall) return;
    if ((this.lochT = (this.lochT || 0) + dt) < 0.3) return; this.lochT = 0;
    for (const n of this.npc || []) { if (n.auto || !n.obj?.visible) continue; const p = n.obj.position; const k = key(Math.round(p.x / BLOCK), Math.round(p.z / BLOCK)); if (w.loecher[k]) { this.lochFallen(n); return; } }
  };
  P.lochFallen = function (n) {
    this.lochFall = { n, t: 0, y0: n.obj.position.y }; n.pause = 6; const m = tx('loch_gefallen'); sprechblase('🕳️ ' + m, 7000); sprich(null, m);
    setTimeout(() => { sirene(true); setTimeout(() => sirene(false), 3500); const m2 = tx('loch_polizei'); sprechblase('🚓 ' + m2, 8000); sprich(null, m2); this.lochPolizei = true; const h = this.meinHaus(); if (h && this.wo === 'welt') this.navigiere?.('zuhause'); }, 2500);
  };
  P.w7LochFallUpdate = function (dt) {
    const LL = this.lochLauf; if (LL) { LL.n.pause = 1; LL.t += dt / Math.max(1, LL.von.distanceTo(LL.nach) / 1.4); const o = LL.n.obj; o.position.lerpVectors(LL.von, LL.nach, Math.min(1, LL.t)); o.rotation.y = Math.atan2(LL.nach.x - LL.von.x, LL.nach.z - LL.von.z); LL.n.fig?.update(dt, 1.4, false); if (LL.t >= 1) { this.lochLauf = null; this.lochFallen(LL.n); } }
    const L = this.lochFall; if (!L) return; L.t += dt; const o = L.n.obj;
    if (L.t < 0.6) o.position.y = L.y0 - L.t * 2.2; else if (L.t < 3.5) o.position.y = L.y0 - 1.3; else if (L.t < 4.5) { o.position.y = L.y0 - 1.3 + (L.t - 3.5) * 1.3; } else { o.position.y = L.y0; this.lochFall = null; } // klettert unverletzt wieder heraus
  };

  // ---------- Updates ----------
  P.w7Welt = function (dt) {
    this.w7Kunden(dt); this.w7WacheUpdate(dt); this.w7LochCheck(dt); this.w7LochFallUpdate(dt);
    if (this.probe) { if (this.imAuto) this.probe.gefahren = true; if (Date.now() > this.probe.bis || (this.probe.gefahren && !this.imAuto)) this.probeEnde(); }
    for (const b of this.beruehmt || []) b.d.rotation.y += dt;
    if (this.turm) this.turm.blink.visible = (this.zeit % 1.2) < 0.6;
    if (this.stadtBau && this.sbZiel) { const { cx, cz } = this.stadtZiel(), h = this.stand.w7.bloecke[key(cx, cz)]?.length || 0; this.sbZiel.position.set(cx * BLOCK, h * BLOCK + BLOCK / 2, cz * BLOCK); }
    if (this.w7Marker) this.w7Marker.children[0].material.opacity = 0.55 + Math.sin(this.zeit * 4) * 0.3;
  };
  P.w7Innen = function (dt) {
    this.w7DiebeUpdate(dt); for (const d of this.innen?.diamanten || []) d.rotation.y += dt * 1.2;
    if (this.innen?.regenbogenStuhl) this.innen.regenbogenStuhl.children[2].rotation.y += dt;
  };
  // Nach Hause gekommen: Polizei klopft wegen Loch oder Hacker → Gespräch an der Tür (A4)
  const altInnenBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    altInnenBau.call(this, innen, o);
    if (o.eigen && (this.lochPolizei || this.hackerTuerBald)) { const grund = this.lochPolizei ? 'loch' : 'hacker'; this.lochPolizei = false; this.hackerTuerBald = false;
      setTimeout(() => { if (this.wo !== 'innen' || !this.innenOrt?.eigen) return; SFX.tuer(); setTimeout(() => SFX.tuer(), 350);
        this.tuerGespraech({ grund, gut: () => {}, schlecht: () => this.gefaengnisPanel({ art: 'gesucht' }) }); }, 2500); }
  };
}
const MC = {}; const matCache = art => MC[art] ||= blockMaterial(art);
const BB = {}; function blockBild(art) { if (BB[art]) return BB[art]; const m = matCache(art); const tex = (Array.isArray(m) ? m[2] : m).map; try { BB[art] = tex.image.toDataURL(); } catch { BB[art] = ''; } return BB[art]; }
export const EIGEN = {}; // Bauauftrag 8: eigene Tänze per Name
export function tanzBewegung(a, t, dt) {
  const g = a.fig.group, f = a.fig; g.rotation.set(0, 0, 0); g.position.y = 0;
  switch (a.tanz) {
    case 'wackeln': f.update(dt, 2.5, false); g.rotation.z = Math.sin(t * 8) * 0.2; break;
    case 'roboter': f.update(dt, 0, false); g.rotation.y = Math.floor(t * 2) * Math.PI / 2; g.position.y = (Math.floor(t * 4) % 2) * 0.1; break;
    case 'welle': f.update(dt, 1.5, false); g.position.y = Math.abs(Math.sin(t * 4)) * 0.3; g.rotation.x = Math.sin(t * 4) * 0.25; break;
    case 'huepfer': f.update(dt, 2, true); g.position.y = Math.abs(Math.sin(t * 5)) * 1.1; break;
    case 'sitzdreh': f.sitzen?.(true); g.position.y = -0.45; g.rotation.y = t * 9; break; // Sitzen und Drehen
    case 'propeller': f.update(dt, 0, false); f.winken?.(t); g.rotation.y = t * 12; break;
    case 'salto': { const p = (t % 1.6) / 1.6; g.position.y = Math.sin(p * Math.PI) * 2.2; g.rotation.x = -p * Math.PI * 2; f.update(dt, 0, true); break; } // Salto-Tanz
    default: EIGEN.tanz?.(a, t, dt); break;
    case 'sternsprung': { g.position.y = Math.abs(Math.sin(t * 3)) * 1.6; g.rotation.y = t * 6; g.scale.setScalar(1 + Math.abs(Math.sin(t * 3)) * 0.12); f.update(dt, 0, true); break; }
  }
}
// C21: Jeder Buchstabe gibt sichtbar +5
window.__plus = (n) => { const b = document.createElement('div'); b.className = 'plus-muenzen'; b.textContent = '🪙 +' + n; document.getElementById('hud')?.append(b); setTimeout(() => b.remove(), 1600); window.__plusZahl = (window.__plusZahl || 0) + 1; };

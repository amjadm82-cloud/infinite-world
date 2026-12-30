// Abenteuer «Falsche Anzeige» (Ryans Idee). Kindgerecht: Polizei nur mit Blaulicht und Einsperren.
// 1 falsche Anzeige → 2 Polizei klopft (Türkamera) → 3 nicht öffnen: Polizeiautos umstellen das Haus
// → 4 Adam sagt der Polizei «falsche Adresse» (Ryan gibt Adam 20 Münzen) → 5 Lüge fliegt auf: beide ins Gefängnis
// → 6 «Ihr habt den Falschen, jemand hat sich als ich verkleidet» → 7 GPS zeigt die Doppelgänger
// → 8 Ryan führt, Adam folgt, nicht anhalten → Doppelgänger gefunden → für immer frei.
// Mit zwei Spielern online geht es zusammen; allein spielt Rayan Adams Rolle.
import * as THREE from '../vendor/three.module.min.js';
import { t, geld } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { sprich, sirene, SFX } from './sound.js';
import { auto as autoModell, mat } from './models.js';

const sag = (text, ms = 7000) => { sprechblase(text, ms); sprich(null, text); };

export class Geschichte {
  constructor(spiel, CFG) { this.g = spiel; this.CFG = CFG; this.autos = []; this.stehT = 0; }
  get s() { return this.g.stand.geschichte; }
  set s(v) { this.g.stand.geschichte = v; this.g.speichern(); }
  partner() { const ids = this.g.netz.verbunden(); const id = ids.find(x => this.CFG.spieler.spieler.some(s => s.id === x)); return id ? this.CFG.spieler.spieler.find(s => s.id === id) : null; }
  partnerName() { const p = this.partner(); return p ? this.g.spielerName(p) : (this.g.sp.id === 'adam' ? 'Ryan' : 'Adam'); }
  senden(d) { this.g.netz.senden({ typ: 'geschichte', ...d }); }

  // 1) Falsche Anzeige am Polizeischalter
  falscheAnzeige() {
    if (this.s && !this.s.fertig) { toast('🎭 …'); return; }
    this.s = { schritt: 'angezeigt', seit: Date.now() };
    sag('👮 ' + t('g_anzeige_danke'));
    setTimeout(() => sag('🤔 ' + t('g_rayan_zweifel')), 7500);
  }
  // 2) Zuhause: Polizei klopft – Türkamera
  zuhause() {
    if (this.s?.schritt !== 'angezeigt') return;
    setTimeout(() => {
      if (this.g.wo !== 'innen' || !this.g.innenOrt?.eigen) return;
      this.s = { ...this.s, schritt: 'klopft' }; SFX.tuer(); setTimeout(() => SFX.tuer(), 350); setTimeout(() => SFX.tuer(), 700);
      const bild = el('div', { class: 'tuerkamera' }, el('div', { class: 'tk-rec' }, '● REC 📹'), el('div', { class: 'tk-bild' }, '👮‍♂️🚓👮‍♀️'), el('div', { class: 'tk-text' }, t('g_polizei_da')));
      const inhalt = el('div', {}, bild, el('div', { class: 'info-zeile', style: 'font-size:20px' }, t('g_klopf_frage')),
        el('div', { class: 'knopf-reihe' }, knopf('🚪 ' + t('g_oeffnen'), () => { schliessePanel(); this.tuerAuf(); }, 'gruen'), knopf('🙈 ' + t('g_nicht_oeffnen'), () => { schliessePanel(); this.umstellt(); }, 'rot')));
      panel('📹 ' + t('g_tuerkamera'), inhalt); sprich(null, t('g_polizei_da') + ' ' + t('g_klopf_frage'));
    }, 2500);
  }
  // Bauauftrag 7: Tür geöffnet → echtes Gespräch mit der Polizei (src/tuer.js). Ehrlich = Verwarnung, sonst manchmal mit auf die Wache.
  tuerAuf() {
    this.s = { ...this.s, schritt: 'tuer' }; this.autosUmsHaus(true);
    setTimeout(() => this.g.tuerGespraech({ grund: 'anzeige', gut: () => { this.autosUmsHaus(false); this.s = { ...this.s, schritt: 'ende', fertig: true }; }, schlecht: () => this.luegeAuf() }), 200);
  }
  // 3) Nicht geöffnet: viele Polizeiautos umstellen das Haus
  umstellt() {
    this.s = { ...this.s, schritt: 'umstellt' }; this.autosUmsHaus(true); sirene(true); setTimeout(() => sirene(false), 4000);
    const p = this.partner();
    sag('🚓 ' + t('g_umstellt', { name: this.partnerName() }), 9000);
    if (p) this.senden({ was: 'hilfe', von: this.g.sp.id });
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '🚓🚓🚓'), el('div', { class: 'info-zeile', style: 'font-size:20px' }, t('g_umstellt', { name: this.partnerName() })),
      el('div', { class: 'knopf-reihe' }, knopf(`🤝 ${t('g_adam_bitten', { name: this.partnerName() })} (🪙 20)`, () => { schliessePanel(); this.adamHilft(); }, 'blau')));
    panel('🚓 ' + t('polizei_titel'), inhalt);
  }
  autosUmsHaus(an) {
    for (const a of this.autos) this.g.welt.remove(a); this.autos = []; if (!an) return;
    const h = this.g.meinHaus(); if (!h) return;
    for (let i = 0; i < 6; i++) { const w = (i / 6) * Math.PI * 2; const x = h.x + Math.cos(w) * 11, z = h.z + Math.sin(w) * 11;
      const a = autoModell('limousine', '#f4f6f8'); const l = new THREE.Mesh(new THREE.BoxGeometry(1, 0.16, 0.28), mat(i % 2 ? '#1f5bd8' : '#c0392b', { e: i % 2 ? '#2f7bff' : '#ff3b3b', ei: 2 })); l.position.set(0, 1.78, -0.2); a.userData.body.add(l); a.userData.licht = l;
      a.position.set(x, 0, z); a.rotation.y = Math.atan2(h.x - x, h.z - z); this.g.welt.add(a); this.autos.push(a); }
  }
  // 4) Adam sagt «Ihr habt die falsche Adresse» – Ryan gibt Adam 20 Münzen
  adamHilft() {
    const st = this.g.stand, p = this.partner(); const b = Math.min(20, st.geld); st.geld -= b; this.g.hudAktualisieren();
    if (p) this.senden({ was: 'geld', betrag: b });
    sag(`🪙 ${t('g_bezahlt', { name: this.partnerName(), x: b })} 🗣️ «${t('g_falsche_adresse')}»`, 7000);
    this.s = { ...this.s, schritt: 'adam' };
    setTimeout(() => { this.autosUmsHaus(false); this.luegeAuf(); }, 8000);
  }
  // 5) Die Lüge fliegt auf: beide ins Gefängnis
  luegeAuf() {
    this.autosUmsHaus(false); this.s = { ...this.s, schritt: 'gefaengnis' };
    if (this.partner()) this.senden({ was: 'gefaengnis' });
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '👮'), el('div', { class: 'info-zeile', style: 'font-size:21px' }, t('g_luege_auf', { name: this.partnerName() })),
      el('div', { class: 'knopf-reihe' }, knopf('🚓 ' + t('mitkommen'), () => schliessePanel(), 'blau')));
    let los = false; panel('🚓 ' + t('polizei_titel'), inhalt, () => { if (los) return; los = true; this.g.insGefaengnis({ art: 'regel', nr: 5 }); setTimeout(() => sag('💡 ' + t('g_tipp_falsche'), 8000), 2500); });
    sprich(null, t('g_luege_auf', { name: this.partnerName() }));
  }
  // 6) In der Zelle: «Ihr habt den Falschen!»
  innenAktion(pkt) {
    if (pkt?.zellenTuer && this.s?.schritt === 'gefaengnis' && this.g.stand.gefaengnis) return { text: '🗣️ ' + t('g_falscher_knopf'), f: () => this.falscherMann() };
    if (pkt?.doppel && this.s?.schritt === 'flucht') return { text: '🎭 ' + t('g_gefunden_knopf'), f: () => this.gefunden() };
    return null;
  }
  falscherMann() {
    sag(`🗣️ «${t('g_falscher_satz')}»`, 5000);
    setTimeout(() => {
      const g = this.g; g.stand.gefaengnis = null; g.innen?.zelleAuf(); g.innen?.nacht(0); g.stand.tageszeit = 8; $('gefaengnis-chip').hidden = true;
      this.s = { ...this.s, schritt: 'flucht', start: Date.now() }; g.doppelSichtbar = true; this.doppelZeigen(true);
      if (this.partner()) this.senden({ was: 'doppel' });
      sag('👮 ' + t('g_polizist_glaubt'), 9000); g.speichern();
    }, 3500);
  }
  doppelZeigen(an) { const o = this.g.orte.find(x => x.id === 'doppelgaenger'); if (!o) return; for (const m of o.teile) m.visible = an; this.g.doppelSichtbar = an; }
  // 8) Unterwegs: nicht anhalten! (Ryan führt, Adam folgt)
  update(dt) {
    const s = this.s; if (!s) return;
    for (const a of this.autos) { const l = a.userData.licht; if (l) l.material.emissiveIntensity = Math.sin(this.g.zeit * 12 + this.autos.indexOf(a)) > 0 ? 2.5 : 0.1; }
    if (s.schritt === 'angezeigt' && !this.hinweis && Date.now() - s.seit > 20000) { this.hinweis = true; sag('🏠 ' + t('g_geh_heim'), 6000); }
    if (s.schritt !== 'flucht' || this.g.wo !== 'welt') { this.stehT = 0; this.stehZuletzt = 0; return; }
    if (!this.g.navi.route && Date.now() - (this.routeT || 0) > 3000) { this.routeT = Date.now(); this.g.navigiere('doppelgaenger'); }
    if (Date.now() - s.start < 6000 || $('panel').hidden === false) return;
    const tempo = this.g.imAuto ? Math.abs(this.g.auto.v) : (this.g.p.tempo || 0);
    if (tempo < 0.6) { const jetzt = performance.now(); this.stehT += Math.min(1.5, (jetzt - (this.stehZuletzt || jetzt)) / 1000); this.stehZuletzt = jetzt; if (this.stehT > 2.5 && !this.gewarnt) { this.gewarnt = true; sag('⚠️ ' + t('g_nicht_anhalten'), 3000); } if (this.stehT > 6) this.erwischt(); }
    else { this.stehT = 0; this.gewarnt = false; this.stehZuletzt = 0; }
  }
  erwischt() {
    this.stehT = 0; this.gewarnt = false; this.s = { ...this.s, schritt: 'gefaengnis' }; this.doppelZeigen(false);
    sag('🚓 ' + t('g_erwischt'), 6000); this.g.insGefaengnis({ art: 'regel', nr: 5 });
  }
  // Doppelgänger gefunden → für immer frei (mit Partner: beide müssen da sein)
  gefunden() {
    const p = this.partner(); const f = p && this.g.freunde.get(p.id)?.daten;
    if (p && f && !(f.ort === 'innen' && f.io === 'doppelgaenger') && Math.hypot((f.x || 0) - this.g.innenOrt.x, (f.z || 0) - this.g.innenOrt.z) > 25) { sag('⏳ ' + t('g_warte_partner', { name: this.partnerName() }), 5000); return; }
    this.s = { schritt: 'frei', fertig: true }; this.doppelZeigen(false); this.g.navi.stop(); this.g.karte.route = null; $('ziel-anzeige').hidden = true;
    const bonus = 500; this.g.stand.geld += bonus; this.g.hudAktualisieren(); SFX.wunsch?.(); if (p) this.senden({ was: 'frei' });
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '🎉🕊️🎉'), el('div', { class: 'info-zeile', style: 'font-size:24px;font-weight:900' }, t('g_fuer_immer_frei')), el('div', { class: 'info-zeile' }, `🪙 +${geld(bonus)}`),
      el('div', { class: 'knopf-reihe' }, knopf('🥳 ' + t('ok'), () => schliessePanel(), 'gruen')));
    panel('🎭 ' + t('g_titel'), inhalt); sprich(null, t('g_fuer_immer_frei'));
  }
  doppelAktion() { return this.innenAktion({ doppel: true }); }
  aktion() { return null; }
  // Nachrichten vom Partner (Mehrspieler)
  netz(von, d) {
    const s = this.g.stand;
    if (d.was === 'hilfe') { sag('📢 ' + t('g_partner_hilfe', { name: this.g.spielerName(this.CFG.spieler.spieler.find(x => x.id === von)) }), 9000); this.g.navigiere('polizei'); }
    else if (d.was === 'geld') { s.geld += d.betrag; this.g.hudAktualisieren(); toast(`🪙 +${d.betrag}`); }
    else if (d.was === 'gefaengnis') { this.s = { schritt: 'gefaengnis' }; this.g.insGefaengnis({ art: 'regel', nr: 5 }); }
    else if (d.was === 'doppel') { if (s.gefaengnis) this.g.freilassen(); this.s = { schritt: 'flucht', start: Date.now() }; this.doppelZeigen(true); sag('👣 ' + t('g_folge'), 7000); }
    else if (d.was === 'frei') { this.s = { schritt: 'frei', fertig: true }; this.doppelZeigen(false); sag('🎉 ' + t('g_fuer_immer_frei'), 8000); }
  }
  // Beim Laden des Spielstands
  start() { const s = this.s; if (s?.schritt === 'flucht') { this.doppelZeigen(true); s.start = Date.now(); } if (s?.schritt === 'umstellt') this.autosUmsHaus(true); }
}

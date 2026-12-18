// Job Pizza-Fahrer: In der Pizzeria einen Auftrag holen, ins Auto, GPS zeigt die Lieferadresse,
// abliefern → 1000 (config/jobs.json), dann kommt gleich der nächste Auftrag.
// An der Tür kann man die Adresse vorlesen → kleiner Lern-Bonus (nie Strafe).
import * as THREE from '../vendor/three.module.min.js';
import { t, geld } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { sprich, SFX } from './sound.js';
import { artikel, mat } from './models.js';

export function pizzaEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const J = () => CFG.jobs?.pizza || { lohn: 1000, abstandMin: 200, abstandMax: 750, bonusVorlesen: 50 };
  const sag = (text, ms = 6000) => { sprechblase(text, ms); sprich(null, text); };

  // Lieferadresse: ein Punkt auf einer benannten Strasse, nicht zu nah und nicht zu weit von der Pizzeria
  P.pizzaZiel = function () {
    const piz = this.orte.find(o => o.id === 'pizzeria') || { x: this.p.x, z: this.p.z }; const nodes = CFG.stadt.graph.nodes; const j = J();
    for (let versuch = 0; versuch < 400; versuch++) {
      const i = (Math.random() * nodes.length) | 0; if (this.navi.adj[i].length < 1) continue; const [x, z] = nodes[i];
      const d = Math.hypot(x - piz.x, z - piz.z); if (d < j.abstandMin || d > j.abstandMax) continue;
      const s = this.strassen.bei(x, z, true, true); if (!s || s.d > 12 || !s.name) continue;
      const stelle = this.strassenStelle(x, z, true); if (!stelle) continue;
      return { x: stelle.x, z: stelle.z, strasse: s.name, nr: 1 + ((Math.random() * 60) | 0) };
    }
    return null;
  };

  P.pizzaStart = function () {
    const z = this.pizzaZiel(); if (!z) { toast('🍕 …'); return; }
    const st = this.stand; st.job = { art: 'pizza', ...z, nr0: (st.job?.nr0 || 0) + 1 };
    this.pizzaMarker(); schliessePanel();
    const adr = `${z.strasse} ${z.nr}`;
    sag('🍕 ' + t('pizza_auftrag', { a: adr }), 7000);
    if (!this.imAuto && this.wo === 'welt') setTimeout(() => toast('🚗 ' + t('pizza_insauto'), 3500), 2500);
    if (this.wo === 'welt') this.navigiere(this.pizzaOrt());
    this.speichern(); this.hudAktualisieren();
  };
  P.pizzaOrt = function () { const j = this.stand.job; if (j?.art !== 'pizza') return null; return { id: 'pizza', name: `${j.strasse} ${j.nr}`, icon: '🍕', farbe: '#c0392b', x: j.x, z: j.z, sprach: null }; };
  P.pizzaMarker = function () {
    if (this.pizzaM) { this.welt.remove(this.pizzaM); this.pizzaM = null; }
    const j = this.stand.job; if (j?.art !== 'pizza') return;
    const g = new THREE.Group(); g.position.set(j.x, 0, j.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.2, 40), new THREE.MeshBasicMaterial({ color: '#e74c3c', transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
    const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 8), mat('#e74c3c', { e: '#e74c3c', ei: 0.8 })); saeule.position.y = 3; g.add(saeule);
    const box = artikel({ art: 'pizzakarton' }); box.scale.setScalar(2.2); box.position.y = 6.4; g.add(box); g.userData.box = box;
    this.welt.add(g); this.pizzaM = g;
  };
  P.pizzaUpdate = function (dt) {
    if (this.pizzaM) { const b = this.pizzaM.userData.box; b.rotation.y += dt * 1.5; b.position.y = 6.4 + Math.sin(this.zeit * 2) * 0.3; }
    const j = this.stand.job; $('job-chip').hidden = j?.art !== 'pizza'; if (j?.art === 'pizza') $('job-text').textContent = `🍕 ${j.strasse} ${j.nr}`;
  };
  P.pizzaNah = function () { const j = this.stand.job; if (j?.art !== 'pizza' || this.wo !== 'welt') return false; const pos = this.imAuto ? this.auto : this.p; return Math.hypot(j.x - pos.x, j.z - pos.z) < (this.imAuto ? 10 : 5); };

  // Abliefern: Adresse vorlesen (freiwillig, Bonus) und 1000 bekommen
  P.pizzaAbliefern = function () {
    const j = this.stand.job; if (!j) return; const adr = `${j.strasse} ${j.nr}`; let bonus = 0, fertig = false;
    const zahlen = () => {
      if (fertig) return; fertig = true; const st = this.stand; const lohn = J().lohn + bonus; st.geld += lohn; st.pizzen = (st.pizzen || 0) + 1; st.job = null;
      if (this.pizzaM) { this.welt.remove(this.pizzaM); this.pizzaM = null; } this.navi.stop(); this.karte.route = null; $('ziel-anzeige').hidden = true; this.autopilot = false;
      SFX.kauf(); schliessePanel(); sag('🍕 ' + t('pizza_danke', { x: geld(lohn) }), 5000); this.hudAktualisieren(); this.speichern();
      setTimeout(() => { if (!this.stand.job && !this.stand.gefaengnis) this.pizzaStart(); }, 5500); // nächster Auftrag
    };
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '🍕'), el('div', { class: 'info-zeile', style: 'font-size:20px' }, t('pizza_tuer')),
      el('div', { class: 'lern-wort', dir: 'auto' }, adr));
    const knoepfe = el('div', { class: 'knopf-reihe' });
    if (this.lernen?.sprechenPruefen) knoepfe.append(knopf('🎤 ' + t('vorlesen_bonus', { x: J().bonusVorlesen }), async (e) => {
      const b = e.currentTarget; b.classList.add('hoert'); const ok = await this.lernen.sprechenPruefen(adr, 'de'); b.classList.remove('hoert');
      if (ok) { bonus = J().bonusVorlesen; toast('⭐ +' + bonus); setTimeout(zahlen, 700); } else toast('🙂 ' + t('nochmal_oder_weiter'), 2500);
    }, 'blau'));
    knoepfe.append(knopf('🍕 ' + t('pizza_abgeben', { x: geld(J().lohn) }), zahlen, 'gruen'));
    inhalt.append(knoepfe); panel('🍕 ' + t('pizza_job'), inhalt); sprich(null, t('pizza_tuer'));
  };
  P.pizzaStopp = function () { this.stand.job = null; if (this.pizzaM) { this.welt.remove(this.pizzaM); this.pizzaM = null; } this.navi.stop(); this.karte.route = null; $('ziel-anzeige').hidden = true; this.speichern(); this.hudAktualisieren(); };
  P.pizzaPanel = function () {
    const j = this.stand.job;
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '🧑‍🍳'), el('div', { class: 'info-zeile', style: 'font-size:20px' }, t('pizza_erklaerung', { x: geld(J().lohn) })),
      el('div', { class: 'knopf-reihe' }, j ? knopf('✖ ' + t('pizza_stopp'), () => { this.pizzaStopp(); schliessePanel(); }, 'rot') : knopf('🍕 ' + t('pizza_los'), () => this.pizzaStart(), 'gruen bank-gross')));
    panel('🍕 ' + t('pizza_job'), inhalt); sprich(null, t('pizza_erklaerung', { x: J().lohn }));
  };
}

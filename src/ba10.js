// Bauauftrag 10 (24.12.2026, 22:00) – Ryans neue Wünsche + Bugs, von Papa freigegeben. Teil 1.
// Grundregeln: keine Waffen, kein Schlagen/Töten, nichts Gruseliges, keine echten Marken/Personen, kein Beschuldigen, kein Gefängnis für Unschuldige.
// B1 Mikrofon: Drücken-zum-Sprechen, Lautstärke-Schwelle/Rauschfilter (ki.js), bei Unsicherheit nachfragen statt ablehnen,
//    «Dein Wunsch ist mein Befehl» erst NACH erkanntem Wunsch. Wolken-Haus hört nicht mehr freihändig alles mit.
// 1) Superkraft-Knopf gross und gut sichtbar  2) Teleport «Reise» per Mikrofon  3) Super-Glanz («Wer ist denn das?»)  4) Unsichtbar (an/aus)
// 6) Lava-Parkour (Spiel-Lava = Erdbeer-Pudding, 13 s Warte-Box, oben 1 sicherer Wunsch)  7) Start: Eltern geben Name + Alter ein, kurze Eltern-Info
// 9) Polizei klopft freundlich  11) Haus: vorhanden (haus8.js: gross, Lift, Zimmer) – Hinweis im Haus.
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sprichRolle } from './sound.js';
import { hoere, kannHoeren, HOER, haltenKnopf } from './ki.js';
import { verboten, verbotenWort, faehigkeit, erkenneBreit, besteVariante } from './ba8b.js';
import { schildTextur } from './textures.js';
import { mat } from './models.js';
import { t10 } from './texte10.js';

const norm = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
function lev(a, b) { const m = a.length, n = b.length; if (!m || !n) return m + n; let v = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const w = [i]; for (let j = 1; j <= n; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = w; } return v[n]; }
// Kraft-Wörter, die oft falsch verstanden werden («liegen» statt «fliegen») → nachfragen
const KRAFTWORT = [['fliegen', 'fliegen'], ['flieg', 'fliegen'], ['fly', 'fly'], ['flying', 'fly'], ['schnell', 'super schnell'], ['unsichtbar', 'unsichtbar'], ['invisible', 'invisible'], ['springen', 'hoch springen'], ['riesig', 'riesig'], ['superkraft', 'Superkraft'], ['طيران', 'طيران'], ['اطير', 'طيران']];
export function aehnlicheKraft(text) {
  const tok = norm(text).trim().split(' ').filter(w => w.length >= 3);
  for (const w of tok) for (const [k, wunsch] of KRAFTWORT) { if (w === k) continue; const d = lev(w, k); if (d <= (k.length >= 6 ? 2 : 1) && Math.abs(w.length - k.length) <= 2) return { wort: k, wunsch }; }
  return null;
}
const PRIVAT = /(\b\d[\d\s/-]{5,}\d\b|@|\badresse\b|\baddress\b|\bstrasse\s*\d|\bstreet\b|\bwohne in\b|\bi live (at|in)\b|\bpasswort\b|\bpassword\b|\btelefonnummer\b|\bphone number\b|\bmeine nummer\b|\bnachname\b|\bsurname\b|\bschule heisst\b|\bmy school\b|عنواني|رقمي|كلمة السر)/i;
export const istPrivat = x => PRIVAT.test(String(x || '').normalize('NFC'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function textSprite(text, w = 3) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffffffee'; x.strokeStyle = '#333'; x.lineWidth = 6; x.beginPath(); x.roundRect(6, 6, 500, 100, 40); x.fill(); x.stroke();
  x.fillStyle = '#222'; x.font = 'bold 44px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 58, 480); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(w, w / 4, 1); s.renderOrder = 6; return s; }

export function ba10Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba10 = Object.assign({ sicher: 0.6, maxWoerter: 7, lavaWarteSek: 13, kraftMinuten: 15, glanzSek: 8, wolkenFreihaendig: false }, CFG.ba10 || {});
  const darf = g => !!g.ba9Darf?.();

  // ================= B1: MIKROFON – nur klare, nahe Sprache, nachfragen statt ablehnen =================
  P.wunschHoerenBest = async function (onZ, opts = {}) { const roh = await hoere(onZ, undefined, 3, opts); const t = besteVariante(roh, x => !!(this.w7Erkennen(x) || erkenneBreit(x)?.genau || faehigkeit(x))); this.letzteVarianten = roh; return t; };
  P.ba10Frage = function (frage) {
    return new Promise(res => {
      $('ba10-frage')?.remove(); SFX.klick?.();
      const ende = (w) => { box.remove(); res(w); };
      const ja = knopf('✅ ' + t10('ja'), () => ende(true), 'gruen'); ja.id = 'ba10-ja';
      const nein = knopf('❌ ' + t10('nein'), () => ende(false), 'rot'); nein.id = 'ba10-nein';
      const box = el('div', { class: 'ba10-frage', id: 'ba10-frage' }, el('div', { class: 'ba10-frage-t' }, '🤔 ' + frage), el('div', { class: 'knopf-reihe' }, ja, nein));
      document.body.append(box); sprich(null, frage);
    });
  };
  // Prüft einen gehörten Wunsch. ausfuehren(text) erfüllt ihn. Gibt zurück: 'ok' | 'frage' | 'nein' | 'leer'
  P.ba10MicPruefen = async function (text, aus, ausfuehren) {
    const sag = m => { if (aus) aus.textContent = m; sprich(null, m.replace(/^\S+\s/, '')); };
    text = String(text || '').trim(); const H = HOER; const w = text.split(/\s+/).filter(Boolean).length;
    (this.ba10MicLog ||= []).push({ text, sicher: H.sicher, pegel: H.pegel, leise: H.leise, w }); if (this.ba10MicLog.length > 40) this.ba10MicLog.shift();
    // Bauauftrag 11: Hinweis «nichts gehört» höchstens EINMAL laut, danach nur still als Text
    if (!text) { const m = '🤔 ' + (H.leise ? t10('mic_leise') : t10('nochmal')); if (aus) aus.textContent = m; if (!H.blockiert && !P.ba11HinweisGesagt) { P.ba11HinweisGesagt = true; sprich(null, m.replace(/^\S+\s/, '')); } this.ba11StillHinweise = (this.ba11StillHinweise || 0) + 1; return 'leer'; }
    const unsicher = (H.sicher !== null && H.sicher > 0 && H.sicher < CFG.ba10.sicher) || w > CFG.ba10.maxWoerter;
    const fk = faehigkeit(text);
    if (verboten(text) && !fk) {
      if (unsicher) { const ja = await this.ba10Frage(t10('frage_gesagt', { x: text })); if (!ja) { sag('🙂 ' + t10('nochmal')); return 'frage'; } }
      this.wunschAblehnen?.(text, 'mikrofon'); sag('🙂 ' + t10('sanft_nein')); return 'nein';
    }
    const erkannt = fk || this.w7Erkennen?.(text) || erkenneBreit(text)?.genau;
    if (erkannt) { if (unsicher && !(await this.ba10Frage(t10('frage_gesagt', { x: text })))) { sag('🙂 ' + t10('nochmal')); return 'frage'; } ausfuehren(text); return 'ok'; }
    const ae = aehnlicheKraft(text);
    if (ae) { if (await this.ba10Frage(t10('frage_gesagt', { x: ae.wunsch }))) { ausfuehren(ae.wunsch); return 'ok'; } sag('🙂 ' + t10('nochmal')); return 'frage'; }
    if (unsicher) { sag('🤔 ' + t10('unsicher') + ' ' + t10('nochmal')); return 'leer'; } // langer Satz ohne Wunsch = wahrscheinlich Hintergrund
    ausfuehren(text); return 'ok';
  };
  // Admin-Wunsch: Mikrofon wird zu «Drücken zum Sprechen», danach Prüfung, «Dein Wunsch ist mein Befehl» erst nach dem Erkennen
  const altAdminWunsch = P.adminWunsch;
  P.adminWunsch = function (text, quelle, aus, gehoert) {
    const r = altAdminWunsch.apply(this, arguments);
    if (r === true && quelle !== 'wunschcomputer') { const m = (aus?.textContent || '').replace(/^\S+\s/, ''); if (aus) aus.textContent = '✨ ' + t10('befehl') + ' ' + m; sprich(null, t10('befehl') + ' ' + m); this.ba10Befehle = (this.ba10Befehle || 0) + 1; }
    return r;
  };
  const altAdminPanel = P.adminPanel;
  P.adminPanel = function () {
    altAdminPanel.apply(this, arguments); const mic = $('admin-mic'), aus = $('admin-aus'), gehoert = $('admin-gehoert'); if (!mic || !aus) return;
    const m2 = mic.cloneNode(true); mic.replaceWith(m2); m2.title = t10('mic_halten');
    m2.after(el('div', { class: 'ba10-mic-hinweis', id: 'ba10-mic-hinweis' }, '👆 ' + t10('mic_halten')));
    haltenKnopf(m2, async (opts) => {
      if (m2.classList.contains('hoert')) return; this.rayanWachStop?.(); m2.classList.add('hoert'); aus.textContent = '👂 ' + this.ba8tx7('sprich_wunsch');
      const x = await this.wunschHoerenBest(z => { aus.textContent = '🗣️ ' + z.split('|')[0]; }, opts); m2.classList.remove('hoert');
      if (gehoert) gehoert.textContent = x ? '🗣️ ' + this.ba8tx('admin_gehoert', { x }) : '';
      await this.ba10MicPruefen(x, aus, (txt) => this.adminWunsch(txt, 'mikrofon', aus, gehoert));
    });
  };
  // Wolken-Haus: kein freihändiges Dauer-Zuhören mehr (hörte Papa, Adam, Autos) → grosser Knopf «gedrückt halten und sprechen»
  const altWolkenHoeren = P.wolkenHoeren;
  P.wolkenHoeren = function () {
    if (CFG.ba10.wolkenFreihaendig) return altWolkenHoeren.apply(this, arguments);
    const anzeige = () => $('wolken-anzeige') || (() => { const d = el('div', { class: 'wolken-anzeige', id: 'wolken-anzeige' }); document.body.append(d); return d; })();
    anzeige().textContent = '👆 ' + t10('mic_halten'); if ($('wolken-mic')) return;
    const b = el('button', { class: 'ba10-gross-mic', id: 'wolken-mic' }, '🎤', el('span', {}, t10('mic_halten'))); document.body.append(b);
    haltenKnopf(b, async (opts) => {
      if (b.classList.contains('hoert') || !kannHoeren()) return; b.classList.add('hoert'); anzeige().textContent = '👂 …';
      const x = await this.wunschHoerenBest(z => { anzeige().textContent = '🗣️ ' + z.split('|')[0]; }, opts); b.classList.remove('hoert');
      if (!(this.wo === 'innen' && this.innen?.welt8?.art === 'wolken')) return;
      await this.ba10MicPruefen(x, anzeige(), (txt) => { if (this.wolkenWunsch(txt)) { anzeige().textContent = '✨ ' + t10('befehl') + ' ' + anzeige().textContent.replace(/^\S+\s/, ''); sprich(null, t10('befehl') + ' ' + anzeige().textContent.replace(/^\S+\s/, '').replace(t10('befehl'), '')); this.ba10Befehle = (this.ba10Befehle || 0) + 1; } });
    });
  };
  const altRaus = P.raus;
  P.raus = function () { const r = altRaus.apply(this, arguments); if (this.wo === 'welt') { $('wolken-mic')?.remove(); $('wolken-anzeige')?.remove(); $('ba10-frage')?.remove(); } return r; };

  // ================= 1) SUPERKRAFT-KNOPF gross + neue Kräfte =================
  P.ba10KraftKnopf = function () {
    if (!darf(this)) return; const haupt = $('ba9-kraft'), mehr = $('ba9-mehr'); if (!haupt || !mehr || $('ba10-reise')) return;
    haupt.classList.add('ba10-haupt'); haupt.replaceChildren(el('span', { class: 'ba10-ico' }, '⚡'), el('span', { class: 'ba10-lbl' }, t10('kraft')));
    const k = (id, txt, f) => el('button', { class: 'ba9-k ba10-k', id, onclick: e => { e.stopPropagation(); SFX.klick?.(); f(); } }, txt);
    mehr.prepend(k('ba10-reise', '🧭 ' + t10('reise'), () => this.ba10ReisePanel()), k('ba10-glanz', '🌟 ' + t10('glanz'), () => this.ba10Glanz()), k('ba10-unsichtbar', '👻 ' + t10('unsichtbar'), () => this.ba10Unsichtbar()));
  };

  // ================= 2) TELEPORT «Reise» =================
  const SYN = { zuhause: 'zuhause daheim home nach hause haus mein haus بيت البيت منزل', rathaus: 'rathaus burgermeister town hall city hall mayor بلدية البلدية', lava: 'lava parkour pudding lava parkour باركور حمم الحمم',
    polizei: 'polizei wache police station شرطة الشرطة', kaufhaus: 'kaufhaus einkaufen department store mall shop متجر مول', kino: 'kino spiel kino cinema سينما', bank: 'bank بنك', schule: 'schule school مدرسة', park: 'park garten حديقة', platz: 'platz mitte zentrum center ساحة' };
  P.ba10Orte = function () {
    const L = (this.ortFuerGps?.() || []).map(o => ({ ...o }));
    const R = this.ba9Rathaus; if (R && !L.some(o => o.id === 'rathaus9')) L.push({ id: 'rathaus9', name: t10('reise') && (getLang() === 'en' ? 'Town hall' : getLang() === 'ar' ? 'البلدية' : 'Rathaus'), icon: '🏛️', x: R.tuer.x, z: R.tuer.z });
    return L;
  };
  P.ba10OrtFinden = function (text) {
    const n = norm(text); if (n.trim().length < 2) return null; const L = this.ba10Orte();
    const passt = (o) => { const namen = [o.name, o.id, SYN[o.id] || '', ...Object.entries(SYN).filter(([k]) => (o.id || '').includes(k)).map(([, v]) => v)].join(' ');
      const nn = norm(o.name); if (nn.trim().length > 2 && n.includes(nn)) return 3;
      const toks = norm(namen).trim().split(' ').filter(w => w.length >= 3); let best = 0; for (const w of toks) { if (n.includes(' ' + w + ' ') || n.includes(' ' + w)) best = Math.max(best, 2); else for (const v of n.trim().split(' ')) if (v.length >= 4 && lev(v, w) <= 1) best = Math.max(best, 1); } return best; };
    let best = null, bp = 0; for (const o of L) { const p = passt(o); if (p > bp) { bp = p; best = o; } } return best;
  };
  P.ba10Reisen = function (o) {
    if (!o) return false; if (this.wo === 'innen') this.raus(); if (this.imAuto) { /* mit dem Auto mitreisen */ }
    if (this.wo !== 'welt') return false; this.beamen(o); this.ba10Reisen_n = (this.ba10Reisen_n || 0) + 1; this.ba10LetzteReise = o.id;
    const m = t10('reise_da', { x: `${o.icon || ''} ${o.name}` }); sprechblase('🧭 ' + m, 3500); sprich(null, m); return true;
  };
  P.ba10ReisePanel = function () {
    const st = el('div', { class: 'info-zeile', id: 'ba10-r-status' }, t10('reise_info'));
    const mic = el('button', { class: 'ba10-gross-mic im-panel', id: 'ba10-r-mic' }, '🎤', el('span', {}, t10('mic_halten')));
    haltenKnopf(mic, async (opts) => { if (mic.classList.contains('hoert')) return; mic.classList.add('hoert'); st.textContent = '👂 …'; const x = await hoere(z => { st.textContent = '🗣️ ' + z; }, undefined, 3, opts); mic.classList.remove('hoert');
      const varianten = String(x || '').split('|'); let o = null; for (const v of varianten) { o = this.ba10OrtFinden(v); if (o) break; }
      if (o) { schliessePanel(); this.ba10Reisen(o); } else { st.textContent = '🤔 ' + (HOER.leise ? t10('mic_leise') : t10('reise_nicht')); sprich(null, st.textContent.replace(/^\S+\s/, '')); } });
    const liste = el('div', { class: 'ba10-orte' }, ...this.ba10Orte().map(o => { const b = knopf(`${o.icon || '📍'} ${o.name}`, () => { schliessePanel(); this.ba10Reisen(o); }, 'blau'); b.dataset.ort = o.id; return b; }));
    panel('🧭 ' + t10('reise'), el('div', { class: 'ba10-reise' }, kannHoeren() ? mic : '', st, liste));
  };

  // ================= 3) SUPER-GLANZ =================
  P.ba10Glanz = function () {
    if (!darf(this)) return 0; const F = this.ba9Farbe(), sc = this.wo === 'innen' ? this.innen?.scene : this.welt; if (!sc) return 0;
    const blitz = el('div', { class: 'ba10-glanz-blitz', style: `--f:${F.a}` }); document.body.append(blitz); setTimeout(() => blitz.remove(), 2600);
    const L = new THREE.PointLight(F.glanz || '#fff', 60, 40); L.position.set(this.p.x, this.p.y + 2, this.p.z); sc.add(L);
    const geo = new THREE.BufferGeometry(), pos = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, r = 0.4 + Math.random() * 1.6, y = Math.random() * 3; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const pt = new THREE.Points(geo, new THREE.PointsMaterial({ color: F.a, size: 0.14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pt.position.set(this.p.x, this.p.y, this.p.z); sc.add(pt);
    if (this.ba9AuraObj) this.ba9AuraObj.g.scale.setScalar(2.2);
    (this.ba10Effekte ||= []).push({ t: 0, bis: CFG.ba10.glanzSek, f: (e, dt) => { L.position.set(this.p.x, this.p.y + 2, this.p.z); pt.position.set(this.p.x, this.p.y, this.p.z); pt.rotation.y += dt * 2; L.intensity = 60 * (1 - e.t / e.bis) + 10; },
      ende: () => { sc.remove(L); sc.remove(pt); geo.dispose(); if (this.ba9AuraObj) this.ba9AuraObj.g.scale.setScalar(1); } });
    const leute = (this.ba9Leute?.(30) || []).slice(0, 8); const rufe = t10('glanz_ruf');
    leute.forEach((x, i) => { const o = x.obj; if (x.n) x.n.pause = Math.max(x.n.pause || 0, 6); o.rotation.y = Math.atan2(this.p.x - o.position.x, this.p.z - o.position.z);
      if (i < 4) { const s = textSprite(rufe[i % rufe.length], 3.2); s.position.y = 2.9 / (o.scale.y || 1); o.add(s); setTimeout(() => o.remove(s), 4500); }
      this.ba9Reaktion?.(x, 'staunen', 5); });
    if (leute.length) setTimeout(() => sprichRolle(rufe[0], { pitch: 1.15, rate: 1.05 }, getLang()), 600);
    SFX.wunsch?.(); this.ba10GlanzZahl = (this.ba10GlanzZahl || 0) + 1; this.ba10GlanzLeute = leute.length; return leute.length;
  };

  // ================= 4) UNSICHTBAR (an/aus) =================
  P.ba10Unsichtbar = function (an) {
    if (!darf(this)) return false; const kr = this.stand.ba8Kraft = { ...(this.stand.ba8Kraft || {}) };
    const jetzt = (kr.unsichtbarBis || 0) > Date.now(); an = an ?? !jetzt; kr.unsichtbarBis = an ? Date.now() + CFG.ba10.kraftMinuten * 60000 : 0;
    this.kraftAnwenden?.(); if (this.ba9AuraObj) this.ba9AuraObj.g.visible = !an; for (const gd of this.ba9Guards || []) gd.f.group.visible = !an;
    const m = an ? t10('uns_an') : t10('uns_aus'); sprechblase('👻 ' + m, 3000); sprich(null, m); $('ba10-unsichtbar')?.classList.toggle('aktiv', an); this.speichern?.(); return an;
  };

  // ================= 9) POLIZEI KLOPFT FREUNDLICH =================
  const altTuer = P.tuerGespraech;
  P.tuerGespraech = function (opts = {}) {
    const r = altTuer.apply(this, arguments);
    const kopf = $('tuer-kopf'); if (kopf) { kopf.textContent = '👮‍♂️😊🚪'; kopf.classList.add('ba10-freundlich'); }
    return r;
  };

  // ================= Zeitlich begrenzte Kräfte (Lava-Wunsch: 15 Minuten) =================
  P.ba10ZeitKraft = function (k, min) {
    const kr = this.stand.ba8Kraft = { ...(this.stand.ba8Kraft || {}) }; const z = this.stand.ba10Zeit ||= {};
    if (!z[k]) z[k] = { vorher: k === 'fliegen' ? !!kr.fliegen : k === 'schnell' ? kr.schnell : kr.sprung };
    z[k].bis = Date.now() + min * 60000;
    if (k === 'fliegen') kr.fliegen = true; else if (k === 'schnell') kr.schnell = Math.max(kr.schnell || 1, 1.8); else if (k === 'sprung') kr.sprung = Math.max(kr.sprung || 1, 2.5);
    this.kraftAnwenden?.(); this.speichern?.();
  };
  P.ba10ZeitPruefen = function () {
    const z = this.stand.ba10Zeit; if (!z) return; const kr = this.stand.ba8Kraft ||= {}; let geaendert = false;
    for (const k of Object.keys(z)) if (z[k].bis < Date.now()) { if (k === 'fliegen') { if (!z[k].vorher) kr.fliegen = false; } else if (k === 'schnell') kr.schnell = z[k].vorher; else kr.sprung = z[k].vorher; delete z[k]; geaendert = true; }
    if (geaendert) { this.kraftAnwenden?.(); this.speichern?.(); }
  };

  // ================= 6) LAVA-PARKOUR =================
  // Strassen und Gehwege zählen in der Stadt als «frei» – für Becken, Dorf und Kino eine Karte, wo Strassen sind (einmal berechnet)
  P.ba10StrassenMaske = function () {
    const S = this.stadt; if (S.ba10Maske) return S.ba10Maske; const M = new Uint8Array(S.W * S.H);
    for (const r of S.d.roads || []) { const rad = Math.ceil((r.w || 6) / 2 + 3.5); for (let k = 0; k + 1 < r.p.length; k++) { const [ax, az] = r.p[k], [bx, bz] = r.p[k + 1]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let q = 0; q <= n; q++) { const x = ax + (bx - ax) * q / n - S.x0, z = az + (bz - az) * q / n - S.z0; const i0 = Math.floor(x), j0 = Math.floor(z);
        for (let j = Math.max(0, j0 - rad); j <= Math.min(S.H - 1, j0 + rad); j++) for (let i = Math.max(0, i0 - rad); i <= Math.min(S.W - 1, i0 + rad); i++) M[j * S.W + i] = 1; } } }
    return (S.ba10Maske = M);
  };
  P.ba10FreieFlaeche = function (x0, z0, r) {
    const S = this.stadt, M = this.ba10StrassenMaske(); const strasse = (x, z) => { const i = Math.floor(x - S.x0), j = Math.floor(z - S.z0); return i < 0 || j < 0 || i >= S.W || j >= S.H || M[j * S.W + i] === 1; };
    const frei = (x, z) => { for (let dx = -r; dx <= r; dx += 2) for (let dz = -r; dz <= r; dz += 2) if (!S.frei(x + dx, z + dz) || strasse(x + dx, z + dz)) return false; return true; };
    for (let rad = 0; rad < 400; rad += 5) for (let a = 0; a < 6.28; a += rad ? 6 / rad : 7) { const x = x0 + Math.cos(a) * rad, z = z0 + Math.sin(a) * rad; if (frei(x, z)) return { x, z }; }
    return null;
  };
  P.ba10LavaBauen = function () {
    const P0 = this.stadt?.d?.platz; if (!P0 || this.ba10Lava) return; const f = this.ba10FreieFlaeche(P0.x - 60, P0.z + 50, 9); if (!f) return;
    const gr = new THREE.Group(); gr.position.set(f.x, 0, f.z); this.welt.add(gr); const S = 7; // Becken ±7 m
    // Spiel-Lava: leuchtender, blubbernder Erdbeer-Pudding (pink-orange, mit Herzchen-Blasen) – nicht gruselig
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#ff7a59'); g.addColorStop(0.5, '#ff9e5e'); g.addColorStop(1, '#ff6f91'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,${200 + (i % 50)},150,0.55)`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 0, 6.28); x.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ff6a3d', emissiveIntensity: 0.55, roughness: 0.4 })); lava.rotation.x = -Math.PI / 2; lava.position.y = 0.06; lava.name = 'ba10-lava'; gr.add(lava);
    for (const [w, d, px, pz] of [[S * 2 + 1, 0.5, 0, -S - 0.25], [S * 2 + 1, 0.5, 0, S + 0.25], [0.5, S * 2, -S - 0.25, 0], [0.5, S * 2, S + 0.25, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, d), mat('#8d99ae')); r.position.set(px, 0.22, pz); gr.add(r); }
    // Steine (Plattformen) im Zickzack nach oben; Start bei (-5,-5) unten, Ziel oben in der Mitte
    const steine = [], pfad = [[-5, -5, 0.35, 1.3], [-2.6, -5.2, 1.3, 1], [-0.2, -4.6, 2.2, 1], [2.2, -4.0, 3.1, 0.95], [4.4, -2.4, 4.0, 0.95], [4.6, 0.3, 4.9, 0.9], [3.2, 2.6, 5.8, 0.9], [0.6, 3.8, 6.7, 0.9], [-2.0, 3.0, 7.6, 0.9], [-3.6, 0.8, 8.5, 0.9], [-1.6, -0.8, 9.4, 0.95], [0.8, 0.2, 10.3, 1.5]];
    pfad.forEach(([sx, sz, top, r], i) => { const ziel = i === pfad.length - 1, start = i === 0; const h = start ? top : 0.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 18), mat(ziel ? '#ffd23f' : start ? '#6ab04c' : ['#a29bfe', '#74b9ff', '#81ecec', '#ffeaa7'][i % 4], { r: 0.5 }));
      m.position.set(sx, top - h / 2, sz); gr.add(m); if (!start) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, top - 0.5, 8), mat('#dfe6e9')); st.position.set(sx, (top - 0.5) / 2, sz); gr.add(st); }
      steine.push({ x: f.x + sx, z: f.z + sz, top, r: r + 0.15, ziel, start }); });
    const fahne = new THREE.Group(); const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), mat('#fff')); stange.position.y = 1.2; fahne.add(stange); const tuch = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ color: '#ff4fa3', side: THREE.DoubleSide })); tuch.position.set(0.5, 2.1, 0); fahne.add(tuch);
    const z0 = pfad[pfad.length - 1]; fahne.position.set(z0[0], z0[2], z0[1]); gr.add(fahne);
    const stern = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), mat('#ffd23f', { e: '#ffb300', ei: 0.8, m: 0.6 })); stern.position.set(z0[0] - 0.6, z0[2] + 1.2, z0[1]); gr.add(stern);
    // Warte-Box (Glas) neben dem Becken + Schild
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 2.4), new THREE.MeshStandardMaterial({ color: '#bde0fe', transparent: true, opacity: 0.35, roughness: 0.1 })); box.position.set(-S - 3, 1.3, S - 2); gr.add(box);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: schildTextur(t10('lava'), '🧗', '#e17055'), transparent: true })); schild.position.set(-S - 1.2, 2.6, -S - 1.2); schild.rotation.y = Math.PI / 4; gr.add(schild);
    this.ba10Lava = { gr, x: f.x, z: f.z, S, steine, lava, tex, stern, box: { x: f.x - S - 3, z: f.z + S - 2 }, start: steine[0], aktion: { x: f.x - S - 1.2, z: f.z - S - 1.2 } };
  };
  P.ba10LavaUpdate = function (dt) {
    const L = this.ba10Lava; if (!L) return; L.tex.offset.x += dt * 0.03; L.tex.offset.y += dt * 0.02; L.stern.rotation.y += dt * 2;
    const W = this.ba10LavaWarte; if (W) { const rest = Math.ceil((W.bis - performance.now()) / 1000); const e = $('ba10-lava-box'); if (e) e.textContent = '⏳ ' + t10('lava_rein', { n: Math.max(0, rest) });
      if (rest <= 0) { this.ba10LavaWarte = null; $('ba10-lava-box')?.remove(); const s = L.start; this.p.x = s.x; this.p.z = s.z; this.p.y = s.top; this.p.vy = 0; this.ba10LavaZiel = false; sprechblase('🧗 ' + t10('lava_start'), 3000); sprich(null, t10('lava_start')); } }
  };
  // Steine tragen das Kind; Plumps in den Pudding → Warte-Box
  const altZuFuss = P.zuFuss;
  P.zuFuss = function (dt) {
    const L = this.ba10Lava, W = this.ba10LavaWarte;
    if (W && this.wo === 'welt') { this.p.x = L.box.x; this.p.z = L.box.z; this.p.y = 0; this.p.vy = 0; this.fig.group.position.set(this.p.x, 0, this.p.z); this.fig.update(dt, 0, false); return; }
    const vorY = this.p.y; altZuFuss.call(this, dt); this.ba10AufStein = null;
    if (!L || this.wo !== 'welt' || this.imAuto) return;
    const p = this.p, dx = p.x - L.x, dz = p.z - L.z; if (Math.abs(dx) > L.S + 3 || Math.abs(dz) > L.S + 3) return;
    const fliegt = (this.flugH || 0) > 0.05;
    for (const s of L.steine) { if (Math.hypot(p.x - s.x, p.z - s.z) > s.r) continue; if (vorY >= s.top - 0.45 && p.y <= s.top + 0.02 && p.vy <= 0.01) { p.y = s.top; p.vy = 0; this.ba10AufStein = s; this.fig.group.position.y = s.top; } }
    const s = this.ba10AufStein;
    if (s?.start) { this.ba10LavaZiel = false; if (!this.ba10LavaLaeuft) { this.ba10LavaLaeuft = true; this.ba10LavaT0 = performance.now(); } }
    if (s?.ziel && !this.ba10LavaZiel) { this.ba10LavaZiel = true; this.ba10LavaLaeuft = false; if (fliegt) { sprechblase('🙂 ' + (getLang() === 'de' ? 'Ohne Fliegen schaffen – dann gibt es den Wunsch!' : getLang() === 'en' ? 'Make it without flying to get the wish!' : 'اصعد بدون طيران لتحصل على الأمنية!'), 3500); } else this.ba10LavaOben(); }
    if (!s && !fliegt && p.y <= 0.06 && Math.abs(dx) < L.S - 0.2 && Math.abs(dz) < L.S - 0.2) this.ba10LavaRein();
  };
  const altSpringen = P.springen;
  P.springen = function () { if (this.ba10LavaWarte) return; if (this.ba10AufStein && !this.imAuto) { const h = CFG.bewegung?.sprungHoehe || 5; this.p.vy = Math.sqrt(2 * 18 * Math.min(h, 3.2)); this.ba10AufStein = null; SFX.sprung?.(); return; } return altSpringen.apply(this, arguments); };
  P.ba10LavaRein = function () {
    const L = this.ba10Lava; if (!L || this.ba10LavaWarte) return; this.ba10LavaPlumps = (this.ba10LavaPlumps || 0) + 1; this.ba10LavaLaeuft = false; SFX.bums?.();
    this.ba10LavaWarte = { bis: performance.now() + CFG.ba10.lavaWarteSek * 1000 };
    $('ba10-lava-box')?.remove(); document.body.append(el('div', { class: 'ba10-lava-box', id: 'ba10-lava-box' }, '⏳ ' + t10('lava_rein', { n: CFG.ba10.lavaWarteSek })));
    sprich(null, t10('lava_rein', { n: CFG.ba10.lavaWarteSek }));
  };
  P.ba10LavaOben = function () {
    const sek = this.ba10LavaT0 ? Math.round((performance.now() - this.ba10LavaT0) / 1000) : null; this.ba10LavaGeschafft = (this.ba10LavaGeschafft || 0) + 1; SFX.wunsch?.();
    const W = [['fliegen', '🕊️'], ['schnell', '⚡'], ['sprung', '🦘'], ['geld', '🪙'], ['krone', '👑']];
    const reihe = el('div', { class: 'knopf-reihe ba10-lava-wahl' }, ...W.map(([id, ic]) => { const b = knopf(`${ic} ${t10('lava_w_' + id)}`, () => this.ba10LavaWunsch(id), 'gruen'); b.id = 'ba10-lw-' + id; return b; }));
    panel('🏁 ' + t10('lava'), el('div', {}, el('div', { class: 'info-zeile' }, '🎉 ' + t10('lava_oben') + (sek ? ' ' + t10('lava_zeit', { n: sek }) : '')), reihe)); sprich(null, t10('lava_oben'));
  };
  // nur sichere Wünsche, kein Admin, keine neuen Spiele
  P.ba10LavaWunsch = function (id) {
    const min = CFG.ba10.kraftMinuten;
    if (id === 'fliegen' || id === 'schnell' || id === 'sprung') this.ba10ZeitKraft(id, min);
    else if (id === 'geld') { this.stand.geld += 1000; this.hudAktualisieren?.(); }
    else if (id === 'krone') { this.stand.kleider = { ...(this.stand.kleider || {}), hut: 'krone', hutFarbe: '#f5c542' }; this.kleiderAnwenden?.(); }
    this.ba10LavaWunschZahl = (this.ba10LavaWunschZahl || 0) + 1; this.ba10LavaLetzter = id; this.speichern?.(); schliessePanel();
    const m = t10('lava_ok', { x: t10('lava_w_' + id) }); toast('✨ ' + m, 3500); sprich(null, m);
  };

  // ================= 7) START: Eltern geben Name + Alter ein =================
  P.ba10Eltern = function () { try { return JSON.parse(localStorage.getItem('iw-eltern-' + this.sp.id) || 'null'); } catch { return null; } };
  P.ba10ElternSpeichern = function (d) { try { localStorage.setItem('iw-eltern-' + this.sp.id, JSON.stringify(d)); } catch {} this.ba10Profil = d; if (d.name && d.name !== this.sp.name) { this.stand.anzeigeName = d.name.slice(0, 16); this.speichern?.(); } };
  P.ba10ElternStart = function (immer) {
    const d = this.ba10Eltern(); this.ba10Profil = d;
    if (!immer && (d || (navigator.webdriver && !/[?&]eltern=1/.test(location.search)))) { if (!d) this.ba10Profil = { name: this.sp.name, alter: null, chat: true, auto: true }; return Promise.resolve(this.ba10Profil); }
    return new Promise(res => {
      const ziel = $('laden-bildschirm') && !$('laden-bildschirm').hidden ? $('laden-bildschirm') : document.body; const sb = $('start-knopf'), fw = $('figur-start'); const sbW = sb?.hidden, fwW = fw?.hidden; if (sb) sb.hidden = true; if (fw) fw.hidden = true;
      const name = el('input', { type: 'text', id: 'ba10-e-name', class: 'rayan-feld', maxlength: '16', value: d?.name || this.sp.name, dir: 'auto' }), alter = el('input', { type: 'number', id: 'ba10-e-alter', class: 'rayan-feld', min: '3', max: '16', value: d?.alter || '' });
      const chat = el('input', { type: 'checkbox', id: 'ba10-e-chat' }); chat.checked = d?.chat ?? true;
      const meld = el('div', { class: 'info-zeile', id: 'ba10-e-meld' });
      const ok = knopf(t10('eltern_ok'), () => { const n = name.value.trim(), a = parseInt(alter.value, 10); if (!n || !a) { meld.textContent = '⚠️ ' + t10('eltern_fehlt'); return; }
        const p = { name: n, alter: a, chat: chat.checked, zeit: Date.now() }; this.ba10ElternSpeichern(p); box.remove(); if (sb) sb.hidden = sbW; if (fw) fw.hidden = fwW; if (a < 6) toast('👪 ' + t10('eltern_jung'), 5000); res(p); }, 'gruen bank-gross'); ok.id = 'ba10-e-ok';
      const box = el('div', { class: 'ba10-eltern', id: 'ba10-eltern' }, el('div', { class: 'h2' }, '👪 ' + t10('eltern_titel')), el('div', { class: 'ba10-eltern-info' }, t10('eltern_info')),
        el('label', {}, t10('eltern_name')), name, el('label', {}, t10('eltern_alter')), alter, el('label', { class: 'ba10-chk' }, chat, ' ' + t10('eltern_chat')), meld, ok);
      ziel.append(box);
    });
  };

  // ================= Einbau in den Spielablauf =================
  const altStart = P.w7Start;
  P.w7Start = function () {
    const r = altStart.apply(this, arguments);
    try { this.ba10LavaBauen(); } catch (e) { console.warn('lava', e); }
    try { this.ba10KraftKnopf(); } catch (e) { console.warn('kraftknopf', e); }
    if (this.netz && !this.netz.ba10) { const s0 = this.netz.senden.bind(this.netz); this.netz.senden = d => s0(d && !d.typ && this.figUnsichtbar ? { ...d, uns: 1 } : d); this.netz.ba10 = true; }
    if (!this.ba10Profil) this.ba10Profil = this.ba10Eltern() || { name: this.sp.name, alter: null, chat: true };
    return r;
  };
  const altWelt = P.w7Welt;
  P.w7Welt = function (dt) {
    const r = altWelt.apply(this, arguments);
    this.ba10LavaUpdate(dt); this.ba10EffekteUpdate(dt);
    if ((this.ba10ZeitT = (this.ba10ZeitT || 0) + dt) > 1) { this.ba10ZeitT = 0; this.ba10ZeitPruefen(); }
    for (const f of this.freunde?.values() || []) if (f.daten?.uns && f.fig.group.visible) f.fig.group.visible = false; else if (f.daten && !f.daten.uns && !f.fig.group.visible && !f.daten.io) f.fig.group.visible = true;
    return r;
  };
  const altInnen = P.w7Innen;
  P.w7Innen = function (dt) { const r = altInnen.apply(this, arguments); this.ba10EffekteUpdate(dt); if ($('wolken-mic') && !(this.innen?.welt8?.art === 'wolken')) $('wolken-mic').remove(); return r; };
  P.ba10EffekteUpdate = function (dt) { const L = this.ba10Effekte; if (!L?.length) return; for (const e of [...L]) { e.t += dt; e.f?.(e, dt); if (e.t >= e.bis) { e.ende?.(); L.splice(L.indexOf(e), 1); } } };
  const altWA = P.w7WeltAktion;
  P.w7WeltAktion = function (pos) {
    const L = this.ba10Lava; if (L && !this.ba10LavaWarte && Math.hypot(L.aktion.x - pos.x, L.aktion.z - pos.z) < 3.2) return { text: '🧗 ' + t10('lava'), f: () => { const s = L.start; this.p.x = s.x; this.p.z = s.z; this.p.y = s.top; this.p.vy = 0; sprechblase('🧗 ' + t10('lava_info'), 5000); sprich(null, t10('lava_info')); } };
    return altWA ? altWA.apply(this, arguments) : null;
  };
  const altGps = P.ortFuerGps;
  P.ortFuerGps = function () { const L = altGps.apply(this, arguments); const V = this.ba10Lava; if (V && !L.some(o => o.id === 'lava')) L.push({ id: 'lava', name: t10('lava'), icon: '🧗', farbe: '#e17055', x: V.aktion.x, z: V.aktion.z, sprach: 'weg_haus' }); return L; };
  const altNetz = P.netzDaten;
  P.netzDaten = function (von, d) { const r = altNetz.apply(this, arguments); if (d && !d.typ) { const f = this.freunde?.get(von); if (f) f.fig.group.visible = !d.uns; } return r; };
  // 11) Haus: realistisch, gross, mit Lift (haus8.js) – beim ersten Betreten kurz erklären
  const altBetreten = P.betreten;
  P.betreten = function (o) { const r = altBetreten.apply(this, arguments); if (o?.eigen && !this.stand.ba10HausInfo) { this.stand.ba10HausInfo = true; setTimeout(() => sprechblase('🏠 ' + t10('haus_ok'), 4500), 800); } return r; };

  // ---------- Bauauftrag 11 (6): Zeit-Reset – zuerst «Warum?», nach der Antwort WIRKLICH zurücksetzen ----------
  const RS = { de: { warum: 'Warum willst du die Zeit zurückdrehen?', lustig: 'Weil es lustig ist', los: '⏪ Jetzt zurücksetzen', ok: 'Alles ist wieder wie neu! Blöcke, Löcher und Zauber-Sachen sind weg.', sag: 'Sag es ins Mikrofon oder tippe einen Knopf.' },
    en: { warum: 'Why do you want to turn back time?', lustig: 'Because it is fun', los: '⏪ Reset now', ok: 'Everything is like new again! Blocks, holes and magic things are gone.', sag: 'Say it into the microphone or tap a button.' },
    ar: { warum: 'لماذا تريد إرجاع الوقت؟', lustig: 'لأنه ممتع', los: '⏪ أعد الضبط الآن', ok: 'كل شيء جديد مرة أخرى! اختفت المكعبات والحفر والأشياء السحرية.', sag: 'قلها في الميكروفون أو اضغط زراً.' } };
  const rs = k => (RS[getLang()] || RS.de)[k];
  P.ba9ResetPanel = function () {
    if (!this.ba9Darf()) return; const st = el('div', { class: 'info-zeile', id: 'ba9-w-antwort' }, '🎤 ' + rs('sag'));
    const weiter = (x) => { if (this.ba11ResetGefragt) return; this.ba11ResetGefragt = true; this.ba9Antwort = x || rs('lustig'); st.textContent = '🗣️ ' + this.ba9Antwort; this.netz?.senden({ typ: 'ba9reset', phase: 'antwort', name: this.spielerName(this.sp), x: this.ba9Antwort });
      setTimeout(() => { this.ba11ResetGefragt = false; schliessePanel(); this.ba9ResetStart(); }, 900); };
    const mic = knopf('🎤', async () => { if (mic.classList.contains('hoert')) return; mic.classList.add('hoert'); const x = await hoere(z => { st.textContent = '🗣️ ' + z; }); mic.classList.remove('hoert'); if (x) weiter(x); else st.textContent = '🤔 ' + rs('sag'); }, 'rot gross-mic'); mic.id = 'ba9-w-mic';
    const lustig = knopf('😄 «' + rs('lustig') + '»', () => weiter(rs('lustig')), 'blau'); lustig.id = 'ba9-w-lustig';
    const los = knopf(rs('los'), () => weiter(''), 'rot'); los.id = 'ba9-w-start';
    panel('⏪ ' + rs('warum'), el('div', { id: 'ba9-warum' }, el('div', { class: 'h2' }, rs('warum')), st, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), lustig, los))); sprich(null, rs('warum'));
  };
  P.ba9WarumPanel = function () {}; // nachher wird nicht mehr gefragt – die Frage kommt jetzt vorher
  P.ba11WeltZurueck = function () {
    const w = this.stand.w7; if (w) { w.bloecke = {}; w.loecher = {}; } this.w7BloeckeZeichnen?.();
    for (const a of this.adminDinge || []) a.gr.parent?.remove(a.gr); this.adminDinge = [];
    for (const d of this.wunschDinge || []) d.parent?.remove?.(d);
    if (this.stand.ba9) this.stand.ba9.grabBesuch = 0; this.ba11ResetFertig = (this.ba11ResetFertig || 0) + 1; this.speichern?.();
  };
  const altAblauf = P.ba9ResetAblauf;
  P.ba9ResetAblauf = async function (...a) { await altAblauf.apply(this, a); this.ba11WeltZurueck(); sprechblase('✨ ' + rs('ok'), 5000); sprich(null, rs('ok')); };
}

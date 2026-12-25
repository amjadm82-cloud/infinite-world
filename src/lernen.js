// Lernen in der Stadt: Buchstaben, Wörter (Ziel 1000), Sätze, Zungenbrecher – Deutsch, Englisch (UK), Arabisch.
// Kein eigenes Menü-Spiel: Aufgaben kommen beim Münzen-Sammeln, in Läden, an Schildern, bei Rayan-Aufträgen,
// auf der Zungenbrecher-Bühne und beim Pizza-Job. Nie Strafe, höchstens 30 Sekunden, nicht ständig.
import * as THREE from '../vendor/three.module.min.js';
import { t, tn, getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { sprich, sprichIn, SFX, stopSprechen } from './sound.js';
import { hoere, kannHoeren } from './ki.js';
import { mat } from './models.js';
import { schildTextur } from './textures.js';

const STIMME = { de: 'de-DE', en: 'en-GB', ar: 'ar-SA' };          // Vorlesen
const ERKENNUNG = { de: 'de-CH', en: 'en-GB', ar: 'ar-SA' };       // Zuhören
const SPRACHNAME = { de: 'Deutsch', en: 'English', ar: 'العربية' };
const LADEN_THEMA = { autohaus: ['verkehr'], supermarkt: ['essen'], baeckerei: ['essen'], eisdiele: ['essen'], pizzeria: ['essen'], kleiderladen: ['kleider', 'farben'],
  spielzeugladen: ['spiel', 'farben'], moebelhaus: ['haus'], tierhandlung: ['tiere'], blumenladen: ['natur', 'farben'], bank: ['zahlen'] };
const TASCHKIL = /[ً-ٰٟۖ-ۭـ]/g;

// Text vereinfachen für den Vergleich: klein, ohne Akzente/Taschkil/Satzzeichen, ß→ss, arabische Alef-Formen gleich
export function normal(s) {
  return (s || '').toLowerCase().replace(TASCHKIL, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
}
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let v = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) { let prev = v[0]; v[0] = i; for (let j = 1; j <= n; j++) { const tmp = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; } } return v[n]; }
// Unscharf vergleichen (Kinderaussprache erlauben): Wort ≥ 70 % ähnlich, Satz: ≥ 60 % der Wörter erkannt
export function aehnlich(gesagt, soll) {
  const g = normal(gesagt), s = normal(soll); if (!g || !s) return false; if (g === s || g.includes(s)) return true;
  const sw = s.split(' ');
  if (sw.length === 1) { const kand = [g, ...g.split(' ')]; return kand.some(k => 1 - lev(k, s) / Math.max(k.length, s.length) >= 0.6); } // Kinderaussprache: grosszügig
  const gw = g.split(' '); let treffer = 0;
  for (const w of sw) if (gw.some(x => x === w || (w.length > 3 && 1 - lev(x, w) / Math.max(x.length, w.length) >= 0.6))) treffer++;
  return treffer / sw.length >= 0.55;
}
// Arabische Buchstaben ohne Taschkil (zum Buchstabieren)
// Buchstabieren: nur der genau gleiche Buchstabe zählt (ä ist nicht a, Gross/Klein egal) – wie MynaLingua, Fehler «Blume»
export const gleicherBuchstabe = (a, b, lang) => lang === 'ar' ? a === b : (a || '').toLowerCase() === (b || '').toLowerCase();
const grundBuchstaben = (w, lang) => lang === 'ar' ? [...w.replace(TASCHKIL, '')].filter(c => c.trim()) : [...w].filter(c => c.trim());
const mischen = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export class Lernen {
  constructor(spiel, CFG) {
    this.g = spiel; this.CFG = CFG; this.B = CFG.lernBelohnung || {}; this.cache = {}; this.letzteAuto = 0; this.muenzZaehler = 0; this.laeuft = false;
    const st = spiel.stand; st.lernen ||= { sprache: null, stufe: {}, w: {} };
    // Bauauftrag 4: Stufen wie MynaLingua 0–5 (vorher 1–6) und Freischalten (frei = höchste erreichte Stufe)
    const L = st.lernen; if (!L.v4) { for (const k in L.stufe) L.stufe[k] = Math.max(0, L.stufe[k] - 1); L.frei = { ...L.stufe }; L.v4 = true; }
    L.frei ||= {};
  }
  get st() { return this.g.stand.lernen; }
  sprache() { return this.st.sprache || (['de', 'en', 'ar'].includes(getLang()) ? getLang() : 'de'); }
  stufe(lang = this.sprache()) { return Math.min(this.st.stufe[lang] ?? 0, this.frei(lang)); }
  frei(lang = this.sprache()) { return this.st.frei[lang] ?? this.st.stufe[lang] ?? 0; }
  // Wie viele Einträge einer Stufe sitzen (3× richtig) – und braucht es zum Weiterkommen
  sitzt(stufe, lang = this.sprache()) { const f = this.fort(lang), n = this.B.gelerntNach || 3; return stufe.items.filter(it => (f[it.t]?.[0] || 0) >= n).length; }
  braucht(stufe) { const a = this.B.aufstieg || [20, 40, 150, 20, 15]; return Math.min(stufe.items.length, a[stufe.nr] ?? Infinity); }
  // Aufbauend: erst weiter, wenn die Stufe sitzt
  async aufstiegPruefen(lang = this.sprache()) {
    const d = await this.daten(lang); if (!d) return; const fr = this.frei(lang); const st = d.stufen.find(s => s.nr === fr); const naechste = d.stufen.find(s => s.nr === fr + 1);
    if (!st || !naechste || this.sitzt(st, lang) < this.braucht(st)) return;
    this.st.frei[lang] = fr + 1; if ((this.st.stufe[lang] ?? 0) === fr) this.st.stufe[lang] = fr + 1;
    const bonus = this.B.aufstiegBonus || 0; this.g.stand.geld += bonus; this.g.hudAktualisieren(); this.g.speichern(); this.hud(); SFX.wunsch?.();
    const text = t('lern_aufstieg', { n: fr, m: fr + 1, x: tn(naechste.name) }); setTimeout(() => { sprechblase('🎉 ' + text + (bonus ? ` 🪙 +${geld(bonus)}` : ''), 7000); sprich(null, text); }, 1600);
  }
  async daten(lang = this.sprache()) {
    if (!this.cache[lang]) { try { const r = await fetch(`config/lernen-${lang}.json`); this.cache[lang] = r.ok ? await r.json() : null; } catch { this.cache[lang] = null; } }
    return this.cache[lang];
  }
  fort(lang = this.sprache()) { return (this.st.w[lang] ||= {}); }
  gelernt(lang = this.sprache()) { const f = this.fort(lang), n = this.B.gelerntNach || 3; let z = 0; for (const k in f) if (f[k][0] >= n && !f[k][3] && grundBuchstaben(k, lang).length > 1) z++; return z; } // nur Wörter/Sätze, keine einzelnen Buchstaben
  async hud() {
    const lang = this.sprache(), d = await this.daten(lang); const c = $('lern-chip'); if (!d) { c.hidden = true; return; }
    c.hidden = false; c.textContent = `📚 ${t('stufe')} ${this.stufe(lang)} – ${geld(this.gelernt(lang))} / ${geld(this.B.zielWoerter || 1000)} ${t('woerter')}`;
    if (!c.onclick) c.onclick = () => this.panel();
  }
  belohnung(stufeId, item) {
    const B = this.B; if (stufeId === 'zungenbrecher') return (B.zungenbrecher || 200) + ((item?.schwer || 1) - 1) * (B.zungenbrecherProStufe || 100);
    return { buchstaben: B.buchstabe, kurz: B.kurzesWort, lang: B.langesWort, satz: B.satz, langsatz: B.langerSatz }[stufeId] || 10;
  }
  // Nächstes Element mit Wiederholung: schwierige und noch nicht gelernte kommen öfter, gelernte selten
  waehle(stufe, filter) {
    const f = this.fort(), n = this.B.gelerntNach || 3, jetzt = Date.now(); let items = stufe.items; if (filter) { const x = items.filter(filter); if (x.length) items = x; }
    // wie MynaLingua: neue Einträge kommen der Reihe nach (Lernplan), immer nur ein paar neue gleichzeitig
    const neu = items.filter(it => !f[it.t]).slice(0, this.B.neueGleichzeitig || 6); const neuSet = new Set(neu);
    items = items.filter(it => f[it.t] || neuSet.has(it));
    let best = null, bp = -1;
    for (const it of items) {
      const p = f[it.t]; let w;
      if (!p) w = 1; else if (p[0] < n) w = 2 + p[1] * 1.5; else w = 0.15 + p[1] * 0.3; // [richtig, falsch, zeit]
      if (p && jetzt - p[2] < 60000) w *= 0.05; // gerade eben dran gewesen
      const s = w * Math.random(); if (s > bp) { bp = s; best = it; }
    }
    return best;
  }
  merken(item, richtig) { const f = this.fort(); const p = f[item.t] ||= [0, 0, 0]; if (richtig) p[0]++; else p[1]++; p[2] = Date.now(); this.g.speichern(); this.hud(); if (richtig) this.aufstiegPruefen(); }

  // ---------- eine Aufgabe (höchstens 30 s) ----------
  // o: { stufeNr, item?, art?, titel, grund, bonusFaktor, beiEnde(richtig, betrag) }
  async aufgabe(o = {}) {
    if (this.laeuft) return; const lang = this.sprache(), d = await this.daten(lang); if (!d) return;
    let nr = o.stufeNr ?? this.stufe(lang);
    // Wiederholen: ab und zu kommt ein Wort aus einer früheren Wort-Stufe (schwierige kommen so öfter wieder)
    if (o.stufeNr == null && !o.item && !o.filter && nr >= 2 && Math.random() < (this.B.wiederholenAnteil ?? 0.25)) nr = Math.random() < 0.5 ? 1 : 2;
    const stufe = d.stufen.find(s => s.nr === nr) || d.stufen[1];
    const item = o.item || this.waehle(stufe, o.filter); if (!item) return;
    let art = o.art || this.artWaehlen(stufe, item, lang);
    if (art === 'neu' && o.beiEnde) art = grundBuchstaben(item.t, lang).length <= 7 ? 'buchstabieren' : 'sagen'; // Laden, Passant, Auftrag: direkt die Aufgabe (Einführung nur beim normalen Lernen)
    if (art === 'buchstabieren' && grundBuchstaben(item.t, lang).length > 9) art = 'sagen';
    this.laeuft = true; this.aktuell = { item, art, lang }; const betrag = o.ohneGeld ? 0 : Math.round(this.belohnung(stufe.id, item) * (o.bonusFaktor || 1));
    const box = el('div', { class: 'lern-box', dir: getLang() === 'ar' ? 'rtl' : 'ltr' }); // Anleitung in der Spielsprache, Lernwörter mit eigener Richtung
    const zeitBalken = el('div', { class: 'lern-zeit' }, el('div'));
    const kopf = el('div', { class: 'lern-kopf' }, el('span', {}, (o.titel || '📚 ' + t('lernen_titel')) + ` · ${SPRACHNAME[lang]}`), el('span', { class: 'lern-preis' }, o.preisText || '🪙 +' + geld(betrag)));
    box.append(kopf, zeitBalken);
    let fertig = false, versuche = 0;
    const ende = (richtig) => {
      if (fertig) return; fertig = true; clearTimeout(this.uhr); this.laeuft = false; this.merken(item, richtig);
      if (richtig) { this.g.stand.geld += betrag; SFX.muenze(); this.g.hudAktualisieren(); toast(`⭐ ${t('lern_super')}` + (betrag ? ` +${geld(betrag)}` : ''), 2200); }
      setTimeout(() => { if (panelOffen() && box.isConnected) schliessePanel(); }, richtig ? 1300 : 2600);
      o.beiEnde?.(richtig, richtig ? betrag : 0);
    };
    const hilfe = () => { // Rayan hilft: «Hör nochmal: M-a-u-s» – langsam in Silben bzw. Buchstaben, dann das ganze Wort. Nie Strafe.
      versuche++; const teile = this.zerlegen(item, lang);
      sprechblase('👂 ' + t('lern_hoer_nochmal', { x: teile }), 4000);
      if (teile !== item.t) { sprichIn(teile.replace(/[-·]/g, ', '), lang, STIMME[lang], true); setTimeout(() => sprichIn(item.t, lang, STIMME[lang]), 1400 + teile.length * 120); } else sprichIn(item.t, lang, STIMME[lang], true);
      if (versuche >= 2 && !box.querySelector('.lern-loesung')) box.append(el('div', { class: 'lern-loesung', dir: 'auto' }, '💡 ' + item.t));
    };
    // 30 Sekunden: danach zeigt Rayan die Lösung und es geht freundlich weiter
    const T = (this.B.sekunden || 30) * 1000; zeitBalken.firstChild.style.animationDuration = T + 'ms';
    this.uhr = setTimeout(() => { if (fertig) return; box.append(el('div', { class: 'lern-loesung', dir: 'auto' }, '💡 ' + item.t)); sprichIn(item.t, lang, STIMME[lang]); setTimeout(() => ende(false), 2200); }, T);
    const ohrKnopf = knopf('🔊', () => sprichIn(item.t, lang, STIMME[lang]), 'blau lern-ohr');

    if (art === 'buchstabe') { // Buchstaben hören → richtigen antippen
      const andere = mischen(stufe.items.filter(x => x !== item)).slice(0, 3);
      box.append(el('div', { class: 'info-zeile' }, t('lern_buchstabe_hoer')), ohrKnopf,
        el('div', { class: 'lern-kacheln gross' }, ...mischen([item, ...andere]).map(x => { const b = el('button', { class: 'lern-kachel' }, x.t); b.onclick = () => { if (x === item) { b.classList.add('richtig'); this.buchstabeZeigen(box, item, lang); setTimeout(() => ende(true), 1600); } else { b.classList.add('falsch'); hilfe(); } }; return b; })));
      setTimeout(() => sprichIn(this.wieText(item, lang), lang, STIMME[lang]), 300);
    } else if (art === 'buchstabieren') { // Wort hören → Buchstaben-Kacheln antippen
      const soll = grundBuchstaben(item.t, lang); const tast = d.tastatur || []; let pos = 0;
      const extra = mischen(tast.filter(c => !soll.some(s => gleicherBuchstabe(s, c, lang)))).slice(0, Math.max(2, 10 - soll.length));
      const slots = el('div', { class: 'lern-slots', dir: lang === 'ar' ? 'rtl' : 'ltr' }, ...soll.map(() => el('span', { class: 'lern-slot' }, '_')));
      const wortAnzeige = el('div', { class: 'lern-wort klein', dir: 'auto' }, '');
      box.append(el('div', { class: 'info-zeile' }, item.bild ? el('span', { class: 'lern-bild' }, item.bild) : '', ' ', t('lern_buchstabieren')), ohrKnopf, slots, lang === 'ar' ? wortAnzeige : '',
        el('div', { class: 'lern-kacheln' }, ...mischen([...soll, ...extra]).map(c => { const b = el('button', { class: 'lern-kachel' }, c); b.onclick = () => {
          if (fertig || b.disabled) return;
          if (gleicherBuchstabe(c, soll[pos], lang)) { slots.children[pos].textContent = soll[pos]; slots.children[pos].classList.add('richtig'); b.disabled = true; b.classList.add('weg'); pos++; wortAnzeige.textContent = soll.slice(0, pos).join('');
            if (pos === soll.length) { wortAnzeige.textContent = item.t; sprichIn(item.t, lang, STIMME[lang]); setTimeout(() => ende(true), 900); } }
          else { b.classList.add('falsch'); setTimeout(() => b.classList.remove('falsch'), 500); slots.children[pos].classList.add('tipp'); slots.children[pos].textContent = soll[pos]; setTimeout(() => { if (slots.children[pos] && !slots.children[pos].classList.contains('richtig')) slots.children[pos].textContent = '_'; slots.children[pos]?.classList.remove('tipp'); }, 900); }
        }; return b; })));
      setTimeout(() => sprichIn(item.t, lang, STIMME[lang]), 300);
    } else if (art === 'neu') { // neues Wort: zuerst mit Bild und Ton vorstellen, dann nachsprechen, dann buchstabieren
      box.append(el('div', { class: 'info-zeile' }, '✨ ' + t('lern_neues_wort')), el('div', { class: 'lern-wort neu', dir: 'auto' }, item.bild ? el('div', { class: 'lern-bild gross' }, item.bild) : '', item.t, item.s ? el('div', { class: 'lern-silben', dir: 'auto' }, item.s.replace(/-/g, ' · ')) : ''), ohrKnopf);
      const weiter = knopf('🎤 ' + t('lern_jetzt_du'), () => {
        fertig = true; clearTimeout(this.uhr); this.laeuft = false; (this.fort(lang)[item.t] ||= [0, 0, 0]); schliessePanel();
        setTimeout(() => this.aufgabe({ ...o, item, art: 'sagen', beiEnde: (r, b) => { if (r && grundBuchstaben(item.t, lang).length <= 9 && !item.t.includes(' ')) setTimeout(() => this.aufgabe({ ...o, item, art: 'buchstabieren' }), 900); else o.beiEnde?.(r, b); } }), 250);
      }, 'gruen gross-mic');
      box.append(el('div', { class: 'knopf-reihe' }, weiter));
      setTimeout(() => sprichIn(t('lern_das_ist', { w: item.t }, lang), lang, STIMME[lang]), 300);
    } else if (art === 'grossklein') { // Gross- und Kleinbuchstaben zuordnen (A → a)
      const gross = Math.random() < 0.5, zeig = gross ? item.t.toUpperCase() : item.t.toLowerCase(), ziel = gross ? item.t.toLowerCase() : item.t.toUpperCase();
      const andere = mischen(stufe.items.filter(x => x.t.toLowerCase() !== item.t.toLowerCase() && x.t.toUpperCase() !== x.t.toLowerCase())).slice(0, 3).map(x => gross ? x.t.toLowerCase() : x.t.toUpperCase());
      box.append(el('div', { class: 'info-zeile' }, gross ? t('lern_finde_klein') : t('lern_finde_gross')), el('div', { class: 'lern-wort' }, zeig),
        el('div', { class: 'lern-kacheln gross' }, ...mischen([ziel, ...andere]).map(x => { const b = el('button', { class: 'lern-kachel' }, x); b.onclick = () => { if (fertig) return; if (x === ziel) { b.classList.add('richtig'); sprichIn(this.wieText(item, lang), lang, STIMME[lang]); setTimeout(() => ende(true), 1300); } else { b.classList.add('falsch'); hilfe(); } }; return b; })));
      setTimeout(() => sprichIn(this.wieText(item, lang), lang, STIMME[lang]), 300);
    } else if (art === 'puzzle') { // Satz-Puzzle: Wörter in die richtige Reihenfolge legen
      box.append(el('div', { class: 'info-zeile' }, '🧩 ' + t('lern_ordnen')), ohrKnopf, this.ordnen(item, lang, () => { sprichIn(item.t, lang, STIMME[lang]); setTimeout(() => ende(true), 900); }, hilfe, true));
      setTimeout(() => sprichIn(item.t, lang, STIMME[lang]), 300);
    } else if (art === 'luecke') { // Lückensatz: fehlendes Wort wählen
      const w = item.t.split(/\s+/), kand = w.map((x, i) => [x, i]).filter(([x]) => grundBuchstaben(x.replace(/[.,!?؟،]/g, ''), lang).length >= 3);
      const [wort, idx] = kand.length ? kand[(Math.random() * kand.length) | 0] : [w[w.length - 1], w.length - 1];
      const rein = x => x.replace(/[.,!?؟،]/g, ''), loesung = rein(wort);
      const pool = mischen(stufe.items.flatMap(x => x.t.split(/\s+/)).map(rein).filter(x => normal(x) !== normal(loesung) && grundBuchstaben(x, lang).length >= 3));
      const andere = [...new Set(pool)].slice(0, 2);
      const satz = el('div', { class: 'lern-wort satz', dir: 'auto' }, w.map((x, i) => i === idx ? x.replace(loesung, '＿＿＿') : x).join(' '));
      box.append(el('div', { class: 'info-zeile' }, '✏️ ' + t('lern_luecke')), satz, ohrKnopf,
        el('div', { class: 'lern-kacheln wort' }, ...mischen([loesung, ...andere]).map(x => { const b = el('button', { class: 'lern-kachel', dir: 'auto' }, x); b.onclick = () => { if (fertig) return; if (x === loesung) { b.classList.add('richtig'); satz.textContent = item.t; sprichIn(item.t, lang, STIMME[lang]); setTimeout(() => ende(true), 1200); } else { b.classList.add('falsch'); hilfe(); } }; return b; })));
    } else if (art === 'sagen' || art === 'lesen') { // Wort/Satz sehen (Bild) → sagen; Ersatz: antippen/ordnen
      const istSatz = art === 'lesen';
      const anzeige = el('div', { class: 'lern-wort' + (istSatz ? ' satz' : ''), dir: 'auto' }, item.bild && !istSatz ? el('div', { class: 'lern-bild gross' }, item.bild) : '', item.t, item.s ? el('div', { class: 'lern-silben', dir: 'auto' }, item.s.replace(/-/g, ' · ')) : '');
      setTimeout(() => !fertig && sprichIn(item.t, lang, STIMME[lang]), 350); // zuerst vorlesen, dann nachsprechen
      const status = el('div', { class: 'info-zeile' }, istSatz ? t('lern_lies_vor') : t('lern_sag_wort'));
      const mic = knopf('🎤 ' + t('lern_sprich'), async () => {
        if (fertig) return; mic.classList.add('hoert'); status.textContent = '👂 …';
        const gesagt = await hoere(s => { status.textContent = '🗣️ ' + s; }, ERKENNUNG[lang], 3); mic.classList.remove('hoert');
        const ok = gesagt.split('|').some(g => aehnlich(g, item.t));
        if (ok) { status.textContent = '✅ ' + t('lern_richtig'); anzeige.classList.add('richtig'); ende(true); }
        else { status.textContent = gesagt ? `🙂 ${t('lern_fast')} «${gesagt.split('|')[0]}»` : t('nicht_verstanden'); hilfe(); }
      }, 'gruen gross-mic');
      const ersatz = knopf('👆 ' + t('lern_antippen'), () => { box.querySelector('.lern-ersatz')?.remove(); box.append(istSatz ? this.ordnen(item, lang, () => ende(true), hilfe) : this.antippen(item, stufe, lang, () => ende(true), hilfe)); ersatz.remove(); }, '');
      box.append(anzeige, el('div', { class: 'knopf-reihe' }, ohrKnopf, ...(kannHoeren() ? [mic] : []), ersatz), status);
      if (!kannHoeren()) ersatz.click();
    }
    box.append(el('div', { class: 'knopf-reihe klein' }, knopf(t('lern_spaeter'), () => { fertig = true; clearTimeout(this.uhr); this.laeuft = false; schliessePanel(); o.beiEnde?.(null, 0); }, '')));
    panel(o.grund || '📚 ' + t('lernen_titel'), box, () => { if (!fertig) { fertig = true; clearTimeout(this.uhr); this.laeuft = false; stopSprechen(); o.beiEnde?.(null, 0); } });
  }
  // Welche Aufgabe? Neue Wörter zuerst vorstellen; Wörter: buchstabieren oder sagen; Sätze: nachsprechen, Puzzle oder Lücke
  artWaehlen(stufe, item, lang) {
    const id = stufe.id, n = grundBuchstaben(item.t, lang).length;
    if (id === 'buchstaben') return lang !== 'ar' && Math.random() < 0.35 ? 'grossklein' : 'buchstabe';
    if (id === 'kurz' || id === 'lang') { if (!this.fort(lang)[item.t]) return 'neu'; return n <= 7 && Math.random() < 0.6 ? 'buchstabieren' : 'sagen'; }
    if (id === 'satz' || id === 'langsatz') { const r = Math.random(); return r < 0.4 ? 'lesen' : r < 0.7 ? 'puzzle' : 'luecke'; }
    return 'lesen';
  }
  buchstabeZeigen(box, it, lang) {
    if (lang !== 'ar') { box.append(el('div', { class: 'lern-loesung' }, `${this.wieText(it, lang)} ${it.bild || ''}`)); sprichIn(this.wieText(it, lang), lang, STIMME[lang]); return; }
    const b = it.t, Z = '‍'; // Anfangs-, Mittel-, Endform mit «Verbinder»
    box.append(el('div', { class: 'lern-formen', dir: 'rtl' }, ...[[b, t('form_allein')], [b + Z, t('form_anfang')], [Z + b + Z, t('form_mitte')], [Z + b, t('form_ende')]].map(([f, n]) => el('div', {}, el('b', {}, f), el('small', {}, n)))),
      el('div', { class: 'lern-loesung', dir: 'rtl' }, `${it.name || ''} · ${it.wort || ''} ${it.bild || ''}`));
    sprichIn(`${it.name || b}. ${it.wort || ''}`, 'ar', STIMME.ar);
  }
  // «M wie Maus» / «S as in sun» / «بَاء كَمَا فِي بَطَّة»
  wieText(it, lang = this.sprache()) { return it.wort ? t('lern_wie', { b: lang === 'ar' ? (it.name || it.t) : it.t, w: it.wort }, lang) : it.t; }
  // «M-a-u-s» für kurze Wörter, Silben für lange («Schmet-ter-ling»)
  zerlegen(item, lang) { const b = grundBuchstaben(item.t, lang); if (item.t.includes(' ') && item.t.split(' ').length > 2) return item.t; if (b.length <= 4 && lang !== 'ar') return b.join('-'); return item.s || (b.length <= 5 ? b.join('-') : item.t); }
  // Ersatz ohne Mikrofon: Wort hören, unter drei Wörtern das richtige antippen
  antippen(item, stufe, lang, gut, hilfe) {
    const andere = mischen(stufe.items.filter(x => x !== item)).slice(0, 2);
    setTimeout(() => sprichIn(item.t, lang, STIMME[lang]), 200);
    return el('div', { class: 'lern-ersatz' }, el('div', { class: 'info-zeile' }, t('lern_welches')),
      el('div', { class: 'lern-kacheln wort' }, ...mischen([item, ...andere]).map(x => { const b = el('button', { class: 'lern-kachel', dir: 'auto' }, x.t); b.onclick = () => { if (x === item) { b.classList.add('richtig'); gut(); } else { b.classList.add('falsch'); hilfe(); } }; return b; })));
  }
  // Ersatz für Sätze: Wörter in die richtige Reihenfolge tippen
  ordnen(item, lang, gut, hilfe, ohneText) {
    const woerter = item.t.split(/\s+/); let pos = 0; const ziel = el('div', { class: 'lern-satz-ziel', dir: 'auto' });
    return el('div', { class: 'lern-ersatz' }, ohneText ? '' : el('div', { class: 'info-zeile' }, t('lern_ordnen')), ziel,
      el('div', { class: 'lern-kacheln wort' }, ...mischen(woerter.map((w, i) => [w, i])).map(([w]) => { const b = el('button', { class: 'lern-kachel', dir: 'auto' }, w); b.onclick = () => {
        if (b.disabled) return; if (normal(w) === normal(woerter[pos])) { ziel.textContent += (pos ? ' ' : '') + woerter[pos]; pos++; b.disabled = true; b.classList.add('weg'); if (pos === woerter.length) gut(); } else { b.classList.add('falsch'); setTimeout(() => b.classList.remove('falsch'), 500); hilfe(); } }; return b; })));
  }
  // Für Pizza-Tür, Schilder: Text vorlesen lassen → true/false (ohne Mikrofon: false)
  async sprechenPruefen(text, lang = this.sprache()) {
    if (!kannHoeren()) return false; const g = await hoere(null, ERKENNUNG[lang], 3); return g.split('|').some(x => aehnlich(x, text));
  }

  // ---------- In der Stadt ----------
  // Wort-Münze: jede n-te Münze bringt eine kurze Aufgabe (nicht ständig, nicht im Auto)
  muenze() {
    const n = this.B.muenzeAufgabeJedeNte || 3; if (this.g.imAuto || this.laeuft || panelOffen() || Date.now() - this.letzteAuto < (this.B.pauseSekunden || 45) * 1000) return;
    if (++this.muenzZaehler % n) return; this.letzteAuto = Date.now();
    this.aufgabe({ titel: '🪙 ' + t('wort_muenze'), grund: '🪙 ' + t('wort_muenze') });
  }
  // Laden: vor dem Kauf ein Wort zum Laden → Rabatt. Überspringen geht immer (normaler Preis).
  async ladenWort(laden, artikel, kaufen) {
    const lang = this.sprache(), d = await this.daten(lang); const themen = LADEN_THEMA[laden] || [];
    if (!d || Date.now() - (this.ladenZuletzt?.[laden] || 0) < 20000) { kaufen(0); return; }
    (this.ladenZuletzt ||= {})[laden] = Date.now();
    const st = d.stufen.find(s => s.nr === Math.min(2, Math.max(1, this.stufe(lang))));
    const rabatt = Math.max(1, Math.round(artikel.preis * (this.B.ladenRabattProzent || 10) / 100));
    this.aufgabe({ stufeNr: st.nr, filter: x => themen.includes(x.thema), titel: `🏷️ ${t('laden_wort')}`, grund: `🏷️ ${t('laden_wort_info', { x: geld(Math.min(rabatt, this.B.ladenRabattMax || 5000)) })}`,
      ohneGeld: true, preisText: `🏷️ −${geld(Math.min(rabatt, this.B.ladenRabattMax || 5000))}`, beiEnde: (richtig) => { setTimeout(() => kaufen(richtig ? Math.min(rabatt, this.B.ladenRabattMax || 5000) : 0), richtig ? 1400 : 300); } });
  }
  // Schild lesen (Ladenname in der Lernsprache) → Münzen, pro Schild alle 5 Minuten einmal
  schildBereit(o) { return !this.laeuft && Date.now() - ((this.schilder ||= {})[o.id] || 0) > 300000; }
  schildLesen(o) {
    const lang = this.sprache(), name = o.def.name[lang] || o.def.name.de; this.schilder[o.id] = Date.now();
    const lang2 = name.split(' ').length > 1; const item = { t: name, bild: o.def.icon };
    this.aufgabe({ item, art: 'sagen', stufeNr: lang2 ? 2 : 1, titel: '🪧 ' + t('schild_lesen'), grund: '🪧 ' + t('schild_lesen') });
  }
  // Rayan-Auftrag: «Fahr zum Supermarkt und lies dort 5 Wörter»
  auftragGeben() {
    const laeden = Object.keys(LADEN_THEMA).filter(id => this.g.orte.some(o => o.id === id)); const id = laeden[(Math.random() * laeden.length) | 0];
    const o = this.g.orte.find(x => x.id === id); this.st.auftrag = { laden: id, anzahl: this.B.auftragWoerter || 5, geschafft: 0 };
    const text = t('auftrag_text', { x: tn(o.def.name), n: this.st.auftrag.anzahl }); sprechblase('🎯 ' + text, 8000); sprich(null, text); schliessePanel();
    if (this.g.wo === 'welt') this.g.navigiere(id); this.g.speichern();
  }
  auftragImLaden(id) {
    const a = this.st.auftrag; if (!a || a.laden !== id || this.laeuft) return;
    const weiter = () => { if (!this.st.auftrag) return;
      this.aufgabe({ stufeNr: Math.min(2, Math.max(1, this.stufe())), art: 'sagen', filter: x => (LADEN_THEMA[id] || []).includes(x.thema), titel: `🎯 ${t('auftrag')} ${a.geschafft + 1}/${a.anzahl}`, grund: `🎯 ${t('auftrag')} ${a.geschafft + 1}/${a.anzahl}`,
        beiEnde: (richtig) => { if (richtig === null) return; if (richtig) a.geschafft++;
          if (a.geschafft >= a.anzahl) { this.st.auftrag = null; const b = this.B.auftragBonus || 100; this.g.stand.geld += b; this.g.hudAktualisieren(); setTimeout(() => { sprechblase('🏆 ' + t('auftrag_fertig', { x: geld(b) }), 6000); sprich(null, t('auftrag_fertig', { x: b })); }, 1500); this.g.speichern(); }
          else setTimeout(weiter, richtig ? 1600 : 2900); } }); };
    setTimeout(weiter, 800);
  }
  // Zungenbrecher-Bühne
  async buehnePanel() {
    const lang = this.sprache(), d = await this.daten(lang); if (!d) return; const st = d.stufen.find(s => s.id === 'zungenbrecher');
    const inhalt = el('div', {}, el('div', { class: 'info-zeile', style: 'font-size:20px' }, t('buehne_info')),
      el('div', { class: 'knopf-reihe' }, ...[1, 2, 3, 4, 5].map(s => knopf(`${'⭐'.repeat(s)} · 🪙 ${geld(this.belohnung('zungenbrecher', { schwer: s }))}`, () => { schliessePanel(); setTimeout(() => this.aufgabe({ stufeNr: st.nr, filter: x => x.schwer === s, art: 'lesen', titel: '🎤 ' + t('buehne'), grund: '🎤 ' + t('buehne') }), 250); }, s > 3 ? 'blau' : 'gruen'))));
    panel('🎤 ' + t('buehne'), inhalt); sprich(null, t('buehne_info'));
  }
  buehneBauen() {
    const g = this.g, stadt = g.stadt, P = this.CFG.stadt.platz, nodes = this.CFG.stadt.graph.nodes;
    const passt = (x, z) => { for (let dx = -6; dx <= 6; dx += 2) for (let dz = -6; dz <= 6; dz += 2) if (!stadt.frei(x + dx, z + dz)) return false; return true; };
    let best = null;
    for (let i = 0; i < nodes.length && !best; i += 3) { const [x, z] = nodes[i]; const d = Math.hypot(x - P.x, z - P.z); if (d < 80 || d > 260) continue;
      for (const [ox, oz] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) if (passt(x + ox, z + oz)) { best = { x: x + ox, z: z + oz, nx: -Math.sign(ox), nz: -Math.sign(oz) }; break; } }
    if (!best) return null;
    const grp = new THREE.Group(); grp.position.set(best.x, 0, best.z); grp.rotation.y = Math.atan2(best.nx, best.nz);
    const holz = mat('#8e5b3a'), rot = mat('#a31621');
    const b = new THREE.Mesh(new THREE.BoxGeometry(8, 0.7, 5), holz); b.position.set(0, 0.35, -1.5); b.castShadow = b.receiveShadow = true; grp.add(b);
    const vor = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.5, 0.3), rot); vor.position.set(0, 2.6, -4); grp.add(vor);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 5, 10), mat('#d4af37', { m: 0.7, r: 0.3 })); p.position.set(s * 4, 2.5, -1); grp.add(p);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), mat('#fff6c4', { e: '#ffe9a0', ei: 1.2 })); l.position.set(s * 3.6, 4.9, -0.6); grp.add(l); }
    const mikro = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), mat('#222')); mikro.position.set(0, 1.4, -0.8); grp.add(mikro);
    const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat('#555', { m: 0.8 })); kopf.position.set(0, 2.15, -0.8); grp.add(kopf);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.6), new THREE.MeshBasicMaterial({ map: schildTextur(t('buehne'), '🎤', '#a31621'), transparent: true, side: THREE.DoubleSide })); schild.position.set(0, 5.6, -3.8); grp.add(schild);
    this.buehneSchild = schild;
    g.welt.add(grp);
    // Kollision: Bühne ist ein Hindernis, davor steht man
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 32), new THREE.MeshBasicMaterial({ color: '#a31621', transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.12, 2.2); grp.add(ring);
    const wx = best.x + best.nx * 2.2, wz = best.z + best.nz * 2.2;
    this.buehne = { x: wx, z: wz, grp };
    return { id: 'buehne', name: t('buehne'), icon: '🎤', farbe: '#a31621', x: wx, z: wz, sprach: null };
  }
  // ---------- Übersicht und Einstellungen ----------
  async panel() {
    const lang = this.sprache(), d = await this.daten(lang); if (!d) { toast('📚 …'); return; }
    const inhalt = el('div');
    inhalt.append(el('div', { class: 'lern-gross' }, `📚 ${this.gelernt(lang)} / ${this.B.zielWoerter || 1000} ${t('woerter')}`),
      el('div', { class: 'info-zeile' }, t('lern_info')),
      el('div', { class: 'h2' }, t('stufe')), el('div', { class: 'knopf-reihe lern-stufen' }, ...d.stufen.map(s => { const zu = s.nr > this.frei(lang);
        return knopf(`${zu ? '🔒' : s.nr < this.frei(lang) ? '✅' : '⭐'} ${s.nr}. ${tn(s.name)}` + (s.nr === this.frei(lang) && s.nr < 5 ? ` (${this.sitzt(s, lang)}/${this.braucht(s)})` : ''),
          () => { if (zu) { toast('🔒 ' + t('lern_gesperrt', { n: this.frei(lang) }), 2600); return; } this.st.stufe[lang] = s.nr; this.g.speichern(); this.hud(); this.g.bloecke?.neueRunde(); this.panel(); }, this.stufe(lang) === s.nr ? 'blau' : zu ? 'gesperrt' : ''); })),
      el('div', { class: 'knopf-reihe' }, knopf('✏️ ' + t('lern_jetzt'), () => { schliessePanel(); setTimeout(() => this.aufgabe(), 200); }, 'gruen'),
        knopf('🎯 ' + t('auftrag'), () => this.auftragGeben(), 'blau'), knopf('🎤 ' + t('buehne'), () => { schliessePanel(); if (this.g.wo === 'welt') this.g.navigiere('buehne'); }, '')));
    this.sprachKnoepfe(inhalt);
    panel('📚 ' + t('lernen_titel'), inhalt);
  }
  sprachKnoepfe(inhalt) {
    inhalt.append(el('div', { class: 'h2' }, '📚 ' + t('lern_sprache')), el('div', { class: 'knopf-reihe' }, ...['de', 'en', 'ar'].map(l => knopf(SPRACHNAME[l], async () => { this.st.sprache = l; this.g.speichern(); await this.daten(l); this.hud(); this.g.bloecke?.start(); if (panelOffen()) { const tl = $('panel-titel').textContent; if (/⚙️/.test(tl)) this.g.einstellungen(); else this.panel(); } }, this.sprache() === l ? 'blau' : ''))));
  }
  einstellungen(inhalt) { this.sprachKnoepfe(inhalt); }
}

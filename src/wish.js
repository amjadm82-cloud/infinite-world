// Wunsch-Mikrofon: Das Kind sagt einen Wunsch (Spracherkennung auf dem Gerät, wo verfügbar) oder wählt ein Bild.
// Nur Dinge aus dem Spiel sind erlaubt (feste Liste). Ein Wunsch kostet 1000 Spielgeld.
import { t, geld, getLang } from './i18n.js';
import { el, panel, knopf, schliessePanel } from './ui.js';
import { SFX, sprich } from './sound.js';
import { mikroNehmen, mikroFrei } from './ki.js';

const norm = s => ' ' + s.toLowerCase().replace(/[.,!?¿؟،"«»]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
export function erkenne(text, cfg, lang) {
  const n = norm(text); const L = [lang, 'de', 'en', 'ar'];
  const hat = w => { w = w.toLowerCase(); return /[؀-ۿ]/.test(w) ? n.includes(w) : n.includes(' ' + w + ' ') || n.includes(' ' + w); };
  let ding = null;
  for (const d of cfg.dinge) { if (L.some(l => (d.woerter[l] || []).some(hat))) { ding = d; break; } }
  if (!ding) return null;
  let farbe = null; for (const f of cfg.farben) if (L.some(l => (f.woerter[l] || []).some(hat))) { farbe = f; break; }
  return { ding, farbe };
}
export function spracheDa() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }

export function wunschPanel(stand, cfg, preis, erfuellen) {
  const inhalt = el('div'); let hoert = false, rec = null, gewaehlt = null, farbe = null, gesagt = '';
  const render = (meldung) => {
    inhalt.innerHTML = '';
    inhalt.append(el('div', { class: 'rayan-kopf' }, el('div', { class: 'rayan-gesicht' }), el('div', { class: 'info-zeile' }, t('wunsch_kostet', { x: geld(preis) }), el('br'), `🪙 ${geld(stand.geld)}`)));
    if (meldung) inhalt.append(el('div', { class: 'meldung ' + (meldung.ok ? 'gruen' : 'rot'), id: 'wunsch-meldung' }, meldung.text));
    if (gesagt) inhalt.append(el('div', { class: 'info-zeile' }, t('du_sagtest', { x: gesagt })));
    if (gewaehlt) {
      inhalt.append(el('div', { style: 'font-size:90px;text-align:center' }, gewaehlt.icon));
      if (/auto|kleid/.test(gewaehlt.typ) && gewaehlt.art !== 'brille' && gewaehlt.art !== 'krone') {
        inhalt.append(el('div', { class: 'h2' }, t('farbe_waehlen')), el('div', { class: 'farb-reihe' }, ...cfg.farben.map(f => el('button', { class: 'farb-knopf' + (farbe === f ? ' aktiv' : ''), style: `background:${f.hex}`, onclick: () => { farbe = f; render(); } }))));
      }
      // Bauauftrag 6: Sterne aus dem All = Gratis-Wünsche; zweites Portal = unendlich viele Wünsche
      const gratis = stand.wunschUnendlich || (stand.freiWuensche || 0) > 0;
      inhalt.append(el('div', { class: 'knopf-reihe' }, knopf(stand.wunschUnendlich ? t('wunsch_unendlich_ja') : gratis ? t('wunsch_gratis_ja', { n: stand.freiWuensche }) : t('wunsch_ja', { x: geld(preis) }), () => {
        if (!gratis && stand.geld < preis) { SFX.fehler(); sprich('nicht_genug'); render({ ok: false, text: t('nicht_genug', { x: geld(stand.geld) }) }); return; }
        if (stand.wunschUnendlich) {} else if (gratis) stand.freiWuensche--; else stand.geld -= preis; stand.wuensche++;
        const text = erfuellen(gewaehlt, farbe ? farbe.hex : null);
        SFX.wunsch(); sprich('wunsch_ok'); gewaehlt = null; farbe = null; gesagt = '';
        render({ ok: true, text: t('wunsch_erfuellt', { x: text }) });
      }, 'gruen bank-gross'), knopf('✕', () => { gewaehlt = null; farbe = null; render(); }, 'rot')));
      return;
    }
    if (spracheDa()) {
      const m = el('button', { class: 'mikro-gross' + (hoert ? ' hoert' : ''), id: 'mikro', onclick: () => hoert ? stop() : start() }, '🎤');
      inhalt.append(m, el('div', { class: 'info-zeile', style: 'text-align:center' }, hoert ? t('hoere') : t('sprich')), el('div', { class: 'h2' }, t('oder_bild')));
    } else inhalt.append(el('div', { class: 'h2' }, t('kein_mikro')));
    inhalt.append(el('div', { class: 'bilder-raster' }, ...cfg.dinge.filter((d, i, a) => a.findIndex(x => x.icon === d.icon) === i).map(d => el('button', { class: 'bild-knopf', onclick: () => { gewaehlt = d; farbe = d.farbe ? cfg.farben.find(f => f.hex === d.farbe) || null : null; render(); } }, d.icon))));
  };
  const start = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    try {
      rec = new SR(); rec.lang = { de: 'de-CH', en: 'en-US', ar: 'ar-SA' }[getLang()]; rec.interimResults = false; rec.maxAlternatives = 3;
      rec.onresult = e => {
        const alts = [...e.results[0]].map(a => a.transcript); gesagt = alts[0] || '';
        let r = null; for (const a of alts) { r = erkenne(a, cfg, getLang()); if (r) break; }
        if (r) { gewaehlt = r.ding; farbe = r.farbe || (r.ding.farbe ? cfg.farben.find(f => f.hex === r.ding.farbe) : null); render(); }
        else { sprich('wunsch_nicht'); render({ ok: false, text: '🙂 ' + t('wunsch_nicht') }); }
      };
      rec.onerror = () => { hoert = false; render(); };
      let frei = false; rec.onend = () => { if (!frei) { frei = true; mikroFrei(); } hoert = false; if (!gewaehlt) render(); };
      mikroNehmen(); rec.start(); hoert = true; sprich('wunsch_sag'); render();
    } catch { hoert = false; render(); }
  };
  const stop = () => { try { rec && rec.stop(); } catch {} hoert = false; render(); };
  render();
  panel('🎤 ' + t('wunsch_titel'), inhalt, () => { try { rec && rec.abort(); } catch {} });
}

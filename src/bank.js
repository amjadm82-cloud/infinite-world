// Bank nach Ryans Regeln: Einzahlen → nach 1 Minute Spielzeit mehr Geld. Abholen → zurück in den Geldbeutel.
import { t, geld } from './i18n.js';
import { el, panel, knopf, schliessePanel } from './ui.js';
import { SFX, sprich } from './sound.js';

export function auszahlung(betrag, cfg) {
  const s = cfg.stufen.find(s => s.von === betrag);
  return s ? s.auf : betrag * cfg.sonstFaktor;
}
// Einzahlen: gibt {ok, meldung} zurück. Bei zu wenig Geld wird nichts abgezogen.
export function einzahlen(stand, betrag, cfg) {
  betrag = Math.floor(betrag);
  if (!(betrag > 0)) return { ok: false, meldung: t('betrag_tippen') };
  if (betrag > stand.geld) return { ok: false, meldung: t('nicht_genug', { x: geld(stand.geld) }), zuWenig: true };
  stand.geld -= betrag;
  const auf = auszahlung(betrag, cfg);
  stand.anlagen.push({ betrag, auf, fertig: stand.spielzeit + cfg.wartezeitSekunden, fertigMs: Date.now() + cfg.wartezeitSekunden * 1000 });
  return { ok: true, meldung: t('eingezahlt', { x: geld(betrag), s: cfg.wartezeitSekunden, y: geld(auf) }) };
}
// Restzeit einer Anlage in Sekunden: Spielzeit ODER echte Zeit – was zuerst fertig ist (Fehler Adam 09.12.: Auszahlung kam nie)
export function restSekunden(stand, a) {
  const s1 = a.fertig - (stand.spielzeit || 0), s2 = a.fertigMs ? (a.fertigMs - Date.now()) / 1000 : s1;
  return Math.max(0, Math.min(s1, s2));
}
// Fertige Anlagen auszahlen (läuft jedes Bild). Mit cfg.auszahlungInGeldbeutel direkt in den Geldbeutel, sonst aufs Konto.
// Gibt die ausgezahlte Summe zurück (0 = nichts fertig).
export function reifen(stand, cfg = {}) {
  let summe = 0;
  stand.anlagen = (stand.anlagen || []).filter(a => {
    if (!a.fertigMs) a.fertigMs = Date.now() + Math.max(0, a.fertig - (stand.spielzeit || 0)) * 1000; // alte Spielstände
    if (restSekunden(stand, a) <= 0) { if (cfg.auszahlungInGeldbeutel) stand.geld += a.auf; else stand.konto += a.auf; summe += a.auf; return false; }
    return true;
  });
  return summe;
}
export function abholen(stand, betrag) {
  betrag = Math.floor(betrag);
  if (!(betrag > 0)) return { ok: false, meldung: t('betrag_tippen') };
  if (betrag > stand.konto) return { ok: false, meldung: t('nicht_genug_bank', { x: geld(stand.konto) }), zuWenig: true };
  stand.konto -= betrag; stand.geld += betrag;
  return { ok: true, meldung: t('abgeholt', { x: geld(betrag) }) };
}

export function bankPanel(stand, cfg, beiAenderung) {
  let modus = 'einzahlen', eingabe = '', meldung = null;
  const inhalt = el('div'), status = el('div');
  // Nur die Anzeige oben aktualisiert sich jede Sekunde – die Knöpfe bleiben stehen.
  const zeigeStatus = () => {
    const wartend = stand.anlagen.map(a => el('div', { class: 'info-zeile' }, `⏳ ${geld(a.betrag)} → ${geld(a.auf)} · ${Math.ceil(restSekunden(stand, a)) > 0 ? t('fertig_in', { s: Math.ceil(restSekunden(stand, a)) }) : t('bereit')}`));
    status.replaceChildren(
      el('div', { class: 'info-zeile' }, `👛 ${t('im_geldbeutel')}: `, el('b', { id: 'bank-geld' }, geld(stand.geld))),
      el('div', { class: 'info-zeile' }, `🏦 ${t('auf_der_bank')}: `, el('b', { id: 'bank-konto' }, geld(stand.konto))),
      ...(wartend.length ? [el('div', { class: 'info-zeile' }, t('waechst') + ':'), ...wartend] : []));
  };
  const render = () => {
    zeigeStatus();
    inhalt.innerHTML = '';
    inhalt.append(status,
      el('div', { class: 'knopf-reihe' },
        knopf('⬇️ ' + t('einzahlen'), () => { modus = 'einzahlen'; eingabe = ''; meldung = null; render(); }, 'bank-gross ' + (modus === 'einzahlen' ? 'gruen' : '')),
        knopf('⬆️ ' + t('abholen'), () => { modus = 'abholen'; eingabe = stand.konto ? String(stand.konto) : ''; meldung = null; render(); }, 'bank-gross ' + (modus === 'abholen' ? 'blau' : ''))),
      el('div', { class: 'betrag-anzeige', id: 'bank-betrag' }, eingabe ? geld(+eingabe) : '0'),
      el('div', { class: 'knopf-reihe' }, knopf(`✅ ${modus === 'einzahlen' ? t('einzahlen') : t('abholen')}`, () => {
        const r = modus === 'einzahlen' ? einzahlen(stand, +eingabe, cfg) : abholen(stand, +eingabe);
        meldung = { ok: r.ok, text: r.meldung };
        if (r.ok) { SFX.kauf(); sprich(modus === 'einzahlen' ? 'eingezahlt' : 'abgeholt'); eingabe = ''; beiAenderung(); }
        else { SFX.fehler(); if (r.zuWenig) sprich('nicht_genug'); }
        render();
      }, 'gruen bank-gross'), knopf('🚪 ' + t('raus'), () => schliessePanel(), 'rot bank-gross')),
      meldung ? el('div', { class: 'meldung ' + (meldung.ok ? 'gruen' : 'rot'), id: 'bank-meldung' }, meldung.text) : '',
      el('div', { class: 'zahlenfeld' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(z => el('button', { onclick: () => { SFX.klick(); if (z === 'C') eingabe = ''; else if (z === '⌫') eingabe = eingabe.slice(0, -1); else if (eingabe.length < 9) eingabe = (eingabe + z).replace(/^0+/, ''); meldung = null; render(); } }, z))),
      el('div', { class: 'info-zeile', style: 'font-size:14px;opacity:.7' }, t('stufen_info'))
    );
  };
  render();
  let vorher = '';
  const timer = setInterval(() => { const jetzt = stand.anlagen.length + '/' + stand.konto + '/' + stand.geld; if (stand.anlagen.length || jetzt !== vorher) zeigeStatus(); vorher = jetzt; }, 1000);
  panel('🏦 ' + t('bank_titel'), inhalt, () => clearInterval(timer));
}

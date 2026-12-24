// Bauauftrag 7 (A4): Polizei an der Haustür – ein echtes Gespräch statt nur dastehen.
// Ablauf: Polizei grüsst und sagt, warum sie da ist → das Kind antwortet (Mikrofon, Schreiben oder Knöpfe)
// → Polizei fragt nach → Entscheidung: ehrlich = Verwarnung; «war ich nicht» = manchmal glaubt sie es, sonst mit auf die Wache.
// Kindgerecht: niemand wird verletzt. Mit KI (wenn eingeschaltet) antwortet die Polizei frei, sonst feste Sätze.
import { t, getLang } from './i18n.js';
import { el, panel, schliessePanel, knopf } from './ui.js';
import { sprichRolle, SFX } from './sound.js';
import { hoere, kannHoeren, kiBereit, kiRolle, kiRolleNeu } from './ki.js';

const wort = (liste) => new RegExp(`(^|[^\\p{L}])(${liste})($|[^\\p{L}])`, 'iu');
const EHRLICH = wort("ja|jaa|stimmt|tut mir leid|entschuldigung|sorry|yes|yeah|i did|it was me|ich war es|ich war das|ich wars|نعم|آسف|اسف|أنا فعلت|انا فعلت|صح");
const NEIN = wort("nein|nicht|nö|no|not|never|nope|wasn't me|لا|مش|ما كان|ليس");
const VERSPRECHEN = wort("ja|versprochen|versprech[a-z]*|ok|okay|gut|mach ich|yes|promise|sure|نعم|أعدك|اعدك|حاضر|طيب");

export function tuerEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  // opts: { grund: 'anzeige'|'loch'|..., gut(), schlecht() }
  P.tuerGespraech = function (opts = {}) {
    const g = this; kiRolleNeu(); const stimme = { pitch: 1.0, rate: 1.0 }; // BA10: freundliche, warme Stimme
    const inhalt = el('div', { class: 'tuer-gespraech' }); let fertig = false;
    const kopf = el('div', { class: 'polizei-kopf', id: 'tuer-kopf' }, '👮‍♂️🚪');
    const pol = el('div', { class: 'info-zeile tuer-pol', id: 'tuer-pol' }), du = el('div', { class: 'info-zeile tuer-du', id: 'tuer-du' });
    const reihe = el('div', { class: 'knopf-reihe', id: 'tuer-knoepfe' });
    inhalt.append(kopf, pol, du, reihe);
    this.tuerVerlauf = [];
    const sagt = async (text) => { pol.textContent = '👮 ' + text; this.tuerVerlauf.push({ wer: 'polizei', text }); await sprichRolle(text, stimme, getLang()); };
    // Eine Antwort vom Kind holen: Mikrofon, Schreiben oder schnelle Knöpfe
    const antwort = (schnell) => new Promise(res => {
      const fertigMit = (x) => { if (!x) return; du.textContent = '🗣️ ' + x; this.tuerVerlauf.push({ wer: 'kind', text: x }); reihe.replaceChildren(); res(x); };
      const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'tuer-feld', dir: 'auto', placeholder: t('rayan_schreib') }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fertigMit(feld.value.trim()); });
      const mic = knopf('🎤 ' + t('rayan_sprich'), async () => { mic.classList.add('hoert'); const x = await hoere(z => { du.textContent = '🗣️ ' + z; }); mic.classList.remove('hoert'); if (x) fertigMit(x); }, 'gruen gross-mic');
      reihe.replaceChildren(...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => fertigMit(feld.value.trim()), 'blau'),
        ...schnell.map(([id, txt, cls]) => { const b = knopf(txt, () => fertigMit(txt), cls); b.id = id; return b; }));
    });
    // Polizei-Antwort: KI wenn möglich, sonst fester Satz
    const frei = async (fest, kind) => {
      if (kiBereit() && CFG.ki?.polizeiFrei !== false) { try { const a = await kiRolle(`einen freundlichen Polizisten an der Haustür (Grund: ${opts.grund || 'Anzeige'}). Kurz antworten, dann genau diese Frage stellen: «${fest}»`, kind, this.spielerName(this.sp)); if (a) return a; } catch {} }
      return fest;
    };
    const ende = (gut) => { if (fertig) return; fertig = true; this.tuerErgebnis = gut ? 'gut' : 'schlecht'; setTimeout(() => { schliessePanel(); (gut ? opts.gut : opts.schlecht)?.(); }, 600); };
    const ablauf = async () => {
      SFX.tuer?.();
      await sagt(t('tuer_hallo') + ' ' + t('tuer_grund_' + (opts.grund || 'anzeige')));
      let a = await antwort([['tuer-ja', '🙋 ' + t('tuer_knopf_ja'), 'blau'], ['tuer-nein', '🙅 ' + t('tuer_knopf_nein'), '']]);
      if (!EHRLICH.test(a) && !NEIN.test(a)) { await sagt(t('tuer_nochmal')); a = await antwort([['tuer-ja', '🙋 ' + t('tuer_knopf_ja'), 'blau'], ['tuer-nein', '🙅 ' + t('tuer_knopf_nein'), '']]); }
      if (EHRLICH.test(a) && !NEIN.test(a)) {
        await sagt(await frei(t('tuer_ehrlich_frage'), a));
        const v = await antwort([['tuer-versprechen', '🤝 ' + t('tuer_knopf_versprechen'), 'gruen']]);
        await sagt(VERSPRECHEN.test(v) ? t('tuer_verwarnung') : t('tuer_verwarnung_streng'));
        ende(true); return;
      }
      await sagt(await frei(t('tuer_wo_warst_du'), a));
      await antwort([['tuer-zuhause', '🏠 ' + t('tuer_knopf_zuhause'), 'blau'], ['tuer-draussen', '🌳 ' + t('tuer_knopf_draussen'), '']]);
      SFX.klick?.(); pol.textContent = '🤔 …'; await new Promise(r => setTimeout(r, 900));
      const glaubt = Math.random() < (CFG.regeln?.tuerGlaubt ?? 0.5);
      await sagt(glaubt ? t('tuer_glaubt') : t('tuer_glaubt_nicht'));
      ende(glaubt);
    };
    panel('🚪 ' + t('tuer_titel'), inhalt, () => { if (!fertig) { fertig = true; opts.schlecht?.(); } });
    ablauf().catch(e => { console.error('Tür', e); ende(false); });
  };
}

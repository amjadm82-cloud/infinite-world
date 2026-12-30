// Papa 24.12.2026: LERNEN IM ZENTRUM. Buchstaben-Jagd überall (Auto, Laufen, Springen, Fliegen, Dächer, Portal-Welten, im All).
// Oben steht immer das aktuelle Wort (Wortliste aus MynaLingua, Stufen je Kind). Viele leuchtende, bewegte Buchstaben;
// etwa jeder 2.–3. ist der nächste richtige. Beim Einsammeln spricht eine Stimme den LAUT («mmm», nicht «em»).
// Wort fertig → das Kind sagt es laut (Spracherkennung, freihändig); ohne Mikrofon eine Ersatz-Aufgabe. Belohnung: Spielgeld + Stern.
// Automatisch schwerer (8 von 10 richtig → nächste Stufe), bei vielen Fehlern sanft zurück. Verteilte Wiederholung (1, 3, 7, 14, 30 Tage).
// Zähler «heute gelernt» und Papa-Übersicht. Ab und zu «Laut hören» (nur Ton; später Papas echte Aussprache-Videos aus assets/aussprache-videos/).
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { sprichIn, SFX, hatLernAudio } from './sound.js';
import { hoere, kannHoeren, HOER } from './ki.js';
import { aehnlich } from './lernen.js';
import { LuftWort, buchstabenVon, textur as ballonTextur } from './luftwort.js';

const STIMME = { de: 'de-DE', en: 'en-GB', ar: 'ar-SA' }, ERKENNUNG = { de: 'de-CH', en: 'en-GB', ar: 'ar-SA' };
const T = {
  de: { ziel: 'Sammle', heute: 'heute', sag: 'Super gesammelt! Sag jetzt das Wort laut:', sag_satz: 'Super! Sag jetzt den ganzen Satz laut:', hoere: 'Ich höre zu …', richtig: 'Richtig gesagt!', fast: 'Fast! Hör nochmal genau hin:', nochmal: 'Nochmal sagen', selbst: 'Ich habe es gesagt',
    ersatz: 'Hör gut zu und tippe das richtige Wort an:', ersatz_ok: 'Richtig gewählt!', ersatz_falsch: 'Das war nicht ganz richtig – das Wort ist:', zuerst: 'Zuerst das {x}!', stufe: 'Stufe', auf: '🎉 Super! Du kommst eine Stufe höher: {x}', ab: '🙂 Wir üben noch ein bisschen leichter: {x}',
    wdh: 'Wiederholung', papa: 'Lernen – Übersicht für Papa', kind: 'Kind', sprache: 'Sprache', verlauf: 'Letzte Wörter', heute_l: 'Heute gelernt', gelernt: 'Gelernte Wörter', faellig: 'nächste Wiederholung', jetzt: 'jetzt', sterne: 'Sterne', keine: 'Noch keine.',
    mund: 'So klingt der Laut', mund_sag: 'Sprich nach:', mund_gut: 'Toll nachgesprochen!', weiter: 'Weiter',
    L0: 'Ganz kurze Wörter', L1: 'Kurze Wörter', L2: 'Laut-Gruppen (sch, ch, ei, au …)', L3: 'Lange Wörter', L4: 'Sätze' },
  en: { ziel: 'Collect', heute: 'today', sag: 'Great collecting! Now say the word out loud:', sag_satz: 'Great! Now say the whole sentence out loud:', hoere: 'I am listening …', richtig: 'Well said!', fast: 'Almost! Listen again:', nochmal: 'Say it again', selbst: 'I said it',
    ersatz: 'Listen and tap the right word:', ersatz_ok: 'Right choice!', ersatz_falsch: 'Not quite – the word is:', zuerst: 'First the {x}!', stufe: 'Level', auf: '🎉 Great! You go up a level: {x}', ab: '🙂 Let\'s practise a bit easier: {x}',
    wdh: 'Review', papa: 'Learning – overview for Dad', kind: 'Child', sprache: 'Language', verlauf: 'Last words', heute_l: 'Learned today', gelernt: 'Learned words', faellig: 'next review', jetzt: 'now', sterne: 'Stars', keine: 'None yet.',
    mund: 'This is how the sound sounds', mund_sag: 'Say it after me:', mund_gut: 'Great repeating!', weiter: 'Continue',
    L0: 'Very short words', L1: 'Short words', L2: 'Sound groups (sh, ch, th, ee …)', L3: 'Long words', L4: 'Sentences' },
  ar: { ziel: 'اجمع', heute: 'اليوم', sag: 'أحسنت الجمع! قل الكلمة بصوت عالٍ:', sag_satz: 'أحسنت! قل الجملة كلها بصوت عالٍ:', hoere: 'أنا أستمع …', richtig: 'نطق صحيح!', fast: 'تقريبًا! استمع مرة أخرى:', nochmal: 'قلها مرة أخرى', selbst: 'لقد قلتها',
    ersatz: 'استمع واضغط على الكلمة الصحيحة:', ersatz_ok: 'اختيار صحيح!', ersatz_falsch: 'ليس تمامًا – الكلمة هي:', zuerst: 'أولًا حرف {x}!', stufe: 'المستوى', auf: '🎉 رائع! انتقلت إلى مستوى أعلى: {x}', ab: '🙂 لنتدرب بشكل أسهل قليلًا: {x}',
    wdh: 'مراجعة', papa: 'التعلّم – نظرة لبابا', kind: 'الطفل', sprache: 'اللغة', verlauf: 'آخر الكلمات', heute_l: 'تعلّم اليوم', gelernt: 'كلمات متعلَّمة', faellig: 'المراجعة القادمة', jetzt: 'الآن', sterne: 'نجوم', keine: 'لا شيء بعد.',
    mund: 'هكذا يبدو الصوت', mund_sag: 'قل بعدي:', mund_gut: 'أحسنت الترديد!', weiter: 'متابعة',
    L0: 'كلمات قصيرة جدًا', L1: 'كلمات قصيرة', L2: 'كلمات طويلة قليلًا', L3: 'كلمات طويلة', L4: 'جمل' }
};
const tx = (k, v) => { let s = (T[getLang()] || T.de)[k] ?? T.de[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll('{' + a + '}', b); return s; };

// ---------- Laute (nicht Buchstabennamen) ----------
const LAUT = {
  de: { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', ä: 'ä', ö: 'ö', ü: 'ü', m: 'mmm', n: 'nnn', l: 'lll', s: 'sss', f: 'fff', w: 'www', r: 'rrr', h: 'hhh', b: 'bö', d: 'dö', g: 'gö', k: 'kö', p: 'pö', t: 'tö', z: 'tss', j: 'jö', v: 'fff', x: 'ks', y: 'ü', q: 'kw', c: 'k', ß: 'sss',
    sch: 'schhh', ch: 'chhh', ei: 'ei', au: 'au', eu: 'eu', äu: 'eu', ie: 'ii', ng: 'ng', ck: 'k', pf: 'pf', st: 'scht', sp: 'schp', qu: 'kw' },
  en: { a: 'ah', b: 'buh', c: 'kuh', d: 'duh', e: 'eh', f: 'fff', g: 'guh', h: 'hhh', i: 'ih', j: 'juh', k: 'kuh', l: 'lll', m: 'mmm', n: 'nnn', o: 'oh', p: 'puh', q: 'kwuh', r: 'rrr', s: 'sss', t: 'tuh', u: 'uh', v: 'vvv', w: 'wuh', x: 'ks', y: 'yuh', z: 'zzz',
    sh: 'shhh', ch: 'chuh', th: 'thhh', ee: 'ee', oo: 'oo', ai: 'ay', ck: 'kuh', ng: 'ng', ow: 'ow', oa: 'oh' }
};
// Laut abspielen: einzelne Buchstaben mit der MynaLingua-Lautaufnahme (audio/lernen/…/myna-laut-x.mp3), sonst Gerätestimme mit Laut-Schreibweise
export function lautSprechen(tok, lang) { const g = String(tok); if (lang !== 'ar' && g.length === 1 && hatLernAudio(g.toUpperCase(), lang)) return sprichIn(g.toUpperCase(), lang, STIMME[lang]); sprichIn(lautText(tok, lang), lang, STIMME[lang]); }
export function lautText(tok, lang) { const k = String(tok || '').toLowerCase(); if (lang === 'ar') return /[\u064B-\u0652]/.test(tok) ? tok : tok + '\u064E'; return LAUT[lang]?.[k] ?? k; }
const GRUPPEN = { de: ['sch', 'äu', 'ei', 'au', 'eu', 'ie', 'ch', 'ng', 'ck', 'pf', 'qu', 'st', 'sp'], en: ['sh', 'ch', 'th', 'ee', 'oo', 'ai', 'ck', 'ng', 'oa'] };
// Wort in Sammel-Teile zerlegen (ab Stufe 2 mit Laut-Gruppen; «st/sp» nur am Wortanfang)
export function teile(wort, lang, gruppen) {
  const b = buchstabenVon(wort, lang); if (!gruppen || !GRUPPEN[lang]) return b;
  const w = b.join('').toLowerCase(), out = []; let i = 0;
  while (i < w.length) { const g = GRUPPEN[lang].find(x => w.startsWith(x, i) && (!['st', 'sp'].includes(x) || i === 0)); if (g) { out.push(b.slice(i, i + g.length).join('')); i += g.length; } else { out.push(b[i]); i++; } }
  return out;
}
const gleich = (a, b, lang) => lang === 'ar' ? a === b : String(a).toLowerCase() === String(b).toLowerCase();
const gross = (x, lang) => lang === 'ar' ? x : (x === 'ß' ? 'ß' : x.toUpperCase());
const ALPHA = { de: [...'ABDEFGHIKLMNOPRSTUWZÄÖÜ'], en: [...'ABCDEFGHIKLMNOPRSTUVWY'] };
const FARBEN = ['#ff5a5f', '#ffb400', '#3ec300', '#00a6ed', '#a259ff', '#ff7eb6', '#ff8c42', '#2ec4b6'];
const TAGE = [1, 3, 7, 14, 30], TAG = 86400000;
const DRUECK = { de: 'Drück und sag das Wort', en: 'Press and say the word', ar: 'اضغط وقل الكلمة' };
export const K = { anteilStufe: [0.5, 0.42, 0.36, 0.3, 0.26], pool: 44, anteil: 0.42, minVorne: 3, weit: 75, fang: 1.5, fangAuto: 2.6, fangFlug: 2.2, mundAlleMin: 12, belohnBasis: 100, belohnProTeil: 20 };

const TEX = new Map();
function textur(b, farbe) {
  const key = b + farbe; if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, farbe); g.addColorStop(0.75, farbe + '88'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.font = `bold ${b.length > 2 ? 46 : b.length > 1 ? 58 : 76}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 9; x.strokeStyle = '#1b1b3a'; x.strokeText(b, 64, 68); x.fillStyle = '#ffffff'; x.fillText(b, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; TEX.set(key, t); return t;
}

export class WortJagd {
  constructor(spiel, CFG) { this.g = spiel; this.CFG = CFG; this.liste = []; this.zeit = 0; this.runde = null; this.spielZeit = 0; this.gesehen = new Set(); this.idZ = 0; this.sagtSeit = 0; }
  get L() { return this.g.lernen; }
  lang() { return this.L?.sprache() || 'de'; }
  // Zustand je Kind (stand ist je Kind) und je Sprache
  zust(lang = this.lang()) {
    const l = this.g.stand.lernen ||= {}; const j = (l.jagd ||= {});
    if (!j[lang]) { const s = this.L?.stufe(lang) ?? 0; j[lang] = { stufe: s <= 0 ? 0 : s === 1 ? 1 : s === 2 ? 2 : 3, verlauf: [], wh: {}, sterne: 0, inStufe: 0 }; }
    return j[lang];
  }
  heute() { const l = this.g.stand.lernen ||= {}; const tag = new Date().toISOString().slice(0, 10); if (l.heute?.tag !== tag) l.heute = { tag, n: 0, woerter: [] }; return l.heute; }

  // ---------- Wort wählen: fällige Wiederholung oder neues Wort der Stufe ----------
  async wortWaehlen() {
    const L = this.L; if (!L) return null; const lang = this.lang(), d = await L.daten(lang); if (!d) return null; const Z = this.zust(lang), jetzt = Date.now();
    const lvl = Z.stufe, gruppen = lvl >= 2 && lang !== 'ar';
    const faellig = Object.entries(Z.wh).filter(([, w]) => w.f <= jetzt && (w.lvl ?? 0) <= lvl).sort((a, b) => a[1].f - b[1].f);
    let item = null, wdh = false;
    if (faellig.length && (Math.random() < 0.35 || this.erzwingWdh)) { const t = faellig[0][0]; for (const s of d.stufen) { item = s.items.find(x => x.t === t); if (item) break; } wdh = !!item; }
    if (!item) {
      const len = w => buchstabenVon(w, lang).length, ohneLeer = x => !x.t.includes(' ');
      const filter = [x => ohneLeer(x) && len(x.t) >= 2 && len(x.t) <= 3, x => ohneLeer(x) && len(x.t) >= 3 && len(x.t) <= 5,
        x => ohneLeer(x) && len(x.t) <= 8 && (lang === 'ar' ? len(x.t) >= 4 : teile(x.t, lang, true).length < len(x.t)), x => ohneLeer(x) && len(x.t) >= 5 && len(x.t) <= 9,
        x => x.t.split(' ').length >= 3 && x.t.split(' ').length <= 6][lvl];
      const quellen = [[1], [1], [1, 2], [2], [3]][lvl].map(n => d.stufen.find(s => s.nr === n)).filter(Boolean);
      for (const q of quellen.sort(() => Math.random() - 0.5)) { item = L.waehle(q, filter) || q.items.find(filter); if (item && filter(item)) break; item = null; }
      if (!item) item = d.stufen[1].items.find(x => !x.t.includes(' ')) || null; if (!item) return null;
    }
    // Sätze: gesammelt wird das längste Wort, gesagt der ganze Satz
    const satz = item.t.includes(' '); const ziel = satz ? item.t.split(' ').map(w => w.replace(/[.,!?؟،]/g, '')).sort((a, b) => buchstabenVon(b, lang).length - buchstabenVon(a, lang).length)[0] : item.t;
    return { item, lang, satz, ziel, teile: teile(ziel, lang, gruppen), wdh, d, lvl };
  }
  async neu() {
    this.weg(); const w = await this.wortWaehlen(); if (!w) return false;
    this.runde = { ...w, pos: 0, fertig: false, start: Date.now(), sagFehler: 0 }; this.letzteZuerst = 0;
    this.banner(); setTimeout(() => this.vorlesen(), 400); this.rundenZahl = (this.rundenZahl || 0) + 1; return true;
  }
  vorlesen() { const R = this.runde; if (R) sprichIn(R.satz ? R.item.t : R.ziel, R.lang, STIMME[R.lang]); }
  naechstes() { const R = this.runde; return R && !R.fertig ? R.teile[R.pos] : null; }

  // ---------- Banner oben (immer sichtbar) ----------
  banner() {
    let b = $('wort-jagd'); if (!b) { b = el('div', { id: 'wort-jagd' }); $('hud').append(b); }
    const R = this.runde; if (!R) { b.hidden = true; return; }
    const Z = this.zust(R.lang), h = this.heute();
    b.replaceChildren(el('span', { class: 'wj-bild' }, R.item.bild || (R.satz ? '💬' : '🔤')),
      el('span', { class: 'wj-wort', dir: R.lang === 'ar' ? 'rtl' : 'ltr' }, ...R.teile.map((x, i) => el('b', { class: i < R.pos ? 'ok' : i === R.pos ? 'jetzt' : '' }, i < R.pos ? gross(x, R.lang) : i === R.pos ? gross(x, R.lang) : '·'))),
      el('button', { class: 'wj-ohr', id: 'wj-ohr', onclick: e => { e.stopPropagation(); this.vorlesen(); } }, '🔊'),
      el('span', { class: 'wj-info' }, (R.wdh ? '🔁 ' : '') + `${tx('stufe')} ${Z.stufe + 1} · ⭐ ${Z.sterne} · 📅 ${tx('heute')} ${h.n}`),
      el('button', { class: 'wj-papa', id: 'wj-papa', onclick: e => { e.stopPropagation(); this.papaPanel(); } }, '📊'));
    b.hidden = false; b.dataset.wort = R.ziel; b.dataset.naechstes = this.naechstes() || '';
  }

  // ---------- Buchstaben in die Welt setzen ----------
  modus() { const g = this.g; if (g.rakete?.aktiv) return 'rakete'; if (g.wo === 'innen') return g.innen?.welt8 ? 'portal' : null; if (g.wo !== 'welt') return null; if (g.imAuto && g.auto) return 'auto'; if (g.stand.ba8Kraft?.fliegen && (g.flugH || 0) > 0.05) return 'flug'; return 'fuss'; }
  szene() { const g = this.g; return g.wo === 'innen' ? g.innen?.scene : g.welt; }
  ich() { const g = this.g; if (g.imAuto && g.auto) return { x: g.auto.x, y: 1.2, z: g.auto.z, rot: g.auto.rot, v: Math.abs(g.auto.v) }; return { x: g.p.x, y: g.p.y + 1.0, z: g.p.z, rot: g.p.rot, v: g.p.tempo || 0 }; }
  platzFinden(m, ich, vorne) {
    const g = this.g, fx = Math.sin(ich.rot), fz = Math.cos(ich.rot);
    for (let n = 0; n < 14; n++) {
      let d, quer, y;
      if (m === 'auto') { d = vorne ? 14 + Math.random() * 55 : 6 + Math.random() * 30; quer = (Math.random() - 0.5) * (vorne ? 3 : 14); y = 1.1 + Math.random() * 0.6; }
      else if (m === 'flug') { d = 6 + Math.random() * 30; quer = (Math.random() - 0.5) * 16; y = ich.y + (Math.random() - 0.5) * 3; }
      else if (m === 'portal') { d = 3 + Math.random() * 12; quer = (Math.random() - 0.5) * 12; y = 1.0 + Math.random() * 1.6; }
      else { d = 3 + Math.random() * 22; quer = (Math.random() - 0.5) * 18; const r = Math.random(); y = r < 0.55 ? 1.0 : r < 0.85 ? 2.6 : 6 + Math.random() * 3; } // laufen, springen, über den Dächern
      if (!vorne) { const a = Math.random() * Math.PI * 2; d *= 0.8; const x = ich.x + Math.cos(a) * d, z = ich.z + Math.sin(a) * d; if (m === 'portal' || m === 'flug' || g.stadt?.frei(x, z) || y > 5) return { x, y, z }; continue; }
      const x = ich.x + fx * d + fz * quer, z = ich.z + fz * d - fx * quer;
      if (m === 'portal' || m === 'flug' || y > 5 || g.stadt?.frei(x, z)) return { x, y, z };
    }
    return null;
  }
  setzen(tok, pos, sz) {
    const R = this.runde, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textur(gross(tok, R.lang), FARBEN[(this.idZ++) % FARBEN.length]), transparent: true, depthWrite: false, fog: false }));
    const gr = this.modus() === 'auto' ? 2.1 : 1.6; s.scale.set(gr, gr, 1); s.position.set(pos.x, pos.y, pos.z); s.renderOrder = 5;
    s.userData = { tok, basisY: pos.y, ph: Math.random() * 6, gr, id: this.idZ, born: this.zeit }; sz.add(s); this.liste.push(s); return s;
  }
  ablenker() { const R = this.runde, soll = this.naechstes(); const extra = R.lvl >= 2 && GRUPPEN[R.lang] ? GRUPPEN[R.lang].slice(0, 6) : [];
    const alpha = R.lang === 'ar' ? (R.d.stufen[0].items.map(x => x.t)) : [...ALPHA[R.lang] || ALPHA.de, ...extra];
    for (let n = 0; n < 10; n++) { const t = alpha[(Math.random() * alpha.length) | 0]; if (!gleich(t, soll, R.lang)) return t; } return alpha[0]; }
  auffuellen() {
    const m = this.modus(), sz = this.szene(); const R = this.runde; if (!m || m === 'rakete' || !sz || !R || R.fertig) return;
    const ich = this.ich(), fx = Math.sin(ich.rot), fz = Math.cos(ich.rot), soll = this.naechstes(); if (!soll || !R.d) return;
    // weg: zu weit, andere Szene, hinter dem Auto
    for (let i = this.liste.length - 1; i >= 0; i--) { const s = this.liste[i], dx = s.position.x - ich.x, dz = s.position.z - ich.z, dist = Math.hypot(dx, dz);
      if (s.parent !== sz || dist > K.weit * (m === 'portal' ? 0.4 : 1) || (m === 'auto' && dist > 25 && dx * fx + dz * fz < -10)) { s.parent?.remove(s); s.material.dispose(); this.liste.splice(i, 1); } }
    const vorneRichtig = () => this.liste.filter(s => s.visible && gleich(s.userData.tok, soll, R.lang) && ((s.position.x - ich.x) * fx + (s.position.z - ich.z) * fz) > 2 && Math.hypot(s.position.x - ich.x, s.position.z - ich.z) < 45).length;
    const ziel = m === 'portal' ? 24 : K.pool; let n = 0;
    while (vorneRichtig() < K.minVorne && n++ < 6) { const p = this.platzFinden(m, ich, true); if (p) this.setzen(soll, p, sz); }
    while (this.liste.length < ziel && n++ < 40) { const richtig = Math.random() < (K.anteilStufe[R.lvl] ?? K.anteil), p = this.platzFinden(m, ich, Math.random() < 0.7); if (p) this.setzen(richtig ? soll : this.ablenker(), p, sz); }
  }
  // Nach dem Einsammeln: Buchstaben, die bisher «richtig» waren, bleiben – neue richtige kommen dazu (auffuellen sorgt dafür)

  // ---------- jedes Bild ----------
  update(dt) {
    const g = this.g; if (!g.lernen) return; this.zeit += dt; this.spielZeit += dt;
    const m = this.modus(), voll = document.body.classList.contains('ba8-vollbild');
    const b = $('wort-jagd'); if (b) b.hidden = !this.runde || voll || m === 'rakete' || (g.wo === 'innen' && m !== 'portal');
    if (!this.runde) { if (!this.startet && (m === 'fuss' || m === 'auto' || m === 'flug' || m === 'portal')) { this.startet = true; this.neu().finally(() => { this.startet = false; }); } return; }
    if (!m || voll) return;
    if ((this.fuellT = (this.fuellT || 0) + dt) > 0.4) { this.fuellT = 0; this.auffuellen(); }
    const ich = this.ich(), R = this.runde; const fang = m === 'auto' ? K.fangAuto : m === 'flug' ? K.fangFlug : K.fang;
    const kp = g.kamera.position;
    for (const s of this.liste) { const u = s.userData; s.position.y = u.basisY + Math.sin(this.zeit * 2 + u.ph) * 0.25; s.material.rotation = Math.sin(this.zeit * 1.3 + u.ph) * 0.15; const pu = 1 + Math.sin(this.zeit * 4 + u.ph) * 0.06; s.scale.set(u.gr * pu, u.gr * pu, 1);
      if (u.weg) { s.position.addScaledVector(u.weg, dt); u.weg.multiplyScalar(Math.pow(0.2, dt)); u.basisY = s.position.y - Math.sin(this.zeit * 2 + u.ph) * 0.25; }
      if (s.visible && Math.hypot(s.position.x - kp.x, s.position.z - kp.z) < 70) this.gesehen.add(u.id); }
    if (R.fertig || panelOffen()) return;
    for (const s of this.liste) {
      if (!s.visible) continue; const dy = Math.abs(s.position.y - ich.y), dh = Math.hypot(s.position.x - ich.x, s.position.z - ich.z);
      if (dh > fang || dy > (m === 'auto' ? 1.6 : fang)) continue;
      const u = s.userData;
      if (gleich(u.tok, R.teile[R.pos], R.lang)) {
        s.visible = false; R.pos++; this.funken(s.position); this.g.stand.geld += 5; SFX.muenze(); this.g.hudAktualisieren?.();
        lautSprechen(u.tok, R.lang); this.gesammelt = (this.gesammelt || 0) + 1;
        // gleiche alte «richtige» werden nun normale Ablenker – neue richtige entstehen für den nächsten Teil
        if (R.pos >= R.teile.length) { R.fertig = true; R.sammelSek = (Date.now() - R.start) / 1000; this.banner(); setTimeout(() => { if (this.runde === R) this.sagen(); }, 900); }
        else this.banner();
        return;
      }
      if (!u.weg) { R.falsch = (R.falsch || 0) + 1; this.falschGesamt = (this.falschGesamt || 0) + 1; u.weg = s.position.clone().sub(new THREE.Vector3(ich.x, s.position.y, ich.z)).normalize().multiplyScalar(m === 'auto' ? 10 : 4); SFX.bums?.();
        if (Date.now() - this.letzteZuerst > 4500) { this.letzteZuerst = Date.now(); sprechblase('🙂 ' + tx('zuerst', { x: gross(R.teile[R.pos], R.lang) }), 2200); } }
    }
  }
  funken(pos) { const sz = this.szene(); if (!sz) return; const p = [], v = []; for (let i = 0; i < 16; i++) { p.push(pos.x, pos.y, pos.z); v.push((Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const pt = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffe066', size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sz.add(pt);
    let t = 0; const step = () => { t += 0.03; const a = geo.attributes.position; for (let k = 0; k < a.count; k++) a.setXYZ(k, a.getX(k) + v[k * 3] * 0.03, a.getY(k) + v[k * 3 + 1] * 0.03, a.getZ(k) + v[k * 3 + 2] * 0.03); a.needsUpdate = true; pt.material.opacity = 1 - t; if (t < 1) setTimeout(step, 30); else { sz.remove(pt); geo.dispose(); pt.material.dispose(); } }; step(); }

  // ---------- Wort laut sagen (freihändig), ohne Mikrofon Ersatz-Aufgabe ----------
  sagen() {
    const R = this.runde; if (!R) return; const lang = R.lang, item = R.item, soll = item.t;
    let fertig = false; const status = el('div', { class: 'info-zeile', id: 'wj-status' }, R.satz ? tx('sag_satz') : tx('sag'));
    const reihe = el('div', { class: 'knopf-reihe', id: 'wj-reihe' });
    const ende = (ok, art) => { if (fertig) return; fertig = true; this.ergebnis(ok, art); status.textContent = ok ? '✅ ' + (art === 'ersatz' ? tx('ersatz_ok') : tx('richtig')) : status.textContent; setTimeout(() => { if (box.isConnected) schliessePanel(); }, ok ? 1600 : 2600); };
    const hoeren = async () => {
      if (fertig) return; mic.classList.add('hoert'); status.textContent = '👂 ' + tx('hoere');
      const gh = await hoere(s => { status.textContent = '🗣️ ' + s.split('|')[0]; }, ERKENNUNG[lang], 3); mic.classList.remove('hoert'); this.letztGehoert = gh;
      if (HOER.blockiert) { status.textContent = '🎤 ' + DRUECK[lang]; return; }
      if (gh && gh.split('|').some(x => aehnlich(x, soll) || (R.satz && aehnlich(x, R.ziel) && x.split(' ').length >= soll.split(' ').length - 1))) return ende(true, 'gesagt');
      R.sagFehler++; status.textContent = (gh ? `🙂 «${gh.split('|')[0]}» – ` : '') + tx('fast');
      const zer = this.L?.zerlegen(item, lang) || soll; sprichIn(zer.replace(/[-·]/g, ', '), lang, STIMME[lang], true);
      if (R.sagFehler === 2) { reihe.append(Object.assign(knopf('🔊 ' + tx('mund'), () => this.mundbild(R.teile[0], lang), 'blau'), { id: 'wj-mund' })); }
      if (R.sagFehler >= 3 && !$('wj-selbst')) { reihe.append(Object.assign(knopf('✅ ' + tx('selbst'), () => ende(false, 'selbst'), 'gruen'), { id: 'wj-selbst' })); }
      // Bauauftrag 11: kein automatisches Nochmal-Zuhören – das Kind drückt 🎤
    };
    const mic = knopf('🎤 ' + DRUECK[lang], () => hoeren(), 'gruen gross-mic'); mic.id = 'wj-mic';
    const box = el('div', { class: 'lern-box wj-box', dir: lang === 'ar' ? 'rtl' : 'ltr' },
      el('div', { class: 'lern-kopf' }, el('span', {}, (R.wdh ? '🔁 ' : '🔤 ') + `${tx('stufe')} ${R.lvl + 1}`), el('span', { class: 'lern-preis' }, '🪙 +' + geld(this.preis()) + ' ⭐')),
      el('div', { class: 'lern-wort', id: 'wj-wort', dir: 'auto' }, item.bild ? el('span', { class: 'lern-bild' }, item.bild + ' ') : '', soll, item.s ? el('div', { class: 'lern-silben' }, item.s.replace(/-/g, ' · ')) : ''),
      knopf('🔊', () => sprichIn(soll, lang, STIMME[lang]), 'blau lern-ohr'), status, reihe);
    if (kannHoeren()) { reihe.append(mic); panel('🗣️ ' + tx('stufe') + ' ' + (R.lvl + 1), box, () => this.danach(fertig)); setTimeout(() => sprichIn(soll, lang, STIMME[lang]), 200); }
    else this.ersatz(box, status, reihe, ende);
  }
  // Ohne Mikrofon: Wort hören, unter drei Wörtern das richtige antippen
  ersatz(box, status, reihe, ende) {
    const R = this.runde, lang = R.lang, d = R.d; status.textContent = tx('ersatz'); const soll = R.satz ? R.ziel : R.item.t;
    const pool = (d.stufen[R.satz ? 2 : Math.min(2, Math.max(1, R.lvl))]?.items || []).map(x => x.t).filter(x => !x.includes(' ') && x !== soll);
    const andere = []; while (andere.length < 2 && pool.length) { const x = pool.splice((Math.random() * pool.length) | 0, 1)[0]; if (buchstabenVon(x, lang).length >= 2) andere.push(x); }
    const wahl = [soll, ...andere].sort(() => Math.random() - 0.5);
    $('wj-wort')?.replaceChildren(el('span', { class: 'lern-bild' }, R.item.bild || '👂'), ' ?');
    reihe.replaceChildren(...wahl.map(w => { const k = knopf(w, () => { if (w === soll) ende(true, 'ersatz'); else { status.textContent = tx('ersatz_falsch') + ' ' + soll; sprichIn(soll, lang, STIMME[lang]); ende(false, 'ersatz'); } }, 'blau'); k.classList.add('wj-wahl'); k.dataset.w = w; return k; }));
    panel('👂 ' + tx('stufe') + ' ' + (R.lvl + 1), box, () => this.danach(true)); setTimeout(() => sprichIn(soll, lang, STIMME[lang]), 300);
  }
  preis() { const R = this.runde; return K.belohnBasis + K.belohnProTeil * (R?.teile.length || 3) + (R?.lvl || 0) * 40; }
  ergebnis(ok, art) {
    const R = this.runde; if (!R || R.erledigt) return; R.erledigt = true; this.letzteTeile = R.teile; if (R.sagFehler >= 2) this.mundBald = true; const Z = this.zust(R.lang), st = this.g.stand;
    const richtig = ok && (art === 'ersatz' || R.sagFehler <= 1);
    if (ok) { const b = this.preis(); st.geld += b; Z.sterne++; st.freiWuensche = (st.freiWuensche || 0) + 1; st.sterneGesamt = (st.sterneGesamt || 0) + 1; // B3: Stern = 1 Gratis-Wunsch
      SFX.wunsch?.(); this.g.hudAktualisieren?.(); toast(`✨ ${R.item.t} · 🪙 +${geld(b)} · ⭐ +1 🎁 (${st.freiWuensche})`, 3000); this.belohnt = (this.belohnt || 0) + 1;
      const h = this.heute(); if (!h.woerter.includes(R.item.t)) { h.woerter.push(R.item.t); h.n++; } this.L?.merken(R.item, true); }
    else this.L?.merken(R.item, false);
    // verteilte Wiederholung
    const w = Z.wh[R.item.t] ||= { box: -1, f: 0, lvl: R.lvl, n: 0 }; w.n++; w.zuletzt = Date.now();
    if (richtig) { w.box = Math.min(TAGE.length - 1, w.box + 1); w.f = Date.now() + TAGE[w.box] * TAG; } else { w.box = Math.max(-1, w.box - 1); w.f = Date.now() + TAG; }
    // Stufe anpassen
    Z.verlauf.push(richtig ? 1 : 0); Z.verlauf = Z.verlauf.slice(-10); Z.inStufe++;
    const letzte10 = Z.verlauf.slice(-10), richtig10 = letzte10.reduce((a, b) => a + b, 0), falsch5 = Z.verlauf.slice(-5).filter(x => !x).length;
    if (Z.inStufe >= 5 && letzte10.length >= 5 && richtig10 >= Math.min(8, Math.ceil(letzte10.length * 0.8)) && Z.stufe < 4) { Z.stufe++; Z.verlauf = []; Z.inStufe = 0; const m = tx('auf', { x: tx('L' + Z.stufe) }); setTimeout(() => { sprechblase(m, 6000); sprichIn(m.replace(/^\S+\s/, ''), getLang(), STIMME[getLang()]); }, 1800); this.aufgestiegen = (this.aufgestiegen || 0) + 1; }
    else if (Z.inStufe >= 3 && falsch5 >= 3 && Z.stufe > 0) { Z.stufe--; Z.verlauf = []; Z.inStufe = 0; const m = tx('ab', { x: tx('L' + Z.stufe) }); setTimeout(() => sprechblase(m, 5000), 1800); this.abgestiegen = (this.abgestiegen || 0) + 1; }
    (Z.log ||= []).push({ t: R.item.t, ok: richtig, art, s: Math.round(R.sammelSek || 0), z: Date.now() }); Z.log = Z.log.slice(-30);
    this.g.speichern?.();
  }
  danach() { this.ergebnis(false, 'abgebrochen'); this.runde = null; this.weg(); this.banner();
    // ab und zu ein Mundbild (alle ~12 Minuten Spielzeit)
    if (this.mundBald || this.spielZeit > K.mundAlleMin * 60) { this.spielZeit = 0; this.mundBald = false; const R0 = this.letzteTeile; if (R0) setTimeout(() => this.mundbild(R0[0], this.lang()), 1500); }
    setTimeout(() => this.neu(), 2500); }
  weg() { for (const s of this.liste) { s.parent?.remove(s); s.material.dispose(); } this.liste = []; }

  // ---------- Laut hören (Bauauftrag 11: KEINE gezeichneten Mund-Cartoons mehr) ----------
  // Bis Papas echte Aussprache-Videos da sind: kein Bild, nur die Laut-Aufnahme (bzw. Stimme). Ordner: assets/aussprache-videos/
  // Ein Video erscheint nur, wenn Papa es in assets/aussprache-videos/liste.json einträgt.
  async clipListe() { if (this.clips !== undefined) return this.clips; try { const r = await fetch('assets/aussprache-videos/liste.json'); this.clips = r.ok ? await r.json() : {}; } catch { this.clips = {}; } return this.clips; }
  async mundbild(tok, lang) {
    if (!tok) return; const laut = String(tok).toLowerCase(), clips = await this.clipListe(), datei = clips?.[lang]?.[laut];
    const bild = datei ? el('video', { src: 'assets/aussprache-videos/' + datei, class: 'aussprache-video', id: 'aussprache-video', autoplay: '', playsinline: '', controls: '' })
      : el('div', { class: 'laut-gross', id: 'laut-gross' }, lang === 'ar' ? lautText(tok, lang) : gross(tok, lang));
    const st = el('div', { class: 'info-zeile', id: 'mund-status' }, tx('mund_sag') + ' «' + (lang === 'ar' ? lautText(tok, lang) : gross(tok, lang)) + '»');
    const sag = () => { if (!datei) lautSprechen(tok, lang); else { const v = document.getElementById('aussprache-video'); if (v) { v.currentTime = 0; v.play?.(); } } };
    const mic = knopf('🎤', async () => { st.textContent = '👂 …'; const gh = await hoere(() => {}, ERKENNUNG[lang], 3); st.textContent = '👏 ' + tx('mund_gut'); SFX.muenze?.(); this.mundNachgesprochen = (this.mundNachgesprochen || 0) + 1; this.mundGehoert = gh; }, 'gruen gross-mic'); mic.id = 'mund-mic';
    panel('🔊 ' + tx('mund'), el('div', { class: 'mund-box' }, bild, st, el('div', { class: 'knopf-reihe' }, knopf('🔊', sag, 'blau'), ...(kannHoeren() ? [mic] : []), knopf('➡️ ' + tx('weiter'), () => schliessePanel(), ''))));
    this.mundGezeigt = (this.mundGezeigt || 0) + 1; if (!datei) { sag(); setTimeout(sag, 1600); }
  }

  // ---------- Papa-Übersicht ----------
  papaPanel() {
    const lang = this.lang(), Z = this.zust(lang), h = this.heute(), jetzt = Date.now();
    const datum = f => f <= jetzt ? tx('jetzt') : new Date(f).toLocaleDateString(getLang() === 'ar' ? 'ar' : getLang() === 'en' ? 'en-GB' : 'de-CH');
    const gel = Object.entries(Z.wh).filter(([, w]) => w.box >= 0).sort((a, b) => a[1].f - b[1].f);
    panel('📊 ' + tx('papa'), el('div', { class: 'papa-lernen', id: 'papa-lernen' },
      el('div', { class: 'info-zeile' }, `👤 ${tx('kind')}: ${this.g.spielerName?.(this.g.sp) || this.g.sp?.id} · ${tx('sprache')}: ${lang.toUpperCase()}`),
      el('div', { class: 'h2', id: 'papa-stufe' }, `${tx('stufe')} ${Z.stufe + 1}/5 – ${tx('L' + Z.stufe)}`),
      el('div', { class: 'info-zeile' }, `${tx('verlauf')}: ${Z.verlauf.map(x => x ? '✅' : '❌').join(' ') || '—'} · ⭐ ${tx('sterne')}: ${Z.sterne}`),
      el('div', { class: 'h2' }, `📅 ${tx('heute_l')}: ${h.n}`), el('div', { class: 'info-zeile', id: 'papa-heute' }, h.woerter.join(', ') || tx('keine')),
      el('div', { class: 'h2' }, `📚 ${tx('gelernt')}: ${gel.length}`),
      el('div', { class: 'papa-liste', id: 'papa-gelernt' }, ...(gel.length ? gel.map(([t, w]) => el('div', { class: 'papa-zeile' }, el('b', {}, t), el('span', {}, `🔁 ${tx('faellig')}: ${datum(w.f)}`))) : [el('div', { class: 'info-zeile' }, tx('keine'))]))));
  }
}

// ---------- Einbau ----------
export function lernwelt8Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba8 = Object.assign({}, CFG.ba8 || {}); if (CFG.ba8.jagd) Object.assign(K, CFG.ba8.jagd);
  const altStart = P.w7Start;
  P.w7Start = function (...a) { const r = altStart?.apply(this, a); this.wortJagd = new WortJagd(this, CFG);
    // die alten, seltenen Ballone werden durch die Buchstaben-Jagd ersetzt
    if (this.ballone) { this.ballone.spaeter = () => {}; clearTimeout(this.ballone.T); this.ballone.w.weg(); } return r; };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); this.wortJagd?.update(dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); if (this.innen?.welt8) this.wortJagd?.update(dt); else { const b = $('wort-jagd'); if (b) b.hidden = true; } };
  // Im All (Rakete): auch dort falsche Buchstaben dazwischen, und beim Einsammeln den Laut sprechen
  const altLStart = LuftWort.prototype.start;
  LuftWort.prototype.start = async function (szene, modus, platz) {
    const ok = await altLStart.call(this, szene, modus, platz); if (!ok) return ok;
    const R = this.runde, alpha = R.lang === 'ar' ? R.d.stufen[0].items.map(x => x.t) : ALPHA[R.lang] || ALPHA.de;
    // Bauauftrag 11: auch die Ballone in der Stadt haben sichtbar FALSCHE Buchstaben dazwischen – je höher die Stufe, desto mehr
    if (modus === 'stadt') { const stufe = this.L?.stufe?.(R.lang) || 0, n = Math.max(3, Math.ceil(R.letters.length * (1.2 + stufe * 0.4))), echte = this.liste.slice(); let k = 0;
      for (let i = 0; i < n && k++ < n * 6; ) { const basis = echte[(Math.random() * echte.length) | 0]; if (!basis) break; let b; do b = alpha[(Math.random() * alpha.length) | 0]; while (R.letters.some(x => gleich(x, b, R.lang)) && alpha.length > R.letters.length + 2);
        const a = Math.random() * 6.28, r = 2.5 + Math.random() * 3, x = basis.position.x + Math.cos(a) * r, z = basis.position.z + Math.sin(a) * r;
        if (this.g.stadt && !this.g.stadt.frei(x, z)) continue; if (this.liste.some(q => Math.hypot(q.position.x - x, q.position.z - z) < 1.8)) continue;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ballonTextur(gross(b, R.lang), FARBEN[(i + 3) % FARBEN.length], true), transparent: true, depthWrite: false, fog: true })); s.scale.set(1.8, 2.7, 1);
        const y = 3.3 + (i % 3) * 0.6; s.position.set(x, y, z); s.userData = { b, i: -1, basisY: y, ph: Math.random() * 6, falsch: true }; szene.add(s); this.liste.push(s); i++; }
      R.falschZahl = this.liste.filter(s => s.userData.falsch).length; return ok; }
    if (modus !== 'all') return ok; const n = Math.ceil(R.letters.length * 1.5);
    for (let i = 0; i < n; i++) { const basis = this.liste[(Math.random() * this.liste.length) | 0]; if (!basis) break; let b; do b = alpha[(Math.random() * alpha.length) | 0]; while (R.letters.some(x => gleich(x, b, R.lang)) && alpha.length > R.letters.length + 2);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textur(gross(b, R.lang), FARBEN[i % FARBEN.length]), transparent: true, depthWrite: false })); s.scale.set(8, 8, 1);
      s.position.copy(basis.position).add(new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 30)); s.userData = { b, i: -1, basisY: s.position.y, ph: Math.random() * 6 }; szene.add(s); this.liste.push(s); }
    return ok;
  };
  LuftWort.prototype.lautVon = function (b) { const R = this.runde; if (R) lautSprechen(b, R.lang); };
}

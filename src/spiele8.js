// Bauauftrag 8, Nachtrag 11: Spiele-Macher-Computer (nur in Ryans und Adams Haus).
// Zweiter Computer neben dem Hacker-Arbeitsplatz. Baukasten: Welt, Held, Bausteine (Sterne, Münzen, Hindernisse, Trampoline, Ziel),
// lustige Figuren, Regel, Musik – per Tippen oder Sprache. Gefährliches → «Das ist nicht erlaubt». Spielen, speichern, dem Bruder schicken
// (nur Ryan ↔ Adam, über die Telefon-Verbindung der Familie).
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { mat } from './models.js';
import { gamingStuhl } from './moebel8.js';
import { hoere } from './ki.js';
import { verboten } from './ba8b.js';

const T = {
  de: { pc: 'Spiele-Computer', titel: 'Spiele-Macher', name: 'Name', namePh: 'Mein Spiel', welt: 'Welt', held: 'Held', bau: 'Bausteine', figuren: 'Lustige Figuren', regel: 'Regel', musik: 'Musik', sag: 'Sag oder schreib, was ins Spiel soll', hinzu: 'Hinzufügen', spielen: 'Spielen', speichern: 'Speichern', meine: 'Meine Spiele', neu: 'Neues Spiel',
    nicht_erlaubt: 'Das ist nicht erlaubt. Nimm lieber etwas Lustiges!', eingebaut: '{x} eingebaut!', unbekannt: '«{w}» kenne ich noch nicht – ich baue einen Glitzer-Stern ein ✨', leer: 'Noch keine Spiele gespeichert.', gespeichert: 'Spiel gespeichert!', voll: 'Höchstens 12 Spiele – lösche zuerst eines.',
    zeigen: 'An {n} schicken', geschickt: 'Spiel an {n} geschickt!', offline: '{n} ist gerade nicht online – später nochmal probieren.', bekommen: '🎮 {n} hat dir ein Spiel geschickt: «{s}»', vom: 'von {n}', wenig: 'Bau mindestens einen Baustein ein (z. B. Sterne).',
    w_wiese: 'Wiese', w_strand: 'Strand', w_weltall: 'Weltall', w_schnee: 'Schnee', w_wald: 'Wald', b_stern: 'Stern', b_muenze: 'Münze', b_hindernis: 'Hindernis', b_trampolin: 'Trampolin', b_ziel: 'Ziel',
    r_sterne: 'Sammle {n} Sterne', r_muenzen: 'Sammle {n} Münzen', r_ziel: 'Erreiche das Ziel', r_alles: 'Sammle alles in 60 s', m_froehlich: 'Fröhlich', m_ruhig: 'Ruhig', m_schnell: 'Schnell', m_aus: 'Aus',
    gewonnen: '🏆 Geschafft! Super gespielt!', zeit_um: '⏰ Zeit um – nochmal versuchen?', nochmal: 'Nochmal', fertig: 'Fertig', punkte: 'Punkte' },
  en: { pc: 'Game computer', titel: 'Game maker', name: 'Name', namePh: 'My game', welt: 'World', held: 'Hero', bau: 'Building blocks', figuren: 'Funny characters', regel: 'Rule', musik: 'Music', sag: 'Say or type what goes into the game', hinzu: 'Add', spielen: 'Play', speichern: 'Save', meine: 'My games', neu: 'New game',
    nicht_erlaubt: 'That is not allowed. Pick something funny instead!', eingebaut: '{x} added!', unbekannt: 'I don\'t know «{w}» yet – I\'ll add a glitter star ✨', leer: 'No games saved yet.', gespeichert: 'Game saved!', voll: 'At most 12 games – delete one first.',
    zeigen: 'Send to {n}', geschickt: 'Game sent to {n}!', offline: '{n} is not online right now – try again later.', bekommen: '🎮 {n} sent you a game: «{s}»', vom: 'from {n}', wenig: 'Add at least one building block (e.g. stars).',
    w_wiese: 'Meadow', w_strand: 'Beach', w_weltall: 'Space', w_schnee: 'Snow', w_wald: 'Forest', b_stern: 'Star', b_muenze: 'Coin', b_hindernis: 'Obstacle', b_trampolin: 'Trampoline', b_ziel: 'Goal',
    r_sterne: 'Collect {n} stars', r_muenzen: 'Collect {n} coins', r_ziel: 'Reach the goal', r_alles: 'Collect everything in 60 s', m_froehlich: 'Happy', m_ruhig: 'Calm', m_schnell: 'Fast', m_aus: 'Off',
    gewonnen: '🏆 You did it! Great playing!', zeit_um: '⏰ Time is up – try again?', nochmal: 'Again', fertig: 'Done', punkte: 'Points' },
  ar: { pc: 'حاسوب الألعاب', titel: 'صانع الألعاب', name: 'الاسم', namePh: 'لعبتي', welt: 'العالم', held: 'البطل', bau: 'قطع البناء', figuren: 'شخصيات مضحكة', regel: 'القاعدة', musik: 'الموسيقى', sag: 'قل أو اكتب ما يدخل في اللعبة', hinzu: 'أضف', spielen: 'العب', speichern: 'احفظ', meine: 'ألعابي', neu: 'لعبة جديدة',
    nicht_erlaubt: 'هذا غير مسموح. اختر شيئًا مضحكًا!', eingebaut: 'أُضيف {x}!', unbekannt: 'لا أعرف «{w}» بعد – سأضيف نجمة لامعة ✨', leer: 'لا توجد ألعاب محفوظة بعد.', gespeichert: 'حُفظت اللعبة!', voll: '12 لعبة كحد أقصى – احذف واحدة أولًا.',
    zeigen: 'أرسل إلى {n}', geschickt: 'أُرسلت اللعبة إلى {n}!', offline: '{n} غير متصل الآن – حاول لاحقًا.', bekommen: '🎮 أرسل لك {n} لعبة: «{s}»', vom: 'من {n}', wenig: 'أضف قطعة واحدة على الأقل (مثل النجوم).',
    w_wiese: 'مرج', w_strand: 'شاطئ', w_weltall: 'فضاء', w_schnee: 'ثلج', w_wald: 'غابة', b_stern: 'نجمة', b_muenze: 'عملة', b_hindernis: 'عائق', b_trampolin: 'ترامبولين', b_ziel: 'هدف',
    r_sterne: 'اجمع {n} نجوم', r_muenzen: 'اجمع {n} عملات', r_ziel: 'اصل إلى الهدف', r_alles: 'اجمع كل شيء في 60 ث', m_froehlich: 'مرحة', m_ruhig: 'هادئة', m_schnell: 'سريعة', m_aus: 'بدون',
    gewonnen: '🏆 أحسنت! لعب رائع!', zeit_um: '⏰ انتهى الوقت – مرة أخرى؟', nochmal: 'مرة أخرى', fertig: 'انتهى', punkte: 'نقاط' }
};
const tx = (k, p = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => p[n] ?? '');
const WELTEN = { wiese: ['#8fd16a', '#6fb64c'], strand: ['#f3dc9b', '#e5c574'], weltall: ['#1b1f4a', '#2b2f6a'], schnee: ['#eef6ff', '#d6e6f5'], wald: ['#4f9a4a', '#3f7f3b'] };
const HELDEN = ['🧒', '🐱', '🤖', '🦄', '🐸', '🐧'];
const BAU = { stern: '⭐', muenze: '🪙', hindernis: '🧱', trampolin: '🟣', ziel: '🏁' };
const REGELN = ['sterne', 'muenzen', 'ziel', 'alles'], MUSIK = ['froehlich', 'ruhig', 'schnell', 'aus'];
// Wörter → Bausteine / Figuren / Welten (DE, EN, AR)
const WORT_BAU = { stern: /stern|star|نجم|نجوم/, muenze: /münz|muenz|geld|coin|money|عمل|نقود/, hindernis: /mauer|wand|hindernis|block|stein|kiste|wall|obstacle|box|rock|جدار|عائق|صخر/, trampolin: /trampolin|sprung|jump|ترامبولين|قفز/, ziel: /ziel|flagge|fahne|goal|flag|finish|هدف|علم/ };
const WORT_FIG = [[/einhorn|unicorn|حصان وحيد|يونيكورن/, '🦄'], [/drache|dragon|تنين/, '🐲'], [/hund|dog|كلب/, '🐶'], [/katze|cat|قط/, '🐱'], [/hase|rabbit|bunny|أرنب/, '🐰'], [/pinguin|penguin|بطريق/, '🐧'], [/dino|dinosaur|ديناصور/, '🦕'],
  [/roboter|robot|روبوت/, '🤖'], [/ballon|balloon|بالون/, '🎈'], [/ball|fussball|fußball|football|soccer|كرة/, '⚽'], [/regenbogen|rainbow|قوس قزح/, '🌈'], [/rakete|rocket|صاروخ/, '🚀'], [/eis|ice cream|آيس|بوظة/, '🍦'], [/pizza|بيتزا/, '🍕'],
  [/blume|flower|زهر|وردة/, '🌸'], [/baum|tree|شجر/, '🌳'], [/auto|car|سيارة/, '🚗'], [/frosch|frog|ضفدع/, '🐸'], [/eule|owl|بومة/, '🦉'], [/fisch|fish|سمك/, '🐟'], [/affe|monkey|قرد/, '🐵'], [/kuchen|cake|كعك|كيك/, '🎂'], [/herz|heart|قلب/, '❤️'], [/sonne|sun|شمس/, '☀️'], [/krone|crown|تاج/, '👑'], [/pferd|horse|حصان/, '🐴'], [/panda|باندا/, '🐼'], [/löwe|loewe|lion|أسد/, '🦁']];
const WORT_WELT = [[/strand|meer|beach|sea|شاطئ|بحر/, 'strand'], [/weltall|all\b|space|planet|فضاء/, 'weltall'], [/schnee|winter|snow|ثلج/, 'schnee'], [/wald|forest|غابة/, 'wald'], [/wiese|gras|meadow|grass|مرج|عشب/, 'wiese']];
const ZAHLEN = { ein: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const MAX = 12;
const neuesSpiel = () => ({ id: 's' + Date.now().toString(36), name: '', welt: 'wiese', held: '🧒', teile: {}, figuren: [], regel: 'sterne', ziel: 10, musik: 'froehlich' });
const bruderVon = id => id === 'ryan' ? 'adam' : id === 'adam' ? 'ryan' : null;
// Gespeichertes Spiel aus fremder Quelle prüfen (nur bekannte Werte, Filter)
function saeubern(s) {
  if (!s || typeof s !== 'object') return null; const o = neuesSpiel(); o.id = String(s.id || o.id).slice(0, 20); o.name = String(s.name || '').slice(0, 30); if (verboten(o.name)) o.name = '';
  if (WELTEN[s.welt]) o.welt = s.welt; if (HELDEN.includes(s.held)) o.held = s.held; for (const k of Object.keys(BAU)) { const n = +s.teile?.[k] || 0; if (n > 0) o.teile[k] = Math.min(20, Math.round(n)); }
  const erlaubt = new Set([...WORT_FIG.map(x => x[1]), '✨']); o.figuren = (Array.isArray(s.figuren) ? s.figuren : []).filter(f => erlaubt.has(f)).slice(0, 8);
  if (REGELN.includes(s.regel)) o.regel = s.regel; o.ziel = Math.max(1, Math.min(20, +s.ziel || 10)); if (MUSIK.includes(s.musik)) o.musik = s.musik; return o;
}

export function spiele8Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const key = sp => 'iw-spiele-' + sp; P.meineSpiele = function () { try { return JSON.parse(localStorage.getItem(key(this.sp.id)) || '[]'); } catch { return []; } };
  P.spieleSpeichern = function (l) { try { localStorage.setItem(key(this.sp.id), JSON.stringify(l.slice(0, MAX + 6))); } catch {} };

  // Wort / Satz einbauen (Tippen oder Sprache)
  P.spielWort = function (s, text) {
    const l = ' ' + String(text || '').toLowerCase().normalize('NFC') + ' ';
    if (!text.trim()) return null;
    if (verboten(l)) { toast('🚫 ' + tx('nicht_erlaubt'), 3000); sprich(null, tx('nicht_erlaubt')); this.spielVerboten = (this.spielVerboten || 0) + 1; return 'verboten'; }
    const zahl = +(/(\d+)/.exec(l)?.[1] || 0) || (Object.entries(ZAHLEN).map(([w, n]) => [new RegExp(`(^|\\s)${w}(\\s|$)`).exec(l)?.index ?? 1e9, n]).sort((a, b) => a[0] - b[0]).find(x => x[0] < 1e9)?.[1] || 0);
    const neu = [];
    for (const [re, w] of WORT_WELT) if (re.test(l)) { s.welt = w; neu.push(tx('w_' + w)); break; }
    for (const [k, re] of Object.entries(WORT_BAU)) if (re.test(l)) { const n = k === 'ziel' ? 1 : Math.min(20, zahl || (k === 'hindernis' ? 4 : 5)); s.teile[k] = k === 'ziel' ? 1 : Math.min(20, (s.teile[k] || 0) + n); neu.push(BAU[k] + ' ' + tx('b_' + k));
      if (/sammle|collect|اجمع/.test(l) && (k === 'stern' || k === 'muenze')) { s.regel = k === 'stern' ? 'sterne' : 'muenzen'; s.ziel = Math.min(20, zahl || 10); s.teile[k] = Math.max(s.teile[k], s.ziel); } if (k === 'ziel' && /erreich|reach|اصل/.test(l)) s.regel = 'ziel'; }
    for (const [re, e] of WORT_FIG) if (re.test(l) && !(e === '🐱' && /katze/.test(l) && false)) { if (s.figuren.length < 8) s.figuren.push(e); neu.push(e); }
    if (/musik|lied|music|song|موسيقى|أغنية/.test(l)) { s.musik = /ruhig|calm|هادئ/.test(l) ? 'ruhig' : /schnell|fast|سريع/.test(l) ? 'schnell' : 'froehlich'; neu.push('🎵'); }
    if (!neu.length) { if (s.figuren.length < 8) s.figuren.push('✨'); toast(tx('unbekannt', { w: text.trim().slice(0, 30) }), 3000); return 'unbekannt'; }
    SFX.geld?.(); toast('✅ ' + tx('eingebaut', { x: neu.join(' ') }), 2200); return 'ok';
  };

  P.spieleMacher = function (start) {
    const s = this.spielEntwurf = start ? saeubern(start) : (this.spielEntwurf || neuesSpiel());
    const neuZeichnen = () => this.spieleMacher(s);
    const wahl = (liste, akt, label, set, idp) => el('div', { class: 'knopf-reihe atelier-wahl', id: idp }, ...liste.map(w => { const b = knopf(label(w), () => { set(w); neuZeichnen(); SFX.klick(); }, akt === w ? 'blau' : ''); b.id = idp + '-' + w; return b; }));
    const zeile = (t, x) => el('div', { class: 'atelier-zeile' }, el('div', { class: 'h2' }, t), x);
    const name = el('input', { id: 'spiel-name', class: 'spiel-eingabe', placeholder: tx('namePh'), maxlength: 30, value: s.name }); name.addEventListener('input', () => { s.name = verboten(name.value) ? '' : name.value; });
    const bauKn = el('div', { class: 'knopf-reihe atelier-wahl', id: 'spiel-bau' }, ...Object.keys(BAU).map(k => { const b = knopf(`${BAU[k]} ${tx('b_' + k)}${s.teile[k] ? ' ×' + s.teile[k] : ''}`, () => { s.teile[k] = k === 'ziel' ? 1 : Math.min(20, (s.teile[k] || 0) + (k === 'hindernis' ? 2 : 5)); neuZeichnen(); SFX.klick(); }, s.teile[k] ? 'gruen' : ''); b.id = 'bau-' + k; return b; }),
      knopf('↺', () => { s.teile = {}; s.figuren = []; neuZeichnen(); }, 'rot'));
    const figs = el('div', { class: 'spiel-figuren', id: 'spiel-figuren' }, ...(s.figuren.length ? s.figuren.map((f, i) => el('button', { class: 'spiel-fig', onclick: () => { s.figuren.splice(i, 1); neuZeichnen(); } }, f)) : [el('span', { class: 'info-zeile' }, '—')]));
    const eingabe = el('input', { id: 'spiel-wort', class: 'spiel-eingabe', placeholder: tx('sag') });
    const hinzu = knopf('➕ ' + tx('hinzu'), () => { if (this.spielWort(s, eingabe.value)) { eingabe.value = ''; neuZeichnen(); } }, 'gruen'); hinzu.id = 'spiel-hinzu';
    const mikro = knopf('🎤', async () => { mikro.classList.add('an'); const t = await hoere(z => { eingabe.value = z; }); mikro.classList.remove('an'); if (t) { eingabe.value = t; if (this.spielWort(s, t)) neuZeichnen(); } }, 'blau'); mikro.id = 'spiel-mikro';
    eingabe.addEventListener('keydown', e => { if (e.key === 'Enter') hinzu.click(); });
    const spielen = knopf('▶️ ' + tx('spielen'), () => this.spielStarten(s), 'gruen bank-gross'); spielen.id = 'spiel-spielen';
    const speichern = knopf('💾 ' + tx('speichern'), () => this.spielSichern(s), 'blau'); speichern.id = 'spiel-speichern';
    const neu = knopf('🆕 ' + tx('neu'), () => { this.spielEntwurf = neuesSpiel(); this.spieleMacher(); }, ''); neu.id = 'spiel-neu';
    const regelLabel = r => tx('r_' + r, { n: s.ziel });
    panel('🎮 ' + tx('titel'), el('div', { class: 'spiele-macher' },
      zeile('✏️ ' + tx('name'), name),
      zeile('🌍 ' + tx('welt'), wahl(Object.keys(WELTEN), s.welt, w => tx('w_' + w), w => { s.welt = w; }, 'spiel-welt')),
      zeile('🦸 ' + tx('held'), wahl(HELDEN, s.held, h => h, h => { s.held = h; }, 'spiel-held')),
      zeile('🧩 ' + tx('bau'), bauKn),
      zeile('🎉 ' + tx('figuren'), figs),
      zeile('💬 ' + tx('sag'), el('div', { class: 'spiel-sag' }, eingabe, mikro, hinzu)),
      zeile('📜 ' + tx('regel'), wahl(REGELN, s.regel, regelLabel, r => { s.regel = r; }, 'spiel-regel')),
      zeile('🎵 ' + tx('musik'), wahl(MUSIK, s.musik, m => tx('m_' + m), m => { s.musik = m; }, 'spiel-musik')),
      el('div', { class: 'knopf-reihe' }, spielen, speichern, neu),
      zeile('🗂️ ' + tx('meine'), this.spieleListe())));
  };
  P.spieleListe = function () {
    const l = this.meineSpiele(), bruder = bruderVon(this.sp.id), bName = bruder ? this.spielerName(CFG.spieler.spieler.find(x => x.id === bruder)) : '';
    if (!l.length) return el('div', { class: 'info-zeile', id: 'spiele-liste' }, tx('leer'));
    return el('div', { class: 'spiele-liste', id: 'spiele-liste' }, ...l.map((s, i) => el('div', { class: 'spiel-karte', id: 'spielkarte-' + i },
      el('span', { class: 'spiel-karte-bild', style: `background:${WELTEN[s.welt]?.[0]}` }, s.held), el('span', { class: 'spiel-karte-name' }, (s.name || tx('namePh')) + (s.von ? ' · ' + tx('vom', { n: s.vonName || s.von }) : '')),
      knopf('▶️', () => this.spielStarten(s), 'gruen spiel-play'), knopf('✏️', () => this.spieleMacher(s), 'spiel-edit'),
      ...(bruder && !s.von ? [Object.assign(knopf('📤 ' + tx('zeigen', { n: bName }), () => this.spielTeilen(s), 'blau spiel-teilen'), {})] : []),
      knopf('🗑️', () => { const x = this.meineSpiele(); x.splice(i, 1); this.spieleSpeichern(x); this.spieleMacher(this.spielEntwurf); }, 'rot'))));
  };
  P.spielSichern = function (s) {
    if (!Object.keys(s.teile).length) { toast('🧩 ' + tx('wenig'), 2500); return false; }
    const l = this.meineSpiele(), i = l.findIndex(x => x.id === s.id && !x.von); if (i < 0 && l.filter(x => !x.von).length >= MAX) { toast(tx('voll'), 2500); return false; }
    const kopie = JSON.parse(JSON.stringify(s)); if (!kopie.name) kopie.name = tx('namePh') + ' ' + (l.length + 1); s.name = kopie.name;
    if (i >= 0) l[i] = kopie; else l.unshift(kopie); this.spieleSpeichern(l); SFX.geld?.(); toast('💾 ' + tx('gespeichert'), 2000); this.spieleMacher(s); return true;
  };

  // ---------- Spielen: kleines 2D-Spiel ----------
  P.spielStarten = function (s0) {
    const s = saeubern(s0); if (!Object.keys(s.teile).length) { toast('🧩 ' + tx('wenig'), 2500); return; }
    schliessePanel(); this.spielLaeuft?.ende?.(true);
    const B = 960, H = 600, cv = el('canvas', { id: 'spiel-feld', width: B, height: H });
    const info = el('div', { class: 'spiel-info', id: 'spiel-info' }), schirm = el('div', { class: 'spiel-ansicht', id: 'spiel-ansicht' }, el('div', { class: 'spiel-kopf' }, el('b', {}, '🎮 ' + (s.name || tx('namePh'))), info, knopf('✖', () => G.ende(true), 'rot spiel-zu')), cv,
      el('div', { class: 'spiel-pfeile' }, ...[['⬆️', 0, -1], ['⬅️', -1, 0], ['➡️', 1, 0], ['⬇️', 0, 1]].map(([t, dx, dy]) => { const b = el('button', { class: 'spiel-pfeil' }, t); const an = e => { e.preventDefault(); G.pfeil = [dx, dy]; }, aus = () => { G.pfeil = null; }; b.addEventListener('pointerdown', an); b.addEventListener('pointerup', aus); b.addEventListener('pointerleave', aus); return b; })));
    document.body.append(schirm); document.body.classList.add('ba8-vollbild');
    // Zufall mit festem Startwert → gleiches Spiel sieht immer gleich aus
    let seed = [...s.id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const dinge = [], frei = (r) => { for (let i = 0; i < 60; i++) { const x = 60 + rnd() * (B - 120), y = 60 + rnd() * (H - 120); if (Math.hypot(x - 80, y - H / 2) > 110 && dinge.every(d => Math.hypot(d.x - x, d.y - y) > r + d.r)) return [x, y]; } return [60 + rnd() * (B - 120), 60 + rnd() * (H - 120)]; };
    for (const [k, n] of Object.entries(s.teile)) for (let i = 0; i < n; i++) { const r = k === 'hindernis' ? 34 : 20; const [x, y] = k === 'ziel' ? [B - 70, H / 2] : frei(r); dinge.push({ k, x, y, r, weg: false }); }
    for (const f of s.figuren) { const [x, y] = frei(22); dinge.push({ k: 'fig', e: f, x, y, r: 22, vx: (rnd() - 0.5) * 60, vy: (rnd() - 0.5) * 60, hallo: 0 }); }
    const G = this.spielLaeuft = { s, cv, dinge, x: 80, y: H / 2, r: 22, pfeil: null, ziel: null, sterne: 0, muenzen: 0, punkte: 0, zeit: s.regel === 'alles' ? 60 : 0, start: performance.now(), letzt: performance.now(), boost: 0, vorbei: false, tasten: new Set() };
    const welt = WELTEN[s.welt], ctx = cv.getContext('2d');
    const zuPunkt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * B, (e.clientY - r.top) / r.height * H]; };
    cv.addEventListener('pointerdown', e => { G.ziel = zuPunkt(e); cv.setPointerCapture?.(e.pointerId); }); cv.addEventListener('pointermove', e => { if (e.buttons) G.ziel = zuPunkt(e); });
    const kd = e => { if (/^Arrow/.test(e.key)) { G.tasten.add(e.key); e.preventDefault(); } }, ku = e => G.tasten.delete(e.key); addEventListener('keydown', kd); addEventListener('keyup', ku);
    // Musik: einfache Melodie mit WebAudio
    let ac = null, musikT = null; if (s.musik !== 'aus') { try { ac = new (window.AudioContext || window.webkitAudioContext)(); const tonleiter = s.musik === 'ruhig' ? [262, 330, 392, 330] : s.musik === 'schnell' ? [523, 659, 784, 659, 880, 784] : [392, 440, 523, 440, 587, 523]; let i = 0;
      musikT = setInterval(() => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = tonleiter[i++ % tonleiter.length]; g.gain.setValueAtTime(0.05, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.32); }, s.musik === 'schnell' ? 220 : s.musik === 'ruhig' ? 520 : 340); } catch {} }
    const zielText = () => s.regel === 'sterne' ? `⭐ ${G.sterne}/${G.zielN}` : s.regel === 'muenzen' ? `🪙 ${G.muenzen}/${G.zielN}` : s.regel === 'ziel' ? `🏁 ${tx('r_ziel')}` : `✨ ${G.dinge.filter(d => (d.k === 'stern' || d.k === 'muenze') && !d.weg).length} · ⏰ ${Math.ceil(G.zeit)}`;
    G.zielN = s.regel === 'sterne' ? Math.min(s.ziel, s.teile.stern || 0) || (s.teile.stern || 0) : s.regel === 'muenzen' ? Math.min(s.ziel, s.teile.muenze || 0) : 0;
    if ((s.regel === 'sterne' && !s.teile.stern) || (s.regel === 'muenzen' && !s.teile.muenze) || (s.regel === 'ziel' && !s.teile.ziel)) s.regel = s.teile.ziel ? 'ziel' : s.teile.stern ? 'sterne' : s.teile.muenze ? 'muenzen' : 'alles', G.zielN = s.regel === 'sterne' ? Math.min(s.ziel, s.teile.stern) : s.regel === 'muenzen' ? Math.min(s.ziel, s.teile.muenze) : 0;
    G.ende = (abbruch, gewonnen) => { if (G.weg) return; G.weg = true; cancelAnimationFrame(G.raf); clearInterval(musikT); try { ac?.close(); } catch {} removeEventListener('keydown', kd); removeEventListener('keyup', ku);
      if (abbruch) { schirm.remove(); document.body.classList.remove('ba8-vollbild'); this.spielLaeuft = null; return; }
      G.vorbei = true; G.gewonnen = gewonnen; if (gewonnen) { this.spielGewonnen = (this.spielGewonnen || 0) + 1; SFX.geld?.(); }
      const box = el('div', { class: 'spiel-ende', id: 'spiel-ende' }, el('div', { class: 'h2' }, gewonnen ? tx('gewonnen') : tx('zeit_um')), el('div', { class: 'knopf-reihe' }, knopf('🔁 ' + tx('nochmal'), () => { G.ende(true); this.spielStarten(s0); }, 'blau'), Object.assign(knopf('✅ ' + tx('fertig'), () => { schirm.remove(); document.body.classList.remove('ba8-vollbild'); this.spielLaeuft = null; this.spieleMacher(this.spielEntwurf); }, 'gruen'), { id: 'spiel-fertig' })));
      schirm.append(box); sprich(null, gewonnen ? tx('gewonnen').replace('🏆 ', '') : tx('zeit_um').replace('⏰ ', '')); };
    const schritt = () => {
      const jetzt = performance.now(), dt = Math.min(0.05, (jetzt - G.letzt) / 1000); G.letzt = jetzt; if (G.vorbei) return;
      let dx = 0, dy = 0; if (G.tasten.has('ArrowLeft')) dx--; if (G.tasten.has('ArrowRight')) dx++; if (G.tasten.has('ArrowUp')) dy--; if (G.tasten.has('ArrowDown')) dy++;
      if (G.pfeil) [dx, dy] = G.pfeil; if (!dx && !dy && G.ziel) { const ax = G.ziel[0] - G.x, ay = G.ziel[1] - G.y, d = Math.hypot(ax, ay); if (d > 6) { dx = ax / d; dy = ay / d; } else G.ziel = null; }
      const n = Math.hypot(dx, dy) || 1, v = (G.boost > 0 ? 420 : 240) * dt; let nx = G.x + dx / n * v, ny = G.y + dy / n * v; G.boost -= dt;
      nx = Math.max(G.r, Math.min(B - G.r, nx)); ny = Math.max(G.r, Math.min(H - G.r, ny));
      for (const d of G.dinge) if (d.k === 'hindernis' && Math.abs(nx - d.x) < d.r + G.r * 0.7 && Math.abs(ny - d.y) < d.r + G.r * 0.7) { if (Math.abs(G.x - d.x) >= d.r + G.r * 0.7) nx = G.x; else ny = G.y; if (Math.abs(nx - d.x) < d.r + G.r * 0.7 && Math.abs(ny - d.y) < d.r + G.r * 0.7) { nx = G.x; ny = G.y; } }
      G.x = nx; G.y = ny;
      for (const d of G.dinge) { if (d.weg) continue; const nah = Math.hypot(d.x - G.x, d.y - G.y) < d.r + G.r - 4;
        if (d.k === 'fig') { d.x += d.vx * dt; d.y += d.vy * dt; if (d.x < 30 || d.x > B - 30) d.vx *= -1; if (d.y < 30 || d.y > H - 30) d.vy *= -1; if (nah && d.hallo <= 0) { d.hallo = 1.5; G.punkte++; SFX.klick?.(); } d.hallo -= dt; continue; }
        if (!nah) continue;
        if (d.k === 'stern') { d.weg = true; G.sterne++; G.punkte += 10; SFX.klick?.(); } else if (d.k === 'muenze') { d.weg = true; G.muenzen++; G.punkte += 5; SFX.klick?.(); } else if (d.k === 'trampolin') { G.boost = 1.5; } else if (d.k === 'ziel' && s.regel === 'ziel') return G.ende(false, true); }
      if (s.regel === 'alles') { G.zeit -= dt; if (!G.dinge.some(d => (d.k === 'stern' || d.k === 'muenze') && !d.weg)) return G.ende(false, true); if (G.zeit <= 0) return G.ende(false, false); }
      if (s.regel === 'sterne' && G.sterne >= G.zielN) return G.ende(false, true); if (s.regel === 'muenzen' && G.muenzen >= G.zielN) return G.ende(false, true);
      // Zeichnen
      ctx.fillStyle = welt[0]; ctx.fillRect(0, 0, B, H); ctx.fillStyle = welt[1]; for (let i = 0; i < 40; i++) { const x = (i * 97) % B, y = (i * 53) % H; if (s.welt === 'weltall') { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2, 2); } else ctx.fillRect(x, y, 26, 10); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const d of G.dinge) { if (d.weg) continue; if (d.k === 'hindernis') { ctx.fillStyle = '#b5651d'; ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); ctx.strokeStyle = '#7a4010'; ctx.lineWidth = 3; ctx.strokeRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); ctx.beginPath(); ctx.moveTo(d.x - d.r, d.y); ctx.lineTo(d.x + d.r, d.y); ctx.moveTo(d.x, d.y - d.r); ctx.lineTo(d.x, d.y); ctx.stroke(); continue; }
        if (d.k === 'trampolin') { ctx.fillStyle = '#9b59b6'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r + 6, d.r * 0.7, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'; ctx.fillText('⤴', d.x, d.y); continue; }
        ctx.font = (d.k === 'fig' ? 38 : 34) + 'px sans-serif'; ctx.fillText(d.k === 'fig' ? d.e : BAU[d.k], d.x, d.y + Math.sin(jetzt / 300 + d.x) * 3); if (d.k === 'fig' && d.hallo > 0) { ctx.font = '20px sans-serif'; ctx.fillText('😄', d.x + 18, d.y - 24); } }
      ctx.font = '44px sans-serif'; ctx.fillText(s.held, G.x, G.y); if (G.boost > 0) { ctx.font = '18px sans-serif'; ctx.fillText('💨', G.x - 26, G.y + 10); }
      info.textContent = `${zielText()} · ${tx('punkte')}: ${G.punkte}`;
      G.raf = requestAnimationFrame(schritt);
    };
    G.raf = requestAnimationFrame(schritt); this.spielGestartet = (this.spielGestartet || 0) + 1;
  };

  // ---------- Dem Bruder schicken (nur Ryan ↔ Adam) ----------
  P.spielTeilen = function (s) {
    const bruder = bruderVon(this.sp.id); if (!bruder) return; const bName = this.spielerName(CFG.spieler.spieler.find(x => x.id === bruder));
    this.telStart?.(); const t0 = Date.now(); let fertig = false;
    const nicht = () => { if (!fertig) { fertig = true; toast('📵 ' + tx('offline', { n: bName }), 3000); } };
    const los = () => {
      if (fertig) return; if (!this.telPeer || !this.telBereit) { if (Date.now() - t0 > 8000) return nicht(); return setTimeout(los, 400); }
      let c; try { c = this.telPeer.connect(this.telRaum() + '-' + bruder, { reliable: true, metadata: { von: this.sp.id } }); } catch { return nicht(); }
      c.on('open', () => { try { c.send({ typ: 'spiel', von: this.sp.id, spiel: saeubern(s) }); } catch { return nicht(); } fertig = true; this.spielGeteilt = (this.spielGeteilt || 0) + 1; toast('📤 ' + tx('geschickt', { n: bName }), 2500); SFX.geld?.(); setTimeout(() => { try { c.close(); } catch {} }, 1500); });
      c.on('error', nicht); setTimeout(nicht, 10000);
    };
    los();
  };
  P.spielEmpfangen = function (d) {
    if (!d || d.typ !== 'spiel' || !['ryan', 'adam'].includes(d.von) || d.von === this.sp.id || !this.istRA?.()) return false;
    const s = saeubern(d.spiel); if (!s) return false; const von = CFG.spieler.spieler.find(x => x.id === d.von); s.von = d.von; s.vonName = this.spielerName(von);
    const l = this.meineSpiele().filter(x => !(x.von === d.von && x.id === s.id)); l.unshift(s); this.spieleSpeichern(l); this.spielBekommen = (this.spielBekommen || 0) + 1;
    toast(tx('bekommen', { n: s.vonName, s: s.name || tx('namePh') }), 4000); SFX.geld?.(); return true;
  };
  const altDaten = P.telDatenVerbindung;
  P.telDatenVerbindung = function (c) { altDaten.call(this, c); c.on('data', d => { if (d?.typ === 'spiel') this.spielEmpfangen(d); }); };

  // ---------- Zweiter Computer im Haus ----------
  const altBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    altBau.call(this, innen, o);
    if (!o?.eigen || !innen.moebel8 || !this.istRA?.()) return;
    const sc = innen.scene, D = innen.D, x0 = 0.4, z0 = -D / 2 + 0.5;
    const g = new THREE.Group(); g.position.set(x0, 0, z0); sc.add(g);
    const holz = mat('#f2f2f2', { r: 0.4 }), bein = mat('#555', { m: 0.7, r: 0.3 });
    const platte = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.75), holz); platte.position.y = 0.75; g.add(platte);
    for (const [x, z] of [[-0.85, -0.32], [0.85, -0.32], [-0.85, 0.32], [0.85, 0.32]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), bein); b.position.set(x, 0.375, z); g.add(b); }
    // Bildschirm mit buntem Spiel-Bild
    const c = document.createElement('canvas'); c.width = 256; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#8fd16a'; x.fillRect(0, 0, 256, 150); x.font = '30px sans-serif'; x.fillText('🧒', 20, 90); x.fillText('⭐', 90, 50); x.fillText('🪙', 140, 110); x.fillText('🧱', 120, 70); x.fillText('🏁', 210, 80); x.fillStyle = '#fff'; x.font = 'bold 18px sans-serif'; x.fillText('GAME MAKER', 70, 22);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const rahmen = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.05), mat('#1d1d1d')); rahmen.position.set(0, 1.25, -0.2); g.add(rahmen);
    const bild = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.6), new THREE.MeshBasicMaterial({ map: tex })); bild.position.set(0, 1.25, -0.172); g.add(bild);
    const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), bein); fuss.position.set(0, 0.92, -0.22); g.add(fuss);
    const tast = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.2), mat('#333')); tast.position.set(0, 0.785, 0.1); g.add(tast);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), mat('#7d3cff')); pad.position.set(0.55, 0.795, 0.08); g.add(pad);
    const st = gamingStuhl('#7d3cff'); st.position.set(x0, 0, z0 + 0.95); st.rotation.y = Math.PI; sc.add(st);
    innen.block(x0, z0, 1.9, 0.85); innen.block(x0, z0 + 0.95, 0.6, 0.6);
    const sch = innen.schild?.('🎮 ' + tx('pc'), '', '#7d3cff', 2.4, 0.55); if (sch) { sch.position.set(x0, 2.3, -D / 2 + 0.08); sc.add(sch); }
    innen.punkte.push({ x: x0 + 0.95, z: z0 + 1.5, r: 1.0, w7: 'spiele8' }); this.spielePC = g;
  };
  const altAkt = P.w7InnenAktion;
  P.w7InnenAktion = function (pkt) { if (pkt.w7 === 'spiele8') return { text: '🎮 ' + tx('pc'), f: () => this.spieleMacher() }; return altAkt.call(this, pkt); };
}

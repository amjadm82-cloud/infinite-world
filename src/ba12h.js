// Version 12.4 – Fehler-Meldung Ryan/Adam vom 29.12.:
// (1) festsitzen (Sitz-Zustand blieb beim Raumwechsel hängen) + automatisches Befreien, (2)+(14) Kräfte-Rahmen am Bildschirmrand
// (1. Tipp = Ansage, 2. Tipp = aktiv), (3) Glück passend zur Lage, (4) Zerbröseln auf Angetipptes/Vorne, (5)+(16) Doppel-Ich wird kleiner,
// (6) Mikrofon-Anzeige, (7) Wunsch-Filter nur für Verletzendes + harmloser Vorschlag, (8) Physik für gemalte Dinge, (9) Einfrieren,
// (10) Helfer-Wesen per Mikrofon, (11) Was-ich-will per Mikrofon, (12) Sprung-Stab und Schwing-Seil (eigenes Design), (15) Höhle.
// Keine Waffen, niemand wird verletzt, nie echte Mitspieler verwandeln oder festhalten.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, toast, sprechblase } from './ui.js';
import { SFX, sprich } from './sound.js';
import { hoere, HOER } from './ki.js';
import { mat } from './models.js';
import { verboten, faehigkeit } from './ba8b.js';
import { VERBOTEN8 } from './texte8b.js';
import { staerkeFaktor } from './ba12.js';

const T = {
  de: { raus: 'Ich helfe dir raus!', aufgestanden: 'Du bist aufgestanden.', hoere: 'Ich höre zu …', gehoert: 'Verstanden: «{x}»', nichts: 'Ich habe nichts gehört. Sprich ein bisschen lauter!',
    leiter: 'Eine Leiter! Lauf hin – du kletterst drüber.', bruecke: 'Eine Brücke über das Wasser!', schluessel: 'Ein Schlüssel – die Tür geht auf!', trampolin: 'Ein Trampolin – spring drauf!', ball: 'Ein Ball zum Kicken!',
    zerbr_tipp: 'Tippe auf das, was zerbröseln soll!', zerbr_ok: '{x} zerbröselt!', loch: 'Ein kleines Loch – es wächst gleich wieder zu.', ding: 'Das Ding',
    doppel: '{n} Kopien – alle werden kleiner!', doppel_zurueck: 'Wieder nur einer – normal gross.', eins: 'Zurück zu einem',
    frieren: '{n} Sachen eingefroren!', frieren_nix: 'Hier ist nichts zum Einfrieren – nur Sachen, Tiere und Fahrzeuge.',
    wesen_frage: 'Welches Wesen soll erscheinen? Zum Beispiel: roter Drache!', wunsch_frage: 'Was wünschst du dir?', wort_frage: 'Sag ein Wunsch-Wort!',
    ersatz: 'Das würde jemandem wehtun. Ich mache dir stattdessen {x}!', stab: 'Sprung-Stab – hoch und weit!', seil: 'Schwing-Seil – wuuusch!', seil_nix: 'Hier ist nichts zum Festhalten. Geh näher an ein Haus!',
    gold: 'Gold eingesammelt!', zu: 'Diese Kraft ist noch geschlossen.', kraefte: 'Kräfte' },
  en: { raus: 'I will help you out!', aufgestanden: 'You stood up.', hoere: 'I am listening …', gehoert: 'Got it: «{x}»', nichts: 'I heard nothing. Speak a bit louder!',
    leiter: 'A ladder! Walk to it – you climb over.', bruecke: 'A bridge over the water!', schluessel: 'A key – the door opens!', trampolin: 'A trampoline – jump on it!', ball: 'A ball to kick!',
    zerbr_tipp: 'Tap what should crumble!', zerbr_ok: '{x} crumbled!', loch: 'A small hole – it grows back soon.', ding: 'The thing',
    doppel: '{n} copies – everyone gets smaller!', doppel_zurueck: 'Just one again – normal size.', eins: 'Back to one',
    frieren: '{n} things frozen!', frieren_nix: 'Nothing to freeze here – only things, animals and vehicles.',
    wesen_frage: 'Which creature should appear? For example: red dragon!', wunsch_frage: 'What do you wish for?', wort_frage: 'Say a wish word!',
    ersatz: 'That would hurt someone. Instead I make you {x}!', stab: 'Jump pole – high and far!', seil: 'Swing rope – whoosh!', seil_nix: 'Nothing to hold on to. Go closer to a house!',
    gold: 'Gold collected!', zu: 'This power is still locked.', kraefte: 'Powers' },
  ar: { raus: 'سأساعدك على الخروج!', aufgestanden: 'لقد وقفت.', hoere: 'أنا أستمع …', gehoert: 'فهمت: «{x}»', nichts: 'لم أسمع شيئاً. تكلم بصوت أعلى قليلاً!',
    leiter: 'سلّم! امشِ إليه وستتسلق فوقه.', bruecke: 'جسر فوق الماء!', schluessel: 'مفتاح – الباب ينفتح!', trampolin: 'ترامبولين – اقفز عليه!', ball: 'كرة للركل!',
    zerbr_tipp: 'اضغط على ما تريد تفتيته!', zerbr_ok: 'تفتت {x}!', loch: 'حفرة صغيرة – ستُغلق قريباً.', ding: 'الشيء',
    doppel: '{n} نسخ – الجميع يصغر!', doppel_zurueck: 'واحد فقط مرة أخرى – بالحجم العادي.', eins: 'العودة إلى واحد',
    frieren: 'تم تجميد {n} أشياء!', frieren_nix: 'لا شيء هنا للتجميد – فقط أشياء وحيوانات ومركبات.',
    wesen_frage: 'أي مخلوق يظهر؟ مثلاً: تنين أحمر!', wunsch_frage: 'ماذا تتمنى؟', wort_frage: 'قل كلمة أمنية!',
    ersatz: 'هذا قد يؤذي أحداً. بدلاً من ذلك سأصنع لك {x}!', stab: 'عصا القفز – عالياً وبعيداً!', seil: 'حبل التأرجح – ووووش!', seil_nix: 'لا شيء هنا للإمساك به. اقترب من بيت!',
    gold: 'جمعت الذهب!', zu: 'هذه القوة ما زالت مغلقة.', kraefte: 'القوى' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const sag = (m, icon = '🌟', ms = 4000) => { sprechblase(icon + ' ' + m, ms); sprich(null, m); };
const warte = ms => new Promise(r => setTimeout(r, ms));

// Kräfte im Rahmen: [id, Tier-Bild, Tiername DE/EN/AR, Kraftname DE/EN/AR] – nur eigene Namen
export const RAHMEN = [
  ['glueck', '🐞', ['Marienkäfer', 'Ladybird', 'الدعسوقة'], ['Glücks-Klee', 'Lucky clover', 'نفل الحظ']],
  ['zerbroeseln', '🐱', ['Katzen', 'Cat', 'القطة'], ['Zerbröseln', 'Crumble', 'التفتيت']],
  ['illusion', '🦊', ['Fuchs', 'Fox', 'الثعلب'], ['Trugbild', 'Mirage', 'الوهم']],
  ['pause', '🐝', ['Bienen', 'Bee', 'النحلة'], ['Kräfte-Pause', 'Power pause', 'استراحة القوى']],
  ['schild', '🐢', ['Schildkröten', 'Turtle', 'السلحفاة'], ['Schutz-Blase', 'Shield bubble', 'فقاعة الحماية']],
  ['drache', '🦚', ['Pfauen', 'Peacock', 'الطاووس'], ['Helfer-Wesen', 'Helper creature', 'مخلوق مساعد']],
  ['geschenk', '🦋', ['Schmetterlings', 'Butterfly', 'الفراشة'], ['Kraft-Geschenk', 'Power gift', 'هدية القوة']],
  ['doppel', '🐭', ['Mäuse', 'Mouse', 'الفأر'], ['Doppel-Ich', 'Double me', 'نسخ مني']],
  ['zeit', '🐰', ['Hasen', 'Rabbit', 'الأرنب'], ['Zeit-Sprung', 'Time jump', 'قفزة الزمن']],
  ['teleport', '🐴', ['Pferde', 'Horse', 'الحصان'], ['Tor-Sprung', 'Gate jump', 'قفزة البوابة']],
  ['elemente', '🐉', ['Drachen', 'Dragon', 'التنين'], ['Natur-Zauber', 'Nature magic', 'سحر الطبيعة']],
  ['zurueck', '🐍', ['Schlangen', 'Snake', 'الأفعى'], ['Zweite Chance', 'Second chance', 'فرصة ثانية']],
  ['herz', '🐷', ['Schweine', 'Pig', 'الخنزير'], ['Was-ich-will', 'What I want', 'ما أريده']],
  ['jede', '🐓', ['Hahnen', 'Rooster', 'الديك'], ['Jede Kraft wählen', 'Pick any power', 'اختر أي قوة']],
  ['mut', '🐂', ['Ochsen', 'Ox', 'الثور'], ['Gold-Mut', 'Golden courage', 'الشجاعة الذهبية']],
  ['riese', '🐯', ['Tiger', 'Tiger', 'النمر'], ['Riesen-Kraft', 'Giant strength', 'قوة العملاق']],
  ['erfinder', '🐐', ['Ziegen', 'Goat', 'الماعز'], ['Erfinder-Werkstatt', 'Inventor workshop', 'ورشة المخترع']],
  ['wort', '🐒', ['Affen', 'Monkey', 'القرد'], ['Wunsch-Wort', 'Wish word', 'كلمة الأمنية']],
  ['holen', '🐶', ['Hunde', 'Dog', 'الكلب'], ['Hol-Ball', 'Fetch ball', 'كرة الإحضار']],
  ['einfrieren', '🐧', ['Pinguin', 'Penguin', 'البطريق'], ['Einfrieren', 'Freeze', 'التجميد']],
  ['stab', '🦘', ['Känguru', 'Kangaroo', 'الكنغر'], ['Sprung-Stab', 'Jump pole', 'عصا القفز']],
  ['seil', '🐿️', ['Eichhörnchen', 'Squirrel', 'السنجاب'], ['Schwing-Seil', 'Swing rope', 'حبل التأرجح']],
  ['stift', '✏️', ['Mal', 'Drawing', 'الرسم'], ['Mal-Stift', 'Magic pen', 'القلم السحري']]
];
const LI = () => ({ de: 0, en: 1, ar: 2 }[getLang()] ?? 0);
export const kraftTitel12 = (id) => { const r = RAHMEN.find(x => x[0] === id); if (!r) return id; const i = LI(), tier = r[2][i], k = r[3][i];
  return i === 0 ? `${tier}-Kraft: ${k}` : i === 1 ? `${tier} power: ${k}` : `قوة ${tier}: ${k}`; };

// (7) Nur wirklich Verletzendes sperren. Harmloses (Pfeil, Gespenst, freundliches Monster, Explosion von Feuerwerk) bleibt erlaubt.
const HARMLOS = ['monster', 'gespenst', 'ghost', 'explosion', 'explodier', 'explode', 'sprengen', 'pfeil', 'pfeile', 'arrow', 'وحش', 'شبح', 'انفجار', 'سهم'];
for (const w of HARMLOS) { const i = VERBOTEN8.indexOf(w); if (i >= 0) VERBOTEN8.splice(i, 1); }
// Ähnlicher, harmloser Vorschlag statt eines Neins
const ERSATZ = [
  [/schwert|sword|سيف|messer|knife|سكين|axt|axe/, ['einen Zauberstab', 'a magic wand', 'عصا سحرية']],
  [/pistol|gewehr|gun|rifle|kanone|cannon|munition|مسدس|بندقية|سلاح|waffe|weapon/, ['eine Seifenblasen-Maschine', 'a bubble machine', 'آلة فقاعات']],
  [/bomb|granate|grenade|sprengstoff|explosive|قنبلة/, ['ein Feuerwerk', 'fireworks', 'ألعاب نارية']],
  [/panzer|tank|دبابة/, ['ein Feuerwehrauto', 'a fire truck', 'سيارة إطفاء']],
  [/zombie|horror|scary|رعب|مخيف/, ['ein lustiges Monster', 'a funny monster', 'وحشاً مضحكاً']],
  [/fessel|handschell|handcuff|tie up|قيد/, ['einen Luftballon', 'a balloon', 'بالوناً']]
];
export function harmloserVorschlag(text) { const n = String(text || '').toLowerCase(); const i = LI(); for (const [re, v] of ERSATZ) if (re.test(n)) return v[i]; return [ 'ein Feuerwerk', 'fireworks', 'ألعاب نارية'][i]; }

export function ba12hEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const sc = g => g.wo === 'welt' ? g.welt : g.innen?.scene;
  const fx = (g, e) => (g.ba9Effekte ||= []).push({ t: 0, ...e });
  const vor = (g, d, w = 0) => ({ x: g.p.x + Math.sin((g.p.rot || 0) + w) * d, z: g.p.z + Math.cos((g.p.rot || 0) + w) * d });
  const frei = (g, x, z) => g.wo === 'welt' ? g.stadt.frei(x, z) : !!g.innen?.frei(x, z);
  const platz = (g, x, z, R = 0.35) => frei(g, x, z) && frei(g, x + R, z) && frei(g, x - R, z) && frei(g, x, z + R) && frei(g, x, z - R);
  const naechsterPlatz = (g, x0, z0, rMax) => { if (platz(g, x0, z0)) return { x: x0, z: z0 };
    for (let r = 0.5; r <= rMax; r += 0.5) for (let k = 0; k < 16; k++) { const w = k / 16 * Math.PI * 2, x = x0 + Math.sin(w) * r, z = z0 + Math.cos(w) * r; if (platz(g, x, z)) return { x, z }; } return null; };
  const dauer = (g, s) => s * staerkeFaktor(g.stand.ba12?.diamanten);
  const merkUndo = (g, f) => { (g.ba12Undo ||= []).push({ t: Date.now(), f }); if (g.ba12Undo.length > 10) g.ba12Undo.shift(); };

  // ================= (1) Festsitzen =================
  // Ursache: Wer sitzt (Stuhl/Bank) und dann in einen anderen Raum kommt (z. B. von der Polizei ins Gefängnis), behielt den Sitz-Zustand –
  // jedes Bild wurde die Figur an den alten Sitzplatz zurückgesetzt. Jetzt: bei jedem Raumwechsel aufstehen, Stick drücken = aufstehen,
  // und wer sich trotz Drücken 1,5 s nicht bewegen kann, wird automatisch an den nächsten freien Platz gesetzt.
  const altBet = P.betreten; P.betreten = function (...a) { if (this.sitz) this.aufstehen?.(); return altBet.apply(this, a); };
  const altGef = P.insGefaengnis; if (altGef) P.insGefaengnis = function (...a) { if (this.sitz) this.aufstehen?.(); return altGef.apply(this, a); };
  const altFuss = P.zuFuss;
  P.zuFuss = function (dt) {
    const p = this.p, e = this.eingabe, k = e?.tasten || new Set();
    const kx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), ky = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const l = Math.max(Math.hypot(e?.x || 0, e?.y || 0), Math.hypot(e?.jx || 0, e?.jy || 0), Math.hypot(kx, ky));   // roh (der Sitz-Code setzt x/y auf 0)
    if (!isFinite(p.x) || !isFinite(p.z)) { const s = this.wo === 'innen' && this.innen?.start; p.x = s ? s.x : 0; p.z = s ? s.z : 0; p.y = 0; p.vy = 0; }
    if (!isFinite(this.kam?.yaw)) this.kam.yaw = 0;
    if (!(CFG.bewegung.laufenInnen > 0)) CFG.bewegung.laufenInnen = 5; if (!(CFG.bewegung.laufen > 0)) CFG.bewegung.laufen = 10;
    if (this.ba12Flug) return this.ba12FlugSchritt(dt);
    if (this.sitz) { this.sitzDrueck = l > 0.5 ? (this.sitzDrueck || 0) + dt : 0; if (this.sitzDrueck > 0.35) { this.sitzDrueck = 0; this.aufstehen?.(); this.ba12Aufgestanden = (this.ba12Aufgestanden || 0) + 1; toast('🧍 ' + tx('aufgestanden'), 1500); } }
    const vx = p.x, vz = p.z; const r = altFuss.call(this, dt);
    if (!this.sitz && !this.imAuto && l > 0.5 && !this.ba10LavaWarte && Math.hypot(p.x - vx, p.z - vz) < 0.002) {
      this.ba12Steck = (this.ba12Steck || 0) + dt;
      if (this.ba12Steck > 1.5) { this.ba12Steck = 0; this.ba12Befreien(); }
    } else this.ba12Steck = 0;
    return r;
  };
  P.ba12Befreien = function () {
    const p = this.p; const gef = !!this.stand.gefaengnis && this.wo === 'innen';
    // in jede Richtung 0,5 m frei? Dann ist es nur eine Wand vor der Nase – nichts tun
    let offen = 0; for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4; if (platz(this, p.x + Math.sin(w) * 0.5, p.z + Math.cos(w) * 0.5)) offen++; }
    if (offen >= 2 && platz(this, p.x, p.z)) return false;
    const z = naechsterPlatz(this, p.x, p.z, gef ? 1.6 : 14);
    if (z) { p.x = z.x; p.z = z.z; }
    else if (this.wo === 'innen' && this.innen?.start) { p.x = this.innen.start.x; p.z = this.innen.start.z; }
    else this.befreien?.(true);
    p.y = 0; p.vy = 0; this.fig?.group.position.set(p.x, 0, p.z); this.ba12Befreit = (this.ba12Befreit || 0) + 1; sag(tx('raus'), '🙌', 2500); return true;
  };

  // ================= (13) Springen ≠ Fliegen =================
  // Sprung-Knopf = normaler Sprung. Fliegen nur mit der Flug-Kraft (⬆️/⬇️-Leiste).
  const altSpr = P.springen; P.springen = function () { const h = this.flugH || 0; const r = altSpr.apply(this, arguments); if (!this.flugRichtung) this.flugH = h; return r; };

  // ================= (6) Mikrofon-Anzeige =================
  P.ba12HoerAnzeige = function () {
    let a = $('hoer-anzeige'); if (!a) { a = el('div', { class: 'hoer-anzeige', id: 'hoer-anzeige', hidden: true }); document.body.append(a); }
    const jetzt = Date.now();
    if (HOER.zuhoeren) { const t = '🎤 ' + tx('hoere') + (HOER.zwischen ? ' «' + HOER.zwischen + '»' : ''); if (a.textContent !== t) a.textContent = t; a.classList.add('an'); a.hidden = false; this.ba12HoerGezeigt = true; return; }
    a.classList.remove('an');
    if (HOER.zuletztZeit && jetzt - HOER.zuletztZeit < 2600) { const t = HOER.zuletzt ? '🗣️ ' + tx('gehoert', { x: HOER.zuletzt }) : '🤔 ' + tx('nichts'); if (a.textContent !== t) a.textContent = t; a.hidden = false; }
    else a.hidden = true;
  };

  // ================= (2)+(14) Kräfte-Rahmen am Rand =================
  const darf = g => !!g.istRA?.();
  const offen = (g, id) => darf(g) || (g.stand.ba12?.geschenkt?.[id] || 0) > Date.now();
  P.ba12KraftPanel = function () { this.ba12Rahmen(true); return true; };   // alter «Kräfte»-Knopf öffnet jetzt die Randleiste
  P.ba12Rahmen = function (aufklappen) {
    const zeigen = RAHMEN.some(([id]) => offen(this, id)) && this.ba12RahmenAn !== false;
    let box = $('ba12-rahmen');
    if (!zeigen) { if (box) box.hidden = true; return; }
    if (!box) {
      box = el('div', { class: 'ba12-rahmen', id: 'ba12-rahmen' }); document.body.append(box); this.ba12Gewaehlt = null;
      for (const [id, bild] of RAHMEN) { const b = el('button', { class: 'ba12-rk', id: 'ba12-r-' + id, 'aria-label': kraftTitel12(id) }, el('span', { class: 'ba12-rk-bild' }, bild), el('span', { class: 'ba12-rk-name' }, RAHMEN.find(r => r[0] === id)[3][LI()])); this.ba12TippKnopf(b, () => this.ba12RahmenTipp(id, b)); box.append(b); }
      const lasche = el('button', { class: 'ba12-rk ba12-lasche', id: 'ba12-lasche' }, el('span', { class: 'ba12-rk-bild' }, '🐾'), el('span', { class: 'ba12-rk-name' }, tx('kraefte')));
      this.ba12TippKnopf(lasche, () => { this.ba12LeisteOffen = !this.ba12LeisteOffen; this.ba12RahmenKey = null; this.ba12RahmenLayout(); }); box.append(lasche);
      addEventListener('resize', () => setTimeout(() => { this.ba12RahmenKey = null; this.ba12Rahmen(); }, 150));
    }
    const warZu = box.hidden; box.hidden = false;
    for (const [id] of RAHMEN) { const b = $('ba12-r-' + id); if (!b) continue; b.classList.toggle('zu', !offen(this, id)); const n = b.querySelector('.ba12-rk-name'), t = RAHMEN.find(r => r[0] === id)[3][LI()]; if (n && n.textContent !== t) { n.textContent = t; b.setAttribute('aria-label', kraftTitel12(id)); } }
    const ln = $('ba12-lasche')?.querySelector('.ba12-rk-name'); if (ln && ln.textContent !== tx('kraefte')) ln.textContent = tx('kraefte');
    if (aufklappen) this.ba12LeisteOffen = true;
    // Plätze nur neu berechnen, wenn nötig (Grösse geändert, neu gezeigt, aufgeklappt) – die Knöpfe springen nicht herum
    const sig = ['joystick', 'minikarte', 'oben-rechts', 'oben-links', 'k-springen', 'rechts-unten', 'ba9-kraft'].map(i => { const e = document.getElementById(i); if (!e || e.offsetParent === null) return '-'; const r = e.getBoundingClientRect(); return Math.round(r.left / 20) + ',' + Math.round(r.top / 20) + ',' + Math.round(r.width / 20); }).join('|');
    const key = innerWidth + 'x' + innerHeight + (this.ba12LeisteOffen ? 'o' : '') + sig;
    if (aufklappen || warZu || key !== this.ba12RahmenKey) { this.ba12RahmenKey = key; this.ba12RahmenLayout(); }
  };
  // Zuverlässiges Antippen: reagiert beim Loslassen (kleine Fingerbewegung erlaubt), nie doppelt
  let schluckBis = 0; const schlucken = () => { schluckBis = Date.now() + 450; };
  if (typeof window !== 'undefined') addEventListener('click', e => { if (Date.now() < schluckBis && !e.target?.closest?.('.ba12-rk, #ba12-eins')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  P.ba12TippKnopf = function (b, f) {
    let x0 = 0, y0 = 0, id = null, zuletzt = 0;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('gedrueckt'); });
    b.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); b.classList.remove('gedrueckt'); if (e.pointerId !== id) return; id = null;
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 40 || Date.now() - zuletzt < 180) return; zuletzt = Date.now(); schlucken(); f(); });
    b.addEventListener('pointercancel', () => { id = null; b.classList.remove('gedrueckt'); });
    b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // kein «Geister-Klick» auf das, was darunter liegt
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0 && Date.now() - zuletzt > 400) { zuletzt = Date.now(); f(); } });   // Tastatur/Bedienhilfe
  };
  P.ba12RahmenTipp = function (id, b) {
    if (!offen(this, id)) { toast('🔒 ' + tx('zu'), 2000); sprich(null, tx('zu')); return; }
    if (this.ba12Gewaehlt !== id || Date.now() - (this.ba12GewaehltZeit || 0) > 20000) {
      this.ba12Gewaehlt = id; this.ba12GewaehltZeit = Date.now(); document.querySelectorAll('.ba12-rk.leuchtet').forEach(x => x.classList.remove('leuchtet')); b.classList.add('leuchtet');
      SFX.klick?.(); sprich(null, kraftTitel12(id)); this.ba12RasterGesagt = id; toast(RAHMEN.find(r => r[0] === id)[1] + ' ' + kraftTitel12(id), 1800); return;
    }
    this.ba12Gewaehlt = null; b.classList.remove('leuchtet'); b.classList.add('aktiv'); setTimeout(() => b.classList.remove('aktiv'), 700);
    this.ba12RasterAktiv = id; if (this.ba12LeisteModus) { this.ba12LeisteOffen = false; this.ba12RahmenLayout(); }
    this.ba12Kraft(id);
  };
  // Plätze am Rand suchen, die keine Steuerknöpfe verdecken. Reicht der Platz nicht (iPhone): ausklappbare Randleiste.
  P.ba12RahmenLayout = function () {
    const box = $('ba12-rahmen'); if (!box || box.hidden) return;
    const W = innerWidth, H = innerHeight, kn = [...box.querySelectorAll('.ba12-rk:not(.ba12-lasche)')], lasche = $('ba12-lasche');
    const s = Math.round(Math.max(46, Math.min(62, Math.min(W, H) / 7.2))), gap = 6, m = 8;
    const meiden = [];
    const dazu = (r, extra = 0, oben = 0) => { if (r && r.width > 0 && r.height > 0 && r.width < W * 0.9) meiden.push([r.left - extra, r.top - extra - oben, r.right + extra, r.bottom + extra]); };
    for (const e of document.querySelectorAll('#hud > *, #hud .oben-rechts > *, #minikarte, #joystick, #ba9-kraft, .kraft-leiste, .ba12-kraefte, #beruf-chip, #k-aufstehen, #sprechblase'))
      if (e.offsetParent !== null && !e.hidden) dazu(e.getBoundingClientRect(), 6, e.id === 'rechts-unten' ? 110 : 0);
    const frei = (x, y) => meiden.every(([a, b, c, d]) => x + s <= a || x >= c || y + s <= b || y >= d);
    const slots = [];
    const reihe = (y) => { for (let x = m; x + s <= W - m; x += s + gap) if (frei(x, y)) slots.push([x, y]); };
    const spalte = (x) => { for (let y = m; y + s <= H - m; y += s + gap) if (frei(x, y)) slots.push([x, y]); };
    reihe(H - m - s); spalte(m); spalte(W - m - s); reihe(m);
    const innen2 = m + s + gap; reihe(H - innen2 - s); spalte(innen2); spalte(W - innen2 - s);
    const uniq = []; for (const sl of slots) if (!uniq.some(u => Math.abs(u[0] - sl[0]) < s && Math.abs(u[1] - sl[1]) < s)) uniq.push(sl);
    const setz = (b, x, y, gr = s) => { b.style.cssText = `left:${x}px;top:${y}px;width:${gr}px;height:${gr}px`; b.hidden = false; };
    if (uniq.length >= kn.length) {
      this.ba12LeisteModus = false; box.classList.remove('leiste', 'offen'); lasche.hidden = true;
      kn.forEach((b, i) => setz(b, uniq[i][0], uniq[i][1]));
    } else {
      // Randleiste: Lasche an einem freien Platz, aufgeklappt eine scrollbare Leiste in der oberen Bildschirmmitte
      this.ba12LeisteModus = true; box.classList.add('leiste'); box.classList.toggle('offen', !!this.ba12LeisteOffen);
      const l0 = uniq[0] || [m, Math.round(H / 2 - s / 2)]; setz(lasche, l0[0], l0[1]);
      const gr = Math.max(52, s), proReihe = Math.max(3, Math.floor((W - 2 * m) / (gr + gap)));
      const y0 = Math.round(Math.min(H * 0.28, 230)); const reihen = Math.ceil(kn.length / proReihe);
      const x0 = Math.round((W - proReihe * (gr + gap) + gap) / 2);
      kn.forEach((b, i) => { if (!this.ba12LeisteOffen) { b.hidden = true; return; } setz(b, x0 + (i % proReihe) * (gr + gap), y0 + Math.floor(i / proReihe) * (gr + gap), gr); });
      box.style.setProperty('--leiste-h', reihen * (gr + gap) + 'px');
    }
    this.ba12RahmenPlaetze = uniq.length;
  };

  // ================= Kraft-Verteilung (neue und verbesserte Kräfte) =================
  const altKraft = P.ba12Kraft;
  P.ba12Kraft = function (id, opt) {
    const NEU = { einfrieren: () => this.ba12Einfrieren(), stab: () => this.ba12Stab(), seil: () => this.ba12Seil(), drache: () => this.ba12Wesen(opt?.wesen), herz: () => this.ba12WasIchWill(opt?.wunsch), wort: () => this.ba12WortNeu(opt?.wort) };
    if (NEU[id]) {
      if ((this.ba12PauseBis || 0) > Date.now()) { toast('⏸️', 1500); return false; }
      if (!offen(this, id)) { toast('🔒 ' + tx('zu'), 2000); return false; }
      SFX.wunsch?.(); (this.ba12KraftZahl ||= {})[id] = (this.ba12KraftZahl[id] || 0) + 1; return NEU[id]() ?? true;
    }
    return altKraft.call(this, id, opt);
  };

  // Mikrofon nach einer gesprochenen Frage (die Frage wird nicht mitgehört)
  P.ba12Frage = async function (frage, vorgabe) {
    if (vorgabe != null) return String(vorgabe);
    sprechblase('🎤 ' + frage, 6000); sprich(null, frage);
    await warte(Math.min(3800, 700 + frage.length * 55));
    const t = await hoere(s => { HOER.zwischen = s; }, undefined, 1, { auto: true, knopf: null });
    return (t || '').trim();
  };
  // Gemeinsamer Wunsch-Weg: harmlose Wünsche erscheinen, Verletzendes → ähnlicher harmloser Vorschlag
  P.ba12WunschMachen = function (text, quelle) {
    if (!text) { sag(tx('nichts'), '🤔'); return false; }
    if (verboten(text) && !faehigkeit(text)) { const e = harmloserVorschlag(text); this.wunschAblehnen?.(text, quelle); sag(tx('ersatz', { x: e }), '🙂', 5000); this.ba12Ersatz = e; this.adminWunsch?.(e, quelle); return 'ersatz'; }
    return this.adminWunsch ? this.adminWunsch(text, quelle) : false;
  };
  // Filter überall gleich: auch der normale Wunsch-Mikrofon-Weg macht einen Vorschlag statt nur «geht nicht»
  const altPruef = P.ba10MicPruefen;
  if (altPruef) P.ba10MicPruefen = async function (text, aus, ausfuehren) {
    const s = String(text || '').trim();
    if (s && verboten(s) && !faehigkeit(s) && !(HOER.sicher > 0 && HOER.sicher < (CFG.ba10?.sicher || 0))) {
      const e = harmloserVorschlag(s); this.wunschAblehnen?.(s, 'mikrofon'); const m = '🙂 ' + tx('ersatz', { x: e }); if (aus) aus.textContent = m; sprich(null, m.slice(2)); this.ba12Ersatz = e; ausfuehren(e); return 'ersatz';
    }
    return altPruef.call(this, text, aus, ausfuehren);
  };

  // (11) Was-ich-will: gesprochener Wunsch erscheint
  P.ba12WasIchWill = async function (vorgabe) { const t = await this.ba12Frage(tx('wunsch_frage'), vorgabe); this.ba12WasGewuenscht = t; return this.ba12WunschMachen(t, 'was-ich-will'); };
  // Wunsch-Wort: bekannte Wörter → Kraft, alles andere → als Ding/Effekt
  P.ba12WortNeu = async function (vorgabe) {
    const t = await this.ba12Frage(tx('wort_frage'), vorgabe); if (!t) { sag(tx('nichts'), '🤔'); return false; }
    if (verboten(t) && !faehigkeit(t)) return this.ba12WunschMachen(t, 'wort');
    const { WORT_KRAFT } = await import('./ba12e.js'); const w = t.toLowerCase();
    if (WORT_KRAFT.some(([, re]) => re.test(w))) return this.ba12Wort(t);
    return this.ba12WunschMachen(t, 'wort');
  };

  // (10) Helfer-Wesen: per Mikrofon sagen, welches Wesen (z. B. «roter Drache») – genau das erscheint
  const FARBEN = [[/rot|red|أحمر|حمراء/, '#d32f2f'], [/blau|blue|أزرق|زرقاء/, '#1e63d6'], [/grün|gruen|green|أخضر|خضراء/, '#2e9d3a'], [/gelb|yellow|أصفر|صفراء/, '#f2c318'], [/lila|violett|purple|بنفسجي/, '#8e24aa'],
    [/rosa|pink|وردي/, '#ff6fb1'], [/orange|برتقالي/, '#fb8c00'], [/schwarz|black|أسود|سوداء/, '#262626'], [/weiss|weiß|white|أبيض|بيضاء/, '#f2f2f2'], [/gold|ذهبي/, '#e8b828'], [/silber|silver|فضي/, '#b8c4cc'], [/braun|brown|بني/, '#7b4a26']];
  const farbeAus = t => (FARBEN.find(([re]) => re.test(t)) || [])[1] || null;
  P.ba12Wesen = async function (vorgabe) {
    const t = await this.ba12Frage(tx('wesen_frage'), vorgabe); if (!t) { sag(tx('nichts'), '🤔'); return false; }
    const n = t.toLowerCase(), f = farbeAus(n); this.ba12WesenGesagt = t; this.ba12WesenFarbe = f;
    if (verboten(n) && !faehigkeit(n)) return this.ba12WunschMachen(n, 'wesen');
    if (/drach|dragon|تنين/.test(n)) {
      this.ba12Drache(); const g = this.ba12DracheObj;
      if (g && f) g.traverse(o => { if (o.isMesh && o.material?.color) { const h = o.material.color.getHexString(); if (h === 'c3241b' || h === '8f1a14') { o.material = o.material.clone(); o.material.color.set(h === 'c3241b' ? f : new THREE.Color(f).multiplyScalar(0.7)); } } });
      if (g) { g.userData.helfer = true; g.userData.farbe = f; }
      sag(`${t}!`, '🦚'); return true;
    }
    return this.ba12WunschMachen(t, 'wesen');
  };

  // ================= (3) Glück passend zur Lage =================
  P.ba12Glueck = function () {
    const S = sc(this); if (!S) return false; const p = this.p, rot = p.rot || 0, dx = Math.sin(rot), dz = Math.cos(rot);
    let art = 'trampolin', info = {};
    if (this.wo === 'welt') {
      for (let d = 1; d <= 9; d += 0.5) { const z = this.stadt.zelle(p.x + dx * d, p.z + dz * d); if (z === 0) continue;
        if (z === 2) { let e = d; while (e < 40 && this.stadt.zelle(p.x + dx * e, p.z + dz * e) === 2) e += 0.5; if (e < 40) { art = 'bruecke'; info = { von: d - 0.5, bis: e + 0.5 }; } break; }
        if (z === 1) { let e = d; while (e < 60 && this.stadt.zelle(p.x + dx * e, p.z + dz * e) !== 0) e += 0.5; art = 'leiter'; info = { wand: d, hinter: e < 60 ? e + 1 : null }; break; }
        break; }
      const wx = p.x + dx * (info.wand || 0), wz = p.z + dz * (info.wand || 0);
      const o = (this.orte || []).map(o => ({ o, d: Math.hypot((o.x ?? o.pos?.x) - wx, (o.z ?? o.pos?.z) - wz) })).filter(k => isFinite(k.d)).sort((a, b) => a.d - b.d)[0];
      if (art === 'leiter' && o && o.d < 3.5) { art = 'schluessel'; info = { ort: o.o }; }
    } else {
      const tuer = (this.innen?.punkte || []).find(k => (k.tuer || k.raum || k.zimmer) && !k.zellenTuer && Math.hypot(k.x - p.x, k.z - p.z) < 4);
      if (tuer) { art = 'schluessel'; info = { pkt: tuer }; }
      else { let block = false; for (let d = 0.8; d <= 3; d += 0.4) if (!frei(this, p.x + dx * d, p.z + dz * d)) { block = true; break; } art = block ? 'trampolin' : 'ball'; }
    }
    this.ba12GlueckArt = art; this.w7Funken?.(); SFX.wunsch?.();
    if (art === 'bruecke') return this.ba12Bruecke(info.von, info.bis);
    if (art === 'leiter') return this.ba12Leiter(info.wand, info.hinter);
    if (art === 'schluessel') return this.ba12Schluessel(info);
    if (art === 'ball') { const g = this.ba12ObjektBauen?.('ball', 1, '#ffffff'); sag(tx('ball'), '🍀'); return !!g; }
    this.ba12Erfinder('trampolin'); sag(tx('trampolin'), '🍀'); return true;
  };
  P.ba12Bruecke = function (von, bis) {
    const S = sc(this), p = this.p, rot = p.rot || 0, dx = Math.sin(rot), dz = Math.cos(rot), L = bis - von, g = new THREE.Group();
    const holz = mat('#a8743f', { r: 0.8 }), dunkel = mat('#6d4523', { r: 0.9 });
    for (let i = 0; i < L / 0.6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 0.5), i % 2 ? holz : dunkel); b.position.set(0, 0.25, i * 0.6 + 0.3); g.add(b); }
    for (const x of [-1.5, 1.5]) { const gel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, L), mat('#ffca28')); gel.position.set(x, 1, L / 2); g.add(gel); }
    g.position.set(p.x + dx * von, 0, p.z + dz * von); g.rotation.y = rot; S.add(g); (this.ba12Dinge ||= []).push(g); g.userData.name = 'Brücke';
    const st = this.stadt, gesetzt = []; for (let d = von - 0.5; d <= bis + 0.5; d += 0.4) for (let q = -1.2; q <= 1.2; q += 0.4) { const x = p.x + dx * d + dz * q, z = p.z + dz * d - dx * q, i = Math.floor(x - st.x0), j = Math.floor(z - st.z0), k = j * st.W + i; if (st.grid[k] === 2) { st.grid[k] = 0; gesetzt.push(k); } }
    merkUndo(this, () => { g.parent?.remove(g); for (const k of gesetzt) st.grid[k] = 2; });
    this.ba12BrueckeZellen = gesetzt.length; sag(tx('bruecke'), '🍀'); return true;
  };
  P.ba12Leiter = function (wand, hinter) {
    const S = sc(this), p = this.p, rot = p.rot || 0, dx = Math.sin(rot), dz = Math.cos(rot), g = new THREE.Group(), H = 7;
    const m = mat('#ffb300', { r: 0.6 }); for (const x of [-0.45, 0.45]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, H, 0.1), m); h.position.set(x, H / 2, 0); g.add(h); }
    for (let y = 0.4; y < H; y += 0.45) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), mat('#ff7043')); s.position.set(0, y, 0); g.add(s); }
    const fuss = { x: p.x + dx * (wand - 0.6), z: p.z + dz * (wand - 0.6) }; g.position.set(fuss.x, 0, fuss.z); g.rotation.set(-0.12, rot, 0); S.add(g); (this.ba12Dinge ||= []).push(g);
    g.userData = { name: 'Leiter', leiter: true, fuss, rot, hinter: hinter != null ? { x: p.x + dx * hinter, z: p.z + dz * hinter } : null }; this.ba12LeiterObj = g;
    merkUndo(this, () => g.parent?.remove(g)); sag(tx('leiter'), '🍀', 5000); return true;
  };
  P.ba12LeiterCheck = function () {
    for (const g of this.ba12Dinge || []) { const u = g.userData; if (!u?.leiter || g.parent !== sc(this) || this.ba12Flug) continue;
      if (Math.hypot(u.fuss.x - this.p.x, u.fuss.z - this.p.z) < 1.1) { const ziel = u.hinter && naechsterPlatz(this, u.hinter.x, u.hinter.z, 6);
        if (ziel) this.ba12FlugStart(ziel, 7.5, 2.4, 'klettern'); else this.ba12FlugStart({ x: this.p.x - Math.sin(u.rot) * 1.5, z: this.p.z - Math.cos(u.rot) * 1.5 }, 4, 1.6, 'klettern'); this.ba12Geklettert = (this.ba12Geklettert || 0) + 1; return; } }
  };
  P.ba12Schluessel = function (info) {
    const S = sc(this), k = new THREE.Group(), m = mat('#ffd54f', { e: '#ffb300', ei: 0.6 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 20), m); ring.position.y = 0.35; k.add(ring); const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), m); st.position.y = -0.1; k.add(st);
    for (const y of [-0.3, -0.42]) { const z = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), m); z.position.set(0.1, y, 0); k.add(z); }
    const ziel = info.ort ? { x: info.ort.x ?? info.ort.pos?.x, z: info.ort.z ?? info.ort.pos?.z } : { x: info.pkt.x, z: info.pkt.z };
    S.add(k); const start = new THREE.Vector3(this.p.x, 1.6, this.p.z);
    fx(this, { dauer: 1.6, f: (dt, t) => { const q = Math.min(1, t / 1.3); k.position.set(start.x + (ziel.x - start.x) * q, 1.6 + Math.sin(q * Math.PI) * 1.2, start.z + (ziel.z - start.z) * q); k.rotation.y += dt * 8; },
      ende: () => { S.remove(k); if (info.ort) this.betreten(info.ort); else if (info.pkt) { const a = this.welt8Aktion?.(info.pkt) || this.innen?.aktion?.(info.pkt); a?.f?.(); } } });
    this.ba12SchluesselZiel = ziel; sag(tx('schluessel'), '🍀'); return true;
  };

  // ================= (4) Zerbröseln: Angetipptes oder direkt vorne =================
  const istPerson = (g, o) => { const personen = [g.fig?.group, g.innen?.wache?.group, ...[...(g.freunde?.values?.() || [])].map(f => f.fig?.group), ...(g.npc || []).map(n => n.obj), ...(g.innen?.leute || []).map(x => x.group || x.obj || x), ...(g.ba12Kopien || [])].filter(Boolean);
    for (let x = o; x; x = x.parent) { if (personen.includes(x) || x.userData?.person || x.userData?.figur) return true; } return false; };
  const kandidaten = (g) => { const S = sc(g); const l = [...(g.adminDinge || []).map(d => d.gr), ...(g.ba12Dinge || [])].filter(o => o?.parent === S && !o.userData?.loch);
    if (g.wo === 'innen' && g.innen) { const H = g.innen.hindernisse || [], Wr = g.innen.W, Dr = g.innen.D; const box = new THREE.Box3();
      for (const o of S.children) { if (l.includes(o) || o.isLight || o.isCamera || !(o.isMesh || o.isGroup) || istPerson(g, o) || o.userData?.kamOffen) continue; box.setFromObject(o); if (box.isEmpty()) continue; const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
        if (sz.x > Math.min(5, Wr * 0.6) || sz.z > Math.min(5, Dr * 0.6) || sz.y > 3.2 || sz.y < 0.15 || box.min.y > 2.5) continue;
        if (H.some(([a, b, c2, d]) => c.x > a - 0.3 && c.x < c2 + 0.3 && c.z > b - 0.3 && c.z < d + 0.3) || sz.y < 2.2) l.push(o); } }
    return l; };
  P.ba12Zerbroeseln = function () {
    const S = sc(this); if (!S) return false; const p = this.p, rot = p.rot || 0;
    // Blöcke vorne (grosszügig: 0–6 m, ±60°)
    let n = 0; const BLOCK = 1.5, w7 = this.stand.w7, weg = {};
    if (this.wo === 'welt' && w7?.bloecke) for (const k of Object.keys(w7.bloecke)) { const [cx, cz] = k.split(',').map(Number), bx = cx * BLOCK - p.x, bz = cz * BLOCK - p.z, d = Math.hypot(bx, bz);
      if (d < 6.5 && (d < 1.6 || Math.abs(Math.atan2(Math.sin(Math.atan2(bx, bz) - rot), Math.cos(Math.atan2(bx, bz) - rot))) < 1.05)) { weg[k] = w7.bloecke[k]; n += w7.bloecke[k].length; this.ba12Kruemel(cx * BLOCK, cz * BLOCK); delete w7.bloecke[k]; } }
    if (n) { this.w7BloeckeZeichnen?.(); merkUndo(this, () => { Object.assign(this.stand.w7.bloecke, weg); this.w7BloeckeZeichnen?.(); }); this.ba12Zerbroeselt = n; SFX.bums?.(); sag(tx('zerbr_ok', { x: n + '×' }), '💥'); this.speichern?.(); return true; }
    // Dinge vorne
    const box = new THREE.Box3(); const vorne = kandidaten(this).map(o => { box.setFromObject(o); const c = box.getCenter(new THREE.Vector3()); const dx = c.x - p.x, dz = c.z - p.z; const d = Math.max(0, Math.hypot(dx, dz) - Math.max(0, Math.min(1.5, box.getSize(new THREE.Vector3()).length() / 3)));
      const w = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - rot), Math.cos(Math.atan2(dx, dz) - rot))); return { o, d, w }; }).filter(k => k.d < 4.5 && (k.w < 1.05 || k.d < 1.2)).sort((a, b) => a.d + a.w - b.d - b.w)[0];
    if (vorne) return this.ba12Kruemeln(vorne.o);
    // Sonst: antippen lassen (8 s), und gleich ein kleines Loch vorne
    this.ba12ZerbrTipp = Date.now() + 8000; sag(tx('zerbr_tipp'), '🐱', 3500); const v = vor(this, 2); this.ba12Loch(v.x, v.z); return true;
  };
  P.ba12Kruemeln = function (o) {
    const S = sc(this); if (!o || istPerson(this, o)) return false; const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3());
    this.ba12Kruemel(c.x, c.z); const par = o.parent; par?.remove(o); SFX.bums?.(); const name = o.userData?.name || tx('ding'); this.ba12Zerbroeselt = 1; this.ba12ZerbrLetzt = name;
    // Möbel im Haus wachsen nach 25 s wieder (das Haus bleibt ganz); eigene Dinge bleiben weg (zweite Chance holt sie zurück)
    const eigen = (this.ba12Dinge || []).includes(o) || (this.adminDinge || []).some(d => d.gr === o);
    let hin = null; if (this.wo === 'innen' && !eigen) { const H = this.innen.hindernisse; hin = H.filter(([a, b, c2, d]) => c.x > a - 0.3 && c.x < c2 + 0.3 && c.z > b - 0.3 && c.z < d + 0.3); this.innen.hindernisse = H.filter(h => !hin.includes(h));
      const innen = this.innen; setTimeout(() => { if (this.innen === innen && par && !o.parent) { par.add(o); innen.hindernisse.push(...hin); } }, 25000); }
    merkUndo(this, () => { if (par && !o.parent) { par.add(o); if (hin) this.innen?.hindernisse.push(...hin); } });
    sag(tx('zerbr_ok', { x: name }), '💥'); return true;
  };
  P.ba12Loch = function (x, z) {
    const S = sc(this); if (!S) return; const g = new THREE.Group(); g.userData.loch = true;
    const loch = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ color: '#1b120b' })); loch.rotation.x = -Math.PI / 2; loch.position.y = 0.06; g.add(loch);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(i % 2 ? 0.14 : 1.4, 0.1, i % 2 ? 1.4 : 0.14), mat('#8d6e63')); r.position.set(i === 1 ? 0.7 : i === 3 ? -0.7 : 0, 0.07, i === 0 ? 0.7 : i === 2 ? -0.7 : 0); g.add(r); }
    g.position.set(x, 0, z); S.add(g); this.ba12Kruemel(x, z); this.ba12LochDa = g;
    fx(this, { dauer: 10, f: (dt, t) => { const k = t < 7 ? 1 : Math.max(0.01, 1 - (t - 7) / 3); g.scale.set(k, 1, k); }, ende: () => { S.remove(g); if (this.ba12LochDa === g) this.ba12LochDa = null; } });
    sprechblase('🕳️ ' + tx('loch'), 2500);
  };
  P.ba12TippZerbr = function (ev) {
    if (!(this.ba12ZerbrTipp > Date.now()) || !this.kamera || !this.renderer) return false;
    const c = this.renderer.domElement.getBoundingClientRect(); const m = new THREE.Vector2(((ev.clientX - c.left) / c.width) * 2 - 1, -((ev.clientY - c.top) / c.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(m, this.kamera); const L = kandidaten(this); const hit = ray.intersectObjects(L, true)[0];
    if (hit) { let o = hit.object; while (o && !L.includes(o)) o = o.parent; if (o) { this.ba12ZerbrTipp = 0; return this.ba12Kruemeln(o); } }
    // Boden angetippt → kleines Loch dort
    const S = sc(this); const boden = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3();
    if (ray.ray.intersectPlane(boden, pt)) { const lok = S.worldToLocal(pt.clone()); if (Math.hypot(lok.x - this.p.x, lok.z - this.p.z) < 12) { this.ba12ZerbrTipp = 0; this.ba12Loch(lok.x, lok.z); return true; } }
    return false;
  };

  // ================= (5)+(16) Doppel-Ich: je mehr Kopien, desto kleiner =================
  P.ba12Doppel = function () {
    const S = sc(this); if (!S || !this.fig) return false;
    const D = this.ba12DoppelD || { kopien: [], weg: [] }; this.ba12DoppelD = D;
    for (let i = 0; i < 2 && D.kopien.length < 8; i++) { const k = this.fig.group.clone(true); k.userData.person = true; S.add(k); D.kopien.push(k); }
    this.ba12Kopien = D.kopien; D.bis = Date.now() + dauer(this, 25) * 1000;
    D.gross = Math.max(0.35, 1 / (1 + 0.25 * D.kopien.length));
    if (!D.laeuft) { D.laeuft = true; fx(this, { dauer: 999, f: () => { if (!this.ba12DoppelD) return; this.ba12DoppelSchritt(); if (Date.now() > D.bis) this.ba12DoppelEnde(); }, ende: () => {} }); }
    let b = $('ba12-eins'); if (!b) { b = el('button', { class: 'aktion-knopf blau ba12-eins', id: 'ba12-eins' }, '1️⃣ ' + tx('eins')); this.ba12TippKnopf(b, () => this.ba12DoppelEnde()); $('hud')?.append(b); } b.hidden = false;
    sag(tx('doppel', { n: D.kopien.length }), '🐭'); return true;
  };
  P.ba12DoppelSchritt = function () {
    const D = this.ba12DoppelD; if (!D) return; const g = D.gross; this.fig.group.scale.setScalar(g);
    D.weg.push([this.p.x, this.p.z, this.p.rot || 0]); if (D.weg.length > 90) D.weg.shift();
    D.kopien.forEach((k, i) => { if (k.parent !== sc(this)) sc(this)?.add(k); const e = D.weg[Math.max(0, D.weg.length - 1 - (Math.floor(i / 2) + 1) * 7)]; const seit = (i % 2 ? 1 : -1) * (0.5 + Math.floor(i / 2) * 0.25) * g * 2;
      k.position.set(e[0] + Math.cos(e[2]) * seit, this.p.y || 0, e[1] - Math.sin(e[2]) * seit); k.rotation.y = e[2]; k.scale.setScalar(g); });
  };
  P.ba12DoppelEnde = function () {
    const D = this.ba12DoppelD; if (!D) return false; D.kopien.forEach(k => k.parent?.remove(k)); this.ba12DoppelD = null; this.ba12Kopien = [];
    const kr = this.stand.ba8Kraft || {}; this.fig.group.scale.setScalar(kr.gross || 1); const b = $('ba12-eins'); if (b) b.hidden = true;
    for (const e of this.ba9Effekte || []) if (e.dauer === 999 && e.t < 999) e.t = 998.9;
    sag(tx('doppel_zurueck'), '🐭', 2500); return true;
  };

  // ================= (9) Einfrieren: Gegenstände, Tiere, Fahrzeuge (nie Menschen oder Mitspieler) =================
  P.ba12Einfrieren = function () {
    const S = sc(this); if (!S) return false; const p = this.p, R = 18, liste = [];
    const nimm = (o, typ) => { if (!o?.isObject3D || o.userData?.ba12eis || istPerson(this, o) && typ !== 'tier') return; const w = new THREE.Vector3(); o.getWorldPosition(w); const lok = S.worldToLocal(w.clone()); if (Math.hypot(lok.x - p.x, lok.z - p.z) < R) liste.push({ o, typ }); };
    for (const n of this.npc || []) { if (n.auto) nimm(n.obj, 'fahrzeug'); if (n.hund) nimm(n.hund, 'tier'); }
    for (const d of this.adminDinge || []) if (d.gr?.parent === S) nimm(d.gr, d.d?.typ || 'ding');
    for (const o of this.ba12Dinge || []) if (o.parent === S && !o.userData?.loch) nimm(o, 'ding');
    for (const b of [].concat(this.begleiter || [])) nimm(b?.group || b?.obj, 'tier');
    if (this.auto && !this.imAuto) nimm(this.auto, 'fahrzeug');
    if (!liste.length) { sag(tx('frieren_nix'), '🐧'); return true; }
    const sek = dauer(this, 8); const box = new THREE.Box3();
    for (const x of liste) { box.setFromObject(x.o); const sz = box.getSize(new THREE.Vector3()); const s0 = x.o.getWorldScale(new THREE.Vector3());
      const eis = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.6, sz.x + 0.2) / s0.x, Math.max(0.6, sz.y + 0.2) / s0.y, Math.max(0.6, sz.z + 0.2) / s0.z), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.45, roughness: 0.1 }));
      const c = box.getCenter(new THREE.Vector3()); eis.position.copy(x.o.worldToLocal(c.clone())); x.o.add(eis);
      x.o.userData.ba12eis = { eis, pos: x.o.position.clone(), rot: x.o.rotation.clone(), bis: Date.now() + sek * 1000 }; (this.ba12Eis ||= []).push(x.o); }
    this.ba12Eingefroren = liste.length; SFX.wunsch?.(); sag(tx('frieren', { n: liste.length }), '🐧'); return true;
  };
  P.ba12EisHalten = function () {   // nach allen Bewegungen: Eingefrorenes bleibt stehen
    if (!this.ba12Eis?.length) return; const jetzt = Date.now();
    this.ba12Eis = this.ba12Eis.filter(o => { const e = o.userData.ba12eis; if (!e) return false; if (jetzt > e.bis) { o.remove(e.eis); o.userData.ba12eis = null; return false; } o.position.copy(e.pos); o.rotation.copy(e.rot); if (o.userData.phys) { o.userData.phys.vx = o.userData.phys.vz = 0; } return true; });
  };

  // ================= (12) Sprung-Stab und Schwing-Seil (eigenes Design) =================
  P.ba12FlugStart = function (ziel, hoehe, dauerS, art, extra = {}) {
    this.ba12Flug = { von: { x: this.p.x, z: this.p.z, y: this.p.y || 0 }, ziel, hoehe, dauer: dauerS, t: 0, art, ...extra }; this.flugH = 0; return true;
  };
  P.ba12FlugSchritt = function (dt) {
    const F = this.ba12Flug, p = this.p; F.t += dt; const k = Math.min(1, F.t / F.dauer), e = k * k * (3 - 2 * k);
    p.x = F.von.x + (F.ziel.x - F.von.x) * e; p.z = F.von.z + (F.ziel.z - F.von.z) * e; p.y = Math.max(0, F.von.y * (1 - k) + Math.sin(k * Math.PI) * F.hoehe); p.vy = 0;
    p.rot = Math.atan2(F.ziel.x - F.von.x, F.ziel.z - F.von.z) || p.rot; p.tempo = 0;
    const f = this.fig; f.group.position.set(p.x, p.y, p.z); f.group.rotation.y = p.rot; f.update?.(dt, 0, true);
    F.tick?.(k, e);
    if (k >= 1) { const ende = F.ende; this.ba12Flug = null; p.y = 0; f.group.position.y = 0; ende?.(); }
  };
  const stabModell = () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05 - i * 0.004, 0.05 - i * 0.004, 0.55, 8), mat(i % 2 ? '#26a69a' : '#ff8f00')); s.position.y = i * 0.5; g.add(s); } const k = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat('#fff176', { e: '#ffd54f', ei: 0.8 })); k.position.y = 2.8; g.add(k); return g; };
  P.ba12Stab = function () {
    const S = sc(this); if (!S || !this.fig) return false; const weit = this.wo === 'welt' ? 11 : 4.5, hoch = this.wo === 'welt' ? 5.5 : 2.4;
    let ziel = null; for (let d = weit; d >= 2 && !ziel; d -= 0.5) { const v = vor(this, d); if (platz(this, v.x, v.z)) ziel = v; } if (!ziel) ziel = naechsterPlatz(this, this.p.x, this.p.z, 3) || { x: this.p.x, z: this.p.z };
    const stab = stabModell(); const hand = this.fig.arme?.[1]; if (hand) { stab.position.set(0, -0.5, 0.2); stab.rotation.x = 0.6; hand.add(stab); } else { stab.position.y = 1; this.fig.group.add(stab); }
    // ausziehen: der Stab wächst
    this.ba12FlugStart(ziel, hoch, 1.5, 'stab', { tick: k => { stab.scale.y = 0.4 + Math.min(1, k * 3) * 0.8; stab.rotation.x = 0.6 - k * 1.6; if (this.fig.arme) this.fig.arme.forEach(a => { a.rotation.x = -2.6; }); },
      ende: () => { stab.parent?.remove(stab); if (this.fig.arme) this.fig.arme.forEach(a => { a.rotation.x = 0; }); SFX.bums?.(); } });
    this.ba12Gestabt = (this.ba12Gestabt || 0) + 1; sag(tx('stab'), '🦘', 2500); return true;
  };
  P.ba12Seil = function () {
    const S = sc(this); if (!S || !this.fig) return false; const p = this.p, rot = p.rot || 0;
    // Ankerpunkt: Hausdach/Wand voraus (draussen) oder die Decke (drinnen)
    let anker = null;
    if (this.wo === 'welt') { for (let d = 2; d <= 16 && !anker; d += 0.5) for (const w of [0, 0.35, -0.35, 0.7, -0.7]) { const x = p.x + Math.sin(rot + w) * d, z = p.z + Math.cos(rot + w) * d; if (this.stadt.zelle(x, z) === 1) { anker = { x, z, y: 9 }; break; } } }
    else anker = { ...vor(this, 2.5), y: 3.6 };
    if (!anker) { sag(tx('seil_nix'), '🐿️'); return true; }
    const dx = anker.x - p.x, dz = anker.z - p.z, d = Math.hypot(dx, dz) || 1, seit = { x: dz / d, z: -dx / d };
    let ziel = null; for (const s of [1, -1]) for (let r = 7; r >= 2.5 && !ziel; r -= 0.5) { const x = anker.x + seit.x * r * s - dx / d * 1.5, z = anker.z + seit.z * r * s - dz / d * 1.5; if (platz(this, x, z)) ziel = { x, z }; }
    if (!ziel) ziel = naechsterPlatz(this, p.x - dx / d * 2, p.z - dz / d * 2, 6) || { x: p.x, z: p.z };
    // Jo-Jo-Stern mit Regenbogen-Seil
    const yo = new THREE.Group(); const stern = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), mat('#ffd600', { e: '#ffab00', ei: 0.7 })); yo.add(stern); yo.position.set(anker.x, anker.y, anker.z); S.add(yo);
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const seil = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ff4fa3' })); S.add(seil);
    this.ba12FlugStart(ziel, this.wo === 'welt' ? 6 : 1.6, 2.0, 'seil', { tick: () => { const a = geo.attributes.position; a.setXYZ(0, anker.x, anker.y, anker.z); a.setXYZ(1, this.p.x, (this.p.y || 0) + 1.7, this.p.z); a.needsUpdate = true; stern.rotation.y += 0.3; if (this.fig.arme) this.fig.arme[1].rotation.x = -3; },
      ende: () => { S.remove(yo); S.remove(seil); if (this.fig.arme) this.fig.arme[1].rotation.x = 0; } });
    this.ba12Geschwungen = (this.ba12Geschwungen || 0) + 1; this.ba12SeilAnker = anker; sag(tx('seil'), '🐿️', 2500); return true;
  };

  // ================= (8) Gemalte und gewünschte Dinge bewegen sich =================
  const FAHR = ['auto', 'fahrrad', 'boot', 'flugzeug', 'rakete'], TIERE = ['hund', 'katze', 'hase', 'pony', 'vogel', 'schildkroete', 'fisch'];
  const altBau = P.ba12ObjektBauen;
  if (altBau) P.ba12ObjektBauen = function (kat, ...a) { const g = altBau.call(this, kat, ...a); if (g) g.userData.phys = { art: kat === 'ball' ? 'ball' : FAHR.includes(kat) ? 'fahren' : TIERE.includes(kat) ? 'tier' : 'schieben', vx: 0, vz: 0, vy: 0, y: 0, t: 0 }; return g; };
  P.ba12Physik = function (dt) {
    const S = sc(this); if (!S || !(this.ba12Dinge || []).length) return; const p = this.p, tempo = this.p.tempo || 0;
    for (const g of this.ba12Dinge) { const ph = g.userData?.phys; if (!ph || g.parent !== S || g.userData.ba12eis) continue;
      const dx = g.position.x - p.x, dz = g.position.z - p.z, d = Math.hypot(dx, dz) || 0.01, s = g.scale.x || 1;
      if (ph.art === 'ball') {
        if (d < 1.1 * Math.max(0.6, s) && (p.y || 0) < 1.2 && !(ph.kickT > 0)) { const k = 6 + Math.min(8, tempo * 1.2); ph.vx = dx / d * k; ph.vz = dz / d * k; ph.vy = 3 + tempo * 0.3; ph.kickT = 0.3; this.ba12Gekickt = (this.ba12Gekickt || 0) + 1; SFX.klick?.(); }
        ph.kickT = Math.max(0, (ph.kickT || 0) - dt); ph.vy -= 14 * dt; ph.y = Math.max(0, ph.y + ph.vy * dt); if (ph.y === 0 && ph.vy < 0) ph.vy = Math.abs(ph.vy) > 2 ? -ph.vy * 0.5 : 0;
        const rb = ph.y === 0 ? Math.pow(0.35, dt) : Math.pow(0.85, dt); ph.vx *= rb; ph.vz *= rb;
      } else if (ph.art === 'fahren') {
        if (d < 1.8 && !(ph.fahrT > 0)) { ph.fahrT = 7; ph.richt = Math.atan2(dx, dz); this.ba12Gefahren = (this.ba12Gefahren || 0) + 1; }
        if (ph.fahrT > 0) { ph.fahrT -= dt; const v = 6 * Math.min(1, ph.fahrT); ph.vx = Math.sin(ph.richt) * v; ph.vz = Math.cos(ph.richt) * v; g.rotation.y = ph.richt; } else { ph.vx = ph.vz = 0; }
      } else if (ph.art === 'tier') {
        ph.t += dt; if (d > 2.4) { const v = Math.min(5, (d - 2) * 2); ph.vx = -dx / d * v; ph.vz = -dz / d * v; g.rotation.y = Math.atan2(-dx, -dz); } else { ph.vx *= 0.8; ph.vz *= 0.8; } ph.y = Math.abs(Math.sin(ph.t * 8)) * 0.15 * Math.min(1, Math.hypot(ph.vx, ph.vz));
      } else { if (d < 1.2 && tempo > 0.5) { ph.vx = dx / d * tempo * 0.8; ph.vz = dz / d * tempo * 0.8; } else { ph.vx *= Math.pow(0.05, dt); ph.vz *= Math.pow(0.05, dt); } }
      const nx = g.position.x + ph.vx * dt, nz = g.position.z + ph.vz * dt;
      if (Math.abs(ph.vx) + Math.abs(ph.vz) > 0.01) { if (frei(this, nx, nz)) { g.position.x = nx; g.position.z = nz; } else if (frei(this, nx, g.position.z)) { g.position.x = nx; ph.vz = -ph.vz * 0.6; if (ph.art === 'fahren') ph.richt = Math.atan2(ph.vx, ph.vz); } else if (frei(this, g.position.x, nz)) { g.position.z = nz; ph.vx = -ph.vx * 0.6; if (ph.art === 'fahren') ph.richt = Math.atan2(ph.vx, ph.vz); } else { ph.vx = -ph.vx * 0.5; ph.vz = -ph.vz * 0.5; if (ph.art === 'fahren') ph.richt += Math.PI; } }
      g.position.y = ph.y; if (ph.art === 'ball') { g.rotation.x += ph.vz * dt * 2; g.rotation.z -= ph.vx * dt * 2; } }
  };

  // ================= (15) Höhle: Schätze beim Drüberlaufen einsammeln, nirgends hängen bleiben =================
  P.ba12HoehleSammeln = function () {
    const W8 = this.innen?.welt8; if (this.wo !== 'innen' || W8?.art !== 'hoehle12') return;
    for (const s of W8.schaetze || []) if (!s.weg && Math.hypot(s.x - this.p.x, s.z - this.p.z) < 1.3) { this.ba12Nehmen(s); break; }
  };
  const altHB = P.ba12SchaetzeVerteilen; if (altHB) P.ba12SchaetzeVerteilen = function (innen, ...a) { const r = altHB.call(this, innen, ...a); try { if (innen?.welt8?.art === 'hoehle12') { /* Felsen: Kollision = sichtbare Grösse, Schätze nie direkt an Felsen */
    for (const s of innen.welt8.schaetze || []) for (const [a1, b1, c1, d1] of innen.hindernisse) if (s.x > a1 - 1 && s.x < c1 + 1 && s.z > b1 - 1 && s.z < d1 + 1) { const z = naechsterPlatzInnen(innen, s.x, s.z); if (z) { s.x = z.x; s.z = z.z; s.g.position.set(z.x, 0, z.z); } } } } catch (e) { console.warn('ba12h hoehle', e); } return r; };
  const naechsterPlatzInnen = (innen, x0, z0) => { const ok = (x, z) => !innen.hindernisse.some(([a, b, c, d]) => x > a - 1.3 && x < c + 1.3 && z > b - 1.3 && z < d + 1.3) && [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([a, b]) => innen.frei(x + a, z + b)); for (let r = 0.5; r < 8; r += 0.5) for (let k = 0; k < 12; k++) { const w = k / 12 * 6.283, x = x0 + Math.sin(w) * r, z = z0 + Math.cos(w) * r; if (ok(x, z)) return { x, z }; } return null; };

  // ================= Einbau =================
  const tippAn = (g) => { if (g.ba12hTipp || !g.renderer) return; g.ba12hTipp = true; g.renderer.domElement.addEventListener('pointerup', e => { if (g.ba12TippZerbr(e)) e.stopPropagation(); }); };
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { tippAn(this); this.ba12Rahmen(); const k = document.querySelector('.ba12-kraefte'); if (k) k.hidden = true; } catch (e) { console.warn('ba12h', e); } return r; };
  const jedesBild = function (dt) { try { const rb = $('ba12-rahmen'); if (rb) { const k = $('karte'), pa = $('panel'); const weg = !!(k && !k.hidden) || !!(pa && !pa.hidden) || document.body.classList.contains('ba8-vollbild') || !!document.getElementById('ba12-raster'); if (weg !== rb.classList.contains('weg')) rb.classList.toggle('weg', weg); } this.ba12Physik(dt); this.ba12LeiterCheck(); this.ba12HoehleSammeln(); this.ba12EisHalten(); this.ba12HoerAnzeige(); if (this.ba12DoppelD) this.ba12DoppelSchritt();
    if ((this.ba12RahmenT = (this.ba12RahmenT || 0) + dt) > 2) { this.ba12RahmenT = 0; const k = document.querySelector('.ba12-kraefte'); if (k && !k.hidden) k.hidden = true; this.ba12Rahmen(); } } catch (e) { if (!this.ba12hFehler) { this.ba12hFehler = true; console.warn('ba12h', e); } } };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); jedesBild.call(this, dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); jedesBild.call(this, dt); };
}

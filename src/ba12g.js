// Version 12.2 – Kräfte-Raster (Ryan, Ergänzung 4+7): grosser Bildschirm mit grossen quadratischen Vierecken, jedes mit Tier-Bild und Kraft-Name.
// 1. Tipp: die Stimme sagt, welche Kraft das ist («Katzen-Kraft: Zerbröseln»), das Viereck leuchtet. 2. Tipp auf dasselbe Viereck: Kraft aktiv.
// Nur Tiernamen (DE/EN/AR) und eigene Kraft-Namen – keine Namen, Figuren oder Bilder aus einer Fernsehserie.
import { getLang } from './i18n.js';
import { $, el, toast } from './ui.js';
import { SFX, sprich } from './sound.js';

// Tier → Kraft (Kraft-IDs aus ba12c/ba12d/ba12e)
const RASTER = [
  ['glueck', '🐞', ['Marienkäfer', 'Ladybird', 'الدعسوقة']], ['zerbroeseln', '🐱', ['Katzen', 'Cat', 'القطة']], ['illusion', '🦊', ['Fuchs', 'Fox', 'الثعلب']],
  ['pause', '🐝', ['Bienen', 'Bee', 'النحلة']], ['schild', '🐢', ['Schildkröten', 'Turtle', 'السلحفاة']], ['drache', '🦚', ['Pfauen', 'Peacock', 'الطاووس']],
  ['geschenk', '🦋', ['Schmetterlings', 'Butterfly', 'الفراشة']], ['doppel', '🐭', ['Mäuse', 'Mouse', 'الفأر']], ['zeit', '🐰', ['Hasen', 'Rabbit', 'الأرنب']],
  ['teleport', '🐴', ['Pferde', 'Horse', 'الحصان']], ['elemente', '🐉', ['Drachen', 'Dragon', 'التنين']], ['zurueck', '🐍', ['Schlangen', 'Snake', 'الأفعى']],
  ['herz', '🐷', ['Schweine', 'Pig', 'الخنزير']], ['jede', '🐓', ['Hahnen', 'Rooster', 'الديك']], ['mut', '🐂', ['Ochsen', 'Ox', 'الثور']],
  ['riese', '🐯', ['Tiger', 'Tiger', 'النمر']], ['erfinder', '🐐', ['Ziegen', 'Goat', 'الماعز']], ['wort', '🐒', ['Affen', 'Monkey', 'القرد']],
  ['holen', '🐶', ['Hunde', 'Dog', 'الكلب']], ['stift', '✏️', ['Mal', 'Drawing', 'الرسم']]
];
const NAME = {
  glueck: ['Glücks-Klee', 'Lucky clover', 'نفل الحظ'], zerbroeseln: ['Zerbröseln', 'Crumble', 'التفتيت'], illusion: ['Trugbild', 'Mirage', 'الوهم'], pause: ['Kräfte-Pause', 'Power pause', 'استراحة القوى'],
  schild: ['Schutz-Blase', 'Shield bubble', 'فقاعة الحماية'], drache: ['Feuer-Drache', 'Fire dragon', 'تنين النار'], geschenk: ['Kraft-Geschenk', 'Power gift', 'هدية القوة'], doppel: ['Doppel-Ich', 'Double me', 'نسخ مني'],
  zeit: ['Zeit-Sprung', 'Time jump', 'قفزة الزمن'], teleport: ['Tor-Sprung', 'Gate jump', 'قفزة البوابة'], elemente: ['Natur-Zauber', 'Nature magic', 'سحر الطبيعة'], zurueck: ['Zweite Chance', 'Second chance', 'فرصة ثانية'],
  herz: ['Herzens-Blick', 'Heart look', 'نظرة القلب'], jede: ['Jede Kraft wählen', 'Pick any power', 'اختر أي قوة'], mut: ['Gold-Mut', 'Golden courage', 'الشجاعة الذهبية'], riese: ['Riesen-Kraft', 'Giant strength', 'قوة العملاق'],
  erfinder: ['Erfinder-Werkstatt', 'Inventor workshop', 'ورشة المخترع'], wort: ['Wunsch-Wort', 'Wish word', 'كلمة الأمنية'], holen: ['Hol-Ball', 'Fetch ball', 'كرة الإحضار'], stift: ['Mal-Stift', 'Magic pen', 'القلم السحري']
};
const L = () => ({ de: 0, en: 1, ar: 2 }[getLang()] ?? 0);
export const kraftTitel = (id) => { const r = RASTER.find(x => x[0] === id); if (!r) return id; const i = L(); const tier = r[2][i]; const k = NAME[id][i];
  return i === 0 ? `${tier}-Kraft: ${k}` : i === 1 ? `${tier} power: ${k}` : `قوة ${tier}: ${k}`; };

export function ba12gEinbauen(Spiel) {
  const P = Spiel.prototype;
  P.ba12KraftPanel = function () {
    $('ba12-raster')?.remove(); const ra = !!this.istRA?.(); let gewaehlt = null;
    const zu = () => $('ba12-raster')?.remove();
    const gitter = el('div', { class: 'ba12-raster-gitter' });
    for (const [id, bild] of RASTER) {
      const frei = ra || (this.stand.ba12?.geschenkt?.[id] || 0) > Date.now();
      const v = el('button', { class: 'ba12-viereck' + (frei ? '' : ' zu'), id: 'ba12-v-' + id }, el('div', { class: 'ba12-v-bild' }, frei ? bild : '🔒'), el('div', { class: 'ba12-v-name' }, kraftTitel(id)));
      v.addEventListener('click', (e) => { e.stopPropagation();
        if (!frei) { const m = { de: 'Diese Kraft ist noch geschlossen.', en: 'This power is still locked.', ar: 'هذه القوة ما زالت مغلقة.' }[getLang()]; toast('🔒 ' + m, 2000); sprich(null, m); return; }
        if (gewaehlt !== id) { gewaehlt = id; gitter.querySelectorAll('.ba12-viereck').forEach(x => x.classList.remove('leuchtet')); v.classList.add('leuchtet'); SFX.klick?.(); sprich(null, kraftTitel(id)); this.ba12RasterGesagt = id; return; }
        zu(); this.ba12RasterAktiv = id; this.ba12Kraft(id); });
      gitter.append(v);
    }
    const tipp = { de: '1× tippen = hören, welche Kraft · 2× tippen = Kraft los!', en: 'Tap once = hear the power · tap again = go!', ar: 'اضغط مرة = اسمع القوة · مرة ثانية = انطلق!' }[getLang()];
    const box = el('div', { class: 'ba12-raster', id: 'ba12-raster' }, el('div', { class: 'ba12-raster-kopf' }, el('span', {}, '🌟 ' + tipp), el('button', { class: 'ba12-raster-zu', id: 'ba12-raster-zu', onclick: zu }, '✕')), gitter);
    document.body.append(box); return true;
  };
}

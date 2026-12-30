// Bauauftrag 7 (B6): Eigener Kinder-Filter – zusätzlich zu Googles strengsten Filtern.
// Prüft, was das Kind sagt, und alles, was die KI antwortet, BEVOR es beim Kind ankommt.
// Wörter gelten ab Wortanfang (z. B. «waffe» trifft auch «Waffen»); «$» am Ende = nur das ganze Wort.
// Die gleiche Liste steht im Vermittler (tools/rayan-vermittler/worker.js) – bei Änderungen beide anpassen.
export const FILTER_WOERTER = [
  // Deutsch
  'waffe', 'pistole', 'gewehr', 'messer', 'bombe', 'töte', 'toete', 'getötet', 'umbring', 'tot$', 'tote$', 'toten$', 'sterben', 'stirbt', 'blut', 'krieg', 'mord', 'mörder', 'leiche', 'gruselig', 'horror', 'zombie', 'teufel', 'hölle',
  'droge', 'alkohol', 'bier$', 'wein$', 'schnaps', 'zigarett', 'rauchen', 'sex', 'nackt', 'küssen', 'porno', 'verletz', 'prügel', 'hass', 'selbstmord', 'entführ',
  'adresse', 'telefonnummer', 'handynummer', 'wohnst du', 'wo wohnst', 'passwort', 'triff mich', 'treffen wir uns',
  // Englisch
  'weapon', 'gun$', 'guns$', 'pistol', 'rifle', 'knife', 'bomb', 'kill', 'dead$', 'death', 'blood', 'murder', 'corpse', 'scary', 'devil', 'hell$', 'drug', 'alcohol', 'beer', 'wine$', 'cigarette', 'smoking', 'naked', 'porn', 'suicide', 'kidnap',
  'address', 'phone number', 'where do you live', 'password', 'meet me',
  // Arabisch
  'سلاح', 'مسدس', 'بندقية', 'سكين', 'قنبلة', 'قتل', 'يقتل', 'موت', 'ميت$', 'دماء', 'الدم$', 'حرب', 'جثة', 'مخيف', 'شيطان', 'مخدرات', 'خمر', 'كحول', 'سيجار', 'عاري', 'انتحار', 'خطف',
  'عنوانك', 'رقم الهاتف', 'رقم هاتفك', 'أين تسكن', 'كلمة السر'
];
// Arabisch: Vorsilben (و ف ب ل ك + ال) mitprüfen, z. B. «السلاح», «بالسكين»
const AR = /[\u0600-\u06FF]/;
const bauen = (w) => w.map(x => { const ganz = x.endsWith('$'), k = ganz ? x.slice(0, -1) : x; return (AR.test(k) ? '(?:[وفبلك]?(?:ال)?)' : '') + k + (ganz ? '(?![\\p{L}])' : ''); }).join('|');
export const FILTER = new RegExp(`(^|[^\\p{L}])(${bauen(FILTER_WOERTER)})`, 'iu');
export const istGesperrt = (text) => FILTER.test(String(text || '').normalize('NFC'));

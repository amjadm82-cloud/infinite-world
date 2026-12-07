// Zusätzliche Texte (Bauauftrag 2): Regeln, Gefängnis, Pizza-Job, Lernen, Geschichte. Deutsch, Englisch, Arabisch.
import { T } from './i18n.js';

Object.assign(T.de, {
  regeln_titel: 'Ryans Regeln', regeln_info: 'Wer eine Regel bricht, kommt ins Gefängnis – für «ein Jahr» (5 Minuten).', vorlesen: 'Vorlesen',
  regel_gebrochen: 'Regel {nr} gebrochen: {x}', gefangen_gesucht: 'Hab ich dich! Du bist aus dem Gefängnis geschlichen.', gefangen_schnell: 'Stopp, Polizei! Du bist {v} km/h gefahren – erlaubt sind höchstens 120.',
  ins_gefaengnis: 'Du kommst für ein Jahr ins Gefängnis. Das sind {m} Minuten.', mitkommen: 'Mitkommen',
  wache_schlaeft: 'Psst … der Polizist ist eingeschlafen! Du könntest hinausschleichen – aber dann wirst du gesucht.',
  frei_morgen: 'Die Sonne geht auf. Ein Jahr ist vorbei – du bist frei! Geh einfach hinaus.',
  schleichen_los: 'Ganz leise … die Tür ist offen. Schleich zum Ausgang!',
  gesucht_jetzt: 'Du bist geflohen! Jetzt hängen überall «Gesucht»-Plakate. Wenn dich jemand sieht, ruft er die Polizei. Zuhause bist du sicher.',
  gesucht: 'Gesucht', gesucht_klein: 'Wer diese Person sieht: Polizei rufen!', zeuge_ruft: 'Polizei!', zeuge_ruft_lang: 'Jemand hat dich erkannt und ruft die Polizei! Schnell nach Hause!',
  geschlafen: 'Gut geschlafen! Guten Morgen!', geschlafen_frei: 'Gut geschlafen! Am Morgen sucht dich niemand mehr. Die Plakate sind weg.',
  nur_polizei: 'Nur Polizei', anzeige_frage: 'Guten Tag! Was kann ich für dich tun?', anzeige_raeuber: 'Ein Räuber war bei mir! (Anzeige)', anzeige_nichts: 'Nur schauen',
  anzeige_knopf: 'Mit dem Polizisten reden', gefangenen_befreien: 'Gefangenen befreien', hinausschleichen: 'Hinausschleichen', zelle_zu: 'Zelle ist zu',
  noch_im_gefaengnis: 'Du bist noch im Gefängnis. Warte, bis die Sonne aufgeht.', polizeiauto_nehmen: 'Polizeiauto nehmen', fremdes_auto: 'Dieses Auto nehmen', schlafen: 'Schlafen',
  mein_name: 'Mein Name (über dem Kopf)',
  pizza_job: 'Pizza-Job', pizza_erklaerung: 'Willst du Pizza-Fahrer sein? Steig ins Auto, das GPS zeigt dir die Adresse. Für jede Lieferung bekommst du {x}!',
  pizza_los: 'Ja, ich liefere!', pizza_stopp: 'Job beenden', pizza_auftrag: 'Neuer Auftrag! Bring die Pizza zu: {a}. Folge dem GPS!', pizza_insauto: 'Steig ins Auto und fahr los!',
  pizza_tuer: 'Ding-dong! Lies die Adresse vor oder gib die Pizza einfach ab.', pizza_abgeben: 'Pizza abgeben ({x})', pizza_abgeben_kurz: 'Pizza abgeben', vorlesen_bonus: 'Adresse vorlesen (+{x})',
  pizza_danke: 'Danke, lecker! Du bekommst {x}. Gleich kommt der nächste Auftrag.', nochmal_oder_weiter: 'Fast! Probier nochmal oder gib die Pizza einfach ab.'
});
Object.assign(T.en, {
  regeln_titel: "Ryan's rules", regeln_info: 'Whoever breaks a rule goes to prison – for "one year" (5 minutes).', vorlesen: 'Read aloud',
  regel_gebrochen: 'Rule {nr} broken: {x}', gefangen_gesucht: 'Got you! You sneaked out of prison.', gefangen_schnell: 'Stop, police! You drove {v} km/h – the most allowed is 120.',
  ins_gefaengnis: 'You go to prison for one year. That is {m} minutes.', mitkommen: 'Come along',
  wache_schlaeft: 'Psst … the police officer fell asleep! You could sneak out – but then you will be wanted.',
  frei_morgen: 'The sun is rising. One year is over – you are free! Just walk out.',
  schleichen_los: 'Very quietly … the door is open. Sneak to the exit!',
  gesucht_jetzt: 'You escaped! Now there are "Wanted" posters everywhere. If someone sees you, they call the police. At home you are safe.',
  gesucht: 'Wanted', gesucht_klein: 'If you see this person: call the police!', zeuge_ruft: 'Police!', zeuge_ruft_lang: 'Someone recognised you and is calling the police! Quick, go home!',
  geschlafen: 'Slept well! Good morning!', geschlafen_frei: 'Slept well! In the morning nobody is looking for you any more. The posters are gone.',
  nur_polizei: 'Police only', anzeige_frage: 'Hello! What can I do for you?', anzeige_raeuber: 'A robber came to my house! (report)', anzeige_nichts: 'Just looking',
  anzeige_knopf: 'Talk to the officer', gefangenen_befreien: 'Free the prisoner', hinausschleichen: 'Sneak out', zelle_zu: 'Cell is locked',
  noch_im_gefaengnis: 'You are still in prison. Wait until the sun rises.', polizeiauto_nehmen: 'Take the police car', fremdes_auto: 'Take this car', schlafen: 'Sleep',
  mein_name: 'My name (above my head)',
  pizza_job: 'Pizza job', pizza_erklaerung: 'Do you want to be a pizza driver? Get in your car, the GPS shows you the address. You get {x} for every delivery!',
  pizza_los: 'Yes, I deliver!', pizza_stopp: 'Stop the job', pizza_auftrag: 'New order! Take the pizza to: {a}. Follow the GPS!', pizza_insauto: 'Get in your car and drive!',
  pizza_tuer: 'Ding-dong! Read the address aloud or just hand over the pizza.', pizza_abgeben: 'Hand over pizza ({x})', pizza_abgeben_kurz: 'Hand over pizza', vorlesen_bonus: 'Read the address (+{x})',
  pizza_danke: 'Thank you, yummy! You get {x}. The next order is coming.', nochmal_oder_weiter: 'Almost! Try again or just hand over the pizza.'
});
Object.assign(T.ar, {
  regeln_titel: 'قواعد ريان', regeln_info: 'مَن يكسر قاعدة يدخل السجن «سنةً كاملة» (٥ دقائق).', vorlesen: 'اقرأ بصوت عالٍ',
  regel_gebrochen: 'كسرتَ القاعدة {nr}: {x}', gefangen_gesucht: 'أمسكتُك! لقد تسللتَ من السجن.', gefangen_schnell: 'قف، الشرطة! قدتَ بسرعة {v} كم/س، والمسموح ١٢٠ فقط.',
  ins_gefaengnis: 'ستدخل السجن سنةً كاملة. أي {m} دقائق.', mitkommen: 'تعالَ معي',
  wache_schlaeft: 'هسس… الشرطي نام! يمكنك أن تتسلل إلى الخارج، لكن عندها ستكون مطلوباً.',
  frei_morgen: 'الشمس تشرق. انتهت السنة، أنت حرّ! اخرج ببساطة.',
  schleichen_los: 'بهدوء شديد… الباب مفتوح. تسلّل إلى المخرج!',
  gesucht_jetzt: 'لقد هربت! الآن توجد ملصقات «مطلوب» في كل مكان. إذا رآك أحد سيتصل بالشرطة. في البيت أنت في أمان.',
  gesucht: 'مطلوب', gesucht_klein: 'مَن يرى هذا الشخص: اتصل بالشرطة!', zeuge_ruft: 'الشرطة!', zeuge_ruft_lang: 'أحدهم عرفك ويتصل بالشرطة! أسرع إلى البيت!',
  geschlafen: 'نمتَ جيداً! صباح الخير!', geschlafen_frei: 'نمتَ جيداً! في الصباح لم يعد أحد يبحث عنك. الملصقات اختفت.',
  nur_polizei: 'للشرطة فقط', anzeige_frage: 'مرحباً! كيف أستطيع مساعدتك؟', anzeige_raeuber: 'جاء لصّ إلى بيتي! (بلاغ)', anzeige_nichts: 'أتفرّج فقط',
  anzeige_knopf: 'تكلّم مع الشرطي', gefangenen_befreien: 'أطلق سراح السجين', hinausschleichen: 'تسلّل إلى الخارج', zelle_zu: 'الزنزانة مغلقة',
  noch_im_gefaengnis: 'ما زلت في السجن. انتظر حتى تشرق الشمس.', polizeiauto_nehmen: 'خذ سيارة الشرطة', fremdes_auto: 'خذ هذه السيارة', schlafen: 'نَم',
  mein_name: 'اسمي (فوق رأسي)',
  pizza_job: 'عمل البيتزا', pizza_erklaerung: 'هل تريد أن تكون سائق بيتزا؟ اركب سيارتك، والخريطة تريك العنوان. تحصل على {x} لكل توصيلة!',
  pizza_los: 'نعم، سأوصل!', pizza_stopp: 'أنهِ العمل', pizza_auftrag: 'طلب جديد! خذ البيتزا إلى: {a}. اتبع الخريطة!', pizza_insauto: 'اركب سيارتك وانطلق!',
  pizza_tuer: 'دينغ دونغ! اقرأ العنوان بصوت عالٍ أو سلّم البيتزا ببساطة.', pizza_abgeben: 'سلّم البيتزا ({x})', pizza_abgeben_kurz: 'سلّم البيتزا', vorlesen_bonus: 'اقرأ العنوان (+{x})',
  pizza_danke: 'شكراً، لذيذة! تحصل على {x}. الطلب التالي قادم.', nochmal_oder_weiter: 'تقريباً! حاول مرة أخرى أو سلّم البيتزا ببساطة.'
});

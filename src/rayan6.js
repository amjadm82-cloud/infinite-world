// Bauauftrag 6 (C11): «Rayan» rufen und Bilder zeigen.
// - Wer «Rayan» sagt, bei dem erscheint Rayan (Mikrofon hört im Hintergrund, nur wenn sonst niemand das Mikrofon braucht).
// - «Zeig mir ein Bild von …»: nur mit WLAN. Ohne WLAN sagt Rayan: «Sorry, kein WLAN. Für Bilder brauchst du WLAN.»
// - Nur kindersichere Bilder: Openverse mit mature=false, dazu eine strenge eigene Wortliste (Suche UND Bildtitel/Schlagworte).
//   Eltern können Bilder in den Einstellungen ganz ausschalten (Elternfrage).
// - «Monster» zeigt immer ein lustiges grünes Schleim-Monster (selbst gezeichnet, auch ohne WLAN).
import { t, getLang } from './i18n.js';
import { el, knopf, panelOffen, toast, sprechblase } from './ui.js';
import { sprich, SPRECHEN } from './sound.js';
import { kiErlauben, kiErlaubt } from './ki.js';
import { kannHoeren, MIKRO, ERKENNUNG } from './ki.js';
import { speichereEinstellungen } from './save.js';

const BILD_API = 'https://api.openverse.org/v1/images/';
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا');

// Strenge Liste: was hier vorkommt, wird nie gesucht und nie gezeigt
const SPERRE = ('blood blut bloody gun guns pistol pistole gewehr rifle weapon waffe waffen knife messer sword schwert war krieg soldier soldat army armee ' +
  'kill killing toten tot tod dead death leiche corpse murder mord nude naked nackt nudity sexy sex erotic erotik bikini lingerie unterwasche kuss kiss ' +
  'horror gruselig scary creepy zombie skull totenkopf skeleton skelett ghost gespenst devil teufel demon damon satan hell holle drug drogen droge ' +
  'alcohol alkohol beer bier wine wein vodka whisky cigarette zigarette smoking rauchen tobacco fight kampf boxing violence gewalt bomb bombe explosion ' +
  'terror prison gefangnis injury wound wunde verletzt hospital surgery operation spider snake schlange spinne ' +
  'دم سلاح مسدس بندقية سكين سيف حرب جندي قتل ميت موت جثة عاري عارية جنس قبلة رعب مخيف زومبي جمجمة هيكل شبح شيطان جحيم مخدرات خمر بيرة سيجارة تدخين قتال عنف قنبلة انفجار').split(' ');
const gesperrt = s => { const w = norm(s); return SPERRE.some(x => x && (x.length > 3 ? w.includes(x) : new RegExp(`(^|[^\\p{L}])${x}($|[^\\p{L}])`, 'u').test(w))); };

// Wörter, die ein Bild verlangen (DE/EN/AR)
const BILD_WORT = /(^|\s)(bild|bilder|foto|fotos|zeig|zeige|zeigst|picture|pictures|photo|photos|image|images|show me|صورة|صور|أرني|ارني|ورّيني|وريني)(\s|$)/i;
const FUELL = new Set('mir mal bitte ein eine einen einem einer von vom der die das den dem des mit und zeig zeige zeigst bild bilder foto fotos kannst du me a an of the please show picture pictures photo photos image images can you some لي من صورة صور أرني ارني وريني ورّيني عن من فضلك'.split(' '));
// Kleines Wörterbuch für die Bildsuche (Openverse sucht am besten auf Englisch)
const EN = {
  hund: 'dog', hunde: 'dogs', welpe: 'puppy', katze: 'cat', katzen: 'cats', pferd: 'horse', kuh: 'cow', schwein: 'pig', hase: 'rabbit', vogel: 'bird', fisch: 'fish',
  delfin: 'dolphin', wal: 'whale', elefant: 'elephant', lowe: 'lion', tiger: 'tiger', giraffe: 'giraffe', affe: 'monkey', bar: 'bear', pinguin: 'penguin', ente: 'duck',
  schmetterling: 'butterfly', dinosaurier: 'dinosaur', auto: 'car', autos: 'cars', rennauto: 'race car', sportwagen: 'sports car', lastwagen: 'truck', bus: 'bus', zug: 'train',
  flugzeug: 'airplane', rakete: 'rocket', schiff: 'ship', boot: 'boat', velo: 'bicycle', fahrrad: 'bicycle', traktor: 'tractor', feuerwehr: 'fire truck', polizeiauto: 'police car',
  haus: 'house', schloss: 'castle', burg: 'castle', baum: 'tree', blume: 'flower', blumen: 'flowers', berg: 'mountain', meer: 'sea', see: 'lake', strand: 'beach', wald: 'forest',
  sonne: 'sun', mond: 'moon', sterne: 'stars', stern: 'star', planet: 'planet', erde: 'earth', regenbogen: 'rainbow', schnee: 'snow', wolke: 'cloud', vulkan: 'volcano',
  pizza: 'pizza', eis: 'ice cream', glace: 'ice cream', kuchen: 'cake', apfel: 'apple', banane: 'banana', erdbeere: 'strawberry', fussball: 'football', ball: 'ball',
  spielzeug: 'toy', lego: 'toy bricks', roboter: 'robot', drache: 'dragon', einhorn: 'unicorn', prinzessin: 'princess', ritter: 'knight castle', pirat: 'pirate ship',
  kalb: 'calf', ziege: 'goat', schaf: 'sheep', huhn: 'chicken', frosch: 'frog', schildkrote: 'turtle', hai: 'shark', krokodil: 'crocodile', papagei: 'parrot', eule: 'owl',
  'كلب': 'dog', 'قطة': 'cat', 'قط': 'cat', 'حصان': 'horse', 'بقرة': 'cow', 'أرنب': 'rabbit', 'ارنب': 'rabbit', 'طائر': 'bird', 'سمكة': 'fish', 'فيل': 'elephant', 'أسد': 'lion', 'اسد': 'lion',
  'زرافة': 'giraffe', 'قرد': 'monkey', 'دب': 'bear', 'ديناصور': 'dinosaur', 'سيارة': 'car', 'سيارات': 'cars', 'قطار': 'train', 'طائرة': 'airplane', 'صاروخ': 'rocket',
  'سفينة': 'ship', 'دراجة': 'bicycle', 'بيت': 'house', 'منزل': 'house', 'قلعة': 'castle', 'شجرة': 'tree', 'زهرة': 'flower', 'جبل': 'mountain', 'بحر': 'sea', 'شاطئ': 'beach',
  'شمس': 'sun', 'قمر': 'moon', 'نجوم': 'stars', 'كوكب': 'planet', 'قوس قزح': 'rainbow', 'بيتزا': 'pizza', 'آيس كريم': 'ice cream', 'كعكة': 'cake', 'تفاحة': 'apple', 'موز': 'banana',
  'كرة': 'ball', 'روبوت': 'robot', 'تنين': 'dragon', 'حصان وحيد القرن': 'unicorn'
};
const MONSTER = /(monster|monstr|ungeheuer|وحش|مسخ)/i;

const TEXT = {
  de: { kein_wlan: 'Sorry, kein WLAN. Für Bilder brauchst du WLAN.', bilder_aus: 'Bilder sind ausgeschaltet. Frag Mama oder Papa.', bild_nein: 'Dieses Bild zeige ich nicht. Frag mich nach Tieren, Autos oder Raketen!',
    bild_suche: 'Ich suche Bilder …', bild_hier: 'Schau mal, {x}!', bild_keins: 'Ich habe kein passendes Bild gefunden.', monster: 'Hier ist ein lustiges Schleim-Monster! Blubb!', gerufen: 'Ja? Ich bin da!',
    rufen_titel: '👂 «Rayan» rufen', rufen_info: 'Sag «Rayan», dann kommt Rayan. Das Mikrofon hört dafür im Hintergrund zu.', bilder_titel: '🖼️ Bilder aus dem Internet (Eltern)',
    bilder_info: 'Nur mit WLAN, mit strengem Kinderfilter.', eltern_frage: 'Elternfrage: Wie viel ist {a} × {b}?', falsch: 'Leider falsch.', aendern: '🔒 Ändern', bild_quelle: 'Bild' },
  en: { kein_wlan: 'Sorry, no Wi-Fi. You need Wi-Fi for pictures.', bilder_aus: 'Pictures are switched off. Ask Mum or Dad.', bild_nein: "I won't show that picture. Ask me about animals, cars or rockets!",
    bild_suche: "I'm looking for pictures …", bild_hier: 'Look, {x}!', bild_keins: "I couldn't find a good picture.", monster: 'Here is a funny slime monster! Blob!', gerufen: "Yes? I'm here!",
    rufen_titel: '👂 Call «Rayan»', rufen_info: 'Say «Rayan» and Rayan comes. The microphone listens in the background for this.', bilder_titel: '🖼️ Pictures from the internet (parents)',
    bilder_info: 'Only with Wi-Fi, with a strict child filter.', eltern_frage: 'Parent question: what is {a} × {b}?', falsch: 'Sorry, wrong.', aendern: '🔒 Change', bild_quelle: 'Picture' },
  ar: { kein_wlan: 'آسف، لا يوجد واي فاي. تحتاج إلى واي فاي للصور.', bilder_aus: 'الصور مطفأة. اسأل ماما أو بابا.', bild_nein: 'لن أعرض هذه الصورة. اسألني عن الحيوانات أو السيارات أو الصواريخ!',
    bild_suche: 'أبحث عن صور …', bild_hier: 'انظر، {x}!', bild_keins: 'لم أجد صورة مناسبة.', monster: 'هذا وحش هلامي مضحك! بلوب!', gerufen: 'نعم؟ أنا هنا!',
    rufen_titel: '👂 نادِ «ريان»', rufen_info: 'قل «ريان» فيأتي ريان. الميكروفون يستمع في الخلفية لهذا.', bilder_titel: '🖼️ صور من الإنترنت (للأهل)',
    bilder_info: 'فقط مع واي فاي ومع فلتر صارم للأطفال.', eltern_frage: 'سؤال للأهل: كم يساوي {a} × {b}؟', falsch: 'خطأ للأسف.', aendern: '🔒 تغيير', bild_quelle: 'صورة' }
};
const tx = (k, v = {}) => (TEXT[getLang()]?.[k] || TEXT.de[k]).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');

// Ist «Rayan» gemeint? («Ryan» allein nur als kurzer Ruf, weil Ryan selbst so heisst)
export function istRayanRuf(s) {
  const w = norm(s).replace(/[^\p{L} ]/gu, ' ').trim(); if (!w) return false;
  if (/(^|\s)(rayan|raian|rajan|reyan|rayyan|rayaan|raiyan|rajjan|ra yan|ريان|رايان|راين|رييان)(\s|$)/u.test(w)) return true;
  const ww = w.split(/\s+/); return ww.length <= 3 && /(^|\s)ryan$/.test(w) && (ww.length === 1 || /^(hey|hei|hallo|hi|hello|he|oh)$/.test(ww[0]));
}

// Lustiges grünes Schleim-Monster (Canvas), kein bisschen gruselig
export function schleimMonster(gr = 260) {
  const c = document.createElement('canvas'); c.width = c.height = gr; c.className = 'rayan-bild schleim-monster'; const g = c.getContext('2d'), s = gr / 260;
  g.scale(s, s);
  const grad = g.createRadialGradient(110, 110, 20, 130, 150, 130); grad.addColorStop(0, '#b6f56b'); grad.addColorStop(1, '#3fae2a');
  g.fillStyle = grad; g.beginPath(); g.moveTo(30, 200);
  g.bezierCurveTo(10, 120, 50, 40, 130, 38); g.bezierCurveTo(215, 40, 250, 120, 230, 200);
  for (let x = 230; x > 30; x -= 40) { g.quadraticCurveTo(x - 10, 240 + (x % 80 ? 12 : -4), x - 20, 205); g.quadraticCurveTo(x - 30, 225, x - 40, 200); }
  g.fill(); g.lineWidth = 5; g.strokeStyle = '#2a7d1d'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(85, 80, 22, 12, -0.5, 0, 7); g.fill();
  for (const [x, y, r] of [[95, 115, 30], [165, 112, 26]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#2a7d1d'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#1b1b2f'; g.beginPath(); g.arc(x + 6, y + 4, r * 0.45, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 10, y - 2, r * 0.15, 0, 7); g.fill(); }
  g.fillStyle = '#7a1f3d'; g.beginPath(); g.moveTo(85, 160); g.quadraticCurveTo(130, 215, 180, 158); g.quadraticCurveTo(130, 178, 85, 160); g.fill();
  g.fillStyle = '#ff7aa8'; g.beginPath(); g.ellipse(135, 182, 16, 9, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillRect(105, 163, 12, 11); g.fillRect(145, 164, 12, 11);
  g.fillStyle = '#3fae2a'; for (const [x, y] of [[60, 230], [200, 236], [128, 244]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  return c;
}

export function rayanEinbauen(Spiel, CFG, E) {
  const P = Spiel.prototype;

  // Bild-Frage? → true (erledigt). antwortEl zeigt Text, bildEl die Bilder.
  P.rayanBild = function (text, antwortEl, bildEl) {
    if (!BILD_WORT.test(' ' + norm(text) + ' ') && !MONSTER.test(text)) return false;
    const sag = (m) => { antwortEl.textContent = m; sprich(null, m); };
    bildEl.replaceChildren();
    if (MONSTER.test(norm(text))) { bildEl.append(schleimMonster()); sag(tx('monster')); return true; }
    if (!BILD_WORT.test(' ' + norm(text) + ' ')) return false;
    if (navigator.onLine === false) { sag(tx('kein_wlan')); return true; }
    if (E.bilderAus || (window.IW_STORE && !kiErlaubt())) { sag(tx('bilder_aus')); return true; } // Store-App: Internet-Bilder nur mit Eltern-Schalter
    if (gesperrt(text)) { sag(tx('bild_nein')); return true; }
    const roh = norm(text).replace(/[^\p{L}\p{N} ]/gu, ' ');
    let wort = roh.split(/\s+/).filter(w => w && !FUELL.has(w)).join(' ').trim();
    if (!wort) { sag(tx('bild_keins')); return true; }
    const en = EN[wort] || wort.split(' ').map(w => EN[w] || w).join(' ');
    sag(tx('bild_suche'));
    const ab = new AbortController(); setTimeout(() => ab.abort(), 9000);
    fetch(`${BILD_API}?q=${encodeURIComponent(en)}&mature=false&filter_dead=true&page_size=20`, { signal: ab.signal, referrerPolicy: 'no-referrer' })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        const ok = (d.results || []).filter(b => !b.mature && b.thumbnail && !gesperrt([b.title, ...(b.tags || []).map(x => x.name)].join(' '))).slice(0, 3);
        if (!ok.length) { sag(tx('bild_keins')); return; }
        bildEl.replaceChildren(...ok.map(b => el('figure', { class: 'rayan-bild-box' }, el('img', { class: 'rayan-bild', src: b.thumbnail, alt: b.title || wort, referrerpolicy: 'no-referrer', loading: 'lazy' }),
          el('figcaption', {}, `${tx('bild_quelle')}: ${(b.title || '').slice(0, 40)} – ${(b.creator || '').slice(0, 24)} (${(b.license || '').toUpperCase()})`))));
        sag(tx('bild_hier', { x: wort }));
      })
      .catch(() => sag(navigator.onLine === false ? tx('kein_wlan') : tx('kein_wlan')));
    return true;
  };

  // ---------- «Rayan» rufen: Hintergrund-Zuhören ----------
  P.rayanGerufen = function () {
    if (panelOffen() || this.film || this.rakete?.aktiv || this.bau?.aktiv) return;
    this.rayanRufZahl = (this.rayanRufZahl || 0) + 1; this.rayanPanel(); setTimeout(() => { const a = document.querySelector('#rayan-antwort'); if (a) a.textContent = tx('gerufen'); sprich(null, tx('gerufen')); }, 300);
  };
  const CFG_WACH_AUS = true;
  P.rayanWachStop = function () { const r = this.rayanWach; this.rayanWach = null; try { r?.abort(); } catch {} };
  P.rayanWachStart = function () {
    // Bauauftrag 11: kein freihändiges Dauer-Zuhören mehr (jeder Neustart piept auf dem iPad = «ding ding»). Rayan nur über den Knopf.
    if (CFG_WACH_AUS || !kannHoeren() || this.wachAus) return;
    MIKRO.wach = { stop: () => this.rayanWachStop(), laeuft: () => !!this.rayanWach };
    SPRECHEN.vor = () => this.rayanWachStop();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const loop = () => {
      clearTimeout(this.wachTimer); if (this.rayanWach || this.wachAus) return;
      if (E.rayanRufen === false || MIKRO.belegt || Date.now() < SPRECHEN.bis || panelOffen() || this.film || this.rakete?.aktiv || document.hidden || this.bau?.aktiv) { this.wachTimer = setTimeout(loop, 1500); return; }
      const r = new SR(), t0 = Date.now(); r.lang = ERKENNUNG[getLang()]; r.continuous = true; r.interimResults = true; this.rayanWach = r;
      r.onresult = e => { const s = [...e.results].map(x => x[0].transcript).join(' '); if (istRayanRuf(s)) { this.rayanWachStop(); this.rayanGerufen(); } };
      r.onerror = e => { if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') this.wachAus = true; };
      r.onend = () => { if (this.rayanWach === r) this.rayanWach = null; if (this.wachAus) return;
        // Kurze Runden (Gerät beendet sofort) → länger warten, damit es nicht ständig piept
        this.wachPause = Date.now() - t0 < 3000 ? Math.min(30000, (this.wachPause || 1000) * 2) : 500; this.wachTimer = setTimeout(loop, this.wachPause); };
      try { r.start(); } catch { this.rayanWach = null; this.wachTimer = setTimeout(loop, 5000); }
    };
    this.rayanWachJetzt = () => { this.wachPause = 0; this.rayanWachStop(); loop(); };
    // Panel geht auf oder jemand anders braucht das Mikrofon → sofort aufhören
    clearInterval(this.wachWaechter); this.wachWaechter = setInterval(() => { if (this.rayanWach && (panelOffen() || MIKRO.belegt || this.film || this.rakete?.aktiv || this.bau?.aktiv || E.rayanRufen === false)) this.rayanWachStop(); }, 400);
    loop();
  };

  // ---------- Einstellungen: «Rayan» rufen + Elternschalter für Bilder ----------
  P.rayanEinstellungen = function (inhalt, neu) {
    // Bauauftrag 11: «Rayan rufen» (freihändig) entfernt – das Mikrofon hört nur noch, wenn man einen 🎤-Knopf drückt.
    inhalt.append(el('div', { class: 'info-zeile', id: 'einst-mikro', style: 'font-size:15px' }, '🎤 ' + ({ de: 'Mikrofon: hört nur, wenn man einen 🎤-Knopf drückt.', en: 'Microphone: only listens when you press a 🎤 button.', ar: 'الميكروفون: يستمع فقط عند الضغط على زر 🎤.' }[getLang()] || '')));
    const a = 3 + ((Math.random() * 6) | 0), b = 4 + ((Math.random() * 5) | 0);
    const box = el('div', { class: 'knopf-reihe', hidden: true }); let welcher = 'bilder';
    const feld = el('input', { type: 'number', class: 'rayan-feld', id: 'eltern-antwort', inputmode: 'numeric', style: 'max-width:120px' }); feld.addEventListener('keydown', e => e.stopPropagation());
    box.append(el('span', { class: 'info-zeile' }, tx('eltern_frage', { a, b })), feld, knopf('OK', () => {
      if (Number(feld.value) !== a * b) { toast(tx('falsch')); return; }
      if (welcher === 'ki') { E.kiErlaubt = !kiAn(); kiErlauben(E.kiErlaubt); } else E.bilderAus = !E.bilderAus; speichereEinstellungen(E); neu(); }, 'blau'));
    // Bauauftrag 7: Eltern-Schalter für die KI (Text-Fragen und Live-Gespräch über Google)
    const kiAn = () => !!(E.kiErlaubt ?? CFG.ki?.elternStandard);
    inhalt.append(el('div', { class: 'h2' }, '🤖 ' + t('ki_eltern_titel')), el('div', { class: 'info-zeile', style: 'font-size:15px' }, t('ki_eltern_info')),
      el('div', { class: 'knopf-reihe' }, el('span', { class: 'info-zeile', id: 'ki-status' }, kiAn() ? '✅ ' + t('an') : '🚫 ' + t('aus')), knopf(tx('aendern'), () => { welcher = 'ki'; box.hidden = false; feld.focus(); }, '')));
    inhalt.append(el('div', { class: 'h2' }, tx('bilder_titel')), el('div', { class: 'info-zeile', style: 'font-size:15px' }, tx('bilder_info')),
      el('div', { class: 'knopf-reihe' }, el('span', { class: 'info-zeile', id: 'bilder-status' }, E.bilderAus ? '🚫 ' + t('aus') : '✅ ' + t('an')), knopf(tx('aendern'), () => { welcher = 'bilder'; box.hidden = false; feld.focus(); }, '')), box);
  };
}

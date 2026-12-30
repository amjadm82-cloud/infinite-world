// Bauauftrag 8, Nachtrag 3 (2+3): Telefon im Spiel wie ein echtes Handy.
// Kontakte: Adam, Ryan (nur zwischen /ryan/ und /adam/, keine Fremden, kein Text-Chat) und die Spiel-Polizei 555-POLIZEI
// (eine Fantasie-Nummer, keine echte Notrufnummer). Anrufe zwischen den Brüdern: echte Sprache über WebRTC (PeerJS),
// Klingelton, Annehmen/Ablehnen, Auflegen. Freihändig: das Mikrofon ist während des Gesprächs offen, kein Knopf nötig.
// Polizei-Anruf: die Polizei spricht mit Stimme, das Spiel hört freihändig zu (Pause bei Stille), Auflegen-Knopf.
import { getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, knopf } from './ui.js';
import { SFX, sprichRolle } from './sound.js';
import { hoere, kannHoeren } from './ki.js';
import { Handy } from './handy.js';
import { VERBOTEN8 } from './texte8b.js';

const T = {
  de: { app: 'Telefon', kontakte: 'Kontakte', polizei: 'Polizei', ruft_an: '{n} ruft an!', annehmen: 'Annehmen', ablehnen: 'Ablehnen', auflegen: 'Auflegen', waehlt: '{n} wird angerufen …',
    im_gespraech: 'Im Gespräch mit {n}', freihaendig: '🎤 Zum Reden den grünen Knopf drücken', nicht_online: '{n} ist gerade nicht online. Versuch es später nochmal!', nimmt_nicht_ab: '{n} nimmt gerade nicht ab.', abgelehnt: '{n} kann gerade nicht.', aufgelegt: 'Aufgelegt.', mikro: 'Bitte das Mikrofon erlauben, damit {n} dich hört.',
    nur_familie: 'Hier stehen nur deine Familie und die Spiel-Polizei.', spielnummer: 'Spiel-Nummer – kein echter Notruf',
    p_start: 'Hier ist die Spiel-Polizei, 555. Wie können wir dir helfen?', p_dieb: 'Danke für den Hinweis! Wir schicken sofort ein Polizeiauto vorbei. Bleib an einem sicheren Ort.', p_katze: 'Oh, eine Katze im Baum? Wir kommen mit einer Leiter und holen sie vorsichtig herunter!',
    p_weg: 'Kein Problem! Öffne die Karte auf deinem Handy, sie zeigt dir den Weg nach Hause.', p_hilfe: 'Wir helfen dir gern. Erzähl mir, was passiert ist.', p_test: 'Alles klar, danke für den Anruf! Im Spiel darfst du uns immer anrufen.', p_hallo: 'Hallo! Was können wir für dich tun?',
    p_tschuess: 'Gern geschehen! Tschüss und einen schönen Tag!', p_sonst: 'Okay, ich habe es aufgeschrieben. Gibt es noch etwas?', p_still: 'Ich höre dich gerade nicht. Sprich ruhig, ich warte.', p_weg_still: 'Ich höre dich nicht mehr. Ruf einfach wieder an! Tschüss.', p_nicht_erlaubt: 'Darüber reden wir hier nicht. Gibt es etwas anderes?' },
  en: { app: 'Phone', kontakte: 'Contacts', polizei: 'Police', ruft_an: '{n} is calling!', annehmen: 'Answer', ablehnen: 'Decline', auflegen: 'Hang up', waehlt: 'Calling {n} …',
    im_gespraech: 'Talking with {n}', freihaendig: '🎤 Press the green button to talk', nicht_online: '{n} is not online right now. Try again later!', nimmt_nicht_ab: '{n} is not answering.', abgelehnt: '{n} can’t talk right now.', aufgelegt: 'Call ended.', mikro: 'Please allow the microphone so {n} can hear you.',
    nur_familie: 'Only your family and the game police are here.', spielnummer: 'Game number – not a real emergency number',
    p_start: 'This is the game police, 555. How can we help you?', p_dieb: 'Thanks for telling us! We are sending a police car right away. Stay somewhere safe.', p_katze: 'A cat in a tree? We are coming with a ladder to bring it down gently!',
    p_weg: 'No problem! Open the map on your phone, it shows you the way home.', p_hilfe: 'We are happy to help. Tell me what happened.', p_test: 'Okay, thanks for calling! In the game you can always call us.', p_hallo: 'Hello! What can we do for you?',
    p_tschuess: 'You are welcome! Bye and have a nice day!', p_sonst: 'Okay, I wrote that down. Anything else?', p_still: 'I can’t hear you right now. Take your time, I’m waiting.', p_weg_still: 'I can’t hear you any more. Just call again! Bye.', p_nicht_erlaubt: 'We don’t talk about that here. Anything else?' },
  ar: { app: 'الهاتف', kontakte: 'جهات الاتصال', polizei: 'الشرطة', ruft_an: '{n} يتصل!', annehmen: 'ردّ', ablehnen: 'رفض', auflegen: 'إنهاء', waehlt: 'جارٍ الاتصال بـ {n} …',
    im_gespraech: 'تتحدث مع {n}', freihaendig: '🎤 اضغط الزر الأخضر للكلام', nicht_online: '{n} غير متصل الآن. حاول لاحقًا!', nimmt_nicht_ab: '{n} لا يرد الآن.', abgelehnt: '{n} لا يستطيع الآن.', aufgelegt: 'انتهت المكالمة.', mikro: 'اسمح بالميكروفون حتى يسمعك {n}.',
    nur_familie: 'هنا فقط عائلتك وشرطة اللعبة.', spielnummer: 'رقم لعبة – ليس رقم طوارئ حقيقيًا',
    p_start: 'هنا شرطة اللعبة، 555. كيف نساعدك؟', p_dieb: 'شكرًا على الإبلاغ! نرسل سيارة شرطة فورًا. ابقَ في مكان آمن.', p_katze: 'قطة على شجرة؟ سنأتي بسلّم وننزلها بلطف!',
    p_weg: 'لا مشكلة! افتح الخريطة في هاتفك، ستريك طريق البيت.', p_hilfe: 'يسعدنا أن نساعدك. أخبرني ماذا حدث.', p_test: 'حسنًا، شكرًا على الاتصال! في اللعبة يمكنك الاتصال بنا دائمًا.', p_hallo: 'مرحبًا! ماذا يمكننا أن نفعل لك؟',
    p_tschuess: 'على الرحب! مع السلامة ويومًا سعيدًا!', p_sonst: 'حسنًا، كتبت ذلك. هل هناك شيء آخر؟', p_still: 'لا أسمعك الآن. خذ وقتك، أنا أنتظر.', p_weg_still: 'لم أعد أسمعك. اتصل مرة أخرى! مع السلامة.', p_nicht_erlaubt: 'لا نتحدث عن ذلك هنا. هل هناك شيء آخر؟' }
};
const tx = (k, v = {}) => ((T[getLang()] || T.de)[k] || T.de[k] || k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
const STIMME = { pitch: 0.85, rate: 0.98 };
const NUMMER = { ryan: '555-RYAN', adam: '555-ADAM' };

// Klingelton und Freizeichen (auf dem Gerät erzeugt)
let ac = null; const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} return ac; };
function piep(f, start, dauer, vol = 0.15) { const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.type = 'sine'; const t0 = a.currentTime + start; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.02); g.gain.setValueAtTime(vol, t0 + dauer - 0.03); g.gain.linearRampToValueAtTime(0, t0 + dauer); o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dauer + 0.05); }
const KLINGEL = () => { [784, 988, 1175, 988, 784, 988].forEach((f, i) => piep(f, i * 0.16, 0.14, 0.2)); }; // fröhliche Melodie
const FREIZEICHEN = () => { piep(425, 0, 1.0, 0.12); };

export function telefon8Einbauen(Spiel, CFG, E) {
  const P = Spiel.prototype;
  CFG.ba8 = Object.assign({ telefon: true, telKlingelnSek: 40 }, CFG.ba8 || {});
  // Telefon-App im Handy
  const altOeffnen = Handy.prototype.oeffnen;
  Handy.prototype.oeffnen = function () { altOeffnen.call(this); const apps = document.querySelector('#panel .handy-apps'); if (apps && !$('h-telefon')) { const b = el('button', { class: 'handy-app', id: 'h-telefon', onclick: () => { SFX.klick(); this.g.telKontakte(); } }, el('span', { class: 'ic' }, '📞'), tx('app')); apps.prepend(b); } };

  P.telFamilie = function () { return CFG.spieler.spieler.filter(s => !s.gast && s.id !== this.sp.id && this.istRA() && ['ryan', 'adam'].includes(s.id)); };
  P.telKontakte = function () {
    const zeile = (ic, name, nr, f, id) => el('button', { class: 'tel-kontakt', id, onclick: () => { SFX.klick(); f(); } }, el('span', { class: 'tel-bild' }, ic), el('span', { class: 'tel-name' }, name, el('small', {}, nr)), el('span', { class: 'tel-hoerer' }, '📞'));
    const liste = [...this.telFamilie().map(s => zeile(s.id === 'adam' ? '🧒🏻' : '👦🏻', this.spielerName(s), NUMMER[s.id], () => this.telAnrufen(s), 'tel-' + s.id)),
      zeile('👮', tx('polizei'), '555-POLIZEI', () => this.telPolizei(), 'tel-polizei')];
    panel('📞 ' + tx('kontakte'), this.handy.rahmen(el('div', { class: 'tel-liste' }, ...liste), el('div', { class: 'info-zeile', style: 'font-size:13px;opacity:.7;margin-top:8px' }, tx('nur_familie') + ' ☎️ 555-POLIZEI = ' + tx('spielnummer'))));
  };

  // ---------- Verbindung (eigener PeerJS-Name nur fürs Telefon) ----------
  P.telRaum = function () { let r = CFG.spieler.raum; try { r = localStorage.getItem('iw-telraum') || r; } catch {} return r + '-tel'; };
  P.telStart = function () {
    if (!CFG.ba8.telefon || !this.istRA() || typeof window.Peer !== 'function' || !navigator.onLine) return;
    if (this.telPeer && !this.telPeer.destroyed) return;
    let peer; try { peer = new window.Peer(this.telRaum() + '-' + this.sp.id, { debug: 0 }); } catch { return; }
    this.telPeer = peer; this.telBereit = false;
    peer.on('open', () => { this.telBereit = true; });
    peer.on('connection', c => this.telDatenVerbindung(c));
    peer.on('call', c => this.telMedienAnnehmen(c));
    peer.on('error', e => { if (e?.type === 'peer-unavailable' && this.tel?.raus) this.telEnde('nicht_online'); if (e?.type === 'unavailable-id') { try { peer.destroy(); } catch {} this.telPeer = null; setTimeout(() => this.telStart(), 20000); } });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
  };
  const altW7Start = P.w7Start; P.w7Start = function (...a) { const r = altW7Start?.apply(this, a); setTimeout(() => this.telStart(), 2500); addEventListener('online', () => this.telStart()); return r; };

  P.telDatenVerbindung = function (c) {
    c.on('data', d => {
      if (!d || typeof d !== 'object') return; this.telLog?.('data ' + d.typ + ' tel=' + this.tel?.status); const von = CFG.spieler.spieler.find(s => s.id === d.von);
      if (d.typ === 'ring') { if (!von || !['ryan', 'adam'].includes(von.id) || this.tel) { try { c.send({ typ: 'ab' }); } catch {} return; } this.telEingehend(c, von); }
      else if (d.typ === 'an' && this.tel?.raus) this.telVerbunden(true);
      else if (d.typ === 'ab' && this.tel?.raus) this.telEnde('abgelehnt');
      else if (d.typ === 'auf' && this.tel) this.telEnde('aufgelegt', true);
    });
    c.on('close', () => { if (this.tel?.c === c && this.tel.status === 'gespraech') this.telEnde('aufgelegt', true); });
  };
  // Mikrofon holen (offen während des Gesprächs = freihändig)
  P.telMikro = async function () { try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { toast('🎙️ ' + tx('mikro', { n: this.tel?.name || '' }), 4000); return null; } };

  // Ausgehender Anruf
  P.telAnrufen = function (s) {
    if (this.tel) return; this.telStart(); const name = this.spielerName(s);
    this.tel = { raus: true, mit: s.id, name, status: 'waehlt', start: Date.now() }; this.rayanWachStop?.();
    this.telSchirm('📞 ' + tx('waehlt', { n: name }), [knopf('📵 ' + tx('auflegen'), () => this.telAuflegen(), 'rot tel-auf')]);
    this.tel.ton = setInterval(FREIZEICHEN, 3000); FREIZEICHEN();
    const los = () => {
      if (!this.tel || this.tel.status !== 'waehlt') return;
      if (!this.telBereit) { if (Date.now() - this.tel.start > 8000) return this.telEnde('nicht_online'); return setTimeout(los, 500); }
      const c = this.telPeer.connect(this.telRaum() + '-' + s.id, { reliable: true, metadata: { von: this.sp.id } }); this.tel.c = c; this.telDatenVerbindung(c);
      c.on('open', () => { try { c.send({ typ: 'ring', von: this.sp.id }); } catch {} });
    };
    los();
    this.tel.timeout = setTimeout(() => { if (this.tel?.status === 'waehlt') { try { this.tel.c?.send({ typ: 'auf' }); } catch {} this.telEnde('nimmt_nicht_ab'); } }, CFG.ba8.telKlingelnSek * 1000);
  };
  // Eingehender Anruf: Klingelton, Annehmen / Ablehnen
  P.telEingehend = function (c, von) {
    const name = this.spielerName(von); this.tel = { raus: false, mit: von.id, name, c, status: 'klingelt', start: Date.now() }; this.telKlingeltZahl = (this.telKlingeltZahl || 0) + 1;
    this.tel.ton = setInterval(KLINGEL, 1600); KLINGEL(); navigator.vibrate?.([300, 200, 300]);
    this.telSchirm('📲 ' + tx('ruft_an', { n: name }), [knopf('📞 ' + tx('annehmen'), () => this.telAnnehmen(), 'gruen tel-an'), knopf('📵 ' + tx('ablehnen'), () => { try { c.send({ typ: 'ab' }); } catch {} this.telEnde(null); }, 'rot tel-ab')], true);
    this.tel.timeout = setTimeout(() => { if (this.tel?.status === 'klingelt') this.telEnde(null); }, CFG.ba8.telKlingelnSek * 1000);
  };
  P.telAnnehmen = async function () {
    this.telLog?.('annehmen tel=' + this.tel?.status);
    if (!this.tel || this.tel.status !== 'klingelt') return; this.rayanWachStop?.();
    const tel = this.tel; const stream = await this.telMikro(); if (this.tel !== tel) { for (const tr of stream?.getTracks?.() || []) tr.stop(); return; }
    tel.stream = stream; try { tel.c.send({ typ: 'an' }); } catch {} this.telVerbunden(false);
  };
  P.telMedienAnnehmen = function (call) {
    if (!this.tel || call.metadata?.von !== this.tel.mit) { try { call.close(); } catch {} return; }
    this.tel.call = call; call.answer(this.tel.stream || undefined); call.on('stream', s => this.telHoeren(s));
  };
  P.telVerbunden = async function (ichRief) {
    const tel = this.tel; if (!tel) return; clearInterval(tel.ton); clearTimeout(tel.timeout); tel.status = 'gespraech'; tel.seit = Date.now(); this.telGespraeche = (this.telGespraeche || 0) + 1;
    this.telGespraechSchirm();
    if (ichRief) { tel.stream = await this.telMikro(); if (!this.tel || this.tel !== tel) return; try { const call = this.telPeer.call(this.telRaum() + '-' + tel.mit, tel.stream || new MediaStream(), { metadata: { von: this.sp.id } }); tel.call = call; call.on('stream', s => this.telHoeren(s)); } catch {} }
  };
  P.telHoeren = function (s) { const tel = this.tel; if (!tel) return; tel.audio?.remove(); const a = el('audio', { autoplay: true, id: 'tel-audio' }); a.srcObject = s; a.playsInline = true; document.body.append(a); a.play?.().catch(() => {}); tel.audio = a; tel.tonDa = true; };
  P.telGespraechSchirm = function () {
    const tel = this.tel; const uhr = el('div', { class: 'tel-uhr', id: 'tel-uhr' }, '00:00');
    this.telSchirm('🟢 ' + tx('im_gespraech', { n: tel.name }), [knopf('📵 ' + tx('auflegen'), () => this.telAuflegen(), 'rot tel-auf')], false, [uhr, el('div', { class: 'info-zeile' }, tx('freihaendig'))]);
    tel.uhr = setInterval(() => { const s = Math.floor((Date.now() - tel.seit) / 1000); const u = $('tel-uhr'); if (u) u.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500);
  };
  P.telSchirm = function (titel, knoepfe, klingelt = false, extra = []) {
    panel('📞 ' + tx('app'), this.handy.rahmen(el('div', { class: 'tel-schirm' + (klingelt ? ' klingelt' : ''), id: 'tel-schirm' }, el('div', { class: 'tel-bild gross' }, this.tel?.mit === 'polizei' ? '👮' : this.tel?.mit === 'adam' ? '🧒🏻' : '👦🏻'), el('div', { class: 'tel-titel', id: 'tel-titel' }, titel), ...extra, el('div', { class: 'knopf-reihe tel-knoepfe' }, ...knoepfe))), () => { if (this.tel && !this.telSchliesstSelbst) this.telAuflegen(); });
  };
  P.telAuflegen = function () { const tel = this.tel; if (!tel) return; try { tel.c?.send({ typ: 'auf' }); } catch {} this.telEnde('aufgelegt'); };
  P.telEnde = function (grund, vonAnderem) {
    const tel = this.tel; this.telLog?.('ende ' + grund + ' tel=' + tel?.status); if (!tel) return; this.tel = null; tel.aus = true;
    clearInterval(tel.ton); clearInterval(tel.uhr); clearTimeout(tel.timeout);
    try { tel.call?.close(); } catch {} setTimeout(() => { try { tel.c?.close(); } catch {} }, 400);
    for (const tr of tel.stream?.getTracks?.() || []) tr.stop(); tel.audio?.remove();
    this.telLetztes = { grund, vonAnderem: !!vonAnderem, mit: tel.mit };
    this.telSchliesstSelbst = true; schliessePanel(); this.telSchliesstSelbst = false;
    if (grund) toast('📞 ' + tx(grund, { n: tel.name }), 3500);
    this.telPolizeiAktiv = false;
  };

  // ---------- Spiel-Polizei 555-POLIZEI: freihändiges Gespräch ----------
  P.telPolizei = async function () {
    if (this.tel) return; this.rayanWachStop?.(); this.tel = { raus: true, mit: 'polizei', name: tx('polizei'), status: 'waehlt', start: Date.now() }; const tel = this.tel;
    this.telSchirm('📞 555-POLIZEI …', [knopf('📵 ' + tx('auflegen'), () => this.telAuflegen(), 'rot tel-auf')]);
    FREIZEICHEN(); await new Promise(r => setTimeout(r, 1500)); if (this.tel !== tel) return; FREIZEICHEN(); await new Promise(r => setTimeout(r, 1200)); if (this.tel !== tel) return;
    tel.status = 'gespraech'; tel.seit = Date.now(); this.telPolizeiAktiv = true; this.telPolizeiVerlauf = [];
    const pol = el('div', { class: 'info-zeile tuer-pol', id: 'tel-pol' }), du = el('div', { class: 'info-zeile tuer-du', id: 'tel-du' }), uhr = el('div', { class: 'tel-uhr', id: 'tel-uhr' }, '00:00');
    this.telSchirm('🟢 555-POLIZEI', [knopf('📵 ' + tx('auflegen'), () => this.telAuflegen(), 'rot tel-auf')], false, [uhr, el('div', { class: 'info-zeile' }, tx('freihaendig')), pol, du]);
    tel.uhr = setInterval(() => { const s = Math.floor((Date.now() - tel.seit) / 1000); const u = $('tel-uhr'); if (u) u.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500);
    const sagt = async k => { if (this.tel !== tel) return; const s = tx(k); pol.textContent = '👮 ' + s; this.telPolizeiVerlauf.push({ wer: 'polizei', k }); await sprichRolle(s, STIMME, getLang()); };
    await sagt('p_start'); let still = 0;
    // Bauauftrag 11: kein Dauer-Zuhören mehr – das Kind drückt 🎤 (oder tippt eine Antwort). Nach 60 s ohne Drücken legt die Polizei freundlich auf.
    const warteMic = () => new Promise(res => { const zeile = el('div', { class: 'knopf-reihe', id: 'tel-mic-reihe' }); let fertig = false; const done = x => { if (fertig) return; fertig = true; clearTimeout(uhr2); zeile.remove(); res(x); };
      const uhr2 = setTimeout(() => done(null), 60000);
      if (kannHoeren()) { const m = knopf('🎤 ' + ({ de: 'Drücken und sprechen', en: 'Press and speak', ar: 'اضغط وتكلم' }[getLang()] || ''), async () => { if (m.classList.contains('hoert')) return; m.classList.add('hoert'); const x = await hoere(z => { du.textContent = '🗣️ ' + z; }); m.classList.remove('hoert'); done(x || ''); }, 'gruen gross-mic'); m.id = 'tel-mic'; zeile.append(m); }
      for (const [k, w] of [['🦹', 'dieb'], ['🐱', 'katze']]) zeile.append(knopf(k, () => done(w), 'blau'));
      du.after(zeile); });
    while (this.tel === tel) {
      let x = await warteMic(); if (x === null) { if (this.tel === tel) { await sagt('p_weg_still'); this.telEnde(null); } break; }
      if (this.tel !== tel) break; x = (x || '').trim();
      if (!x) { still++; if (still === 2) await sagt('p_still'); if (still >= 4) { await sagt('p_weg_still'); this.telEnde(null); break; } continue; }
      still = 0; du.textContent = '🗣️ ' + x; this.telPolizeiVerlauf.push({ wer: 'kind', text: x }); const l = x.toLowerCase();
      const k = VERBOTEN8.some(w => l.includes(w)) ? 'p_nicht_erlaubt' : /dieb|räuber|raeuber|klau|thief|robber|steal|لص|حرامي|سرق/.test(l) ? 'p_dieb' : /katze|baum|cat|tree|قطة|شجرة/.test(l) ? 'p_katze'
        : /verlaufen|weg nach|lost|way home|تائه|الطريق/.test(l) ? 'p_weg' : /tschüss|tschuess|danke|bye|thank|مع السلامة|شكرا|شكرًا/.test(l) ? 'p_tschuess' : /hilfe|help|مساعدة|ساعد/.test(l) ? 'p_hilfe'
        : /test|nur so|spass|spaß|just|joke|fun|مزح/.test(l) ? 'p_test' : /^(hallo|hi|hey|hello|مرحبا|أهلا)/.test(l) ? 'p_hallo' : 'p_sonst';
      await sagt(k); if (k === 'p_dieb') this.telPolizeiAuto?.();
      if (k === 'p_tschuess') { await new Promise(r => setTimeout(r, 600)); if (this.tel === tel) this.telEnde('aufgelegt'); break; }
    }
  };
  // Nach «Dieb gesehen»: kurz Sirene in der Stadt
  P.telPolizeiAuto = function () { try { SFX.sirene?.(); } catch {} this.telPolizeiEinsatz = (this.telPolizeiEinsatz || 0) + 1; };
}

// Rayan als echte KI: freie Fragen per Mikrofon oder Tastatur, Antwort mit Stimme.
// Nur wenn ein Elternteil in den Einstellungen einen Schlüssel eingetragen hat UND Internet da ist.
// Der Schlüssel bleibt nur auf diesem Gerät (localStorage) und steht nie in der Webseite.
import { getLang } from './i18n.js';
import { spielePCM } from './sound.js';
import { istGesperrt } from './kifilter.js';

const KEY = 'iw-ki-schluessel', HOST = 'https://generativelanguage.googleapis.com/v1beta/models/';
const SPRACHE = { de: 'Deutsch (Schweizer Schreibweise, kein ß)', en: 'English', ar: 'العربية (Arabisch, einfaches Hocharabisch für Kinder)' };
const ERKENNUNG = { de: 'de-CH', en: 'en-US', ar: 'ar-SA' };
let verlauf = [], cfg = { modelle: ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest'], stimmModelle: ['gemini-2.5-flash-preview-tts'], stimme: 'Puck' }, orteText = '';

export function kiEinrichten(c, orte) { if (c) cfg = { ...cfg, ...c }; orteText = orte.map(o => `${o.id}: ${o.name}`).join(', '); }
// Normalfall: Vermittler (Schlüssel geheim bei Cloudflare). Nur falls keiner eingerichtet ist: Schlüssel auf dem Gerät.
export const kiGeraeteSchluessel = (neu) => { try { if (neu !== undefined) { neu ? localStorage.setItem(KEY, neu.trim()) : localStorage.removeItem(KEY); } return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const kiSchluessel = () => kiGeraeteSchluessel();
export const kiVermittler = () => (cfg.vermittler || '').replace(/\/$/, '');
let stufe = 'gratis'; export const kiStufe = (s) => { stufe = s || 'gratis'; }; // Bauauftrag 7: gratis (Test) / bezahlt (Store)
// Bauauftrag 7: Eltern-Schalter – die KI antwortet nur, wenn ein Elternteil sie in den Einstellungen erlaubt hat
let erlaubt = true; export const kiErlauben = (v) => { erlaubt = !!v; }; export const kiErlaubt = () => erlaubt;
export const kiBereit = () => erlaubt && !!(kiVermittler() || kiSchluessel()) && navigator.onLine !== false;
export const kannHoeren = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export { ERKENNUNG };
// Bauauftrag 6: Das Mikrofon teilen. «Rayan rufen» hört im Hintergrund; wer sonst hört, nimmt es kurz weg.
export const MIKRO = { belegt: 0, wach: null };
export function mikroNehmen() { MIKRO.belegt++; const lief = !!MIKRO.wach?.laeuft?.(); MIKRO.wach?.stop?.(); return lief; }
export function mikroFrei() { MIKRO.belegt = Math.max(0, MIKRO.belegt - 1); }

// Bauauftrag 11: Anbieter. Standard = Azure OpenAI (gpt-realtime-mini) über den Vermittler. Gemini nur noch als Test-Option der Eltern.
let anbieter = 'gemini'; export const kiAnbieterSetzen = (a) => { anbieter = a || 'gemini'; };
export const kiGeminiTest = (neu) => { try { if (neu !== undefined) neu ? localStorage.setItem('iw-ki-test-gemini', '1') : localStorage.removeItem('iw-ki-test-gemini'); return localStorage.getItem('iw-ki-test-gemini') === '1'; } catch { return false; } };
export const kiAnbieter = () => (anbieter === 'azure' && !kiGeminiTest()) ? 'azure' : 'gemini';
async function rufeAzure(body) {
  const v = kiVermittler(); if (!v) throw new Error('kein Vermittler');
  const system = (body.systemInstruction?.parts || []).map(p => p.text || '').join('\n');
  const verlauf = (body.contents || []).map(c => ({ rolle: c.role === 'model' ? 'model' : 'user', text: (c.parts || []).map(p => p.text || '').join(' ') }));
  const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), 20000);
  try { const r = await fetch(`${v}/azure/text`, { method: 'POST', signal: ab.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ system, verlauf, sprache: getLang() }) });
    if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(uhr); }
}
let azureKaputt = false; export const kiLetzterFehler = { art: null };
async function rufe(modelle, body) {
  // 12.6: Ist der Azure-Weg des Vermittlers nicht da (alte Version → 404) oder gestört, wird automatisch der zweite Weg genommen
  if (kiAnbieter() === 'azure' && !azureKaputt) { try { return await rufeAzure(body); } catch (e) { kiLetzterFehler.art = 'azure:' + (e?.message || e); if (/HTTP 404|HTTP 405/.test(String(e?.message))) azureKaputt = true; } }
  let fehler;
  for (const m of modelle) {
    try {
      // Mit Vermittler (empfohlen): kein Schlüssel im Spiel. Sonst direkt mit einem Schlüssel.
      const v = kiVermittler(), eigen = kiSchluessel(), ueber = v && !eigen;
      // nach 15 s aufgeben (schwaches WLAN auf dem Tablet) – dann antwortet Rayan mit festen Sätzen
      const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), 15000);
      const r = await fetch(ueber ? `${v}/modell/${m}?stufe=${encodeURIComponent(stufe)}` : HOST + m + ':generateContent', { method: 'POST', signal: ab.signal, headers: ueber ? { 'content-type': 'application/json' } : { 'content-type': 'application/json', 'x-goog-api-key': eigen }, body: JSON.stringify(body) }).finally(() => clearTimeout(uhr));
      if (r.ok) return await r.json();
      fehler = new Error('HTTP ' + r.status); if (r.status === 401 || r.status === 403) break; // 400/404/429/5xx: nächstes Modell probieren
    } catch (e) { fehler = e; }
  }
  kiLetzterFehler.art = String(fehler?.message || 'keine Antwort'); throw fehler || new Error('keine Antwort');
}

// Frage stellen → { text, ziel } (ziel = id eines Ortes, wenn das Kind dorthin will)
export async function kiFrage(frage, spieler) {
  const lang = getLang();
  const system = `Du bist Rayan, ein fröhlicher, geduldiger Helfer im Kinderspiel «Infinite World» (eine 3D-Stadt Basel mit Läden, Bank, Autos, GPS). Du sprichst mit ${spieler}, einem Kind.
Antworte IMMER auf ${SPRACHE[lang]}, egal in welcher Sprache gefragt wird. Höchstens 3 kurze, einfache Sätze. Freundlich, lustig, ermutigend.
Keine Gewalt, keine Waffen, nichts Gruseliges, keine Werbung. Frage nie nach Adresse, Telefonnummer, Schule oder anderen persönlichen Daten. Nenne nie den Namen einer Firma oder eines KI-Anbieters; du bist einfach Rayan.
Spielwissen: Münzen auf der Strasse sammeln; Bank: Geld einzahlen, nach 1 Minute wird es mehr (16→50, 50→100, 100→1000, 1000→1 Million, sonst doppelt); Wunsch-Mikrofon kostet 1000; GPS zeigt den Weg und kann beamen; Autopilot im Auto; Knopf «Befreien», wenn man feststeckt; eigenes Haus wird Villa und Schloss. Regeln (Bauauftrag 3): kein Tempolimit; im Supermarkt an der Kasse bezahlen, sonst Gefängnis; Gefängnis dauert 3 Minuten, man kann jederzeit leise hinausschleichen; im Polizeiposten nicht rennen, leise darf man einen Gefangenen befreien; der Satz «Ihr habt den Falschen!» hilft; roter Knopf ✕ = mit der Polizei streiten (beim Chef, Plan 1 Sicherheitskamera, Plan 2 Nachrichten-Video); Spiel-Handy «Sternfon» mit Kamera, Video und Klick-TV; Bank zahlt nach 1 Minute direkt in den Geldbeutel.
Orte im Spiel: ${orteText}.
Wenn das Kind zu einem dieser Orte gehen oder fahren will, schreibe ganz am Ende [ZIEL:id] mit der passenden id.`;
  verlauf.push({ role: 'user', parts: [{ text: frage }] }); verlauf = verlauf.slice(-10);
  const j = await rufe(cfg.modelle, { systemInstruction: { parts: [{ text: system }] }, contents: verlauf, generationConfig: { temperature: 0.7, maxOutputTokens: 300 } });
  let text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!text) throw new Error('leer');
  // eigener Kinder-Filter: Frage oder Antwort mit gesperrtem Thema → feste, freundliche Antwort
  if (istGesperrt(frage) || istGesperrt(text)) { verlauf.pop(); const e = new Error('filter'); e.filter = true; throw e; }
  verlauf.push({ role: 'model', parts: [{ text }] });
  const m = text.match(/\[ZIEL:([a-z_0-9]+)\]/i); text = text.replace(/\[ZIEL:[^\]]*\]/gi, '').trim();
  return { text, ziel: m ? m[1] : null };
}

// Natürliche KI-Stimme; gibt false zurück, wenn es nicht klappt (dann spricht das Gerät)
export async function kiSprich(text) {
  if (kiAnbieter() === 'azure') return false; // Stimme: Gerät (Azure-Ton kommt nur im Live-Gespräch)
  try {
    const j = await rufe(cfg.stimmModelle, { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.stimme } } } } });
    const d = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData; if (!d) return false;
    const rate = +(/rate=(\d+)/.exec(d.mimeType || '')?.[1] || 24000);
    return spielePCM(d.data, rate);
  } catch { return false; }
}

// Zuhören (Spracherkennung des Geräts) → erkannter Text oder ''
// Bauauftrag 10 (B1): nur klare, nahe Sprache. HOER merkt sich Sicherheit (confidence), Lautstärke und ob es «zu leise/weit weg» war.
// opts.halten = Knopf: nur solange er gedrückt ist, wird zugehört (Drücken-zum-Sprechen). opts.pegel: Lautstärke-Schwelle mit Rauschfilter.
export const HOER = { fehler: null, melde: null, frage: null, zuhoeren: false, blockiert: false, sicher: null, pegel: null, leise: false, woerter: 0, schwelle: 0.012, pegelAn: !/iP(hone|ad|od)|Macintosh.*Mobile|Android/.test(navigator.userAgent) && !window.Capacitor?.isNativePlatform?.() && !('ontouchend' in document && /Mac/.test(navigator.platform)) };
async function pegelStart() {
  if (!HOER.pegelAn || !navigator.mediaDevices?.getUserMedia) return null;
  try {
    const gp = navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: false } });
    const st = await Promise.race([gp, new Promise(r => setTimeout(() => r(null), 1500))]);
    if (!st) { gp.then(x => x.getTracks().forEach(t => t.stop())).catch(() => {}); return null; }
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); const an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(st).connect(an);
    const buf = new Float32Array(an.fftSize); let max = 0; const iv = setInterval(() => { an.getFloatTimeDomainData(buf); let q = 0; for (const v of buf) q += v * v; max = Math.max(max, Math.sqrt(q / buf.length)); }, 60);
    return () => { clearInterval(iv); try { st.getTracks().forEach(t => t.stop()); ctx.close(); } catch {} return max; };
  } catch { return null; }
}
// Bauauftrag 11: Mikrofon NUR auf Knopfdruck. Jedes Zuhören braucht ein Antippen kurz davor (sonst «ding ding»-Schleifen auf dem iPad).
let letzteGeste = 0; const geste = () => { letzteGeste = Date.now(); };
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'click', 'keydown', 'touchend']) window.addEventListener(ev, geste, true);
export const MIKRO_KNOPF = { fenster: 2500, blockiert: 0 };
export const mikroDurchKnopf = () => Date.now() - letzteGeste < MIKRO_KNOPF.fenster;
// Bauauftrag 12 (A, Adam): EINMAL antippen statt halten. Rayan fragt «Was möchtest du?», dann hört das Mikrofon zu und hört
// bei einer Sprechpause von selbst auf (oder beim zweiten Antippen desselben Knopfs). Geht es nicht (Berechtigung, Internet,
// kein Mikrofon), kommt eine kindgerechte Meldung statt eines stillen Abbruchs (HOER.melde, vom Spiel gesetzt).
const MELDUNG = {
  erlaubnis: { de: 'Ich darf das Mikrofon nicht benutzen. Bitte frag Mama oder Papa, ob sie das Mikrofon erlauben.', en: 'I am not allowed to use the microphone. Please ask Mum or Dad to allow the microphone.', ar: 'لا يُسمح لي باستخدام الميكروفون. اطلب من ماما أو بابا أن يسمحوا بالميكروفون.' },
  internet: { de: 'Ich kann gerade nicht zuhören, weil das Internet fehlt. Du kannst auch tippen.', en: 'I cannot listen right now because there is no internet. You can also type.', ar: 'لا أستطيع الاستماع الآن لأنه لا يوجد إنترنت. يمكنك الكتابة أيضاً.' },
  kein_mikro: { de: 'Ich finde kein Mikrofon. Ist es vielleicht ausgeschaltet?', en: 'I cannot find a microphone. Is it switched off?', ar: 'لا أجد ميكروفوناً. هل هو مطفأ؟' },
  kein_hoeren: { de: 'Dieses Gerät kann leider nicht zuhören. Du kannst den Wunsch tippen.', en: 'Sorry, this device cannot listen. You can type your wish.', ar: 'للأسف هذا الجهاز لا يستطيع الاستماع. يمكنك كتابة أمنيتك.' },
  nichts: { de: 'Ich habe nichts gehört. Tippe nochmal auf das Mikrofon und sprich laut.', en: 'I did not hear anything. Tap the microphone again and speak loudly.', ar: 'لم أسمع شيئاً. اضغط على الميكروفون مرة أخرى وتكلم بصوت عالٍ.' },
  besetzt: { de: 'Das Mikrofon ist gerade besetzt. Tippe gleich nochmal.', en: 'The microphone is busy right now. Tap again in a moment.', ar: 'الميكروفون مشغول الآن. اضغط مرة أخرى بعد قليل.' }
};
export const mikroMeldung = (art) => (MELDUNG[art] || MELDUNG.besetzt)[getLang()] || MELDUNG[art]?.de || '';
const FEHLER_ART = { 'not-allowed': 'erlaubnis', 'service-not-allowed': 'erlaubnis', network: 'internet', 'audio-capture': 'kein_mikro' };
const NATIV = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();
// 12.2: In der App liefert die Spracherkennung des Geräts das Gesagte erst am Schluss → längere Grenzen (vorher nach 7 s abgeschnitten)
export const MIKRO_TIPP = { pauseMs: 2300, maxMs: NATIV ? 20000 : 12000, ohneSpracheMs: NATIV ? 15000 : 8000 };
// Zweites Antippen desselben Knopfs beendet das Zuhören (kein neues Zuhören, kein «ding ding»)
let AKTIV = null, letzterKnopf = null;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', e => { letzterKnopf = e.target?.closest?.('button') || null; if (AKTIV && letzterKnopf && letzterKnopf === AKTIV.knopf) { e.preventDefault(); e.stopImmediatePropagation(); AKTIV.stop(); AKTIV.schlucken = Date.now(); } }, true);
  window.addEventListener('click', e => { const k = e.target?.closest?.('button'); if (!k) return; if (AKTIV?.knopf === k || (HOER.geschluckt && Date.now() - HOER.geschluckt < 900 && HOER.geschlucktKnopf === k)) { e.preventDefault(); e.stopImmediatePropagation(); if (AKTIV?.knopf === k) AKTIV.stop(); } }, true);
}
export function hoere(onZwischen, sprachCode, alternativen = 1, opts = {}) {
  return new Promise(res => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    HOER.fehler = null;
    if (!SR) { HOER.fehler = 'kein_hoeren'; HOER.melde?.(mikroMeldung('kein_hoeren'), 'kein_hoeren'); return res(''); }
    if (!opts.auto && !mikroDurchKnopf()) { MIKRO_KNOPF.blockiert++; HOER.blockiert = true; return res(''); }
    HOER.blockiert = false;
    if (AKTIV) { try { AKTIV.stop(); } catch {} }   // nie zwei Mikrofone gleichzeitig
    const r = new SR(); r.lang = sprachCode || ERKENNUNG[getLang()]; r.interimResults = true; r.continuous = false; r.maxAlternatives = alternativen; let fertig = '', ende = false, sicher = null, pegelStop = null, gestartet = false, pauseUhr = null, maxUhr = null, stumm = null;
    HOER.sicher = null; HOER.pegel = null; HOER.leise = false; HOER.woerter = 0; HOER.zuhoeren = false; HOER.zwischen = '';
    const stoppen = () => { try { r.stop(); } catch {} if (!gestartet) schluss(); };
    const knopf = opts.knopf || letzterKnopf; const ich = { knopf, stop: stoppen }; AKTIV = ich; knopf?.classList?.add('mikro-an');
    r.onresult = e => { let s = ''; for (const x of e.results) s += x[0].transcript; fertig = s; const c = [...e.results].map(x => x[0].confidence).filter(c => c > 0); if (c.length) sicher = Math.min(...c);
      if (alternativen > 1) fertig = [...e.results].map(x => [...x].map(a => a.transcript)).flat().join('|'); onZwischen?.(s);
      // Sprechpause: kommt eine Weile nichts Neues mehr, ist das Kind fertig
      clearTimeout(stumm); clearTimeout(pauseUhr); pauseUhr = setTimeout(stoppen, MIKRO_TIPP.pauseMs);
      if ([...e.results].some(x => x.isFinal) && !opts.halten) { clearTimeout(pauseUhr); pauseUhr = setTimeout(stoppen, 900); } HOER.zwischen = s; };
    const schluss = () => { if (ende) return; ende = true; clearTimeout(pauseUhr); clearTimeout(maxUhr); clearTimeout(stumm); if (AKTIV === ich) { AKTIV = null; HOER.geschluckt = Date.now(); HOER.geschlucktKnopf = knopf; } knopf?.classList?.remove('mikro-an'); HOER.zuhoeren = false; mikroFrei(); const pg = pegelStop ? pegelStop() : null;
      HOER.sicher = sicher; HOER.pegel = pg; HOER.woerter = (fertig.split('|')[0] || '').trim().split(/\s+/).filter(Boolean).length;
      // Lautstärke-Schwelle: nur leise Hintergrund-Stimmen (weit weg) → nichts gehört
      if (pg !== null && pg < HOER.schwelle && fertig) { HOER.leise = true; fertig = ''; }
      if (HOER.fehler && FEHLER_ART[HOER.fehler] && !fertig) { const art = FEHLER_ART[HOER.fehler]; HOER.melde?.(mikroMeldung(art), art); }
      else if (!fertig && opts.frage && !HOER.leise) HOER.melde?.(mikroMeldung('nichts'), 'nichts');   // nie still: «nichts gehört»
      else if (fertig && opts.frage) HOER.gehoert?.(fertig.split('|')[0]);                            // zeigen, was verstanden wurde
      HOER.zuletzt = (fertig.split('|')[0] || '').trim(); HOER.zuletztZeit = Date.now(); HOER.zwischen = '';
      res(fertig.trim()); };
    r.onerror = (e) => { HOER.fehler = e?.error || 'fehler'; schluss(); }; r.onend = schluss; r.onstart = () => { gestartet = true; HOER.zuhoeren = true; };
    const warten = mikroNehmen() ? 250 : 0;
    if (opts.halten) { const los = () => { try { r.stop(); } catch {} }; for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) opts.halten.addEventListener(ev, los, { once: true }); }
    setTimeout(async () => {
      // «Was möchtest du?» – erst fragen, dann zuhören (sonst hört das Mikrofon die eigene Frage)
      if (opts.frage && HOER.frage) { try { await HOER.frage(); } catch {} }
      if (ende) return;
      if (opts.pegel !== false) pegelStop = await pegelStart();
      try { r.start(); gestartet = gestartet || !r.onstart; } catch { HOER.fehler = 'besetzt'; HOER.melde?.(mikroMeldung('besetzt'), 'besetzt'); schluss(); return; }
      const uhren = () => { clearTimeout(stumm); clearTimeout(maxUhr); stumm = setTimeout(stoppen, MIKRO_TIPP.ohneSpracheMs); maxUhr = setTimeout(stoppen, opts.halten ? 20000 : MIKRO_TIPP.maxMs); };
      uhren(); const altStart = r.onstart; r.onstart = () => { altStart?.(); uhren(); };   // Grenzen zählen ab dem echten Start (Erlaubnis-Abfrage zählt nicht)
    }, warten);
  });
}
// Mikrofon-Knopf: EINMAL antippen = Rayan fragt, dann zuhören bis zur Sprechpause. Nochmals antippen = fertig.
// (Früher «gedrückt halten» – ein kurzes Antippen startete und stoppte sofort: nur «ding ding», kein Zuhören.)
export function haltenKnopf(knopfEl, start) {
  const frage = knopfEl.dataset?.ohneFrage === undefined;
  const lbl = { de: 'Antippen und sprechen', en: 'Tap and speak', ar: 'اضغط مرة وتكلّم' }[getLang()];
  for (const s of knopfEl.querySelectorAll?.('span') || []) if (/halten|Hold|مطول/.test(s.textContent)) s.textContent = lbl;
  if (/halten|Hold|مطول/.test(knopfEl.title || '')) knopfEl.title = lbl;
  knopfEl.addEventListener('click', e => { e.preventDefault(); start({ frage, knopf: knopfEl }); });
}

// Eine Rolle spielen (z. B. Polizei-Chef im Film «Streit mit der Polizei»). Kurz, kindgerecht, in der Spielsprache.
let rollenVerlauf = [];
export function kiRolleNeu() { rollenVerlauf = []; }
export async function kiRolle(rolle, frage, spieler) {
  const lang = getLang();
  const system = `Du spielst in einem Kinderspiel ${rolle}. Du sprichst mit ${spieler}, einem Kind, das mit der Polizei streitet, weil es meint, ungerecht behandelt worden zu sein.
Antworte IMMER auf ${SPRACHE[lang]}. Höchstens 2 kurze, einfache Sätze. Freundlich, ruhig, ein bisschen streng, aber nie gemein. Keine Gewalt, keine Waffen, nichts Gruseliges.
Frage nach Beweisen und am Ende, welchen Plan das Kind zeigen will. Frage nie nach persönlichen Daten. Nenne nie einen KI-Anbieter.`;
  rollenVerlauf.push({ role: 'user', parts: [{ text: frage }] }); rollenVerlauf = rollenVerlauf.slice(-8);
  const j = await rufe(cfg.modelle, { systemInstruction: { parts: [{ text: system }] }, contents: rollenVerlauf, generationConfig: { temperature: 0.8, maxOutputTokens: 160 } });
  const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim(); if (!text) throw new Error('leer');
  rollenVerlauf.push({ role: 'model', parts: [{ text }] }); return text;
}

// Bauauftrag 10: sprechende Leute in der Stadt – sichere Kinder-KI. Kurze Antworten, nur Spielthemen, nie persönliche Daten.
export async function kiLeute(person, verlauf, frage, kind, merk) {
  const lang = getLang();
  const system = `Du bist ${person.name}, ${person.rolle}, eine freundliche Figur in einem Kinderspiel (Infinite World). Du sprichst mit ${kind}, einem Kind ab 6 Jahren.
Antworte IMMER auf ${SPRACHE[lang]}. Höchstens 2 kurze, einfache Sätze. Fröhlich, lieb, lustig. Keine Gewalt, keine Waffen, nichts Gruseliges, keine echten Marken oder echten Personen.
Frage NIE nach persönlichen Daten (Nachname, Adresse, Schule, Telefon, Passwort, Fotos) und sage dem Kind, dass man so etwas nie verrät, wenn es so etwas erzählt.
Wenn das Kind etwas Gemeines oder Gefährliches will, lenke freundlich auf ein lustiges Spiel-Thema um. Nenne nie einen KI-Anbieter. Du weisst über das Kind: ${merk || 'noch nichts'}.`;
  const inhalt = [...verlauf.slice(-8), { role: 'user', parts: [{ text: frage }] }];
  const j = await rufe(cfg.modelle, { systemInstruction: { parts: [{ text: system }] }, contents: inhalt, generationConfig: { temperature: 0.8, maxOutputTokens: 120 } });
  const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim(); if (!text) throw new Error('leer'); return text;
}

// Rayan-Vermittler (Cloudflare Worker).
// Leitet Rayans Fragen aus dem Spiel an die KI weiter. Die Schlüssel liegen NUR hier als geheime Variablen
// (GEMINI_KEY = Gratis-Stufe zum Testen, GEMINI_KEY_BEZAHLT = bezahlte Stufe für den Store) und erscheinen nie in der Webseite.
// Einrichtung: siehe LIESMICH.md in diesem Ordner.
//
// Zwei Wege:
//  POST /modell/<gemini-modell>   Text-Fragen (wie bisher). Der Vermittler setzt selbst die strengsten Sicherheitsfilter
//                                 und stellt den festen Kinder-Text an den Anfang.
//  GET  /live?stufe=&modell=&sprache=   (WebSocket) Natürliches Live-Gespräch (Gemini Live API). Der Vermittler schickt die
//                                 Einrichtung selbst (fester Kinder-Text, Stimme), lässt vom Spiel nur Ton/Text durch,
//                                 prüft jede Antwort mit dem Wortfilter und schneidet nach LIVE_MINUTEN ab.
const ERLAUBT = ['https://amjadm82-cloud.github.io', 'capacitor://localhost', 'https://localhost', 'http://localhost'];  // Spiel im Browser + App
const MODELL = /^gemini-[a-z0-9.\-]+$/;                  // nur KI-Modelle, nichts anderes
const LIVE_MINUTEN = 5;                                  // ein Gespräch dauert höchstens so lange (Kosten, Pausen)
const LIVE_HOST = 'https://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

// Fester Text – das Spiel kann ihn nicht ändern.
const KIND = {
  de: 'Du bist Rayan, du sprichst mit Kindern von 4–10 Jahren, kurz, freundlich, nichts Gruseliges, nichts für Erwachsene. Antworte auf Deutsch (Schweizer Schreibweise, kein ß), höchstens 2–3 kurze Sätze.',
  en: 'You are Rayan, you talk with children aged 4–10, short, friendly, nothing scary, nothing for adults. Answer in English, at most 2–3 short sentences.',
  ar: 'أنت ريان، تتحدث مع أطفال من 4 إلى 10 سنوات، باختصار وبلطف، لا شيء مخيف، لا شيء للكبار. أجب بالعربية الفصحى البسيطة، جملتان أو ثلاث قصيرة على الأكثر.'
};
const REGELN = 'Keine Gewalt, keine Waffen, niemand wird verletzt, nichts über Tod, Krieg, Drogen, Alkohol, Liebe/Sex, Horror oder Unfälle. Keine echten Marken, keine Werbung. Frage nie nach Name, Adresse, Telefonnummer, Schule, Fotos oder anderen persönlichen Daten und sage nie, dass das Kind sich mit Fremden treffen soll. Bei solchen Themen wechsle freundlich zu etwas Schönem im Spiel. Nenne nie eine Firma oder einen KI-Anbieter; du bist einfach Rayan, ein Helfer im Kinderspiel «Infinite World».';
const SICHER = ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT'].map(category => ({ category, threshold: 'BLOCK_LOW_AND_ABOVE' }));
// Eigener Wortfilter (zusätzlich zu Googles Filter). GLEICHE Liste wie src/kifilter.js (der Test prüft das).
const FILTER_WOERTER = [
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
const FILTER = new RegExp(`(^|[^\\p{L}])(${bauen(FILTER_WOERTER)})`, 'iu');
const SPERRE = { test: (t) => FILTER.test(String(t || '').normalize('NFC')) };

const cors = (herkunft) => ({ 'Access-Control-Allow-Origin': ERLAUBT.includes(herkunft) ? herkunft : ERLAUBT[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' });
const schluessel = (env, stufe) => (stufe === 'bezahlt' && env.GEMINI_KEY_BEZAHLT) || env.GEMINI_KEY;

export default {
  async fetch(req, env) {
    const herkunft = req.headers.get('Origin') || '', h = cors(herkunft), url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (!ERLAUBT.includes(herkunft)) return new Response('nicht erlaubt', { status: 403, headers: h });
    if (url.pathname === '/live') return live(req, env, url);
    if (req.method !== 'POST') return new Response('nicht erlaubt', { status: 403, headers: h });
    const m = url.pathname.match(/^\/modell\/([^/]+)$/);
    if (!m || !MODELL.test(m[1])) return new Response('unbekannt', { status: 404, headers: h });
    const key = schluessel(env, url.searchParams.get('stufe') || env.STUFE); if (!key) return new Response('Schlüssel fehlt', { status: 500, headers: h });
    const text = await req.text(); if (text.length > 20000) return new Response('zu gross', { status: 413, headers: h });
    let body; try { body = JSON.parse(text); } catch { return new Response('kaputt', { status: 400, headers: h }); }
    // strengste Filter erzwingen; bei Text-Antworten den festen Kinder-Text voranstellen (Stimm-Modelle bekommen keinen)
    body.safetySettings = SICHER;
    if (!/tts/.test(m[1])) { const alt = body.systemInstruction?.parts?.map(p => p.text || '').join('\n') || ''; body.systemInstruction = { parts: [{ text: KIND.de + ' ' + REGELN + '\n\n' + alt }] }; }
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m[1]}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    if (!r.ok || /tts/.test(m[1])) return new Response(r.body, { status: r.status, headers: { ...h, 'content-type': 'application/json' } });
    // Antwort mit dem eigenen Wortfilter prüfen
    const j = await r.json(); const antwort = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(' ');
    if (SPERRE.test(antwort)) return new Response(JSON.stringify({ gefiltert: true, candidates: [] }), { status: 200, headers: { ...h, 'content-type': 'application/json' } });
    return new Response(JSON.stringify(j), { status: 200, headers: { ...h, 'content-type': 'application/json' } });
  }
};

async function live(req, env, url) {
  if (req.headers.get('Upgrade') !== 'websocket') return new Response('nur WebSocket', { status: 426 });
  const sprache = ['de', 'en', 'ar'].includes(url.searchParams.get('sprache')) ? url.searchParams.get('sprache') : 'de';
  const modell = MODELL.test(url.searchParams.get('modell') || '') ? url.searchParams.get('modell') : (env.LIVE_MODELL || 'gemini-live-2.5-flash-preview');
  const key = schluessel(env, url.searchParams.get('stufe') || env.STUFE); if (!key) return new Response('Schlüssel fehlt', { status: 500 });
  const oben = await fetch(LIVE_HOST + '?key=' + encodeURIComponent(key), { headers: { Upgrade: 'websocket' } });
  const g = oben.webSocket; if (!g) return new Response('KI nicht erreichbar', { status: 502 });
  g.accept();
  const [kunde, server] = Object.values(new WebSocketPair()); server.accept();
  const sende = (o) => { try { server.send(JSON.stringify(o)); } catch {} };
  const zu = () => { try { g.close(); } catch {} try { server.close(); } catch {} };
  setTimeout(() => { sende({ ende: 'zeit' }); zu(); }, LIVE_MINUTEN * 60000);
  // Einrichtung: fester Kinder-Text, Stimme, Mitschrift (für den Filter)
  g.send(JSON.stringify({ setup: {
    model: 'models/' + modell,
    generationConfig: { responseModalities: ['AUDIO'], temperature: 0.6, speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: env.LIVE_STIMME || 'Puck' } } } },
    systemInstruction: { parts: [{ text: KIND[sprache] + ' ' + REGELN }] },
    inputAudioTranscription: {}, outputAudioTranscription: {}
  } }));
  let gesperrt = false, mitschrift = '';
  g.addEventListener('message', async (ev) => {
    let d; try { d = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data instanceof ArrayBuffer ? ev.data : await ev.data.arrayBuffer())); } catch { return; }
    if (d.setupComplete) return sende({ bereit: true });
    const sc = d.serverContent; if (!sc) return;
    if (sc.inputTranscription?.text) { const t = sc.inputTranscription.text; sende({ du: t }); if (SPERRE.test(t)) { gesperrt = true; sende({ filter: 'kind' }); } }
    if (sc.outputTranscription?.text) { mitschrift += sc.outputTranscription.text; if (!gesperrt && SPERRE.test(mitschrift)) { gesperrt = true; sende({ filter: 'ki' }); } if (!gesperrt) sende({ rayan: sc.outputTranscription.text }); }
    if (!gesperrt) for (const p of sc.modelTurn?.parts || []) if (p.inlineData?.data) sende({ ton: p.inlineData.data, rate: +(/rate=(\d+)/.exec(p.inlineData.mimeType || '')?.[1] || 24000) });
    if (sc.interrupted) sende({ unterbrochen: true });
    if (sc.turnComplete) { sende({ fertig: true }); gesperrt = false; mitschrift = ''; }
  });
  g.addEventListener('close', () => { sende({ ende: 'ki' }); try { server.close(); } catch {} });
  // Vom Spiel nur Ton (16 kHz PCM) und kurze Texte durchlassen – keine eigene Einrichtung, kein anderer Systemtext
  server.addEventListener('message', (ev) => {
    let d; try { d = JSON.parse(ev.data); } catch { return; }
    if (typeof d.ton === 'string' && d.ton.length < 200000) g.send(JSON.stringify({ realtimeInput: { audio: { data: d.ton, mimeType: 'audio/pcm;rate=16000' } } }));
    else if (d.stille) g.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
    else if (typeof d.text === 'string' && d.text.length < 500) { if (SPERRE.test(d.text)) { sende({ filter: 'kind' }); return; } g.send(JSON.stringify({ realtimeInput: { text: d.text } })); }
  });
  server.addEventListener('close', zu);
  return new Response(null, { status: 101, webSocket: kunde });
}

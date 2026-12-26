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
//  POST /wunsch                   Bauauftrag 8: Wunsch-Helfer. Ein Kind schickt einen Spiel-Wunsch an Papa
//                                 ({ code, name (nur Vorname Ryan/Adam), text, sprache }) → gespeichert im KV «WUENSCHE».
//  GET  /wunsch/status?codes=     Status der eigenen Wünsche (geschickt / freigegeben / gebaut).
//  GET  /papa?token=              Papas Wunschliste (Passwort = geheime Variable PAPA_TOKEN): ansehen, freigeben, gebaut, löschen.
//
// Bauauftrag 11: Azure OpenAI (gpt-realtime-mini) – der Standard für Kinder. Gemini bleibt nur als Test-Option.
//  GET  /azure/status             { bereit: true/false } – ist der Schlüssel AZURE_OPENAI_KEY eingetragen?
//  GET  /azure/live?sprache=&figur=&rolle=   (WebSocket) Live-Gespräch mit Sprech-Erkennung (VAD), Auflegen nach Stille,
//                                 Minuten-Grenze pro Gespräch und pro Tag. Fester Kinder-Text, das Spiel kann ihn nicht ändern.
//  POST /azure/text               Text-Fragen (Rayan, sprechende Leute ohne Live-Ton) über dieselbe Azure-Bereitstellung.
// Geheimnis: AZURE_OPENAI_KEY (nur bei Cloudflare). Normale Variablen (optional): AZURE_OPENAI_ENDPOINT, AZURE_REALTIME_DEPLOYMENT,
//  AZURE_STIMME, AZURE_TAGES_MINUTEN, AZURE_TAGES_FRAGEN, AZURE_STILLE_SEK.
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

const cors = (herkunft) => ({ 'Access-Control-Allow-Origin': ERLAUBT.includes(herkunft) ? herkunft : ERLAUBT[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' });
const schluessel = (env, stufe) => (stufe === 'bezahlt' && env.GEMINI_KEY_BEZAHLT) || env.GEMINI_KEY;

export default {
  async fetch(req, env) {
    const herkunft = req.headers.get('Origin') || '', h = cors(herkunft), url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    if (url.pathname === '/papa' || url.pathname === '/papa/status') return papa(req, env, url);
    if (!ERLAUBT.includes(herkunft)) return new Response('nicht erlaubt', { status: 403, headers: h });
    if (url.pathname === '/wunsch' || url.pathname === '/wunsch/status') return wunsch(req, env, url, h);
    if (url.pathname === '/live') return live(req, env, url);
    if (url.pathname === '/azure/status') return json({ bereit: !!env.AZURE_OPENAI_KEY, deployment: env.AZURE_REALTIME_DEPLOYMENT || AZ.deployment }, h);
    if (url.pathname === '/azure/live') return azureLive(req, env, url);
    if (url.pathname === '/azure/text') return azureText(req, env, h);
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

// ---------- Bauauftrag 8: Wunsch-Helfer (Wunschliste für Papa) ----------
// Gespeichert wird nur: Code, Vorname (Ryan oder Adam), Wunsch-Text, Sprache, Zeit, Status. Nichts wird automatisch gebaut.
const CODE = /^W-[A-Z0-9]{4}$/, NAMEN = ['Ryan', 'Adam'], STATUS = ['geschickt', 'freigegeben', 'gebaut'];
const json = (o, h, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...h, 'content-type': 'application/json' } });
async function wunsch(req, env, url, h) {
  if (!env.WUENSCHE) return json({ fehler: 'kv_fehlt' }, h, 503);
  if (url.pathname === '/wunsch/status') {
    const codes = (url.searchParams.get('codes') || '').split(',').filter(c => CODE.test(c)).slice(0, 30); const o = {};
    for (const c of codes) { const w = await env.WUENSCHE.get('w:' + c, 'json'); o[c] = w ? w.status : 'unbekannt'; }
    return json(o, h);
  }
  if (req.method !== 'POST') return json({ fehler: 'methode' }, h, 405);
  const t = await req.text(); if (t.length > 2000) return json({ fehler: 'zu_gross' }, h, 413);
  let b; try { b = JSON.parse(t); } catch { return json({ fehler: 'kaputt' }, h, 400); }
  const code = String(b.code || ''), name = NAMEN.includes(b.name) ? b.name : null, text = String(b.text || '').trim().slice(0, 300);
  if (!CODE.test(code) || !name || text.length < 2) return json({ fehler: 'ungueltig' }, h, 400);
  if (SPERRE.test(text)) return json({ fehler: 'nicht_erlaubt' }, h, 422);
  const tag = 'tag:' + new Date().toISOString().slice(0, 10), n = +(await env.WUENSCHE.get(tag) || 0); if (n >= 40) return json({ fehler: 'genug_fuer_heute' }, h, 429);
  if (await env.WUENSCHE.get('w:' + code)) return json({ ok: true, code, doppelt: true }, h);
  await env.WUENSCHE.put('w:' + code, JSON.stringify({ code, name, text, sprache: ['de', 'en', 'ar'].includes(b.sprache) ? b.sprache : 'de', zeit: new Date().toISOString(), status: 'geschickt' }));
  await env.WUENSCHE.put(tag, String(n + 1), { expirationTtl: 172800 });
  return json({ ok: true, code }, h);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function papa(req, env, url) {
  const html = (b, status = 200) => new Response(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Wunschliste</title><style>body{font:16px system-ui,sans-serif;max-width:760px;margin:20px auto;padding:0 12px;background:#f6f7fb}h1{font-size:24px}.w{background:#fff;border-radius:12px;padding:12px 14px;margin:10px 0;box-shadow:0 2px 6px rgba(0,0,0,.08)}.k{color:#666;font-size:13px}.s{display:inline-block;padding:2px 10px;border-radius:10px;background:#eee;font-weight:700}.s.freigegeben{background:#d6f5df}.s.gebaut{background:#cfe3ff}form{display:inline}button{font:inherit;margin:6px 6px 0 0;padding:6px 12px;border-radius:8px;border:0;background:#2f80ed;color:#fff}button.rot{background:#e74c3c}button.gruen{background:#27ae60}</style></head><body>${b}</body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY' } });
  const token = url.searchParams.get('token') || '';
  if (!env.PAPA_TOKEN || token.length < 8 || token !== env.PAPA_TOKEN) return html('<h1>🔒 Wunschliste</h1><p>Falsches oder fehlendes Passwort.</p>', 403);
  if (!env.WUENSCHE) return html('<h1>Wunschliste</h1><p>Der Speicher «WUENSCHE» (KV) ist noch nicht verbunden – siehe LIESMICH.md.</p>', 503);
  if (url.pathname === '/papa/status' && req.method === 'POST') {
    const f = await req.formData(), code = String(f.get('code') || ''), st = String(f.get('status') || '');
    if (CODE.test(code)) { if (st === 'loeschen') await env.WUENSCHE.delete('w:' + code); else if (STATUS.includes(st)) { const w = await env.WUENSCHE.get('w:' + code, 'json'); if (w) { w.status = st; await env.WUENSCHE.put('w:' + code, JSON.stringify(w)); } } }
    return Response.redirect(`${url.origin}/papa?token=${encodeURIComponent(token)}`, 303);
  }
  const liste = []; let cursor;
  do { const r = await env.WUENSCHE.list({ prefix: 'w:', cursor }); for (const k of r.keys) { const w = await env.WUENSCHE.get(k.name, 'json'); if (w) liste.push(w); } cursor = r.list_complete ? null : r.cursor; } while (cursor);
  liste.sort((a, b) => b.zeit.localeCompare(a.zeit));
  const knopf = (c, st, t, cls = '') => `<form method="post" action="/papa/status?token=${encodeURIComponent(token)}"><input type="hidden" name="code" value="${esc(c)}"><input type="hidden" name="status" value="${st}"><button class="${cls}">${t}</button></form>`;
  return html(`<h1>⭐ Wunschliste von Ryan und Adam</h1><p class="k">Wünsche aus Infinite World. Nichts wird automatisch gebaut. «Freigeben» = darf gebaut werden, «Gebaut» = ist im Spiel.</p>` +
    (liste.length ? liste.map(w => `<div class="w"><b>${esc(w.code)}</b> · ${esc(w.name)} · <span class="k">${esc(w.zeit.slice(0, 16).replace('T', ' '))} · ${esc(w.sprache)}</span> · <span class="s ${esc(w.status)}">${esc(w.status)}</span><p>${esc(w.text)}</p>${knopf(w.code, 'freigegeben', '✅ Freigeben', 'gruen')}${knopf(w.code, 'gebaut', '🏗️ Gebaut')}${knopf(w.code, 'geschickt', '↩️ Zurück')}${knopf(w.code, 'loeschen', '🗑️ Löschen', 'rot')}</div>`).join('') : '<p>Noch keine Wünsche.</p>'));
}

// ---------- Bauauftrag 11: Azure OpenAI Realtime (gpt-realtime-mini) ----------
// Projekt mynalingua-live, Ressource mynalingua-live-resource (swedencentral), Bereitstellung gpt-realtime-mini.
const AZ = { endpoint: 'https://mynalingua-live-resource.openai.azure.com', deployment: 'gpt-realtime-mini', preview: '2025-04-01-preview', stimme: 'shimmer', tagesMinuten: 60, tagesFragen: 300, stilleSek: 25 };
const NAME_OK = /^[\p{L} .'\-]{1,30}$/u;
const azEnv = (env) => ({ ep: (env.AZURE_OPENAI_ENDPOINT || AZ.endpoint).replace(/\/$/, ''), dep: env.AZURE_REALTIME_DEPLOYMENT || AZ.deployment, key: env.AZURE_OPENAI_KEY });
const kinderText = (sprache, figur, rolle) => {
  const wer = figur && NAME_OK.test(figur) ? { de: `Du bist ${figur}${rolle && NAME_OK.test(rolle) ? ', ' + rolle : ''}, eine freundliche Figur im Kinderspiel «Infinite World».`, en: `You are ${figur}${rolle && NAME_OK.test(rolle) ? ', ' + rolle : ''}, a friendly character in the children's game “Infinite World”.`, ar: `أنت ${figur}، شخصية لطيفة في لعبة الأطفال «Infinite World».` }[sprache] : '';
  return [wer, KIND[sprache], REGELN, { de: 'Antworte sehr kurz (1–2 Sätze), langsam und deutlich, fröhlich. Wenn du nichts oder nur Lärm hörst, sag nichts.', en: 'Answer very briefly (1–2 sentences), slowly and clearly, cheerfully. If you hear nothing or only noise, say nothing.', ar: 'أجب باختصار شديد (جملة أو جملتان)، ببطء ووضوح وبمرح. إذا لم تسمع شيئاً أو سمعت ضجيجاً فقط، لا تقل شيئاً.' }[sprache]].filter(Boolean).join(' ');
};
// zuerst die neue Schnittstelle (v1), sonst die Vorschau-Schnittstelle
async function azVerbinden(env) {
  const { ep, dep, key } = azEnv(env);
  for (const [ga, u] of [[true, `${ep}/openai/v1/realtime?model=${encodeURIComponent(dep)}`], [false, `${ep}/openai/realtime?api-version=${AZ.preview}&deployment=${encodeURIComponent(dep)}`]]) {
    try { const r = await fetch(u, { headers: { Upgrade: 'websocket', 'api-key': key } }); if (r.webSocket) { r.webSocket.accept(); return { ws: r.webSocket, ga }; } } catch {}
  }
  return null;
}
const azSitzung = (ga, text, nurText, stimme) => ga
  ? { type: 'session.update', session: { type: 'realtime', instructions: text, output_modalities: [nurText ? 'text' : 'audio'], max_output_tokens: nurText ? 160 : 220,
      ...(nurText ? {} : { audio: { input: { format: { type: 'audio/pcm', rate: 24000 }, turn_detection: { type: 'server_vad', threshold: 0.6, prefix_padding_ms: 300, silence_duration_ms: 700, create_response: false } }, output: { format: { type: 'audio/pcm', rate: 24000 }, voice: stimme } } }) } }
  : { type: 'session.update', session: { instructions: text, modalities: nurText ? ['text'] : ['audio', 'text'], max_response_output_tokens: nurText ? 160 : 220,
      ...(nurText ? { turn_detection: null } : { voice: stimme, input_audio_format: 'pcm16', output_audio_format: 'pcm16', turn_detection: { type: 'server_vad', threshold: 0.6, prefix_padding_ms: 300, silence_duration_ms: 700, create_response: false } }) } };
// Zusatz (Mitschrift des Kindes für den Filter, Rauschfilter) – darf scheitern, ohne dass die Kinder-Regeln verloren gehen
const azZusatz = (ga) => ga
  ? { type: 'session.update', session: { type: 'realtime', audio: { input: { transcription: { model: 'whisper-1' }, noise_reduction: { type: 'near_field' } } } } }
  : { type: 'session.update', session: { input_audio_transcription: { model: 'whisper-1' }, input_audio_noise_reduction: { type: 'near_field' } } };
const MITSCHRIFT_MS = 6000; // so lange wartet Rayan höchstens auf die Mitschrift des Kindes
const heute = () => new Date().toISOString().slice(0, 10);
async function zaehler(env, art, plus = 0) { if (!env.WUENSCHE) return 0; const k = `az:${art}:${heute()}`; const n = +(await env.WUENSCHE.get(k) || 0); if (plus) await env.WUENSCHE.put(k, String(n + plus), { expirationTtl: 172800 }); return n + plus; }

async function azureLive(req, env, url) {
  if (req.headers.get('Upgrade') !== 'websocket') return new Response('nur WebSocket', { status: 426 });
  if (!env.AZURE_OPENAI_KEY) return new Response('Schlüssel fehlt', { status: 503 });
  const sprache = ['de', 'en', 'ar'].includes(url.searchParams.get('sprache')) ? url.searchParams.get('sprache') : 'de';
  const [kunde, server] = Object.values(new WebSocketPair()); server.accept();
  const sende = (o) => { try { server.send(JSON.stringify(o)); } catch {} };
  const grenze = +(env.AZURE_TAGES_MINUTEN || AZ.tagesMinuten);
  if (await zaehler(env, 'min') >= grenze) { sende({ ende: 'limit' }); setTimeout(() => { try { server.close(); } catch {} }, 200); return new Response(null, { status: 101, webSocket: kunde }); }
  const v = await azVerbinden(env); if (!v) { sende({ ende: 'ki' }); setTimeout(() => { try { server.close(); } catch {} }, 200); return new Response(null, { status: 101, webSocket: kunde }); }
  const { ws: a, ga } = v, t0 = Date.now(); let bereit = false, zu = false, gesperrt = false, mitschrift = '', letzte = Date.now(), antwortet = false;
  let mitschriftUhr = null; const unklar = (warum) => { if (zu) return; sende({ filter: 'unklar', warum }); sende({ fertig: true }); };
  const schluss = (grund) => { if (zu) return; zu = true; if (grund) sende({ ende: grund }); try { a.close(); } catch {} try { server.close(); } catch {} zaehler(env, 'min', Math.max(1, Math.ceil((Date.now() - t0) / 60000))).catch(() => {}); };
  const uhr = setTimeout(() => schluss('zeit'), LIVE_MINUTEN * 60000);
  const stille = setInterval(() => { if (!antwortet && Date.now() - letzte > (+(env.AZURE_STILLE_SEK || AZ.stilleSek)) * 1000) { clearInterval(stille); schluss('stille'); } }, 2000);
  a.send(JSON.stringify(azSitzung(ga, kinderText(sprache, url.searchParams.get('figur'), url.searchParams.get('rolle')), false, env.AZURE_STIMME || AZ.stimme)));
  a.addEventListener('message', async (ev) => {
    let d; try { d = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)); } catch { return; }
    const t = d.type || '';
    if (t === 'session.updated' && !bereit) { bereit = true; a.send(JSON.stringify(azZusatz(ga))); return sende({ bereit: true }); }
    if (t === 'error') { if (!bereit || /transcri/i.test(JSON.stringify(d.error || ''))) schluss('ki'); return; }   // ohne Kinder-Regeln oder ohne Mitschrift (Filter) kein Gespräch
    if (!bereit) return;
    if (t === 'input_audio_buffer.speech_started') { letzte = Date.now(); return sende({ unterbrochen: true }); }
    // Bauauftrag 12: Rayan antwortet NUR auf eine geprüfte Mitschrift. Fehlt sie oder schlägt sie fehl → keine Antwort (nie ungefiltert).
    if (t === 'input_audio_buffer.committed') { clearTimeout(mitschriftUhr); mitschriftUhr = setTimeout(() => unklar('fehlt'), MITSCHRIFT_MS); return; }
    if (t === 'conversation.item.input_audio_transcription.failed') { clearTimeout(mitschriftUhr); return unklar('fehler'); }
    if (t === 'conversation.item.input_audio_transcription.completed') { clearTimeout(mitschriftUhr); const tx = String(d.transcript || '').trim();
      if (!tx) return unklar('leer'); sende({ du: tx });
      if (SPERRE.test(tx)) { gesperrt = true; a.send(JSON.stringify({ type: 'response.cancel' })); sende({ filter: 'kind' }); sende({ fertig: true }); gesperrt = false; return; }
      a.send(JSON.stringify({ type: 'response.create' })); return; }
    if (t === 'response.created') { antwortet = true; return; }
    if ((t === 'response.output_audio_transcript.delta' || t === 'response.audio_transcript.delta') && d.delta) { mitschrift += d.delta; if (!gesperrt && SPERRE.test(mitschrift)) { gesperrt = true; a.send(JSON.stringify({ type: 'response.cancel' })); sende({ filter: 'ki' }); } if (!gesperrt) sende({ rayan: d.delta }); return; }
    if ((t === 'response.output_audio.delta' || t === 'response.audio.delta') && d.delta && !gesperrt) return sende({ ton: d.delta, rate: 24000 });
    if (t === 'response.done') { antwortet = false; letzte = Date.now(); gesperrt = false; mitschrift = ''; return sende({ fertig: true }); }
  });
  a.addEventListener('close', () => { clearTimeout(uhr); clearInterval(stille); clearTimeout(mitschriftUhr); schluss('ki'); });
  // Vom Spiel nur Ton (24 kHz PCM16) und kurze, gefilterte Texte – keine eigene Einrichtung
  server.addEventListener('message', (ev) => {
    if (!bereit || zu) return; let d; try { d = JSON.parse(ev.data); } catch { return; }
    if (typeof d.ton === 'string' && d.ton.length < 200000) a.send(JSON.stringify({ type: 'input_audio_buffer.append', audio: d.ton }));
    else if (typeof d.text === 'string' && d.text.length < 500) { if (SPERRE.test(d.text)) { sende({ filter: 'kind' }); return; } letzte = Date.now();
      sende({ du: d.text }); a.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: d.text }] } })); a.send(JSON.stringify({ type: 'response.create' })); }
  });
  server.addEventListener('close', () => { clearTimeout(uhr); clearInterval(stille); schluss(); });
  return new Response(null, { status: 101, webSocket: kunde });
}

// Text-Frage über dieselbe Realtime-Bereitstellung (nur Text). Antwort im gleichen Format wie früher (candidates…), damit das Spiel gleich bleibt.
async function azureText(req, env, h) {
  if (req.method !== 'POST') return json({ fehler: 'methode' }, h, 405);
  if (!env.AZURE_OPENAI_KEY) return json({ fehler: 'schluessel_fehlt' }, h, 503);
  const roh = await req.text(); if (roh.length > 20000) return json({ fehler: 'zu_gross' }, h, 413);
  let b; try { b = JSON.parse(roh); } catch { return json({ fehler: 'kaputt' }, h, 400); }
  if (await zaehler(env, 'fragen') >= +(env.AZURE_TAGES_FRAGEN || AZ.tagesFragen)) return json({ fehler: 'genug_fuer_heute' }, h, 429);
  const sprache = ['de', 'en', 'ar'].includes(b.sprache) ? b.sprache : 'de';
  const verlauf = (Array.isArray(b.verlauf) ? b.verlauf : []).slice(-10).map(x => `${x.rolle === 'model' ? 'Du' : 'Kind'}: ${String(x.text || '').slice(0, 400)}`);
  const frage = verlauf.pop() || ''; if (SPERRE.test(frage)) return json({ gefiltert: true, candidates: [] }, h);
  const v = await azVerbinden(env); if (!v) return json({ fehler: 'ki' }, h, 502);
  const text = kinderText(sprache) + '\n\n' + String(b.system || '').slice(0, 4000);
  const antwort = await new Promise((res) => {
    let s = '', fertig = false, ok = false; const ende = (x) => { if (fertig) return; fertig = true; try { v.ws.close(); } catch {} res(x); };
    setTimeout(() => ende(s || null), 20000);
    v.ws.addEventListener('message', (ev) => { let d; try { d = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)); } catch { return; }
      if (d.type === 'session.updated' && !ok) { ok = true;
        v.ws.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: (verlauf.length ? 'Bisher:\n' + verlauf.join('\n') + '\n\n' : '') + frage }] } }));
        v.ws.send(JSON.stringify({ type: 'response.create' })); }
      else if (d.type === 'error' && !ok) ende(null);
      else if ((d.type === 'response.output_text.delta' || d.type === 'response.text.delta') && d.delta) s += d.delta;
      else if (d.type === 'response.done') ende(s); });
    v.ws.send(JSON.stringify(azSitzung(v.ga, text, true)));
  });
  await zaehler(env, 'fragen', 1).catch(() => {});
  if (!antwort) return json({ fehler: 'leer' }, h, 502);
  if (SPERRE.test(antwort)) return json({ gefiltert: true, candidates: [] }, h);
  return json({ candidates: [{ content: { parts: [{ text: antwort.trim() }] } }] }, h);
}

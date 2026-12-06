// Erzeugt Rayans Sätze als MP3-Dateien (einmalig beim Bauen, nie im Spiel).
// Braucht die Umgebungsvariable GOOGLE_TTS_KEY. Nur geänderte Sätze werden neu erzeugt.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const key = process.env.GOOGLE_TTS_KEY;
if (!key) { console.log('GOOGLE_TTS_KEY fehlt – keine Audiodateien erzeugt.'); process.exit(0); }
const cfg = JSON.parse(readFileSync('config/rayan.json', 'utf8'));
const idxPath = 'audio/index.json';
const idx = existsSync(idxPath) ? JSON.parse(readFileSync(idxPath, 'utf8')) : {};
let made = 0, failed = 0;
for (const [lang, voice] of Object.entries(cfg.stimmen)) {
  mkdirSync(`audio/${lang}`, { recursive: true });
  idx[lang] ||= {};
  for (const [id, s] of Object.entries(cfg.saetze)) {
    const text = s[lang]; if (!text) continue;
    const hash = createHash('sha1').update(JSON.stringify([voice, text])).digest('hex').slice(0, 10);
    if (idx[lang][id] === hash && existsSync(`audio/${lang}/${id}.mp3`)) continue;
    const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ input: { text }, voice: { languageCode: voice.languageCode, name: voice.name }, audioConfig: { audioEncoding: 'MP3', speakingRate: voice.speakingRate || 1, pitch: voice.pitch || 0 } })
    });
    if (!res.ok) { failed++; console.error('Fehler', lang, id, res.status, (await res.text()).slice(0, 200)); continue; }
    const j = await res.json();
    writeFileSync(`audio/${lang}/${id}.mp3`, Buffer.from(j.audioContent, 'base64'));
    idx[lang][id] = hash; made++;
  }
}
writeFileSync(idxPath, JSON.stringify(idx, null, 1));
console.log(`TTS: ${made} neu, ${failed} Fehler`);
if (failed && !made) process.exit(1);

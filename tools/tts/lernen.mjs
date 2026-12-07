// Erzeugt die Vorlese-Audios für das Lernen (Buchstaben, Wörter, Sätze, Zungenbrecher) – einmalig beim Bauen, nie im Spiel.
// Braucht GOOGLE_TTS_KEY. Nur neue Texte werden erzeugt. Englisch immer britisch (en-GB).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const key = process.env.GOOGLE_TTS_KEY;
if (!key) { console.log('GOOGLE_TTS_KEY fehlt – keine Lern-Audios erzeugt (das Spiel nutzt dann die Gerätestimme).'); process.exit(0); }
const STIMMEN = { de: { languageCode: 'de-DE', name: 'de-DE-Wavenet-B' }, en: { languageCode: 'en-GB', name: 'en-GB-Wavenet-B' }, ar: { languageCode: 'ar-XA', name: 'ar-XA-Wavenet-B' } };
const idxPath = 'audio/lernen/index.json';
const idx = existsSync(idxPath) ? JSON.parse(readFileSync(idxPath, 'utf8')) : {};
let made = 0, failed = 0;
for (const [lang, voice] of Object.entries(STIMMEN)) {
  if (!existsSync(`config/lernen-${lang}.json`)) continue;
  const d = JSON.parse(readFileSync(`config/lernen-${lang}.json`, 'utf8')); mkdirSync(`audio/lernen/${lang}`, { recursive: true }); idx[lang] ||= {};
  const texte = new Set();
  for (const s of d.stufen) for (const it of s.items) { texte.add(it.t); if (it.name) texte.add(`${it.t}. ${it.name}. ${it.wort || ''}`); }
  for (const text of texte) {
    const hash = createHash('sha1').update(JSON.stringify([voice, text])).digest('hex').slice(0, 12);
    if (idx[lang][text] === hash && existsSync(`audio/lernen/${lang}/${hash}.mp3`)) continue;
    const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ input: { text }, voice, audioConfig: { audioEncoding: 'MP3', speakingRate: 0.85, sampleRateHertz: 22050 } }) });
    if (!res.ok) { failed++; if (failed < 5) console.error('Fehler', lang, res.status, (await res.text()).slice(0, 200)); if (failed > 30 && !made) break; continue; }
    writeFileSync(`audio/lernen/${lang}/${hash}.mp3`, Buffer.from((await res.json()).audioContent, 'base64')); idx[lang][text] = hash; made++;
  }
}
mkdirSync('audio/lernen', { recursive: true }); writeFileSync(idxPath, JSON.stringify(idx));
console.log(`Lern-Audio: ${made} neu, ${failed} Fehler`);

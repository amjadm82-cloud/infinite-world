// Geräusche (auf dem Gerät erzeugt) und Rayans Stimme (vorab erzeugte Audiodateien, sonst Gerätestimme).
import { getLang } from './i18n.js';
let ctx = null, master = null, motor = null, motorGain = null, an = true;
export function tonAn(v) { an = v; if (master) master.gain.value = v ? 0.6 : 0; }
export function entsperren() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = an ? 0.6 : 0; master.connect(ctx.destination); } catch { return; } }
  if (ctx.state === 'suspended') ctx.resume();
  if (!stimmeFrei && 'speechSynthesis' in window) { stimmeFrei = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {} }
}
let stimmeFrei = false;
function ton(freq, dauer, typ = 'sine', vol = 0.3, slide = 0, delay = 0) {
  if (!ctx || !an) return; const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dauer);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + dauer);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dauer + 0.05);
}
export const SFX = {
  muenze: () => { ton(988, 0.08, 'square', 0.12); ton(1319, 0.25, 'square', 0.12, 0, 0.08); },
  kauf: () => { ton(523, 0.1, 'triangle', 0.25); ton(659, 0.1, 'triangle', 0.25, 0, 0.1); ton(784, 0.3, 'triangle', 0.25, 0, 0.2); },
  fehler: () => { ton(300, 0.15, 'sawtooth', 0.12); ton(220, 0.3, 'sawtooth', 0.12, 0, 0.15); },
  tuer: () => { ton(660, 0.15, 'sine', 0.2); ton(880, 0.3, 'sine', 0.2, 0, 0.15); },
  hupe: () => { ton(392, 0.35, 'square', 0.15); ton(494, 0.35, 'square', 0.12); },
  sprung: () => ton(300, 0.2, 'sine', 0.2, 2),
  bums: () => ton(120, 0.2, 'sine', 0.35, 0.5),
  klick: () => ton(1200, 0.04, 'square', 0.08),
  wunsch: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, 0.3, 'sine', 0.2, 0, i * 0.08)); }
};
export function motorTon(laeuft, tempo) {
  if (!ctx) return;
  if (!motor) { motor = ctx.createOscillator(); motor.type = 'sawtooth'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; motorGain = ctx.createGain(); motorGain.gain.value = 0; motor.connect(f); f.connect(motorGain); motorGain.connect(master); motor.start(); }
  motor.frequency.value = 40 + Math.abs(tempo) * 6;
  motorGain.gain.value = laeuft && an ? 0.05 + Math.min(0.06, Math.abs(tempo) * 0.004) : 0;
}

// Polizei-Sirene (Tatü-tata), leise
let sir = null, sirG = null;
export function sirene(ein) {
  if (!ctx) return;
  if (!sir) { sir = ctx.createOscillator(); sir.type = 'triangle'; sirG = ctx.createGain(); sirG.gain.value = 0; sir.connect(sirG); sirG.connect(master); sir.start(); }
  sirG.gain.value = ein && an ? 0.06 : 0;
  if (ein) sir.frequency.value = (ctx.currentTime % 1.2) < 0.6 ? 660 : 880;
}
// ---------- Rayans Stimme ----------
let audioIndex = {}, aktuell = null, saetze = {};
export function setzeRayan(index, s) { audioIndex = index || {}; saetze = s || {}; }
function geraeteStimme(lang, genau) {
  if (!('speechSynthesis' in window)) return null;
  const code = { de: 'de', en: 'en', ar: 'ar' }[lang];
  if (genau) { const g = speechSynthesis.getVoices().filter(v => (v.lang || '').replace('_', '-').toLowerCase() === genau.toLowerCase()); if (g.length) return g.find(x => x.localService) || g[0]; }
  // nur Stimmen, die auf dem Gerät laufen (kein Internet)
  const v = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(code));
  return v.find(x => /Maged|Tarik|Daniel|Markus|Yannick|male|männ/i.test(x.name)) || v[0] || null;
}
export function sprich(id, ersatzText) {
  const lang = getLang();
  stopSprechen();
  if (!an) return;
  if (!ersatzText && audioIndex[lang] && audioIndex[lang][id]) {
    sprechenStart(saetze[id]?.[lang] || ''); const a = new Audio(`audio/${lang}/${id}.mp3?v=${audioIndex[lang][id]}`); a.volume = 1; aktuell = a; a.play().catch(() => geraetSpricht(saetze[id]?.[lang], lang)); return;
  }
  geraetSpricht(ersatzText || (saetze[id] && (saetze[id][lang] || saetze[id].de)), lang);
}
// Bauauftrag 12: einen Rayan-Satz sprechen und warten, bis er fertig ist (z. B. «Was möchtest du?» vor dem Zuhören)
export function sprichUndWarte(id, maxMs = 3500) {
  return new Promise(res => {
    const lang = getLang(); let fertig = false; const ende = () => { if (fertig) return; fertig = true; SPRECHEN.bis = Date.now() + 150; setTimeout(res, 120); };
    setTimeout(ende, maxMs); stopSprechen(); if (!an) return ende();
    const text = saetze[id]?.[lang] || saetze[id]?.de || '';
    if (audioIndex[lang]?.[id]) { sprechenStart(text); const a = new Audio(`audio/${lang}/${id}.mp3?v=${audioIndex[lang][id]}`); aktuell = a; a.onended = ende; a.onerror = ende; a.play().catch(() => sprichGeraetWarte(text, lang, ende)); return; }
    sprichGeraetWarte(text, lang, ende);
  });
}
function sprichGeraetWarte(text, lang, ende) {
  if (!text || !('speechSynthesis' in window)) return ende();
  sprechenStart(text); const u = new SpeechSynthesisUtterance(text); const v = geraeteStimme(lang);
  u.lang = v?.lang || { de: 'de-DE', en: 'en-US', ar: 'ar-SA' }[lang]; if (v) u.voice = v; u.rate = lang === 'ar' ? 0.95 : 1; u.pitch = 1.1; u.onend = ende; u.onerror = ende;
  setTimeout(() => speechSynthesis.speak(u), 60);
}
export function stopSprechen() {
  if (aktuell) { try { aktuell.pause?.(); aktuell.stop?.(); } catch {} aktuell = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  for (const f of [...rollenWarten]) f();
}
// Gerätestimme. Auch ohne passende Stimme in der Liste sprechen: dann wählt das Gerät selbst (lang gesetzt).
// Bauauftrag 7: Während gesprochen wird, darf kein Mikrofon offen sein (iPad/iPhone schalten sonst den Ton stumm).
// Das Hintergrund-Zuhören («Rayan» rufen) hört in SPRECHEN.vor() auf und wartet bis SPRECHEN.bis.
export const SPRECHEN = { vor: null, bis: 0, zahl: 0 };
function sprechenStart(text) { SPRECHEN.zahl++; try { SPRECHEN.vor?.(); } catch {} SPRECHEN.bis = Math.max(SPRECHEN.bis, Date.now() + 1500 + (text || '').length * 85); }
function geraetSpricht(text, lang) {
  if (!text || !an || !('speechSynthesis' in window)) return;
  sprechenStart(text);
  const u = new SpeechSynthesisUtterance(text); const v = geraeteStimme(lang); u.onend = () => { SPRECHEN.bis = Date.now() + 700; };
  u.lang = v?.lang || { de: 'de-DE', en: 'en-US', ar: 'ar-SA' }[lang]; if (v) u.voice = v; u.rate = lang === 'ar' ? 0.95 : 1; u.pitch = 1.1;
  setTimeout(() => speechSynthesis.speak(u), 60); // Safari verschluckt sonst den Satz direkt nach cancel()
}
// KI-Stimme (16-Bit-PCM, mono) über das Audio-System abspielen
export function spielePCM(b64, rate = 24000) {
  if (!ctx || !an) return false;
  const bin = atob(b64), n = bin.length >> 1, buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v >= 32768) v -= 65536; d[i] = v / 32768; }
  stopSprechen(); sprechenStart(''); SPRECHEN.bis = Date.now() + buf.duration * 1000 + 700; const q = ctx.createBufferSource(); q.buffer = buf; const g = ctx.createGain(); g.gain.value = 1.6; q.connect(g); g.connect(ctx.destination); q.start(); aktuell = q; return true;
}
if ('speechSynthesis' in window) speechSynthesis.getVoices();

// Lernen: Wort/Satz in der Lernsprache vorlesen. Zuerst vorab erzeugtes Audio (audio/lernen/<sprache>/<hash>.mp3), sonst Gerätestimme.
// genau = z. B. 'en-GB' (Englisch immer britisch), langsam = für Kinder etwas langsamer
let lernIndex = {};
export function setzeLernAudio(idx) { lernIndex = idx || {}; }
export const hatLernAudio = (text, lang) => !!lernIndex[lang]?.[text];
export function sprichIn(text, lang, genau, langsam = true) {
  stopSprechen(); if (!an || !text) return;
  const h = lernIndex[lang]?.[text];
  if (h) { const a = new Audio(`audio/lernen/${lang}/${h}.mp3`); aktuell = a; a.play().catch(() => geraetLern(text, lang, genau, langsam)); return; }
  // «M wie Maus»: Laut-Aufnahme + Wort-Aufnahme nacheinander (aus MynaLingua bzw. Google-TTS), sonst Gerätestimme
  const m = text.match(/^(\S+) (wie|as in|كَمَا فِي) (.+)$/);
  const hb = m && lernIndex[lang]?.[m[1]], hw = m && lernIndex[lang]?.[m[3]];
  if (hb && hw) { const a = new Audio(`audio/lernen/${lang}/${hb}.mp3`), b = new Audio(`audio/lernen/${lang}/${hw}.mp3`); aktuell = a;
    a.onended = () => { if (aktuell !== a) return; aktuell = b; setTimeout(() => aktuell === b && b.play().catch(() => {}), 250); }; a.play().catch(() => geraetLern(text, lang, genau, langsam)); return; }
  geraetLern(text, lang, genau, langsam);
}
function geraetLern(text, lang, genau, langsam) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text); const v = geraeteStimme(lang, genau);
  u.lang = genau || v?.lang || { de: 'de-DE', en: 'en-GB', ar: 'ar-SA' }[lang]; if (v) u.voice = v; u.rate = langsam ? 0.85 : 1; u.pitch = 1.05;
  setTimeout(() => speechSynthesis.speak(u), 60);
}

// Rolle sprechen (Film «Streit mit der Polizei»): eigene Tonhöhe pro Person, wartet bis der Satz fertig ist.
// Ohne Stimme (stumm/kein Gerät): Wartezeit nach Textlänge, damit man mitlesen kann.
const rollenWarten = new Set(); // offene sprichRolle-Versprechen: «⏩ Weiter» (stopSprechen) beendet sie sofort
export function sprichRolle(text, { pitch = 1, rate = 1 } = {}, lang) {
  return new Promise(res => {
    const warte = Math.min(12000, 1400 + (text || '').length * 65); let fertig = false; const ende = () => { if (!fertig) { fertig = true; rollenWarten.delete(ende); res(); } };
    rollenWarten.add(ende);
    const notfall = setTimeout(ende, warte + 4000);
    if (!text || !an || !('speechSynthesis' in window)) { clearTimeout(notfall); setTimeout(ende, warte); return; }
    try {
      sprechenStart(text); speechSynthesis.cancel(); const l = lang || document.documentElement.lang || 'de';
      const u = new SpeechSynthesisUtterance(text); const v = geraeteStimme(l); u.lang = v?.lang || { de: 'de-DE', en: 'en-US', ar: 'ar-SA' }[l] || 'de-DE'; if (v) u.voice = v;
      u.pitch = pitch; u.rate = rate * (l === 'ar' ? 0.95 : 1); u.onend = () => { clearTimeout(notfall); setTimeout(ende, 250); }; u.onerror = () => { clearTimeout(notfall); setTimeout(ende, warte); };
      setTimeout(() => speechSynthesis.speak(u), 60);
    } catch { clearTimeout(notfall); setTimeout(ende, warte); }
  });
}

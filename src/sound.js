// Geräusche (auf dem Gerät erzeugt) und Rayans Stimme (vorab erzeugte Audiodateien, sonst Gerätestimme).
import { getLang } from './i18n.js';
let ctx = null, master = null, motor = null, motorGain = null, an = true;
export function tonAn(v) { an = v; if (master) master.gain.value = v ? 0.6 : 0; }
export function entsperren() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = an ? 0.6 : 0; master.connect(ctx.destination); } catch { return; } }
  if (ctx.state === 'suspended') ctx.resume();
}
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

// ---------- Rayans Stimme ----------
let audioIndex = {}, aktuell = null, saetze = {};
export function setzeRayan(index, s) { audioIndex = index || {}; saetze = s || {}; }
function geraeteStimme(lang) {
  if (!('speechSynthesis' in window)) return null;
  const code = { de: 'de', en: 'en', ar: 'ar' }[lang];
  // nur Stimmen, die auf dem Gerät laufen (kein Internet)
  const v = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(code) && v.localService !== false);
  return v.find(x => /male|männ|Daniel|Markus|Yannick|Maged|Tarik/i.test(x.name)) || v[0] || null;
}
export function sprich(id, ersatzText) {
  const lang = getLang();
  if (aktuell) { try { aktuell.pause(); } catch {} aktuell = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (!an) return;
  if (audioIndex[lang] && audioIndex[lang][id]) {
    const a = new Audio(`audio/${lang}/${id}.mp3?v=${audioIndex[lang][id]}`); a.volume = 1; aktuell = a; a.play().catch(() => {}); return;
  }
  const text = ersatzText || (saetze[id] && (saetze[id][lang] || saetze[id].de)); if (!text) return;
  const v = geraeteStimme(lang); if (!v) return;
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 1; u.pitch = 1.15; speechSynthesis.speak(u);
}
if ('speechSynthesis' in window) speechSynthesis.getVoices();

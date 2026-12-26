// Bauauftrag 7 (B5–B8): Natürliches Live-Gespräch mit Rayan über den Cloudflare-Vermittler.
// Bauauftrag 11: Standard = Azure OpenAI gpt-realtime-mini (24 kHz, Sprech-Erkennung im Vermittler, Auflegen nach Stille,
// Minuten pro Tag). Gemini Live nur noch als Test-Option (Eltern-Einstellung).
// Mikrofon → 16-kHz-Ton → Vermittler (WebSocket) → KI. Antwort kommt als Ton (24 kHz) + Mitschrift zurück.
// Sicherheit: fester Kinder-Text und Googles Filter im Vermittler; dort UND hier prüft der eigene Wortfilter
// jede Mitschrift, bevor das Kind etwas hört (kurzer Puffer vor dem Abspielen). Der Schlüssel ist nie im Spiel.
import { istGesperrt } from './kifilter.js';
import { mikroNehmen, mikroFrei, kiAnbieter } from './ki.js';
import { stopSprechen, SPRECHEN } from './sound.js';

const PUFFER = 0.45;   // Sekunden, die eine Antwort wartet, damit der Filter die Mitschrift vorher prüfen kann
const b64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };

export const liveMoeglich = (cfg) => !!(cfg?.live && cfg.vermittler && window.WebSocket && navigator.mediaDevices?.getUserMedia && (window.AudioContext || window.webkitAudioContext));

export class LiveGespraech {
  // ev: { zustand(s), du(text), rayan(text), filter(art), ende(grund) }
  // figur: { name, rolle } für die sprechenden Leute (der Vermittler baut daraus den festen Kinder-Text)
  constructor(cfg, ev = {}, figur = null) { this.cfg = cfg; this.ev = ev; this.figur = figur; this.quellen = []; this.spielZeit = 0; this.aus = false; this.rayanText = ''; this.azure = kiAnbieter() === 'azure'; this.rate = this.azure ? 24000 : 16000; }
  wsAdresse(modell, sprache) { const b = this.cfg.vermittler.replace(/^http/, 'ws').replace(/\/$/, '');
    if (this.azure) return b + `/azure/live?sprache=${sprache}` + (this.figur ? `&figur=${encodeURIComponent(this.figur.name || '')}&rolle=${encodeURIComponent(this.figur.rolle || '')}` : '');
    return b + `/live?stufe=${encodeURIComponent(this.cfg.stufe || 'gratis')}&modell=${encodeURIComponent(modell)}&sprache=${sprache}`; }
  // Minuten pro Tag (auf diesem Gerät), zusätzlich zur Grenze im Vermittler
  static heuteMinuten(plus = 0) { const k = 'iw-live-min-' + new Date().toISOString().slice(0, 10); let n = 0; try { n = +(localStorage.getItem(k) || 0) + plus; if (plus) localStorage.setItem(k, String(n)); } catch {} return n; }
  async start(sprache) {
    if (navigator.onLine === false) throw new Error('offline');
    this.ev.zustand?.('verbinde');
    if (LiveGespraech.heuteMinuten() >= (this.cfg.tagesMinuten || 20)) throw new Error('limit');
    const liste = this.azure ? ['azure'] : (this.cfg.liveModelle?.[this.cfg.stufe] || this.cfg.liveModelle?.gratis || []); let fehler;
    for (const m of liste) { try { await this.verbinden(m, sprache); fehler = null; break; } catch (e) { fehler = e; if (this.aus) return; } }
    if (fehler || !this.ws) throw fehler || new Error('keine KI');
    this.mikroWeg = true; mikroNehmen(); stopSprechen();
    const AC = window.AudioContext || window.webkitAudioContext; this.ctx = new AC(); try { await this.ctx.resume(); } catch {}
    this.strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    if (this.aus) { this.stop(); return; }
    const q = this.ctx.createMediaStreamSource(this.strom), p = this.proz = this.ctx.createScriptProcessor(4096, 1, 1), faktor = this.ctx.sampleRate / this.rate;
    this.t0 = Date.now(); this.letzteStimme = Date.now(); const GATE = this.cfg.rauschSchwelle ?? 0.012; let nachlauf = 0;
    p.onaudioprocess = (e) => {
      if (this.aus || !this.ws || this.ws.readyState !== 1 || this.spricht()) return; // halb-duplex: nicht senden, während die Figur spricht (kein Echo)
      const ein = e.inputBuffer.getChannelData(0), n = Math.floor(ein.length / faktor), out = new Int16Array(n);
      // Rauschfilter: leise Hintergrund-Geräusche (weit weg) werden als Stille geschickt; nahe, klare Sprache geht durch
      let q2 = 0; for (let i = 0; i < ein.length; i++) q2 += ein[i] * ein[i]; const rms = Math.sqrt(q2 / ein.length);
      if (rms >= GATE) { nachlauf = 4; this.letzteStimme = Date.now(); } else if (nachlauf > 0) nachlauf--;
      if (nachlauf > 0) for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, ein[Math.floor(i * faktor)])); out[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
      this.ws.send(JSON.stringify({ ton: b64(out.buffer) }));
    };
    q.connect(p); p.connect(this.ctx.destination); // ScriptProcessor gibt Stille aus
    this.ev.zustand?.('hoert');
    this.uhr = setTimeout(() => this.stop('zeit'), (this.cfg.maxMinuten || 5) * 60000);
    // Auflegen nach Stille (niemand spricht, keine Antwort läuft)
    this.stilleUhr = setInterval(() => { if (!this.spricht() && Date.now() - Math.max(this.letzteStimme, this.letzteAntwort || 0) > (this.cfg.stilleSek || 25) * 1000) this.stop('stille'); }, 1000);
  }
  verbinden(modell, sprache) {
    return new Promise((res, rej) => {
      const ws = new WebSocket(this.wsAdresse(modell, sprache)); let bereit = false;
      const t = setTimeout(() => { if (!bereit) { try { ws.close(); } catch {} rej(new Error('zeit')); } }, 9000);
      ws.onmessage = (e) => { let d; try { d = JSON.parse(e.data); } catch { return; } if (d.bereit && !bereit) { bereit = true; clearTimeout(t); this.ws = ws; res(); return; } if (bereit) this.nachricht(d); };
      ws.onerror = () => { if (!bereit) { clearTimeout(t); rej(new Error('ws')); } };
      ws.onclose = () => { clearTimeout(t); if (!bereit) rej(new Error('zu')); else if (!this.aus) this.stop('ki'); };
    });
  }
  // Bauauftrag 12: Wortfilter-Lücke geschlossen. Eine Antwort wird erst abgespielt, wenn die Mitschrift des Kindes (whisper-1)
  // für diese Runde da ist UND den Filter bestanden hat. Fehlt sie oder schlägt sie fehl, bleibt die Antwort stumm
  // («nicht verstanden») – das Gesagte des Kindes geht nie ungeprüft durch. Gilt auch mit einem älteren Vermittler.
  nachricht(d) {
    if (d.unterbrochen) { this.leise(); this.rundeNeu(); }
    if (d.du) { this.duText = (this.duText || '') + d.du; this.ev.du?.(this.duText); if (istGesperrt(this.duText)) { this.sperren('kind'); this.warte = []; } else if (!this.gesperrt) this.duFreigeben(); }
    if (d.filter) { this.sperren(d.filter); this.warte = []; }
    if (d.rayan && !this.gesperrt) { this.rayanText += d.rayan; if (istGesperrt(this.rayanText)) { this.sperren('ki'); this.warte = []; } else if (this.duOk) this.ev.rayan?.(this.rayanText); }
    if (d.ton && !this.gesperrt) { if (this.duOk) this.abspielen(d.ton, d.rate || 24000); else this.zurueckhalten(d.ton, d.rate || 24000); }
    if (d.fertig) { if (!this.duOk && !this.gesperrt && ((this.warte || []).length || this.rayanText)) this.sperren('unklar');
      this.letzteAntwort = Date.now(); this.rayanText = ''; this.duText = ''; this.gesperrt = false; this.rundeNeu(); this.ev.zustand?.('hoert'); }
    if (d.ende) this.stop(d.ende);
  }
  rundeNeu() { this.duOk = false; this.warte = []; clearTimeout(this.duUhr); this.duUhr = null; }
  zurueckhalten(ton, rate) { (this.warte ||= []).push([ton, rate]); this.zurueckGehalten = (this.zurueckGehalten || 0) + 1;
    if (!this.duUhr) this.duUhr = setTimeout(() => { this.duUhr = null; if (!this.duOk && !this.gesperrt) { this.sperren('unklar'); this.warte = []; } }, this.cfg.mitschriftWarteMs || 4000); }
  duFreigeben() { if (this.duOk) return; this.duOk = true; clearTimeout(this.duUhr); this.duUhr = null; const w = this.warte || []; this.warte = []; for (const [t, r] of w) this.abspielen(t, r); if (this.rayanText) this.ev.rayan?.(this.rayanText); }
  sperren(art) { if (this.gesperrt) return; this.gesperrt = true; this.leise(); this.ev.filter?.(art); }
  abspielen(daten, rate) {
    if (!this.ctx) return; const bin = atob(daten), n = bin.length >> 1, buf = this.ctx.createBuffer(1, n, rate), k = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v >= 0x8000) v -= 0x10000; k[i] = v / 0x8000; }
    const q = this.ctx.createBufferSource(); q.buffer = buf; q.connect(this.ctx.destination);
    const jetzt = this.ctx.currentTime; if (this.spielZeit < jetzt) this.spielZeit = jetzt + PUFFER; // neue Antwort: kurz puffern, Filter prüft die Mitschrift
    q.start(this.spielZeit); this.spielZeit += buf.duration; this.quellen.push(q); q.onended = () => { this.quellen = this.quellen.filter(x => x !== q); };
    SPRECHEN.bis = Date.now() + (this.spielZeit - jetzt) * 1000 + 700; this.ev.zustand?.('spricht');
  }
  spricht() { return this.ctx && this.ctx.currentTime < this.spielZeit + 0.3; }
  leise() { for (const q of this.quellen) { try { q.stop(); } catch {} } this.quellen = []; if (this.ctx) this.spielZeit = this.ctx.currentTime; }
  stop(grund) {
    if (this.aus) return; this.aus = true; clearTimeout(this.uhr); clearInterval(this.stilleUhr); this.leise(); if (this.t0) LiveGespraech.heuteMinuten(Math.max(1, Math.ceil((Date.now() - this.t0) / 60000)));
    try { this.ws?.close(); } catch {} try { this.proz?.disconnect(); } catch {} try { this.strom?.getTracks().forEach(t => t.stop()); } catch {} try { this.ctx?.close(); } catch {}
    if (this.mikroWeg) mikroFrei(); this.ev.ende?.(grund || 'fertig');
  }
}

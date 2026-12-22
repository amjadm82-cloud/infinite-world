/* Infinite World – Brücke zu den Geräte-Funktionen der App (iOS/Android, Capacitor).
   Spracherkennung und Sprachausgabe laufen über das Betriebssystem. Es werden keine Aufnahmen gespeichert. */
(function () {
  const CAP = window.Capacitor; if (!(CAP && CAP.isNativePlatform && CAP.isNativePlatform())) return;
  const P = n => CAP.Plugins && CAP.Plugins[n];
  document.documentElement.classList.add('native', 'native-' + CAP.getPlatform());
  // Spracherkennung mit der gleichen Schnittstelle wie die Web Speech API – das Spiel bleibt unverändert
  const SRP = P('SpeechRecognition');
  if (SRP) { class NativeSR { constructor() { this.lang = 'de-DE'; this.interimResults = false; this.maxAlternatives = 1; this.continuous = false; this._on = false; }
      async start() { if (this._on) return; this._on = true; const fire = (n, e) => { try { this['on' + n] && this['on' + n](e || {}); } catch (x) {} };
        try { let pm = await SRP.checkPermissions(); if (pm.speechRecognition !== 'granted') pm = await SRP.requestPermissions();
          if (pm.speechRecognition !== 'granted') { fire('error', { error: 'not-allowed' }); fire('end'); this._on = false; return; }
          fire('start'); const r = await SRP.start({ language: this.lang, maxResults: Math.max(3, this.maxAlternatives || 1), partialResults: false, popup: false, useOnDeviceRecognition: true });
          const m = (r && r.matches) || []; if (m.length) { const alts = m.map(t => ({ transcript: t, confidence: 1 })); alts.isFinal = true; fire('result', { results: [alts], resultIndex: 0 }); } else fire('error', { error: 'no-speech' });
        } catch (e) { fire('error', { error: /permission|denied|not.?allowed/i.test(String(e && e.message)) ? 'not-allowed' : 'no-speech' }); }
        this._on = false; fire('end'); }
      stop() { try { SRP.stop(); } catch (e) {} } abort() { this.stop(); } }
    window.SpeechRecognition = window.webkitSpeechRecognition = NativeSR; }
  // Sprachausgabe: Gerätestimme über das Betriebssystem (die Android-WebView hat oft keine eigene)
  const TTS = P('TextToSpeech');
  if (TTS) { let gen = 0; const synth = { speaking: false, pending: false, paused: false, onvoiceschanged: null, getVoices() { return []; },
      speak(u) { const g = ++gen; synth.speaking = true; try { u.onstart && u.onstart({}); } catch (e) {}
        TTS.speak({ text: String(u.text || ''), lang: u.lang || 'de-DE', rate: u.rate || 1, pitch: u.pitch || 1, volume: u.volume != null ? u.volume : 1, category: 'playback' }).catch(() => {}).then(() => { if (g !== gen) return; synth.speaking = false; try { u.onend && u.onend({}); } catch (e) {} }); },
      cancel() { gen++; synth.speaking = false; TTS.stop().catch(() => {}); }, pause() {}, resume() {} };
    try { Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true }); } catch (e) { window.speechSynthesis = synth; } }
  if (!window.SpeechSynthesisUtterance) window.SpeechSynthesisUtterance = function (t) { this.text = t; this.lang = 'de-DE'; this.rate = 1; this.pitch = 1; };
  // App im Hintergrund: Ton aus
  const App = P('App'); if (App) App.addListener('appStateChange', s => { if (!s.isActive) { try { window.speechSynthesis.cancel(); } catch (e) {} } });
})();

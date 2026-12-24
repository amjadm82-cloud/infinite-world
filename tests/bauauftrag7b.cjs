// Test Bauauftrag 7 Teil B: Live-Gespräch mit Rayan (Gemini Live über den Vermittler) – mit nachgebautem Vermittler,
// Eltern-Schalter, Kinder-Filter (DE/AR), Gratis-/bezahlte Stufe, ohne Internet freundliche feste Sätze.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag7b.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ ...devices[geraet], permissions: ['microphone'] }); await bedienen(ctx);
  // Text-Fragen an den Vermittler (POST /modell/…): Antwort je nach Frage
  await ctx.route(/rayan\.mmchad99\.workers\.dev\/modell\//, route => {
    const body = route.request().postData() || ''; const messer = /Messer/.test(body);
    route.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: messer ? 'Ein Messer ist scharf.' : 'Die Bank ist gleich um die Ecke!' }] } }] }) });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false }));
    window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 50); };
    // nachgebauter Vermittler: antwortet wie tools/rayan-vermittler/worker.js
    window.__ws = []; window.__antwort = null;
    class FakeWS {
      constructor(url) { this.url = url; this.readyState = 0; this.gesendet = 0; if (/peerjs/.test(url)) { this.peer = true; return; } window.__ws.push(this); setTimeout(() => { this.readyState = 1; this.onopen?.(); this.an({ bereit: true }); }, 50); }
      an(o) { this.onmessage?.({ data: JSON.stringify(o) }); }
      send(x) { const d = JSON.parse(x); if (!d.ton) return; this.gesendet++; if (this.gesendet === 3 && window.__antwort) { const a = window.__antwort; window.__antwort = null; setTimeout(() => a.forEach(o => this.an(o)), 30); } }
      close() { this.readyState = 3; }
    }
    window.WebSocket = FakeWS;
  });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a);
  const zu = () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); });
  const ton = await G(() => { const n = 2400, a = new Int16Array(n); for (let i = 0; i < n; i++) a[i] = Math.sin(i / 8) * 8000; let s = ''; new Uint8Array(a.buffer).forEach(c => s += String.fromCharCode(c)); return btoa(s); });
  const rayanAuf = async () => { await zu(); await G(() => window.__iw.rayanPanel()); await warte(500); };
  const antwortText = () => G(() => document.getElementById('rayan-antwort')?.textContent || '');

  // ---------- Eltern-Schalter ----------
  await rayanAuf();
  ok('Knopf «Mit Rayan reden» im Rayan-Fenster', await G(() => /Mit Rayan reden/.test(document.getElementById('live-knopf')?.textContent || '')));
  await G(() => document.getElementById('live-knopf').click()); await warte(400);
  ok('Ohne Eltern-Erlaubnis: kein Live, freundlicher Hinweis', /Mama oder Papa/.test(await antwortText()) && (await G(() => window.__ws.length)) === 0, await antwortText());
  await G(() => { const i = document.querySelector('.rayan-feld'); i.value = 'Wo ist die Bank?'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }); await warte(800);
  ok('Ohne Erlaubnis: auch Text-Fragen nur mit festen Sätzen', /Mama oder Papa/.test(await antwortText()), await antwortText());
  await zu(); await G(() => window.__iw.einstellungen()); await warte(400);
  ok('Einstellungen: Eltern-Schalter «Rayan-KI» (aus)', await G(() => /aus/i.test(document.getElementById('ki-status')?.textContent || '')));
  const frage = await G(() => { [...document.querySelectorAll('#panel-inhalt button')].find(x => /ändern/i.test(x.textContent) && x.parentElement.querySelector('#ki-status')).click(); return document.querySelector('.knopf-reihe:not([hidden]) .info-zeile')?.textContent; });
  await G(() => { const f = document.getElementById('eltern-antwort'); f.value = '1'; [...f.parentElement.querySelectorAll('button')].find(x => x.textContent === 'OK').click(); }); await warte(200);
  ok('Falsche Rechnung: bleibt aus', await G(() => !JSON.parse(localStorage.getItem('iw-einstellungen')).kiErlaubt));
  await G(() => { const f = document.getElementById('eltern-antwort'), m = f.parentElement.textContent.match(/(\d+)\s*[×x·*]\s*(\d+)/); f.value = String(m[1] * m[2]); [...f.parentElement.querySelectorAll('button')].find(x => x.textContent === 'OK').click(); }); await warte(300);
  ok('Richtige Rechnung: KI erlaubt (gespeichert)', await G(() => JSON.parse(localStorage.getItem('iw-einstellungen')).kiErlaubt === true && /an/i.test(document.getElementById('ki-status').textContent)));
  await p.screenshot({ path: `${out}/b7-eltern-ki.png` });

  // ---------- Live-Gespräch Deutsch ----------
  await rayanAuf();
  await G(t => { window.__antwort = [{ du: 'Wie heisst du?' }, { rayan: 'Ich bin Rayan! ' }, { ton: t, rate: 24000 }, { rayan: 'Wollen wir zur Rakete?' }, { ton: t, rate: 24000 }, { fertig: true }]; }, ton);
  await G(() => document.getElementById('live-knopf').click());
  for (let i = 0; i < 30 && !/Rakete/.test(await antwortText()); i++) await warte(300);
  const de = await G(() => ({ url: window.__ws[0]?.url, gesendet: window.__ws[0]?.gesendet, antwort: document.getElementById('rayan-antwort').textContent, du: document.getElementById('rayan-du').textContent, quellen: window.__iw.live?.quellen?.length || 0, ktext: document.getElementById('live-knopf').textContent }));
  ok('Live verbindet über den Vermittler (wss, Gratis-Stufe, Deutsch)', /^wss:\/\/rayan\.mmchad99\.workers\.dev\/live\?stufe=gratis&modell=gemini-[^&]+&sprache=de$/.test(de.url || ''), de.url);
  ok('Mikrofon-Ton wird gesendet (16 kHz)', de.gesendet >= 3, String(de.gesendet));
  ok('Kind sieht, was es gesagt hat, und Rayans Antwort', /Wie heisst du/.test(de.du) && /Ich bin Rayan! Wollen wir zur Rakete\?/.test(de.antwort), de.du + ' / ' + de.antwort);
  ok('Rayans Stimme wird abgespielt', await G(() => (window.__iw.live?.spielZeit || 0) > 0));
  await p.screenshot({ path: `${out}/b7-live-de.png` });
  // Filter: KI-Antwort mit gesperrtem Wort → nichts abspielen, freundlicher Satz
  await G(t => { const w = window.__ws[0]; w.an({ rayan: 'Eine Pistole ' }); w.an({ ton: t, rate: 24000 }); w.an({ fertig: true }); }, ton); await warte(200);
  const f1 = await G(() => ({ a: document.getElementById('rayan-antwort').textContent, z: window.__iw.liveFilterZahl || 0, q: window.__iw.live?.quellen?.length || 0 }));
  ok('Filter: gesperrte KI-Antwort wird nicht gezeigt und nicht abgespielt', /Darüber rede ich nicht/.test(f1.a) && f1.z === 1 && f1.q === 0, JSON.stringify(f1));
  await G(t => { const w = window.__ws[0]; w.an({ du: 'Wo wohnst du?' }); w.an({ rayan: 'Ich wohne' }); w.an({ ton: t, rate: 24000 }); w.an({ fertig: true }); }, ton); await warte(200);
  ok('Filter: Frage nach persönlichen Daten → Rayan antwortet nicht', (await G(() => window.__iw.liveFilterZahl)) === 2 && /Darüber rede ich nicht/.test(await antwortText()));
  await G(() => window.__ws[0].an({ filter: 'ki' })); await warte(100);
  ok('Filter-Signal vom Vermittler wird befolgt', (await G(() => window.__iw.liveFilterZahl)) === 3);
  await G(() => document.getElementById('live-knopf').click()); await warte(300);
  ok('«Fertig reden» beendet das Gespräch (Mikrofon frei)', await G(() => !window.__iw.live && /Mit Rayan reden/.test(document.getElementById('live-knopf').textContent)));

  // ---------- Arabisch + bezahlte Stufe ----------
  await G(async () => { const i = await import('./src/i18n.js'); i.setLang('ar'); window.__iw.CFG.ki.stufe = 'bezahlt'; });
  await G(() => { window.__antwort = [{ du: 'ما اسمك؟' }, { rayan: 'أنا ريان! ' }, { fertig: true }]; });
  await rayanAuf();
  await G(() => document.getElementById('live-knopf').click());
  for (let i = 0; i < 30 && !/أنا ريان/.test(await antwortText()); i++) await warte(300);
  const ar = await G(() => ({ url: window.__ws.at(-1)?.url, antwort: document.getElementById('rayan-antwort').textContent }));
  ok('Live auf Arabisch, bezahlte Stufe (stufe=bezahlt, sprache=ar)', /stufe=bezahlt&.*sprache=ar$/.test(ar.url || '') && /أنا ريان/.test(ar.antwort), JSON.stringify(ar));
  await G(t => { const w = window.__ws.at(-1); w.an({ rayan: 'هذا السلاح' }); w.an({ ton: t }); }, ton); await warte(200);
  ok('Filter auf Arabisch (mit Vorsilbe «ال»)', /لا أتحدث عن هذا/.test(await antwortText()), await antwortText());
  await G(() => document.getElementById('live-knopf').click()); await warte(200);
  await G(async () => { const i = await import('./src/i18n.js'); i.setLang('de'); window.__iw.CFG.ki.stufe = 'gratis'; });

  // ---------- Ohne Internet ----------
  await ctx.setOffline(true); await rayanAuf(); const n0 = await G(() => window.__ws.length);
  await G(() => { window.__gesagt = []; document.getElementById('live-knopf').click(); }); await warte(500);
  ok('Ohne Internet: freundlicher Hinweis, feste Sätze, keine Verbindung', /Ohne Internet/.test(await antwortText()) && (await G(() => window.__ws.length)) === n0 && /Ohne Internet/.test(await G(() => window.__gesagt.join(' '))), await antwortText());
  await G(() => [...document.querySelectorAll('#panel-inhalt button')].find(x => /Bank/.test(x.textContent))?.click()); await warte(400);
  ok('Ohne Internet: feste Antworten gehen weiter', /Bank|bank/.test(await antwortText()), await antwortText());
  await ctx.setOffline(false);

  // ---------- Text-Fragen mit Filter ----------
  await rayanAuf();
  const textFrage = async (s) => { await G(s => { const i = document.querySelector('.rayan-feld'); i.value = s; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }, s); for (let i = 0; i < 20 && /🤔/.test(await antwortText()); i++) await warte(300); return antwortText(); };
  const a1 = await textFrage('Wo ist die Bank?');
  ok('Text-Frage mit Erlaubnis: KI antwortet', /um die Ecke/.test(a1), a1);
  let a2 = ''; for (let i = 0; i < 15; i++) { await warte(1000); a2 = await textFrage('Was ist ein Messer?'); if (await G(() => /Messer/.test(document.getElementById('rayan-du').textContent))) break; }
  ok('Text-Frage mit gesperrtem Wort: freundlicher Satz statt KI-Antwort', /Darüber rede ich nicht/.test(a2) && !/scharf/.test(a2), a2);

  // ---------- Stufe umschalten ----------
  const stufe = await G(async () => { const r = await fetch('config/ki.json'); const j = await r.json(); return j.stufe; });
  ok('config/ki.json: Stufe umschaltbar (jetzt «gratis»)', stufe === 'gratis');

  ok('Keine Fehler im Browser', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ Alles grün');
  await b.close(); process.exit(fehler ? 1 : 0);
})();

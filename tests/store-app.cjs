// Test Bauauftrag 7 Teil D: Store-App (app/www) – Store-Modus, offline, Geräte-Brücke (Capacitor nachgebaut).
// Vorher: cd app && npm run www.  Aufruf: NODE_PATH=$(npm root -g) node tests/store-app.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const WWW = path.join(__dirname, '..', 'app', 'www');
const ergebnisse = []; let fehler = 0; const ok = (n, b, i = '') => { ergebnisse.push(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  if (!fs.existsSync(path.join(WWW, 'store.js'))) { console.log('❌ app/www fehlt – zuerst «cd app && npm run www»'); process.exit(1); }
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  ok('store.js wird vor dem Spiel geladen (CSP ohne Inline-Skript)', html.indexOf('store.js') > 0 && html.indexOf('store.js') < html.indexOf('src/main.js'));
  ok('KI-Stufe in der App = bezahlt', JSON.parse(fs.readFileSync(path.join(WWW, 'config/ki.json'), 'utf8')).stufe === 'bezahlt');
  ok('Keine Ryan/Adam-Links und kein Service Worker in der App', !fs.existsSync(path.join(WWW, 'ryan')) && !fs.existsSync(path.join(WWW, 'sw.js')));
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet], locale: 'de-DE' }); await bedienen(ctx, WWW);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const anfragen = []; p.on('request', r => anfragen.push(r.url()));
  await ctx.route(/rayan\.mmchad99\.workers\.dev\/modell\//, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Ein Elefant ist ein grosses Tier.' }] } }] }) }));
  await p.addInitScript(() => {
    // Capacitor nachbauen: Plattform «ios», Plugins für Spracherkennung und Sprachausgabe
    window.__tts = []; window.__srStarts = 0;
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {
      SpeechRecognition: { checkPermissions: async () => ({ speechRecognition: 'granted' }), requestPermissions: async () => ({ speechRecognition: 'granted' }),
        start: async (o) => { window.__srStarts++; window.__srLang = o.language; await new Promise(r => setTimeout(r, 100)); return { matches: [window.__hoeren || ''] .filter(Boolean) }; }, stop: async () => {} },
      TextToSpeech: { speak: async (o) => { window.__tts.push(o.text); await new Promise(r => setTimeout(r, 20)); }, stop: async () => {} },
      App: { addListener: () => {} } } };
  });
  await p.goto('https://iw.test/'); await p.waitForSelector('#spieler-wahl:not([hidden]) button', { timeout: 120000 });
  const karten = await p.$$eval('#spieler-wahl button', bs => bs.map(x => x.textContent));
  ok('Profil-Wahl nur mit Kinder-Profilen (ohne Ryan/Adam)', karten.length >= 1 && !karten.some(k => /Ryan|Adam/.test(k)), karten.join(', '));
  await p.screenshot({ path: `${out}/store-profile.png` });
  await p.click('#spieler-wahl button'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const z = await p.evaluate(async () => ({ store: !!window.IW_STORE, nativ: document.documentElement.classList.contains('native-ios'), sw: (await navigator.serviceWorker?.getRegistrations?.() || []).length,
    zusammen: JSON.parse(localStorage.getItem('iw-einstellungen') || '{}').zusammen, raum: window.__iw.CFG.spieler.raum, admin: !!document.getElementById('k-admin'), stufe: window.__iw.CFG.ki.stufe, geld: window.__iw.stand.geld }));
  ok('Store-Modus und Geräte-Brücke aktiv', z.store && z.nativ, JSON.stringify(z));
  ok('Kein Service Worker in der App', z.sw === 0);
  ok('Zusammen-Spielen aus, eigener Familien-Raum', z.zusammen !== true && /^iw-app-[a-z0-9]+$/.test(z.raum));
  ok('Sprache = Gerätesprache (kein Zwang auf Arabisch)', /^de/.test(await p.evaluate(async () => (await import('./src/i18n.js')).getLang())));
  ok('Mikrofon hört nicht dauernd zu («Rayan rufen» ab Werk aus)', await p.evaluate(() => JSON.parse(localStorage.getItem('iw-einstellungen') || '{}').rayanRufen === false || !window.__iw.rayanWach));
  ok('Kein Admin, kein Startgeld', !z.admin && z.geld === 0);
  await p.screenshot({ path: `${out}/store-spiel.png` });
  // Sprachausgabe über das Betriebssystem
  await p.evaluate(() => { const u = new SpeechSynthesisUtterance('Hallo aus der App'); speechSynthesis.speak(u); }); await warte(300);
  ok('Sprachausgabe über das Gerät (TextToSpeech)', await p.evaluate(() => window.__tts.includes('Hallo aus der App')));
  // Spracherkennung über das Betriebssystem: Wunsch sagen
  const vor = await p.evaluate(() => window.__iw.stand.autos.length);
  await p.evaluate(() => { window.__hoeren = 'ein rotes Rennauto'; window.__iw.stand.geld = 5000; });
  await p.evaluate(() => document.getElementById('k-wunsch')?.click()); await warte(400);
  await p.evaluate(() => document.getElementById('mikro')?.click());
  for (let i = 0; i < 20 && !(await p.evaluate(() => !!document.querySelector('#panel .bank-gross'))); i++) await warte(400);
  await p.evaluate(() => document.querySelector('#panel .bank-gross')?.click());
  for (let i = 0; i < 20 && (await p.evaluate(() => window.__iw.stand.autos.length)) === vor; i++) await warte(400);
  const sr = await p.evaluate(() => ({ starts: window.__srStarts, lang: window.__srLang, autos: window.__iw.stand.autos.length, geld: window.__iw.stand.geld }));
  ok('Spracherkennung über das Gerät → Wunsch erfüllt', sr.starts >= 1 && /^de/.test(sr.lang) && sr.autos === vor + 1 && sr.geld === 4000, JSON.stringify(sr));
  await p.evaluate(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); });
  // KI: ohne Eltern-Schalter aus, mit Schalter → Anfrage mit stufe=bezahlt
  ok('Rayan-KI ohne Eltern-Schalter aus', await p.evaluate(() => JSON.parse(localStorage.getItem('iw-einstellungen') || '{}').kiErlaubt !== true));
  await p.evaluate(async () => { const m = await import('./src/ki.js'); m.kiErlauben(true); try { await m.kiFrage('Was ist ein Elefant?'); } catch (e) { window.__kiFehler = String(e && (e.message || e)); } });
  await warte(500);
  const ki = anfragen.filter(u => /\/modell\//.test(u));
  ok('KI-Frage in der App mit stufe=bezahlt', ki.length >= 1 && ki.every(u => /stufe=bezahlt/.test(u)), ki[0] || (await p.evaluate(() => window.__kiFehler)));
  ok('Keine Fehler im Browser', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ Alles grün'); await b.close(); process.exit(fehler ? 1 : 0);
})();

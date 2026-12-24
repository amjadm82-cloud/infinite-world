// Test Bauauftrag 8, Nachtrag 3: realistische Polizeiwache (Empfang, Büros, Computer, Polizisten sprechen),
// Telefon mit Kontakten (Adam/Ryan/Polizei 555-POLIZEI), Polizei-Anruf freihändig, Ryan ↔ Adam auf zwei Geräten, Auflegen.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8d.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
const RAUM = 'iwtest-' + Math.random().toString(36).slice(2, 10);
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const seite = async (wer) => {
    const ctx = await b.newContext({ ...devices[geraet], permissions: ['microphone'] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript((raum) => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false })); localStorage.setItem('iw-telraum', raum);
      window.__gesagt = []; window.__tl = []; setTimeout(function w() { if (window.__iw) window.__iw.telLog = x => window.__tl.push(Math.round(performance.now()) + ' ' + x); else setTimeout(w, 200); }, 200); speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = [];
      class FakeSR { start() { setTimeout(() => { const x = window.__hoerQ.shift() || ''; if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x }], { isFinal: true })] }); this.onend?.(); }, 400); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; }, RAUM);
    await p.goto('https://iw.test/?p=' + wer); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
    const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
    return { p, errs, ctx, G };
  };
  const bis = async (G, f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(300); } return false; };
  const R = await seite('ryan'); const { p, G } = R;

  // ---------- Polizeiwache ----------
  ok('Draussen: Polizist vor der Wache', await G(() => !!window.__iw.wachePolizist));
  await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'polizei'); g.p.x = o.x + o.nx * 4; g.p.z = o.z + o.nz * 4; });
  ok('Polizist draussen grüsst mit Stimme', await bis(G, () => window.__iw.wacheGegruesst >= 1 && window.__gesagt.some(s => /Schön, dass du da bist/.test(s)), 10000));
  await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'polizei'); g.betreten(o); }); await warte(1500);
  const w = await G(() => { const i = window.__iw.innen; return { wache: !!i.wache8, figuren: i.figuren.length, sitze: i.punkte.filter(p => p.sitz).length, sprecher: i.sprecher8?.length }; });
  ok('Wache: Empfang, Büros mit Computern, Polizisten, Warteecke', w.wache && w.figuren >= 5 && w.sitze >= 3 && w.sprecher >= 4, JSON.stringify(w));
  await G(() => { const g = window.__iw; g.p.x = -2; g.p.z = 2.2; });
  ok('Polizist am Empfang spricht (Stimme)', await bis(G, () => window.__gesagt.some(s => /Willkommen auf der Polizeiwache/.test(s)), 8000));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = 6; g.rot = Math.PI; g.kamYaw = Math.PI; }); await warte(2500); await p.screenshot({ path: `${out}/b8d-wache.png` });
  await G(() => { const g = window.__iw; g.p.x = -6.9; g.p.z = 1.4; });
  ok('Polizist im Büro spricht auch', await bis(G, () => window.__gesagt.some(s => /Bericht am Computer/.test(s)), 8000));
  await G(() => window.__iw.raus()); await warte(1000);

  // ---------- Telefon: Kontakte ----------
  await G(() => window.__iw.handy.oeffnen()); await warte(300);
  ok('Handy hat Telefon-App', await G(() => !!document.getElementById('h-telefon')));
  await G(() => document.getElementById('h-telefon').click()); await warte(300);
  const k = await G(() => ({ adam: !!document.getElementById('tel-adam'), polizei: /555-POLIZEI/.test(document.getElementById('tel-polizei')?.textContent || ''), ryan: !!document.getElementById('tel-ryan') }));
  ok('Ryan: Kontakte Adam und Polizei (555-POLIZEI, keine echte Notrufnummer)', k.adam && k.polizei && !k.ryan, JSON.stringify(k));
  ok('Keine echte Notrufnummer im Telefon', await G(() => !/\b(112|117|911|999|144)\b/.test(document.getElementById('panel').textContent)));
  await p.screenshot({ path: `${out}/b8d-kontakte.png` });

  // ---------- Polizei-Anruf freihändig ----------
  await G(() => { window.__hoerQ = ['Ich habe einen Dieb gesehen', 'Danke, tschüss']; document.getElementById('tel-polizei').click(); });
  ok('Polizei meldet sich mit Stimme', await bis(G, () => window.__gesagt.some(s => /Hier ist die Spiel-Polizei/.test(s)), 30000));
  ok('Freihändig: kein Mikrofon-Knopf nötig, Polizei antwortet auf «Dieb»', await bis(G, () => window.__gesagt.some(s => /Polizeiauto vorbei/.test(s)), 30000));
  ok('Freihändig: «tschüss» → Polizei verabschiedet sich und legt auf', await bis(G, () => window.__gesagt.some(s => /Tschüss und einen schönen Tag/.test(s)) && !window.__iw.tel, 30000), JSON.stringify(await G(() => ({ v: window.__iw.telPolizeiVerlauf, tel: window.__iw.tel?.status, g: window.__gesagt.slice(-4), q: window.__hoerQ, d: window.__iw.telDbg }))));
  await G(() => { window.__hoerQ = []; window.__iw.handy.oeffnen(); document.getElementById('h-telefon').click(); document.getElementById('tel-polizei').click(); });
  await bis(G, () => window.__iw.tel?.status === 'gespraech', 8000); await warte(600); await p.screenshot({ path: `${out}/b8d-polizei-anruf.png` });
  await G(() => document.querySelector('#panel .tel-auf').click()); await warte(300);
  ok('Auflegen-Knopf beendet den Polizei-Anruf', await G(() => !window.__iw.tel && document.getElementById('panel').hidden));

  // ---------- Gast sieht keine Familie ----------
  const Gs = await seite('gast1');
  await Gs.G(() => { window.__iw.handy.oeffnen(); document.getElementById('h-telefon').click(); }); await warte(300);
  ok('Gast: nur Polizei, keine Fremden', await Gs.G(() => !document.getElementById('tel-adam') && !document.getElementById('tel-ryan') && !!document.getElementById('tel-polizei')));
  ok('Gast: kein Telefon-Netz (nur Familie)', await Gs.G(() => !window.__iw.telPeer));
  await Gs.ctx.close();

  // ---------- Zwei Geräte: Ryan ↔ Adam ----------
  const A = await seite('adam');
  await G(() => { window.__iw.CFG.ba8.telKlingelnSek = 120; }); await A.G(() => { window.__iw.CFG.ba8.telKlingelnSek = 120; });
  const bereit = await bis(G, () => window.__iw.telBereit, 25000) && await bis(A.G, () => window.__iw.telBereit, 25000);
  ok('Beide Telefone sind mit dem Telefon-Server verbunden', bereit, JSON.stringify({ r: await G(() => !!window.__iw.telPeer), a: await A.G(() => !!window.__iw.telPeer) }));
  if (bereit) {
    await G(() => { const g = window.__iw; g.handy.oeffnen(); document.getElementById('h-telefon').click(); document.getElementById('tel-adam').click(); });
    ok('Ryan ruft an → Freizeichen', await G(() => window.__iw.tel?.status === 'waehlt'));
    ok('Adam: es klingelt «Ryan ruft an!»', await bis(A.G, () => window.__iw.tel?.status === 'klingelt' && /Ryan ruft an/.test(document.getElementById('tel-titel')?.textContent || ''), 20000));
    await A.p.screenshot({ path: `${out}/b8d-adam-klingelt.png` });
    await A.G(() => document.querySelector('#panel .tel-an').click());
    ok('Adam nimmt an → beide im Gespräch (freihändig)', await bis(G, () => window.__iw.tel?.status === 'gespraech', 45000) && await A.G(() => window.__iw.tel?.status === 'gespraech' && /Freihändig/.test(document.getElementById('panel').textContent)), JSON.stringify({ r: await G(() => window.__iw.tel?.status), a: await A.G(() => [window.__iw.tel?.status, window.__tl]), rl: await G(() => window.__tl) }));
    const ton = await bis(G, () => window.__iw.tel?.tonDa, 45000) && await bis(A.G, () => window.__iw.tel?.tonDa, 45000);
    ok('Sprache wird übertragen (Audio-Strom kommt auf beiden Geräten an)', ton, JSON.stringify({ r: await G(() => [window.__iw.tel?.call?.peerConnection?.iceConnectionState, !!window.__iw.tel?.stream]), a: await A.G(() => [window.__iw.tel?.call?.peerConnection?.iceConnectionState, !!window.__iw.tel?.stream]) }));
    await warte(800); await p.screenshot({ path: `${out}/b8d-ryan-gespraech.png` });
    await G(() => document.querySelector('#panel .tel-auf').click());
    ok('Ryan legt auf → bei Adam ist der Anruf auch beendet', await bis(A.G, () => !window.__iw.tel && window.__iw.telLetztes?.vonAnderem, 45000) && await G(() => !window.__iw.tel));
    await warte(1500);
    // umgekehrt: Adam ruft Ryan an, Ryan lehnt erst ab, dann nimmt er an
    await A.G(() => { const g = window.__iw; g.handy.oeffnen(); document.getElementById('h-telefon').click(); document.getElementById('tel-ryan').click(); });
    ok('Adam ruft Ryan an → bei Ryan klingelt es', await bis(G, () => window.__iw.tel?.status === 'klingelt', 45000));
    await G(() => document.querySelector('#panel .tel-ab').click());
    ok('Ryan lehnt ab → Adam bekommt «kann gerade nicht»', await bis(A.G, () => !window.__iw.tel && window.__iw.telLetztes?.grund === 'abgelehnt', 45000));
    await warte(1500);
    await A.G(() => { const g = window.__iw; g.handy.oeffnen(); document.getElementById('h-telefon').click(); document.getElementById('tel-ryan').click(); });
    await bis(G, () => window.__iw.tel?.status === 'klingelt', 45000); await G(() => document.querySelector('#panel .tel-an').click());
    ok('Adam ruft Ryan an → Ryan nimmt an → Gespräch', await bis(A.G, () => window.__iw.tel?.status === 'gespraech', 45000) && await G(() => window.__iw.tel?.status === 'gespraech'));
    await A.G(() => document.querySelector('#panel .tel-auf').click());
    ok('Adam legt auf → bei Ryan beendet', await bis(G, () => !window.__iw.tel, 45000));
  }
  ok('Keine JS-Fehler', R.errs.length === 0 && A.errs.length === 0, [...R.errs, ...A.errs].slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); await b.close(); process.exit(fehler ? 1 : 0);
})();

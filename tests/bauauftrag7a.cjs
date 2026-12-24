// Test Bauauftrag 7 Teil A: Polizei spricht (Regel-Nummer, «Ihr habt den Falschen» mit Antwort), Mikrofon stört die Stimme nicht,
// Sterne mit sichtbarer Belohnung, Rakete «Aussteigen» im All (herumlaufen, Dinge ansehen, nicht festsitzen), Gespräch an der Haustür.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag7a.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen' }));
    class FakeSR { start() { window.__srAktiv = (window.__srAktiv || 0) + 1; this.T = setTimeout(() => { const txt = window.__hoeren ?? ''; if (txt) this.onresult?.({ results: [[{ transcript: txt }]] }); window.__srAktiv--; this.onend?.(); }, this.continuous ? 4000 : 150); } stop() {} abort() { clearTimeout(this.T); window.__srAktiv--; this.onend?.(); } }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
    window.__gesagt = []; window.__mitMikro = 0;
    const spk = () => { speechSynthesis.speak = u => { window.__gesagt.push(u.text); if (window.__srAktiv > 0) window.__mitMikro++; setTimeout(() => u.onend?.(), 80); }; };
    if ('speechSynthesis' in window) spk();
  });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a); await G(() => clearTimeout(window.__iw.ballone.T));
  const zu = () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); });
  const gesagt = () => G(() => window.__gesagt.join(' | '));

  // ---------- A1 Polizei spricht ----------
  await G(() => { window.__gesagt = []; window.__iw.gefaengnisPanel({ art: 'regel', nr: 3 }); });
  let g1 = ''; for (let i = 0; i < 40 && !/(Regel Nummer|rule number|القاعدة رقم) 3/.test(g1); i++) { await warte(400); g1 = await gesagt(); }
  ok('Polizei spricht laut und nennt die Regel («Regel Nummer 3»)', /(Regel Nummer|rule number|القاعدة رقم) 3/.test(g1), g1.slice(0, 120));
  const de = await G(async () => { const i = await import('./src/i18n.js'); return i.T.de.regel_gebrochen; });
  ok('Deutscher Satz: «Du hast Regel Nummer … gebrochen»', /Du hast Regel Nummer \{nr\} gebrochen/.test(de), de);
  await p.screenshot({ path: `${out}/b7-polizei-regel.png` });
  await zu(); await warte(400);
  // Mikrofon im Hintergrund darf die Stimme nicht stumm machen
  const mik = await G(async () => { const g = window.__iw; g.wachPause = 0; g.rayanWachJetzt?.(); await new Promise(r => setTimeout(r, 300)); const vor = !!g.rayanWach; window.__mitMikro = 0; g.sprechblase; const s = await import('./src/sound.js'); s.sprich(null, 'Test Satz für die Polizei'); await new Promise(r => setTimeout(r, 200)); return { vor, danach: !!g.rayanWach, mitMikro: window.__mitMikro }; });
  ok('Beim Sprechen ist das Mikrofon aus (iPad-Stimme nicht stumm)', mik.vor && !mik.danach && mik.mitMikro === 0, JSON.stringify(mik));
  // «Ihr habt den Falschen»
  await zu(); await warte(1500);
  for (const [z, soll] of [[0.1, 'frei'], [0.9, 'bleibt']]) {
    await G(z => { const g = window.__iw; g.schutzBis = 0; if (!g.stand.gefaengnis) g.insGefaengnis({ art: 'regel', nr: 2 }); window.__gesagt = []; window.__r = Math.random; Math.random = () => z; g.falscherSatz('Ihr habt den Falschen!'); Math.random = window.__r; }, z);
    let r; for (let i = 0; i < 40; i++) { await warte(400); r = await G(() => ({ frei: !window.__iw.stand.gefaengnis, gesagt: window.__gesagt.join(' | ') })); if (/👮/.test(r.gesagt)) break; }
    if (soll === 'frei') ok('«Ihr habt den Falschen» → Polizei glaubt es und sagt «Lauf nach Hause …»', r.frei && /(Lauf nach Hause, bevor die Polizei dich fängt|Run home before the police|اركض إلى البيت)/.test(r.gesagt), r.gesagt.slice(0, 160));
    else ok('… manchmal glaubt sie es nicht (gesprochen)', !r.frei && /(glaube ich dir nicht|don't believe you|لا أصدّقك)/.test(r.gesagt), r.gesagt.slice(0, 160));
  }
  await G(() => { const g = window.__iw; g.freilassen(); if (g.wo === 'innen') g.raus(); }); await warte(500); await zu();

  // ---------- A2 Sterne ----------
  await G(() => { const g = window.__iw, r = g.rakete; g.p.x = r.ort.x + 3; g.p.z = r.ort.z; r.aktiv = true; r.hud(true); r.insAll(); clearTimeout(r.wortT); r.wort.weg?.(); }); await warte(1500);
  const st = await G(async () => { const g = window.__iw, r = g.rakete, st = g.stand; const w0 = st.freiWuensche || 0, g0 = st.geld; const m = r.sterneListe[0]; m.position.copy(r.pos).add({ x: 0, y: 0, z: -10 }); r.allFrame(0.016);
    await new Promise(q => setTimeout(q, 100)); const el = document.querySelector('.stern-belohnung'); return { wunsch: (st.freiWuensche || 0) - w0, geld: st.geld - g0, text: el?.textContent, sichtbar: !!el && getComputedStyle(el).display !== 'none', info: document.getElementById('rk-info').textContent }; });
  ok('Stern einsammeln: +1 Wunsch und +100 Münzen', st.wunsch >= 1 && st.geld === 100 * st.wunsch, JSON.stringify(st));
  ok('Grosse sichtbare Belohnung beim Einsammeln', st.sichtbar && /\+1/.test(st.text) && /\+100/.test(st.text), st.text);
  ok('Geld im All sichtbar', /🪙/.test(st.info), st.info);
  await warte(300); await p.screenshot({ path: `${out}/b7-stern-belohnung.png` });
  const fang = await G(() => { const r = window.__iw.rakete; const m = r.sterneListe[1]; m.position.copy(r.pos).add({ x: 0, y: 0, z: -80 }); let n = r.sterneGefangen; for (let i = 0; i < 30; i++) r.allFrame(0.05); return r.sterneGefangen - n; });
  ok('Sterne in der Nähe fliegen zur Rakete (leichter zu fangen)', fang >= 1, String(fang));

  // ---------- A3 Aussteigen ----------
  ok('Grüner Knopf «Aussteigen» im All', await G(() => { const b = document.getElementById('rk-aus'); return !!b && !b.hidden && b.classList.contains('gruen') && /(Aussteigen|Get out|اخرج)/.test(b.textContent); }));
  await G(() => { window.__iw.rakete.aufMond = true; document.getElementById('rk-aus').click(); }); await warte(400); // Bauauftrag 8: Boden gibt es nur noch auf dem Mond
  const aus = await G(() => { const g = window.__iw, r = g.rakete, R = g.renderer, rr = R.render; R.render = () => {}; const a0 = { ...r.astroP };
    g.eingabe.x = 0; g.eingabe.y = 1; for (let i = 0; i < 200; i++) { g.eingabe.y = 1; g.eingabe.x = 0; r.aussenFrame(0.05); }
    const weit = Math.hypot(r.astroP.x, r.astroP.z); r.astroSprung = true; let maxY = 0; for (let i = 0; i < 60; i++) { g.eingabe.y = 0; r.aussenFrame(0.05); maxY = Math.max(maxY, r.astroP.y); }
    for (let i = 0; i < 200; i++) r.aussenFrame(0.05);
    // zum Fernrohr laufen
    r.astroP.x = 6; r.astroP.z = -3.5; g.eingabe.y = 0; r.aussenFrame(0.05); R.render = rr;
    return { phase: r.phase, bewegt: Math.hypot(r.astroP.x - a0.x, r.astroP.z - a0.z) > 1, weit: +weit.toFixed(2), R0: r.aufMond ? r.mondGrenze : r.deckR, maxY: +maxY.toFixed(2), unten: r.astroP.y, gesehen: [...r.gesehen], knopf: document.getElementById('rk-aus').textContent }; });
  ok('Aussteigen: draussen herumlaufen', aus.phase === 'aussen' && aus.bewegt, JSON.stringify(aus));
  ok('Nicht wegfliegen / festsitzen: Geländer hält, Sprung kommt zurück', aus.weit < aus.R0 && aus.maxY > 1 && aus.unten === 0, JSON.stringify(aus));
  ok('Dinge ansehen: Fernrohr erklärt', aus.gesehen.includes('fernrohr') && (await warte(300), /(Fernrohr|telescope|منظار)/.test(await gesagt())));
  await G(() => { const r = window.__iw.rakete; r.astroP.x = -4; r.astroP.z = 2; r.astroYaw = 2.3; r.kamPos = null; }); await warte(2500); await p.screenshot({ path: `${out}/b7-aussteigen-all.png` });
  await G(() => document.getElementById('rk-aus').click()); await warte(300);
  ok('Wieder einsteigen und weiterfliegen', await G(() => window.__iw.rakete.phase === 'all' && /(Aussteigen|Get out|اخرج)/.test(document.getElementById('rk-aus').textContent)));
  await G(() => { document.getElementById('rk-aus').click(); }); await warte(200);
  await G(() => window.__iw.rakete.landen()); for (let i = 0; i < 40 && (await G(() => window.__iw.rakete.aktiv)); i++) await warte(500);
  ok('Landen geht auch nach dem Aussteigen', !(await G(() => window.__iw.rakete.aktiv)));

  // ---------- A4 Gespräch an der Haustür ----------
  const aufraeumen = async () => { await warte(1500); for (let i = 0; i < 4; i++) { await zu(); await warte(300); } await G(() => { const g = window.__iw; g.freilassen(); if (g.wo === 'innen') g.raus(); }); await zu(); await G(() => { window.__iw.schutzBis = Date.now() + 1e7; }); };
  const tuer = async (knoepfe, z) => {
    await aufraeumen();
    await G(z => { window.__r = Math.random; Math.random = () => z; window.__iw.tuerErgebnis = null; window.__iw.geschichte.s = { schritt: 'klopft' }; window.__iw.geschichte.tuerAuf(); }, z); for (let i = 0; i < 20 && !(await G(() => !!document.getElementById('tuer-pol'))); i++) await warte(300);
    const titel = await G(() => document.getElementById('tuer-pol') ? document.getElementById('panel-titel').textContent : 'ohne Gespräch: ' + document.getElementById('panel-titel').textContent);
    for (const k of knoepfe) { for (let i = 0; i < 30 && !(await G(k => !!document.getElementById(k), k)); i++) await warte(300); await G(k => document.getElementById(k)?.click(), k); }
    for (let i = 0; i < 30 && !(await G(() => window.__iw.tuerErgebnis)); i++) await warte(300);
    await warte(900); const r = await G(() => ({ erg: window.__iw.tuerErgebnis, verlauf: window.__iw.tuerVerlauf.length, gef: !!window.__iw.stand.gefaengnis })); await G(() => { Math.random = window.__r; }); return { titel, ...r };
  };
  const t1 = await tuer(['tuer-ja', 'tuer-versprechen'], 0.5);
  ok('Tür öffnen → echtes Gespräch (Polizei fragt, Kind antwortet, nachfragen)', /(Polizei an der Tür|Police at the door|الشرطة عند الباب)/.test(t1.titel) && t1.verlauf >= 4, JSON.stringify(t1));
  ok('Ehrlich → nur Verwarnung, kein Gefängnis', t1.erg === 'gut' && !t1.gef, JSON.stringify(t1));
  await G(() => { window.__iw.tuerErgebnis = null; window.__iw.geschichte.s = { schritt: 'klopft' }; window.__iw.geschichte.tuerAuf(); }); await warte(1500);
  await p.screenshot({ path: `${out}/b7-tuer-gespraech.png` });
  const t2 = await tuer(['tuer-nein', 'tuer-zuhause'], 0.1);
  ok('«Ich war es nicht» → manchmal glaubt sie es', t2.erg === 'gut' && !t2.gef, JSON.stringify(t2));
  const t3 = await tuer(['tuer-nein', 'tuer-zuhause'], 0.9);
  await warte(1000); await zu();
  ok('… manchmal nicht → mit auf die Wache', t3.erg === 'schlecht', JSON.stringify(t3));
  // Gesprochener Text statt Knopf: Mikrofon
  await aufraeumen();
  await G(() => { window.__iw.tuerErgebnis = null; window.__iw.geschichte.s = { schritt: 'klopft' }; window.__iw.geschichte.tuerAuf(); }); await warte(800);
  for (let i = 0; i < 30 && !(await G(() => !!document.querySelector('#tuer-knoepfe .gross-mic'))); i++) await warte(300);
  const vorMic = await G(() => document.getElementById('panel').hidden ? 'zu' : document.getElementById('panel-titel').textContent + ' / ' + document.getElementById('panel-inhalt')?.textContent.slice(0, 80));
  if (!(await G(() => !!document.querySelector('#tuer-knoepfe .gross-mic')))) console.log('Kein Mikro-Knopf:', vorMic);
  await G(() => { window.__hoeren = 'Ja das war ich, tut mir leid'; document.querySelector('#tuer-knoepfe .gross-mic')?.click(); });
  for (let i = 0; i < 40 && !(await G(() => window.__iw.tuerVerlauf.length >= 3)); i++) await warte(300);
  for (let i = 0; i < 30 && !(await G(() => !!document.querySelector('#tuer-knoepfe .gross-mic'))); i++) await warte(300);
  await G(() => { window.__hoeren = 'Versprochen'; document.querySelector('#tuer-knoepfe .gross-mic')?.click(); }); 
  for (let i = 0; i < 30 && !(await G(() => window.__iw.tuerErgebnis)); i++) await warte(300); await G(() => { window.__hoeren = ''; });
  ok('Gespräch geht auch mit dem Mikrofon', (await G(() => window.__iw.tuerErgebnis)) === 'gut', await G(() => JSON.stringify(window.__iw.tuerVerlauf)));

  ok('Keine Fehler im Browser', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ Alles grün');
  await b.close(); process.exit(fehler ? 1 : 0);
})();

// Test Bauauftrag 8: Admin-Wunsch sichtbar, Hacker-Rakete auf leere Wache, Gesprächszimmer, echte Möbel + Sitzen,
// Polizeiwache, Telefon, Tanz per Name, Tanz-Duell.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const nur = process.argv[4] || '';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
const bis = async (G, f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(250); } return false; };
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const seite = async (wer, extra = {}) => {
    const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript((extra) => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false, ...extra }));
      window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); };
      class FakeSR { start() { setTimeout(() => { const x = window.__hoeren || ''; window.__hoerZahl = (window.__hoerZahl || 0) + 1; if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x }], { isFinal: true })] }); this.onend?.(); }, 120); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; }, extra);
    await p.goto('https://iw.test/?p=' + wer); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
    return { p, errs, ctx, G: (f, a) => p.evaluate(f, a) };
  };
  const { p, errs, G } = await seite('ryan');
  await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });

  if (!nur || nur.includes('admin')) {
    // ---------- 1) Admin-Wunsch: Hund und Krone je zweimal, sichtbar ----------
    await G(() => window.__iw.adminPanel()); await warte(300);
    const wunsch = async (wort) => { await G(w => { window.__hoeren = w; }, wort); await G(() => document.getElementById('admin-mic').click()); await bis(G, () => /✨|🤔/.test(document.getElementById('admin-aus')?.textContent || ''), 5000);
      const r = await G(() => ({ aus: document.getElementById('admin-aus').textContent, geh: document.getElementById('admin-gehoert').textContent, n: (window.__iw.adminDinge || []).filter(x => x.gr.parent).length, log: window.__iw.adminLog.at(-1) }));
      await G(() => { document.getElementById('admin-aus').textContent = ''; }); return r; };
    const h1 = await wunsch('كلب'); const h2 = await wunsch('كلب');
    ok('Admin: «Hund» 1× erscheint sichtbar', /✨/.test(h1.aus) && h1.n === 1 && h1.log.erkannt && h1.log.sichtbar, JSON.stringify(h1).slice(0, 200));
    ok('Admin: «Hund» 2× → zweiter Hund (andere Farbe), keine «schon»-Meldung', /Nr\. 2/.test(h2.aus) && h2.n === 2 && !/schon|عندك/.test(h2.aus) && h2.log.farbe !== h1.log.farbe, JSON.stringify(h2).slice(0, 200));
    const k1 = await wunsch('Krone'); const k2 = await wunsch('Krone');
    ok('Admin: «Krone» 2× → zwei verschiedene Kronen sichtbar', k1.n === 3 && k2.n === 4 && /Nr\. 2/.test(k2.aus) && k1.log.farbe !== k2.log.farbe, `${k1.log.farbe} / ${k2.log.farbe}`);
    ok('Admin: Kopf-Krone hat neue Farbe', await G(() => window.__iw.stand.kleider.hut === 'krone' && !!window.__iw.stand.kleider.hutFarbe));
    ok('Admin: Spracherkennung wird geloggt (gehört + erkannt)', h1.log.gehoert === 'كلب' && /Gehört/.test(h1.geh) && (await G(() => window.__iw.adminLog.length)) >= 4);
    await warte(700); await G(() => document.getElementById('panel-zu').click()); await warte(300);
    await p.screenshot({ path: `${out}/b8-admin.png` });
  }

  if (!nur || nur.includes('moebel')) {
    // ---------- Möbel + Sitzen ----------
    await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1500);
    const info = await G(() => { const g = window.__iw, i = g.innen; return { m8: !!i.moebel8, sitz: i.punkte.filter(x => x.sitz).map(x => x.sitz) }; });
    ok('Möbel: echte Möbel im Haus (Hacker-Tisch, Sofa, Sessel, Bett, Stühle)', info.m8 && info.sitz.includes('hacker') && info.sitz.includes('liegen') && info.sitz.filter(x => x === 'sitzen').length >= 4, JSON.stringify(info.sitz));
    const farben = await G(() => { const s = new Set(); window.__iw.innen.scene.traverse(o => { if (o.isMesh && o.material?.color) s.add(o.material.color.getHexString()); if (o.material?.map) s.add('tex'); }); return [...s].length; });
    ok('Möbel: viele Farben/Materialien (nicht einfarbig)', farben > 20, farben + ' Farben');
    // Hacker-Ecke fotografieren
    await G(() => { const g = window.__iw, pk = g.innen.punkte.find(x => x.sitz === 'hacker'); g.p.x = pk.x + 1.5; g.p.z = pk.z + 1.5; g.p.rot = Math.PI * 1.2; g.kam.yaw = g.p.rot; g.kam.dist = 2.5; }); await warte(900);
    await p.screenshot({ path: `${out}/b8-hacker-zimmer.png` });
    const sitzTest = async (art, idx = 0) => {
      await G(([a, i]) => { const g = window.__iw, pk = g.innen.punkte.filter(x => x.sitz === a)[i]; g.p.x = pk.x; g.p.z = pk.z; g.aktionBestimmen(); }, [art, idx]); await warte(150);
      const knopf = await G(() => document.getElementById('k-aktion').textContent);
      await G(() => window.__iw.aktion?.f()); await warte(700);
      const sitzt = await G(() => { const g = window.__iw, f = g.fig.group; return { sitz: g.sitz?.sitz, y: +f.position.y.toFixed(2), rx: +f.rotation.x.toFixed(2), auf: !document.getElementById('k-aufstehen')?.hidden }; });
      await p.screenshot({ path: `${out}/b8-sitzen-${art}${idx}.png` });
      await G(() => document.getElementById('k-aufstehen').click()); await warte(400);
      const steht = await G(() => { const g = window.__iw; return { sitz: !!g.sitz, y: g.fig.group.position.y, auf: document.getElementById('k-aufstehen').hidden }; });
      return { knopf, sitzt, steht };
    };
    await G(() => { window.__iw.stand.beruf = 'alle'; });
    const s1 = await sitzTest('sitzen', 3); ok('Sitzen: Stuhl → sitzt, «Aufstehen» → steht', /Sitzen/.test(s1.knopf) && s1.sitzt.sitz === 'sitzen' && s1.sitzt.auf && !s1.steht.sitz && s1.steht.auf, JSON.stringify(s1));
    const s2 = await sitzTest('sitzen', 0); ok('Sitzen: Sofa → sitzt und steht wieder auf', s2.sitzt.sitz === 'sitzen' && !s2.steht.sitz, JSON.stringify(s2.sitzt));
    const s3 = await sitzTest('liegen', 0); ok('Liegen: Bett → liegt (waagrecht), «Aufstehen» → steht', /Hinlegen/.test(s3.knopf) && s3.sitzt.sitz === 'liegen' && Math.abs(s3.sitzt.rx + 1.57) < 0.05 && !s3.steht.sitz, JSON.stringify(s3));
    await G(() => { const g = window.__iw, pk = g.innen.punkte.find(x => x.sitz === 'hacker'); g.p.x = pk.x; g.p.z = pk.z; g.aktionBestimmen(); g.aktion.f(); }); 
    ok('Hacker-Schreibtisch: hinsetzen startet Hacker-Arbeit', await bis(G, () => !!document.getElementById('hack-schirm'), 4000));
    await p.screenshot({ path: `${out}/b8-hacker-arbeit.png` });
    await warte(5500); await G(() => { const g = window.__iw; g.aufstehen(); if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); g.raus(); }); await warte(1200);
  }

  if (!nur || nur.includes('rakete')) {
    // ---------- 2) Hacker an der Tür → Polizei glaubt nicht → Rakete → Wache fällt → baut sich auf ----------
    await G(() => { const g = window.__iw; g.CFG.regeln.tuerGlaubt = 0; g.CFG.w7 = { wacheAufbauMin: 0.35 }; g.CFG.ba8 = { ...(g.CFG.ba8 || {}), polizeiKommtSek: 3, einsturzSek: 5 }; g.CFG.ba9.hackerNeu = false; g.stand.gefaengnis = null; g.stand.w7.wachenRaketen = 0; g.hackerTuerBald = true;
      const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); });
    ok('Hacker: Polizei klingelt an der Tür', await bis(G, () => !!document.getElementById('tuer-pol'), 12000));
    await bis(G, () => !!document.getElementById('tuer-nein'), 8000); await G(() => document.getElementById('tuer-nein').click());
    await bis(G, () => !!document.getElementById('tuer-zuhause'), 8000); await G(() => document.getElementById('tuer-zuhause').click());
    ok('Hacker: Polizei glaubt nicht → Rakete fliegt (Kamera fliegt mit)', await bis(G, () => !!window.__iw.wacheFlug && !!window.__iw.wacheFilm, 20000));
    ok('Hacker: Wache ist leer, keiner im Gefängnis', await G(() => { const g = window.__iw; return !g.stand.gefaengnis && g.wo === 'welt' && g.wacheLeer(); }));
    await warte(1200); await p.screenshot({ path: `${out}/b8-rakete-flug.png` });
    ok('Rakete trifft: Wache fällt wie Blöcke zusammen', await bis(G, () => window.__iw.wacheKaputt?.phase === 'fallen' && window.__iw.wacheKaputt.teile.length > 20, 40000));
    await warte(1800); await p.screenshot({ path: `${out}/b8-wache-kaputt.png` });
    // ---------- 3) Gesprächszimmer ----------
    ok('Polizei kommt → Gesprächszimmer (kein Gefängnis)', await bis(G, () => !!window.__iw.gz && !!document.getElementById('gz-pol'), 45000));
    ok('Gesprächszimmer: kein Gefängnis-Zustand', await G(() => !window.__iw.stand.gefaengnis));
    await bis(G, () => /Warum hast du die Rakete/.test(document.getElementById('gz-pol')?.textContent || ''), 8000);
    await p.screenshot({ path: `${out}/b8-gespraechszimmer.png` });
    // freie Antwort per Sprache (offenes Mikrofon hört gleich zu)
    await G(() => { window.__hoeren = 'Ein Räuber wollte die Wache ausrauben, ich musste ihn stoppen'; });
    ok('Gesprächszimmer: Rückfrage zum Räuber', await bis(G, () => /Räuber! Wie sah er/.test(document.getElementById('gz-pol')?.textContent || ''), 12000), await G(() => document.getElementById('gz-du')?.textContent));
    await G(() => { window.__hoeren = 'Er ist weggerannt'; });
    ok('Gesprächszimmer: zweite Rückfrage (lieber anrufen?)', await bis(G, () => /lieber an\?/.test(document.getElementById('gz-pol')?.textContent || ''), 12000));
    await G(() => { window.__hoeren = 'Ja mach ich'; });
    ok('Gesprächszimmer: «Danke … ruf uns lieber an» → darf gehen', await bis(G, () => /Danke, dass du helfen wolltest/.test(document.getElementById('gz-pol')?.textContent || '') && !!document.getElementById('gz-gehen'), 12000));
    ok('Gesprächszimmer: Polizei schreit nicht, nichts Gruseliges (Text freundlich)', await G(() => !/!!|Strafe|Gefängnis-Zelle/.test(window.__iw.gzVerlauf.map(x => x.text).join(' '))));
    await G(() => document.getElementById('gz-gehen').click()); await warte(600);
    ok('Ryan darf gehen: zurück im Spiel, frei', await G(() => !window.__iw.gz && !window.__iw.stand.gefaengnis && window.__iw.gzErgebnis === 'frei'));
    ok('Wache baut sich wieder auf', await bis(G, () => !window.__iw.wacheKaputt, 40000));
    await warte(500); await p.screenshot({ path: `${out}/b8-wache-wieder.png` });
  }
  ok('Ryan: keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut');
  await b.close(); process.exit(fehler ? 1 : 0);
})();

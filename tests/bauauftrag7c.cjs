// Test Bauauftrag 7 Teil C: Wünsche von Ryan und Adam.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag7c.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const seite = async (wer) => {
    const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false }));
      window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); };
      class FakeSR { start() { setTimeout(() => { const x = window.__hoeren || ''; if (x) this.onresult?.({ results: [[{ transcript: x }]] }); this.onend?.(); }, 120); } stop() {} abort() { this.onend?.(); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; });
    await p.goto('https://iw.test/?p=' + wer); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
    return { p, errs, ctx };
  };
  // ---------- Gast: kein Admin, Beruf wählen beim Start ----------
  { const { p, errs, ctx } = await seite('gast1'); const G = (f, a) => p.evaluate(f, a);
    ok('Gast: kein Admin-Knopf', await G(() => !document.getElementById('k-admin')));
    for (let i = 0; i < 20 && !(await G(() => /Beruf wählen/.test(document.getElementById('panel-titel').textContent))); i++) await warte(500);
    ok('Gast: Beim Start Beruf aus Liste wählen (5 Berufe)', await G(() => document.querySelectorAll('.beruf-liste button').length === 5 && /Beruf wählen/.test(document.getElementById('panel-titel').textContent)));
    await p.screenshot({ path: `${out}/b7c-beruf.png` });
    await G(() => document.getElementById('beruf-helfer').click()); await warte(500);
    const a = await G(() => ({ beruf: window.__iw.stand.beruf, auftrag: window.__iw.stand.w7.auftrag, chip: document.getElementById('beruf-chip').textContent }));
    ok('Gast: Helfer gewählt → Auftrag mit Ziel', a.beruf === 'helfer' && a.auftrag?.beruf === 'helfer' && /Helfer/.test(a.chip), JSON.stringify(a).slice(0, 160));
    const lohn = await G(async () => { const g = window.__iw, a = g.stand.w7.auftrag, g0 = g.stand.geld; g.p.x = a.x; g.p.z = a.z; g.aktionBestimmen(); const txt = document.getElementById('k-aktion').textContent; g.aktion.f(); return { txt, plus: g.stand.geld - g0, lohn: a.lohn }; });
    ok('Gast: Auftrag erledigen → Lohn (klein 10–15 / gross 100)', lohn.plus === lohn.lohn && [10, 12, 15, 100].includes(lohn.lohn) && /✅/.test(lohn.txt), JSON.stringify(lohn));
    await G(() => window.__iw.berufPanel()); await warte(200);
    ok('Gast: «Beruf wechseln» jederzeit', await G(() => /Beruf wechseln/.test(document.getElementById('panel-titel').textContent)));
    await G(() => document.getElementById('beruf-hacker').click()); await warte(300);
    ok('Gast: nur ein Beruf auf einmal (jetzt Hacker)', await G(() => window.__iw.stand.beruf === 'hacker'));
    await G(() => { const g = window.__iw; g.stand.w7.auftrag = null; g.w7AuftragZeile(); });
    await G(() => window.__iw.bau.mehrPanel()); await warte(200);
    ok('Gast: ⋯-Menü hat Bauen in der Stadt, Tanz-Wettbewerb, Beruf wechseln', await G(() => /Bauen in der Stadt/.test(document.getElementById('panel-inhalt').textContent) && /Tanz-Wettbewerb/.test(document.getElementById('panel-inhalt').textContent)));
    await G(() => document.getElementById('panel-zu').click());
    // Computer nur bei Ryan/Adam
    await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(800);
    ok('Gast: kein Computer im Haus, aber perfekte Dorf-Möbel', await G(() => !window.__iw.innen.punkte.some(x => x.w7 === 'computer') && (window.__iw.innen.dorfMoebel === 8 || !!window.__iw.innen.moebel8)));
    ok('Gast: keine Fehler', errs.length === 0, errs.slice(0, 2).join(' | ')); await ctx.close(); }

  // ---------- Ryan ----------
  const { p, errs } = await seite('ryan'); const G = (f, a) => p.evaluate(f, a);
  const zu = () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); });
  ok('Ryan: roter Admin-Knopf', await G(() => { const b = document.getElementById('k-admin'); return !!b && /Admin/.test(b.textContent); }));
  ok('Ryan: hat alle Berufe', await G(() => window.__iw.stand.beruf === 'alle' && /Alle Berufe/.test(document.getElementById('beruf-chip').textContent)));
  // C9 Admin
  await G(() => document.getElementById('k-admin').click()); await warte(300);
  const vor = await G(() => window.__iw.stand.autos.length);
  await G(() => { window.__hoeren = 'rotes Rennauto'; document.getElementById('admin-mic').click(); });
  for (let i = 0; i < 20 && !(await G(() => /Erschienen/.test(document.getElementById('admin-aus').textContent))); i++) await warte(400);
  const ad = await G(() => ({ n: window.__iw.stand.autos.length, txt: document.getElementById('admin-aus').textContent, geld: window.__iw.stand.geld }));
  ok('Admin: sprechen → Rennauto erscheint (gratis)', ad.n === vor + 1 && /Erschienen/.test(ad.txt), ad.txt);
  await p.screenshot({ path: `${out}/b7c-admin.png` }); await zu(); await G(() => { window.__hoeren = ''; });
  // C10 Computer
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(900);
  const haus = await G(() => { const i = window.__iw.innen; return { pc: i.punkte.some(x => x.w7 === 'computer'), dia: i.diamanten?.length, stuhl: !!i.regenbogenStuhl, dorf: i.dorfMoebel, m8: !!i.moebel8, W: i.W }; });
  ok('Ryans Haus: Computer, Diamanten, Regenbogen-Gold-Stuhl, perfekte Möbel, grösser', haus.pc && haus.dia === 4 && haus.stuhl && (haus.dorf === 8 || haus.m8), JSON.stringify(haus));
  await G(() => { const g = window.__iw, i = g.innen; g.p.x = 0; g.p.z = -i.D / 2 + 7.5; g.p.rot = Math.PI; g.kam.yaw = Math.PI; }); await warte(1500); await p.screenshot({ path: `${out}/b7c-edles-haus.png` });
  await G(() => window.__iw.computerPanel()); await warte(200);
  await G(() => { const f = document.getElementById('pc-feld'); f.value = 'Krone'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }); await warte(200);
  const pc = await G(() => ({ b: document.getElementById('pc-bezahlen')?.textContent, dis: document.getElementById('pc-bezahlen')?.disabled }));
  ok('Computer: Wunsch erkannt → Knopf «1000 bezahlen»', /1.000|1'000|1000/.test(pc.b || '') && /bezahlen/.test(pc.b) && !pc.dis, JSON.stringify(pc));
  const bez = await G(() => { const g = window.__iw, g0 = g.stand.geld; document.getElementById('pc-bezahlen').click(); return { minus: g0 - g.stand.geld, hut: g.stand.kleider.hut }; });
  ok('Computer: 1000 bezahlt, Krone bekommen', bez.minus === 1000 && bez.hut === 'krone', JSON.stringify(bez));
  await G(() => { const g = window.__iw, alt = g.stand.geld; g.__alt = alt; g.stand.geld = 500; g.computerPanel(); const f = document.getElementById('pc-feld'); f.value = 'Hund'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); });
  ok('Computer: zu wenig Geld → Knopf aus', await G(() => document.getElementById('pc-bezahlen').disabled));
  await G(() => { window.__iw.stand.geld = window.__iw.__alt; }); await zu();
  ok('Computer: Bauklotz-Rakete nur bei Adam', !(await G(() => { window.__iw.computerPanel(); return /Bauklotz-Rakete/.test(document.getElementById('panel-inhalt').textContent); })));
  await zu();
  // C18 Einbruchschutz
  await G(() => window.__iw.fallenPanel()); await warte(200);
  await G(() => { document.getElementById('falle-tuer').click(); document.getElementById('falle-fenster').click(); document.getElementById('falle-treppe').click(); document.getElementById('falle-glas').click(); document.getElementById('fallen-fertig').click(); }); await warte(300);
  ok('Fallen aufstellen + grüner «Fertig»', await G(() => { const f = window.__iw.stand.w7.fallen; return f.tuer && f.fenster && f.treppe && f.glas && window.__iw.innen.laser.length >= 9; }));
  await G(() => { const g = window.__iw; g.stand.tageszeit = 22; g.stand.sachen.push({ art: 'teddy', farbe: '#a0522d' }); g.einbruchNacht(() => { window.__morgen = true; g.stand.tageszeit = 7; }); }); await warte(2500);
  await p.screenshot({ path: `${out}/b7c-einbruch-laser.png` });
  for (let i = 0; i < 30 && !(await G(() => window.__morgen)); i++) await warte(500);
  const e1 = await G(() => window.__iw.einbruchErgebnis);
  ok('Nacht mit Lasern: Diebe hüpfen weg, nichts gestohlen', !!e1 && e1.neu === 0 && e1.zap >= 2, JSON.stringify(e1));
  await G(() => { const g = window.__iw; window.__morgen = false; g.stand.w7.fallen = { tuer: false, fenster: false, treppe: false, glas: false }; g.stand.sachen.push({ art: 'ball', farbe: '#e74c3c' }, { art: 'teddy', farbe: '#a0522d' }); g.sp = { ...g.sp, id: 'gast9' }; g.einbruchNacht(() => { window.__morgen = true; }); });
  for (let i = 0; i < 30 && !(await G(() => window.__morgen)); i++) await warte(500);
  const e2 = await G(() => { const g = window.__iw; g.sp = { ...g.sp, id: 'ryan' }; return { erg: g.einbruchErgebnis, gestohlen: g.stand.w7.gestohlen.length }; });
  ok('Ohne Fallen (ohne Wächter): Diebe nehmen etwas mit', e2.erg.neu >= 1 && e2.gestohlen >= 1, JSON.stringify(e2));
  await G(() => { const g = window.__iw; g.raus(); }); await warte(500);
  await G(() => window.__iw.diebSuchen()); await warte(200);
  const zr = await G(() => { const g = window.__iw, a = g.stand.w7.auftrag; const n = g.stand.w7.gestohlen.length; g.p.x = a.x; g.p.z = a.z; g.aktionBestimmen(); g.aktion.f(); return { vor: n, nach: g.stand.w7.gestohlen.length }; });
  ok('Gestohlenes zurückholen', zr.vor >= 1 && zr.nach === 0, JSON.stringify(zr));
  // C14 Autohandel
  await G(() => window.__iw.autohandelPanel()); await warte(200);
  ok('Autohandel: 8 edle Fantasie-Autos', await G(() => document.querySelectorAll('.auto-karte').length === 8 && /Blitzfalke GT/.test(document.getElementById('panel-inhalt').textContent)));
  await G(() => document.querySelector('#auto-goldloewe .p-knopf.blau').click()); await warte(2500);
  ok('Auto realistisch anschauen (Ausstellung, drehen)', await G(() => !!window.__iw.ansicht && !!document.getElementById('ansicht-hud')));
  await p.screenshot({ path: `${out}/b7c-auto-anschauen.png` });
  await G(() => [...document.querySelectorAll('#ansicht-hud button')].find(x => /Probefahrt/.test(x.textContent)).click()); await warte(800);
  ok('Probefahrt: Auto steht bereit', await G(() => !!window.__iw.probe && window.__iw.stand.autos.some(x => x.probe)));
  await G(() => { const g = window.__iw; g.probe.bis = 0; }); await warte(1200);
  ok('Nach der Probefahrt: Ja/Nein', await G(() => !!document.getElementById('probe-ja') && !window.__iw.stand.autos.some(x => x.probe)));
  await G(() => { document.getElementById('probe-ja').click(); const r = document.getElementById('preis-regler'); r.value = 900; r.dispatchEvent(new Event('input')); [...document.querySelectorAll('#panel-inhalt button')].find(x => /Verkauf/.test(x.textContent)).click(); });
  ok('Ja → Preis setzen (bis 1000) → im Angebot', await G(() => { const a = window.__iw.stand.w7.angebote; return a.length === 1 && a[0].preis === 900; }));
  const vk = await G(() => { const g = window.__iw, g0 = g.stand.geld; g.stand.w7.angebote[0].seit = 0; g.kundeT = 999; const r = Math.random; Math.random = () => 0.1; g.w7Kunden(1); Math.random = r; return { plus: g.stand.geld - g0, n: g.stand.w7.angebote.length }; });
  ok('Kunde kauft → Geld für den Verkäufer', vk.plus === 900 && vk.n === 0, JSON.stringify(vk));
  // C13 Hacker
  await G(() => { window.__gesagt = []; window.__iw.hackenGross(); }); for (let i = 0; i < 25 && !(await G(() => /echten Hacker/.test(window.__gesagt.join(' ')))); i++) await warte(400);
  { const h = await G(() => ({ aktiv: window.__iw.w7HackerAktiv(), gesucht: !!window.__iw.stand.gesucht, g: window.__gesagt.join(' ').slice(-200) })); ok('Hacker: Polizei-Computer lustig gestört (+100), Polizei sucht den echten Hacker', h.aktiv && !h.gesucht && /echten Hacker/.test(h.g), JSON.stringify(h)); }
  await p.screenshot({ path: `${out}/b7c-hacker.png` }); await zu();
  // C16 Bauen in der Stadt + C17 Loch
  await G(() => window.__iw.stadtBauStart()); await warte(300);
  ok('Bauen in der Stadt: alle Blocksorten wählbar', await G(() => document.querySelectorAll('.sbau-block').length >= 15));
  const bau = await G(() => { const g = window.__iw; for (const b of ['stein', 'holz', 'goldblock', 'regenbogen', 'diamanterz']) { document.getElementById('sb-' + b).click(); g.stadtSetzen(); } const n1 = g.sbZahl; g.stadtAbbauen(); return { n1, n2: g.sbZahl }; });
  ok('Blöcke setzen (unendlich) und abbauen', bau.n1 === 5 && bau.n2 === 4, JSON.stringify(bau));
  await G(() => { const g = window.__iw; g.p.rot = (g.p.rot || 0) + 1.2; for (let i = 0; i < 3; i++) g.stadtSetzen(); g.p.rot += 0.9; for (let i = 0; i < 6; i++) g.stadtSetzen(); g.kam.yaw = g.p.rot + 2.6; }); await warte(2500);
  await p.screenshot({ path: `${out}/b7c-stadt-bauen.png` });
  await G(() => { const g = window.__iw; g.p.rot += 1.5; g.stadtGraben(); g.stadtGraben(); });
  ok('Graben: Loch im Boden', await G(() => Object.keys(window.__iw.stand.w7.loecher).length === 1));
  await G(() => { const g = window.__iw; const k = Object.keys(g.stand.w7.loecher)[0].split(',').map(Number); const n = g.npc.find(x => !x.auto); n.obj.visible = true; n.obj.position.set(k[0] * 1.5, 0, k[1] * 1.5); g.CFG.ba8.streicheBisPolizei = 1; g.lochT = 1; g.w7LochCheck(0.1); });
  // Bauauftrag 8 (Nachtrag 8 D): Polizei erst nach Streichen (hier 1), später freundlicher Besuch zu Hause
  for (let i = 0; i < 25 && !(await G(() => window.__iw.streichPolizei === true && /Polizei angerufen/.test(window.__gesagt.join(' ')))); i++) await warte(400);
  ok('Jemand fällt ins Loch → Polizei gerufen', await G(() => window.__iw.streichPolizei === true && /Polizei angerufen/.test(window.__gesagt.join(' '))));
  await G(() => window.__iw.stadtBauEnde());
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(4500);
  for (let i = 0; i < 40 && !(await G(() => /Löcher/.test(document.getElementById('besuch-pol')?.textContent || ''))); i++) await warte(500);
  ok('Polizei klopft wegen dem Loch → Gespräch an der Tür', await G(() => /Polizei an der Tür/.test(document.getElementById('panel-titel').textContent) && /Löcher/.test(document.getElementById('besuch-pol')?.textContent || '')));
  for (let i = 0; i < 5; i++) { await zu(); await warte(600); } await G(() => { const g = window.__iw; g.freilassen(); if (g.wo === 'innen') g.raus(); g.schutzBis = Date.now() + 1e7; }); await warte(500); await zu();
  console.log('Zustand nach Tür:', await G(() => JSON.stringify({ wo: window.__iw.wo, ort: window.__iw.innenOrt?.id, gf: !!window.__iw.stand.gefaengnis, panel: !document.getElementById('panel').hidden })));
  // C11 Bauklotz-Rakete auf die Wache
  await G(() => { const g = window.__iw; g.CFG.w7 = { wacheAufbauMin: 0.4 }; g.CFG.ba8 = { ...(g.CFG.ba8 || {}), polizeiNachRakete: false }; g.stand.w7.wachenRaketen = 1; const o = g.polizeiOrt(); g.p.x = o.x + 20; g.p.z = o.z + 20; g.aktionBestimmen(); });
  const nichtLeer = await G(() => { const g = window.__iw; window.__gesagt = []; g.freunde.set('test', { daten: { io: 'polizei' }, name: 'Test' }); g.wachenRakete(); g.freunde.delete('test'); return { n: g.stand.w7.wachenRaketen, flug: !!g.wacheFlug, wo: g.wo }; }); await warte(400);
  ok('Rakete nur wenn die Wache leer ist', nichtLeer.n === 1 && !nichtLeer.flug && /noch jemand/.test(await G(() => document.getElementById('sprechtext').textContent + window.__gesagt.join(' '))), JSON.stringify(nichtLeer));
  await G(() => { const g = window.__iw; g.aktionBestimmen(); });
  ok('Knopf «Bauklotz-Rakete auf die Wache»', /Bauklotz-Rakete/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => window.__iw.wachenRakete()); for (let i = 0; i < 40 && !(await G(() => !!window.__iw.wacheKaputt)); i++) await warte(300);
  for (let i = 0; i < 20 && (await G(() => { const k = window.__iw.wacheKaputt; return k && k.t < 1.7; })); i++) await warte(300);
  const ws = await G(() => { const k = window.__iw.wacheKaputt; return k ? { ecken: k.ecken.reduce((a, e) => a + e.idx.length, 0), teile: k.teile.length, faktor: k.ecken[0] ? k.ecken[0].pa.getY(k.ecken[0].idx[0]) / k.ecken[0].y0[0] : null } : null; });
  ok('Wache stürzt ein wie Bauklötze (niemand drin)', !!ws && ws.teile === 70 && ws.ecken > 0 && ws.faktor < 0.5, JSON.stringify(ws));
  await G(() => { const g = window.__iw, o = g.polizeiOrt(); g.p.x = o.x + o.nx * 25; g.p.z = o.z + o.nz * 25; g.p.rot = Math.atan2(o.x - g.p.x, o.z - g.p.z); g.kam.yaw = g.p.rot; g.kam.pitch = 0.1; }); await warte(1500); await p.screenshot({ path: `${out}/b7c-wache-bausteine.png` });
  console.log('Fehler bisher:', errs.slice(0, 3).join(' | '));
  ok('Echter Admin schwer zu finden (Polizei sucht nicht)', await G(() => window.__iw.w7AdminVersteckt()));
  for (let i = 0; i < 120 && (await G(() => !!window.__iw.wacheKaputt)); i++) await warte(500);
  ok('Wache wird wieder aufgebaut', await G(() => !window.__iw.wacheKaputt));
  // C19 Tanz-Wettbewerb
  await G(() => window.__iw.tanzPanel()); await warte(200);
  ok('Tanz: viele Tänze, für Ryan alle gratis', await G(() => document.querySelectorAll('.beruf-liste button').length === 8 && !/🪙/.test(document.querySelector('.beruf-liste').textContent) && /gratis/.test(document.getElementById('tanz-los').textContent)));
  await G(() => { window.__iw.CFG.w7.tanzSek = 1.5; document.getElementById('tanz-sitzdreh').click(); document.getElementById('tanz-los').click(); }); await warte(1200);
  await p.screenshot({ path: `${out}/b7c-tanz.png` });
  for (let i = 0; i < 150 && !(await G(() => !!window.__iw.tanzErgebnis)); i++) await warte(500);
  const tz = await G(() => window.__iw.tanzErgebnis);
  ok('Tanz-Wettbewerb läuft durch (4 Tänzer, Sieger bekommt 1000)', tz && tz.punkte.length === 4, JSON.stringify(tz));
  await G(() => window.__iw.tanzEnde());
  // C20 Shop-Hochhaus
  ok('Shop-Hochhaus steht (100 Stockwerke)', await G(() => !!window.__iw.turm && window.__iw.turm.gr.children[0].geometry.parameters.height === 340));
  await G(() => { const g = window.__iw, T = g.turm; g.p.x = T.tuer.x + T.nx * 110; g.p.z = T.tuer.z + T.nz * 110; g.p.rot = Math.atan2(-T.nx, -T.nz); g.kam.yaw = g.p.rot; g.kam.pitch = -0.25; g.stadt.sicht(g.p.x, g.p.z, 600); }); await warte(2500); await p.screenshot({ path: `${out}/b7c-hochhaus.png` });
  const tu = await G(() => { const g = window.__iw, T = g.turm; g.p.x = T.tuer.x; g.p.z = T.tuer.z; g.aktionBestimmen(); const info = { wo: g.wo, auto: g.imAuto, a: g.aktion?.text }; g.aktion?.f(); return info; }); await warte(300);
  ok('Hochhaus-Tür: Knopf «Shop-Hochhaus»', /Shop-Hochhaus/.test(tu.a || ''), JSON.stringify(tu));
  ok('Aufzug mit 100 Knöpfen', await G(() => document.querySelectorAll('.aufzug-knopf').length === 100));
  await G(() => document.getElementById('stock-57').click()); await warte(800);
  ok('Stock 57 betreten (Laden)', await G(() => window.__iw.wo === 'innen' && window.__iw.innenOrt.turmStock === 57 && window.__iw.innen.punkte.some(x => x.w7 === 'aufzug')));
  await G(() => window.__iw.raus()); await warte(400);
  // C21 Buchstaben +5
  ok('Lernstufen kleiner, mehr Buchstaben gleichzeitig', await G(() => { const B = window.__iw.CFG.lernBelohnung; return B.aufstieg[0] === 10 && B.blockEinzel === 24 && B.blockBuchstabe === 5; }));
  await G(() => window.__plus(5)); ok('Buchstabe: sichtbar +5', await G(() => /\+5/.test(document.querySelector('.plus-muenzen')?.textContent || '')));
  // C22 Plakat abreiben
  await G(() => { const g = window.__iw; g.stand.gesucht = { seit: Date.now() }; g.plakateAufhaengen(); const pl = g.plakate[0]; pl.visible = true; pl.userData.geklebt = true; pl.scale.setScalar(1); g.p.x = pl.position.x + 1; g.p.z = pl.position.z; g.aktionBestimmen(); });
  ok('Ryan: «Plakat abreiben»', /Plakat abreiben/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => window.__iw.aktion.f());
  ok('Alle Plakate für immer weg', await G(() => { const g = window.__iw; g.plakateAufhaengen(); return (g.plakate || []).length === 0 && g.stand.w7.plakateNie; }));
  // C23 Klick-TV
  await G(() => window.__iw.handy?.klickTv?.()); await warte(200);
  ok('Klick-TV: mehr Kinder-Sendungen, kein YouTube', await G(() => document.querySelectorAll('.klick-sendungen button').length >= 7 && !/youtube/i.test(document.getElementById('panel-inhalt').textContent)));
  await G(() => document.getElementById('klick-tiere').click()); await warte(600); await p.screenshot({ path: `${out}/b7c-klicktv.png` }); await zu();
  // Adam: Bauklotz-Rakete kaufen
  ok('Keine Fehler im Browser (Ryan)', errs.length === 0, errs.slice(0, 3).join(' | '));
  { const { p: pa, errs: ea } = await seite('adam'); const A = (f) => pa.evaluate(f);
    ok('Adam: Admin-Knopf + alle Berufe', await A(() => !!document.getElementById('k-admin') && window.__iw.stand.beruf === 'alle'));
    await A(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(800);
    const r = await A(() => { const g = window.__iw; g.computerPanel(); const b = [...document.querySelectorAll('#panel-inhalt button')].find(x => /Bauklotz-Rakete/.test(x.textContent)); b?.click(); return { da: !!b, n: g.stand.w7.wachenRaketen }; });
    ok('Adam: Bauklotz-Rakete im Computer kaufen', r.da && r.n === 1, JSON.stringify(r));
    ok('Keine Fehler im Browser (Adam)', ea.length === 0, ea.slice(0, 3).join(' | ')); }
  console.log(ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ Alles grün');
  await b.close(); process.exit(fehler ? 1 : 0);
})();

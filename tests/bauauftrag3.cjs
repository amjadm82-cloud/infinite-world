// Test Bauauftrag 3 (09.12.2026): Bank zahlt sicher aus, «Ihr habt den Falschen», neue Regeln (kein Tempolimit, 3 Min, Flucht jederzeit,
// leise befreien, Supermarkt), Tempo/Sprung/Tag-Nacht, 1 Million, Mini-Karte, Streit mit der Polizei (Film), Spiel-Handy.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag3.cjs [Gerät] [ausgabeordner] [sprache]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape';
const out = process.argv[3] || '.';
const sprache = process.argv[4] || 'de';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/audio\/index\.json|404|peerjs|WebSocket|ERR_TUNNEL|ERR_PROXY/.test(m.text())) errs.push(m.text()); });
  p.on('requestfailed', r => { if (!/workers\.dev|peerjs/.test(r.url())) errs.push('extern: ' + r.url()); });
  await p.addInitScript(s => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: s, arabisch: true })); }, sprache);
  await p.goto('https://iw.test/?p=ryan');
  await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  await p.tap('#start-knopf'); await warte(1500);
  const G = (f, arg) => p.evaluate(f, arg);
  const zu = () => G(() => { document.getElementById('panel-zu').click(); });

  // ---------- D) Geld ----------
  ok('Start mit 1 Million', await G(() => window.__iw.stand.geld >= 1000000), String(await G(() => window.__iw.stand.geld)));
  const bank = await G(async () => { const g = window.__iw, B = await import('/src/bank.js'); const vor = g.stand.geld; const r = B.einzahlen(g.stand, 10, g.CFG.bank); const nach = g.stand.geld;
    g.stand.anlagen[g.stand.anlagen.length - 1].fertigMs = Date.now() - 1; g.stand.spielzeit -= 0; // echte Zeit abgelaufen, Spielzeit nicht
    await new Promise(r => setTimeout(r, 600)); return { ok: r.ok, abgezogen: vor - nach, danach: g.stand.geld - nach, offen: g.stand.anlagen.length }; });
  ok('Bank (Adam): 10 einzahlen → 20 kommen sicher in den Geldbeutel', bank.ok && bank.abgezogen === 10 && bank.danach === 20 && bank.offen === 0, JSON.stringify(bank));
  const bank2 = await G(async () => { const g = window.__iw, B = await import('/src/bank.js'); const nach0 = g.stand.geld; B.einzahlen(g.stand, 100, g.CFG.bank); const a = g.stand.anlagen.at(-1); a.fertig = g.stand.spielzeit - 1; await new Promise(r => setTimeout(r, 600)); return g.stand.geld - nach0; });
  ok('Bank: 100 → 1000 nach Spielzeit', bank2 === 900, String(bank2));

  // ---------- A) Tempo, Sprung, Tag/Nacht, Mini-Karte ----------
  const lauf = await G(async () => { const g = window.__iw; const x0 = g.p.x, z0 = g.p.z, s0 = g.stand.spielzeit; g.eingabe.jy = 1; await new Promise(r => setTimeout(r, 1500)); g.eingabe.jy = 0; return Math.hypot(g.p.x - x0, g.p.z - z0) / Math.max(0.01, g.stand.spielzeit - s0); });
  ok('Rennt schneller (≥ 8 m/s)', lauf >= 8, lauf.toFixed(1) + ' m/s');
  const sprung = await G(async () => { const g = window.__iw; g.springen(); let m = 0; for (let i = 0; i < 90; i++) { await new Promise(r => requestAnimationFrame(r)); m = Math.max(m, g.p.y); } return m; });
  ok('Springt höher (≥ 4 m)', sprung >= 4, sprung.toFixed(1) + ' m');
  const tag = await G(async () => { const g = window.__iw; g.stand.tageszeit = 9; const a = g.stand.tageszeit, s0 = g.stand.spielzeit; await new Promise(r => setTimeout(r, 4000)); return (g.stand.tageszeit - a) / (g.stand.spielzeit - s0) * 120; });
  ok('Tag/Nacht: 12 Std. Tag in 2 Minuten', tag > 11 && tag < 13, tag.toFixed(1) + ' Std. pro 2 Min.');
  const nacht = await G(async () => { const g = window.__iw; g.stand.tageszeit = 0; await new Promise(r => setTimeout(r, 400)); return { nacht: g.nacht, sonne: g.sonne.intensity }; });
  ok('Nacht nicht ganz dunkel', nacht.nacht < 0.85 && nacht.sonne >= 0.8, JSON.stringify(nacht));
  await G(() => { window.__iw.stand.tageszeit = 11; });
  ok('Mini-Karte oben rechts sichtbar', await G(() => { const c = document.getElementById('minikarte'); const r = c.getBoundingClientRect(); return !c.hidden && r.width > 80 && r.right > innerWidth - 40 && r.top < innerHeight / 2; }));
  ok('Kein Schlag-Knopf', await G(() => ![...document.querySelectorAll('button')].some(b => /schlag|punch|hit|اضرب/i.test(b.textContent))));
  // Auto schneller, kein Tempolimit
  const fahrt = await G(async () => { const g = window.__iw; if (!g.imAuto) { if (!g.auto || Math.hypot(g.auto.x - g.p.x, g.auto.z - g.p.z) > 4.5) g.autoHolen(); await new Promise(r => setTimeout(r, 300)); g.einsteigen(); }
    if (!g.imAuto) return { imAuto: false };
    g.schutzBis = 0; let max = 0; const s0 = g.stand.spielzeit; g.eingabe.jy = 1; g.auto.v = 50;
    for (let i = 0; i < 80; i++) { await new Promise(r => setTimeout(r, 50)); max = Math.max(max, Math.abs(g.auto.v) * 3.6); if (g.polizei.aktiv()) break; }
    g.eingabe.jy = 0; const pol = g.polizei.aktiv() && g.polizei.grund?.art === 'schnell'; g.auto.v = 0; g.aussteigen(); return { imAuto: true, max: Math.round(max), limit: g.CFG.polizei.hoechstTempoKmh, pol }; });
  ok('Autos schneller (bis 260 km/h möglich)', fahrt.imAuto && fahrt.limit >= 250 && fahrt.max >= 180, JSON.stringify(fahrt));
  ok('Kein Tempolimit: schnell fahren → keine Polizei', fahrt.imAuto && !fahrt.pol, JSON.stringify(fahrt));
  await p.screenshot({ path: out + '/b3-stadt.png' });

  // ---------- B) Gefängnis 3 Min, Flucht jederzeit, «Ihr habt den Falschen» ----------
  await G(() => { const g = window.__iw; g.schutzBis = 0; g.insGefaengnis({ art: 'regel', nr: 2 }); }); await warte(900);
  const gf = await G(() => ({ ms: window.__iw.stand.gefaengnis.bis - Date.now(), wo: window.__iw.wo }));
  ok('Gefängnis dauert 3 Minuten', gf.ms > 170000 && gf.ms <= 180000 && gf.wo === 'innen', Math.round(gf.ms / 1000) + ' s');
  await G(() => { const g = window.__iw, z = g.innen.meineZelle; g.p.x = z.cx; g.p.z = -g.innen.D / 2 + 5 - 0.9; }); await warte(600);
  ok('Zelle: Knopf mit Auswahl', /Zelle|Cell|الزنزانة/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => window.__iw.aktion.f()); await warte(300);
  ok('Zelle: «Hinausschleichen» und «Ihr habt den Falschen» sofort möglich', await G(() => document.getElementById('panel-inhalt').textContent.length > 0 && document.querySelectorAll('#panel-inhalt button').length >= 3));
  ok('Roter Streit-Knopf ✕ im Gefängnis sichtbar', await G(() => !document.getElementById('k-streiten').hidden));
  await zu();
  // Bauauftrag 7: Die Polizei glaubt es nur manchmal – hier der Fall «glaubt es»
  await G(() => { const r = Math.random; Math.random = () => 0.1; window.__iw.falscherSatz('Ihr habt den Falschen!'); Math.random = r; });
  for (let i = 0; i < 25 && (await G(() => !!window.__iw.stand.gefaengnis)); i++) await warte(400);
  ok('«Ihr habt den Falschen» befreit (selbst gesagt)', await G(() => !window.__iw.stand.gefaengnis && document.getElementById('gefaengnis-chip').hidden));
  // Adam sagt den Satz → Ryan wird frei (über das Netz)
  await G(() => { const g = window.__iw; g.raus(); }); await warte(500);
  await G(() => { const g = window.__iw; g.schutzBis = 0; g.insGefaengnis({ art: 'regel', nr: 5 }); }); await warte(700);
  await G(() => window.__iw.netzDaten('adam', { typ: 'befreit', an: 'ryan', von: 'adam', wie: 'satz' })); await warte(500);
  ok('Fehler Adam behoben: Adams «Ihr habt den Falschen» befreit Ryan', await G(() => !window.__iw.stand.gefaengnis));
  // Hinausschleichen sofort (nicht erst nachts)
  await G(() => { const g = window.__iw; g.raus(); }); await warte(400);
  await G(() => { const g = window.__iw; g.schutzBis = 0; g.insGefaengnis({ art: 'regel', nr: 1 }); }); await warte(700);
  await G(() => window.__iw.hinausschleichen()); await warte(300);
  ok('Flucht jederzeit (sofort hinausschleichen)', await G(() => !!window.__iw.stand.gefaengnis?.geflohen));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen.D / 2 - 0.2; }); await warte(900);
  ok('Nach der Flucht draussen (gesucht)', await G(() => window.__iw.wo === 'welt' && !!window.__iw.stand.gesucht));
  await G(() => { const g = window.__iw; g.stand.gesucht = null; g.plakateWeg(); g.polizei.aufgeben?.(); g.schutzBis = Date.now() + 60000; });

  // Leise in die Polizeistation schleichen und einen Gefangenen befreien
  await G(() => { const g = window.__iw; g.betreten(g.orte.find(o => o.id === 'polizei')); }); await warte(700);
  ok('Knopf «Leise» in der Polizeistation', await G(() => !document.getElementById('leise-knopf').hidden));
  await G(() => { const g = window.__iw; g.leise = true; g.leiseAnzeigen(); const i = g.innen, pk = i.punkte.find(q => q.gefangener); g.p.x = pk.x; g.p.z = pk.z; g.p.tempo = 0; }); await warte(800);
  ok('Leise: kein Gefängnis im hinteren Bereich', await G(() => !window.__iw.stand.gefaengnis));
  ok('Knopf «Gefangenen leise befreien»', /leise|quietly|بهدوء/i.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => window.__iw.aktion.f()); await warte(400);
  ok('Gefangener befreit (Zelle offen), Ryan bleibt frei', await G(() => !window.__iw.innen.zellen[0].zu && !window.__iw.stand.gefaengnis));
  await G(() => { const g = window.__iw, i = g.innen; g.leise = false; i.wacheSchlaeft = false; g.p.x = i.W / 2 - 2; g.p.z = i.sperrZ - 1; i.wache.group.position.x = g.p.x - 2; i.wache.group.position.z = g.p.z; g.p.tempo = 6; g.polizeistationUpdate(); }); await warte(500);
  ok('Rennen beim Polizisten → erschrickt → Gefängnis-Meldung', await G(() => !document.getElementById('panel').hidden));
  await G(() => { const pz = document.getElementById('panel-zu'); pz.click(); }); await warte(500);
  await G(() => { const g = window.__iw; g.freilassen(); g.raus(); }); await warte(500);

  // ---------- B8) Supermarkt: ohne Bezahlen → Gefängnis; mit Bezahlen → frei ----------
  await G(() => { const g = window.__iw; g.schutzBis = 0; g.betreten(g.orte.find(o => o.id === 'supermarkt')); }); await warte(600);
  const korb = await G(() => { const g = window.__iw; const a = g.CFG.laeden.laeden.find(l => l.id === 'supermarkt').artikel[0]; const v = g.stand.geld; g.kaufen(a); g.kaufen(a); return { n: g.korb.length, gleich: g.stand.geld === v, chip: !document.getElementById('korb-chip').hidden }; });
  ok('Supermarkt: Sachen in den Korb (noch nicht bezahlt)', korb.n === 2 && korb.gleich && korb.chip, JSON.stringify(korb));
  const kasse = await G(() => { const g = window.__iw; const k = g.innen.punkte.find(q => q.kasse); return !!k; });
  ok('Supermarkt: Kasse vorhanden', kasse);
  await G(() => window.__iw.raus()); await warte(2600);
  ok('Ohne Bezahlen hinaus → Polizei/Gefängnis', await G(() => !document.getElementById('panel').hidden || !!window.__iw.stand.gefaengnis));
  await G(() => { const pz = document.getElementById('panel-zu'); if (!document.getElementById('panel').hidden) pz.click(); }); await warte(800);
  await G(() => { const g = window.__iw; g.freilassen(); if (g.wo === 'innen') g.raus(); }); await warte(500);
  await G(() => { const g = window.__iw; g.schutzBis = 0; g.betreten(g.orte.find(o => o.id === 'supermarkt')); }); await warte(600);
  const bez = await G(async () => { const g = window.__iw; const a = g.CFG.laeden.laeden.find(l => l.id === 'supermarkt').artikel[1]; const v = g.stand.geld; g.kaufen(a); g.bezahlen(); g.raus(); await new Promise(r => setTimeout(r, 1500)); return { bezahlt: v - g.stand.geld, frei: !g.stand.gefaengnis && document.getElementById('panel').hidden }; });
  ok('Mit Bezahlen hinaus → kein Gefängnis', bez.bezahlt > 0 && bez.frei, JSON.stringify(bez));

  // ---------- C) Streit mit der Polizei (Film) ----------
  for (const [plan, glueck] of [[1, 0.01], [1, 0.99]]) {
    await G(() => { const g = window.__iw; g.schutzBis = 0; if (!g.stand.gefaengnis) g.insGefaengnis({ art: 'regel', nr: 2 }); }); await warte(600);
    await G(z => { window.__zufall = Math.random; Math.random = () => z; }, glueck);
    await G(() => document.getElementById('k-streiten').click()); await warte(800);
    const film = await G(() => !!document.getElementById('film'));
    if (plan === 1 && glueck < 0.5) ok('Streit: roter Knopf öffnet den Raum beim Chef', film);
    await p.screenshot({ path: out + `/b3-film-chef.png` });
    // mit dem Chef sprechen (Text statt Mikrofon), dann Plan wählen
    for (let i = 0; i < 40 && !(await G(() => !!document.getElementById('erzaehlt'))); i++) { await G(() => document.getElementById('film-schnell')?.click()); await warte(500); }
    await G(() => { const f = document.querySelector('#film .rayan-feld'); if (f) { f.value = 'Der Polizist hat mein Handy gestohlen'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); } }); await warte(2500);
    // Bauauftrag 6: keine Plan-Knöpfe mehr – frei erzählt, dann «Fertig erzählt»
    if (plan === 1 && glueck < 0.5) ok('Streit: keine Plan-1/Plan-2-Knöpfe mehr, «Fertig erzählt» da', await G(() => !document.getElementById('plan-1') && !document.getElementById('plan-waehlen') && !!document.getElementById('erzaehlt')));
    for (let i = 0; i < 40 && (await G(() => !!document.getElementById('erzaehlt'))); i++) { await G(() => document.getElementById('erzaehlt')?.click()); await warte(500); }
    for (let i = 0; i < 80; i++) { const offen = await G(() => { document.getElementById('film-schnell')?.click(); return !!document.getElementById('film'); }); if (!offen) break; if (i === 3) await p.screenshot({ path: out + `/b3-film-plan${plan}.png` }); await warte(500); }
    const r = await G(() => ({ film: !!document.getElementById('film'), frei: !window.__iw.stand.gefaengnis }));
    await G(() => { Math.random = window.__zufall; });
    const soll = glueck > 0.5 ? false : true;
    ok(`Streit frei erzählt (${glueck < 0.5 ? 'Chef glaubt' : 'Chef glaubt nicht'}): Film endet, ${soll ? 'frei' : 'verloren (bleibt im Gefängnis)'}`, !r.film && r.frei === soll, JSON.stringify(r));
  }
  await G(() => { const g = window.__iw; g.freilassen(); if (g.wo === 'innen') g.raus(); }); await warte(500);

  // ---------- C14) Spiel-Handy ----------
  await G(() => document.getElementById('k-handy').click()); await warte(300);
  ok('Spiel-Handy «Sternfon» öffnet', await G(() => /Sternfon/.test(document.getElementById('panel-titel').textContent)));
  await p.screenshot({ path: out + '/b3-handy.png' });
  await G(() => document.getElementById('h-kamera').click()); await warte(800);
  await G(() => { document.getElementById('k-handy').click(); }); await warte(300); const hv = await G(() => { const b = document.getElementById('h-video'); b?.click(); return !!b; }); for (let i = 0; i < 30 && !(await G(() => window.__iw.handy.daten.videos.length)); i++) await warte(500);
  const hd = await G(() => { const d = window.__iw.handy.daten; let n = 0; for (let i = 0; i < localStorage.length; i++) n += (localStorage.getItem(localStorage.key(i)) || '').length; return { fotos: d.fotos, videos: d.videos, ls: n }; }); ok('Handy: Foto und Video gespeichert', hd.fotos.length >= 1 && hd.videos.length >= 1 && hd.videos.at(-1).bilder.length >= 8, `${hd.fotos.length} Fotos, ${hd.videos.length} Videos, Knopf ${hv}, Speicher ${Math.round(hd.ls/1024)} KB`);
  await G(() => { document.getElementById('k-handy').click(); }); await warte(200); await G(() => document.getElementById('h-tv').click()); await warte(300);
  ok('Handy: Video-App «Klick-TV» (kein YouTube)', await G(() => /Klick-TV/.test(document.getElementById('panel-titel').textContent) && !/youtube/i.test(document.body.innerHTML)));
  await zu();

  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(`\n${geraet} (${sprache})\n` + ergebnisse.join('\n') + `\n\n${fehler ? '❌ ' + fehler + ' Fehler' : '✅ alles grün'}`);
  await b.close(); process.exit(fehler ? 1 : 0);
})();

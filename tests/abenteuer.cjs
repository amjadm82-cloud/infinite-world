// Test Bauauftrag 2 (Teil A), angepasst an Bauauftrag 3: Regeln, Gefängnis 3 Min, Flucht jederzeit, Hinausschleichen + Plakate, Zeuge ruft Polizei, Zuhause sicher,
// Pizza-Job, Adams Haus besuchen, höher springen, Rayan ohne Internet.
// Aufruf: NODE_PATH=$(npm root -g) node tests/abenteuer.cjs [Gerät] [ausgabeordner]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape';
const out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; if (process.env.LAUT) console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' });
  await bedienen(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/audio\/index\.json|404/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { if (!localStorage.getItem('iw-einstellungen')) localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true })); });
  await p.goto('https://iw.test/?p=ryan');
  await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  await p.tap('#start-knopf'); await warte(1200);
  const G = (f, arg) => p.evaluate(f, arg);
  const panelZu = () => G(() => document.getElementById('panel-zu').click());

  ok('Neue Orte: Polizei, Pizzeria, Doppelgänger-Haus', await G(() => ['polizei', 'pizzeria', 'doppelgaenger'].every(id => window.__iw.orte.some(o => o.id === id))));
  ok('Doppelgänger-Haus nicht im GPS (erst in der Geschichte)', await G(() => !window.__iw.ortFuerGps().some(o => o.id === 'doppelgaenger')));
  ok('Zwei Polizeiautos parken vor der Polizei', await G(() => window.__iw.polizeiAutos.length >= 1));
  ok('Name über dem eigenen Kopf', await G(() => !!window.__iw.meinSchild));

  // Springen höher
  const hoehe = await G(async () => { const g = window.__iw; g.springen(); let max = 0; for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); max = Math.max(max, g.p.y); } return max; });
  ok('Springen höher (über 1.8 m)', hoehe > 1.8, hoehe.toFixed(2) + ' m');

  // Regeln bei Rayan
  await G(() => window.__iw.rayanPanel()); await warte(300);
  ok('Regel-Knopf bei Rayan', await p.isVisible('text=Ryans Regeln'));
  await p.tap('text=Ryans Regeln'); await warte(300);
  ok('Regel-Liste mit 5 Regeln (+ Hinweise Tempo/Gefängnis)', await G(() => document.querySelectorAll('.regel-liste li').length >= 5));
  await panelZu();

  // Rayan ohne Internet: feste Antwort
  await ctx.setOffline(true);
  await G(() => window.__iw.rayanPanel()); await warte(200);
  await p.fill('.rayan-feld', 'Wo ist die Bank?'); await p.press('.rayan-feld', 'Enter'); await warte(800);
  const offlineAntwort = await G(() => document.getElementById('rayan-antwort')?.textContent || '');
  ok('Rayan ohne Internet: freundlich + feste Antwort', /keine Verbindung/.test(offlineAntwort) && /Bank|grünen/.test(offlineAntwort), offlineAntwort.slice(0, 80));
  await panelZu(); await ctx.setOffline(false);

  // Polizeiauto nehmen → Regel 1 → Polizei kommt → Gefängnis
  await G(() => { const g = window.__iw, pa = g.polizeiAutos[0]; const f = g.freierPlatz(pa.x + 2.5, pa.z); g.p.x = f.x; g.p.z = f.z; g.polizei.vergiss(); for (let i = 0; i < 10; i++) g.polizei.merke(f.x + 40 - i * 4, f.z); });
  await warte(2000);
  const aktText = await G(() => window.__iw.aktion?.text || '');
  ok('Knopf «Polizeiauto nehmen» beim Polizeiauto', /Polizeiauto/.test(aktText), aktText);
  await G(() => window.__iw.regelGebrochen(1)); await warte(200);
  ok('Polizei kommt nach Regel 1', await G(() => window.__iw.polizei.aktiv()));
  let imPanel = false; for (let i = 0; i < 40 && !imPanel; i++) { await warte(250); imPanel = await G(() => !document.getElementById('panel').hidden && /Gefängnis/.test(document.getElementById('panel-inhalt').textContent)); }
  ok('Polizei fängt: Gefängnis-Meldung', imPanel);
  await panelZu(); await warte(800);
  const zelle = await G(() => ({ wo: window.__iw.wo, zelle: !!window.__iw.innen?.meineZelle, chip: !document.getElementById('gefaengnis-chip').hidden, zeit: document.getElementById('gefaengnis-zeit').textContent, nacht: window.__iw.stand.tageszeit }));
  ok('Im Gefängnis: Zelle, Countdown, Nacht', zelle.wo === 'innen' && zelle.zelle && zelle.chip && /^[23]:\d\d$/.test(zelle.zeit) && (zelle.nacht >= 22 || zelle.nacht < 1), JSON.stringify(zelle));
  await p.screenshot({ path: out + '/a-gefaengnis.png' });
  await G(() => window.__iw.raus()); await warte(200);
  ok('Keine Flucht durch «Raus» während der Zeit', await G(() => window.__iw.wo === 'innen'));
  // Möbel in der Zelle
  ok('Möbel in der Zelle (Bett, Klo, Tisch)', await G(() => window.__iw.innen.hindernisse.length > 12));
  // Zeit vorspulen → Sonne geht auf, frei
  await G(() => { window.__iw.stand.gefaengnis.bis = Date.now() + 300; }); await warte(1200);
  ok('Nach Ablauf: frei, Morgen', await G(() => !window.__iw.stand.gefaengnis && window.__iw.stand.tageszeit > 6 && window.__iw.stand.tageszeit < 8));
  const auf = await G(() => { const g = window.__iw; g.p.x = g.innen.meineZelle.cx; g.p.z = 0; return g.innen.frei(g.innen.meineZelle.cx, -g.innen.D / 2 + 5); });
  ok('Zellentür offen', auf);
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen.D / 2 - 0.2; }); await warte(600);
  ok('Hinausgehen nach dem Gefängnis', await G(() => window.__iw.wo === 'welt'));
  ok('Schutzzeit: Polizei fängt nicht', await G(() => window.__iw.schutzBis > Date.now()));

  // Hinausschleichen: wieder ins Gefängnis, Wache schläft → schleichen → gesucht + Plakate
  await G(() => { const g = window.__iw; g.schutzBis = 0; g.insGefaengnis({ art: 'regel', nr: 3 }); g.stand.gefaengnis.start = Date.now() - 1000 * 1000; }); await warte(800);
  ok('Flucht jederzeit (Wache muss nicht schlafen)', await G(() => window.__iw.CFG.regeln.fluchtJederzeit === true));
  await G(() => { const g = window.__iw, z = g.innen.meineZelle; g.p.x = z.cx; g.p.z = -g.innen.D / 2 + 5 - 0.9; }); await warte(500);
  await G(() => window.__iw.aktion.f()); await warte(300);
  const schleich = await G(() => document.getElementById('panel-inhalt').textContent);
  ok('Zellen-Knopf: «Hinausschleichen»', /Hinausschleichen/.test(schleich), schleich.slice(0, 80));
  await G(() => [...document.querySelectorAll('#panel-inhalt button')].find(b => /Hinausschleichen/.test(b.textContent)).click()); await warte(300);
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen.D / 2 - 0.2; }); await warte(2500);
  const ges = await G(() => ({ wo: window.__iw.wo, gesucht: !!window.__iw.stand.gesucht, plakate: window.__iw.plakate.length, chip: !document.getElementById('gesucht-chip').hidden }));
  ok('Geflohen: gesucht, Plakate hängen, Anzeige oben', ges.wo === 'welt' && ges.gesucht && ges.plakate >= 5 && ges.chip, JSON.stringify(ges));
  await G(() => { const g = window.__iw, pl = g.plakate[0]; g.p.x = pl.position.x + Math.sin(pl.rotation.y) * 4; g.p.z = pl.position.z + Math.cos(pl.rotation.y) * 4; g.kam.yaw = pl.rotation.y + Math.PI; }); await warte(700);
  await p.screenshot({ path: out + '/a-plakat.png' });
  // Zeuge ruft Polizei
  await G(() => { const g = window.__iw; g.polizei.aufgeben(); for (let i = 0; i < 10; i++) g.polizei.merke(g.p.x + 30 - i * 3, g.p.z); const n = g.npc.find(n => !n.auto); const nodes = g.CFG.stadt.graph.nodes; let bi = 0, bd = 1e9; nodes.forEach((q, i) => { const d = Math.hypot(q[0] - g.p.x, q[1] - g.p.z); if (d < bd && g.navi.adj[i].length) { bd = d; bi = i; } }); g.p.x = nodes[bi][0] + 2; g.p.z = nodes[bi][1] + 2; n.von = bi; n.nach = g.navi.adj[bi][0][0]; n.t = 0; n.v = 0; n.obj.position.set(nodes[bi][0], 0, nodes[bi][1]); n.pause = 0; g.npc.filter(m => m !== n && !m.auto).forEach(m => m.obj.position.set(9999, 0, 9999)); });
  let gerufen = false; for (let i = 0; i < 20 && !gerufen; i++) { await warte(200); gerufen = await G(() => window.__iw.polizei.aktiv() && window.__iw.polizei.grund.art === 'gesucht'); }
  ok('Passant sieht mich → ruft Polizei', gerufen);
  // Zuhause sicher
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.p.x = h.x; g.p.z = h.z; }); await warte(2000);
  await G(() => window.__iw.aktion?.f()); await warte(400);
  ok('Zuhause: Polizei gibt auf', await G(() => window.__iw.wo === 'innen' && !window.__iw.polizei.aktiv()));
  ok('Möbel im eigenen Haus schon da', await G(() => window.__iw.innen.hindernisse.length >= 8 && window.__iw.innen.punkte.some(p => p.schlafen)));
  await G(() => { const g = window.__iw, b = g.innen.punkte.find(p => p.schlafen); g.p.x = b.x; g.p.z = b.z; }); await warte(500);
  await G(() => window.__iw.aktion?.f()); await warte(300);
  ok('Schlafen: nicht mehr gesucht, Plakate weg', await G(() => !window.__iw.stand.gesucht && window.__iw.plakate.length === 0));
  await G(() => window.__iw.raus()); await warte(300);

  // Adams Haus besuchen
  await G(() => { const g = window.__iw, s = g.CFG.spieler.spieler.find(x => x.id === 'adam'), h = g.freundHaus(s); g.p.x = h.x; g.p.z = h.z; }); await warte(2000);
  const adamText = await G(() => window.__iw.aktion?.text || '');
  ok('Knopf «Hinein: Haus von Adam»', /Adam/.test(adamText), adamText);
  await G(() => window.__iw.aktion.f()); await warte(400);
  ok('In Adams Haus (mit Möbeln)', await G(() => window.__iw.wo === 'innen' && window.__iw.innenOrt.freund?.id === 'adam' && window.__iw.innen.hindernisse.length >= 8));
  await G(() => window.__iw.raus()); await warte(300);

  // Pizza-Job
  const geld0 = await G(() => window.__iw.stand.geld);
  await G(() => window.__iw.pizzaStart()); await warte(300);
  const job = await G(() => window.__iw.stand.job);
  ok('Pizza-Auftrag mit Adresse + GPS-Route', !!job && !!job.strasse && await G(() => !!window.__iw.navi.route && !document.getElementById('job-chip').hidden), job && `${job.strasse} ${job.nr}`);
  await G(() => { const g = window.__iw, j = g.stand.job; if (!g.imAuto) g.autoKnopf(); }); await warte(300);
  await G(() => { const g = window.__iw, j = g.stand.job; if (g.imAuto) { g.auto.x = j.x; g.auto.z = j.z; } else { g.p.x = j.x; g.p.z = j.z; } }); await warte(2500);
  const pz = await G(() => window.__iw.aktion?.text || '');
  ok('Am Ziel: Knopf «Pizza abgeben»', /Pizza abgeben/.test(pz), pz);
  await G(() => window.__iw.aktion.f()); await warte(300);
  await p.tap('text=/Pizza abgeben \\(/'); await warte(400);
  const geld1 = await G(() => window.__iw.stand.geld);
  ok('Lieferung bezahlt (+1000)', geld1 - geld0 === 1000, `${geld0} → ${geld1}`);
  await warte(6500);
  ok('Nächster Auftrag kommt von selbst', await G(() => !!window.__iw.stand.job));

  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `${fehler} Fehler` : 'Alles grün');
  await b.close(); process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

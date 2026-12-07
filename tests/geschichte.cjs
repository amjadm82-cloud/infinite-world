// Test Geschichte «Falsche Anzeige» (allein gespielt): Anzeige → Polizei klopft (Türkamera) → nicht öffnen → umstellt
// → Adam hilft (20 Münzen) → beide ins Gefängnis → «Ihr habt den Falschen» → GPS zu den Doppelgängern → anhalten = erwischt
// → Doppelgänger gefunden → für immer frei.
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape'; const out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio\/|404/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { if (!localStorage.getItem('iw-einstellungen')) localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true })); });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(1500);
  const G = (f, a) => p.evaluate(f, a); const zu = () => G(() => document.getElementById('panel-zu').click());
  await G(() => window.__iw.betreten(window.__iw.orte.find(o => o.id === 'polizei'))); await warte(500);
  await G(() => { const g = window.__iw, a = g.innen.punkte.find(p => p.anzeige); g.p.x = a.x; g.p.z = a.z; }); await warte(500);
  ok('Am Schalter: «Mit dem Polizisten reden»', /Polizisten/.test(await G(() => window.__iw.aktion?.text || '')));
  await G(() => window.__iw.aktion.f()); await warte(300);
  await p.tap('text=Ein Räuber war bei mir!'); await warte(300);
  ok('1 Falsche Anzeige gemacht', await G(() => window.__iw.stand.geschichte?.schritt === 'angezeigt'));
  await G(() => window.__iw.raus()); await warte(300);
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(3500);
  ok('2 Polizei klopft: Türkamera «Die Polizei ist da»', await p.isVisible('.tuerkamera') && /Polizei ist da/.test(await p.textContent('.tuerkamera')));
  await p.screenshot({ path: out + '/g-tuerkamera.png' });
  await p.tap('text=Nicht öffnen'); await warte(500);
  ok('3 Nicht geöffnet: viele Polizeiautos ums Haus', await G(() => window.__iw.geschichte.autos.length >= 5));
  const geld0 = await G(() => window.__iw.stand.geld);
  await p.tap('text=/um Hilfe bitten/'); await warte(300);
  ok('4 Adam hilft, Ryan gibt 20 Münzen', geld0 - await G(() => window.__iw.stand.geld) === Math.min(20, geld0));
  await warte(8600);
  ok('5 Lüge fliegt auf: Meldung Gefängnis', /beide ins Gefängnis/.test(await G(() => document.getElementById('panel-inhalt').textContent)));
  await zu(); await warte(800);
  ok('5 Im Gefängnis', await G(() => !!window.__iw.stand.gefaengnis && !!window.__iw.innen?.meineZelle));
  await G(() => { const g = window.__iw, z = g.innen.meineZelle; g.p.x = z.cx; g.p.z = -g.innen.D / 2 + 5 - 0.9; }); await warte(500);
  ok('6 Knopf «Ihr habt den Falschen!»', /Falschen/.test(await G(() => window.__iw.aktion?.text || '')));
  await G(() => window.__iw.aktion.f()); await warte(4000);
  ok('7 Frei + Doppelgänger-Haus im GPS', await G(() => !window.__iw.stand.gefaengnis && window.__iw.ortFuerGps().some(o => o.id === 'doppelgaenger')));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen.D / 2 - 0.2; }); await warte(800);
  await warte(3500);
  ok('7 Route zu den Doppelgängern', await G(() => window.__iw.navi.route && window.__iw.zielOrt?.id === 'doppelgaenger'));
  // anhalten → erwischt
  await G(() => { window.__iw.stand.geschichte.start = Date.now() - 10000; }); await warte(7500);
  ok('8 Unterwegs angehalten → erwischt (wieder Gefängnis)', await G(() => !!window.__iw.stand.gefaengnis && window.__iw.stand.geschichte.schritt === 'gefaengnis'));
  // nochmal: Falschen sagen, dann direkt zum Haus
  await G(() => window.__iw.geschichte.falscherMann()); await warte(4000);
  await G(() => { const g = window.__iw; g.raus(); }); await warte(300);
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen?.D / 2 - 0.2; }); await warte(800);
  await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'doppelgaenger'); g.betreten(o); }); await warte(600);
  ok('Im Haus der Doppelgänger (sehen aus wie Ryan und Adam)', await G(() => window.__iw.innenOrt?.id === 'doppelgaenger' && window.__iw.innen.figuren.length >= 2));
  await G(() => { const g = window.__iw, d = g.innen.punkte.find(p => p.doppel); g.p.x = d.x; g.p.z = d.z; }); await warte(500);
  await p.screenshot({ path: out + '/g-doppel.png' });
  await G(() => window.__iw.aktion?.f()); await warte(400);
  ok('Für immer frei!', await G(() => window.__iw.stand.geschichte?.fertig === true) && /für immer frei/.test(await G(() => document.getElementById('panel-inhalt').textContent)));
  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `${fehler} Fehler` : 'Alles grün'); await b.close(); process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

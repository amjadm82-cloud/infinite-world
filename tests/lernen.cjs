// Test Lernen (Teil B): Münze → Wort buchstabieren → Geld; Zungenbrecher DE/EN/AR (antippen/ordnen statt Mikrofon);
// Laden-Wort → Rabatt; Schild lesen; Rayan-Auftrag; Fortschritt «Wörter x / 1000»; Lern-Sprache pro Spieler.
// Aufruf: NODE_PATH=$(npm root -g) node tests/lernen.cjs [Gerät] [ausgabeordner]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape';
const out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio\/|404/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; if (!localStorage.getItem('iw-einstellungen')) localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true })); });
  await p.goto('https://iw.test/?p=adam'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(1500);
  const G = (f, a) => p.evaluate(f, a);
  const chip = await p.textContent('#lern-chip');
  ok('Anzeige oben «Stufe n – x / 1500 Wörter»', /Stufe \d – 0 \/ 1.500 Wörter/.test(chip), chip);
  // Buchstabieren: Kacheln in der richtigen Reihenfolge antippen
  const buchstabieren = async (lang) => {
    await G(() => window.__iw.lernen.aufgabe({ stufeNr: 1, art: 'buchstabieren' })); await warte(1200);
    const soll = await G(() => { const w = window.__iw.lernen.aktuell.item.t; return window.__iw.lernen.aktuell.lang === 'ar' ? [...w.replace(/[ً-ٰٟـ]/g, '')] : [...w]; });
    for (const c of soll) { await G(c => { const b = [...document.querySelectorAll('.lern-kachel')].find(x => !x.disabled && x.textContent === c); b?.click(); }, c); await warte(80); }
    return soll.join('');
  };
  const g0 = await G(() => window.__iw.stand.geld);
  const w1 = await buchstabieren('de'); await warte(2600);
  const g1 = await G(() => window.__iw.stand.geld);
  ok('Wort buchstabiert (Kacheln) → Geld +10', g1 - g0 === 10, `${w1}: ${g0} → ${g1}`);
  // Wort-Münze: dritte Münze bringt eine Aufgabe
  await G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); }); await warte(500);
  await G(() => { const l = window.__iw.lernen; l.letzteAuto = 0; l.muenzZaehler = 2; l.muenze(); }); await warte(1500);
  ok('Wort-Münze: Aufgabe erscheint nach dem Einsammeln', await G(() => !document.getElementById('panel').hidden && !!document.querySelector('.lern-box')));
  await p.screenshot({ path: out + '/l-muenze.png' });
  await G(() => document.getElementById('panel-zu').click()); await warte(300);
  // Sagen ohne Mikrofon → antippen
  await G(() => window.__iw.lernen.aufgabe({ stufeNr: 2, art: 'sagen' })); await warte(500);
  const r1 = await G(() => { const t = window.__iw.lernen.aktuell.item.t; const b = [...document.querySelectorAll('.lern-ersatz .lern-kachel')].find(x => x.textContent === t); b?.click(); return !!b; }); await warte(1600);
  ok('Ohne Mikrofon: Wort antippen statt sagen', r1 && await G(() => window.__iw.lernen.fort().hasOwnProperty(window.__iw.lernen.aktuell.item.t)));
  // Falsche Antwort: keine Strafe, Hilfe
  const g2 = await G(() => window.__iw.stand.geld);
  await G(() => window.__iw.lernen.aufgabe({ stufeNr: 2, art: 'sagen' })); await warte(500);
  await G(() => { const t = window.__iw.lernen.aktuell.item.t; [...document.querySelectorAll('.lern-ersatz .lern-kachel')].find(x => x.textContent !== t)?.click(); }); await warte(300);
  await G(() => { const t = window.__iw.lernen.aktuell.item.t; [...document.querySelectorAll('.lern-ersatz .lern-kachel')].find(x => x.textContent !== t)?.click(); }); await warte(300);
  ok('Falsch: kein Geld weg, Rayan zeigt die Lösung', await G(() => !!document.querySelector('.lern-loesung')) && (await G(() => window.__iw.stand.geld)) === g2);
  await G(() => document.getElementById('panel-zu').click()); await warte(300);
  // Zungenbrecher (ordnen) in drei Sprachen
  for (const lang of ['de', 'en', 'ar']) {
    await G(l => { window.__iw.lernen.st.sprache = l; }, lang); await G(l => window.__iw.lernen.daten(l), lang);
    const gA = await G(() => window.__iw.stand.geld);
    await G(() => window.__iw.lernen.aufgabe({ stufeNr: 5, art: 'lesen', filter: x => x.schwer === 2 })); await warte(500);
    const woerter = await G(() => window.__iw.lernen.aktuell.item.t.split(/\s+/));
    for (const w of woerter) { await G(w => { [...document.querySelectorAll('.lern-ersatz .lern-kachel')].find(x => !x.disabled && x.textContent === w)?.click(); }, w); await warte(60); }
    await warte(1500);
    if (lang === 'ar') await p.screenshot({ path: out + '/l-zungenbrecher-ar.png' });
    const gB = await G(() => window.__iw.stand.geld);
    ok(`Zungenbrecher ${lang.toUpperCase()} (Stufe ★★) → +300`, gB - gA === 300, woerter.join(' ').slice(0, 60));
  }
  // Arabisch buchstabieren + Buchstaben mit Formen
  const war = await buchstabieren('ar'); await warte(1500);
  ok('Arabisch buchstabieren (arabische Kacheln)', await G(() => Object.keys(window.__iw.lernen.fort('ar')).length >= 2), war);
  await G(() => window.__iw.lernen.aufgabe({ stufeNr: 0, art: 'buchstabe' })); await warte(400);
  await G(() => { const t = window.__iw.lernen.aktuell.item.t; [...document.querySelectorAll('.lern-kachel')].find(x => x.textContent === t)?.click(); }); await warte(500);
  ok('Arabischer Buchstabe: Anfangs-, Mittel-, Endform', await G(() => document.querySelectorAll('.lern-formen > div').length === 4));
  await p.screenshot({ path: out + '/l-buchstabe-ar.png' }); await warte(1500);
  await G(() => { window.__iw.lernen.st.sprache = 'de'; });
  // Gelernt nach 3x richtig
  await G(() => { const l = window.__iw.lernen; const it = { t: 'Auto' }; l.merken(it, true); l.merken(it, true); l.merken(it, true); }); await warte(300);
  ok('Wort gilt nach 3× richtig als gelernt', / 1 \/ 1.500 Wörter/.test(await p.textContent('#lern-chip')), await p.textContent('#lern-chip'));
  // Laden-Wort → Rabatt
  await G(() => { const g = window.__iw; g.stand.geld = 100000; g.betreten(g.orte.find(o => o.id === 'autohaus')); }); await warte(600);
  const preis = await G(() => { const g = window.__iw, a = g.innen.punkte.find(p => p.artikel && !g.stand.autos.some(x => x.id === p.artikel.id)).artikel; window.__a = a; g.kaufen(a); return a.preis; }); await warte(600);
  ok('Laden: zuerst ein Wort zum Laden (Rabatt angezeigt)', await G(() => /−/.test(document.querySelector('.lern-preis')?.textContent || '')));
  const lw = await G(() => window.__iw.lernen.aktuell);
  if (lw.art === 'buchstabieren') { const soll = [...lw.item.t]; for (const c of soll) { await G(c => { [...document.querySelectorAll('.lern-kachel')].find(x => !x.disabled && x.textContent === c)?.click(); }, c); await warte(60); } }
  else await G(() => { const t = window.__iw.lernen.aktuell.item.t; [...document.querySelectorAll('.lern-ersatz .lern-kachel')].find(x => x.textContent === t)?.click(); });
  await warte(3500);
  const nach = await G(() => window.__iw.stand.geld);
  ok('Richtig → mit Rabatt gekauft', 100000 - nach === preis - Math.round(preis * 0.1), `${lw.item.t}: bezahlt ${100000 - nach} statt ${preis}`);
  await G(() => window.__iw.raus()); await warte(400);
  // Schild lesen
  await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'baeckerei'); const f = g.freierPlatz(o.x + o.nx * 5, o.z + o.nz * 5); g.p.x = f.x; g.p.z = f.z; }); await warte(1500);
  ok('Knopf «Schild lesen» vor dem Laden', /Schild lesen/.test(await G(() => window.__iw.aktion?.text || '')), await G(() => window.__iw.aktion?.text || ''));
  // Bühne + Rayan-Auftrag
  ok('Zungenbrecher-Bühne in der Stadt (GPS)', await G(() => window.__iw.ortFuerGps().some(o => o.id === 'buehne')));
  await G(() => window.__iw.lernen.auftragGeben()); await warte(300);
  const auf = await G(() => window.__iw.lernen.st.auftrag);
  ok('Rayan-Auftrag: Laden + 5 Wörter + GPS', !!auf && auf.anzahl === 5 && await G(() => !!window.__iw.navi.route), auf?.laden);
  // Lern-Sprache pro Spieler gespeichert
  await G(() => { window.__iw.lernen.st.sprache = 'en'; window.__iw.speichern(); });
  ok('Lern-Sprache pro Spieler gespeichert', await G(() => JSON.parse(localStorage.getItem('iw-spielstand-adam')).lernen.sprache === 'en'));
  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `${fehler} Fehler` : 'Alles grün'); await b.close(); process.exit(fehler ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

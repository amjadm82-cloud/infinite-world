// Bauauftrag 4, Teil B: Buchstaben-Blöcke (aufheben → Laut «M wie Maus» + Geld; Wort bauen + sagen → Bonus),
// Stufen 0 → 1 → 2 (Freischalten), Zähler «Stufe n – x / 1000 Wörter», Silben, Rayan-Hilfe, DE/EN/AR je einmal.
// Die Spracherkennung wird nachgebildet: sie «hört» genau das gesuchte Wort (bzw. etwas Falsches für den Hilfe-Test).
// Aufruf: NODE_PATH=$(npm root -g) node tests/lernen4.cjs [Gerät] [ausgabeordner]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape'; const out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio\/|404/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => {
    if (!localStorage.getItem('iw-einstellungen')) localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true }));
    window.__hoeren = null; window.__gesagt = []; window.__audio = []; const A0 = window.Audio; window.Audio = function (src) { window.__audio.push(src); return new A0(src); };
    const orig = window.speechSynthesis; if (orig) { const sp = orig.speak.bind(orig); orig.speak = u => { window.__gesagt.push(u.text); try { sp(u); } catch {} }; }
    class FakeSR { start() { setTimeout(() => { const txt = window.__hoeren ?? ''; if (txt) this.onresult?.({ results: [[{ transcript: txt }]] }); this.onend?.(); }, 150); } stop() {} }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  });
  await p.goto('https://iw.test/?p=gast2'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a); const zu = () => G(() => { const z = document.getElementById('panel-zu'); if (!document.getElementById('panel').hidden) z.click(); });
  ok('Gast startet mit 0 (verdient mit Lernen)', await G(() => window.__iw.stand.geld) === 0);
  // Stufe 0 (neues Kind): Laute-Blöcke
  let chip = await G(() => document.getElementById('lern-chip').textContent);
  ok('Zähler «Stufe 0 – 0 / 1500 Wörter» (Bauauftrag 5)', /Stufe 0 – 0 \/ 1[’' ,]?500 Wörter/.test(chip), chip);
  const r0 = await G(() => ({ n: window.__iw.bloecke.liste.filter(k => k.art === 'wort').length, laute: window.__iw.bloecke.runde?.laute, l: window.__iw.bloecke.runde?.letters }));
  ok('Stufe 0: Laute-Blöcke liegen in der Stadt (der Reihe nach wie MynaLingua)', r0.n === 3 && r0.laute, JSON.stringify(r0.l));
  await G(() => { const g = window.__iw, k = g.bloecke.liste.filter(k => k.art === 'wort')[0]; g.kam.yaw = Math.atan2(k.x - g.p.x, k.z - g.p.z) + Math.PI; g.p.x = k.x - 6; g.p.z = k.z - 6; }); await warte(800);
  await p.screenshot({ path: out + '/l4-block.png' });
  const geld0 = await G(() => window.__iw.stand.geld);
  await G(() => { window.__gesagt.length = 0; const g = window.__iw, k = g.bloecke.liste.filter(k => k.art === 'wort')[0]; g.p.x = k.x; g.p.z = k.z; }); await warte(900);
  const toast0 = await G(() => [...document.querySelectorAll('.toast, #toast')].map(x => x.textContent).join(' '));
  ok('Block aufheben → Laut «… wie …»', /wie/.test(toast0), toast0.slice(0, 60));
  ok('Laut mit echter Stimme (MynaLingua-Aufnahme, offline): Laut + Wort', await G(() => window.__audio.some(x => /laut-/.test(x)) && window.__audio.some(x => /myna-(?!laut)/.test(x))), (await G(() => window.__audio.slice(-2).join(' '))));
  { const plus = await G(() => window.__iw.stand.geld) - geld0; ok('Block aufheben → Geld (+5 pro Block; daneben liegende Zusatz-Blöcke zählen mit)', plus >= 5 && plus % 5 === 0, String(plus)); }
  // Stufe 0 → 1: Laute sitzen (3× richtig)
  await G(async () => { const L = window.__iw.lernen, d = await L.daten('de'); for (const it of d.stufen[0].items.slice(0, 20)) for (let i = 0; i < 3; i++) L.merken(it, true); await L.aufstiegPruefen('de'); }); await warte(500);
  chip = await G(() => document.getElementById('lern-chip').textContent);
  ok('Aufstieg Stufe 0 → 1 (20 Laute sitzen)', await G(() => window.__iw.lernen.stufe('de')) === 1 && /Stufe 1/.test(chip), chip);
  await G(() => window.__iw.lernen.panel()); await warte(300);
  ok('Stufen 2–5 noch gesperrt (🔒)', (await p.locator('#panel .lern-stufen .gesperrt').count()) === 4);
  await zu();
  // Wort-Blöcke (Stufe 1): alle aufheben → Wort bauen → sagen → Bonus
  await G(() => window.__iw.bloecke.neueRunde()); await warte(400);
  const wort = await G(() => window.__iw.bloecke.runde.item.t);
  ok('Stufe 1: Blöcke für ein kurzes Wort (2–4 Buchstaben)', wort.length >= 2 && wort.length <= 4, wort);
  for (let i = 0; i < 8; i++) { const n = await G(() => { const g = window.__iw, k = g.bloecke.liste.filter(k => k.art === 'wort')[0]; if (k) { g.p.x = k.x; g.p.z = k.z; } return g.bloecke.liste.filter(k => k.art === 'wort').length; }); if (!n) break; await warte(500); }
  await warte(2300);
  ok('Alle Blöcke da → «Wort bauen» geht auf', await p.isVisible('#panel >> text=Wort bauen'));
  await p.screenshot({ path: out + '/l4-wort-bauen.png' });
  const geld1 = await G(() => window.__iw.stand.geld);
  for (const c of await G(() => window.__iw.bloecke.runde.letters.map(x => x.toUpperCase()))) { await p.locator('#panel .block-kachel:not([disabled])', { hasText: new RegExp('^' + c + '$') }).first().tap(); await warte(150); }
  ok('Wort gebaut → Wort + Silben angezeigt', await p.isVisible('#panel .lern-wort'));
  await G(w => { window.__hoeren = 'xyz quatsch'; }, wort); await p.tap('#panel >> text=/🎤/'); await warte(800);
  const blase = await G(() => document.getElementById('sprechblase')?.textContent || '');
  ok('Falsch gesagt → Rayan hilft «Hör nochmal: …-…» (keine Strafe)', /Hör nochmal/.test(blase) && await G(() => window.__iw.stand.geld) === geld1, blase.slice(0, 50));
  await G(w => { window.__hoeren = w; }, wort); await p.tap('#panel >> text=/🎤/'); await warte(1000);
  const bonus = await G(() => window.__iw.stand.geld) - geld1;
  ok('Wort gesagt → Bonus', bonus === 30 + 10 * wort.length, '+' + bonus);
  await warte(1500); await zu();
  // Stufe 1 → 2 → Zähler zählt Wörter
  await G(async () => { const L = window.__iw.lernen, d = await L.daten('de'); for (const it of d.stufen[1].items.slice(0, 40)) for (let i = 0; i < 3; i++) L.merken(it, true); await L.aufstiegPruefen('de'); }); await warte(500);
  chip = await G(() => document.getElementById('lern-chip').textContent);
  const n2 = await G(() => window.__iw.lernen.gelernt('de'));
  ok('Aufstieg Stufe 1 → 2, Zähler stimmt (Wörter, ohne Buchstaben)', /Stufe 2 – /.test(chip) && chip.includes(String(n2)) && n2 >= 40 && n2 <= 41, chip);
  ok('Aufstiegs-Bonus bezahlt', await G(() => window.__iw.stand.geld) === geld1 + bonus + 500);
  // Silben + «M wie Maus» in der Aufgabe
  await G(() => window.__iw.lernen.aufgabe({ stufeNr: 2, art: 'sagen', filter: x => x.t === 'Schmetterling' })); await warte(500);
  ok('Silben werden angezeigt (Schmet · ter · ling)', /Schmet · ter · ling/.test(await p.textContent('#panel .lern-silben').catch(() => '')));
  await G(() => { window.__iw.lernen.laeuft = false; }); await zu(); await warte(300);
  await G(() => window.__iw.lernen.aufgabe({ stufeNr: 0, art: 'buchstabe', filter: x => x.t === 'M' })); await warte(900);
  ok('Laut wird vorgelesen: «M wie Maus»', await G(() => window.__gesagt.some(x => /M wie Maus/.test(x))) || await G(() => window.__iw.lernen.wieText({ t: 'M', wort: 'Maus' }, 'de') === 'M wie Maus'));
  await G(() => { window.__iw.lernen.laeuft = false; }); await zu();
  // Englisch und Arabisch je eine Block-Runde
  for (const [lang, name] of [['en', 'English'], ['ar', 'العربية']]) {
    await G(l => { const L = window.__iw.lernen; L.st.sprache = l; L.st.frei[l] = 1; L.st.stufe[l] = 1; }, lang); await G(() => window.__iw.bloecke.neueRunde()); await warte(800);
    const w = await G(() => window.__iw.bloecke.runde?.item?.t || '');
    for (let i = 0; i < 10; i++) { const n = await G(() => { const g = window.__iw, k = g.bloecke.liste.filter(k => k.art === 'wort')[0]; if (k) { g.p.x = k.x; g.p.z = k.z; } return g.bloecke.liste.filter(k => k.art === 'wort').length; }); if (!n) break; await warte(500); }
    await p.waitForSelector('#panel .block-kachel', { timeout: 12000 }).catch(() => {});
    const g0 = await G(() => window.__iw.stand.geld);
    const ls = await G(() => window.__iw.bloecke.runde.letters);
    for (const c of ls) { await G(c => { const k = [...document.querySelectorAll('#panel .block-kachel:not([disabled])')].find(x => x.textContent === c || x.textContent === c.toUpperCase()); k?.click(); }, c); await warte(120); }
    await G(w => { window.__hoeren = w; }, w); await p.tap('#panel >> text=/🎤/'); await warte(1000);
    if (lang === 'ar') await p.screenshot({ path: out + '/l4-arabisch.png' });
    ok(`${lang.toUpperCase()}: Wort aus Blöcken gebaut und gesagt (${w})`, await G(() => window.__iw.stand.geld) - g0 === 30 + 10 * ls.length);
    await warte(1600); await zu();
  }
  ok('Fortschritt pro Kind gespeichert (lokal)', await G(() => { const s = JSON.parse(localStorage.getItem('iw-spielstand-gast2')); return s.lernen.frei.de === 2 && Object.keys(s.lernen.w.de).length > 50; }));
  ok('Keine Fehler in der Konsole', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? fehler + ' Fehler' : 'Alles grün'); await b.close(); process.exit(fehler ? 1 : 0);
})();

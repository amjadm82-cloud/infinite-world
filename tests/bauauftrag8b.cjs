// Test Bauauftrag 8, Nachträge 4B/5/6/9/10: Admin jeder Wunsch, Portale (Ryan gold, Adam blau, Gast keine), magische Welt,
// Wolken-Haus, Regenbogen-Portal → fliegen, Tanz per Name, Tanz-Duell (1000 / 1 Mio), Liegestütz-Duell (Gewicht, 1000).
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8b.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
const bis = async (G, f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(250); } return false; };
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const seite = async (wer) => {
    const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false }));
      window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); };
      class FakeSR { start() { setTimeout(() => { const x = window.__hoeren || ''; if (window.__hoerenEinmal) window.__hoeren = ''; if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x }], { isFinal: true })] }); this.onend?.(); }, 150); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; });
    await p.goto('https://iw.test/?p=' + wer); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
    const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
    return { p, errs, ctx, G };
  };
  // ---------- Gast: keine Portale ----------
  { const { G, errs, ctx } = await seite('gast1'); await warte(800);
    ok('Gast: keine magischen Portale', await G(() => !(window.__iw.portale || []).length));
    ok('Gast: keine Fehler', errs.length === 0, errs.join(' | ')); await ctx.close(); }
  // ---------- Adam: blaues Portal ----------
  { const { G, errs, ctx } = await seite('adam'); await bis(G, () => (window.__iw.portale || []).length >= 2, 5000);
    ok('Adam: blaues + weisses Portal in der Stadt', await G(() => { const a = window.__iw.portale.map(x => x.art).sort().join(','); return a === 'blau,weiss'; }), await G(() => window.__iw.portale.map(x => x.art).join(',')));
    ok('Adam: keine Fehler', errs.length === 0, errs.join(' | ')); await ctx.close(); }
  // ---------- Ryan ----------
  const { p, errs, G } = await seite('ryan');
  await bis(G, () => (window.__iw.portale || []).length >= 2, 5000);
  ok('Ryan: goldenes + weisses Portal in der Stadt', await G(() => window.__iw.portale.map(x => x.art).sort().join(',') === 'gold,weiss'));
  await G(() => { const g = window.__iw, pt = g.portale.find(x => x.art === 'gold'); g.p.x = pt.x - 3; g.p.z = pt.z - 3; g.p.rot = Math.atan2(3, 3); g.kam.yaw = g.p.rot; }); await warte(900);
  await p.screenshot({ path: `${out}/b8b-portale.png` });
  // Admin: 10 verschiedene Dinge
  await G(() => window.__iw.adminPanel()); await warte(300);
  const woerter = ['Flugzeug', 'Drache', 'Einhorn', 'Hochhaus', 'Pizza', 'Roboter', 'Baum', 'helicopter', 'قطة', 'Schneemann'];
  let gut = 0; const fehlt = [];
  for (const w of woerter) { await G(x => { const f = document.getElementById('admin-feld'); f.value = x; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }, w); await warte(250);
    const a = await G(() => document.getElementById('admin-aus').textContent); if (/✨/.test(a)) gut++; else fehlt.push(w + ':' + a); }
  ok('Admin: 10 verschiedene Wünsche werden alle wahr', gut === 10, fehlt.join(' | '));
  await G(() => { const f = document.getElementById('admin-feld'); f.value = 'Zauberkiste mit Glitzerschnee'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }); await warte(250);
  ok('Admin: Unbekanntes → Wunsch-Geschenk statt «nein»', /✨/.test(await G(() => document.getElementById('admin-aus').textContent)));
  await G(() => { const f = document.getElementById('admin-feld'); f.value = 'eine Pistole'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }); await warte(250);
  ok('Admin: Kinderfilter (Waffe) → freundlich nicht erlaubt', /nicht erlaubt/.test(await G(() => document.getElementById('admin-aus').textContent)));
  await G(() => document.getElementById('panel-zu').click()); await warte(600);
  await p.screenshot({ path: `${out}/b8b-admin-10.png` });
  // Goldenes Portal → magische Welt → zurück → mächtig
  await G(() => { const g = window.__iw, pt = g.portale.find(x => x.art === 'gold'); g.p.x = pt.x; g.p.z = pt.z + 1.2; g.aktionBestimmen(); }); await warte(200);
  ok('Portal: Knopf «Durch das goldene Portal»', /goldene Portal/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => window.__iw.aktion.f()); await warte(1500);
  ok('Magische Welt: drin (Inseln, Fabelwesen, Kisten)', await G(() => { const w = window.__iw.innen?.welt8; return window.__iw.wo === 'innen' && w?.art === 'magie' && w.wesen.length === 3 && w.kisten.length === 3; }));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen.D / 2 - 8; g.p.rot = Math.PI; g.kam.yaw = Math.PI; g.kam.dist = 9; }); await warte(900);
  await p.screenshot({ path: `${out}/b8b-magische-welt.png` });
  const kiste = await G(() => { const g = window.__iw, g0 = g.stand.geld, pk = g.innen.punkte.find(x => x.welt8 === 'kiste'); g.p.x = pk.x; g.p.z = pk.z; g.aktionBestimmen(); g.aktion.f(); return g.stand.geld - g0; });
  ok('Magische Welt: Schatzkiste gibt Spielgeld', kiste === 1000, String(kiste));
  const eule = await G(() => { const g = window.__iw, pk = g.innen.punkte.find(x => x.wesen === 'eule'); g.p.x = pk.x; g.p.z = pk.z; g.aktionBestimmen(); const t = document.getElementById('k-aktion').textContent; g.aktion.f(); return t; });
  ok('Magische Welt: sprechende Eule', /Eule/.test(eule) && (await G(() => window.__iw.wesenGesprochen)) === 1);
  await G(() => document.getElementById('k-nach-hause').click()); await warte(800);
  ok('Zurück mit «Nach Hause» → wieder in der Stadt', await G(() => window.__iw.wo === 'welt'));
  ok('Goldenes Portal: danach sehr mächtig (schneller, Supersprung, grösser)', await G(() => { const k = window.__iw.stand.ba8Kraft || {}; return k.schnell > 1 && k.sprung > 1 && k.gross > 1; }), JSON.stringify(await G(() => window.__iw.stand.ba8Kraft)));
  // Weisses Portal → Wolken-Haus → Wunsch (freihändig) → draussen
  await G(() => { window.__hoeren = 'ein Hund'; window.__hoerenEinmal = true; const g = window.__iw; g.adminDinge = []; g.portalRein('weiss'); });
  // Bauauftrag 10 (B1): kein freihändiges Dauer-Zuhören mehr – grosser Knopf «gedrückt halten und sprechen»
  await bis(G, () => !!document.getElementById('wolken-mic'), 8000); await G(() => { window.__hoeren = 'ein Hund'; window.__hoerenEinmal = true; document.getElementById('wolken-mic').click(); });
  ok('Wolken-Haus: Knopf drücken und sprechen, Wunsch wird wahr', await bis(G, () => (window.__iw.wolkenWuensche || []).length >= 1, 8000));
  await p.screenshot({ path: `${out}/b8b-wolken-haus.png` });
  await G(() => window.__iw.raus());
  ok('Wolken-Wunsch steht draussen in der Welt', await bis(G, () => (window.__iw.wolkenDraussen || 0) >= 1 && window.__iw.adminDinge.some(a => a.sc === window.__iw.welt), 4000));
  ok('Weisses Portal macht stark', await G(() => !!window.__iw.stand.ba8Kraft?.stark));
  // Regenbogen-Portal per Admin-Wunsch → Superkräfte → fliegen
  await G(() => window.__iw.adminPanel()); await warte(200);
  await G(() => { const f = document.getElementById('admin-feld'); f.value = 'Regenbogen-Portal'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }); await warte(300);
  ok('Admin «Regenbogen-Portal» → Portal erscheint', await G(() => window.__iw.portale.some(x => x.art === 'regenbogen')));
  await G(() => document.getElementById('panel-zu').click()); await warte(200);
  await G(() => window.__iw.portalRein('regenbogen')); await warte(1200);
  await G(() => { const g = window.__iw, pk = g.innen.punkte.find(x => x.welt8 === 'superkraft'); g.p.x = pk.x; g.p.z = pk.z; g.aktionBestimmen(); g.aktion.f(); });
  await G(() => window.__iw.raus()); await warte(600);
  ok('Superkräfte: fliegen + Titel «Boss des Universums»', await G(() => { const k = window.__iw.stand.ba8Kraft; return k.fliegen && k.titel && !!window.__iw.titelSchild && !document.getElementById('kraft-leiste').hidden; }));
  await p.dispatchEvent('#k-hoch', 'pointerdown'); await warte(3500); await p.dispatchEvent('#k-hoch', 'pointerup');
  ok('Fliegen: ⬆️ → Ryan fliegt hoch', await G(() => window.__iw.p.y >= 2.5), String(await G(() => window.__iw.p.y)));
  await G(() => { const g = window.__iw; g.kam.dist = 10; }); await warte(600); await p.screenshot({ path: `${out}/b8b-fliegen.png` });
  await p.dispatchEvent('#k-runter', 'pointerdown'); await warte(2500); await p.dispatchEvent('#k-runter', 'pointerup');
  // Tanz per Name
  await G(() => window.__iw.tanzPanel()); await warte(300);
  await G(() => { const f = document.getElementById('tanz-name'); f.value = 'L-Tanz'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }); await warte(400);
  ok('Tanz per Name: «L-Tanz» gespeichert und im Wettbewerb wählbar', await G(() => { const st = window.__iw.stand; return st.w7.eigeneTaenze.some(d => d.name === 'L-Tanz') && [...document.querySelectorAll('[id^=tanz-e]')].some(b => /L-Tanz/.test(b.textContent)); }));
  await G(() => document.getElementById('tanz-zeigen').click()); await warte(1200);
  ok('Tanz per Name: Figur tanzt (eigene Arm-Pose L)', await G(() => !!window.__iw.vorTanz && Math.abs(window.__iw.fig.arme[0].rotation.z) > 0.5));
  await p.screenshot({ path: `${out}/b8b-l-tanz.png` }); await warte(7500);
  // Tanz-Duell: zu wenig Geld, dann 1000 bezahlen → 1 Mio
  await G(() => { const g = window.__iw; g.__geld = g.stand.geld; g.stand.geld = 500; g.duellPanel('tanz'); }); await warte(200);
  await G(() => document.getElementById('duell-los').click()); await warte(200);
  ok('Tanz-Duell: ohne 1000 freundlicher Hinweis', /brauchst 1000/.test(await G(() => document.getElementById('duell-info').textContent)));
  await G(() => { const g = window.__iw; g.stand.geld = 5000; g.CFG.ba8 = { ...(g.CFG.ba8 || {}), duellSek: 1.2, duellRunden: 2, duellSieg: 'ich' }; document.getElementById('duell-los').click(); });
  ok('Tanz-Duell: 1000 Startgeld bezahlt', await G(() => window.__iw.stand.geld === 4000));
  await warte(1500); await p.screenshot({ path: `${out}/b8b-tanz-duell.png` });
  ok('Tanz-Duell: Gewinner bekommt 1 Million', await bis(G, () => window.__iw.duellErgebnis?.art === 'tanz', 25000) && await G(() => window.__iw.duellErgebnis.sieg && window.__iw.stand.geld === 4000 + 1000000), JSON.stringify(await G(() => window.__iw.duellErgebnis)));
  await p.screenshot({ path: `${out}/b8b-tanz-sieg.png` });
  await G(() => document.getElementById('duell-fertig').click());
  // Liegestütz-Duell mit Gewicht
  await G(() => { const g = window.__iw; g.CFG.ba8 = { ...g.CFG.ba8, liegeSek: 4, gegnerKraft: 3, liegeSprache: false }; g.duellPanel('lieg'); }); await warte(200);
  await G(() => document.getElementById('duell-los').click()); await warte(400);
  await G(() => { document.getElementById('lieg-gewicht').click(); document.getElementById('lieg-gewicht').click(); });
  for (let i = 0; i < 6; i++) { await G(() => document.getElementById('lieg-tipp')?.click()); await warte(300); }
  const lg = await G(() => ({ kg: window.__iw.duell.kg, n: window.__iw.duell.zahl.ich, p: window.__iw.duell.punkte.ich, scheiben: window.__iw.duell.gew.children.length }));
  ok('Liegestütz: Gewicht auf den Rücken (+10 kg) und Zähler', lg.kg === 10 && lg.scheiben === 2 && lg.n >= 5 && lg.p > lg.n, JSON.stringify(lg));
  await p.screenshot({ path: `${out}/b8b-liegestuetz.png` });
  const g0 = await G(() => window.__iw.stand.geld);
  ok('Liegestütz: Gegner kann nicht mehr → «Uff, du bist zu stark!», Gewinner bekommt 1000', await bis(G, () => window.__iw.duellErgebnis?.art === 'lieg', 25000) && await G(g0 => window.__iw.duellErgebnis.sieg && window.__iw.stand.geld === g0 + 1000 && window.__gesagt.some(s => /zu stark/.test(s)), g0));
  await p.screenshot({ path: `${out}/b8b-liegestuetz-sieg.png` });
  await G(() => document.getElementById('duell-fertig').click());
  ok('Ryan: keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut');
  await b.close(); process.exit(fehler ? 1 : 0);
})();

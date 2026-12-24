// Test Bauauftrag 8, Nachtrag 12: Wunsch-Helfer – Wunsch sprechen → Code + grüner Knopf → erscheint in Papas Wunschliste,
// Status geschickt → freigegeben → gebaut, verbotener Wunsch abgelehnt, ohne Internet wartet er und wird später geschickt, Gast hat keinen Helfer.
// Der Vermittler wird im Test nachgebaut (Papas Wunschliste = Liste im Test).
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag8i.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
const papaListe = new Map(); let netzAus = false;
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const seite = async wer => { const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('https://rayan.mmchad99.workers.dev/wunsch**', async r => {
      if (netzAus) return r.abort('internetdisconnected'); const u = new URL(r.request().url()), h = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (u.pathname === '/wunsch/status') { const o = {}; for (const c of (u.searchParams.get('codes') || '').split(',')) o[c] = papaListe.get(c)?.status || 'unbekannt'; return r.fulfill({ status: 200, headers: h, body: JSON.stringify(o) }); }
      const d = JSON.parse(r.request().postData() || '{}'); papaListe.set(d.code, { ...d, status: 'geschickt' }); return r.fulfill({ status: 200, headers: h, body: JSON.stringify({ ok: true, code: d.code }) }); });
    await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false }));
      window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = [];
      class FakeSR { start() { setTimeout(() => { const x = window.__hoerQ.shift() || ''; if (x) this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: x }], { isFinal: true })] }); this.onend?.(); }, 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; });
    await p.goto('https://iw.test/?p=' + wer); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
    const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
    await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1500); return { p, G, errs }; };
  const bis = async (G, f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(300); } return false; };
  const R = await seite('ryan'), { p, G } = R;
  ok('Wunsch-Helfer steht neben dem Spiele-Computer', await G(() => !!window.__iw.wunschHelfer && window.__iw.innen.punkte.some(p => p.w7 === 'wunschhelfer8')));
  await G(() => { const g = window.__iw, pk = g.innen.punkte.find(p => p.w7 === 'wunschhelfer8'); g.p.x = pk.x; g.p.z = pk.z + 0.4; g.p.rot = Math.PI; }); await warte(1200);
  ok('Knopf «Wunsch-Helfer»', /Wunsch-Helfer/.test(await G(() => document.getElementById('k-aktion').textContent)));
  await G(() => document.getElementById('k-aktion').click()); await warte(400);
  ok('Helfer begrüsst mit Stimme', await bis(G, () => window.__gesagt.some(s => /Was wünschst du dir Neues/.test(s)), 15000), JSON.stringify(await G(() => window.__gesagt.slice(-3))));
  await G(() => { window.__hoerQ.push('Ich wünsche mir ein fliegendes Piratenschiff mit Regenbogen-Segeln'); document.getElementById('wunsch-mikro').click(); });
  ok('Wunsch gesprochen → aufgeschrieben mit Code und grünem Knopf', await bis(G, () => /^W-[A-Z0-9]{4}$/.test(document.getElementById('wunsch-code')?.textContent || '') && /Piratenschiff/.test(document.getElementById('wunsch-karte').textContent) && /An Papa schicken/.test(document.getElementById('wunsch-schicken')?.textContent || '') && document.getElementById('wunsch-schicken').classList.contains('gruen'), 10000));
  const code = await G(() => document.getElementById('wunsch-code').textContent);
  await p.screenshot({ path: `${out}/b8i-wunsch-karte.png` });
  ok('Noch nichts geschickt, bevor der Knopf gedrückt ist', papaListe.size === 0);
  await G(() => document.getElementById('wunsch-schicken').click());
  ok('«Wunsch geschickt – Papa schaut ihn an»', await bis(G, () => /Papa schaut ihn an/.test(document.getElementById('sprechtext').textContent) && !!document.getElementById('wunsch-info'), 10000));
  const pw = papaListe.get(code);
  ok('Erscheint in Papas Wunschliste (nur Vorname + Wunsch)', !!pw && pw.name === 'Ryan' && /Piratenschiff/.test(pw.text) && Object.keys(pw).sort().join() === 'code,name,sprache,status,text', JSON.stringify(pw));
  ok('Meine Wünsche: Status «geschickt»', await G(c => /geschickt/.test(document.querySelector(`[data-code="${c}"] .wunsch-st`)?.textContent || ''), code));
  await G(() => { window.__hoerQ.push('eine Pistole'); document.getElementById('wunsch-mikro').click(); }); await warte(1200);
  ok('Verbotener Wunsch freundlich abgelehnt', await G(() => window.__iw.wunschVerboten === 1 && window.__iw.wunschListe().length === 1 && /geht leider nicht/.test(document.getElementById('toast').textContent)));
  // Papa gibt frei → Kind sieht «freigegeben»; dann gebaut
  papaListe.get(code).status = 'freigegeben';
  await G(() => window.__iw.wunschHelferPanel());
  ok('Papa gibt frei → «freigegeben»', await bis(G, c => /freigegeben/.test(document.querySelector(`[data-code="${c}"] .wunsch-st`)?.textContent || ''), 10000, code));
  papaListe.get(code).status = 'gebaut'; await G(() => window.__iw.wunschHelferPanel());
  ok('Papa baut → «gebaut»', await bis(G, c => /gebaut/.test(document.querySelector(`[data-code="${c}"] .wunsch-st`)?.textContent || ''), 10000, code));
  // Ohne Internet
  netzAus = true;
  await G(() => { document.getElementById('wunsch-text').value = 'Ein Zoo mit sprechenden Pinguinen'; document.getElementById('wunsch-auf').click(); }); await warte(300);
  const code2 = await G(() => document.getElementById('wunsch-code').textContent);
  await G(() => document.getElementById('wunsch-schicken').click());
  ok('Ohne Internet: Wunsch wartet', await bis(G, c => window.__iw.wunschListe().find(w => w.code === c)?.status === 'wartet', 10000, code2));
  netzAus = false; await G(() => window.__iw.wunschHelferPanel());
  ok('Internet wieder da → wird nachgeschickt', await bis(G, c => window.__iw.wunschListe().find(w => w.code === c)?.status === 'geschickt', 15000, code2) && papaListe.has(code2));
  await p.screenshot({ path: `${out}/b8i-meine-wuensche.png` });
  ok('Keine automatische Umsetzung (nur Liste)', await G(() => !window.__iw.adminDinge?.some?.(d => /Piratenschiff/.test(JSON.stringify(d)))));
  const Gast = await seite('gast1');
  ok('Gast hat keinen Wunsch-Helfer', await Gast.G(() => !window.__iw.innen.punkte.some(p => p.w7 === 'wunschhelfer8')));
  ok('Keine JS-Fehler', R.errs.length === 0 && Gast.errs.length === 0, [...R.errs, ...Gast.errs].slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); await b.close(); process.exit(fehler ? 1 : 0);
})();

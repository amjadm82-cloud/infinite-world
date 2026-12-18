// Test Bauauftrag 6 Teil C (1): Schlafen nur nachts, «Rayan» rufen, Bilder (WLAN, Filter, Eltern, Monster),
// Gesucht-Plakate werden sichtbar geklebt, Leute erkennen erst nach dem Plakat, Polizeistation erkennt immer.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag6c.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx);
  let bildAnfragen = 0;
  await ctx.route('https://api.openverse.org/**', r => {
    if (/thumb/.test(r.request().url())) return r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    bildAnfragen++;
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ results: [
      { title: 'Happy puppy in the grass', creator: 'Anna', license: 'by', mature: false, thumbnail: 'https://api.openverse.org/v1/images/a/thumb/', tags: [{ name: 'dog' }] },
      { title: 'Scary zombie dog', creator: 'X', license: 'by', mature: false, thumbnail: 'https://api.openverse.org/v1/images/b/thumb/', tags: [{ name: 'horror' }] },
      { title: 'Dog with ball', creator: 'Ben', license: 'cc0', mature: false, thumbnail: 'https://api.openverse.org/v1/images/c/thumb/', tags: [{ name: 'dog' }] },
      { title: 'Dog', creator: 'Y', license: 'by', mature: true, thumbnail: 'https://api.openverse.org/v1/images/d/thumb/', tags: [] }] }) });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen' }));
    class FakeSR { start() { window.__srStarts = (window.__srStarts || 0) + 1; this.T = setTimeout(() => { const txt = window.__hoeren ?? ''; if (txt) this.onresult?.({ results: [[{ transcript: txt }]] }); this.onend?.(); }, 150); } stop() {} abort() { clearTimeout(this.T); this.onend?.(); } }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
    window.__online = true; Object.defineProperty(Navigator.prototype, 'onLine', { get: () => window.__online, configurable: true });
  });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a); await G(() => clearTimeout(window.__iw.ballone.T));
  const zu = () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); });
  const blase = () => G(() => document.getElementById('sprechtext').textContent);

  // ---------- C13 Schlafen ----------
  await G(() => { const g = window.__iw; g.stand.tageszeit = 12; g.schlafen(); });
  ok('Tagsüber schlafen: «Es ist noch nicht Nacht»', /noch nicht Nacht/.test(await blase()), await blase());
  ok('… und nirgends «Es ist schon sonnig»', !(await G(() => document.body.innerText.includes('schon sonnig'))));
  await G(() => { const g = window.__iw; g.stand.tageszeit = 23; g.schlafen(); });
  const s1 = await G(() => ({ blende: !document.getElementById('schlaf-blende').hidden, zeit: window.__iw.stand.tageszeit }));
  await p.screenshot({ path: `${out}/b6-schlafen.png` });
  await warte(1300);
  const s2 = await G(() => ({ blende: !document.getElementById('schlaf-blende').hidden, zeit: window.__iw.stand.tageszeit }));
  ok('Nachts: 1 Sekunde schlafen, dann ist Tag', s1.blende && Math.floor(s1.zeit) === 23 && !s2.blende && Math.floor(s2.zeit) === 7, JSON.stringify({ s1, s2 }));

  // ---------- C15 ----------
  ok('Ryan: 1 Billion bleibt (+100)', (await G(() => window.__iw.stand.geld)) >= 1000000000000);

  // ---------- C11 «Rayan» rufen ----------
  const ruf = await G(async () => { const g = window.__iw; window.__hoeren = 'Rayan'; g.rayanWachJetzt(); for (let i = 0; i < 20 && document.getElementById('panel').hidden; i++) await new Promise(r => setTimeout(r, 150));
    window.__hoeren = ''; return { offen: !document.getElementById('panel').hidden, titel: document.getElementById('panel-titel').textContent, zahl: g.rayanRufZahl }; });
  ok('«Rayan» sagen → Rayan erscheint', ruf.offen && ruf.zahl === 1, JSON.stringify(ruf));
  await warte(500); await p.screenshot({ path: `${out}/b6-rayan-gerufen.png` });
  await zu();
  const ruf2 = await G(async () => { const g = window.__iw; window.__hoeren = 'Ryan geht einkaufen'; g.rayanWachJetzt(); await new Promise(r => setTimeout(r, 700)); window.__hoeren = ''; return { offen: !document.getElementById('panel').hidden, zahl: g.rayanRufZahl }; });
  ok('Ein normaler Satz mit «Ryan» ruft Rayan nicht', !ruf2.offen && ruf2.zahl === 1, JSON.stringify(ruf2));
  ok('Arabisch «ريان» ruft auch', await G(() => import('./src/rayan6.js').then(m => m.istRayanRuf('ريان') && m.istRayanRuf('hey Raian') && !m.istRayanRuf('Ryan fährt Auto'))));

  // ---------- Bilder ----------
  const frag = async (text) => { await G(x => { const f = document.querySelector('#panel .rayan-feld'); f.value = x; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }, text); for (let i = 0; i < 40 && (await G(() => /suche Bilder/.test(document.getElementById('rayan-antwort').textContent))); i++) await warte(250); await warte(400);
    return G(() => ({ antwort: document.getElementById('rayan-antwort').textContent, bilder: document.querySelectorAll('#rayan-bilder img').length, monster: !!document.querySelector('#rayan-bilder canvas.schleim-monster'),
      text: document.getElementById('rayan-bilder').innerText })); };
  await G(() => window.__iw.rayanPanel()); await warte(300);
  await G(() => { window.__online = false; });
  const off = await frag('Zeig mir ein Bild von einem Hund');
  ok('Ohne WLAN: «Sorry, kein WLAN. Für Bilder brauchst du WLAN.»', off.antwort === 'Sorry, kein WLAN. Für Bilder brauchst du WLAN.' && off.bilder === 0 && bildAnfragen === 0, off.antwort);
  const mo = await frag('Zeig mir ein Monster');
  ok('«Monster» → lustiges grünes Schleim-Monster (auch ohne WLAN)', mo.monster, mo.antwort);
  await p.screenshot({ path: `${out}/b6-rayan-monster.png` });
  await G(() => { window.__online = true; });
  const on = await frag('Zeig mir ein Bild von einem Hund');
  ok('Mit WLAN: kindersichere Hundebilder', on.bilder === 2 && bildAnfragen === 1 && !/zombie/i.test(on.text), JSON.stringify(on));
  await warte(600); await p.screenshot({ path: `${out}/b6-rayan-bilder.png` });
  const url = await G(() => [...document.querySelectorAll('#rayan-bilder img')].map(i => i.src).join(' '));
  const vorher = bildAnfragen; const bose = await frag('Zeig mir ein Bild von einer Pistole');
  ok('Strenger Filter: verbotene Suche wird nicht gesucht', bildAnfragen === vorher && bose.bilder === 0 && /zeige ich nicht/.test(bose.antwort), bose.antwort);
  // Elternschalter
  await zu(); await G(() => window.__iw.einstellungen()); await warte(300);
  const eltern = await G(async () => { const box = document.getElementById('eltern-antwort').parentElement; const m = box.querySelector('span').textContent.match(/(\d+) × (\d+)/);
    const f = document.getElementById('eltern-antwort'); f.value = '1'; box.querySelector('button').click(); await new Promise(r => setTimeout(r, 100)); const falsch = document.getElementById('bilder-status').textContent;
    f.value = String(m[1] * m[2]); box.querySelector('button').click(); await new Promise(r => setTimeout(r, 200)); return { falsch, danach: document.getElementById('bilder-status').textContent }; });
  ok('Elternschalter: nur mit richtiger Elternfrage, dann Bilder aus', /✅/.test(eltern.falsch) && /🚫/.test(eltern.danach), JSON.stringify(eltern));
  await zu(); await G(() => window.__iw.rayanPanel()); await warte(300);
  const aus = await frag('Zeig mir ein Bild von einer Katze');
  ok('Bilder aus → Rayan sagt «Frag Mama oder Papa»', /Mama oder Papa/.test(aus.antwort) && aus.bilder === 0, aus.antwort);
  await zu(); await G(() => { const E = JSON.parse(localStorage.getItem('iw-einstellungen')); return E.bilderAus; }).then(v => ok('Elternschalter bleibt gespeichert', v === true));

  // ---------- C14 Plakate ----------
  await G(() => { const g = window.__iw; g.stand.tageszeit = 14; g.stand.gesucht = { seit: Date.now() }; g.schutzBis = Date.now() + 600000; g.plakateAufhaengen(); });
  const pl0 = await G(() => { const g = window.__iw; return { n: g.plakate.length, geklebt: g.plakate.filter(q => q.userData.geklebt).length, kennen: g.npc.filter(n => n.kenntPlakat).length }; });
  ok('Plakate hängen nicht sofort – die Polizei muss sie kleben', pl0.n > 3 && pl0.geklebt === 0 && pl0.kennen === 0, JSON.stringify(pl0));
  // Simulierte Zeit: Polizist geht hin und klebt (das Spiel läuft headless langsam)
  const pl1 = await G(() => { const g = window.__iw; let sah = null; for (let i = 0; i < 400; i++) { g.plakatKleben(0.05); const j = g.plakatJob; if (j?.phase === 'kleben' && j.t > 0.6 && !sah) sah = { scale: +j.p.scale.x.toFixed(2), sichtbar: g.plakatPolizist.group.visible, schild: g.plakatPolizist.kleber.visible, d: +Math.hypot(g.plakatPolizist.group.position.x - j.p.position.x, g.plakatPolizist.group.position.z - j.p.position.z).toFixed(2) }; if (sah && g.plakate.some(q => q.userData.geklebt && q === j?.p)) break; if (sah && !g.plakatJob) break; }
    return { sah, geklebt: g.plakate.filter(q => q.userData.geklebt).length }; });
  ok('Polizist klebt sichtbar (geht zur Wand, Plakat wächst)', pl1.sah && pl1.sah.sichtbar && pl1.sah.schild && pl1.sah.scale > 0.2 && pl1.sah.scale < 1 && pl1.sah.d < 1.2 && pl1.geklebt >= 1, JSON.stringify(pl1));
  // Screenshot: Polizist beim Kleben
  await G(() => { const g = window.__iw; if (!g.plakatJob) { const q = g.plakate[0]; q.userData.geklebt = false; q.scale.setScalar(0.01); } for (let i = 0; i < 200 && g.plakatJob?.phase !== 'kleben'; i++) g.plakatKleben(0.05); g.plakatKleben(0.6); const f = g.plakatPolizist.group, q = g.plakatJob.p;
    g.__kam ||= g.kameraUpdate; g.kameraUpdate = () => { const k = g.kamera; k.position.set(q.position.x + q.userData.nx * 5 + q.userData.nz * 2, 2.4, q.position.z + q.userData.nz * 5 - q.userData.nx * 2); k.lookAt(q.position.x, 1.6, q.position.z); };
    g.__pk = g.plakatKleben; g.plakatKleben = () => {}; });
  await warte(2500); await p.screenshot({ path: `${out}/b6-plakat-kleben.png` });
  await G(() => { const g = window.__iw; g.kameraUpdate = g.__kam; g.plakatKleben = g.__pk; for (let i = 0; i < 3000 && g.plakate.some(q => !q.userData.geklebt); i++) g.plakatKleben(0.1); });
  const pl2 = await G(async () => { const g = window.__iw; const P = g.npc.filter(n => !n.auto); const q = g.plakate[0].position;
    P[0].obj.position.set(q.x + 3, 0, q.z + 3); P[1].obj.position.set(q.x + 3000, 0, q.z + 3000); g.plakatSchau = 0; g.gesuchtUpdate(0.016);
    const r = { erster: P[0].kenntPlakat, weit: !!P[1].kenntPlakat }; return { ...r, alle: g.plakate.every(q => q.userData.geklebt), kennen: g.npc.filter(n => n.kenntPlakat).length, npc: g.npc.filter(n => !n.auto).length }; });
  ok('Leute, die ein Plakat gesehen haben, erkennen Ryan (die anderen nicht)', pl2.alle && pl2.erster && !pl2.weit && pl2.kennen < pl2.npc, JSON.stringify(pl2));
  // Polizeistation: immer erkannt
  await G(() => { const g = window.__iw; g.stand.gesucht = { seit: Date.now() }; g.betreten(g.orte.find(o => o.id === 'polizei')); }); await warte(4000);
  const st = await G(() => ({ panel: document.getElementById('panel-titel').textContent, offen: !document.getElementById('panel').hidden, gesucht: !!window.__iw.stand.gesucht }));
  ok('In der Polizeistation wird man immer erkannt', st.offen && /Polizei/.test(st.panel) && !st.gesucht, JSON.stringify(st));
  await zu(); await warte(500);
  ok('Danach im Gefängnis', !!(await G(() => window.__iw.stand.gefaengnis)));
  await G(() => { const g = window.__iw; g.freilassen(); if (g.wo === 'innen') g.raus(); });

  ok('Keine Fehler im Browser', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ Alles grün');
  await b.close(); process.exit(fehler ? 1 : 0);
})();

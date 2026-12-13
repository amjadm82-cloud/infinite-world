// Ende-zu-Ende-Test (Touch wie iPad / Samsung-Tablet / iPhone): laufen, springen, fahren, GPS-Route, Autopilot,
// Bank (16 → 50, zu wenig Geld), Wunsch 1000, aus jedem Gebäude raus, offline, keine externen Anfragen.
// Aufruf: NODE_PATH=$(npm root -g) node tests/e2e.cjs [Gerät] [ausgabeordner]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape';
const out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; if (process.env.LAUT) console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH', serviceWorkers: 'allow' });
  await bedienen(ctx);
  const p = await ctx.newPage();
  const errs = [], ext = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/audio\/index\.json|404/.test(m.text())) errs.push(m.text()); });
  ctx.on('request', r => { const u = r.url(); if (!u.startsWith('https://iw.test/') && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u); });
  // Allein spielen: "Zusammen spielen" aus → es darf keine einzige externe Anfrage geben
  await p.addInitScript(() => { if (!localStorage.getItem('iw-einstellungen')) localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true })); });
  await p.goto('https://iw.test/ryan/');
  await p.waitForURL(/\?p=ryan/);
  await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  await p.tap('#start-knopf'); await warte(1500);
  const G = (f, arg) => p.evaluate(f, arg);
  ok('Start als Ryan über /ryan/', await G(() => window.__iw.sp.id === 'ryan'));
  ok('Startauto geschenkt: Auto-Knopf sofort da', await G(() => window.__iw.stand.autos.length === 1 && !!window.__iw.auto) && await p.isVisible('#k-auto'));
  const cdp = await ctx.newCDPSession(p);
  const touchDrag = async (sel, dx, dy, ms) => {
    const r = await p.locator(sel).boundingBox(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 5, y: y + dy * i / 5, id: 1 }] }); await warte(30); }
    await warte(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // --- Laufen (Joystick links) ---
  let a = await G(() => ({ ...window.__iw.p }));
  await touchDrag('#joystick', 0, -60, 2500);
  let c = await G(() => ({ ...window.__iw.p }));
  ok('Laufen mit Joystick', Math.hypot(c.x - a.x, c.z - a.z) > 1, `${Math.hypot(c.x - a.x, c.z - a.z).toFixed(1)} m`);
  // --- Springen ---
  await p.tap('#k-springen'); await warte(150);
  ok('Springen', await G(() => window.__iw.p.y > 0.05 || window.__iw.p.vy !== 0));
  await p.screenshot({ path: `${out}/01-laufen.png` });
  // --- GPS-Route zur Bank ---
  await p.tap('#k-gps'); await warte(400);
  ok('GPS-Karte öffnet sich', await p.isVisible('#karte'));
  await p.screenshot({ path: `${out}/02-gps-karte.png` });
  await p.locator('#karte-liste button', { hasText: 'Bank' }).tap(); await warte(400);
  await p.screenshot({ path: `${out}/03-gps-route.png` });
  await warte(1200);
  ok('Route zur Bank berechnet', await G(() => !!window.__iw.navi.route && window.__iw.zielOrt.id === 'bank'), await G(() => window.__iw.navi.route ? Math.round(window.__iw.navi.restDistanz(window.__iw.p.x, window.__iw.p.z)) + ' m' : ''));
  ok('Pfeil auf der Strasse sichtbar', await G(() => window.__iw.navi.pfeil.visible && !!window.__iw.navi.band));
  // --- Beamen über das GPS ---
  { const vor = await G(() => ({ x: window.__iw.p.x, z: window.__iw.p.z }));
    await p.tap('#k-gps'); await warte(300); await p.tap('#km-beam'); await warte(100);
    await p.locator('#karte-liste button', { hasText: 'Eisdiele' }).tap(); await warte(500);
    const n = await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'eisdiele'); return { d: Math.hypot(g.p.x - o.x, g.p.z - o.z), zu: document.getElementById('karte').hidden }; });
    ok('GPS: Beamen zur Eisdiele sofort', n.d < 12 && n.zu, `${n.d.toFixed(1)} m vor der Tür`);
    await p.screenshot({ path: `${out}/04b-gebeamt.png` });
    await p.tap('#k-gps'); await warte(300); await p.tap('#km-weg'); await warte(100); await p.tap('#karte-zu'); await warte(100);
    // zurück zur Bank-Route für die nächsten Schritte
    await G(() => { const g = window.__iw; g.navigiere('bank'); }); }
  // --- Befreien: Figur in eine Hauswand stellen, Knopf drücken ---
  { await G(() => { const g = window.__iw, st = g.stadt; const b = st.d.buildings.find(b => b.p.length > 3 && Math.abs(b.p[0][0] - g.p.x) < 400); const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length; g.p.x = cx; g.p.z = cz; });
    const drin = await G(() => !window.__iw.stadt.frei(window.__iw.p.x, window.__iw.p.z));
    await p.tap('#k-befreien'); await warte(300);
    ok('Befreien-Knopf: aus einer Wand zurück auf die Strasse', drin && await G(() => window.__iw.stadt.frei(window.__iw.p.x, window.__iw.p.z)));
    await G(() => window.__iw.navigiere('bank')); }
  await p.screenshot({ path: `${out}/04-route-3d.png` });
  // --- Wunsch 1000 (ohne Mikrofon: Bildauswahl) ---
  await G(() => { window.__iw.stand.geld = 1500; });
  await p.tap('#k-wunsch'); await warte(300);
  await p.locator('.bild-knopf', { hasText: '🚗' }).first().tap(); await warte(200);
  await p.locator('.farb-knopf').first().tap();
  await p.screenshot({ path: `${out}/05-wunsch.png` });
  await p.locator('.p-knopf', { hasText: '1’000' }).or(p.locator('.p-knopf', { hasText: '1000' })).or(p.locator('.p-knopf', { hasText: "1'000" })).first().tap(); await warte(300);
  let st = await G(() => ({ geld: window.__iw.stand.geld, autos: window.__iw.stand.autos.length }));
  ok('Wunsch kostet 1000 und erfüllt sich (rotes Auto)', st.geld === 500 && st.autos === 2, `Geld ${st.geld}, Autos ${st.autos}`);
  await p.locator('.bild-knopf', { hasText: '🐶' }).first().tap(); await warte(100);
  await p.locator('.p-knopf.gruen').first().tap(); await warte(200);
  const wm = await p.textContent('#wunsch-meldung').catch(() => '');
  st = await G(() => ({ geld: window.__iw.stand.geld, tiere: window.__iw.stand.tiere.length }));
  ok('Wunsch mit zu wenig Geld: nichts abgezogen', st.geld === 500 && st.tiere === 0 && /nicht genug Geld\. Du hast 500/.test(wm), wm);
  await p.tap('#panel-zu');
  // --- Auto: einsteigen, fahren ---
  await G(() => { const g = window.__iw; g.autoHolen(); });
  await warte(300);
  await G(() => { const g = window.__iw; g.p.x = g.auto.x + 2.5; g.p.z = g.auto.z; });
  await warte(1200);
  ok('Knopf «Einsteigen» erscheint', await p.isVisible('#k-auto') && /Einsteigen/.test(await p.textContent('#k-auto')));
  await p.tap('#k-auto'); await warte(300);
  ok('Ins Auto eingestiegen', await G(() => window.__iw.imAuto));
  a = await G(() => ({ x: window.__iw.auto.x, z: window.__iw.auto.z }));
  await touchDrag('#joystick', 0, -70, 3000);
  c = await G(() => ({ x: window.__iw.auto.x, z: window.__iw.auto.z, v: window.__iw.auto.v }));
  ok('Fahren mit Joystick', Math.hypot(c.x - a.x, c.z - a.z) > 2, `${Math.hypot(c.x - a.x, c.z - a.z).toFixed(1)} m`);
  await p.screenshot({ path: `${out}/06-fahren.png` });
  // --- Autopilot zur Bank ---
  await G(() => window.__iw.navigiere('bank')); await warte(300);
  ok('Autopilot-Knopf im Auto sichtbar', await p.isVisible('#k-autopilot'));
  await p.tap('#k-autopilot');
  const d0 = await G(() => window.__iw.navi.restDistanz(window.__iw.auto.x, window.__iw.auto.z));
  await warte(12000);
  const d1 = await G(() => window.__iw.navi.route ? window.__iw.navi.restDistanz(window.__iw.auto.x, window.__iw.auto.z) : 0);
  ok('Autopilot fährt Richtung Ziel', d1 < d0 - 10, `${Math.round(d0)} m → ${Math.round(d1)} m` + await G(() => ' panel:' + (document.getElementById('panel').hidden ? '-' : document.getElementById('panel-titel').textContent) + ' ap:' + window.__iw.autopilot + ' v:' + window.__iw.auto.v.toFixed(1) + ' pol:' + window.__iw.polizei.zustand));
  await p.screenshot({ path: `${out}/07-autopilot.png` });
  await p.tap('#k-auto'); await warte(200);
  ok('Aussteigen', await G(() => !window.__iw.imAuto));
  // --- Bank: 16 → 50 und zu wenig Geld ---
  await G(() => { const g = window.__iw; const o = g.orte.find(o => o.id === 'bank'); g.p.x = o.x; g.p.z = o.z; g.stand.geld = 100; g.stand.konto = 0; g.stand.anlagen = []; });
  await warte(500);
  ok('Knopf «Hinein: Bank» an der Tür', /Bank/.test(await p.textContent('#k-aktion')));
  await p.tap('#k-aktion'); await warte(500);
  ok('In der Bank', await G(() => window.__iw.wo === 'innen' && window.__iw.innen.def.id === 'bank'));
  ok('«Raus»-Knopf ist sichtbar', await p.isVisible('#k-raus'));
  await G(() => { const g = window.__iw; const pk = g.innen.punkte.find(x => x.bank); g.p.x = pk.x; g.p.z = pk.z + 0.5; });
  await warte(500);
  await p.tap('#k-aktion'); await warte(300);
  ok('Bank-Fenster offen, Raus-Knopf im Fenster', await p.isVisible('#panel') && await p.locator('#panel-inhalt .p-knopf', { hasText: 'Raus' }).isVisible());
  for (const z of ['1', '6']) await p.locator('.zahlenfeld button', { hasText: new RegExp('^' + z + '$') }).tap();
  await p.locator('#panel-inhalt .p-knopf.gruen', { hasText: 'Einzahlen' }).last().tap(); await warte(200);
  st = await G(() => ({ geld: window.__iw.stand.geld, anl: window.__iw.stand.anlagen.map(a => a.auf) }));
  ok('16 eingezahlt → wird 50', st.geld === 84 && st.anl[0] === 50, JSON.stringify(st));
  await p.screenshot({ path: `${out}/08-bank.png` });
  for (const z of ['5', '0', '0']) await p.locator('.zahlenfeld button', { hasText: new RegExp('^' + z + '$') }).tap();
  await p.locator('#panel-inhalt .p-knopf.gruen', { hasText: 'Einzahlen' }).last().tap(); await warte(200);
  const msg = await p.textContent('#bank-meldung');
  st = await G(() => ({ geld: window.__iw.stand.geld, n: window.__iw.stand.anlagen.length }));
  ok('Zu wenig Geld: Meldung und nichts abgezogen', /Du hast nicht genug Geld\. Du hast 84\./.test(msg) && st.geld === 84 && st.n === 1, msg);
  await p.screenshot({ path: `${out}/09-bank-zu-wenig.png` });
  await G(() => { window.__iw.stand.spielzeit += 61; }); await warte(1300);
  ok('Nach 1 Minute Spielzeit: 50 direkt im Geldbeutel (Bauauftrag 3)', await G(() => window.__iw.stand.geld >= 134 && !window.__iw.stand.anlagen.length));
  await p.locator('#panel-inhalt .p-knopf', { hasText: 'Abholen' }).first().tap(); await warte(100);
  await p.locator('#panel-inhalt .p-knopf.gruen', { hasText: 'Abholen' }).last().tap(); await warte(200);
  ok('Abholen: 50 zurück im Geldbeutel', await G(() => window.__iw.stand.geld === 134 && window.__iw.stand.konto === 0));
  await p.locator('#panel-inhalt .p-knopf', { hasText: 'Raus' }).tap(); await warte(200);
  await p.tap('#k-raus'); await warte(300);
  ok('Aus der Bank wieder raus', await G(() => window.__iw.wo === 'welt'));
  // --- Auto im Autohaus kaufen ---
  await G(() => { const g = window.__iw; g.stand.geld = 600; const o = g.orte.find(o => o.id === 'autohaus'); g.betreten(o); });
  await warte(400);
  await G(() => { const g = window.__iw; const pk = g.innen.punkte.find(x => x.artikel && x.artikel.id === 'kometa_mini'); g.p.x = pk.x; g.p.z = pk.z; });
  await warte(500);
  await p.screenshot({ path: `${out}/10-autohaus.png` });
  await p.tap('#k-aktion'); await warte(500);
  ok('Lernen im Laden: zuerst ein Wort (Rabatt)', await p.isVisible('.lern-box'));
  await p.tap('text=Später'); await warte(500); // überspringen = normaler Preis, keine Strafe
  ok('Auto im Autohaus gekauft (Fantasie-Marke)', await G(() => window.__iw.stand.autos.some(a => a.id === 'kometa_mini') && window.__iw.stand.geld === 100));
  // aus dem Laden laufen (zur grünen Tür)
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = g.innen.D / 2 - 1.2; g.kam.yaw = 0; });
  await touchDrag('#joystick', 0, -60, 1200);
  ok('Durch die grüne Tür hinausgelaufen', await G(() => window.__iw.wo === 'welt'));
  // --- Aus jedem Gebäude wieder raus ---
  await G(() => { window.__iw.stand.geld = 5000000; });
  const ids = await G(() => window.__iw.orte.map(o => o.id));
  const raus = [];
  for (const id of [...ids, 'zuhause']) {
    await G(id => { const g = window.__iw; if (id === 'zuhause') { const h = g.meinHaus(); g.betreten({ id, eigen: true, ...h, def: { name: {}, icon: '⭐' } }); } else { const o = g.orte.find(o => o.id === id); if (o.haus && !g.stand.haeuser.includes(id)) g.stand.haeuser.push(id); g.betreten(o); } }, id);
    await warte(250);
    const drin = await G(() => window.__iw.wo === 'innen');
    if (id === 'spielzeugladen' || id === 'zuhause') await p.screenshot({ path: `${out}/11-innen-${id}.png` });
    const knopf = await p.isVisible('#k-raus');
    await p.tap('#k-raus'); await warte(200);
    raus.push(`${id}:${drin && knopf && await G(() => window.__iw.wo === 'welt') ? 'ok' : 'FEHLER'}`);
  }
  ok(`Aus jedem Gebäude raus (${raus.length})`, raus.every(r => r.endsWith(':ok')), raus.join(' '));
  // --- Haus → Villa → Schloss ---
  await G(() => { const g = window.__iw; const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(200);
  await G(() => window.__iw.umbauen()); await warte(200); await G(() => window.__iw.umbauen()); await warte(300);
  ok('Haus wird Villa und dann Schloss', await G(() => window.__iw.stand.hausStufe === 2));
  await p.tap('#k-raus'); await warte(300);
  await G(() => { const g = window.__iw; const h = g.meinHaus(); g.p.x = h.x + Math.sin(g.stadt.homes[0].obj.rotation.y) * 14; g.p.z = h.z + Math.cos(g.stadt.homes[0].obj.rotation.y) * 14; g.p.rot = g.stadt.homes[0].obj.rotation.y + Math.PI; g.kam.yaw = g.p.rot; g.kam.dist = 16; g.stand.tageszeit = 21; });
  await warte(1200); await p.screenshot({ path: `${out}/12-schloss-nacht.png` });
  await G(() => { window.__iw.stand.tageszeit = 12; });
  // --- Speichern ---
  await G(() => window.__iw.speichern());
  ok('Spielstand für Ryan lokal gespeichert', await G(() => JSON.parse(localStorage.getItem('iw-spielstand-ryan')).hausStufe === 2));
  // --- Offline (Flugmodus) ---
  const swBereit = await G(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  await warte(4000);
  await ctx.setOffline(true);
  await p.goto('https://iw.test/?p=adam').catch(e => errs.push('offline goto: ' + e.message));
  const offStart = await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }).then(() => true).catch(() => false);
  ok('Offline: Spiel lädt ohne Netz (Service Worker)', swBereit && offStart);
  if (offStart) { await p.tap('#start-knopf'); await warte(1500); }
  ok('Offline als Adam: eigener Spielstand', await G(() => window.__iw && window.__iw.sp.id === 'adam' && window.__iw.stand.hausStufe === 0).catch(() => false));
  await p.screenshot({ path: `${out}/13-offline-adam.png` });
  await ctx.setOffline(false);
  ok('Keine externen Anfragen beim Spielen allein', ext.length === 0, ext.slice(0, 5).join(', '));
  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 5).join(' | '));
  console.log(`Gerät: ${geraet}\n` + ergebnisse.join('\n'));
  await b.close(); process.exit(fehler ? 1 : 0);
})().catch(e => { console.log(ergebnisse.join('\n')); console.error(e); process.exit(2); });

// Bauauftrag 4, Teil A: Startgeld (Ryan/Adam 1 Billion, andere 0), Mädchen/Junge wählen, im Rennen springen, schneller rennen.
// Aufruf: NODE_PATH=$(npm root -g) node tests/wuensche4.cjs [Gerät] [ausgabeordner]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape'; const out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const errs = [];
  const starte = async (id, vorStart) => {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio\/|404/.test(m.text())) errs.push(m.text()); });
    await p.addInitScript(() => { if (!localStorage.getItem('iw-einstellungen')) localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true })); });
    await p.goto('https://iw.test/?p=' + id); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
    if (vorStart) await vorStart(p);
    await p.tap('#start-knopf'); await warte(1200); return p;
  };
  // Startgeld
  for (const id of ['ryan', 'adam']) { const p = await starte(id); const g = await p.evaluate(() => window.__iw.stand.geld); ok(`Startgeld ${id}: 1 Billion`, g === 1e12, String(g)); if (id === 'ryan') await p.screenshot({ path: out + '/w4-billion.png' }); await p.close(); }
  for (const id of ['gast1', 'gast2']) { const p = await starte(id); const g = await p.evaluate(() => window.__iw.stand.geld); ok(`Startgeld ${id}: 0`, g === 0, String(g)); await p.close(); }
  // Mädchen wählen auf dem Startbildschirm
  const p = await starte('gast1', async p => { ok('Startbildschirm: Mädchen/Junge zur Auswahl', await p.isVisible('#figur-start >> text=Mädchen')); await p.tap('#figur-start >> text=Mädchen'); await warte(200); await p.screenshot({ path: out + '/w4-start-wahl.png' }); });
  ok('Mädchen gewählt → Figur ist ein Mädchen', await p.evaluate(() => window.__iw.fig.maedchen === true && window.__iw.stand.figur === 'maedchen'));
  await p.evaluate(() => { const g = window.__iw; g.kam.yaw = g.p.rot + Math.PI; g.kam.dist = 4; }); await warte(800); await p.screenshot({ path: out + '/w4-maedchen.png' });
  await p.reload(); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(1000);
  ok('Nach Neustart bleibt es ein Mädchen', await p.evaluate(() => window.__iw.fig.maedchen === true));
  await p.evaluate(() => window.__iw.einstellungen()); await warte(300); await p.tap('#panel >> text=Junge'); await warte(300);
  ok('In den Einstellungen auf Junge wechseln', await p.evaluate(() => window.__iw.fig.maedchen === false));
  await p.evaluate(() => document.getElementById('panel-zu').click());
  // Rennen und Springen (Stick ganz nach vorne halten und dabei springen)
  await p.evaluate(() => { const g = window.__iw, P = g.stadt.d.platz; g.p.x = P.x; g.p.z = P.z; g.eingabe.jy = 1; });
  const tempo = await p.evaluate(async () => { const g = window.__iw; let max = 0; const t0 = performance.now(); while (performance.now() - t0 < 3500) { g.eingabe.jy = 1; await new Promise(r => requestAnimationFrame(r)); max = Math.max(max, g.p.tempo); } return max; });
  ok('Rennt schneller (Sprint ≥ 12 m/s, vorher 6)', tempo >= 12, tempo.toFixed(1) + ' m/s');
  const sprung = await p.evaluate(async () => { const g = window.__iw; g.eingabe.jy = 1; let maxY = 0; const ev = new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, pointerType: 'touch' }); document.getElementById('k-springen').dispatchEvent(ev);
    const t0 = performance.now(); while (performance.now() - t0 < 1800) { g.eingabe.jy = 1; await new Promise(r => requestAnimationFrame(r)); maxY = Math.max(maxY, g.p.y); } return { maxY, tempo: g.p.tempo }; });
  ok('Im Rennen springen (zweiter Finger, pointerdown)', sprung.maxY > 2.5 && sprung.tempo > 6, 'Höhe ' + sprung.maxY.toFixed(2) + ' m');
  await p.evaluate(() => { window.__iw.eingabe.jy = 0; });
  // Grössere Stadt: mehr Fläche, aber das Tablet zeichnet nicht mehr als vorher (Kacheln, ferne Teile weg)
  const st = await p.evaluate(async () => { const g = window.__iw, [x0, z0, x1, z1] = g.stadt.d.bounds; const r = []; for (const y of [0, 1.6, 3.2, 4.8]) { g.kam.yaw = y; g.sichtT = 1; await new Promise(res => setTimeout(res, 700)); r.push(g.renderer.info.render.triangles); } return { w: x1 - x0, h: z1 - z0, n: g.stadt.d.buildings.length, max: Math.max(...r) }; });
  ok('Grössere Stadt (≥ 2 km × 2 km, über 6000 Häuser)', st.w >= 2000 && st.h >= 2000 && st.n > 6000, `${Math.round(st.w)} m × ${Math.round(st.h)} m, ${st.n} Häuser`);
  ok('Bleibt flüssig: höchstens 750k Dreiecke pro Bild (vorher bis 708k in der kleinen Stadt)', st.max < 750000, Math.round(st.max / 1000) + 'k');
  ok('Keine Fehler in der Konsole', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ergebnisse.join('\n')); console.log(fehler ? fehler + ' Fehler' : 'Alles grün'); await b.close(); process.exit(fehler ? 1 : 0);
})();

// Store-Screenshots aus dem Store-Build (app/www): iPad 13" (2752×2064) und iPhone 6,9" (2868×1320), Querformat.
// Vorher: cd app && npm run www.  Aufruf: NODE_PATH=$(npm root -g) node tools/store-screenshots.cjs
const { chromium } = require('playwright'); const path = require('path'); const { bedienen } = require('../tests/smoke.cjs');
const WWW = path.join(__dirname, '..', 'app', 'www'), OUT = path.join(__dirname, '..', 'store', 'screenshots');
const warte = ms => new Promise(r => setTimeout(r, ms));
const GERAETE = [{ id: 'ipad13', viewport: { width: 1376, height: 1032 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
                 { id: 'iphone69', viewport: { width: 956, height: 440 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }];
(async () => {
  const b = await chromium.launch();
  for (const sprache of ['de', 'en']) for (const d of GERAETE) {
    const ctx = await b.newContext({ ...d, locale: sprache === 'de' ? 'de-DE' : 'en-US' }); await bedienen(ctx, WWW); const p = await ctx.newPage();
    await p.addInitScript((sp) => { localStorage.setItem('iw-einstellungen', JSON.stringify({ sprache: sp, arabisch: true, rayanRufen: false, zusammen: false })); localStorage.setItem('iw-letzter', 'gast1'); speechSynthesis.speak = () => {}; }, sprache);
    await p.goto('https://iw.test/?p=gast1'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 180000 }); await p.tap('#start-knopf'); await warte(5000);
    const G = f => p.evaluate(f); const schuss = async (n) => { await warte(2500); await p.screenshot({ path: `${OUT}/${sprache}-${d.id}-${n}.png` }); };
    for (let i = 0; i < 30 && !(await G(() => !!document.getElementById('beruf-helfer'))); i++) await warte(500);
    await G(() => { document.getElementById('beruf-helfer')?.click(); const g = window.__iw; g.stand.geld = 25000; g.hudAktualisieren?.(); });
    await schuss('1-stadt');
    await G(() => window.__iw.wunsch()); await schuss('2-wunsch'); await G(() => document.getElementById('panel-zu').click());
    await G(() => { const g = window.__iw; g.stadtBauStart(); for (const b of ['stein', 'holz', 'goldblock', 'regenbogen', 'diamanterz', 'glas']) { document.getElementById('sb-' + b)?.click(); for (let i = 0; i < 3; i++) g.stadtSetzen(); g.p.rot += 0.25; } g.p.rot -= 1.5; g.kam.yaw = g.p.rot + Math.PI - 0.6; });
    await schuss('3-bauen'); await G(() => window.__iw.stadtBauEnde());
    await G(() => { const g = window.__iw, h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); const i = g.innen; g.p.x = 0; g.p.z = -i.D / 2 + 6; g.p.rot = Math.PI; g.kam.yaw = Math.PI; });
    await schuss('4-haus'); await G(() => window.__iw.raus());
    await G(() => window.__iw.tanzPanel()); await schuss('5-tanz');
    await ctx.close(); console.log('fertig', sprache, d.id);
  }
  await b.close();
})();

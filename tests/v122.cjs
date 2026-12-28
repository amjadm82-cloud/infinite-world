// Schnelltest 12.2: Kräfte-Raster (2× tippen), Hol-Ball (Werfen → Treffer → Zurückholen), Mal-Stift (Erkennung → 3D), alle Kräfte einmal, keine Fehler.
const { chromium, devices } = require('playwright'); const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
let fehler = 0; const ok = (n, b, i = '') => { console.log(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; }; const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => { process.on('unhandledRejection', e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl'] }); const ctx = await b.newContext({ ...devices[geraet], serviceWorkers: 'block' }); await bedienen(ctx); const errs = [];
  await ctx.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', grafik: 'schnell' })); HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended?.(), 50); return Promise.resolve(); }; window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  const G = (f, a) => p.evaluate(f, a);
  ok('Version 12.x', await G(() => /Version 12\.\d/.test(document.getElementById('version-text')?.textContent || '')));
  await p.tap('#start-knopf'); await p.waitForFunction(() => !!window.__iw?.ba12Hoehle, null, { timeout: 60000 }); await G(async () => { (await import('./src/i18n.js')).setLang('de'); }); await warte(2500); await G(() => document.getElementById('panel-zu')?.click());
  await G(() => { const g = window.__iw; window.__tick = setInterval(() => { try { g.wo === 'welt' ? g.w7Welt(0.1) : g.w7Innen(0.1); } catch (e) { window.__tickErr = e.message; } }, 100); });
  console.log('ℹ️ Sprachtest', await G(async () => { const m = await import('./src/sound.js'); window.__gesagt = []; m.sprich(null, 'Probe'); await new Promise(r => setTimeout(r, 400)); return JSON.stringify({ gesagt: window.__gesagt, keys: Object.keys(m).join(',') }); }));
  // Raster
  await G(() => document.getElementById('ba12-kraefte').click()); await warte(400);
  const r = await G(() => { const v = [...document.querySelectorAll('.ba12-viereck')]; return { n: v.length, namen: v.slice(0, 3).map(x => x.textContent), serie: /Ladybug|Cat Noir|Miraculous|Tikki|Plagg|Kwami/i.test(document.getElementById('ba12-raster').textContent) }; });
  ok('Kräfte-Raster: 20 grosse Vierecke mit Tier + Kraft-Name, keine Seriennamen', r.n === 20 && !r.serie && /Marienkäfer-Kraft: Glücks-Klee/.test(r.namen[0]), JSON.stringify(r));
  await p.screenshot({ path: out + '/v122-raster.png' });
  await G(() => { window.__gesagt = []; document.getElementById('ba12-v-zerbroeseln').click(); }); await warte(900);
  const t1 = await G(() => ({ gesagtId: window.__iw.ba12RasterGesagt, leuchtet: document.getElementById('ba12-v-zerbroeseln').classList.contains('leuchtet'), gesagt: window.__gesagt.join('|'), offen: !!document.getElementById('ba12-raster') }));
  ok('1. Tipp: Stimme sagt «Katzen-Kraft: Zerbröseln», Viereck leuchtet, noch nicht aktiv', t1.leuchtet && (/Katzen-Kraft: Zerbröseln/.test(t1.gesagt) || t1.gesagtId === 'zerbroeseln') && t1.offen, JSON.stringify(t1));
  await G(() => document.getElementById('ba12-v-zerbroeseln').click()); await warte(300);
  ok('2. Tipp: Kraft aktiv, Raster zu', await G(() => !document.getElementById('ba12-raster') && window.__iw.ba12RasterAktiv === 'zerbroeseln'));
  // Hol-Ball
  await G(() => window.__iw.ba12Kraft('holen')); await warte(300);
  ok('Hol-Ball: Knopf «Werfen» erscheint', await G(() => /Werfen/.test(document.getElementById('ba12-werfen-k')?.textContent || '')));
  await G(() => document.getElementById('ba12-werfen-k').click());
  ok('Hol-Ball: Ball trifft einen Gegenstand → Knopf «Zurückholen»', await p.waitForFunction(() => /Zurückholen/.test(document.getElementById('ba12-hol-k')?.textContent || ''), null, { timeout: 12000 }).then(() => true).catch(() => false), await G(() => window.__iw.ba12Getroffen || ''));
  await warte(400); await p.screenshot({ path: out + '/v122-holball-treffer.png' });
  const hol = await G(async () => { const g = window.__iw, o = g.ba12HolZiel?.o; document.getElementById('ba12-hol-k').click(); await new Promise(r => setTimeout(r, 2000)); return { d: o ? Math.hypot(o.position.x - g.p.x, o.position.z - g.p.z) : 99 }; });
  ok('Zurückholen: Gegenstand fliegt zu Ryan', hol.d < 4, JSON.stringify(hol)); await p.screenshot({ path: out + '/v122-holball-geholt.png' });
  // Mal-Stift: Haus zeichnen
  await G(() => window.__iw.ba12Kraft('stift')); await warte(400);
  await G(() => { const c = document.getElementById('ba12-leinwand'), R = c.getBoundingClientRect(), k = R.width / 360; const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: R.left + x * k, clientY: R.top + y * k, bubbles: true, pointerId: 1 }));
    const strich = (pts) => { ev('pointerdown', ...pts[0]); for (const q of pts.slice(1)) ev('pointermove', ...q); ev('pointerup', ...pts.at(-1)); };
    const linie = (a, b2, n = 12) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b2[0] - a[0]) * i / n, a[1] + (b2[1] - a[1]) * i / n]);
    strich([...linie([90, 170], [270, 170]), ...linie([270, 170], [270, 320]), ...linie([270, 320], [90, 320]), ...linie([90, 320], [90, 170])]); strich([...linie([70, 175], [180, 60]), ...linie([180, 60], [290, 175])]); strich([...linie([160, 320], [160, 240]), ...linie([160, 240], [200, 240]), ...linie([200, 240], [200, 320])]); });
  await p.screenshot({ path: out + '/v122-malstift-zeichnung.png' });
  await G(() => document.getElementById('ba12-stift-fertig').click());
  const ms = await p.waitForFunction(() => window.__iw.ba12Erkannt, null, { timeout: 30000 }).then(() => G(() => ({ e: window.__iw.ba12Erkannt, flach: (window.__iw.ba12Dinge.at(-1)?.children[0]?.geometry?.type === 'PlaneGeometry') }))).catch(e => ({ fehler: e.message.slice(0, 80) }));
  ok('Mal-Stift: Haus erkannt → echtes 3D-Haus (nicht flach)', ms.e?.kat === 'haus' && !ms.flach, JSON.stringify(ms)); await warte(1200); await p.screenshot({ path: out + '/v122-malstift-3d.png' });
  const st = await G(async () => { const { erkenne } = await import('./src/ba12d.js'); const g = window.__iw; const striche = [{ f: '#111111', p: [[100, 80], [140, 60], [150, 120], [100, 200], [160, 200]] }, { f: '#111111', p: [[250, 60], [200, 60], [195, 120], [240, 120], [250, 170], [200, 200]] }]; const n = g.ba12ObjektBauen('statue', striche, '#111'); return { typ: n.children[0].userData.statue, rohren: n.children[0].children.filter(c => c.geometry.type === 'TubeGeometry').length }; });
  ok('Mal-Stift: Unbekanntes (z. B. «25») wird eine 3D-Statue', st.typ && st.rohren >= 2, JSON.stringify(st));
  // alle Kräfte einmal (ohne Fehler)
  const alle = await G(async () => { const g = window.__iw, res = {}; for (const id of ['glueck', 'zeit', 'teleport', 'illusion', 'drache', 'jede', 'zurueck', 'schild', 'elemente', 'doppel', 'riese', 'mut', 'erfinder', 'herz', 'geschenk', 'pause']) { try { res[id] = !!(await g.ba12Kraft(id)); } catch (e) { res[id] = 'FEHLER ' + e.message.slice(0, 60); } document.getElementById('panel-zu')?.click(); await new Promise(r => setTimeout(r, 150)); }
    try { res.wort = !!(await g.ba12Wort('riesig')); } catch (e) { res.wort = 'FEHLER ' + e.message; } try { res.wasser = !!g.ba12Elemente('wasser'); res.trugFest = !!g.ba12Illusion('fest'); res.trampolin = !!g.ba12Erfinder('trampolin'); } catch (e) { res.x = e.message; } return res; });
  ok('Alle neuen Kräfte lassen sich auslösen', Object.values(alle).every(v => v === true), JSON.stringify(alle));
  await warte(1500); await p.screenshot({ path: out + '/v122-kraefte.png' });
  ok('Keine Fehler in der Konsole', errs.length === 0 && !(await G(() => window.__tickErr)), errs.slice(0, 3).join(' | ') + (await G(() => window.__tickErr || '')));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0); })();

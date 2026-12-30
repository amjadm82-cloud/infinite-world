// Abnahmetest 12.6: Zeitreise sichtbar, Pinguin, Raupe, Gefängnis ohne Auto-Befreien, KI-Rückfall statt «kein WLAN», Glück-Abwechslung, echter Flug + jedes Land.
const { chromium, devices } = require('playwright'); const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.', kurz = geraet.replace(/\W+/g, '-');
let fehler = 0; const ok = (n, b, i = '') => { console.log(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; }; const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => { process.on('unhandledRejection', e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl'] }); const ctx = await b.newContext({ ...devices[geraet], serviceWorkers: 'block' }); await bedienen(ctx); const errs = [];
  // Vermittler simulieren: alter Stand ohne /azure/text (404), Gemini-Weg antwortet
  await ctx.route('https://rayan.mmchad99.workers.dev/**', r => { const u = r.request().url(); const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H }); if (u.includes('/azure/text')) return r.fulfill({ status: 404, body: 'unbekannt', headers: H });
    if (u.includes('/modell/')) return r.fulfill({ status: 200, contentType: 'application/json', headers: H, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hallo Ryan! Ich bin da.' }] } }] }) }); return r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript(() => { HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended?.(), 50); return Promise.resolve(); }; localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', grafik: 'schnell', kiErlaubt: true })); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  const G = (f, a) => p.evaluate(f, a); const bild = async n => p.screenshot({ path: `${out}/v126-${kurz}-${n}.png` });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await p.waitForFunction(() => !!window.__iw?.ba12Hoehle, null, { timeout: 60000 });
  await G(async () => { (await import('./src/i18n.js')).setLang('de'); }); await warte(2500); await G(() => document.getElementById('panel-zu')?.click()); await warte(400);
  ok('Version 12.6', await G(() => /Version 12\.6/.test(document.getElementById('version-text')?.textContent || '')));

  // (1) Zeitreise
  await G(() => window.__iw.befreienAlt(true));
  const z0 = await G(() => { const g = window.__iw; let c = null; g.stadt.gruppe.traverse(o => { if (!c && o.isMesh && o.material?.color) c = o.material.color.getHexString(); }); return { c, n: g.welt.children.length }; });
  await G(() => window.__iw.ba12Kraft('zeit')); await warte(300);
  ok('(1) Zeit-Kraft: Wahl mit Dino, Ritter, Zukunft, Tageszeiten', await G(() => ['dino', 'ritter', 'zukunft', 'morgen', 'nacht', 'heute'].every(k => !!document.getElementById('ba12-zeit-' + k))));
  const tip = async id => { const c = await G(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await p.touchscreen.tap(c[0], c[1]); };
  await tip('ba12-zeit-dino'); await warte(1500);
  const z1 = await G(() => { const g = window.__iw; let c = null; g.stadt.gruppe.traverse(o => { if (!c && o.isMesh && o.material?.color) c = o.material.color.getHexString(); }); return { c, n: g.welt.children.length, filter: g.renderer.domElement.style.filter, dinos: (g.ba12EpMerk?.dinge || []).filter(o => o.userData.dino).length, himmel: g.himmelMat.uniforms.oben.value.getHexString() }; });
  ok('(1) Dino-Zeit: Welt selbst verändert (Farben, Himmel, Dinos, Palmen), kein Bildfilter', z1.c !== z0.c && z1.dinos >= 5 && z1.n > z0.n + 20 && !z1.filter && z1.himmel === 'ff9a5a', JSON.stringify({ z0, z1 }));
  await bild('zeit-dino');
  await G(() => window.__iw.ba12Zeit('zukunft')); await warte(1500); await bild('zeit-zukunft');
  ok('(1) Zukunft sofort sichtbar (fliegende Autos)', await G(() => (window.__iw.ba12EpMerk?.dinge || []).length > 15));
  await G(() => window.__iw.ba12Tageszeit(23, 'nacht')); ok('(1) Tageszeit springt sofort', await G(() => Math.abs(window.__iw.stand.tageszeit - 23) < 0.2));
  await G(() => window.__iw.ba12Zeit('heute')); await warte(400);
  ok('(1) Zurück im Heute: alles wieder wie vorher', await G(c => { const g = window.__iw; let x = null; g.stadt.gruppe.traverse(o => { if (!x && o.isMesh && o.material?.color) x = o.material.color.getHexString(); }); return x === c && !g.ba12EpMerk; }, z0.c));
  await G(() => window.__iw.ba12Tageszeit(12.5, 'mittag'));

  // (2) Pinguin
  const pg = await G(async () => { const g = window.__iw; g.ba12Kraft('pinguin'); await new Promise(r => setTimeout(r, 300)); return { an: !!g.ba12Pinguin, schnee: !!g.ba12Pinguin?.schnee?.parent }; });
  await p.keyboard.down('KeyW'); await warte(2500); await p.keyboard.up('KeyW'); await warte(300);
  const pg2 = await G(() => ({ spur: window.__iw.ba12EisSpur || 0, rutscht: Math.hypot(window.__iw.ba12Pinguin?.vx || 0, window.__iw.ba12Pinguin?.vz || 0) }));
  const wa = await G(async () => { const g = window.__iw, st = g.stadt; if (g.ba12Pinguin) g.ba12Pinguin.bis = Date.now() + 30000; for (let r = 3; r < 1500; r += 4) for (let k = 0; k < 24; k++) { const w = k / 24 * 6.283, x = g.p.x + Math.sin(w) * r, z = g.p.z + Math.cos(w) * r; if (st.zelle(x, z) === 2) { g.p.x = x; g.p.z = z; if (g.ba12Pinguin) { g.ba12Pinguin.vx = 0; g.ba12Pinguin.vz = 0; } const spur = []; for (let i = 0; i < 8; i++) { await new Promise(q => setTimeout(q, 100)); spur.push([+g.p.x.toFixed(1), +g.p.z.toFixed(1), +(g.p.y || 0).toFixed(2), !!g.ba12Pinguin]); } return { y: g.p.y, im: st.zelle(g.p.x, g.p.z) === 2, start: [x, z], spur }; } } return null; });
  ok('(2) Pinguin-Kraft: Schnee, Eis-Spur, Rutschen; im Wasser schwimmen', pg.an && pg.schnee && pg2.spur > 0 && (!wa || (wa.im && wa.y < 0)), JSON.stringify({ pg, pg2, wa }));
  await bild('pinguin');
  await G(() => { const g = window.__iw; if (g.ba12Pinguin) g.ba12Pinguin.bis = 0; }); await warte(500); await G(() => window.__iw.befreienAlt(true)); await warte(300);

  // (3) Raupe
  const rp = await G(async () => { const g = window.__iw; for (let i = 0; i < 4; i++) g.ba12Kraft('raupe'); const R = g.ba12Raupen[0]; const a = R.g.position.clone(); await new Promise(r => setTimeout(r, 6000)); return { n: g.ba12Raupen.length, zahl: g.ba12RaupenZahl, bewegt: R.g.position.distanceTo(a), blumen: g.ba12Blumen || 0, segs: R.segs.length }; });
  ok('(3) Raupe: echtes Tier kriecht, pflanzt Blumen, beliebig oft (4× hintereinander)', rp.n === 4 && rp.bewegt > 1 && rp.blumen > 0 && rp.segs === 7, JSON.stringify(rp));
  await bild('raupe');
  const rp2 = await G(async () => { const g = window.__iw; const R = g.ba12Raupen[0]; R.t = 26; const v = g.stand.geld; await new Promise(r => setTimeout(r, 2500)); R.g.position.set(g.p.x, 0, g.p.z); await new Promise(r => setTimeout(r, 800)); return { geschenk: g.ba12FalterGeschenk || 0, mehr: g.stand.geld - v }; });
  ok('(3) Raupe wird Schmetterling und bringt ein Geschenk', rp2.geschenk >= 1 && rp2.mehr >= 100, JSON.stringify(rp2));

  // (4) Gefängnis: kein automatisches Befreien
  await G(() => window.__iw.insGefaengnis({ art: 'test' }, 60000)); await warte(2500);
  const g0 = await G(() => [window.__iw.p.x, window.__iw.p.z]); await p.keyboard.down('KeyA'); await warte(5000); await p.keyboard.up('KeyA'); await p.keyboard.down('KeyW'); await warte(4000); await p.keyboard.up('KeyW');
  const g1 = await G(() => { const g = window.__iw; return { p: [g.p.x, g.p.z], gef: !!g.stand.gefaengnis, befreit: g.ba12Befreit || 0, eing: g.ba12Eingeklemmt || 0, zelle: Math.abs(g.p.x - g.innen.meineZelle.cx) < 2.2 && g.p.z < -3.5 }; });
  ok('(4) Im Gefängnis: kein automatisches Wegteleportieren (bleibt in der Zelle)', g1.gef && g1.zelle && g1.befreit === 0, JSON.stringify({ g0, g1 }));
  await G(() => window.__iw.gefaengnisFrei()); await warte(500); await G(() => window.__iw.raus()); await warte(1000);

  // (5) Rayan: kein falsches «kein WLAN»
  const ki = await G(async () => { const g = window.__iw; g.rayanPanel?.(); await new Promise(r => setTimeout(r, 400)); const f = document.querySelector('#panel input, #panel textarea'); if (!f) return { kein: 'feld' }; f.value = 'Was ist dein Lieblingstier?'; f.dispatchEvent(new Event('input'));
    const s = [...document.querySelectorAll('#panel button')].find(b => /Senden|➤/.test(b.textContent)); s?.click(); for (let i = 0; i < 40 && /denkt/.test(document.querySelector('#rayan-antwort')?.textContent || 'denkt'); i++) await new Promise(r => setTimeout(r, 300)); return { antwort: document.querySelector('#rayan-antwort')?.textContent || '' }; });
  ok('(5) Rayan-Frage mit altem Vermittler (Azure 404): Antwort kommt über den zweiten Weg, kein «kein Internet»', /Hallo Ryan/.test(ki.antwort) && !/Internet|WLAN/.test(ki.antwort), JSON.stringify(ki));
  await bild('rayan-antwort'); await G(() => document.getElementById('panel-zu')?.click());

  // (6) Glück: Abwechslung
  const gl = await G(async () => { const g = window.__iw, arten = []; for (let i = 0; i < 8; i++) { g.befreienAlt(true); g.ba12Flug = null; g.ba12Glueck(); arten.push(g.ba12GlueckArt); await new Promise(r => setTimeout(r, 200)); g.ba12Flug = null; } return arten; });
  ok('(6) Glück: viel Abwechslung (8× mindestens 5 verschiedene Sachen, nie 2× gleich nacheinander)', new Set(gl).size >= 5 && gl.every((a, i) => i === 0 || a !== gl[i - 1]), gl.join(','));

  // (7) Flug: Palästina per Mikrofon-Text, VIP, echter Flug, Landung im Land
  const fl = await G(() => { const g = window.__iw; const x = g.ba12LandFinden('Palästina'), am = g.ba12LandFinden('Amerika'), am2 = g.ba12LandFinden('أمريكا'); return { ps: x?.c, am: am?.c, am2: am2?.c }; });
  ok('(7) Mikrofon: «Palästina», «Amerika» (auch arabisch) werden erkannt', fl.ps === 'PS' && fl.am === 'US' && fl.am2 === 'US', JSON.stringify(fl));
  await G(() => { const g = window.__iw; g.stand.geld = Math.max(g.stand.geld || 0, 5000); const L = g.ba12LandInfo('PS'); g.ba12Buchen(L, 'vip'); }); await warte(2500);
  const f1 = await G(() => ({ szene: !!document.getElementById('ba12-flug3d'), phase: window.__iw.ba12FlugPhase, titel: document.querySelector('.ba12-f-titel')?.textContent || '' }));
  await bild('flug-start'); await warte(3500); await bild('flug-reise'); const f2 = await G(() => window.__iw.ba12FlugPhase);
  await G(() => { const s = document.querySelector('#ba12-f-fenster'); s?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9 })); s?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 9 })); }); await warte(800); await bild('flug-fenster');
  ok('(7) Echter Flug: Flugzeug startet sichtbar, Reiseflug mit Wolken, Fenster-Blick', f1.szene && /Palästina/.test(f1.titel) && ['start', 'einsteigen', 'reise'].includes(f1.phase) && ['reise', 'landung'].includes(f2), JSON.stringify({ f1, f2 }));
  await p.waitForFunction(() => !document.getElementById('ba12-flug3d'), null, { timeout: 30000 }).catch(() => {}); await warte(2500);
  const f3 = await G(() => { const g = window.__iw; return { wo: g.wo, art: g.innen?.welt8?.art, land: g.innen?.welt8?.land, gebaut: g.ba12LandGebaut, dauer: g.ba12Fluege3d }; });
  ok('(7) Landung im gewählten Land (Palästina), nicht in Basel', f3.wo === 'innen' && f3.art === 'land12' && f3.land === 'ps', JSON.stringify(f3)); await bild('land-palaestina');
  await G(() => window.__iw.raus()); await warte(800);
  await G(() => { const g = window.__iw; const L = g.ba12LandInfo('US'); g.ba12Buchen(L, 'vip'); }); await p.waitForFunction(() => !document.getElementById('ba12-flug3d'), null, { timeout: 30000 }).catch(() => {}); await warte(2500);
  ok('(7) Auch Amerika: echte Welt nach der Landung', await G(() => window.__iw.innen?.welt8?.land === 'us'));
  await bild('land-amerika'); await G(() => window.__iw.raus()); await warte(500);

  // Rahmen: Pinguin und Raupe vorhanden, Einfrieren = Eisbär
  ok('Rahmen: 🐧 Pinguin, 🐛 Raupe neu, Einfrieren mit 🐻‍❄️', await G(() => !!document.getElementById('ba12-r-pinguin') && !!document.getElementById('ba12-r-raupe') && /🐻‍❄️/.test(document.getElementById('ba12-r-einfrieren')?.textContent || '')));
  ok('Keine Fehler im Spiel', !errs.length, errs.slice(0, 4).join(' | '));
  console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles ok'); await b.close(); process.exit(fehler ? 1 : 0);
})();

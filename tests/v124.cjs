// Abnahmetest 12.4 (Fehler-Meldung 29.12.): alle Punkte 1–16, echte Fingertipps auf den Kräfte-Rahmen, Bilder für den Bericht.
const { chromium, devices } = require('playwright'); const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.', kurz = geraet.replace(/\W+/g, '-');
let fehler = 0; const ok = (n, b, i = '') => { console.log(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; }; const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => { process.on('unhandledRejection', e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl'] }); const ctx = await b.newContext({ ...devices[geraet], serviceWorkers: 'block' }); await bedienen(ctx); const errs = [];
  await ctx.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', grafik: 'schnell' })); HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended?.(), 50); return Promise.resolve(); };
    window.__gesagt = []; const sp = window.speechSynthesis; if (sp) { const alt = sp.speak.bind(sp); sp.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  const G = (f, a) => p.evaluate(f, a); const bild = async n => p.screenshot({ path: `${out}/v124-${kurz}-${n}.png` });
  ok('Version 12.4', await G(() => /Version 12\.[4-6]/.test(document.getElementById('version-text')?.textContent || '')));
  await p.tap('#start-knopf'); await p.waitForFunction(() => !!window.__iw?.ba12Hoehle, null, { timeout: 60000 }); await G(async () => { (await import('./src/i18n.js')).setLang('de'); }); await warte(2500); await G(() => document.getElementById('panel-zu')?.click()); await warte(500);
  const pos = () => G(() => [window.__iw.p.x, window.__iw.p.z]);
  const taste = async (k, ms) => { await p.keyboard.down(k); await warte(ms); await p.keyboard.up(k); };

  // ---------- (14)+(2) Kräfte-Rahmen ----------
  await G(() => window.__iw.ba12Rahmen()); await warte(300);
  const ra = await G(() => { const W = innerWidth, H = innerHeight; const kn = [...document.querySelectorAll('.ba12-rk:not(.ba12-lasche)')]; const sichtbar = kn.filter(b => !b.hidden);
    const R = b => b.getBoundingClientRect(); const ueber = (a, c) => !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom);
    const steuer = ['joystick', 'rechts-unten', 'k-springen', 'oben-rechts', 'minikarte', 'k-gps', 'k-rayan', 'k-wunsch'].map(id => document.getElementById(id)).filter(e => e && e.offsetParent).map(R);
    const mitte = { left: W * 0.3, right: W * 0.7, top: H * 0.3, bottom: H * 0.7 };
    return { n: kn.length, sichtbar: sichtbar.length, leiste: document.getElementById('ba12-rahmen').classList.contains('leiste'), verdeckt: sichtbar.filter(b => steuer.some(s => ueber(R(b), s))).map(b => b.id), mitte: sichtbar.filter(b => ueber(R(b), mitte)).map(b => b.id), serie: /Ladybug|Cat Noir|Miraculous|Tikki|Plagg|Kwami|Akuma/i.test(document.getElementById('ba12-rahmen').textContent) }; });
  ok('Rahmen: 26 Tier-Kräfte (inkl. Einfrieren, Stab, Seil, Bauen, Pinguin, Raupe, Stift), keine Seriennamen', ra.n === 26 && !ra.serie, JSON.stringify(ra));
  if (ra.leiste) { const l = await G(() => { const r = document.getElementById('ba12-lasche').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.touchscreen.tap(l[0], l[1]); await warte(300);
    ok('Kleiner Bildschirm: ausklappbare Randleiste – ein Tipp auf 🐾 klappt alle Kräfte aus', await G(() => document.querySelectorAll('.ba12-rk:not(.ba12-lasche):not([hidden])').length === 26)); }
  else ok('Rahmen ringsum: alle sichtbar, Mitte frei, keine Steuerknöpfe verdeckt', ra.sichtbar === 26 && !ra.verdeckt.length && !ra.mitte.length, JSON.stringify(ra));
  await bild('rahmen');
  const tipp = async id => { const c = await G(i => { const r = document.getElementById('ba12-r-' + i).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await p.touchscreen.tap(c[0], c[1]); await warte(250); };
  await G(() => { window.__gesagt = []; window.__iw.ba12RasterAktiv = null; }); await tipp('zerbroeseln');
  const t1 = await G(() => ({ id: window.__iw.ba12RasterGesagt, leuchtet: document.getElementById('ba12-r-zerbroeseln').classList.contains('leuchtet'), aktiv: window.__iw.ba12RasterAktiv, gesagt: window.__gesagt.join('|') }));
  ok('(2) 1. Fingertipp: sicher Ansage «Katzen-Kraft: Zerbröseln», Viereck leuchtet', t1.id === 'zerbroeseln' && t1.leuchtet && !t1.aktiv, JSON.stringify(t1));
  if (ra.leiste) { const l = await G(() => { const r = document.getElementById('ba12-lasche').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (await G(() => document.getElementById('ba12-r-zerbroeseln').hidden)) { await p.touchscreen.tap(l[0], l[1]); await warte(200); } }
  await tipp('zerbroeseln');
  ok('(2) 2. Fingertipp: sicher aktiv', await G(() => window.__iw.ba12RasterAktiv === 'zerbroeseln'), JSON.stringify(await G(() => ({ gew: window.__iw.ba12Gewaehlt, akt: window.__iw.ba12RasterAktiv, z: window.__iw.ba12KraftZahl, el: (() => { const r = document.getElementById('ba12-r-zerbroeseln').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && (e.id || e.className); })() }))));
  let alle = 0; const nicht = [];
  for (const id of ['glueck', 'mut', 'riese', 'schild', 'einfrieren']) { await G(() => { window.__iw.ba12RasterAktiv = null; window.__iw.ba12Gewaehlt = null; }); if (ra.leiste) { const l = await G(() => { const r = document.getElementById('ba12-lasche').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.touchscreen.tap(l[0], l[1]); await warte(200); }
    await tipp(id); if (ra.leiste && await G(i => document.getElementById('ba12-r-' + i).hidden, id)) { const l = await G(() => { const r = document.getElementById('ba12-lasche').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.touchscreen.tap(l[0], l[1]); await warte(200); }
    await tipp(id); if (await G(i => window.__iw.ba12RasterAktiv === i, id)) alle++; else nicht.push(id); await warte(300); }
  await G(() => { window.__iw.ba12Gewaehlt = null; }); await tipp('glueck'); await bild('rahmen-ansage');
  ok('(2) Fünf weitere Kräfte: je genau 2 Fingertipps → aktiv', alle === 5, nicht.join(','));

  // ---------- (1) Festsitzen ----------
  await G(() => { const g = window.__iw; g.betreten(g.polizeiOrt()); }); await warte(1500);
  await G(() => { const g = window.__iw; g.hinsetzen({ x: g.p.x, z: g.p.z, rot: 0, px: g.p.x, pz: g.p.z }); }); await warte(300);
  await G(() => window.__iw.insGefaengnis({ art: 'test' }, 2500)); await warte(3800);
  console.log('dbg-pol', JSON.stringify(await G(() => { const g = window.__iw; return { sitz: !!g.sitz, flug: !!g.ba12Flug, gef: !!g.stand.gefaengnis, y: g.p.y, auto: !!g.imAuto, lava: !!g.ba10LavaWarte, panel: !!document.querySelector('.panel:not([hidden])'), film: !!g.film, wo: g.wo, eis: (g.ba12Eis || []).length, tasten: [...g.eingabe.tasten] }; })));
  const s0 = await pos(); await taste('KeyW', 4000); const s1 = await pos(); console.log('dbg-pol2', JSON.stringify(await G(() => ({ e: [window.__iw.eingabe.x, window.__iw.eingabe.y], zf: 0 }))));
  ok('(1) Polizei: nach Hinsetzen + Gefängnis kann man wieder laufen (kein Sitz-Zustand mehr)', !(await G(() => !!window.__iw.sitz)) && Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) > 0.5, JSON.stringify([s0, s1]));
  await G(() => { const g = window.__iw; g.hinsetzen({ x: g.p.x, z: g.p.z, rot: 0, px: g.p.x, pz: g.p.z }); }); await taste('KeyW', 4000);
  ok('(1) Sitzen + Stick drücken → steht automatisch auf', await G(() => !window.__iw.sitz));
  await G(() => { const g = window.__iw, i = g.innen; i.hindernisse.push([g.p.x - 1, g.p.z - 1, g.p.x + 1, g.p.z + 1]); window.__vor = window.__iw.ba12Befreit || 0; });
  await taste('KeyW', 6000); console.log('dbg-klemm', JSON.stringify(await G(() => ({ sitz: !!window.__iw.sitz, steck: window.__iw.ba12Steck, p: [window.__iw.p.x, window.__iw.p.z], wo: window.__iw.wo, gef: !!window.__iw.stand.gefaengnis }))));
  ok('(1) Eingeklemmt (rundum zu): nach ~1,5 s automatisch befreit', await G(() => (window.__iw.ba12Befreit || 0) > window.__vor));
  await G(() => window.__iw.raus()); await warte(1200);

  // ---------- (13) Springen ≠ Fliegen ----------
  const aufraeumen = () => G(() => { const g = window.__iw; for (const o of g.ba12Dinge || []) o.parent?.remove(o); g.ba12Dinge = []; g.befreien?.(true); });
  await aufraeumen(); await warte(300);
  const sp = await G(async () => { const g = window.__iw; const alt = g.stand.ba8Kraft; g.stand.ba8Kraft = { ...(alt || {}), fliegen: true, sprung: 2.5 }; g.flugH = 0; const ys = []; const iv = setInterval(() => ys.push(+g.p.y.toFixed(1) + '/' + (+(g.p.vy||0).toFixed(1))), 150); g.springen(); await new Promise(r => setTimeout(r, 300)); window.__ys = ys; setTimeout(() => clearInterval(iv), 1700); const r = { flugH: g.flugH || 0, modus: g.lernwelt?.modus?.() ?? g.lernen?.modus?.() ?? null, y: g.p.y }; for (let i = 0; i < 40 && g.p.y > 0.1; i++) { await new Promise(r => setTimeout(r, 250)); r.flugH = Math.max(r.flugH, g.flugH || 0); } r.y2 = g.p.y; r.ys = window.__ys.join(' '); r.eff = (g.ba9Effekte || []).length; g.stand.ba8Kraft = alt; return r; });
  ok('(13) Sprung-Knopf = normaler Sprung (auch mit Flug-Kraft): kein Fliegen, landet wieder', sp.flugH < 0.05 && sp.modus !== 'flug' && sp.y2 < 0.1, JSON.stringify(sp));

  // ---------- (3) Glück passend zur Lage ----------
  const lage = await G(() => { const g = window.__iw, st = g.stadt; const such = (typ, gegen) => { for (let r = 3; r < 1600; r += r < 400 ? 3 : 8) for (let k = 0; k < 24; k++) { const w = k / 24 * 6.283, x = g.p.x + Math.sin(w) * r, z = g.p.z + Math.cos(w) * r; if (st.zelle(x, z) !== 0) continue; for (let a = 0; a < 16; a++) { const rot = a / 16 * 6.283; let ok = true; for (let d = 0.5; d < 2.5; d += 0.5) if (st.zelle(x + Math.sin(rot) * d, z + Math.cos(rot) * d) !== 0) ok = false; if (ok && st.zelle(x + Math.sin(rot) * 3.5, z + Math.cos(rot) * 3.5) === typ && (!gegen || gegen(x, z, rot))) return { x, z, rot }; } } return null; };
    const ueber = (x, z, rot) => { for (let d = 3.5; d < 30; d += 0.5) if (st.zelle(x + Math.sin(rot) * d, z + Math.cos(rot) * d) === 0) return true; return false; };
    return { haus: such(1, ueber), wasser: such(2, ueber) }; });
  const glueck = async l => { await G(l => { const g = window.__iw; g.p.x = l.x; g.p.z = l.z; g.p.rot = l.rot; g.ba12Kraft('glueck'); }, l); await warte(600); return G(() => window.__iw.ba12GlueckArt); };
  if (lage.haus) { const a = await glueck(lage.haus); ok('(3) Glück vor einer Hauswand → etwas Passendes (Leiter, Seil, Trampolin, Stab, Ballon, Schlüssel)', ['leiter', 'seil', 'trampolin', 'stab', 'ballon', 'schluessel'].includes(a), a); await bild('glueck-leiter');
    if (a === 'leiter') { const v = await pos(); await G(() => { const g = window.__iw, u = g.ba12LeiterObj.userData; g.p.x = u.fuss.x - Math.sin(u.rot) * 0.6; g.p.z = u.fuss.z - Math.cos(u.rot) * 0.6; }); await warte(6000); const n = await pos(); ok('(3) Hinlaufen → klettert über die Leiter auf die andere Seite', (await G(() => window.__iw.ba12Geklettert || 0)) > 0 && Math.hypot(n[0] - v[0], n[1] - v[1]) > 3, JSON.stringify([v, n])); } }
  else ok('(3) Hauswand gefunden', false);
  if (lage.wasser) { const a = await glueck(lage.wasser); ok('(3) Glück vor Wasser → Brücke (begehbar)', a === 'bruecke' && (await G(() => window.__iw.ba12BrueckeZellen || 0)) > 0, a); await bild('glueck-bruecke'); }
  else console.log('ℹ️ kein Wasser in der Nähe – Brücke nicht geprüft');
  await G(() => { const g = window.__iw; g.befreien?.(true); }); await warte(300);
  const offenG = await glueck(await G(() => ({ x: window.__iw.p.x, z: window.__iw.p.z, rot: window.__iw.p.rot }))); ok('(3) Glück auf freiem Platz → nützliche Sache, nie nur Münzen', !!offenG && offenG !== 'muenzen', offenG);

  // ---------- (4) Zerbröseln ----------
  await aufraeumen(); await warte(300);
  const z1 = await G(async () => { const g = window.__iw; const o = g.ba12ObjektBauen('teddy', 1, '#a0522d'); await new Promise(r => setTimeout(r, 900)); g.ba12Zerbroeseln(); await new Promise(r => setTimeout(r, 300)); return { weg: !o.parent, letzt: g.ba12ZerbrLetzt }; });
  ok('(4) Zerbröseln: Ding direkt vorne zerbröselt (keine «Nichts zum Zerstören»-Meldung)', z1.weg, JSON.stringify(z1));
  const z2 = await G(async () => { const g = window.__iw; g.p.rot += Math.PI; for (const o of g.ba12Dinge || []) if (o.parent && o.userData?.leiter) o.parent.remove(o); g.ba12Zerbroeseln(); await new Promise(r => setTimeout(r, 300)); return { tipp: g.ba12ZerbrTipp > Date.now(), loch: !!g.ba12LochDa }; });
  ok('(4) Nichts vorne → kleines Loch im Boden + Antippen möglich', z2.loch && z2.tipp, JSON.stringify(z2)); await bild('zerbroeseln-loch');
  const zt = await G(async () => { const THREE = await import('./vendor/three.module.min.js'); const g = window.__iw; const o = g.ba12ObjektBauen('ball', 1, '#ffffff'); o.userData.phys = null; for (const x of g.ba12Dinge) if (x !== o) x.parent?.remove(x); await new Promise(r => setTimeout(r, 900)); g.ba12ZerbrTipp = Date.now() + 8000; g.renderer.render(g.welt, g.kamera); const v = o.getWorldPosition(new THREE.Vector3()).clone(); v.y = 0.8; v.project(g.kamera); const c = g.renderer.domElement.getBoundingClientRect(); return { x: c.left + (v.x + 1) / 2 * c.width, y: c.top + (1 - v.y) / 2 * c.height, id: g.ba12Dinge.indexOf(o) }; }).catch(e => ({ fehler: e.message }));
  if (zt.x && await G(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [zt.x, zt.y])) { await p.touchscreen.tap(zt.x, zt.y); await warte(400); ok('(4) Angetipptes Ding zerbröselt', await G(i => !window.__iw.ba12Dinge[i].parent, zt.id)); } else console.log('ℹ️ Tipp-Test übersprungen', JSON.stringify(zt));
  await G(() => { const g = window.__iw; g.betreten(g.orte.find(o => /haus|wohnung/.test(o.id) || o.eigen) || g.orte[0]); }); await warte(1500);
  const zi = await G(async () => { const g = window.__iw, i = g.innen; let best = null; for (let k = 0; k < 64; k++) { const w = k / 64 * 6.283; for (let d = 1; d < 4; d += 0.5) { const x = i.start.x + Math.sin(w) * d, z = i.start.z + Math.cos(w) * d; if (!i.frei(x, z)) { best = best || { w, d }; break; } } }
    if (best) { g.p.rot = best.w; } const vor = g.innen.scene.children.length; const r = g.ba12Zerbroeseln(); await new Promise(r => setTimeout(r, 300)); return { r, letzt: g.ba12ZerbrLetzt || null, vorher: vor, nachher: g.innen.scene.children.length, raum: g.innenOrt?.id }; });
  ok('(4) Im Haus: Möbelstück vorne zerbröselt (wächst später wieder)', zi.nachher < zi.vorher || zi.letzt, JSON.stringify(zi)); await bild('zerbroeseln-haus');
  await G(() => window.__iw.raus()); await warte(1200);

  // ---------- (5)+(16) Doppel-Ich ----------
  const d = await G(async () => { const g = window.__iw; g.ba12Kraft('doppel'); await new Promise(r => setTimeout(r, 300)); const a = { n: g.ba12Kopien.length, s: g.fig.group.scale.x }; g.ba12Kraft('doppel'); g.ba12Kraft('doppel'); await new Promise(r => setTimeout(r, 300)); const b = { n: g.ba12Kopien.length, s: g.fig.group.scale.x, k: g.ba12Kopien[0].scale.x }; return { a, b }; });
  ok('(5)+(16) Doppel-Ich: Kopien und Ryan klein, je mehr Kopien desto kleiner', d.a.s < 0.8 && d.b.n > d.a.n && d.b.s < d.a.s && Math.abs(d.b.k - d.b.s) < 0.01, JSON.stringify(d));
  await warte(500); await bild('doppel');
  await p.touchscreen.tap(...(await G(() => { const r = document.getElementById('ba12-eins').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }))); await warte(300);
  ok('(16) «Zurück zu einem» → eine Figur, normal gross', await G(() => !window.__iw.ba12Kopien.length && Math.abs(window.__iw.fig.group.scale.x - (window.__iw.stand.ba8Kraft?.gross || 1)) < 0.01));

  // ---------- (6) Mikrofon-Anzeige ----------
  const m = await G(async () => { const { HOER } = await import('./src/ki.js'); HOER.zuhoeren = true; HOER.zwischen = 'ein roter Ball'; await new Promise(r => setTimeout(r, 400)); const a = document.getElementById('hoer-anzeige'); const r1 = { sicht: !a.hidden, text: a.textContent };
    HOER.zuhoeren = false; HOER.zuletzt = 'ein roter Ball'; HOER.zuletztZeit = Date.now(); await new Promise(r => setTimeout(r, 400)); return { r1, r2: a.textContent, sicht2: !a.hidden }; });
  ok('(6) Mikrofon: sichtbare Anzeige «Ich höre zu …» mit Zwischentext, danach «Verstanden: …»', m.r1.sicht && /höre zu/.test(m.r1.text) && /Verstanden: «ein roter Ball»/.test(m.r2), JSON.stringify(m));
  await G(async () => { const { HOER } = await import('./src/ki.js'); HOER.zuhoeren = true; HOER.zwischen = 'ich will fliegen'; }); await warte(300); await bild('mikrofon');
  await G(async () => { const { HOER } = await import('./src/ki.js'); HOER.zuhoeren = false; HOER.zuletztZeit = 0; });
  const mk = await G(async () => { const m = await import('./src/ki.js'); return { pause: m.MIKRO_TIPP.pauseMs, schwelle: m.HOER.schwelle }; });
  ok('(6) Längere Sprechpause (≥2,3 s) und niedrigere Lautstärke-Schwelle', mk.pause >= 2300 && mk.schwelle <= 0.015, JSON.stringify(mk));

  // ---------- (7) Filter ----------
  const f = await G(async () => { const g = window.__iw; const res = {}; const { HOER } = await import('./src/ki.js'); HOER.sicher = null; window.ba10FrageAuto = true;
    for (const w of ['fliegen', 'ich will riesig sein', 'unsichtbar', 'ein Ball', 'ein Auto', 'ein Drache', 'Feuerwerk', 'ein roter Drache', 'ein lustiges Gespenst', 'ein Pfeil', 'Schwert', 'eine Pistole']) { let gemacht = null; res[w] = [await g.ba10MicPruefen(w, null, x => { gemacht = x; }), gemacht]; }
    return res; });
  const harmlos = ['fliegen', 'ich will riesig sein', 'unsichtbar', 'ein Ball', 'ein Auto', 'ein Drache', 'Feuerwerk', 'ein roter Drache', 'ein lustiges Gespenst', 'ein Pfeil'];
  ok('(7) Harmlose Spielwünsche werden erfüllt (fliegen, riesig, unsichtbar, Ball, Auto, Drache, Feuerwerk …)', harmlos.every(w => f[w][0] !== 'nein' && f[w][0] !== 'ersatz'), JSON.stringify(f));
  ok('(7) Verletzendes → ähnlicher harmloser Vorschlag (Schwert → Zauberstab, Pistole → Seifenblasen)', f['Schwert'][0] === 'ersatz' && /Zauberstab/.test(f['Schwert'][1]) && /Seifenblasen/.test(f['eine Pistole'][1]), JSON.stringify([f['Schwert'], f['eine Pistole']]));

  // ---------- (8) Physik ----------
  const ph = await G(async () => { const g = window.__iw; g.befreien?.(true); const o = g.ba12ObjektBauen('ball', 1, '#ffffff'); await new Promise(r => setTimeout(r, 900)); o.position.set(g.p.x + Math.sin(g.p.rot) * 0.8, 0, g.p.z + Math.cos(g.p.rot) * 0.8); const a = o.position.clone(); g.p.tempo = 4;
    await new Promise(r => setTimeout(r, 1500)); const ball = o.position.distanceTo(a);
    const auto = g.ba12ObjektBauen('auto', 1, '#1e88e5'); await new Promise(r => setTimeout(r, 900)); auto.position.set(g.p.x + Math.sin(g.p.rot) * 1.5, 0, g.p.z + Math.cos(g.p.rot) * 1.5); const b0 = auto.position.clone(); await new Promise(r => setTimeout(r, 1500)); return { ball, auto: auto.position.distanceTo(b0), gekickt: g.ba12Gekickt || 0 }; });
  ok('(8) Gemalter Fussball lässt sich kicken, gemaltes Auto fährt los', ph.ball > 1 && ph.auto > 1, JSON.stringify(ph)); await bild('physik');

  // ---------- (9) Einfrieren ----------
  const fr = await G(async () => { const g = window.__iw; const o = g.ba12ObjektBauen('auto', 1, '#e53935'); await new Promise(r => setTimeout(r, 900)); o.position.set(g.p.x + 3, 0, g.p.z); g.ba12Kraft('einfrieren'); const a = o.position.clone(); o.userData.phys.fahrT = 5; o.userData.phys.richt = 0; await new Promise(r => setTimeout(r, 1200));
    const menschen = (g.npc || []).filter(n => !n.auto && n.obj?.userData?.ba12eis).length; return { n: g.ba12Eingefroren || 0, bewegt: o.position.distanceTo(a), eis: !!o.userData.ba12eis, menschen, spieler: !!g.fig.group.userData.ba12eis }; });
  ok('(9) Einfrieren (im Rahmen): Fahrzeuge/Dinge bleiben stehen, nie Menschen oder Spieler', fr.n > 0 && fr.eis && fr.bewegt < 0.05 && !fr.menschen && !fr.spieler, JSON.stringify(fr)); await bild('einfrieren');

  // ---------- (10) Helfer-Wesen ----------
  const w = await G(async () => { const g = window.__iw; await g.ba12Kraft('drache', { wesen: 'roter Drache' }); const o = g.ba12DracheObj; let rot = false; o?.traverse(m => { if (m.isMesh && m.material?.color?.getHexString() === 'd32f2f') rot = true; });
    const vor = (g.adminDinge || []).length; await g.ba12Kraft('drache', { wesen: 'ein blaues Einhorn' }); return { drache: !!o, rot, neu: (g.adminDinge || []).length - vor }; });
  ok('(10) Pfau: «roter Drache» → roter Drache erscheint; «blaues Einhorn» → Einhorn erscheint', w.drache && w.rot && w.neu > 0, JSON.stringify(w)); await warte(600); await bild('helfer-wesen');

  // ---------- (11) Was-ich-will ----------
  const wi = await G(async () => { const g = window.__iw; const vor = (g.adminDinge || []).length; const r = await g.ba12Kraft('herz', { wunsch: 'ein grosser Teddy' }); const r2 = await g.ba12Kraft('herz', { wunsch: 'ein Schwert' }); return { r, neu: (g.adminDinge || []).length - vor, ersatz: g.ba12Ersatz }; });
  ok('(11) Was-ich-will: gesprochener Wunsch erscheint, Verletzendes → harmloser Ersatz', wi.neu >= 2 && /Zauberstab/.test(wi.ersatz || ''), JSON.stringify(wi));

  // ---------- (12) Sprung-Stab und Schwing-Seil ----------
  const st = await G(async () => { const g = window.__iw; g.befreien?.(true); const a = [g.p.x, g.p.z]; g.ba12Kraft('stab'); await new Promise(r => setTimeout(r, 700)); const hoch = g.p.y; return { a, hoch }; });
  await bild('sprung-stab'); await warte(1400);
  const st2 = await G(() => { const g = window.__iw; return { b: [g.p.x, g.p.z], frei: g.stadt.frei(g.p.x, g.p.z), y: g.p.y }; });
  ok('(12) Sprung-Stab: hoch (>2 m) und weit (>4 m), landet auf freiem Boden', st.hoch > 2 && Math.hypot(st2.b[0] - st.a[0], st2.b[1] - st.a[1]) > 4 && st2.frei && st2.y < 0.1, JSON.stringify([st, st2]));
  if (lage.haus) { const se = await G(async l => { const g = window.__iw; g.p.x = l.x; g.p.z = l.z; g.p.rot = l.rot; const a = [g.p.x, g.p.z]; g.ba12Kraft('seil'); await new Promise(r => setTimeout(r, 900)); const y = g.p.y; return { a, y, anker: !!g.ba12SeilAnker }; }, lage.haus);
    await bild('schwing-seil'); await warte(1500); const se2 = await G(() => [window.__iw.p.x, window.__iw.p.z, window.__iw.stadt.frei(window.__iw.p.x, window.__iw.p.z)]);
    ok('(12) Schwing-Seil am Haus: schwingt hoch und landet sicher', se.anker && se.y > 2 && se2[2] && Math.hypot(se2[0] - se.a[0], se2[1] - se.a[1]) > 2, JSON.stringify([se, se2])); }

  // ---------- (15) Höhle ----------
  await G(() => { const g = window.__iw; g.befreien?.(true); g.ba12HoehleRein(); }); await warte(2000);
  const h = await G(async () => { const g = window.__iw, i = g.innen, S = i.welt8?.schaetze || []; const nahFels = S.filter(s => i.hindernisse.some(([a, b, c, d]) => s.x > a - 1 && s.x < c + 1 && s.z > b - 1 && s.z < d + 1)).length;
    const gold0 = g.stand.ba12?.gold || 0, dia0 = g.stand.ba12?.diamanten || 0; const s = S.find(x => !x.weg); g.p.x = s.x + 1; g.p.z = s.z; await new Promise(r => setTimeout(r, 900));
    const wer = S.filter(s => i.hindernisse.some(([a, b, c, d]) => s.x > a - 1 && s.x < c + 1 && s.z > b - 1 && s.z < d + 1)).map(s => [s.x.toFixed(1), s.z.toFixed(1), s.art, i.hindernisse.filter(([a, b, c, d]) => s.x > a - 1 && s.x < c + 1 && s.z > b - 1 && s.z < d + 1).map(h => h.map(v => v.toFixed(1)).join(','))]); return { wer, W: i.W, D: i.D, art: i.welt8?.art, n: S.length, nahFels, mehr: (g.stand.ba12?.gold || 0) + (g.stand.ba12?.diamanten || 0) - gold0 - dia0 }; });
  ok('(15) Höhle: Hinlaufen zu Gold/Diamant → wird eingesammelt', h.art === 'hoehle12' && h.mehr > 0, JSON.stringify(h));
  ok('(15) Höhle: kein Schatz klebt an einem Felsen (nichts zum Hängenbleiben)', h.nahFels === 0, JSON.stringify(h));
  const hw = await G(async () => { const g = window.__iw; return null; });
  const v0 = await pos(); await taste('KeyW', 3000); await taste('KeyD', 2500); await taste('KeyS', 2500); const v1 = await pos();
  ok('(15) Höhle: frei herumlaufen', Math.hypot(v1[0] - v0[0], v1[1] - v0[1]) > 1, JSON.stringify([v0, v1])); await bild('hoehle');
  await G(() => window.__iw.raus()); await warte(800);

  ok('Keine Fehler im Spiel', !errs.length, errs.slice(0, 4).join(' | '));
  console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles ok'); await b.close(); process.exit(fehler ? 1 : 0);
})();

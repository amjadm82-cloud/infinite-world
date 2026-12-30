// Abnahmetest 12.5: Adam (/adam/) in der Polizeistation, Knopf «Nicht mehr stecken», Prüfung beim Laden, Höhle hell + Smaragde, Bau-Blöcke im Mehrspieler.
const { chromium, devices } = require('playwright'); const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.', kurz = geraet.replace(/\W+/g, '-');
let fehler = 0; const ok = (n, b, i = '') => { console.log(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; }; const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => { process.on('unhandledRejection', e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl'] }); const ctx = await b.newContext({ ...devices[geraet], serviceWorkers: 'block' }); await bedienen(ctx); const errs = [];
  await ctx.addInitScript(() => { HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended?.(), 50); return Promise.resolve(); }; });
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  const G = (f, a) => p.evaluate(f, a); const bild = async n => p.screenshot({ path: `${out}/v125-${kurz}-${n}.png` });
  const starten = async () => { await p.goto('https://iw.test/adam/'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await p.waitForFunction(() => !!window.__iw?.ba12Hoehle, null, { timeout: 60000 }); await G(async () => { (await import('./src/i18n.js')).setLang('de'); }); await warte(3000); await G(() => document.getElementById('panel-zu')?.click()); await warte(400); };
  await starten();
  ok('Version 12.5, Spieler Adam', await G(() => /Version 12\.[56]/.test(document.getElementById('version-text')?.textContent || '') && window.__iw.sp.id === 'adam'));
  const joy = async (dx, dy, ms) => { const c = await G(() => { const r = document.getElementById('joystick').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1], id: 1 }] }); for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: c[0] + dx * i / 5, y: c[1] + dy * i / 5, id: 1 }] }); await warte(30); }
    await warte(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); };
  const zustand = () => G(() => { const g = window.__iw; return { wo: g.wo, ort: g.innenOrt?.id, p: [+g.p.x.toFixed(2), +g.p.z.toFixed(2)], gef: !!g.stand.gefaengnis, panel: !document.getElementById('panel').hidden, leise: !!g.leise, warn: g.ba12Regel3Warnungen || 0 }; });
  const tippen = async id => { const c = await G(i => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await p.touchscreen.tap(c[0], c[1]); };

  // ---------- (1) genau wie Adam: zur Tür laufen, hinein, mit dem Stick in den hinteren Bereich ----------
  const o = await G(() => { const o = window.__iw.polizeiOrt(); return { x: o.tx ?? o.x, z: o.tz ?? o.z }; });
  await G(o => { const g = window.__iw; g.p.x = o.x; g.p.z = o.z; }, o); await warte(1500); await G(() => window.__iw.aktion?.f()); await warte(2500);
  ok('(1) Adam kommt durch die Tür in die Polizeistation', (await zustand()).ort === 'polizei');
  await G(() => { const g = window.__iw, i = g.innen; g.p.x = i.W / 2 - 4; g.p.z = 0.6; g.kam.yaw = Math.PI; g.p.rot = Math.PI; }); await warte(400);
  for (let k = 0; k < 4; k++) await joy(0, -70, 900);
  const z1 = await zustand(); await bild('polizei-warnung');
  ok('(1) Normales Laufen in den hinteren Bereich: kein sofortiges Gefängnis, nur Warnung + Schleichen an', !z1.gef && !z1.panel && z1.leise && z1.warn === 1, JSON.stringify(z1));
  const v0 = (await zustand()).p; await joy(0, 70, 1500); await joy(-70, 0, 1500); const v1 = (await zustand()).p;
  ok('(1) Adam kann danach weiterlaufen', Math.hypot(v1[0] - v0[0], v1[1] - v0[1]) > 0.5, JSON.stringify([v0, v1]));
  const z2 = await G(async () => { const g = window.__iw, i = g.innen; g.leise = false; g.regelGebrochen(3, true); await new Promise(r => setTimeout(r, 300)); return { panel: !document.getElementById('panel').hidden }; });
  ok('(1) Gefängnis bleibt unverändert: beim 2. Mal im gleichen Besuch normal verhaftet', z2.panel, JSON.stringify(z2));
  await G(() => document.querySelector('#panel .knopf-reihe button')?.click()); await warte(2000);
  ok('(1) … und sitzt dann regulär in der Zelle', (await zustand()).gef);

  // ---------- (3) Knopf «Nicht mehr stecken» ----------
  const kn = await G(() => { const b = document.getElementById('k-befreien'); const r = b.getBoundingClientRect(); return { text: b.textContent + ' ' + b.title, sicht: b.offsetParent !== null && r.width > 30, klasse: b.classList.contains('ba12-stecken') }; });
  ok('(3) Gut sichtbarer oranger Knopf «Befreien» (Nicht mehr stecken)', kn.sicht && /Befreien/.test(kn.text) && /Nicht mehr stecken/.test(kn.text) && kn.klasse, JSON.stringify(kn));
  await G(() => { const g = window.__iw; g.p.x = g.innen.meineZelle.cx + 0.9; }); await tippen('k-befreien'); await warte(800);
  const zz = await zustand(); ok('(3) Im regulären Gefängnis: keine Flucht – bleibt in der Zelle, Restzeit wird gesagt', zz.gef && zz.ort === 'polizei' && await G(() => window.__iw.p.z < -4), JSON.stringify(zz)); await bild('zelle-knopf');
  await G(() => { window.__iw.stand.gefaengnis.bis = Date.now() + 300; }); await warte(1500);
  // hängende Zustände: Sitzen + offenes Fenster + eingeklemmt
  await G(() => { const g = window.__iw, i = g.innen; g.hinsetzen({ x: 0, z: 2, rot: 0, px: 0, pz: 2 }); i.hindernisse.push([g.p.x - 1, g.p.z - 1, g.p.x + 1, g.p.z + 1]); g.film = true; });
  await tippen('k-befreien'); await warte(800);
  const zs = await G(() => { const g = window.__iw; return { sitz: !!g.sitz, karte: false, film: !!g.film, zur: g.ba12LetzteZustaende, frei: g.innen.frei(g.p.x, g.p.z) }; });
  ok('(3) Setzt hängende Zustände zurück (Sitzen, Film-Sperre, eingeklemmt) und an freien Platz', !zs.sitz && !zs.karte && !zs.film && zs.frei, JSON.stringify(zs));
  await G(() => { const g = window.__iw; g.film = true; document.body.append(Object.assign(document.createElement('div'), { id: 'film', className: 'film' })); }); await warte(12500);
  const nf = await G(() => !!document.getElementById('ba12-notfall') && !document.getElementById('ba12-notfall').hidden); if (nf) { await tippen('ba12-notfall'); await warte(600); }
  console.log('dbg-film', JSON.stringify(await G(() => ({ seit: window.__iw.ba12FilmSeit, zeit: window.__iw.ba12FilmZeit, fe: window.__iw.ba12iFehler, wo: window.__iw.wo, film: !!window.__iw.film, el: !!document.getElementById('film') })))); ok('(3) Hängende Film-Szene über allem: Notfall-Knopf erscheint und löst sie', nf && await G(() => !window.__iw.film && !document.getElementById('film')));
  console.log('dbg-lauf', JSON.stringify(await G(() => { const g = window.__iw, i = g.innen; return { sitz: !!g.sitz, film: !!g.film, flug: !!g.ba12Flug, panel: !document.getElementById('panel').hidden, karte: !document.getElementById('karte').hidden, p: [g.p.x, g.p.z], f: [[0.5,0],[-0.5,0],[0,0.5],[0,-0.5]].map(([a,b]) => i.frei(g.p.x+a, g.p.z+b)), w7m: !!g.w7Modus?.(0), rak: !!g.rakete?.aktiv, bau: !!g.bau?.aktiv, gef: !!g.stand.gefaengnis, notf: document.getElementById('ba12-notfall')?.hidden, ptext: document.getElementById('panel').textContent.slice(0, 160) }; })));
  const w0 = (await zustand()).p; await joy(0, 70, 1500); await joy(70, 0, 1200); const w1 = (await zustand()).p;
  ok('(3) Danach sofort laufen', Math.hypot(w1[0] - w0[0], w1[1] - w0[1]) > 0.5, JSON.stringify([w0, w1]));
  await G(() => window.__iw.raus()); await warte(1200);
  // Höhle: eingeklemmt → Knopf
  await G(() => window.__iw.ba12HoehleRein()); await warte(2000);
  await G(() => { const g = window.__iw, i = g.innen; i.hindernisse.push([g.p.x - 1, g.p.z - 1, g.p.x + 1, g.p.z + 1]); }); await tippen('k-befreien'); await warte(800);
  ok('(3) Auch in der Höhle: an freien Platz', await G(() => { const g = window.__iw; return g.innen.welt8?.art === 'hoehle12' && g.innen.frei(g.p.x, g.p.z); }));

  // ---------- (a) Höhle hell, Smaragde ----------
  const h = await G(async () => { const g = window.__iw, i = g.innen, S = i.welt8.schaetze; let hemi = 0; i.scene.traverse(o => { if (o.isHemisphereLight) hemi = o.intensity; });
    const sm = S.filter(s => s.art === 'smaragd'); const s = sm[0]; const vor = g.stand.ba12?.smaragde || 0; g.p.x = s.x + 1; g.p.z = s.z; await new Promise(r => setTimeout(r, 1200));
    return { hemi, licht: !!g.ba12FigLicht?.visible, smaragde: sm.length, gesammelt: (g.stand.ba12?.smaragde || 0) - vor, hud: document.getElementById('ba12-schatz')?.textContent || '' }; });
  ok('(a) Höhle heller (Grundlicht, Lichtkristalle, Licht um die Figur)', h.hemi >= 1.1 && h.licht, JSON.stringify(h));
  ok('(a) Smaragde liegen in der Höhle und lassen sich einsammeln (💚 in der Anzeige)', h.smaragde >= 6 && h.gesammelt === 1 && /💚/.test(h.hud), JSON.stringify(h));
  await G(() => { const g = window.__iw, s = g.innen.welt8.schaetze.find(x => !x.weg && x.art === 'diamant'); if (s) { g.p.x = s.x + 2.2; g.p.z = s.z + 1.5; g.p.rot = Math.atan2(s.x - g.p.x, s.z - g.p.z); g.kam.yaw = g.p.rot; } }); await warte(1500); await bild('hoehle-hell');
  await G(() => window.__iw.raus()); await warte(1200);

  // ---------- (b) Bau-Blöcke ----------
  const bt = await G(() => !!document.getElementById('ba12-r-bauen'));
  ok('(b) Bau-Blöcke im Kräfte-Rahmen (🦫)', bt);
  const bb = await G(async () => { const g = window.__iw; g.befreienAlt(true); g.ba12Kraft('bauen'); await new Promise(r => setTimeout(r, 300)); const vor = g.sbZahl || 0; const gesendet0 = g.ba12BlGesendet || 0; const sent = []; const alt = g.netz.senden; g.netz.senden = d => { sent.push(d.art || d.typ); };
    g.stadtSetzen(); g.stadtSetzen(); await new Promise(r => setTimeout(r, 600)); const nach = g.sbZahl || 0; g.stadtLoeschen(); const weg = g.sbZahl || 0; g.netz.senden = alt;
    return { bau: !!g.stadtBau, leiste: !!document.getElementById('sbau-leiste'), vor, nach, weg, gesendet: sent.includes('bloecke'), gespeichert: Object.keys(g.stand.w7.bloecke).length > 0 }; });
  ok('(b) Bau-Leiste öffnet, Blöcke setzen und abbauen, gespeichert', bb.bau && bb.leiste && bb.nach === bb.vor + 2 && bb.weg === bb.nach - 1 && bb.gespeichert, JSON.stringify(bb));
  ok('(b) Mehrspieler: Bau wird an den Bruder gesendet', bb.gesendet);
  await bild('bauen');
  const mp = await G(() => { const g = window.__iw; const vor = g.sbZahl; const cx = Math.round(g.p.x / 1.5) + 3, cz = Math.round(g.p.z / 1.5); g.netzDaten('ryan', { typ: 'ba12', art: 'bloecke', b: { [cx + ',' + cz]: ['gold', 'gold', 'gold'] }, l: {} }); return { vor, nach: g.sbZahl, kollision: g.stadtBlockDa(cx * 1.5, cz * 1.5) }; });
  ok('(b) Mehrspieler: Ryans Blöcke sind bei Adam sichtbar und fest', mp.nach === mp.vor + 3 && mp.kollision, JSON.stringify(mp));
  await G(() => window.__iw.stadtBauEnde()); await warte(300);

  // ---------- (2) Beim Laden eingeklemmt ----------
  await G(() => { const g = window.__iw; const cx = Math.round(g.p.x / 1.5), cz = Math.round(g.p.z / 1.5); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) g.stand.w7.bloecke[(cx + a) + ',' + (cz + c)] = ['stein', 'stein', 'stein']; g.w7BloeckeZeichnen(); g.speichern(); window.__fest = [g.p.x, g.p.z]; });
  const fest = await G(() => window.__fest); await warte(800);
  await p.reload(); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await p.waitForFunction(() => !!window.__iw?.ba12Hoehle, null, { timeout: 60000 }); await warte(4500);
  const ld = await G(() => { const g = window.__iw; return { p: [g.p.x, g.p.z], n: g.ba12Eingeklemmt || 0, wann: g.ba12EingeklemmtWann, frei: g.stadt.frei(g.p.x, g.p.z) && !g.stadtBlockDa(g.p.x, g.p.z) }; });
  ok('(2) Beim Laden eingeklemmt → automatisch an freien Platz', ld.frei && (ld.n > 0 || Math.hypot(ld.p[0] - fest[0], ld.p[1] - fest[1]) > 1.5), JSON.stringify({ ld, fest }));
  await G(() => { const g = window.__iw; for (const k of Object.keys(g.stand.w7.bloecke)) delete g.stand.w7.bloecke[k]; g.w7BloeckeZeichnen(); g.speichern(); });

  ok('Keine Fehler im Spiel', !errs.length, errs.slice(0, 4).join(' | '));
  console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles ok'); await b.close(); process.exit(fehler ? 1 : 0);
})();

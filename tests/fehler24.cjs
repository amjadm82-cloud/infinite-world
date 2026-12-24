// Test Fehler 24.12.2026 (Ryan): 1) Weisses Wunsch-Portal / Admin: Fähigkeiten (fliegen, fly, super schnell, unsichtbar …) klappen,
// Hörfehler («flee gun», «away») werden richtig verstanden, «Pistole» abgelehnt und geloggt.
// 2) Kamera im Haus: nah hinter der Figur, Figur immer sichtbar, keine Kamera in/durch Wände, Figur läuft nicht durch Wände, Hacker-Computer bedienbar.
// Aufruf: NODE_PATH=$(npm root -g) node tests/fehler24.cjs "iPad Pro 11 landscape" <ordner>
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[geraet] }); await bedienen(ctx); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schoen', rayanRufen: false }));
    window.__gesagt = []; speechSynthesis.speak = u => { window.__gesagt.push(u.text); setTimeout(() => u.onend?.(), 30); }; window.__hoerQ = [];
    // Spracherkennung mit mehreren Varianten (wie auf dem Gerät)
    class FakeSR { start() { setTimeout(() => { const x = window.__hoerQ.shift(); if (x) { const alts = Array.isArray(x) ? x : [x]; this.onresult?.({ resultIndex: 0, results: [Object.assign(alts.map(t => ({ transcript: t })), { isFinal: true })] }); } this.onend?.(); }, 300); } stop() { this.onend?.(); } abort() { this.onend?.(); } }
    window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR; });
  await p.goto('https://iw.test/?p=ryan'); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(3500);
  const G = (f, a) => p.evaluate(f, a); await G(() => { if (document.getElementById('panel')?.hidden === false) document.getElementById('panel-zu')?.click(); });
  const bis = async (f, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await G(f, a)) return true; await warte(300); } return false; };

  // ---------- 1) Fähigkeiten ----------
  const kraft = t => G(t => { const g = window.__iw; g.stand.ba8Kraft = {}; g.kraftAnwenden(); const ok = g.adminWunsch(t, 'test', null, null); return { ok, k: { ...g.stand.ba8Kraft, unsichtbar: g.figUnsichtbar } }; }, t);
  for (const [t, f] of [['Ich will fliegen', k => k.fliegen], ['I want to fly', k => k.fliegen], ['super schnell', k => k.schnell > 1], ['ich will unsichtbar sein', k => k.unsichtbar], ['invisible', k => k.unsichtbar], ['ich will riesig sein', k => k.gross > 1], ['hoch springen', k => k.sprung > 1], ['Superkraft', k => k.fliegen && k.stark]]) {
    const r = await kraft(t); ok(`Admin: «${t}» klappt`, r.ok && f(r.k), JSON.stringify(r)); }
  const pist = await G(() => { const g = window.__iw; g.ablehnungen8 = []; const ok = g.adminWunsch('eine Pistole', 'test', null, null); return { ok, log: g.ablehnungen8 }; });
  ok('«Pistole» abgelehnt und geloggt', pist.ok === false && pist.log.length === 1 && pist.log[0].wort === 'pistole', JSON.stringify(pist.log));
  ok('«Pistole und fliegen» trotzdem abgelehnt', await G(() => window.__iw.adminWunsch('eine Pistole und fliegen', 'test', null, null) === false));
  ok('Harmloses bleibt erlaubt (Tankstelle, Feuerwerk)', await G(() => window.__iw.adminWunsch('eine Tankstelle', 'test', null, null) && window.__iw.adminWunsch('Feuerwerk', 'test', null, null)));
  // Spracherkennung: Hörfehler «flee gun» und Varianten
  await G(() => { const g = window.__iw; g.stand.ba8Kraft = {}; g.kraftAnwenden(); window.__hoerQ.push(['I want a flea gun', 'I want to fly']); g.adminPanel(); }); await warte(300);
  await G(() => document.getElementById('admin-mic').click());
  ok('Mikrofon: «flea gun»/«fly» → fliegen statt «nicht erlaubt»', await bis(() => !!window.__iw.stand.ba8Kraft?.fliegen, 10000), await G(() => document.getElementById('admin-aus')?.textContent));
  await G(() => { const g = window.__iw; g.stand.ba8Kraft = {}; window.__hoerQ.push('away'); document.getElementById('admin-mic').click(); });
  ok('Mikrofon: nur «away» gehört → fliegen', await bis(() => !!window.__iw.stand.ba8Kraft?.fliegen, 10000));
  await G(() => document.getElementById('panel-zu')?.click());
  // Weisses Portal / Wolken-Haus
  await G(() => { const g = window.__iw; g.stand.ba8Kraft = {}; g.kraftAnwenden(); g.portalRein('weiss'); }); await warte(1200);
  const w = await G(() => { const g = window.__iw; return ['Ich will fliegen', 'super schnell', 'unsichtbar'].map(t => g.wolkenWunsch(t)).concat([g.wolkenWunsch('eine Pistole')]); });
  ok('Wolken-Haus: fliegen, super schnell, unsichtbar werden wahr – Pistole nicht', JSON.stringify(w) === '[true,true,true,false]', JSON.stringify(w));
  ok('Wolken-Haus: kein «nicht erlaubt» bei «Ich will fliegen»', !(await G(() => window.__gesagt.slice(-6).some((s, i, a) => /nicht erlaubt/.test(s) && i < a.length - 1))));
  await G(() => window.__iw.raus()); await bis(() => { const k = window.__iw.stand.ba8Kraft || {}; return k.fliegen && k.schnell > 1 && window.__iw.figUnsichtbar; }, 20000);
  const kw = await G(() => ({ ...window.__iw.stand.ba8Kraft, uns: window.__iw.figUnsichtbar, leiste: !document.getElementById('kraft-leiste')?.hidden }));
  ok('Draussen: fliegen (mit ⬆️⬇️), schnell, unsichtbar', kw.fliegen && kw.schnell > 1 && kw.uns && kw.leiste, JSON.stringify(kw));
  await G(() => { const g = window.__iw; g.flugRichtung = 1; }); await bis(() => window.__iw.p.y > 3, 20000); const hy = await G(() => window.__iw.p.y); await G(() => { window.__iw.flugRichtung = 0; });
  ok('Fliegen funktioniert wirklich (Figur steigt)', hy > 3, 'y=' + hy.toFixed(2));
  await G(() => { const g = window.__iw; g.stand.ba8Kraft = {}; g.kraftAnwenden(); g.p.y = 0; });

  // ---------- 2) Kamera im Haus ----------
  await G(() => { const g = window.__iw, h = g.meinHaus(); g.stand.beruf = 'hacker'; g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }); await warte(1500);
  // Prüfung an vielen Stellen und Blickrichtungen: Kamera im Raum, nicht in einer Wand, nichts zwischen Kamera und Figur, Figur im Bild
  const pruefe = () => G(() => {
    const g = window.__iw, i = g.innen, THREE_V = g.kamera.position.constructor; const fehler = []; let n = 0, maxD = 0;
    const kisten = g.kamWaende();
    for (let x = -i.W / 2 + 0.8; x < i.W / 2 - 0.5; x += 1.3) for (let z = -i.D / 2 + 0.8; z < i.D / 2 - 0.5; z += 1.3) {
      if (!i.frei(x, z)) continue;
      for (let a = 0; a < 8; a++) { g.p.x = x; g.p.z = z; g.p.y = 0; g.kam.yaw = a * Math.PI / 4; g.kam.dist = 3.4; g.kam.pitch = 0.3; g.fig.group.position.set(x, 0, z); g.kameraUpdate(1); g.kamera.updateMatrixWorld(); n++;
        const c = g.kamera.position, ziel = new THREE_V(x, 1.5, z), d = c.distanceTo(ziel); maxD = Math.max(maxD, d);
        if (Math.abs(c.x) > i.W / 2 - 0.1 || Math.abs(c.z) > i.D / 2 - 0.1) { fehler.push(`aussen ${x.toFixed(1)},${z.toFixed(1)},${a}`); continue; }
        if (kisten.some(k => k.containsPoint(c) && !k.containsPoint(ziel))) { fehler.push(`in Wand ${x.toFixed(1)},${z.toFixed(1)},${a}`); continue; }
        const dir = ziel.clone().sub(c).normalize(), ray = new (g.kamera.position.constructor === THREE_V ? window.__THREE_RAY || Object : Object)();
        // Strahl Kamera → Figur gegen Wand-Kisten
        let hit = false; for (const k of kisten) { if (k.containsPoint(ziel)) continue; const tmin = [(k.min.x - c.x) / dir.x, (k.max.x - c.x) / dir.x].sort((p, q) => p - q), tz = [(k.min.z - c.z) / dir.z, (k.max.z - c.z) / dir.z].sort((p, q) => p - q), ty = [(k.min.y - c.y) / dir.y, (k.max.y - c.y) / dir.y].sort((p, q) => p - q);
          const t0 = Math.max(tmin[0], tz[0], ty[0]), t1 = Math.min(tmin[1], tz[1], ty[1]); if (t1 >= Math.max(t0, 0) && t0 < d - 0.05 && t0 > 0.02) { hit = true; break; } }
        if (hit) fehler.push(`verdeckt ${x.toFixed(1)},${z.toFixed(1)},${a}`);
        const v = new THREE_V(x, 1.2, z).project(g.kamera); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) fehler.push(`nicht im Bild ${x.toFixed(1)},${z.toFixed(1)},${a}`);
      } }
    return { n, fehler: fehler.length, bsp: fehler.slice(0, 4), maxD: +maxD.toFixed(2), waende: kisten.length };
  });
  const k1 = await pruefe();
  ok('Eigenes Haus: Kamera nah (≤ 4 m), Figur an allen Stellen sichtbar, nie in/hinter einer Wand', k1.fehler === 0 && k1.maxD <= 4 && k1.n > 50, JSON.stringify(k1));
  await G(() => { const g = window.__iw; g.p.x = 0; g.p.z = 2; g.p.rot = Math.PI; g.kam.yaw = Math.PI; g.kam.dist = 3.4; g.kameraUpdate(1); }); await warte(1500);
  await p.screenshot({ path: `${out}/f24-haus-kamera.png` });
  // Hacker-Computer bedienbar: vor dem Tisch stehen → «Hacken»-Knopf
  const hk = await G(() => { const g = window.__iw, i = g.innen, pk = i.punkte.find(q => q.sitz === 'hacker'); g.p.x = pk.px; g.p.z = pk.pz + 0.75; g.p.rot = Math.PI; g.kam.yaw = Math.PI; return { frei: i.frei(g.p.x, g.p.z), x: g.p.x, z: g.p.z }; }); await warte(900);
  const hText = await G(() => document.getElementById('k-aktion').textContent);
  ok('Vor dem Hacker-Tisch: Knopf «Hacker-Schreibtisch» erscheint', hk.frei && /Hacker-Schreibtisch/.test(hText), hText + ' ' + JSON.stringify(hk));
  await p.screenshot({ path: `${out}/f24-hacker-tisch.png` });
  await G(() => document.getElementById('k-aktion').click());
  ok('Hinsetzen → Hacker-Arbeit startet', await bis(() => !!window.__iw.sitz && (window.__iw.hackerArbeitZahl || 0) >= 1, 15000));
  await G(() => { document.getElementById('panel-zu')?.click(); window.__iw.aufstehen(); });
  // Figur läuft nicht durch Wände: Riesenhaus 1. Stock, Wand bei x = 2
  await G(() => window.__iw.hausStockWechsel(1)); await warte(1500);
  const k2 = await pruefe();
  ok('Riesenhaus 1. Stock: Kamera nie in/hinter Wänden, Figur sichtbar', k2.fehler === 0 && k2.n > 50, JSON.stringify(k2));
  await G(() => { const g = window.__iw; g.p.x = 0.6; g.p.z = -4; g.p.rot = Math.PI / 2; g.kam.yaw = Math.PI / 2; });
  await p.keyboard.down('ArrowUp'); await warte(3000); await p.keyboard.up('ArrowUp');
  const wx = await G(() => ({ x: window.__iw.p.x, z: window.__iw.p.z }));
  ok('Figur läuft nicht durch die Zimmerwand', wx.x < 2 - 0.1 && wx.x > 0.7, JSON.stringify(wx));
  await G(() => { const g = window.__iw; g.kam.yaw = Math.PI / 2; g.kameraUpdate(1); }); await warte(800);
  await p.screenshot({ path: `${out}/f24-wand.png` });
  ok('Kamera an der Wand rückt vor statt durch die Wand', await G(() => { const g = window.__iw, c = g.kamera.position; return c.x < 2 - 0.05 && !g.kamWaende().some(k => k.containsPoint(c)); }), JSON.stringify(await G(() => window.__iw.kamera.position)));
  // Polizeiwache (viele Wände/Glas)
  await G(() => window.__iw.raus()); await warte(500); await G(() => { const g = window.__iw, o = g.orte.find(o => o.id === 'polizei'); g.betreten(o); }); await warte(1500);
  const k3 = await pruefe();
  ok('Polizeiwache: Kamera nie in/hinter Wänden, Figur sichtbar', k3.fehler === 0 && k3.n > 50, JSON.stringify(k3));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + ergebnisse.join('\n')); console.log(fehler ? `❌ ${fehler} Fehler` : '✅ alles gut'); await b.close(); process.exit(fehler ? 1 : 0);
})();

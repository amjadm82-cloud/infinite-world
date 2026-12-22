// Test Bauauftrag 6 (18.12.2026) Teil A: echte Rakete (gratis für Ryan/Adam, sonst 1'000'000), Countdown, Start, All,
// endlos fliegen, Sterne = Gratis-Wünsche, Buchstaben im All und als Ballone über der Stadt, Landen beim Haus.
// Aufruf: NODE_PATH=$(npm root -g) node tests/bauauftrag6.cjs [Gerät] [ausgabeordner] [sprache de|en|ar]
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'iPad Pro 11 landscape', out = process.argv[3] || '.', sprache = process.argv[4] || 'de';
const ergebnisse = []; let fehler = 0;
const ok = (name, bed, info = '') => { ergebnisse.push(`${bed ? '✅' : '❌'} ${name}${info ? ' – ' + info : ''}`); if (!bed) fehler++; if (process.env.LAUT) console.log(ergebnisse.at(-1)); };
const warte = ms => new Promise(r => setTimeout(r, ms));

async function seite(b, spieler) {
  const ctx = await b.newContext({ ...devices[geraet], locale: 'de-CH' }); await bedienen(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/audio\/|404|peerjs|WebSocket|ERR_TUNNEL|ERR_PROXY/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(s => {
    localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: s, arabisch: true, grafik: 'schoen' }));
    class FakeSR { start() { setTimeout(() => { const txt = window.__hoeren ?? ''; if (txt) this.onresult?.({ results: [[{ transcript: txt }]] }); this.onend?.(); }, 150); } stop() {} abort() {} }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  }, sprache);
  await p.goto('https://iw.test/?p=' + spieler); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 }); await p.tap('#start-knopf'); await warte(4000);
  const G = (f, a) => p.evaluate(f, a);
  await G(l => { window.__iw.lernen.st.sprache = l; clearTimeout(window.__iw.ballone.T); }, sprache);
  return { p, G, errs, zu: () => G(() => { if (!document.getElementById('panel').hidden) document.getElementById('panel-zu').click(); }) };
}
const fps = G => G(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));

(async () => {
  process.on('unhandledRejection', e => { console.log(ergebnisse.join('\n')); console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch();
  const R = await seite(b, 'ryan'); const { p, G, zu } = R;

  // ---------- A1: Rakete gratis neben dem Haus ----------
  const r0 = await G(() => { const g = window.__iw, h = g.meinHaus(), o = g.rakete.ort; return { besitzt: g.rakete.besitzt(), da: !!g.rakete.basis, abstand: o && Math.round(Math.hypot(o.x - h.x, o.z - h.z)), geld: g.stand.geld }; });
  ok('Ryan: Rakete gratis, steht neben dem Haus', r0.besitzt && r0.da && r0.abstand < 50, JSON.stringify(r0));
  await G(() => { const g = window.__iw, o = g.rakete.ort, h = g.meinHaus(); g.p.x = o.x + (h.x - o.x) / 2.2; g.p.z = o.z + (h.z - o.z) / 2.2; g.kam.yaw = Math.atan2(o.x - g.p.x, o.z - g.p.z) + Math.PI; g.aktionBestimmen(); }); await warte(800);
  await p.screenshot({ path: `${out}/b6-rakete-neben-haus.png` });
  const ak = await G(() => { window.__iw.aktionBestimmen(); const k = document.getElementById('k-aktion'); return { text: k.textContent, sicht: !k.hidden }; });
  ok('Knopf «In die Rakete steigen» beim Startplatz', ak.sicht && ak.text.includes('🚀'), ak.text);
  await G(() => document.getElementById('k-aktion').click()); await warte(1500);
  const cd = await G(() => ({ phase: window.__iw.rakete.phase, zahl: document.getElementById('rk-zahl')?.textContent, hudWeg: getComputedStyle(document.getElementById('oben-rechts')).display === 'none' }));
  ok('Countdown 3-2-1 läuft', cd.phase === 'countdown' && /[321]/.test(cd.zahl), JSON.stringify(cd));
  for (let i = 0; i < 30 && (await G(() => window.__iw.rakete.hoehe)) < 8; i++) await warte(300);
  const st1 = await G(() => ({ phase: window.__iw.rakete.phase, h: Math.round(window.__iw.rakete.hoehe), feuer: window.__iw.rakete.feuer.visible, rauch: window.__iw.rakete.rauch.filter(r => r.s.visible).length }));
  ok('Start: Feuer und Rauch, fliegt senkrecht hoch', st1.phase === 'start' && st1.h > 5 && st1.feuer && st1.rauch > 5, JSON.stringify(st1));
  await p.screenshot({ path: `${out}/b6-start-feuer-rauch.png` });
  await warte(3500); await p.screenshot({ path: `${out}/b6-start-hoch-stadt-klein.png` });
  for (let i = 0; i < 40 && (await G(() => window.__iw.rakete.phase)) !== 'all'; i++) await warte(500);
  const all = await G(() => ({ phase: window.__iw.rakete.phase, landen: !document.getElementById('rk-landen').hidden, schub: !document.getElementById('rk-schub').hidden }));
  ok('Im All angekommen, Knöpfe Landen und Schub da', all.phase === 'all' && all.landen && all.schub, JSON.stringify(all));
  await warte(1500); await p.screenshot({ path: `${out}/b6-rakete-im-all.png` });
  // ---------- A2: frei und endlos fliegen ----------
  await G(() => { window.__iw.eingabe.jx = 0.6; window.__iw.eingabe.jy = 0.3; }); await warte(1500); await G(() => { window.__iw.eingabe.jx = 0; window.__iw.eingabe.jy = 0; });
  const flug = await G(() => { const r = window.__iw.rakete; return { weg: Math.round(r.pos.length()), dreh: +(1 - Math.abs(r.q.w)).toFixed(3) }; });
  ok('Lenken mit dem Joystick dreht die Rakete', flug.dreh > 0.01 && flug.weg > 50, JSON.stringify(flug));
  await G(() => { window.__iw.rakete.pos.set(48000, -9000, -120000); }); await warte(1500);
  const endlos = await G(() => { const r = window.__iw.rakete; return { planeten: [...r.planeten.values()].filter(g => g.children.length).length, zellen: r.planeten.size, sterne: r.sterneListe.filter(s => s.visible && s.position.distanceTo(r.pos) < 1200).length }; });
  ok('Endloses All: weit weg gibt es neue Planeten und Sterne', endlos.planeten > 3 && endlos.sterne >= 8, JSON.stringify(endlos));
  await G(() => { window.__iw.rakete.schub = true; }); await warte(1000); const tempo = await G(() => Math.round(window.__iw.rakete.tempo)); await G(() => { window.__iw.rakete.schub = false; });
  ok('Schub macht schneller', tempo > 120, tempo + ' m/s');
  const fAll = await fps(G); ok('Info: Bilder pro Sekunde im All (Test-Browser ohne Grafikkarte)', true, fAll + ' fps');
  // Planeten nah ansehen
  await G(() => { const r = window.__iw.rakete; let best = null, bd = 1e12; for (const g of r.planeten.values()) for (const m of g.children) if (m.geometry?.type === 'SphereGeometry') { const d = m.position.distanceTo(r.pos); if (d < bd) { bd = d; best = m; } }
    if (best) { const rad = best.geometry.parameters.radius; const ziel = best.position.clone().add(new (r.pos.constructor)(rad * 1.2, rad * 0.5, rad * 2.6)); r.pos.copy(ziel); const m = new (best.matrix.constructor)().lookAt(r.pos, best.position, new (r.pos.constructor)(0, 1, 0)); r.q.setFromRotationMatrix(m); r.kamPos = null; } });
  await warte(600); await p.screenshot({ path: `${out}/b6-planet.png` });
  // ---------- A3: Stern = Gratis-Wunsch ----------
  const w0 = await G(() => window.__iw.stand.freiWuensche || 0);
  await G(() => { const r = window.__iw.rakete; r.sterneListe[0].position.copy(r.pos).add(new (r.pos.constructor)(0, 0, -3)); }); await warte(600);
  const w1 = await G(() => window.__iw.stand.freiWuensche || 0);
  ok('Stern eingesammelt → +1 Gratis-Wunsch', w1 === w0 + 1, `${w0} → ${w1}`);
  // ---------- A4: Buchstaben im All ----------
  await zu(); await G(() => { const r = window.__iw.rakete; r.R.tempo = 0; r.tempo = 0; r.pos.set(0, 0, 0); r.q.identity(); r.kamPos = null; r.wortSpaeter(0); }); await warte(1500);
  const wa = await G(() => { const r = window.__iw.rakete, w = r.wort; return { aktiv: w.aktiv, n: w.liste.length, wort: w.runde?.item.t, pos: w.runde?.pos, d: w.liste.map(s => Math.round(s.position.distanceTo(r.pos))), banner: !document.getElementById('luft-banner').hidden }; });
  ok('Buchstaben schweben im All, Wort steht oben', wa.aktiv && wa.n >= 2 && wa.banner, JSON.stringify(wa));
  await G(() => { const r = window.__iw.rakete, s = r.wort.liste[0]; const v = r.vorne(); r.pos.copy(s.position).addScaledVector(v, -70); r.kamPos = null; }); await warte(700);
  await p.screenshot({ path: `${out}/b6-buchstaben-im-all.png` });
  const falsch = await G(async () => { const r = window.__iw.rakete, w = r.wort; const s = w.liste.at(-1); if (w.liste.length > 1 && w.runde.letters.at(-1).toLowerCase() !== w.runde.letters[0].toLowerCase()) { r.pos.copy(s.position); await new Promise(x => setTimeout(x, 300)); } return w.runde.pos; });
  ok('Falscher Buchstabe zählt nicht (keine Strafe)', falsch === 0, 'pos ' + falsch);
  const g0 = await G(() => window.__iw.stand.geld);
  await G(async () => { const r = window.__iw.rakete, w = r.wort; for (const s of w.liste) { r.pos.copy(s.position); await new Promise(x => setTimeout(x, 250)); } });
  await warte(1200);
  const sag = await G(() => ({ pos: window.__iw.rakete.wort.runde?.pos, panel: !document.getElementById('panel').hidden, titel: document.getElementById('panel-titel').textContent }));
  ok('Alle Buchstaben in Reihenfolge → Wort sagen', sag.panel && /🔤/.test(sag.titel), JSON.stringify(sag));
  await G(w => { window.__hoeren = w; [...document.querySelectorAll('#panel-inhalt button')].find(x => x.classList.contains('gross-mic'))?.click(); }, wa.wort); await warte(1200);
  await p.screenshot({ path: `${out}/b6-wort-gesagt.png` });
  const g1 = await G(() => window.__iw.stand.geld);
  ok('Wort gesagt → Geld und Funken', g1 > g0, `+${g1 - g0}`);
  await warte(1500); await zu(); await G(() => { window.__iw.rakete.R.tempo = 70; });
  // ---------- Wunsch gratis mit Stern ----------
  // Sterne kurz wegräumen: seit Bauauftrag 7 fängt der grössere Magnet sonst während des Schritts einen Stern (+1 Wunsch, +100)
  await G(() => { const r = window.__iw.rakete; r.__sterne = r.sterneListe; r.sterneListe = []; });
  await G(() => window.__iw.wunsch()); await warte(400);
  const wg = await G(async () => { const g = window.__iw, v = g.stand.geld, fw = g.stand.freiWuensche; document.querySelector('.bild-knopf')?.click(); await new Promise(r => setTimeout(r, 300));
    const b = [...document.querySelectorAll('#panel-inhalt button')].find(x => /⭐/.test(x.textContent)); const text = b?.textContent; b?.click(); await new Promise(r => setTimeout(r, 300)); return { text, geldGleich: g.stand.geld === v, fw0: fw, fw1: g.stand.freiWuensche }; });
  await G(() => { const r = window.__iw.rakete; r.sterneListe = r.__sterne; });
  ok('Wunsch mit Stern ist gratis', wg.text && wg.geldGleich && wg.fw1 === wg.fw0 - 1, JSON.stringify(wg));
  await zu();
  // ---------- Landen beim Haus ----------
  await G(() => document.getElementById('rk-landen').click()); await warte(2500); await p.screenshot({ path: `${out}/b6-landung.png` }); for (let i = 0; i < 60 && await G(() => window.__iw.rakete.aktiv); i++) await warte(500);
  const la = await G(() => { const g = window.__iw, h = g.meinHaus(); return { aktiv: g.rakete.aktiv, d: Math.round(Math.hypot(g.p.x - h.x, g.p.z - h.z)), fig: g.fig.group.visible, hud: getComputedStyle(document.getElementById('oben-rechts')).display !== 'none' }; });
  ok('Landen: zurück beim eigenen Haus, Spiel normal', !la.aktiv && la.d < 50 && la.fig && la.hud, JSON.stringify(la));
  // ---------- Buchstaben-Ballone über der Stadt ----------
  await G(() => window.__iw.ballone.neu()); await warte(1200);
  const bw = await G(() => { const w = window.__iw.ballone.w; return { aktiv: w.aktiv, n: w.liste.length, hoch: Math.min(...w.liste.map(s => s.position.y)), wort: w.runde?.item.t }; });
  ok('Buchstaben-Ballone über der Stadt (nur mit Springen erreichbar)', bw.aktiv && bw.n >= 2 && bw.hoch >= 3, JSON.stringify(bw));
  await G(() => { const g = window.__iw, s = g.ballone.w.liste[0]; const L = g.ballone.w.liste, cx = L.reduce((a, x) => a + x.position.x, 0) / L.length, cz = L.reduce((a, x) => a + x.position.z, 0) / L.length;
    let best = null; for (let a = 0; a < 6.28 && !best; a += 0.3) for (const r of [9, 12, 15]) { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; let frei = true; for (let d = 1; d < r - 2; d++) if (!g.stadt.frei(cx + Math.cos(a) * d, cz + Math.sin(a) * d)) frei = false; for (let d = 0; d < 8; d++) if (!g.stadt.frei(x + Math.cos(a) * d, z + Math.sin(a) * d)) frei = false; if (frei) { best = { x, z }; break; } }
    best ||= g.freierPlatz(cx + 9, cz); g.p.x = best.x; g.p.z = best.z; g.p.rot = g.kam.yaw = Math.atan2(cx - best.x, cz - best.z); g.kam.pitch = 0.1; g.kam.dist = 9; }); await warte(2500);
  await p.screenshot({ path: `${out}/b6-buchstaben-ballone.png` });
  const ohne = await G(async () => { const g = window.__iw, s = g.ballone.w.liste[0]; g.p.x = s.position.x; g.p.z = s.position.z; g.p.y = 0; await new Promise(r => setTimeout(r, 300)); return g.ballone.w.runde.pos; });
  ok('Am Boden stehend wird kein Ballon gefangen', ohne === 0, 'pos ' + ohne);
  const sprung = await G(() => { const g = window.__iw; return g.CFG.bewegung.sprungHoehe + 1.2; });
  ok('Sprunghöhe reicht bis zu den Ballonen', sprung > 4.6, 'Kopf bei ' + sprung + ' m');
  // im Test-Browser (1 Bild/s) dauert ein Sprung zu lange: Spieler auf Sprunghöhe halten
  await G(async () => { const g = window.__iw, w = g.ballone.w; for (const s of w.liste) { const n = w.runde.pos; for (let i = 0; i < 40 && w.runde.pos === n; i++) { g.p.x = s.position.x; g.p.z = s.position.z; g.p.y = s.position.y - 1.2; g.p.vy = 0; await new Promise(r => setTimeout(r, 150)); } } g.p.y = 0; });
  await warte(1500);
  const bs = await G(() => ({ fertig: window.__iw.ballone.w.runde?.fertig, panel: !document.getElementById('panel').hidden }));
  ok('Hochspringen sammelt die Ballone in Reihenfolge', bs.fertig && bs.panel, JSON.stringify(bs));
  const g2 = await G(() => window.__iw.stand.geld);
  await G(w => { window.__hoeren = w; [...document.querySelectorAll('#panel-inhalt button')].find(x => x.classList.contains('gross-mic'))?.click(); }, bw.wort);
  for (let i = 0; i < 24 && (await G(() => window.__iw.stand.geld)) === g2; i++) await warte(250);
  const g3 = await G(() => window.__iw.stand.geld); ok('Ballon-Wort gesagt → Geld', g3 > g2, `+${g3 - g2}`);
  await zu();
  const fStadt = await fps(G); ok('Info: Bilder pro Sekunde in der Stadt (Test-Browser ohne Grafikkarte)', true, fStadt + ' fps');
  ok('Keine Fehler (Ryan)', !R.errs.length, R.errs.slice(0, 3).join(' | '));

  // ---------- Gast: Rakete kostet 1'000'000 im Autohaus ----------
  const Gs = await seite(b, 'gast1');
  const g0s = await Gs.G(() => ({ hat: window.__iw.rakete.besitzt(), da: !!window.__iw.rakete.basis }));
  ok('Gast hat am Anfang keine Rakete', !g0s.hat && !g0s.da, JSON.stringify(g0s));
  const kauf = await Gs.G(() => { const g = window.__iw, a = g.CFG.laeden.laeden.find(l => l.id === 'autohaus').artikel.find(x => x.typ === 'rakete'); g.stand.geld = 1500000; g.kaufen(a, 0); return { preis: a.preis, geld: g.stand.geld, hat: g.rakete.besitzt(), da: !!g.rakete.basis }; });
  ok("Gast kauft die Rakete im Autohaus für 1'000'000", kauf.preis === 1000000 && kauf.geld === 500000 && kauf.hat && kauf.da, JSON.stringify(kauf));
  const wu = await Gs.G(async () => { const W = await import('/src/wish.js'); const r = W.erkenne('ich wünsche mir eine rakete', window.__iw.CFG.wuensche, 'de'); return r?.ding.typ; });
  ok('Rakete auch als Wunsch', wu === 'rakete', wu);
  ok('Keine Fehler (Gast)', !Gs.errs.length, Gs.errs.slice(0, 3).join(' | '));

  await b.close();
  console.log(`\nBauauftrag 6 Teil A – ${geraet} – ${sprache}\n` + ergebnisse.join('\n')); console.log(fehler ? `\n${fehler} Fehler` : '\nAlles grün'); process.exit(fehler ? 1 : 0);
})();

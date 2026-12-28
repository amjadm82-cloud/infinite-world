// Test 12.1: «braune Box» (nie eingeschlossen, Höhle/Flughafen nie auf der Figur oder an Türen) + Kamera drinnen
// (in jedem Gebäude und in der Höhle: Figur immer sichtbar – nichts Undurchsichtiges zwischen Kamera und Figur) + GPS drinnen. Mit Screenshots.
const { chromium, devices } = require('playwright');
const { bedienen } = require('./smoke.cjs');
const geraet = process.argv[2] || 'Galaxy Tab S4 landscape', out = process.argv[3] || '.', prof = process.argv[4] || 'ryan';
let fehler = 0; const ok = (n, b, i = '') => { console.log(`${b ? '✅' : '❌'} ${n}${i ? ' – ' + i : ''}`); if (!b) fehler++; };
const warte = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  process.on('unhandledRejection', e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(1); });
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices[geraet], serviceWorkers: 'block' }); await bedienen(ctx); const errs = [];
  await ctx.addInitScript(() => { localStorage.setItem('iw-einstellungen', JSON.stringify({ zusammen: false, sprache: 'de', arabisch: true, grafik: 'schnell' })); HTMLMediaElement.prototype.play = function () { setTimeout(() => this.onended?.(), 50); return Promise.resolve(); }; speechSynthesis.speak = u => setTimeout(() => u.onend?.(), 30); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.goto(`https://iw.test/?p=${prof}`); await p.waitForSelector('#start-knopf:not([hidden])', { timeout: 120000 });
  const G = (f, a) => p.evaluate(f, a); const bis = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await warte(300); } return false; };
  ok('Version 12.3 im Startbild', await bis(() => /Version 12\.3/.test(document.getElementById('version-text')?.textContent || ''), 8000));
  await p.screenshot({ path: out + '/v121-startbild.png' }).catch(() => {});
  await p.tap('#start-knopf'); await bis(() => !!window.__iw?.ba12Hoehle && !!window.__iw?.ba12Flughafen, 30000); await warte(2500); await G(() => { document.getElementById('panel-zu')?.click(); });
  // ---------- braune Box ----------
  const box = await G(() => { const g = window.__iw, H = g.ba12Hoehle, F = g.ba12Flughafen, fr = (x, z) => g.stadt.frei(x, z);
    const rund = [0, 1, 2, 3, 4, 5, 6, 7].filter(k => fr(g.p.x + Math.cos(k * 0.785) * 1.5, g.p.z + Math.sin(k * 0.785) * 1.5)).length;
    const minOrt = Math.min(...g.orte.map(o => Math.min(Math.hypot(o.x - H.x, o.z - H.z), Math.hypot(o.x - F.x, o.z - F.z))));
    return { frei: fr(g.p.x, g.p.z), rund, dH: Math.hypot(g.p.x - H.x, g.p.z - H.z), dF: Math.hypot(g.p.x - F.x, g.p.z - F.z), minOrt, wo: g.wo }; });
  ok('Braune Box: Figur steht frei (rundherum Platz) und nicht im Fels-Hügel', box.frei && box.rund >= 6 && box.dH > 12, JSON.stringify(box));
  ok('Höhle und Flughafen stehen nie auf der Figur oder auf Türen/Läden', box.dF > 25 && box.minOrt > 10, JSON.stringify(box));
  const bef2 = await G(async () => { const m = await import('./src/ba12.js'); const g = window.__iw, H = g.ba12Hoehle; g.p.x = H.x; g.p.z = H.z; const drin = !g.stadt.frei(g.p.x, g.p.z); const r = drin && m.befreien(g); return { r, frei: g.stadt.frei(g.p.x, g.p.z) }; });
  ok('Steckt die Figur doch einmal fest (z. B. im Fels), wird sie automatisch befreit', bef2.r && bef2.frei, JSON.stringify(bef2));
  await G(() => { const g = window.__iw; g.kameraUpdate(1); }); await warte(800); await p.screenshot({ path: out + '/v121-start.png' }).catch(() => {});
  // ---------- Kamera drinnen: in jedem Gebäude + Höhle ----------
  // ---------- Kamera drinnen (Abnahme Amjad): JEDES Gebäude + Höhle; Mitte, Wände, Ecken, Eingang; 8 Richtungen + Laufen ----------
  const SCHRITT = geraet.startsWith('Galaxy') ? 1.7 : 2.4;
  await G(async () => { window.__T3 = await import('./vendor/three.module.min.js'); });
  // Figurgrösse draussen (Pixel) als Massstab
  const gross = () => G(() => { const g = window.__iw, T = window.__T3; g.kamera.updateMatrixWorld(); const b = new T.Box3().setFromObject(g.fig.group); const c = g.renderer.domElement.getBoundingClientRect();
    const o = new T.Vector3(g.p.x, 1.85, g.p.z).project(g.kamera), u = new T.Vector3(g.p.x, 0.02, g.p.z).project(g.kamera); return Math.abs(o.y - u.y) / 2 * c.height; });
  for (let i = 0; i < 20; i++) await G(() => window.__iw.kameraUpdate(0.05));
  const draussen = await gross(); console.log('ℹ️ Figur draussen:', Math.round(draussen), 'px');
  const raum = async (name) => G(([name, SCHRITT]) => { const g = window.__iw, i = g.innen, T = window.__T3; let minW = 9, maxW = -9, sumD = 0, n = 0, blind = 0, weit = 0, maxD = 0, minD = 99, ausBild = 0, wand = 0, minPx = 1e9; const fehl = [];
    const c0 = g.renderer.domElement.getBoundingClientRect();
    const px = () => { i.scene.updateMatrixWorld(); const MW = i.scene.matrixWorld; const o = new T.Vector3(g.p.x, 1.85, g.p.z).applyMatrix4(MW).project(g.kamera), u = new T.Vector3(g.p.x, 0.02, g.p.z).applyMatrix4(MW).project(g.kamera); return Math.abs(o.y - u.y) / 2 * c0.height; };
    const pruef = (x, z, wo) => { g.kamera.updateMatrixWorld(); i.scene.updateMatrixWorld(); const MW = i.scene.matrixWorld, MI = MW.clone().invert(); const W_ = v => v.applyMatrix4(MW); if (g.innen) g.innen._b12T = 0; g.ba12KameraDurchsicht(); n++; const c = g.kamera.position.clone(), cL = c.clone().applyMatrix4(MI); const d = Math.hypot(cL.x - x, cL.y - 1.0, cL.z - z); maxD = Math.max(maxD, d); minD = Math.min(minD, d);
      const winkel = Math.atan2(cL.y - 0.95, Math.hypot(cL.x - x, cL.z - z)); minW = Math.min(minW, winkel); maxW = Math.max(maxW, winkel); sumD += d;
      if (d > 4.3 || d < 2.1 || winkel < 0.28 || winkel > 0.95) { weit++; if (fehl.length < 4) fehl.push(`abstand ${d.toFixed(2)} winkel ${(winkel * 57.3).toFixed(0)}° @${wo} ${x.toFixed(1)},${z.toFixed(1)}`); }
      // ganze Figur im Bild (Kopf bis Füsse), ungefähr in der Mitte
      { const o = W_(new T.Vector3(x, 1.85, z)).project(g.kamera), u = W_(new T.Vector3(x, 0.02, z)).project(g.kamera), m = W_(new T.Vector3(x, 1, z)).project(g.kamera);
        if (o.y > 0.8 || u.y < -0.98 || o.y < -1 || u.y > 1 || Math.abs(m.x) > 0.75 || o.z > 1 || u.z > 1)   /* Kopf unterhalb der Knopfleiste */ { ausBild++; if (fehl.length < 4) fehl.push(`nicht ganz im Bild @${wo} ${x.toFixed(1)},${z.toFixed(1)} o=${o.y.toFixed(2)} u=${u.y.toFixed(2)} m=${m.x.toFixed(2)}`); } }
      // Kamera nie in/hinter einer Wand
      { const W = i.W / 2, D = i.D / 2; let inWand = Math.abs(cL.x) > W - 0.05 || Math.abs(cL.z) > D - 0.05; const fp = W_(new T.Vector3(x, 1.0, z)); for (const bw of g.kamWaende()) if (bw.containsPoint(c) && !bw.containsPoint(fp)) inWand = true; if (inWand) { wand++; if (fehl.length < 4) fehl.push(`kamera in wand @${wo} ${x.toFixed(1)},${z.toFixed(1)}`); } }
      { const q = px(); if (q < minPx) { minPx = q; window.__minPxAt = `${wo} ${x.toFixed(1)},${z.toFixed(1)} rot=${g.p.rot.toFixed(2)} pt=${g.ba12KamInfo?.pt?.toFixed(2)} passt=${g.ba12KamInfo?.passt} platz=${g.ba12KamInfo?.platz?.toFixed(2)}`; } }
      for (const h of [1.7, 1.45, 1.2, 1.0, 0.8]) { const kopf = W_(new T.Vector3(x, h, z)), dir = kopf.clone().sub(c), len = dir.length(); dir.normalize(); const rc = new T.Raycaster(c, dir, 0.02, len - 0.1); rc.camera = g.kamera;
        const tr = rc.intersectObjects(i.scene.children, true).filter(t => { let o = t.object; while (o) { if (o === g.fig.group) return false; o = o.parent; } const m = Array.isArray(t.object.material) ? t.object.material[0] : t.object.material; return t.object.visible && !(m?.transparent && m.opacity < 0.5) && !t.object.isPoints && !t.object.isSprite && t.object.type !== 'Line'; });
        if (tr.length) { blind++; if (fehl.length < 4) fehl.push(`verdeckt @${wo} ${x.toFixed(1)},${z.toFixed(1)} (${tr[0].object.geometry?.type} liste=${g.ba12Verdecker().includes(tr[0].object)} glas=${g.ba12Glas.has(tr[0].object)} h=${h} y=${tr[0].point.y.toFixed(2)} cam=${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)} ud=${Object.keys(tr[0].object.userData)})`); break; } } };
    const stelle = (x, z, rot) => { g.p.x = x; g.p.z = z; g.p.y = 0; g.p.rot = rot; g.kam.yaw = rot; g.fig.group.position.set(x, 0, z); g.fig.group.rotation.y = rot; };
    // Raster über den ganzen Raum (Mitte, Wände, Ecken), 8 Richtungen
    for (let x = -i.W / 2 + 0.7; x <= i.W / 2 - 0.7; x += SCHRITT) for (let z = -i.D / 2 + 0.7; z <= i.D / 2 - 0.7; z += SCHRITT) { if (!i.frei(x, z)) continue;
      for (let a = 0; a < 8; a++) { stelle(x, z, a * Math.PI / 4); g.kameraUpdate(1); pruef(x, z, 'raster'); } }
    // Ecken und Eingang genau
    for (const [x, z, w] of [[-i.W / 2 + 0.6, -i.D / 2 + 0.6, 'ecke'], [i.W / 2 - 0.6, -i.D / 2 + 0.6, 'ecke'], [-i.W / 2 + 0.6, i.D / 2 - 1.2, 'ecke'], [i.W / 2 - 0.6, i.D / 2 - 1.2, 'ecke'], [0, i.D / 2 - 0.9, 'eingang'], [i.start?.x || 0, i.start?.z ?? i.D / 2 - 2, 'eingang']]) {
      if (!i.frei(x, z)) continue; for (let a = 0; a < 8; a++) { stelle(x, z, a * Math.PI / 4); g.kameraUpdate(1); pruef(x, z, w); } }
    // Laufen und Drehen (weiche Kamera, kleine Schritte) quer durch den Raum
    stelle(0, i.D / 2 - 1.5, Math.PI); g.kameraUpdate(1);
    for (let k = 0; k < 160; k++) { const r = Math.PI + Math.sin(k / 15) * 1.6; const nx = g.p.x + Math.sin(r) * 0.12, nz = g.p.z + Math.cos(r) * 0.12; if (i.frei(nx, nz)) { g.p.x = nx; g.p.z = nz; } g.p.rot = r; g.fig.group.position.set(g.p.x, 0, g.p.z); g.eingabe.y = 1; g.kameraUpdate(0.05); if (k % 4 === 0) pruef(g.p.x, g.p.z, 'laufen'); }
    g.eingabe.y = 0; return { mittelD: +(sumD / Math.max(1, n)).toFixed(2), winkel: `${(minW * 57.3).toFixed(0)}–${(maxW * 57.3).toFixed(0)}°`, minPxAt: window.__minPxAt, name, n, blind, weit, ausBild, wand, maxD: +maxD.toFixed(2), minD: +minD.toFixed(2), minPx: Math.round(minPx), fehl }; }, [name, SCHRITT]);
  const bilder = async (kurz) => { for (const [w, f] of [['mitte', i => [0, 0]], ['wand', i => [-i.W / 2 + 0.7, 0]], ['ecke', i => [-i.W / 2 + 0.7, -i.D / 2 + 0.7]]]) {
      await G(([w, fs]) => { const g = window.__iw, i = g.innen; const f = new Function('i', 'return (' + fs + ')(i)'); let [x, z] = f(i); if (!i.frei(x, z)) { for (let r = 0.3; r < 4; r += 0.3) { if (i.frei(x + r, z + r * 0.5)) { x += r; z += r * 0.5; break; } } }
        g.p.x = x; g.p.z = z; g.p.rot = w === 'mitte' ? Math.PI : w === 'wand' ? -Math.PI / 2 : -Math.PI * 0.75; g.kam.yaw = g.p.rot + (w === 'mitte' ? 0 : Math.PI); g.fig.group.position.set(x, 0, z); g.fig.group.rotation.y = g.p.rot; for (let k = 0; k < 15; k++) g.kameraUpdate(0.05); }, [w, f.toString()]);
      await warte(700); await p.screenshot({ path: `${out}/v121-${kurz}-${w}.png` }).catch(() => {}); } };
  const ergebnisse = [];
  const pruefen = async (name, kurz, rein, arg) => { if (process.env.NUR && !new RegExp(process.env.NUR).test(name)) return; await G(() => document.getElementById('panel-zu')?.click()); const r0 = await G(rein, arg); await warte(300); await G(() => document.getElementById('panel-zu')?.click()); await warte(1200); if (!(await G(() => window.__iw.wo === 'innen'))) { console.log('ℹ️ nicht betretbar:', name, r0 || ''); return; }
    const r = await raum(name); ergebnisse.push(r);
    ok(`Kamera «${name}»: ${r.n} Stellungen (Mitte/Wand/Ecke/Eingang/Laufen) – ganze Figur im Bild und frei sichtbar, Abstand ${r.minD}–${r.maxD} m (Mittel ${r.mittelD} m), Blickwinkel ${r.winkel}, nie in der Wand, Figur ≥ draussen (${r.minPx}/${Math.round(draussen)} px)`, r.blind === 0 && r.weit === 0 && r.ausBild === 0 && r.wand === 0 && r.minPx >= draussen * 0.8 && r.mittelD >= 3.0, JSON.stringify(r.fehl) + ' kleinste Figur: ' + r.minPxAt);
    if (kurz) await bilder(kurz); await G(() => { const g = window.__iw; if (g.stand.gefaengnis) g.gefaengnisFrei(); if (g.wo === 'innen') g.raus(); document.getElementById('panel-zu')?.click(); }); await warte(500); };
  const stufen = await G(() => window.__iw.CFG.laeden.eigenesHaus.stufen.length);
  for (let st = 0; st < stufen; st++) await pruefen(st === stufen - 1 ? `Eigenes Haus Stufe ${st + 1} (Palast)` : `Eigenes Haus Stufe ${st + 1}`, st === 0 ? 'ryans-haus' : st === stufen - 1 ? 'palast' : null, `(() => { const g = window.__iw; g.stand.hausStufe = ${st}; g.hausBauen?.(); const h = g.meinHaus(); g.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); })()`);
  await pruefen('Adams Haus', 'adams-haus', () => { const g = window.__iw, s = g.CFG.spieler.spieler.find(x => x.id !== g.sp.id); const fh = g.freundHaus(s); g.betreten({ id: 'haus_' + s.id, freund: s, ...fh, def: { name: {}, icon: '🏠' } }); return s.id; });
  const anz = await G(() => window.__iw.orte.filter(o => !o.def.versteckt).length);
  for (let k = 0; k < anz; k++) { const nm = await G((k) => { const o = window.__iw.orte.filter(o => !o.def.versteckt)[k]; return o.def.name?.de || o.id; }, k); const kurz = { Bank: 'bank', Polizei: 'polizei', Polizeiwache: 'polizei' }[nm] || null;
    await pruefen(nm, kurz, (k) => { const g = window.__iw, o = g.orte.filter(o => !o.def.versteckt)[k]; g.betreten(o); }, k); }
  await pruefen('Gefängnis (Zelle)', 'gefaengnis', () => { const g = window.__iw; g.insGefaengnis({ art: 'test' }, 60000); });
  await pruefen('Diamanten-Höhle', 'hoehle', () => window.__iw.ba12HoehleRein());
  require('fs').writeFileSync(out + '/v121-kamera.json', JSON.stringify({ geraet, draussen, ergebnisse }, null, 1));
  ok('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n' + (fehler ? `❌ ${fehler} Fehler` : '✅ alles gut')); await b.close(); process.exit(fehler ? 1 : 0);
})();

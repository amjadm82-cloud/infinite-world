// Bauauftrag 9 (24.12.2026) – Ryans Wünsche, von Papa freigegeben.
// Grundregeln: keine Waffen (auch keine Schwerter/Pfeile), kein Schlagen, niemand wird verletzt, nichts Gruseliges, keine echten Marken/Personen,
// niemand Unschuldiges ins Gefängnis, kein Beschuldigen anderer, kein Fesseln. Superkräfte nur auf Ryans und Adams iPad (istRA).
// 1) Aura + Power-Kleidung + Zauberbrille  2) Superkräfte: Super-Licht, Einfrieren, Zauberhände (nur Gegenstände), Welt-Reset
// 3) Zwei Bodyguards pro Kind  4) Boss der Welt + Hacker-Rakete mit 3 Knöpfen  5) Polizei klopft und findet selbst die Wahrheit
// 6) Rathaus mit Bürgermeister und Wette  7) Boden abbauen (Bug behoben) mit Verwarnung / schwarzem Haus  9) Welt-Reset für alle Mitspieler
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sprichRolle } from './sound.js';
import { figur, mat } from './models.js';
import { hoere, kannHoeren } from './ki.js';
import { outfitAnwenden } from './atelier8.js';
import { schildTextur } from './textures.js';
import { Innenraum } from './interiors.js';
import { t9 } from './texte9.js';

const FARBE = { ryan: { a: '#ffd23f', b: '#ffffff', glanz: '#fff3b0' }, adam: { a: '#2f80ed', b: '#ffffff', glanz: '#cfe6ff' } };
const POL = { pitch: 1.0, rate: 1.0 }, BM = { pitch: 0.75, rate: 0.95 };
const wort = l => new RegExp(`(^|[^\\p{L}])(${l})`, 'iu');
const W_JA = wort('ja|jaa|yes|yeah|okay|ok|klar|los|نعم|ايوه|أيوه'), W_NEIN = wort('nein|nee|no|nope|لا');
const W_ICH = wort('ich war|ich wars|war ich|it was me|i did|أنا فعلت|انا فعلت|أنا'), W_NICHTS = wort('weiss nicht|weiß nicht|nichts|keine ahnung|don.t know|nothing|لا أعرف|ما بعرف');
const G_CMD = [['folgen', wort('folg|komm|follow|come|اتبع|تعال')], ['tanzen', wort('tanz|dance|ارقص|رقص')], ['jubeln', wort('jubel|cheer|klatsch|hurra|هلل|صفق')], ['tragen', wort('trag|carry|lift|احمل')], ['warten', wort('wart|bleib|stopp|stop|wait|stay|انتظر|قف')]];
const B_CMD = [['tanzen', wort('tanz|dance|ارقص|رقص')], ['jubeln', wort('jubel|cheer|klatsch|هلل|صفق')], ['weiter', wort('weiter|geht|walk|go on|تابع|امش')]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const glow = (() => { let tx; return () => { if (tx) return tx; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); tx = new THREE.CanvasTexture(c); return tx; }; })();
function emojiSprite(e, gr = 0.8) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '96px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(gr, gr, 1); return s; }
function glaenzend(group, farbe) { group.traverse(o => { if (o.isMesh && o.material && !o.userData.ba9ok) { const m = o.material.clone(); if (farbe && m.color && m.color.getHSL({}).l > 0.15 && !o.userData.haut) { } m.metalness = Math.max(m.metalness || 0, 0.55); m.roughness = Math.min(m.roughness ?? 1, 0.28); o.material = m; o.userData.ba9ok = true; } }); }

export function ba9Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  CFG.ba9 = Object.assign({ frierSek: 5, lichtRadius: 26, guardTempo: 5.5, resetCountdown: 10, rathausPreis: 1000, wette: 100 }, CFG.ba9 || {});
  P.ba9Farbe = function () { return FARBE[this.sp?.id] || null; };
  P.ba9Darf = function () { return !!this.istRA?.() && !!FARBE[this.sp?.id]; };
  P.ba9Szene = function () { return this.wo === 'innen' ? this.innen?.scene : this.welt; };

  // ================= 1) AURA, POWER-KLEIDUNG, ZAUBERBRILLE =================
  P.ba9Aura = function () {
    const F = this.ba9Farbe(); if (!F || !this.ba9Darf() || this.ba9AuraObj) return;
    const g = new THREE.Group(); g.name = 'ba9-aura';
    const s1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: F.a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); s1.scale.set(1.9, 2.6, 1); s1.position.y = 0.95; g.add(s1);
    const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: F.b, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); s2.scale.set(1.2, 1.9, 1); s2.position.y = 0.95; g.add(s2);
    const n = 26, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pos[i * 3] = Math.cos(a) * 0.65; pos[i * 3 + 1] = 0.2 + (i % 7) * 0.26; pos[i * 3 + 2] = Math.sin(a) * 0.65; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: F.glanz, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(pts);
    this.fig.group.add(g); this.ba9AuraObj = { g, s1, s2, pts };
    // Power-Kleidung (kein Superhelden-Kostüm): glänzende Jacke in der eigenen Farbe mit weissen Streifen, weisse Hose, Zauberbrille
    if (!this.stand.kleider?.atelier && this.stand.ba9?.power !== false) this.ba9Power();
  };
  P.ba9Power = function () {
    const F = this.ba9Farbe(); if (!F) return;
    outfitAnwenden(this.fig, { shirt: F.a, muster: 'streifen', musterFarbe: F.b, druck: '⚡', hose: '#f4f6f8', schuhe: F.a, hut: 'kein', hutFarbe: F.b, brille: 'stern', brilleFarbe: F.a });
    glaenzend(this.fig.group); this.ba9PowerAn = true;
  };
  P.ba9AuraUpdate = function (dt) {
    const A = this.ba9AuraObj; if (!A) return; const t = (this.ba9T = (this.ba9T || 0) + dt);
    A.pts.rotation.y = t * 1.6; A.s1.material.opacity = 0.45 + Math.sin(t * 3) * 0.12; A.g.visible = !this.imAuto && !this.figUnsichtbar && this.fig.group.visible;
  };

  // ================= 2) SUPERKRÄFTE =================
  P.ba9KraftLeiste = function () {
    if (!this.ba9Darf() || $('ba9-leiste')) return;
    const F = this.ba9Farbe();
    const k = (id, txt, f) => { const b = el('button', { class: 'ba9-k', id, onclick: e => { e.stopPropagation(); SFX.klick?.(); f(); } }, txt); return b; };
    const zu = el('div', { class: 'ba9-mehr', id: 'ba9-mehr', hidden: '' },
      k('ba9-licht', '✨ ' + t9('licht'), () => this.ba9SuperLicht()), k('ba9-frieren', '🧊 ' + t9('frieren'), () => this.ba9Einfrieren()), k('ba9-zauber', '🪄 ' + t9('zauber'), () => this.ba9Zauberhaende()),
      k('ba9-guards', '🕴️ ' + t9('guards'), () => this.ba9GuardPanel()), k('ba9-boss', '👑 ' + t9('boss'), () => this.ba9BossPanel()),
      k('ba9-graben', '⛏️ ' + t9('abbauen'), () => this.ba9Graben()), k('ba9-boden', '🔄 ' + t9('zuruecksetzen'), () => this.ba9BodenReset()), k('ba9-reset', '⏪ ' + t9('reset'), () => this.ba9ResetPanel()));
    const haupt = el('button', { class: 'ba9-haupt', id: 'ba9-kraft', style: `background:linear-gradient(135deg,${F.a},${F.b})`, onclick: e => { e.stopPropagation(); zu.hidden = !zu.hidden; } }, '⚡');
    $('hud').append(el('div', { class: 'ba9-leiste', id: 'ba9-leiste' }, haupt, zu));
  };
  // Super-Licht: grosser goldener Glitzer-Blitz, alle in der Nähe staunen und lachen
  P.ba9SuperLicht = function (still) {
    if (!this.ba9Darf()) return 0; const F = this.ba9Farbe(), sc = this.ba9Szene(); if (!sc) return 0;
    const blitz = el('div', { class: 'ba9-blitz', style: `--f:${F.a}` }); document.body.append(blitz); setTimeout(() => blitz.remove(), 1400);
    const ort = new THREE.Vector3(this.p.x, this.p.y + 1.4, this.p.z);
    const L = new THREE.PointLight(F.a, 30, 30); L.position.copy(ort); sc.add(L);
    const n = 160, p = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { p.set([ort.x, ort.y, ort.z], i * 3); const a = Math.random() * 6.28, b = Math.random() * 3.14, s = 4 + Math.random() * 6; v.push(Math.cos(a) * Math.sin(b) * s, Math.cos(b) * s + 2, Math.sin(a) * Math.sin(b) * s); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: F.glanz, size: 0.22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(pts);
    this.ba9Effekte = (this.ba9Effekte || []).concat([{ t: 0, dauer: 1.6, f: (dt, tt) => { const a = geo.attributes.position; for (let i = 0; i < n; i++) a.setXYZ(i, a.getX(i) + v[i * 3] * dt, a.getY(i) + (v[i * 3 + 1] -= 6 * dt) * dt, a.getZ(i) + v[i * 3 + 2] * dt); a.needsUpdate = true; pts.material.opacity = 1 - tt / 1.6; L.intensity = 30 * (1 - tt / 1.6); }, ende: () => { sc.remove(pts); sc.remove(L); geo.dispose(); } }]);
    SFX.wunsch?.(); this.ba9LichtZahl = (this.ba9LichtZahl || 0) + 1;
    // Leute staunen und lachen
    let k = 0; for (const f of this.ba9Leute(CFG.ba9.lichtRadius)) { this.ba9Reaktion(f, k % 2 ? 'haha' : 'wow', 3); k++; }
    if (!still) sprechblase('✨ ' + t9('staunen'), 2800);
    this.ba9NachLicht?.(); return k;
  };
  // alle Figuren in der Nähe (Passanten draussen, Figuren drinnen) – nur Menschen-Figuren, nie das eigene Kind
  P.ba9Leute = function (r) {
    const L = [], me = new THREE.Vector3(this.p.x, 0, this.p.z);
    if (this.wo === 'welt') for (const n of this.npc || []) { if (n.auto || !n.fig || !n.obj.visible) continue; if (n.obj.position.distanceTo(me) < r) L.push({ n, fig: n.fig, obj: n.obj }); }
    else for (const f of [...(this.innen?.figuren || []), ...(this.ba9InnenLeute || [])]) { const o = f.group || f.obj; if (o?.parent && o.position.distanceTo(me) < r) L.push({ fig: f.fig || f, obj: o }); }
    return L;
  };
  P.ba9Reaktion = function (x, art, sek) {
    const o = x.obj; if (!o) return; if (x.n) x.n.pause = Math.max(x.n.pause || 0, sek);
    const s = emojiSprite(art === 'haha' ? '😂' : art === 'tanzen' ? '🎵' : art === 'jubeln' ? '🙌' : '🤩', 0.7); s.position.y = 2.3; o.add(s);
    (this.ba9Reakt ||= []).push({ x, art, bis: this.zeit + sek, s, y0: o.position.y, rot0: o.rotation.y });
  };
  P.ba9ReaktUpdate = function (dt) {
    const L = this.ba9Reakt; if (!L?.length) return;
    for (let i = L.length - 1; i >= 0; i--) { const r = L[i], o = r.x.obj, f = r.x.fig, t = this.zeit;
      if (t > r.bis || !o.parent) { o.remove(r.s); r.s.material.map?.dispose(); r.s.material.dispose(); o.position.y = r.y0; if (r.art === 'tanzen') o.rotation.y = r.rot0; L.splice(i, 1); continue; }
      if (r.art === 'tanzen') { o.rotation.y += dt * 4; o.position.y = r.y0 + Math.abs(Math.sin(t * 7)) * 0.15; f?.winken?.(t); }
      else { o.position.y = r.y0 + Math.abs(Math.sin(t * 9)) * 0.3; f?.winken?.(t); } }
  };
  // Einfrieren: nächste Figur ist kurz eingefroren (Eis-Würfel), taut lachend wieder auf
  P.ba9Einfrieren = function (ziel) {
    if (!this.ba9Darf()) return null; const x = ziel || this.ba9Leute(12).sort((a, b) => a.obj.position.distanceToSquared(this.fig.group.position) - b.obj.position.distanceToSquared(this.fig.group.position))[0];
    if (!x) { sprechblase('🧊 ' + t9('niemand_nah'), 2200); return null; }
    if (x.obj.userData.ba9eis) return x; const sek = CFG.ba9.frierSek;
    const eis = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 1.0), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1 })); eis.position.y = 1.0; x.obj.add(eis); x.obj.userData.ba9eis = eis;
    if (x.n) x.n.pause = Math.max(x.n.pause || 0, sek + 2.5); x.obj.userData.ba9frierBis = this.zeit + sek; SFX.bums?.();
    sprechblase('🧊 ' + t9('eingefroren', { x: x.name || '🙂' }), 2400); this.ba9FrierZahl = (this.ba9FrierZahl || 0) + 1;
    (this.ba9Eis ||= []).push(x); setTimeout(() => this.ba9Auftauen(x), sek * 1000); return x;
  };
  P.ba9Auftauen = function (x) { const eis = x.obj.userData.ba9eis; if (!eis) return; x.obj.remove(eis); eis.geometry.dispose(); x.obj.userData.ba9eis = null; this.ba9Eis = (this.ba9Eis || []).filter(y => y !== x); this.ba9Reaktion(x, 'haha', 2.5); if (!x.still) sprechblase('😂 ' + t9('taut'), 2400); };
  // Zauberhände: GEGENSTÄNDE verschwinden lassen (gebaute Blöcke, Wunsch-Dinge) – niemals Menschen
  P.ba9Zauberhaende = function () {
    if (!this.ba9Darf()) return null; const me = this.fig.group.position; let best = null, bd = 7;
    for (const d of this.adminDinge || []) { if (!d.gr?.parent || d.gr.parent !== this.ba9Szene()) continue; const w = new THREE.Vector3(); d.gr.getWorldPosition(w); const dd = Math.hypot(w.x - me.x, w.z - me.z); if (dd < bd) { bd = dd; best = { art: 'ding', d }; } }
    if (this.wo === 'welt') { const b = this.stand.w7?.bloecke || {}, BL = this.ba9Block || 1; for (const k of Object.keys(b)) { const [cx, cz] = k.split(',').map(Number); const dd = Math.hypot(cx * BL - me.x, cz * BL - me.z); if (dd < bd) { bd = dd; best = { art: 'block', k }; } } }
    if (!best) { sprechblase('🪄 ' + t9('nichts_zauber'), 2600); return null; }
    let pos;
    if (best.art === 'ding') { pos = new THREE.Vector3(); best.d.gr.getWorldPosition(pos); best.d.gr.parent.remove(best.d.gr); this.adminDinge = this.adminDinge.filter(x => x !== best.d); }
    else { const [cx, cz] = best.k.split(',').map(Number); pos = new THREE.Vector3(cx * (this.ba9Block || 1), 1, cz * (this.ba9Block || 1)); delete this.stand.w7.bloecke[best.k]; this.w7BloeckeZeichnen?.(); this.speichern?.(); }
    this.w7Funken?.(pos); SFX.wunsch?.(); sprechblase('🪄 ' + t9('weggezaubert', { x: best.art === 'ding' ? t9('ding') : t9('block') }), 2400); this.ba9ZauberZahl = (this.ba9ZauberZahl || 0) + 1; return best.art;
  };

  // ================= 3) ZWEI BODYGUARDS =================
  P.ba9GuardsBauen = function () {
    const F = this.ba9Farbe(); if (!F || !this.ba9Darf() || this.ba9Guards) return;
    this.ba9Guards = [F.a, F.b].map((farbe, i) => {
      const f = figur({ shirt: farbe, hose: farbe === '#ffffff' ? '#e9eef3' : farbe, haare: '#1a1a1a', haut: ['#c68642', '#e0ac84'][i], brille: true }); glaenzend(f.group);
      f.group.scale.setScalar(1.12); const schild = emojiSprite('🕴️', 0.45); schild.position.y = 2.35; f.group.add(schild);
      const seite = i ? 1 : -1; f.group.position.set(this.p.x + seite * 1.4, 0, this.p.z - 1.2); f.group.name = 'ba9-guard';
      return { f, seite, modus: 'folgen', id: 'g' + i };
    });
    this.ba9GuardsSzene();
  };
  P.ba9GuardsSzene = function () { const sc = this.ba9Szene(); if (!sc || !this.ba9Guards) return; for (const g of this.ba9Guards) { if (g.f.group.parent !== sc) { sc.add(g.f.group); g.f.group.position.set(this.p.x + g.seite * 1.4, 0, this.p.z - 1.2); } } };
  P.ba9GuardBefehl = function (m) {
    if (!this.ba9Guards) return false; for (const g of this.ba9Guards) { g.modus = m; g.t0 = this.zeit; if (m === 'warten') g.halt = g.f.group.position.clone(); }
    if (m !== 'tragen') this.ba9Getragen = false; else this.ba9Getragen = true;
    const s = t9('g_ok', { x: t9('g_wort_' + m) }); sprechblase('🕴️ ' + s, 2600); sprich(null, s); this.ba9GuardModus = m; return true;
  };
  P.ba9GuardUpdate = function (dt) {
    const G = this.ba9Guards; if (!G) return; const sc = this.ba9Szene();
    const zeigen = !this.imAuto && !this.rakete?.aktiv && !this.ba9ResetLauf; for (const g of G) g.f.group.visible = zeigen;
    if (!zeigen) return; if (G[0].f.group.parent !== sc) this.ba9GuardsSzene();
    const fx = Math.sin(this.p.rot), fz = Math.cos(this.p.rot), t = this.zeit;
    G.forEach((g, i) => { const o = g.f.group; let ziel = null, tempo = 0;
      if (g.modus === 'folgen' || g.modus === 'jubeln' || g.modus === 'tanzen') ziel = new THREE.Vector3(this.p.x - fx * 1.3 + fz * g.seite * 1.3, 0, this.p.z - fz * 1.3 - fx * g.seite * 1.3);
      if (g.modus === 'tragen') ziel = new THREE.Vector3(this.p.x + fz * g.seite * 0.45, 0, this.p.z - fx * g.seite * 0.45);
      if (g.modus === 'warten') ziel = g.halt;
      if (ziel) { const d = ziel.clone().sub(o.position); d.y = 0; const dist = d.length();
        if (dist > 25 && g.modus !== 'warten') { o.position.copy(ziel); }
        else if (dist > 0.25 && (g.modus !== 'jubeln' && g.modus !== 'tanzen' || dist > 2.5)) { tempo = Math.min(CFG.ba9.guardTempo * (dist > 4 ? 1.6 : 1), dist / Math.max(dt, 0.016)); o.position.addScaledVector(d.normalize(), tempo * dt); o.rotation.y = Math.atan2(d.x, d.z); }
        else if (g.modus === 'folgen' || g.modus === 'tragen') o.rotation.y = this.p.rot; }
      if (this.wo === 'innen' && this.innen) { const W = this.innen.W / 2 - 0.5, D = this.innen.D / 2 - 0.5; o.position.x = THREE.MathUtils.clamp(o.position.x, -W, W); o.position.z = THREE.MathUtils.clamp(o.position.z, -D, D); }
      g.f.update(dt, tempo, false); o.position.y = 0;
      if (g.modus === 'tanzen') { o.rotation.y += dt * 5; o.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.2; g.f.winken(t + i); }
      if (g.modus === 'jubeln') { o.position.y = Math.abs(Math.sin(t * 9 + i)) * 0.35; g.f.winken(t + i); }
    });
    // Tragen: das Kind sitzt oben auf den Schultern der beiden Bodyguards
    if (this.ba9Getragen && this.wo !== 'innen' || this.ba9Getragen && this.innen) { this.fig.group.position.y = Math.max(this.fig.group.position.y, 1.35); }
  };
  P.ba9GuardPanel = function () {
    if (!this.ba9Darf()) return; this.ba9GuardsBauen();
    const st = el('div', { class: 'info-zeile', id: 'ba9-g-status' }, '🕴️🕴️ ' + t9('g_sag'));
    const k = m => { const b = knopf(t9('g_' + m), () => { this.ba9GuardBefehl(m); st.textContent = '✅ ' + t9('g_ok', { x: t9('g_wort_' + m) }); }, m === 'folgen' ? 'gruen' : 'blau'); b.id = 'ba9-g-' + m; return b; };
    const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const s = await hoere(z => { st.textContent = '🗣️ ' + z; }, undefined, 3); mic.classList.remove('hoert'); this.ba9GuardSprache(s, st); }, 'rot gross-mic'); mic.id = 'ba9-g-mic';
    panel('🕴️ ' + t9('guards'), el('div', {}, st, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), ...['folgen', 'tanzen', 'jubeln', 'tragen', 'warten'].map(k))));
  };
  P.ba9GuardSprache = function (s, st) { const m = G_CMD.find(([, re]) => String(s || '').split('|').some(x => re.test(x)))?.[0]; if (m) { this.ba9GuardBefehl(m); if (st) st.textContent = '✅ ' + t9('g_ok', { x: t9('g_wort_' + m) }); return m; } if (st) st.textContent = '🤔 ' + t9('g_versteh'); return null; };

  // ================= 4) BOSS DER WELT =================
  P.ba9Befehl = function (m) {
    const leute = this.ba9Leute(22); for (const x of leute) { if (m === 'weiter') { if (x.n) x.n.pause = 0; continue; } this.ba9Reaktion(x, m, 6); }
    for (const g of this.ba9Guards || []) if (m !== 'weiter') { g.modus = m; }
    const s = t9('b_ok', { n: leute.length }); sprechblase('👑 ' + s, 2600); sprich(null, s); this.ba9BossZahl = (this.ba9BossZahl || 0) + 1; return leute.length;
  };
  P.ba9BossPanel = function () {
    if (!this.ba9Darf()) return;
    const st = el('div', { class: 'info-zeile', id: 'ba9-b-status' }, '👑 ' + t9('b_sag'));
    const k = (m, txt) => { const b = knopf(txt, () => { const n = this.ba9Befehl(m); st.textContent = '✅ ' + t9('b_ok', { n }); }, 'blau'); b.id = 'ba9-b-' + m; return b; };
    const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const s = await hoere(z => { st.textContent = '🗣️ ' + z; }, undefined, 3); mic.classList.remove('hoert'); const m = B_CMD.find(([, re]) => String(s || '').split('|').some(x => re.test(x)))?.[0]; if (m) { const n = this.ba9Befehl(m); st.textContent = '✅ ' + t9('b_ok', { n }); } else st.textContent = '🤔 ' + t9('b_sag'); }, 'rot gross-mic'); mic.id = 'ba9-b-mic';
    const rak = knopf('🚀 ' + t9('b_rakete'), () => { schliessePanel(); const r = this.rakete; if (r?.aktiv) return; if (r?.ort) { this.p.x = r.ort.x + 3; this.p.z = r.ort.z + 3; r.einsteigen?.(); } }, 'gruen'); rak.id = 'ba9-b-rakete';
    panel('👑 ' + t9('b_titel'), el('div', {}, st, el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), k('tanzen', '💃 ' + t9('b_tanzen')), k('jubeln', '🙌 ' + t9('b_jubeln')), k('weiter', '🚶 ' + t9('b_weiter')), rak)));
  };

  // ================= 4+5) POLIZEI KLOPFT (Hacker) → findet selbst die Wahrheit → Rakete-Auswahl mit 3 Knöpfen =================
  const altTuer = P.tuerGespraech;
  P.tuerGespraech = function (opts = {}) {
    if (opts.grund === 'hacker' && this.ba9Darf() && CFG.ba9.hackerNeu !== false) return this.ba9Befragung(opts);
    return altTuer.call(this, opts);
  };
  P.ba9Befragung = function (opts) {
    const inhalt = el('div', { class: 'tuer-gespraech' }), pol = el('div', { class: 'info-zeile tuer-pol', id: 'tuer-pol' }), du = el('div', { class: 'info-zeile tuer-du', id: 'tuer-du' }), reihe = el('div', { class: 'knopf-reihe', id: 'tuer-knoepfe' }), bild = el('div', { id: 'ba9-kamerabild' });
    inhalt.append(el('div', { class: 'polizei-kopf ba10-freundlich' }, '👮‍♂️😊🚪'), pol, bild, du, reihe); let fertig = false; this.ba9Verlauf = [];
    const sagt = async x => { pol.textContent = '👮 ' + x; this.ba9Verlauf.push({ wer: 'polizei', x }); await sprichRolle(x, POL, getLang()); };
    const antwort = schnell => new Promise(res => { const fm = x => { if (!x) return; du.textContent = '🗣️ ' + x; this.ba9Verlauf.push({ wer: 'kind', x }); reihe.replaceChildren(); res(x); };
      const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const x = await hoere(z => { du.textContent = '🗣️ ' + z; }); mic.classList.remove('hoert'); fm(x); }, 'gruen gross-mic'); mic.id = 'tuer-mic';
      reihe.replaceChildren(...(kannHoeren() ? [mic] : []), ...schnell.map(([id, txt, c]) => { const b = knopf(txt, () => fm(txt), c); b.id = id; return b; })); });
    const ablauf = async () => {
      SFX.tuer?.(); await sagt(t9('p_frage'));
      const a = await antwort([['ba9-p-nichts', '🤷 ' + t9('p_weiss_nichts'), 'blau'], ['ba9-p-ich', '🙋 ' + t9('p_ich'), '']]);
      if (!(W_ICH.test(a) && !W_NICHTS.test(a))) {
        await sagt(t9('p_suchen')); await sleep(700);
        bild.replaceChildren(this.ba9KameraBild()); await sagt(t9('p_bild')); await sagt(t9('p_wahrheit'));
        await antwort([['ba9-p-ja', '🙋 ' + t9('h_ja'), 'blau']]);
      }
      await sagt(t9('p_ehrlich') + ' ' + t9('p_ende')); fertig = true; this.ba9BefragtZahl = (this.ba9BefragtZahl || 0) + 1;
      setTimeout(() => { schliessePanel(); opts.gut?.(); setTimeout(() => this.ba9RaketeWahl(), 900); }, 700);
    };
    panel('🚪 ' + t9('a_polizei'), inhalt, () => { if (!fertig) { fertig = true; setTimeout(() => this.ba9RaketeWahl(), 600); } });
    ablauf().catch(e => console.error('BA9 Befragung', e));
  };
  // Kamera-Bild als Hinweis: das Kind selbst am Computer (in seiner Farbe) – niemand anderes
  P.ba9KameraBild = function () {
    const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d'), F = this.ba9Farbe() || { a: '#888' };
    x.fillStyle = '#10141c'; x.fillRect(0, 0, 320, 200); x.fillStyle = '#2b3445'; x.fillRect(30, 120, 260, 18); x.fillStyle = '#0d6efd'; x.fillRect(120, 60, 80, 55); x.fillStyle = '#5fd'; for (let i = 0; i < 5; i++) x.fillRect(128, 68 + i * 9, 30 + (i * 13) % 40, 4);
    x.fillStyle = F.a; x.beginPath(); x.arc(160, 120, 16, 0, 7); x.fill(); x.fillRect(140, 136, 40, 50);
    x.fillStyle = '#fff'; x.font = 'bold 12px monospace'; x.fillText('● REC  ' + t9('p_kamera'), 10, 18); x.fillText(new Date().toLocaleTimeString().slice(0, 5), 262, 192);
    x.strokeStyle = '#ff4d4d'; x.lineWidth = 3; x.strokeRect(132, 96, 56, 92);
    return el('img', { src: c.toDataURL(), class: 'ba9-kamera', alt: t9('p_kamera') });
  };
  P.ba9RaketeWahl = function () {
    if (!this.ba9Darf() || this.hackerRaketeLaeuft) return;
    const st = el('div', { class: 'info-zeile', id: 'ba9-h-status' }, '🍦 ' + t9('h_info'));
    const ja = () => { schliessePanel(); this.ba9Wahl = 'ja'; this.ba9OhneSatz = true; this.ba9LeerText = t9('h_leer'); this.hackerRakete?.(); };
    const nein = () => { this.ba9Wahl = 'nein'; st.textContent = '👍 ' + t9('h_nein_ok'); sprich(null, t9('h_nein_ok')); setTimeout(() => schliessePanel(), 1500); };
    const mic = knopf('🎤 ' + t9('h_sprich'), async () => { mic.classList.add('hoert'); const s = await hoere(z => { st.textContent = '🗣️ ' + z; }, undefined, 3); mic.classList.remove('hoert'); const a = String(s || ''); if (W_NEIN.test(a)) nein(); else if (W_JA.test(a)) ja(); else st.textContent = '🤔 ' + t9('h_titel'); }, 'rot gross-mic'); mic.id = 'ba9-h-mic';
    const bj = knopf('✅ ' + t9('h_ja'), ja, 'gruen'); bj.id = 'ba9-h-ja'; const bn = knopf('❌ ' + t9('h_nein'), nein, ''); bn.id = 'ba9-h-nein';
    panel('🚀 ' + t9('h_titel'), el('div', {}, el('div', { class: 'polizei-kopf' }, '🚀🏢'), st, el('div', { class: 'knopf-reihe ba9-drei' }, mic, bn, bj)));
  };

  // ================= 6) RATHAUS =================
  P.ba9RathausBauen = function () {
    const P0 = this.stadt?.d?.platz; if (!P0 || this.ba9Rathaus || !this.freierPlatz) return; const f = this.freierPlatz(P0.x + 55, P0.z + 40); if (!f) return;
    const B = 22, Tf = 15, H = 12, gr = new THREE.Group(); const dunkel = new THREE.MeshStandardMaterial({ color: '#23252b', roughness: 0.55, metalness: 0.2 }), gold = new THREE.MeshStandardMaterial({ color: '#c9a227', roughness: 0.3, metalness: 0.8 });
    const k = new THREE.Mesh(new THREE.BoxGeometry(B, H, Tf), dunkel); k.position.y = H / 2; k.castShadow = k.receiveShadow = true; gr.add(k);
    for (let i = -3; i <= 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 8, 12), new THREE.MeshStandardMaterial({ color: '#3a3d45', roughness: 0.4 })); s.position.set(i * 3, 4, Tf / 2 + 1.2); gr.add(s); }
    const dach = new THREE.Mesh(new THREE.ConeGeometry(B * 0.62, 4, 4), dunkel); dach.rotation.y = Math.PI / 4; dach.scale.set(1, 1, Tf / B); dach.position.y = H + 2; gr.add(dach);
    const kante = new THREE.Mesh(new THREE.BoxGeometry(B + 0.4, 0.5, Tf + 0.4), gold); kante.position.y = H; gr.add(kante);
    const uhr = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 24), gold); uhr.rotation.x = Math.PI / 2; uhr.position.set(0, H - 2, Tf / 2 + 0.12); gr.add(uhr);
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), new THREE.MeshBasicMaterial({ map: schildTextur(t9('r_rathaus'), '🏛️', '#23252b'), transparent: true })); schild.position.set(0, 9, Tf / 2 + 0.06); gr.add(schild);
    const rot = Math.atan2(P0.x - f.x, P0.z - f.z); gr.rotation.y = rot; gr.position.set(f.x, 0, f.z); this.welt.add(gr);
    const nx = Math.sin(rot), nz = Math.cos(rot); this.ba9Rathaus = { gr, x: f.x, z: f.z, rot, nx, nz, tuer: { x: f.x + nx * (Tf / 2 + 2.6), z: f.z + nz * (Tf / 2 + 2.6) } };
    const R = this.ba9Rathaus, altFrei = this.stadt.frei.bind(this.stadt); this.stadt.frei = (px, pz) => { const dx = px - R.x, dz = pz - R.z; const lx = dx * Math.cos(rot) - dz * Math.sin(rot), lz = dx * Math.sin(rot) + dz * Math.cos(rot); if (Math.abs(lx) < B / 2 + 0.3 && Math.abs(lz) < Tf / 2 + 0.3) return false; return altFrei(px, pz); };
  };
  P.ba9RathausRein = function () {
    const R = this.ba9Rathaus; if (!R) return;
    this.betreten({ id: 'rathaus9', ba9: 'rathaus', def: { id: 'rathaus9', ba9: 'rathaus', name: { de: 'Rathaus', en: 'Town hall', ar: 'دار البلدية' }, icon: '🏛️', farbe: '#23252b', raum: [22, 18] }, x: R.tuer.x, z: R.tuer.z, nx: R.nx, nz: R.nz });
  };
  P.ba9RathausInnen = function (innen) {
    const sc = innen.scene, W = innen.W, D = innen.D; sc.background = new THREE.Color('#0f1014');
    sc.traverse(o => { if (o.isMesh && o.geometry?.parameters?.height === 5) o.material.color.set('#2a2c33'); });
    const teppich = new THREE.Mesh(new THREE.PlaneGeometry(3, D - 2), new THREE.MeshStandardMaterial({ color: '#7b1e1e', roughness: 1 })); teppich.rotation.x = -Math.PI / 2; teppich.position.set(0, 0.02, 0); sc.add(teppich);
    const buehne = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 3.4), new THREE.MeshStandardMaterial({ color: '#3b2a1a', roughness: 0.6 })); buehne.position.set(0, 0.2, -D / 2 + 2.2); sc.add(buehne);
    const tisch = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 1), new THREE.MeshStandardMaterial({ color: '#5a3b22', roughness: 0.5 })); tisch.position.set(4.5, 0.5, -D / 2 + 1.4); sc.add(tisch); innen.block(4.5, -D / 2 + 1.4, 3, 1);
    for (const x of [-W / 2 + 1, W / 2 - 1]) { const l = new THREE.PointLight('#ffd27a', 6, 12); l.position.set(x, 3.5, 0); sc.add(l); }
    const bm = figur({ shirt: '#1b1b1b', hose: '#1b1b1b', haare: '#9e9e9e', haut: '#e0ac84', brille: true }); bm.setKleider?.({ shirt: '#1b1b1b', hose: '#1b1b1b', hut: 'zylinder', hutFarbe: '#111' });
    bm.group.position.set(4.5, 0, -D / 2 + 2.3); bm.group.rotation.y = 0; sc.add(bm.group); const kette = emojiSprite('🏅', 0.35); kette.position.set(0, 1.25, 0.25); bm.group.add(kette);
    const publikum = []; for (let i = 0; i < 10; i++) { const f = figur({ shirt: ['#e67e22', '#16a085', '#8e44ad', '#2980b9', '#c0392b'][i % 5], hose: '#333', haare: ['#3a2a1c', '#111', '#c68642'][i % 3], haut: ['#d9a27a', '#8d5524', '#f1c27d'][i % 3] }); f.group.position.set(-6 + (i % 5) * 3, 0, 3 + Math.floor(i / 5) * 2.2); f.group.rotation.y = Math.PI; sc.add(f.group); publikum.push(f); }
    this.ba9InnenLeute = [{ group: bm.group, fig: bm }, ...publikum.map(f => ({ group: f.group, fig: f }))]; innen.ba9Rathaus = { bm, publikum, jubel: 0 };
    innen.punkte.push({ x: 4.5, z: -D / 2 + 3.6, r: 2.0, w7: 'ba9-bm' });
  };
  P.ba9RathausPanel = function () {
    const I = this.innen?.ba9Rathaus; if (!I) return; const st = el('div', { class: 'info-zeile', id: 'ba9-r-status' }, '🎩 ' + t9('r_hallo')); const reihe = el('div', { class: 'knopf-reihe', id: 'ba9-r-knoepfe' });
    const bmSagt = async x => { st.textContent = '🎩 ' + x; await sprichRolle(x, BM, getLang()); };
    const show = () => { this.ba9Show = { schritte: [] }; reihe.replaceChildren(...[['fliegen', '🕊️ ' + t9('r_fliegen')], ['sprung', '🦘 ' + t9('r_sprung')], ['licht', '✨ ' + t9('r_licht')]].map(([id, txt]) => { const b = knopf(txt, () => this.ba9ShowTeil(id, st), 'blau'); b.id = 'ba9-r-' + id; return b; })); bmSagt(t9('r_show')); };
    const wette = () => { if (this.stand.geld < CFG.ba9.wette) { st.textContent = '🪙 ' + t9('r_kein_geld'); return; } this.stand.geld -= CFG.ba9.wette; this.hudAktualisieren?.(); this.ba9Gewettet = true; SFX.muenze?.(); show(); };
    const boss = async () => { reihe.replaceChildren(); await bmSagt(t9('r_wer')); const w = knopf(t9('r_wette'), wette, 'gruen'); w.id = 'ba9-r-wette'; reihe.replaceChildren(w); };
    const b = knopf('👑 «' + t9('r_boss') + '»', boss, 'gruen'); b.id = 'ba9-r-boss';
    const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const s = await hoere(z => { st.textContent = '🗣️ ' + z; }, undefined, 3); mic.classList.remove('hoert'); if (/boss|chef|زعيم|رئيس/i.test(s || '')) boss(); }, 'rot gross-mic'); mic.id = 'ba9-r-mic';
    reihe.append(...(kannHoeren() ? [mic] : []), b);
    panel('🏛️ ' + t9('r_rathaus'), el('div', {}, el('div', { class: 'polizei-kopf' }, '🎩🏛️'), st, reihe)); sprichRolle(t9('r_hallo'), BM, getLang());
  };
  P.ba9ShowTeil = async function (id, st) {
    const I = this.innen?.ba9Rathaus; if (!I || !this.ba9Show) return; this.ba9Show.schritte.push(id);
    if (id === 'fliegen') { this.ba9Effekte.push({ t: 0, dauer: 2.6, f: (dt, tt) => { const h = Math.sin(Math.PI * tt / 2.6) * 2.4; this.fig.group.position.y = h; this.fig.group.rotation.y += dt * 4; }, ende: () => { this.fig.group.position.y = 0; } }); }
    if (id === 'sprung') { this.ba9Effekte.push({ t: 0, dauer: 1.2, f: (dt, tt) => { this.fig.group.position.y = Math.sin(Math.PI * tt / 1.2) * 3.2; }, ende: () => { this.fig.group.position.y = 0; } }); }
    if (id === 'licht') this.ba9SuperLicht(true);
    for (const f of I.publikum) this.ba9Reaktion({ obj: f.group, fig: f }, 'jubeln', 2.5);
    st.textContent = '👏 ' + t9('r_jubel'); SFX.muenze?.();
    if (id === 'licht') { await sleep(900);
      if (!this.ba9RathausBezahlt) { this.ba9RathausBezahlt = true; this.stand.geld += CFG.ba9.rathausPreis; this.hudAktualisieren?.(); this.speichern?.(); toast('🪙 +' + geld(CFG.ba9.rathausPreis) + ' · 👑', 3500); }
      st.textContent = '🎩 ' + t9('r_okay'); await sprichRolle(t9('r_okay'), BM, getLang());
      st.textContent = '🎩 ' + t9('r_okay') + ' ' + t9('r_preis'); sprich(null, t9('r_preis')); this.ba9Boss = true; }
    else if (this.ba9Show.schritte.length >= 2 && !this.ba9Show.schritte.includes('licht')) { st.textContent = '🎩 ' + t9('r_weiter'); sprichRolle(t9('r_weiter'), BM, getLang()); }
  };

  // ================= 7) BODEN ABBAUEN (direkt in der Welt), Polizei, schwarzes Haus =================
  // Bug: «Abbauen» tat auf leerem Boden nichts → jetzt gräbt es den Boden ab
  const altAbb = P.stadtAbbauen;
  P.stadtAbbauen = function () { const { cx, cz } = this.stadtZiel(), k = cx + ',' + cz; if (!this.stand.w7?.bloecke?.[k]?.length) return this.stadtGraben(); return altAbb.call(this); };
  P.ba9Graben = function () {
    if (this.wo !== 'welt' || this.imAuto) return false; this.stadtGraben(); this.speichern?.(); this.ba9GrabZahl = (this.ba9GrabZahl || 0) + 1;
    clearTimeout(this.ba9PolT); this.ba9PolT = setTimeout(() => this.ba9GrabPolizei(), CFG.ba9.grabPolizeiMs ?? 6000); return true;
  };
  P.ba9BodenReset = function () { const w = this.stand.w7; if (!w) return; w.loecher = {}; this.w7BloeckeZeichnen?.(); this.speichern?.(); sprechblase('🔄 ' + t9('a_reset_ok'), 2400); SFX.wunsch?.(); };
  P.ba9GrabPolizei = function () {
    if (this.wo !== 'welt' || panelOffen() || this.hackerRaketeLaeuft) { this.ba9PolT = setTimeout(() => this.ba9GrabPolizei(), 4000); return; }
    const n = (this.stand.ba9 ||= {}).grabBesuch = (this.stand.ba9.grabBesuch || 0) + 1;
    const pol = el('div', { class: 'info-zeile tuer-pol', id: 'ba9-a-pol' }), reihe = el('div', { class: 'knopf-reihe' });
    const sagt = async x => { pol.textContent = '👮 ' + x; await sprichRolle(x, POL, getLang()); };
    panel('👮 ' + t9('a_polizei'), el('div', {}, el('div', { class: 'polizei-kopf' }, '👮‍♂️⛏️'), pol, reihe));
    (async () => {
      await sagt(n === 1 ? t9('a_warum') : t9('a_zweit'));
      if (n === 1) { await new Promise(res => { const b = knopf('😄 «' + t9('a_spass') + '»', () => { reihe.replaceChildren(); res(); }, 'blau'); b.id = 'ba9-a-spass'; const mic = knopf('🎤', async () => { await hoere(() => {}); reihe.replaceChildren(); res(); }, 'gruen gross-mic'); reihe.replaceChildren(...(kannHoeren() ? [mic] : []), b); });
        await sagt(t9('a_verwarnung')); const r = knopf('🔄 ' + t9('zuruecksetzen'), () => { this.ba9BodenReset(); schliessePanel(); }, 'gruen'); r.id = 'ba9-a-reset'; reihe.replaceChildren(r, knopf('👍', () => schliessePanel(), '')); this.ba9Verwarnt = true; }
      else { await sleep(500); schliessePanel(); this.ba9SchwarzesHaus(); }
    })();
  };
  P.ba9SchwarzesHaus = function () {
    this.betreten({ id: 'schwarz9', ba9: 'schwarz', def: { id: 'schwarz9', ba9: 'schwarz', name: { de: 'Schwarzes Haus', en: 'Black house', ar: 'البيت الأسود' }, icon: '🖤', farbe: '#111', raum: [12, 10] }, x: this.p.x, z: this.p.z, nx: -Math.sin(this.p.rot), nz: -Math.cos(this.p.rot) });
  };
  P.ba9SchwarzInnen = function (innen) {
    const sc = innen.scene, D = innen.D; sc.background = new THREE.Color('#050506'); sc.traverse(o => { if (o.isMesh && o.geometry?.parameters?.height === 5) o.material.color.set('#151517'); });
    const l = new THREE.PointLight('#fff2d0', 10, 14); l.position.set(0, 3.5, 0); sc.add(l);
    const tisch = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 1), new THREE.MeshStandardMaterial({ color: '#444' })); tisch.position.set(0, 0.4, -1); sc.add(tisch); innen.block(0, -1, 2, 1);
    const pol = figur({ shirt: '#1d4ed8', hose: '#1b2638', haare: '#3a2a1c', haut: '#d9a27a' }); pol.setKleider?.({ shirt: '#1d4ed8', hose: '#1b2638', hut: 'muetze', hutFarbe: '#1b2638' }); pol.group.position.set(0, 0, -2.2); sc.add(pol.group);
    this.ba9InnenLeute = [{ group: pol.group, fig: pol }]; innen.ba9Schwarz = { pol }; this.p.x = 0; this.p.z = 1.5; this.p.rot = Math.PI;
    innen.punkte.push({ x: 0, z: -0.2, r: 1.8, w7: 'ba9-schwarz-pol' });
    setTimeout(async () => { if (this.innen !== innen) return; sprechblase('👮 ' + t9('a_reden'), 4500); await sprichRolle(t9('a_reden'), POL, getLang()); if (this.innen === innen) sprechblase('💡 ' + t9('a_frier_tipp'), 4000); }, 900);
  };
  P.ba9SchwarzFrieren = function () {
    const S = this.innen?.ba9Schwarz; if (!S) return false; const x = { obj: S.pol.group, fig: S.pol, name: t9('a_polizei'), still: true };
    this.ba9Einfrieren(x); S.frei = true; sprechblase('🧊 ' + t9('a_frei'), 3500); sprich(null, t9('a_frei'));
    setTimeout(() => { if (this.innen?.ba9Schwarz === S) this.raus(); }, 2200); return true;
  };

  // ================= 9) WELT-RESET (für alle Mitspieler in Ryans Spiel) =================
  P.ba9ResetPanel = function () {
    if (!this.ba9Darf()) return; const b = knopf('⏪ ' + t9('w_start'), () => { schliessePanel(); this.ba9ResetStart(); }, 'rot'); b.id = 'ba9-w-start';
    panel('⏪ ' + t9('w_titel'), el('div', {}, el('div', { class: 'info-zeile' }, t9('w_info')), el('div', { class: 'knopf-reihe' }, b)));
  };
  P.ba9ResetStart = function () {
    if (this.ba9ResetLauf) return; const name = this.spielerName(this.sp), s = CFG.ba9.resetCountdown;
    this.netz?.senden({ typ: 'ba9reset', phase: 'start', name, von: this.sp.id, s }); this.ba9ResetAblauf(name, s, true);
  };
  P.ba9ResetAblauf = async function (name, s, ich) {
    this.ba9ResetLauf = true; const box = el('div', { class: 'ba9-reset', id: 'ba9-reset-box' }); document.body.append(box);
    try {
      for (let i = s; i > 0; i--) { box.textContent = t9('w_warnung', { name, s: i }); if (i === s || i <= 3) SFX.klick?.(); await sleep(1000); }
      // alle sicher: in die Rakete (Kamera-Film von oben), Kinder-Figur ausgeblendet
      if (this.wo === 'innen') this.raus(); if (this.imAuto) this.aussteigen?.();
      box.textContent = '🚀 ' + t9('w_zerfall'); await this.ba9Zerfall(); box.textContent = t9('w_zeit'); document.body.classList.add('ba9-zeit'); await sleep(1600); document.body.classList.remove('ba9-zeit');
      box.textContent = '🏗️ ' + t9('w_neu'); await this.ba9Aufbau(); box.textContent = '✅ ' + t9('w_fertig'); await sleep(1500);
    } finally { box.remove(); this.ba9ResetLauf = false; }
    // alle in Ryans Haus
    const besitzer = CFG.spieler.spieler.find(x => this.spielerName(x) === name) || this.sp;
    if (besitzer.id === this.sp.id) { const h = this.meinHaus?.(); if (h) this.betreten({ id: 'zuhause', eigen: true, ...h, def: { name: {}, icon: '⭐' } }); }
    else { const fh = this.freundHaus?.(besitzer); if (fh) this.betreten({ id: 'haus_' + besitzer.id, freund: besitzer, ...fh, def: { name: {}, icon: '🏠' } }); }
    this.ba9ResetZahl = (this.ba9ResetZahl || 0) + 1; toast('🏠 ' + t9('w_sicher', { name }), 3000);
    setTimeout(() => this.ba9WarumPanel(name, ich), 1200);
  };
  P.ba9Zerfall = async function () {
    const sc = this.welt; this.ba9Versteckt = []; for (const o of sc.children) { if (o.isLight || o.name === 'ba9-wuerfel') continue; if (o.visible) { o.visible = false; this.ba9Versteckt.push(o); } }
    const n = 360, geo = new THREE.BoxGeometry(1.2, 1.2, 1.2), farben = ['#8d6e63', '#9e9e9e', '#4caf50', '#795548', '#607d8b', '#c0a080', '#e0e0e0'];
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: false, roughness: 0.8 }), n); im.name = 'ba9-wuerfel'; const c = new THREE.Color(), m4 = new THREE.Matrix4();
    const daten = []; for (let i = 0; i < n; i++) { const x = this.p.x + (Math.random() - 0.5) * 120, z = this.p.z + (Math.random() - 0.5) * 120, y = 2 + Math.random() * 14; daten.push({ x, y, z, y0: y, v: -Math.random() * 2 }); im.setColorAt(i, c.set(farben[i % farben.length])); m4.makeTranslation(x, y, z); im.setMatrixAt(i, m4); }
    sc.add(im); this.ba9Wuerfel = { im, daten };
    const k = this.kamera, alt = k.position.clone(); this.ba9KamFilm = { ziel: new THREE.Vector3(this.p.x, 0, this.p.z), h: 45 };
    await new Promise(res => this.ba9Effekte.push({ t: 0, dauer: 3, f: (dt) => { daten.forEach((d, i) => { d.v -= 9 * dt; d.y = Math.max(0.6, d.y + d.v * dt); m4.makeTranslation(d.x, d.y, d.z); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; }, ende: res }));
    this.ba9KamAlt = alt;
  };
  P.ba9Aufbau = async function () {
    const W = this.ba9Wuerfel; if (W) { const m4 = new THREE.Matrix4(); await new Promise(res => this.ba9Effekte.push({ t: 0, dauer: 2.2, f: (dt, tt) => { W.daten.forEach((d, i) => { d.y += (d.y0 + 20 - d.y) * Math.min(1, dt * 2); m4.makeTranslation(d.x, d.y, d.z); W.im.setMatrixAt(i, m4); }); W.im.instanceMatrix.needsUpdate = true; }, ende: res })); this.welt.remove(W.im); W.im.geometry.dispose(); this.ba9Wuerfel = null; }
    for (const o of this.ba9Versteckt || []) o.visible = true; this.ba9Versteckt = []; this.ba9KamFilm = null;
  };
  P.ba9WarumPanel = function (name, ich) {
    const fr = t9('w_frage', { name }); const st = el('div', { class: 'info-zeile', id: 'ba9-w-antwort' }, ich ? '🎤 ' + t9('w_sag') : '…');
    const kids = [st];
    if (ich) { const sende = x => { if (!x) return; st.textContent = '🗣️ ' + x; this.netz?.senden({ typ: 'ba9reset', phase: 'antwort', name, x }); this.ba9Antwort = x; setTimeout(() => schliessePanel(), 2500); };
      const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const x = await hoere(z => { st.textContent = '🗣️ ' + z; }); mic.classList.remove('hoert'); sende(x); }, 'rot gross-mic'); mic.id = 'ba9-w-mic';
      const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'ba9-w-feld', dir: 'auto' }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') sende(feld.value.trim()); });
      kids.push(el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => sende(feld.value.trim()), 'blau'))); }
    panel('❓ ' + fr, el('div', { id: 'ba9-warum' }, el('div', { class: 'h2' }, fr), ...kids)); sprich(null, fr);
  };
  const altNetz = P.netzDaten;
  P.netzDaten = function (von, d) {
    if (d?.typ === 'ba9reset') { if (!['ryan', 'adam'].includes(von) || !CFG.spieler.spieler.some(s => s.id === von)) return; // nur aus Ryans/Adams Spiel, nie fremde
      if (d.phase === 'start') this.ba9ResetAblauf(d.name, d.s || 10, false);
      if (d.phase === 'antwort') { const a = $('ba9-w-antwort'); const txt = '💬 ' + t9('w_antwort', { name: d.name, x: d.x }); if (a) a.textContent = txt; else sprechblase(txt, 6000); this.ba9AntwortGehoert = d.x; }
      return; }
    return altNetz.call(this, von, d);
  };

  // ================= Einbau in Welt und Räume =================
  const altLaden = Innenraum.prototype.laden; Innenraum.prototype.laden = function (...a) { if (this.def?.ba9) return; return altLaden.apply(this, a); };
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { this.ba9Block = 1.5; this.ba9RathausBauen(); this.ba9Aura(); this.ba9KraftLeiste(); this.ba9GuardsBauen(); } catch (e) { console.warn('ba9', e); } return r; };
  const altKl = P.kleiderAnwenden; P.kleiderAnwenden = function (...a) { const r = altKl?.apply(this, a); if (this.ba9AuraObj && !this.stand.kleider?.atelier && this.stand.ba9?.power !== false) this.ba9Power(); return r; };
  const effekte = function (dt) { const E = this.ba9Effekte; if (!E?.length) return; for (let i = E.length - 1; i >= 0; i--) { const e = E[i]; e.t += dt; e.f(dt, Math.min(e.t, e.dauer)); if (e.t >= e.dauer) { E.splice(i, 1); e.ende?.(); } } };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); if (!this.ba9Effekte) this.ba9Effekte = []; effekte.call(this, dt); this.ba9AuraUpdate(dt); this.ba9GuardUpdate(dt); this.ba9ReaktUpdate(dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); if (!this.ba9Effekte) this.ba9Effekte = []; effekte.call(this, dt); this.ba9AuraUpdate(dt); this.ba9GuardUpdate(dt); this.ba9ReaktUpdate(dt); };
  const altKam = P.kameraUpdate; P.kameraUpdate = function (dt) { const F = this.ba9KamFilm; if (F && this.wo === 'welt') { const k = this.kamera.position; k.lerp(new THREE.Vector3(F.ziel.x + 30, F.h, F.ziel.z + 30), Math.min(1, (dt >= 1 ? 1 : dt) * 2)); this.kamera.lookAt(F.ziel); return; } return altKam.call(this, dt); };
  const altBau = P.w7InnenBau; P.w7InnenBau = function (innen, o) { altBau?.call(this, innen, o); this.ba9InnenLeute = []; if (o?.def?.ba9 === 'rathaus') this.ba9RathausInnen(innen); if (o?.def?.ba9 === 'schwarz') this.ba9SchwarzInnen(innen); };
  const altBet = P.betreten; P.betreten = function (...a) { const r = altBet.apply(this, a); this.ba9GuardsSzene(); return r; };
  const altRaus = P.raus; P.raus = function (...a) { const r = altRaus.apply(this, a); this.ba9InnenLeute = []; this.ba9GuardsSzene(); return r; };
  const altIA = P.w7InnenAktion; P.w7InnenAktion = function (pkt) {
    if (pkt.w7 === 'ba9-bm') return { text: '🎩 ' + t9('r_bm'), f: () => this.ba9RathausPanel() };
    if (pkt.w7 === 'ba9-schwarz-pol') return this.ba9Darf() ? { text: '🧊 ' + t9('frieren'), f: () => this.ba9SchwarzFrieren() } : { text: '🚪 ' + t9('a_raus'), f: () => this.raus() };
    return altIA?.call(this, pkt);
  };
  const altWA = P.w7WeltAktion; P.w7WeltAktion = function (pos) { const R = this.ba9Rathaus; if (R && Math.hypot(R.tuer.x - pos.x, R.tuer.z - pos.z) < 3.5) return { text: '🏛️ ' + t9('r_rein'), f: () => this.ba9RathausRein() }; return altWA?.call(this, pos); };
  // Super-Licht im Rathaus: der Bürgermeister staunt
  P.ba9NachLicht = function () { const I = this.innen?.ba9Rathaus; if (I && this.ba9Show && !this.ba9Show.schritte.includes('licht')) { const st = $('ba9-r-status'); if (st) this.ba9ShowTeil('licht', st); } };
  // Superkräfte nur für Ryan und Adam: im Schwarzen Haus geht Einfrieren auch über die Leiste
  const altFr = P.ba9Einfrieren; P.ba9Einfrieren = function (ziel) { if (!ziel && this.innen?.ba9Schwarz && !this.innen.ba9Schwarz.frei) return this.ba9SchwarzFrieren() && null; return altFr.call(this, ziel); };
}

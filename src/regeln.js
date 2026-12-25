// Ryans Regeln, Gefängnis («ein Jahr» = 5 echte Minuten, nachts), Hinausschleichen, «Gesucht»-Plakate.
// Alles kindgerecht: Polizei nur mit Blaulicht und Einsperren, keine Gewalt.
// Die Methoden werden in die Spiel-Klasse eingebaut (regelnEinbauen).
import * as THREE from '../vendor/three.module.min.js';
import { t, tn, getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { sprich, sirene, SFX } from './sound.js';
import { figur } from './models.js';

const uhrText = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function regelnEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const R = () => CFG.regeln;
  const sag = (text, ms = 6000) => { sprechblase(text, ms); sprich(null, text); };

  // ---------- Regel-Liste (bei Rayan) ----------
  P.regelnPanel = function () {
    const inhalt = el('div', {}, el('div', { class: 'info-zeile', style: 'font-size:18px' }, t('regeln_info')),
      el('ol', { class: 'regel-liste' }, ...R().regeln.map(r => el('li', {}, el('span', { class: 'regel-icon' }, r.icon), ' ', tn(r.text)))),
      el('div', { class: 'info-zeile gruen-text' }, '🦘 ' + tn(R().extra.springen)), el('div', { class: 'info-zeile gruen-text' }, '🏠 ' + tn(R().extra.zuhause)), ...(R().extra.tempo ? [el('div', { class: 'info-zeile gruen-text' }, '🏎️ ' + tn(R().extra.tempo))] : []), ...(R().extra.gefaengnis ? [el('div', { class: 'info-zeile' }, '⏳ ' + tn(R().extra.gefaengnis))] : []),
      el('div', { class: 'knopf-reihe' }, knopf('🔊 ' + t('vorlesen'), () => sprich(null, R().regeln.map(r => r.nr + '. ' + tn(r.text)).join(' ')), 'blau')));
    panel('📜 ' + t('regeln_titel'), inhalt);
  };

  // ---------- Regel gebrochen ----------
  // sofort = Polizist steht daneben (in der Polizeistation) → gleich ins Gefängnis; sonst kommt das Polizeiauto
  P.regelGebrochen = function (nr, sofort = false) {
    if (this.stand.gefaengnis) return;
    const r = R().regeln.find(x => x.nr === nr); const text = t('regel_gebrochen', { nr, x: tn(r?.text) });
    if (sofort || this.wo === 'innen') { schliessePanel(); this.gefaengnisPanel({ art: 'regel', nr }); return; }
    if (this.polizei.start({ art: 'regel', nr })) sag('🚓 ' + text); else if (!this.polizei.aktiv()) this.gefaengnisPanel({ art: 'regel', nr });
  };

  // Polizei hat einen erwischt: Regel → Gefängnis; rote Ampel bleibt wie bisher (kleine Busse)
  P.gefaengnisPanel = function (grund) {
    sirene(false); if (this.imAuto) { this.auto.v = 0; this.autopilot = false; }
    const nr = grund.art === 'schnell' ? 6 : grund.nr; const r = R().regeln.find(x => x.nr === nr);
    const warum = grund.art === 'gesucht' ? t('gefangen_gesucht') : grund.art === 'schnell' ? t('gefangen_schnell', { v: grund.kmh }) : t('regel_gebrochen', { nr, x: tn(r?.text) });
    const min = R().gefaengnisMinuten;
    const text = warum + ' ' + t('ins_gefaengnis', { m: min });
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '👮'), el('div', { class: 'info-zeile', style: 'font-size:22px' }, text),
      el('div', { class: 'knopf-reihe' }, knopf('🚓 ' + t('mitkommen'), () => schliessePanel(), 'blau'), ...(CFG.streit ? [knopf('✕ ' + t('streiten'), () => { weiter = true; this.polizei.fertig(); schliessePanel(); this.insGefaengnis(grund); setTimeout(() => this.streiten(), 400); }, 'rot')] : [])));
    let weiter = false; const los = () => { if (weiter) return; weiter = true; this.polizei.fertig(); this.insGefaengnis(grund); };
    panel('🚓 ' + t('polizei_titel'), inhalt, los); sprich(null, text);
  };

  P.polizeiOrt = function () { return this.orte.find(o => o.id === 'polizei'); };

  P.insGefaengnis = function (grund, rest) {
    const st = this.stand, ms = (rest ?? R().gefaengnisMinuten * 60000);
    st.gefaengnis = { bis: Date.now() + ms, start: Date.now() - (R().gefaengnisMinuten * 60000 - ms), grund: { art: grund.art, nr: grund.nr || 0 } };
    st.gesucht = null; this.plakateWeg();
    if (this.imAuto) this.aussteigen();
    if (this.wo === 'innen') { this.welt.add(this.fig.group); this.wo = 'welt'; this.innen = null; }
    const o = this.polizeiOrt();
    this.navi.stop(); $('ziel-anzeige').hidden = true; this.autopilot = false; this.karte.route = null;
    st.tageszeitVorher = st.tageszeit; st.tageszeit = 23;
    this.innenBetreten(o, { zelle: true }); this.speichern();
    $('gefaengnis-chip').hidden = false; this.zellenStatus = 'zu';
  };

  // Läuft jedes Bild (auch innen)
  P.gefaengnisUpdate = function (echt) {
    const st = this.stand, g = st.gefaengnis; if (!g) { $('gefaengnis-chip').hidden = true; return; }
    const rest = g.bis - Date.now(); const drinnen = this.wo === 'innen' && this.innen?.meineZelle;
    if (!drinnen && !g.geflohen) { if (this.wo === 'welt' || !this.innen?.zellen) { this.insGefaengnis(g.grund, Math.max(1000, rest)); } return; }
    if (g.geflohen) { $('gefaengnis-chip').hidden = true; return; }
    $('gefaengnis-chip').hidden = false; $('gefaengnis-zeit').textContent = uhrText(rest);
    // Nacht bis kurz vor Schluss, dann geht die Sonne auf
    const morgen = Math.min(1, Math.max(0, 1 - rest / 15000)); st.tageszeit = 23 + morgen * 7.5; if (st.tageszeit >= 24) st.tageszeit -= 24;
    this.innen.nacht(1 - morgen);
    const schlaf = R().fluchtJederzeit ? 0 : R().wacheSchlaeftNachSekunden; const drin = (Date.now() - g.start) / 1000;
    const schlaeft = schlaf > 0 && drin > schlaf && rest > 0; if (schlaeft !== !!this.innen.wacheSchlaeft) { this.innen.wacheSchlaeft = schlaeft; if (schlaeft) sag('💤 ' + t('wache_schlaeft')); }
    if (rest <= 0) this.gefaengnisFrei();
  };

  P.gefaengnisFrei = function () {
    const st = this.stand; st.gefaengnis = null; st.tageszeit = 6.6; this.schutzBis = Date.now() + R().schutzSekunden * 1000;
    this.innen?.zelleAuf(); this.innen?.nacht(0); this.innen && (this.innen.wacheSchlaeft = false);
    $('gefaengnis-chip').hidden = true; SFX.wunsch?.(); sag('🌅 ' + t('frei_morgen'), 8000); this.speichern();
    this.geschichte?.gefaengnisVorbei?.();
  };

  // Hinausschleichen am schlafenden Polizisten vorbei (Ryans Wunsch) → man wird gesucht
  P.hinausschleichen = function () {
    const g = this.stand.gefaengnis; if (!g || (!this.innen?.wacheSchlaeft && !R().fluchtJederzeit)) return;
    this.innen.zelleAuf(); g.geflohen = true; this.innen.wacheSchlaeft = true; SFX.tuer();
    sag('🤫 ' + t('schleichen_los'), 6000); this.speichern();
  };
  // Beim Hinausgehen aus der Polizeistation nach der Flucht
  P.fluchtGeschafft = function () {
    const st = this.stand; st.gefaengnis = null; st.tageszeit = st.tageszeitVorher ?? 22; st.gesucht = { seit: Date.now() };
    this.plakateAufhaengen(); sag('📜 ' + t('gesucht_jetzt'), 8000); this.speichern();
  };

  // ---------- «Gesucht»-Plakate mit dem Gesicht der eigenen Figur ----------
  P.gesichtBild = function () {
    if (this.gesichtCanvas) return this.gesichtCanvas;
    const N = 256, rt = new THREE.WebGLRenderTarget(N, N, { colorSpace: THREE.SRGBColorSpace });
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#e9dcc0'); sc.add(new THREE.HemisphereLight('#fff', '#8a7f6e', 2.2)); const dl = new THREE.DirectionalLight('#fff', 1.5); dl.position.set(1, 2, 3); sc.add(dl);
    const f = figur({ shirt: this.sp.jacke || this.sp.farbe, haare: this.sp.haare, haut: this.sp.haut, maedchen: this.istMaedchen() }); sc.add(f.group); f.update(0.01, 0, false); f.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(f.kopf); const mitte = box.getCenter(new THREE.Vector3()); const h = box.max.y - box.min.y;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(mitte.x, mitte.y - h * 0.05, mitte.z + h * 3.2); cam.lookAt(mitte.x, mitte.y - h * 0.08, mitte.z);
    const r = this.renderer, alt = r.getRenderTarget(); r.setRenderTarget(rt); r.render(sc, cam); const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(alt); rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); const img = x.createImageData(N, N);
    for (let y = 0; y < N; y++) img.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); x.putImageData(img, 0, 0);
    return (this.gesichtCanvas = c);
  };
  P.plakatTextur = function () {
    const c = document.createElement('canvas'); c.width = 384; c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#f3e7c9'; x.fillRect(0, 0, 384, 512); x.strokeStyle = '#7a5a2c'; x.lineWidth = 10; x.strokeRect(5, 5, 374, 502);
    x.fillStyle = '#8b1e1e'; x.font = '900 64px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(t('gesucht').toUpperCase(), 192, 80);
    x.drawImage(this.gesichtBild(), 72, 105, 240, 240); x.strokeStyle = '#3b2a1c'; x.lineWidth = 4; x.strokeRect(72, 105, 240, 240);
    x.fillStyle = '#2b1d14'; x.font = '800 48px system-ui, sans-serif'; x.fillText(this.sp.name, 192, 400);
    x.font = '600 24px system-ui, sans-serif'; x.fillText(t('gesucht_klein'), 192, 450);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  };
  P.plakateAufhaengen = function () {
    this.plakateWeg(); const tex = this.plakatTextur(); const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    const geo = new THREE.PlaneGeometry(1.2, 1.6); this.plakate = [];
    // an Hauswänden in der Nähe von Strassen: Orte (Läden) + Hauswände entlang des Weges
    const stellen = [];
    for (const o of this.orte) if (!o.def.versteckt) stellen.push({ x: o.tx + o.nx * 0.08 + o.nz * 2.2, z: o.tz + o.nz * 0.08 - o.nx * 2.2, rot: Math.atan2(o.nx, o.nz) });
    const B = CFG.stadt.buildings, me = this.p; const nah = B.filter(b => { const [x, z] = b.p[0]; return Math.hypot(x - me.x, z - me.z) < 260; }).slice(0, 400);
    for (let i = 0; i < nah.length && stellen.length < R().plakate + this.orte.length; i += Math.max(1, Math.floor(nah.length / R().plakate))) {
      const b = nah[i]; let best = null;
      for (let k = 0; k < b.p.length; k++) { const [ax, az] = b.p[k], [bx, bz] = b.p[(k + 1) % b.p.length]; const L = Math.hypot(bx - ax, bz - az); if (L < 4) continue;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2; let nx = (bz - az) / L, nz = -(bx - ax) / L; if (!this.stadt.frei(mx + nx * 2, mz + nz * 2)) { nx = -nx; nz = -nz; } if (!this.stadt.frei(mx + nx * 2, mz + nz * 2)) continue;
        const d = Math.hypot(mx - me.x, mz - me.z); if (!best || d < best.d) best = { d, x: mx + nx * 0.12, z: mz + nz * 0.12, rot: Math.atan2(nx, nz) }; }
      if (best) stellen.push(best);
    }
    // Bauauftrag 6: Plakate hängen nicht sofort. Ein Polizist klebt sie sichtbar an, nächste Wand zuerst.
    stellen.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    for (const s of stellen) { const p = new THREE.Mesh(geo, m); p.position.set(s.x, 1.9, s.z); p.rotation.y = s.rot; p.scale.setScalar(0.01); p.visible = false; p.userData = { geklebt: false, nx: Math.sin(s.rot), nz: Math.cos(s.rot) }; this.welt.add(p); this.plakate.push(p); }
    if (!this.plakatPolizist) { const f = figur({ shirt: '#1f3a68', hose: '#18202c', haare: '#2b1d14', tee: '#dfe6ee' }); f.setKleider({ hut: 'kappe', hutFarbe: '#1f3a68' });
      const kl = this.schildSprite('🧴 ' + t('plakat_kleben'), '#1f3a68'); kl.position.y = 2.5; kl.visible = false; f.group.add(kl); f.kleber = kl; this.plakatPolizist = f; }
    this.welt.add(this.plakatPolizist.group); this.plakatPolizist.group.visible = false; this.plakatJob = null;
  };
  P.plakateWeg = function () { for (const p of this.plakate || []) this.welt.remove(p); this.plakate = []; this.plakatJob = null; if (this.plakatPolizist) this.plakatPolizist.group.visible = false; for (const n of this.npc || []) n.kenntPlakat = false; };
  // Der Plakat-Polizist geht zur nächsten Wand und klebt (Plakat wächst langsam auf). Weit weg (niemand schaut) klebt er gleich.
  P.plakatKleben = function (dt) {
    const f = this.plakatPolizist, me = this.imAuto ? this.auto : this.p; if (!f || !this.plakate?.length) return;
    let j = this.plakatJob;
    if (!j) { const p = this.plakate.find(q => !q.userData.geklebt); if (!p) { f.group.visible = false; return; }
      const d = Math.hypot(p.position.x - me.x, p.position.z - me.z);
      if (d > (R().plakatSichtbarBis ?? 70)) { p.userData.geklebt = true; p.visible = true; p.scale.setScalar(1); return; }
      const zx = p.position.x + p.userData.nx * 0.75, zz = p.position.z + p.userData.nz * 0.75;
      // Start ein paar Meter seitlich entlang der Wand
      const sx = zx + p.userData.nz * 7, sz = zz - p.userData.nx * 7, frei = this.stadt.frei(sx, sz);
      j = this.plakatJob = { p, zx, zz, phase: 'gehen', t: 0 }; f.group.position.set(frei ? sx : zx, 0, frei ? sz : zz); f.group.visible = true; f.kleber.visible = false; }
    const g = f.group;
    if (j.phase === 'gehen') { const dx = j.zx - g.position.x, dz = j.zz - g.position.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { j.phase = 'kleben'; j.t = 0; g.rotation.y = Math.atan2(-j.p.userData.nx, -j.p.userData.nz); j.p.visible = true; f.kleber.visible = true; SFX.klick?.(); }
      else { const v = Math.min(d, 2.2 * dt); g.position.x += dx / d * v; g.position.z += dz / d * v; g.rotation.y = Math.atan2(dx, dz); f.update?.(dt, 2.2, false); } }
    else { j.t += dt; const k = Math.min(1, j.t / (R().plakatKlebZeit ?? 1.6)); j.p.scale.set(k, k, 1); f.update?.(dt, 0, false);
      f.arme[0].rotation.x = f.arme[1].rotation.x = -2.2 + Math.sin(j.t * 10) * 0.25;
      if (k >= 1) { j.p.userData.geklebt = true; f.kleber.visible = false; f.arme[0].rotation.x = f.arme[1].rotation.x = 0; this.plakatJob = null; this.plakateGeklebt = (this.plakateGeklebt || 0) + 1; } }
  };

  // Gesucht: Passanten, die einen sehen, rufen die Polizei. Zuhause ist man sicher.
  P.gesuchtUpdate = function (dt) {
    const st = this.stand; if (!st.gesucht || this.wo !== 'welt' || st.gefaengnis) return;
    if (!this.plakate?.length) this.plakateAufhaengen();
    this.plakatKleben(dt);
    // Leute kennen Ryan erst, wenn sie ein geklebtes Plakat gesehen haben (in der Nähe vorbeigelaufen)
    this.plakatSchau = (this.plakatSchau || 0) - dt;
    if (this.plakatSchau <= 0) { this.plakatSchau = 0.4; const geklebt = this.plakate.filter(q => q.userData.geklebt);
      for (const n of this.npc) { if (n.auto || n.kenntPlakat) continue; const o = n.obj.position; if (geklebt.some(q => Math.hypot(q.position.x - o.x, q.position.z - o.z) < (R().plakatSehenM ?? 25))) n.kenntPlakat = true; } }
    if (this.polizei.aktiv() || (this.schutzBis && Date.now() < this.schutzBis)) return;
    const ich = this.imAuto ? this.auto : this.p; const h = this.meinHaus(); if (h && Math.hypot(h.x - ich.x, h.z - ich.z) < 10) return; // vor der Haustür schon sicher
    for (const n of this.npc) {
      if (n.auto || !n.kenntPlakat) continue; const d = Math.hypot(n.obj.position.x - ich.x, n.obj.position.z - ich.z);
      if (d < 13) { n.sieht = (n.sieht || 0) + dt; if (n.sieht > 1.2) { n.sieht = 0; this.zeugeRuft(n); return; } } else n.sieht = 0;
    }
  };
  P.zeugeRuft = function (n) {
    if (!this.polizei.start({ art: 'gesucht' })) return;
    const b = this.schildSprite('📞 ' + t('zeuge_ruft'), '#c0392b'); b.position.y = 2.6; n.obj.add(b); setTimeout(() => n.obj.remove(b), 4000);
    sag('📞 ' + t('zeuge_ruft_lang'), 5000);
  };
  P.schildSprite = function (text, farbe) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = farbe; x.beginPath(); x.roundRect(4, 4, 504, 120, 40); x.fill();
    x.fillStyle = '#fff'; x.font = '800 56px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(2.4, 0.6, 1); s.renderOrder = 6; return s;
  };
  // Im Bett schlafen (eigenes Haus): Die Nacht vergeht, danach sucht einen niemand mehr
  // Bauauftrag 6: nur in der Nacht. Tagsüber: «Es ist noch nicht Nacht». Nachts: 1 Sekunde schlafen (Bildschirm dunkel), dann ist Tag.
  P.istNacht = function () { const h = this.stand.tageszeit; return h >= 18 || h < 6; };
  P.schlafen = function () {
    const st = this.stand; if (this.schlaeft) return;
    if (!this.istNacht()) { sag('☀️ ' + t('noch_nicht_nacht'), 3500); return; }
    this.schlaeft = true; let b = document.getElementById('schlaf-blende');
    if (!b) { b = document.createElement('div'); b.id = 'schlaf-blende'; b.textContent = '😴 Zzz …'; document.body.append(b); }
    b.hidden = false;
    setTimeout(() => {
      st.tageszeit = 7; const war = !!st.gesucht; st.gesucht = null; this.plakateWeg(); b.hidden = true; this.schlaeft = false;
      sag('🌞 ' + (war ? t('geschlafen_frei') : t('geschlafen')), 6000); this.speichern();
    }, 1000);
  };

  // ---------- Polizeistation: Schleichen (Regel 3), Gefangene befreien (Regel 4), Anzeige ----------
  P.polizeistationUpdate = function () {
    const i = this.innen; if (!i || this.innenOrt?.id !== 'polizei' || this.stand.gefaengnis) return;
    // Bauauftrag 6: In der Polizeistation erkennt man Ryan immer, wenn er gesucht wird
    if (this.stand.gesucht) { if (!this.wacheErkenntBis) this.wacheErkenntBis = Date.now() + 1200; else if (Date.now() > this.wacheErkenntBis) { this.wacheErkenntBis = 0; sprechblase('👮 ' + t('wache_erkennt'), 5000); this.stand.gesucht = null; this.plakateWeg(); this.gefaengnisPanel({ art: 'gesucht' }); } return; }
    if (this.besuchErlaubt) return;
    const leise = R().leiseSchleichen; const chip = $('leise-knopf'); if (chip) chip.hidden = false;
    if (this.p.z < i.sperrZ && this.p.x > i.W / 2 - 5) {
      if (!leise) { this.regelGebrochen(3, true); return; }
      const rennt = (this.p.tempo || 0) > (leise.maxTempo || 2.6) || this.p.y > 0.3; const wacheNah = i.wache && Math.hypot(this.p.x - i.wache.group.position.x, this.p.z - i.wache.group.position.z) < 7;
      if (rennt && wacheNah && !i.wacheSchlaeft) { sag('😲 ' + t('wache_erschrocken'), 4000); this.regelGebrochen(3, true); }
    }
  };
  // ---------- Freilassen («Ihr habt den Falschen!») ----------
  P.freilassen = function (warum) {
    const st = this.stand; if (!st.gefaengnis) return false;
    st.gefaengnis = null; st.tageszeit = 8; this.schutzBis = Date.now() + R().schutzSekunden * 1000;
    this.innen?.zelleAuf?.(); this.innen?.nacht?.(0); if (this.innen) this.innen.wacheSchlaeft = false;
    $('gefaengnis-chip').hidden = true; SFX.wunsch?.(); this.speichern();
    if (warum) sag(warum, 8000);
    return true;
  };
  // Erkennt den Satz (gesprochen oder geschrieben) in DE/EN/AR
  P.istFalscherSatz = function (text) { return /falsch|verwechs|wrong (one|guy|person|man|kid|boy)|not me|nicht ich|war (es )?nicht|الخطأ|غلط|ليس أنا|مش أنا/i.test(text || ''); };
  // Gibt true zurück, wenn der Satz etwas bewirkt hat
  P.falscherSatz = function (text) {
    if (!this.istFalscherSatz(text)) return false;
    const st = this.stand;
    if (st.gefaengnis && !st.gefaengnis.geflohen) {
      if (this.geschichte?.s?.schritt === 'gefaengnis') { schliessePanel(); this.geschichte.falscherMann(); return true; }
      // Bauauftrag 7: Die Polizei antwortet laut – manchmal glaubt sie es, manchmal nicht
      schliessePanel(); sag(`🗣️ «${t('g_falscher_satz')}»`, 4000);
      const glaubt = Math.random() < (R().falscherGlaubt ?? 0.6); this.falscherAntwort = glaubt;
      setTimeout(() => { if (glaubt) this.freilassen('👮 ' + t('pol_glaubt_falsch')); else sag('👮 ' + t('pol_glaubt_nicht_falsch'), 6000); }, 3200); return true;
    }
    const p = this.gefangenerPartner(); if (p && this.wo === 'innen' && this.innenOrt?.id === 'polizei') { schliessePanel(); this.partnerBefreien(p, 'satz'); return true; }
    return false;
  };
  // Ein Mitspieler sitzt gerade im Gefängnis?
  P.gefangenerPartner = function () { for (const [id, f] of this.freunde || []) if (f.daten?.gf) return CFG.spieler.spieler.find(s => s.id === id) || { id, name: f.name }; return null; };
  P.partnerBefreien = function (p, wie) {
    this.netz.senden({ typ: 'befreit', an: p.id, von: this.sp.id, wie }); SFX.tuer();
    sag(wie === 'leise' ? '🤫 ' + t('partner_leise_befreit', { name: this.spielerName(p) }) : `🗣️ «${t('g_falscher_satz')}» 👮 ${t('partner_frei', { name: this.spielerName(p) })}`, 8000);
  };
  // Leise einen Gefangenen befreien (Bauauftrag 3): Zelle auf, er bedankt sich und geht. Ist ein Mitspieler im Gefängnis, wird er frei.
  P.gefangenenBefreien = function (z, partner) {
    const i = this.innen; if (!z || !i) return;
    if ((this.p.tempo || 0) > (R().leiseSchleichen?.maxTempo || 2.6)) { sag('😲 ' + t('wache_erschrocken'), 4000); this.regelGebrochen(3, true); return; }
    z.frei(); SFX.tuer();
    if (partner) { this.partnerBefreien(partner, 'leise'); }
    else sag('🤫 ' + t('gefangener_danke'), 6000);
    const f = i.gefangenerFig; if (f) { let k = 0; const ziel = { x: i.W / 2 - 2, z: i.D / 2 - 1.5 }; const weg = setInterval(() => { k++; const gp = f.group.position; const dx = ziel.x - gp.x, dz = ziel.z - gp.z, d = Math.hypot(dx, dz);
      if (d < 0.6 || k > 200 || this.innen !== i) { clearInterval(weg); i.scene.remove(f.group); return; } gp.x += dx / d * 0.09; gp.z += dz / d * 0.09; f.group.rotation.y = Math.atan2(dx, dz); f.update(0.05, 1.6, false); }, 50); }
  };
  // Zelle: Knöpfe (leise hinausschleichen, «Ihr habt den Falschen!», warten)
  P.zellePanel = function () {
    const g = this.stand.gefaengnis; if (!g || g.geflohen) return;
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '🔒'), el('div', { class: 'info-zeile', style: 'font-size:20px' }, t('zelle_frage', { z: uhrText(g.bis - Date.now()) })),
      el('div', { class: 'knopf-reihe' },
        knopf('🤫 ' + t('hinausschleichen'), () => { schliessePanel(); this.hinausschleichen(); }, 'blau'),
        knopf('🗣️ ' + t('g_falscher_knopf'), () => { schliessePanel(); this.falscherSatz(t('g_falscher_satz')); }, 'gruen'),
        knopf('⏳ ' + t('warten'), () => schliessePanel(), '')));
    panel('🔒 ' + t('gefaengnis_titel'), inhalt);
  };
  P.anzeigePanel = function () {
    const inhalt = el('div', {}, el('div', { class: 'polizei-kopf' }, '👮'), el('div', { class: 'info-zeile', style: 'font-size:22px' }, t('anzeige_frage')),
      el('div', { class: 'knopf-reihe' },
        knopf('📜 ' + t('regeln_titel'), () => this.regelnPanel(), 'blau'),
        knopf('🦹 ' + t('anzeige_raeuber'), () => { schliessePanel(); if (this.geschichte) this.geschichte.falscheAnzeige(); else this.regelGebrochen(5, true); }, ''),
        knopf('👋 ' + t('anzeige_nichts'), () => schliessePanel(), 'gruen')));
    panel('🚓 ' + t('polizei_titel'), inhalt); sprich(null, t('anzeige_frage'));
  };
}

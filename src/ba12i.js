// Version 12.5 – Adam bleibt in der Polizeistation stecken (30.12.), Höhle heller + Smaragde, Bau-Blöcke im Rahmen und im Mehrspieler.
// Ursache: Im hinteren Bereich der Polizeistation galt normales Laufen als «Rennen» (Regel 3) → sofort verhaftet → 3 Minuten in einer
// winzigen, dunklen Zelle (man kann dort kaum laufen); der «Befreien»-Knopf schickte im Gefängnis nur zurück in die Zelle.
// Jetzt: beim ersten Mal nur eine Warnung + Schleichen wird automatisch eingeschaltet (das Gefängnis selbst bleibt unverändert),
// Knopf «Nicht mehr stecken» setzt alle hängenden Zustände zurück und an einen freien Platz (nie als Gefängnis-Flucht),
// und beim Laden/Betreten wird geprüft, ob die Figur eingeklemmt ist.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, toast, sprechblase, schliessePanel } from './ui.js';
import { SFX, sprich } from './sound.js';
import { RAHMEN } from './ba12h.js';

const T = {
  de: { warn3: 'Psst! Hier hinten darf man nicht rennen. Ich schalte Schleichen ein – jetzt kannst du langsam weiterlaufen.', stecken: 'Nicht mehr stecken', knopf: 'Befreien', frei: 'Du bist frei – lauf los!',
    zelle: 'Du bist im Gefängnis (noch {z}). In der Zelle kannst du laufen. Tür-Knopf: hinausschleichen.', geladen: 'Du warst eingeklemmt – ich habe dich an einen freien Platz gesetzt.',
    smaragd: 'Smaragd! Du hast {n}.', smaragd_nehmen: 'Smaragd nehmen', nur_draussen: 'Bauen geht draussen in der Stadt.' },
  en: { warn3: 'Psst! No running back here. I turn on sneaking – now you can walk on slowly.', stecken: 'Unstuck', knopf: 'Free me', frei: 'You are free – off you go!',
    zelle: 'You are in jail ({z} left). You can walk in the cell. Door button: sneak out.', geladen: 'You were stuck – I moved you to a free spot.',
    smaragd: 'Emerald! You have {n}.', smaragd_nehmen: 'Take emerald', nur_draussen: 'Building works outside in the city.' },
  ar: { warn3: 'هسس! لا يُسمح بالركض هنا. سأشغّل التسلل – الآن يمكنك المشي ببطء.', stecken: 'لم أعد عالقاً', knopf: 'حرّرني', frei: 'أنت حر – انطلق!',
    zelle: 'أنت في السجن (بقي {z}). يمكنك المشي في الزنزانة. زر الباب: التسلل للخارج.', geladen: 'كنت عالقاً – نقلتك إلى مكان فارغ.',
    smaragd: 'زمرد! لديك {n}.', smaragd_nehmen: 'خذ الزمرد', nur_draussen: 'البناء يكون في الخارج في المدينة.' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const sag = (m, icon = '🙂', ms = 5000) => { sprechblase(icon + ' ' + m, ms); sprich(null, m); };
const uhr = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// (b) Bau-Blöcke als eigene Kraft im Rahmen
if (!RAHMEN.some(r => r[0] === 'bauen')) RAHMEN.splice(RAHMEN.length - 1, 0, ['bauen', '🦫', ['Biber', 'Beaver', 'القندس'], ['Bau-Blöcke', 'Build blocks', 'مكعبات البناء']]);

export function ba12iEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const frei = (g, x, z) => g.wo === 'welt' ? g.stadt.frei(x, z) && !g.stadtBlockDa?.(x, z) : !!g.innen?.frei(x, z);
  const platz = (g, x, z, R = 0.45) => frei(g, x, z) && [[R, 0], [-R, 0], [0, R], [0, -R]].every(([a, b]) => frei(g, x + a, z + b));
  const offenRund = (g, x, z) => { let n = 0; for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4; if (platz(g, x + Math.sin(w) * 0.6, z + Math.cos(w) * 0.6)) n++; } return n; };
  const suche = (g, x0, z0, rMin, rMax) => { for (let r = rMin; r <= rMax; r += 0.5) for (let k = 0; k < 24; k++) { const w = k / 24 * Math.PI * 2, x = x0 + Math.sin(w) * r, z = z0 + Math.cos(w) * r; if (platz(g, x, z) && offenRund(g, x, z) >= 3) return { x, z }; } return null; };

  // ================= (1) Regel 3: zuerst warnen und Schleichen einschalten =================
  const altRegel = P.regelGebrochen;
  P.regelGebrochen = function (nr, sofort) {
    if (nr === 3 && this.wo === 'innen' && this.innenOrt?.id === 'polizei' && !this.stand.gefaengnis && !this.ba12Regel3Gewarnt) {
      this.ba12Regel3Gewarnt = true; this.ba12Regel3Warnungen = (this.ba12Regel3Warnungen || 0) + 1;
      this.leise = true; this.leiseAnzeigen?.();
      const i = this.innen; this.p.z = Math.max(this.p.z, (i.sperrZ ?? -0.2) + 1.4); this.p.x = Math.min(this.p.x, i.W / 2 - 5.6); this.p.vy = 0; this.fig?.group.position.set(this.p.x, 0, this.p.z);
      sag(tx('warn3'), '🤫', 6500); return;
    }
    return altRegel.call(this, nr, sofort);
  };
  const altBet = P.betreten;
  P.betreten = function (...a) { this.ba12Regel3Gewarnt = false; const r = altBet.apply(this, a); setTimeout(() => this.ba12EingeklemmtPruefen?.('betreten'), 400); return r; };

  // ================= (3) Knopf «Nicht mehr stecken» =================
  P.ba12ZustaendeZuruecksetzen = function () {
    const vorher = [];
    if (this.sitz) { this.aufstehen?.(); vorher.push('sitz'); }
    if (this.ba12Flug) { this.ba12Flug = null; vorher.push('flug'); }
    if (this.film || $('film')) { if (this.streit?.lauf) { try { this.streit.ende(null); } catch {} } $('film')?.remove(); if (this.streit) this.streit.lauf = false; this.film = false; vorher.push('film'); }
    if (!$('panel').hidden) { schliessePanel(); vorher.push('panel'); }
    if (!$('karte').hidden) { try { this.karte.schliesse(); } catch { $('karte').hidden = true; } vorher.push('karte'); }
    if ($('ba12-raster')) { $('ba12-raster').remove(); vorher.push('raster'); }
    if (this.ba12DoppelD) { this.ba12DoppelEnde?.(); vorher.push('doppel'); }
    if (this.ba10LavaWarte) { this.ba10LavaWarte = null; vorher.push('lava'); }
    if (this.fig?.group.userData.ba12eis) { this.fig.group.userData.ba12eis = null; vorher.push('eis'); }
    this.flugH = 0; this.p.vy = 0; if (!this.imAuto) this.p.y = 0; this.ba12Steck = 0; this.steckZeit = 0;
    if (this.eingabe) { this.eingabe.x = this.eingabe.y = 0; }
    return vorher;
  };
  P.ba12NichtMehrStecken = function () {
    this.ba12Unstuck = (this.ba12Unstuck || 0) + 1; const zu = this.ba12ZustaendeZuruecksetzen(); this.ba12LetzteZustaende = zu;
    const g = this.stand.gefaengnis, p = this.p;
    // Wer regulär im Gefängnis sitzt, bleibt in der Zelle (keine Flucht) – nur an einen freien Platz in der Zelle
    if (g && !g.geflohen) {
      const i = this.innen; if (this.wo === 'innen' && i?.meineZelle) { p.x = i.start.x; p.z = i.start.z; } else this.insGefaengnis(g.grund, Math.max(1000, g.bis - Date.now()));
      this.fig?.group.position.set(p.x, 0, p.z); sag(tx('zelle', { z: uhr(g.bis - Date.now()) }), '⏳', 6000); return 'zelle';
    }
    if (this.wo === 'innen' && this.innen) {
      const i = this.innen; const z = suche(this, p.x, p.z, 0.8, 22) || (platz(this, i.start.x, i.start.z) ? { x: i.start.x, z: i.start.z } : null);
      if (z) { p.x = z.x; p.z = z.z; this.fig?.group.position.set(p.x, 0, p.z); } else { this.raus(); }
    } else if (this.wo === 'welt') {
      if (this.imAuto) this.befreienAlt(false);
      else { const z = suche(this, p.x, p.z, 1, 30); if (z) { p.x = z.x; p.z = z.z; this.fig?.group.position.set(p.x, 0, p.z); } else this.befreienAlt(false); }
    }
    SFX.wunsch?.(); sag(tx('frei'), '🛟', 3000); return 'frei';
  };
  // Der bekannte 🛟-Knopf wird zum gut sichtbaren «Nicht mehr stecken»; das automatische Befreien draussen bleibt wie bisher
  P.befreienAlt = P.befreien;
  P.befreien = function (automatisch = false) { if (automatisch) return this.befreienAlt(true); return this.ba12NichtMehrStecken(); };
  P.ba12SteckKnopf = function () {
    const b = $('k-befreien'); if (!b) return; b.classList.add('ba12-stecken');
    const l = b.querySelector('.lbl'); if (l && l.textContent !== tx('knopf')) l.textContent = tx('knopf'); b.title = tx('stecken'); b.setAttribute('aria-label', tx('stecken'));
  };

  // ================= (2) Beim Laden / Betreten: eingeklemmt? =================
  P.ba12EingeklemmtPruefen = function (wann) {
    if (this.ba12Flug || this.imAuto || this.sitz) return false; const p = this.p;
    if (platz(this, p.x, p.z) && offenRund(this, p.x, p.z) >= 2) return false;
    const g = this.stand.gefaengnis;
    if (g && !g.geflohen && this.wo === 'innen' && this.innen?.meineZelle) { p.x = this.innen.start.x; p.z = this.innen.start.z; }
    else if (this.wo === 'innen' && this.innenOrt?.id === 'polizei') { this.raus(); }   // frei vor die Polizei
    else if (this.wo === 'innen') { const z = suche(this, p.x, p.z, 0.5, 22) || { x: this.innen.start.x, z: this.innen.start.z }; p.x = z.x; p.z = z.z; }
    else { const z = suche(this, p.x, p.z, 1, 30); if (z) { p.x = z.x; p.z = z.z; } else this.befreienAlt(true); }
    this.fig?.group.position.set(this.p.x, 0, this.p.z); this.ba12Eingeklemmt = (this.ba12Eingeklemmt || 0) + 1; this.ba12EingeklemmtWann = wann;
    toast('🛟 ' + tx('geladen'), 3500); return true;
  };

  // ================= (a) Höhle heller, Edelsteine leuchten, Smaragde =================
  const altVert = P.ba12SchaetzeVerteilen;
  P.ba12SchaetzeVerteilen = function (innen, ...a) {
    const r = altVert.call(this, innen, ...a);
    try {
      const sc = innen.scene, S = innen.welt8.schaetze, W = innen.W, D = innen.D;
      sc.traverse(o => { if (o.isHemisphereLight) o.intensity = Math.max(o.intensity, 1.15); else if (o.isAmbientLight) o.intensity = Math.max(o.intensity, 0.55); else if (o.isPointLight) o.intensity *= 1.6; });
      for (const s of S) s.g.traverse(o => { if (o.isMesh && o.material?.emissive) { o.material.emissiveIntensity = s.art === 'gold' ? 1.1 : 1.6; } });
      // Lichtkristalle an den Wänden (leuchten ohne zusätzliche Lampen)
      const kMat = new THREE.MeshStandardMaterial({ color: '#bff4ff', emissive: '#7fe8ff', emissiveIntensity: 2.2, roughness: 0.1 });
      for (let k = 0; k < 10; k++) { const kr = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), kMat); const seite = k % 2 ? 1 : -1; kr.scale.y = 1.8; kr.position.set(seite * (W / 2 - 0.6), 1.2 + (k % 3) * 0.5, -D / 2 + 3 + k * (D - 6) / 10); sc.add(kr); }
      { const ml = new THREE.PointLight('#bff4ff', 6, 22, 1.4); ml.position.set(0, 3.5, 0); sc.add(ml); }
      // Smaragde (grün) zum Einsammeln
      const smMat = new THREE.MeshStandardMaterial({ color: '#2ee86f', metalness: 0.2, roughness: 0.05, emissive: '#0fbf4a', emissiveIntensity: 1.6, transparent: true, opacity: 0.92 });
      const ok = (x, z) => [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([a2, b2]) => innen.frei(x + a2, z + b2)) && !innen.hindernisse.some(([a1, b1, c1, d1]) => x > a1 - 1.3 && x < c1 + 1.3 && z > b1 - 1.3 && z < d1 + 1.3) && S.every(s => Math.hypot(s.x - x, s.z - z) > 2.2) && Math.hypot(x, z - (D / 2 - 3)) > 3;
      for (let i = 0, v = 0; i < 8 && v < 500; v++) { const x = (Math.random() - 0.5) * (W - 4), z = (Math.random() - 0.5) * (D - 6); if (!ok(x, z)) continue; i++;
        const g = new THREE.Group(); const kr = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), smMat); kr.scale.set(0.8, 1.4, 0.8); kr.position.y = 0.55; g.add(kr);
        const so = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28), new THREE.MeshStandardMaterial({ color: '#5d5346', roughness: 1, flatShading: true })); so.position.y = 0.1; so.scale.y = 0.5; g.add(so);
        g.position.set(x, 0, z); sc.add(g); const pkt = { x, z, r: 2, welt8: 'h-smaragd', art: 'smaragd', g, schatz: true }; innen.punkte.push(pkt); S.push(pkt); }
    } catch (e) { console.warn('ba12i hoehle', e); }
    return r;
  };
  const altNehmen = P.ba12Nehmen;
  P.ba12Nehmen = function (pkt) {
    if (pkt?.art !== 'smaragd') return altNehmen.call(this, pkt);
    // gleiche Greif-Animation, eigene Zählung
    pkt.art = 'gold'; const s = this.stand.ba12 ||= {}; const g0 = s.gold || 0, geld0 = this.stand.geld || 0;
    const r = altNehmen.call(this, pkt); pkt.art = 'smaragd'; s.gold = g0; this.stand.geld = geld0 + 80; s.smaragde = (s.smaragde || 0) + 1;
    const m = tx('smaragd', { n: s.smaragde }); sprechblase('💚 ' + m, 2800); sprich(null, m); this.ba12Hud?.(); this.speichern?.(); return r;
  };
  const altHud = P.ba12Hud; P.ba12Hud = function () { altHud.call(this); const d = $('ba12-schatz'), s = this.stand.ba12 || {}; if (s.smaragde) { if (!d) { const n = el('div', { class: 'ba12-schatz', id: 'ba12-schatz' }); $('hud')?.append(n); } $('ba12-schatz').textContent = `🪙 ${s.gold || 0}  💎 ${s.diamanten || 0}  💚 ${s.smaragde}`; } };
  const altAkt = P.welt8Aktion; if (altAkt) P.welt8Aktion = function (pkt, ...a) { if (pkt?.welt8 === 'h-smaragd') { if (pkt.weg) return null; return { text: '✋💚 ' + tx('smaragd_nehmen'), f: () => this.ba12Nehmen(pkt) }; } return altAkt.call(this, pkt, ...a); };
  // Licht um die Figur in der Höhle
  P.ba12HoehleLicht = function () {
    const drin = this.wo === 'innen' && this.innen?.welt8?.art === 'hoehle12';
    if (drin && !this.ba12FigLicht) { this.ba12FigLicht = new THREE.PointLight('#fff1d6', 5, 10, 1.3); this.ba12FigLicht.position.set(0, 2.4, 0); this.fig.group.add(this.ba12FigLicht); }
    if (this.ba12FigLicht) this.ba12FigLicht.visible = drin;
  };

  // ================= (b) Bau-Blöcke: Kraft im Rahmen + im Mehrspieler für beide sichtbar =================
  const altKraft = P.ba12Kraft;
  P.ba12Kraft = function (id, opt) {
    if (id !== 'bauen') return altKraft.call(this, id, opt);
    if (!this.istRA?.()) return false;
    if (this.wo !== 'welt') { toast('🧱 ' + tx('nur_draussen'), 2500); sprich(null, tx('nur_draussen')); return false; }
    if (!this.stadtBau) this.stadtBauStart(); return true;
  };
  const RA = ['ryan', 'adam'];
  const fremde = g => Object.values(g.ba12FreundBloecke || {});
  const altZeich = P.w7BloeckeZeichnen;
  P.w7BloeckeZeichnen = function () {
    const w = this.stand.w7; if (!w || !fremde(this).length) return altZeich.call(this);
    const eigen = w.bloecke, eigenL = w.loecher, b = { ...eigen }, l = { ...eigenL };
    for (const f of fremde(this)) { for (const [k, v] of Object.entries(f.b || {})) if (!b[k] || v.length > b[k].length) b[k] = v; for (const [k, v] of Object.entries(f.l || {})) if (!b[k] && !l[k]) l[k] = v; }
    w.bloecke = b; w.loecher = l; try { altZeich.call(this); } finally { w.bloecke = eigen; w.loecher = eigenL; }
  };
  const altDa = P.stadtBlockDa;
  P.stadtBlockDa = function (x, z) { if (altDa.call(this, x, z)) return true; const k = Math.round(x / 1.5) + ',' + Math.round(z / 1.5); return fremde(this).some(f => f.b?.[k]?.length); };
  P.ba12BloeckeSenden = function () { if (!this.istRA?.() || !this.netz?.senden) return; clearTimeout(this.ba12BlUhr); this.ba12BlUhr = setTimeout(() => { try { this.netz.senden({ typ: 'ba12', art: 'bloecke', b: this.stand.w7?.bloecke || {}, l: this.stand.w7?.loecher || {} }); this.ba12BlGesendet = (this.ba12BlGesendet || 0) + 1; } catch {} }, 300); };
  for (const n of ['stadtSetzen', 'stadtLoeschen', 'stadtAbbauen', 'stadtGraben']) { const alt = P[n]; if (alt) P[n] = function (...a) { const r = alt.apply(this, a); this.ba12BloeckeSenden(); return r; }; }
  const altNetz = P.netzDaten;
  P.netzDaten = function (von, d) {
    if (d?.typ === 'ba12' && d.art === 'bloecke') { if (RA.includes(von) && this.istRA?.() && von !== this.sp?.id) { (this.ba12FreundBloecke ||= {})[von] = { b: d.b || {}, l: d.l || {} }; this.w7BloeckeZeichnen(); } return; }
    return altNetz.call(this, von, d);
  };
  const altStatus = P.netzStatus;
  P.netzStatus = function (...a) { const vor = this.ba12Verbunden || ''; const r = altStatus.apply(this, a); const jetzt = (this.netz?.verbunden?.() || []).join(','); this.ba12Verbunden = jetzt;
    if (jetzt && jetzt !== vor) this.ba12BloeckeSenden();
    for (const id of Object.keys(this.ba12FreundBloecke || {})) if (!jetzt.split(',').includes(id)) { delete this.ba12FreundBloecke[id]; this.w7BloeckeZeichnen(); }
    return r; };

  // ================= Einbau =================
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { this.ba12SteckKnopf(); setTimeout(() => this.ba12EingeklemmtPruefen('laden'), 2500); } catch (e) { console.warn('ba12i', e); } return r; };
  // Notfall: Liegt eine Film-Szene länger als 10 s über allem, erscheint «Nicht mehr stecken» auch darüber
  P.ba12NotfallKnopf = function (dt) {
    const film = $('film'); const jetzt = performance.now(); if (!film) this.ba12FilmSeit = 0; else if (!this.ba12FilmSeit) this.ba12FilmSeit = jetzt; this.ba12FilmZeit = film ? (jetzt - this.ba12FilmSeit) / 1000 : 0;
    let n = $('ba12-notfall'); const zeigen = this.ba12FilmZeit > 10;
    if (zeigen && !n) { n = el('button', { class: 'ba12-notfall', id: 'ba12-notfall' }, '🛟 ' + tx('stecken')); this.ba12TippKnopf(n, () => this.ba12NichtMehrStecken()); document.body.append(n); }
    if (n) n.hidden = !zeigen;
  };
  const bild = function (dt) { try { this.ba12HoehleLicht(); this.ba12NotfallKnopf(dt || 0); if ((this.ba12iT = (this.ba12iT || 0) + 1) % 60 === 0) this.ba12SteckKnopf(); } catch (e) { if (!this.ba12iFehler) { this.ba12iFehler = true; console.warn('ba12i', e); } } };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); bild.call(this, dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); bild.call(this, dt); };
}

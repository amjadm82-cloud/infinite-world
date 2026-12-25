// Buchstaben-Blöcke (Bauauftrag 4, wie bei Minecraft): In der Stadt schweben Gras-Erde-Blöcke mit Buchstaben.
// Hinlaufen (oder -fahren) = aufheben → Laut «M wie Maus» + etwas Geld. Sind alle Blöcke eines Wortes da,
// baut man das Wort (M-A-U-S) und sagt es ins Mikrofon → Bonus. Stufe 0 (Laute): nur Buchstaben sammeln.
import * as THREE from '../vendor/three.module.min.js';
import { t, getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { schildTextur } from './textures.js';
import { sprichIn, SFX } from './sound.js';
import { hoere, kannHoeren } from './ki.js';
import { normal, aehnlich, gleicherBuchstabe } from './lernen.js';

const STIMME = { de: 'de-DE', en: 'en-GB', ar: 'ar-SA' }, ERKENNUNG = { de: 'de-CH', en: 'en-GB', ar: 'ar-SA' };
const TASCHKIL = /[ً-ٰٟۖ-ۭـ]/g;
const buchstabenVon = (w, lang) => [...(lang === 'ar' ? w.replace(TASCHKIL, '') : w)].filter(c => c.trim() && /\p{L}/u.test(c));
const mischen = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Gras-Erde-Block mit grossem Buchstaben (Canvas-Textur, pro Buchstabe einmal)
const TEX = {};
function blockTextur(b) {
  if (TEX[b]) return TEX[b];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const pix = (x, y, f) => { g.fillStyle = f; g.fillRect(x * 8, y * 8, 8, 8); };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1;
    if (y < 4 || (y === 4 && r > 0.2)) pix(x, y, ['#7cbd3c', '#6aab2e', '#8fcf4a'][Math.abs((r * 3) | 0) % 3]);
    else pix(x, y, ['#8b5a2b', '#7a4e24', '#9a6a3a', '#6f4520'][Math.abs((r * 4) | 0) % 4]);
  }
  g.font = `900 ${b.length > 1 ? 54 : 86}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 12; g.strokeStyle = '#1b1208'; g.strokeText(b, 64, 72); g.fillStyle = '#fff'; g.fillText(b, 64, 72);
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; return (TEX[b] = tex);
}

export class Bloecke {
  constructor(spiel, CFG) {
    this.g = spiel; this.CFG = CFG; this.B = CFG.lernBelohnung || {}; this.liste = []; this.runde = null; this.zeit = 0;
    this.geo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
    this.strahlGeo = new THREE.CylinderGeometry(0.12, 0.12, 14, 6, 1, true);
    this.strahlMat = new THREE.MeshBasicMaterial({ color: '#9cff6b', transparent: true, opacity: 0.35, depthWrite: false });
  }
  get L() { return this.g.lernen; }
  // Neue Runde: Stufe 0 = drei Laute, sonst ein Wort aus der aktuellen Stufe (kurz, später auch längere bis 7 Buchstaben)
  spaeter(ms) { clearTimeout(this.naechsteT); this.naechsteT = setTimeout(() => this.neueRunde(), ms); }
  async neueRunde(gespeichert) {
    clearTimeout(this.naechsteT); this.weg(); const lang = this.L.sprache(), d = await this.L.daten(lang); if (!d) return;
    const stNr = this.L.stufe(lang), max = this.B.blockWortMax || 7;
    let item = null, letters;
    if (gespeichert && gespeichert.lang === lang) {
      item = gespeichert.laute ? null : d.stufen.flatMap(s => s.items).find(x => x.t === gespeichert.t);
      letters = gespeichert.laute ? gespeichert.letters : item && buchstabenVon(item.t, lang);
    }
    if (!letters) {
      if (stNr === 0) { const st = d.stufen[0]; const s = new Set(); let n = 0; while (s.size < 3 && n++ < 40) { const x = this.L.waehle(st); if (x) s.add(x.t); } letters = [...s]; }
      else {
        const quelle = stNr >= 2 && Math.random() < 0.5 ? d.stufen[2] : d.stufen[1];
        item = this.L.waehle(quelle, x => !x.t.includes(' ') && buchstabenVon(x.t, lang).length >= 2 && buchstabenVon(x.t, lang).length <= max);
        if (!item) return; letters = buchstabenVon(item.t, lang);
      }
    }
    const ges = gespeichert?.ges?.length === letters.length ? gespeichert.ges.slice() : letters.map(() => false);
    this.runde = { lang, item, letters, ges, laute: !item };
    this.merken();
    const pos = this.g.imAuto ? this.g.auto : this.g.p; const plaetze = this.plaetze(pos, letters.length);
    letters.forEach((b, i) => { if (!ges[i]) this.blockSetzen(b, i, plaetze[i % plaetze.length]); });
    this.chip();
  }
  // Freie Stellen auf Strassen-Knoten in passendem Abstand, nicht zu nah beieinander
  plaetze(pos, n) {
    const nodes = this.CFG.stadt.graph.nodes, mn = this.B.blockAbstandMin || 10, mx = this.B.blockAbstandMax || 45, out = [];
    const kand = mischen(nodes.filter(([x, z]) => { const d = Math.hypot(x - pos.x, z - pos.z); return d >= mn && d <= mx; }));
    for (const [x, z] of kand) { if (out.length >= n) break; const ox = (Math.random() - 0.5) * 3, oz = (Math.random() - 0.5) * 3;
      if (!this.g.stadt.frei(x + ox, z + oz) || out.some(p => Math.hypot(p.x - x, p.z - z) < 6)) continue; out.push({ x: x + ox, z: z + oz }); }
    while (out.length < n) { const w = Math.random() * Math.PI * 2, r = mn + Math.random() * (mx - mn) * 0.5; out.push({ x: pos.x + Math.sin(w) * r, z: pos.z + Math.cos(w) * r }); }
    return out;
  }
  blockSetzen(b, i, p, art = 'wort', rid = 0, lang = this.runde?.lang) {
    const tex = blockTextur(lang === 'ar' ? b : b.toUpperCase());
    const m = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.18 }));
    m.castShadow = true; m.position.set(p.x, 1.1, p.z); m.userData.block = true;
    const strahl = new THREE.Mesh(this.strahlGeo, this.strahlMat); strahl.position.set(p.x, 7, p.z);
    this.g.welt.add(m, strahl); this.liste.push({ b, i, x: p.x, z: p.z, m, strahl, phase: Math.random() * 6, art, rid, lang });
  }
  weg(nurArt) { for (const k of this.liste.filter(k => !nurArt ? k.art === 'wort' : k.art === nurArt)) { this.g.welt.remove(k.m, k.strahl); k.m.material.dispose(); } this.liste = this.liste.filter(k => !nurArt ? k.art !== 'wort' : k.art !== nurArt); }
  merken() { const r = this.runde; this.L.st.block = r ? { lang: r.lang, t: r.item?.t, letters: r.laute ? r.letters : undefined, laute: r.laute, ges: r.ges } : null; this.g.speichern(); }
  chip() {
    const c = $('block-chip'); if (!c) return; const r = this.runde; c.hidden = !r || this.g.wo !== 'welt';
    if (!r) return; const groß = x => r.lang === 'ar' ? x : x.toUpperCase();
    c.replaceChildren('🧱 ', r.item?.bild ? r.item.bild + ' ' : '', ...r.letters.map((b, i) => r.ges[i] ? el('b', {}, groß(b)) : el('i', {}, r.laute ? groß(b) : '?')));
    c.dir = r.lang === 'ar' ? 'rtl' : 'ltr';
    c.onclick = () => this.zumNaechsten();
  }
  naechster() { const pos = this.g.imAuto ? this.g.auto : this.g.p; let best = null, bd = 1e9; for (const k of this.liste.filter(k => k.art === 'wort').concat(this.liste.length && !this.liste.some(k => k.art === 'wort') ? this.liste : [])) { const d = Math.hypot(k.x - pos.x, k.z - pos.z); if (d < bd) { bd = d; best = k; } } return best; }
  zumNaechsten() { const k = this.naechster(); if (!k || this.g.wo !== 'welt') return; this.g.navigiere({ id: 'block', name: t('block_name', { x: k.b }), icon: '🧱', x: k.x, z: k.z, sprach: null }); }
  update(dt) {
    this.zeit += dt; const c = $('block-chip'); if (c) c.hidden = this.g.wo !== 'welt' || !this.runde;
    if (this.g.wo !== 'welt') return;
    this.abcUpdate(dt); this.nachschubT = (this.nachschubT || 0) + dt; if (this.nachschubT > 8) { this.nachschubT = 0; this.nachschub(); }
    const pos = this.g.imAuto ? this.g.auto : this.g.p, r = this.g.imAuto ? 3 : 1.9, y = this.g.imAuto ? 0 : this.g.p.y;
    for (const k of this.liste) {
      k.m.rotation.y += dt * 1.2; k.m.position.y = 1.1 + Math.sin(this.zeit * 2 + k.phase) * 0.15;
      if (Math.hypot(k.x - pos.x, k.z - pos.z) < r && y < 3.2) { this.aufheben(k); break; }
    }
  }
  // Aufheben: Laut + Geld
  async aufheben(k) {
    this.g.welt.remove(k.m, k.strahl); this.liste.splice(this.liste.indexOf(k), 1); this.albumDazu(k.b, k.lang);
    if (k.art !== 'wort') return this.zusatzAufheben(k);
    const R = this.runde; if (!R) return; R.ges[k.i] = true; this.merken();
    if (this.g.zielOrt?.id === 'block') { this.g.navi.stop(); $('ziel-anzeige').hidden = true; this.g.zielOrt = null; }
    const d = await this.L.daten(R.lang); const bi = d?.stufen[0].items.find(x => normal(x.t) === normal(k.b) || x.t === k.b);
    const laut = bi ? this.L.wieText(bi, R.lang) : k.b;
    const betrag = this.B.blockBuchstabe || 5; this.g.stand.geld += betrag; SFX.muenze(); window.__plus?.(betrag);  this.g.hudAktualisieren();
    toast(`🧱 ${R.lang === 'ar' ? k.b : k.b.toUpperCase()} – ${laut} ${bi?.bild || ''} · 🪙 +${geld(betrag)}`, 2600);
    sprichIn(laut, R.lang, STIMME[R.lang]);
    if (R.laute && bi) this.L.merken(bi, true);
    this.chip();
    if (R.ges.every(Boolean)) setTimeout(() => R.laute ? this.lauteFertig() : this.wortBauen(), 1800);
  }
  lauteFertig() { sprechblase('🧱 ' + t('block_laute_fertig'), 4000); this.runde = null; this.merken(); this.chip(); this.spaeter(4000); }
  // Wort aus den Blöcken bauen (Reihenfolge antippen), dann ins Mikrofon sagen
  wortBauen() {
    if (panelOffen() || this.L.laeuft) { setTimeout(() => this.wortBauen(), 3000); return; }
    const R = this.runde, item = R.item, lang = R.lang, soll = R.letters; let pos = 0, fertig = false;
    const groß = x => lang === 'ar' ? x : x.toUpperCase();
    const bonus = (this.B.blockWortBasis || 30) + (this.B.blockWortProBuchstabe || 10) * soll.length;
    const box = el('div', { class: 'lern-box', dir: getLang() === 'ar' ? 'rtl' : 'ltr' });
    const slots = el('div', { class: 'lern-slots', dir: lang === 'ar' ? 'rtl' : 'ltr' }, ...soll.map(() => el('span', { class: 'lern-slot' }, '_')));
    const status = el('div', { class: 'info-zeile' }, t('block_bauen'));
    const ohr = knopf('🔊', () => sprichIn(item.t, lang, STIMME[lang]), 'blau lern-ohr');
    const sagen = el('div');
    box.append(el('div', { class: 'lern-kopf' }, el('span', {}, '🧱 ' + t('block_titel')), el('span', { class: 'lern-preis' }, '🪙 +' + geld(bonus))),
      el('div', { class: 'info-zeile' }, item.bild ? el('span', { class: 'lern-bild' }, item.bild) : ''), slots, ohr, status,
      el('div', { class: 'lern-kacheln' }, ...mischen(soll.map((b, i) => [b, i])).map(([b]) => { const k = el('button', { class: 'lern-kachel block-kachel' }, groß(b)); k.onclick = () => {
        if (k.disabled || fertig) return;
        if (gleicherBuchstabe(b, soll[pos], lang)) { slots.children[pos].textContent = groß(soll[pos]); slots.children[pos].classList.add('richtig'); k.disabled = true; k.classList.add('weg'); pos++; SFX.klick?.();
          if (pos === soll.length) gebaut(); }
        else { k.classList.add('falsch'); setTimeout(() => k.classList.remove('falsch'), 500); sprechblase('👂 ' + t('lern_hoer_nochmal', { x: soll.map(groß).join('-') }), 3000); sprichIn(item.t, lang, STIMME[lang], true); }
      }; return k; })), sagen);
    const ende = (ok) => { if (fertig) return; fertig = true;
      if (ok) { this.g.stand.geld += bonus; SFX.wunsch?.(); this.g.hudAktualisieren(); toast(`⭐ ${t('block_wort_fertig')} +${geld(bonus)}`, 2600); this.L.merken(item, true); }
      this.runde = null; this.merken(); this.chip(); setTimeout(() => { if (box.isConnected) schliessePanel(); }, 1500); this.spaeter(6000); };
    const gebaut = () => {
      slots.replaceChildren(el('div', { class: 'lern-wort', dir: 'auto' }, item.t, item.s ? el('div', { class: 'lern-silben', dir: 'auto' }, item.s.replace(/-/g, ' · ')) : ''));
      status.textContent = t('lern_sag_wort'); sprichIn(item.t, lang, STIMME[lang]);
      const mic = knopf('🎤 ' + t('lern_sprich'), async () => {
        mic.classList.add('hoert'); status.textContent = '👂 …';
        const g = await hoere(s => { status.textContent = '🗣️ ' + s; }, ERKENNUNG[lang], 3); mic.classList.remove('hoert');
        if (g.split('|').some(x => aehnlich(x, item.t))) { status.textContent = '✅ ' + t('lern_richtig'); ende(true); }
        else { status.textContent = g ? `🙂 ${t('lern_fast')} «${g.split('|')[0]}»` : t('nicht_verstanden'); const teile = this.L.zerlegen(item, lang); sprechblase('👂 ' + t('lern_hoer_nochmal', { x: teile }), 3500); sprichIn(teile.replace(/[-·]/g, ', '), lang, STIMME[lang], true); }
      }, 'gruen gross-mic');
      // ohne Spracherkennung (z. B. manche Browser): selbst sagen und bestätigen
      sagen.replaceChildren(el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : [knopf('✅ ' + t('block_gesagt'), () => ende(true), 'gruen gross-mic')])));
    };
    box.append(el('div', { class: 'knopf-reihe klein' }, knopf(t('lern_spaeter'), () => { schliessePanel(); }, '')));
    panel('🧱 ' + t('block_titel'), box, () => { if (!fertig) setTimeout(() => this.runde && this.runde.ges.every(Boolean) && this.wortBauen(), 20000); });
    setTimeout(() => sprichIn(item.t, lang, STIMME[lang]), 300);
  }
  // ---------- Bauauftrag 5: mehr Buchstaben ----------
  // Neben dem Hauptwort liegen 2 weitere Wörter und einige einzelne Buchstaben (fürs Album) in der Nähe: immer 12–20 Blöcke.
  get zusatzWoerter() { return this.B.blockZusatzWoerter ?? 2; }
  get einzelAnzahl() { return this.B.blockEinzel ?? 6; }
  async zusatzWort(rid) {
    const lang = this.L.sprache(), d = await this.L.daten(lang); if (!d) return;
    const st = d.stufen[Math.min(this.L.stufe(lang) >= 2 ? 2 : 1, d.stufen.length - 1)];
    const item = this.L.waehle(st, x => !x.t.includes(' ') && buchstabenVon(x.t, lang).length >= 2 && buchstabenVon(x.t, lang).length <= 5) || this.L.waehle(d.stufen[1]); if (!item) return;
    const letters = buchstabenVon(item.t, lang); const pos = this.g.imAuto ? this.g.auto : this.g.p;
    this.extra[rid] = { item, letters, ges: letters.map(() => false), lang };
    const pl = this.plaetze(pos, letters.length); letters.forEach((b, i) => this.blockSetzen(b, i, pl[i], 'extra', rid, lang));
  }
  async einzelSetzen(n) {
    const lang = this.L.sprache(), d = await this.L.daten(lang); if (!d) return; const alle = d.stufen[0].items.map(x => x.t), hat = this.album(lang);
    const fehlend = alle.filter(b => !hat.includes(this.albumKey(b, lang))); const pos = this.g.imAuto ? this.g.auto : this.g.p; const pl = this.plaetze(pos, n);
    for (let i = 0; i < n; i++) { const b = (fehlend.length ? fehlend : alle)[(Math.random() * (fehlend.length || alle.length)) | 0]; this.blockSetzen(b, 0, pl[i], 'einzel', 0, lang); }
  }
  async zusatzAufheben(k) {
    const d = await this.L.daten(k.lang); const bi = d?.stufen[0].items.find(x => gleicherBuchstabe(x.t, k.b, k.lang));
    const laut = bi ? this.L.wieText(bi, k.lang) : k.b, betrag = this.B.blockBuchstabe || 5;
    this.g.stand.geld += betrag; SFX.muenze(); this.g.hudAktualisieren(); sprichIn(laut, k.lang, STIMME[k.lang]); window.__plus?.(betrag); 
    toast(`🧱 ${k.lang === 'ar' ? k.b : k.b.toUpperCase()} – ${laut} ${bi?.bild || ''} · 🪙 +${geld(betrag)}`, 2400);
    if (k.art === 'einzel') { setTimeout(() => this.einzelSetzen(1), 6000); return; }
    const X = this.extra[k.rid]; if (!X) return; X.ges[k.i] = true;
    if (X.ges.every(Boolean)) {
      const bonus = Math.round(((this.B.blockWortBasis || 30) + (this.B.blockWortProBuchstabe || 10) * X.letters.length) / 2);
      this.g.stand.geld += bonus; this.g.hudAktualisieren(); this.extra[k.rid] = null;
      setTimeout(() => { toast(`⭐ ${X.item.bild || '🧱'} ${X.item.t} +${geld(bonus)}`, 2600); sprichIn(X.item.t, X.lang, STIMME[X.lang]); }, 1500);
      setTimeout(() => this.zusatzWort(k.rid), 7000);
    }
  }
  // Nachschub: Wenn das Kind weit weg ist, kommen die Zusatz-Blöcke wieder in die Nähe (immer 12–20 in Reichweite)
  nachschub() {
    if (this.g.wo !== 'welt' || !this.extra) return; const pos = this.g.imAuto ? this.g.auto : this.g.p, mx = (this.B.blockAbstandMax || 45) * 2.5;
    const nah = this.liste.filter(k => Math.hypot(k.x - pos.x, k.z - pos.z) < mx);
    if (nah.length >= 12 || this.L.laeuft) return;
    this.weg('extra'); this.weg('einzel'); this.extra = [];
    for (let i = 0; i < this.zusatzWoerter; i++) this.zusatzWort(i); this.einzelSetzen(this.einzelAnzahl);
  }
  // Album: gesammelte Buchstaben pro Sprache; volles Alphabet = Bonus (einmal pro Sprache)
  albumKey(b, lang) { return lang === 'ar' ? b : b.toUpperCase(); }
  album(lang = this.L.sprache()) { const a = (this.L.st.album ||= {}); return (a[lang] ||= []); }
  async albumDazu(b, lang) {
    const a = this.album(lang), k = this.albumKey(b, lang); if (a.includes(k)) return; const d = await this.L.daten(lang); if (!d) return;
    const alle = d.stufen[0].items.map(x => this.albumKey(x.t, lang)); if (!alle.includes(k)) return;
    a.push(k); this.g.speichern(); setTimeout(() => toast('📒 ' + t('abc_gefunden', { b: k }), 1800), 2600);
    const voll = (this.L.st.albumVoll ||= {});
    if (!voll[lang] && alle.every(x => a.includes(x))) { voll[lang] = true; const x = this.B.albumBonus || 2000; this.g.stand.geld += x; this.g.hudAktualisieren(); SFX.wunsch?.(); setTimeout(() => sprechblase('📒 ' + t('album_voll', { x: geld(x) }), 5000), 3000); }
  }
  async albumAnsicht() {
    const lang = this.L.sprache(), d = await this.L.daten(lang); if (!d) return; const a = this.album(lang), alle = d.stufen[0].items;
    return el('div', { class: 'album' }, el('div', { class: 'info-zeile' }, t('album_info', { n: alle.filter(x => a.includes(this.albumKey(x.t, lang))).length, m: alle.length })),
      el('div', { class: 'album-raster', dir: lang === 'ar' ? 'rtl' : 'ltr' }, ...alle.map(x => { const hat = a.includes(this.albumKey(x.t, lang));
        const b = el('button', { class: 'album-feld' + (hat ? ' hat' : '') }, el('b', {}, lang === 'ar' ? x.t : x.t.toUpperCase() + x.t.toLowerCase()), el('small', {}, hat ? (x.bild || '') : '?'));
        b.onclick = () => hat && sprichIn(this.L.wieText(x, lang), lang, STIMME[lang]); return b; })));
  }
  // ABC-Platz: das ganze Alphabet steht im Kreis um den Brunnen auf dem Sternenplatz. Hinlaufen = Laut + Beispielwort (+ Album).
  async abcBauen() {
    const P = this.g.stadt?.d?.platz; if (!P) return; const lang = this.L.sprache(), d = await this.L.daten(lang); if (!d) return;
    if (this.abc) { this.g.welt.remove(this.abc.gruppe); this.abc = null; }
    const gruppe = new THREE.Group(), items = d.stufen[0].items.slice().sort((a, b) => lang === 'ar' ? 0 : a.t.localeCompare(b.t, lang)), n = items.length, rad = 11, felder = [];
    const sockel = new THREE.MeshStandardMaterial({ color: '#c2b8a3', roughness: 0.9 }), sGeo = new THREE.CylinderGeometry(0.55, 0.65, 0.5, 10);
    items.forEach((it, i) => {
      const w = (i / n) * Math.PI * 2 * (lang === 'ar' ? -1 : 1) - Math.PI / 2, x = P.x + Math.cos(w) * rad, z = P.z + Math.sin(w) * rad;
      const tex = blockTextur(lang === 'ar' ? it.t : it.t.toUpperCase());
      const m = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 }));
      m.position.set(x, 1.05, z); m.rotation.y = -w + Math.PI / 2; m.castShadow = true;
      const s = new THREE.Mesh(sGeo, sockel); s.position.set(x, 0.25, z); gruppe.add(m, s); felder.push({ it, x, z, m, zuletzt: 0 });
    });
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.2), new THREE.MeshBasicMaterial({ map: schildTextur(t('abc_platz'), '🔤', '#2e7d32'), transparent: true, side: THREE.DoubleSide }));
    schild.position.set(P.x, 5.9, P.z); gruppe.add(schild);
    this.g.welt.add(gruppe); this.abc = { gruppe, felder, lang, x: P.x, z: P.z };
  }
  abcUpdate(dt) {
    const A = this.abc; if (!A || this.g.imAuto) return; const p = this.g.p; if (Math.hypot(p.x - A.x, p.z - A.z) > 16) return;
    const jetzt = this.zeit;
    for (const f of A.felder) {
      f.m.rotation.y += dt * 0.4;
      if (Math.hypot(f.x - p.x, f.z - p.z) < 1.5 && jetzt - f.zuletzt > 4) {
        f.zuletzt = jetzt; f.m.position.y = 1.6; setTimeout(() => (f.m.position.y = 1.05), 400);
        const laut = this.L.wieText(f.it, A.lang); sprichIn(laut, A.lang, STIMME[A.lang]); toast(`🔤 ${laut} ${f.it.bild || ''}`, 2200); this.albumDazu(f.it.t, A.lang);
      }
    }
  }
  // Lernsprache gewechselt / Stufe geändert → neue Runde
  async start() {
    await this.neueRunde(this.L.st.block);
    this.weg('extra'); this.weg('einzel'); this.extra = [];
    for (let i = 0; i < this.zusatzWoerter; i++) await this.zusatzWort(i); await this.einzelSetzen(this.einzelAnzahl);
    await this.abcBauen();
  }
}

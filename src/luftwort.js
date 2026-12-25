// Bauauftrag 6 A4: Leuchtende Buchstaben schweben in der Luft (Ballone über der Stadt) und im All.
// Oben steht ein Wort und wird vorgelesen. Wer die Buchstaben in der richtigen Reihenfolge einsammelt (mit der Rakete
// hindurchfliegen oder hochspringen), buchstabiert das Wort und sagt es dann ins Mikrofon. Belohnung: Geld und Funken.
// Fehler kosten nie etwas – Rayan hilft. Die Wörter kommen aus dem Lernsystem, passend zur Stufe des Kindes.
import * as THREE from '../vendor/three.module.min.js';
import { t, getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { sprichIn, SFX } from './sound.js';
import { hoere, kannHoeren } from './ki.js';
import { aehnlich, gleicherBuchstabe } from './lernen.js';

const STIMME = { de: 'de-DE', en: 'en-GB', ar: 'ar-SA' }, ERKENNUNG = { de: 'de-CH', en: 'en-GB', ar: 'ar-SA' };
const TASCHKIL = /[ً-ٰٟۖ-ۭـ]/g;
export const buchstabenVon = (w, lang) => [...(lang === 'ar' ? w.replace(TASCHKIL, '') : w)].filter(c => c.trim() && /\p{L}/u.test(c));
const FARBEN = ['#ff5a5f', '#ffb400', '#3ec300', '#00a6ed', '#a259ff', '#ff7eb6', '#ff8c42', '#2ec4b6'];

const TEX = new Map();
export function textur(b, farbe, ballon) {
  const key = b + farbe + ballon; if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = 128; c.height = ballon ? 192 : 128; const x = c.getContext('2d');
  if (ballon) { // Ballon mit Glanz und Schnur
    x.strokeStyle = '#ffffffcc'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 120); x.quadraticCurveTo(56, 150, 66, 190); x.stroke();
    const g = x.createRadialGradient(46, 40, 6, 64, 62, 62); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, farbe); g.addColorStop(1, farbe);
    x.fillStyle = g; x.beginPath(); x.ellipse(64, 62, 54, 60, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = farbe; x.beginPath(); x.moveTo(58, 120); x.lineTo(70, 120); x.lineTo(64, 128); x.fill();
  } else { // Leuchten im All
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, farbe); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }
  x.font = 'bold 72px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 8; x.strokeStyle = '#1b1b3a'; x.strokeText(b, 64, 66); x.fillStyle = '#ffffff'; x.fillText(b, 64, 66);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; TEX.set(key, tx); return tx;
}

export class LuftWort {
  constructor(spiel, CFG) { this.g = spiel; this.B = CFG.lernBelohnung || {}; this.liste = []; this.funken = []; this.runde = null; this.zeit = 0; }
  get L() { return this.g.lernen; }
  // Wort passend zur Stufe: Stufe 0 (nur Laute) → kurze Wörter bis 3 Buchstaben, sonst Wörter der Stufe 1/2 bis 7 Buchstaben
  async wortWaehlen() {
    const L = this.L; if (!L) return null; const lang = L.sprache(), d = await L.daten(lang); if (!d) return null;
    const stNr = L.stufe(lang), max = stNr === 0 ? 3 : stNr === 1 ? 5 : 7;
    const quelle = stNr >= 2 && Math.random() < 0.5 ? d.stufen[2] : d.stufen[1];
    const ok = x => !x.t.includes(' ') && buchstabenVon(x.t, lang).length >= 2 && buchstabenVon(x.t, lang).length <= max;
    const item = L.waehle(quelle, ok) || quelle.items.find(ok); if (!item) return null;
    return { item, lang, letters: buchstabenVon(item.t, lang), d };
  }
  // modus 'all' (Rakete) oder 'stadt' (Ballone); platz(i, n) liefert die Position jedes Buchstabens
  async start(szene, modus, platz) {
    this.weg(); const w = await this.wortWaehlen(); if (!w) return false;
    this.szene = szene; this.modus = modus; this.runde = { ...w, pos: 0, fertig: false, fehler: 0 };
    const gross = b => w.lang === 'ar' ? b : b.toUpperCase();
    w.letters.forEach((b, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textur(gross(b), FARBEN[i % FARBEN.length], modus === 'stadt'), transparent: true, depthWrite: false, fog: modus === 'stadt' }));
      const gr = modus === 'all' ? 9 : 1.8; s.scale.set(gr, modus === 'stadt' ? gr * 1.5 : gr, 1);
      const p = platz(i, w.letters.length); s.position.set(p.x, p.y, p.z); s.userData = { b, i, basisY: p.y, ph: Math.random() * 6 };
      szene.add(s); this.liste.push(s);
    });
    this.banner(); this.vorlesen(); return true;
  }
  vorlesen() { const R = this.runde; if (R) sprichIn(R.item.t, R.lang, STIMME[R.lang]); }
  banner() {
    let b = $('luft-banner'); const R = this.runde;
    if (!b) { b = el('div', { id: 'luft-banner' }); $('hud').append(b); }
    if (!R || R.fertig) { b.hidden = true; return; }
    const gross = x => R.lang === 'ar' ? x : x.toUpperCase();
    b.replaceChildren(el('span', { class: 'lb-bild' }, R.item.bild || '🔤'), el('span', { class: 'lb-wort', dir: R.lang === 'ar' ? 'rtl' : 'ltr' }, ...R.letters.map((x, i) => el('b', { class: i < R.pos ? 'ok' : i === R.pos ? 'jetzt' : '' }, i < R.pos ? gross(x) : gross(x)))),
      el('button', { class: 'lb-ohr', onclick: e => { e.stopPropagation(); this.vorlesen(); } }, '🔊'));
    b.hidden = false; b.dataset.wort = R.item.t;
  }
  // ich = {x,y,z}; r = Fangradius
  update(dt, ich, r) {
    this.zeit += dt; const R = this.runde;
    for (const s of this.liste) { const u = s.userData; s.position.y = u.basisY + Math.sin(this.zeit * 1.6 + u.ph) * (this.modus === 'all' ? 1.5 : 0.25); s.material.rotation = Math.sin(this.zeit + u.ph) * 0.12; if (u.weg) { s.position.addScaledVector(u.weg, dt); u.weg.multiplyScalar(0.94); } }
    for (let i = this.funken.length - 1; i >= 0; i--) { const f = this.funken[i]; f.t += dt; const a = f.p.geometry.attributes.position; for (let k = 0; k < a.count; k++) { a.setXYZ(k, a.getX(k) + f.v[k * 3] * dt, a.getY(k) + f.v[k * 3 + 1] * dt, a.getZ(k) + f.v[k * 3 + 2] * dt); f.v[k * 3 + 1] -= (this.modus === 'all' ? 0 : 6) * dt; } a.needsUpdate = true; f.p.material.opacity = Math.max(0, 1 - f.t / 1.6); if (f.t > 1.6) { f.p.parent?.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); this.funken.splice(i, 1); } }
    if (!R || R.fertig || panelOffen()) return;
    for (const s of this.liste) {
      if (!s.visible) continue; const d = s.position.distanceTo(ich); if (d > r) continue;
      const u = s.userData;
      if (gleicherBuchstabe(u.b, R.letters[R.pos], R.lang)) { // richtiger Buchstabe (bei doppelten Buchstaben zählt jeder)
        s.visible = false; R.pos++; this.funkenBei(s.position, 14);
        this.g.stand.geld += this.B.luftBuchstabe ?? 5; SFX.muenze(); window.__plus?.(this.B.luftBuchstabe ?? 5);  this.g.hudAktualisieren();
        this.lautVon(u.b); this.banner();
        if (R.pos >= R.letters.length) { R.fertig = true; this.banner(); setTimeout(() => this.sagen(), 700); }
        return;
      }
      // falscher Buchstabe: nichts passiert, er hüpft weg und Rayan hilft
      if (!u.weg || u.weg.length() < 1) { u.weg = s.position.clone().sub(ich).normalize().multiplyScalar(this.modus === 'all' ? 30 : 4); if (this.modus === 'stadt') u.weg.y = 0;
        const soll = R.lang === 'ar' ? R.letters[R.pos] : R.letters[R.pos].toUpperCase(); sprechblase('🙂 ' + t('luft_zuerst', { x: soll }), 2600); SFX.bums(); }
    }
  }
  async lautVon(b) {
    const R = this.runde; const d = R?.d; const bi = d?.stufen[0].items.find(x => gleicherBuchstabe(x.t, b, R.lang));
    sprichIn(bi ? this.L.wieText(bi, R.lang) : b, R.lang, STIMME[R.lang]);
  }
  funkenBei(pos, n = 24, szene = this.szene) {
    if (!szene) return; const p = [], v = [], gr = this.modus === 'all' ? 3 : 1;
    for (let i = 0; i < n; i++) { p.push(pos.x, pos.y, pos.z); const a = Math.random() * 6.28, b = Math.random() * 3.14; v.push(Math.cos(a) * Math.sin(b) * 6 * gr, Math.cos(b) * 6 * gr + 2, Math.sin(a) * Math.sin(b) * 6 * gr); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const pt = new THREE.Points(g, new THREE.PointsMaterial({ color: ['#ffe066', '#ff7eb6', '#7cf2ff', '#b4ff7c'][(Math.random() * 4) | 0], size: this.modus === 'all' ? 1.6 : 0.25, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    szene.add(pt); this.funken.push({ p: pt, v, t: 0 });
  }
  // Wort fertig buchstabiert → sagen (Mikrofon); ohne Mikrofon oder nach 2 Versuchen: «Ich habe es gesagt»
  sagen() {
    const R = this.runde; if (!R) return; const item = R.item, lang = R.lang, bonus = (this.B.luftWortBasis ?? 60) + (this.B.luftWortProBuchstabe ?? 15) * R.letters.length;
    let fertig = false;
    const status = el('div', { class: 'info-zeile' }, t('lern_sag_wort'));
    const reihe = el('div', { class: 'knopf-reihe' });
    const ende = () => { if (fertig) return; fertig = true; this.g.stand.geld += bonus; SFX.wunsch(); this.g.hudAktualisieren(); this.L?.merken(item, true);
      status.textContent = '✅ ' + t('lern_richtig') + ' 🪙 +' + geld(bonus); toast(`✨ ${item.t} · 🪙 +${geld(bonus)}`, 3000);
      const ich = this.g.rakete?.aktiv ? this.g.rakete.pos : new THREE.Vector3(this.g.p.x, this.g.p.y + 1.5, this.g.p.z);
      for (let k = 0; k < 5; k++) setTimeout(() => this.funkenBei(ich.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4)), 30), k * 180);
      this.g.speichern(); setTimeout(() => { if (box.isConnected) schliessePanel(); }, 1600); };
    const nochmal = () => { const teile = this.L?.zerlegen(item, lang) || item.t; sprechblase('👂 ' + t('lern_hoer_nochmal', { x: teile }), 3500); sprichIn(teile.replace(/[-·]/g, ', '), lang, STIMME[lang], true); };
    const selbst = knopf('✅ ' + t('block_gesagt'), ende, 'gruen gross-mic');
    const mic = knopf('🎤 ' + t('lern_sprich'), async () => {
      mic.classList.add('hoert'); status.textContent = '👂 …';
      const g = await hoere(s => { status.textContent = '🗣️ ' + s; }, ERKENNUNG[lang], 3); mic.classList.remove('hoert');
      if (g.split('|').some(x => aehnlich(x, item.t))) ende();
      else { R.fehler++; status.textContent = g ? `🙂 ${t('lern_fast')} «${g.split('|')[0]}»` : t('nicht_verstanden'); nochmal(); if (R.fehler >= 2 && !selbst.isConnected) reihe.append(selbst); }
    }, 'gruen gross-mic');
    reihe.append(...(kannHoeren() ? [mic] : [selbst]));
    const box = el('div', { class: 'lern-box', dir: getLang() === 'ar' ? 'rtl' : 'ltr' },
      el('div', { class: 'lern-kopf' }, el('span', {}, '🔤 ' + t('luft_titel')), el('span', { class: 'lern-preis' }, '🪙 +' + geld(bonus))),
      el('div', { class: 'lern-wort', dir: 'auto' }, item.bild ? el('span', { class: 'lern-bild' }, item.bild + ' ') : '', item.t, item.s ? el('div', { class: 'lern-silben', dir: 'auto' }, item.s.replace(/-/g, ' · ')) : ''),
      knopf('🔊', () => sprichIn(item.t, lang, STIMME[lang]), 'blau lern-ohr'), status, reihe);
    panel('🔤 ' + t('luft_titel'), box, () => { this.runde = null; this.weg(false); this.banner(); this.danach?.(fertig); });
    setTimeout(() => sprichIn(item.t, lang, STIMME[lang]), 300);
  }
  weg(alles = true) {
    for (const s of this.liste) { s.parent?.remove(s); s.material.dispose(); } this.liste = [];
    if (alles) { for (const f of this.funken) { f.p.parent?.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); } this.funken = []; this.runde = null; this.banner(); }
  }
  get aktiv() { return !!this.runde; }
}

// Ballone mit Buchstaben über der Stadt: erreichbar durch Hochspringen (oder vom Dach). Läuft von selbst, immer wieder ein neues Wort.
export class StadtBallone {
  constructor(spiel, CFG) { this.g = spiel; this.w = new LuftWort(spiel, CFG); this.w.danach = () => this.spaeter(25000); this.CFG = CFG; }
  spaeter(ms) { clearTimeout(this.T); this.T = setTimeout(() => this.neu(), ms); }
  async neu() {
    const g = this.g; if (g.wo !== 'welt' || g.rakete?.aktiv || panelOffen() || g.film) { this.spaeter(8000); return; }
    const p = g.p, plaetze = []; let n = 0;
    while (plaetze.length < 12 && n++ < 400) { const a = Math.random() * 6.28, r = 7 + Math.random() * 18, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (g.stadt.frei(x, z) && plaetze.every(q => Math.hypot(q.x - x, q.z - z) > 3.5)) plaetze.push({ x, z }); }
    if (plaetze.length < 3) { this.spaeter(8000); return; }
    const ok = await this.w.start(g.welt, 'stadt', i => ({ ...plaetze[i % plaetze.length], y: 3.3 + (i % 3) * 0.6 })); // 3.3–4.5 m: nur mit Springen
    if (ok) sprechblase('🎈 ' + t('luft_ballone'), 4500); else this.spaeter(20000);
  }
  update(dt) {
    const g = this.g; if (g.wo !== 'welt') return;
    // Kopf auf Höhe p.y + 1.5; Ballone fängt man mit einem Sprung (oder im Auto gar nicht)
    if (this.w.aktiv && !g.imAuto) this.w.update(dt, new THREE.Vector3(g.p.x, g.p.y + 1.2, g.p.z), 1.6); else this.w.update(dt, new THREE.Vector3(1e9, 0, 0), 0);
    // zu weit weg: Ballone kommen mit
    if (this.w.aktiv && !this.w.runde.fertig && (this.pruefT = (this.pruefT || 0) + dt) > 3) { this.pruefT = 0; const s = this.w.liste.find(x => x.visible); if (s && Math.hypot(s.position.x - g.p.x, s.position.z - g.p.z) > 90) { this.w.weg(); this.spaeter(1500); } }
  }
}

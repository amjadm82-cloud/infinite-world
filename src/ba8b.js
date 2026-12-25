// Bauauftrag 8, Nachträge 4B, 5, 6, 9, 10 (nur Ryan und Adam, wo vermerkt):
// – Admin: JEDER Wunsch wird wahr (breite Erkennung DE/EN/AR, Unbekanntes → Wunsch-Geschenk mit dem Namen), Kinderfilter bleibt.
// – Magische Portale (Ryan GOLD, Adam BLAU) → magische Welt; danach sehr mächtig. WEISSES Portal → Wolken-Wunsch-Haus, macht stark.
//   REGENBOGEN-Portal (per Admin-Wunsch) → Superkräfte: fliegen, Superstärke, Supersprung, Titel «Boss des Universums».
// – Tanz per Name (eigene, erfundene Animation, speicherbar, im Wettbewerb nutzbar), Tanz-Duell (1000 Startgeld, Preis 1 Million),
//   Liegestütz-Duell (Tippen oder «eins, zwei, drei», Gewichte, Preis 1000). Niemand wird verletzt oder ausgelacht.
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, panelOffen, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich, sprichRolle } from './sound.js';
import { figur, mat, tier } from './models.js';
import { schildTextur } from './textures.js';
import { hoere, kannHoeren, HOER } from './ki.js';
import { TAENZE, EIGEN, tanzBewegung } from './wuensche7.js';
import { TXB, DINGE8, VERBOTEN8 } from './texte8b.js';

const tx = (k, v) => { const L = TXB[getLang()] || TXB.de; let s = L[k] ?? TXB.de[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.replaceAll('{' + a + '}', b); return s; };
// Fehler 24.12.: typische Hörfehler der Spracherkennung («fliegen» → «flee gun», «fly away» → «away») werden vor dem Filter korrigiert
const HOERFEHLER = [[/\b(flee|flea|fly|flie|flee?|free|fli|flye?)[ -]?guns?\b/g, 'fliegen'], [/\bflieg(e|en)?n?\b/g, 'fliegen'], [/^ ?(fly )?away ?$/g, 'fliegen'], [/\bflyaway\b/g, 'fly away']];
const norm = s => { let x = (s || '').toLowerCase().replace(/[.,!?;:«»"'()\-–]/g, ' ').replace(/\s+/g, ' ').trim(); for (const [re, n] of HOERFEHLER) x = x.replace(re, n); return ' ' + x + ' '; };
const PORTAL_FARBE = { gold: '#f5c542', blau: '#2f80ed', weiss: '#f4f8ff', regenbogen: '#ff5fa2' };

// ---------- Erkennung ----------
// Arabisch: ganzes Wort mit Vorsilben (و ف ب ل ك ال), damit z. B. «قدم» (Fuss) nicht als «دم» gilt
const AR_VOR = /^(?:[وفبلك]?(?:ال)?|لل)/;
export function verbotenWort(text) { const n = norm(text), tok = n.trim().split(' ');
  return VERBOTEN8.find(w => /[؀-ۿ]/.test(w) ? (w.includes(' ') ? n.includes(w) : tok.some(t => t === w || (t.endsWith(w) && AR_VOR.test(t.slice(0, -w.length)) && t.slice(0, -w.length).match(AR_VOR)[0] === t.slice(0, -w.length)))) : n.includes(' ' + w)) || null; }
const NETT = /(lustig|freundlich|nett|s(ü|ue)ss|lieb|witzig|funny|friendly|cute|silly|kind|لطيف|مضحك)/;
export function verboten(text) { const w = verbotenWort(text); if (!w) return false; // Papa (BA9): ein lustiges/freundliches Monster ist erlaubt
  if ((w === 'monster' || w === 'وحش') && NETT.test(norm(text))) { const ohne = norm(text).replace(/monster|وحش/g, ' '); return !!verbotenWort(ohne); } return true; }
// Fähigkeiten (fliegen, schnell, springen, unsichtbar, riesig, klein, Superkraft) – immer erlaubt, gehen vor allem anderen
const FAEHIG = [['fliegen', /\b(fliegen|fliege|flug(?!zeug|hafen)|fly|flying|flight|fly away)\b|طير|أطير|اطير|طيران/],
  ['unsichtbar', /\b(unsichtbar|invisible|unsichtbarkeit|invisibility)\b|مخفي|غير مرئي|اختفي|أختفي/],
  ['superkraft', /\b(superkraft|superkräfte|superkraefte|superheld|superpower|superpowers|superhero|super kraft|super power)\b|قوة خارقة|قوى خارقة|بطل خارق/],
  ['schnell', /\b(super ?schnell|schnell (rennen|laufen|sein|werden)|rennen|run fast|super ?fast|super ?speed|very fast|really fast)\b|سريع جدا|أركض بسرعة/],
  ['sprung', /\b(hoch springen|hochspringen|super ?sprung|super ?jump|jump high|high jump|weit springen)\b|أقفز عاليا|قفزة عالية/],
  ['riese', /\b(riesig|riesengross|riese werden|ein riese|gross werden|groß werden|giant|huge|be big|get big)\b|عملاق/],
  ['klein', /\b(klein werden|winzig|ganz klein|tiny|be small|get small|shrink)\b|صغير جدا/],
  ['stark', /\b(super ?stark|superstärke|stark sein|stark werden|super strong|super strength|be strong)\b|قوي جدا/]];
export function faehigkeit(text) { const n = norm(text); for (const [id, re] of FAEHIG) if (re.test(n)) return DINGE8.find(d => d.id === id) || null; return null; }
// Aus mehreren Erkennungs-Varianten («a|b|c») die beste wählen: Fähigkeit > bekannter Wunsch ohne Verbotenes > ohne Verbotenes > erste
export function besteVariante(roh, kennt) { const alt = [...new Set(String(roh || '').split('|').map(x => x.trim()).filter(Boolean))]; if (alt.length < 2) return alt[0] || '';
  return alt.find(a => faehigkeit(a)) || alt.find(a => !verboten(a) && kennt?.(a)) || alt.find(a => !verboten(a)) || alt[0]; }
export function erkenneBreit(text) {
  const n = norm(text); let best = null, bestL = 0;
  for (const d of DINGE8) for (const w of d.w) { const ok = /[؀-ۿ]/.test(w) ? n.includes(w) : n.includes(' ' + w); if (ok && w.length > bestL) { best = d; bestL = w.length; } }
  if (best) return { d: best, genau: true };
  // nächstpassend: gleicher Wortanfang (4 Buchstaben)
  const woerter = n.trim().split(' ').filter(x => x.length >= 4);
  for (const d of DINGE8) for (const w of d.w) for (const x of woerter) if (w.length >= 4 && (w.startsWith(x.slice(0, 4)) || x.startsWith(w.slice(0, 4)))) return { d, genau: false };
  return null;
}
// Emoji-Bild als Sprite (für Dinge ohne eigenes 3D-Modell)
function emojiSprite(icon, text, gross = 2.2) {
  const c = document.createElement('canvas'); c.width = 256; c.height = text ? 320 : 256; const g = c.getContext('2d');
  g.font = '200px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 128, 128);
  if (text) { g.font = 'bold 34px sans-serif'; g.fillStyle = 'rgba(20,20,40,0.75)'; g.fillRect(8, 262, 240, 50); g.fillStyle = '#fff'; g.fillText(text.slice(0, 16), 128, 288); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); s.scale.set(gross, gross * c.height / 256, 1); s.position.y = gross * c.height / 512 + 0.2; return s;
}
function gebaeudeModell(d, farbe) {
  const g = new THREE.Group(); const h = d.h || 6, w = d.b || 5;
  const haus = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat(farbe || d.farbe || '#e8d5b5', { r: 0.8 })); haus.position.y = h / 2; haus.castShadow = haus.receiveShadow = true; g.add(haus);
  const dach = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, h * 0.35, 4), mat('#b5523b', { r: 0.7 })); dach.position.y = h + h * 0.175; dach.rotation.y = Math.PI / 4; g.add(dach);
  for (let i = 0; i < Math.floor(h / 2.2); i++) for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), mat('#9fd3ff', { e: '#335577', ei: 0.4 })); f.position.set(s * w * 0.25, 1.6 + i * 2.2, w / 2 + 0.01); g.add(f); }
  const tuer = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.9), mat('#6b4423')); tuer.position.set(0, 0.95, w / 2 + 0.02); g.add(tuer);
  const sp = emojiSprite(d.icon, '', 2); sp.position.y = h + h * 0.4 + 1.2; g.add(sp);
  return g;
}
export function portalModell(art) {
  const g = new THREE.Group(); const f = PORTAL_FARBE[art] || '#f5c542';
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const grad = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  if (art === 'regenbogen') ['#ffffff', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'].forEach((fa, i, a) => grad.addColorStop(i / (a.length - 1), fa));
  else { grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.5, f); grad.addColorStop(1, art === 'weiss' ? '#bcd7ff' : '#1a1030'); }
  x.fillStyle = grad; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(128, 128, 20 + i * 22, i, i + 3.5); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.center.set(0.5, 0.5);
  const scheibe = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide })); scheibe.position.y = 1.6; g.add(scheibe);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 12, 48), mat(art === 'regenbogen' ? '#ffffff' : f, { e: f, ei: 1.2, m: 0.6, r: 0.25 })); ring.position.y = 1.6; g.add(ring);
  const licht = new THREE.PointLight(f, 6, 9); licht.position.set(0, 1.6, 0.6); g.add(licht);
  g.userData = { tex, art }; return g;
}

export function ba8bEinbauen(Spiel, CFG, E) {
  const P = Spiel.prototype;

  // ================= Admin: jeder Wunsch wird wahr =================
  const altAdmin = P.adminPanel;
  P.adminPanel = function () {
    altAdmin.call(this); const aus = $('admin-aus'); if (!aus) return;
    // eigene «geben»-Logik vor die alte schalten: Feld und Mikrofon neu belegen
    const feld = $('admin-feld'), mic = $('admin-mic'), gehoert = $('admin-gehoert');
    const geben = (text, quelle) => this.adminWunsch(text, quelle, aus, gehoert);
    if (feld) { const neu = feld.cloneNode(true); feld.replaceWith(neu); neu.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { geben(neu.value, 'tippen'); neu.value = ''; } });
      const pfeil = neu.nextSibling; if (pfeil?.tagName === 'BUTTON') { const p2 = pfeil.cloneNode(true); pfeil.replaceWith(p2); p2.onclick = () => { geben(neu.value, 'tippen'); neu.value = ''; }; } }
    if (mic) { const m2 = mic.cloneNode(true); mic.replaceWith(m2); m2.onclick = async () => { this.rayanWachStop?.(); m2.classList.add('hoert'); const x = await this.w7WunschHoeren(aus); m2.classList.remove('hoert'); geben(x, 'mikrofon'); }; }
  };
  // Ein Wunsch (Admin, Wolken-Haus): gibt true zurück, wenn etwas erschienen ist
  P.adminWunsch = function (text, quelle, aus, gehoert) {
    text = (text || '').trim(); if (gehoert) gehoert.textContent = text ? '🗣️ ' + this.ba8tx('admin_gehoert', { x: text }) : '';
    const sag = (m) => { if (aus) aus.textContent = m; sprich(null, m.replace(/^\S+\s/, '')); };
    if (!text) { this.adminLogSchreiben({ quelle, gehoert: '', erkannt: null }); { const m = '🤔 ' + this.ba8tx('admin_nichts_gehoert'); if (aus) aus.textContent = m; if (!window.__iwNichtsGesagt) { window.__iwNichtsGesagt = true; sprich(null, m.replace(/^\S+\s/, '')); } } return false; }
    const fk = faehigkeit(text);
    if (fk && !verboten(text)) { this.adminBreitErfuellen(fk, '', 1); this.adminLogSchreiben({ quelle, gehoert: text, erkannt: fk.id, typ: 'kraft', sichtbar: true }); this.adminZahl = (this.adminZahl || 0) + 1; this.adminErfuellt = (this.adminErfuellt || 0) + 1; sag(`✨ ${fk.icon} ${fk.name?.[getLang()] || fk.name?.de} – ${this.ba8tx7('erschienen')}`); return true; }
    if (verboten(text)) { this.wunschAblehnen(text, quelle); this.adminLogSchreiben({ quelle, gehoert: text, erkannt: 'verboten', wort: verbotenWort(text) }); sag('🙅 ' + tx('nicht_erlaubt')); return false; }
    // 1) die normalen Wünsche (Hund, Krone, Auto, Schloss …)
    const r = this.w7Erkennen(text);
    if (r) { const { n, farbe } = this.adminVariante(r.d, r.farbe); const icon = this.wunschErfuellen(r.d, farbe); const gr = this.adminErscheinen(r.d, farbe, n);
      this.adminLogSchreiben({ quelle, gehoert: text, erkannt: r.d.id, typ: r.d.typ, farbe, nummer: n, sichtbar: !!gr || ['auto', 'hausstufe', 'rakete'].includes(r.d.typ) });
      SFX.wunsch(); this.w7Funken?.(); this.adminZahl = (this.adminZahl || 0) + 1; this.adminErfuellt = (this.adminErfuellt || 0) + 1;
      sag(`✨ ${icon} ${n > 1 ? this.ba8tx('admin_neu', { x: r.d.icon, n }) : ''} ${this.ba8tx7('erschienen')}`.replace(/\s+/g, ' ')); return true; }
    // 2) breite Liste: Gebäude, Fahrzeuge, Fabelwesen, Portale, Fähigkeiten, Geld …
    const b = erkenneBreit(text); const d = b?.d || { id: 'geschenk', icon: '🎁', typ: 'objekt' };
    this.adminZaehler = this.adminZaehler || {}; const n = (this.adminZaehler[d.id + (b ? '' : text)] = (this.adminZaehler[d.id + (b ? '' : text)] || 0) + 1);
    const name = b ? (d.name?.[getLang()] || d.name?.de || text) : text;
    this.adminBreitErfuellen(d, name, n);
    this.adminLogSchreiben({ quelle, gehoert: text, erkannt: d.id, typ: d.typ, genau: !!b?.genau, nummer: n, sichtbar: true });
    SFX.wunsch(); this.w7Funken?.(); this.adminZahl = (this.adminZahl || 0) + 1; this.adminErfuellt = (this.adminErfuellt || 0) + 1;
    sag(`✨ ${d.icon} ${name}${n > 1 ? ' Nr. ' + n : ''} – ${this.ba8tx7('erschienen')}`); return true;
  };
  P.adminBreitErfuellen = function (d, name, n) {
    const st = this.stand;
    if (d.typ === 'kraft') { this.kraftGeben(d.kraft); return; }
    if (d.typ === 'geld') { st.geld += d.betrag || 1000000; this.hudAktualisieren(); this.speichern(); return; }
    if (d.typ === 'portal') { this.portalSetzen(d.portal, true); return; }
    const sc = this.wo === 'welt' ? this.welt : this.innen?.scene; if (!sc) return;
    let o;
    if (d.typ === 'gebaeude') o = gebaeudeModell(d, null);
    else if (d.tier) o = tier(d.tier, null);
    else o = new THREE.Group();
    if (!d.tier && d.typ !== 'gebaeude') o.add(emojiSprite(d.icon, d.typ === 'objekt' && d.id === 'geschenk' ? name : '', d.gross || 2.2));
    if (d.horn) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 10), mat('#f5c542', { e: '#ffcf4a', ei: 0.6 })); h.position.set(0, 1.25, 0.55); h.rotation.x = 0.6; o.add(h); }
    const gr = new THREE.Group(); gr.add(o);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.typ === 'gebaeude' ? 3.5 : 0.9, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; gr.add(ring);
    const ab = (d.typ === 'gebaeude' ? (this.wo === 'welt' ? 9 : 4) : 2.6) + (n % 3) * 0.6, seit = (n % 2 ? 1 : -1) * 0.8, p = this.p;
    gr.position.set(p.x + Math.sin(p.rot) * ab + Math.cos(p.rot) * seit, 0, p.z + Math.cos(p.rot) * ab - Math.sin(p.rot) * seit); gr.rotation.y = p.rot + Math.PI;
    if (d.typ === 'gebaeude' && this.wo === 'innen') gr.scale.setScalar(0.3);
    const zielS = gr.scale.x; gr.scale.setScalar(0.01); sc.add(gr);
    this.adminDinge = (this.adminDinge || []).filter(x => x.gr.parent); this.adminDinge.push({ gr, ring, t: 0, sc, id: d.id, typ: d.typ, ziel: zielS });
    while (this.adminDinge.length > 16) { const alt = this.adminDinge.shift(); alt.gr.parent?.remove(alt.gr); }
  };
  // Pop-Animation auch für skalierte Gebäude
  const altDU = P.adminDingeUpdate;
  P.adminDingeUpdate = function (dt) { altDU.call(this, dt); for (const a of this.adminDinge || []) if (a.ziel && a.ziel !== 1) { const s = Math.min(1, a.t / 0.5); a.gr.scale.setScalar(a.ziel * (s < 1 ? s : 1)); } this.portaleUpdate?.(dt); this.kraftUpdate?.(dt); };

  // ================= Kräfte =================
  P.kraftGeben = function (k) {
    const st = this.stand; const kr = st.ba8Kraft = { ...(st.ba8Kraft || {}) };
    if (k === 'maechtig') Object.assign(kr, { schnell: 1.6, sprung: 2, gross: 1.15, stark: true });
    else if (k === 'stark') Object.assign(kr, { stark: true, sprung: Math.max(kr.sprung || 1, 1.4) });
    else if (k === 'super') Object.assign(kr, { fliegen: true, stark: true, sprung: 2.5, schnell: Math.max(kr.schnell || 1, 1.8), titel: true, gross: 1.15 });
    else if (k === 'fliegen') kr.fliegen = true; else if (k === 'schnell') kr.schnell = 1.8; else if (k === 'sprung') kr.sprung = 2.5; else if (k === 'gross') kr.gross = 1.4; else if (k === 'klein') kr.gross = 0.7; else if (k === 'unsichtbar') kr.unsichtbarBis = Date.now() + 90000;
    this.kraftAnwenden(); this.speichern(); SFX.wunsch();
    const m = '⚡ ' + tx('kraft_' + k); sprechblase(m, 5000); sprich(null, tx('kraft_' + k));
  };
  P.kraftAnwenden = function () {
    const kr = this.stand.ba8Kraft || {}; this.fig.group.scale.setScalar(kr.gross || 1);
    const unsicht = (kr.unsichtbarBis || 0) > Date.now(); if (unsicht !== !!this.figUnsichtbar) { this.figUnsichtbar = unsicht; this.fig.group.traverse(o => { if (o.isMesh && o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (unsicht) { m.userData.altOp ??= m.opacity; m.userData.altTr ??= m.transparent; m.transparent = true; m.opacity = 0.22; } else if (m.userData.altOp != null) { m.opacity = m.userData.altOp; m.transparent = m.userData.altTr; } m.needsUpdate = true; } } });
      clearTimeout(this.unsichtT); if (unsicht) this.unsichtT = setTimeout(() => this.kraftAnwenden(), kr.unsichtbarBis - Date.now() + 50); }
    if (kr.titel && !this.titelSchild) { this.titelSchild = this.namensSchild(this.fig.group, '👑 ' + tx('boss'), '#7b2cbf'); this.titelSchild.scale.set(2.6, 0.62, 1); this.titelSchild.position.y = 2.75; }
    let leiste = $('kraft-leiste'); const zeigen = kr.fliegen && this.wo === 'welt';
    if (zeigen && !leiste) { leiste = el('div', { class: 'kraft-leiste', id: 'kraft-leiste' });
      const hoch = el('button', { class: 'kraft-knopf', id: 'k-hoch' }, '⬆️'), runter = el('button', { class: 'kraft-knopf', id: 'k-runter' }, '⬇️');
      const halt = (b, w) => { b.addEventListener('pointerdown', e => { e.preventDefault(); this.flugRichtung = w; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (this.flugRichtung === w) this.flugRichtung = 0; }); };
      halt(hoch, 1); halt(runter, -1); leiste.append(el('div', { class: 'kraft-titel' }, '🦸'), hoch, runter); document.body.append(leiste); }
    if (leiste) leiste.hidden = !zeigen;
    const chip = $('kraft-chip') || (() => { const c = el('div', { class: 'kraft-chip', id: 'kraft-chip' }); $('hud')?.append(c); return c; })();
    const t2 = [unsicht && '👻', kr.fliegen && '🦸', kr.stark && '💪', kr.sprung > 1 && '🦘', kr.schnell > 1 && '⚡', kr.gross > 1 && '⬆️'].filter(Boolean).join(' '); chip.textContent = t2; chip.hidden = !t2;
  };
  const altSpringen = P.springen;
  P.springen = function () { const vor = this.p.vy; altSpringen.call(this); const kr = this.stand.ba8Kraft; if (kr?.sprung > 1 && this.p.vy > vor) this.p.vy *= Math.sqrt(kr.sprung); if (kr?.fliegen && this.wo === 'welt' && !this.imAuto) { this.flugH = Math.max(this.flugH || 0, this.p.y + 2); } };
  const altFuss = P.zuFuss;
  P.zuFuss = function (dt) {
    const kr = this.stand.ba8Kraft; const B = CFG.bewegung; const l0 = B.laufen, s0 = B.sprint, li0 = B.laufenInnen;
    if (kr?.schnell > 1) { B.laufen *= kr.schnell; if (B.sprint) B.sprint *= kr.schnell; B.laufenInnen *= Math.min(1.3, kr.schnell); }
    try { altFuss.call(this, dt); } finally { B.laufen = l0; B.sprint = s0; B.laufenInnen = li0; }
    if (kr?.fliegen && this.wo === 'welt' && !this.sitz) {
      this.flugH = Math.max(0, Math.min(60, (this.flugH || 0) + (this.flugRichtung || 0) * 6 * dt));
      if (this.flugH > 0.05) { this.p.y = this.flugH; this.p.vy = 0; this.fig.group.position.y = this.flugH; this.fig.group.rotation.x = this.p.tempo > 0.5 ? 0.5 : 0.1; this.geflogen = Math.max(this.geflogen || 0, this.flugH); }
      else this.fig.group.rotation.x = 0;
    }
  };
  P.kraftUpdate = function () { if ((this.kraftT = (this.kraftT || 0) + 1) % 30 === 0) { const l = $('kraft-leiste'); const z = !!this.stand.ba8Kraft?.fliegen && this.wo === 'welt'; if (l && l.hidden === z) l.hidden = !z; } };

  // ================= Portale =================
  P.meinePortalFarbe = function () { return this.sp.id === 'adam' ? 'blau' : 'gold'; };
  P.portalSetzen = function (art, vorMir) {
    if (!this.istRA?.()) return null; this.portale = this.portale || [];
    const sc = this.wo === 'welt' ? this.welt : this.innen?.scene; if (!sc) return null;
    const o = portalModell(art); let x, z, rot;
    if (vorMir) { x = this.p.x + Math.sin(this.p.rot) * 4; z = this.p.z + Math.cos(this.p.rot) * 4; rot = this.p.rot + Math.PI; }
    else return null;
    o.position.set(x, 0, z); o.rotation.y = rot; sc.add(o);
    const p = { art, x, z, rot, o, sc, wo: this.wo }; this.portale.push(p); this.portalZahl = (this.portalZahl || 0) + 1; return p;
  };
  P.portaleAufstellen = function () {
    if (!this.istRA?.() || CFG.ba8?.portale === false) return; this.portale = (this.portale || []).filter(p => p.wo !== 'welt');
    const h = this.meinHaus(); if (!h) return;
    const seite = { x: h.nz, z: -h.nx };
    for (const [art, s] of [[this.meinePortalFarbe(), 1], ['weiss', -1]]) {
      const x = h.x + h.nx * 6 + seite.x * s * 4, z = h.z + h.nz * 6 + seite.z * s * 4; const o = portalModell(art); o.position.set(x, 0, z); o.rotation.y = Math.atan2(h.nx, h.nz); this.welt.add(o);
      this.portale.push({ art, x, z, o, sc: this.welt, wo: 'welt' }); }
  };
  P.portaleImHaus = function (innen) {
    if (!this.istRA?.() || CFG.ba8?.portale === false) return; this.portale = (this.portale || []).filter(p => p.wo === 'welt');
    for (const [art, x] of [[this.meinePortalFarbe(), -2.6], ['weiss', 2.6]]) { const o = portalModell(art); o.scale.setScalar(0.75); o.position.set(x, 0, -0.6); innen.scene.add(o); this.portale.push({ art, x, z: -0.6, o, sc: innen.scene, wo: 'innen' }); innen.block(x, -0.75, 1.6, 0.3); }
  };
  P.portaleUpdate = function (dt) { for (const p of this.portale || []) { const t = p.o.userData.tex; if (t) t.rotation += dt * 1.5; } };
  P.portalNah = function () { const sc = this.wo === 'welt' ? this.welt : this.innen?.scene; return (this.portale || []).find(p => p.sc === sc && Math.hypot(p.x - this.p.x, p.z - this.p.z) < 2.2) || null; };
  P.portalAktion = function () { const p = this.portalNah(); if (!p) return null; return { text: '✨ ' + tx('portal_rein_' + p.art), f: () => this.portalRein(p.art) }; };
  P.portalRein = function (art) {
    SFX.wunsch(); this.portalBesuche = (this.portalBesuche || 0) + 1;
    if (this.wo === 'innen') { this.raus(); }
    const welt = art === 'weiss' ? 'wolken' : art === 'regenbogen' ? 'regenbogen' : 'magie';
    const p = this.p; const o = { id: 'portal-' + welt, x: p.x, z: p.z, nx: -Math.sin(p.rot), nz: -Math.cos(p.rot), def: { id: 'portal-' + welt, welt8: welt, portal: art, name: { de: tx('welt_' + welt) }, icon: '✨', raum: welt === 'wolken' ? [26, 22] : [60, 60] } };
    this.betreten(o);
  };

  // magische Welten bauen (statt Wänden: Himmel, Inseln, Brücken …)
  const altInnenBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    if (o?.def?.welt8) { this.welt8Bauen(innen, o.def); return; }
    altInnenBau.call(this, innen, o);
    if (o?.eigen && innen?.moebel8) this.portaleImHaus(innen);
  };
  P.welt8Bauen = function (innen, def) {
    const sc = innen.scene, W = innen.W, D = innen.D; const art = def.welt8;
    for (const ch of [...sc.children]) if (ch.isMesh) sc.remove(ch);
    sc.background = new THREE.Color(art === 'wolken' ? '#bfe3ff' : art === 'regenbogen' ? '#2b1055' : '#3a1f6b');
    sc.fog = new THREE.Fog(sc.background, 40, 140);
    const sterne = new THREE.BufferGeometry(); const pos = []; for (let i = 0; i < 700; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.4, r = 110; pos.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r + 5, Math.sin(a) * Math.cos(b) * r); }
    sterne.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (art !== 'wolken') sc.add(new THREE.Points(sterne, new THREE.PointsMaterial({ color: '#fff7d6', size: 0.7 })));
    innen.welt8 = { art, wesen: [], kisten: [], deko: [] };
    if (art === 'wolken') return this.wolkenHausBauen(innen);
    // Hauptinsel
    const insel = new THREE.Mesh(new THREE.BoxGeometry(W, 1.2, D), mat('#5cc96b', { r: 0.9 })); insel.position.y = -0.6; insel.receiveShadow = true; sc.add(insel);
    const fels = new THREE.Mesh(new THREE.ConeGeometry(W * 0.72, 18, 8), mat('#7a5c8e', { r: 1 })); fels.rotation.x = Math.PI; fels.rotation.y = Math.PI / 8; fels.position.y = -10.2; sc.add(fels);
    // schwebende Inseln und Regenbogen-Brücken
    const regenbogen = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'];
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, r = 48 + (i % 3) * 8; const g = new THREE.Group(); const top = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 1, 14), mat(i % 2 ? '#79d98a' : '#9be7a8')); g.add(top);
      const u = new THREE.Mesh(new THREE.ConeGeometry(5, 8, 10), mat('#8d6fa8')); u.rotation.x = Math.PI; u.position.y = -4.5; g.add(u); g.position.set(Math.cos(a) * r, 4 + (i % 3) * 5, Math.sin(a) * r); sc.add(g); innen.welt8.deko.push({ g, y0: g.position.y, t: i });
      const bogen = new THREE.Group(); regenbogen.forEach((f, k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r / 2 - 4 + k * 0.5, 0.25, 6, 40, Math.PI), mat(f, { e: f, ei: 0.4 })); bogen.add(t); });
      if (i % 2 === 0) { bogen.position.set(Math.cos(a) * r / 2, 0, Math.sin(a) * r / 2); bogen.rotation.y = -a; sc.add(bogen); } }
    // leuchtende Bäume
    for (let i = 0; i < 14; i++) { const x = (Math.random() - 0.5) * (W - 10), z = (Math.random() - 0.5) * (D - 16); if (Math.abs(x) < 5 && z > 10) continue; const b = new THREE.Group();
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 8), mat('#6b4a8a')); st.position.y = 1.2; b.add(st);
      const f = ['#7cf5ff', '#ff9bf0', '#fff27a', '#9effa1'][i % 4]; const k = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), mat(f, { e: f, ei: 0.7, r: 0.4 })); k.position.y = 3.2; b.add(k);
      b.position.set(x, 0, z); sc.add(b); innen.block(x, z, 0.8, 0.8); }
    // freundliche Fabelwesen: sprechende Eule, kleiner Drache, Einhorn
    const eule = new THREE.Group(); eule.add(emojiSprite('🦉', '', 1.6)); eule.position.set(-6, 0, -4); sc.add(eule);
    const drache = new THREE.Group(); drache.add(emojiSprite('🐉', '', 2.2)); drache.position.set(7, 0, -9); sc.add(drache);
    const einhorn = tier('pony', '#f8f4ff'); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 10), mat('#f5c542', { e: '#ffcf4a', ei: 0.7 })); horn.position.set(0, 1.25, 0.55); horn.rotation.x = 0.6; einhorn.add(horn); einhorn.position.set(-10, 0, 6); sc.add(einhorn);
    innen.welt8.wesen.push({ o: eule, id: 'eule', x: -6, z: -4 }, { o: drache, id: 'drache', x: 7, z: -9, fliegt: true }, { o: einhorn, id: 'einhorn', x: -10, z: 6 });
    for (const w of innen.welt8.wesen) innen.punkte.push({ x: w.x, z: w.z + 1.6, r: 2.2, welt8: 'wesen', wesen: w.id });
    // Schatzkisten mit Spielgeld
    [[12, 4], [-14, -14], [18, -16]].forEach(([x, z], i) => { const k = new THREE.Group(); const kb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.8), mat('#8b5a2b')); kb.position.y = 0.35; k.add(kb);
      const dk = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.25, 0.84), mat('#f5c542', { m: 0.7, r: 0.3 })); dk.position.y = 0.82; k.add(dk); k.position.set(x, 0, z); sc.add(k); innen.block(x, z, 1.2, 0.8);
      const kiste = { k, dk, x, z, offen: false, i }; innen.welt8.kisten.push(kiste); innen.punkte.push({ x, z: z + 1.3, r: 1.8, welt8: 'kiste', kiste }); });
    // Zauberstab auf einem Sockel
    const so = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1, 12), mat('#e8e2ff')); so.position.set(4, 0.5, 2); sc.add(so); innen.block(4, 2, 0.9, 0.9);
    const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 8), mat('#5b3a87')); stab.position.set(4, 1.4, 2); stab.rotation.z = 0.4; sc.add(stab); const spitze = emojiSprite('✨', '', 0.6); spitze.position.set(4.2, 1.8, 2); sc.add(spitze);
    innen.punkte.push({ x: 4, z: 3.2, r: 1.8, welt8: 'stab' });
    if (art === 'regenbogen') { const s = new THREE.Group(); s.add(emojiSprite('⚡', tx('superkraefte'), 3)); s.position.set(0, 0, -6); sc.add(s); innen.punkte.push({ x: 0, z: -4.6, r: 2.4, welt8: 'superkraft' }); }
    // Rück-Portal am Ausgang
    const rueck = portalModell(def.portal || 'gold'); rueck.position.set(0, 0, D / 2 - 0.4); rueck.rotation.y = Math.PI; sc.add(rueck); innen.welt8.rueck = rueck;
    innen.start.set(0, 0, D / 2 - 4); this.welt8Knopf(true);
  };
  P.wolkenHausBauen = function (innen) {
    const sc = innen.scene, W = innen.W, D = innen.D;
    for (let i = 0; i < 40; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 3, 12, 10), mat('#ffffff', { r: 1 })); const a = Math.random() * 6.28, r = 20 + Math.random() * 40; w.position.set(Math.cos(a) * r, -3 + Math.random() * 6, Math.sin(a) * r); w.scale.y = 0.6; sc.add(w); }
    const boden = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.75, W * 0.7, 1.4, 28), mat('#ffffff', { r: 1 })); boden.position.y = -0.7; sc.add(boden);
    // helles Wolken-Haus: weisse Säulen, goldenes Dach, Kissen
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.5, 12), mat('#f7f3ea')); s.position.set(Math.cos(a) * 7, 2.25, Math.sin(a) * 6 - 2); sc.add(s); }
    const dach = new THREE.Mesh(new THREE.ConeGeometry(9, 2.5, 24), mat('#f5c542', { m: 0.6, r: 0.3 })); dach.position.set(0, 5.6, -2); sc.add(dach);
    for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), mat(['#ffd1dc', '#cde7ff', '#fff3b0', '#d7f9d0', '#e9d5ff'][i])); k.scale.y = 0.45; k.position.set(-3 + i * 1.5, 0.3, -5); sc.add(k); }
    const st = new THREE.Group(); st.add(emojiSprite('🎤', tx('wolken_sprich'), 2.4)); st.position.set(0, 0, -3.2); sc.add(st);
    innen.punkte.push({ x: 0, z: -1.6, r: 3, welt8: 'wolkenwunsch' });
    const rueck = portalModell('weiss'); rueck.position.set(0, 0, D / 2 - 0.4); rueck.rotation.y = Math.PI; sc.add(rueck); innen.welt8.rueck = rueck;
    this.wolkenWuensche = []; this.welt8Knopf(true);
    setTimeout(() => { if (this.innen === innen) this.wolkenHoeren(); }, 1200); // freihändig: gleich zuhören
  };
  P.welt8Knopf = function (zeigen) {
    let b = $('k-nach-hause'); if (!b && zeigen) { b = el('button', { class: 'aufstehen-knopf nach-hause-knopf', id: 'k-nach-hause' }, '🏠 ' + tx('nach_hause')); b.onclick = () => this.raus(); document.body.append(b); }
    if (b) b.hidden = !zeigen;
  };
  // freihändiges Zuhören im Wolken-Haus: solange man drin ist, wird jeder Satz ein Wunsch
  P.wolkenHoeren = async function () {
    if (this.wolkenHoertGerade || !kannHoeren()) return; this.wolkenHoertGerade = true;
    const anzeige = () => $('wolken-anzeige') || (() => { const d = el('div', { class: 'wolken-anzeige', id: 'wolken-anzeige' }); document.body.append(d); return d; })();
    try {
      while (this.wo === 'innen' && this.innen?.welt8?.art === 'wolken') {
        anzeige().textContent = '👂 ' + tx('wolken_sprich');
        const x = await this.wunschHoerenBest(z => { anzeige().textContent = '🗣️ ' + z.split('|')[0]; });
        if (!(this.wo === 'innen' && this.innen?.welt8?.art === 'wolken')) break;
        if (x && x.trim()) this.wolkenWunsch(x.trim()); else await new Promise(r => setTimeout(r, 900)); // Pause bei Stille
      }
    } finally { this.wolkenHoertGerade = false; $('wolken-anzeige')?.remove(); }
  };
  P.wunschAblehnen = function (text, quelle) { const e = { zeit: new Date().toISOString(), quelle, gehoert: text, wort: verbotenWort(text) }; (this.ablehnungen8 ||= []).push(e); if (this.ablehnungen8.length > 50) this.ablehnungen8.shift(); console.info('[Wunsch abgelehnt]', e); };
  P.wunschHoerenBest = async function (onZ) { const roh = await hoere(onZ, undefined, 3); const t = besteVariante(roh, x => !!(this.w7Erkennen(x) || erkenneBreit(x)?.genau)); this.letzteVarianten = roh; return t; };
  P.w7WunschHoeren = async function (ausgabe) { ausgabe.textContent = '👂 ' + this.ba8tx7('sprich_wunsch'); return kannHoeren() ? await this.wunschHoerenBest(z => { ausgabe.textContent = '🗣️ ' + z.split('|')[0]; }) : ''; };
  P.wolkenWunsch = function (text) {
    const a = $('wolken-anzeige'); const fk = faehigkeit(text);
    if (verboten(text)) { this.wunschAblehnen(text, 'wolken'); this.adminLogSchreiben?.({ quelle: 'wolken', gehoert: text, erkannt: 'verboten', wort: verbotenWort(text) }); if (a) a.textContent = '🙅 ' + tx('nicht_erlaubt'); sprich(null, tx('nicht_erlaubt')); return false; }
    const r = fk ? null : this.w7Erkennen(text); const b = fk ? { d: fk, genau: true } : r ? null : erkenneBreit(text);
    const eintrag = r ? { normal: r } : { breit: b?.d || { id: 'geschenk', icon: '🎁', typ: 'objekt' }, name: b ? (b.d.name?.[getLang()] || b.d.name?.de) : text };
    this.wolkenWuensche.push(eintrag); this.adminLogSchreiben?.({ quelle: 'wolken', gehoert: text, erkannt: r?.d.id || eintrag.breit.id });
    const icon = r ? r.d.icon : eintrag.breit.icon; if (a) a.textContent = '✨ ' + icon + ' ' + tx('wolken_wird_wahr'); sprich(null, tx('wolken_wird_wahr')); SFX.wunsch();
    // Vorschau im Wolken-Haus
    const sp = emojiSprite(icon, '', 1.4); sp.position.set(-4 + (this.wolkenWuensche.length % 8) * 1.2, 1.2, -6.5); this.innen.scene.add(sp); return true;
  };
  // Raus aus einer Portal-Welt: Kräfte, Wünsche draussen, Knopf weg
  const altRaus = P.raus;
  P.raus = function () {
    const w8 = this.innen?.welt8, port = this.innenOrt?.def?.portal; const r = altRaus.apply(this, arguments);
    if (w8 && this.wo === 'welt') {
      this.welt8Knopf(false); this.portalRueck = (this.portalRueck || 0) + 1;
      if (port === 'gold' || port === 'blau') this.kraftGeben('maechtig'); else if (port === 'weiss') this.kraftGeben('stark');
      if (w8.art === 'wolken' && this.wolkenWuensche?.length) { const liste = this.wolkenWuensche; this.wolkenWuensche = [];
        liste.forEach((e, i) => { setTimeout(() => { if (e.normal) { const { n, farbe } = this.adminVariante(e.normal.d, e.normal.farbe); this.wunschErfuellen(e.normal.d, farbe); this.adminErscheinen(e.normal.d, farbe, n + i); } else this.adminBreitErfuellen(e.breit, e.name, i + 1); this.wolkenDraussen = (this.wolkenDraussen || 0) + 1; }, 300 + i * 250); }); }
      this.kraftAnwenden();
    }
    return r;
  };
  P.welt8Aktion = function (pkt) {
    const w = this.innen?.welt8; if (!w) return null;
    if (pkt.welt8 === 'wesen') { const texte = { eule: 'eule_sagt', drache: 'drache_sagt', einhorn: 'einhorn_sagt' }; return { text: '💬 ' + tx('reden_mit_' + pkt.wesen), f: () => { const m = tx(texte[pkt.wesen]); sprechblase((pkt.wesen === 'eule' ? '🦉 ' : pkt.wesen === 'drache' ? '🐉 ' : '🦄 ') + m, 6000); sprichRolle(m, { pitch: pkt.wesen === 'drache' ? 1.3 : 1.1, rate: 1 }, getLang()); this.wesenGesprochen = (this.wesenGesprochen || 0) + 1; } }; }
    if (pkt.welt8 === 'kiste') { const k = pkt.kiste; if (k.offen) return null; return { text: '🧰 ' + tx('kiste_oeffnen'), f: () => { k.offen = true; k.dk.rotation.x = -1.2; k.dk.position.set(0, 1.0, -0.35); this.stand.geld += 1000; this.hudAktualisieren(); this.speichern(); SFX.muenze(); sprechblase('🪙 +1000', 3000); this.kistenOffen = (this.kistenOffen || 0) + 1; } }; }
    if (pkt.welt8 === 'stab') return { text: '🪄 ' + (this.zauberstab ? tx('zaubern') : tx('stab_nehmen')), f: () => { if (!this.zauberstab) { this.zauberstab = true; SFX.wunsch(); sprechblase('🪄 ' + tx('stab_hast'), 4000); return; } this.zauberBlock(); } };
    if (pkt.welt8 === 'superkraft') return { text: '⚡ ' + tx('superkraefte'), f: () => this.kraftGeben('super') };
    if (pkt.welt8 === 'wolkenwunsch') return { text: '🎤 ' + tx('wolken_sprich'), f: () => this.wolkenHoeren() };
    return null;
  };
  P.zauberBlock = function () {
    const sc = this.innen?.scene; if (!sc) return; const f = ['#ff5fa2', '#7cf5ff', '#fff27a', '#9effa1', '#c792ea'][(this.zauberZahl || 0) % 5];
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(f, { e: f, ei: 0.4 })); const x = this.p.x + Math.sin(this.p.rot) * 2, z = this.p.z + Math.cos(this.p.rot) * 2;
    b.position.set(Math.round(x), 0.5 + ((this.zauberZahl || 0) % 3), Math.round(z)); sc.add(b); this.zauberZahl = (this.zauberZahl || 0) + 1; SFX.klick?.();
  };

  // ================= Tanz per Name (eigene Animation) =================
  P.eigeneTaenzeLaden = function () { const liste = this.stand.w7?.eigeneTaenze || []; for (const d of liste) if (!TAENZE.some(x => x.id === d.id)) TAENZE.push({ ...d, preis: 0, eigen: true }); };
  P.tanzErfinden = function (name) {
    name = (name || '').trim().slice(0, 24); if (!name) return null; if (verboten(name)) { toast('🙅 ' + tx('nicht_erlaubt')); return null; }
    const st = this.stand; st.w7.eigeneTaenze = st.w7.eigeneTaenze || []; let d = st.w7.eigeneTaenze.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!d) { let h = 7; for (const c of name) h = (h * 31 + c.codePointAt(0)) >>> 0; d = { id: 'e' + h.toString(36), name, icon: ['💫', '🌀', '🔥', '⚡', '🎵', '🌈'][h % 6], seed: h, punkte: 8 + (h % 3) }; st.w7.eigeneTaenze.push(d); }
    if (!TAENZE.some(x => x.id === d.id)) TAENZE.push({ ...d, preis: 0, eigen: true }); st.w7.tanz = d.id; this.speichern(); return d;
  };
  // Buchstaben-Posen: Arme (links, rechts) und Beine – erfunden, keine Emotes aus anderen Spielen
  const POSE = { L: [Math.PI, -Math.PI / 2, 0], T: [Math.PI / 2, -Math.PI / 2, 0], Y: [2.5, -2.5, 0], V: [2.5, -2.5, 0], I: [Math.PI, -Math.PI, 0], X: [2.4, -2.4, 0.35], O: [2.8, -2.8, 0], A: [0.5, -0.5, 0.35], M: [2.2, -2.2, 0.2], K: [2.4, -0.6, 0.3] };
  EIGEN.tanz = (a, t, dt) => {
    const d = TAENZE.find(x => x.id === a.tanz); if (!d?.eigen) return; const f = a.fig, g = f.group, s = d.seed || 1;
    const takt = 1.6 + (s % 5) * 0.35, schlag = Math.floor(t * takt), phase = (t * takt) % 1;
    const buchst = (d.name.match(/[A-Za-zÄÖÜ]/) || ['O'])[0].toUpperCase(); const pose = POSE[buchst] || [2 + (s % 7) * 0.15, -(1 + (s % 5) * 0.3), (s % 3) * 0.15];
    f.update(dt, 0, false);
    const zug = [(schlag + s) % 4];
    if (schlag % 2 === 0) { f.arme[0].rotation.z = pose[0]; f.arme[1].rotation.z = pose[1]; f.beine[0].rotation.z = pose[2]; f.beine[1].rotation.z = -pose[2]; g.position.y = Math.sin(phase * Math.PI) * 0.15; }
    else { const art = zug[0]; f.arme[0].rotation.z = Math.sin(t * 9) * 1.2 + 1; f.arme[1].rotation.z = -Math.sin(t * 9 + 1) * 1.2 - 1;
      if (art === 0) g.rotation.y = phase * Math.PI * 2; else if (art === 1) g.position.y = Math.sin(phase * Math.PI) * 0.6; else if (art === 2) g.rotation.z = Math.sin(t * 10) * 0.25; else { g.position.x += Math.sin(t * 6) * 0.02; g.rotation.y = Math.sin(t * 6) * 0.8; } }
  };
  const altTanzPanel = P.tanzPanel;
  P.tanzPanel = function () {
    altTanzPanel.call(this); const inh = $('panel-inhalt'); if (!inh) return;
    const feld = el('input', { type: 'text', class: 'rayan-feld', id: 'tanz-name', dir: 'auto', placeholder: tx('tanz_name_ph') }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') neu(feld.value); });
    const neu = (x) => { const d = this.tanzErfinden(x); if (d) { SFX.wunsch(); toast('💃 ' + tx('tanz_neu', { x: d.name }), 3000); this.tanzPanel(); } };
    const mic = knopf('🎤', async () => { mic.classList.add('hoert'); const x = await hoere(z => { feld.value = z; }); mic.classList.remove('hoert'); if (x) neu(x); }, 'gruen'); mic.id = 'tanz-name-mic';
    const zeigen = knopf('▶️ ' + tx('tanz_zeigen'), () => { const id = this.stand.w7.tanz; schliessePanel(); this.tanzVorfuehren(id); }, 'blau'); zeigen.id = 'tanz-zeigen';
    const duell = knopf('🕺 ' + tx('duell_tanz'), () => this.duellPanel('tanz'), 'gruen'); duell.id = 'tanz-duell-knopf';
    inh.append(el('div', { class: 'h2' }, '✍️ ' + tx('tanz_erfinden')), el('div', { class: 'knopf-reihe' }, ...(kannHoeren() ? [mic] : []), feld, knopf('➤', () => neu(feld.value), 'blau')), el('div', { class: 'knopf-reihe' }, zeigen, duell));
  };
  // Tanz vorführen: die eigene Figur tanzt in der Welt
  P.tanzVorfuehren = function (id, sek = 8) { this.vorTanz = { a: { fig: this.fig, tanz: id }, t: 0, bis: sek }; this.vorTanzZahl = (this.vorTanzZahl || 0) + 1; };

  // ================= Duelle (Tanz und Liegestütze) =================
  P.duellPanel = function (art) {
    const st = this.stand, preis = art === 'tanz' ? 1000 : 0;
    const gegner = [['polizist', '👮 ' + tx('g_polizist')], ['lina', '👧 Lina'], ['noah', '👦 Noah']];
    let wahl = 'polizist';
    const reihe = el('div', { class: 'knopf-reihe' }); const zeichnen = () => reihe.replaceChildren(...gegner.map(([id, n]) => { const b = knopf(n, () => { wahl = id; zeichnen(); }, wahl === id ? 'blau' : ''); b.id = 'gegner-' + id; return b; }));
    zeichnen(); const info = el('div', { class: 'info-zeile', id: 'duell-info' }, tx(art === 'tanz' ? 'duell_tanz_info' : 'duell_lieg_info'));
    const los = knopf(art === 'tanz' ? `🪙 ${tx('duell_bezahlen')}` : `💪 ${tx('duell_lieg_los')}`, () => {
      if (preis && st.geld < preis) { info.textContent = '🙂 ' + tx('zu_wenig_duell'); sprich(null, tx('zu_wenig_duell')); return; }
      if (preis) { st.geld -= preis; this.hudAktualisieren(); }
      schliessePanel(); art === 'tanz' ? this.tanzDuellStart(wahl) : this.liegeDuellStart(wahl); }, 'gruen bank-gross'); los.id = 'duell-los';
    panel((art === 'tanz' ? '🕺 ' + tx('duell_tanz') : '💪 ' + tx('duell_lieg')), el('div', {}, info, el('div', { class: 'h2' }, tx('gegner_waehlen')), reihe, el('div', { class: 'knopf-reihe' }, los)));
  };
  const gegnerFigur = (id) => { if (id === 'polizist') { const f = figur({ shirt: '#1f3a68', hose: '#18202c', haare: '#3a2a1c', tee: '#dfe6ee' }); f.setKleider?.({ hut: 'kappe', hutFarbe: '#1f3a68' }); return { f, n: tx('g_polizist') }; }
    const i = id === 'lina' ? 0 : 1; return { f: figur({ shirt: ['#e74c3c', '#27ae60'][i], hose: '#333', haare: ['#5a3825', '#111'][i], haut: ['#f1c27d', '#8d5524'][i], maedchen: i === 0 }), n: id === 'lina' ? 'Lina' : 'Noah' }; };
  const buehneBauen = (farbe) => {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(farbe); sc.add(new THREE.HemisphereLight('#ffffff', '#403060', 1.4)); const d = new THREE.DirectionalLight('#fff', 1.4); d.position.set(4, 8, 6); sc.add(d);
    const boden = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.3, 0.5, 40), mat('#3d2a7a')); boden.position.y = -0.25; sc.add(boden);
    const zuschauer = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875); const z = figur({ shirt: ['#e67e22', '#16a085', '#8e44ad', '#2980b9', '#c0392b', '#f1c40f'][i % 6], hose: '#333', haare: ['#3a2a1c', '#111', '#c68642'][i % 3], maedchen: i % 2 === 0 });
      z.group.position.set(-6.4 + i * 1.6, 0.0, -4.2 - (i % 2) * 0.9 + Math.sin(a) * 0.3); z.group.rotation.y = 0; sc.add(z.group); zuschauer.push(z); }
    const kam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100); kam.position.set(0, 3.6, 10.5); kam.lookAt(0, 1.2, 0);
    return { sc, kam, zuschauer };
  };
  const duellHud = (titel) => { $('duell-hud')?.remove(); const h = el('div', { class: 'tanz-hud duell-hud', id: 'duell-hud' }, el('div', { class: 'tanz-titel', id: 'duell-titel' }, titel), el('div', { class: 'applaus', id: 'applaus' }, el('div', { class: 'applaus-balken', id: 'applaus-ich' }), el('div', { class: 'applaus-balken gegner', id: 'applaus-gegner' })), el('div', { class: 'tanz-punkte', id: 'duell-punkte' }), el('div', { class: 'knopf-reihe', id: 'duell-knoepfe' })); document.body.append(h); return h; };

  P.tanzDuellStart = function (gid) {
    const B = buehneBauen('#170f33'); const st = this.stand, k = st.kleider || {};
    const ich = figur({ shirt: k.shirt || this.sp.jacke || this.sp.farbe, hose: k.hose || '#22262e', haare: this.sp.haare, haut: this.sp.haut, maedchen: this.istMaedchen?.() }); ich.group.position.set(-2, 0, 0); B.sc.add(ich.group);
    const g = gegnerFigur(gid); g.f.group.position.set(2, 0, 0); B.sc.add(g.f.group);
    const meine = TAENZE.filter(d => d.eigen || st.w7.taenze?.includes(d.id) || this.istRA()); const gegnerT = TAENZE.filter(d => !d.eigen);
    const runden = CFG.ba8?.duellRunden ?? 3, zuege = [];
    for (let i = 0; i < runden; i++) { zuege.push({ ich: true, tanz: (meine.filter(d => d.eigen)[i] || meine[(i * 3 + 2) % meine.length]).id }); zuege.push({ ich: false, tanz: gegnerT[(i * 2 + 3) % gegnerT.length].id }); }
    duellHud('🕺 ' + tx('duell_tanz')); this.ba8Vollbild(true);
    this.duell = { art: 'tanz', ...B, ich, g, zuege, dran: 0, t: 0, punkte: { ich: 0, gegner: 0 }, ende: false };
  };
  P.duellFrame = function (dt) {
    const D = this.duell; D.t += dt; D.kam.aspect = innerWidth / innerHeight; D.kam.updateProjectionMatrix();
    if (D.art === 'tanz') this.tanzDuellFrame(dt); else this.liegeDuellFrame(dt);
    this.renderer.render(D.sc, D.kam);
  };
  P.tanzDuellFrame = function (dt) {
    const D = this.duell, z = D.zuege[D.dran], sek = CFG.ba8?.duellSek ?? 4.5;
    for (const zu of D.zuschauer) { zu.update(dt, 0, false); zu.group.position.y = D.jubel > 0 ? Math.abs(Math.sin(D.t * 10 + zu.group.position.x)) * 0.35 : 0; if (D.jubel > 0) zu.winken(D.t + zu.group.position.x); }
    D.jubel = Math.max(0, (D.jubel || 0) - dt);
    if (!z) { if (!D.ende) this.duellEnde(); D.ich.update(dt, 0, false); D.g.f.update(dt, 0, false); if (D.sieger === 'ich') tanzBewegung({ fig: D.ich, tanz: 'huepfer' }, D.t, dt); else if (D.sieger === 'gegner') tanzBewegung({ fig: D.g.f, tanz: 'huepfer' }, D.t, dt); return; }
    const wer = z.ich ? D.ich : D.g.f, anderer = z.ich ? D.g.f : D.ich; anderer.update(dt, 0, false); anderer.group.rotation.set(0, 0, 0); anderer.group.position.y = 0;
    tanzBewegung({ fig: wer, tanz: z.tanz }, D.t, dt); wer.group.position.x = z.ich ? -2 : 2;
    const td = TAENZE.find(d => d.id === z.tanz); $('duell-titel').textContent = `${z.ich ? '⭐ ' + this.spielerName(this.sp) : '👮 ' + D.g.n}: ${td.icon} ${td.name || this.ba8tx7('tanz_' + td.id)}`;
    if (D.t > sek) {
      const glueck = CFG.ba8?.duellSieg; let p = Math.round((td.punkte || 6) * 9 + Math.random() * 18 + (z.ich && td.eigen ? 8 : 0));
      if (glueck === 'ich') p = z.ich ? 99 : 60; else if (glueck === 'gegner') p = z.ich ? 60 : 99;
      D.punkte[z.ich ? 'ich' : 'gegner'] += p; D.jubel = 1.8; SFX.muenze?.();
      const max = Math.max(1, D.punkte.ich, D.punkte.gegner); $('applaus-ich').style.width = (D.punkte.ich / max * 100) + '%'; $('applaus-gegner').style.width = (D.punkte.gegner / max * 100) + '%';
      $('duell-punkte').textContent = `👏 ${this.spielerName(this.sp)} ${D.punkte.ich} · ${D.g.n} ${D.punkte.gegner}`;
      wer.group.rotation.set(0, 0, 0); wer.group.position.y = 0; D.dran++; D.t = 0;
    }
  };
  P.duellEnde = function () {
    const D = this.duell; D.ende = true; const st = this.stand; const preis = D.art === 'tanz' ? 1000000 : 1000;
    const sieg = D.punkte.ich >= D.punkte.gegner; D.sieger = sieg ? 'ich' : 'gegner';
    if (sieg) { st.geld += preis; SFX.wunsch(); this.hudAktualisieren(); this.speichern(); }
    const m = sieg ? tx(D.art === 'tanz' ? 'duell_sieg_tanz' : 'duell_sieg_lieg', { n: D.g.n, x: geld(preis) }) : tx('duell_gegner_sieg', { n: D.g.n });
    $('duell-titel').textContent = (sieg ? '🏆 ' : '🤝 ') + m; sprichRolle(m, { pitch: 1, rate: 1 }, getLang());
    this.duellErgebnis = { art: D.art, sieg, preis: sieg ? preis : 0, punkte: { ...D.punkte } };
    $('duell-knoepfe').replaceChildren(Object.assign(knopf('✅ ' + this.ba8tx7('fertig'), () => this.duellSchluss(), 'gruen'), { id: 'duell-fertig' }));
  };
  P.duellSchluss = function () { this.duell = null; $('duell-hud')?.remove(); this.ba8Vollbild(false); this.hudAktualisieren(); };
  // Vollbild-Modi (Duell, Gesprächszimmer): Welt-Knöpfe ausblenden
  P.ba8Vollbild = function (an) { document.body.classList.toggle('ba8-vollbild', !!an); };

  // Liegestütze: Tippen im Takt oder «eins, zwei, drei» sagen; Gewichte = mehr Punkte
  const ZAHLEN = /\b(eins|zwei|drei|vier|fünf|fuenf|sechs|sieben|acht|neun|zehn|one|two|three|four|five|six|seven|eight|nine|ten|\d+|واحد|اثنان|اثنين|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)\b/giu;
  P.liegeDuellStart = function (gid) {
    const B = buehneBauen('#10263a'); const k = this.stand.kleider || {};
    const matte = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.06, 1.4), mat('#2e86de', { r: 0.9 })); matte.position.set(0, 0.03, 0.6); B.sc.add(matte);
    const ich = figur({ shirt: k.shirt || this.sp.jacke || this.sp.farbe, hose: k.hose || '#22262e', haare: this.sp.haare, haut: this.sp.haut, maedchen: this.istMaedchen?.() }); B.sc.add(ich.group);
    const g = gegnerFigur(gid); B.sc.add(g.f.group);
    const gew = new THREE.Group(); ich.group.add(gew);
    B.kam.position.set(0, 3.2, 7.5); B.kam.lookAt(0, 0.6, 0);
    duellHud('💪 ' + tx('duell_lieg')); this.ba8Vollbild(true);
    this.duell = { art: 'lieg', ...B, ich, g, gew, kg: 0, dran: 'ich', t: 0, punkte: { ich: 0, gegner: 0 }, zahl: { ich: 0, gegner: 0 }, hoch: { ich: 0, gegner: 0 }, kraft: CFG.ba8?.gegnerKraft ?? (8 + Math.floor(Math.random() * 6)), ende: false };
    this.liegeKnoepfe();
    if (kannHoeren() && CFG.ba8?.liegeSprache !== false) this.liegeHoeren();
  };
  P.liegeKnoepfe = function () {
    const D = this.duell; const r = $('duell-knoepfe'); if (!r) return;
    const tipp = knopf('💪 ' + tx('liegestuetz'), () => this.liegeEins(), 'gruen bank-gross'); tipp.id = 'lieg-tipp';
    const plus = knopf('🏋️ +5 kg', () => { if (D.dran !== 'ich' || D.kg >= 30) return; D.kg += 5; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 18), mat('#2b2b2b', { m: 0.6, r: 0.4 })); s.position.set(0, 1.05 + D.gew.children.length * 0.075, -0.2); s.rotation.x = Math.PI / 2; D.gew.add(s); $('duell-punkte').textContent = this.liegeText(); SFX.klick?.(); }, 'blau'); plus.id = 'lieg-gewicht';
    const fertig = knopf('✋ ' + tx('lieg_fertig'), () => { if (D.dran === 'ich') { D.dran = 'gegner'; D.t = 0; r.replaceChildren(); } }, ''); fertig.id = 'lieg-fertig';
    r.replaceChildren(tipp, plus, fertig); $('duell-punkte').textContent = this.liegeText();
  };
  P.liegeText = function () { const D = this.duell; return `💪 ${this.spielerName(this.sp)}: ${D.zahl.ich} (${D.punkte.ich} ${tx('punkte')}) · 🏋️ ${D.kg} kg  |  ${D.g.n}: ${D.zahl.gegner}`; };
  P.liegeEins = function () {
    const D = this.duell; if (!D || D.dran !== 'ich' || D.ende) return; const jetzt = performance.now(); if (jetzt - (D.letzt || 0) < 250) return; D.letzt = jetzt;
    D.zahl.ich++; D.punkte.ich += 1 + D.kg / 10; D.hoch.ich = 1; SFX.klick?.(); $('duell-punkte').textContent = this.liegeText();
  };
  P.liegeHoeren = async function () {
    while (this.duell?.art === 'lieg' && this.duell.dran === 'ich' && !this.duell.ende) {
      const x = await hoere(() => {}); if (!(this.duell?.dran === 'ich') || HOER.blockiert) break;
      const n = (x || '').match(ZAHLEN)?.length || 0; for (let i = 0; i < n; i++) { this.duell.letzt = 0; this.liegeEins(); }
      if (!n) await new Promise(r => setTimeout(r, 600));
    }
  };
  // Pose: Liegestütz (Körper gestreckt, Arme nach unten)
  const liegePose = (f, x, hoch) => { const g = f.group; f.update(0.016, 0, false); const y = 0.28 + hoch * 0.3; g.position.set(x, y, -0.4); g.rotation.set(Math.PI / 2 - Math.atan2(y, 1.45) * 0.9, 0, 0); f.arme[0].rotation.x = f.arme[1].rotation.x = -Math.PI / 2 + 0.15; f.arme[0].rotation.z = f.arme[1].rotation.z = 0; };
  P.liegeDuellFrame = function (dt) {
    const D = this.duell, sek = CFG.ba8?.liegeSek ?? 12;
    for (const zu of D.zuschauer) { zu.update(dt, 0, false); if (D.jubel > 0) { zu.winken(D.t + zu.group.position.x); zu.group.position.y = Math.abs(Math.sin(D.t * 9 + zu.group.position.x)) * 0.3; } else zu.group.position.y = 0; }
    D.jubel = Math.max(0, (D.jubel || 0) - dt);
    D.hoch.ich = Math.max(0, D.hoch.ich - dt * 2.5);
    if (D.dran === 'ich') { liegePose(D.ich, -1.3, 1 - D.hoch.ich); D.g.f.update(dt, 0, false); D.g.f.group.position.set(1.8, 0, 1.2); D.g.f.group.rotation.set(0, -0.4, 0); $('duell-titel').textContent = `💪 ${this.spielerName(this.sp)} – ${Math.max(0, Math.ceil(sek - D.t))} s`;
      if (D.t > sek) { D.dran = 'gegner'; D.t = 0; $('duell-knoepfe').replaceChildren(); } return; }
    if (D.dran === 'gegner') { D.ich.group.rotation.set(0, 0.3, 0); D.ich.group.position.set(-1.8, 0, 1.2); D.ich.arme[0].rotation.x = D.ich.arme[1].rotation.x = 0; D.ich.update(dt, 0, false);
      const takt = 0.8; const n = Math.floor(D.t / takt); const ziel = D.punkte.ich; liegePose(D.g.f, 1.3, Math.abs(Math.sin(D.t / takt * Math.PI)));
      if (n > D.zahl.gegner) { D.zahl.gegner = n; D.punkte.gegner = n; $('duell-punkte').textContent = this.liegeText(); }
      $('duell-titel').textContent = `💪 ${D.g.n}: ${D.zahl.gegner}`;
      if (D.zahl.gegner >= D.kraft || D.punkte.gegner > ziel) { D.dran = 'fertig'; D.t = 0; D.jubel = 2.5;
        if (D.punkte.gegner <= ziel) { const m = tx('uff'); sprechblase('😅 ' + m, 5000); sprichRolle(m, { pitch: 0.9, rate: 1 }, getLang()); D.g.f.group.rotation.set(-Math.PI / 2, 0, 0); D.g.f.group.position.set(1.3, 0.16, 0.5); D.lacht = true; } } return; }
    if (D.dran === 'fertig') { if (D.lacht) { D.g.f.group.position.y = 0.16 + Math.abs(Math.sin(D.t * 14)) * 0.03; } if (D.t > 1.5 && !D.ende) { this.duellEnde(); } }
  };

  // ================= Modus-Haken, Aktionen, Start =================
  const altModus = P.w7Modus;
  P.w7Modus = function (dt) {
    if (this.duell) { this.duellFrame(dt); return true; }
    if (this.vorTanz) { const v = this.vorTanz; v.t += dt; tanzBewegung(v.a, v.t, dt); v.a.fig.group.position.x = this.p.x; v.a.fig.group.position.z = this.p.z; this.kameraUpdate(dt); this.renderer.render(this.wo === 'welt' ? this.welt : this.innen.scene, this.kamera);
      if (v.t > v.bis) { this.vorTanz = null; const g = this.fig.group; g.rotation.set(0, this.p.rot, 0); g.position.set(this.p.x, this.p.y, this.p.z); this.fig.arme[0].rotation.z = this.fig.arme[1].rotation.z = 0; this.fig.beine[0].rotation.z = this.fig.beine[1].rotation.z = 0; } return true; }
    return altModus.call(this, dt);
  };
  const altWelt = P.w7WeltAktion;
  P.w7WeltAktion = function (pos) {
    const p = this.portalAktion(); if (p) return p;
    const a = altWelt.call(this, pos); if (a) return a;
    // Polizist zum Duell herausfordern (an der Wache)
    const o = this.polizeiOrt?.(); if (o && Math.hypot(o.x - pos.x, o.z - pos.z) < 18 && !this.stand.gesucht) return { text: '🕺 ' + tx('duell_herausfordern'), f: () => this.duellWahl() };
    return null;
  };
  P.duellWahl = function () { panel('🏆 ' + tx('duelle'), el('div', { class: 'knopf-reihe' }, Object.assign(knopf('🕺 ' + tx('duell_tanz'), () => this.duellPanel('tanz'), 'blau'), { id: 'wahl-tanz' }), Object.assign(knopf('💪 ' + tx('duell_lieg'), () => this.duellPanel('lieg'), 'gruen'), { id: 'wahl-lieg' }))); };
  const altInnenA = P.w7InnenAktion;
  P.w7InnenAktion = function (pkt) { if (pkt.welt8) return this.welt8Aktion(pkt); return altInnenA.call(this, pkt); };
  const altStart = P.w7Start;
  P.w7Start = function () {
    altStart.call(this); this.eigeneTaenzeLaden(); this.kraftAnwenden();
    if (this.istRA?.()) setTimeout(() => this.portaleAufstellen(), 500);
    // ⋯-Menü: Duelle
    const alt = this.bau?.mehrPanel?.bind(this.bau); if (alt && !this.bau.__ba8) { this.bau.__ba8 = true; this.bau.mehrPanel = (...a) => { alt(...a); const inh = $('panel-inhalt'); inh?.append(el('div', { class: 'knopf-reihe' }, Object.assign(knopf('🏆 ' + tx('duelle'), () => this.duellWahl(), 'blau'), { id: 'mehr-duelle' }))); }; }
  };
}

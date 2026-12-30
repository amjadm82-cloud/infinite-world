// Version 12.1 (27.12.2026) – Rückmeldung Ryan zu 12.0:
// 1) Kamera drinnen: nah hinter/über der Figur; alles, was zwischen Kamera und Figur steht (Wand, Dach, Fels, Möbel), wird durchsichtig.
// 2) GPS/Karte auch in Häusern (zeigt den Ort draussen, Ziel wählen → Route; Beamen geht direkt hinaus).
// 3) Hol-Ball echt: Ball fliegt, springt und rollt; trifft er einen Gegenstand, leuchtet der auf → «Hol!» (Knopf oder Mikrofon) → er fliegt zu dir.
// 4) Mal-Stift: das Spiel ERKENNT die Zeichnung (DoodleNet, offline, 345 Dinge) und baut ein echtes 3D-Objekt. Unbekanntes (z. B. «67»)
//    wird eine 3D-Statue der Zeichnung. Im Gefängnis: Gefängnis zeichnen + grosses rotes X → frei – NUR wenn Papa den Schalter einschaltet (Standard aus).
// 5) Neue Kraft «Zurückspul-Kraft» (zweite Chance): spult die letzten Sekunden zurück und macht die letzte Kraft-Tat rückgängig.
// 6) Flughafen: jedes Land der Welt – ins Mikrofon sagen oder tippen → «Möchtest du dieses Land?» mit Flagge → Reiseziel.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { hoere, HOER } from './ki.js';
import { mat, auto as autoModell, hund as hundModell, tier as tierModell, eigenesHaus, raketenModell, figur } from './models.js';
import { KRAEFTE12 } from './ba12c.js';
import { LAENDER } from './ba12b.js';

const T = {
  de: { getroffen: 'Getroffen: {x}! Tippe auf «Zurückholen» oder sag «Hol!»', werfen: 'Werfen', werfen_info: 'Tippe auf «Werfen» oder wisch nach oben – der Ball fliegt los!', daneben: 'Daneben! Wirf nochmal.', hol: 'Zurückholen', geholt: '{x} ist zu dir geflogen!', ding: 'Gegenstand',
    schaue: 'Ich schaue mir dein Bild an …', ist: 'Ich glaube, das ist {x}! Jetzt ist es echt.', statue: 'Das kenne ich noch nicht – ich mache eine Statue aus deinem Bild!', anders: 'Nein, es ist …', statue_k: 'Statue',
    frei_mal: 'Du hast das Gefängnis weggezaubert – du bist frei!', frei_aus: 'Gefängnis wegzeichnen geht nur, wenn Papa oder Mama es in den Einstellungen erlauben.',
    zurueck: 'Zurückspul-Kraft', zurueck_ok: 'Zurückgespult – zweite Chance!', zurueck_nix: 'Es gibt noch nichts zum Zurückspulen.',
    anderes_land: 'Anderes Land sagen', land_tippen: 'Land tippen …', land_frage: 'Möchtest du dieses Land?', ja: 'Ja', nein: 'Nein', land_unbekannt: 'Dieses Land kenne ich nicht. Sag es nochmal oder tippe es.', willkommen: 'Willkommen in {x}!',
    malflucht_titel: '✏️ Gefängnis wegzeichnen', malflucht_info: 'Wenn eingeschaltet: Wer im Gefängnis das Gefängnis zeichnet und ein grosses rotes X darüber malt, ist frei. (Standard: aus)' },
  en: { getroffen: 'Hit: {x}! Tap «Fetch back» or say «Fetch!»', werfen: 'Throw', werfen_info: 'Tap «Throw» or swipe up – the ball flies!', daneben: 'Missed! Throw again.', hol: 'Fetch back', geholt: '{x} flew to you!', ding: 'thing',
    schaue: 'Let me look at your picture …', ist: 'I think this is {x}! Now it is real.', statue: 'I do not know this yet – I will make a statue of your picture!', anders: 'No, it is …', statue_k: 'Statue',
    frei_mal: 'You magicked the prison away – you are free!', frei_aus: 'Drawing the prison away only works if Mum or Dad allow it in the settings.',
    zurueck: 'Rewind power', zurueck_ok: 'Rewound – second chance!', zurueck_nix: 'Nothing to rewind yet.',
    anderes_land: 'Say another country', land_tippen: 'Type a country …', land_frage: 'Do you want this country?', ja: 'Yes', nein: 'No', land_unbekannt: 'I do not know this country. Say it again or type it.', willkommen: 'Welcome to {x}!',
    malflucht_titel: '✏️ Draw away the prison', malflucht_info: 'If on: whoever draws the prison and a big red X over it while in prison is free. (Default: off)' },
  ar: { getroffen: 'أصبت: {x}! اضغط «أعِده» أو قل «أحضِر!»', werfen: 'ارمِ', werfen_info: 'اضغط «ارمِ» أو اسحب للأعلى – فتطير الكرة!', daneben: 'لم تصب! ارمِ مرة أخرى.', hol: 'أعِده', geholt: 'طار {x} إليك!', ding: 'شيء',
    schaue: 'دعني أنظر إلى رسمتك …', ist: 'أظن أن هذا {x}! الآن أصبح حقيقياً.', statue: 'لا أعرف هذا بعد – سأصنع تمثالاً من رسمتك!', anders: 'لا، إنه …', statue_k: 'تمثال',
    frei_mal: 'أخفيت السجن بالسحر – أنت حر!', frei_aus: 'محو السجن بالرسم ممكن فقط إذا سمح ماما أو بابا في الإعدادات.',
    zurueck: 'قوة الإرجاع', zurueck_ok: 'رجعنا – فرصة ثانية!', zurueck_nix: 'لا يوجد شيء لإرجاعه بعد.',
    anderes_land: 'قل بلداً آخر', land_tippen: 'اكتب بلداً …', land_frage: 'هل تريد هذا البلد؟', ja: 'نعم', nein: 'لا', land_unbekannt: 'لا أعرف هذا البلد. قله مرة أخرى أو اكتبه.', willkommen: 'أهلاً في {x}!',
    malflucht_titel: '✏️ محو السجن بالرسم', malflucht_info: 'إذا كان مفعلاً: من يرسم السجن وعليه علامة X حمراء كبيرة وهو في السجن يصبح حراً. (افتراضياً: مطفأ)' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const sag = (m, icon = '🌟', ms = 4000) => { sprechblase(icon + ' ' + m, ms); sprich(null, m); };

// ---------------- Mal-Stift: Erkennung → 3D ----------------
// DoodleNet-Klassen → eigene Kategorien (mit Namen in 3 Sprachen). Waffen werden zum Zauberstab.
const KAT = {
  auto: { n: ['ein Auto', 'a car', 'سيارة'], e: '🚗', k: 'car police_car firetruck ambulance pickup_truck truck van bus school_bus tractor' },
  haus: { n: ['ein Haus', 'a house', 'بيت'], e: '🏠', k: 'house barn church castle hospital lighthouse windmill' },
  hund: { n: ['ein Hund', 'a dog', 'كلب'], e: '🐶', k: 'dog' }, katze: { n: ['eine Katze', 'a cat', 'قطة'], e: '🐱', k: 'cat lion tiger' },
  hase: { n: ['ein Hase', 'a rabbit', 'أرنب'], e: '🐰', k: 'rabbit' }, pony: { n: ['ein Pferd', 'a horse', 'حصان'], e: '🐴', k: 'horse zebra camel' },
  vogel: { n: ['ein Vogel', 'a bird', 'طائر'], e: '🦜', k: 'bird parrot duck owl flamingo swan penguin' }, schildkroete: { n: ['eine Schildkröte', 'a turtle', 'سلحفاة'], e: '🐢', k: 'sea_turtle snail' },
  fisch: { n: ['ein Fisch', 'a fish', 'سمكة'], e: '🐟', k: 'fish shark whale dolphin' }, rakete: { n: ['eine Rakete', 'a rocket', 'صاروخ'], e: '🚀', k: 'rocket' },
  flugzeug: { n: ['ein Flugzeug', 'an airplane', 'طائرة'], e: '✈️', k: 'airplane helicopter' }, boot: { n: ['ein Boot', 'a boat', 'قارب'], e: '⛵', k: 'sailboat cruise_ship speedboat canoe' },
  baum: { n: ['ein Baum', 'a tree', 'شجرة'], e: '🌳', k: 'tree palm_tree bush' }, blume: { n: ['eine Blume', 'a flower', 'زهرة'], e: '🌸', k: 'flower house_plant' },
  sonne: { n: ['eine Sonne', 'a sun', 'شمس'], e: '☀️', k: 'sun' }, stern: { n: ['ein Stern', 'a star', 'نجمة'], e: '⭐', k: 'star' }, mond: { n: ['ein Mond', 'a moon', 'قمر'], e: '🌙', k: 'moon' },
  wolke: { n: ['eine Wolke', 'a cloud', 'غيمة'], e: '☁️', k: 'cloud' }, mensch: { n: ['ein Mensch', 'a person', 'إنسان'], e: '🧍', k: 'face smiley_face yoga angel' },
  teddy: { n: ['ein Teddy', 'a teddy', 'دبدوب'], e: '🧸', k: 'teddy-bear bear panda' }, torte: { n: ['eine Torte', 'a cake', 'كعكة'], e: '🎂', k: 'birthday_cake cake' },
  eis: { n: ['ein Eis', 'an ice cream', 'بوظة'], e: '🍦', k: 'ice_cream' }, krone: { n: ['eine Krone', 'a crown', 'تاج'], e: '👑', k: 'crown' },
  ball: { n: ['ein Ball', 'a ball', 'كرة'], e: '⚽', k: 'soccer_ball basketball baseball' }, apfel: { n: ['ein Apfel', 'an apple', 'تفاحة'], e: '🍎', k: 'apple strawberry pear' },
  schneemann: { n: ['ein Schneemann', 'a snowman', 'رجل ثلج'], e: '⛄', k: 'snowman' }, fahrrad: { n: ['ein Fahrrad', 'a bicycle', 'دراجة'], e: '🚲', k: 'bicycle' },
  zauberstab: { n: ['ein Zauberstab', 'a magic wand', 'عصا سحرية'], e: '🪄', k: 'pencil marker crayon paintbrush syringe sword axe knife rifle' },
  fernseher: { n: ['ein Fernseher', 'a TV', 'تلفاز'], e: '📺', k: 'television laptop computer' }
};
const KLASSE_ZU_KAT = {}; for (const [id, d] of Object.entries(KAT)) for (const k of d.k.split(' ')) KLASSE_ZU_KAT[k] = id;
const katName = (id) => { const i = { de: 0, en: 1, ar: 2 }[getLang()] ?? 0; return KAT[id]?.n[i] || id; };

let MODELL = null, KLASSEN = null;
async function modellLaden() {
  if (MODELL) return MODELL;
  if (!window.tf) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/tf.min.js'; s.onload = res; s.onerror = rej; document.head.append(s); });
  KLASSEN = (await (await fetch('vendor/doodlenet/class_names.txt')).text()).trim().split('\n').map(x => x.trim());
  MODELL = await window.tf.loadLayersModel('vendor/doodlenet/model.json'); return MODELL;
}
// Striche → 28×28 (weiss auf schwarz, zugeschnitten, dicke Linien) wie die Trainingsbilder
export function bildFuerModell(striche) {
  const pts = striche.flatMap(s => s.p); if (!pts.length) return null;
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const g = Math.max(x1 - x0, y1 - y0, 20), pad = g * 0.12, S = 112;
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  const k = S / (g + 2 * pad), ox = (g - (x1 - x0)) / 2 + pad - x0, oy = (g - (y1 - y0)) / 2 + pad - y0;
  x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = S / 28 * 2.2;
  for (const s of striche) { x.beginPath(); s.p.forEach(([a, b], i) => i ? x.lineTo((a + ox) * k, (b + oy) * k) : x.moveTo((a + ox) * k, (b + oy) * k)); if (s.p.length === 1) x.lineTo((s.p[0][0] + ox) * k + 0.1, (s.p[0][1] + oy) * k); x.stroke(); }
  const c2 = document.createElement('canvas'); c2.width = c2.height = 28; const x2 = c2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(c, 0, 0, 28, 28);
  const d = x2.getImageData(0, 0, 28, 28).data, out = new Float32Array(784); for (let i = 0; i < 784; i++) out[i] = d[i * 4] / 255; return out;
}
export async function erkenne(striche) {
  const px = bildFuerModell(striche); if (!px) return [];
  const m = await modellLaden(); const tf = window.tf;
  const p = tf.tidy(() => m.predict(tf.tensor(px, [1, 28, 28, 1])).dataSync());
  return [...p].map((v, i) => ({ klasse: KLASSEN[i], p: v, kat: KLASSE_ZU_KAT[KLASSEN[i]] })).sort((a, b) => b.p - a.p);
}
// Grosses rotes X über einer Zeichnung? (zwei rote, gegenläufige Diagonalen, die das Bild überspannen)
export function rotesX(striche) {
  const rot = s => /^#e53935$/i.test(s.f); const rest = striche.filter(s => !rot(s)), r = striche.filter(rot); if (!rest.length || r.length < 1) return false;
  const all = rest.flatMap(s => s.p), bx = [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))];
  const w = bx[1] - bx[0], h = bx[3] - bx[2]; let fall = false, steig = false;
  const pruef = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(dx) < w * 0.45 || Math.abs(dy) < h * 0.45) return; if (dx * dy > 0) fall = true; else steig = true; };
  for (const s of r) { if (s.p.length < 2) continue; // ein Strich kann auch beide Diagonalen enthalten (in einem Zug)
    const n = s.p.length, m = Math.floor(n / 2); pruef(s.p[0], s.p[n - 1]); if (n > 6) { pruef(s.p[0], s.p[m]); pruef(s.p[m], s.p[n - 1]); } }
  return fall && steig;
}

export function ba12dEinbauen(Spiel, CFG, E) {
  const P = Spiel.prototype; const _box = new THREE.Box3();
  const sc = g => g.wo === 'welt' ? g.welt : g.innen?.scene;
  const fx = (g, e) => (g.ba9Effekte ||= []).push({ t: 0, ...e });
  const vor = (g, d) => ({ x: g.p.x + Math.sin(g.p.rot || 0) * d, z: g.p.z + Math.cos(g.p.rot || 0) * d });
  const darf = g => !!g.istRA?.();
  const undo = (g, f) => { (g.ba12Undo ||= []).push({ t: Date.now(), f }); if (g.ba12Undo.length > 10) g.ba12Undo.shift(); };

  // ================= 2) GPS/Karte auch drinnen =================
  const altGps = P.gpsOeffnen;
  P.gpsOeffnen = function () {
    if (this.wo === 'welt') return altGps.call(this);
    const a = this.aussenPos || { x: this.p.x, z: this.p.z, rot: 0 };
    const freunde = [...this.freunde.values()].filter(f => f.daten?.ort === 'welt').map(f => ({ x: f.daten.x, z: f.daten.z, name: f.name, farbe: f.farbe }));
    const tt = (k, v) => (window.__iwT ? window.__iwT(k, v) : k);
    this.karte.oeffne(this.ortFuerGps(), { x: a.x, z: a.z, rot: a.rot || 0, farbe: this.sp.farbe }, freunde,
      o => { this.ba12NaviVonDrinnen(o); this.karte.zeichne(); setTimeout(() => this.karte.schliesse(), 900); },
      o => { this.karte.schliesse(); this.raus(); this.beamen(o); }, this.ba12T || tt);
    this.ba12GpsDrinnen = (this.ba12GpsDrinnen || 0) + 1;
  };
  P.ba12NaviVonDrinnen = function (o) {
    const a = this.aussenPos; if (!a || !o) return false;
    const echt = { x: this.p.x, z: this.p.z }; this.p.x = a.x; this.p.z = a.z; const war = this.wo; this.wo = 'welt';
    try { this.navigiere(o); } finally { this.wo = war; this.p.x = echt.x; this.p.z = echt.z; }
    return !!this.navi.route;
  };

  // ================= 3) Hol-Ball (echt) =================
  // Ablauf (Ryan): Kraft wählen → grosser Knopf «Werfen» (oder nach oben wischen) → Ball trifft → Knopf «Zurückholen»
  P.ba12Holen = function () {
    $('ba12-hol')?.remove(); $('ba12-werfen')?.remove(); this.ba12HolZiel = null; this.ba12BallAus?.();
    const b = el('div', { class: 'ba12-hol', id: 'ba12-werfen' }, el('button', { class: 'ba12-hol-k', id: 'ba12-werfen-k', onclick: (e) => { e.stopPropagation(); this.ba12Werfen(); } }, '🎾 ' + tx('werfen')),
      el('button', { class: 'ba12-hol-mic', onclick: (e) => { e.stopPropagation(); $('ba12-werfen')?.remove(); } }, '✖'));
    document.body.append(b); sag(tx('werfen_info'), '🎾', 3500);
    if (!this.ba12WischAn && this.renderer) { this.ba12WischAn = true; let st = null; const cv = this.renderer.domElement;
      cv.addEventListener('pointerdown', e => { st = $('ba12-werfen') ? { y: e.clientY, x: e.clientX, t: Date.now() } : null; });
      cv.addEventListener('pointerup', e => { if (st && $('ba12-werfen') && st.y - e.clientY > 60 && Math.abs(e.clientX - st.x) < 120 && Date.now() - st.t < 700) this.ba12Werfen(); st = null; }); }
    return true;
  };
  P.ba12Werfen = function () {
    const S = sc(this); if (!S) return false; $('ba12-werfen')?.remove(); $('ba12-hol')?.remove(); this.ba12HolZiel = null; this.ba12BallAus?.();
    // Ziele: gewünschte/erschienene Sachen, Zeichnungen. Liegt vorne nichts, legen wir ein paar Spielsachen hin.
    const ziele = () => [...(this.adminDinge || []).filter(d => d.gr.parent === S).map(d => ({ o: d.gr, name: d.d?.name?.[getLang()] || d.d?.name?.de || tx('ding') })), ...(this.ba12Dinge || []).filter(o => o.parent === S).map(o => ({ o, name: o.userData.name || tx('ding') }))];
    const vorne = ziele().filter(z => { const dx = z.o.position.x - this.p.x, dz = z.o.position.z - this.p.z, d = Math.hypot(dx, dz); return d > 2 && d < 22 && (dx * Math.sin(this.p.rot) + dz * Math.cos(this.p.rot)) / d > 0.6; });
    if (!vorne.length) for (const [id, w, d] of [['teddy', 0, 9], ['ball', 0.12, 12], ['torte', -0.18, 7]]) { const dd = (CFG.wuensche?.dinge || []).find(x => x.id === id) || this.w7Erkennen?.(id)?.d; const gr = dd && this.adminErscheinen?.(dd, null, 1); if (gr) { const r = this.p.rot + w; gr.position.set(this.p.x + Math.sin(r) * d, 0, this.p.z + Math.cos(r) * d); } }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), mat('#c6ff3d', { e: '#9fd400', ei: 0.6 })); const p0 = vor(this, 0.8); ball.position.set(p0.x, 1.4, p0.z); S.add(ball);
    const spur = []; const v = new THREE.Vector3(Math.sin(this.p.rot) * 11, 6.5, Math.cos(this.p.rot) * 11); let aus = false, ruhe = 0; this.ba12BallAus = () => { aus = true; S.remove(ball); spur.forEach(s => S.remove(s)); };
    if (this.fig?.arme) fx(this, { dauer: 0.5, f: (dt, t) => { this.fig.arme[1].rotation.x = -2.6 * Math.sin(Math.min(1, t / 0.5) * Math.PI); }, ende: () => { this.fig.arme[1].rotation.x = 0; } });
    SFX.sprung?.(); this.ba12Wuerfe = (this.ba12Wuerfe || 0) + 1;
    fx(this, { dauer: 8, f: (dt) => { if (aus) return; dt = Math.min(dt, 0.05);
      v.y -= 18 * dt; ball.position.addScaledVector(v, dt); ball.rotation.x += v.length() * dt * 2;
      if (ball.position.y < 0.3) { ball.position.y = 0.3; if (Math.abs(v.y) > 1.5) { v.y = -v.y * 0.55; SFX.klick?.(); } else v.y = 0; v.x *= 0.92; v.z *= 0.92; }
      if (Math.random() < 0.5) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), mat('#eaff9a', { e: '#c6ff3d', ei: 0.8 })); s.position.copy(ball.position); S.add(s); spur.push(s); if (spur.length > 24) S.remove(spur.shift()); }
      if (!this.ba12HolZiel) for (const z of ziele()) { _box.setFromObject(z.o).expandByScalar(0.35); if (_box.containsPoint(ball.position)) { this.ba12Treffer(z, ball, v); break; } }
      if (v.length() < 0.4) { ruhe += dt; if (ruhe > 0.4 && !this.ba12HolZiel) { // liegt still: nächster Gegenstand in 4 m zählt als getroffen
          const n = ziele().map(z => ({ z, d: z.o.position.distanceTo(ball.position) })).sort((a, b) => a.d - b.d)[0]; if (n && n.d < 4) this.ba12Treffer(n.z, ball, v); else { sag(tx('daneben'), '🎾', 2500); this.ba12BallAus(); } } } },
      ende: () => { if (!this.ba12HolZiel) this.ba12BallAus?.(); } });
    return true;
  };
  P.ba12Treffer = function (z, ball, v) {
    this.ba12HolZiel = z; v.multiplyScalar(-0.3); v.y = 3; SFX.muenze?.();
    const S = sc(this), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 10, 40), mat('#ffe14d', { e: '#ffcc00', ei: 1 })); ring.rotation.x = Math.PI / 2; S.add(ring); z.ring = ring;
    fx(this, { dauer: 30, f: (dt, t) => { if (this.ba12HolZiel !== z) return; _box.setFromObject(z.o); ring.position.set(z.o.position.x, _box.max.y + 0.4 + Math.sin(t * 4) * 0.15, z.o.position.z); ring.rotation.z += dt * 3; }, ende: () => S.remove(ring) });
    $('ba12-hol')?.remove();
    const mic = el('button', { class: 'ba12-hol-mic', id: 'ba12-hol-mic', onclick: async (e) => { e.stopPropagation(); const s = (await hoere(() => {}, undefined, 3, { knopf: mic })).toLowerCase(); if (/hol|fetch|bring|komm|أحضر|تعال/.test(s)) this.ba12HolJetzt(); } }, '🎤');
    const b = el('div', { class: 'ba12-hol', id: 'ba12-hol' }, el('button', { class: 'ba12-hol-k', id: 'ba12-hol-k', onclick: (e) => { e.stopPropagation(); this.ba12HolJetzt(); } }, '🎾 ' + tx('hol')), mic);
    b.querySelector('#ba12-hol-k').classList.add('puls');
    document.body.append(b); sag(tx('getroffen', { x: z.name }), '🎯', 3500); this.ba12Getroffen = z.name;
  };
  P.ba12HolJetzt = function () {
    const z = this.ba12HolZiel; $('ba12-hol')?.remove(); if (!z) return 0; this.ba12HolZiel = null; const o = z.o, start = o.position.clone(), S = sc(this);
    const zielP = vor(this, 1.6); SFX.wunsch?.(); this.ba12BallAus?.();
    fx(this, { dauer: 1.3, f: (dt, t) => { const k = Math.min(1, t / 1.3), e = k * k * (3 - 2 * k); o.position.set(start.x + (zielP.x - start.x) * e, start.y + Math.sin(k * Math.PI) * 4, start.z + (zielP.z - start.z) * e); o.rotation.y += dt * 9; },
      ende: () => { o.position.set(zielP.x, start.y, zielP.z); this.w7Funken?.(); } });
    this.ba12Geholt = 1; sag(tx('geholt', { x: z.name }), '🎾'); return 1;
  };

  // ================= 4) Mal-Stift mit Erkennung =================
  P.ba12Stift = function () {
    const c = el('canvas', { width: 360, height: 360, class: 'ba12-leinwand', id: 'ba12-leinwand' }); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 360, 360); x.lineWidth = 9; x.lineCap = x.lineJoin = 'round';
    let farbe = '#e53935', strich = null; const striche = this.ba12Striche = [];
    const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 360 / r.width, (e.clientY - r.top) * 360 / r.height]; };
    c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture?.(e.pointerId); strich = { f: farbe, p: [pos(e)] }; striche.push(strich); x.strokeStyle = farbe; x.beginPath(); x.moveTo(...strich.p[0]); x.lineTo(strich.p[0][0] + 0.1, strich.p[0][1]); x.stroke(); });
    c.addEventListener('pointermove', e => { if (!strich) return; const p = pos(e); strich.p.push(p); x.lineTo(...p); x.stroke(); });
    for (const ev of ['pointerup', 'pointercancel']) c.addEventListener(ev, () => { strich = null; });
    const farben = el('div', { class: 'knopf-reihe' }, ...['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#6d4c41', '#111111'].map(f => el('button', { class: 'ba12-farbe', style: `background:${f}`, onclick: () => { farbe = f; } })));
    const fertig = knopf('✨ ' + ({ de: 'Echt machen', en: 'Make it real', ar: 'اجعله حقيقياً' }[getLang()]), () => { if (striche.length) this.ba12StiftEcht(striche.slice()); }, 'gruen'); fertig.id = 'ba12-stift-fertig';
    panel('✏️ ' + ({ de: 'Mal-Stift', en: 'Magic pen', ar: 'القلم السحري' }[getLang()]), el('div', {}, el('div', { class: 'info-zeile' }, { de: 'Mal etwas – das Spiel erkennt es und macht es echt!', en: 'Draw something – the game recognises it and makes it real!', ar: 'ارسم شيئاً – تتعرف عليه اللعبة وتجعله حقيقياً!' }[getLang()]), c, farben,
      el('div', { class: 'knopf-reihe' }, knopf('🧽 ' + ({ de: 'Neu', en: 'New', ar: 'جديد' }[getLang()]), () => { x.fillStyle = '#fff'; x.fillRect(0, 0, 360, 360); striche.length = 0; }), fertig)));
    this.ba12Leinwand = c; return true;
  };
  P.ba12StiftEcht = async function (striche) {
    // Gefängnis wegzeichnen (nur mit Eltern-Schalter)
    if (this.stand.gefaengnis && rotesX(striche)) { schliessePanel(); if (E?.malFlucht) { this.gefaengnisFrei(); sag(tx('frei_mal'), '✏️', 6000); this.ba12MalFrei = true; return 'frei'; } sag(tx('frei_aus'), '🔒', 6000); return 'aus'; }
    sprechblase('🔎 ' + tx('schaue'), 3000);
    let liste = []; try { liste = await erkenne(striche); } catch (e) { console.warn('Erkennung', e); }
    const kat = liste.find(r => r.kat && r.p >= 0.18), roh = liste[0];
    const farbe = (() => { const z = {}; for (const s of striche) z[s.f] = (z[s.f] || 0) + s.p.length; return Object.entries(z).sort((a, b) => b[1] - a[1])[0]?.[0] || '#e53935'; })();
    schliessePanel();
    const gezeigt = kat ? kat.kat : 'statue'; const obj = this.ba12ObjektBauen(gezeigt, striche, farbe);
    this.ba12Erkannt = { kat: gezeigt, klasse: roh?.klasse, p: roh?.p }; this.ba12Gezeichnet = (this.ba12Gezeichnet || 0) + 1;
    if (kat) sag(tx('ist', { x: `${KAT[kat.kat].e} ${katName(kat.kat)}` }), '✏️', 5000); else sag(tx('statue'), '🗿', 5000);
    // Auswahl, falls das Spiel falsch geraten hat
    const vorschlaege = [...new Set(liste.filter(r => r.kat && r.kat !== gezeigt).slice(0, 3).map(r => r.kat))];
    $('ba12-anders')?.remove();
    const box = el('div', { class: 'ba12-anders', id: 'ba12-anders' }, el('span', {}, tx('anders')),
      ...vorschlaege.map(k => el('button', { onclick: () => this.ba12Umbauen(obj, k, striche, farbe) }, `${KAT[k].e} ${katName(k)}`)),
      el('button', { onclick: () => this.ba12AlleKategorien(obj, striche, farbe) }, '📋 …'),
      gezeigt !== 'statue' ? el('button', { onclick: () => this.ba12Umbauen(obj, 'statue', striche, farbe) }, '🗿 ' + tx('statue_k')) : '',
      el('button', { class: 'zu', onclick: () => $('ba12-anders')?.remove() }, '✓'));
    document.body.append(box); setTimeout(() => box.remove(), 15000);
    return gezeigt;
  };
  P.ba12AlleKategorien = function (obj, striche, farbe) {
    panel('✏️ ' + tx('anders'), el('div', { class: 'ba12-kraft-gitter' }, ...Object.keys(KAT).map(k => knopf(`${KAT[k].e} ${katName(k)}`, () => { schliessePanel(); this.ba12Umbauen(obj, k, striche, farbe); }, 'gruen')),
      knopf('🗿 ' + tx('statue_k'), () => { schliessePanel(); this.ba12Umbauen(obj, 'statue', striche, farbe); }, '')));
  };
  P.ba12Umbauen = function (alt, kat, striche, farbe) { $('ba12-anders')?.remove(); const pos = alt?.position.clone(); alt?.parent?.remove(alt); this.ba12Dinge = (this.ba12Dinge || []).filter(o => o !== alt);
    const n = this.ba12ObjektBauen(kat, striche, farbe); if (pos) n.position.copy(pos); this.ba12Erkannt = { kat }; if (kat !== 'statue') sag(tx('ist', { x: `${KAT[kat].e} ${katName(kat)}` }), '✏️'); return n; };
  // Echte 3D-Objekte (Modelle des Spiels oder eigene Formen) – nie flach
  P.ba12ObjektBauen = function (kat, striche, farbe) {
    const S = sc(this), g = new THREE.Group(); let o = null; const f = farbe || '#e53935';
    try {
      switch (kat) {
        case 'auto': o = autoModell('kleinwagen', f); break;
        case 'haus': o = eigenesHaus(1, f); o.scale?.setScalar(0.55); break;
        case 'hund': o = hundModell(f); break;
        case 'katze': o = tierModell('katze', f); break; case 'hase': o = tierModell('hase', f); break; case 'pony': o = tierModell('pony', f); break;
        case 'vogel': o = tierModell('papagei', f); break; case 'schildkroete': o = tierModell('schildkroete', f); break;
        case 'rakete': o = raketenModell(f); o.scale?.setScalar(0.35); break;
        case 'mensch': o = figur({ shirt: f, hose: '#2a3550', haare: '#3a2a1a' }); break;
      }
    } catch (e) { o = null; }
    if (o && !o.isObject3D) o = o.group || o.g || o.obj || null;
    if (!o) o = this.ba12Form(kat, striche, f);
    g.add(o); const p = vor(this, 3.2); g.position.set(p.x, 0, p.z); g.rotation.y = (this.p.rot || 0) + Math.PI; g.userData.name = kat === 'statue' ? tx('statue_k') : katName(kat); g.userData.kat = kat;
    g.scale.setScalar(0.01); S.add(g); (this.ba12Dinge ||= []).push(g);
    fx(this, { dauer: 0.8, f: (dt, t) => g.scale.setScalar(Math.max(0.01, t / 0.8)) }); this.w7Funken?.(); SFX.wunsch?.();
    undo(this, () => { g.parent?.remove(g); });
    return g;
  };
  P.ba12Form = function (kat, striche, f) {
    const g = new THREE.Group(), M = (c, o = {}) => mat(c, o);
    const add = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; g.add(k); return k; };
    switch (kat) {
      case 'fisch': { const b = add(new THREE.SphereGeometry(0.6, 20, 14), M(f, { m: 0.3, r: 0.4 }), 0, 1.2, 0); b.scale.set(1.6, 1, 0.6); const s = add(new THREE.ConeGeometry(0.5, 0.8, 4), M(f), -1.2, 1.2, 0); s.rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(0.08, 8, 6), M('#111'), 0.7, 1.35, 0.3); break; }
      case 'flugzeug': { const r = add(new THREE.CapsuleGeometry(0.35, 2.6, 6, 12), M(f), 0, 1.2, 0); r.rotation.z = Math.PI / 2; add(new THREE.BoxGeometry(0.7, 0.08, 3.2), M('#ffffff'), 0, 1.2, 0); add(new THREE.BoxGeometry(0.4, 0.8, 0.08), M(f), -1.5, 1.6, 0); break; }
      case 'boot': { const r = add(new THREE.BoxGeometry(2.6, 0.6, 1.1), M('#8a5a33'), 0, 0.3, 0); add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), M('#5a3b22'), 0, 1.8, 0); const segel = add(new THREE.ConeGeometry(0.9, 2, 3), M(f === '#111111' ? '#ffffff' : f), 0.5, 1.9, 0); segel.scale.z = 0.1; break; }
      case 'baum': { add(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 8), M('#6b4423'), 0, 0.8, 0); add(new THREE.SphereGeometry(1.1, 14, 10), M('#3f8f3a'), 0, 2.2, 0); add(new THREE.SphereGeometry(0.8, 12, 8), M('#4fa043'), 0.6, 2.6, 0.2); break; }
      case 'blume': { add(new THREE.CylinderGeometry(0.05, 0.06, 1.2, 6), M('#2e7d32'), 0, 0.6, 0); for (let i = 0; i < 6; i++) { const b = add(new THREE.SphereGeometry(0.22, 10, 8), M(f), Math.cos(i) * 0.3, 1.3, Math.sin(i) * 0.3); b.scale.y = 0.5; } add(new THREE.SphereGeometry(0.16, 10, 8), M('#fdd835'), 0, 1.33, 0); break; }
      case 'sonne': { add(new THREE.SphereGeometry(0.7, 20, 14), M('#ffd54f', { e: '#ffb300', ei: 1 }), 0, 2.2, 0); for (let i = 0; i < 10; i++) { const s = add(new THREE.ConeGeometry(0.12, 0.6, 6), M('#ffca28', { e: '#ffa000', ei: 0.8 }), Math.cos(i * 0.628) * 1.05, 2.2 + Math.sin(i * 0.628) * 1.05, 0); s.rotation.z = i * 0.628 - Math.PI / 2; } g.add(new THREE.PointLight('#ffcc66', 3, 10)).position.set(0, 2.2, 0); break; }
      case 'stern': { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.4 : 1; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } add(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), M('#ffd54f', { m: 0.6, r: 0.3, e: '#ffb300', ei: 0.4 }), 0, 1.6, 0); break; }
      case 'mond': { const sh = new THREE.Shape(); sh.absarc(0, 0, 1, Math.PI / 2, -Math.PI / 2, true); sh.absarc(0.45, 0, 0.75, -Math.PI / 2, Math.PI / 2, false); add(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), M('#fff3b0', { e: '#ffe082', ei: 0.6 }), 0, 1.8, 0); break; }
      case 'wolke': { for (const [x, y, r] of [[0, 2.4, 0.7], [0.7, 2.3, 0.55], [-0.7, 2.3, 0.55], [0.3, 2.8, 0.5]]) add(new THREE.SphereGeometry(r, 14, 10), M('#ffffff', { r: 1 }), x, y, 0); break; }
      case 'teddy': { add(new THREE.SphereGeometry(0.5, 14, 10), M('#a1693e'), 0, 0.6, 0); add(new THREE.SphereGeometry(0.35, 14, 10), M('#a1693e'), 0, 1.3, 0); for (const x of [-0.25, 0.25]) add(new THREE.SphereGeometry(0.12, 10, 8), M('#a1693e'), x, 1.6, 0); break; }
      case 'torte': { add(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 24), M('#f8bbd0'), 0, 0.25, 0); add(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 24), M('#ffffff'), 0, 0.7, 0); add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), M('#42a5f5'), 0, 1.05, 0); break; }
      case 'eis': { add(new THREE.ConeGeometry(0.3, 0.9, 16), M('#d7a86e'), 0, 0.9, 0).rotation.x = Math.PI; add(new THREE.SphereGeometry(0.33, 14, 10), M(f), 0, 1.45, 0); break; }
      case 'krone': { add(new THREE.CylinderGeometry(0.5, 0.45, 0.4, 20, 1, true), M('#ffd54f', { m: 0.9, r: 0.2 }), 0, 1.4, 0).material.side = THREE.DoubleSide; for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.1, 0.3, 6), M('#ffd54f', { m: 0.9, r: 0.2 }), Math.cos(i * 1.256) * 0.48, 1.75, Math.sin(i * 1.256) * 0.48); break; }
      case 'ball': { add(new THREE.SphereGeometry(0.5, 20, 14), M(f), 0, 0.5, 0); break; }
      case 'apfel': { add(new THREE.SphereGeometry(0.5, 18, 14), M('#e53935'), 0, 0.5, 0); add(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), M('#5a3b22'), 0, 1.05, 0); break; }
      case 'schneemann': { add(new THREE.SphereGeometry(0.7, 16, 12), M('#ffffff'), 0, 0.7, 0); add(new THREE.SphereGeometry(0.5, 16, 12), M('#ffffff'), 0, 1.7, 0); add(new THREE.SphereGeometry(0.35, 16, 12), M('#ffffff'), 0, 2.4, 0); add(new THREE.ConeGeometry(0.06, 0.3, 8), M('#ff7043'), 0, 2.4, 0.4).rotation.x = Math.PI / 2; break; }
      case 'fahrrad': { for (const x of [-0.7, 0.7]) add(new THREE.TorusGeometry(0.45, 0.05, 8, 24), M('#222'), x, 0.5, 0); add(new THREE.BoxGeometry(1.4, 0.07, 0.07), M(f), 0, 0.9, 0); add(new THREE.BoxGeometry(0.07, 0.6, 0.07), M(f), 0.2, 0.7, 0); break; }
      case 'zauberstab': { const s = add(new THREE.CylinderGeometry(0.06, 0.08, 1.8, 10), M('#3a2a5a'), 0, 1.2, 0); s.rotation.z = 0.3; const st = add(new THREE.OctahedronGeometry(0.25), M('#fff3a0', { e: '#ffe14d', ei: 1 }), -0.27, 2.1, 0); g.add(new THREE.PointLight('#ffe14d', 2, 6)).position.copy(st.position);
        g.userData.dreh = st; break; }
      case 'fernseher': { add(new THREE.BoxGeometry(1.6, 1, 0.12), M('#222'), 0, 1.2, 0); add(new THREE.PlaneGeometry(1.45, 0.85), M('#4fc3f7', { e: '#4fc3f7', ei: 0.6 }), 0, 1.2, 0.065); add(new THREE.BoxGeometry(0.5, 0.6, 0.3), M('#333'), 0, 0.4, 0); break; }
      default: return this.ba12Statue(striche);
    }
    return g;
  };
  // Statue: die Zeichnung als echte 3D-Form (runde Stein-Röhren entlang der Striche) auf einem Sockel
  P.ba12Statue = function (striche) {
    const g = new THREE.Group(), stein = mat('#c9c1b3', { r: 0.85 }), sockel = mat('#8d8478', { r: 0.9 });
    const sk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 1.2), sockel); sk.position.y = 0.3; sk.castShadow = true; g.add(sk);
    const pts = striche.flatMap(s => s.p); if (!pts.length) return g;
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const gr = Math.max(x1 - x0, y1 - y0, 30), k = 2.2 / gr, mx = (x0 + x1) / 2, H = 0.6 + (y1 - y0) * k;
    for (const s of striche) {
      const v = s.p.filter((p, i) => i === 0 || i === s.p.length - 1 || i % 3 === 0).map(([a, b]) => new THREE.Vector3((a - mx) * k, H - (b - y0) * k, 0));
      if (v.length === 1) { const kug = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), stein); kug.position.copy(v[0]); g.add(kug); continue; }
      const kurve = new THREE.CatmullRomCurve3(v); const t = new THREE.Mesh(new THREE.TubeGeometry(kurve, Math.max(8, v.length * 3), 0.085, 8, false), stein); t.castShadow = true; g.add(t);
      for (const e of [v[0], v[v.length - 1]]) { const kug = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), stein); kug.position.copy(e); g.add(kug); }
    }
    g.userData.statue = true; return g;
  };

  // ================= 5) Zurückspul-Kraft (zweite Chance) =================
  if (!KRAEFTE12.some(k => k.id === 'zurueck')) KRAEFTE12.splice(KRAEFTE12.length - 1, 0, { id: 'zurueck', icon: '⏪' });
  P.ba12Aufnehmen = function (dt) {
    this.ba12AT = (this.ba12AT || 0) + dt; if (this.ba12AT < 0.2 || this.ba12Spult) return; this.ba12AT = 0;
    const L = this.ba12Weg ||= []; L.push({ x: this.p.x, z: this.p.z, y: this.p.y || 0, rot: this.p.rot, wo: this.wo, innen: this.innen, t: Date.now() }); if (L.length > 150) L.shift();
  };
  P.ba12Zurueckspulen = function () {
    const L = (this.ba12Weg || []).filter(e => e.wo === this.wo && e.innen === this.innen && Date.now() - e.t < 12000);
    const tat = (this.ba12Undo || []).filter(u => Date.now() - u.t < 60000).pop();
    if (L.length < 3 && !tat) { sag(tx('zurueck_nix'), '⏪'); return false; }
    if (tat) { this.ba12Undo = this.ba12Undo.filter(u => u !== tat); try { tat.f(); } catch {} }
    const weg = L.reverse(); this.ba12Spult = true; const cv = this.renderer?.domElement; if (cv) cv.style.filter = 'hue-rotate(200deg) saturate(1.4) contrast(1.15)';
    const ov = el('div', { class: 'ba12-spulen' }, '⏪'); document.body.append(ov);
    fx(this, { dauer: 1.6, f: (dt, t) => { if (!weg.length) return; const e = weg[Math.min(weg.length - 1, Math.floor(t / 1.6 * weg.length))]; this.p.x = e.x; this.p.z = e.z; this.p.rot = e.rot; this.fig?.group.position.set(e.x, e.y, e.z); },
      ende: () => { this.ba12Spult = false; if (cv) cv.style.filter = this.ba12Zeitalter === 'vergangenheit' ? 'sepia(0.65) saturate(1.2) brightness(1.05)' : this.ba12Zeitalter === 'zukunft' ? 'hue-rotate(185deg) saturate(1.6) contrast(1.05)' : ''; ov.remove(); } });
    this.ba12Gespult = (this.ba12Gespult || 0) + 1; sag(tx('zurueck_ok'), '⏪'); return true;
  };
  // Zerbröseln merkt sich, was weg ist (für die zweite Chance)
  const altZ = P.ba12Zerbroeseln;
  P.ba12Zerbroeseln = function () {
    const S = sc(this), bl = JSON.stringify(this.stand.w7?.bloecke || {}), objs = [...(this.adminDinge || []).map(d => d.gr), ...(this.ba12Dinge || [])].filter(o => o.parent === S);
    const r = altZ.call(this); const weg = objs.filter(o => !o.parent);
    if (this.ba12Zerbroeselt) undo(this, () => { if (this.stand.w7) { this.stand.w7.bloecke = JSON.parse(bl); this.w7BloeckeZeichnen?.(); } weg.forEach(o => S.add(o)); this.speichern?.(); });
    return r;
  };
  const altKraft = P.ba12Kraft;
  P.ba12Kraft = function (id, opt) {
    if (id === 'zurueck') { if (!darf(this)) { toast('🔒', 1500); return false; } SFX.wunsch?.(); (this.ba12KraftZahl ||= {}).zurueck = (this.ba12KraftZahl.zurueck || 0) + 1; return this.ba12Zurueckspulen(); }
    return altKraft.call(this, id, opt);
  };
  // Name der neuen Kraft im Kräfte-Menü
  const altPanel = P.ba12KraftPanel;
  P.ba12KraftPanel = function () { altPanel.call(this); const b = $('ba12-k-zurueck'); if (b) b.textContent = '⏪ ' + tx('zurueck'); };

  // ================= 6) Jedes Land der Welt =================
  const ISO = { E: 'AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK TR', A: 'AE AF AM AZ BD BH BN BT CN GE ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TW UZ VN YE',
    F: 'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW', N: 'AG BB BS BZ CA CR CU DM DO GD GT HN HT JM KN LC MX NI PA SV TT US VC GL PR', S: 'AR BO BR CL CO EC GY PE PY SR UY VE', O: 'AU FJ KI MH FM NR NZ PG PW SB TO TV VU WS' };
  const STUNDEN = { E: 2, A: 9, F: 6, N: 10, S: 13, O: 22 }, SPEZIAL = { CN: 48, CA: 10, EG: 6, CH: 1 };
  const KONT = {}; for (const [k, l] of Object.entries(ISO)) for (const c of l.split(' ')) KONT[c] = k;
  const flagge = c => String.fromCodePoint(...[...c.toUpperCase()].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
  const ALIAS = { usa: 'US', amerika: 'US', america: 'US', 'vereinigte staaten': 'US', england: 'GB', grossbritannien: 'GB', britain: 'GB', uk: 'GB', holland: 'NL', turkei: 'TR', turkey: 'TR', dubai: 'AE', emirate: 'AE', korea: 'KR', sudkorea: 'KR', nordkorea: 'KP', persien: 'IR', russia: 'RU' };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/[^\p{L} ]/gu, ' ').replace(/\s+/g, ' ').trim();
  const lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
  let NAMEN = null;
  const namen = () => { if (NAMEN) return NAMEN; NAMEN = []; const dn = {}; for (const l of ['de', 'en', 'ar']) { try { dn[l] = new Intl.DisplayNames([l], { type: 'region' }); } catch { dn[l] = null; } }
    for (const c of Object.keys(KONT)) { const n = { de: dn.de?.of(c) || c, en: dn.en?.of(c) || c, ar: dn.ar?.of(c) || c }; NAMEN.push({ c, n, s: [n.de, n.en, n.ar].map(norm) }); } return NAMEN; };
  P.ba12LandFinden = function (text) {
    const t = norm(text); if (!t) return null; const w = t.replace(/^(nach|in|to|الى|إلى|ich mochte nach|ich will nach) /, '');
    for (const [a, c] of Object.entries(ALIAS)) if (w === a || w.includes(a)) return namen().find(x => x.c === c);
    let best = null, bd = 9; for (const x of namen()) for (const s of x.s) { if (!s) continue; if (s === w || (w.length > 3 && (s.includes(w) || w.includes(s)))) return x; const d = lev(s, w); if (d < bd && d <= Math.max(1, Math.floor(s.length / 4))) { bd = d; best = x; } }
    return best;
  };
  P.ba12LandInfo = function (c) { c = c.toUpperCase(); const x = namen().find(n => n.c === c); if (!x) return null; const id = c.toLowerCase();
    let L = LAENDER.find(l => l.id === id); if (!L) { L = { id, flagge: flagge(c), stunden: SPEZIAL[c] ?? STUNDEN[KONT[c]] ?? 8, name: x.n }; LAENDER.push(L); } return L; };
  P.ba12LandFragen = function (x) {
    const L = this.ba12LandInfo(x.c); const name = L.name[getLang()] || L.name.de;
    const inhalt = el('div', { class: 'ba12-land-frage' }, el('div', { class: 'ba12-gross-flagge' }, L.flagge), el('div', { class: 'h2' }, name),
      el('div', { class: 'knopf-reihe' }, Object.assign(knopf('✅ ' + tx('ja'), () => { const s = this.stand.ba12; s.laender = [...new Set([...(s.laender || []), L.id])]; this.speichern?.(); schliessePanel(); this.ba12FlugPanel(L.id); }, 'gruen'), { id: 'ba12-land-ja' }),
        Object.assign(knopf('❌ ' + tx('nein'), () => { schliessePanel(); this.ba12FlugPanel(); }, ''), { id: 'ba12-land-nein' })));
    panel('✈️ ' + tx('land_frage'), inhalt); sprich(null, `${tx('land_frage')} ${name}?`); this.ba12LandGefragt = L.id; return L;
  };
  // Flughafen-Fenster: Mikrofon + Tippen für jedes Land; gewähltes Land steht oben
  const altFP = P.ba12FlugPanel;
  P.ba12FlugPanel = function (oben) {
    for (const id of this.stand.ba12?.laender || []) this.ba12LandInfo(id);
    if (oben) { const i = LAENDER.findIndex(l => l.id === oben); if (i > 0) LAENDER.unshift(...LAENDER.splice(i, 1)); }
    altFP.call(this); const inh = document.querySelector('#panel .ba12-flug'); if (!inh) return;
    const feld = el('input', { class: 'rayan-feld', id: 'ba12-land-feld', placeholder: tx('land_tippen') }); feld.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') suchen(feld.value); });
    const suchen = (t) => { const x = this.ba12LandFinden(t); if (x) this.ba12LandFragen(x); else sag(tx('land_unbekannt'), '🌍'); };
    const mic = knopf('🎤 ' + tx('anderes_land'), async () => { const t = await hoere(() => {}, undefined, 1, { frage: false, knopf: mic }); if (t) suchen(t); }, 'gruen'); mic.id = 'ba12-land-mic';
    inh.prepend(el('div', { class: 'knopf-reihe ba12-land-suche' }, mic, feld, knopf('🔎', () => suchen(feld.value), 'blau')));
  };

  // ================= Einbau =================
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); this.ba12Aufnehmen(dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); this.ba12Aufnehmen(dt); const z = this.innen?.scene; };
  const altRaus = P.raus; P.raus = function (...a) { $('ba12-hol')?.remove(); this.ba12HolZiel = null; return altRaus.apply(this, a); };
}

// Eltern-Schalter «Gefängnis wegzeichnen» (Standard aus)
export const MALFLUCHT_TEXT = (k) => tx(k);

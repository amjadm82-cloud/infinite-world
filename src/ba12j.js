// Version 12.6 – Wünsche/Fehler Ryan 30.12.: (1) echte Zeitreise sofort sichtbar (3D statt Bildfilter), (2) Pinguin-Kraft,
// (3) Raupen-Kraft (echte Raupe, unbegrenzt), (4) im Gefängnis kein automatisches Befreien, (5) «kein WLAN» war falsch (Vermittler-Fehler),
// (6) Glück mit viel Abwechslung, (7) echter Flug am Flughafen (Start, Flug mit Wolken und Land, Landung) + Land per Mikrofon (z. B. Palästina).
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { $, el, toast, sprechblase, panel, schliessePanel, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { mat } from './models.js';
import { RAHMEN } from './ba12h.js';
import { staerkeFaktor } from './ba12.js';
import { LAENDER } from './ba12b.js';

const T = {
  de: { zeit_titel: 'Zeitreise – wohin?', dino: 'Dino-Zeit', ritter: 'Ritter-Zeit', zukunft: 'Zukunft', heute: 'Heute', morgen: 'Morgen früh', mittag: 'Mittag', abend: 'Abend', nacht: 'Nacht',
    zeit_dino: 'Wuusch! Du bist in der Dino-Zeit. Die Dinos sind lieb – schau dich um!', zeit_ritter: 'Wuusch! Ritter-Zeit: Burgen, Fahnen und Pferde.', zeit_zukunft: 'Wuusch! Die Zukunft: fliegende Autos und leuchtende Türme!', zeit_heute: 'Zurück im Heute.', zeit_tag: 'Die Zeit springt: {x}.',
    pinguin: 'Pinguin-Kraft! Rutschen auf Eis und schnell schwimmen.', raupe: 'Eine Raupe! Sie frisst sich einen Weg frei und pflanzt Blumen.', raupe_fertig: 'Die Raupe wird ein Schmetterling – er bringt dir ein Geschenk!',
    ki_kaputt: 'Ich kann gerade nicht mit dem Helfer-Computer sprechen. Das liegt nicht an deinem WLAN. Probier es gleich nochmal!',
    glueck: { skateboard: 'Ein Skateboard – du bist jetzt superschnell!', ballon: 'Ein Ballon trägt dich hoch!', schirm: 'Ein Schirm – du gleitest durch die Luft!', kiste: 'Eine Schatzkiste – 200 Münzen!', laterne: 'Eine Laterne für die Nacht!', rucksack: 'Ein Propeller-Rucksack!', pony: 'Ein Pony zum Reiten!', seifenblasen: 'Seifenblasen überall!', auto: 'Dein Auto kommt zu dir!', boot: 'Ein Boot – ab über das Wasser!', seil: 'Ein Schwing-Seil zum Dach!', stab: 'Ein Sprung-Stab!', hund: 'Ein Hund begleitet dich!', ball: 'Ein Ball zum Kicken!', trampolin: 'Ein Trampolin!', leiter: 'Eine Leiter!', bruecke: 'Eine Brücke!', schluessel: 'Ein Schlüssel!' },
    flug_titel: 'Flug nach {x}', einsteigen: 'Einsteigen …', start: 'Start! Gut festhalten!', reise: 'Reiseflug', landung: 'Landung in {x}', gelandet: 'Willkommen in {x}!', fenster: 'Fenster', aussen: 'Aussen', snack: 'Snack', sterne: 'Fang Sterne in den Wolken!',
    weiter: 'Weiterspielen – du landest, wenn der Flug ankommt', noch: 'noch {x}', verstanden: 'Ich habe verstanden: {x} – los geht\'s!' },
  en: { zeit_titel: 'Time travel – where to?', dino: 'Dino time', ritter: 'Knight time', zukunft: 'Future', heute: 'Today', morgen: 'Early morning', mittag: 'Noon', abend: 'Evening', nacht: 'Night',
    zeit_dino: 'Whoosh! You are in dino time. The dinos are friendly – look around!', zeit_ritter: 'Whoosh! Knight time: castles, flags and horses.', zeit_zukunft: 'Whoosh! The future: flying cars and glowing towers!', zeit_heute: 'Back in today.', zeit_tag: 'Time jumps: {x}.',
    pinguin: 'Penguin power! Slide on ice and swim fast.', raupe: 'A caterpillar! It eats a path free and plants flowers.', raupe_fertig: 'The caterpillar becomes a butterfly – it brings you a gift!',
    ki_kaputt: 'I cannot talk to the helper computer right now. It is not your Wi-Fi. Try again in a moment!',
    glueck: { skateboard: 'A skateboard – you are super fast now!', ballon: 'A balloon lifts you up!', schirm: 'An umbrella – you glide through the air!', kiste: 'A treasure chest – 200 coins!', laterne: 'A lantern for the night!', rucksack: 'A propeller backpack!', pony: 'A pony to ride!', seifenblasen: 'Bubbles everywhere!', auto: 'Your car comes to you!', boot: 'A boat – off across the water!', seil: 'A swing rope to the roof!', stab: 'A jump pole!', hund: 'A dog walks with you!', ball: 'A ball to kick!', trampolin: 'A trampoline!', leiter: 'A ladder!', bruecke: 'A bridge!', schluessel: 'A key!' },
    flug_titel: 'Flight to {x}', einsteigen: 'Boarding …', start: 'Take-off! Hold on tight!', reise: 'Cruising', landung: 'Landing in {x}', gelandet: 'Welcome to {x}!', fenster: 'Window', aussen: 'Outside', snack: 'Snack', sterne: 'Catch stars in the clouds!',
    weiter: 'Keep playing – you land when the flight arrives', noch: '{x} left', verstanden: 'Got it: {x} – let\'s go!' },
  ar: { zeit_titel: 'السفر عبر الزمن – إلى أين؟', dino: 'زمن الديناصورات', ritter: 'زمن الفرسان', zukunft: 'المستقبل', heute: 'اليوم', morgen: 'الصباح الباكر', mittag: 'الظهر', abend: 'المساء', nacht: 'الليل',
    zeit_dino: 'ووش! أنت في زمن الديناصورات. الديناصورات لطيفة – انظر حولك!', zeit_ritter: 'ووش! زمن الفرسان: قلاع وأعلام وخيول.', zeit_zukunft: 'ووش! المستقبل: سيارات طائرة وأبراج مضيئة!', zeit_heute: 'عدنا إلى اليوم.', zeit_tag: 'الوقت يقفز: {x}.',
    pinguin: 'قوة البطريق! انزلق على الجليد واسبح بسرعة.', raupe: 'يرقة! تأكل طريقاً وتزرع الزهور.', raupe_fertig: 'اليرقة تصبح فراشة – تحضر لك هدية!',
    ki_kaputt: 'لا أستطيع التحدث مع حاسوب المساعد الآن. المشكلة ليست في الواي فاي. حاول بعد قليل!',
    glueck: { skateboard: 'لوح تزلج – أنت سريع جداً الآن!', ballon: 'بالون يرفعك!', schirm: 'مظلة – تنزلق في الهواء!', kiste: 'صندوق كنز – 200 قطعة نقدية!', laterne: 'فانوس لليل!', rucksack: 'حقيبة بمروحة!', pony: 'مهر للركوب!', seifenblasen: 'فقاعات في كل مكان!', auto: 'سيارتك تأتي إليك!', boot: 'قارب – فوق الماء!', seil: 'حبل تأرجح إلى السطح!', stab: 'عصا القفز!', hund: 'كلب يرافقك!', ball: 'كرة للركل!', trampolin: 'ترامبولين!', leiter: 'سلّم!', bruecke: 'جسر!', schluessel: 'مفتاح!' },
    flug_titel: 'رحلة إلى {x}', einsteigen: 'الصعود …', start: 'إقلاع! تمسك جيداً!', reise: 'الطيران', landung: 'الهبوط في {x}', gelandet: 'أهلاً بك في {x}!', fenster: 'النافذة', aussen: 'الخارج', snack: 'وجبة', sterne: 'اجمع النجوم في الغيوم!',
    weiter: 'تابع اللعب – ستهبط عندما تصل الرحلة', noch: 'بقي {x}', verstanden: 'فهمت: {x} – هيا بنا!' }
};
const tx = (k, v = {}) => { const o = (T[getLang()] || T.de)[k] ?? T.de[k]; return typeof o === 'string' ? o.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '') : o; };
const sag = (m, icon = '🌟', ms = 4500) => { sprechblase(icon + ' ' + m, ms); sprich(null, m); };
const nm = L => L ? (L.name?.[getLang()] || L.name?.de || L.id) : '';
const dauerText = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h} h ${m} min` : `${m}:${String(x).padStart(2, '0')}`; };

// Rahmen: Einfrieren bekommt den Eisbären, neu Pinguin- und Raupen-Kraft (eigene Namen)
{ const e = RAHMEN.find(r => r[0] === 'einfrieren'); if (e) { e[1] = '🐻‍❄️'; e[2] = ['Eisbär', 'Polar bear', 'الدب القطبي']; }
  const vor = RAHMEN.findIndex(r => r[0] === 'stift');
  if (!RAHMEN.some(r => r[0] === 'pinguin')) RAHMEN.splice(vor, 0, ['pinguin', '🐧', ['Pinguin', 'Penguin', 'البطريق'], ['Eis-Rutschen', 'Ice slide', 'التزلج على الجليد']]);
  if (!RAHMEN.some(r => r[0] === 'raupe')) RAHMEN.splice(RAHMEN.findIndex(r => r[0] === 'stift'), 0, ['raupe', '🐛', ['Raupen', 'Caterpillar', 'اليرقة'], ['Raupen-Helfer', 'Caterpillar helper', 'اليرقة المساعدة']]); }

export function ba12jEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const sc = g => g.wo === 'welt' ? g.welt : g.innen?.scene;
  const fx = (g, e) => (g.ba9Effekte ||= []).push({ t: 0, ...e });
  const vor = (g, d) => ({ x: g.p.x + Math.sin(g.p.rot || 0) * d, z: g.p.z + Math.cos(g.p.rot || 0) * d });
  const frei = (g, x, z) => g.wo === 'welt' ? g.stadt.frei(x, z) : !!g.innen?.frei(x, z);
  const dauer = (g, s) => s * staerkeFaktor(g.stand.ba12?.diamanten);
  const imGef = g => !!g.stand.gefaengnis && !g.stand.gefaengnis.geflohen;

  // ================= (4) Gefängnis: kein automatisches Befreien =================
  const altBef = P.ba12Befreien; P.ba12Befreien = function (...a) { if (imGef(this)) { this.ba12Steck = 0; return false; } return altBef.apply(this, a); };
  const altKlemm = P.ba12EingeklemmtPruefen; P.ba12EingeklemmtPruefen = function (...a) { if (imGef(this)) return false; return altKlemm.apply(this, a); };
  const altAuto = P.befreienAlt; P.befreienAlt = function (automatisch, ...a) { if (automatisch && imGef(this)) return false; return altAuto.call(this, automatisch, ...a); };

  // ================= (1) Zeitreise: die Welt selbst verändert sich =================
  const EPOCHE = {
    dino: { tint: '#b9d18a', oben: '#ff9a5a', hor: '#ffd9a0', fog: '#e9c890', zeit: 15 },
    ritter: { tint: '#d8c7a6', oben: '#7fa7d8', hor: '#e8dcc0', fog: '#e2d6bc', zeit: 10 },
    zukunft: { tint: '#9fd4ff', oben: '#3a1d7a', hor: '#c17dff', fog: '#8a5fd0', zeit: 21, leuchten: true }
  };
  P.ba12ZeitPanel = function () {
    const k = (id, icon, f) => Object.assign(knopf(`${icon} ${tx(id)}`, () => { schliessePanel(); f(); }, id === 'heute' ? '' : 'gruen'), { id: 'ba12-zeit-' + id });
    panel('⏳ ' + tx('zeit_titel'), el('div', { class: 'ba12-zeit-wahl' },
      el('div', { class: 'knopf-reihe' }, k('dino', '🦕', () => this.ba12Zeit('dino')), k('ritter', '🏰', () => this.ba12Zeit('ritter')), k('zukunft', '🚀', () => this.ba12Zeit('zukunft'))),
      el('div', { class: 'knopf-reihe' }, k('morgen', '🌅', () => this.ba12Tageszeit(7, 'morgen')), k('mittag', '☀️', () => this.ba12Tageszeit(12.5, 'mittag')), k('abend', '🌇', () => this.ba12Tageszeit(19.2, 'abend')), k('nacht', '🌙', () => this.ba12Tageszeit(23, 'nacht'))),
      el('div', { class: 'knopf-reihe' }, k('heute', '🏙️', () => this.ba12Zeit('heute')))));
    return true;
  };
  P.ba12Tageszeit = function (h, id) { this.stand.tageszeit = h; this.tagNacht?.(); this.ba12Blitz(); this.ba12ZeitGesprungen = (this.ba12ZeitGesprungen || 0) + 1; sag(tx('zeit_tag', { x: tx(id) }), '⏳', 3000); return true; };
  P.ba12Blitz = function () { const b = el('div', { class: 'ba12-blitz' }); document.body.append(b); setTimeout(() => b.remove(), 700); SFX.wunsch?.(); };
  P.ba12Zeit = function (wann, still) {
    if (wann === 'vergangenheit') wann = 'dino';
    const cv = this.renderer?.domElement; if (cv) cv.style.filter = '';   // kein Bildfilter mehr (in der App unsichtbar) – echte 3D-Veränderung
    this.ba12EpocheWeg();
    if (this.wo !== 'welt' && wann !== 'heute') this.raus?.();
    this.ba12Blitz(); this.ba12Zeitalter = wann; this.ba12ZeitGesprungen = (this.ba12ZeitGesprungen || 0) + 1;
    if (wann === 'heute' || !EPOCHE[wann]) { if (!still) sag(tx('zeit_heute'), '🏙️', 3000); return true; }
    const E = EPOCHE[wann]; this.ba12EpocheAn(E, wann);
    if (!still) sag(tx('zeit_' + wann), wann === 'dino' ? '🦕' : wann === 'ritter' ? '🏰' : '🚀', 6000); return true;
  };
  P.ba12EpocheAn = function (E, wann) {
    const st = this.stadt; const merk = this.ba12EpMerk = { mats: [], npc: [], zeit: this.stand.tageszeit, dinge: [] };
    const gesehen = new Set(); st.gruppe.traverse(o => { const ms = o.isMesh ? [].concat(o.material) : []; for (const m of ms) { if (!m?.color || gesehen.has(m)) continue; gesehen.add(m); merk.mats.push([m, m.color.clone(), m.emissive ? m.emissive.clone() : null, m.emissiveIntensity]); m.color.multiply(new THREE.Color(E.tint));
      if (E.leuchten && m.emissive && (m.emissiveIntensity || 0) < 0.3) { m.emissive.set('#2a6cff'); m.emissiveIntensity = 0.25; } } });
    for (const n of this.npc || []) if (n.auto && n.obj) { merk.npc.push([n.obj, n.obj.visible]); n.obj.visible = false; }
    this.stand.tageszeit = E.zeit;
    // Dinge der Zeit rund um Ryan auf freien Plätzen verteilen (bis 70 m)
    const W = this.welt, p = this.p, platz = (r0, r1) => { for (let v = 0; v < 40; v++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (this.stadt.frei(x, z)) return { x, z }; } return null; };
    const setz = (o, r0, r1, ani) => { const q = platz(r0, r1); if (!q) return; o.position.x += q.x; o.position.z += q.z; W.add(o); merk.dinge.push(o); if (ani) o.userData.ep = ani; };
    if (wann === 'dino') {
      for (let i = 0; i < 10; i++) setz(dino(['#6aa84f', '#8fbf5a', '#c9a25a', '#5a9fbf', '#b57ad6'][i % 5], 0.6 + Math.random() * 0.6), 10, 60, { art: 'laufen', w: Math.random() * 6.28, v: 1 + Math.random() });
      for (let i = 0; i < 40; i++) setz(palme(), 6, 70);
      for (let i = 0; i < 4; i++) setz(flugsaurier(), 15, 60, { art: 'fliegen', w: Math.random() * 6.28, h: 18 + i * 4 });
      const vul = new THREE.Group(); const k = new THREE.Mesh(new THREE.ConeGeometry(30, 40, 12), mat('#6b4a32')); k.position.y = 20; vul.add(k); const lava = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 2, 12), mat('#ff5a1f', { e: '#ff3d00', ei: 1.2 })); lava.position.y = 40; vul.add(lava);
      vul.position.set(p.x + 140, 0, p.z - 120); W.add(vul); merk.dinge.push(vul);
    } else if (wann === 'ritter') {
      for (let i = 0; i < 8; i++) setz(turm(), 12, 65);
      for (let i = 0; i < 16; i++) setz(fahne(['#d32f2f', '#1e63d6', '#f2c318', '#2e9d3a'][i % 4]), 6, 50);
      for (let i = 0; i < 6; i++) setz(pferd(['#8d5a2b', '#f2f2f2', '#3e2a1c'][i % 3]), 8, 40, { art: 'laufen', w: Math.random() * 6.28, v: 1.4 });
      const burg = new THREE.Group(); for (let i = 0; i < 4; i++) { const t = turm(1.8); t.position.set((i % 2 ? 1 : -1) * 18, 0, (i < 2 ? 1 : -1) * 18); burg.add(t); } const m = new THREE.Mesh(new THREE.BoxGeometry(36, 10, 2), mat('#bfb3a0')); m.position.set(0, 5, -18); burg.add(m);
      burg.position.set(p.x + 120, 0, p.z - 100); W.add(burg); merk.dinge.push(burg);
    } else {
      for (let i = 0; i < 12; i++) { const a = schwebeAuto(['#7df9ff', '#ff7df0', '#c6ff7d', '#ffd36b'][i % 4]); a.position.y = 0; setz(a, 8, 60, { art: 'fliegen', w: Math.random() * 6.28, h: 5 + (i % 4) * 3, v: 3 + Math.random() * 3 }); }
      for (let i = 0; i < 10; i++) setz(neonTurm(18 + Math.random() * 30), 20, 80);
      for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(3, 0.25, 8, 28), mat('#7df9ff', { e: '#3fe0ff', ei: 1.2 })); r.position.y = 8 + i; setz(r, 10, 40, { art: 'drehen' }); }
    }
  };
  P.ba12EpocheWeg = function () {
    const m = this.ba12EpMerk; if (!m) return; for (const [mm, c, e, ei] of m.mats) { mm.color.copy(c); if (e) mm.emissive.copy(e); mm.emissiveIntensity = ei; }
    for (const [o, v] of m.npc) o.visible = v; for (const o of m.dinge) o.parent?.remove(o); this.ba12EpMerk = null;
  };
  P.ba12EpocheBewegen = function (dt) {
    const m = this.ba12EpMerk; if (!m) return; const t = (this.ba12EpT = (this.ba12EpT || 0) + dt);
    for (const o of m.dinge) { const a = o.userData.ep; if (!a) continue;
      if (a.art === 'laufen') { a.w += dt * 0.15; const nx = o.position.x + Math.sin(a.w) * a.v * dt, nz = o.position.z + Math.cos(a.w) * a.v * dt; if (this.stadt.frei(nx, nz)) { o.position.x = nx; o.position.z = nz; } else a.w += Math.PI / 2; o.rotation.y = a.w - Math.PI / 2; o.position.y = Math.abs(Math.sin(t * 3 + a.w)) * 0.12; }
      else if (a.art === 'fliegen') { a.w += dt * 0.3; o.position.x += Math.sin(a.w) * (a.v || 6) * dt; o.position.z += Math.cos(a.w) * (a.v || 6) * dt; o.position.y = a.h + Math.sin(t + a.w) * 1.2; o.rotation.y = a.w; }
      else if (a.art === 'drehen') o.rotation.y += dt; }
  };
  // Himmel und Nebel der Epoche (nach dem normalen Tag/Nacht-Wechsel)
  const altTN = P.tagNacht;
  P.tagNacht = function (...a) { const r = altTN.apply(this, a); const w = this.ba12Zeitalter, E = EPOCHE[w];
    if (E && this.ba12EpMerk && this.himmelMat) { this.himmelMat.uniforms.oben.value.set(E.oben); this.himmelMat.uniforms.horizont.value.set(E.hor); this.welt.fog?.color.set(E.fog); } return r; };

  // ================= (2) Pinguin-Kraft =================
  P.ba12PinguinKraft = function () {
    const S = sc(this); if (!S) return false; this.ba12Pinguin = { bis: Date.now() + dauer(this, 30) * 1000, vx: 0, vz: 0, spur: 0, schnee: null };
    const N = 160, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = Math.random() * 8; pos[i * 3 + 2] = (Math.random() - 0.5) * 16; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.16 })); S.add(pts); this.ba12Pinguin.schnee = pts;
    const eis = new THREE.Mesh(new THREE.CircleGeometry(4, 28), new THREE.MeshStandardMaterial({ color: '#d6f4ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 })); eis.rotation.x = -Math.PI / 2; eis.position.set(this.p.x, 0.04, this.p.z); S.add(eis); fx(this, { dauer: 8, f: (dt, t) => { eis.material.opacity = 0.85 * (1 - t / 8); }, ende: () => S.remove(eis) });
    this.ba12Pinguine = (this.ba12Pinguine || 0) + 1; sag(tx('pinguin'), '🐧'); return true;
  };
  const altFuss = P.zuFuss;
  P.zuFuss = function (dt) {
    const Pg = this.ba12Pinguin; if (!Pg) return altFuss.call(this, dt);
    if (Date.now() > Pg.bis || this.ba12Flug) { Pg.schnee?.parent?.remove(Pg.schnee); this.fig.group.rotation.x = 0; this.ba12Pinguin = null; if (this.p.y < 0) this.p.y = 0; return altFuss.call(this, dt); }
    const st = this.stadt, of = st.frei, B = CFG.bewegung, l0 = B.laufen, li0 = B.laufenInnen; const vx = this.p.x, vz = this.p.z;
    const nass = this.wo === 'welt' && st.zelle(this.p.x, this.p.z) === 2; if (nass) { Pg.vx *= Math.pow(0.05, dt); Pg.vz *= Math.pow(0.05, dt); }
    st.frei = (x, z) => { const c = st.zelle(x, z); return c === 0 || c === 2; }; B.laufen = l0 * (nass ? 2.2 : 1.7); B.laufenInnen = li0 * 1.5;
    let r; try { r = altFuss.call(this, dt); } finally { st.frei = of; B.laufen = l0; B.laufenInnen = li0; }
    // Rutschen: Schwung bleibt, wenn man loslässt
    const dx = this.p.x - vx, dz = this.p.z - vz, sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
    if (sp > 0.5) { Pg.vx = dx / dt; Pg.vz = dz / dt; } else { Pg.vx *= Math.pow(0.35, dt); Pg.vz *= Math.pow(0.35, dt); const nx = this.p.x + Pg.vx * dt, nz = this.p.z + Pg.vz * dt; const ok = this.wo === 'welt' ? [0, 2].includes(st.zelle(nx, nz)) : frei(this, nx, nz); if (ok && Math.hypot(Pg.vx, Pg.vz) > 0.4) { this.p.x = nx; this.p.z = nz; } }
    const schnell = Math.hypot(Pg.vx, Pg.vz) > 4; this.fig.group.rotation.x = schnell ? -1.25 : 0;   // Bauch-Rutschen
    const imWasser = this.wo === 'welt' && st.zelle(this.p.x, this.p.z) === 2; if (imWasser) { this.p.y = -0.7; this.p.vy = 0; this.ba12Geschwommen = (this.ba12Geschwommen || 0) + dt; } else if (this.p.y < 0) this.p.y = 0;
    this.fig.group.position.set(this.p.x, this.p.y, this.p.z);
    if (Pg.schnee) Pg.schnee.position.set(this.p.x, imWasser ? -0.5 : 0, this.p.z);
    Pg.spur += Math.hypot(this.p.x - vx, this.p.z - vz); if (Pg.spur > 0.9 && !imWasser) { Pg.spur = 0; const S = sc(this); const d = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), new THREE.MeshStandardMaterial({ color: '#e3f7ff', roughness: 0.05, transparent: true, opacity: 0.8 })); d.rotation.x = -Math.PI / 2; d.position.set(this.p.x, 0.035, this.p.z); S.add(d); fx(this, { dauer: 6, f: (dt2, t) => { d.material.opacity = 0.8 * (1 - t / 6); }, ende: () => S.remove(d) }); this.ba12EisSpur = (this.ba12EisSpur || 0) + 1; }
    return r;
  };

  // ================= (3) Raupen-Kraft: echte Raupe, unbegrenzt =================
  P.ba12RaupeKraft = function () {
    const S = sc(this); if (!S) return false; (this.ba12Raupen ||= []);
    if (this.ba12Raupen.length >= 5) { const alt = this.ba12Raupen.shift(); alt.g.parent?.remove(alt.g); }
    const g = new THREE.Group(), segs = []; const gruen = ['#7bd23f', '#5fbf2a'];
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 0.32 : 0.27, 14, 12), mat(gruen[i % 2])); s.position.set(0, 0.3, -i * 0.38); g.add(s); segs.push(s);
      if (i > 0) for (const x of [-0.18, 0.18]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5), mat('#3d7a1a')); b.position.set(x, -0.18, 0); s.add(b); } }
    for (const x of [-0.12, 0.12]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#fff')); a.position.set(x, 0.12, 0.26); segs[0].add(a); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), mat('#111')); pu.position.set(0, 0, 0.05); a.add(pu);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5), mat('#333')); f.position.set(x * 1.3, 0.38, 0.1); f.rotation.z = x * 2; segs[0].add(f); }
    const v = vor(this, 2); g.position.set(v.x, 0, v.z); g.rotation.y = this.p.rot || 0; S.add(g);
    const R = { g, segs, w: this.p.rot || 0, t: 0, gefressen: 0, blumen: 0, S }; this.ba12Raupen.push(R); this.ba12RaupenZahl = (this.ba12RaupenZahl || 0) + 1;
    sag(tx('raupe'), '🐛'); return true;
  };
  P.ba12RaupenBewegen = function (dt) {
    const L = this.ba12Raupen; if (!L?.length) return;
    for (const R of [...L]) { R.t += dt; const g = R.g; if (g.parent !== sc(this)) { L.splice(L.indexOf(R), 1); continue; }
      R.segs.forEach((s, i) => { s.position.y = 0.3 + Math.max(0, Math.sin(R.t * 6 - i * 0.8)) * 0.12; s.position.x = Math.sin(R.t * 3 - i * 0.6) * 0.06; });
      if (R.t < 22) {
        const sp = 0.9, nx = g.position.x + Math.sin(R.w) * sp * dt, nz = g.position.z + Math.cos(R.w) * sp * dt;
        // frisst Blöcke und kleine Dinge vor sich weg (macht den Weg frei)
        const w7 = this.stand.w7; if (this.wo === 'welt' && w7?.bloecke) { const k = Math.round(nx / 1.5) + ',' + Math.round(nz / 1.5); if (w7.bloecke[k]?.length) { w7.bloecke[k].pop(); if (!w7.bloecke[k].length) delete w7.bloecke[k]; this.w7BloeckeZeichnen?.(); R.gefressen++; SFX.klick?.(); } }
        for (const o of this.ba12Dinge || []) if (o.parent === R.S && !o.userData?.loch && !o.userData?.leiter && o.position.distanceTo(g.position) < 0.9) { o.parent.remove(o); R.gefressen++; }
        if (frei(this, nx, nz)) { g.position.x = nx; g.position.z = nz; } else R.w += Math.PI / 2 + Math.random();
        g.rotation.y = R.w; if (Math.random() < dt * 0.25) R.w += (Math.random() - 0.5) * 1.2;
        if ((R.bl = (R.bl || 0) + dt) > 1.6) { R.bl = 0; const b = blume(['#ff6fb1', '#ffd34d', '#8fd3ff', '#c38cff'][R.blumen % 4]); b.position.set(g.position.x - Math.sin(R.w) * 1.2, 0, g.position.z - Math.cos(R.w) * 1.2); R.S.add(b); R.blumen++; this.ba12Blumen = (this.ba12Blumen || 0) + 1; }
      } else if (!R.puppe) { R.puppe = true; R.segs.forEach(s => s.visible = false); const p = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), mat('#c9a86a')); p.scale.y = 1.6; p.position.y = 0.6; g.add(p); R.pk = p; }
      else if (R.t > 25 && !R.falter) { R.falter = true; g.remove(R.pk); const f = schmetterling(); f.position.y = 0.8; g.add(f); R.f = f; sag(tx('raupe_fertig'), '🦋', 3500); }
      else if (R.falter) { const zx = this.p.x, zz = this.p.z, d = Math.hypot(zx - g.position.x, zz - g.position.z); R.f.children.forEach((c, i) => { if (i) c.rotation.y = Math.sin(R.t * 18) * 0.9 * (i % 2 ? 1 : -1); });
        if (d > 1) { g.position.x += (zx - g.position.x) / d * 4 * dt; g.position.z += (zz - g.position.z) / d * 4 * dt; R.f.position.y = 1.4 + Math.sin(R.t * 4) * 0.3; }
        else { this.stand.geld = (this.stand.geld || 0) + 100; this.hudAktualisieren?.(); SFX.muenze?.(); toast('🦋 +100 🪙', 2000); g.parent?.remove(g); L.splice(L.indexOf(R), 1); this.ba12FalterGeschenk = (this.ba12FalterGeschenk || 0) + 1; } }
    }
  };

  // ================= (6) Glück: viel Abwechslung, passend zur Lage =================
  const altGlueck = P.ba12Glueck;
  P.ba12Glueck = function () {
    const p = this.p, dx = Math.sin(p.rot || 0), dz = Math.cos(p.rot || 0);
    let lage = 'frei';
    if (this.wo === 'welt') { for (let d = 1; d <= 9; d += 0.5) { const z = this.stadt.zelle(p.x + dx * d, p.z + dz * d); if (z === 0) continue; lage = z === 2 ? 'wasser' : z === 1 ? 'wand' : 'frei'; break; } } else lage = 'innen';
    const nacht = (this.stand.tageszeit ?? 12) > 19.5 || (this.stand.tageszeit ?? 12) < 6.5;
    const POOL = { wasser: ['bruecke', 'boot', 'bruecke', 'boot', 'pinguin'], wand: ['leiter', 'seil', 'trampolin', 'leiter', 'stab', 'ballon'], innen: ['ball', 'kiste', 'laterne', 'seifenblasen', 'hund', 'trampolin'],
      frei: ['skateboard', 'ballon', 'schirm', 'kiste', 'rucksack', 'pony', 'seifenblasen', 'auto', 'hund', 'stab', 'trampolin', 'ball'] }[lage];
    let liste = [...POOL]; if (nacht && lage !== 'wasser') liste.unshift('laterne');
    const zuletzt = this.ba12GlueckZuletzt ||= []; let wahl = liste.filter(a => !zuletzt.includes(a)); if (!wahl.length) wahl = liste;
    const art = nacht && !zuletzt.includes('laterne') && lage !== 'wasser' ? 'laterne' : wahl[Math.floor(Math.random() * wahl.length)];
    zuletzt.push(art); if (zuletzt.length > 4) zuletzt.shift(); this.ba12GlueckArt = art; this.ba12GlueckArten = [...new Set([...(this.ba12GlueckArten || []), art])];
    this.w7Funken?.(); SFX.wunsch?.();
    if (['bruecke', 'leiter', 'schluessel'].includes(art)) { const r = altGlueck.call(this); this.ba12GlueckArt = this.ba12GlueckArt || art; return r; }
    const m = tx('glueck')[art] || ''; const S = sc(this);
    switch (art) {
      case 'trampolin': this.ba12Erfinder('trampolin'); break;
      case 'rucksack': this.ba12Erfinder('rucksack'); break;
      case 'laterne': this.ba12Erfinder('laterne'); break;
      case 'ball': this.ba12ObjektBauen?.('ball', 1, '#ffffff'); break;
      case 'pony': this.adminWunsch?.('ein pony', 'glueck'); break;
      case 'hund': this.ba12ObjektBauen?.('hund', 1, '#c68642'); break;
      case 'auto': this.autoKnopf?.(); break;
      case 'seil': this.ba12Seil(); return true;
      case 'stab': this.ba12Stab(); return true;
      case 'pinguin': this.ba12PinguinKraft(); return true;
      case 'kiste': { const k = kiste(); const v = vor(this, 2); k.position.set(v.x, 0, v.z); k.rotation.y = this.p.rot || 0; S.add(k); fx(this, { dauer: 4, f: (dt, t) => { k.children[1].rotation.x = -Math.min(1.9, t * 2); }, ende: () => S.remove(k) }); this.stand.geld = (this.stand.geld || 0) + 200; this.hudAktualisieren?.(); SFX.muenze?.(); break; }
      case 'seifenblasen': { const g = new THREE.Group(); for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15 + Math.random() * 0.2, 10, 8), new THREE.MeshStandardMaterial({ color: ['#bff', '#fbf', '#ffb'][i % 3], transparent: true, opacity: 0.45, roughness: 0, metalness: 0.4 })); b.position.set((Math.random() - 0.5) * 6, Math.random() * 2, (Math.random() - 0.5) * 6); b.userData.v = 0.6 + Math.random(); g.add(b); }
        g.position.set(this.p.x, 0.5, this.p.z); S.add(g); fx(this, { dauer: 10, f: (dt) => g.children.forEach(b => { b.position.y += b.userData.v * dt; b.position.x += Math.sin(b.position.y * 2) * dt * 0.3; }), ende: () => S.remove(g) }); break; }
      case 'skateboard': { const B = CFG.bewegung, l0 = B.laufen, li0 = B.laufenInnen; B.laufen = l0 * 1.9; B.laufenInnen = li0 * 1.5; const brett = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 1.1), mat('#ff7043')); b.position.y = 0.12; brett.add(b);
        for (const [x, z] of [[-0.18, 0.38], [0.18, 0.38], [-0.18, -0.38], [0.18, -0.38]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), mat('#333')); r.rotation.z = Math.PI / 2; r.position.set(x, 0.06, z); brett.add(r); }
        this.fig.group.add(brett); fx(this, { dauer: dauer(this, 20), f: () => {}, ende: () => { brett.parent?.remove(brett); B.laufen = l0; B.laufenInnen = li0; } }); break; }
      case 'ballon': { const bl = new THREE.Group(); const k = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 14), mat('#e53935')); k.scale.y = 1.2; k.position.y = 4.4; bl.add(k); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.2, 4), mat('#eee')); s.position.y = 2.9; bl.add(s); this.fig.group.add(bl);
        const z = this.ba12ZielVorne(14); this.ba12FlugStart(z, this.wo === 'welt' ? 9 : 2.2, 6, 'ballon', { ende: () => bl.parent?.remove(bl) }); break; }
      case 'schirm': { const sch = new THREE.Group(); const d = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#8e24aa', side: THREE.DoubleSide })); d.position.y = 2.9; sch.add(d); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), mat('#333')); st.position.y = 2.3; sch.add(st); this.fig.group.add(sch);
        const z = this.ba12ZielVorne(12); this.ba12FlugStart(z, this.wo === 'welt' ? 4.5 : 1.6, 3.5, 'schirm', { ende: () => sch.parent?.remove(sch) }); break; }
      case 'boot': { const z = this.ba12UferGegenueber(); const boot = new THREE.Group(); const r = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 2.6), mat('#8d5a2b')); r.position.y = 0.25; boot.add(r); const se = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide })); se.position.set(0, 1.4, 0); boot.add(se); this.fig.group.add(boot); boot.position.y = -0.2;
        this.ba12FlugStart(z || this.ba12ZielVorne(10), 0.25, 5, 'boot', { ende: () => boot.parent?.remove(boot) }); break; }
    }
    sag(m, '🍀', 3500); return true;
  };
  P.ba12ZielVorne = function (weit) { for (let d = weit; d >= 2; d -= 0.5) { const v = vor(this, d); if (frei(this, v.x, v.z) && frei(this, v.x + 0.4, v.z) && frei(this, v.x - 0.4, v.z)) return v; } return { x: this.p.x, z: this.p.z }; };
  P.ba12UferGegenueber = function () { const p = this.p, dx = Math.sin(p.rot || 0), dz = Math.cos(p.rot || 0); let im = false; for (let d = 1; d < 50; d += 0.5) { const c = this.stadt.zelle(p.x + dx * d, p.z + dz * d); if (c === 2) im = true; else if (im && c === 0) return { x: p.x + dx * (d + 1), z: p.z + dz * (d + 1) }; } return null; };

  // ================= (5) KI: falsches «kein WLAN» =================
  // Ursache: Der Helfer-Vermittler im Internet ist noch eine alte Version ohne «/azure/text» (antwortet 404). Jeder Fehler wurde als «kein Internet» gemeldet.
  // Jetzt: bei Fehler automatisch der zweite Weg (Gemini über denselben Vermittler); Meldung nur «kein WLAN», wenn das Gerät wirklich offline ist.

  P.ba12KiKaputtText = function () { return tx('ki_kaputt'); };
  CFG.ba12 = Object.assign(CFG.ba12 || {}, { vipSek: 12 });   // Amjad 30.12.: echter Flug ca. 10 Sekunden

  // ================= Kraft-Verteilung =================
  const altKraft = P.ba12Kraft;
  P.ba12Kraft = function (id, opt) {
    const NEU = { pinguin: () => this.ba12PinguinKraft(), raupe: () => this.ba12RaupeKraft() };
    if (NEU[id]) { if (!this.istRA?.()) { toast('🔒', 1500); return false; } SFX.wunsch?.(); (this.ba12KraftZahl ||= {})[id] = (this.ba12KraftZahl[id] || 0) + 1; return NEU[id](); }
    return altKraft.call(this, id, opt);
  };

  // ================= (7) Echter Flug =================
  const altBuchen = P.ba12Buchen;
  P.ba12Buchen = function (L, art) {
    const r = altBuchen.call(this, L, art); if (!r) return r;
    const fl = this.stand.ba12?.flug; if (art === 'vip' && fl) { fl.start = Date.now(); fl.ankunft = Date.now() + 12000; }   // Amjad 30.12.: Flug ca. 10 Sekunden
    clearInterval(this.ba12VipUhr); $('ba12-kabine')?.remove();
    this.ba12FlugSzene(L, art === 'vip' ? 'vip' : 'normal'); return r;
  };
  P.ba12VipFlug = function (L) { this.ba12FlugSzene(L, 'vip'); };
  const altLanden = P.ba12Landen;
  P.ba12Landen = function (...a) {
    const f = this.stand.ba12?.flug; if (f && f.ankunft <= Date.now() && !f.vip && !this.ba12LandeSzeneGezeigt) { const L = LAENDER.find(l => l.id === f.ziel); this.ba12LandeSzeneGezeigt = true; this.ba12FlugSzene(L, 'landung'); return true; }
    this.ba12LandeSzeneGezeigt = false; return altLanden.apply(this, a);
  };
  P.ba12FlugSzene = function (L, modus) {
    $('ba12-flug3d')?.remove(); const g = this; const f = this.stand.ba12?.flug || { start: Date.now(), ankunft: Date.now() + 60000 };
    const W = innerWidth, H = innerHeight;
    const wrap = el('div', { class: 'ba12-flug3d', id: 'ba12-flug3d' }); const cv = document.createElement('canvas'); wrap.append(cv);
    const titel = el('div', { class: 'ba12-f-titel' }, `✈️ ${tx('flug_titel', { x: `${L.flagge} ${nm(L)}` })}`), phase = el('div', { class: 'ba12-f-phase' }), balken = el('div', { class: 'ba12-f-balken-in' }), flieger = el('div', { class: 'ba12-f-flieger' }, '✈️'),
      karte = el('div', { class: 'ba12-f-karte' }, el('span', {}, '🇨🇭'), el('div', { class: 'ba12-f-balken' }, balken, flieger), el('span', {}, L.flagge)), sterneEl = el('div', { class: 'ba12-f-sterne' }, '⭐ 0');
    const kn = el('div', { class: 'ba12-f-knoepfe' }); const fensterK = el('button', { class: 'ba12-f-k', id: 'ba12-f-fenster' }, '🪟 ' + tx('fenster')), snackK = el('button', { class: 'ba12-f-k', id: 'ba12-f-snack' }, '🧃 ' + tx('snack'));
    kn.append(fensterK, snackK); if (modus === 'normal') { const w = el('button', { class: 'ba12-f-k gruen', id: 'ba12-f-weiter' }, '🎮 ' + tx('weiter')); kn.append(w); g.ba12TippKnopf(w, () => ende(false)); }
    const rahmen = el('div', { class: 'ba12-f-fensterrahmen', hidden: true });
    wrap.append(titel, phase, karte, sterneEl, kn, rahmen); document.body.append(wrap);
    let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false }); } catch (e) { console.warn('flug3d', e); wrap.remove(); return modus === 'landung' ? altLanden.call(this) : null; }
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); r.setSize(W, H, false); cv.style.width = '100%'; cv.style.height = '100%';
    const S = new THREE.Scene(); S.background = new THREE.Color('#8fc8ff'); S.fog = new THREE.Fog('#bfe3ff', 200, 900);
    const cam = new THREE.PerspectiveCamera(60, W / H, 0.5, 2000); S.add(new THREE.HemisphereLight('#ffffff', '#6b8a5a', 1.3)); const sun = new THREE.DirectionalLight('#fff4e0', 1.8); sun.position.set(200, 400, 100); S.add(sun);
    // Boden: Felder, Wald, Seen (scrollt); Start- und Landebahn
    const tex = bodenTextur(L.id); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(30, 30);
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); boden.rotation.x = -Math.PI / 2; S.add(boden);
    const bahn = new THREE.Group(); const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(30, 900), mat('#3b3f45')); asphalt.rotation.x = -Math.PI / 2; asphalt.position.y = 0.05; bahn.add(asphalt);
    for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 10), mat('#ffffff')); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.08, -440 + i * 22); bahn.add(s); }
    const fahne = flaggeTafel(modus === 'landung' || modus === 'vip' ? L.flagge : '🇨🇭'); fahne.position.set(25, 8, 40); bahn.add(fahne); S.add(bahn);
    // Flugzeug (eigenes Design, ohne Marke)
    const fz = flugzeug(); S.add(fz);
    // Wolken und Sterne in den Wolken
    const wolken = []; for (let i = 0; i < 46; i++) { const w = wolke(); w.position.set((Math.random() - 0.5) * 500, 80 + Math.random() * 90, -Math.random() * 900); S.add(w); wolken.push(w); }
    const sterne = []; for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(2.2), mat('#ffd54f', { e: '#ffb300', ei: 1.2 })); s.position.set((Math.random() - 0.5) * 120, 110 + Math.random() * 30, -100 - Math.random() * 700); S.add(s); sterne.push(s); }
    let gefangen = 0, fenster = false, snack = 0, aus = false;
    g.ba12TippKnopf(fensterK, () => { fenster = !fenster; rahmen.hidden = !fenster; fensterK.classList.toggle('an', fenster); });
    g.ba12TippKnopf(snackK, () => { snack++; SFX.muenze?.(); toast(['🧃', '🥪', '🍎', '🍪'][snack % 4] + ' 😋', 1500); g.ba12FlugSnack = snack; });
    cv.addEventListener('pointerup', e => { const m = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); const ray = new THREE.Raycaster(); ray.setFromCamera(m, cam); const h = ray.intersectObjects(sterne.filter(s => s.visible))[0];
      if (h) { h.object.visible = false; gefangen++; sterneEl.textContent = `⭐ ${gefangen}`; g.stand.geld = (g.stand.geld || 0) + 20; g.hudAktualisieren?.(); SFX.muenze?.(); g.ba12FlugSterne = gefangen; } });
    // Ablauf
    const jetzt = Date.now(); const gesamt = modus === 'vip' ? Math.max(10, (f.ankunft - jetzt) / 1000) : modus === 'normal' ? 45 : 16;
    const TS = modus === 'landung' ? 0 : Math.min(10, gesamt * 0.3), TL = modus === 'normal' ? 0 : Math.min(12, gesamt * 0.35);   // Start (s), Landung (s)
    const sagPh = (k) => { if (phase.dataset.k === k) return; phase.dataset.k = k; const m = k === 'start' ? tx('start') : k === 'reise' ? `${tx('reise')} · ${tx('sterne')}` : k === 'landung' ? tx('landung', { x: nm(L) }) : tx('einsteigen'); phase.textContent = m; if (k !== 'reise') sprich(null, m); };
    g.ba12FlugPhase = 'einsteigen'; g.ba12ImFlug = true; g.ba12FlugModus = modus;
    const altLoop = true; g.renderer?.setAnimationLoop(null);
    const t0 = performance.now(); let letzt = t0;
    const schritt = () => {
      if (aus) return; const nu = performance.now(), dt = Math.min(0.1, (nu - letzt) / 1000); letzt = nu; const t = (nu - t0) / 1000;
      let x = 0, y = 2.2, z = 0, pitch = 0;
      if (modus === 'landung') { const k = Math.min(1, t / gesamt); bahn.position.z = -600 + k * 600; y = Math.max(2.2, 130 * Math.pow(1 - Math.min(1, k * 1.15), 1.4)); pitch = y > 3 ? -0.08 : 0; z = 0; g.ba12FlugPhase = k < 0.85 ? 'landung' : 'gelandet'; sagPh('landung'); tex.offset.y -= dt * (1 - k) * 0.8; }
      else if (t < TS) { const k = t / TS; g.ba12FlugPhase = 'start'; sagPh(k < 0.15 ? 'einsteigen' : 'start'); const tt = Math.max(0, k - 0.15) * 10; z = -tt * tt * 3; if (k > 0.6) { const u = (k - 0.6) * 10; y = 2.2 + u * u * 5; pitch = 0.18; } bahn.position.z = 0; }
      else if (t < gesamt - TL) { g.ba12FlugPhase = 'reise'; sagPh('reise'); y = 130 + Math.sin(t * 0.5) * 2; pitch = 0; tex.offset.y -= dt * 0.25; bahn.visible = false;
        for (const w of wolken) { w.position.z += 60 * dt; if (w.position.z > 60) { w.position.z = -900; w.position.x = (Math.random() - 0.5) * 500; } }
        for (const s of sterne) { s.position.z += 60 * dt; s.rotation.y += dt * 2; if (s.position.z > 40) { s.position.z = -800; s.visible = true; s.position.x = (Math.random() - 0.5) * 120; } } }
      else { const k = (t - (gesamt - TL)) / TL; g.ba12FlugPhase = k < 0.85 ? 'landung' : 'gelandet'; sagPh('landung'); bahn.visible = true; bahn.position.z = -600 + k * 600; y = Math.max(2.2, 130 * Math.pow(1 - Math.min(1, k * 1.15), 1.4)); pitch = y > 3 ? -0.08 : 0; tex.offset.y -= dt * (1 - k) * 0.3;
        if (!fahne.userData.ziel) { fahne.userData.ziel = true; bahn.remove(fahne); const f2 = flaggeTafel(L.flagge); f2.position.set(25, 8, 40); bahn.add(f2); } }
      fz.position.set(x, y, z); fz.rotation.x = pitch; fz.rotation.z = Math.sin(t * 0.7) * 0.03; fz.children.forEach(c => { if (c.userData.prop) c.rotation.z += dt * 40; });
      if (fenster) { cam.position.set(fz.position.x - 1.9, fz.position.y + 0.7, fz.position.z + 3.2); cam.lookAt(fz.position.x - 30, fz.position.y - 9, fz.position.z + 1.5); }
      else { cam.position.set(fz.position.x + 9, fz.position.y + 6, fz.position.z + 22); cam.lookAt(fz.position.x, fz.position.y + 1, fz.position.z - 6); }
      const q = modus === 'landung' ? 1 : Math.min(1, Math.max(0, (Date.now() - f.start) / Math.max(1, f.ankunft - f.start)));
      balken.style.width = (q * 100) + '%'; flieger.style.left = `calc(${q * 100}% - 12px)`;
      const rest = Math.max(0, gesamt - t); titel.textContent = `✈️ ${tx('flug_titel', { x: `${L.flagge} ${nm(L)}` })} · ${tx('noch', { x: modus === 'normal' ? dauerText(f.ankunft - Date.now()) : dauerText(rest * 1000) })}`;
      r.render(S, cam);
      if (t >= gesamt) { ende(modus !== 'normal'); return; }
      g.ba12FlugRAF = requestAnimationFrame(schritt);
    };
    const ende = (landen) => {
      if (aus) return; aus = true; cancelAnimationFrame(g.ba12FlugRAF);
      try { r.dispose(); r.forceContextLoss?.(); } catch {} wrap.remove(); g.ba12ImFlug = false;
      g.uhr?.getDelta?.(); g.renderer?.setAnimationLoop(() => g.frame());
      g.ba12Fluege3d = (g.ba12Fluege3d || 0) + 1;
      if (landen) { const st = g.stand.ba12; if (st?.flug) st.flug.ankunft = Math.min(st.flug.ankunft, Date.now()); g.ba12LandeSzeneGezeigt = true; altLanden.call(g); g.ba12LandeSzeneGezeigt = false; setTimeout(() => sag(tx('gelandet', { x: nm(L) }), L.flagge, 4000), 800); }
      else g.ba12FlugHud?.();
    };
    this.ba12FlugEnde = ende; g.ba12FlugRAF = requestAnimationFrame(schritt); return true;
  };

  // ================= Mikrofon-Reise: Länder sicher finden + Rückmeldung =================
  const altFinden = P.ba12LandFinden;
  P.ba12LandFinden = function (text) {
    const n = String(text || '').toLowerCase();
    if (/pal(ä|a|ae)stin|palestin|فلسطين/.test(n)) { const x = altFinden.call(this, 'PS') || { c: 'PS', n: { de: 'Palästina', en: 'Palestine', ar: 'فلسطين' } }; x.n = { de: 'Palästina', en: 'Palestine', ar: 'فلسطين' }; return x; }
    return altFinden.call(this, text);
  };
  const altInfo = P.ba12LandInfo;
  P.ba12LandInfo = function (c) { const L = altInfo.call(this, c); if (L && String(c).toUpperCase() === 'PS') L.name = { de: 'Palästina', en: 'Palestine', ar: 'فلسطين' }; return L; };
  const altFragen = P.ba12LandFragen;
  P.ba12LandFragen = function (x) { const L = altFragen.call(this, x); if (L) { const m = tx('verstanden', { x: nm(L) }); toast(`${L.flagge} ${m}`, 3000); } return L; };

  const ALIAS2 = [[/amerika|america|\busa\b|u ?s ?a\b|vereinigte staaten|united states|أمريكا|امريكا|أميركا|اميركا|الولايات المتحدة/, 'United States'], [/kanada|canada|كندا/, 'Canada'], [/ägypten|agypten|aegypten|egypt|مصر/, 'Egypt'], [/china|الصين/, 'China'],
    [/strand|beach|شاطئ/, 'Spain'], [/türkei|turkei|turkey|تركيا/, 'Turkey'], [/syrien|syria|سوريا|سورية/, 'Syria'], [/libanon|lebanon|لبنان/, 'Lebanon'], [/jordanien|jordan|الأردن|الاردن/, 'Jordan']];
  const altF2 = P.ba12LandFinden;
  P.ba12LandFinden = function (text) { const n = String(text || '').toLowerCase().trim(); for (const [re, name] of ALIAS2) if (re.test(n)) { const x = altF2.call(this, name); if (x) return x; } return altF2.call(this, text); };
  // Jedes Land bekommt eine eigene Welt (vorher stürzte der Bau für alle Länder ausser Kanada/China/Ägypten ab → man blieb in Basel)
  const altW8 = P.welt8Bauen;
  P.welt8Bauen = function (innen, def, ...a) {
    if (def?.welt8 !== 'land12' || ['ca', 'cn', 'eg'].includes(def.land)) return altW8.call(this, innen, def, ...a);
    const sc = innen.scene, W = innen.W, D = innen.D, id = def.land, L = LAENDER.find(l => l.id === id) || { id, flagge: def.icon || '🏳️', name: def.name };
    for (const ch of [...sc.children]) if (ch.isMesh || ch.isGroup) sc.remove(ch);
    const warm = ['eg', 'ae', 'sa', 'ps', 'jo', 'ma', 'dz', 'tn', 'ly', 'qa', 'kw', 'om', 'iq', 'sy', 'lb', 'il', 'es', 'gr', 'it', 'pt', 'tr', 'mx', 'br', 'th', 'in', 'au', 'id', 'cu', 'do', 'ph', 'vn', 'my', 'sg', 'ng', 'ke', 'tz', 'za'].includes(id);
    const kalt = ['no', 'se', 'fi', 'is', 'ru', 'gl', 'ca'].includes(id);
    const himmel = kalt ? '#dbeeff' : warm ? '#9fd4ff' : '#bfe3ff', bodenF = kalt ? '#f2f6fa' : warm ? '#e6cf98' : '#7fbf5a';
    sc.background = new THREE.Color(himmel); sc.fog = new THREE.Fog(sc.background, 60, 170);
    innen.welt8 = { art: 'land12', land: id, wesen: [], kisten: [], deko: [] }; innen.hindernisse.length = 0;
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(W + 120, D + 120), mat(bodenF, { r: 1 })); boden.rotation.x = -Math.PI / 2; sc.add(boden);
    // Meer und Strand auf einer Seite
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(18, D + 120), mat('#f1dca4', { r: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(W / 2 + 6, 0.02, 0); sc.add(sand);
    const meer = new THREE.Mesh(new THREE.PlaneGeometry(60, D + 120), new THREE.MeshStandardMaterial({ color: '#2f8fd8', roughness: 0.15, metalness: 0.3 })); meer.rotation.x = -Math.PI / 2; meer.position.set(W / 2 + 45, 0.03, 0); sc.add(meer); innen.welt8.meer = meer;
    for (let i = 0; i < 6; i++) { const sch = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat('#ddd')); st.position.y = 1.2; sch.add(st); const d = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 10), mat(['#ff6f61', '#ffd34d', '#4fc3f7'][i % 3])); d.position.y = 2.5; sch.add(d); sch.position.set(W / 2 + 3 + (i % 2) * 4, 0, -D / 2 + 8 + i * (D - 16) / 6); sc.add(sch); }
    // Flagge (Emoji des Landes) und ein Wahrzeichen
    const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 200); x.font = '160px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L.flagge, 150, 110);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const fa = new THREE.Group(); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 8), mat('#d8d8d8')); mast.position.y = 3; fa.add(mast);
    const tuch = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); tuch.position.set(1.25, 5.1, 0); fa.add(tuch); fa.userData.tuch = tuch; fa.position.set(4, 0, D / 2 - 6); sc.add(fa); innen.welt8.fahne = fa;
    const denk = new THREE.Group(); const sock = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 5), mat('#d9d2c3')); sock.position.y = 0.6; denk.add(sock); const sae = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 14, 8), mat('#efe6d2')); sae.position.y = 8; denk.add(sae);
    const kr = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 10), mat('#ffd24a', { e: '#ffb300', ei: 0.4, m: 0.6 })); kr.position.y = 16; denk.add(kr); denk.position.set(0, 0, -D / 2 + 14); sc.add(denk); innen.block(0, -D / 2 + 14, 5, 5);
    // Häuser in fröhlichen Farben, Bäume, Menschen
    const farben = warm ? ['#f4e1c1', '#e9c9a0', '#ffffff', '#f2d4a7', '#cfe8d8'] : ['#f6c8a0', '#cfe0f5', '#f7e08a', '#d7e8c4', '#f3b9b9'];
    for (let i = 0; i < 16; i++) { const s2 = i % 2 ? 1 : -1, z = -D / 2 + 10 + Math.floor(i / 2) * (D - 24) / 8, xx = s2 * (W / 2 - 7); const h = 4 + Math.random() * 6, w = 6, d2 = 6;
      const hs = new THREE.Mesh(new THREE.BoxGeometry(w, h, d2), mat(farben[i % farben.length])); hs.position.set(xx, h / 2, z); sc.add(hs); innen.block(xx, z, w, d2);
      const dach = warm ? new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, d2 + 0.4), mat('#c8b89a')) : new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, 2.4, 4), mat('#b5523a')); dach.position.set(xx, h + (warm ? 0.2 : 1.2), z); if (!warm) dach.rotation.y = Math.PI / 4; sc.add(dach);
      for (let f = 0; f < 3; f++) { const fe = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), mat('#3d5a73')); fe.position.set(xx - s2 * (w / 2 + 0.01), 1.6 + (f % 2) * 2.2, z - 1.6 + f * 1.6); fe.rotation.y = -s2 * Math.PI / 2; sc.add(fe); } }
    for (let i = 0; i < 18; i++) { const xx = (Math.random() - 0.5) * (W - 22), z = (Math.random() - 0.5) * (D - 16); if (Math.abs(xx) < 4 && z > D / 2 - 14) continue; const b = warm ? palme() : new THREE.Group();
      if (!warm) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2, 7), mat('#6d4c41')); st.position.y = 1; b.add(st); const k = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 9), mat(kalt ? '#2f6b4a' : '#3f8f3a')); k.position.y = 4; b.add(k); }
      b.position.set(xx, 0, z); sc.add(b); innen.block(xx, z, 0.8, 0.8); }
    innen.start.set(0, 0, D / 2 - 4); this.welt8Knopf?.(true); const hb = $('k-nach-hause'); if (hb) hb.textContent = '✈️ ' + ({ de: 'Nach Hause fliegen', en: 'Fly home', ar: 'العودة بالطائرة' }[getLang()] || 'Nach Hause fliegen');
    this.ba12LandGebaut = id;
    setTimeout(() => { if (this.innen === innen) { const m = tx('gelandet', { x: nm(L) }); sprechblase(`${L.flagge} ${m}`, 6000); sprich(null, m); } }, 500);
  };

  // ================= Einbau =================
  const bild = function (dt) { try { this.ba12EpocheBewegen(dt); this.ba12RaupenBewegen(dt); } catch (e) { if (!this.ba12jFehler) { this.ba12jFehler = true; console.warn('ba12j', e); } } };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); bild.call(this, dt); };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); bild.call(this, dt); };
}

// ---------- Modelle (alle eigenes Design) ----------
function dino(c, s = 1) { const g = new THREE.Group(); const m = mat(c); const k = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), m); k.scale.set(1.6, 1, 1); k.position.y = 2.2; g.add(k);
  const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3.4, 10), m); hals.position.set(2.4, 3.8, 0); hals.rotation.z = -0.6; g.add(hals); const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), m); kopf.position.set(3.4, 5.3, 0); g.add(kopf);
  const sw = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.4, 8), m); sw.rotation.z = Math.PI / 2; sw.position.set(-3.4, 2, 0); g.add(sw);
  for (const [x, z] of [[1, 0.8], [1, -0.8], [-1, 0.8], [-1, -0.8]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.6, 8), m); b.position.set(x, 0.8, z); g.add(b); }
  for (const z of [0.25, -0.25]) { const a = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#111')); a.position.set(3.85, 5.45, z); g.add(a); }
  g.scale.setScalar(s); g.userData.dino = true; return g; }
function palme() { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 5, 8), mat('#8d6e4a')); st.position.y = 2.5; g.add(st);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 4), mat('#3f9a3a')); b.position.set(Math.cos(i) * 1.2, 5, Math.sin(i) * 1.2); b.rotation.z = Math.cos(i) * 1.2; b.rotation.x = Math.sin(i) * 1.2; g.add(b); }
  const s = 0.7 + Math.random() * 0.8; g.scale.setScalar(s); return g; }
function flugsaurier() { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 8), mat('#a0603a')); k.rotation.x = Math.PI / 2; g.add(k);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 1.2), mat('#c47a4a')); f.position.x = s * 1.6; g.add(f); } return g; }
function turm(s = 1) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 12, 12), mat('#bfb3a0')); t.position.y = 6; g.add(t); const d = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.5, 12), mat('#b23a2a')); d.position.y = 13.7; g.add(d);
  for (let i = 0; i < 8; i++) { const z = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.7), mat('#bfb3a0')); z.position.set(Math.cos(i * 0.785) * 2.1, 12.2, Math.sin(i * 0.785) * 2.1); g.add(z); } g.scale.setScalar(s); return g; }
function fahne(c) { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 6), mat('#6d4c41')); s.position.y = 2; g.add(s); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })); f.position.set(0.7, 3.5, 0); g.add(f); return g; }
function pferd(c) { const g = new THREE.Group(), m = mat(c); const k = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.6), m); k.position.y = 1.3; g.add(k); const h = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 0.35), m); h.position.set(0.9, 1.9, 0); h.rotation.z = -0.4; g.add(h);
  const ko = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.35), m); ko.position.set(1.25, 2.3, 0); g.add(ko); for (const [x, z] of [[0.7, 0.22], [0.7, -0.22], [-0.7, 0.22], [-0.7, -0.22]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.18), m); b.position.set(x, 0.48, z); g.add(b); } return g; }
function schwebeAuto(c) { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.6, 6, 12), mat(c, { e: c, ei: 0.3, m: 0.6 })); k.rotation.x = Math.PI / 2; g.add(k); const d = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, 6.28, 0, 1.6), new THREE.MeshStandardMaterial({ color: '#e8faff', transparent: true, opacity: 0.6 })); d.position.y = 0.4; g.add(d);
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 20), mat('#7df9ff', { e: '#3fe0ff', ei: 1.5 })); r.rotation.x = Math.PI / 2; r.position.y = -0.6; g.add(r); return g; }
function neonTurm(h) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, h, 8), mat('#d6f6ff', { e: '#58d6ff', ei: 0.6, m: 0.7, r: 0.2 })); t.position.y = h / 2; const g = new THREE.Group(); g.add(t); const s = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), mat('#ff7df0', { e: '#ff3fe0', ei: 1.4 })); s.position.y = h + 1; g.add(s); return g; }
function blume(c) { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5), mat('#2e7d32')); s.position.y = 0.2; g.add(s); for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(c)); b.position.set(Math.cos(i * 1.26) * 0.1, 0.42, Math.sin(i * 1.26) * 0.1); g.add(b); } const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat('#ffeb3b')); m.position.y = 0.43; g.add(m); return g; }
function schmetterling() { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), mat('#333')); k.rotation.x = Math.PI / 2; g.add(k);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), new THREE.MeshStandardMaterial({ color: s < 0 ? '#ff6fb1' : '#8fd3ff', side: THREE.DoubleSide })); f.position.x = s * 0.25; f.rotation.x = -Math.PI / 2; const piv = new THREE.Group(); piv.add(f); g.add(piv); } return g; }
function kiste() { const g = new THREE.Group(); const u = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.7), mat('#8d5a2b')); u.position.y = 0.3; g.add(u); const piv = new THREE.Group(); piv.position.set(0, 0.6, -0.35); const d = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.7), mat('#a0693a')); d.position.set(0, 0.1, 0.35); piv.add(d); g.add(piv);
  const gold = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.5), mat('#ffd24a', { e: '#ffb300', ei: 0.8 })); gold.position.y = 0.6; g.add(gold); return g; }
function wolke() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.92 }); for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(6 + Math.random() * 6, 10, 8), m); s.position.set((i - 2) * 7, Math.random() * 3, Math.random() * 6); g.add(s); } return g; }
function flugzeug() { const g = new THREE.Group(); const weiss = mat('#f5f7fa', { m: 0.2, r: 0.4 }), blau = mat('#1e63d6');
  const rumpf = new THREE.Mesh(new THREE.CapsuleGeometry(1.3, 12, 8, 16), weiss); rumpf.rotation.x = Math.PI / 2; g.add(rumpf);
  const streifen = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 12, 16, 1, true, -0.3, 0.6), blau); streifen.rotation.x = Math.PI / 2; streifen.rotation.y = Math.PI / 2; g.add(streifen);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(17, 0.25, 2.6), weiss); fl.position.set(0, -0.3, 0); g.add(fl);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(6, 0.18, 1.4), weiss); hl.position.set(0, 0.3, 6.4); g.add(hl); const sl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 2), blau); sl.position.set(0, 1.8, 6.6); g.add(sl);
  for (const s of [-1, 1]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 2.2, 12), mat('#c9d0d8', { m: 0.6 })); tw.rotation.x = Math.PI / 2; tw.position.set(s * 4.2, -0.9, -0.4); g.add(tw); const pr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.05), mat('#333')); pr.position.set(s * 4.2, -0.9, -1.6); pr.userData.prop = true; g.add(pr); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), mat('#26323d')); f.position.set(s * 1.31, 0.35, -4.5 + i * 1.1); f.rotation.y = s * Math.PI / 2; g.add(f); }
  const nase = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), mat('#26323d')); nase.position.set(0, 0.5, -6.9); nase.scale.set(1.4, 0.6, 0.6); g.add(nase); return g; }
function flaggeTafel(emoji) { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 192); x.font = '140px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 128, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.rotation.y = -0.6; g.add(m);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 14, 6), mat('#888')); s.position.set(-6, -3, 0); g.add(s); return g; }
function bodenTextur(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
  const wueste = ['eg', 'ae', 'sa', 'ps', 'jo', 'ma', 'dz', 'tn', 'ly', 'qa', 'kw', 'om', 'iq', 'sy'].includes(String(id).toLowerCase());
  const P = wueste ? ['#e3c58a', '#d9b46e', '#c9a35e', '#e8d29c', '#8fae5a'] : ['#6aa84f', '#93c47d', '#c9d36a', '#4f8a3a', '#a8c86a'];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 64; i++) { x.fillStyle = P[Math.floor(rnd() * P.length)]; x.fillRect((i % 8) * 16, Math.floor(i / 8) * 16, 16, 16); }
  if (rnd() > 0.3) { x.fillStyle = '#4a90d9'; x.beginPath(); x.ellipse(40 + rnd() * 50, 40 + rnd() * 50, 14, 9, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; }

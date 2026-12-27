// Bauauftrag 12 – Etappe 2 (Ryan): Flughafen und Länder, Boss in China mit Wunsch.
// D) Flughafen: normaler Flug 100 Spielmünzen, dauert ECHT lange (Kanada ca. 10 Std., China 2 Tage – Tablet zu, morgen ist man da),
//    VIP-Flug 1000 Spielmünzen, 1 Minute. Für Ryan und Adam ist VIP gratis. Länder mit Flaggen.
// E) Hinweis: Wer den Boss in China findet, bekommt einen Wunsch (Rakete, viele Spielmünzen oder eine Kraft). Der Boss ist gut versteckt.
// Keine echten Marken/Personen: der Boss ist eine erfundene, freundliche Figur.
import * as THREE from '../vendor/three.module.min.js';
import { getLang, geld } from './i18n.js';
import { $, el, panel, schliessePanel, toast, sprechblase, knopf } from './ui.js';
import { SFX, sprich } from './sound.js';
import { figur, mat } from './models.js';
import { schildTextur } from './textures.js';
import { grosserPlatz, befreien } from './ba12.js';

const T = {
  de: { flughafen: 'Flughafen', rein: 'Zum Flughafen', titel: '✈️ Flughafen – wohin möchtest du fliegen?', normal: 'Normaler Flug', vip: 'VIP-Flug', dauer: 'dauert {x}', vip_dauer: '1 Minute',
    gratis: 'gratis für dich', kosten: '{x} Münzen', zu_wenig: 'Du hast nicht genug Münzen für diesen Flug.', gebucht: 'Gute Reise! Der Flug nach {x} dauert {d}. Du kannst das Tablet zumachen – wenn du wiederkommst, bist du bald da.',
    unterwegs: '✈️ Flug nach {x}: noch {d}', gelandet: '🛬 Gelandet in {x}! Aussteigen', vip_los: 'VIP-Flug nach {x} – in einer Minute bist du da!', da: 'Willkommen in {x}!', heim: 'Nach Hause fliegen',
    std: 'Std.', min: 'Min.', tage: 'Tage', tag: 'Tag', schon_flug: 'Du bist schon unterwegs nach {x}.', boss_tipp: 'Psst, ein Geheimnis: Wer den Boss in China findet, bekommt einen Wunsch erfüllt. Er ist aber gut versteckt!',
    boss: 'Mit dem Boss reden', boss_sagt: 'Du hast mich gefunden! Das schaffen nur ganz wenige. Du hast einen Wunsch frei – was wünschst du dir?', w_rakete: 'Eine Rakete', w_geld: '10\u2019000 Münzen', w_kraft: 'Eine Superkraft',
    w_ok: 'Dein Wunsch ist erfüllt! Komm wieder nach China, dann verstecke ich mich neu.', schon: 'Den Wunsch hast du schon bekommen. Flieg heim und komm wieder – dann verstecke ich mich neu!', warm: 'Hier ist es ganz warm – der Boss ist in der Nähe!', abbrechen: 'Später' },
  en: { flughafen: 'Airport', rein: 'To the airport', titel: '✈️ Airport – where do you want to fly?', normal: 'Normal flight', vip: 'VIP flight', dauer: 'takes {x}', vip_dauer: '1 minute',
    gratis: 'free for you', kosten: '{x} coins', zu_wenig: 'You do not have enough coins for this flight.', gebucht: 'Have a good trip! The flight to {x} takes {d}. You can close the tablet – when you come back you will soon be there.',
    unterwegs: '✈️ Flight to {x}: {d} left', gelandet: '🛬 Landed in {x}! Get out', vip_los: 'VIP flight to {x} – you will be there in one minute!', da: 'Welcome to {x}!', heim: 'Fly home',
    std: 'h', min: 'min', tage: 'days', tag: 'day', schon_flug: 'You are already on the way to {x}.', boss_tipp: 'Psst, a secret: whoever finds the boss in China gets a wish. But he is well hidden!',
    boss: 'Talk to the boss', boss_sagt: 'You found me! Only very few manage that. You get one wish – what do you wish for?', w_rakete: 'A rocket', w_geld: '10,000 coins', w_kraft: 'A superpower',
    w_ok: 'Your wish came true! Come back to China and I will hide somewhere new.', schon: 'You already got your wish. Fly home and come back – then I will hide again!', warm: 'It is very warm here – the boss is close!', abbrechen: 'Later' },
  ar: { flughafen: 'المطار', rein: 'إلى المطار', titel: '✈️ المطار – إلى أين تريد أن تطير؟', normal: 'رحلة عادية', vip: 'رحلة VIP', dauer: 'تستغرق {x}', vip_dauer: 'دقيقة واحدة',
    gratis: 'مجاناً لك', kosten: '{x} عملة', zu_wenig: 'ليس عندك عملات كافية لهذه الرحلة.', gebucht: 'رحلة سعيدة! الرحلة إلى {x} تستغرق {d}. يمكنك إغلاق الجهاز – وعندما تعود ستصل قريباً.',
    unterwegs: '✈️ الرحلة إلى {x}: باقي {d}', gelandet: '🛬 وصلت إلى {x}! انزل', vip_los: 'رحلة VIP إلى {x} – ستصل خلال دقيقة!', da: 'أهلاً في {x}!', heim: 'طر إلى البيت',
    std: 'ساعة', min: 'دقيقة', tage: 'أيام', tag: 'يوم', schon_flug: 'أنت في الطريق إلى {x}.', boss_tipp: 'سرّ صغير: من يجد الزعيم في الصين تتحقق له أمنية. لكنه مختبئ جيداً!',
    boss: 'تكلّم مع الزعيم', boss_sagt: 'لقد وجدتني! قليلون فقط ينجحون. لك أمنية واحدة – ماذا تتمنى؟', w_rakete: 'صاروخ', w_geld: '10000 عملة', w_kraft: 'قوة خارقة',
    w_ok: 'تحققت أمنيتك! عد إلى الصين وسأختبئ في مكان جديد.', schon: 'حصلت على أمنيتك. طر إلى البيت ثم عد – وسأختبئ من جديد!', warm: 'المكان دافئ جداً هنا – الزعيم قريب!', abbrechen: 'لاحقاً' }
};
const tx = (k, v = {}) => String((T[getLang()] || T.de)[k] ?? T.de[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

// Länder: Flugdauer normal in echten Stunden
export const LAENDER = [
  { id: 'ca', flagge: '🇨🇦', stunden: 10, name: { de: 'Kanada', en: 'Canada', ar: 'كندا' } },
  { id: 'cn', flagge: '🇨🇳', stunden: 48, name: { de: 'China', en: 'China', ar: 'الصين' } },
  { id: 'eg', flagge: '🇪🇬', stunden: 6, name: { de: 'Ägypten', en: 'Egypt', ar: 'مصر' } }
];
const nm = L => L.name[getLang()] || L.name.de;
const dauerText = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); if (m < 60) return `${m} ${tx('min')}`; const h = Math.floor(m / 60), r = m % 60; if (h < 24) return `${h} ${tx('std')}` + (r ? ` ${r} ${tx('min')}` : ''); const d = Math.floor(h / 24), rh = h % 24; return `${d} ${d === 1 ? tx('tag') : tx('tage')}` + (rh ? ` ${rh} ${tx('std')}` : ''); };

function flaggeTextur(id) {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d');
  if (id === 'ca') { x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#d52b1e'; x.fillRect(0, 0, 75, 200); x.fillRect(225, 0, 75, 200);
    x.beginPath(); const p = [[150, 40], [162, 72], [185, 62], [178, 104], [205, 92], [198, 118], [170, 130], [160, 165], [140, 165], [130, 130], [102, 118], [95, 92], [122, 104], [115, 62], [138, 72]]; p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); }
  else if (id === 'cn') { x.fillStyle = '#de2910'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#ffde00'; const stern = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
    stern(50, 50, 30); stern(100, 20, 10); stern(120, 40, 10); stern(120, 70, 10); stern(100, 90, 10); }
  else { x.fillStyle = '#ce1126'; x.fillRect(0, 0, 300, 67); x.fillStyle = '#fff'; x.fillRect(0, 67, 300, 66); x.fillStyle = '#000'; x.fillRect(0, 133, 300, 67); x.fillStyle = '#c09300'; x.beginPath(); x.arc(150, 100, 22, 0, 6.28); x.fill(); }
  return new THREE.CanvasTexture(c);
}
function fahne(id) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 8), mat('#d8d8d8', { m: 0.8, r: 0.3 })); m.position.y = 3; g.add(m);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ map: flaggeTextur(id), side: THREE.DoubleSide })); f.position.set(1.25, 5.1, 0); g.add(f); g.userData.tuch = f; return g; }

export function ba12bEinbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const st = g => (g.stand.ba12 ||= { gold: 0, diamanten: 0, hallo: false });
  const darf = g => !!g.istRA?.();

  // ================= Flughafen in der Stadt =================
  P.ba12FlughafenBauen = function () {
    if (this.ba12Flughafen || !this.stadt?.d || !this.freierPlatz) return; const P0 = this.stadt.d.platz || { x: 0, z: 0 };
    const f = grosserPlatz(this, P0.x + 40, P0.z - 50, 26, [this.ba12Hoehle && { x: this.ba12Hoehle.x, z: this.ba12Hoehle.z, r: 10 }]); if (!f) return;
    const gr = new THREE.Group(), B = 20, Tf = 12, H = 7;
    const glas = new THREE.MeshStandardMaterial({ color: '#9fd3ff', roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.85 }), weiss = mat('#f2f4f7', { r: 0.5 });
    const k = new THREE.Mesh(new THREE.BoxGeometry(B, H, Tf), glas); k.position.y = H / 2; k.castShadow = true; gr.add(k);
    const dach = new THREE.Mesh(new THREE.BoxGeometry(B + 3, 0.6, Tf + 3), weiss); dach.position.y = H + 0.3; gr.add(dach);
    const turm = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 14, 14), weiss); turm.position.set(B / 2 + 3, 7, -2); gr.add(turm);
    const kanzel = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2, 2.2, 14), glas); kanzel.position.set(B / 2 + 3, 15, -2); gr.add(kanzel);
    // Flugzeug daneben (Spielzeug-Look, erfunden)
    const fz = new THREE.Group(); const rumpf = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 9, 6, 14), weiss); rumpf.rotation.z = Math.PI / 2; fz.add(rumpf);
    const flg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 12), mat('#2b6cd6')); fz.add(flg); const lw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.25), mat('#2b6cd6')); lw.position.set(-5, 1.6, 0); fz.add(lw);
    fz.position.set(-B / 2 - 9, 1.6, 2); gr.add(fz);
    LAENDER.forEach((L, i) => { const fa = fahne(L.id); fa.position.set(-6 + i * 6, 0, Tf / 2 + 3); gr.add(fa); });
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: schildTextur(tx('flughafen'), '✈️', '#1f4fa3'), transparent: true })); schild.position.set(0, H - 1, Tf / 2 + 0.06); gr.add(schild);
    const rot = Math.atan2(P0.x - f.x, P0.z - f.z); gr.rotation.y = rot; gr.position.set(f.x, 0, f.z); this.welt.add(gr);
    const nx = Math.sin(rot), nz = Math.cos(rot); this.ba12Flughafen = { gr, x: f.x, z: f.z, nx, nz, tuer: { x: f.x + nx * (Tf / 2 + 2), z: f.z + nz * (Tf / 2 + 2) } };
    const F = this.ba12Flughafen, alt = this.stadt.frei.bind(this.stadt);
    this.stadt.frei = (px, pz) => { const dx = px - F.x, dz = pz - F.z; const lx = dx * Math.cos(rot) - dz * Math.sin(rot), lz = dx * Math.sin(rot) + dz * Math.cos(rot); if (Math.abs(lx) < B / 2 + 14 && Math.abs(lz) < Tf / 2 + 0.3) return false; return alt(px, pz); };
  };
  P.ba12VipPreis = function () { return darf(this) ? 0 : 1000; };
  P.ba12FlugPanel = function () {
    const s = st(this), f = s.flug;
    const inhalt = el('div', { class: 'ba12-flug' }, el('div', { class: 'info-zeile' }, '🤫 ' + tx('boss_tipp')));
    if (f && f.ankunft > Date.now()) inhalt.append(el('div', { class: 'info-zeile', id: 'ba12-unterwegs' }, tx('unterwegs', { x: nm(LAENDER.find(l => l.id === f.ziel)), d: dauerText(f.ankunft - Date.now()) })));
    if (f && f.ankunft <= Date.now()) inhalt.append(el('div', { class: 'knopf-reihe' }, knopf(tx('gelandet', { x: nm(LAENDER.find(l => l.id === f.ziel)) }), () => { schliessePanel(); this.ba12Landen(); }, 'gruen')));
    for (const L of LAENDER) {
      const vipP = this.ba12VipPreis();
      const n = knopf(`${L.flagge} ${tx('normal')} · ${tx('dauer', { x: dauerText(L.stunden * 3600000) })} · ${tx('kosten', { x: 100 })}`, () => this.ba12Buchen(L, 'normal'), 'blau'); n.id = 'ba12-normal-' + L.id;
      const v = knopf(`${L.flagge} 👑 ${tx('vip')} · ${tx('vip_dauer')} · ${vipP ? tx('kosten', { x: vipP }) : tx('gratis')}`, () => this.ba12Buchen(L, 'vip'), 'gruen'); v.id = 'ba12-vip-' + L.id;
      inhalt.append(el('div', { class: 'ba12-land' }, el('div', { class: 'ba12-land-n' }, `${L.flagge} ${nm(L)}`), el('div', { class: 'knopf-reihe' }, v, n)));
    }
    panel(tx('titel'), inhalt); sprich(null, tx('boss_tipp'));
  };
  P.ba12Buchen = function (L, art) {
    const s = st(this), preis = art === 'vip' ? this.ba12VipPreis() : 100;
    if (s.flug && s.flug.ankunft > Date.now() && art === 'normal') { toast('✈️ ' + tx('schon_flug', { x: nm(LAENDER.find(l => l.id === s.flug.ziel)) }), 3000); return false; }
    if ((this.stand.geld || 0) < preis) { const m = tx('zu_wenig'); toast('🪙 ' + m, 3000); sprich(null, m); return false; }
    this.stand.geld -= preis; this.hudAktualisieren?.(); SFX.muenze?.(); schliessePanel();
    if (art === 'normal') { s.flug = { ziel: L.id, ankunft: Date.now() + L.stunden * 3600000, start: Date.now() }; this.speichern?.(); const m = tx('gebucht', { x: nm(L), d: dauerText(L.stunden * 3600000) }); sprechblase('✈️ ' + m, 7000); sprich(null, m); this.ba12FlugHud(); return true; }
    s.flug = { ziel: L.id, ankunft: Date.now() + (CFG.ba12?.vipSek ?? 60) * 1000, start: Date.now(), vip: true }; this.speichern?.(); this.ba12VipFlug(L); return true;
  };
  // VIP: 1 Minute im Flugzeug (Wolken ziehen vorbei, Karte mit Flugzeug), dann Landung
  P.ba12VipFlug = function (L) {
    $('ba12-kabine')?.remove(); const s = st(this); const m = tx('vip_los', { x: nm(L) }); sprich(null, m);
    const balken = el('div', { class: 'ba12-balken-in' }), zeit = el('div', { class: 'ba12-zeit' });
    const k = el('div', { class: 'ba12-kabine', id: 'ba12-kabine' }, el('div', { class: 'ba12-wolken' }), el('div', { class: 'ba12-fenster' }, '✈️'), el('div', { class: 'ba12-kab-t' }, `👑 ${m}`), el('div', { class: 'ba12-balken' }, balken), zeit);
    document.body.append(k); const t0 = s.flug.start, t1 = s.flug.ankunft;
    clearInterval(this.ba12VipUhr); this.ba12VipUhr = setInterval(() => { const q = Math.min(1, (Date.now() - t0) / (t1 - t0)); balken.style.width = (q * 100) + '%'; zeit.textContent = `${L.flagge} ${dauerText(t1 - Date.now())}`;
      if (q >= 1) { clearInterval(this.ba12VipUhr); k.remove(); this.ba12Landen(); } }, 250);
  };
  P.ba12FlugHud = function () {
    const f = st(this).flug; let d = $('ba12-flug-hud');
    if (!f || (f.vip && f.ankunft > Date.now())) { d?.remove(); return; }
    if (!d) { d = el('button', { class: 'ba12-flug-hud', id: 'ba12-flug-hud', onclick: () => { if (st(this).flug?.ankunft <= Date.now()) this.ba12Landen(); else this.ba12FlugPanel(); } }); $('hud')?.append(d); }
    const L = LAENDER.find(l => l.id === f.ziel); d.textContent = f.ankunft > Date.now() ? tx('unterwegs', { x: nm(L), d: dauerText(f.ankunft - Date.now()) }) : tx('gelandet', { x: nm(L) });
  };
  P.ba12Landen = function () {
    const s = st(this), f = s.flug; if (!f || f.ankunft > Date.now()) return false; const L = LAENDER.find(l => l.id === f.ziel); s.flug = null; this.speichern?.(); $('ba12-flug-hud')?.remove();
    if (this.wo === 'innen') this.raus(); const F = this.ba12Flughafen; if (!F) return false;
    this.betreten({ id: 'land-' + L.id, x: F.tuer.x, z: F.tuer.z, nx: F.nx, nz: F.nz, def: { id: 'land-' + L.id, welt8: 'land12', land: L.id, name: L.name, icon: L.flagge, raum: L.id === 'cn' ? [96, 96] : [70, 70] } });
    this.ba12Fluege = (this.ba12Fluege || 0) + 1; return true;
  };

  // ================= Länder =================
  const altW8 = P.welt8Bauen;
  P.welt8Bauen = function (innen, def) {
    if (def?.welt8 !== 'land12') return altW8.apply(this, arguments);
    const sc = innen.scene, W = innen.W, D = innen.D, id = def.land; const L = LAENDER.find(l => l.id === id);
    for (const ch of [...sc.children]) if (ch.isMesh) sc.remove(ch);
    const farben = { ca: ['#cfe8ff', '#f4f8fb'], cn: ['#bfe3ff', '#7fbf5a'], eg: ['#ffe3b0', '#e9c98a'] }[id];
    sc.background = new THREE.Color(farben[0]); sc.fog = new THREE.Fog(sc.background, 50, 160);
    innen.welt8 = { art: 'land12', land: id, wesen: [], kisten: [], deko: [] };
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(W + 80, D + 80), mat(farben[1], { r: 1 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; sc.add(boden);
    const fa = fahne(id); fa.position.set(4, 0, D / 2 - 6); sc.add(fa); innen.welt8.fahne = fa;
    const rand = (a) => (Math.random() - 0.5) * a;
    if (id === 'ca') {
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(14 + Math.random() * 8, 24 + Math.random() * 14, 6), mat('#8b95a3', { r: 1 })); const a = i / 9 * 6.28; b.position.set(Math.cos(a) * 85, 12, Math.sin(a) * 85); sc.add(b);
        const sch = new THREE.Mesh(new THREE.ConeGeometry(6, 9, 6), mat('#ffffff')); sch.position.set(b.position.x, b.geometry.parameters.height - 3, b.position.z); sc.add(sch); }
      for (let i = 0; i < 45; i++) { const x = rand(W - 6), z = rand(D - 10); if (Math.abs(x) < 5 && z > D / 2 - 14) continue; const t = new THREE.Group(); const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 7), mat('#5a3b22')); s1.position.y = 0.8; t.add(s1);
        for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.6 - k * 0.4, 2, 8), mat('#1f5a36')); c.position.y = 2 + k * 1.1; t.add(c); } const sn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.7, 8), mat('#ffffff')); sn.position.y = 4.6; t.add(sn);
        t.position.set(x, 0, z); sc.add(t); innen.block(x, z, 0.8, 0.8); }
      const see = new THREE.Mesh(new THREE.CircleGeometry(9, 40), mat('#a9d8f5', { r: 0.1, m: 0.3 })); see.rotation.x = -Math.PI / 2; see.position.set(-14, 0.03, -10); sc.add(see);
      const huette = new THREE.Group(); const hk = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 5), mat('#8a5a33')); hk.position.y = 1.6; huette.add(hk); const hd = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), mat('#ffffff')); hd.rotation.y = Math.PI / 4; hd.position.y = 4.4; huette.add(hd); huette.position.set(14, 0, -6); sc.add(huette); innen.block(14, -6, 6, 5);
    } else if (id === 'cn') {
      // Pagoden, Laternen, Bambus und eine lange Mauer mit Zinnen
      const pagode = (x, z, st) => { const g = new THREE.Group(); for (let i = 0; i < st; i++) { const w = 6 - i * 1.1; const k = new THREE.Mesh(new THREE.BoxGeometry(w, 2, w), mat('#b33a2a')); k.position.y = 1 + i * 2.6; g.add(k); const d = new THREE.Mesh(new THREE.ConeGeometry(w * 0.85, 1.2, 4), mat('#2f5d50')); d.rotation.y = Math.PI / 4; d.position.y = 2.6 + i * 2.6; g.add(d); }
        g.position.set(x, 0, z); sc.add(g); innen.block(x, z, 6, 6); };
      pagode(-18, -14, 5); pagode(20, -26, 4); pagode(-30, 18, 3);
      const mauer = mat('#a89a82', { r: 1 }); for (let x = -40; x <= 40; x += 2) { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 2.4), mauer); m.position.set(x, 1.5, -40); sc.add(m); if ((x / 2) % 2 === 0) { const z = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 2.4), mauer); z.position.set(x, 3.4, -40); sc.add(z); } }
      innen.block(0, -40, 82, 2.4);
      for (let i = 0; i < 24; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mat('#ff3b2f', { e: '#ff5a2a', ei: 0.7 })); l.scale.y = 1.2; l.position.set(rand(60), 3 + Math.random() * 2, rand(60)); sc.add(l); }
      const bambus = (cx, cz, n, r) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, rr = Math.random() * r; const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; const h = 4 + Math.random() * 3; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 6), mat('#6fae3a')); b.position.set(x, h / 2, z); sc.add(b);
        const bl = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 5), mat('#4f8f2a')); bl.scale.y = 0.5; bl.position.set(x, h, z); sc.add(bl); innen.block(x, z, 0.35, 0.35); } };
      // Versteck-Orte des Boss (jeder Besuch ein anderer), dichter Bambus drum herum, enger Durchgang
      const verstecke = [[38, 36], [-40, -30], [40, -32], [-38, 34]];
      for (const [x, z] of verstecke) bambus(x, z, 70, 7);
      bambus(0, 10, 30, 10); bambus(-10, -26, 30, 8);
      const v = verstecke[(this.ba12BossVersteck = ((this.ba12BossVersteck ?? Math.floor(Math.random() * 4)) + 1) % 4)];
      const huette = new THREE.Group(); const hk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3.4), mat('#7a2a1f')); hk.position.y = 1.2; huette.add(hk); const hd = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 4), mat('#e2b13c', { m: 0.7, r: 0.3 })); hd.rotation.y = Math.PI / 4; hd.position.y = 3.2; huette.add(hd);
      huette.position.set(v[0], 0, v[1]); sc.add(huette);
      // Weg frei machen: Bambus in der Hütte und direkt davor weg
      innen.hindernisse = innen.hindernisse.filter(([a, b, c, d]) => Math.hypot((a + c) / 2 - v[0], (b + d) / 2 - v[1]) > 2.6);
      sc.children.filter(o => o.isMesh && o.geometry?.type === 'CylinderGeometry' && o.position.y > 1.5 && Math.hypot(o.position.x - v[0], o.position.z - v[1]) < 2.6).forEach(o => sc.remove(o));
      const boss = figur({ shirt: '#1b1b2a', hose: '#1b1b2a', haare: '#222', haut: '#e0b48c', brille: true }); boss.group.position.set(v[0], 0, v[1]); boss.group.rotation.y = Math.atan2(-v[0], -v[1]); sc.add(boss.group);
      const krone = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.18, 8, 1, true), mat('#ffd34d', { m: 0.9, r: 0.2, e: '#c9a227', ei: 0.3 })); krone.position.y = 1.95; boss.group.add(krone);
      innen.welt8.boss = { x: v[0], z: v[1], fig: boss, wunsch: false };
      innen.punkte.push({ x: v[0], z: v[1], r: 2.4, welt8: 'boss12' });
    } else {
      for (const [x, z, s] of [[-26, -30, 18], [8, -46, 26], [30, -24, 12]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(s, s * 0.95, 4), mat('#d9b46a', { r: 0.9 })); p.rotation.y = Math.PI / 4; p.position.set(x, s * 0.475, z); sc.add(p); innen.block(x, z, s * 1.4, s * 1.4); }
      for (let i = 0; i < 14; i++) { const x = rand(W - 8), z = rand(D - 14); if (Math.abs(x) < 5 && z > D / 2 - 14) continue; const pa = new THREE.Group(); const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 4, 7), mat('#8a6a3a')); s1.position.y = 2; pa.add(s1);
        for (let k = 0; k < 6; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), mat('#3f8f3a')); bl.position.y = 4; bl.rotation.y = k; bl.rotation.z = -0.35; pa.add(bl); } pa.position.set(x, 0, z); sc.add(pa); innen.block(x, z, 0.6, 0.6); }
    }
    innen.start.set(0, 0, D / 2 - 4); this.welt8Knopf(true); const b = $('k-nach-hause'); if (b) b.textContent = '✈️ ' + tx('heim');
    setTimeout(() => { if (this.innen === innen) { const m = tx('da', { x: nm(L) }) + (id === 'cn' ? ' ' + tx('boss_tipp') : ''); sprechblase(`${L.flagge} ${m}`, 6000); sprich(null, m); } }, 500);
  };
  // Boss: Wunsch erfüllen
  P.ba12BossPanel = function () {
    const B = this.innen?.welt8?.boss; if (!B) return;
    if (B.wunsch) { const m = tx('schon'); sprechblase('👑 ' + m, 4000); sprich(null, m); return; }
    const ende = (art) => { B.wunsch = true; this.ba12BossWunsch = art; schliessePanel(); SFX.wunsch?.();
      if (art === 'geld') { this.stand.geld = (this.stand.geld || 0) + 10000; this.hudAktualisieren?.(); }
      else if (art === 'rakete') { const d = CFG.wuensche?.dinge?.find(x => x.id === 'rakete'); if (d) this.wunschErfuellen(d, null); }
      else { (st(this).kraefte ||= {}).alle = true; this.kraftGeben?.('super'); }
      this.speichern?.(); const m = tx('w_ok'); sprechblase('👑 ' + m, 6000); sprich(null, m); this.w7Funken?.(); };
    const inhalt = el('div', {}, el('div', { class: 'info-zeile' }, '👑 ' + tx('boss_sagt')), el('div', { class: 'knopf-reihe' },
      Object.assign(knopf('🚀 ' + tx('w_rakete'), () => ende('rakete'), 'gruen'), { id: 'ba12-w-rakete' }), Object.assign(knopf('🪙 ' + tx('w_geld'), () => ende('geld'), 'gruen'), { id: 'ba12-w-geld' }), Object.assign(knopf('⚡ ' + tx('w_kraft'), () => ende('kraft'), 'gruen'), { id: 'ba12-w-kraft' })));
    panel('👑 Boss', inhalt); sprich(null, tx('boss_sagt'));
  };

  // ================= Einbau =================
  const altA = P.welt8Aktion;
  P.welt8Aktion = function (pkt) { if (pkt?.welt8 === 'boss12') return { text: '👑 ' + tx('boss'), f: () => this.ba12BossPanel() }; return altA.apply(this, arguments); };
  const altWA = P.w7WeltAktion; P.w7WeltAktion = function (pos) { const F = this.ba12Flughafen; if (F && Math.hypot(F.tuer.x - pos.x, F.tuer.z - pos.z) < 4) return { text: '✈️ ' + tx('rein'), f: () => this.ba12FlugPanel() }; return altWA?.call(this, pos); };
  const altStart = P.w7Start; P.w7Start = function (...a) { const r = altStart?.apply(this, a); try { this.ba12FlughafenBauen(); befreien(this); this.ba12FlugHud(); const f = st(this).flug; if (f?.vip && f.ankunft > Date.now()) this.ba12VipFlug(LAENDER.find(l => l.id === f.ziel)); } catch (e) { console.warn('ba12b', e); } return r; };
  const altW = P.w7Welt; P.w7Welt = function (dt) { altW?.call(this, dt); this.ba12HudT = (this.ba12HudT || 0) + dt; if (this.ba12HudT > 1) { this.ba12HudT = 0; this.ba12FlugHud(); } };
  const altI = P.w7Innen; P.w7Innen = function (dt) { altI?.call(this, dt); const W8 = this.innen?.welt8; if (W8?.art !== 'land12') return; const fa = W8.fahne?.userData.tuch; if (fa) fa.rotation.y = Math.sin(Date.now() / 400) * 0.15;
    const B = W8.boss; if (B && !B.gesagt && Math.hypot(B.x - this.p.x, B.z - this.p.z) < 9) { B.gesagt = true; sprechblase('🔥 ' + tx('warm'), 3000); } };
  const altOrte = P.ba10Orte; if (altOrte) P.ba10Orte = function () { const L = altOrte.apply(this, arguments); const F = this.ba12Flughafen; if (F && !L.some(o => o.id === 'flughafen12')) L.push({ id: 'flughafen12', name: tx('flughafen'), icon: '✈️', x: F.tuer.x, z: F.tuer.z }); return L; };
}

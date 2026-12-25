// Bauauftrag 8, Nachtrag 12: Wunsch-Helfer (nur Ryan und Adam). Neben dem Spiele-Computer steht ein Helfer.
// Das Kind sagt (Mikrofon) oder schreibt einen neuen Wunsch fürs Spiel → Helfer schreibt ihn auf, zeigt einen Code (W-XXXX)
// und einen grünen Knopf «An Papa schicken» → landet in Papas Wunschliste (Vermittler /wunsch, nur Vorname + Wunsch).
// Liste «Meine Wünsche» mit Status geschickt / freigegeben / gebaut. Nichts wird automatisch gebaut.
import * as THREE from '../vendor/three.module.min.js';
import { getLang } from './i18n.js';
import { el, panel, toast, knopf, sprechblase } from './ui.js';
import { SFX, sprich } from './sound.js';
import { figur, mat } from './models.js';
import { hoere } from './ki.js';
import { verboten } from './ba8b.js';

const T = {
  de: { helfer: 'Wunsch-Helfer', hallo: 'Hallo! Was wünschst du dir Neues für Infinite World? Sag es mir oder schreib es auf.', sagen: 'Wunsch sagen', ph: 'Mein Wunsch …', aufschreiben: 'Aufschreiben', code: 'Wunsch-Nummer', schicken: 'An Papa schicken',
    geschickt_info: 'Wunsch geschickt – Papa schaut ihn an', wartet_info: 'Kein Internet – ich schicke den Wunsch, sobald Internet da ist.', meine: 'Meine Wünsche', leer: 'Noch keine Wünsche.', nicht_erlaubt: 'Das geht leider nicht – wünsch dir lieber etwas Lustiges!', kurz: 'Erzähl mir ein bisschen mehr.', hoeren: 'Ich höre zu …',
    s_neu: 'aufgeschrieben', s_wartet: 'wartet auf Internet', s_geschickt: 'geschickt', s_freigegeben: 'freigegeben', s_gebaut: 'gebaut', erklaerung: 'Papa prüft jeden Wunsch. Erst wenn er ihn freigibt, wird er gebaut.' },
  en: { helfer: 'Wish helper', hallo: 'Hi! What new thing do you wish for in Infinite World? Tell me or type it.', sagen: 'Say a wish', ph: 'My wish …', aufschreiben: 'Write it down', code: 'Wish number', schicken: 'Send to Dad',
    geschickt_info: 'Wish sent – Dad will look at it', wartet_info: 'No internet – I\'ll send the wish as soon as there is internet.', meine: 'My wishes', leer: 'No wishes yet.', nicht_erlaubt: 'Sorry, that doesn\'t work – wish for something fun instead!', kurz: 'Tell me a bit more.', hoeren: 'I\'m listening …',
    s_neu: 'written down', s_wartet: 'waiting for internet', s_geschickt: 'sent', s_freigegeben: 'approved', s_gebaut: 'built', erklaerung: 'Dad checks every wish. Only when he approves it will it be built.' },
  ar: { helfer: 'مساعد الأمنيات', hallo: 'مرحبًا! ماذا تتمنى من جديد في Infinite World؟ قل لي أو اكتبه.', sagen: 'قل أمنية', ph: 'أمنيتي …', aufschreiben: 'اكتبها', code: 'رقم الأمنية', schicken: 'أرسل إلى بابا',
    geschickt_info: 'أُرسلت الأمنية – بابا سينظر فيها', wartet_info: 'لا يوجد إنترنت – سأرسل الأمنية عندما يتوفر الإنترنت.', meine: 'أمنياتي', leer: 'لا توجد أمنيات بعد.', nicht_erlaubt: 'هذا غير ممكن – تمنَّ شيئًا مضحكًا!', kurz: 'أخبرني أكثر قليلًا.', hoeren: 'أنا أستمع …',
    s_neu: 'مكتوبة', s_wartet: 'تنتظر الإنترنت', s_geschickt: 'أُرسلت', s_freigegeben: 'موافق عليها', s_gebaut: 'بُنيت', erklaerung: 'بابا يراجع كل أمنية. لا تُبنى إلا بعد موافقته.' }
};
const tx = k => (T[getLang()] || T.de)[k] ?? T.de[k] ?? k;
const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const neuerCode = () => 'W-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), b => ZEICHEN[b % ZEICHEN.length]).join('');
const STATUS_ICON = { neu: '📝', wartet: '⏳', geschickt: '📨', freigegeben: '✅', gebaut: '🏗️' };

export function wunsch8Einbauen(Spiel, CFG) {
  const P = Spiel.prototype;
  const key = id => 'iw-wuensche-' + id;
  P.wunschListe = function () { try { return JSON.parse(localStorage.getItem(key(this.sp.id)) || '[]'); } catch { return []; } };
  P.wunschListeSpeichern = function (l) { try { localStorage.setItem(key(this.sp.id), JSON.stringify(l.slice(0, 50))); } catch {} };
  const adresse = () => (CFG.ki?.vermittler || '').replace(/\/$/, '');
  const vorname = id => id === 'ryan' ? 'Ryan' : id === 'adam' ? 'Adam' : null;

  // Wunsch an Papa schicken (über den Vermittler). Ohne Internet: wartet und wird später geschickt.
  P.wunschSchicken = async function (code) {
    const l = this.wunschListe(), w = l.find(x => x.code === code); if (!w) return false;
    const name = vorname(this.sp.id); if (!name || !adresse()) return false;
    try {
      if (navigator.onLine === false) throw new Error('offline');
      const r = await fetch(adresse() + '/wunsch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: w.code, name, text: w.text, sprache: getLang() }) });
      if (r.status === 422) { w.status = 'neu'; this.wunschListeSpeichern(l); toast('🚫 ' + tx('nicht_erlaubt'), 3000); return false; }
      if (!r.ok) throw new Error('http ' + r.status);
      w.status = 'geschickt'; w.geschickt = Date.now(); this.wunschListeSpeichern(l); this.wunschGeschicktZahl = (this.wunschGeschicktZahl || 0) + 1; return true;
    } catch { w.status = 'wartet'; this.wunschListeSpeichern(l); return false; }
  };
  P.wunschNachholen = async function () { for (const w of this.wunschListe().filter(x => x.status === 'wartet')) await this.wunschSchicken(w.code); };
  P.wunschStatusHolen = async function () {
    const l = this.wunschListe(), offen = l.filter(w => w.status === 'geschickt' || w.status === 'freigegeben'); if (!offen.length || !adresse() || navigator.onLine === false) return false;
    try { const r = await fetch(adresse() + '/wunsch/status?codes=' + offen.map(w => w.code).join(',')); if (!r.ok) return false; const st = await r.json(); let neu = false;
      for (const w of l) if (['geschickt', 'freigegeben', 'gebaut'].includes(st[w.code]) && st[w.code] !== w.status) { w.status = st[w.code]; neu = true; } if (neu) this.wunschListeSpeichern(l); return neu; } catch { return false; }
  };

  P.wunschHelferPanel = function (karte) {
    const eingabe = el('input', { id: 'wunsch-text', class: 'spiel-eingabe', placeholder: tx('ph'), maxlength: 300 });
    const aufschreiben = text => {
      text = String(text || '').trim(); if (!text) return;
      if (verboten(' ' + text.toLowerCase() + ' ')) { toast('🚫 ' + tx('nicht_erlaubt'), 3000); sprich(null, tx('nicht_erlaubt')); this.wunschVerboten = (this.wunschVerboten || 0) + 1; return; }
      if (text.length < 3) { toast(tx('kurz'), 2000); return; }
      if (this.wunschSofort?.(text)) return; // BA9: sichere Wünsche, die das Spiel kann, sofort (ca. 10 s)
      const l = this.wunschListe(); let code; do code = neuerCode(); while (l.some(w => w.code === code));
      l.unshift({ code, text: text.slice(0, 300), status: 'neu', zeit: Date.now() }); this.wunschListeSpeichern(l); SFX.klick?.(); this.wunschHelferPanel(code);
    };
    const mikro = knopf('🎤 ' + tx('sagen'), async () => { mikro.textContent = '👂 ' + tx('hoeren'); mikro.classList.add('an'); const t = await hoere(z => { eingabe.value = z; }); mikro.textContent = '🎤 ' + tx('sagen'); mikro.classList.remove('an'); this.wunschGehoert = t; if (t) aufschreiben(t); }, 'blau bank-gross'); mikro.id = 'wunsch-mikro';
    const auf = knopf('📝 ' + tx('aufschreiben'), () => aufschreiben(eingabe.value), 'gruen'); auf.id = 'wunsch-auf';
    eingabe.addEventListener('keydown', e => { if (e.key === 'Enter') auf.click(); });
    const l = this.wunschListe(), w = karte && l.find(x => x.code === karte);
    const kartenEl = w ? el('div', { class: 'wunsch-karte', id: 'wunsch-karte' }, el('div', { class: 'wunsch-zettel' }, '📝 «' + w.text + '»'),
      el('div', { class: 'wunsch-code' }, tx('code') + ': ', el('b', { id: 'wunsch-code' }, w.code)),
      this.wunschZeit ? el('div', { class: 'wc-schirm', id: 'wunsch-zeit' }, '⏱️ ' + this.wunschZeit(w.text) + ' · ' + (this.wunschGross?.(w.text) ? this.wunschGrossText() : this.wunschPapaText())) : null,
      w.status === 'neu' || w.status === 'wartet' ? Object.assign(knopf('📨 ' + tx('schicken'), async e => { e.target.disabled = true; const ok = await this.wunschSchicken(w.code); const m = ok ? tx('geschickt_info') : tx('wartet_info'); sprechblase('🧞 ' + m, 6000); sprich(null, m); this.wunschHelferPanel(w.code); }, 'gruen bank-gross'), { id: 'wunsch-schicken' })
        : el('div', { class: 'wunsch-info', id: 'wunsch-info' }, '✅ ' + tx('geschickt_info'))) : null;
    const liste = el('div', { class: 'wunsch-liste', id: 'meine-wuensche' }, ...(l.length ? l.map(x => el('div', { class: 'wunsch-zeile', 'data-code': x.code }, el('span', { class: 'wunsch-st ' + x.status }, STATUS_ICON[x.status] + ' ' + tx('s_' + x.status)), el('b', {}, x.code), el('span', { class: 'wunsch-zeile-text' }, x.text),
      x.status === 'neu' || x.status === 'wartet' ? knopf('📨', () => this.wunschHelferPanel(x.code), 'gruen') : null)) : [el('div', { class: 'info-zeile' }, tx('leer'))]));
    panel('🧞 ' + tx('helfer'), el('div', { class: 'wunsch-helfer' }, el('div', { class: 'info-zeile' }, '🧞 ' + tx('hallo')), el('div', { class: 'knopf-reihe' }, mikro), el('div', { class: 'spiel-sag' }, eingabe, auf), kartenEl,
      el('div', { class: 'h2' }, '⭐ ' + tx('meine')), liste, el('div', { class: 'info-zeile', style: 'font-size:13px;opacity:.7' }, tx('erklaerung'))));
    if (!karte) { if (!this.wunschBegruesst) { this.wunschBegruesst = true; sprich(null, tx('hallo')); } this.wunschNachholen().then(() => this.wunschStatusHolen()).then(neu => { if (neu && document.getElementById('meine-wuensche')) this.wunschHelferPanel(); }); }
  };
  addEventListener('online', () => window.__iw?.wunschNachholen?.());

  // Helfer-Figur neben dem Spiele-Computer
  const altBau = P.w7InnenBau;
  P.w7InnenBau = function (innen, o) {
    altBau.call(this, innen, o);
    if (!o?.eigen || !innen.moebel8 || !this.istRA?.()) return;
    const sc = innen.scene, D = innen.D, x0 = 2.4, z0 = -D / 2 + 1.0;
    const h = figur({ shirt: '#16a085', hose: '#1f3a5f', haare: '#f5c542', haut: '#f0c9a0' }); h.group.position.set(x0, 0, z0); h.group.rotation.y = -0.4; h.setKleider?.({ hut: 'kappe', hutFarbe: '#9b59b6' }); sc.add(h.group);
    const stern = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), mat('#f5c542', { m: 0.5, r: 0.3 })); stern.position.set(x0, 2.25, z0); sc.add(stern); this.wunschStern = stern;
    const s = innen.schild?.('🧞 ' + tx('helfer'), '', '#16a085', 2.2, 0.5); if (s) { s.position.set(x0, 2.75, z0); sc.add(s); }
    innen.block(x0, z0, 0.6, 0.6); innen.punkte.push({ x: x0 + 0.2, z: z0 + 1.1, r: 0.9, w7: 'wunschhelfer8' }); this.wunschHelfer = h;
  };
  const altInnen = P.w7Innen;
  P.w7Innen = function (dt) { altInnen?.call(this, dt); if (this.wunschStern?.parent) { this.wunschStern.rotation.y += dt * 2; this.wunschStern.position.y = 2.25 + Math.sin(performance.now() / 400) * 0.06; } };
  const altAkt = P.w7InnenAktion;
  P.w7InnenAktion = function (pkt) { if (pkt.w7 === 'wunschhelfer8') return { text: '🧞 ' + tx('helfer'), f: () => this.wunschHelferPanel() }; return altAkt.call(this, pkt); };
}

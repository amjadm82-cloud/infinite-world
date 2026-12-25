// Spiel-Handy «Sternfon» (Bauauftrag 3): Kamera (Foto aus der Stadt), kurze Videos (Daumenkino aus Bildern), Galerie,
// Video-App «Klick-TV» (eigene Nachrichten-Sendungen, KEIN YouTube), Karte. Alles bleibt auf dem Gerät (localStorage), kein Internet.
import { t, getLang } from './i18n.js';
import { el, panel, schliessePanel, toast } from './ui.js';
import { SFX, sprichRolle } from './sound.js';
import { KLICK_SENDUNGEN } from './texte7c.js';

const KEY = id => 'iw-handy-' + id;
const MAX_FOTOS = 12, MAX_VIDEOS = 3, VIDEO_BILDER = 10, VIDEO_ABSTAND = 300;

export class Handy {
  constructor(spiel, CFG) { this.g = spiel; this.CFG = CFG; this.name = CFG.streit?.handyName || 'Sternfon'; this.app = CFG.streit?.videoApp || 'Klick-TV'; }
  get daten() { if (!this._d) { try { this._d = JSON.parse(localStorage.getItem(KEY(this.g.sp.id))) || null; } catch {} this._d ||= { fotos: [], videos: [] }; } return this._d; }
  speichern() { // bei vollem Speicher: zuerst älteste Fotos, dann älteste Videos weglassen (das neueste bleibt immer)
    const d = this.daten; const key = KEY(this.g.sp.id);
    for (let n = 0; n < 30; n++) {
      try { localStorage.setItem(key, JSON.stringify(d)); return true; } catch {}
      if (d.fotos.length > 1) d.fotos.shift(); else if (d.videos.length > 1) d.videos.shift(); else break;
    }
    try { localStorage.setItem(key, JSON.stringify({ fotos: d.fotos.slice(-1), videos: d.videos.slice(-1) })); } catch {} return false; // im Speicher bleibt alles für diese Sitzung
  }
  // Bild der aktuellen Ansicht (klein, JPEG)
  // Buchstaben-Album (Bauauftrag 5): alle gesammelten Buchstaben der Lernsprache
  async album() { const a = await this.g.bloecke?.albumAnsicht(); if (!a) return; panel('📒 ' + t('album'), this.rahmen(a)); }
  schnappschuss(breite = 360) {
    const g = this.g, r = g.renderer; r.render(g.wo === 'welt' ? g.welt : g.innen.scene, g.kamera);
    const src = r.domElement, h = Math.round(breite * src.height / src.width); const c = document.createElement('canvas'); c.width = breite; c.height = h;
    c.getContext('2d').drawImage(src, 0, 0, breite, h); return c.toDataURL('image/jpeg', 0.7);
  }
  rahmen(...inhalt) { return el('div', { class: 'handy' }, el('div', { class: 'handy-schirm' }, el('div', { style: 'display:flex;justify-content:space-between;font-size:13px;opacity:.85' }, el('span', {}, '📶 ' + this.name), el('span', {}, new Date().toLocaleTimeString().slice(0, 5)), el('span', {}, '🔋')), ...inhalt)); }
  oeffnen() {
    const app = (ic, name, f, id) => el('button', { class: 'handy-app', onclick: () => { SFX.klick(); f(); }, ...(id ? { id } : {}) }, el('span', { class: 'ic' }, ic), name);
    panel('📱 ' + this.name, this.rahmen(el('div', { style: 'text-align:center;font-size:40px;font-weight:900;margin-top:14px' }, new Date().toLocaleTimeString().slice(0, 5)),
      el('div', { class: 'handy-apps' },
        app('📷', t('h_kamera'), () => this.foto(), 'h-kamera'), app('🎥', t('h_video'), () => this.video(), 'h-video'), app('🖼️', t('h_galerie'), () => this.galerie(), 'h-galerie'),
        app('📺', this.app, () => this.klickTv(), 'h-tv'), app('🗺️', t('gps'), () => { schliessePanel(); this.g.gpsOeffnen(); }), app('🚓', t('streiten'), () => { schliessePanel(); this.g.streiten?.(); }), app('📒', t('album'), () => this.album(), 'h-album'))));
  }
  foto() {
    schliessePanel(); setTimeout(() => { // erst ohne Fenster fotografieren
      try { const b = this.schnappschuss(); const d = this.daten; d.fotos.push({ b, z: Date.now() }); while (d.fotos.length > MAX_FOTOS) d.fotos.shift(); this.speichern(); SFX.klick(); toast('📷 ' + t('h_foto_ok'), 1800); }
      catch (e) { toast('📷 ' + t('h_fehler'), 2000); }
    }, 120);
  }
  video() {
    schliessePanel(); const bilder = []; toast('🎥 ' + t('h_video_laeuft'), VIDEO_BILDER * VIDEO_ABSTAND);
    let i = 0; const uhr = setInterval(() => { try { bilder.push(this.schnappschuss(240)); } catch {} if (++i >= VIDEO_BILDER) { clearInterval(uhr); const d = this.daten; d.videos.push({ bilder, z: Date.now() }); while (d.videos.length > MAX_VIDEOS) d.videos.shift(); this.speichern(); toast('🎥 ' + t('h_video_ok'), 2000); } }, VIDEO_ABSTAND);
  }
  abspielen(bilder, ziel) { let k = 0; const img = el('img', { src: bilder[0], style: 'width:100%;border-radius:12px' }); ziel.replaceChildren(img); const u = setInterval(() => { if (!img.isConnected) return clearInterval(u); k = (k + 1) % bilder.length; img.src = bilder[k]; }, VIDEO_ABSTAND); }
  galerie() {
    const d = this.daten, gross = el('div', { style: 'margin-top:8px' });
    const items = [...d.videos.map(v => ({ v })), ...d.fotos.map(f => ({ f }))].reverse();
    panel('🖼️ ' + t('h_galerie'), this.rahmen(gross, items.length ? el('div', { class: 'handy-galerie' }, ...items.map(x => {
      const img = el('img', { src: x.v ? x.v.bilder[0] : x.f.b, onclick: () => x.v ? this.abspielen(x.v.bilder, gross) : gross.replaceChildren(el('img', { src: x.f.b, style: 'width:100%;border-radius:12px' })) });
      return x.v ? el('div', { style: 'position:relative' }, img, el('span', { style: 'position:absolute;left:4px;bottom:4px;font-size:16px' }, '▶️')) : img;
    })) : el('div', { class: 'info-zeile', style: 'margin-top:30px;text-align:center' }, t('h_leer'))));
  }
  // Klick-TV: eigene, kindgerechte Nachrichten-Sendungen (ohne Internet)
  klickTv() {
    const S = this.CFG.streit?.texte; const lang = getLang(); const schirm = el('div', { class: 'film-schirm', style: 'position:relative;left:auto;top:auto;transform:none;width:100%;margin-top:10px' }, el('div', { class: 'bild' }, '📺'), el('div', { class: 'news' }, '🔴 ' + (S?.news_titel?.[lang] || 'News')));
    const text = el('div', { class: 'info-zeile', style: 'min-height:3em' });
    const sendung = async () => { const bilder = ['👮‍♂️ ➡️ 🧒📱', '🗑️👮‍♂️ 🤫', '🚿👮‍♂️ 🫧✨', '🌙🏪💰👮‍♂️ 📹']; const zeilen = (S?.p2_news || []).map(x => x[lang] || x.de);
      for (let i = 0; i < zeilen.length && schirm.isConnected; i++) { schirm.querySelector('.bild').textContent = bilder[i]; text.textContent = zeilen[i]; await sprichRolle(zeilen[i], this.CFG.streit.personen.sprecher.stimme, lang); } };
    // Bauauftrag 7: mehr kindgerechte Sendungen (kein YouTube)
    const zeige = async (k) => { schirm.querySelector('.news').textContent = '🔴 ' + (k.titel[lang] || k.titel.de); const z = k.zeilen[lang] || k.zeilen.de; this.letzteSendung = k.id;
      for (let i = 0; i < z.length && schirm.isConnected; i++) { schirm.querySelector('.bild').textContent = k.bilder[i]; text.textContent = z[i]; await sprichRolle(z[i], this.CFG.streit?.personen?.sprecher?.stimme || {}, lang); } };
    panel('📺 ' + this.app, this.rahmen(schirm, text, el('div', { class: 'knopf-reihe klick-sendungen' }, el('button', { class: 'p-knopf gruen', onclick: sendung }, '▶️ ' + (S?.news_titel?.[lang] || 'News')),
      ...KLICK_SENDUNGEN.map(k => el('button', { class: 'p-knopf', id: 'klick-' + k.id, onclick: () => zeige(k) }, `${k.icon} ${k.titel[lang] || k.titel.de}`)))));
  }
}

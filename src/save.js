// Spielstand pro Spieler lokal auf dem Gerät (localStorage). Kein Konto, kein Internet.
const KEY = id => 'iw-spielstand-' + id;
const EINST = 'iw-einstellungen';

export function neuerStand(bank) {
  return {
    v: 1, geld: bank.startgeld, konto: 0, anlagen: [], spielzeit: 0, tageszeit: 10,
    autos: [], aktivAuto: -1, autoPos: null,
    hausStufe: 0, haeuser: [],
    kleider: { shirt: null, hose: null, hut: null, brille: false }, kleiderBesitz: [],
    tiere: [], begleiter: -1, sachen: [], moebel: [],
    pos: null, imAuto: false, gesammelt: 0, wuensche: 0
  };
}
export function ladeStand(id, bank) {
  try {
    const s = JSON.parse(localStorage.getItem(KEY(id)));
    if (s && s.v === 1) return Object.assign(neuerStand(bank), s);
  } catch { /* kaputter Stand → neu */ }
  return neuerStand(bank);
}
export function speichereStand(id, stand) {
  try { localStorage.setItem(KEY(id), JSON.stringify(stand)); } catch { /* voll / privat */ }
}
export function loescheStand(id) { try { localStorage.removeItem(KEY(id)); } catch {} }

export function ladeEinstellungen(def) {
  try { return Object.assign({}, def, JSON.parse(localStorage.getItem(EINST)) || {}); } catch { return { ...def }; }
}
export function speichereEinstellungen(e) { try { localStorage.setItem(EINST, JSON.stringify(e)); } catch {} }
export function letzterSpieler(id) {
  try { if (id) localStorage.setItem('iw-spieler', id); return localStorage.getItem('iw-spieler'); } catch { return id || null; }
}

// Kleine Helfer für Knöpfe, Fenster (Panels), Meldungen und Rayans Sprechblase.
import { t } from './i18n.js';
export const $ = id => document.getElementById(id);
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'onclick') e.addEventListener('click', v); else if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v); }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
let panelZu = null;
export function panel(titel, inhalt, beimZu) {
  $('panel-titel').textContent = titel; const c = $('panel-inhalt'); c.innerHTML = ''; c.append(...[].concat(inhalt));
  $('panel').hidden = false; panelZu = beimZu || null;
}
export function schliessePanel() { if ($('panel').hidden) return; $('panel').hidden = true; const f = panelZu; panelZu = null; f && f(); }
export const panelOffen = () => !$('panel').hidden;
$('panel-zu').addEventListener('click', schliessePanel);
let toastT = 0;
export function toast(text, ms = 2200) { const e = $('toast'); e.textContent = text; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms); }
let blaseT = 0;
export function sprechblase(text, ms = 5000) { $('sprechtext').textContent = text; $('sprechblase').hidden = false; clearTimeout(blaseT); blaseT = setTimeout(() => $('sprechblase').hidden = true, ms); }
export function knopf(text, onclick, cls = '') { return el('button', { class: 'p-knopf ' + cls, onclick }, text); }
export function setzeKnopf(id, text, sichtbar = true) { const b = $(id); if (text != null && b.textContent !== text) b.textContent = text; b.hidden = !sichtbar; }
export { t };

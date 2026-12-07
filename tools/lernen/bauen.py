#!/usr/bin/env python3
"""Baut config/lernen-de.json, lernen-en.json, lernen-ar.json aus lernen-quelle/ (MynaLingua) + tools/lernen/zusatz-*.json + ar-teil*.json.
Stufen: 1 Buchstaben, 2 kurze Wörter (bis 4 Buchstaben), 3 längere Wörter, 4 einfache Sätze, 5 lange Sätze, 6 Zungenbrecher.
Aufruf: python3 tools/lernen/bauen.py"""
import json, re, os

Q, Z = 'lernen-quelle', 'tools/lernen'
TASCHKIL = re.compile('[ً-ٰٟۖ-ۭـ]')
NAMEN = {
  'buchstaben': {'de': 'Buchstaben', 'en': 'Letters', 'ar': 'الحروف'}, 'kurz': {'de': 'Kurze Wörter', 'en': 'Short words', 'ar': 'كلمات قصيرة'},
  'lang': {'de': 'Lange Wörter', 'en': 'Long words', 'ar': 'كلمات طويلة'}, 'satz': {'de': 'Sätze', 'en': 'Sentences', 'ar': 'جمل'},
  'langsatz': {'de': 'Lange Sätze', 'en': 'Long sentences', 'ar': 'جمل طويلة'}, 'zungenbrecher': {'de': 'Zungenbrecher', 'en': 'Tongue twisters', 'ar': 'جمل صعبة النطق'}}
THEMA = [(r'tier|animal|bauernhof|farm|insekt|bug|meer|sea', 'tiere'), (r'essen|food|küche|kitchen', 'essen'), (r'kleid|cloth', 'kleider'), (r'zahl|number', 'zahlen'),
  (r'farbe|colou?r', 'farben'), (r'beruf|job', 'berufe'), (r'zuhause|home|wohnen', 'haus'), (r'leute|people|famil', 'familie'), (r'stadt|town|orte|place|reisen|travel', 'stadt'),
  (r'natur|nature|wald|wood|pflanz|plant|wetter|weather|weltraum|space', 'natur'), (r'spass|fun|sport|musik|music', 'spiel'), (r'schule|school', 'schule'),
  (r'körper|body', 'koerper'), (r'zeit|time|kalender|calendar', 'zeit'), (r'gefühl|feeling', 'gefuehle'), (r'technik|tech|werkzeug|tool', 'technik'), (r'tun|doing', 'tun'), (r'wie|describ', 'wie')]
def thema(name):
  n = name.lower()
  for rx, t in THEMA:
    if re.search(rx, n): return t
  return 'mix'
def swiss(s): return s.replace('ß', 'ss')
def laenge(w, lang): return len(TASCHKIL.sub('', w).replace(' ', '').replace('-', '')) if lang == 'ar' else len(w.replace(' ', '').replace('-', ''))
def lade(p, opt=False):
  if opt and not os.path.exists(p): return None
  return json.load(open(p, encoding='utf-8'))
def schwer_nach_laenge(liste):
  s = sorted(liste, key=len)
  return [{'t': t, 'schwer': min(5, 1 + i * 5 // max(1, len(s)))} for i, t in enumerate(s)]

def woerter_items(roh, lang, bilder):
  items, gesehen = [], set()
  for w, b, th in roh:
    w = w.strip()
    if lang == 'de': w = swiss(w)
    k = TASCHKIL.sub('', w).lower() if lang == 'ar' else w.lower()
    if not w or k in gesehen or len(w) > 24: continue
    gesehen.add(k); items.append({'t': w, 'bild': b or bilder.get(w, ''), 'thema': th})
  kurz = [i for i in items if laenge(i['t'], lang) <= 4]
  lang_ = [i for i in items if laenge(i['t'], lang) > 4]
  for i in kurz + lang_:
    if not i['bild']: del i['bild']
  return kurz, lang_

def baue_de_en(lang):
  w = lade(f'{Q}/words-{lang}.json'); v = lade(f'{Q}/vorschlag-stufen-2-4-{lang}.json'); zu = lade(f'{Z}/zusatz-{lang}.json', True) or {}
  bilder = dict(zu.get('bilder', {}))
  roh = []
  for x in w['RG_WORDS']:
    for wort, emo in re.findall(r"([\wÄÖÜäöüß'\-]+(?: [\wÄÖÜäöüß'\-]+)?)\s*([^\w\s'\-]+)", x):
      roh.append((wort, emo, 'mix')); bilder.setdefault(wort, emo)
  for z in zu.get('woerter', []): roh.append((z['w'], z.get('bild', ''), z.get('thema', 'mix')))
  for st in ('stufe2', 'stufe3'):
    for name, liste in v[st]['themen'].items():
      for x in liste: roh.append((x, '', thema(name)))
  for x in w['WORDS_SHORT'] + w['WORDS_LONG']: roh.append((x, '', 'familie' if x in w['WORDS_SHORT'][:6] else 'mix'))
  # Themen der RG-Wörter aus den anderen Listen übernehmen
  th = {}
  for a, b, c in roh:
    if c != 'mix': th.setdefault(a.lower(), c)
  roh = [(a, b, th.get(a.lower(), c)) for a, b, c in roh]
  kurz, lang_ = woerter_items(roh, lang, bilder)
  # Buchstaben: Name + Beispielwort
  buch = []
  for b, name in w['DE_LETTER'].items():
    wort = w['DE_WIE'].get(b, ''); buch.append({'t': b, 'name': name, 'wort': swiss(wort) if lang == 'de' else wort, 'bild': bilder.get(wort, '')})
  einfach = [swiss(s) if lang == 'de' else s for s in dict.fromkeys(v['stufe2']['saetze'] + [x[0] for x in w['RG_SENT']] + w['ROBO_S2'] + w['LR_S'])]
  lange = [swiss(s) if lang == 'de' else s for s in dict.fromkeys(v['stufe3']['saetze'] + w['ROBO_S3'] + zu.get('langeSaetze', []))]
  zb = schwer_nach_laenge([swiss(s) if lang == 'de' else s for s in v['stufe4']['zungenbrecher']]) + [{'t': swiss(x['t']) if lang == 'de' else x['t'], 'schwer': x['schwer']} for x in zu.get('zungenbrecher', [])]
  tast = list('abcdefghijklmnopqrstuvwxyz') + (list('äöü') if lang == 'de' else [])
  return buch, kurz, lang_, einfach, lange, zb, tast

def baue_ar():
  a = lade(f'{Z}/ar-teil1.json'); b = lade(f'{Z}/ar-teil2.json', True) or {}
  c = lade(f'{Z}/ar-teil3.json', True) or {}
  roh = [(x['w'], x.get('bild', ''), x.get('thema', 'mix')) for x in a['woerter'] + b.get('woerter', []) + c.get('woerter', [])]
  kurz, lang_ = woerter_items(roh, 'ar', {})
  buch = [{'t': x['b'], 'name': x['name'], 'laut': x.get('laut', ''), 'wort': x['wort'], 'bild': x.get('bild', '')} for x in a['buchstaben']]
  zb = sorted(a['zungenbrecher'] + b.get('zungenbrecher', []), key=lambda x: x['schwer'])
  tast = [x['b'] for x in a['buchstaben']] + list('ةىءأإؤئ')
  return buch, kurz, lang_, a['saetze'], b.get('langeSaetze', []), zb, tast

ERK = {'de': 'de-CH', 'en': 'en-GB', 'ar': 'ar-SA'}
import sys
for lang in (sys.argv[1:] or ('de', 'en', 'ar')):
  buch, kurz, lang_, einfach, lange, zb, tast = baue_ar() if lang == 'ar' else baue_de_en(lang)
  einfach = [s for s in einfach if 2 <= len(s.split()) <= 6]
  stufen = [('buchstaben', buch), ('kurz', kurz), ('lang', lang_), ('satz', [{'t': s} for s in einfach]), ('langsatz', [{'t': s} for s in lange]), ('zungenbrecher', zb)]
  out = {'_info': 'Erzeugt von tools/lernen/bauen.py – bitte dort bzw. in den Quellen ändern.', 'sprache': lang, 'erkennung': ERK[lang], 'rtl': lang == 'ar', 'tastatur': tast,
         'woerterGesamt': len(kurz) + len(lang_),
         'stufen': [{'nr': i + 1, 'id': sid, 'name': NAMEN[sid], 'items': it} for i, (sid, it) in enumerate(stufen)]}
  json.dump(out, open(f'config/lernen-{lang}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
  print(lang, {sid: len(it) for sid, it in stufen}, 'Wörter', out['woerterGesamt'], 'mit Bild', sum(1 for i in kurz + lang_ if i.get('bild')))

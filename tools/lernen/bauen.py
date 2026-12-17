#!/usr/bin/env python3
"""Baut config/lernen-de.json, lernen-en.json, lernen-ar.json aus lernen-quelle/ (MynaLingua) + tools/lernen/zusatz-*.json + ar-teil*.json.
Stufen wie bei MynaLingua (aufbauend): 0 Laute/Buchstaben («M wie Maus»), 1 kurze Wörter (2–4 Buchstaben), 2 längere Wörter
(Themen + Stadt: Verkehr, Läden, Polizei), 3 kurze Sätze (3–5 Wörter), 4 lange Sätze, 5 Zungenbrecher.
Reihenfolge: zuerst der LERNPLAN aus lernen-quelle/words-*.json (Laute, Themenpakete, Sätze), dann der Rest. Silben: LERNPLAN, sonst pyphen
(pip install pyphen), Arabisch nach den Vokalzeichen.
Aufruf: python3 tools/lernen/bauen.py [de en ar]"""
import json, re, os

Q, Z = 'lernen-quelle', 'tools/lernen'
SILBEN = {}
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
try:
  import pyphen
  PY = {'de': pyphen.Pyphen(lang='de_DE'), 'en': pyphen.Pyphen(lang='en_GB')}
except ImportError:
  PY = {}
HARAKA = set('\u064e\u064f\u0650\u064b\u064c\u064d')  # Fatha, Damma, Kasra (+ Tanwin)
SUKUN, SHADDA = '\u0652', '\u0651'
def silben_ar(w):
  """Arabische Silben nach den Vokalzeichen: Konsonant+Vokal beginnt eine Silbe, Sukun/langer Vokal hängt an."""
  teile = []
  for c in w:
    if TASCHKIL.match(c) and teile: teile[-1] += c
    else: teile.append(c)
  out = []
  for i, u in enumerate(teile):
    b = u[0]; zeichen = set(u[1:])
    if b == ' ': out.append(' '); continue
    neu = bool(zeichen & HARAKA) or (i == 0) or (out and out[-1] == ' ')
    if b in 'اى' and not (zeichen & HARAKA) and i > 0: neu = False
    if b == 'ة' and i > 0: neu = False   # Ta marbuta gehört zur Silbe davor
    if b in 'وي' and not zeichen and i > 0: neu = False   # langer Vokal
    if SUKUN in zeichen: neu = False if i > 0 else True
    if neu and out and out[-1] != ' ': out.append('-')
    out.append(u)
  return ''.join(out).replace(' -', ' ').replace('- ', ' ')
def silben(w, lang):
  if lang == 'ar': return silben_ar(w)
  py = PY.get(lang)
  if not py: return w
  return ' '.join(py.inserted(x, hyphen='-') for x in w.split(' '))
def swiss(s): return s.replace('ß', 'ss')
def laenge(w, lang): return len(TASCHKIL.sub('', w).replace(' ', '').replace('-', '')) if lang == 'ar' else len(w.replace(' ', '').replace('-', ''))
def lade(p, opt=False):
  if opt and not os.path.exists(p): return None
  return json.load(open(p, encoding='utf-8'))
def schwer_nach_laenge(liste):
  s = sorted(liste, key=len)
  return [{'t': t, 'schwer': min(5, 1 + i * 5 // max(1, len(s)))} for i, t in enumerate(s)]

TH_EN = {'family': 'familie', 'animals': 'tiere', 'food': 'essen', 'body': 'koerper', 'colours': 'farben', 'toys': 'spielzeug', 'home': 'haus', 'vehicles': 'fahrzeuge', 'nature': 'natur', 'actions': 'tun'}
def lernplan(lang):
  w = lade(f'{Q}/words-{lang}.json'); return w.get('LERNPLAN', {}).get('eintraege', [])
def stadt_woerter(lang):
  d = lade(f'{Z}/stadt-themen.json', True) or {}; return [(x['w'], x.get('bild', ''), x['thema']) for x in d.get(lang, [])]
def woerter_items(roh, lang, bilder):
  items, gesehen = [], set()
  for w, b, th in roh:
    w = w.strip()
    if lang == 'de': w = swiss(w)
    k = TASCHKIL.sub('', w).lower() if lang == 'ar' else w.lower()
    if not w or k in gesehen or len(w) > 24: continue
    gesehen.add(k); items.append({'t': w, 'bild': b or bilder.get(w, ''), 'thema': th, 's': SILBEN.get(w) or silben(w, lang)})
  kurz = [i for i in items if laenge(i['t'], lang) <= 4]
  lang_ = [i for i in items if laenge(i['t'], lang) > 4]
  for i in kurz + lang_:
    if not i['bild']: del i['bild']
    if i['s'].replace('-', '') == i['t'] and '-' not in i['s']: del i['s']   # nur eine Silbe
  return kurz, lang_

def woerter5(lang):
  """Bauauftrag 5: neue Wörter aus woerter5.txt (DE|EN|Bild) bzw. ar5.txt (AR|Bild), Abschnitt [thema]."""
  out, th = [], 'mix'
  for l in open(f'{Z}/{"ar5" if lang == "ar" else "woerter5"}.txt', encoding='utf-8'):
    l = l.strip()
    if not l or l.startswith('#'): continue
    if l.startswith('['): th = l.strip('[]').rstrip('0123456789'); continue
    f = l.split('|')
    if lang == 'ar': out.append((f[0], f[1], th))
    else: out.append((f[0] if lang == 'de' else f[1], f[2], th))
  return out
def saetze5(lang): return lade(f'{Z}/saetze5-{lang}.json', True) or {'kurz': [], 'lang': []}

def baue_de_en(lang):
  w = lade(f'{Q}/words-{lang}.json'); v = lade(f'{Q}/vorschlag-stufen-2-4-{lang}.json'); zu = lade(f'{Z}/zusatz-{lang}.json', True) or {}
  bilder = dict(zu.get('bilder', {}))
  lp = sorted(lernplan(lang), key=lambda x: x.get('rang', 999))
  roh = []
  # zuerst der Lernplan (Themenpakete in MynaLingua-Reihenfolge), dann Stadt-Themen, dann der Rest
  for e in lp:
    if e['stufe'] == 1 and not e.get('satz'):
      w0 = swiss(e['w']) if lang == 'de' else e['w']; roh.append((w0, e.get('bild', ''), TH_EN.get(e['thema'], e['thema']))); SILBEN[w0] = swiss(e.get('silben', '')) if lang == 'de' else e.get('silben', '')
  roh += stadt_woerter(lang)
  for x in w['RG_WORDS']:
    for wort, emo in re.findall(r"([\wÄÖÜäöüß'\-]+(?: [\wÄÖÜäöüß'\-]+)?)\s*([^\w\s'\-]+)", x):
      roh.append((wort, emo, 'mix')); bilder.setdefault(wort, emo)
  for z in zu.get('woerter', []): roh.append((z['w'], z.get('bild', ''), z.get('thema', 'mix')))
  roh += woerter5(lang)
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
  laute = {e['w']: e for e in lp if e['stufe'] == 0}
  wbild = {e['w'].lower(): e.get('bild', '') for e in lp if e['stufe'] == 1}
  reihe = [e['w'] for e in lp if e['stufe'] == 0] + [b for b in w['DE_LETTER'] if b not in laute]   # MynaLingua-Reihenfolge (M, A, L, O, S …)
  for b in reihe:
    name = w['DE_LETTER'].get(b, b); e = laute.get(b, {}); wort = e.get('wie') or w['DE_WIE'].get(b, '')
    buch.append({'t': b, 'name': name, 'wort': swiss(wort) if lang == 'de' else wort, 'bild': wbild.get(wort.lower()) or bilder.get(wort, '') or bilder.get(wort.capitalize(), '')})
  einfach = [swiss(s) if lang == 'de' else s for s in dict.fromkeys([e['w'] for e in lp if e.get('satz')] + v['stufe2']['saetze'] + [x[0] for x in w['RG_SENT']] + w['ROBO_S2'] + w['LR_S'] + saetze5(lang)['kurz'])]
  lange = [swiss(s) if lang == 'de' else s for s in dict.fromkeys(v['stufe3']['saetze'] + w['ROBO_S3'] + zu.get('langeSaetze', []) + saetze5(lang)['lang'])]
  zb = schwer_nach_laenge([swiss(s) if lang == 'de' else s for s in v['stufe4']['zungenbrecher']]) + [{'t': swiss(x['t']) if lang == 'de' else x['t'], 'schwer': x['schwer']} for x in zu.get('zungenbrecher', [])]
  tast = list('abcdefghijklmnopqrstuvwxyz') + (list('äöü') if lang == 'de' else [])
  return buch, kurz, lang_, einfach, lange, zb, tast

def baue_ar():
  a = lade(f'{Z}/ar-teil1.json'); b = lade(f'{Z}/ar-teil2.json', True) or {}
  c = lade(f'{Z}/ar-teil3.json', True) or {}
  roh = [(x['w'], x.get('bild', ''), x.get('thema', 'mix')) for x in a['woerter'] + b.get('woerter', []) + c.get('woerter', [])] + stadt_woerter('ar') + woerter5('ar')
  ORD = ['familie', 'tiere', 'essen', 'koerper', 'farben', 'spiel', 'haus', 'verkehr', 'natur', 'tun', 'kleider', 'zahlen', 'stadt', 'laeden', 'polizei']   # wie die MynaLingua-Themenpakete
  roh = sorted(roh, key=lambda x: ORD.index(x[2]) if x[2] in ORD else len(ORD))
  kurz, lang_ = woerter_items(roh, 'ar', {})
  buch = [{'t': x['b'], 'name': x['name'], 'laut': x.get('laut', ''), 'wort': x['wort'], 'bild': x.get('bild', '')} for x in a['buchstaben']]
  zb = sorted(a['zungenbrecher'] + b.get('zungenbrecher', []), key=lambda x: x['schwer'])
  tast = [x['b'] for x in a['buchstaben']] + list('ةىءأإؤئ')
  s5 = saetze5('ar')
  return buch, kurz, lang_, list(dict.fromkeys(a['saetze'] + s5['kurz'])), list(dict.fromkeys(b.get('langeSaetze', []) + s5['lang'])), zb, tast

ERK = {'de': 'de-CH', 'en': 'en-GB', 'ar': 'ar-SA'}
import sys
for lang in (sys.argv[1:] or ('de', 'en', 'ar')):
  SILBEN = {}
  buch, kurz, lang_, einfach, lange, zb, tast = baue_ar() if lang == 'ar' else baue_de_en(lang)
  einfach = [s for s in einfach if 3 <= len(s.split()) <= 5]   # kurze Sätze: 3–5 Wörter
  lange = [s for s in lange if len(s.split()) >= 5]
  stufen = [('buchstaben', buch), ('kurz', kurz), ('lang', lang_), ('satz', [{'t': s, 's': silben(s, lang)} if lang == 'ar' else {'t': s} for s in einfach]), ('langsatz', [{'t': s} for s in lange]), ('zungenbrecher', zb)]
  out = {'_info': 'Erzeugt von tools/lernen/bauen.py – bitte dort bzw. in den Quellen ändern.', 'sprache': lang, 'erkennung': ERK[lang], 'rtl': lang == 'ar', 'tastatur': tast,
         'woerterGesamt': len(kurz) + len(lang_),
         'stufen': [{'nr': i, 'id': sid, 'name': NAMEN[sid], 'items': it} for i, (sid, it) in enumerate(stufen)]}
  json.dump(out, open(f'config/lernen-{lang}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
  print(lang, {sid: len(it) for sid, it in stufen}, 'Wörter', out['woerterGesamt'], 'mit Bild', sum(1 for i in kurz + lang_ if i.get('bild')))

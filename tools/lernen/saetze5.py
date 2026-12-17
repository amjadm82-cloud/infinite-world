#!/usr/bin/env python3
"""Bauauftrag 5: erzeugt grammatisch korrekte kurze und lange Übungssätze (DE/EN/AR) aus Satzbausteinen.
Ausgabe: tools/lernen/saetze5-<lang>.json {"kurz": [...], "lang": [...]}. Deterministisch (fester Zufall)."""
import json, random, itertools
R = random.Random(5)
def ziehe(alle, n):
  alle = list(dict.fromkeys(alle)); R.shuffle(alle); return alle[:n]

# ---------------- Deutsch ----------------
DE_N = {  # Nomen: (Artikel, Tier?)
  'der': [('Hund', 1), ('Vogel', 1), ('Fisch', 1), ('Hamster', 1), ('Ball', 0), ('Bus', 0), ('Zug', 0), ('Apfel', 0), ('Teddy', 0), ('Roboter', 0), ('Kuchen', 0), ('Schuh', 0), ('Stuhl', 0), ('Tisch', 0), ('Hut', 0), ('Schlüssel', 0), ('Stift', 0), ('Helm', 0), ('Rucksack', 0), ('Traktor', 0)],
  'die': [('Katze', 1), ('Ente', 1), ('Kuh', 1), ('Maus', 1), ('Biene', 1), ('Giraffe', 1), ('Schildkröte', 1), ('Blume', 0), ('Banane', 0), ('Puppe', 0), ('Tasse', 0), ('Lampe', 0), ('Brille', 0), ('Uhr', 0), ('Jacke', 0), ('Mütze', 0), ('Rakete', 0), ('Krone', 0), ('Tasche', 0), ('Trommel', 0)],
  'das': [('Pferd', 1), ('Schaf', 1), ('Zebra', 1), ('Kaninchen', 1), ('Huhn', 1), ('Auto', 0), ('Buch', 0), ('Haus', 0), ('Velo', 0), ('Boot', 0), ('Flugzeug', 0), ('Handy', 0), ('Glas', 0), ('Bett', 0), ('Fenster', 0), ('Schiff', 0), ('Geschenk', 0), ('Sofa', 0), ('Spielzeug', 0), ('Eis', 0)]}
AKK = {'der': 'den', 'die': 'die', 'das': 'das'}; EIN = {'der': 'einen', 'die': 'eine', 'das': 'ein'}; MEIN = {'der': 'mein', 'die': 'meine', 'das': 'mein'}
DE_FARBE = ['rot', 'blau', 'grün', 'gelb', 'gross', 'klein', 'neu', 'schön']
DE_TIER = ['schläft', 'hat Hunger', 'ist müde', 'spielt gern', 'trinkt Wasser', 'ist klein', 'ist lustig']
def de_kurz():
  out = []
  for art, liste in DE_N.items():
    for n, tier in liste:
      A = art.capitalize()
      out += [f'Wo ist {art} {n}?', f'Ich sehe {EIN[art]} {n}.', f'Das ist {MEIN[art]} {n}.', f'Ich mag {AKK[art]} {n}.', f'Ryan hat {EIN[art]} {n}.', f'Adam sucht {AKK[art]} {n}.']
      out += [f'{A} {n} {p}.' for p in (DE_TIER if tier else ['ist ' + f for f in DE_FARBE])]
  return out
# lange Sätze: Zeit + Verb + Person + Begleitung + Objekt + Ort
DE_ZEIT = ['Am Morgen', 'Am Nachmittag', 'Am Abend', 'Am Wochenende', 'Nach der Schule', 'Im Sommer', 'Heute', 'Am Samstag', 'In den Ferien', 'Jeden Tag']
DE_PERS = [('Ryan', 'm'), ('Adam', 'm'), ('Papa', 'm'), ('Opa', 'm'), ('Mama', 'w'), ('Oma', 'w'), ('meine Schwester', 'w'), ('mein Bruder', 'm')]
DE_MIT = {'m': ['mit seinen Freunden', 'mit der Familie', 'mit seinem Bruder', 'mit seiner Schwester', 'mit dem Hund'], 'w': ['mit ihren Freunden', 'mit der Familie', 'mit ihrem Bruder', 'mit ihrer Schwester', 'mit dem Hund']}
DE_TAT = [('spielt', 'Fussball', ['im Park', 'auf dem Sportplatz', 'im Garten']), ('liest', 'ein Buch', ['in der Bibliothek', 'im Wohnzimmer', 'im Garten']), ('kauft', 'frisches Brot', ['in der Bäckerei', 'im Supermarkt']),
  ('fährt', 'Velo', ['im Park', 'am Rhein', 'in der Stadt']), ('baut', 'eine grosse Sandburg', ['am Strand', 'im Sandkasten']), ('isst', 'ein Eis', ['in der Eisdiele', 'am Strand', 'im Park']), ('malt', 'ein buntes Bild', ['in der Schule', 'im Kinderzimmer']),
  ('macht', 'viele Fotos', ['am Rhein', 'im Zoo', 'auf dem Berg']), ('füttert', 'die Enten', ['am Fluss', 'im Park']), ('trinkt', 'einen Kakao', ['im Café', 'in der Küche']), ('kauft', 'Obst und Gemüse', ['im Supermarkt', 'auf dem Markt']), ('sucht', 'Buchstaben-Blöcke', ['in der Stadt', 'auf dem ABC-Platz'])]
def de_lang():
  out = []
  for z, (p, g), (v, o, orte), m in itertools.product(DE_ZEIT, DE_PERS, DE_TAT, range(5)):
    if m == 4 and o.startswith('die Enten'): continue
    mit = DE_MIT[g][m]
    if mit == 'mit dem Hund' and v in ('liest', 'malt', 'trinkt', 'kauft'): continue
    if p.startswith('mein') and 'Bruder' in mit and 'Bruder' in p: continue
    if p.startswith('meine') and 'Schwester' in mit: continue
    for ort in orte: out.append(f'{z} {v} {p} {mit} {o} {ort}.')
  return out

# ---------------- Englisch ----------------
EN_N = [('dog', 1), ('cat', 1), ('duck', 1), ('cow', 1), ('mouse', 1), ('horse', 1), ('rabbit', 1), ('bird', 1), ('fish', 1), ('hamster', 1), ('giraffe', 1), ('zebra', 1), ('elephant', 1), ('owl', 1),
  ('ball', 0), ('bus', 0), ('train', 0), ('apple', 0), ('teddy', 0), ('robot', 0), ('cake', 0), ('shoe', 0), ('chair', 0), ('table', 0), ('hat', 0), ('key', 0), ('pencil', 0), ('helmet', 0), ('car', 0), ('book', 0), ('house', 0),
  ('bike', 0), ('boat', 0), ('plane', 0), ('phone', 0), ('cup', 0), ('lamp', 0), ('watch', 0), ('jacket', 0), ('rocket', 0), ('crown', 0), ('bag', 0), ('drum', 0), ('umbrella', 0), ('orange', 0)]
EN_ADJ = ['red', 'blue', 'green', 'yellow', 'big', 'small', 'new', 'shiny']
EN_TIER = ['is sleeping', 'is hungry', 'is tired', 'is playing', 'is drinking water', 'is very funny']
def a(n): return ('an ' if n[0] in 'aeiou' else 'a ') + n
def en_kurz():
  out = []
  for n, tier in EN_N:
    out += [f'Where is the {n}?', f'I can see {a(n)}.', f'This is my {n}.', f'I like the {n}.', f'Ryan has {a(n)}.', f'Adam is looking for the {n}.']
    out += [f'The {n} {p}.' for p in (EN_TIER if tier else ['is ' + f for f in EN_ADJ])]
  return out
EN_ZEIT = ['In the morning', 'In the afternoon', 'In the evening', 'At the weekend', 'After school', 'In the summer', 'Today', 'On Saturday', 'In the holidays', 'Every day']
EN_PERS = [('Ryan', 'm'), ('Adam', 'm'), ('Dad', 'm'), ('Grandpa', 'm'), ('Mum', 'w'), ('Grandma', 'w'), ('my sister', 'w'), ('my brother', 'm')]
EN_MIT = {'m': ['with his friends', 'with the family', 'with his brother', 'with his sister', 'with the dog'], 'w': ['with her friends', 'with the family', 'with her brother', 'with her sister', 'with the dog']}
EN_TAT = [('plays', 'football', ['in the park', 'on the sports field', 'in the garden']), ('reads', 'a book', ['in the library', 'in the living room', 'in the garden']), ('buys', 'fresh bread', ['at the bakery', 'at the supermarket']),
  ('rides', 'a bike', ['in the park', 'by the Rhine', 'in the city']), ('builds', 'a big sandcastle', ['on the beach', 'in the sandpit']), ('eats', 'an ice cream', ['at the ice cream shop', 'on the beach', 'in the park']), ('paints', 'a colourful picture', ['at school', 'in the bedroom']),
  ('takes', 'lots of photos', ['by the Rhine', 'at the zoo', 'on the mountain']), ('feeds', 'the ducks', ['by the river', 'in the park']), ('drinks', 'a hot chocolate', ['at the café', 'in the kitchen']), ('buys', 'fruit and vegetables', ['at the supermarket', 'at the market']), ('looks for', 'letter blocks', ['in the city', 'on the ABC square'])]
def en_lang():
  out = []
  for z, (p, g), (v, o, orte), m in itertools.product(EN_ZEIT, EN_PERS, EN_TAT, range(5)):
    mit = EN_MIT[g][m]
    if mit == 'with the dog' and v in ('reads', 'paints', 'drinks', 'buys'): continue
    if 'brother' in p and 'brother' in mit: continue
    if 'sister' in p and 'sister' in mit: continue
    for ort in orte: out.append(f'{z} {p} {v} {o} {mit} {ort}.')
  return out

# ---------------- Arabisch ----------------
# Nomen ohne Endung; m = männlich (triptotisch), w = weiblich auf ة. tier = Tier.
AR_M = [('كَلْب', 1), ('حِصَان', 1), ('جَمَل', 1), ('أَسَد', 1), ('فِيل', 1), ('أَرْنَب', 1), ('دِيك', 1), ('خَرُوف', 1), ('طَائِر', 1), ('نَمِر', 1),
  ('بَيْت', 0), ('كِتَاب', 0), ('قَلَم', 0), ('بَاب', 0), ('قِطَار', 0), ('قَمِيص', 0), ('بَالُون', 0), ('صَارُوخ', 0), ('قَارِب', 0), ('تَاج', 0), ('صُنْدُوق', 0), ('طَبْل', 0), ('جِسْر', 0), ('هَاتِف', 0), ('رُوبُوت', 0), ('حِذَاء', 0), ('كُرْسِيّ', 0), ('مِفْتَاح', 0), ('سَرِير', 0), ('قِدْر', 0)]
AR_W = [('قِطَّة', 1), ('بَطَّة', 1), ('سَمَكَة', 1), ('زَرَافَة', 1), ('فَرَاشَة', 1), ('نَحْلَة', 1), ('بَقَرَة', 1), ('دَجَاجَة', 1), ('سُلَحْفَاة', 1), ('نَمْلَة', 1),
  ('سَيَّارَة', 0), ('شَجَرَة', 0), ('دُمْيَة', 0), ('كُرَة', 0), ('تُفَّاحَة', 0), ('وَرْدَة', 0), ('دَرَّاجَة', 0), ('طَائِرَة', 0), ('حَقِيبَة', 0), ('مِظَلَّة', 0), ('قُبَّعَة', 0), ('سَفِينَة', 0), ('حَافِلَة', 0), ('شَاحِنَة', 0), ('كَعْكَة', 0), ('هَدِيَّة', 0), ('لُعْبَة', 0), ('نَجْمَة', 0), ('سَاعَة', 0), ('مِلْعَقَة', 0)]
AR_ADJ = {'tier': ['كَبِير', 'صَغِير', 'جَمِيل', 'سَرِيع'], 'ding': ['كَبِير', 'صَغِير', 'جَمِيل', 'جَدِيد']}
def nom(w): return w + 'ٌ'
def akk(w, fem): return w + ('ً' if fem or w.endswith('اء') else 'ًا')
def ar_kurz():
  out = []
  for liste, fem in ((AR_M, False), (AR_W, True)):
    for n, tier in liste:
      adj = AR_ADJ['tier' if tier else 'ding']; f = 'ة' if fem else ''
      for ad in adj:
        A = ad + f
        out += [f'{"هٰذِهِ" if fem else "هٰذَا"} {nom(n)} {nom(A)}.', f'عِنْدِي {nom(n)} {nom(A)}.', f'أُرِيدُ {akk(n, fem)} {akk(A, fem)}.']
      out += [f'أَنَا أَرَى {akk(n, fem)}.', f'أَنَا أَرْسُمُ {akk(n, fem)}.']
  return out
AR_ZEIT = ['فِي الصَّبَاحِ', 'فِي الْمَسَاءِ', 'بَعْدَ الْمَدْرَسَةِ', 'يَوْمَ السَّبْتِ', 'فِي الصَّيْفِ', 'فِي الْعُطْلَةِ', 'كُلَّ يَوْمٍ', 'الْيَوْمَ']
AR_PERS = [('رَيَّانُ', 'm'), ('آدَمُ', 'm'), ('أَبِي', 'm'), ('أَخِي', 'm'), ('جَدِّي', 'm'), ('أُمِّي', 'w'), ('أُخْتِي', 'w'), ('جَدَّتِي', 'w')]
AR_MIT = {'m': ['مَعَ أَصْدِقَائِهِ', 'مَعَ الْعَائِلَةِ', 'مَعَ أَخِيهِ', 'مَعَ أُخْتِهِ'], 'w': ['مَعَ صَدِيقَاتِهَا', 'مَعَ الْعَائِلَةِ', 'مَعَ أَخِيهَا', 'مَعَ أُخْتِهَا']}
# (Verb m, Verb w, Objekt, Orte)
AR_TAT = [('يَلْعَبُ', 'تَلْعَبُ', 'كُرَةَ الْقَدَمِ', ['فِي الْحَدِيقَةِ', 'فِي الْمَلْعَبِ']), ('يَقْرَأُ', 'تَقْرَأُ', 'كِتَابًا', ['فِي الْمَكْتَبَةِ', 'فِي الْبَيْتِ', 'فِي الْحَدِيقَةِ']),
  ('يَشْتَرِي', 'تَشْتَرِي', 'خُبْزًا طَازَجًا', ['مِنَ الْمَخْبَزِ', 'مِنَ السُّوقِ']), ('يَرْكَبُ', 'تَرْكَبُ', 'الدَّرَّاجَةَ', ['فِي الشَّارِعِ', 'فِي الْحَدِيقَةِ', 'عِنْدَ النَّهْرِ']),
  ('يَبْنِي', 'تَبْنِي', 'قَلْعَةً مِنَ الرَّمْلِ', ['عَلَى الشَّاطِئِ']), ('يَأْكُلُ', 'تَأْكُلُ', 'الْمُثَلَّجَاتِ', ['فِي الْحَدِيقَةِ', 'عَلَى الشَّاطِئِ']),
  ('يَرْسُمُ', 'تَرْسُمُ', 'صُورَةً جَمِيلَةً', ['فِي الْمَدْرَسَةِ', 'فِي الْبَيْتِ']), ('يُطْعِمُ', 'تُطْعِمُ', 'الْبَطَّ', ['عِنْدَ النَّهْرِ', 'فِي الْحَدِيقَةِ']),
  ('يَشْرَبُ', 'تَشْرَبُ', 'الْعَصِيرَ', ['فِي الْمَطْبَخِ', 'فِي الْمَقْهَى']), ('يَشْتَرِي', 'تَشْتَرِي', 'الْفَوَاكِهَ وَالْخُضَارَ', ['مِنَ السُّوقِ', 'مِنَ السُّوبَرْمَارْكِت']),
  ('يَجْمَعُ', 'تَجْمَعُ', 'الْحُرُوفَ', ['فِي الْمَدِينَةِ', 'فِي السَّاحَةِ']), ('يُصَوِّرُ', 'تُصَوِّرُ', 'الْبَطَّ', ['عِنْدَ النَّهْرِ'])]
def ar_lang():
  out = []
  for z, (p, g), (vm, vw, o, orte), m in itertools.product(AR_ZEIT, AR_PERS, AR_TAT, range(4)):
    mit = AR_MIT[g][m]
    if p == 'أَخِي' and 'أَخِي' in mit: continue
    if p == 'أُخْتِي' and 'أُخْت' in mit: continue
    v = vm if g == 'm' else vw
    for ort in orte: out.append(f'{z} {v} {p} {o} {mit} {ort}.')
  return out

for lang, k, l in (('de', de_kurz, de_lang), ('en', en_kurz, en_lang), ('ar', ar_kurz, ar_lang)):
  ku, la = ziehe(k(), 270), ziehe(l(), 280)
  json.dump({'kurz': ku, 'lang': la}, open(f'tools/lernen/saetze5-{lang}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
  print(lang, len(k()), len(l()), '→', len(ku), len(la), ku[:2], la[:1])

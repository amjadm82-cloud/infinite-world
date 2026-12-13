#!/usr/bin/env python3
"""Übernimmt die fertigen Google-TTS-Audios aus MynaLingua (Repo amjadm82-cloud/luno, Ordner audio/) für alle Lern-Texte,
die es dort schon gibt – damit Wörter, Sätze und Laute offline mit echter Stimme vorgelesen werden (Deutsch, Englisch).
Aufruf: python3 tools/lernen/myna-audio.py /pfad/zu/luno
Schreibt audio/lernen/<lang>/myna-*.mp3 und trägt sie in audio/lernen/index.json ein (Text → Datei).
Für Arabisch (und alles, was fehlt) erzeugt tools/tts/lernen.mjs die Audios, sobald GOOGLE_TTS_KEY gesetzt ist."""
import json, os, re, shutil, sys
luno = sys.argv[1] if len(sys.argv) > 1 else '../luno'
idx_path = 'audio/lernen/index.json'
idx = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
def key(t): return re.sub(r'\s+', ' ', re.sub(r'[.,!?;:«»"“”]', '', t.lower())).strip()
for lang in ('de', 'en'):
  man = json.load(open(f'{luno}/audio/manifest-{lang}.json'))
  laute = {f[len(f'audio/{lang}/laut-'):-4]: f for f in (f'audio/{lang}/' + x for x in os.listdir(f'{luno}/audio/{lang}')) if '/laut-' in f}
  d = json.load(open(f'config/lernen-{lang}.json')); os.makedirs(f'audio/lernen/{lang}', exist_ok=True); idx.setdefault(lang, {})
  n = 0
  for st in d['stufen']:
    for it in st['items']:
      t = it['t']
      if st['id'] == 'buchstaben': src = laute.get(t.lower()) or laute.get({'ä': 'ae', 'ö': 'oe', 'ü': 'ue'}.get(t.lower(), '-'))
      else:
        k = key(t); src = man.get(k) or man.get(k.replace('ss', 'ß')) or (man.get(k[0].upper() + k[1:]) if k else None)
      if not src or not os.path.exists(f'{luno}/{src}'): continue
      name = 'myna-' + os.path.basename(src)[:-4]; shutil.copyfile(f'{luno}/{src}', f'audio/lernen/{lang}/{name}.mp3')
      if not str(idx[lang].get(t, '')).startswith('myna-') and idx[lang].get(t) and os.path.exists(f'audio/lernen/{lang}/{idx[lang][t]}.mp3'): continue  # eigene Google-Aufnahme behalten
      idx[lang][t] = name; n += 1
  print(lang, n, 'Audios aus MynaLingua')
json.dump(idx, open(idx_path, 'w'), ensure_ascii=False, separators=(',', ':'))

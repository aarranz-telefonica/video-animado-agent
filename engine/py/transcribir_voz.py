#!/usr/bin/env python3
"""Saca el momento exacto de cada palabra de la voz y la compara con el guion.
Uso: transcribir_voz.py <proyecto> [idioma]   ->  <proyecto>/transcripcion.json"""
import json, re, sys, difflib, os
from faster_whisper import WhisperModel

proj = sys.argv[1]
lang = sys.argv[2] if len(sys.argv) > 2 else "es"
model_name = os.environ.get("WHISPER_MODEL", "large-v3")  # los modelos .en solo sirven para inglés
m = WhisperModel(model_name, compute_type="int8")
segs, _ = m.transcribe(os.path.join(proj, "assets/voz.wav"), language=lang, word_timestamps=True)
w = [{"w": x.word.strip(), "s": round(x.start, 3), "e": round(x.end, 3)} for s in segs for x in s.words]
json.dump(w, open(os.path.join(proj, "transcripcion.json"), "w"), ensure_ascii=False, indent=1)

norm = lambda t: re.sub(r"[^\w\s]", "", t.lower().replace("í", "i").replace("á", "a").replace("é", "e").replace("ó", "o").replace("ú", "u"), flags=re.U)
NUM = {"es": ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"], "en": ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]}
digits = lambda t: " ".join((NUM.get(lang, NUM["en"])[int(x)] if x.isdigit() and int(x) <= 10 else x) for x in t.split())
a = digits(norm(" ".join(x["w"] for x in w))).split()
gp = os.path.join(proj, "guion.txt")
b = digits(norm(open(gp, encoding="utf8").read())).split() if os.path.exists(gp) else a
print(f"{len(w)} palabras transcritas · {len(b)} en el guion · voz de {w[-1]['e']:.1f} s" if w else "sin palabras")
diffs = [(o, b[i1:i2], a[j1:j2]) for o, i1, i2, j1, j2 in difflib.SequenceMatcher(None, b, a).get_opcodes() if o != "equal"]
if not diffs:
    print("OK: la voz coincide con el guion palabra por palabra")
else:
    print("AVISO: la voz y el guion no coinciden. Revisa antes de animar:")
    for o, g, v in diffs:
        print(f"  {o}: guion={g} voz={v}")

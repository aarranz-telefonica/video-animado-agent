#!/usr/bin/env python3
"""Mezcla voz + efectos (sfx.json) + música y deja el resultado a -14 LUFS en <proyecto>/assets/mezcla.wav
Uso: mezcla.py <proyecto>   (efectos y música: carpeta engine/sfx, que descarga scripts/setup.sh)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

proj = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(here, "..", "sfx")
tmp = os.path.join(proj, ".mezcla"); os.makedirs(tmp, exist_ok=True)
SR = 48000
spec = json.load(open(os.path.join(proj, "spec.json")))
meta = spec.get("meta", {})
want_sfx = meta.get("sfx", True)
music = meta.get("music", True)  # true | false | ruta a un mp3

def ff(*a): subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)
def load(path):
    out = os.path.join(tmp, os.path.basename(path).rsplit(".", 1)[0] + ".wav")
    ff("-i", path, "-ar", str(SR), "-ac", "2", out)
    d, _ = sf.read(out, dtype="float32"); return d
def fade(x, out, inn=0.003):
    x = x.copy(); n = min(int(out * SR), len(x)); m = min(int(inn * SR), len(x))
    if n: x[-n:] *= np.linspace(1, 0, n)[:, None]
    if m: x[:m] *= np.linspace(0, 1, m)[:, None]
    return x
norm = lambda x: x / (np.abs(x).max() + 1e-9)
cut = lambda x, s: norm(x[: int(s * SR)])

cfg = json.load(open(os.path.join(proj, "sfx.json"))); DUR = cfg["duration"]; ev = cfg["events"]
N = int(DUR * SR) + SR
mix = np.zeros((N, 2), dtype="float32")
def put(x, t, g):
    i = int(t * SR); n = min(len(x), N - i)
    if n > 0: mix[i:i + n] += x[:n] * g

used = 0
if want_sfx and os.path.isdir(SFX_DIR) and os.path.exists(os.path.join(SFX_DIR, "whoosh.mp3")):
    src = {k: load(os.path.join(SFX_DIR, f"{k}.mp3")) for k in ["whoosh", "pop", "click", "key", "hit", "ding", "err"]}
    base = {"whoosh": (fade(norm(src["whoosh"]), 0.15), 0.45), "pop": (fade(norm(src["pop"]), 0.05), 0.40),
            "click": (fade(cut(src["click"], 0.30), 0.08), 0.35), "hit": (fade(cut(src["hit"], 1.1), 0.7), 0.75),
            "ding": (fade(cut(src["ding"], 0.8), 0.5), 0.28), "err": (fade(cut(src["err"], 0.7), 0.4), 0.30)}
    for e in ev:
        k = e["kind"]; v = e.get("vol", 1)
        if k == "key":
            x = fade(cut(src["key"][int(2 * SR):], max(e.get("dur", 0.4), 0.3)), 0.06); put(x, e["t"], 0.28 * v)
        elif k in base:
            x, g = base[k]; put(x, e["t"], g * v)
        used += 1
else:
    print("AVISO: no hay efectos en engine/sfx (ejecuta scripts/setup.sh); se mezcla solo voz y música")

ff("-i", os.path.join(proj, "assets/voz.wav"), "-ar", str(SR), "-ac", "2", os.path.join(tmp, "voz48.wav"))
voz, _ = sf.read(os.path.join(tmp, "voz48.wav"), dtype="float32")
voice_rms = float(np.sqrt((voz[np.abs(voz) > 0.02] ** 2).mean()))
if music:
    mp = music if isinstance(music, str) else os.path.join(SFX_DIR, "music.mp3")
    if os.path.exists(mp):
        mus = load(mp)[: int(DUR * SR)]
        if len(mus) < int(DUR * SR):  # si la pista es corta, se repite
            mus = np.tile(mus, (int(DUR * SR) // len(mus) + 1, 1))[: int(DUR * SR)]
        mus = fade(mus, 2.5, 1.5) * (voice_rms * 10 ** (-26 / 20) / (float(np.sqrt((mus ** 2).mean())) + 1e-9))
        mix[: len(mus)] += mus
    else:
        print("AVISO: no hay música (engine/sfx/music.mp3); se deja sin música")
mix[: len(voz)] += voz
mix = mix[: int(DUR * SR)]
sf.write(os.path.join(tmp, "premix.wav"), mix, SR)
r = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(tmp, "premix.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S).group(0))
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
ff("-i", os.path.join(tmp, "premix.wav"), "-af", af, "-ar", "48000", os.path.join(proj, "assets/mezcla.wav"))
chk = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(proj, "assets/mezcla.wav"), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
lufs = re.findall(r"I:\s+(-?[\d.]+) LUFS", chk)[-1]
print(f"mezcla lista · {lufs} LUFS · {used} efectos")

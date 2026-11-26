#!/usr/bin/env bash
# Descarga los efectos de sonido y la música gratuitos de Mixkit a engine/sfx/
# Licencia: https://mixkit.co/license/#sfxFree  y  https://mixkit.co/license/#musicFree
# (uso gratuito en vídeos; NO se pueden redistribuir sueltos, por eso no van en el repositorio).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=engine/sfx; mkdir -p "$OUT"
get() { # tipo id nombre
  local url
  if [ "$1" = sfx ]; then url="https://assets.mixkit.co/active_storage/sfx/$2/$2-preview.mp3"; else url="https://assets.mixkit.co/music/$2/$2.mp3"; fi
  [ -s "$OUT/$3.mp3" ] || curl -fsSL -m 90 -A "Mozilla/5.0" -o "$OUT/$3.mp3" "$url" && echo "  ✓ $3"
}
echo "Descargando efectos y música (Mixkit, licencia gratuita)…"
get sfx 1485 whoosh; get sfx 2357 pop; get sfx 1109 click; get sfx 1372 key
get sfx 1143 hit;    get sfx 2310 ding; get sfx 2128 err;  get music 162 music
echo "Listo → $OUT  (créditos en THIRD-PARTY.md)"

#!/usr/bin/env bash
# Instala TODO lo necesario dentro de esta carpeta (no toca tu sistema):
#   · dependencias de Node del motor (HyperFrames, GSAP, iconos Lucide, ffmpeg y ffprobe como binarios npm)
#   · un entorno Python (.venv) con Kokoro (voz gratis), faster-whisper (transcripción), numpy y soundfile
#   · efectos de sonido y música gratuitos (Mixkit)
# Necesita: Node 22+ y Python 3.10+ (o `uv`, que se instala solo si falta). Windows: usa WSL.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
say() { printf "\n\033[1;34m▶ %s\033[0m\n" "$*"; }

say "1/4 Node"
command -v node >/dev/null || { echo "✗ Falta Node 22+. Instálalo desde https://nodejs.org"; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || { echo "✗ Node $(node -v) es antiguo: necesitas 22 o superior"; exit 1; }
cd engine
if ! npm install --no-audit --no-fund; then
  echo "npm falló (¿permisos de ~/.npm?). Reintento con una caché local…"
  npm install --no-audit --no-fund --cache "$ROOT/.npm-cache"
fi
cd "$ROOT"

say "2/4 Python (voz y transcripción)"
if ! command -v uv >/dev/null; then
  echo "Instalando uv (gestor de Python, https://astral.sh/uv)…"
  curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi
[ -d .venv ] || uv venv .venv --python 3.12
uv pip install --python .venv/bin/python -q kokoro-onnx soundfile faster-whisper "av>=14,<17" numpy

say "3/4 Efectos y música gratuitos"
bash scripts/fetch-sfx.sh || echo "⚠ No se pudieron descargar (puedes seguir sin ellos; vuelve a ejecutar scripts/fetch-sfx.sh)"

say "4/4 Comprobación"
node engine/cli.mjs doctor || true
echo
echo "✅ Listo. Prueba:  node engine/cli.mjs test examples/evaluador-agentes"

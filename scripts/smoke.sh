#!/usr/bin/env bash
# Comprobación rápida: monta (sin renderizar) los ejemplos y la prueba de bloques. Úsalo tras cambiar el motor.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p tests/smoke/assets
cp examples/evaluador-agentes/assets/voz.wav tests/smoke/assets/
cp examples/evaluador-agentes/transcripcion.json examples/evaluador-agentes/guion.txt tests/smoke/
for p in examples/evaluador-agentes examples/prompt-novato-vs-pro tests/smoke; do
  echo "── $p"; node engine/cli.mjs build "$p" | tail -2
done
echo "✅ los ejemplos se montan"

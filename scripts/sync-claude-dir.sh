#!/usr/bin/env bash
# El agente existe en dos sitios con el mismo contenido:
#   skills/ agents/ commands/   → formato plugin (se instala con /plugin)
#   .claude/…                   → formato proyecto (se carga al abrir Claude Code en esta carpeta)
# Edita siempre los de arriba y ejecuta este script para copiarlos.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .claude/skills/crear-video-animado .claude/agents .claude/commands
cp skills/crear-video-animado/SKILL.md .claude/skills/crear-video-animado/SKILL.md
cp agents/director-animacion.md .claude/agents/
cp commands/crear-video.md .claude/commands/
echo "✓ .claude/ sincronizado"

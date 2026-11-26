# 🎬 video-animado — un agente que crea reels animados 2D con voz en off

Dile de qué quieres el vídeo y el agente te hace unas pocas preguntas, escribe el guion, genera la voz **gratis en tu ordenador**, lo anima todo **pegado a la voz** en un único mundo 2D con una sola cámara, mezcla efectos y música a −14 LUFS y te entrega:

- `video-FINAL.mp4` — vertical 1080×1920, 30 fps, con subtítulos palabra a palabra.
- `video-SIN-SUBTITULOS.mp4` — el mismo, sin subtítulos.
- `COMO-REHACERLO.md` — los comandos para regenerarlo si cambias una frase o la voz.

Sin nadie a cámara, sin clips generados ni 3D: personajes 2D con formas SVG, réplicas de apps (chat que escribe, terminal, gráficas que crecen, notificaciones) y la cámara viajando por un camino que une todas las escenas. Hecho con [HyperFrames](https://github.com/heygen-com/hyperframes) (HTML + GSAP → MP4).

## ¿Qué te pregunta?

| Pregunta | Opciones (la primera es la recomendada; siempre puedes escribir otra cosa) |
|---|---|
| **Tema** (lo más importante) | libre: de qué va y qué quieres que se lleve quien lo vea. **Cuanta más información y detalle des (público, pasos, datos reales, tono, carpetas o documentos), mejor será el resultado** |
| **4 preguntas de detalle** | público, problema que resuelve, pasos o ideas clave (con datos reales) y tono; puedes contestar «lo que tú veas» |
| **Formato** | 3 pasos · duelo novato contra pro · ranking · que elija el agente (antes y después, historia…) |
| **Duración** | 30–45 s · 20–30 s · 45–60 s |
| **Voz** | gratis del ordenador · mi propia grabación · ElevenLabs |
| **Final** | seguirte · comentar una palabra · mandárselo a un amigo · solo informar |
| **Estilo** | azul corporativo oscuro · oscuro neón · claro y limpio · el tuyo (color + logo) |
| **Idioma** | español · English · otro |
| **Personaje final** | robot mascota · avatar que se parezca a ti (pasa una foto) · ninguno |
| **Sonido** | subtítulos + efectos + música baja · sin música · solo voz y subtítulos |

Parámetros extra con valor por defecto (voz masculina/femenina, logo fijo, color, nº de pasos, palabras destacadas…): [`docs/SPEC.md`](docs/SPEC.md).

## Instalar y usar

**Necesitas:** macOS o Linux (Windows: WSL), **Node 22+**, Python 3.10+ (o `uv`, que se instala solo) y Google Chrome o conexión para que HyperFrames descargue su Chrome. Unos 6 GB de disco la primera vez (modelos de voz y transcripción).

### Opción A — como proyecto (cualquier persona, con Claude Code)

```bash
git clone https://github.com/aarranz-telefonica/video-animado.git
cd video-animado
bash scripts/setup.sh        # instala TODO dentro de la carpeta (ffmpeg, ffprobe, HyperFrames, voz, whisper, efectos…)
claude                       # abre Claude Code en esta carpeta (carga el agente desde .claude/)
```
y escribe: **`/crear-video`** (o simplemente «quiero hacer un vídeo animado sobre …»). Si prefieres el agente: «usa el agente director-animacion».

### Opción B — como plugin de Claude Code

```text
/plugin marketplace add aarranz-telefonica/video-animado
/plugin install video-animado@video-animado-marketplace
```
La primera vez, el agente ejecuta `scripts/setup.sh` (te pide permiso antes de descargar nada).

### Sin Claude: solo el motor

```bash
node engine/cli.mjs all examples/evaluador-agentes     # voz → transcripción → animación → mezcla → render
```
(los ejemplos ya traen su voz y su transcripción: `build`, `mix` y `render` funcionan sin generar nada).

## Cómo funciona

```
Tema + preguntas ─▶ guion ⏸ ─▶ voz (Kokoro / ElevenLabs / la tuya) ─▶ whisper: hora exacta de cada palabra
        ─▶ spec.json (escenas + palabra que dispara cada cosa) ─▶ engine/gen.mjs ─▶ index.html (HyperFrames)
        ─▶ prueba de 8 s ⏸ ─▶ mezcla −14 LUFS ─▶ check + capturas ─▶ render MP4 (con y sin subtítulos)
```
⏸ = el agente se para y espera tu OK. Todo aparece cuando **empieza la palabra que lo nombra**: los tiempos salen de la transcripción, nunca a ojo, así que si cambias una frase o la voz el vídeo se rehace solo.

```
engine/           motor: gen.mjs (spec → HTML), cli.mjs (pipeline), lib/ (escenas, personajes, bloques), py/ (whisper, mezcla)
scripts/          setup.sh (instala todo) · fetch-sfx.sh (efectos y música Mixkit)
skills/ agents/ commands/ .claude-plugin/    el agente en formato plugin (entrevista y flujo)
.claude/          el mismo agente en formato proyecto (se carga al abrir Claude Code aquí; se sincroniza con scripts/sync-claude-dir.sh)
examples/         evaluador-agentes (3-5 pasos, azul corporativo) · prompt-novato-vs-pro (duelo, oscuro neón)
docs/SPEC.md      todas las escenas y bloques
```

## Comandos del motor

```bash
node engine/cli.mjs doctor                 # ¿está todo instalado?
node engine/cli.mjs voice|transcribe|build|mix|check|render|verify <proyecto>
node engine/cli.mjs test  <proyecto> 8     # prueba de los primeros 8 s
node engine/cli.mjs snap  <proyecto> 1,10,20   # capturas de momentos concretos
node engine/cli.mjs all   <proyecto>       # todo
```

## Privacidad y seguridad

- **Todo corre en tu equipo** (voz, transcripción, render). Solo se usa la red para instalar (npm, uv, Mixkit, modelos) y, si lo eliges, ElevenLabs.
- ElevenLabs: la clave va **solo** en la variable de entorno `ELEVENLABS_API_KEY` (`export ELEVENLABS_API_KEY=…`). El agente nunca la pide en el chat ni la guarda.
- La foto del avatar solo la mira el agente para ajustar colores y rasgos del dibujo; no se sube a ningún sitio.
- No hay ninguna cifra inventada: el agente marca `[COMPROBAR]` los datos dudosos.

## Límites (para ser honestos)

- Probado en macOS (Apple Silicon) con Node 24 y Python 3.12. Linux debería funcionar; Windows, mediante WSL (sin probar).
- La primera vez se descargan modelos (Kokoro ≈ 300 MB, whisper large-v3 ≈ 3 GB) y el Chrome de HyperFrames. Con `WHISPER_MODEL=medium` la transcripción es más rápida y algo menos precisa.
- El manifiesto de plugin (`.claude-plugin/`) sigue el formato documentado de Claude Code pero no se ha probado instalándolo desde un marketplace real; el modo «clonar y abrir Claude Code» sí funciona.
- Los efectos y la música son de Mixkit y no se redistribuyen: los baja `setup.sh`. La música por defecto se eligió sin poder escucharla; cámbiala con `meta.music`.
- Los textos de las pantallas de los ejemplos son ilustrativos.
- Un `check` de HyperFrames da 0 errores pero decenas de avisos (zona segura, texto «pequeño» cuando la cámara se aleja…): son falsos positivos del movimiento de cámara; juzga por las capturas.

## Publicarlo en GitHub

```bash
cd video-animado
git init -b main && git add . && git commit -m "video-animado: agente que crea reels animados"
gh repo create aarranz-telefonica/video-animado --private --source=. --push     # o --public
```
Antes de hacerlo público revisa `THIRD-PARTY.md`. El repositorio no incluye ningún logo: si quieres uno, pasa tu SVG/PNG en `meta.brand.logo`.

## Licencia

MIT (ver `LICENSE`) para este código. Los componentes de terceros tienen sus propias licencias: `THIRD-PARTY.md`.

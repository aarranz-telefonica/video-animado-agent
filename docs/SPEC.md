# Referencia del `spec.json`

El agente escribe un `spec.json` por vídeo. El motor lo combina con `transcripcion.json` (cuándo se dice cada palabra) y genera la animación.

```jsonc
{
  "meta":   { ... },     // idioma, estilo, marca, sonido
  "voice":  { ... },     // cómo se genera la voz
  "script": "texto…",    // el guion, UNA línea
  "scenes": [ ... ]      // hook → title? → steps → recap? → closing? → cta
}
```

## Regla de oro: `say` = la palabra que lo dispara

Todo lo que aparece o cambia lleva un campo `say` (a veces `sayL`, `openSay`, `endSay`…). Es una **palabra del guion**: el elemento entra justo cuando EMPIEZA esa palabra.

| Sintaxis | Significa |
|---|---|
| `"dataset"` | la primera vez que se dice «dataset» **después del inicio de la escena** |
| `"qué#2"` | la segunda vez |
| `"cinco pasos"` | la frase (empieza en «cinco») |
| `12.4` | segundos exactos (último recurso) |

- Las tildes y los signos no importan (`"vídeo"` = `"video"`).
- La búsqueda es **desde el inicio de la escena/paso**, y las escenas se resuelven en orden: la `say` de una escena se busca después de la anterior. Si una palabra aparece varias veces antes de lo que quieres, usa `#n` o una palabra única. Si el motor no la encuentra, te enseña las palabras que vienen después.
- Los números del guion van en letras («uno», «dos»); así la voz, la transcripción y los subtítulos coinciden.

## `meta`

| Campo | Valor | Por defecto |
|---|---|---|
| `slug` | nombre corto del vídeo | — |
| `lang` | `es`, `en`, `fr`, `it`, `pt`… (voz y whisper) | `es` |
| `style` | `azul-corporativo` · `oscuro-neon` · `claro` | `azul-corporativo` |
| `brand.name` | nombre de la marca (texto alternativo del logo) | — |
| `brand.logo` | ruta a un SVG/PNG (relativa al proyecto; en estilos oscuros usa una versión clara) o `null` | `null` |
| `brand.primary` | color principal `#rrggbb` | el del estilo |
| `logoY`, `logoWidth` | posición vertical (1540 = bajo la zona segura, 1780 = pegado al borde) y ancho del logo fijo | 1540, 230 |
| `music` | `true`, `false` o ruta a un mp3 | `true` |
| `sfx` | efectos de sonido | `true` |
| `highlight` | lista de palabras que van en recuadro de color en los subtítulos (si no, la más larga del grupo) | — |
| `captionsOnlyVersion` | `true` = no renderiza la versión sin subtítulos | `false` |

## `voice`

| Motor | Campos |
|---|---|
| `kokoro` (gratis, local) | `voice`: `em_alex`, `em_santa`, `ef_dora` (es) · `am_michael`, `af_heart` (en) · `ff_siwis` (fr) · `if_sara`, `im_nicola` (it) · `pf_dora`, `pm_alex` (pt) |
| `elevenlabs` | `voice_id`, `model` (opcional). Clave solo en la variable de entorno `ELEVENLABS_API_KEY` |
| `own` | `file`: tu grabación (mp3, m4a, wav…) leyendo exactamente `script` |

## Escenas

### `hook` — primeros 2 segundos (el robot entra corriendo)
- `kind: "chat-fail"` — un chat donde el agente falla: `title`, `user`, `bot`, `userSay`, `botSay`, `failSay` (aparece la ✖ roja y el robot se pone triste).
- `kind: "big-question"` — una pregunta grande: `icon` (Lucide), `text`, `failSay`.
- `kind: "stat"` — una cifra que cuenta: `stat: { value, prefix, suffix, label, say, endSay }`, `failSay`.
- `noFail: true` — sin ✖ ni cara triste (para ganchos neutros).

### `title` — presentación del producto
`say`, `kicker` («Te presentamos el»), `name` (recuadro de color), `name2` (segunda línea), `kickerSay`, `nameSay`, `name2Say`.

### `steps` — la columna vertebral (pasos, rondas, ranking, historia)
```jsonc
{ "type": "steps", "mapSay": "estos", "drawSay": "cinco", "label": "Paso", "numbering": "up",
  "items": [ { "say": "uno", "title": "PRD", "icon": "file-text",
               "card": { "icon": "file-text", "title": "PRD del agente", "say": "cierra", "blocks": [ … ] } } ] }
```
- `mapSay`: palabra en la que la cámara se aleja y enseña el camino con todos los pasos (opcional). `drawSay`: cuándo se dibuja el camino (por defecto `mapSay`).
- `numbering`: `"up"` (1, 2, 3) · `"down"` (3, 2, 1 → ranking) · `"none"` (cada marcador lleva el `icon` del paso → historia).
- `label`: «Paso», «Ronda», «Puesto»… (`""` = solo el número).
- Cada `item.say` es la palabra que arranca ese paso (normalmente «uno», «dos»…).
- `card.say`: cuándo se abre la tarjeta (por defecto, 0,45 s tras el paso).

### `recap` — los pasos se marcan como hechos (✔ verdes)
`say`, `checkSay`.

### `closing` — bueno frente a malo
`say`, `title`, `titleSay`, `good: { text, icon, say }`, `bad: { text, icon, say }` (se tacha en rojo), `travelLead` (segundos que se adelanta el viaje de cámara; 1.25).

### `cta` — llamada a la acción
`say`, `bubble` (frase en la tarjeta), `button` (texto del botón), `buttonSay`, `icon` (Lucide), `character`: `"avatar"` o `"robot"`, `avatar`: `{ skin, skinShadow, hair, beard (bool), beardColor, hairStyle ("short"|"long"|"none"), glasses (bool), shirt, eyes }` (colores `#rrggbb`).

## Bloques (dentro de `card.blocks`, se apilan de arriba abajo)

La tarjeta mide como máximo ~840 px de alto en total (el motor avisa si te pasas): **2 o 3 bloques**.

| `kind` | Qué es | Campos | Alto |
|---|---|---|---|
| `lines` | líneas "esqueleto" de documento y un sello | `count`, `say`, `stamp: { text, icon, say }` | 220 |
| `rows` | filas de texto (≤ ~28 letras) | `items: [{ text, tone ("good"/"bad"/"warn"), tag, tagTone, say }]`, `finalize: { say }` (todas pasan a verde ✔), `reorder: { say, order:[2,0,1], hit:{ say, index } }` (se reordenan y la importante da un golpe) | 114 por fila |
| `bars` | gráfica de barras que crece | `values: [{ v (0–1), tone }]`, `say` | 230 |
| `toggles` | interruptores con barra de nivel | `items: [{ label, say, level }]` | 104 por fila |
| `progress` | barra con porcentaje que sube | `say`, `endSay` | 160 |
| `terminal` | terminal que escribe un comando | `title`, `icon`, `command`, `openSay`, `say`, `spinEndSay` | 250 |
| `chat` | globos de conversación | `bubbles: [{ who ("user"/"bot"), text, say }]` | 108 por globo |
| `stat` | cifra grande que cuenta de 0 al valor que TÚ das | `value`, `prefix`, `suffix`, `label`, `say`, `endSay` | 310 |
| `duel` | dos columnas (novato / pro) | `left`, `right: { label, tone }`, `rows: [{ l, r, sayL, sayR }]` | 100 + 134 por fila |
| `beforeafter` | una caja que pasa de rojo a verde en su sitio | `before`, `after`, `beforeSay`, `say` | 260 |
| `chips` | dos fichas con icono | `items: [{ icon, text, color, say }]` | 290 |
| `moment` | icono grande + título + frase (ranking, historia) | `icon`, `title`, `text`, `color`, `say` | 530 (va solo) |

Los iconos son nombres de [Lucide](https://lucide.dev/icons) (`rocket`, `shield-check`, `trophy`…). Si el nombre no existe, el motor te sugiere parecidos.

## Qué hace el motor por ti

- Una sola cámara y un solo mundo: viajes con desenfoque, zoom-out al acabar cada bloque, paralaje del fondo, camino que se dibuja entre escenas.
- Personajes que respiran y parpadean; marcadores que se transforman en insignias; contadores y chats que escriben solos.
- Subtítulos arriba (2–3 palabras, tamaño adaptado), con la palabra clave en recuadro.
- Efectos de sonido automáticos (whoosh en cada viaje, pop al aparecer, clics, teclado, golpe en el clímax) en `sfx.json`.
- La duración del vídeo es la de la voz.

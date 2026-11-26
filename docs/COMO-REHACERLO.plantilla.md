# Cómo rehacer «{{TITULO}}»

Desde la raíz del repositorio (donde está `engine/`). Sustituye `{{CARPETA}}` si has movido el proyecto.

```bash
P="{{CARPETA}}"          # p. ej. ./videos/{{SLUG}}

# Cambiaste el guion o la voz → edita {{CARPETA}}/spec.json (campo "script") y repite desde aquí
node engine/cli.mjs voice      $P     # voz → assets/voz.wav
node engine/cli.mjs transcribe $P     # tiempos de cada palabra + comparación con el guion
node engine/cli.mjs build      $P     # genera index.html
node engine/cli.mjs mix        $P     # voz + efectos + música a −14 LUFS
node engine/cli.mjs build      $P     # (otra vez, para que use la mezcla)
node engine/cli.mjs check      $P     # 0 errores
node engine/cli.mjs render     $P     # video-FINAL.mp4 y video-SIN-SUBTITULOS.mp4
node engine/cli.mjs verify     $P     # duración, volumen y fotogramas negros
```

Solo la prueba de los primeros segundos: `node engine/cli.mjs test $P 8`.
Capturas de momentos concretos: `node engine/cli.mjs snap $P 1,10,20`.
Todo de golpe: `node engine/cli.mjs all $P`.

Si falla algo: `node engine/cli.mjs doctor` o `bash scripts/setup.sh`.

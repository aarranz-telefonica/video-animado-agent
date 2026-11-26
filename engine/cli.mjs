#!/usr/bin/env node
// Orquestador del pipeline. Uso:  node engine/cli.mjs <comando> <carpeta-del-proyecto> [opciones]
//   doctor | init | voice | transcribe | build | mix | test | check | render | verify | all
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(ENGINE);
const require = createRequire(import.meta.url);
const [cmd, projArg, ...rest] = process.argv.slice(2);
const proj = projArg ? path.resolve(projArg) : null;

// ---------- entorno: ffmpeg/ffprobe/python propios del repo ----------
function toolEnv() {
  const bin = path.join(ENGINE, ".bin");
  fs.mkdirSync(bin, { recursive: true });
  const link = (name, target) => {
    if (!target || !fs.existsSync(target)) return null;
    const dst = path.join(bin, name + (process.platform === "win32" ? ".exe" : ""));
    try { fs.rmSync(dst, { force: true }); fs.symlinkSync(target, dst); } catch { fs.copyFileSync(target, dst); fs.chmodSync(dst, 0o755); }
    return dst;
  };
  let ffmpeg = null, ffprobe = null;
  try { ffmpeg = link("ffmpeg", require("ffmpeg-static")); } catch {}
  try { ffprobe = link("ffprobe", require("@ffprobe-installer/ffprobe").path); } catch {}
  const venvPy = process.platform === "win32" ? path.join(ROOT, ".venv/Scripts/python.exe") : path.join(ROOT, ".venv/bin/python");
  return {
    ...process.env,
    PATH: `${bin}${path.delimiter}${process.env.PATH}`,
    ...(ffmpeg ? { HYPERFRAMES_FFMPEG_PATH: ffmpeg, FFMPEG_PATH: ffmpeg } : {}),
    ...(ffprobe ? { HYPERFRAMES_FFPROBE_PATH: ffprobe, FFPROBE_PATH: ffprobe } : {}),
    HYPERFRAMES_PYTHON: venvPy, PYTHON_VENV: venvPy,
  };
}
const env = toolEnv();
const PY = env.PYTHON_VENV;
const HF = ["node", path.join(ENGINE, "node_modules/hyperframes/bin/hyperframes.mjs")];
const run = (argv, opts = {}) => {
  const r = spawnSync(argv[0], argv.slice(1), { stdio: opts.capture ? ["inherit", "pipe", "pipe"] : "inherit", env, cwd: opts.cwd ?? proj ?? ROOT, encoding: "utf8" });
  if (r.status !== 0 && !opts.soft) { console.error(`\n✗ Falló: ${argv.slice(0, 4).join(" ")}`); process.exit(r.status ?? 1); }
  return r;
};
const need = () => { if (!proj || !fs.existsSync(path.join(proj, "spec.json"))) { console.error("Indica la carpeta del proyecto (con spec.json)."); process.exit(2); } return JSON.parse(fs.readFileSync(path.join(proj, "spec.json"), "utf8")); };
const say = (m) => console.log(`\n▶ ${m}`);

// ---------- comandos ----------
const commands = {
  doctor() {
    const ok = (b, label, fix = "") => console.log(`${b ? "✓" : "✗"} ${label}${b ? "" : "  → " + fix}`);
    const v = spawnSync("node", ["-v"], { encoding: "utf8" }).stdout.trim();
    ok(parseInt(v.slice(1)) >= 22, `Node ${v}`, "instala Node 22 o superior (https://nodejs.org)");
    ok(fs.existsSync(path.join(ENGINE, "node_modules/hyperframes")), "Dependencias del motor (npm)", "ejecuta scripts/setup.sh");
    ok(fs.existsSync(path.join(ENGINE, ".bin", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg")), "ffmpeg (incluido por npm)", "ejecuta scripts/setup.sh");
    ok(fs.existsSync(path.join(ENGINE, ".bin", process.platform === "win32" ? "ffprobe.exe" : "ffprobe")), "ffprobe (incluido por npm)", "ejecuta scripts/setup.sh");
    ok(fs.existsSync(PY), "Python del repo (.venv: voz y transcripción)", "ejecuta scripts/setup.sh");
    const py = spawnSync(PY, ["-c", "import kokoro_onnx, faster_whisper, soundfile, numpy"], { encoding: "utf8" });
    ok(py.status === 0, "kokoro-onnx, faster-whisper, soundfile, numpy", "ejecuta scripts/setup.sh");
    ok(fs.existsSync(path.join(ENGINE, "sfx/whoosh.mp3")), "Efectos y música (engine/sfx)", "ejecuta scripts/setup.sh (puedes seguir sin ellos)");
    run([...HF, "doctor"], { soft: true, cwd: ROOT });
  },
  init() {
    if (!proj) { console.error("Indica la carpeta: init <carpeta>"); process.exit(2); }
    fs.mkdirSync(path.join(proj, "assets"), { recursive: true });
    for (const f of ["hyperframes.json", "meta.json"]) if (!fs.existsSync(path.join(proj, f))) fs.copyFileSync(path.join(ENGINE, "templates", f), path.join(proj, f));
    console.log("Proyecto listo en", proj);
  },
  voice() {
    const spec = need(); const v = spec.voice ?? { engine: "kokoro", voice: "em_alex" };
    const lang = spec.meta?.lang ?? "es";
    fs.mkdirSync(path.join(proj, "assets"), { recursive: true });
    fs.writeFileSync(path.join(proj, "guion.txt"), (spec.script ?? "").trim() + "\n");
    const out = path.join(proj, "assets/voz.wav");
    if (v.engine === "own") {
      if (!v.file) { console.error("voice.file debe apuntar a tu grabación (mp3, m4a, wav…)"); process.exit(2); }
      say(`Convierto tu grabación (${v.file}) a WAV`);
      run(["ffmpeg", "-y", "-loglevel", "error", "-i", path.resolve(proj, v.file), "-ar", "24000", "-ac", "1", out]);
    } else if (v.engine === "elevenlabs") {
      say("Genero la voz con ElevenLabs (clave en ELEVENLABS_API_KEY)");
      const mp3 = path.join(proj, "assets/voz.mp3");
      run(["node", path.join(ENGINE, "lib/elevenlabs.mjs"), path.join(proj, "guion.txt"), mp3, v.voice_id ?? v.voice, v.model ?? "eleven_multilingual_v2"]);
      run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ar", "24000", "-ac", "1", out]);
    } else {
      say(`Genero la voz gratis en tu ordenador (Kokoro · ${v.voice ?? "em_alex"} · ${lang})`);
      run([...HF, "tts", "guion.txt", "--voice", v.voice ?? "em_alex", "--lang", lang, "-o", "assets/voz.wav"]);
    }
  },
  transcribe() {
    const spec = need(); say("Saco el momento exacto de cada palabra (whisper) y lo comparo con el guion");
    run([PY, path.join(ENGINE, "py/transcribir_voz.py"), proj, spec.meta?.lang ?? "es"]);
  },
  build() { need(); say("Genero la composición"); run(["node", path.join(ENGINE, "gen.mjs"), proj, ...rest]); },
  mix() { need(); say("Mezclo voz + efectos + música a −14 LUFS"); run([PY, path.join(ENGINE, "py/mezcla.py"), proj]); },
  check() {
    need(); say("hyperframes check");
    const r = run([...HF, "check", "--json"], { capture: true, soft: true });
    const s = r.stdout ?? ""; const d = JSON.parse(s.slice(s.indexOf("{")));
    const sec = (k) => d[k] && typeof d[k] === "object" ? d[k] : {};
    console.log(`errores: lint ${sec("lint").errorCount ?? 0} · ejecución ${sec("runtime").errorCount ?? 0} · layout ${sec("layout").errorCount ?? 0} · audio ${sec("audio").errorCount ?? 0}`);
    console.log(`avisos: lint ${sec("lint").warningCount ?? 0} · layout ${sec("layout").warningCount ?? 0} · craft ${sec("craft").warningCount ?? 0} (la mayoría son falsos positivos de cámara alejada)`);
    for (const k of ["lint", "runtime", "layout", "audio"]) for (const x of (sec(k).findings ?? []).filter((x) => x.severity === "error")) console.log(`  ✗ [${k}] ${x.code}: ${x.message}`);
    if (!d.ok) process.exit(1);
  },
  snap() { // capturas de momentos concretos: snap <proyecto> 1.5,8,20
    need(); const at = rest[0] ?? "1,10,20,30,40"; const out = path.join(proj, "snaps"); fs.rmSync(out, { recursive: true, force: true });
    run([...HF, "snapshot", "--at", at, "-o", "snaps", "--no-end"]); console.log(`Capturas en ${out} (mira contact-sheet.jpg)`);
  },
  test() {
    need(); const secs = rest[0] ?? "8"; say(`Prueba de los primeros ${secs} s`);
    run(["node", path.join(ENGINE, "gen.mjs"), proj, "--until", secs]);
    run([...HF, "render", "-o", "prueba.mp4"]);
    run(["node", path.join(ENGINE, "gen.mjs"), proj]);
    console.log(`\nPrueba en ${path.join(proj, "prueba.mp4")}`);
  },
  render() {
    const spec = need(); const only = rest[0];
    if (only !== "--solo-sin-subtitulos") { say("Render con subtítulos → video-FINAL.mp4"); run(["node", path.join(ENGINE, "gen.mjs"), proj]); run([...HF, "render", "-o", "video-FINAL.mp4"]); }
    if (spec.meta?.captionsOnlyVersion !== true && only !== "--solo-final") { say("Render sin subtítulos → video-SIN-SUBTITULOS.mp4"); run(["node", path.join(ENGINE, "gen.mjs"), proj, "--no-captions"]); run([...HF, "render", "-o", "video-SIN-SUBTITULOS.mp4"]); }
    run(["node", path.join(ENGINE, "gen.mjs"), proj]);
  },
  verify() {
    need(); const dur = (f) => parseFloat(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { env, encoding: "utf8" }).stdout);
    const voz = dur(path.join(proj, "assets/voz.wav"));
    for (const f of ["video-FINAL.mp4", "video-SIN-SUBTITULOS.mp4"]) {
      const p = path.join(proj, f); if (!fs.existsSync(p)) continue;
      const lu = spawnSync("ffmpeg", ["-hide_banner", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], { env, encoding: "utf8" }).stderr;
      const I = [...lu.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1];
      const bl = spawnSync("ffmpeg", ["-hide_banner", "-i", p, "-vf", "blackdetect=d=0.05:pix_th=0.10", "-an", "-f", "null", "-"], { env, encoding: "utf8" }).stderr.match(/black_start/g)?.length ?? 0;
      console.log(`${f}: ${dur(p).toFixed(2)} s (voz ${voz.toFixed(2)} s) · ${I} LUFS · bloques negros: ${bl}`);
    }
  },
  all() {
    need();
    commands.voice(); commands.transcribe(); commands.build(); commands.mix(); commands.check(); commands.render(); commands.verify();
  },
};
if (!commands[cmd]) { console.log("Comandos: " + Object.keys(commands).join(" | ")); process.exit(cmd ? 2 : 0); }
commands[cmd]();

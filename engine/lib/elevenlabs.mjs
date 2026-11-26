// Voz con ElevenLabs (opcional). La clave se lee SOLO de la variable de entorno ELEVENLABS_API_KEY.
// Uso: node lib/elevenlabs.mjs <guion.txt> <salida.mp3> <voice_id> [model]
import fs from "node:fs";
const [, , input, output, voiceId, model = "eleven_multilingual_v2"] = process.argv;
const key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error("Falta ELEVENLABS_API_KEY (export ELEVENLABS_API_KEY=...). No la pegues en el chat."); process.exit(2); }
const text = fs.readFileSync(input, "utf8").trim();
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
  body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
});
if (!r.ok) { console.error(`ElevenLabs respondió ${r.status}: ${(await r.text()).slice(0, 300)}`); process.exit(1); }
fs.writeFileSync(output, Buffer.from(await r.arrayBuffer()));
console.log("ElevenLabs OK →", output);

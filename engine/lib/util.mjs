import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ENGINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const norm = (s) => s.toLowerCase().normalize("NFC").replace(/[¿?¡!.,:;"“”()«»]/g, "");

const h2r = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = h2r(a), B = h2r(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

/** Icono Lucide en línea. Si no existe, avisa con una lista de parecidos. */
export function icon(name, size, color = "currentColor", sw = 2) {
  const dir = path.join(ENGINE, "node_modules/lucide-static/icons");
  const file = path.join(dir, `${name}.svg`);
  if (!fs.existsSync(file)) {
    const near = fs.readdirSync(dir).filter((f) => f.includes(name.split("-")[0])).slice(0, 8).map((f) => f.replace(".svg", ""));
    throw new Error(`Icono Lucide "${name}" no existe. Parecidos: ${near.join(", ") || "(ninguno)"}`);
  }
  const svg = fs.readFileSync(file, "utf8");
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

/** Busca cuándo EMPIEZA una palabra (o frase) en la voz.
 *  "palabra"  -> primera vez después de `from`;  "palabra#2" -> la segunda;  "dos palabras" -> frase.  Un número = segundos. */
export function makeResolver(words) {
  const idx = words.map((w) => ({ n: norm(w.w), s: w.s }));
  return function find(spec, from = 0) {
    if (typeof spec === "number") return spec;
    const [phrase, nth] = String(spec).split("#");
    const toks = phrase.trim().split(/\s+/).map(norm);
    let count = 0;
    for (let i = 0; i < idx.length; i++) {
      if (idx[i].s < from - 0.02) continue;
      if (toks.every((t, k) => idx[i + k]?.n === t) && ++count === (nth ? parseInt(nth) : 1)) return idx[i].s;
    }
    const near = idx.filter((x) => x.s >= from - 0.02).slice(0, 14).map((x) => x.n).join(" ");
    throw new Error(`No encuentro «${spec}» en la voz a partir de ${from.toFixed(2)} s. Palabras que vienen después: ${near} …`);
  };
}

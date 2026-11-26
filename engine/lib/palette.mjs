import { mix } from "./util.mjs";

export const STYLES = {
  "azul-corporativo": { ground: "#050B2E", primary: "#0066FF", ink: "#FFFFFF", cardInk: "#002E73", good: "#1FBE72", bad: "#F0464E", warn: "#FFB020", slate: "#5B6B8C", grid: "rgba(128,179,255,0.10)", dark: true },
  "oscuro-neon":      { ground: "#07070F", primary: "#7C3AED", ink: "#FFFFFF", cardInk: "#1E1146", good: "#22E3A1", bad: "#FF4D6D", warn: "#FFC145", slate: "#5C5C7A", grid: "rgba(167,139,250,0.10)", dark: true },
  "claro":            { ground: "#EEF3FF", primary: "#0066FF", ink: "#0B1B4D", cardInk: "#0B1B4D", good: "#18A864", bad: "#E5484D", warn: "#F5A524", slate: "#6B7A99", grid: "rgba(0,60,200,0.08)", dark: false },
};

/** Paleta final a partir de un estilo (+ color de marca opcional). */
export function palette(styleName = "azul-corporativo", primary) {
  const base = STYLES[styleName] ?? STYLES["azul-corporativo"];
  const p = primary || base.primary;
  return {
    ...base,
    primary: p, blue: p,
    blue70: mix(p, "#000000", 0.2),
    blue80: base.cardInk ?? mix(p, "#000000", 0.55),
    blue10: mix(p, "#ffffff", 0.9),
    blue20: mix(p, "#ffffff", 0.7),
    blue30: mix(p, "#ffffff", 0.5),
    glow: mix(p, "#000000", 0.2),
  };
}

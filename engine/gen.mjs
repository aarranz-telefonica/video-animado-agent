#!/usr/bin/env node
// Motor: spec.json + transcripcion.json (tiempos de la voz)  ->  index.html (composición de HyperFrames)
// Uso:  node gen.mjs <carpeta-del-proyecto> [--until 8] [--no-captions]
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { ENGINE, norm, icon, makeResolver } from "./lib/util.mjs";
import { palette } from "./lib/palette.mjs";
import { robot, person, avatar } from "./lib/characters.mjs";
import { buildBlocks } from "./lib/blocks.mjs";
import { css } from "./lib/css.mjs";

process.env.PATH = `${path.join(ENGINE, ".bin")}${path.delimiter}${process.env.PATH}`; // ffprobe propio del repo
const args = process.argv.slice(2);
const UNTIL = args.includes("--until") ? parseFloat(args[args.indexOf("--until") + 1]) : null;
const NOCAPS = args.includes("--no-captions");
const proj = path.resolve(args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1] === "--until")) ?? ".");
const read = (f) => fs.readFileSync(path.join(proj, f), "utf8");
const warnings = [];
const warn = (m) => warnings.push(m);

// ---------- entradas ----------
const spec = JSON.parse(read("spec.json"));
const words = JSON.parse(read("transcripcion.json"));
const scriptText = (spec.script ?? (fs.existsSync(path.join(proj, "guion.txt")) ? read("guion.txt") : "")).trim();
{ // los subtítulos usan la ortografía del guion; los tiempos, los de la voz
  const toks = scriptText.split(/\s+/).filter(Boolean);
  if (toks.length === words.length) words.forEach((w, i) => (w.w = toks[i]));
  else warn(`El guion tiene ${toks.length} palabras y la voz ${words.length}: los subtítulos usan el texto de whisper. Revisa la transcripción.`);
}
const find = makeResolver(words);
const meta = spec.meta ?? {};
const lang = meta.lang ?? "es";
const C = palette(meta.style, meta.brand?.primary);
const f = (x) => (+x).toFixed(3);
const voiceFile = path.join(proj, "assets/voz.wav");
const VOICE_LEN = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${voiceFile}"`).toString());
const DUR = UNTIL ?? Math.ceil(VOICE_LEN * 30) / 30; // el vídeo dura lo que la voz

// ---------- mundo ----------
const GAP = 1500, STAGE_H = 1040, ANCHOR = { x: 540, y: 980 };
const scenes = spec.scenes ?? [];
const stationKeys = [];
for (const sc of scenes) {
  if (sc.type === "steps") sc.items.forEach((_, i) => stationKeys.push(`step${i}`));
  else if (["hook", "title", "closing", "cta"].includes(sc.type)) stationKeys.push(sc.type);
}
const CYk = (k) => 1000 + GAP * stationKeys.indexOf(k);
const WORLD_H = 1000 + GAP * stationKeys.length + 900;
const camState = (cy, s) => ({ x: ANCHOR.x - 540 * s, y: ANCHOR.y - cy * s, scale: s });

let html = "", js = "", tailSvg = "", capsHtml = "";
const SFX = [], cam = [];
const add = (h) => (html += h + "\n");
const tw = (s) => (js += s + "\n");
const sfx = (t, kind, vol = 1, dur = 0) => SFX.push({ t: +t.toFixed(3), kind, vol, dur });
const typed = (id, text) => `<span id="${id}" class="typed">${[...text].map((ch) => `<span class="c">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</span>`;
const stage = (key, inner) => `<div class="st" id="st-${key}" style="top:${CYk(key) - STAGE_H / 2}px">${inner}</div>`;
const camGo = (t, cy, s, d, blur = 0) => cam.push({ t, cy, s, d, blur });
const sceneCommon = (t0) => ({ C, f, tw, sfx, warn, icon, typed, DUR, find, ap: (say, def) => (say != null ? find(say, t0) : def) });

// ---------- logo fijo ----------
let logoHtml = "";
{
  const b = meta.brand ?? {};
  const logo = b.logo === undefined ? null : b.logo;
  const src = logo || null; // ruta a un SVG/PNG del proyecto
  if (src) {
    logoHtml = `<img id="logofijo" class="clip" src="${src}" data-start="0" data-duration="${f(DUR)}" data-track-index="2" style="position:absolute;left:56px;top:${meta.logoY ?? 1540}px;width:${meta.logoWidth ?? 230}px;z-index:20" alt="${b.name ?? "logo"}">`;
  }
}

// ---------- escenas ----------
let cursor = 0;
const layout = { steps: [], N: 0, label: "", numbering: "up", first: null, last: null };
const departures = [], arrivals = [];
let prevStation = null; // {key,t}

const travelTo = (key, tStart, d = 0.85, blur = 8) => { camGo(tStart, CYk(key), 1.0, d, blur); };

for (const sc of scenes) {
  // ============ GANCHO ============
  if (sc.type === "hook") {
    const t0 = 0, k = "hook", cy = CYk(k);
    const kind = sc.kind ?? "chat-fail";
    const ts = sceneCommon(t0);
    let inner = "";
    if (kind === "chat-fail") {
      inner = `
  <div id="hk" class="card" style="left:60px;top:70px;width:960px;height:530px;opacity:0">
    <div class="phead" style="font-size:50px">${icon("bot", 64, "#fff")}<span>${sc.title ?? "Tu agente"}</span></div>
    <div id="hu" class="bub" style="right:34px;top:170px;background:${C.blue10};color:${C.blue80}">${typed("hutx", sc.user)}</div>
    <div id="hb" class="bub" style="left:34px;top:335px;background:#fff;color:${C.blue80};border:6px solid ${C.blue20}">${typed("hbtx", sc.bot)}
      <span id="hx" style="position:absolute;right:-26px;top:-34px;opacity:0">${icon("circle-x", 84, C.bad, 2.4)}</span></div>
  </div>`;
    } else if (kind === "big-question") {
      inner = `
  <div id="hk" class="card" style="left:60px;top:70px;width:960px;height:530px;opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;text-align:center;padding:30px">
    <div id="hi">${icon(sc.icon ?? "circle-help", 150, C.primary, 2.2)}</div>
    <div style="font-size:${sc.text.length > 40 ? 64 : 78}px;font-weight:900;line-height:1.05;color:${C.blue80}">${sc.text}</div>
    <span id="hx" style="position:absolute;right:30px;top:20px;opacity:0">${icon("circle-x", 84, C.bad, 2.4)}</span>
  </div>`;
    } else if (kind === "stat") {
      inner = `<div id="hk" class="card" style="left:60px;top:70px;width:960px;height:530px;opacity:0"><div style="position:absolute;inset:0;padding:20px 0">__STAT__</div>
        <span id="hx" style="position:absolute;right:30px;top:20px;opacity:0">${icon("triangle-alert", 84, C.warn, 2.4)}</span></div>`;
    } else throw new Error(`Gancho «${kind}» desconocido (chat-fail | big-question | stat)`);
    inner += `\n  <div id="rb" style="position:absolute;left:390px;top:610px;width:300px;height:450px">${robot("rb", C)}</div>`;
    if (kind === "stat") {
      // reutiliza el bloque stat dentro de la tarjeta del gancho
      const { BLOCKS } = await import("./lib/blocks.mjs");
      const r = BLOCKS.stat(sc.stat, { ...ts, id: "hs", y: 90, panelT: 0.2, ap: (say, def) => (say != null ? find(say, 0) : def) });
      inner = inner.replace("__STAT__", r.html.replace(/left:30px/, "left:60px"));
    }
    add(stage(k, inner));
    const tFail = find(sc.failSay ?? sc.userSay ?? sc.say ?? 1, 0);
    tw(`gsap.set("#rb", { x: -470 });`);
    tw(`tl.to("#rb",{x:0,duration:0.95,ease:"power2.out"},0);`);
    tw(`tl.fromTo("#rb-legL",{rotation:-38,svgOrigin:"117 290"},{rotation:38,svgOrigin:"117 290",duration:0.1,ease:"none",yoyo:true,repeat:9},0);`);
    tw(`tl.fromTo("#rb-legR",{rotation:38,svgOrigin:"183 290"},{rotation:-38,svgOrigin:"183 290",duration:0.1,ease:"none",yoyo:true,repeat:9},0);`);
    tw(`tl.fromTo("#rb-armL",{rotation:42,svgOrigin:"55 165"},{rotation:-42,svgOrigin:"55 165",duration:0.1,ease:"none",yoyo:true,repeat:9},0);`);
    tw(`tl.fromTo("#rb-armR",{rotation:-42,svgOrigin:"245 165"},{rotation:42,svgOrigin:"245 165",duration:0.1,ease:"none",yoyo:true,repeat:9},0);`);
    tw(`tl.fromTo("#rb-body",{y:0},{y:-14,duration:0.1,ease:"sine.inOut",yoyo:true,repeat:9},0);`);
    tw(`tl.to("#rb-legL,#rb-legR,#rb-armL,#rb-armR",{rotation:0,duration:0.2,ease:"power2.out"},1.0);`);
    tw(`tl.fromTo("#rb-body",{scaleY:1,svgOrigin:"150 400"},{scaleY:1.025,svgOrigin:"150 400",duration:0.9,ease:"sine.inOut",yoyo:true,repeat:${Math.ceil(DUR / 0.9)}},1.2);`);
    [1.4, 2.9, 4.6].forEach((t) => tw(`tl.fromTo("#rb-eyes",{scaleY:1,svgOrigin:"150 62"},{scaleY:0.1,svgOrigin:"150 62",duration:0.07,yoyo:true,repeat:1,immediateRender:false},${t});`));
    tw(`tl.fromTo("#rb-ant",{scale:1,svgOrigin:"150 -18"},{scale:1.35,svgOrigin:"150 -18",duration:0.4,yoyo:true,repeat:6,ease:"sine.inOut"},0.5);`);
    tw(`pop("#hk",0,0.45,{scale:0.8,opacity:1,y:40});`);
    if (kind === "chat-fail") {
      const tu = find(sc.userSay ?? sc.user.split(/\s+/)[0], 0), tb = find(sc.botSay ?? sc.bot.split(/\s+/)[0], 0);
      const dtU = Math.min(0.06, Math.max(0.02, (tb - tu - 0.2) / sc.user.length)), dtB = Math.min(0.06, Math.max(0.02, (tFail - tb - 0.15) / sc.bot.length));
      tw(`typeIn("#hutx",${f(tu)},${dtU.toFixed(3)});`); tw(`typeIn("#hbtx",${f(tb)},${dtB.toFixed(3)});`);
      sfx(tu, "key", 0.6, sc.user.length * dtU); sfx(tb, "key", 0.6, sc.bot.length * dtB);
      tw(`tl.to("#hb",{borderColor:"${C.bad}",color:"${C.bad}",duration:0.25},${f(tFail)});`);
    }
    if (!sc.noFail) {
    tw(`tl.fromTo("#hx",{scale:0,opacity:0,rotation:-40},{scale:1,opacity:1,rotation:0,duration:0.4,ease:"back.out(2.5)"},${f(tFail)});`);
    tw(`tl.to("#rb-mouthOk",{opacity:0,duration:0.15},${f(tFail)}).to("#rb-mouthBad",{opacity:1,duration:0.15},${f(tFail)});`);
    tw(`tl.fromTo("#rb-head",{rotation:-9,svgOrigin:"150 125"},{rotation:9,svgOrigin:"150 125",duration:0.14,yoyo:true,repeat:5,ease:"sine.inOut",immediateRender:false},${f(tFail + 0.1)});`);
    tw(`tl.fromTo("#hk",{x:-14},{x:14,duration:0.06,yoyo:true,repeat:5,ease:"none",immediateRender:false},${f(tFail)});`);
    tw(`tl.to("#hk",{x:0,duration:0.05},${f(tFail + 0.4)});`);
    tw(`tl.to("#rb-head",{rotation:0,duration:0.2},${f(tFail + 0.75)});`);
    sfx(tFail, "err");
    }
    sfx(0, "hit", 0.7); sfx(0.05, "pop", 0.6);
    camGo(0, cy, 1.12, 0.01); camGo(0, cy, 1.0, 0.6);
    prevStation = { key: k, t: 0 };
    cursor = 0.1;
  }

  // ============ TÍTULO ============
  else if (sc.type === "title") {
    const t0 = find(sc.say, cursor), k = "title";
    const tk = find(sc.kickerSay ?? sc.say, t0), tn = find(sc.nameSay ?? sc.name, t0), tn2 = sc.name2 ? find(sc.name2Say ?? sc.name2.split(/\s+/).pop(), tn) : tn;
    add(stage(k, `
  <div id="tt1" class="ttl" style="left:0;top:40px;width:1080px;font-size:66px;font-weight:700;color:${C.blue20};opacity:0">${sc.kicker ?? ""}</div>
  <div id="tt2" class="ttl" style="left:0;top:130px;width:1080px;opacity:0"><span class="hl">${sc.name}</span></div>
  ${sc.name2 ? `<div id="tt3" class="ttl" style="left:0;top:300px;width:1080px;opacity:0"><span style="color:${C.ink}">${sc.name2}</span></div>` : ""}
  <div id="rt" style="position:absolute;left:390px;top:520px;width:300px;height:450px;opacity:0">${robot("rt", C)}</div>
  <div id="tcheck" style="position:absolute;left:640px;top:640px;opacity:0">${icon("circle-check", 150, C.good, 2.4)}</div>`));
    const tR = sc.name2 ? tn2 : tn + 0.3;
    tw(`tl.fromTo("#tt1",{opacity:0,y:30},{opacity:1,y:0,duration:0.4,ease:"power3.out"},${f(tk)});`);
    tw(`tl.fromTo("#tt2",{opacity:0,scale:0.5},{opacity:1,scale:1,duration:0.45,ease:"back.out(1.8)"},${f(tn)});`);
    if (sc.name2) tw(`tl.fromTo("#tt3",{opacity:0,scale:0.5},{opacity:1,scale:1,duration:0.45,ease:"back.out(1.8)"},${f(tn2)});`);
    tw(`tl.fromTo("#rt",{opacity:0,y:120},{opacity:1,y:0,duration:0.5,ease:"back.out(1.6)"},${f(tR)});`);
    tw(`tl.fromTo("#tcheck",{opacity:0,scale:0},{opacity:1,scale:1,duration:0.4,ease:"back.out(3)"},${f(tR + 0.35)});`);
    tw(`tl.fromTo("#rt-armR",{rotation:0,svgOrigin:"245 165"},{rotation:-150,svgOrigin:"245 165",duration:0.2,ease:"power2.out"},${f(tR)});`);
    tw(`tl.fromTo("#rt-armR",{rotation:-150},{rotation:-110,duration:0.18,yoyo:true,repeat:7,ease:"sine.inOut",immediateRender:false},${f(tR + 0.2)});`);
    tw(`tl.fromTo("#rt-body",{scaleY:1,svgOrigin:"150 400"},{scaleY:1.025,svgOrigin:"150 400",duration:0.9,ease:"sine.inOut",yoyo:true,repeat:${Math.ceil(DUR / 0.9)}},${f(tk)});`);
    [tk, tn, tR].forEach((t) => sfx(t, "pop", 0.8));
    travelTo(k, t0 - 0.3, 0.8);
    prevStation = { key: k, t: t0 };
    cursor = t0;
  }

  // ============ PASOS (la columna vertebral: 3-5 pasos, ranking, duelos, historia…) ============
  else if (sc.type === "steps") {
    const N = sc.items.length;
    layout.N = N; layout.label = sc.label ?? (lang === "en" ? "Step" : "Paso"); layout.numbering = sc.numbering ?? "up";
    const tMap = sc.mapSay ? find(sc.mapSay, cursor) : null;
    let prev = tMap ?? cursor;
    const times = sc.items.map((it) => (prev = find(it.say, prev)));
    layout.steps = times;
    layout.first = tMap != null ? (sc.drawSay ? find(sc.drawSay, tMap) : tMap) : times[0] - 0.5;
    // marcadores + camino se dibujan más abajo (necesitan todas las estaciones)
    sc.items.forEach((it, i) => {
      const k = `step${i}`, t = times[i], cy = CYk(k);
      const num = layout.numbering === "up" ? i + 1 : layout.numbering === "down" ? N - i : null;
      const label = num == null ? it.title : `${layout.label ? layout.label + " " : ""}${num}${it.title ? " · " + it.title : ""}`;
      const tPanel = it.card?.say != null ? find(it.card.say, t) : t + 0.45;
      const common = { ...sceneCommon(t), panelT: tPanel, p: `s${i}` };
      const body = buildBlocks(it.card?.blocks ?? [], common);
      const H = Math.max(200, body.height);
      if (H > 840) warn(`El paso ${i + 1} («${it.title}») es demasiado alto (${H} px > 840): quita un bloque o acórtalo.`);
      add(stage(k, `
  <div id="t${i}" class="title" style="left:210px;top:46px;opacity:0">${label}</div>
  <div id="pn${i}" class="card" style="left:90px;top:200px;width:900px;height:${H}px;opacity:0">
    <div class="phead">${icon(it.card?.icon ?? "layout-list", 60, "#fff")}<span>${it.card?.title ?? it.title ?? ""}</span></div>
    ${body.html}
  </div>`));
      html += `<div class="marker" id="mk${i}" style="left:${540 - 260}px;top:${cy - 260}px"><span>${num != null ? num : icon(it.icon ?? "star", 300, "#fff", 2.4)}</span><div class="mkic" id="mkic${i}">${icon("check", 330, "#fff", 3.2)}</div></div>\n`;
      tw(`tl.to("#mk${i}",{x:-430,y:-380,scale:0.25,duration:0.55,ease:"power3.inOut"},${f(t)});`);
      tw(`pop("#t${i}",${f(t)},0.45,{scale:0.8,opacity:0,x:-40});`); sfx(t, "pop");
      tw(`pop("#pn${i}",${f(tPanel)},0.5,{scale:0.8,opacity:0,y:80});`); sfx(tPanel, "pop");
      tw(`tl.fromTo("#pn${i}",{rotation:-0.6},{rotation:0.6,duration:1.6,ease:"sine.inOut",yoyo:true,repeat:${Math.ceil(DUR / 1.6)},immediateRender:false},${f(tPanel + 0.5)});`);
    });
    // cámara
    const OVs = Math.min(0.26, 1040 / ((N - 1) * GAP + 600));
    layout.ov = { cy: (CYk("step0") + CYk(`step${N - 1}`)) / 2, s: OVs };
    if (tMap != null && prevStation) {
      camGo(tMap - 0.1, layout.ov.cy, OVs, 0.7, 7);
      sfx(tMap, "pop", 0.6);
      sc.items.forEach((_, i) => sfx(tMap + 0.06 + i * 0.14, "pop", 0.6));
      camGo(times[0] - 0.3, CYk("step0"), 1.0, 0.8, 8);
    } else camGo(times[0] - 0.45, CYk("step0"), 1.0, 0.85, 8);
    times.forEach((t, i) => {
      arrivals.push(t + 0.6);
      if (i < N - 1) {
        const nx = times[i + 1];
        if (nx - t > 2.2) camGo(nx - 0.95, CYk(`step${i}`), 0.82, 0.5);
        camGo(nx - 0.45, CYk(`step${i + 1}`), 1.0, 0.85, 8);
        departures.push(nx - 0.5);
      }
    });
    prevStation = { key: `step${N - 1}`, t: times[N - 1] };
    cursor = times[N - 1];
  }

  // ============ RESUMEN: los pasos se marcan como hechos ============
  else if (sc.type === "recap") {
    const t0 = find(sc.say, cursor), tc = find(sc.checkSay ?? sc.say, t0), N = layout.N;
    for (let i = 0; i < N; i++) {
      const t = tc + i * 0.14;
      tw(`tl.to("#mk${i}",{backgroundColor:"${C.good}",boxShadow:"0 0 120px ${C.good}",duration:0.3},${f(t)});`);
      tw(`tl.to("#mk${i} span",{opacity:0,duration:0.15},${f(t)});`);
      tw(`tl.fromTo("#mkic${i}",{opacity:0,scale:0.3},{opacity:1,scale:1,duration:0.35,ease:"back.out(3)"},${f(t + 0.1)});`);
      sfx(t, "ding", 0.5);
    }
    camGo(t0 - 0.1, layout.ov.cy, layout.ov.s, 0.9, 7);
    departures.push(t0 - 0.2);
    arrivals.push(tc + 1.2);
    cursor = t0;
  }

  // ============ CIERRE: bueno vs malo ============
  else if (sc.type === "closing") {
    const t0 = find(sc.say, cursor), k = "closing", g = sc.good, b = sc.bad;
    const tT = find(sc.titleSay ?? sc.say, t0), tg = find(g.say, t0), tb = find(b.say, t0);
    add(stage(k, `
  <div id="clT" class="ttl" style="left:0;top:20px;width:1080px;font-size:104px;opacity:0">${sc.title ?? ""}</div>
  <div id="rp" style="position:absolute;left:390px;top:170px;width:300px;height:450px;opacity:0">${robot("rp", C)}</div>
  <div id="cf" class="circ" style="left:110px;top:680px;background:${C.good};opacity:0">${icon(g.icon ?? "shield-check", 150, "#fff", 2.2)}<div class="cap2">${g.text}</div></div>
  <div id="sr" class="circ" style="left:630px;top:680px;background:${C.slate};opacity:0">${icon(b.icon ?? "clover", 150, "#fff", 2.2)}
    <span id="srx" style="position:absolute;left:30px;top:30px;opacity:0">${icon("x", 240, C.bad, 3.2)}</span><div class="cap2">${b.text}</div></div>`));
    tw(`tl.fromTo("#clT",{opacity:0,scale:0.6},{opacity:1,scale:1,duration:0.5,ease:"back.out(1.8)"},${f(tT)});`); sfx(tT, "pop");
    tw(`tl.fromTo("#rp",{opacity:0,y:150},{opacity:1,y:0,duration:0.6,ease:"back.out(1.5)"},${f(t0 + 0.1)});`); sfx(t0 + 0.1, "pop");
    tw(`tl.fromTo("#rp-armR",{rotation:0,svgOrigin:"245 165"},{rotation:-160,svgOrigin:"245 165",duration:0.3,ease:"power2.out"},${f(tT)});`);
    tw(`tl.fromTo("#rp-armR",{rotation:-160},{rotation:-120,duration:0.2,yoyo:true,repeat:9,ease:"sine.inOut",immediateRender:false},${f(tT + 0.3)});`);
    tw(`tl.fromTo("#rp-body",{scaleY:1,svgOrigin:"150 400"},{scaleY:1.025,svgOrigin:"150 400",duration:0.9,ease:"sine.inOut",yoyo:true,repeat:${Math.ceil(DUR / 0.9)}},${f(t0)});`);
    tw(`tl.fromTo("#cf",{opacity:0,scale:0.4,y:60},{opacity:1,scale:1,y:0,duration:0.5,ease:"back.out(1.7)"},${f(tg)});`); sfx(tg, "pop");
    tw(`tl.fromTo("#sr",{opacity:0,scale:0.4,y:60},{opacity:1,scale:1,y:0,duration:0.5,ease:"back.out(1.7)"},${f(tb - 0.45)});`); sfx(tb - 0.45, "pop");
    tw(`tl.fromTo("#srx",{opacity:0,scale:3},{opacity:1,scale:1,duration:0.3,ease:"power4.in"},${f(tb)});`); sfx(tb, "hit", 0.6);
    tw(`tl.to("#sr",{opacity:0.45,duration:0.3},${f(tb + 0.3)});`);
    const lead = sc.travelLead ?? 1.25;
    camGo(t0 - lead, CYk(k), 1.0, 0.95, 8);
    tailSvg += `\nTAIL:${prevStation?.key ?? ""}>${k}@${f(t0 - lead)}`;
    prevStation = { key: k, t: t0 };
    cursor = t0;
  }

  // ============ LLAMADA A LA ACCIÓN ============
  else if (sc.type === "cta") {
    const t0 = find(sc.say, cursor), k = "cta", tb = find(sc.buttonSay ?? sc.button.split(/\s+/)[0], t0);
    const tEnd = VOICE_LEN;
    const who = sc.character ?? (sc.avatar ? "avatar" : "robot");
    const charHtml = who === "avatar"
      ? `<div id="av" style="position:absolute;left:290px;top:210px;width:500px;height:560px;opacity:0">${avatar("av", C, sc.avatar ?? {})}</div>`
      : `<div id="av" style="position:absolute;left:390px;top:260px;width:300px;height:450px;opacity:0">${robot("av", C)}</div>`;
    add(stage(k, `
  <div id="cb" class="card" style="left:90px;top:0;width:900px;height:200px;opacity:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:62px;font-weight:900;line-height:1.1;color:${C.blue80};padding:0 40px">${sc.bubble}</div>
  ${charHtml}
  <div id="btn" class="cta" style="left:90px;top:810px;opacity:0">${icon(sc.icon ?? "phone", 84, "#fff", 2.6)}<span>${sc.button}</span></div>`));
    tw(`tl.fromTo("#cb",{opacity:0,scale:0.7,y:40},{opacity:1,scale:1,y:0,duration:0.5,ease:"back.out(1.7)"},${f(t0)});`); sfx(t0, "pop");
    tw(`tl.fromTo("#av",{opacity:0,scale:0.6,y:80},{opacity:1,scale:1,y:0,duration:0.6,ease:"back.out(1.6)"},${f(t0 - 0.4)});`); sfx(t0 - 0.4, "pop");
    if (who === "avatar") {
      tw(`tl.fromTo("#av-armR",{rotation:0,svgOrigin:"391 430"},{rotation:32,svgOrigin:"391 430",duration:0.3,yoyo:true,repeat:${Math.max(1, Math.floor((tEnd - t0) / 0.3))},ease:"sine.inOut"},${f(t0 + 0.2)});`);
      tw(`tl.fromTo("#av-mouth",{scaleY:1,svgOrigin:"250 332"},{scaleY:0.35,svgOrigin:"250 332",duration:0.14,yoyo:true,repeat:${Math.max(1, Math.floor((tEnd + 0.4 - t0) / 0.14))},ease:"sine.inOut"},${f(t0)});`);
      tw(`tl.fromTo("#av-body",{y:0},{y:-8,duration:1.0,yoyo:true,repeat:${Math.ceil((tEnd - t0) / 1.0)},ease:"sine.inOut"},${f(t0)});`);
      [t0 + 0.9, tb + 0.2].forEach((t) => tw(`tl.fromTo("#av-eyes",{scaleY:1,svgOrigin:"250 247"},{scaleY:0.1,svgOrigin:"250 247",duration:0.07,yoyo:true,repeat:1,immediateRender:false},${f(t)});`));
    } else {
      tw(`tl.fromTo("#av-armR",{rotation:0,svgOrigin:"245 165"},{rotation:-150,svgOrigin:"245 165",duration:0.2,ease:"power2.out"},${f(t0)});`);
      tw(`tl.fromTo("#av-armR",{rotation:-150},{rotation:-110,duration:0.18,yoyo:true,repeat:${Math.max(1, Math.floor((tEnd - t0) / 0.18))},ease:"sine.inOut",immediateRender:false},${f(t0 + 0.2)});`);
    }
    tw(`tl.fromTo("#btn",{opacity:0,scale:0.5,y:60},{opacity:1,scale:1,y:0,duration:0.5,ease:"back.out(2)"},${f(tb)});`); sfx(tb, "pop");
    tw(`tl.fromTo("#btn",{scale:1},{scale:1.05,duration:0.45,yoyo:true,repeat:${Math.max(1, Math.floor((tEnd - tb) / 0.45))},ease:"sine.inOut",immediateRender:false},${f(tb + 0.5)});`);
    sfx(tEnd - 0.5, "click");
    camGo(t0 - 0.45, CYk(k), 1.0, 0.85, 8);
    tailSvg += `\nTAIL:${prevStation?.key ?? ""}>${k}@${f(t0 - 0.45)}`;
    prevStation = { key: k, t: t0 };
    cursor = t0;
  } else throw new Error(`Tipo de escena desconocido: «${sc.type}» (hook | title | steps | recap | closing | cta)`);
}

// ---------- camino entre estaciones ----------
const wave = (y0, y1, i) => { const s = i % 2 === 0 ? 1 : -1; return `C${540 + 430 * s},${y0 + GAP * 0.35} ${540 - 430 * s},${y1 - GAP * 0.35} 540,${y1}`; };
let pathSvg = "";
{
  const N = layout.N;
  if (N) {
    const startKey = stationKeys[stationKeys.indexOf("step0") - 1] ?? "step0";
    const keys = [startKey, ...Array.from({ length: N }, (_, i) => `step${i}`)].filter((v, i, a) => a.indexOf(v) === i);
    let d = `M540,${CYk(keys[0])}`;
    for (let i = 0; i < keys.length - 1; i++) d += ` ${wave(CYk(keys[i]), CYk(keys[i + 1]), i)}`;
    if (keys.length > 1) {
      const tDraw = layout.first;
      pathSvg += `<g id="pathg"><path id="path2" d="${d}" pathLength="1" fill="none" stroke="${C.primary}" stroke-opacity="0.35" stroke-width="46" stroke-linecap="butt" stroke-dasharray="1" stroke-dashoffset="1"/>
        <path id="path" d="${d}" pathLength="1" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="butt" stroke-dasharray="1" stroke-dashoffset="1"/></g>`;
      tw(`tl.fromTo("#path",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.95,ease:"power2.inOut"},${f(tDraw)});`);
      tw(`tl.fromTo("#path2",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.95,ease:"power2.inOut"},${f(tDraw)});`);
      arrivals.forEach((t) => tw(`tl.to("#pathg",{opacity:0.16,duration:0.5},${f(t)});`));
      departures.forEach((t) => tw(`tl.to("#pathg",{opacity:1,duration:0.3},${f(t)});`));
    }
    // marcadores: pop al aparecer el mapa
    for (let i = 0; i < N; i++) {
      const tm = layout.first + 0.06 + i * 0.14;
      tw(`tl.fromTo("#mk${i}",{scale:0,opacity:0},{scale:1,opacity:1,duration:0.4,ease:"back.out(2)"},${f(tm)});`);
      tw(`tl.fromTo("#mk${i} span",{y:-6},{y:6,duration:1.1,ease:"sine.inOut",yoyo:true,repeat:${Math.ceil(DUR / 1.1)}},${f(i * 0.13)});`);
    }
  }
  const tails = [...tailSvg.matchAll(/TAIL:([^>]*)>(\w+)@([\d.]+)/g)].filter((m) => m[1]);
  let g = "";
  tails.forEach((m, i) => {
    const dd = `M540,${CYk(m[1])} ${wave(CYk(m[1]), CYk(m[2]), stationKeys.indexOf(m[1]))}`;
    g += `<path id="tl${i}b" d="${dd}" pathLength="1" fill="none" stroke="${C.primary}" stroke-opacity="0.35" stroke-width="46" stroke-dasharray="1" stroke-dashoffset="1"/><path id="tl${i}" d="${dd}" pathLength="1" fill="none" stroke="#fff" stroke-width="14" stroke-dasharray="1" stroke-dashoffset="1"/>`;
    tw(`tl.fromTo("#tl${i}",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.9,ease:"power2.inOut"},${f(+m[3])});`);
    tw(`tl.fromTo("#tl${i}b",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.9,ease:"power2.inOut"},${f(+m[3])});`);
    tw(`tl.to("#tl${i}",{opacity:0.16,duration:0.5},${f(+m[3] + 1.6)});tl.to("#tl${i}b",{opacity:0.16,duration:0.5},${f(+m[3] + 1.6)});`);
  });
  pathSvg += `<g id="pathtg">${g}</g>`;
}

// ---------- cámara: de la lista de movimientos a tweens ----------
const first = cam[0];
const st0 = camState(first.cy, first.s);
const camJs = [`gsap.set(W, { transformOrigin: "0 0", x: ${st0.x}, y: ${st0.y}, scale: ${st0.scale} });`, `gsap.set("#grid",{x:${(st0.x * 0.25).toFixed(1)},y:${(st0.y * 0.25).toFixed(1)}});`];
cam.slice(1).sort((a, b) => a.t - b.t).forEach((k) => {
  const st = camState(k.cy, k.s);
  camJs.push(`camRun(${f(Math.max(0, k.t))}, ${st.x.toFixed(1)}, ${st.y.toFixed(1)}, ${st.scale}, ${k.d}, ${k.blur});`);
  camJs.push(`tl.to("#grid",{x:${(st.x * 0.25).toFixed(1)},y:${(st.y * 0.25).toFixed(1)},duration:${k.d},ease:"power3.inOut"},${f(Math.max(0, k.t))});`);
  if (k.blur) sfx(Math.max(0, k.t), "whoosh", 0.8);
});

// ---------- subtítulos palabra a palabra (arriba, bajo la zona segura) ----------
const hl = new Set((meta.highlight ?? []).map(norm));
const groups = [];
{
  let cur = [];
  const flush = () => { if (cur.length) groups.push(cur), (cur = []); };
  for (const w of words) {
    if (UNTIL && w.s >= UNTIL) break;
    cur.push(w);
    if (cur.length >= 3 || /[.,?:;!]$/.test(w.w)) flush();
  }
  flush();
}
let capJs = "";
if (!NOCAPS) groups.forEach((g, gi) => {
  const start = g[0].s, end = groups[gi + 1] ? groups[gi + 1][0].s : Math.min(DUR, g.at(-1).e + 0.4);
  let key = g.findIndex((w) => hl.has(norm(w.w)));
  if (key < 0) key = g.reduce((b, w, i) => (norm(w.w).length > norm(g[b].w).length ? i : b), 0);
  const inner = g.map((w, i) => `<span class="w${i === key ? " key" : ""}">${w.w}</span>`).join(" ");
  const nch = g.map((w) => w.w).join(" ").length;
  const fs_ = Math.max(46, Math.min(84, Math.floor(880 / (nch * 0.6))));
  capsHtml += `<div class="clip cap" id="cap${gi}" style="font-size:${fs_}px" data-start="${f(start)}" data-duration="${f(Math.max(0.1, end - start))}" data-track-index="3"><div class="capin">${inner}</div></div>\n`;
  capJs += `tl.fromTo("#cap${gi} .capin",{scale:0.86,opacity:0,y:14},{scale:1,opacity:1,y:0,duration:0.16,ease:"back.out(2)"},${f(start)});\n`;
});

// ---------- salida ----------
const bg = `<div id="bg" style="position:absolute;inset:0;background:radial-gradient(900px 700px at 50% 108%, ${C.glow} 0%, transparent 70%), radial-gradient(700px 600px at 100% 0%, ${C.primary}47, transparent 70%), ${C.ground};"></div>
<div id="grid" style="position:absolute;left:-200px;top:-200px;width:1480px;height:2320px;background-image:linear-gradient(${C.grid} 2px, transparent 2px),linear-gradient(90deg, ${C.grid} 2px, transparent 2px);background-size:120px 120px;"></div>`;
const audioName = fs.existsSync(path.join(proj, "assets/mezcla.wav")) && !UNTIL ? "mezcla.wav" : "voz.wav";
const prelude = `const tl = gsap.timeline({ paused: true });
const W = "#world";
const camRun = (t,x,y,s,d,b)=>{ tl.to(W,{x,y,scale:s,duration:d,ease:"power3.inOut"},t); if(b){ tl.to("#cam",{filter:"blur("+b+"px)",duration:d*0.4,ease:"power1.in"},t).to("#cam",{filter:"blur(0px)",duration:d*0.6,ease:"power1.out"},t+d*0.4);} };
const typeIn = (sel,t,dt)=>tl.fromTo(sel+" .c",{opacity:0},{opacity:1,duration:0.001,stagger:dt},t);
const pop = (sel,t,d=0.45,from={scale:0.6,opacity:0,y:30})=>tl.fromTo(sel,from,{scale:1,opacity:1,x:0,y:0,rotation:0,duration:d,ease:"back.out(1.7)"},t);`;

const out = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=1080, height=1920"/>
<script src="assets/gsap.min.js"></script>
<style>${css(C, WORLD_H, STAGE_H)}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${f(DUR)}" data-width="1080" data-height="1920">
${bg}
<div id="camclip" class="clip" data-start="0" data-duration="${f(DUR)}" data-track-index="1">
  <div id="cam">
    <div id="world">
      <svg style="position:absolute;left:0;top:0" width="1080" height="${WORLD_H}" viewBox="0 0 1080 ${WORLD_H}">${pathSvg}</svg>
${html}
    </div>
  </div>
</div>
${logoHtml}
${capsHtml}
<audio id="voz" src="assets/${audioName}" data-start="0" data-duration="${f(Math.min(DUR, VOICE_LEN))}" data-track-index="5" data-volume="1"></audio>
</div>
<script>
${prelude}
${camJs.join("\n")}
${js}
${capJs}
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>`;
fs.mkdirSync(path.join(proj, "assets"), { recursive: true });
fs.copyFileSync(path.join(ENGINE, "node_modules/gsap/dist/gsap.min.js"), path.join(proj, "assets/gsap.min.js"));
for (const f_ of ["hyperframes.json", "meta.json"]) if (!fs.existsSync(path.join(proj, f_))) fs.copyFileSync(path.join(ENGINE, "templates", f_), path.join(proj, f_));
fs.writeFileSync(path.join(proj, "index.html"), out);
fs.writeFileSync(path.join(proj, "sfx.json"), JSON.stringify({ duration: DUR, events: SFX.filter((e) => e.t < DUR).sort((a, b) => a.t - b.t) }, null, 1));
console.log(`index.html escrito · ${DUR.toFixed(2)} s · ${groups.length} grupos de subtítulos · ${SFX.length} efectos`);
warnings.forEach((w) => console.warn("⚠ " + w));

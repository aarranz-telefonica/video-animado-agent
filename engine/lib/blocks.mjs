// Bloques que se apilan dentro de una tarjeta blanca (panel). Cada bloque devuelve { html, h }
// y escribe sus animaciones con tw(...). Todos los `say` son PALABRAS de la voz: el bloque aparece
// justo cuando EMPIEZA esa palabra. Si no hay `say`, aparece escalonado tras abrirse la tarjeta.

const W = 840; // ancho útil dentro de la tarjeta (900 − márgenes)
const chars = (t) => [...String(t)].length;

export const BLOCKS = {
  /** Líneas de texto "esqueleto" + sello opcional (p. ej. CERRADO). */
  lines(b, s) {
    const n = b.count ?? 4, widths = [700, 820, 600, 760, 680, 800];
    const html = Array.from({ length: n }, (_, i) =>
      `<div class="bar" id="${s.id}l${i}" style="left:34px;top:${s.y + i * 52}px;width:${widths[i % 6]}px"></div>`).join("\n");
    const t0 = s.ap(b.say, s.panelT + 0.25);
    for (let i = 0; i < n; i++) s.tw(`tl.fromTo("#${s.id}l${i}",{scaleX:0},{scaleX:1,duration:0.35,ease:"power2.out",transformOrigin:"0 50%"},${s.f(t0 + 0.15 + i * 0.12)});`);
    let stamp = "";
    if (b.stamp) {
      stamp = `<div id="${s.id}st" class="stamp" style="right:34px;top:${s.y - 30}px;opacity:0">${s.icon(b.stamp.icon ?? "lock", 54, s.C.primary, 3)}<span>${b.stamp.text}</span></div>`;
      const ts = s.ap(b.stamp.say, t0 + 0.6);
      s.tw(`tl.fromTo("#${s.id}st",{scale:2.6,opacity:0,rotation:-24},{scale:1,opacity:1,rotation:-9,duration:0.28,ease:"power4.in"},${s.f(ts)});`);
      s.sfx(ts, "hit", 0.6);
    }
    return { html: html + stamp, h: n * 52 + 10 };
  },

  /** Filas: lista de textos. tone: good | bad | warn | (neutro). tag: etiqueta de color (p. ej. CRÍTICO). */
  rows(b, s) {
    const items = b.items, { C } = s;
    const deco = items.some((i) => i.tone === "good" || i.tone === "bad" || i.tag);
    const rh = deco ? 100 : 74, st = rh + 14;
    const tone = { good: C.good, bad: C.bad, warn: C.warn };
    const html = items.map((it, k) => {
      const col = tone[it.tone];
      const tagCol = tone[it.tagTone ?? it.tone] ?? C.primary;
      const lead = it.tag
        ? `<span class="tag" style="background:${tagCol};${(it.tagTone ?? it.tone) === "warn" ? "color:#3A2600" : ""}">${it.tag}</span>`
        : col ? `<span class="ic" style="background:${col};width:64px;height:64px;flex:none">${s.icon(it.tone === "bad" ? "x" : "check", 40, "#fff", 3.4)}</span>` : "";
      const maxC = Math.floor((W - 60 - (it.tag ? 230 : col ? 90 : 0) - (b.finalize ? 70 : 0)) / 25);
      if (chars(it.text) > maxC) s.warn(`Fila demasiado larga (${chars(it.text)} > ~${maxC} letras): «${it.text}»`);
      return `<div id="${s.id}r${k}" class="qrow" style="top:${s.y + k * st}px;height:${rh}px;opacity:0;${col ? `border:6px solid ${col};background:#fff;` : ""}">${lead}<span class="rt">${it.text}</span><span id="${s.id}c${k}" class="qc" style="opacity:0">${s.icon("check", 40, "#fff", 3.6)}</span></div>`;
    }).join("\n");
    items.forEach((it, k) => {
      const t = s.ap(it.say, s.panelT + 0.3 + k * 0.3);
      s.tw(`pop("#${s.id}r${k}",${s.f(t)},0.4,{scale:0.9,opacity:0,x:-60});`);
      s.sfx(t, "pop", 0.7);
    });
    if (b.finalize) { // todas las filas se vuelven buenas, en su sitio
      const t0 = s.ap(b.finalize.say, s.panelT + 2);
      items.forEach((_, k) => {
        const t = t0 + k * 0.12;
        s.tw(`tl.to("#${s.id}r${k}",{backgroundColor:"${C.good}",color:"#fff",duration:0.3},${s.f(t)});`);
        s.tw(`tl.fromTo("#${s.id}c${k}",{opacity:0,scale:0},{opacity:1,scale:1,duration:0.3,ease:"back.out(3)"},${s.f(t)});`);
        s.sfx(t, "ding", 0.5);
      });
    }
    if (b.reorder) { // "primero lo importante": las filas se reordenan
      const t = s.ap(b.reorder.say, s.panelT + 2);
      b.reorder.order.forEach((orig, pos) => s.tw(`tl.to("#${s.id}r${orig}",{y:${(pos - orig) * st},duration:0.55,ease:"power3.inOut"},${s.f(t)});`));
      s.sfx(t, "whoosh", 0.5);
      if (b.reorder.hit) {
        const th = s.ap(b.reorder.hit.say, t + 0.6), hi = b.reorder.hit.index ?? b.reorder.order[0];
        s.tw(`tl.fromTo("#${s.id}r${hi}",{scale:1},{scale:1.07,duration:0.12,yoyo:true,repeat:1,ease:"power2.out"},${s.f(th)});`);
        s.tw(`tl.fromTo("#${s.id}r${hi}",{boxShadow:"0 0 0 rgba(240,70,78,0)"},{boxShadow:"0 0 70px ${C.bad}",duration:0.4,ease:"power2.out"},${s.f(th)});`);
        s.tw(`tl.fromTo("#cam",{scale:1,transformOrigin:"540px 980px"},{scale:1.05,duration:0.1,yoyo:true,repeat:1,ease:"power2.out"},${s.f(th)});`);
        s.sfx(th, "hit");
      }
    }
    return { html, h: items.length * st };
  },

  /** Gráfica de barras que crece. values: [{v:0..1, tone}] */
  bars(b, s) {
    const n = b.values.length, bw = Math.min(110, Math.floor(W / n) - 30), gap = Math.floor((W - bw * n) / (n + 1));
    const tone = { good: s.C.good, bad: s.C.bad, warn: s.C.warn };
    const html = `<div style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:220px">${b.values.map((v, i) =>
      `<div id="${s.id}a${i}" class="bar2" style="left:${gap + i * (bw + gap)}px;width:${bw}px;height:${Math.round(220 * v.v)}px;background:${tone[v.tone] ?? s.C.primary}"></div>`).join("")}</div>`;
    const t0 = s.ap(b.say, s.panelT + 0.3);
    b.values.forEach((_, i) => s.tw(`tl.fromTo("#${s.id}a${i}",{scaleY:0},{scaleY:1,duration:0.45,ease:"back.out(1.5)"},${s.f(t0 + i * 0.09)});`));
    s.sfx(t0, "pop", 0.8);
    return { html, h: 230 };
  },

  /** Interruptores con barra de nivel. items: [{label, say, level}] */
  toggles(b, s) {
    const html = b.items.map((it, k) => `<div id="${s.id}t${k}" class="irow" style="top:${s.y + k * 104}px;opacity:0">
      <div id="${s.id}sw${k}" class="sw"><div id="${s.id}kn${k}" class="kn"></div></div><span class="il">${it.label}</span>
      <div class="trk"><div id="${s.id}fl${k}" class="fl"></div></div></div>`).join("\n");
    b.items.forEach((it, k) => {
      const t = s.ap(it.say, s.panelT + 0.3 + k * 0.4);
      s.tw(`pop("#${s.id}t${k}",${s.f(t)},0.4,{scale:0.9,opacity:0,x:-60});`);
      s.tw(`tl.to("#${s.id}sw${k}",{backgroundColor:"${s.C.primary}",duration:0.2},${s.f(t + 0.3)});`);
      s.tw(`tl.to("#${s.id}kn${k}",{x:54,duration:0.25,ease:"back.out(2)"},${s.f(t + 0.3)});`);
      s.tw(`tl.fromTo("#${s.id}fl${k}",{scaleX:0},{scaleX:${it.level ?? 0.8},duration:0.6,ease:"power2.out"},${s.f(t + 0.4)});`);
      s.sfx(t, "pop", 0.7); s.sfx(t + 0.3, "click");
    });
    return { html, h: b.items.length * 104 };
  },

  /** Barra de progreso con porcentaje que sube. */
  progress(b, s) {
    const html = `<div id="${s.id}pg" style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:150px;background:${s.C.blue10};border-radius:30px;opacity:0">
      <div class="trk" style="left:30px;top:50px;width:520px;height:50px;border-radius:25px;background:#fff"><div id="${s.id}pb" class="fl" style="border-radius:25px"></div></div>
      <div id="${s.id}pc" style="position:absolute;right:30px;top:24px;font-size:96px;font-weight:900;color:${s.C.primary};font-variant-numeric:tabular-nums">0 %</div></div>`;
    const t0 = s.ap(b.say, s.panelT + 0.5), t1 = s.ap(b.endSay, t0 + 2), d = Math.max(0.6, t1 - t0 + 0.2);
    s.tw(`pop("#${s.id}pg",${s.f(t0 - 0.2)},0.4,{scale:0.9,opacity:0,y:30});`);
    s.tw(`tl.fromTo("#${s.id}pb",{scaleX:0},{scaleX:1,duration:${s.f(d)},ease:"power1.inOut"},${s.f(t0)});`);
    s.tw(`(function(){const o={v:0};const el=document.querySelector("#${s.id}pc");tl.to(o,{v:100,duration:${s.f(d)},ease:"power1.inOut",onUpdate:()=>{el.textContent=Math.round(o.v)+" %";}},${s.f(t0)});})();`);
    s.tw(`tl.to("#${s.id}pc",{color:"${s.C.good}",duration:0.3},${s.f(t0 + d)});`);
    s.sfx(t0 + d, "ding");
    return { html, h: 160 };
  },

  /** Terminal con un comando que se escribe. */
  terminal(b, s) {
    const html = `<div id="${s.id}tm" style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:240px;border-radius:28px;background:#0A1B52;border:4px solid ${s.C.primary};opacity:0">
      <div class="row" style="padding:20px 30px;color:${s.C.blue20};font-weight:900;font-size:46px;gap:18px"><span id="${s.id}sp" style="display:flex">${s.icon(b.icon ?? "refresh-cw", 52, s.C.blue30, 2.6)}</span><span>${b.title ?? "Ejecución"}</span></div>
      <div style="position:absolute;left:30px;top:130px;font-family:'JetBrains Mono','Space Mono',monospace;font-size:66px;font-weight:700;color:#fff;white-space:nowrap">
      <span style="color:#1FBE72">$</span> ${s.typed(s.id + "cmd", b.command)}<span id="${s.id}cur" style="display:inline-block;width:32px;height:66px;background:#fff;vertical-align:-10px;margin-left:8px"></span></div></div>`;
    const t0 = s.ap(b.openSay, s.panelT + 0.2), tc = s.ap(b.say, t0 + 1.5);
    s.tw(`pop("#${s.id}tm",${s.f(t0)},0.5,{scale:0.9,opacity:0,y:40});`); s.sfx(t0, "pop");
    s.tw(`tl.to("#${s.id}sp",{rotation:1080,duration:${s.f(Math.max(1, (s.ap(b.spinEndSay, tc + 3)) - t0))},ease:"none"},${s.f(t0)});`);
    s.tw(`typeIn("#${s.id}cmd",${s.f(tc)},0.1);`); s.sfx(tc, "key", 0.8, chars(b.command) * 0.1);
    s.tw(`tl.fromTo("#${s.id}cur",{opacity:1},{opacity:0,duration:0.35,ease:"steps(1)",yoyo:true,repeat:${Math.ceil(s.DUR / 0.35)}},${s.f(t0)});`);
    return { html, h: 250 };
  },

  /** Conversación: globos de usuario (derecha) y bot (izquierda). */
  chat(b, s) {
    const C = s.C;
    const html = b.bubbles.map((m, k) => `<div id="${s.id}m${k}" class="bub2" style="top:${s.y + k * 108}px;${m.who === "user" ? `right:34px;background:${C.blue10};color:${C.blue80}` : `left:34px;background:#fff;color:${C.blue80};border:5px solid ${C.blue20}`};opacity:0">${m.text}</div>`).join("\n");
    b.bubbles.forEach((m, k) => {
      const t = s.ap(m.say, s.panelT + 0.3 + k * 0.5);
      s.tw(`pop("#${s.id}m${k}",${s.f(t)},0.35,{scale:0.6,opacity:0,x:${m.who === "user" ? 40 : -40}});`); s.sfx(t, "pop", 0.7);
    });
    return { html, h: b.bubbles.length * 108 };
  },

  /** Cifra grande que cuenta de 0 al valor que TÚ das (el motor nunca inventa números). */
  stat(b, s) {
    const html = `<div id="${s.id}st" style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:300px;text-align:center;opacity:0">
      <div id="${s.id}sv" style="font-size:210px;font-weight:900;line-height:1;color:${s.C.primary};font-variant-numeric:tabular-nums">${b.prefix ?? ""}0${b.suffix ?? ""}</div>
      <div style="font-size:58px;font-weight:900;color:${s.C.blue80};margin-top:14px">${b.label ?? ""}</div></div>`;
    const t0 = s.ap(b.say, s.panelT + 0.4), t1 = s.ap(b.endSay, t0 + 1.4), d = Math.max(0.6, t1 - t0);
    const dec = String(b.value).includes(".") ? String(b.value).split(".")[1].length : 0;
    s.tw(`pop("#${s.id}st",${s.f(t0)},0.45,{scale:0.7,opacity:0,y:30});`);
    s.tw(`(function(){const o={v:0};const el=document.querySelector("#${s.id}sv");tl.to(o,{v:${Number(b.value)},duration:${s.f(d)},ease:"power2.out",onUpdate:()=>{el.textContent=${JSON.stringify(b.prefix ?? "")}+o.v.toFixed(${dec})+${JSON.stringify(b.suffix ?? "")};}},${s.f(t0)});})();`);
    s.sfx(t0, "pop"); s.sfx(t0 + d, "hit", 0.6);
    return { html, h: 310 };
  },

  /** Duelo: dos columnas (p. ej. novato vs pro). rows: [{l, r, sayL, sayR}] */
  duel(b, s) {
    const { C } = s, L = b.left ?? { label: "Novato", tone: "bad" }, R = b.right ?? { label: "Pro", tone: "good" };
    const col = (t) => (t === "good" ? C.good : t === "bad" ? C.bad : C.warn);
    const head = `<div id="${s.id}dh" style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:80px;display:flex;gap:20px;opacity:0">
      <div class="dcol" style="background:${col(L.tone)}">${L.label}</div><div class="dcol" style="background:${col(R.tone)}">${R.label}</div></div>`;
    const rows = b.rows.map((r, k) => {
      const y = s.y + 100 + k * 134;
      [r.l, r.r].forEach((t) => chars(t) > 28 && s.warn(`Texto de duelo largo (${chars(t)} letras, máx ~28 en 2 líneas): «${t}»`));
      return `<div id="${s.id}dl${k}" class="dcell" style="left:30px;top:${y}px;border-color:${col(L.tone)};opacity:0">${r.l}</div>
      <div id="${s.id}dr${k}" class="dcell" style="left:${30 + 430}px;top:${y}px;border-color:${col(R.tone)};opacity:0">${r.r}</div>`;
    }).join("\n");
    const t0 = s.ap(b.say, s.panelT + 0.2);
    s.tw(`pop("#${s.id}dh",${s.f(t0)},0.4,{scale:0.9,opacity:0,y:20});`);
    b.rows.forEach((r, k) => {
      const tl_ = s.ap(r.sayL, t0 + 0.6 + k * 0.9), tr = s.ap(r.sayR, tl_ + 0.5);
      s.tw(`pop("#${s.id}dl${k}",${s.f(tl_)},0.4,{scale:0.9,opacity:0,x:-50});`); s.sfx(tl_, "pop", 0.7);
      s.tw(`pop("#${s.id}dr${k}",${s.f(tr)},0.4,{scale:0.9,opacity:0,x:50});`); s.sfx(tr, "ding", 0.5);
    });
    return { html: head + rows, h: 100 + b.rows.length * 134 };
  },

  /** Antes → después: una caja que se transforma en su sitio (rojo → verde). */
  beforeafter(b, s) {
    const { C } = s;
    const html = `<div id="${s.id}ba" style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:250px;border-radius:32px;border:8px solid ${C.bad};background:#fff;opacity:0;display:flex;align-items:center;gap:26px;padding:0 34px">
      <span id="${s.id}bi" class="ic" style="width:96px;height:96px;background:${C.bad};flex:none;position:relative">${s.icon("x", 60, "#fff", 3.4)}</span>
      <div style="position:relative;flex:1;height:200px">
        <div id="${s.id}bt" style="position:absolute;inset:0;display:flex;align-items:center;font-size:54px;font-weight:900;color:${C.bad};line-height:1.1">${b.before}</div>
        <div id="${s.id}at" style="position:absolute;inset:0;display:flex;align-items:center;font-size:54px;font-weight:900;color:${C.good};line-height:1.1;opacity:0">${b.after}</div></div></div>`;
    const t0 = s.ap(b.beforeSay, s.panelT + 0.3), t1 = s.ap(b.say, t0 + 1.8);
    s.tw(`pop("#${s.id}ba",${s.f(t0)},0.45,{scale:0.85,opacity:0,y:30});`); s.sfx(t0, "pop");
    s.tw(`tl.to("#${s.id}ba",{borderColor:"${C.good}",duration:0.35},${s.f(t1)});`);
    s.tw(`tl.to("#${s.id}bi",{backgroundColor:"${C.good}",rotation:360,duration:0.5,ease:"back.out(2)"},${s.f(t1)});`);
    s.tw(`tl.to("#${s.id}bt",{opacity:0,duration:0.2},${s.f(t1)});`);
    s.tw(`tl.fromTo("#${s.id}at",{opacity:0,x:30},{opacity:1,x:0,duration:0.35,ease:"power2.out"},${s.f(t1 + 0.1)});`);
    s.sfx(t1, "ding");
    return { html, h: 260 };
  },

  /** Dos fichas con icono (p. ej. "Comprobación exacta" / "Juez de IA"). items: [{icon, text, say}] */
  chips(b, s) {
    const html = b.items.slice(0, 2).map((c, k) => `<div id="${s.id}c${k}" class="chip" style="left:${30 + k * 440}px;top:${s.y}px;opacity:0;width:400px;height:280px;box-shadow:none;border:5px solid ${s.C.blue10}">
      ${s.icon(c.icon, 100, c.color ?? s.C.primary, 2.2)}<div class="cl">${c.text}</div></div>`).join("\n");
    b.items.slice(0, 2).forEach((c, k) => {
      const t = s.ap(c.say, s.panelT + 0.5 + k * 0.5);
      s.tw(`pop("#${s.id}c${k}",${s.f(t)},0.5,{scale:0.7,opacity:0,y:50});`); s.sfx(t, "pop");
    });
    return { html, h: 290 };
  },

  /** Momento: un icono grande con título y frase (ideal para historias y rankings). */
  moment(b, s) {
    const { C } = s;
    const html = `<div id="${s.id}mo" style="position:absolute;left:30px;top:${s.y}px;width:${W}px;height:520px;text-align:center;opacity:0">
      <div class="ic" style="width:260px;height:260px;background:${b.color ? C[b.color] ?? b.color : C.primary};margin:0 auto;box-shadow:0 0 90px ${C.primary}">${s.icon(b.icon ?? "sparkles", 150, "#fff", 2.2)}</div>
      <div style="font-size:72px;font-weight:900;color:${C.blue80};margin-top:34px;line-height:1.05">${b.title ?? ""}</div>
      <div style="font-size:50px;font-weight:700;color:${C.slate};margin-top:14px;line-height:1.1">${b.text ?? ""}</div></div>`;
    const t = s.ap(b.say, s.panelT + 0.3);
    s.tw(`pop("#${s.id}mo",${s.f(t)},0.55,{scale:0.6,opacity:0,y:50});`); s.sfx(t, "pop");
    s.tw(`tl.fromTo("#${s.id}mo .ic",{y:-10},{y:10,duration:1.1,ease:"sine.inOut",yoyo:true,repeat:${Math.ceil(s.DUR / 1.1)}},${s.f(t)});`);
    return { html, h: 530 };
  },
};

export function buildBlocks(blocks, sc) {
  let y = 124;
  const html = [];
  blocks.forEach((b, bi) => {
    const fn = BLOCKS[b.kind];
    if (!fn) throw new Error(`Bloque desconocido «${b.kind}». Disponibles: ${Object.keys(BLOCKS).join(", ")}`);
    const r = fn(b, { ...sc, id: `${sc.p}b${bi}`, y });
    html.push(r.html);
    y += r.h + 22;
  });
  return { html: html.join("\n"), height: y + 8 };
}

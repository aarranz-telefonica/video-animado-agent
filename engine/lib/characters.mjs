// Personajes 2D hechos con formas SVG (cabeza, cuerpo, brazos y piernas articulados, ojos que parpadean).

export const robot = (id, C, w = 300, h = 450) => `
<svg id="${id}" viewBox="0 -30 300 450" width="${w}" height="${h}" style="overflow:visible">
  <g id="${id}-body">
    <g id="${id}-legL"><rect x="98" y="282" width="38" height="100" rx="19" fill="${C.blue80}"/><rect x="86" y="368" width="62" height="32" rx="16" fill="#fff"/></g>
    <g id="${id}-legR"><rect x="164" y="282" width="38" height="100" rx="19" fill="${C.blue80}"/><rect x="152" y="368" width="62" height="32" rx="16" fill="#fff"/></g>
    <g id="${id}-armL"><rect x="38" y="150" width="34" height="110" rx="17" fill="${C.blue20}"/><circle cx="55" cy="262" r="20" fill="#fff"/></g>
    <g id="${id}-armR"><rect x="228" y="150" width="34" height="110" rx="17" fill="${C.blue20}"/><circle cx="245" cy="262" r="20" fill="#fff"/></g>
    <rect x="72" y="135" width="156" height="158" rx="40" fill="#fff"/>
    <rect x="102" y="166" width="96" height="64" rx="20" fill="${C.blue10}"/>
    <circle cx="126" cy="198" r="9" fill="${C.blue}"/><circle cx="150" cy="198" r="9" fill="${C.blue30}"/><circle cx="174" cy="198" r="9" fill="${C.blue20}"/>
    <rect x="110" y="250" width="80" height="14" rx="7" fill="${C.blue20}"/>
    <g id="${id}-head">
      <line x1="150" y1="14" x2="150" y2="-14" stroke="${C.blue20}" stroke-width="8" stroke-linecap="round"/>
      <circle id="${id}-ant" cx="150" cy="-18" r="13" fill="${C.good}"/>
      <rect x="76" y="10" width="148" height="122" rx="40" fill="${C.blue}"/>
      <rect x="94" y="34" width="112" height="72" rx="26" fill="#050B2E"/>
      <g id="${id}-eyes"><circle cx="128" cy="62" r="13" fill="#7FD1FF"/><circle cx="172" cy="62" r="13" fill="#7FD1FF"/></g>
      <path id="${id}-mouthOk" d="M130 86 Q150 100 170 86" stroke="#7FD1FF" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path id="${id}-mouthBad" d="M132 96 Q150 80 168 96" stroke="${C.bad}" stroke-width="7" fill="none" stroke-linecap="round" opacity="0"/>
    </g>
  </g>
</svg>`;

export const person = (id, o = {}) => {
  const shirt = o.shirt ?? "#FF8A3D", skin = o.skin ?? "#F2C6A0", hair = o.hair ?? "#6B3F2A";
  return `
<svg id="${id}" viewBox="0 0 240 340" width="200" height="283" style="overflow:visible">
  <g id="${id}-body">
    <g id="${id}-legs"><rect x="82" y="238" width="32" height="90" rx="16" fill="#1E2A5E"/><rect x="126" y="238" width="32" height="90" rx="16" fill="#1E2A5E"/>
      <rect x="72" y="318" width="52" height="22" rx="11" fill="#fff"/><rect x="116" y="318" width="52" height="22" rx="11" fill="#fff"/></g>
    <g id="${id}-armL"><rect x="38" y="130" width="30" height="100" rx="15" fill="${shirt}"/><circle cx="53" cy="232" r="17" fill="${skin}"/></g>
    <g id="${id}-armR"><rect x="172" y="130" width="30" height="100" rx="15" fill="${shirt}"/><circle cx="187" cy="232" r="17" fill="${skin}"/></g>
    <rect x="62" y="118" width="116" height="140" rx="38" fill="${shirt}"/>
    <g id="${id}-head">
      <path d="M72 70 C60 6 180 6 168 70 C168 30 72 30 72 70Z" fill="${hair}"/>
      <circle cx="176" cy="40" r="20" fill="${hair}"/>
      <circle cx="120" cy="72" r="50" fill="${skin}"/>
      <path d="M72 66 C80 18 160 18 168 66 C150 44 90 44 72 66Z" fill="${hair}"/>
      <g id="${id}-eyes"><circle cx="102" cy="76" r="7" fill="#1B1B2B"/><circle cx="138" cy="76" r="7" fill="#1B1B2B"/></g>
      <path d="M104 98 Q120 112 136 98" stroke="#B5533C" stroke-width="6" fill="none" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;
};

/** Avatar de busto personalizable: piel, pelo, barba (sí/no), camiseta, gafas. */
export const avatar = (id, C, o = {}) => {
  const skin = o.skin ?? "#D9A27E", skinD = o.skinShadow ?? "#C98F6B", hair = o.hair ?? "#2A1A12", beardC = o.beardColor ?? hair;
  const shirt = o.shirt ?? "#F4F4F2", iris = o.eyes ?? "#6C8E86", beard = o.beard ?? false, glasses = o.glasses ?? false;
  const hairStyle = o.hairStyle ?? "short"; // short | none | long
  const hairPath = hairStyle === "none" ? "" :
    hairStyle === "long"
      ? `<path d="M150 250 C130 120 200 100 250 100 C310 100 372 130 350 250 L360 380 C340 330 335 290 340 236 C334 188 304 166 250 166 C196 166 166 188 160 236 C165 290 160 330 140 380Z" fill="${hair}"/>`
      : `<path d="M156 236 C142 130 206 108 250 108 C304 108 360 136 344 236 C334 188 304 166 250 166 C196 166 166 188 156 236 Z" fill="${hair}"/><path d="M200 120 C230 96 290 100 316 128 C290 118 240 116 200 120Z" fill="${hair}"/>`;
  const beardPath = beard
    ? `<path d="M156 236 C154 330 200 386 250 386 C300 386 346 330 344 236 C340 262 330 290 304 302 C284 296 266 290 250 292 C234 290 216 296 196 302 C170 290 160 262 156 236 Z" fill="${beardC}"/>`
    : "";
  const glassesSvg = glasses
    ? `<g fill="none" stroke="#1B1B2B" stroke-width="7"><rect x="180" y="226" width="64" height="46" rx="18"/><rect x="256" y="226" width="64" height="46" rx="18"/><path d="M244 246 H256"/></g>`
    : "";
  return `
<svg id="${id}" viewBox="0 0 500 560" width="500" height="560" style="overflow:visible">
  <defs><clipPath id="${id}-clip"><rect x="0" y="0" width="500" height="548"/></clipPath></defs>
  <circle cx="250" cy="300" r="236" fill="${C.blue}"/>
  <circle cx="250" cy="300" r="236" fill="none" stroke="${C.blue30}" stroke-width="8" opacity="0.6"/>
  <g clip-path="url(#${id}-clip)">
    <g id="${id}-body">
      <g id="${id}-armR">
        <rect x="372" y="300" width="38" height="140" rx="19" fill="${skin}"/>
        <circle cx="391" cy="296" r="30" fill="${skin}"/>
        <rect x="350" y="420" width="82" height="110" rx="34" fill="${shirt}"/>
      </g>
      <path d="M80 560 C80 440 150 408 250 408 C350 408 420 440 420 560 Z" fill="${shirt}"/>
      <path d="M205 408 Q250 440 295 408" stroke="rgba(0,0,0,0.12)" stroke-width="8" fill="none"/>
      <rect x="216" y="340" width="68" height="80" rx="28" fill="${skinD}"/>
      <g id="${id}-head">
        <ellipse cx="158" cy="268" rx="16" ry="24" fill="${skin}"/><ellipse cx="342" cy="268" rx="16" ry="24" fill="${skin}"/>
        <ellipse cx="250" cy="255" rx="92" ry="110" fill="${skin}"/>
        ${hairPath}
        ${beardPath}
        <g id="${id}-mouth"><path d="M224 330 Q250 358 276 330 Q250 338 224 330 Z" fill="#fff"/></g>
        <path d="M250 252 Q238 290 252 292" stroke="${skinD}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g id="${id}-eyes"><ellipse cx="212" cy="246" rx="17" ry="12" fill="#fff"/><ellipse cx="288" cy="246" rx="17" ry="12" fill="#fff"/>
          <circle cx="212" cy="247" r="8.5" fill="${iris}"/><circle cx="288" cy="247" r="8.5" fill="${iris}"/>
          <circle cx="212" cy="247" r="4" fill="#101010"/><circle cx="288" cy="247" r="4" fill="#101010"/></g>
        <path d="M188 222 Q212 208 236 222" stroke="${hair === "none" ? "#2A1A12" : hair}" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M264 222 Q288 208 312 222" stroke="${hair === "none" ? "#2A1A12" : hair}" stroke-width="9" fill="none" stroke-linecap="round"/>
        ${glassesSvg}
      </g>
    </g>
  </g>
</svg>`;
};

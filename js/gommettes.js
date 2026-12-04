// Dessins à gommettes : une scène = un fond + des gommettes (emoji) posées dessus.
// Format : { fond: "plage", items: [{ e: "🐢", x: 150, y: 120, s: 1, r: 0 }] } dans un cadre 300 × 200.
window.GOMMETTES = {
  W: 300, H: 200,
  fonds: {
    ciel:   { nom: "Ciel", svg: '<rect width="300" height="200" fill="#bfe3f5"/><rect y="150" width="300" height="50" fill="#a6d98b"/>' },
    plage:  { nom: "Plage", svg: '<rect width="300" height="200" fill="#bfe8f7"/><rect y="105" width="300" height="50" fill="#38a3c8"/><path d="M0 150 Q150 130 300 150 V200 H0Z" fill="#f4dca5"/>' },
    mer:    { nom: "Sous l'eau", svg: '<rect width="300" height="200" fill="#2a8fb8"/><rect y="170" width="300" height="30" fill="#e8d29a"/>' },
    jungle: { nom: "Jungle", svg: '<rect width="300" height="200" fill="#cdeccd"/><path d="M0 200 Q60 120 120 200Z M90 200 Q170 90 240 200Z M200 200 Q260 130 300 170 V200Z" fill="#5aa469"/>' },
    nuit:   { nom: "Nuit", svg: '<rect width="300" height="200" fill="#1d2b4f"/><rect y="160" width="300" height="40" fill="#2c3e64"/>' },
    ville:  { nom: "Ville", svg: '<rect width="300" height="200" fill="#ffe3c4"/><path d="M0 200 V120 H40 V90 H70 V130 H110 V70 H150 V120 H190 V100 H230 V140 H270 V110 H300 V200Z" fill="#c9b2a0"/>' },
    papier: { nom: "Papier", svg: '<rect width="300" height="200" fill="#fffaf0"/>' }
  },
  palette: [
    ["🌴", "🌺", "🌊", "☀️", "🌙", "⭐", "☁️", "🌈", "🌋", "⛰️", "🏝️", "🌾"],
    ["🐢", "🐠", "🐬", "🦀", "🐙", "🐓", "🐃", "🐐", "🐕", "🐈", "🦋", "🐒"],
    ["👨", "👩", "👦", "👶", "🧒", "👵", "👴", "🙋", "❤️", "😀", "😴", "🤩"],
    ["✈️", "⛴️", "🛺", "🚌", "🛵", "🚲", "🎒", "⛺", "🏠", "🛕", "⛪", "🏮"],
    ["🥭", "🍌", "🥥", "🍚", "🍜", "🍤", "🍉", "🍦", "🧃", "🎈", "🪁", "🎁"]
  ],
  n: 0,
  // Détour blanc + ombre douce, comme une vraie gommette découpée
  filtre(id) {
    return `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/>
      <feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="blanc"/>
      <feGaussianBlur in="d" stdDeviation="1.6" result="flou"/><feOffset in="flou" dx="1" dy="2.2" result="o"/>
      <feFlood flood-color="#10262e" flood-opacity=".35"/><feComposite in2="o" operator="in" result="ombre"/>
      <feMerge><feMergeNode in="ombre"/><feMergeNode in="blanc"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  },
  rendre(scene, classe = "", sel = -1) {
    if (!scene || !scene.items) return "";
    const id = "detour" + (++this.n);
    const f = (this.fonds[scene.fond] || this.fonds.papier).svg;
    const items = scene.items.map((it, i) => {
      const t = Math.round(34 * (it.s || 1));
      const anneau = i === sel ? `<circle cx="${it.x}" cy="${it.y}" r="${t * .75}" fill="none" stroke="#f2547d" stroke-width="2.5" stroke-dasharray="5 5" pointer-events="none"/>` : "";
      return `${anneau}<text data-g="${i}" x="${it.x}" y="${it.y}" font-size="${t}" text-anchor="middle" dominant-baseline="central" transform="rotate(${it.r || 0} ${it.x} ${it.y})" filter="url(#${id})" style="cursor:grab;user-select:none">${it.e}</text>`;
    }).join("");
    return `<svg class="${classe}" viewBox="0 0 ${this.W} ${this.H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dessin à gommettes"><defs>${this.filtre(id)}</defs>${f}${items}</svg>`;
  }
};

// Dessins à gommettes : une scène = un fond + des gommettes posées dessus.
// Format : { fond: "plage", items: [{ e: "d:tortue" ou "🐢", x: 150, y: 120, s: 1, r: 0 }] } dans un cadre 300 × 200.
// Style « formes simples » en papier découpé : ronds, triangles, carrés, couleurs rétro, détour blanc, des sourires partout.
(() => {
  const K = { or: "#e8642c", mo: "#f2b632", oc: "#e8962c", te: "#1d5f7a", ci: "#7fc4d8", ve: "#2a9d6f", vc: "#7fb86e", cr: "#f4ead2",
    co: "#e86a5c", ro: "#f2547d", br: "#a0673a", bf: "#6b4226", en: "#10262e", pe: "#f0c49a", pf: "#c98a5a", gr: "#8c8a86", bl: "#fffdf7" };
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  // Visage souriant : yeux, sourire, joues
  const yeux = (x, y, e = 7, r = 2.6) => `<circle cx="${x - e}" cy="${y}" r="${r}" fill="${K.en}"/><circle cx="${x + e}" cy="${y}" r="${r}" fill="${K.en}"/>`;
  const sourire = (x, y, w = 9) => `<path d="M${x - w / 2} ${y} q${w / 2} ${w * .65} ${w} 0" fill="none" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/>`;
  const joues = (x, y, e = 12, r = 3.6) => `<circle cx="${x - e}" cy="${y}" r="${r}" fill="${K.co}" opacity=".75"/><circle cx="${x + e}" cy="${y}" r="${r}" fill="${K.co}" opacity=".75"/>`;
  const visage = (x, y, e = 7, s = 1) => yeux(x, y, e * s, 2.6 * s) + joues(x, y + 6 * s, e * s + 5 * s, 3.4 * s) + sourire(x, y + 6 * s, 9 * s);
  const dodo = (x, y, e = 7) => `<path d="M${x - e - 3} ${y} q3 3 6 0 M${x + e - 3} ${y} q3 3 6 0" fill="none" stroke="${K.en}" stroke-width="2.2" stroke-linecap="round"/>` + joues(x, y + 6, e + 5) + sourire(x, y + 7, 7);
  // Visages ronds pour les humeurs
  const tete = (f = K.mo, o = K.oc) => `<g class="c"><circle cx="50" cy="50" r="42" fill="${f}"/><path d="M8 50 a42 42 0 0 0 84 0 a42 36 0 0 1 -84 0z" fill="${o}" opacity=".55"/></g>`;
  const yeuxRieurs = (x, y, e = 12) => `<path d="M${x - e - 5} ${y + 2} q5 -7 10 0 M${x + e - 5} ${y + 2} q5 -7 10 0" fill="none" stroke="${K.en}" stroke-width="3" stroke-linecap="round"/>`;
  const etoileOeil = (x, y) => `<path d="M${x} ${y - 8} l2.4 5 l5.6 .8 l-4 3.9 l1 5.5 l-5 -2.6 l-5 2.6 l1 -5.5 l-4 -3.9 l5.6 -.8z" fill="${K.or}" stroke="${K.en}" stroke-width="1.2"/>`;
  const coeurOeil = (x, y) => `<path d="M${x} ${y + 7} l-7 -7 a4 4 0 0 1 7 -5 a4 4 0 0 1 7 5z" fill="${K.ro}"/>`;
  const c = (s) => `<g class="c">${s}</g>`; // couches de papier (chacune a une petite ombre)
  const R0 = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

  // ---- Vignettes composées par la famille (atelier « Nos vignettes »)
  const AV = {
    peau: ["#f6d7b8", "#f0c49a", "#d9a273", "#b07a4f", "#7a5034"],
    cheveuxC: ["#2b1d18", "#5a3320", "#8a5a34", "#b8864f", "#e0b86a", "#c2552b", "#9a9590", "#f4f1ea", "#3a6fd8", "#f27ab0", "#4fbf7a", "#8e5bd0"],
    haut: ["#1d5f7a", "#86b39c", "#2a9d6f", "#e86a5c", "#f2547d", "#f2b632", "#e0a93a", "#b8b3aa", "#f4ead2", "#6b4226"],
    cheveux: { court: "Court", frange: "Frange", meche: "Mèche", pics: "En pics", crete: "Crête", degarni: "Dégarni", chauve: "Chauve", milong: "Mi-long", long: "Long", boucles: "Bouclés", afro: "Afro",
      queue: "Queue", couettes: "Couettes", tresses: "Tresses", chignon: "Chignon", rase: "Ras" },
    barbe: { non: "Aucune", naissante: "3 jours", courte: "Courte", longue: "Longue", bouc: "Bouc", collier: "Collier", moustache: "Moustache", guidon: "Guidon" },
    lunettes: { non: "Aucune", rondes: "Rondes", carrees: "Carrées", soleil: "Soleil", coeurs: "Cœurs", etoiles: "Étoiles", plongee: "Masque", monocle: "Monocle" },
    acc: { non: "Rien", chapeau: "Chapeau", explorateur: "Explorateur", conique: "Chapeau pointu", casquette: "Casquette", helice: "Hélice", bonnet: "Bonnet", couronne: "Couronne",
      pirate: "Pirate", fleur: "Fleur", noeud: "Nœud", bandeau: "Bandeau", antennes: "Antennes", licorne: "Licorne" },
    sourcils: { non: "Aucun", fins: "Fins", epais: "Épais", mono: "Mono", hauts: "Étonnés" },
    nez: { non: "Discret", point: "Petit", rond: "Rond", long: "Long", clown: "Clown" },
    joues: { rose: "Roses", non: "Aucune", rousseur: "Rousseur", soleil: "Coup de soleil" },
    motif: { uni: "Uni", rayures: "Rayures", pois: "Pois", fleurs: "Hawaï", etoiles: "Étoiles" },
    cou: { non: "Rien", collier: "Collier de fleurs", noeud: "Nœud pap", echarpe: "Écharpe", appareil: "Appareil photo", sac: "Sac à dos" },
    espece: { humain: "Humain", singe: "Singe", chat: "Chat", chien: "Chien", renard: "Renard", tigre: "Tigre", panda: "Panda", koala: "Koala", souris: "Souris", grenouille: "Grenouille",
      cochon: "Cochon", ours: "Ours", lapin: "Lapin", canard: "Canard", pingouin: "Pingouin", paresseux: "Paresseux", lama: "Lama" },
    pelage: ["#e8962c", "#a0673a", "#6b4226", "#8c8a86", "#f4ead2", "#f7b2c0", "#7fb86e", "#2a9d6f", "#f2b632", "#7fc4d8", "#b39ddb", "#3b3f4a"],
    yeux: { normaux: "Normaux", gros: "Gros", louche: "Louche", clin: "Clin d'œil", fatigue: "Fatigué", etoiles: "Étoiles", rieurs: "Rieurs", coeurs: "Cœurs", cils: "Cils", petits: "Petits" },
    bouche: { sourire: "Sourire", rire: "Rire", langue: "Langue", dents: "Dents", oh: "Oh !", moue: "Moue", bisou: "Bisou", dent: "Une dent", canines: "Vampire" },
    defauts: {
      papa: { peau: "#f0c49a", cheveux: "court", cc: "#8a5a34", barbe: "non", lunettes: "non", haut: "#1d5f7a", acc: "non", taille: "adulte" },
      maman: { peau: "#f0c49a", cheveux: "long", cc: "#5a3320", barbe: "non", lunettes: "non", haut: "#e86a5c", acc: "non", taille: "adulte" },
      isao: { peau: "#f0c49a", cheveux: "frange", cc: "#8a5a34", barbe: "non", lunettes: "non", haut: "#f2b632", acc: "non", taille: "enfant" }
    }
  };

  // Yeux et bouches rigolos (humains et animaux)
  function yeuxF(x, y, e, type, fond) {
    const w = (cx) => `<circle cx="${cx}" cy="${y}" r="5.6" fill="#fff" stroke="${K.en}" stroke-width="1.6"/>`;
    switch (type) {
      case "gros": return w(x - e) + w(x + e) + `<circle cx="${x - e + 1}" cy="${y + 1.4}" r="2.8" fill="${K.en}"/><circle cx="${x + e + 1}" cy="${y + 1.4}" r="2.8" fill="${K.en}"/>`;
      case "louche": return w(x - e) + w(x + e) + `<circle cx="${x - e + 2.6}" cy="${y + .6}" r="2.4" fill="${K.en}"/><circle cx="${x + e - 2.6}" cy="${y + .6}" r="2.4" fill="${K.en}"/>`;
      case "clin": return `<circle cx="${x - e}" cy="${y}" r="2.8" fill="${K.en}"/><path d="M${x + e - 4} ${y + 1} q4 -5 8 0" fill="none" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/>`;
      case "fatigue": return R(2, (i) => { const cx = x + (i ? e : -e); return `<circle cx="${cx}" cy="${y + .8}" r="3" fill="${K.en}"/><path d="M${cx - 4.2} ${y + .6} a4.2 4.2 0 0 1 8.4 0z" fill="${fond}"/><path d="M${cx - 4.4} ${y + .6} h8.8" stroke="${K.en}" stroke-width="1.8" stroke-linecap="round"/>`; });
      case "etoiles": return etoileOeil(x - e, y) + etoileOeil(x + e, y);
      case "rieurs": return `<path d="M${x - e - 4} ${y + 1.5} q4 -6 8 0 M${x + e - 4} ${y + 1.5} q4 -6 8 0" fill="none" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/>`;
      case "coeurs": return coeurOeil(x - e, y - 3) + coeurOeil(x + e, y - 3);
      case "cils": return `<circle cx="${x - e}" cy="${y}" r="2.9" fill="${K.en}"/><circle cx="${x + e}" cy="${y}" r="2.9" fill="${K.en}"/><path d="M${x - e - 4} ${y - 3} l-2.5 -2.5 M${x - e - 1.5} ${y - 4} l-1 -3.2 M${x + e + 4} ${y - 3} l2.5 -2.5 M${x + e + 1.5} ${y - 4} l1 -3.2" stroke="${K.en}" stroke-width="1.6" stroke-linecap="round"/>`;
      case "petits": return `<circle cx="${x - e}" cy="${y}" r="1.7" fill="${K.en}"/><circle cx="${x + e}" cy="${y}" r="1.7" fill="${K.en}"/>`;
      case "fache": return `<circle cx="${x - e}" cy="${y + 1}" r="2.6" fill="${K.en}"/><circle cx="${x + e}" cy="${y + 1}" r="2.6" fill="${K.en}"/><path d="M${x - e - 5} ${y - 6} l9 3 M${x + e + 5} ${y - 6} l-9 3" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/>`;
      default: return `<circle cx="${x - e}" cy="${y}" r="2.8" fill="${K.en}"/><circle cx="${x + e}" cy="${y}" r="2.8" fill="${K.en}"/>`;
    }
  }
  function boucheF(x, y, type) {
    switch (type) {
      case "rire": return `<path d="M${x - 10} ${y - 1} h20 a10 10 0 0 1 -20 0z" fill="${K.en}"/><path d="M${x - 5} ${y + 7.5} a5 3.6 0 0 1 10 0z" fill="${K.co}"/>`;
      case "langue": return `<path d="M${x - 8} ${y} q8 8 16 0z" fill="${K.bl}" stroke="${K.en}" stroke-width="2.2" stroke-linejoin="round"/><path d="M${x + 1} ${y + 3} h7 v5 a3.5 3.5 0 0 1 -7 0z" fill="${K.ro}" stroke="${K.en}" stroke-width="1.5"/>`;
      case "dents": return `<rect x="${x - 4.2}" y="${y + 1.6}" width="4.2" height="5.6" rx="1" fill="#fff" stroke="${K.en}" stroke-width="1.4"/><rect x="${x}" y="${y + 1.6}" width="4.2" height="5.6" rx="1" fill="#fff" stroke="${K.en}" stroke-width="1.4"/><path d="M${x - 8} ${y} q8 6 16 0" fill="none" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/>`;
      case "oh": return `<ellipse cx="${x}" cy="${y + 3}" rx="4" ry="5" fill="${K.en}"/>`;
      case "triste": return `<path d="M${x - 7} ${y + 5} q7 -7 14 0" fill="none" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/>`;
      case "moue": return `<path d="M${x - 5} ${y + 3} h10" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x + 5} ${y + 3} q2 -1 2.5 -3" fill="none" stroke="${K.en}" stroke-width="2" stroke-linecap="round"/>`;
      case "bisou": return `<path d="M${x - 1} ${y - 1} q5 1 2 3.4 q4 2 -1 4" fill="none" stroke="${K.en}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x + 10} ${y - 4} l-3 -3 a1.8 1.8 0 0 1 3 -2.4 a1.8 1.8 0 0 1 3 2.4z" fill="${K.ro}"/>`;
      case "dent": return `<path d="M${x - 8} ${y} q8 8 16 0z" fill="${K.en}"/><rect x="${x - 4}" y="${y - .2}" width="4" height="3.6" rx=".8" fill="#fff"/>`;
      case "canines": return `<path d="M${x - 9} ${y} q9 8 18 0z" fill="${K.en}"/><path d="M${x - 6} ${y + .4} l1.6 4 l1.6 -4z M${x + 3} ${y + .4} l1.6 4 l1.6 -4z" fill="#fff"/>`;
      case "ondule": return `<path d="M${x - 9} ${y + 3} q2.25 -3 4.5 0 q2.25 3 4.5 0 q2.25 -3 4.5 0 q2.25 3 4.5 0" fill="none" stroke="${K.en}" stroke-width="2.2" stroke-linecap="round"/>`;
      default: return `<path d="M${x - 8} ${y} q8 8 16 0z" fill="${K.bl}" stroke="${K.en}" stroke-width="2.2" stroke-linejoin="round"/>`;
    }
  }
  const extras = (g, cx, ye, e) => (g.larme ? `<path d="M${cx - e - 2} ${ye + 5} q-3 6 0 8 q3 -2 0 -8z" fill="${K.ci}" stroke="${K.te}" stroke-width=".8"/>` : "")
    + (g.zz ? `<text x="${cx + 18}" y="${ye - 14}" font-size="13" font-family="Fredoka,sans-serif" font-weight="700" fill="${K.te}">z</text><text x="${cx + 26}" y="${ye - 22}" font-size="9" font-family="Fredoka,sans-serif" font-weight="700" fill="${K.te}">z</text>` : "")
    + (g.coeur ? `<path d="M${cx + 24} ${ye - 10} l-5 -5 a3 3 0 0 1 5 -4 a3 3 0 0 1 5 4z" fill="${K.ro}"/>` : "");
  const etiquette = (nom) => {
    if (!nom) return "";
    const w = nom.length * 7 + 12;
    return `<g transform="rotate(-4 50 90)"><rect x="${50 - w / 2}" y="81" width="${w}" height="16" rx="5" fill="${K.bl}" stroke="rgba(16,38,46,.15)"/><text x="50" y="93.2" text-anchor="middle" font-size="12" font-family="Fredoka,sans-serif" font-weight="700" fill="${K.en}">${nom}</text></g>`;
  };
  // Sourcils, joues, nez, motif du haut, objets au cou
  function sourcilsF(g, cx, ye, e, col) {
    const y = ye - 7.5;
    switch (g.sourcils) {
      case "fins": return `<path d="M${cx - e - 4} ${y + 1} q4 -3 8 0 M${cx + e - 4} ${y + 1} q4 -3 8 0" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round"/>`;
      case "epais": return `<path d="M${cx - e - 5} ${y + 1} q5 -3.5 10 -.5 M${cx + e - 5} ${y + .5} q5 -3 10 .5" fill="none" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>`;
      case "mono": return `<path d="M${cx - e - 6} ${y + 1} q${e + 6} -5 ${2 * e + 12} 0" fill="none" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>`;
      case "hauts": return `<path d="M${cx - e - 4} ${y - 3} q4 -4 8 0 M${cx + e - 4} ${y - 3} q4 -4 8 0" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`;
      default: return "";
    }
  }
  function jouesF(g, cx, y, e, r = 3.6) {
    if (g.joues === "non") return "";
    if (g.joues === "rousseur") return joues(cx, y, e, r * .8) + R0(6, (i) => `<circle cx="${cx + (i < 3 ? -e : e) + [-3, 0, 3][i % 3]}" cy="${y - 2 + (i % 3 === 1 ? -1.6 : 0)}" r=".9" fill="#a0673a"/>`);
    if (g.joues === "soleil") return `<path d="M${cx - e - 4} ${y - 1} Q${cx} ${y - 6} ${cx + e + 4} ${y - 1}" stroke="${K.co}" stroke-width="5.5" stroke-linecap="round" fill="none" opacity=".55"/>` + joues(cx, y, e, r * 1.2);
    return joues(cx, y, e, r);
  }
  function nezF(g, cx, y, pe) {
    switch (g.nez) {
      case "point": return `<circle cx="${cx}" cy="${y}" r="1.6" fill="${K.en}" opacity=".55"/>`;
      case "rond": return `<circle cx="${cx}" cy="${y}" r="3.4" fill="${pe}" stroke="rgba(0,0,0,.18)" stroke-width="1.3"/>`;
      case "long": return `<path d="M${cx - 1} ${y - 6} q8 6 1 8" fill="${pe}" stroke="rgba(0,0,0,.25)" stroke-width="1.3" stroke-linecap="round"/>`;
      case "clown": return `<circle cx="${cx}" cy="${y}" r="4.6" fill="#e33b3b"/><circle cx="${cx - 1.5}" cy="${y - 1.6}" r="1.3" fill="#fff" opacity=".8"/>`;
      default: return "";
    }
  }
  let nClip = 0;
  function motifF(g, enf) {
    if (!g.motif || g.motif === "uni") return "";
    const id = "hc" + (++nClip) + Math.random().toString(36).slice(2, 6);
    const forme = enf ? "M27 100 L32 74 Q50 67 68 74 L73 100z" : "M20 100 L26 66 Q50 58 74 66 L80 100z";
    let m = "";
    if (g.motif === "rayures") m = R0(8, (i) => `<rect x="10" y="${60 + i * 6}" width="80" height="3" fill="#fff" opacity=".55"/>`);
    if (g.motif === "pois") m = R0(18, (i) => `<circle cx="${20 + (i % 6) * 12 + (Math.floor(i / 6) % 2) * 6}" cy="${66 + Math.floor(i / 6) * 11}" r="2.6" fill="#fff" opacity=".7"/>`);
    if (g.motif === "fleurs") m = R0(6, (i) => { const x = 26 + (i % 3) * 22 + (i > 2 ? 10 : 0), y = i > 2 ? 90 : 76; return R0(5, (j) => `<circle cx="${x + Math.cos(j * 1.256) * 3.6}" cy="${y + Math.sin(j * 1.256) * 3.6}" r="2.8" fill="${i % 2 ? K.ro : K.mo}"/>`) + `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`; });
    if (g.motif === "etoiles") m = R0(7, (i) => { const x = 26 + (i % 4) * 16 + (i > 3 ? 8 : 0), y = i > 3 ? 92 : 78; return `<path d="M${x} ${y - 4} l1.2 2.6 l2.8 .4 l-2 2 l.5 2.8 l-2.5 -1.3 l-2.5 1.3 l.5 -2.8 l-2 -2 l2.8 -.4z" fill="${K.mo}"/>`; });
    return `<clipPath id="${id}"><path d="${forme}"/></clipPath><g clip-path="url(#${id})">${m}</g>`;
  }
  function couF(g, enf) {
    const y = enf ? 72 : 64, l = enf ? 13 : 17;
    switch (g.cou) {
      case "collier": return R0(9, (i) => { const a = Math.PI * (.1 + i * .1); return `<circle cx="${50 - Math.cos(a) * l}" cy="${y - 2 + Math.sin(a) * 9}" r="3.6" fill="${[K.ro, K.mo, K.co][i % 3]}"/>`; });
      case "noeud": return `<path d="M50 ${y + 2} l-8 -5 v10z M50 ${y + 2} l8 -5 v10z" fill="${K.co}"/><circle cx="50" cy="${y + 2}" r="2.6" fill="${K.or}"/>`;
      case "echarpe": return `<path d="M${50 - l} ${y - 2} q${l} 8 ${2 * l} 0 l0 6 q-${l} 8 -${2 * l} 0z" fill="${K.ro}"/><rect x="${50 + l - 9}" y="${y + 2}" width="7" height="${enf ? 16 : 20}" rx="2" fill="${K.ro}" transform="rotate(-8 ${50 + l - 5} ${y + 2})"/>`;
      case "appareil": return `<path d="M${50 - l + 2} ${y - 3} L44 ${y + 12} M${50 + l - 2} ${y - 3} L56 ${y + 12}" stroke="${K.en}" stroke-width="1.6" fill="none"/><rect x="40" y="${y + 10}" width="20" height="13" rx="3" fill="#3b3f4a"/><circle cx="50" cy="${y + 16.5}" r="4.3" fill="#7fc4d8" stroke="#fff" stroke-width="1.6"/><rect x="42" y="${y + 8}" width="5" height="3" rx="1" fill="#3b3f4a"/>`;
      case "sac": return `<path d="M${50 - l + 3} ${y - 2} q-2 14 1 ${enf ? 28 : 36} M${50 + l - 3} ${y - 2} q2 14 -1 ${enf ? 28 : 36}" stroke="${K.oc}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      default: return "";
    }
  }

  // Animaux : oreilles derrière la tête (f), museau / taches devant (d), réglages des yeux et de la bouche
  const CLAIR = "#f6e3c4";
  const ANIMAUX = {
    singe: { pel: "#a0673a", f: (cx, cy, r, p) => `<circle cx="${cx - r}" cy="${cy + 2}" r="${r * .42}" fill="${p}"/><circle cx="${cx + r}" cy="${cy + 2}" r="${r * .42}" fill="${p}"/><circle cx="${cx - r}" cy="${cy + 2}" r="${r * .24}" fill="${CLAIR}"/><circle cx="${cx + r}" cy="${cy + 2}" r="${r * .24}" fill="${CLAIR}"/>`,
      d: (cx, cy, r) => `<circle cx="${cx - 7}" cy="${cy + 1}" r="${r * .4}" fill="${CLAIR}"/><circle cx="${cx + 7}" cy="${cy + 1}" r="${r * .4}" fill="${CLAIR}"/><ellipse cx="${cx}" cy="${cy + r * .55}" rx="${r * .62}" ry="${r * .4}" fill="${CLAIR}"/><circle cx="${cx - 2.5}" cy="${cy + 8}" r="1.3" fill="${K.en}"/><circle cx="${cx + 2.5}" cy="${cy + 8}" r="1.3" fill="${K.en}"/>`, bo: 3 },
    chat: { pel: "#e8962c", f: (cx, cy, r, p) => `<path d="M${cx - r * .98} ${cy - r * .1} L${cx - r * .82} ${cy - r * 1.4} L${cx - r * .15} ${cy - r * .9}z M${cx + r * .98} ${cy - r * .1} L${cx + r * .82} ${cy - r * 1.4} L${cx + r * .15} ${cy - r * .9}z" fill="${p}"/><path d="M${cx - r * .78} ${cy - r * .5} L${cx - r * .74} ${cy - r * 1.1} L${cx - r * .4} ${cy - r * .85}z M${cx + r * .78} ${cy - r * .5} L${cx + r * .74} ${cy - r * 1.1} L${cx + r * .4} ${cy - r * .85}z" fill="${K.ro}"/>`,
      d: (cx, cy) => `<path d="M${cx - 3} ${cy + 7} h6 l-3 3z" fill="${K.ro}"/><path d="M${cx - 9} ${cy + 10} l-13 -2 M${cx - 9} ${cy + 12} l-13 3 M${cx + 9} ${cy + 10} l13 -2 M${cx + 9} ${cy + 12} l13 3" stroke="${K.en}" stroke-width="1.4" stroke-linecap="round"/>`, bo: 2 },
    grenouille: { pel: "#7fb86e", tete: (cx, cy, r, p) => `<ellipse cx="${cx}" cy="${cy + 3}" rx="${r * 1.18}" ry="${r * .88}" fill="${p}"/>`,
      f: (cx, cy, r, p) => `<circle cx="${cx - r * .58}" cy="${cy - r * .55}" r="${r * .42}" fill="${p}"/><circle cx="${cx + r * .58}" cy="${cy - r * .55}" r="${r * .42}" fill="${p}"/>`,
      d: (cx, cy, r) => `<circle cx="${cx - r * .58}" cy="${cy - r * .55}" r="${r * .3}" fill="#fff"/><circle cx="${cx + r * .58}" cy="${cy - r * .55}" r="${r * .3}" fill="#fff"/><circle cx="${cx - 2.5}" cy="${cy + 5}" r="1.2" fill="${K.en}"/><circle cx="${cx + 2.5}" cy="${cy + 5}" r="1.2" fill="${K.en}"/>`,
      oeil: (cy, r) => cy - r * .55, ecart: (r) => r * .58, bo: 1 },
    cochon: { pel: "#f7b2c0", f: (cx, cy, r, p) => `<path d="M${cx - r * .9} ${cy - r * .4} L${cx - r * 1.05} ${cy - r * 1.25} L${cx - r * .25} ${cy - r * .85}z M${cx + r * .9} ${cy - r * .4} L${cx + r * 1.05} ${cy - r * 1.25} L${cx + r * .25} ${cy - r * .85}z" fill="${p}"/>`,
      d: (cx, cy, p) => `<ellipse cx="${cx}" cy="${cy + 8}" rx="8" ry="5.5" fill="${K.ro}" opacity=".55"/><ellipse cx="${cx - 2.6}" cy="${cy + 8}" rx="1.4" ry="2" fill="${K.en}"/><ellipse cx="${cx + 2.6}" cy="${cy + 8}" rx="1.4" ry="2" fill="${K.en}"/>`, bo: 6 },
    ours: { pel: "#a0673a", f: (cx, cy, r, p) => `<circle cx="${cx - r * .75}" cy="${cy - r * .75}" r="${r * .36}" fill="${p}"/><circle cx="${cx + r * .75}" cy="${cy - r * .75}" r="${r * .36}" fill="${p}"/><circle cx="${cx - r * .75}" cy="${cy - r * .75}" r="${r * .18}" fill="${CLAIR}"/><circle cx="${cx + r * .75}" cy="${cy - r * .75}" r="${r * .18}" fill="${CLAIR}"/>`,
      d: (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy + r * .5}" rx="${r * .5}" ry="${r * .36}" fill="${CLAIR}"/><ellipse cx="${cx}" cy="${cy + 6.5}" rx="3.6" ry="2.6" fill="${K.en}"/>`, bo: 3 },
    lapin: { pel: "#f4ead2", f: (cx, cy, r, p) => R(2, (i) => `<g transform="rotate(${i ? 12 : -12} ${cx} ${cy})"><rect x="${cx + (i ? r * .15 : -r * .65)}" y="${cy - r * 2}" width="${r * .5}" height="${r * 1.6}" rx="${r * .25}" fill="${p}"/><rect x="${cx + (i ? r * .27 : -r * .53)}" y="${cy - r * 1.8}" width="${r * .26}" height="${r * 1.1}" rx="${r * .13}" fill="${K.ro}" opacity=".7"/></g>`),
      d: (cx, cy) => `<path d="M${cx - 2.5} ${cy + 7} h5 l-2.5 2.6z" fill="${K.ro}"/>`, bo: 2 },
    canard: { pel: "#f2b632", f: (cx, cy, r, p) => `<path d="M${cx - 2} ${cy - r + 2} q-4 -12 4 -12 q-6 4 0 12z M${cx + 2} ${cy - r + 2} q6 -10 12 -6 q-8 0 -10 6z" fill="${p}"/>`,
      d: (cx, cy) => `<path d="M${cx - 11} ${cy + 9} q11 -7 22 0 q-11 9 -22 0z" fill="${K.or}"/><path d="M${cx - 10} ${cy + 9.2} q10 2 20 0" stroke="rgba(0,0,0,.25)" stroke-width="1.4" fill="none"/>`, sansBouche: true },
    chien: { pel: "#c98a5a", f: (cx, cy, r) => `<ellipse cx="${cx - r * .95}" cy="${cy + 2}" rx="${r * .32}" ry="${r * .7}" fill="#8a5a34" transform="rotate(18 ${cx - r * .95} ${cy + 2})"/><ellipse cx="${cx + r * .95}" cy="${cy + 2}" rx="${r * .32}" ry="${r * .7}" fill="#8a5a34" transform="rotate(-18 ${cx + r * .95} ${cy + 2})"/>`,
      d: (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy + r * .5}" rx="${r * .52}" ry="${r * .38}" fill="${CLAIR}"/><ellipse cx="${cx}" cy="${cy + 6}" rx="4" ry="3" fill="${K.en}"/><circle cx="${cx + 8}" cy="${cy - 6}" r="5" fill="#8a5a34" opacity=".6"/>`, bo: 3 },
    renard: { pel: "#e8642c", f: (cx, cy, r, p) => `<path d="M${cx - r * .95} ${cy - r * .1} L${cx - r * .75} ${cy - r * 1.6} L${cx - r * .1} ${cy - r * .9}z M${cx + r * .95} ${cy - r * .1} L${cx + r * .75} ${cy - r * 1.6} L${cx + r * .1} ${cy - r * .9}z" fill="${p}"/><path d="M${cx - r * .8} ${cy - r * 1.2} L${cx - r * .75} ${cy - r * 1.6} L${cx - r * .55} ${cy - r * 1.3}z M${cx + r * .8} ${cy - r * 1.2} L${cx + r * .75} ${cy - r * 1.6} L${cx + r * .55} ${cy - r * 1.3}z" fill="${K.en}"/>`,
      d: (cx, cy, r) => `<path d="M${cx - r} ${cy + 1} Q${cx - r * .4} ${cy - 2} ${cx} ${cy + 6} Q${cx + r * .4} ${cy - 2} ${cx + r} ${cy + 1} Q${cx + r * .7} ${cy + r} ${cx} ${cy + r} Q${cx - r * .7} ${cy + r} ${cx - r} ${cy + 1}z" fill="#fffdf7"/><ellipse cx="${cx}" cy="${cy + 6}" rx="3.2" ry="2.4" fill="${K.en}"/>`, bo: 3 },
    tigre: { pel: "#e8962c", f: (cx, cy, r, p) => `<circle cx="${cx - r * .78}" cy="${cy - r * .72}" r="${r * .3}" fill="${p}"/><circle cx="${cx + r * .78}" cy="${cy - r * .72}" r="${r * .3}" fill="${p}"/><circle cx="${cx - r * .78}" cy="${cy - r * .72}" r="${r * .15}" fill="${K.en}"/><circle cx="${cx + r * .78}" cy="${cy - r * .72}" r="${r * .15}" fill="${K.en}"/>`,
      d: (cx, cy, r) => `<path d="M${cx - 4} ${cy - r + 1} l1 7 M${cx} ${cy - r} l0 8 M${cx + 4} ${cy - r + 1} l-1 7 M${cx - r + 1} ${cy - 2} l7 2 M${cx - r + 2} ${cy + 5} l6 0 M${cx + r - 1} ${cy - 2} l-7 2 M${cx + r - 2} ${cy + 5} l-6 0" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="${cx}" cy="${cy + r * .5}" rx="${r * .45}" ry="${r * .32}" fill="#fffdf7"/><path d="M${cx - 3} ${cy + 6} h6 l-3 3z" fill="${K.ro}"/>`, bo: 2 },
    panda: { pel: "#f4f1ea", f: (cx, cy, r) => `<circle cx="${cx - r * .78}" cy="${cy - r * .74}" r="${r * .34}" fill="#3b3f4a"/><circle cx="${cx + r * .78}" cy="${cy - r * .74}" r="${r * .34}" fill="#3b3f4a"/>`,
      d: (cx, cy) => `<ellipse cx="${cx - 8}" cy="${cy + 1.5}" rx="6.5" ry="5" fill="#3b3f4a" transform="rotate(-25 ${cx - 8} ${cy + 1.5})"/><ellipse cx="${cx + 8}" cy="${cy + 1.5}" rx="6.5" ry="5" fill="#3b3f4a" transform="rotate(25 ${cx + 8} ${cy + 1.5})"/><circle cx="${cx - 8}" cy="${cy + 1}" r="3.8" fill="#fff"/><circle cx="${cx + 8}" cy="${cy + 1}" r="3.8" fill="#fff"/><ellipse cx="${cx}" cy="${cy + 8}" rx="3.2" ry="2.3" fill="${K.en}"/>`, bo: 3 },
    koala: { pel: "#9a9590", f: (cx, cy, r, p) => `<circle cx="${cx - r * .95}" cy="${cy - r * .45}" r="${r * .5}" fill="${p}"/><circle cx="${cx + r * .95}" cy="${cy - r * .45}" r="${r * .5}" fill="${p}"/><circle cx="${cx - r * .95}" cy="${cy - r * .45}" r="${r * .3}" fill="#f4ead2"/><circle cx="${cx + r * .95}" cy="${cy - r * .45}" r="${r * .3}" fill="#f4ead2"/>`,
      d: (cx, cy) => `<ellipse cx="${cx}" cy="${cy + 6}" rx="5" ry="6.5" fill="#3b3f4a"/>`, bo: 5 },
    souris: { pel: "#b8b3aa", f: (cx, cy, r, p) => `<circle cx="${cx - r * .85}" cy="${cy - r * .8}" r="${r * .55}" fill="${p}"/><circle cx="${cx + r * .85}" cy="${cy - r * .8}" r="${r * .55}" fill="${p}"/><circle cx="${cx - r * .85}" cy="${cy - r * .8}" r="${r * .36}" fill="${K.ro}" opacity=".6"/><circle cx="${cx + r * .85}" cy="${cy - r * .8}" r="${r * .36}" fill="${K.ro}" opacity=".6"/>`,
      d: (cx, cy) => `<circle cx="${cx}" cy="${cy + 7}" r="2.6" fill="${K.ro}"/><path d="M${cx - 6} ${cy + 8} l-12 -3 M${cx - 6} ${cy + 10} l-12 2 M${cx + 6} ${cy + 8} l12 -3 M${cx + 6} ${cy + 10} l12 2" stroke="${K.en}" stroke-width="1.2" stroke-linecap="round"/>`, bo: 2 },
    pingouin: { pel: "#3b3f4a", d: (cx, cy, r) => `<path d="M${cx} ${cy - r * .35} Q${cx - r * .5} ${cy - r * .75} ${cx - r * .82} ${cy - r * .1} Q${cx - r * .9} ${cy + r * .8} ${cx} ${cy + r * .92} Q${cx + r * .9} ${cy + r * .8} ${cx + r * .82} ${cy - r * .1} Q${cx + r * .5} ${cy - r * .75} ${cx} ${cy - r * .35}z" fill="#fffdf7"/><path d="M${cx - 6} ${cy + 7} q6 -4 12 0 q-6 6 -12 0z" fill="${K.oc}"/>`, sansBouche: true },
    paresseux: { pel: "#b59a7a", d: (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy + 3}" rx="${r * .86}" ry="${r * .72}" fill="${CLAIR}"/><ellipse cx="${cx - 8}" cy="${cy + 3}" rx="6.5" ry="4.6" fill="#6b4f3a" transform="rotate(-18 ${cx - 8} ${cy + 3})"/><ellipse cx="${cx + 8}" cy="${cy + 3}" rx="6.5" ry="4.6" fill="#6b4f3a" transform="rotate(18 ${cx + 8} ${cy + 3})"/><ellipse cx="${cx}" cy="${cy + 8}" rx="3" ry="2.2" fill="${K.en}"/>`, clairYeux: true, bo: 3 },
    lama: { pel: "#f4ead2", f: (cx, cy, r, p) => `<path d="M${cx - r * .7} ${cy - r * .5} q-6 -16 2 -20 q4 10 4 18z M${cx + r * .7} ${cy - r * .5} q6 -16 -2 -20 q-4 10 -4 18z" fill="${p}" stroke="rgba(0,0,0,.12)"/>`,
      d: (cx, cy, r, p) => R(5, (i) => `<circle cx="${cx - 10 + i * 5}" cy="${cy - r * .85 - (i % 2) * 3}" r="6" fill="#fffdf7"/>`) + `<ellipse cx="${cx}" cy="${cy + r * .5}" rx="${r * .5}" ry="${r * .36}" fill="#fffdf7"/><path d="M${cx - 3} ${cy + 7} q3 2 6 0" stroke="${K.en}" stroke-width="1.6" fill="none"/>`, bo: 4 }
  };
  function avatarSVG(cfg, nom) {
    const g = cfg || {}, enf = g.taille === "enfant";
    const cx = 50, cy = enf ? 46 : 40, r = enf ? 24 : 21, pe = g.peau || AV.peau[1], cc = g.cheveux === "rase" ? g.cc : (g.cc || AV.cheveuxC[2]);
    let fond = "", devant = "";
    const A = ANIMAUX[g.espece];
    if (A) return animalSVG(g, A, cx, cy, r, enf, nom);
    const calotte = (ligne) => `<path d="M${cx - r - 1} ${cy + 4} A${r + 1} ${r + 1} 0 1 1 ${cx + r + 1} ${cy + 4} Q${cx + r * .7} ${cy - r * ligne} ${cx} ${cy - r * (ligne - .08)} Q${cx - r * .7} ${cy - r * ligne} ${cx - r - 1} ${cy + 4}z" fill="${cc}"/>`;
    switch (g.cheveux) {
      case "court": devant = calotte(.55); break;
      case "frange": devant = `<path d="M${cx - r - 1} ${cy + 4} A${r + 1} ${r + 1} 0 1 1 ${cx + r + 1} ${cy + 4} L${cx + r - 2} ${cy - r * .2} q-6 -4 -10 2 q-6 -6 -12 0 q-6 -6 -12 0 q-4 -6 -10 -2z" fill="${cc}"/>`; break;
      case "degarni": devant = `<path d="M${cx - r - 2} ${cy + 6} Q${cx - r - 4} ${cy - r * .6} ${cx - r * .45} ${cy - r * .85} Q${cx - r * .75} ${cy - r * .3} ${cx - r + 4} ${cy + 6}z M${cx + r + 2} ${cy + 6} Q${cx + r + 4} ${cy - r * .6} ${cx + r * .45} ${cy - r * .85} Q${cx + r * .75} ${cy - r * .3} ${cx + r - 4} ${cy + 6}z" fill="${cc}"/>`; break;
      case "milong": fond = `<rect x="${cx - r - 4}" y="${cy - 6}" width="${2 * r + 8}" height="${r + 8}" rx="9" fill="${cc}"/>`; devant = calotte(.5); break;
      case "long": fond = `<rect x="${cx - r - 5}" y="${cy - 6}" width="${2 * r + 10}" height="${r + 26}" rx="10" fill="${cc}"/>`; devant = calotte(.5); break;
      case "boucles": {
        const R = r + 6, n = 12;
        fond = R0(n, (i) => { const a = Math.PI * (i / (n - 1)) * 1.25 - Math.PI * 1.125; return `<circle cx="${cx + Math.cos(a) * R}" cy="${cy + 4 + Math.sin(a) * R}" r="9" fill="${cc}"/>`; }) + `<circle cx="${cx - r}" cy="${cy + 16}" r="8" fill="${cc}"/><circle cx="${cx + r}" cy="${cy + 16}" r="8" fill="${cc}"/>`;
        devant = R0(5, (i) => `<circle cx="${cx - r * .7 + i * r * .35}" cy="${cy - r * .62 - (i % 2) * 3}" r="7.5" fill="${cc}"/>`); break;
      }
      case "queue": fond = `<path d="M${cx + r - 4} ${cy - r * .5} q${r * .9} 4 ${r * .5} ${r + 8} q-6 -10 -10 -${r * .6}z" fill="${cc}"/>`; devant = calotte(.55); break;
      case "chignon": fond = `<circle cx="${cx}" cy="${cy - r - 4}" r="10" fill="${cc}"/>`; devant = calotte(.55); break;
      case "chauve": devant = `<ellipse cx="${cx - r * .35}" cy="${cy - r * .6}" rx="4" ry="2.4" fill="#fff" opacity=".45" transform="rotate(-25 ${cx - r * .35} ${cy - r * .6})"/>`; break;
      case "meche": devant = calotte(.5) + `<path d="M${cx - r - 1} ${cy - 2} Q${cx - r * .6} ${cy - r * 1.25} ${cx + r * .9} ${cy - r * .7} Q${cx + r * .1} ${cy - r * .55} ${cx - r * .55} ${cy + 1}z" fill="${cc}"/>`; break;
      case "pics": devant = calotte(.6) + R0(7, (i) => { const a = Math.PI * (1.1 + i * .133); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; const xa = cx + Math.cos(a) * (r + 11), ya = cy + Math.sin(a) * (r + 11); const d = .2; return `<path d="M${cx + Math.cos(a - d) * (r - 2)} ${cy + Math.sin(a - d) * (r - 2)} L${xa} ${ya} L${cx + Math.cos(a + d) * (r - 2)} ${cy + Math.sin(a + d) * (r - 2)}z" fill="${cc}"/>`; }); break;
      case "crete": devant = `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy} Q${cx} ${cy - r * .6} ${cx - r} ${cy}z" fill="${cc}" opacity=".3"/><path d="M${cx - 5} ${cy - r + 4} L${cx - 9} ${cy - r - 9} L${cx - 3} ${cy - r - 3} L${cx} ${cy - r - 15} L${cx + 3} ${cy - r - 3} L${cx + 9} ${cy - r - 9} L${cx + 5} ${cy - r + 4}z" fill="${cc}"/>`; break;
      case "afro": fond = `<circle cx="${cx}" cy="${cy - 4}" r="${r + 12}" fill="${cc}"/>`; devant = R0(6, (i) => `<circle cx="${cx - r * .8 + i * r * .32}" cy="${cy - r * .6 - (i % 2) * 3}" r="7" fill="${cc}"/>`); break;
      case "couettes": fond = `<circle cx="${cx - r - 7}" cy="${cy - 4}" r="8.5" fill="${cc}"/><circle cx="${cx + r + 7}" cy="${cy - 4}" r="8.5" fill="${cc}"/><circle cx="${cx - r - 1}" cy="${cy - 2}" r="2.6" fill="${K.ro}"/><circle cx="${cx + r + 1}" cy="${cy - 2}" r="2.6" fill="${K.ro}"/>`; devant = calotte(.5); break;
      case "tresses": fond = R0(8, (i) => `<circle cx="${cx + (i < 4 ? -r - 2 : r + 2)}" cy="${cy + 2 + (i % 4) * 7}" r="4.6" fill="${cc}"/>`) + `<circle cx="${cx - r - 2}" cy="${cy + 30}" r="2.4" fill="${K.ro}"/><circle cx="${cx + r + 2}" cy="${cy + 30}" r="2.4" fill="${K.ro}"/>`; devant = calotte(.5); break;
      case "rase": devant = `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy} Q${cx} ${cy - r * .6} ${cx - r} ${cy}z" fill="${cc}" opacity=".45"/>`; break;
    }
    const { corps, col } = corpsF(g, enf);
    const ye = cy + 3, bo = cy + 11;
    let barbe = "";
    if (g.barbe === "courte") barbe = `<path d="M${cx - r + 1} ${cy + 2} Q${cx - r + 3} ${cy + r + 2} ${cx} ${cy + r + 2} Q${cx + r - 3} ${cy + r + 2} ${cx + r - 1} ${cy + 2} Q${cx + r * .55} ${cy + r * .62} ${cx} ${cy + r * .62} Q${cx - r * .55} ${cy + r * .62} ${cx - r + 1} ${cy + 2}z" fill="${g.cc}" opacity=".6"/>`;
    if (g.barbe === "longue") barbe = `<path d="M${cx - r + 1} ${cy + 2} Q${cx - r + 2} ${cy + r + 14} ${cx} ${cy + r + 16} Q${cx + r - 2} ${cy + r + 14} ${cx + r - 1} ${cy + 2} Q${cx + r * .55} ${cy + r * .62} ${cx} ${cy + r * .6} Q${cx - r * .55} ${cy + r * .62} ${cx - r + 1} ${cy + 2}z" fill="${g.cc}"/>`;
    if (g.barbe === "naissante") barbe = `<path d="M${cx - r + 1} ${cy + 2} Q${cx - r + 3} ${cy + r + 2} ${cx} ${cy + r + 2} Q${cx + r - 3} ${cy + r + 2} ${cx + r - 1} ${cy + 2} Q${cx + r * .55} ${cy + r * .62} ${cx} ${cy + r * .62} Q${cx - r * .55} ${cy + r * .62} ${cx - r + 1} ${cy + 2}z" fill="${g.cc}" opacity=".25"/>`;
    if (g.barbe === "bouc") barbe = `<path d="M${cx - 5} ${bo + 5} q5 12 10 0 q-5 2 -10 0z" fill="${g.cc}"/>`;
    if (g.barbe === "collier") barbe = `<path d="M${cx - r + .5} ${cy + 1} Q${cx - r + 3} ${cy + r + 2} ${cx} ${cy + r + 2} Q${cx + r - 3} ${cy + r + 2} ${cx + r - .5} ${cy + 1} Q${cx + r - 6} ${cy + r - 3} ${cx} ${cy + r - 3} Q${cx - r + 6} ${cy + r - 3} ${cx - r + .5} ${cy + 1}z" fill="${g.cc}"/>`;
    if (g.barbe === "guidon") barbe = `<path d="M${cx} ${bo - 3} q-8 -3 -12 1 q-3 -1 -4 -5 q-1 6 4 7 q6 0 12 -1 q6 1 12 1 q5 -1 4 -7 q-1 4 -4 5 q-4 -4 -12 -1z" fill="${g.cc}"/>`;
    if (g.barbe === "moustache") barbe = `<path d="M${cx} ${bo - 3} q-7 -3 -11 2 q6 1 11 -1 q5 2 11 1 q-4 -5 -11 -2z" fill="${g.cc}"/>`;
    const bouche = boucheF(cx, bo, g.bouche);
    const lun = lunettesF(g, cx, ye), acc = accF(g, cx, cy, r);
    return c(fond + corps + col + couF(g, enf) + `<circle cx="${cx - r}" cy="${cy + 4}" r="4.5" fill="${pe}"/><circle cx="${cx + r}" cy="${cy + 4}" r="4.5" fill="${pe}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${pe}"/>` + barbe + devant + acc)
      + yeuxF(cx, ye, 8, g.yeux, pe) + sourcilsF(g, cx, ye, 8, g.cheveux === "chauve" ? "#5a3320" : cc) + jouesF(g, cx, ye + 6, 14) + nezF(g, cx, cy + 7.5, pe) + bouche + lun + extras(g, cx, ye, 8) + etiquette(nom);
  }
  function corpsF(g, enf) {
    const corps = (enf ? `<path d="M27 100 L32 74 Q50 67 68 74 L73 100z" fill="${g.haut}"/>` : `<path d="M20 100 L26 66 Q50 58 74 66 L80 100z" fill="${g.haut}"/>`) + motifF(g, enf);
    const col = enf ? `<path d="M43 71 q7 4 14 0" stroke="rgba(0,0,0,.18)" stroke-width="3" fill="none"/>` : `<path d="M41 63 q9 6 18 0" stroke="rgba(0,0,0,.18)" stroke-width="3" fill="none"/>`;
    return { corps, col };
  }
  function lunettesF(g, cx, ye) {
    let lun = "";
    if (g.lunettes === "rondes") lun = `<g fill="none" stroke="${K.en}" stroke-width="2"><circle cx="${cx - 8}" cy="${ye}" r="6"/><circle cx="${cx + 8}" cy="${ye}" r="6"/><path d="M${cx - 2} ${ye} h4"/></g>`;
    if (g.lunettes === "carrees") lun = `<g fill="none" stroke="${K.en}" stroke-width="2"><rect x="${cx - 15}" y="${ye - 5}" width="12" height="10" rx="2"/><rect x="${cx + 3}" y="${ye - 5}" width="12" height="10" rx="2"/><path d="M${cx - 3} ${ye} h6"/></g>`;
    if (g.lunettes === "soleil") lun = `<g fill="${K.en}"><rect x="${cx - 16}" y="${ye - 5}" width="13" height="10" rx="4"/><rect x="${cx + 3}" y="${ye - 5}" width="13" height="10" rx="4"/><path d="M${cx - 3} ${ye - 2} h6 v2 h-6z"/></g>`;
    if (g.lunettes === "coeurs") lun = `<g fill="${K.ro}" stroke="${K.en}" stroke-width="1.4" opacity=".92">${[-8, 8].map((d) => `<path d="M${cx + d} ${ye + 6} l-7 -7 a3.8 3.8 0 0 1 7 -5 a3.8 3.8 0 0 1 7 5z"/>`).join("")}</g><path d="M${cx - 1} ${ye - 2} h2" stroke="${K.en}" stroke-width="2"/>`;
    if (g.lunettes === "etoiles") lun = `<g fill="${K.mo}" stroke="${K.en}" stroke-width="1.4" opacity=".95">${[-8, 8].map((d) => `<path d="M${cx + d} ${ye - 8} l2.4 5 l5.4 .7 l-4 3.8 l1 5.4 l-4.8 -2.6 l-4.8 2.6 l1 -5.4 l-4 -3.8 l5.4 -.7z"/>`).join("")}</g>`;
    if (g.lunettes === "plongee") lun = `<path d="M${cx - 22} ${ye - 1} h44" stroke="${K.ro}" stroke-width="3.5"/><rect x="${cx - 17}" y="${ye - 7}" width="34" height="14" rx="6" fill="#7fc4d8" fill-opacity=".55" stroke="${K.te}" stroke-width="2.4"/><path d="M${cx + 19} ${ye + 2} v-18 q0 -4 4 -4" fill="none" stroke="${K.mo}" stroke-width="3.5" stroke-linecap="round"/>`;
    if (g.lunettes === "monocle") lun = `<circle cx="${cx + 8}" cy="${ye}" r="6" fill="#fff" fill-opacity=".25" stroke="${K.mo}" stroke-width="2"/><path d="M${cx + 13} ${ye + 4} q3 10 -2 16" fill="none" stroke="${K.mo}" stroke-width="1.2"/>`;
    return lun;
  }
  function accF(g, cx, cy, r) {
    let acc = "";
    if (g.acc === "chapeau") acc = `<ellipse cx="${cx}" cy="${cy - r * .55}" rx="${r + 12}" ry="6" fill="${K.mo}"/><path d="M${cx - r * .7} ${cy - r * .55} a${r * .7} ${r * .6} 0 0 1 ${r * 1.4} 0z" fill="${K.oc}"/><rect x="${cx - r * .7}" y="${cy - r * .75}" width="${r * 1.4}" height="4" fill="${K.co}"/>`;
    if (g.acc === "casquette") acc = `<path d="M${cx - r} ${cy - r * .3} a${r} ${r * .85} 0 0 1 ${2 * r} 0z" fill="${K.ve}"/><path d="M${cx + r * .4} ${cy - r * .35} h${r * .9} a4 4 0 0 1 0 7 h-${r * .9}z" fill="${K.ve}"/>`;
    if (g.acc === "fleur") acc = R0(5, (i) => `<circle cx="${cx + r * .78}" cy="${cy - r * .9}" r="5" fill="${K.ro}" transform="rotate(${i * 72} ${cx + r * .78} ${cy - r * .62})"/>`) + `<circle cx="${cx + r * .78}" cy="${cy - r * .62}" r="4.5" fill="${K.mo}"/>`;
    const h = cy - r; // haut de la tête
    if (g.acc === "explorateur") acc = `<ellipse cx="${cx}" cy="${cy - r * .5}" rx="${r + 9}" ry="5" fill="#d9c08a"/><path d="M${cx - r * .82} ${cy - r * .5} a${r * .82} ${r * .75} 0 0 1 ${r * 1.64} 0z" fill="#e6d3a3"/><rect x="${cx - r * .82}" y="${cy - r * .66}" width="${r * 1.64}" height="3.4" fill="${K.br}"/><circle cx="${cx}" cy="${h - 3}" r="2" fill="#d9c08a"/>`;
    if (g.acc === "conique") acc = `<path d="M${cx - r - 14} ${cy - r * .3} L${cx} ${h - 16} L${cx + r + 14} ${cy - r * .3} Q${cx} ${cy - r * .05} ${cx - r - 14} ${cy - r * .3}z" fill="#e8cf8a"/><path d="M${cx} ${h - 16} L${cx - 10} ${cy - r * .2} M${cx} ${h - 16} L${cx + 10} ${cy - r * .2} M${cx} ${h - 16} L${cx} ${cy - r * .15}" stroke="#c9a85a" stroke-width="1.2"/>`;
    if (g.acc === "couronne") acc = `<path d="M${cx - 13} ${h + 6} L${cx - 15} ${h - 10} L${cx - 7} ${h - 2} L${cx} ${h - 13} L${cx + 7} ${h - 2} L${cx + 15} ${h - 10} L${cx + 13} ${h + 6}z" fill="${K.mo}" stroke="${K.oc}" stroke-width="1.6"/><circle cx="${cx}" cy="${h}" r="2.2" fill="${K.ro}"/>`;
    if (g.acc === "helice") acc = `<path d="M${cx - r * .9} ${cy - r * .35} a${r * .9} ${r * .8} 0 0 1 ${r * 1.8} 0z" fill="${K.ro}"/><path d="M${cx - r * .45} ${cy - r * .9} a${r * .9} ${r * .8} 0 0 1 ${r * .9} 0 l0 ${r * .55} l-${r * .9} 0z" fill="${K.mo}" opacity=".9"/><path d="M${cx} ${h + 2} v-7" stroke="${K.en}" stroke-width="2"/><ellipse cx="${cx - 8}" cy="${h - 6}" rx="8" ry="2.6" fill="${K.ci}" stroke="${K.te}" stroke-width="1"/><ellipse cx="${cx + 8}" cy="${h - 6}" rx="8" ry="2.6" fill="${K.ve}" stroke="${K.te}" stroke-width="1"/>`;
    if (g.acc === "bonnet") acc = `<path d="M${cx - r - 1} ${cy - r * .25} a${r + 1} ${r * .95} 0 0 1 ${2 * r + 2} 0z" fill="${K.te}"/><rect x="${cx - r - 2}" y="${cy - r * .38}" width="${2 * r + 4}" height="7" rx="3" fill="${K.ci}"/><circle cx="${cx}" cy="${h - 3}" r="5.5" fill="${K.bl}"/>`;
    if (g.acc === "pirate") acc = `<path d="M${cx - r - 8} ${cy - r * .45} Q${cx - r * .3} ${h - 18} ${cx} ${h - 8} Q${cx + r * .3} ${h - 18} ${cx + r + 8} ${cy - r * .45} Q${cx} ${cy - r * .7} ${cx - r - 8} ${cy - r * .45}z" fill="#2b2a33"/><circle cx="${cx}" cy="${h - 2}" r="3.4" fill="#fff"/><circle cx="${cx - 1.2}" cy="${h - 2.6}" r=".8" fill="#2b2a33"/><circle cx="${cx + 1.2}" cy="${h - 2.6}" r=".8" fill="#2b2a33"/>`;
    if (g.acc === "noeud") acc = `<path d="M${cx + r * .5} ${h + 3} l-11 -8 v14z M${cx + r * .5} ${h + 3} l11 -8 v14z" fill="${K.ro}"/><circle cx="${cx + r * .5}" cy="${h + 3}" r="3.2" fill="${K.co}"/>`;
    if (g.acc === "antennes") acc = `<path d="M${cx - 6} ${h + 2} q-4 -10 -10 -14 M${cx + 6} ${h + 2} q4 -10 10 -14" stroke="${K.en}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="${cx - 16}" cy="${h - 12}" r="4" fill="${K.vc}"/><circle cx="${cx + 16}" cy="${h - 12}" r="4" fill="${K.ro}"/>`;
    if (g.acc === "licorne") acc = `<path d="M${cx - 5} ${h + 4} L${cx} ${h - 20} L${cx + 5} ${h + 4}z" fill="${K.mo}" stroke="${K.oc}" stroke-width="1.4"/><path d="M${cx - 3.5} ${h - 2} l7 -3 M${cx - 2.5} ${h - 9} l5 -2" stroke="${K.oc}" stroke-width="1.4"/>`;
    if (g.acc === "bandeau") acc = `<path d="M${cx - r} ${cy - r * .4} Q${cx} ${cy - r * .75} ${cx + r} ${cy - r * .4} l0 6 Q${cx} ${cy - r * .55} ${cx - r} ${cy - r * .1}z" fill="${K.co}"/>`;
    return acc;
  }
  function animalSVG(g, A, cx, cy, r, enf, nom) {
    const p = g.pelage || A.pel;
    const { corps, col } = corpsF(g, enf);
    const ye = A.oeil ? A.oeil(cy, r) : cy + 1, e = A.ecart ? A.ecart(r) : 8, bo = cy + 11 + (A.bo || 0);
    const tete = A.tete ? A.tete(cx, cy, r, p) : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p}"/>`;
    return c(corps + col + couF(g, enf) + (A.f ? A.f(cx, cy, r, p) : "") + tete + (A.d ? A.d(cx, cy, r, p) : "") + accF(g, cx, cy, r))
      + yeuxF(cx, ye, e, g.yeux, A.clairYeux ? "#6b4f3a" : p) + sourcilsF(g, cx, ye, e, K.en) + jouesF(g, cx, cy + 9, r * .72, 3.4) + (A.sansBouche ? "" : boucheF(cx, bo, g.bouche)) + lunettesF(g, cx, ye) + extras(g, cx, ye, e) + etiquette(nom);
  }
  const cfgAvatar = (k) => ({ ...AV.defauts[k], ...((window.AVATARS || {})[k] || {}) });
  const NOMS = { papa: "Louis", maman: "Mathilde", isao: "Isao" };
  // Humeurs de chacun, avec sa propre vignette : clé « h:papa:rigole »
  const EMOTIONS = {
    content: { nom: "Content" }, rigole: { nom: "Rigole", yeux: "rieurs", bouche: "rire" }, emerveille: { nom: "Émerveillé", yeux: "etoiles", bouche: "oh" },
    amoureux: { nom: "Plein d'amour", yeux: "coeurs", bouche: "sourire", coeur: 1 }, miam: { nom: "Miam", yeux: "rieurs", bouche: "langue" },
    fatigue: { nom: "Fatigué", yeux: "fatigue", bouche: "oh", zz: 1 }, surpris: { nom: "Surpris", yeux: "gros", bouche: "oh" },
    cool: { nom: "Cool", lunettes: "soleil", bouche: "sourire" }, fou: { nom: "Zinzin", yeux: "louche", bouche: "langue" },
    triste: { nom: "Triste", yeux: "normaux", bouche: "triste", larme: 1 }, grognon: { nom: "Grognon", yeux: "fache", bouche: "triste" },
    malade: { nom: "Pas bien", yeux: "fatigue", bouche: "ondule" }
  };
  const estHumeur = (h) => typeof h === "string" && /^h:(papa|maman|isao):[a-z]+$/.test(h) && !!EMOTIONS[h.split(":")[2]];
  const humeurSVG = (h, avecNom = true) => { const [, qui, emo] = h.split(":"); const { nom, ...x } = EMOTIONS[emo]; return avatarSVG({ ...cfgAvatar(qui), ...x }, avecNom ? NOMS[qui] : ""); };

  const dessins = {
    // ---- Humeurs d'Isao (visages ronds)
    content: { nom: "Content", svg: tete() + visage(50, 46, 11, 1.2) },
    rigole: { nom: "Rigole", svg: tete() + yeuxRieurs(50, 42) + `<path d="M36 54 h28 a14 14 0 0 1 -28 0z" fill="${K.en}"/><path d="M42 62 a8 5 0 0 1 16 0z" fill="${K.co}"/>` + joues(50, 54, 22, 5) },
    emerveille: { nom: "Émerveillé", svg: tete() + etoileOeil(37, 42) + etoileOeil(63, 42) + `<ellipse cx="50" cy="62" rx="7" ry="8" fill="${K.en}"/>` + joues(50, 56, 23, 5) },
    calin: { nom: "Plein d'amour", svg: tete() + coeurOeil(37, 43) + coeurOeil(63, 43) + sourire(50, 58, 14) + joues(50, 56, 23, 5) },
    miam: { nom: "Miam", svg: tete() + yeuxRieurs(50, 42) + `<path d="M38 56 q12 10 24 0" fill="none" stroke="${K.en}" stroke-width="3" stroke-linecap="round"/><path d="M52 60 h8 v5 a4 4 0 0 1 -8 0z" fill="${K.ro}"/>` + joues(50, 54, 22, 5) },
    dodo: { nom: "Fatigué", svg: tete() + dodo(50, 44, 12) + `<text x="74" y="26" font-size="16" font-family="Fredoka,sans-serif" font-weight="700" fill="${K.te}">z</text><text x="84" y="14" font-size="11" font-family="Fredoka,sans-serif" font-weight="700" fill="${K.te}">z</text>` },
    surpris: { nom: "Surpris", svg: tete() + yeux(50, 42, 12, 5) + `<circle cx="38" cy="40" r="1.6" fill="#fff"/><circle cx="62" cy="40" r="1.6" fill="#fff"/><ellipse cx="50" cy="62" rx="5" ry="6" fill="${K.en}"/><path d="M30 28 q6 -5 12 -2 M58 26 q6 -3 12 2" fill="none" stroke="${K.en}" stroke-width="2.6" stroke-linecap="round"/>` },
    cool: { nom: "Cool", svg: tete() + `<path d="M22 38 h56 v4 h-4 a10 9 0 0 1 -20 2 h-8 a10 9 0 0 1 -20 -2 h-4z" fill="${K.en}"/>` + sourire(50, 58, 16) + joues(50, 56, 23, 4.5) },
    triste: { nom: "Triste", svg: tete() + yeux(50, 44, 12, 3.4) + `<path d="M40 62 q10 -8 20 0" fill="none" stroke="${K.en}" stroke-width="3" stroke-linecap="round"/><path d="M36 50 q-3 6 0 9 q3 -3 0 -9z" fill="${K.ci}"/>` + joues(50, 54, 22, 4.5) },
    grognon: { nom: "Grognon", svg: tete() + yeux(50, 44, 12, 3.4) + `<path d="M30 34 l12 4 M70 34 l-12 4" stroke="${K.en}" stroke-width="3" stroke-linecap="round"/><path d="M41 61 q9 -4 18 0" fill="none" stroke="${K.en}" stroke-width="3" stroke-linecap="round"/>` + joues(50, 54, 22, 4.5) },
    malade: { nom: "Pas bien", svg: tete("#c9e3a5", "#b5d38c") + `<path d="M34 42 q3 -3 6 0 M60 42 q3 -3 6 0" fill="none" stroke="${K.en}" stroke-width="2.6" stroke-linecap="round"/><path d="M38 60 q3 -3 6 0 q3 3 6 0 q3 -3 6 0" fill="none" stroke="${K.en}" stroke-width="2.6" stroke-linecap="round"/><rect x="58" y="58" width="30" height="7" rx="3.5" fill="${K.bl}" transform="rotate(-20 60 62)"/><circle cx="85" cy="52" r="4.5" fill="${K.co}"/>` },
    timide: { nom: "Timide", svg: tete() + `<path d="M33 46 q4 3 8 0 M59 46 q4 3 8 0" fill="none" stroke="${K.en}" stroke-width="2.6" stroke-linecap="round"/>` + `<path d="M45 60 q5 4 10 0" fill="none" stroke="${K.en}" stroke-width="2.6" stroke-linecap="round"/>` + joues(50, 54, 21, 7) },
    fier: { nom: "Fier", svg: tete() + `<path d="M30 14 L36 26 L43 12 L50 26 L57 12 L64 26 L70 14 L68 30 H32z" fill="${K.mo}" stroke="${K.oc}" stroke-width="2"/>` + yeuxRieurs(50, 44) + sourire(50, 58, 16) + joues(50, 56, 22, 4.5) },

    // ---- Nature
    soleil: { nom: "Soleil", svg: c(R(12, (i) => `<path d="M45 22 l5 -16 l5 16z" transform="rotate(${i * 30} 50 50)" fill="${K.or}"/>`) + `<circle cx="50" cy="50" r="26" fill="${K.mo}"/><path d="M24 50 a26 26 0 0 0 52 0z" fill="${K.oc}"/>`) + visage(50, 46, 8) },
    lune: { nom: "Lune", svg: c(`<circle cx="50" cy="50" r="34" fill="${K.cr}"/><circle cx="34" cy="34" r="6" fill="#e6d8b8"/><circle cx="68" cy="66" r="8" fill="#e6d8b8"/><circle cx="70" cy="36" r="4" fill="#e6d8b8"/>`) + dodo(50, 48, 9) },
    etoile: { nom: "Étoile", svg: c(`<path d="M50 6 L61 37 L94 38 L68 58 L77 90 L50 71 L23 90 L32 58 L6 38 L39 37z" fill="${K.mo}"/><path d="M50 6 L61 37 L94 38 L68 58 L50 50z" fill="${K.oc}"/>`) },
    nuage: { nom: "Nuage", svg: c(`<rect x="12" y="50" width="76" height="24" rx="12" fill="${K.bl}"/><circle cx="36" cy="50" r="18" fill="${K.bl}"/><circle cx="60" cy="44" r="22" fill="${K.bl}"/>`) + visage(50, 54, 7, .9) },
    arcenciel: { nom: "Arc-en-ciel", svg: c([K.co, K.mo, K.vc, K.ci].map((col, i) => `<path d="M${8 + i * 8} 74 a${42 - i * 8} ${42 - i * 8} 0 0 1 ${84 - i * 16} 0z" fill="${col}"/>`).join("") + `<path d="M40 74 a10 10 0 0 1 20 0z" fill="${K.bl}"/><circle cx="16" cy="76" r="11" fill="${K.bl}"/><circle cx="84" cy="76" r="11" fill="${K.bl}"/>`) },
    palmier: { nom: "Palmier", svg: c(R(5, (i) => `<path d="M${44 + i * 1.5} ${98 - i * 13} h12 l-1 -13 h-10z" fill="${i % 2 ? K.br : "#c58a4f"}"/>`) + `<path d="M56 30 a26 26 0 0 0 -52 0z" fill="#1f7a5a" transform="rotate(-25 56 30)"/><path d="M56 30 a26 26 0 0 1 52 0z" fill="${K.ve}" transform="rotate(25 56 30)"/><path d="M56 30 a18 18 0 0 1 0 -36z" fill="#3dbb7d" transform="rotate(30 56 30)"/><circle cx="52" cy="36" r="5" fill="${K.bf}"/><circle cx="62" cy="36" r="5" fill="${K.bf}"/>`) },
    fleur: { nom: "Fleur", svg: c(R(5, (i) => `<circle cx="50" cy="26" r="18" fill="${i % 2 ? K.ro : K.co}" transform="rotate(${i * 72} 50 50)"/>`) + `<circle cx="50" cy="50" r="13" fill="${K.mo}"/>`) + visage(50, 47, 5, .8) },
    volcan: { nom: "Volcan", svg: c(`<circle cx="40" cy="14" r="8" fill="#d8d2c8"/><circle cx="54" cy="8" r="6" fill="#e6e0d6"/><path d="M8 92 L38 30 H62 L92 92z" fill="${K.br}"/><path d="M38 30 H62 L68 42 L58 50 L50 42 L42 52 L32 42z" fill="${K.or}"/><path d="M50 30 L92 92 H70z" fill="${K.bf}" opacity=".5"/>`) },
    ile: { nom: "Île", svg: c(`<rect x="0" y="70" width="100" height="24" rx="4" fill="${K.ci}"/><path d="M14 74 a36 30 0 0 1 72 0z" fill="#f4dca5"/><rect x="47" y="30" width="6" height="34" fill="${K.br}"/><path d="M50 32 a16 16 0 0 0 -30 0z M50 32 a16 16 0 0 1 30 0z" fill="${K.ve}"/>`) },
    vague: { nom: "Vague", svg: c(`<path d="M6 80 a30 30 0 0 1 60 0z" fill="${K.te}"/><path d="M34 80 a30 30 0 0 1 60 0z" fill="#2f7f9c"/><path d="M40 60 a18 18 0 0 1 36 0 a9 9 0 0 0 -18 0z" fill="${K.ci}"/><rect x="2" y="78" width="96" height="10" rx="5" fill="${K.ci}"/>`) },
    arbre: { nom: "Arbre", svg: c(`<rect x="44" y="56" width="12" height="38" fill="${K.br}"/><circle cx="50" cy="40" r="30" fill="${K.ve}"/><circle cx="62" cy="30" r="14" fill="${K.vc}"/>`) },
    coquillage: { nom: "Coquillage", svg: c(`<path d="M10 70 a40 40 0 0 1 80 0z" fill="${K.co}"/>${R(4, (i) => `<path d="M50 70 L${22 + i * 19} 34" stroke="${K.cr}" stroke-width="4"/>`)}<path d="M38 70 h24 l-4 14 h-16z" fill="${K.ro}"/>`) },

    // ---- Animaux (tous souriants)
    tortue: { nom: "Tortue", svg: c(`<circle cx="84" cy="60" r="11" fill="${K.vc}"/><rect x="16" y="64" width="16" height="16" rx="4" fill="${K.vc}"/><rect x="62" y="64" width="16" height="16" rx="4" fill="${K.vc}"/><path d="M6 70 a40 40 0 0 1 80 0z" fill="${K.ve}"/><path d="M26 70 l10 -18 l10 18z M46 70 l10 -18 l10 18z M36 52 l10 -18 l10 18z" fill="${K.mo}"/>`) + yeux(84, 57, 4, 2) + sourire(85, 63, 6) },
    poisson: { nom: "Poisson", svg: c(`<path d="M70 50 L96 30 V70z" fill="${K.or}"/><path d="M6 50 L40 20 L76 50 L40 80z" fill="${K.mo}"/><path d="M40 20 L52 30 V70 L40 80z" fill="${K.oc}"/><path d="M40 20 L50 6 L56 34z" fill="${K.or}"/>`) + `<circle cx="26" cy="45" r="3.2" fill="${K.en}"/>` + joues(30, 54, 0, 3.4) + sourire(19, 55, 7) },
    crabe: { nom: "Crabe", svg: c(`<path d="M16 70 l-10 12 M22 74 l-8 14 M84 70 l10 12 M78 74 l8 14" stroke="${K.co}" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="34" r="12" fill="${K.co}"/><circle cx="86" cy="34" r="12" fill="${K.co}"/><path d="M8 30 l10 4 l-10 4z M92 30 l-10 4 l10 4z" fill="${K.bl}"/><path d="M14 72 a36 30 0 0 1 72 0z" fill="${K.or}"/><rect x="36" y="32" width="4" height="14" fill="${K.or}"/><rect x="60" y="32" width="4" height="14" fill="${K.or}"/><circle cx="38" cy="30" r="7" fill="${K.bl}"/><circle cx="62" cy="30" r="7" fill="${K.bl}"/>`) + yeux(50, 30, 12, 3) + joues(50, 62, 14) + sourire(50, 60, 10) },
    dauphin: { nom: "Dauphin", svg: c(`<path d="M80 54 L98 40 L94 64z" fill="${K.te}"/><path d="M44 30 L56 12 L62 34z" fill="${K.te}"/><path d="M8 56 C 14 32, 50 22, 84 50 C 60 72, 26 74, 8 56z" fill="#3a8fb0"/><path d="M8 56 C 26 74, 60 72, 84 50 C 60 62, 30 64, 8 56z" fill="${K.ci}"/><path d="M40 60 L34 78 L52 64z" fill="${K.te}"/>`) + `<circle cx="28" cy="46" r="3" fill="${K.en}"/>` + sourire(18, 55, 8) + `<circle cx="32" cy="55" r="3.4" fill="${K.co}" opacity=".75"/>` },
    pieuvre: { nom: "Pieuvre", svg: c(R(4, (i) => `<rect x="${16 + i * 18}" y="50" width="14" height="${38 - (i % 2) * 8}" rx="7" fill="${i % 2 ? K.ro : K.co}"/>`) + `<path d="M14 62 a36 40 0 0 1 72 0z" fill="${K.ro}"/>`) + visage(50, 42, 10, 1.1) },
    coq: { nom: "Coq", svg: c(`<path d="M70 50 L96 22 L92 48 L98 60z" fill="${K.te}"/><path d="M72 54 L90 34 L88 64z" fill="${K.ve}"/><rect x="38" y="78" width="4" height="16" fill="${K.oc}"/><rect x="54" y="78" width="4" height="16" fill="${K.oc}"/><circle cx="48" cy="58" r="26" fill="${K.or}"/><circle cx="34" cy="30" r="16" fill="${K.or}"/><path d="M26 16 l4 -10 l4 8 l4 -8 l4 10z" fill="${K.co}"/><path d="M18 30 l-12 4 l12 4z" fill="${K.mo}"/><circle cx="22" cy="42" r="4" fill="${K.co}"/><path d="M40 60 a14 14 0 0 0 28 0z" fill="${K.oc}"/>`) + `<circle cx="30" cy="28" r="2.6" fill="${K.en}"/>` + sourire(30, 35, 6) },
    buffle: { nom: "Buffle", svg: c(`<path d="M14 30 a16 16 0 0 1 22 -12 l-2 8 a10 10 0 0 0 -12 8z M86 30 a16 16 0 0 0 -22 -12 l2 8 a10 10 0 0 1 12 8z" fill="${K.cr}"/><ellipse cx="18" cy="42" rx="10" ry="6" fill="#6f6a66"/><ellipse cx="82" cy="42" rx="10" ry="6" fill="#6f6a66"/><rect x="24" y="22" width="52" height="64" rx="24" fill="${K.gr}"/><ellipse cx="50" cy="74" rx="20" ry="13" fill="#b9b2aa"/><circle cx="43" cy="72" r="2.6" fill="${K.en}"/><circle cx="57" cy="72" r="2.6" fill="${K.en}"/>`) + yeux(50, 46, 10, 3) + joues(50, 56, 17) + sourire(50, 79, 8) },
    chien: { nom: "Chien", svg: c(`<rect x="12" y="24" width="18" height="38" rx="9" fill="${K.br}" transform="rotate(14 21 24)"/><rect x="70" y="24" width="18" height="38" rx="9" fill="${K.br}" transform="rotate(-14 79 24)"/><circle cx="50" cy="52" r="32" fill="${K.oc}"/><ellipse cx="50" cy="66" rx="16" ry="12" fill="${K.cr}"/><ellipse cx="50" cy="60" rx="6" ry="4.5" fill="${K.en}"/>`) + yeux(50, 44, 11, 3) + joues(50, 54, 20) + sourire(50, 67, 9) },
    chat: { nom: "Chat", svg: c(`<path d="M20 44 L22 12 L46 30z M80 44 L78 12 L54 30z" fill="${K.mo}"/><path d="M26 36 L26 20 L40 30z M74 36 L74 20 L60 30z" fill="${K.co}"/><circle cx="50" cy="56" r="32" fill="${K.mo}"/><path d="M40 26 h20 l-4 12 h-12z" fill="${K.oc}"/><path d="M46 62 h8 l-4 4z" fill="${K.co}"/><path d="M14 60 h18 M14 68 l18 -3 M86 60 h-18 M86 68 l-18 -3" stroke="${K.en}" stroke-width="1.8" stroke-linecap="round"/>`) + yeux(50, 50, 11, 3) + joues(50, 62, 19) + sourire(50, 67, 9) },
    papillon: { nom: "Papillon", svg: c(`<circle cx="30" cy="36" r="20" fill="${K.ro}"/><circle cx="70" cy="36" r="20" fill="${K.ro}"/><circle cx="34" cy="68" r="14" fill="${K.mo}"/><circle cx="66" cy="68" r="14" fill="${K.mo}"/><circle cx="30" cy="36" r="7" fill="${K.cr}"/><circle cx="70" cy="36" r="7" fill="${K.cr}"/><path d="M46 20 l-8 -14 M54 20 l8 -14" stroke="${K.en}" stroke-width="2.4" stroke-linecap="round"/><rect x="44" y="18" width="12" height="66" rx="6" fill="${K.te}"/>`) + yeux(50, 28, 3, 1.6) + sourire(50, 33, 5) },
    singe: { nom: "Singe", svg: c(`<circle cx="18" cy="48" r="12" fill="${K.br}"/><circle cx="82" cy="48" r="12" fill="${K.br}"/><circle cx="18" cy="48" r="6" fill="${K.pe}"/><circle cx="82" cy="48" r="6" fill="${K.pe}"/><circle cx="50" cy="50" r="32" fill="${K.br}"/><path d="M26 54 a12 12 0 0 1 24 -10 a12 12 0 0 1 24 10 c0 16 -10 24 -24 24 c-14 0 -24 -8 -24 -24z" fill="${K.pe}"/>`) + yeux(50, 50, 9, 3) + joues(50, 62, 15) + sourire(50, 63, 11) },
    oiseau: { nom: "Oiseau", svg: c(`<path d="M64 46 L96 30 L84 58z" fill="${K.te}"/><path d="M14 40 L2 46 L14 50z" fill="${K.mo}"/><rect x="36" y="76" width="4" height="14" fill="${K.oc}"/><rect x="50" y="76" width="4" height="14" fill="${K.oc}"/><circle cx="44" cy="50" r="30" fill="${K.ci}"/><path d="M40 56 a18 18 0 0 0 36 0z" fill="${K.te}"/>`) + `<circle cx="28" cy="42" r="3" fill="${K.en}"/>` + sourire(28, 50, 7) + `<circle cx="38" cy="52" r="3.4" fill="${K.co}" opacity=".75"/>` },

    // ---- Famille et voyage (petits personnages volontairement génériques)
    papa: { get nom() { return NOMS.papa; }, get svg() { return avatarSVG(cfgAvatar("papa"), NOMS.papa); } },
    maman: { get nom() { return NOMS.maman; }, get svg() { return avatarSVG(cfgAvatar("maman"), NOMS.maman); } },
    isao: { get nom() { return NOMS.isao; }, get svg() { return avatarSVG(cfgAvatar("isao"), NOMS.isao); } },
    avion: { nom: "Avion", svg: c(`<path d="M40 50 L22 84 H34 L62 50z" fill="${K.te}"/><path d="M40 50 L22 16 H34 L62 50z" fill="#2f7f9c"/><rect x="6" y="40" width="86" height="20" rx="10" fill="${K.bl}"/><path d="M6 44 L0 26 H10 L20 42z" fill="${K.co}"/>${R(4, (i) => `<circle cx="${36 + i * 12}" cy="48" r="3.4" fill="${K.ci}"/>`)}<path d="M80 40 a10 10 0 0 1 12 10 h-12z" fill="${K.ci}"/>`) },
    bateau: { nom: "Bateau", svg: c(`<path d="M50 6 L50 54 L86 54z" fill="${K.cr}"/><path d="M46 16 L46 54 L18 54z" fill="${K.or}"/><path d="M8 58 H92 L78 80 H22z" fill="${K.te}"/><circle cx="50" cy="69" r="5" fill="${K.mo}"/>`) },
    tricycle: { nom: "Tricycle", svg: c(`<rect x="8" y="22" width="52" height="8" rx="3" fill="${K.co}"/><rect x="12" y="30" width="44" height="40" rx="4" fill="${K.mo}"/><rect x="18" y="36" width="32" height="16" rx="3" fill="${K.ci}"/><path d="M56 56 H84 L90 70 H56z" fill="${K.te}"/><path d="M76 56 L82 36 H90" stroke="${K.en}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="26" cy="76" r="12" fill="${K.en}"/><circle cx="26" cy="76" r="5" fill="${K.cr}"/><circle cx="80" cy="76" r="12" fill="${K.en}"/><circle cx="80" cy="76" r="5" fill="${K.cr}"/>`) },
    jeepney: { nom: "Jeepney", svg: c(`<rect x="4" y="26" width="92" height="10" rx="4" fill="${K.co}"/><rect x="6" y="36" width="88" height="34" rx="6" fill="${K.mo}"/><rect x="6" y="56" width="88" height="6" fill="${K.ro}"/>${R(4, (i) => `<rect x="${12 + i * 16}" y="40" width="12" height="12" rx="2" fill="${K.ci}"/>`)}<rect x="78" y="40" width="12" height="16" rx="2" fill="${K.ci}"/><path d="M88 22 l6 -10 l2 10z" fill="${K.te}"/><circle cx="26" cy="74" r="11" fill="${K.en}"/><circle cx="26" cy="74" r="4.5" fill="${K.cr}"/><circle cx="74" cy="74" r="11" fill="${K.en}"/><circle cx="74" cy="74" r="4.5" fill="${K.cr}"/>`) },
    scooter: { nom: "Scooter", svg: c(`<path d="M28 64 H70 L78 44 H86" stroke="${K.te}" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M14 66 a16 16 0 0 1 32 -10 H60 V70 H14z" fill="${K.co}"/><rect x="22" y="44" width="28" height="9" rx="4.5" fill="${K.en}"/><path d="M80 38 h12" stroke="${K.en}" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="76" r="11" fill="${K.en}"/><circle cx="24" cy="76" r="4.5" fill="${K.cr}"/><circle cx="80" cy="76" r="11" fill="${K.en}"/><circle cx="80" cy="76" r="4.5" fill="${K.cr}"/>`) },
    sac: { nom: "Sac à dos", svg: c(`<path d="M34 24 a16 16 0 0 1 32 0" fill="none" stroke="${K.bf}" stroke-width="6"/><rect x="20" y="22" width="60" height="72" rx="18" fill="${K.or}"/><path d="M20 40 a30 30 0 0 1 60 0 v6 H20z" fill="${K.oc}"/><rect x="32" y="60" width="36" height="24" rx="6" fill="${K.mo}"/><circle cx="50" cy="48" r="4" fill="${K.cr}"/>`) },
    tente: { nom: "Tente", svg: c(`<path d="M50 10 L94 88 H6z" fill="${K.ve}"/><path d="M50 10 L94 88 H72z" fill="#1f7a5a"/><path d="M50 46 L64 88 H36z" fill="${K.mo}"/><path d="M50 10 V2" stroke="${K.bf}" stroke-width="4"/><path d="M50 2 l14 5 l-14 5z" fill="${K.co}"/>`) },
    maison: { nom: "Maison", svg: c(`${R(4, (i) => `<rect x="${20 + i * 18}" y="70" width="6" height="26" fill="${K.br}"/>`)}<rect x="16" y="44" width="68" height="30" fill="#d9b071"/><path d="M6 46 L50 10 L94 46z" fill="${K.oc}"/><path d="M50 10 L94 46 H76z" fill="${K.br}" opacity=".5"/><rect x="44" y="52" width="14" height="22" fill="${K.bf}"/><rect x="24" y="52" width="12" height="10" fill="${K.ci}"/><rect x="66" y="52" width="12" height="10" fill="${K.ci}"/>`) },
    temple: { nom: "Temple", svg: c(`<rect x="22" y="68" width="56" height="26" fill="${K.co}"/><rect x="44" y="76" width="12" height="18" rx="6" fill="${K.bf}"/><path d="M8 70 L22 56 H78 L92 70z" fill="${K.te}"/><rect x="30" y="44" width="40" height="14" fill="${K.co}"/><path d="M18 46 L30 34 H70 L82 46z" fill="${K.te}"/><path d="M32 36 L50 8 L68 36z" fill="${K.mo}"/>`) },
    lanterne: { nom: "Lanterne", svg: c(`<path d="M50 2 V12" stroke="${K.en}" stroke-width="3"/><rect x="36" y="12" width="28" height="8" rx="2" fill="${K.mo}"/><ellipse cx="50" cy="48" rx="32" ry="30" fill="${K.co}"/><path d="M34 22 a16 30 0 0 0 0 52 M66 22 a16 30 0 0 1 0 52 M50 18 V78" stroke="#c44a3c" stroke-width="2.4" fill="none"/><rect x="36" y="76" width="28" height="8" rx="2" fill="${K.mo}"/><path d="M50 84 V98 M44 86 l-2 12 M56 86 l2 12" stroke="${K.mo}" stroke-width="3" stroke-linecap="round"/>`) },
    coeur: { nom: "Cœur", svg: c(`<path d="M50 88 L12 48 a20 20 0 0 1 38 -22 a20 20 0 0 1 38 22z" fill="${K.ro}"/><path d="M50 26 a20 20 0 0 1 38 22 L50 88z" fill="${K.co}"/>`) },

    // ---- Miam
    mangue: { nom: "Mangue", svg: c(`<circle cx="50" cy="56" r="34" fill="${K.mo}"/><path d="M50 22 a34 34 0 0 1 34 34 h-34z" fill="${K.oc}"/><path d="M50 22 C 50 8, 66 2, 80 6 C 76 18, 64 24, 50 22z" fill="${K.ve}"/>`) + visage(50, 56, 9) },
    banane: { nom: "Banane", svg: c(`<path d="M14 30 C 12 70, 50 92, 88 70 C 60 76, 30 62, 26 26z" fill="${K.mo}"/><path d="M14 30 l-2 -10 l12 -2 l2 8z" fill="${K.bf}"/><path d="M26 26 C 30 62, 60 76, 88 70 C 64 70, 40 58, 26 26z" fill="${K.oc}"/>`) + yeux(42, 64, 5, 2.2) + sourire(44, 70, 7) },
    coco: { nom: "Coco", svg: c(`<circle cx="50" cy="52" r="36" fill="${K.br}"/><path d="M14 52 a36 36 0 0 0 72 0z" fill="${K.bl}"/><path d="M22 52 a28 28 0 0 0 56 0z" fill="#f6f1e4"/><rect x="58" y="6" width="6" height="40" rx="3" fill="${K.ro}" transform="rotate(16 61 26)"/>`) + yeux(50, 34, 10, 2.6) + sourire(50, 40, 8) },
    riz: { nom: "Bol de riz", svg: c(`<path d="M62 8 L84 46 M74 6 L92 44" stroke="${K.br}" stroke-width="4" stroke-linecap="round"/><path d="M18 50 a32 26 0 0 1 64 0z" fill="${K.bl}"/><path d="M10 50 H90 a40 36 0 0 1 -80 0z" fill="${K.te}"/><rect x="10" y="50" width="80" height="6" fill="${K.ci}"/><rect x="36" y="86" width="28" height="8" rx="3" fill="${K.te}"/>`) + visage(50, 66, 9) },
    nouilles: { nom: "Nouilles", svg: c(`<path d="M30 50 C 26 30, 40 30, 36 14 M44 50 C 40 30, 54 30, 50 14 M58 50 C 54 30, 68 30, 64 14" stroke="${K.mo}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M10 50 H90 a40 36 0 0 1 -80 0z" fill="${K.co}"/><rect x="10" y="50" width="80" height="6" fill="${K.mo}"/><rect x="36" y="86" width="28" height="8" rx="3" fill="${K.co}"/>`) + visage(50, 66, 9) },
    pasteque: { nom: "Pastèque", svg: c(`<path d="M4 40 a46 46 0 0 0 92 0z" fill="${K.ve}"/><path d="M12 40 a38 38 0 0 0 76 0z" fill="${K.cr}"/><path d="M16 40 a34 34 0 0 0 68 0z" fill="${K.co}"/>${[[30, 52], [44, 62], [60, 60], [70, 48]].map(([x, y]) => `<path d="M${x} ${y} l2 4 l-4 0z" fill="${K.en}"/>`).join("")}`) + yeux(50, 48, 8, 2.4) + sourire(50, 54, 7) },
    glace: { nom: "Glace", svg: c(`<path d="M30 52 L50 98 L70 52z" fill="${K.oc}"/><path d="M36 62 L58 74 M40 74 L64 60" stroke="#c8761c" stroke-width="2"/><circle cx="50" cy="44" r="20" fill="${K.ro}"/><circle cx="38" cy="26" r="16" fill="${K.cr}"/><circle cx="62" cy="26" r="16" fill="${K.vc}"/>`) + yeux(50, 44, 7, 2.4) + sourire(50, 50, 7) },
    ballon: { nom: "Ballon", svg: c(`<path d="M50 70 C 44 80, 56 86, 50 98" stroke="${K.en}" stroke-width="2" fill="none"/><path d="M46 70 h8 l-4 -6z" fill="${K.co}"/><ellipse cx="50" cy="38" rx="28" ry="32" fill="${K.co}"/><ellipse cx="40" cy="26" rx="6" ry="9" fill="#f59a8e"/>`) },
    cerfvolant: { nom: "Cerf-volant", svg: c(`<path d="M50 92 C 60 82, 40 76, 52 66" stroke="${K.en}" stroke-width="2" fill="none"/><path d="M46 78 l-8 -4 v8z M54 86 l8 -4 v8z" fill="${K.ro}"/><path d="M50 4 L82 36 L50 66 L18 36z" fill="${K.mo}"/><path d="M50 4 L82 36 H50z M18 36 H50 V66z" fill="${K.te}"/>`) }
  };

  const EMOJI = ["🌺", "🌊", "🌈", "🏝️", "🐬", "🦀", "🐙", "🐓", "🐃", "🐕", "🐈", "🦋", "🐒", "🐘", "👨", "👩", "👦", "👶", "👵", "👴", "❤️", "😀", "😴", "🤩", "✈️", "⛴️", "🛺", "🚌", "🛵", "🚲", "🎒", "⛺", "🛕", "🏮", "🍜", "🍤", "🍉", "🍦", "🧃", "🎁"];

  window.GOMMETTES = {
    W: 300, H: 200, dessins,
    fonds: {
      plage:  { nom: "Plage", svg: `<rect width="300" height="200" fill="#cdeef5"/><g class="c"><path d="M0 100 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V200 H0z" fill="#7fd0d8"/><path d="M0 118 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V200 H0z" fill="#38a3c8"/><path d="M0 152 C 80 136, 200 138, 300 150 V200 H0z" fill="#f4dca5"/></g>` },
      ciel:   { nom: "Ciel", svg: `<rect width="300" height="200" fill="#bfe3f5"/><g class="c"><path d="M0 160 C 70 140, 140 150, 180 158 S 260 140, 300 150 V200 H0z" fill="#a6d98b"/><path d="M0 176 C 90 164, 200 170, 300 168 V200 H0z" fill="#7fb86e"/></g>` },
      mer:    { nom: "Sous l'eau", svg: `<rect width="300" height="200" fill="#3a9cc0"/><g class="c"><path d="M0 0 H300 V30 q-25 8 -50 0 t-50 0 t-50 0 t-50 0 t-50 0 t-50 0z" fill="#7fc4d8"/><path d="M0 176 C 60 160, 140 172, 200 166 S 270 160, 300 170 V200 H0z" fill="#e8d29a"/></g>` },
      jungle: { nom: "Jungle", svg: `<rect width="300" height="200" fill="#dff1d6"/><g class="c"><path d="M0 200 a60 80 0 0 1 120 0z" fill="#7fb86e"/><path d="M90 200 a75 110 0 0 1 150 0z" fill="#2a9d6f"/><path d="M200 200 a60 70 0 0 1 120 0z" fill="#5aa469"/></g>` },
      nuit:   { nom: "Nuit", svg: `<rect width="300" height="200" fill="#1d2b4f"/><g fill="#f4ead2">${[[30, 30], [80, 60], [140, 22], [210, 50], [260, 26], [180, 90], [40, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join("")}</g><g class="c"><path d="M0 160 C 80 146, 200 150, 300 158 V200 H0z" fill="#2c3e64"/></g>` },
      ville:  { nom: "Ville", svg: `<rect width="300" height="200" fill="#ffe3c4"/><g class="c"><path d="M0 200 V120 H40 V90 H70 V130 H110 V70 H150 V120 H190 V100 H230 V140 H270 V110 H300 V200Z" fill="#d9c2ae"/><path d="M0 200 V150 H60 V140 H130 V160 H200 V145 H300 V200Z" fill="#b99c86"/></g>` },
      papier: { nom: "Papier", svg: '<rect width="300" height="200" fill="#fdf8ef"/>' }
    },
    // Onglets de la palette : [libellé (une gommette), liste]
    avatar: avatarSVG, AV, cfgAvatar, NOMS, EMOTIONS, estHumeur, humeurSVG, couleurAnimal: (e) => (ANIMAUX[e] || {}).pel,
    palette: [
      ["d:soleil", ["d:soleil", "d:lune", "d:etoile", "d:nuage", "d:arcenciel", "d:palmier", "d:fleur", "d:arbre", "d:volcan", "d:ile", "d:vague", "d:coquillage"]],
      ["d:tortue", ["d:tortue", "d:poisson", "d:crabe", "d:dauphin", "d:pieuvre", "d:coq", "d:buffle", "d:chien", "d:chat", "d:papillon", "d:singe", "d:oiseau"]],
      ["d:content", ["d:content", "d:rigole", "d:emerveille", "d:calin", "d:miam", "d:dodo", "d:surpris", "d:cool", "d:timide", "d:fier", "d:triste", "d:grognon", "d:malade"]],
      ["d:isao", ["d:papa", "d:maman", "d:isao", "d:coeur", "d:avion", "d:bateau", "d:tricycle", "d:jeepney", "d:scooter", "d:sac", "d:tente", "d:maison", "d:temple", "d:lanterne"]],
      ["d:mangue", ["d:mangue", "d:banane", "d:coco", "d:riz", "d:nouilles", "d:pasteque", "d:glace", "d:ballon", "d:cerfvolant"]],
      ["😀", EMOJI]
    ],
    n: 0,
    estDessin: (e) => typeof e === "string" && e.startsWith("d:") && !!dessins[e.slice(2)],
    // Petite vignette pour les boutons de la palette
    mini(e) {
      return this.estDessin(e) ? `<svg viewBox="-8 -8 116 116" aria-label="${dessins[e.slice(2)].nom}">${dessins[e.slice(2)].svg}</svg>` : e;
    },
    // Détour blanc + ombre douce + grain de papier ; « pli » = petite ombre entre les couches de papier
    filtres(id) {
      return `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/>
        <feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="blanc"/>
        <feGaussianBlur in="d" stdDeviation="1.6" result="flou"/><feOffset in="flou" dx="1" dy="2.2" result="o"/>
        <feFlood flood-color="#3a2a10" flood-opacity=".35"/><feComposite in2="o" operator="in" result="ombre"/>
        <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="3" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .3  0 0 0 .2 0" result="g"/>
        <feComposite in="g" in2="SourceAlpha" operator="in" result="gg"/>
        <feMerge><feMergeNode in="ombre"/><feMergeNode in="blanc"/><feMergeNode in="SourceGraphic"/><feMergeNode in="gg"/></feMerge></filter>
        <filter id="${id}p" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy="1.4" stdDeviation=".7" flood-color="#3a2a10" flood-opacity=".35"/></filter>`;
    },
    // Position d'une gommette (aussi utilisé pendant le glisser)
    placer(el, it) {
      if (el.tagName === "text") { el.setAttribute("x", it.x); el.setAttribute("y", it.y); el.setAttribute("transform", `rotate(${it.r || 0} ${it.x} ${it.y})`); }
      else el.setAttribute("transform", `translate(${it.x} ${it.y}) rotate(${it.r || 0}) scale(${.5 * (it.s || 1)}) translate(-50 -50)`);
    },
    rendre(scene, classe = "", sel = -1) {
      if (!scene || !scene.items) return "";
      const id = "gm" + (++this.n);
      const f = (this.fonds[scene.fond] || this.fonds.papier).svg;
      const items = scene.items.map((it, i) => {
        const t = Math.round(34 * (it.s || 1));
        const anneau = i === sel ? `<circle cx="${it.x}" cy="${it.y}" r="${t * .78}" fill="none" stroke="#f2547d" stroke-width="2.5" stroke-dasharray="5 5" pointer-events="none"/>` : "";
        const corps = this.estDessin(it.e)
          ? `<g data-g="${i}" transform="translate(${it.x} ${it.y}) rotate(${it.r || 0}) scale(${.5 * (it.s || 1)}) translate(-50 -50)" filter="url(#${id})" style="cursor:grab"><rect x="-6" y="-6" width="112" height="112" fill="transparent"/>${dessins[it.e.slice(2)].svg}</g>`
          : `<text data-g="${i}" x="${it.x}" y="${it.y}" font-size="${t}" text-anchor="middle" dominant-baseline="central" transform="rotate(${it.r || 0} ${it.x} ${it.y})" filter="url(#${id})" style="cursor:grab;user-select:none">${it.e}</text>`;
        return anneau + corps;
      }).join("");
      return `<svg id="${id}s" class="${classe}" viewBox="0 0 ${this.W} ${this.H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dessin à gommettes"><defs>${this.filtres(id)}</defs><style>#${id}s .c>*{filter:url(#${id}p)}</style>${f}${items}</svg>`;
    }
  };
})();

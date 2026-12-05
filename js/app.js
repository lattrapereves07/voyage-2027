/* Voyage 2027 — appli familiale hors ligne.
   Tout ce que vous saisissez est gardé sur le téléphone (localStorage + IndexedDB pour les voix enregistrées). */
(() => {
  "use strict";

  // ---------- Petits outils ----------
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const auj = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const versDate = (iso) => { if (!iso) return null; const [y, m, j] = iso.split("-").map(Number); return new Date(y, m - 1, j); };
  const joursEntre = (a, b) => Math.round((b - a) / 86400000);
  const fmtDate = (iso) => iso ? versDate(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "";
  const fmtNb = (n) => Math.round(n).toLocaleString("fr-FR");
  const uid = () => Math.random().toString(36).slice(2, 9);

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  // ---------- Stockage ----------
  const CLE = "voyage2027";
  const defaut = () => ({
    etapes: structuredClone(window.ETAPES_DEFAUT),
    rappels: window.RAPPELS_DEFAUT.map((r) => ({ ...r, fait: false })),
    taux: { ...window.TAUX_DEFAUT },
    langue: "ceb",
    progres: {}, // { ceb: { motId: nbFoisSu } }
    rappelsSupprimes: [],
    valise: window.VALISE_DEFAUT.map((v) => ({ ...v, ok: false })),
    valiseSupprimes: [],
    son: true, // lecture audio des mots
    micro: true // exercices au micro (répéter, enregistrer une voix)
  });
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE));
      if (!s) return defaut();
      const d = defaut();
      // Ajoute les nouveaux rappels de base apparus dans une mise à jour de l'appli
      const ids = new Set(s.rappels.map((r) => r.id));
      d.rappels.forEach((r) => { if (!ids.has(r.id) && !(s.rappelsSupprimes || []).includes(r.id)) s.rappels.push(r); });
      if (s.valise) { const vids = new Set(s.valise.map((v) => v.id)); d.valise.forEach((v) => { if (!vids.has(v.id) && !(s.valiseSupprimes || []).includes(v.id)) s.valise.push(v); }); }
      return { ...d, ...s, taux: { ...d.taux, ...s.taux } };
    } catch { return defaut(); }
  }
  let etat = charger();
  const sauver = () => localStorage.setItem(CLE, JSON.stringify(etat));

  // IndexedDB pour les enregistrements audio
  const idb = new Promise((ok, ko) => {
    const r = indexedDB.open("voyage2027", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("voix");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  async function voixGet(cle) {
    const db = await idb;
    return new Promise((ok) => { const q = db.transaction("voix").objectStore("voix").get(cle); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); });
  }
  async function voixSet(cle, blob) {
    const db = await idb;
    return new Promise((ok) => { const t = db.transaction("voix", "readwrite"); blob ? t.objectStore("voix").put(blob, cle) : t.objectStore("voix").delete(cle); t.oncomplete = ok; });
  }
  async function voixCles() {
    const db = await idb;
    return new Promise((ok) => { const q = db.transaction("voix").objectStore("voix").getAllKeys(); q.onsuccess = () => ok(q.result); q.onerror = () => ok([]); });
  }

  // ---------- Son ----------
  let voixDispo = [];
  const majVoix = () => { voixDispo = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
  if (window.speechSynthesis) { majVoix(); speechSynthesis.onvoiceschanged = majVoix; }

  function trouverVoix(lang) {
    const prefs = window.LANGUES[lang].voix;
    for (const p of prefs) {
      const v = voixDispo.find((v) => v.lang.toLowerCase().replace("_", "-") === p.toLowerCase())
             || voixDispo.find((v) => v.lang.toLowerCase().startsWith(p.toLowerCase()));
      if (v) return v;
    }
    return null;
  }

  let audioEnCours = null;
  async function parler(lang, mot) {
    if (!etat.son) return;
    if (audioEnCours) { audioEnCours.pause(); audioEnCours = null; }
    const blob = await voixGet(`${lang}:${mot.id}`);
    if (blob) {
      audioEnCours = new Audio(URL.createObjectURL(blob));
      audioEnCours.play();
      return;
    }
    if (!window.speechSynthesis) { toast("Pas de synthèse vocale sur cet appareil"); return; }
    speechSynthesis.cancel();
    const texte = mot[lang].t.replace(/…/g, "");
    const u = new SpeechSynthesisUtterance(texte);
    const v = trouverVoix(lang);
    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = window.LANGUES[lang].voix[0]; }
    u.rate = 0.8;
    speechSynthesis.speak(u);
    if (!v) toast("Voix non installée : voir ⚙️ Réglages");
  }

  // Je répète : on écoute le modèle (si le son est actif), on s'enregistre, puis on se réécoute (rien n'est gardé)
  let repet = null;
  async function repeter(lang, mot, bouton) {
    if (repet) { repet.stop(); return; }
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const morceaux = [];
      repet = new MediaRecorder(flux);
      repet.ondataavailable = (e) => morceaux.push(e.data);
      repet.onstop = () => {
        flux.getTracks().forEach((t) => t.stop()); repet = null;
        bouton.classList.remove("enreg"); bouton.textContent = "🗣️";
        if (etat.son) {
          const a = new Audio(URL.createObjectURL(new Blob(morceaux, { type: morceaux[0]?.type || "audio/webm" })));
          a.onended = () => setTimeout(() => parler(lang, mot), 300);
          a.play(); toast("Toi… puis le modèle");
        } else toast("Bien dit ! (active le son pour te réécouter)");
      };
      repet.start(); bouton.classList.add("enreg"); bouton.innerHTML = ICONES.stop;
      toast("À toi ! Dis le mot, puis touche le carré");
      setTimeout(() => repet && repet.state === "recording" && repet.stop(), 8000);
    } catch { toast("Micro non autorisé"); }
  }

  // Enregistrement d'une voix (un habitant, ou nous)
  let enreg = null;
  async function basculerEnregistrement(lang, mot, bouton) {
    if (enreg) { enreg.stop(); return; }
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const morceaux = [];
      enreg = new MediaRecorder(flux);
      enreg.ondataavailable = (e) => morceaux.push(e.data);
      enreg.onstop = async () => {
        flux.getTracks().forEach((t) => t.stop());
        enreg = null;
        bouton.classList.remove("enreg"); bouton.innerHTML = ICONES.micro;
        const blob = new Blob(morceaux, { type: morceaux[0]?.type || "audio/webm" });
        await voixSet(`${lang}:${mot.id}`, blob);
        toast("Voix enregistrée ✔︎ Elle remplace la voix de synthèse");
        rendre();
      };
      enreg.start();
      bouton.classList.add("enreg"); bouton.innerHTML = ICONES.stop;
      toast("J'enregistre… touche le carré pour arrêter");
    } catch {
      toast("Micro non autorisé");
    }
  }

  // ---------- Icônes (dessinées, même trait partout) ----------
  const ico = (d, extra = "") => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true" ${extra}>${d}</svg>`;
  const ICONES = {
    son: ico('<path d="M4 10v4h4l5 4V6L8 10z" class="plein"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
    micro: ico('<rect x="9" y="3" width="6" height="11" rx="3" class="plein"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>'),
    stop: ico('<rect x="7" y="7" width="10" height="10" rx="2" class="plein"/>'),
    agrandir: ico('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    reglages: ico('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.3"/><circle cx="9" cy="17" r="2.3"/>')
  };
  document.addEventListener("click", (e) => { if (e.target.closest("[data-reglages]")) $("#btnReglages").click(); });

  // ---------- Navigation ----------
  const vue = $("#vue");
  let ui = { langMode: "apprendre", cat: null, index: 0, recapOnglet: "rappels", quiz: null, isaoCat: "nature" };

  function route() {
    const [, page = "accueil"] = location.hash.split("/");
    return page;
  }
  function rendre() {
    const page = route();
    document.body.classList.remove("sans-tete");
    document.querySelectorAll(".tabbar a").forEach((a) => a.classList.toggle("actif", a.dataset.tab === page));
    const pages = { accueil: pageAccueil, langues: pageLangues, recap: pageRecap, carnet: pageCarnet };
    (pages[page] || pageAccueil)();
  }
  window.addEventListener("hashchange", () => { window.scrollTo(0, 0); rendre(); });

  // ---------- Calculs voyage ----------
  function distKm(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const coord = (e) => (e.lat != null && e.lon != null) ? [e.lat, e.lon, e.pays || ""] : window.LIEUX[e.lieu] || null;
  const etapesDatees = () => etat.etapes.filter((e) => e.du && coord(e)).sort((a, b) => a.du.localeCompare(b.du));

  function stats() {
    const today = auj();
    const datees = etapesDatees();
    let prevu = 0, parcouru = 0;
    for (let i = 1; i < datees.length; i++) {
      const d = distKm(coord(datees[i - 1]), coord(datees[i]));
      prevu += d;
      if (versDate(datees[i].du) <= today) parcouru += d;
    }
    const pays = new Set(datees.filter((e) => versDate(e.du) <= today).map((e) => coord(e)[2]).filter((p) => p && p !== "FR" && p !== "CN"));
    const depart = versDate(window.DEPART);
    const jour = joursEntre(depart, today) + 1;
    let mots = 0;
    Object.values(etat.progres).forEach((o) => Object.values(o).forEach((n) => { if (n >= 2) mots++; }));
    const rappelsRestants = etat.rappels.filter((r) => !r.fait).length;
    return { prevu, parcouru, pays: pays.size, jour, mots, rappelsRestants, etapeActuelle: datees.filter((e) => versDate(e.du) <= today).pop() };
  }

  const DEVISES = { PHP: ["🇵🇭", "pesos"], HKD: ["🇭🇰", "dollars HK"], VND: ["🇻🇳", "dongs"], THB: ["🇹🇭", "bahts"], IDR: ["🇮🇩", "roupies"] };
  function deviseActuelle() {
    if (etat.devise) return etat.devise;
    const e = stats().etapeActuelle, p = e ? coord(e)[2] : null;
    return { HK: "HKD", PH: "PHP", VN: "VND", TH: "THB", ID: "IDR" }[p] || "PHP";
  }
  const numFr = (v) => parseFloat(String(v).replace(/[\s\u202f\u00a0]/g, "").replace(",", ".")) || 0;
  const fmtDev = (v, d) => (d === "VND" || d === "IDR") ? fmtNb(Math.round(v / 100) * 100) : d === "EUR" ? (Math.round(v * 100) / 100).toLocaleString("fr-FR") : fmtNb(Math.round(v));
  // Mini convertisseur : € ⇄ devise locale (accueil)
  function miniConv() {
    const d = deviseActuelle();
    return `<section class="conv-mini">
      <div class="cm-tete"><h2>💱 Convertir</h2><select id="cmDev" aria-label="Devise">${Object.entries(DEVISES).map(([k, [dr]]) => `<option value="${k}" ${k === d ? "selected" : ""}>${dr} ${k}</option>`).join("")}</select></div>
      <div class="cm-lignes"><label><input id="cmEur" inputmode="decimal" value="10"><span>€</span></label><b>⇄</b><label><input id="cmLoc" inputmode="decimal"><span>${d}</span></label></div>
      <p class="petit">1 € ≈ ${fmtDev(etat.taux[d], d)} ${DEVISES[d][1]} · taux approximatif, modifiable dans Récap › Argent</p></section>`;
  }
  function brancherMiniConv() {
    const sel = $("#cmDev"); if (!sel) return;
    const e = $("#cmEur"), l = $("#cmLoc"), d = () => sel.value;
    const deEur = () => { l.value = fmtDev(numFr(e.value) * etat.taux[d()], d()); };
    e.oninput = deEur; l.oninput = () => { e.value = fmtDev(numFr(l.value) / etat.taux[d()], "EUR"); };
    sel.onchange = () => { etat.devise = sel.value; sauver(); rendre(); };
    deEur();
  }

  function paysActuel() {
    const e = stats().etapeActuelle;
    const p = e ? coord(e)[2] : null;
    return { HK: "yue", PH: "ceb", VN: "vi" }[p] || etat.langue;
  }

  // ---------- Page Accueil / dashboard ----------
  const SCENE = `<svg class="scene" viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><filter id="sPli" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="2.5" stdDeviation="1.6" flood-color="#3a2a10" flood-opacity=".3"/></filter>
    <filter id="sGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .4  0 0 0 0 .32  0 0 0 0 .2  0 0 0 .22 0" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="gg"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gg"/></feMerge></filter></defs>
    <g filter="url(#sGrain)">
    <rect width="390" height="300" fill="#ffd8a8"/>
    <g filter="url(#sPli)"><path d="M0 120 C 70 100, 120 128, 190 112 S 320 96, 390 116 V300 H0Z" fill="#ffc48f"/></g>
    <g filter="url(#sPli)">${Array.from({ length: 12 }, (_, i) => `<path d="M295 52 l5 -16 l5 16z" transform="rotate(${i * 30} 300 112)" fill="#e8642c"/>`).join("")}
     <circle cx="300" cy="112" r="50" fill="#f2b632"/><path d="M250 112 a50 50 0 0 0 100 0z" fill="#e8962c"/></g>
    <g filter="url(#sPli)"><path d="M0 176 C 60 160, 120 166, 180 174 S 300 184, 390 166 V300 H0Z" fill="#7fc4d8"/></g>
    <g filter="url(#sPli)"><path d="M168 178 a58 44 0 0 1 116 0z" fill="#2a9d6f"/><path d="M214 178 a40 30 0 0 1 80 0z" fill="#7fb86e"/></g>
    <g filter="url(#sPli)" transform="translate(252 170)">${Array.from({ length: 5 }, (_, i) => `<path d="M${-6 + i * 2} ${-i * 15} h12 l-1 -15 h-10z" fill="${i % 2 ? "#a0673a" : "#c58a4f"}"/>`).join("")}
     <g transform="translate(10 -76)"><path d="M0 0 a26 26 0 0 0 -52 0z" fill="#1f7a5a" transform="rotate(-25)"/><path d="M0 0 a26 26 0 0 1 52 0z" fill="#2a9d6f" transform="rotate(25)"/><path d="M0 0 a18 18 0 0 1 0 -36z" fill="#3dbb7d" transform="rotate(30)"/><circle cx="-4" cy="6" r="5" fill="#6b4226"/><circle cx="6" cy="6" r="5" fill="#6b4226"/></g></g>
    <g filter="url(#sPli)"><path d="M0 202 C 80 188, 160 212, 240 200 S 340 190, 390 202 V300 H0Z" fill="#1d7f9c"/></g>
    <g filter="url(#sPli)"><path d="M0 240 C 90 228, 170 248, 260 236 S 350 230, 390 240 V300 H0Z" fill="#0b6f86"/></g>
    <g transform="translate(110 222)"><g class="bateau" filter="url(#sPli)"><path d="M4 6 V-44 l34 50z" fill="#f4ead2"/><path d="M0 -36 V6 h-26z" fill="#e8642c"/>
     <path d="M-44 10 h92 l-14 20 h-64z" fill="#f2547d"/><circle cx="2" cy="20" r="4.5" fill="#f2b632"/></g></g>
    </g>
  </svg>`;

  function pageAccueil() {
    document.body.classList.add("sans-tete");
    const s = stats();
    let gros, sur, sous;
    if (s.jour < 1) {
      const j = 1 - s.jour;
      sur = "Départ le 27 décembre"; gros = j <= 1 ? "Demain !" : `J-${j}`; sous = "Paris · Hong Kong · Cebu";
    } else {
      const ici = s.etapeActuelle;
      sur = "Jour"; gros = String(s.jour); sous = ici ? esc(ici.lieu) : "En route";
    }
    const prochains = etat.rappels.filter((r) => !r.fait).sort((a, b) => (a.date || "9").localeCompare(b.date || "9")).slice(0, 3);
    const lang = paysActuel();
    const motsLang = window.MOTS.filter((m) => m[lang]);
    const motDuJour = motsLang[(Math.floor(Date.now() / 86400000)) % motsLang.length];

    vue.innerHTML = `
      <section class="hero">${SCENE}
        <button class="icon-btn reglages-hero" data-reglages aria-label="Réglages">${ICONES.reglages}</button>
        <div class="compte"><small>${sur}</small><b>${gros}</b><span>${sous}</span></div>
      </section>
      <div class="tuiles">
        <div class="tuile" style="--c:var(--mangue)"><b>${fmtNb(s.parcouru)}&nbsp;km</b><span>sur ${fmtNb(s.prevu)}</span></div>
        <div class="tuile" style="--c:#7fd6c9"><b>${s.pays}</b><span>pays</span></div>
        <div class="tuile" style="--c:#ffc2cf"><b>${s.mots}</b><span>mots appris</span></div>
        <div class="tuile" style="--c:#c9e98a"><b>${s.rappelsRestants}</b><span>à faire</span></div>
      </div>
      <section class="etiquette-mot">
        <div class="em-mot">${motDuJour.e}</div>
        <div class="txt"><small>Mot du jour · ${esc(window.LANGUES[lang].nom.split(" ")[0])}</small><b class="${motDuJour[lang].t.length > 13 ? "long" : ""}">${esc(motDuJour[lang].t)}</b><span>${esc(motDuJour.fr)}</span></div>
        ${etat.son ? `<button class="son" id="sonJour" aria-label="Écouter">${ICONES.son}</button>` : ""}
      </section>
      ${miniConv()}
      <section class="carte-bloc">
        <h2>Notre route</h2>
        ${carteSVG()}
        <p class="petit"><span class="pt plein"></span> étapes datées <span class="pt vide"></span> envies, rien n'est figé</p>
      </section>
      <section class="section">
        <div class="titre-ligne"><h2>À ne pas oublier</h2><a href="#/recap" class="lien">Tout voir</a></div>
        ${prochains.length ? prochains.map(rappelHTML).join("") : `<p class="vide">Tout est fait 🎉</p>`}
      </section>`;
    if (etat.son) $("#sonJour").onclick = () => parler(lang, motDuJour);
    brancherRappels(); brancherMiniConv();
  }

  function carteSVG() {
    const pts = etat.etapes.map((e) => ({ e, c: coord(e) })).filter((p) => p.c && p.c[2] !== "FR");
    if (!pts.length) return "<p class='petit'>Ajoute des étapes pour voir la carte.</p>";
    let minLat = Math.min(...pts.map((p) => p.c[0])), maxLat = Math.max(...pts.map((p) => p.c[0]));
    let minLon = Math.min(...pts.map((p) => p.c[1])), maxLon = Math.max(...pts.map((p) => p.c[1]));
    const marge = 2.2; minLat -= marge; maxLat += marge; minLon -= marge; maxLon += marge;
    const W = 360, H = 260;
    const sc = Math.min(W / (maxLon - minLon), H / (maxLat - minLat));
    const ox = (W - (maxLon - minLon) * sc) / 2, oy = (H - (maxLat - minLat) * sc) / 2;
    const xy = (c) => [ox + (c[1] - minLon) * sc, oy + (maxLat - c[0]) * sc];
    const today = auj();
    const datees = etapesDatees().filter((e) => coord(e)[2] !== "FR");
    let trace = "";
    for (let i = 1; i < datees.length; i++) {
      const [x1, y1] = xy(coord(datees[i - 1])), [x2, y2] = xy(coord(datees[i]));
      const fait = versDate(datees[i].du) <= today;
      const mx = (x1 + x2) / 2 + (y2 - y1) * .25, my = (y1 + y2) / 2 - (x2 - x1) * .25;
      trace += `<path d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" fill="none" stroke="${fait ? "#ffb627" : "#ffffff"}" stroke-width="2.5" stroke-dasharray="${fait ? "0" : "2 7"}" stroke-linecap="round"/>`;
    }
    let r = 11; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    const vagues = Array.from({ length: 16 }, () => { const x = rnd() * W, y = rnd() * H; return `<path d="M${x} ${y} q5 -4 10 0 t10 0" fill="none" stroke="#bff1f0" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`; }).join("");
    const vus = new Set();
    const points = pts.map(({ e, c }) => {
      const [x, y] = xy(c);
      const date = !!e.du;
      const nom = e.lieu.replace(/ \(.*\)/, "");
      const ile = `<ellipse cx="${x}" cy="${y + 2}" rx="${date ? 11 : 8}" ry="${date ? 7 : 5}" fill="#f4dca5" opacity="${date ? 1 : .6}" filter="url(#cPli)"/>`;
      const label = vus.has(e.lieu) ? "" : `<text x="${x + 13}" y="${y + 5}" class="lbl">${esc(nom)}</text>`;
      vus.add(e.lieu);
      return ile + (date ? `<circle cx="${x}" cy="${y}" r="5.5" fill="#f2547d" stroke="#fff" stroke-width="2" filter="url(#cPli)"/>` : `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#10262e" stroke-width="1.8"/>`) + label;
    }).join("");
    return `<svg class="carte-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Carte des étapes"><defs><filter id="cPli" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1" flood-color="#06323c" flood-opacity=".45"/></filter></defs><rect width="${W}" height="${H}" fill="#1d7f9c"/>${vagues}${trace}${points}</svg>`;
  }

  // ---------- Page Langues ----------
  function pageLangues() {
    const L = window.LANGUES;
    $("#titre").textContent = "Langues";
    const lang = etat.langue;
    const modes = [["chercher", "🔎 Chercher"], ["apprendre", "Apprendre"], ["isao", "Jeu d'Isao"], ["quiz", "Quiz"], ["montrer", "Montrer"]];
    let html = `<div class="chips">${Object.entries(L).map(([k, v]) => `<button class="chip ${k === lang ? "actif" : ""}" data-lang="${k}">${v.drapeau} ${v.nom.split(" ")[0]}</button>`).join("")}</div>
      <div class="chips onglets">${modes.map(([k, v]) => `<button class="chip ${k === ui.langMode ? "actif" : ""}" data-mode="${k}">${v}</button>`).join("")}</div>
      <div class="modes-son">
        <button class="bascule ${etat.son ? "on" : ""}" data-opt="son" aria-pressed="${etat.son}">${etat.son ? "🔊 Son" : "🔇 Sans son"}</button>
        <button class="bascule ${etat.micro ? "on" : ""}" data-opt="micro" aria-pressed="${etat.micro}">${etat.micro ? "🎙️ Je parle" : "🤐 Sans parler"}</button>
        <button class="bascule discret ${!etat.son && !etat.micro ? "on" : ""}" data-opt="discret">🤫 Discret</button>
      </div>
      <div id="zoneLang"></div>`;
    vue.innerHTML = html;
    vue.querySelectorAll("[data-lang]").forEach((b) => b.onclick = () => { etat.langue = b.dataset.lang; sauver(); ui.index = 0; ui.quiz = null; rendre(); });
    vue.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { ui.langMode = b.dataset.mode; ui.cat = null; ui.quiz = null; rendre(); });
    vue.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
      const o = b.dataset.opt;
      if (o === "discret") { const d = !(!etat.son && !etat.micro); etat.son = !d; etat.micro = !d; } else etat[o] = !etat[o];
      if (!etat.son) { speechSynthesis?.cancel(); if (audioEnCours) audioEnCours.pause(); }
      sauver(); toast(!etat.son && !etat.micro ? "Mode discret : texte, images et phonétique" : (etat.son ? "Son activé" : "Son coupé") + " · " + (etat.micro ? "micro activé" : "micro coupé"));
      rendre();
    });
    const zone = $("#zoneLang");
    ({ chercher: modeChercher, apprendre: modeApprendre, isao: modeIsao, quiz: modeQuiz, montrer: modeMontrer })[ui.langMode](zone, lang);
  }

  const motsDe = (lang, cat) => window.MOTS.filter((m) => m[lang] && (!cat || m.cat === cat));
  const su = (lang, id) => (etat.progres[lang] || {})[id] || 0;
  function marquerSu(lang, id, delta = 1) {
    etat.progres[lang] = etat.progres[lang] || {};
    etat.progres[lang][id] = Math.max(0, (etat.progres[lang][id] || 0) + delta);
    sauver();
  }

  function modeApprendre(zone, lang) {
    const L = window.LANGUES[lang];
    if (!ui.cat) {
      zone.innerHTML = `
        <p class="petit">${esc(L.ou)}${L.voixNote ? " · " + esc(L.voixNote) : ""}</p>
        <div class="grille-cat">${window.CATEGORIES.map((c) => {
          const ms = motsDe(lang, c.id); if (!ms.length) return "";
          const pct = Math.round(100 * ms.filter((m) => su(lang, m.id) >= 2).length / ms.length);
          return `<button class="cat" data-cat="${c.id}"><span class="em">${c.emoji}</span>${esc(c.nom)}<span class="jauge"><i style="width:${pct}%"></i></span></button>`;
        }).join("")}</div>`;
      zone.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { ui.cat = b.dataset.cat; ui.index = 0; rendre(); });
      return;
    }
    const ms = motsDe(lang, ui.cat);
    ui.index = (ui.index + ms.length) % ms.length;
    const m = ms[ui.index], t = m[lang];
    const cat = window.CATEGORIES.find((c) => c.id === ui.cat);
    zone.innerHTML = `
      <div class="rangee" style="justify-content:space-between;margin-bottom:.6rem">
        <button class="btn sec mini" id="retour">← ${esc(cat.nom)}</button>
        <span class="petit">${ui.index + 1} / ${ms.length}</span>
      </div>
      <section class="bloc mot">
        <div class="em">${m.e}</div>
        <div class="fr">${esc(m.fr)}</div>
        <div class="local">${esc(t.t)}</div>
        <div class="ph">« ${esc(t.ph)} »</div>
        ${t.jp ? `<div class="jp">${esc(t.jp)}</div>` : ""}
        ${t.note ? `<div class="note">💡 ${esc(t.note)}</div>` : ""}
        <div class="actions">
          ${etat.son ? `<button class="son" id="ecouter" aria-label="Écouter">${ICONES.son}</button>` : ""}
          ${etat.micro ? `<button class="son sec" id="repeter" aria-label="Je répète et je m'écoute">🗣️</button><button class="son sec" id="enreg" aria-label="Enregistrer la voix d'un habitant">${ICONES.micro}</button>` : ""}
          <button class="son sec" id="plein" aria-label="Montrer en grand">${ICONES.agrandir}</button>
        </div>
        <p class="petit" id="infoVoix"></p>
        <div class="nav-mots">
          <button class="btn sec" id="prec">←</button>
          <button class="btn ${su(lang, m.id) >= 2 ? "" : "corail"}" id="jeSais">${su(lang, m.id) >= 2 ? "⭐ Je le sais" : "Je le sais !"}</button>
          <button class="btn sec" id="suiv">→</button>
        </div>
      </section>
      <section class="bloc"><ul class="liste-mots">${ms.map((x, i) => `
        <li data-i="${i}"><span class="em">${x.e}</span><span class="txt"><b>${esc(x[lang].t)}</b><span class="petit">${esc(x.fr)}</span></span>${su(lang, x.id) >= 2 ? '<span class="etoile">⭐</span>' : ""}</li>`).join("")}
      </ul></section>`;
    voixGet(`${lang}:${m.id}`).then((b) => {
      if (b && (etat.son || etat.micro)) $("#infoVoix").innerHTML = `Voix d'un habitant enregistrée · <button class="lien-mini" id="effVoix">effacer</button>`;
      const eff = $("#effVoix"); if (eff) eff.onclick = async () => { await voixSet(`${lang}:${m.id}`, null); rendre(); };
    });
    $("#retour").onclick = () => { ui.cat = null; rendre(); };
    if (etat.son) $("#ecouter").onclick = () => parler(lang, m);
    if (etat.micro) { $("#enreg").onclick = (e) => basculerEnregistrement(lang, m, e.currentTarget); $("#repeter").onclick = (e) => repeter(lang, m, e.currentTarget); }
    $("#plein").onclick = () => montrerEnGrand(lang, m);
    $("#prec").onclick = () => { ui.index--; rendre(); };
    $("#suiv").onclick = () => { ui.index++; rendre(); };
    $("#jeSais").onclick = () => {
      if (su(lang, m.id) >= 2) marquerSu(lang, m.id, -su(lang, m.id)); else { marquerSu(lang, m.id, 2); ui.index++; }
      rendre();
    };
    zone.querySelectorAll("[data-i]").forEach((li) => li.onclick = () => { ui.index = +li.dataset.i; rendre(); window.scrollTo(0, 0); });
  }

  // ---------- Recherche rapide (dictionnaire de poche, hors ligne) ----------
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9一-鿿 ]+/g, " ").replace(/\s+/g, " ").trim();
  function proche(a, b) { // distance d'édition ≤ 1 (2 pour les mots longs)
    if (Math.abs(a.length - b.length) > 2) return 99;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function score(q, texte) {
    const t = norm(texte); if (!t || !q) return 0;
    if (t === q) return 100;
    if (t.startsWith(q)) return 80;
    if ((" " + t).includes(" " + q)) return 65;
    if (t.includes(q)) return 50;
    const mots = t.split(" "), qs = q.split(" ");
    let tot = 0;
    for (const w of qs) {
      if (w.length < 3) { if (mots.includes(w)) tot += 1; continue; }
      const best = Math.min(...mots.map((m) => Math.min(proche(w, m), m.length > w.length ? proche(w, m.slice(0, w.length)) : 99)));
      if (best <= (w.length > 6 ? 2 : 1)) tot += 1;
    }
    return tot === qs.length ? 35 : tot ? 15 * tot / qs.length : 0;
  }
  function chercher(q, langs) {
    const nq = norm(q); if (nq.length < 2) return [];
    const res = [];
    for (const m of window.MOTS) {
      let best = score(nq, m.fr) + (m.note ? 0 : 0);
      for (const l of langs) if (m[l]) best = Math.max(best, score(nq, m[l].t), score(nq, m[l].ph) * .9, m[l].jp ? score(nq, m[l].jp) * .9 : 0);
      if (best > 0) res.push([best, m]);
    }
    return res.sort((a, b) => b[0] - a[0]).slice(0, 30).map((x) => x[1]);
  }
  function modeChercher(zone, lang) {
    const L = window.LANGUES;
    const portee = ui.chPortee || "une";
    zone.innerHTML = `
      <div class="recherche">
        <input id="chQ" type="search" inputmode="search" autocomplete="off" placeholder="Un mot en français ou en ${esc(L[lang].nom.split(" ")[0].toLowerCase())}…" value="${esc(ui.chQ || "")}">
      </div>
      <div class="modes-son"><button class="bascule ${portee === "une" ? "on" : ""}" data-p="une">${L[lang].drapeau} ${esc(L[lang].nom.split(" ")[0])}</button><button class="bascule ${portee === "toutes" ? "on" : ""}" data-p="toutes">🌏 Toutes</button></div>
      <div id="chRes"></div>`;
    const inp = $("#chQ"), out = $("#chRes");
    const afficher = () => {
      ui.chQ = inp.value;
      const langs = portee === "toutes" ? Object.keys(L) : [lang];
      const r = chercher(inp.value, langs);
      if (norm(inp.value).length < 2) { out.innerHTML = `<p class="vide">Tape au moins 2 lettres. Ça marche sans réseau, sans accents, et avec une petite faute de frappe.</p>`; return; }
      if (!r.length) { out.innerHTML = `<p class="vide">Rien trouvé pour « ${esc(inp.value)} ». Essaie un mot plus simple ou un synonyme 🤔</p>`; return; }
      out.innerHTML = r.map((m) => `<section class="bloc resultat"><div class="res-tete"><span class="em">${m.e}</span><span class="fr">${esc(m.fr)}</span></div>
        ${langs.filter((l) => m[l]).map((l) => `<div class="res-ligne" data-m="${m.id}" data-l="${l}">${langs.length > 1 ? `<span class="dr">${L[l].drapeau}</span>` : ""}<span class="txt"><b>${esc(m[l].t)}</b><span class="petit">« ${esc(m[l].ph)} »${m[l].jp ? " · " + esc(m[l].jp) : ""}</span></span>
          ${etat.son ? `<button class="son mini-son" data-ecoute aria-label="Écouter">${ICONES.son}</button>` : ""}<button class="son sec mini-son" data-grand aria-label="Montrer en grand">${ICONES.agrandir}</button></div>`).join("")}
      </section>`).join("");
      out.querySelectorAll(".res-ligne").forEach((d) => {
        const m = window.MOTS.find((x) => x.id === d.dataset.m), l = d.dataset.l;
        const e = d.querySelector("[data-ecoute]"); if (e) e.onclick = () => parler(l, m);
        d.querySelector("[data-grand]").onclick = () => montrerEnGrand(l, m);
      });
    };
    inp.oninput = afficher;
    zone.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { ui.chPortee = b.dataset.p; rendre(); });
    afficher();
    if (!ui.chQ) setTimeout(() => inp.focus(), 50);
  }

  function montrerEnGrand(lang, m) {
    const d = document.createElement("div");
    d.className = "montrer";
    d.innerHTML = `<button class="fermer" aria-label="Fermer">✕</button><div class="em">${m.e}</div>
      <div class="local">${esc(m[lang].t)}</div>${m[lang].jp ? `<div class="petit">${esc(m[lang].jp)}</div>` : ""}<div class="fr">${esc(m.fr)}</div>
      <div class="ph-grand">« ${esc(m[lang].ph)} »</div>
      ${etat.son ? `<p style="margin-top:2rem"><button class="son">${ICONES.son}</button></p>` : ""}`;
    document.body.appendChild(d);
    d.querySelector(".fermer").onclick = () => d.remove();
    if (etat.son) d.querySelector(".son").onclick = () => parler(lang, m);
  }

  function modeIsao(zone, lang) {
    const cats = ["nature", "manger", "nombres", "famille"];
    const ms = motsDe(lang, ui.isaoCat).filter((m) => m.e.length <= 4 || ui.isaoCat === "nombres").slice(0, 12);
    zone.innerHTML = `
      <div class="chips">${cats.map((c) => { const C = window.CATEGORIES.find((x) => x.id === c); return `<button class="chip ${c === ui.isaoCat ? "actif" : ""}" data-icat="${c}">${C.emoji}</button>`; }).join("")}</div>
      <div class="bulle" id="bulle">Touche une image !</div>
      <div class="jeu">${ms.map((m, i) => `<button data-j="${i}" aria-label="${esc(m.fr)}">${m.e}</button>`).join("")}</div>`;
    zone.querySelectorAll("[data-icat]").forEach((b) => b.onclick = () => { ui.isaoCat = b.dataset.icat; rendre(); });
    zone.querySelectorAll("[data-j]").forEach((b) => b.onclick = () => {
      const m = ms[+b.dataset.j];
      b.classList.remove("saute"); void b.offsetWidth; b.classList.add("saute");
      $("#bulle").innerHTML = `${esc(m[lang].t)}${etat.son ? "" : `<small>« ${esc(m[lang].ph)} »</small>`}`;
      parler(lang, m);
    });
  }

  function nouvelleQuestion(lang) {
    const pool = motsDe(lang).filter((m) => m.cat !== "nombres" || Math.random() < .3);
    // On favorise les mots pas encore sus
    const tri = pool.slice().sort((a, b) => su(lang, a.id) - su(lang, b.id) + (Math.random() - .5) * 2);
    const bon = tri[0];
    const autres = pool.filter((m) => m.id !== bon.id && m.e !== bon.e).sort(() => Math.random() - .5).slice(0, 3);
    return { bon, choix: [bon, ...autres].sort(() => Math.random() - .5), repondu: false, score: ui.quiz?.score || 0, total: ui.quiz?.total || 0, sens: Math.random() < .5 ? "mot" : "image" };
  }

  function modeQuiz(zone, lang) {
    if (!ui.quiz || ui.quiz.lang !== lang) ui.quiz = { ...nouvelleQuestion(lang), lang, score: 0, total: 0 };
    const q = ui.quiz;
    // « mot » : on lit (ou écoute) le mot et on trouve l'image ; « image » : on voit l'image et on trouve le mot
    const versImage = q.sens === "mot";
    zone.innerHTML = `
      <section class="bloc mot">
        <p class="petit">${versImage ? (etat.son ? "Écoute ou lis, puis trouve la bonne image" : "Lis, puis trouve la bonne image") : "Quel mot va avec l'image ?"} · ${q.score}/${q.total}</p>
        ${versImage ? `<div class="local">${esc(q.bon[lang].t)}</div><div class="ph">« ${esc(q.bon[lang].ph)} »</div>
          ${etat.son ? `<div class="actions"><button class="son" id="qSon">${ICONES.son}</button></div>` : ""}`
          : `<div class="em">${q.bon.e}</div><div class="fr">${esc(q.bon.fr)}</div>`}
        <div class="quiz-choix ${versImage ? "" : "mots"}">${q.choix.map((m, i) => `<button data-q="${i}" aria-label="${esc(m.fr)}">${versImage ? m.e : `<b>${esc(m[lang].t)}</b><small>${esc(m[lang].ph)}</small>`}</button>`).join("")}</div>
        <p id="qRes" style="min-height:1.5rem;margin-top:.8rem"></p>
        <button class="btn" id="qSuiv" ${q.repondu ? "" : "hidden"}>Suivant →</button>
      </section>`;
    if (versImage && etat.son) $("#qSon").onclick = () => parler(lang, q.bon);
    $("#qSuiv").onclick = () => { ui.quiz = { ...nouvelleQuestion(lang), lang }; rendre(); };
    zone.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
      if (q.repondu) return;
      q.repondu = true; q.total++;
      const m = q.choix[+b.dataset.q];
      const ok = m.id === q.bon.id;
      if (ok) { q.score++; marquerSu(lang, q.bon.id, 1); }
      zone.querySelectorAll("[data-q]").forEach((x) => { const c = q.choix[+x.dataset.q]; if (c.id === q.bon.id) x.classList.add("bon"); else if (x === b) x.classList.add("faux"); });
      $("#qRes").innerHTML = ok ? "🎉 Bravo !" : `C'était : <b>${esc(versImage ? q.bon.fr : q.bon[lang].t)}</b>`;
      $("#qSuiv").hidden = false;
      parler(lang, q.bon);
    });
  }

  function modeMontrer(zone, lang) {
    zone.innerHTML = `<p class="petit">Sans son : touche une phrase, elle s'affiche en grand pour la montrer à quelqu'un.</p>
      ${window.CATEGORIES.map((c) => {
        const ms = motsDe(lang, c.id); if (!ms.length || c.id === "nombres") return "";
        return `<section class="bloc"><h3>${c.emoji} ${esc(c.nom)}</h3><ul class="liste-mots">${ms.map((m) => `
          <li data-m="${m.id}"><span class="em">${m.e}</span><span class="txt"><b>${esc(m[lang].t)}</b><span class="petit">${esc(m.fr)}</span></span></li>`).join("")}</ul></section>`;
      }).join("")}`;
    zone.querySelectorAll("[data-m]").forEach((li) => li.onclick = () => montrerEnGrand(lang, window.MOTS.find((m) => m.id === li.dataset.m)));
  }

  // ---------- Page Récap ----------
  function pageRecap() {
    $("#titre").textContent = "Récap";
    const onglets = [["rappels", "À faire"], ["valise", "À emporter"], ["etapes", "Étapes"], ["pays", "Infos pays"], ["argent", "Argent"]];
    vue.innerHTML = `<div class="chips onglets">${onglets.map(([k, v]) => `<button class="chip ${k === ui.recapOnglet ? "actif" : ""}" data-o="${k}">${v}</button>`).join("")}</div><div id="zoneRecap"></div>`;
    vue.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => { ui.recapOnglet = b.dataset.o; rendre(); });
    ({ rappels: ongletRappels, valise: ongletValise, etapes: ongletEtapes, pays: ongletPays, argent: ongletArgent })[ui.recapOnglet]($("#zoneRecap"));
  }

  // ---------- À emporter ----------
  function ongletValise(z) {
    const C = window.VALISE_CATS, v = etat.valise;
    const n = v.filter((x) => x.ok).length;
    const pct = v.length ? Math.round(100 * n / v.length) : 0;
    const cats = Object.keys(C).filter((k) => v.some((x) => x.cat === k));
    z.innerHTML = `
      <div class="valise-tete"><div><b>${n} / ${v.length}</b> dans le sac</div><div class="valise-jauge"><i style="width:${pct}%"></i></div></div>
      ${cats.map((k) => `<section class="bloc valise-cat"><h3>${C[k]}</h3>
        ${v.filter((x) => x.cat === k).map((x) => `<label class="rappel valise ${x.ok ? "fait" : ""}"><input type="checkbox" data-v="${x.id}" ${x.ok ? "checked" : ""}><span class="corps titre">${esc(x.t)}</span><button class="lien-mini" data-vsup="${x.id}" aria-label="Supprimer">✕</button></label>`).join("")}
      </section>`).join("")}
      <form class="bloc valise-ajout" id="vAjout"><h3>Ajouter un objet</h3>
        <label class="champ">Objet<input name="t" maxlength="80" required placeholder="Ex. : doudou de secours"></label>
        <label class="champ">Catégorie<select name="cat">${Object.entries(C).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
        <div class="rangee"><button class="btn">Ajouter</button>${n ? `<button type="button" class="btn sec" id="vRaz">Tout décocher</button>` : ""}</div>
      </form>`;
    z.querySelectorAll("[data-v]").forEach((c) => c.onchange = () => { const x = v.find((y) => y.id === c.dataset.v); x.ok = c.checked; sauver(); ongletValise(z); });
    z.querySelectorAll("[data-vsup]").forEach((b) => b.onclick = (e) => {
      e.preventDefault(); const id = b.dataset.vsup;
      etat.valise = v.filter((y) => y.id !== id); if (id.startsWith("v-")) etat.valiseSupprimes.push(id); sauver(); ongletValise(z);
    });
    $("#vAjout", z).onsubmit = (e) => {
      e.preventDefault(); const f = e.target, t = f.t.value.trim(); if (!t) return;
      v.push({ id: "u" + Date.now().toString(36), cat: f.cat.value, t, ok: false }); sauver(); ongletValise(z); toast("Ajouté 🎒");
    };
    const raz = $("#vRaz", z); if (raz) raz.onclick = () => { v.forEach((x) => x.ok = false); sauver(); ongletValise(z); };
  }

  const CATS_RAPPEL = { papiers: "📄 Papiers", sante: "🩺 Santé", logement: "🛏️ Logement", materiel: "🎒 Matériel", appli: "📱 Appli", transport: "🚌 Transport", autre: "✨ Autre" };

  function rappelHTML(r) {
    let badge = "";
    if (r.date && !r.fait) {
      const j = joursEntre(auj(), versDate(r.date));
      if (j < 0) badge = `<span class="badge retard">en retard</span>`;
      else if (j <= 3) badge = `<span class="badge bientot">${j === 0 ? "aujourd'hui" : "dans " + j + " j"}</span>`;
      else badge = `<span class="badge">${fmtDate(r.date)}</span>`;
    }
    return `<div class="rappel ${r.fait ? "fait" : ""}">
      <input type="checkbox" data-r="${r.id}" ${r.fait ? "checked" : ""} aria-label="Fait">
      <div class="corps"><div class="titre">${esc(r.titre)}</div>
        <div>${badge}<span class="badge">${CATS_RAPPEL[r.cat] || ""}</span></div>
        ${r.note ? `<div class="petit">${esc(r.note)}</div>` : ""}
      </div>
      <button class="lien-mini" data-edit="${r.id}">modifier</button>
    </div>`;
  }
  function brancherRappels() {
    vue.querySelectorAll("[data-r]").forEach((c) => c.onchange = () => { const r = etat.rappels.find((x) => x.id === c.dataset.r); r.fait = c.checked; sauver(); rendre(); });
    vue.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => editerRappel(etat.rappels.find((x) => x.id === b.dataset.edit)));
  }

  function ongletRappels(zone) {
    const tri = (a, b) => (a.date || "9999").localeCompare(b.date || "9999");
    const afaire = etat.rappels.filter((r) => !r.fait).sort(tri), faits = etat.rappels.filter((r) => r.fait).sort(tri);
    zone.innerHTML = `
      <section class="bloc"><div class="rangee" style="justify-content:space-between"><h3 style="margin:0">À faire (${afaire.length})</h3><button class="btn mini" id="ajR">+ Ajouter</button></div>
        ${afaire.map(rappelHTML).join("") || "<p>Rien 🎉</p>"}</section>
      ${faits.length ? `<section class="bloc"><details><summary>Fait (${faits.length})</summary>${faits.map(rappelHTML).join("")}</details></section>` : ""}
      <p class="petit">Les rappels s'affichent dans l'appli (badges et accueil). Une vraie notification sur le téléphone, sans serveur, n'est pas fiable : je préfère être franc.</p>`;
    $("#ajR").onclick = () => editerRappel(null);
    brancherRappels();
  }

  function feuille(html, brancher) {
    const o = $("#overlay");
    o.innerHTML = `<div class="feuille">${html}</div>`;
    o.hidden = false;
    o.onclick = (e) => { if (e.target === o) fermerFeuille(); };
    brancher(o);
  }
  const fermerFeuille = () => { const o = $("#overlay"); o.hidden = true; o.innerHTML = ""; };

  function editerRappel(r) {
    const nv = !r;
    r = r || { id: "u" + uid(), titre: "", date: "", cat: "autre", note: "", fait: false };
    feuille(`<h2>${nv ? "Nouveau rappel" : "Modifier"}</h2>
      <label class="champ">Quoi<input id="fT" value="${esc(r.titre)}"></label>
      <div class="deux"><label class="champ">Pour le<input type="date" id="fD" value="${esc(r.date)}"></label>
      <label class="champ">Type<select id="fC">${Object.entries(CATS_RAPPEL).map(([k, v]) => `<option value="${k}" ${k === r.cat ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
      <label class="champ">Note<textarea id="fN" rows="2">${esc(r.note)}</textarea></label>
      <div class="rangee"><button class="btn" id="fOk">Enregistrer</button><button class="btn sec" id="fAnn">Annuler</button>
      ${nv ? "" : `<button class="lien-mini" id="fSup" style="margin-left:auto">supprimer</button>`}</div>`, (o) => {
      $("#fAnn", o).onclick = fermerFeuille;
      $("#fOk", o).onclick = () => {
        r.titre = $("#fT", o).value.trim() || "Sans titre"; r.date = $("#fD", o).value; r.cat = $("#fC", o).value; r.note = $("#fN", o).value.trim();
        if (nv) etat.rappels.push(r);
        sauver(); fermerFeuille(); rendre();
      };
      const sup = $("#fSup", o);
      if (sup) sup.onclick = () => { etat.rappels = etat.rappels.filter((x) => x.id !== r.id); etat.rappelsSupprimes.push(r.id); sauver(); fermerFeuille(); rendre(); };
    });
  }

  function ongletEtapes(zone) {
    const tri = etat.etapes.slice().sort((a, b) => (a.du || "9999").localeCompare(b.du || "9999"));
    zone.innerHTML = `<section class="bloc"><div class="rangee" style="justify-content:space-between"><h3 style="margin:0">Étapes</h3><button class="btn mini" id="ajE">+ Ajouter</button></div>
      ${tri.map((e) => {
        const c = coord(e); const p = c && window.PAYS[c[2]];
        const nuits = e.du && e.au ? joursEntre(versDate(e.du), versDate(e.au)) : null;
        return `<div class="rappel"><span style="font-size:1.5rem">${p ? p.drapeau : "📍"}</span><div class="corps">
          <div class="titre">${esc(e.lieu)}</div>
          <div><span class="badge ${e.statut}">${e.statut === "reserve" ? "réservé" : e.statut === "prevu" ? "prévu" : "envie"}</span>
          ${e.du ? `<span class="badge">${fmtDate(e.du)}${e.au ? " → " + fmtDate(e.au) : ""}</span>` : ""}${nuits ? `<span class="badge">${nuits} nuit${nuits > 1 ? "s" : ""}</span>` : ""}</div>
          ${e.note ? `<div class="petit">${esc(e.note)}</div>` : ""}</div>
          <button class="lien-mini" data-e="${e.id}">modifier</button></div>`;
      }).join("")}</section>
      <p class="petit">« Envie » = une idée, pas un engagement. Les dates servent au tableau de bord et à la carte.</p>`;
    $("#ajE").onclick = () => editerEtape(null);
    zone.querySelectorAll("[data-e]").forEach((b) => b.onclick = () => editerEtape(etat.etapes.find((x) => x.id === b.dataset.e)));
  }

  function editerEtape(e) {
    const nv = !e;
    e = e || { id: "e" + uid(), lieu: "", du: "", au: "", statut: "envie", note: "" };
    const connu = !!window.LIEUX[e.lieu];
    feuille(`<h2>${nv ? "Nouvelle étape" : "Modifier l'étape"}</h2>
      <label class="champ">Lieu<input id="eL" list="lieux" value="${esc(e.lieu)}" placeholder="ex. Moalboal"></label>
      <datalist id="lieux">${Object.keys(window.LIEUX).map((l) => `<option value="${esc(l)}">`).join("")}</datalist>
      <div class="deux" id="eCoords" ${connu ? "hidden" : ""}>
        <label class="champ">Latitude<input id="eLat" inputmode="decimal" value="${e.lat ?? ""}"></label>
        <label class="champ">Longitude<input id="eLon" inputmode="decimal" value="${e.lon ?? ""}"></label>
      </div>
      <p class="petit" id="eAide">${connu ? "" : "Lieu hors liste : ajoute ses coordonnées (appui long sur Google Maps) pour qu'il apparaisse sur la carte."}</p>
      <div class="deux"><label class="champ">Du<input type="date" id="eDu" value="${esc(e.du)}"></label>
      <label class="champ">Au<input type="date" id="eAu" value="${esc(e.au)}"></label></div>
      <div class="deux"><label class="champ">Statut<select id="eS">
        <option value="envie" ${e.statut === "envie" ? "selected" : ""}>Envie</option>
        <option value="prevu" ${e.statut === "prevu" ? "selected" : ""}>Prévu</option>
        <option value="reserve" ${e.statut === "reserve" ? "selected" : ""}>Réservé</option></select></label>
      <label class="champ">Pays<select id="eP"><option value="">—</option>${Object.entries(window.PAYS).map(([k, v]) => `<option value="${k}" ${e.pays === k ? "selected" : ""}>${v.nom}</option>`).join("")}</select></label></div>
      <label class="champ">Note<textarea id="eN" rows="2">${esc(e.note)}</textarea></label>
      <div class="rangee"><button class="btn" id="eOk">Enregistrer</button><button class="btn sec" id="eAnn">Annuler</button>
      ${nv ? "" : `<button class="lien-mini" id="eSup" style="margin-left:auto">supprimer</button>`}</div>`, (o) => {
      $("#eL", o).oninput = () => { const k = !!window.LIEUX[$("#eL", o).value]; $("#eCoords", o).hidden = k; $("#eAide", o).hidden = k; };
      $("#eAnn", o).onclick = fermerFeuille;
      $("#eOk", o).onclick = () => {
        e.lieu = $("#eL", o).value.trim() || "Quelque part"; e.du = $("#eDu", o).value; e.au = $("#eAu", o).value;
        e.statut = $("#eS", o).value; e.note = $("#eN", o).value.trim();
        const p = $("#eP", o).value;
        if (window.LIEUX[e.lieu]) { delete e.lat; delete e.lon; delete e.pays; }
        else {
          const la = parseFloat($("#eLat", o).value.replace(",", ".")), lo = parseFloat($("#eLon", o).value.replace(",", "."));
          if (!isNaN(la) && !isNaN(lo)) { e.lat = la; e.lon = lo; } else { delete e.lat; delete e.lon; }
          if (p) e.pays = p;
        }
        if (nv) etat.etapes.push(e);
        sauver(); fermerFeuille(); rendre();
      };
      const sup = $("#eSup", o);
      if (sup) sup.onclick = () => { etat.etapes = etat.etapes.filter((x) => x.id !== e.id); sauver(); fermerFeuille(); rendre(); };
    });
  }

  function ongletPays(zone) {
    zone.innerHTML = Object.values(window.PAYS).map((p, i) => `
      <section class="bloc"><details ${i < 2 ? "open" : ""}><summary class="pays-tete"><span class="dr">${p.drapeau}</span>${esc(p.nom)}</summary>
        <dl>
          <dt>Urgences</dt><dd>${p.urgences.map(([l, n]) => `${esc(l)} : <a class="tel" href="tel:${n}">${n}</a>`).join("<br>")}</dd>
          <dt>Entrée</dt><dd>${esc(p.entree)}</dd>
          <dt>Monnaie</dt><dd>${p.monnaie} (${p.symbole})</dd>
          <dt>Heure</dt><dd>${esc(p.fuseau)}</dd>
          <dt>Prises</dt><dd>${esc(p.prise)}</dd>
          <dt>Eau</dt><dd>${esc(p.eau)}</dd>
          ${p.astuces.length ? `<dt>Astuces</dt><dd>${p.astuces.map((a) => "• " + esc(a)).join("<br>")}</dd>` : ""}
        </dl></details></section>`).join("") +
      `<p class="petit">Règles d'entrée : elles changent souvent. Revérifie sur le site de l'ambassade ou de France Diplomatie avant chaque frontière.</p>`;
  }

  function ongletArgent(zone) {
    const devises = Object.keys(etat.taux);
    zone.innerHTML = `<section class="bloc"><h3>Convertisseur</h3>
      <div class="conv-ligne"><input id="cEur" inputmode="decimal" value="10"><span>EUR</span></div>
      ${devises.map((d) => `<div class="conv-ligne"><input data-d="${d}" inputmode="decimal"><span>${(DEVISES[d] || [""])[0]} ${d}</span></div>`).join("")}
      <div class="chips" style="margin:.4rem 0 0">${[1, 5, 10, 20, 50, 100].map((v) => `<button class="chip" data-vite="${v}">${v} €</button>`).join("")}</div>
      <p class="petit">Tape un montant dans n'importe quelle case.</p></section>
      <section class="bloc"><details><summary>Taux utilisés (1 € = …)</summary>
      ${devises.map((d) => `<label class="champ">${d}<input data-t="${d}" inputmode="decimal" value="${etat.taux[d]}"></label>`).join("")}
      <p class="petit">Taux approximatifs (déc. 2026), à corriger si besoin. Ils restent enregistrés sur le téléphone.</p>
      <button class="btn sec mini" id="tauxRaz">Remettre les taux de départ</button></details></section>`;
    const eur = $("#cEur"), champs = zone.querySelectorAll("[data-d]");
    const num = (v) => parseFloat(String(v).replace(/\s/g, "").replace(",", ".")) || 0;
    const fmt = (v, d) => (d === "VND" || d === "IDR") ? fmtNb(v) : (Math.round(v * 100) / 100).toLocaleString("fr-FR");
    const depuisEur = (e) => champs.forEach((c) => { c.value = fmt(e * etat.taux[c.dataset.d], c.dataset.d); });
    eur.oninput = () => depuisEur(num(eur.value));
    champs.forEach((c) => c.oninput = () => {
      const e = num(c.value) / etat.taux[c.dataset.d];
      eur.value = (Math.round(e * 100) / 100).toLocaleString("fr-FR");
      champs.forEach((x) => { if (x !== c) x.value = fmt(e * etat.taux[x.dataset.d], x.dataset.d); });
    });
    zone.querySelectorAll("[data-t]").forEach((t) => t.onchange = () => { const v = num(t.value); if (v > 0) { etat.taux[t.dataset.t] = v; sauver(); depuisEur(num(eur.value)); } });
    zone.querySelectorAll("[data-vite]").forEach((b) => b.onclick = () => { eur.value = b.dataset.vite; depuisEur(+b.dataset.vite); });
    $("#tauxRaz", zone).onclick = () => { etat.taux = { ...window.TAUX_DEFAUT }; sauver(); rendre(); toast("Taux de départ remis"); };
    depuisEur(10);
  }

  // ---------- Page Carnet ----------
  function pageCarnet() {
    $("#titre").textContent = "Carnet";
    window.CARNET_APP.page(vue);
  }

  // ---------- Réglages ----------
  $("#btnReglages").onclick = async () => {
    const cles = await voixCles();
    const lignes = Object.entries(window.LANGUES).map(([k, v]) => {
      const voix = trouverVoix(k);
      return `<li><span class="em">${v.drapeau}</span><span class="txt"><b>${esc(v.nom)}</b><span class="petit">${voix ? "Voix : " + esc(voix.name) : "Aucune voix installée"} · ${cles.filter((c) => c.startsWith(k + ":")).length} enregistrement(s)</span></span></li>`;
    }).join("");
    feuille(`<h2>Réglages</h2>
      <section class="bloc"><h3>Voix</h3><ul class="liste-mots">${lignes}</ul>
      <p class="petit">Pour avoir le son sans connexion : Paramètres Android › Accessibilité ou Système › Synthèse vocale › Moteur Google › Installer les données vocales (vietnamien, cantonais, filipino).</p></section>
      <section class="bloc"><h3>Sauvegarde</h3>
      <p class="petit">Tes données restent sur ce téléphone. Exporte de temps en temps, et pour copier vers le téléphone de Mathilde.</p>
      <div class="rangee"><button class="btn" id="exp">Exporter</button><label class="btn sec">Importer<input type="file" id="imp" accept="application/json" hidden></label></div></section>
      <section class="bloc"><h3>Appli</h3><p class="petit">Version ${VERSION}. Pour l'installer : menu ⋮ de Chrome › « Ajouter à l'écran d'accueil ».</p>
      <button class="lien-mini" id="raz">Tout remettre à zéro</button></section>
      <button class="btn sec" id="fermR">Fermer</button>`, (o) => {
      $("#fermR", o).onclick = fermerFeuille;
      $("#exp", o).onclick = () => {
        const blob = new Blob([JSON.stringify(etat, null, 1)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = `voyage2027-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      };
      $("#imp", o).onchange = async (ev) => {
        try { const d = JSON.parse(await ev.target.files[0].text()); if (!d.rappels || !d.etapes) throw 0; etat = { ...defaut(), ...d }; sauver(); fermerFeuille(); rendre(); toast("Données importées ✔︎"); }
        catch { toast("Fichier non reconnu"); }
      };
      $("#raz", o).onclick = () => { if (confirm("Effacer toutes les données de l'appli sur ce téléphone ?")) { localStorage.removeItem(CLE); etat = defaut(); fermerFeuille(); rendre(); } };
    });
  };

  // ---------- Hors ligne ----------
  const VERSION = "0.9.0";
  const majReseau = () => { $("#horsLigne").hidden = navigator.onLine; };
  window.addEventListener("online", majReseau); window.addEventListener("offline", majReseau); majReseau();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  // Demande au téléphone de ne jamais effacer nos données (photos, voix, carnet) pour faire de la place.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  window.APP = { toast, feuille, fermerFeuille, lieuActuel: () => { const e = stats().etapeActuelle; return e ? e.lieu : ""; } };

  if (!location.hash) location.hash = "#/accueil";
  rendre();
})();

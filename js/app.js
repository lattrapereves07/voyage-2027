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
    majPHP: 1, // 1er janv. : taux réel d'un retrait
    langue: "ceb",
    progres: {}, // { ceb: { motId: nbFoisSu } }
    rappelsSupprimes: [],
    valise: window.VALISE_DEFAUT.map((v) => ({ ...v, ok: false })),
    valiseSupprimes: [],
    sac: structuredClone(window.SAC_DEFAUT),
    son: true, // lecture audio des mots
    micro: true // exercices au micro (répéter, enregistrer une voix)
  });
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE));
      if (!s) return defaut();
      const d = defaut();
      // Ajoute les nouveaux rappels de base apparus dans une mise à jour de l'appli
      s.rappels.forEach((r) => { if (r.id === "r7" && /vaccins/.test(r.titre)) r.titre = "Trousse santé d'Isao"; });
      // Partage entre téléphones : chaque rappel porte une date de modification ; ce qui est déjà coché ou supprimé l'emporte sur l'état de départ
      s.rappels.forEach((r) => { if (r.m == null) r.m = r.fait ? 1 : 0; });
      (s.rappelsSupprimes || []).forEach((id) => { if (!s.rappels.some((r) => r.id === id)) s.rappels.push({ id, titre: "", date: "", cat: "autre", note: "", fait: false, del: true, m: 1 }); });
      const ids = new Set(s.rappels.map((r) => r.id));
      d.rappels.forEach((r) => { if (!ids.has(r.id) && !(s.rappelsSupprimes || []).includes(r.id)) s.rappels.push(r); });
      if (s.valise) { const vids = new Set(s.valise.map((v) => v.id)); d.valise.forEach((v) => { if (!vids.has(v.id) && !(s.valiseSupprimes || []).includes(v.id)) s.valise.push(v); }); }
      // Liste d'affaires (remplace « À emporter ») : on garde les objets ajoutés à la main
      if (!s.sac) s.sac = [...d.sac, ...(s.valise || []).filter((v) => v.id.startsWith("u")).map((v) => ({ id: v.id, qui: v.cat === "isao" ? "isao" : "tous", t: v.t, ess: false, ok: false, ok2: false, m: Date.now() }))];
      if (s.majPHP !== d.majPHP) { s.majPHP = d.majPHP; if (s.taux) s.taux.PHP = d.taux.PHP; }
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
  // Voix enregistrées par de vraies voix natives (fichiers audio/ de l'appli, gardés hors ligne)
  let _indexVoix = null;
  const indexVoix = () => _indexVoix || (_indexVoix = fetch("audio/index.json").then((r) => r.ok ? r.json() : {}).catch(() => ({})));
  async function parler(lang, mot) {
    if (!etat.son) return;
    if (audioEnCours) { audioEnCours.pause(); audioEnCours = null; }
    const blob = await voixGet(`${lang}:${mot.id}`);
    if (blob) {
      audioEnCours = new Audio(URL.createObjectURL(blob));
      audioEnCours.play();
      return;
    }
    const studio = (await indexVoix())[`${lang}:${mot.id}`];
    if (studio) { audioEnCours = new Audio(studio); audioEnCours.play().catch(() => toast("Son indisponible hors ligne pour l'instant")); return; }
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
      repet.start(); bouton.dataset.lbl = bouton.dataset.lbl || bouton.innerHTML; bouton.classList.add("enreg"); bouton.innerHTML = ICONES.stop + " Stop";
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
        bouton.classList.remove("enreg"); bouton.innerHTML = bouton.dataset.lbl || ICONES.micro;
        const blob = new Blob(morceaux, { type: morceaux[0]?.type || "audio/webm" });
        await voixSet(`${lang}:${mot.id}`, blob);
        toast("Voix enregistrée ✔︎ Elle remplace la voix de synthèse");
        rendre();
      };
      enreg.start();
      bouton.dataset.lbl = bouton.dataset.lbl || bouton.innerHTML; bouton.classList.add("enreg"); bouton.innerHTML = ICONES.stop + " Stop";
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
  let ui = { langMode: null, cat: null, index: 0, recapOnglet: "infos", quiz: null, isaoCat: "nature" };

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
    synchroPays();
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
    const rappelsRestants = etat.rappels.filter((r) => !r.fait && !r.del).length;
    return { prevu, parcouru, pays: pays.size, jour, mots, rappelsRestants, etapeActuelle: datees.filter((e) => versDate(e.du) <= today).pop() };
  }

  const DEVISES = { PHP: ["🇵🇭", "pesos"], HKD: ["🇭🇰", "dollars HK"], VND: ["🇻🇳", "dongs"], THB: ["🇹🇭", "bahts"], IDR: ["🇮🇩", "roupies"] };
  // « On est à… » : choisi à la main (etat.ici), sinon déduit des étapes datées
  function ici() {
    if (etat.ici) return etat.ici;
    const s = stats(), e = s.etapeActuelle, c = e ? coord(e) : null;
    if (s.jour >= 1 && c && c[2] !== "FR") return { nom: e.lieu, lat: c[0], lon: c[1], cc: c[2], auto: true };
    const hk = window.LIEUX["Hong Kong"];
    return { nom: "Hong Kong", lat: hk[0], lon: hk[1], cc: "HK", auto: true, avant: true };
  }
  // Page des proches : « On est à… » réglé à la main (ville + position arrondie à ~1 km). Sinon, c'est la dernière page du carnet qui compte.
  let _envoiPays = false;
  function synchroPays() {
    const c = localStorage.getItem("carnet-code"); if (!c || _envoiPays || !navigator.onLine) return;
    const v = etat.ici, r = (x) => Math.round(x * 100) / 100;
    const d = v && v.cc ? { pays: v.cc, ville: v.nom && v.nom !== (window.PAYS[v.cc] || {}).nom ? v.nom : null, lat: v.lat != null ? r(v.lat) : null, lon: v.lon != null ? r(v.lon) : null }
      : { pays: null, ville: null, lat: null, lon: null };
    const cle = JSON.stringify(d);
    if (localStorage.getItem("ici-publie") === cle) return;
    _envoiPays = true;
    window.CARNET.famille(c, "pays", d)
      .then(() => localStorage.setItem("ici-publie", cle)).catch(() => {}).finally(() => { _envoiPays = false; });
  }
  window.addEventListener("online", () => synchroPays());
  function deviseActuelle() {
    if (etat.devise) return etat.devise;
    const p = etat.ici ? etat.ici.cc : (stats().etapeActuelle ? coord(stats().etapeActuelle)[2] : null);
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
      <p class="petit">1 € ≈ ${etat.taux[d].toLocaleString("fr-FR")} ${DEVISES[d][1]} · taux approximatif, modifiable dans Récap › Argent</p></section>`;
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
    const p = etat.ici ? etat.ici.cc : e ? coord(e)[2] : null;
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

  // ---------- Infos utiles (vols, hôtels, navettes) : préparées par Claude, lues avec le code famille, gardées hors ligne ----------
  const CLE_INFOS = "infos-pratiques";
  const infosListe = () => ((JSON.parse(localStorage.getItem(CLE_INFOS) || "null") || {}).items || [])
    .slice().sort((a, b) => (a.jour + (a.heure || "")).localeCompare(b.jour + (b.heure || "")));
  let _infosT = 0;
  async function chargerInfos(force) {
    const c = localStorage.getItem("carnet-code");
    if (!c || !navigator.onLine || (!force && Date.now() - _infosT < 60000)) return;
    _infosT = Date.now();
    try {
      const r = await window.CARNET.famille(c, "infos");
      if (r && Array.isArray(r.items)) {
        const avant = localStorage.getItem(CLE_INFOS), neuf = JSON.stringify({ items: r.items, maj: r.maj });
        if (avant !== neuf) { localStorage.setItem(CLE_INFOS, neuf); if (!document.querySelector("#overlay:not([hidden])")) rendre(); }
      }
    } catch { /* hors ligne : on garde la copie du téléphone */ }
  }
  const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const jourInfo = (j) => new Date(j + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }).replace(/^\w/, (c) => c.toUpperCase()).replace(/ 1 /, " 1er ");
  const infoHTML = (x) => `<div class="info-carte"><h3><span>${esc(x.icone || "📌")}</span>${esc(x.titre)}</h3>
    <ul>${(x.lignes || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>${x.adresse || x.tel ? `<div class="info-actions">${x.adresse ? `<a class="info-tel" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(x.adresse)}" target="_blank" rel="noopener">🗺️ Itinéraire</a>` : ""}${x.tel ? `<a class="info-tel" href="tel:${esc(x.tel)}">📞 Appeler</a>` : ""}</div>` : ""}</div>`;
  function infosParJour(items) {
    const g = new Map(); items.forEach((x) => { if (!g.has(x.jour)) g.set(x.jour, []); g.get(x.jour).push(x); });
    return [...g.entries()];
  }
  function ongletInfos(z) {
    chargerInfos();
    const auj = jourLocal(), jours = infosParJour(infosListe());
    if (!jours.length) { z.innerHTML = `<p class="vide">Rien pour l'instant.</p>`; return; }
    const avenir = jours.filter(([j]) => j >= auj), passe = jours.filter(([j]) => j && j < auj), pistes = jours.filter(([j]) => !j); // sans date = simple piste
    const bloc = ([j, xs]) => `<section class="bloc info-jour"><h2>${j ? jourInfo(j) : "Pistes"}</h2>${xs.map(infoHTML).join("")}</section>`;
    z.innerHTML = avenir.map(bloc).join("") + pistes.map(bloc).join("") + (passe.length ? `<details class="info-passe"><summary>Passé</summary>${passe.map(bloc).join("")}</details>` : "");
  }

  // ---------- Page Accueil : blocs personnalisables (chaque téléphone garde son ordre) ----------
  const BLOCS = {
    infos: "🧭 Infos utiles (vols, navettes…)", ici: "🌏 Ici : pays, heure, devise", meteo: "⛅ Météo, marée, soleil", rappels: "📌 Rappels datés", phrase: "🌱 Phrase du jour",
    chercher: "🔎 Chercher un mot", carnet: "📖 Dernière page du carnet", ecrire: "✏️ Écrire, photo, brouillons", conv: "💱 Convertisseur"
  };
  const ORDRE_DEFAUT = ["infos", "ici", "meteo", "rappels", "phrase", "chercher", "ecrire", "carnet", "conv"];
  function ordreAccueil() {
    const a = etat.accueil || { ordre: ORDRE_DEFAUT, caches: [] };
    const ordre = a.ordre.filter((k) => BLOCS[k]);
    if (!ordre.includes("infos")) ordre.unshift("infos");
    ORDRE_DEFAUT.forEach((k) => { if (!ordre.includes(k)) ordre.push(k); });
    return { ordre, caches: a.caches || [] };
  }
  const FUSEAUX = { HK: "Asia/Hong_Kong", PH: "Asia/Manila", VN: "Asia/Ho_Chi_Minh", ID: "Asia/Makassar", TH: "Asia/Bangkok", FR: "Europe/Paris", CN: "Asia/Shanghai" };
  const heureDans = (tz, d = new Date()) => d.toLocaleTimeString("fr-FR", { timeZone: tz, hour: "2-digit", minute: "2-digit" });
  function decalage(tz) {
    const d = new Date(), h = (z) => new Date(d.toLocaleString("en-US", { timeZone: z }));
    return Math.round((h(tz) - h("Europe/Paris")) / 3600000);
  }
  const lieuMeteo = () => ici();
  const METEO_CODES = [[0, "☀️", "Grand soleil"], [1, "🌤️", "Plutôt beau"], [2, "⛅", "Quelques nuages"], [3, "☁️", "Couvert"], [48, "🌫️", "Brouillard"],
    [57, "🌦️", "Bruine"], [67, "🌧️", "Pluie"], [77, "❄️", "Neige"], [82, "🌦️", "Averses"], [86, "🌨️", "Averses de neige"], [99, "⛈️", "Orage"]];
  const meteoCode = (c) => METEO_CODES.find(([max]) => c <= max) || [0, "🌡️", ""];
  const CLE_METEO = "meteo-cache";
  async function chargerMeteo(l) {
    const base = `latitude=${l.lat}&longitude=${l.lon}&timezone=auto`;
    const [m, mer] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${base}&current=temperature_2m,weather_code,wind_speed_10m&daily=sunrise,sunset,uv_index_max,temperature_2m_max,temperature_2m_min&forecast_days=2`).then((r) => r.json()),
      fetch(`https://marine-api.open-meteo.com/v1/marine?${base}&hourly=sea_level_height_msl,wave_height&forecast_days=2`).then((r) => r.ok ? r.json() : null).catch(() => null)
    ]);
    const d = { lieu: l.nom, t: Date.now(), m, mer };
    localStorage.setItem(CLE_METEO, JSON.stringify(d));
    return d;
  }
  function marees(mer) {
    const h = mer?.hourly, z = h?.sea_level_height_msl;
    if (!z || z.every((v) => v == null)) return null;
    const maintenant = Date.now(), res = [];
    for (let i = 1; i < z.length - 1; i++) {
      if (z[i] == null || z[i - 1] == null || z[i + 1] == null) continue;
      const t = new Date(h.time[i] + ":00" + tzIso(mer.utc_offset_seconds)).getTime();
      if (t < maintenant) continue;
      if (z[i] > z[i - 1] && z[i] >= z[i + 1]) res.push(["haute", h.time[i]]);
      if (z[i] < z[i - 1] && z[i] <= z[i + 1]) res.push(["basse", h.time[i]]);
      if (res.length >= 2) break;
    }
    const vagues = h.wave_height?.find((v) => v != null);
    return { res, vagues };
  }
  const tzIso = (s = 0) => { const sg = s < 0 ? "-" : "+", a = Math.abs(s); return `${sg}${String(Math.floor(a / 3600)).padStart(2, "0")}:${String((a % 3600) / 60).padStart(2, "0")}`; };
  const hh = (iso) => iso ? iso.slice(11, 16).replace(":", "h") : "";
  function blocMeteoHTML(d, l) {
    if (!d) return `<p class="petit">${navigator.onLine ? "Chargement de la météo…" : "Pas encore de météo enregistrée : elle s'affichera à la prochaine connexion."}</p>`;
    const c = d.m.current || {}, dl = d.m.daily || {}, [, em, lib] = meteoCode(c.weather_code ?? 0);
    const age = Math.round((Date.now() - d.t) / 60000);
    const quand = age < 60 ? `il y a ${Math.max(1, age)} min` : age < 1440 ? `il y a ${Math.round(age / 60)} h` : `le ${new Date(d.t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`;
    const mr = marees(d.mer);
    return `<div class="mt-ligne"><span class="mt-em">${em}</span><div><b class="mt-temp">${Math.round(c.temperature_2m)}°</b><span>${lib}${dl.temperature_2m_max ? ` · ${Math.round(dl.temperature_2m_min[0])}° / ${Math.round(dl.temperature_2m_max[0])}°` : ""}</span></div></div>
      <div class="mt-puces">
        ${dl.sunrise ? `<span>🌅 ${hh(dl.sunrise[0])}</span><span>🌇 ${hh(dl.sunset[0])}</span>` : ""}
        ${dl.uv_index_max ? `<span>UV ${Math.round(dl.uv_index_max[0])}${dl.uv_index_max[0] >= 8 ? " ⚠️" : ""}</span>` : ""}
        ${c.wind_speed_10m != null ? `<span>💨 ${Math.round(c.wind_speed_10m)} km/h</span>` : ""}
        ${mr ? mr.res.map(([k, t]) => `<span>🌊 ${k === "haute" ? "haute" : "basse"} ${hh(t)}</span>`).join("") : ""}
        ${mr && mr.vagues != null ? `<span>vagues ${mr.vagues.toFixed(1).replace(".", ",")} m</span>` : ""}
      </div>
      <p class="petit">${esc(d.lieu)}${l.avant ? " (avant le départ)" : ""} · mis à jour ${quand}</p>`;
  }

  function pageAccueil() {
    document.body.classList.add("sans-tete");
    const s = stats();
    let gros, sur, sous;
    if (s.jour < 1) {
      const j = 1 - s.jour;
      sur = "Départ le 27 décembre"; gros = j <= 1 ? "Demain !" : `J-${j}`; sous = "Paris · Hong Kong · Cebu";
    } else {
      const ici = s.etapeActuelle;
      sur = "Jour"; gros = String(s.jour); sous = etat.ici ? esc(etat.ici.nom) : ici ? esc(ici.lieu) : "En route";
    }
    const { ordre, caches } = ordreAccueil();
    const l = lieuMeteo(), P = window.PAYS[l.cc] || {}, tz = FUSEAUX[l.cc] || "Asia/Manila";

    const B = {
      ici: () => {
        const dec = decalage(tz), d = !etat.devise && DEVISES[P.monnaie] ? P.monnaie : deviseActuelle();
        return `<section class="carte-acc acc-ici"><div class="ici-pays"><span class="ici-drap">${P.drapeau || "🌏"}</span><div><small>${l.avant ? "Première étape" : "On est à"}</small><b>${esc(l.nom === P.nom ? P.nom : l.nom)}</b>${l.nom !== P.nom ? `<span class="ici-sous">${esc(P.nom || "")}</span>` : ""}</div><button class="ici-chg" id="iciChg">📍 On est ailleurs</button></div>
          <div class="ici-grille">
            <div><small>Là-bas</small><b id="hLoc">${heureDans(tz)}</b></div>
            <div><small>France</small><b id="hFr">${heureDans("Europe/Paris")}</b><span>${dec > 0 ? "+" : ""}${dec} h là-bas</span></div>
            <div><small>Monnaie</small><b>${DEVISES[d] ? DEVISES[d][0] : ""} ${d}</b><span>1 € ≈ ${etat.taux[d].toLocaleString("fr-FR")}</span></div>
          </div></section>`;
      },
      meteo: () => `<section class="carte-acc acc-meteo"><div class="titre-ligne"><h2>Météo</h2><button class="lien-mini" id="mtMaj" aria-label="Actualiser la météo">↻ actualiser</button></div><div id="zMeteo">${blocMeteoHTML(JSON.parse(localStorage.getItem(CLE_METEO) || "null"), l)}</div></section>`,
      infos: () => {
        const auj = jourLocal(), j = infosParJour(infosListe()).find(([d]) => d >= auj);
        if (!j) return "";
        return `<section class="carte-acc acc-infos"><div class="titre-ligne"><h2>🧭 ${j[0] === auj ? "Aujourd'hui" : jourInfo(j[0])}</h2><a href="#/recap" class="lien" data-infos>Tout voir</a></div>
          ${j[1].map(infoHTML).join("")}</section>`;
      },
      rappels: () => {
        const r = etat.rappels.filter((x) => !x.fait && !x.del && x.date).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
        return `<section class="carte-acc acc-rappels"><div class="titre-ligne"><h2>📌 À venir</h2><a href="#/recap" class="lien">Tout voir</a></div>
          ${r.length ? r.map(rappelHTML).join("") : `<p class="vide">Aucun rappel daté à venir 🎉</p>`}</section>`;
      },
      phrase: () => {
        const Ph = window.PHRASES, i = ui.phrase ?? (Math.floor(Date.now() / 86400000) % Ph.length), [t, a] = Ph[i];
        return `<section class="carte-acc acc-phrase"><small>Phrase du jour</small><blockquote>${esc(t)}</blockquote><div class="ph-pied"><cite>${esc(a)}</cite><button class="lien-mini" id="phAutre">une autre ↻</button></div></section>`;
      },
      chercher: () => `<form class="carte-acc acc-chercher" id="fCh"><span>🔎</span><input id="accQ" type="search" placeholder="Chercher un mot ou une phrase…" autocomplete="off" aria-label="Chercher un mot"></form>`,
      ecrire: () => `<section class="carte-acc acc-ecrire"><button class="ec-btn" id="acEcr"><span>✏️</span>Écrire</button><button class="ec-btn" id="acPho"><span>📷</span>Photo</button><a class="ec-btn" href="#/carnet" id="acBr"><span>📝</span>Brouillons <i id="nbBr"></i></a></section>`,
      carnet: () => {
        const posts = JSON.parse(localStorage.getItem("carnet-cache") || "[]"), p = posts[0];
        const vu = localStorage.getItem("coms-lus") || localStorage.getItem("carnet-vu") || "";
        const nouv = posts.flatMap((x) => (x.commentaires || []).map((c) => ({ ...c, post: x }))).filter((c) => c.created_at > vu).sort((a, b) => b.created_at.localeCompare(a.created_at));
        if (!p) return `<section class="carte-acc acc-carnet"><h2>📖 Carnet</h2><p class="vide">Pas encore de page. La première ?</p></section>`;
        const img = (p.medias || []).find((m) => m.type !== "audio" && (m.type !== "video" || m.vignette));
        return `<a class="carte-acc acc-carnet" href="#/carnet"><h2>📖 Dernière page</h2>
          <div class="cr-post">${img ? `<img src="${esc(window.CARNET.urlMedia(img.vignette || img.chemin))}" alt="" loading="lazy">` : ""}<div><b>${esc(p.titre || new Date(p.jour + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }))}</b><p>${esc((p.texte || "").slice(0, 110))}${(p.texte || "").length > 110 ? "…" : ""}</p></div></div>
          ${nouv.length ? `<div class="cr-coms"><small>💬 ${nouv.length} nouveau${nouv.length > 1 ? "x" : ""} commentaire${nouv.length > 1 ? "s" : ""}</small>${nouv.slice(0, 3).map((c) => `<div><b>${esc(c.nom)}</b> ${esc(c.texte.slice(0, 80))}</div>`).join("")}</div>` : ""}</a>`;
      },
      conv: () => miniConv()
    };

    vue.innerHTML = `
      <section class="hero">${SCENE}
        <button class="icon-btn reglages-hero" data-reglages aria-label="Réglages">${ICONES.reglages}</button>
        <div class="compte"><small>${sur}</small><b>${gros}</b><span>${sous}</span></div>
      </section>
      <div class="acc-blocs">${ordre.filter((k) => !caches.includes(k)).map((k) => B[k]()).join("")}</div>
      <button class="btn sec perso-btn" id="persoAcc">🧩 Personnaliser l'accueil</button>`;
    vue.querySelectorAll("[data-infos]").forEach((a) => a.onclick = () => { ui.recapOnglet = "infos"; });
    chargerInfos();

    // Branchements
    brancherRappels(); brancherMiniConv();
    const ph = $("#phAutre"); if (ph) ph.onclick = () => { const n = window.PHRASES.length; let i; do i = Math.floor(Math.random() * n); while (i === ui.phrase && n > 1); ui.phrase = i; rendre(); };
    const fch = $("#fCh"); if (fch) fch.onsubmit = (ev) => { ev.preventDefault(); ui.langMode = "chercher"; ui.chQ = $("#accQ").value.trim(); location.hash = "#/langues"; };
    const ca = window.CARNET_APP;
    if ($("#acEcr")) {
      $("#acEcr").onclick = () => ca.editeur({ apres: rendre });
      $("#acPho").onclick = () => ca.editeur({ photo: true, apres: rendre });
      ca.brouillonsTout().then((b) => { const n = $("#nbBr"); if (n && b.length) n.textContent = b.length; }).catch(() => {});
    }
    if ($("#hLoc")) { clearInterval(ui.horloge); ui.horloge = setInterval(() => { const a = $("#hLoc"); if (!a) return clearInterval(ui.horloge); a.textContent = heureDans(tz); $("#hFr").textContent = heureDans("Europe/Paris"); }, 20000); }
    $("#persoAcc").onclick = personnaliserAccueil;
    const ic = $("#iciChg"); if (ic) ic.onclick = choisirIci;
    const mm = $("#mtMaj"); if (mm) mm.onclick = () => {
      if (!navigator.onLine) return toast("Pas de réseau : on garde la dernière météo");
      mm.textContent = "…"; chargerMeteo(l).then((d) => { const z = $("#zMeteo"); if (z) z.innerHTML = blocMeteoHTML(d, l); toast("Météo à jour ⛅"); })
        .catch(() => toast("Météo indisponible pour l'instant")).finally(() => { mm.textContent = "↻ actualiser"; });
    };

    // Rafraîchissements en ligne (on garde le cache si ça échoue)
    if (navigator.onLine && $("#zMeteo")) {
      const c = JSON.parse(localStorage.getItem(CLE_METEO) || "null");
      if (!c || c.lieu !== l.nom || Date.now() - c.t > 3600000) chargerMeteo(l).then((d) => { const z = $("#zMeteo"); if (z) z.innerHTML = blocMeteoHTML(d, l); }).catch(() => {});
    }
    if (navigator.onLine && ordre.includes("carnet") && !caches.includes("carnet") && Date.now() - (ui.carnetMaj || 0) > 300000) {
      ui.carnetMaj = Date.now();
      window.CARNET.chargerPosts().then((p) => { const avant = localStorage.getItem("carnet-cache"), apres = JSON.stringify(p); if (avant !== apres) { localStorage.setItem("carnet-cache", apres); if (window.majPastille) window.majPastille(); if (["", "accueil"].includes(route())) rendre(); } }).catch(() => {});
    }
  }

  // Choisir où l'on est : pays puis ville (ou GPS, ou automatique selon les étapes)
  function choisirIci() {
    const L = window.LIEUX, P = window.PAYS;
    let pays = (etat.ici || ici()).cc;
    feuille(`<h2>On est où ?</h2>
      <form id="iciF" class="rangee"><input id="iciQ" placeholder="Ville, plage, quartier…" autocomplete="off" style="flex:1"><button class="btn mini">🔎</button></form>
      <div id="iciRes"></div>
      <div class="chips" id="iciPays">${Object.entries(P).map(([k, v]) => `<button class="chip" data-p="${k}">${v.drapeau} ${esc(v.nom.split(" (")[0])}</button>`).join("")}</div>
      <div id="iciVilles"></div>
      <div class="rangee"><button class="btn" id="iciGps">📍 Me localiser</button><button class="btn sec" id="iciAuto">Selon nos étapes</button></div>`, (o) => {
      const villes = () => {
        o.querySelectorAll("[data-p]").forEach((b) => b.classList.toggle("actif", b.dataset.p === pays));
        const vs = Object.entries(L).filter(([, c]) => c[2] === pays);
        $("#iciVilles", o).innerHTML = `<p class="petit" style="margin:.6rem 0 .3rem">Où exactement ?</p><div class="chips">${vs.map(([n]) => `<button class="chip ${etat.ici && etat.ici.nom === n ? "actif" : ""}" data-v="${esc(n)}">${esc(n)}</button>`).join("")}</div>`;
        o.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => { const c = L[b.dataset.v]; fixer({ nom: b.dataset.v, lat: c[0], lon: c[1], cc: c[2] }); });
      };
      o.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { pays = b.dataset.p; villes(); });
      villes();
      const fixer = (v) => { etat.ici = v; etat.devise = null; sauver(); localStorage.removeItem(CLE_METEO); fermerFeuille(); rendre(); toast(`On est à ${v.nom} ${(P[v.cc] || {}).drapeau || ""}`); };
      $("#iciAuto", o).onclick = () => { etat.ici = null; etat.devise = null; sauver(); localStorage.removeItem(CLE_METEO); fermerFeuille(); rendre(); };
      $("#iciF", o).onsubmit = async (ev) => {
        ev.preventDefault(); const q = $("#iciQ", o).value.trim(); if (!q) return;
        const z = $("#iciRes", o); z.innerHTML = `<p class="petit">…</p>`;
        try {
          const res = await window.CARNET_APP.chercherLieux(q);
          z.innerHTML = res.length ? res.map((r, i) => `<button class="e-res" data-r="${i}"><b>${esc(r.ville)}</b><small>${esc(r.detail)}</small></button>`).join("") : `<p class="petit">Rien trouvé</p>`;
          z.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => { const r = res[+b.dataset.r]; fixer({ nom: r.ville, lat: r.lat, lon: r.lon, cc: r.pays }); });
        } catch { z.innerHTML = `<p class="petit">Pas de réseau</p>`; }
      };
      $("#iciGps", o).onclick = () => {
        if (!navigator.geolocation) return toast("Pas de GPS sur cet appareil");
        $("#iciGps", o).textContent = "📍 Recherche…";
        navigator.geolocation.getCurrentPosition((pos) => {
          const { latitude: la, longitude: lo } = pos.coords;
          if (navigator.onLine) { window.CARNET_APP.lieuDepuisGps(la, lo).then((r) => fixer({ nom: r.ville, lat: la, lon: lo, cc: r.pays })).catch(() => toast("Position introuvable")); return; }
          const [nom, c] = Object.entries(L).filter(([, c]) => P[c[2]]).sort((a, b) => distKm([la, lo], a[1]) - distKm([la, lo], b[1]))[0];
          const d = distKm([la, lo], c);
          fixer({ nom: d < 25 ? nom : `Près de ${nom}`, lat: la, lon: lo, cc: c[2] });
        }, () => { $("#iciGps", o).textContent = "📍 Me localiser"; toast("Position introuvable : choisis à la main"); }, { timeout: 15000, maximumAge: 600000 });
      };
    });
  }

  function personnaliserAccueil() {
    const st = ordreAccueil();
    feuille(`<h2>Mon accueil</h2><div id="persoListe"></div>
      <div class="rangee"><button class="btn" id="persoOk">C'est bon</button><button class="btn sec" id="persoRaz">Ordre d'origine</button></div>`, (o) => {
    const dessiner = () => {
      $("#persoListe", o).innerHTML = st.ordre.map((k, i) => `<div class="perso-ligne ${st.caches.includes(k) ? "masque" : ""}">
        <button class="perso-oeil" data-oeil="${k}" aria-label="Afficher ou masquer">${st.caches.includes(k) ? "🙈" : "👁️"}</button>
        <span>${BLOCS[k]}</span>
        <button data-mv="${i}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Monter">▲</button><button data-mv="${i}" data-d="1" ${i === st.ordre.length - 1 ? "disabled" : ""} aria-label="Descendre">▼</button></div>`).join("");
      o.querySelectorAll("[data-oeil]").forEach((b) => b.onclick = () => { const k = b.dataset.oeil; st.caches = st.caches.includes(k) ? st.caches.filter((x) => x !== k) : [...st.caches, k]; dessiner(); });
      o.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => { const i = +b.dataset.mv, j = i + +b.dataset.d; [st.ordre[i], st.ordre[j]] = [st.ordre[j], st.ordre[i]]; dessiner(); });
    };
    dessiner();
    const garder = () => { etat.accueil = { ordre: st.ordre, caches: st.caches }; sauver(); rendre(); };
    $("#persoOk", o).onclick = () => { garder(); fermerFeuille(); };
    $("#persoRaz", o).onclick = () => { st.ordre = [...ORDRE_DEFAUT]; st.caches = []; dessiner(); };
    });
  }

  // ---------- Page Langues ----------
  function pageLangues() {
    const L = window.LANGUES, lang = etat.langue, Lg = L[lang];
    $("#titre").textContent = "Langues";
    const ACTIONS = [
      ["apprendre", "📚", "Apprendre", "", "#ffe3a8"],
      ["quiz", "❓", "Me tester", "", "#d6f2ec"],
      ["isao", "🧒", "Jeu d'Isao", "", "#ffe0e8"],
      ["montrer", "🙋", "Montrer à quelqu'un", "", "#e3ecff"]
    ];
    const transports = !etat.son && !etat.micro;
    if (!ui.langMode) {
      vue.innerHTML = `
        <section class="langue-carte"><span class="dr">${Lg.drapeau}</span><div><small>J'apprends le</small><b>${esc(Lg.nom.split(" (")[0])}</b></div><button class="chg" id="lgChg">Changer</button></section>
        <button class="cherche-l" id="lgCh">🔎 Chercher un mot ou une phrase…</button>
        <div class="actions-l">${ACTIONS.map(([k, ic, t, d, c]) => `<button class="act" data-mode="${k}" style="--c:${c}"><span class="ic">${ic}</span><span class="tx"><b>${t}</b>${d ? `<span>${d}</span>` : ""}</span><span class="fl">›</span></button>`).join("")}</div>
        <section class="mode-l"><small>Où es-tu ?</small>
          <div class="seg"><button data-tr="0" class="${transports ? "" : "on"}">🔊 Normal</button><button data-tr="1" class="${transports ? "on" : ""}">🤫 Transports</button></div></section>`;
      $("#lgChg").onclick = choisirLangue;
      $("#lgCh").onclick = () => { ui.langMode = "chercher"; ui.chQ = ""; rendre(); };
      vue.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { ui.langMode = b.dataset.mode; ui.cat = null; ui.quiz = null; ui.index = 0; rendre(); window.scrollTo(0, 0); });
      vue.querySelectorAll("[data-tr]").forEach((b) => b.onclick = () => {
        const tr = b.dataset.tr === "1"; etat.son = !tr; etat.micro = !tr;
        if (tr) { speechSynthesis?.cancel(); if (audioEnCours) audioEnCours.pause(); }
        sauver(); rendre();
      });
      return;
    }
    const titres = { chercher: "🔎 Chercher", apprendre: "📚 Apprendre", quiz: "❓ Me tester", isao: "🧒 Jeu d'Isao", montrer: "🙋 Montrer" };
    vue.innerHTML = `<div class="sous-tete"><button class="retour-l" id="lgRet">‹ Langues</button><span>${titres[ui.langMode]} · ${Lg.drapeau} ${esc(Lg.nom.split(" ")[0])}${transports ? " · 🤫" : ""}</span></div><div id="zoneLang"></div>`;
    $("#lgRet").onclick = () => { ui.langMode = null; ui.cat = null; ui.quiz = null; rendre(); window.scrollTo(0, 0); };
    const zone = $("#zoneLang");
    ({ chercher: modeChercher, apprendre: modeApprendre, isao: modeIsao, quiz: modeQuiz, montrer: modeMontrer })[ui.langMode](zone, lang);
  }
  function choisirLangue() {
    const L = window.LANGUES, conseil = paysActuel();
    const OU = { ceb: "Cebu, Bohol, Siquijor, Moalboal…", tl: "Manille, et partout aux Philippines en secours", yue: "Hong Kong", vi: "Vietnam" };
    feuille(`<h2>Quelle langue ?</h2>${Object.entries(L).map(([k, v]) => `<button class="li-l ${k === etat.langue ? "on" : ""}" data-l="${k}"><span class="dr">${v.drapeau}</span><span><b>${esc(v.nom.split(" (")[0])}</b><small>${esc(OU[k] || v.ou)}${k === conseil ? " · conseillée ici" : ""}</small></span></button>`).join("")}`, (o) => {
      o.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { etat.langue = b.dataset.l; sauver(); ui.index = 0; ui.quiz = null; fermerFeuille(); rendre(); });
    });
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
        ${etat.son ? `<button class="gros-son" id="ecouter">${ICONES.son} Écouter</button>` : `<p class="petit">🤫 Mode Transports : lis la prononciation ci-dessus.</p>`}
        <div class="deux-b">
          <button class="b-pas" id="pasEncore">😕 Pas encore</button>
          <button class="b-sais ${su(lang, m.id) >= 2 ? "fait" : ""}" id="jeSais">${su(lang, m.id) >= 2 ? "⭐ Je le sais" : "😀 Je sais"}</button>
        </div>
        ${etat.micro ? `<button class="b-micro" id="repeter">🎙️ Je répète au micro</button>` : ""}
        <div class="nav-mots"><button class="btn sec mini" id="prec">← Avant</button><button class="btn sec mini" id="plein">${ICONES.agrandir} En grand</button><button class="btn sec mini" id="suiv">Après →</button></div>
        ${etat.micro ? `<p class="petit"><button class="lien-mini" id="enreg">Faire enregistrer un habitant</button> <span id="infoVoix"></span></p>` : `<p class="petit" id="infoVoix"></p>`}
      </section>
      <section class="bloc"><ul class="liste-mots">${ms.map((x, i) => `
        <li data-i="${i}"><span class="em">${x.e}</span><span class="txt"><b>${esc(x[lang].t)}</b><span class="petit">${esc(x.fr)}</span></span>${su(lang, x.id) >= 2 ? '<span class="etoile">⭐</span>' : ""}</li>`).join("")}
      </ul></section>`;
    voixGet(`${lang}:${m.id}`).then((b) => {
      if (b && etat.micro) $("#infoVoix").innerHTML = `· voix d'un habitant gardée <button class="lien-mini" id="effVoix">effacer</button>`;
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
    $("#pasEncore").onclick = () => { if (su(lang, m.id)) marquerSu(lang, m.id, -su(lang, m.id)); ui.index++; rendre(); };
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
      if (norm(inp.value).length < 2) { out.innerHTML = ""; return; }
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
      <div class="jeu">${ms.map((m, i) => `<button data-j="${i}" aria-label="${esc(m.fr)}"><span class="jeu-e">${m.e}</span><span class="jeu-fr">${esc(m.fr)}</span></button>`).join("")}</div>`;
    zone.querySelectorAll("[data-icat]").forEach((b) => b.onclick = () => { ui.isaoCat = b.dataset.icat; rendre(); });
    zone.querySelectorAll("[data-j]").forEach((b) => b.onclick = () => {
      const m = ms[+b.dataset.j];
      b.classList.remove("saute"); void b.offsetWidth; b.classList.add("saute");
      $("#bulle").innerHTML = `${esc(m[lang].t)}<small>${esc(m.fr)}${etat.son ? "" : ` · « ${esc(m[lang].ph)} »`}</small>`;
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
    zone.innerHTML = `      ${window.CATEGORIES.map((c) => {
        const ms = motsDe(lang, c.id); if (!ms.length || c.id === "nombres") return "";
        return `<section class="bloc"><h3>${c.emoji} ${esc(c.nom)}</h3><ul class="liste-mots">${ms.map((m) => `
          <li data-m="${m.id}"><span class="em">${m.e}</span><span class="txt"><b>${esc(m[lang].t)}</b><span class="petit">${esc(m.fr)}</span></span></li>`).join("")}</ul></section>`;
      }).join("")}`;
    zone.querySelectorAll("[data-m]").forEach((li) => li.onclick = () => montrerEnGrand(lang, window.MOTS.find((m) => m.id === li.dataset.m)));
  }

  // ---------- Page Récap ----------
  function pageRecap() {
    $("#titre").textContent = "Récap";
    const onglets = [["infos", "Infos utiles"], ["rappels", "À faire"], ["valise", "Nos affaires"], ["etapes", "Étapes"], ["pays", "Infos pays"], ["argent", "Argent"]];
    vue.innerHTML = `<div class="chips onglets">${onglets.map(([k, v]) => `<button class="chip ${k === ui.recapOnglet ? "actif" : ""}" data-o="${k}">${v}</button>`).join("")}</div><div id="zoneRecap"></div>`;
    vue.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => { ui.recapOnglet = b.dataset.o; rendre(); });
    if (ui.recapOnglet === "valise") sacSynchro(1); else if (ui.recapOnglet === "rappels") listeSynchro("rappels", 1);
    ({ infos: ongletInfos, rappels: ongletRappels, valise: ongletValise, etapes: ongletEtapes, pays: ongletPays, argent: ongletArgent })[ui.recapOnglet]($("#zoneRecap"));
  }

  // ---------- Nos affaires (partagées entre les téléphones) ----------
  const QUI_SAC = [["tous", "Tout le monde"], ["papa", "Louis"], ["maman", "Mathilde"], ["isao", "Isao"]];
  let _sacEnvoi = null, _sacMode = "grand", _sacEdit = null;
  // Listes partagées entre les téléphones (fusion objet par objet côté serveur)
  const _envois = {};
  function listeSynchro(nom, vite) {
    clearTimeout(_envois[nom]);
    _envois[nom] = setTimeout(async () => {
      const c = localStorage.getItem("carnet-code"); if (!c || !navigator.onLine) return;
      try {
        const r = await window.CARNET.famille(c, "sac", { nom, items: etat[nom] });
        if (r && Array.isArray(r.items)) {
          // On garde ce qui a changé sur ce téléphone pendant l'envoi, et on le renverra
          const avant = JSON.stringify(etat[nom]), local = etat[nom], serv = new Map(r.items.map((x) => [x.id, x]));
          const neufs = local.filter((x) => { const y = serv.get(x.id); return !y || (x.m || 0) > (y.m || 0); });
          neufs.forEach((x) => serv.set(x.id, x));
          etat[nom] = [...serv.values()]; sauver();
          if (neufs.length) listeSynchro(nom);
          const z = $("#zoneRecap");
          if (avant !== JSON.stringify(etat[nom]) && !(z && z.contains(document.activeElement)) && !document.querySelector("#overlay:not([hidden])")) rendre();
        }
      } catch { /* on réessaiera */ }
    }, vite ? 200 : 1200);
  }
  const sacSynchro = (vite) => listeSynchro("sac", vite);
  window.addEventListener("online", () => { listeSynchro("sac", 1); listeSynchro("rappels", 1); });
  const tirer = () => { if (document.visibilityState === "visible") { listeSynchro("sac", 1); listeSynchro("rappels", 1); chargerInfos(); } };
  setTimeout(tirer, 1500); setInterval(tirer, 15000);
  document.addEventListener("visibilitychange", tirer);

  function ongletValise(z) {
    const vivants = etat.sac.filter((x) => !x.del), etape = _sacMode === "etape";
    const liste = etape ? vivants.filter((x) => x.ess) : vivants, cle = etape ? "ok2" : "ok";
    const n = liste.filter((x) => x[cle]).length, pct = liste.length ? Math.round(100 * n / liste.length) : 0;
    const av = (q) => q === "tous" ? "" : `<svg viewBox="-4 -4 108 108" class="sac-av">${window.GOMMETTES.avatar(window.GOMMETTES.cfgAvatar(q))}</svg>`;
    z.innerHTML = `
      <div class="seg sac-mode"><button data-mode="grand" class="${etape ? "" : "on"}">🧳 Grand départ</button><button data-mode="etape" class="${etape ? "on" : ""}">⭐ Départ d'étape</button></div>
      <div class="valise-tete"><div><b>${n} / ${liste.length}</b></div><div class="valise-jauge"><i style="width:${pct}%"></i></div></div>
      ${QUI_SAC.map(([q, nom]) => {
        const items = liste.filter((x) => x.qui === q);
        if (etape && !items.length) return "";
        const tous = items.length && items.every((x) => x[cle]);
        return `<section class="bloc sac-groupe"><h3>${av(q)}${nom}${items.length ? `<button class="sac-tout" data-g="${q}" data-v="${tous ? 0 : 1}">${tous ? "Tout décocher" : "Tout cocher"}</button>` : ""}</h3>
          ${items.map((x) => `<div class="sac-ligne ${x[cle] ? "fait" : ""}"><label><input type="checkbox" data-c="${x.id}" ${x[cle] ? "checked" : ""}><span>${esc(x.t)}</span></label>
            <button class="sac-etoile ${x.ess ? "on" : ""}" data-e="${x.id}" aria-label="Essentiel">${x.ess ? "⭐" : "☆"}</button>${etape ? "" : `<button class="sac-sup" data-m="${x.id}" aria-label="Modifier">✏️</button>`}</div>
            ${_sacEdit === x.id ? `<form class="sac-ajout sac-modif" data-f="${x.id}"><input maxlength="80" value="${esc(x.t)}"><button aria-label="Enregistrer">✓</button><button type="button" class="sac-del" data-s="${x.id}">Supprimer</button></form>` : ""}`).join("")}
          ${etape ? "" : `<form class="sac-ajout" data-a="${q}"><input maxlength="80" placeholder="Ajouter…"><button aria-label="Ajouter">+</button></form>`}
        </section>`;
      }).join("") || `<p class="vide">Aucun ⭐</p>`}
      ${liste.length ? `<div class="rangee" style="justify-content:center;margin:1rem 0">${n < liste.length ? `<button class="btn sec" id="sacTout">✓ Tout cocher</button>` : ""}${n ? `<button class="btn sec" id="sacRaz">↺ Tout décocher</button>` : ""}</div>` : ""}`;
    const maj = (x, champs) => { Object.assign(x, champs, { m: Date.now() }); sauver(); ongletValise(z); sacSynchro(); };
    const trouve = (id) => etat.sac.find((y) => y.id === id);
    z.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { _sacMode = b.dataset.mode; ongletValise(z); });
    z.querySelectorAll("[data-c]").forEach((c) => c.onchange = () => maj(trouve(c.dataset.c), { [cle]: c.checked }));
    z.querySelectorAll("[data-e]").forEach((b) => b.onclick = () => { const x = trouve(b.dataset.e); maj(x, { ess: !x.ess }); });
    z.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { _sacEdit = _sacEdit === b.dataset.m ? null : b.dataset.m; ongletValise(z); const i = z.querySelector("[data-f] input"); if (i) i.focus(); });
    z.querySelectorAll("[data-f]").forEach((f) => f.onsubmit = (ev) => { ev.preventDefault(); const t = f.querySelector("input").value.trim(); _sacEdit = null; if (t) maj(trouve(f.dataset.f), { t }); else ongletValise(z); });
    z.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { const x = trouve(b.dataset.s); if (!confirm(`Supprimer « ${x.t} » ?`)) return; _sacEdit = null; maj(x, { del: true }); });
    z.querySelectorAll("[data-a]").forEach((f) => f.onsubmit = (ev) => {
      ev.preventDefault(); const t = f.querySelector("input").value.trim(); if (!t) return;
      etat.sac.push({ id: "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), qui: f.dataset.a, t, ess: false, ok: false, ok2: false, m: Date.now() });
      sauver(); ongletValise(z); sacSynchro();
      const nf = z.querySelector(`[data-a="${f.dataset.a}"] input`); if (nf) nf.focus();
    });
    const cocher = (items, v) => { const t = Date.now(); items.forEach((x) => { x[cle] = v; x.m = t; }); sauver(); ongletValise(z); sacSynchro(); };
    z.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => cocher(liste.filter((x) => x.qui === b.dataset.g), b.dataset.v === "1"));
    const tt = $("#sacTout", z); if (tt) tt.onclick = () => cocher(liste, true);
    const raz = $("#sacRaz", z); if (raz) raz.onclick = () => {
      if (!confirm("Tout décocher ?")) return;
      const t = Date.now(); liste.forEach((x) => { x[cle] = false; x.m = t; }); sauver(); ongletValise(z); sacSynchro();
    };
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
    vue.querySelectorAll("[data-r]").forEach((c) => c.onchange = () => { const r = etat.rappels.find((x) => x.id === c.dataset.r); r.fait = c.checked; r.m = Date.now(); sauver(); rendre(); listeSynchro("rappels"); });
    vue.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => editerRappel(etat.rappels.find((x) => x.id === b.dataset.edit)));
  }

  function ongletRappels(zone) {
    const tri = (a, b) => (a.date || "9999").localeCompare(b.date || "9999");
    const vivants = etat.rappels.filter((r) => !r.del);
    const afaire = vivants.filter((r) => !r.fait).sort(tri), faits = vivants.filter((r) => r.fait).sort(tri);
    zone.innerHTML = `
      <section class="bloc"><div class="rangee" style="justify-content:space-between"><h3 style="margin:0">À faire (${afaire.length})</h3><button class="btn mini" id="ajR">+ Ajouter</button></div>
        ${afaire.map(rappelHTML).join("") || "<p>Rien 🎉</p>"}</section>
      ${faits.length ? `<section class="bloc"><details><summary>Fait (${faits.length})</summary>${faits.map(rappelHTML).join("")}</details></section>` : ""}`;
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
        r.m = Date.now();
        if (nv) etat.rappels.push(r);
        sauver(); fermerFeuille(); rendre(); listeSynchro("rappels");
      };
      const sup = $("#fSup", o);
      if (sup) sup.onclick = () => { if (!confirm("Supprimer ce rappel ?")) return; Object.assign(r, { del: true, m: Date.now() }); sauver(); fermerFeuille(); rendre(); listeSynchro("rappels"); };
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
      <div class="chips" style="margin:.4rem 0 0">${[1, 5, 10, 20, 50, 100].map((v) => `<button class="chip" data-vite="${v}">${v} €</button>`).join("")}</div></section>
      <section class="bloc"><details><summary>Taux utilisés (1 € = …)</summary>
      ${devises.map((d) => `<label class="champ">${d}<input data-t="${d}" inputmode="decimal" value="${etat.taux[d]}"></label>`).join("")}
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
      <section class="bloc"><h3>Voix</h3><ul class="liste-mots">${lignes}</ul></section>
      <section class="bloc"><h3>Sauvegarde</h3>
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
  const VERSION = "0.36.2";
  const majReseau = () => { $("#horsLigne").hidden = navigator.onLine; };
  window.addEventListener("online", majReseau); window.addEventListener("offline", majReseau); majReseau();
  if ("serviceWorker" in navigator) {
    // Nouvelle version de l'appli : on recharge tout seul pour ne pas rester sur l'ancienne
    const avaitSW = !!navigator.serviceWorker.controller;
    const occupe = () => !!document.querySelector(".atelier, #overlay:not([hidden]), #verrou");
    let aRecharger = false;
    const recharger = () => { if (aRecharger && !occupe() && !window._recharge) { window._recharge = 1; location.reload(); } };
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (avaitSW) { aRecharger = true; recharger(); } });
    document.addEventListener("visibilitychange", recharger); window.addEventListener("hashchange", recharger);
    navigator.serviceWorker.register("sw.js").then((reg) => document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); })).catch(() => {});
  }
  // Demande au téléphone de ne jamais effacer nos données (photos, voix, carnet) pour faire de la place.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  window.APP = { toast, feuille, fermerFeuille, ici, lieuActuel: () => { const e = stats().etapeActuelle; return e ? e.lieu : ""; } };

  if (!location.hash) location.hash = "#/accueil";
  // L'appli est réservée à la famille : il faut le code famille (vérifié en ligne une fois)
  function verrou() {
    const v = document.createElement("div"); v.id = "verrou";
    v.innerHTML = `<form><h1>Voyage 2027</h1><input id="vCode" placeholder="Code famille" autocomplete="off" autocapitalize="none"><button class="btn">Entrer</button><p class="petit" id="vEtat"></p>
      <a href="carnet.html">Le carnet des trois explorateurs ›</a></form>`;
    document.body.appendChild(v);
    $("form", v).onsubmit = async (ev) => {
      ev.preventDefault(); const c = $("#vCode", v).value.trim().toLowerCase(); if (!c) return;
      const et = $("#vEtat", v);
      if (!navigator.onLine) { et.textContent = "Pas de réseau"; return; }
      et.textContent = "…";
      try { await window.CARNET.famille(c, "verifier"); } catch (e) { et.textContent = e.message; return; }
      localStorage.setItem("carnet-code", c); v.remove(); rendre(); listeSynchro("sac", 1); listeSynchro("rappels", 1);
    };
  }
  if (localStorage.getItem("carnet-code")) rendre(); else verrou();
})();

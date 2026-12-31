// Code partagé entre l'appli (famille) et la page des proches : lecture, affichage, réactions, commentaires.
window.CARNET = (() => {
  const C = window.CARNET_CFG;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const entetes = { apikey: C.cle, Authorization: "Bearer " + C.cle };

  async function rest(chemin, opts = {}) {
    const r = await fetch(`${C.url}/rest/v1/${chemin}`, { ...opts, headers: { ...entetes, "Content-Type": "application/json", ...(opts.headers || {}) } });
    const t = await r.text();
    if (!r.ok) throw new Error(t || r.status);
    return t ? JSON.parse(t) : null;
  }

  const chargerPosts = () => rest("posts?select=*,commentaires(*),reactions(*)&order=jour.desc,created_at.desc");

  async function famille(code, action, extra = {}) {
    const r = await fetch(`${C.url}/functions/v1/carnet-famille`, {
      method: "POST", headers: { ...entetes, "Content-Type": "application/json" }, body: JSON.stringify({ code, action, ...extra })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.erreur || "Erreur " + r.status);
    return d;
  }

  // Météo simple : code → [emoji, libellé]
  const METEO = { soleil: ["☀️", "Soleil"], eclaircies: ["🌤️", "Soleil et nuages"], nuages: ["☁️", "Nuageux"], averses: ["🌦️", "Soleil et averses"],
    pluie: ["🌧️", "Pluie"], orage: ["⛈️", "Orage"], brume: ["🌫️", "Brume"] };
  // Code météo Open-Meteo (WMO) → code simple
  const meteoDepuisWmo = (c) => c <= 1 ? "soleil" : c === 2 ? "eclaircies" : c === 3 ? "nuages" : c <= 48 ? "brume" : c >= 95 ? "orage" : (c >= 80 && c <= 82) ? "averses" : "pluie";
  const heureA = (tz) => { try { return new Date().toLocaleTimeString("fr-FR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
  // Heures « en direct » : toutes les 20 s
  setInterval(() => document.querySelectorAll("[data-heure-tz]").forEach((el) => { el.textContent = heureA(el.dataset.heureTz); }), 20000);
  const DRAPEAUX = (cc) => cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) : "";

  // ---- Chapitres : une étape du voyage = un chapitre (nommé par la famille à l'écriture)
  const DEPART = "2026-12-27", AVANT = "Avant le voyage";
  const cleCh = (n) => String(n || "").trim().toLowerCase();
  function chapitres(posts) {
    const asc = posts.slice().sort((a, b) => (a.jour + (a.created_at || "")).localeCompare(b.jour + (b.created_at || "")));
    const res = [];
    asc.forEach((p) => {
      const der = res[res.length - 1];
      let nom = String(p.chapitre || "").trim() || (p.jour < DEPART ? AVANT : "");
      if (!nom) nom = der ? der.nom : AVANT;
      if (der && cleCh(der.nom) === cleCh(nom)) der.posts.push(p);
      else res.push({ nom, posts: [p] });
    });
    res.forEach((c, i) => {
      c.n = i + 1; c.du = c.posts[0].jour; c.au = c.posts.map(finDe).sort().pop();
      const pays = c.posts.map((p) => p.pays).filter(Boolean);
      c.pays = pays.length ? pays.sort((a, b) => pays.filter((x) => x === b).length - pays.filter((x) => x === a).length)[0] : "";
      c.icone = c.nom === AVANT ? "🎒" : (DRAPEAUX(c.pays) || "📍");
      c.posts.reverse(); // le plus récent en haut, comme le reste du carnet
    });
    return res;
  }
  const fmtCourt = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(/^1 /, "1er ");
  const datesCh = (c) => c.du === c.au ? fmtCourt(c.du) : `${fmtCourt(c.du)} → ${fmtCourt(c.au)}`;

  const urlMedia = (chemin) => `${C.url}/storage/v1/object/public/${C.bucket}/${chemin}`;

  const fmtJour = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  // Article sur plusieurs jours : la date de fin voyage avec le dessin (gommettes.fin), sans colonne en plus
  const finDe = (p) => (p.gommettes && p.gommettes.fin > p.jour ? p.gommettes.fin : p.jour);
  function fmtPeriode(p) {
    const a = p.jour, b = finDe(p);
    if (a === b) return fmtJour(a);
    const d = (iso, o) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", o).replace(/^1(?!\d)/, "1er");
    const long = { day: "numeric", month: "long" };
    return `Du ${d(a, a.slice(0, 7) === b.slice(0, 7) ? { day: "numeric" } : long)} au ${d(b, long)}`;
  }
  const fmtQuand = (ts) => new Date(ts).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  function texteEnParagraphes(t) {
    return esc(t).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  }

  const textesOuverts = new Set(); // récits dépliés
  const comsOuverts = new Set(); // articles dont tous les messages sont dépliés
  function rendrePost(p, { famille: estFamille = false, enAttente = false } = {}) {
    const voix = (p.medias || []).filter((m) => m.type === "audio").map((m) =>
      `<div class="pc-voix"><span>🎙️ ${esc(m.legende || "La voix d'Isao")}</span><audio src="${esc(m.local || urlMedia(m.chemin))}" controls preload="none"></audio></div>`).join("");
    const medias = (p.medias || []).filter((m) => m.type !== "audio").map((m) => {
      const src = m.local || urlMedia(m.chemin);
      const vign = m.vignetteLocal || (m.vignette ? urlMedia(m.vignette) : "");
      const corps = m.type === "video"
        ? `<video crossorigin="anonymous" src="${esc(src)}" ${vign ? `poster="${esc(vign)}"` : ""} controls playsinline preload="none"></video>`
        : `<img crossorigin="anonymous" src="${esc(src)}" alt="${esc(m.legende || "")}" loading="lazy" data-zoom>`;
      // Vidéo : grande vignette avec ▶, lecture en plein écran
      if (m.type === "video" && vign) return `<figure class="pc-vid"><button type="button" class="pc-jouer" data-video="${esc(src)}" data-leg="${esc(m.legende || "")}" aria-label="Lire la vidéo"><img crossorigin="anonymous" src="${esc(vign)}" alt="${esc(m.legende || "")}" loading="lazy"><i>▶</i></button><figcaption>${esc(m.legende || "")}</figcaption></figure>`;
      return `<figure>${corps}<figcaption>${esc(m.legende || "")}</figcaption></figure>`;
    }).join("");
    // Beaucoup de médias : 4 vignettes et « +n » sur la dernière ; en grand, on les fait toutes défiler
    const visuels = (p.medias || []).filter((m) => m.type !== "audio"); // dans l'ordre choisi à l'écriture
    const nbV = visuels.filter((m) => m.type === "video").length, nbP = visuels.length - nbV;
    const combien = [nbV ? `🎥 ${nbV} vidéo${nbV > 1 ? "s" : ""}` : "", nbP ? `📷 ${nbP} photo${nbP > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
    const mosaique = visuels.length < 4 ? "" : `<div class="pc-mosaique-titre">${combien}</div><div class="pc-mosaique">${visuels.map((m, i) => {
      const src = m.local || urlMedia(m.chemin), video = m.type === "video";
      const image = video ? (m.vignetteLocal || (m.vignette ? urlMedia(m.vignette) : "")) : src;
      const reste = i === 3 ? visuels.length - 4 : 0;
      return `<button type="button" ${i > 3 ? "hidden" : ""} class="pc-tuile${video ? " video" : ""}" data-src="${esc(src)}" data-leg="${esc(m.legende || "")}" ${video ? `data-poster="${esc(image)}"` : ""} aria-label="${video ? "Lire la vidéo" : "Voir la photo"}">${image ? `<img crossorigin="anonymous" src="${esc(image)}" alt="${esc(m.legende || "")}" loading="lazy">` : ""}${reste ? `<b>+${reste}</b>` : video ? "<i>▶</i>" : ""}</button>`;
    }).join("")}</div>`;
    const actives = reactionsActives(p.reactions || []), compte = {}, qui = new Map(); // qui : ceux qui ont donné leur prénom
    actives.forEach((r) => {
      compte[r.emoji] = (compte[r.emoji] || 0) + 1;
      if (!r.nom) return;
      if (!qui.has(r.emoji)) qui.set(r.emoji, new Set());
      qui.get(r.emoji).add(r.nom);
    });
    const tag = monTag(), nom = monNom(estFamille);
    const miens = actives.filter((r) => r.tag === tag || (r.ancienne && nom && r.nom && r.nom.toLowerCase() === nom.toLowerCase())
      || (!r.nom && r.ancienne && localStorage.getItem(`reac-${p.id}-${r.emoji}`))).map((r) => r.emoji);
    const coms = (p.commentaires || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
    return `<article class="page-carnet" data-post="${esc(p.id || "")}"><div class="pc-papier">
      <div class="pc-tete"><div>
        <div class="pc-date${finDe(p) !== p.jour ? " periode" : ""}">${esc(fmtPeriode(p))}${(p.ville || p.lieu) ? ` · 📍 ${esc(p.ville || p.lieu)}${p.pays ? " " + DRAPEAUX(p.pays) : ""}` : ""}</div>
        ${p.titre ? `<h2 class="pc-titre"><span>${esc(p.titre)}</span></h2>` : ""}
        <div class="pc-auteur">par ${esc(p.auteur)}${enAttente ? ' · <span class="pc-attente">⏳ en attente de réseau</span>' : ""}</div>
      </div>
      ${p.meteo || p.temp != null ? `<div class="pc-meteo"><i>Météo du jour</i>${p.meteo && METEO[p.meteo] ? `<b>${METEO[p.meteo][0]}</b><span>${METEO[p.meteo][1]}</span>` : ""}${p.temp != null ? `<span>${Math.round(p.temp)} °C</span>` : ""}</div>` : ""}
      </div>
      ${p.texte ? `<div class="pc-texte">${texteEnParagraphes(p.texte)}</div>` : ""}
      ${mosaique || (medias ? `<div class="pc-medias n${Math.min((p.medias || []).filter((m) => m.type === "photo").length, 3)}">${medias}</div>` : "")}
      ${voix}
      ${p.gommettes && p.gommettes.items && p.gommettes.items.length ? `<figure class="pc-gommettes">${window.GOMMETTES.rendre(p.gommettes)}${p.gommettes.legende ? `<figcaption>${esc(p.gommettes.legende)}</figcaption>` : ""}</figure>` : ""}
      ${(p.isao || []).some((h) => window.GOMMETTES && window.GOMMETTES.estHumeur(h)) ? `<div class="pc-humeurs">${p.isao.filter((h) => window.GOMMETTES.estHumeur(h)).map((h) => `<span class="pc-hum2" title="${esc(window.GOMMETTES.EMOTIONS[h.split(":")[2]].nom)}"><svg viewBox="-4 -4 108 108">${window.GOMMETTES.humeurSVG(h)}</svg></span>`).join("")}</div>` : ""}
      ${(p.isao || []).filter((h) => !h.startsWith("h:")).length ? `<div class="pc-isao"><span class="pc-isao-lib">Isao se sent</span><span class="pc-isao-em">${p.isao.filter((h) => !h.startsWith("h:")).map((h) => window.GOMMETTES && window.GOMMETTES.estDessin(h) ? `<span class="pc-hum" title="${esc(window.GOMMETTES.dessins[h.slice(2)].nom)}">${window.GOMMETTES.mini(h)}</span>` : esc(h)).join(" ")}</span></div>` : ""}
      ${enAttente ? "" : `
      <div class="pc-reactions">${window.CARNET_CFG.reactions.map((e) => `<button class="pc-reac ${compte[e] ? "a" : ""} ${miens.includes(e) ? "moi" : ""}" data-reac="${e}" aria-pressed="${miens.includes(e)}">${e}${compte[e] ? ` <b>${compte[e]}</b>` : ""}</button>`).join("")}</div>
      ${qui.size ? `<div class="pc-qui">${[...qui].map(([e, n]) => `<span>${esc(e)} ${esc([...n].join(", "))}</span>`).join("")}</div>` : ""}
      <div class="pc-coms">
        ${coms.length ? `<button class="pc-plus" type="button" data-plus="${esc(p.id)}" >${comsOuverts.has(p.id) ? "Masquer les commentaires" : `Voir les commentaires (${coms.length})`}</button>` : ""}
        ${coms.map((c, i) => `<div class="pc-com" data-com="${esc(c.id)}" ${comsOuverts.has(p.id) ? "" : "hidden"}><b>${esc(c.nom)}</b> <span class="pc-quand">${esc(fmtQuand(c.created_at))}</span>${estFamille ? ` <button class="pc-sup" data-supcom="${esc(c.id)}" aria-label="Supprimer">✕</button>` : ""}<div>${esc(c.texte)}</div>${reacCom(c, estFamille)}</div>`).join("")}
        <button class="pc-ecrire" data-ecrire>💬 Écrire un mot</button>
        <form class="pc-form" data-form="${esc(p.id)}" hidden>
          <input name="nom" placeholder="Ton prénom" maxlength="60" required>
          <textarea name="texte" placeholder="Ton message" maxlength="1000" rows="2" required></textarea>
          <button class="pc-envoyer">Envoyer 💌</button>
        </form>
      </div>`}
      ${estFamille && p.id && !enAttente ? `<button class="pc-modpost" data-modpost="${esc(p.id)}">✏️ Modifier</button>` : ""}
      ${estFamille && p.id && !enAttente ? `<button class="pc-supposte" data-suppost="${esc(p.id)}">supprimer cette page</button>` : ""}
    </div></article>`;
  }

  // Réactions de la famille sur un commentaire (Louis, Mathilde, Isao) : visibles par tous, posées seulement depuis l'appli
  const ORDRE_FAM = ["papa", "maman", "isao"];
  function reacCom(c, estFamille) {
    const r = c.reac || {}, qui = ORDRE_FAM.filter((q) => r[q]);
    if (!qui.length && !estFamille) return "";
    const G = window.GOMMETTES;
    const NOMS = { papa: "Louis", maman: "Mathilde", isao: "Isao" }, groupes = new Map();
    qui.forEach((q) => { if (!groupes.has(r[q])) groupes.set(r[q], []); groupes.get(r[q]).push(NOMS[q]); });
    return `<div class="pc-com-reac">${[...groupes].map(([e, noms]) => `<button class="pc-cr" type="button" title="${esc(noms.join(", "))}" data-noms="${esc(noms.join(", "))}">${esc(e)}${noms.length > 1 ? `<b>${noms.length}</b>` : ""}</button>`).join("")}${estFamille ? `<button class="pc-cr-plus" data-reacom="${esc(c.id)}" aria-label="Réagir">♡</button>` : ""}</div>`;
  }

  // Une réaction par personne et par article ; retoucher la même la retire. Rien n'est effacé dans la base :
  // chaque toucher ajoute une ligne, la dernière de la personne gagne. L'identifiant de la ligne porte l'empreinte
  // du téléphone, puis 1111 (posée) ou 0000 (retirée).
  const hasard = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const enUuid = (h) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  function monTag() {
    let t = localStorage.getItem("carnet-appareil");
    if (!t) { t = hasard(8); localStorage.setItem("carnet-appareil", t); }
    return enUuid(t + "0".repeat(16)).slice(0, 18);
  }
  const monNom = (estFamille) => (estFamille && localStorage.getItem("carnet-moi")) || localStorage.getItem("carnet-nom") || "";
  const idReaction = (retirer) => enUuid(monTag().replace(/-/g, "") + (retirer ? "0000" : "1111") + hasard(6));
  function reactionsActives(lignes) {
    let actives = [];
    lignes.slice().sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach((r) => {
      const marque = String(r.id).slice(19, 23), ancienne = marque !== "1111" && marque !== "0000";
      const tag = ancienne ? r.id : String(r.id).slice(0, 18), n = (r.nom || "").toLowerCase();
      const avant = actives.length;
      actives = actives.filter((x) => x.tag !== tag && !(x.ancienne && n && (x.nom || "").toLowerCase() === n));
      if (marque === "0000") {
        // retrait d'une réaction sans prénom posée avant cette version
        if (avant === actives.length && !n) { const i = actives.findIndex((x) => x.ancienne && !x.nom && x.emoji === r.emoji); if (i >= 0) actives.splice(i, 1); }
        return;
      }
      actives.push({ tag, nom: r.nom, emoji: r.emoji, ancienne });
    });
    return actives;
  }

  // Qui a lu : la page des proches signale les pages restées à l'écran ; seule la famille voit la liste
  async function lectures(corps) {
    const r = await fetch(`${C.url}/functions/v1/carnet-lectures`, { method: "POST", headers: { ...entetes, "Content-Type": "application/json" }, body: JSON.stringify(corps), keepalive: true });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  let guetteur = null;
  function suivreLectures(conteneur) {
    if (localStorage.getItem("carnet-moi") || !window.IntersectionObserver) return; // nos téléphones ne comptent pas
    if (guetteur) guetteur.disconnect();
    const minuteries = new Map();
    guetteur = new IntersectionObserver((vues) => vues.forEach((v) => {
      clearTimeout(minuteries.get(v.target));
      if (!v.isIntersecting) return;
      minuteries.set(v.target, setTimeout(() => {
        const article = v.target.closest("[data-post]");
        if (document.visibilityState !== "visible" || !article || !article.isConnected) return;
        const post = article.dataset.post, nom = localStorage.getItem("carnet-nom") || "", cle = `lu-${post}`;
        if (localStorage.getItem(cle) === nom) return;
        lectures({ action: "lu", post, nom, tag: monTag().replace(/-/g, "") }).then(() => localStorage.setItem(cle, nom)).catch(() => {});
      }, 2000));
    }), { threshold: 0.6 });
    conteneur.querySelectorAll(".page-carnet .pc-tete").forEach((t) => guetteur.observe(t));
  }

  const lusOuverts = new Set();
  function afficherLectures(conteneur, parPage, posts) {
    // prénom retrouvé grâce aux réactions du même téléphone quand il manque
    const connus = new Map();
    posts.forEach((p) => (p.reactions || []).forEach((r) => { if (r.nom) connus.set(String(r.id).slice(0, 18).replace(/-/g, ""), r.nom); }));
    conteneur.querySelectorAll(".page-carnet[data-post]").forEach((a) => {
      const id = a.dataset.post, noms = new Map(); let anonymes = 0;
      (parPage[id] || []).forEach((l) => {
        const nom = (l.nom || connus.get(l.tag) || "").trim();
        if (!nom) anonymes++; else if (!["louis", "mathilde"].includes(nom.toLowerCase())) noms.set(nom.toLowerCase(), nom);
      });
      const total = noms.size + anonymes, reactions = a.querySelector(".pc-reactions");
      if (!total || !reactions) return;
      const detail = [...noms.values(), ...(anonymes ? [anonymes > 1 ? `quelqu'un ×${anonymes}` : "quelqu'un"] : [])].join(", ");
      const b = document.createElement("button"); b.type = "button"; b.className = "pc-lus";
      const etat = () => { b.textContent = lusOuverts.has(id) ? `👀 ${detail}` : `👀 Lu par ${total}`; };
      b.onclick = () => { if (lusOuverts.has(id)) lusOuverts.delete(id); else lusOuverts.add(id); etat(); };
      etat(); reactions.before(b);
    });
  }

  // Réactions et commentaires (pour tout le monde)
  function brancher(conteneur, { nomParDefaut = "", apres } = {}) {
    conteneur.querySelectorAll(".pc-medias img[data-zoom]").forEach((img) => img.onclick = () => {
      const imgs = [...img.closest(".pc-medias").querySelectorAll("img[data-zoom]")];
      visionneuse(imgs.map((i) => ({ src: i.src, leg: i.alt })), imgs.indexOf(img));
    });
    conteneur.querySelectorAll(".pc-tuile").forEach((b) => b.onclick = () => {
      const tuiles = [...b.parentElement.children];
      visionneuse(tuiles.map((t) => ({ src: t.dataset.src, leg: t.dataset.leg, video: t.classList.contains("video"), poster: t.dataset.poster })), tuiles.indexOf(b));
    });
    conteneur.querySelectorAll(".pc-jouer").forEach((b) => b.onclick = () => visionneuse([{ src: b.dataset.video, leg: b.dataset.leg, video: true, poster: b.querySelector("img").src }]));
    // Récit long : les premières lignes, puis « Voir plus »
    conteneur.querySelectorAll(".page-carnet .pc-texte").forEach((t) => {
      const id = t.closest("[data-post]").dataset.post || t.textContent;
      t.classList.add("court");
      if (!t.clientHeight || t.scrollHeight <= t.clientHeight + 4) { t.classList.remove("court"); return; }
      const b = document.createElement("button"); b.type = "button"; b.className = "pc-voirplus";
      const etat = () => { const ouvert = textesOuverts.has(id); t.classList.toggle("court", !ouvert); b.textContent = ouvert ? "Replier" : "Voir plus"; };
      b.onclick = () => { if (textesOuverts.has(id)) textesOuverts.delete(id); else textesOuverts.add(id); etat(); };
      t.after(b); etat();
    });
    conteneur.querySelectorAll("[data-plus]").forEach((b) => b.onclick = () => {
      const id = b.dataset.plus, ouvrir = !comsOuverts.has(id), coms = [...b.parentElement.querySelectorAll(".pc-com")];
      if (ouvrir) comsOuverts.add(id); else comsOuverts.delete(id);
      coms.forEach((c) => { c.hidden = !ouvrir; });
      b.textContent = ouvrir ? "Masquer les commentaires" : `Voir les commentaires (${coms.length})`;
    });
    meteoMaintenant(conteneur);
    conteneur.querySelectorAll(".pc-cr[data-noms]").forEach((b) => b.onclick = () => {
      const ouvert = b.classList.contains("voir");
      conteneur.querySelectorAll(".pc-cr.voir").forEach((x) => x.classList.remove("voir"));
      if (!ouvert) b.classList.add("voir");
    });
    const nomMemo = () => nomParDefaut || localStorage.getItem("carnet-nom") || "";
    conteneur.querySelectorAll(".pc-form input[name=nom]").forEach((i) => { if (!i.value) i.value = nomMemo(); });
    conteneur.querySelectorAll("[data-reac]").forEach((b) => b.onclick = async () => {
      const post = b.closest("[data-post]").dataset.post;
      const emoji = b.dataset.reac, retirer = b.classList.contains("moi"), rangee = [...b.parentElement.children];
      rangee.forEach((x) => { x.disabled = true; });
      try {
        await rest("reactions", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id: idReaction(retirer), post_id: post, emoji, nom: nomMemo() || null }) });
        if (!retirer) C.reactions.forEach((e) => localStorage.removeItem(`reac-${post}-${e}`));
        apres && await apres();
      } catch { alerteDouce(b, "Pas de réseau ?"); }
      rangee.forEach((x) => { x.disabled = false; });
    });
    conteneur.querySelectorAll("[data-ecrire]").forEach((b) => b.onclick = () => { const f = b.nextElementSibling; b.hidden = true; f.hidden = false; f.texte.focus(); });
    conteneur.querySelectorAll("form[data-form]").forEach((f) => f.onsubmit = async (e) => {
      e.preventDefault();
      const nom = f.nom.value.trim(), texte = f.texte.value.trim();
      if (!nom || !texte) return;
      localStorage.setItem("carnet-nom", nom);
      f.querySelector("button").disabled = true;
      try {
        await rest("commentaires", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ post_id: f.dataset.form, nom, texte }) });
        comsOuverts.add(f.dataset.form);
        apres && apres();
      } catch { alerteDouce(f, "Envoi impossible, réessaie"); f.querySelector("button").disabled = false; }
    });
  }

  // Photos en grand, on fait défiler avec le doigt
  function visionneuse(srcs, depart = 0) {
    const v = document.createElement("div");
    v.className = "visionneuse";
    v.innerHTML = `<div class="vz-bande">${srcs.map((s) => `<figure class="vz-case">${s.video ? `<div class="vz-video"><video src="${esc(s.src)}" poster="${esc(s.poster || "")}" controls playsinline preload="none"></video><i class="vz-attente" aria-label="Chargement"></i></div>` : `<img src="${esc(s.src)}" alt="">`}${s.leg ? `<figcaption>${esc(s.leg)}</figcaption>` : ""}</figure>`).join("")}</div>
      ${srcs.length > 1 ? `<div class="vz-vignettes">${srcs.map((s, i) => `<button type="button" aria-label="${s.video ? "Vidéo" : "Photo"} ${i + 1}">${(s.video ? s.poster : s.src) ? `<img src="${esc(s.video ? s.poster : s.src)}" alt="" loading="lazy">` : ""}${s.video ? "<i>▶</i>" : ""}</button>`).join("")}</div>` : ""}
      ${srcs.length > 1 ? `<button type="button" class="vz-fleche prec" aria-label="Précédente">‹</button><button type="button" class="vz-fleche suiv" aria-label="Suivante">›</button>` : ""}
      <button class="vz-fermer" aria-label="Fermer">✕</button>${srcs.length > 1 ? `<div class="vz-compte"><span>${depart + 1}</span> / ${srcs.length}</div>` : ""}`;
    document.body.appendChild(v); document.body.style.overflow = "hidden";
    const bande = v.querySelector(".vz-bande");
    // Vidéo : rond qui tourne tant que ça charge, et un nouvel essai tout seul si le premier échoue
    v.querySelectorAll(".vz-video").forEach((z) => {
      const film = z.querySelector("video"), rond = z.querySelector(".vz-attente"); let essais = 0;
      ["playing", "canplay", "pause"].forEach((n) => film.addEventListener(n, () => { rond.hidden = true; }));
      film.addEventListener("waiting", () => { rond.hidden = false; });
      film.addEventListener("error", () => {
        if (essais++ < 2) setTimeout(() => { if (film.isConnected) { film.load(); film.play().catch(() => {}); } }, 1500);
        else { rond.hidden = true; alerteDouce(z, "La vidéo ne charge pas, réessaie avec un meilleur réseau"); }
      });
    });
    const rang = v.querySelector(".vz-vignettes");
    if (rang) [...rang.children].forEach((b, i) => { b.onclick = () => { bande.scrollLeft = i * bande.clientWidth; montrer(i); }; });
    // Seule la vidéo affichée joue
    let courant = -1;
    const aller = (n) => { if (n < 0 || n >= srcs.length) return; bande.scrollLeft = n * bande.clientWidth; montrer(n); };
    const prec = v.querySelector(".vz-fleche.prec"), suiv = v.querySelector(".vz-fleche.suiv");
    if (prec) { prec.onclick = () => aller(courant - 1); suiv.onclick = () => aller(courant + 1); }
    const touches = (ev) => {
      if (!v.isConnected) return document.removeEventListener("keydown", touches);
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { ev.preventDefault(); aller(courant + (ev.key === "ArrowLeft" ? -1 : 1)); }
      else if (ev.key === "Escape") history.back();
    };
    document.addEventListener("keydown", touches);
    const montrer = (n) => {
      if (n === courant) return;
      courant = n;
      if (prec) { prec.hidden = n === 0; suiv.hidden = n === srcs.length - 1; }
      // la bande du bas suit : la vignette affichée reste au milieu
      [...(rang ? rang.children : [])].forEach((b, i) => b.classList.toggle("on", i === n));
      if (rang && rang.children[n]) { const b = rang.children[n]; rang.scrollTo({ left: b.offsetLeft - (rang.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }
      [...bande.children].forEach((cas, i) => {
        const film = cas.querySelector("video"); if (!film) return;
        cas.querySelector(".vz-attente").hidden = i !== n;
        if (i === n) { film.preload = "auto"; film.play().catch(() => { cas.querySelector(".vz-attente").hidden = true; }); } else film.pause();
      });
    };
    requestAnimationFrame(() => { bande.scrollLeft = depart * bande.clientWidth; montrer(depart); });
    bande.onscroll = () => { const n = Math.round(bande.scrollLeft / bande.clientWidth); const c = v.querySelector(".vz-compte span"); if (c) c.textContent = n + 1; montrer(n); };
    const fermer = () => { v.remove(); document.body.style.overflow = ""; window.removeEventListener("popstate", fermer); };
    v.querySelector(".vz-fermer").onclick = () => history.back();
    history.pushState({ vz: 1 }, ""); window.addEventListener("popstate", fermer); // le bouton retour du téléphone ferme
  }

  // Météo actuelle de chaque lieu (un seul appel pour tous les lieux, gardée 15 min)
  let meteoCache = { t: 0, d: {} };
  async function meteoMaintenant(conteneur) {
    const els = [...conteneur.querySelectorAll("[data-mnow]")]; if (!els.length) return;
    const cles = [...new Set(els.map((e) => e.dataset.mnow))];
    const manque = Date.now() - meteoCache.t > 900000 ? cles : cles.filter((c) => !meteoCache.d[c]);
    if (manque.length) {
      try {
        const [la, lo] = [manque.map((c) => c.split(",")[0]).join(","), manque.map((c) => c.split(",")[1]).join(",")];
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code`);
        const d = await r.json(); const liste = Array.isArray(d) ? d : [d];
        if (Date.now() - meteoCache.t > 900000) meteoCache = { t: Date.now(), d: {} };
        liste.forEach((x, i) => { if (x && x.current) meteoCache.d[manque[i]] = { m: meteoDepuisWmo(x.current.weather_code), t: Math.round(x.current.temperature_2m) }; });
      } catch { return; }
    }
    els.forEach((el) => { const m = meteoCache.d[el.dataset.mnow]; if (!m) return; el.textContent = `${METEO[m.m][0]} ${METEO[m.m][1]} · ${m.t} °C`; el.hidden = false; });
  }

  function alerteDouce(el, msg) {
    const s = document.createElement("div"); s.className = "pc-alerte"; s.textContent = msg;
    el.after(s); setTimeout(() => s.remove(), 2500);
  }

  return { lectures, suivreLectures, afficherLectures, rest, chargerPosts, famille, urlMedia, rendrePost, brancher, esc, METEO, meteoDepuisWmo, visionneuse, DRAPEAUX, chapitres, datesCh, DEPART, AVANT, cleCh };
})();

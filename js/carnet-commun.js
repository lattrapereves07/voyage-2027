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

  const urlMedia = (chemin) => `${C.url}/storage/v1/object/public/${C.bucket}/${chemin}`;

  const fmtJour = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const fmtQuand = (ts) => new Date(ts).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  function texteEnParagraphes(t) {
    return esc(t).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  }

  function rendrePost(p, { famille: estFamille = false, enAttente = false } = {}) {
    const voix = (p.medias || []).filter((m) => m.type === "audio").map((m) =>
      `<div class="pc-voix"><span>🎙️ ${esc(m.legende || "La voix d'Isao")}</span><audio src="${esc(m.local || urlMedia(m.chemin))}" controls preload="none"></audio></div>`).join("");
    const medias = (p.medias || []).filter((m) => m.type !== "audio").map((m) => {
      const src = m.local || urlMedia(m.chemin);
      const vign = m.vignetteLocal || (m.vignette ? urlMedia(m.vignette) : "");
      return m.type === "video"
        ? `<video crossorigin="anonymous" src="${esc(src)}" ${vign ? `poster="${esc(vign)}"` : ""} controls playsinline preload="none"></video>`
        : `<img crossorigin="anonymous" src="${esc(src)}" alt="" loading="lazy">`;
    }).join("");
    const compte = {};
    (p.reactions || []).forEach((r) => { compte[r.emoji] = (compte[r.emoji] || 0) + 1; });
    const coms = (p.commentaires || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
    return `<article class="page-carnet" data-post="${esc(p.id || "")}">
      <div class="pc-date">${esc(fmtJour(p.jour))}${p.lieu ? ` · 📍 ${esc(p.lieu)}` : ""}</div>
      ${p.titre ? `<h2 class="pc-titre">${esc(p.titre)}</h2>` : ""}
      <div class="pc-auteur">par ${esc(p.auteur)}${enAttente ? ' · <span class="pc-attente">⏳ en attente de réseau</span>' : ""}</div>
      ${p.texte ? `<div class="pc-texte">${texteEnParagraphes(p.texte)}</div>` : ""}
      ${medias ? `<div class="pc-medias n${Math.min((p.medias || []).filter((m) => m.type !== "audio").length, 3)}">${medias}</div>` : ""}
      ${voix}
      ${p.gommettes && p.gommettes.items && p.gommettes.items.length ? `<div class="pc-gommettes">${window.GOMMETTES.rendre(p.gommettes)}</div>` : ""}
      ${p.isao && p.isao.length ? `<div class="pc-isao"><span class="pc-isao-lib">Isao se sent</span><span class="pc-isao-em">${p.isao.map(esc).join(" ")}</span></div>` : ""}
      ${enAttente ? "" : `
      <div class="pc-reactions">${window.CARNET_CFG.reactions.map((e) => `<button class="pc-reac ${compte[e] ? "a" : ""}" data-reac="${e}">${e}${compte[e] ? ` <b>${compte[e]}</b>` : ""}</button>`).join("")}</div>
      <div class="pc-coms">
        ${coms.map((c) => `<div class="pc-com"><b>${esc(c.nom)}</b> <span class="pc-quand">${esc(fmtQuand(c.created_at))}</span>${estFamille ? ` <button class="pc-sup" data-supcom="${esc(c.id)}" aria-label="Supprimer">✕</button>` : ""}<div>${esc(c.texte)}</div></div>`).join("")}
        <form class="pc-form" data-form="${esc(p.id)}">
          <input name="nom" placeholder="Ton prénom" maxlength="60" required>
          <textarea name="texte" placeholder="Un petit mot pour les explorateurs…" maxlength="1000" rows="2" required></textarea>
          <button class="pc-envoyer">Envoyer 💌</button>
        </form>
      </div>`}
      ${estFamille && p.id && !enAttente ? `<button class="pc-supposte" data-suppost="${esc(p.id)}">supprimer cette page</button>` : ""}
    </article>`;
  }

  // Réactions et commentaires (pour tout le monde)
  function brancher(conteneur, { nomParDefaut = "", apres } = {}) {
    const nomMemo = () => localStorage.getItem("carnet-nom") || nomParDefaut;
    conteneur.querySelectorAll(".pc-form input[name=nom]").forEach((i) => { if (!i.value) i.value = nomMemo(); });
    conteneur.querySelectorAll("[data-reac]").forEach((b) => b.onclick = async () => {
      const post = b.closest("[data-post]").dataset.post;
      if (localStorage.getItem(`reac-${post}-${b.dataset.reac}`)) return; // une fois par emoji
      b.disabled = true;
      try {
        await rest("reactions", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ post_id: post, emoji: b.dataset.reac, nom: nomMemo() || null }) });
        localStorage.setItem(`reac-${post}-${b.dataset.reac}`, "1");
        apres && apres();
      } catch { alerteDouce(b, "Pas de réseau ?"); b.disabled = false; }
    });
    conteneur.querySelectorAll("form[data-form]").forEach((f) => f.onsubmit = async (e) => {
      e.preventDefault();
      const nom = f.nom.value.trim(), texte = f.texte.value.trim();
      if (!nom || !texte) return;
      localStorage.setItem("carnet-nom", nom);
      f.querySelector("button").disabled = true;
      try {
        await rest("commentaires", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ post_id: f.dataset.form, nom, texte }) });
        apres && apres();
      } catch { alerteDouce(f, "Envoi impossible, réessaie"); f.querySelector("button").disabled = false; }
    });
  }

  function alerteDouce(el, msg) {
    const s = document.createElement("div"); s.className = "pc-alerte"; s.textContent = msg;
    el.after(s); setTimeout(() => s.remove(), 2500);
  }

  return { rest, chargerPosts, famille, urlMedia, rendrePost, brancher, esc };
})();

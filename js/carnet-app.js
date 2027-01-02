// Carnet côté famille : écrire, compresser, mettre en file d'attente hors ligne, publier dès qu'il y a du réseau.
window.CARNET_APP = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = window.CARNET.esc;
  const A = () => window.APP; // outils de l'appli (toast, feuille…)
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const aujISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  const code = () => localStorage.getItem("carnet-code") || "";
  const auteurDefaut = () => localStorage.getItem("carnet-moi") || "";
  const choisirMoi = (n) => { localStorage.setItem("carnet-moi", n); localStorage.setItem("carnet-nom", n); localStorage.removeItem("reacom-qui"); };

  // ---------- File d'attente (IndexedDB) ----------
  const db = new Promise((ok, ko) => {
    const r = indexedDB.open("voyage2027-carnet", 2);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains("attente")) r.result.createObjectStore("attente", { keyPath: "client_id" });
      if (!r.result.objectStoreNames.contains("brouillons")) r.result.createObjectStore("brouillons", { keyPath: "id" });
    };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  const tx = async (mode, fn, store = "attente") => { const d = await db; return new Promise((ok, ko) => { const t = d.transaction(store, mode); const res = fn(t.objectStore(store)); t.oncomplete = () => ok(res && res.result); t.onerror = () => ko(t.error); }); };
  // Brouillons : pages pas encore prêtes, gardées sur le téléphone
  const brouillonsTout = () => tx("readonly", (s) => s.getAll(), "brouillons");
  const brouillonMettre = (x) => tx("readwrite", (s) => s.put(x), "brouillons");
  const brouillonSuppr = (id) => tx("readwrite", (s) => s.delete(id), "brouillons");
  const attenteTout = () => tx("readonly", (s) => s.getAll());
  const attenteMettre = (x) => tx("readwrite", (s) => s.put(x));
  const attenteSuppr = (id) => tx("readwrite", (s) => s.delete(id));

  // ---------- Compression ----------
  async function compresserImage(fichier, max = 1600, qualite = 0.82) {
    const bmp = await createImageBitmap(fichier, { imageOrientation: "from-image" });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const w = c.width, h = c.height;
    bmp.close(); // libère la mémoire tout de suite (important avec beaucoup de photos)
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", qualite));
    c.width = c.height = 0;
    if (!blob) throw new Error("Photo impossible à préparer");
    return { blob, w, h };
  }

  function typeVideoSortie() {
    const t = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    return t.find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || "";
  }

  // Durée réelle d'un fichier vidéo (les enregistrements du navigateur ne l'indiquent pas toujours)
  async function dureeVideo(source) {
    const v = document.createElement("video"), url = typeof source === "string" ? source : URL.createObjectURL(source);
    const d = await new Promise((ok) => {
      const fini = () => { if (isFinite(v.duration) && v.duration > 0) ok(v.duration); };
      v.onloadedmetadata = () => { if (isFinite(v.duration)) fini(); else v.currentTime = 1e7; };
      v.ondurationchange = fini;
      v.onerror = () => ok(null);
      setTimeout(() => ok(null), 8000);
      v.preload = "metadata"; v.src = url;
    });
    if (url !== source) URL.revokeObjectURL(url);
    v.removeAttribute("src"); v.load();
    return d;
  }
  const mmss = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

  // Un fichier n'est envoyé tel quel que s'il se lit partout : H.264 ordinaire (ni 4:4:4, ni 10 bits, ni HEVC)
  async function lisiblePartout(fichier) {
    if (fichier.type !== "video/mp4" || fichier.size > 50 * 1024 * 1024) return false;
    const o = new Uint8Array(await fichier.arrayBuffer());
    for (let i = o.indexOf(97); i >= 0; i = o.indexOf(97, i + 1)) // "avcC"
      if (o[i + 1] === 118 && o[i + 2] === 99 && o[i + 3] === 67 && o[i + 4] === 1) return [66, 77, 88, 100].includes(o[i + 5]);
    return false;
  }

  // Ré-encode image par image (WebCodecs, bibliothèque Mediabunny) : fluide, et un MP4 standard lisible partout.
  // Renvoie null si le téléphone ne sait pas le faire : on passe alors par l'ancienne méthode.
  async function convertirVideo(fichier, duree, W, H, progression) {
    if (!window.VideoEncoder) return null;
    let veille = null;
    try {
      const M = await import("./vendor/mediabunny.min.mjs");
      const input = new M.Input({ source: new M.BlobSource(fichier), formats: M.ALL_FORMATS });
      const sortie = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: "in-memory" }), target: new M.BufferTarget() });
      const debit = Math.round(Math.min(2_500_000, 44 * 8 * 1024 * 1024 / duree - 100_000)); // toujours sous 50 Mo
      const conv = await M.Conversion.init({ input, output: sortie, showWarnings: false,
        video: { width: W, height: H, fit: "contain", codec: "avc", bitrate: debit, forceTranscode: true },
        audio: { codec: "aac" } }); // le son AAC du téléphone est recopié tel quel
      // ni image ni son ne doivent être perdus en route
      if (!conv.isValid || conv.discardedTracks.some((d) => ["video", "audio"].includes(d.track.type))) return null;
      conv.onProgress = (p) => progression && progression(p);
      try { veille = await navigator.wakeLock.request("screen"); } catch { /* pas disponible */ }
      await conv.execute();
      const blob = new Blob([sortie.target.buffer], { type: "video/mp4" });
      const d = await dureeVideo(blob);
      return d && d >= duree - 1.5 ? blob : null;
    } catch (err) { console.warn("conversion vidéo", err); return null; }
    finally { veille && veille.release().catch(() => {}); }
  }

  // Vidéo en 720p. Garder l'écran allumé.
  async function compresserVideo(fichier, progression) {
    const url = URL.createObjectURL(fichier);
    const v = document.createElement("video");
    v.src = url; v.playsInline = true; v.preload = "auto";
    await new Promise((ok, ko) => { v.onloadedmetadata = ok; v.onerror = () => ko(new Error("Vidéo illisible")); });
    const duree = v.duration;
    if (duree > 180) throw new Error("Vidéo trop longue (3 min max). Coupe-la dans la galerie d'abord.");
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    const W = Math.round(v.videoWidth * k / 2) * 2, H = Math.round(v.videoHeight * k / 2) * 2;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    // vignette (première image)
    v.currentTime = Math.min(0.5, duree / 2);
    await new Promise((ok) => { v.onseeked = ok; });
    ctx.drawImage(v, 0, 0, W, H);
    const vk = Math.min(1, 640 / Math.max(W, H));
    const cv = document.createElement("canvas"); cv.width = Math.round(W * vk); cv.height = Math.round(H * vk);
    cv.getContext("2d").drawImage(c, 0, 0, cv.width, cv.height);
    const vignette = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.75));
    v.currentTime = 0;
    await new Promise((ok) => { v.onseeked = ok; });

    const mime = typeVideoSortie();
    const lisible = await lisiblePartout(fichier);
    const petiteDeja = fichier.size < 6 * 1024 * 1024 && lisible;
    if (!mime || petiteDeja) {
      URL.revokeObjectURL(url);
      return { blob: fichier, vignette, w: v.videoWidth, h: v.videoHeight, type: fichier.type };
    }
    const converti = await convertirVideo(fichier, duree, W, H, progression);
    if (converti) {
      URL.revokeObjectURL(url);
      if (lisible && converti.size > fichier.size && fichier.size < 20 * 1024 * 1024) return { blob: fichier, vignette, w: v.videoWidth, h: v.videoHeight, type: fichier.type };
      return { blob: converti, vignette, w: W, h: H, type: "video/mp4" };
    }
    const flux = c.captureStream(30);
    // le son passe par WebAudio, sans sortir dans le haut-parleur
    let actx;
    try {
      actx = new AudioContext();
      const src = actx.createMediaElementSource(v);
      const dest = actx.createMediaStreamDestination();
      src.connect(dest);
      dest.stream.getAudioTracks().forEach((t) => flux.addTrack(t));
    } catch { /* vidéo sans son */ }
    let veille = null; try { veille = await navigator.wakeLock.request("screen"); } catch { /* pas disponible */ }
    const morceaux = [];
    const rec = new MediaRecorder(flux, { mimeType: mime, videoBitsPerSecond: 2_000_000, audioBitsPerSecond: 96_000 });
    rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
    const fini = new Promise((ok) => { rec.onstop = ok; });
    let actif = true;
    const dessiner = () => {
      if (!actif) return;
      ctx.drawImage(v, 0, 0, W, H);
      progression && progression(Math.min(1, v.currentTime / duree));
      v.requestVideoFrameCallback ? v.requestVideoFrameCallback(dessiner) : requestAnimationFrame(dessiner);
    };
    v.onended = () => { actif = false; rec.stop(); };
    rec.start(1000);
    await v.play();
    dessiner();
    await fini;
    actx && actx.close();
    URL.revokeObjectURL(url);
    veille && veille.release().catch(() => {});
    const blob = new Blob(morceaux, { type: mime.split(";")[0] });
    // Jamais de vidéo coupée : si la compression a perdu des secondes, on envoie l'original
    const sortie = await dureeVideo(blob);
    if (sortie && sortie < duree - 1.5) {
      if (fichier.size > 50 * 1024 * 1024) throw new Error("La compression a coupé la vidéo. Réessaie, écran allumé, ou raccourcis-la.");
      return { blob: fichier, vignette, w: v.videoWidth, h: v.videoHeight, type: fichier.type };
    }
    if (lisible && blob.size > fichier.size) return { blob: fichier, vignette, w: v.videoWidth, h: v.videoHeight, type: fichier.type };
    return { blob, vignette, w: W, h: H, type: mime.split(";")[0] };
  }

  const extDe = (type) => ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/mpeg": "mp3" }[type.split(";")[0]] || "bin");

  // ---------- Synchronisation ----------
  let enCours = false;
  async function synchroniser(silencieux = true) {
    if (enCours || !navigator.onLine) return;
    enCours = true;
    let publies = 0;
    try {
      const c = code();
      const liste = await attenteTout();
      if (!liste.length) return;
      if (!c) { if (!silencieux) A().toast("Ajoute le code famille (bouton « Code famille » du carnet)"); return; }
      for (const item of liste.sort((a, b) => a.cree - b.cree)) {
       try {
        // 1. envoyer les fichiers pas encore envoyés
        const aEnvoyer = [];
        item.fichiers.forEach((f, i) => {
          if (!f.chemin) aEnvoyer.push({ i, cle: "chemin", blob: f.blob, type: f.type });
          if (f.vignetteBlob && !f.vignette) aEnvoyer.push({ i, cle: "vignette", blob: f.vignetteBlob, type: "image/jpeg" });
        });
        if (aEnvoyer.length) {
          let cibles = [];
          for (let k = 0; k < aEnvoyer.length; k++) {
            // Les adresses d'envoi sont demandées par lots de 20
            if (k % 20 === 0) cibles = (await window.CARNET.famille(c, "preparer", { fichiers: aEnvoyer.slice(k, k + 20).map((x) => ({ ext: extDe(x.type) })) })).fichiers;
            const x = aEnvoyer[k], cible = cibles[k % 20];
            if (!cible) throw new Error("Envoi incomplet, réessaie");
            const r = await fetch(cible.url, { method: "PUT", headers: { "Content-Type": x.type.split(";")[0], "x-upsert": "true" }, body: x.blob });
            if (!r.ok) throw new Error("Envoi du fichier refusé (" + r.status + ")");
            item.fichiers[x.i][x.cle] = cible.chemin;
            await attenteMettre(item); // on garde la progression si le réseau coupe
          }
        }
        // 2. publier la page
        const medias = item.fichiers.map((f) => ({ type: f.genre, chemin: f.chemin, vignette: f.vignette || null, w: f.w, h: f.h, legende: f.legende || null }));
        const { post } = await window.CARNET.famille(c, "publier", { post: { ...item.post, client_id: item.client_id, medias } });
        // Si le serveur n'a pas tout gardé, la page reste sur le téléphone
        if (post && post.medias && post.medias.length < medias.length) throw new Error(`${post.medias.length} photos sur ${medias.length} enregistrées`);
        await attenteSuppr(item.client_id);
        publies++;
       } catch (e) {
        const erreur = navigator.onLine ? e.message : "Pas de réseau", nouvelle = erreur !== item.erreur;
        item.erreur = erreur;
        await attenteMettre(item);
        if (!silencieux) A().toast("Publication interrompue : " + erreur);
        if (nouvelle) rafraichir(); // sinon la page relancerait l'envoi en boucle
       }
      }
    } catch (e) {
      if (!silencieux) A().toast("Publication interrompue : " + e.message);
    } finally {
      enCours = false;
      if (publies) { A().toast(publies > 1 ? `${publies} pages publiées ✨` : "Page publiée ✨"); rafraichir(); }
    }
  }
  window.addEventListener("online", () => synchroniser());
  setTimeout(() => synchroniser(), 3000);

  // ---------- Page Carnet (famille) ----------
  let vueEl = null;
  const CACHE = "carnet-cache";
  // Messages des proches : ceux arrivés depuis la dernière fois qu'on a ouvert la liste sont « nouveaux »
  const tousMessages = () => JSON.parse(localStorage.getItem(CACHE) || "[]")
    .flatMap((p) => (p.commentaires || []).map((c) => ({ ...c, post: p })))
    .filter((c) => (c.nom || "").trim().toLowerCase() !== auteurDefaut().toLowerCase())
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const lusJusqua = () => localStorage.getItem("coms-lus") || new Date(Date.now() - 2 * 86400000).toISOString();
  const nbNouveaux = () => tousMessages().filter((c) => c.created_at > lusJusqua()).length;
  function pastille() {
    const a = document.querySelector('.tabbar a[data-tab="carnet"]'); if (!a) return;
    const n = nbNouveaux(); let p = a.querySelector(".pastille");
    if (!n) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("span"); p.className = "pastille"; a.appendChild(p); }
    p.textContent = n;
  }
  setTimeout(pastille, 0);
  window.majPastille = pastille;
  function ouvrirMessages(rendreTout) {
    const liste = tousMessages().slice(0, 40), avant = lusJusqua();
    A().feuille(`<h2>Messages</h2>${liste.map((c, i) => `<button type="button" class="msg ${c.created_at > avant ? "neuf" : ""}" data-msg="${i}"><b>${esc(c.nom)}</b> ${esc(c.texte)}<small>sur « ${esc(c.post.titre || "Sans titre")} » · ${new Date(c.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></button>`).join("") || "<p>Pas encore de message.</p>"}
      <div class="rangee"><button class="btn sec" id="msgFermer">Fermer</button></div>`, (o) => {
      $("#msgFermer", o).onclick = A().fermerFeuille;
      o.querySelectorAll("[data-msg]").forEach((b) => b.onclick = () => {
        const c = liste[+b.dataset.msg];
        A().fermerFeuille();
        const art = vueEl.querySelector(`[data-post="${c.post.id}"]`); if (!art) return;
        const plus = art.querySelector("[data-plus]"), com = art.querySelector(`[data-com="${c.id}"]`);
        if (com && com.hidden && plus) plus.click();
        if (com) { com.classList.add("vise"); com.scrollIntoView({ block: "center" }); setTimeout(() => com.classList.remove("vise"), 4000); }
        else art.scrollIntoView();
      });
    });
    if (tousMessages()[0]) localStorage.setItem("coms-lus", tousMessages()[0].created_at > new Date().toISOString() ? tousMessages()[0].created_at : new Date().toISOString());
    pastille(); rendreTout();
  }
  function rafraichir() { if (vueEl && location.hash.startsWith("#/carnet")) page(vueEl); }

  let enFile = [];
  async function page(vue) {
    vueEl = vue;
    const attente = await attenteTout();
    enFile = attente;
    const brouillons = (await brouillonsTout()).sort((a, b) => b.maj - a.maj);
    localStorage.setItem("carnet-vu", new Date().toISOString());
    let posts = JSON.parse(localStorage.getItem(CACHE) || "[]");
    const urlsLocales = [];
    const rendreTout = () => {
      urlsLocales.forEach(URL.revokeObjectURL); urlsLocales.length = 0;
      const pagesAttente = attente.sort((a, b) => b.cree - a.cree).map((it) => {
        const local = (blob, chemin) => { if (!blob) return chemin ? window.CARNET.urlMedia(chemin) : ""; const u = URL.createObjectURL(blob); urlsLocales.push(u); return u; };
        const medias = it.fichiers.map((f) => ({ type: f.genre, local: local(f.blob, f.chemin), vignetteLocal: local(f.vignetteBlob, f.vignette), legende: f.legende }));
        return window.CARNET.rendrePost({ ...it.post, medias }, { famille: true, enAttente: true });
      }).join("");
      vue.innerHTML = `
        ${auteurDefaut() ? "" : `<section class="bloc"><h3>Ce téléphone est à</h3><div class="chips">${["Louis", "Mathilde"].map((n) => `<button class="chip" data-moi="${n}">${n}</button>`).join("")}</div></section>`}
        <section class="bloc">
          <div class="rangee" style="justify-content:space-between">
            <button class="btn corail" id="ecrire">Écrire une page</button>
            <span class="rangee"><button class="btn sec mini" id="vignettes">Nos vignettes</button><button class="btn sec mini" id="regCarnet">Code famille</button></span>
          </div>
          <button class="btn sec btn-messages" id="messages">💬 Messages${nbNouveaux() ? ` <span class="pastille">${nbNouveaux()}</span>` : ""}</button>
          <p class="petit" style="margin-top:.6rem">${attente.length ? `⏳ ${attente.length} page(s) en attente · <button class="lien-mini" id="syncMaint">publier maintenant</button>${attente.some((x) => x.erreur) ? `<br><span style="color:var(--rouge)">Échec : ${esc(attente.find((x) => x.erreur).erreur)}</span>` : ""}` : "Tout est publié."}
            · <a href="carnet.html" target="_blank" rel="noopener">voir la page des proches ↗</a></p>
          ${code() ? "" : `<p class="petit" style="color:var(--rouge)">Code famille manquant : touche « Code famille » pour pouvoir publier.</p>`}
        </section>
        ${brouillons.length ? `<section class="bloc brouillons"><h3>📝 Brouillons</h3>${brouillons.map((b) => `<div class="brouillon">
          <span class="txt"><b>${esc(b.e.titre || (b.e.texte || "").slice(0, 40) || "Sans titre")}</b><span class="petit">${b.e.fichiers.length ? `📷 ${b.e.fichiers.length} · ` : ""}${new Date(b.maj).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></span>
          <button class="btn mini" data-brouv="${b.id}">Reprendre</button><button class="lien-mini" data-brsup="${b.id}" aria-label="Supprimer">✕</button></div>`).join("")}</section>` : ""}
        ${pagesAttente}
        ${window.CARNET.chapitres(posts).reverse().map((c, i) => `${i ? `<div class="chap-coupure">⬇ Étape précédente</div>` : ""}<div class="chap-titre"><span>${c.icone}</span><b>${esc(c.nom)}</b><small>${window.CARNET.datesCh(c)}</small><button class="lien-mini" data-chap="${c.n}">renommer</button></div>
          ${c.posts.map((p) => window.CARNET.rendrePost(p, { famille: true })).join("")}`).join("") || (attente.length ? "" : `<section class="bloc mot"><div class="em">📖</div><p>Le carnet est tout neuf. Première page ?</p></section>`)}`;
      $("#ecrire", vue).onclick = () => editeur();
      $("#messages", vue).onclick = () => ouvrirMessages(rendreTout);
      pastille();
      vue.querySelectorAll("[data-moi]").forEach((b) => b.onclick = () => { choisirMoi(b.dataset.moi); rendreTout(); });
      vue.querySelectorAll("[data-brouv]").forEach((b) => b.onclick = () => editeur({ brouillon: brouillons.find((x) => x.id === b.dataset.brouv) }));
      vue.querySelectorAll("[data-brsup]").forEach((b) => b.onclick = async () => { if (confirm("Supprimer ce brouillon ?")) { await brouillonSuppr(b.dataset.brsup); rafraichir(); } });
      $("#regCarnet", vue).onclick = reglages;
      $("#vignettes", vue).onclick = atelierVignettes;
      const s = $("#syncMaint", vue); if (s) s.onclick = () => synchroniser(false);
      vue.querySelectorAll("[data-chap]").forEach((b) => b.onclick = () => {
        const c = window.CARNET.chapitres(posts)[+b.dataset.chap - 1]; if (!c) return;
        A().feuille(`<h2>Renommer le chapitre</h2><label class="champ">Nom<input id="chN" maxlength="60" value="${esc(c.nom)}"></label>
          <div class="rangee"><button class="btn" id="chOk">Enregistrer</button><button class="btn sec" id="chAnn">Annuler</button></div>`, (o) => {
          $("#chAnn", o).onclick = A().fermerFeuille;
          $("#chOk", o).onclick = async () => {
            const nom = $("#chN", o).value.trim(); if (!nom) return;
            try { await window.CARNET.famille(code(), "chapitre", { ids: c.posts.map((p) => p.id), nom }); A().fermerFeuille(); charger(); }
            catch (err) { A().toast(err.message); }
          };
        });
      });
      window.CARNET.brancher(vue, { nomParDefaut: auteurDefaut(), apres: charger });
      window.CARNET.afficherLectures(vue, JSON.parse(localStorage.getItem("carnet-lus") || "{}"), posts);
      vue.querySelectorAll("[data-modpost]").forEach((b) => b.onclick = () => {
        const p = posts.find((x) => x.id === b.dataset.modpost); if (!p) return;
        if (enFile.some((x) => x.client_id === p.client_id)) return A().toast("Une modification est déjà en attente d'envoi");
        editeur({ post: p });
      });
      vue.querySelectorAll("[data-suppost]").forEach((b) => b.onclick = async () => {
        if (!confirm("Supprimer cette page du carnet, avec ses photos et commentaires ?")) return;
        try { await window.CARNET.famille(code(), "supprimer_post", { id: b.dataset.suppost }); charger(); } catch (e) { A().toast(e.message); }
      });
      vue.querySelectorAll("[data-supcom]").forEach((b) => b.onclick = async () => {
        const nom = b.closest(".pc-com").querySelector("b").textContent;
        if (!confirm(`Supprimer le message de ${nom} ?`)) return;
        try { await window.CARNET.famille(code(), "supprimer_commentaire", { id: b.dataset.supcom }); charger(); } catch (e) { A().toast(e.message); }
      });
      vue.querySelectorAll("[data-reacom]").forEach((b) => b.onclick = () => {
        const zone = b.parentElement, deja = zone.nextElementSibling;
        if (deja && deja.classList.contains("reacom-choix")) { deja.remove(); return; }
        let qui = localStorage.getItem("reacom-qui") || (auteurDefaut() === "Mathilde" ? "maman" : "papa");
        const d = document.createElement("div"); d.className = "reacom-choix";
        const dessiner = () => {
          d.innerHTML = `<div class="chips">${[["papa", "Louis"], ["maman", "Mathilde"], ["isao", "Isao"]].map(([k, n]) => `<button class="chip ${k === qui ? "actif" : ""}" data-q="${k}">${n}</button>`).join("")}</div>
            <div class="reacom-em">${["❤️", "😂", "🥰", "😮", "👏", "🙏"].map((e) => `<button data-e="${e}">${e}</button>`).join("")}</div>`;
          d.querySelectorAll("[data-q]").forEach((x) => x.onclick = () => { qui = x.dataset.q; localStorage.setItem("reacom-qui", qui); dessiner(); });
          d.querySelectorAll("[data-e]").forEach((x) => x.onclick = async () => {
            d.querySelectorAll("button").forEach((y) => y.disabled = true);
            try { await window.CARNET.famille(code(), "reac_com", { id: b.dataset.reacom, qui, emoji: x.dataset.e }); charger(); }
            catch (e) { A().toast(navigator.onLine ? e.message : "Pas de réseau"); d.remove(); }
          });
        };
        dessiner(); zone.after(d);
      });
    };
    async function charger() {
      if (!navigator.onLine) return;
      try { posts = await window.CARNET.chargerPosts(); localStorage.setItem(CACHE, JSON.stringify(posts)); if (vueEl === vue && location.hash.startsWith("#/carnet")) rendreTout(); } catch { /* on garde le cache */ }
    }
    rendreTout();
    charger();
    if (code() && navigator.onLine) window.CARNET.lectures({ action: "liste", code: code() }).then((d) => {
      const lus = JSON.stringify(d.lectures || {});
      if (lus === localStorage.getItem("carnet-lus")) return;
      localStorage.setItem("carnet-lus", lus);
      if (vueEl === vue && location.hash.startsWith("#/carnet")) rendreTout();
    }).catch(() => {});
    synchroniser();
    envoyerAvatars();
    recevoirAvatars().then((change) => { if (change && vueEl === vue && location.hash.startsWith("#/carnet")) rendreTout(); });
  }

  function reglages() {
    A().feuille(`<h2>Réglages du carnet</h2>
      <label class="champ">Code famille (pour publier)<input id="rCode" value="${esc(code())}" autocomplete="off" autocapitalize="none"></label>
      <label class="champ">Qui écrit sur ce téléphone ?<select id="rAut">${auteurDefaut() ? "" : `<option value="">Choisir</option>`}${["Louis", "Mathilde"].map((n) => `<option ${n === auteurDefaut() ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <p class="petit" id="rEtat"></p>
      <div class="rangee"><button class="btn" id="rOk">Enregistrer</button><button class="btn sec" id="rAnn">Fermer</button></div>`, (o) => {
      $("#rAnn", o).onclick = A().fermerFeuille;
      $("#rOk", o).onclick = async () => {
        const c = $("#rCode", o).value.trim().toLowerCase();
        if ($("#rAut", o).value && $("#rAut", o).value !== auteurDefaut()) choisirMoi($("#rAut", o).value);
        if (c && navigator.onLine) {
          $("#rEtat", o).textContent = "Vérification…";
          try { await window.CARNET.famille(c, "verifier"); }
          catch (e) { $("#rEtat", o).textContent = "❌ " + e.message; return; }
        }
        localStorage.setItem("carnet-code", c);
        A().fermerFeuille(); A().toast("C'est noté ✔︎"); rafraichir(); synchroniser();
      };
    });
  }

  // ---------- Éditeur de page ----------
  const QUI = { papa: "Louis", maman: "Mathilde", isao: "Isao" };

  // ---------- Lieu réel + météo du moment ----------
  // Recherche d'un vrai endroit (OpenStreetMap). On ne garde que ville, pays et une position arrondie (~1 km).
  const arrondi = (x) => Math.round(x * 100) / 100;
  const villeDe = (a = {}) => a.city || a.town || a.village || a.municipality || a.suburb || a.county || a.state || "";
  async function chercherLieux(q) {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=fr&q=${encodeURIComponent(q)}`);
    if (!r.ok) throw new Error();
    return (await r.json()).map((x) => ({ ville: villeDe(x.address) || x.name, pays: (x.address?.country_code || "").toUpperCase(), lat: +x.lat, lon: +x.lon, detail: x.display_name }));
  }
  async function lieuDepuisGps(lat, lon) {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=fr&lat=${lat}&lon=${lon}`);
    const x = r.ok ? await r.json() : {};
    return { ville: villeDe(x.address) || "Ici", pays: (x.address?.country_code || "").toUpperCase(), lat, lon };
  }
  async function meteoMaintenant(lat, lon) {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`);
    if (!r.ok) throw new Error();
    const d = await r.json();
    return { tz: d.timezone, temp: Math.round(d.current.temperature_2m), meteo: window.CARNET.meteoDepuisWmo(d.current.weather_code) };
  }

  const sansFin = (g) => { if (!g || !g.items || !g.items.length) return null; const { fin, ...dessin } = g; return dessin; };
  function editeur(opts = {}) {
    const br = opts.brouillon, mod = opts.post;
    const idBrouillon = br ? br.id : uid();
    // Modification d'un article publié : mêmes champs, les photos déjà en ligne ne sont pas renvoyées
    const enLigne = (m) => ({ genre: m.type, chemin: m.chemin, vignette: m.vignette, w: m.w, h: m.h, legende: m.legende || "", apercu: window.CARNET.urlMedia(m.vignette || m.chemin) });
    const son = mod && (mod.medias || []).find((m) => m.type === "audio");
    const e = mod ? { auteur: mod.auteur, titre: mod.titre || "", jour: mod.jour, fin: (mod.gommettes && mod.gommettes.fin) || "", lieu: mod.lieu || "", texte: mod.texte || "", isao: mod.isao || [], gommettes: sansFin(mod.gommettes),
        fichiers: (mod.medias || []).filter((m) => m.type !== "audio").map(enLigne), voix: son ? { enLigne: son, apercu: window.CARNET.urlMedia(son.chemin) } : null, occupe: 0,
        place: mod.ville ? { ville: mod.ville, pays: mod.pays, lat: mod.lat, lon: mod.lon } : null, meteo: mod.meteo, temp: mod.temp, tz: mod.tz, chapitre: mod.chapitre || "", chapTouche: true }
      : br ? { ...br.e, occupe: 0, fichiers: br.e.fichiers.map((f) => ({ ...f, apercu: URL.createObjectURL(f.vignetteBlob || f.blob) })), voix: br.e.voix ? { blob: br.e.voix.blob, apercu: URL.createObjectURL(br.e.voix.blob) } : null }
      : { auteur: auteurDefaut(), titre: "", jour: aujISO(), lieu: "", texte: "", isao: [], gommettes: null, fichiers: [], voix: null, occupe: 0, place: null, meteo: null, temp: null, tz: null };
    const anciensRessentis = mod ? e.isao.filter((h) => !h.startsWith("h:")) : [];
    e.isao = (e.isao || []).filter((h) => h.startsWith("h:"));
    if (!br && !mod) { const ic = A().ici && A().ici(); if (ic && !ic.avant && ic.lat != null) e.place = { ville: ic.nom, pays: ic.cc, lat: ic.lat, lon: ic.lon }; }
    // Les chapitres sont créés par la famille, jamais d'après le lieu. Par défaut : « Avant le voyage » avant le départ, sinon le dernier chapitre.
    const chapsConnus = () => window.CARNET.chapitres([...JSON.parse(localStorage.getItem(CACHE) || "[]"),
      ...enFile.map((x) => ({ ...x.post, created_at: new Date(x.cree).toISOString() }))]);
    const chapDefaut = () => {
      const C = window.CARNET; if (e.jour < C.DEPART) return C.AVANT;
      const der = chapsConnus().pop(); return der ? der.nom : C.AVANT;
    };
    const chapsProposes = () => {
      const C = window.CARNET, l = [];
      const add = (n) => { if (n && !l.some((x) => C.cleCh(x) === C.cleCh(n))) l.push(n); };
      if (e.jour < C.DEPART) add(C.AVANT);
      chapsConnus().forEach((c) => add(c.nom));
      return l;
    };
    if (e.chapitre === undefined) e.chapitre = chapDefaut();
    const o = document.createElement("div");
    o.className = "atelier"; o.style.overflowY = "auto"; o.style.display = "block";
    document.body.appendChild(o);
    let ferme = false, total = 0, faits = 0;
    const fermer = () => { ferme = true; if (enreg) enreg.stop(); o.remove(); };
    const sauverBrouillon = () => {
      const { occupe, progres, ...reste } = e;
      return brouillonMettre({ id: idBrouillon, maj: Date.now(), e: { ...reste, fichiers: e.fichiers.map(({ apercu, ...f }) => f), voix: e.voix ? { blob: e.voix.blob } : null } });
    };

    const rendre = () => {
      o.innerHTML = `
        <div class="atelier-haut"><button class="btn sec mini" id="eAnn">Annuler</button><b>${mod ? "Modifier" : br ? "Brouillon" : "Nouvelle page"}</b><button class="btn corail mini" id="eOk" ${e.occupe ? "disabled" : ""}>${e.occupe ? `${Math.min(faits + 1, total)}/${total}…` : mod ? "Enregistrer" : "Publier"}</button></div>
        <div class="chips">${["Louis", "Mathilde", "Tous les trois"].map((n) => `<button class="chip ${n === e.auteur ? "actif" : ""}" data-aut="${n}">${n}</button>`).join("")}</div>
        <label class="champ">Titre<input id="eT" value="${esc(e.titre)}" placeholder="Le jour où Isao a vu une tortue"></label>
        <label class="champ">Jour<input type="date" id="eJ" value="${e.jour}"></label>
        <label class="champ">Jusqu'au (si plusieurs jours)<input type="date" id="eJ2" value="${e.fin || ""}" min="${e.jour}"></label>
        <section class="bloc e-chap"><h3>Chapitre</h3>
          <input id="eCh" maxlength="60" value="${esc(e.chapitre)}" placeholder="Nom du nouveau chapitre">
          <div class="chips">${chapsProposes().map((n) => `<button class="chip ${window.CARNET.cleCh(n) === window.CARNET.cleCh(e.chapitre) ? "actif" : ""}" data-ch="${esc(n)}">${esc(n)}</button>`).join("")}</div>
        </section>
        <section class="bloc e-lieu"><h3>Où ?</h3>
          ${e.place ? `<div class="e-place">📍 <b>${esc(e.place.ville)}</b> ${window.CARNET.DRAPEAUX(e.place.pays)}<button class="lien-mini" id="eLChg">changer</button></div>` : ""}
          <form class="e-cherche" id="eLF" ${e.place && !e.chLieu ? "hidden" : ""}><input id="eLQ" placeholder="Une ville, une plage, une adresse…" value="${esc(e.lieuQ || "")}"><button class="btn sec mini">Chercher</button></form>
          <div id="eLR">${(e.lieuxTrouves || []).map((x, i) => `<button class="e-res" data-res="${i}"><b>${esc(x.ville)}</b> ${window.CARNET.DRAPEAUX(x.pays)}<small>${esc(x.detail)}</small></button>`).join("")}</div>
          <button class="btn sec mini" id="eGps" ${e.place && !e.chLieu ? "hidden" : ""}>📍 Là où je suis</button>
          <h3 style="margin-top:.8rem">Météo</h3>
          <div class="chips">${Object.entries(window.CARNET.METEO).map(([k, [em, lib]]) => `<button class="chip ${e.meteo === k ? "actif" : ""}" data-met="${k}">${em} ${lib}</button>`).join("")}</div>
          <label class="champ e-temp">Température<span><input id="eTp" inputmode="numeric" value="${e.temp ?? ""}"> °C</span></label>
        </section>
        <label class="champ">Récit<textarea id="eX" rows="7" placeholder="Raconte…">${esc(e.texte)}</textarea></label>

        <section class="bloc"><h3>Photos & vidéos</h3>
          <div class="miniatures" id="eMin">${e.fichiers.map((f, i) => `<div class="vign-l"><div class="vign">${f.apercu ? `<img src="${esc(f.apercu)}">` : "🎬"}${f.genre === "video" ? `<i class="vign-film">▶</i><small class="vign-duree" data-duree="${i}">${f.duree ? mmss(f.duree) : "…"}</small>` : ""}<button data-supf="${i}">✕</button></div><input data-leg="${i}" maxlength="80" placeholder="Légende" value="${esc(f.legende || "")}">${e.fichiers.length > 1 ? `<span class="vign-ordre"><button type="button" data-monte="${i}" aria-label="Monter" ${i ? "" : "disabled"}>▲</button><button type="button" data-descend="${i}" aria-label="Descendre" ${i < e.fichiers.length - 1 ? "" : "disabled"}>▼</button></span>` : ""}</div>`).join("")}</div>
          ${e.occupe ? `<p class="petit">Compression en cours… ${e.progres || ""} Garde l'écran allumé.</p>` : ""}
          <div class="rangee"><label class="btn sec">📷 Photo<input type="file" id="eCam" accept="image/*" capture="environment" hidden></label><label class="btn sec">🎥 Vidéo<input type="file" id="eCamV" accept="video/*" capture="environment" hidden></label><label class="btn sec">+ Galerie<input type="file" id="eF" accept="image/*,video/*" multiple hidden></label></div>
        </section>

        <section class="bloc"><h3>Humeurs</h3>
          ${Object.keys(QUI).map((q) => `<div class="hum-ligne">${Object.keys(window.GOMMETTES.EMOTIONS).map((m) => { const h = `h:${q}:${m}`; return `<button data-hum="${h}" class="${e.isao.includes(h) ? "a" : ""}" aria-label="${QUI[q]} : ${esc(window.GOMMETTES.EMOTIONS[m].nom)}"><svg viewBox="-4 -4 108 108">${window.GOMMETTES.humeurSVG(h, m === "content")}</svg></button>`; }).join("")}</div>`).join("")}
        </section>

        <section class="bloc" style="background:#eefaf7"><h3>Le coin d'Isao</h3>
          <div class="rangee">
            <button class="son ${enreg ? "enreg" : ""}" id="eVoix">${enreg ? "⏹" : "🎙️"}</button>
            <span class="petit">${enreg ? "J'écoute Isao…" : e.voix ? "" : "Voix d'Isao"}</span>
            ${e.voix && !enreg ? `<audio src="${e.voix.apercu}" controls style="height:36px;max-width:55%"></audio><button class="lien-mini" id="eVoixSup">effacer</button>` : ""}
          </div>
          <div style="margin-top:.8rem">
            ${e.gommettes ? `<div class="pc-gommettes" style="transform:none">${window.GOMMETTES.rendre(e.gommettes)}</div><input id="eGomLeg" class="gom-leg" maxlength="140" placeholder="Petit mot" value="${esc(e.gommettes.legende || "")}">` : ""}
            <button class="btn sec" id="eGom">${e.gommettes ? "Modifier le dessin" : "Dessin à gommettes"}</button>
          </div>
        </section>
        <div class="rangee" style="justify-content:center;margin:1rem 0 2rem" ${mod ? "hidden" : ""}><button class="btn sec" id="eBrouillon" ${e.occupe ? "disabled" : ""}>📝 Garder en brouillon</button></div>`;

      $("#eBrouillon", o).onclick = async () => {
        garder();
        try { await sauverBrouillon(); } catch { return alert("Brouillon non gardé : plus de place sur le téléphone."); }
        fermer(); A().toast("Brouillon gardé sur le téléphone 📝"); rafraichir(); opts.apres && opts.apres();
      };
      $("#eAnn", o).onclick = () => { if (mod ? confirm("Abandonner les modifications ?") : (!e.texte && !e.fichiers.length || confirm("Abandonner cette page ?"))) { fermer(); if (!br && !mod) brouillonSuppr(idBrouillon).then(() => rafraichir()); } };
      o.querySelectorAll("[data-aut]").forEach((b) => b.onclick = () => { garder(); e.auteur = b.dataset.aut; rendre(); });
      o.querySelectorAll("[data-hum]").forEach((b) => b.onclick = () => {
        garder(); const h = b.dataset.hum;
        const q = h.split(":")[1];
        e.isao = e.isao.includes(h) ? e.isao.filter((x) => x !== h) : [...e.isao.filter((x) => !x.startsWith(`h:${q}:`)), h];
        rendre();
      });
      const choisirPlace = async (pl) => {
        e.place = { ville: pl.ville, pays: pl.pays, lat: arrondi(pl.lat), lon: arrondi(pl.lon) };
        e.chLieu = false; e.lieuxTrouves = []; e.lieuQ = ""; if (!e.chapTouche) e.chapitre = chapDefaut(); rendre();
        let m = null; try { m = await meteoMaintenant(e.place.lat, e.place.lon); } catch { }
        garder(); if (m) Object.assign(e, m, { meteoAuto: true }); rendre();
      };
      $("#eLF", o).onsubmit = async (ev) => {
        ev.preventDefault(); garder(); const q = $("#eLQ", o).value.trim(); if (q.length < 2) return;
        e.lieuQ = q; $("#eLR", o).innerHTML = `<p class="petit">Je cherche…</p>`;
        try { e.lieuxTrouves = await chercherLieux(q); if (!e.lieuxTrouves.length) A().toast("Rien trouvé, essaie autrement"); }
        catch { e.lieuxTrouves = []; A().toast("Pas de réseau : tu pourras ajouter le lieu plus tard"); }
        rendre();
      };
      o.querySelectorAll("[data-res]").forEach((b) => b.onclick = () => { garder(); choisirPlace(e.lieuxTrouves[+b.dataset.res]); });
      const lc = $("#eLChg", o); if (lc) lc.onclick = () => { garder(); e.chLieu = true; rendre(); setTimeout(() => { const i = $("#eLQ", o); if (i) i.focus(); }, 0); };
      $("#eGps", o).onclick = () => {
        garder();
        if (!navigator.geolocation) return A().toast("Pas de GPS sur ce téléphone");
        A().toast("Je cherche où on est…");
        navigator.geolocation.getCurrentPosition(async (pos) => {
          const { latitude: la, longitude: lo } = pos.coords;
          let pl; try { pl = await lieuDepuisGps(la, lo); } catch { pl = { ville: "Ici", pays: "", lat: la, lon: lo }; }
          choisirPlace(pl);
        }, () => A().toast("Position indisponible"), { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
      };
      o.querySelectorAll("[data-ch]").forEach((b) => b.onclick = () => { garder(); e.chapitre = b.dataset.ch; e.chapTouche = true; rendre(); });
      $("#eJ", o).onchange = () => { garder(); rendre(); };
      o.querySelectorAll("[data-met]").forEach((b) => b.onclick = () => { garder(); e.meteo = e.meteo === b.dataset.met ? null : b.dataset.met; rendre(); });
      // Ordre des photos et vidéos : c'est celui de l'article
      const deplacer = (i, j) => { garder(); [e.fichiers[i], e.fichiers[j]] = [e.fichiers[j], e.fichiers[i]]; rendre(); };
      o.querySelectorAll("[data-monte]").forEach((b) => b.onclick = () => deplacer(+b.dataset.monte, +b.dataset.monte - 1));
      o.querySelectorAll("[data-descend]").forEach((b) => b.onclick = () => deplacer(+b.dataset.descend, +b.dataset.descend + 1));
      o.querySelectorAll("[data-supf]").forEach((b) => b.onclick = () => {
        const f = e.fichiers[+b.dataset.supf];
        if (!confirm(f.genre === "video" ? `Retirer cette vidéo${f.duree ? ` de ${mmss(f.duree)}` : ""} ?` : "Retirer cette photo ?")) return;
        garder(); e.fichiers.splice(e.fichiers.indexOf(f), 1); rendre();
      });
      // Durée des vidéos, pour les reconnaître
      o.querySelectorAll("[data-duree]").forEach(async (el) => {
        const f = e.fichiers[+el.dataset.duree]; if (!f || f.duree) return;
        f.duree = await dureeVideo(f.blob || window.CARNET.urlMedia(f.chemin));
        const i = e.fichiers.indexOf(f), z = o.querySelector(`[data-duree="${i}"]`);
        if (z) z.textContent = f.duree ? mmss(f.duree) : "";
      });
      const ajouter = async (ev) => {
        garder();
        const liste = [...ev.target.files];
        if (!e.occupe) total = faits = 0;
        e.occupe += liste.length; total += liste.length; rendre();
        let rates = 0;
        for (const f of liste) {
          if (ferme) return;
          try {
            if (f.type.startsWith("video/")) {
              const r = await compresserVideo(f, (p) => { e.progres = Math.round(p * 100) + " %"; const el = o.querySelector(".bloc .petit"); if (el && e.occupe) el.textContent = `Compression vidéo… ${e.progres} Garde l'écran allumé.`; });
              e.fichiers.push({ genre: "video", blob: r.blob, type: r.type, vignetteBlob: r.vignette, w: r.w, h: r.h, apercu: URL.createObjectURL(r.vignette) });
            } else {
              const r = await compresserImage(f);
              e.fichiers.push({ genre: "photo", blob: r.blob, type: "image/jpeg", w: r.w, h: r.h, apercu: URL.createObjectURL(r.blob) });
            }
          } catch (err) { rates++; }
          if (ferme) return;
          e.occupe--; faits++; e.progres = ""; garder(); rendre();
          // Gardé au fur et à mesure : si le téléphone ferme l'appli, on retrouve tout dans les brouillons
          if (!mod && (faits % 3 === 0 || !e.occupe || f.type.startsWith("video/"))) await sauverBrouillon().catch(() => {});
        }
        if (rates) alert(rates > 1 ? `${rates} fichiers n'ont pas pu être ajoutés.` : "1 fichier n'a pas pu être ajouté.");
      };
      ["#eF", "#eCam", "#eCamV"].forEach((id) => { $(id, o).onchange = ajouter; });
      $("#eVoix", o).onclick = () => { garder(); voixIsao(e, rendre); };
      const vs = $("#eVoixSup", o); if (vs) vs.onclick = () => { garder(); e.voix = null; rendre(); };
      $("#eGom", o).onclick = () => { garder(); atelierGommettes(e.gommettes, (sc) => { e.gommettes = sc && sc.items.length ? { ...sc, legende: e.gommettes && e.gommettes.legende } : null; rendre(); }); };
      $("#eOk", o).onclick = async () => {
        garder();
        if (!e.auteur) { A().toast("Qui écrit ? Choisis un prénom en haut"); return; }
        if (!e.titre && !e.texte && !e.fichiers.length && !e.gommettes && !e.voix && !e.isao.length) { A().toast("La page est vide"); return; }
        const fichiers = e.fichiers.map(({ genre, blob, type, chemin, vignette, vignetteBlob, w, h, legende }) => ({ genre, blob, type, chemin, vignette, vignetteBlob, w, h, legende: (legende || "").trim() || null }));
        if (e.voix && e.voix.enLigne) { const m = e.voix.enLigne; fichiers.push({ genre: "audio", chemin: m.chemin, legende: m.legende }); }
        else if (e.voix) fichiers.push({ genre: "audio", blob: e.voix.blob, type: e.voix.blob.type || "audio/webm", legende: "La voix d'Isao" });
        if (fichiers.length > 201) return alert("200 photos et vidéos au plus par page.");
        try { await attenteMettre({
          client_id: mod ? mod.client_id : uid(), cree: Date.now(), fichiers,
          post: { auteur: e.auteur, titre: e.titre.trim(), jour: e.jour, lieu: e.place ? e.place.ville : (e.lieu || "").trim(), chapitre: (e.chapitre || "").trim() || chapDefaut(), texte: e.texte.trim(), isao: [...anciensRessentis, ...e.isao], gommettes: e.fin > e.jour ? { ...(e.gommettes || {}), fin: e.fin } : e.gommettes,
            ...(e.place ? { ville: e.place.ville, pays: e.place.pays, lat: e.place.lat, lon: e.place.lon } : {}), tz: e.tz, meteo: e.meteo, temp: e.temp }
        }); } catch { return alert("Page non enregistrée : plus de place sur le téléphone."); }
        await brouillonSuppr(idBrouillon);
        fermer(); opts.apres && opts.apres();
        A().toast(navigator.onLine ? "Enregistrée, publication…" : "Enregistrée ✔︎ Elle partira dès qu'il y a du réseau");
        rafraichir();
        synchroniser(false);
      };
    };
    const garder = () => {
      const g = (id) => { const el = $(id, o); return el ? el.value : null; };
      o.querySelectorAll("[data-leg]").forEach((i) => { const f = e.fichiers[+i.dataset.leg]; if (f) f.legende = i.value; });
      const j0 = e.jour;
      e.titre = g("#eT") ?? e.titre; e.jour = g("#eJ") || e.jour; e.fin = g("#eJ2") ?? e.fin; e.texte = g("#eX") ?? e.texte;
      const ch = g("#eCh"); if (ch !== null && ch !== e.chapitre) { e.chapitre = ch; e.chapTouche = true; }
      if (!e.chapTouche && e.jour !== j0) e.chapitre = chapDefaut();
      const gl = g("#eGomLeg"); if (gl !== null && e.gommettes) e.gommettes.legende = gl.trim() || undefined;
      const tp = g("#eTp"); if (tp !== null) e.temp = tp.trim() === "" || isNaN(+tp.replace(",", ".")) ? null : Math.round(+tp.replace(",", "."));
    };
    rendre();
    // Météo réelle proposée d'emblée pour le lieu actuel
    if (e.place && !e.meteo && !br && !mod) meteoMaintenant(e.place.lat, e.place.lon).then((m) => { garder(); Object.assign(e, m, { meteoAuto: true }); if (o.isConnected) rendre(); }).catch(() => {});
    if (opts.photo) setTimeout(() => { const f = $("#eF", o); if (f) f.click(); }, 0);
  }

  // Message vocal d'Isao (60 s max)
  let enreg = null;
  async function voixIsao(e, rendre) {
    if (enreg) { enreg.stop(); return; }
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const morceaux = [];
      const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
      enreg = new MediaRecorder(flux, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined);
      enreg.ondataavailable = (x) => morceaux.push(x.data);
      const limite = setTimeout(() => enreg && enreg.stop(), 60000);
      enreg.onstop = () => {
        clearTimeout(limite);
        flux.getTracks().forEach((t) => t.stop());
        const blob = new Blob(morceaux, { type: (mime || "audio/webm").split(";")[0] });
        e.voix = { blob, apercu: URL.createObjectURL(blob) };
        enreg = null; rendre();
      };
      enreg.start(); rendre();
    } catch { A().toast("Micro non autorisé"); }
  }

  // ---------- Atelier de gommettes ----------
  function atelierGommettes(sceneInit, fini) {
    const G = window.GOMMETTES;
    const sc = sceneInit ? structuredClone(sceneInit) : { fond: "plage", items: [] };
    let sel = sc.items.length - 1, onglet = 0;
    const o = document.createElement("div"); o.className = "atelier"; document.body.appendChild(o);
    const ic = (d) => `<svg viewBox="0 0 24 24" class="ico">${d}</svg>`;
    const OUTILS = [
      ["moins", "Plus petit", ic('<path d="M6 12h12"/>')], ["plus", "Plus grand", ic('<path d="M6 12h12M12 6v12"/>')],
      ["gauche", "Tourner à gauche", ic('<path d="M4 9a8 8 0 1 1 1 7"/><path d="M4 4v5h5"/>')], ["droite", "Tourner à droite", ic('<path d="M20 9a8 8 0 1 0-1 7"/><path d="M20 4v5h-5"/>')],
      ["dessus", "Au premier plan", ic('<rect x="8" y="4" width="12" height="12" rx="2" class="plein"/><path d="M4 8v10a2 2 0 0 0 2 2h10"/>')], ["suppr", "Enlever", ic('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>')]
    ];

    const outils = () => {
      const z = $(".atelier-outils", o);
      z.innerHTML = sel >= 0 && sc.items[sel] ? OUTILS.map(([k, l, svg]) => `<button data-o="${k}" aria-label="${l}">${svg}</button>`).join("")
        : "";
      z.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => {
        const it = sc.items[sel]; if (!it) return;
        ({ moins: () => it.s = Math.max(.4, +(it.s - .2).toFixed(1)), plus: () => it.s = Math.min(3.5, +(it.s + .25).toFixed(2)),
           gauche: () => it.r -= 15, droite: () => it.r += 15,
           dessus: () => { sc.items.splice(sel, 1); sc.items.push(it); sel = sc.items.length - 1; },
           suppr: () => { sc.items.splice(sel, 1); sel = -1; } })[b.dataset.o]();
        dessin();
      });
    };
    const dessin = () => { $(".atelier-scene", o).innerHTML = G.rendre(sc, "", sel); brancherGlisser(); outils(); };
    const rendre = () => {
      o.innerHTML = `
        <div class="atelier-haut"><button class="btn sec mini" id="gAnn">Annuler</button><b>Mes gommettes</b><button class="btn corail mini" id="gOk">Fini !</button></div>
        <div class="atelier-fonds">${Object.entries(G.fonds).map(([k, f]) => `<button data-fond="${k}" class="${k === sc.fond ? "a" : ""}">${f.nom}</button>`).join("")}</div>
        <div class="atelier-scene"></div>
        <div class="atelier-outils"></div>
        <div class="atelier-onglets">${G.palette.map(([lib], i) => `<button data-onglet="${i}" class="${i === onglet ? "a" : ""}">${G.mini(lib)}</button>`).join("")}</div>
        <div class="atelier-palette">${G.palette[onglet][1].map((em) => `<button data-em="${em}" class="${G.estDessin(em) ? "dessin" : ""}">${G.mini(em)}</button>`).join("")}</div>`;
      dessin();
      $("#gAnn", o).onclick = () => o.remove();
      $("#gOk", o).onclick = () => { o.remove(); fini(sc); };
      o.querySelectorAll("[data-fond]").forEach((b) => b.onclick = () => { sc.fond = b.dataset.fond; rendre(); });
      o.querySelectorAll("[data-onglet]").forEach((b) => b.onclick = () => { onglet = +b.dataset.onglet; rendre(); });
      o.querySelectorAll("[data-em]").forEach((b) => b.onclick = () => {
        sc.items.push({ e: b.dataset.em, x: Math.round(80 + Math.random() * 140), y: Math.round(60 + Math.random() * 80), s: 1, r: 0 });
        sel = sc.items.length - 1; dessin();
      });
    };
    function brancherGlisser() {
      const svg = $(".atelier-scene svg", o);
      let drag = null;
      const pt = (ev) => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const anneau = () => {
        svg.querySelectorAll("circle[stroke-dasharray]").forEach((c) => c.remove());
        const t = svg.querySelector(`[data-g="${sel}"]`); if (!t) return;
        const it = sc.items[sel], c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        Object.entries({ cx: it.x, cy: it.y, r: 34 * (it.s || 1) * .78, fill: "none", stroke: "#f2547d", "stroke-width": 2.5, "stroke-dasharray": "5 5", "pointer-events": "none" }).forEach(([k, v]) => c.setAttribute(k, v));
        t.before(c);
      };
      svg.addEventListener("pointerdown", (ev) => {
        const t = ev.target.closest("[data-g]");
        if (!t) { if (sel !== -1) { sel = -1; anneau(); outils(); } return; }
        const i = +t.dataset.g;
        if (i !== sel) { sel = i; anneau(); outils(); }
        const p = pt(ev); drag = { t, dx: p.x - sc.items[i].x, dy: p.y - sc.items[i].y };
        svg.setPointerCapture(ev.pointerId);
      });
      svg.addEventListener("pointermove", (ev) => {
        if (!drag) return;
        const p = pt(ev), it = sc.items[sel];
        it.x = Math.round(Math.max(0, Math.min(G.W, p.x - drag.dx))); it.y = Math.round(Math.max(0, Math.min(G.H, p.y - drag.dy)));
        G.placer(drag.t, it);
        const an = drag.t.previousElementSibling; if (an && an.tagName === "circle") { an.setAttribute("cx", it.x); an.setAttribute("cy", it.y); }
      });
      const fin = () => { drag = null; };
      svg.addEventListener("pointerup", fin); svg.addEventListener("pointercancel", fin);
    }
    rendre();
  }

  // ---------- Nos vignettes : chacun compose la sienne ----------
  window.AVATARS = JSON.parse(localStorage.getItem("avatars") || "null") || undefined;
  async function envoyerAvatars() {
    if (!localStorage.getItem("avatars-a-envoyer") || !code() || !navigator.onLine) return;
    try { await window.CARNET.famille(code(), "avatars", { avatars: window.AVATARS || {} }); localStorage.removeItem("avatars-a-envoyer"); } catch { /* on réessaiera */ }
  }
  async function recevoirAvatars() {
    if (localStorage.getItem("avatars-a-envoyer") || !navigator.onLine) return false;
    try {
      const r = await window.CARNET.rest("situation?select=avatars&id=eq.1");
      const a = r && r[0] && r[0].avatars;
      if (a && JSON.stringify(a) !== localStorage.getItem("avatars")) { window.AVATARS = a; localStorage.setItem("avatars", JSON.stringify(a)); return true; }
    } catch { /* hors ligne */ }
    return false;
  }
  function atelierVignettes() {
    const G = window.GOMMETTES, AV = G.AV;
    const cfg = { papa: G.cfgAvatar("papa"), maman: G.cfgAvatar("maman"), isao: G.cfgAvatar("isao") };
    const NOMS = { papa: "Louis", maman: "Mathilde", isao: "Isao" };
    let qui = auteurDefaut() === "Mathilde" ? "maman" : "papa", ong = "qui";
    const ongletsV = () => [["qui", "Qui ?"], ...((cfg[qui].espece || "humain") === "humain" ? [["tete", "Cheveux"]] : []), ["visage", "Visage"], ["habits", "Habits"], ["deco", "Chapeaux, lunettes"]];
    const o = document.createElement("div"); o.className = "atelier vignettes"; document.body.appendChild(o);
    const svg = (c, vb = "-4 -4 108 108", nom) => `<svg viewBox="${vb}">${G.avatar(c, nom)}</svg>`;
    const pastilles = (cle, couleurs, actuel) => `<div class="v-pastilles">${couleurs.map((col) => `<button data-k="${cle}" data-v="${col}" class="${(actuel || cfg[qui][cle]) === col ? "a" : ""}" style="background:${col}" aria-label="${col}"></button>`).join("")}</div>`;
    const formes = (cle, choix, defaut) => `<div class="v-formes">${Object.entries(choix).map(([v, nom]) => {
      const essai = { ...cfg[qui], [cle]: v }; if (cle === "espece") delete essai.pelage;
      return `<button data-k="${cle}" data-v="${v}" class="${(cfg[qui][cle] || defaut) === v ? "a" : ""}" aria-label="${nom}">${svg(essai, "6 -2 88 88")}<span>${nom}</span></button>`;
    }).join("")}</div>`;
    const rendre = () => {
      const c = cfg[qui], esp = c.espece || "humain", animal = esp !== "humain";
      o.innerHTML = `
        <div class="atelier-haut"><button class="btn sec mini" id="vAnn">Annuler</button><b>Nos vignettes</b><button class="btn corail mini" id="vOk">Enregistrer</button></div>
        <div class="atelier-fonds">${Object.keys(NOMS).map((k) => `<button data-qui="${k}" class="${k === qui ? "a" : ""}">${NOMS[k]}</button>`).join("")}</div>
        <div class="v-apercu">${svg(c, "-4 -4 108 108", NOMS[qui])}</div>
        <div class="atelier-onglets v-onglets">${ongletsV().map(([k, nom]) => `<button data-ong="${k}" class="${k === ong ? "a" : ""}">${nom}</button>`).join("")}</div>
        <div class="v-reglages">
          ${ong === "qui" ? `${formes("espece", AV.espece, "humain")}
            ${animal ? `<h4>Couleur</h4>${pastilles("pelage", AV.pelage, c.pelage || G.couleurAnimal(esp))}` : `<h4>Peau</h4>${pastilles("peau", AV.peau)}`}` : ""}
          ${ong === "tete" ? `<h4>Cheveux</h4>${formes("cheveux", AV.cheveux)}<h4>Couleur des cheveux</h4>${pastilles("cc", AV.cheveuxC)}
            ${qui === "isao" ? "" : `<h4>Barbe</h4>${formes("barbe", AV.barbe)}`}` : ""}
          ${ong === "visage" ? `<h4>Yeux</h4>${formes("yeux", AV.yeux, "normaux")}<h4>Sourcils</h4>${formes("sourcils", AV.sourcils, "non")}
            ${esp === "canard" || esp === "pingouin" ? "" : `<h4>Bouche</h4>${formes("bouche", AV.bouche, "sourire")}`}
            ${animal ? "" : `<h4>Nez</h4>${formes("nez", AV.nez, "non")}`}<h4>Joues</h4>${formes("joues", AV.joues, "rose")}` : ""}
          ${ong === "habits" ? `<h4>Couleur du haut</h4>${pastilles("haut", AV.haut)}<h4>Motif</h4>${formes("motif", AV.motif, "uni")}<h4>Autour du cou</h4>${formes("cou", AV.cou, "non")}` : ""}
          ${ong === "deco" ? `<h4>Sur la tête</h4>${formes("acc", AV.acc, "non")}<h4>Lunettes</h4>${formes("lunettes", AV.lunettes, "non")}` : ""}
        </div>`;
      $("#vAnn", o).onclick = () => o.remove();
      $("#vOk", o).onclick = () => {
        window.AVATARS = cfg; localStorage.setItem("avatars", JSON.stringify(cfg)); localStorage.setItem("avatars-a-envoyer", "1");
        o.remove(); envoyerAvatars(); rafraichir();
      };
      o.querySelectorAll("[data-qui]").forEach((b) => b.onclick = () => { qui = b.dataset.qui; if (!ongletsV().some(([k]) => k === ong)) ong = "qui"; rendre(); });
      o.querySelectorAll("[data-ong]").forEach((b) => b.onclick = () => { ong = b.dataset.ong; rendre(); });
      o.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => {
        cfg[qui][b.dataset.k] = b.dataset.v;
        if (b.dataset.k === "espece") delete cfg[qui].pelage;
        const y = $(".v-reglages", o).scrollTop; rendre(); $(".v-reglages", o).scrollTop = y;
      });
    };
    rendre();
  }

  return { page, synchroniser, editeur, brouillonsTout, chercherLieux, lieuDepuisGps, enAttente: async () => (await attenteTout()).length };
})();

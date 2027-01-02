// Fonction réservée à la famille : vérifie le code famille, puis publie / supprime.
// Les proches, eux, lisent et commentent directement (règles RLS).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const URL_SB = Deno.env.get("SUPABASE_URL")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(URL_SB, SERVICE);

async function sha256(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const nombre = (v: unknown, min: number, max: number, dec = 2) => {
  const n = Number(v); if (v === null || v === undefined || v === "" || !isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 10 ** dec) / 10 ** dec;
};
const texte = (v: unknown, n: number) => (v ? String(v).slice(0, n) : null);
const METEOS = ["soleil", "eclaircies", "nuages", "averses", "pluie", "orage", "brume"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erreur: "POST seulement" }, 405);
  let corps: any;
  try { corps = await req.json(); } catch { return json({ erreur: "JSON invalide" }, 400); }

  const { data: cfg } = await db.from("config").select("valeur").eq("cle", "code_famille_sha256").single();
  const code = String(corps.code || "").trim().toLowerCase();
  if (!cfg || !code || (await sha256(code)) !== cfg.valeur) return json({ erreur: "Code famille incorrect" }, 401);

  switch (corps.action) {
    case "verifier":
      return json({ ok: true });

    case "pays": {
      // Lieu actuel affiché aux proches
      const pays = corps.pays ? String(corps.pays).toUpperCase() : null;
      if (pays !== null && !/^[A-Z]{2}$/.test(pays)) return json({ erreur: "Pays invalide" }, 400);
      // Lieu réglé à la main dans l'appli : ville + position arrondie (~1 km), jamais l'adresse
      const { error } = await db.from("situation").upsert({ id: 1, pays, ville: pays ? texte(corps.ville, 120) : null,
        lat: pays ? nombre(corps.lat, -90, 90) : null, lon: pays ? nombre(corps.lon, -180, 180) : null, maj: new Date().toISOString() });
      return error ? json({ erreur: error.message }, 500) : json({ ok: true });
    }

    case "avatars": {
      // Vignettes composées par la famille (réglages de dessin, pas de photo)
      const a = corps.avatars;
      if (!a || typeof a !== "object" || JSON.stringify(a).length > 4000) return json({ erreur: "Vignettes invalides" }, 400);
      const propre: Record<string, Record<string, string>> = {};
      for (const k of ["papa", "maman", "isao"]) {
        if (!a[k] || typeof a[k] !== "object") continue;
        propre[k] = {};
        for (const [c, v] of Object.entries(a[k])) if (/^[a-z]{1,12}$/.test(c) && /^[#a-z0-9-]{1,16}$/i.test(String(v))) propre[k][c] = String(v);
      }
      const { error } = await db.from("situation").upsert({ id: 1, avatars: propre });
      return error ? json({ erreur: error.message }, 500) : json({ ok: true });
    }

    case "sac": {
      // Listes partagées (affaires, rappels) : fusion objet par objet, la modification la plus récente gagne
      const nom = corps.nom === "rappels" ? "rappels" : "sac";
      const idOk = (x: any) => x && /^[a-z0-9-]{1,40}$/i.test(String(x.id));
      const base = (x: any) => ({ id: String(x.id), m: Number(x.m) || 0, ...(x.del ? { del: true } : {}) });
      const propre = nom === "sac"
        ? (x: any) => (idOk(x) && ["tous", "papa", "maman", "isao"].includes(x.qui)) ? { ...base(x), qui: x.qui, t: String(x.t || "").slice(0, 80), ess: !!x.ess, ok: !!x.ok, ok2: !!x.ok2 } : null
        : (x: any) => idOk(x) ? { ...base(x), titre: String(x.titre || "").slice(0, 200), date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) ? String(x.date) : "",
            cat: String(x.cat || "autre").replace(/[^a-z]/g, "").slice(0, 20), note: String(x.note || "").slice(0, 1000), fait: !!x.fait } : null;
      const recus = (Array.isArray(corps.items) ? corps.items.slice(0, 600) : []).map(propre).filter(Boolean) as any[];
      const rang = nom === "sac" ? 1 : 2;
      const { data: ligne } = await db.from("sac").select("items").eq("id", rang).maybeSingle();
      const tout = new Map<string, any>();
      for (const x of [...((ligne?.items as any[]) || []), ...recus]) { const y = tout.get(x.id); if (!y || x.m > y.m) tout.set(x.id, x); }
      const items = [...tout.values()];
      const { error } = await db.from("sac").upsert({ id: rang, items, maj: new Date().toISOString() });
      return error ? json({ erreur: error.message }, 500) : json({ items });
    }

    case "infos": {
      // Infos pratiques (vols, hôtels, navettes) : écrites par Claude, lues par la famille
      const { data: ligne } = await db.from("sac").select("items, maj").eq("id", 3).maybeSingle();
      return json({ items: (ligne?.items as any[]) || [], maj: ligne?.maj || null });
    }

    case "preparer": {
      // Renvoie une URL d'envoi signée pour chaque fichier
      const fichiers = Array.isArray(corps.fichiers) ? corps.fichiers : [];
      // Jamais de coupe silencieuse : au-delà de la limite, on le dit
      if (fichiers.length > 401) return json({ erreur: "Trop de photos et vidéos sur une page (200 au plus)" }, 400);
      const sorties = [];
      for (const f of fichiers) {
        const ext = String(f.ext || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 5);
        const chemin = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
        const { data, error } = await db.storage.from("carnet").createSignedUploadUrl(chemin);
        if (error) return json({ erreur: error.message }, 500);
        sorties.push({ chemin, token: data.token, url: data.signedUrl });
      }
      return json({ fichiers: sorties });
    }

    case "publier": {
      const p = corps.post || {};
      if (!p.client_id) return json({ erreur: "client_id manquant" }, 400);
      if (Array.isArray(p.medias) && p.medias.length > 201) return json({ erreur: "Trop de photos et vidéos sur une page (200 au plus)" }, 400);
      const client_id = String(p.client_id).slice(0, 80);
      const { data: deja } = await db.from("posts").select("id").eq("client_id", client_id).maybeSingle();
      const pays = p.pays && /^[A-Za-z]{2}$/.test(p.pays) ? String(p.pays).toUpperCase() : null;
      const ligne = {
        client_id,
        jour: p.jour || undefined,
        auteur: String(p.auteur || "Famille").slice(0, 40),
        titre: texte(p.titre, 200),
        texte: texte(p.texte, 20000),
        lieu: texte(p.ville || p.lieu, 120),
        chapitre: texte(String(p.chapitre || "").trim(), 60),
        ville: texte(p.ville, 120),
        pays,
        // Position arrondie à ~1 km : jamais l'adresse exacte
        lat: nombre(p.lat, -90, 90), lon: nombre(p.lon, -180, 180),
        tz: p.tz && /^[A-Za-z_]+\/[A-Za-z_\/-]+$/.test(p.tz) ? String(p.tz).slice(0, 60) : null,
        meteo: METEOS.includes(p.meteo) ? p.meteo : null,
        temp: nombre(p.temp, -30, 55, 0),
        isao: Array.isArray(p.isao) ? p.isao.slice(0, 12).map((x: unknown) => String(x).slice(0, 30)) : [],
        gommettes: p.gommettes ?? null,
        medias: Array.isArray(p.medias) ? p.medias : [],
      };
      const { data, error } = await db.from("posts").upsert(ligne, { onConflict: "client_id" }).select().single();
      if (error) return json({ erreur: error.message }, 500);
      if (!deja) {
        // Prévenir les proches abonnés (sans bloquer la publication)
        const envoi = fetch(`${URL_SB}/functions/v1/carnet-notifier`, {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${SERVICE}`, "x-cle-interne": SERVICE },
          body: JSON.stringify({ action: "envoyer", titre: `📖 ${ligne.titre || "Nouvelle page du carnet"}`, corps: `par ${ligne.auteur}${ligne.ville ? " · " + ligne.ville : ""}` }),
        }).catch(() => {});
        // @ts-ignore EdgeRuntime existe sur Supabase
        if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(envoi); else await envoi;
      }
      return json({ post: data });
    }

    case "chapitre": {
      // Renommer un chapitre : on change le nom sur toutes ses pages
      const ids = Array.isArray(corps.ids) ? corps.ids.slice(0, 500).map((x: unknown) => String(x)) : [];
      const nom = texte(String(corps.nom || "").trim(), 60);
      if (!ids.length || !nom) return json({ erreur: "Nom manquant" }, 400);
      const { error } = await db.from("posts").update({ chapitre: nom }).in("id", ids);
      if (error) return json({ erreur: error.message }, 500);
      return json({ ok: true });
    }

    case "supprimer_post": {
      const { data: post } = await db.from("posts").select("medias").eq("id", corps.id).single();
      const chemins = (post?.medias || []).flatMap((m: any) => [m.chemin, m.vignette]).filter(Boolean);
      if (chemins.length) await db.storage.from("carnet").remove(chemins);
      const { error } = await db.from("posts").delete().eq("id", corps.id);
      return error ? json({ erreur: error.message }, 500) : json({ ok: true });
    }

    case "reac_com": {
      // Réaction de la famille (Louis, Mathilde, Isao) sur un commentaire : une par personne, la même la retire
      const qui = String(corps.qui || ""), emoji = String(corps.emoji || "");
      if (!["papa", "maman", "isao"].includes(qui) || [...emoji].length > 4 || !emoji) return json({ erreur: "Réaction invalide" }, 400);
      const { data: c } = await db.from("commentaires").select("reac").eq("id", corps.id).single();
      if (!c) return json({ erreur: "Commentaire introuvable" }, 404);
      const reac = { ...(c.reac || {}) } as Record<string, string>;
      if (reac[qui] === emoji) delete reac[qui]; else reac[qui] = emoji;
      const { error } = await db.from("commentaires").update({ reac }).eq("id", corps.id);
      return error ? json({ erreur: error.message }, 500) : json({ reac });
    }

    case "supprimer_commentaire": {
      const { error } = await db.from("commentaires").delete().eq("id", corps.id);
      return error ? json({ erreur: error.message }, 500) : json({ ok: true });
    }

    default:
      return json({ erreur: "Action inconnue" }, 400);
  }
});

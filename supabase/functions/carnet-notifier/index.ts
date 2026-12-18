// Notifications des nouvelles pages du carnet (Web Push).
// abonner / desabonner : ouvert à tous (les proches). envoyer : réservé à carnet-famille (clé service).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, SERVICE);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erreur: "POST seulement" }, 405);
  let corps: any;
  try { corps = await req.json(); } catch { return json({ erreur: "JSON invalide" }, 400); }

  switch (corps.action) {
    case "abonner": {
      const s = corps.abonnement || {};
      const endpoint = String(s.endpoint || "");
      if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !s.keys?.p256dh || !s.keys?.auth) return json({ erreur: "Abonnement invalide" }, 400);
      const { error } = await db.from("abonnements").upsert({ endpoint, p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100) });
      return error ? json({ erreur: error.message }, 500) : json({ ok: true });
    }
    case "desabonner": {
      await db.from("abonnements").delete().eq("endpoint", String(corps.endpoint || ""));
      return json({ ok: true });
    }
    case "envoyer": {
      if (req.headers.get("x-cle-interne") !== SERVICE) return json({ erreur: "Interdit" }, 403);
      const { data: cfg } = await db.from("config").select("cle, valeur").in("cle", ["vapid_public", "vapid_private"]);
      const v = Object.fromEntries((cfg || []).map((r: any) => [r.cle, r.valeur]));
      webpush.setVapidDetails("https://lattrapereves07.github.io/voyage-2027/carnet.html", v.vapid_public, v.vapid_private);
      const { data: abos } = await db.from("abonnements").select("*");
      const charge = JSON.stringify({ titre: String(corps.titre || "Nouvelle page dans le carnet").slice(0, 120), corps: String(corps.corps || "").slice(0, 200), url: "https://lattrapereves07.github.io/voyage-2027/carnet.html" });
      let ok = 0, morts = 0;
      await Promise.all((abos || []).map(async (a: any) => {
        try {
          await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, charge, { TTL: 86400 * 3 });
          ok++;
        } catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) { morts++; await db.from("abonnements").delete().eq("endpoint", a.endpoint); }
          else console.error("push", e?.statusCode, e?.body || e?.message);
        }
      }));
      return json({ ok, morts, total: (abos || []).length });
    }
    default:
      return json({ erreur: "Action inconnue" }, 400);
  }
});

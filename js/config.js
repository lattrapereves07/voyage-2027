// Connexion au carnet (Supabase). Cette clé est publique par conception :
// elle permet seulement de lire le carnet et d'écrire des commentaires/réactions.
// Publier exige le code famille, qui n'est stocké que sur vos téléphones.
window.CARNET_CFG = {
  url: "https://qcafucwbftxrrpiwwggz.supabase.co",
  cle: "sb_publishable_d1YPMPDO7tJUjZ46onZpUw_m5Km4Gic",
  bucket: "carnet",
  // Clé publique des notifications (Web Push), publique par conception
  vapid: "BFrQmTbySDkPaZRIztXEYCw1UuaibVUH8ILf1VB5WFhFSRZMJEP0QN91fGUQ0UKx35tHdSCMOqdD-8Oh1sgc0zo",
  reactions: ["❤️", "😍", "😂", "😮", "🥹", "👏", "🌈", "✨"]
};

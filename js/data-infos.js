// Données de départ. Tout ce qui est modifié dans l'appli est gardé sur le téléphone, pas ici.
// ⚠️ Pas de références de réservation dans ce fichier : le dépôt peut être public.

window.DEPART = "2026-12-27";

window.PAYS = {
  HK: { nom: "Hong Kong", drapeau: "🇭🇰", monnaie: "HKD", symbole: "HK$", fuseau: "UTC+8 (7 h de plus qu'en France l'hiver)",
        prise: "Type G (prise anglaise à 3 broches carrées), 220 V : adaptateur indispensable",
        urgences: [["Police, pompiers, ambulance", "999"]],
        entree: "Français : sans visa jusqu'à 90 jours (à revérifier avant le départ).",
        eau: "Eau du robinet potable en théorie, mais les locaux la font bouillir. Eau en bouteille pour Isao.",
        astuces: ["Carte Octopus pour métro, bus, ferries et petites boutiques", "« 唔該 » (m goï) sert à tout : merci, pardon, s'il vous plaît", "Star Ferry : la traversée la moins chère et la plus belle"] },
  PH: { nom: "Philippines", drapeau: "🇵🇭", monnaie: "PHP", symbole: "₱", fuseau: "UTC+8 (7 h de plus qu'en France l'hiver)",
        prise: "Types A, B (américaines) et C, 220 V : adaptateur conseillé",
        urgences: [["Urgences (national)", "911"]],
        entree: "Français : sans visa 30 jours, billet de sortie exigé. eTravel en ligne dans les 72 h avant l'arrivée (gratuit, site officiel etravel.gov.ph).",
        eau: "Eau du robinet non potable : bouteille ou filtre.",
        astuces: ["Les prix et l'heure se disent souvent en anglais ou en espagnol", "Toilettes = « CR » (comfort room)", "Petite monnaie utile pour tricycles et jeepneys"] },
  VN: { nom: "Vietnam", drapeau: "🇻🇳", monnaie: "VND", symbole: "₫", fuseau: "UTC+7 (6 h de plus qu'en France l'hiver)",
        prise: "Types A et C (souvent compatible avec nos prises plates), 220 V",
        urgences: [["Police", "113"], ["Pompiers", "114"], ["Ambulance", "115"]],
        entree: "Français : exemption de visa 45 jours ou e-visa 90 jours. Règles qui bougent : à revérifier avant d'entrer.",
        eau: "Eau du robinet non potable.",
        astuces: ["Attention aux zéros : 100 000 ₫ ≈ 3-4 €", "Grab marche bien pour les trajets en ville", "Traverser la rue : allure lente et régulière, sans s'arrêter"] },
  ID: { nom: "Indonésie (Bali)", drapeau: "🇮🇩", monnaie: "IDR", symbole: "Rp", fuseau: "UTC+8 à Bali",
        prise: "Types C et F (comme en France), 230 V",
        urgences: [["Urgences", "112"]],
        entree: "Visa à l'arrivée ou e-VoA 30 jours + taxe touristique de Bali. À revérifier.",
        eau: "Eau du robinet non potable.", astuces: [] },
  TH: { nom: "Thaïlande", drapeau: "🇹🇭", monnaie: "THB", symbole: "฿", fuseau: "UTC+7",
        prise: "Types A, B, C, 220 V",
        urgences: [["Police touristique", "1155"], ["Ambulance", "1669"]],
        entree: "Exemption de visa pour les Français + carte d'arrivée numérique (TDAC). Durée qui a changé récemment : à revérifier.",
        eau: "Eau du robinet non potable.", astuces: [] }
};

// Taux par défaut, approximatifs : modifiables dans l'appli.
window.TAUX_DEFAUT = { HKD: 9.0, PHP: 66, VND: 30000, IDR: 18500, THB: 38 };

// Lieux connus (pour placer les étapes sur la carte sans connexion)
window.LIEUX = {
  "Paris": [48.86, 2.35, "FR"], "Shanghai (escale)": [31.15, 121.80, "CN"], "Hong Kong": [22.32, 114.17, "HK"],
  "Cebu City": [10.32, 123.89, "PH"], "Mactan": [10.30, 123.98, "PH"], "Moalboal": [9.95, 123.40, "PH"],
  "Oslob": [9.46, 123.38, "PH"], "Bohol (Panglao)": [9.58, 123.75, "PH"], "Bohol (Loboc)": [9.64, 124.03, "PH"],
  "Siquijor": [9.20, 123.52, "PH"], "Dumaguete": [9.31, 123.31, "PH"], "Guimaras": [10.59, 122.63, "PH"],
  "Iloilo": [10.72, 122.56, "PH"], "Sagada": [17.08, 120.90, "PH"], "Bantayan": [11.17, 123.72, "PH"],
  "Malapascua": [11.33, 124.11, "PH"], "Camiguin": [9.17, 124.72, "PH"], "Siargao": [9.85, 126.05, "PH"],
  "Hô Chi Minh-Ville": [10.78, 106.70, "VN"], "Delta du Mékong (Cần Thơ)": [10.03, 105.78, "VN"],
  "Đà Lạt": [11.94, 108.44, "VN"], "Hội An": [15.88, 108.33, "VN"], "Huế": [16.46, 107.59, "VN"],
  "Hanoï": [21.03, 105.85, "VN"], "Ninh Bình": [20.25, 105.97, "VN"], "Phú Quốc": [10.23, 103.96, "VN"],
  "Bali (Ubud)": [-8.51, 115.26, "ID"], "Bali (Amed)": [-8.35, 115.65, "ID"], "Bangkok": [13.75, 100.50, "TH"],
  "Chiang Mai": [18.79, 98.98, "TH"], "Krabi": [8.09, 98.91, "TH"]
};

// Étapes de départ : seules les étapes réservées sont marquées "réservé". Le reste, ce sont des envies.
window.ETAPES_DEFAUT = [
  { id: "e1", lieu: "Paris", du: "2026-12-27", au: "2026-12-27", statut: "reserve", note: "Départ ✈️" },
  { id: "e2", lieu: "Hong Kong", du: "2026-12-28", au: "2027-01-01", statut: "reserve", note: "Kowloon, Nouvel An" },
  { id: "e3", lieu: "Cebu City", du: "2027-01-01", au: "", statut: "reserve", note: "Arrivée aux Philippines" },
  { id: "e4", lieu: "Moalboal", du: "", au: "", statut: "envie", note: "" },
  { id: "e5", lieu: "Bohol (Panglao)", du: "", au: "", statut: "envie", note: "" },
  { id: "e6", lieu: "Siquijor", du: "", au: "", statut: "envie", note: "" },
  { id: "e7", lieu: "Hô Chi Minh-Ville", du: "", au: "", statut: "envie", note: "Entrée au Vietnam" }
];

window.RAPPELS_DEFAUT = [
  { id: "r2", titre: "Vérifier les conditions d'entrée à Hong Kong", date: "2026-12-15", cat: "papiers", note: "" },
  { id: "r3", titre: "Assurance voyage (santé + rapatriement, 3 personnes)", date: "2026-12-20", cat: "papiers", note: "" },
  { id: "r4", titre: "Billet de sortie des Philippines", date: "2026-12-24", cat: "papiers", note: "Sortie envisagée vers le Vietnam ~22 janv. Option : réservation temporaire ou billet modifiable." },
  { id: "r5", titre: "Première nuit à Cebu", date: "2026-12-24", cat: "logement", note: "" },
  { id: "r6", titre: "Copies numériques des passeports (hors ligne aussi)", date: "2026-12-22", cat: "papiers", note: "" },
  { id: "r7", titre: "Trousse santé d'Isao + avis médecin / vaccins", date: "2026-12-20", cat: "sante", note: "" },
  { id: "r8", titre: "Télécharger les voix hors ligne sur Android (vietnamien, cantonais, filipino)", date: "2026-12-20", cat: "appli", note: "Paramètres > Synthèse vocale > Google > Installer les données vocales." },
  { id: "r9", titre: "Adaptateur prise anglaise (type G) pour Hong Kong", date: "2026-12-22", cat: "materiel", note: "" },
  { id: "r10", titre: "Remplir l'eTravel Philippines (72 h avant l'arrivée)", date: "2026-12-29", cat: "papiers", note: "Gratuit, site officiel uniquement : etravel.gov.ph. À faire depuis Hong Kong." },
  { id: "r11", titre: "Entrée au Vietnam : exemption 45 j ou e-visa ?", date: "2027-01-10", cat: "papiers", note: "Revérifier les règles en vigueur." }
];

// Liste « À emporter » de départ (modifiable dans l'appli ; les coches restent sur le téléphone)
window.VALISE_DEFAUT = [
  ["elec", "🔌 Électricité", ["Adaptateur universel (prises A/B aux Philippines, G à Hong Kong)", "Petite multiprise USB", "Câbles de rechange", "Batterie externe 10 000 à 20 000 mAh (en cabine)"]],
  ["eau", "🌊 Eau et plage", ["Pochettes étanches pour téléphone", "Dry bag", "Masques de snorkeling (dont un enfant)", "Tee-shirt anti-UV pour Isao", "Gourde filtrante", "Chaussures d'eau"]],
  ["nuit", "🌙 Nuit", ["Moustiquaire légère", "Ventilateur USB à pince", "Lampe frontale", "Bouchons d'oreilles", "Masque de nuit", "Drap de soie"]],
  ["isao", "🧸 Isao", ["Porte-bébé dorsal", "Veilleuse", "Mini-jeux et gommettes", "Gobelet pliable", "Couverts"]],
  ["malin", "🧰 Malin", ["Cadenas TSA", "Mousquetons", "Sacs zip", "Corde à linge et pinces", "Couteau pliant (en soute)"]],
  ["pharma", "🩹 Pharmacie", ["Sels de réhydratation", "Antimoustique", "Désinfectant", "Pansements", "Thermomètre"]]
].flatMap(([cat, nomCat, items]) => items.map((t, i) => ({ id: `v-${cat}-${i}`, cat, t })));
window.VALISE_CATS = { elec: "🔌 Électricité", eau: "🌊 Eau et plage", nuit: "🌙 Nuit", isao: "🧸 Isao", malin: "🧰 Malin", pharma: "🩹 Pharmacie", autre: "✨ Autre" };

// Liste d'affaires : [qui, objet, essentiel] — qui = tous / papa / maman / isao
window.SAC_DEFAUT = [
  ["tous", "Passeports", 1], ["tous", "Billets et réservations", 1], ["tous", "Cartes bancaires", 1], ["tous", "Argent liquide", 1],
  ["tous", "Téléphones et chargeurs", 1], ["tous", "Batterie externe (en cabine)", 1], ["tous", "Adaptateur universel", 0], ["tous", "Petite multiprise USB", 0],
  ["tous", "Câbles de rechange", 0], ["tous", "Trousse à pharmacie", 1], ["tous", "Antimoustique", 0], ["tous", "Crème solaire", 0],
  ["tous", "Sels de réhydratation", 0], ["tous", "Thermomètre", 0], ["tous", "Pochettes étanches", 0], ["tous", "Dry bag", 0],
  ["tous", "Masques de snorkeling", 0], ["tous", "Gourde filtrante", 0], ["tous", "Moustiquaire légère", 0], ["tous", "Ventilateur USB à pince", 0],
  ["tous", "Lampe frontale", 0], ["tous", "Cadenas", 0], ["tous", "Sacs zip", 0], ["tous", "Corde à linge et pinces", 0], ["tous", "Couteau pliant (en soute)", 0],
  ["papa", "Vêtements", 0], ["papa", "Maillot", 0], ["papa", "Lunettes de soleil", 0], ["papa", "Trousse de toilette", 0], ["papa", "Chaussures d'eau", 0],
  ["maman", "Vêtements", 0], ["maman", "Maillot", 0], ["maman", "Lunettes de soleil", 0], ["maman", "Trousse de toilette", 0], ["maman", "Chaussures d'eau", 0],
  ["isao", "Doudou", 1], ["isao", "Doudou de secours", 0], ["isao", "Porte-bébé dorsal", 1], ["isao", "Couches", 0], ["isao", "Lingettes", 0],
  ["isao", "Vêtements", 0], ["isao", "Tee-shirt anti-UV", 0], ["isao", "Chapeau", 0], ["isao", "Maillot", 0], ["isao", "Veilleuse", 0],
  ["isao", "Gobelet pliable", 0], ["isao", "Couverts", 0], ["isao", "Mini-jeux et gommettes", 0]
].map(([qui, t, ess], i) => ({ id: `s-${i}`, qui, t, ess: !!ess, ok: false, ok2: false, m: 0 }));

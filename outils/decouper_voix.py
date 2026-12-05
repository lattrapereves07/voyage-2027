#!/usr/bin/env python3
"""Télécharge les enregistrements longs (un par thème) listés dans outils/voix-sources.json,
les découpe aux silences (on connaît le nombre de mots attendus) et écrit audio/<langue>/<id>.mp3
+ audio/index.json. Lancé par GitHub Actions (le serveur de Claude ne peut pas télécharger ces fichiers)."""
import json, os, re, subprocess, sys, urllib.request, tempfile

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def silences(fichier, seuil_db=-38, duree_min=0.25):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", fichier, "-af", f"silencedetect=noise={seuil_db}dB:d={duree_min}", "-f", "null", "-"],
                       capture_output=True, text=True)
    debuts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    fins = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    duree = float(re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr).groups()[2]) + 60 * int(re.search(r"Duration: (\d+):(\d+)", r.stderr).group(2))
    return list(zip(debuts, fins)), duree

def decouper(fichier, n):
    """Renvoie n segments (debut, fin) en coupant aux n-1 plus longs silences intérieurs."""
    for seuil in (-38, -34, -42, -30):
        sil, duree = silences(fichier, seuil)
        inter = [(a, b) for a, b in sil if a > 0.15 and b < duree - 0.15]
        if len(inter) >= n - 1:
            break
    else:
        return None
    coupes = sorted(sorted(inter, key=lambda s: s[1] - s[0], reverse=True)[: n - 1])
    bornes, deb = [], 0.0
    for a, b in coupes:
        bornes.append((deb, a)); deb = b
    bornes.append((deb, duree))
    # petite marge autour de la voix, sans déborder
    return [(max(0, a - 0.08), b + 0.12) for a, b in bornes]

def main():
    src = json.load(open(os.path.join(RACINE, "outils", "voix-sources.json")))
    idx_f = os.path.join(RACINE, "audio", "index.json")
    index = json.load(open(idx_f)) if os.path.exists(idx_f) else {}
    rate = []
    for cle, m in src.items():
        lang, ids = m["langue"], m["ids"]
        dossier = os.path.join(RACINE, "audio", lang); os.makedirs(dossier, exist_ok=True)
        if all(f"{lang}:{i}" in index for i in ids) and not m.get("refaire"):
            continue
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as t:
            try:
                urllib.request.urlretrieve(m["url"], t.name)
            except Exception as e:
                rate.append(f"{cle}: téléchargement impossible ({e})"); continue
            if m.get("debuts") and len(m["debuts"]) == len(ids):
                # Débuts de chaque mot donnés par l'horodatage d'ElevenLabs : coupe précise
                duree = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", t.name], capture_output=True, text=True).stdout)
                d = m["debuts"] + [duree + 0.1]
                segs = [(max(0, d[i] - 0.06), d[i + 1] - 0.04) for i in range(len(ids))]
            else:
                segs = decouper(t.name, len(ids))
            if not segs:
                rate.append(f"{cle}: découpage impossible"); continue
            for i, (a, b) in zip(ids, segs):
                sortie = os.path.join(dossier, f"{i}.mp3")
                subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", t.name, "-ss", f"{a:.3f}", "-to", f"{b:.3f}",
                                "-ac", "1", "-ar", "24000", "-b:a", "40k", sortie], check=True)
                index[f"{lang}:{i}"] = f"audio/{lang}/{i}.mp3"
            print(f"{cle}: {len(ids)} mots", " ".join(f"{b-a:.1f}" for a, b in segs))
    json.dump(index, open(idx_f, "w"), ensure_ascii=False, indent=0, sort_keys=True)
    if rate:
        print("PROBLÈMES:\n" + "\n".join(rate)); sys.exit(1 if not index else 0)

if __name__ == "__main__":
    main()

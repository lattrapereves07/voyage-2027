#!/usr/bin/env python3
"""Recoupe les sons déjà découpés : on recolle chaque lot dans l'ordre (comme l'enregistrement d'origine),
puis on recoupe dans les silences, au plus près des débuts de mots connus. Corrige les sons qui
finissaient par le début du mot suivant."""
import json, os, subprocess, sys
import numpy as np

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, FR = 24000, 240  # 10 ms par trame

def lire(f):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(r, dtype=np.int16).astype(np.float32) / 32768

def ecrire(x, f):
    p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "afade=t=in:d=0.01,areverse,afade=t=in:d=0.03,areverse",
                        "-b:a", "64k", f], input=x.astype(np.float32).tobytes(), check=True)

def trames_voix(x, seuil_db):
    n = len(x) // FR
    e = np.sqrt((x[:n * FR].reshape(n, FR) ** 2).mean(1) + 1e-12)
    return 20 * np.log10(e) > seuil_db

def lot(lang, ids, debuts, sortie):
    clips = [lire(os.path.join(RACINE, "audio", lang, f"{i}.mp3")) for i in ids]
    if debuts:
        offs = [0.0] + [max(0, d - 0.06) for d in debuts[1:]]
    else:
        offs, t = [], 0.0
        for c in clips: offs.append(t); t += len(c) / SR
    tot = np.zeros(int((offs[-1] + 0.5) * SR) + len(clips[-1]), np.float32)
    for o, c in zip(offs, clips):
        a = int(o * SR); tot[a:a + len(c)] = c
    tot = tot[: int(offs[-1] * SR) + len(clips[-1])]
    n = len(tot) // FR
    db = 20 * np.log10(np.sqrt((tot[:n * FR].reshape(n, FR) ** 2).mean(1) + 1e-12))
    db = np.convolve(db, np.ones(3) / 3, mode="same")
    def silences(seuil, a, b):
        out, i = [], a
        while i < b:
            if db[i] < seuil:
                j = i
                while j < b and db[j] < seuil: j += 1
                if j - i >= 5 and i > a and j < b: out.append((i, j))
                i = j
            else: i += 1
        return out
    attendus = debuts[1:] if debuts else offs[1:]
    coupes, mini = [], 0
    for k, d in enumerate(attendus):
        a, b = max(mini, int((d - 0.7) * 100)), min(n, int((d + 0.3) * 100))
        choix = None
        for seuil in (-42, -38, -34, -30, -26):
            c = silences(seuil, a, b)
            if c: choix = min(c, key=lambda g: abs(g[1] / 100 - d)); break
        if not choix:  # pas de vrai silence : le creux le plus bas
            m = a + int(np.argmin(db[a:b])); choix = (m - 2, m + 2)
        coupes.append((choix[0] / 100, choix[1] / 100)); mini = choix[1]
    bornes, deb = [], 0.0
    for a, b in coupes:
        bornes.append((deb, a + min(0.12, (b - a) / 2))); deb = max(a + min(0.12, (b - a) / 2), b - 0.07)
    bornes.append((deb, len(tot) / SR))
    res = []
    for i_, (a, b) in zip(ids, bornes):
        seg = tot[int(a * SR): int(b * SR)]
        # on retire le long silence en fin de son (on garde 0,15 s)
        vv = trames_voix(seg, max(-42, float(np.percentile(db, 95)) - 32))
        if vv.any():
            fin = (len(vv) - np.argmax(vv[::-1])) * FR
            dbt = max(0, np.argmax(vv) * FR - int(0.05 * SR))
            seg = seg[dbt: min(len(seg), fin + int(0.15 * SR))]
        ecrire(seg, os.path.join(sortie, f"{i_}.mp3")); res.append((i_, round(len(seg) / SR, 2)))
    return res, None

def main():
    sortie_racine = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RACINE, "audio")
    src = json.load(open(os.path.join(RACINE, "outils", "voix-sources.json")))
    for cle, m in src.items():
        lang = m["langue"]
        if len(sys.argv) > 2 and lang not in sys.argv[2:]: continue
        dossier = os.path.join(sortie_racine, lang); os.makedirs(dossier, exist_ok=True)
        res, err = lot(lang, m["ids"], m.get("debuts"), dossier)
        print(cle, "ERREUR " + err if err else " ".join(f"{a}:{b}" for a, b in res))

if __name__ == "__main__":
    main()

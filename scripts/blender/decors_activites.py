"""Décors des activités de l'accueil : découpe les paysages en quatre lieux et calcule les nuits.

  python scripts/blender/decors_activites.py        (Pillow et numpy)
Lit renard-blender/planches (Bureau) : sous-bois*.png et calendrier*.png, dessinés avec Higgsfield au même cadrage.
Écrit public/images/accueil/lieux/<lieu>-<monde>-<jour|nuit>.webp. La nuit d'un monde reprend l'assombrissement du
sous-bois vert, qui existe de jour et de nuit : aucune image de plus à dessiner. Halloween et le Nouvel an sont déjà des nuits.
"""
import os
import numpy as np
from PIL import Image, ImageFilter
B = os.path.join(os.path.expanduser("~"), "Desktop", "renard-blender", "planches"); O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images/accueil/lieux")
T = (3120, 1328); L = 780
def lire(n): return Image.open(os.path.join(B, n + ".png")).convert("RGB").resize(T, Image.LANCZOS)
def flou(im, r=14): return np.array(im.filter(ImageFilter.GaussianBlur(r))).astype(float) + 4
def part(im, q): return im.crop((L*q, 0, L*q + L, T[1]))
def nuit(jour, rapport, neige=False):
    a = np.array(jour).astype(float); k = np.clip(rapport*(.92 if neige else 1), .05, 1.25)
    # Les ampoules, les bougies et les fenêtres restent allumées.
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; lampe = (np.clip((r - 225)/30, 0, 1)*np.clip((g - 165)/40, 0, 1)*np.clip((175 - b)/60, 0, 1))[..., None]
    a = a*(k*(1 - lampe) + np.maximum(k, .92)*lampe)
    if neige: m = a.mean(-1, keepdims=True); a = (a*.86 + m*np.array([.80, .98, 1.30])*.161)*1.12
    return Image.fromarray(a.clip(0, 255).astype("uint8"))
def ecrit(im, nom): im.crop((3, 0, L - 3, 1002)).save(os.path.join(O, nom + ".webp"), quality=86, method=6)

LIEUX = ("sentier", "enquetes", "renarts")
vert, sombre = lire("sous-bois"), lire("sous-bois-nuit"); R = flou(sombre)/flou(vert)
def monde(nom, jour, astronaute=False, neige=False, deja_nuit=False):
    for q, l in enumerate(LIEUX + (("astronaute",) if astronaute else ())):
        ecrit(part(jour, q), f"{l}-{nom}-jour")
        if not deja_nuit: ecrit(nuit(part(jour, q), R[:, L*q:L*q + L], neige), f"{l}-{nom}-nuit")
monde("lisiere", vert, True); monde("automne", lire("sous-bois-automne"), True); monde("neige", lire("sous-bois-neige"), True, neige=True)
for q, l in enumerate(LIEUX + ("astronaute",)): ecrit(part(sombre, q), f"{l}-lisiere-nuit")
monde("noel", lire("sous-bois-noel"), True, neige=True); monde("nouvel-an", lire("sous-bois-nouvel-an"), True, deja_nuit=True)
monde("halloween", lire("sous-bois-halloween"), deja_nuit=True); monde("poisson-avril", lire("sous-bois-poisson-avril")); monde("anniversaire", lire("sous-bois-anniversaire"))

# Le panneau au calendrier, qui remplace l'astronaute hors période : les quatre saisons, puis les fêtes.
saisons, fetes = lire("calendrier"), lire("calendrier-fetes")
RC = flou(part(saisons, 3), 70)/flou(part(saisons, 0), 70)
for nom, im in (("lisiere-jour", part(saisons, 0)), ("lisiere-nuit", part(saisons, 3)), ("automne-jour", part(saisons, 1)), ("automne-nuit", nuit(part(saisons, 1), RC)), ("neige-jour", part(saisons, 2)), ("neige-nuit", part(fetes, 3)),
                ("halloween-jour", part(fetes, 0)), ("poisson-avril-jour", part(fetes, 1)), ("poisson-avril-nuit", nuit(part(fetes, 1), RC)), ("anniversaire-jour", part(fetes, 2)), ("anniversaire-nuit", nuit(part(fetes, 2), RC))): ecrit(im, f"calendrier-{nom}")
f = [x for x in os.listdir(O) if x.endswith(("-jour.webp", "-nuit.webp"))]; print(len(f), "décors,", sum(os.path.getsize(os.path.join(O, x)) for x in f)//1024, "Ko")

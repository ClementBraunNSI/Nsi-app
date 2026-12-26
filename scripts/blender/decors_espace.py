"""Décors de « Aussi dans l'espace » (page de l'élève) : cinq lieux du sous-bois, un par outil.

  python scripts/blender/decors_espace.py        (Pillow et numpy)
Lit renard-blender/planches (Bureau) : espace-eleve.png et espace-eleve-neige.png, deux planches de six cases dessinées avec
Higgsfield au même cadrage. L'automne et les nuits sont calculés : l'automne roussit les feuillages et l'herbe, la nuit reprend
l'assombrissement du sous-bois de l'accueil. Écrit public/images/espace/<lieu>-<monde>-<jour|nuit>.webp.
"""
import os
import numpy as np
from PIL import Image, ImageFilter
B = os.path.join(os.path.expanduser("~"), "Desktop", "renard-blender", "planches"); P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images"); O = os.path.join(P, "espace")
LIEUX = {"classe": (0, 0), "defi": (1, 0), "ds": (2, 0), "entrainement": (0, 1), "carnet": (1, 1)}
T = (736, 828); os.makedirs(O, exist_ok=True)
def cases(nom):
    """Les bords des cases : là où la planche n'est plus le bleu nuit de la grille."""
    im = Image.open(os.path.join(B, nom + ".png")).convert("RGB"); a = np.array(im).astype(int)
    grille = np.abs(a - np.array([24, 28, 44])).sum(-1) < 40
    def plages(v):
        v = np.r_[True, v, True]; d = np.flatnonzero(v[:-1] & ~v[1:]); f = np.flatnonzero(~v[:-1] & v[1:]); return [(x, y) for x, y in zip(d, f) if y - x > 300]
    X, Y = plages(grille.mean(0) > .8), plages(grille.mean(1) > .8); assert (len(X), len(Y)) == (3, 2), (X, Y)
    return {l: im.crop((X[i][0] + 5, Y[j][0] + 5, X[i][1] - 5, Y[j][1] - 5)).resize(T, Image.LANCZOS) for l, (i, j) in LIEUX.items()}
def flou(im, r): return np.array(im.convert("RGB").resize(T).filter(ImageFilter.GaussianBlur(r))).astype(float) + 4
def rapport(lieu): return flou(Image.open(os.path.join(P, f"accueil/lieux/{lieu}-lisiere-nuit.webp")), 60)/flou(Image.open(os.path.join(P, f"accueil/lieux/{lieu}-lisiere-jour.webp")), 60)
def nuit(im, k, neige):
    a = np.array(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lampe = (np.clip((r - 225)/30, 0, 1)*np.clip((g - 165)/40, 0, 1)*np.clip((175 - b)/60, 0, 1))[..., None]
    k = np.clip(k*(.92 if neige else 1), .05, 1.25); a = a*(k*(1 - lampe) + np.maximum(k, .92)*lampe)
    if neige: m = a.mean(-1, keepdims=True); a = (a*.86 + m*np.array([.80, .98, 1.30])*.161)*1.12
    return Image.fromarray(a.clip(0, 255).astype("uint8"))
def automne(im):
    """Les verts deviennent roux et dorés ; les sapins, sombres, restent verts, un peu éteints."""
    h, s, v = [np.array(c).astype(float) for c in im.convert("HSV").split()]; h *= 360/255
    vert = np.clip((h - 52)/14, 0, 1)*np.clip((178 - h)/22, 0, 1)*np.clip((s - 26)/40, 0, 1); clair = np.clip((v - 78)/42, 0, 1)*vert
    a = np.array(im).astype(float); g = v/255
    roux = np.stack([228*g**.82 + 14, 158*g**1.02 + 4, 74*g**1.25], -1); jaune = np.clip((92 - h)/40, 0, 1)[..., None]
    roux = roux*(1 - .55*jaune) + np.stack([226*g**.8 + 14, 178*g**.95 + 6, 92*g**1.2], -1)*.55*jaune
    a = a*(1 - clair[..., None]*.92) + roux*clair[..., None]*.92
    sombre = ((vert - clair).clip(0, 1)*.35)[..., None]; return Image.fromarray((a*(1 - sombre) + a*np.array([1.18, .98, .74])*sombre).clip(0, 255).astype("uint8"))
def autour_lanterne(im, origine, force):
    """Carnet d'erreurs : la lanterne et son halo gardent les couleurs du dessin."""
    y, x = np.mgrid[:T[1], :T[0]]; d = np.hypot(x - .335*T[0], y - .355*T[1])/(.2*T[0]); m = (np.clip(1.25 - d, 0, 1)**1.4*force)[..., None]
    return Image.fromarray((np.array(im).astype(float)*(1 - m) + np.array(origine).astype(float)*m).clip(0, 255).astype("uint8"))
def ecrit(im, nom): im.save(os.path.join(O, nom + ".webp"), quality=86, method=6)
vert, neige = cases("espace-eleve"), cases("espace-eleve-neige"); K = {l: rapport("enquetes" if l == "carnet" else "sentier") for l in LIEUX}
for l in LIEUX:
    roux = automne(vert[l]); roux = autour_lanterne(roux, vert[l], 1) if l == "carnet" else roux
    for monde, im in (("lisiere", vert[l]), ("automne", roux), ("neige", neige[l])):
        noir = nuit(im, K[l], monde == "neige"); ecrit(im, f"{l}-{monde}-jour"); ecrit(autour_lanterne(noir, im, .85) if l == "carnet" else noir, f"{l}-{monde}-nuit")
F = os.listdir(O); print(len(F), "décors,", sum(os.path.getsize(os.path.join(O, x)) for x in F)//1024, "Ko")

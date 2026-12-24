"""Les renards des niveaux (illustrateur, public/images/fox_N.png), prêts à être modélisés par renards_niveaux.py.

La tache crème et l'ovale gris partent ; le dessin, de 4167 pixels, est recadré puis réduit.
  python scripts/blender/textures_niveaux.py [niveaux]        (Pillow et numpy)
Le renard de Première, animé par le modèle de l'accueil, n'a besoin que de son image fixe. L'accueil et la fin des cours montrent ces images fixes.
Écrit public/images/cours/renards/niveau-N.webp, et la même image en PNG dans renard-blender/textures (Bureau).
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); sys.path.insert(0, os.path.join(R, "scripts"))
from importlib import import_module
zones = import_module("scenes-paysage").zones
B = os.path.join(os.path.expanduser("~"), "Desktop", "renard-blender", "textures"); O = os.path.join(R, "public/images/cours/renards")
CREME, GRIS = np.array((255, 234, 182)), np.array((217, 213, 201))
#        largeur finale, hauteur de l'ovale (en part de la hauteur du dessin)
NIVEAUX = {0: (1400, .9), 1: (1100, .92), 2: (900, .955), 3: (1300, .93), 4: (1300, .93)}

# Le dessous de la queue du dormeur de droite a la couleur de l'ovale, posé juste dessous : il fait partie du renard, jusqu'au sol.
GARDE = {0: [(2925, 2620), (3476, 2580), (3622, 2650), (3560, 2719), (2960, 2719)]}
# Là où l'ovale touche la queue, c'est cette ligne qui les sépare.
OVALE = {2: [(0, 3258), (891, 3258), (976, 3310), (1048, 3330), (3500, 3250), (3500, 4167), (0, 4167)]}
SOL = {0: 2718}       # rien ne dépasse sous les pattes

def grossi(m, n):
    for _ in range(n): k = m.copy(); k[1:] |= m[:-1]; k[:-1] |= m[1:]; k[:, 1:] |= m[:, :-1]; k[:, :-1] |= m[:, 1:]; m = k
    return m
def ecrit(n):
    a = np.array(Image.open(os.path.join(R, f"public/images/fox_{n}.png")).convert("RGBA")); c = a[..., :3].astype(np.int16)
    if n in SOL: a[SOL[n]:, :, 3] = 0
    ys, xs = np.nonzero(a[..., 3] > 128); g = Image.new("1", (a.shape[1], a.shape[0])); ImageDraw.Draw(g).polygon(GARDE.get(n, [(0, 0)]*3), fill=1); garde = np.array(g) if n in GARDE else np.zeros(a.shape[:2], bool)
    g = Image.new("1", (a.shape[1], a.shape[0])); ImageDraw.Draw(g).polygon(OVALE.get(n, [(0, 0)]*3), fill=1); zone = np.array(g)
    cadre = (slice(max(0, ys.min() - 8), ys.max() + 8), slice(max(0, xs.min() - 8), xs.max() + 8)); a, c, garde, zone = a[cadre], c[cadre], garde[cadre], zone[cadre]
    fond = (a[..., 3] < 250) | (np.abs(c - CREME).max(-1) < 5); gris = np.abs(c - GRIS).max(-1) < 5
    # L'ovale a la couleur des ombres du pelage : seule la grande zone, tout en bas, est retirée.
    petit = gris[::4, ::4]; ovale = np.zeros_like(petit); bas = petit.shape[0]*NIVEAUX[n][1]
    for z in zones(petit):
        if n not in OVALE and len(z) > 6 and z[:, 0].mean() > bas: ovale[z[:, 0], z[:, 1]] = True
    gros = np.repeat(np.repeat(grossi(ovale, 2), 4, 0), 4, 1)[:gris.shape[0], :gris.shape[1]]; fond |= gris & (zone if n in OVALE else gros) & ~garde
    # Entre deux facettes, l'original laisse voir le fond sur un ou deux pixels : ces fils sont recousus, seul le vrai vide reste.
    vide = grossi(~grossi(~fond, 5), 5) & fond
    # Bords : quelques pixels sont un mélange avec le fond ; ils prennent la couleur du dessin juste à côté.
    plein, net = ~grossi(vide, 3), ~(grossi(vide, 6) | grossi(fond, 2)); c = np.where(net[..., None], c, 0).astype(np.uint8); su = net.copy()
    for _ in range(14):
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            v, k = np.roll(su, d, ax), np.roll(c, d, ax); m = v & ~su; c[m] = k[m]; su |= m
    im = Image.fromarray(np.dstack([c, plein.astype(np.uint8)*255]), "RGBA")
    # Restes : les fils laissés entre l'ovale et la tache.
    t = np.array(im.getchannel("A").resize((im.width//4, im.height//4), Image.BOX)) > 100; garde = np.zeros_like(t)
    for z in zones(t):
        if len(z) > 400: garde[z[:, 0], z[:, 1]] = True
    g = np.array(Image.fromarray(grossi(garde, 2)).resize(im.size, Image.NEAREST)); im.putalpha(Image.fromarray(np.array(im.getchannel("A"))*g)); b = im.getchannel("A").getbbox(); im = im.crop(b)
    l = NIVEAUX[n][0]; t = (l, round(im.height*l/im.width)); r = im.convert("RGB").resize(t, Image.LANCZOS); r.putalpha(im.getchannel("A").resize(t, Image.LANCZOS))
    r.save(os.path.join(B, f"niveau-{n}.png")); r.save(os.path.join(O, f"niveau-{n}.webp"), quality=94, method=6, exact=True)
    print(n, r.size, "dans fox_%d réduit à 1932 :" % n, [round((v + o.start)*1932/4167, 1) for v, o in zip(b, (cadre[1], cadre[0])*2)], os.path.getsize(os.path.join(O, f"niveau-{n}.webp"))//1024, "Ko")
if __name__ == "__main__":
    for d in (B, O): os.makedirs(d, exist_ok=True)
    for n in map(int, sys.argv[1:] or NIVEAUX): ecrit(n)

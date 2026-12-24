"""Textures des marionnettes (renards_activites.py) : le dessin en haut, son dessous repeint en bas.

Quand une tête ou une aile bouge, on voit un peu de ce qu'elle cachait : le dessous prolonge le corps à cet endroit.
  python scripts/blender/textures_activites.py        (Pillow et numpy)
Lit renard-blender/dessins/*.png (Bureau, dessins détourés). Écrit renard-blender/textures et public/images/accueil/lieux.
"""
import os
import numpy as np
from PIL import Image, ImageDraw
B = os.path.join(os.path.expanduser("~"), "Desktop", "renard-blender"); O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images/accueil/lieux")
os.makedirs(os.path.join(B, "textures"), exist_ok=True)

def repeint(im, zones, garde=None):
    b = np.array(im).astype(float)
    for contour, facettes in zones:
        m = Image.new("L", im.size, 0); ImageDraw.Draw(m).polygon(contour, fill=255); m = np.array(m) > 0
        if garde is not None: m &= garde
        c = Image.new("RGB", im.size, facettes[0]); d = ImageDraw.Draw(c)
        for f, couleur in facettes[1:]: d.polygon(f, fill=couleur)
        b[m, :3] = np.array(c)[m]
    return Image.fromarray(b.astype("uint8"), "RGBA")
def ecrit(nom, zones, largeur=None, garde=None):
    """Sans zone à repeindre, le dessin est sa propre texture."""
    im = Image.open(os.path.join(B, "dessins", f"{nom}.png")).convert("RGBA"); bas = repeint(im, zones, garde(im) if garde else None)
    if largeur and im.width > largeur: t = (largeur, round(im.height*largeur/im.width)); im, bas = im.resize(t, Image.LANCZOS), bas.resize(t, Image.LANCZOS)
    im.save(os.path.join(O, f"renard-{nom}.webp"), quality=92, method=6)
    if not zones: im.save(os.path.join(B, "textures", f"{nom}.png")); print(nom, im.size); return
    c = Image.new("RGBA", (im.width, im.height*2)); c.paste(im, (0, 0)); c.paste(bas, (0, im.height))
    c.save(os.path.join(B, "textures", f"{nom}.png")); c.save(os.path.join(O, f"texture-{nom}.webp"), quality=92, method=6)
    print(nom, im.size, os.path.getsize(os.path.join(O, f"texture-{nom}.webp"))//1024, "Ko")

ecrit("affut", [], 1400); ecrit("enquetes", []); ecrit("renarts", []); ecrit("dormeur", [], 1200)      # une seule peau, du corps à la tête : rien dessous
blanc, beige, brun = (253, 250, 240), (250, 238, 215), (226, 196, 166)
ecrit("poule", [([(-5, 150), (230, 150), (222, 205), (150, 300), (-5, 300)], [blanc, ([(60, 150), (130, 150), (150, 300), (100, 300)], (247, 240, 228)), ([(-5, 150), (70, 150), (40, 300), (-5, 300)], beige)]),
    ([(128, 270), (215, 192), (430, 268), (425, 330), (380, 360), (265, 378), (185, 352)], [brun, ([(215, 192), (430, 268), (330, 300)], (238, 214, 186)), ([(128, 270), (215, 192), (265, 300), (200, 350)], (244, 226, 202))])])
def hublot(im):
    """La vitre, et tout ce qui est coloré sur son bord (pointes des oreilles et des joues)."""
    y, x = np.mgrid[:im.height, :im.width]; c = np.array(im).astype(int)[..., :3]; return (((x - 448)/210)**2 + ((y - 237)/198)**2 < 1) | (c.max(-1) - c.min(-1) > 34)
ecrit("astronaute", [([(284, 60), (415, 160), (485, 160), (614, 60), (604, 246), (668, 316), (600, 356), (560, 378), (522, 396), (450, 430), (378, 396), (340, 378), (300, 356), (232, 316), (298, 246)],
    [(157, 155, 184), ([(284, 60), (450, 40), (614, 60), (450, 230)], (165, 163, 190)), ([(232, 316), (450, 230), (450, 430)], (148, 146, 176)), ([(668, 316), (450, 230), (450, 430)], (153, 150, 181))])], garde=hublot)

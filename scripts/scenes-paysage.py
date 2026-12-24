"""Renards « Choisir un exercice », détourés pour être posés dans le paysage des fiches.

Les dessins d'origine portent une tache crème derrière le renard et un ovale gris au sol : utiles sur un fond uni, ils
feraient un collage dans un paysage. Ce script les retire et adoucit le bord ; les originaux restent en place. Ses outils
servent aussi aux objets des chapitres (objets-chapitres.py), qui écrit les scènes des chapitres.

  python scripts/scenes-paysage.py [planche.jpg]        (Pillow et numpy ; la planche montre tout sur fond vert)
Lit public/images/exercices/choisir-*.png. Écrit public/images/chapitres/scenes/.
"""
import glob, os, sys
from collections import deque
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); I = os.path.join(R, "public"); O = os.path.join(I, "images/chapitres/scenes")

def zones(m):
    """Zones d'un seul tenant : (nombre de points, y, x)."""
    vu = ~m; H, W = m.shape
    for y, x in zip(*np.nonzero(m)):
        if vu[y, x]: continue
        vu[y, x] = True; f = deque([(y, x)]); p = []
        while f:
            a, b = f.popleft(); p.append((a, b))
            for c, d in ((a-1, b), (a+1, b), (a, b-1), (a, b+1)):
                if 0 <= c < H and 0 <= d < W and not vu[c, d]: vu[c, d] = True; f.append((c, d))
        yield np.array(p)
def grossi(m, n=1):
    for _ in range(n): k = m.copy(); k[1:] |= m[:-1]; k[:-1] |= m[1:]; k[:, 1:] |= m[:, :-1]; k[:, :-1] |= m[:, 1:]; m = k
    return m
def detoure(im):
    a = np.array(im.convert("RGBA")).astype(float); c, vide = a[..., :3], a[..., 3] < 60; plein = ~vide
    ys, xs = np.nonzero(plein); haut, bas = ys.min(), ys.max(); dehors = grossi(vide, 2)
    ote = np.zeros(vide.shape, bool); fond = np.zeros_like(c)
    # La tache crème : grande, au contact du vide ; puis ses restes enfermés entre les pattes ou les oreilles.
    creme = np.array((251, 230, 172)); m = plein & (np.abs(c - creme).max(-1) < 24); Z = list(zones(m)); G = [z for z in Z if len(z) > 900 and dehors[z[:, 0], z[:, 1]].any()]
    for z in G: ote[z[:, 0], z[:, 1]] = True
    if G:
        g = np.concatenate(G); y0, x0 = g.min(0) - 6; y1, x1 = g.max(0) + 6
        for z in Z:
            if len(z) > 12 and z[:, 0].min() > y0 and z[:, 0].max() < y1 and z[:, 1].min() > x0 and z[:, 1].max() < x1: ote[z[:, 0], z[:, 1]] = True
    fond[ote] = creme
    # Les ovales du sol : leur bord du bas se lit colonne par colonne ; chaque suite de colonnes claires et grises donne un
    # ovale, et tout ce qui a sa couleur à l'intérieur part avec lui. Un objet gris posé ailleurs n'est pas touché.
    grise = lambda v: (v.max(-1) - v.min(-1) < 36) & (v.mean(-1) > 165) & (v.mean(-1) < 238); suites = []
    for x in np.nonzero(plein.any(0))[0]:
        y = np.nonzero(plein[:, x])[0][-1]
        if y > bas - .24*(bas - haut) and plein[y-3, x] and grise(c[y-3, x]):
            if suites and x - suites[-1][-1][0] < 46 and abs(y - suites[-1][-1][1]) < 16: suites[-1].append((x, y))
            else: suites.append([(x, y)])
    Y, X = np.mgrid[:vide.shape[0], :vide.shape[1]]
    for t in suites:
        if len(t) < 40: continue
        t = np.array(t); cx, rx = (t[0, 0] + t[-1, 0])/2, (t[-1, 0] - t[0, 0])/2 + 4; cy = (t[:4, 1].mean() + t[-4:, 1].mean())/2; ry = max(t[:, 1].max() - cy, 5) + 4
        s = np.median(c[t[:, 1] - 3, t[:, 0]], 0); m = plein & ~ote & (np.abs(c - s).max(-1) < 17) & (((X - cx)/rx)**2 + ((Y - cy)/ry)**2 < 1.12); ote |= m; fond[m] = s
    # Bord : chaque point voisin est un mélange de dessin et de fond ; on retrouve la part de chacun.
    al = a[..., 3]/255; al[ote] = 0; bord = grossi(ote, 2) & ~ote & plein; net = plein & ~grossi(ote | vide, 3); H, W = ote.shape
    for y, x in zip(*np.nonzero(bord)):
        v = (slice(max(0, y-5), y+6), slice(max(0, x-5), x+6)); yy, xx = np.nonzero(net[v]); oy, ox = np.nonzero(ote[v])
        if not len(yy) or not len(oy): continue
        cy, cx = y - v[0].start, x - v[1].start; i = ((yy - cy)**2 + (xx - cx)**2).argmin(); j = ((oy - cy)**2 + (ox - cx)**2).argmin()
        F, B = c[v][yy[i], xx[i]], fond[v][oy[j], ox[j]]; d = F - B; n = d @ d
        if n < 900: continue
        k = float(np.clip((c[y, x] - B) @ d/n, 0, 1)); al[y, x] *= k
        if k < .97: a[y, x, :3] = F
    a[..., 3] = al*255; r = Image.fromarray(a.clip(0, 255).astype("uint8"), "RGBA")
    # Miettes : quelques points isolés, ou un reste du bord de l'ovale.
    q = np.array(r); v = q[..., :3].astype(float)
    for z in zones(q[..., 3] > 30):
        if len(z) < 14 or (len(z) < 160 and z[:, 0].mean() > bas - .24*(bas - haut) and grise(v[z[:, 0], z[:, 1]]).mean() > .6): q[z[:, 0], z[:, 1], 3] = 0
    r = Image.fromarray(q, "RGBA"); return r

def un(v):
    n = v.replace("/images/exercices/", "").replace(".png", ".webp"); im = Image.open(I + v)
    r = im.convert("RGBA") if "choisir-ressources" in v else detoure(im)
    if "choisir-0" in v:      # le dessous de la queue a la couleur de l'ovale : les dormeurs sont reposés d'après leur dessin net
        a = np.array(r); a[340:, 312:] = 0; r = Image.fromarray(a, "RGBA"); f = Image.open(os.path.join(I, "images/cours/renards/niveau-0.webp")).transpose(Image.FLIP_LEFT_RIGHT); f = f.resize((324, round(324*f.height/f.width)), Image.LANCZOS); r.alpha_composite(f, (316, 472 - f.height))
    r.save(os.path.join(O, n), quality=92, method=6); return n, r

if __name__ == "__main__":
    f = [x[len(I):].replace(os.sep, "/") for x in sorted(glob.glob(os.path.join(I, "images/exercices/choisir-*.png")))]
    with ProcessPoolExecutor(6) as b: vus = list(b.map(un, f))
    print(len(vus), "dessins")
    if len(sys.argv) > 1:
        c = Image.new("RGB", (2000, 408), (120, 160, 110))
        for k, (n, r) in enumerate(vus): t = r.resize((490, 368), Image.LANCZOS); c.paste(t, (k % 4*500, k//4*204), t)
        c.save(sys.argv[1], quality=92)

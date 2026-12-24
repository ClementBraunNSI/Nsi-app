# Couleurs du Sentier du Renard en 3D, relevées sur les dessins 2D (public/images/foxtest/academy/2d).
# Une ligne par ambiance, une colonne par teinte. Usage : python scripts/blender/palette.py  ->  palette.json
import json, os
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(ICI, "../../public/images/foxtest/academy/2d")
def teintes(fichier, zone, k, garde=lambda r, g, b: True):
    """k teintes dominantes d'une zone (proportions gauche, haut, droite, bas), de la plus claire à la plus sombre."""
    im = Image.open(os.path.join(ART, fichier)).convert("RGBA"); w, h = im.size
    im = im.crop((int(zone[0]*w), int(zone[1]*h), int(zone[2]*w), int(zone[3]*h)))
    px = [p[:3] for p in im.getdata() if p[3] > 250 and garde(*p[:3])]
    px.sort(key=lambda p: .3*p[0] + .59*p[1] + .11*p[2]); n = len(px); out = []
    for i in range(k):                       # médiane de chaque tranche de clarté : les bords flous ne comptent pas
        t = px[int(n*i/k):int(n*(i+1)/k)]; out.append([sorted(c)[len(t)//2] for c in zip(*t)])
    return out[::-1]
T = (0, 0, 1, 1); lignes = {}
for s in ("printemps", "ete", "automne", "couchant", "nuit"):
    L = {}
    def pose(nom, l): L.update({f"{nom}{i}": c for i, c in enumerate(l)})
    pose("feuille", teintes(f"{s}/arbre.webp", (0, 0, 1, .64), 6)); pose("tronc", teintes(f"{s}/arbre.webp", (.36, .8, .66, 1), 3))
    pose("sapin", teintes(f"{s}/sapin.webp", (0, 0, 1, .82), 5)); pose("herbe", teintes(f"{s}/touffe.webp", T, 4))
    pose("petale", teintes(f"{s}/fleur.webp", (0, 0, 1, .2), 2)); pose("coeur", teintes(f"{s}/fleur.webp", (.42, .2, .58, .28), 1)); pose("tige", teintes(f"{s}/fleur.webp", (0, .5, 1, 1), 3))
    pose("nuage", teintes(f"{s}/nuage-2.webp", T, 4)); pose("claire", teintes(f"{s}/case-claire.webp", T, 3)); pose("sombre", teintes(f"{s}/case-sombre.webp", T, 3))
    pose("bord", teintes(f"{s}/bord.webp", (0, 0, 1, .2), 3)); pose("pelouse", [[int(L["sombre1"][c]*(.86-.035*k)) for c in range(3)] for k in range(3)]); pose("terre", teintes(f"{s}/bord.webp", (0, .35, 1, .95), 5)); pose("mousse", teintes("rocher-1.webp", (.1, 0, .5, .35), 3, lambda r, g, b: g > r + 25))
    pose("roche", teintes("rocher-2.webp", T, 5)); pose("bois", teintes("panneau.webp", T, 4)); pose("paille", teintes("nid.webp", (0, .5, 1, 1), 4)); pose("oeuf", teintes("nid.webp", (.3, .05, .72, .55), 3, lambda r, g, b: b > 170))
    pose("chapeau", teintes("champignon.webp", (0, 0, 1, .5), 3, lambda r, g, b: r > 1.8*b)); pose("pied", teintes("champignon.webp", (.3, .6, .7, 1), 2)); pose("pois", [[255, 246, 230]]); pose("patte", teintes("empreinte.webp", T, 2))
    if s == "nuit":                          # la nuit, les objets communs reçoivent la même lumière bleutée que le reste
        for n in L:
            if n[:-1] in ("mousse", "roche", "bois", "paille", "oeuf", "chapeau", "pied", "pois", "patte"):
                r, g, b = L[n]; L[n] = [int(r*.55), int(g*.62), int(b*.78)]
    lignes[s] = L
json.dump(lignes, open(os.path.join(ICI, "palette.json"), "w"), separators=(",", ":"))
noms = list(lignes["ete"]); print(len(noms), " ".join(noms))
im = Image.new("RGB", (len(noms), 5)); [im.putpixel((i, j), tuple(l[n])) for j, l in enumerate(lignes.values()) for i, n in enumerate(noms)]
im.resize((len(noms)*22, 200), 0).save(os.path.join(os.environ.get("TEMP", "."), "palette.png"))

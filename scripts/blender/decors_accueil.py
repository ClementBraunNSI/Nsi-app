"""Décors animés des moments de l'année autour du renard de l'accueil.

Les objets sont dessinés avec Higgsfield (planches dans renard-blender/planches, sur le Bureau), décalqués en aplats par
decalque.mjs, puis articulés ici : chaque point du dessin suit un ou plusieurs os, comme pour le renard (renard_accueil.py).

  blender --background --python scripts/blender/decors_accueil.py
Écrit public/images/accueil/decors/*.json et renard-blender/decors_accueil.blend sur le Bureau.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import renard_accueil as r
from renard_accueil import onde, rampe

r.ORIGINE[:] = [0, 0]
DESSINS = json.load(open(os.path.join(r.ICI, "decalques.json"), encoding="utf-8"))
D = {}

def centre(p): return sum(x for x, _ in p)/len(p), sum(y for _, y in p)/len(p)
def rvb(c): return [int(c[i:i+2], 16) for i in (1, 3, 5)]

def dessin(nom, ox, oy, taille, prefixe="", os_=None, dx=0, dy=0):
    """Polygones d'un objet, ramenés à son point d'attache (ox, oy) et à sa taille ; os_(x, y, cx, cy, couleur) -> poids, dans le carré de 400."""
    F = []
    for i, (couleur, plat) in enumerate(DESSINS[nom]):
        pts = list(zip(plat[::2], plat[1::2])); cx, cy = centre(pts)
        poids = [{prefixe + k: w for k, w in (os_(x, y, cx, cy, couleur) if os_ else {"tout": 1}).items() if w > .001} for x, y in pts]
        F.append((f"{prefixe}{nom}_{i}", poids, couleur, [((x - ox)*taille + dx, (y - oy)*taille + dy, i*.2) for x, y in pts]))
    return F

def pantin(nom, os_, formes, **gestes): D[nom] = (os_, formes, [dict(nom=n, duree=d, voie="fond" if n == "boucle" else "scene", poids=1, cles=c) for n, (d, c) in gestes.items()])
def simple(nom, dessin_, ox, oy, taille): pantin(nom, {"tout": (None, 0, 0, 0)}, dessin(dessin_, ox, oy, taille), boucle=(1, {"tout": [(0, {})]}))
def partage(a, b, k): return {a: 1-k, b: k}

# ---------- Traîneau : trois rennes au galop, tourné vers la gauche ----------
def renne(x, y, cx, cy, c):
    if x < 215 and y < 262 and not (y > 235 and x > 172):                      # cou, tête et bois
        k = rampe(x + .35*(y - 200), 212, 158); return partage("corps", "cou", k)
    if x > 322 and y < 235: return partage("corps", "queue", rampe(x, 322, 336))
    if y > 250:
        patte, genou = ("av1", 306) if cx < 171 else ("av2", 312) if cx < 229 else ("ar1", 304) if cx < 296 and not (cx > 270 and cy < 285) else ("ar2", 308)
        h, b = rampe(y, 252, 286), rampe(y, genou - 10, genou + 14); return {"corps": 1-h, patte: h*(1-b), patte + "b": h*b}
    return {"corps": 1}
os_, formes, cles, T = {"tout": (None, 0, 0, 0)}, [], {}, .68
E = .62
for i, ox in enumerate((-590, -385, -180)):
    p = f"r{i}_"; P = lambda x, y: (ox + (x - 230)*E, (y - 235)*E, 0); f = i*.19
    os_ |= {p+"corps": ("tout", *P(235, 235)), p+"cou": (p+"corps", *P(172, 222)), p+"queue": (p+"corps", *P(326, 212)),
            **{p+a: (p+"corps", *P(*h)) for a, h in (("av1", (142, 266)), ("av2", (184, 278)), ("ar1", (282, 268)), ("ar2", (314, 266)))}, **{p+a+"b": (p+a, *P(*g)) for a, g in (("av1", (127, 300)), ("av2", (190, 308)), ("ar1", (292, 298)), ("ar2", (340, 302)))}}
    formes += dessin("renne", 230, 235, E, p, renne, ox)
    cles |= {p+"corps": onde(T, 1, f, rz=4, y=5), p+"cou": onde(T, 1, f + .3, rz=5), p+"queue": onde(T, 1, f + .5, rz=12),
             p+"av1": onde(T, 1, f, rz=26), p+"av1b": onde(T, 1, f + .22, rz=24), p+"av2": onde(T, 1, f + .1, rz=26), p+"av2b": onde(T, 1, f + .32, rz=24), p+"ar1": onde(T, 1, f + .5, rz=24), p+"ar1b": onde(T, 1, f + .72, rz=20), p+"ar2": onde(T, 1, f + .6, rz=22), p+"ar2b": onde(T, 1, f + .8, rz=20)}
def traineau(x, y, cx, cy, c):
    v = rvb(c)
    if cx > 243 and cx < 279 and cy < 112 and min(v) > 170: return {"pompon": 1}
    if cy < 214 and cx < 246 and not (v[0] > 200 and 120 < v[1] < 210 and v[2] < 90): return partage("tout", "pere", rampe(y, 222, 190))
    if cx >= 240 and cy < 205 and x < 338 and not (v[0] > 200 and v[1] > 140 and v[2] < 80): return partage("tout", "sac", rampe(y, 215, 170))
    return {"tout": 1}
os_ |= {"pere": ("tout", 152, -70, 0), "pompon": ("pere", 175, -160, 0), "sac": ("tout", 220, -75, 0)}
cles |= {"tout": onde(T, 1, .1, rz=1), "pere": onde(T, 1, .3, rz=2.4), "pompon": onde(T, 1, .55, rz=14), "sac": onde(T, 1, .45, rz=2)}
rene = [("rene", [{"tout": 1}]*4, "#e8a92a", [(-640, -22, -1), (-640, -27, -1), (60, -36, -1), (60, -30, -1)])]
pantin("traineau", os_, rene + formes + dessin("traineau", 200, 331, .72, "", traineau, 150, 42), boucle=(T, cles))

# ---------- Chauve-souris ----------
def ailes(milieu, bord, coude):
    def f(x, y, cx, cy, c):
        k = "d" if cx > 200 else "g"; u = abs(x - 200)
        if abs(cx - 200) < milieu*.7: return {"corps": 1}
        a, b = rampe(u, milieu*.55, bord), rampe(u, coude - 18, coude + 22); return {"corps": 1-a, "aile_"+k: a*(1-b), "bout_"+k: a*b}
    return f
E = .64
pantin("chauve_souris", {"corps": (None, 0, 0, 0), "aile_d": ("corps", 18, -2, 0), "bout_d": ("aile_d", 54, -22, 0), "aile_g": ("corps", -18, -2, 0), "bout_g": ("aile_g", -54, -22, 0)}, dessin("chauve_souris", 200, 205, E, "", ailes(30, 46, 84)),
    boucle=(.44, {"corps": onde(.44, 1, .25, y=8), "aile_d": onde(.44, 1, 0, rz=32), "bout_d": onde(.44, 1, .17, rz=30), "aile_g": onde(.44, 1, 0, rz=-32), "bout_g": onde(.44, 1, .17, rz=-30)}))

# ---------- Papillon ----------
def papillon(x, y, cx, cy, c):
    if abs(cx - 200) < 13 or (cy < 158 and abs(cx - 200) < 40 and max(rvb(c)) < 90): return {"corps": 1}
    return {"aile_d" if cx > 200 else "aile_g": 1}
E = .46
pantin("papillon", {"corps": (None, 0, 0, 0), "aile_d": ("corps", 4, 0, 0), "aile_g": ("corps", -4, 0, 0)}, dessin("papillon", 200, 195, E, "", papillon),
    boucle=(.5, {"corps": onde(.5, 1, .25, y=4), "aile_d": [(0, {"ry": -8}), (.25, {"ry": -72}), (.5, {"ry": -8})], "aile_g": [(0, {"ry": 8}), (.25, {"ry": 72}), (.5, {"ry": 8})]}))

# ---------- Avion, poisson, hirondelle : tournés vers la gauche ----------
pantin("avion", {"tout": (None, 0, 0, 0)}, dessin("avion", 200, 187, .56), boucle=(1.6, {"tout": onde(1.6, 1, 0, rz=3)}))
def poisson(x, y, cx, cy, c):
    a, b = rampe(x, 170, 255), rampe(x, 268, 296); return {"corps": 1-a, "arriere": a*(1-b), "queue": a*b}
pantin("poisson", {"corps": (None, 0, 0, 0), "arriere": ("corps", 24, 0, 0), "queue": ("arriere", 92, 2, 0)}, dessin("poisson", 165, 195, .76, "", poisson), boucle=(.9, {"corps": onde(.9, 1, 0, rz=3), "arriere": onde(.9, 1, .12, rz=8), "queue": onde(.9, 1, .3, rz=18)}))
def hirondelle(x, y, cx, cy, c):
    if cx < 197 and cy < 184 and not (cy > 172 and cx < 150): return partage("corps", "aile_l", rampe(y, 196, 172))
    if cx > 160 and cy < 200 and cx < 305 and not (cx > 262 and cy > 165): return partage("corps", "aile_p", rampe(y, 212, 176))
    return {"corps": 1}
E = .66
pantin("hirondelle", {"corps": (None, 0, 0, 0), "aile_p": ("corps", 6, 0, 0), "aile_l": ("corps", -14, -8, 0)}, dessin("hirondelle", 195, 205, E, "", hirondelle),
    boucle=(.62, {"corps": onde(.62, 1, .25, y=5), "aile_p": [(0, {"rx": 0}), (.3, {"rx": -118, "rz": 8}), (.62, {"rx": 0})], "aile_l": [(0, {"rx": 0}), (.33, {"rx": -112, "rz": -8}), (.62, {"rx": 0})]}))

# ---------- Posés au sol : l'origine est leur pied ----------
def citrouille(x, y, cx, cy, c): return partage("tout", "queue", rampe(y, 128, 92)) if cy < 128 else {"tout": 1}
pantin("citrouille", {"tout": (None, 0, 0, 0), "queue": ("tout", 6, -205, 0)}, dessin("citrouille", 200, 346, .95, "", citrouille), boucle=(2, {"tout": onde(2, 1, 0, sy=.004), "queue": onde(2, 1, .2, rz=3)}))
def bonhomme(x, y, cx, cy, c):
    v = rvb(c); bois = v[0] < 165 and v[0] > v[1] + 18 and v[1] > v[2] and 148 < cy < 240
    if bois and cx < 165: return {"bras_g": 1}
    if bois and cx > 235: return {"bras_d": 1}
    if cy < 198 and not (v[0] > 150 and v[1] < 70): return partage("tout", "tete", rampe(y, 206, 192))
    return {"tout": 1} if cy > 118 else {"tete": 1}
E = 1.2
pantin("bonhomme", {"tout": (None, 0, 0, 0), "tete": ("tout", 0, -193, 0), "bras_d": ("tout", 60, -155, 0), "bras_g": ("tout", -62, -155, 0)}, sorted(dessin("bonhomme", 200, 361, E, "", bonhomme), key=lambda f: 0 if any(k.startswith("bras") for k in f[1][0]) else 1),
    boucle=(3, {"tete": onde(3, 1, 0, rz=2), "bras_d": onde(3, 1, .1, rz=4), "bras_g": onde(3, 1, .3, rz=3)}), salue=(2.4, {"bras_d": [(.4, {"rz": 22}), (.7, {"rz": 2}), (1, {"rz": 24}), (1.3, {"rz": 2}), (1.6, {"rz": 22}), (2, {"rz": 3})], "tete": [(.5, {"rz": 7}), (1.8, {"rz": 7})]}))
def fleurs(x, y, cx, cy, c):
    if cy > 335 and max(rvb(c)) > 0 and (cx < 78 or 148 < cx < 186 or cx > 322): return {"tout": 1}
    f = "f1" if math.dist((cx, cy), (222, 110)) < 64 else "f0" if cx < 160 else "f2" if cx > 236 else "f1"; return partage("tout", f, rampe(y, 372, 330))
pantin("fleurs", {"tout": (None, 0, 0, 0), "f0": ("tout", -90, 0, 0), "f1": ("tout", 5, 0, 0), "f2": ("tout", 92, 0, 0)}, dessin("fleurs", 200, 372, 1, "", fleurs), boucle=(3.2, {f"f{i}": onde(3.2, 1, i*.27, rz=4) for i in range(3)}))
pantin("ballon", {"tout": (None, 0, 0, 0), "roule": ("tout", 0, -91, 0)}, dessin("ballon", 200, 339, .65, "", lambda *a: {"roule": 1}), boucle=(4, {"tout": onde(4, 1, 0, x=16), "roule": onde(4, 1, 0, rz=-10)}))
pantin("cartable", {"tout": (None, 0, 0, 0)}, dessin("cartable", 200, 330, .92), boucle=(3, {"tout": onde(3, 1, 0, sy=.004)}))
def diplome(x, y, cx, cy, c): v = rvb(c); return partage("tout", "ruban", rampe(y, 200, 222)) if v[0] > v[1] + 90 and cy > 198 else {"tout": 1}
pantin("diplome", {"tout": (None, 0, 0, 0), "ruban": ("tout", 10, -44, 0)}, dessin("diplome", 200, 262, .95, "", diplome), boucle=(1.6, {"ruban": onde(1.6, 1, 0, rz=6)}))
# La toque lancée est exactement celle que porte le renard.
pantin("toque", {"tout": (None, 0, 0, 0), "gland": ("tout", 186, 22, 0)}, [(n, [{"gland" if o == "gland" or (isinstance(o, list) and "gland" in o[k]) else "tout": 1} for k in range(len(p))], c, [(x - 1051, y - 370, z - r.AXE) for x, y, z in p], "", {"tete": q["tete"]}) for n, o, c, p, _, q in r.chapeau_toque() if "ombre" not in n], boucle=(1, {"gland": onde(1, 1, 0, rz=28)}))

# ---------- Anniversaire : le gâteau, ses bougies qui vacillent, et des ballons de trois couleurs ----------
MECHES = (143, 170, 201, 230, 257)
def gateau(x, y, cx, cy, c): return {f"flamme{min(range(5), key=lambda i: abs(cx - MECHES[i]))}": 1} if cy < 84 else {"tout": 1}
pantin("gateau", {"tout": (None, 0, 0, 0), **{f"flamme{i}": ("tout", (x - 196)*.95, ((66 if x == 201 else 82) - 372)*.95, 0) for i, x in enumerate(MECHES)}}, dessin("gateau", 196, 372, .95, "", gateau),
    boucle=(2.4, {f"flamme{i}": [(0, {}), (.3 + .07*i, {"sy": 1.16, "rz": 5}), (.8, {"sy": .9, "rz": -4}), (1.2 + .06*i, {"sy": 1.1, "rz": -7}), (1.75, {"sy": .94, "rz": 5}), (2.4, {})] for i in range(5)}))
TEINTES = {"ballon_orange": None, "ballon_bleu": ("#0f6f86", "#168299", "#1d95ab", "#2fabbd", "#45bccb", "#7fd6df", "#97e0e6"), "ballon_rose": ("#c63a72", "#d84a82", "#e65d92", "#ee74a3", "#f288b1", "#f8b0cb", "#fac0d5")}
tons = sorted({c for c, _ in DESSINS["ballon_fete"]}, key=lambda c: sum(rvb(c)))
for nom, teinte in TEINTES.items():
    DESSINS[nom] = [(teinte[tons.index(c)] if teinte else c, p) for c, p in DESSINS["ballon_fete"]]; simple(nom, nom, 200, 200, .5)

# ---------- Ce qui tombe : dessins d'un seul bloc ----------
simple("feuille_0", "erable", 200, 205, .4); simple("feuille_1", "chene", 200, 200, .4); simple("feuille_2", "bouleau", 200, 200, .4); simple("flocon", "flocon", 200, 200, .33)

if __name__ == "__main__":
    r.neuf(); sortie = {}
    for i, (nom, (o, f, g)) in enumerate(D.items()):
        arm, _ = r.monter(nom, o, f, g); arm.animation_data.action = bpy.data.actions[f"{nom} boucle"]; sortie[nom] = r.donnees(arm)
        arm.location = ((i % 5)*1.1, 0, -(i // 5)*.6)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(r.BLEND), "decors_accueil.blend"))
    # Un fichier par objet : la page ne charge que ceux du moment.
    for nom, d in sortie.items(): r.ecrire(os.path.join(os.path.dirname(r.JSON), "decors", f"{nom}.json"), d)

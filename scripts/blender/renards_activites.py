"""Les renards des activités de l'accueil : des marionnettes découpées selon les formes du dessin.

Chaque dessin (Higgsfield, détouré) est la texture de plusieurs pièces : la tête, chaque oreille, la queue, le corps, la
lanterne… Les coupes suivent les arêtes des facettes. Chaque pièce est un maillage Blender attaché à ses os ; seuls la
queue, par segments, et le cou plient. Le jeu est écrit en clés, avec des temps d'arrêt : un regard, une oreille, un clignement.

  blender --background --python scripts/blender/renards_activites.py
Lit les textures de renard-blender/textures (Bureau), préparées par textures_activites.py. Écrit renard-blender/renards_activites.blend, à ouvrir pour retoucher
une animation, et public/images/accueil/lieux/<nom>.json, lu par components/home/renard/marionnette.ts.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
import renard_accueil as r
from renard_accueil import rampe

r.ORIGINE[:] = [0, 0]
BUREAU = os.path.dirname(r.BLEND)
SORTIE = os.path.join(os.path.dirname(r.JSON), "lieux")
IPS = r.IPS
P = {}

def anneau(cx, cy, r1, r2, n=48):
    """Couronne entre deux ellipses : ses points, puis ses triangles."""
    p = [(cx + rx*math.cos(2*math.pi*i/n), cy + ry*math.sin(2*math.pi*i/n)) for rx, ry in (r1, r2) for i in range(n)]
    return p, [t for i in range(n) for j in [(i+1) % n] for t in ((i, j, n+i), (j, n+j, n+i))]
def piece(nom, contour, os_, texte=None, dessous=False, grain=None, faces=None):
    """contour : la coupe, en pixels du dessin. os_ : un os, ou une fonction (x, y) -> poids. texte : point de couleur unie."""
    return dict(nom=nom, contour=contour, os=os_, uni=texte, dessous=dessous, grain=grain, faces=faces)
def perso(nom, taille, os_, pieces, duree, cles): P[nom] = dict(taille=taille, os=os_, pieces=pieces, duree=duree, cles=cles, etages=2 if any(p["dessous"] for p in pieces) else 1)

# ---------- Écriture du jeu ----------
def cligne(duree, *instants):
    """Paupière : hauteur 0 ouverte, 1 fermée. Elle tombe vite et remonte un peu moins vite."""
    k = [(0, {"sy": 0})]
    for t in instants: k += [(t - .06, {"sy": 0}), (t, {"sy": 1}), (t + .06, {"sy": 1}), (t + .16, {"sy": 0})]
    return k + [(duree, {"sy": 0})]
def fremit(cles, *instants, angle=13):
    """Ajoute à une oreille des frémissements brefs, entre deux clés d'une même tenue."""
    def valeur(t):
        for (a, u), (b, v) in zip(cles, cles[1:]):
            if a <= t <= b: k = rampe(t, a, b) if b > a else 0; return u.get("rz", 0)*(1-k) + v.get("rz", 0)*k
        return 0
    k = [c for c in cles if not any(i - .02 < c[0] < i + .34 for i in instants)]
    for i in instants: v = valeur(i); k += [(i, {"rz": v}), (i + .06, {"rz": v + angle}), (i + .14, {"rz": v - angle*.25}), (i + .3, {"rz": v})]
    return sorted(k, key=lambda c: c[0])
def souffle(duree, periode, force): n = round(duree/periode); return [(duree*i/(2*n), {"sy": 1 + (force if i % 2 else 0)}) for i in range(2*n + 1)]
def suit(cles, retard, part):
    """Ce qui traîne derrière : mêmes clés, plus tard et moins fort (ou plus)."""
    fin = cles[-1][0]
    return [(0, {k: v*part for k, v in cles[0][1].items()})] + [(t + retard, {k: v*part for k, v in c.items()}) for t, c in cles[1:-1] if t + retard < fin - .05] + [(fin, {k: v*part for k, v in cles[-1][1].items()})]

# ---------- Cou ----------
def machoire(x, ligne):
    """Hauteur de la mâchoire à cet endroit."""
    for (a, u), (b, v) in zip(ligne, ligne[1:]):
        if x <= b: return u + (v - u)*max(0, (x - a)/(b - a))
    return ligne[-1][1]
def peau(corps, x0, x1, ligne, gorge):
    """Corps, cou et tête d'une seule peau : la tête suit son os entier, le cou se partage, la gorge s'étire sous la mâchoire."""
    def f(x, y):
        t = (rampe(x, x0, x1) if x0 is not None else 1)*rampe(y - machoire(x, ligne), gorge, 3)
        return {**{k: w*(1-t) for k, w in corps(x, y).items()}, "tete": t}
    return f

# ---------- Le renard à l'affût (Le Sentier du Renard) ----------
D = 12
def q_affut(x, y):
    a, b, c = rampe(x, 660, 590), rampe(x, 470, 400), rampe(x, 325, 255); return {"arriere": 1-a, "queue1": a*(1-b), "queue2": a*b*(1-c), "queue3": a*b*c}
def c_affut(x, y):
    h = rampe(y, 418, 330); a = rampe(x, 1010, 660)*h; return {"arriere": a, "souffle": (1-a)*h*rampe(x, 1180, 1090), "sol": 1 - a - (1-a)*h*rampe(x, 1180, 1090)}
regard = [(0, {}), (2.7, {}), (3.05, {"rz": -3, "x": 7, "y": -5}), (5.5, {"rz": -3.4, "x": 9, "y": -6}), (5.75, {"rz": 4.5, "x": -8, "y": 5}), (6, {"rz": 3.6, "x": -6, "y": 4}), (8.1, {"rz": 3.6, "x": -6, "y": 4}), (8.5, {"rz": 1, "x": -9, "y": 2}), (10.2, {"rz": 1, "x": -9, "y": 2}), (10.9, {}), (D, {})]
perso("affut", (1631, 433),
    {"sol": (None, 815, 430, 0), "souffle": ("sol", 900, 430, 0), "arriere": ("sol", 760, 430, 0), "queue1": ("arriere", 604, 112, 0), "queue2": ("queue1", 436, 236, 0), "queue3": ("queue2", 290, 312, 0),
     "tete": ("sol", 1152, 214, 0), "oreille1": ("tete", 1346, 148, 0), "oreille2": ("tete", 1430, 108, 0), "oeil": ("tete", 1466, 180, 0)},
    [piece("queue", [(655, 34), (668, 80), (600, 190), (560, 235), (505, 262), (425, 352), (285, 442), (100, 442), (-14, 354), (-14, 326), (110, 283), (222, 203)], q_affut, grain=30),
     piece("oreille2", [(1396, 84), (1404, 114), (1440, 130), (1466, 126), (1482, 4), (1458, 2)], "oreille2"),
     piece("oreille1", [(1280, 118), (1296, 106), (1356, -10), (1376, -10), (1412, 120), (1412, 142), (1340, 178)], "oreille1"),
     piece("corps", [(640, 42), (765, 6), (1118, 118), (1292, 104), (1300, 124), (1337, 164), (1402, 130), (1403, 98), (1500, 108), (1646, 232), (1646, 264), (1592, 306), (1436, 300), (1262, 352), (1505, 384), (1505, 447), (490, 447), (490, 294), (583, 273), (560, 215), (572, 172), (602, 100)],
         peau(c_affut, 1120, 1275, [(1120, 290), (1195, 284), (1277, 248), (1345, 290), (1440, 294), (1640, 306)], 62), grain=24),
     piece("paupiere", [(1426, 187), (1478, 179), (1504, 223), (1468, 222)], "oeil", texte=(1452, 170))],
    D, {"souffle": souffle(D, 2.4, .012), "tete": regard,
        "arriere": [(0, {}), (2.9, {})] + [(3.1 + .17*i, {"x": (6 + i*.4)*(1 if i % 2 else -1), "y": min(7, 2 + i*.6)}) for i in range(12)] + [(5.15, {"y": 8}), (5.6, {"y": 8}), (6.3, {}), (D, {})],
        "queue1": [(0, {"rz": -2}), (1.6, {"rz": -5}), (3, {"rz": -2}), (5.2, {"rz": -3}), (5.7, {"rz": -9}), (7.2, {"rz": -3}), (9, {"rz": -7}), (10.6, {"rz": -3}), (D, {"rz": -2})],
        "queue2": [(0, {"rz": -1}), (1.8, {"rz": -5}), (3, {"rz": -1})] + [(3.2 + .17*i, {"rz": 3.5*(1 if i % 2 else -1) - 2}) for i in range(12)] + [(5.4, {"rz": 0}), (5.9, {"rz": -10}), (7.5, {"rz": 0}), (9.3, {"rz": -6}), (10.9, {"rz": 0}), (D, {"rz": -1})],
        "queue3": [(0, {"rz": 0}), (2, {"rz": -7}), (3.1, {"rz": 0})] + [(3.3 + .17*i, {"rz": 8*(1 if i % 2 else -1) - 2}) for i in range(12)] + [(5.6, {"rz": 2}), (6.1, {"rz": -12}), (7.8, {"rz": 3}), (9.6, {"rz": -8}), (11.1, {"rz": 2}), (D, {"rz": 0})],
        "oreille1": fremit([(0, {}), (2.7, {}), (3, {"rz": -7}), (5.6, {"rz": -7}), (5.8, {"rz": 9}), (8.2, {"rz": 9}), (8.7, {}), (D, {})], 1.3, 9.6),
        "oreille2": fremit([(0, {}), (2.75, {}), (3.05, {"rz": -6}), (5.62, {"rz": -6}), (5.85, {"rz": 8}), (8.25, {"rz": 8}), (8.75, {}), (D, {})], 1.36, 7.3, angle=11),
        "oeil": cligne(D, 2.1, 6.35, 6.7, 10.5)})

# ---------- La poule au nid : des mouvements secs, puis immobile ----------
def sec(*tenues, vite=.1):
    k = [(0, tenues[0][1])]
    for (a, u), (b, v) in zip(tenues, tenues[1:]): k += [(b, u), (b + vite, v)]
    return k + [(D, tenues[0][1])]
perso("poule", (542, 454),
    {"base": (None, 270, 452, 0), "corps": ("base", 270, 452, 0), "queue": ("corps", 440, 262, 0), "aile": ("corps", 204, 248, 0), "cou": ("corps", 118, 268, 0), "oeil": ("cou", 71, 74, 0)},
    [piece("queue", [(350, 206), (478, 66), (500, 88), (536, 102), (552, 180), (550, 202), (532, 264), (484, 318), (424, 290), (424, 262)], "queue"),
     piece("corps", [(-6, 172), (60, 172), (214, 172), (222, 193), (362, 196), (440, 262), (470, 262), (484, 308), (472, 402), (410, 462), (92, 462), (-6, 424)], "corps", dessous=True),
     piece("aile", [(134, 278), (218, 199), (421, 270), (386, 304), (419, 321), (404, 327), (310, 326), (375, 355), (368, 359), (265, 374), (188, 350)], "aile"),
     piece("cou", [(-10, 92), (20, 60), (25, -8), (160, -8), (166, 90), (220, 199), (174, 186), (174, 240), (134, 219), (121, 264), (90, 241), (67, 288), (50, 251), (23, 288), (10, 266), (30, 200), (18, 168)], "cou"),
     piece("paupiere", [(71 + 10.5*math.cos(a*math.pi/6), 84.5 + 10.5*math.sin(a*math.pi/6)) for a in range(12)], "oeil", texte=(94, 82))],
    D, {"base": [(0, {}), (5.75, {}), (5.85, {"y": 9}), (6, {}), (6.12, {"y": 6}), (6.26, {}), (D, {})],
        "corps": souffle(5.4, 1.35, .014)[:-1] + [(5.7, {"sy": 1.0}), (5.82, {"sy": 1.06, "sx": .98}), (6, {"sy": .95, "sx": 1.02}), (6.14, {"sy": 1.04}), (6.3, {"sy": .97, "sx": 1.01}), (6.6, {})] + [(6.6 + t, v) for t, v in souffle(5.4, 1.35, .014)[1:]],
        "cou": sec((0, {}), (.8, {"rz": 4, "x": -3}), (1.7, {"rz": -5, "y": 2}), (2.6, {"rz": -1}), (3.4, {"rz": 8, "x": -5, "y": -2}), (4.4, {"rz": 5, "x": -6, "y": 1}), (5.72, {"rz": -4, "y": 10}), (6.5, {"rz": 2, "y": 4}), (7.7, {"rz": 7, "x": -3}), (8.8, {"rz": -6, "x": 3}), (9.9, {"rz": 3}), (11.1, {})),
        "aile": [(0, {}), (5.74, {})] + [(5.82 + .09*i, {"rz": -20 if i % 2 == 0 else 5, "y": 5 if i % 2 == 0 else 0}) for i in range(8)] + [(6.7, {}), (8.8, {}), (8.95, {"rz": -5}), (9.2, {}), (D, {})],
        "queue": [(0, {}), (.85, {"rz": 3}), (1.8, {}), (5.72, {}), (5.85, {"rz": 12}), (6.3, {"rz": 8}), (7.2, {}), (8.9, {"rz": 5}), (9.6, {}), (D, {})],
        "oeil": cligne(D, .85, 2.62, 4.42, 7.72, 9.92)})

# ---------- L'enquêteur et sa lanterne ----------
D = 10
def q_enq(x, y):
    a, b, c = rampe(x, 398, 350), rampe(x, 268, 222), rampe(x, 186, 146); return {"corps": 1-a, "queue1": a*(1-b), "queue2": a*b*(1-c), "queue3": a*b*c}
tete = [(0, {}), (1.1, {}), (1.6, {"rz": -5, "y": -5}), (1.95, {"rz": -6.4, "y": -7}), (2.15, {"rz": -5, "y": -4}), (2.4, {"rz": -6.4, "y": -7}), (2.6, {"rz": -5, "y": -4}), (2.85, {"rz": -6.2, "y": -7}), (3.5, {"rz": -5, "y": -5}), (3.95, {"rz": 5.5, "x": -4, "y": 5}), (4.2, {"rz": 4.4, "x": -3, "y": 4}), (6.6, {"rz": 4.4, "x": -3, "y": 4}), (7.1, {"rz": .5, "x": 3}), (8.8, {"rz": .5, "x": 3}), (9.4, {}), (D, {})]
queue = [(0, {"rz": 0}), (1.7, {"rz": -5}), (3.4, {"rz": 1}), (4.1, {"rz": -9}), (5.4, {"rz": -3}), (6.8, {"rz": -8}), (8.4, {"rz": -1}), (D, {"rz": 0})]
perso("enquetes", (1000, 520),
    {"sol": (None, 500, 518, 0), "corps": ("sol", 480, 518, 0), "queue1": ("corps", 366, 188, 0), "queue2": ("queue1", 246, 284, 0), "queue3": ("queue2", 160, 352, 0),
     "tete": ("corps", 672, 200, 0), "oreille2": ("tete", 950, 94, 0), "oeil": ("tete", 862, 177, 0), "lanterne": ("tete", 936, 284, 0)},
    [piece("queue", [(398, 124), (414, 150), (354, 222), (344, 290), (330, 302), (262, 372), (188, 434), (90, 457), (-10, 410), (-10, 386), (130, 268), (375, 138)], q_enq, grain=26),
     piece("lanterne", [(884, 294), (980, 293), (1010, 330), (1010, 510), (868, 510), (868, 330)], "lanterne"),
     piece("oreille2", [(918, 50), (988, 24), (988, 128), (945, 130), (938, 100)], "oreille2"),
     piece("corps", [(390, 124), (640, 126), (680, 124), (702, 131), (742, 133), (812, 129), (852, 152), (905, 166), (942, 172), (946, 214), (988, 264), (962, 291), (890, 293), (846, 268), (762, 336), (741, 346), (734, 386), (726, 400), (842, 488), (848, 530), (252, 530), (252, 490), (283, 380), (320, 350), (326, 275), (333, 214), (378, 146)],
         peau(lambda x, y: {"corps": rampe(y, 500, 380), "sol": 1 - rampe(y, 500, 380)}, 640, 752, [(640, 272), (700, 270), (765, 249), (840, 266), (900, 288), (1000, 294)], 78), grain=20),
     piece("chapeau", [(672, 108), (676, 94), (722, 86), (735, 2), (750, 2), (780, 42), (806, 20), (804, -6), (902, -6), (902, 25), (929, 60), (948, 102), (953, 120), (1004, 160), (1000, 178), (941, 174), (900, 169), (850, 156), (812, 134), (742, 136), (700, 134), (682, 124)], "tete"),
     piece("paupiere", [(833, 176), (878, 181), (890, 217), (855, 205)], "oeil", texte=(815, 195))],
    D, {"corps": souffle(D, 2.5, .009), "tete": tete, "queue1": queue, "queue2": suit(queue, .16, 1.1), "queue3": suit(queue, .32, 1.5),
        "oreille2": fremit([(0, {}), (D, {})], 4.7, 5.1, 8.2, angle=12), "oeil": cligne(D, .7, 4.05, 6.75, 9.3), "lanterne": "pendule"})

# ---------- Le peintre : la queue-pinceau et ses gouttes ----------
def q_ren(x, y):
    base = rampe(x, 548, 572) if y > 430 else 1; b = rampe((y - 410) - .555*(x - 645), 24, -24); c = rampe((y - 264) - .177*(x - 650), 16, -12)
    return {"corps": 1-base, "queue1": base*(1-b), "queue2": base*b*(1-c), "queue3": base*b*c}
trait = [(0, {"rz": 0}), (1.3, {"rz": -2.4}), (2.8, {"rz": 1}), (4.4, {"rz": -2}), (5.4, {"rz": 2.4}), (6.1, {"rz": -5}), (6.7, {"rz": 1.6}), (7.3, {"rz": -4.4}), (8.1, {"rz": .4}), (9.2, {"rz": -1.4}), (D, {"rz": 0})]
CHUTES = (1.9, 4.9, 8.5)
perso("renarts", (829, 726),
    {"sol": (None, 400, 616, 0), "corps": ("sol", 400, 612, 0), "tete": ("corps", 330, 268, 0), "oreille1": ("tete", 252, 104, 0), "oreille2": ("tete", 324, 142, 0), "oeil": ("tete", 230, 167, 0),
     "queue1": ("corps", 556, 545, 0), "queue2": ("queue1", 645, 410, 0), "queue3": ("queue2", 650, 264, 0), "coulure": ("queue3", 779, 126, 0),
     "goutte": (None, 780, 191, 0), "tache": ("sol", 780, 620, 0), **{f"eclat{i}": (None, 777, 277, 0) for i in range(3)}},
    [piece("tache", [(780 + 34*math.cos(a*math.pi/8), 620 + 6.5*math.sin(a*math.pi/8)) for a in range(16)], "tache", texte=(705, 40)),
     piece("goutte", [(762, 187), (798, 187), (800, 246), (760, 246)], "goutte"),
     *[piece(f"eclat{i}", [(764, 259), (790, 259), (790, 295), (764, 295)], f"eclat{i}") for i in range(3)],
     piece("queue", [(546, 592), (556, 512), (568, 440), (552, 372), (514, 300), (500, 215), (516, 125), (588, 38), (690, -10), (838, 48), (838, 78), (802, 112), (791, 129), (765, 129), (757, 116), (742, 122), (722, 228), (734, 280), (750, 350), (734, 464), (656, 554), (560, 592)], q_ren, grain=24),
     piece("coulure", [(757, 121), (800, 116), (802, 182), (757, 182)], "coulure"),
     piece("oreille1", [(208, 116), (231, 26), (294, 98), (290, 114), (240, 118)], "oreille1"),
     piece("oreille2", [(276, 104), (385, 26), (394, 128), (357, 178), (328, 162)], "oreille2"),
     piece("corps", [(90, 206), (118, 188), (193, 118), (213, 107), (285, 95), (283, 109), (355, 168), (367, 159), (379, 200), (394, 290), (533, 404), (557, 470), (562, 508), (553, 583), (552, 627), (180, 627), (203, 575), (230, 432), (170, 366), (188, 300), (207, 256), (92, 238)],
         peau(lambda x, y: {"corps": 1}, None, None, [(90, 262), (205, 256), (215, 261), (291, 273), (341, 284), (400, 292)], 74), grain=22),
     piece("paupiere", [(201, 201), (222, 165), (263, 178), (236, 200)], "oeil", texte=(275, 205)),
     piece("palette", [(-6, 594), (165, 594), (180, 626), (312, 636), (312, 732), (-6, 732)], "sol")],
    D, {"corps": souffle(D, 2.5, .008), "queue1": trait, "queue2": suit(trait, .12, 1.3), "queue3": suit(trait, .24, 1.7),
        "tete": [(0, {}), (.9, {}), (1.4, {"rz": 5, "x": -3}), (2.7, {"rz": 5, "x": -3}), (3.2, {"rz": -4.6, "x": 5, "y": 3}), (4.8, {"rz": -4.6, "x": 5, "y": 3}), (5.3, {"rz": 2}), (5.55, {"rz": 5}), (5.85, {"rz": 1}), (7.4, {"rz": 1}), (7.9, {"rz": -2.6, "x": 3}), (9.1, {"rz": -2.6, "x": 3}), (9.7, {}), (D, {})],
        "oreille1": fremit([(0, {}), (D, {})], 2.2, 6.4, angle=-12), "oreille2": fremit([(0, {}), (D, {})], 3.9, 8.3, angle=11), "oeil": cligne(D, 1.1, 3.05, 5.45, 5.75, 8.9), "goutte": "chute"})

# ---------- L'astronaute regarde les étoiles ----------
D = 12
q = [(0, {"rz": 0}), (1.6, {"rz": -4}), (3.2, {"rz": 0}), (3.45, {"rz": -8}), (3.7, {"rz": 0}), (3.95, {"rz": -8}), (4.25, {"rz": 0}), (6.4, {"rz": -5}), (8.2, {"rz": -1}), (10, {"rz": -6}), (D, {"rz": 0})]
vers = [(0, {}), (.9, {}), (1.35, {"rz": 1.8, "x": -6}), (3, {"rz": 1.8, "x": -6}), (3.45, {}), (4.9, {}), (5.35, {"rz": -1.8, "x": 6}), (6.9, {"rz": -1.8, "x": 6}), (7.5, {"rz": -.6, "x": 2, "y": 6}), (9.9, {"rz": .6, "x": -2, "y": 6}), (10.6, {}), (D, {})]
BORD = anneau(448, 237, (211, 198), (232, 240))
perso("astronaute", (697, 888),
    {"sol": (None, 430, 886, 0), "corps": ("sol", 430, 886, 0), "queue1": ("corps", 214, 800, 0), "queue2": ("queue1", 112, 762, 0), "casque": ("corps", 448, 440, 0), "tete": ("casque", 450, 396, 0), "oeil_g": ("tete", 384, 279, 0), "oeil_d": ("tete", 512, 279, 0)},
    [piece("queue", [(226, 704), (234, 850), (292, 898), (-10, 898), (-10, 588), (60, 588), (140, 670)], lambda x, y: {"corps": 1 - rampe(x, 222, 188), "queue1": rampe(x, 222, 188)*(1 - rampe(x, 150, 96)), "queue2": rampe(x, 222, 188)*rampe(x, 150, 96)}, grain=26),
     piece("corps", [(200, 650), (230, 592), (226, 440), (278, 398), (300, 412), (590, 410), (614, 520), (622, 600), (648, 700), (628, 880), (628, 898), (275, 898), (208, 848), (203, 712)], "corps"),
     piece("casque", [(194, 180), (224, 120), (330, 8), (448, -8), (570, 8), (682, 120), (704, 180), (704, 288), (668, 302), (622, 386), (586, 419), (500, 446), (448, 450), (395, 446), (305, 419), (270, 386), (225, 302), (194, 288)], "casque", dessous=True),
     piece("tete", [(300, 83), (408, 176), (492, 176), (600, 83), (587, 252), (650, 318), (600, 343), (522, 385), (478, 421), (420, 421), (378, 385), (300, 343), (249, 318), (315, 252)], "tete"),
     piece("paupiere_g", [(354, 275), (404, 287), (418, 327), (374, 313)], "oeil_g", texte=(343, 304)), piece("paupiere_d", [(542, 275), (491, 287), (479, 327), (522, 313)], "oeil_d", texte=(553, 304)),
     # Le bord du casque passe devant : la tête reste derrière la vitre, même penchée.
     piece("bord", BORD[0], "casque", dessous=True, faces=BORD[1]),
     piece("reflet1", [(491, 65), (554, 73), (569, 100), (547, 116)], "casque"), piece("reflet2", [(249, 170), (284, 138), (302, 164), (257, 240)], "casque")],
    D, {"corps": souffle(D, 3, .006), "tete": vers, "casque": suit(vers, .1, .22), "queue1": q, "queue2": suit(q, .12, 1.5), "oeil_g": cligne(D, 1.15, 3.3, 5.1, 7.3, 10.4), "oeil_d": cligne(D, 1.15, 3.3, 5.1, 7.3, 10.4)})

# ---------- Le dormeur, devant le panneau au calendrier, hors période ----------
def c_dort(x, y):
    a, b, c = rampe(x, 962, 1040), rampe(x, 1110, 1180), rampe(x, 1215, 1285); p = rampe(x, 92, 52); t = (1-p)*rampe(x, 450, 330)*rampe(y, 288, 222)
    s = (1-p)*(1-t)*rampe(x, 400, 540)*rampe(y, 294, 190); k = 1 - a
    return {"queue1": a*(1-b), "queue2": a*b*(1-c), "queue3": a*b*c, "patte": k*p, "tete": k*t, "souffle": k*s, "sol": k*(1-p)*(1-t) - k*s}
# Un souffle lent : il monte, redescend plus longuement, puis attend. Le troisième est un soupir.
SOUFFLES = [(0, .030), (4, .030), (8, .052)]
lent = [c for t, f in SOUFFLES for c in ((t, {"sy": 1}), (t + 1.5, {"sy": 1 + f}), (t + 3.4, {"sy": 1}))] + [(D, {"sy": 1})]
pose = [c for t, f in SOUFFLES for c in ((t, {}), (t + 1.7, {"y": 60*f, "rz": -16*f}), (t + 3.5, {}))] + [(D, {})]
leve = [(0, {}), (4.5, {}), (5.1, {"rz": 5}), (5.5, {"rz": 4}), (5.9, {}), (6.05, {"rz": 1}), (6.2, {}), (10, {}), (10.5, {"rz": 2.4}), (11.1, {}), (D, {})]
perso("dormeur", (1400, 312),
    {"sol": (None, 700, 300, 0), "souffle": ("sol", 690, 298, 0), "tete": ("sol", 420, 262, 0), "patte": ("sol", 104, 292, 0), "oreille1": ("tete", 338, 122, 0), "oreille2": ("tete", 258, 84, 0),
     "queue1": ("sol", 985, 262, 0), "queue2": ("queue1", 1145, 268, 0), "queue3": ("queue2", 1250, 272, 0)},
    [piece("oreille2", [(203, 112), (226, 58), (252, 4), (268, 0), (284, 10), (308, 62), (292, 100), (240, 112)], "oreille2"),
     piece("oreille1", [(262, 120), (303, 66), (370, 6), (393, 6), (399, 70), (394, 112), (380, 150), (312, 160)], "oreille1"),
     piece("corps", [(0, 312), (0, 270), (60, 248), (84, 232), (152, 186), (162, 140), (214, 92), (303, 66), (275, 107), (308, 131), (370, 126), (386, 102), (396, 67), (500, 38), (595, 56), (750, 34), (898, 54), (958, 106), (1085, 158), (1250, 152), (1352, 202), (1400, 285), (1400, 312)], c_dort, grain=22)],
    D, {"souffle": lent, "tete": pose, "queue1": leve, "queue2": suit(leve, .1, 1.7), "queue3": suit(leve, .2, 3),
        "patte": [(0, {}), (7.1, {})] + [(7.2 + .11*i, {"rz": -7 if i % 2 == 0 else -1}) for i in range(6)] + [(7.95, {}), (D, {})],
        "oreille1": fremit([(0, {}), (D, {})], 2.7, 3.05, 9.7, angle=12), "oreille2": fremit([(0, {}), (D, {})], 3.1, 7.3, angle=-9)})

# ---------- Montage ----------
def maillage(arm, nom, p, taille, image, etages):
    """Une pièce : la coupe, remplie de triangles, avec le dessin pour texture."""
    # Une coupe qui dépasse du dessin étirerait son bord, ou lirait l'autre étage de la texture.
    # « relief » : la profondeur de chaque point ; ses coins de facettes deviennent des points du maillage. « zone » : où la peau plie.
    haut, zone = p.get("relief") or (lambda x, y: 0), p.get("zone") or (lambda x, y: True)
    L, H = taille; c = [Vector((min(L - 1, max(1, x)), min(H - 1, max(1, y)))) for x, y in p["contour"]]
    # Un long bord se plie lui aussi : il reçoit des points, sinon il resterait droit quand la pièce bouge.
    if p["grain"] and not p["faces"]: c = [u.lerp(w, i/n) for u, w in zip(c, c[1:] + c[:1]) for n in [max(1, round((w - u).length/(1.6*p["grain"])))] for i in range(n)]
    pts = list(c)
    pts += [Vector(q) for q in getattr(haut, "points", ()) if not p["uni"] and dedans(*q, c) and min((v - Vector(q)).length for v in c) > 6]; coins = list(pts)
    if p["grain"]:
        g = p["grain"]; xs, ys = [v.x for v in c], [v.y for v in c]; y = min(ys) + g/2
        while y < max(ys):
            x = min(xs) + g/2
            while x < max(xs):
                if dedans(x, y, c) and zone(x, y) and min((v - Vector((x, y))).length for v in coins) > g*.45: pts.append(Vector((x, y)))
                x += g
            y += g
    n = len(c); v, f = (c, p["faces"]) if p["faces"] else (lambda s: (s[0], s[2]))(delaunay_2d_cdt(pts, [(i, (i+1) % n) for i in range(n)], [], 1, 1e-4))
    me = bpy.data.meshes.new(f"{nom} {p['nom']}"); me.from_pydata([r.monde(a.x, a.y, haut(a.x, a.y)) for a in v], [], [list(t) for t in f])
    ob = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(ob); ob.parent = arm; ob.modifiers.new("Squelette", "ARMATURE").object = arm
    ob.location.y = -.001*len([o for o in arm.children]); uv = me.uv_layers.new(name="dessin")
    for boucle in me.loops:
        a = p["uni"] or v[boucle.vertex_index]; x, y = a[0]/L, a[1]/H; uv.data[boucle.index].uv = (x, 1 - (y + (1 if p["dessous"] else 0))/etages)
    ma = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    if not ma.get("pret"):
        ma["pret"] = True; ma.use_nodes = True; t = ma.node_tree; t.nodes.clear(); im = t.nodes.new("ShaderNodeTexImage"); im.image = image
        e, tr, mx, s = (t.nodes.new(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader", "ShaderNodeOutputMaterial"))
        t.links.new(im.outputs[0], e.inputs[0]); t.links.new(im.outputs[1], mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(e.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], s.inputs[0])
    me.materials.append(ma); noms = [b.name for b in arm.data.bones]; poids = []
    for i, a in enumerate(v):
        w = p["os"](a.x, a.y) if callable(p["os"]) else {p["os"]: 1}; w = {k: x for k, x in w.items() if x > .002}; s = sum(w.values()); w = {k: x/s for k, x in w.items()}
        for k, x in w.items(): (ob.vertex_groups.get(k) or ob.vertex_groups.new(name=k)).add([i], x, "REPLACE")
        # Arrondis sans perte : un total de 0,999 déplacerait le point.
        q_ = [round(x, 3) for x in w.values()]; q_[0] = round(1 - sum(q_[1:]), 3); poids.append([z for k, x in zip(w, q_) for z in (noms.index(k), x)])
    u = p["uni"]; decale = H if p["dessous"] else 0
    return {"nom": p["nom"], "points": [z for a in v for z in (round(a.x, 1), round(a.y, 1))], "faces": [i for t in f for i in t], "poids": poids, **({"z": [round(haut(a.x, a.y), 1) for a in v]} if p.get("relief") else {}), **({"uni": list(u)} if u else {}), **({"decale": decale} if decale else {})}
def dedans(x, y, c):
    k = False
    for a, b in zip(c, c[1:] + c[:1]):
        if (a.y > y) != (b.y > y) and x < (b.x - a.x)*(y - a.y)/(b.y - a.y) + a.x: k = not k
    return k

def cles_os(arm, os_, suite, lineaire=False):
    """Clés calculées image par image, ajoutées à l'action en cours."""
    pb = arm.pose.bones[os_]
    for t, v in suite:
        pb.rotation_euler = (0, 0, math.radians(v.get("rz", 0))); pb.location = (v.get("x", 0)/1000, v.get("y", 0)/1000, 0); pb.scale = (v.get("sx", 1), v.get("sy", 1), 1)
        for canal in ("rotation_euler", "location", "scale"): pb.keyframe_insert(canal, frame=round(t*IPS, 2))
    pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
def point(arm, os_, x, y, t):
    """Où se trouve, à l'instant t, le point (x, y) du dessin porté par cet os."""
    i = t*IPS; bpy.context.scene.frame_set(int(i), subframe=i % 1); b = arm.data.bones[os_]
    v = arm.pose.bones[os_].matrix @ b.matrix_local.inverted() @ Vector(r.monde(x, y, 0)); return v.x*1000, -v.z*1000

def pendule(arm, duree):
    """La lanterne pend : elle reste verticale, en retard sur la tête, et se balance quand le renard bouge."""
    pas = 1/IPS; n = round(duree*IPS); X = [point(arm, "lanterne", 936, 284, i*pas) for i in range(n)]; T = []
    for i in range(n):
        m = arm.pose.bones["tete"]; bpy.context.scene.frame_set(i); T.append((m.matrix @ arm.data.bones["tete"].matrix_local.inverted()).to_euler("XYZ").y)
    a = w = 0; A = []
    for i in range(3*n):      # deux tours pour rien : la boucle retombe sur elle-même
        j = i % n; acc = (X[(j+1) % n][0] - 2*X[j][0] + X[j-1][0])/pas/pas
        for _ in range(4): w += (-19*math.sin(a) - 1.15*w - acc/210)*pas/4; a += w*pas/4
        if i >= 2*n: A.append(a)
    # Rotation de Blender autour de Y : sens inverse de rz ; on retire celle de la tête pour rester vertical.
    return [(i*pas, {"rz": math.degrees(A[i % n]) + math.degrees(T[i % n])}) for i in range(0, n + 1)]
def gouttes(arm, duree):
    """Chaque goutte se forme derrière le bout de la coulure, là où est la queue, s'en détache, tombe et s'écrase au sol."""
    rien = {"sx": 0, "sy": 0}; G, C, S = [], [(0, {})], [(0, {"sx": .62, "sy": .8})]; E = [[], [], []]; g, sol, bas = 4300, 620, 246
    for t0 in CHUTES:
        x, y = point(arm, "coulure", 779, 172, t0); x -= 780; haut = y - 44      # la goutte dépasse à peine de la coulure
        C += [(t0 - .75, {}), (t0 - .04, {"sy": 1.42, "sx": .9}), (t0 + .06, {"sy": .84, "sx": 1.06}), (t0 + .2, {"sy": 1.06}), (t0 + .38, {})]
        lieu = lambda h: {"x": x, "y": 191 - h}          # h : hauteur du haut de la goutte
        G += [(t0 - .1, {**lieu(haut), **rien}), (t0 - .06, {**lieu(haut), "sx": .7, "sy": .8})]; T = math.sqrt(2*(sol - (bas - 191) - haut)/g); n = int(T*IPS)
        for k in range(n + 1): u = k/IPS; G.append((t0 + u, {**lieu(haut + g*u*u/2), "sx": .84, "sy": 1.02 + .22*u/T}))
        t1 = t0 + (n + 1)/IPS
        for k, (sx, sy) in enumerate(((1.7, .3), (2, .14), (0, 0))): G.append((t1 + k/IPS, {**lieu(sol - 55*sy), "sx": sx, "sy": sy}))
        for i, (vx, vy) in enumerate(((-150, 430), (95, 520), (210, 330))):
            m = int(2*vy/3000*IPS); la = lambda u: {"x": x + 3 + vx*u, "y": 277 - sol + 12 + vy*u - 1500*u*u}
            E[i] += [(t1 - 1/IPS, {**la(0), **rien})] + [(t1 + k/IPS, {**la(k/IPS), "sx": .42*(1 - .5*k/m), "sy": .42*(1 - .5*k/m)}) for k in range(m + 1)] + [(t1 + (m + 1)/IPS, {**la(m/IPS), **rien})]
        S += [(t1 - .02, S[-1][1]), (t1 + .06, {"x": x*.5, "sx": 1.12, "sy": 1.25}), (t1 + .3, {"x": x*.4}), (t1 + 1.6, {"x": 0, "sx": .7, "sy": .85})]
    # Invisible entre deux chutes : elle change de place sans que cela se voie, juste avant la suivante.
    def cache(k):
        d = [(0, {**k[-1][1], **rien})]
        for (a, u), (b, v) in zip(k, k[1:] + [(duree + 1, k[0][1])]):
            d.append((a, u))
            if u.get("sx") == 0 and b - a > .1: d += [(a + .02, {**v, **rien}), (min(b - .02, duree), {**v, **rien})]
        return [c for c in d if c[0] <= duree]
    return {"goutte": cache(G), "coulure": C + [(duree, {})], "tache": S + [(duree, {"sx": .62, "sy": .8})], **{f"eclat{i}": cache(e) for i, e in enumerate(E)}}

if __name__ == "__main__":
    r.neuf(); sc = bpy.context.scene
    for i, (nom, p) in enumerate(P.items()):
        cles = {k: v for k, v in p["cles"].items() if not isinstance(v, str)}
        arm, _ = r.monter(nom, p["os"], [], [dict(nom="boucle", duree=p["duree"], voie="scene", poids=1, cles=cles)])
        action = bpy.data.actions[f"{nom} boucle"]; arm.animation_data.action = action
        if not arm.animation_data.action_slot and action.slots: arm.animation_data.action_slot = action.slots[0]
        if p["cles"].get("lanterne") == "pendule": cles_os(arm, "lanterne", pendule(arm, p["duree"]))
        if p["cles"].get("goutte") == "chute":
            for os_, suite in gouttes(arm, p["duree"]).items(): cles_os(arm, os_, suite)
        # Les gouttes ne glissent pas d'une place à l'autre : clés droites.
        for couche in action.layers:
            for bande in couche.strips:
                for sac in bande.channelbags:
                    for courbe in sac.fcurves:
                        if any(k in courbe.data_path for k in ("goutte", "eclat", "lanterne")):
                            for cle in courbe.keyframe_points: cle.interpolation = "LINEAR"
        image = bpy.data.images.load(os.path.join(BUREAU, "textures", f"{nom}.png"), check_existing=True)
        pieces = [maillage(arm, nom, q_, p["taille"], image, p["etages"]) for q_ in p["pieces"]]
        d = r.donnees(arm); d.pop("formes")
        r.ecrire(os.path.join(SORTIE, f"{nom}.json"), {"taille": list(p["taille"]), "texture": f"{'texture' if p['etages'] > 1 else 'renard'}-{nom}.webp", "hauteurTexture": p["taille"][1]*p["etages"], **d, "pieces": pieces})
        arm.location = ((i % 3)*1.8, 0, -(i // 3)*1.1)
    sc.frame_start, sc.frame_end = 0, 12*IPS; sc.camera.data.ortho_scale = 6; sc.camera.location = (2.6, -6, -1)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BUREAU, "renards_activites.blend"))

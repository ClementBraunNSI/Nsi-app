"""Les renards des niveaux, posés dans le paysage des pages de niveau : un modèle en relief par dessin de l'illustrateur.

Le dessin est la texture ; chaque coin de facette a une profondeur, si bien que la tête tourne vraiment. Corps, cou et
tête sont d'une seule peau ; oreilles, queue et pattes levées sont des pièces glissées dessous ou dessus. Le renard de
Première est celui de l'accueil (renard_accueil.py) : il n'est pas refait ici.

  blender --background --python scripts/blender/renards_niveaux.py [-- 1 3]
Lit renard-blender/textures/niveau-N.png (textures_niveaux.py). Écrit renard-blender/renards_niveaux.blend, à ouvrir pour
retoucher une animation, et public/images/cours/renards/niveau-N.json, lu par components/home/renard/marionnette.ts.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt, intersect_point_tri_2d, barycentric_transform
import renards_activites as a
from renards_activites import r, perso, piece, cligne, fremit, souffle, suit, rampe, IPS, P
P.clear()
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images/cours/renards")

def relief(points, cadre):
    """Profondeur en tout point : plane sur chaque triangle tendu entre les coins des facettes, nulle au bord du dessin."""
    L, H = cadre; pts = [*points, *((x, y, 0) for x in (-90, L + 90) for y in (-90, H + 90))]
    v, _, f, origine, *_ = delaunay_2d_cdt([Vector(p[:2]) for p in pts], [], [], 0, 1e-4); z = [pts[o[0]][2] if o else 0 for o in origine]
    def lit(x, y):
        q = Vector((x, y))
        for i, j, k in f:
            if intersect_point_tri_2d(q, v[i], v[j], v[k]): return barycentric_transform(q.to_3d(), *(v[n].to_3d() for n in (i, j, k)), *(Vector((0, 0, z[n])) for n in (i, j, k))).z
        return 0
    lit.points = [p[:2] for p in points]; return lit
def oeil(coins, fil, pivot, orange, noir, z):
    """La paupière tombe devant l'œil ; son bord sombre dessine l'œil fermé."""
    return [piece("paupiere", coins, "oeil", texte=orange) | {"relief": z}, piece("cil", fil, "oeil", texte=noir) | {"relief": z}]
def le_long(x0, y0, x1, y1):
    """Distance parcourue depuis (x0, y0) vers (x1, y1)."""
    d = math.hypot(x1 - x0, y1 - y0); return lambda x, y: ((x - x0)*(x1 - x0) + (y - y0)*(y1 - y0))/d
def queue(axe, racine, *plis):
    """Une queue en trois segments : elle plie sur une longueur, jamais d'un coup."""
    def f(x, y):
        s = axe(x, y); p = [rampe(s, *k) for k in plis]; return {racine: 1 - p[0], "queue1": p[0]*(1 - p[1]), "queue2": p[0]*p[1]*(1 - p[2]), "queue3": p[0]*p[1]*p[2]}
    return f
def balance(duree, *temps):
    k = [(0, {}), *((t, {"rz": v}) for t, v in temps), (duree, {})]
    return {"queue1": k, "queue2": suit(k, .22, 1.25), "queue3": suit(k, .46, 1.7)}

# ---------- Seconde et IAI : assis de profil ----------
D = 15; T = (1100, 893)
Z = relief([(582, 50, 42), (603, 180, 30), (650, 223, 40), (660, 232, 36), (757, 110, 52), (800, 101, 16), (862, 97, 0), (914, 114, 0), (944, 127, 0), (1020, 250, 0), (1073, 273, 0), (1099, 273, 0), (1077, 311, 0), (1062, 330, 0), (1040, 352, 0), (942, 377, 0),
    (850, 170, 52), (980, 253, 42), (1055, 285, 20), (1055, 297, 20), (783, 307, 86), (718, 427, 70), (805, 408, 60), (925, 378, 24), (935, 349, 30), (837, 258, 72), (886, 231, 62), (928, 268, 58), (880, 271, 68), (920, 302, 58), (706, 236, 62),
    (665, 437, 4), (795, 450, 30), (950, 412, 0), (780, 560, 12), (967, 504, 0), (485, 600, 0), (600, 700, 0)], T)
assise = lambda x, y: {"corps": rampe(y, 760, 600), "sol": 1 - rampe(y, 760, 600)}
regard = [(0, {}), (1.3, {}), (1.75, {"rz": -5, "x": 5}), (2.2, {"rz": -4.4, "x": 5}), (4.1, {"rz": -4.4, "x": 5}), (4.5, {"rz": -1.5, "ry": -4}), (4.95, {"rz": 2.5, "ry": -19}), (7.2, {"rz": 2.5, "ry": -19}), (7.35, {"rz": -2, "ry": -19}), (8.7, {"rz": -2.4, "ry": -19}),
    (9.3, {"rz": 1}), (10.6, {"rz": 1}), (11.1, {"rz": 7, "x": -4}), (12.9, {"rz": 6.4, "x": -4}), (13.6, {}), (D, {})]
perso("niveau-1", T,
    {"sol": (None, 700, 892, 0), "corps": ("sol", 700, 892, 0), "tete": ("corps", 790, 415, 0), "oreille1": ("tete", 708, 182, 48), "oreille2": ("tete", 868, 112, -10), "oeil": ("tete", 883, 225, 64),
     "queue1": ("sol", 472, 882, 0), "queue2": ("queue1", 345, 690, 0), "queue3": ("queue2", 215, 530, 0)},
    [piece("queue", [(-6, 346), (188, 354), (342, 438), (404, 580), (436, 700), (472, 835), (480, 893), (440, 889), (244, 802), (150, 630), (96, 498), (50, 402)], queue(le_long(477, 892, 0, 350), "sol", (0, 70), (210, 330), (430, 540)), grain=26),
     piece("oreille2", [(796, 106), (902, -3), (912, -3), (918, 118), (905, 138), (850, 132)], "oreille2") | {"relief": lambda x, y: -22 + .14*y},
     piece("corps", [(757, 108), (800, 98), (864, 94), (916, 112), (946, 125), (1022, 248), (1073, 270), (1100, 270), (1100, 280), (1079, 312), (1064, 332), (1041, 355), (944, 379), (952, 412), (970, 504), (945, 620), (907, 655), (890, 846), (916, 847), (942, 893),
        (470, 893), (470, 836), (447, 712), (460, 650), (483, 600), (663, 437), (659, 232)], a.peau(assise, None, None, [(560, 300), (662, 300), (718, 425), (805, 408), (925, 378), (1045, 352), (1110, 340)], 130), grain=26) | {"relief": Z, "zone": lambda x, y: y > 250 and y > a.machoire(x, [(560, 250), (662, 280), (718, 432), (805, 414), (925, 384), (1045, 360)])},
     piece("oreille1", [(578, 46), (759, 107), (774, 140), (708, 242), (659, 236), (647, 227), (599, 183)], "oreille1") | {"relief": Z},
     *oeil([(830, 258), (886, 225), (936, 269), (881, 279)], [(834, 259), (880, 272), (931, 267), (932, 273), (880, 280), (831, 264)], None, (820, 230), (660, 150), lambda x, y: Z(x, y) + 2)],
    D, {"corps": souffle(D, 3, .009), "tete": regard, "oeil": cligne(D, 1.45, 4.7, 6.3, 6.6, 9.05, 11.05, 13.3),
        "oreille1": fremit([(0, {}), (1.35, {}), (1.8, {"rz": -6}), (4.2, {"rz": -6}), (4.8, {"rz": 5}), (8.8, {"rz": 5}), (9.4, {}), (D, {})], 3.1, 10, 12.2, angle=12),
        "oreille2": fremit([(0, {}), (1.4, {}), (1.85, {"rz": -5}), (4.25, {"rz": -5}), (4.9, {"rz": 4}), (8.85, {"rz": 4}), (9.5, {}), (D, {})], 3.16, 7.9, angle=9),
        **balance(D, (1.6, -3.4), (3.6, 1.6), (5.4, -4.6), (7.4, .8), (8.2, -5.4), (9, 1), (9.8, -4.6), (11.6, 1), (13.4, -2))})

# ---------- Terminale : en marche, arrêté un instant, une patte en l'air ----------
D = 14; T = (1300, 674)
def tete_de_profil(dx, dy):
    """Les renards qui marchent et qui bondissent ont la même tête, à quelques pixels près."""
    return [(x + dx, y + dy, z) for x, y, z in [(1106, 83, 8), (1167, 94, 0), (1227, 167, 0), (1299, 204, 0), (1292, 226, 0), (1262, 246, 0), (1157, 254, 10), (1220, 175, 24), (1280, 205, 11), (1280, 212, 12), (1097, 189, 54), (1018, 245, 44), (1073, 261, 38), (1168, 235, 22), (1045, 142, 42), (1087, 105, 38), (1165, 131, 26), (1162, 176, 42), (1002, 118, 20)]]
Z3 = relief([*tete_de_profil(0, 0), (893, 234, 0), (1006, 352, 14), (1138, 285, 0), (1040, 300, 22), (1080, 384, 0), (880, 410, 10), (557, 241, 0)], T)
cou3 = lambda x, y: rampe((x - 893)*.7193 - (y - 235)*.6947, 2, 86)
def c_marche(x, y):
    p = rampe(y, 430, 505)*rampe(x - 918 - (y - 482)*.2, -10, 10) if x > 860 else 0; b = rampe(y, 515, 580); c = rampe(y, 610, 430); t = cou3(x, y)
    return {"patte1": p*(1-b), "patte2": p*b, "tete": (1-p)*t, "corps": (1-p)*(1-t)*c, "sol": (1-p)*(1-t)*(1-c)}
regard = [(0, {}), (1.2, {}), (1.8, {"rz": -7, "x": 6, "y": -8}), (2.1, {"rz": -8.4, "x": 7, "y": -10}), (2.35, {"rz": -6.8, "x": 6, "y": -8}), (2.6, {"rz": -8.4, "x": 7, "y": -10}), (2.9, {"rz": -7, "x": 6, "y": -8}), (4.6, {"rz": -6.4, "x": 6, "y": -8}),
    (5.2, {"rz": 1, "ry": -3}), (5.7, {"rz": 3, "ry": -18}), (8, {"rz": 3, "ry": -18}), (8.5, {"rz": 0}), (9.8, {}), (10.3, {"rz": 6, "x": -5, "y": 4}), (12.2, {"rz": 5.4, "x": -5, "y": 4}), (12.9, {}), (D, {})]
perso("niveau-3", T,
    {"sol": (None, 700, 673, 0), "corps": ("sol", 700, 673, 0), "tete": ("corps", 985, 235, 0), "oreille1": ("tete", 1048, 112, 42), "oreille2": ("tete", 1098, 76, -12), "oeil": ("tete", 1165, 150, 40), "patte1": ("corps", 985, 430, 0), "patte2": ("patte1", 1008, 545, 0),
     "queue1": ("corps", 545, 262, 0), "queue2": ("queue1", 339, 362, 0), "queue3": ("queue2", 187, 440, 0)},
    [piece("queue", [(580, 236), (557, 238), (192, 385), (145, 440), (92, 484), (40, 515), (-6, 530), (-6, 541), (60, 576), (127, 594), (257, 581), (330, 537), (402, 470), (494, 376), (522, 330), (562, 262)], queue(le_long(548, 260, 0, 535), "corps", (10, 90), (170, 290), (340, 460)), grain=26),
     piece("oreille2", [(1062, 56), (1093, -4), (1128, 88), (1112, 100), (1075, 84)], "oreille2") | {"relief": lambda x, y: -14},
     piece("corps", [(557, 238), (893, 231), (1001, 117), (1045, 142), (1087, 105), (1106, 81), (1168, 91), (1229, 165), (1300, 201), (1300, 208), (1294, 228), (1263, 249), (1160, 257), (1141, 286), (1083, 386), (1016, 442), (1038, 522), (1088, 640), (1133, 640), (1158, 674),
        (362, 674), (366, 622), (418, 494), (482, 466), (487, 372), (498, 318), (540, 262)], c_marche, grain=26) | {"relief": Z3, "zone": lambda x, y: x < 1040 and cou3(x, y) < .98 or y > 300},
     piece("oreille1", [(1003, 0), (1020, 3), (1108, 82), (1100, 120), (1048, 154), (996, 121)], "oreille1") | {"relief": Z3},
     *oeil([(1127, 170), (1167, 149), (1198, 188), (1160, 189)], [(1130, 171), (1162, 182), (1193, 181), (1194, 187), (1161, 188), (1127, 176)], None, (1110, 170), (1012, 100), lambda x, y: Z3(x, y) + 2)],
    D, {"corps": [(t, {**v, **({"x": x} if x else {})}) for (t, v), x in zip(souffle(D, 2.8, .012), (0, 0, 4, 5, 3, 0, -3, -2, 0, 0, 0))], "tete": regard, "oeil": cligne(D, 1.4, 5.45, 7, 8.3, 10.15, 12.7),
        # Il avance une patte, tâte deux fois, puis la repose.
        "patte1": [(0, {}), (1.5, {}), (2, {"rz": 14}), (4.4, {"rz": 13}), (4.95, {}), (D, {})],
        "patte2": [(0, {}), (1.5, {}), (2.05, {"rz": 17}), (2.3, {"rz": 4}), (2.55, {"rz": 17}), (2.8, {"rz": 5}), (3.1, {"rz": 14}), (4.4, {"rz": 12}), (4.8, {"rz": -5}), (5, {}), (D, {})],
        "oreille1": fremit([(0, {}), (1.3, {}), (1.7, {"rz": -6}), (4.7, {"rz": -6}), (5.4, {"rz": 5}), (8.1, {"rz": 5}), (8.6, {}), (D, {})], 3.9, 9.2, 11.3, angle=11),
        "oreille2": fremit([(0, {}), (1.35, {}), (1.75, {"rz": -5}), (4.75, {"rz": -5}), (5.5, {"rz": 4}), (8.15, {"rz": 4}), (8.7, {}), (D, {})], 3.96, 6.5, angle=9),
        **balance(D, (1.7, 4.5), (3.4, -2), (5.2, 4), (7, -1.5), (8.8, 5), (10.6, -2), (12.4, 3))})

# ---------- BTS SIO : dressé, il bondit sur place ----------
D = 12; T = (1300, 826)
Z4 = relief([*tete_de_profil(-6, 9)[:-2], (1157, 181, 42), (985, 132, 20), (868, 226, 0), (990, 340, 14), (1120, 300, 0), (1012, 316, 22), (1035, 400, 0), (620, 350, 8), (900, 350, 12), (508, 353, 0)], T)
cou4 = lambda x, y: rampe((x - 868)*.683 - (y - 226)*.731, 0, 74)
def c_bond(x, y): t = cou4(x, y); c = rampe(y, 780, 640); return {"tete": t, "corps": (1-t)*c, "pieds": (1-t)*(1-c)}
def bond(t0, h, vol):
    """Ramassé, détente, vol en cloche, réception amortie."""
    n = 6; return {"pieds": [(t0 - .5, {}), (t0, {})] + [(t0 + vol*i/n, {"y": 4*h*(i/n)*(1 - i/n)}) for i in range(1, n)] + [(t0 + vol, {})],
        "corps": [(t0 - .75, {}), (t0 - .22, {"rz": -5.5, "y": -14, "sy": .965}), (t0 - .08, {"rz": -5.5, "y": -15, "sy": .96}), (t0 + .08, {"rz": 5, "y": 8, "sy": 1.03}), (t0 + vol*.55, {"rz": 1.5}), (t0 + vol, {"rz": -3}), (t0 + vol + .12, {"rz": -5, "y": -15, "sy": .96}), (t0 + vol + .42, {"rz": 1.4, "y": 2, "sy": 1.006}), (t0 + vol + .8, {})],
        "tete": [(t0 - .75, {}), (t0 - .2, {"rz": 3}), (t0 + .12, {"rz": -5}), (t0 + vol*.6, {"rz": 4}), (t0 + vol + .14, {"rz": -5}), (t0 + vol + .5, {"rz": 2}), (t0 + vol + .85, {})],
        "queue1": [(t0 - .6, {}), (t0 - .15, {"rz": -4}), (t0 + .14, {"rz": 9}), (t0 + vol*.65, {"rz": -8}), (t0 + vol + .16, {"rz": -3}), (t0 + vol + .5, {"rz": 5}), (t0 + vol + 1, {})]}
B = [bond(2.6, 52, .42), bond(8.2, 74, .5), bond(9.35, 40, .38)]
def suite(os_, *autres):
    k = sorted([*autres, *(c for b in B for c in b[os_])], key=lambda c: c[0]); k = [c for i, c in enumerate(k) if i == 0 or c[0] - k[i-1][0] > .02]; return [(0, {}), *(c for c in k if .03 < c[0] < D - .03), (D, {})]
q4 = suite("queue1", (1, {"rz": 3}), (4.6, {"rz": 4}), (5.8, {"rz": -2}), (6.9, {"rz": 3}), (11.2, {"rz": 2}))
patte = suite("pieds"); patte = [(0, {}), (.9, {"rz": 5}), (1.7, {"rz": -2}), (2.38, {"rz": -14}), (2.75, {"rz": 22}), (3.05, {"rz": -8}), (3.5, {}), (4.6, {}), (4.9, {"rz": 12}), (5.2, {"rz": -3}), (5.5, {"rz": 12}), (5.9, {}), (7.3, {}), (7.98, {"rz": -14}), (8.35, {"rz": 24}), (8.72, {"rz": -8}), (9.2, {"rz": -12}), (9.5, {"rz": 18}), (9.76, {"rz": -8}), (10.3, {}), (D, {})]
perso("niveau-4", T,
    {"pieds": (None, 380, 825, 0), "corps": ("pieds", 440, 690, 0), "tete": ("corps", 960, 240, 0), "oreille1": ("tete", 1030, 118, 40), "oreille2": ("tete", 1085, 80, -12), "oeil": ("tete", 1158, 153, 40), "patte1": ("corps", 946, 478, 0), "patte2": ("patte1", 1012, 516, 0), "patte3": ("corps", 1005, 428, 0), "patte4": ("patte3", 1126, 446, 0),
     "queue1": ("corps", 500, 366, 0), "queue2": ("queue1", 307, 508, 0), "queue3": ("queue2", 170, 609, 0)},
    [piece("queue", [(530, 344), (506, 351), (164, 533), (108, 608), (52, 670), (-6, 724), (-6, 736), (60, 749), (133, 758), (262, 718), (342, 660), (424, 568), (472, 486), (496, 430), (534, 380)], queue(le_long(503, 358, 0, 728), "corps", (10, 90), (180, 300), (350, 470)), grain=26),
     piece("patte arriere", [(990, 440), (1024, 392), (1056, 401), (1146, 423), (1207, 505), (1197, 570), (1154, 540), (1154, 510), (1108, 462), (1030, 462), (985, 462)], lambda x, y: {"patte3": 1 - rampe(x + .5*y, 1290, 1370), "patte4": rampe(x + .5*y, 1290, 1370)}, grain=24),
     piece("patte avant", [(975, 440), (1046, 500), (1018, 612), (955, 640), (958, 592), (980, 570), (980, 528), (916, 506), (900, 480)], lambda x, y: {"patte1": 1 - rampe(y, 505, 545), "patte2": rampe(y, 505, 545)}, grain=24),
     piece("oreille2", [(1040, 57), (1051, -4), (1060, -4), (1124, 92), (1106, 104), (1070, 88)], "oreille2") | {"relief": lambda x, y: -14},
     piece("corps", [(508, 350), (868, 223), (984, 131), (1030, 148), (1078, 102), (1089, 80), (1163, 91), (1222, 170), (1300, 210), (1300, 216), (1294, 234), (1266, 257), (1160, 263), (1123, 302), (1038, 402), (962, 458), (924, 506), (842, 483), (709, 510), (642, 631), (502, 690), (470, 795), (432, 826), (314, 826), (302, 790), (377, 612), (436, 588), (466, 480), (472, 420), (500, 360)], c_bond, grain=26) | {"relief": Z4, "zone": lambda x, y: cou4(x, y) < .98},
     piece("oreille1", [(966, 6), (984, 6), (1091, 81), (1084, 118), (1033, 160), (978, 135)], "oreille1") | {"relief": Z4},
     *oeil([(1119, 175), (1160, 152), (1195, 193), (1155, 194)], [(1122, 176), (1156, 187), (1190, 187), (1191, 193), (1155, 194), (1119, 181)], None, (1096, 160), (990, 110), lambda x, y: Z4(x, y) + 2)],
    D, {"pieds": suite("pieds"), "corps": suite("corps", (1, {"sy": 1.008}), (4.6, {"sy": 1.01}), (5.9, {}), (6.8, {"sy": 1.01}), (11.1, {"sy": 1.008})),
        "tete": suite("tete", (4.35, {}), (4.8, {"rz": 2, "ry": -17}), (6.7, {"rz": 2, "ry": -17}), (7.2, {}), (11, {"rz": 1.5})), "queue1": q4, "queue2": suit(q4, .12, 1.4), "queue3": suit(q4, .24, 1.8),
        "patte1": patte, "patte2": suit(patte, .08, -.8), "patte3": suit(patte, .1, .8), "patte4": suit(patte, .18, -.7), "oeil": cligne(D, 1.6, 3.15, 4.6, 6.1, 7.1, 10.2),
        "oreille1": fremit([(0, {}), (D, {})], 1.9, 5.6, 11.2, angle=11), "oreille2": fremit([(0, {}), (D, {})], 5.66, 7.4, angle=9)})

# ---------- Collège : deux renards endormis ----------
D = 15; T = (1400, 493)
bosse = lambda x, a, b, c, d: rampe(x, a, b)*rampe(x, d, c)
def c_dort(x, y):
    q = rampe(y, 345, 285)*rampe(x + (y - 180)*.4, 268, 236); q3 = rampe(y, 225, 150); haut = rampe(y, 452, 330)
    tg, td = (1-q)*bosse(x, 330, 440, 660, 742)*rampe(y, 470, 380), (1-q)*bosse(x, 660, 742, 960, 1075)*rampe(y, 470, 380); og = tg*rampe(y, 214, 168)*rampe(x, 575, 545); od = td*rampe(y, 196, 150)*rampe(x, 812, 842)
    sg, sd = (1-q)*(1-tg-td)*rampe(x, 720, 640)*haut, (1-q)*(1-tg-td)*bosse(x, 700, 760, 1290, 1390)*haut
    w = {"queue2": q*(1-q3), "queue3": q*q3, "tete_g": tg - og, "tete_d": td - od, "oreille_g": og, "oreille_d": od, "souffle_g": sg, "souffle_d": sd}; w["sol"] = max(0, 1 - sum(w.values())); return w
def respire(retard, f):
    """Lent : il monte, redescend plus longuement, puis attend."""
    k = [c for t in (0, 5, 10) for c in ((t + retard, {"sy": 1}), (t + retard + 1.8, {"sy": 1 + f}), (t + retard + 4, {"sy": 1}))]; return [(0, {"sy": 1}), *k, (D, {"sy": 1})]
def suit_souffle(retard, h, *plus):
    k = [c for t in (0, 5, 10) for c in ((t + retard, {}), (t + retard + 2, {"y": h, "rz": h*.12}), (t + retard + 4.2, {}))]; k = [c for c in k if not any(p[0] - .5 < c[0] < p[0] + .5 for p in plus)]; return [(0, {}), *sorted([*k, *plus], key=lambda c: c[0]), (D, {})]
perso("niveau-0", T,
    {"sol": (None, 700, 492, 0), "souffle_g": ("sol", 330, 490, 0), "souffle_d": ("sol", 1100, 490, 0), "tete_g": ("sol", 545, 470, 0), "tete_d": ("sol", 862, 462, 0), "oreille_g": ("tete_g", 480, 212, 0), "oreille_d": ("tete_d", 915, 178, 0), "queue2": ("sol", 130, 325, 0), "queue3": ("queue2", 165, 200, 0)},
    [piece("renards", [(1, 492), (1, 1), (240, 1), (240, 215), (300, 222), (412, 228), (418, 60), (452, 50), (560, 160), (606, 163), (640, 186), (766, 162), (790, 156), (822, 144), (905, 26), (922, 24), (972, 188), (1066, 234), (1180, 230), (1270, 290), (1350, 295), (1399, 350), (1399, 492)], c_dort, grain=26)],
    D, {"souffle_g": respire(.1, .035), "souffle_d": respire(.9, .038), "tete_g": suit_souffle(.3, 5, (6.6, {"x": 0}), (7.3, {"x": 9, "y": 4, "rz": -1.6}), (8.6, {"x": 8, "y": 2, "rz": -1.4})), "tete_d": suit_souffle(1, 5, (7.4, {"x": 6, "y": 2, "rz": -1}), (8.7, {"x": 5, "rz": -.8})),
        "oreille_g": fremit([(0, {}), (D, {})], 3.4, 3.8, 11.6, angle=9), "oreille_d": fremit([(0, {}), (D, {})], 7.7, 12.9, angle=-9),
        "queue2": [(0, {}), (2.2, {"rz": -3}), (4.8, {"rz": 1}), (7.6, {"rz": -4}), (10.4, {"rz": 1}), (12.8, {"rz": -2}), (D, {})], "queue3": [(0, {}), (2.7, {"rz": -8}), (5.3, {"rz": 3}), (8.1, {"rz": -10}), (8.6, {"rz": -2}), (9.1, {"rz": -8}), (10.9, {"rz": 3}), (13.2, {"rz": -5}), (D, {})]})

if __name__ == "__main__":
    choix = [f"niveau-{n}" for n in sys.argv[sys.argv.index("--") + 1:]] if "--" in sys.argv else list(P)
    r.neuf(); sc = bpy.context.scene; os.makedirs(SORTIE, exist_ok=True)
    for i, nom in enumerate(choix):
        p = P[nom]; arm, _ = r.monter(nom, p["os"], [], [dict(nom="boucle", duree=p["duree"], voie="scene", poids=1, cles=p["cles"])])
        action = bpy.data.actions[f"{nom} boucle"]; arm.animation_data.action = action
        if not arm.animation_data.action_slot and action.slots: arm.animation_data.action_slot = action.slots[0]
        image = bpy.data.images.load(os.path.join(a.BUREAU, "textures", f"{nom}.png"), check_existing=True)
        pieces = [a.maillage(arm, nom, q, p["taille"], image, 1) for q in p["pieces"]]; d = r.donnees(arm); d.pop("formes")
        r.ecrire(os.path.join(SORTIE, f"{nom}.json"), {"taille": list(p["taille"]), "texture": f"{nom}.webp", "hauteurTexture": p["taille"][1], **d, "pieces": pieces})
        arm.location = ((i % 2)*1.7, 0, -(i // 2)*1.2)
    sc.frame_start, sc.frame_end = 0, 15*IPS; sc.camera.data.ortho_scale = 4; sc.camera.location = (1.3, -6, -1)
    if "--" not in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(a.BUREAU, "renards_niveaux.blend"))

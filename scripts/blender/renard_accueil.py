"""Le renard assis de l'accueil en « fausse 2D » : les aplats de fox_2.png, un léger relief et un squelette.

De face, le dessin est exactement celui du site ; quand la tête tourne, le museau, les joues et les oreilles se décalent
comme en volume. Chaque geste est une action Blender, exportée pour le lecteur components/home/renard/pantin.ts.

  blender --background --python scripts/blender/renard_accueil.py                    construit le .blend, puis exporte
  blender --background <renard_accueil.blend> --python scripts/blender/renard_accueil.py -- export
                                                                                      exporte un .blend retouché à la main
Pour ajouter un geste dans Blender : dupliquer une action, garder ses propriétés (voie, poids, miroir), commencer et finir au repos.
"""
import json, math, os, re, sys
import bpy

ICI = os.path.dirname(os.path.abspath(__file__))
JSON = os.path.join(ICI, "../../public/images/accueil/renard-anime.json")
BLEND = os.path.join(os.path.expanduser("~"), "Desktop", "renard-blender", "renard_accueil.blend")
IPS = 24
O, OL, OD, R, RC, K, CR, G = "#E4742B", "#EE973B", "#D5612D", "#B4432B", "#C24F2E", "#281E1E", "#F9F6E3", "#DAD6CA"
ROUGE, ROUGE_F, BLEU, BLEU_F, BLEU_C = "#dc2626", "#b91c1c", "#3b82f6", "#1d4ed8", "#bfe3f5"

# ---------- Dessin ----------
def points(trace):
    """Tracé en polygone ; les courbes deviennent de petits segments."""
    if trace[0] != "M": return [tuple(map(float, p.split(","))) for p in trace.split()]
    pts = []
    for lettre, nombres in re.findall(r"([MLCQZ])([^MLCQZ]*)", trace):
        n = list(map(float, nombres.split()))
        c = list(zip(n[::2], n[1::2]))
        if lettre in "ML": pts += c
        elif c:
            q = [pts[-1]] + c; d = len(q) - 1
            pts += [tuple(sum(math.comb(d, k) * (1-t)**(d-k) * t**k * q[k][a] for k in range(d+1)) for a in (0, 1)) for t in (i/8 for i in range(1, 9))]
    return pts[:-1] if math.dist(pts[0], pts[-1]) < .5 else pts

def decoupe(pts, pas):
    """Ajoute des points sur les longs bords, pour que le corps et la queue plient en souplesse."""
    sortie = []
    for a, b in zip(pts, pts[1:] + pts[:1]):
        n = max(1, round(math.dist(a, b) / pas)); sortie += [(a[0] + (b[0]-a[0])*i/n, a[1] + (b[1]-a[1])*i/n) for i in range(n)]
    return sortie

# Tête en volume : sommets de la moitié gauche (x, y, avancée), l'autre moitié est son reflet. De face, les facettes
# recomposent les aplats du dessin ; elles s'éclairent selon leur orientation et se cachent les unes les autres.
S = {
    "haut": (1051, 437, 20), "coin": (983, 437, 0), "tempe": (848, 560, -80), "joue": (735, 662, -82), "front": (985, 530, 72), "sourcil": (912, 598, 58),
    "masque": (862, 634, 12), "oeil_bas": (938, 643, 74), "oeil_nez": (995, 660, 135), "oeil_haut": (968, 613, 112), "oeil_coin": (984, 630, 124),
    "arete_1": (1051, 560, 112), "arete_2": (1051, 660, 180), "arete_3": (1051, 760, 262), "museau_1": (1028, 766, 246), "museau_2": (980, 700, 138), "museau_3": (1000, 745, 200), "museau_4": (1023, 772, 242),
    "levre": (1051, 797, 242), "menton": (1023, 812, 214), "machoire": (880, 737.5, 28), "pomme": (842, 684, 66), "touffe": (800, 696, -14),
    # Derrière : jamais visible de face, il ferme le crâne.
    "nuque_haut": (995, 458, -165), "nuque_cote": (945, 570, -200), "nuque_bas": (965, 690, -170),
}
FACETTES = [   # nom, couleur à gauche, couleur à droite, sommets ; « -1 » : facette tournée vers l'arrière au repos
    ("front_centre", OL, O, "coin haut arete_1 front"), ("tempe", OL, O, "coin front sourcil tempe"), ("pommette", OL, O, "tempe sourcil masque joue"), ("arcade", OL, O, "front arete_1 oeil_haut sourcil"),
    ("arete_haut", OL, O, "arete_1 arete_2 oeil_nez oeil_coin oeil_haut"), ("arete_bas", OL, O, "arete_2 arete_3 museau_1 oeil_nez"),
    ("masque_haut", RC, RC, "masque sourcil oeil_bas"), ("masque_milieu", RC, RC, "masque oeil_bas museau_2"), ("masque_bas", RC, RC, "oeil_bas oeil_nez museau_1 museau_2"),
    ("joue_haut", CR, CR, "joue masque pomme"), ("joue_bord", CR, CR, "joue pomme touffe"), ("joue_dessous", CR, CR, "touffe pomme machoire"), ("joue_avant", CR, CR, "masque museau_2 pomme"), ("joue_milieu", CR, CR, "pomme museau_2 machoire"),
    ("joue_bas", CR, CR, "machoire museau_2 museau_3 menton"), ("babine", CR, CR, "museau_3 museau_4 levre menton"), ("commissure", CR, CR, "museau_2 museau_1 museau_4 museau_3"),
]
DOS = [("dos_haut", O, O, "coin nuque_haut nuque_cote tempe"), ("dos_cote", OD, OD, "tempe nuque_cote nuque_bas joue"), ("gorge", G, G, "joue nuque_bas menton")]
def place(trace, dx, dy, angle=0, taille=1):
    """Déplace, tourne (degrés, sens des aiguilles) et agrandit un tracé."""
    c, n = math.cos(math.radians(angle))*taille, math.sin(math.radians(angle))*taille
    return " ".join(f"{dx + x*c - y*n:.1f},{dy + x*n + y*c:.1f}" for x, y in points(trace))
def reflet(q): return (2102 - q[0], *q[1:])
def plan(a, b, c):
    """Avancée du plan qui passe par trois sommets."""
    (x1, y1, z1), (x2, y2, z2), (x3, y3, z3) = a, b, c; d = (y2 - y3)*(x1 - x3) + (x3 - x2)*(y1 - y3)
    def f(x, y):
        u, v = ((y2 - y3)*(x - x3) + (x3 - x2)*(y - y3))/d, ((y3 - y1)*(x - x3) + (x1 - x3)*(y - y3))/d
        return u*z1 + v*z2 + (1 - u - v)*z3, min(u, v, 1 - u - v)
    return f
def sur_la_tete(x, y):
    """Avancée de la peau en ce point du visage ; None hors de la tête."""
    q = (x, y) if x <= 1051 else (2102 - x, y); meilleur = None
    for *_, noms in FACETTES:
        p = [S[n] for n in noms.split()]
        for a, b in zip(p[1:], p[2:]):
            z, dedans_ = plan(p[0], a, b)(*q)
            if dedans_ > -.02 and (meilleur is None or z > meilleur): meilleur = z
    return meilleur
def tete():
    """Formes de la tête : (nom, famille, couleur, points, saison, options)."""
    F = []
    for c, m in (("g", lambda q: q), ("d", reflet)):
        # Oreille : une pyramide dont la base est soudée au crâne.
        pointe, fond = (818, 292, -130), (905, 456, -170); face = plan(S["coin"], S["tempe"], pointe)
        oreille = lambda trace, recul=0: [m((x, y, face(x, y)[0] - recul)) for x, y in points(trace)]
        F += [(f"oreille_{c}_dedans", f"oreille_{c}", OD, [m(q) for q in (S["coin"], pointe, fond)], "", {"tete": -330, "facette": -1}), (f"oreille_{c}_dehors", f"oreille_{c}", "#C9552A", [m(q) for q in (S["tempe"], pointe, fond)], "", {"tete": -330, "facette": -1}),
              (f"oreille_{c}", f"oreille_{c}", O, oreille("M818 292L983 437L1010 520L890 622L848 560Q818 430 818 292Z"), "", {"tete": -300}), (f"oreille_{c}_creux", f"oreille_{c}", K, oreille("M835 337Q900 425 947 468L972 492L905 556L880 530Q852 450 835 337Z", 8), "", {"tete": -270})]
        for nom, g, d, sommets in FACETTES: F.append((f"{nom}_{c}", "tete", g if c == "g" else d, [m(S[k]) for k in sommets.split()], "", {"tete": 0, "facette": 1}))
        for nom, g, d, sommets in DOS: F.append((f"{nom}_{c}", "tete", g if c == "g" else d, [m(S[k]) for k in sommets.split()], "", {"tete": -60, "facette": -1}))
        # Œil : l'orbite est une facette de la tête, sans jour autour. En se fermant, le bord du haut rejoint celui du bas.
        orbite = [S[k] for k in ("sourcil", "oeil_haut", "oeil_coin", "oeil_nez", "oeil_bas")]; ferme = [orbite[0], (941, 635, 90), (973, 647, 118), orbite[3], orbite[4]]
        F += [(f"paupiere_{c}", "tete", OL if c == "g" else O, [m(q) for q in orbite], "", {"tete": 2, "facette": 1}), (f"oeil_{c}", "tete", K, [m(q) for q in orbite], "", {"tete": 22, "facette": 1, "paupiere": f"oeil_{c}", "ferme": [v for q in ferme for v in m(q)]})]
    F.append(("dos_dessus", "tete", O, [S["coin"], S["haut"], reflet(S["coin"]), reflet(S["nuque_haut"]), S["nuque_haut"]], "", {"tete": -60, "facette": -1}))
    F.append(("truffe", "tete", K, [(x, y, 272 - abs(x - 1051)*.9 - max(0, y - 762)*.72) for x, y in points("M1030 762L1051 758L1072 762L1080 772Q1066 790 1051 797Q1036 790 1023 772Z")], "", {"tete": 60}))
    F.append(("truffe_dessus", "tete", "#4a3a38", [(1033, 764, 264), (1051, 760, 276), (1069, 764, 264), (1051, 772, 278)], "", {"tete": 70}))
    # Gueule : fermée, elle se réduit au petit trait du dessin ; ouverte, la mâchoire claire l'entoure devant le cou.
    F.append(("mandibule", "mandibule", CR, [(958, 763, 190), (1144, 763, 190), (1092, 806, 205), (1078, 814, 205), (1024, 814, 205), (1010, 806, 205)], "", {"tete": -250, "si": "machoire"}))
    F.append(("mandibule_ombre", "mandibule", "#E6E0CC", [(1051, 763, 200), (1144, 763, 190), (1092, 806, 205), (1078, 814, 205), (1051, 814, 205)], "", {"tete": -240, "si": "machoire"}))
    F.append(("gueule", "gueule", K, [(1023, 811.5, 214), (1051, 796.5, 242), (1079, 811.5, 214), (1072, 815.5, 212), (1030, 815.5, 212)], "", {"tete": 45}))
    F.append(("langue", "langue", RC, [(1038, 812.4, 214), (1064, 812.4, 214), (1069, 813.4, 214), (1033, 813.4, 214)], "", {"tete": 50}))
    return F

# Tenues des moments de l'année : dessinées avec Higgsfield, décalquées par decalque.mjs, posées à leur place sur le renard.
DESSINS = json.load(open(os.path.join(ICI, "decalques.json"), encoding="utf-8")) if os.path.exists(os.path.join(ICI, "decalques.json")) else {}
TOQUE, TOQUE_C = "#2b2533", "#463d52"
VIOLET, VIOLET_F, JAUNE, JAUNE_F = "#7c3aed", "#5b21b6", "#fbbf24", "#f59e0b"
def tenue(dessin, saison, x0, y0, k, os_, options=lambda cx, cy, c: {}, garde=lambda cx, cy, c: True, avant=lambda x, y: avancee("coiffe", x, y), nom=None, tourne=0):
    """Dessin décalqué (carré de 400) placé en (x0, y0) à l'échelle k ; os_(x, y, cx, cy, rvb) donne les os de chaque point, en pixels du renard."""
    F, co, si = [], math.cos(math.radians(tourne)), math.sin(math.radians(tourne))
    vers = lambda x, y: (x0 + (x*co - y*si)*k, y0 + (x*si + y*co)*k)
    for i, (couleur, plat) in enumerate(DESSINS.get(dessin, [])):
        pts = [vers(x, y) for x, y in zip(plat[::2], plat[1::2])]; c = [int(couleur[n:n+2], 16) for n in (1, 3, 5)]
        cx, cy = (sum(q[a] for q in pts)/len(pts) for a in (0, 1))
        if garde(cx, cy, c): F.append((f"{nom or dessin}_{i}", [os_(x, y, cx, cy, c) for x, y in pts], couleur, [(x, y, avant(x, y) + i*.1) for x, y in pts], saison, options(cx, cy, c)))
    return F
seul = lambda nom: lambda *a: {nom: 1}
def deux(a, b, k): return {a: 1-k, b: k}
AXE = -68          # les chapeaux sont centrés sur le crâne, pas sur le front
def bords(F, x):
    """Haut et bas d'un dessin à l'abscisse x."""
    ys = [a[1] + (b[1] - a[1])*(x - a[0])/(b[0] - a[0]) for f in F for a, b in zip(f[3], f[3][1:] + f[3][:1]) if (a[0] - x)*(b[0] - x) <= 0 and a[0] != b[0]]
    return (min(ys), max(ys)) if ys else None
def ombre_portee(F, saison, epaisseur=17):
    """Ombre du chapeau sur le front : elle le colle à la tête."""
    sortie = []
    for cote, couleur in ((-1, "#C9742A"), (1, "#BE5B20")):
        haut, bas = [], []
        for i in range(11):
            x = 1051 + cote*i*11.5; b = bords(F, x)
            if not b: continue
            e = epaisseur*(1 - (i/11)**3); y = b[1]
            if sur_la_tete(x, y + e) is None: break
            haut.append((x, y - 14, (sur_la_tete(x, y - 14) or 20) + 3)); bas.append((x, y + e, sur_la_tete(x, y + e) + 3))
        if len(bas) > 2: sortie.append((f"ombre_{saison}_{cote}", "tete", couleur, haut + bas[::-1], saison, {"tete": 60, "facette": 1}))
    return sortie

# Chapeaux modélisés en grandes facettes, d'après les dessins Higgsfield : des anneaux empilés, reliés par des triangles.
def teinte(couleur, n, ecart=0):
    """Couleur d'une facette selon son orientation, comme sur le renard : jour en haut à gauche."""
    t = (-.42*n[0] - .58*n[1] + .7*n[2]) / (math.hypot(*n) or 1); k = .8 + .3*t + ecart
    return "#" + "".join(f"{max(0, min(255, round(int(couleur[a:a+2], 16)*k))):02x}" for a in (1, 3, 5))
def facette(nom, pts, couleur, dehors, saison, biais, os_, ecart=0):
    """Une facette tournée vers « dehors » (un vecteur), éclairée et classée devant ou derrière au repos."""
    u, v = (tuple(b[k] - pts[0][k] for k in range(3)) for b in (pts[1], pts[2])); n = (u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0])
    pts, os_ = list(pts), os_ if isinstance(os_, list) else [os_]*len(pts)
    if sum(a*b for a, b in zip(n, dehors)) < 0: n, pts, os_ = tuple(-a for a in n), pts[::-1], os_[::-1]
    return (nom, os_, teinte(couleur, n, ecart), [tuple(q) for q in pts], saison, {**({} if biais is None else {"tete": biais}), "facette": 2})
def anneau(x, y, rayon, cotes, z=AXE, profondeur=.92, direction=(0, -1), penche=0):
    """Anneau autour d'un axe qui va dans « direction » (à plat) ; « penche » l'incline vers l'avant."""
    nx, ny = -direction[1], direction[0]; P = []
    for i in range(cotes):
        a = 2*math.pi*(i + .5)/cotes; dz = rayon*profondeur*math.sin(a); P.append((x + rayon*math.cos(a)*nx, y + rayon*math.cos(a)*ny + penche*dz, z + dz))
    return P
def maille(nom, anneaux, couleur, saison, biais=900, os_=lambda k: {"tete": 1}, creux=False, bouchon=False, grain=.025, arriere=None):
    """Relie les anneaux. couleur(k, i) et biais(k) par bande ; creux : bourrelet, dont le dedans est au milieu de la section."""
    F, N = [], len(anneaux[0]); moyen = lambda P: tuple(sum(q[k] for q in P)/len(P) for k in range(3)); B = biais if callable(biais) else (lambda k: biais)
    for k, (A, C) in enumerate(zip(anneaux, anneaux[1:])):
        axe = moyen(A + C)
        for i in range(N):
            j = (i + 1) % N; coeur = moyen([R[n] for R in anneaux for n in (i, j)]) if creux else axe
            quad = [(A[i], k), (A[j], k), (C[j], k + 1), (C[i], k + 1)]; tri = ((0, 1, 2), (0, 2, 3)) if (i + k) % 2 else ((0, 1, 3), (1, 2, 3))
            for t, idx in enumerate(tri):
                P = [quad[q][0] for q in idx]
                if len({tuple(round(v, 1) for v in q) for q in P}) < 3: continue
                m = moyen(P); F.append(facette(f"{nom}_{k}_{i}_{t}", P, couleur(k, i), [a - b for a, b in zip(m, coeur)], saison, arriere if arriere is not None and m[2] < AXE + 14 else B(k), [os_(quad[q][1]) for q in idx], grain if t else -grain))
    if bouchon: F.append(facette(f"{nom}_bout", anneaux[-1], couleur(len(anneaux) - 1, 0), [a - b for a, b in zip(moyen(anneaux[-1]), moyen(anneaux[-2]))], saison, B(len(anneaux) - 1), [os_(len(anneaux) - 1)]*N))
    return F
def boule(nom, x, y, z, rayon, couleur, saison, biais, os_):
    R = [anneau(x, y - rayon*math.cos(a), max(.6, rayon*math.sin(a)), 8, z, 1) for a in (.02, .75, 1.35, 1.95, 2.55, 3.12)]
    return maille(nom, R, lambda k, i: couleur, saison, biais, lambda k: {os_: 1})
def chemin(points_):
    """Anneaux le long d'un trajet (x, y, z, rayon) : chacun est perpendiculaire à sa direction."""
    D = []
    for i, _ in enumerate(points_):
        a, b = points_[max(0, i - 1)], points_[min(len(points_) - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; D.append(((b[0] - a[0])/d, (b[1] - a[1])/d))
    return D
RGE, CREME, LAINE, MAUVE, ORANGE, OR, ENCRE = "#e8272b", "#fbeed8", "#2f6fe8", "#8038d8", "#f5812a", "#ffc53d", "#33344a"
def chapeau_noel():
    P = [(1051, 474, AXE, 112), (1054, 410, AXE, 101), (1062, 342, AXE, 80), (1078, 284, AXE, 56), (1110, 250, AXE - 6, 40), (1165, 250, AXE - 22, 34), (1228, 288, AXE - 45, 29), (1288, 346, AXE - 62, 23), (1338, 408, AXE - 72, 16)]
    dirs = [(0, -1), (0, -1), (.12, -.99), (.45, -.89)] + chemin(P)[4:]; R = [anneau(x, y, q, 10, z, .92, d) for (x, y, z, q), d in zip(P, dirs)]
    poids_ = lambda k: [{"tete": 1}, {"tete": 1}, {"tete": 1}, {"tete": 1}, {"tete": .75, "bonnet_1": .25}, {"tete": .15, "bonnet_1": .85}, {"bonnet_1": .5, "bonnet_2": .5}, {"bonnet_2": 1}, {"bonnet_2": 1}][k]
    revers = maille("noel_revers", [anneau(1051, y, q, 12, penche=.1) for y, q in ((424, 108), (430, 126), (456, 137), (478, 130), (486, 112))], lambda k, i: CREME, "noel", 1180, creux=True, arriere=640)
    return ombre_portee(revers, "noel") + maille("noel_cone", R, lambda k, i: RGE, "noel", lambda k: 900 if k < 5 else -880, poids_) + revers + boule("noel_pompon", 1356, 438, AXE - 76, 43, CREME, "noel", -760, "pompon_noel")
def chapeau_laine():
    revers = maille("laine_revers", [anneau(1051, y, q, 22, penche=.1) for y, q in ((423, 106), (431, 125), (478, 127), (487, 108))], lambda k, i: CREME if i % 2 else "#e2cba8", "hiver", 1180, creux=True, grain=0, arriere=640)
    return ombre_portee(revers, "hiver") + maille("laine", [anneau(1051, y, q, 12) for y, q in ((470, 108), (408, 107), (358, 92), (322, 62), (304, 22))], lambda k, i: LAINE, "hiver", 900) + revers + boule("laine_pompon", 1051, 292, AXE, 44, CREME, "hiver", 1500, "pompon_hiver")
def chapeau_sorcier():
    inc = .27; bord = maille("sorcier_bord", [anneau(1051, y, q, 14, penche=inc, profondeur=1) for y, q in ((434, 84), (438, 188), (446, 188), (451, 84))], lambda k, i: MAUVE, "halloween", 500, creux=True)
    P = [(1051, 442, 90), (1053, 374, 73), (1059, 306, 53), (1072, 244, 36), (1098, 200, 26), (1140, 186, 17), (1186, 200, 9), (1218, 222, 1.5)]
    dirs = [(0, -1), (0, -1), (.08, -.99), (.3, -.95)] + chemin(P)[4:]; R = [anneau(x, y, q, 10, AXE, 1, d, inc if k < 2 else 0) for k, ((x, y, q), d) in enumerate(zip(P, dirs))]
    poids_ = lambda k: {"tete": 1} if k < 3 else deux("tete", "pointe_sorcier", (0, .5, 1, 1, 1)[k - 3])
    ruban = maille("sorcier_ruban", [anneau(1051, y, q, 10, AXE, 1, penche=inc) for y, q in ((440, 94), (406, 86))], lambda k, i: ORANGE, "halloween", 1180, arriere=640)
    z = AXE + 94; y0 = 423 + inc*92; boucle = lambda l, h, d, c, n: (f"sorcier_boucle_{n}", "tete", c, [(1051 + a*l, y0 + b*h, z + d) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], "halloween", {"tete": 1400 + d, "facette": 1})
    return ombre_portee(bord, "halloween", 20) + bord + maille("sorcier_cone", R, lambda k, i: MAUVE, "halloween", 900, poids_) + ruban + [boucle(24, 22, 2, OR, 1), boucle(13, 11, 4, "#d9601a", 2)]
def chapeau_fete():
    d = (.16, -.987); t = [0, .16, .3, .46, .6, .76, .88, 1]; R = [anneau(1046 + 262*u*d[0], 452 + 262*u*d[1], 78*(1 - u) + 2, 10, AXE, .95, d, .08*(1 - u)) for u in t]
    cone_ = maille("fete_cone", R, lambda k, i: OR if k % 2 else "#2b72ee", "nouvel-an", 900); x, y = 1046 + 268*d[0], 452 + 276*d[1]; q = [(a*1.15, b*1.15) for a, b in ((0, -34), (10, -12), (32, -14), (16, 4), (24, 26), (0, 14), (-24, 26), (-16, 4), (-32, -14), (-10, -12))]
    # Étoile en relief : dix triangles autour d'un centre plus avancé.
    etoile = [facette(f"fete_etoile_{i}", [(x + a[0], y + a[1], AXE), (x + b[0], y + b[1], AXE), (x, y, AXE + 16)], "#ee3038", (0, 0, 1), "nouvel-an", 1500, [{"pompon_fete": 1}]*3) for i, (a, b) in enumerate(zip(q, q[1:] + q[:1]))]
    return ombre_portee(cone_, "nouvel-an") + cone_ + etoile
def chapeau_toque():
    calotte = maille("toque_calotte", [anneau(1051, y, q, 8, penche=.12) for y, q in ((474, 100), (400, 94))], lambda k, i: ENCRE, "fin-annee", 900)
    # Planche carrée, un coin vers l'avant, un peu inclinée vers nous.
    y0, l, inc, e = 392, 192, .27, 11; coin = lambda a, b, bas=0: (1051 + a*l, y0 + b*l*inc + bas, AXE + b*l); G_, D_, AV, AR = (-1, 0), (1, 0), (0, 1), (0, -1); c = coin(0, 0); une = {"tete": 1}
    planche = [facette(f"toque_dessus_{i}", [coin(*a), coin(*b), c], ENCRE, (0, -1, .2), "fin-annee", 1500, [une]*3, k) for i, (a, b, k) in enumerate(((AR, G_, .16), (G_, AV, .07), (AV, D_, .0), (D_, AR, .1)))]
    planche += [facette(f"toque_chant_{i}", [coin(*a), coin(*b), coin(*b, e), coin(*a, e)], "#20202e", (a[0] + b[0], 0, a[1] + b[1]), "fin-annee", 1490, [une]*4) for i, (a, b) in enumerate(((G_, AV), (AV, D_), (D_, AR), (AR, G_)))]
    planche.append(facette("toque_dessous", [coin(*q, e) for q in (G_, AV, D_, AR)], "#181824", (0, 1, 0), "fin-annee", 1400, [une]*4))
    xd, yd, zd = coin(.97, 0); plat = lambda n, pts, k, os_: (f"toque_{n}", os_, k, [(x, y, zd) for x, y in pts], "fin-annee", {"tete": 1700})
    or_ = [("toque_cordon", "tete", OR, [(1051, y0 - 4, AXE), (xd, yd - 4, zd), (xd, yd + 3, zd), (1051, y0 + 3, AXE)], "fin-annee", {"tete": 1690}), ("toque_bouton", "tete", "#e0a02a", [(1037, y0 - 1, AXE), (1051, y0 - 9, AXE), (1065, y0 - 1, AXE), (1051, y0 + 7, AXE)], "fin-annee", {"tete": 1700}),
           plat("fil", [(xd - 4, yd - 3), (xd + 4, yd - 3), (xd + 4, yd + 70), (xd - 4, yd + 70)], OR, "gland"), plat("gland", [(xd - 11, yd + 66), (xd + 11, yd + 66), (xd + 20, yd + 132), (xd - 20, yd + 132)], OR, "gland"), plat("gland_ombre", [(xd + 2, yd + 66), (xd + 11, yd + 66), (xd + 20, yd + 132), (xd + 2, yd + 132)], "#e0a02a", "gland")]
    return [(f"toque_{f[0]}", *f[1:]) for f in ombre_portee(calotte, "fin-annee")] + calotte + planche + or_
def echarpe(partie):
    """Un bourrelet qui fait le tour du cou, un nœud et deux pans ; le dos passe derrière la nuque, l'ombre tombe sur le poitrail."""
    F = []; corps_ = lambda q: poids("corps", q[0], q[1])
    for saison, clair, fonce, raie in (("hiver", RGE, "#b3151c", CREME), ("automne", "#2aa15a", "#12703a", OR)):
        n = 14; A = [anneau(1051, y, q, n, -30, .62, penche=.13) for y, q in ((800, 186), (812, 203), (842, 211), (870, 200))]; n_ = f"echarpe_{saison}"
        if partie == "dedans":      # l'intérieur du tour de cou, derrière la nuque
            for i in range(n):
                j = (i + 1) % n; q = [A[0][i], A[0][j], A[3][j], A[3][i]]
                if q[0][2] + q[1][2] < -20: F.append((f"{n_}_dedans_{i}", [corps_(p) for p in q], fonce, q, saison))
        elif partie == "ombre":
            bas = [(x, 858 + 26*math.sqrt(max(0, 1 - ((x - 1051)/215)**2)), 60) for x in range(872, 1231, 22)]; q = [(x, y + 16*math.sin(math.pi*(k + .6)/(len(bas) + .2)), z) for k, (x, y, z) in enumerate(bas)] + [(x, y - 16, z) for x, y, z in bas[::-1]]
            F.append((f"{n_}_ombre", [corps_(p) for p in q], "#D8D0BC", q, saison))
        else:
            tour = maille(f"{n_}_tour", A, lambda k, i: clair, saison, None, creux=True); F += [(f[0], [corps_(q) for q in f[3]], *f[2:]) for f in tour]
            def pan(nom, x0, y0, x1, y1, l0, l1, os_, couleur, raies, z):
                P = lambda t, c: (x0 + (x1 - x0)*t + c*(l0 + (l1 - l0)*t), y0 + (y1 - y0)*t - c*(l0 + (l1 - l0)*t)*.2, z + (1 - abs(c))*14); poids_ = lambda t: {**{k: w*(1 - min(1, t*3.2)) for k, w in corps_(P(t, 0)).items()}, os_: min(1, t*3.2)}
                T = [0, .2, .42, .54, .66, .78, .9]
                for a, (t0, t1) in enumerate(zip(T, T[1:])):
                    for b, (c0, c1) in enumerate(((-1, .1), (.1, 1))): F.append(facette(f"{n_}_{nom}_{a}_{b}", [P(t0, c0), P(t0, c1), P(t1, c1), P(t1, c0)], raie if a in raies else couleur, (0, 0, 1), saison, None, [poids_(t) for t in (t0, t0, t1, t1)], -.1 if b else .02))
                for a in range(4): F.append(facette(f"{n_}_{nom}_frange_{a}", [P(.9, -1 + a*.5), P(.9, -.55 + a*.5), P(1.03, -.7 + a*.5)], raie, (0, 0, 1), saison, None, [{os_: 1}]*3, -.08*(a % 2)))
            pan("pan_2", 1098, 858, 1116, 1030, 27, 31, "echarpe_2", fonce, (), 62); pan("pan_1", 1148, 858, 1196, 1086, 30, 36, "echarpe_1", clair, (2, 4), 82)
            C = [(1098, 838), (1128, 822), (1172, 826), (1188, 856), (1170, 890), (1122, 892)]; m = (1142, 856, 118)
            for a, (u, v) in enumerate(zip(C, C[1:] + C[:1])): q = [(*u, 92), (*v, 92), m]; F.append(facette(f"{n_}_noeud_{a}", q, clair, (0, 0, 1), saison, None, [corps_(p) for p in q], (.06, .1, .0, -.1, -.14, -.04)[a]))
    return F
def tenues_tete():
    """Un modèle de tête par saison : le chapeau entoure le crâne, son ombre tombe sur le front, et le geste « tenue_… » écarte les oreilles."""
    crayon = [(n, o, k, [(x, y, -112) for x, y, _ in p], sa, {"tete": -420}) for n, o, k, p, sa, _ in tenue("crayon", "rentree", 985, 205, 1.15, seul("tete"))]
    return chapeau_noel() + chapeau_laine() + chapeau_sorcier() + chapeau_fete() + chapeau_toque() + crayon
def poisson_avril():
    a = math.radians(-14); k = .74; x0, y0 = 790 - (165*math.cos(a) - 195*math.sin(a))*k, 1290 - (165*math.sin(a) + 195*math.cos(a))*k
    return tenue("poisson", "poisson-avril", x0, y0, k, seul("poisson"), avant=lambda x, y: avancee("corps", x, y), nom="poisson_dos", tourne=-14) + [("poisson_scotch", "poisson", "#efe4cf", place("-38,-86 18,-80 14,-54 -42,-60", 797, 1312, -14, 1.2), "poisson-avril")]
def lunettes():
    F = []; peau = lambda x, y, dessus: ((sur_la_tete(x, y) or -20) + dessus)
    for c, m in (("g", lambda q: q), ("d", reflet)):
        verre = [(884, 584), (1006, 588), (1000, 652), (964, 678), (912, 674), (882, 634)]; dedans_ = [(894, 594), (995, 597), (990, 647), (960, 668), (917, 664), (892, 630)]
        F += [(f"lunettes_branche_{c}", "tete", "#1d1722", [m(q) for q in ((890, 590, 60), (838, 574, -78), (838, 592, -78), (888, 612, 55))], "ete", {"tete": 24, "facette": 1}),
              (f"lunettes_monture_{c}", "tete", "#1d1722", [m((x, y, peau(x, y, 16))) for x, y in verre], "ete", {"tete": 90, "facette": 1}), (f"lunettes_verre_{c}", "tete", "#3a3048", [m((x, y, peau(x, y, 18))) for x, y in dedans_], "ete", {"tete": 96, "facette": 1}),
              (f"lunettes_reflet_{c}", "tete", "#74668f", [m((x, y, peau(x, y, 20))) for x, y in ((912, 601), (940, 599), (914, 652), (900, 632))], "ete", {"tete": 102})]
    return F + [("lunettes_pont", "tete", "#1d1722", [(x, y, peau(x, y, 16)) for x, y in ((1000, 594), (1026, 586), (1051, 584), (1076, 586), (1102, 594), (1102, 614), (1076, 604), (1051, 602), (1026, 604), (1000, 614))], "ete", {"tete": 98})]
def formes():
    """Toutes les formes, de l'arrière vers l'avant."""
    return [
    # Queue : une seule silhouette, le blanc en est le bout.
    ("queue", "queue", OD, "780,1556 560,1556 470,1546 398,1503 352,1425 335,1335 343,1242 368,1180 402,1128 420,1186 452,1226 496,1256 560,1284 670,1316 740,1347 740,1528"),
    ("queue_dessus", "queue", O, "478,1244 496,1256 560,1284 670,1316 740,1347 740,1418 670,1384 575,1352 505,1338 470,1322"),
    ("queue_ombre", "queue", R, "336,1345 352,1425 398,1503 470,1546 560,1556 780,1556 735,1515 670,1492 560,1452 474,1424 412,1384 380,1330"),
    ("queue_bout", "queue", CR, "372,1466 352,1425 335,1335 343,1242 368,1180 402,1128 420,1186 452,1226 496,1256 560,1284 548,1338 506,1420 486,1378 436,1456 414,1404"),
    ("queue_bout_ombre", "queue", G, "372,1466 352,1425 335,1335 343,1242 368,1180 402,1128 390,1205 374,1275 376,1340 392,1392 414,1404"),
    ("corps_gauche", "corps", O, "830,965 995,1133 1003,1556 780,1556 670,1497 670,1215"),
    ("ventre", "corps", R, "995,1133 1051,1188 1108,1130 1100,1556 1003,1556"),
    ("corps_droit", "corps", O, "1270,965 1225,1205 1207,1303 1105,1303 1108,1130"),
    ("cuisse_droite", "corps", R, "1225,1205 1310,1287 1350,1392 1352,1500 1330,1535 1245,1556 1160,1556 1167,1505 1207,1303"),
    ("cuisse_droite_jour", "corps", "#C24F2E", "1310,1287 1350,1392 1352,1500 1330,1535 1286,1500 1282,1392"),
    ("cuisse_gauche", "corps", R, "858,1078 898,1305 990,1312 1006,1340 1010,1556 812,1556 830,1525 873,1308 840,1233 726,1188 843,1205"),
    # Pattes arrière : elles dépassent sous les cuisses, de part et d'autre des pattes avant.
    ("pied_arriere_g", "corps", "#33272A", "664,1556 676,1522 716,1494 782,1488 842,1506 872,1556"),
    ("pied_arriere_g_jour", "corps", "#4A3A3A", "664,1556 676,1522 716,1494 782,1488 764,1520 740,1556"),
    ("pied_arriere_d", "corps", "#33272A", "1236,1556 1262,1508 1312,1490 1362,1496 1396,1524 1406,1556"),
    ("pied_arriere_d_jour", "corps", "#4A3A3A", "1330,1556 1322,1522 1312,1490 1362,1496 1396,1524 1406,1556"),
    ("ventre_derriere_patte_d", "corps", R, "1105,1303 1207,1303 1172,1480 1190,1556 1100,1556"),
    ("patte_g", "patte_g", K, "898,1305 998,1303 1003,1556 810,1556 852,1492 912,1492 933,1508", "", {"sauf": "bras_g"}),
    ("patte_d", "patte_d", K, "1105,1303 1207,1303 1167,1505 1191,1492 1252,1494 1290,1556 1100,1556", "", {"sauf": "bras_d"}),
    # La même patte, d'un seul tenant et avec son avant-bras : elle remplace l'autre dès qu'elle se lève.
    ("patte_levee_g", "leve_g", K, "912,1262 965,1262 998,1303 1000,1480 1003,1556 810,1556 852,1492 912,1492 926,1470 898,1305", "", {"si": "bras_g"}),
    ("manche_g", "bras_g", O, "862,1085 870,985 1000,1125 998,1303 898,1305", "", {"si": "bras_g", "vers": "#EA8434"}),
    ("manche_ombre_g", "bras_g", O, "966,1090 1000,1125 998,1303 966,1304", "", {"si": "bras_g", "vers": OD}),
    ("patte_levee_d", "leve_d", K, "1140,1262 1192,1262 1207,1303 1178,1470 1191,1492 1252,1494 1290,1556 1100,1556 1103,1480 1105,1303", "", {"si": "bras_d"}),
    ("manche_d", "bras_d", O, "1108,1125 1232,985 1238,1130 1207,1303 1105,1303", "", {"si": "bras_d", "vers": "#DC6A2C"}),
    ("manche_ombre_d", "bras_d", O, "1108,1125 1140,1090 1138,1303 1105,1303", "", {"si": "bras_d", "vers": "#C9552A"}),
    *echarpe("dedans"),
    # Derrière la tête : visible seulement quand elle se lève ou se penche.
    ("nuque", "corps", O, "890,742 905,680 1195,680 1215,740 1160,768 944,770"),
    ("nuque_ombre", "corps", G, "944,770 962,700 1140,700 1160,768 1080,810 1023,810"),
    ("cou_g", "corps", O, "890,742 944,770 838,942"),
    ("cou_d", "corps", O, "1215,740 1160,768 1272,958"),
    ("cou_ombre", "corps", G, "944,770 1023,810 1080,810 1160,768 1175,792 1098,832 1003,832 930,797"),
    ("poitrail", "corps", CR, "930,797 1003,832 1098,832 1175,792 1272,958 1270,965 1051,1188 830,965 838,942"),
    *echarpe("ombre"), *echarpe("dehors"), *poisson_avril(),
    # Tout ce qui porte « tete » est trié par profondeur, chapeaux compris.
    *tete(), *lunettes(), *tenues_tete(),
    ]

# Os : parent, pivot (x, y du dessin, avancée vers l'avant), souplesse éventuelle (balancement calculé par le lecteur).
OS = {
    "assise": (None, 1048, 1556, 0), "torse": ("assise", 1048, 1400, 0), "poitrail": ("torse", 1050, 1130, 0), "cou": ("poitrail", 1050, 930, 0),
    "tete": ("cou", 1051, 790, -90), "oreille_g": ("tete", 915, 505, -85), "oreille_d": ("tete", 1187, 505, -85),
    "oeil_g": ("tete", 955, 646, 95), "oeil_d": ("tete", 1147, 646, 95), "machoire": ("tete", 1051, 800, 230),
    "bras_g": ("assise", 938, 1165, 20), "patte_g": ("bras_g", 948, 1290, 20), "pied_g": ("patte_g", 935, 1478, 20), "bras_d": ("assise", 1165, 1165, 20), "patte_d": ("bras_d", 1156, 1290, 20), "pied_d": ("patte_d", 1168, 1478, 20),
    "queue_1": ("assise", 735, 1490, -80), "queue_2": ("queue_1", 675, 1470, -80), "queue_3": ("queue_2", 612, 1445, -80),
    "bonnet_1": ("tete", 1112, 252, -76, (8, .3, .5)), "bonnet_2": ("bonnet_1", 1228, 288, -112, (9, .24, .7)), "pompon_noel": ("bonnet_2", 1340, 412, -142, (12, .2, .6)),
    "pompon_hiver": ("tete", 1051, 330, -68, (15, .22, .8)), "pompon_fete": ("tete", 1088, 194, -68, (16, .2, 1)), "pointe_sorcier": ("tete", 1074, 240, -68, (10, .22, .9)), "gland": ("tete", 1237, 392, -68, (8, .16, 1.3)), "poisson": ("torse", 790, 1215, 60, (7, .14, 1.4)),
    "echarpe_1": ("poitrail", 1150, 872, 70, (8, .2, 1.1)), "echarpe_2": ("poitrail", 1102, 880, 60, (7, .25, .8)),
}

def rampe(v, a, b):
    t = min(1, max(0, (v - a) / (b - a))); return t*t*(3 - 2*t)

def avancee(famille, x, y):
    """Relief : de combien un point avance vers le spectateur. Il ne dépend que de sa place : les facettes restent jointes."""
    u = abs(x - 1051)
    if famille == "queue": return -80
    if famille.startswith(("corps", "patte", "echarpe", "poisson")): return 60 * max(0, 1 - u/235) * rampe(y, 1300, 900) + (12 if famille.startswith("echarpe") else 0)
    return 105 - 165 * min(1, u/165)**2 - .4 * max(0, 420 - y)            # bonnets : autour du crâne

def poids(famille, x, y):
    if famille in ("corps", "patte_g", "patte_d"):
        yy = y + .9 * max(0, 830 - x) + max(0, x - 1225)      # l'arrière-train reste posé
        a, b, c = rampe(yy, 1470, 1180), rampe(yy, 1200, 960), rampe(yy, 940, 800)
        w = {"torse": a*(1-b), "poitrail": a*b*(1-c), "cou": a*b*c}
        if famille == "corps": w["assise"] = 1 - a
        else: w[famille] = 1 - a
        return w
    if famille == "queue":
        # Tout plie dans la partie orange ; le bout blanc suit d'un seul bloc.
        a, b, c = rampe(x, 770, 690), rampe(x, 715, 635), rampe(x, 660, 565)
        return {"assise": 1-a, "queue_1": a*(1-b), "queue_2": a*b*(1-c), "queue_3": a*b*c}
    if famille.startswith("leve"):
        q = rampe(y, 1430, 1512); return {"patte" + famille[4:]: 1-q, "pied" + famille[4:]: q}
    if famille in ("mandibule", "gueule", "langue"):
        m = {"mandibule": 0 if y < 780 else .8 if y < 810 else 1, "gueule": .82 if y > 814 else .4 if y > 800 else 0, "langue": .79 if y > 813 else .5}[famille]
        return {"machoire": m, "tete": 1 - m}
    if famille == "tete_poitrail": return {"poitrail": 1}
    return {"tete" if famille == "coiffe" else famille: 1}

ORIGINE = [1050, 1556]        # point du dessin placé à l'origine de Blender ; (0, 0) pour les décors
def monde(x, y, avant): return ((x - ORIGINE[0]) / 1000, -avant / 1000, (ORIGINE[1] - y) / 1000)
def lineaire(h): return [((c/12.92) if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2], 16)/255 for i in (1, 3, 5))] + [1]

def monter(nom_, OS, FORMES, liste, relief=lambda f, x, y: 0, poids=lambda f, x, y: {f: 1}):
    """Monte un pantin : squelette, formes attachées à leurs os, une action par geste."""
    sc = bpy.context.scene
    arm = bpy.data.objects.new(nom_, bpy.data.armatures.new(nom_)); sc.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
    for nom, (parent, x, y, avant, *reste) in OS.items():
        b = arm.data.edit_bones.new(nom); b.head = monde(x, y, avant); b.tail = (b.head.x, b.head.y, b.head.z + .07); b.roll = 0
        if parent: b.parent = arm.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="POSE")
    for nom, o in OS.items():
        arm.pose.bones[nom].rotation_mode = "XYZ"
        if len(o) > 4: arm.pose.bones[nom]["souple"] = list(map(float, o[4]))
    bpy.ops.object.mode_set(mode="OBJECT")
    collections = {}
    for ordre, (nom, famille, couleur, trace, *reste) in enumerate(FORMES):
        saison, options = (reste + ["", {}][len(reste):])[:2]
        if isinstance(trace, str):
            pts = points(trace); pts = decoupe(pts, 24) if famille in ("corps", "queue", "patte_g", "patte_d", "leve_g", "leve_d") else pts
            pts = [(x, y, relief(famille, x, y) + ordre*.4) for x, y in pts]
        else: pts = trace
        me = bpy.data.meshes.new(nom); me.from_pydata([monde(*q) for q in pts], [], [range(len(pts))])
        ob = bpy.data.objects.new(nom, me); ob["nom"], ob["ordre"], ob["couleur"], ob["saison"] = nom, ordre, couleur, saison
        for k, v in options.items():
            if k != "ferme": ob[k] = v
        if "ferme" in options:      # œil fermé : une clé de forme, commandée par l'étirement de son os
            ob.shape_key_add(name="ouvert"); cle_ = ob.shape_key_add(name="ferme"); cle_.slider_min = -1; f_ = options["ferme"]
            for n in range(len(pts)): cle_.data[n].co = monde(*f_[n*3:n*3 + 3])
            pilote = cle_.driver_add("value").driver; pilote.type = "SCRIPTED"; v_ = pilote.variables.new(); v_.name = "s"; v_.type = "TRANSFORMS"
            v_.targets[0].id, v_.targets[0].bone_target, v_.targets[0].transform_type, v_.targets[0].transform_space = arm, options["paupiere"], "SCALE_Y", "LOCAL_SPACE"; pilote.expression = "1 - s"
        cle = f"{nom_} {saison}".strip()
        if cle not in collections: collections[cle] = bpy.data.collections.new(cle); sc.collection.children.link(collections[cle])
        collections[cle].objects.link(ob)
        ma = bpy.data.materials.get(couleur) or bpy.data.materials.new(couleur); ma.diffuse_color = lineaire(couleur); ma.use_nodes = True
        t = ma.node_tree; t.nodes.clear(); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lineaire(couleur); t.links.new(e.outputs[0], t.nodes.new("ShaderNodeOutputMaterial").inputs[0]); me.materials.append(ma)
        for i, (x, y, _) in enumerate(pts):
            for os_, w in (famille[i] if isinstance(famille, list) else poids(famille, x, y)).items():      # poids donnés point par point, ou calculés
                if w > .001: (ob.vertex_groups.get(os_) or ob.vertex_groups.new(name=os_)).add([i], w, "REPLACE")
        ob.parent = arm; ob.modifiers.new("Squelette", "ARMATURE").object = arm
    for g in liste: action(arm, **g)
    return arm, collections

def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.fps = IPS; sc.view_settings.view_transform = "Standard"
    cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.6; cam.location = (-.15, -4, .66); cam.rotation_euler = (math.pi/2, 0, 0); sc.collection.objects.link(cam); sc.camera = cam

def construire():
    neuf(); arm, collections = monter("Renard", OS, formes(), gestes(), avancee, poids)
    for k, c in collections.items(): c.hide_viewport = k not in ("Renard", "Renard noel")
    arm.animation_data.action = bpy.data.actions["repos"]
    os.makedirs(os.path.dirname(BLEND), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=BLEND)

# ---------- Gestes ----------
# Une clé : (instant en secondes, réglages). rx : hocher (+ vers le bas), ry : tourner (+ vers la droite du dessin),
# rz : pencher (+ vers la gauche), en degrés ; x, y : décalage en pixels du dessin ; sx, sy : étirement. Repos au début et à la fin.
def action(arm, nom, duree, voie, poids, cles, miroir=False):
    a = bpy.data.actions.new(nom if arm.name == "Renard" else f"{arm.name} {nom}"); a.use_fake_user = True
    a["pantin"], a["geste"] = arm.name, nom
    a["voie"], a["poids"], a["miroir"], a["duree"] = voie, float(poids), miroir, float(duree)
    arm.animation_data_create(); arm.animation_data.action = a
    for os_, suite in cles.items():
        pb = arm.pose.bones[os_]
        if suite[0][0] > 0: suite = [(0, {})] + suite
        if suite[-1][0] < duree: suite = suite + [(duree, {})]
        for t, v in suite:
            f = .72 if os_ == "tete" else 1      # la tête avance loin devant son pivot : hocher peu suffit
            pb.rotation_euler = [math.radians(v.get("rx", 0)*f), math.radians(v.get("ry", 0)), math.radians(v.get("rz", 0))]
            pb.location = (v.get("x", 0)/1000, v.get("y", 0)/1000, 0); pb.scale = (v.get("sx", 1), v.get("sy", 1), 1)
            for canal in ("rotation_euler", "location", "scale"): pb.keyframe_insert(canal, frame=round(t*IPS, 2))
        pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)

def onde(duree, tours, retard=0, n=8, **amp):
    """Balancement régulier en boucle : amplitudes par réglage (sx et sy autour de 1)."""
    N = n*tours
    return [(duree*i/N, {k: (1 if k in ("sx", "sy") else 0) + v*math.sin(2*math.pi*(i/n - retard)) for k, v in amp.items()}) for i in range(N + 1)]

def yeux(*cles, deux=True, cote="g"): return {f"oeil_{c}": [(t, {"sy": s, **r}) for t, s, *q in cles for r in [q[0] if q else {}]] for c in ("gd" if deux else cote)}
FERME = .1

# Bonnets, pompons et pans d'écharpe pendant les gestes brusques : (amplitude en degrés, retard et période en secondes).
SOUPLES = {"bonnet_1": (15, .05, .34), "bonnet_2": (20, .1, .38), "pompon_noel": (14, .14, .4), "pompon_hiver": (13, .05, .26), "pompon_fete": (15, .05, .24), "pointe_sorcier": (16, .06, .32), "gland": (32, .07, .46),
           "echarpe_1": (21, .06, .44), "echarpe_2": (16, .09, .48), "poisson": (13, .05, .4)}
def secousse(debut, n, pas):
    """Tout ce qui pend est fouetté au rythme du corps, avec un temps de retard, puis se calme en se balançant."""
    F = {}
    for os_, (amp, retard, periode) in SOUPLES.items():
        # La force centrifuge écarte les pans du corps tant qu'il tremble.
        ecart = {"echarpe_1": 13, "echarpe_2": 7, "gland": 10, "bonnet_1": 5}.get(os_, 0); cles = []
        for i in range(n):
            f = min(1, (i + 1)/3, (n - i)/2); cles.append((debut + retard + pas*i, {"rz": (amp if i % 2 == 0 else -amp)*f + ecart*f}))
        fin = cles[-1][0]; F[os_] = cles + [(fin + periode*.5, {"rz": -amp*.45}), (fin + periode, {"rz": amp*.25}), (fin + periode*1.5, {"rz": -amp*.1})]
    return F
def coup(*chocs):
    """Contrecoup après un choc : (instant, force) ; force négative dans l'autre sens."""
    F = {}
    for os_, (amp, retard, T) in SOUPLES.items():
        cles = []
        for k, (t, force) in enumerate(chocs):
            suivant = chocs[k + 1][0] if k + 1 < len(chocs) else math.inf
            cles += [(q, {"rz": v*amp*force}) for q, v in ((t, 0), (t + retard + T*.2, -1), (t + retard + T*.7, .6), (t + retard + T*1.2, -.32), (t + retard + T*1.7, .12), (t + retard + T*2.1, 0)) if q < suivant - .05]
        F[os_] = cles
    return F

def gestes():
    G = []
    def geste(nom, duree, voie, poids, miroir=False, **cles): G.append(dict(nom=nom, duree=duree, voie=voie, poids=poids, miroir=miroir, cles=cles))
    # Souffle, en boucle sous tous les autres gestes.
    geste("repos", 4, "fond", 1, torse=onde(4, 1, sy=.005), poitrail=onde(4, 1, .04, sx=.012, sy=.004), tete=onde(4, 1, .12, rx=.9), queue_2=onde(4, 1, .1, rz=1.1), queue_3=onde(4, 1, .25, rz=2.6))

    # Yeux
    geste("cligne", .3, "yeux", 5, **yeux((.1, FERME), (.15, FERME)))
    geste("cligne_deux_fois", .62, "yeux", 2, **yeux((.1, FERME), (.14, FERME), (.28, 1), (.34, 1), (.44, FERME), (.48, FERME)))
    geste("plisse_les_yeux", 1.9, "yeux", 1.2, **yeux((.25, .42), (1.4, .42)))

    # Oreilles
    geste("oreille_tressaille", .6, "oreilles", 4, True, oreille_g=[(.08, {"rz": 13}), (.18, {"rz": -3}), (.28, {"rz": 9}), (.42, {"rz": -1})])
    geste("oreilles_pivotent", 1.8, "oreilles", 2, True, oreille_g=[(.2, {"rz": 9, "ry": -26}), (1.2, {"rz": 9, "ry": -26})], oreille_d=[(.35, {"rz": 7, "ry": -18}), (1.3, {"rz": 7, "ry": -18})])
    geste("oreilles_se_dressent", 1.5, "oreilles", 2, oreille_g=[(.14, {"rz": -6, "sy": 1.07}), (1.1, {"rz": -5, "sy": 1.06})], oreille_d=[(.18, {"rz": 6, "sy": 1.07}), (1.14, {"rz": 5, "sy": 1.06})])

    # Queue : elle part de la base, le bout suit avec un peu de retard.
    geste("queue_balance", 3.2, "queue", 4, queue_1=[(.6, {"rz": -6}), (1.3, {"rz": 1}), (2.1, {"rz": -5}), (2.8, {"rz": 1})], queue_2=[(.75, {"rz": -9}), (1.45, {"rz": 3}), (2.25, {"rz": -8}), (2.9, {"rz": 2})], queue_3=[(.95, {"rz": -14}), (1.65, {"rz": 8}), (2.45, {"rz": -12}), (3, {"rz": 3})])
    geste("queue_fretille", 1.7, "queue", 2.5, queue_1=[(.15+.22*i, {"rz": -7 if i % 2 == 0 else 1}) for i in range(6)], queue_2=[(.2+.22*i, {"rz": -8 if i % 2 == 0 else 4}) for i in range(6)], queue_3=[(.27+.22*i, {"rz": -13 if i % 2 == 0 else 10}) for i in range(6)])
    geste("queue_bout_leve", 1.8, "queue", 3, queue_2=[(.4, {"rz": -7}), (.95, {"rz": -8})], queue_3=[(.45, {"rz": -26}), (.75, {"rz": -14}), (1.05, {"rz": -28}), (1.35, {"rz": -8})])

    # Tête : les yeux partent d'abord, le cou suit, les oreilles traînent.
    def regard(d, ry, rz=0, rx=0, tenue=1.4):
        f = .42
        return dict(tete=[(f, {"ry": ry*1.06, "rz": rz, "rx": rx}), (f+.14, {"ry": ry, "rz": rz, "rx": rx}), (f+tenue, {"ry": ry*.96, "rz": rz*1.2, "rx": rx})],
                    cou=[(.1, {}), (.55, {"ry": ry*.3, "rz": rz*.3, "x": ry*.35}), (f+tenue+.05, {"ry": ry*.3, "rz": rz*.3, "x": ry*.35})],
                    poitrail=[(.15, {}), (.7, {"rz": -ry*.05, "x": ry*.12}), (f+tenue+.1, {"rz": -ry*.05, "x": ry*.12})],
                    oreille_g=[(.3, {"rz": ry*.35}), (.6, {"rz": -ry*.12}), (.8, {}), (f+tenue, {})], oreille_d=[(.3, {"rz": ry*.35}), (.6, {"rz": -ry*.12}), (.8, {}), (f+tenue, {})],
                    **yeux((.12, 1, {"x": ry*.35}), (.45, 1, {"x": ry*.3}), (f+tenue-.1, 1, {"x": ry*.3}), (f+tenue+.15, 1, {"x": -ry*.15})))
    geste("regarde_de_cote", 2.5, "tete", 4, True, **regard(2.5, 17))
    geste("regarde_en_l_air", 3, "tete", 2.5, True, **regard(3, 13, 3, -17, 1.9))
    geste("jette_un_oeil", 1.7, "tete", 3, True, **regard(1.7, 11, -2, 3, .7))
    geste("penche_la_tete", 2.3, "tete", 3, True, tete=[(.35, {"rz": 14, "ry": 4}), (.5, {"rz": 12.5, "ry": 4}), (1.7, {"rz": 13, "ry": 4})], cou=[(.4, {"rz": 3, "x": -5}), (1.75, {"rz": 3, "x": -5})], oreille_g=[(.3, {"rz": -7}), (.55, {"rz": 3}), (1.7, {"rz": 2})], oreille_d=[(.3, {"rz": -7}), (.55, {"rz": 5}), (1.7, {"rz": 4})])
    geste("renifle", 2, "tete", 2.5, tete=[(.3, {"rx": -7, "y": 6})] + [(.42+.13*i, {"rx": -10 if i % 2 else -6, "y": 9 if i % 2 else 5}) for i in range(8)] + [(1.6, {"rx": -5, "y": 3})], cou=[(.35, {"y": 5}), (1.5, {"y": 5})], oreille_g=[(.4, {"rz": -4}), (1.5, {"rz": -4})], oreille_d=[(.4, {"rz": 4}), (1.5, {"rz": 4})])

    # Scènes : tout le corps participe. Plus rares, tirées chacune une fois avant de revenir.
    def tremble(debut, n, pas, **amp): return [(debut + pas*i, {k: (v if i % 2 else -v) * min(1, (i+1)/2, (n-i)/2) for k, v in amp.items()}) for i in range(n)]
    geste("s_ebroue", 2.4, "scene", 1, torse=[(.4, {"sy": 1.03})] + [(t, {**v, "sy": 1.03}) for t, v in tremble(.5, 12, .09, ry=5, rz=1.2)] + [(1.85, {"sy": .985})], poitrail=tremble(.52, 12, .09, ry=9, x=9), cou=tremble(.5, 12, .09, ry=7),
          tete=[(.38, {"rx": 9})] + [(t, {**v, "rx": 7}) for t, v in tremble(.46, 12, .09, rz=12, ry=9)] + [(1.75, {"rx": -4})], oreille_g=[(.4, {"rz": 12})] + [(t, {"rz": 14 + v["rz"]}) for t, v in tremble(.53, 12, .09, rz=15)] + [(1.8, {"rz": -5})], oreille_d=[(.4, {"rz": -12})] + [(t, {"rz": -14 + v["rz"]}) for t, v in tremble(.53, 12, .09, rz=15)] + [(1.8, {"rz": 5})],
          queue_1=[(.4, {"rz": -5})] + [(t, {"rz": -7 + v["rz"]}) for t, v in tremble(.6, 12, .09, rz=4)], queue_2=tremble(.63, 12, .09, rz=8), queue_3=tremble(.68, 13, .09, rz=13), **yeux((.4, FERME), (1.65, FERME)), **secousse(.5, 12, .09))
    geste("baille", 3.3, "scene", 1, True, tete=[(.5, {"rx": 5}), (1.15, {"rx": -16, "rz": 3}), (2, {"rx": -18, "rz": 4}), (2.5, {"rx": 4}), (2.8, {"rx": 2})], cou=[(.6, {"y": -4}), (1.2, {"y": 9}), (2, {"y": 10}), (2.5, {"y": -3})], poitrail=[(1.2, {"sx": 1.025, "sy": 1.01}), (2, {"sx": 1.03, "sy": 1.012}), (2.5, {"sx": .995})],
          machoire=[(.6, {}), (1.2, {"y": -72, "sx": 1.35}), (1.95, {"y": -84, "sx": 1.45}), (2.35, {"y": -8}), (2.5, {})], oreille_g=[(.7, {}), (1.3, {"rz": 19}), (2, {"rz": 21}), (2.5, {"rz": -4})], oreille_d=[(.7, {}), (1.3, {"rz": -19}), (2, {"rz": -21}), (2.5, {"rz": 4})], queue_3=[(1.2, {"rz": -12}), (2.1, {"rz": -20}), (2.8, {"rz": 4})], **yeux((.6, .6), (1.1, FERME), (2.2, FERME), (2.5, .5), (2.7, 1), (2.8, FERME), (2.86, FERME)))
    geste("somnole", 5.2, "scene", 1, True, tete=[(1.6, {"rx": 9, "rz": 2}), (2.5, {"rx": 16, "rz": 4}), (3, {"rx": 21, "rz": 5}), (3.16, {"rx": -9, "rz": -1}), (3.45, {"rx": 1}), (3.8, {"ry": 9}), (4.3, {"ry": -8}), (4.8, {})], cou=[(2.6, {"y": -9}), (3, {"y": -13}), (3.17, {"y": 7}), (3.5, {})], torse=[(3, {"rz": .8}), (3.2, {"sy": 1.012}), (3.6, {})],
          oreille_g=[(1.6, {"rz": 7}), (3, {"rz": 13}), (3.15, {"rz": -8, "sy": 1.06}), (4.2, {"rz": -3})], oreille_d=[(1.6, {"rz": -7}), (3, {"rz": -13}), (3.15, {"rz": 8, "sy": 1.06}), (4.2, {"rz": 3})], queue_3=[(3, {}), (3.2, {"rz": -20}), (3.6, {"rz": 5}), (4, {})], **yeux((.7, .55), (1.1, .7), (1.8, .3), (2.3, FERME), (3.05, FERME), (3.14, 1), (4, 1), (4.08, FERME), (4.12, FERME), (4.22, 1)), **coup((3.06, -.9)))
    geste("eternue", 2.7, "scene", 1, tete=[(.35, {"rx": -6}), (.5, {"rx": -4}), (.7, {"rx": -10}), (.85, {"rx": -8}), (1.2, {"rx": -17}), (1.36, {"rx": 19, "y": -14}), (1.6, {"rx": 8}), (1.9, {"rx": -2, "ry": 5}), (2.2, {"ry": -4})], cou=[(1.2, {"y": 9}), (1.37, {"y": -16}), (1.75, {})], poitrail=[(1.2, {"sx": 1.02}), (1.37, {"sx": .985, "y": -5}), (1.8, {})],
          oreille_g=[(1.2, {"rz": 9}), (1.38, {"rz": 24}), (1.6, {"rz": -8}), (1.8, {"rz": 3}), (2, {})], oreille_d=[(1.2, {"rz": -9}), (1.38, {"rz": -24}), (1.6, {"rz": 8}), (1.8, {"rz": -3}), (2, {})], queue_1=[(1.3, {}), (1.44, {"rz": -9}), (1.8, {})], queue_3=[(1.3, {}), (1.5, {"rz": -22}), (1.8, {"rz": 6}), (2.1, {})], **yeux((.6, .7), (1.15, .25), (1.3, FERME), (1.55, FERME), (1.7, 1), (1.85, FERME), (1.9, FERME), (2, 1)), **coup((1.32, 1)))
    geste("leve_la_patte", 3.1, "scene", 1.2, True, bras_g=[(.55, {"rz": -15, "rx": -6}), (2.05, {"rz": -15, "rx": -6}), (2.6, {})],
          patte_g=[(.5, {"rz": -24, "rx": -22}), (.8, {"rz": -34, "rx": -22}), (1.05, {"rz": -20, "rx": -22}), (1.3, {"rz": -34, "rx": -22}), (1.55, {"rz": -20, "rx": -22}), (2, {"rz": -28, "rx": -22}), (2.6, {})],
          pied_g=[(.3, {"rz": 16}), (.6, {"rz": 22}), (.86, {"rz": 14}), (1.11, {"rz": 28}), (1.36, {"rz": 14}), (1.61, {"rz": 28}), (2.05, {"rz": 22}), (2.6, {})],
          torse=[(.5, {"rz": -1.2, "x": 6}), (2, {"rz": -1.2, "x": 6}), (2.45, {})], tete=[(.5, {"rz": 7, "ry": -9}), (2, {"rz": 8, "ry": -9}), (2.6, {})], cou=[(.5, {"x": 3}), (2, {"x": 3}), (2.6, {})], oreille_g=[(.45, {"rz": -5}), (2, {"rz": -5}), (2.5, {})], oreille_d=[(.45, {"rz": 5}), (2, {"rz": 5}), (2.5, {})],
          queue_2=[(.7, {"rz": -8}), (1.1, {"rz": 2}), (1.5, {"rz": -8}), (1.9, {"rz": 2})], queue_3=[(.8, {"rz": -10}), (1.2, {"rz": 5}), (1.6, {"rz": -10}), (2, {"rz": 4})])
    geste("clin_d_oeil", 1.7, "scene", 1, True, tete=[(.35, {"rz": 7, "ry": 5}), (1.15, {"rz": 8, "ry": 5})], cou=[(.35, {"rz": 2}), (1.15, {"rz": 2})], oreille_g=[(.4, {"rz": 9}), (1, {"rz": 8})], queue_3=[(.5, {"rz": -20}), (1.1, {"rz": -4})], **yeux((.42, 1), (.52, FERME), (.86, FERME), (.98, 1), deux=False))
    geste("regarde_sa_queue", 4, "scene", 1, tete=[(.5, {"ry": -17, "rx": 9}), (.7, {"ry": -17, "rx": 10, "rz": 3}), (1.7, {"ry": -17, "rx": 10, "rz": 4}), (2, {"ry": -17, "rx": 7, "rz": -4}), (3.1, {"ry": -17, "rx": 9, "rz": -4}), (3.6, {})], cou=[(.6, {"ry": -8, "x": -9}), (3.1, {"ry": -8, "x": -9}), (3.7, {})], poitrail=[(.7, {"rz": 1.2, "x": -5}), (3.1, {"rz": 1.2, "x": -5}), (3.75, {})],
          queue_1=[(.8, {}), (1.05, {"rz": -8}), (1.3, {}), (1.55, {"rz": -8}), (1.8, {}), (2.3, {}), (2.55, {"rz": -9}), (2.8, {})], queue_2=[(.85, {}), (1.1, {"rz": -10}), (1.35, {"rz": 3}), (1.6, {"rz": -10}), (1.85, {}), (2.35, {}), (2.6, {"rz": -12}), (2.85, {})], queue_3=[(.9, {}), (1.2, {"rz": -22}), (1.45, {"rz": 8}), (1.7, {"rz": -22}), (1.95, {}), (2.4, {}), (2.7, {"rz": -30}), (3, {"rz": 4}), (3.3, {})],
          oreille_g=[(.5, {"rz": -6}), (1, {"rz": 3}), (2.7, {"rz": -8, "sy": 1.05}), (3.2, {})], oreille_d=[(.5, {"rz": -6}), (1, {"rz": 5}), (2.7, {"rz": 5, "sy": 1.05}), (3.2, {})], **yeux((.15, 1, {"x": -7}), (.6, 1, {"x": -6}), (1.9, .9, {"x": -6}), (1.98, FERME, {"x": -6}), (2.08, 1, {"x": -6}), (3.1, 1, {"x": -6})))
    geste("se_redresse", 3.2, "scene", 1, torse=[(.7, {"sy": 1.028}), (2, {"sy": 1.03}), (2.45, {"sy": .988}), (2.8, {"sy": 1.002})], poitrail=[(.8, {"sx": .985, "sy": 1.02}), (2, {"sx": .985, "sy": 1.02}), (2.5, {"sx": 1.015})], cou=[(.7, {"y": 12}), (2, {"y": 13}), (2.5, {"y": -4})], tete=[(.6, {"rx": -5}), (1, {"rx": -5, "ry": 12}), (1.3, {"rx": -5, "ry": 12}), (1.6, {"rx": -5, "ry": -12}), (2, {"rx": -5, "ry": -12}), (2.5, {"rx": 3})],
          oreille_g=[(.5, {"rz": -8, "sy": 1.08}), (2, {"rz": -8, "sy": 1.08}), (2.5, {"rz": 5})], oreille_d=[(.5, {"rz": 8, "sy": 1.08}), (2, {"rz": 8, "sy": 1.08}), (2.5, {"rz": -5})], queue_3=[(.8, {"rz": -10}), (2, {"rz": -10}), (2.5, {"rz": 6})])

    # Réactions aux événements de saison : jamais tirées au hasard.
    geste("sursaute", 1.5, "evenement", 0, tete=[(.12, {"rx": -11, "y": 10}), (.3, {"rx": -7, "y": 5}), (.9, {"rx": -3})], cou=[(.12, {"y": 12}), (.35, {"y": 6}), (1, {})], torse=[(.12, {"sy": 1.025}), (.5, {"sy": 1.008}), (1, {})], oreille_g=[(.1, {"rz": -10, "sy": 1.1}), (.7, {"rz": -6, "sy": 1.06}), (1.2, {})], oreille_d=[(.1, {"rz": 10, "sy": 1.1}), (.7, {"rz": 6, "sy": 1.06}), (1.2, {})],
          queue_1=[(.14, {"rz": -8}), (.6, {})], queue_2=[(.16, {"rz": -10}), (.7, {})], queue_3=[(.2, {"rz": -14}), (.5, {"rz": 3}), (.9, {})], **yeux((.1, 1.25), (.75, 1.2), (.95, 1), (1.05, FERME), (1.1, FERME), (1.2, 1)), **coup((.08, .6)))
    geste("louche", 1.8, "evenement", 0, tete=[(.4, {"rx": 7}), (1.4, {"rx": 8})], cou=[(.4, {"y": 5}), (1.4, {"y": 5})], oreille_g=[(.35, {"rz": -7}), (.7, {"rz": 8}), (1.4, {"rz": 6})], oreille_d=[(.45, {"rz": 7}), (.8, {"rz": -8}), (1.4, {"rz": -6})],
          **yeux((.3, .62), (1.5, .55)))
    geste("lance_la_tete", 2.6, "evenement", 0, tete=[(.3, {"rx": 14}), (.5, {"rx": -20}), (.9, {"rx": -15}), (1.75, {"rx": -14}), (1.95, {"rx": 9, "y": -10}), (2.25, {"rx": -2})], cou=[(.3, {"y": -10}), (.5, {"y": 16}), (1.8, {"y": 8}), (1.96, {"y": -12}), (2.3, {})], torse=[(.3, {"sy": .985}), (.5, {"sy": 1.03}), (1.2, {"sy": 1.01}), (1.96, {"sy": .985}), (2.3, {})],
          oreille_g=[(.5, {"rz": 10}), (.9, {"rz": -5}), (1.95, {"rz": 12}), (2.3, {})], oreille_d=[(.5, {"rz": -10}), (.9, {"rz": 5}), (1.95, {"rz": -12}), (2.3, {})], queue_3=[(.5, {"rz": -20}), (1, {"rz": -6}), (1.95, {"rz": -18}), (2.3, {})], **coup((.4, .7)))
    # Modèle de tête de chaque saison : les oreilles s'écartent sous le chapeau.
    for saison, ecart, bas in (("noel", 7, 2), ("hiver", 12, 5), ("halloween", 9, 4), ("nouvel-an", 3, 0), ("fin-annee", 7, 3), ("rentree", 0, 0)):
        g, d = {"rz": ecart, "y": -bas}, {"rz": -ecart if saison != "rentree" else -5, "y": -bas}
        geste(f"tenue_{saison}", .2, "tenue", 0, oreille_g=[(0, g), (.2, g)], oreille_d=[(0, d), (.2, d)])
    return G

# ---------- Export ----------
def donnees(arm):
    """Un pantin tel que le lit le site : os, formes, gestes image par image."""
    sc = bpy.context.scene; noms = [b.name for b in arm.data.bones]
    px = lambda v: [round(v[0]*1000 + ORIGINE[0], 1), round(v[2]*1000 - ORIGINE[1], 1), round(-v[1]*1000, 1)]       # x, hauteur (vers le haut), avancée
    os_ = []
    for b in arm.data.bones:
        o = {"nom": b.name, "parent": noms.index(b.parent.name) if b.parent else -1, "pivot": px(b.head_local)}
        if "souple" in arm.pose.bones[b.name]: o["souple"] = [round(v, 3) for v in arm.pose.bones[b.name]["souple"]]
        os_.append(o)
    formes = []
    for ob in sorted((o for o in arm.children if "ordre" in o), key=lambda o: o["ordre"]):
        me = ob.data; ordre = list(me.polygons[0].vertices); f = {"nom": ob["nom"], "rang": ob["ordre"], "couleur": ob["couleur"], "points": [c for i in ordre for c in px(me.vertices[i].co)], "poids": []}
        if ob["saison"]: f["saison"] = ob["saison"]
        for k in ("tete", "facette", "si", "sauf", "vers", "paupiere"):
            if k in ob: f[k] = ob[k]
        if me.shape_keys: f["ferme"] = [c for i in ordre for c in px(me.shape_keys.key_blocks["ferme"].data[i].co)]
        for i in ordre:
            g = [(noms.index(ob.vertex_groups[w.group].name), w.weight) for w in me.vertices[i].groups]; s = sum(w for _, w in g); arrondis = [round(w/s, 3) for _, w in g]; arrondis[0] = round(1 - sum(arrondis[1:]), 3); f["poids"].append([v for (n, _), w in zip(g, arrondis) for v in (n, w)])
        formes.append(f)
    sortie = []
    for a in bpy.data.actions:
        if a.get("pantin", "Renard") != arm.name or "voie" not in a: continue
        for pb in arm.pose.bones: pb.matrix_basis.identity(); pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
        arm.animation_data.action = a
        if not arm.animation_data.action_slot and a.slots: arm.animation_data.action_slot = a.slots[0]
        n = round(a["duree"]*IPS) + 1; pistes = {}
        for i in range(n):
            sc.frame_set(i)
            for pb in arm.pose.bones:
                l, q, s = pb.matrix_basis.decompose(); t = pistes.setdefault(pb.name, {"r": [], "d": [], "e": []})
                if q.w < 0: q.negate()
                t["r"] += [round(v*10000) for v in (q.x, q.y, q.z)]; t["d"] += [round(l.x*10000), round(l.y*10000)]; t["e"] += [round(s.x*1000), round(s.y*1000)]
        repos = {"r": 0, "d": 0, "e": 1000}
        pistes = {k: {c: v for c, v in t.items() if any(abs(x - repos[c]) > 1 for x in v)} for k, t in pistes.items()}
        # Une action dupliquée à la main garde « geste » : son nom dans Blender fait foi.
        nom = a.name if arm.name == "Renard" else a["geste"]
        sortie.append({"nom": nom, "voie": a["voie"], "poids": a["poids"], "miroir": bool(a["miroir"]), "images": n, "pistes": {k: t for k, t in pistes.items() if t}})
    return {"ips": IPS, "os": os_, "formes": formes, "gestes": sortie}

def ecrire(chemin, contenu):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="\n") as f: json.dump(contenu, f, separators=(",", ":"), ensure_ascii=False)
    print("EXPORT", os.path.basename(chemin), os.path.getsize(chemin)//1024, "Ko")

if __name__ == "__main__":
    if "export" not in sys.argv: construire()
    d = donnees(bpy.data.objects["Renard"]); tenues = {}
    for f in d["formes"]:
        if "saison" in f: tenues.setdefault(f["saison"], []).append(f)
    d["formes"] = [f for f in d["formes"] if "saison" not in f]; ecrire(JSON, d)
    # Une tenue par fichier : la page ne charge que celle du moment.
    for saison, f in tenues.items(): ecrire(os.path.join(os.path.dirname(JSON), "tenues", f"{saison}.json"), f)

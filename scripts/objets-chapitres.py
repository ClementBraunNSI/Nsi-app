"""L'objet de chaque chapitre, sans son renard : il est posé à côté du renard animé, dans le paysage des pages de niveau.

Les grands dessins d'origine sont sur le Bureau (renard-blender/chapitres/sources/<dossier>__<nom>.png). Pour chacun, on
garde une zone, on retire le blanc, la tache crème et l'ovale gris, puis on retrouve la transparence exacte des bords.
  python scripts/objets-chapitres.py [planche.jpg] [mot…]        (Pillow et numpy ; la planche montre tout sur fond vert)
Écrit public/images/chapitres/objets/ et lib/chapter-objects.json : la place de l'objet, la hauteur du renard valant 1,
depuis le bas à gauche du dessin du renard. Écrit aussi public/images/chapitres/scenes/ : la scène entière, fixe et coupée
au plus près, pour l'en-tête des cours et les vignettes.
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
from importlib import import_module
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); R = os.path.join(ICI, ".."); O = os.path.join(R, "public/images/chapitres/objets")
paysage = import_module("scenes-paysage"); grossi, zones = paysage.grossi, paysage.zones
SOURCES = os.path.join(os.path.expanduser("~"), "Desktop", "renard-blender", "chapitres", "sources")
FIN = 440       # hauteur du renard, en pixels, à la taille où l'objet est enregistré
droite = lambda x: [[(x, 0), (1, 0), (1, 1), (x, 1)]]
def marches(*m):
    """Zone à droite d'une ligne brisée : (hauteur atteinte, bord gauche)…"""
    p, y0 = [], 0
    for y, x in m: p += [(x, y0), (x, y)]; y0 = y
    return [[*p, (1, y0), (1, 0)]]
# zone : ce qui est gardé (en parts du dessin) ; plein : rien n'y est retiré ; renard : haut, bas et bord droit du renard ; creme : la tache passe derrière l'objet ;
# vide : le blanc enfermé entre des traits est du vide ; taille : retouche de l'échelle ; x, y : décalage, la hauteur du renard valant 1.
def o(zone, haut, bas, bord, **k): return dict(zone=droite(zone) if isinstance(zone, float) else zone, renard=(haut, bas, bord), **k)
AMPOULE = [*((.661 + .0745*np.cos(t), .198 + .108*np.sin(t)) for t in np.linspace(.35*np.pi, -1.35*np.pi, 40)), (.617, .3), (.622, .41), (.708, .41), (.71, .3)]
OBJETS = {
    "0__cybersecurite": o(.685, .455, .735, .665), "0__donnees-structurees": o(.65, .52, .787, .63, vide=[(.74, .74), (.78, .76), (.7, .77), (.83, .75), (.8, .74)], sol=True, taille=.8), "0__programmation-python": o(.727, .41, .715, .705), "0__representation-de-base": o(.56, .43, .67, .53),
    "1__intelligence-artificielle": o(.6, .19, .75, .533, vide=True), "1__internet": o(.555, .205, .76, .543), "1__programmation-python": o(.6, .21, .75, .54), "1__reseaux-sociaux": o(.58, .08, .87, .54),
    "1__web": o([[(.52, 0), (1, 0), (1, 1), (.637, 1), (.637, .6), (.52, .6)]], .255, .735, .49), "1__micro-controleurs-v2": o(marches((.55, 1), (1, .562)), .07, .835, .6, creme=True, vide=[(.72, .7), (.65, .65), (.78, .72), (.6, .845), (.59, .86)], sol=True), "1__photographie-numerique-v2": o([*marches((.5, .642), (1, .6)), [(.398, .476), (.408, .476), (.43, .513), (.478, .551), (.5, .54), (.543, .53), (.546, .482), (.554, .482), (.563, .54), (.572, .57), (.57, .655), (.47, .667), (.463, .575), (.42, .528)]], .18, .76, .633, creme=True, vide=[(.7, .74), (.68, .78), (.73, .75), (.77, .77), (.612, .7), (.606, .75), (.62, .66)], sol=True, devant=True),
    "2__algorithmique-v2": o(.565, .075, .87, .54), "2__architecture-materielle-v2": o(.46, .14, .73, .38, vide=True), "2__dictionnaires-et-tables-v2": o(.562, .12, .775, .53, vide=[(.6, .5), (.66, .6), (.73, .55), (.86, .5), (.8, .6)]), "2__histoire": o(.56, .085, .87, .51),
    "2__introduction-a-python": o(marches((.7, .5), (.78, .47), (1, .465)), .12, .775, .49, sol=True, creme=True), "2__programmation-orientee-objet-v2": o(marches((.62, .54), (1, .5)), .12, .775, .505, creme=True, x=.06), "2__projets": o([AMPOULE, [(.603, .42), (1, .42), (1, 1), (.603, 1)]], .205, .86, .56, creme=True),
    "2__representation-des-donnees-v2": o(.558, .19, .905, .52), "2__reseaux-et-internet-v2": o(marches((.62, .56), (1, .61)), .165, .845, .52, vide=True), "2__structures-de-donnees-lineaires-v2": o(marches((.77, .6), (1, .47)), .225, .815, .45, creme=True, vide=True),
    "2__systemes-d-exploitation-v2": o(.485, .14, .82, .472, creme=True), "2__web-et-interaction-v2": o(.555, .15, .93, .505),
    "3__algorithmique": o(.675, .34, .78, .663), "3__architectures-materielles-os-reseaux": o(.58, .345, .705, .55, vide=True), "3__bases-de-donnees": o(.6, .34, .72, .583, vide=True, sol=True), "3__entrainement": o(.565, .36, .75, .561),
    "3__histoire": o(.5, .355, .675, .485), "3__langages-et-programmation": o(.555, .365, .72, .543), "3__projets": o(.67, .3, .735, .652), "3__structures-de-donnees": o(.541, .39, .74, .535, vide=True),
    "4__bts-sio-1-b2-developpement-slam": o(.54, .3, .725, .522), "4__bts-sio-1-b3-cybersecurite": o(.6, .3, .765, .587), "4__bts-sio-1-slam-ap": o(marches((.699, .602), (1, .5)), .295, .77, .598, garde=[(.605, .56), (.712, .56), (.712, .81), (.605, .81)]),
    "4__bts-sio-1-slam": o(.556, .32, .755, .541, vide=True), "4__bts-sio-2-b1-support-et-mise-a-disposition-de-services-informatiques": o(marches((.585, .6), (1, .54)), .24, .715, .593, creme=True),
    "4__bts-sio-2-e4-support-et-mise-a-disposition-de-services-informatiques": o(.61, .33, .8, .587), "4__ressources-necessaires": o(marches((.615, .668), (1, .553)), .225, .76, .66, creme=True, sol=True),
    "iai__1-coder-le-monde": o([[(.399, .1), (.6375, .1), (.6375, .836), (.399, .836)], [(.645, 0), (1, 0), (1, .585), (.645, .585)]], .41, .815, .417, taille=.84, copie=[([(.39, .505), (.427, .505), (.427, .59), (.39, .59)], 0, .1)]), "iai__3-voyage-d-une-donnee": o(.5, .285, .77, .474), "iai__4-algorithmes-et-programmes": o(marches((.41, .545), (.56, .5735), (.7, .54), (.835, .5), (1, .465)), .245, .815, .567, vide=True, creme=True, sol=True),
    "iai__5-recommandation-et-attention": o([[(.5, 0), (.768, 0), (.768, 1), (.626, 1), (.626, .385), (.56, .385), (.545, .29), (.5, .27)]], .31, .87, .617, creme=True, plein=[[(.7, .195), (.726, .186), (.75, .187), (.764, .21), (.764, .24), (.735, .24), (.7, .21)]]), "iai__7-entrainer-une-ia": o([[(.3, 0), (.7, 0), (.683, .335), (.3, .345)], [(.484, .77), (.53, .59), (.62, .59), (.62, .73), (.84, .73), (.84, 1), (.484, 1)]], .36, .905, .557, creme=True, sol=True, bouge=[([(.3, 0), (.7, 0), (.683, .335), (.3, .345)], .21, .14)]),
    "iai__8-ia-generative": o(.546, .265, .815, .533), "iai__9-cout-du-numerique": o(.55, .245, .8, .535),
    "particuliers__programmation-fonctionnelle": o(.48, .245, .785, .45, vide=True), "particuliers__programmation-orientee-objet-v2": o(marches((.62, .54), (1, .5)), .15, .8, .505, creme=True),
    # L'objet passait derrière ou devant le renard : ce qui manque est recopié à côté, ou redessiné.
    "1__donnees-structurees-v2": o([[(.28, 0), (1, 0), (1, .655), (.28, .655)], [(.545, .65), (.59, .65), (.54, .87), (.485, .87), (.487, .83)], [(.62, .65), (1, .65), (1, 1), (.62, 1)]], .35, .845, .49, sol=True, tableau=True, vide=[(.65, .7), (.7, .72), (.73, .68)], plein=[[(.655, .815), (.68, .735), (.79, .745), (.785, .81), (.765, .825)], [(.79, .722), (.865, .717), (.885, .76), (.885, .81), (.79, .82)]]),
    "1__localisation": o([[(0, 0), (.595, 0), (.595, .47), (.64, .5), (.675, .565), (.69, .6), (.7, .66), (.69, .73), (.6, .8), (.6, 1), (0, 1)]], .3, .81, .66, creme=True, sol=True, miroir=True, taille=.62),
    "iai__2-fichiers-et-tables": o([[(.497, 0), (1, 0), (1, .612), (.915, .605), (.503, .553), (.497, .54)], [(.459, .69), (.6, .645), (.64, .612), (1, .612), (1, 1), (.42, 1), (.42, .86), (.459, .84)]], .285, .815, .515, creme=True, sol=True, plein=[[(.464, .7), (.6, .652), (.61, .632), (.83, .665), (.83, .85), (.745, .875), (.605, .908), (.466, .85)]], copie=[([(.49, .395), (.512, .42), (.527, .437), (.531, .452), (.552, .452), (.552, .54), (.49, .54)], 0, -.2)]),
    "iai__6-traces-droits-et-securite": o([[(.396, .508), (.452, .487), (.51, .447), (.565, .487), (.623, .508), (.621, .6), (.595, .69), (.562, .755), (.511, .811), (.457, .755), (.416, .68), (.397, .6)], [(.795, 0), (1, 0), (1, .785), (.795, .785)]], .095, .785, .72, devant=True),
    "particuliers__bases-de-python": o([[(.54, 0), (1, 0), (1, 1), (.47, 1), (.47, .855), (.507, .845), (.507, .79), (.54, .76)]], .13, .852, .54, creme=True, sol=True, plein=[[(.499, .812), (.56, .783), (.64, .776), (.82, .8), (.8, .845), (.665, .861)]]),
    "ressources__langage-c": o([[(.36, 0), (1, 0), (1, .846), (.62, .846), (.36, .77)], [(.437, .846), (1, .846), (1, 1), (.437, 1)]], .325, .93, .45, sol=True, vide=True, lettre=True, taille=.82, x=.08),
    "ressources__langage-c-revisions": o([[(.253, .715), (.345, .588), (.362, .598), (.395, .565), (.425, .572), (.475, .545), (.492, .562), (.587, .562), (.6, .581), (.731, .673), (.722, .74), (.737, .74), (.737, .95), (.595, .95), (.595, .815), (.52, .822), (.455, .846), (.41, .885)], [(.27, .89), (.57, .89), (.57, .955), (.27, .955)]], .28, .86, .22),
}
NIVEAU = {"0": 0, "1": 1, "iai": 1, "2": 2, "particuliers": 2, "ressources": 2, "3": 3, "4": 4}
FORME = {0: 1400/493, 1: 1100/893, 2: 900/1103, 3: 1300/674, 4: 1300/826}       # largeur du dessin du renard, sa hauteur valant 1

def relie(m, depart):
    """Ce qui touche `depart` sans quitter m."""
    v = depart & m
    while True:
        w = v
        for s in (1, -1):
            for ax in (0, 1):
                for _ in range(6): w = w | (np.roll(w, s, ax) & m)
        if (w == v).all(): return v
        v = w
def decoupe(nom):
    d = OBJETS[nom]; im = prepare(nom, Image.open(os.path.join(SOURCES, nom + ".png")).convert("RGB")); L, H = im.size; c = np.array(im).astype(float)
    # Petit format : où sont le blanc du dehors, la tache et l'ovale (même méthode que les scènes entières).
    p = im.resize((640, 480), Image.LANCZOS); q = np.array(p).astype(int); blanc = (q.min(-1) > 243) & (q.max(-1) - q.min(-1) < 11); bord = np.zeros_like(blanc); bord[0] = bord[-1] = True; bord[:, 0] = bord[:, -1] = True
    dehors = relie(blanc, bord); a = np.dstack([q, np.where(dehors, 0, 255)]).astype("uint8"); reste = np.array(paysage.detoure(Image.fromarray(a, "RGBA")))[..., 3]; ote = ~dehors & (reste < 40)
    creme = (np.abs(q - np.array((251, 230, 172))).max(-1) < 26)
    if not d.get("creme"): ote &= ~creme
    if "garde" in d: g = Image.new("L", p.size, 0); ImageDraw.Draw(g).polygon([(x*640, y*480) for x, y in d["garde"]], fill=1); ote &= np.array(g) == 0
    def vider():
        points = None if d["vide"] is True else [(int(y*480), int(x*640)) for x, y in d["vide"]]
        for z in zones(blanc & ~dehors & ~ote):
            if len(z) > 6 and (points is None or any((np.abs(z - p_).max(1) < 9).any() for p_ in points)): dehors[z[:, 0], z[:, 1]] = True
    if d.get("vide"): vider()
    if d.get("sol"):      # l'ovale entier, de proche en proche
        g = q[ote & ~creme]; g = np.median(g, 0) if len(g) > 50 else np.array((224, 216, 206)); Y = np.mgrid[:480, :640][0]; ote |= relie((np.abs(q - g).max(-1) < 15) & (Y > 480*(d["renard"][1] - .1)), grossi(dehors | ote, 2)) & ~dehors
    if d.get("vide"): vider()
    fond = dehors | ote
    plein = Image.new("L", (L, H), 0)
    for poly in d.get("plein", ()): ImageDraw.Draw(plein).polygon([(x*L, y*H) for x, y in poly], fill=255)
    fond &= np.array(plein.resize((640, 480), Image.NEAREST)) == 0
    # Grand format : la couleur décide près de la limite.
    gris = np.median(q[ote & ~creme], 0) if (ote & ~creme).sum() > 50 else np.array((222, 215, 205)); grand = np.array(Image.fromarray(fond).resize((L, H), Image.NEAREST)); large, coeur = grossi(grand, 4), ~grossi(~grand, 4)
    clair = (c.min(-1) > 243) & (c.max(-1) - c.min(-1) < 11); tache = np.abs(c - np.array((251, 230, 172))).max(-1) < 30; ovale = np.abs(c - gris).max(-1) < 18
    fond = coeur | (large & (clair | (tache & (grossi(np.array(Image.fromarray(ote & creme).resize((L, H), Image.NEAREST)), 4))) | (ovale & (grossi(np.array(Image.fromarray(ote & ~creme).resize((L, H), Image.NEAREST)), 4)))))
    fond &= np.array(plein) == 0
    # Bord : un point voisin du vide est un mélange de sa couleur (la plus éloignée du fond autour de lui) et du fond.
    c[fond] = 255; ecart = 255 - c.min(-1); pire, F = ecart.copy(), c.copy()
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            e = np.roll(ecart, (dy, dx), (0, 1)); m = e > pire; pire[m] = e[m]; F[m] = np.roll(c, (dy, dx), (0, 1))[m]
    pres = grossi(fond, 2) & ~fond; al = np.where(fond, 0., 1.); k = np.clip(((255 - c)*(255 - F)).sum(-1)/np.maximum(((255 - F)**2).sum(-1), 1), 0, 1); m = pres & (((255 - F)**2).sum(-1) > 700); al[m] = k[m]; c[m] = F[m]
    z = Image.new("L", (L, H), 0)
    for poly in d["zone"]: ImageDraw.Draw(z).polygon([(x*L, y*H) for x, y in poly], fill=255)
    al *= np.array(z) > 0
    # Miettes.
    petit = np.array(Image.fromarray((al*255).astype("uint8")).resize((640, 480), Image.BOX)) > 25; mi = np.zeros_like(petit)
    for t in zones(petit):
        if len(t) < 9 or (np.ptp(t[:, 0]) < 5 and np.ptp(t[:, 1]) > 7 and q[t[:, 0], t[:, 1]].mean() > 135 and t[:, 0].mean() > 480*(d["renard"][1] - .06)): mi[t[:, 0], t[:, 1]] = True
    al[np.array(Image.fromarray(grossi(mi, 1)).resize((L, H), Image.NEAREST)) & ~np.array(Image.fromarray(grossi(petit & ~mi, 1)).resize((L, H), Image.NEAREST))] = 0
    r = Image.fromarray(np.dstack([c, al*255]).clip(0, 255).astype("uint8"), "RGBA"); 
    for poly, dx, dy in d.get("bouge", ()):
        m = Image.new("L", (L, H), 0); ImageDraw.Draw(m).polygon([(x*L, y*H) for x, y in poly], fill=255); m = np.array(m) > 0; b = np.array(r); part = b.copy(); part[~m, 3] = 0; b[m, 3] = 0; r = Image.fromarray(b, "RGBA"); r.alpha_composite(Image.fromarray(np.roll(part, (round(dy*H), round(dx*L)), (0, 1)), "RGBA"))
    return r.transpose(Image.FLIP_LEFT_RIGHT) if d.get("miroir") else r
def prepare(nom, im):
    """Avant le détourage : ce que le renard cachait."""
    d = OBJETS[nom]; L, H = im.size; a = np.array(im)
    for poly, dx, dy in d.get("copie", ()):
        m = Image.new("L", (L, H), 0); ImageDraw.Draw(m).polygon([(x*L, y*H) for x, y in poly], fill=255); m = np.array(m) > 0; a[m] = np.roll(a, (-round(dy*H), -round(dx*L)), (0, 1))[m]
    if d.get("tableau"):      # les cases se répètent : colonne par colonne vers le bas, puis le bord du bas pris en miroir
        pas = .0643; x0, x1 = int(.283*L), int(.497*L); haut = int(.349*H); p_ = round(pas*H)
        for y in range(haut, int(.613*H)): a[y, x0:x1] = a[y - p_*(-(-(y - haut + 1)//p_)), x0:x1]
        for x in range(x0, x1): a[int(.613*H):int(.66*H), x] = a[int(.613*H):int(.66*H), round(1.1535*L) - x]
    if d.get("lettre"):       # le grand C, redessiné entier avec ses teintes ; le renard passe devant
        C = [([(.44, .185), (.67, .04), (.67, .21), (.535, .295)], (.55, .17)), ([(.67, .04), (.905, .19), (.805, .3), (.67, .21)], (.78, .17)), ([(.44, .185), (.535, .295), (.5, .45), (.37, .43)], (.48, .28)),
            ([(.37, .43), (.5, .45), (.535, .605), (.44, .71)], (.5, .55)), ([(.44, .71), (.535, .605), (.67, .69), (.67, .85)], (.58, .69)), ([(.67, .85), (.67, .69), (.805, .6), (.9, .715)], (.78, .72))]
        t = [tuple(int(v) for v in np.median(a[int(y*H) - 3:int(y*H) + 4, int(x*L) - 3:int(x*L) + 4].reshape(-1, 3), 0)) for _, (x, y) in C]; b = Image.fromarray(a); f = ImageDraw.Draw(b); f.rectangle((0, 0, L, .838*H), fill=(255, 255, 255)); fleche = im.crop((int(.852*L), int(.695*H), L, int(.838*H)))
        for (poly, _), v in zip(C, t): f.polygon([(x*L, y*H) for x, y in poly], fill=v)
        m = np.array(fleche).astype(int); m = Image.fromarray(((m[..., 0] > 200) & (m[..., 2] < 90)).astype("uint8")*255).filter(ImageFilter.MaxFilter(3)); b.paste(fleche, (int(.852*L), int(.695*H)), m); a = np.array(b)
    return Image.fromarray(a)
def scene(nom, p, r):
    n = NIVEAU[nom.split("__")[0]]; f = Image.open(os.path.join(R, f"public/images/cours/renards/niveau-{n}.webp")).convert("RGBA"); x0, x1, y0, y1 = min(0, p["x"]), max(FORME[n], p["x"] + p["l"]), min(0, p["y"]), max(1, p["y"] + p["h"])
    U = min(640/(x1 - x0), 480/(y1 - y0)); c = Image.new("RGBA", (round((x1 - x0)*U), round((y1 - y0)*U)))
    pose = [(f, 0, 0, FORME[n], 1), (r, p["x"], p["y"], p["l"], p["h"])]
    for im, x, y, l, h in pose if p.get("devant") else pose[::-1]:
        t = Image.new("RGBA", c.size); g = im.resize((max(1, round(l*U)), max(1, round(h*U))), Image.LANCZOS); t.paste(g, (round((x - x0)*U), c.height - round((y - y0)*U) - g.height)); c.alpha_composite(t)
    s = os.path.join(R, "public/images/chapitres/scenes", nom.replace("__", "/chap_") + ".webp"); c.save(s, quality=92, method=6)
def un(nom):
    d = OBJETS[nom]; r = decoupe(nom); L, H = r.size
    x0, y0, x1, y1 = r.getchannel("A").point(lambda v: 255*(v > 20)).getbbox(); haut, bas, bord = d["renard"]; h = (bas - haut)*H; k = d.get("taille", 1); n = NIVEAU[nom.split("__")[0]]
    if d.get("miroir"): bord = 1 - bord
    # Rien ne flotte : l'objet descend jusqu'au sol. Bord gauche par rapport au museau ; l'agrandissement garde ces deux repères.
    place = {"x": FORME[n] + (x0 - bord*L)/h + d.get("x", 0), "y": min(0, (bas*H - y1)/h) + d.get("y", 0), "l": (x1 - x0)/h*k, "h": (y1 - y0)/h*k}
    r = r.crop((x0, y0, x1, y1)); f = FIN/h*k; t = (max(1, round(r.width*f)), max(1, round(r.height*f)))
    pre = np.array(r).astype(float); pre[..., :3] *= pre[..., 3:]/255; b = [Image.fromarray(pre[..., i].astype("float32"), "F").resize(t, Image.LANCZOS) for i in range(4)]; b = np.dstack([np.array(v) for v in b]); al = b[..., 3:].clip(0, 255); b[..., :3] = b[..., :3]*255/np.maximum(al, 1)
    r = Image.fromarray(np.dstack([b[..., :3], al]).clip(0, 255).astype("uint8"), "RGBA"); s = os.path.join(O, nom.replace("__", "/") + ".webp"); os.makedirs(os.path.dirname(s), exist_ok=True); r.save(s, quality=90, method=6)
    p = {k_: round(v, 3) for k_, v in place.items()} | ({"devant": True} if d.get("devant") else {}); scene(nom, p, r); return nom, p, r

if __name__ == "__main__":
    mots = sys.argv[2:]; noms = [n for n in OBJETS if not mots or any(m in n for m in mots)]
    with ProcessPoolExecutor(6) as b: vus = list(b.map(un, noms))
    J = os.path.join(R, "lib/chapter-objects.json"); d = json.load(open(J, encoding="utf-8")) if os.path.exists(J) else {}
    d |= {f"/images/chapitres/{n.split('__')[0]}/chap_{n.split('__')[1]}.png": {"image": f"/images/chapitres/objets/{n.replace('__', '/')}.webp", **p} for n, p, _ in vus}
    with open(J, "w", encoding="utf-8", newline="\n") as f: f.write("{\n" + ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(d[k])}" for k in sorted(d)) + "\n}\n")
    print(len(vus), "objets,", sum(os.path.getsize(os.path.join(O, n.replace("__", "/") + ".webp")) for n, *_ in vus)//1024, "Ko")
    if len(sys.argv) > 1:
        u = 190; C = 5; W, HH = 384, 330; pl = Image.new("RGB", (W*C, HH*(-(-len(vus)//C))), (120, 160, 110)); e = ImageDraw.Draw(pl)
        for i, (n, p, r) in enumerate(vus):
            v = NIVEAU[n.split("__")[0]]; X, Y = i % C*W + 6, i//C*HH + HH - 12; q = min(1, (W - 12)/((p["x"] + p["l"])*u), (HH - 24)/(max(1, p["y"] + p["h"])*u)); U = u*q
            f = Image.open(os.path.join(R, f"public/images/cours/renards/niveau-{v}.webp")).convert("RGBA"); f = f.crop(f.getbbox()); f = f.resize((round(f.width*U/f.height), round(U)), Image.LANCZOS)
            g = r.resize((max(1, round(p["l"]*U)), max(1, round(p["h"]*U))), Image.LANCZOS); ici = (round(X + p["x"]*U), round(Y - (p["y"] + p["h"])*U))
            for im, xy in ((f, (X, round(Y - U))), (g, ici)) if p.get("devant") else ((g, ici), (f, (X, round(Y - U)))): pl.paste(im, xy, im)
            e.text((X, i//C*HH + 2), n[:58], fill=(0, 0, 0))
        pl.save(sys.argv[1], quality=92)

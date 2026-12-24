# La grande galerie de la Chasse aux Ren'Arts : travées, bouts de salle, cadres, mobilier et forêt derrière la baie.
#   blender --background --python scripts/blender/musee.py -- essai|modeles|lumiere [module]
# essai : un rendu de contrôle ; modeles : musee.glb ; lumiere : lumière calculée (jour et nuit), à convertir par lumiere_musee.py.
# Repère : X en travers, Y vers le fond de la salle, Z en haut, en mètres. Une travée = 4,80 m, répétée par le site.
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix
ICI = os.path.dirname(os.path.abspath(__file__)); DEPOT = os.path.join(ICI, "../../public/images/chasse/musee")
SORTIE = os.environ.get("SORTIE", os.path.expanduser("~/Desktop/renard-blender")); os.makedirs(os.path.join(SORTIE, "lumiere"), exist_ok=True)
ARG = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else ["essai"]
W, B, E = 10.0, 4.8, 3.0            # largeur de la salle, travée, profondeur des bouts
ZC, ZV, RV = 4.05, 4.45, 2.55       # bas de la corniche, naissance et flèche de la voûte
TH = math.radians(61)               # la verrière commence à cet angle
random.seed(2); bpy.ops.wm.read_factory_settings(use_empty=True)
COUL = dict(sol=(.50,.31,.17), pierre=(.62,.58,.50), mur=(.20,.34,.27), moulure=(.84,.80,.72), boiserie=(.30,.40,.33), caisson=(.50,.58,.50), laiton=(.72,.50,.20), metal=(.10,.13,.12), bois=(.34,.19,.10), lampe=(1,.86,.62))
MAT = {}; INTERIEUR = True
for n, c in COUL.items():
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = .8; MAT[n] = m
class Forme:
    def __init__(s): s.v, s.f, s.m = [], [], []
    def ajoute(s, bm, mat, M=None, norm=True):
        if M is not None: bm.transform(M)
        if norm: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        else:   # pièce ouverte : sa grande face regarde l'intérieur de la salle
            v = 0
            for f in bm.faces: f.normal_update(); c = f.calc_center_median(); v += f.calc_area() * f.normal.dot((Vector((0, c.y, 2.2)) - c).normalized())
            if v < -.05 * sum(f.calc_area() for f in bm.faces) and INTERIEUR: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.verts.index_update(); k = len(s.v); s.v += [v.co.copy() for v in bm.verts]
        for f in bm.faces: s.f.append([k + v.index for v in f.verts]); s.m.append(mat(f) if callable(mat) else mat)
        bm.free(); return s
    def boite(s, x0, x1, y0, y1, z0, z1, mat, bis=0):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Translation(((x0+x1)/2, (y0+y1)/2, (z0+z1)/2)) @ Matrix.Diagonal((abs(x1-x0), abs(y1-y0), abs(z1-z0), 1)))
        if bis: bmesh.ops.bevel(bm, geom=bm.edges, offset=bis, segments=1, affect="EDGES")
        return s.ajoute(bm, mat)
    def plan(s, pts, mat):
        bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); return s.ajoute(bm, mat, norm=False)
    def profil(s, pts, y0, y1, mat, ferme=False):
        """Moulure : un profil (x, z) tiré le long de Y. L'intérieur de la salle est à gauche du tracé."""
        bm = bmesh.new(); a, b = [bm.verts.new((x, y0, z)) for x, z in pts], [bm.verts.new((x, y1, z)) for x, z in pts]
        for i in range(len(pts) - (0 if ferme else 1)): j = (i+1) % len(pts); bm.faces.new((a[i], b[i], b[j], a[j]))
        return s.ajoute(bm, mat, norm=False)
    def objet(s, nom):
        me = bpy.data.meshes.new(nom); me.from_pydata(s.v, [], s.f); noms = sorted(set(s.m), key=list(MAT).index)
        for n in noms: me.materials.append(MAT[n])
        for p, m in zip(me.polygons, s.m): p.material_index = noms.index(m)
        uv = me.uv_layers.new(name="UVMap")
        for p in me.polygons:
            for l in p.loop_indices: c = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = (c.x, c.y)
        o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o); return o
def cote(F, sx, pts): return [(sx*x, z) for x, z in (pts if sx > 0 else pts[::-1])]
def ell(t, r=0): return ((W/2 - .1 - r) * math.cos(t), ZV + (RV - r) * math.sin(t))

def travee(L, tableau=True, bouts=(True, True)):
    """Murs, corniche, voûte à caissons et verrière sur une longueur L ; pilastre à chaque bout (demi, l'autre moitié est chez la voisine)."""
    F = Forme(); y0, y1 = -L/2, L/2; x = W/2
    F.plan([(-x+.62, y0, 0), (x-.62, y0, 0), (x-.62, y1, 0), (-x+.62, y1, 0)], "sol")
    for s in (1, -1):
        a, b = sorted((s*(x-.62), s*x)); F.plan([(a, y0, 0), (b, y0, 0), (b, y1, 0), (a, y1, 0)], "pierre")
        F.profil(cote(F, s, [(x-.09,0), (x-.09,.15), (x-.065,.19), (x-.045,.20), (x-.045,.90), (x-.10,.93), (x-.10,.985), (x-.02,1.01), (x-.02,1.02)]), y0, y1, "boiserie")
        F.profil(cote(F, s, [(x,1.02), (x,ZC)]), y0, y1, "mur")
        F.profil(cote(F, s, [(x,ZC), (x-.06,ZC), (x-.07,ZC+.09), (x-.14,ZC+.12), (x-.16,ZC+.20), (x-.27,ZC+.26), (x-.31,ZC+.31), (x-.31,ZC+.37), (x-.10,ZC+.40)]), y0, y1, "moulure")
        n = int(L / .24)
        for i in range(n): y = y0 + (i+.5)*L/n; F.boite(s*(x-.17), s*(x-.245), y-.055, y+.055, ZC+.135, ZC+.215, "moulure")
        # Lambris : panneaux entre les pilastres
        m = 3 if L > 4 else 2; g0, g1 = y0 + .42, y1 - .42
        for i in range(m):
            a, b = g0 + (g1-g0)*i/m + .07, g0 + (g1-g0)*(i+1)/m - .07
            for (p, q, r, t) in ((a, b, .80, .83), (a, b, .29, .32), (a, a+.03, .29, .83), (b-.03, b, .29, .83)): F.boite(s*(x-.045), s*(x-.068), p, q, r, t, "boiserie")
        # Cadre mouluré sur le mur
        a, b, c, d = g0 + .08, g1 - .08, 1.20, ZC - .20
        for (p, q, r, t) in ((a, b, d-.055, d), (a, b, c, c+.055), (a, a+.055, c, d), (b-.055, b, c, d)): F.boite(s*x, s*(x-.035), p, q, r, t, "moulure")
        for y, ok, sy in ((y0, bouts[0], 1), (y1, bouts[1], -1)):
            if not ok: continue
            def pil(d, h0, h1, l, mat="moulure"): F.boite(s*x, s*(x-d), y, y + sy*l, h0, h1, mat)
            pil(.26, 0, .16, .34); pil(.235, .16, .24, .315); pil(.17, .24, 3.62, .26); pil(.20, 3.62, 3.67, .285); pil(.18, 3.67, 3.80, .265); pil(.215, 3.80, 3.86, .295); pil(.25, 3.86, 3.95, .325); pil(.285, 3.95, ZC+.02, .355)
            for k in range(2): u = .055 + k*.105; F.boite(s*(x-.17), s*(x-.182), y + sy*u, y + sy*(u+.04), .42, 3.45, "caisson")
            if tableau: F.boite(s*(x-.17), s*(x-.22), y, y + sy*.05, 2.62, 2.86, "laiton"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.085); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0,0,0), plane_no=(0,-sy,0), clear_outer=True); F.ajoute(bm, "lampe", Matrix.Translation((s*(x-.30), y, 2.86)))
        # Voûte à caissons
        nt, ny = 4, max(2, round(L / .95)); bm = bmesh.new(); G = [[bm.verts.new((s*ell(TH*i/nt)[0], y0 + L*j/ny, ell(TH*i/nt)[1])) for j in range(ny+1)] for i in range(nt+1)]
        fs = [bm.faces.new((G[i][j], G[i][j+1], G[i+1][j+1], G[i+1][j])) for i in range(nt) for j in range(ny)]; bmesh.ops.recalc_face_normals(bm, faces=fs)
        for f in fs:
            f.normal_update()
            if f.normal.dot(Vector((0, f.calc_center_median().y, 1.6)) - f.calc_center_median()) < 0: f.normal_flip()
        bmesh.ops.inset_individual(bm, faces=fs, thickness=.10, depth=0); r = bmesh.ops.inset_individual(bm, faces=fs, thickness=.045, depth=-.07); fin = set(fs)
        for f in bm.faces: f.tag = f in fin
        F.ajoute(bm, lambda f: "caisson" if f.tag else "moulure", norm=False)
        # Arc doubleau au droit de chaque pilastre
        for y, ok, sy in ((y0, bouts[0], 1), (y1, bouts[1], -1)):
            if not ok: continue
            bm = bmesh.new(); an = []
            for i in range(13): t = TH*i/12; (a, c), (d, e) = ell(t, .0), ell(t, .15); an.append([bm.verts.new(p) for p in ((s*a, y, c), (s*d, y, e), (s*d, y+sy*.24, e), (s*a, y+sy*.24, c))])
            for i in range(12):
                for k in range(4): l = (k+1) % 4; bm.faces.new((an[i][k], an[i+1][k], an[i+1][l], an[i][l]))
            bm.faces.new(an[-1]); F.ajoute(bm, "moulure")
        # Rive de la verrière, applique du tableau
        (a, c) = ell(TH); F.boite(s*(a+.10), s*(a-.12), y0, y1, c-.06, c+.16, "moulure")
        if tableau:
            F.boite(s*x, s*(x-.05), -.10, .10, 3.18, 3.26, "laiton"); F.boite(s*(x-.03), s*(x-.42), -.018, .018, 3.205, 3.235, "laiton")
            bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=10, radius1=.045, radius2=.045, depth=1.15, cap_ends=True); F.ajoute(bm, "laiton", Matrix.Translation((s*(x-.43), 0, 3.20)) @ Matrix.Rotation(math.pi/2, 4, "X")); F.boite(s*(x-.462), s*(x-.398), -.55, .55, 3.148, 3.158, "lampe")
    a, c = ell(TH); faite = c + .55
    for y in ([y0, y1] if L > 4 else [y0, y1]) + [y0 + L*k/(4 if L > 4 else 3) for k in range(1, 4 if L > 4 else 3)]:
        for s in (1, -1):   # chevrons de la verrière, en bâtière
            d = Vector((-s*a, 0, faite - c)); M = Matrix.Translation((s*a/2, max(y0+.02, min(y1-.02, y)), (c+faite)/2 + .05)) @ Matrix.Rotation(math.atan2(faite-c, a) * (1 if s < 0 else -1) * -1, 4, "Y"); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); F.ajoute(bm, "metal", M @ Matrix.Diagonal((d.length, .045, .075, 1)))
    for k in (-.5, 0, .5): F.boite(k*2*a*.5 - .025, k*2*a*.5 + .025, y0, y1, c + .05 + (faite-c)*(1-abs(k)), c + .11 + (faite-c)*(1-abs(k)), "metal")
    return F

def bout(genre):
    """Bout de salle : une demi-travée et son mur, en Y = +E/2 (au fond : la grande baie ; à l'entrée : la porte)."""
    F = travee(E, tableau=False, bouts=(False, True)); y = E/2; x = W/2; n = 28
    tour = [(-x, 0), (x, 0), (x, ZV)] + [ell(math.pi*i/n) for i in range(n+1)] + [(-x, ZV)]
    lb, zs = (2.55, 3.05) if genre == "fond" else (1.45, 3.3)
    baie = [(-lb, .55 if genre == "fond" else 0), (lb, .55 if genre == "fond" else 0)] + ([(lb*math.cos(math.pi*i/20), zs + lb*math.sin(math.pi*i/20)) for i in range(21)] if genre == "fond" else [(lb, zs), (-lb, zs)])
    cu = bpy.data.curves.new("mur", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "FRONT"; cu.resolution_u = 1
    for l in (tour, baie):
        sp = cu.splines.new("POLY"); sp.points.add(len(l)-1); sp.use_cyclic_u = True
        for q, (a, c) in zip(sp.points, l): q.co = (a, c, 0, 1)
    o = bpy.data.objects.new("mur", cu); bpy.context.collection.objects.link(o); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm = bmesh.new(); bm.from_mesh(me); bpy.data.objects.remove(o)
    bm.transform(Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi/2, 4, "X"))
    for f in bm.faces:
        f.normal_update()
        if f.normal.y > 0: f.normal_flip()
    F.ajoute(bm, "mur", norm=False)
    for s in (1, -1):   # soubassement et corniche du mur du bout
        a, b = sorted((s*(lb+.28), s*(x-.02))); F.boite(a, b, y, y-.05, .16, .93, "boiserie"); F.boite(a, b, y, y-.09, 0, .16, "boiserie"); F.boite(a, b, y, y-.10, .93, 1.0, "boiserie")
        if genre == "entree": F.boite(a, b, y, y-.12, ZC+.1, ZC+.22, "moulure"); F.boite(a, b, y, y-.2, ZC+.22, ZC+.32, "moulure")
    def ruban(l, w, d, mat, prof=0):
        bm = bmesh.new(); an = []
        for i, (a, c) in enumerate(l):
            p, q = Vector(l[max(0, i-1)]), Vector(l[min(len(l)-1, i+1)]); t = (q-p).normalized(); no = Vector((t.y, -t.x)); o_ = Vector((a, c)) + no*w; an.append([bm.verts.new(v) for v in ((a, y+prof, c), (a, y-d, c), (o_.x, y-d, o_.y), (o_.x, y+prof, o_.y))])
        for i in range(len(l)-1):
            for k in range(4): m = (k+1) % 4; bm.faces.new((an[i][k], an[i+1][k], an[i+1][m], an[i][m]))
        bm.faces.new(an[0]); bm.faces.new(an[-1]); F.ajoute(bm, mat)
    if genre == "fond":
        arc = [(lb, .55)] + [(lb*math.cos(math.pi*i/20), zs + lb*math.sin(math.pi*i/20)) for i in range(21)] + [(-lb, .55)]
        ruban(arc, .24, .13, "moulure", .30); ruban(arc, .10, .18, "moulure"); F.boite(-lb-.3, lb+.3, y+.3, y-.30, .47, .56, "pierre"); F.boite(-lb-.2, lb+.2, y, y-.10, 0, .47, "boiserie")
        for a in (-1.53, -.51, .51, 1.53): F.boite(a-.03, a+.03, y+.10, y+.16, .55, zs, "metal")
        for c in (1.38, 2.21, zs): F.boite(-lb, lb, y+.10, y+.16, c-.03, c+.03, "metal")
        for i in range(1, 6):
            t = math.pi*i/6; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); F.ajoute(bm, "metal", Matrix.Translation((0, y+.13, zs)) @ Matrix.Rotation(-t, 4, "Y") @ Matrix.Translation((lb/2+.4, 0, 0)) @ Matrix.Diagonal((lb-.8, .06, .05, 1)))
        ruban([(.82*math.cos(math.pi*i/14), zs + .82*math.sin(math.pi*i/14)) for i in range(15)], .05, -.10, "metal", .16)
    else:
        F.boite(-lb, lb, y+.16, y+.10, 0, zs, "bois"); F.boite(-.012, .012, y+.10, y+.085, 0, zs, "metal")
        for s in (1, -1):
            for z0, z1 in ((.22, 1.12), (1.28, 2.30), (2.46, 3.14)):
                a, b = s*.16, s*(lb-.16); F.boite(a, b, y+.10, y+.075, z0, z1, "bois", .02); F.boite(a+s*.08, b-s*.08, y+.075, y+.055, z0+.08, z1-.08, "bois", .02)
            F.boite(s*.07, s*.10, y+.10, y+.02, 1.05, 1.40, "laiton", .008)
            F.boite(s*lb, s*(lb+.22), y+.16, y-.12, 0, zs+.20, "moulure"); F.boite(s*(lb-.02), s*(lb+.26), y, y-.16, 0, .22, "moulure")
        F.boite(-lb-.22, lb+.22, y+.16, y-.12, zs, zs+.22, "moulure"); F.boite(-lb-.34, lb+.34, y, y-.26, zs+.22, zs+.32, "moulure")
    return F

def cadres():
    """Cadres étirables : ouverture d'un mètre de côté ; le site écarte les angles à la taille du tableau."""
    prof = dict(cadre_bois=([(0,.030),(.018,.052),(.045,.050),(.070,.078),(.105,.085),(.128,.060),(.135,0)], "bois"), cadre_or=([(0,.026),(.014,.046),(.032,.044),(.050,.072),(.078,.105),(.112,.112),(.138,.088),(.158,.092),(.170,.050),(.172,0)], "laiton"), cadre_noir=([(0,.045),(.004,.050),(.030,.050),(.034,.045),(.034,0)], "metal")); O = []
    for nom, (pr, mat) in prof.items():
        F = Forme(); bm = bmesh.new(); A = [[bm.verts.new((sx*(.5+d), -h, sz*(.5+d))) for d, h in pr] for sx, sz in ((1,1),(-1,1),(-1,-1),(1,-1))]
        for k in range(4):
            for i in range(len(pr)-1): l = (k+1) % 4; bm.faces.new((A[k][i], A[l][i], A[l][i+1], A[k][i+1]))
        F.ajoute(bm, mat)
        if nom == "cadre_or":   # feuilles d'angle et fleuron au milieu des côtés
            def feuille(c, ang, l, e):
                bm = bmesh.new(); v = [bm.verts.new(p) for p in ((0,-.10,0), (l*.45,-.118,e), (l,-.10,0), (l*.45,-.118,-e), (l*.42,-.142,0))]
                for t in ((0,1,4),(1,2,4),(2,3,4),(3,0,4)): bm.faces.new([v[i] for i in t])
                F.ajoute(bm, "laiton", Matrix.Translation((c[0], 0, c[1])) @ Matrix.Rotation(-ang, 4, "Y"), norm=False)
            for sx, sz in ((1,1),(-1,1),(-1,-1),(1,-1)):
                o_ = (sx*.585, sz*.585); base = math.atan2(sz, sx)
                for d in (0, 2.0, -2.0, 2.65, -2.65): feuille(o_, base + d, .13 if d else .10, .032)
            for c, ang in (((0,.585),0), ((0,-.585),0), ((.585,0),math.pi/2), ((-.585,0),math.pi/2)):
                for d in (0, math.pi, .7, math.pi-.7, -.7, math.pi+.7): feuille(c, ang + d, .12 if abs(math.sin(d)) < .1 else .08, .026)
        o = F.objet(nom); O.append(o)
    return O

def mobilier():
    O = []; F = Forme()   # banc capitonné
    F.boite(-.32,.32,-1.05,1.05,.36,.41,"bois",.012)
    for i in range(4): a = -1.02 + i*.51; F.boite(-.30,.30,a+.012,a+.498,.41,.50,"mur",.03)
    for sy in (-1, 1):
        for sx in (-1, 1): F.boite(sx*.27-.028, sx*.27+.028, sy*.86-.028, sy*.86+.028, 0, .36, "laiton")
        F.boite(-.27,.27,sy*.86-.012,sy*.86+.012,.10,.125,"laiton")
    O.append(F.objet("banc")); F = Forme()   # socle
    F.boite(-.46,.46,-.46,.46,0,.10,"moulure",.015); F.boite(-.40,.40,-.40,.40,.10,.16,"moulure",.02); F.boite(-.35,.35,-.35,.35,.16,.86,"moulure",.01); F.boite(-.39,.39,-.39,.39,.86,.91,"moulure",.015); F.boite(-.43,.43,-.43,.43,.91,.97,"moulure",.015); F.boite(-.17,.17,-.362,-.35,.46,.60,"laiton",.004)
    O.append(F.objet("socle"))
    with bpy.data.libraries.load(os.path.join(SORTIE, "renard_sentier.blend")) as (d, v): v.objects = ["Renard", "Squelette"]
    r, a = v.objects; [bpy.context.collection.objects.link(o) for o in v.objects]; sys.path.insert(0, ICI)
    from mathutils import Euler; CH = Matrix(((1,0,0),(0,0,-1),(0,1,0)))
    ASSIS = dict(corps=(-.72,0,0), _corps=(0,0,-.128), avant=(-.12,0,0), tete=(.66,.28,0), patte_ar_1=(-.60,0,.20), patte_ar_2=(-.60,0,-.20), patte_ar_1_bas=(1.05,0,0), patte_ar_2_bas=(1.05,0,0), patte_av_1=(.80,0,0), patte_av_2=(.80,0,0), patte_av_1_bas=(.04,0,0), patte_av_2_bas=(.04,0,0), queue_1=(.95,1.1,0), queue_2=(.3,.8,0))   # le renard du Sentier, assis
    for q in a.pose.bones: q.rotation_mode = "QUATERNION"; B_ = q.bone.matrix_local.to_3x3(); q.rotation_quaternion = (B_.transposed() @ CH @ Euler(ASSIS.get(q.name, (0,0,0)), "XYZ").to_matrix() @ CH.transposed() @ B_).to_quaternion(); q.location = B_.transposed() @ Vector(ASSIS.get("_"+q.name, (0,0,0)))
    bpy.context.view_layer.update(); bm = bmesh.new(); bm.from_mesh(r.evaluated_get(bpy.context.evaluated_depsgraph_get()).data); z = min(v.co.z for v in bm.verts); y = sum(v.co.y for v in bm.verts)/len(bm.verts)
    F = Forme(); F.ajoute(bm, "laiton", Matrix.Scale(1.05, 4) @ Matrix.Translation((0, -y, -z)), norm=False); [bpy.data.objects.remove(o) for o in (r, a)]; O.append(F.objet("statue")); F = Forme()   # laurier en pot
    bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=10, radius1=.20, radius2=.27, depth=.42, cap_ends=True); F.ajoute(bm, "pierre", Matrix.Translation((0,0,.21))); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=6, radius1=.03, radius2=.025, depth=.8, cap_ends=True); F.ajoute(bm, "bois", Matrix.Translation((0,0,.8)))
    for x_, y_, z_, r_ in ((0,0,1.45,.36), (.16,.08,1.28,.24), (-.15,-.1,1.32,.26), (.02,-.12,1.70,.22)):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r_); [setattr(v, "co", v.co*random.uniform(.88, 1.10)) for v in bm.verts]; F.ajoute(bm, "boiserie", Matrix.Translation((x_, y_, z_)))
    O.append(F.objet("laurier")); return O

def foret():
    """Paysage derrière la baie : collines et sapins à facettes, couleurs par face (matériaux « vert_n », du plus lointain au plus proche)."""
    for i, c in enumerate([(.55,.66,.52), (.38,.54,.40), (.22,.42,.29), (.10,.28,.19), (.055,.19,.13)]):
        if f"vert_{i}" not in MAT: m = bpy.data.materials.new(f"vert_{i}"); m.use_nodes = True; next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (*c, 1); MAT[f"vert_{i}"] = m
    F = Forme(); rnd = random.Random(5)
    for k, (d, h, amp) in enumerate([(24, 2.6, 1.3), (17, 1.4, .8), (11.5, .5, .5), (7, -.1, .25)]):
        n = 26; larg = d*1.25; xs = [-larg + 2*larg*i/n for i in range(n+1)]; hs = [h + amp*math.sin(i*.55 + k*2.1) + rnd.uniform(-.2, .2)*amp for i in range(n+1)]; bm = bmesh.new(); a = [bm.verts.new((x, d, z)) for x, z in zip(xs, hs)]; b = [bm.verts.new((x, d-1.5, -3)) for x in xs]
        for i in range(n): bm.faces.new((b[i], b[i+1], a[i+1])); bm.faces.new((b[i], a[i+1], a[i]))
        F.ajoute(bm, lambda f, k=k: f"vert_{min(4, k + (f.index % 3 == 0))}", norm=False)
        for _ in range((16, 16, 13, 8)[k]):
            i = rnd.randrange(1, n); x = xs[i] + rnd.uniform(-.5, .5)
            if k == 3 and abs(x) < 1.6: continue
            t = rnd.uniform(.8, 1.35) * (1.5, 1.5, 1.7, 2.1)[k]; z0 = hs[i] - .35
            for e, (zb, zh, r) in enumerate([(.12,.52,.30), (.34,.76,.235), (.58,1,.165)]):
                m = 8; bm = bmesh.new(); s_ = bm.verts.new((0, 0, zh*t)); c = [bm.verts.new((r*t*math.cos(2*math.pi*j/m + e)*(1.08 if j % 2 else .9), r*t*math.sin(2*math.pi*j/m + e), zb*t - (.03*t if j % 2 else 0))) for j in range(m)]
                for j in range(m): bm.faces.new((s_, c[j], c[(j+1) % m]))
                F.ajoute(bm, lambda f, k=k: f"vert_{min(4, k + (1 if f.normal.x > 0 else 0))}", Matrix.Translation((x, d-.4, z0)))
    return F.objet("foret")

MODULES = dict(travee=lambda: travee(B), fond=lambda: bout("fond"), entree=lambda: bout("entree"))
def eclairage(nuit, tableaux):
    sc = bpy.context.scene; w = bpy.data.worlds.new("Ciel"); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (.10,.16,.34,1) if nuit else (.80,.90,1,1); b.inputs[1].default_value = .35 if nuit else 1.9
    if not nuit: l = bpy.data.lights.new("Soleil", "SUN"); l.energy = 5.5; l.angle = .02; l.color = (1,.93,.80); o = bpy.data.objects.new("Soleil", l); o.rotation_euler = (math.radians(-14), math.radians(-24), 0); bpy.context.collection.objects.link(o)
    for y in tableaux:
        for s in (1, -1):
            l = bpy.data.lights.new("Tableau", "AREA"); l.shape = "RECTANGLE"; l.size = 1.1; l.size_y = .07; l.energy = 34 if nuit else 15; l.color = (1,.80,.55); o = bpy.data.objects.new("Tableau", l); o.location = (s*(W/2-.43), y, 3.13); o.rotation_euler = (0, s*math.radians(16), math.pi/2 if False else 0); o.rotation_euler = Vector((-s*.30, 0, 1)).to_track_quat("Z", "X").to_euler(); l.size, l.size_y = .07, 1.1; bpy.context.collection.objects.link(o)
        for dy in (-B/2, B/2):
            for s in (1, -1): l = bpy.data.lights.new("Applique", "POINT"); l.energy = 9 if nuit else 3; l.shadow_soft_size = .09; l.color = (1,.76,.48); o = bpy.data.objects.new("Applique", l); o.location = (s*(W/2-.42), y+dy, 2.98); bpy.context.collection.objects.link(o)
def cycles(n):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = n; sc.cycles.use_denoising = True; pr = bpy.context.preferences.addons["cycles"].preferences; carte = "CPU"
    for t in ("ONEAPI", "OPTIX", "CUDA", "HIP"):
        try:
            pr.compute_device_type = t; pr.get_devices()
            if any(d.type == t for d in pr.devices): [setattr(d, "use", d.type == t) for d in pr.devices]; sc.cycles.device = "GPU"; carte = t; break
        except TypeError: pass
    print("CARTE", carte); sc.view_settings.view_transform = "Standard"

if ARG[0] == "essai":
    nuit = "nuit" in ARG; T = travee(B).objet("travee")
    for k in (1, 2): o = T.copy(); o.location.y = B*k; bpy.context.collection.objects.link(o)
    f = bout("fond").objet("fond"); f.location.y = B*2.5 + E/2; e = bout("entree").objet("entree"); e.rotation_euler.z = math.pi; e.location.y = -B/2 - E/2; fo = foret(); fo.location.y = B*2.5 + E
    C = cadres(); M = {o.name: o for o in mobilier()}; M["banc"].location = (0, B/2, 0); M["socle"].location = M["statue"].location = (0, B*1.5, 0); M["statue"].location.z = .97; M["laurier"].location = (3.7, B*2.5+2.3, 0)
    for k in range(3):
        for s in (1, -1): o = C[(k + (s > 0)) % 3].copy(); o.data = o.data.copy(); bpy.context.collection.objects.link(o); o.location = (s*(W/2-.01), B*k, 1.9); o.rotation_euler.z = -s*math.pi/2; [setattr(v, "co", Vector((v.co.x + math.copysign(.6, v.co.x)*(abs(v.co.x) > .4), v.co.y, v.co.z + math.copysign(.25, v.co.z)*(abs(v.co.z) > .4)))) for v in o.data.vertices]
    for o in C: o.hide_render = True
    eclairage(nuit, [0, B, 2*B]); cycles(48); sc = bpy.context.scene; ca = bpy.data.objects.new("C", bpy.data.cameras.new("C")); bpy.context.collection.objects.link(ca); sc.camera = ca; ca.data.lens_unit = "FOV"; ca.data.angle = math.radians(82); ca.location = (.6, -3.6, 1.65); ca.rotation_euler = (math.radians(93), 0, math.radians(2)); sc.render.resolution_x, sc.render.resolution_y = 1120, 640; sc.render.filepath = os.path.join(SORTIE, "vues", "salle_nuit.png" if nuit else "salle_jour.png"); bpy.ops.render.render(write_still=True)

if ARG[0] == "modeles":
    """Modèles pour le site, puis lumière de chaque module, de jour et de nuit, avec ses voisines autour."""
    import json, time
    O = {n: f().objet(n) for n, f in MODULES.items()}; INTERIEUR = False; autres = cadres() + mobilier() + [foret()]
    for o in O.values():
        o.data.uv_layers.new(name="Lumiere"); o.data.uv_layers.active = o.data.uv_layers["Lumiere"]; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0012, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.export_scene.gltf(filepath=os.path.join(DEPOT, "musee.glb"), export_format="GLB", export_yup=True, export_animations=False, export_materials="EXPORT")
    print("FACES", {o.name: len(o.data.polygons) for o in [*O.values(), *autres]})
    if "seul" in ARG: sys.exit()   # modèles seulement : la lumière déjà calculée reste valable
    for o in [*O.values(), *autres]: o.hide_render = True
    fo = autres[-1]; cap = bpy.data.meshes.new("cap"); cap.from_pydata([(-6,0,-1),(6,0,-1),(6,0,8),(-6,0,8)], [], [(0,1,2,3)]); cap.materials.append(MAT["caisson"]); T = 2048
    for nuit in (False, True):
        for nom, o in O.items():
            if len(ARG) > 1 and nom not in ARG: continue   # « modeles fond entree » : seulement ces parties
            t0 = time.time(); sc = bpy.context.scene; tmp = []
            def pose(m, y, tour=0): c = m.copy(); c.location.y = y; c.rotation_euler.z = tour; c.hide_render = False; bpy.context.collection.objects.link(c); tmp.append(c)
            o.hide_render = False; av = set(bpy.data.objects)
            if nom == "travee": [pose(O["travee"], B*k) for k in (-2, -1, 1, 2)]; ys = [B*k for k in (-1, 0, 1)]; caps = (-2.5*B, 2.5*B)
            else: [pose(O["travee"], -E/2 - B/2 - B*k) for k in (0, 1, 2)]; ys = [-E/2 - B/2, -E/2 - B*1.5]; caps = (-E/2 - 3*B,)
            for y in caps: c = bpy.data.objects.new("cap", cap); c.location.y = y; bpy.context.collection.objects.link(c)
            if nom == "fond": pose(fo, E/2)
            eclairage(nuit, ys); cycles(400); sc.render.bake.margin = 6; sc.render.bake.use_pass_color = False; sc.cycles.use_denoising = False
            im = bpy.data.images.new("b", T, T, float_buffer=True, alpha=True); im.generated_color = (0,0,0,0); nn = []
            for m in o.data.materials: n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n; nn.append((m, n))
            bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
            bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=6, use_clear=False)
            px = np.empty(T*T*4, np.float32); im.pixels.foreach_get(px); np.save(os.path.join(SORTIE, "lumiere", f"{nom}_{'nuit' if nuit else 'jour'}.npy"), px.reshape(T, T, 4)[::-1].astype(np.float16)); print("LUMIERE", nom, nuit, round(time.time()-t0), "s", "max", float(np.percentile(px, 99.5)), flush=True)
            for m, n in nn: m.node_tree.nodes.remove(n)
            bpy.data.images.remove(im); [bpy.data.objects.remove(c) for c in set(bpy.data.objects) - av]; o.hide_render = True

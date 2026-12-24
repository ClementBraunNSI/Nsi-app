# Décor 3D du Sentier du Renard et poule, modélisés d'après les dessins 2D (public/images/foxtest/academy/2d).
#   python scripts/blender/palette.py puis  blender --background --python scripts/blender/decor.py
# Sorties : public/images/foxtest/academy/3d/decor.glb et poule.glb ; fichiers .blend et vues dans SORTIE (Bureau par défaut).
# Une seule texture : une colonne par teinte, une ligne par ambiance. Le jeu décale la texture pour changer de saison.
# Repère : X à droite, -Y vers la caméra, Z en haut. Une case du plateau = 1.
import bpy, bmesh, json, math, os, random
from mathutils import Vector, Matrix, noise
ICI = os.path.dirname(os.path.abspath(__file__)); MODELES = os.path.join(ICI, "../../public/images/foxtest/academy/3d")
SORTIE = os.environ.get("SORTIE", os.path.expanduser("~/Desktop/renard-blender")); os.makedirs(os.path.join(SORTIE, "vues"), exist_ok=True)
PAL = json.load(open(os.path.join(ICI, "palette.json"))); SAISONS = list(PAL); NOMS = list(PAL["ete"]); COL = {n: i for i, n in enumerate(NOMS)}
VX = Vector((1, 0, 0)); VZ = Vector((0, 0, 1)); LUM = Vector((-.45, -.5, .85)).normalized()

def scene_vide(): bpy.ops.wm.read_factory_settings(use_empty=True)
def materiau(nom, lignes):
    w, h = len(NOMS), len(lignes); im = bpy.data.images.new(nom, w, h); px = []
    for l in reversed(lignes):
        for n in NOMS: px += [c / 255 for c in l[n]] + [1]
    im.pixels = px; im.pack(); m = bpy.data.materials.new(nom); m.use_nodes = True; ns = m.node_tree.nodes
    b = next(x for x in ns if x.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = .95
    t = ns.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Closest"; m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    mp = ns.new("ShaderNodeMapping"); uv = ns.new("ShaderNodeUVMap"); m.node_tree.links.new(uv.outputs[0], mp.inputs[0]); m.node_tree.links.new(mp.outputs[0], t.inputs[0])
    return m

class Forme:
    """Facettes colorées : chaque face garde le nom de sa teinte."""
    def __init__(s): s.v, s.f, s.c = [], [], []
    def ajoute(s, bm, coul, M=None, centre=True):
        if M: bm.transform(M)
        if centre: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.verts.index_update(); k = len(s.v); s.v += [v.co.copy() for v in bm.verts]
        for f in bm.faces:
            f.normal_update(); s.f.append([k + v.index for v in f.verts]); s.c.append(coul(f) if callable(coul) else coul)
        bm.free(); return s
    def objet(s, nom, mat, lignes=5, parent=None, pivot=(0, 0, 0)):
        me = bpy.data.meshes.new(nom); me.from_pydata([v - Vector(pivot) for v in s.v], [], s.f); me.materials.append(mat); uv = me.uv_layers.new(name="UVMap")
        for p, c in zip(me.polygons, s.c):
            for l in p.loop_indices: uv.data[l].uv = ((COL[c] + .5) / len(NOMS), 1 - .5 / lignes)
        o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o); o.location = pivot
        if parent: o.parent = parent; o.location = Vector(pivot) - parent.location
        return o
def degrade(base, k, dur=.17, biais=0):
    """Teinte selon l'orientation de la facette, de la plus claire (vers la lumière) à la plus sombre."""
    def f(face):
        n = face.normal; d = n.dot(LUM) + biais + (noise.random() - .5) * 2 * dur
        return f"{base}{min(k-1, max(0, int((1.12 - d) / 1.7 * k)))}"
    return f
def ico(r, sub=1, ech=(1, 1, 1), pos=(0, 0, 0), bruit=0, graine=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        k = 1 + bruit * noise.noise(v.co * 1.7 + Vector((graine * 7.3, graine * 3.1, graine)))
        v.co = Vector((v.co.x * ech[0], v.co.y * ech[1], v.co.z * ech[2])) * r * k + Vector(pos)
    return bm
def coque(pts, fusion=.02):
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=list({e for e in r["geom_interior"] + r["geom_unused"] if isinstance(e, bmesh.types.BMVert)}), context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=fusion, verts=bm.verts, edges=bm.edges); return bm
def loft(anneaux, bouts=True):
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in a] for a in anneaux]; n = len(V[0])
    for i in range(len(V) - 1):
        for j in range(n):
            a, b, c, d = V[i][j], V[i][(j+1) % n], V[i+1][(j+1) % n], V[i+1][j]
            for t in ((a, b, c), (a, c, d)) if (i + j) % 2 else ((a, b, d), (b, c, d)): bm.faces.new(t)
    if bouts: bm.faces.new(V[0]); bm.faces.new(V[-1])
    return bm
def tube(chemin, rayons, n=6, tourne=0):
    an = []
    for i, p in enumerate(chemin):
        p = Vector(p); d = (Vector(chemin[min(i+1, len(chemin)-1)]) - Vector(chemin[max(i-1, 0)])).normalized(); q = VZ.rotation_difference(d)
        an.append([p + q @ Vector((math.cos(a), math.sin(a), 0)) * rayons[i] for a in [tourne + 2*math.pi*j/n for j in range(n)]])
    return loft(an)
def masse(boules, faces, voxel, graine=0, base=None):
    """Boules réunies en une seule peau, puis simplifiées : les grandes facettes irrégulières des dessins."""
    me = bpy.data.meshes.new("t"); bm = bmesh.new()
    for i, (x, y, z, r) in enumerate(boules):
        b = ico(r, 2, pos=(x, y, z), bruit=.16, graine=graine + i); t = bpy.data.meshes.new("b"); b.to_mesh(t); b.free(); bm.from_mesh(t)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    d = o.modifiers.new("d", "DECIMATE"); d.ratio = 1; dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons); d.ratio = min(1, faces / (n * 2)); dg.update()
    bm = bmesh.new(); bm.from_mesh(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data); bpy.data.objects.remove(o)
    if base is not None:
        for v in bm.verts: v.co.z = max(v.co.z, base)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004)
    bmesh.ops.triangulate(bm, faces=bm.faces); return bm

def corolle(F, pos, n, r, petale="petale", coeur="coeur0"):
    q = VZ.rotation_difference(Vector(n).normalized()); M = Matrix.Translation(pos) @ q.to_matrix().to_4x4()
    for i in range(5):
        a = 2*math.pi*i/5 + math.pi/2; R = Matrix.Rotation(a, 4, "Z"); bm = bmesh.new()
        p = [(.12, 0, .0), (.55, -.36, .10), (.92, -.24, .05), (1.02, .02, .0), (.88, .27, .05), (.52, .36, .10)]; vs = [bm.verts.new(Vector(x) * r) for x in p]; c = bm.verts.new(Vector((.55, 0, .16)) * r)
        for k in range(6): bm.faces.new((vs[k], vs[(k+1) % 6], c))
        F.ajoute(bm, lambda f, i=i: f"{petale}{1 if f.index in (0, 5) else 0}", M @ R, centre=False)
        bm = bmesh.new(); bm.faces.new([bm.verts.new(Vector(x) * r) for x in reversed(p)]); F.ajoute(bm, f"{petale}1", M @ R @ Matrix.Translation((0, 0, -.02*r)), centre=False)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=6, radius1=.27*r, radius2=.18*r, depth=.16*r, cap_ends=True); F.ajoute(bm, coeur, M @ Matrix.Translation((0, 0, .14*r)))

def construire(mat):
    noise.seed_set(4); random.seed(4); O = {}
    def fin(F, nom): O[nom] = F.objet(nom, mat); return O[nom]
    # Arbre : houppier rond à grandes facettes, tronc évasé et deux branches
    F = Forme(); F.ajoute(tube([(0,0,0), (.01,0,.10), (-.005,0,.26), (0,0,.46)], [.105, .066, .055, .05], 6), lambda f: "tronc0" if f.normal.dot(LUM) > .2 else "tronc1" if f.normal.dot(LUM) > -.3 else "tronc2")
    for s, z in ((-1, .24), (1, .27)): F.ajoute(tube([(s*.02,0,z-.03), (s*.10,-.01,z+.10), (s*.15,-.01,z+.20)], [.034, .026, .02], 5), "tronc1" if s < 0 else "tronc2")
    F.ajoute(masse([(0,0,.70,.31), (-.22,.02,.62,.22), (.23,-.02,.64,.22), (.02,-.18,.60,.22), (0,.19,.63,.22), (-.08,0,.88,.20), (.13,.03,.86,.19)], 170, .035, 1), degrade("feuille", 6)); fin(F, "arbre")
    # Sapin : quatre jupes en dents, qui se recouvrent
    F = Forme(); F.ajoute(tube([(0,0,0), (0,0,.24)], [.075, .055], 6), lambda f: "tronc0" if f.normal.dot(LUM) > .1 else "tronc2")
    for i, (z0, z1, r) in enumerate([(.17,.55,.335), (.37,.73,.265), (.56,.90,.20), (.74,1.10,.135)]):
        n = 14; bm = bmesh.new(); h = bm.verts.new((0, 0, z1)); a0 = i*.5; bas, mil = [], []
        for j in range(n):
            a = a0 + 2*math.pi*j/n; k = r * ((1.06 if j % 2 else .84) + random.uniform(-.05, .05)); bas.append(bm.verts.new((k*math.cos(a), k*math.sin(a), z0 + (-.035 if j % 2 else .03) + random.uniform(-.012, .012))))
            mil.append(bm.verts.new((r*.50*math.cos(a), r*.50*math.sin(a), z0 + (z1-z0)*.42)))
        c = bm.verts.new((0, 0, z0 + .07))
        for j in range(n):
            k = (j+1) % n
            if j % 2 == 0: bm.faces.new((h, mil[j], mil[(j+2) % n]))
            bm.faces.new((mil[j], bas[j], bas[k])); bm.faces.new((mil[j], bas[k], mil[k])); bm.faces.new((c, bas[k], bas[j]))
            if j % 2 == 0: bm.faces.new((mil[j], mil[k], mil[(j+2) % n]))
        F.ajoute(bm, lambda f: "sapin4" if f.normal.z < -.2 else degrade("sapin", 5, .16, .12)(f))
    fin(F, "sapin")
    # Buisson fleuri, posé à plat
    F = Forme(); F.ajoute(masse([(0,0,.17,.21), (-.20,.0,.12,.16), (.21,.01,.12,.17), (.03,-.12,.11,.15), (.06,.08,.19,.16)], 80, .032, 5, base=0), degrade("feuille", 6))
    for p, n in [((-.20,-.13,.22), (-.4,-.8,.6)), ((.02,-.22,.19), (0,-1,.45)), ((.24,-.12,.20), (.5,-.8,.5)), ((-.05,-.09,.37), (-.1,-.5,1)), ((.17,-.03,.35), (.4,-.3,1))]: corolle(F, p, n, .052)
    fin(F, "buisson")
    # Fleur, touffes, champignon, cailloux
    F = Forme(); F.ajoute(tube([(0,0,0), (.012,0,.10), (-.004,0,.19), (0,-.004,.27)], [.011, .010, .009, .008], 5), "tige1")
    for s, z in ((-1, .10), (1, .07)):
        bm = bmesh.new(); v = [bm.verts.new(p) for p in [(s*.006,0,z), (s*.055,-.022,z+.022), (s*.105,-.004,z+.062), (s*.050,.022,z+.045), (s*.056,-.002,z+.05)]]
        for t in ((0,1,4), (1,2,4), (2,3,4), (3,0,4), (0,3,2), (0,2,1)): bm.faces.new([v[i] for i in t])
        F.ajoute(bm, lambda f: "tige0" if f.normal.dot(LUM) > .2 else "tige2")
    corolle(F, (0, -.012, .285), (0, -.75, .8), .078); fin(F, "fleur")
    for nom, k in (("touffe", 1), ("touffe_petite", .7)):
        F = Forme()
        for i, (x, y, dx, dy, h) in enumerate([(-.045,0,-.075,-.01,.12), (-.025,-.012,-.035,-.02,.19), (0,.01,-.012,.02,.16), (.012,-.012,.03,-.02,.225), (.035,.005,.075,.0,.16), (.05,-.008,.085,-.02,.09), (-.055,.012,-.095,.01,.075)]):
            b = .017; pts = [(x-b,y-.006,0), (x+b,y-.006,0), (x,y+.012,0)]; m = [(x+dx*.38-b*.8,y+dy*.4-.005,h*.55), (x+dx*.38+b*.8,y+dy*.4-.005,h*.55), (x+dx*.38,y+dy*.4+.01,h*.55)]
            bm = bmesh.new(); a, c = [bm.verts.new(p) for p in pts], [bm.verts.new(p) for p in m]; t = bm.verts.new((x+dx, y+dy, h))
            for j in range(3): l = (j+1) % 3; bm.faces.new((a[j], a[l], c[l], c[j])); bm.faces.new((c[j], c[l], t))
            F.ajoute(bm, lambda f, i=i: f"herbe{min(3, (i*3) % 4 // 1 if f.normal.x < .3 else 3)}", Matrix.Scale(k, 4))
        fin(F, nom)
    F = Forme(); F.ajoute(tube([(0,0,0), (.004,0,.05), (0,0,.10)], [.030, .024, .026], 6), lambda f: "pied0" if f.normal.x < .3 else "pied1")
    prof = [(.03,.088), (.082,.095), (.078,.122), (.045,.157), (.012,.168)]; F.ajoute(loft([[(r*math.cos(a)*(1+.05*math.sin(3*a)), r*math.sin(a), z) for a in [2*math.pi*j/9 for j in range(9)]] for r, z in prof]), lambda f: "chapeau2" if f.normal.z < -.1 else degrade("chapeau", 3, .12)(f))
    for a, z, r in ((-1.9,.128,.013), (-1.2,.145,.010), (-.3,.126,.012), (2.6,.128,.012), (-2.6,.150,.010), (1.2,.13,.012), (0,.166,.012)):
        R = .072 if z < .14 else .05 if z < .16 else .0; n = Vector((math.cos(a)*(R > 0), math.sin(a)*(R > 0), .75)).normalized(); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=6, radius1=r, radius2=r*.7, depth=.008, cap_ends=True)
        F.ajoute(bm, "pois0", Matrix.Translation((R*math.cos(a), R*math.sin(a), z)) @ VZ.rotation_difference(n).to_matrix().to_4x4())
    fin(F, "champignon")
    F = Forme()
    for i, (x, y, r) in enumerate([(-.05,-.02,.058), (.055,.035,.042), (.06,-.05,.046)]): F.ajoute(ico(r, 1, (1.1,1,.72), (x, y, r*.45), .5, i+3), degrade("roche", 5))
    fin(F, "cailloux")
    # Rochers : silhouettes des dessins, l'un moussu
    def rocher(pts, nom, mousse):
        def c(f):
            m = f.calc_center_median()
            return degrade("mousse", 3, .15)(f) if mousse and f.normal.z > .1 and m.x < .06 and m.z > .30 else degrade("roche", 5, .10)(f)
        bm = coque(pts); bmesh.ops.triangulate(bm, faces=bm.faces); r = bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .30], cuts=1)
        for v in bm.verts: v.co += v.co.normalized() * .035 * noise.noise(v.co * 6)
        for v in bm.verts: v.co.z = max(0, v.co.z)
        bmesh.ops.triangulate(bm, faces=bm.faces); F = Forme(); F.ajoute(bm, c); return F
    A = [(-.40,-.05,.20), (-.36,-.22,.0), (-.10,-.36,.0), (.20,-.33,.0), (.40,-.12,.0), (.40,.10,.16), (.30,.26,.0), (-.10,.34,.0), (-.38,.16,.0), (-.30,-.20,.26), (-.02,-.30,.30), (.22,-.24,.28), (-.26,.10,.46), (-.06,-.10,.53), (-.08,.14,.56), (.14,-.06,.50), (.20,.10,.44), (.32,-.04,.32)]
    fin(rocher(A, "rocher_1", True), "rocher_1")
    B = [(-.42,-.02,.10), (-.36,-.22,.0), (-.06,-.34,.0), (.24,-.30,.0), (.42,-.05,.10), (.38,.20,.0), (0,.32,.0), (-.36,.20,.0), (-.30,-.14,.27), (-.06,-.24,.28), (.10,-.10,.46), (.28,-.05,.42), (.16,.12,.47), (-.12,.12,.34), (.38,.02,.26), (.26,-.24,.20)]
    fin(rocher(B, "rocher_2", False), "rocher_2")
    # Panneau : poteau et planche ébréchée ; le jeu écrit le mot sur « panneau_texte »
    F = Forme(); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); F.ajoute(bm, lambda f: "bois1" if f.normal.y < -.5 else "bois3", Matrix.Translation((0,.02,.40)) @ Matrix.Diagonal((.085,.06,.80,1)))
    c = [(-.33,.44), (-.335,.52), (-.27,.53), (-.33,.545), (-.325,.66), (-.25,.67), (-.33,.685), (-.33,.775), (.32,.77), (.325,.68), (.25,.665), (.325,.65), (.32,.535), (.26,.525), (.325,.51), (.32,.435)]
    bm = bmesh.new(); a, d = [bm.verts.new((x, -.055, z)) for x, z in c], [bm.verts.new((x, -.005, z)) for x, z in c]; bm.faces.new(a); bm.faces.new(d[::-1])
    for i in range(len(c)): j = (i+1) % len(c); bm.faces.new((a[i], d[i], d[j], a[j]))
    F.ajoute(bm, lambda f: "bois1" if f.normal.y < -.5 else "bois0" if f.normal.z > .4 else "bois3"); fin(F, "panneau")
    # Nid : brins entrelacés autour d'un creux, trois œufs
    F = Forme(); n = 12; an = lambda r, z: [(r*math.cos(2*math.pi*j/n), r*math.sin(2*math.pi*j/n), z) for j in range(n)]
    F.ajoute(loft([an(.24,0), an(.36,.08), an(.37,.16), an(.29,.17), an(.20,.07)]), lambda f: "paille3" if f.calc_center_median().xy.length < .31 else "paille2")
    for i in range(96):
        a = random.uniform(0, 2*math.pi); e = random.choice((0, 1, 2, 3)); R, z = [(.335,.05), (.385,.10), (.385,.155), (.325,.185)][e]; l = random.uniform(.10, .20); t = random.uniform(-.5, .5) if e < 3 else random.uniform(-.2, .2)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            if v.co.x > 0: v.co.y *= .4; v.co.z *= .5
        M = Matrix.Translation((R*math.cos(a), R*math.sin(a), z)) @ Matrix.Rotation(a + math.pi/2 + random.uniform(-.25, .25), 4, "Z") @ Matrix.Rotation(t, 4, "Y") @ Matrix.Rotation(-.4 if e == 0 else .2, 4, "X") @ Matrix.Diagonal((l, .016, .026, 1))
        q = random.choice((0, 0, 1, 1, 2)); F.ajoute(bm, lambda f, q=q: f"paille{min(3, q + (f.normal.z < -.2))}", M)
    for x, y, r in ((-.09,-.05,.3), (.09,-.05,-.3), (0,.09,0)): F.ajoute(ico(.095, 2, (.86,.86,1.12), (0,0,0)), degrade("oeuf", 3, .05), Matrix.Translation((x, y, .13)) @ Matrix.Rotation(r, 4, "Y"))
    fin(F, "nid")
    # Nuages
    F = Forme(); F.ajoute(masse([(-.75,0,.0,.36), (-.35,.02,.18,.48), (.12,0,.34,.56), (.55,.0,.12,.44), (.95,0,-.02,.30), (.1,-.12,-.02,.5)], 110, .09, 11), degrade("nuage", 4)); fin(F, "nuage_1")
    F = Forme(); F.ajoute(masse([(-.70,0,.05,.42), (-.25,.05,.35,.52), (.35,0,.42,.60), (.80,0,.05,.42), (.05,-.1,-.12,.58)], 105, .09, 17), degrade("nuage", 4)); fin(F, "nuage_2")
    # Cases du plateau et pelouse du bord, à facettes
    def dalle(cote, h, base, graine):
        random.seed(graine); bm = bmesh.new(); m = cote/2; b = [(-m,-m), (-m*.2,-m), (m*.45,-m), (m,-m), (m,m*.1), (m,m), (m*.1,m), (-m*.5,m), (-m,m), (-m,m*.25)]; i = [(-m*.45,-m*.35), (m*.35,-m*.2), (m*.3,m*.45), (-m*.35,m*.4)]
        g = [bm.verts.new((x, y, 0)) for x, y in b]; k = [bm.verts.new((x + random.uniform(-.1,.1)*cote, y + random.uniform(-.1,.1)*cote, 0)) for x, y in i]; d = [bm.verts.new((v.co.x, v.co.y, -h)) for v in g]
        for t in ((g[0],g[1],k[0]), (g[1],k[1],k[0]), (g[1],g[2],k[1]), (g[2],g[3],g[4],k[1]), (g[4],k[2],k[1]), (g[4],g[5],k[2]), (g[5],g[6],k[2]), (g[6],k[3],k[2]), (g[6],g[7],k[3]), (g[7],g[8],g[9],k[3]), (g[9],k[0],k[3]), (g[9],g[0],k[0]), (k[0],k[1],k[2],k[3])): bm.faces.new(t)
        for j in range(10): l = (j+1) % 10; bm.faces.new((g[j], d[j], d[l], g[l]))
        cc = [random.choice((0, 1, 1, 2)) for _ in range(13)]
        F = Forme(); F.ajoute(bm, lambda f: f"{base}{cc[f.index % 13]}" if f.normal.z > .5 else "pelouse2"); return F
    for g in (1, 2, 3): fin(dalle(.97, .08, "claire", g), f"case_claire_{g}"); fin(dalle(.97, .08, "sombre", g + 7), f"case_sombre_{g}")
    for g in (1, 2): fin(dalle(1.0, .10, "pelouse", g + 20), f"pelouse_{g}")
    # Falaise : un mètre de bord, herbe qui déborde et terre où affleurent des pierres. Bouts nets : les mètres se raccordent.
    for g in (1, 2, 3):
        random.seed(g + 40); F = Forme(); xs = [-.5, -.36, -.2, -.06, .1, .24, .38, .5]; H = [0, -.16, -.34, -.52, -.66]; bm = bmesh.new(); G = []
        for j, z in enumerate(H):
            G.append([bm.verts.new((x, 0 if i in (0, 7) else -random.uniform(.0, .075) * (1 - j*.12), z + (0 if i in (0, 7) or j in (0,) else random.uniform(-.05, .05)))) for i, x in enumerate(xs)])
        for j in range(4):
            for i in range(7):
                a, b, c, d = G[j][i], G[j][i+1], G[j+1][i+1], G[j+1][i]
                for t in ((a, d, b), (b, d, c)) if (i + j + g) % 2 else ((a, d, c), (a, c, b)): bm.faces.new(t)
        F.ajoute(bm, lambda f: f"terre{min(4, max(0, int(1.4 - f.calc_center_median().z*3.2 + random.uniform(-.8, .9) - f.normal.z*1.2)))}", centre=False)
        for i in range(5): r = random.uniform(.03, .055); F.ajoute(ico(r, 1, (1.2,.8,.85), (random.uniform(-.38,.38), -.035, random.uniform(-.55,-.2)), .4, i+g*9), degrade("roche", 5))
        bm = bmesh.new(); hau, avt, bas = [], [], []; n = 13
        for i in range(n):
            x = -.5 + i/(n-1); e = i in (0, n-1); hau.append(bm.verts.new((x, .05, .014))); avt.append(bm.verts.new((x, -.085, .006))); bas.append(bm.verts.new((x, -.075, -.075 if e else (-.055 if i % 2 else -.145) + random.uniform(-.02, .02))))
        for i in range(n-1): bm.faces.new((hau[i], avt[i], avt[i+1], hau[i+1])); bm.faces.new((avt[i], bas[i], bas[i+1], avt[i+1]))
        F.ajoute(bm, lambda f: "bord0" if f.normal.z > .5 else f"bord{1 + f.index % 2}", centre=False); fin(F, f"falaise_{g}")
    F = Forme(); F.ajoute(coque([(-.075,-.075,0), (.0,-.085,0), (.0,.0,0), (-.085,0,0), (-.07,-.07,-.13), (0,-.07,-.09), (-.07,0,-.09), (-.02,-.02,.0)]), lambda f: "bord0" if f.normal.z > .5 else "bord1"); fin(F, "coin")
    # Dessous de l'île : pointe rocheuse, mise à l'échelle par le jeu (largeur et profondeur 1, hauteur 1)
    random.seed(8); an = []
    for z, k in ((0, 1), (-.16, .90), (-.34, .70), (-.55, .47), (-.78, .24), (-1, .05)):
        l = []
        for j in range(16):
            a = 2*math.pi*(j+.5)/16; c = 1/max(abs(math.cos(a)), abs(math.sin(a))); c = c + (1.12 - c) * min(1, -z*2.2); q = .5*k*c*(1 if z == 0 else random.uniform(.88, 1.10)); l.append((q*math.cos(a), q*math.sin(a), z + (0 if z in (0, -1) else random.uniform(-.045, .045))))
        an.append(l)
    F = Forme(); F.ajoute(loft(an), lambda f: f"terre{min(4, max(0, int(2.6 - f.normal.dot(LUM)*2.4 + random.uniform(-.5, .5))))}"); fin(F, "dessous")
    F = Forme(); F.ajoute(ico(.5, 1, (1,.9,.8), (0,0,0), .5, 2), degrade("terre", 5, .15)); fin(F, "motte")
    # Empreinte : coussinet et quatre doigts, à plat, orientée vers la caméra
    F = Forme()
    for pts in ([(-.045,.012), (-.05,.030), (-.028,.044), (.0,.036), (.028,.044), (.05,.030), (.045,.012), (.02,-.022), (-.02,-.022)], *[[(x + r*math.cos(a), y + 1.35*r*math.sin(a)) for a in [math.pi*k/3 for k in range(6)]] for x, y, r in ((-.055,-.026,.015), (-.021,-.056,.016), (.021,-.056,.016), (.055,-.026,.015))]):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); f.normal_update()
        if f.normal.z < 0: f.normal_flip()
        F.ajoute(bm, "patte0", centre=False)
    fin(F, "empreinte"); return O

# ---------- La poule : mesures prises sur la première pose du dessin (X, F vers le bec, H)
def poule(mat):
    S = .70 / 324; P = lambda p: Vector((p[0], -p[1], p[2])) * S; sym = lambda l: [q for x, f, h in l for q in ((x, f, h), (-x, f, h))]
    plume = degrade("plume", 5, .07)
    C = Forme(); C.ajoute(coque([P(p) for p in sym([(14,113,160), (26,98,116), (46,72,86), (54,80,165), (24,30,46), (24,-35,40), (42,-72,76), (72,2,118), (60,-6,178), (20,-62,200), (34,8,203), (26,-98,128), (40,64,206), (62,-52,112), (62,44,130)])]), plume)
    C.ajoute(coque([P(p) for p in sym([(18,-50,200), (30,-62,150), (4,-116,252), (3,-104,246), (6,-126,206), (20,-92,120)])]), plume); C.ajoute(coque([P(p) for p in sym([(4,-131,176), (12,-88,190), (16,-84,140), (5,-120,140)])]), plume); C.ajoute(coque([P(p) for p in sym([(5,-112,108), (16,-70,128), (18,-66,84)])]), plume)
    for s in (-1, 1):
        a = [(s*22,14,52), (s*22,16,20), (s*22,12,6)]; C.ajoute(tube([P(p) for p in a], [.017, .012, .011], 5), lambda f: "bec0" if f.normal.dot(LUM) > 0 else "bec1")
        for ang, l in ((-.5, 34), (0, 40), (.5, 34), (math.pi, 18)): dx, df = math.sin(ang), math.cos(ang); C.ajoute(coque([P(p) for p in [(s*22+dx*l, 12+df*l, 0), (s*22+dx*l, 12+df*l, 4), (s*22-df*5, 12+dx*5, 0), (s*22+df*5, 12-dx*5, 0), (s*22, 12, 13)]]), lambda f: "bec0" if f.normal.z > 0 else "bec1")
    corps = C.objet("corps", mat, 1)
    T = Forme(); an = []
    for f, h, rf, rx, inc in ((62,166,50,46,.35), (74,206,38,36,.25), (82,244,30,29,.1), (86,268,29,27,0), (82,290,17,15,0)): an.append([P((rx*math.sin(a), f + rf*math.cos(a), h - inc*rf*math.cos(a))) for a in [2*math.pi*(j+.5)/9 for j in range(9)]])
    T.ajoute(loft(an), plume); T.ajoute(coque([P(p) for p in sym([(8,108,268), (8,108,248), (1,146,256), (6,110,258)])]), lambda f: "bec0" if f.normal.z > 0 else "bec1")
    crete = [(112,288), (108,306), (96,303), (90,325), (78,310), (62,320), (58,304), (45,304), (50,284), (82,280)]; bm = bmesh.new(); g, d = [bm.verts.new(P((-7, f, h))) for f, h in crete], [bm.verts.new(P((7, f, h))) for f, h in crete]; bm.faces.new(g); bm.faces.new(d[::-1])
    for i in range(10): j = (i+1) % 10; bm.faces.new((g[i], d[i], d[j], g[j]))
    T.ajoute(bm, lambda f: "crete0" if f.normal.z > -.3 else "crete1")
    for s in (-1, 1):
        T.ajoute(coque([P(p) for p in [(s*2,116,250), (s*12,110,248), (s*3,122,230), (s*13,114,228), (s*7,112,214), (s*4,102,240)]]), "crete0" if s < 0 else "crete1")
        T.ajoute(coque([P(p) for p in [(s*27,96,277), (s*24,103,270), (s*27,96,263), (s*31,89,270), (s*20,96,270)]]), "oeil0")
    T.objet("tete", mat, 1, corps, P((0, 66, 190)))
    for s, nom in ((-1, "aile_g"), (1, "aile_d")):   # épaule en haut : le jeu lève l'aile en la tournant autour de l'axe du corps
        A = Forme(); pts = [(56,52,186), (66,58,160), (74,30,120), (76,-10,100), (72,-50,104), (60,-94,128), (58,-70,150), (56,-30,184), (68,10,190), (80,10,140), (78,-30,126)]
        A.ajoute(coque([P((s*x, f, h)) for x, f, h in pts]), plume); A.ajoute(coque([P((s*x, f, h)) for x, f, h in [(66,-40,112), (72,-46,100), (60,-104,112), (62,-88,130), (68,0,98)]]), lambda f: "plume3"); A.objet(nom, mat, 1, corps, P((s*56, 10, 184)))

def lumiere():
    sc = bpy.context.scene; w = bpy.data.worlds.new("Fond"); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (.86,.90,.92,1); b.inputs[1].default_value = .8
    so = bpy.data.objects.new("Soleil", bpy.data.lights.new("Soleil", "SUN")); so.data.energy = 2.2; so.rotation_euler = (.7, -.35, 0); bpy.context.collection.objects.link(so)
    c = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); bpy.context.collection.objects.link(c); sc.camera = c; c.data.type = "ORTHO"; sc.view_settings.view_transform = "Standard"
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try: sc.render.engine = e; break
        except TypeError: pass
def vue(nom, cible, d, ech, w=1400, h=800):
    sc = bpy.context.scene; c = sc.camera; c.data.ortho_scale = ech; c.location = Vector(cible) + Vector(d).normalized() * 9; c.rotation_euler = (Vector(cible) - c.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.filepath = os.path.join(SORTIE, "vues", nom); bpy.ops.render.render(write_still=True)
def exporte(f): bpy.ops.export_scene.gltf(filepath=os.path.join(MODELES, f), export_format="GLB", export_yup=True, export_animations=False, export_cameras=False, export_lights=False)

scene_vide(); mat = materiau("Decor", [PAL[s] for s in SAISONS]); O = construire(mat); exporte("decor.glb"); lumiere()
print("DECOR", {n: len(o.data.polygons) for n, o in O.items()})
pl = [("arbre",0,0), ("sapin",1,0), ("buisson",1.95,0), ("rocher_1",2.95,0), ("rocher_2",3.95,0), ("panneau",4.8,0), ("nid",0,-1.1), ("fleur",.6,-1.1), ("touffe",.95,-1.1), ("champignon",1.3,-1.1), ("cailloux",1.65,-1.1), ("empreinte",1.95,-1.1), ("case_claire_1",2.6,-1.1), ("case_sombre_2",3.6,-1.1), ("falaise_1",4.6,-1.1), ("nuage_1",.4,2.2), ("nuage_2",2.8,2.2), ("dessous",4.9,2.0)]
for o in O.values(): o.hide_render = True
for n, x, y in pl: O[n].hide_render = False; O[n].location = (x, y, .3 if n in ("falaise_1", "dessous") else 0)
for o in O.values(): o.hide_viewport = o.hide_render
vue("decor.png", (2.35, .1, .3), (0, -1, .75), 6.4)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SORTIE, "decor_sentier.blend"))
PLUME = dict(plume0=[250,244,228], plume1=[244,233,214], plume2=[232,217,201], plume3=[214,197,180], plume4=[192,173,157], bec0=[247,160,38], bec1=[222,132,28], crete0=[238,92,34], crete1=[212,64,34], oeil0=[34,24,26])
NOMS[:] = list(PLUME); COL.clear(); COL.update({n: i for i, n in enumerate(NOMS)}); scene_vide(); poule(materiau("Poule", [PLUME])); exporte("poule.glb"); lumiere()
for i, d in enumerate([(-1,-.05,.05), (0,-1,.1), (.8,-1,.6), (.7,1,.5)]): vue(f"poule_{i}.png", (0,0,.35), d, 1, 500, 500)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SORTIE, "poule_sentier.blend"))

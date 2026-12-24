# Renard du « Sentier du Renard » : modèle à facettes, squelette et export pour le jeu.
# Mesures prises sur la planche 2D (public/images/foxtest/academy/2d/renard.webp).
#   blender --background --python scripts/blender/renard.py
# Sorties : public/images/foxtest/academy/3d/renard.glb ; fichier .blend et vues dans SORTIE (Bureau par défaut).
# Repère de travail : (X vers sa gauche, F vers le museau, H vers le haut) ; Blender : (X, -F, H).
import bpy, bmesh, math, os
from mathutils import Vector
DEPOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images/foxtest/academy/3d")
ICI = os.environ.get("SORTIE", os.path.expanduser("~/Desktop/renard-blender")); S = 0.005 * 1.12
COUL = dict(clair="F08A2E", orange="E9701F", fonce="D4561F", rouge="BC3F20", blanc="FBF5E3", gris="DAD2C6", noir="261A1B", nez="1A1012")
NOMS = list(COUL)
bpy.ops.wm.read_factory_settings(use_empty=True)
def P(p): return Vector((p[0], -p[1], p[2])) * S

img = bpy.data.images.new("palette", 64, 8); px = [0.0] * (64 * 8 * 4)
for y in range(8):
    for x in range(64):
        h = COUL[NOMS[x // 8]]; i = (y * 64 + x) * 4
        px[i:i+4] = [int(h[k:k+2], 16) / 255 for k in (0, 2, 4)] + [1]
img.pixels = px; img.pack()
mat = bpy.data.materials.new("Renard"); mat.use_nodes = True; n = mat.node_tree.nodes
b = next(x for x in n if x.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = 0.9
t = n.new("ShaderNodeTexImage"); t.image = img; t.interpolation = "Closest"
mat.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])

V, F, C, W = [], [], [], []          # points, faces, couleur par face, os par point
def teinte(no):                      # l'orange suit l'orientation de la facette, comme sur le dessin
    return "clair" if no.z > .55 else "orange" if no.z > -.12 else "fonce" if no.z > -.6 else "rouge"
def piece(pts, faces, os_, couls=None, decal=False):
    """pts en repère de travail ; os_ : un nom, ou un nom par point ; couls : une couleur par face (None = teinte)."""
    bm = bmesh.new(); vs = [bm.verts.new(P(p)) for p in pts]; lay = bm.faces.layers.int.new("c")
    for k, f in enumerate(faces):
        fa = bm.faces.new([vs[i] for i in f]); fa[lay] = -1 if not couls or couls[k] is None else NOMS.index(couls[k])
    if not decal: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update(); base = len(V)
    for i, v in enumerate(bm.verts): V.append(v.co.copy()); W.append(os_ if isinstance(os_, str) else os_[i])
    for f in bm.faces:
        f.normal_update(); F.append([base + v.index for v in f.verts]); C.append(teinte(f.normal) if f[lay] < 0 else NOMS[f[lay]])
    bm.free()
def coque(pts, os_, coul=None):
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=list({e for e in r["geom_interior"] + r["geom_unused"] if isinstance(e, bmesh.types.BMVert)}), context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=.02, verts=bm.verts, edges=bm.edges)
    bm.verts.index_update(); fs = [[v.index for v in f.verts] for f in bm.faces]
    piece([tuple(v.co) for v in bm.verts], fs, os_, [coul] * len(fs) if coul else None); bm.free()
def loft(rings, os_, coul=lambda i, j: None):
    n = len(rings[0]); pts = [p for r in rings for p in r]; fs, cs = [], []
    for i in range(len(rings) - 1):
        for j in range(n):
            a, b_, c, d = i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j
            fs += [[a, b_, c], [a, c, d]] if (i + j) % 2 else [[a, b_, d], [b_, c, d]]; cs += [coul(i, j)] * 2
    fs += [list(range(n)), list(range((len(rings)-1)*n, len(rings)*n))]; cs += [coul(0, -1), coul(len(rings)-2, -1)]
    piece(pts, fs, os_ if isinstance(os_, str) else [o for o in os_ for _ in range(n)], cs)
def miroir(pts): return [(-x, f, h) for x, f, h in pts]

# --- Corps : anneaux de 8 points, du haut vers la gauche
def anneau(f, bas, haut, w, inc=0):
    m = bas + (haut - bas) * .62
    prof = [(-.42*w, haut), (.42*w, haut), (w, m), (.82*w, bas + (haut-bas)*.25), (.36*w, bas), (-.36*w, bas), (-.82*w, bas + (haut-bas)*.25), (-w, m)]
    return [(x, f + inc * (h - m), h) for x, h in prof]
loft([anneau(-46, 58, 78, 9), anneau(-38, 46, 86, 18), anneau(-12, 49, 85, 17.5), anneau(16, 42, 86, 20), anneau(36, 41, 87, 20), anneau(48, 50, 82, 13)], ["corps", "corps", "corps", "corps+avant", "avant", "avant"])   # le dos plie au milieu
# --- Cou et plastron blanc
def cou(th, tf, bh, bf, w, av=0, p=.34):
    pt = lambda x, k, a=0: (x, tf + (bf-tf)*k + a, th + (bh-th)*k)
    return [pt(-.4*w, 0), pt(.4*w, 0), pt(w, .42), pt(.86*w, .72, av*.6), pt(p*w, 1, av), pt(-p*w, 1, av), pt(-.86*w, .72, av*.6), pt(-w, .42)]
loft([cou(85, 26, 36, 47, 16.5, 0, .06), cou(91, 34, 54, 60, 18.5, 3), cou(101, 43, 70, 62, 14.5, 2), cou(110, 50, 80, 64, 11)], ["avant", "avant", "avant", "tete"],
     lambda i, j: ("gris" if i == 2 else "blanc") if j in (3, 4, 5) else None)
# --- Tête
T0,T1,R0,R1,O,I,N0,N1,CH,L,Q,M,D,D0,J,J0,K,K0 = range(18)
D_ = [(0,68,115),(8,67,114),(0,46,111),(11,45,108),(17,74,103.5),(5.5,87,99),(0,101,94.5),(3.4,100,93),(33,56,91),(15.5,78,92.5),(6.2,93,89),(4,100,86.5),(4,96,82),(0,97,81.5),(14,60,79.5),(0,60,78),(12,43,88),(0,43,85)]
t_f = [([T0,T1,I],"clair"),([T0,I,N0],"clair"),([N0,I,N1],"orange"),([T1,O,I],"orange"),([T1,R1,CH],"orange"),([T1,CH,O],"clair"),
       ([O,L,I],"rouge"),([I,L,Q],"rouge"),([I,Q,N1],"orange"),([O,CH,L],"orange"),([CH,J,L],"blanc"),([L,J,Q],"blanc"),([Q,J,D],"blanc"),([Q,D,M],"blanc"),([N1,Q,M],"blanc"),
       ([J,J0,D0,D],"gris"),([N0,N1,M,D,D0],"blanc"),([R0,R1,T1,T0],"clair"),([R1,K,CH],"fonce"),([CH,K,J],"gris"),([R0,K0,K,R1],"orange"),([K,K0,J0,J],"gris")]
axe = {T0, R0, N0, D0, J0, K0}; pts = list(D_); mi = {}
for i, p in enumerate(D_):
    if i in axe: mi[i] = i
    else: mi[i] = len(pts); pts.append((-p[0], p[1], p[2]))
piece(pts, [f for f, _ in t_f] + [[mi[i] for i in f] for f, _ in t_f], "tete", [c for _, c in t_f] * 2)
coque([(x, f, h) for x, f, h in [(-3.6,99,95.5),(3.6,99,95.5),(-2.4,103.5,95),(2.4,103.5,95),(-1.6,104,91.5),(1.6,104,91.5),(0,101,89.5),(-2.8,99,91),(2.8,99,91)]], "tete", "nez")
def decalque(tri, bary, coul, os_, dec):
    a, b_, c = map(Vector, tri); no = (b_-a).cross(c-a).normalized()
    if no.dot((a+b_+c)/3 - Vector((0, 62, 97))) < 0: no = -no
    q = [a*u + b_*v + c*w + no*dec for u, v, w in bary]
    for s in (1, -1):
        r = [(s*p.x, p.y, p.z) for p in q]; e = (P(r[1])-P(r[0])).cross(P(r[2])-P(r[0])); m_ = P((s*no.x, no.y, no.z))
        piece(r if e.dot(m_) > 0 else r[::-1], [list(range(len(r)))], os_(s), [coul], decal=True)
decalque([D_[O], D_[L], D_[I]], [(.78,.14,.08),(.40,.52,.08),(.14,.46,.40),(.32,.08,.60)], "noir", lambda s: "tete", .35)
# --- Oreilles
o = [(6.5,64,111),(20,56,102),(12,45,105),(25,52,134)]
for s, nom in ((1, "oreille_g"), (-1, "oreille_d")):
    piece([(s*x, f, h) for x, f, h in o], [[0,1,3],[1,2,3],[2,0,3],[0,2,1]], nom, ["orange","noir","noir","noir"])
decalque([o[0], o[1], o[3]], [(.60,.30,.10),(.16,.74,.10),(.08,.10,.82)], "noir", lambda s: "oreille_g" if s > 0 else "oreille_d", .5)
# --- Pattes : cuisse ou épaule, puis bas de patte noir et pied
def bas(x, etapes, pied):
    r = [[(x-w, f-p, h), (x+w, f-p, h), (x+w*1.05, f+p, h), (x-w*1.05, f+p, h)] for f, h, w, p in etapes]
    f, _, w, p = etapes[-1]
    return r, [(x-w*1.15, f-p, 0), (x+w*1.15, f-p, 0), (x+w*1.15, f+pied, 0), (x-w*1.15, f+pied, 0), (x-w, f-p, 6), (x+w, f-p, 6), (x+w*.95, f+pied*.8, 4.6), (x-w*.95, f+pied*.8, 4.6), (x+w, f+p, 7.5), (x-w, f+p, 7.5)]
for s, k in ((1, 1), (-1, 2)):
    ar = [(8,-40,67),(13,-38,66),(8,-14,67),(13,-17,66),(21.5,-32,62),(21,-20,56),(8,-8,54),(17,-8,52),(8,-44,52),(18.5,-43,50),(7,-36,27),(16.5,-36,27),(7,-24,29),(16,-24,29)]
    av = [(8,26,70),(13.5,28,70),(8,42,69),(13.5,41,69),(21.5,34,60),(20,24,54),(20,45,54),(8,22,50),(8,46,50),(7,33,27),(16,33,27),(7,44,27),(16,44,27)]
    coque([(s*x, f, h) for x, f, h in ar], f"patte_ar_{k}"); coque([(s*x, f, h) for x, f, h in av], f"patte_av_{k}")
    for nom, et in ((f"patte_ar_{k}_bas", [(-30,29,3.8,4.6),(-39,18,3.6,4.2),(-38,5,3.4,3.6)]), (f"patte_av_{k}_bas", [(38.5,29,3.8,4.4),(38,17,3.7,4),(38,5,3.5,3.6)])):
        r, pied = bas(11.6 * s, et, 10); loft(r, nom, lambda i, j: "noir"); coque(pied, nom, "noir")
# --- Queue : la pointe blanche commence en dents, comme sur le dessin
def tour(f, h, r, dents=0):
    out = []
    for j in range(8):
        a = math.pi/8 + j*math.pi/4; d = dents if j % 2 else -dents
        x, u = r*.92*math.sin(a), r*math.cos(a); out.append((x, f - u*.68 - d*.73, h + u*.73 - d*.68))   # anneau perpendiculaire à la queue
    return out
loft([tour(-36,75,6.5), tour(-46,63,12), tour(-60,48,16), tour(-76,34,16.5,4), tour(-90,23,12.5), tour(-101,16,6.5), tour(-109,12,.8)],
     ["queue_1"]*3 + ["queue_2"]*4, lambda i, j: None if i < 3 else ("gris" if j in (3, 4) else "blanc"))

# --- Assemblage, couleurs, squelette
me = bpy.data.meshes.new("Renard"); me.from_pydata(V, [], F); me.materials.append(mat); uv = me.uv_layers.new(name="UVMap")
for p, c in zip(me.polygons, C):
    for l in p.loop_indices: uv.data[l].uv = ((NOMS.index(c) + .5) / 8, .5)
ob = bpy.data.objects.new("Renard", me); bpy.context.collection.objects.link(ob)
OS = dict(corps=(None,(0,0,60)), avant=("corps",(0,6,66)), tete=("avant",(0,47,97)), oreille_g=("tete",(13,54,106)), oreille_d=("tete",(-13,54,106)), queue_1=("corps",(0,-36,75)), queue_2=("queue_1",(0,-60,48)))
for s, k in ((1, 1), (-1, 2)):
    OS[f"patte_ar_{k}"] = ("corps",(11.6*s,-28,66)); OS[f"patte_ar_{k}_bas"] = (f"patte_ar_{k}",(11.6*s,-30,30))
    OS[f"patte_av_{k}"] = ("avant",(11.6*s,35,66)); OS[f"patte_av_{k}_bas"] = (f"patte_av_{k}",(11.6*s,38.5,30))
arm = bpy.data.objects.new("Squelette", bpy.data.armatures.new("Squelette")); bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
for nom, (_, p) in OS.items():       # os verticaux : leur repère au repos est celui du monde, attendu par le jeu
    e = arm.data.edit_bones.new(nom); e.head = P(p); e.tail = P(p) + Vector((0, 0, .06)); e.roll = 0
for nom, (par, _) in OS.items():
    if par: arm.data.edit_bones[nom].parent = arm.data.edit_bones[par]
bpy.ops.object.mode_set(mode="OBJECT")
for nom in OS:
    g = ob.vertex_groups.new(name=nom)
    for i, w in enumerate(W):
        if nom in w.split("+"): g.add([i], 1 / len(w.split("+")), "REPLACE")
ob.parent = arm; ob.modifiers.new("Squelette", "ARMATURE").object = arm; arm.data.display_type = "STICK"
bpy.ops.export_scene.gltf(filepath=os.path.join(DEPOT, "renard.glb"), export_format="GLB", export_yup=True, export_animations=False, export_skins=True)

# --- Lumière, caméra, vues de contrôle
sc = bpy.context.scene; w = bpy.data.worlds.new("Fond"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.80, .86, .78, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .75
so = bpy.data.objects.new("Soleil", bpy.data.lights.new("Soleil", "SUN")); so.data.energy = 2.6; so.rotation_euler = (.75, .25, .6); bpy.context.collection.objects.link(so)
cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); bpy.context.collection.objects.link(cam); sc.camera = cam
sc.view_settings.view_transform = "Standard"; sc.render.resolution_x = sc.render.resolution_y = 560
for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try: sc.render.engine = e; break
    except TypeError: pass
c0 = P((0, -12, 66)); cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.42
def vue(nom, d):
    cam.location = c0 + Vector(d).normalized() * 4; cam.rotation_euler = (c0 - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(ICI, "vues", nom); bpy.ops.render.render(write_still=True)
for nom, d in (("1_face", (0,-1,.08)), ("2_profil", (1,0,.05)), ("3_dos", (0,1,.15)), ("4_trois_quarts", (.75,-1,.55)), ("5_jeu", (-.6,-.7,1.1))): vue(nom, d)
A = dict(patte_ar_1=-.45, patte_av_2=-.45, patte_ar_2=.45, patte_av_1=.45, patte_ar_1_bas=.4, patte_av_2_bas=.4); po = arm.pose.bones
for k, a in A.items(): po[k].rotation_mode = "XYZ"; po[k].rotation_euler.x = a
for k, e in (("queue_1", (0,.25,0)), ("queue_2", (0,.35,0)), ("tete", (.12,-.35,0))): po[k].rotation_mode = "XYZ"; po[k].rotation_euler = e
vue("6_marche", (1,-.45,.3))
for q in po: q.rotation_euler = (0, 0, 0)
cam.location = c0 + Vector((.75,-1,.55)).normalized() * 4; cam.rotation_euler = (c0 - cam.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ICI, "renard_sentier.blend")); print("FACES", len(F), "POINTS", len(V))

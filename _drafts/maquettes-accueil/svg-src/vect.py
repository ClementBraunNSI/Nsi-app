import numpy as np, cv2, json
from PIL import Image
from scipy import ndimage
S='/private/tmp/claude-501/-Users-clementbraun-Nsi-app/41e1dabb-1816-4de3-b61d-1c67b61e30d7/scratchpad/'
OX, OY = 1950, 420

def hexc(c): return '#%02x%02x%02x' % tuple(int(round(v)) for v in c)

def polys(mask, eps, minarea, scale=1.0, ox=0, oy=0):
    cnts, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cnts:
        a = cv2.contourArea(c)
        if a < minarea: continue
        ap = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
        if len(ap) < 3: continue
        pts = [(round(x * scale + ox), round(y * scale + oy)) for x, y in ap]
        out.append((a * scale * scale, pts))
    return out

# ---------- Renard ----------
lab = np.load(S+'svg/lab.npy'); cen = np.load(S+'svg/cen.npy'); fm = np.load(S+'svg/foxmask2.npy').astype(bool)
h, w = lab.shape
# couleurs du renard : on rabat les étiquettes parasites sur les couleurs principales
FOXCOL = {3: 'k', 5: 'o', 8: 'r', 12: 'ol', 0: 'cr', 9: 'g', 6: 'cr'}
L = lab.copy()
bad = fm & ~np.isin(L, list(FOXCOL))
# pixels de couleur hors palette dans le renard : étiquette du voisin le plus proche
good = fm & np.isin(L, list(FOXCOL))
idx = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True)
L[bad] = L[idx[0][bad], idx[1][bad]]
key = np.full(L.shape, '', dtype=object)

def zone(poly):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); return m.astype(bool)

Z = {
  'earL': zone([(596,166),(632,166),(680,235),(655,292),(612,292)]),
  'earR': zone([(664,302),(688,158),(714,158),(765,236),(742,302)]),
  'tail': zone([(778,872),(842,876),(930,868),(1000,836),(1080,806),(1140,776),(1232,770),(1232,1024),(778,1024)]),
  'head': zone([(520,150),(820,150),(818,300),(798,345),(760,380),(700,410),(640,432),(520,432)]),
}
part = np.full((h, w), 'body', dtype=object)
part[Z['head']] = 'head'
part[Z['earL']] = 'earL'; part[Z['earR']] = 'earR'
part[Z['tail'] & (L != 3)] = 'tail'
# œil : le noir de la tête autour de (635, 332)
eye = Z['head'] & (L == 3) & zone([(596,312),(676,312),(676,356),(596,356)])
part[eye] = 'eye'

fox = {}
colors = {}
for p in ['body', 'tail', 'head', 'earL', 'earR', 'eye']:
    items = []
    for lb, name in FOXCOL.items():
        m = fm & (L == lb) & (part == p)
        if not m.any(): continue
        # un peu de recouvrement pour masquer les jointures
        m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & cv2.dilate(fm.astype(np.uint8), np.ones((5,5),np.uint8)).astype(bool)
        for a, pts in polys(m, 1.6 if p in ('body', 'tail') else 2.2, 25 if p in ('body', 'tail', 'eye') else 90, 1.0, OX, OY):
            items.append((a, name, pts))
        colors[name] = hexc(cen[lb]) if name not in colors else colors[name]
    items.sort(key=lambda t: -t[0])
    fox[p] = [{'c': n, 'p': pts} for _, n, pts in items]
colors['cr'] = '#fbf4e6'
print('renard', {k: len(v) for k, v in fox.items()}, colors)

# ---------- Collines proches (les dunes lointaines sont dessinées à la main dans gen.py) ----------
bl = np.load(S+'svg/bglab.npy'); bc = np.load(S+'svg/bgcen.npy')
H, W = bl.shape  # 1024 x 1820, échelle 2
NEAR = [1, 5, 6, 7, 14]
yy, xx = np.mgrid[0:H, 0:W]
near = np.isin(bl, NEAR) & (yy >= 640)
n, cc, st, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), 8)
keep = np.zeros_like(near)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 2500: keep |= cc == i
near = keep
# le renard (en demi-échelle) est remplacé par la colline voisine
fmh = np.zeros((H, W), bool)
fs = cv2.resize(fm.astype(np.uint8), (w // 2, h // 2), interpolation=cv2.INTER_NEAREST).astype(bool)
fmh[OY//2:OY//2 + fs.shape[0], OX//2:OX//2 + fs.shape[1]] = fs
fmh = cv2.dilate(fmh.astype(np.uint8), np.ones((9,9),np.uint8)).astype(bool)
# socle : toute la colline proche, trous bouchés, partie cachée par le renard comprise
base = cv2.morphologyEx((near | (fmh & (yy > 640))).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25,25),np.uint8))
cnts,_ = cv2.findContours(base, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
bf = np.zeros_like(base); cv2.drawContours(bf, cnts, -1, 1, -1); base = bf.astype(bool) & (yy >= 600)
# sous le renard : la couleur de colline la plus proche
okc = near & ~fmh
bl2 = bl.copy()
idx = ndimage.distance_transform_edt(~okc, return_distances=False, return_indices=True)
fill = base & ~okc
bl2[fill] = bl[idx[0][fill], idx[1][fill]]
hills = []
for a, pts in polys(base, 1.4, 2000, 2.0, 0, 0):
    hills.append((1e12, '#f7c984', 'base', pts))
for lb in NEAR:
    m = base & (bl2 == lb)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7,7),np.uint8))
    m = cv2.dilate(m, np.ones((3,3),np.uint8)).astype(bool) & base
    for a, pts in polys(m, 1.4, 350, 2.0, 0, 0):
        hills.append((a, hexc(bc[lb]), int(lb), pts))
hills.sort(key=lambda t: -t[0])
print('collines', len(hills))
# disque
orig = np.asarray(Image.open(S+'accueil/brut/B2.jpg').convert('RGB')).astype(int)
col = orig[:, 2550]
json.dump({'fox': fox, 'foxColors': colors, 'hills': [{'c': c, 'l': l, 'p': p} for _, c, l, p in hills]}, open(S+'svg/scene.json', 'w'))
for y in range(300, 1700, 100): print('x2550 y', y, col[y])

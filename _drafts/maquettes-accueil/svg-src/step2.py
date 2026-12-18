import numpy as np, cv2
from PIL import Image
S = '/private/tmp/claude-501/-Users-clementbraun-Nsi-app/41e1dabb-1816-4de3-b61d-1c67b61e30d7/scratchpad/'
lab = np.load(S + 'svg/lab.npy'); cen = np.load(S + 'svg/cen.npy')
h, w = lab.shape
core = np.isin(lab, [3, 5, 8, 12]).astype(np.uint8)
n, cc, stats, _ = cv2.connectedComponentsWithStats(core, 8)
big = np.argmax(stats[1:, cv2.CC_STAT_AREA]) + 1
core = (cc == big).astype(np.uint8)
near = cv2.dilate(core, np.ones((9, 9), np.uint8))
mask = core.copy()
for L in (0, 9, 6):
    m = (lab == L).astype(np.uint8)
    n, cc, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    for i in range(1, n):
        x, y, ww, hh, a = stats[i]
        if x == 0 or y == 0 or x + ww >= w or y + hh >= h: continue
        comp = cc == i
        if (near[comp]).mean() > 0.02 or a < 4000:
            if (near & comp).any(): mask[comp] = 1
# remplir les trous
cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
full = np.zeros_like(mask); cv2.drawContours(full, cnts, -1, 1, -1)
full = cv2.morphologyEx(full, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
np.save(S + 'svg/foxmask.npy', full)
vis = cen.astype(np.uint8)[lab].copy(); vis[full == 0] = (40, 90, 160)
Image.fromarray(vis).resize((w // 2, h // 2)).save(S + 'svg/mask.png')
print(full.sum())

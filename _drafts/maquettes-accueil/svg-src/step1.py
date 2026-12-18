import numpy as np, cv2
from PIL import Image
S = '/private/tmp/claude-501/-Users-clementbraun-Nsi-app/41e1dabb-1816-4de3-b61d-1c67b61e30d7/scratchpad/'
im = Image.open(S + 'accueil/brut/B2.jpg').convert('RGB')
X0, Y0, X1, Y1 = 1950, 420, 3350, 1560
crop = np.asarray(im.crop((X0, Y0, X1, Y1))).astype(np.float32)
crop = cv2.bilateralFilter(crop, 9, 30, 9)
h, w, _ = crop.shape
# k-means sur les couleurs
Z = crop.reshape(-1, 3)
crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
_, lab, cen = cv2.kmeans(Z, 14, None, crit, 4, cv2.KMEANS_PP_CENTERS)
lab = lab.reshape(h, w).astype(np.uint8)
lab = cv2.medianBlur(lab, 7)
print('centres'); 
for i, c in enumerate(cen): print(i, [int(v) for v in c], int((lab == i).sum()))
np.save(S + 'svg/lab.npy', lab); np.save(S + 'svg/cen.npy', cen)
pal = cen.astype(np.uint8)[lab]
Image.fromarray(pal).resize((w // 2, h // 2)).save(S + 'svg/quant.png')

# Lumière du musée : tableaux bruts de musee.py (SORTIE/lumiere/*.npy) -> images légères pour le site.
#   python scripts/blender/lumiere_musee.py
import glob, json, os
import numpy as np
from PIL import Image, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); DEPOT = os.path.join(ICI, "../../public/images/chasse/musee")
SORTIE = os.environ.get("SORTIE", os.path.expanduser("~/Desktop/renard-blender")); gains = {}
for f in sorted(glob.glob(os.path.join(SORTIE, "lumiere", "*.npy"))):
    nom = os.path.basename(f)[:-4]; a = np.load(f).astype(np.float32); plein = a[..., 3] > .5; c = np.nan_to_num(a[..., :3])
    gain = float(np.clip(np.percentile(c[plein], 99.3), .4, 3.2)); x = np.clip(c / gain, 0, 1); x = np.where(x <= .0031308, x*12.92, 1.055*np.power(np.maximum(x, 1e-6), 1/2.4) - .055)
    x[~plein] = np.median(x[plein], axis=0)   # le vide entre les pièces : une teinte moyenne, pour ne pas tacher les bords
    im = Image.fromarray((x*255 + .5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)); im.save(os.path.join(DEPOT, nom + ".webp"), quality=84, method=6); gains[nom] = round(gain, 3); print(nom, gain, os.path.getsize(os.path.join(DEPOT, nom + ".webp")) // 1024, "Ko")
json.dump(gains, open(os.path.join(DEPOT, "lumiere.json"), "w"))

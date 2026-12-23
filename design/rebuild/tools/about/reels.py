# What the cinema of About shows, 1.224 : 1: four of the organisation's own photographs, one to each part of what is said, each as much of
# it as that shape holds (never less than .61 of it). python reels.py <repository> <folder for the files>
import os, sys, cv2, numpy as np
from PIL import Image, ImageOps
REPO, OUT = sys.argv[1:3]; A = 1.224; D = os.path.join(REPO, 'public/images/_originals')
REELS = [('team', 'AboutImage1', .375), ('circle', 'AboutImage2', .25), ('rope', 'home-youth', .06), ('lake', 'hero-1', None)]
for name, f, top in REELS:
    a = np.array(ImageOps.exif_transpose(Image.open(f'{D}/{f}.jpg')).convert('RGB')); h, w = a.shape[:2]
    if w / h > A: k = round(h * A); x = round((w - k) * .30); a = a[:, x:x + k]
    else: k = round(w / A); y = round(h * top); y = min(y, h - k); a = a[y:y + k]
    for px, q in ((960, 74), (1536, 72)):
        i = Image.fromarray(cv2.resize(a, (px, round(px / A)), interpolation=cv2.INTER_AREA)); p = os.path.join(OUT, f'reel-{name}-{px}.webp'); i.save(p, 'WEBP', quality=q, method=6); print(os.path.basename(p), i.size, os.path.getsize(p) // 1024, 'KB')

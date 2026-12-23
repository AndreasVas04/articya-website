# What the cinema of About shows, 1.224 : 1: seven of the organisation's own photographs, each as much of it as that shape holds (never
# less than .61 of it), the one that is wider than that whole. python reels.py <repository> <folder for the files>
import os, sys, cv2, numpy as np
from PIL import Image, ImageOps
REPO, OUT = sys.argv[1:3]; A = 1.224; D = os.path.join(REPO, 'public/images/_originals')
REELS = [('team', 'AboutImage1', .375), ('circle', 'AboutImage2', .25), ('game', 'home-training', .02), ('lake', 'hero-1', None), ('rocks', 'hero-3', None), ('road', 'hero-2', .22), ('rope', 'home-youth', .52)]
for name, f, top in REELS:
    a = np.array(ImageOps.exif_transpose(Image.open(f'{D}/{f}.jpg')).convert('RGB')); h, w = a.shape[:2]
    if w / h > 1.8: b = np.zeros((round(w / A), w, 3), np.uint8); y = (b.shape[0] - h) // 2; b[y:y + h] = a; a = b                       # all of it, between two dark bands
    elif w / h > A: k = round(h * A); x = round((w - k) * .30); a = a[:, x:x + k]
    else: k = round(w / A); y = round(h * top); y = min(y, h - k); a = a[y:y + k]
    for px, q in ((960, 74), (1536, 72)):
        i = Image.fromarray(cv2.resize(a, (px, round(px / A)), interpolation=cv2.INTER_AREA)); p = os.path.join(OUT, f'reel-{name}-{px}.webp'); i.save(p, 'WEBP', quality=q, method=6); print(os.path.basename(p), i.size, os.path.getsize(p) // 1024, 'KB')

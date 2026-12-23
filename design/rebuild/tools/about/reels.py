# What the cinema of About shows, 6 : 5: the organisation's own photographs, each as much of it as that shape holds (never less than .625 of
# it). python reels.py <repository> <folder for the files>. Prints the light each throws to its left and to its right. And all but the first small in
# one file, one under another, which is there from the start: a picture that is asked for before its own file has come is shown from it.
import os, sys, cv2, numpy as np
from PIL import Image, ImageOps
REPO, OUT = sys.argv[1:3]; A = 1.2; D = os.path.join(REPO, 'public/images/_originals')
REELS = [('team', 'AboutImage1', .68), ('circle', 'AboutImage2', .60), ('rope', 'home-youth', .46), ('road', 'hero-2', .43)]     # where the middle of the crop is, down the photograph
small = []
for name, f, mid in REELS:
    a = np.array(ImageOps.exif_transpose(Image.open(f'{D}/{f}.jpg')).convert('RGB')); h, w = a.shape[:2]
    if w / h > A: k = round(h * A); x = round((w - k) * .30); c = a[:, x:x + k]
    else: k = round(w / A); y = int(np.clip(round(h * mid - k / 2), 0, h - k)); c = a[y:y + k]
    for px, q in ((1080, 80), (1536, 78)) if name != 'road' else ((1080, 72), (1536, 68)):      # (leaves cost more than anything else, and show it least)
        i = Image.fromarray(cv2.resize(c, (px, round(px / A)), interpolation=cv2.INTER_AREA)); p = os.path.join(OUT, f'reel-{name}-{px}.webp'); i.save(p, 'WEBP', quality=q, method=6); print(os.path.basename(p), i.size, os.path.getsize(p) // 1024, 'KB')
    l = (cv2.resize(c, (64, 54), interpolation=cv2.INTER_AREA).astype(np.float32) / 255) ** 2.2; print(' ', name, 'of the photograph %.3f' % (c.shape[0] * c.shape[1] / (w * h)), 'left', [round(float(v), 3) for v in l[:, :32].mean((0, 1))], 'right', [round(float(v), 3) for v in l[:, 32:].mean((0, 1))])
    small.append(cv2.resize(c, (360, 300), interpolation=cv2.INTER_AREA))
p = os.path.join(OUT, 'reels-small.webp'); Image.fromarray(np.vstack(small[1:])).save(p, 'WEBP', quality=58, method=6); print(os.path.basename(p), os.path.getsize(p) // 1024, 'KB')

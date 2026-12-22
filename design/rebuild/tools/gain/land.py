# IMG_3004 (the Gerês, a lake) parted into three: its near plants, its land, its sky. At rest the three laid together are
# the photograph. The two mattes are kept (mattes/, full size, 8 bits: near from row 2140, land from row 1790; under
# their last rows all is solid). How they were made: the README.
# python land.py <repository> <folder for the files>        (numpy, opencv-python, pillow, pymatting; some minutes)
import os, sys
import cv2, numpy as np
from PIL import Image
from pymatting import estimate_foreground_ml
REPO, OUT = sys.argv[1:3]
HERE = os.path.dirname(os.path.abspath(__file__))
I = cv2.imread(os.path.join(REPO, 'public/images/_originals/pt/IMG_3004.jpg')).astype(np.float64) / 255
H, W = I.shape[:2]
NEAR, FAR, FOOT, SKY = 2140, 1790, 3300, 2300             # the first rows of the near and far files, the far's last, the sky's last
el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
def matte(name, y0):
    m = np.asarray(Image.open(os.path.join(HERE, 'mattes', name))).astype(np.float64) / 255
    a = np.ones((H, W)); a[:y0] = 0; a[y0:y0 + m.shape[0]] = m
    return a
an = matte('near.png', NEAR); al = np.maximum(matte('land.png', FAR), an)

# colours known in places, carried out over the rest: a pyramid of what is known
def spread(c, known):
    lv = [(c * known[..., None], known.astype(np.float64))]
    while min(lv[-1][1].shape) > 4:
        a, w = lv[-1]; lv.append((cv2.resize(a, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.resize(w, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)))
    a, w = lv[-1]; f = a / np.maximum(w, 1e-6)[..., None]
    for a, w in lv[-2::-1]:
        up = cv2.resize(f, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR); ww = np.clip(w, 0, 1)[..., None]
        f = np.where(ww > 1e-6, (a / np.maximum(w, 1e-6)[..., None]) * ww + up * (1 - ww), up)
    return f
# a layer's own colour where it is half there
def own(a):
    F = I.copy(); b = (a > 0) & (a < 1); ys = np.where(b.any(1))[0]; y0, y1 = max(0, ys.min() - 4), ys.max() + 5
    f = estimate_foreground_ml(I[y0:y1], a[y0:y1]); F[y0:y1] = np.where(b[y0:y1][..., None], f, I[y0:y1]); return F
Fn, Fl = own(an), own(al)
# Behind the plants the land is carried on, with the photograph's own grain; it is seen only while the planes move apart.
# Through a half-open edge it is what the photograph has there.
clear = cv2.erode((an < .004).astype(np.uint8), el(3)) > 0
grain = np.roll(I - cv2.GaussianBlur(I, (0, 0), 9), 430, axis=0)
Fc = np.where(clear[..., None], Fl, np.clip(spread(Fl, clear & (al > .5)) + grain * .6, 0, 1))
e = an[..., None]; through = np.clip((I - Fn * e) / np.maximum(1 - e, 1e-3), 0, 1)
t = np.clip((an - .78) / .16, 0, 1); w = (1 - t * t * (3 - 2 * t))[..., None] * (e > .002); Fc = Fc * (1 - w) + through * w
open_sky = cv2.erode((al < .004).astype(np.uint8), el(3)) > 0
Sc = np.where(open_sky[..., None], I, spread(I, open_sky))
R = Sc
for c, a in ((Fc, al), (Fn, an)): R = c * a[..., None] + R * (1 - a[..., None])
d = np.abs(R - I) * 255; print('laid together against the photograph: mean', d.mean().round(3), 'of 255; over 8:', int((d.max(2) > 8).sum()), 'px, over 16:', int((d.max(2) > 16).sum()), 'of', H * W)

def layer(c, a, y0, y1, w, name, q, aq):
    im = (np.dstack([np.clip(c[..., ::-1], 0, 1), a])[y0:y1] * 255 + .5).astype(np.uint8); im[im[..., 3] == 0] = 0
    if w != W:                                             # made smaller premultiplied
        f = im.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; g = cv2.resize(f, (w, round((y1 - y0) * w / W)), interpolation=cv2.INTER_AREA)
        g[..., :3] /= np.maximum(g[..., 3:], 1e-3) / 255; im = np.clip(g + .5, 0, 255).astype(np.uint8)
    f = os.path.join(OUT, name); Image.fromarray(im, 'RGBA').save(f, quality=q, method=6, alpha_quality=aq); print(name, im.shape[1::-1], os.path.getsize(f) // 1024, 'KB')
sky = Image.fromarray((np.clip(Sc[:SKY, :, ::-1], 0, 1) * 255 + .5).astype(np.uint8))
for w, sw, t in ((3024, 2048, 'd'), (1512, 1200, 'm')):
    layer(Fn, an, NEAR, H, w, f'near-{t}.webp', 80, 92); layer(Fc, al, FAR, FOOT, w, f'far-{t}.webp', 82, 95)
    f = os.path.join(OUT, f'sky-{t}.webp'); sky.resize((sw, round(SKY * sw / W)), Image.LANCZOS).save(f, quality=90, method=6); print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB')

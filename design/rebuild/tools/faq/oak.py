"""The place of the FAQ page: IMG_4721 as it is, in less light. python oak.py <repo> <out> [scale]        (with a scale: only to look at)

Taken from under an oak, over a valley with a village in it, two cows coming by. The title is said under the tree, so the tree's shade is
where the title is, and the day where the paper hangs and the cows are. Nothing in the photograph is moved, taken out or painted in:
every px of it is multiplied by a light that changes slowly across it, and what is nearly white in the shade is held back and cooler.
"""
import sys, os
import numpy as np, cv2
from PIL import Image, ImageOps

repo, out = sys.argv[1], sys.argv[2]
SCALE = float(sys.argv[3]) if len(sys.argv) > 3 else 1.
src = np.array(ImageOps.exif_transpose(Image.open(os.path.join(repo, 'public/images/_originals/pt/IMG_4721.jpg'))).convert('RGB'))[..., ::-1]
FH, FW = src.shape[:2]                                     # 4032 x 3024
if SCALE != 1: src = cv2.resize(src, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_AREA)
H, W = src.shape[:2]
LIN = ((np.arange(256) / 255.) ** 2.2).astype('float32')
step = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def light(kind):
    n = 256; m = int(n * FH / FW); y, x = np.mgrid[0:m, 0:n].astype('float32'); x = (x + .5) / n; y = (y + .5) / m
    # d: the title's side in the shade, and the band under the leaves, where the bar is; m: the upper half
    if kind == 'd': g = (.228 + .61 * np.maximum(step(x + .55 * (y - .5), .43, .85), step(y, .60, .78))) * (1 - .60 * (1 - step(y, .365, .50)) * step(x, .45, .75))
    else: g = .25 + .55 * step(y, .30, .56)
    return cv2.GaussianBlur(g, (0, 0), 8)


def grade(kind):
    g = cv2.resize(light(kind), (W, H), interpolation=cv2.INTER_CUBIC); done = np.empty_like(src)
    for a in range(0, H, 512):
        c = LIN[src[a:a + 512]]; k = g[a:a + 512, :, None]; lum = (c * np.array([.0722, .7152, .2126], 'float32')).sum(2, keepdims=True)
        # the white of the day between the leaves is the sky: in the shade it is the evening's, and cooler
        sky = step(lum, .42, .80) * (1 - step(k, .34, .75)); c = c * (1 + sky * np.array([.24, .02, -.20], 'float32')); lum = (c * np.array([.0722, .7152, .2126], 'float32')).sum(2, keepdims=True)
        e = c * k; y = lum * k; top = .17 + .62 * step(k, .30, .80); y2 = y * (y + .016) / (y + .026); y2 = np.where(y2 > top * .6, top * .6 + top * .4 * np.tanh((y2 - top * .6) / (top * .4)), y2)
        c = np.maximum(y + (e - y) * 1.08, 0) * (y2 / np.maximum(y, 1e-5))
        done[a:a + 512] = (np.clip(c, 0, 1) ** (1 / 2.2) * 255 + np.random.default_rng(a).random(c.shape, 'float32')).clip(0, 255).astype('uint8')
    return done


if __name__ == '__main__':
    os.makedirs(out, exist_ok=True); D, M = grade('d'), grade('m')
    if SCALE != 1:                                         # to look at
        for k, a in (('d', D), ('m', M)): cv2.imwrite(os.path.join(out, f'oak-{k}.jpg'), a, [1, 92])
        sys.exit()
    # w: beside the words, in a window of 27 : 20 or wider, where nothing over row 1000 is ever seen; d: the whole of it; m: a phone's, its right half down to row 3230
    for k, a, sizes in (('w', D[1000:], ((1440, 66), (2048, 62), (3024, 60))), ('d', D, ((1440, 66), (2048, 62), (3024, 60))), ('m', M[:3230, 1512:], ((800, 68), (1200, 66), (1512, 62)))):
        for w, q in sizes:
            p = os.path.join(out, f'oak-{k}-{w}.webp'); i = a if w == a.shape[1] else cv2.resize(a, (w, round(a.shape[0] * w / a.shape[1])), interpolation=cv2.INTER_AREA)
            cv2.imwrite(p, i, [cv2.IMWRITE_WEBP_QUALITY, q]); print(os.path.basename(p), i.shape[1::-1], os.path.getsize(p) // 1024, 'KB')

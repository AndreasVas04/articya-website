# hero-1 (the road by the lake) in two, its sky and all the rest. Laid together they are the photograph.
# mattes/stranger.png is kept (the README says what it is): from column 2640 and row 1500, at full size.
# python parts.py <repository> <folder for the files>    (numpy, opencv-python, pillow, pymatting; a quarter of a minute)
import os, sys
import cv2, numpy as np
from PIL import Image, ImageOps
from pymatting import estimate_alpha_cf
REPO, OUT = sys.argv[1:3]
HERE = os.path.dirname(os.path.abspath(__file__))
I = np.array(ImageOps.exif_transpose(Image.open(os.path.join(REPO, 'public/images/_originals/hero-1.jpg'))).convert('RGB')).astype(np.float32) / 255
H, W = I.shape[:2]                                          # 2230 x 3024; start.js counts in halves of these px
UP = 300                                                    # how far the sky goes on over the picture, in halves of its px
el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
grow = lambda m, r: cv2.dilate(m.astype(np.uint8), el(r)) > 0
half = lambda a: cv2.resize(a, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def spread(img, known):
    """colours known in places, carried out over the rest: a pyramid of what is known"""
    lev = [(img * known[..., None], known.astype(np.float32))]
    while min(lev[-1][1].shape) > 3: c, q = lev[-1]; z = (max(1, c.shape[1] // 2), max(1, c.shape[0] // 2)); lev.append((cv2.resize(c, z, interpolation=cv2.INTER_AREA), cv2.resize(q, z, interpolation=cv2.INTER_AREA)))
    c, q = lev[-1]; o = c / np.maximum(q, 1e-6)[..., None]
    for c, q in lev[-2::-1]:
        u = cv2.resize(o, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.clip(q, 0, 1)[..., None]
        o = np.where(q[..., None] > 1e-3, c / np.maximum(q, 1e-6)[..., None], 0) * k + u * (1 - k)
    return o
def solve(tri, y1, T=620):
    """closed-form matting where tri is .5, in tiles that overlap"""
    acc = np.zeros((H, W)); wt = np.zeros((H, W)); J = I.astype(np.float64)
    for ty in range(0, max(1, y1 - 80), T - 80):
        for tx in range(0, max(1, W - 80), T - 80):
            by, bx = min(H, ty + T), min(W, tx + T); q = tri[ty:by, tx:bx]
            r = estimate_alpha_cf(J[ty:by, tx:bx], q) if (q == .5).any() and (q == 1).any() and (q == 0).any() else q
            ramp = lambda n: np.minimum(np.arange(n), np.arange(n)[::-1]); w = np.minimum.outer(ramp(by - ty), ramp(bx - tx)).clip(1, 40).astype(float)
            acc[ty:by, tx:bx] += r * w; wt[ty:by, tx:bx] += w
    a = np.where(wt > 0, acc / np.maximum(wt, 1e-9), 0); a[tri == 1] = 1; a[tri == 0] = 0
    return a.astype(np.float32)

# ── the sky, whole ── as photographed, on under the land, and on over the picture along its own rays
b = I[..., 2]; sky = (b > .80) & (b - I[..., 0] > .10) & (b - I[..., 1] > .04); k, lab = cv2.connectedComponents(sky.astype(np.uint8), connectivity=4); sky = np.isin(lab, np.unique(lab[:6][sky[:6]])); sky[1130:] = False
def membrane(img, known):
    """what is not known settles like a sheet held at the edge of what is"""
    o = spread(img, known)
    for sc in (8, 4, 2, 1):
        z = (img.shape[1] // sc, img.shape[0] // sc); kk = cv2.resize(known.astype(np.float32), z, interpolation=cv2.INTER_AREA) > .99; a = cv2.resize(img, z, interpolation=cv2.INTER_AREA) if sc > 1 else img
        u = cv2.resize(o, z, interpolation=cv2.INTER_LINEAR) if sc > 1 else o.copy(); u[kk] = a[kk]
        for _ in range(900 // sc if sc > 1 else 120): v = cv2.blur(u, (3, 3), borderType=cv2.BORDER_REPLICATE); v[kk] = a[kk]; u = v
        o = cv2.resize(u, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_CUBIC) if sc > 1 else u; o[known] = img[known]
    return o
h, w = 640, W // 2; s = half(I)[:h]; k = half((~grow(~sky, 5)).astype(np.float32))[:h] > .999; far = ~grow(~sky, 13)
for x0, y0, x1, y1 in ((455, 285, 482, 320), (500, 320, 530, 348)): k[y0:y1, x0:x1] = False; far[y0 * 2:y1 * 2, x0 * 2:x1 * 2] = False      # two twigs
far = half(far.astype(np.float32))[:h] > .999; clear = membrane(s, far); k &= ~grow((clear - s).max(-1) > .035, 2) | far
S = np.zeros((UP + h, w, 3), np.float32); S[UP:] = membrane(s, k); SUN = (1410., -717.); xs = np.arange(w, dtype=np.float32)
near = np.clip((np.arange(w) - 300) / 80, 0, 1)[None, :, None]; row0 = cv2.GaussianBlur(cv2.GaussianBlur(clear[:60], (0, 0), 45, borderType=cv2.BORDER_REPLICATE)[2:3] * (1 - near) + S[UP:UP + 60] * near, (0, 0), 2.2)
g = cv2.GaussianBlur(S[UP:UP + 200], (0, 0), 6); g = cv2.GaussianBlur((g[2] - g[90])[None], (0, 0), 60)[0] / 88
for t in range(1, UP + 1):
    x = np.clip(SUN[0] + (xs - SUN[0]) * -SUN[1] / (-t - SUN[1]), 6, w - 7); S[UP - t] = cv2.remap(row0, x[None].astype(np.float32), np.full((1, w), 2., np.float32), cv2.INTER_LINEAR)[0] + g * (60 * (1 - np.exp(-t / 60)))
fine = S[UP + 20:UP + 220, 420:940]; sd = (fine - cv2.GaussianBlur(fine, (0, 0), 2)).std((0, 1)); n = cv2.GaussianBlur(np.random.default_rng(5).standard_normal((UP, w, 1)).astype(np.float32), (0, 0), .7)[..., None]; S[:UP] += n / n.std() * sd
S = np.clip(S, 0, 1); Sk = np.zeros_like(I); t = cv2.resize(S[UP:], (W, h * 2), interpolation=cv2.INTER_CUBIC); Sk[:h * 2] = t; Sk[h * 2:] = t[-1:]
tri = np.full((H, W), .5); tri[~grow(sky, 9)] = 1; tri[~grow(~sky, 5)] = 0; tri[1150:] = 1
al = np.clip((solve(tri, 1190) - .02) / .96, 0, 1); al[1150:] = 1

# ── the rest ── takes at the skyline what gives the photograph back over the sky that lies under it
def need(want, under): d = want - under; return np.where(d > 0, d / np.maximum(1 - under, 1e-3), -d / np.maximum(under, 1e-3)).max(-1)
high = np.zeros((H, W), bool); high[:1150] = True; edge = cv2.dilate((al > .02).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
al = np.where(high & edge & (np.abs(I - Sk).max(-1) * 255 > 2.5), np.maximum(al, np.clip(need(I, Sk) * 1.02, 0, 1)), al).astype(np.float32); a = al[..., None]
G = np.where(a > .985, I, np.where(a > .01, np.clip((I - (1 - a) * Sk) / np.maximum(a, .01), 0, 1), spread(I, al > .985)))
e = np.abs(Sk * (1 - a) + G * a - I).max(-1) * 255; print('laid together against the photograph: over 8 of 255 in', round(float((e > 8).mean() * 100), 4), '% of it, over 3 in', round(float((e > 3).mean() * 100), 3), '%')
# The stranger at its lower right edge: no window at rest shows him, and in the moment before it the ground goes on there.
m = np.zeros((H, W), np.uint8); m[1500:, 2640:] = cv2.imread(os.path.join(HERE, 'mattes/stranger.png'), 0) > 128
src = cv2.remap(G, xx - 330, yy + np.interp(yy, [1500, 1800, H], [60, 20, 0]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); w = np.clip(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 7) * 2, 0, 1)[..., None]; G = G * (1 - w) + src * w

# ── the files ──
def save(rgb, a, name, q, aq=90):
    x = (np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8); f = os.path.join(OUT, name)
    Image.fromarray(np.dstack([x, (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)]) if a is not None else x).save(f, 'WEBP', quality=q, method=6, exact=True, **({'alpha_quality': aq} if a is not None else {})); print(name, x.shape[1::-1], os.path.getsize(f) // 1024, 'KB')
def smaller(rgb, a, z):
    p = cv2.resize(rgb * a[..., None], z, interpolation=cv2.INTER_AREA); b = cv2.resize(a, z, interpolation=cv2.INTER_AREA); return np.where(b[..., None] > .02, p / np.maximum(b, .02)[..., None], cv2.resize(rgb, z, interpolation=cv2.INTER_AREA)), b
save(G, al, 'land-d.webp', 78); save(*smaller(G, al, (2048, 1510)), 'land-m.webp', 76); save(S, None, 'sky.webp', 96)
# and the photograph itself with its sky on over it, for where the page cannot draw
whole = np.vstack([cv2.resize(S[:UP], (W, UP * 2), interpolation=cv2.INTER_CUBIC), I])
for name, x0, y0, x1, y1, w, q in (('still-d.webp', 82, -196, 1502, 1115, 2200, 60), ('still-m.webp', 552, -190, 1250, 1108, 1100, 70)): c = whole[(y0 + UP) * 2:(y1 + UP) * 2, x0 * 2:x1 * 2]; save(cv2.resize(c, (w, round(w * c.shape[0] / c.shape[1])), interpolation=cv2.INTER_AREA), None, name, q)

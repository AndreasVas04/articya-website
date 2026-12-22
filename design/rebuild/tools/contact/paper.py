# The sheet the Contact page's letter is written on, as it lies open: it has been a paper plane, and keeps its folds.
# The folds are the plane's own (public/v2/contact/letter.js folds the same sheet along the same lines), each opened to within
# a few degrees of flat; the light is the lane's, a lamp at the right and what is left of the day above.
# python paper.py <folder for the file> [width of the letter in css px] [scale]        (numpy, opencv-python, pillow)
import os, sys
import cv2, numpy as np
from PIL import Image
OUT, CW, K = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 560., float(sys.argv[3]) if len(sys.argv) > 3 else 2.5
RATIO = 1.74                                             # the letter's width to its height: contact.css has the same
w, h = round(CW * K), round(CW * K / RATIO); CL, SH = CW, CW / RATIO / 2; BODY = SH * .25
R, c8, s8 = np.sqrt(.5), np.cos(np.pi / 8), np.sin(np.pi / 8); t8 = np.tan(np.pi / 8)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float64); u = (xx + .5) / K; y0 = (yy + .5) / K - SH; side = np.sign(y0); v = np.abs(y0)

rng = np.random.default_rng(7)
def cloud(cell, seed):
    g = np.random.default_rng(seed).standard_normal((int(h / K / cell) + 4, int(w / K / cell) + 4)).astype(np.float32); return cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float64)
def fold(u, v, al, be, ga, left):
    """how high the sheet stands at (u back from the nose, v out from the middle), its folds as good as open: radians"""
    m, s, c1, c2 = v <= u * t8, (v > u * t8) & (v <= u), (v > u) & (u > v * t8), (v > u) & (u <= v * t8)
    out = np.where(m, v, np.where(s, (u - v) * R, np.where(c1, (v - u) * R, u)))
    z = np.where(v > u, (v - u) * R * al, 0.)            # the corner, about the line at 45 degrees
    z += np.where(v > u * t8, (v * c8 - u * s8) * be, 0.) # the edge, about the line at 22.5
    z += -v * ga * .9 + np.maximum(out - BODY, 0) * ga * 1.15  # the body down, the wings up again
    return z
z = np.where(side > 0, fold(u, v, .150, .118, .080, True), fold(u, v, .128, .135, .072, False))
z = cv2.GaussianBlur(z, (0, 0), .75 * K)                 # paper goes round a fold, not to an edge
# how far each place is from the nearest fold, and what a fold leaves: a low ridge where the paper was pressed over
inside = lambda a, ok: np.where(ok, np.abs(a), 99.)
folds = np.minimum.reduce([v, inside((u - v) * R, True), np.abs(v * c8 - u * s8), inside(u * c8 - v * s8, v > u), np.where(v <= u * t8, np.abs(v - BODY), np.where(v <= u, np.abs((u - v) * R - BODY), np.where(u > v * t8, np.abs((v - u) * R - BODY), np.abs(u - BODY))))])
pressed = np.clip(.62 + .26 * cloud(26, 8) + .16 * cloud(9, 9), .18, 1.15)               # not as hard everywhere
z += .21 * pressed * np.exp(-(folds / 1.1) ** 2)
z += cloud(120, 3) * 1.5 + cloud(40, 4) * .20 + cloud(12, 5) * .030 + cloud(4, 6) * .006   # and it has been handled
gy, gx = np.gradient(z, 1 / K); N = np.dstack([-gx, -gy, np.ones_like(z)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
unit = lambda a: np.array(a) / np.linalg.norm(a)
lamp, sky = unit([.70, -.50, .52]), unit([-.30, -.80, .52])
nl, ns = np.maximum(N @ lamp, 0) / lamp[2], np.maximum(N @ sky, 0) / sky[2]
far = 1 / (1 + ((CW * 1.35 - u) / (CW * 1.55)) ** 2); far /= far.max()                   # the lamp is off to the right: less of it at the left
E = np.array([.700, .600, .440]) * (nl * far)[..., None] * 1.02 + np.array([.300, .345, .430]) * (.55 + .45 * ns)[..., None]
paper = np.array([.905, .872, .790])                                                     # #F3EEE4, in light
grain = 1 + (cv2.GaussianBlur(rng.standard_normal((h, w)), (0, 0), .55 * K) * 1.4 + cv2.GaussianBlur(rng.standard_normal((h, w)), (0, 0), 1.6 * K, sigmaY=.5 * K) * 2.6) * .016
line = pressed * np.exp(-(folds / .55) ** 2)                       # along a fold the paper's skin is broken, a hair lighter
C = paper * E * grain[..., None]; C = C + (np.array([1.02, .985, .93]) * E - C) * (line * .34)[..., None]
C = np.where(C > .72, .72 + .28 * np.tanh((C - .72) / .28), C); rgb = np.clip(C, 0, 1) ** (1 / 2.2)
im = (rgb * 255 + rng.random(rgb.shape[:2])[..., None]).clip(0, 255).astype(np.uint8)
f = os.path.join(OUT, 'paper.webp'); Image.fromarray(im).save(f, 'WEBP', quality=93, method=6); print('paper.webp', (w, h), os.path.getsize(f) // 1024, 'KB; darkest', im.reshape(-1, 3)[im.sum(2).argmin()], 'mean', im.mean((0, 1)).round())

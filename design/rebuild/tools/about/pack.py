# The files of the set for the page.  python pack.py <folder> <folder for them>  (after compose.py; reads set.png, machine.png and
# {left,right,bulbs,sky,lamp}.png)
import cv2, numpy as np, os, sys
from PIL import Image
D, OUT = sys.argv[1] + '/', sys.argv[2]; K = 3840 / 7.9
CROP = {'d': (-6.0, 1.9, -1.04, 3.394), 'm': (-2.2, 2.2, -1.04, 3.394), 'machine': (-4.06, -2.62, -.95, .96)}
def wider(a, b=None):
    # the meadow goes on past the picture's right edge as it does past the left pole (b: the light that is there what this one is here)
    f = a.shape[1] / 7.9; b = a if b is None else b; W = int(round(8.4 * f)); o = np.zeros((a.shape[0], W) + a.shape[2:], np.float32); o[:, :a.shape[1]] = a; x = np.arange(W) / f - 6; j = np.clip(np.round((-x + 6) * f).astype(int), 0, a.shape[1] - 1); t = np.clip((x - 1.80) / .09, 0, 1); t = (t * t * (3 - 2 * t)).reshape((1, W) + (1,) * (a.ndim - 2)); return o * (1 - t) + b[:, j] * t
def cut(a, c): f = a.shape[0] / 4.444; x0, x1, z0, z1 = c; return a[int(round((3.394 - z1) * f)):int(round((3.394 - z0) * f)), int(round((x0 + 6) * f)):int(round((x1 + 6) * f))]
def save(a, n, q, **k): i = Image.fromarray(a); p = os.path.join(OUT, n); i.save(p, 'WEBP', quality=q, method=6, **k); print(n, i.size, os.path.getsize(p) // 1024, 'KB')
def colour(f, c, w, q, n):
    a = cut(wider(cv2.cvtColor(cv2.imread(f, cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)), c).astype(np.float32); al = a[..., 3:] / 255; h = round(a.shape[0] * w / a.shape[1]); p = cv2.resize(np.dstack([a[..., :3] * al, a[..., 3]]), (w, h), interpolation=cv2.INTER_AREA); A = p[..., 3:]; rgb = p[..., :3] / np.maximum(A / 255, 1e-3)
    s = (A > 8).astype(np.float32); near = cv2.GaussianBlur(rgb * s, (0, 0), 6) / np.maximum(cv2.GaussianBlur(s, (0, 0), 6)[..., None], 1e-3); rgb = np.where(A > 8, rgb, near)
    save(np.dstack([rgb, A]).clip(0, 255).round().astype(np.uint8), n, q, alpha_quality=90, exact=True)
L = {}
for k in ('left', 'right', 'bulbs', 'sky', 'lamp'):
    a = cv2.imread(f'{D}{k}.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535; L[k] = cv2.resize(a[..., 1], (2880, 1620), interpolation=cv2.INTER_CUBIC).clip(0, 1) ** 2.2 / .55
ao = np.clip(L['sky'], .10, 1) ** .6
MAX = {'left': 1.0, 'right': 1.0, 'bulbs': 2.2, 'lamp': 1.0}                  # what white stands for in each
for k in MAX: L[k] = L[k] / ao; print(k, 'at most %.2f, 99.5%% %.2f' % (L[k].max(), np.percentile(L[k], 99.5)))
zz, xx = np.mgrid[0:1620, 0:2880].astype(np.float32) * (7.9 / 2880); zz, xx = 3.394 - zz, xx - 6
# What of the canvas is round the picture has the light that is thrown on the picture, strongest beside it, and from the half it is next to.
hem = (np.abs(xx) < 1.462) & (zz > .39) & (zz < 2.862); side = np.clip(xx / 1.46 * .5 + .5, 0, 1); off = np.hypot(np.clip(np.abs(xx) - 1.35, 0, None), np.clip(np.maximum(.5 - zz, zz - 2.75), 0, None)); up_ = .15 + .30 * np.exp(-off / .034)
L['left'] = np.where(hem, up_ * (1 - .72 * side), L['left']); L['right'] = np.where(hem, up_ * (1 - .72 * (1 - side)), L['right'])
# The reels go round, and the light on them does not: one light to a reel, as if it had no holes.
for (x0, z0), (ax, az), up in (((-2.9838, .6716), (1.2939, .1455), 1.5846), ((-3.4366, .5872), (1.4487, .1689), 1.6775)):
    u = (xx - x0) / ax; v = (zz - z0 - u * az) / up; r = np.hypot(u, v); face = (r > .045) & (r < .122); disc = np.clip((.1285 - r) / .003, 0, 1)
    for k in MAX: t = 0 if k == 'lamp' else np.median(L[k][face]); L[k] = L[k] * (1 - disc) + t * disc
P = {k: wider(L[k], L[{'left': 'right', 'right': 'left'}.get(k, k)]) for k in MAX}; L.update(P); enc = lambda k: np.sqrt(np.clip(L[k] / MAX[k], 0, 1))
def lights(names, c, w, n, q=82):
    r = [cut(enc(k) if isinstance(k, str) else np.sqrt(np.clip((L[k[0]] / MAX[k[0]] + L[k[1]] / MAX[k[1]]) / 1.6, 0, 1)), c) for k in names]; h = round(r[0].shape[0] * w / r[0].shape[1]); save((np.vstack([cv2.resize(v, (w, h), interpolation=cv2.INTER_AREA) for v in r]) * 255).round().astype(np.uint8), n, q)
for w, q in ((2560, 74), (3840, 70)): colour(D + 'set.png', CROP['d'], w, q, f'set-d-{w}.webp')
for w, q in ((1610, 78), (2140, 76)): colour(D + 'set.png', CROP['m'], w, q, f'set-m-{w}.webp')
colour(D + 'machine.png', CROP['machine'], 700, 84, 'machine.webp')
lights(['left', 'right', 'bulbs'], CROP['d'], 1920, 'set-d-lights.webp'); lights(['left', 'right', 'bulbs'], CROP['m'], 1100, 'set-m-lights.webp'); lights([('left', 'right'), 'bulbs', 'lamp'], CROP['machine'], 480, 'machine-lights.webp', 86)

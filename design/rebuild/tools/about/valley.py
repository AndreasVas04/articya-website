# The valley of About: IMG_4619 (30 July 2026, 20:13, the last sun on the hills), cut in two along the ridge: its land, which about.js
# gives the evening and the night, and its sky, which goes on behind it. Nothing in it is painted over.
# python valley.py <repository> <folder for the files>        (numpy, opencv-python, pillow)
#   land-{d,m}-<width>.webp   the land with its alpha: d its columns 0-4900, m 2250-4350; its rows 3230-4838
#   sky-{d,m}.webp            the sky over the same columns, its rows 0-3700, the air's colour going on under the ridge
#   fern-{d,m}.webp           the ferns of home's first photograph (../../planes, IMG_4585), the upper part of them
import os, sys, cv2, numpy as np
from PIL import Image
REPO, OUT = sys.argv[1:3]
I = cv2.imread(os.path.join(REPO, 'public/images/_originals/pt/IMG_4619.jpg'))[:, :, ::-1]; H, W = I.shape[:2]; TOP, END = 3230, H
# the ridge as it is seen by eye, and then where the picture itself changes most within a few px of that
GUIDE = [(0, 3285), (240, 3290), (400, 3270), (600, 3275), (800, 3290), (950, 3340), (1100, 3335), (1250, 3350), (1400, 3395), (1500, 3390), (1650, 3400), (1780, 3425), (1900, 3395), (2040, 3385), (2200, 3410), (2400, 3435), (2600, 3445), (2900, 3455), (3100, 3510), (3300, 3515), (3500, 3530), (3700, 3530), (4000, 3535), (4250, 3560), (4400, 3535), (6048, 3480)]
g = np.interp(np.arange(W), *np.array(GUIDE, float).T)
L = cv2.GaussianBlur(cv2.cvtColor(I[3150:3700], cv2.COLOR_RGB2LAB).astype(np.float32), (0, 0), 3); D = np.zeros(L.shape[:2], np.float32); K = 7
D[K:-K] = np.sqrt(((L[2 * K:] - L[:-2 * K]) ** 2 * np.array([1, 1.6, 1.6], np.float32)).sum(2)) * (1 + .6 * (L[:-2 * K, :, 0] > L[2 * K:, :, 0]))
# the best way along it, column by column (every other one), never far from the guide
xs = np.arange(0, W, 2); R = 46; cost = np.full((len(xs), 2 * R + 1), 1e9, np.float32); y0 = np.round(g[xs]).astype(int) - 3150; off = np.arange(-R, R + 1)
E = -np.stack([D[np.clip(y0[i] + off, 0, D.shape[0] - 1), x] for i, x in enumerate(xs)]) + (off / R) ** 2 * 2.5; back = np.zeros_like(cost, int); cost[0] = E[0]
for i in range(1, len(xs)):
    d = y0[i] - y0[i - 1]; best = np.full(2 * R + 1, 1e9, np.float32)
    for s in range(-3, 4):
        j = np.arange(2 * R + 1) + d + s; ok = (j >= 0) & (j <= 2 * R); c = np.where(ok, cost[i - 1][np.clip(j, 0, 2 * R)] + .5 * abs(s), 1e9); m = c < best; best[m] = c[m]; back[i][m] = j[m]
    cost[i] = best + E[i]
j = int(cost[-1].argmin()); ridge = np.zeros(len(xs))
for i in range(len(xs) - 1, -1, -1): ridge[i] = y0[i] + off[j] + 3150; j = back[i][j]
ridge = np.interp(np.arange(W), xs, cv2.GaussianBlur(ridge.reshape(1, -1).astype(np.float32), (0, 0), 1.6)[0]); np.save('/tmp/ridge.npy', ridge)
yy = np.arange(H)[:, None]; al = np.clip((yy - ridge[None] - .5) / 3.2, 0, 1); al = (al * al * (3 - 2 * al)).astype(np.float32)
def save(a, name, q, **k): f = os.path.join(OUT, name); Image.fromarray(a).save(f, 'WEBP', quality=q, method=6, **k); print(name, a.shape[1::-1], os.path.getsize(f) // 1024, 'KB')
# under the ridge the land's own colour goes on up a little, or its edge would be the sky's
land = I[TOP:END].copy(); first = (np.ceil(ridge) + 5).astype(int) - TOP
for x in range(W): land[:max(0, first[x]), x] = land[min(first[x], land.shape[0] - 1), x]
for tag, (a, b), sizes in (('d', (0, 4900), ((1900, 74), (2800, 70), (3800, 64))), ('m', (2250, 4350), ((1100, 76), (1600, 72), (2100, 66)))):
    rgba = np.dstack([land[:, a:b], (al[TOP:END, a:b] * 255 + .5).astype(np.uint8)])
    for w, q in sizes: save(cv2.resize(rgba, (w, round(w * rgba.shape[0] / rgba.shape[1])), interpolation=cv2.INTER_AREA), f'land-{tag}-{w}.webp', q, alpha_quality=90)
    s = I[:3700, a:b].copy(); up = (np.floor(ridge[a:b]) - 14).astype(int); edge = np.stack([s[max(0, u - 60):u, i].mean(0) for i, u in enumerate(up)]).astype(np.float32); edge = cv2.GaussianBlur(edge[None], (0, 0), 90)[0]
    for i, u in enumerate(up): t = np.clip(np.arange(3700 - (u - 60)) / 60, 0, 1)[:, None]; s[u - 60:, i] = s[u - 60:, i] * (1 - t) + edge[i] * t
    w = 1700 if tag == 'd' else 900; save(cv2.GaussianBlur(cv2.resize(s, (w, round(w * 3700 / (b - a))), interpolation=cv2.INTER_AREA), (0, 0), .6), f'sky-{tag}.webp', 80)
for tag, h, w in (('d', 560, 2600), ('m', 430, 1500)): f = np.array(Image.open(os.path.join(REPO, f'public/v2/planes/{tag}/fern.webp'))); f = f[:h]; save(cv2.resize(f, (w, round(w * f.shape[0] / f.shape[1])), interpolation=cv2.INTER_AREA), f'fern-{tag}.webp', 62, alpha_quality=70)
# the ridge for about.js, every 50 px: (its row - 3200) / 2 in base 36, two characters each
b36 = lambda v: '0123456789abcdefghijklmnopqrstuvwxyz'[v // 36] + '0123456789abcdefghijklmnopqrstuvwxyz'[v % 36]
print(''.join(b36(int(round((np.interp(x, np.arange(W), ridge) - 3200) / 2))) for x in range(0, 4951, 50)))

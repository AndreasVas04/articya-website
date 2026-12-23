# Where the lamps of the valley are once it is dark: at the houses that stand in the photograph (IMG_4619), under their white walls and
# by their doors. Prints them for about.js, seven characters each in base 36: x / 8, (y - 3600) / 2, how large, how warm, how soon.
# python lamps.py <repository>
import os, sys, cv2, numpy as np
D = cv2.imread(os.path.join(sys.argv[1], 'public/images/_originals/pt/IMG_4619.jpg')); H, W = D.shape[:2]; k = .5
S = cv2.resize(D, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype(np.float32); hsv = cv2.cvtColor(S.astype(np.uint8), cv2.COLOR_BGR2HSV)
yy = np.mgrid[0:S.shape[0], 0:S.shape[1]][0] / k
wall = ((S.min(2) > 138) & (yy > 3690)).astype(np.uint8); wall = cv2.morphologyEx(wall, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
n, lb, st, c = cv2.connectedComponentsWithStats(wall); rng = np.random.default_rng(5); P = []
for i in range(1, n):
    a = st[i, 4]; x, y = c[i, 0] / k, (st[i, 1] + st[i, 3]) / k
    if a < 5 or a > 1500 or x > 5400 or y > H - 24: continue
    # (what is white on the hills is rock: there are houses in the valley, and two villages over it)
    if not (y > 4070 or (2560 < x < 3170 and y < 3780) or (3080 < x < 4700 and 3800 < y < 4070)): continue
    for _ in range(1 + (a > 160)): P.append((x + rng.uniform(-1, 1) * (3 + st[i, 2] * .7 / k * (a > 160)), y - rng.uniform(0, 1) * min(30, st[i, 3] / k), a))
rng.shuffle(P); keep = []
for p in P:
    near = np.clip((p[1] - 3750) / 1000, 0, 1); gap = 34 + 40 * near
    if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > gap ** 2 for q in keep): keep.append(p)
b36 = lambda v, w: ''.join('0123456789abcdefghijklmnopqrstuvwxyz'[int(v) // 36 ** (w - 1 - j) % 36] for j in range(w))
out = ''
for x, y, a in sorted(keep, key=lambda p: p[1]):
    near = np.clip((y - 3750) / 1000, 0, 1); size = np.clip((.16 + .62 * near) * rng.uniform(.6, 1.35), 0, 1); warm = rng.beta(2, 1.6); on = rng.uniform(0, 1) ** .8
    out += b36(round(x / 8), 2) + b36(round((y - 3600) / 2), 2) + b36(size * 35, 1) + b36(warm * 35, 1) + b36(on * 35, 1)
print(len(keep), file=sys.stderr); print(out)

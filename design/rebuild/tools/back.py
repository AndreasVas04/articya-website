#!/usr/bin/env python3
"""Where the back of IMG_4585 parts: the sky from the land, and the nearer hills from the far mountains.

The first cut drew both edges as one height per column with a geometric feather, and kept the far plane's edge a band
above the mountains "so the feather only ever blends sky with sky". That band was sky, and it rose with the mountains:
over the dark title it showed as a pale strip, and where the height was flattened the title was cut by a straight
line. The ranges line also ran along the far ridge for 400 px, so a slice of the far ridge rode up with the hills.

Here every edge is the photograph's own:

  sky     A model of the sky's colour is fitted per column well above the land and carried down; the skyline is the
          first row where the difference from it steps up into land, to the half pixel. The palest ridge, which
          barely differs from the haze (dE < 11), is found by itself further down, and goes with the far mountains.
  ranges  The nearer hills (the dark land on the left, the brown hill, hill A, the right mountain) where they stand
          in front of the hazy mountains: a path through rough guide points, snapped to the strongest step from haze
          to land within 12 px of them, one column at a time with a limit on how fast it may climb. Where the hills
          are themselves the skyline (the right mountain) the line is the skyline.
  valley  Its line and matte are planes.py's; only its edge colours are added here.

Each edge is then matted (closed-form, pymatting) in a band a few pixels either side of the line, and the colours
either side of it are separated (pymatting's estimate_foreground_ml): the layer in front keeps only its own colour at
its edge, and the layer behind is given what was behind the edge, so the photograph recomposes exactly at rest and
no colour of one layer travels with another.

  python3 back.py <work dir with work.png, seams.npz>

Writes into the work dir: back.npz (the lines), a_sky.npy (land: 1, sky: 0), a_ranges.npy, and fb_sky.npz,
fb_ranges.npz (F and B over each edge band). planes.py reads them.
"""
import sys
import cv2
import numpy as np
from pymatting import estimate_alpha_cf, estimate_foreground_ml

OUT = sys.argv[1]
im = cv2.imread(f'{OUT}/work.png'); H, W = im.shape[:2]
S = dict(np.load(f'{OUT}/seams.npz'))
xs = np.arange(W)

# ── the sky's own colour, and how far each pixel is from it ─────────────
old = np.minimum(S['sky'], S['ranges']).astype(np.float32)
est = cv2.erode(old.reshape(1, -1), np.ones((1, 161), np.uint8)).ravel()   # the land is never far above the old seams
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
lab[..., 0] *= 100 / 255; lab[..., 1:] -= 128
Y0, Y1 = 1100, 1720
band = cv2.GaussianBlur(lab[Y0:Y1], (0, 0), 1.0)
yy = np.arange(Y0, Y1, dtype=np.float32)
model = np.zeros_like(band)
for x in range(W):
    a, b = int(est[x] - 190), int(est[x] - 55)                              # rows that are sky in every column
    ys_ = np.arange(a, b, dtype=np.float32)
    coef, *_ = np.linalg.lstsq(np.stack([ys_, np.ones_like(ys_)], 1), band[a - Y0:b - Y0, x], rcond=None)
    model[:, x] = np.stack([yy, np.ones_like(yy)], 1) @ coef
model = cv2.GaussianBlur(model, (0, 0), sigmaX=12, sigmaY=0.1)
d = band - model
dE = np.sqrt((d ** 2).sum(-1)) * np.sign(-d[..., 0] + 1e-6)               # signed: land is darker than the sky
dEs = cv2.GaussianBlur(dE, (0, 0), .8)

# ── the skyline ─────────────────────────────────────────────────────────
sky = np.full(W, np.nan, np.float32)
for x in range(W):
    c = dEs[:, x]
    for r in range(int(est[x] - 60) - Y0, int(old[x] + 40) - Y0):
        if c[r + 4] - c[r - 2] > 4.5 and c[r + 4] > 11.5:                   # well clear of the haze
            k = int(np.argmax(np.diff(c[r - 3:r + 6])))
            sky[x] = Y0 + r - 3 + k + .5
            break
bad = np.isnan(sky)
if bad.any(): sky[bad] = np.interp(xs[bad], xs[~bad], sky[~bad])
print('sky: rows', round(float(sky.min()), 1), '..', round(float(sky.max()), 1), '| columns interpolated', int(bad.sum()))

# ── the nearer hills ────────────────────────────────────────────────────
# Guide points where the old line went wrong: the dark land on the left, the first brown hill, and the saddle between
# it and the second (the old line cut across the haze in it); from x 1180 the old line, which ran along the second
# brown hill; hill A's flank from where it leaves the valley (the old line climbed it as a vertical cut); from x 2310
# the hills are the skyline. Between the second hill's foot and hill A's, no hill stands above the valley: there the
# line runs under the valley's own, so nothing above the valley's edge rides with the hills.
guide = [(0, 1418), (60, 1420), (160, 1425), (250, 1425), (300, 1418), (345, 1411), (380, 1416), (420, 1428), (480, 1426),
         (540, 1417), (600, 1420), (650, 1425), (700, 1428), (750, 1435), (800, 1447), (850, 1460), (900, 1470),
         (950, 1478), (1000, 1484), (1058, 1490), (1090, 1503), (1120, 1512), (1150, 1503), (1180, 1494)]
flank = [(1795, 1606), (1830, 1592), (1860, 1576), (1880, 1566), (1905, 1557)]
HIDE = (1720, 1795)
def g1(v, s_): return cv2.GaussianBlur(v.reshape(1, -1).astype(np.float32), (0, 0), s_).ravel()
def med(v, k_):
    v = v.astype(np.float32); o = v.copy(); r_ = k_ // 2
    for i in range(len(v)): o[i] = np.median(v[max(0, i - r_):i + r_ + 1])
    return o
val = g1(med(S['valley'], 9), 2.5)                                          # the valley's line, as planes.py draws it
rough = S['ranges'].astype(np.float32).copy()
gx, gy = np.array(guide, np.float32).T
rough[:1181] = np.interp(xs[:1181], gx, gy)
fx, fy = np.array(flank, np.float32).T
rough[1795:1906] = np.interp(xs[1795:1906], fx, fy)
JOIN = 2310
R = 8
ranges = rough.copy()
# dynamic programming over columns: each column's line is the strongest step from haze (above) to land (below)
x0, x1 = 0, JOIN
lo = (rough[x0:x1] - R).astype(int); n = 2 * R + 1
step = np.zeros((x1 - x0, n), np.float32)
for i, x in enumerate(range(x0, x1)):
    for j in range(n):
        r = lo[i] + j - Y0
        step[i, j] = dEs[r:r + 4, x].mean() - dEs[r - 4:r, x].mean()
cost = -np.clip(step, 0, None)
acc = cost.copy(); back = np.zeros_like(acc, np.int32); MAXJ, LAM = 3, .35
for i in range(1, x1 - x0):
    shift = lo[i] - lo[i - 1]
    for j in range(n):
        best, arg = 1e9, 0
        for dj in range(-MAXJ, MAXJ + 1):
            pj = j + shift + dj                                             # the same row, in the previous column's window
            if 0 <= pj < n:
                v = acc[i - 1, pj] + LAM * abs(dj)
                if v < best: best, arg = v, pj
        acc[i, j] = cost[i, j] + best; back[i, j] = arg
j = int(np.argmin(acc[-1]))
for i in range(x1 - x0 - 1, -1, -1):
    ranges[x0 + i] = lo[i] + j
    j = back[i, j]
ranges[JOIN:] = sky[JOIN:]
# under the valley where no hill stands above it, eased in and out over 16 px either side
h0, h1 = HIDE
under = val + 14
w = np.zeros(W, np.float32); w[h0:h1] = 1
w[h0 - 16:h0] = np.linspace(0, 1, 16); w[h1:h1 + 16] = np.linspace(1, 0, 16)
ranges = ranges * (1 - w) + np.maximum(ranges, under) * w
# never above the skyline, and joined to it without a step
ranges = np.maximum(ranges, sky)
k = np.arange(JOIN - 24, JOIN)
ranges[k] = np.maximum(sky[k], ranges[k] + (sky[JOIN] - ranges[JOIN - 25]) * (k - (JOIN - 25)) / 25)
print('ranges: rows', round(float(ranges.min()), 1), '..', round(float(ranges.max()), 1))

# ── the palest ridge ────────────────────────────────────────────────────
# Right of the middle a farther ridge stands in the haze over the hills. Left with the sky it stayed where it was as the
# land went down under it: a blue slab with a flat top (23 Dec). It goes with the far mountains. Its line is the strongest
# step from the sky's own colour within 7 px of these points, and drawn straight through the smoke of a field (2262–2316).
crest = [(2210, 1433), (2240, 1429), (2262, 1426), (2316, 1420), (2367, 1420), (2400, 1423), (2443, 1425), (2510, 1428), (2550, 1430), (2632, 1431)]
cx, cy = np.array(crest, np.float32).T
P0, P1, SMOKE = 2214, 2632, (2262, 2316)
line = np.interp(xs, cx, cy).astype(np.float32); found = line.copy()
for x in range(P0, P1):
    r = np.arange(int(round(line[x])) - 7, int(round(line[x])) + 8) - Y0
    st = np.array([dEs[q:q + 3, x].mean() - dEs[q - 3:q, x].mean() for q in r])
    found[x] = Y0 + r[int(np.argmax(st))] if st.max() > 1.2 else np.nan
found[SMOKE[0]:SMOKE[1]] = np.nan; found[2598:] = np.nan                      # (at its right end the near hill's own edge is the stronger step)
k = np.arange(P0, P1); ok = ~np.isnan(found[P0:P1])
pale = np.interp(k, k[ok], found[P0:P1][ok]).astype(np.float32)
pale = g1(med(pale, 9), 1.5)
lift = np.minimum(sky[P0:P1], pale)                                          # never under the hills that stand before it
print('pale ridge: columns', P0, '..', P1, 'rows', round(float(lift.min()), 1), '..', round(float(lift.max()), 1), '| raised by up to', round(float((sky[P0:P1] - lift).max()), 1), 'px')
sky[P0:P1] = lift
np.savez(f'{OUT}/back.npz', sky=sky, ranges=ranges)

# ── mattes, and the colours either side of each edge ────────────────────
img = im[..., ::-1].astype(np.float64) / 255


def matte(line, R_known, name):
    """Closed-form matting in a band around `line`; above it is what is behind (0), below it the layer (1)."""
    Ys = np.arange(H, dtype=np.float32)[:, None]
    tri = np.where(Ys < line[None, :] - R_known, 0., np.where(Ys > line[None, :] + R_known, 1., .5))
    alpha = tri.copy()
    top, bot = int(line.min() - R_known - 14), int(line.max() + R_known + 14)
    stepx, ov = 480, 80
    for x0_ in range(0, W, stepx):
        a, b = max(0, x0_ - ov), min(W, x0_ + stepx + ov)
        seg = line[a:b]
        r0, r1 = max(top, int(seg.min() - R_known - 14)), min(bot, int(seg.max() + R_known + 14))
        out = estimate_alpha_cf(img[r0:r1, a:b], tri[r0:r1, a:b], laplacian_kwargs={'epsilon': 1e-7, 'radius': 1},
                                cg_kwargs={'maxiter': 4000, 'rtol': 1e-7})
        w_ = min(stepx, W - x0_)
        alpha[r0:r1, x0_:x0_ + w_] = out[:, x0_ - a:x0_ - a + w_]
    alpha = np.clip(alpha, 0, 1).astype(np.float32)
    e0, e1 = top, bot
    F, B = estimate_foreground_ml(img[e0:e1], alpha[e0:e1].astype(np.float64), return_background=True)
    edge = (alpha[e0:e1] > .004) & (alpha[e0:e1] < .996)
    print(f'{name}: edge pixels {int(edge.sum())}, band rows {e0}..{e1}')
    np.save(f'{OUT}/a_{name}.npy', alpha)
    np.savez(f'{OUT}/fb_{name}.npz', F=F.astype(np.float32), B=B.astype(np.float32), rows=np.array([e0, e1]))
    return alpha


matte(sky, 4, 'sky')
matte(ranges, 3, 'ranges')

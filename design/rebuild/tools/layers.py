#!/usr/bin/env python3
"""Where the near and fern layers of IMG_4585 part from what is behind them.

The first cut drew each edge as one height per column and filled the tree with a colour test. Anything
under a bough rode up with the tree (a roof, a field) and the fern bank lifted as a row of boxes. Here the
photograph's own depth decides where the layers part, and the photograph's own pixels decide the edge:

  near   trees, vines, wall, path, walkers. Depth (Depth Anything V2 small, Apache-2.0) places the edge
         against the valley to within a few pixels; closed-form matting (pymatting) then finds it in the
         image, leaf by leaf. Edge pixels keep the leaf's own colour: the roof or field that showed
         through them is taken out, so no halo travels with the tree.
  fern   the foreground fern bank, along a contour of equal nearness that runs well in front of the
         walkers, with lit fronds standing forward of the shade behind them.

  python3 layers.py <work dir with work.png> <depth_anything_v2_vits.onnx>

Writes a_near.npy, c_near.png (near's colours), a_fern.npy into the work dir. planes.py reads them.
The model: github.com/fabio-sim/Depth-Anything-ONNX, release v2.0.0. Needs onnxruntime and pymatting.
"""
import sys
import cv2
import numpy as np
import onnxruntime as ort
from pymatting import estimate_alpha_cf, estimate_foreground_ml

OUT, MODEL = sys.argv[1], sys.argv[2]
work = cv2.imread(f'{OUT}/work.png'); H, W = work.shape[:2]
opts = ort.SessionOptions(); opts.intra_op_num_threads = 2
net = ort.InferenceSession(MODEL, opts, providers=['CPUExecutionProvider'])


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def depth(bgr):
    """Relative nearness of a crop, 0 far to 1 near, at the crop's own size. The model sees 518x518."""
    h, w = bgr.shape[:2]
    x = cv2.resize(bgr, (518, 518), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    d = net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    d = (d - d.min()) / (d.max() - d.min() + 1e-9)
    return cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)


def band(y0, y1, n_tiles=4):
    """One consistent field over a band: square tiles, each fitted to its neighbour where they overlap."""
    side = y1 - y0
    acc = np.zeros((side, W), np.float32); wsum = np.zeros_like(acc); prev = None
    for x0 in np.linspace(0, W - side, n_tiles).round().astype(int):
        d = depth(work[y0:y1, x0:x0 + side])
        if prev is not None:
            px0, pd = prev; ov = px0 + side - x0
            a, b = pd[:, side - ov:].ravel(), d[:, :ov].ravel()
            k, c = np.linalg.lstsq(np.stack([b, np.ones_like(b)], 1), a, rcond=None)[0]
            d = d * k + c
        w = (np.minimum(np.arange(side) + 1, side - np.arange(side)).astype(np.float32)[None, :]) ** 2
        acc[:, x0:x0 + side] += d * w; wsum[:, x0:x0 + side] += w; prev = (x0, d)
    return acc / wsum


# ── near ─────────────────────────────────────────────────────────────
Y0, Y1 = 1380, 2700
acc = np.zeros((Y1 - Y0, W), np.float32); wsum = np.zeros_like(acc)
for x0, x1 in ((0, 1320), (520, 1840), (1040, 2360), (1560, 2880)):
    d = depth(work[Y0:Y1, x0:x1])
    far = np.median(d[:120])                                  # what the top rows hold: the hills
    near_level = np.percentile(d[int((Y1 - Y0) * .62):int((Y1 - Y0) * .70)], 20)   # what the wall and the vines hold
    n = np.clip((d - far) / max(near_level - far, 1e-6), 0, 1.5)
    w = np.minimum(np.arange(x1 - x0) + 1, (x1 - x0) - np.arange(x1 - x0)).astype(np.float32)[None, :]
    acc[:, x0:x1] += n * w; wsum[:, x0:x1] += w
n = acc / wsum
seed = (cv2.GaussianBlur(n, (0, 0), 1.5) > .40).astype(np.uint8)
R = 9                                                         # the matting is asked only about this many pixels either side of depth's edge
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * R + 1, 2 * R + 1))
tri = np.full(seed.shape, .5); tri[cv2.erode(seed, k) > 0] = 1; tri[cv2.erode(1 - seed, k) > 0] = 0
img = work[Y0:Y1][..., ::-1].astype(np.float64) / 255
alpha = tri.copy(); step, ov = 640, 96
for x0 in range(0, W, step):
    a, b = max(0, x0 - ov), min(W, x0 + step + ov)
    ys = np.where((tri[:, a:b] == .5).any(axis=1))[0]
    if len(ys) == 0:
        continue
    r0, r1 = max(0, ys.min() - 40), min(tri.shape[0], ys.max() + 40)
    out = estimate_alpha_cf(img[r0:r1, a:b], tri[r0:r1, a:b], laplacian_kwargs={'epsilon': 1e-7, 'radius': 1},
                            cg_kwargs={'maxiter': 3000, 'rtol': 1e-7})
    alpha[r0:r1, x0:min(W, x0 + step)] = out[:, x0 - a:x0 - a + min(step, W - x0)]
alpha = sstep(.10, .90, np.clip(alpha, 0, 1)).astype(np.float32)        # a leaf is there or it is not: the matte is firmed up
body = (alpha > .5).astype(np.uint8)
num, lbl, stats, _ = cv2.connectedComponentsWithStats(body, connectivity=8)
main = lbl[-1, W // 2]
alpha[np.isin(lbl, [i for i in range(1, num) if i != main and stats[i, cv2.CC_STAT_AREA] < 400])] = 0   # specks away from the body
alpha[cv2.dilate(body, np.ones((5, 5), np.uint8)) == 0] = 0
near = np.zeros((H, W), np.float32); near[Y0:Y1] = alpha; near[Y1:] = 1

rows = np.where(((alpha > .01) & (alpha < .99)).any(axis=1))[0]
e0, e1 = max(0, rows.min() - 30), min(alpha.shape[0], rows.max() + 30)
F = estimate_foreground_ml(img[e0:e1], alpha[e0:e1].astype(np.float64))
edge = (alpha[e0:e1] > .01) & (alpha[e0:e1] < .99)
col = work.copy()
col[Y0 + e0:Y0 + e1][edge] = (np.clip(F[..., ::-1], 0, 1) * 255 + .5).astype(np.uint8)[edge]
np.save(f'{OUT}/a_near.npy', near); cv2.imwrite(f'{OUT}/c_near.png', col)
print('near: edge pixels', int(edge.sum()), '| first row', int(np.where(near.max(axis=1) > .02)[0].min()))

# ── fern ─────────────────────────────────────────────────────────────
FY = 2200
a_, b_ = band(FY, FY + 1100), band(H - 1100, H)
o = FY + 1100 - (H - 1100)                                    # rows the two bands share
kf, cf = np.linalg.lstsq(np.stack([b_[:o].ravel(), np.ones(o * W, np.float32)], 1), a_[1100 - o:].ravel(), rcond=None)[0]
b_ = b_ * kf + cf
f = np.zeros((H - FY, W), np.float32); f[:1100 - o] = a_[:1100 - o]
t = np.linspace(0, 1, o, dtype=np.float32)[:, None]
f[1100 - o:1100] = a_[1100 - o:] * (1 - t) + b_[:o] * t; f[1100:] = b_[o:]
f = (f - f.min()) / (f.max() - f.min())
lum = cv2.cvtColor(work[FY:], cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
detail = lum - cv2.GaussianBlur(lum, (0, 0), 9)               # a lit frond stands in front of the shade behind it
fa = cv2.GaussianBlur(sstep(.455, .545, cv2.GaussianBlur(f, (0, 0), 2) + detail * .16), (0, 0), .8)
num, lbl = cv2.connectedComponents((fa > .5).astype(np.uint8), connectivity=8)
keep = np.unique(lbl[-2]); keep = keep[keep != 0]             # only what is joined to the foot of the frame
fa = fa * cv2.GaussianBlur(np.isin(lbl, keep).astype(np.float32), (0, 0), 1.5)
fern = np.zeros((H, W), np.float32); fern[FY:] = fa
np.save(f'{OUT}/a_fern.npy', fern)
print('fern: first row', int(np.where(fern.max(axis=1) > .02)[0].min()), '| lowest edge row', int(np.where(((fern > .02) & (fern < .98)).any(axis=1))[0].max()))

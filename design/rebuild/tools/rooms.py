#!/usr/bin/env python3
"""The two rooms' photographs: the evening as one print, the morning as three planes over its own sky.

  python3 rooms.py <AboutImage1.jpg> <AboutImage2.jpg> <dst dir> <sam enc.onnx> <sam dec.onnx> <depth.onnx> [views dir]

Nothing in either photograph is retouched: the evening is only resized, and the morning is only cut. What the page
shows at rest is the photograph, to within the rounding of its files (the proof is printed).

The morning (AboutImage2, 1536 x 2048, a file in 8 px blocks):

  sky    its sky as a smooth field of its own colours: the sure sky averaged, carried on under the land, and sampled
         on a 25 x 29 grid that a uniform cubic B-spline runs through. rooms.js draws the same spline from sky.json,
         so what stands behind the land on the page is the field the land was cut against.
  land   everything that is not that field, its edge against the sky matted by distance from the field and its own
         colour there taken exactly: c = a f + (1 - a) s, so f = (c - (1 - a) s) / a.
  near   the row of the circle on this side, with its chairs: each person and chair found with Segment Anything from
         a point or two, depth (Depth Anything V2 small) finishing the heads Segment Anything stops short of, the
         piece made solid from its outline down, the outline matted in the image (closed form, on a copy with the
         file's blocks taken down) and the colours either side of it parted, so each plane keeps only its own.
  far    the trees that stand behind the cabin, found with Segment Anything; they part from the cabin on the roof's
         own edge, a line fitted through the masks' lowest pixels.
  mid    the cabin and the far side of the circle: the rest.

Models (not in the repository; given on the command line):
  Segment Anything ViT-B as two quantized ONNX files, an encoder taking x [1, 3, 1024, 1024] and a decoder taking
    point prompts (sha256 cf99a3b7...33df6a and 40b02c2f...812b42e). This decoder returns its mask squeezed toward the
    top on a crop wider than it is tall; Sam.mask() below puts the rows back (measured on a drawn rectangle).
  Depth Anything V2 small, ONNX (github.com/fabio-sim/Depth-Anything-ONNX, release v2.0.0;
    sha256 d2b11a11...2f2562be).
Needs numpy, opencv, pillow, onnxruntime, pymatting.
"""
import json
import os
import sys
import time

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
from pymatting import estimate_alpha_cf, estimate_foreground_ml

EVENING, MORNING, DST, SAM_ENC, SAM_DEC, DEPTH = sys.argv[1:7]
VIEWS = sys.argv[7] if len(sys.argv) > 7 else None
os.makedirs(DST, exist_ok=True)
if VIEWS:
    os.makedirs(VIEWS, exist_ok=True)


def photograph(path):
    """the file as a camera meant it (its orientation applied), b g r"""
    return np.ascontiguousarray(np.array(ImageOps.exif_transpose(Image.open(path)).convert('RGB'))[..., ::-1])


def view(name, img, q=90):
    if VIEWS:
        cv2.imwrite(f'{VIEWS}/{name}.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, q])


im8 = photograph(MORNING)
H, W = im8.shape[:2]
im = im8.astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = xx / (W - 1), yy / (H - 1)

# ── the sky ──────────────────────────────────────────────────────────────────────────────────────────────────────
# 1. sky that is surely sky: blue, joined to the top edge, and a few pixels clear of anything else
b, g, r = im[..., 0], im[..., 1], im[..., 2]
blue = ((b - r > 60) & (b > 165) & (g - r > 20) & (v < .40)).astype(np.uint8)
_, lab = cv2.connectedComponents(blue, connectivity=4)
joined = np.isin(lab, np.unique(lab[0][blue[0] > 0])) & (blue > 0)
known = cv2.erode(joined.astype(np.uint8), np.ones((11, 11), np.uint8)).astype(np.float32)

# 2. a smooth field through it: the sky averaged over ~40 px where there is sky, carried on under the land by letting
#    it spread (a membrane), so nothing of a speck, a streak or the file's own blocks is in it
K = 8
sw, sh = W // K, H // K
num = cv2.resize(im * known[..., None], (sw, sh), interpolation=cv2.INTER_AREA)
den = cv2.resize(known, (sw, sh), interpolation=cv2.INTER_AREA)
num = cv2.GaussianBlur(num, (0, 0), 3)
den = cv2.GaussianBlur(den, (0, 0), 3)
have = den > .35
f = np.where(have[..., None], num / np.maximum(den, 1e-6)[..., None], 0).astype(np.float32)
# what the land hides: first the nearest sky above it in its column (so the pale of the horizon runs on down), then relaxed
for x in range(sw):
    col = np.where(have[:, x])[0]
    if len(col):
        last = col.max(); f[last + 1:, x] = f[last, x]
        first = col.min(); f[:first, x] = f[first, x]
        for y in np.where(~have[first:last, x])[0] + first:
            f[y, x] = f[y - 1, x]
missing = ~have.any(axis=0)
if missing.any():
    good = np.where(~missing)[0]
    for x in np.where(missing)[0]:
        f[:, x] = f[:, good[np.argmin(np.abs(good - x))]]
for _ in range(1500):                                    # relax what was carried in, the known sky held
    avg = (np.roll(f, 1, 0) + np.roll(f, -1, 0) + np.roll(f, 1, 1) + np.roll(f, -1, 1)) / 4
    avg[0] = f[0]; avg[-1] = f[-1]; avg[:, 0] = f[:, 0]; avg[:, -1] = f[:, -1]
    f = np.where(have[..., None], f, avg)
f = cv2.GaussianBlur(f, (0, 0), 1.2)

# 3. the spline's control colours: sampled from the field, GU across and GV down to V_HOLD; below that and outside the
#    photograph the field holds its edge values
V_HOLD = .40
GU, GV = 25, 29
G = np.zeros((GV, GU, 3), np.float32)
for j, vv in enumerate(np.linspace(0, V_HOLD, GV)):
    for i, uu in enumerate(np.linspace(0, 1, GU)):
        G[j, i] = f[min(sh - 1, int(round(vv * (sh - 1)))), min(sw - 1, int(round(uu * (sw - 1))))]
G = np.round(G * 4) / 4                                   # quarter levels: what the page is given


def bspline_axis(t, n):
    """index and the four weights of a uniform cubic B-spline with n control points over t in 0..1, ends held"""
    s = np.clip(t, 0, 1) * (n - 1)
    i = np.minimum(np.floor(s).astype(np.int32), n - 2)
    x = s - i
    w = np.stack([(1 - x) ** 3, 3 * x ** 3 - 6 * x ** 2 + 4, -3 * x ** 3 + 3 * x ** 2 + 3 * x + 1, x ** 3], -1) / 6
    return np.clip(np.stack([i - 1, i, i + 1, i + 2], -1), 0, n - 1), w


def sky_at(uu, vv):
    iu, wu = bspline_axis(uu, GU)
    iv, wv = bspline_axis(vv / V_HOLD, GV)
    out = np.zeros(uu.shape + (3,), np.float32)
    for a in range(4):
        for c in range(4):
            out += G[iv[..., a], iu[..., c]] * (wv[..., a] * wu[..., c])[..., None]
    return out


S = sky_at(u, v)
d = np.sqrt(((im - S) ** 2).sum(-1))
# what is not sky. Over-stated on purpose: c = a f + (1 - a) s then has an f in range.
T0, T1 = 10., 62.
a_land = np.clip((d - T0) / (T1 - T0), 0, 1)
a_land = a_land * a_land * (3 - 2 * a_land)
a_land[v > .46] = 1
open_sky = (a_land < .5).astype(np.uint8)
_, lab = cv2.connectedComponents(open_sky, connectivity=4)
top = np.isin(lab, np.unique(lab[0][open_sky[0] > 0])) & (open_sky > 0)
rim = cv2.dilate(top.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
a_land = np.where(rim | (a_land >= .999), a_land, 1.0).astype(np.float32)
sk = a_land < .01
print('sky: share', round(float(sk.mean()), 4), '| the field against the photograph there: rms', round(float(np.sqrt(((im - S)[sk] ** 2).mean())), 2),
      'p99 |diff|', round(float(np.percentile(np.abs(im - S)[sk].max(1), 99)), 1))
view('sky-field', cv2.resize(S, (W // 2, H // 2)).astype(np.uint8))


# ── Segment Anything and depth ───────────────────────────────────────────────────────────────────────────────────
class Sam:
    """one encode per crop, any number of point prompts after it"""
    MEAN = np.array([123.675, 116.28, 103.53], np.float32)
    STD = np.array([58.395, 57.12, 57.375], np.float32)
    enc = dec = None

    def __init__(self, bgr):
        if Sam.enc is None:
            so = ort.SessionOptions(); so.intra_op_num_threads = 2
            Sam.enc = ort.InferenceSession(SAM_ENC, so, providers=['CPUExecutionProvider'])
            Sam.dec = ort.InferenceSession(SAM_DEC, so, providers=['CPUExecutionProvider'])
        self.h, self.w = bgr.shape[:2]
        self.s = 1024.0 / max(self.h, self.w)
        nh, nw = int(round(self.h * self.s)), int(round(self.w * self.s))
        x = (cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) - Sam.MEAN) / Sam.STD
        pad = np.zeros((1024, 1024, 3), np.float32); pad[:nh, :nw] = x
        self.emb = Sam.enc.run(None, {'x': pad.transpose(2, 0, 1)[None]})[0]

    def mask(self, pos, neg=()):
        # This export of the decoder cuts its mask to the picture as though the picture were as tall as it is wide, so
        # on a wide crop the mask comes back squeezed toward the top by h / 1024 (measured on a drawn rectangle: at
        # 737 x 1536 a rectangle at rows 200..500 came back at 144..358; at 1147 x 1536, at 224..559). The rows are put
        # back here. Only the first 1024 rows of a crop wider than it is tall are seen at all.
        assert self.w >= self.h and self.h <= 1024, 'crop must be wider than tall and at most 1024 rows'
        pts = np.array(list(pos) + list(neg) + [(0, 0)], np.float32) * self.s
        labels = np.array([1] * len(pos) + [0] * len(neg) + [-1], np.float32)
        out = Sam.dec.run(None, {'image_embeddings': self.emb, 'point_coords': pts[None], 'point_labels': labels[None],
                                 'mask_input': np.zeros((1, 1, 256, 256), np.float32), 'has_mask_input': np.zeros(1, np.float32),
                                 'orig_im_size': np.array([self.h, self.w], np.float32)})
        m = out[0][0]
        k = int(np.argmax(out[1][0])) if m.shape[0] > 1 else 0
        rows = max(1, int(round(self.h * self.h / 1024.0)))
        lg = cv2.resize(m[k][:rows], (self.w, self.h), interpolation=cv2.INTER_LINEAR)
        return lg > 0, float(out[1][0][k] if m.shape[0] > 1 else out[1][0][0])


def found(crop, y0, things, name, seed):
    """the union of Segment Anything's masks for each thing: {name: (points on it, points off it)} as shares of the photograph"""
    sam = Sam(crop)
    P = lambda fx, fy: (fx * W, fy * H - y0)
    union = np.zeros(crop.shape[:2], bool)
    shown = crop.copy()
    rng = np.random.default_rng(seed)
    for what, (pos, neg) in things.items():
        pos = [P(*p) for p in pos]; neg = [P(*p) for p in neg]
        m, score = sam.mask(pos, neg)
        union |= m
        shown[m] = (shown[m] * .45 + rng.integers(60, 255, 3) * .55).astype(np.uint8)
        for (px, py) in pos:
            cv2.circle(shown, (int(px), int(py)), 7, (0, 0, 255), -1)
        for (px, py) in neg:
            cv2.circle(shown, (int(px), int(py)), 7, (255, 0, 0), -1)
        print(f'  {what:18s} score {score:.2f} area {m.mean():.3f}')
    view(name, cv2.resize(shown, (W * 3 // 4, crop.shape[0] * 3 // 4)), 88)
    return union


def nearness(bgr):
    """Depth Anything V2 small: relative nearness, 0 far .. 1 near, at the picture's own size"""
    so = ort.SessionOptions(); so.intra_op_num_threads = 2
    net = ort.InferenceSession(DEPTH, so, providers=['CPUExecutionProvider'])
    h, w = bgr.shape[:2]
    x = cv2.resize(bgr, (518, 518), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    dd = net.run(None, {'l_x_': x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    dd = (dd - dd.min()) / (dd.max() - dd.min() + 1e-9)
    return cv2.resize(dd, (w, h), interpolation=cv2.INTER_CUBIC)


# ── the near row ─────────────────────────────────────────────────────────────────────────────────────────────────
# each person and chair on this side, from a point or two (on it; off it), in the lower 1024 rows at full resolution
print('the near row:')
y0 = H - 1024
near_things = {
    'man white tee':    ([(.170, .590), (.110, .668), (.172, .574)], [(.130, .545), (.215, .600)]),
    'woman red hair':   ([(.072, .585), (.060, .615), (.075, .567)], [(.150, .560), (.118, .600)]),
    'dark chair':       ([(.030, .760)], []),
    'dark hair, white': ([(.275, .590), (.275, .652), (.275, .573)], [(.330, .560), (.309, .605), (.225, .600)]),
    'curly hair':       ([(.451, .597), (.457, .655), (.451, .574)], [(.520, .580), (.489, .622), (.405, .600)]),
    'chair left':       ([(.250, .730), (.215, .700)], []),
    'chair mid':        ([(.395, .700)], []),
    'backpack':         ([(.440, .775)], []),
    'ponytail':         ([(.632, .592), (.632, .652), (.630, .574)], [(.560, .560), (.700, .590)]),
    'long hair':        ([(.824, .580), (.835, .635), (.850, .600)], [(.760, .550), (.794, .604), (.790, .630), (.770, .615)]),
    'adidas':           ([(.925, .565), (.934, .625), (.925, .548)], [(.860, .540)]),
    'chair right a':    ([(.640, .735)], []),
    'chair right b':    ([(.850, .705)], []),
    'chair right c':    ([(.930, .690)], []),
    'bag':              ([(.948, .727)], []),
}
sam = np.zeros((H, W), bool)
sam[y0:] = found(im8[y0:], y0, near_things, 'near-found', 3)
depth = nearness(im8).astype(np.float32)

# Segment Anything says who is in the near row, person by person (so nobody of the far side is cut in two); it stops
# short where dark hair stands against the shade, so depth finishes each head within 35 px of it; and nothing that
# depth puts with the far side stays in.
NEAR, MID = .50, .36
db = cv2.GaussianBlur(depth, (0, 0), 3)
reach = cv2.dilate(sam.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (71, 71))) > 0
sam = ((sam & (depth > MID)) | ((db > NEAR) & reach))
sam = cv2.morphologyEx(sam.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
sam = cv2.morphologyEx(sam.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)) > 0
n, lab, stats, _ = cv2.connectedComponentsWithStats(sam.astype(np.uint8), connectivity=8)
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] < 600:
        sam[lab == i] = False                           # stray flecks
CAP = int(.672 * H)                                     # between one person and the next the near row begins at the chairs' tops
env = np.minimum(np.where(sam.any(axis=0), sam.argmax(axis=0), H), CAP).astype(np.int32)
rows = np.arange(H)[:, None]
solid = rows >= env[None, :]                            # everything from the outline down: nothing behind it has to be invented
own = env < CAP - 2                                     # where the outline is a person's or a chair's own, the image decides the edge

# the outline matted in a band 13 px either side of it, on a copy with the blocks' edges taken down, so the matte
# follows hair and not blocks
fg = cv2.erode(solid.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27))) > 0
bg = cv2.dilate(solid.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27))) == 0
ya, yb = max(0, int(env.min()) - 40), min(H, CAP + 40)
tri = np.full((H, W), .5, np.float64); tri[fg] = 1; tri[bg] = 0
box = im8[ya:yb][..., ::-1].astype(np.float64) / 255
softened = cv2.bilateralFilter(im8[ya:yb], 9, 28, 5)[..., ::-1].astype(np.float64) / 255
t0 = time.time()
a_cf = estimate_alpha_cf(softened, tri[ya:yb])
print('  closed-form matte', round(time.time() - t0, 1), 's')
a_near = np.where(solid, 1., 0.)
a_near[ya:yb] = cv2.GaussianBlur(a_cf, (0, 0), 1.1)
# along the cap (ground against ground) a plain soft step, 7 px either side, eased into the matted stretches
step = np.clip((rows - (CAP - 7)) / 14., 0, 1); step = step * step * (3 - 2 * step)
soft_cols = cv2.GaussianBlur((~own).astype(np.float32)[None, :], (0, 0), 6).ravel()
a_near = np.clip(a_near * (1 - soft_cols[None, :]) + step * soft_cols[None, :], 0, 1)
a_near[a_near < .02] = 0; a_near[a_near > .98] = 1
a_near[rows.repeat(W, 1) > CAP + 30] = 1
a_near[rows.repeat(W, 1) < env.min() - 30] = 0

# the colours either side of the edge: what was behind it, exactly, and the near colour that then recomposes
band = (a_near > 0) & (a_near < 1)
F, B = estimate_foreground_ml(box, a_near[ya:yb], return_background=True)
F = np.clip(F, 0, 1); a = a_near[ya:yb][..., None]
with np.errstate(divide='ignore', invalid='ignore'):
    Bx = np.clip(np.where(a < 1, (box - a * F) / np.maximum(1 - a, 1e-6), B), 0, 1)
    Fx = np.clip(np.where(a > 0, (box - (1 - a) * Bx) / np.maximum(a, 1e-6), F), 0, 1)
err = np.abs(a * Fx + (1 - a) * Bx - box).max(-1)[band[ya:yb]]
print('  edge pixels', int(band.sum()), '| recomposition error there: max', round(float(err.max() * 255), 2), 'mean', round(float(err.mean() * 255), 3))
c_near = im8.copy(); c_under = im8.copy()
m = band[ya:yb]
c_near[ya:yb][m] = (Fx[..., ::-1] * 255 + .5).astype(np.uint8)[m]
c_under[ya:yb][m] = (Bx[..., ::-1] * 255 + .5).astype(np.uint8)[m]
a_near = a_near.astype(np.float32)
c_near = c_near.astype(np.float32); c_under = c_under.astype(np.float32)

# ── the trees behind the cabin ───────────────────────────────────────────────────────────────────────────────────
print('the trees behind the cabin:')
far_things = {
    'conifer':    ([(.465, .255), (.465, .300), (.463, .205)], [(.470, .345), (.40, .25), (.54, .25)]),
    'right tree': ([(.880, .300), (.800, .335), (.950, .290), (.930, .340)], [(.850, .392), (.70, .28), (.60, .345)]),
    'bushes':     ([(.735, .340), (.765, .335)], [(.735, .365), (.70, .30)]),
}
trees = np.zeros((H, W), bool)
trees[:1024] = found(im8[:1024], 0, far_things, 'far-found', 5)

# ── the planes ───────────────────────────────────────────────────────────────────────────────────────────────────
# the land's own colour at its edge against the sky
al = a_land[..., None]
with np.errstate(divide='ignore', invalid='ignore'):
    f_land = np.clip(np.where(al > 0, (im - (1 - al) * S) / np.maximum(al, 1e-6), im), 0, 255)

# In the trees' columns everything above the roof's edge is theirs. The roof is straight: a line through the masks'
# lowest pixels (the upper ones are gaps in a mask), carried the width of each group.
far_w = np.zeros((H, W), np.float32)
edge_soft = np.ones((H, W), np.float32)                 # the cabin's own alpha across the roof's edge under the trees
for x0, x1 in ((.405, .528), (.692, 1.0)):
    c0, c1 = int(x0 * W), int(x1 * W)
    cols = np.arange(c0, c1); mm = trees[:, c0:c1]
    has = mm.any(axis=0)
    bottom = np.where(has, H - 1 - mm[::-1].argmax(axis=0), 0).astype(np.float32)
    xs = cols[has]; ys = bottom[has]
    k, bb = np.polyfit(xs, ys, 1)
    for _ in range(3):
        keep = ys - (k * xs + bb) > -6
        k, bb = np.polyfit(xs[keep], ys[keep], 1)
    roof = k * cols + bb
    far_w[:, c0:c1] = np.where(yy[:, c0:c1] < roof[None, :] + 8, 1, far_w[:, c0:c1])   # the trees' plane runs 8 px under the edge
    t = np.clip((yy[:, c0:c1] - (roof[None, :] - 1.5)) / 3.0, 0, 1)                    # the cabin begins at the edge, soft over 3 px
    edge_soft[:, c0:c1] = t * t * (3 - 2 * t)
    print(f'  roof under the trees {x0:.3f}..{x1:.3f}: y = {k:.4f} x + {bb:.1f}')
planes = {
    'far': (f_land, a_land * far_w),
    'mid': (np.where(band[..., None], c_under, f_land), a_land * edge_soft),   # behind the near row's edge, what was behind it
    'near': (c_near, a_near),
}

# proof: at rest, over the sky field, it is the photograph
comp = S.copy()
for name in ('far', 'mid', 'near'):
    c, a = planes[name]
    a8 = np.round(a * 255) / 255
    comp = np.round(c) * a8[..., None] + comp * (1 - a8[..., None])
land = a_land > .01
diff = np.abs(comp - im).max(-1)
print('at rest over the sky field against the photograph, where there is land: mean', round(float(diff[land].mean()), 3), 'p99.9', round(float(np.percentile(diff[land], 99.9)), 2),
      'max', round(float(diff[land].max()), 1), '| pixels over 8 levels:', int((diff[land] > 8).sum()), 'of', int(land.sum()))


def bleed(c, a):
    """under a clear pixel put the nearest covered colour, so a scaled or subsampled edge has nothing foreign to mix in"""
    known = (a > .02).astype(np.uint8)
    out = c.copy()
    for _ in range(4):
        blur = cv2.blur(out * known[..., None], (9, 9)); wsum = cv2.blur(known.astype(np.float32), (9, 9))
        grow = (known == 0) & (wsum > 0)
        out[grow] = (blur / np.maximum(wsum, 1e-6)[..., None])[grow]
        known = known | grow.astype(np.uint8)
    return out


sizes = {}
for name, (c, a) in planes.items():
    bgra = np.dstack([np.clip(bleed(c, a), 0, 255), np.clip(a, 0, 1) * 255]).astype(np.float32)
    for tag, w in {'d': 1536, 'm': 1180}.items():
        out = bgra if w == W else cv2.resize(bgra, (w, round(H * w / W)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{DST}/{name}-{tag}.webp', (out + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
        sizes[f'{name}-{tag}'] = os.path.getsize(f'{DST}/{name}-{tag}.webp')
# the evening: one print
ev = photograph(EVENING); eh, ew = ev.shape[:2]
for tag, w in {'d': 1620, 'm': 1180}.items():
    cv2.imwrite(f'{DST}/evening-{tag}.webp', cv2.resize(ev, (w, round(eh * w / ew)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])
    sizes[f'evening-{tag}'] = os.path.getsize(f'{DST}/evening-{tag}.webp')
print({k: f'{s // 1024} KB' for k, s in sizes.items()})

# the sky's control colours for the page, r g b in quarter levels, and a plain gradient for where there is no script
Grgb = G[..., ::-1]
json.dump({'gu': GU, 'gv': GV, 'hold': V_HOLD, 'q': 4, 'rgb': np.round(Grgb * 4).astype(int).ravel().tolist()}, open(f'{DST}/sky.json', 'w'), separators=(',', ':'))
hx = lambda c: '#%02x%02x%02x' % tuple(int(round(float(x))) for x in c)
mid_col = Grgb[:, int(round(.5 * (GU - 1)))]
print('the plain gradient, down the middle of the photograph (colour at a share of its height):', ', '.join(f'{hx(mid_col[j])} {j / (GV - 1) * V_HOLD * 100:.1f}%' for j in range(0, GV, 4)))

if VIEWS:
    # the planes pulled apart over the sky (near at rest, cabin 90 px low, trees 200 px low): what shows along each edge
    def shift(arr, dy):
        out = np.zeros_like(arr)
        out[dy:] = arr[:-dy] if dy else arr
        return out
    apart = S.copy()
    for name, dy in (('far', 200), ('mid', 90), ('near', 0)):
        c, a = planes[name]
        cs, a_s = shift(c, dy), shift(a, dy)
        apart = cs * a_s[..., None] + apart * (1 - a_s[..., None])
    view('apart', cv2.resize(np.clip(apart, 0, 255).astype(np.uint8), (W * 3 // 4, H * 3 // 4)))

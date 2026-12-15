#!/usr/bin/env python3
"""The evening of the exchange (AboutImage1), parted into the people in front and the room behind them.

  python3 evening.py <AboutImage1.jpg> <dst dir> <sam enc.onnx> <sam dec.onnx> <rvm.onnx> [views dir]

Nothing in the photograph is retouched: it is cut once, along the outline of what stands in front of the wall (the
five people, the table and what is on it, the flag across its front), at the photograph's own px. The page lays the
two pieces back on each other where the camera had them, so with the room's light up the picture is the photograph
(the proof is printed); the page only turns the room's light down.

  front   the group. The people above the table's top: a matte made for people (Robust Video Matting), whose edge lies
          on the photograph's own, hair and shoulders alike; only a few px either side of it are left to the image.
          The table, what is on it, the flag, and everything below the table's top: Segment Anything, object by
          object, from a point or two each (the table's top a four-cornered shape of its own: Segment Anything takes
          the plates for holes), with the floor and the panelling never the group's, and where the wall shows
          through between arms and bodies a stroke drawn on the wall. The outline is matted in the image itself
          (closed form, in tiles) and the colours either side of it parted: c = a f + (1 - a) b, f and b each exact.
  room    everything else, with b carried in under the outline. Where the group hides it the wall was never
          photographed and nothing is invented there: the wall seen clear of the group is let spread in (a
          membrane), and the room goes over to it as the group's alpha rises, so it has no edge of its own; it is
          only ever seen out of focus, once the group has moved off it.

Writes front-d.webp and front-m.webp (2448 and 2048 square: the piece of the photograph the group stands in,
straight alpha, the group's own colours at its edge), room.webp (1536 x 2048: the whole photograph's wall),
room-blur.webp (768 x 1024: the room out of focus as the page shows it at rest), still.webp (what stands where the
page cannot draw: the group in the room's light turned down, as the page shows it at rest) and evening.json (where
the pieces lie in the photograph, and the lines the page sets its words by). The square files are the photograph
pressed to a square; the page lays each back over its own part of the photograph.

Models (not in the repository; given on the command line): Segment Anything ViT-B as two quantized ONNX files, as for
rooms.py (sha256 cf99a3b7...33df6a and 40b02c2f...812b42e). This decoder is only trusted on a 1536 x 1024 picture
(on others it returns its mask squeezed), so the window it is shown is always that. Robust Video Matting, ResNet-50,
fp32 (rvm_resnet50_fp32.onnx from its v1.0.0 release, sha256 25db300f...0e8a85c), run in a process of its own.
Needs numpy, opencv-contrib, pillow, onnxruntime, pymatting.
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

SRC, DST, SAM_ENC, SAM_DEC, RVM = sys.argv[1:6]
VIEWS = sys.argv[6] if len(sys.argv) > 6 else None
os.makedirs(DST, exist_ok=True)
if VIEWS:
    os.makedirs(VIEWS, exist_ok=True)

im8 = np.ascontiguousarray(np.array(ImageOps.exif_transpose(Image.open(SRC)).convert('RGB'))[..., ::-1])
H, W = im8.shape[:2]


# Above the table's top the people are a matte made for people (Robust Video Matting, its ResNet-50, run three times
# on the photograph from a third of the way down: its edge lies on the photograph's own, hair and shoulders alike);
# only a few px either side of that edge are left to the image to decide. The things on the table, and everything
# below its top, keep Segment Anything's shapes.
# (in a process of its own: the memory its runtime keeps is given back when it ends)
def _people(src_rgb, out_q):
    import onnxruntime as ort_
    so_ = ort_.SessionOptions(); so_.intra_op_num_threads = 2
    s_ = ort_.InferenceSession(RVM, so_, providers=['CPUExecutionProvider'])
    x_ = (src_rgb.astype(np.float32) / 255).transpose(2, 0, 1)[None]
    rec_ = [np.zeros((1, 1, 1, 1), np.float32)] * 4
    for _ in range(3):
        _, pha_, *rec_ = s_.run(None, {'src': x_, 'r1i': rec_[0], 'r2i': rec_[1], 'r3i': rec_[2], 'r4i': rec_[3], 'downsample_ratio': np.array([.25], np.float32)})
    np.save(out_q, np.clip(pha_[0, 0], 0, 1).astype(np.float32))


import multiprocessing as mp_
import tempfile
ry0 = int(.33 * H)
tmp_ = os.path.join(tempfile.mkdtemp(), 'people.npy')
p_ = mp_.get_context('fork').Process(target=_people, args=(np.ascontiguousarray(im8[ry0:, :, ::-1]), tmp_))
p_.start(); p_.join()
rv = np.zeros((H, W), np.float32); rv[ry0:] = np.load(tmp_)
print('  people matted', flush=True)

def view(name, img, q=88):
    if VIEWS:
        cv2.imwrite(f'{VIEWS}/{name}.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, q])


# ── who and what stands in front of the wall ─────────────────────────────────────────────────────────────────────
class Sam:
    MEAN = np.array([123.675, 116.28, 103.53], np.float32)
    STD = np.array([58.395, 57.12, 57.375], np.float32)

    def __init__(self, bgr):
        so = ort.SessionOptions(); so.intra_op_num_threads = 2
        self.enc = ort.InferenceSession(SAM_ENC, so, providers=['CPUExecutionProvider'])
        self.dec = ort.InferenceSession(SAM_DEC, so, providers=['CPUExecutionProvider'])
        assert bgr.shape[:2] == (1024, 1536)
        x = (cv2.resize(bgr, (1024, 683), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) - Sam.MEAN) / Sam.STD
        pad = np.zeros((1024, 1024, 3), np.float32); pad[:683, :1024] = x
        self.emb = self.enc.run(None, {'x': pad.transpose(2, 0, 1)[None]})[0]

    def mask(self, pos, neg=()):
        pts = np.array(list(pos) + list(neg) + [(0, 0)], np.float32) * (1024.0 / 1536)
        labels = np.array([1] * len(pos) + [0] * len(neg) + [-1], np.float32)
        out = self.dec.run(None, {'image_embeddings': self.emb, 'point_coords': pts[None], 'point_labels': labels[None],
                                  'mask_input': np.zeros((1, 1, 256, 256), np.float32), 'has_mask_input': np.zeros(1, np.float32),
                                  'orig_im_size': np.array([1024, 1536], np.float32)})
        m = out[0][0]
        k = int(np.argmax(out[1][0])) if m.shape[0] > 1 else 0
        return m[k] > 0, float(out[1][0][k] if m.shape[0] > 1 else out[1][0][0])


def filled(m):
    """a mask with the holes it encloses filled"""
    inv = (~m).astype(np.uint8)
    _, lab = cv2.connectedComponents(inv, connectivity=4)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return ~(np.isin(lab, edge) & (inv > 0))


# the window Segment Anything is shown: the group and the table, with black either side to make it 3:2
Y0 = int(.355 * H)
WW = int(round((H - Y0) * 1.5)); X0 = (W - WW) // 2
K = WW / 1536.0
win = cv2.copyMakeBorder(im8[Y0:], 0, 0, -X0, -X0, cv2.BORDER_CONSTANT, value=(0, 0, 0))
win = cv2.resize(win, (1536, 1024), interpolation=cv2.INTER_AREA)
# each thing from points on it and points off it, as shares of the photograph
PEOPLE = {
    'acdc':       ([(.235, .590), (.300, .470), (.190, .720)], [(.110, .450), (.330, .600)]),
    'acdc legs':  ([(.185, .760), (.150, .905)], [(.300, .800)]),
    'tall':       ([(.375, .435), (.385, .560)], [(.480, .470), (.290, .560)]),
    'girl':       ([(.495, .480), (.500, .545), (.500, .630)], [(.580, .450), (.420, .560)]),
    'her hand':   ([(.6064, .5093), (.5977, .5134), (.5935, .5185)], [(.570, .500), (.560, .520), (.640, .560)]),
    'white tee':  ([(.635, .470), (.645, .580), (.640, .670)], [(.560, .560), (.720, .480)]),
    'navy':       ([(.765, .465), (.800, .560), (.800, .680)], [(.700, .560), (.900, .560)]),
    'navy legs':  ([(.830, .820), (.860, .915)], [(.700, .800), (.930, .800)]),
}
BACK = {
    'floor':      ([(.12, .97), (.88, .96), (.93, .90), (.10, .86)], [(.15, .90), (.86, .90), (.5, .9)]),
    'panelling':  ([(.91, .80), (.06, .78)], [(.85, .80), (.15, .80)]),
}
THINGS = {
    'table':      ([(.500, .730), (.300, .720), (.700, .722)], [(.500, .900)]),
    'flag':       ([(.500, .900), (.300, .850), (.750, .850)], [(.100, .900), (.900, .950)]),
    'bottle':     ([(.425, .665)], []),
    'its neck':   ([(.4226, .6332), (.4231, .6473)], []),
    'sweets a':   ([(.318, .684)], []),
    'sweets b':   ([(.3626, .684)], []),
}
# the table's top, corner by corner (the plates and boxes on it are Segment Anything's holes)
TOP = [(.2882, .6968), (.7222, .6938), (.7956, .7749), (.2063, .7757)]
# where the wall shows bright through the group, each a stroke drawn on the wall: between her jaw and her plait,
# between his jaw and his collar, and the banner's edge down the side of a neck. (Between the legs on the right it shows too, dark against dark: left with the group,
# since no outline can be found there that is not the matte's own guess.)
# Each stroke: its two ends, how wide the band the image decides is, and how wide the stroke itself (px at the working
# size). The narrow gaps between arms and bodies get a narrow band, so the matte cannot reach into a dark shirt.
THROUGH = [((.5179, .4918), (.5179, .4918), 30, 8),        # the wall between her jaw and her plait
           ((.1795, .5890), (.1770, .6000), 30, 4),           # the white wall between the first one's arm and his shirt
           ((.1765, .6030), (.1730, .6170), 20, 2),           # and the strip of it below
           ((.7466, .5830), (.7466, .6420), 16, 6),           # the wood between the white T-shirt's arm and the navy one
           ((.8690, .5760), (.8690, .6540), 32, 6),           # the green flag between the navy one's body and arm
           ((.7530, .5880), (.7530, .6100), 12, 4)]           # and the flag's green beside the wood

t0 = time.time()
sam = Sam(win)
P = lambda fx, fy: ((fx * W - X0) / K, (fy * H - Y0) / K)
shown = win.copy()
rng = np.random.default_rng(7)


def found(things, fill):
    union = np.zeros((1024, 1536), bool)
    for what, (pos, neg) in things.items():
        m, score = sam.mask([P(*p) for p in pos], [P(*p) for p in neg])
        m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
        if fill:
            m = filled(m)
        union |= m
        shown[m] = (shown[m] * .45 + rng.integers(60, 255, 3) * .55).astype(np.uint8)
        for (px, py) in [P(*p) for p in pos]:
            cv2.circle(shown, (int(px), int(py)), 5, (0, 0, 255), -1)
        for (px, py) in [P(*p) for p in neg]:
            cv2.circle(shown, (int(px), int(py)), 5, (255, 0, 0), -1)
        print(f'  {what:10s} score {score:.2f} area {m.mean():.3f}')
    return union


print('in front of the wall:')
people = found(PEOPLE, True)                              # a print on a shirt is a hole to Segment Anything: filled, person by person
things = found(THINGS, False)
back = found(BACK, False)
cv2.fillPoly(shown, [np.array([P(*p) for p in TOP], np.int32)], (60, 200, 255))
print('  Segment Anything', round(time.time() - t0, 1), 's')

# The piece of the photograph the group is kept in (shares of it: left, top, right, bottom), and the working size:
# the one at which that piece is 2048 px across, more than the page ever shows it at.
FRONT = (.110, .392, .9235, 1.0)
S = 1.
w, h = W, H
img = im8.copy()


def to_work(m):
    """a mask of the window, at the working size"""
    full = np.zeros((H - Y0, WW), np.float32)
    full[:] = cv2.resize(m.astype(np.float32), (WW, H - Y0), interpolation=cv2.INTER_LINEAR)
    out = np.zeros((H, W), np.float32); out[Y0:] = full[:, -X0:-X0 + W]
    return cv2.resize(out, (w, h), interpolation=cv2.INTER_AREA) > .5


people_w = to_work(people)
table_w = to_work(things)
cv2.fillPoly(tw := np.zeros((h, w), np.uint8), [np.array([(fx * w, fy * h) for fx, fy in TOP], np.int32)], 1)
table_w = filled(cv2.morphologyEx((table_w | (tw > 0)).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) > 0)
M = people_w | table_w
# the floor and the panelling where the group's shapes (closed, filled) took them in: between legs, round shoes, beside
# the table's cloth. 5 px in from their own edge, so the matte still decides the line itself
back_w = cv2.erode(to_work(back).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) > 0
M &= ~back_w
n, lab, stats, _ = cv2.connectedComponentsWithStats(M.astype(np.uint8), connectivity=8)
big = stats[1:, cv2.CC_STAT_AREA].max()
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] < .005 * big:
        M[lab == i] = False                               # stray flecks (a piece of tape on the banner's corner, taken for her hand)
print('  share of the photograph:', round(float(M.mean()), 4))

# ── the outline, matted in the image ─────────────────────────────────────────────────────────────────────────────
# sure of the group 9 px inside Segment Anything's line, sure of the wall 13 px outside it; between them the image
# decides (closed form). Where the wall shows through the group the same, from a point named on the wall.
# Segment Anything draws its shapes on a picture 2.5 times coarser than the photograph: their edge can stand 10 px off
# the real one, and its staircase over the bright banner was taken as sure. So the shape is first laid onto the
# photograph's own edges (a guided filter, 12 px about each point), and only what is then sure either way is sure:
# the image decides a band a few px either side of the edge it actually has (and no more than 24 px from the shape).
ring = lambda m, r: cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_DILATE if r > 0 else cv2.MORPH_ERODE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * abs(r) + 1, 2 * abs(r) + 1))) > 0
IN, OUTR = 13, 19
fg = ring(M, -IN)
bg = ~ring(M, OUTR)
up = (np.arange(h)[:, None] < int(TOP[0][1] * h + 8)) & ~ring(table_w, 30)
core = rv > .5
band_ = ring(core, 20) & ~ring(core, -20)                 # the image decides no further than 20 px from that edge
fg = np.where(up, ring(rv > .97, -3) | (core & ~band_), fg)
bg = np.where(up, ring(rv < .03, -3) | (~core & ~band_), bg)
bg &= ~fg
bg |= ring(back_w, -4)
tri = np.full((h, w), .5, np.float64); tri[fg] = 1; tri[bg] = 0
for (ax, ay), (bx, by), bw, sw in THROUGH:
    pa, pb = (int(round(ax * w)), int(round(ay * h))), (int(round(bx * w)), int(round(by * h)))
    cv2.line(wide := np.zeros((h, w), np.uint8), pa, pb, 1, bw)
    tri[wide > 0] = .5
    cv2.line(thin := np.zeros((h, w), np.uint8), pa, pb, 1, sw)
    tri[thin > 0] = 0
unknown = tri == .5
print(f'  in doubt: {int(unknown.sum())} px', flush=True)
rgb = img[..., ::-1].astype(np.float64) / 255
acc = np.zeros((h, w), np.float64); wsum = np.zeros((h, w), np.float64)
TS, OV = 640, 96
t0 = time.time(); nt = 0
for ty in range(0, h, TS - OV):
    for tx in range(0, w, TS - OV):
        y1, x1 = min(h, ty + TS), min(w, tx + TS)
        y0, x0 = max(0, y1 - TS), max(0, x1 - TS)
        if not unknown[y0:y1, x0:x1].any():
            continue
        t = tri[y0:y1, x0:x1]
        if not (t == 0).any() or not (t == 1).any():      # a tile with only one side in it: the doubt goes to that side
            a = np.full(t.shape, 1. if (t == 1).any() else 0.)
        else:
            a = estimate_alpha_cf(rgb[y0:y1, x0:x1], t)
        # each tile's say falls to nothing at its edges, except where they are the picture's own
        yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]
        wy = np.minimum(np.where(y0 > 0, yy + 1, 1e9), np.where(y1 < h, (y1 - y0) - yy, 1e9))
        wx = np.minimum(np.where(x0 > 0, xx + 1, 1e9), np.where(x1 < w, (x1 - x0) - xx, 1e9))
        wt = np.clip(np.minimum(wy, wx) / OV, 1e-3, 1)
        acc[y0:y1, x0:x1] += a * wt; wsum[y0:y1, x0:x1] += wt
        nt += 1
alpha = np.where(unknown & (wsum > 0), acc / np.maximum(wsum, 1e-9), tri)
alpha = np.where(unknown, cv2.GaussianBlur(alpha, (0, 0), 1.0), alpha)   # the matte's own speckle, where dark stands against dark
alpha[alpha < .02] = 0; alpha[alpha > .98] = 1
print(f'  outline: {int(unknown.sum())} pixels in doubt, {nt} tiles, {time.time() - t0:.1f} s')

# the colours either side of the outline: what was behind it, exactly, and the group's own colour that then recomposes
F, B = estimate_foreground_ml(rgb, alpha, return_background=True)
F = np.clip(F, 0, 1); A = alpha[..., None]
with np.errstate(divide='ignore', invalid='ignore'):
    Bx = np.clip(np.where(A < 1, (rgb - A * F) / np.maximum(1 - A, 1e-6), B), 0, 1)
    Fx = np.clip(np.where(A > 0, (rgb - (1 - A) * Bx) / np.maximum(A, 1e-6), F), 0, 1)
band = (alpha > 0) & (alpha < 1)
err = np.abs(A * Fx + (1 - A) * Bx - rgb).max(-1)[band]
print(f'  edge pixels {int(band.sum())} | laid back on each other they differ from the photograph by at most {err.max() * 255:.2f} of 255 (mean {err.mean() * 255:.3f})')
del F, B, err
Fx, Bx, rgb, A = Fx.astype(np.float32), Bx.astype(np.float32), rgb.astype(np.float32), A.astype(np.float32)
import gc; gc.collect()

# ── the room: the wall, with nothing invented behind the group ───────────────────────────────────────────────────
# Behind the group the wall was never photographed. The wall seen clear of the group (its alpha under 0.05) is let
# spread in over everything else until it is smooth (a membrane), coarse to fine. Toward the group's edge the room
# goes over to that membrane as the group's alpha rises (none of it where alpha is 0.05, all of it from 0.98), so it
# has no edge of its own anywhere; and the group's colour at its edge is worked out again against the room as it now
# is, so the two laid back on each other are still the photograph.
clear = (alpha < .05).astype(np.float32)
room = Bx.astype(np.float32)


def avg4(f):
    p_ = np.pad(f, ((1, 1), (1, 1), (0, 0)), mode='edge')
    return (p_[:-2, 1:-1] + p_[2:, 1:-1] + p_[1:-1, :-2] + p_[1:-1, 2:]) * .25


f = None
for k in (16, 8, 4):
    sw, sh = w // k, h // k
    num = cv2.resize(room * clear[..., None], (sw, sh), interpolation=cv2.INTER_AREA)
    den = cv2.resize(clear, (sw, sh), interpolation=cv2.INTER_AREA)
    have = den > .6
    known = np.where(have[..., None], num / np.maximum(den, 1e-6)[..., None], 0).astype(np.float32)
    if f is None:
        f = known.copy()
        for y in range(sh):                               # start from the nearest wall seen in each row
            xs_ = np.where(have[y])[0]
            if len(xs_):
                miss = np.where(~have[y])[0]
                f[y, miss] = known[y, xs_[np.abs(xs_[None, :] - miss[:, None]).argmin(1)]]
    else:
        f = np.where(have[..., None], known, cv2.resize(f, (sw, sh), interpolation=cv2.INTER_LINEAR))
    for _ in range(500):
        f = np.where(have[..., None], f, avg4(f))
under = cv2.resize(f, (w, h), interpolation=cv2.INTER_CUBIC)
wgt = np.clip((alpha.astype(np.float32) - .05) / .93, 0, 1)[..., None]
wgt = wgt * wgt * (3 - 2 * wgt)
room = np.clip(room * (1 - wgt) + under * wgt, 0, 1)
with np.errstate(divide='ignore', invalid='ignore'):
    Fx = np.clip(np.where(A > 0, (rgb - (1 - A) * room) / np.maximum(A, 1e-6), Fx), 0, 1).astype(np.float32)
del under, f, wgt; gc.collect()
print('  the room filled', flush=True)

# ── the proof, and the files ─────────────────────────────────────────────────────────────────────────────────────
back = A * Fx + (1 - A) * room
d = np.abs(back - rgb).max(-1) * 255
print(f'  the two pieces laid back on each other against the photograph: mean {d.mean():.4f} of 255, max {d.max():.2f}')

ys, xs = np.where(alpha > 0)
bx0, by0, bx1, by1 = [int(round(c * n)) for c, n in zip(FRONT, (w, h, w, h))]
print('  reach', xs.min(), bx0, xs.max(), bx1, ys.min(), by0)
if VIEWS:
    np.save(f'{VIEWS}/alpha-dbg.npy', alpha.astype(np.float16))
assert xs.min() > bx0 + 8 and xs.max() < bx1 - 8 and ys.min() > by0 + 8, 'the group reaches the edge of its piece'
top_of = lambda x0, x1: int(np.where((alpha[:, int(x0 * w):int(x1 * w)] > .5).any(1))[0].min())
lines = {
    'heads': top_of(.33, .42) / h,                         # the top of the tallest head
    'crown': float(np.median([top_of(.26, .33), top_of(.45, .54), top_of(.58, .68), top_of(.71, .81)])) / h,   # of the others
    'left': xs.min() / w, 'right': xs.max() / w,           # the group's reach, elbow to elbow
    'table': TOP[0][1], 'cloth': TOP[3][1],
}
print('  lines', {k_: round(float(v), 4) for k_, v in lines.items()})


def square(arr, n, a=None):
    """a piece pressed to n x n; with alpha, colour and alpha are brought down together and parted again"""
    if a is None:
        return np.clip(cv2.resize(arr.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA), 0, 1)
    al = cv2.resize(a.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA)
    pm = cv2.resize((arr * a[..., None]).astype(np.float32), (n, n), interpolation=cv2.INTER_AREA)
    col = np.where(al[..., None] > 1e-4, pm / np.maximum(al[..., None], 1e-4), 0)
    return np.dstack([np.clip(col, 0, 1), np.clip(al, 0, 1)])


def webp(name, arr, q):
    im_ = Image.fromarray((arr * 255 + .5).astype(np.uint8), 'RGBA' if arr.shape[2] == 4 else 'RGB')
    im_.save(f'{DST}/{name}', 'WEBP', quality=q, method=6)
    return [arr.shape[1], arr.shape[0], round(os.path.getsize(f'{DST}/{name}') / 1024)]


def window(n_w, n_h):
    """how much of the room's light reaches each part of the photograph at rest: none at its edges, so the wall
    has no frame (film.js draws the same)"""
    v_, u_ = np.mgrid[0:n_h, 0:n_w].astype(np.float32)
    u_ = (u_ + .5) / n_w; v_ = (v_ + .5) / n_h
    ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    return ss(u_ / .22) * ss((1 - u_) / .22) * ss((v_ - .04) / .30)


LIT = .25                                                 # the room's light at rest: film.js's EVE.lit
SPACE = np.array([5, 8, 12], np.float32) / 255            # --space
fr, ro = Fx[by0:by1, bx0:bx1], room
files = {
    'front-d': webp('front-d.webp', square(fr, 2448, alpha[by0:by1, bx0:bx1]), 90),
    'front-m': webp('front-m.webp', square(fr, 2048, alpha[by0:by1, bx0:bx1]), 90),
    'room': webp('room.webp', np.clip(cv2.resize(ro.astype(np.float32), (1536, 2048), interpolation=cv2.INTER_AREA), 0, 1), 84),
}
# The room out of focus, as the page shows it at rest behind the group: a lens's blur (a disc 2.3% of the photograph's
# width across each way, summed as light) of the room pressed to its square, softened by a quarter of that again.
sq = np.clip(cv2.resize(ro.astype(np.float32), (768, 1024), interpolation=cv2.INTER_AREA), 0, 1)
r_ = 18
disc = np.zeros((2 * r_ + 1, 2 * r_ + 1), np.float32)
cv2.circle(disc, (r_, r_), r_, 1, -1, lineType=cv2.LINE_AA)
disc /= disc.sum()
lin_ = sq ** 2.2
bl = cv2.filter2D(lin_, -1, disc, borderType=cv2.BORDER_REFLECT)
bl = cv2.GaussianBlur(bl, (0, 0), 4.5, borderType=cv2.BORDER_REFLECT) ** (1 / 2.2)
files['room-blur'] = webp('room-blur.webp', np.clip(bl, 0, 1), 86)
# the still: from a little above the heads to the photograph's foot
sy0 = int(.335 * h)
lit = A * Fx + (1 - A) * (room * (LIT * window(w, h))[..., None] + SPACE)
still = np.clip(lit[sy0:], 0, 1)
sw_ = 1200
files['still'] = webp('still.webp', np.clip(cv2.resize(still.astype(np.float32), (sw_, int(round(still.shape[0] * sw_ / w))), interpolation=cv2.INTER_AREA), 0, 1), 78)
json.dump({'photograph': [W, H], 'front': list(FRONT), 'still': [0, round(sy0 / h, 5), 1, 1], 'lit': LIT,
           'lines': {k_: round(float(v), 5) for k_, v in lines.items()}, 'files': files}, open(f'{DST}/evening.json', 'w'), indent=1)
print('  files', files)

# what the files themselves give back, at the phone's size: the two pieces laid on each other, the room's light up
chk_f = np.asarray(Image.open(f'{DST}/front-d.webp').convert('RGBA')).astype(np.float32) / 255
chk_r = np.asarray(Image.open(f'{DST}/room.webp').convert('RGB')).astype(np.float32) / 255
ff = cv2.resize(chk_f, (bx1 - bx0, by1 - by0), interpolation=cv2.INTER_LINEAR)
rr = cv2.resize(chk_r, (w, h), interpolation=cv2.INTER_CUBIC)[by0:by1, bx0:bx1]   # (the room's own aspect: 3:4)
again = ff[..., :3] * ff[..., 3:] + (1 - ff[..., 3:]) * rr
d2 = np.abs(again - rgb[by0:by1, bx0:bx1]).max(-1) * 255
own = alpha[by0:by1, bx0:bx1] >= 1
print(f'  from the files: where the group stands, mean {d2[own].mean():.2f} of 255 from the photograph, 99.9% under {np.percentile(d2[own], 99.9):.1f}')

if VIEWS:
    np.save(f'{VIEWS}/alpha-w.npy', alpha.astype(np.float32))
    cv2.imwrite(f'{VIEWS}/img-w.png', img)
    for g in (0., .15, 1.):
        comp = A * Fx + (1 - A) * (room * g + SPACE * (1 - g))
        view(f'lit-{int(g * 100):03d}', (comp[..., ::-1] * 255 + .5).astype(np.uint8), 90)
    view('room', (room[..., ::-1] * 255 + .5).astype(np.uint8))

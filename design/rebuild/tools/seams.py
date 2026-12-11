# Finds the four silhouettes of IMG_4585 (sky / far ranges / valley / near ridge / ferns)
# and writes them as per-column row arrays at the working width, plus an overlay to look at.
import sys, re, json, cv2, numpy as np
SRC, SVG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
W = 2880
im0 = cv2.imread(SRC, cv2.IMREAD_COLOR)
H = round(W * im0.shape[0] / im0.shape[1])
im = cv2.resize(im0, (W, H), interpolation=cv2.INTER_AREA); del im0
cv2.imwrite(f'{OUT}/work.png', im)
hw, hh = W // 2, H // 2
sm = cv2.resize(im, (hw, hh), interpolation=cv2.INTER_AREA)
lab = cv2.cvtColor(sm, cv2.COLOR_BGR2LAB).astype(np.int16)
hsv = cv2.cvtColor(sm, cv2.COLOR_BGR2HSV)
L = cv2.GaussianBlur(lab[..., 0].astype(np.float32), (0, 0), 1.6)
A = cv2.GaussianBlur(lab[..., 1].astype(np.float32), (0, 0), 1.6)
B = cv2.GaussianBlur(lab[..., 2].astype(np.float32), (0, 0), 1.6)

def vdrop(F, d=3):            # positive where F falls going down
    g = np.zeros_like(F); g[d:-d] = F[:-2*d] - F[2*d:]; return g
def vgrad_color(d=3):
    g = np.zeros_like(L)
    for F, w in ((L, 1.0), (A, 1.6), (B, 1.6)):
        t = np.zeros_like(F); t[d:-d] = np.abs(F[:-2*d] - F[2*d:]); g += w * t
    return g

def seam(cost, lo, hi, maxstep=4, lam=0.35):
    """min-cost left-to-right path with rows limited to [lo[x], hi[x]]"""
    INF = 1e9
    y0, y1 = int(lo.min()), int(hi.max()) + 1
    n = y1 - y0
    C = np.full((n, hw), INF, np.float32)
    for x in range(hw):
        a, b = int(lo[x]) - y0, int(hi[x]) - y0 + 1
        C[a:b, x] = cost[int(lo[x]):int(hi[x]) + 1, x]
    D = np.full((n, hw), INF, np.float32); P = np.zeros((n, hw), np.int16)
    D[:, 0] = C[:, 0]
    for x in range(1, hw):
        best = np.full(n, INF, np.float32); arg = np.zeros(n, np.int16)
        for s in range(-maxstep, maxstep + 1):
            sh = np.full(n, INF, np.float32)
            if s >= 0: sh[s:] = D[:n - s, x - 1]
            else: sh[:s] = D[-s:, x - 1]
            sh = sh + lam * abs(s)
            m = sh < best; best[m] = sh[m]; arg[m] = s
        D[:, x] = C[:, x] + best; P[:, x] = arg
    y = np.zeros(hw, np.int32); y[-1] = int(np.argmin(D[:, -1]))
    for x in range(hw - 1, 0, -1): y[x - 1] = y[x] - P[y[x], x]
    return y + y0

def band_from_seeds(seeds, tol):
    xs = np.array([s[0] for s in seeds]) * (hw - 1); ys = np.array([s[1] for s in seeds]) * hh
    yy = np.interp(np.arange(hw), xs, ys)
    return np.clip(yy - tol * hh, 0, hh - 1), np.clip(yy + tol * hh, 0, hh - 1)

# S1 skyline: bright sky above, darker land below
Ls = cv2.GaussianBlur(lab[..., 0].astype(np.float32), (0, 0), 2.4)
sky_seed = [(0,.3406),(.068,.350),(.116,.352),(.168,.356),(.2,.357),(.29,.3617),(.40,.360),(.5,.3655),(.59,.366),(.682,.363),
            (.72,.368),(.763,.373),(.80,.3715),(.86,.371),(.905,.3725),(.93,.369),(1.0,.361)]
lo, hi = band_from_seeds(sky_seed, 0.0055)
s1 = seam(-np.minimum(np.clip(vdrop(Ls, 4), 0, None), 9.0), lo, hi, maxstep=3, lam=0.5)

# S1b front ranges: the V of the left mountain and the right ridge in front of the pale far range
rng_seed = [(0,.3406),(.068,.350),(.116,.352),(.168,.356),(.21,.360),(.263,.367),(.329,.373),(.395,.383),(.447,.388),(.5,.394),
            (.55,.403),(.60,.416),(.61,.423),(.648,.414),(.684,.4046),(.72,.395),(.75,.386),(.784,.380),(.83,.379),(.869,.378),
            (.911,.373),(.95,.367),(1.0,.361)]
lo, hi = band_from_seeds(rng_seed, 0.007)
lo = np.maximum(lo, s1); hi = np.maximum(hi, lo + 3)
s1b = seam(-np.clip(vdrop(Ls, 4), 0, None), lo, hi, maxstep=4, lam=0.45)
s1b = np.maximum(s1b, s1)

# S2 valley line: seeded from the ridge the old hero already traced (3000x4000 space)
pts = [(float(a), float(b)) for a, b in re.findall(r'[ML](-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)', open(SVG).read())]
pts = [(x / 3000, y / 4000) for x, y in pts if 0 <= x <= 3000 and y < 2400]
pts.sort(); print('svg ridge pts', len(pts), 'y range', min(p[1] for p in pts), max(p[1] for p in pts))
val_seed = [(0,.424),(.06,.4245),(.12,.4215),(.2,.420),(.28,.419),(.34,.4235),(.38,.428),(.41,.432),(.45,.418),(.5,.414),(.55,.428),
            (.585,.432),(.62,.421),(.66,.4165),(.7,.421),(.74,.428),(.79,.4405),(.83,.433),(.88,.424),(.905,.415),(.93,.405),(.96,.397),
            (.985,.389),(1.0,.386)]
lo, hi = band_from_seeds(val_seed, 0.009)
lo = np.maximum(lo, s1b + 4)
s2 = seam(-np.clip(vdrop(L, 3), 0, None) - 0.25 * vgrad_color(3), lo, np.maximum(hi, lo + 4), maxstep=5, lam=0.45)

# S3 near ridge: hand-seeded from the zoomed crops, snapped to the strongest colour edge
near = [(0,.570),(.039,.568),(.076,.558),(.105,.547),(.126,.530),(.168,.526),(.200,.528),(.237,.526),(.276,.518),(.316,.511),
        (.337,.493),(.369,.487),(.395,.479),(.411,.459),(.432,.445),(.461,.4375),(.500,.4247),(.539,.4197),(.579,.4296),
        (.604,.4513),(.611,.4869),(.616,.5185),(.621,.5343),(.658,.5382),(.711,.5442),(.763,.5521),(.803,.558),(.824,.556),
        (.842,.547),(.869,.550),(.887,.556),(.895,.547),(.948,.545),(1.0,.547)]
lo, hi = band_from_seeds(near, 0.011)
s3 = seam(-vgrad_color(3) - 1.2 * np.clip(vdrop(L, 3), 0, None), np.maximum(lo, s2 + 4), np.maximum(hi, np.maximum(lo, s2 + 4) + 4), maxstep=9, lam=0.22)

# S4 ferns: yellow-green fronds connected to the bottom edge, top envelope per column
h_, s_, v_ = hsv[..., 0].astype(np.int16), hsv[..., 1].astype(np.int16), hsv[..., 2].astype(np.int16)
fern = ((h_ >= 23) & (h_ <= 47) & (s_ > 75) & (v_ > 95)).astype(np.uint8)
fern[: int(0.585 * hh)] = 0
fern = cv2.morphologyEx(fern, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
fern = cv2.morphologyEx(fern, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
n, lbl = cv2.connectedComponents(fern)
keep = np.unique(lbl[hh - 3:hh, :]); keep = keep[keep != 0]
fmask = np.isin(lbl, keep).astype(np.uint8)
dens = cv2.blur(fmask.astype(np.float32), (41, 41))            # frond density: ignore thin strays
solid = (dens > 0.55).astype(np.uint8)
n, lbl = cv2.connectedComponents(solid); keep = np.unique(lbl[hh - 3:hh, :]); keep = keep[keep != 0]
solid = np.isin(lbl, keep)
env = np.where(solid.any(axis=0), solid.argmax(axis=0), hh - 1).astype(np.float32)
env = cv2.medianBlur(env.reshape(1, -1).astype(np.float32), 5).ravel() if False else env
lo = np.clip(env - 0.012 * hh, s3 + 8, hh - 2); hi = np.clip(env + 0.010 * hh, lo + 4, hh - 1)
F = cv2.GaussianBlur(fmask.astype(np.float32), (0, 0), 2.0)
s4 = seam(-np.clip(-vdrop(F, 4), 0, None) * 60, lo, hi, maxstep=14, lam=0.05)

seams = {k: (v.astype(np.float32) * 2) for k, v in (('sky', s1), ('ranges', s1b), ('valley', s2), ('near', s3), ('fern', s4))}
xs_full = np.arange(W)
full = {k: np.interp(xs_full, np.arange(hw) * 2 + 0.5, v) for k, v in seams.items()}
np.savez(f'{OUT}/seams.npz', **full)
ov = im.copy()
col = {'ranges': (0, 140, 255), 'sky': (0, 0, 255), 'valley': (0, 220, 255), 'near': (255, 0, 255), 'fern': (255, 255, 0)}
for k, v in full.items():
    p = np.stack([xs_full, v], 1).astype(np.int32).reshape(-1, 1, 2)
    cv2.polylines(ov, [p], False, col[k], 3, cv2.LINE_AA)
cv2.imwrite(f'{OUT}/overlay.jpg', ov, [cv2.IMWRITE_JPEG_QUALITY, 85])
for k, v in full.items(): print(k, 'rows', round(float(v.min()) / H, 4), '..', round(float(v.max()) / H, 4))

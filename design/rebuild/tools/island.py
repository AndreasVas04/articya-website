#!/usr/bin/env python3
"""Cyprus twice: the island on the Earth, and the island on the flag in the evening's photograph (AboutImage1).

  python3 -I island.py <cy-day.webp> <AboutImage1.jpg> <dst dir> [views dir]

The film comes down onto Cyprus and the island becomes the one printed on the flag on the table. For that the two
have to be the same shape in the same place, and they are: the flag's island is a good map. This finds both and how
one lies on the other.

  the Earth's   Cyprus as land on the sharper map the film already has (cy-day.webp, tools/cyprus.py: 27.5 - 38.5 E,
                31.5 - 40.5 N, 2048 square): the land around the island's middle, parted from the sea by colour.
                Written as isle-geo.webp, 1024 x 512 over 32.05 - 34.80 E, 34.40 - 35.85 N: in red a signed distance
                (the coast at 128, 2 levels a texel, so 64 texels, 16 km, either side of it), so the film draws its
                coast sharp however near it comes; in green how deep in the island a place is, 0 at the coast and 255
                at its deepest, so the gold can fill it from its spine out to its coast.
  the flag's    the copper island on the cloth, its coast found to a fraction of a pixel: where the colour is half
                way from the cloth's to the copper's (chroma, which the cloth's folds do not change), smoothed along
                its length over 1.2 px; and again smoothed over 4 px, the coast the window keeps once it grows, where
                the print's own rough edge would be a torn one. Written as points (isle.json, every px of each coast,
                in eighths of a px from the corner of the box the film measures them in). The film works out from them
                how far every texel of that box is from each coast, exactly, as far as `band` px either side, so the
                window it opens in the cloth, grown about the island's deepest point (`deep`, `depth` px of island all
                round it), starts on the print's coast and keeps a clean one however large it grows.
  how one lies  from kilometres on the ground, east and south of 35.10 N 33.35 E, to the photograph's pixels: a
  on the other  scale, a squash north to south (the flag hangs down the table's front and the camera looks at it
                from a little above, so the island is shorter on the cloth than on the ground: a view of the ground
                from the angle whose cosine is the squash sees it so), a turn and a shift. The one under which the
                two shapes overlap most (Nelder-Mead on the overlap, from where their moments put it).

Writes isle-geo.webp, isle.json and island.json. Needs numpy, opencv, pillow, scipy, scikit-image, matplotlib.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageOps
from matplotlib.path import Path
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import minimize
from scipy.spatial import cKDTree
from skimage import measure

CYDAY, PHOTO, DST = sys.argv[1:4]
VIEWS = sys.argv[4] if len(sys.argv) > 4 else None
os.makedirs(DST, exist_ok=True)

CY = (27.5, 38.5, 31.5, 40.5)                             # cy-day's lon0, lon1, lat0, lat1
BOX = (32.05, 34.80, 34.40, 35.85)                        # isle-geo's
LAT0, LON0 = 35.10, 33.35                                 # the ground's origin for the fit
KX, KY = 111.32 * np.cos(np.radians(LAT0)), 110.57        # km a degree, east and north

# ── the Earth's Cyprus ──────────────────────────────────────────────────────────────────────────────────────────
day = np.asarray(Image.open(CYDAY).convert('RGB')).astype(np.int16)
H, W = day.shape[:2]
sea = (day[..., 2] > day[..., 0] + 25) & (day[..., 2] > 60)
land = cv2.morphologyEx((~sea).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
_, lab = cv2.connectedComponents(land, connectivity=4)
cx, cy = int((33.2 - CY[0]) / (CY[1] - CY[0]) * W), int((CY[3] - 35.1) / (CY[3] - CY[2]) * H)
isle = (lab == lab[cy, cx]).astype(np.float32)
# onto isle-geo's grid: each texel's place on cy-day, the island's edge smoothed over a texel of cy-day first
GW, GH = 1024, 512
soft = cv2.GaussianBlur(isle, (0, 0), .7)
lon = BOX[0] + (np.arange(GW * 4) + .5) / (GW * 4) * (BOX[1] - BOX[0])
lat = BOX[3] - (np.arange(GH * 4) + .5) / (GH * 4) * (BOX[3] - BOX[2])
mx = ((lon - CY[0]) / (CY[1] - CY[0]) * W - .5).astype(np.float32)
my = ((CY[3] - lat) / (CY[3] - CY[2]) * H - .5).astype(np.float32)
fine = cv2.remap(soft, np.tile(mx, (GH * 4, 1)), np.tile(my[:, None], (1, GW * 4)), cv2.INTER_CUBIC) > .5
inside = cv2.distanceTransform(fine.astype(np.uint8), cv2.DIST_L2, 5)
outside = cv2.distanceTransform((~fine).astype(np.uint8), cv2.DIST_L2, 5)
sd = (outside - inside) / 4                               # in isle-geo's texels; negative inside
sd = cv2.resize(sd, (GW, GH), interpolation=cv2.INTER_AREA)
deep_g = cv2.resize(inside / 4, (GW, GH), interpolation=cv2.INTER_AREA)
geo_png = np.zeros((GH, GW, 3), np.uint8)
geo_png[..., 0] = np.clip(np.round(128 + sd * 2), 0, 255)
geo_png[..., 1] = np.clip(np.round(deep_g / deep_g.max() * 255), 0, 255)
Image.fromarray(geo_png).save(f'{DST}/isle-geo.webp', 'WEBP', lossless=True)
print(f'  deepest {deep_g.max() * (BOX[1] - BOX[0]) / GW * KX:.1f} km from its coast')
ys, xs = np.where(fine)
g_lon = BOX[0] + (xs + .5) / (GW * 4) * (BOX[1] - BOX[0])
g_lat = BOX[3] - (ys + .5) / (GH * 4) * (BOX[3] - BOX[2])
centre_geo = [float(g_lat.mean()), float(g_lon.mean())]
km_w = (g_lon.max() - g_lon.min()) * KX
print(f'the Earth\'s Cyprus: {km_w:.0f} km east to west, its middle at {centre_geo[0]:.3f} N {centre_geo[1]:.3f} E')
# its coast as points on the ground (km east and south of the origin)
cont, _ = cv2.findContours(fine.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cont, key=cv2.contourArea).reshape(-1, 2).astype(np.float64)
coast_km = np.stack([(BOX[0] + (c[:, 0] + .5) / (GW * 4) * (BOX[1] - BOX[0]) - LON0) * KX,
                     -(BOX[3] - (c[:, 1] + .5) / (GH * 4) * (BOX[3] - BOX[2]) - LAT0) * KY], 1)

# ── the flag's Cyprus ───────────────────────────────────────────────────────────────────────────────────────────
ph = np.asarray(ImageOps.exif_transpose(Image.open(PHOTO)).convert('RGB'))
PH, PW = ph.shape[:2]
hsv = cv2.cvtColor(ph, cv2.COLOR_RGB2HSV)
cu = ((hsv[..., 0] >= 5) & (hsv[..., 0] <= 24) & (hsv[..., 1] > 110) & (hsv[..., 2] > 90)).astype(np.uint8)
cu[:int(.80 * PH)] = 0
cu = cv2.morphologyEx(cu, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(cu, 8)
k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
flag = (lab == k).astype(np.uint8)
flag = cv2.morphologyEx(flag, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
fy, fx = np.where(flag > 0)
print(f'the flag\'s Cyprus: {fx.max() - fx.min() + 1} px across, its middle at {fx.mean() / PW:.4f}, {fy.mean() / PH:.4f} of the photograph')
# its coast to a fraction of a px: half way from the cloth's chroma to the copper's
X0, Y0 = fx.min() - 60, fy.min() - 60
X1, Y1 = fx.max() + 61, min(PH, fy.max() + 61)
lab = cv2.cvtColor(ph[Y0:Y1, X0:X1].astype(np.float32) / 255, cv2.COLOR_RGB2Lab)
C = cv2.GaussianBlur(np.hypot(lab[..., 1], lab[..., 2]), (0, 0), .6)
cloth, copper = np.median(C[cv2.dilate(flag, np.ones((41, 41), np.uint8))[Y0:Y1, X0:X1] == 0]), np.median(C[cv2.erode(flag, np.ones((9, 9), np.uint8))[Y0:Y1, X0:X1] > 0])
cs = [k for k in measure.find_contours(C, (cloth + copper) / 2) if np.allclose(k[0], k[-1])]
P = max(cs, key=len)[:, ::-1] + [X0 + .5, Y0 + .5]       # x, y: a pixel's centre at its index + 0.5, as the film counts
seg = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
n = int(round(seg[-1] / .5))
s_ = np.linspace(0, seg[-1], n, endpoint=False)
P = np.stack([np.interp(s_, seg, P[:, 0]), np.interp(s_, seg, P[:, 1])], 1)
smooth = lambda sig: np.stack([gaussian_filter1d(P[:, 0], sig / .5, mode='wrap'), gaussian_filter1d(P[:, 1], sig / .5, mode='wrap')], 1)[::2]
P, PS = smooth(1.2), smooth(4.)                           # one point a px
print(f'  its coast {len(P)} px long, where the chroma is {(cloth + copper) / 2:.1f} (cloth {cloth:.1f}, copper {copper:.1f})')
# the box the film measures it in, a texel a px; and the exact distance to the coast, for the island's deepest point
BAND = 48
bx0, by0 = int(np.floor(P[:, 0].min())) - BAND - 4, int(np.floor(P[:, 1].min())) - BAND - 4
bx1, by1 = int(np.ceil(P[:, 0].max())) + BAND + 4, int(np.ceil(P[:, 1].max())) + BAND + 4
tw, th_ = bx1 - bx0, by1 - by0
dense = np.r_[P, P[:1]]
dl = np.r_[0, np.cumsum(np.hypot(*np.diff(dense, axis=0).T))]
s_ = np.arange(0, dl[-1], .1)
dense = np.stack([np.interp(s_, dl, dense[:, 0]), np.interp(s_, dl, dense[:, 1])], 1)
gx, gy = np.meshgrid(bx0 + np.arange(tw) + .5, by0 + np.arange(th_) + .5)
pts = np.stack([gx.ravel(), gy.ravel()], 1)
dist, _ = cKDTree(dense).query(pts, workers=2)
inside_ = Path(P).contains_points(pts)
dist = np.where(inside_, dist, 0).reshape(gx.shape)
iy, ix = np.unravel_index(np.argmax(dist), dist.shape)
deep = [float(gx[iy, ix]), float(gy[iy, ix])]
depth = float(dist.max())
q8 = lambda Q: np.round((Q - [bx0, by0]) * 8).astype(int).ravel().tolist()
json.dump({'box': [bx0, by0, tw, th_], 'band': BAND, 'deep': [round(deep[0], 1), round(deep[1], 1)], 'depth': round(depth, 1),
           'pts': q8(P), 'soft': q8(PS)}, open(f'{DST}/isle.json', 'w'), separators=(',', ':'))
print(f'  its deepest point at {deep[0]:.1f}, {deep[1]:.1f} px, {depth:.1f} px of island all round it; the box {[bx0, by0, tw, th_]}')

# ── how one lies on the other ───────────────────────────────────────────────────────────────────────────────────
x0, y0 = fx.min() - 120, fy.min() - 120
x1, y1 = fx.max() + 120, min(PH, fy.max() + 120)
target = flag[y0:y1, x0:x1].astype(bool)


def place(p):
    s, q, th, tx, ty = p
    R = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])
    return (coast_km * [1, q]) @ R.T * s + [tx, ty]


def overlap(p):
    m = np.zeros(target.shape, np.uint8)
    pts = place(p) - [x0, y0]
    cv2.fillPoly(m, [np.round(pts * 4).astype(np.int32)], 1, lineType=cv2.LINE_8, shift=2)
    m = m.astype(bool)
    return (m & target).sum() / max(1, (m | target).sum())


s0 = np.sqrt(flag.sum() / (fine.sum() / 16 * ((BOX[1] - BOX[0]) / GW * KX) * ((BOX[3] - BOX[2]) / GH * KY)))
ck = coast_km.mean(0)
p0 = [s0, 1., 0., fx.mean() - ck[0] * s0, fy.mean() - ck[1] * s0]
simplex = [p0] + [list(np.array(p0) + dv) for dv in np.diag([s0 * .04, .06, .03, 15, 15])]
best = None
for start in range(3):                                    # Nelder-Mead again from where it stopped, till it stays
    r = minimize(lambda p: -overlap(p), p0, method='Nelder-Mead', options={'xatol': 1e-5, 'fatol': 1e-6, 'maxiter': 1500, 'initial_simplex': simplex})
    p0 = list(r.x); simplex = [p0] + [list(np.array(p0) + dv * .3) for dv in np.diag([s0 * .04, .06, .03, 15, 15])]
    best = r
s, q, th, tx, ty = best.x
iou = overlap(best.x)
print(f'  one on the other: {s:.4f} px a km, squashed to {q:.3f} north to south (seen from {np.degrees(np.arccos(min(1, q))):.1f} degrees off straight down), turned {np.degrees(th):+.2f} degrees, overlapping {iou:.3f}')
json.dump({'box': BOX, 'sdf': {'coast': 128, 'perTexel': 2, 'depthIn': 'green'},
           'photoField': {'box': [int(bx0), int(by0), int(tw), int(th_)], 'band': BAND, 'deep': [round(deep[0], 1), round(deep[1], 1)], 'depth': round(depth, 1)},
           'origin': [LAT0, LON0], 'kmPerDeg': [round(KX, 4), KY],
           'fit': {'pxPerKm': round(float(s), 5), 'squash': round(float(q), 5), 'turn': round(float(th), 6), 'shift': [round(float(tx), 2), round(float(ty), 2)], 'overlap': round(float(iou), 4)},
           'centre': {'geo': [round(v, 5) for v in centre_geo], 'photo': [round(float(fx.mean() / PW), 5), round(float(fy.mean() / PH), 5)]},
           'photograph': [PW, PH]}, open(f'{DST}/island.json', 'w'), indent=1)

if VIEWS:
    os.makedirs(VIEWS, exist_ok=True)
    v = ph[y0:y1, x0:x1].copy()
    pts = np.round((place(best.x) - [x0, y0]) * 4).astype(np.int32)
    cv2.polylines(v, [pts], True, (255, 214, 90), 3, cv2.LINE_AA, shift=2)
    Image.fromarray(v).save(f'{VIEWS}/island-fit.jpg', quality=88)

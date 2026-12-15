#!/usr/bin/env python3
"""Cyprus twice: the island on the Earth, and the island on the flag in the evening's photograph (AboutImage1).

  python3 -I island.py <cy-day.webp> <AboutImage1.jpg> <dst dir> [views dir]

The film comes down onto Cyprus and the island becomes the one printed on the flag on the table. For that the two
have to be the same shape in the same place, and they are: the flag's island is a good map. This finds both and how
one lies on the other.

  the Earth's   Cyprus as land on the sharper map the film already has (cy-day.webp, tools/cyprus.py: 27.5 - 38.5 E,
                31.5 - 40.5 N, 2048 square): the land around the island's middle, parted from the sea by colour.
                Written as a signed distance (isle-geo.webp, 1024 x 512 over 32.05 - 34.80 E, 34.40 - 35.85 N, the
                coast at 128, 2 levels a texel, so 64 texels, 20 km, either side of it), so the film draws its coast
                sharp however near it comes, and can fill the island from its spine out to its coast.
  the flag's    the copper island on the cloth, parted from the white by colour, its edge smoothed. Written as a
                signed distance around it (isle-photo.webp: the island with 260 px of cloth about it, 2 of the
                photograph's px a texel, the coast at 128, 1 level a texel, so 127 texels, 254 px, either side). The
                film opens the cloth in the island's own shape, growing about the island's deepest point (`deep`,
                with `depth` px of island all round it), so the window it opens is always the island's shape.
  how one lies  from kilometres on the ground, east and south of 35.10 N 33.35 E, to the photograph's pixels: a
  on the other  scale, a squash north to south (the flag hangs down the table's front and the camera looks at it
                from a little above, so the island is shorter on the cloth than on the ground: a view of the ground
                from the angle whose cosine is the squash sees it so), a turn and a shift. The one under which the
                two shapes overlap most (Nelder-Mead on the overlap, from where their moments put it).

Writes isle-geo.webp, isle-photo.webp and island.json. Needs numpy, opencv, pillow, scipy.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageOps
from scipy.optimize import minimize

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
geo_png = np.clip(np.round(128 + sd * 2), 0, 255).astype(np.uint8)
Image.fromarray(geo_png).save(f'{DST}/isle-geo.webp', 'WEBP', lossless=True)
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
# its signed distance about it, from the mask smoothed and taken at four times the photograph's pixels
PAD = 260
bx0, by0 = fx.min() - PAD, fy.min() - PAD
bx1, by1 = fx.max() + PAD + 1, fy.max() + PAD + 1
crop = np.zeros((by1 - by0, bx1 - bx0), np.float32)
sy0, sy1 = max(0, by0), min(PH, by1)
crop[sy0 - by0:sy1 - by0, :] = flag[sy0:sy1, bx0:bx1]
up = cv2.resize(cv2.GaussianBlur(crop, (0, 0), 1.6), None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC) > .5
sd_up = (cv2.distanceTransform((~up).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform(up.astype(np.uint8), cv2.DIST_L2, 5)) / 4
TX = 2                                                    # the photograph's px a texel
tw, th_ = int(np.ceil((bx1 - bx0) / TX)), int(np.ceil((by1 - by0) / TX))
sd2 = cv2.resize(sd_up, (tw, th_), interpolation=cv2.INTER_AREA)
Image.fromarray(np.clip(np.round(128 + sd2 / TX), 0, 255).astype(np.uint8)).save(f'{DST}/isle-photo.webp', 'WEBP', lossless=True)
inside_d = cv2.distanceTransform(up.astype(np.uint8), cv2.DIST_L2, 5) / 4
iy, ix = np.unravel_index(np.argmax(inside_d), inside_d.shape)
deep = [bx0 + (ix + .5) / 4, by0 + (iy + .5) / 4]
depth = float(inside_d.max())
print(f'  its deepest point at {deep[0]:.0f}, {deep[1]:.0f} px, {depth:.0f} px of island all round it; the map {tw} x {th_}')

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
json.dump({'box': BOX, 'sdf': {'coast': 128, 'perTexel': 2},
           'photoSdf': {'box': [int(bx0), int(by0), int(tw * TX), int(th_ * TX)], 'pxPerTexel': TX, 'coast': 128, 'deep': [round(deep[0], 1), round(deep[1], 1)], 'depth': round(depth, 1)},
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

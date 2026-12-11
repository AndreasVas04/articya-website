#!/usr/bin/env python3
"""The Earth's skins for the orbit act, cut from NASA's public-domain maps.

  day     Blue Marble Next Generation with topography and bathymetry, July
          (world.topo.bathy.200407). Colours are NASA's: the grade is done in
          the shader, where it can follow the light.
  night   Black Marble 2016. The greyscale map when it is there: lights on
          black. Otherwise the colour map with its blue land base and its
          snow glow taken out. Either way the shader decides how dark the
          night is.
  cloud   Blue Marble cloud cover (cloud_combined).

Two rungs of each. A whole-Earth map at 2048, and a tile of Europe, because
the act flies low over Europe and a whole-Earth map at that density would be
a 21600-pixel texture. Tiles are stored 2:1 at a power of two so every WebGL
level can mip-map and wrap them; the shader addresses them 0..1, so the
shape they are stored in does not matter to it.

  python3 design/rebuild/tools/earth.py <sources> public/v2/earth

<sources> is photo-src/incoming/blue-marble (git-excluded). The script takes
the largest of each map it finds there, so dropping the 21600 day map and the
3 km greyscale night map next to the small ones is the whole upgrade.
"""
import glob
import json
import os
import sys

import cv2
import numpy as np

cv2.setNumThreads(2)
os.environ.setdefault("OPENCV_IO_MAX_IMAGE_PIXELS", str(1 << 40))

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# The tile: Europe with room for the fly-in from the Atlantic and for Cyprus.
LON0, LON1, LAT0, LAT1 = -30.0, 60.0, 20.0, 75.0
CAP, CAP_M = 4096, 2048  # widest tile for a desktop and for a phone


def largest(pattern):
    files = glob.glob(os.path.join(SRC, pattern))
    if not files:
        sys.exit(f"earth: no source matches {pattern} in {SRC}")
    return max(files, key=os.path.getsize)


def crop(im):
    h, w = im.shape[:2]
    x0, x1 = round((LON0 + 180) / 360 * w), round((LON1 + 180) / 360 * w)
    y0, y1 = round((90 - LAT1) / 180 * h), round((90 - LAT0) / 180 * h)
    return im[y0:y1, x0:x1]


def fit(im, cap):
    """The tile at the largest 2:1 power of two the source can fill, up to cap."""
    w = im.shape[1]
    side = cap
    while side > 1024 and side > w * 1.34:
        side //= 2
    kernel = cv2.INTER_AREA if side < w else cv2.INTER_CUBIC
    return cv2.resize(im, (side, side // 2), interpolation=kernel)


def save(name, im, q):
    path = os.path.join(OUT, name)
    cv2.imwrite(path, im, [cv2.IMWRITE_WEBP_QUALITY, q])
    return {"file": name, "w": im.shape[1], "h": im.shape[0], "kb": round(os.path.getsize(path) / 1024)}


def lights(bgr):
    """City lights alone, 0..255. The colour map paints land a dim indigo and
    snow a pale blue; lights are warm or white, so warmth is the test."""
    b, g, r = cv2.split(bgr)
    v = cv2.addWeighted(r, 0.5, g, 0.5, 0)
    v = cv2.subtract(v, 38)  # the land base sits at ~36
    warm = cv2.subtract(cv2.add(r, 30), b)  # r - b + 30, clipped at 0
    warm = cv2.min(warm, 30)
    lut = (np.clip(np.arange(256) / 30.0, 0, 1) * 255).astype(np.uint8)
    v = cv2.multiply(v, cv2.LUT(warm, lut), scale=1 / 255.0)
    # Lifted on a 0.7 gamma so towns read and not only the conurbations.
    gamma = (255 * np.power(np.clip(np.arange(256) / 217.0, 0, 1), 0.7)).astype(np.uint8)
    return cv2.LUT(v, gamma)


meta = {"region": [LON0, LON1, LAT0, LAT1], "sources": {}, "maps": {}}

day_src = largest("world.topo.bathy.200407.*.jpg")
day = cv2.imread(day_src, cv2.IMREAD_COLOR)
meta["sources"]["day"] = [os.path.basename(day_src), day.shape[1], day.shape[0]]
meta["maps"]["gDay"] = save("g-day.webp", cv2.resize(day, (2048, 1024), interpolation=cv2.INTER_AREA), 88)
eu = crop(day)
meta["maps"]["euDay"] = save("eu-day.webp", fit(eu, CAP), 84)
meta["maps"]["euDayM"] = save("eu-day-m.webp", fit(eu, CAP_M), 82)
del day, eu

# The greyscale Black Marble is lights on black and needs nothing taken out;
# the colour map is the fallback.
grey = glob.glob(os.path.join(SRC, "BlackMarble_2016_*_gray.jpg"))
if grey:
    night_src = max(grey, key=os.path.getsize)
    night = cv2.imread(night_src, cv2.IMREAD_GRAYSCALE)
else:
    night_src = largest("BlackMarble_2016_*.jpg")
    night = lights(cv2.imread(night_src, cv2.IMREAD_COLOR))
meta["sources"]["night"] = [os.path.basename(night_src), night.shape[1], night.shape[0]]
meta["maps"]["gNight"] = save("g-night.webp", cv2.resize(night, (2048, 1024), interpolation=cv2.INTER_AREA), 80)
eu = crop(night)
meta["maps"]["euNight"] = save("eu-night.webp", fit(eu, CAP), 84)
meta["maps"]["euNightM"] = save("eu-night-m.webp", fit(eu, CAP_M), 82)
del night, eu

cloud_src = largest("cloud_combined_*.*")
cloud = cv2.imread(cloud_src, cv2.IMREAD_GRAYSCALE)
meta["sources"]["cloud"] = [os.path.basename(cloud_src), cloud.shape[1], cloud.shape[0]]
w = min(cloud.shape[1], 4096)
meta["maps"]["gCloud"] = save("g-cloud.webp", cv2.resize(cloud, (w, w // 2), interpolation=cv2.INTER_AREA), 86)

print(json.dumps(meta, indent=1))

#!/usr/bin/env python3
"""The lights of Iberia's west for the descent: NASA's Black Marble 2016 at 500 m, the tile that holds Portugal.

  python3 -I iberia.py <BlackMarble_2016_B1_gray.jpg> <dst dir>

The Europe tile is the 3 km map: as the view comes down over Portugal each of its texels spreads over many pixels.
This is the same map (public domain) from its 500 m tile (B1: 90 W to 0, 90 N to 0), cut to 16 W - 0, 35.5 N - 47.5 N
and brought to 2048 x 2048: 0.65 km a texel. Lights on black, as the Europe tile is; the shader grades it the same way.
Writes pt-night.webp (the region is film.js's DIVE.region).
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
LON0, LON1, LAT1, LAT0 = -16.0, 0.0, 47.5, 35.5            # west, east, north, south
N = 2048
Image.MAX_IMAGE_PIXELS = None
im = Image.open(SRC)
sw, sh = im.size
ppd = sw / 90.0                                           # pixels a degree: the tile is 90 degrees square
x0, x1 = int(round((LON0 + 90) * ppd)), int(round((LON1 + 90) * ppd))
y0, y1 = int(round((90 - LAT1) * ppd)), int(round((90 - LAT0) * ppd))
crop = np.asarray(im.crop((x0, y0, x1, y1)).convert('L'))
out = cv2.resize(crop, (N, N), interpolation=cv2.INTER_AREA)
os.makedirs(OUT, exist_ok=True)
cv2.imwrite(os.path.join(OUT, 'pt-night.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 86])
km = (LON1 - LON0) / N * 111.32 * np.cos(np.radians(41.7))
print(f'source {crop.shape[1]} x {crop.shape[0]} px, {ppd:.0f} a degree; written {N} x {N}, {km:.2f} km a texel east-west, '
      f'{(LAT1 - LAT0) / N * 110.6:.2f} north-south; {os.path.getsize(os.path.join(OUT, "pt-night.webp")) // 1024} KB; '
      f'brightest {int(out.max())}, share lit over 40: {float((out > 40).mean()):.4f}')

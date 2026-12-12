#!/usr/bin/env python3
"""A sharper map of Cyprus for the ascent, laid over the Europe tile where the view comes down close.

The Europe tile is NASA's day map at about 2 km a pixel east to west and 3 km north to south: with the island framed
whole on a phone, each of its texels spreads over some eight pixels. This inset is the same NASA map (Blue Marble Next
Generation with topography and bathymetry, July 2004, public domain) at the finest size on hand: the 500 m tile that
holds Cyprus (C1, 0-90 E, 0-90 N) when it is in <sources>, otherwise the 21600 x 10800 world map. The sea is made
water the way seas.py makes it for the tiles, over the same ~25 km, so the inset's sea is the tiles' sea and the two
meet without a seam (the shader blends the inset in over its outer edge).

  python3 -I design/rebuild/tools/cyprus.py <sources> <world-atlas dir> public/v2/earth

Writes cy-day.webp, 2048 x 2048, over 27.5-38.5 E, 31.5-40.5 N: the island and everything the frame holds around
it at the seam, where the view looks north-west over it to the curve of the Earth: the south of Anatolia, the
Levant, the Nile's mouths (the region is film.js's CY).
"""
import glob
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seas import land_mask, land_rings, desea  # noqa: E402

SRC, ATLAS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
LON0, LON1, LAT0, LAT1 = 27.5, 38.5, 40.5, 31.5            # west, east, north, south
W, H = 2048, 2048
Image.MAX_IMAGE_PIXELS = None

tile = glob.glob(os.path.join(SRC, 'world.topo.bathy.200407.3x21600x21600.C1.jpg'))
if tile:
    src, (slon0, slon1, slat0, slat1) = tile[0], (0., 90., 90., 0.)
else:
    src, (slon0, slon1, slat0, slat1) = os.path.join(SRC, 'world.topo.bathy.200407.3x21600x10800.jpg'), (-180., 180., 90., -90.)
im = Image.open(src)
sw, sh = im.size
dlon, dlat = (slon1 - slon0) / sw, (slat0 - slat1) / sh       # degrees per source pixel
# the source pixels under the region, with a margin for the resampling kernel
x0, x1 = int((LON0 - slon0) / dlon) - 8, int((LON1 - slon0) / dlon) + 8
y0, y1 = int((slat0 - LAT0) / dlat) - 8, int((slat0 - LAT1) / dlat) + 8
crop = np.asarray(im.crop((x0, y0, x1, y1)).convert('RGB'))[..., ::-1].astype(np.float32)
print(f'source {os.path.basename(src)}: {dlon * 111.32 * np.cos(np.radians(36)):.2f} km a pixel east-west, '
      f'{dlat * 110.6:.2f} km north-south; the inset is {(LON1 - LON0) / W * 111.32 * np.cos(np.radians(35)):.2f} '
      f'and {(LAT0 - LAT1) / H * 110.6:.2f}')

# every output pixel's centre, in the crop's pixel coordinates (source pixel centres at +0.5)
lon = LON0 + (np.arange(W) + .5) / W * (LON1 - LON0)
lat = LAT0 - (np.arange(H) + .5) / H * (LAT0 - LAT1)
mx = ((lon - slon0) / dlon - .5 - x0).astype(np.float32)
my = ((slat0 - lat) / dlat - .5 - y0).astype(np.float32)
mapx = np.repeat(mx[None, :], H, axis=0)
mapy = np.repeat(my[:, None], W, axis=1)
scale = (LON1 - LON0) / W / dlon                              # output pixels per source pixel, below 1 when shrinking
if scale > 1.05:                                              # shrinking: average first, so nothing aliases
    k = scale
    crop = cv2.GaussianBlur(crop, (0, 0), .45 * k)
out = cv2.remap(crop, mapx, mapy, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
out = np.clip(out + .5, 0, 255).astype(np.uint8)

a = land_mask(land_rings(ATLAS), W, H, LON0, LON1, LAT0, LAT1, 4)
sigma = 25. / ((LON1 - LON0) / W * 111.32 * np.cos(np.radians(35)))   # ~25 km, as the tiles have it
out = desea(out, a, sigma, dark=True)
path = os.path.join(OUT, 'cy-day.webp')
cv2.imwrite(path, out, [cv2.IMWRITE_WEBP_QUALITY, 90])
print(f'cy-day.webp: {W}x{H}, land {a.mean():.3f}, {os.path.getsize(path) // 1024} KB')

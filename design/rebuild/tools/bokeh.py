#!/usr/bin/env python3
"""The evening's room far out of focus, as a lens wide open sees it: what the words stand on at rest.

  python3 -I bokeh.py <evening/room.webp> <evening/front-d.webp> <evening/room-bokeh.webp>

The room the group stands in (room.webp, tools/evening.py) with the place where the group stood filled from round it
first (the room's own fill there is a guess that would show as dark blots once blurred: the group's shape, a little
wider, inpainted from what is outside it), then blurred with a disc, in linear light so its lamps open into soft
discs and not grey smears, a quarter of its width across, and a little Gaussian over that so no disc has an edge.
Written at 384 x 512: there is nothing in it that needs more. The film reads it as the room's third focus, after
room.webp and room-blur.webp.
"""
import sys

import cv2
import numpy as np
from PIL import Image

ROOM, FRONT, DST = sys.argv[1:4]
W, H = 384, 512
room = np.asarray(Image.open(ROOM).convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.uint8)
# where the group stood, in the room's px: the front piece's alpha (its box in the photograph, as film.js has it)
front = np.asarray(Image.open(FRONT).convert('RGBA'))[..., 3]
box = (.110, .392, .9235, 1.0)
x0, y0, x1, y1 = int(round(box[0] * W)), int(round(box[1] * H)), int(round(box[2] * W)), int(round(box[3] * H))
mask = np.zeros((H, W), np.uint8)
mask[y0:y1, x0:x1] = cv2.resize(front, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
mask = cv2.dilate((mask > 20).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
filled = cv2.inpaint(room, mask, 9, cv2.INPAINT_TELEA).astype(np.float32) / 255
lin = np.where(filled <= .04045, filled / 12.92, ((filled + .055) / 1.055) ** 2.4)
R = 12
yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
disc = np.clip(R + .5 - np.hypot(xx, yy), 0, 1).astype(np.float32)
disc /= disc.sum()
out = cv2.filter2D(lin, -1, disc, borderType=cv2.BORDER_REFLECT)
out = cv2.GaussianBlur(out, (0, 0), 2.5, borderType=cv2.BORDER_REFLECT)
srgb = np.where(out <= .0031308, out * 12.92, 1.055 * np.power(np.clip(out, 0, 1), 1 / 2.4) - .055)
Image.fromarray(np.round(np.clip(srgb, 0, 1) * 255).astype(np.uint8)).save(DST, 'WEBP', quality=92, method=6)
print(f'{DST}: {W} x {H}, {int((mask > 0).mean() * 100)}% of it filled from round it first')

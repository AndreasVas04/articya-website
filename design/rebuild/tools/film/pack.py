#!/usr/bin/env python3
"""What the film's transitions are drawn from, made out of what the repo already holds.

  evening/photo-l, -m, -s   Youth Exchanges' photograph whole (public/images/_originals/AboutImage1.jpg), for a desktop's
                            canvas, a phone's, and the one that comes first on a slow line
  rooms/course, -s          Training Courses' (AboutImage2.jpg), the same way
  earth/land                the land by night: the day maps' colours, soft, over the part of the Earth the views hold
                            (60 W to 120 E, 30 S to 90 N; film.js: LANDS)
  gain/far-s, near-s        the lake's land and its plants, small: they stand until the full ones are in
  start/land-s              the road's, the same
  tops                      printed: the skylines gain.js and start.js carry (TOPS), so the page need not decode a large
                            picture to find them

No photograph is retouched: they are only made smaller. The files are the same to the byte each time it is run.

  python3 -I design/rebuild/tools/film/pack.py            (from the repo's root)
"""
import os
import cv2
import numpy as np
from PIL import Image

ORIG, V2 = 'public/images/_originals/', 'public/v2/'


def save(im, name, q):
    """BGR or BGRA, as WebP"""
    im = Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA if im.shape[2] == 4 else cv2.COLOR_BGR2RGB))
    im.save(V2 + name, 'WEBP', quality=q, method=6)
    print(f'{name}: {im.width}x{im.height}, {os.path.getsize(V2 + name) // 1024} KB')


def smaller(im, w):
    """by area; what has an edge with its colour times its alpha, so that nothing of what is under the edge comes into it"""
    size = (w, round(im.shape[0] * w / im.shape[1]))
    if im.shape[2] == 3:
        return cv2.resize(im, size, interpolation=cv2.INTER_AREA)
    a = im[..., 3:].astype(np.float32) / 255
    c = cv2.resize(im[..., :3] * a, size, interpolation=cv2.INTER_AREA)
    a = cv2.resize(a, size, interpolation=cv2.INTER_AREA)[..., None]
    return np.clip(np.dstack([c / np.maximum(a, 1e-3), a * 255]) + .5, 0, 255).astype(np.uint8)


one = cv2.imread(ORIG + 'AboutImage1.jpg')
for name, w, q in (('photo-l', 2048, 74), ('photo-m', 1536, 80), ('photo-s', 400, 62)):
    save(smaller(one, w), f'evening/{name}.webp', q)
two = Image.open(ORIG + 'AboutImage2.jpg').convert('RGB')
for name, w, q in (('course', 1200, 80), ('course-s', 400, 58)):
    two.resize((w, w * 4 // 3), Image.LANCZOS).save(V2 + f'rooms/{name}.webp', 'WEBP', quality=q, method=6)
    print(f'rooms/{name}.webp:', os.path.getsize(V2 + f'rooms/{name}.webp') // 1024, 'KB')

# the land by night
world, europe = cv2.imread(V2 + 'earth/g-day.webp'), cv2.imread(V2 + 'earth/eu-day.webp')
H, W = 2048, 4096
big = cv2.resize(world, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
x0, x1, y0, y1 = [round(v) for v in ((-30 + 180) / 360 * W, (60 + 180) / 360 * W, (90 - 75) / 180 * H, (90 - 20) / 180 * H)]
tile = cv2.resize(europe, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32)
ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
u, v = np.linspace(0, 1, tile.shape[1]), np.linspace(0, 1, tile.shape[0])
into = (ss(np.minimum(u, 1 - u) / .035)[None] * ss(np.minimum(v, 1 - v) / .055)[:, None])[..., None]
big[y0:y1, x0:x1] = big[y0:y1, x0:x1] * (1 - into) + tile * into
big = cv2.GaussianBlur(big, (0, 0), 1.1)
part = big[0:round(120 / 180 * H), round(120 / 360 * W):round(300 / 360 * W)]
save(np.clip(cv2.resize(part, (1024, 1024), interpolation=cv2.INTER_AREA) + .5, 0, 255).astype(np.uint8), 'earth/land.webp', 60)

# the ones that come first
for src, w, q in (('gain/far', 756, 60), ('gain/near', 756, 58), ('start/land', 756, 60)):
    save(smaller(cv2.imread(V2 + src + '-d.webp', cv2.IMREAD_UNCHANGED), w), src + '-s.webp', q)

# the skylines: two digits in base 36 a column
D = '0123456789abcdefghijklmnopqrstuvwxyz'
for src, n, m, low, per in (('gain/near-d', 504, 315, 70, 1000), ('start/land-d', 378, 279, 128, 1115)):
    a = cv2.resize(cv2.imread(V2 + src + '.webp', cv2.IMREAD_UNCHANGED)[..., 3], (n, m), interpolation=cv2.INTER_AREA)
    top = [next((j for j in range(m) if a[j, i] > low), m) / m * per for i in range(n)]
    print(src, 'TOPS', ''.join(D[round(t) // 36] + D[round(t) % 36] for t in top))

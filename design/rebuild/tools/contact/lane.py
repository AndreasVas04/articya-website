# The lane of the Contact page at dusk: IMG_4739 (3 August 2026, 06:30, first light, its three lamps still on) with less of the
# day and more of its own lamps. Nothing is painted in or out: every pixel is the photograph's own, times a light.
# python lane.py <repository> <folder for the files>        (numpy, opencv-python, pillow; two minutes)
#   lane-{d,m}-<width>.webp   the lane with its lamps on: d for windows wider than high (its rows 1180-6980), m the whole frame
#   dark-{d,m}-{a,b}.webp     what each is multiplied by to be the same lane a moment earlier, the lamps not on yet: a the
#                             street's two, at the left, b the one on the house
import os, sys
import cv2, numpy as np
from PIL import Image
REPO, OUT = sys.argv[1:3]
SRC = os.path.join(REPO, 'public/images/_originals/pt/IMG_4739.jpg')
W, H = 6048, 8064
HOUSE, STREET, FAR = (4730, 4210), (1841, 3237), (1862, 4030)            # the lamps, as they stand in it
LAMP = np.array([1., .60, .235], np.float32)                             # sodium
DAY = np.array([.142, .212, .430], np.float32)                           # what is left of the day, a quarter of an hour after the sun
LUM = np.array([.2126, .7152, .0722], np.float32)
ss = lambda x: x * x * (3 - 2 * x)

def light(I, y0):
    """I: rows of the photograph from y0 on, 0..1. Gives them in the last of the day alone, and with the lamps."""
    h, w = I.shape[:2]; lin = np.power(I, 2.2, dtype=np.float32); lum = (lin @ LUM)[..., None]
    yy, xx = np.mgrid[y0:y0 + h, 0:w].astype(np.float32)
    # the less day there is the less what is white in it stands out; the sky keeps more of it than the ground
    dim = 1 / (1 + 1.5 * np.maximum(lum - .12, 0)); sky = ss(np.clip((4500 - yy) / 3500, 0, 1))[..., None]
    # under the eaves of the house the sky is not seen
    eaves = 1 - .42 * (ss(np.clip((4760 - yy) / 560, 0, 1)) * ss(np.clip((yy - 4060) / 90, 0, 1)) * ss(np.clip((xx - 2560) / 200, 0, 1)) * ss(np.clip((4420 - xx) / 160, 0, 1)))[..., None]
    day = (lin * .62 + lum * .38) * DAY * (dim * (1 - sky) + sky * .5 * (1 + dim)) * (1 + .78 * sky) * 1.02 * eaves
    near = lambda p, r, q=2.: (1 / (1 + (np.hypot(xx - p[0], yy - p[1]) / r) ** q))[..., None]
    # the lamplight that is in the photograph already: where it is warmer than the day. That much more of the same.
    warm = np.clip((I[..., 0] + .02) / (I[..., 2] + .02) - 1.02, 0, 1.2)[..., None]
    under = np.clip((yy - HOUSE[1] + 260) / 300, 0, 1)[..., None]         # it is hooded: none goes up
    house = (near(HOUSE, 430, 2.6) * (1.1 + 5.5 * warm) + near((HOUSE[0] - 60, HOUSE[1] + 900), 900, 3) * .42 + near((4300, 5700), 1500, 3) * .13) * under
    street = near(STREET, 95, 2.2) * 1.5 + near(STREET, 420, 2.6) * .26 + near(FAR, 60, 2.2) * 1.2
    lit = (lin * .8 + lum * .2) * LAMP * (house * 2.1 + street)
    air = LAMP * (near(HOUSE, 34, 2.7) * 1.9 + near(HOUSE, 150, 2.2) * .10 + near(STREET, 40, 2.6) * 1.6 + near(STREET, 170, 2.2) * .10 + near(FAR, 17, 2.6))
    def show(x):
        x = np.clip(x, 0, None); x = np.power(np.clip(x / (1 + x * .30), 0, 1), 1 / 2.2); return np.clip(x + (x - .5) * x * (1 - x) * .55, 0, 1)
    return show(day), show(day + lit + air)

img = cv2.imread(SRC)[:, :, ::-1]; assert img.shape == (H, W, 3)
on, off = np.zeros((H, W, 3), np.uint8), np.zeros((H, W, 3), np.uint8)
for y in range(0, H, 448):
    a, b = light(img[y:y + 448].astype(np.float32) / 255, y); off[y:y + 448] = a * 255 + .5; on[y:y + 448] = b * 255 + .5
def save(a, name, q): f = os.path.join(OUT, name); Image.fromarray(a).save(f, 'WEBP', quality=q, method=6); print(name, a.shape[1::-1], os.path.getsize(f) // 1024, 'KB')
for tag, (r0, r1), sizes in (('d', (1180, 6980), ((1440, 78), (2048, 76), (2880, 74), (3400, 71), (3840, 68))), ('m', (0, H), ((900, 80), (1350, 78), (1850, 76), (2400, 73), (2800, 71)))):
    a, b = on[r0:r1], off[r0:r1]
    for w, q in sizes: save(cv2.resize(a, (w, round(w * a.shape[0] / W)), interpolation=cv2.INTER_AREA), f'lane-{tag}-{w}.webp', q)
    z = (420, round(420 * a.shape[0] / W)); s = lambda i: cv2.GaussianBlur(cv2.resize(i, z, interpolation=cv2.INTER_AREA).astype(np.float32), (0, 0), .8)
    m = 1 - ss(np.clip((np.arange(z[0]) / z[0] - .36) / .16, 0, 1))[None, :, None]; dark = np.clip((s(b) + 1) / (s(a) + 1), 0, 1)
    for n, part in (('a', m), ('b', 1 - m)): save((dark ** part * 255 + .5).astype(np.uint8), f'dark-{tag}-{n}.webp', 82)
cv2.imwrite('/tmp/lane-on.jpg', cv2.resize(on, (1512, 2016), interpolation=cv2.INTER_AREA)[:, :, ::-1], [1, 94])

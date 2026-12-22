# The lane of the Contact page at dusk: IMG_4739 (3 August 2026, 06:30, first light, its three lamps still on) with less of the
# day and more of its own lamps. Nothing is painted in or out: every pixel is the photograph's own, times a light.
# python lane.py <repository> <folder for the files>        (numpy, opencv-python, pillow; two minutes)
#   lane-{d,m}-<width>.webp   the lane with its lamps on: d for windows wider than high (its rows 1180-6980), m the whole frame
#   dark-{d,m}-{a,b}.webp     the dark over each that makes it the same lane a moment earlier, the lamps not on yet: a the
#                             street's two, at the left, b the one on the house
#   near-{d,m}-<width>.webp   the lane at that moment without its sky: what rises where home's last stop was (contact.js, fly)
#   sky-{d,m}.webp            and its sky then, small, going on down behind the houses
import os, sys
import cv2, numpy as np
from PIL import Image
REPO, OUT = sys.argv[1:3]
SRC = os.path.join(REPO, 'public/images/_originals/pt/IMG_4739.jpg')
W, H = 6048, 8064
HOUSE, STREET, FAR = (4730, 4210), (1841, 3237), (1862, 4030)            # the lamps, as they stand in it
LAMP = np.array([1., .60, .235], np.float32)                             # sodium
DAY = np.array([.142, .212, .430], np.float32)                           # what is left of the day, a quarter of an hour after the sun
# the line of the roofs, the street's pole with its lamp among them, at half its size, from the left; and the sky seen through it
ROOFS = [(0, 2028), (262, 2030), (262, 1968), (240, 1962), (234, 1954), (262, 1946), (263, 1822), (329, 1823), (338, 1830), (358, 1892), (385, 1886), (454, 1851), (536, 1816), (536, 1763), (524, 1761),
    (524, 1732), (598, 1732), (598, 1762), (586, 1764), (586, 1790), (608, 1788), (800, 1886), (818, 1897), (818, 1786), (805, 1782), (805, 1732), (808, 1680), (816, 1676), (818, 1634), (834, 1632), (838, 1642), (852, 1627),
    (906, 1617), (922, 1611), (938, 1618), (936, 1630), (908, 1632), (858, 1634), (844, 1646), (842, 1700), (846, 1714), (842, 1760), (842, 1914), (923, 1955), (929, 1962), (924, 1976), (904, 1988), (902, 2010), (930, 2010),
    (942, 2014), (942, 2022), (902, 2024), (902, 2118), (941, 2116), (1002, 2090), (1012, 2082), (1022, 2092), (1051, 2091), (1122, 2118), (1124, 2084), (1215, 2043), (1284, 2042), (1286, 2024), (1298, 2020), (1327, 1979),
    (1441, 1979), (1500, 1957), (1770, 1829), (1800, 1822), (2160, 1819), (2193, 1828), (2370, 1892), (2535, 1859), (2547, 1859), (2588, 1874), (2589, 1768), (2559, 1764), (2571, 1756), (2579, 1735), (2589, 1727), (2766, 1731),
    (2775, 1749), (2788, 1752), (2898, 1540), (3024, 1541)]
HOLES = [[(2761, 1758), (2784, 1758), (2761, 1802)], [(2762, 1876), (2810, 1876), (2810, 1931), (2762, 1917)]]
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
    z = (320, round(320 * a.shape[0] / W)); s = lambda i: cv2.GaussianBlur(cv2.resize(i, z, interpolation=cv2.INTER_AREA).astype(np.float32), (0, 0), .8)
    m = 1 - ss(np.clip((np.arange(z[0]) / z[0] - .36) / .16, 0, 1))[None, :, None]; dark = np.clip((s(b) + 1) / (s(a) + 1), 0, 1)
    # (as much of its own colour as takes the lamp out of the photograph there, laid over it as any picture is)
    for n, part in (('a', m), ('b', 1 - m)):
        k = dark ** part; lit = s(a); A = np.clip(1 - k.min(2, keepdims=True), 0, .97); C = np.clip((lit * k - lit * (1 - A)) / np.maximum(A, .02), 0, 255) * (A > .02)
        Image.fromarray(np.dstack([C, A * 255 + .5]).astype(np.uint8)).save(os.path.join(OUT, f'dark-{tag}-{n}.webp'), 'WEBP', quality=80, alpha_quality=88, method=6); print(f'dark-{tag}-{n}', os.path.getsize(os.path.join(OUT, f'dark-{tag}-{n}.webp')) // 1024, 'KB')
    # the houses, the wall and the road, cut from the sky and the mountains along their roofs
    al = cv2.fillPoly(np.zeros((H // 2, W // 2), np.uint8), [np.array(ROOFS + [(W // 2, H // 2), (0, H // 2)], np.int32)], 255); cv2.fillPoly(al, [np.array(p, np.int32) for p in HOLES], 0)
    al = cv2.GaussianBlur(al, (0, 0), 1.1)[r0 // 2:r1 // 2]
    for w, q in sizes[:3]: g = (w, round(w * b.shape[0] / W)); save(np.dstack([cv2.resize(b, g, interpolation=cv2.INTER_AREA), cv2.resize(al, g, interpolation=cv2.INTER_AREA)]), f'near-{tag}-{w}.webp', q - 8)
    # its sky, without the wires (they are the houses' too), and under the roofs what the air's colour over them goes on to be, down to the road's
    g = (480, round(480 * b.shape[0] / W)); c = cv2.resize(b, g, interpolation=cv2.INTER_AREA); c = cv2.GaussianBlur(cv2.morphologyEx(c, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 1.2).astype(np.float32)
    hole = cv2.dilate(cv2.resize(al, g, interpolation=cv2.INTER_AREA), np.ones((17, 17), np.uint8)) > 8; edge = np.argmax(hole, 0) - 2
    over = np.array([c[max(0, e - 14):max(1, e), i].mean(0) for i, e in enumerate(edge)], np.float32)[None]; over = cv2.GaussianBlur(over, (0, 0), 70, borderType=cv2.BORDER_REPLICATE)
    road = np.median(b[-900:].reshape(-1, 3), 0); y = (np.arange(g[1]) / g[1] * (r1 - r0) + r0) / H; t = ss(np.clip((y - .44) / .26, 0, 1))[:, None, None]
    f = over * (1 - t) + road * t; k = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 9)[..., None]; k = np.maximum(ss(np.clip(k * 1.6, 0, 1)), hole[..., None])
    save(np.clip(c * (1 - k) + f * k + .5, 0, 255).astype(np.uint8), f'sky-{tag}.webp', 84)
cv2.imwrite('/tmp/lane-on.jpg', cv2.resize(on, (1512, 2016), interpolation=cv2.INTER_AREA)[:, :, ::-1], [1, 94])

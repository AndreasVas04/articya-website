# The renders of scene.py as the page has them: python pack.py <folder of the renders> <folder for the files> [small]
#   rig-<width>, rows-<d|m>, machine-d     the layer as the last sun has it, with its alpha  (d: a desktop, m: a phone)
#   …-lights                  greys one under another, each the root of one light on it
#   …-dye                     rows and machine: what colour everything is, for the lights to fall on
#   rig-ray.webp              how far from its place on a flat screen each place of the film falls on this one (red across, green down)
# and prints the numbers about.js has.
import os, sys, cv2, numpy as np, OpenEXR
from PIL import Image
SRC, OUT = sys.argv[1:3]; SMALL = len(sys.argv) > 3
LUM = np.array([.2126, .7152, .0722], np.float32)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from crop import CROP, PHONE
FILM = dict(x=0., z=-.085, w=2.74, a=1.224, key=.016)         # where on the sheet the picture is thrown, m; its shape; how much shorter it is on the projector's side
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32); scr = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055).astype(np.float32)
def read(n):
    a = cv2.imread(f'{SRC}/{n}.png', -1); return cv2.cvtColor(a, cv2.COLOR_BGRA2RGBA).astype(np.float32) / (65535 if a.dtype == np.uint16 else 255)
def exr(n):
    f = OpenEXR.File(f'{SRC}/{n}.exr'); c = f.channels(); k = next(iter(c)); p = c[k].pixels
    return p[..., :3].astype(np.float32) if p.ndim == 3 else np.dstack([c[x].pixels for x in 'RGB']).astype(np.float32)
def save(a, name, q=80, **k): f = os.path.join(OUT, name); Image.fromarray(a).save(f, 'WEBP', quality=q, method=6, **k); print('  ', name, a.shape[1::-1], os.path.getsize(f) // 1024, 'KB')
def fit(a, w): h = round(a.shape[0] * w / a.shape[1]); return a if a.shape[1] <= w else cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
def bleed(c, a, n=7):
    """the colours at an outline go on a little under the alpha, or the void's would show at the edges"""
    c = c * (a > .04)[..., None]; w = (a > .04).astype(np.float32)
    for _ in range(n): k = cv2.GaussianBlur(c, (0, 0), 1.6), cv2.GaussianBlur(w, (0, 0), 1.6); new = (w < .5) & (k[1] > .02); c[new] = (k[0] / np.maximum(k[1], 1e-4)[..., None])[new]; w[new] = 1
    return c
knee = lambda L: np.where(L > .78, .78 + .22 * np.tanh((L - .78) / .22), L)

# ── the sheet, its poles, ropes and bulbs ──
x0, x1, y0, y1 = CROP['rig']; sun, sky, beam, bulbs, mask = (read('rig-' + n) for n in ('sun', 'sky', 'beam', 'bulbs', 'mask')); H, W = sun.shape[:2]
sheet = np.clip(mask[..., 0] * mask[..., 3], 0, 1); solid = cv2.erode((sheet > .98).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
L = lin(sun[..., :3]); gain = .66 / np.median((L @ LUM)[solid]); rgb = bleed(scr(knee(L * gain)), sun[..., 3])
for w, q in ((1400, 82), (2100, 78)): save(np.dstack([u8(fit(rgb, w)), u8(fit(sun[..., 3], w))]), f'rig-{w}.webp', q, alpha_quality=92)
def lum(p): return bleed((lin(p[..., :3]) @ LUM)[..., None].repeat(3, 2), p[..., 3])[..., 0]
def flat(l):
    """without how the light falls off from one side to the other: what is left is the cloth's own"""
    s = W * .16; m = solid.astype(np.float32); return l / np.maximum(cv2.GaussianBlur(l * m, (0, 0), s) / np.maximum(cv2.GaussianBlur(m, (0, 0), s), 1e-3), 1e-4)
ls, lb, lg = lum(sky), lum(beam), lum(bulbs); away = np.clip(lb / np.median(lb[solid]) / .45, 0, 1); lb = away * np.where(solid, flat(lb), np.minimum(lb / np.median(lb[solid]), 1.2)) / 1.25; print('beam on the cloth: p2 %.2f p50 %.2f p98 %.2f' % tuple(np.percentile(lb[solid] * 1.25, (2, 50, 98))))
greys = [np.sqrt(np.clip(ls / np.percentile(ls[solid], 97), 0, 1)), np.sqrt(np.clip(lb, 0, 1)), np.sqrt(np.clip(lg / np.percentile(lg[solid], 99.6), 0, 1)), sheet]
save(u8(np.vstack([fit(g.astype(np.float32), 1300) for g in greys])), 'rig-lights.webp', 82)
r = exr('rig-ray') * 4 - 2; H, W = r.shape[:2]; cloth = cv2.erode(cv2.resize(sheet.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA), np.ones((3, 3), np.uint8)); fx, fz = r[..., 0], r[..., 2]; f = FILM; h = f['w'] / f['a']; X = x0 + (np.arange(W) + .5) / W * (x1 - x0); Z = y1 - (np.arange(H) + .5) / H * (y1 - y0); X, Z = np.meshgrid(X, Z)
qx = (fx - f['x']) / f['w'] + .5; k = 1 - f['key'] * (fx - f['x']) / (f['w'] / 2); qy = .5 + (f['z'] - fz) / h * k
dx, dy = qx - ((X - f['x']) / f['w'] + .5), qy - (.5 + (f['z'] - Z) / h); ok = (cloth > .99).astype(np.float32)
def fill(d):
    v = np.where(ok > 0, d, 0).astype(np.float32); w = ok.copy(); out = v.copy()
    for s in (2, 6, 18, 60, 200): b = cv2.GaussianBlur(w, (0, 0), s); m = (w == 0) & (out == 0) & (b > 1e-3); out[m] = (cv2.GaussianBlur(v, (0, 0), s) / np.maximum(b, 1e-6))[m]
    return cv2.GaussianBlur(out, (0, 0), 1.2)
dx, dy = fill(dx), fill(dy); print('ray: across %.4f to %.4f, down %.4f to %.4f of the film' % (dx[ok > 0].min(), dx[ok > 0].max(), dy[ok > 0].min(), dy[ok > 0].max())); RAY = .04
save(np.dstack([u8(fit(dx.astype(np.float32), 640) / RAY / 2 + .5), u8(fit(dy.astype(np.float32), 640) / RAY / 2 + .5), np.zeros_like(u8(fit(dx.astype(np.float32), 640)))]), 'rig-ray.webp', 100, lossless=True)

# ── what stands on the ground ──
def part(a, name, to):                                       # the part of a layer a phone has
    if to != 'm' or name not in PHONE: return a
    (x0, x1, y0, y1), (l, r, f, t) = CROP[name], PHONE[name]; H, W = a.shape[:2]; return a[round((y1 - t) / (y1 - y0) * H):round((y1 - f) / (y1 - y0) * H), round((l - x0) / (x1 - x0) * W):round((r - x0) / (x1 - x0) * W)]
for name, out, sizes, lights in (('rows', 'rows', (('d', 2400), ('m', 1300)), ('sky', 'screen', 'bulbs')), ('projector', 'machine', (('d', 1000),), ('sky', 'screen', 'lamp'))):
    if not all(os.path.exists(f'{SRC}/{name}-{n}.png') for n in ('sun', 'dye', *lights)): print('   (no', name, 'yet)'); continue
    sun, dye = read(f'{name}-sun'), read(f'{name}-dye'); al = sun[..., 3]; d = dye[..., :3].copy(); passes = {n: read(f'{name}-{n}') for n in lights}
    if 'lamp' in lights: hot = (lin(passes['lamp'][..., :3]) @ LUM > .9) & (d @ LUM < .01); d[hot] = (.95, .62, .34)
    rgb = bleed(scr(knee(lin(sun[..., :3]) * gain)), al); dc = bleed(d, al); g = []
    for n in lights:
        l = (lin(passes[n][..., :3]) @ LUM) / np.maximum(d @ LUM, .012); l = bleed(l[..., None].repeat(3, 2).astype(np.float32), al)[..., 0]; top = np.percentile(l[al > .98], 99.6 if n != 'lamp' else 99.0); print(f'   {name} {n}: 1 is {top:.3f}'); g.append(np.sqrt(np.clip(l / top, 0, 1)))
    for to, w in sizes:
        P = lambda a: part(a, name, to); save(np.dstack([u8(fit(P(rgb), w)), u8(fit(P(al), w))]), f'{out}-{to}.webp', 80, alpha_quality=92); save(u8(scr(fit(P(dc), round(w * .5)))), f'{out}-{to}-dye.webp', 72)
        save(u8(np.vstack([fit(P(x).astype(np.float32), round(w * .72)) for x in g])), f'{out}-{to}-lights.webp', 80)
print('CROP', CROP, 'FILM', FILM, 'RAY', RAY, 'gain', round(float(gain), 3))

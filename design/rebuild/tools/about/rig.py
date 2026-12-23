# The four renders of the sheet (sheet.py) as the page has them. python rig.py <folder of sun|sky|beam|mask.png> <folder for the files>
#   rig-<width>.webp   as the last sun has it, with its alpha
#   rig-lights.webp    three greys one under another, each the root of a light: from all round, the projector's; and what of it is sheet
# and prints where the sheet lies in it, and what the projector throws on it: shares of it, for about.js
import os, sys, cv2, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; read = lambda n: cv2.cvtColor(cv2.imread(f'{SRC}/{n}.png', -1), cv2.COLOR_BGRA2RGBA).astype(np.float32) / 65535
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); scr = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
sun, sky, beam, mask = (read(n) for n in ('sun', 'sky', 'beam', 'mask')); H, W = sun.shape[:2]; LUM = np.array([.2126, .7152, .0722], np.float32)
def save(a, name, q, **k): f = os.path.join(OUT, name); Image.fromarray(a).save(f, 'WEBP', quality=q, method=6, **k); print(name, a.shape[1::-1], os.path.getsize(f) // 1024, 'KB')
sheet = np.clip(mask[..., 0] * mask[..., 3], 0, 1); solid = sheet > .98; rows, cols = np.where(solid.mean(1) > .30)[0], np.where(solid.mean(0) > .30)[0]
# the outline is drawn out a little under the alpha, or its edges would be the void's
def bleed(c, a, n=6):
    c = c * (a > .02)[..., None]; w = (a > .02).astype(np.float32)
    for _ in range(n): k = cv2.GaussianBlur(c, (0, 0), 1.6), cv2.GaussianBlur(w, (0, 0), 1.6); new = (w < .5) & (k[1] > .02); c[new] = (k[0] / np.maximum(k[1], 1e-4)[..., None])[new]; w[new] = 1
    return c
L = lin(sun[..., :3]); m = np.median((L @ LUM)[solid]); L = L * (.72 / m); L = np.where(L > .8, .8 + .2 * np.tanh((L - .8) / .2), L); rgb = bleed(scr(L).astype(np.float32), sun[..., 3])
full = np.dstack([np.clip(rgb * 255 + .5, 0, 255), sun[..., 3] * 255 + .5]).astype(np.uint8)
for w, q in ((1000, 84), (2000, 78)): save(cv2.resize(full, (w, round(w * H / W)), interpolation=cv2.INTER_AREA) if w < W else full, f'rig-{w}.webp', q, alpha_quality=92)
grey = []
for p in (sky, beam): l = bleed((lin(p[..., :3]) @ LUM)[..., None].repeat(3, 2).astype(np.float32), p[..., 3])[..., 0]; grey.append(np.sqrt(np.clip(l / np.percentile(l[solid], 97), 0, 1)))
grey.append(sheet); g = np.vstack([cv2.resize(x.astype(np.float32), (1200, round(1200 * H / W)), interpolation=cv2.INTER_AREA) for x in grey]); save((np.clip(g, 0, 1) * 255 + .5).astype(np.uint8), 'rig-lights.webp', 82)
x0, x1, y0, y1 = cols[0] / W, (cols[-1] + 1) / W, rows[0] / H, (rows[-1] + 1) / H; A = 1.224
w = (x1 - x0) * .935; h = w * W / A / H; X = (x0 + x1) / 2 - w / 2; Y = y0 + (y1 - y0 - h) * .50
print('ratio', round(W / H, 4), 'sheet', [round(float(v), 4) for v in (x0, y0, x1 - x0, y1 - y0)], 'shown', [round(float(v), 4) for v in (X, Y, w, h)])

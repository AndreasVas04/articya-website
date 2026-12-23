# The set as the page takes it: two generated pictures of one layout, the meadow of the one and the things of the other, each thing cut out by
# the model they were made from.  python compose.py <folder>  (reads things.png and meadow.png, as align.py left them, and
# obj-{rig,bare,proj,plane}.png, and cloth.png of cloth.py; writes set.png and machine.png)
import cv2, numpy as np, sys
D = sys.argv[1] + '/'
W, H, K = 3840, 2160, 3840 / 7.9; X = lambda x: (x + 6) * K; Z = lambda z: (3.394 - z) * K; ss = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
g = cv2.imread(D + 'things.png', cv2.IMREAD_UNCHANGED).astype(np.float32); n = cv2.imread(D + 'meadow.png').astype(np.float32); ga = g[..., 3] / 255; g = g[..., :3]; n[2146:] = n[2130:2144][::-1]
def al(p): a = cv2.imread(f'{D}obj-{p}.png', cv2.IMREAD_UNCHANGED)[..., 3].astype(np.float32); return cv2.resize(a / 65535, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
rig, bare, proj, plane = al('rig'), al('bare'), al('proj'), al('plane'); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); z = 3.394 - yy / K; x = xx / K - 6
def thing(m, line): low = ss((line + .05 - z) / .10); return ga * cv2.dilate(m, np.ones((7, 7), np.uint8)) * (1 - low) + m * low
R = thing(bare, .40) * ss((z - .015) / .06); on = (np.abs(x) < 1.522) & (z > .345) & (z < 2.905)
# (over the hem that was in the picture only what is hemp or brass is kept, by its colour: that hem was straight, and this one is not)
warm = cv2.GaussianBlur(g[..., 2] - g[..., 0], (0, 0), .7); R = np.where(on, ga * cv2.dilate(bare, np.ones((9, 9), np.uint8)) * ss((warm - 14) / 24), R)
P = thing(proj, .46); L = plane
# the meadow: what is not the grey it was photographed against
bg = np.median(n[300:900, 200:1800].reshape(-1, 3), 0); d = np.abs(n - bg).max(2); a = np.clip((d - 10) / 78, 0, 1); a = np.maximum(a, ss((.20 - z) / .07)); a[z > .95] = 0
# (nothing of its own screen and projector: under the lower pole the grass is brought up from below, and nothing stands between the ropes)
own = np.maximum(rig, proj); ex = cv2.dilate(own, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))); a *= 1 - ex * ss((z - .22) / .03); a *= 1 - (np.abs(x) < 1.86) * ss((z - .235) / .02)
near = cv2.GaussianBlur(cv2.dilate(rig, np.ones((25, 25), np.uint8)), (0, 0), 3) * (z < .30) * ss((z - .03) / .05); lower = cv2.remap(n, xx, yy + 52, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); n = n * (1 - near[..., None]) + lower * near[..., None]; a = np.maximum(a, near * (z < .262))
# (a leaf whose stem was too thin to be cut out would hang in the air)
k_, lab, st, _ = cv2.connectedComponentsWithStats((a > .16).astype(np.uint8), connectivity=8); base = np.unique(lab[int(Z(.1)), :]); keep = np.isin(lab, base[base > 0]); a *= cv2.GaussianBlur(cv2.dilate(keep.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .8)
# what is seen through at its edge has the colour of what is not
solid = (a > .93).astype(np.float32)[..., None]; far = cv2.GaussianBlur(n * solid, (0, 0), 5) ; w_ = cv2.GaussianBlur(solid, (0, 0), 5)[..., None]; far = far / np.maximum(w_, 1e-3); un = ((n - bg * (1 - a[..., None])) / np.maximum(a[..., None], .05)).clip(0, 255); edge = np.where(w_ > .01, np.minimum(un, far * 1.15), np.minimum(un, 96)); m = np.where(a[..., None] > .93, n, edge)
T = np.maximum(R, L)[..., None]; A = T * g + (1 - T) * m; al_ = T[..., 0] + (1 - T[..., 0]) * a; A = np.where((a < .02)[..., None], g, A)
# the canvas: behind its eyes and ropes, that leave a little shadow on it
C = cv2.imread(D + 'cloth.png', cv2.IMREAD_UNCHANGED).astype(np.float32); ca = C[..., 3] / 255; sh = cv2.GaussianBlur(np.roll(bare, (5, 3), (0, 1)), (0, 0), 3.2); sh = np.where(z < 2.95, sh, 0); C = C[..., :3] * (1 - .50 * sh)[..., None]
# (a rope that went behind the old hem goes on behind this one to its eye: its place is the layout's, its colour that of the rope beside it)
rope = R * on; w_ = cv2.GaussianBlur(rope, (0, 0), 9)[..., None]; hue = cv2.GaussianBlur(g * rope[..., None], (0, 0), 9) / np.maximum(w_, 1e-4); back = np.where(on & (w_[..., 0] > 1e-3), bare * (1 - R), 0)[..., None]
A = np.where(back > 0, (back * hue * .86 + (1 - back) * al_[..., None] * A) / np.maximum(back + (1 - back) * al_[..., None], 1e-3), A); al_ = np.maximum(al_, back[..., 0])
T = R[..., None]; u = (1 - T) * ca[..., None]; A = np.where(u > 0, (T * g + u * C + (1 - T) * (1 - ca[..., None]) * al_[..., None] * A) / np.maximum(T + u + (1 - T) * (1 - ca[..., None]) * al_[..., None], 1e-3), A); al_ = np.maximum(al_, R + (1 - R) * ca)
cv2.imwrite(D + 'set.png', np.dstack([A.clip(0, 255), al_ * 255]).round().astype(np.uint8), [16, 1]); cv2.imwrite(D + 'machine.png', np.dstack([g, P * 255]).round().astype(np.uint8), [16, 1])

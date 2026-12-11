# Cuts IMG_4585 into depth planes. Every colour pixel is the photograph's own;
# only the alpha channel is computed here. Writes WebP planes at two widths + meta.json.
import sys, json, cv2, numpy as np
OUT = sys.argv[1]; DST = sys.argv[2]
im = cv2.imread(f'{OUT}/work.png', cv2.IMREAD_COLOR); H, W = im.shape[:2]
S = dict(np.load(f'{OUT}/seams.npz'))
def g1(v, s): return cv2.GaussianBlur(v.reshape(1, -1).astype(np.float32), (0, 0), s).ravel()
def med(v, k):
    v = v.astype(np.float32); out = v.copy(); r = k // 2
    for i in range(len(v)): out[i] = np.median(v[max(0, i - r):i + r + 1])
    return out
def erode1(v, k): return cv2.erode(v.reshape(1, -1).astype(np.float32), np.ones((1, k), np.uint8)).ravel()
sky_true = med(S['sky'], 9)
sky = g1(erode1(sky_true, 41), 5) - 5          # always above the real mountain tops, so the far plane's feather only ever blends sky with sky
rng = np.maximum(g1(med(S['ranges'], 15), 5), sky)
val = np.maximum(g1(med(S['valley'], 9), 2.5), rng + 4)
near = np.maximum(med(S['near'], 5), val + 4)
# the tree mass: its edge comes from the foliage itself (dark green, never roof-red), not from the nearest strong edge
ty0, ty1 = int(0.395 * H), int(0.60 * H)
_lab = cv2.cvtColor(im[ty0:ty1], cv2.COLOR_BGR2LAB).astype(np.float32)
def _b(c, s): return cv2.GaussianBlur(_lab[..., c], (0, 0), s)
treeP = np.clip((112 - _b(0, 1.4)) / 26, 0, 1) * np.clip((129.5 - _b(1, 1.4)) / 4, 0, 1) * np.clip((_b(2, 1.4) - 128) / 5, 0, 1)
tm = (cv2.GaussianBlur(treeP, (0, 0), 1.5) > 0.45).astype(np.uint8)
tm = cv2.morphologyEx(tm, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
tm = cv2.morphologyEx(tm, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
_n, _lbl = cv2.connectedComponents(tm)
_keep = {int(_lbl[int(fy * H) - ty0, int(fx * W)]) for fx, fy in ((.50, .47), (.25, .555), (.36, .505), (.545, .50))} - {0}
tk = np.isin(_lbl, list(_keep))
tree_x0, tree_x1 = int(0.085 * W), int(0.628 * W)
cols = np.arange(W)
has = tk.any(axis=0) & (cols >= tree_x0) & (cols <= tree_x1)
# base(x): top of the lowest foliage run in the column. Below it the plane is solid; above it only the 2-D foliage mask counts,
# so a roof seen through a gap between two boughs stays with the village instead of riding up with the tree.
flip = tk[::-1]
first1 = flip.argmax(axis=0)                                   # rows up from the bottom to the lowest foliage pixel
after = np.where(np.arange(flip.shape[0]).reshape(-1, 1) >= first1.reshape(1, -1), flip, True)
run_end = np.where((~after).any(axis=0), (~after).argmax(axis=0), flip.shape[0])
base = (ty1 - run_end).astype(np.float32)
near_dp = near.copy()
# enclosed gaps in the foliage are tree; anything roof-red or wall-bright showing through is not
inv = (1 - tk.astype(np.uint8)); ffm = np.zeros((inv.shape[0] + 2, inv.shape[1] + 2), np.uint8)
padded = cv2.copyMakeBorder(inv, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=1)
cv2.floodFill(padded, None, (0, 0), 2)
tk = tk | (padded[1:-1, 1:-1] == 1)
bg = ((_b(1, 1.0) > 132.5) | (_b(0, 1.0) > 142)).astype(np.uint8)
bg = cv2.morphologyEx(bg, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
bg = cv2.dilate(bg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
tk = tk & (bg == 0)
floor_pts = [(0.0, .600), (.10, .598), (.20, .590), (.30, .580), (.40, .565), (.50, .550), (.58, .540), (.628, .536)]
floor = np.interp(cols, [p[0] * W for p in floor_pts], [p[1] * H for p in floor_pts]).astype(np.float32)
zone2d = has & (cols >= int(0.555 * W))
env0 = np.where(has, tk.argmax(axis=0) + ty0, near_dp).astype(np.float32)
base = np.where(zone2d, floor, np.where(has, env0, near_dp))
env = np.where(has, tk.argmax(axis=0) + ty0, near_dp).astype(np.float32)
near = np.maximum(np.where(has, env, near_dp), val + 4)          # top silhouette, used for crop bounds and the debug overlay
in_tree = has
fern = np.maximum(med(S['fern'], 5), near + 8)

hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
h_, s_, v_ = [hsv[..., i].astype(np.float32) for i in range(3)]
def win(x, a, b, soft): return np.clip((x - a) / soft, 0, 1) * np.clip((b - x) / soft, 0, 1)
fernp = win(h_, 21, 50, 4) * np.clip((s_ - 55) / 60, 0, 1) * np.clip((v_ - 75) / 55, 0, 1)
fernp = cv2.GaussianBlur(fernp, (0, 0), 0.9)

# people first: the fern seam may never sit above the lowest thing that is not fern
fbin = (fernp > 0.35).astype(np.uint8)
fbin = cv2.morphologyEx(fbin, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
nonf = 1 - fbin
run = cv2.erode(nonf, np.ones((7, 5), np.uint8))          # a real patch of something else, not a shadow speck
fern2 = fern.copy()
for x in range(W):
    a = int(max(0, fern[x] - 20)); b = int(min(H - 1, fern[x] + 90))
    col = run[a:b, x]
    if col.any(): fern2[x] = max(fern[x], a + int(np.nonzero(col)[0].max()) + 6)
fern = np.maximum(med(fern2, 7), near + 8)

yy = np.arange(H, dtype=np.float32).reshape(-1, 1)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def box(x, r): return cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))
def guided(p, I, r, eps):
    mI, mp = box(I, r), box(p, r); a = (box(I * p, r) - mI * mp) / (box(I * I, r) - mI * mI + eps)
    return box(a, r) * I + box(mp - a * mI, r)
gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255

def alpha_geo(seam, up, dn): return sstep(seam.reshape(1, -1) - up, seam.reshape(1, -1) + dn, yy)
def alpha_guided(seam, r, band):
    s = seam.reshape(1, -1); y0 = int(max(0, seam.min() - band - 3 * r)); y1 = int(min(H, seam.max() + band + 3 * r))
    p = (yy[y0:y1] > s).astype(np.float32)
    a = np.clip(guided(p, gray[y0:y1], r, 2e-3), 0, 1)
    out = (yy > s).astype(np.float32); out[y0:y1] = a
    out = np.where(yy >= s + band, 1, np.where(yy <= s - band, 0, out))
    return sstep(0.12, 0.88, out)
A = {
  'far':    sstep(sky.reshape(1, -1) - 28, sky.reshape(1, -1), yy),
  'ranges': alpha_geo(rng, 3.5, 3.5),
  'valley': alpha_guided(val, 5, 9),
}
sn = near.reshape(1, -1)
a_geo = sstep(sn - 2.5, sn + 2.5, yy)
tk_full = np.zeros((H, W), np.float32); tk_full[ty0:ty1] = tk
tp_full = np.zeros((H, W), np.float32); tp_full[ty0:ty1] = sstep(0.12, 0.45, treeP)
edge = cv2.GaussianBlur(tk_full, (0, 0), 6)
rim = (edge > 0.03) & (edge < 0.97)                              # within a few px of the foliage boundary
a2d = cv2.GaussianBlur(tk_full, (0, 0), 1.3)
a2d = np.where(rim, np.minimum(a2d, np.maximum(tp_full, a2d * 0.0)), a2d)
a2d = cv2.GaussianBlur(a2d, (0, 0), 0.7)
sb = base.reshape(1, -1)
a_tree = np.maximum(a2d, sstep(sb - 2, sb + 8, yy))
A['near'] = np.where(in_tree.reshape(1, -1), a_tree, a_geo)
s4 = fern.reshape(1, -1)
af = np.maximum(sstep(0.22, 0.62, fernp), sstep(s4 + 8, s4 + 30, yy)) * sstep(s4 - 62, s4 - 40, yy)
solid = (af > 0.5).astype(np.uint8)
n, lbl = cv2.connectedComponents(solid, connectivity=8)
keep = np.unique(lbl[H - 2]); keep = keep[keep != 0]
af = af * cv2.GaussianBlur(np.isin(lbl, keep).astype(np.float32), (0, 0), 1.2)
A['fern'] = af

order = ['far', 'ranges', 'valley', 'near', 'fern']
tops = {'far': sky.min() - 34, 'ranges': rng.min() - 8, 'valley': val.min() - 16, 'near': near.min() - 24, 'fern': fern.min() - 70}
bots = {'far': val.max() + 60, 'ranges': val.max() + 60, 'valley': near.max() + 70, 'near': fern.max() + 110, 'fern': H}
meta = {'W': W, 'H': H, 'planes': {}, 'seams': {}}
import os
for wname, wout in (('d', 2880), ('m', 1792)):
    os.makedirs(f'{DST}/{wname}', exist_ok=True)
for k in order:
    y0 = int(max(0, np.floor(tops[k]))); y1 = int(min(H, np.ceil(bots[k])))
    a = (np.clip(A[k][y0:y1], 0, 1) * 255 + 0.5).astype(np.uint8)
    bgra = np.dstack([im[y0:y1], a])
    meta['planes'][k] = {'y0': y0, 'y1': y1}
    for wname, wout in (('d', 2880), ('m', 1792)):
        out = bgra if wout == W else cv2.resize(bgra, (wout, round((y1 - y0) * wout / W)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{DST}/{wname}/{k}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 84 if wname == 'd' else 82])
    print(k, 'rows', y0, y1, 'h', y1 - y0)
step = 16
for k, v in (('far', sky), ('ranges', rng), ('valley', val), ('near', near), ('fern', fern)):
    meta['seams'][k] = [round(float(x), 1) for x in v[::step]]
meta['seamStep'] = step

# sky: the photograph's sky, with the land under the skyline replaced by a haze fill (hidden at rest)
y_end = int(0.47 * H)
skyimg = im[:y_end].copy()
ref = np.zeros((1, W, 3), np.float32)
for x in range(W): ref[0, x] = im[int(max(0, sky[x] - 40)):int(max(1, sky[x] - 26)), x].reshape(-1, 3).mean(0)
ref = cv2.GaussianBlur(ref, (0, 0), 24)
fill = np.repeat(ref, y_end, axis=0)
m = sstep(sky.reshape(1, -1) - 30, sky.reshape(1, -1) - 4, yy[:y_end])[..., None]
skyimg = (skyimg * (1 - m) + fill * m + 0.5).astype(np.uint8)
meta['sky'] = {'h': y_end, 'horizon': float(np.median(sky))}
cv2.imwrite(f'{DST}/d/sky.jpg', skyimg, [cv2.IMWRITE_JPEG_QUALITY, 84])
cv2.imwrite(f'{DST}/m/sky.jpg', cv2.resize(skyimg, (1792, round(y_end * 1792 / W)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 82])
json.dump(meta, open(f'{DST}/meta.json', 'w'))

# proof sheet: recomposite at rest (must equal the photograph) and with the planes pulled apart
def comp(off):
    canvas = np.zeros((H, W, 3), np.float32); canvas[:y_end] = skyimg; canvas[y_end:] = fill[0]
    for k in order:
        y0 = meta['planes'][k]['y0']; y1 = meta['planes'][k]['y1']; d = off[k]
        a = np.clip(A[k][y0:y1], 0, 1)[..., None]; src = im[y0:y1].astype(np.float32)
        t0 = y0 - d; t1 = y1 - d; c0 = max(0, t0); c1 = min(H, t1)
        if c1 <= c0: continue
        sl = slice(c0 - t0, c1 - t0)
        canvas[c0:c1] = canvas[c0:c1] * (1 - a[sl]) + src[sl] * a[sl]
    return canvas
rest = comp({k: 0 for k in order})
err = np.abs(rest - im.astype(np.float32)); print('rest vs photograph: mean abs', round(float(err.mean()), 3), 'max', float(err.max()), 'px>8:', int((err.max(2) > 8).sum()))
apart = comp({'far': 380, 'ranges': 430, 'valley': 520, 'near': 640, 'fern': 700})
cv2.imwrite(f'{OUT}/proof-apart.jpg', apart.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
ov = im.copy()
for k, v, c in (('far', sky, (0,0,255)), ('ranges', rng, (0,140,255)), ('valley', val, (0,220,255)), ('near', near, (255,0,255)), ('fern', fern, (255,255,0))):
    cv2.polylines(ov, [np.stack([np.arange(W), v], 1).astype(np.int32).reshape(-1, 1, 2)], False, c, 2, cv2.LINE_AA)
cv2.imwrite(f'{OUT}/overlay2.jpg', ov, [cv2.IMWRITE_JPEG_QUALITY, 88])

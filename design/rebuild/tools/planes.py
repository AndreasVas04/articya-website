# Cuts IMG_4585 into depth planes and writes them as WebP at two widths + meta.json.
# The sky, the far mountains and the nearer hills part where back.py found them: on the photograph's own skyline and
# on the hills' own silhouette, each matted. The valley is cut along one silhouette height per column (seams.py) with
# a guided matte. The near and fern layers come from layers.py: their edges are two-dimensional mattes, so nothing
# behind a bough rides up with it.
# Colour is the photograph's own everywhere except at the edges, and nowhere visible at rest: each layer's edge pixels
# keep only that layer's colour (what showed through them is taken out), and the layer behind is given what was behind
# the edge, so the photograph recomposes exactly and no colour of one layer travels with another. The valley plane's
# rim under the near layer is continued from the valley beside it, so the tree leaves no second outline as it lifts.
import sys, json, cv2, numpy as np
from pymatting import estimate_foreground_ml
OUT = sys.argv[1]; DST = sys.argv[2]
im = cv2.imread(f'{OUT}/work.png', cv2.IMREAD_COLOR); H, W = im.shape[:2]
S = dict(np.load(f'{OUT}/seams.npz'))
def g1(v, s): return cv2.GaussianBlur(v.reshape(1, -1).astype(np.float32), (0, 0), s).ravel()
def med(v, k):
    v = v.astype(np.float32); out = v.copy(); r = k // 2
    for i in range(len(v)): out[i] = np.median(v[max(0, i - r):i + r + 1])
    return out
BK = dict(np.load(f'{OUT}/back.npz'))
sky, rng = BK['sky'], BK['ranges']             # back.py: the skyline, and the nearer hills' line
val = g1(med(S['valley'], 9), 2.5)             # at least 11 px under the hills' line wherever a hill stands
yy = np.arange(H, dtype=np.float32).reshape(-1, 1)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def box(x, r): return cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))
def guided(p, I, r, eps):
    mI, mp = box(I, r), box(p, r); a = (box(I * p, r) - mI * mp) / (box(I * I, r) - mI * mI + eps)
    return box(a, r) * I + box(mp - a * mI, r)
gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255

def alpha_guided(seam, r, band):
    s = seam.reshape(1, -1); y0 = int(max(0, seam.min() - band - 3 * r)); y1 = int(min(H, seam.max() + band + 3 * r))
    p = (yy[y0:y1] > s).astype(np.float32)
    a = np.clip(guided(p, gray[y0:y1], r, 2e-3), 0, 1)
    out = (yy > s).astype(np.float32); out[y0:y1] = a
    out = np.where(yy >= s + band, 1, np.where(yy <= s - band, 0, out))
    return sstep(0.12, 0.88, out)
A = {
  'far':    np.load(f'{OUT}/a_sky.npy'),       # back.py: land 1, sky 0, matted on the skyline
  'ranges': np.load(f'{OUT}/a_ranges.npy'),    # back.py: matted on the hills' silhouette
  'valley': alpha_guided(val, 5, 9),
}
A['near'] = np.load(f'{OUT}/a_near.npy')                        # from layers.py: depth places the edge, matting finds it
near = np.where(A['near'] > .02, yy, H).min(axis=0).astype(np.float32)   # its top silhouette, for crop bounds and the overlay
A['fern'] = np.load(f'{OUT}/a_fern.npy')                        # from layers.py: a contour of equal nearness, in front of the walkers
fern = np.where(A['fern'] > .02, yy, H).min(axis=0).astype(np.float32)

# colours: the near layer carries its own edge colours; the valley is continued under the near layer's rim
C = {k: im for k in ('far', 'ranges', 'valley', 'near', 'fern')}
C['near'] = cv2.imread(f'{OUT}/c_near.png', cv2.IMREAD_COLOR)
covered = (A['near'] > .02).astype(np.uint8)
dist = cv2.distanceTransform(covered, cv2.DIST_L2, 5)             # how deep under the near layer a pixel sits
rim = ((dist > 0) & (dist <= 90)).astype(np.uint8)
ry = np.where(rim.any(axis=1))[0]; r0, r1 = max(0, ry.min() - 12), min(H, ry.max() + 12)
vc = im.copy()
vc[r0:r1] = cv2.inpaint(im[r0:r1], rim[r0:r1] * 255, 5, cv2.INPAINT_TELEA)
C['valley'] = vc

# Each edge keeps only its own layer's colour; the layer behind gets what was behind the edge (back.py's F and B for
# the skyline and the hills, estimated here for the valley). Painted from the back, so where two edges share pixels
# (the right mountain is both the skyline and the hills' edge) the nearer edge decides.
def fb(name):
    z = np.load(f'{OUT}/fb_{name}.npz'); e0, e1 = (int(v) for v in z['rows'])
    return z['F'][..., ::-1] * 255, z['B'][..., ::-1] * 255, e0, e1
v0, v1 = int(max(0, val.min() - 40)), int(min(H, val.max() + 40))
Fv, Bv = estimate_foreground_ml(im[v0:v1][..., ::-1].astype(np.float64) / 255, A['valley'][v0:v1].astype(np.float64), return_background=True)
EDGE = {'sky': fb('sky'), 'ranges': fb('ranges'), 'valley': (Fv[..., ::-1] * 255, Bv[..., ::-1] * 255, v0, v1)}
ALPHA = {'sky': A['far'], 'ranges': A['ranges'], 'valley': A['valley']}
def put(img, edge, which):
    F, B, e0, e1 = EDGE[edge]
    a = ALPHA[edge][e0:e1]; m = (a > .004) & (a < .996)
    src = F if which == 'F' else B
    img[e0:e1][m] = (np.clip(src, 0, 255) + .5).astype(np.uint8)[m]
C['far'] = im.copy(); C['ranges'] = im.copy(); C['valley'] = vc.copy()
put(C['far'], 'sky', 'F'); put(C['far'], 'ranges', 'B'); put(C['far'], 'valley', 'B')
put(C['ranges'], 'ranges', 'F'); put(C['ranges'], 'valley', 'B')
put(C['valley'], 'valley', 'F')
for k in ('sky', 'ranges', 'valley'):
    F, B, e0, e1 = EDGE[k]; a = ALPHA[k][e0:e1]
    print(f'{k}: edge pixels', int(((a > .004) & (a < .996)).sum()))

order = ['far', 'ranges', 'valley', 'near', 'fern']
def last_open(a):                                                # the lowest row where a layer is not yet whole
    return int(np.where((a < .98).any(axis=1))[0].max())
tops = {'far': sky.min() - 8, 'ranges': rng.min() - 8, 'valley': val.min() - 16, 'near': near.min() - 24, 'fern': fern.min() - 12}
bots = {'far': val.max() + 60, 'ranges': val.max() + 60, 'valley': last_open(A['near']) + 60, 'near': last_open(A['fern']) + 60, 'fern': H}
meta = {'W': W, 'H': H, 'planes': {}, 'seams': {}}
import os
for wname, wout in (('d', 2880), ('m', 1792)):
    os.makedirs(f'{DST}/{wname}', exist_ok=True)
for k in order:
    y0 = int(max(0, np.floor(tops[k]))); y1 = int(min(H, np.ceil(bots[k])))
    a = (np.clip(A[k][y0:y1], 0, 1) * 255 + 0.5).astype(np.uint8)
    bgra = np.dstack([C[k][y0:y1], a])
    meta['planes'][k] = {'y0': y0, 'y1': y1}
    for wname, wout in (('d', 2880), ('m', 1792)):
        out = bgra if wout == W else cv2.resize(bgra, (wout, round((y1 - y0) * wout / W)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{DST}/{wname}/{k}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 84 if wname == 'd' else 82])
    print(k, 'rows', y0, y1, 'h', y1 - y0)
step = 16
for k, v in (('far', sky), ('ranges', rng), ('valley', val), ('near', near), ('fern', fern)):
    meta['seams'][k] = [round(float(x), 1) for x in v[::step]]
meta['seamStep'] = step

# sky: the photograph's sky down to the skyline; under any land, what was behind it (the matte's own estimate in its
# band, carried straight down beneath), so at rest the skyline recomposes exactly and nothing of the land stays behind
# in the sky when the mountains rise
y_end = int(0.47 * H)
Fs, Bs, e0, e1 = EDGE['sky']
fill = np.repeat(Bs[-1:], y_end, axis=0).astype(np.float32)
fill[:e0] = im[:e0].astype(np.float32); fill[e0:e1] = Bs
skyimg = np.where(A['far'][:y_end, :, None] > .004, fill, im[:y_end].astype(np.float32))
skyimg = (np.clip(skyimg, 0, 255) + 0.5).astype(np.uint8)
meta['sky'] = {'h': y_end, 'horizon': float(np.median(sky))}
cv2.imwrite(f'{DST}/d/sky.jpg', skyimg, [cv2.IMWRITE_JPEG_QUALITY, 84])
cv2.imwrite(f'{DST}/m/sky.jpg', cv2.resize(skyimg, (1792, round(y_end * 1792 / W)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 82])
json.dump(meta, open(f'{DST}/meta.json', 'w'))

# proof sheet: recomposite at rest (must equal the photograph) and with the planes pulled apart
def comp(off):
    canvas = np.zeros((H, W, 3), np.float32); canvas[:y_end] = skyimg; canvas[y_end:] = fill[-1]
    for k in order:
        y0 = meta['planes'][k]['y0']; y1 = meta['planes'][k]['y1']; d = off[k]
        a = np.clip(A[k][y0:y1], 0, 1)[..., None]; src = C[k][y0:y1].astype(np.float32)
        t0 = y0 - d; t1 = y1 - d; c0 = max(0, t0); c1 = min(H, t1)
        if c1 <= c0: continue
        sl = slice(c0 - t0, c1 - t0)
        canvas[c0:c1] = canvas[c0:c1] * (1 - a[sl]) + src[sl] * a[sl]
    return canvas
rest = comp({k: 0 for k in order})
err = np.abs(rest - im.astype(np.float32)); print('rest vs photograph: mean abs', round(float(err.mean()), 3), 'max', float(err.max()), 'px>8:', int((err.max(2) > 8).sum()))
bad = err.max(2) > 8; cv2.imwrite(f'{OUT}/proof-rest-err.png', bad.astype(np.uint8) * 255)
by = np.where(bad.any(axis=1))[0]
if len(by): print('  rows with error:', int(by.min()), '..', int(by.max()), '| worst row', int(np.argmax(bad.sum(axis=1))), 'with', int(bad.sum(axis=1).max()), 'px')
apart = comp({'far': 380, 'ranges': 430, 'valley': 520, 'near': 640, 'fern': 700})
cv2.imwrite(f'{OUT}/proof-apart.jpg', apart.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
ov = im.copy()
for k, v, c in (('far', sky, (0,0,255)), ('ranges', rng, (0,140,255)), ('valley', val, (0,220,255)), ('near', near, (255,0,255)), ('fern', fern, (255,255,0))):
    cv2.polylines(ov, [np.stack([np.arange(W), v], 1).astype(np.int32).reshape(-1, 1, 2)], False, c, 2, cv2.LINE_AA)
cv2.imwrite(f'{OUT}/overlay2.jpg', ov, [cv2.IMWRITE_JPEG_QUALITY, 88])

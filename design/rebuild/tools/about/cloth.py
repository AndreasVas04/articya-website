# The canvas of the screen: white cotton, held at its brass eyes. Between them its edge is drawn in a little and the cloth gives to the air, so
# it lies as a sheet that is held at points does: a shallow hollow at each eye, the rest nearly flat. No creases (they were not wanted).
#   python cloth.py <folder>      writes cloth.png, 3840 x 2160, laid on the layout (set.py): its colour under an even light, and its alpha
import cv2, numpy as np, sys
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
D = sys.argv[1] + '/'; W, H, K = 3840, 2160, 3840 / 7.9
W2, Z0, Z1 = 1.35 + .105, .5 - .105, 2.75 + .105                      # its edge, m: half its width, its foot, its head
CW, CH, CZ = 2.70 + .155, 2.25 + .155, .5 - .0775; X = np.linspace(-CW / 2 + .02, CW / 2 - .02, 15); Z = np.linspace(CZ + .02, CZ + CH - .02, 12)     # the eyes, as in set.py
eyes = [(x, CZ + CH) for x in X] + [(x, CZ) for x in X] + [(-CW / 2, z) for z in Z[1:-1]] + [(CW / 2, z) for z in Z[1:-1]]
# ── how it lies: a membrane pinned at its eyes, the air behind it; h in m, solved every cm ──
s_ = .01; nx, nz = int(round(2 * W2 / s_)) + 1, int(round((Z1 - Z0) / s_)) + 1; N = nx * nz; idx = np.arange(N).reshape(nz, nx); I, J, V = [], [], []; d = np.zeros(N)
for a, b in ((idx[:, :-1], idx[:, 1:]), (idx[:-1], idx[1:])):
    a, b = a.ravel(), b.ravel(); I += [a, b]; J += [b, a]; V += [np.full(len(a), -1.), np.full(len(a), -1.)]; np.add.at(d, a, 1); np.add.at(d, b, 1)
for x, z in eyes: i, j = int(round((x + W2) / s_)), int(round((z - Z0) / s_)); d[idx[max(0, j - 1):j + 2, max(0, i - 1):i + 2].ravel()] += 1e3
g = np.random.default_rng(3); push = 1 + .55 * cv2.GaussianBlur(g.normal(0, 1, (nz, nx)), (0, 0), 38) * 38 * 1.9
h = splu((coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), (N, N)) + diags(d)).tocsc()).solve((push * s_ * s_).ravel()).reshape(nz, nx).astype(np.float32); h *= .060 / h.max()
gz, gx = np.gradient(cv2.GaussianBlur(h, (0, 0), 1.2), s_)
# ── on the picture ──
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); x, z = xx / K - 6, 3.394 - yy / K; at = lambda a: cv2.remap(a.astype(np.float32), (x + W2) / s_, (z - Z0) / s_, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
# its edge: drawn in between two eyes, most in the middle
def draw(t, P, deep):
    P = np.sort(np.asarray(P)); i = np.clip(np.searchsorted(P, t) - 1, 0, len(P) - 2); u = np.clip((t - P[i]) / (P[i + 1] - P[i]), 0, 1); return deep * (4 * u * (1 - u)) ** .85
wob = cv2.GaussianBlur(g.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 26) * 26 * .0016                                                         # (nothing is cut quite straight)
ex = np.minimum(W2 - np.abs(x) - draw(z, Z, .0135), np.minimum(z - Z0 - draw(x, X, .0135), Z1 - z - draw(x, X, .0135))) + wob * .55; alpha = np.clip(ex * K + .5, 0, 1)
# light: from over the left shoulder, soft; the hollows at the eyes and the belly are all there is to see of it
s = 1 + np.clip(at(gx) * .62 + at(gz) * .80, -.17, .12); s *= 1.012 - .024 * np.clip((Z1 - z) / (Z1 - Z0), 0, 1)
# the hem: turned in and sewn, so it is double: a ridge where it ends, a line of thread by it
fold = .0535; k = (ex - fold) * K; s *= 1 + .050 * np.exp(-((k + 1.2) / 1.3) ** 2) - .105 * np.exp(-((k - 1.4) / 1.7) ** 2); s *= np.where(ex < fold, 1.0, .985)
run = np.where((W2 - np.abs(x)) < np.minimum(z - Z0, Z1 - z), z, x) * K; st = np.exp(-(((ex - fold + .0085) * K) / 1.0) ** 2); s *= 1 - .16 * st * (np.sin(run * 2 * np.pi / 7.0) > -.25) + .03 * st
s *= 1 - .20 * np.exp(-np.clip(ex * K, 0, None) / 2.2)                                                                                              # its edge turns away
# cotton: thicker threads here and there, across and down, and a tone that is not quite even
n = lambda sx, sy, v, q: (lambda a: a / a.std() * v)(cv2.GaussianBlur(np.random.default_rng(q).normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy))
s *= 1 + n(16, .62, .0150, 11) + n(.62, 13, .0130, 12) + n(.7, .7, .0100, 13) + n(60, 44, .0100, 14)
c = np.float32([.905, .925, .930]) * 236                                                                                                             # (blue, green, red)
c = (s[..., None] * c * (1 + n(90, 70, .002, 15)[..., None] * np.float32([-1, 0, 1]))).clip(0, 255)
cv2.imwrite(D + 'cloth.png', np.dstack([c, alpha * 255]).round().astype(np.uint8), [16, 1]); m = (np.abs(x) < 1.35) & (z > .5) & (z < 2.75); print('under the picture: mean', c[m].mean(0).round(1), 'least and most of its light %.3f %.3f' % tuple(np.percentile(s[m], [1, 99])))

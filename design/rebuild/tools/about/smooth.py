# The sheet as it is shown: the cloth that cloth.py let hang, without its long pleats. "The stretch marks in the cloth do not look nice or
# natural" (23 Dec): what stays is how it hangs between its pegs, softly, and gone a hand's length under them; below that it is a taut
# sheet that only breathes a little. python smooth.py in.npy out.npy
import sys, numpy as np, cv2
G = np.load(sys.argv[1]).astype(np.float64); NZ, NX = G.shape[0] - 1, G.shape[1] - 1; SW, SH = 3.0, 2.5
dx, dz = SW / NX, SH / NZ; x = (np.arange(NX + 1) / NX - .5) * SW; d = np.arange(NZ + 1) * dz                       # d: how far under the hem
def blur(a, sx, sz): p = 80; b = np.pad(a, p, mode='reflect', reflect_type='odd'); return cv2.GaussianBlur(b, (0, 0), sigmaX=sx / dx, sigmaY=sz / dz)[p:-p, p:-p]
flat = np.dstack([np.broadcast_to(x, (NZ + 1, NX + 1)), np.zeros((NZ + 1, NX + 1)), np.broadcast_to((SH / 2 - d)[:, None], (NZ + 1, NX + 1))])
D = G - flat; W = np.exp(-(d / .20) ** 2)[:, None]; out = G.copy()
# the depth: near the pegs what it had, by half; under them only its broadest swell
y = D[..., 1]; broad = blur(y, .34, .40); y1 = broad * .55 + (y - broad) * .42 * W
y1 += .010 * np.sin(1.55 * x[None] + .6) * np.sin(np.pi * np.clip(d / SH, 0, 1))[:, None] + .005 * np.sin(2.9 * x[None] - 1.1 + .5 * d[:, None]) * np.clip(d / SH, 0, 1)[:, None]
# along and down: the scallops of the hem stay, and die away under it
for c in (0, 2): b = blur(D[..., c], .22, .30); D[..., c] = b + (D[..., c] - b) * np.exp(-(d / .26) ** 2)[:, None]
out[..., 0] = flat[..., 0] + D[..., 0]; out[..., 2] = flat[..., 2] + D[..., 2]; out[..., 1] = y1
np.save(sys.argv[2], out); print('depth %.3f to %.3f; under the first half metre %.3f to %.3f; steepest there %.3f' % (y1.min(), y1.max(), y1[40:].min(), y1[40:].max(), np.abs(np.diff(y1[40:], axis=1)).max() / dx))

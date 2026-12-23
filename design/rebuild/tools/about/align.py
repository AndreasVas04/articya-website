# Brings a generated picture onto the layout it was made from: a homography, then a smooth field of small shifts, measured where things have edges.
#   python align.py <picture> <out.png> <ref/set-day.jpg> <obj.png: the things cut out, 960 px wide>
import cv2, numpy as np, sys
src, out, REF, OBJ = sys.argv[1:5]; W, H = 3840, 2160
ref = cv2.imread(REF); R3 = cv2.resize(ref, (1920, 1080), interpolation=cv2.INTER_AREA)
a = cv2.imread(src, cv2.IMREAD_UNCHANGED); a = cv2.resize(a, (W, H), interpolation=cv2.INTER_CUBIC) if a.shape[:2] != (H, W) else a
def flat(i): return i[..., :3] if i.shape[2] == 3 else (i[..., :3] * (i[..., 3:].astype(np.float32) / 255) + 205 * (1 - i[..., 3:].astype(np.float32) / 255)).astype(np.uint8)
def lum(i): return cv2.cvtColor(i, cv2.COLOR_BGR2GRAY).astype(np.float32)
s = cv2.resize(flat(a), (1920, 1080), interpolation=cv2.INTER_AREA); R, I = cv2.GaussianBlur(lum(R3), (0, 0), 1.2), cv2.GaussianBlur(lum(s), (0, 0), 1.2)
obj = cv2.imread(OBJ, cv2.IMREAD_UNCHANGED)[..., 3]; obj = cv2.resize((obj / 257).astype(np.uint8), (1920, 1080)); near = cv2.dilate(obj, np.ones((9, 9), np.uint8))
cc, M = cv2.findTransformECC(R, I, np.eye(3, 3, dtype=np.float32), cv2.MOTION_HOMOGRAPHY, (3, 300, 1e-7), near, 5)
yy, xx = np.mgrid[0:1080, 0:1920].astype(np.float32); den = M[2, 0] * xx + M[2, 1] * yy + M[2, 2]; mx, my = (M[0, 0] * xx + M[0, 1] * yy + M[0, 2]) / den, (M[1, 0] * xx + M[1, 1] * yy + M[1, 2]) / den
grad = lambda i: cv2.magnitude(cv2.Sobel(i, cv2.CV_32F, 1, 0), cv2.Sobel(i, cv2.CV_32F, 0, 1)); g8 = lambda i: np.clip(i * .9, 0, 255).astype(np.uint8)
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setUseSpatialPropagation(True)
for it, sig in enumerate((70, 40, 26)):
    w = cv2.remap(I, mx, my, cv2.INTER_LINEAR); f = dis.calc(g8(grad(R)), g8(grad(w)), None); b = dis.calc(g8(grad(w)), g8(grad(R)), None); bx = cv2.remap(b[..., 0], xx + f[..., 0], yy + f[..., 1], cv2.INTER_LINEAR); by = cv2.remap(b[..., 1], xx + f[..., 0], yy + f[..., 1], cv2.INTER_LINEAR)
    ok = (np.hypot(f[..., 0] + bx, f[..., 1] + by) < .7) & (np.hypot(f[..., 0], f[..., 1]) < (7, 4, 2.5)[it]) & (grad(R) > 90) & (near > 0); k = ok.astype(np.float32); d = cv2.GaussianBlur(k, (0, 0), sig) + .002; fx, fy = cv2.GaussianBlur(f[..., 0] * k, (0, 0), sig) / d, cv2.GaussianBlur(f[..., 1] * k, (0, 0), sig) / d
    e = np.hypot(f[..., 0], f[..., 1])[ok]; print(src, 'pass', it, 'left at edges: median %.2f, 90%% %.2f px of 1920 (%d places); field up to %.2f' % (np.median(e), np.percentile(e, 90), ok.sum(), np.hypot(fx, fy).max()))
    mx, my = cv2.remap(mx, xx + fx, yy + fy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), cv2.remap(my, xx + fx, yy + fy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
MX, MY = cv2.resize(mx, (W, H), interpolation=cv2.INTER_CUBIC) * 2 + .5, cv2.resize(my, (W, H), interpolation=cv2.INTER_CUBIC) * 2 + .5
if a.shape[2] == 4: al = a[..., 3:].astype(np.float32) / 255; p = np.dstack([a[..., :3] * al, a[..., 3]]).astype(np.float32); o = cv2.remap(p, MX, MY, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE); A = np.clip(o[..., 3:], 0, 255); o = np.dstack([np.clip(o[..., :3] / np.maximum(A / 255, 1 / 255), 0, 255), A]).astype(np.uint8)
else: o = cv2.remap(a, MX, MY, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite(out, o, [16, 1])

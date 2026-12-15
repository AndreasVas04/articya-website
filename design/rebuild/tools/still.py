"""The evening as the film leaves it, for where there is no film (no WebGL, reduced motion): still.webp.

Laid from the files the page itself draws with, by the page's own rule (film.js, FS_SCENE at rest): the group's piece
over the room; the room whole across the group's reach from just over the tallest head down, its top corners rounded;
away from that out of focus and down to 0.40 of its light, beside the group within 0.06 of the photograph's height and
over it within 0.115. The picture starts where the room above the heads is down, and goes over to the page's dark
(--space) at its top and sides, so it has no frame; the photograph's own foot is its foot.

    python3 -I still.py <public/v2/evening> [width]
"""
import sys, os
import numpy as np, cv2
from PIL import Image

D = sys.argv[1]
OUT_W = int(sys.argv[2]) if len(sys.argv) > 2 else 1200
W, H = 3024, 4032
AR = W / H
FRONT = (.110, .392, .9235, 1.0)                 # film.js EVE.front
GROUP = (.1263, .90774)                          # EVE.left, EVE.right
WHOLE, MARGIN, CORNER, FOCUS, SIDE = .392, .012, .25, .08, .06
FALL = 1.8 * (.0774 - (.4053 - WHOLE))           # 1.8 x the room the title leaves (EVE.clear, EVE.heads)
SHADE = .40
SPACE = np.array([5, 8, 12], np.float32) / 255
TOP = WHOLE - FALL - .04                         # where the picture starts: the room over the heads is down by then

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rd = lambda n, f=cv2.IMREAD_COLOR: cv2.imread(os.path.join(D, n), f)

out_h = int(round((1 - TOP) * H * OUT_W / W))
v, u = np.mgrid[0:out_h, 0:OUT_W].astype(np.float32)
u = (u + .5) / OUT_W
v = TOP + (v + .5) / out_h * (1 - TOP)

# how far outside the whole part, in heights of the photograph (beside it counted FALL / SIDE times over)
kx = max(1., FALL / SIDE)
Px, Py = u * AR * kx, v
cx, cy = (GROUP[0] + GROUP[1]) * .5 * AR * kx, WHOLE + 5
bx, by = ((GROUP[1] - GROUP[0]) * .5 * AR + MARGIN) * kx, 5.
dx, dy = np.abs(Px - cx) - bx + CORNER, np.abs(Py - cy) - by + CORNER
s = np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - CORNER

frame = ss(0, .06, u) * ss(0, .06, 1 - u) * ss(0, .04, v)
k = (1 - ss(0, FOCUS, s)) * (1 - ss(.95, 1, v)) * frame
light = SHADE + (1 - SHADE) * (1 - ss(0, FALL, s))


def at(name):
    """the texture sampled where each pixel of the still falls, linear in light (squared), as the shader mixes it"""
    t = rd(name)[..., ::-1].astype(np.float32) / 255
    return cv2.remap(t, u * t.shape[1] - .5, v * t.shape[0] - .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) ** 2


a2, c2, h2 = at('room.webp'), at('room-blur.webp'), at('room-bokeh.webp')
b = (1 - k)[..., None]
room = np.sqrt((a2 * (1 - np.clip(b * 2, 0, 1)) + c2 * np.clip(b * 2, 0, 1)) * (1 - np.clip(b * 2 - 1, 0, 1)) + h2 * np.clip(b * 2 - 1, 0, 1))
room *= light[..., None]

# the group's piece brought down to the still's size with its colour and alpha together (premultiplied), then laid on
f = rd('front-d.webp', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
pm = np.concatenate([f[..., 2::-1] * f[..., 3:4], f[..., 3:4]], -1)
x0, x1 = FRONT[0] * OUT_W, FRONT[2] * OUT_W
y0, y1 = (FRONT[1] - TOP) / (1 - TOP) * out_h, out_h
pm = cv2.resize(pm, (int(round(x1 - x0)), int(round(y1 - y0))), interpolation=cv2.INTER_AREA)
lay = np.zeros((out_h, OUT_W, 4), np.float32)
X0, Y0 = int(round(x0)), int(round(y0))
lay[Y0:Y0 + pm.shape[0], X0:X0 + pm.shape[1]] = pm[:out_h - Y0, :OUT_W - X0]
A = lay[..., 3:4]
lit = lay[..., :3] + room * (1 - A)

# no frame on the page's dark: its top and sides go over to --space, the sides over all the photograph has past the
# whole part (0.11 of its width at the left, 0.076 at the right), where the room is down already
edge = (ss(0, .10, u) * ss(0, .07, 1 - u) * ss(TOP, TOP + .05, v))[..., None]
still = np.clip(lit * edge + SPACE * (1 - edge), 0, 1)
Image.fromarray((still * 255 + .5).astype(np.uint8)).save(os.path.join(D, 'still.webp'), 'WEBP', quality=80, method=6)
print('still.webp', still.shape[1], 'x', still.shape[0], 'from', round(TOP, 4), 'of the height;',
      round(os.path.getsize(os.path.join(D, 'still.webp')) / 1024), 'KB; aspect', round(still.shape[0] / still.shape[1], 4))

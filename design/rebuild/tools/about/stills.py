# The five stops of the evening as still pictures, for who has no script, no WebGL 2 or asks for less motion: python stills.py <raw> <out>.
# <raw> holds what the page itself draws at each stop with its words, bar and footer hidden (about/?still=0..4): raw-<stop>-d.png, 1695 x 992 css px
# at 1.3, and raw-<stop>-m.png, 393 x 800 at 3. Their heads and feet go clear, into the ground about.css gives each section: one goes over
# into the next with no line between. Prints the colours of that ground.
import os, sys, cv2, numpy as np
from PIL import Image
RAW, OUT = sys.argv[1:3]
for k in 'dm':
    for i in range(5):
        a = cv2.imread(f'{RAW}/raw-{i}-{k}.png'); h, w = a.shape[:2]; y = np.arange(h) / h
        up = np.clip(y / .10, 0, 1); dn = np.clip((1 - y) / (.09 if k == 'd' else .055), 0, 1); al = (up * up * (3 - 2 * up)) * (dn * dn * (3 - 2 * dn) if i < 4 else 1)
        if i == 4: al = up * up * (3 - 2 * up)
        im = np.dstack([a[..., ::-1], np.repeat((al * 255)[:, None], w, 1).round().astype(np.uint8)])
        p = f'{OUT}/still-{i}-{k}.webp'; Image.fromarray(im.astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=60, alpha_quality=90, method=6)
        c = lambda s: '#%02X%02X%02X' % tuple(int(v) for v in a[s].reshape(-1, 3).mean(0)[::-1])
        print(os.path.basename(p), (w, h), os.path.getsize(p) // 1024, 'KB', 'top', c(np.s_[:max(2, h // 40)]), 'foot', c(np.s_[-h // 40:]))

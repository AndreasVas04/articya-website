# Makes the film's cloud plates: crops the empty margin off each, writes WebP with alpha at two widths, and prints
# the rows the film reads (where the cloud starts, where it is solid).
#
# The sources are Nano Banana 3 images made in Weave with a transparent background, 12 Dec 2026 (runs
# daf58eaa… bank, 540c0b93… sea, 724921ac… deck, d95f55ec… wisps). They are atmosphere only: no person, place or
# activity in the photographs is generated or changed. Keep the sources outside the repo.
#
#   python3 -I design/rebuild/tools/clouds.py <dir with bank.png sea.png deck.png wisps.png> public/v2/clouds
import sys, os, cv2, numpy as np

SRC, DST = sys.argv[1], sys.argv[2]
os.makedirs(DST, exist_ok=True)

# name: (source file, crop top as a share of the height, widths desktop/phone, WebP quality)
PLATES = {
    'bank':  ('near-bank.png', None, (3072, 1536), 80),
    'sea':   ('valley-sea.png', None, (3072, 1536), 80),
    'deck':  ('deck.png', 0.0, (2048,), 78),          # seen from very close: one size, whole
    'wisps': ('wisps.png', 0.0, (1600, 960), 76),
}

for name, (src, top, widths, q) in PLATES.items():
    im = cv2.imread(os.path.join(SRC, src), cv2.IMREAD_UNCHANGED)
    assert im is not None and im.shape[2] == 4, src
    a = im[..., 3].astype(np.float32) / 255
    if top is None:                       # the banks: drop the empty sky above the highest crest, keep 2% of air
        rows = np.where(a.max(axis=1) > .02)[0]
        top = max(0, rows[0] / im.shape[0] - .02)
    y0 = int(round(top * im.shape[0]))
    im = im[y0:]
    a = im[..., 3].astype(np.float32) / 255
    h = im.shape[0]
    mean = a.mean(axis=1)
    crest = float(np.argmax(mean > .03)) / h          # the first row with any cloud worth seeing
    solid = np.where(mean < .985)[0]
    body = float(solid[-1] + 1) / h if len(solid) else 0.0   # below this row every row is solid cloud
    for w, suffix in zip(widths, ('', '-m')):
        hh = int(round(h * w / im.shape[1]))
        out = cv2.resize(im, (w, hh), interpolation=cv2.INTER_AREA)
        path = os.path.join(DST, f'{name}{suffix}.webp')
        cv2.imwrite(path, out, [cv2.IMWRITE_WEBP_QUALITY, q])
        print(f'{name}{suffix}: {w}x{hh} {os.path.getsize(path) // 1024} KB')
    print(f'  {name}: aspect {im.shape[1] / h:.4f}  crest {crest:.3f}  body {body:.3f}')

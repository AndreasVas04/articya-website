# Takes the sea floor out of the Earth's day maps. NASA's world.topo.bathy map shades the seabed, so from orbit the
# Black Sea shelf reads as a ridge and streaks run off Turkey. Here the sea becomes water again: every ocean pixel is
# replaced by a smooth field of the ocean's own colours (normalised convolution over ocean pixels only, ~25 km), which
# keeps the broad deep/shallow tone and loses the relief. Ice shelves and sea ice stay as the picture has them. Land is Natural Earth's (via the world-atlas package,
# land-10m), rasterised 4x and averaged so the coast stays antialiased; no land pixel changes. Lakes count as land and
# are left as they are.
#
# Run it on fresh tiles from earth.py (it rewrites them in place):
#   python3 -I design/rebuild/tools/seas.py public/v2/earth <world-atlas dir>
import sys, os, json, cv2, numpy as np

# name: (lon0, lon1, lat top, lat bottom, supersampling, sigma of the ocean field in px, WebP quality)
MAPS = {
    'g-day':    (-180., 180., 90., -90., 4, 1.8, 88),
    'eu-day':   (-30., 60., 75., 20., 2, 10.5, 90),
    'eu-day-m': (-30., 60., 75., 20., 4, 5.25, 90),
}


def land_rings(atlas):
    topo = json.load(open(os.path.join(atlas, 'land-10m.json')))
    (sx, sy), (tx, ty) = topo['transform']['scale'], topo['transform']['translate']
    arcs = []
    for a in topo['arcs']:
        q = np.cumsum(np.array(a, np.float64), axis=0)
        arcs.append(np.stack([q[:, 0] * sx + tx, q[:, 1] * sy + ty], axis=1))

    def ring(idx):
        pts = []
        for k, i in enumerate(idx):
            seg = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts.append(seg if k == 0 else seg[1:])       # arcs share their end points
        return np.concatenate(pts)

    polys = []
    for g in topo['objects']['land']['geometries']:
        if g['type'] == 'Polygon':
            polys.append([ring(r) for r in g['arcs']])
        elif g['type'] == 'MultiPolygon':
            polys.extend([[ring(r) for r in p] for p in g['arcs']])
    return polys


def land_mask(polys, w, h, lon0, lon1, lat0, lat1, k):
    """Antialiased land cover in 0..1 on a w x h equirectangular grid, from k x k supersampling."""
    W, H = w * k, h * k
    m = np.zeros((H, W), np.uint8)
    SH = 4                                                # fillPoly's sub-pixel bits
    full = (lon1 - lon0) >= 359.9
    for rings in polys:
        out = []
        for r in rings:
            lon, lat = r[:, 0].copy(), r[:, 1].copy()
            if full:                                      # one continuous ring across the antimeridian
                d = np.diff(lon)
                lon[1:] -= 360. * np.cumsum(np.round(d / 360.))
                if abs(lon[-1] - lon[0]) > 180.:          # it goes all the way round a pole (Antarctica): close it there
                    pole = -90. if lat.mean() < 0 else 90.
                    lon = np.concatenate([lon, [lon[-1], lon[0]]])
                    lat = np.concatenate([lat, [pole, pole]])
            out.append((lon, lat))
        shifts = (-360., 0., 360.) if full else (0.,)
        for s in shifts:
            pts = []
            for lon, lat in out:
                x = ((lon + s - lon0) / (lon1 - lon0) * W - .5) * (1 << SH)
                y = ((lat0 - lat) / (lat0 - lat1) * H - .5) * (1 << SH)
                pts.append(np.stack([x, y], axis=1).round().astype(np.int32))
            xs = np.concatenate([p[:, 0] for p in pts])
            if xs.max() < 0 or xs.min() > W * (1 << SH):
                continue
            cv2.fillPoly(m, pts, 255, lineType=cv2.LINE_8, shift=SH)   # one polygon at a time: its holes stay holes
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.


def desea(im, a, sigma, dark=False):
    """The sea of a BGR map made water again, given its land cover a (0..1) and the field's reach sigma in px.
    With dark, near-black pixels under Natural Earth's ocean are water too: at 500 m the seabed's shaded relief is
    black in the deepest troughs, not blue (south of Larnaca, off Antalya)."""
    # Only what the picture itself shows as water is touched: Natural Earth says ocean AND the pixel is dark and blue.
    # Ice shelves and sea ice (white, which Natural Earth counts as sea) and any coast drawn a pixel apart in the two
    # sources keep the picture's own colour. The field is built from pixels that are surely sea, so it can never pull
    # land or ice colour out over the water.
    f = im.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    sm = lambda e0, e1, x: np.clip((x - e0) / (e1 - e0), 0, 1) ** 2 * (3 - 2 * np.clip((x - e0) / (e1 - e0), 0, 1))
    blue = sm(2., 10., b - np.maximum(r, g)) * (1. - sm(150., 200., np.maximum(np.maximum(r, g), b)))
    water = np.maximum(blue, 1. - sm(45., 90., np.maximum(np.maximum(r, g), b))) if dark else blue
    sure = ((a < .02) & (blue > .95)).astype(np.float32)   # the field only from blue sea, never from the black
    sure = cv2.erode(sure, np.ones((3, 3), np.uint8))
    den = cv2.GaussianBlur(sure, (0, 0), sigma, borderType=cv2.BORDER_REFLECT)
    num = cv2.GaussianBlur(f * sure[..., None], (0, 0), sigma, borderType=cv2.BORDER_REFLECT)
    # where no sure sea is near enough (narrow straits, the far corners), widen the reach until there is
    for grow in (3., 9.):
        thin = den < 1e-3
        if not thin.any():
            break
        den2 = cv2.GaussianBlur(sure, (0, 0), sigma * grow, borderType=cv2.BORDER_REFLECT)
        num2 = cv2.GaussianBlur(f * sure[..., None], (0, 0), sigma * grow, borderType=cv2.BORDER_REFLECT)
        den = np.where(thin, den2, den)
        num = np.where(thin[..., None], num2, num)
    sea = num / np.maximum(den, 1e-6)[..., None]
    sea = np.where((den < 1e-6)[..., None], f, sea)       # nothing to go on: leave the picture
    wgt = ((1. - a) * water)[..., None]
    out = f * (1. - wgt) + sea * wgt
    out = np.clip(out + .5, 0, 255).astype(np.uint8)
    return out


if __name__ == '__main__':
    EARTH, ATLAS = sys.argv[1], sys.argv[2]
    polys = land_rings(ATLAS)
    for name, (lon0, lon1, lat0, lat1, k, sigma, q) in MAPS.items():
        path = os.path.join(EARTH, f'{name}.webp')
        im = cv2.imread(path, cv2.IMREAD_COLOR)
        h, w = im.shape[:2]
        a = land_mask(polys, w, h, lon0, lon1, lat0, lat1, k)
        out = desea(im, a, sigma)
        before = os.path.getsize(path)
        cv2.imwrite(path, out, [cv2.IMWRITE_WEBP_QUALITY, q])
        print(f'{name}: {w}x{h}, land {a.mean():.3f}, {before // 1024} KB -> {os.path.getsize(path) // 1024} KB')

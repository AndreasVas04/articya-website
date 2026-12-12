#!/usr/bin/env python3
"""When each piece of Europe turns gold, for the What-we-do act.

The routes leave Cyprus one after another, nearest first. When a route lands, the light spreads
from that capital across its country. This tool bakes the whole schedule into one grey map, so the
shader needs no list of countries: for the ground under a pixel it reads the moment of the routes'
beat at which that ground turns gold, and compares it with where the beat is.

  v 0..254   the moment t, in route-progress units q (0..1 over the beat): v = round(254 (t + .1) / 1.2)
  v 255      never: the sea, and every country the routes do not reach

The schedule, which the act's script flies by (change it here and there together):
  the 20 destinations sorted by their angle from HOME, nearest first; N = 20, DUR = .30, SPREAD = .12
  route i departs at  start_i = i / (N - 1) * (1 - DUR - SPREAD)  and lands at  land_i = start_i + DUR
  a pixel of country i turns gold at  land_i + SPREAD * (d / dmax_i) ** .8,  d its distance from the capital
  the whole island of Cyprus goes first:  -.08 + .05 * (d / dmax) ** .8,  d from Nicosia
so the last country is gold at exactly q = 1.

Countries are Natural Earth's (public domain) through the world-atlas package's TopoJSON (ISC),
the 50m set. The island of Cyprus is taken by its geometry, every part of it, whatever each part
is called. The map covers the tile eu-day.webp covers, lon -30..60 by lat 75..20, at 1024 x 512,
and is written lossless: lossy ringing at a coast would leak gold into the sea.

  python3 -I design/rebuild/tools/countries.py <world-atlas dir> public/v2/earth/arrive.webp [preview.png [eu-day.webp]]
"""
import sys, json, cv2, numpy as np

SRC, DST = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
GROUND = sys.argv[4] if len(sys.argv) > 4 else None

W, H = 1024, 512
LON0, LON1, LAT0, LAT1 = -30., 60., 20., 75.

HOME = (35.13, 33.43)
NICOSIA = (35.17, 33.36)
ISLAND = (34.4, 35.8, 32.2, 34.7)            # lat0, lat1, lon0, lon1: the box the island lies in
PLACES = [                                   # the capital each country is reached at; ids are ISO 3166 numeric
    ('Portugal', '620', 38.7223, -9.1393), ('Spain', '724', 40.4168, -3.7038), ('Italy', '380', 41.9028, 12.4964),
    ('Greece', '300', 37.9838, 23.7275), ('Germany', '276', 52.52, 13.405), ('Poland', '616', 52.2297, 21.0122),
    ('Romania', '642', 44.4268, 26.1025), ('Bulgaria', '100', 42.6977, 23.3219), ('Hungary', '348', 47.4979, 19.0402),
    ('Czechia', '203', 50.0755, 14.4378), ('Slovakia', '703', 48.1486, 17.1077), ('Slovenia', '705', 46.0569, 14.5058),
    ('Croatia', '191', 45.815, 15.9819), ('Austria', '040', 48.2082, 16.3738), ('Netherlands', '528', 52.3676, 4.9041),
    ('Belgium', '056', 50.8503, 4.3517), ('France', '250', 48.8566, 2.3522), ('Lithuania', '440', 54.6872, 25.2797),
    ('Latvia', '428', 56.9496, 24.1052), ('Estonia', '233', 59.437, 24.7536),
]
N, DUR, SPREAD = len(PLACES), .30, .12


def unit(lat, lon):
    la, lo = np.radians(lat), np.radians(lon)
    return np.stack(np.broadcast_arrays(np.cos(la) * np.sin(lo), np.sin(la), np.cos(la) * np.cos(lo)), -1)


def angle(a, b):
    return np.arccos(np.clip((a * b).sum(-1), -1., 1.))


def features(path):
    """Every geometry of the TopoJSON as (id, name, polygons); a polygon is [outer ring, holes...] in lon/lat."""
    t = json.load(open(path))
    (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']
    arcs = []
    for a in t['arcs']:                                       # quantized and delta-encoded
        q = np.cumsum(np.asarray(a, np.float64), axis=0)
        arcs.append(np.stack([q[:, 0] * sx + tx, q[:, 1] * sy + ty], -1))

    def ring(ids):
        parts = [arcs[i] if i >= 0 else arcs[~i][::-1] for i in ids]
        return np.concatenate([parts[0]] + [p[1:] for p in parts[1:]])   # each arc starts where the last ended

    out = []
    for g in t['objects']['countries']['geometries']:
        polys = [g['arcs']] if g['type'] == 'Polygon' else g['arcs'] if g['type'] == 'MultiPolygon' else []
        out.append((g.get('id'), g['properties'].get('name'), [[ring(r) for r in p] for p in polys]))
    return out


def to_px(r):                                                 # pixel centres at integers, 1/16 px precision
    x = (r[:, 0] - LON0) / (LON1 - LON0) * W - .5
    y = (LAT1 - r[:, 1]) / (LAT1 - LAT0) * H - .5
    return np.round(np.stack([x, y], -1) * 16).astype(np.int32)


def fill(polys):
    m = np.zeros((H, W), np.uint8)
    for p in polys:                                           # outer ring and its holes together: even-odd
        one = np.zeros((H, W), np.uint8)
        cv2.fillPoly(one, [to_px(r) for r in p], 1, lineType=cv2.LINE_8, shift=4)
        m |= one
    return m.astype(bool)


feats = features(f'{SRC}/countries-50m.json')
byid = {f[0]: f for f in feats if f[0]}
lon = LON0 + (np.arange(W) + .5) * (LON1 - LON0) / W
lat = LAT1 - (np.arange(H) + .5) * (LAT1 - LAT0) / H
P = unit(lat[:, None], lon[None, :])                          # the ground under each pixel centre

T = np.full((H, W), np.inf)                                   # when each pixel turns gold
owner = np.full((H, W), -1, np.int16)                         # which country it belongs to (for the preview)

# Destinations, nearest first: the same angle orbit.js sorts by.
home = unit(*HOME)
order = sorted(range(N), key=lambda k: float(angle(unit(PLACES[k][2], PLACES[k][3]), home)))
rows, counts = [], {}
for i, k in enumerate(order):
    name, cid, la, lo = PLACES[k]
    start = i / (N - 1) * (1 - DUR - SPREAD)
    land = start + DUR
    m = fill(byid[cid][2])
    counts[name] = int(m.sum())
    assert counts[name] > 0, name
    d = angle(P[m], unit(la, lo))
    t = land + SPREAD * (d / d.max()) ** .8
    sel = t < T[m]                                            # a pixel two borders both claim keeps the earlier moment
    Tm, Om = T[m], owner[m]
    Tm[sel], Om[sel] = t[sel], k
    T[m], owner[m] = Tm, Om
    rows.append((i, name, float(np.degrees(angle(unit(la, lo), home))), start, land))

# The island of Cyprus: every polygon whose outer ring lies inside the island's box, whatever it is called.
la0, la1, lo0, lo1 = ISLAND
island, parts = [], []
for fid, fname, polys in feats:
    for p in polys:
        o = p[0]
        if (o[:, 1] >= la0).all() and (o[:, 1] <= la1).all() and (o[:, 0] >= lo0).all() and (o[:, 0] <= lo1).all():
            island.append(p)
            parts.append(fname)
m = fill(island)
counts['Cyprus (island)'] = int(m.sum())
assert counts['Cyprus (island)'] > 0
d = angle(P[m], unit(*NICOSIA))
T[m] = -.08 + .05 * (d / d.max()) ** .8
owner[m] = N

v = np.full((H, W), 255, np.uint8)
lit = np.isfinite(T)
v[lit] = np.clip(np.round(254 * (T[lit] + .1) / 1.2), 0, 254).astype(np.uint8)
assert cv2.imwrite(DST, v, [cv2.IMWRITE_WEBP_QUALITY, 101])
back = cv2.imread(DST, cv2.IMREAD_UNCHANGED)
back = back if back.ndim == 2 else back[..., :3]
assert all(np.array_equal(back if back.ndim == 2 else back[..., c], v) for c in range(1 if back.ndim == 2 else 3)), 'not lossless'

print('order  country        angle   start   land')
for i, name, ang, start, land in rows:
    print(f'{i:5d}  {name:<13s} {ang:6.2f}  {start:.4f}  {land:.4f}')
print('island parts:', sorted(set(parts)))
print('pixels:', counts)
print('values: min', int(v[lit].min()), 'max', int(v[lit].max()), '| lit', int(lit.sum()), 'of', W * H)

if PREVIEW:
    img = np.full((H, W, 3), (22, 18, 14), np.uint8)
    if GROUND:                                                # the day map, faint, so the places can be checked
        g = cv2.resize(cv2.imread(GROUND, cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_AREA)
        img = cv2.addWeighted(img, .6, g, .4, 0)
    ramp = cv2.applyColorMap(v, cv2.COLORMAP_TURBO)
    img[lit] = ramp[lit]
    edge = np.zeros((H, W), bool)
    for ax in (0, 1):
        diff = owner != np.roll(owner, 1, ax)
        edge |= diff & ((owner >= 0) | (np.roll(owner, 1, ax) >= 0))
    img[edge] = (240, 240, 240)
    for name, cid, la, lo in PLACES + [('home', '', *HOME)]:
        x, y = (lo - LON0) / (LON1 - LON0) * W - .5, (LAT1 - la) / (LAT1 - LAT0) * H - .5
        cv2.circle(img, (int(round(x)), int(round(y))), 3 if name == 'home' else 2, (255, 255, 255) if name == 'home' else (0, 0, 0), -1, cv2.LINE_AA)
    cv2.imwrite(PREVIEW, img)

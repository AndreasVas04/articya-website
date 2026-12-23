#!/usr/bin/env python3
"""When each piece of Europe turns gold, for the What-we-do act.

The routes leave Cyprus one after another, nearest first. When a route lands, the light spreads
outward from that capital across the continent, and Europe turns gold as one region: no country is
singled out, none is left dark between its neighbours, and a place no route lands in (the Balkans,
Scandinavia, the islands of the north-west) lights from the nearest landings. The owner's words:
"ArtiCYa goes all over Europe". This tool bakes the whole schedule into one grey map, so the shader
needs no list: for the ground under a pixel it reads the moment of the routes' beat at which that
ground turns gold, and compares it with where the beat is.

  v 0..254   the moment t, in route-progress units q (0..1 over the beat): v = round(254 (t + .1) / 1.2)
  v 255      never: the sea, and every land outside the region below

The region: the EU-27, the EFTA four (Iceland, Liechtenstein, Norway, Switzerland), the United Kingdom
and the western Balkans (Albania, Bosnia and Herzegovina, Kosovo, Montenegro, North Macedonia, Serbia),
with the micro-states inside it (Andorra, Monaco, San Marino, Vatican) so it has no holes, and the small
territories Natural Earth draws apart inside it (Aland, the Faroe Islands, Gibraltar, Jersey, Guernsey,
the Isle of Man). Not lit: Turkey, Russia (Kaliningrad too), Belarus, Ukraine, Moldova, the Caucasus,
North Africa, the Middle East.

The schedule, which the act's script flies by (change it here and there together):
  the 20 route capitals sorted by their angle from HOME, nearest first; N = 20, DUR = .30, SPREAD = .12
  route i departs at  start_i = i / (N - 1) * (1 - DUR - SPREAD)  and lands at  land_i = start_i + DUR
  a pixel of the region turns gold at  min over i of  land_i + SPREAD * d_i / 450 km,
  d_i its great-circle distance from capital i, held to at most .985 so all of it is gold by the end:
  a steady wave, so each landing lights its own surroundings before the next takes over (Lisbon at its
  own landing, .88; Iceland last)
  the whole island of Cyprus goes first, on its own:  -.08 + .05 * (d / dmax) ** .8,  d from Nicosia

Countries are Natural Earth's (public domain) through the world-atlas package's TopoJSON (ISC): the
50m set, and the 10m set for what 50m lacks (Gibraltar). Features are chosen by name, because some
carry no id (Kosovo, N. Cyprus). The island of Cyprus is taken by its geometry, every part of it,
whatever each part is called. The map covers the tile eu-day.webp covers, lon -30..60 by lat 75..20,
at 1024 x 512, and is written lossless: lossy ringing at a coast would leak gold into the sea.

  python3 -I design/rebuild/tools/countries.py <world-atlas dir> public/v2/earth/arrive.webp [preview.png [eu-day.webp]]
"""
import sys, json, cv2, numpy as np

SRC, DST = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
GROUND = sys.argv[4] if len(sys.argv) > 4 else None

W, H = 1024, 512
LON0, LON1, LAT0, LAT1 = -30., 60., 20., 75.
EARTH_KM = 6371.0
REACH_KM = 450.0                # how far one landing's light reaches before the next takes over
POWER = 1.0                     # a steady wave: the light travels at one speed
LATEST = .985                                # nothing in the region turns later than this

HOME = (35.13, 33.43)
NICOSIA = (35.17, 33.36)
ISLAND = (34.4, 35.8, 32.2, 34.7)            # lat0, lat1, lon0, lon1: the box the island lies in
PLACES = [                                   # the capitals the routes land at
    ('Portugal', 38.7223, -9.1393), ('Spain', 40.4168, -3.7038), ('Italy', 41.9028, 12.4964),
    ('Greece', 37.9838, 23.7275), ('Germany', 52.52, 13.405), ('Poland', 52.2297, 21.0122),
    ('Romania', 44.4268, 26.1025), ('Bulgaria', 42.6977, 23.3219), ('Hungary', 47.4979, 19.0402),
    ('Czechia', 50.0755, 14.4378), ('Slovakia', 48.1486, 17.1077), ('Slovenia', 46.0569, 14.5058),
    ('Croatia', 45.815, 15.9819), ('Austria', 48.2082, 16.3738), ('Netherlands', 52.3676, 4.9041),
    ('Belgium', 50.8503, 4.3517), ('France', 48.8566, 2.3522), ('Lithuania', 54.6872, 25.2797),
    ('Latvia', 56.9496, 24.1052), ('Estonia', 59.437, 24.7536),
]
N, DUR, SPREAD = len(PLACES), .30, .12

# The region, by Natural Earth's names. Cyprus is not here: the island goes first, on its own schedule.
EU27 = ['Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France',
        'Germany', 'Greece', 'Hungary', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta',
        'Netherlands', 'Poland', 'Portugal', 'Romania', 'Slovakia', 'Slovenia', 'Spain', 'Sweden']
EFTA = ['Iceland', 'Liechtenstein', 'Norway', 'Switzerland']
OTHERS = ['United Kingdom']
BALKANS = ['Albania', 'Bosnia and Herz.', 'Kosovo', 'Montenegro', 'Macedonia', 'Serbia']
MICRO = ['Andorra', 'Monaco', 'San Marino', 'Vatican']
TERRITORIES = ['Åland', 'Faeroe Is.', 'Gibraltar', 'Jersey', 'Guernsey', 'Isle of Man']
REGION = EU27 + EFTA + OTHERS + BALKANS + MICRO + TERRITORIES

POINTS = [                                   # places the report reads the moment at
    ('Belgrade', 44.7866, 20.4489), ('Sarajevo', 43.8563, 18.4131), ('Tirana', 41.3275, 19.8187),
    ('London', 51.5074, -0.1278), ('Dublin', 53.3498, -6.2603), ('Oslo', 59.9139, 10.7522),
    ('Stockholm', 59.3293, 18.0686), ('Helsinki', 60.1699, 24.9384), ('Reykjavik', 64.1466, -21.9426),
    ('Lisbon', 38.7223, -9.1393),
]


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


def pixel(la, lo):
    x = int(np.clip(np.floor((lo - LON0) / (LON1 - LON0) * W), 0, W - 1))
    y = int(np.clip(np.floor((LAT1 - la) / (LAT1 - LAT0) * H), 0, H - 1))
    return y, x


f50 = features(f'{SRC}/countries-50m.json')
f10 = features(f'{SRC}/countries-10m.json')
lon = LON0 + (np.arange(W) + .5) * (LON1 - LON0) / W
lat = LAT1 - (np.arange(H) + .5) * (LAT1 - LAT0) / H
P = unit(lat[:, None], lon[None, :])                          # the ground under each pixel centre

# The region as one mask: every polygon of every feature in it, from 50m, or from 10m where 50m lacks it.
used, missing = [], []
region = np.zeros((H, W), bool)
for name in REGION:
    hit, src = [f for f in f50 if f[1] == name], '50m'
    if not hit:
        hit, src = [f for f in f10 if f[1] == name], '10m'
    if not hit:
        missing.append(name)
        continue
    for fid, fname, polys in hit:
        m = fill(polys)
        used.append((fname, fid, src, int(m.sum())))
        region |= m

# Destinations, nearest first: the same angle orbit.js sorts by.
home = unit(*HOME)
order = sorted(range(N), key=lambda k: float(angle(unit(PLACES[k][1], PLACES[k][2]), home)))
T = np.full((H, W), np.inf)                                   # when each pixel turns gold
rows = []
Pr = P[region]
best = np.full(len(Pr), np.inf)
for i, k in enumerate(order):
    name, la, lo = PLACES[k]
    start = i / (N - 1) * (1 - DUR - SPREAD)
    land = start + DUR
    d_km = angle(Pr, unit(la, lo)) * EARTH_KM
    best = np.minimum(best, land + SPREAD * (d_km / REACH_KM) ** POWER)
    rows.append((i, name, float(np.degrees(angle(unit(la, lo), home))), start, land))
T[region] = np.minimum(best, LATEST)

# The island of Cyprus: every polygon whose outer ring lies inside the island's box, whatever it is called.
la0, la1, lo0, lo1 = ISLAND
island, parts = [], []
for fid, fname, polys in f50:
    for p in polys:
        o = p[0]
        if (o[:, 1] >= la0).all() and (o[:, 1] <= la1).all() and (o[:, 0] >= lo0).all() and (o[:, 0] <= lo1).all():
            island.append(p)
            parts.append(fname)
cy = fill(island)
assert cy.sum() > 0 and not (cy & region).any()
d = angle(P[cy], unit(*NICOSIA))
T[cy] = -.08 + .05 * (d / d.max()) ** .8

v = np.full((H, W), 255, np.uint8)
lit = np.isfinite(T)
v[lit] = np.clip(np.round(254 * (T[lit] + .1) / 1.2), 0, 254).astype(np.uint8)
# Red: the moment, carried on into the sea and over the borders from the nearest land that has one, so that between two pixels there is
# never a moment that is nobody's (read halfway between a shore and the sea it lit a dotted line round every island). Green: what turns.
near = cv2.distanceTransformWithLabels((~lit).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]
of = np.zeros(near.max() + 1, np.uint8); of[near[lit]] = v[lit]; far = of[near]
back = np.dstack([np.zeros_like(v), np.where(lit, 255, 0).astype(np.uint8), far])
assert np.array_equal(far[lit], v[lit]) and cv2.imwrite(DST, back, [cv2.IMWRITE_WEBP_QUALITY, 101]) and np.array_equal(cv2.imread(DST), back), 'not lossless'
back = v

print('order  capital        angle   start   land')
for i, name, ang, start, land in rows:
    print(f'{i:5d}  {name:<13s} {ang:6.2f}  {start:.4f}  {land:.4f}')
print('region features (name, id, set, px):')
for u in used:
    print('  ', u)
print('missing:', missing or 'none')
print('island parts:', sorted(set(parts)))
tr = T[region]
print(f'pixels: region {int(region.sum())}, island {int(cy.sum())} | t over the region: min {tr.min():.4f} max {tr.max():.4f}')
print('values: min', int(v[lit].min()), 'max', int(v[lit].max()), '| lit', int(lit.sum()), 'of', W * H)
for name, la, lo in POINTS:
    y, x = pixel(la, lo)
    tv = (back[y, x] if back.ndim == 2 else back[y, x, 0])
    print(f'  {name:<10s} t = {T[y, x]:.4f}  (v {int(tv)} -> {int(tv) / 254 * 1.2 - .1:.4f})' if np.isfinite(T[y, x]) else f'  {name:<10s} not lit')

if PREVIEW:
    img = np.full((H, W, 3), (22, 18, 14), np.uint8)
    if GROUND:                                                # the day map, faint, so the places can be checked
        g = cv2.resize(cv2.imread(GROUND, cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_AREA)
        img = cv2.addWeighted(img, .6, g, .4, 0)
    ramp = cv2.applyColorMap(v, cv2.COLORMAP_TURBO)
    img[lit] = ramp[lit]
    edge = np.zeros((H, W), bool)
    for ax in (0, 1):
        edge |= lit != np.roll(lit, 1, ax)
    img[edge] = (240, 240, 240)
    for name, la, lo in PLACES + [('home', *HOME)]:
        x, y = (lo - LON0) / (LON1 - LON0) * W - .5, (LAT1 - la) / (LAT1 - LAT0) * H - .5
        cv2.circle(img, (int(round(x)), int(round(y))), 3 if name == 'home' else 2, (255, 255, 255) if name == 'home' else (0, 0, 0), -1, cv2.LINE_AA)
    cv2.imwrite(PREVIEW, img)

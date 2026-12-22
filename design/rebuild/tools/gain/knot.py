# The twine tied to the plane: it runs up to the keel and through a hole in it, comes back behind and is hitched round
# itself, its end let go. python knot.py -- out.png <px a mm> <samples>  (needs bpy)
import bpy, numpy as np, sys, math, os
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
out, PXMM, SPP = sys.argv[-3], float(sys.argv[-2]), int(sys.argv[-1]); rng = np.random.default_rng(11)
s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def spline(P, n):                                         # Catmull-Rom through points, even steps
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [P[-1:]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; u = np.arange(0, l[-1], n); return np.stack([np.interp(u, l, o[:, k]) for k in range(3)], 1)
curves = []; rads = []; cols = []
def twine(P, step=.22, R=.80, r=.73, NF=110, fray=0., pit=9.6, sc=1.):
    C = spline(P, step); N = len(C); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    U = np.zeros_like(C); u = np.cross(T[0], [0, 0, 1.]); u = u / np.linalg.norm(u) if np.linalg.norm(u) > .1 else np.array([0, 1., 0])
    for i in range(N): u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); U[i] = u
    Vv = np.cross(T, U); L = np.arange(N) * step; k = np.arange(1, 40)
    def wob(n, amp, fr=6.): f = rng.uniform(.15, fr, (n, 14)) / 10; p = rng.uniform(0, 6.28, (n, 14)); return amp * np.sin(L[None, None] * f[..., None] * 6.28 + p[..., None]).sum(1) / 2.6
    wA = wob(3, .10, 3)
    for ply in range(3):
        th = 2 * np.pi * L / pit + ply * 2 * np.pi / 3 + wA[ply]; cy, cz = R * np.cos(th), R * np.sin(th)
        rr = r * np.sqrt(rng.uniform(.02, 1, NF)); ph = rng.uniform(0, 6.28, NF); d1, d2, wr = wob(NF, .075), wob(NF, .075), wob(NF, .10)
        a = ph[:, None] - 2 * np.pi * L[None] / pit; q = np.clip(rr[:, None] * (1 + wr), 0, r * 1.12); y = cy + q * np.cos(a) + d1; z = cz + q * np.sin(a) + d2
        if fray: e = np.clip((L - (L[-1] - fray)) / fray, 0, 1) ** 1.6; y = y * (1 + 1.5 * e) + e * rng.normal(0, .55, (NF, 1)); z = z * (1 + 1.5 * e) + e * rng.normal(0, .55, (NF, 1))
        for i in range(NF):
            n = N if not fray else N - rng.integers(0, max(2, int(fray * .55 / step))); W = C[:n] + (U[:n] * y[i, :n, None] + Vv[:n] * z[i, :n, None]) * sc; curves.append(W); rads.append(np.full(n, rng.uniform(.034, .064) * sc)); cols.append(rng.uniform())
    for i in range(int(L[-1] * 3.4)):                    # loose ends
        j = rng.integers(2, N - 3); a = rng.uniform(0, 6.28); le = rng.gamma(2.2, .7) + .4; m = 12; t = np.linspace(0, 1, m); rise = rng.uniform(.12, .6) * min(le, 2.6); dr = rng.choice([-1, 1]); rad = 1.3 + rise * t ** 1.5; ang = a + dr * t * le * .35
        W = C[j] + T[j] * (dr * le * t * .8)[:, None] + U[j] * (rad * np.cos(ang))[:, None] + Vv[j] * (rad * np.sin(ang))[:, None]; curves.append(W); rads.append(np.linspace(.032, .012, m)); cols.append(rng.uniform())
# x along the line, y up, z towards us
main = [(-17, 0, 0), (-12, .05, 0), (-8, -.05, .1), (-4, .05, .15), (-.5, .15, .4), (3, .25, .9), (6.2, .15, .95), (8.3, 0, .35), (9.2, -.05, -1.2), (9.6, -.1, -3)]
hx = []; t0 = math.pi * 1.5                               # the hitch: up from behind, two turns to the left, and the end let go
for a in np.arange(0, 2 * 2 * math.pi * 1.02, math.pi / 6): x = .4 - 6.1 * a / (4 * math.pi); r = 2.75; hx.append((x, r * math.sin(a + math.pi), .15 - r * math.cos(a)))
hitch = [(2.6, .5, -2.7)] + hx + [(-6.6, -2.3, 2.0), (-6.4, -4.6, 1.7), (-7.4, -7.2, 1.2), (-9.2, -9.4, .9)]
twine(main); twine(hitch, fray=3.2)
cu = bpy.data.hair_curves.new('twine'); cu.add_curves([len(c) for c in curves]); P = np.concatenate(curves).astype(np.float32); P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
cu.points.foreach_set('position', P.ravel()); cu.points.foreach_set('radius', np.concatenate(rads).astype(np.float32)); at = cu.attributes.new('tone', 'FLOAT', 'CURVE'); at.data.foreach_set('value', np.array(cols, np.float32))
ob = bpy.data.objects.new('twine', cu); s.collection.objects.link(ob)
src = open(HERE + 'twine.py').read(); a = src.index("m = bpy.data.materials.new('jute')"); b = src.index("cu.materials.append(m)"); exec(src[a:b]); cu.materials.append(m)
# the keel it goes through: hides what is behind it, shows nothing itself
me = bpy.data.meshes.new('keel'); me.from_pydata([(1.6, .55, 14), (30, .55, 14), (30, .55, -14), (1.6, .55, -14)], [], [(0, 1, 2, 3)]); k = bpy.data.objects.new('keel', me); s.collection.objects.link(k); k.is_holdout = True
exec(open(HERE + 'light.py').read()); lightup(s)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; WW, HH = 28., 18.; co = bpy.data.objects.new('c', cam); co.location = (-3, -60, -2.4); co.rotation_euler = (math.pi / 2, 0, 0); s.collection.objects.link(co); s.camera = co; cam.ortho_scale = WW
s.render.resolution_x, s.render.resolution_y = int(WW * PXMM), int(HH * PXMM); s.cycles.samples = SPP; s.cycles.max_bounces = 6; s.render.filepath = out; print('curves', len(curves), len(P)); bpy.ops.render.render(write_still=True)

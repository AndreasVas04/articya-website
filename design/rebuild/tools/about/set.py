# The open-air cinema set, laid out in metres from the ground up; the camera stands on the grass before it, 1.54 m up.
#   python set.py -- <light> out.png <px wide> <samples> [x0 x1 z0 z1 (at the screen's plane, m)] [only=rig|plane|...]
import bpy, bmesh, numpy as np, math, mathutils, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import extras, projector
from parts import node_mat, put, GROUND as G0
Vec = mathutils.Vector; T = mathutils.Matrix
a = sys.argv[sys.argv.index('--') + 1:]; light, out, PX, SPP = a[0], a[1], int(a[2]), int(a[3]); nums = [float(v) for v in a[4:8]] if len(a) > 7 else [-6.0, 1.9, -1.05, 3.394]
x0, x1, z0, z1 = nums; s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
rng = np.random.default_rng(5)
PIC = dict(w=2.70, h=2.25, foot=.50); BORDER, HEM, GAP, R = .05, .055, .075, .044
top = PIC['foot'] + PIC['h']; HX = PIC['w'] / 2 + BORDER + HEM + GAP + R; ZT = top + BORDER + HEM + GAP + R; ZB = PIC['foot'] - BORDER - HEM - GAP - R
def up(z): return z + G0
# ── wood ──
wood, nt, b = node_mat('wood'); n, lk = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord'); mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (26, 26, 2.6); lk(tc.outputs['Object'], mp.inputs[0]); q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 3; q.inputs['Detail'].default_value = 8; lk(mp.outputs[0], q.inputs[0])
rp = n('ShaderNodeValToRGB'); lk(q.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position = .34; e[0].color = (.10, .066, .042, 1); e[1].position = .70; e[1].color = (.40, .29, .185, 1); lk(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .006; lk(q.outputs[0], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
def pole(p, q, r, seed, wob=.010, taper=.0):
    """A peeled chestnut pole from p to q, not quite straight, with a few knots."""
    g = np.random.default_rng(seed); p, q = Vec(p), Vec(q); L = (q - p).length; K, N = 220, 40; t = np.linspace(0, 1, K); w = lambda f: np.interp(t, np.linspace(0, 1, f), g.normal(0, 1, f)); bx, by = w(6) * wob, w(5) * wob * .8; rr = r * (1 + taper * (.5 - t)) * (1 + .03 * w(26)); kn = [(g.uniform(.05, .95) * L, g.uniform(0, 6.28)) for _ in range(6)]; V = []
    for i in range(K):
        for j in range(N): an = 2 * math.pi * j / N; q_ = rr[i] * (1 + .03 * math.sin(3 * an + seed) + sum(.22 * math.exp(-((t[i] * L - kz) / .028) ** 2 - ((math.atan2(math.sin(an - ka), math.cos(an - ka))) / .5) ** 2) for kz, ka in kn)); V.append((bx[i] + q_ * math.cos(an), by[i] + q_ * math.sin(an), t[i] * L))
    me = bpy.data.meshes.new('pole'); me.from_pydata(V, [], [(i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j) for i in range(K - 1) for j in range(N)] + [tuple(range((K - 1) * N, K * N)), tuple(range(N - 1, -1, -1))]); [setattr(f, 'use_smooth', len(f.vertices) == 4) for f in me.polygons]
    return put(s, me, 'pole', wood, T.Translation(p) @ (q - p).to_track_quat('Z', 'Y').to_matrix().to_4x4())
YP = .02
rig = [pole((-HX, YP, up(-.25)), (-HX + .012, YP, up(ZT + .27)), R * 1.04, 3, taper=.12), pole((HX, YP, up(-.25)), (HX - .015, YP, up(ZT + .25)), R * 1.04, 8, taper=.12),
       pole((-HX - .20, YP - R * 1.7, up(ZT + .006)), (HX + .19, YP - R * 1.7, up(ZT - .004)), R, 14, wob=.006), pole((HX + .17, YP - R * 1.7, up(ZB)), (-HX - .19, YP - R * 1.7, up(ZB + .008)), R, 21, wob=.006)]
# ── rope ──
hemp, nt, b = node_mat('hemp'); n, lk = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord'); wv = n('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 40; wv.bands_direction = 'DIAGONAL'; lk(tc.outputs['Object'], wv.inputs[0]); rp = n('ShaderNodeValToRGB'); lk(wv.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].color = (.30, .21, .115, 1); e[1].color = (.62, .49, .32, 1); lk(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9; bp = n('ShaderNodeBump'); bp.inputs['Distance'].default_value = .003; lk(wv.outputs[0], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
def rope(pts, r=.0055):
    cu = bpy.data.curves.new('rope', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; ob = bpy.data.objects.new('rope', cu); s.collection.objects.link(ob); cu.materials.append(hemp); rig.append(ob)
YB = YP - R * 1.7                                          # the beams lie on the front of the poles
def lash(cx, cz):
    """A square lashing: round both of them, crosswise, four turns, and two between."""
    for sx, sz in ((1, 1), (1, -1)):
        for k in range(4):
            o_ = (k - 1.5) * .0125; pts = []
            for t in np.linspace(0, 2 * math.pi, 40): r = R * 1.18; u = math.cos(t); v = math.sin(t); d = u * r * 1.50; pts.append((cx + (d * sx + o_) * .74, YB + .5 * (YP - YB) - v * (R * 1.9), up(cz) + (d * sz - o_ * sx * sz) * .74))
            rope(pts, .0062)
for cx in (-HX, HX):
    for cz in (ZT, ZB): lash(cx, cz)
# ── the canvas: white, its edge black, a white hem with brass eyes ──
def flat(name, w, h, z, y, mat):
    me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, y, up(z)), (w / 2, y, up(z)), (w / 2, y, up(z + h)), (-w / 2, y, up(z + h))], [], [(0, 1, 2, 3)]); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); me.materials.append(mat); rig.append(ob); return ob
white, nt, b = node_mat('white'); b.inputs['Base Color'].default_value = (.80, .79, .76, 1); b.inputs['Roughness'].default_value = .95
black, nt, b = node_mat('black'); b.inputs['Base Color'].default_value = (.012, .012, .014, 1); b.inputs['Roughness'].default_value = .9
shine, nt, b = node_mat('shine'); b.inputs['Base Color'].default_value = (.82, .82, .80, 1); b.inputs['Roughness'].default_value = .95
YC = YB + .012
flat('hem', PIC['w'] + 2 * (BORDER + HEM), PIC['h'] + 2 * (BORDER + HEM), PIC['foot'] - BORDER - HEM, YC, white); flat('border', PIC['w'] + 2 * BORDER, PIC['h'] + 2 * BORDER, PIC['foot'] - BORDER, YC - .0012, black); pic = flat('picture', PIC['w'], PIC['h'], PIC['foot'], YC - .0024, shine)
brass, nt, b = node_mat('brass'); b.inputs['Base Color'].default_value = (.70, .47, .17, 1); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .28
def eye(x, z):
    me = bpy.data.meshes.new('eye'); bm = bmesh.new(); N1, N2, r1, r2 = 24, 8, .0125, .0045
    vs = [[bm.verts.new(((r1 + r2 * math.cos(v)) * math.cos(u), r2 * math.sin(v) * .7, (r1 + r2 * math.cos(v)) * math.sin(u))) for v in np.linspace(0, 2 * math.pi, N2, endpoint=False)] for u in np.linspace(0, 2 * math.pi, N1, endpoint=False)]
    for i in range(N1):
        for j in range(N2): bm.faces.new((vs[i][j], vs[(i + 1) % N1][j], vs[(i + 1) % N1][(j + 1) % N2], vs[i][(j + 1) % N2]))
    bm.to_mesh(me); bm.free(); rig.append(put(s, me, 'eye', brass, T.Translation((x, YC - .003, up(z))), True))
CW, CH, CZ = PIC['w'] + 2 * BORDER + HEM, PIC['h'] + 2 * BORDER + HEM, PIC['foot'] - BORDER - HEM / 2     # the line of the eyes
def lace(P, out, along):
    """From eye to eye round what holds it. P: the eyes; out: which way the pole is; along: the way we go."""
    P, out, along = [Vec(p) for p in P], Vec(out), Vec(along); d = HEM / 2 + GAP + R; pts = []
    for i in range(len(P) - 1):
        A, B_ = P[i], P[i + 1]; f = Vec((0, -1, 0)); C = A + out * d + along * (B_ - A).length * .32; pts += [A + f * .010, A + out * (d - R * 1.5) * .6 + along * (B_ - A).length * .12 + f * .012]
        base = YB if abs(out.z) else YP
        for t in np.linspace(-.35 * math.pi, 1.35 * math.pi, 16): c = R * 1.13; m = Vec((0, 0, 0)) + out * (c * math.sin(t)) + f * (c * math.cos(t)) + along * (.020 * (t / math.pi)); cc = A + out * d + along * (B_ - A).length * .30; cc.y = base; pts.append(cc + m)
        pts += [B_ + out * (d - R * 1.6) * .55 - along * (B_ - A).length * .22 - f * .010, B_ - f * .006]
    # smoothed as a rope would lie
    P_ = np.array([tuple(p) for p in pts]); P_[1:-1] = (P_[:-2] + 2 * P_[1:-1] + P_[2:]) / 4; rope([tuple(p) for p in P_], .0045)
NX, NZ = 15, 12; X = np.linspace(-CW / 2 + .02, CW / 2 - .02, NX); Z = np.linspace(CZ + .02, CZ + CH - .02, NZ); y_ = YC - .003
for x in X: eye(x, CZ + CH); eye(x, CZ)
for z in Z[1:-1]: eye(-CW / 2, z); eye(CW / 2, z)
lace([(x, y_, up(CZ + CH)) for x in X], (0, 0, 1), (1, 0, 0)); lace([(x, y_, up(CZ)) for x in X[::-1]], (0, 0, -1), (-1, 0, 0))
lace([(-CW / 2, y_, up(z)) for z in Z], (-1, 0, 0), (0, 0, 1)); lace([(CW / 2, y_, up(z)) for z in Z[::-1]], (1, 0, 0), (0, 0, -1))
# ── the bulbs ──
WE, SAG = ZT + .215, .075
extras.lead = lambda x: up(WE) - SAG * (1 - (abs(x) / HX) ** 2)
glass, wires, opal, at = extras.bulbs(s, None, -HX, HX, YB - R - .02); rig += glass + wires
# ── the paper plane of home, come down in the grass ──
plane = extras.plane(s, T.Translation((.93, -.62, up(.060))) @ T.Rotation(math.radians(58), 4, 'Z') @ T.Rotation(math.radians(3), 4, 'X') @ T.Rotation(math.radians(17), 4, 'Y'))
# ── the projector on its crate, brought where it stands now ──
P, mats = projector.build(s); proj = [o for k in P.values() for o in k]; at0 = T.Translation(projector.AT) @ T.Rotation(-projector.TURN, 4, 'Z'); at1 = T.Translation((-2.06, -3.05, up(.60))) @ T.Rotation(-math.atan2(2.06, 3.05) * .90, 4, 'Z')
mv = at1 @ at0.inverted()
for o in proj: o.matrix_world = mv @ o.matrix_world
# ── the ground, and what grows at its edge ──
gm, nt, p = node_mat('ground'); n, lk = nt.nodes.new, nt.links.new; ns = n('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3; ns.inputs['Detail'].default_value = 9; tc = n('ShaderNodeTexCoord'); lk(tc.outputs['Object'], ns.inputs[0]); rp = n('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = .35; e[0].color = (.075, .085, .030, 1); e[1].position = .68; e[1].color = (.24, .20, .095, 1); lk(ns.outputs[0], rp.inputs[0]); lk(rp.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = 1
me = bpy.data.meshes.new('ground'); N = 60; V = [(x, y, G0 + .012 * math.sin(3 * x + y) + rng.normal(0, .004)) for y in np.linspace(-7.6, 1.3, N) for x in np.linspace(-10, 5, N)]; me.from_pydata(V, [], [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i) for j in range(N - 1) for i in range(N - 1)]); ground = bpy.data.objects.new('ground', me); s.collection.objects.link(ground); me.materials.append(gm)
def blades(name, count, where, h, w, cols, seed):
    g = np.random.default_rng(seed); V, F, C = [], [], []
    for k in range(count):
        x, y = where(g); H = h * g.uniform(.45, 1.15); an = g.uniform(0, 6.28); lean = g.uniform(.05, .55) * H; dx, dy = math.cos(an), math.sin(an); ww = w * g.uniform(.6, 1.3); base = len(V)
        for t in (0, .4, .75, 1): q = lean * t * t; wd = ww * (1 - t) ** .7; px, py, pz = x + dx * q, y + dy * q, G0 + H * t; V += [(px - dy * wd, py + dx * wd, pz), (px + dy * wd, py - dx * wd, pz)]
        F += [(base + 2 * i, base + 2 * i + 1, base + 2 * i + 3, base + 2 * i + 2) for i in range(3)]; C.append(g.random())
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); m, nt, p = node_mat(name); n, lk = nt.nodes.new, nt.links.new; oi = n('ShaderNodeTexCoord'); ns = n('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 9; lk(oi.outputs['Object'], ns.inputs[0]); rp = n('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = .36; e[0].color = (*cols[0], 1); e[1].position = .66; e[1].color = (*cols[1], 1); lk(ns.outputs[0], rp.inputs[0]); lk(rp.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .8; me.materials.append(m); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); return ob
grass = [blades('turf', 90000, lambda g: (g.uniform(-9, 3.4), -6.9 + 8.1 * g.random() ** .8), .055, .0022, ((.055, .085, .020), (.26, .22, .09)), 1), blades('edge', 9000, lambda g: (g.uniform(-9.5, 3.6), g.normal(1.02, .13)), .17, .0034, ((.045, .075, .020), (.30, .24, .10)), 2)]
# ── the camera ──
D, EYE = 8.0, 1.54; W = x1 - x0; ASP = (z1 - z0) / W
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'; cam.lens = 36 * D / W; co.location = (0, -D, up(EYE)); co.rotation_euler = (math.radians(90), 0, 0); cam.shift_x = (x0 + x1) / 2 / W; cam.shift_y = ((z0 + z1) / 2 - EYE) / W
R_ = s.render; R_.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = False; c.use_denoising = True; c.max_bounces = 6; R_.film_transparent = True; R_.filter_size = 1.2
s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; R_.resolution_x = PX; R_.resolution_y = round(PX * ASP); R_.image_settings.file_format = 'PNG'; R_.image_settings.color_mode = 'RGBA'; R_.image_settings.color_depth = '16'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
def lamp(kind, e, **k):
    l = bpy.data.lights.new(kind, kind); l.energy = e; o = bpy.data.objects.new(kind, l); s.collection.objects.link(o)
    for q, v in k.items(): setattr(l, q, v)
    return o
GREY = .55
if light in ('sky', 'left', 'right', 'bulbs', 'lamp', 'obj'):
    # one light at a time, on things that are all the same grey: what falls on them, for the page to colour. The ground without its grass.
    for o in grass: o.hide_render = True
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree
        for n_ in nt.nodes:
            if n_.type == 'BSDF_PRINCIPLED':
                i = n_.inputs['Base Color']; [nt.links.remove(k) for k in list(i.links)]; v = 0 if m.name.startswith('shine') else GREY; i.default_value = (v, v, v, 1)
                if m.name.startswith('opal'): n_.inputs['Emission Strength'].default_value = 0
            elif n_.type == 'BSDF_TRANSLUCENT': i = n_.inputs[0]; [nt.links.remove(k) for k in list(i.links)]; i.default_value = (GREY, GREY, GREY, 1)
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0
    if light == 'sky': bg.inputs[1].default_value = 1
    elif light in ('left', 'right'):
        o = lamp('AREA', 105, shape='RECTANGLE', size=1.35, size_y=2.25); o.location = (-.675 if light == 'left' else .675, YC - .16, up(PIC['foot'] + PIC['h'] / 2)); o.rotation_euler = (math.radians(-52), 0, 0); o.visible_camera = False
    elif light == 'bulbs':
        for b_ in at: q = lamp('POINT', 1.6, shadow_soft_size=.03, color=(1, 1, 1)); q.location = b_
        for g_ in glass: g_.visible_shadow = False
    elif light == 'lamp': e = mats['glow'].node_tree.nodes['Emission'].inputs; e[0].default_value = (1, 1, 1, 1); e[1].default_value = 14
    elif light == 'obj':
        ground.visible_camera = False; bg.inputs[1].default_value = 1; c.max_bounces = 0
        if len(a) > 8:
            keep = {'rig': rig, 'plane': plane, 'proj': proj}[a[8]]
            for o in rig + plane + proj: o.visible_camera = o in keep
elif light == 'day': bg.inputs[0].default_value = (.92, .96, 1, 1); bg.inputs[1].default_value = 1.05
else:
    bg.inputs[0].default_value = (.20, .28, .62, 1); bg.inputs[1].default_value = .035
    o = lamp('AREA', 210, shape='RECTANGLE', size=2.7, size_y=2.25); o.location = (0, YC - .05, up(PIC['foot'] + PIC['h'] / 2)); o.rotation_euler = (math.radians(-90), 0, 0); o.visible_camera = False
    em = bpy.data.materials['shine'].node_tree.nodes['Principled BSDF']; em.inputs['Emission Color'].default_value = (1, 1, 1, 1); em.inputs['Emission Strength'].default_value = .92; em.inputs['Base Color'].default_value = (0, 0, 0, 1)
    for b_ in at: q = lamp('POINT', 1.6, shadow_soft_size=.03, color=(1, .62, .30)); q.location = b_
    for g_ in glass: g_.visible_shadow = False
    og = bpy.data.materials['opal'].node_tree.nodes['Principled BSDF']; og.inputs['Emission Strength'].default_value = 3.2
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'])
R_.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('done', light, 'HX', HX, 'ZT', ZT, 'ZB', ZB)
if os.environ.get('NUMBERS'):                              # where the bulbs, the lens and the reels are in the picture, for about.js
    def flat(v): d = v.y + D; return np.array([v.x * D / d, EYE + (v.z - up(EYE)) * D / d])
    print('BULBS', [[round(float(q), 3) for q in flat(b_)] for b_ in at])
    print('LENS', [round(float(q), 3) for q in flat(at1 @ Vec(projector.LENS))])
    for n_, c0, r_ in projector.REELS:
        o = flat(at1 @ (c0 + Vec((.0101, 0, 0)))); ax = (flat(at1 @ (c0 + Vec((.0101, .1, 0)))) - o) * 10; az = (flat(at1 @ (c0 + Vec((.0101, 0, .1)))) - o) * 10; th = (flat(at1 @ (c0 + Vec((.1101, 0, 0)))) - o) * 10
        print('REEL', n_, r_, 'at', np.round(o, 4).tolist(), 'along', np.round(ax, 4).tolist(), 'up', np.round(az, 4).tolist(), 'through', np.round(th, 4).tolist())

# The projector: an old 16 mm one, hammered paint and steel, two reels on its arms, on a fruit crate with its film tins and its lead.
# A module: build(s, wood) puts it into a scene and returns what it is made of, by part.
import bpy, bmesh, numpy as np, math, mathutils, os
from chairs import node_mat, bar, put, beech
T = mathutils.Matrix; Vec = mathutils.Vector
AT, TURN = (-1.88, -3.80, -1.20), math.atan2(1.88, 3.80)      # where it stands (the top of its crate), and that it looks at the sheet
LENS = (0.0, .245, .150); REELS = []; SOLID = not os.environ.get('HOLES')

def paint():
    m, nt, p = node_mat('paint'); n, l = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord')
    v = n('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = 330; l(tc.outputs['Object'], v.inputs['Vector'])
    ns = n('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 9; ns.inputs['Detail'].default_value = 7; l(tc.outputs['Object'], ns.inputs[0]); r = n('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .32; e[0].color = (.050, .078, .066, 1); e[1].position = .72; e[1].color = (.105, .150, .128, 1); l(ns.outputs[0], r.inputs[0]); l(r.outputs[0], p.inputs['Base Color'])
    p.inputs['Metallic'].default_value = .35; p.inputs['Roughness'].default_value = .38; p.inputs['Coat Weight'].default_value = .35; p.inputs['Coat Roughness'].default_value = .22
    b = n('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .0008; l(v.outputs['Distance'], b.inputs['Height']); l(b.outputs[0], p.inputs['Normal']); return m
def steel(name='steel', c=(.62, .61, .58, 1), rough=.30):
    m, nt, p = node_mat(name); n, l = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord'); ns = n('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 24; ns.inputs['Detail'].default_value = 8; l(tc.outputs['Object'], ns.inputs[0])
    r = n('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough - .07; r.inputs['To Max'].default_value = rough + .16; l(ns.outputs[0], r.inputs[0]); l(r.outputs[0], p.inputs['Roughness']); p.inputs['Base Color'].default_value = c; p.inputs['Metallic'].default_value = 1; return m
def plain(name, c, rough=.5, metal=0): m, nt, p = node_mat(name); p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; return m
def film_mat():
    m, nt, p = node_mat('film'); n, l = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord'); sp = n('ShaderNodeSeparateXYZ'); l(tc.outputs['Object'], sp.inputs[0]); sq = [n('ShaderNodeMath') for _ in range(4)]
    for q, o in zip(sq[:2], ('Y', 'Z')): q.operation = 'POWER'; q.inputs[1].default_value = 2; l(sp.outputs[o], q.inputs[0])
    sq[2].operation = 'ADD'; l(sq[0].outputs[0], sq[2].inputs[0]); l(sq[1].outputs[0], sq[2].inputs[1]); sq[3].operation = 'SQRT'; l(sq[2].outputs[0], sq[3].inputs[0]); cm = n('ShaderNodeCombineXYZ'); l(sq[3].outputs[0], cm.inputs[0]); ns = n('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 900; ns.inputs['Detail'].default_value = 2; l(cm.outputs[0], ns.inputs[0])
    r = n('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .35; e[0].color = (.018, .012, .010, 1); e[1].position = .66; e[1].color = (.085, .052, .036, 1); l(ns.outputs[0], r.inputs[0]); l(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .30; p.inputs['Specular IOR Level'].default_value = .6; return m

def box(s, mat, M, size, bev=.004, seg=4, name='box'):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); ob.matrix_world = M; me.materials.append(mat)
    b = ob.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg
    for p in me.polygons: p.use_smooth = True
    w = ob.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False; return ob
def cyl(s, mat, M, r, h, axis='X', bev=.0015, n=64, r2=None, name='cyl'):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); me.materials.append(mat)
    R = {'X': T.Rotation(math.pi / 2, 4, 'Y'), 'Y': T.Rotation(-math.pi / 2, 4, 'X'), 'Z': T.Identity(4)}[axis]; ob.matrix_world = M @ R
    for p in me.polygons: p.use_smooth = True
    if bev: b = ob.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = .6
    w = ob.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False; return ob
def plate(s, mat, M, outline, holes, t=.0012, bev=.0004, name='plate'):
    """A flat thing with holes in it, in the plane y z, its thickness along x."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = t / 2; cu.bevel_depth = bev; cu.bevel_resolution = 1
    for pts in [outline] + holes:
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
        for q, (y, z) in zip(sp.points, pts): q.co = (y, z, 0, 1)
    ob = bpy.data.objects.new(name, cu); s.collection.objects.link(ob); ob.data.materials.append(mat); ob.matrix_world = M @ mathutils.Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))); return ob
def ring(r, n=96, cy=0, cz=0, a0=0): return [(cy + r * math.cos(a0 + 2 * math.pi * i / n), cz + r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]
def tube(s, mat, pts, r, name='tube', M=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 4; cu.resolution_u = 8
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 4; ob = bpy.data.objects.new(name, cu); s.collection.objects.link(ob); ob.data.materials.append(mat)
    if M is not None: ob.matrix_world = M
    return ob

def reel(s, M, wound, turn, mats, R=.132):
    st, fi = mats['steel'], mats['film']; made = []
    # (the page cuts the holes itself, so that they can go round: SOLID)
    holes = [ring(.0050, 20)] if SOLID else [ring(.0335, 48, .076 * math.cos(turn + 2 * math.pi * k / 5), .076 * math.sin(turn + 2 * math.pi * k / 5)) for k in range(5)] + [ring(.0050, 20)] + [ring(.0050, 16, .025 * math.cos(turn + .6 + 2 * math.pi * k / 3), .025 * math.sin(turn + .6 + 2 * math.pi * k / 3)) for k in range(3)]
    for x in (-.0095, .0095):
        made.append(plate(s, st, M @ T.Translation((x, 0, 0)), ring(R), holes, .0011, .0005, 'reel'))
        # its rim, rolled
        me = bpy.data.meshes.new('rim'); bm = bmesh.new(); me_ = None; bm.free(); cu = bpy.data.curves.new('rim', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); pts = ring(R, 160); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
        for q, (y, z) in zip(sp.points, pts): q.co = (0, y, z, 1)
        cu.bevel_depth = .0016; cu.bevel_resolution = 3; ob = bpy.data.objects.new('rim', cu); s.collection.objects.link(ob); ob.data.materials.append(st); ob.matrix_world = M @ T.Translation((x, 0, 0)); made.append(ob)
    made.append(cyl(s, fi, M, wound, .0165, 'X', .0004, 160, name='wound')); made.append(cyl(s, st, M, .013, .036, 'X', .002, 40, name='hub')); made.append(cyl(s, mats['black'], M @ T.Translation((.020, 0, 0)), .008, .012, 'X', .002, 32, name='nut'))
    return made

def build(s, turn=(0.35, .9)):
    mats = {'paint': paint(), 'steel': steel(), 'dark': steel('dark', (.22, .21, .20, 1), .42), 'black': plain('black', (.012, .012, .013), .38), 'film': film_mat(), 'rubber': plain('rubber', (.02, .02, .02), .75), 'brass': steel('brass', (.72, .50, .22, 1), .32), 'tin': steel('tin', (.50, .49, .46, 1), .46)}
    M = T.Translation(AT) @ T.Rotation(-TURN, 4, 'Z'); P = {'body': [], 'reels': [], 'stand': []}; B = P['body']; pn, st, dk, bk = mats['paint'], mats['steel'], mats['dark'], mats['black']; t = T.Translation
    # its case: the drive on the right, the lamp house behind and to the left, with louvres; a steel band where they meet
    B += [box(s, pn, M @ t((.012, .010, .142)), (.112, .300, .232), .014), box(s, pn, M @ t((-.072, -.045, .150)), (.090, .165, .216), .012), box(s, st, M @ t((.012, .010, .036)), (.1145, .3025, .007), .0015), box(s, bk, M @ t((.004, .004, .018)), (.150, .312, .022), .006)]
    B += [cyl(s, mats['rubber'], M @ t((x, y, .004)), .012, .010, 'Z', .002, 24) for x in (-.056, .062) for y in (-.13, .13)]
    # the door over the film's way, on the right side, with its hinge and catch
    B += [box(s, pn, M @ t((.0695, .045, .150)), (.005, .165, .170), .004), cyl(s, st, M @ t((.071, -.040, .150)), .0032, .150, 'Z', .0008, 20), box(s, st, M @ t((.0735, .118, .150)), (.004, .014, .030), .0015)]
    # knobs: the motor's, the focus, the frame; and a switch
    for (y, z, r, h, c) in ((-.098, .205, .020, .020, bk), (-.098, .150, .014, .016, bk), (-.098, .100, .014, .016, bk)): B += [cyl(s, st, M @ t((.069, y, z)), r + .004, .003, 'X', .0008, 40), cyl(s, c, M @ t((.069 + h / 2, y, z)), r, h, 'X', .0025, 24, r2=None)]; B.append(cyl(s, st, M @ t((.070 + h, y, z)), r * .45, .002, 'X', .0005, 24))
    # louvres at the back, and on top of the lamp house; behind them the lamp
    glow = bpy.data.materials.new('glow'); glow.use_nodes = True; nt = glow.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, .56, .22, 1); em.inputs[1].default_value = 0; o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], o_.inputs[0]); mats['glow'] = glow
    B += [box(s, bk, M @ t((-.072, -.1278, .158)), (.066, .003, .150), .001)]
    for k in range(9):
        z = .096 + k * .0155; B.append(box(s, glow, M @ t((-.072, -.1297, z)), (.056, .0012, .0052), .0003, 1, 'slot')); B.append(box(s, pn, M @ t((-.072, -.1318, z + .0052)) @ T.Rotation(math.radians(-38), 4, 'X'), (.062, .0090, .0014), .0005, 2))
    for k in range(6): B.append(box(s, glow, M @ t((-.072 - .030 + k * .012, -.045, .2586)), (.0045, .105, .0012), .0003, 1, 'slot'))
    B += [box(s, dk, M @ t((-.072, -.045, .2605)), (.004, .118, .003), .0008), box(s, dk, M @ t((-.072, -.045 + .057, .2605)), (.070, .004, .003), .0008), box(s, dk, M @ t((-.072, -.045 - .057, .2605)), (.070, .004, .003), .0008)]
    # the lens, in its barrel
    B += [cyl(s, dk, M @ t((LENS[0], .175, LENS[2])), .026, .040, 'Y', .002, 48), cyl(s, bk, M @ t((LENS[0], .210, LENS[2])), .0225, .060, 'Y', .002, 48), cyl(s, st, M @ t((LENS[0], .238, LENS[2])), .0240, .008, 'Y', .001, 48)]
    # the two arms and their reels
    cF, cR = Vec((.092, .175, .392)), Vec((.092, -.150, .372))
    for a, c in ((Vec((.080, .105, .235)), cF), (Vec((.080, -.105, .235)), cR)):
        me, m_ = bar(a - (c - a) * .16, c + (c - a) * .06, .026, .009, (1, 0, 0)); B.append(put(s, me, 'arm', pn, M @ t((-.014, 0, 0)) @ m_, bevel=.004)); B += [cyl(s, st, M @ t(Vec((.074, a.y, a.z))), .018, .014, 'X', .002, 40), cyl(s, st, M @ t(Vec((.074, c.y, c.z))), .012, .016, 'X', .002, 40)]
    REELS[:] = [('front', cF, .104), ('rear', cR, .058)]; P['reels'] += reel(s, M @ t(cF), .104, turn[0], mats) + reel(s, M @ t(cR), .058, turn[1], mats)
    # the film on its way: off the front reel, down into the gate, and up to the other
    def strip(pts, w=.0155):
        n = 40; pts = [Vec(p) for p in pts]; q = []
        for i in range(n + 1): u = i / n * (len(pts) - 1); k = min(int(u), len(pts) - 2); f = u - k; p0, p1, p2, p3 = pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(len(pts) - 1, k + 2)]; q.append(.5 * ((2 * p1) + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3))
        V = [(p.x + d, p.y, p.z) for p in q for d in (-w / 2, w / 2)]; me = bpy.data.meshes.new('strip'); me.from_pydata(V, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]); return put(s, me, 'strip', mats['film'], M, True)
    B += [strip([cF + Vec((0, -.104, .0)), cF + Vec((0, -.100, -.060)), Vec((.092, .092, .255)), Vec((.090, .100, .225))]), strip([Vec((.090, -.020, .235)), Vec((.092, -.030, .275)), cR + Vec((0, .052, -.028)), cR + Vec((0, .058, .004))])]
    B += [cyl(s, st, M @ t((.090, y, z)), .009, .020, 'X', .001, 28) for y, z in ((.092, .250), (-.026, .262))]
    # the lead: out of the back, over the crate's edge
    B.append(tube(s, mats['rubber'], [(-.02, -.150, .045), (-.02, -.185, .045), (-.02, -.215, .020), (-.01, -.235, .0045), (.02, -.262, .0045), (.06, -.268, .0045), (.095, -.245, .0045), (.115, -.215, .0045), (.150, -.205, .0045), (.190, -.225, .0045), (.215, -.245, .0045), (.232, -.262, -.004), (.238, -.268, -.05), (.240, -.268, -.40)], .0035, 'lead', M))
    # the crate, weathered, and on it two tins of film
    wx, w, wz = (beech('crate' + c, (.19, .140, .092, 1), (.43, .35, .25, 1), c) for c in 'XYZ'); C = T.Translation(AT) @ T.Rotation(-TURN + math.radians(7), 4, 'Z'); S = P['stand']; L, D_, H = .60, .46, .30; g = np.random.default_rng(5)
    for f in (0, 1):
        z0 = -f * (H + .004)
        if f == 0:
            for k in range(5): S.append(box(s, w, C @ t((-D_ / 2 + (k + .5) * D_ / 5 + g.normal(0, .0015), g.normal(0, .003), z0 - .006)) @ T.Rotation(g.normal(0, .006), 4, 'Z'), (D_ / 5 - .008, L, .011), .002, 2))
        for k in range(3):
            z = z0 - .045 - k * .095
            for x in (-D_ / 2 - .005, D_ / 2 + .005): S.append(box(s, w, C @ t((x, g.normal(0, .002), z + g.normal(0, .002))), (.010, L, .078), .002, 2))
            for y in (-L / 2 - .004, L / 2 + .004): S.append(box(s, wx, C @ t((g.normal(0, .002), y, z + g.normal(0, .002))), (D_ + .02, .010, .078), .002, 2))
        for x in (-D_ / 2 + .016, D_ / 2 - .016):
            for y in (-L / 2 + .016, L / 2 - .016): S.append(box(s, wz, C @ t((x, y, z0 - H / 2 - .006)), (.028, .028, H - .02), .002, 2))
    for i, (x, y, z, r, a) in enumerate(((.150, .150, .0155, .092, 0), (.158, .143, .0465, .092, 1.1))):
        Q = C @ t((x, y, z)) @ T.Rotation(a, 4, 'Z'); S += [cyl(s, mats['tin'], Q, r, .029, 'Z', .003, 72), cyl(s, mats['tin'], Q @ t((0, 0, .0085)), r + .0018, .0150, 'Z', .0012, 72), cyl(s, mats['tin'], Q @ t((0, 0, .0150)), r * .74, .0024, 'Z', .001, 64), cyl(s, mats['tin'], Q @ t((0, 0, .0158)), r * .30, .0024, 'Z', .001, 48)]
    return P, mats

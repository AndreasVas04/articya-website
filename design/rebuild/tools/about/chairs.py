# The rows of the open-air cinema: folding chairs of beech and canvas, seen from behind. A module: build(s, mats) puts them into a scene.
import bpy, bmesh, numpy as np, math, mathutils
Vec = mathutils.Vector
GROUND = -1.80                                             # z of the ground; the middle of the sheet is the origin, its lower hem .55 m up

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF']

def beech(name='beech', a=(.30, .165, .075, 1), b=(.56, .355, .185, 1), along='Z'):
    m, nt, p = node_mat(name); n, l = nt.nodes.new, nt.links.new
    tc = n('ShaderNodeTexCoord'); mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tuple(2.2 if c == along else 30 for c in 'XYZ'); l(tc.outputs['Object'], mp.inputs[0])
    oi = n('ShaderNodeObjectInfo'); ad = n('ShaderNodeVectorMath'); ad.operation = 'ADD'; l(mp.outputs[0], ad.inputs[0]); cm = n('ShaderNodeCombineXYZ'); mu = n('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 37; l(oi.outputs['Random'], mu.inputs[0]); [l(mu.outputs[0], cm.inputs[i]) for i in range(3)]; l(cm.outputs[0], ad.inputs[1])
    g = n('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = 1.6; g.inputs['Detail'].default_value = 8; g.inputs['Roughness'].default_value = .62; l(ad.outputs[0], g.inputs[0])
    r = n('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .34; e[0].color = a; e[1].position = .70; e[1].color = b; l(g.outputs[0], r.inputs[0])
    d = n('ShaderNodeTexNoise'); d.inputs['Scale'].default_value = 7; d.inputs['Detail'].default_value = 5; l(tc.outputs['Object'], d.inputs[0]); dr = n('ShaderNodeValToRGB'); dr.color_ramp.elements[0].position = .36; dr.color_ramp.elements[0].color = (.55, .52, .50, 1); dr.color_ramp.elements[1].position = .60; l(d.outputs[0], dr.inputs[0])
    mx = n('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .7; l(r.outputs[0], mx.inputs[6]); l(dr.outputs[0], mx.inputs[7]); l(mx.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .52; bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .0015; l(g.outputs[0], bp.inputs['Height']); l(bp.outputs[0], p.inputs['Normal'])
    return m

def canvas(name, rgb):
    """Cotton duck, dyed: a coarse weave, faded and a little soiled where it is handled; some light comes through it."""
    m, nt, p = node_mat(name); n, l = nt.nodes.new, nt.links.new; uv = n('ShaderNodeUVMap'); uv.uv_map = 'uv'
    def wave(axis, k): w = n('ShaderNodeTexWave'); w.bands_direction = axis; w.inputs['Scale'].default_value = k; w.inputs['Distortion'].default_value = .8; w.inputs['Detail'].default_value = 1; l(uv.outputs[0], w.inputs[0]); return w
    a, b = wave('X', 150), wave('Y', 150); mm = n('ShaderNodeMath'); mm.operation = 'MAXIMUM'; l(a.outputs[1], mm.inputs[0]); l(b.outputs[1], mm.inputs[1])
    tc = n('ShaderNodeTexCoord'); ns = n('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 5; ns.inputs['Detail'].default_value = 6; ns.inputs['Roughness'].default_value = .6; l(tc.outputs['Object'], ns.inputs[0])
    r = n('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .30; e[0].color = (*[c * .74 for c in rgb], 1); e[1].position = .72; e[1].color = (*[min(1, c * 1.12 + .018) for c in rgb], 1); l(ns.outputs[0], r.inputs[0])
    hs = n('ShaderNodeMix'); hs.data_type = 'RGBA'; hs.blend_type = 'MULTIPLY'; hs.inputs[0].default_value = .35; l(r.outputs[0], hs.inputs[6]); l(mm.outputs[0], hs.inputs[7]); l(hs.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .92; p.inputs['Specular IOR Level'].default_value = .12; p.inputs['Sheen Weight'].default_value = .15
    bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .0008; l(mm.outputs[0], bp.inputs['Height']); l(bp.outputs[0], p.inputs['Normal'])
    t = n('ShaderNodeBsdfTranslucent'); g = n('ShaderNodeGamma'); g.inputs[1].default_value = .80; l(hs.outputs[2], g.inputs[0]); l(g.outputs[0], t.inputs[0]); x = n('ShaderNodeMixShader'); x.inputs[0].default_value = .30; l(p.outputs[0], x.inputs[1]); l(t.outputs[0], x.inputs[2]); l(x.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m

def put(s, me, name, mat, M, smooth=False, bevel=0, sub=0):
    ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); ob.matrix_world = M; ob.data.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bevel: b = ob.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    if sub: q = ob.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = sub
    return ob

def bar(p, q, w, t, up=(0, 0, 1)):
    """A slat from p to q, w wide and t thick, its grain along it (its own z)."""
    p, q = Vec(p), Vec(q); z = (q - p); L = z.length; z.normalize(); x = Vec(up).cross(z)
    if x.length < 1e-4: x = Vec((1, 0, 0)).cross(z)
    x.normalize(); y = z.cross(x); M = mathutils.Matrix(((x.x, y.x, z.x, (p.x + q.x) / 2), (x.y, y.y, z.y, (p.y + q.y) / 2), (x.z, y.z, z.z, (p.z + q.z) / 2), (0, 0, 0, 1)))
    me = bpy.data.meshes.new('bar'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, t, L), verts=bm.verts); bm.to_mesh(me); bm.free(); return me, M

def band(W, H, sagx, seed, nx=64, nz=26, r=.0145, belly=.045):
    """The canvas of the back: a sleeve round each post, hollowed by who has sat in it, its upper hem a little slack."""
    g = np.random.default_rng(seed); V, UV = [], []
    # its section: round the left post, across, round the right one
    a = np.linspace(-math.pi * .5, math.pi * .5, 11); half = W / 2
    left = [(-half - r * math.cos(t), -r * math.sin(t)) for t in a[::-1]]; right = [(half + r * math.cos(t), -r * math.sin(t)) for t in a]
    xs = np.linspace(-half, half, nx); path = [(-half + .0, r)] ; path = []
    # behind the posts (toward us, -y) goes the back of the sleeve; the sheet proper lies against it
    front = [(x, 0) for x in xs]
    L = 0; prev = None; rows = []
    for j in range(nz + 1):
        v = j / nz; z = (v - .5) * H; row = []
        for i, x in enumerate(xs):
            u = i / (nx - 1); c = math.sin(math.pi * u) ** .8; b = belly * c * (.72 + .55 * v) + .0035 * math.sin(9 * u + 5 * v + seed) * c + .002 * math.sin(23 * u + seed * 2.1) * c * (v ** 2)
            zz = z - (.016 * v ** 3 - .006 * (1 - v) ** 3) * math.sin(math.pi * u) + .0015 * math.sin(14 * u + seed) * (v ** 6 + (1 - v) ** 6)
            row.append((x, -r - .002 - b, zz))
        # the sleeve: round the post and back in
        t_ = np.linspace(-math.pi / 2, math.pi * .62, 12)
        R = [(half + (r + .0022) * math.cos(t), (r + .0022) * math.sin(t), z + .0012 * math.sin(j * 1.3 + seed)) for t in t_[1:]]
        Lf = [(-half - (r + .0022) * math.cos(t), (r + .0022) * math.sin(t), z + .0012 * math.sin(j * 1.1 + seed)) for t in t_[1:]][::-1]
        rows.append(Lf + row + R)
    K = len(rows[0]); V = [p for row in rows for p in row]; F = [(j * K + i, j * K + i + 1, (j + 1) * K + i + 1, (j + 1) * K + i) for j in range(nz) for i in range(K - 1)]
    me = bpy.data.meshes.new('band'); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='uv').data
    for lp in me.loops: k = lp.vertex_index; uv[lp.index].uv = ((k % K) / K * W * 1.15, (k // K) / nz * H)
    return me

def hem(W, z, belly, seed, r=.0022, lift=0):
    me = None; cu = bpy.data.curves.new('hem', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); n = 60; sp.points.add(n - 1)
    for i in range(n): u = i / (n - 1); sp.points[i].co = ((u - .5) * W, -.0145 - .0035 - belly(u), z(u), 1)
    cu.bevel_depth = r; cu.bevel_resolution = 2; return cu

def chair(s, M, wood, cloth, seed=0):
    """One chair, .56 m wide, its back .88 m up; y goes toward the sheet. M: its place on the ground."""
    g = np.random.default_rng(seed); T = mathutils.Matrix; made = []
    def slat(p, q, w, t, up=(0, 0, 1), bev=.003): me, m = bar(p, q, w, t, up); made.append(put(s, me, 'slat', wood, M @ m, bevel=bev))
    hw, back, front = .262, -.215, .215
    for x in (-hw, hw):
        slat((x, back, .455), (x, back - .035, .885), .024, .030, (1, 0, 0), .006)        # the post of the back
        slat((x, back - .035, .642), (x, front + .06, .650), .052, .018, (0, 0, 1), .007) # the arm
        slat((x, front, .458), (x, front, .642), .022, .036, (1, 0, 0))                   # what holds it in front
        slat((x, back - .02, .455), (x, front + .02, .455), .024, .034, (1, 0, 0))        # the side of the seat
        slat((x, back - .05, .020), (x, front + .05, .020), .026, .030, (1, 0, 0), .006)  # the foot
    for y, k in ((back + .02, 1), (front - .02, -1)):                                      # the crossed legs
        slat((-hw, y, .455), (hw, y, .030), .034, .020, (0, 1, 0)); slat((hw, y + .021 * k, .455), (-hw, y + .021 * k, .030), .034, .020, (0, 1, 0))
        rv = bpy.data.meshes.new('rivet'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=.008); bm.to_mesh(rv); bm.free(); made.append(put(s, rv, 'rivet', bpy.data.materials['iron'], M @ T.Translation((0, y - .014 * k if y < 0 else y + .034, .2425)), True))
    tilt = T.Rotation(math.atan2(.035, .43), 4, 'X')
    H = .178; me = band(2 * hw, H, 0, seed); made.append(put(s, me, 'back', cloth, M @ T.Translation((0, back - .031, .797)) @ tilt, True, sub=1))
    # its hems, stitched
    so = made[-1].modifiers.new('t', 'SOLIDIFY'); so.thickness = .0016
    # the seat: slack between its two rails
    n = 22; V = []; 
    for j in range(n + 1):
        for i in range(n + 1): u, v = i / n, j / n; V.append(((u - .5) * 2 * (hw - .006), back - .01 + v * (front - back + .02), .470 - .048 * math.sin(math.pi * u) ** 1.1 * (1 - .12 * math.sin(math.pi * v)) + .002 * math.sin(9 * v + seed) * math.sin(math.pi * u)))
    me = bpy.data.meshes.new('seat'); me.from_pydata(V, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); uv = me.uv_layers.new(name='uv').data
    for lp in me.loops: k = lp.vertex_index; uv[lp.index].uv = ((k % (n + 1)) / n * .52, (k // (n + 1)) / n * .45)
    o = put(s, me, 'seat', cloth, M, True, sub=1); so = o.modifiers.new('t', 'SOLIDIFY'); so.thickness = .0018; made.append(o)
    return made

def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= .04045 else ((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4) for i in (1, 3, 5))
DYES = {'green': '#2E6B52', 'red': '#B4512E', 'blue': '#3A62A8', 'ochre': '#C08A1E', 'cream': '#D9CDB4'}

def rows(s):
    wood = beech(); iron, nt, p = node_mat('iron'); p.inputs['Base Color'].default_value = (.12, .115, .11, 1); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .45
    cl = {k: canvas(k, srgb(v)) for k, v in DYES.items()}; T = mathutils.Matrix
    # x (m from the middle of the sheet), how far before the sheet, how it is turned, its cloth
    # (none before the projector's lens)
    seats = [(-.80, -3.10, -3, 'blue'), (-.06, -3.05, 2, 'red'), (.66, -3.12, -4, 'green'), (1.42, -3.04, 3, 'ochre'), (2.14, -3.10, -5, 'blue'),
             (-.97, -4.72, -4, 'green'), (-.24, -4.80, 5, 'ochre'), (.50, -4.70, -2, 'blue'), (1.24, -4.78, 3, 'red'), (1.99, -4.70, 4, 'green')]
    return [o for i, (x, y, a, c) in enumerate(seats) for o in chair(s, T.Translation((x, y, GROUND)) @ T.Rotation(math.radians(a), 4, 'Z'), wood, cl[c], i + 1)]

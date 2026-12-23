# What else is there: the bulbs over the sheet, the blanket somebody left, and the paper plane that came down on a chair.
import bpy, bmesh, numpy as np, math, mathutils, os
from chairs import node_mat, put, GROUND
T = mathutils.Matrix; Vec = mathutils.Vector
BULBS = 9
def lead(x): return 1.455 - .115 * (1 - (abs(x) / 1.70) ** 2.0)              # the wire from pole to pole, over the rope
def bulbs(s, mats, xa=-1.70, xb=1.70, y=-.055):
    """Opal bulbs in black sockets on a wire. Returns the glass by itself: it is what lights up."""
    wire, nt, p = node_mat('wire'); p.inputs['Base Color'].default_value = (.018, .018, .020, 1); p.inputs['Roughness'].default_value = .6
    glass, nt, p = node_mat('opal'); p.inputs['Base Color'].default_value = (.80, .77, .70, 1); p.inputs['Roughness'].default_value = .12; p.inputs['Subsurface Weight'].default_value = .35; p.inputs['Subsurface Radius'].default_value = (.01, .008, .006); p.inputs['Emission Color'].default_value = (1, .60, .27, 1); p.inputs['Emission Strength'].default_value = 0
    g = np.random.default_rng(3); out, dark = [], []
    cu = bpy.data.curves.new('wire', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); n = 90; sp.points.add(n - 1)
    for i in range(n): x = xa + (xb - xa) * i / (n - 1); sp.points[i].co = (x, y, lead(x) + .004 * math.sin(x * 9), 1)
    cu.bevel_depth = .0040; cu.bevel_resolution = 3; ob = bpy.data.objects.new('wire', cu); s.collection.objects.link(ob); cu.materials.append(wire); dark.append(ob)
    for k in range(BULBS):
        x = xa + (xb - xa) * (k + .5) / BULBS + g.normal(0, .010); z = lead(x) + .004 * math.sin(x * 9); lean = g.normal(0, .05)
        M = T.Translation((x, y, z)) @ T.Rotation(lean, 4, 'Y')
        for r1, r2, h, zc in ((.011, .013, .020, -.008), (.0155, .0165, .034, -.033)):
            me = bpy.data.meshes.new('socket'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=r2, radius2=r1, depth=h); bm.to_mesh(me); bm.free(); dark.append(put(s, me, 'socket', wire, M @ T.Translation((0, 0, zc)), True, .002))
        # the glass: a globe with a neck
        pr = [(0, -.1105)] + [(.0305 * math.sin(a), -.080 - .0305 * math.cos(a)) for a in np.linspace(.12, 2.45, 22)] + [(.0142, -.050), (.0135, -.046)]; V, F = [], []; R = 40
        for i, (r, zz) in enumerate(pr): V += [(r * math.cos(2 * math.pi * j / R), r * math.sin(2 * math.pi * j / R), zz) for j in range(R)]
        for i in range(len(pr) - 1): F += [(i * R + j, i * R + (j + 1) % R, (i + 1) * R + (j + 1) % R, (i + 1) * R + j) for j in range(R)]
        me = bpy.data.meshes.new('bulb'); me.from_pydata(V, [], F); out.append(put(s, me, 'bulb', glass, M, True))
    return out, dark, glass, [(o.matrix_world @ Vec((0, 0, -.080))) for o in out]

def plane(s, M):
    """The paper plane of home and Contact, an A4 sheet: wings, and the keel it was thrown by."""
    m, nt, p = node_mat('paper'); p.inputs['Base Color'].default_value = (.82, .81, .77, 1); p.inputs['Roughness'].default_value = .8; tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (.8, .78, .7, 1); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .22; nt.links.new(p.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    L = .29; made = []
    def sheet(V, F, off=(0, 0, 0)):
        me = bpy.data.meshes.new('plane'); me.from_pydata([tuple(np.array(v) + off) for v in V], [], F); o = put(s, me, 'plane', m, M); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .0004; made.append(o)
    k, up, w = .056, .030, .092                                            # the keel's depth, how much the wings rise to their tips, half a wing's width at the tail
    for sd in (-1, 1):
        sheet([(0, L, 0), (0, 0, 0), (sd * w, 0, up), (sd * .012, L * .93, .003)], [(0, 1, 2, 3)]); sheet([(0, L, .0007), (0, 0, .0007), (sd * w * .52, 0, up * .52 + .0009), (sd * .010, L * .93, .0036)], [(0, 1, 2, 3)])   # a wing, and the fold that lies on it
        sheet([(0, L, 0), (0, 0, 0), (sd * .0022, 0, -k), (sd * .0006, L * .90, -.004)], [(0, 1, 2, 3)])
    return made

def blanket(s, chair_M):
    """Wool, striped, its ends fringed, hung over the back of a chair. chair_M: the chair's place."""
    NX, NY, W = 60, 110, .43; r = .0075; FRONT, BACK = .355, .40; P = np.zeros((NY + 1, NX + 1, 3)); rng = np.random.default_rng(6)
    ph = rng.uniform(0, 6.28, 5)
    for j in range(NY + 1):
        for i in range(NX + 1):
            u = i / NX - .5; long_ = FRONT * (1 + .13 * u + .02 * math.sin(7 * u + 1)); t = -long_ + (long_ + math.pi * r + BACK) * j / NY      # along it: up our side, over the back, and down on the seat
            d = max(0., -t) if t < 0 else max(0., t - math.pi * r); k = d / FRONT
            fold = (.0085 * math.sin(15 * u + ph[0] + .7 * k) + .0045 * math.sin(29 * u + ph[1] - 1.1 * k) + .0018 * math.sin(53 * u + ph[2])) * (k ** .8) * 1.25 + .003 * math.sin(6 * u + ph[3]) * k
            x = u * W * (1 - .035 * k) + .012 * k * math.sin(3 * u + ph[4]) + .018 * k; top = .888 - .0155 * math.cos(math.pi * u * W / .56) ** 2
            # what it lies on: the canvas of the back, hollowed toward us (chairs.band), its upper hem slack
            def cloth(z): v = min(1., max(0., (z - .708) / .178)); q = min(1., max(0., (x - .055 + .262) / .524)); return -.246 - (.708 + .178 * v - .797) * .0814 - .0165 - .045 * math.sin(math.pi * q) ** .8 * (.72 + .55 * v)
            q_ = min(1., max(0., (x - .055 + .262) / .524)); top = .886 - .016 * math.sin(math.pi * q_)
            if t < 0: z = top - d; y = cloth(z) - r - max(0., fold + .004 * k) - (.006 * k if z < .708 else 0)
            elif t < math.pi * r: q = t / r; y, z = cloth(top) - r * math.cos(q), top + r * math.sin(q)
            else: z = top - d; y = cloth(z) + r + abs(fold) * .5 + .02 * k
            P[j, i] = (x - .055, y, z)
    P = P.reshape(-1, 3)
    m, nt, p = node_mat('wool'); n, l = nt.nodes.new, nt.links.new; uv = n('ShaderNodeUVMap'); uv.uv_map = 'uv'; sx = n('ShaderNodeSeparateXYZ'); l(uv.outputs[0], sx.inputs[0]); r = n('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements; cream, brick, deep = (.62, .54, .40, 1), (.30, .075, .035, 1), (.045, .085, .095, 1)
    stops = [(0, cream), (.07, brick), (.12, cream), (.14, deep), (.16, cream), (.30, deep), (.315, cream), (.34, brick), (.44, cream), (.465, deep), (.48, cream), (.60, deep), (.615, cream), (.64, brick), (.74, cream), (.765, deep), (.78, cream), (.86, deep), (.88, cream), (.90, brick), (.95, cream)]; e[0].position, e[0].color = stops[0]; e[1].position, e[1].color = stops[-1]
    for q, c in stops[1:-1]: x = e.new(q); x.color = c
    l(sx.outputs[1], r.inputs[0]); mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (230, 400, 1); l(uv.outputs[0], mp.inputs[0]); wv = n('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value = 1; wv.inputs['Detail'].default_value = 2; l(mp.outputs[0], wv.inputs[0]); mu = n('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .5; l(r.outputs[0], mu.inputs[6]); l(wv.outputs[0], mu.inputs[7]); l(mu.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 1; p.inputs['Sheen Weight'].default_value = .5; p.inputs['Specular IOR Level'].default_value = .05; b = n('ShaderNodeBump'); b.inputs['Strength'].default_value = .8; b.inputs['Distance'].default_value = .0018; l(wv.outputs[0], b.inputs['Height']); l(b.outputs[0], p.inputs['Normal'])
    me = bpy.data.meshes.new('blanket'); me.from_pydata([tuple(q) for q in P], [], [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NY) for i in range(NX)]); u = me.uv_layers.new(name='uv').data
    for lp in me.loops: k = lp.vertex_index; u[lp.index].uv = ((k % (NX + 1)) / NX, (k // (NX + 1)) / NY)
    o = put(s, me, 'blanket', m, chair_M, True, sub=1); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .005; q.offset = 1; made = [o]
    # the fringe
    G = P.reshape(NY + 1, NX + 1, 3); rng = np.random.default_rng(8); cu = bpy.data.curves.new('fringe', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0013; cu.bevel_resolution = 2
    for row, before in ((0, 1), (NY, NY - 1)):
        for i in np.linspace(0, NX, 42): k = int(i); f = i - k; k2 = min(NX, k + 1); a = G[row, k] * (1 - f) + G[row, k2] * f; d = a - (G[before, k] * (1 - f) + G[before, k2] * f); d = d / (np.linalg.norm(d) + 1e-9); sp = cu.splines.new('POLY'); sp.points.add(4); j = rng.normal(0, .004, 3); [setattr(sp.points[t], 'co', (*(a + np.array([d[0] * .003 * t + j[0] * t / 4, j[1] * t / 6, -.0105 * t if row == 0 else -.004 * t])), 1)) for t in range(5)]
    f = bpy.data.objects.new('fringe', cu); s.collection.objects.link(f); f.matrix_world = chair_M; fm, nt, p = node_mat('fringe'); p.inputs['Base Color'].default_value = (.55, .47, .34, 1); p.inputs['Roughness'].default_value = 1; cu.materials.append(fm); made.append(f); return made

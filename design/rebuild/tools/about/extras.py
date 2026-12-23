# What else is there: the bulbs over the screen, and the paper plane that came down in the grass.
import bpy, bmesh, numpy as np, math, mathutils, os
from parts import node_mat, put, GROUND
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

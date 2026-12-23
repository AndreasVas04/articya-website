# What the set's things have in common: a material, a weathered wood, a mesh put in its place.
import bpy, bmesh, numpy as np, math, mathutils
Vec = mathutils.Vector
GROUND = -1.80                                             # z of the grass, in the modules' own metres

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

# A small wooden clothes peg on the twine: 30 mm, two legs, a steel spring. Four of them (var 0..3: the wood and the way it
# has turned), and the shadow one lays on the paper (mode shade; rope: the twine's own; none: the paper bare, to divide
# by). python peg.py -- <peg|shade|rope|none> out.png <var> <px a mm> <samples>  (needs bpy)
import bpy, bmesh, numpy as np, math, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
mode, out, var, PX, SPP = sys.argv[-5], sys.argv[-4], int(sys.argv[-3]), float(sys.argv[-2]), int(sys.argv[-1])
rng = np.random.default_rng(40 + var); s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
W2 = 2.75; YAW = [-8, 6, 13, -13][var % 4]
def leg(side):
    # profile (z up the peg, y away from the paper's middle): out of the page is -y for the front leg
    out_ = [(-9.2, 1.0), (-8.9, 1.9), (-8.0, 2.75), (-6.4, 3.25), (3.75, 3.55), (4.0, 2.95), (5.3, 2.95), (5.55, 3.6), (19.6, 4.0), (20.6, 3.8), (21.1, 3.2)]
    inn = [(20.9, 2.2), (8.6, 1.15), (7.9, .55), (6.6, .25), (3.6, .25), (2.6, .45), (1.55, 1.25), (0, 1.62), (-1.55, 1.25), (-2.4, .35), (-3.2, .12), (-8.8, .12)]
    pr = out_ + inn; bm = bmesh.new(); a = [bm.verts.new((-W2, -y, z)) for z, y in pr]; b = [bm.verts.new((W2, -y, z)) for z, y in pr]
    bm.faces.new(a); bm.faces.new(b[::-1]); n = len(pr)
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('leg'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('leg', me); s.collection.objects.link(ob)
    md = ob.modifiers.new('b', 'BEVEL'); md.width = .34; md.segments = 3; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(28)
    for p in me.polygons: p.use_smooth = True
    ob.modifiers.new('n', 'WEIGHTED_NORMAL')
    # the legs stand apart at the handles, turned about the jaw
    piv = -5.5; an = math.radians(5.2); M = bpy.context.evaluated_depsgraph_get() and None
    ob.rotation_euler = (an if side > 0 else -an, 0, 0 if side > 0 else math.pi)
    c = math.cos(ob.rotation_euler.x); ob.location = (0, 0, 0)
    import mathutils
    R = mathutils.Matrix.Translation((0, 0, piv)) @ mathutils.Matrix.Rotation(an if side > 0 else -an, 4, 'X') @ mathutils.Matrix.Translation((0, 0, -piv))
    if side < 0: R = R @ mathutils.Matrix.Rotation(math.pi, 4, 'Z')
    ob.rotation_euler = (0, 0, 0); ob.matrix_world = R
    return ob
def tube(pts, r, name):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True; ob = bpy.data.objects.new(name, cu); s.collection.objects.link(ob); return ob
legs = [leg(1), leg(-1)]
an = math.radians(5.2)
def fpos(z, y): dz = z + 5.5; return (-(y) * math.cos(an) - dz * math.sin(an), -5.5 + dz * math.cos(an) - y * math.sin(an))
# spring: a coil between the legs, one arm over each leg's outer face, in its groove
r = .47; coilR = 1.75; cx0 = W2 + .15; T = 4.5
co = []
for t in np.linspace(0, 1, 160): a = 2 * math.pi * T * t + math.pi * .5; co.append((cx0 - 2 * cx0 * t, coilR * math.cos(a), 4.6 + coilR * math.sin(a)))
def arc(p, q, m, n=10): return [tuple((1 - t) ** 2 * np.array(p) + 2 * t * (1 - t) * np.array(m) + t * t * np.array(q)) for t in np.linspace(0, 1, n)]
fy, fz = fpos(4.65, 3.28)
path = [(W2 + .5, fy, fz)]; k = W2 + .55
front = arc((k - .75, fy, fz), (k + .1, fy + .9, fz), (k + .1, fy, fz)) + arc((k + .1, fy + .9, fz), co[0], (k + .15, 0.2, fz + .8))
wire = [(-W2 - .28, fy + .75, fz - .05), (-W2 - .22, fy + .25, fz - .02), (-W2 + .15, fy, fz)] + front + co
by = -fy; wire += arc(co[-1], (-k - .1, by - .9, fz), (-k - .15, -.2, fz + .8)) + arc((-k - .1, by - .9, fz), (-k + .75, by, fz), (-k - .1, by, fz)) + [(W2 - .1, by, fz)]
sp = tube(wire, r, 'spring')
rope = tube([(-60, 0, 0), (60, 0, 0)], 1.40, 'rope')
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; return m, nt, b
wood, nt, b = mat('wood'); n = nt.nodes.new; lk = nt.links.new
tc = n('ShaderNodeTexCoord')
def noise(sc, off, detail=3., rough=.55, dist=0.):
    mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc; mp.inputs['Location'].default_value = off; lk(tc.outputs['Object'], mp.inputs[0]); q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 1; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; q.inputs['Distortion'].default_value = dist; lk(mp.outputs[0], q.inputs['Vector']); return q.outputs[0]
def ramp(x, stops):
    q = n('ShaderNodeValToRGB'); lk(x, q.inputs[0]); e = q.color_ramp.elements; e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
    for p, c in stops[1:-1]: z = e.new(p); z.color = (*c, 1)
    return q.outputs[0]
def mul(a, c, f=1.):
    q = n('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = f; lk(a, q.inputs[6]); lk(c, q.inputs[7]); return q.outputs[2]
of = lambda: tuple(rng.uniform(-50, 50, 3))
base = ramp(noise((.62, .5, .035), of(), 4, .6, .6), [(.30, (.46, .285, .130)), (.48, (.66, .455, .235)), (.72, (.80, .60, .345))])
rings = ramp(noise((3.4, 1.4, .045), of(), 2, .5, .4), [(.38, (.70, .62, .52)), (.50, (1, 1, 1)), (.60, (.90, .86, .80)), (.70, (1, 1, 1))])
fib = noise((13, 9, .22), of(), 3, .65); fine = ramp(fib, [(.34, (.66, .58, .48)), (.52, (1, 1, 1))])
pore = ramp(noise((20, 12, .75), of(), 1, .5), [(.30, (.36, .27, .19)), (.36, (1, 1, 1))])
dirt = ramp(noise((.35, .4, .16), of(), 3, .6), [(.35, (.80, .76, .70)), (.60, (1, 1, 1))])
c = mul(mul(mul(mul(base, rings, .8), fine, .75), pore, .8), dirt, .7); lk(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .58
bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .09; lk(fib, bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
steel, nt2, b2 = mat('steel'); b2.inputs['Base Color'].default_value = (.56, .55, .53, 1); b2.inputs['Metallic'].default_value = 1; b2.inputs['Roughness'].default_value = .27
jute, _, b3 = mat('jute'); b3.inputs['Base Color'].default_value = (.5, .36, .2, 1); b3.inputs['Roughness'].default_value = .9
paper, _, b4 = mat('paper'); b4.inputs['Base Color'].default_value = (.86, .84, .78, 1); b4.inputs['Roughness'].default_value = .8
for l in legs: l.data.materials.append(wood)
sp.data.materials.append(steel); rope.data.materials.append(jute)
import mathutils
root = [*legs, sp]; Y = mathutils.Matrix.Rotation(math.radians(YAW if mode == 'peg' else 0), 4, 'Z')
for o in root: o.matrix_world = Y @ o.matrix_world
me = bpy.data.meshes.new('sheet'); me.from_pydata([(-70, 1.42, 2.7), (70, 1.42, 2.7), (70, 1.42, -110), (-70, 1.42, -110)], [], [(0, 1, 2, 3)]); sh = bpy.data.objects.new('sheet', me); s.collection.objects.link(sh); me.materials.append(paper)
exec(open(HERE + 'light.py').read()); lightup(s)
s.cycles.max_bounces = 6; s.cycles.samples = SPP
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; ob = bpy.data.objects.new('c', cam); s.collection.objects.link(ob); s.camera = ob; ob.rotation_euler = (math.pi / 2, 0, 0)
if mode == 'peg':
    WW, HH, cxz = 10.0, 33.0, (0, 6.2); rope.visible_camera = False; sh.is_holdout = True
else:
    WW, HH, cxz = 30.0, 26.0, (6.0, -8.2); s.render.film_transparent = False
    for o in (*root, rope): o.visible_camera = False
    if mode == 'rope': [setattr(o, 'hide_render', True) for o in root]
    if mode == 'shade': rope.hide_render = True
    if mode == 'none': [setattr(o, 'hide_render', True) for o in (*root, rope)]
cam.ortho_scale = max(WW, HH); ob.location = (cxz[0], -80, cxz[1]); s.render.resolution_x, s.render.resolution_y = int(WW * PX), int(HH * PX); s.render.filepath = out
bpy.ops.render.render(write_still=True)

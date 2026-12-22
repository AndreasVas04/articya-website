# A jute twine: three plies laid together, 120 fibres to a ply, their loose ends; it tiles along x. Seen square on, under
# the photograph's light. python twine.py -- out.png <px a mm> <mm a turn> <turns> <samples>  (needs bpy)
import bpy, numpy as np, sys, math, os
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
out, PXMM, PIT, NP, SPP = sys.argv[-5], float(sys.argv[-4]), float(sys.argv[-3]), int(sys.argv[-2]), int(sys.argv[-1])
rng = np.random.default_rng(7)
L = PIT * NP                                              # mm
s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
# a random function of x that comes round again after L
def per(n, hi, amp):                                     # n functions, harmonics 1..hi
    k = np.arange(1, hi + 1); a = rng.normal(size=(n, hi)) / np.sqrt(k); p = rng.uniform(0, 2 * np.pi, (n, hi))
    norm = np.sqrt((1 / k).sum() / 2)
    return lambda x: amp * (a[:, None, :] * np.sin(2 * np.pi * k[None, None, :] * x[..., None] / L + p[:, None, :])).sum(-1) / norm
R, r = .80, .73                                          # the plies circle, a ply its own radius (mm)
NF = 120; dx = .32; N = int(round(L / dx)); X = np.linspace(-L * .06, L * 1.06, int(N * 1.12) + 1)
wR, wA = per(3, 60, .035), per(3, 50, .05)
curves = []; rads = []; cols = []
xs = np.broadcast_to(X, (3, X.size)); PR, PA = R + wR(xs), wA(xs)
for ply in range(3):
    th = 2 * np.pi * X / PIT + ply * 2 * np.pi / 3 + PA[ply]
    cy, cz = PR[ply] * np.cos(th), PR[ply] * np.sin(th)
    rr = r * np.sqrt(rng.uniform(.02, 1, NF)); ph = rng.uniform(0, 2 * np.pi, NF)
    x2 = np.broadcast_to(X, (NF, X.size)); d1, d2 = per(NF, 90, .085)(x2), per(NF, 90, .085)(x2); wr = per(NF, 70, .10)(x2)
    tw = -2 * np.pi * X[None] / (PIT / 1) * 1.0
    a = ph[:, None] + tw; q = np.clip(rr[:, None] * (1 + wr), 0, r * 1.12)
    y = cy[None] + q * np.cos(a) + d1; z = cz[None] + q * np.sin(a) + d2
    for i in range(NF): curves.append(np.stack([X, y[i], z[i]], 1)); rads.append(np.full(X.size, rng.uniform(.034, .064))); cols.append(rng.uniform())
# the loose ends that stand off it
NL = int(L * 3.6)
for i in range(NL):
    x0 = rng.uniform(0, L); a = rng.uniform(0, 2 * np.pi); le = rng.gamma(2.2, .95) + .5; m = 14; t = np.linspace(0, 1, m)
    dirx = rng.choice([-1, 1]) * rng.uniform(.35, 1.); rise = rng.uniform(.12, .62) * min(le, 3.2); cv = rng.normal(0, .5)
    rad = 1.30 + rise * t ** 1.5 * (1 - .25 * t); ang = a + dirx * t * le * .35 + cv * t * t
    x = x0 + dirx * le * t * .8; c = np.stack([x, rad * np.cos(ang), rad * np.sin(ang)], 1)
    for sh in (-L, 0, L):
        if c[:, 0].max() + sh > -L * .06 and c[:, 0].min() + sh < L * 1.06: curves.append(c + [sh, 0, 0]); rads.append(np.linspace(.032, .013, m) * rng.uniform(.8, 1.3)); cols.append(rng.uniform())
cu = bpy.data.hair_curves.new('twine'); cu.add_curves([len(c) for c in curves])
P = np.concatenate(curves).astype(np.float32); P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)      # blender: x right, z up, -y to the camera
cu.points.foreach_set('position', P.ravel()); cu.points.foreach_set('radius', np.concatenate(rads).astype(np.float32))
at = cu.attributes.new('tone', 'FLOAT', 'CURVE'); at.data.foreach_set('value', np.array(cols, np.float32))
ob = bpy.data.objects.new('twine', cu); s.collection.objects.link(ob)
m = bpy.data.materials.new('jute'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); n = nt.nodes.new
o = n('ShaderNodeOutputMaterial'); mix = n('ShaderNodeMixShader'); df = n('ShaderNodeBsdfDiffuse'); tr = n('ShaderNodeBsdfTranslucent'); mix2 = n('ShaderNodeMixShader'); gl = n('ShaderNodeBsdfAnisotropic') if hasattr(bpy.types, 'ShaderNodeBsdfAnisotropic') else n('ShaderNodeBsdfGlossy')
at = n('ShaderNodeAttribute'); at.attribute_name = 'tone'; rp = n('ShaderNodeValToRGB'); e = rp.color_ramp.elements
e[0].position = 0; e[0].color = (.30, .175, .075, 1); e[1].position = 1; e[1].color = (.84, .645, .39, 1); k = e.new(.45); k.color = (.60, .42, .225, 1)
nt.links.new(at.outputs['Fac'], rp.inputs['Fac'])
for b in (df, tr): nt.links.new(rp.outputs['Color'], b.inputs['Color'])
gl.inputs['Roughness'].default_value = .42; gl.inputs['Color'].default_value = (.9, .8, .62, 1)
mix.inputs['Fac'].default_value = .28; nt.links.new(df.outputs[0], mix.inputs[1]); nt.links.new(tr.outputs[0], mix.inputs[2])
mix2.inputs['Fac'].default_value = .07; nt.links.new(mix.outputs[0], mix2.inputs[1]); nt.links.new(gl.outputs[0], mix2.inputs[2]); nt.links.new(mix2.outputs[0], o.inputs['Surface'])
cu.materials.append(m)
exec(open(HERE + 'light.py').read()); lightup(s)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; HH = 7.2
W, H = int(round(L * PXMM)), int(round(HH * PXMM)); cam.ortho_scale = L if W >= H else HH
co = bpy.data.objects.new('c', cam); co.location = (L / 2, -50, 0); co.rotation_euler = (math.pi / 2, 0, 0); s.collection.objects.link(co); s.camera = co
s.render.resolution_x, s.render.resolution_y = W, H; s.cycles.samples = SPP; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 8
s.render.filepath = out; print('tile', L, 'mm', W, H, 'curves', len(curves), 'points', len(P)); bpy.ops.render.render(write_still=True)

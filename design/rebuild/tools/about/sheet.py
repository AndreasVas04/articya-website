# The screen of the open-air cinema on About: a bed sheet, 3.0 x 2.5 m, pegged to a rope between two poles, its lower corners tied to
# them. It hangs by cloth simulation, still has the creases it was folded along, and is rendered four times over, so that the page can
# give it any light: python sheet.py -- <pass> out.png <px wide> <samples>     (needs bpy; the cloth is kept beside `out`)
#   sun   in the last sun, from the left, and the sky; with its alpha
#   sky   an even white light from all round: how much of the evening reaches each place
#   beam  the projector's white light alone, from in front of it and below
#   mask  red the sheet, green the poles, blue the ropes and the pegs
import bpy, bmesh, numpy as np, math, sys, os, mathutils
mode, out, PX, SPP = sys.argv[-4], sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1])
SW, SH, TOP = 3.0, 2.5, 1.25                               # the sheet, and where its rope is; the middle of the sheet is the origin
s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
rng = np.random.default_rng(11)

# ── the cloth ──
NX, NZ = 180, 150; keep = os.path.join(os.path.dirname(os.path.abspath(out)), 'cloth.npy')
PEG = [-1.46, -.92, -.33, .28, .87, 1.46]
def sag(x): return TOP - .035 * (1 - (x / 1.75) ** 2)      # the rope between its poles
def grid(P):
    me = bpy.data.meshes.new('sheet'); q = [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NZ) for i in range(NX)]
    me.from_pydata([tuple(p) for p in P], [], q); uv = me.uv_layers.new(name='uv').data
    for l in me.loops: i = l.vertex_index; uv[l.index].uv = ((i % (NX + 1)) / NX, 1 - (i // (NX + 1)) / NZ)
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('sheet', me); s.collection.objects.link(ob); return ob
P0 = np.array([((i / NX - .5) * SW, 0, SH / 2 - j / NZ * SH) for j in range(NZ + 1) for i in range(NX + 1)])
if os.path.exists(keep): P = np.load(keep)
else:
    start = P0.copy(); start[:, 1] += .012 * np.sin(P0[:, 0] * 9 + 1) * (.4 + P0[:, 2] / SH) + .006 * np.sin(P0[:, 0] * 4.1 + P0[:, 2] * 3.3); start[:, 0] *= .985; ob = grid(start)
    vg = ob.vertex_groups.new(name='pin'); pin = {}
    for k, x in enumerate(PEG):
        for i in range(NX + 1):
            if abs((i / NX - .5) * SW - x) < .024:
                for j in (0, 1, 2): pin[j * (NX + 1) + i] = 1
    for c, i0 in ((-1, 0), (1, NX)):
        for j in range(NZ - 2, NZ + 1):
            for d in range(3): pin[j * (NX + 1) + abs(i0 - d)] = 2 * c
    for i in pin: vg.add([i], 1.0, 'REPLACE')
    # where they are held: under the pegs along the rope, and the lower corners drawn out and down
    ob.shape_key_add(name='a'); k = ob.shape_key_add(name='b')
    for i, w in pin.items():
        p = start[i].copy()
        if w == 1: p[2] = sag(p[0]) - .012 - (i // (NX + 1)) * SH / NZ; p[1] = 0
        else: p += np.array([.022 * np.sign(w), -.03, -.020])
        k.data[i].co = p
    k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=24)
    m = ob.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 7; c.mass = .25; c.tension_stiffness = 40; c.compression_stiffness = 40; c.shear_stiffness = 8; c.bending_stiffness = .35; c.tension_damping = 12; c.air_damping = 2.2; c.vertex_group_mass = 'pin'
    m.collision_settings.use_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = 130
    s.frame_start, s.frame_end = 1, 130
    for f in range(1, 131): s.frame_set(f)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); P = np.array([v.co for v in me.vertices])
    # what is left in it of the simulation's own grain goes, not what hangs from the pegs
    G = P.reshape(NZ + 1, NX + 1, 3); w = np.clip((np.arange(NZ + 1) - 4) / 10, 0, 1)[:, None]
    for _ in range(14): B = np.pad(G[..., 1], 1, mode='edge'); G[..., 1] += w * .5 * ((B[:-2, 1:-1] + B[2:, 1:-1] + B[1:-1, :-2] + B[1:-1, 2:]) / 4 - G[..., 1])
    P = G.reshape(-1, 3); np.save(keep, P); print('cloth', P.min(0), P.max(0)); bpy.data.objects.remove(ob)
sheet = grid(P); md = sheet.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = 2
if mode == 'cloth': sys.exit()

def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF']
# its creases, where it was folded in three and in four; its hems; and that it has been slept in
def height(w=3000, h=2500):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); x = xx / w * SW; y = yy / h * SH; z = np.zeros((h, w), np.float32)
    def soft(n, a): k = np.random.default_rng(n).normal(0, 1, (int(h / a) + 3, int(w / a) + 3)).astype(np.float32); import cv2; return cv2.resize(k, (w, h), interpolation=cv2.INTER_CUBIC)
    wob = soft(1, 160) * .004
    for i, c in enumerate((.75, 1.5, 2.25)): d = x - c + wob; z += (-1) ** i * np.exp(-(d / .006) ** 2) * .0011 * (.7 + .3 * soft(20 + i, 90)) + (-1) ** i * np.exp(-np.abs(d) / .05) * .0012
    for i, c in enumerate((.62, 1.25, 1.88)): d = y - c + wob; z += (-1) ** i * np.exp(-(d / .006) ** 2) * .0011 * (.7 + .3 * soft(30 + i, 90)) - (-1) ** i * np.exp(-np.abs(d) / .05) * .0010
    z += soft(3, 150) * .00050 + soft(4, 70) * .00006
    edge = np.minimum(np.minimum(x, SW - x), np.minimum(y, SH - y)); z += .0010 * (edge < .030) + .0007 * np.exp(-((edge - .030) / .0025) ** 2)
    return z
cot, nt, b = mat('cotton'); n = nt.nodes.new; lk = nt.links.new
im = bpy.data.images.new('h', 3000, 2500, float_buffer=True, is_data=True); H = height()[::-1]; px = np.ones((2500, 3000, 4), np.float32); px[..., :3] = ((H - H.min()) / (H.max() - H.min()))[..., None]; im.pixels.foreach_set(px.ravel())
tex = n('ShaderNodeTexImage'); tex.image = im; uvn = n('ShaderNodeUVMap'); uvn.uv_map = 'uv'; lk(uvn.outputs[0], tex.inputs[0]); bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = float(H.max() - H.min()); lk(tex.outputs['Color'], bp.inputs['Height'])
lk(bp.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .12
wsh = n('ShaderNodeTexNoise'); wsh.inputs['Scale'].default_value = 2.2; wsh.inputs['Detail'].default_value = 3; rp = n('ShaderNodeValToRGB'); lk(wsh.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position = .35; e[0].color = (.74, .715, .655, 1); e[1].position = .7; e[1].color = (.80, .785, .735, 1); lk(rp.outputs[0], b.inputs['Base Color'])
tr = n('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (.72, .66, .55, 1); mx = n('ShaderNodeMixShader'); mx.inputs[0].default_value = .24; lk(b.outputs[0], mx.inputs[1]); lk(tr.outputs[0], mx.inputs[2]); lk(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
sheet.data.materials.append(cot)

# ── the poles: two chestnut stakes, barked, not quite straight ──
def stake(x, lean, seed, r=.041):
    g = np.random.default_rng(seed); K, R = 260, 40; z = np.linspace(-2.6, TOP + .27, K); w = lambda f: np.interp(z, np.linspace(-2.6, TOP + .27, f), g.normal(0, 1, f)); bx, by = w(7) * .013 + lean * z, w(6) * .010 + .045; rr = r * (1.06 - .05 * (z + 2.6)) * (1 + .035 * w(24)); V = []; kn = [(g.uniform(-1.9, 1.2), g.uniform(0, 6.28)) for _ in range(5)]
    for i in range(K):
        for j in range(R):
            a = 2 * math.pi * j / R; q = rr[i] * (1 + .03 * math.sin(3 * a + seed) + sum(.24 * math.exp(-((z[i] - kz) / .03) ** 2 - ((math.atan2(math.sin(a - ka), math.cos(a - ka))) / .55) ** 2) for kz, ka in kn)); V.append((x + bx[i] + q * math.cos(a), by[i] + q * math.sin(a), z[i]))
    F = [(i * R + j, i * R + (j + 1) % R, (i + 1) * R + (j + 1) % R, (i + 1) * R + j) for i in range(K - 1) for j in range(R)] + [tuple(range((K - 1) * R, K * R))]
    me = bpy.data.meshes.new('stake'); me.from_pydata(V, [], F); [setattr(p, 'use_smooth', True) for p in me.polygons]; me.polygons[-1].use_smooth = False; ob = bpy.data.objects.new('stake', me); s.collection.objects.link(ob); return ob, (x + np.interp(TOP, z, bx), np.interp(TOP, z, by)), (x + np.interp(-SH / 2 - .06, z, bx), np.interp(-SH / 2 - .06, z, by))
wood, nt, b = mat('wood'); n = nt.nodes.new; lk = nt.links.new; tc = n('ShaderNodeTexCoord'); mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (26, 26, 2.6); lk(tc.outputs['Object'], mp.inputs[0]); q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 3; q.inputs['Detail'].default_value = 7; lk(mp.outputs[0], q.inputs[0])
rp = n('ShaderNodeValToRGB'); lk(q.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position = .36; e[0].color = (.060, .036, .020, 1); e[1].position = .68; e[1].color = (.27, .175, .098, 1); lk(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8; bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .006; lk(q.outputs[0], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
poles = [stake(-1.70, .008, 3), stake(1.70, -.010, 8)]
for o, *_ in poles: o.data.materials.append(wood)

# ── the ropes and the pegs ──
hemp, nt, b = mat('hemp'); n = nt.nodes.new; lk = nt.links.new; tc = n('ShaderNodeTexCoord'); wv = n('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 26; wv.bands_direction = 'DIAGONAL'; lk(tc.outputs['Object'], wv.inputs[0]); rp = n('ShaderNodeValToRGB'); lk(wv.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].color = (.20, .135, .07, 1); e[1].color = (.52, .40, .25, 1); lk(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9; bp = n('ShaderNodeBump'); bp.inputs['Distance'].default_value = .003; lk(wv.outputs[0], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
ropes = []
def rope(pts, r=.0075):
    cu = bpy.data.curves.new('rope', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; ob = bpy.data.objects.new('rope', cu); s.collection.objects.link(ob); ob.data.materials.append(hemp); ropes.append(ob)
xa, xb = poles[0][1], poles[1][1]
rope([(x, np.interp(x, [xa[0], -1.5, 1.5, xb[0]], [xa[1] - .05, 0, 0, xb[1] - .05]), sag(x) + (.02 if abs(x) > 1.6 else 0)) for x in np.linspace(xa[0], xb[0], 80)])
def coil(c, z, turns=4, r=.052, up=.016, seed=0): rope([(c[0] + r * math.cos(a), c[1] + r * math.sin(a) * 1.02, z + up * a / 6.283 + .004 * math.sin(a * 2.3 + seed)) for a in np.linspace(0, 6.283 * turns, 60 * turns)])
for c in (xa, xb): coil(c, TOP - .03); rope([(c[0] + .03 * math.sin(t * 3), c[1] - .056, TOP - .03 - t * .26) for t in np.linspace(0, 1, 20)], .006)
G = P.reshape(NZ + 1, NX + 1, 3)
for corner, c in ((G[-1, 1], poles[0][2]), (G[-1, -2], poles[1][2])): a = np.array(corner); e_ = np.array([c[0] - math.copysign(.03, c[0]), c[1] - .045, -SH / 2 - .10]); rope([tuple(a + (e_ - a) * t + np.array([0, 0, -.012 * math.sin(math.pi * t)])) for t in np.linspace(0, 1, 14)], .006); coil(c, -SH / 2 - .12, 3, .054, .015, 1)
pegm, nt, b = mat('peg'); b.inputs['Base Color'].default_value = (.56, .39, .21, 1); b.inputs['Roughness'].default_value = .6
pegs = []
for k, x in enumerate(PEG):
    for side in (-1, 1):
        me = bpy.data.meshes.new('peg'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('peg', me); s.collection.objects.link(ob); ob.scale = (.012, .011, .088); an = math.radians(6) * side; ob.rotation_euler = (an, math.radians([4, -3, 5, -6, 2, -4][k]), 0); ob.location = (x, .0085 * side + .002, sag(x) + .010); md = ob.modifiers.new('b', 'BEVEL'); md.width = .10; md.segments = 2; ob.data.materials.append(pegm); pegs.append(ob)

# ── the eye: a few steps back and a little lower, as who sits in front of it; and the light ──
W = 4.02; ASP = 3.38 / W; D = 9.0
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; cam.sensor_width = 36; cam.lens = 36 * D / W; co.location = (-.25, -D, -.55); co.rotation_euler = (math.radians(90), 0, 0); cam.shift_x = .25 / W; cam.shift_y = (.55 - .12) / W
s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = SPP; s.cycles.use_adaptive_sampling = False; s.cycles.use_denoising = mode != 'mask'; s.cycles.max_bounces = 5
s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; s.render.filter_size = 1.2
s.render.resolution_x = PX; s.render.resolution_y = round(PX * ASP); s.render.resolution_percentage = 100
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
def sun(d, e, c, a=.012): l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.angle = a; l.color = c; o = bpy.data.objects.new('sun', l); s.collection.objects.link(o); o.rotation_euler = mathutils.Vector(d).normalized().to_track_quat('Z', 'Y').to_euler()
if mode == 'sun': bg.inputs[0].default_value = (.42, .58, .92, 1); bg.inputs[1].default_value = .42; sun((-.80, -.50, .30), 4.3, (1, .70, .40))
elif mode == 'sky': bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
elif mode == 'beam':
    bg.inputs[1].default_value = 0; l = bpy.data.lights.new('beam', 'SPOT'); l.energy = 1950; l.spot_size = math.radians(40); l.spot_blend = .15; l.shadow_soft_size = .05; o = bpy.data.objects.new('beam', l); s.collection.objects.link(o); o.location = (-1.5, -7.6, -1.25); o.rotation_euler = (mathutils.Vector(o.location) - mathutils.Vector((0, 0, 0))).to_track_quat('Z', 'Y').to_euler()
else:
    bg.inputs[1].default_value = 0; s.cycles.samples = 48
    for obs, c in (([sheet], (1, 0, 0)), ([p[0] for p in poles], (0, 1, 0)), (ropes + pegs, (0, 0, 1))):
        m = bpy.data.materials.new('id'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*c, 1); o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], o_.inputs[0])
        for o in obs: o.data.materials.clear(); o.data.materials.append(m)
s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('done', mode)

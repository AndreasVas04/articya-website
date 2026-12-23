# The whole of About's open-air cinema, in one light at a time.
#   python scene.py -- <what> <light> out <px wide> <samples> [x0 x1 y0 y1]
# what:  rig (the sheet, its poles, ropes, pegs and bulbs) | rows (the chairs) | projector
# light: sun (the last of it, from the left, and the sky; colour, with alpha) | sky (even and white, from all round) | screen (what the
#        sheet gives back while a picture is on it) | bulbs | lamp (the projector's own) | beam (what the projector throws on the sheet)
#        | dye (no light: what colour everything is) | ray (where on the film each place of the sheet is lit from) | mask
# Lengths are metres, the middle of the sheet is the origin, y goes away from us. Needs bpy; the cloths are kept beside this file.
import bpy, bmesh, numpy as np, math, mathutils, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import chairs, projector, extras, stage
Vec = mathutils.Vector; T = mathutils.Matrix
a = sys.argv[sys.argv.index('--') + 1:]; what, light, out, PX, SPP = a[0], a[1], a[2], int(a[3]), int(a[4])
from crop import CROP
x0, x1, y0, y1 = (float(v) for v in a[5:9]) if len(a) > 5 else CROP[what]
s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
SH = np.load(os.path.join(HERE, 'sheet.npy'))
sheet, wood, rope, pegs = stage.build(s, SH)
glass, wires, opal, at = extras.bulbs(s, None)
row = chairs.rows(s)
P, mats = projector.build(s)
M = T.Translation((-.24, -4.80, chairs.GROUND)) @ T.Rotation(math.radians(5), 4, 'Z')
row += extras.blanket(s, M)
row += extras.plane(s, T.Translation((-.985, -5.000, chairs.GROUND + .906)) @ T.Rotation(math.radians(-62), 4, 'Z') @ T.Rotation(math.radians(9), 4, 'X') @ T.Rotation(math.radians(24), 4, 'Y'))
proj = [o for k in P.values() for o in k]; rig = [sheet] + wood + rope + pegs + glass + wires
me = bpy.data.meshes.new('ground'); me.from_pydata([(-9, -8.6, -1.8), (9, -8.6, -1.8), (9, 1.2, -1.8), (-9, 1.2, -1.8)], [], [(0, 1, 2, 3)]); gr = bpy.data.objects.new('ground', me); s.collection.objects.link(gr); m, nt, p = chairs.node_mat('ground'); p.inputs['Base Color'].default_value = (.20, .17, .09, 1); p.inputs['Roughness'].default_value = 1; me.materials.append(m); gr.visible_camera = False
# only what was asked for is seen; the rest is there all the same, for its shade and the light it gives back
seen = {'rig': rig, 'rows': row, 'projector': proj}[what]
for o in rig + row + proj: o.visible_camera = o in seen
D = 9.0; W = x1 - x0; ASP = (y1 - y0) / W
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'; cam.lens = 36 * D / W; co.location = (-.25, -D, -.55); co.rotation_euler = (math.radians(90), 0, 0); cam.shift_x = ((x0 + x1) / 2 + .25) / W; cam.shift_y = ((y0 + y1) / 2 + .55) / W
R = s.render; R.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = False; c.use_denoising = True; c.max_bounces = 6; c.transparent_max_bounces = 8; R.film_transparent = True; R.filter_size = 1.2
s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; R.resolution_x = PX; R.resolution_y = round(PX * ASP); R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.image_settings.color_depth = '16'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[1].default_value = 0
def lamp(kind, name, e, **k):
    l = bpy.data.lights.new(name, kind); l.energy = e; o = bpy.data.objects.new(name, l); s.collection.objects.link(o)
    for q, v in k.items(): setattr(l, q, v)
    return o
def plainly(colour):
    """every material gives only its own colour, or the one colour(name, node tree) says"""
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; ou = nt.nodes.get('Material Output') or next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None); p = nt.nodes.get('Principled BSDF')
        if ou is None: continue
        em = nt.nodes.new('ShaderNodeEmission'); colour(m, nt, p, em); nt.links.new(em.outputs[0], ou.inputs[0])
if light == 'sun':
    bg.inputs[0].default_value = (.42, .58, .92, 1); bg.inputs[1].default_value = .42; o = lamp('SUN', 'sun', 4.6, angle=.012, color=(1, .76, .49)); o.rotation_euler = Vec((-.80, -.50, .30)).normalized().to_track_quat('Z', 'Y').to_euler()
elif light == 'sky': bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
elif light == 'screen': o = lamp('AREA', 'screen', 260, shape='RECTANGLE', size=2.7, size_y=2.2); o.location = (0, -.07, -.03); o.rotation_euler = (math.radians(-90), 0, 0); o.visible_camera = False
elif light == 'bulbs':
    for b in at: o = lamp('POINT', 'b', 1.0, shadow_soft_size=.030, color=(1, 1, 1)); o.location = b
    for o in glass: o.visible_shadow = False
elif light == 'lamp': e = mats['glow'].node_tree.nodes['Emission'].inputs; e[0].default_value = (1, 1, 1, 1); e[1].default_value = 14
elif light in ('beam', 'ray'):
    F = T.Translation(projector.AT) @ T.Rotation(-projector.TURN, 4, 'Z'); L = F @ Vec(projector.LENS)
    if light == 'beam': o = lamp('SPOT', 'beam', 1500, spot_size=math.radians(62), spot_blend=.12, shadow_soft_size=.004); o.location = L; o.rotation_euler = (L - Vec((0, 0, 0))).to_track_quat('Z', 'Y').to_euler(); [setattr(o_, 'visible_shadow', False) for o_ in proj + glass + wires + row]
    else:
        def ray(m, nt, p, em):
            # where the ray from the lens through this place meets the flat plane the sheet would be, as a share of 4 x 4 m about its middle
            n, l = nt.nodes.new, nt.links.new; g = n('ShaderNodeNewGeometry'); v = n('ShaderNodeVectorMath'); v.operation = 'SUBTRACT'; l(g.outputs['Position'], v.inputs[0]); v.inputs[1].default_value = L; q = n('ShaderNodeSeparateXYZ'); l(v.outputs[0], q.inputs[0]); k = n('ShaderNodeMath'); k.operation = 'DIVIDE'; k.inputs[0].default_value = -L.y; l(q.outputs[1], k.inputs[1]); u = n('ShaderNodeVectorMath'); u.operation = 'SCALE'; l(v.outputs[0], u.inputs[0]); l(k.outputs[0], u.inputs['Scale']); f = n('ShaderNodeVectorMath'); f.operation = 'ADD'; l(u.outputs[0], f.inputs[0]); f.inputs[1].default_value = L
            r = n('ShaderNodeVectorMath'); r.operation = 'MULTIPLY_ADD'; l(f.outputs[0], r.inputs[0]); r.inputs[1].default_value = (.25, 0, .25); r.inputs[2].default_value = (.5, 0, .5); l(r.outputs[0], em.inputs[0])
        plainly(ray); c.use_denoising = False; c.max_bounces = 0
elif light == 'dye':
    def dye(m, nt, p, em):
        i = p.inputs['Base Color'] if p else None
        if i is None: em.inputs[0].default_value = (0, 0, 0, 1)
        elif i.links: nt.links.new(i.links[0].from_socket, em.inputs[0])
        else: em.inputs[0].default_value = i.default_value
    plainly(dye); c.use_denoising = False; c.max_bounces = 0
elif light == 'mask':
    ids = {id(m): k for k, o_ in (('r', [sheet]), ('b', glass)) for o in o_ for m in o.data.materials}
    plainly(lambda m, nt, p, em: setattr(em.inputs[0], 'default_value', {'r': (1, 0, 0, 1), 'b': (0, 0, 1, 1)}.get(ids.get(id(m)), (0, 1, 0, 1)))); c.use_denoising = False; c.max_bounces = 0
if light in ('ray', 'dye', 'mask'): s.view_settings.view_transform = 'Raw'
if light == 'ray': R.image_settings.file_format = 'OPEN_EXR'; R.image_settings.color_mode = 'RGBA'; R.image_settings.color_depth = '32'
if os.environ.get('BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'])
R.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('done', what, light)
if light == 'sun' and what == 'rig':                       # the numbers the page needs, in shares of this picture
    def share(v): d = v.y + D; X = -.25 + (v.x + .25) * D / d; Z = -.55 + (v.z + .55) * D / d; return round((X - x0) / W, 4), round((y1 - Z) / (y1 - y0), 4)
    print('BULBS', [share(b) for b in at])
if light == 'sun' and what == 'projector':                 # where its reels are, for the page to turn them: a place on one, and a metre along, up and across it, on the sheet's plane
    def flat(v): d = v.y + D; return np.array([-.25 + (v.x + .25) * D / d, -.55 + (v.z + .55) * D / d])
    F = T.Translation(projector.AT) @ T.Rotation(-projector.TURN, 4, 'Z')
    for n, c0, r in projector.REELS: o = flat(F @ (c0 + Vec((.0101, 0, 0)))); print('REEL', n, r, [[round(float(q), 4) for q in v] for v in (o, (flat(F @ (c0 + Vec((.0101, .1, 0)))) - o) * 10, (flat(F @ (c0 + Vec((.0101, 0, .1)))) - o) * 10, (flat(F @ (c0 + Vec((.1101, 0, 0)))) - o) * 10)])
    print('LENS', flat(F @ Vec(projector.LENS)))

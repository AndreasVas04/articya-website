# The screen: a cotton sheet pegged to a rope between two chestnut stakes, its lower corners tied to them. A module: build(s, G) puts it
# into a scene; G is the cloth as cloth.py let it hang.
import bpy, bmesh, numpy as np, math, cv2
from chairs import node_mat, put
SW, SH, TOP = 3.0, 2.5, 1.25
PEG = np.array([-1.47, -.95, -.36, .25, .86, 1.47])
def sag(x): return TOP - .035 * (1 - (x / 1.75) ** 2)

def height(w=3000, h=2500):
    """What the cloth has of its own: its hems, and the least unevenness of cotton that has been washed (m). No creases and no pleats."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); x = xx / w * SW; y = yy / h * SH
    def soft(n, a): k = np.random.default_rng(n).normal(0, 1, (int(h / a) + 3, int(w / a) + 3)).astype(np.float32); return cv2.resize(k, (w, h), interpolation=cv2.INTER_CUBIC)
    z = soft(3, 420) * .00060 + soft(4, 90) * .00003
    edge = np.minimum(np.minimum(x, SW - x), np.minimum(y, SH - y)); z += .0011 * (edge < .032) + .0008 * np.exp(-((edge - .032) / .0025) ** 2)
    return z

def build(s, G):
    NZ, NX = G.shape[0] - 1, G.shape[1] - 1
    me = bpy.data.meshes.new('sheet'); me.from_pydata([tuple(p) for p in G.reshape(-1, 3)], [], [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NZ) for i in range(NX)]); uv = me.uv_layers.new(name='uv').data
    for l in me.loops: i = l.vertex_index; uv[l.index].uv = ((i % (NX + 1)) / NX, 1 - (i // (NX + 1)) / NZ)
    cot, nt, b = node_mat('cotton'); n, lk = nt.nodes.new, nt.links.new
    im = bpy.data.images.new('h', 3000, 2500, float_buffer=True, is_data=True); H = height()[::-1]; px = np.ones((2500, 3000, 4), np.float32); px[..., :3] = ((H - H.min()) / (H.max() - H.min()))[..., None]; im.pixels.foreach_set(px.ravel())
    tex = n('ShaderNodeTexImage'); tex.image = im; u = n('ShaderNodeUVMap'); u.uv_map = 'uv'; lk(u.outputs[0], tex.inputs[0]); bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = float(H.max() - H.min()); lk(tex.outputs['Color'], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .12; b.inputs['Sheen Weight'].default_value = .1
    ws = n('ShaderNodeTexNoise'); ws.inputs['Scale'].default_value = 2.2; ws.inputs['Detail'].default_value = 4; rp = n('ShaderNodeValToRGB'); lk(ws.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position = .35; e[0].color = (.745, .725, .670, 1); e[1].position = .7; e[1].color = (.815, .800, .755, 1); lk(rp.outputs[0], b.inputs['Base Color'])
    tr = n('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (.72, .66, .55, 1); mx = n('ShaderNodeMixShader'); mx.inputs[0].default_value = .22; lk(b.outputs[0], mx.inputs[1]); lk(tr.outputs[0], mx.inputs[2]); lk(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    sheet = put(s, me, 'sheet', cot, __import__('mathutils').Matrix.Identity(4), True, sub=2)

    # the poles: two chestnut stakes, barked, not quite straight
    wood, nt, b = node_mat('wood'); n, lk = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord'); mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (26, 26, 2.6); lk(tc.outputs['Object'], mp.inputs[0]); q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 3; q.inputs['Detail'].default_value = 8; lk(mp.outputs[0], q.inputs[0])
    rp = n('ShaderNodeValToRGB'); lk(q.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position = .36; e[0].color = (.075, .048, .030, 1); e[1].position = .68; e[1].color = (.31, .215, .130, 1); lk(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; bp = n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .007; lk(q.outputs[0], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
    def stake(x, lean, seed, r=.041):
        g = np.random.default_rng(seed); K, R = 260, 40; z = np.linspace(-1.95, TOP + .27, K); w = lambda f: np.interp(z, np.linspace(-1.95, TOP + .27, f), g.normal(0, 1, f)); bx, by = w(7) * .013 + lean * z, w(6) * .010 + .045; rr = r * (1.06 - .05 * (z + 2.6)) * (1 + .035 * w(24)); V = []; kn = [(g.uniform(-1.7, 1.2), g.uniform(0, 6.28)) for _ in range(5)]
        for i in range(K):
            for j in range(R): an = 2 * math.pi * j / R; q = rr[i] * (1 + .03 * math.sin(3 * an + seed) + sum(.24 * math.exp(-((z[i] - kz) / .03) ** 2 - ((math.atan2(math.sin(an - ka), math.cos(an - ka))) / .55) ** 2) for kz, ka in kn)); V.append((x + bx[i] + q * math.cos(an), by[i] + q * math.sin(an), z[i]))
        me = bpy.data.meshes.new('stake'); me.from_pydata(V, [], [(i * R + j, i * R + (j + 1) % R, (i + 1) * R + (j + 1) % R, (i + 1) * R + j) for i in range(K - 1) for j in range(R)] + [tuple(range((K - 1) * R, K * R))]); [setattr(p, 'use_smooth', True) for p in me.polygons]; me.polygons[-1].use_smooth = False
        ob = bpy.data.objects.new('stake', me); s.collection.objects.link(ob); me.materials.append(wood); foot = float(G[-1, 0, 2]) - .02; return ob, (x + np.interp(TOP, z, bx), np.interp(TOP, z, by)), (x + np.interp(foot, z, bx), np.interp(foot, z, by))
    poles = [stake(-1.70, .008, 3), stake(1.70, -.010, 8)]

    # the ropes and the pegs
    hemp, nt, b = node_mat('hemp'); n, lk = nt.nodes.new, nt.links.new; tc = n('ShaderNodeTexCoord'); wv = n('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 26; wv.bands_direction = 'DIAGONAL'; lk(tc.outputs['Object'], wv.inputs[0]); rp = n('ShaderNodeValToRGB'); lk(wv.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].color = (.20, .135, .07, 1); e[1].color = (.52, .40, .25, 1); lk(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9; bp = n('ShaderNodeBump'); bp.inputs['Distance'].default_value = .003; lk(wv.outputs[0], bp.inputs['Height']); lk(bp.outputs[0], b.inputs['Normal'])
    ropes = []
    def rope(pts, r=.0075):
        cu = bpy.data.curves.new('rope', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for p, q in zip(sp.points, pts): p.co = (*q, 1)
        cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; ob = bpy.data.objects.new('rope', cu); s.collection.objects.link(ob); cu.materials.append(hemp); ropes.append(ob)
    xa, xb = poles[0][1], poles[1][1]
    rope([(x, np.interp(x, [xa[0], -1.5, 1.5, xb[0]], [xa[1] - .05, 0, 0, xb[1] - .05]), sag(x) + (.02 if abs(x) > 1.6 else 0)) for x in np.linspace(xa[0], xb[0], 80)])
    def coil(c, z, turns=4, r=.052, up=.016, seed=0): rope([(c[0] + r * math.cos(an), c[1] + r * math.sin(an) * 1.02, z + up * an / 6.283 + .004 * math.sin(an * 2.3 + seed)) for an in np.linspace(0, 6.283 * turns, 60 * turns)])
    for c in (xa, xb): coil(c, TOP - .03); rope([(c[0] + .03 * math.sin(t * 3), c[1] - .056, TOP - .03 - t * .26) for t in np.linspace(0, 1, 20)], .006)
    for corner, c in ((G[-1, 1], poles[0][2]), (G[-1, -2], poles[1][2])): z = float(corner[2]); an = np.array(corner); e_ = np.array([c[0] - math.copysign(.03, c[0]), c[1] - .045, z - .02]); rope([tuple(an + (e_ - an) * t + np.array([0, 0, -.012 * math.sin(math.pi * t)])) for t in np.linspace(0, 1, 14)], .006); coil(c, z - .045, 3, .054, .015, 1)
    pegm, nt, b = node_mat('peg'); b.inputs['Base Color'].default_value = (.56, .39, .21, 1); b.inputs['Roughness'].default_value = .6; pegs = []
    X = (np.arange(NX + 1) / NX - .5) * SW
    for k, x0 in enumerate(PEG):
        i = int(np.argmin(np.abs(X - x0))); x = float(G[1, i, 0])
        for side in (-1, 1):
            me = bpy.data.meshes.new('peg'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('peg', me); s.collection.objects.link(ob); ob.scale = (.012, .011, .088); an = math.radians(6) * side; ob.rotation_euler = (an, math.radians([4, -3, 5, -6, 2, -4][k]), 0); ob.location = (x, .0085 * side + .002, sag(x) + .010); md = ob.modifiers.new('b', 'BEVEL'); md.width = .10; md.segments = 2; me.materials.append(pegm); pegs.append(ob)
    return sheet, [p[0] for p in poles], ropes, pegs

# The sheet of About's open-air cinema, let hang: a cotton double sheet, 3.0 x 2.5 m, pegged along a rope with some of its width to spare,
# its lower corners tied to the poles. python cloth.py -- hung.npy .026 7   (needs bpy; four minutes). smooth.py makes of it the one shown.
import bpy, numpy as np, sys, time
a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; SPARE = float(a[1]) if len(a) > 1 else .045; SEED = int(a[2]) if len(a) > 2 else 4
SW, SH, TOP = 3.0, 2.5, 1.25; NX, NZ = 240, 200
PEG = np.array([-1.47, -.95, -.36, .25, .86, 1.47])                         # where on its hem each peg is (m from its middle)
s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
rng = np.random.default_rng(SEED)
X = (np.arange(NX + 1) / NX - .5) * SW; Z = SH / 2 - np.arange(NZ + 1) / NZ * SH
P0 = np.array([(x, 0, z) for z in Z for x in X])
def wave(n, lo, hi, amp): return sum(amp / k ** .5 * np.sin(rng.uniform(lo, hi) * P0[:, 0] + rng.uniform(-1.2, 1.2) * P0[:, 2] + rng.uniform(0, 6.28)) for k in range(1, n + 1))
start = P0.copy(); start[:, 1] = wave(6, 3, 16, .004)
me = bpy.data.meshes.new('sheet'); q = [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NZ) for i in range(NX)]
me.from_pydata([tuple(p) for p in start], [], q); ob = bpy.data.objects.new('sheet', me); s.collection.objects.link(ob)
def sag(x): return TOP - .035 * (1 - (x / 1.75) ** 2)
held = {}
# the pegs are not evenly set: how much each stretch between two of them has to spare
share = rng.dirichlet(np.ones(len(PEG) - 1) * 9); gaps = np.diff(PEG) - SPARE * SW * share; at = np.concatenate([[0], np.cumsum(gaps)]); at -= at[-1] / 2; at = at + rng.normal(0, .003, len(at))
for k, x in enumerate(PEG):
    for i in range(NX + 1):
        if abs(X[i] - x) < .016:
            for j in (0, 1, 2): held[j * (NX + 1) + i] = np.array([at[k] + (X[i] - x), 0, sag(at[k]) - .012 - j * SH / NZ])
half = at[-1]
for c, i0 in ((-1, 0), (1, NX)):
    for j in range(NZ - 2, NZ + 1):
        for d in range(3):
            i = abs(i0 - d); held[j * (NX + 1) + i] = np.array([c * (half + .052) - c * (d * SW / NX), -.03, Z[j] - .040])
vg = ob.vertex_groups.new(name='pin'); vg.add(list(held), 1.0, 'REPLACE')
ob.shape_key_add(name='a'); k = ob.shape_key_add(name='b')
for i, p in held.items(): k.data[i].co = p
k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=45)
m = ob.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 7; c.mass = .16; c.tension_stiffness = 22; c.compression_stiffness = 22; c.shear_stiffness = 4; c.bending_stiffness = .06; c.tension_damping = 6; c.compression_damping = 6; c.shear_damping = 4; c.bending_damping = .5; c.air_damping = 2.0; c.vertex_group_mass = 'pin'
m.collision_settings.use_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = 140; s.frame_start, s.frame_end = 1, 140
t0 = time.time()
for f in range(1, 141): s.frame_set(f)
ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh(); P = np.array([v.co for v in em.vertices])
G = P.reshape(NZ + 1, NX + 1, 3)
for _ in range(3): B = np.pad(G[..., 1], 1, mode='edge'); G[3:, :, 1] += (.5 * ((B[:-2, 1:-1] + B[2:, 1:-1] + B[1:-1, :-2] + B[1:-1, 2:]) / 4 - G[..., 1]))[3:]
np.save(out, G); print('cloth %.0f s, depth %.3f to %.3f, bottom %.3f to %.3f, sides %.3f %.3f' % (time.time() - t0, G[..., 1].min(), G[..., 1].max(), G[-1, :, 2].min(), G[-1, :, 2].max(), G[:, 0, 0].min(), G[:, -1, 0].max()))

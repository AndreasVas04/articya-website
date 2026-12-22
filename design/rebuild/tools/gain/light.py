# The light of IMG_3004, for all that is rendered to stand in it: a sun at the left, a third of the way up, a little on our
# side; a blue sky, a green-brown ground. Run inside twine.py, peg.py and knot.py (exec), which have bpy.
import mathutils
SUN = (-.70, .47, -.54)     # towards the sun: x right, z up, y away from the camera (so -y is our side)
def lightup(s, sun=5.0, sky=.92):
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_adaptive_sampling = False; s.cycles.use_denoising = False
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    s.render.filter_size = 1.2
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.angle = .012; l.color = (1, .90, .74); o = bpy.data.objects.new('sun', l); s.collection.objects.link(o)
    d = mathutils.Vector((SUN[0], SUN[2], SUN[1])).normalized(); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); n = nt.nodes.new
    out = n('ShaderNodeOutputWorld'); bg = n('ShaderNodeBackground'); tc = n('ShaderNodeTexCoord'); sp = n('ShaderNodeSeparateXYZ'); rp = n('ShaderNodeValToRGB'); mr = n('ShaderNodeMapRange')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], mr.inputs['Value']); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1
    nt.links.new(mr.outputs[0], rp.inputs['Fac']); e = rp.color_ramp.elements
    e[0].position = 0; e[0].color = (.055, .065, .03, 1); e[1].position = 1; e[1].color = (.16, .34, .80, 1)
    for p, c in ((.46, (.10, .115, .05, 1)), (.52, (.62, .78, .95, 1)), (.66, (.30, .52, .95, 1))): k = e.new(p); k.color = c
    nt.links.new(rp.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = sky; nt.links.new(bg.outputs[0], out.inputs['Surface'])

# Shared helpers for rendering game artwork in Blender without opening its window.
import bpy, math, random
from mathutils import Vector

def fresh(w, h, samples=96, fill=.7, fill_colour=(.75, .87, 1), sun=3.4, sun_colour=(1, .87, .7), sun_dir=(52, 0, -38), exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type = 'METAL'; p.get_devices()
        for d in p.devices: d.use = d.type == 'METAL'
        s.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
    s.cycles.samples = samples; s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    for v in ('Khronos PBR Neutral', 'Standard'):
        try: s.view_settings.view_transform = v; break
        except TypeError: pass
    s.view_settings.exposure = exposure
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True
    bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (*fill_colour, 1); bg.inputs[1].default_value = fill
    if sun:
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.color = sun_colour; l.angle = .12
        o = bpy.data.objects.new('sun', l); o.rotation_euler = [math.radians(a) for a in sun_dir]; s.collection.objects.link(o)
    return s

def camera(at, look, ortho=None, lens=70):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o)
    o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    else: c.lens = lens
    c.clip_end = 1000
    bpy.context.scene.camera = o

def lamp(at, energy, colour=(1, 1, 1), size=1):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = energy; l.color = colour; l.size = size
    o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)

def lin(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c], 1)

def mat(colour, rough=.6, grain=0, scale=40, coat=0, sheen=0, glow=0, sss=0, metal=0, vary=0, kind='NOISE', stretch=None):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree
    b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); i = b.inputs
    c = lin(colour); i['Base Color'].default_value = c; i['Roughness'].default_value = rough; i['Metallic'].default_value = metal
    i['Coat Weight'].default_value = coat; i['Sheen Weight'].default_value = sheen; i['Subsurface Weight'].default_value = sss
    if sss: i['Subsurface Radius'].default_value = (.3, .25, .2)
    if glow: i['Emission Color'].default_value = c; i['Emission Strength'].default_value = glow
    if grain or vary:
        co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); t.links.new(co.outputs['Object'], mp.inputs[0])
        if stretch: mp.inputs['Scale'].default_value = stretch
        n = t.nodes.new('ShaderNodeTexWave' if kind == 'WAVE' else 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; t.links.new(mp.outputs[0], n.inputs['Vector'])
        if kind == 'WAVE': n.inputs['Distortion'].default_value = 3
        else: n.inputs['Detail'].default_value = 6
        fac = next(o for o in n.outputs if o.name in ('Fac', 'Factor'))
        if grain:
            bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = grain; bu.inputs['Distance'].default_value = .02
            t.links.new(fac, bu.inputs['Height']); t.links.new(bu.outputs[0], i['Normal'])
        if vary:
            r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7
            r.color_ramp.elements[0].color = (*[v * (1 - vary) for v in c[:3]], 1); r.color_ramp.elements[1].color = (*[min(1, v * (1 + vary * .6)) for v in c[:3]], 1)
            t.links.new(fac, r.inputs[0]); t.links.new(r.outputs[0], i['Base Color'])
    return m

def mesh(verts, faces, mats, index=None, smooth=True):
    me = bpy.data.meshes.new('m'); me.from_pydata(verts, [], faces)
    for m in (mats if isinstance(mats, list) else [mats]): me.materials.append(m)
    if index: me.polygons.foreach_set('material_index', index)
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); me.update()
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); return o

def lathe(profile, n, colour_of, mats, wobble=lambda a, z: 1):
    vs, fs, ix = [], [], []
    for r, z in profile:
        for k in range(n):
            a = k / n * math.tau; q = r * wobble(a, z); vs.append((q * math.cos(a), q * math.sin(a), z))
    for j in range(len(profile) - 1):
        for k in range(n):
            fs.append((j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k)); ix.append(colour_of(j, k))
    return mesh(vs, fs, mats, ix)

def ball(at, r, m, scale=(1, 1, 1), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=at); o = bpy.context.object
    o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def tube(points, r, m, closed=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True
    s = c.splines.new('POLY'); s.points.add(len(points) - 1)
    for p, q in zip(s.points, points): p.co = (*q, 1)
    s.use_cyclic_u = closed; c.materials.append(m)
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); return o

def box(at, size, m, bevel=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4
    o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(angle=.6); return o

def cone(at, r1, r2, h, m, n=32, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r1, radius2=r2, depth=h, location=at, rotation=rot); o = bpy.context.object
    o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(angle=.9); return o

def words(text, font, front, side, size=1, deep=.1, bevel=.03, rot=(90, 0, 0), at=(0, 0, 0)):
    c = bpy.data.curves.new('w', 'FONT'); c.body = text; c.font = bpy.data.fonts.load(font); c.size = size; c.extrude = deep
    c.bevel_depth = bevel; c.bevel_resolution = 6; c.offset = -bevel * .8; c.space_character = 1.06; c.resolution_u = 16; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    c.materials.append(front)
    o = bpy.data.objects.new('w', c); o.location = at; o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.scene.collection.objects.link(o)
    return o

def cotton(blobs, m, voxel=.05, rough=.07, seed=0):
    random.seed(seed); obs = [ball(p, r, m, seg=24) for *p, r in blobs]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 12
    for size, k in ((.5, rough * 1.5), (.16, rough * .55)):
        t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = size; t.noise_depth = 4
        d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = k; d.texture_coords = 'GLOBAL'
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 3
    bpy.ops.object.shade_smooth(); return o

def shoot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

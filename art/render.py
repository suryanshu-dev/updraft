# blender -b -P art/render.py -- balloon land ...   (no names: everything)
import sys, os, math, random
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
from kit import *
FONT = here + '/../node_modules/@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2'
RED, CREAM, NAVY, GOLD = '#cf3a22', '#f6e7c8', '#1d315e', '#e5a93a'

def balloon():
    fresh(760, 1120, 160); camera((0, -20, .35), (0, 0, -.55), ortho=5.5); lamp((-4, -5, 4), 160, (1, .9, .75), 3)
    cloth = [mat(c, .75, .35, 90, sheen=.4, vary=.06) for c in (RED, CREAM, NAVY, GOLD)]
    pts = [(.42, -1.72), (.62, -1.35), (.98, -.85), (1.38, -.25), (1.66, .4), (1.72, .95), (1.56, 1.45), (1.18, 1.86), (.62, 2.1), (.02, 2.17)]
    prof = []
    for i in range(len(pts) - 1): # smooth the outline through the points
        p = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]]
        for s in range(12):
            t = s / 12; prof.append(tuple(.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3) for a in (0, 1)))
    prof.append(pts[-1]); G, S = 16, 14
    def colour(j, k):
        z = prof[j][1]; g = (k // S) % 2
        if z > 1.93: return 3
        if .62 < z < .98: return 2 if (k // S) % 2 else 1
        if .5 < z < .62 or .98 < z < 1.1: return 3
        return g
    lathe(prof, G * S, colour, cloth, lambda a, z: .945 + .055 * abs(math.sin(a * G / 2)) ** .55 + .006 * math.sin(z * 23 + a * 5))
    lathe([(.42, -1.7), (.36, -1.8), (.35, -1.95), (.39, -2.02)], 96, lambda j, k: 2, cloth)
    rope = mat('#c9a470', .9, .6, 60); wick = mat('#b0793f', .7, .5, 30, vary=.3); dark = mat('#5d3518', .55, .3, 30)
    for a in (45, 135, 225, 315): a = math.radians(a); tube([(.4 * math.cos(a), .4 * math.sin(a), -1.9), (.4 * math.cos(a), .4 * math.sin(a), -2.5)], .016, rope)
    steel = mat('#8d8f93', .3, metal=1); cone((0, 0, -2.16), .12, .08, .16, steel); tube([(-.3, 0, -2.26), (.3, 0, -2.26)], .02, steel)
    def loop(r, z, n=72, wave=0):
        out = []
        for k in range(n):
            a = k / n * math.tau; c, s = math.cos(a), math.sin(a); q = r / (abs(c) ** 5 + abs(s) ** 5) ** .2 + wave * math.sin(k * math.pi / 2 + z * 60)
            a += math.pi / 7; out.append((q * math.cos(a), q * math.sin(a), z))
        return out
    for i in range(10): z = -3.02 + i * .056; tube(loop(.37 + i * .006, z, wave=.012 * (-1) ** i), .034, wick, True)
    tube(loop(.445, -2.46), .05, dark, True); tube(loop(.38, -3.05), .045, dark, True)
    for k in range(12): p = loop(.42, 0, 12)[k]; tube([(p[0], p[1], -3.03), (p[0] * 1.06, p[1] * 1.06, -2.48)], .018, dark)
    for x in (-.36, .2): tube([(x, -.47, -2.5), (x, -.5, -2.68)], .012, rope); ball((x, -.52, -2.8), .1, mat('#d8bd8a', .9, .5, 40), (.85, .8, 1.25)) # sandbags
    fur, pale, black = mat('#b5642c', .9, .4, 60, sheen=.6), mat('#f3dfc2', .9), mat('#15110d', .2) # a small fox looking out
    ball((.02, -.16, -2.26), .17, fur); ball((.02, -.3, -2.31), .085, pale, (1, .9, .75)); ball((.02, -.385, -2.285), .025, black)
    for k in (-1, 1): cone((.02 + k * .105, -.12, -2.08), .062, .005, .16, fur, rot=(0, k * .3, 0)); ball((.02 + k * .066, -.305, -2.225), .02, black)
    tube([(.02 + .15 * math.cos(a / 12 * math.tau), -.13 + .15 * math.sin(a / 12 * math.tau), -2.41) for a in range(12)], .045, cloth[0], True)

def cloud(n):
    def go():
        fresh(900, 520, 96, fill=.95, sun=3); camera((0, -20, 1), (0, 0, .55), ortho=4.6)
        random.seed(n * 7 + 1); w = (1.5, 1.15, 1.75)[n]; b = []
        for i in range(26):
            x = random.uniform(-w, w); top = (1 - (x / w) ** 2) * (.95, .8, .6)[n]; b.append((x, random.uniform(-.35, .35), random.uniform(0, max(.05, top)), random.uniform(.28, .5)))
        cotton(b, mat('#ffffff', 1, .5, 22, sss=.35, sheen=.5), .045, .1, n)
    return go

def tree(x, y, z, s, kinds):
    k = random.random(); cone((x, y, z + .06 * s), .03 * s, .025 * s, .16 * s, kinds[3], 8)
    if k < .5:
        for i in range(3): cone((x, y, z + (.2 + i * .13) * s), (.15 - i * .035) * s, .01, .2 * s, kinds[int(k * 4)], 14)
    else: ball((x, y, z + .27 * s), .15 * s, kinds[random.randrange(3)], (1, 1, 1.12), 16)

def land():
    s = fresh(2600, 1100, 64, fill=.65, fill_colour=(1, .86, .74), sun=3.6, sun_colour=(1, .78, .55), sun_dir=(63, 0, -52)); camera((0, -17, 5.6), (0, 0, 1.45), lens=36)
    from mathutils import noise
    river = lambda y: 2.2 * math.sin(y * .36 + .6) + 1.2 * math.sin(y * .13) + 1.6
    def h(x, y):
        v = 1.15 * noise.noise((x * .12 + 5, y * .14, 2)) + .3 * noise.noise((x * .4, y * .4, 7)) + max(0, y + 1) * .05 + (max(0, y - 9) * .13) * (1 + .7 * noise.noise((x * .11, 3, y * .1)))
        d = abs(x - river(y)); return v * min(1, .25 + d * .3) - max(0, .55 - d) * .35
    W, D, nx, ny = 27, 34, 420, 380; vs, fs = [], []
    for j in range(ny):
        for i in range(nx): x = (i / (nx - 1) * 2 - 1) * W; y = -13 + j / (ny - 1) * D; vs.append((x, y, h(x, y)))
    for j in range(ny - 1):
        for i in range(nx - 1): a = j * nx + i; fs.append((a, a + 1, a + nx + 1, a + nx))
    m = mat('#5d8a4c', .95, .6, 14); t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED') # patchwork fields
    co = t.nodes.new('ShaderNodeTexCoord'); vo = t.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = .42; mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .8, 0)
    r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; cs = ['#4f7f4a', '#7fa053', '#d2b45c', '#3f6f49', '#96ad5c', '#5d8f52']
    for i, c in enumerate(cs):
        e = r.color_ramp.elements[i] if i < 2 else r.color_ramp.elements.new(i / len(cs)); e.position = i / len(cs); e.color = lin(c)
    sep = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], vo.inputs['Vector']); t.links.new(vo.outputs['Color'], sep.inputs[0]); t.links.new(sep.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color'])
    mesh(vs, fs, m)
    water = mat('#5ea6c4', .12, .15, 3); pts = [-13 + i * .2 for i in range(170)]
    mesh([(river(y) + k * .42, y, h(river(y), y) + .1) for y in pts for k in (-1, 1)], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(pts) - 1)], water)
    kinds = [mat('#2f5f42', .95, .7, 25), mat('#447a45', .95, .7, 25), mat('#c4862f', .95, .7, 25), mat('#6b4527', .9)]
    random.seed(4)
    for _ in range(46):
        cx, cy = random.uniform(-20, 20), random.uniform(-9, 17)
        for _ in range(random.randint(4, 11)):
            x, y = cx + random.gauss(0, .7), cy + random.gauss(0, .55)
            if abs(x - river(y)) > .75: tree(x, y, h(x, y), random.uniform(.9, 1.7), kinds)
    wall, roof = mat('#f3e4cb', .9, .3, 30), mat('#b9402a', .8, .5, 30)
    for cx, cy, n in ((-5.5, -3, 7), (6.6, 1.5, 8), (-9, 6, 6), (-1.6, 5.2, 4), (11, -4, 4)):
        for i in range(n):
            x, y, q = cx + random.uniform(-1.6, 1.6), cy + random.uniform(-1, 1), random.uniform(.34, .5); z = h(x, y); a = random.choice((0, 1.57)) + .3
            if abs(x - river(y)) < 1: continue
            box((x, y, z + q * .4), (q * 1.25, q, q * .9), wall, .01, (0, 0, a)); o = cone((x, y, z + q * 1.07), q * .92, q * .3, q * .5, roof, 4, (0, 0, a + .785))
        x, y = cx, cy + .3; z = h(x, y); box((x, y, z + .5), (.3, .3, 1.1), wall, .01); cone((x, y, z + 1.35), .24, .01, .65, roof, 4, (0, 0, .785))

def title():
    fresh(1500, 460, 128, fill=.8); camera((0, -12, .9), (0, 0, -.02), ortho=5.5); lamp((-3, -5, 4), 220, (1, .9, .8), 2)
    m = mat(RED, .42, .22, 70, coat=.25); words('Updraft', FONT, m, m, 1.5, .19, .03)

# One object for each rating. They also float past in the sky.
def sky():
    camera((0, -20, 2), (0, 0, 0), ortho=3); g = mat(GOLD, .5, .2, 40, coat=.2); ball((.1, .3, .2), .72, g)
    for i in range(12): a = i / 12 * math.tau; o = cone((.1 + 1.03 * math.cos(a), .3, .2 + 1.03 * math.sin(a)), .15, .02, .34, g, 20, (0, math.pi / 2 - a, 0))
    cotton([(-.75, -.6, -.55, .34), (-.3, -.7, -.4, .45), (.25, -.7, -.45, .4), (.7, -.6, -.6, .28), (0, -.6, -.68, .34)], mat('#ffffff', 1, .4, 22, sss=.3), .035, .07)
def kite():
    camera((0, -20, 0), (0, 0, 0), ortho=3.1); q = [mat(c, .8, .4, 80, sheen=.3) for c in (RED, CREAM)]; T, B, L, R, C = (.35, 0, 1.4), (-.25, 0, -.65), (-.55, .1, .62), (.95, .1, .38), (.17, -.2, .5)
    for i, tri in enumerate(((T, L, C), (L, B, C), (B, R, C), (R, T, C))): mesh(list(tri), [(0, 1, 2)], q[i % 2], smooth=False)
    w = mat('#8b5a2b', .6); tube([T, C, B], .025, w); tube([L, C, R], .025, w)
    tail = [(-.25 - .28 * math.sin(i * .5) - i * .012, 0, -.65 - i * .05) for i in range(17)]; tube(tail, .018, w)
    for i in (4, 9, 14): x, _, z = tail[i]; [cone((x + k * .11, 0, z), .085, .015, .2, q[i % 2], 20, (0, -k * math.pi / 2, 0)) for k in (-1, 1)]
def nine():
    camera((0, -20, 1.5), (0, 0, 0), ortho=3); cotton([(-.85, 0, -.3, .42), (-.35, 0, .12, .6), (.35, 0, .22, .58), (.9, 0, -.22, .42), (0, 0, -.4, .5), (-.5, 0, -.45, .4), (.5, 0, -.45, .42)], mat('#ffffff', 1, .4, 22, sss=.3), .04, .08)
    g = mat(GOLD, .3, .1, 40, coat=.5); words('9', FONT, g, g, 1.35, .12, .05, at=(0, -.85, -.12))
def jet():
    camera((-4, -18, 5), (0, 0, 0), ortho=3.3); w, r, n = mat('#f7f3ea', .35, .05, 40, coat=.4), mat(RED, .4, coat=.4), mat(NAVY, .3)
    prof = [(.001, -1.35), (.1, -1.28), (.2, -.9), (.26, -.4), (.27, .6), (.25, .95), (.17, 1.22), (.07, 1.34), (.001, 1.37)]; o = lathe(prof, 48, lambda j, k: 1 if j < 2 else 0, [w, r]); o.rotation_euler = (0, math.pi / 2, 0)
    def slab(p, m, t=.045): k = len(p); mod = mesh(p, [tuple(range(k))], m, smooth=False); s = mod.modifiers.new('s', 'SOLIDIFY'); s.thickness = t; b = mod.modifiers.new('b', 'BEVEL'); b.width = .015
    for k in (-1, 1): slab([(.35, k * .15, -.05), (-.15, k * .15, -.05), (-.62, k * 1.5, .08), (-.4, k * 1.5, .08)], w); slab([(-.95, k * .08, .05), (-1.25, k * .08, .05), (-1.4, k * .55, .1), (-1.22, k * .55, .1)], r); e = cone((-.02, k * .62, -.17), .11, .09, .36, r, rot=(0, math.pi / 2, 0))
    slab([(-.85, 0, .2), (-1.25, 0, .2), (-1.5, 0, .75), (-1.25, 0, .75)], r)
    for i in range(9): ball((.75 - i * .17, -.252, .075), .035, n, (1, .4, 1), 16)
    ball((1.13, 0, .11), .13, n, (1, 1.05, .7))
def rocket():
    camera((0, -20, 1), (0, 0, 0), ortho=3.3); w, r, n, g = mat('#f7f3ea', .35, .05, 40, coat=.4), mat(RED, .4, coat=.4), mat('#7fc3dd', .1, coat=1), mat(GOLD, .35, metal=.6)
    parts = set(bpy.data.objects); prof = [(.2, -.85), (.33, -.6), (.42, -.1), (.42, .3), (.35, .7), (.22, 1.05), (.1, 1.28), (.001, 1.4)]; lathe(prof, 64, lambda j, k: 1 if j > 3 else 0, [w, r])
    cone((0, 0, -.92), .26, .19, .2, g)
    tube([(.2 * math.cos(a), -.4 , .2 * math.sin(a) + .22) for a in [i / 40 * math.tau for i in range(40)]], .045, g, True); ball((0, -.36, .22), .19, n, (1, .4, 1))
    for a in (200, 340, 90): a = math.radians(a); c, s = math.cos(a), math.sin(a); o = mesh([(.34 * c, .34 * s, -.1), (.85 * c, .85 * s, -.75), (.85 * c, .85 * s, -1.1), (.24 * c, .24 * s, -.75)], [(0, 1, 2, 3)], r, smooth=False); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .09; m.offset = 0; b = o.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 3
    f = mat('#ffb52e', .5, glow=3); lathe([(.17, -1.0), (.2, -1.15), (.12, -1.42), (.001, -1.68)], 32, lambda j, k: 0, [f])
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects) - parts - {e}: o.parent = e
    e.rotation_euler = (0, .5, 0)
def icon(f):
    def go(): fresh(420, 420, 128, fill=.85); lamp((-3, -5, 4), 170, (1, .92, .8), 2); f()
    return go

jobs = dict(balloon=balloon, land=land, title=title, **{f'cloud{n}': cloud(n) for n in range(3)}, **{f.__name__: icon(f) for f in (sky, kite, nine, jet, rocket)})
for name in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else jobs: jobs[name](); shoot(f'{here}/out/{name}.png'); print('DONE', name, flush=True)

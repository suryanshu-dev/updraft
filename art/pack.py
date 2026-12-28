# Trims and shrinks art/out/*.png into src/art/*.webp. Run after render.py.
import os, subprocess
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = here + '/../src/art'; os.makedirs(out, exist_ok=True)
def save(im, name, q=84): im.save('/tmp/_a.png'); subprocess.run(['cwebp', '-quiet', '-q', str(q), '-alpha_q', '90', '/tmp/_a.png', '-o', f'{out}/{name}.webp'], check=True); os.remove('/tmp/_a.png')
def get(n): return Image.open(f'{here}/out/{n}.png').convert('RGBA')
def trim(im): return im.crop(im.getchannel('A').point(lambda v: 255 * (v > 6)).getbbox())
save(trim(get('balloon')), 'balloon', 88); t = trim(get('title')); save(t.resize((1200, round(1200 * t.height / t.width))), 'title', 88)
for n in range(3): c = trim(get(f'cloud{n}')); save(c.resize((620, round(620 * c.height / c.width))), f'cloud{n}', 78)
for n in ('sky', 'kite', 'nine', 'jet', 'rocket'): c = trim(get(n)); c.thumbnail((300, 300)); s = Image.new('RGBA', (300, 300)); s.paste(c, ((300 - c.width) // 2, (300 - c.height) // 2)); save(s, n)
a = np.asarray(get('land')).astype(float); y = np.linspace(0, 1, a.shape[0])[:, None, None]; k = np.clip(.72 - y * 1.9, 0, 1) * .8 # morning haze over the far hills
a[..., :3] = a[..., :3] * (1 - k) + np.array([250, 219, 196]) * k; save(Image.fromarray(a.astype('uint8')).resize((2200, 931)), 'land', 88)
r = np.random.default_rng(1); g = np.zeros((420, 420)) # warm paper that tiles
for s, w in ((420, 3), (105, 2.2), (28, 2), (7, 1.6)): g += w * np.asarray(Image.fromarray(np.tile(r.normal(size=(s, s)), (3, 3)).astype('float32')).resize((1260, 1260), 3))[420:840, 420:840]
p = np.array([249, 240, 220]) + g[..., None] * np.array([1, 1.05, 1.3]); save(Image.fromarray(np.clip(p, 0, 255).astype('uint8')).convert('RGBA'), 'paper', 70)

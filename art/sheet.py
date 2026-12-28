# Puts renders side by side on a flat colour for checking: sheet.py out.png colour height files...
import sys
from PIL import Image
out, colour, h, *files = sys.argv[1:]; ims = [Image.open(f).convert('RGBA') for f in files]; ims = [i.resize((round(i.width * int(h) / i.height), int(h))) for i in ims]
s = Image.new('RGB', (sum(i.width for i in ims), int(h)), colour); x = 0
for i in ims: s.paste(i, (x, 0), i); x += i.width
s.save(out)

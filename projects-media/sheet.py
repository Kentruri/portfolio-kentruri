# contact sheet of a cast: one frame every N seconds
import json, sys
from PIL import Image
d, out, every = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 2.5
t = json.load(open(f'{d}/times.json')); t0 = t[0]['t']
picks, nxt = [], 0
for f in t:
    if f['t'] - t0 >= nxt:
        picks.append(f); nxt += every
ims = [Image.open(f"{d}/{f['file']}").convert('RGB').resize((360, 225)) for f in picks]
cols = 4; rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * 364, rows * 229), 'white')
for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * 364, (i // cols) * 229))
sheet.save(out, quality=85); print(len(ims), 'tiles')

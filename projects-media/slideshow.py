# A calm slideshow of product screens: each one framed like a window on a soft background,
# slowly pushing in, with short crossfades. Writes frames + times.json for tools/frames2mp4.
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out, *files = sys.argv[1:]
W, H, FPS = 1440, 900, 30
HOLD, FADE = 3.6, 0.6
os.makedirs(out, exist_ok=True)
bg = Image.new('RGB', (W, H), (243, 241, 247))
def card(path):
    im = Image.open(path).convert('RGB')
    s = min((W - 160) / im.width, (H - 150) / (im.height + 34))
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    bar = 34
    c = Image.new('RGB', (im.width, im.height + bar), (255, 255, 255))
    d = ImageDraw.Draw(c)
    for i, col in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        d.ellipse((14 + i * 20, 11, 26 + i * 20, 23), fill=col)
    c.paste(im, (0, bar))
    canvas = bg.copy()
    sh = Image.new('L', (W, H), 0)
    x, y = (W - c.width) // 2, (H - c.height) // 2
    ImageDraw.Draw(sh).rounded_rectangle((x - 2, y + 10, x + c.width + 2, y + c.height + 18), 14, fill=120)
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    canvas = Image.composite(Image.new('RGB', (W, H), (120, 110, 150)), canvas, sh)
    mask = Image.new('L', c.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, c.width - 1, c.height - 1), 12, fill=255)
    canvas.paste(c, (x, y), mask)
    return canvas
cards = [card(f) for f in files]
def zoomed(im, k):
    s = 1 + 0.05 * k
    w, h = round(W / s), round(H / s)
    x, y = (W - w) // 2, (H - h) // 2
    return im.crop((x, y, x + w, y + h)).resize((W, H), Image.BICUBIC)
times, n = [], 0
per = HOLD + FADE
total = len(cards) * per
for i in range(int(total * FPS)):
    t = i / FPS
    k = int(t // per); u = (t - k * per) / per
    a = zoomed(cards[k], u)
    tf = t - k * per - HOLD
    if tf > 0 and k + 1 < len(cards):
        b = zoomed(cards[k + 1], 0)
        a = Image.blend(a, b, min(1, tf / FADE))
    name = f'{i + 1:06d}.jpg'
    a.save(f'{out}/{name}', quality=92)
    times.append({'file': name, 't': t})
json.dump(times, open(f'{out}/times.json', 'w'))
print(len(times), 'frames', round(total, 1), 's')

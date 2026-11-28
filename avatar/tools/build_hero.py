"""
The hero avatar's layers, cut from a picture twice the size they are shown at.

kevin-toon.png is the 1024 px render. An AI upscaler (waifu2x, model
swin_unet_v3.art, low denoise, 2x, run in the browser at unlimited.waifu2x.net)
made kevin-toon-2x.png from it, and kevin-toon-closed-2x.png from the
closed-eyes picture (only its face is used). The geometry stays in the 1024 px
picture, where Vision measured the landmarks and the person mask: each layer's
mask is drawn there, scaled up smoothly and multiplied by an edge matte keyed
from the 2x picture (matte.py), so the outline and the colours are the sharp ones.

Writes to public/avatar, each layer cropped to its own box, in two sizes
(hero-<name>@2x.webp for big screens, hero-<name>.webp at half that size):
  body    torso and the marker hand
  arm     the waving forearm and hand
  head-c  hair, face, ears and the neck down to the shirt collar
  head-b  the back of the skull, which a turn uncovers behind the outline
  eyes-c  the closed eyes, in the head's box, faded in for blinks and winks
plus hero-depth.png, the head's relief for the 3D head (src/lib/avatarGL.ts:
the front on the left half, the back of the skull on the right, depth in R and
G as 16 bit, how much each point turns with the head in B),
and src/data/heroRig.ts (HERO_RIG, HERO_WINK, HERO_HEAD, HERO_LAYERS), all in
pixels of the 1x layer frame.

Usage: python build_hero.py <avatar/v2 folder> <projectRoot>
Needs cwebp (brew install webp).
"""
import json, os, subprocess, sys, tempfile
import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matte import key_matte, spread

src, root = sys.argv[1:3]
X0, Y0, X1, Y1 = 160, 40, 1024, 1024  # the layer frame inside the picture
S = 2  # the upscaled picture's scale

rgb1 = np.asarray(Image.open(f'{src}/kevin-toon.png').convert('RGB'))
rgb2 = np.asarray(Image.open(f'{src}/kevin-toon-2x.png').convert('RGB'))
closed2 = np.asarray(Image.open(f'{src}/kevin-toon-closed-2x.png').convert('RGB')).astype(np.float32)
va1 = np.asarray(Image.open(f'{src}/kevin-toon-cut.png').convert('RGBA'))[..., 3]
lm = json.load(open(f'{src}/landmarks.json'))
H, W = rgb1.shape[:2]
assert rgb2.shape[:2] == (H * S, W * S) and closed2.shape[:2] == (H * S, W * S)
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)


def up(m):
    """A 1x mask, scaled up smoothly onto the 2x picture."""
    return cv2.resize(m.astype(np.float32), (W * S, H * S), interpolation=cv2.INTER_LINEAR)


def feather(mask, r):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), r)


# ---- where each layer is, in the 1x picture --------------------------------
contour = np.array(sorted(lm['faceContour'], key=lambda p: p[0]))
jaw = np.interp(xs[0], contour[:, 0], contour[:, 1])
jaw = np.where((xs[0] < contour[:, 0].min()) | (xs[0] > contour[:, 0].max()), 440, jaw)
jaw = cv2.GaussianBlur(jaw.reshape(1, -1), (0, 0), 6).ravel()


def collar_line(rgb_):
    """Per column, the first row of the shirt under the neck."""
    line = np.full(W, 600.0)
    navy = (rgb_[..., 2] > rgb_[..., 0] + 25) & (rgb_[..., 2] > 60)
    for x in range(380, 670):
        col = np.where(navy[545:640, x])[0]
        if len(col):
            line[x] = 545 + col[0]
    return cv2.GaussianBlur(line.reshape(1, -1).astype(np.float32), (0, 0), 3).ravel()


COLLAR = collar_line(rgb1.astype(np.float32))
head_hard = (ys < np.maximum(jaw[None, :] + 7, 520)) & (xs > 296) & (xs < 728) & (ys < 560)
# the forearm and hand, cut along their own outline, with the whole elbow (a straight
# cut across the elbow showed as a step whenever the arm waved). Above the wrist all
# right of x 728 is hand. Down the forearm the cut runs just left of its skin: through
# the board where the sleeve stands apart, taking the whole soft edge, and right on the
# colour edge where the forearm touches the shoulder, so no sliver of the forearm stays
# behind on the body when it waves. From the elbow crease down it is x 790, softened.
skin1 = (rgb1[..., 0].astype(np.float32) > rgb1[..., 2].astype(np.float32) + 35) & (rgb1[..., 0] > 120)
xcut = np.full(H, 790.0, np.float32)
xcut[:600] = 728
for yy in range(600, 730):
    sk = np.where(skin1[yy, 720:900])[0]
    if len(sk):
        fl = 720 + int(sk.min())
        xcut[yy] = fl - 4 if va1[yy, fl - 4:fl].max() < 128 else fl - 1
raw = xcut[600:730].copy()
xcut[600:730] = np.minimum(raw, np.convolve(np.pad(raw, 5, mode='edge'), np.ones(11) / 11, mode='valid'))
# eased into the crease line, so the cut has no jump where the forearm meets the upper arm
tb = np.clip((np.arange(712, 746) - 712) / 33.0, 0, 1)
tb = tb * tb * (3 - 2 * tb)
xcut[712:746] = xcut[711] * (1 - tb) + 790 * tb
# below the pivot the cut bends to cross the elbow's outline right under the pivot, where
# a turn only slides the outline along itself: crossing it at the crease made a step
tl = np.clip((np.arange(848, 905) - 848) / 32.0, 0, 1)
xcut[848:905] = 790 + 45 * tl * tl * (3 - 2 * tl)
arm_hard = (xs >= xcut[:, None]) & (ys >= 360) & (ys < 905)
neck_zone = (xs > 446) & (xs < 598) & (ys > 430) & (ys < jaw[None, :] + 9)
# the body stays opaque under the arm's soft edge only: a wider band would show
# as a line on the forearm when it waves
crease = (xs >= 770) & (xs <= 812) & (ys >= 712) & (ys <= 905)
# the body is cut out only where the arm is fully opaque: under the arm's soft edge it
# stays whole, so at rest the two layers add up to the picture with no specks of board
# (2 px in from the arm's edge, 8 px at the soft crease)
arm_core = cv2.erode(arm_hard.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2).astype(bool)
arm_core &= ~crease | cv2.erode(arm_hard.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=8).astype(bool)
# the head brings its own neck down to the collar, so the body keeps none above it
# under the bottom of the elbow, just right of the cut, the body keeps the joint: the
# arm only turns toward the head, so that is the one place a wave uncovers, and it
# uncovers skin, never a gap
elbow_joint = (xs >= 830) & (xs <= 858) & (ys >= 846) & (ys <= 892)
body_m = (1 - feather(head_hard & ~neck_zone, 1.0)) * (1 - (arm_core & ~elbow_joint)) * (1 - neck_zone)
body_m[(ys < 520) & (xs > 296) & (xs < 728)] = 0
# and only a thin band of neck skin just above the collar, where the head's neck
# never moves: higher up, a turning neck would uncover the corners of a wider one
body_m[(ys < COLLAR[None, :] - 8) & (xs > 420) & (xs < 625)] = 0
# the arm's own mask is drawn at 2x straight from the cut's smooth curve, antialiased,
# so its edge has no 1 px steps that would show as notches once it turns over the
# shoulder; where the forearm meets the upper arm the edge is soft (12 px at 2x)
Y2c = (np.arange(H * S, dtype=np.float32) + 0.5) / S - 0.5
cut2 = np.interp(Y2c, np.arange(H, dtype=np.float32), xcut) * S
X2c = np.arange(W * S, dtype=np.float32)[None, :] + 0.5
# the edge softens gradually from the shoulder down to the crease, so it never changes abruptly
soft = np.clip((Y2c - 712) / 48, 0, 1)
width2 = 1.2 + 10.8 * soft * soft * (3 - 2 * soft)
rows2 = ((Y2c >= 360) & (Y2c < 905))[:, None]
arm_m2 = np.clip((X2c - cut2[:, None]) / width2[:, None] + 0.5, 0, 1) * rows2
head_m = feather((ys < COLLAR[None, :] - 4) & (xs > 296) & (xs < 728), 1.2)

# the edge matte, keyed from the sharp picture; a small antialiasing blur keeps it sharp
rgb, alpha = key_matte(rgb2, cv2.resize(va1, (W * S, H * S), interpolation=cv2.INTER_LINEAR), scale=S, aa=1.1)

# the raised hand: the gaps between the fingers end in thin pale wedges (the grey
# behind them, lit pink by the render) that Vision counts as hand, and a pale rim
# lines the fingers. Both are background, so they go transparent and the board
# shows through; the colours along the new edges come from further inside.
lab2 = cv2.cvtColor(rgb2, cv2.COLOR_RGB2LAB).astype(np.float32)
chroma = np.hypot(lab2[..., 1] - 128, lab2[..., 2] - 128)
hand = up(feather((xs >= 740) & (ys >= 360) & (ys < 640), 4))
pale = np.clip((lab2[..., 0] - 190) / 12, 0, 1) * np.clip((23 - chroma) / 5, 0, 1)
alpha = alpha * (1 - cv2.GaussianBlur(pale, (0, 0), 0.7) * hand)
d_hand = cv2.distanceTransform((alpha > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
rgb = np.where(((d_hand < 4) & (hand > 0.5))[..., None], spread(rgb, d_hand >= 4, (1.5, 3.0, 6.0, 12.0)), rgb)

# the render lights the left side of the neck with a pale rim, which on the dark
# board reads as a glowing stripe down the neck (the right side has none): the neck's own colour from further in
# replaces the whole rim (22 px at 2x) and fades out over the next 12
dist = cv2.distanceTransform((alpha > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
skin2 = rgb2[..., 0].astype(np.float32) > rgb2[..., 2].astype(np.float32) + 40  # never the shirt's navy
inner_col = spread(rgb, (dist >= 36) & skin2, (3.0, 6.0, 12.0, 24.0))
neck_sides = up(feather((xs > 425) & (xs < 515) & (ys > jaw[None, :] - 14) & (ys < COLLAR[None, :] - 5), 3))
f = np.clip((dist - 22) / 12, 0, 1)
w_rim = ((1 - f * f * (3 - 2 * f)) * neck_sides)[..., None]
rgb = rgb * (1 - w_rim) + inner_col * w_rim

# the sides of the head get the same treatment: the pale rim along the hair fade,
# the ears, the temples and the jaw. A turn stretches that thin outline over the
# side of the head, where it read as a whitish haze; now the stretch shows the
# head's own colours from further in (never the shirt's navy).
navy2 = rgb2[..., 2].astype(np.float32) > rgb2[..., 0].astype(np.float32) + 25
side_col = spread(rgb, (dist >= 36) & ~navy2, (3.0, 6.0, 12.0, 24.0))
brow_pic = np.vstack([lm['leftEyebrow'], lm['rightEyebrow']])[:, 1].mean()
sides = up(feather((xs > 296) & (xs < 728) & (ys > brow_pic - 70) & (ys < jaw[None, :] + 12), 3))
w_side = ((1 - f * f * (3 - 2 * f)) * sides)[..., None]
rgb = rgb * (1 - w_side) + side_col * w_side


def eyes_of(lm_):
    def one(key):
        p = np.array(lm_[key])
        return (p[:, 0].mean(), p[:, 1].mean() + 9, np.ptp(p[:, 0]))
    return sorted([one('leftEye'), one('rightEye')], key=lambda v: v[0])


eyes_m = np.zeros((H, W), np.float32)
for tx, ty, _ in eyes_of(lm):
    e = ((((xs - tx) / 34) ** 2 + ((ys - ty) / 25) ** 2) <= 1).astype(np.float32)
    eyes_m = np.maximum(eyes_m, cv2.GaussianBlur(e, (0, 0), 4))

layers = {
    'body': (rgb, up(body_m) * alpha),
    'arm': (rgb, arm_m2 * alpha),
    'head-c': (rgb, up(head_m) * alpha),
    # straight colour with its own alpha: the closed eyes are painted over the open ones
    'eyes-c': (closed2, up(eyes_m)),
}

# ---- the head's depth relief (src/lib/avatarGL.ts) ---------------------------
head_a = cv2.resize(layers['head-c'][1], (W, H), interpolation=cv2.INTER_AREA)[Y0:Y1, X0:X1]
LH, LW = head_a.shape
P = lambda k: np.array(lm[k], np.float32) - np.array([X0, Y0], np.float32)
ly, lx = np.where(head_a > 0.002)
bx0, bx1, by0, by1 = int(lx.min()) - 6, int(lx.max()) + 7, int(ly.min()) - 6, int(ly.max()) + 7
gy, gx = np.mgrid[0:LH, 0:LW].astype(np.float32)
face = P('faceContour')
jaw_y = face[:, 1].max()  # the chin
face_l, face_r = face[:, 0].min(), face[:, 0].max()
cx = (face_l + face_r) / 2
brow_y = np.vstack([P('leftEyebrow'), P('rightEyebrow')])[:, 1].mean()
# the skull's outline: the head's own, except that the ears are cut off along the
# line from the hair fade above them to the jaw below them
solid1 = head_a > 0.5
ear_top, ear_bot = int(brow_y - 10), int(jaw_y - 50)
row = np.where(solid1[ear_top - 2])[0]
lt, rt = float(row.min()), float(row.max())
fl, fr = face[face[:, 0] < cx], face[face[:, 0] >= cx]
lb = float(np.interp(ear_bot, *zip(*sorted(zip(fl[:, 1], fl[:, 0])))))
rb = float(np.interp(ear_bot, *zip(*sorted(zip(fr[:, 1], fr[:, 0])))))
skull = solid1.copy()
for yy in range(ear_top, ear_bot):
    t = (yy - ear_top) / (ear_bot - ear_top)
    skull[yy, :int(round(lt + (lb - lt) * t))] = False
    skull[yy, int(round(rt + (rb - rt) * t)) + 1:] = False
skull = cv2.morphologyEx(skull.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
# the skull and the face: a dome raised from that outline and rounded like a ball
# (the distance to the outline, bent the way a sphere's surface bends), so the
# outline is where the surface turns away, as on a real head. A turn then moves the
# outline no further than a real head's would, and the ears, outside it, stay low
# at the sides: the near one keeps its place, the far one slips toward the skull.
dist1 = cv2.distanceTransform(skull, cv2.DIST_L2, 5)
R0 = float(dist1[:int(jaw_y)].max())
D = R0 * 0.95
dome = D * np.sqrt(np.clip(1 - (1 - np.clip(dist1 / R0, 0, 1)) ** 2, 0, 1))
z = dome.copy()

def bump(x, y, sx, sy, h):
    return h * np.exp(-(((gx - x) / sx) ** 2 + ((gy - y) / sy) ** 2) / 2)


nose = P('nose')
tip = np.array([nose[:, 0].mean(), nose[:, 1].max() - 10])
crest = P('noseCrest')
z += bump(tip[0], tip[1], 24, 22, 46)  # rounded tip
z += bump(tip[0], (crest[:, 1].min() + tip[1]) / 2, 16, 40, 24)  # bridge
z += bump(cx, brow_y + 4, 120, 16, 10)  # brow ridge
for e in (P('leftPupil')[0], P('rightPupil')[0]):
    z -= bump(e[0], e[1] + 6, 22, 16, 9)  # sockets
mc = P('outerLips').mean(0)
z += bump(mc[0], mc[1], 60, 26, 16)  # mouth and teeth
for sx in (-1, 1):
    z += bump(mc[0] + sx * 92, mc[1] - 30, 38, 34, 10)  # smiling cheeks
# the hair adds a little volume on top, none at the outline itself
z += np.where(gy < brow_y - 40, 14 * np.clip((brow_y - 40 - gy) / 80, 0, 1), 0) * np.clip(dist1 / 20, 0, 1)
# the neck: a cylinder under the jaw, which takes over from the jaw over 70 px,
# so there is no cliff under the chin
zn = 70 * np.sqrt(np.clip(1 - ((gx - cx) / 95) ** 2, 0, 1))
blend = np.clip((gy - (jaw_y - 45)) / 70, 0, 1)
blend = blend * blend * (3 - 2 * blend)
z = np.where((gy > jaw_y - 20) | (blend > 0), zn * blend + z * (1 - blend), z)
z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), 7)
# how much each row turns with the head: all of it above the chin, fading
# smoothly to none at the collar, so the neck's base never moves
collar = by1 - 8
turn_w = np.clip((collar - gy) / max(1, collar - (jaw_y - 30)), 0, 1)
turn_w = turn_w * turn_w * (3 - 2 * turn_w)
crop = (slice(by0, by1), slice(bx0, bx1))
zmax = float(z[crop].max())
q = np.clip(z[crop] / zmax, 0, 1)
v16 = (q * 65535).round().astype(np.uint16)
w8 = (np.clip(turn_w[crop], 0, 1) * 255).round().astype(np.uint8)
rgba = np.dstack([(v16 >> 8).astype(np.uint8), (v16 & 255).astype(np.uint8), w8, np.full_like(w8, 255)])
# the back of the skull: the same dome without the face, mirrored behind it
zb = cv2.GaussianBlur(dome.astype(np.float32), (0, 0), 7)
bmax = float(zb[crop].max())
vb16 = (np.clip(zb[crop] / bmax, 0, 1) * 65535).round().astype(np.uint16)
rgba_b = np.dstack([(vb16 >> 8).astype(np.uint8), (vb16 & 255).astype(np.uint8), w8, np.full_like(w8, 255)])
# the mesh samples it on a coarse grid, so a quarter size is plenty: front | back
qs = ((bx1 - bx0) // 4, (by1 - by0) // 4)
small = np.hstack([cv2.resize(rgba, qs, interpolation=cv2.INTER_AREA), cv2.resize(rgba_b, qs, interpolation=cv2.INTER_AREA)])
Image.fromarray(small, 'RGBA').save(f'{root}/public/avatar/hero-depth.png', optimize=True)
HEAD = dict(x=bx0, y=by0, w=bx1 - bx0, h=by1 - by0, depth=round(zmax, 1), backDepth=round(bmax, 1),
            pivot=dict(x=round(float(cx), 1), y=round(float(jaw_y - 40), 1)))

# ---- the back of the skull -------------------------------------------------
# A turn uncovers a thin strip of the skull just behind its outline: the far half
# of the same dome, drawn behind the face (src/lib/avatarGL.ts). Its picture is the
# head's own outline band (hair fade, curls); from the ears down it repeats the
# row just above them, so no ear and no face ever lands on the back of the head.
# Its outline is the skull's, a pixel inside, and it ends below the ears.
sk_full = np.zeros((H, W), np.float32)
sk_full[Y0:Y1, X0:X1] = skull
inside2 = cv2.erode((up(sk_full) > 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
inside2 = cv2.GaussianBlur(inside2.astype(np.float32), (0, 0), 0.8)
ly2 = (np.arange(H * S, dtype=np.float32) + 0.5) / S - Y0
cranium = np.clip((jaw_y - 50 - ly2) / 30, 0, 1)[:, None]
back_a = np.minimum(inside2, layers['head-c'][1]) * cranium
r_ear = int((ear_top + Y0) * S) - 4
back_rgb = rgb.copy()
back_rgb[r_ear:] = rgb[r_ear][None]
layers['head-b'] = (back_rgb, back_a)

# ---- crop, size and encode -------------------------------------------------


def box_of(a2, pad=2):
    """The layer's box in 1x layer pixels, whole pixels, with a little room."""
    a = a2[Y0 * S:Y1 * S, X0 * S:X1 * S]
    yy, xx = np.where(a > 0.002)
    x0 = max(0, int(xx.min()) // S - pad)
    y0 = max(0, int(yy.min()) // S - pad)
    x1 = min(X1 - X0, -(-(int(xx.max()) + 1) // S) + pad)
    y1 = min(Y1 - Y0, -(-(int(yy.max()) + 1) // S) + pad)
    return dict(x=x0, y=y0, w=x1 - x0, h=y1 - y0)


boxes = {k: box_of(a) for k, (_, a) in layers.items()}
head_box = dict(x=HEAD['x'], y=HEAD['y'], w=HEAD['w'], h=HEAD['h'])
boxes['head-b'] = head_box
for k in ('head-c', 'eyes-c'):
    b = boxes[k]
    assert b['x'] >= head_box['x'] and b['y'] >= head_box['y'] and b['x'] + b['w'] <= head_box['x'] + head_box['w'] and b['y'] + b['h'] <= head_box['y'] + head_box['h'], (k, b, head_box)
    boxes[k] = head_box  # both ride the head's mesh, so they share its box


def encode(name, rgb_, a_, quality):
    out = np.concatenate([np.clip(rgb_, 0, 255), np.clip(a_, 0, 1)[..., None] * 255], -1).round().astype(np.uint8)
    with tempfile.TemporaryDirectory() as tmp:
        p = f'{tmp}/{name}.png'
        Image.fromarray(out, 'RGBA').save(p)
        subprocess.run(['cwebp', '-quiet', '-q', str(quality), '-sharp_yuv', '-alpha_q', '100', '-m', '6', '-metadata', 'none',
                        p, '-o', f'{root}/public/avatar/hero-{name}.webp'], check=True)


sizes = {}
for k, (rgb_, a_) in layers.items():
    b = boxes[k]
    sl = (slice((Y0 + b['y']) * S, (Y0 + b['y'] + b['h']) * S), slice((X0 + b['x']) * S, (X0 + b['x'] + b['w']) * S))
    c, a = rgb_[sl], a_[sl]
    encode(f'{k}@2x', c, a, 90)
    # the 1x size: the 2x layer halved with premultiplied colour, so edges stay clean
    pm = cv2.resize(np.dstack([c * a[..., None], a]).astype(np.float32), (b['w'], b['h']), interpolation=cv2.INTER_AREA)
    a1 = pm[..., 3]
    encode(k, pm[..., :3] / np.maximum(a1, 1e-4)[..., None], a1, 90)
    sizes[k] = [os.path.getsize(f'{root}/public/avatar/hero-{k}{s}.webp') // 1024 for s in ('', '@2x')]

# ---- the rig ---------------------------------------------------------------
rig = dict(width=X1 - X0, height=Y1 - Y0,
           neck=dict(x=515 - X0, y=555 - Y0), elbow=dict(x=835 - X0, y=848 - Y0), headCenter=dict(x=515 - X0, y=330 - Y0))
lx_, ly_, lw_ = eyes_of(lm)[0]
wink = dict(c=dict(x=round(lx_ - X0), y=round(ly_ - Y0), rx=round(34 * lw_ / 55), ry=25))
L = {'body': boxes['body'], 'arm': boxes['arm'], 'headC': boxes['head-c'], 'eyesC': boxes['eyes-c'], 'headB': boxes['head-b']}
open(f'{root}/src/data/heroRig.ts', 'w').write(
    '// Generated by avatar/tools/build_hero.py. Pixels of the 1x hero layer frame;\n'
    '// the @2x pictures hold twice as many pixels for the same boxes.\n'
    f'export const HERO_RIG = {json.dumps(rig)} as const\n'
    f'export const HERO_WINK = {json.dumps(wink)} as const\n'
    f'export const HERO_HEAD = {json.dumps(HEAD)} as const\n'
    f'export const HERO_LAYERS = {json.dumps(L)} as const\n'
)
print(json.dumps(dict(head=HEAD, boxes=L, kb=sizes)))

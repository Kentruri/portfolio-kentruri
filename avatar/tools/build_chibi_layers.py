"""
Splits the chibi Kevin (the mini avatar that walks beside the red line) into
puppet layers: head (features wiped), face, face-closed, torso, two arms and two
legs, each with the pivot it turns around. Same clean edges as the hero.

Usage: python build_chibi_layers.py <avatar/v2 folder> <projectRoot>
  reads kevin-chibi.png, kevin-chibi-cut.png (Vision), kevin-chibi-closed.png, chibi-landmarks.json
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from matte import key_matte

src, root = sys.argv[1:3]
rgb0 = np.asarray(Image.open(f'{src}/kevin-chibi.png').convert('RGB'))
va = np.asarray(Image.open(f'{src}/kevin-chibi-cut.png').convert('RGBA'))[..., 3]
closed_path = f'{src}/kevin-chibi-closed.png'
closed0 = np.asarray(Image.open(closed_path).convert('RGB')).astype(np.float32) if os.path.exists(closed_path) else None
lm = json.load(open(f'{src}/chibi-landmarks.json'))
rgb, alpha = key_matte(rgb0, va)
H, W = alpha.shape
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
# white shoes on a light grey floor: the colour key cannot tell the white soles from the
# floor (it dropped them and kept the floor's shadow lines), so below the cuffs the shoes'
# shape comes from Vision's person mask, smoothed and antialiased
vs = cv2.GaussianBlur(va.astype(np.float32) / 255, (0, 0), 2.0)
shoe_m = (vs > 0.5).astype(np.uint8)
n_s, lab_s, st_s, _ = cv2.connectedComponentsWithStats(shoe_m, 8)
for k in range(1, n_s):
    if st_s[k, cv2.CC_STAT_AREA] < 400:  # crumbs of floor, not shoes
        shoe_m[lab_s == k] = 0
shoe_a = cv2.GaussianBlur(shoe_m.astype(np.float32), (0, 0), 0.9)
wz = np.clip((ys - 895) / 10, 0, 1)
alpha = alpha * (1 - wz) + shoe_a * wz

def feather(mask, r):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), r)

def ellipse(cx, cy, rx, ry):
    return ((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2 <= 1

contour = np.array(sorted(lm['faceContour'], key=lambda p: p[0]))
jaw = np.interp(xs[0], contour[:, 0], contour[:, 1])
jaw = np.where((xs[0] < contour[:, 0].min()) | (xs[0] > contour[:, 0].max()), 440, jaw)
jaw = cv2.GaussianBlur(jaw.reshape(1, -1), (0, 0), 6).ravel()

head_hard = (ys < np.maximum(jaw[None, :] + 6, 515)) & (xs > 300) & (xs < 728) & (ys < 548)
# each arm with its hand (and the marker), cut along its own outline: the cuts at x 400
# and 626 run through the shirt beside the arm, and only the arm's own pixels go with it
# (its skin and soft edge, the hands whole); the arms are drawn behind the torso, and each
# reaches 25 px up under its sleeve, filled with the arm's skin, so a raised arm comes out
# of the sleeve with no gap and no sliver of sleeve
arm_l = (xs < 412) & (ys > 590)
arm_r = (xs > 612) & (ys > 590)
# skin, shadowed skin included (the arm's inner side is dark where it met the body): warmer
# than it is blue; the shirt is blue, the sleeve's hem shadow neutral
rb = rgb0[..., 0].astype(np.float32) - rgb0[..., 2].astype(np.float32)
skin_p = np.clip((rb - 8) / 20, 0, 1) * np.clip((rgb0[..., 0].astype(np.float32) - 50) / 40, 0, 1)
skin_core = (skin_p > 0.6).astype(np.uint8)
edge = cv2.dilate(skin_core, np.ones((3, 3), np.uint8), iterations=6) > 0  # the arm's whole soft edge
# straight up from the arm's own top, 14 px, never sideways, so the hidden part stays
# inside the sleeve when the arm swings
up_reach = np.zeros_like(skin_core, dtype=bool)
# only on the inner half of each arm (toward the body), where a raised arm opens the armpit;
# on the outer half it would poke out beside the sleeve
top_skin = (skin_core > 0) & (ys < 700) & (((xs > 322) & (xs < 400)) | ((xs < 664) & (xs > 626)))
for k in range(1, 11):
    up_reach[:-k] |= top_skin[k:]
reach_l = arm_l & (edge | up_reach | ((xs < 390) & (ys > 735) & (ys < 845)))  # the hand and the marker, whole
reach_r = arm_r & (edge | up_reach | ((xs > 636) & (ys > 735) & (ys < 845)))
reach = reach_l | reach_r
# the legs, split between the thighs, never with a hand in them. Above the gap between the
# thighs both reach 14 px past the split into the solid denim (the right one drawn on top,
# with a soft edge), so a step never opens a slit at the crotch
leg_l = ((xs < 510) | ((xs < 524) & (ys < 808))) & (ys > 762) & ~reach_l
leg_r = ((xs >= 510) | ((xs >= 496) & (ys < 808))) & (ys > 762) & ~reach_r
# the torso keeps a 6 px band past each leg cut, under the legs, so no seam opens. Where an
# arm is fully opaque the torso lets it be: below the sleeves it drops those pixels, at the
# sleeves only the skin (softly, so the sleeve's edge stays antialiased)
head_in = cv2.erode(head_hard.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=3) > 0  # the torso reaches under the head's soft edge
torso = ~(head_in | (leg_l & (ys > 768)) | (leg_r & (ys > 768)))
# where an arm is fully opaque the torso keeps only the sleeve and the shirt (navy, and the
# dark hem) and lets the arm have the rest: its skin, shadowed edge included, and its pale
# soft edge against the board, so no outline of the arm stays put; where the arm's own
# edge fades, the torso stays whole, so at rest the layers add up to the picture
g0 = rgb0.astype(np.float32)
navy_p = np.clip((g0[..., 2] - g0[..., 0]) / 15, 0, 1)
dark_p = np.clip((110 - g0.mean(-1)) / 30, 0, 1) * (1 - skin_p)
sleeve_p = np.maximum(navy_p, dark_p)
arm_full = (feather(reach, 0.8) > 0.995).astype(np.float32)
torso_soft = torso * (1 - arm_full * (1 - sleeve_p))

# face features
EYE_L = (442, 290, 60, 50)
EYE_R = (586, 284, 60, 50)
NOSE = (513, 356, 42, 46)
MOUTH = (514, 434, 88, 38)
feat_hard = ellipse(*EYE_L) | ellipse(*EYE_R) | ellipse(*NOSE) | ellipse(*MOUTH)
eyes_hard = ellipse(*EYE_L) | ellipse(*EYE_R)

wipe = cv2.dilate(feat_hard.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
face_zone = (ys < jaw[None, :] - 6) & (xs > 372) & (xs < 660) & (ys > 222)
skin = face_zone & ~cv2.dilate(wipe.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(bool)
skin &= (rgb[..., 0] > rgb[..., 2] + 45) & (rgb.mean(-1) > 110)
blank = rgb.copy()
todo = wipe.copy()
for sigma in (14, 26, 48):
    num = cv2.GaussianBlur(rgb * skin[..., None], (0, 0), sigma)
    den = cv2.GaussianBlur(skin.astype(np.float32), (0, 0), sigma)
    ok = todo & (den > 0.05)
    blank[ok] = num[ok] / den[ok][..., None]
    todo &= ~ok
e = feather(wipe, 5)[..., None]
blank = blank * e + rgb * (1 - e)

# the torso keeps a neck under the chin so a moving head never shows a gap
torso_rgb = rgb.copy()
neck = (xs > 462) & (xs < 566) & (ys > 450) & (ys < jaw[None, :] + 10)
col = rgb[528:540, 470:560].reshape(-1, 3)
col = col[(col[:, 0] > col[:, 2] + 40)].mean(0)
torso_rgb[neck] = col
torso_a = alpha * torso_soft
# beside the shirt, below the sleeves, there is only arm and board: the torso keeps nothing
# there, and no crumbs of the arms' edges anywhere
torso_a[(ys > 705) & ((xs < 384) | (xs > 644))] = 0
n_t, lab_t, st_t, _ = cv2.connectedComponentsWithStats((torso_a > 0.02).astype(np.uint8), 8)
for k in range(1, n_t):
    if st_t[k, cv2.CC_STAT_AREA] < 80:
        torso_a[lab_t == k] = 0
torso_a[(ys < 509) & (xs > 300) & (xs < 728)] = 0
torso_a = np.where(neck, 1.0, torso_a)

X0, Y0, X1, Y1 = 280, 55, 745, 962

def save(name, rgb_, a_):
    out = np.concatenate([np.clip(rgb_, 0, 255), np.clip(a_, 0, 1)[..., None] * 255], -1).round().astype(np.uint8)[Y0:Y1, X0:X1]
    Image.fromarray(out, 'RGBA').save(f'{root}/public/avatar/mini-{name}.webp', quality=90, method=6)

save('head', blank, feather(head_hard, 1.4) * alpha)
save('face', rgb, feather(feat_hard, 4.5) * alpha)
if closed0 is not None:
    save('face-closed', closed0, feather(eyes_hard, 4.5))
save('torso', torso_rgb, torso_a)
from matte import spread
# sleeve and shirt navy inside an arm's reach becomes the arm's skin colour (only clearly
# navy pixels: the arm's own shading and highlights stay as drawn)
# blended by how much a pixel is skin, so the change from sleeve to arm leaves no seam (a hard
# switch showed as a dotted line on the arm); above the hands, so the marker keeps its white
fill_w = (1 - np.clip((skin_p - 0.2) / 0.7, 0, 1)) * (ys < 735)
fill_w = (fill_w * fill_w * (3 - 2 * fill_w))[..., None]
arm_rgb = rgb * (1 - fill_w) + spread(rgb, skin_core > 0, (3.0, 6.0, 12.0, 24.0)) * fill_w
for name, m in (('arm-l', reach_l), ('arm-r', reach_r)):
    save(name, arm_rgb, feather(m, 0.8) * alpha)
# the legs reach 6 px up under the shirt, but never into the hands hanging beside them
save('leg-l', rgb, (leg_l | ((xs < 524) & (ys > 756) & ~reach_l)) * alpha)
leg_r_m = (leg_r | ((xs >= 496) & (ys > 756) & ~reach_r)).astype(np.float32)
soft_in = np.clip((xs - 496) / 8, 0, 1)  # the right leg's reach into the left thigh fades in, so it leaves no line
leg_r_m = np.where((xs < 510) & (ys < 808), leg_r_m * soft_in, leg_r_m)
save('leg-r', rgb, leg_r_m * alpha)

P = lambda x, y: dict(x=x - X0, y=y - Y0)
rig = dict(
    width=X1 - X0, height=Y1 - Y0,
    neck=P(513, 535), headCenter=P(513, 330),
    shoulderL=P(322, 657), shoulderR=P(664, 657),
    hipL=P(442, 764), hipR=P(580, 764),
    feet=P(510, 950),
    eyes=[dict(**P(EYE_L[0], EYE_L[1]), rx=EYE_L[2], ry=EYE_L[3]), dict(**P(EYE_R[0], EYE_R[1]), rx=EYE_R[2], ry=EYE_R[3])],
)
open(f'{root}/src/data/miniRig.ts', 'w').write(
    '// Generated by avatar/tools/build_chibi_layers.py. Pixels of the mini-*.webp layers.\n'
    f'export const MINI_RIG = {json.dumps(rig, indent=2)} as const\n'
)
print(json.dumps(rig))

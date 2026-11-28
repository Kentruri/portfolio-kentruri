"""
Clean edges for a character rendered on a plain light grey background.

Vision's person mask decides what is the character, but its edge is blocky and a
little off. So the edge is measured from the picture itself: how far each
pixel's colour is from the grey behind it. Inside the character (the smoothed
Vision mask, eroded) alpha is 1, outside (dilated) it is 0, and only the wide
band in between is keyed. Then:
  - alpha gets a soft antialiased ramp, so it never shows steps when scaled,
  - edge pixels take the colour of the character just inside them, and the
    outermost pixels lose the render's light rim, so no light or grey line shows
    on the dark board and no dark line on the light one.

`scale` is the picture's size relative to the 1024 px render the numbers were
tuned on (2 for the AI-upscaled picture): distances grow with it, so the same
physical edge is treated the same way, while `aa` (the antialiasing blur, in
pixels of this picture) can stay small to keep a sharper picture sharp.
"""
import cv2
import numpy as np


def background_model(rgb, outside, sigma):
    """The grey behind the character: outside pixels, spread smoothly under it."""
    H, W = outside.shape
    f = max(1, int(round(sigma / 40)))  # the grey is smooth: work small, then scale back
    w = cv2.resize(outside.astype(np.float32), (W // f, H // f), interpolation=cv2.INTER_AREA)
    c = cv2.resize(rgb * outside[..., None].astype(np.float32), (W // f, H // f), interpolation=cv2.INTER_AREA)
    num = cv2.GaussianBlur(c, (0, 0), sigma / f)
    den = cv2.GaussianBlur(w, (0, 0), sigma / f)[..., None]
    return cv2.resize(num / np.maximum(den, 1e-4), (W, H), interpolation=cv2.INTER_LINEAR)


def spread(rgb, solid, sigmas=(1.5, 3.0, 6.0, 12.0)):
    """Colours of `solid` pixels pushed outward into everything else."""
    out = rgb.copy()
    todo = ~solid
    s = solid.astype(np.float32)
    for sigma in sigmas:
        num = cv2.GaussianBlur(rgb * s[..., None], (0, 0), sigma)
        den = cv2.GaussianBlur(s, (0, 0), sigma)
        ok = todo & (den > 0.06)
        out[ok] = num[ok] / den[ok][..., None]
        todo &= ~ok
    return out


def key_matte(rgb_u8, vision_alpha_u8, band=10, soft=(7.0, 26.0), scale=1.0, aa=None):
    s = float(scale)
    aa = 0.95 * s if aa is None else aa
    rgb = rgb_u8.astype(np.float32)
    # Vision's mask is computed small and scaled up: smooth its staircase first
    va = cv2.GaussianBlur(vision_alpha_u8.astype(np.float32) / 255, (0, 0), 2.5 * s) > 0.5
    va = va.astype(np.uint8)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    inner = cv2.erode(va, k, iterations=int(round(band * s)))
    outer = cv2.dilate(va, k, iterations=int(round(band * s)))
    bg = background_model(rgb, outer == 0, 40 * s)
    lab = cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2LAB).astype(np.float32)
    lab_bg = cv2.cvtColor(np.clip(bg, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    # chroma counts double: the grey has none, skin, shirt and marker have plenty
    d = np.sqrt((lab[..., 0] - lab_bg[..., 0]) ** 2 + 4 * (lab[..., 1] - lab_bg[..., 1]) ** 2 + 4 * (lab[..., 2] - lab_bg[..., 2]) ** 2)
    t0, t1 = soft
    a = np.clip((d - t0) / (t1 - t0), 0, 1)
    a = a * a * (3 - 2 * a)
    a = np.where(inner > 0, 1.0, np.where(outer > 0, a, 0.0))
    # drop the weakest, greyest edge pixels, then a real antialiasing ramp
    a = np.clip((a - 0.22) / 0.78, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), aa)
    a = np.where(inner > 0, 1.0, a)
    # colours: everything within 2.5 px (at 1x) of the silhouette takes the colour
    # found 3 px further in, which removes the grey mix and the render's light rim
    solid_core = a > 0.5
    dist = cv2.distanceTransform(solid_core.astype(np.uint8), cv2.DIST_L2, 5)
    deep = dist >= 3.0 * s
    rim = (dist < 2.5 * s)[..., None] | (a <= 0.5)[..., None]
    rgb_out = np.where(rim, spread(rgb, deep, tuple(v * s for v in (1.5, 3.0, 6.0, 12.0))), rgb)
    return rgb_out, a

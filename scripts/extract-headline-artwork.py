"""INTERIM ASSET PREP — lift the "BIRTH OF A / HERO" lettering out of the client's
design mockup as two transparent PNG layers that share one canvas:

  headline-birth-of-a.png   white distressed italic   (luma key)
  headline-hero.png         red brush + swoosh         (red key)

The mockup lettering sits on a near-black background, so each layer's alpha is
keyed from the pixels and its colour un-premultiplied against black. Exported
at 2x (Lanczos) for smoother display scaling. Replace with the designer's
original artwork (PNG/SVG) when available.

usage: python scripts/extract-headline-artwork.py <mockup.png> <out_dir>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

src, out_dir = sys.argv[1], Path(sys.argv[2])
out_dir.mkdir(parents=True, exist_ok=True)

# Lockup canvas in mockup coordinates (covers both lines + brush tails + swoosh).
X0, Y0, X1, Y1 = 104, 234, 646, 568
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)[Y0:Y1, X0:X1]
H, W = a.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
R, G, B = a[..., 0], a[..., 1], a[..., 2]
mn = a.min(-1)


def ramp(v, lo, hi):
    return np.clip((v - lo) / (hi - lo), 0, 1)


# --- white layer: high minimum channel = white/grey ink; red has low G/B. ---
white_box = (xx + X0 <= 603) & (yy + Y0 <= 374)          # stop before the heavy bag at right
alpha_w = ramp(mn, 45, 205) * white_box

# --- red layer: bright, saturated red. The background grunge (far left) and the
#     student's glove (right of the "O") are a much darker crimson. ---
redness = R - np.maximum(G, B)
alpha_r = ramp(R, 95, 195) * ramp(redness, 55, 120)
alpha_r *= (yy + Y0 >= 330)                              # below the first line's cap height
alpha_r *= (xx + X0 <= 641)                              # stop at the glove gap


def unpremultiply(alpha, fallback):
    c = np.where(alpha[..., None] > 0.08, a / np.maximum(alpha[..., None], 1e-3), fallback)
    return np.clip(c, 0, 255)


white_rgb = unpremultiply(alpha_w, np.array([245, 245, 245], np.float32))
red_rgb = unpremultiply(alpha_r, np.array([228, 18, 28], np.float32))
# Keep the inks consistent: white stays neutral; red keeps its own shading.
white_rgb[:] = np.maximum(white_rgb.mean(-1, keepdims=True), 0)


def save(rgb, alpha, name):
    rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    im = im.resize((W * 2, H * 2), Image.LANCZOS)
    im.save(out_dir / name, optimize=True)
    print(name, im.size)


save(white_rgb, alpha_w, "headline-birth-of-a.png")
save(red_rgb, alpha_r, "headline-hero.png")
print("canvas (1x):", W, "x", H)

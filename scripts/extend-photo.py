"""
Extend a hero photo to the left and top for the desktop frame, so the room
carries on behind the copy (slide 01) instead of ending in a black panel.

Nothing new is invented and nobody is copied: the extension is the photo's own
background (window wall, bags, floor, ceiling) repeated larger around the
room's vanishing point, i.e. the room continuing towards the camera. In one-
point perspective the wall, floor and ceiling map onto themselves under that
zoom, so their long lines carry on unbroken. Where a zoomed copy meets the edge
of the one inside it, the two are cross-faded over a few pixels.

The script refuses to save if any extension pixel would come from outside the
people-free zones (SAFE_*), so no person is ever duplicated.

Usage: python scripts/extend-photo.py
Then update the slide's `image.desktop` (src, width, height, left, top) in
src/data/heroSlides.ts if the numbers below change.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent

# Slide 01: "Muay Thai Team Training Portrait" (1672×941).
SOURCE = ROOT / "assets/photos/Muay Thai Team Training Portrait.png"
OUT = ROOT / "public/images/slide-01-birth-of-a-hero.desktop.jpg"
LEFT, TOP = 960, 320  # px added on each side (enough for 3440×1440 down to 1280×800)
VP = (1007.0, 400.0)  # vanishing point: window top + sill, turf edge and bag tops/bottoms meet here
K = 1.46  # zoom per repeat: maps the second bag onto the first, so the rhythm of the wall continues
FEATHER = (60.0, 30.0)  # cross-fade width at the left / top edge of each copy (source px)
# The people are right of x=533 (first boy's elbow) and below y=163 (coach's hair).
SAFE_X, SAFE_Y = 525.0, 160.0
RINGS = 5


def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def sample(img, x, y):
    """Bilinear sample of img (H×W×3 float) at float coords, clamped to the edges."""
    h, w = img.shape[:2]
    x = np.clip(x, 0, w - 1.001)
    y = np.clip(y, 0, h - 1.001)
    x0 = np.floor(x).astype(int)
    y0 = np.floor(y).astype(int)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    a = img[y0, x0]
    b = img[y0, x0 + 1]
    c = img[y0 + 1, x0]
    d = img[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def main():
    src = Image.open(SOURCE).convert("RGB")
    w, h = src.size
    photo = np.asarray(src, dtype=np.float32)
    # Repeats are enlarged, so give them back a little crispness.
    crisp = np.asarray(
        src.filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2)),
        dtype=np.float32,
    )

    cw, ch = w + LEFT, h + TOP
    ys, xs = np.mgrid[0:ch, 0:cw].astype(np.float32)
    px, py = xs - LEFT, ys - TOP  # canvas → source coordinates of the room

    # Layer n is the room zoomed K^n times (n = 0 is the photo itself). Each pixel
    # takes the nearest layer that covers it, cross-faded near that layer's edge.
    remaining = np.ones((ch, cw), dtype=np.float32)  # weight not yet taken by nearer layers
    worst = 0.0
    layers = []
    for n in range(RINGS):
        s = K**n
        qx = VP[0] + (px - VP[0]) / s
        qy = VP[1] + (py - VP[1]) / s
        wgt = smoothstep(np.minimum(qx / FEATHER[0], qy / FEATHER[1]))
        eff = remaining * wgt
        remaining = remaining * (1 - wgt)
        if n > 0:
            used = eff > 1e-3
            unsafe = used & (qx >= SAFE_X) & (qy >= SAFE_Y)
            worst = max(worst, float(eff[unsafe].max()) if unsafe.any() else 0.0)
        layers.append((eff, qx, qy, photo if n == 0 else crisp))

    if worst > 0:
        raise SystemExit(f"Refusing to save: an extension would copy part of a person (weight {worst:.3f}).")
    if remaining.max() > 1e-3:
        raise SystemExit("Not enough repeats to fill the canvas: raise RINGS.")

    out = np.zeros((ch, cw, 3), dtype=np.float32)
    for eff, qx, qy, img in layers:
        mask = eff > 0
        if not mask.any():
            continue
        out[mask] += eff[mask][:, None] * sample(img, qx[mask], qy[mask])

    # The photo itself, untouched, wherever it is not cross-faded.
    first = layers[0][0]
    exact = first >= 1 - 1e-6
    out[exact] = photo[(ys[exact] - TOP).astype(int), (xs[exact] - LEFT).astype(int)]

    Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(
        OUT, quality=90, optimize=True, progressive=True, subsampling=0
    )
    print(f"{OUT.relative_to(ROOT)}: {cw}×{ch}, photo at left={LEFT} top={TOP}")


if __name__ == "__main__":
    main()

"""
Extend chapter 03's "Learning" photo to the left and top for the desktop frame,
so on wide windows the whole photo sits right of the copy, uncropped, and the
room carries on behind the copy (as in chapter 01, see extend-photo.py).

Nobody is copied: the extension is the photo's own window wall, rebuilt from its
colours. The wall is out of focus in the photo, so it is just bands: how it
changes from left to right (pane, post, pane) times how it changes from top to
bottom (sky, lights, sill), both measured where there are no people, then the
floor below the sill with a faint reflection of the windows. The nearest
student's back, which the photo cuts off, melts into it under the copy's shade. The strip
on top, behind the menu, is the photo's top edge (windows and ceiling, out of
focus) drawn out upwards.

Usage: python scripts/extend-learning-photo.py
Then update LEARNING's `desktop` in src/data/heroSlides.ts if the numbers change.
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets/photos/learning.png"
OUT = ROOT / "public/images/slide-03-learning.wide.jpg"
LEFT, TOP = 900, 110  # px added (fills windows up to 2.45:1; wider ones crop the bottom)
EDGE = 14  # px of the photo's top edge drawn out (the whiteboard starts below it)
SILL = 312  # the window sill
# People-free samples: one pane + post + pane across, above the heads; one pane down.
ACROSS = (slice(8, 118), slice(0, 208))  # rows, columns
DOWN = (slice(0, 380), slice(4, 50))
FLOOR = np.array([58.0, 61.0, 70.0])
GROW = 1.22  # each pane is wider than the last: the wall comes towards the camera


def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def main():
    photo = np.asarray(Image.open(SOURCE).convert("RGB"), dtype=np.float32)
    h, w = photo.shape[:2]
    fade_w = 210  # the widest cross-fade into the photo

    across = photo[ACROSS].mean(0)  # 208 × 3
    pane = across[20:50].mean(0)
    across = np.clip(across / pane, 0.04, 1.25)
    down = photo[DOWN].mean(1)  # 380 × 3

    # Canvas x from -LEFT to fade_w. Walk the wall leftwards, there and back over
    # the sample (a mirror, so it joins up), a little wider each time.
    xs = np.arange(-LEFT, fade_w, dtype=np.float32)
    d = np.maximum(-xs, 0.0)
    n = across.shape[0] - 1
    d = np.log1p(d * (GROW - 1) / n) / np.log(GROW) * n  # distance on the wall
    t = d % (2 * n)
    t = np.where(t > n, 2 * n - t, t)
    i = np.floor(t).astype(int).clip(0, n - 1)
    f = (t - i)[:, None]
    wall = across[i] * (1 - f) + across[i + 1] * f
    wall[xs >= 0] = across[0]

    ys = np.arange(h)
    col = np.empty((h, 3), dtype=np.float32)
    col[:SILL] = down[:SILL]
    plate = np.empty((h, len(xs), 3), dtype=np.float32)
    plate[:SILL] = col[:SILL, None] * wall[None]
    # Below the sill: the floor, with the windows faintly reflected in it.
    below = np.arange(h - SILL, dtype=np.float32)
    mirror = np.clip(SILL - 1 - below * 0.62, 0, SILL - 1).astype(int)
    k = (0.3 * np.exp(-below / 420.0) * smoothstep((below - 60) / 110.0))[:, None, None]
    sheen = plate[mirror]  # the posts' reflections run together on the floor
    for _ in range(3):
        sheen = sum(np.roll(sheen, s, axis=1) for s in range(-40, 41, 8)) / 11
    lit = smoothstep((below - 70) / 140.0)[:, None, None]  # dark under the sill
    plate[SILL:] = FLOOR * (0.3 + 0.7 * lit) + k * sheen
    # The sill's edge is soft in the photo.
    edge = smoothstep((ys - (SILL - 12)) / 26.0)[:, None, None]
    soft = slice(SILL - 12, SILL + 14)
    plate[soft] = plate[SILL - 13] * (1 - edge[soft]) + plate[SILL + 14] * edge[soft]

    # Into the photo: quickly where it is window, slowly over the student's back.
    reach = 46 + (fade_w - 46) * smoothstep((ys - 360.0) / 170.0)
    a = smoothstep(xs[None, :] / reach[:, None])[..., None]

    out = np.zeros((h, w + LEFT, 3), dtype=np.float32)
    out[:, LEFT:] = photo
    region = out[:, : LEFT + fade_w]
    region[:] = plate * (1 - a) + region * a

    # Upwards: the top edge mirrored and drawn out.
    up = np.arange(TOP, 0, -1, dtype=np.float32) / TOP * EDGE
    j = np.floor(up).astype(int).clip(0, h - 2)
    g = (up - j)[:, None, None]
    out = np.concatenate([out[j] * (1 - g) + out[j + 1] * g, out])

    rng = np.random.default_rng(3)  # a trace of noise, so the flat tones don't band
    out[:, :LEFT] += rng.normal(0, 1.3, (h + TOP, LEFT, 1))
    Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(
        OUT, quality=92, optimize=True, progressive=True, subsampling=0
    )
    print(f"{OUT.relative_to(ROOT)}: {w + LEFT}x{h + TOP}, photo at left={LEFT} top={TOP}")


if __name__ == "__main__":
    main()

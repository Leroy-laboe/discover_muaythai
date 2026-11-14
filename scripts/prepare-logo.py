"""Prepare the Discover Muaythai logo for dark backgrounds.

The supplied logo is a black badge with white lettering on a white page. This
removes ONLY the white page around the badge (the white connected to the image
border), keeps the badge and lettering exactly as designed, preserves the
anti-aliased outer edge as partial transparency, and trims the padding.

usage: python scripts/prepare-logo.py <logo.png> public/images/discover-muaythai-logo.png
"""
import sys
from collections import deque

import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
lum = np.asarray(Image.open(src).convert("L")).astype(np.float32)
H, W = lum.shape

# 1) Background = light pixels 4-connected to the border (breadth-first fill).
light = lum > 200
outside = np.zeros((H, W), bool)
queue = deque()
for x in range(W):
    for y in (0, H - 1):
        if light[y, x] and not outside[y, x]:
            outside[y, x] = True
            queue.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if light[y, x] and not outside[y, x]:
            outside[y, x] = True
            queue.append((y, x))
while queue:
    y, x = queue.popleft()
    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
        if 0 <= ny < H and 0 <= nx < W and light[ny, nx] and not outside[ny, nx]:
            outside[ny, nx] = True
            queue.append((ny, nx))

# 2) Outer edge band: pixels next to the background that are lighter than the
#    badge are the badge colour anti-aliased against the white page. Un-blend
#    them against the badge's own colour so no artificial outline is added;
#    pixels at or below the badge colour keep their value (they are artwork).
edge = np.zeros((H, W), bool)
for dy in (-2, -1, 0, 1, 2):
    for dx in (-2, -1, 0, 1, 2):
        edge |= np.roll(np.roll(outside, dy, 0), dx, 1)
edge &= ~outside

badge = float(np.median(lum[(lum < 60) & ~outside]))  # dark-grey badge fill
mixed = edge & (lum > badge + 8)

alpha = np.ones((H, W), np.float32)
rgb = np.repeat(lum[..., None], 3, axis=2)
alpha[outside] = 0
rgb[outside] = badge
alpha[mixed] = np.clip((255.0 - lum[mixed]) / (255.0 - badge), 0, 1)
rgb[mixed] = badge
print("badge fill lum:", badge)

# 3) Trim to the badge with a small margin.
ys, xs = np.where(alpha > 0.02)
pad = 4
y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, H)
x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, W)
rgba = np.dstack([rgb, alpha * 255])[y0:y1, x0:x1]
im = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
im.save(out, optimize=True)
print("logo:", im.size, "background px removed:", int(outside.sum()))

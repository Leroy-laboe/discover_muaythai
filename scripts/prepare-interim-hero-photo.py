"""INTERIM ASSET PREP — extract the Discover Muaythai student photograph from the
client's design mockup and remove the mockup's baked-in UI (carousel rings,
copy fragments, edge of the 'HERO' brush). People are not modified: only UI
overlay pixels are restored. Then a dark background extension is added on the
left (step 4) so the photo blends into the page on desktop without a seam.
Replace with the original photo when supplied.

usage: python scripts/prepare-interim-hero-photo.py <mockup.png> public/images/slide-01-birth-of-a-hero.interim.jpg"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
OX, OY = 600, 100  # crop origin in mockup coordinates
a = np.asarray(Image.open(src).convert("RGB").crop((OX, OY, 1672, 941))).astype(np.float32)
H, W = a.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
inpaint = np.zeros((H, W), bool)

def dilate(m, k):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0

def shift(arr, dy, dx, fill):
    o = np.full_like(arr, fill)
    ys = slice(max(dy, 0), H + min(dy, 0)); yd = slice(max(-dy, 0), H + min(-dy, 0))
    xs = slice(max(dx, 0), W + min(dx, 0)); xd = slice(max(-dx, 0), W + min(-dx, 0))
    o[ys, xs] = arr[yd, xd]
    return o

# 1) carousel rings. The ring fill composites as obs = k*orig + m (darken plus a
#    slight grey lift). Fit k, m per channel from a skin sector and a dark-floor
#    sector (just inside vs just outside the ring), then invert inside the disc.
def sector_medians(cx, cy, r, a0):
    d = np.hypot(xx - cx, yy - cy); ang = np.degrees(np.arctan2(yy - cy, xx - cx))
    s = (ang >= a0) & (ang < a0 + 30)
    return np.median(a[s & (d > r - 6) & (d < r - 3)], 0), np.median(a[s & (d > r + 3) & (d < r + 6)], 0)

for cx, cy, r, skin_a, dark_a in [(1625.8 - OX, 474.2 - OY, 23.2, -150, -60),
                                  (1605.8 - OX, 876.7 - OY, 24.0, -150, 0)]:
    i1, o1 = sector_medians(cx, cy, r, skin_a)
    i2, o2 = sector_medians(cx, cy, r, dark_a)
    k = (i1 - i2) / (o1 - o2); m = i1 - k * o1
    print("ring k", k.round(3), "m", m.round(2))
    d = np.hypot(xx - cx, yy - cy)
    inner = d < r - 2.2
    a[inner] = np.clip((a[inner] - m) / k, 0, 255)
    stroke = (d >= r - 2.8) & (d <= r + 2.8)
    glyph = inner & (a.min(-1) > 200) & ((a.max(-1) - a.min(-1)) < 40)
    inpaint |= stroke | (dilate(glyph, 5) & inner)

# 2) mockup copy + button outline at the left edge (over empty floor)
box = (xx < 92) & (yy >= 555) & (yy < 715)
light = (a.min(-1) > 95) & ((a.max(-1) - a.min(-1)) < 50)
inpaint |= dilate(box & light, 5) & box

# 3) right edge of the red 'HERO' brush stroke (stop short of the glove)
r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]
redish = (r_ - np.maximum(g_, b_) > 12)
glove = (xx >= 45) & (yy >= 286) & (yy <= 360)
region = (xx < 46) & (yy >= 235) & (yy < 385) & ~glove
brush = region & redish
inpaint |= dilate(brush, 7) & region
no_source = redish & (xx < 90) & (yy >= 200) & (yy < 420)

# diffusion inpaint (no wrap-around)
known = ~inpaint & ~no_source
f = a.copy(); f[inpaint] = 0
for _ in range(800):
    acc = np.zeros_like(f); cnt = np.zeros((H, W), np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        kn = shift(known, dy, dx, False)
        acc += shift(f, dy, dx, 0) * kn[..., None]; cnt += kn
    upd = inpaint & ~known & (cnt > 0)
    f[upd] = acc[upd] / cnt[upd][:, None]
    known |= upd
    if (known | ~inpaint).all(): break
# a few relaxation passes to smooth fills
for _ in range(60):
    acc = np.zeros_like(f); cnt = np.zeros((H, W), np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ones = shift(~no_source, dy, dx, False)
        acc += shift(f, dy, dx, 0) * ones[..., None]; cnt += ones
    ok = inpaint & (cnt > 0)
    f[ok] = acc[ok] / cnt[ok][:, None]
print("inpainted px:", int(inpaint.sum()))

# 4) Canvas extension (left). The mockup crop ends ~15px left of the first
#    student, so on desktop the photo would stop in a visible vertical seam.
#    Continue the photo's own *background* edge (ceiling / bags / floor, columns
#    0-7 — no people) to the left and let it fall off smoothly into the page
#    colour. Every original pixel is kept unchanged to the right of the seam.
EXTEND = 520        # px of synthetic background added on the left
FALLOFF = 110.0     # px over which the continued background decays (1/e)
INK = np.array([8, 9, 11], np.float32)  # page background (#08090B)

def gaussian_rows(arr, sigma):
    r = int(sigma * 3)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    padded = np.pad(arr, ((r, r), (0, 0)), mode="reflect")
    return np.stack([np.convolve(padded[:, c], k, mode="valid") for c in range(arr.shape[1])], 1)

edge_exact = f[:, 0]                                  # (H, 3) the seam column itself
edge_soft = gaussian_rows(f[:, 0:8].mean(1), 7.0)     # smoothed so it can't streak
dist = np.arange(EXTEND, 0, -1, dtype=np.float32)     # distance from seam per new column
t = np.clip(dist / 24.0, 0, 1)[None, :, None]         # exact → soft over the first 24px
base = edge_exact[:, None, :] * (1 - t) + edge_soft[:, None, :] * t
fall = np.exp(-(dist - 1) / FALLOFF)[None, :, None]
ext = base * fall + INK[None, None, :] * (1 - fall)
ext += np.random.default_rng(7).normal(0, 1.6, ext.shape)   # match photo grain, avoid banding
f = np.concatenate([ext, f], axis=1)
print("extended:", f.shape[1], "x", f.shape[0], f"(+{EXTEND}px synthetic background on the left)")

Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).save(out, quality=92, subsampling=0, optimize=True)

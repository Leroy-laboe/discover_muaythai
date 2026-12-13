"""
Put the client's own photos into the "Get Involved" cards, keeping the
mockup's shapes:

  join.webp     "Join a Programme"     assets/photos/PROGRAM.jpeg
  partner.webp  "Partner with DMT"     assets/photos/building midset.jpeg
  support.webp  "Support Our Mission"  assets/photos/glove.jfif
  top.webp      the photo top right    assets/photos/academy.jpeg
  top-m.webp    the same, for phones

The cards' art cut from the mockup (card-1/2/3.webp, by
scripts/extract-involved-art.py) is the template: the white wave under the
white cards' photos, and the red card's red body, are kept from it, and the
new photo goes behind them.

The photo top right keeps the shape of the mockup's (photo.webp: its curved
white edge in its alpha) and the red brush strokes on its corners, lifted off
the old photo by their colour and laid over the new one.

A card's photo is placed at a given height on the card (`fit`: its height over the
card's), so the people in it are not cut; where it does not reach the card's
sides, the same photo, blurred and darkened, fills them, and its edges melt
into that.

usage: python scripts/compose-involved-photos.py [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "assets" / "photos"  # the client's originals, kept out of the site
ART = ROOT / "public" / "images" / "involved"

# name: (template, photo, the part of it to use or None, fit, focus x, focus y, fill)
# `fit` is the photo's height as a share of the photo window's (None: it covers the window); focus 0..1
# places it (0.5 = centred). `fill`, where the photo does not reach the sides: "blur" (the photo blurred
# and darkened) or "edge" (its edge pixels carried on, for a plain backdrop).
CARDS = {
    "join": ("card-1.webp", "PROGRAM.jpeg", None, 1.85, 0.5, 0.78, "blur"),
    "partner": ("card-2.webp", "building midset.jpeg", (0, 0, 2000, 1240), None, 0.5, 0.2, "blur"),  # (the caption strip cut off)
    "support": ("card-3.webp", "glove.jfif", None, 1.02, 0.9, 0.15, "edge"),
}

# The photo top right: (photo, fit, focus x, focus y, fill) as for the cards; its strokes are the strongly
# red pixels left of STROKES[0] and right of STROKES[1] (the old photo's own reds, skin and a logo, lie
# between). The shape is twice as wide as the photo, so covering it would show only half the photo's
# height: it is drawn smaller (about two thirds of its height shows), against the right edge, the whole
# scene in view right of the white curve; the strip under the curve is the photo blurred.
TOP = ("academy.jpeg", 1.53, 1.0, 0.24, "blur")
STROKES = (440, 1690)
# For phones: the part of the photo to show, at the size of the phones' crop.
TOP_PHONE = ((0, 90, 1600, 776), (1330, 570))


def grade(rgb):
    """A light grade, toward the mockup's darker photo: bright windows rolled off, a touch more contrast and warmth."""
    x = rgb / 255
    knee = 0.62
    x = x - 0.3 * np.clip(x - knee, 0, None) ** 2 / (1 - knee)
    x = 0.42 + (x - 0.42) * 1.08
    x = x * np.array([1.02, 1.0, 0.97])
    return np.clip(x, 0, 1) * 255


def smooth_edge(inside, sigma, from_top=0):
    """Per column, where the template's own colour (wave or red) starts, as a smooth curve.

    From the foot up (the white wave runs to the card's foot); or, with `from_top` = n, the first place
    from the top where it runs on for n px (the red body, whose rounded foot corners are not red).
    """
    h, w = inside.shape
    if from_top:
        # (cumulative counts: a run of n from y is all inside when the count over it is n)
        c = np.vstack([np.zeros((1, w)), np.cumsum(inside, 0)])
        full = (c[from_top:] - c[:-from_top]) >= from_top  # full[y]: inside over [y, y + n)
        top = np.where(full.any(0), full.argmax(0), h).astype(float)
    else:
        top = np.full(w, h, float)
        for x in range(w):
            col = inside[:, x]
            y = h
            while y > 0 and col[y - 1]:
                y -= 1
            top[x] = y
    # (a few columns at the very sides are not the template's colour all the way down: the median drops them)
    top = ndi.median_filter(top, size=max(3, w // 20), mode="nearest")
    return ndi.gaussian_filter1d(top, sigma, mode="nearest")


def place(photo, w, h, fit, fx, fy, fill):
    """The photo on a w×h window: `fit` times the window's height (None: cover), placed by (fx, fy), filled round it."""
    src = photo

    def cover(img):
        k = max(w / img.width, h / img.height)
        img = img.resize((round(img.width * k), round(img.height * k)), Image.Resampling.LANCZOS)
        x = round((img.width - w) * fx)
        y = round((img.height - h) * fy)
        return np.asarray(img.crop((x, y, x + w, y + h)), float)

    if fit is None:
        return cover(src)
    ph = round(h * fit)
    pw = round(src.width * ph / src.height)
    if pw >= w:
        return cover(src.resize((pw, ph), Image.Resampling.LANCZOS))
    front = np.asarray(src.resize((pw, ph), Image.Resampling.LANCZOS), float)
    x0 = round((w - pw) * fx)
    y0 = round((h - ph) * fy)
    if fill == "edge":
        # The photo's own sides carried on outwards, softened.
        ys = np.clip(np.arange(h) - y0, 0, ph - 1)
        xs = np.clip(np.arange(w) - x0, 0, pw - 1)
        back = front[ys][:, xs]
        back = np.stack([ndi.gaussian_filter(back[..., c], (2, w * 0.02)) for c in range(3)], -1)
    else:
        back = cover(src)
        back = np.stack([ndi.gaussian_filter(back[..., c], w * 0.03) for c in range(3)], -1) * 0.55
    # Its sides melt into the fill.
    side = max(1, round(pw * 0.07))
    a = np.ones(pw)
    a[:side] = np.linspace(0, 1, side)
    a[-side:] = np.linspace(1, 0, side)
    a = (a * a * (3 - 2 * a))[None, :, None]
    out = back.copy()
    ys, ye = max(y0, 0), min(y0 + ph, h)
    xs, xe = max(x0, 0), min(x0 + pw, w)
    f = front[ys - y0 : ye - y0, xs - x0 : xe - x0]
    out[ys:ye, xs:xe] = f * a[:, xs - x0 : xe - x0] + out[ys:ye, xs:xe] * (1 - a[:, xs - x0 : xe - x0])
    return out


def top_photo(preview):
    base = np.asarray(Image.open(ART / "photo.webp").convert("RGBA"), float)
    rgb, alpha = base[..., :3], base[..., 3]
    h, w = alpha.shape
    name, fit, fx, fy, fill = TOP
    src = Image.open(PHOTOS / name).convert("RGB")
    new = grade(place(src, w, h, fit, fx, fy, fill))
    redness = rgb[..., 0] - np.maximum(rgb[..., 1], rgb[..., 2])
    xs = np.arange(w)
    strips = (xs < STROKES[0]) | (xs > STROKES[1])
    stroke = np.clip((redness - 50) / 90, 0, 1) * strips[None, :]
    out = new * (1 - stroke[..., None]) + rgb * stroke[..., None]
    img = Image.fromarray(np.dstack([out, alpha]).clip(0, 255).round().astype(np.uint8), "RGBA")
    img.save(ART / "top.webp", quality=86, method=6)
    part, size = TOP_PHONE
    phone = src.crop(part).resize(size, Image.Resampling.LANCZOS)
    phone = Image.fromarray(grade(np.asarray(phone, float)).round().astype(np.uint8))
    phone.save(ART / "top-m.webp", quality=86, method=6)
    print(f"top.webp {w}x{h}, top-m.webp {size[0]}x{size[1]}")
    if preview:
        flat = Image.new("RGB", img.size, (253, 252, 253))
        flat.paste(img, mask=img.getchannel("A"))
        flat.save(preview / "top.jpg", quality=86)
        phone.save(preview / "top-m.jpg", quality=86)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    if args.preview:
        args.preview.mkdir(parents=True, exist_ok=True)
    top_photo(args.preview)
    for name, (template, photo, part, fit, fx, fy, fill) in CARDS.items():
        base = np.asarray(Image.open(ART / template).convert("RGB"), float)
        h, w = base.shape[:2]
        if name == "partner":
            # The red body: pure red (the old photo's sunlit skin is red-orange, with more green).
            rd = base[..., 0] - np.maximum(base[..., 1], base[..., 2])
            inside = (rd > 110) & (base[..., 1] < 70)
        else:
            # The white wave: near-white, from the foot up.
            inside = base.min(-1) > 225
        edge = smooth_edge(inside, sigma=w * 0.004, from_top=40 if name == "partner" else 0)
        yy = np.mgrid[:h, :w][0]
        keep = np.clip(yy - edge[None, :] + 0.5, 0, 1)  # anti-aliased
        window = min(h, int(np.ceil(edge.max())) + 6)  # the photo fills down to under the lowest point of the curve
        src = Image.open(PHOTOS / photo).convert("RGB")
        if part:
            src = src.crop(part)
        top = np.zeros_like(base)
        top[:window] = place(src, w, window, fit, fx, fy, fill)
        if window < h:
            top[window:] = top[window - 1 : window]  # (hidden under the wave or the red)
        out = top * (1 - keep[..., None]) + base * keep[..., None]
        img = Image.fromarray(np.clip(out, 0, 255).round().astype(np.uint8))
        img.save(ART / f"{name}.webp", quality=88, method=6)
        print(f"{name}.webp {w}x{h}, photo window {w}x{window}")
        if args.preview:
            args.preview.mkdir(parents=True, exist_ok=True)
            img.save(args.preview / f"{name}.jpg", quality=86)


if __name__ == "__main__":
    main()

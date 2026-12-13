"""
Cut the "Our Partners & Collaborators" section's art out of the client's
mockup (drawn at 1671×941, the hero's grid):

  photo.webp         the handshake photo with its brushed left edge and the
                     red strokes over its top-right corner (alpha); its foot
                     fades out (the page scales the photo up to the screen's
                     right edge on wide screens, past the end of the logo strip)
  photo-m.webp       the same photo for phones: the two men and the handshake
  brush-bl.webp      the red strokes in the bottom-left corner (alpha)
  brush-br.webp      the red strokes in the bottom-right corner (alpha)
  band.webp          the red "Become a Partner" band with its copy, icon tile
                     and button painted out (its faint fighters stay)
  card-*.webp        the three collaboration photos
  logo-*.webp        the three partner logos as drawn in the mockup (alpha)

The paper itself is plain (#fdfcfd): the page draws it.

The photos and logos are small in the mockup: with --enhanced DIR, each is
taken from DIR/<name>.jpg (or .png) when there is one, its crop enlarged by
scripts/upscale-photo.py (see README); --crops DIR writes the crops to enlarge.

usage: python scripts/extract-partners-art.py [--crops DIR] [--enhanced DIR] [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Trusted Partnerships, Shared Impact.png"
OUT = ROOT / "public" / "images" / "partners"
PAPER = np.array([253.0, 252.0, 253.0])
FOOT_FADE = 22  # px of the photo's foot that fade out

# x0, y0, x1, y1 in mockup px (x1, y1 exclusive).
COPY = [(78, 30, 515, 52), (74, 66, 762, 137), (74, 137, 598, 206), (80, 218, 670, 306)]  # eyebrow, headline lines, intro
PHOTO_BOX = (600, 0, 1671, 346)
PHONE = (900, 0, 1560, 335)  # the photo's crop for phones
STRIP = (56, 335, 1619, 449)
STRIP_R = 30
BRUSH_BL = (0, 790, 125, 941)
BRUSH_BR = (1530, 800, 1671, 941)
BAND = (118, 785, 1557, 909)
BAND_R = 25
BAND_TILE = (222, 798, 324, 897)
BAND_DIVIDER = (345, 806, 357, 886)
BAND_TEXT = [(378, 804, 795, 848), (380, 853, 992, 888)]
BAND_BUTTON = (1176, 812, 1488, 883)
CARD_PHOTOS = [(46, 538, 319, 756), (582, 538, 838, 756), (1102, 538, 1385, 756)]
CARD_R = 24
LOGOS = {
    "logo-petronas": (442, 349, 664, 432),
    "logo-iquinas": (750, 363, 956, 413),
    "logo-yasan": (1054, 358, 1285, 427),
}


def boxes_mask(shape, boxes, grow=0):
    m = np.zeros(shape, bool)
    for x0, y0, x1, y1 in boxes:
        m[max(y0 - grow, 0) : y1 + grow, max(x0 - grow, 0) : x1 + grow] = True
    return m


def rounded_mask(shape, box, radius, grow=0.0):
    """Inside a rounded box, `grow` px further out (or in, if negative)."""
    x0, y0, x1, y1 = box
    yy, xx = np.mgrid[: shape[0], : shape[1]].astype(float)
    r = radius + grow
    cx = np.clip(xx, x0 + radius, x1 - 1 - radius)
    cy = np.clip(yy, y0 + radius, y1 - 1 - radius)
    return (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r


def fill(img, hole, scales=(2, 4, 8, 16, 32, 64, 128), source=None):
    """Fill `hole` from the pixels around it (those in `source`, if given), finest scale first."""
    out = img.copy()
    known = (~hole if source is None else source & ~hole).astype(float)
    todo = hole.copy()
    for sigma in scales:
        w = ndi.gaussian_filter(known, sigma)
        est = np.stack([ndi.gaussian_filter(img[..., c] * known, sigma) for c in range(3)], -1) / np.maximum(w, 1e-6)[..., None]
        ok = todo & (w > 0.25)
        out[ok] = est[ok]
        todo &= ~ok
    out[todo] = est[todo]
    soft = np.stack([ndi.gaussian_filter(out[..., c], 1.2) for c in range(3)], -1)
    edge = ndi.binary_dilation(hole, iterations=2) & hole
    out[edge] = soft[edge]
    return out


def unmix_down(p, under, floor=0.06):
    """Alpha of paint over near-white `under`: how far it has darkened (paint lighter than
    the paper cannot be told from it, so it is left out)."""
    a = np.clip(((under - p) / np.maximum(under, 1)).max(-1), 0, 1)
    return np.clip((a - floor) / (1 - floor), 0, 1)


def colour(p, under, a):
    rgb = (p - (1 - a[..., None]) * under) / np.maximum(a[..., None], 1e-3)
    return np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)


def red_over(p, under, keep, floor=0.04):
    """Red paint over `under` (the paper or a photo), from how much redder the pixel is."""
    rd = p[..., 0] - np.maximum(p[..., 1], p[..., 2])
    rd_under = under[..., 0] - np.maximum(under[..., 1], under[..., 2])
    paint = 222.0  # the strokes' own red: R − max(G, B) where they are solid
    a = np.nan_to_num(np.clip((rd - rd_under) / np.maximum(paint - rd_under, 1), 0, 1))
    a = np.clip((a - floor) / (1 - floor), 0, 1) * keep
    return np.dstack([colour(p, under, a), a * 255])


def color_to_alpha(p, bg):
    """A drawing on white (`bg`) as RGBA: the white taken out."""
    a = np.clip(((bg - p) / np.maximum(bg, 1)).max(-1), 0, 1)
    a = np.clip((a - 0.03) / 0.97, 0, 1)
    return np.dstack([colour(p, bg, a), a * 255])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crops", type=Path, help="write the crops to enlarge here")
    ap.add_argument("--enhanced", type=Path, help="take enlarged crops from here, where there are")
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    shape = (h, w)
    rd = mock[..., 0] - np.maximum(mock[..., 1], mock[..., 2])
    OUT.mkdir(parents=True, exist_ok=True)

    def save(a, name, **kw):
        mode = "RGBA" if a.shape[-1] == 4 else "RGB"
        Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), mode).save(OUT / name, **kw)

    def crop_out(img, name):
        if args.crops:
            args.crops.mkdir(parents=True, exist_ok=True)
            Image.fromarray(np.clip(img, 0, 255).round().astype(np.uint8)).save(args.crops / f"{name}.png")

    def enlarged(name):
        if not args.enhanced:
            return None
        for ext in (".jpg", ".png"):
            f = args.enhanced / f"{name}{ext}"
            if f.exists():
                return np.asarray(Image.open(f).convert("RGB"), float)
        return None

    # --- The photo ------------------------------------------------------------
    px0, py0, px1, py1 = PHOTO_BOX
    sub = (slice(py0, py1), slice(px0, px1))
    copy = boxes_mask(shape, COPY, grow=3)
    below_strip = rounded_mask(shape, STRIP, STRIP_R, grow=26) & (np.mgrid[:h, :w][0] >= STRIP[1] - 2)
    differs = (np.abs(mock - PAPER).max(-1) > 22) & ~copy & ~below_strip & boxes_mask(shape, [PHOTO_BOX])
    # The photo runs off the top and the right: carry the mask on past them first.
    e = 8
    m = np.pad(differs[sub], ((e, 0), (0, e)), mode="edge")
    m = ndi.binary_closing(m, iterations=4)
    # Holes in it (pale banners) are photo too, also where they reach the top or the right.
    m = ndi.binary_fill_holes(np.pad(m, ((1, 0), (0, 1)), constant_values=True))[1:, :-1]
    solid_sub = m[e:, :-e]
    core = ndi.binary_erosion(m, iterations=2)[e:, :-e]
    clean = mock[sub]
    # Alpha: solid inside, unmixed from the paper along the brushed edge; the foot fades out.
    a1 = np.maximum(core.astype(float), unmix_down(clean, PAPER, floor=0.08))
    a1 *= ~(copy[sub] | below_strip[sub])
    a1 *= np.clip((py1 - py0 - 1 - np.arange(py1 - py0)) / FOOT_FADE, 0, 1)[:, None]
    crop_out(np.where(a1[..., None] > 0, clean, PAPER), "photo")

    big = enlarged("photo")
    if big is not None:
        s = big.shape[1] / (px1 - px0)
        a = np.asarray(Image.fromarray((a1 * 255).astype(np.uint8)).resize((big.shape[1], big.shape[0]), Image.BILINEAR), float) / 255
        src = big
        print(f"photo: enlarged {s:.2f}x, {big.shape[1]}x{big.shape[0]}")
    else:
        s, a, src = 1.0, a1, clean
    rgb = np.where(a[..., None] >= 0.999, src, colour(src, PAPER, a))
    save(np.dstack([rgb, a * 255]), "photo.webp", quality=86, method=6)
    # Phones: just the people.
    qx0, qy0, qx1, qy1 = (round((v - o) * s) for v, o in zip(PHONE, (px0, py0, px0, py0)))
    save(src[qy0:qy1, qx0:qx1], "photo-m.webp", quality=86, method=6)

    # --- The corner strokes (over the paper; not the band) ---------------------
    band = rounded_mask(shape, BAND, BAND_R, grow=3)
    for name, box in [("brush-bl", BRUSH_BL), ("brush-br", BRUSH_BR)]:
        x0, y0, x1, y1 = box
        keep = ((rd > 8) & ~band)[y0:y1, x0:x1]
        keep = ndi.gaussian_filter(ndi.binary_dilation(keep, iterations=2).astype(float), 0.8)
        p = mock[y0:y1, x0:x1]
        save(red_over(p, np.broadcast_to(PAPER, p.shape), keep), f"{name}.webp", quality=90, method=6)

    # --- The band -------------------------------------------------------------
    lum = mock.mean(-1)
    hole = boxes_mask(shape, [BAND_TILE, BAND_DIVIDER]) | boxes_mask(shape, [BAND_BUTTON], grow=6)
    hole |= ndi.binary_dilation(boxes_mask(shape, BAND_TEXT) & (lum > 150) & (mock[..., 1] > 120), iterations=3)
    inside = rounded_mask(shape, BAND, BAND_R, grow=-2)
    hole |= ~inside
    x0, y0, x1, y1 = BAND
    s_ = (slice(y0, y1), slice(x0, x1))
    band_img = fill(mock[s_], hole[s_], scales=(3, 6, 12, 24, 48), source=inside[s_])
    # (the band is soft: smooth over the filled parts so no outline is left)
    soft = np.stack([ndi.gaussian_filter(band_img[..., c], 5) for c in range(3)], -1)
    k = ndi.gaussian_filter(ndi.binary_dilation(hole[s_] & inside[s_], iterations=4).astype(float), 3)[..., None]
    band_img = band_img * (1 - k) + soft * k
    save(band_img, "band.webp", quality=86, method=6)

    # --- The collaboration photos ----------------------------------------------
    for i, box in enumerate(CARD_PHOTOS):
        x0, y0, x1, y1 = box
        # Only its left corners are rounded (the card's); fill them in.
        corners = ~rounded_mask(shape, (x0, y0 - 1, x1 + 60, y1 + 1), CARD_R, grow=-3)
        corners |= boxes_mask(shape, [(x0, y0, x0 + 2, y1)])  # its anti-aliased left edge
        s_ = (slice(y0, y1), slice(x0, x1))
        img = fill(mock[s_], corners[s_], scales=(2, 4, 8, 16))
        name = f"card-{i + 1}"
        crop_out(img, name)
        big = enlarged(name)
        save(big if big is not None else img, f"{name}.webp", quality=86, method=6)

    # --- The logos (as drawn in the mockup; official files should replace them) ---
    for name, (x0, y0, x1, y1) in LOGOS.items():
        img = mock[y0:y1, x0:x1]
        crop_out(img, name)
        big = enlarged(name)
        src = big if big is not None else img
        bg = np.median(np.concatenate([src[:2].reshape(-1, 3), src[-2:].reshape(-1, 3)]), 0)
        save(color_to_alpha(src, np.broadcast_to(bg, src.shape)), f"{name}.webp", quality=92, method=6)

    if args.preview:
        args.preview.mkdir(parents=True, exist_ok=True)
        for f in OUT.glob("*.webp"):
            lay = np.asarray(Image.open(f).convert("RGBA"), float)
            la = lay[..., 3:] / 255
            bg = np.zeros_like(lay[..., :3])
            bg[..., 2] = 160
            Image.fromarray((lay[..., :3] * la + bg * (1 - la)).astype(np.uint8)).save(args.preview / f"{f.stem}.png")


if __name__ == "__main__":
    main()

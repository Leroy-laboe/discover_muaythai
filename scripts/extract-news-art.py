"""
Cut the "News & Updates" section's art out of the client's mockup (drawn at
1672×941, the hero's grid):

  backdrop.webp      the paper with everything on it painted out but the misty
                     mountains along the foot and the haze on the left;
                     continued PAD px past each side for wide screens
  brush-top.webp     the pale red strokes along the top (with alpha)
  brush-corner.webp  the red strokes in the bottom-left corner (with alpha)
  tree.webp          the leaves in the top-right corner (with alpha)
  card-brush.webp    the red sweep across the featured card's bottom-right
                     corner (with alpha), drawn over whichever story is featured
  story-*.webp       the three stories' photos: the featured one with its copy,
                     tag, button and brush painted out; the two small ones
                     with their rounded corners filled

The photos are small in the mockup and the small ones are shown featured too,
at twice their size: with --enhanced DIR, a photo is taken from
DIR/story-N when there is one (the crop enlarged by
scripts/upscale-photo.py, as .jpg or .png; see README). --crops DIR writes
the crops to enlarge.

Alpha is taken against the paper (or, for the card's brush, the photo) under
the paint: a stroke pixel is unmixed into the paint's colour and how much of it
covers the paper.

usage: python scripts/extract-news-art.py [--crops DIR] [--enhanced DIR] [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Discover Muaythai News & Updates.png"
OUT = ROOT / "public" / "images" / "news"
PAD = 320

# x0, y0, x1, y1 in mockup px (x1, y1 exclusive).
COPY = [
    (80, 40, 365, 70),  # eyebrow and its rule
    (80, 84, 900, 162),  # headline
    (965, 84, 985, 160),  # divider
    (1012, 88, 1565, 156),  # intro
    (740, 852, 940, 882),  # dashes
]
FEATURED = (58, 213, 866, 819)  # the featured card
SIDE = [(894, 220, 1637, 479), (894, 506, 1637, 755)]  # the small cards
SIDE_PHOTO = [(899, 223, 1261, 472), (900, 509, 1262, 748)]
VIEW_ALL = (1265, 811, 1587, 889)
# On the featured card: the tag, the date, the title's lines, the summary's
# lines (white glyphs only: the shirt's print is close), the button.
ON_FEATURED_BOX = [(90, 238, 286, 302), (86, 734, 350, 808)]
ON_FEATURED_INK = [
    (98, 496, 246, 525),
    (95, 538, 558, 582),
    (95, 580, 540, 618),
    (95, 621, 476, 662),
    (97, 674, 562, 701),
    (97, 702, 672, 727),
]
# The card's brush: below the line through these two points (and the corner),
# but not the red trim on the shirt's sleeve.
CARD_BRUSH_LINE = ((480, 845), (866, 655))
SLEEVE_TRIM = (824, 636, 848, 692)
CARD_BRUSH_BOX = (480, 640, 866, 819)
BRUSH_TOP = (880, 0, 1290, 64)
BRUSH_CORNER = (0, 820, 300, 941)
TREE = (1470, 0, 1672, 160)
PHOTO_RADIUS = 16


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


def paint_layer(mock, clean, box, keep, floor=0.06):
    """The paint in `box` as RGBA against the paper under it (any colour: the least alpha that explains it)."""
    x0, y0, x1, y1 = box
    p, q = mock[y0:y1, x0:x1], clean[y0:y1, x0:x1]
    # How far each channel has moved from the paper, towards black or towards white.
    down = (q - p) / np.maximum(q, 1)
    up = (p - q) / np.maximum(255 - q, 1)
    a = np.clip(np.maximum(down, up).max(-1), 0, 1)
    a = np.clip((a - floor) / (1 - floor), 0, 1) * keep[y0:y1, x0:x1]
    rgb = (p - (1 - a[..., None]) * q) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)
    return np.dstack([rgb, a * 255])


def red_layer(mock, clean, box, keep, paint_g=12.0, floor=0.05):
    """Red paint in `box` as RGBA against the paper under it (from how far the green has dropped)."""
    x0, y0, x1, y1 = box
    p, q = mock[y0:y1, x0:x1], clean[y0:y1, x0:x1]
    a = np.clip((q[..., 1] - p[..., 1]) / np.maximum(q[..., 1] - paint_g, 1), 0, 1)
    a = np.clip((a - floor) / (1 - floor), 0, 1) * keep[y0:y1, x0:x1]
    rgb = (p - (1 - a[..., None]) * q) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)
    return np.dstack([rgb, a * 255])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crops", type=Path, help="write the photo crops here (to enlarge)")
    ap.add_argument("--enhanced", type=Path, help="take enlarged photos from here, where there are")
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    shape = (h, w)
    lum = mock.mean(-1)
    redness = mock[..., 0] - np.maximum(mock[..., 1], mock[..., 2])
    OUT.mkdir(parents=True, exist_ok=True)

    def save(a, name, **kw):
        mode = "RGBA" if a.shape[-1] == 4 else "RGB"
        Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), mode).save(OUT / name, **kw)

    # --- The featured photo and its brush -------------------------------------
    fx0, fy0, fx1, fy1 = FEATURED
    # The copy's glyphs, just covered: the photo between them fills them in from close by.
    ink = boxes_mask(shape, ON_FEATURED_INK) & (lum > 105)
    marks = ndi.binary_dilation(ink, iterations=3)
    # The tag and the button, with the red glow they cast on the photo around them.
    pills = boxes_mask(shape, ON_FEATURED_BOX, grow=6) | (boxes_mask(shape, ON_FEATURED_BOX, grow=34) & (redness > 14))
    marks |= ndi.binary_dilation(pills, iterations=2)
    (lx0, ly0), (lx1, ly1) = CARD_BRUSH_LINE
    yy, xx = np.mgrid[:h, :w].astype(float)
    below = yy > ly0 + (xx - lx0) * (ly1 - ly0) / (lx1 - lx0)
    sweep = below & boxes_mask(shape, [CARD_BRUSH_BOX]) & ~boxes_mask(shape, [SLEEVE_TRIM])
    # The brush: red over the dark. (The shirt's own red, its logo, is above the line.)
    brush = sweep & (redness > 28)
    # (its edge is lit: not photo)
    inside = rounded_mask(shape, FEATURED, 30, grow=-3)
    hole = marks | ndi.binary_dilation(brush, iterations=2) | ~inside
    sub = (slice(fy0, fy1), slice(fx0, fx1))
    photo = fill(mock[sub], hole[sub], scales=(2, 4, 8, 16, 32, 64))
    # The brush, unmixed from the dark under it (its paint: the reddest of it).
    under = photo
    p = mock[sub]
    paint = np.array([238.0, 4.0, 22.0])
    rd = p[..., 0] - np.maximum(p[..., 1], p[..., 2])
    rd_under = under[..., 0] - np.maximum(under[..., 1], under[..., 2])
    a = np.clip((rd - rd_under) / (paint[0] - paint[1] - rd_under), 0, 1)
    a = np.nan_to_num(a)
    a = np.clip((a - 0.04) / 0.96, 0, 1) * ndi.gaussian_filter(sweep[sub].astype(float), 1.0)
    rgb = (p - (1 - a[..., None]) * under) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)
    # Its lit edge: carry the paint out from inside (the page rounds the card off).
    near = ndi.distance_transform_edt(~inside[sub], return_distances=False, return_indices=True)
    a = np.where(inside[sub], a, a[near[0], near[1]])
    rgb = np.where(inside[sub][..., None], rgb, rgb[near[0], near[1]])
    bx0, by0, bx1, by1 = CARD_BRUSH_BOX
    layer = np.dstack([rgb, a * 255])[by0 - fy0 : by1 - fy0, bx0 - fx0 : bx1 - fx0]
    save(layer, "card-brush.webp", quality=90, method=6)

    photos = {"story-1": photo}
    for i, box in enumerate(SIDE_PHOTO):
        x0, y0, x1, y1 = box
        corners = ~rounded_mask(shape, box, PHOTO_RADIUS, grow=-2.5)
        s = (slice(y0, y1), slice(x0, x1))
        photos[f"story-{i + 2}"] = fill(mock[s], corners[s], scales=(2, 4, 8, 16))

    for name, img in photos.items():
        if args.crops:
            args.crops.mkdir(parents=True, exist_ok=True)
            Image.fromarray(np.clip(img, 0, 255).round().astype(np.uint8)).save(args.crops / f"{name}.png")
        big = next((args.enhanced / f"{name}{ext}" for ext in (".jpg", ".png") if (args.enhanced / f"{name}{ext}").exists()), None) if args.enhanced else None
        if big:
            out = Image.open(big).convert("RGB")
            print(f"{name}: enlarged, {out.width}x{out.height}")
            out.save(OUT / f"{name}.webp", quality=86, method=6)
        else:
            save(img, f"{name}.webp", quality=88, method=6)

    # --- The paper ------------------------------------------------------------
    header = ndi.binary_dilation(boxes_mask(shape, COPY[:4]) & (lum < 246), iterations=5)
    hole = header | ndi.binary_dilation(boxes_mask(shape, COPY[4:]) & (lum < 246), iterations=4)
    # The cards, with their glow and shadows (there are no mountains under them).
    cards = rounded_mask(shape, FEATURED, 30, grow=44)
    for box in SIDE:
        cards |= rounded_mask(shape, box, 22, grow=30)
    hole |= cards
    # The button stands on the mountains: only the button itself is filled in,
    # its glow (pink light over the grey) is unmixed off them.
    hole |= rounded_mask(shape, VIEW_ALL, 38, grow=3)
    ring = rounded_mask(shape, VIEW_ALL, 38, grow=56) & ~hole
    glow_r, glow_g = 235.0, 15.0
    a = np.clip((mock[..., 0] - mock[..., 1]) / (glow_r - glow_g), 0, 0.85)
    grey = np.clip((mock[..., 1] - a * glow_g) / (1 - a), 0, 255)
    base = mock.copy()
    base[ring] = grey[ring][:, None]
    # The brushes (only the red: the mountains run under the one in the corner) and the leaves.
    red_paint = (redness > 10) & boxes_mask(shape, [BRUSH_TOP, BRUSH_CORNER]) & ~cards
    leaves = ((np.ptp(mock, -1) > 18) | (lum < 236)) & boxes_mask(shape, [TREE]) & ~boxes_mask(shape, COPY[:4], grow=4)
    hole |= ndi.binary_dilation(red_paint | leaves, iterations=4)
    clean = fill(base, hole)
    # The paper is soft: smooth where the cards and the copy were, so no outline is left.
    smooth = np.stack([ndi.gaussian_filter(clean[..., c], 10) for c in range(3)], -1)
    k = ndi.gaussian_filter(ndi.binary_dilation(cards | header, iterations=10).astype(float), 6)[..., None]
    clean = clean * (1 - k) + smooth * k

    # The brushes and the leaves, against the paper.
    reds = ndi.binary_dilation(red_paint, iterations=3)
    save(red_layer(mock, clean, BRUSH_TOP, reds), "brush-top.webp", quality=90, method=6)
    save(red_layer(mock, clean, BRUSH_CORNER, reds), "brush-corner.webp", quality=90, method=6)
    save(paint_layer(mock, clean, TREE, ndi.binary_dilation(leaves, iterations=3), floor=0.03), "tree.webp", quality=90, method=6)

    # Wide screens: the edges mirrored outwards, softening as they go.
    wide = np.concatenate([clean[:, PAD - 1 :: -1], clean, clean[:, : w - PAD - 1 : -1]], 1)
    blur = np.stack([ndi.gaussian_filter(wide[..., c], 18) for c in range(3)], -1)
    x = np.arange(wide.shape[1])
    dist = np.maximum(PAD - x, x - (PAD + w - 1)).clip(0) / PAD
    k = np.clip(dist * 1.4, 0, 1)[None, :, None]
    wide = wide * (1 - k) + blur * k
    save(wide, "backdrop.webp", quality=84, method=6)

    if args.preview:
        args.preview.mkdir(parents=True, exist_ok=True)
        Image.fromarray(np.clip(clean, 0, 255).astype(np.uint8)).save(args.preview / "news-clean.png")
        Image.fromarray(np.clip(photo, 0, 255).astype(np.uint8)).save(args.preview / "news-story-1.png")
        # The card's brush over grey, to see its alpha.
        la = layer[..., 3:] / 255
        grey = np.full(layer[..., :3].shape, 128.0)
        Image.fromarray((layer[..., :3] * la + grey * (1 - la)).astype(np.uint8)).save(args.preview / "news-card-brush.png")
        for name, box in [("brush-top", BRUSH_TOP), ("brush-corner", BRUSH_CORNER), ("tree", TREE)]:
            lay = np.asarray(Image.open(OUT / f"{name}.webp").convert("RGBA"), float)
            la = lay[..., 3:] / 255
            bg = np.zeros_like(lay[..., :3])
            bg[..., 2] = 160
            Image.fromarray((lay[..., :3] * la + bg * (1 - la)).astype(np.uint8)).save(args.preview / f"news-{name}.png")


if __name__ == "__main__":
    main()

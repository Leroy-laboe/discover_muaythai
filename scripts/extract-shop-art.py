"""
Cut the shop page's photos out of the client's shop mockup
(assets/shop/shop-mockup.png, 1024×1536):

  product-wraps.webp  the hand wraps: "Shop by Category"'s Accessories photo, down
                      to where its copy starts, its rounded corners filled in
                      (the page leaves the category cards out)
  product-tee.webp    "Featured Merchandise": each card's product shot on its
  product-hoodie.webp flat grey (#f2f2f2, the page's card colour), the "New" /
  product-gloves.webp "Popular" badge and the heart painted out (both are
  product-jersey.webp drawn live)
  product-bottle.webp the bottle and the cap from the last category card, for
  product-cap.webp    their own product cards
  banner.webp         the hands wrapping in "Wear the Muaythai Spirit", the
                      "Shop Now" button painted out (the page draws the dark
                      red ground on its left, the copy and the button)

The hero's clothing rail is drawn live (components/ui/product-rail-gallery).

The photos are small in the mockup: with --enhanced DIR, each is taken from
DIR/<name>.jpg (or .png) when there is one, its crop enlarged by
scripts/upscale-photo.py (see README); --crops DIR writes the crops to enlarge.

usage: python scripts/extract-shop-art.py [--crops DIR] [--enhanced DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "assets" / "shop" / "shop-mockup.png"
OUT = ROOT / "public" / "images" / "shop"
CARD_GREY = np.array([242.0, 242.0, 242.0])

# x0, y0, x1, y1 in mockup px (x1, y1 exclusive).
CATEGORIES = {
    "product-wraps": (520, 478, 745, 628),  # the Accessories card
}
CORNER = 11  # the cards' rounded corners, in mockup px
PRODUCTS = {
    "product-tee": (40, 778, 267, 976),
    "product-hoodie": (282, 778, 507, 976),
    "product-gloves": (520, 778, 745, 976),
    "product-jersey": (759, 778, 985, 976),
}
BADGE = (6, 8, 74, 38)  # inside a product crop: the badge, top left
SYMMETRIC = {"product-tee", "product-hoodie"}  # the badge covered a shoulder: mirrored back
HEART = (-38, 6, -8, 34)  # and the heart, top right (x from the right edge)
PRODUCT_CUTS = {
    "product-bottle": (800, 480, 880, 616),
    "product-cap": (872, 530, 982, 626),
}
BANNER = (560, 1215, 988, 1344)
SHOP_NOW = (828, 1252, 962, 1302)


def fill_from_nearest(img, mask, blur=0.0):
    """Replace the masked pixels with the nearest unmasked ones (softened by `blur`)."""
    idx = ndi.distance_transform_edt(mask, return_distances=False, return_indices=True)
    out = img.copy()
    out[mask] = img[idx[0][mask], idx[1][mask]]
    if blur:
        soft = np.dstack([ndi.gaussian_filter(out[..., c], blur) for c in range(out.shape[-1])])
        out[mask] = soft[mask]
    return out


def mirror_side(a, box, scale):
    """Replaces box (crop px, scaled to the picture) with its mirror image from the garment's
    other side, about the garment's middle (found on the rows just under the box)."""
    x0, y0, x1, y1 = (round(v * scale) for v in box)
    pad = round(3 * scale)
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), x1 + pad, y1 + pad
    garment = np.abs(a - CARD_GREY).max(-1) > 30
    band = garment[y1 : y1 + round(20 * scale)]
    cols = np.where(band.any(axis=0))[0]
    cx = (cols[0] + cols[-1]) / 2
    # The patch reaches a feather's width past the box and fades out over it, so the two
    # shoulders' slightly different light meets without a seam.
    f = round(8 * scale)
    X0, Y0, X1, Y1 = max(0, x0 - f), max(0, y0 - f), min(a.shape[1], x1 + f), min(a.shape[0], y1 + f)
    xs = np.arange(X0, X1)
    src = np.clip(np.round(2 * cx - xs).astype(int), 0, a.shape[1] - 1)
    patch = a[Y0:Y1][:, src]
    yy, xx = np.mgrid[Y0:Y1, X0:X1]
    out_x = np.maximum(np.maximum(x0 - xx, xx - (x1 - 1)), 0)
    out_y = np.maximum(np.maximum(y0 - yy, yy - (y1 - 1)), 0)
    m = np.clip(1 - np.hypot(out_x, out_y) / f, 0, 1)
    m = (m * m * (3 - 2 * m))[..., None]
    b = a.copy()
    b[Y0:Y1, X0:X1] = a[Y0:Y1, X0:X1] * (1 - m) + patch * m
    return b


def flatten_grey(a):
    """Set the ground around a product back to the cards' flat grey.

    Super-resolution lifts the grey a few levels, unevenly. The ground is the
    pale, colourless area joined to the picture's edge (a white print on a
    garment is enclosed by the garment, so it stays); its edge is feathered.
    """
    lum = a.mean(-1)
    pale = (lum > 228) & (a.max(-1) - a.min(-1) < 10)
    labels, _ = ndi.label(pale)
    edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    ground = np.isin(labels, edge[edge > 0])
    m = ndi.gaussian_filter(ground.astype(float), 1.5)[..., None]
    return a * (1 - m) + CARD_GREY * m


def corner_mask(shape, r, which=("tl", "tr")):
    """The pixels outside rounded corners of radius r (top corners by default)."""
    h, w = shape
    yy, xx = np.mgrid[:h, :w].astype(float)
    m = np.zeros(shape, bool)
    centres = {"tl": (r, r), "tr": (w - 1 - r, r), "bl": (r, h - 1 - r), "br": (w - 1 - r, h - 1 - r)}
    for c in which:
        cx, cy = centres[c]
        inx = (xx < cx) if c in ("tl", "bl") else (xx > cx)
        iny = (yy < cy) if c in ("tl", "tr") else (yy > cy)
        m |= inx & iny & ((xx - cx) ** 2 + (yy - cy) ** 2 > (r - 0.5) ** 2)
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crops", type=Path, help="write the crops to enlarge here")
    ap.add_argument("--enhanced", type=Path, help="take enlarged crops from here, where there are")
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    OUT.mkdir(parents=True, exist_ok=True)

    def cut(box):
        x0, y0, x1, y1 = box
        return mock[y0:y1, x0:x1].copy()

    def finish(img, name, quality=88, grey=False, mirror=None):
        """Write the crop for enlarging, then the page's file (the enlarged one, if there is one).
        grey: a product on the cards' grey, flattened again after enlarging.
        mirror: a box (crop px) to take again from the garment's other side (see mirror_side)."""
        if args.crops:
            args.crops.mkdir(parents=True, exist_ok=True)
            Image.fromarray(np.clip(img, 0, 255).round().astype(np.uint8)).save(args.crops / f"{name}.png")
        big = None
        if args.enhanced:
            for ext in (".jpg", ".png"):
                f = args.enhanced / f"{name}{ext}"
                if f.exists():
                    big = Image.open(f).convert("RGB")
                    break
        out = big or Image.fromarray(np.clip(img, 0, 255).round().astype(np.uint8))
        if mirror:
            out = Image.fromarray(np.clip(mirror_side(np.asarray(out, float), mirror, out.width / img.shape[1]), 0, 255).round().astype(np.uint8))
        if grey:
            out = Image.fromarray(np.clip(flatten_grey(np.asarray(out, float)), 0, 255).round().astype(np.uint8))
        out.save(OUT / f"{name}.webp", quality=quality, method=5)  # (6 takes ~25 s an image here)
        print(f"{name}.webp", out.size, "(enlarged)" if big else "")

    for name, box in CATEGORIES.items():
        img = cut(box)
        lum = img.mean(-1)
        # The page's white shows in the rounded corners: fill them from the photo.
        m = corner_mask(lum.shape, CORNER) | (corner_mask(lum.shape, CORNER + 3) & (lum > 120))
        finish(fill_from_nearest(img, m), name)

    for name, box in PRODUCTS.items():
        img = cut(box)
        h, w = img.shape[:2]
        bx0, by0, bx1, by1 = BADGE
        hx0, hy0, hx1, hy1 = HEART
        img[by0:by1, bx0:bx1] = CARD_GREY
        img[hy0:hy1, w + hx0 : w + hx1] = CARD_GREY
        # The card's own grey is flat; even out its faint noise so the page's grey meets it cleanly.
        lum = img.mean(-1)
        flat = (np.abs(img - CARD_GREY).max(-1) < 5) & (lum > 236)
        flat = ndi.binary_erosion(flat, iterations=1)
        img[flat] = CARD_GREY
        # The tee's and hoodie's badges sat on the left shoulder, which went with them: a
        # garment is the same both sides, so that corner is taken again from the right shoulder.
        finish(img, name, quality=90, grey=True, mirror=BADGE if name in SYMMETRIC else None)

    for name, box in PRODUCT_CUTS.items():
        finish(cut(box), name)

    img = cut(BANNER)
    h, w = img.shape[:2]
    sx0, sy0, sx1, sy1 = SHOP_NOW
    bx0, by0, bx1, by1 = sx0 - BANNER[0], sy0 - BANNER[1], sx1 - BANNER[0], sy1 - BANNER[1]
    # The button sits on the arm's dark, blurred ground: blend the rows above and below it.
    top, bottom = img[by0 - 1, bx0:bx1], img[by1, bx0:bx1]
    t = np.linspace(0, 1, by1 - by0)[:, None, None]
    img[by0:by1, bx0:bx1] = top[None] * (1 - t) + bottom[None] * t
    hole = np.zeros((h, w), bool)
    hole[by0 - 3 : by1 + 3, bx0 - 3 : bx1 + 3] = True
    soft = np.dstack([ndi.gaussian_filter(img[..., c], 3) for c in range(3)])
    img[hole] = soft[hole]
    lum = img.mean(-1)
    corners = corner_mask((h, w), CORNER, ("tr", "br")) | (corner_mask((h, w), CORNER + 3, ("tr", "br")) & (lum > 120))
    finish(fill_from_nearest(img, corners), "banner")


if __name__ == "__main__":
    main()

"""
Cut the "Get Involved" section's art out of the client's mockup (drawn at
1671×941, the hero's grid):

  photo.webp        the high-five photo top right, with its curved white edge
                    and the red brush strokes along it (alpha); the headline's
                    last letters over its edge are painted out
  photo-m.webp      the same photo for phones: the two of them
  brush-bl.webp     the red strokes in the bottom-left corner (alpha)
  brush-br.webp     the red strokes in the bottom-right corner (alpha)
  card-1.webp       "Join a Programme": its photo with the white wave under it
  card-2.webp       "Partner with DMT": the whole red card, its photo and wave,
                    with its tile, copy, features and button painted out
  card-3.webp       "Support Our Mission": its photo with the white wave under it

The paper itself is plain (#fdfdfe): the page draws it, the cards, the
"Who Can Get Involved?" strip and everything written on them.

The photos are small in the mockup: with --enhanced DIR, each is taken from
DIR/<name>.jpg (or .png) when there is one, its crop enlarged by
scripts/upscale-photo.py (see README); --crops DIR writes the crops to enlarge.

usage: python scripts/extract-involved-art.py [--crops DIR] [--enhanced DIR] [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Get Involved_ Make DMT’s Impact.png"
OUT = ROOT / "public" / "images" / "involved"
PAPER = np.array([253.0, 253.0, 254.0])

# x0, y0, x1, y1 in mockup px (x1, y1 exclusive).
PHOTO_BOX = (740, 0, 1671, 306)
PHOTO_FOOT = 300  # the cards stand in front of it from here down
PHONE = (935, 0, 1600, 285)  # the photo's crop for phones
HEADLINE_OVER = (736, 84, 896, 162)  # "…pact." over the photo's white edge
INTRO_OVER = (736, 166, 776, 268)  # the intro's line ends, likewise
PHOTO_TOP_X = 960  # along the top, the photo runs from here to the right edge
# Pale sky between the photo's top edge and the white swoosh under "Impact.": photo, not paper.
PHOTO_SKY = [(832, 80), (842, 67), (856, 54), (871, 43), (891, 33), (921, 23), (961, 10), (1000, 0),
             (1000, 100), (907, 100), (900, 86), (890, 76), (878, 71), (860, 69), (845, 71)]
CRUMBS = (736, 90, 800, 300)  # bits of the copy left on the white swoosh: dropped
BRUSH_BL = (0, 790, 140, 941)
BRUSH_BR = (1520, 790, 1671, 941)
STRIP = (105, 817, 1566, 912)
STRIP_R = 40
CARD_PHOTOS = {"card-1": (48, 313, 548, 499), "card-3": (1123, 313, 1629, 498)}
PHOTO_R = 18
CARD2 = (569, 303, 1102, 784)
CARD2_R = 22
CARD2_WAVE = 452  # the red starts below this (the photo above stays)
CARD2_COPY = [
    (596, 492, 712, 606),  # tile
    (726, 496, 1050, 626),  # title and text
    (582, 638, 1092, 680),  # features
    (628, 692, 1046, 772),  # button
]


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
    """Alpha of paint over near-white `under`: how far it has darkened it (in its darkest channel)."""
    a = np.clip(((under - p) / np.maximum(under, 1)).max(-1), 0, 1)
    return np.clip((a - floor) / (1 - floor), 0, 1)


def colour(p, under, a):
    rgb = (p - (1 - a[..., None]) * under) / np.maximum(a[..., None], 1e-3)
    return np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)


def red_over(p, under, keep, floor=0.04):
    """Red paint over `under`, from how much redder the pixel is."""
    rd = p[..., 0] - np.maximum(p[..., 1], p[..., 2])
    rd_under = under[..., 0] - np.maximum(under[..., 1], under[..., 2])
    paint = 222.0
    a = np.nan_to_num(np.clip((rd - rd_under) / np.maximum(paint - rd_under, 1), 0, 1))
    a = np.clip((a - floor) / (1 - floor), 0, 1) * keep
    return np.dstack([colour(p, under, a), a * 255])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crops", type=Path, help="write the crops to enlarge here")
    ap.add_argument("--enhanced", type=Path, help="take enlarged crops from here, where there are")
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    shape = (h, w)
    yy = np.mgrid[:h, :w][0]
    lum = mock.mean(-1)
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
    # The headline's last letters lie over its white edge: paint them out first.
    over = boxes_mask(shape, [HEADLINE_OVER])
    letters = ndi.binary_dilation(over & (rd > 90) & (mock[..., 1] < 120), iterations=2) & over
    letters |= ndi.binary_dilation(over & (lum < 80), iterations=2) & over
    xx = np.mgrid[:h, :w][1]
    letters |= ndi.binary_dilation(over & (rd > 35) & (xx < 872), iterations=2) & over  # (their soft edges; the brush stroke lies past x 872)
    intro = boxes_mask(shape, [INTRO_OVER])
    letters |= ndi.binary_dilation(intro & (lum < 150), iterations=2) & intro
    clean = fill(mock, letters, scales=(2, 4, 8, 16), source=~letters)
    px0, py0, px1, py1 = PHOTO_BOX
    sub = (slice(py0, py1), slice(px0, px1))
    differs = np.abs(clean - PAPER).max(-1) > 22
    # The photo runs off the top and the right: carry the mask on past them first.
    e = 8
    m = np.pad(differs[sub], ((e, 0), (0, e)), mode="edge")
    m = ndi.binary_closing(m, iterations=3)
    m = ndi.binary_fill_holes(np.pad(m, ((1, 0), (0, 1)), constant_values=True))[1:, :-1]
    core = ndi.binary_erosion(m, iterations=2)[e:, :-e]
    # (bright sky along the top edge is photo too, though it is as pale as the paper)
    core |= (yy[sub] < 40) & (xx[sub] >= PHOTO_TOP_X)
    sky = Image.new("L", (w, h), 0)
    ImageDraw.Draw(sky).polygon(PHOTO_SKY, fill=1)
    core |= np.asarray(sky, bool)[sub]
    a1 = np.maximum(core.astype(float), unmix_down(clean[sub], PAPER, floor=0.06))
    a1 *= np.clip((PHOTO_FOOT + 3 - yy[sub]) / 6, 0, 1)
    lab, n = ndi.label(a1 > 0.02)
    cx0, cy0, cx1, cy1 = CRUMBS
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        ys, xs = sl
        if xs.stop + px0 <= cx1 and ys.start + py0 >= cy0 and ys.stop + py0 <= cy1:
            a1[lab == i] = 0
    src = clean[sub]
    crop_out(np.where(a1[..., None] > 0, src, PAPER), "photo")
    big = enlarged("photo")
    s = 1.0
    if big is not None:
        s = big.shape[1] / (px1 - px0)
        a = np.asarray(Image.fromarray((a1 * 255).astype(np.uint8)).resize((big.shape[1], big.shape[0]), Image.BILINEAR), float) / 255
        src = big
        print(f"photo: enlarged {s:.2f}x, {big.shape[1]}x{big.shape[0]}")
    else:
        a = a1
    rgb = np.where(a[..., None] >= 0.999, src, colour(src, PAPER, a))
    save(np.dstack([rgb, a * 255]), "photo.webp", quality=86, method=6)
    qx0, qy0, qx1, qy1 = (round((v - o) * s) for v, o in zip(PHONE, (px0, py0, px0, py0)))
    save(src[qy0:qy1, qx0:qx1], "photo-m.webp", quality=86, method=6)

    # --- The corner strokes (over the paper; not the strip) -------------------
    strip = rounded_mask(shape, STRIP, STRIP_R, grow=4)
    for name, box in [("brush-bl", BRUSH_BL), ("brush-br", BRUSH_BR)]:
        x0, y0, x1, y1 = box
        keep = ((rd > 8) & ~strip)[y0:y1, x0:x1]
        keep = ndi.gaussian_filter(ndi.binary_dilation(keep, iterations=2).astype(float), 0.8)
        p = mock[y0:y1, x0:x1]
        save(red_over(p, np.broadcast_to(PAPER, p.shape), keep), f"{name}.webp", quality=90, method=6)

    # --- The white cards' photos (with the wave under them) ---------------------
    for name, (x0, y0, x1, y1) in CARD_PHOTOS.items():
        corners = ~rounded_mask(shape, (x0, y0, x1, y1 + 80), PHOTO_R, grow=-3)
        corners |= boxes_mask(shape, [(x0, y0, x0 + 2, y1), (x1 - 2, y0, x1, y1), (x0, y0, x1, y0 + 2)])
        corners &= yy < y0 + 60  # (only the top corners: the wave's white below stays)
        s_ = (slice(y0, y1), slice(x0, x1))
        img = fill(mock[s_], corners[s_], scales=(2, 4, 8, 16))
        crop_out(img, name)
        big = enlarged(name)
        save(big if big is not None else img, f"{name}.webp", quality=86, method=6)

    # --- The red card -------------------------------------------------------------
    x0, y0, x1, y1 = CARD2
    s_ = (slice(y0, y1), slice(x0, x1))
    inside = rounded_mask(shape, CARD2, CARD2_R, grow=-1)
    copy = boxes_mask(shape, CARD2_COPY) & (yy > CARD2_WAVE)
    hole = (copy | ~inside) & (yy > CARD2_WAVE)
    corners = ~inside & (yy <= CARD2_WAVE)
    img = fill(mock[s_], hole[s_], scales=(3, 6, 12, 24, 48), source=(inside & ~copy & (yy > CARD2_WAVE + 30))[s_])
    soft = np.stack([ndi.gaussian_filter(img[..., c], 5) for c in range(3)], -1)
    k = ndi.gaussian_filter(ndi.binary_dilation(copy[s_], iterations=4).astype(float), 3)[..., None]
    img = img * (1 - k) + soft * k
    img = fill(img, corners[s_], scales=(2, 4, 8, 16))
    crop_out(img, "card-2")
    big = enlarged("card-2")
    save(big if big is not None else img, "card-2.webp", quality=86, method=6)

    if args.preview:
        args.preview.mkdir(parents=True, exist_ok=True)
        for f in OUT.glob("*.webp"):
            lay = np.asarray(Image.open(f).convert("RGBA"), float)
            la = lay[..., 3:] / 255
            bg = np.zeros_like(lay[..., :3])
            bg[..., 2] = 160
            Image.fromarray((lay[..., :3] * la + bg * (1 - la)).astype(np.uint8)).save(args.preview / f"{f.stem}.jpg", quality=85)


if __name__ == "__main__":
    main()

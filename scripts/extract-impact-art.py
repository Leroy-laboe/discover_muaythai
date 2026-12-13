"""
Cut the "Impact at a Glance" section's art out of the client's mockups, so each
piece can move on its own:

  photo.webp         the framed photo from the upgraded mockup
                     (assets/impact/impact-mockup-v2.png): the picture, its red
                     outline and the red brush strokes over its foot, on a
                     transparent ground
  red.webp           the frame's silhouette in red, just inside its outline:
                     the slash the photo opens out of (hidden once it is open)
  wash-top.webp      the pale red brush marks, top-right corner (first mockup)
  wash-bottom.webp   the same, bottom-left corner

The frame covers the upgraded mockup's box x 440-1160, y 20-885 (BOX). Its
picture is the client's photo as edited for the mockup (the referee moved in,
the crowd and lights behind), so it is cut from the mockup, enlarged first with
Real-ESRGAN:

    sr-venv/Scripts/python scripts/upscale-photo.py WEIGHTS crop.png assets/impact/frame-x2.png --width 1440

where crop.png is BOX cut from the upgraded mockup (see scripts/upscale-photo.py).

Around the frame the mockup's paper is taken out by unmixing: a pixel there is
paint (or photo) laid over the paper at some opacity, found from how much
darker its green is than the paper's.

usage: python scripts/extract-impact-art.py [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Discover Muay Thai Impact.png"
MOCKUP_V2 = ROOT / "assets" / "impact" / "impact-mockup-v2.png"
FRAME_X2 = ROOT / "assets" / "impact" / "frame-x2.png"
OUT = ROOT / "public" / "images" / "impact"
SCALE = 2

BOX = (440, 20, 1160, 885)
# The frame's outer edge on the left (y, x), traced from its red band; left of
# it (less a little) is the copy: the eyebrow's rule, "Glance."'s dot, the
# button's glow.
LEFT_EDGE = [(0, 700), (80, 719), (100, 691), (120, 672), (140, 658), (160, 650), (200, 634), (240, 622), (300, 604), (360, 586), (440, 563), (500, 545), (600, 515), (640, 503), (760, 468), (800, 456), (820, 452), (840, 449), (885, 449)]


def right_edge(y):
    """Right of this is not the frame: the red line runs x = 1135 - 0.286 (y - 100), the figure cards close by at y 405-600."""
    line = np.where(y < 100, 1160, 1135 - 0.286 * (y - 100))
    return line + np.where(y < 380, 10, np.where(y < 600, 4, 40))


# The frame's outer edge (x, y), traced from its red outline clockwise from the
# bottom-left corner; past its right-hand foot it cuts through the strokes.
OUTER = [(470, 860), (460, 853), (452, 836), (451, 820), (455, 800), (467, 760), (514, 600), (562, 440), (604, 300), (647, 160), (655, 140), (668, 120), (687, 100), (718, 80), (740, 75), (800, 68), (900, 56), (1000, 46), (1100, 36), (1120, 33.5), (1132, 37), (1140, 45), (1143, 60), (1142, 75), (1138, 90), (1133, 110), (1044, 430), (1017, 530), (984, 650), (979, 670), (975, 690), (720, 840), (700, 814), (680, 819), (660, 823), (620, 832), (580, 840), (540, 848), (500, 856), (480, 860)]
# The brush strokes over the frame's foot, where its outline gives way: inside
# this, every pixel is unmixed from the paper (paint, photo or the gaps between).
STROKES = [(690, 885), (698, 812), (860, 725), (995, 672), (1035, 668), (1035, 700), (770, 885)]


def polygon(points, size, origin, scale):
    im = Image.new("L", size)
    ImageDraw.Draw(im).polygon([((x - origin[0]) * scale, (y - origin[1]) * scale) for x, y in points], fill=255)
    return np.asarray(im) > 127


def frame():
    big = np.asarray(Image.open(FRAME_X2).convert("RGB"), float)
    h, w = big.shape[:2]
    x0, y0 = BOX[:2]
    ys, xs = np.mgrid[0:h, 0:w] / SCALE
    ys, xs = ys + y0, xs + x0
    ly, lx = zip(*LEFT_EDGE)
    cut = (xs < np.interp(ys, ly, lx) - 5) | (xs > right_edge(ys))

    g = big[..., 1]
    strokes = polygon(STROKES, (w, h), (x0, y0), SCALE)
    shape = polygon(OUTER, (w, h), (x0, y0), SCALE)
    # Inside: the picture and the outline's own red, whole. The outline's outer
    # rim and the strokes are unmixed from the paper.
    inside = ndi.binary_erosion(shape, iterations=5) & ~strokes
    near = (ndi.binary_dilation(shape, iterations=3) & ~inside & ~cut) | (strokes & ~cut)
    outside = ~shape

    # The paper behind, from the plain paper around the frame, smoothed and carried in.
    paperlike = ~ndi.binary_dilation(shape | strokes, iterations=8) & ~cut & (big.min(-1) > 228) & (np.ptp(big, -1) < 22)
    wgt = ndi.gaussian_filter(paperlike.astype(float), 40)
    paper = np.stack([ndi.gaussian_filter(big[..., c] * paperlike, 40) for c in range(3)], -1) / np.maximum(wgt, 1e-6)[..., None]
    known = wgt > 0.02
    idx = ndi.distance_transform_edt(~known, return_distances=False, return_indices=True)
    paper = paper[tuple(idx)]

    # Over the paper: alpha from the green (red paint and the photo are both darker there).
    a = np.clip((paper[..., 1] - g) / (paper[..., 1] - 12), 0, 1)
    alpha = np.where(inside, 1.0, np.where(near, a, 0.0))
    alpha = np.where(alpha < 0.02, 0, alpha)
    safe = np.maximum(alpha, 1e-6)[..., None]
    rgb = np.where(inside[..., None], big, np.clip((big - (1 - alpha[..., None]) * paper) / safe, 0, 255))

    # The red silhouette: inside and the outline, kept off the strokes, a little inside the outline.
    sil = ndi.binary_erosion(shape & ~ndi.binary_dilation(strokes, iterations=6), iterations=8)
    sil = ndi.gaussian_filter(sil.astype(float), 1)
    return rgb, alpha, sil


def extend(rgb, good):
    """Fill everything outside `good` with its nearest good pixel, softened."""
    idx = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True)
    out = rgb[tuple(idx)]
    soft = np.stack([ndi.gaussian_filter(out[..., c], 4) for c in range(3)], -1)
    keep = ndi.gaussian_filter(good.astype(float), 0.8)[..., None] * good[..., None]
    return out * keep + soft * (1 - keep)


def wash(mock, box, skip=None):
    """Pale red paint on paper → its coverage (stored ×4: show at opacity 0.25)."""
    x0, y0, x1, y1 = box
    crop = mock[y0:y1, x0:x1].copy()
    if skip is not None:
        crop = extend(crop, ~skip[y0:y1, x0:x1])
    # Paint is redder than paper: red minus green and blue.
    chroma = crop[..., 0] - (crop[..., 1] + crop[..., 2]) / 2
    cover = np.clip((chroma - 9.5) / 190, 0, 1) * 4
    cover = np.clip(ndi.gaussian_filter(cover, 0.4), 0, 1)
    im = Image.fromarray((cover * 255).astype(np.uint8)).resize(((x1 - x0) * SCALE, (y1 - y0) * SCALE), Image.Resampling.LANCZOS)
    a = np.asarray(im)
    rgba = np.zeros((*a.shape, 4), np.uint8)
    rgba[..., :3] = (215, 25, 45)
    rgba[..., 3] = a
    return Image.fromarray(rgba)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    rgb, alpha, sil = frame()
    rgba = np.dstack([rgb, alpha * 255]).round().astype(np.uint8)
    # Baked in, not a CSS mask: masking a moving photo stutters on laptops.
    Image.fromarray(rgba, "RGBA").save(OUT / "photo.webp", quality=90, method=6)
    h, w = sil.shape
    # The slash's red, lighter towards the top-left, as the mockup's band.
    yy, xx = np.mgrid[0:h, 0:w]
    t = np.clip(xx / w * 0.6 + yy / h * 0.4, 0, 1)[..., None]
    red = np.array([226, 12, 28]) * (1 - t) + np.array([181, 0, 12]) * t
    Image.fromarray(np.dstack([red, sil * 255]).round().astype(np.uint8), "RGBA").save(OUT / "red.webp", quality=88, method=6)

    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    # Keep "140+" out of the corner wash.
    digits = ndi.binary_dilation((mock[..., 0] - mock[..., 1] > 90), iterations=6)
    top = wash(mock, (1320, 0, 1774, 260), digits)
    # Behind the digits it is guesswork: fade it out there.
    yy, xx = np.mgrid[0 : top.height, 0 : top.width] / SCALE
    known = 1 - np.clip((170 - xx) / 60, 0, 1) * np.clip((yy - 115) / 30, 0, 1)
    top.putalpha(Image.fromarray((np.asarray(top.getchannel("A")) * known).astype(np.uint8)))
    top.save(OUT / "wash-top.webp", quality=80, method=6)
    wash(mock, (0, 776, 300, 887)).save(OUT / "wash-bottom.webp", quality=80, method=6)

    if args.preview:
        for name, ground in (("impact-frame-paper.png", (253, 244, 243)), ("impact-frame-magenta.png", (255, 0, 255))):
            bg = Image.new("RGBA", (w, h), ground + (255,))
            bg.alpha_composite(Image.fromarray(rgba, "RGBA"))
            bg.convert("RGB").save(args.preview / name)


if __name__ == "__main__":
    main()

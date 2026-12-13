"""
Cut the "Our Reach & Current Engagements" section's art out of the client's
mockup (drawn at 1672×941, the hero's grid):

  backdrop.webp        the whole scene with everything on it painted out: the
                       dusk mountains, the faint rings, the wave with its red
                       light and the pale paper below. Continued PAD px past
                       each side for wide screens (the mountains mirrored and
                       softening out, the wave and paper run straight on).
  map-peninsula.webp   Peninsular Malaysia (grey, Kedah lit) with alpha
  map-borneo.webp      Sabah and Sarawak (glowing red) with alpha
  region-*.webp        the three region cards' photos
  engagement-*.webp    the three "Recent Engagements" photos, their copy
                       painted out (it is set live on top, in the same place)

The map's pins and pointer lines are painted out too: the page draws them.
The map's alpha is taken against the backdrop under it: inside the land it
is solid, around it (the glow) the light is unmixed from the dark behind.

usage: python scripts/extract-reach-art.py [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Malaysia Reach & Engagements.png"
OUT = ROOT / "public" / "images" / "reach"
PAD = 320

# x0, y0, x1, y1 in mockup px.
COPY = [
    (70, 62, 450, 96),  # eyebrow and rule
    (70, 112, 775, 252),  # headline
    (70, 258, 690, 360),  # intro
    (70, 376, 770, 445),  # stats
    (60, 462, 640, 552),  # buttons and their glow
    (66, 612, 525, 662),  # "Recent Engagements" and rule
    (1410, 612, 1610, 655),  # "View All Updates"
    (36, 736, 104, 802),  # arrows
    (1568, 736, 1636, 802),
    (730, 888, 940, 914),  # dashes
]
REGIONS = {  # the region cards
    "kedah": (806, 52, 1057, 215),
    "sabah": (1168, 108, 1424, 266),
    "sarawak": (1332, 385, 1597, 545),
}
PHOTO_DEPTH = {"kedah": 84, "sabah": 78, "sarawak": 79}  # their photos, from the top
ENGAGEMENTS = [(115, 676, 582, 862), (604, 676, 1068, 862), (1091, 676, 1558, 862)]
# On each engagement card (offsets from its corner): tag, title, date, arrow.
ON_CARD = [
    [(20, 38, 182, 76), (20, 80, 244, 132), (20, 142, 152, 174), (405, 124, 452, 170)],
    [(20, 38, 123, 76), (20, 80, 220, 132), (20, 142, 148, 174), (402, 124, 449, 170)],
    [(20, 38, 133, 76), (20, 80, 246, 132), (20, 142, 150, 174), (404, 124, 451, 170)],
]
PINS = [(835.5, 279.5), (1422.5, 300.5), (1254, 440)]
# Pointer lines: from the card edge to the pin, two each.
POINTERS = [
    [(867, 216), PINS[0], (882, 216)],
    [(1345, 267), PINS[1], (1419, 267)],
    [(1333, 462), PINS[2], (1333, 477)],
]
MAP_BOX = (760, 200, 1570, 535)
SPLIT_X = 1075  # peninsula | Borneo


def boxes_mask(shape, boxes, grow=0):
    m = np.zeros(shape, bool)
    for x0, y0, x1, y1 in boxes:
        m[max(y0 - grow, 0) : y1 + grow, max(x0 - grow, 0) : x1 + grow] = True
    return m


def lines_mask(shape, polylines, width):
    yy, xx = np.mgrid[: shape[0], : shape[1]].astype(float)
    m = np.zeros(shape, bool)
    for pts in polylines:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            dx, dy = x1 - x0, y1 - y0
            t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / (dx * dx + dy * dy), 0, 1)
            m |= (xx - x0 - t * dx) ** 2 + (yy - y0 - t * dy) ** 2 <= width * width
    return m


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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    shape = (h, w)
    lum = mock.mean(-1)
    r, g = mock[..., 0], mock[..., 1]
    OUT.mkdir(parents=True, exist_ok=True)

    def save(a, name, **kw):
        mode = "RGBA" if a.shape[-1] == 4 else "RGB"
        Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), mode).save(OUT / name, **kw)

    # Photos first, from the untouched mockup.
    for name, (x0, y0, x1, y1) in REGIONS.items():
        save(mock[y0 + 2 : y0 + PHOTO_DEPTH[name], x0 + 2 : x1 - 2], f"region-{name}.webp", quality=88, method=6)
    for i, (x0, y0, x1, y1) in enumerate(ENGAGEMENTS):
        sub = mock[y0:y1, x0:x1]
        sl = lum[y0:y1, x0:x1]
        tag, title, date, arrow = ON_CARD[i]
        ink = (sl > 120) | ((sub[..., 0] - sub[..., 1]) > 60)
        hole = boxes_mask(sl.shape, [tag]) | (boxes_mask(sl.shape, [title, date, arrow]) & ink)
        hole = ndi.binary_dilation(hole, iterations=3)
        # The rounded corners: not photo.
        yy, xx = np.mgrid[: sl.shape[0], : sl.shape[1]]
        rad = 16
        cx = np.clip(xx, rad, sl.shape[1] - 1 - rad)
        cy = np.clip(yy, rad, sl.shape[0] - 1 - rad)
        hole |= (xx - cx) ** 2 + (yy - cy) ** 2 > (rad - 1.5) ** 2
        save(fill(sub, hole, scales=(2, 4, 8, 16, 32)), f"engagement-{i + 1}.webp", quality=86, method=6)

    # The map: land (grey or red), its glow, and the pins and pointers on it.
    mx0, my0, mx1, my1 = MAP_BOX
    in_map = boxes_mask(shape, [MAP_BOX]) & ~boxes_mask(shape, list(REGIONS.values()), grow=4)
    redness = r - g
    land = in_map & ((lum > 70) | (redness > 55))
    land = ndi.binary_fill_holes(ndi.binary_opening(land, iterations=1))
    glow = in_map & ndi.binary_dilation(land, iterations=26) & ((redness > 10) | (lum > 34))
    marks = lines_mask(shape, POINTERS, 4)
    for px, py in PINS:
        yy, xx = np.ogrid[:h, :w]
        marks |= (xx - px) ** 2 + (yy - py) ** 2 <= 19**2

    # The backdrop: everything painted out.
    # Where the dark ends (the wave): its red light stays.
    col = np.arange(h)[:, None]
    # (the paper: bright and grey, never higher than y 545 — the copy above is bright too)
    # and paper for a good run of rows: a card's bright border is not the paper)
    paperish = (lum > 205) & (np.ptp(mock, -1) < 22) & (col > 545)
    run = ndi.uniform_filter1d(paperish.astype(float), 12, axis=0, origin=-5) > 0.99
    wave = np.argmax(run, 0)
    above_wave = col < wave[None, :] - 12
    hole = boxes_mask(shape, COPY)
    hole &= above_wave | (col > wave[None, :] + 30)
    hole |= boxes_mask(shape, [(56, 452, 670, 566)]) & above_wave  # the button's glow
    for x0, y0, x1, y1 in REGIONS.values():
        hole |= boxes_mask(shape, [(x0, y0, x1, y1)], grow=34)
    for box in ENGAGEMENTS:
        hole |= boxes_mask(shape, [box], grow=50)
    hole |= ndi.binary_dilation(land | glow | marks, iterations=4)
    hole = ndi.binary_dilation(hole, iterations=2)
    # The dark and the paper are filled each from its own side of the wave.
    dark = col < wave[None, :] - 4
    paper = col > wave[None, :] + 24
    clean = fill(mock, hole & dark, source=dark)
    clean = fill(clean, hole & ~dark, source=paper)
    # The filled-in parts are soft: smooth them so no outline is left.
    smooth = np.stack([ndi.gaussian_filter(clean[..., c], 8) for c in range(3)], -1)
    k = ndi.gaussian_filter(hole.astype(float), 5)
    k *= np.abs(col - wave[None, :]) > 22  # but never across the wave's edge
    clean = clean * (1 - k[..., None]) + smooth * k[..., None]

    # The map layers: the pins and pointers painted out of the land first.
    art = fill(mock, marks, scales=(2, 3, 5, 8))
    diff = np.clip((art - clean) / np.maximum(255 - clean, 1), 0, 1).max(-1)
    alpha = np.where(land, 1.0, diff * (glow | ndi.binary_dilation(land, iterations=3)))
    alpha = np.maximum(alpha, ndi.gaussian_filter(land.astype(float), 0.7))
    alpha = np.clip(alpha, 0, 1)
    alpha[marks & ~land] = 0  # the pointers, off the land
    rgb = clean + (art - clean) / np.maximum(alpha, 1e-3)[..., None]
    rgb = np.where(alpha[..., None] > 0.01, np.clip(rgb, 0, 255), 0)
    layer = np.dstack([rgb, alpha * 255])
    save(layer[my0:my1, mx0:SPLIT_X], "map-peninsula.webp", quality=90, method=6)
    save(layer[my0:my1, SPLIT_X:mx1], "map-borneo.webp", quality=90, method=6)

    # Wide screens: the edges mirrored outwards, softening as they go.
    wide = np.concatenate([clean[:, PAD - 1 :: -1], clean, clean[:, : w - PAD - 1 : -1]], 1)
    # From the wave down, mirroring would fold the wave into a peak: run the edge straight on.
    flat = np.concatenate([np.repeat(clean[:, :1], PAD, 1), clean, np.repeat(clean[:, -1:], PAD, 1)], 1)
    rows = np.clip((np.arange(h) - 440) / 50, 0, 1)[:, None, None]
    wide = wide * (1 - rows) + flat * rows
    blur = np.stack([ndi.gaussian_filter(wide[..., c], 18) for c in range(3)], -1)
    x = np.arange(wide.shape[1])
    dist = np.maximum(PAD - x, x - (PAD + w - 1)).clip(0) / PAD
    k = np.clip(dist * 1.4, 0, 1)[None, :, None]
    wide = wide * (1 - k) + blur * k
    save(wide, "backdrop.webp", quality=84, method=6)

    if args.preview:
        prev = clean.copy()
        a = alpha[..., None]
        prev = prev * (1 - a) + rgb * a
        Image.fromarray(clean.astype(np.uint8)).save(args.preview / "reach-clean.png")
        Image.fromarray(prev.astype(np.uint8)).save(args.preview / "reach-map.png")


if __name__ == "__main__":
    main()

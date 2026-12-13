"""
Cut the "Our Programmes & Services" section's art out of the client's mockup
(drawn at 1672×941, the hero's grid):

  paper.webp          the pale backdrop with everything on it painted out
                      (copy, cards, controls, brush strokes), continued PAD px
                      past each side for wide screens
  brush-top.webp      the black brush strokes along the top left (with alpha)
  brush-bottom.webp   the red brush strokes in the bottom left (with alpha)
  card-*.webp         the four cards' photos, upright, each the box around its
                      slanted card (what lies outside the card is filled in
                      from the photo, so a wider card still has photo there)

The first card is the highlighted one in the mockup: its red tint is taken
out, so all four photos match and the page can tint whichever card is active.

A card can show the client's own photo instead (CLIENT_PHOTOS): it is scaled to
cover the card's box at twice the mockup's size and cropped around its focus,
and darkened towards its foot, where the white copy sits (the mockup's photos
are dark there already).

The brushes' alpha is taken against the paper under them: a stroke pixel is
the paper mixed with a dark (or red) paint, and the paint's green channel is
near zero either way.

usage: python scripts/extract-programmes-art.py [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Our Programmes and Services Showcase.png"
OUT = ROOT / "public" / "images" / "programmes"
PAD = 320

# The cards lean by this much (tan of the angle; the page uses 6.5deg).
LEAN = 0.114
RADIUS = 30
# The last card's right edge is upright in the mockup.
RIGHT_EDGE = {"csr": 1618}
# Each card upright: x0, x1 on its middle line, y0, y1 (mockup px).
CARDS = {
    "gym": (42, 488, 257, 792),
    "mobile": (500, 865, 287, 779),
    "entrepreneurship": (877, 1245, 287, 779),
    "csr": (1258, 1631, 287, 779),
}
# On each card: the icon tile, the copy and the arrow (x0, y0, x1, y1).
ON_CARD = {
    "gym": [(69, 524, 153, 603), (50, 606, 345, 766), (372, 701, 434, 764)],
    "mobile": [(524, 531, 602, 604), (505, 604, 762, 755), (767, 698, 824, 755)],
    "entrepreneurship": [(903, 531, 981, 604), (882, 606, 1150, 756), (1148, 698, 1205, 755)],
    "csr": [(1283, 531, 1360, 604), (1262, 605, 1530, 756), (1542, 698, 1599, 755)],
}
# The client's own photos for cards, with the point to centre the crop on
# (0-1 across, down): the academy, on the coach holding the pads and the
# student punching them.
CLIENT_PHOTOS = {
    "gym": (ROOT / "public" / "images" / "academy.jpeg", (0.87, 0.5)),
}
# Copy and controls on the paper.
COPY = [
    (130, 104, 450, 134),  # eyebrow and rule
    (130, 138, 1045, 214),  # headline
    (1072, 122, 1590, 210),  # divider and intro
    (615, 826, 1040, 896),  # arrows and dashes
    (1305, 806, 1650, 922),  # "Explore All Services" and its shadow
]
TOP = (0, 0, 720, 150)  # the black brush: x0, y0, x1, y1
BOTTOM = (0, 815, 440, 941)  # the red brush


def card_mask(shape, card, grow=0.0):
    """The slanted card with rounded corners, `grow` px bigger all round."""
    x0, x1, y0, y1 = card
    yc = (y0 + y1) / 2
    yy, xx = np.mgrid[: shape[0], : shape[1]].astype(float)
    u = xx - (yc - yy) * LEAN  # upright
    r = RADIUS + grow
    x0, x1, y0, y1 = x0 - grow, x1 + grow, y0 - grow, y1 + grow
    cx = np.clip(u, x0 + r, x1 - r)
    cy = np.clip(yy, y0 + r, y1 - r)
    return (u - cx) ** 2 + (yy - cy) ** 2 <= r * r


def card_box(card):
    x0, x1, y0, y1 = card
    yc = (y0 + y1) / 2
    return int(np.floor(x0 - (y1 - yc) * LEAN)), y0, int(np.ceil(x1 + (yc - y0) * LEAN)), y1


def boxes_mask(shape, boxes):
    m = np.zeros(shape, bool)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = True
    return m


def fill(img, hole, scales=(2, 4, 8, 16, 32, 64, 128)):
    """Fill `hole` from the pixels around it, finest scale first."""
    out = img.copy()
    known = (~hole).astype(float)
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


def unred(photo, y0):
    """Take the highlighted card's red tint out of its lower part."""
    r, g, b = photo[..., 0], photo[..., 1], photo[..., 2]
    grey = 0.3 * r + 0.5 * g + 0.2 * b
    redness = np.clip((r - np.maximum(g, b)) / np.maximum(r, 1) * 1.6, 0, 1)
    y = np.arange(photo.shape[0])[:, None] + y0
    ramp = np.clip((y - 430) / 130, 0, 1)  # the tint starts below the faces
    w = (redness * ramp)[..., None]
    neutral = np.stack([grey * 1.02, grey, grey * 1.04], -1)
    return photo * (1 - w) + neutral * w


def client_photo(path, focus, size):
    """The photo scaled to cover `size`, cropped around `focus`."""
    src = Image.open(path).convert("RGB")
    k = max(size[0] / src.width, size[1] / src.height)
    src = src.resize((round(src.width * k), round(src.height * k)), Image.Resampling.LANCZOS)
    x = round((src.width - size[0]) * focus[0])
    y = round((src.height - size[1]) * focus[1])
    out = np.asarray(src.crop((x, y, x + size[0], y + size[1])), float)
    t = np.clip((np.linspace(0, 1, size[1]) - 0.38) / 0.4, 0, 1)
    shade = 1 - 0.62 * (t * t * (3 - 2 * t))
    return Image.fromarray((out * shade[:, None, None]).round().astype(np.uint8))


def brush_layer(mock, clean, box, paint, keep, floor=0.1):
    """The brush strokes in `box` as RGBA against the paper under them."""
    x0, y0, x1, y1 = box
    p, q = mock[y0:y1, x0:x1], clean[y0:y1, x0:x1]
    a = np.clip((q[..., 1] - p[..., 1]) / np.maximum(q[..., 1] - paint, 1), 0, 1)
    # Paper shading is not paint.
    a = np.clip((a - floor) / (1 - floor), 0, 1) * keep[y0:y1, x0:x1]
    rgb = (p - (1 - a[..., None]) * q) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)
    return np.dstack([rgb, a * 255])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    shape = (h, w)
    OUT.mkdir(parents=True, exist_ok=True)

    def save(a, name, **kw):
        mode = "RGBA" if a.shape[-1] == 4 else "RGB"
        Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), mode).save(OUT / name, **kw)

    # The cards' photos.
    for name, card in CARDS.items():
        bx0, by0, bx1, by1 = card_box(card)
        if name in CLIENT_PHOTOS and CLIENT_PHOTOS[name][0].exists():
            path, focus = CLIENT_PHOTOS[name]
            client_photo(path, focus, ((bx1 - bx0) * 2, (by1 - by0) * 2)).save(OUT / f"card-{name}.webp", quality=88, method=6)
            continue
        # The first card's red frame and inner glow sit inside its edge.
        inside = card_mask(shape, card, grow=-8 if name == "gym" else -5)
        if name in RIGHT_EDGE:
            inside[:, RIGHT_EDGE[name] :] = False
        lum = mock.mean(-1)
        marks = np.zeros(shape, bool)
        tile, copy, arrow = ON_CARD[name]
        marks |= boxes_mask(shape, [tile])
        marks |= boxes_mask(shape, [copy, arrow]) & (lum > 95)
        marks = ndi.binary_dilation(marks, iterations=3)
        hole = ~inside | marks
        sub = (slice(by0, by1), slice(max(bx0, 0), bx1))
        photo = fill(mock[sub], hole[sub], scales=(2, 4, 8, 16, 32))
        if name == "gym":
            photo = unred(photo, by0)
        if bx0 < 0:  # the first card's box starts left of the mockup
            photo = np.concatenate([np.repeat(photo[:, :1], -bx0, 1), photo], 1)
        save(photo, f"card-{name}.webp", quality=88, method=6)

    # The paper.
    lum = mock.mean(-1)
    hole = np.zeros(shape, bool)
    for name, card in CARDS.items():
        # The cards, their shadows and (the first) its red glow.
        hole |= card_mask(shape, card, grow=64 if name == "gym" else 38)
    hole |= ndi.binary_dilation(boxes_mask(shape, COPY) & (lum < 236), iterations=6)
    others = hole.copy()
    green_drop = (ndi.gaussian_filter(mock[..., 1], 30) - mock[..., 1]) > 6
    brushes = boxes_mask(shape, [TOP, BOTTOM]) & (green_drop | (mock[..., 1] < 200))
    hole |= ndi.binary_dilation(brushes, iterations=4)
    clean = fill(mock, hole)
    # The paper is soft: smooth what was filled in, so no outline of a card is left.
    smooth = np.stack([ndi.gaussian_filter(clean[..., c], 10) for c in range(3)], -1)
    k = ndi.gaussian_filter(ndi.binary_dilation(others, iterations=12).astype(float), 6)[..., None]
    clean = clean * (1 - k) + smooth * k
    # The brushes: not the copy, nor the cards (the first card's glow reaches the red brush).
    keep = ~boxes_mask(shape, COPY)
    for card in CARDS.values():
        keep &= ~card_mask(shape, card, grow=10)

    save(brush_layer(mock, clean, TOP, 22, keep), "brush-top.webp", quality=90, method=6)
    save(brush_layer(mock, clean, BOTTOM, 12, keep, floor=0.22), "brush-bottom.webp", quality=90, method=6)

    # Wide screens: continue the edges outwards, more and more softly.
    wide = np.zeros((h, w + 2 * PAD, 3))
    wide[:, PAD : PAD + w] = clean
    for side in (0, 1):
        col = clean[:, 0] if side == 0 else clean[:, -1]
        edge = clean[:, :24].mean(1) if side == 0 else clean[:, -24:].mean(1)
        edge = np.stack([ndi.gaussian_filter1d(edge[:, c], 12) for c in range(3)], -1)
        for i in range(PAD):
            k = min(1, i / 60)
            v = col * (1 - k) + edge * k
            if side == 0:
                wide[:, PAD - 1 - i] = v
            else:
                wide[:, PAD + w + i] = v
    save(wide, "paper.webp", quality=84, method=6)

    if args.preview:
        Image.fromarray(clean.astype(np.uint8)).save(args.preview / "programmes-clean.png")


if __name__ == "__main__":
    main()

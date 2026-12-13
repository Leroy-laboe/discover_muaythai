"""Cut the "Let's Create More Opportunities" call to action and the footer's art from the client's mockup.

The mockup (public/images/DMT Malaysia Youth Empowerment Footer.png, 1671x941)
is a flat picture. The copy, buttons, links, icons, the card, the white panel,
the social capsule and the rules are drawn live; this script cuts what is
left into layers (public/images/contact/):

  corner-tl.webp    the dark top-left corner with its red strokes (alpha: clear
                    where the white panel shows; under the card, carried on plainly)
  corner-tr.webp    the top-right strokes, likewise (the panel's rounded corner
                    is drawn live, at the screen's edge)
  corner-*-ext.webp their strokes running on past the stage's sides, fading out
                    (for screens wider than the mockup)
  photo.webp        the athlete with the red stroke behind him (alpha), from
                    above the card's top edge down to its foot
  footer.webp       the footer's dark ground with its red wave and corner
                    stroke, every word, icon, rule and the skyline painted out
                    (stretched to the screen's width on wide screens)
  skyline.webp      the Kuala Lumpur skyline, light over dark (alpha)

The mockup's "DMT" wordmark is painted out of the ground too: the footer shows
DMT's official logo there instead.

The photo is small in the mockup: with --enhanced DIR it is taken from
DIR/photo.png or .jpg when there, enlarged by
scripts/upscale-photo.py (see README); --crops DIR writes the crops to enlarge.

usage: python scripts/extract-contact-art.py [--crops DIR] [--enhanced DIR] [--preview DIR]
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "DMT Malaysia Youth Empowerment Footer.png"
OUT = ROOT / "public" / "images" / "contact"
PAPER = np.array([254.0, 254.0, 254.0])

# x0, y0, x1, y1 in mockup px (x1, y1 exclusive).
PANEL_FOOT = 352  # the white panel ends here, the footer begins
CARD = (79, 22, 1591, 307)
CARD_R = 44
CARD_SHADOW = 22  # how far the card's shadow reaches (drawn live)
PANEL_EDGE = ((75, 246), (426, -8))  # the white panel's top-left edge, behind the card (a curve between these)
DARK = np.array([20.0, 21.0, 24.0])
STROKES_TR_X = 1480  # the top-right strokes start about here
PANEL_CORNER = (1560, 230, 1671, PANEL_FOOT)  # the panel's rounded corner: drawn live at the screen's edge instead
EXT = 420  # how far the corners' strokes run on past the stage's sides (mockup px)
EXT_FADE = 110  # ...fading out over about this
LEFT_DARK_FOOT = 246  # at the left edge, the dark corner reaches down to here
CORNER_TL = (0, 0, 470, 420)
CORNER_TR = (1380, 0, 1671, 420)
FADE = 40  # the corners fade into the live ground along their inner edges (below the panel)
PHOTO = (628, 0, 1096, 307)  # (the red rule at x 1099 stays out)
FOOTER = (0, PANEL_FOOT, 1671, 941)
SKYLINE = (1086, 640, 1671, 790)  # down to the wave
LOGO = (84, 416, 328, 534)  # the mockup's wordmark (painted out)
# Everything drawn live in the footer, to paint out of its ground.
FOOTER_LIVE = [
    LOGO,
    (55, 540, 345, 658),  # tagline
    (352, 372, 498, 735),  # the social capsule and its glow (its foot, over the wave, is covered live)
    (518, 400, 532, 728), (829, 400, 843, 728), (1258, 400, 1272, 728),  # column rules
    (552, 382, 802, 724),  # quick links
    (872, 382, 1242, 712),  # get involved
    (1290, 382, 1600, 652),  # contact us
    (80, 844, 1592, 856),  # the rule
    (84, 862, 462, 898), (1276, 862, 1588, 898),  # copyright, legal links
]
SKY_FLOOR = 0.05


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
    est = img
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


def unmix_up(p, under, floor=0.04):
    """Alpha of light paint over a dark `under`: how far it has lightened it (in its lightest channel)."""
    a = np.clip(((p - under) / np.maximum(255 - under, 1)).max(-1), 0, 1)
    return np.clip((a - floor) / (1 - floor), 0, 1)


def colour(p, under, a):
    rgb = (p - (1 - a[..., None]) * under) / np.maximum(a[..., None], 1e-3)
    return np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crops", type=Path, help="write the crops to enlarge here")
    ap.add_argument("--enhanced", type=Path, help="take enlarged crops from here, where there are")
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    shape = (h, w)
    yy, xx = np.mgrid[:h, :w]
    OUT.mkdir(parents=True, exist_ok=True)

    def save(a, name, **kw):
        mode = "RGBA" if a.shape[-1] == 4 else "RGB"
        Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8), mode).save(OUT / name, **kw)

    def crop_out(img, name):
        if args.crops:
            args.crops.mkdir(parents=True, exist_ok=True)
            Image.fromarray(np.clip(img, 0, 255).round().astype(np.uint8)).save(args.crops / f"{name}.png")

    def enlarged(name):
        if args.enhanced:
            for ext in (".png", ".jpg"):
                f = args.enhanced / f"{name}{ext}"
                if f.exists():
                    return np.asarray(Image.open(f).convert("RGB"), float)
        return None

    def resized(a, size):
        return np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize(size, Image.BILINEAR), float) / 255

    # --- The athlete ------------------------------------------------------------------
    x0, y0, x1, y1 = PHOTO
    s = (slice(y0, y1), slice(x0, x1))
    p = mock[s]
    differs = np.abs(p - PAPER).max(-1) > 30
    core = ndi.binary_fill_holes(ndi.binary_closing(differs, iterations=3))
    core = ndi.binary_erosion(core, iterations=2)
    a1 = np.maximum(core.astype(float), unmix_down(p, PAPER, floor=0.08))
    lab, n = ndi.label(a1 > 0.02)  # (the card's edge and shadow: specks)
    sizes = ndi.sum(np.ones_like(a1), lab, range(1, n + 1))
    for i, sz in enumerate(sizes, 1):
        if sz < 400:
            a1[lab == i] = 0
    crop_out(np.where(a1[..., None] > 0, p, PAPER), "photo")
    big = enlarged("photo")
    src, a = p, a1
    if big is not None:
        big = big[:, : round((x1 - x0) * big.shape[0] / (y1 - y0))]  # (enlarged from a crop a column or two wider)
        src, a = big, resized(a1, (big.shape[1], big.shape[0]))
        print(f"photo: enlarged {big.shape[1] / (x1 - x0):.2f}x, {big.shape[1]}x{big.shape[0]}")
    rgb = np.where(a[..., None] >= 0.999, src, colour(src, PAPER, a))
    save(np.dstack([rgb, a * 255]), "photo.webp", quality=86, method=6)

    # --- The footer's ground ------------------------------------------------------------
    x0, y0, x1, y1 = FOOTER
    live = boxes_mask(shape, FOOTER_LIVE, grow=6)
    sx0, sy0, sx1, sy1 = SKYLINE
    sky_box = boxes_mask(shape, [SKYLINE])
    hole = live | sky_box
    # Fill from the plain dark ground only (not the content's red glow, nor the wave below).
    rd = mock[..., 0] - np.maximum(mock[..., 1], mock[..., 2])
    plain = (mock.mean(-1) < 45) & (rd < 12)
    source = ~ndi.binary_dilation(hole, iterations=4) & (yy >= PANEL_FOOT) & plain
    ground = fill(mock, hole, scales=(24, 48, 96, 192), source=source)
    soft = np.stack([ndi.gaussian_filter(ground[..., c], 6) for c in range(3)], -1)
    k = ndi.gaussian_filter(ndi.binary_dilation(hole, iterations=6).astype(float), 3)[..., None]
    ground = ground * (1 - k) + soft * k
    save(ground[y0:y1, x0:x1], "footer.webp", quality=84, method=6)

    # --- The top corners ------------------------------------------------------------
    # The card (and its shadow) is drawn live. The corners hug the screen's edges, so on wide
    # screens the card stands further in than in the mockup: under it, the dark corner and the
    # white panel carry on plainly (the strokes end where they pass behind it).
    card = rounded_mask(shape, CARD, CARD_R, grow=-1)
    ring = rounded_mask(shape, CARD, CARD_R, grow=CARD_SHADOW) & ~card
    under = ring | card
    edge = rounded_mask(shape, CARD, CARD_R, grow=5) & ~card  # (the card's own anti-aliased edge)
    top = fill(mock, edge, scales=(2, 4, 8), source=~(edge | card))
    # (under the card the panel's edge runs on as a curve, dark above it, white below)
    t = np.clip((xx - PANEL_EDGE[0][0]) / (PANEL_EDGE[1][0] - PANEL_EDGE[0][0]), 0, 1)
    edge_y = PANEL_EDGE[0][1] + (PANEL_EDGE[1][1] - PANEL_EDGE[0][1]) * (1 - (1 - t) ** 2)
    dark = 1 / (1 + np.exp(-(edge_y - yy) / 3))
    plain = DARK * dark[..., None] + PAPER * (1 - dark[..., None])
    # (and under its shadow above, below and right of it too: the mockup's shading there is the shadow)
    x0c, y0c, x1c, y1c = CARD
    strokes_tr = (xx >= STROKES_TR_X) & (yy < y0c + 50)  # (where the top-right strokes pass behind it: kept)
    plain_ring = ring & ((yy < y0c) | (yy >= y1c) | (xx >= x1c)) & ~strokes_tr
    top = np.where((card | plain_ring)[..., None], plain, top)
    top[boxes_mask(shape, [PANEL_CORNER]) & (yy < PANEL_FOOT)] = PAPER
    for name, (x0, y0, x1, y1) in [("corner-tl", CORNER_TL), ("corner-tr", CORNER_TR)]:
        s = (slice(y0, y1), slice(x0, x1))
        p = np.where((yy[s] >= PANEL_FOOT)[..., None], ground[s], top[s])  # (below the panel: the painted ground)
        a = unmix_down(p, PAPER)
        a[yy[s] >= PANEL_FOOT] = 1  # the footer's dark
        a = np.where((yy[s] >= PANEL_FOOT) & ((xx[s] < 2) | (xx[s] >= w - 2)), 1, a)
        # into the live ground: fade along the edges that lie inside the picture (below the panel)
        inner_x = (xx[s] - x0) if x0 > 0 else (x1 - 1 - xx[s])
        fade = np.minimum(np.clip(inner_x / FADE, 0, 1), np.clip((y1 - 1 - yy[s]) / FADE, 0, 1))
        a = np.where(yy[s] >= PANEL_FOOT - 6, a * fade, a)
        rgba = np.dstack([colour(p, PAPER, a), a * 255])
        save(rgba, f"{name}.webp", quality=88, method=6)
        # Its strokes run on past the stage's side (on screens wider than the mockup), fading out
        # over the plain corner: dark at the left down to LEFT_DARK_FOOT; at the right, the panel.
        left = x0 == 0
        col = rgba[:, :4].mean(1) if left else rgba[:, -4:].mean(1)
        d = np.arange(EXT, dtype=float)[None, :]  # distance from the stage's side
        k = np.exp(-d / EXT_FADE)[..., None]
        ys = np.arange(y1 - y0, dtype=float)[:, None]
        if left:
            base_a = 1 / (1 + np.exp(-(LEFT_DARK_FOOT - ys) / 3))
        else:
            base_a = np.zeros_like(ys)
        base_a = np.where(ys >= PANEL_FOOT, 0, base_a) * np.ones_like(d)  # (below the panel: the live ground)
        ca = col[:, None, 3:] / 255
        a_ext = ca * k + base_a[..., None] * (1 - k)
        rgb_ext = (col[:, None, :3] * ca * k + DARK * base_a[..., None] * (1 - k)) / np.maximum(a_ext, 1e-3)
        ext = np.dstack([np.clip(rgb_ext, 0, 255), a_ext[..., 0] * 255])
        ext = np.stack([ndi.gaussian_filter1d(ext[..., c], 1.5, axis=0) for c in range(4)], -1)
        if left:
            ext = ext[:, ::-1]  # (it lies to the left of the stage: its far end first)
        save(ext, f"{name}-ext.webp", quality=80, method=6)

    # --- The skyline ------------------------------------------------------------------
    s = (slice(sy0, sy1), slice(sx0, sx1))
    a = unmix_up(mock[s], ground[s], floor=SKY_FLOOR) * ~live[s]  # (not the column's end and its rule, above it)
    a *= np.clip((xx[s] - sx0) / 60, 0, 1)  # (its far left melts into the ground)
    save(np.dstack([colour(mock[s], ground[s], a), a * 255]), "skyline.webp", quality=90, method=6)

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

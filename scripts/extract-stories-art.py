"""
Cut the "Every journey starts somewhere" section's art out of the client's
mockup (drawn at 1672×941, the hero's grid):

  backdrop.webp      the whole scene with the copy and story cards painted out
                     (the athlete, the gym, the dark panel, the brush paint),
                     continued PAD px past each side for wide screens
  athlete.webp       phones: the athlete, from the same clean scene
  story-*.webp       the three story cards' photos

The copy is painted out by filling it in from around (normalised convolution:
the background behind it is soft, out-of-focus gym). The copy and cards are
then set live on top, in the same places.

usage: python scripts/extract-stories-art.py [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Every Journey Starts Somewhere.png"
OUT = ROOT / "public" / "images" / "stories"
PAD = 320

# Copy on the left: x0, y0, x1, y1 in mockup px.
COPY = [
    (68, 74, 630, 106),  # eyebrow and its rule
    (68, 132, 668, 266),  # headline
    (68, 280, 492, 400),  # intro
    (80, 445, 420, 505),  # "Featured story" pill and rule
    (80, 505, 442, 612),  # story title
    (80, 614, 370, 728),  # story summary
    (84, 732, 292, 788),  # "Read their story" and its underline
    (84, 836, 336, 872),  # 01 / 04
]
# The story cards' photos (their rounded corners included).
PHOTOS = {
    "employment": (1114, 151, 1308, 298),
    "education": (1077, 349, 1283, 496),
    "athlete": (1072, 546, 1283, 701),
}
# Everything else on the dark panel: icons, labels, titles, arrows, rules, link.
PANEL = [(1290, 150, 1640, 300), (1290, 350, 1640, 480), (1290, 545, 1640, 680), (1060, 318, 1632, 332), (1060, 515, 1632, 529), (1310, 755, 1585, 818)]
SOLID = [(84, 450, 284, 500)]  # the pill: filled whole


def boxes_mask(shape, boxes):
    m = np.zeros(shape, bool)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = True
    return m


def fill(img, hole):
    """Fill `hole` from the pixels around it, finest scale first."""
    out = img.copy()
    known = (~hole).astype(float)
    todo = hole.copy()
    for sigma in (2, 4, 8, 16, 32, 64):
        w = ndi.gaussian_filter(known, sigma)
        est = np.stack([ndi.gaussian_filter(img[..., c] * known, sigma) for c in range(3)], -1) / np.maximum(w, 1e-6)[..., None]
        ok = todo & (w > 0.25)
        out[ok] = est[ok]
        todo &= ~ok
    out[todo] = est[todo]
    # Soften the seams a little.
    soft = np.stack([ndi.gaussian_filter(out[..., c], 1.2) for c in range(3)], -1)
    edge = ndi.binary_dilation(hole, iterations=2)
    out[edge] = soft[edge]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=Path)
    args = ap.parse_args()
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    h, w = mock.shape[:2]
    OUT.mkdir(parents=True, exist_ok=True)

    lum = mock.mean(-1)
    red = (mock[..., 0] - mock[..., 1] > 55) & (mock[..., 0] > 120)
    # Type: light or red, on a backdrop that is dark there.
    ink = (lum > 80) | red
    hole = boxes_mask(lum.shape, COPY) & ink
    panel = boxes_mask(lum.shape, PANEL)
    hole |= panel & ((lum > 42) | red)
    hole = ndi.binary_dilation(hole, iterations=3)
    # The pill and the photos, with the soft light around them.
    for x0, y0, x1, y1 in SOLID + list(PHOTOS.values()):
        hole[y0 - 9 : y1 + 9, x0 - 9 : x1 + 9] = True
    clean = fill(mock, hole)

    # Wide screens: continue the edges outwards, more and more softly.
    wide = np.zeros((h, w + 2 * PAD, 3))
    wide[:, PAD : PAD + w] = clean
    for side in (0, 1):
        edge = clean[:, :24].mean(1) if side == 0 else clean[:, -24:].mean(1)
        edge = np.stack([ndi.gaussian_filter1d(edge[:, c], 6) for c in range(3)], -1)
        for i in range(PAD):
            k = min(1, i / 60)
            col = clean[:, 0] if side == 0 else clean[:, -1]
            v = col * (1 - k) + edge * k
            if side == 0:
                wide[:, PAD - 1 - i] = v
            else:
                wide[:, PAD + w + i] = v

    def save(a, name, **kw):
        im = Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8))
        im.save(OUT / name, **kw)
        return im

    save(wide, "backdrop.webp", quality=86, method=6)
    save(clean[:, 330:1070], "athlete.webp", quality=86, method=6)
    for name, (x0, y0, x1, y1) in PHOTOS.items():
        save(mock[y0 + 3 : y1 - 3, x0 + 3 : x1 - 3], f"story-{name}.webp", quality=88, method=6)
    if args.preview:
        Image.fromarray(clean.astype(np.uint8)).save(args.preview / "stories-clean.png")


if __name__ == "__main__":
    main()

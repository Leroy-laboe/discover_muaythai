"""
Cut the brushes of the "News & Updates" carousel out of the client's mockup
(assets/news/news-carousel-mockup.png, drawn at 1774x887):

  carousel-brush-tr.webp   the red strokes in the top-right corner (with alpha)
  carousel-brush-bl.webp   the red strokes in the bottom-left corner (with alpha)

The rest of the section is live (the paper is a CSS gradient, the cards are
the stories' own photos).

Alpha is taken against the paper under the paint: a stroke pixel is the paper
mixed with a red paint, and red paint has almost no green. Grey pixels (the
intro's text, which runs close to the top-right strokes; the cards'
reflections near the bottom-left ones) are not paint.

usage: python scripts/extract-news-carousel-art.py
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "assets" / "news" / "news-carousel-mockup.png"
OUT = ROOT / "public" / "images" / "news"

# x0, y0, x1, y1 (mockup px)
BOXES = {
    "carousel-brush-tr": (1330, 0, 1774, 128),
    "carousel-brush-bl": (0, 735, 340, 887),
}
PAPER = np.array([254.0, 245.0, 245.0])
PAINT = np.array([236.0, 22.0, 40.0])


def brush(mock, box):
    x0, y0, x1, y1 = box
    p = mock[y0:y1, x0:x1]
    # How much paint: the green the paper has lost, of what full paint would take.
    a = np.clip((PAPER[1] - p[..., 1]) / (PAPER[1] - PAINT[1]), 0, 1)
    # Paint is red: a pixel that lost its green but kept as much red is grey (text, reflections).
    red = (p[..., 0] - p[..., 1]) / np.maximum(PAPER[1] - p[..., 1], 1)
    a = a * np.clip((red - 0.45) / 0.35, 0, 1)
    a = np.clip((a - 0.03) / 0.97, 0, 1)
    a = ndi.gaussian_filter(a, 0.6)
    rgb = (p - (1 - a[..., None]) * PAPER) / np.maximum(a[..., None], 1e-3)
    rgb = np.where(a[..., None] > 0.02, np.clip(rgb, 0, 255), PAINT)
    return np.dstack([rgb, a * 255])


def main():
    mock = np.asarray(Image.open(MOCKUP).convert("RGB"), float)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, box in BOXES.items():
        layer = brush(mock, box)
        Image.fromarray(layer.round().astype(np.uint8), "RGBA").save(OUT / f"{name}.webp", quality=90, method=6)
        print(name, layer.shape[1], "x", layer.shape[0])


if __name__ == "__main__":
    main()

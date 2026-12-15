"""Cut the photos out of the client's two admin mockups (assets/admin, both 1672x941).

The screens themselves are drawn live (copy, buttons, gradients). What is left
are three photos: the boxer of the website dashboard, and the hand wraps and
ring ropes of the news dashboard. Letters and buttons drawn over them are
painted out with the dark ground beside them, and the cards' rounded corners
are squared off.

usage: python scripts/extract-admin-art.py crop NAME OUT.png        the cleaned crop, at the mockup's size
       (enlarge it with scripts/upscale-photo.py, see there)
       python scripts/extract-admin-art.py finish NAME ENLARGED.png  -> src/app/admin/_art/NAME.webp
NAME is boxer, wraps or ring.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "src" / "app" / "admin" / "_art"
# Where each photo is, and how wide it is saved.
PHOTOS = {
    # The card is x 319-971, y 234-551.
    "boxer": ("dashboard-mockup.png", (620, 235, 971, 551), 1053),
    # The banner is x 327-1651, y 118-373, drawn slightly crooked: 3px in, its edges are gone.
    "wraps": ("news-dashboard-mockup.png", (692, 122, 1649, 371), 1914),
    # The menu is x 0-290. Below y 832 its footer begins.
    "ring": ("news-dashboard-mockup.png", (0, 470, 289, 832), 867),
}


def square_corners(a: np.ndarray, r: int, inset: float) -> None:
    """Fills the card's rounded corners on the right with the ground beside them."""
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    for cy, corner in ((r, yy < r), (h - 1 - r, yy > h - 1 - r)):
        out = corner & (xx > w - 1 - r) & ((yy - cy) ** 2 + (xx - (w - 1 - r)) ** 2 > (r - inset) ** 2)
        a[out] = a[cy if cy < h / 2 else h - 10, w - r - 4]


def fill(a: np.ndarray, x0: int, y0: int, x1: int, y1: int) -> None:
    """Paints out a box: the ground around it runs smoothly through."""
    pad = 2
    part = a[y0 - pad:y1 + pad, x0 - pad:x1 + pad]
    hole = np.zeros(part.shape[:2], bool)
    hole[pad:-pad, pad:-pad] = True
    nearest = ndi.distance_transform_edt(hole, return_distances=False, return_indices=True)
    work = part[tuple(nearest)]
    for _ in range(6000):
        mean = (np.roll(work, 1, 0) + np.roll(work, -1, 0) + np.roll(work, 1, 1) + np.roll(work, -1, 1)) / 4
        work[hole] = mean[hole]
    part[hole] = work[hole]


def boxer(a: np.ndarray) -> np.ndarray:
    h, w, _ = a.shape

    def patch(x0, y0, x1, y1, src_dx, src_dy):
        """Covers a box with the ground at an offset from it, feathered at the edges."""
        m = np.zeros((h, w))
        m[y0:y1, x0:x1] = 1
        m = np.clip(ndi.gaussian_filter(m, 1.2) * 1.6, 0, 1)[..., None]
        src = np.roll(a, (-src_dy, -src_dx), axis=(0, 1))
        return a * (1 - m) + src * m

    # "Manage Media": its box, in two strips from the same dark ground below it.
    a = patch(0, 217, 134, 246, 0, 64)
    a = patch(0, 244, 134, 279, 0, 32)
    # Ends of "Updated" and "and".
    a = patch(0, 80, 6, 178, 12, 0)
    square_corners(a, 14, 2.5)
    return a


def wraps(a: np.ndarray) -> np.ndarray:
    x, y = PHOTOS["wraps"][1][:2]
    fill(a, 1354 - x, 212 - y, 1628 - x, 291 - y)  # "Add News Article"
    top, bottom, end = 152 - y, 202 - y, 732 - x  # the end of "News": the ground beside it, mirrored
    a[top:bottom, :end] = a[top:bottom, end:2 * end][:, ::-1]
    square_corners(a, 20, 4)
    return a


def ring(a: np.ndarray) -> np.ndarray:
    return a


def cleaned(name: str) -> Image.Image:
    source, box, _ = PHOTOS[name]
    a = np.asarray(Image.open(ROOT / "assets" / "admin" / source).convert("RGB").crop(box)).astype(float)
    a = {"boxer": boxer, "wraps": wraps, "ring": ring}[name](a)
    a += np.random.default_rng(7).normal(0, 0.4, a.shape)
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


if __name__ == "__main__":
    step, name, path = sys.argv[1:4]
    if step == "crop":
        cleaned(name).save(path)
    else:
        im = Image.open(path).convert("RGB")
        width = PHOTOS[name][2]
        im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS)
        ART.mkdir(parents=True, exist_ok=True)
        out = ART / f"{name}.webp"
        im.save(out, quality=86, method=6)
        print(out, im.size, out.stat().st_size)

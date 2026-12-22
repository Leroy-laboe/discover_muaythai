"""
The shop rail's garment photos: the clothing-rail component's demo photographs
(assets/shop/rail-src, 645x1000 cut-outs with the hanger at the top), made into
DMT pieces.

For each piece: the demo's own prints (other brands' names) are painted out from
the fabric around them, a few pieces are recoloured (the heather hoodie to black,
the lilac crewneck to DMT red) and the Discover Muaythai logo is printed on, the
fabric's folds and grain showing through it.

    python scripts/make-rail-garments.py            # all pieces
    python scripts/make-rail-garments.py breton     # one piece
    python scripts/make-rail-garments.py --sheet    # also a contact sheet in E:/sr-tmp/shop

Writes public/images/shop/rail/<piece>-<front|back|side>.webp.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/shop/rail-src"
OUT = ROOT / "public/images/shop/rail"
LOGO = ROOT / "public/images/discover-muaythai-logo.png"
FACES = ("front", "back", "side")

# ---------------------------------------------------------------- helpers


def blur(a: np.ndarray, sigma: float) -> np.ndarray:
    """Gaussian blur of an HxW or HxWxC float array."""
    t = torch.from_numpy(np.ascontiguousarray(a, dtype=np.float32))
    if t.ndim == 2:
        t = t[None]
    else:
        t = t.permute(2, 0, 1)
    r = max(1, int(sigma * 3))
    x = torch.arange(-r, r + 1, dtype=torch.float32)
    k = torch.exp(-(x**2) / (2 * sigma**2))
    k = k / k.sum()
    c = t.shape[0]
    t = t[None]
    t = F.conv2d(F.pad(t, (r, r, 0, 0), mode="replicate"), k.view(1, 1, 1, -1).repeat(c, 1, 1, 1), groups=c)
    t = F.conv2d(F.pad(t, (0, 0, r, r), mode="replicate"), k.view(1, 1, -1, 1).repeat(c, 1, 1, 1), groups=c)
    t = t[0]
    return (t[0] if a.ndim == 2 else t.permute(1, 2, 0)).numpy()


def dilate(m: np.ndarray, r: int) -> np.ndarray:
    t = torch.from_numpy(m.astype(np.float32))[None, None]
    return (F.max_pool2d(t, 2 * r + 1, stride=1, padding=r)[0, 0] > 0).numpy()


def luma(rgb: np.ndarray) -> np.ndarray:
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def normconv(rgb: np.ndarray, keep: np.ndarray, sigma: float) -> np.ndarray:
    """The colour each pixel would have from the kept pixels around it."""
    w = blur(keep.astype(np.float32), sigma)
    return blur(rgb * keep[..., None], sigma) / np.maximum(w, 1e-4)[..., None]


# ---------------------------------------------------------------- painting a print out


def fabric_under(rgb: np.ndarray, alpha: np.ndarray, pct: float, k: int) -> np.ndarray:
    """The bare fabric's colour at each pixel: a percentile of the garment's pixels in a window
    round it (worked out at quarter size). A light print is passed over by a low percentile, a
    dark one by a high percentile, so long as the print covers less of the window than fabric."""
    h, w = alpha.shape
    t = torch.from_numpy(rgb).permute(2, 0, 1)[None]
    m = torch.from_numpy(alpha.astype(np.float32))[None, None]
    small = F.avg_pool2d(t * m, 4, ceil_mode=True) / F.avg_pool2d(m, 4, ceil_mode=True).clamp_min(1e-4)
    keep = F.avg_pool2d(m, 4, ceil_mode=True) > 0.5
    small = torch.where(keep, small, torch.tensor(float("nan")))
    sh, sw = small.shape[-2:]
    r = k // 2
    padded = F.pad(small, (r, r, r, r), value=float("nan"))
    win = F.unfold(padded.nan_to_num(-1e6), k).view(3, k * k, sh, sw)
    win = torch.where(win < -1e5, torch.tensor(float("nan")), win)
    bg = torch.nanquantile(win, pct, dim=1)
    bg = torch.where(bg.isnan(), small[0], bg)
    bg = F.interpolate(bg[None], size=(h, w), mode="bilinear", align_corners=False)[0]
    return blur(bg.permute(1, 2, 0).numpy(), 3)


def paint_out(rgba: np.ndarray, box: tuple[int, int, int, int], thresh: float = 20, grow: int = 3,
              pct: float = 0.5, k: int = 15, donor: tuple[int, int] = (0, 90)) -> None:
    """Paints out the print inside box (x0, y0, x1, y1) in place: the bare fabric's colour and
    folds (see fabric_under) with grain borrowed from clean fabric nearby."""
    x0, y0, x1, y1 = box
    pad = 48
    X0, Y0 = max(0, x0 - pad), max(0, y0 - pad)
    X1, Y1 = min(rgba.shape[1], x1 + pad), min(rgba.shape[0], y1 + pad)
    rgb = rgba[Y0:Y1, X0:X1, :3].astype(np.float32)
    alpha = rgba[Y0:Y1, X0:X1, 3] > 200
    inbox = np.zeros(alpha.shape, bool)
    inbox[y0 - Y0 : y1 - Y0, x0 - X0 : x1 - X0] = True
    inbox &= alpha

    bg = fabric_under(rgb, alpha, pct, k)
    mask = dilate(inbox & (np.linalg.norm(rgb - bg, axis=-1) > thresh), grow) & alpha
    # A percentile sits off the fabric's middle (darker for a low one, lighter for a high one):
    # set it back by the difference on the clean fabric right round each pixel.
    bg = bg + normconv(rgb - bg, alpha & ~mask, 8)
    grain = rgb - blur(rgb, 1.6)
    dx, dy = donor
    shifted = np.roll(np.roll(grain, -dy, axis=0), -dx, axis=1)
    ok = np.roll(np.roll(alpha & ~mask, -dy, axis=0), -dx, axis=1)
    fill = np.nan_to_num(bg + np.where(ok[..., None], shifted, 0), nan=0.0)
    w = np.clip(blur(mask.astype(np.float32), 1.2) * 1.6, 0, 1)[..., None] * alpha[..., None]
    rgba[Y0:Y1, X0:X1, :3] = np.clip(rgb * (1 - w) + fill * w, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- recolouring


def hook_end(rgb: np.ndarray, alpha: np.ndarray) -> int:
    """The top of the hanger's wood (the hook is above it)."""
    rows = np.where((rgb[..., 0] - rgb[..., 2] > 28).any(axis=1) & alpha.any(axis=1))[0]
    return int(rows[0]) if len(rows) else 0


def recolour(rgba: np.ndarray, target: tuple[int, int, int], gamma: float = 1.0) -> None:
    """Dyes the garment: the target colour at the fabric's middle tone, its light and shade kept."""
    alpha = rgba[..., 3] > 0
    rgb = rgba[..., :3].astype(np.float32)
    lum = luma(rgb)
    # The hanger stays as it is: the hook (above the wood) and the tan wood.
    ys = np.arange(rgba.shape[0])[:, None]
    wood = (rgb[..., 0] - rgb[..., 2] > 28) & (rgb[..., 0] >= rgb[..., 1]) & (ys < 230)
    hanger = dilate(wood, 1) | (ys < hook_end(rgb * alpha[..., None], alpha))
    fabric = alpha & ~hanger
    mid = np.median(lum[fabric])
    ratio = np.clip(lum / mid, 0, 3) ** gamma
    dyed = np.array(target, np.float32) * ratio[..., None]
    # Highlights past white lift towards white rather than clipping to one hue.
    over = np.clip(dyed.max(axis=-1, keepdims=True) - 255, 0, None)
    dyed = np.clip(dyed + over * 0.6, 0, 255)
    w = np.clip(blur(fabric.astype(np.float32), 0.8), 0, 1)[..., None] * alpha[..., None]
    rgba[..., :3] = np.clip(rgb * (1 - w) + dyed * w, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- printing the logo

_logo = Image.open(LOGO).convert("RGBA")


def logo(kind: str, colour: tuple[int, int, int] = (255, 255, 255)) -> Image.Image:
    """plate: the logo as it is (black plate, white letters); letters: the letters alone in colour."""
    a = np.asarray(_logo).astype(np.float32)
    if kind == "plate":
        return _logo
    letters = np.clip((luma(a[..., :3]) - 90) / 110, 0, 1) * (a[..., 3] / 255)
    out = np.zeros_like(a)
    out[..., :3] = colour
    out[..., 3] = letters * 255
    return Image.fromarray(out.astype(np.uint8))


def print_on(rgba: np.ndarray, art: Image.Image, centre: tuple[int, int], width: int, ink: float = 0.94) -> None:
    """Prints art onto the fabric: the folds shade it and the grain shows through."""
    h = round(art.height * width / art.width)
    art = art.resize((width, h), Image.LANCZOS)
    a = np.asarray(art).astype(np.float32)
    x0, y0 = centre[0] - width // 2, centre[1] - h // 2
    region = rgba[y0 : y0 + h, x0 : x0 + width]
    rgb = region[..., :3].astype(np.float32)
    lum = luma(rgb)
    smooth = blur(lum, 3)
    shade = np.clip(smooth / max(np.median(smooth), 1), 0.72, 1.12)[..., None]
    grain = (lum - blur(lum, 1.5))[..., None]
    ink_rgb = a[..., :3] * shade + grain * 0.8
    w = (a[..., 3:4] / 255) * ink * (region[..., 3:4] > 200)
    region[..., :3] = np.clip(rgb * (1 - w) + ink_rgb * w, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- the pieces

WHITE = (255, 255, 255)
RED = (176, 18, 30)

# piece id -> (demo photo, steps per face). Steps: ("out", box, thresh, grow, percentile, window),
# ("dye", rgb, gamma),
# ("print", kind, colour, centre, width).
PIECES: dict[str, tuple[str, dict[str, list[tuple]]]] = {
    "performance-tee": ("cc-graphic", {
        "front": [("out", (150, 295, 495, 392), 55, 4, 0.25, 23), ("print", "letters", WHITE, (322, 352), 300)],
        "back": [("out", (270, 185, 365, 227), 50, 3, 0.25, 13), ("print", "letters", WHITE, (322, 207), 92)],
        "side": [("out", (260, 262, 296, 342), 50, 3, 0.25, 11)],
    }),
    "classic-tee": ("bone-tee", {
        "front": [("out", (395, 295, 480, 332), 10, 3, 0.6, 11), ("print", "plate", None, (437, 318), 74)],
        "back": [],
        "side": [],
    }),
    "hoodie-heather": ("hoodie-heather", {
        "front": [("out", (200, 315, 445, 410), 38, 4, 0.75, 17), ("print", "letters", RED, (322, 360), 236)],
        "back": [],
        "side": [],
    }),
    "crewneck-red": ("sweat-lilac", {
        "front": [("out", (192, 282, 452, 396), 20, 5, 0.3, 19), ("dye", RED, 1.35),
                  ("print", "letters", WHITE, (322, 330), 236)],
        "back": [("dye", RED, 1.35)],
        "side": [("dye", RED, 1.35)],
    }),
    "coach-polo": ("polo-forest", {
        "front": [("out", (382, 310, 475, 345), 36, 3, 0.3, 11), ("print", "letters", WHITE, (428, 328), 78)],
        "back": [],
        "side": [],
    }),
    "henley-brick": ("henley-brick", {"front": [("print", "letters", WHITE, (436, 330), 76)], "back": [], "side": []}),
    "hoodie-black": ("hoodie-heather", {
        "front": [("out", (200, 315, 445, 410), 38, 4, 0.75, 17), ("dye", (40, 40, 42), 1.25),
                  ("print", "letters", WHITE, (322, 360), 236)],
        "back": [("dye", (40, 40, 42), 1.25)],
        "side": [("dye", (40, 40, 42), 1.25)],
    }),
    "breton": ("breton", {"front": [("print", "plate", None, (436, 318), 78)], "back": [], "side": []}),
    "oversized-tee": ("oversized-ochre", {
        "front": [("out", (368, 282, 482, 322), 45, 3, 0.75, 11), ("print", "plate", None, (425, 302), 84)],
        "back": [("out", (175, 245, 470, 478), 45, 4, 0.75, 21), ("print", "plate", None, (322, 298), 284)],
        "side": [],
    }),
}


def make(piece: str) -> list[Path]:
    photo, faces = PIECES[piece]
    written = []
    for face in FACES:
        rgba = np.array(Image.open(SRC / f"{photo}-{face}.webp").convert("RGBA"))
        for step in faces.get(face, []):
            if step[0] == "out":
                paint_out(rgba, step[1], *step[2:])
            elif step[0] == "dye":
                recolour(rgba, step[1], step[2])
            elif step[0] == "print":
                _, kind, colour, centre, width = step
                print_on(rgba, logo(kind, colour or WHITE), centre, width, 1.0 if kind == "plate" else 0.94)
        OUT.mkdir(parents=True, exist_ok=True)
        path = OUT / f"{piece}-{face}.webp"
        Image.fromarray(rgba).save(path, "WEBP", quality=84, method=5)  # (6 takes ~25 s an image here)
        written.append(path)
    return written


def sheet(paths: list[Path], cols: int, dest: Path) -> None:
    w, h = 258, 400
    rows = (len(paths) + cols - 1) // cols
    out = Image.new("RGB", (w * cols, h * rows), (244, 243, 240))
    for i, p in enumerate(paths):
        im = Image.open(p).convert("RGBA").resize((w, h), Image.LANCZOS)
        out.paste(im, ((i % cols) * w, (i // cols) * h), im)
    out.save(dest, quality=88)


if __name__ == "__main__":
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    all_paths = []
    for piece in only or PIECES:
        all_paths += make(piece)
        print("made", piece, flush=True)
    if "--sheet" in sys.argv:
        fronts = [p for p in all_paths if p.stem.endswith("front")]
        backs = [p for p in all_paths if p.stem.endswith("back")]
        sides = [p for p in all_paths if p.stem.endswith("side")]
        sheet(fronts + backs + sides, len(PIECES), Path("E:/sr-tmp/shop/rail-sheet.jpg"))

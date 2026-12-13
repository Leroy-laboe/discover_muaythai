"""
Render the paint textures for the "paper" hero design (chapter 02), after the
client's mockup:

  paper-edge.webp     the white paper's torn, dry-brushed edge (desktop)
  paper-edge-m.webp   the same edge, horizontal, under the photo band (phones)
  brush-red.webp      the red brush stroke behind the headline's second line
  brush-corner.webp   the red dry-brush sweep in the bottom-right corner

All are white or red paint on transparency. A dry brush is imitated with noise
stretched along the stroke: past the paint's edge the coverage thins out, so
the noise breaks it into streaks (some bristles, "loaded" with more paint,
reach further). Sizes are in mockup pixels (the design was drawn at 1672×941)
times SCALE. Deterministic (fixed seeds).

usage: python scripts/render-paper-textures.py [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "images" / "textures"
SCALE = 2  # output px per mockup px (crisp on high-density screens)
PAPER = (250, 250, 251)
RED = (209, 1, 14)  # sampled from the mockup's headline stroke


def smooth_noise(rng, n, sigma):
    """1D noise in [-1, 1] with features about `sigma` samples wide."""
    pad = 3 * int(sigma) + 1
    v = ndi.gaussian_filter1d(rng.standard_normal(n + 2 * pad), sigma)[pad : pad + n]
    return v / (np.abs(v).max() + 1e-6)


def streak_noise(rng, h, w, scales):
    """
    Paint noise stretched along x: thin, long features like the marks a dry
    brush leaves. `scales` are (rows, columns, weight) blurs, fine to coarse.
    """
    n = np.zeros((h, w), np.float32)
    for sy, sx, wt in scales:
        f = ndi.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), (sy, sx), mode="wrap")
        n += wt * f / f.std()
    return n / n.std()


def loaded_rows(rng, h, share, amount, sigma):
    """Per-row boost: a share of bristles carry more paint and leave long streaks."""
    b = np.zeros(h, np.float32)
    hit = rng.random(h) < share
    b[hit] = rng.uniform(*amount, hit.sum())
    return ndi.gaussian_filter1d(b, sigma)


def drybrush(noise, dist, reach, boost=None):
    """
    Paint coverage from the signed distance past the paint's edge (px, < 0
    inside): solid inside, breaking up into streaks over about `reach` px.
    """
    n = noise if boost is None else noise + boost[:, None]
    return np.clip((n + 1.25 - 2.6 * dist / reach) * 2.2, 0, 1)


def rgba(alpha, color, shade=None):
    h, w = alpha.shape
    rgb = np.empty((h, w, 3), np.float32)
    rgb[:] = color
    if shade is not None:
        rgb *= shade[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def shear_rows(a, bend, origin):
    """
    Bend streaks past the edge: right of origin[y], row y at column x is taken
    from row y + bend[y] * (x - origin[y]), so a level streak leans by bend.
    """
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    past = np.clip(xx - origin[:, None], 0, None)
    src_y = yy + bend[:, None] * past
    return ndi.map_coordinates(a, [src_y, xx], order=1, mode="nearest")


def paint_shade(rng, shape, low, high):
    """Slight light/dark variation along the bristles (paint pressed harder or softer)."""
    n = streak_noise(rng, *shape, [(1.0, 12.0, 1.0)])
    t = (n - n.min()) / (n.max() - n.min())
    return low + (high - low) * t


# --------------------------------------------------------------------------- textures
def paper_edge(seed=21):
    """
    White paper, solid on the left, torn into dry-brush streaks on the right.
    Canvas: mockup x 420 → 1180 (760 wide) × full height 941. The solid edge
    runs from x≈545 at the top to ≈835 at the bottom (mockup); streaks flick
    up-right near the top and sweep down-right, longer, near the bottom.
    """
    rng = np.random.default_rng(seed)
    S = SCALE
    w, h = 760 * S, 941 * S
    y = np.arange(h) / S
    edge = np.interp(y, [0, 100, 200, 300, 400, 550, 700, 820, 941], [545, 610, 690, 738, 762, 778, 790, 805, 835])
    # Torn, chunky outline: big bites plus small ones.
    edge = edge + smooth_noise(rng, h, 45 * S) * 24 + smooth_noise(rng, h, 12 * S) * 16 + smooth_noise(rng, h, 4 * S) * 7
    xx = np.arange(w)[None, :] / S + 420
    dist = (xx - edge[:, None]) * S
    bottom = np.clip((y - 690) / 250, 0, 1)
    reach = (42 + 70 * bottom)[:, None] * S
    noise = streak_noise(rng, h, w, [(2.2 * S, 24 * S, 0.45), (6 * S, 60 * S, 0.55)])
    boost = loaded_rows(rng, h, 0.05 + 0.1 * float(bottom.mean()), (0.8, 2.2), 1.2 * S)
    boost += bottom * loaded_rows(rng, h, 0.12, (0.6, 1.8), 1.5 * S)
    a = drybrush(noise, dist, reach, boost)
    slope = np.interp(y, [0, 260, 520, 760, 941], [0.42, 0.12, 0.0, -0.1, -0.3])
    a = shear_rows(a, slope, (edge - 420 - 20) * S)
    return rgba(ndi.gaussian_filter(a, 0.8), PAPER)


def paper_edge_mobile(seed=33):
    """
    Phones: the paper's torn top edge under the photo band, streaks sweeping
    sideways. 1200 × 140 px, stretched to the band's width.
    """
    rng = np.random.default_rng(seed)
    w, h = 1200, 140
    x = np.arange(w)
    edge = 64 + smooth_noise(rng, w, 60) * 12 + smooth_noise(rng, w, 9) * 5 + smooth_noise(rng, w, 2.5) * 2
    dist = edge[None, :] - np.arange(h)[:, None]  # > 0 above the edge (outside the paper)
    noise = streak_noise(rng, h, w, [(1.2, 26, 0.55), (3.5, 60, 0.45)])
    a = drybrush(noise, dist, 34, loaded_rows(rng, h, 0.06, (0.6, 1.6), 1.0))
    return rgba(ndi.gaussian_filter(a, 0.5), PAPER)


def brush_red(seed=7):
    """
    The stroke behind "Comes to You.": mockup x 30 → 750, y 285 → 385, with
    streaky dry ends. Canvas 780 × 124 mockup px (stroke ~12 px in from each side).
    """
    rng = np.random.default_rng(seed)
    S = SCALE
    w, h = 780 * S, 124 * S
    xs = np.arange(w)[None, :] / S
    ys = np.arange(h)[:, None] / S
    yrow = np.arange(h) / S
    start = 40 + (1 - yrow / 124) * 34 + smooth_noise(rng, h, 10 * S) * 10  # slanted: the bottom reaches further left
    end = 728 + (1 - yrow / 124) * 14 + smooth_noise(rng, h, 8 * S) * 10
    top = 13 + smooth_noise(rng, w, 90 * S) * 3
    bot = 111 + smooth_noise(rng, w, 90 * S) * 3
    noise = streak_noise(rng, h, w, [(1.0 * S, 18 * S, 0.6), (3 * S, 45 * S, 0.4)])
    boost = loaded_rows(rng, h, 0.12, (0.6, 1.8), 1.0 * S)
    ends = drybrush(noise, np.maximum(start[:, None] - xs, xs - end[:, None]) * S, 30 * S, boost)
    sides = drybrush(noise, np.maximum(top[None, :] - ys, ys - bot[None, :]) * S, 3.5 * S)
    a = ends * sides
    return rgba(ndi.gaussian_filter(a, 0.5), RED, paint_shade(rng, (h, w), 0.9, 1.0))


def brush_corner(seed=11):
    """
    The red sweep in the bottom-right corner. Canvas 720 × 340 mockup px,
    anchored bottom-right: the sweep's ragged top edge runs from the bottom
    edge at x≈150 up to the right edge at y≈120, its dry start trails off
    towards the bottom-left. Drawn level, then turned by the sweep's angle.
    """
    rng = np.random.default_rng(seed)
    S = SCALE
    angle = 21.0
    lw, lh = 1100 * S, 1100 * S
    top_y = 400  # headroom above the sweep, so the turned canvas has room above it
    xs = np.arange(lw)[None, :] / S
    ys = np.arange(lh)[:, None] / S
    start = 250 + smooth_noise(rng, lh, 14 * S) * 40 + np.clip(np.arange(lh) / S - 400, 0, None) * 0.25
    top = top_y + smooth_noise(rng, lw, 40 * S) * 18 + smooth_noise(rng, lw, 6 * S) * 6
    noise = streak_noise(rng, lh, lw, [(1.4 * S, 26 * S, 0.55), (5 * S, 70 * S, 0.45)])
    boost = loaded_rows(rng, lh, 0.1, (0.8, 2.2), 1.4 * S)
    a = drybrush(noise, (start[:, None] - xs) * S, 150 * S, boost)
    a *= drybrush(noise, (top[None, :] - ys) * S, 75 * S, loaded_rows(rng, lh, 0.16, (0.6, 2.0), 1.2 * S))
    shade = paint_shade(rng, (lh, lw), 0.72, 1.0)
    # Turn: a point right of the centre moves up (the sweep rises to the right).
    t = np.deg2rad(angle)
    rot_a = ndi.rotate(a, angle, reshape=True, order=1)
    rot_s = ndi.rotate(shade, angle, reshape=True, order=1, cval=1.0)
    cy, cx = (lh - 1) / 2, (lw - 1) / 2
    cy2, cx2 = (rot_a.shape[0] - 1) / 2, (rot_a.shape[1] - 1) / 2
    # Where the sweep's top edge meets its start (level frame) lands at canvas (150, 340).
    px, py = (start[top_y * S] + 40) * S, top_y * S
    qx = np.cos(t) * (px - cx) + np.sin(t) * (py - cy) + cx2
    qy = -np.sin(t) * (px - cx) + np.cos(t) * (py - cy) + cy2
    cw, ch = 720 * S, 340 * S
    x0, y0 = int(qx - 150 * S), int(qy - 340 * S)
    assert x0 >= 0 and y0 >= 0 and x0 + cw <= rot_a.shape[1] and y0 + ch <= rot_a.shape[0], (x0, y0, rot_a.shape)
    a = rot_a[y0 : y0 + ch, x0 : x0 + cw]
    shade = rot_s[y0 : y0 + ch, x0 : x0 + cw]
    return rgba(ndi.gaussian_filter(a, 0.5), (222, 4, 18), shade)


def save(img, name, preview):
    path = OUT / name
    img.save(path, "WEBP", quality=88, method=6, alpha_quality=90)
    print(f"{path.relative_to(ROOT)}: {img.size[0]}×{img.size[1]}, {path.stat().st_size // 1024} KB")
    if preview:
        base = Image.new("RGBA", img.size, (40, 40, 44, 255))
        base.alpha_composite(img)
        base.convert("RGB").save(Path(preview) / name.replace(".webp", ".png"))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--preview", help="also write previews on a dark background here")
    args = p.parse_args()
    save(paper_edge(), "paper-edge.webp", args.preview)
    save(paper_edge_mobile(), "paper-edge-m.webp", args.preview)
    save(brush_red(), "brush-red.webp", args.preview)
    save(brush_corner(), "brush-corner.webp", args.preview)


if __name__ == "__main__":
    main()

"""
Cut the "Where We Work" section's art out of the client's mockup (drawn at
1672×941, the hero's grid):

  backdrop.webp      the pale paper and misty mountains with everything on them
                     painted out; continued PAD px past each side and PADY px
                     above and below for screens of other shapes
  panel.webp         the dark gym photo on the left with its slanted edge, the
                     red stripe, the athlete (who stands over the edge) and the
                     red strokes in its corner (alpha); its copy and icons are
                     painted out (the page sets them live). Continued PAD px to
                     the left and PADY px above and below, the edge running on.
  panel-m.webp       phones: the athlete and the gym, on dark
  map-peninsula.webp Peninsular Malaysia, glowing (alpha)
  map-borneo.webp    Sarawak and Sabah, glowing (alpha)
  brush-tr.webp      the red strokes in the top-right corner (alpha)
  brush-bl.webp      the red strokes in the bottom-left corner, over the panel
                     (alpha; painted out of the panel: the page sets them in
                     the screen's corner)
  card-*.webp        the four location photos
  band.webp          the red "Bring DMT to Your Community" band with its copy,
                     icon tile and button painted out

The map's pins and labels and the dashed rings behind it are painted out: the
page draws them. Layers with alpha are unmixed against the paper under them.

The photos are small in the mockup: with --enhanced DIR, each is taken from
DIR/<name>.jpg (or .png) when there is one, its crop enlarged by
scripts/upscale-photo.py (see README); --crops DIR writes the crops to enlarge.

usage: python scripts/extract-locations-art.py [--crops DIR] [--enhanced DIR] [--preview DIR]
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
MOCKUP = ROOT / "public" / "images" / "Where We Work in Malaysia.png"
OUT = ROOT / "public" / "images" / "locations"
PAD = 360  # px the backdrop and the panel run on past the sides
PADY = 200  # …and above and below

# x0, y0, x1, y1 in mockup px (x1, y1 exclusive).
COPY = [
    (48, 58, 300, 82),  # eyebrow and its bar
    (44, 86, 368, 222),  # "Across / Malaysia."
    (44, 214, 452, 330),  # "In Local / Communities."
    (50, 352, 372, 524),  # intro
    (48, 524, 150, 546),  # rule
    (48, 556, 345, 764),  # stats and their icons
]
PANEL_X = 790  # the panel (and the athlete) lie left of this
PHONE = (300, 0, 790, 470)  # the panel's crop for phones
LAND_Y = 470  # the map lies above this
LABELS = [(838, 46, 984, 114), (898, 216, 1158, 286), (1190, 268, 1360, 340), (1416, 134, 1571, 203)]  # with their shadows
PILLS = [(843, 57, 980, 107), (903, 229, 1152, 279), (1193, 282, 1356, 334), (1418, 147, 1566, 197)]
PINS = [(843, 50, 883, 102), (903, 219, 945, 272), (1193, 274, 1235, 327), (1418, 138, 1460, 188)]
RING_C, RING_R = (1154, 302), (138, 199, 266)
BRUSH_TR = (1440, 0, 1672, 90)
BRUSH_BL = (0, 740, 330, 941)
CARDS = [(375, 470, 681, 742), (699, 470, 993, 742), (1013, 470, 1308, 742), (1327, 470, 1631, 742)]
CARD_PHOTO_Y = (470, 617)
CARD_R = 20
BAND = (465, 785, 1532, 897)
BAND_R = 30
BAND_TILE = (488, 790, 600, 893)
BAND_DIVIDER = (610, 800, 626, 890)
BAND_TEXT = [(640, 804, 1146, 846), (642, 848, 1146, 880)]
BAND_BUTTON = (1238, 802, 1514, 880)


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
    """Alpha of paint over pale `under`: how far it has darkened it (in its darkest channel)."""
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


def soften(img, sigma):
    return np.stack([ndi.gaussian_filter(img[..., c], sigma) for c in range(img.shape[-1])], -1)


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

    # --- The panel's copy, painted out ------------------------------------------
    copy_box = boxes_mask(shape, COPY)
    ink = copy_box & ((lum > 118) | (rd > 70))
    ink = ndi.binary_dilation(ink, iterations=3) & boxes_mask(shape, COPY, grow=3)
    clean = fill(mock, ink, scales=(2, 4, 8, 16, 32))

    # --- Where the panel is: each row, up to where the paper starts -------------
    pale = (clean.mean(-1) > 180) & ((clean.max(-1) - clean.min(-1)) < 40)  # (the misty mountains are ~210)
    pale |= boxes_mask(shape, CARDS)  # (the cards stand in front of it)
    run = ndi.uniform_filter1d(pale.astype(float), 30, axis=1, origin=-15) > 0.93
    region = np.zeros(shape, bool)
    for y in range(h):
        xs = np.nonzero(run[y, 120:PANEL_X])[0]
        region[y, : 120 + (xs[0] if len(xs) else PANEL_X - 120)] = True
    region = ndi.binary_opening(region, iterations=2)
    # The slanted edge below the athlete, as a line (it runs on under the first card).
    edge_rows = np.arange(770, h)
    edge_x = region[770:].sum(1)
    k, c0 = np.polyfit(edge_rows, edge_x, 1)
    print(f"panel edge: x = {c0:.1f} + {k:.4f} y")
    card = boxes_mask(shape, CARDS[:1], grow=12)
    region[card] = (xx < c0 + k * yy)[card]

    # --- The paper under everything (the backdrop) ----------------------------
    labels = boxes_mask(shape, LABELS, grow=14) | boxes_mask(shape, [(x0, y0 + 8, x1, y1 + 8) for x0, y0, x1, y1 in LABELS], grow=12)  # (and their shadows)
    # Just the pills and pins (the live labels cover these again; their shadows stay on the land).
    tags = boxes_mask(shape, PINS, grow=3)
    for box in PILLS:
        tags |= rounded_mask(shape, box, 25, grow=4)
    land0 = (rd > 90) & (mock[..., 1] < 175) & (xx > 760) & (yy < LAND_Y) & ~boxes_mask(shape, [BRUSH_TR]) & ~tags
    land0 = ndi.binary_opening(land0, iterations=1)
    # Under them the coast is only guessed, from around them (it is hidden again at rest).
    lf = fill(np.repeat(land0[..., None] * 255.0, 3, -1), tags, scales=(2, 4, 8, 16, 32))[..., 0] / 255
    land = land0 | (tags & (lf > 0.5))
    near_land = ndi.binary_dilation(land, iterations=50) & (yy < LAND_Y - 6)
    r = np.hypot(xx - RING_C[0], yy - RING_C[1])
    rings = np.zeros(shape, bool)
    for rad in RING_R:
        rings |= np.abs(r - rad) < 3.2
    rings &= (rd > 3) & (xx > 760)
    rings = ndi.binary_dilation(rings, iterations=1)
    brush_tr = boxes_mask(shape, [BRUSH_TR]) & ndi.binary_dilation(rd > 6, iterations=3)
    cards = np.zeros(shape, bool)
    for box in CARDS:
        cards |= rounded_mask(shape, box, CARD_R, grow=20)
    band = rounded_mask(shape, BAND, BAND_R, grow=24)
    hole = ndi.binary_dilation(region, iterations=8) | near_land | labels | rings | brush_tr | cards | band
    paper = fill(clean, hole, scales=(4, 8, 16, 32, 64, 128, 256))
    paper = np.where(hole[..., None], soften(paper, 3), paper)

    # --- The panel ----------------------------------------------------------------
    core = ndi.binary_erosion(region, iterations=3, border_value=1)
    a = np.maximum(core.astype(float), unmix_down(clean, paper, floor=0.05))
    a *= ndi.binary_dilation(region, iterations=3)
    # The athlete goes behind the cards: past the slanted edge, he fades out just above them.
    past_edge = xx > c0 + k * yy
    fade = np.clip((CARDS[0][1] + 2 - yy) / 16, 0, 1)
    a = np.where(past_edge, a * fade, a)
    a[:, PANEL_X:] = 0
    # Under the first card the panel is filled in from around it.
    under_card = boxes_mask(shape, CARDS[:1], grow=12) & region
    pimg = fill(clean, under_card, scales=(2, 4, 8, 16, 32), source=region)
    # The red strokes in its corner become a layer of their own.
    strokes = boxes_mask(shape, [BRUSH_BL]) & (rd > 22) & region
    strokes = ndi.binary_dilation(strokes, iterations=2) & boxes_mask(shape, [BRUSH_BL])
    with_strokes = pimg
    pimg = fill(pimg, strokes, scales=(4, 8, 16, 32, 64), source=region & ~strokes)
    pimg = np.where(strokes[..., None], soften(pimg, 4), pimg)
    x0, y0, x1, y1 = BRUSH_BL
    keep = ndi.gaussian_filter(strokes[y0:y1, x0:x1].astype(float), 0.8)
    save(red_over(with_strokes[y0:y1, x0:x1], pimg[y0:y1, x0:x1], keep), "brush-bl.webp", quality=90, method=6)
    prgb = np.where(a[..., None] >= 0.999, pimg, colour(pimg, paper, a))
    prgb = np.where(core[..., None], pimg, prgb)
    pw = PANEL_X
    panel = np.dstack([prgb[:, :pw], a[:, :pw] * 255])
    # Run on: left (the dark, softening), above and below (the edge continuing its slant).
    left = np.repeat(panel[:, :1], PAD, axis=1)
    panel = np.concatenate([soften(np.concatenate([left, panel[:, :24]], 1), 6)[:, :PAD], panel], 1)

    def run_on(row, n, slope):
        """n rows continuing `row`, each shifted `slope` px further per row (along the edge's slant)."""
        wd = row.shape[1]
        out = []
        for i in range(1, n + 1):
            dx = int(round(slope * i))
            sh = np.empty_like(row)
            if dx >= 0:
                sh[:, dx:] = row[:, : wd - dx]
                sh[:, :dx] = row[:, :1]
            else:
                sh[:, : wd + dx] = row[:, -dx:]
                sh[:, wd + dx :] = row[:, -1:]
            out.append(sh)
        return np.concatenate(out, 0)

    # (going up, the edge runs on along the red stripe's slant; going down, along the line's)
    top = run_on(panel[:6].mean(0, keepdims=True), PADY, 0.46)[::-1]
    bot = run_on(panel[-6:].mean(0, keepdims=True), PADY, k)
    top[..., :3] = soften(top[..., :3], (8, 3))
    bot[..., :3] = soften(bot[..., :3], (8, 3))
    panel = np.concatenate([top, panel, bot], 0)
    crop_out(np.where(a[..., None] > 0, pimg, paper)[:, :pw], "panel")
    big = enlarged("panel")
    ps, prgb_s, pa_s = 1, pimg, a  # (for the phones' crop)
    if big is not None:
        s = big.shape[1] / pw
        print(f"panel: enlarged {s:.2f}x")
        # (the enlargement covers the stage's part; the run-on parts are scaled up to match)
        alpha = Image.fromarray((a[:, :pw] * 255).astype(np.uint8)).resize((big.shape[1], big.shape[0]), Image.BILINEAR)
        ab = np.asarray(alpha, float) / 255
        rgb = np.where(ab[..., None] >= 0.999, big, colour(big, np.asarray(Image.fromarray(paper[:, :pw].astype(np.uint8)).resize((big.shape[1], big.shape[0]), Image.BILINEAR), float), ab))
        mid = np.dstack([rgb, ab * 255])
        full = np.asarray(Image.fromarray(np.clip(panel, 0, 255).round().astype(np.uint8), "RGBA").resize((round(panel.shape[1] * s), round(panel.shape[0] * s)), Image.BILINEAR), float)
        oy, ox = round(PADY * s), round(PAD * s)
        full[oy : oy + mid.shape[0], ox : ox + mid.shape[1]] = mid
        panel = full
        ps, prgb_s, pa_s = s, rgb, ab
    save(panel, "panel.webp", quality=84, method=6)
    print("panel.webp", panel.shape[1], panel.shape[0])

    # Phones: the athlete in the gym, on dark.
    x0, y0, x1, y1 = (round(v * ps) for v in PHONE)
    dark = np.array([20.0, 20.0, 23.0])
    ph = prgb_s[y0:y1, x0:x1] * pa_s[y0:y1, x0:x1, None] + dark * (1 - pa_s[y0:y1, x0:x1, None])
    save(ph, "panel-m.webp", quality=84, method=6)

    # --- The map ------------------------------------------------------------------
    rclean = fill(clean, tags | rings, scales=(2, 4, 8, 16, 32), source=~(tags | rings))
    solid = ndi.binary_dilation(land, iterations=2)  # the land and its thin white outline
    landcol = fill(clean, tags, scales=(2, 4, 8, 16, 32), source=land0)
    # The glow: unmixed from the paper (only where redder than it: the mountains are bluer)…
    redder = np.clip(((rclean[..., 0] - rclean[..., 2]) - (paper[..., 0] - paper[..., 2]) + 2) / 8, 0, 1)
    g = unmix_down(rclean, paper, floor=0.03) * redder * near_land * ~solid
    gcol = colour(rclean, paper, g)
    # …and under the labels, taken on from the glow around them.
    lh = tags & ~solid
    src = near_land & ~tags & ~solid
    g = np.where(lh, fill(np.repeat(g[..., None], 3, -1), lh, scales=(2, 4, 8, 16), source=src)[..., 0], g)
    gcol = np.where(lh[..., None], fill(gcol, lh, scales=(2, 4, 8, 16), source=src & (g > 0.05)), gcol)
    am = np.where(solid, 1.0, g)
    mcol = np.where(solid[..., None], np.where(tags[..., None], landcol, rclean), gcol)
    # each pixel goes with the nearer landmass (the peninsula lies left of x 1050)
    pen = land & (xx < 1050)
    bor = land & (xx >= 1050)
    d_pen = ndi.distance_transform_edt(~pen)
    d_bor = ndi.distance_transform_edt(~bor)
    for name, mine in [("map-peninsula", d_pen <= d_bor), ("map-borneo", d_pen > d_bor)]:
        aa = am * mine
        ys, xs = np.nonzero(aa > 0.004)
        bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        print(f"{name}: box {bx0} {by0} {bx1} {by1}")
        sub = (slice(by0, by1), slice(bx0, bx1))
        rgb = mcol[sub]
        crop_out(np.where(aa[sub][..., None] > 0, rgb * aa[sub][..., None] + paper[sub] * (1 - aa[sub][..., None]), paper[sub]), name)
        big = enlarged(name)
        if big is not None:
            s = big.shape[1] / (bx1 - bx0)
            ab = np.asarray(Image.fromarray((aa[sub] * 255).astype(np.uint8)).resize((big.shape[1], big.shape[0]), Image.BILINEAR), float) / 255
            pb = np.asarray(Image.fromarray(paper[sub].astype(np.uint8)).resize((big.shape[1], big.shape[0]), Image.BILINEAR), float)
            rgb, aa_ = np.where(ab[..., None] >= 0.999, big, colour(big, pb, ab)), ab
        else:
            aa_ = aa[sub]
        save(np.dstack([rgb, aa_ * 255]), f"{name}.webp", quality=88, method=6)

    # --- The top-right strokes ------------------------------------------------------
    x0, y0, x1, y1 = BRUSH_TR
    keep = ndi.gaussian_filter(brush_tr[y0:y1, x0:x1].astype(float), 0.8)
    save(red_over(mock[y0:y1, x0:x1], paper[y0:y1, x0:x1], keep), "brush-tr.webp", quality=90, method=6)

    # --- The location photos ----------------------------------------------------------
    py0, py1 = CARD_PHOTO_Y
    for i, (x0, _, x1, _) in enumerate(CARDS):
        corners = ~rounded_mask(shape, (x0, py0, x1, py1 + 60), CARD_R, grow=-5)
        corners |= boxes_mask(shape, [(x0, py0, x0 + 2, py1), (x1 - 2, py0, x1, py1), (x0, py0, x1, py0 + 2)])
        sub = (slice(py0, py1), slice(x0, x1))
        img = fill(mock[sub], corners[sub], scales=(2, 4, 8, 16))
        name = f"card-{i + 1}"
        crop_out(img, name)
        big = enlarged(name)
        save(big if big is not None else img, f"{name}.webp", quality=86, method=6)

    # --- The band -------------------------------------------------------------------
    bhole = boxes_mask(shape, [BAND_TILE, BAND_DIVIDER]) | boxes_mask(shape, [BAND_BUTTON], grow=4)
    bhole |= ndi.binary_dilation(boxes_mask(shape, BAND_TEXT) & (lum > 150) & (mock[..., 1] > 120), iterations=3)
    inside = rounded_mask(shape, BAND, BAND_R, grow=-2)
    bhole |= ~inside
    x0, y0, x1, y1 = BAND
    sub = (slice(y0, y1), slice(x0, x1))
    band_img = fill(mock[sub], bhole[sub], scales=(3, 6, 12, 24, 48), source=inside[sub])
    soft = soften(band_img, 5)
    kk = ndi.gaussian_filter(ndi.binary_dilation(bhole[sub] & inside[sub], iterations=4).astype(float), 3)[..., None]
    save(band_img * (1 - kk) + soft * kk, "band.webp", quality=86, method=6)

    # --- The backdrop -----------------------------------------------------------------
    bd = paper.copy()
    # Right: the scene mirrored, softening out; left: run on (the panel covers it).
    right = bd[:, ::-1][:, :PAD]
    ramp = np.linspace(0, 1, PAD)[None, :, None]
    right = right * (1 - ramp * 0.6) + soften(right, 14) * (ramp * 0.6)
    leftb = np.repeat(bd[:, :1], PAD, axis=1)
    bd = np.concatenate([leftb, bd, right], 1)
    # Above and below: the edge rows, softening out quickly.
    def run_off(rows):
        row = rows.mean(0, keepdims=True)
        far = soften(row, (0, 40))
        t = np.clip(np.arange(1, PADY + 1) / 40, 0, 1)[:, None, None]
        return row * (1 - t) + far * t
    topb = run_off(bd[:6])[::-1]
    botb = run_off(bd[-6:])
    bd = np.concatenate([topb, bd, botb], 0)
    bd[: PADY + 20] = soften(bd[: PADY + 20], (5, 2))
    bd[-(PADY + 20) :] = soften(bd[-(PADY + 20) :], (5, 2))
    save(bd, "backdrop.webp", quality=84, method=6)
    print("backdrop.webp", bd.shape[1], bd.shape[0])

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

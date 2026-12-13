"""Render chapter headlines as lettering artwork in the chapter-01 style.

Chapters in the "brush" design (HeroDesign) get headline lettering in this
style, so their headlines read as one design. Chapters in a live-type design
(neon, paper) are skipped, and artwork for them is dropped from the manifest:

  lead line    white, condensed heavy italic (Anton) with a worn-print texture
  accent line  red, heavy italic (Barlow Semi Condensed Black) painted with a
               dry brush: bristle spikes grow out of stroke ends along the
               stroke direction, plus dry gaps, specks and a brushed swoosh

Copy is read from src/data/heroSlides.ts (single source of truth). Output:
  public/images/headlines/<id>-lead.png, <id>-accent.png   (shared canvas, 2x)
  src/data/headlineArt.generated.json                      (sizes + layers)

usage: python scripts/render-headline-art.py [slide-id ...] [--preview DIR]
Fonts (OFL) live in scripts/fonts/. Output is deterministic (seeded per slide).
"""
import argparse
import json
import math
import re
import zlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SLIDES_TS = ROOT / "src" / "data" / "heroSlides.ts"
OUT_DIR = ROOT / "public" / "images" / "headlines"
MANIFEST = ROOT / "src" / "data" / "headlineArt.generated.json"
FONT_LEAD = ROOT / "scripts" / "fonts" / "Anton-Regular.ttf"
FONT_ACCENT = ROOT / "scripts" / "fonts" / "BarlowSemiCondensed-Black.ttf"

S = 2                 # supersampling factor
LEAD_CAP = 200        # output px (2x CSS) — matches the chapter-01 artwork scale
ACCENT_CAP_MAX = 1.5  # accent cap height relative to the lead (as in "HERO")
WHITE = np.array([246, 246, 244], np.float32)
RED = np.array([216, 0, 4], np.float32)       # sampled from the chapter-01 "HERO"
# Designs whose headline is live type (no artwork): see HeroDesign in src/types/hero.ts.
LIVE_TYPE = {"neon", "paper"}


# --------------------------------------------------------------------------- copy
def read_headlines():
    """Pull (id, layout, design, lead, accent) for each slide out of heroSlides.ts."""
    src = SLIDES_TS.read_text(encoding="utf-8")
    out = []
    # Each slide is a top-level `  {` entry of the array (it may open with a comment).
    for m in re.finditer(r'id:\s*"([^"]+)"(.*?)(?=\n  \{\n|\n\];)', src, re.S):
        sid, body = m.group(1), m.group(2)
        layout = re.search(r'layout:\s*"([^"]+)"', body).group(1)
        design = re.search(r'design:\s*"([^"]+)"', body)
        lines = re.findall(r'\{\s*text:\s*"([^"]+)",\s*tone:\s*"(light|accent)"', body)
        lead = " ".join(t for t, tone in lines if tone == "light")
        accent = " ".join(t for t, tone in lines if tone == "accent")
        out.append((sid, layout, design.group(1) if design else "brush", lead.upper(), accent.upper()))
    return out


# --------------------------------------------------------------------------- noise
def noise(rng, shape, sy, sx):
    """Smooth value noise, standardised to ~N(0, 1). sy/sx = feature size (px)."""
    h, w = shape
    gh, gw = int(math.ceil(h / sy)) + 3, int(math.ceil(w / sx)) + 3
    grid = rng.random((gh, gw)).astype(np.float32)
    up = Image.fromarray(grid, "F").resize((max(1, int(gw * sx)), max(1, int(gh * sy))), Image.BICUBIC)
    a = np.asarray(up, np.float32)[int(sy):int(sy) + h, int(sx):int(sx) + w]
    a = np.pad(a, ((0, max(0, h - a.shape[0])), (0, max(0, w - a.shape[1]))), mode="edge")
    return (a - a.mean()) / (a.std() + 1e-6)


def displace(mask, rng, amp, scale):
    """Roughen edges by a small smooth displacement."""
    h, w = mask.shape
    dx = noise(rng, mask.shape, scale, scale * 4) * amp
    dy = noise(rng, mask.shape, scale * 4, scale) * amp
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return ndi.map_coordinates(mask.astype(np.float32), [yy + dy, xx + dx], order=1) > 0.5


# --------------------------------------------------------------------------- glyphs
def render_line(text, font_path, cap, rng, jitter, tracking, word_gap):
    """Upright text mask (float 0..1) at supersampled scale; returns mask + baseline-left anchor."""
    probe = ImageFont.truetype(str(font_path), 1000)
    cap_ratio = -probe.getbbox("H", anchor="ls")[1] / 1000
    base_size = cap / cap_ratio
    fonts = {}

    def font(scale):
        key = round(base_size * scale)
        if key not in fonts:
            fonts[key] = ImageFont.truetype(str(font_path), key)
        return fonts[key]

    pad = int(cap * 0.9)
    est = int(sum(font(1).getlength(c) for c in text) + len(text) * cap * (tracking + 0.1) + 2 * pad)
    height = int(cap * 1.6 + 2 * pad)
    canvas = np.zeros((height, est), np.float32)
    base_y = pad + int(cap * 1.15)
    x = float(pad)
    for ch in text:
        if ch == " ":
            x += max(font(1).getlength(" "), word_gap * cap)
            continue
        s = 1 + rng.uniform(-jitter[0], jitter[0])
        f = font(s)
        adv = f.getlength(ch)
        gw, gh = int(adv + cap), int(cap * 2.4)
        gx, gy = int(cap * 0.5), int(cap * 1.7)
        g = Image.new("L", (gw, gh), 0)
        ImageDraw.Draw(g).text((gx, gy), ch, font=f, fill=255, anchor="ls")
        g = g.rotate(rng.uniform(-jitter[1], jitter[1]), resample=Image.BICUBIC, center=(gx + adv / 2, gy - cap / 2))
        dy = int(rng.uniform(-jitter[2], jitter[2]) * cap)
        ox, oy = int(x) - gx, base_y - gy + dy
        a = np.asarray(g, np.float32) / 255
        y0, x0 = max(oy, 0), max(ox, 0)
        y1, x1 = min(oy + gh, height), min(ox + gw, canvas.shape[1])
        canvas[y0:y1, x0:x1] = np.maximum(canvas[y0:y1, x0:x1], a[y0 - oy:y1 - oy, x0 - ox:x1 - ox])
        x += adv + tracking * cap
    right = int(x - tracking * cap)
    canvas = canvas[:, : right + pad]
    return canvas, (pad, base_y), right


# --------------------------------------------------------------------------- brush helpers
def run_lengths(M, axis):
    """Length of the run (along axis) that each True pixel belongs to."""
    A = M if axis == 1 else M.T
    n = A.shape[1]
    idx = np.arange(n)
    last_false = np.maximum.accumulate(np.where(~A, idx, -1), axis=1)
    next_false = np.minimum.accumulate(np.where(~A, idx, n)[:, ::-1], axis=1)[:, ::-1]
    r = np.where(A, next_false - last_false - 1, 0)
    return r if axis == 1 else r.T


def grow_from_ends(M, D, before, after):
    """Bristles: extend strokes of direction-mask D outward along rows, by a
    per-end length sampled at the stroke's end pixel."""
    H, W = M.shape
    idx = np.arange(W)
    rows = np.arange(H)[:, None]
    nxt = np.minimum.accumulate(np.where(M, idx, W)[:, ::-1], axis=1)[:, ::-1]
    prv = np.maximum.accumulate(np.where(M, idx, -1), axis=1)
    out = np.zeros_like(M)
    end = np.clip(nxt, 0, W - 1)
    out |= ~M & (nxt < W) & D[rows, end] & ((end - idx) <= before[rows, end])
    end = np.clip(prv, 0, W - 1)
    out |= ~M & (prv >= 0) & D[rows, end] & ((idx - end) <= after[rows, end])
    return out


def cut_from_ends(M, D, before, after):
    """Dry gaps: hollow thin lines into strokes of direction-mask D from their ends."""
    H, W = M.shape
    idx = np.arange(W)
    rows = np.arange(H)[:, None]
    last_bg = np.maximum.accumulate(np.where(~M, idx, -1), axis=1)
    next_bg = np.minimum.accumulate(np.where(~M, idx, W)[:, ::-1], axis=1)[:, ::-1]
    start = np.clip(last_bg + 1, 0, W - 1)
    stop = np.clip(next_bg - 1, 0, W - 1)
    cut = M & D & ((idx - last_bg) <= before[rows, start])
    cut |= M & D & ((next_bg - idx) <= after[rows, stop])
    return cut


def bristle_lengths(rng, shape, cap, axis, max_len, density, tooth=0.05):
    """Per-end spike lengths: sparse 'teeth' that split into finer bristles."""
    if axis == 1:   # horizontal spikes: vary quickly across rows, slowly along them
        sy, sx = tooth * cap, 1.4 * cap
    else:
        sy, sx = 1.4 * cap, tooth * cap
    coarse = noise(rng, shape, sy, sx)
    fine = noise(rng, shape, sy * 0.45, sx) if axis == 1 else noise(rng, shape, sy, sx * 0.45)
    env = np.clip((coarse - density) / 1.4, 0, 1) ** 1.3
    split = np.clip(0.5 + 0.4 * fine, 0, 1)
    return (max_len * cap * env * split).astype(np.float32)


def gap_lengths(rng, shape, cap, axis, max_len, density):
    if axis == 1:
        sel = noise(rng, shape, 0.007 * cap, 1.0 * cap)
    else:
        sel = noise(rng, shape, 1.0 * cap, 0.007 * cap)
    amt = noise(rng, shape, 0.3 * cap, 0.3 * cap)
    return np.where(sel > density, max_len * cap * np.clip(0.4 + 0.3 * amt, 0.1, 1), 0).astype(np.float32)


def drybrush(mask, cap, rng, extra=None):
    M = displace(mask > 0.5, rng, amp=0.003 * cap, scale=0.03 * cap)
    if extra is not None:
        M |= extra > 0.5                       # swoosh stays straight
    long_run = 0.42 * cap
    Hs = M & (run_lengths(M, 1) >= long_run)   # horizontal strokes (arms, bars, swoosh)
    Vs = M & (run_lengths(M, 0) >= long_run)   # vertical strokes (stems)
    shape = M.shape

    # Bristles grow out of stroke ends along the stroke direction.
    add = grow_from_ends(M, Hs,
                         bristle_lengths(rng, shape, cap, 1, 0.30, 0.7),    # entry (left)
                         bristle_lengths(rng, shape, cap, 1, 0.24, 0.85))   # exit (right)
    add |= grow_from_ends(M.T, Vs.T,
                          bristle_lengths(rng, shape[::-1], cap, 1, 0.12, 1.1),   # top
                          bristle_lengths(rng, shape[::-1], cap, 1, 0.26, 0.6)).T  # bottom (exit)
    body = M | add

    # Dry gaps running in from the stroke ends.
    cut = cut_from_ends(body, Hs | (add & ~Vs),
                        gap_lengths(rng, shape, cap, 1, 0.2, 1.4),
                        gap_lengths(rng, shape, cap, 1, 0.16, 1.45))
    cut |= cut_from_ends(body.T, Vs.T,
                         gap_lengths(rng, shape[::-1], cap, 1, 0.08, 1.4),
                         gap_lengths(rng, shape[::-1], cap, 1, 0.22, 1.2)).T

    # Edges split into separate bristle lines parallel to the stroke.
    near_edge = ndi.distance_transform_edt(body) < 0.045 * cap
    streak_v = noise(rng, shape, 0.6 * cap, 0.007 * cap)
    streak_h = noise(rng, shape, 0.007 * cap, 0.6 * cap)
    only_v, only_h = Vs & ~Hs, Hs & ~Vs
    cut |= near_edge & only_v & (streak_v > 1.55)
    cut |= near_edge & only_h & (streak_h > 1.55)

    specks = (noise(rng, shape, 0.009 * cap, 0.009 * cap) > 2.5) & (noise(rng, shape, 0.2 * cap, 0.2 * cap) > 0)
    alpha = body & ~cut & ~specks
    # Streaky paint texture along the stroke direction.
    tone = (1
            - 0.13 * np.clip(streak_v - 0.5, 0, 1.5) * only_v
            - 0.13 * np.clip(streak_h - 0.5, 0, 1.5) * only_h
            - 0.16 * (noise(rng, shape, 0.01 * cap, 0.01 * cap) > 1.8))
    return alpha.astype(np.float32), tone.astype(np.float32)


def worn(mask, cap, rng):
    M = ndi.binary_dilation(mask > 0.5, iterations=max(1, int(0.011 * cap)))   # a touch bolder
    M = displace(M, rng, amp=0.0012 * cap, scale=0.03 * cap)
    dist = ndi.distance_transform_edt(M)
    edge = np.clip(1 - dist / (0.07 * cap), 0, 1)
    blot = np.clip(noise(rng, M.shape, 0.16 * cap, 0.16 * cap) - 0.2, 0, 2)
    fine = noise(rng, M.shape, 0.011 * cap, 0.011 * cap)
    big = noise(rng, M.shape, 0.03 * cap, 0.03 * cap)
    holes = (fine > (2.6 - 0.5 * edge - 1.1 * blot)) | (big > (2.75 - 0.7 * edge - 0.5 * blot))
    sc = Image.new("L", (M.shape[1], M.shape[0]), 0)
    d = ImageDraw.Draw(sc)
    ys, xs = np.nonzero(M)
    for _ in range(max(3, len(ys) // int((1.5 * cap) ** 2))):
        i = rng.integers(len(ys))
        ang = math.radians(rng.uniform(-35, 35) + (90 if rng.random() < 0.25 else 0))
        ln = rng.uniform(0.05, 0.18) * cap
        x0, y0 = xs[i], ys[i]
        d.line([(x0, y0), (x0 + math.cos(ang) * ln, y0 + math.sin(ang) * ln)], fill=255,
               width=max(1, int(rng.uniform(0.004, 0.008) * cap)))
    alpha = M & ~holes & ~(np.asarray(sc) > 127)
    tone = 0.95 + 0.05 / (1 + np.exp(-1.5 * noise(rng, M.shape, 0.07 * cap, 0.07 * cap)))
    return alpha.astype(np.float32), tone.astype(np.float32)


# --------------------------------------------------------------------------- geometry
def transform(layers, anchor, shear_deg, rot_deg):
    """Shear (italic) about the baseline, then rotate (rising to the right)."""
    h, w = layers[0].shape
    t = math.tan(math.radians(shear_deg))
    r = math.radians(rot_deg)
    sh = np.array([[1, -t], [0, 1]])
    ro = np.array([[math.cos(r), math.sin(r)], [-math.sin(r), math.cos(r)]])
    F = ro @ sh
    o = np.array(anchor, float)
    corners = np.array([[0, 0], [w, 0], [0, h], [w, h]], float) - o
    tc = corners @ F.T
    mn, mx = tc.min(0), tc.max(0)
    size = (int(math.ceil(mx[0] - mn[0])) + 2, int(math.ceil(mx[1] - mn[1])) + 2)
    Fi = np.linalg.inv(F)
    # out p' -> in p = Fi (p' + mn) + o
    a, b, c = Fi[0, 0], Fi[0, 1], Fi[0, 0] * mn[0] + Fi[0, 1] * mn[1] + o[0]
    d_, e, f = Fi[1, 0], Fi[1, 1], Fi[1, 0] * mn[0] + Fi[1, 1] * mn[1] + o[1]
    out = [np.asarray(Image.fromarray(L, "F").transform(size, Image.AFFINE, (a, b, c, d_, e, f), resample=Image.BILINEAR), np.float32)
           for L in layers]
    return out, (-mn[0], -mn[1])   # new anchor position


def swoosh(mask, x0, x1, base_y, cap):
    """Tapered brush stroke under the accent line (bristles are added by drybrush)."""
    img = Image.fromarray((mask * 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    t = np.linspace(0, 1, 240)
    xs = x0 + (x1 - x0) * t
    ys = base_y + cap * (0.13 - 0.07 * t)
    th = cap * 0.1 * np.minimum(t / 0.14, 1) ** 0.7 * (1 - 0.88 * t) + 1
    top = list(zip(xs, ys - th / 2))
    bot = list(zip(xs[::-1], (ys + th / 2)[::-1]))
    d.polygon(top + bot, fill=255)
    return np.asarray(img, np.float32) / 255


# --------------------------------------------------------------------------- compose
def render(sid, layout, lead, accent, preview_dir=None):
    rng = np.random.default_rng(zlib.crc32(sid.encode()))
    lc = LEAD_CAP * S

    lead_mask, lead_anchor, lead_right = render_line(lead, FONT_LEAD, lc, rng, (0.03, 1.2, 0.02), 0.035, 0.3)
    lead_w = (lead_right - lead_anchor[0]) / lc

    probe = ImageFont.truetype(str(FONT_ACCENT), 1000)
    cap_ratio = -probe.getbbox("H", anchor="ls")[1] / 1000
    accent_w = (probe.getlength(accent) / cap_ratio) / 1000      # width per unit cap
    ac = lc * max(1.05, min(ACCENT_CAP_MAX, 1.3 * lead_w / accent_w))
    acc_mask, acc_anchor, acc_right = render_line(accent, FONT_ACCENT, ac, rng, (0.05, 2.5, 0.03), 0.04, 0.3)
    tw = acc_right - acc_anchor[0]
    acc_swoosh = swoosh(np.zeros_like(acc_mask), acc_anchor[0] + 0.24 * tw, acc_right + 0.05 * tw, acc_anchor[1], ac)

    la, lt = worn(lead_mask, lc, rng)
    aa, at = drybrush(acc_mask, ac, rng, extra=acc_swoosh)
    # Same visual rise as "HERO" regardless of line length.
    lead_rot = min(2.0, math.degrees(math.atan(0.07 * lc / (lead_right - lead_anchor[0]))))
    acc_rot = max(1.5, min(5.0, math.degrees(math.atan(0.22 * ac / (acc_right - acc_anchor[0])))))
    (la, lt), lead_anchor = transform([la, lt], lead_anchor, 13, lead_rot)
    (aa, at), acc_anchor = transform([aa, at], acc_anchor, 17, acc_rot)

    # Place: accent baseline sits one accent-cap (+ small gap) below the lead baseline.
    center = layout == "centered"
    lead_pos = np.array([0.0, 0.0])
    acc_off = np.array([0.08 * lc, 0.035 * lc + ac])
    if center:
        lead_cx = (np.nonzero(la.max(0) > 0.5)[0][[0, -1]].mean()) - lead_anchor[0]
        acc_cx = (np.nonzero(aa.max(0) > 0.5)[0][[0, -1]].mean()) - acc_anchor[0]
        acc_off[0] = lead_cx - acc_cx
    tl_lead = lead_pos - np.array(lead_anchor)
    tl_acc = lead_pos + acc_off - np.array(acc_anchor)
    # Nudge the accent down until it only kisses the lead line (bristles may overlap a little).
    lead_solid = la > 0.5
    acc_solid = aa > 0.5
    allowed = 0.004 * acc_solid.sum()
    for _ in range(80):
        dx = int(round(tl_acc[0] - tl_lead[0]))
        dy = int(round(tl_acc[1] - tl_lead[1]))
        ys0, ys1 = max(dy, 0), min(dy + aa.shape[0], la.shape[0])
        xs0, xs1 = max(dx, 0), min(dx + aa.shape[1], la.shape[1])
        if ys1 <= ys0 or xs1 <= xs0:
            break
        hit = (lead_solid[ys0:ys1, xs0:xs1] & acc_solid[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]).sum()
        if hit <= allowed:
            break
        tl_acc[1] += 0.01 * lc
    x0 = math.floor(min(tl_lead[0], tl_acc[0]))
    y0 = math.floor(min(tl_lead[1], tl_acc[1]))
    x1 = math.ceil(max(tl_lead[0] + la.shape[1], tl_acc[0] + aa.shape[1]))
    y1 = math.ceil(max(tl_lead[1] + la.shape[0], tl_acc[1] + aa.shape[0]))
    Wc, Hc = x1 - x0, y1 - y0

    def place(layer, tl):
        canvas = np.zeros((Hc, Wc), np.float32)
        ox, oy = int(round(tl[0] - x0)), int(round(tl[1] - y0))
        canvas[oy:oy + layer.shape[0], ox:ox + layer.shape[1]] = layer
        return canvas

    L_a, L_t, A_a, A_t = place(la, tl_lead), place(lt, tl_lead), place(aa, tl_acc), place(at, tl_acc)

    # Crop to content (shared box) with a margin, and make dimensions divisible by S.
    content = (L_a > 0.02) | (A_a > 0.02)
    ys, xs = np.nonzero(content)
    m = int(0.06 * lc)
    cy0, cy1 = max(ys.min() - m, 0), min(ys.max() + m, Hc)
    cx0, cx1 = max(xs.min() - m, 0), min(xs.max() + m, Wc)
    cy1 = cy0 + (cy1 - cy0) // S * S
    cx1 = cx0 + (cx1 - cx0) // S * S
    crop = lambda a: a[cy0:cy1, cx0:cx1]
    out_w, out_h = int(cx1 - cx0) // S, int(cy1 - cy0) // S

    def to_png(alpha, tone, color, path):
        a = np.asarray(Image.fromarray(crop(alpha), "F").resize((out_w, out_h), Image.LANCZOS), np.float32)
        t = np.asarray(Image.fromarray(crop(tone), "F").resize((out_w, out_h), Image.BILINEAR), np.float32)
        a = np.clip(a, 0, 1)
        rgb = np.clip(color[None, None, :] * np.clip(t, 0.5, 1)[..., None], 0, 255)
        Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), "RGBA").save(path, optimize=True)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    lead_path, acc_path = OUT_DIR / f"{sid}-lead.png", OUT_DIR / f"{sid}-accent.png"
    to_png(L_a, L_t, WHITE, lead_path)
    to_png(A_a, A_t, RED, acc_path)

    if preview_dir:
        bg = Image.new("RGBA", (out_w, out_h), (8, 9, 11, 255))
        bg.alpha_composite(Image.open(lead_path))
        bg.alpha_composite(Image.open(acc_path))
        bg.convert("RGB").save(Path(preview_dir) / f"{sid}.png")

    print(f"{sid}: {out_w}x{out_h}  lead '{lead}'  accent '{accent}' (accent cap {ac / lc:.2f}x)")
    return {
        "width": out_w,
        "height": out_h,
        "layers": [
            {"src": f"/images/headlines/{sid}-lead.png", "reveal": "rise"},
            {"src": f"/images/headlines/{sid}-accent.png", "reveal": "paint"},
        ],
        "status": "generated",
        "text": f"{lead} {accent}",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--preview")
    args = ap.parse_args()
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    slides = [h for h in read_headlines() if h[2] not in LIVE_TYPE]
    # Drop artwork for slides that are gone or now use live type.
    manifest = {k: v for k, v in manifest.items() if k in {h[0] for h in slides}}
    for sid, layout, _design, lead, accent in slides:
        if args.ids and sid not in args.ids:
            continue
        manifest[sid] = render(sid, layout, lead, accent, args.preview)
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()

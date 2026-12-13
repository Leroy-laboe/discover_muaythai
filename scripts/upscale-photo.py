"""Enlarge a small client photo with AI super-resolution (Real-ESRGAN).

Some client photos are only 720px wide. On desktop the hero blows them up to
about 2x, and they look soft. Real-ESRGAN rebuilds the edges and fine texture
at 4x and works only on pixels: the people, poses and scene are unchanged.
Face restoration (GFPGAN) is NOT used, because it redraws faces. The result is
mixed with a plain enlargement of the original so it still looks like a
photograph, not a painting.

Setup (once, outside the project; CPU is fine, about 5 minutes per photo):
    python -m venv sr-venv
    sr-venv/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
    sr-venv/Scripts/python -m pip install pillow numpy
    # official weights, from github.com/xinntao/Real-ESRGAN/releases:
    #   v0.1.0/RealESRGAN_x4plus.pth
    #   (sha256 4fa0d38905f75ac06eb49a7951b426670021be3018265fd191d2125df9d682f1)

usage:
    sr-venv/Scripts/python scripts/upscale-photo.py WEIGHTS SRC OUT [--width 2160] [--blend 0.25]

Then run scripts/prepare-photos.py to copy the result into public/images.
"""
import argparse
import math
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image, ImageFilter, ImageOps
from torch import nn


# --- RRDBNet: the Real-ESRGAN x4plus network (as in BasicSR) ----------------
class ResidualDenseBlock(nn.Module):
    def __init__(self, nf=64, gc=32):
        super().__init__()
        self.conv1 = nn.Conv2d(nf, gc, 3, 1, 1)
        self.conv2 = nn.Conv2d(nf + gc, gc, 3, 1, 1)
        self.conv3 = nn.Conv2d(nf + 2 * gc, gc, 3, 1, 1)
        self.conv4 = nn.Conv2d(nf + 3 * gc, gc, 3, 1, 1)
        self.conv5 = nn.Conv2d(nf + 4 * gc, nf, 3, 1, 1)
        self.lrelu = nn.LeakyReLU(0.2, inplace=True)

    def forward(self, x):
        x1 = self.lrelu(self.conv1(x))
        x2 = self.lrelu(self.conv2(torch.cat((x, x1), 1)))
        x3 = self.lrelu(self.conv3(torch.cat((x, x1, x2), 1)))
        x4 = self.lrelu(self.conv4(torch.cat((x, x1, x2, x3), 1)))
        x5 = self.conv5(torch.cat((x, x1, x2, x3, x4), 1))
        return x5 * 0.2 + x


class RRDB(nn.Module):
    def __init__(self, nf, gc=32):
        super().__init__()
        self.rdb1 = ResidualDenseBlock(nf, gc)
        self.rdb2 = ResidualDenseBlock(nf, gc)
        self.rdb3 = ResidualDenseBlock(nf, gc)

    def forward(self, x):
        return self.rdb3(self.rdb2(self.rdb1(x))) * 0.2 + x


class RRDBNet(nn.Module):
    def __init__(self, nf=64, nb=23, gc=32):
        super().__init__()
        self.conv_first = nn.Conv2d(3, nf, 3, 1, 1)
        self.body = nn.Sequential(*[RRDB(nf, gc) for _ in range(nb)])
        self.conv_body = nn.Conv2d(nf, nf, 3, 1, 1)
        self.conv_up1 = nn.Conv2d(nf, nf, 3, 1, 1)
        self.conv_up2 = nn.Conv2d(nf, nf, 3, 1, 1)
        self.conv_hr = nn.Conv2d(nf, nf, 3, 1, 1)
        self.conv_last = nn.Conv2d(nf, 3, 3, 1, 1)
        self.lrelu = nn.LeakyReLU(0.2, inplace=True)

    def forward(self, x):
        feat = self.conv_first(x)
        feat = feat + self.conv_body(self.body(feat))
        feat = self.lrelu(self.conv_up1(F.interpolate(feat, scale_factor=2, mode="nearest")))
        feat = self.lrelu(self.conv_up2(F.interpolate(feat, scale_factor=2, mode="nearest")))
        return self.conv_last(self.lrelu(self.conv_hr(feat)))


SCALE = 4
TILE = 192  # input px per tile (keeps CPU memory modest)
PAD = 16  # overlap, so tile seams don't show


@torch.inference_mode()
def upscale(model: nn.Module, img: np.ndarray) -> np.ndarray:
    """img: H×W×3 float32 in 0..1 → (4H)×(4W)×3, processed in overlapping tiles."""
    x = torch.from_numpy(img).permute(2, 0, 1)[None]
    _, _, h, w = x.shape
    out = torch.zeros(1, 3, h * SCALE, w * SCALE)
    rows, cols = math.ceil(h / TILE), math.ceil(w / TILE)
    for r in range(rows):
        for c in range(cols):
            y0, x0 = r * TILE, c * TILE
            y1, x1 = min(y0 + TILE, h), min(x0 + TILE, w)
            py0, px0 = max(y0 - PAD, 0), max(x0 - PAD, 0)
            py1, px1 = min(y1 + PAD, h), min(x1 + PAD, w)
            tile = model(x[:, :, py0:py1, px0:px1])
            oy, ox = (y0 - py0) * SCALE, (x0 - px0) * SCALE
            out[:, :, y0 * SCALE : y1 * SCALE, x0 * SCALE : x1 * SCALE] = tile[
                :, :, oy : oy + (y1 - y0) * SCALE, ox : ox + (x1 - x0) * SCALE
            ]
            print(f"  tile {r * cols + c + 1}/{rows * cols}", flush=True)
    return out[0].clamp(0, 1).permute(1, 2, 0).numpy()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("weights", type=Path, help="RealESRGAN_x4plus.pth")
    ap.add_argument("src", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--width", type=int, default=2160, help="output width (default 2160 = 3x a 720px photo)")
    ap.add_argument("--blend", type=float, default=0.25, help="share of the plain enlargement mixed back in")
    args = ap.parse_args()

    torch.set_num_threads(max(1, torch.get_num_threads()))
    model = RRDBNet()
    state = torch.load(args.weights, map_location="cpu", weights_only=True)
    model.load_state_dict(state.get("params_ema", state.get("params", state)), strict=True)
    model.eval()

    src = ImageOps.exif_transpose(Image.open(args.src)).convert("RGB")
    print(f"{args.src.name}: {src.width}x{src.height} -> x{SCALE}")
    sr = upscale(model, np.asarray(src, dtype=np.float32) / 255)
    sr_img = Image.fromarray((sr * 255 + 0.5).astype(np.uint8))

    size = (args.width, round(args.width * src.height / src.width))
    result = sr_img.resize(size, Image.Resampling.LANCZOS)
    if args.blend > 0:
        plain = src.resize(size, Image.Resampling.LANCZOS).filter(
            ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2)
        )
        result = Image.blend(result, plain, args.blend)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    result.save(args.out, quality=94, subsampling=0, optimize=True)
    print(f"{args.out.name}: {result.width}x{result.height}")


if __name__ == "__main__":
    main()

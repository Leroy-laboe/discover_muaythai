"""
Link-preview pictures for the shop's product pages (/shop/<product>): the
picture WhatsApp, Facebook and the like show for a product's link, as in the
WhatsApp order message.

    python scripts/make-shop-previews.py

From public/images/shop/product-*.webp and public/images/shop/rail/*-front.webp
writes public/images/shop/og/<name>.jpg (product-tee.jpg, rail-hoodie-heather.jpg),
1200x630 JPEG: the size the apps show large, in a format they all read (WebP
previews are not shown everywhere). src/data/shop.ts (previewImage) names them
the same way. Re-run after changing a product photo.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHOP = ROOT / "public/images/shop"
OUT = SHOP / "og"
W, H = 1200, 630
GROUND = (242, 242, 242)  # the product cards' grey (#f2f2f2)
# Scenes rather than cut-outs: these fill the picture.
SCENES = {"product-wraps", "product-bottle", "product-cap"}


def fit(img: Image.Image, height: int) -> Image.Image:
    return img.resize((round(img.width * height / img.height), height), Image.LANCZOS)


def preview(src: Path, name: str) -> None:
    img = Image.open(src).convert("RGBA")
    canvas = Image.new("RGB", (W, H), GROUND)
    if src.stem in SCENES:
        # Cover: fill the width, keep the middle.
        scaled = img.resize((W, round(img.height * W / img.width)), Image.LANCZOS)
        top = max(0, (scaled.height - H) // 2)
        canvas.paste(scaled.crop((0, top, W, top + H)).convert("RGB"))
    else:
        # The whole product, centred, a margin round it (the rail's photos include the hanger).
        piece = fit(img, H - 40)
        if piece.width > W - 80:
            piece = piece.resize((W - 80, round(piece.height * (W - 80) / piece.width)), Image.LANCZOS)
        canvas.paste(piece, ((W - piece.width) // 2, (H - piece.height) // 2), piece)
    OUT.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT / f"{name}.jpg", quality=84, optimize=True, progressive=True)
    print(f"og/{name}.jpg")


if __name__ == "__main__":
    for src in sorted(SHOP.glob("product-*.webp")):
        preview(src, src.stem)
    for src in sorted((SHOP / "rail").glob("*-front.webp")):
        preview(src, "rail-" + src.stem.removesuffix("-front"))

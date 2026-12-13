"""Crops the client's photos for the "Featured Collaborations" cards.

Each card shows its photo at 272×218 mockup px (object-cover), so the photos
are cut to that shape (1.25:1) round the people and saved at about twice the
largest size they are drawn at. On phones the card's photo box is narrower;
the card's `focus` in src/data/partners.ts keeps the people in it there.

    python scripts/prepare-partner-photos.py
"""

from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
# The originals (photos and logos) are kept out of the site in assets/.
SRC = ROOT / "assets" / "photos"
LOGO_SRC = ROOT / "assets" / "logos"
OUT = ROOT / "public" / "images" / "partners"
SIZE = (640, 512)

# card: (photo, crop box as fractions of the photo: left, top, right, bottom)
CARDS = {
    # Portrait, mostly ceiling: the people, from their heads to their feet.
    "maybank": ("MayBank.jpg", (0.10, 0.425, 0.933, 0.925)),
    # The four of them under the INSKEN sign (its name line kept, its letters above it cut off).
    "insken": ("imranharith_DPlOUPDkbb1_1.jpg", (0.0625, 0.25, 1.0, 1.0)),
    # The speaker with his laptop, his audience and the banner (the boxes on the right cut off).
    "petronas": ("lecture.jpeg", (0.0, 0.0, 0.941, 1.0)),
    # The three on stage, under the screen, between the conference banners.
    "aiu": ("ISBCE 2026.jpg", (0.069, 0.386, 0.819, 0.986)),
    # The runners, from the boy on the left to the girl on the right.
    "yasan": ("mobile moy.jpeg", (0.183, 0.10, 0.816, 1.0)),
}


# The partners' logos the client supplied, trimmed to the logo (by its alpha,
# or, on a white page, by what is not white), at about twice the largest size
# they are drawn at. Maybank's and AIU's are emblems without the name.
LOGOS = {
    "maybank": "logo-maybank.png",
    "aiu": "logo-albukhary internationa university.png",
    "insken": "logo_INSKEN.webp",
}
LOGO_HEIGHT = 200


def prepare_logos() -> None:
    for partner, name in LOGOS.items():
        im = Image.open(LOGO_SRC / name).convert("RGBA")
        alpha = im.getchannel("A")
        if alpha.getextrema()[0] < 255:
            box = alpha.point(lambda a: 255 if a > 8 else 0).getbbox()
        else:
            # On a white page: the box round everything that is not (near) white.
            ink = im.convert("L").point(lambda v: 255 if v < 235 else 0)
            box = ink.getbbox()
            im = im.convert("RGB")
        im = im.crop(box)
        im = im.resize((round(im.width * LOGO_HEIGHT / im.height), LOGO_HEIGHT), Image.Resampling.LANCZOS)
        dest = OUT / f"logo-{partner}.webp"
        im.save(dest, quality=92, method=6)
        print(f"{dest.relative_to(ROOT)}  {im.width}x{im.height}  from {name} {box}")


def main() -> None:
    prepare_logos()
    for card, (name, (l, t, r, b)) in CARDS.items():
        im = ImageOps.exif_transpose(Image.open(SRC / name)).convert("RGB")
        w, h = im.size
        box = (round(l * w), round(t * h), round(r * w), round(b * h))
        crop = im.crop(box)
        # Trim to the card's shape round the box's centre, then scale.
        crop = ImageOps.fit(crop, SIZE, Image.Resampling.LANCZOS, centering=(0.5, 0.5))
        dest = OUT / f"card-{card}.webp"
        crop.save(dest, quality=86, method=6)
        print(f"{dest.relative_to(ROOT)}  from {name} {box}")


if __name__ == "__main__":
    main()

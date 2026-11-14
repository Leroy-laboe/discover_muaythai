"""Make web-ready copies of the client's photographs.

Originals live in assets/photos/ (kept, not deployed). Copies go to
public/images/ with web-safe names. Photos are copied byte-for-byte unless an
edit is listed below; the only edit is cropping off a photographer/event
banner. People and scenes are never altered.

usage: python scripts/prepare-photos.py
"""
import shutil
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "photos"
OUT = ROOT / "public" / "images"

# Web files are named after the slide they fill, so a slide's photo can be
# swapped by replacing its file (then update the alt text in heroSlides.ts).
PHOTOS = {
    # original file        -> (web file,                             crop box or None)
    "classroom.jfif":         ("slide-02-beyond-the-ring.jpg",        None),  # JPEG data; .jfif renamed
    "trophy.jpg":             ("slide-03-real-impact.jpg",            (0, 0, 1080, 1195)),  # drop bottom logo banner
    "beach jogging.jpg":      ("slide-04-be-part-of-the-story.jpg",   None),  # the client's choice for slide 04
}
# Not currently used: "team photo.jpg" (kept in assets/photos).

for src_name, (out_name, crop) in PHOTOS.items():
    src, out = SRC / src_name, OUT / out_name
    if crop is None:
        shutil.copyfile(src, out)
    else:
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB").crop(crop)
        im.save(out, quality=95, subsampling=0, optimize=True)
    with Image.open(out) as im:
        print(f"{out_name}: {im.size[0]}x{im.size[1]}")

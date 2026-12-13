"""Make web-ready copies of the client's photographs.

Originals live in assets/photos/ (kept, not deployed). Copies go to
public/images/ with web-safe names. Photos are copied byte-for-byte unless an
edit is listed below or the format changes (PNG -> JPEG); the only edit is
cropping off a photographer/event banner. People and scenes are never altered.
Photos too small for desktop are first enlarged by scripts/upscale-photo.py
(its output is kept in assets/photos/ beside the original).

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
    # The client's chosen chapter-01 background (1672x941, already AI-enhanced
    # by the client: faces differ slightly from the original group photo).
    "Muay Thai Team Training Portrait.png": ("slide-01-birth-of-a-hero.jpg", None),
    # The client's choice for chapter 02 ("Mobile Muay Thai"). The original
    # ("slide 2 picture.jpeg") is only 720x1080, soft when enlarged on desktop:
    # this is it at 2160x3240, from scripts/upscale-photo.py (Real-ESRGAN, no
    # face restoration). A larger original would replace both.
    "slide 2 picture (enhanced).jpg": ("slide-02-mobile-muay-thai.jpg", None),
    # The client's three photos for chapter 03's gallery ("Sports Entrepreneurship").
    # "learning.png" is 1671x941, the design mockup's size (saved as JPEG here).
    # "developing.jpeg" is only 810x1080: this is it at 2430x3240, from
    # scripts/upscale-photo.py, as for chapter 02.
    "learning.png":           ("slide-03-learning.jpg",               None),
    "developing (enhanced).jpg": ("slide-03-developing.jpg",          None),
    "colaboration.jpeg":      ("slide-03-collaborating.jpg",          None),
}
# Chapter 04 is a video: see scripts/prepare-video.py.
# Not currently used (kept in assets/photos): "team photo.jpg", "classroom.jfif"
# (chapter 02 before its redesign), "beach jogging.jpg" (chapter 04 before its
# redesign) and "trophy.jpg" (chapter 03 before its
# redesign, used with its bottom logo banner cropped off: box 0, 0, 1080, 1195).

for src_name, (out_name, crop) in PHOTOS.items():
    src, out = SRC / src_name, OUT / out_name
    if crop is None and src.suffix.lower() in (".jpg", ".jpeg", ".jfif"):
        shutil.copyfile(src, out)
    else:
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        if crop:
            im = im.crop(crop)
        im.save(out, quality=95, subsampling=0, optimize=True)
    with Image.open(out) as im:
        print(f"{out_name}: {im.size[0]}x{im.size[1]}")

"""The chat's banner photo, from the client's public/images/chat.jpeg.

Cut to the two people training, as in the client's chat mockup, and lit like it:
the photo itself is much darker. The fade to black on its left is drawn live.

usage: python scripts/prepare-chat-banner.py  -> public/images/chatbot/banner.webp
"""
from pathlib import Path

import numpy as np
from PIL import Image

IMAGES = Path(__file__).resolve().parent.parent / "public" / "images"
# Right edge: before the man in the mirror. Top: just above the trainer's hair.
BOX = (0, 96, 1440, 896)

photo = Image.open(IMAGES / "chat.jpeg").convert("RGB").crop(BOX)
light = np.asarray(photo, dtype=np.float32) / 255
luma = (light @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
# Opens the shadows and middle tones; blacks stay black and the windows don't burn out.
lit = np.clip(luma, 1e-4, 1) ** 0.72
lit = lit + 0.10 * (lit - 0.5) * 4 * lit * (1 - lit)
out = light * (lit / np.clip(luma, 1e-4, 1))
grey = (out @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
out = grey + (out - grey) * 1.06
(IMAGES / "chatbot").mkdir(exist_ok=True)
target = IMAGES / "chatbot" / "banner.webp"
Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8)).save(target, quality=90, method=6)
print(target, Image.open(target).size, target.stat().st_size // 1024, "KB")

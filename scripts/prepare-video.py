"""Make the web copies of chapter 04's background video.

The client's original lives in assets/videos/ (kept, not deployed: 12 MB).
Writes, all without sound (the original has no sound track):

  public/videos/slide-04-csr-partnerships.mp4         desktop, 1920x1080
  public/videos/slide-04-csr-partnerships.mobile.mp4  phones and tablets, 1280x720
  public/images/slide-04-csr-partnerships.jpg         the first frame, shown until the video plays

The desktop copy is lightly sharpened: the slide shows it enlarged 1.15x.

usage: python scripts/prepare-video.py          # needs: pip install imageio-ffmpeg
"""
import subprocess
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "videos" / "slide 4.mp4"
VIDEOS = ROOT / "public" / "videos"
IMAGES = ROOT / "public" / "images"
NAME = "slide-04-csr-partnerships"

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
# yuv420p + faststart: plays everywhere, and starts before it has fully loaded.
H264 = ["-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", "-g", "60"]


def ffmpeg(src: Path, out: Path, *args: str) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([FFMPEG, "-v", "error", "-y", "-i", str(src), "-an", *args, str(out)], check=True)
    print(f"{out.relative_to(ROOT)}: {out.stat().st_size / 1e6:.2f} MB")


desktop = VIDEOS / f"{NAME}.mp4"
ffmpeg(SRC, desktop, "-vf", "unsharp=5:5:0.4:5:5:0", *H264, "-crf", "24")
ffmpeg(SRC, VIDEOS / f"{NAME}.mobile.mp4", "-vf", "scale=1280:-2:flags=lanczos", *H264, "-crf", "29")
ffmpeg(desktop, IMAGES / f"{NAME}.jpg", "-frames:v", "1", "-q:v", "2")

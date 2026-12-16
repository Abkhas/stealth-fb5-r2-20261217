"""Convert the four captured PNG frames to size-safe JPEG screenshots."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "screenshots"
PAIRS = [
    ("tmp-play.png", "1-play.jpg"),
    ("tmp-alarm.png", "2-alarm.jpg"),
    ("tmp-result.png", "3-result.jpg"),
    ("tmp-title.png", "4-title.jpg"),
]

for src_name, dst_name in PAIRS:
    src = ROOT / src_name
    dst = ROOT / dst_name
    with Image.open(src) as image:
        image = image.convert("RGB")
        quality = 90
        while True:
            image.save(dst, "JPEG", quality=quality, optimize=True, progressive=True)
            size = dst.stat().st_size
            if size <= 256 * 1024 or quality <= 70:
                break
            quality -= 2
        print(f"{dst.name}: {image.width}x{image.height}, {size} bytes, quality {quality}")

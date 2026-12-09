"""Draw the Orca Patched [P] badge onto the app icons of a patched upstream checkout.

Usage (from inside the upstream checkout): python badge-icons.py

The badge is a gray rounded square in the bottom-right corner with a "P". The letter is drawn from
shapes, not a font, so every machine draws the same pixels. The icons are changed in the working
tree only: the build commit, and so its SHA, stays the same.
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw

ICONS = [
    "resources/icon.png",
    "resources/build/icon.png",
    "resources/build/icon.ico",
    "resources/app-icons/orca-watercolor.png",
    "resources/app-icons/orca-blue.png",
    "src/renderer/src/assets/app-icons/orca-watercolor-preview.webp",
    "src/renderer/src/assets/app-icons/orca-blue-preview.webp",
]

ICO_SIZES = [(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
SCALE = 4  # Draw large, then downsample for smooth edges.

RING = (20, 20, 20, 255)
FILL = (190, 190, 190, 255)
INK = (28, 28, 28, 255)


def draw_p(d: ImageDraw.ImageDraw, x0: float, y0: float, size: float) -> None:
    """A bold sans-serif P inside the size x size box at (x0, y0)."""
    stem = size * 0.13
    left = x0 + size * 0.30
    top = y0 + size * 0.20
    bottom = y0 + size * 0.80
    bowl_right = x0 + size * 0.72
    bowl_bottom = y0 + size * 0.56
    bowl_h = bowl_bottom - top
    d.rectangle([left, top, left + stem, bottom], fill=INK)
    d.rounded_rectangle([left, top, bowl_right, bowl_bottom], bowl_h / 2, fill=INK)
    inner = [left + stem, top + stem, bowl_right - stem, bowl_bottom - stem]
    d.rounded_rectangle(inner, (inner[3] - inner[1]) / 2, fill=FILL)


def badge(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    w, h = im.size
    size = round(w * 0.42)
    margin = round(w * 0.02)
    x1, y1 = w - margin, h - margin
    x0, y0 = x1 - size, y1 - size
    layer = Image.new("RGBA", (w * SCALE, h * SCALE), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    s = SCALE
    r = size * 0.24 * s
    border = max(1, round(size * 0.06)) * s
    d.rounded_rectangle([x0 * s, y0 * s, x1 * s, y1 * s], r, fill=RING)
    d.rounded_rectangle(
        [x0 * s + border, y0 * s + border, x1 * s - border, y1 * s - border],
        max(1, r - border),
        fill=FILL,
    )
    draw_p(d, x0 * s, y0 * s, size * s)
    layer = layer.resize((w, h), Image.LANCZOS)
    return Image.alpha_composite(im, layer)


def main() -> int:
    root = Path.cwd()
    for rel in ICONS:
        path = root / rel
        if not path.is_file():
            print(f"::error::{rel} is missing; the upstream icon layout changed.")
            return 1
        im = Image.open(path)
        if path.suffix == ".ico":
            # Badge the largest frame, then let Pillow downsample it into every size.
            im.size = max(im.info.get("sizes", {im.size}))
            badge(im.convert("RGBA").resize((256, 256), Image.LANCZOS)).save(path, sizes=ICO_SIZES)
        elif path.suffix == ".webp":
            badge(im).save(path, quality=90)
        else:
            badge(im).save(path)
        print(f"Badged {rel}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

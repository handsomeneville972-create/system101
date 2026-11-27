"""Generate the brand icon set and the social share image.

Run from the repository root: python scripts/generate-brand-assets.py

Requires Pillow:  python -m pip install Pillow

The source art is `public/logo.png` (the transparent brand mark). The script
never reads its own PNG outputs, so it is safe to run repeatedly. Brand strings
are read from `src/lib/site.ts` where possible, with literals as a fallback.
"""

from __future__ import annotations

import io
import re
import struct
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SITE_SOURCE = (ROOT / "src" / "lib" / "site.ts").read_text(encoding="utf-8")


def brand_value(pattern: str, fallback: str) -> str:
    match = re.search(pattern, SITE_SOURCE)
    return match.group(1) if match else fallback


NAME = brand_value(r'const NAME = "([^"]+)"', "De`System")
TAGLINE = brand_value(
    r'tagline:\s*"([^"]+)"',
    "For those who aspire. Build something great. Find your people.",
)
DOMAIN = brand_value(r'domain:\s*"([^"]+)"', "system101.network")

BLACK = (0, 0, 0, 255)
WHITE = (255, 255, 255, 255)
GREY = (161, 161, 170, 255)
HAIRLINE = (26, 26, 26, 255)


def rounded_icon(size: int, scale: int = 4) -> Image.Image:
    """A simplified geometric percent mark, drawn large and downsampled."""
    s = size * scale
    canvas = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    radius = int(s * 0.22)
    draw.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=BLACK)

    stroke = s * 50 / 512
    circle_r = s * 74 / 512
    top = (s * 156 / 512, s * 156 / 512)
    bottom = (s * 356 / 512, s * 356 / 512)

    if size <= 16:
        # At 16px the rings and slash merge into a blob. Solid dots keep the
        # mark readable: two counters and one diagonal.
        dot = s * 42 / 512
        for cx, cy in ((s * 148 / 512, s * 148 / 512), (s * 364 / 512, s * 364 / 512)):
            draw.ellipse([cx - dot, cy - dot, cx + dot, cy + dot], fill=WHITE)
        start = (s * 366 / 512, s * 120 / 512)
        end = (s * 146 / 512, s * 392 / 512)
        slash = s * 44 / 512
        draw.line([start, end], fill=WHITE, width=round(slash))
        for point in (start, end):
            draw.ellipse(
                [
                    point[0] - slash / 2,
                    point[1] - slash / 2,
                    point[0] + slash / 2,
                    point[1] + slash / 2,
                ],
                fill=WHITE,
            )
        return canvas.resize((size, size), Image.LANCZOS)

    for cx, cy in (top, bottom):
        outer = circle_r + stroke / 2
        draw.ellipse(
            [cx - outer, cy - outer, cx + outer, cy + outer],
            outline=WHITE,
            width=round(stroke),
        )

    start = (s * 362 / 512, s * 124 / 512)
    end = (s * 150 / 512, s * 388 / 512)
    draw.line([start, end], fill=WHITE, width=round(stroke))
    for point in (start, end):
        draw.ellipse(
            [
                point[0] - stroke / 2,
                point[1] - stroke / 2,
                point[0] + stroke / 2,
                point[1] + stroke / 2,
            ],
            fill=WHITE,
        )

    return canvas.resize((size, size), Image.LANCZOS)


def ico_bytes(images: list[tuple[int, Image.Image]]) -> bytes:
    """Build a PNG-based ICO container so 16/32/48 each keep their own pixels."""
    blobs: list[tuple[int, bytes]] = []
    for size, image in images:
        buffer = io.BytesIO()
        image.save(buffer, format="PNG", optimize=True)
        blobs.append((size, buffer.getvalue()))

    header = struct.pack("<HHH", 0, 1, len(blobs))
    entries = b""
    payload = b""
    offset = 6 + 16 * len(blobs)

    for size, blob in blobs:
        entries += struct.pack(
            "<BBBBHHII",
            size if size < 256 else 0,
            size if size < 256 else 0,
            0,
            0,
            1,
            32,
            len(blob),
            offset,
        )
        offset += len(blob)
        payload += blob

    return header + entries + payload


def on_black(mark: Image.Image, size: int, content_ratio: float) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), BLACK)
    target = round(size * content_ratio)
    ratio = min(target / mark.width, target / mark.height)
    scaled = mark.resize(
        (max(1, round(mark.width * ratio)), max(1, round(mark.height * ratio))),
        Image.LANCZOS,
    )
    canvas.alpha_composite(
        scaled,
        ((size - scaled.width) // 2, (size - scaled.height) // 2),
    )
    return canvas


def font(size: int, names: tuple[str, ...]) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    """Pick the first available system font, with a portable fallback."""
    directories = (
        Path("C:/Windows/Fonts"),
        Path("/System/Library/Fonts"),
        Path("/Library/Fonts"),
        Path("/usr/share/fonts/truetype/dejavu"),
        Path("/usr/share/fonts/truetype/liberation"),
    )
    for name in names:
        for directory in directories:
            candidate = directory / name
            if candidate.exists():
                return ImageFont.truetype(str(candidate), size)
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def centered(draw: ImageDraw.ImageDraw, text: str, y: int, fnt, fill) -> None:
    width = draw.textbbox((0, 0), text, font=fnt)[2]
    draw.text(((1200 - width) / 2, y), text, font=fnt, fill=fill)


def main() -> None:
    mark = Image.open(PUBLIC / "logo.png").convert("RGBA")

    # Favicons: geometric mark, each size rendered separately.
    favicon_images = [(size, rounded_icon(size)) for size in (16, 32, 48)]
    (PUBLIC / "favicon.ico").write_bytes(ico_bytes(favicon_images))
    for size, image in favicon_images:
        image.save(PUBLIC / f"favicon-{size}.png", optimize=True)

    # App icons: the detailed brand mark on an opaque black field.
    for size in (192, 512):
        on_black(mark, size, 0.9 if size == 512 else 0.92).convert("RGB").save(
            PUBLIC / f"icon-{size}.png", optimize=True
        )

    # Maskable icon: keep the mark inside the 80% safe zone.
    on_black(mark, 512, 0.72).convert("RGB").save(
        PUBLIC / "icon-maskable-512.png", optimize=True
    )

    # Apple touch icon: opaque, no transparency, no rounded corners.
    on_black(mark, 180, 0.84).convert("RGB").save(
        PUBLIC / "apple-touch-icon.png", optimize=True
    )

    # Social share image.
    og = Image.new("RGB", (1200, 630), (0, 0, 0))
    draw = ImageDraw.Draw(og)
    draw.rounded_rectangle([24, 24, 1175, 605], radius=24, outline=HAIRLINE, width=2)

    logo = mark.copy()
    ratio = 190 / logo.width
    logo = logo.resize((190, max(1, round(logo.height * ratio))), Image.LANCZOS)
    og.paste(logo, ((1200 - logo.width) // 2, 86), logo)

    centered(
        draw,
        NAME,
        300,
        font(72, ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf")),
        WHITE,
    )
    centered(
        draw,
        TAGLINE,
        404,
        font(28, ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf")),
        GREY,
    )
    centered(
        draw,
        DOMAIN,
        512,
        font(20, ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf")),
        (113, 113, 122),
    )

    og.save(PUBLIC / "og-image.png", optimize=True)

    print("Wrote favicon.ico, favicon-16/32/48.png, icon-192/512.png,")
    print("icon-maskable-512.png, apple-touch-icon.png, og-image.png")


if __name__ == "__main__":
    main()

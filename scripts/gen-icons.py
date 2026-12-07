"""Derive platform icon files from the original assets/icon.png (never modified).

Usage: python scripts/gen-icons.py
- android-icon-foreground.png: original art scaled into the adaptive-icon safe zone (66%),
  so launcher masks (circle/squircle/round icon) never crop it.
- splash-icon.png, favicon.png: plain resized copies.
Prints the corner colour to use as brand.iconBackground in src/config/brand.ts.
"""
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parent.parent / "assets"
src = Image.open(assets / "icon.png").convert("RGBA")
assert src.width == src.height, "icon.png must be square"

size = 1024
art = src.resize((size, size), Image.LANCZOS)

fg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
inner = round(size * 0.66)
fg.paste(art.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2,) * 2)
fg.save(assets / "android-icon-foreground.png")

art.save(assets / "splash-icon.png")
art.resize((48, 48), Image.LANCZOS).save(assets / "favicon.png")

r, g, b, _ = art.getpixel((4, 4))
print(f"adaptive icon background: #{r:02X}{g:02X}{b:02X}")

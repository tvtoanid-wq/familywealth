"""Sinh icon PWA (nhà + đồng xu) — chạy: python -I scripts/make-icons.py public/icons"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

INDIGO = (79, 70, 229, 255)
WHITE = (255, 255, 255, 255)
GOLD = (251, 191, 36, 255)

def draw(size: int, maskable: bool) -> Image.Image:
    s = size
    img = Image.new("RGBA", (s, s), INDIGO if maskable else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not maskable:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=INDIGO)
    # vùng an toàn maskable: 80% giữa
    pad = s * (0.2 if maskable else 0.16)
    w = s - 2 * pad
    roof_top = pad + w * 0.05
    roof_base = pad + w * 0.45
    d.polygon([(s / 2, roof_top), (pad, roof_base), (s - pad, roof_base)], fill=WHITE)
    d.rectangle([pad + w * 0.14, roof_base - 1, s - pad - w * 0.14, pad + w * 0.95], fill=WHITE)
    r = w * 0.19
    cx, cy = s / 2, pad + w * 0.68
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GOLD)
    r2 = r * 0.62
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=INDIGO, width=max(1, int(s * 0.012)))
    return img

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for size in (192, 512):
    draw(size, False).save(out / f"icon-{size}.png")
    draw(size, True).save(out / f"icon-maskable-{size}.png")
draw(180, True).convert("RGB").save(out / "apple-touch-icon.png")
print("ok")

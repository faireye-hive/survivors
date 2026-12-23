"""Optional contact sheet of the unmodified Blender renders. Requires Pillow."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

p = argparse.ArgumentParser(__doc__)
p.add_argument("render_dir", type=Path)
a = p.parse_args()
# Restrict to a crop and proportional resize of each camera view; there is
# no image retouching or substitution with the concept.
panels = [
    ("front", "Frente", 360),
    ("profile", "Perfil", 280),
    ("back", "Costas", 360),
    ("portrait", "Retrato", 570),
]
gap, margin, header, panel_h, footer = 9, 30, 102, 820, 78
width = 2*margin + sum(w for _, _, w in panels) + gap*(len(panels)-1)
im = Image.new("RGB", (width, header+panel_h+footer), "#e9e1d4")
draw = ImageDraw.Draw(im)
try:
    title = ImageFont.truetype("DejaVuSerif.ttf", 42)
    small = ImageFont.truetype("DejaVuSans.ttf", 18)
except OSError:
    title = ImageFont.load_default(size=42)
    small = ImageFont.load_default(size=18)
draw.text((margin, 13), "ATLAS DO EXPLORADOR", font=small, fill="#6d563e")
draw.text((margin, 38), "Guardião   /   estudo da malha", font=title, fill="#302b23")
x = margin
for key, caption, w in panels:
    with Image.open(a.render_dir / f"guardian-{key}.png") as source:
        img = source.convert("RGB")
        scaled = img.resize((round(img.width*panel_h/img.height), panel_h), Image.Resampling.LANCZOS)
        left = (scaled.width-w)//2
        cropped = scaled.crop((left, 0, left+w, panel_h))
        im.paste(cropped, (x, header))
    draw.text((x+8, header+panel_h+12), caption, font=small, fill="#302b23")
    x += w+gap
draw.text((margin+8, header+panel_h+45), "Modelo jogável exportado para Blender  •  Cycles  •  Vistas reais, sem retoque", font=small, fill="#6d563e")
im.save(a.render_dir / "guardian-turnaround.png")

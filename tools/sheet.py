"""All stills of a folder on one sheet, four in a row: sheet.py FOLDER"""
import pathlib, sys
from PIL import Image
folder = pathlib.Path(sys.argv[1]); files = sorted(folder.glob("*.jpg")); cols = min(4, len(files))
sheet = Image.new("RGB", (cols * 646, -(-len(files) // cols) * 366), "white")
for i, f in enumerate(files):
    sheet.paste(Image.open(f).convert("RGB").resize((640, 360), Image.LANCZOS), (i % cols * 646, i // cols * 366))
sheet.save(folder / "sheet.png")

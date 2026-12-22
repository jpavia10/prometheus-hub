"""Draw pillars/athenaeum/js/painted-sky.mjs over world_athenaeum.webp so the traced constellations and the book can be checked by eye.
    python3 tools/art/ath_sky_check.py OUT.jpg [x0 y0 x1 y1 scale]"""
import json, re, sys, pathlib
from PIL import Image, ImageDraw
root = pathlib.Path(__file__).resolve().parents[2]
src = (root / "pillars/athenaeum/js/painted-sky.mjs").read_text()
figs = json.loads(re.search(r"export const FIGURES = (\[.*?\n\]);", src, re.S).group(1))
book = json.loads(re.search(r"export const BOOK = (\{.*?\});", src, re.S).group(1))
im = Image.open(root / "art/worlds/world_athenaeum.webp").convert("RGB")
x0, y0, x1, y1, sc = (map(float, sys.argv[2:7]) if len(sys.argv) > 6 else (0, 0, 1080, 1100, 1))
im = im.crop((int(x0), int(y0), int(x1), int(y1))); im = im.resize((int(im.width * sc), int(im.height * sc)))
d = ImageDraw.Draw(im); P = lambda p: ((p[0] - x0) * sc, (p[1] - y0) * sc)
cols = [(255, 80, 80), (80, 255, 120), (80, 160, 255), (255, 220, 60), (255, 80, 255), (60, 255, 255)]
for k, f in enumerate(figs):
    c = cols[k % len(cols)]
    for a, b in f["lines"]: d.line([P(f["stars"][a]), P(f["stars"][b])], fill=c, width=1)
    for s in f["stars"]: x, y = P(s); d.ellipse([x - 3, y - 3, x + 3, y + 3], outline=c)
    x, y = P(f["stars"][0]); d.text((x + 5, y - 12), f["id"], fill=c)
for k in ("leftTop", "leftBottom", "rightTop", "rightBottom"): d.line([P(p) for p in book[k]], fill=(255, 0, 0), width=1)
im.save(sys.argv[1], quality=88)

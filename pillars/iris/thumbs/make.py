"""Shelf pictures for the pairs: left half one version, right half the other. From the repo root: python3 pillars/iris/thumbs/make.py"""
import json, os, subprocess
import numpy as np
from PIL import Image, ImageFilter, ImageOps, ImageChops, ImageEnhance
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
L = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require(process.argv[1]).PAIRS))", R + "/pillars/iris/pairs.js"])); tot = 0
def side(s, p, W, H):
    im = Image.open(f"{R}/{s[1]}").convert("RGB"); w, h = im.size; k = min(w / W, h / H); v = {'artemis': .62, 'icarus': .33, 'daedalus': .52, 'hearth': .36}.get(s[1].split('_')[-1][:-5], .5); u = p.get("at", .5); x = min(max(0, u * w - W * k / 2), w - W * k); y = min(max(0, v * h - H * k / 2), h - H * k); t = s[2] if len(s) > 2 else ""
    if t == "mirror": im = ImageOps.mirror(im)
    if t == "lamps": q = np.asarray(im).astype(float) / 255; step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); m = step(.34, .62, q.max(2)) * step(1.15, 1.6, q[..., 0] / (q[..., 2] + .02)); im = Image.fromarray((q * (.06 + .94 * m[..., None]) * 255).astype(np.uint8))
    o = im.crop((int(x), int(y), int(x + W * k), int(y + H * k))).resize((W, H), Image.LANCZOS)
    return ImageOps.grayscale(o).convert("RGB") if t == "value" else o.filter(ImageFilter.GaussianBlur(9)) if t == "squint" else o
for p in L:
    W, H = (236, 354) if p["size"][1] > p["size"][0] else (456, 256); a, b = side(p["a"], p, W, H), side(p["b"], p, W, H); a.paste(b.crop((W // 2, 0, W, H)), (W // 2, 0)); a.paste((246, 232, 205), (W // 2 - 1, 0, W // 2 + 1, H)); f = f"{R}/pillars/iris/thumbs/{p['id']}.webp"; a.save(f, quality=62, method=6); tot += os.path.getsize(f)
print(len(L), tot // 1024, "KB")

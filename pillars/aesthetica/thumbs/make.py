"""Small pictures for the gallery's shelves, cut from the hub's own paintings. From the repo root: python3 pillars/aesthetica/thumbs/make.py"""
import json, os, subprocess
from PIL import Image, ImageFilter
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
S = json.loads(subprocess.check_output(["node", "-e", "const A=require(process.argv[1]);console.log(JSON.stringify({w:A.ids.map(A.work),r:A.ROOMS}))", R + "/pillars/aesthetica/shows.js"]))
shape = {w: r["shape"] for r in S["r"] for w in r["works"]}
AT = {"bluedoor": (.505, .5), "supper": (.74, .5), "gate": (.68, .5), "chess": (.55, .5), "harbour": (.55, .42), "aegis": (.5, .5), "hearth": (.5, .42), "icarus": (.5, .42), "garage": (.5, .45), "presence": (.5, .5), "titan": (.5, .42), "kairos": (.5, .45), "observatory": (.5, .45), "piano": (.5, .42), "midas": (.5, .45)}
tot = 0
for w in S["w"]:
    im = Image.open(f"{R}/{w['file']}").convert("RGB"); W, H = im.size; bw, bh = (456, 256) if shape.get(w["id"], "book") == "wide" else (236, 354); k = min(W / bw, H / bh); cw, ch = bw * k, bh * k; u, v = AT.get(w["id"], (.5, .5)); x = min(max(0, u * W - cw / 2), W - cw); y = min(max(0, v * H - ch / 2), H - ch)
    o = im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((bw, bh), Image.LANCZOS); p = f"{R}/pillars/aesthetica/thumbs/{w['id']}.webp"; o.save(p, quality=60, method=6); tot += os.path.getsize(p)
print(len(S["w"]), "thumbs", tot // 1024, "KB")

"""Photograph every good once, from the game's own models, into art/goods.webp (eight to a row, 96 px each), and write js/goodsheet.js, which says what is where.
   python3 -m http.server 8390 --bind 127.0.0.1   (at the root of the repository, in another window)
   python3 tools/fort/goods_sheet.py [port]
Run it again when a good is added or its drawing changes; proofs/unit/mythos-fort-kilns.test.mjs says when one is missing."""
import base64, io, json, pathlib, sys
from PIL import Image
from playwright.sync_api import sync_playwright
P = sys.argv[1] if len(sys.argv) > 1 else "8390"; F = pathlib.Path(__file__).resolve().parents[2] / "pillars/mythos/fort"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--ignore-gpu-blocklist"])
    q = b.new_context(service_workers="block", viewport={"width": 384, "height": 832}).new_page(); q.goto(f"http://127.0.0.1:{P}/pillars/mythos/fort/?keep=1&hour=14"); q.wait_for_function("window.__fortReady===true", timeout=90000)
    names, shots = q.evaluate("""async () => { const G = await import("./js/goods.js"), A = __fort.C.faces; for (let i = 0; i < 3; i++) __fort.draw(__fort.S.time + .1); A.good("stone"); A.sheet = null; A.made.clear(); A.ready = true; return [G.USE, G.USE.map((g) => A.good(g).toDataURL("image/png"))]; }"""); b.close()
S = Image.new("RGBA", (96 * 8, 96 * ((len(names) + 7) // 8)))
for i, s in enumerate(shots): S.paste(Image.open(io.BytesIO(base64.b64decode(s.split(",")[1]))).convert("RGBA"), (96 * (i % 8), 96 * (i // 8)))
S.save(F / "art/goods.webp", quality=88, method=6); (F / "js/goodsheet.js").write_text("/* Written by tools/fort/goods_sheet.py: which good is where on art/goods.webp, eight to a row, 96 px each */\nexport const SHEET = " + json.dumps(names) + ";\n"); print(len(names), "goods", (F / "art/goods.webp").stat().st_size, "bytes")

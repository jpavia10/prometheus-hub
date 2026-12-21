"""Blank compositor tiles during Step inside and the way back (Claude, 21 Dec 2026).

Joseph's S24 recording showed flat dark and brown rectangles for a few frames going into the Athenaeum and a dark
screen coming out: tiles the phone's GPU had not drawn yet. This reproduces that on a runner by slowing the
browser's own tile drawing (--slow-down-raster-scale-factor), at 384 x 832 and DPR 3, and records every frame the
compositor shows. A frame's score is the share of 12 x 12 px cells that are a single flat colour (painted art never
is); the journey's worst frame is reported for each direction.

  python3 tools/review/blank_tile_probe.py --root . --out out/tiles
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse, base64, io, json, threading
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat

ROOMS = ["observatory", "athenaeum", "mythos", "hearth", "odyssey", "dionysia", "piano"]
ANDROID = ("Mozilla/5.0 (Linux; Android 15; SM-S928U) AppleWebKit/537.36 (KHTML, like Gecko) "
           "Chrome/143.0.0.0 Mobile Safari/537.36")


def flat_share(jpg):
    im = Image.open(io.BytesIO(jpg)).convert("RGB").resize((192, 416))
    flat = total = 0
    for y in range(0, 416 - 6, 6):
        for x in range(0, 192 - 6, 6):
            st = ImageStat.Stat(im.crop((x, y, x + 6, y + 6)))
            total += 1
            if max(st.stddev) < 0.9:
                flat += 1
    return flat / total


def serve(root):
    class H(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(H, directory=str(Path(root).resolve())))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/" % srv.server_port


def run(browser, site, out, room, atlas):
    district = atlas["pillars"][room]["district"]
    ctx = browser.new_context(viewport=dict(width=384, height=832), device_scale_factor=3, is_mobile=True,
                              has_touch=True, user_agent=ANDROID, service_workers="block")
    ctx.route("**/prometheus-media-worlds/**", lambda r: r.fulfill(response=r.fetch(
        url="https://jpavia10.github.io/prometheus-media-worlds/" + r.request.url.split("/prometheus-media-worlds/", 1)[1])))
    p = ctx.new_page()
    p.set_default_timeout(60000)
    p.goto(site + f"?arrival=skip&light=day&place={district}&pillar={room}&entry=1&transitions=astra")
    p.wait_for_selector(f'[data-room="{room}"]')
    p.wait_for_function("k=>window.__ptxPaint&&window.__ptxPaint.hasRoom(k)", arg=room)
    p.wait_for_timeout(5000)
    cdp = ctx.new_cdp_session(p)
    shots = []

    def frame(e):
        shots.append((e["metadata"]["timestamp"], base64.b64decode(e["data"])))
        try: cdp.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
        except Exception: pass
    cdp.on("Page.screencastFrame", frame)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "everyNthFrame": 1})
    result = {}
    for direction, selector in (("in", f'[data-room="{room}"]'), ("out", "#exit")):
        start = len(shots)
        p.click(selector)
        p.wait_for_timeout(3200)
        part = shots[start:]
        scored = [(flat_share(j), t, j) for t, j in part]
        worst = max(scored, default=(0, 0, b""), key=lambda s: s[0])
        d = out / room; d.mkdir(parents=True, exist_ok=True)
        if worst[2]: (d / f"{direction}-worst.jpg").write_bytes(worst[2])
        for i, (score, t, j) in enumerate(scored):
            if score > 0.08: (d / f"{direction}-{i:03d}-{int(score*100):02d}pct.jpg").write_bytes(j)
        result[direction] = dict(frames=len(scored), worst=round(worst[0], 3),
                                 over8pct=sum(1 for s in scored if s[0] > .08))
        if direction == "in":
            p.wait_for_selector("#exit")
            p.wait_for_timeout(5000)
    cdp.send("Page.stopScreencast")
    ctx.close()
    print(room, json.dumps(result), flush=True)
    return dict(room=room, **result)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--root", required=True)
    a.add_argument("--out", required=True)
    a.add_argument("--slow", default="6")
    args = a.parse_args()
    atlas = json.loads((Path(args.root) / "city-atlas/atlas.json").read_text())
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    srv, site = serve(args.root)
    rows = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-gpu-rasterization", "--ignore-gpu-blocklist",
                                           "--slow-down-raster-scale-factor=" + args.slow])
        for room in ROOMS:
            try:
                rows.append(run(browser, site, out, room, atlas))
            except Exception as e:
                print(room, "failed:", str(e)[:300], flush=True)
        browser.close()
    srv.shutdown()
    (out / "report.json").write_text(json.dumps(rows, indent=1))

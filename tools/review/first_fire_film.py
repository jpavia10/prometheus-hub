"""Screenshots and timings for the opt-in First Fire film (?splash=film), phone and desktop.

    python3 tools/review/first_fire_film.py --site . --out /tmp/film [--classic]

Serves the checkout with HTTP range support (as GitHub Pages does), opens index.html?splash=film in Chromium at
384x832 (Joseph's S24 Ultra, touch) and 1440x900, and writes film-<time>-<device>.png at 1, 6, 12 and 18 s of film,
city-<device>.png after the fade, and film-timings.json: time from the page's request to the film's first frame, the
frame intervals while it plays, the chosen source, whether tap-for-sound and Skip work. --classic also shoots the
painted arrival at the same moments for before/after. Local serving means the start time excludes the network.
"""
import argparse, functools, http.server, json, os, re, socketserver, statistics, threading


class Ranged(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def send_head(self):
        rng = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = re.match(r"bytes=(\d*)-(\d*)", rng)
        size = os.path.getsize(path)
        a = int(m.group(1) or 0); b = int(m.group(2) or size - 1); b = min(b, size - 1)
        f = open(path, "rb"); f.seek(a)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
        self.send_header("Content-Length", str(b - a + 1))
        self.end_headers()
        self._left = b - a + 1
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, "_left", None)
        if left is None:
            return super().copyfile(source, outputfile)
        while left > 0:
            chunk = source.read(min(65536, left))
            if not chunk: break
            outputfile.write(chunk); left -= len(chunk)


def serve(root):
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Ranged, directory=root))
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s.server_address[1]


DEVICES = {
    "phone": dict(viewport={"width": 384, "height": 832}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "desktop": dict(viewport={"width": 1440, "height": 900}),
}
MOMENTS = [1, 6, 12, 18]


def stats(frames):
    gaps = [b - a for a, b in zip(frames, frames[1:])]
    if not gaps: return {}
    gaps.sort()
    return {"frames": len(gaps), "median_ms": round(statistics.median(gaps), 1),
            "p95_ms": round(gaps[int(len(gaps) * .95) - 1], 1), "worst_ms": round(gaps[-1], 1),
            "over_50ms": sum(g > 50 for g in gaps)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--classic", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    port = serve(os.path.abspath(a.site))
    from playwright.sync_api import sync_playwright
    report = {}
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=user-gesture-required", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        for dev, opts in DEVICES.items():
            ctx = b.new_context(**opts, reduced_motion="no-preference")
            pg = ctx.new_page(); errors = []
            pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
            pg.on("response", lambda r: errors.append(f"{r.status} {r.url[-80:]}") if r.status >= 400 else None)
            pg.goto(f"http://127.0.0.1:{port}/index.html?splash=film")
            pg.wait_for_selector("#first-fire[data-mode=film][data-phase=playing]", timeout=20000)
            info = pg.evaluate("""() => { const v=document.querySelector('#first-fire video'), t=window.__firstFireFilm;
                return {src:v.currentSrc.split('/').pop(), firstFrame_ms:Math.round(t.firstFrame), dialog_ms:Math.round(t.asked),
                        muted:v.muted, duration:v.duration, w:v.videoWidth, h:v.videoHeight,
                        skipVisible:!!document.querySelector('#first-fire .ff-leave')?.checkVisibility?.()} }""")
            start = pg.evaluate("window.__firstFireFilm.firstFrame")
            for s in MOMENTS:
                pg.wait_for_timeout(max(0, s * 1000 + start - pg.evaluate("performance.now()")))
                pg.screenshot(path=os.path.join(a.out, f"film-{s:02d}s-{dev}.png"))
            # Tap for sound: a tap on the film unmutes it and hides the hint.
            pg.mouse.click(opts["viewport"]["width"] // 2, opts["viewport"]["height"] // 2)
            info["soundAfterTap"] = pg.evaluate("document.querySelector('#first-fire')?.dataset.sound")
            pg.wait_for_selector("#first-fire", state="detached", timeout=30000)
            pg.wait_for_timeout(600)
            pg.screenshot(path=os.path.join(a.out, f"city-{dev}.png"))
            info["playback"] = stats(pg.evaluate("window.__firstFireFilm.frames"))
            info["seenRecorded"] = pg.evaluate("localStorage.getItem('prometheus.atlas.firstFire.v2')") == "1"
            info["errors"] = errors
            report[dev] = info
            if a.classic:
                c2 = b.new_context(**opts, reduced_motion="no-preference"); q = c2.new_page()
                q.goto(f"http://127.0.0.1:{port}/index.html?splash=classic&arrival=play")
                q.wait_for_selector("#first-fire[data-phase=playing]", timeout=20000)
                t0 = q.evaluate("performance.now()")
                for s in (3, 8, 13):
                    q.wait_for_timeout(max(0, s * 1000 + t0 - q.evaluate("performance.now()")))
                    q.screenshot(path=os.path.join(a.out, f"classic-{s:02d}s-{dev}.png"))
                c2.close()
            # Skip ends the film at once on a fresh open.
            c3 = b.new_context(**opts, reduced_motion="no-preference"); r = c3.new_page()
            r.goto(f"http://127.0.0.1:{port}/index.html?splash=film")
            r.wait_for_selector("#first-fire[data-mode=film]", timeout=20000)
            r.click("#first-fire .ff-leave")
            r.wait_for_selector("#first-fire", state="detached", timeout=3000)
            report[dev]["skipWorks"] = True
            # Reduced motion gets the classic still, never the film.
            c4 = b.new_context(**opts, reduced_motion="reduce"); s4 = c4.new_page()
            s4.goto(f"http://127.0.0.1:{port}/index.html?splash=film&arrival=play")
            s4.wait_for_timeout(2500)
            report[dev]["reducedMotionFilm"] = s4.evaluate("!!document.querySelector('#first-fire video')")
            for c in (ctx, c3, c4): c.close()
        b.close()
    json.dump(report, open(os.path.join(a.out, "film-timings.json"), "w"), indent=1)
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()

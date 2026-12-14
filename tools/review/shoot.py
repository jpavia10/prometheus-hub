"""Visual evidence: real browser screenshots of the implemented app, desktop and phone (owner directive 2026-12-12, section 8).

    python3 tools/review/shoot.py --site DIR --out DIR --label NAME [--routes FILE] [--now 2026-12-12T16:30]

Serves DIR (a checkout of this repo) on a local port, opens every route in Chromium at 1440x900 (desktop) and 390x844
(phone, touch), skips the once-a-session intro, waits for the page to settle, and writes one PNG per route and device plus
manifest.json: the label, the commit (git rev-parse in DIR), the time, and per shot its route, size and any page errors.
A route may carry "steps", an interaction test run before its shot, each one of {"click": css}, {"tap": [x, y]} (fractions
of the viewport), {"key": "h"}, with an optional "wait" in ms (and "timeout" for a click on a slow page); a step that fails is logged in the shot's errors.
Screenshots come only from the code in DIR: this tool never draws, mocks or edits a picture (concept art is not evidence).
"""
import argparse, http.server, json, os, socketserver, subprocess, threading, datetime, functools

DEFAULT_ROUTES = [
    {"id": "desk", "path": "index.html#/", "wait": ".realm .rl-pl", "settle": 3500, "title": "The desk (town home)"},
    {"id": "desk-orrery", "path": "index.html?home=reactor#/", "wait": "body", "settle": 3500, "title": "The desk (orrery; ?home=reactor; 'orbit' is the town, Astra caught this)"},
    {"id": "hearth", "path": "pillars/hearth/", "wait": "body", "settle": 2500, "title": "Hephaestus Hearth"},
    {"id": "athenaeum", "path": "pillars/athenaeum/", "wait": "body", "settle": 2500, "title": "Athenaeum"},
    {"id": "foundry", "path": "pillars/foundry/", "wait": "body", "settle": 2500, "title": "Foundry"},
    {"id": "forge", "path": "pillars/forge/", "wait": "body", "settle": 2500, "title": "Forge"},
    {"id": "garage", "path": "pillars/garage/", "wait": "body", "settle": 4000, "title": "Garage"},
    {"id": "odyssey", "path": "pillars/odyssey/", "wait": "body", "settle": 2500, "title": "Odyssey"},
    {"id": "kin", "path": "pillars/kin/", "wait": "body", "settle": 2500, "title": "Kin"},
    {"id": "mythos", "path": "pillars/mythos/", "wait": "body", "settle": 2500, "title": "Mythos"},
]
DEVICES = {"desktop": {"viewport": {"width": 1440, "height": 900}}, "phone": {"viewport": {"width": 390, "height": 844}, "has_touch": True, "is_mobile": True, "device_scale_factor": 2}}
SKIP_INTRO = "try { sessionStorage.setItem('prom.deck.boot','1'); sessionStorage.setItem('prometheus.splash.seen.v1','1'); sessionStorage.setItem('prom.deck.opened','1'); } catch (e) {}"


def serve(root):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
    h.log_message = lambda *a: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, s.server_address[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", required=True); ap.add_argument("--out", required=True); ap.add_argument("--label", required=True)
    ap.add_argument("--routes"); ap.add_argument("--now", default="2026-12-12T16:30")
    ap.add_argument("--first-fire", action="store_true", help="Include the city entrance and its interaction checks")
    a = ap.parse_args()
    routes = json.load(open(a.routes)) if a.routes else DEFAULT_ROUTES
    try: sha = subprocess.check_output(["git", "-C", a.site, "rev-parse", "HEAD"], text=True).strip()
    except Exception: sha = "unknown"
    os.makedirs(a.out, exist_ok=True)
    srv, port = serve(os.path.abspath(a.site))
    from playwright.sync_api import sync_playwright
    shots = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        if not a.routes and os.getenv("GITHUB_REF_NAME") in ("astra/hearth-light-proof", "astra/v41-arrival-lab"):
            from lantern import capture as light_proof
            light_proof(b,port,a,shots,SKIP_INTRO)
        if not a.routes and os.getenv("GITHUB_REF_NAME")=="astra/v41-arrival-lab":
            from courtyard import capture as courtyard_proof
            courtyard_proof(b,port,a,shots,SKIP_INTRO)
        for dev, opts in DEVICES.items():
            ctx = b.new_context(**opts, timezone_id="America/Los_Angeles", locale="en-US", reduced_motion="no-preference")
            ctx.add_init_script(SKIP_INTRO)
            if a.first_fire or (not a.routes and os.getenv("GITHUB_REF_NAME") in ("astra/first-fire", "astra/first-fire-cosmos", "astra/first-fire-parallax", "astra/v41-arrival-lab")):
                from first_fire import capture
                capture(ctx, dev, port, a, shots)
            for r in routes:
                pg = ctx.new_page(); errs = []
                pg.on("pageerror", lambda e, errs=errs: errs.append(str(e)[:200]))
                sep = "&" if "?" in r["path"].split("#")[0] else "?"
                base, _, frag = r["path"].partition("#")
                url = f"http://127.0.0.1:{port}/{base}{sep}now={a.now}" + (f"#{frag}" if frag else "")
                ok = True
                try:
                    pg.goto(url, wait_until="load", timeout=30000)
                    try: pg.wait_for_selector(r.get("wait", "body"), timeout=15000)
                    except Exception: ok = False
                    pg.wait_for_timeout(r.get("settle", 2500))
                    for st in r.get("steps", []):  # interaction test: act like a visitor before the shot
                        try:
                            if "click" in st: pg.click(st["click"], timeout=st.get("timeout", 5000))
                            elif "tap" in st:
                                vw = opts["viewport"]; pg.mouse.click(st["tap"][0] * vw["width"], st["tap"][1] * vw["height"])
                            elif "key" in st: pg.keyboard.press(st["key"])
                            pg.wait_for_timeout(st.get("wait", 600))
                        except Exception as e:
                            errs.append("step failed " + json.dumps(st)[:80] + ": " + str(e)[:120]); ok = False
                    f = f"{r['id']}-{dev}.png"
                    pg.screenshot(path=os.path.join(a.out, f))
                except Exception as e:
                    errs.append("capture failed: " + str(e)[:200]); f = None; ok = False
                shots.append({"route": r["id"], "title": r.get("title", r["id"]), "path": r["path"], "device": dev, "file": f, "ready": ok, "errors": errs})
                pg.close()
            ctx.close()
        if (a.first_fire or (not a.routes and os.getenv("GITHUB_REF_NAME") in ("astra/first-fire-parallax", "astra/v41-arrival-lab"))) and os.path.exists(os.path.join(a.site,"city-atlas/first-fire/opal.webp")):
            from parallax import capture as motion_proof
            motion_proof(b,port,a,shots,SKIP_INTRO)
        b.close()
    srv.shutdown()
    m = {"label": a.label, "commit": sha, "taken": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "clock": a.now,
         "devices": {k: v["viewport"] for k, v in DEVICES.items()}, "shots": shots}
    if any(s["device"]=="ultrawide" for s in shots):
        m["devices"]["ultrawide"] = {"width":3440,"height":1440}
    json.dump(m, open(os.path.join(a.out, "manifest.json"), "w"), indent=1)
    print(f"{a.label}: {sum(1 for s in shots if s['file'])} shots at {sha[:8]}, {sum(len(s['errors']) for s in shots)} page errors")


if __name__ == "__main__":
    main()

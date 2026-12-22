"""A pillar used like a person would, on a phone first (Joseph's S24 Ultra, 384 x 832) and on a desktop (1440 x 900), before and after.

    python3 tools/review/place_probe.py --pillar athenaeum --before DIR --after DIR --out DIR

Serves each checkout on a local port and, for each device: opens pillars/<id>/ (the city's intro skipped), photographs the first screen,
the shelves and the tools; measures every visible piece of text under 13 px and every control smaller than 44 px; then, on the
after checkout only, runs the pillar's own walk through its main task (WALKS below), photographing each step. Writes report.json with
the errors each page threw. Screenshots come only from the code: nothing here draws or edits a picture.
Run by .github/workflows/place-probe.yml on every push to a duet/<id> branch; the shots land on the review-shots branch under probes/.
"""
import argparse, functools, http.server, json, os, socketserver, subprocess, threading, time

DEVICES = {"phone": {"viewport": {"width": 384, "height": 832}, "has_touch": True, "is_mobile": True, "device_scale_factor": 2},
           "desktop": {"viewport": {"width": 1440, "height": 900}}}
SKIP_INTRO = "try { sessionStorage.setItem('prom.deck.boot','1'); sessionStorage.setItem('prometheus.splash.seen.v1','1'); sessionStorage.setItem('prom.deck.opened','1'); } catch (e) {}"

AUDIT = """() => {
  const out = { small: [], tiny: [], wide: document.documentElement.scrollWidth, high: document.documentElement.scrollHeight };
  const vis = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.bottom > 0 && r.top < document.documentElement.scrollHeight; };
  const name = (el) => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : ''));
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH', 'CANVAS', 'OPTION'].includes(el.tagName.toUpperCase())) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (own && vis(el)) { const fs = parseFloat(getComputedStyle(el).fontSize); if (fs > 0 && fs < 12.9 && !el.closest('.pk-sr,[aria-hidden="true"]')) { const k = name(el) + fs; if (!seen.has(k)) { seen.add(k); out.small.push([name(el), fs, el.textContent.trim().slice(0, 40)]); } } }
  }
  for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=tab], summary')) {
    if (!vis(el) || el.closest('[aria-hidden="true"], .pk-sr')) continue; const r = el.getBoundingClientRect();
    if (el.tagName === 'A' && el.closest('p, li > p, .lede, .foot span')) continue;
    if (r.width < 43.5 || r.height < 43.5) { const k = name(el); if (!seen.has('t' + k)) { seen.add('t' + k); out.tiny.push([k, Math.round(r.width), Math.round(r.height), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)]); } }
  }
  out.small = out.small.slice(0, 40); out.tiny = out.tiny.slice(0, 40); return out;
}"""


def serve(root):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); h.log_message = lambda *a: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]


def shot(pg, out, name, full=False):
    path = os.path.join(out, name + ".png"); pg.screenshot(path=path, full_page=full); return name + ".png"


def walk_athenaeum(pg, out, dev, log):
    """The main task: bring an idea down from its constellation, open it, go back to the room, walk among the stars, keep a new idea."""
    pg.wait_for_function("window.__athRoom && window.__athRoom.map().length > 0", timeout=20000)
    m = pg.evaluate("""() => { const R = window.__athRoom, vh = innerHeight; for (const [k, f] of R.map().entries()) for (const s of f.fig.stars) { const p = R.at(s[0], s[1]); if (p && p[1] > 90 && p[1] < vh * 0.5 && p[0] > 20 && p[0] < innerWidth - 20) return { k, x: p[0], y: p[1], name: f.group.name, n: R.map().length }; } return null; }""")
    log["figure"] = m
    if not m: log["fail"] = "no constellation within reach on the first screen"; return
    pg.mouse.click(m["x"], m["y"]); pg.wait_for_timeout(1400)
    log["after_tap"] = pg.evaluate("({ kicker: (document.querySelector('.place-kicker') || {}).textContent, title: (document.querySelector('.place-title') || {}).textContent, book: (window.__athRoom.current() || {}).title })")
    log["shots"].append(shot(pg, out, f"{dev}-04-constellation"))
    pg.click(".place-go"); pg.wait_for_timeout(1500)
    log["opened"] = pg.evaluate("({ hash: location.hash, h2: (document.querySelector('.ath-sheet:not([hidden]) h2') || {}).textContent, room: document.body.classList.contains('ath-room'), tool: document.body.classList.contains('ath') })")
    log["shots"].append(shot(pg, out, f"{dev}-05-idea"))
    pg.go_back(); pg.wait_for_timeout(900)
    log["back"] = pg.evaluate("({ hash: location.hash, room: document.body.classList.contains('ath-room'), kicker: (document.querySelector('.place-kicker') || {}).textContent })")
    pg.click('.ath-door[data-door="sky"]'); pg.wait_for_timeout(2200)
    log["sky"] = pg.evaluate("({ hash: location.hash, mode: document.body.dataset.mode, tool: document.body.classList.contains('ath'), tab: (document.querySelector('.ath-modes [aria-selected=true]') || {}).textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-06-sky"))
    pg.click("#ath-room"); pg.wait_for_timeout(900)
    log["room_again"] = pg.evaluate("({ hash: location.hash, room: document.body.classList.contains('ath-room') })")
    before = pg.evaluate("JSON.parse(localStorage.getItem('prometheus.athenaeum.ideas') || '[]').length")
    pg.click('.ath-door[data-door="new"]'); pg.wait_for_selector(".ath-form input[name=title]", timeout=8000)
    pg.fill(".ath-form input[name=title]", "Probe: a lamp that follows the reader"); pg.fill(".ath-form textarea[name=body]", "A reading lamp that turns its light to the page being read.")
    log["shots"].append(shot(pg, out, f"{dev}-07-capture"))
    pg.click(".ath-form button[type=submit]"); pg.wait_for_timeout(1200)
    log["captured"] = pg.evaluate("(b) => { const l = JSON.parse(localStorage.getItem('prometheus.athenaeum.ideas') || '[]'); return { added: l.length - b, last: (l[l.length - 1] || {}).title, hash: location.hash }; }", before)
    pg.go_back(); pg.wait_for_timeout(900)
    log["room_last"] = pg.evaluate("({ room: document.body.classList.contains('ath-room'), kicker: (document.querySelector('.place-kicker') || {}).textContent, title: (document.querySelector('.place-title') || {}).textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-08-room-after"))


WALKS = {"athenaeum": walk_athenaeum}


def visit(b, port, pillar, out, dev, opts, walk):
    ctx = b.new_context(**opts, timezone_id="America/Los_Angeles", locale="en-US"); ctx.add_init_script(SKIP_INTRO)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:240]))
    pg.on("console", lambda m: errs.append("console: " + m.text[:200]) if m.type == "error" and "ERR_" not in m.text and "Failed to load resource" not in m.text else None)
    log = {"device": dev, "shots": [], "errors": errs}
    t0 = time.time(); pg.goto(f"http://127.0.0.1:{port}/pillars/{pillar}/", wait_until="load", timeout=45000); log["load_s"] = round(time.time() - t0, 2)
    pg.wait_for_timeout(3500)
    log["shots"].append(shot(pg, out, f"{dev}-01-first"))
    if not walk and dev == "phone": log["shots"].append(shot(pg, out, f"{dev}-00-whole", full=True))
    log["audit"] = pg.evaluate(AUDIT)
    for sel, n in (("[data-place-shelves]", "02-shelves"), ("#app", "03-tools")):
        try:
            if pg.evaluate(f"!!document.querySelector('{sel}')"):
                pg.evaluate(f"document.querySelector('{sel}').scrollIntoView({{block: 'start'}}); scrollBy(0, -60)"); pg.wait_for_timeout(900); log["shots"].append(shot(pg, out, f"{dev}-{n}"))
        except Exception as e: log.setdefault("notes", []).append(f"{n}: {str(e)[:120]}")
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(500)
    if walk and pillar in WALKS:
        try: WALKS[pillar](pg, out, dev, log)
        except Exception as e: log["fail"] = "walk did not finish: " + str(e)[:300]; log["shots"].append(shot(pg, out, f"{dev}-99-where-it-stopped"))
    ctx.close(); return log


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--pillar"); ap.add_argument("--before"); ap.add_argument("--after"); ap.add_argument("--out", required=True)
    ap.add_argument("--survey", help="a file of pillar ids, one a line: photograph and measure each on the --before checkout only")
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    from playwright.sync_api import sync_playwright
    if a.survey:
        ids = [x.strip() for x in open(a.survey) if x.strip() and not x.startswith("#")]; rep = {"survey": ids, "pillars": {}}
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"]); port = serve(os.path.abspath(a.before))
            for pid in ids:
                od = os.path.join(a.out, pid); os.makedirs(od, exist_ok=True)
                try: rep["pillars"][pid] = [visit(b, port, pid, od, dev, opts, False) for dev, opts in DEVICES.items()]
                except Exception as e: rep["pillars"][pid] = {"fail": str(e)[:300]}
            b.close()
        json.dump(rep, open(os.path.join(a.out, "report.json"), "w"), indent=1); return
    rep = {"pillar": a.pillar, "taken": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "sets": {}}
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        for side, root in (("before", a.before), ("after", a.after)):
            if not root: continue
            try: sha = subprocess.check_output(["git", "-C", root, "rev-parse", "HEAD"], text=True).strip()
            except Exception: sha = "unknown"
            port = serve(os.path.abspath(root)); od = os.path.join(a.out, side); os.makedirs(od, exist_ok=True)
            rep["sets"][side] = {"commit": sha, "devices": [visit(b, port, a.pillar, od, dev, opts, side == "after") for dev, opts in DEVICES.items()]}
        b.close()
    json.dump(rep, open(os.path.join(a.out, "report.json"), "w"), indent=1)
    print(json.dumps(rep, indent=1)[:6000])


if __name__ == "__main__":
    main()

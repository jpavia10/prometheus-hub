"""How evenly the pictures come while he walks along a street, through a door and up the stairs. A real browser at the size of his phone, not his phone: there is no graphics card here, so the drawing is done by the processor.
   python3 -m http.server 8390 --bind 127.0.0.1   (at the root of the repository, in another window)
   python3 tools/fort/walk_speed.py [address of the site, http://127.0.0.1:8390/] [building, tavern:3] [--page] [--shots folder]
   --page: nothing is drawn and the processor is held to a quarter of its speed, which leaves what the page itself has to do. gap: from one picture to the next. Middle, slowest 5%, worst, in ms."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
A = [a for a in sys.argv[1:] if not a.startswith("--")]; PAGE = "--page" in sys.argv; SITE = (A[0] if A else "http://127.0.0.1:8390/").rstrip("/") + "/"; TYPE, LEVEL = (A[1] if len(A) > 1 else "tavern:3").split(":")
def of(L, q): L = sorted(L); return L[min(len(L) - 1, int(len(L) * q))]
def run(p):
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=1, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300]))
    q.add_init_script("""{ const raf = window.requestAnimationFrame.bind(window); let at = 0, sum = 0; window.requestAnimationFrame = (f) => raf((t) => { if (t !== at) { window.__work = sum; at = t; sum = 0; } const a = performance.now(); try { f(t); } finally { sum += performance.now() - a; } }); }""")
    if PAGE: q.add_init_script("for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[n] = () => {};")
    q.goto(SITE + "pillars/mythos/fort/", wait_until="load"); q.wait_for_function("window.__fortReady === true", timeout=120000)
    if PAGE: c.new_cdp_session(q).send("Emulation.setCPUThrottlingRate", {"rate": 4})
    r = q.evaluate((pathlib.Path(__file__).parent / "walk-speed.js").read_text().split("*/", 1)[1], {"type": TYPE, "level": int(LEVEL)}); b.close(); return r, er
with sync_playwright() as p: r, er = run(p)
print(f"{TYPE} {LEVEL}, {'the page alone, processor at a quarter' if PAGE else 'drawn by the processor'}: {r.get('town')} pieces, {r.get('size')}, route: {r.get('route')}, helped on {r.get('helped')} times"); all_ = []
for n, L in (r.get("legs") or {}).items():
    g, w = [e[0] for e in L], [e[1] for e in L]; all_ += L; print(f"  {n:18s}{len(L):5d} pictures | gap {of(g, .5):6.1f} {of(g, .95):6.1f} {max(g):6.1f} | page {of(w, .5):5.1f} {of(w, .95):5.1f} {max(w):5.1f} | {of([e[2] for e in L], .5) / 1e3:5.0f}k triangles, most {max(e[2] for e in L) / 1e3:5.0f}k, {of([e[3] for e in L], .5):3d} draws | town listed {sum(e[4] for e in L):3d}, shadows {sum(e[5] for e in L):3d}")
if all_: g, w = [e[0] for e in all_], [e[1] for e in all_]; print(f"  {'all of it':18s}{len(all_):5d} pictures | gap {of(g, .5):6.1f} {of(g, .95):6.1f} {max(g):6.1f} | page {of(w, .5):5.1f} {of(w, .95):5.1f} {max(w):5.1f}")
if er: print("errors:", er[:4])

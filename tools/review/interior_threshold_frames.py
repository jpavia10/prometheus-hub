"""Frame-by-frame look at the painted "Step inside" journey (Claude, 21 Dec 2026).

Joseph sees blocky frames on the way into a room on his Galaxy S24 Ultra (384 x 832 CSS px, DPR ~3).
For each room this freezes the threshold at fixed points of its own timeline and records, per frame:
a screenshot, and for every painted picture in the overlay how many device pixels each source pixel
covers (>2 starts to look soft, >4 shows the JPEG 8 x 8 blocks of the stored copy). Then it lets the
journey finish and photographs the handoff to the room's own artwork.

  python3 tools/review/interior_threshold_frames.py --site https://jpavia10.github.io/prometheus-hub/ --out out/before
  python3 tools/review/interior_threshold_frames.py --root . --out out/after      # serves this checkout
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse, json, threading
from playwright.sync_api import sync_playwright

ATLAS = None
ROOMS = ["observatory", "mythos", "odyssey", "kin", "athenaeum", "dionysia", "hearth"]
SIZES = [("phone", 384, 832, 3), ("desktop", 1440, 900, 1)]
POINTS = [0, .1, .18, .26, .34, .4, .46, .52, .58, .64, .7, .8, .9, .97]
ANDROID = ("Mozilla/5.0 (Linux; Android 15; SM-S928U) AppleWebKit/537.36 (KHTML, like Gecko) "
           "Chrome/143.0.0.0 Mobile Safari/537.36")

# Hold the threshold's hard cap so a frozen frame cannot be torn down mid-sample.
HOLD = """(()=>{const st=window.setTimeout;window.__held=[];
window.setTimeout=function(fn,ms,...a){if((ms===2150||ms===2600)&&location.pathname.includes('/interiors/')){window.__held.push(fn);return -1}return st.call(window,fn,ms,...a)};})()"""

MEASURE = """()=>{
  const root=document.querySelector('.ptx-paint');if(!root)return null;
  const dpr=devicePixelRatio,W=innerWidth,H=innerHeight,out=[];
  for(const im of root.querySelectorAll('img,canvas')){
    const natural=im.tagName==='CANVAS'?im.width:im.naturalWidth;
    if(!natural)continue;
    let node=im,o=1;while(node&&node!==root){o*=+getComputedStyle(node).opacity;node=node.parentElement}
    const r=im.getBoundingClientRect();
    const visible=r.right>0&&r.left<W&&r.bottom>0&&r.top<H&&o>0.02;
    if(!visible)continue;
    out.push({w:Math.round(r.width),natural,opacity:+o.toFixed(2),
      devicePerSource:+(r.width*dpr/natural).toFixed(2),src:im.src?.slice(0,22)||'canvas'});
  }
  return out;
}"""


def serve(root):
    class H(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    ThreadingHTTPServer.request_queue_size = 128
    srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(H, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/" % srv.server_port


def media(route):
    # The local checkout reads the public media repository through its own origin.
    url = route.request.url
    tail = url.split("/prometheus-media-worlds/", 1)[1]
    route.fulfill(response=route.fetch(url="https://jpavia10.github.io/prometheus-media-worlds/" + tail))


def realtime(ctx, site, room, district, out, label):
    # Unfrozen: the compositor's own frames while the journey plays, as the phone would show them.
    p = ctx.new_page()
    p.goto(site + f"?arrival=skip&light=day&place={district}&pillar={room}&entry=1&transitions=astra")
    p.wait_for_selector(f'[data-room="{room}"]')
    p.wait_for_function("k=>window.__ptxPaint.hasRoom(k)", arg=room)
    p.wait_for_timeout(2500)
    shots = []
    cdp = ctx.new_cdp_session(p)
    def frame(e):
        shots.append((e["metadata"]["timestamp"], e["data"]))
        try: cdp.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
        except Exception: pass
    cdp.on("Page.screencastFrame", frame)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 85, "everyNthFrame": 1})
    p.click(f'[data-room="{room}"]')
    p.wait_for_url("**/interiors/**")
    p.wait_for_timeout(4200)
    cdp.send("Page.stopScreencast")
    import base64
    d = out / f"{label}-{room}-live"; d.mkdir(exist_ok=True)
    t0 = shots[0][0] if shots else 0
    names = []
    for i, (t, data) in enumerate(shots):
        n = f"{i:03d}-{int((t-t0)*1000):05d}ms.jpg"
        (d / n).write_bytes(base64.b64decode(data)); names.append(n)
    p.close()
    return dict(frames=len(names), files=names)


def one(browser, site, out, local, label, w, h, dpr, room):
    district = ATLAS["pillars"][room]["district"]
    mobile = w < 600
    ctx = browser.new_context(viewport=dict(width=w, height=h), device_scale_factor=dpr,
                              is_mobile=mobile, has_touch=mobile, service_workers="block",
                              user_agent=ANDROID if mobile else None)
    if local:
        ctx.route("**/prometheus-media-worlds/**", media)
    ctx.add_init_script(HOLD)
    p = ctx.new_page()
    p.set_default_timeout(30000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(site + f"?arrival=skip&light=day&place={district}&pillar={room}&entry=1&transitions=astra")
    p.wait_for_selector(f'[data-room="{room}"]')
    p.wait_for_function("k=>sessionStorage.getItem('prometheus.ptx.astra.out.'+k)", arg=room)
    p.wait_for_function("k=>window.__ptxPaint.hasRoom(k)", arg=room)
    p.wait_for_timeout(2500)  # let the 8K exterior replace the installed plate, as on a settled phone
    if local:
      try:  # the denser doorway cut, where this build keeps one (21 Dec fix); absent on the live site before it
        p.wait_for_function("k=>sessionStorage.getItem('prometheus.ptx.astra.near.'+k)", arg=room, timeout=12000)
      except Exception:
        pass
    p.screenshot(path=str(out / f"{label}-{room}-00-exterior.jpg"), quality=80, type="jpeg")
    plates = p.evaluate("""k=>{const g=n=>sessionStorage.getItem('prometheus.ptx.astra.'+n+'.'+k)||'';
      const dims=u=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight,u.length]);i.onerror=()=>r(null);i.src=u});
      return Promise.all([dims(g('out')),dims(g('in'))]).then(([o,i])=>({out:o,in:i,
        near:(JSON.parse(sessionStorage.getItem('prometheus.ptx.astra.near.'+k)||'null')||{}).box||null,frame:document.querySelector('#plates img')?.naturalWidth,tier:document.querySelector('#plates img')?.dataset.tier}))}""", room)
    p.click(f'[data-room="{room}"]')
    p.wait_for_url("**/interiors/**")
    p.wait_for_function("()=>document.querySelector('.ptx-paint')&&document.getAnimations().length>12")
    p.wait_for_timeout(60)
    duration = p.evaluate("()=>Math.max(...document.getAnimations().filter(a=>a.effect?.target?.closest?.('.ptx-paint')&&a.effect.getTiming().iterations===1).map(a=>a.effect.getTiming().duration))")
    p.evaluate("()=>document.getAnimations().forEach(a=>a.pause())")
    frames = []
    for i, f in enumerate(POINTS):
        t = f * duration
        p.evaluate("t=>document.getAnimations().forEach(a=>{a.currentTime=t})", t)
        p.wait_for_timeout(120)
        name = f"{label}-{room}-{i+1:02d}-t{int(f*100):02d}.jpg"
        p.screenshot(path=str(out / name), quality=82, type="jpeg")
        frames.append(dict(at=f, file=name, layers=p.evaluate(MEASURE)))
    p.evaluate("()=>{document.getAnimations().forEach(a=>a.play())}")
    p.wait_for_function("()=>!document.querySelector('.ptx-paint')", timeout=8000)
    hand = []
    for ms in (0, 250, 700, 1500, 4000):
        if ms: p.wait_for_timeout(ms - (hand[-1]["ms"] if hand else 0))
        name = f"{label}-{room}-90-after{ms}ms.jpg"
        p.screenshot(path=str(out / name), quality=82, type="jpeg")
        hand.append(dict(ms=ms, file=name, tier=p.evaluate("()=>document.getElementById('art')?.dataset.tier||null"),
                         natural=p.evaluate("()=>document.getElementById('art')?.naturalWidth||0")))
    live = realtime(ctx, site, room, district, out, label) if label == "phone" else None
    row = dict(live=live, size=label, room=room, plates=plates, durationMs=duration, frames=frames, handoff=hand, errors=errors)
    pass
    worst = max((l["devicePerSource"] for fr in frames for l in (fr["layers"] or [])), default=None)
    print(label, room, "plates", plates, "worst device px per source px", worst, flush=True)
    ctx.close()
    return row

def run(browser, site, out, local):
    report = []
    for label, w, h, dpr in SIZES:
        for room in ROOMS:
            for attempt in (1, 2):
                try:
                    report.append(one(browser, site, out, local, label, w, h, dpr, room))
                    break
                except Exception as e:
                    print(label, room, "attempt", attempt, "failed:", str(e)[:300], flush=True)
    (out / "report.json").write_text(json.dumps(report, indent=1))


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--site")
    a.add_argument("--root")
    a.add_argument("--out", required=True)
    a.add_argument("--rooms")
    args = a.parse_args()
    root = Path(args.root or Path(__file__).resolve().parents[2]).resolve()
    ATLAS = json.loads((root / "city-atlas/atlas.json").read_text())
    if args.rooms: ROOMS = args.rooms.split(",")
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    srv, site = (None, args.site) if args.site else serve(root)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-gpu-rasterization", "--ignore-gpu-blocklist"])
        try:
            run(browser, site, out, local=not args.site)
        finally:
            browser.close()
    if srv: srv.shutdown()

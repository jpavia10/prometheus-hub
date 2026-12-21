"""What happens on the room page from "Step inside" until the room settles (Claude, 21 Dec 2026).

Phone-like run: 384 x 832 at DPR 3, 4x CPU slowdown, a throttled network and a cold cache. Records a device-resolution
screencast, every main-thread task over 50 ms, gaps between animation frames, and when each step of the handoff happens
(journey overlay up and gone, the room's own picture requested, decoded and shown, effects mounted).

  python3 tools/review/interior_handoff_probe.py --site https://jpavia10.github.io/prometheus-hub/ --out out/handoff
"""
from pathlib import Path
import argparse, base64, json
from playwright.sync_api import sync_playwright

ROOMS = ["mythos", "odyssey", "kin", "hearth", "athenaeum", "dionysia", "forge", "observatory"]
ANDROID = ("Mozilla/5.0 (Linux; Android 15; SM-S928U) AppleWebKit/537.36 (KHTML, like Gecko) "
           "Chrome/143.0.0.0 Mobile Safari/537.36")
WATCH = r"""(()=>{
  if(!location.pathname.includes('/interiors/'))return;
  const t0=performance.timeOrigin, log=window.__handoff={events:[],long:[],gaps:[]};
  const mark=(name,extra)=>log.events.push({name,t:Math.round(performance.now()),...(extra||{})});
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())log.long.push({t:Math.round(e.startTime),ms:Math.round(e.duration),
    by:(e.attribution||[]).map(a=>a.containerSrc||a.name).join(' ')})}).observe({type:'longtask',buffered:true})}catch{}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())log.long.push({t:Math.round(e.startTime),ms:Math.round(e.duration),loaf:1,
    scripts:(e.scripts||[]).slice(0,4).map(s=>(s.sourceURL||'').split('/').slice(-2).join('/')+':'+(s.sourceFunctionName||'')+':'+Math.round(s.duration))})}).observe({type:'long-animation-frame',buffered:true})}catch{}
  let last;const tick=t=>{if(last!==undefined&&t-last>40)log.gaps.push({t:Math.round(last),ms:Math.round(t-last)});last=t;requestAnimationFrame(tick)};requestAnimationFrame(tick);
  let overlay=false,src='',tier='',hidden=null,world='';
  new MutationObserver(()=>{
    const o=!!document.querySelector('.ptx-paint');if(o!==overlay){overlay=o;mark(o?'overlay up':'overlay gone')}
    const art=document.getElementById('art');
    if(art){
      if(art.getAttribute('src')!==src){src=art.getAttribute('src')||'';mark('art src',{src:src.slice(0,30)})}
      if((art.dataset.tier||'')!==tier){tier=art.dataset.tier||'';mark('art shown',{tier,w:art.naturalWidth})}
      if(art.hidden!==hidden){hidden=art.hidden;mark(hidden?'art hidden':'art visible')}
    }
    const room=document.getElementById('room');
    if(room&&(room.dataset.world||'')!==world){world=room.dataset.world||'';mark('effects '+world)}
    const plane=document.getElementById('plane');
    if(plane&&plane.style.backgroundImage&&!log.events.some(e=>e.name==='preview under room'))mark('preview under room');
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['src','data-tier','hidden','data-world','style','class']});
  // Which canvas draws are slow, from what source and from where.
  log.draws=[];
  for(const P of [CanvasRenderingContext2D.prototype,(window.OffscreenCanvasRenderingContext2D||{}).prototype].filter(Boolean)){
    for(const name of ['drawImage','getImageData','putImageData']){
      const f=P[name];if(!f)continue;
      P[name]=function(...a){const s=performance.now();try{return f.apply(this,a)}finally{const ms=performance.now()-s;
        if(ms>30){const src=a[0]||{};log.draws.push({name,t:Math.round(s),ms:Math.round(ms),
          src:(src.naturalWidth||src.width||0)+'x'+(src.naturalHeight||src.height||0),tag:src.tagName||src.constructor?.name,
          canvas:this.canvas?.width+'x'+this.canvas?.height,stack:(new Error().stack||'').split('\n').slice(2,6).map(l=>l.trim().replace(/https?:[^ ]*\/prometheus-hub\//,'')).join(' < ')})}}};
    }
  }
  document.addEventListener('DOMContentLoaded',()=>mark('dom ready'));
  addEventListener('load',()=>mark('load'));
})()"""


def one(browser, site, out, room, flags_label):
    atlas = json.loads(Path(__file__).resolve().parents[2].joinpath("city-atlas/atlas.json").read_text())
    district = atlas["pillars"][room]["district"]
    ctx = browser.new_context(viewport=dict(width=384, height=832), device_scale_factor=3, is_mobile=True,
                              has_touch=True, user_agent=ANDROID, service_workers="allow")
    if "127.0.0.1" in site:
        ctx.route("**/prometheus-media-worlds/**", lambda r: r.fulfill(response=r.fetch(
            url="https://jpavia10.github.io/prometheus-media-worlds/" + r.request.url.split("/prometheus-media-worlds/", 1)[1])))
    ctx.add_init_script(WATCH)
    p = ctx.new_page()
    p.set_default_timeout(45000)
    cdp = ctx.new_cdp_session(p)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 60,
             "downloadThroughput": 9_000_000 / 8, "uploadThroughput": 3_000_000 / 8})
    p.goto(site + f"?arrival=skip&light=day&place={district}&pillar={room}&entry=1&transitions=astra")
    p.wait_for_selector(f'[data-room="{room}"]')
    p.wait_for_function("k=>window.__ptxPaint&&window.__ptxPaint.hasRoom(k)", arg=room)
    p.wait_for_timeout(4000)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    shots = []

    def frame(e):
        shots.append((e["metadata"]["timestamp"], e["data"]))
        try: cdp.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
        except Exception: pass
    cdp.on("Page.screencastFrame", frame)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 80, "maxWidth": 1152, "maxHeight": 2496, "everyNthFrame": 1})
    p.click(f'[data-room="{room}"]')
    p.wait_for_url("**/interiors/**")
    p.wait_for_timeout(9000)
    cdp.send("Page.stopScreencast")
    log = p.evaluate("()=>window.__handoff")
    nav = p.evaluate("()=>performance.timeOrigin")
    d = out / f"{flags_label}-{room}"
    d.mkdir(parents=True, exist_ok=True)
    names = []
    for i, (t, data) in enumerate(shots):
        ms = int((t * 1000) - nav)
        n = f"{i:03d}-{ms:+06d}ms.jpg"
        (d / n).write_bytes(base64.b64decode(data)); names.append(n)
    ctx.close()
    row = dict(room=room, flags=flags_label, log=log, frames=names)
    (d / "log.json").write_text(json.dumps(row, indent=1))
    ev = " | ".join(f"{e['name']}@{e['t']}" for e in (log or {}).get("events", []))
    longs = sorted((log or {}).get("long", []), key=lambda x: -x["ms"])[:6]
    for dr in (log or {}).get("draws", []): print("   slow draw", dr, flush=True)
    print(flags_label, room, ev, "\n   longest:", longs, "\n   frame gaps>40ms:", len((log or {}).get("gaps", [])),
          "worst", max([g["ms"] for g in (log or {}).get("gaps", [])] or [0]), flush=True)
    return row


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--site")
    a.add_argument("--root")
    a.add_argument("--out", required=True)
    a.add_argument("--rooms")
    a.add_argument("--quick", action="store_true")
    args = a.parse_args()
    rooms = args.rooms.split(",") if args.rooms else ROOMS
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    srv = None
    if args.root:
        from functools import partial
        from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
        import threading
        class H(SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(H, directory=str(Path(args.root).resolve())))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        args.site = "http://127.0.0.1:%d/" % srv.server_port
    runs = [("default", [])] if args.quick else [("default", []), ("android-raster", ["--enable-checker-imaging", "--enable-gpu-rasterization",
            "--force-gpu-mem-available-mb=256", "--ignore-gpu-blocklist"])]
    report = []
    with sync_playwright() as pw:
        for label, flags in runs:
            browser = pw.chromium.launch(args=flags)
            for room in rooms:
                try:
                    report.append(one(browser, args.site, out, room, label))
                except Exception as e:
                    print(label, room, "failed:", str(e)[:300], flush=True)
            browser.close()
    (out / "report.json").write_text(json.dumps(report, indent=1))

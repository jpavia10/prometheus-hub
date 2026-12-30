"""Where the slow frames are, in a busy town, on a screen the size of Joseph's phone. It plays the game's own speed test in a saved and reloaded town and says what the worst frames did; then it changes the detail five times and counts the
black frames that would have been shown.
   python3 -m http.server 8390      (at the root of the repository, in another window. Give each version a server of its own, from a folder that nobody is editing)
   python3 tools/fort/frames.py http://localhost:8390 [--slow 3]
Drawing calls are counted and dropped, so the times are the page's own work on this processor, --slow times slower. It is not a phone and says nothing about a phone's graphics chip: compare two versions with it, several runs of each."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
H = Path(__file__).parent / "frames"
A = argparse.ArgumentParser(); A.add_argument("base"); A.add_argument("--slow", type=float, default=3); A.add_argument("--no-black", action="store_true"); a = A.parse_args(); URL = a.base.rstrip("/") + "/pillars/mythos/fort/"
VIEW = "try{localStorage.setItem('prometheus.mythos.fort.view',JSON.stringify({quality:'%s',clock:'hold',hour:15,season:'summer',turn:false}))}catch(e){}"
LIVE = "(n)=>{const R=__fort.C.R;for(let i=0;i<n;i++){R.step(.1);R.events.splice(0)}return `${R.w.town().length} pieces, ${R.people.L.length} people, ${Object.keys(R.haul.loads).length} deliveries waiting`}"
# what is on the screen after the game's own frame, read from the canvas itself
SHOWN = """(()=>{const raf=requestAnimationFrame.bind(window),B=window.__B={n:0,black:0};let gl=null;const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...a){const g=gc.apply(this,a);if(this.id==='view'&&g&&g.drawElements)gl=g;return g};
window.requestAnimationFrame=(f)=>raf((t)=>{f(t);const S=window.__fort&&__fort.S;if(f.name!=='loop'||!gl||!S||S.time===B.t)return;B.t=S.time;const c=gl.canvas,p=new Uint8Array(4),was=gl.getParameter(gl.FRAMEBUFFER_BINDING);let m=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(const [x,y] of[[.5,.5],[.3,.4],[.7,.6],[.5,.3],[.4,.7]]){gl.readPixels(c.width*x|0,c.height*y|0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);m=Math.max(m,p[0]+p[1]+p[2])}gl.bindFramebuffer(gl.FRAMEBUFFER,was);B.n++;if(m<6)B.black++})})()"""
# the detail is changed at the end of a frame, exactly where the game changes it (main.js, finely)
FINER = "async(k)=>{const D=await import('./js/detail.js'),S=__fort.S,l=D.LEVELS[D.SETTINGS[k]],f=S.frame;S.frame=function(dt){const r=f.call(this,dt);S.frame=f;S.detail(l);S.resize(innerWidth,innerHeight,Math.min(devicePixelRatio,l.dpr));return r}}"
def page(b, dpr, *scripts):
    q = b.new_context(service_workers="block", viewport={"width": 411, "height": 839}, device_scale_factor=dpr, has_touch=True, is_mobile=True).new_page(); q.on("pageerror", lambda e: print("ERROR", str(e)[:300]))
    for s in scripts: q.add_init_script(s)
    q.goto(URL, timeout=180000); ready(q); return q
def ready(q): q.wait_for_function("window.__fortReady===true", timeout=240000); q.wait_for_timeout(2500)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox", "--ignore-gpu-blocklist"])
    q = page(b, 1, "window.__DRY=1;" + (H / "hook.js").read_text(), VIEW % "low"); q.evaluate((H / "town.js").read_text()); q.evaluate(LIVE, 900); q.evaluate("()=>__fort.C.keep()"); q.wait_for_timeout(2500); q.reload(); ready(q); print(q.evaluate(LIVE, 1200)); q.wait_for_timeout(3000)
    q.context.new_cdp_session(q).send("Emulation.setCPUThrottlingRate", {"rate": a.slow}); q.evaluate("()=>{__F.all=[];__F.on=true;__fort.bench()}"); q.wait_for_function("window.__bench", timeout=900000)
    for n, mid, late, *_ in q.evaluate("()=>window.__bench"): print(f"{n:20s} middle {mid:5.1f} ms   slowest 5% {late:5.1f} ms")
    F = q.evaluate("()=>__F.all"); n = len(F); k = int(n * .95)
    for name, key, by in (("page work, ms", "js", 1), ("drawing calls", "draws", 1), ("new buffers", "bufferData", 1), ("buffer writes", "bufferSubData", 1), ("sent, KB", "upBytes", 1024)):
        v = sorted(f.get(key, 0) / by for f in F); print(f"{name:14s} one in twenty {v[k]:7.0f}   mean of the worst 5% {sum(v[k:]) / (n - k):7.0f}   worst {v[-1]:7.0f}")
    q.context.close()
    if not a.no_black:
        q = page(b, 2, SHOWN, VIEW % "auto"); q.wait_for_timeout(9000); q.evaluate("()=>{__B.n=__B.black=0}")
        for s in ("low", "middle", "high", "low", "middle"): q.evaluate(FINER, s); q.wait_for_timeout(5000)
        print("detail changed 5 times:", q.evaluate("()=>`${__B.black} black frames of ${__B.n} shown`"))
    b.close()

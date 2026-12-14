"""Independent real-Chromium review of Carbon's pinned living-world runtime.
No production data, no publishing to main. CDP metrics are runner measurements, not device certification.
Run with python3 tools/review/carbon_runtime.py http://127.0.0.1:8382/
"""
import json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE=sys.argv[1].rstrip("/")+"/review/living-world/"
OUT=Path("carbon-runtime-proof"); OUT.mkdir(exist_ok=True)
SIZES=[(390,844),(844,390),(1440,900),(3440,1440)]
SCENES=["hearth","hearth-district","city","observatory","sanctum","harbor","odyssey","foundry-quarter","foundry","athenaeum","acropolis"]
VARIANTS=["dawn","day","dusk","night","rain","snow"]
report={"revision_under_review":"486e37dde417424b76ce487724668295ced95407","viewports":[],"failures":[]}
def verify(record, name, fn):
    try:
        value=fn()
        if value is False: raise AssertionError(name)
        record["checks"].append({"name":name,"pass":True,"detail":value})
    except Exception as e:
        record["checks"].append({"name":name,"pass":False,"detail":str(e)[:1000]})
        report["failures"].append({"viewport":record["viewport"],"name":name,"error":str(e)[:1000]})
def metrics(cdp):
    return {m["name"]:m["value"] for m in cdp.send("Performance.getMetrics")["metrics"] if m["name"] in ("JSHeapUsedSize","JSHeapTotalSize","Nodes","Documents","JSEventListeners","TaskDuration","ScriptDuration","LayoutCount","RecalcStyleCount")}
def ready(page, scene, variant=None):
    page.wait_for_function("""([scene,variant])=>{const d=window.__livingWorldDebug,m=d?.getMount?.(),p=document.getElementById('lw-plate');return !!(m&&!m.getMetrics().dead&&p.complete&&p.naturalWidth>0&&document.getElementById('lw-scene').value===scene&&(!variant||d.world.snapshot().variant===variant));}""",arg=[scene,variant],timeout=12000)
def snap(page):
    return page.evaluate("""()=>{const d=window.__livingWorldDebug,s=d.world.snapshot();return {variant:s.variant,mode:s.mode,source:s.source,intensity:s.intensity,motion:s.motionAllowed,muted:s.muted,metrics:d.getMount().getMetrics()};}""")
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    for w,h in SIZES:
        rec={"viewport":f"{w}x{h}","checks":[],"scenes":[],"frames":[]}
        report["viewports"].append(rec)
        c=b.new_context(viewport={"width":w,"height":h},device_scale_factor=1, reduced_motion="no-preference")
        page=c.new_page(); errors=[]; failed_requests=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("response",lambda r:failed_requests.append({"status":r.status,"url":r.url}) if r.status>=400 and r.url.startswith(BASE.split("/review/")[0]) else None)
        cdp=c.new_cdp_session(page);cdp.send("Performance.enable")
        try:
            page.goto(BASE+"?scene=hearth&variant=dusk",wait_until="load");ready(page,"hearth","dusk")
            rec["cdp_start"]=metrics(cdp)
            verify(rec,"94-scene/564-state matrix",lambda:"94 scenes" in page.locator("#t-cat").inner_text() and "564 states" in page.locator("#t-cat").inner_text() and "PASS" in page.locator("#t-cat").inner_text())
            verify(rec,"no AudioContext before user gesture",lambda:page.evaluate("!window.__livingWorldDebug.ambience.hasAudioContext()"))
            verify(rec,"layout within viewport",lambda:page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
            verify(rec,"scene controls at least 44px",lambda:page.evaluate("[...document.querySelectorAll('.lw-pillbar button,.lw-action')].every(e=>e.getBoundingClientRect().height>=44)"))
            for scene in SCENES:
                def check_scene(scene=scene):
                    page.locator("#lw-scene").select_option(scene)
                    page.wait_for_function("""scene=>{const d=window.__livingWorldDebug,p=document.getElementById('lw-plate');return !!(d?.getMount?.()&&!d.getMount().getMetrics().dead&&p.complete&&p.naturalWidth>0&&p.src.includes(scene==='city'?'/scenes/city.jpg':scene.endsWith('-district')||['harbor','sanctum','foundry-quarter','acropolis'].includes(scene)?'/scenes/'+scene+'.jpg':'/exteriors/'+scene+'.webp'));}""",arg=scene,timeout=12000)
                    page.wait_for_timeout(120)
                    ready(page,scene)
                    rec["scenes"].append({"id":scene,"snapshot":snap(page)})
                    if scene in ("hearth","harbor","foundry","athenaeum"):
                        # Capture failure is an independent evidence failure,
                        # not a false claim the scene failed to mount.
                        verify(rec,"capture "+scene,lambda:page.locator("#lw-stage").screenshot(path=str(OUT/f"{w}x{h}-{scene}-dusk.png"),timeout=60000) is not None)
                    return True
                verify(rec,"pilot "+scene,check_scene)
            page.locator("#lw-scene").select_option("hearth");ready(page,"hearth")
            for variant in VARIANTS:
                def check_variant(variant=variant):
                    page.locator(f'[data-variant="{variant}"]').click();ready(page,"hearth",variant)
                    state=snap(page);rec["frames"].append(state)
                    page.locator("#lw-stage").screenshot(path=str(OUT/f"{w}x{h}-hearth-{variant}.png"))
                    return state["source"]=="artistic" and state["variant"]==variant
                verify(rec,"Hearth "+variant,check_variant)
            def work():
                page.locator("#lw-mode").select_option("work")
                page.wait_for_function("window.__livingWorldDebug.world.snapshot().mode==='work'")
                return snap(page)["intensity"]<=0.35
            verify(rec,"Work intensity cap",work)
            def neutral():
                page.locator("#lw-mode").select_option("scene-free")
                page.wait_for_function("window.__livingWorldDebug.world.snapshot().mode==='scene-free'")
                s=snap(page);return not s["motion"] and s["intensity"]==0 and s["muted"]
            verify(rec,"scene-free neutral",neutral)
            page.locator("#lw-mode").select_option("explore")
            def stale():
                page.locator("#lw-clock").select_option("stale-sim")
                page.wait_for_function("window.__livingWorldDebug.world.snapshot().source==='stale'")
                # The director snapshot changes synchronously, its coalesced
                # subscribers update the visible badge later. Require both.
                page.wait_for_function("document.getElementById('t-prov').textContent.includes('Stale')",timeout=5000)
                return "Stale" in page.locator("#t-prov").inner_text()
            verify(rec,"stale weather provenance",stale)
            page.locator("#lw-clock").select_option("preview")
            def context_loss():
                page.locator("#lw-loss-btn").click()
                page.wait_for_function("window.__livingWorldDebug.getMount().getMetrics().contextLost")
                page.locator("#lw-loss-btn").click()
                page.wait_for_function("!window.__livingWorldDebug.getMount().getMetrics().contextLost")
                return True
            verify(rec,"simulated context loss / restore",context_loss)
            def cycles():
                page.evaluate("""()=>{window.__oldMount=window.__livingWorldDebug.getMount()}""")
                page.locator("#lw-cycle-btn").click()
                page.wait_for_function("document.querySelector('#lw-stress-out').textContent.includes('20× mount/dispose completed')",timeout=20000)
                return page.evaluate("window.__oldMount.getMetrics().dead&&!window.__oldMount.getMetrics().rafActive")
            verify(rec,"20 remounts, prior mount disposed",cycles)
            rec["cdp_end"]=metrics(cdp)
            page.screenshot(path=str(OUT/f"{w}x{h}-workbench.png"),full_page=True)
            # Separate reduced-motion context avoids altering a running animation preference.
            reduced=b.new_context(viewport={"width":w,"height":h},reduced_motion="reduce")
            rp=reduced.new_page();rp.goto(BASE+"?scene=hearth&variant=rain",wait_until="load");ready(rp,"hearth","rain")
            verify(rec,"reduced motion is static",lambda:not snap(rp)["motion"] and not snap(rp)["metrics"]["rafActive"])
            reduced.close()
            verify(rec,"no uncaught runtime errors",lambda:not errors)
            verify(rec,"no same-origin failed responses",lambda:not failed_requests)
        except Exception as e:
            report["failures"].append({"viewport":rec["viewport"],"name":"viewport setup or journey","error":str(e)[:1500]})
            try: page.screenshot(path=str(OUT/f"{w}x{h}-failure.png"),full_page=True)
            except Exception: pass
        finally:
            rec["page_errors"]=errors;rec["failed_responses"]=failed_requests
            c.close()
    b.close()
(OUT/"results.json").write_text(json.dumps(report,indent=2,default=str))
print(json.dumps({"viewports":len(report["viewports"]),"checks":sum(len(r["checks"]) for r in report["viewports"]),"failures":report["failures"]},indent=2))
sys.exit(1 if report["failures"] else 0)

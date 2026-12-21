import asyncio, json, time, sys, os
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:8931/"
DIST={"dionysia":"theatre"}
import base64
async def capture(pg, tag, secs, out):
    cdp=await pg.context.new_cdp_session(pg); t0=time.time(); shots=[]
    async def on_frame(p):
        i=len(shots); path=f"{out}/{tag}-{i:03d}.jpg"
        open(path,"wb").write(base64.b64decode(p["data"])); shots.append((round((time.time()-t0)*1000),path))
        try: await cdp.send("Page.screencastFrameAck",{"sessionId":p["sessionId"]})
        except Exception: pass
    cdp.on("Page.screencastFrame",lambda p: asyncio.ensure_future(on_frame(p)))
    await cdp.send("Page.startScreencast",{"format":"jpeg","quality":60,"maxWidth":384,"maxHeight":832,"everyNthFrame":1})
    await asyncio.sleep(secs)
    try: await cdp.send("Page.stopScreencast")
    except Exception: pass
    return shots
async def run(room, district, reduced, out):
    os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        c=await b.new_context(viewport={"width":384,"height":832},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion="reduce" if reduced else "no-preference")
        pg=await c.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
        await pg.goto(BASE+"?arrival=skip",wait_until="load"); await pg.wait_for_timeout(4000)
        await pg.evaluate(f"document.querySelector('[data-go=\"go/{district}\"]').click()"); await pg.wait_for_timeout(2500)
        pins=await pg.evaluate("""()=>[...document.querySelectorAll('[data-go]')].filter(b=>b.getBoundingClientRect().width>0).map(b=>[b.dataset.go,(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,30)])""")
        target=[g for g,t in pins if room in g]
        print("district pins:",pins[:10],"target",target)
        if target: await pg.locator(f'[data-go="{target[0]}"]').first.tap()
        await pg.wait_for_timeout(2200); await pg.locator('[data-go="entry"]').first.tap(); await pg.wait_for_timeout(2000)
        await pg.wait_for_selector(f'a[data-room="{room}"]',timeout=15000)
        await pg.screenshot(path=f"{out}/0-before-step-inside.jpg",type="jpeg",quality=60)
        cap=asyncio.create_task(capture(pg,"in",3.6,out))
        await pg.wait_for_timeout(150)
        await pg.locator(f'a[data-room="{room}"]').first.tap()
        shots_in=await cap
        await pg.wait_for_function("!!window.__ptxAdapter",timeout=20000)
        await pg.wait_for_timeout(2500)
        ev=await pg.evaluate("()=>({url:location.pathname+location.search,page:window.__ptxAdapter.page,journey:window.__ptxAdapter.journey&&{kind:window.__ptxAdapter.journey.kind,id:window.__ptxAdapter.journey.id,descriptor:window.__ptxAdapter.journey.descriptor,result:window.__ptxAdapter.journey.result},load:window.__ptxAdapter.events.filter(e=>['load','arrival','end','late'].includes(e.type)).slice(0,6)})")
        print("ROOM",json.dumps(ev)[:900])
        await pg.screenshot(path=f"{out}/1-room.jpg",type="jpeg",quality=60)
        # back to the city by the room's own exit
        cap=asyncio.create_task(capture(pg,"out",3.2,out))
        await pg.wait_for_timeout(150)
        await pg.locator("#exit").tap()
        shots_out=await cap
        await pg.wait_for_function("!!window.__ptxAdapter && window.__ptxAdapter.page.kind==='hub'",timeout=20000); await pg.wait_for_timeout(1500)
        ev2=await pg.evaluate("()=>({url:location.pathname+location.search,journey:window.__ptxAdapter.journey&&{kind:window.__ptxAdapter.journey.kind,id:window.__ptxAdapter.journey.id,result:window.__ptxAdapter.journey.result},load:window.__ptxAdapter.events.filter(e=>['load','return','end'].includes(e.type)).slice(0,6)})")
        print("CITY",json.dumps(ev2)[:700])
        print("frames in",[t for t,_ in shots_in][:40]); print("frames out",[t for t,_ in shots_out][:40])
        print("errors",errs)
        json.dump({"in":shots_in,"out":shots_out,"room":ev,"city":ev2,"errors":errs},open(f"{out}/run.json","w"))
        await b.close()
room=sys.argv[1]; district=sys.argv[2]; reduced=len(sys.argv)>3 and sys.argv[3]=="reduced"
asyncio.run(run(room,district,reduced,f"shots-{room}{'-reduced' if reduced else ''}"))

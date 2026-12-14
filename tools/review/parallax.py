"""Optional First Fire motion receipts. Runs only in the visual review harness.
Natural playback is measured separately from the deterministic contact frames.
The trace is per submission to canvas. Neither rAF nor WebM counts GPU presents.
"""
import json
import math
import os
from pathlib import Path

PROBE = """() => {
 let api;
 window.measure={frames:[],tasks:[],sound:[],started:null};
 if(window.PerformanceObserver?.supportedEntryTypes.includes('longtask')){
    new PerformanceObserver(l=>{for(const e of l.getEntries()) measure.tasks.push([e.startTime,e.duration])}).observe({type:'longtask'});
 }
 const src=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(at,offset,...tail){
   measure.sound.push({offset,picture:(performance.now()-measure.started)/1000});
   return src.call(this,at,offset,...tail);
 };
 Object.defineProperty(window,'FirstFireScene',{get(){return api},set(value){
   const original=value.create;
   api={...value,create(canvas,...args){
     const sc=original(canvas,...args), draw=sc.paint;
     let last,opacity;
     sc.paint=(time,target)=>{
       if(measure.started===null)measure.started=performance.now()-time*1000;
       const t=window.hold??time;
       if(window.hold!=null&&last===t)return opacity;
       const at=performance.now();
       opacity=draw(t,target);last=t;
       measure.frames.push([t,at,performance.now()-at,canvas.width,canvas.height,opacity]);
       if(t>=16.91){
         const img=document.querySelector('#plates img');
         if(img){
           const v=img.getBoundingClientRect(),vp=canvas.getBoundingClientRect();
           const p=AtlasCamera.canvasCity(target,img.naturalWidth,img.naturalHeight,canvas.width,canvas.height,target.cssW,target.cssH);
           measure.camera=[target.x,target.y,target.s];
           const delta=Math.max(Math.abs(v.x-p.x*vp.width/canvas.width),Math.abs(v.y-p.y*vp.height/canvas.height),
             Math.abs(v.width-p.w*vp.width/canvas.width),Math.abs(v.height-p.h*vp.height/canvas.height));
           measure.worstCssDelta=Math.max(measure.worstCssDelta||0,delta);
         }
       }
       return opacity;
     };return sc;
   }};
 }});
}"""
TIMES = [(2.24, 'origin'), (4.94, 'opening'), (5.61, 'opal'), (5.93, 'threshold'),
         (6.55, 'city-in-glass'), (7.74, 'fold'), (8.44, 'inversion'), (9.46, 'return'),
         (9.98, 'cleavage'), (10.29, 'separation'), (10.56, 'fall'), (11.06, 'bronze'),
         (13.61, 'gate'), (16.95, 'landing'), (17.7, 'alignment')]


def capture(browser, port, args, shots, init):
    base = f"http://127.0.0.1:{port}/index.html?arrival=play"
    target = Path(args.out)
    for device, size, record, scale in [('phone', (390, 844), (390, 844), 2),
                                        ('ultrawide', (3440, 1440), (1720, 720), 1)]:
        width, height = size
        options = dict(viewport=dict(width=width, height=height), has_touch=width < height,
                       device_scale_factor=scale, reduced_motion="no-preference",
                       is_mobile=width < height, service_workers="block")
        result = dict(device=device, viewport=size, recording=record, dpr=scale,
                      source="Chromium emulation, silent page video, wall clock", errors=[])
        ctx = browser.new_context(**options, record_video_dir=str(target),
                                  record_video_size=dict(width=record[0], height=record[1]))
        ctx.add_init_script(init)
        ctx.add_init_script('('+PROBE+')()')
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: result["errors"].append(str(e)[:180]))
        video = pg.video
        try:
            pg.goto(base)
            pg.wait_for_selector('#first-fire[data-phase=playing]', timeout=16000)
            # Late opt-in tests actual worker decode and synchronized playback.
            pg.wait_for_timeout(1150)
            pg.locator('#first-fire .ff-audio').click(timeout=3200)
            pg.locator('#first-fire').wait_for(state='detached', timeout=24000)
            pg.wait_for_selector('#atlas-shell:not([inert]) [data-district]',state="attached")
            result.update(pg.evaluate("""()=>({...measure,cityReady:performance.now(),
                  transfer:performance.getEntriesByType("resource").reduce((n,r)=>n+r.transferSize,0),
                  heap:performance.memory?.usedJSHeapSize})"""))
            frames = result["frames"]
            intervals = sorted(b[1]-a[1] for a,b in zip(frames, frames[1:]))
            result["intervalMs"] = {str(q): intervals[math.ceil(len(intervals)*q)-1] for q in [.5,.95,.99]}
            if not result["sound"] or frames[-1][0] < 16.9:
                result["errors"].append("Sound or settlement unobserved")
        except Exception as exc:
            result["errors"].append(str(exc)[:340])
        finally:
            ctx.close()
            Path(video.path()).replace(target/f'{device}-clock.webm')
            (target/f'{device}-clock.json').write_text(json.dumps(result))
            print("Parallax",device,result.get('intervalMs'),result['errors'],flush=True)

        # A second pass measures the very different cost without screencasting.
        ctx = browser.new_context(**options)
        ctx.add_init_script(init)
        ctx.add_init_script('('+PROBE+')()')
        pg = ctx.new_page()
        trace = dict(device=device,errors=[])
        try:
            pg.goto(base.replace('arrival=play','arrival=skip'))
            pg.wait_for_selector('#atlas-shell:not([inert]) [data-district]', state='attached')
            pg.mouse.move(width*.64,height*.57)
            pg.mouse.wheel(0,-590)
            pg.wait_for_timeout(330)
            pg.keyboard.press('ArrowRight')
            pg.keyboard.press('d')
            pg.get_by_role('button',name='Replay The First Fire').click()
            pg.wait_for_selector('#first-fire[data-phase=playing]')
            pg.locator('#first-fire').wait_for(state='detached',timeout=25000)
            trace.update(pg.evaluate('measure'))
            frames=trace['frames']
            intervals=sorted(b[1]-a[1] for a,b in zip(frames,frames[1:]))
            trace['intervalMs']={str(q):intervals[math.ceil(len(intervals)*q)-1] for q in [.5,.95,.99]}
        except Exception as exc:
            trace['errors'].append(str(exc)[:260])
        finally:
            ctx.close()
            print('Parallax replay',device,trace.get('intervalMs'),trace['errors'],flush=True)
            (target/f'{device}-replay.json').write_text(json.dumps(trace))

        ctx = browser.new_context(**options)
        ctx.add_init_script(init)
        ctx.add_init_script('('+PROBE+')();window.hold=0')
        pg = ctx.new_page()
        errors = []
        pg.on("pageerror",lambda e:errors.append(str(e)[:220]))
        checks = []
        try:
            pg.goto(base)
            pg.wait_for_selector('#first-fire[data-phase=playing]', timeout=16000)
            for i,(when,key) in enumerate(TIMES):
                # Re-arm the preview independently if an overloaded runner
                # approaches the real 18 s timeout. Never extend the real clock.
                if pg.evaluate('performance.now()-measure.started') > 13000:
                    pg.reload()
                    pg.wait_for_selector('#first-fire[data-phase=playing]', timeout=16000)
                pg.evaluate('t=>window.hold=t',when)
                pg.wait_for_function('measure.frames.at(-1)?.[0]===hold',timeout=3000)
                file = f'parallax-{i:02d}-{device}.jpg'
                pg.screenshot(path=str(target/file),scale='css',type='jpeg',quality=92)
                actual = pg.evaluate('measure.frames.at(-1)[0]')
                if abs(actual-when) > .001:
                    raise AssertionError((actual,when))
                shots.append(dict(route='parallax-'+key, title=f'First Fire · {actual:g} s',
                                  device=device, path='index.html', file=file,
                                  requestSeconds=when, renderSeconds=actual,
                                  ready=not errors, errors=errors.copy()))
            pg.keyboard.press("Escape")
            for i,t in enumerate([1.53,5.44,7.7,10.25,12.7,17.3]):
                pg.evaluate('t=>window.hold=t',t)
                pg.keyboard.press('d')
                pg.get_by_role("button",name="Replay The First Fire").click(timeout=3800)
                pg.wait_for_function('measure.frames.at(-1)?.[0]===hold', timeout=3800)
                if i in (2,3,5):
                    pg.set_viewport_size(dict(width=height,height=width))
                    pg.evaluate("()=>{window.hold+=.01}")
                    pg.wait_for_function("measure.frames.at(-1)?.[0]===hold",timeout=3800)
                elapsed = pg.evaluate("""async ()=>{
                    const before=performance.now();
                    document.querySelector('#first-fire .ff-leave').click();
                    await new Promise(requestAnimationFrame);
                    if(window.FirstFire.active||!document.querySelector('#atlas-shell:not([inert]) [data-district]'))
                      throw Error('City controls missing after skip');
                    return performance.now()-before;
                }""")
                pg.set_viewport_size(dict(width=width,height=height))
                checks.append(dict(t=t,clickToNextRafMs=elapsed,rotated=i in (2,3,5)))
        except Exception as exc:
            errors.append(str(exc)[:300])
        finally:
            (target/f'{device}-skip.json').write_text(json.dumps(dict(errors=errors,checks=checks)))
            print("Parallax controlled",device,len(checks),errors,flush=True)
            ctx.close()

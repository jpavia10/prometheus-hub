"""Capture the existing atlas with a read-only artistic state. No private data."""
import json
from pathlib import Path


def capture(browser,port,args,shots,init):
    root=Path(args.out)
    trial=(Path(args.site)/"city-atlas/lantern/preview.mjs").exists()
    base=f'http://127.0.0.1:{port}/index.html?arrival=skip'
    for dev,w,h,dpr in [('phone',390,844,2),('ultrawide',3440,1440,1)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,
                                reduced_motion='reduce',service_workers='block',is_mobile=w<h,has_touch=w<h)
        ctx.add_init_script(init)
        pg=ctx.new_page()
        pg.set_default_timeout(9000)
        errors=[]
        checks=[]
        pg.on('pageerror',lambda e:errors.append(str(e)[:170]))
        try:
            pg.goto(base+('&hearth-light=dusk' if trial else ''))
            pg.wait_for_selector('#atlas-shell:not([inert]) [data-district]',state='attached')
            if trial:
                pg.wait_for_selector('.hl-grading')
            if w<h:
                for _ in range(7):
                    pg.keyboard.press('ArrowLeft')
            for scene in ['city','hearth-district','hearth']:
                if scene=='hearth-district':
                    pg.keyboard.press('d')
                    pg.locator('#rows button').filter(has_text='Hearth District').first.click()
                    pg.wait_for_selector('[data-pick=hearth]')
                if scene=='hearth':
                    pg.locator('[data-pick=hearth]').click()
                    pg.wait_for_selector('[data-entry=hearth]',state='attached')
                for variant in (['dawn','day','dusk','night','rain','snow'] if trial else ['baseline']):
                    if trial:
                        pg.select_option('.hl-grading',variant)
                        pg.wait_for_function("v=>document.querySelector('.hl-multiply')?.dataset.variant===v",arg=variant)
                        m=pg.evaluate("""scene=>{
                            const im=document.querySelector('#plates img'),r=im.getBoundingClientRect();
                            const [x,y,W,H]={city:[387,588,2896,1448],'hearth-district':[770,282,1774,887],hearth:[897,176,1774,887]}[scene];
                            const a=document.querySelector('.hl-windows');
                            const marker=document.querySelector('.hl-home');
                            const button=marker.hidden?document.querySelector('.hl-shortcut'):marker;
                            const b=button.getBoundingClientRect();
                            const h=document.querySelector('#hint').getBoundingClientRect();
                            const collides=[...document.querySelectorAll('.hl-strip,#rail')].some(node=>{
                              const r=node.getBoundingClientRect();
                              return r.width>0&&r.height>0&&r.top<h.bottom&&h.top<r.bottom&&r.left<h.right&&h.left<r.right;
                            });
                            return {collides,delta:Math.hypot(r.x+x*r.width/W-Number(a.dataset.x),r.y+y*r.height/H-Number(a.dataset.y)),
                              size:[a.width,a.height],button:[b.width,b.height],moving:document.querySelector('.hl-wind').getAnimations().length,
                              accessible:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===button};
                        }""",scene)
                        checks.append(dict(scene=scene,variant=variant,**m))
                        if m["collides"] or m["delta"]>1 or min(m["button"])<48 or m["moving"] or not m["accessible"]:
                            errors.append(f'{scene}/{variant} {m}')
                    file=f'hearth-{scene}-{variant}-{dev}.jpg'
                    pg.screenshot(path=str(root/file),type="jpeg",quality=87,scale="css")
                    shots.append(dict(device=dev,title=f'Hearth · {scene} / {variant}',path='index.html',file=file,
                                      route=f'light-{scene}-{variant}',ready=not errors,errors=errors.copy()))
            if trial:
                pg.keyboard.press('Escape')
                pg.wait_for_selector('[data-pick=hearth]')
                pg.keyboard.press('Escape')
                pg.wait_for_selector('[data-district]',state='attached')
                pg.locator('.hl-shortcut:visible, .hl-home:visible').first.click()
                pg.wait_for_selector('[data-entry=hearth]',state='attached')
                pg.locator('.hl-shortcut').click()
                pg.wait_for_url('**/pillars/hearth/')
                checks.append(dict(app=True))
        except Exception as exc:
            errors.append(str(exc)[:360])
        finally:
            (root/f'hearth-proof-{dev}.json').write_text(json.dumps(dict(checks=checks,errors=errors)))
            print('Hearth-light',dev,len(checks),errors[:3],flush=True)
            ctx.close()

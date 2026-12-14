"""Disposable V4.1 test. Mirror an exact public revision on loopback for the browser.
No fetch interception, private input or deployment. No generated media in Hub.
"""
from pathlib import Path
from hashlib import sha256
import json
import shutil
import urllib.request

REV = 'd0c0358806f3b7d8e56cd8ea98d302653364cb7d'
PREFIX = 'https://raw.githubusercontent.com/jpavia10/prometheus-media-worlds/'+REV+'/'
DIGEST = 'ad4a6a1a06d6586f41990c5f466b84a2b866e3e3986be6f55d89d594906c272f'


def stage(root):
    """Only stage inside an explicitly obtained disposable checkout."""
    root.mkdir(parents=True, exist_ok=False)
    def copy(relative, expected, limit):
        url=PREFIX+relative
        with urllib.request.urlopen(url,timeout=9) as stream:
            if stream.geturl()!=url:
                raise ValueError("unexpected redirect")
            data=stream.read(limit+1)
        if len(data)>limit or sha256(data).hexdigest()!=expected:
            raise ValueError('bad bytes for '+relative)
        (root/relative).write_bytes(data)
        return data
    pack=json.loads(copy('pack.json',DIGEST,16384))
    row=next(r for r in pack['assets'] if r['id']=='worlds/atlas-exterior-aether@1')
    (root/'a').mkdir()
    for v in row['variants']:
        copy('a/'+v['sha256']+'.webp',v['sha256'],v['bytes'])


def capture(browser,port,a,shots,init):
    root=Path(a.site)/'__prompacks/worlds'
    testing=(Path(a.site)/'tools/review/courtyard.mjs').is_file()
    if root.exists():
        raise ValueError('Use an unmodified checkout without a local mirror')
    report={'worlds':REV,'testing':testing,'observations':[],'errors':[]}
    errors=report['errors']
    if testing:
        try:
            stage(root)
        except Exception as error:
            errors.append('Worlds unavailable: '+str(error)[:120])
    for device,w,h,dpr in [('phone',390,844,2),('ultrawide',3440,1440,1)]:
        modes=['reference'] if not testing else ['study','tamper' if w<h else 'missing']
        for mode in modes:
            ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,
                service_workers='block',is_mobile=w<h,has_touch=w<h,reduced_motion='no-preference')
            ctx.add_init_script(init)
            pg=ctx.new_page()
            pg.set_default_timeout(12000)
            pg.on('pageerror',lambda exc: errors.append(str(exc)[:120]))
            touched={}
            try:
                if mode=='tamper':
                    for path in (root/'a').glob('*.webp'):
                        old=touched[path]=path.read_bytes()
                        path.write_bytes(old[:312]+bytes([old[312]^1])+old[313:])
                elif mode=='missing' and (root/'pack.json').exists():
                    touched[root/'pack.json']=(root/'pack.json').read_bytes()
                    (root/'pack.json').unlink()
                intro='play' if mode=='study' else 'skip'
                pg.goto(f'http://127.0.0.1:{port}/index.html?arrival={intro}&hearth-light=dusk&worlds-trial=aether')
                if intro=='play':
                    pg.wait_for_selector('#first-fire[data-phase=playing]')
                    trace=pg.evaluate('''()=>new Promise(resolve=>{
                        let latest=null;const start=performance.now();
                        const step=()=>{
                            const node=document.querySelector('#hl-field');
                            const opacity=node?Number(getComputedStyle(node).opacity):null;
                            const canvas=document.querySelector('#first-fire canvas');
                            if(!canvas||performance.now()-start>23000){
                              resolve({latest,opacity,elapsedMs:performance.now()-start});return;
                            }
                            latest={canvas:Number(getComputedStyle(canvas).opacity),grade:opacity};
                            requestAnimationFrame(step);
                        };step();
                    })''')
                    report.setdefault('handoff',{})[device]=trace
                    pg.wait_for_function("!document.querySelector('#first-fire')&&getComputedStyle(document.querySelector('#hl-field')).opacity==='1'")
                    if trace['latest']['grade']!=0 or trace['opacity'] is None or trace['opacity']>.1:
                        errors.append(device+' grade discontinuity '+str(trace))
                pg.wait_for_selector('#atlas-shell:not([inert]) [data-district]',state='attached')
                if testing:
                    pg.wait_for_selector('.hl-grading')
                assert not pg.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('__prompacks'))")
                pg.keyboard.press('d')
                pg.locator('#rows button').filter(has_text='Sanctum').first.click()
                pg.wait_for_selector('[data-pick=aether]')
                if testing:
                    pg.wait_for_function("['ready','fallback'].includes(document.documentElement.dataset.aetherStudy)")
                pg.locator('[data-pick=aether]').click()
                pg.wait_for_selector('[data-entry=aether]',state='attached')
                def shot(key):
                    file='courtyard-'+key+'-'+device+'.jpg'
                    pg.screenshot(path=str(Path(a.out)/file),type='jpeg',quality=94,scale='css')
                    shots.append(dict(device=device,title='Aether · '+key,path='index.html',file=file,
                                      route='courtyard-'+key,ready=not errors,errors=errors.copy()))
                meta=pg.evaluate("""()=>{
                    const image=document.querySelector('#plates img'),r=image.getBoundingClientRect();
                    const x=r.left+r.width*770/1774,y=r.top+r.height*699/887;
                    return {trial:document.documentElement.dataset.aetherStudy||'reference',source:image.src.startsWith('blob:')?'worlds':'interim',
                        width:image.naturalWidth,height:image.naturalHeight,anchor:[x,y],onScreen:x>=0&&y>=0&&x<=innerWidth&&y<=innerHeight,
                        full:r.x<1&&r.y<1&&r.right>=innerWidth-1&&r.bottom>=innerHeight-1,
                        mirror:performance.getEntriesByType('resource').filter(e=>e.name.includes('__prompacks')).map(e=>[new URL(e.name).pathname,e.transferSize])};
                }""")
                report['observations'].append(dict(device=device,mode=mode,**meta))
                if not (meta['full'] and meta['onScreen'] and (meta['source']=='worlds')==(mode=='study')):
                    errors.append(device+' / '+mode+' unexpected camera or variant '+str(meta)[:220])
                if mode in ['reference','study']:
                    shot('facade')
                    pg.locator('[data-entry=aether]').click()
                    pg.wait_for_selector('#out')
                    pg.wait_for_timeout(1150)
                    shot('cabinet')
                    pg.keyboard.press('Escape')
                    pg.wait_for_selector('#out',state='hidden')
                    pg.wait_for_timeout(950)
                    pg.keyboard.press('Escape')
                    pg.wait_for_selector('[data-pick=aether]')
                    pg.keyboard.press('Escape')
                    pg.wait_for_selector('[data-district]',state='attached')
                    if testing:
                        pg.wait_for_function("!document.documentElement.dataset.aetherStudy")
                        pg.wait_for_selector('.hl-grading')
                else:
                    shot(mode+'-fallback')
            except Exception as exc:
                errors.append(device+' / '+mode+' '+str(exc)[:240])
            finally:
                ctx.close()
                for file,data in touched.items():
                    file.write_bytes(data)
    if testing and root.exists():
        shutil.rmtree(root)
    (Path(a.out)/'courtyard.json').write_text(json.dumps(report,indent=1))
    print('Courtyard',len(report['observations']),errors,flush=True)

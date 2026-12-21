"""Full-motion atlas geometry, real Chromium, including a high-DPI splash.
Run against a checkout served over HTTP or the deployed app.
python3 tools/review/city_camera.py https://jpavia10.github.io/prometheus-hub/
"""
import json,sys
from playwright.sync_api import sync_playwright

MONITOR = """(() => {
  const m=window.__cameraProof={frames:0,transitionFrames:0,errors:[],introFrames:0,introErrors:[],handoffFrames:0,handoffErrors:[]};
  const add=(a,x)=>{if(a.length<8)a.push(x)};
  const orig=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
    if(this.canvas.closest('#first-fire')&&im instanceof HTMLImageElement&&
       im.classList.contains('plane')&&args.length===4){
      m.introFrames++;
      const [x,y,w,h]=args,W=this.canvas.width,H=this.canvas.height;
      if(x>1||y>1||x+w<W-1||y+h<H-1)add(m.introErrors,{x,y,w,h,W,H});
      const alpha=Number.parseFloat(this.canvas.style.opacity);
      if(alpha>.03&&alpha<.40){
        m.handoffFrames++;
        const live=im.getBoundingClientRect(),screen=this.canvas.getBoundingClientRect();
        const sx=W/screen.width,sy=H/screen.height;
        const expected=[(live.left-screen.left)*sx,(live.top-screen.top)*sy,live.width*sx,live.height*sy];
        const actual=[x,y,w,h];
        if(actual.some((n,i)=>Math.abs(n-expected[i])>3))add(m.handoffErrors,{actual,expected,alpha});
      }
    }
    return orig.call(this,im,...args);
  };
  const sample=()=>{
    if(!document.querySelector('#atlas-shell:not([inert])'))return;
    const world=document.querySelector('#world');
    if(!world)return;
    const rect=world.getBoundingClientRect(),W=rect.width,H=rect.height;
    if(!W||!H)return;
    m.frames++;
    if(world.classList.contains('depart')){
      m.transitionFrames++;
      // The moving paintings now live above the stationary atlas. Check
      // both layers, including the extents of each transformed flight.
      const flight=world.querySelector('[data-flight]');
      const moving=flight?[...flight.children].filter(node=>node.firstElementChild?.matches('img,canvas')&&
        Number(getComputedStyle(node).opacity)>.02):[];
      const plates=[...document.querySelectorAll('#plates .plane')].filter(el=>Number(getComputedStyle(el).opacity)>.02);
      if((flight?moving:plates).length===2)m.overlapFrames=(m.overlapFrames||0)+1;
      for(const plane of moving){
        const im=plane.firstElementChild, box=im.getBoundingClientRect();
        const ready=im.tagName==='CANVAS'?im.width&&im.height:im.naturalWidth;
        if(!ready||box.left>rect.left+1.5||box.top>rect.top+1.5||
          box.right<rect.right-1.5||box.bottom<rect.bottom-1.5)
          add(m.errors,{scene:flight.dataset.flight,box:box.toJSON(),W,H});
      }
    }
    for(const el of document.querySelectorAll('#plates .plane')){
      const style=getComputedStyle(el);
      if(Number(style.opacity)<.02||!el.naturalWidth)continue;
      const inv=new DOMMatrix(style.transform).inverse();
      for(const [x,y] of [[0,0],[W,0],[0,H],[W,H]]){
        const p=inv.transformPoint(new DOMPoint(x,y));
        if(p.x< -1.5||p.y< -1.5||p.x>el.width+1.5||p.y>el.height+1.5)
          add(m.errors,{scene:el.src.split('/').pop(),point:[p.x,p.y],W,H,transform:style.transform});
      }
    }
  };
  window.__sampleCamera=sample;
  function frame(){if(!m.paused)sample();requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
  new MutationObserver(records=>{if(!m.paused&&records.some(r=>r.target instanceof Element&&r.target.matches('#plates .plane')))sample()}).observe(document,{subtree:true,attributes:true,attributeFilter:['style']});
})()"""
def verify(browser,url):
    url=url.rstrip('/')+'/'
    summary=[]
    for w,h,dpr,all_districts in [(390,844,2.5,True),(844,390,1.5,False),(3440,1440,1,False)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=w<900,reduced_motion='no-preference',service_workers='block')
        pg=ctx.new_page();errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 and '/city-atlas/' in r.url else None)
        pg.add_init_script(MONITOR)
        try:
            pg.bring_to_front()
            pg.goto(url+'?arrival=skip',wait_until='load')
            pg.locator('#atlas-shell:not([inert])').wait_for(timeout=20000)
            def state(place,pillar=None):
                pg.wait_for_function('s=>history.state?.place===s[0]&&history.state?.pillar===s[1]&&!document.querySelector("#world.depart")',arg=[place,pillar],timeout=15000)
            def matrix():
                return pg.evaluate("""() => {const im=document.querySelector('#plates .plane');const t=new DOMMatrix(getComputedStyle(im).transform);return {s:t.a,x:t.e,y:t.f,w:im.width,h:im.height,W:innerWidth,H:innerHeight};}""")
            state('city')
            # Scroll down repeatedly: portrait must never shrink to a strip.
            pg.mouse.move(w*.5,h*.5)
            for _ in range(5):pg.mouse.wheel(0,1000)
            pg.wait_for_timeout(250)
            m=matrix();floor=max(w/m['w'],h/m['h'])
            assert abs(m['s']-floor)<.002,m
            # A genuine horizontal drag must reveal another part of the panorama.
            if w<h:
                pg.mouse.move(w*.82,h*.5);pg.mouse.down();pg.mouse.move(w*.18,h*.5,steps=12);pg.mouse.up()
                pg.wait_for_timeout(100);n=matrix();assert abs(n['x']-m['x'])>50,(m,n)
                # Pinch out then in using real Chromium touch input.
                session=ctx.new_cdp_session(pg)
                def touch(typ,pts):
                    session.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
                touch('touchStart',[(w*.4,h*.5),(w*.6,h*.5)])
                touch('touchMove',[(w*.2,h*.5),(w*.8,h*.5)])
                touch('touchEnd',[]);pg.wait_for_timeout(100)
                assert matrix()['s']>floor*1.2,matrix()
                touch('touchStart',[(w*.2,h*.5),(w*.8,h*.5)])
                touch('touchMove',[(w*.44,h*.5),(w*.56,h*.5)])
                touch('touchEnd',[]);pg.wait_for_timeout(100)
                assert abs(matrix()['s']-floor)<.002,matrix()
            pg.keyboard.press('0');pg.wait_for_timeout(800)
            atlas=pg.evaluate("async()=>await(await fetch('city-atlas/atlas.json')).json()")
            # Direct visible district title click, not just directory traversal.
            visible=pg.evaluate("""()=>[...document.querySelectorAll('[data-district]')].find(b=>{let r=b.getBoundingClientRect();return !b.hidden&&r.left>=0&&r.right<=innerWidth&&r.top>50&&r.bottom<innerHeight-50})?.dataset.district""")
            if not visible:
                # Find a visible landmark on portrait by panning the city.
                for _ in range(18):
                    pg.keyboard.press('ArrowRight')
                    visible=pg.evaluate("""()=>[...document.querySelectorAll('[data-district]')].find(b=>{let r=b.getBoundingClientRect();return !b.hidden&&r.left>=0&&r.right<=innerWidth&&r.top>50&&r.bottom<innerHeight-50})?.dataset.district""")
                    if visible:break
            assert visible,'No reachable district title'
            pg.locator(f'[data-district="{visible}"]').click();state(visible)
            pg.keyboard.press('Escape');state('city')
            districts=atlas['districts'] if all_districts else [next(d for d in atlas['districts'] if d['id']==visible)]
            for d in districts:
                pg.keyboard.press('d');pg.locator('#rows button.section').filter(has_text=d['name']).first.click();state(d['id'])
                # One representative exterior in each district, full motion forward/reverse.
                pid=d['pillars'][0]
                pg.locator(f'#rail [data-pick="{pid}"]').click();state(d['id'],pid)
                pg.keyboard.press('Escape');state(d['id'])
                pg.keyboard.press('Escape');state('city')
            if w<h:
                pg.evaluate('window.__cameraProof.paused=true')
                pg.set_viewport_size({'width':h,'height':w});pg.wait_for_timeout(400)
                pg.evaluate('window.__cameraProof.paused=false;window.__sampleCamera()')
                pg.evaluate('window.__cameraProof.paused=true')
                pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(400)
                pg.evaluate('window.__cameraProof.paused=false;window.__sampleCamera()')
            m=pg.evaluate('window.__cameraProof')
            assert m['transitionFrames']>12 and m.get('overlapFrames',0)>0 and not m['errors'] and not errors,({'viewport':[w,h],'monitor':m},errors)
            summary.append({'viewport':[w,h],'full_motion_frames':m['transitionFrames'],'districts':len(districts),'coverage_failures':0})
            # Fresh high-DPI intro, real city frames must cover canvas at every instant.
            if w<h:
                pg.goto(url+'?arrival=play',wait_until='load')
                pg.locator('#first-fire[data-phase=playing]').wait_for(timeout=20000)
                pg.locator('#first-fire').wait_for(state='detached',timeout=25000)
                m=pg.evaluate('window.__cameraProof')
                assert m['introFrames']>3 and m['handoffFrames']>0 and not m['introErrors'] and not m['handoffErrors'] and not errors,(m,errors)
                summary[-1]['intro_frames']=m['introFrames']
                summary[-1]['aligned_handoff_frames']=m['handoffFrames']
        finally:ctx.close()
    return summary

if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch()
        try:print(json.dumps(verify(b,sys.argv[1]),indent=2),flush=True)
        finally:b.close()

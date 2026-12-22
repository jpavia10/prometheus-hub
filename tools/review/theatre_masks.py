"""Measure the painted difference inside and outside each opening, in a clean browser."""
from io import BytesIO
from PIL import Image
from living_city import ROOT,WORLDS,Handler,ThreadingHTTPServer,capture,json,os,partial,sync_playwright,threading
# Hand-selected checks independent of the mask geometry. The two water points
# in Mythos are within the same shoreline. One is an occluding rock.
POINTS={
    "mythos":((335,185),(477,270),(1111,525),(1221,516)),
    "games":((921,179),(557,159),(1312,452),(1118,517)),
    "piano":((503,146),(396,214),None,None),
    "dionysia":((542,177),(755,267),None,None),
    "calliope":((1102,87),(1280,205),(1404,526),(1532,567)),
    "orpheus":((1492,254),(1356,300),(1566,539),(1497,447))
}

def measure(page,record):
    def read():
        return Image.open(BytesIO(page.screenshot())).convert("RGB")
    page.evaluate("document.fonts.ready")
    # The two pictures compare only the apertures if nothing else changed between them. The room may still be settling (a sharper picture
    # arriving, a pan ending, a label appearing), and on a slow runner that was counted as light "outside" the glass. So look again
    # afterwards with the apertures back: unless that is the first picture exactly, the pair is thrown away and taken again.
    for _ in range(12):
        first=read()
        page.evaluate("document.querySelector('#apertures').style.visibility='hidden'")
        second=read()
        page.evaluate("document.querySelector('#apertures').style.visibility=''")
        if read().tobytes()==first.tobytes(): break
        page.wait_for_timeout(250)
    else: raise AssertionError("the room never held still")
    # Sample real display pixels on a regular grid. A small guard band
    # excludes antialiasing on the exact edge at fractional scales.
    delta=[]
    for y in range(4,first.height-4,9):
        for x in range(4,first.width-4,9):
            if max(abs(a-b) for a,b in zip(first.getpixel((x,y)),second.getpixel((x,y))))>8:
                delta.append([x,y])
    outside=page.evaluate("""([d,points])=>{
        const rect=document.querySelector('#art').getBoundingClientRect();
        const path=new Path2D(d),c=document.createElement('canvas').getContext('2d');
        c.lineWidth=6;
        return points.filter(([x,y])=>{
           const u=(x+.5-rect.left)*1774/rect.width,v=(y+.5-rect.top)*887/rect.height;
           return !c.isPointInPath(path,u,v)&&!c.isPointInStroke(path,u,v);
        }).length;
    }""",[record['openings'],delta])
    assert len(delta)>20 and not outside,(len(delta),outside)
    return len(delta)

def check(browser,url):
    ctx=browser.new_context(viewport=dict(width=1440,height=900),reduced_motion="reduce",service_workers="block")
    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    q=ctx.new_page()
    q.set_default_timeout(14000)
    errors=[]
    q.on("pageerror",lambda e:errors.append(str(e)))
    catalog=json.loads((WORLDS/'pack.json').read_text())
    mask=next(a for a in catalog['assets'] if a['id']=='worlds/interior-cues@2')['variants'][0]
    rows=json.loads((WORLDS/'a'/(mask['sha256']+'.json')).read_text())['rooms']
    for room,(sky,wall,pool,dry) in POINTS.items():
        q.goto(url+'city-atlas/interiors/?room='+room+'&light=rain')
        q.wait_for_selector('#room[data-world="active"]')
        if room=="mythos":
            q.locator("#options").click()
            q.locator("#story").select_option("storm")
        q.wait_for_function("""()=>!document.querySelector('#clouds').hidden&&
            document.querySelector('#weather').width>1&&document.querySelector('#effects').dataset.motion==='off'""")
        assert q.evaluate("""async ([id,r,sky,wall,pool,dry])=>{
            const {getSceneProfile}=await import('../atmosphere/catalog.mjs');
            const {clipWater}=await import('../atmosphere/compositor.mjs');
            const {describeRoom}=await import('./registry.mjs');
            const {mask}=describeRoom(id,getSceneProfile('interior:'+id),r);
            const canvas=document.createElement('canvas');canvas.width=1774;canvas.height=887;
            const c=canvas.getContext("2d",{willReadFrequently:true}),path=new Path2D(r.openings);
            if(!c.isPointInPath(path,...sky)||c.isPointInPath(path,...wall))return false;
            if(pool){
                if(!clipWater(c,mask,true))return false;
                c.fillRect(0,0,1774,887);
                const painted=p=>c.getImageData(...p,1,1).data[3]===255;
                if(!painted(pool)||painted(dry))return false;
            }
            return document.querySelector('#clouds').getAnimations().length===0&&
              document.querySelector('#weather').getAnimations().length===0;
        }""",[room,rows[room],sky,wall,pool,dry]),room
        q.locator('#quiet').click()
        capture(q,"rain-"+room)
        samples=[measure(q,rows[room])]
        q.keyboard.press("+")
        q.keyboard.press("ArrowLeft" if sky[0]<887 else "ArrowRight")
        samples.append(measure(q,rows[room]))
        if room=="mythos":
            q.set_viewport_size(dict(width=390,height=844))
            for _ in range(8):q.keyboard.press('ArrowLeft')
            q.wait_for_timeout(200)
            samples.append(measure(q,rows[room]))
            q.set_viewport_size(dict(width=3440,height=1440))
            q.wait_for_timeout(250)
            samples.append(measure(q,rows[room]))
            q.set_viewport_size(dict(width=1440,height=900))
        print("PASS",room,samples,"changed samples, zero outside")
    assert not errors,errors
    ctx.close()

if __name__=="__main__":
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--enable-unsafe-swiftshader'])
            try:check(b,'http://127.0.0.1:%d/'%srv.server_port)
            finally:b.close()
    finally:srv.shutdown();srv.server_close()

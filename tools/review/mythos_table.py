"""Run with MYTHOS_FIXTURE pointing to three pinned, unmodified R33 files.
Only the stage, pure engine and cue registry are used. Never open a real save."""
import hashlib
from living_city import ROOT,Handler,Path,ThreadingHTTPServer,capture,json,os,partial,sync_playwright,threading
PINS={
 'table-engine.js':'1530bd717d5fa6e7fe795923942c6ce2dacb55bf3219cd53dc8831bf245b3137',
 'table-stage.js':'52ef2be9cb14da28983bf2bf045aeff058e6280cf48d3bf63c24d2151e40a9c2',
 'capabilities.json':'e87b7e9808c5541ea28c878348d9657c7d361d63ab7a59bc65d4423fcc21f814'
}

def review(b,root,fixture,w,h):
    ctx=b.new_context(viewport=dict(width=w,height=h),service_workers="block",
        reduced_motion="reduce" if w<1000 else "no-preference",timezone_id="Pacific/Honolulu",has_touch=w<950)
    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(root) else r.abort())
    q=ctx.new_page()
    q.set_default_timeout(12500)
    errors=[]
    q.on('pageerror',lambda e:errors.append(str(e)))
    q.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    q.goto(root+'city-atlas/interiors/?room=mythos&light=snow')
    q.wait_for_selector('#room[data-world="active"]')
    def scene(phase,weather):
        q.wait_for_function("""([p,w])=>{
          const s=PrometheusRuntime.world.snapshot();
          return s.zone==="UTC"&&s.source==="fictional"&&s.timeMode==="fictional"&&
            s.phase===p&&s.weather===w&&s.observedAtMs===null&&
            document.querySelector("#weather").hidden===(w==="clear");
        }""",arg=[phase,weather])
        if weather!='clear':
            assert q.evaluate('''()=>document.querySelector("#weather").width>1 &&
              document.querySelector("#apertures").style.clipPath.startsWith("path(")''')
        if phase=="night" and weather=="clear":
            q.wait_for_function("document.querySelector('#clouds').hidden")
        else:
            q.wait_for_function("!document.querySelector('#clouds').hidden")
            assert q.evaluate("document.querySelector('#clouds').width<=576")
            if w<1000:assert q.evaluate("!document.querySelector('#clouds').getAnimations().length")
        if w<1000:assert q.evaluate("!PrometheusRuntime.world.snapshot().motionAllowed")
    scene('night','clear')
    assert q.evaluate('PK_ATMOSPHERE.getCapabilities().presets.length')==7
    for value,phase,wx in [('storm','night','rain'),('dawn','dawn','clear'),('snow','day','snow'),('','night','clear')]:
        q.locator('#options').click()
        assert q.locator("#story").is_visible()
        assert q.evaluate("document.querySelector('#gallery').scrollWidth<=document.querySelector('#gallery').clientWidth+1")
        q.locator('#story').select_option(value)
        scene(phase,wx)
        assert q.evaluate('document.activeElement.id')=='options'
    q.locator('#objects button',has_text='Call rain').click()
    scene('night','rain')
    for name in ('table-engine.js','table-stage.js'):
        q.add_script_tag(path=str(fixture/name))
    ctx.set_offline(True)
    initial=q.evaluate("JSON.stringify(localStorage)")
    assert q.evaluate("""reg=>{
      const M=window.MYTHOS_WORLD,S=window.MYTHOS_STAGE;
      S.attach(document.createElement('div'));
      const now='2026-12-15T10:00:00.000Z';
      let w=M.createWorld({id:'w-ast',name:'Lantern',seed:3,now}).world;
      const track={id:'tk-dawn',name:'Weather',kind:'cycle',every:1,
        states:['dawn','storm','snow','night'].map(preset=>({name:preset,cues:[{cue:'atmosphere.scene',params:{preset,intensity:.45}}]}))};
      w=M.define(w,w.rev,{op:'addTrack',item:track},{now,registry:reg}).world;
      const show=()=>{
        const serial=JSON.stringify(w);
        const cues=M.present(w,null,reg,{providers:S.providers()}).cues;
        S.play(cues,{fresh:false});
        if(serial!==JSON.stringify(w)||!M.validateWorld(w).ok)throw Error("Presentation changed the world");
        return cues[0].params.preset;
      };
      let proposal;
      window.exercise={
        show,preview:()=>{proposal=M.step(w,'wait');return w.rev;},
        reject:()=>{proposal=null;return w.rev;},
        stale:()=>M.commit(w,w.rev-1,proposal,{now}).ok,
        accept:()=>{w=M.commit(w,w.rev,proposal,{now}).world;return show();},
        undo:()=>{w=M.undo(w,w.rev,{now}).world;return show();},
        restore:()=>{w=M.importWorld(JSON.stringify(M.exportWorld(w)),{id:w.id}).world;return show();},
        absent:()=>M.present(w,null,reg,{providers:[]}).cues[0].provider
      };
      return S.providers();
    }""",json.loads((fixture/'capabilities.json').read_text()))==['carbon']
    assert q.evaluate('exercise.show()')=='dawn'
    scene('dawn','clear')
    assert q.evaluate("exercise.preview()===exercise.reject()")
    scene('dawn','clear')
    assert not q.evaluate("exercise.preview();exercise.stale()")
    scene('dawn','clear')
    for label,phase,wx in [('storm','night','rain'),('snow','day','snow'),('night','night','clear')]:
        q.evaluate('exercise.preview()')
        assert q.evaluate("exercise.accept()")==label
        scene(phase,wx)
        assert q.evaluate('PrometheusRuntime.world.snapshot().intensity<=0.45')
        if label=='storm':
            q.wait_for_timeout(300)
            capture(q,"table-storm-"+str(w))
            assert q.evaluate("document.querySelector('#line').textContent.includes('Night rain')")
    assert q.evaluate("exercise.undo()")=="snow"
    assert q.evaluate("exercise.restore()")=="snow"
    scene('day','snow')
    q.evaluate("MYTHOS_STAGE.release()")
    scene('night','rain')
    q.evaluate("MYTHOS_STAGE.resume()")
    scene('day','snow')
    assert q.evaluate("exercise.absent()")=="mythos"
    assert q.evaluate("JSON.stringify(localStorage)")==initial
    assert not errors,errors
    print('PASS',w,h,'gallery, R33 preview, rejection, stale write, 3 accepted turns, undo, export/import, release, resume and fallback')
    ctx.close()

if __name__=="__main__":
    fixture=Path(os.environ["MYTHOS_FIXTURE"]).resolve()
    for name,h in PINS.items():
        if hashlib.sha256((fixture/name).read_bytes()).hexdigest()!=h:raise ValueError("Unpinned R33 fixture "+name)
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--enable-unsafe-swiftshader'])
            try:
                for size in [(390,844),(844,390),(1440,900),(3440,1440)]:
                    review(b,'http://127.0.0.1:%d/'%srv.server_port,fixture,*size)
            finally:b.close()
    finally:srv.shutdown();srv.server_close()

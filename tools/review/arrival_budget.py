"""Measure cold and repeat city access and Skip separately from film frame times.

python3 tools/review/arrival_budget.py --out /tmp/fire-budget.json
Local Chromium emulation only. This isolates transport and decoding from the
service worker install. atlas_pack.py --verify covers the installed shell.
"""
import argparse
import json
import math
from pathlib import Path
import statistics
import threading
from playwright.sync_api import sync_playwright
from atlas_pack import server

PROBE="""() => {
  const m=window.sample={};
  const clock=()=>performance.now();
  const observe=new MutationObserver(()=>{
    if(document.querySelector('#atlas-shell:not([inert]) [data-district]'))m.city??=clock();
    const film=document.getElementById('first-fire');
    if(film)m.exitAvailable??=clock();
    if(film?.dataset.phase==='playing')m.start??=clock();
    if(film?.dataset.buffered==='yes')m.buffered??=clock();
    if(m.exitAvailable&&!film){
      m.closed=clock();
      m.restored=document.activeElement.id==='world'&&document.querySelectorAll('[data-district]').length===9;
      m.marked=localStorage.getItem('prometheus.atlas.firstFire.v2')==='1';
      observe.disconnect();
    }
  });
  observe.observe(document,{subtree:true,childList:true,attributes:true});
  document.addEventListener('click',e=>{
    if(e.target.closest('.ff-leave'))m.input=e.timeStamp;
  },true);
}"""


def run(browser,url,n):
    trials=[]
    for index in range(n):
        ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,
                                is_mobile=True,has_touch=True,service_workers='block')
        pg=ctx.new_page()
        errors=[]
        pg.on('pageerror',lambda exc:errors.append(str(exc)[:180]))
        cdp=ctx.new_cdp_session(pg)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions',dict(offline=False,latency=100,
                 downloadThroughput=1250000,uploadThroughput=250000,connectionType='cellular4g'))
        cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
        pg.add_init_script('('+PROBE+')()')
        for mode in ['cold','repeat']:
            pg.goto(url,wait_until='domcontentloaded')
            pg.wait_for_function('sample.exitAvailable',timeout=15000)
            if index==0 and mode=='cold':
                # Let one entire film play on the shaped connection.
                pg.wait_for_function('sample.closed',timeout=29000)
            else:
                if mode=='repeat':
                    pg.wait_for_function('sample.start||sample.closed',timeout=6500)
                if not pg.evaluate('!!sample.closed'):
                    pg.locator('.ff-leave').tap(timeout=5000)
                pg.wait_for_function('sample.closed',timeout=4000)
            row=pg.evaluate("""()=>({...sample,
              transfer:performance.getEntriesByType('resource').reduce((n,v)=>n+v.transferSize,0),
              count:performance.getEntriesByType('resource').length})""")
            if 'input' in row:
                row['skipMs']=row['closed']-row['input']
            row.update(run=index+1,mode=mode)
            trials.append(row)
            print(mode,index+1,round(row['city']),round(row.get('skipMs',-1),1),row.get('marked'),flush=True)
            if not row['restored'] or errors:
                raise RuntimeError((row,errors))
        ctx.close()
    return trials


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--runs',type=int,default=10)
    args=parser.parse_args()
    with server('.') as srv, sync_playwright() as p:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        b=p.chromium.launch()
        rows=run(b,f'http://127.0.0.1:{srv.server_port}/?arrival=play',args.runs)
        b.close()
        srv.shutdown()
    summary={}
    for mode in ('cold','repeat'):
        for key in ('city','exitAvailable','skipMs'):
            samples=sorted(r[key] for r in rows if r['mode']==mode and key in r)
            if samples:
                summary[mode+' '+key]=dict(n=len(samples),median=statistics.median(samples),
                                           p95=samples[math.ceil(len(samples)*.95)-1])
    print(summary)
    args.out.write_text(json.dumps(dict(rows=rows,summary=summary),indent=1))

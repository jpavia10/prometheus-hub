import sys,json,base64,io
from PIL import Image
from playwright.sync_api import sync_playwright
def run(jobs,show=None):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--ignore-gpu-blocklist','--js-flags=--max-old-space-size=5000']); q=b.new_page(); q.on('pageerror',lambda e:print('ERR',str(e)[:300])); q.on('console',lambda m:print('LOG',m.text[:200]) if m.type=='error' else None)
        q.goto('http://127.0.0.1:8398/booth.html'); q.wait_for_function('window.ok'); R=[]
        q.set_default_timeout(400000)
        for n,o in jobs:
            L=q.evaluate('(n)=>load(n)',n)
            if isinstance(L,list): print(n,[tuple(x) for x in L][:14])
            r=q.evaluate('([n,o])=>shoot(n,o)',[n,o]); print(n,o,r['H'],r['W'],r['items'],flush=True); R.append([Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA') for d in r['out']])
        b.close(); return R
if __name__=='__main__':
    J=[(a.split(':')[0],json.loads(a.split(':',1)[1]) if ':' in a else {}) for a in sys.argv[2:]]; R=run(J); S=Image.new('RGB',(len(R)*400,800),(70,90,60))
    for i,(n,c) in enumerate(R):
        for j,m in enumerate((c,n)): m=m.resize((400,400),Image.LANCZOS); S.paste(m,(i*400,j*400),m)
    S.save(sys.argv[1],quality=88)

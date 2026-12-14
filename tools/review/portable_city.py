"""Build the portable review edition. No deploy step or account is required.

Use the Hub's code, city and coordinate system with the verified standard tier
from a sibling Worlds checkout. No application directory or user data is copied.
App and classic deck links open the corresponding public site separately.
"""
import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
LIVE = 'https://jpavia10.github.io/prometheus-hub/'


def text(path):
    return (ROOT/path).read_text(encoding='utf8')


def edit(source, before, after):
    if source.count(before) != 1:
        raise ValueError(f'Recheck portable adapter at {before!r}')
    return source.replace(before, after)


def javascript(source):
    if '</script' in source.lower():
        raise ValueError('Unsafe script boundary')
    return '<script>\n'+source+'\n</script>\n'


def build(pack, out):
    if out.resolve().is_relative_to(ROOT) or out.suffix != '.html':
        raise ValueError('Write the standalone HTML outside the source checkout')
    catalog=json.loads(text('kit/media/manifest.json'))
    rows=[a for a in catalog['assets'] if a['id'].startswith('worlds/remaster-')]
    packed={a['id']:a for a in json.loads((pack/'pack.json').read_text())['assets']}
    digest=sha256(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    if len(rows)!=51 or f"const pin='{digest}'" not in text('city-atlas/restoration.mjs'):
        raise ValueError('The Hub manifest is not the reviewed revision')
    data=[]
    def blob(name,mime,raw):
        if not re.fullmatch('[a-z0-9-]+',name) or mime not in ('image/webp','image/jpeg'):
            raise ValueError(name)
        data.append(f'<script type="{mime}" id="art-{name}">'+base64.b64encode(raw).decode()+'</script>')
    atlas=json.loads(text('city-atlas/atlas.json'))
    blob('city','image/jpeg',(ROOT/atlas['city']['image']).read_bytes())
    rooms={r['id'] for r in atlas['districts']}|set(atlas['pillars'])
    for row in rows:
        if row['access']!='public' or packed.get(row['id'])!=row:
            raise ValueError('Worlds mismatch at '+row['id'])
        key=row['atlas']['id']
        rooms.remove(key)
        v=next(v for v in row['variants'] if v['quality']=='standard')
        path=pack/'a'/(v['sha256']+('.webp' if row['mime']=='image/webp' else '.jpg'))
        raw=path.read_bytes()
        if sha256(raw).hexdigest()!=v['sha256'] or len(raw)!=v['bytes']:
            raise ValueError('Corrupt painting '+key)
        blob(key,row['mime'],raw)
    if rooms:
        raise ValueError('Missing '+str(rooms))
    for p in atlas['pillars'].values():
        if p['route'] and p['route'].startswith('pillars/'):
            p['route']=LIVE+p['route']
        if p['route'] and not p['route'].startswith('https://jpavia10.github.io/'):
            raise ValueError('Unexpected destination')
    ff='city-atlas/first-fire/'
    layers='bronze gate glints title origin titan world opal arcade'.split()
    for name in layers:
        blob('film-'+name,'image/webp',(ROOT/ff/(name+'.webp')).read_bytes())
    setup="""
    const review=(()=>{
      const urls=new Map();
      function url(id){
        if(!urls.has(id)){
          const el=document.getElementById('art-'+id), bytes=atob(el.textContent.trim());
          const raw=new Uint8Array(bytes.length);
          for(let i=0;i<bytes.length;i++)raw[i]=bytes.charCodeAt(i);
          urls.set(id,URL.createObjectURL(new Blob([raw],{type:el.type})));
          el.remove();
        }
        return urls.get(id);
      }
      const code=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
      const launch=href=>window.open(new URL(href,'https://jpavia10.github.io/prometheus-hub/').href,'_blank','noopener,noreferrer');
      return {url,code,launch};
    })();
    """
    # Keep the same worker, renderer, lock boot signal and manual replay path.
    setup+='window.FirstFireBundle={};\n'
    setup+='for(const key of '+json.dumps(layers)+')Object.defineProperty(FirstFireBundle,key,{get:()=>review.url("film-"+key)});\n'
    setup+='FirstFireBundle.synth=review.code('+json.dumps(text(ff+'score.js'))+');\n'
    src='city-atlas/lantern/'
    setup+='review.masks=review.code('+json.dumps(text(src+'masks.mjs'))+');\n'
    for name,prev in [('light','masks'),('preview','light')]:
        module=json.dumps(text(src+name+'.mjs'))
        setup+=f'review.{name}=review.code('+edit(module,'./'+prev+'.mjs','"+review.'+prev+'+"')+');\n'
    viewer=text('city-atlas/viewer.js')
    a=viewer.index('const get=async path')
    b=viewer.index('const $=s=>',a)
    viewer=viewer[:a]+'const atlas='+json.dumps(atlas)+',seals='+json.dumps(json.loads(text('city-atlas/seals.json')))+';\n'+viewer[b:]
    viewer=edit(viewer,'studyURL:images[k]','studyURL:review.url(k)')
    viewer=edit(viewer,"import('./lantern/preview.mjs')",'import(review.preview)')
    viewer=edit(viewer,".get('hearth-light');",".get('hearth-light')||'dusk';")
    viewer=edit(viewer,'location.assign(href)','review.launch(href)')
    viewer=edit(viewer,'location.assign(P.hearth.route)','review.launch(P.hearth.route)')
    viewer=edit(viewer,'<a class="action"','<a target="_blank" rel="noopener noreferrer" class="action"')
    # An exported file cannot own a worker scope or fetch a sibling repository.
    viewer=edit(viewer,"cityPrime.src='city-atlas/scenes/city.jpg'","cityPrime.src=review.url('city')")
    a=viewer.index("function installShell(){")
    b=viewer.index('const artVariant=',a)
    viewer=viewer[:a]+'function installShell(){}\n'+viewer[b:]
    html=text('index.html')
    a=html.index('<link rel="manifest"')
    b=html.index('</head>',a)
    html=html[:a]+'<meta name="referrer" content="no-referrer"><style>'+text(ff+'arrival.css')+'</style>'+html[b:]
    html=html.replace('href="legacy.html"',f'href="{LIVE}legacy.html" target="_blank" rel="noopener noreferrer"')
    html=edit(html,'<title>Prometheus','<title>Prometheus review · standard edition')
    html=edit(html,'>Classic deck</a>','>Classic deck ↗</a>')
    scripts=[setup,text('deck/lock.js'),text('city-atlas/camera.js'),text(ff+'scene.js'),text(ff+'arrival.js'),viewer]
    result=edit(html,'</body>', '\n'.join(data)+''.join(map(javascript,scripts))+'</body>')
    out.write_text(result,encoding='utf8')
    print(out,out.stat().st_size,'bytes',digest)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('--pack',type=Path,default=ROOT.parent/'prometheus-media-worlds')
    args=parser.parse_args()
    build(args.pack,args.out)

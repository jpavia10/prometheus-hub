import json,os,sys,subprocess,concurrent.futures as F
def one(n,res='1k'):
    fj=f'src/{n}.json'
    if not os.path.exists(fj) or os.path.getsize(fj)<200: subprocess.run(['curl','-s','--max-time','40','-o',fj,f'https://api.polyhaven.com/files/{n}'])
    j=json.load(open(fj)); out=[]
    for k,tag in (('Diffuse','d'),('nor_gl','n'),('AO','a'),('Displacement','h'),('Rough','r')):
        if k not in j: out.append(tag+'-'); continue
        r=j[k].get(res) or j[k][sorted(j[k])[0]]; u=(r.get('jpg') or r.get('png'))['url']; p=f'src/{n}_{tag}.'+u.rsplit('.',1)[1]
        if not os.path.exists(p): subprocess.run(['curl','-s','--max-time','90','-o',p,u])
        out.append(tag)
    return n,''.join(out)
if __name__=='__main__':
    with F.ThreadPoolExecutor(6) as ex:
        for r in ex.map(one,sys.argv[1:]): print(*r)

import json,os,sys,subprocess,concurrent.futures as F
def one(n,res='1k'):
    fj=f'src/m_{n}.json'
    if not os.path.exists(fj): subprocess.run(['curl','-s','--max-time','40','-o',fj,f'https://api.polyhaven.com/files/{n}'])
    g=json.load(open(fj))['gltf'][res]['gltf']; d=f'models/{n}'; os.makedirs(d,exist_ok=True); L=[(g['url'],f'{d}/{n}.gltf')]+[(v['url'],f'{d}/{k}') for k,v in g['include'].items()]
    for u,p in L:
        os.makedirs(os.path.dirname(p),exist_ok=True)
        if not os.path.exists(p): subprocess.run(['curl','-s','--max-time','400','-o',p,u])
    return n,sum(os.path.getsize(p) for _,p in L)//1048576
if __name__=='__main__':
    with F.ThreadPoolExecutor(3) as ex:
        for r in ex.map(one,sys.argv[1:]): print(*r,flush=True)

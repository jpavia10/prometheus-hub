"""Packs the made land and surfaces into the files the game loads.  python3 pack.py /tmp/hw /tmp/tx ../../../pillars/mythos/highwater/world"""
import sys, os, gzip, json, numpy as np, cv2
src, tx, out = sys.argv[1:4]; N = 1024; os.makedirs(out, exist_ok=True)
H, W, FX, FZ, F = np.fromfile(src + '/land.f32', np.float32).reshape(5, N, N)
def u16(a):  # each value less what its neighbours foretell, high bytes then low bytes: small once zipped
    v = a.astype(np.int64); p = np.zeros_like(v); p[1:, 1:] = v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1]; p[0, 1:] = v[0, :-1]; p[1:, 0] = v[:-1, 0]; d = ((v - p + 32768) & 65535).astype(np.uint16); return (d >> 8).astype(np.uint8).tobytes() + (d & 255).astype(np.uint8).tobytes()
h = np.clip(np.round((H + 40) * 128), 0, 65535); w = np.where(W > -90, np.clip(np.round((W + 1) * 128), 1, 65535), 0)
i8 = lambda a: np.clip(np.round(a * 127), -127, 127).astype(np.int8).tobytes()
raw = u16(h) + u16(w) + i8(FX) + i8(FZ) + np.clip(np.round(F * 255), 0, 255).astype(np.uint8).tobytes()
open(out + '/land.bin.gz', 'wb').write(gzip.compress(raw, 9, mtime=0)); json.dump(json.load(open(src + '/falls.json')), open(out + '/falls.json', 'w'), separators=(',', ':'))
n = 25; C = np.vstack([np.hstack([cv2.imread(f'{tx}/c{r * 5 + c:02d}.ppm') for c in range(5)]) for r in range(5)]); G = np.vstack([np.hstack([cv2.imread(f'{tx}/h{r * 5 + c:02d}.pgm', 0) for c in range(5)]) for r in range(5)])
cv2.imwrite(out + '/surfaces.webp', C, [cv2.IMWRITE_WEBP_QUALITY, 80]); cv2.imwrite(out + '/relief.webp', cv2.cvtColor(G, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 76])
for f in sorted(os.listdir(out)): print(f, os.path.getsize(out + '/' + f) // 1024, 'KB')

"""The gallery floor (pillars/aesthetica/floor/): the painted peacock cut along its own stones, and the hub's other paintings laid as
mosaics that follow their own lines. Run from the repo root: python3 pillars/aesthetica/floor/make.py [picture ids]
  peacock.bin   every painted stone of the peacock: ten outline points each (uint16 x, y at 32 per painting pixel) and nothing else
  <id>.bin      one laid picture: per stone uint16 x, uint16 y (32 per painting pixel), uint8 angle (of half a turn), uint8 half length, uint8 colour, uint8 half width (256 = one standard stone)
  index.js      the shared colours, the lending stones and the list of pictures
Stones follow the picture's edges: a centroidal layout with square cells turned to the local direction (after A. Hausner, "Simulating Decorative Mosaics", 2001)."""
import sys, os, base64, json
import numpy as np, cv2
from PIL import Image
from skimage.segmentation import watershed
from skimage.feature import peak_local_max
from skimage.measure import regionprops
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "../../.."))
W, HH = 1080, 1935
TOP = [(0,1212),(50,1200),(100,1186),(200,1160),(250,1149),(300,1142),(400,1129),(480,1121),(540,1119),(620,1118),(700,1120),(800,1123),(900,1129),(1000,1135),(1080,1143)]
FOOT = [(0,1686),(100,1700),(150,1706),(250,1716),(300,1724),(400,1736),(450,1741),(500,1746),(550,1749),(650,1757),(760,1770),(850,1780),(930,1790),(1000,1800),(1080,1810)]
BED = [(672,1540),(700,1508),(770,1497),(778,1536),(850,1553),(975,1553),(1000,1542),(1080,1532),(1080,1830),(1000,1800),(1003,1758),(905,1735),(884,1712),(862,1640),(845,1622),(700,1580)]
YT, YB = 1110, 1815
FINE = .72
wid = lambda y: .049 * FINE * (y - 783)                                  # a stone's width and height at this depth, as the painter drew them
hgt = lambda y: FINE * (8 + (np.asarray(y, float) - 1150) * (29 - 8) / (1720 - 1150))
# which picture, and what of it lies on the floor: file, centre x, centre y, width (pixels of that file), lift of the shadows
P = {
 "icarus": ("art/worlds/world_icarus.webp", 540, 720, 1080, .62), "hearth": ("art/worlds/world_hearth.webp", 520, 640, 1080, .6),
 "academia": ("art/worlds/world_academia.webp", 560, 1130, 1060, .95),
 "iris": ("art/worlds/world_iris.webp", 850, 965, 560, .95), "elysium": ("art/worlds/world_elysium.webp", 270, 780, 680, .85),
 "aegis": ("art/worlds/world_aegis.webp", 540, 850, 1000, .52), "daedalus": ("art/worlds/world_daedalus.webp", 560, 1040, 1080, .95),
 "piano": ("art/worlds/world_piano.webp", 640, 760, 860, .5), "observatory": ("art/worlds/world_observatory.webp", 660, 800, 840, .55),
 "demeter": ("art/worlds/world_demeter.webp", 580, 800, 960, .9), "chronicle": ("art/worlds/world_chronicle.webp", 672, 560, 560, 1.0),
 "artemis": ("art/worlds/world_artemis.webp", 520, 1190, 620, .95),
}
rng = np.random.default_rng(7)
paint = np.array(Image.open(f"{ROOT}/art/worlds/world_aesthetica.webp").convert("RGB"))
def mask(poly): m = np.zeros((HH, W), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); return m.astype(bool)
FLOOR = mask(TOP + FOOT[::-1]); RAW = mask(BED)

def stones():
    y0, y1, K = 1100, 1820, 2
    c = cv2.resize(paint[y0:y1], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC); lab = cv2.cvtColor(c, cv2.COLOR_RGB2LAB).astype(np.float32); L = lab[..., 0]
    def ridge(a, s):
        g = cv2.GaussianBlur(a, (0, 0), s); xx, yy, xy = (cv2.Sobel(g, cv2.CV_32F, *d, ksize=3) for d in ((2, 0), (0, 2), (1, 1))); t = (xx + yy) / 2; d = np.sqrt(((xx - yy) / 2) ** 2 + xy ** 2); return (t + d) * s * s, (t - d) * s * s
    a, lo = ridge(L, 1.6); b, _ = ridge(L, 2.6); dark = np.maximum(np.maximum(a, 0), np.maximum(b, 0) * .7); light = np.maximum(-lo, 0); gr = 0
    for k in range(3): g = cv2.GaussianBlur(lab[..., k], (0, 0), 1.4); gr = gr + cv2.Sobel(g, cv2.CV_32F, 1, 0) ** 2 + cv2.Sobel(g, cv2.CV_32F, 0, 1) ** 2
    bl = cv2.GaussianBlur(((lab[..., 2] < 118) & (L < 120)).astype(np.float32), (0, 0), 3); B = dark * (1 - bl) + (light * 1.3 + dark * .35) * bl + np.sqrt(gr) * .12; B = np.clip(B / np.percentile(B, 97), 0, 1.5)
    S = cv2.GaussianBlur(1 - B, (0, 0), 3.2); seeds = np.zeros(L.shape, np.int32); n = 0; bands = np.linspace(0, L.shape[0], 13).astype(int)
    for p, q in zip(bands[:-1], bands[1:]):
        y = (p + q) / 2 / K + y0; s = np.clip(.0165 * (y - 783), 6, 17) * K * .62
        for r in peak_local_max(S[p:q], min_distance=int(max(4, s)), exclude_border=False): n += 1; seeds[r[0] + p, r[1]] = n
    seg = watershed(B, seeds, compactness=.004); keep = cv2.resize((FLOOR & ~RAW)[y0:y1].astype(np.uint8), None, fx=K, fy=K, interpolation=cv2.INTER_NEAREST).astype(bool)
    out, lend = [], []
    for r in regionprops(np.where(keep, seg, 0)):
        y, x = r.centroid; py = y / K + y0; full = wid(py) * hgt(py) * K * K
        if r.area < full * .2 or r.area < 40: continue
        m = np.pad(r.image.astype(np.uint8), 2); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        if not cs: continue
        q = max(cs, key=cv2.contourArea)[:, 0].astype(float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[q, q[:1]], axis=0).T))]
        t = np.linspace(0, d[-1], 11)[:-1]; pts = np.c_[np.interp(t, d, np.r_[q[:, 0], q[:1, 0]]), np.interp(t, d, np.r_[q[:, 1], q[:1, 1]])] - 2 + [r.bbox[1], r.bbox[0]]
        out.append(np.c_[pts[:, 0] / K, pts[:, 1] / K + y0])
        col = lab[r.coords[:, 0], r.coords[:, 1]]; rect = cv2.minAreaRect(q.astype(np.float32)); w, h = sorted(rect[1])[::-1]
        if py > 1380 and r.solidity > .9 and r.area > full * .6 and w / max(h, 1) < 2.1 and r.area / max(1, w * h) > .7 and col[:, 0].mean() > 110 and 5 < col[:, 0].std() < 45:
            box = cv2.boxPoints(rect) - 2 + [r.bbox[1], r.bbox[0]]; box = box[np.argsort(box[:, 1])]; tl, tr = box[:2][np.argsort(box[:2, 0])]; bl_, br = box[2:][np.argsort(box[2:, 0])]
            quad = np.array([tl, tr, br, bl_]) / K + [0, y0]; lum = (paint[y0:y1].astype(float) @ [.3, .59, .11]); cx = lum[(r.coords[:, 0] // K), (r.coords[:, 1] // K)].mean()
            lend.append((r.solidity * r.area / (w * h), quad, cx))
    lend.sort(key=lambda a: -a[0]); lend = lend[:64]
    return np.array(out), lend

def lay(pid):
    f, cx, cy, cw, gam = P[pid]; src = np.array(Image.open(f"{ROOT}/{f}").convert("RGB")).astype(np.float32); sh, sw = src.shape[:2]; ch = cw * .77
    yy, xx = np.mgrid[YT:YB, 0:W].astype(np.float32); s = 1 + (yy - YT) / (YB - YT); wide = 900 + 600 * (yy - YT) / (YB - YT); u = cx + (xx - 540) / wide * cw; v = cy - ch / 2 + np.log2(s) * ch
    u = np.abs(u); u = np.where(u > sw - 1, 2 * (sw - 1) - u, u); v = np.clip(v, 0, sh - 1); k = max(.5, cw / 1200); im = cv2.remap(cv2.GaussianBlur(src, (0, 0), .8 * k), u, v, cv2.INTER_LINEAR)
    lab = cv2.cvtColor((im / 255).astype(np.float32), cv2.COLOR_RGB2LAB); L = lab[..., 0]; lo, hi = np.percentile(L, [1.5, 98.5]); L = np.clip((L - lo) / max(8, hi - lo), 0, 1) ** gam; loc = cv2.GaussianBlur(L, (0, 0), 34); L = np.clip(L + (L - loc) * .35, 0, 1); lab[..., 0] = 9 + L * 82; ch_ = np.hypot(lab[..., 1], lab[..., 2]); cool = np.clip((-lab[..., 2] - 4) / 40, 0, 1); lab[..., 1:] *= (1.12 - .34 * cool)[..., None]
    g = cv2.GaussianBlur(lab, (0, 0), 1.6); A = B = C = 0
    for q in range(3): gx, gy = cv2.Sobel(g[..., q], cv2.CV_32F, 1, 0), cv2.Sobel(g[..., q], cv2.CV_32F, 0, 1); A, B, C = A + gx * gx, B + gx * gy, C + gy * gy
    mag = np.sqrt(A + C); edge = mag > np.percentile(mag, 90)
    n = 1 / (1e-3 + (A + C) ** .5) ; A, B, C = A * n, B * n, C * n                                  # strong edges lead, but not by their square
    J = [cv2.GaussianBlur(q, (0, 0), 9) + .35 * cv2.GaussianBlur(q, (0, 0), 26) for q in (A, B, C)]; calm = np.exp(-(J[0] + J[2]) / 14)
    J[2] = J[2] + calm * 9; th = .5 * np.arctan2(2 * J[1], J[0] - J[2]) + np.pi / 2                  # along the edges; level rows where nothing leads
    # the rim follows the round
    tx, ty = np.array(TOP).T; top = np.interp(np.arange(W), tx, ty); slope = cv2.GaussianBlur(np.gradient(top)[None].astype(np.float32), (0, 0), 30)[0]; d = (yy - top[None]) / hgt(yy) ; rim = d < 4.6
    th = np.where(rim, np.arctan(slope)[None], th); FW, FH = wid(yy).astype(np.float32), hgt(yy).astype(np.float32)
    inside = FLOOR[YT:YB]
    # seeds with the right density
    dens = inside / (FW * FH) * 1.12; N = int(dens.sum()); cs = np.cumsum(dens.ravel()); pick = np.searchsorted(cs, (np.arange(N) + rng.random(N)) * cs[-1] / N); sy, sx = np.divmod(pick, W); sx = sx.astype(float); sy = sy.astype(float)
    ang = np.zeros(N)
    for it in range(22):
        best = np.full((YB - YT, W), 1e9, np.float32); own = np.full((YB - YT, W), -1, np.int32); ix, iy = np.clip(sx.astype(int), 0, W - 1), np.clip(sy.astype(int), 0, YB - YT - 1); ang = th[iy, ix]
        co, si = np.cos(ang), np.sin(ang)
        for i in range(N):
            w, h = FW[iy[i], 0], FH[iy[i], 0]; R = int(w * 1.7) + 2; Q = int(h * 1.9) + 3; x0, x1, y0, y1 = max(0, ix[i] - R), min(W, ix[i] + R), max(0, iy[i] - Q), min(YB - YT, iy[i] + Q)
            X = (xx[y0:y1, x0:x1] - sx[i]) / w; Y = (yy[y0:y1, x0:x1] - YT - sy[i]) / h; a, b = np.abs(X * co[i] + Y * si[i]), np.abs(-X * si[i] + Y * co[i]); D = np.maximum(a, b) + .06 * (a + b)
            z = best[y0:y1, x0:x1]; t = D < z; z[t] = D[t]; own[y0:y1, x0:x1][t] = i
        own[~inside] = -1
        if it < 16: own2 = np.where(edge & ~rim, -1, own)
        else: own2 = own
        f_ = own2.ravel(); ok = f_ >= 0; cnt = np.bincount(f_[ok], minlength=N); al = cnt > 6; mx = np.bincount(f_[ok], xx.ravel()[ok], N); my = np.bincount(f_[ok], yy.ravel()[ok] - YT, N); sx = np.where(al, mx / np.maximum(cnt, 1), sx); sy = np.where(al, my / np.maximum(cnt, 1), sy)
    f_ = own.ravel(); ok = f_ >= 0; cnt = np.bincount(f_[ok], minlength=N); al = cnt > 10
    # colour: the middle of each stone's own patch, away from its edges
    core = ok & (best.ravel() < .42); c2 = np.bincount(f_[core], minlength=N); col = np.stack([np.bincount(f_[core], lab[..., q].ravel()[core], N) / np.maximum(c2, 1) for q in range(3)], 1); al &= c2 > 3
    ix, iy = np.clip(sx.astype(int), 0, W - 1), np.clip(sy.astype(int), 0, YB - YT - 1); dr = d[iy, ix]
    X, Y = (xx.ravel()[ok] - sx[f_[ok]]) / FW[iy, 0][f_[ok]], (yy.ravel()[ok] - YT - sy[f_[ok]]) / FH[iy, 0][f_[ok]]; co, si = np.cos(ang)[f_[ok]], np.sin(ang)[f_[ok]]; U, V = X * co + Y * si, -X * si + Y * co
    ext = [np.sqrt(3 * np.maximum(np.bincount(f_[ok], q * q, N) / np.maximum(cnt, 1) - (np.bincount(f_[ok], q, N) / np.maximum(cnt, 1)) ** 2, 1e-4)) for q in (U, V)]
    band = [(.95, (80, 4, 18)), (1.9, (30, 8, -34)), (3.75, (68, 14, 52)), (4.6, (28, 6, -30))]; lo = -9
    for hi_, c in band: t = (dr >= lo) & (dr < hi_); col[t] = np.array(c) + rng.normal(0, 1, (t.sum(), 3)) * [5, 2, 5]; lo = hi_
    return sx[al], sy[al] + YT, ang[al], np.clip(ext[0][al], .2, .98), col[al], np.clip(ext[1][al], .2, .98)

if __name__ == "__main__":
    want = sys.argv[1:] or list(P); pk, lend = stones(); (pk * 32).round().clip(0, 65535).astype("<u2").tofile(f"{HERE}/peacock.bin"); print("peacock", len(pk), "lending", len(lend))
    R = {}
    for p in want: R[p] = lay(p); print(p, len(R[p][0]), flush=True)
    allc = np.concatenate([r[4] for r in R.values()]).astype(np.float32); K = 200
    _, _, cen = cv2.kmeans(allc[rng.choice(len(allc), min(len(allc), 40000), False)], K, None, (3, 40, .1), 2, cv2.KMEANS_PP_CENTERS)
    for p, (x, y, a, s, c, s2) in R.items():
        idx = np.array([np.argmin(((cen - q) ** 2).sum(1)) for q in c]); o = np.zeros(len(x), [("x", "<u2"), ("y", "<u2"), ("a", "u1"), ("s", "u1"), ("c", "u1"), ("t", "u1")]); order = np.argsort(y); o["x"], o["y"] = (x * 32).round().clip(0, 65535), (y * 32).round(); o["a"] = np.round((a % np.pi) / np.pi * 256).astype(int) % 256; o["s"] = np.round(s * 256).clip(0, 255); o["c"] = idx; o["t"] = np.round(s2 * 256).clip(0, 255); o[order].tofile(f"{HERE}/{p}.bin")
    rgb = (cv2.cvtColor(cen[None].astype(np.float32), cv2.COLOR_LAB2RGB)[0] * 255).round().clip(0, 255).astype(np.uint8)
    J = {"stones": len(pk), "colours": base64.b64encode(rgb.tobytes()).decode(), "lend": [[*[round(float(v), 1) for v in q.ravel()], round(float(m))] for _, q, m in lend], "top": TOP, "foot": FOOT, "laid": {p: len(R[p][0]) for p in R}}
    open(f"{HERE}/index.js", "w").write("/* The gallery floor's stones: written by floor/make.py, which says what each number is. */\nwindow.AESTHETICA_FLOOR = " + json.dumps(J, separators=(",", ":")) + ";\n")

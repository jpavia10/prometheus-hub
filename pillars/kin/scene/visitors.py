# The people at the window, for pillars/kin/scene.js (Claude, 21 Dec 2026). Each is a real photograph from lineage/docs with its background
# taken away and its colour removed, set where he, she or they stand behind the glass. Only this scene uses them; every viewer shows the original.
# python3 pillars/kin/scene/visitors.py <folder with isnet-general-use.onnx and u2net_human_seg.onnx, from the rembg v0.0.0 release> [preview.jpg]
import sys, os, numpy as np, cv2, onnxruntime as ort
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); DOCS = os.path.join(HERE, "../lineage/docs/"); M = sys.argv[1]; K = 2; W, H = 433, 372      # the window in the painting's pixels
# name: picture, scale, x, y (where the photograph's corner goes in the window), which cutter, and what to leave out (boxes in the photograph)
V = {
  "chester-ada": ("fam-chester-ada-1950s", .92, -14, 60, "a", []),
  "peter": ("fam-peter-family-postcard", .405, 3, 30, "both", []),
  "bill-mary": ("fam-bill-mary-portrait", .42, -6, 58, "b", []),
  "ada-91": ("fam-ada-at-91", .86, -92, 52, "both", []),
  "ada-charlie-callie": ("fam-ada-charlie-callie-1988", .82, -13, 74, "a", [(0, 488, 513, 562), (0, 0, 52, 210)]),
  "charlie-elizabeth": ("fam-charlie-elizabeth-studio", .42, -26, -28, "both", []),
  "claude-maude": ("fam-claude-and-maude", .80, 41, -8, "both", []),
  "joe": ("fam-uncle-joe-army", .22, -26, 60, "both", []),
  "elizabeth": ("fam-elizabeth-1939", .27, -46, 0, "both", []),
  "bill-joe": ("fam-bill-and-joe", 1.05, -146, 20, "a", []),
  "dwight": ("fam-dwight", .62, 232, 6, "both", []),
  "etta": ("fam-etta-fur-collar", .30, -48, 40, "liftb", []),
  "bob": ("fam-bob", 1.12, 2, 40, "a", []),
  "boys": ("fam-ron-larry-david-yard", .245, -24, 38, "a", []),
}
# drawn by hand where the cutter missed someone: Chester's dark coat, and the hair and face of the woman at the back of Peter's picture
HAND = {
  "chester-ada": [(133,70),(141,66),(142,48),(150,38),(163,34),(172,37),(176,60),(192,63),(191,69),(187,72),(187,92),(179,106),(198,112),(212,128),(230,150),(236,165),(232,185),(234,210),(238,240),(240,262),(238,300),(224,310),(226,350),(225,400),(222,418),(212,425),(185,418),(180,425),(178,440),(158,436),(150,418),(150,395),(146,345),(142,285),(135,260),(118,235),(113,200),(113,180),(110,140),(118,125),(135,112),(150,105),(144,90),(143,76)],
  "peter": [(92,125),(95,105),(110,93),(130,90),(150,92),(168,102),(175,118),(174,135),(166,150),(163,170),(155,185),(152,200),(175,222),(110,222),(128,200),(124,180),(116,165),(108,158),(98,145)],
}
so = ort.SessionOptions(); so.intra_op_num_threads = 2
S = {n: ort.InferenceSession(f"{M}/{n}.onnx", so, providers=["CPUExecutionProvider"]) for n in ("isnet-general-use", "u2net_human_seg")}
def cut(n, im, sz, mean, std):
    x = cv2.resize(im, (sz, sz), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; x = (x / max(x.max(), 1e-6) - np.array(mean)) / np.array(std)
    y = S[n].run(None, {S[n].get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]; y = (y - y.min()) / (np.ptp(y) + 1e-9); return cv2.resize(y, im.shape[1::-1], interpolation=cv2.INTER_CUBIC).clip(0, 1)
def matte(im, how):
    src = im
    if how.startswith("lift"): g = (im / 255.) ** .55; src = (cv2.createCLAHE(3, (6, 6)).apply(cv2.cvtColor((g * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY))[..., None].repeat(3, 2))
    a = cut("isnet-general-use", src, 1024, [.5] * 3, [1.] * 3) if how != "b" and how != "liftb" else None; b = cut("u2net_human_seg", src, 320, [.485, .456, .406], [.229, .224, .225]) if how != "a" else None
    m = a if b is None else b if a is None else np.maximum(a, b)
    if how.startswith("lift") or how == "both":      # settle the soft parts by the picture's own edges
        gc = np.where(m > .92, 1, np.where(m > .5, 3, np.where(m > .06, 2, 0))).astype(np.uint8)
        if (gc == 1).sum() > 200 and (gc == 0).sum() > 200: cv2.grabCut(cv2.cvtColor(src.astype(np.uint8), cv2.COLOR_RGB2BGR), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK); h = np.isin(gc, (1, 3)).astype(np.float32); h = cv2.morphologyEx(h, cv2.MORPH_CLOSE, np.ones((5, 5))); m = np.maximum(m * (m > .5), cv2.GaussianBlur(h, (0, 0), 1.4))
    return m
out = cv2.cvtColor(cv2.imread(HERE + "/outside.webp"), cv2.COLOR_BGR2RGB).astype(np.float32); prev = []; only = sys.argv[3:]
for name, (f, s, x, y, how, off) in V.items():
    if only and name not in only: continue
    im = cv2.cvtColor(cv2.imread(DOCS + f + ".webp"), cv2.COLOR_BGR2RGB); m = matte(im, how)
    if name in HAND: h = np.zeros(m.shape, np.float32); cv2.fillPoly(h, [np.array(HAND[name], np.int32)], 1.0); m = np.maximum(m, cv2.GaussianBlur(h, (0, 0), 1.3))
    for a, b, c, d in off: m[b:d, a:c] = 0
    ix = np.arange(m.shape[1]); m = m * np.clip(np.minimum(ix, m.shape[1] - 1 - ix) / (10 / s), 0, 1)[None]      # no straight cut where the print ends
    g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY).astype(np.float32); w = m > .6; lo, hi = np.percentile(g[w], [2, 98]); g = np.clip((g - lo) / (hi - lo), 0, 1); g = g ** (np.log(.46) / np.log(np.clip(np.median(g[w]), .12, .8)) * .6 + .4)      # every print to the same evening: its own darks and lights, its middle at the middle
    T = np.float32([[s * K, 0, x * K], [0, s * K, y * K]]); sz = (int(W * K), int(H * K)); k = s * K
    if k < .8: g = cv2.GaussianBlur(g, (0, 0), .42 / k); m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .42 / k)
    G = cv2.warpAffine(g, T, sz, flags=cv2.INTER_CUBIC, borderValue=0).clip(0, 1); A = cv2.warpAffine(m.astype(np.float32), T, sz, flags=cv2.INTER_LINEAR, borderValue=0).clip(0, 1); A = np.clip((A - .12) / .76, 0, 1)
    Image.fromarray(np.dstack([G * 255] * 3 + [A * 255]).astype(np.uint8), "RGBA").save(f"{HERE}/v-{name}.webp", quality=66, method=6, alpha_quality=70); print(name, os.path.getsize(f"{HERE}/v-{name}.webp"), flush=True)
    o = cv2.resize(out, sz); c = np.stack([.10 + G * .92, .09 + G * .74, .12 + G * .62], 2) * 255; p = o * (1 - A[..., None]) + c * A[..., None]; p[:, int(213 * K):int(264 * K)] = p[:, int(213 * K):int(264 * K)] * .25 + np.array([60, 50, 66]) * .75; p = np.ascontiguousarray(p.clip(0, 255).astype(np.uint8)); cv2.rectangle(p, (int(139 * K), 0), (int(210 * K), int(82 * K)), (230, 150, 150), 2); cv2.putText(p, name, (10, 26), 0, .8, (255, 255, 255), 1); prev.append(p)
if len(sys.argv) > 2:
    n = 4; prev += [np.zeros_like(prev[0])] * (-len(prev) % n); Image.fromarray(np.vstack([np.hstack([cv2.resize(p, (W, H), interpolation=cv2.INTER_AREA) for p in prev[i:i + n]]) for i in range(0, len(prev), n)])).save(sys.argv[2], quality=88)

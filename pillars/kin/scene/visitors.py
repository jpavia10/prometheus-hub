# The family at the window, for pillars/kin/scene.js (Claude, 21-22 Dec 2026). Real photographs from lineage/docs, set where they are seen
# through the glass. Nobody is redrawn or retouched: the colour is taken out and the size changed, nothing else. PRINTS are the photograph
# itself, its paper border left off and its edges fading into the dusk. FIGURES (two) are people whose outline came away cleanly from a plain
# studio background; each was compared with the original face by face. Only the window uses these; every viewer shows the original.
# python3 pillars/kin/scene/visitors.py <folder with isnet-general-use.onnx and u2net_human_seg.onnx, from the rembg v0.0.0 release> [preview.jpg]
import sys, os, numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); DOCS = os.path.join(HERE, "../lineage/docs/"); M = sys.argv[1]; K = 2; W, H = 433, 372      # the window in the painting's pixels; the mullion hides 213 to 264
# name: picture, scale, x, y (where the photograph's corner goes in the window), and the part of the photograph inside its border
PRINTS = {
  "chester-ada": ("fam-chester-ada-1950s", 1.0, 13, 50, (4, 4, 460, 446)),
  "peter": ("fam-peter-family-postcard", .418, 0, 16, (4, 6, 506, 862)),
  "bill-mary": ("fam-bill-mary-portrait", .425, -5, 42, (6, 6, 528, 818)),
  "ada-91": ("fam-ada-at-91", .80, -76, 34, (6, 6, 496, 494)),
  "ada-charlie-callie": ("fam-ada-charlie-callie-1988", .84, -20, 62, (2, 2, 511, 486)),
  "claude-maude": ("fam-claude-and-maude", .72, 55, 2, (4, 4, 564, 738)),
  "elizabeth": ("fam-elizabeth-1939", .29, -34, 44, (8, 40, 950, 1216)),
  "etta": ("fam-etta-fur-collar", .27, -24, 2, (46, 76, 944, 1430)),
  "bob": ("fam-bob", 1.17, 0, 34, (2, 2, 182, 308)),
  "boys": ("fam-ron-larry-david-yard", .225, -14, 14, (8, 8, 1060, 1516)),
  "glenda": ("glenda-2022", None, 0, 0, None),
}
FIGURES = { "charlie-elizabeth": ("fam-charlie-elizabeth-studio", .42, -21, -28), "joe": ("fam-uncle-joe-army", .22, -26, 60) }
def smooth(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grey(f): return cv2.imread(DOCS + f + ".webp"), cv2.cvtColor(cv2.imread(DOCS + f + ".webp"), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
def even(g, w):       # an old print has lost its blacks and whites: give them back, gently, and leave the middle alone
    lo, hi = np.percentile(g[w], [1, 99.5]); return np.clip(g * .35 + (g - lo) / max(hi - lo, .2) * .65, 0, 1)
def place(g, m, s, x, y):
    k = s * K; T = np.float32([[k, 0, x * K], [0, k, y * K]]); sz = (W * K, H * K); q = cv2.INTER_CUBIC
    if k < .8: g = cv2.GaussianBlur(g, (0, 0), .42 / k); m = cv2.GaussianBlur(m, (0, 0), .42 / k)
    return cv2.warpAffine(g, T, sz, flags=q, borderMode=cv2.BORDER_REPLICATE).clip(0, 1), cv2.warpAffine(m, T, sz, flags=cv2.INTER_LINEAR).clip(0, 1)
def cut(f):
    import onnxruntime as ort
    im = cv2.cvtColor(cv2.imread(DOCS + f + ".webp"), cv2.COLOR_BGR2RGB); ms = []
    for n, size, mean, std in (("isnet-general-use", 1024, [.5] * 3, [1.] * 3), ("u2net_human_seg", 320, [.485, .456, .406], [.229, .224, .225])):
        s = ort.InferenceSession(f"{M}/{n}.onnx", providers=["CPUExecutionProvider"]); x = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; x = (x / x.max() - np.array(mean)) / np.array(std)
        y = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]; ms.append(cv2.resize((y - y.min()) / (np.ptp(y) + 1e-9), im.shape[1::-1], interpolation=cv2.INTER_CUBIC).clip(0, 1))
    m = np.maximum(*ms); return np.clip((m - .12) / .76, 0, 1).astype(np.float32)
out = cv2.cvtColor(cv2.imread(HERE + "/outside.webp"), cv2.COLOR_BGR2RGB).astype(np.float32); prev = []; total = 0
for name, v in list(PRINTS.items()) + list(FIGURES.items()):
    f, s, x, y = v[:4]; _, g = grey(f); h, w = g.shape
    if name in PRINTS:
        a, b, c, d = v[4] or (0, 0, w, h)
        if s is None: s = 213 / w; y = max(10, 340 - h * s)
        in_ = np.zeros_like(g, bool); in_[b:d, a:c] = True; g = even(g, in_); X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); n = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, g.shape).astype(np.float32), (0, 0), 9 / s); n = n / n.std() * 2.4 / s      # the fade wanders a little, as breath on glass does
        m = smooth(0, 15 / s, np.minimum(np.minimum(X - a, c - X), np.minimum(Y - b, d - Y)) + n - 1 / s).astype(np.float32); m[~in_] = 0
    else: m = cut(f); g = even(g, m > .6)
    G, A = place(g, m, s, x, y); p = f"{HERE}/v-{name}.webp"; Image.fromarray(np.dstack([G * 255] * 3 + [A * 255]).round().astype(np.uint8), "RGBA").save(p, quality=70, method=6, alpha_quality=70); total += os.path.getsize(p); print(name, G.shape, round(s, 3), os.path.getsize(p), flush=True)
    c = np.stack([.05 + G * .95, .04 + G * .79, .06 + G * .64], 2) * 255; q = out * (1 - A[..., None]) + c * A[..., None]; q[:, 213 * K:264 * K] = q[:, 213 * K:264 * K] * .25 + np.array([60, 50, 66]) * .75; q = np.ascontiguousarray(q.clip(0, 255).astype(np.uint8)); cv2.rectangle(q, (139 * K, 0), (210 * K, 82 * K), (230, 150, 150), 2); cv2.putText(q, name, (10, 26), 0, .8, (255, 255, 255), 1); prev.append(cv2.resize(q, (520, 447), interpolation=cv2.INTER_AREA))
print("total", total)
if len(sys.argv) > 2: n = 4; prev += [np.zeros_like(prev[0])] * (-len(prev) % n); Image.fromarray(np.vstack([np.hstack(prev[i:i + n]) for i in range(0, len(prev), n)])).save(sys.argv[2], quality=90)

"""Iris's easel: the paint on the painted palette, cut out as small pictures so it can also sit on the easel's ledge.
From the repo root: python3 pillars/iris/easel/make.py  ->  easel/dabs.webp (8 dabs side by side, 132 x 84 each, see-through round them)"""
import os, numpy as np, cv2
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, "../../.."))
im = np.array(Image.open(f"{R}/art/worlds/world_iris.webp").convert("RGB")); W, T, K = 132, 84, 2
# the middle of each mound's foot, its half width and its height, in the painting's pixels
D = [("yellow", 690, 1568, 56, 46), ("white", 498, 1570, 52, 58), ("navy", 262, 1590, 48, 42), ("crimson", 950, 1640, 56, 56), ("cream", 602, 1570, 54, 58), ("sky", 414, 1572, 52, 54), ("red", 792, 1588, 56, 48), ("plum", 962, 1692, 58, 48)]
out = Image.new("RGBA", (W * len(D), T))
for i, (n, x, y, w, h) in enumerate(D):
    x0, y0 = x - W // 2, y - T + 10; c = im[y0:y0 + T, x0:x0 + W]; big = cv2.resize(c, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC); m = np.full(big.shape[:2], cv2.GC_BGD, np.uint8)
    cx, foot = W * K // 2, (T - 10) * K; cv2.ellipse(m, (cx, foot - h * K // 2), (int(w * K * 1.06), int(h * K * .66)), 0, 0, 360, cv2.GC_PR_BGD, -1); cv2.ellipse(m, (cx, foot - int(h * K * .42)), (int(w * K * .86), int(h * K * .5)), 0, 0, 360, cv2.GC_PR_FGD, -1); cv2.ellipse(m, (cx, foot - int(h * K * .42)), (int(w * K * .45), int(h * K * .28)), 0, 0, 360, cv2.GC_FGD, -1)
    cv2.grabCut(cv2.cvtColor(big, cv2.COLOR_RGB2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 7, cv2.GC_INIT_WITH_MASK); a = ((m == 1) | (m == 3)).astype(np.uint8)
    n_, l, s, _ = cv2.connectedComponentsWithStats(a); a = (l == 1 + np.argmax(s[1:, 4])).astype(np.uint8); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); cs, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); a[:] = 0; cv2.drawContours(a, cs, -1, 255, -1)
    a = cv2.GaussianBlur(a, (0, 0), 1.8); a = cv2.resize(np.clip((a.astype(float) - 70) * 1.7, 0, 255).astype(np.uint8), (W, T), interpolation=cv2.INTER_AREA); out.paste(Image.fromarray(np.dstack([c, a])), (W * i, 0)); print(n, int((a > 128).sum()))
out.save(f"{H}/dabs.webp", quality=86, method=6); print(os.path.getsize(f"{H}/dabs.webp"))

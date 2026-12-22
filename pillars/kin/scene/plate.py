# The kitchen without its lamps, pins and dates, for pillars/kin/scene.js (Claude, 21 Dec 2026). From the painting itself:
#   plate.webp    x 100..800, y 100..770 of art/worlds/world_kin.webp: ceiling cords, lamps and the calendar's print taken out
#   lamps.webp    the three lamps cut out along their edges, side by side (100 x 118 each, at 2x)
#   outside.webp  what is beyond the glass (433 x 372 at 2x): firs and sky with no frost, no lamp, no mullion
# python3 pillars/kin/scene/plate.py   (needs numpy, opencv, pillow)
import os, numpy as np, cv2
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
P = np.asarray(Image.open(R + "/art/worlds/world_kin.webp").convert("RGB")).astype(np.float32)
O = os.path.dirname(os.path.abspath(__file__)) + "/"
rng = np.random.default_rng(7)

def smoothfill(img, mask, it=2600):
    """a membrane over the hole: every point the mean of its neighbours, so light runs through it as it does around it"""
    ys, xs = np.where(mask); y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    a = img[y0:y1, x0:x1].copy(); m = mask[y0:y1, x0:x1][..., None]
    s = cv2.inpaint(np.clip(a, 0, 255).astype(np.uint8), m[..., 0].astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA).astype(np.float32); a = np.where(m, s, a)
    for _ in range(it): a = np.where(m, (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 4, a)
    img[y0:y1, x0:x1] = a

Q = P.copy()
LX = [352.5, 540.0, 727.5]
yy, xx = np.mgrid[0:P.shape[0], 0:P.shape[1]].astype(np.float32)
# cords: straight dark lines, filled from both sides row by row
for x in LX:
    a, b = int(x) - 4, int(x) + 5
    for y in range(161, 440):
        l, r = P[y, a - 3:a].mean(0), P[y, b:b + 3].mean(0); t = np.linspace(0, 1, b - a)[:, None]; Q[y, a:b] = l * (1 - t) + r * t + rng.normal(0, 1.1, (b - a, 1))
def bell(x, grow):      # the lamp's outline, grown
    m = (np.abs(xx - x) < 12 + grow) & (yy > 432 - grow) & (yy < 458); w = 20 + 17 * np.clip((yy - 456) / 62, 0, 1) ** 0.55
    return m | ((np.abs(xx - x) < w + grow) & (yy >= 455) & (yy < 543 + grow * 0.7))
# the first lamp hangs before a plain wall: the membrane, a little wider than the lamp so its own halo goes with it
m1 = bell(LX[0], 9) | (((xx - LX[0]) / 52) ** 2 + ((yy - 497) / 62) ** 2 < 1); m1 &= yy < 548; smoothfill(Q, m1)
# the second hangs over the window's corner: the frame's upper rail runs on to the left, its post runs on upward, the wall fills
m2 = bell(LX[1], 10); near = lambda y, a, b: P[y, a:b].mean(0)
W = Q[400:580, 420:518].copy(); W = np.concatenate([W, W[:, ::-1]], 1); wm = ((m2 & (yy > 428)) | (((xx - 512) / 28) ** 2 + ((yy - 498) / 54) ** 2 < 1))[400:580, 420:518]; wm = np.concatenate([wm, wm[:, ::-1]], 1)      # mirrored at the frame, so its lit edge doesn't bleed into the wall
smoothfill(W, wm); Q[400:580, 420:518] = W[:, :98]
prof = P[556:580, 512:560].mean(0); up = P[420:434, 526:548].mean((0, 1))              # the post's own cross-section, below the lamp
for y in range(432, 560):
    t = np.clip((y - 459) / 97, 0, 1) ** 0.8
    for x in range(518, 592):
        if not m2[y, x] and not (y > 545 and x < 556): continue
        if y < 459: c = near(y, 592, 640) * (1 - 0.25 * (592 - x) / 74) + near(min(y, 431), 526, 548) * 0.25 * (592 - x) / 74
        elif x < 556: c = prof[x - 512] * (0.62 + 0.38 * t)
        else: c = P[562 + (y % 12), x]
        k = 1.0 if y < 552 else (560 - y) / 8; Q[y, x] = c * k + P[y, x] * (1 - k)
for y in range(430, 459):
    for x in range(684, 772): k = min(1, min(x - 684, 771 - x) / 6 + .2); Q[y, x] = P[y, x] * (1 - k) + near(y, 640, 682) * k
s = cv2.GaussianBlur(Q, (0, 0), 1.3); soft = cv2.GaussianBlur((m2 | bell(LX[2], 8)).astype(np.float32), (0, 0), 2)[..., None] * 0.5; keep = ((yy < 457) | (xx < 519))[..., None]
Q = np.where(keep, Q * (1 - soft) + s * soft, Q); Q[430:560, 505:770] += rng.normal(0, 1.0, (130, 265, 1)) * soft[430:560, 505:770] * 2
# the calendar: paper only. The print is darker than the sheet and the pins are brighter, so the paper is the middle of what lies round each point.
for px, py in [(320, 584), (215, 618), (146, 651), (285, 650), (354, 650), (180, 681), (249, 681)]: smoothfill(Q, ((xx - px) / 15) ** 2 + ((yy - py) / 15) ** 2 < 1, 700)      # the painted pins and their light
x0, x1, y0, y1 = 124, 379, 549, 737; c = Q[y0:y1, x0:x1].copy(); w = 23
pad = cv2.copyMakeBorder(c, w, w, w, w, cv2.BORDER_REFLECT); L = pad.mean(2); out = np.zeros_like(c)
for j in range(0, c.shape[0], 1):
    for i in range(0, c.shape[1], 3):
        b = pad[j + w - 9:j + w + 10, i + w - 11:i + w + 12].reshape(-1, 3); l = b.mean(1); sat = b.max(1) - b.min(1); q = np.argsort(l); q = q[int(len(q) * .45):int(len(q) * .75)]; q = q[sat[q] <= np.percentile(sat[q], 60)]; out[j, i:i + 3] = b[q].mean(0)
out = cv2.GaussianBlur(cv2.medianBlur(np.clip(out, 0, 255).astype(np.uint8), 5).astype(np.float32), (0, 0), 6) + rng.normal(0, 1.3, c.shape[:2] + (1,))
f = np.zeros(c.shape[:2], np.float32); f[3:-3, 3:-3] = 1; f = cv2.GaussianBlur(f, (0, 0), 1.6)[..., None]; Q[y0:y1, x0:x1] = c * (1 - f) + out * f
# the wire binding ran on behind the first lamp: the same loops, thirty along (6.25 px each), laid on the light that is there
for y in range(534, 549):
    row = P[y, 100:260].mean(1); base = np.convolve(np.pad(row, 6, mode="edge"), np.ones(13) / 13, "valid"); d = np.interp(np.arange(308, 380) - 187.5 - 100, np.arange(160), row - base)
    k = np.clip((np.arange(308, 380) - 308) / 6, 0, 1); Q[y, 308:380] += (d * 1.5 * k)[:, None]
plate = np.clip(Q[100:770, 100:800], 0, 255).astype(np.uint8); Image.fromarray(plate).save(O + "plate.webp", quality=88, method=6)

# the lamps, each cut by the one outline they share; the glass lets a little through
ss = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
def width(y):           # half width by height, measured on the 50 px grid
    ky = [430, 437, 438, 442, 446, 455, 456, 462, 465, 467, 472, 480, 490, 500, 512, 524, 531]; kw = [1.6, 1.8, 6, 9, 10.5, 11, 14, 18.5, 18.5, 17, 21, 25.5, 29.5, 32, 34, 35.4, 36]
    return np.where(y > 531, 36 * np.sqrt(np.clip(1 - ((y - 531) / 9.5) ** 2, 0, 1)) - 4 * (y > 540.5), np.interp(y, ky, kw))
top, three = 430, []
for cx in LX:
    l = int(round(cx)) - 50; X, Y = np.meshgrid((np.arange(200) + .5) / 2 + l - .5 - cx, (np.arange(236) + .5) / 2 + top - .5); crop = cv2.resize(P[top:top + 118, l:l + 100], (200, 236), interpolation=cv2.INTER_CUBIC)
    a = ss(-.9, .9, width(Y) - np.abs(X)); rim = np.clip(np.abs(X) / np.maximum(width(Y), 1), 0, 1) ** 4; core = np.exp(-((X / 15) ** 2 + ((Y - 498) / 30) ** 2)); three.append(np.dstack([crop, 255 * np.where(Y > 466, a * np.clip(.80 + .2 * rim + .3 * core, 0, 1), a)]))
Image.fromarray(np.hstack(three).clip(0, 255).astype(np.uint8), "RGBA").save(O + "lamps.webp", quality=88, method=6); print([int(round(c)) - 50 - c for c in LX])

# beyond the glass
WX, WY, WW, WH = 553, 458, 433, 372; G = P[WY:WY + WH, WX:WX + WW].copy(); gx, gy = np.meshgrid(np.arange(WW), np.arange(WH)); hole = np.zeros((WH, WW), np.uint8)
hole[:, 209:268] = 1                                                                   # the mullion
hole |= ((np.abs(gx + WX - LX[2]) < 40) & (gy + WY < 548)).astype(np.uint8); hole |= ((gx + WX < 582) & (gy + WY < 546)).astype(np.uint8)
hole |= (((gx - 91) / 9.) ** 2 + ((gy - 217) / 17.) ** 2 < 1).astype(np.uint8); hole |= ((gx > 398) & (gy > 300)).astype(np.uint8)
hole[:, :6] = 1; hole[:3] = 1; hole[-3:] = 1; hole[:, -2:] = 1
# the lamplit haze lies over the left pane: bring it to the right pane's light (mean and spread, by height), so both are one outdoors
lab = cv2.cvtColor((G / 255).astype(np.float32), cv2.COLOR_RGB2LAB)
def st(sel): v = lab[sel]; return v.mean(0), v.std(0)
sl = (gx > 12) & (gx < 205) & (hole == 0); sr = (gx > 272) & (gx < 395) & (hole == 0); ml, dl = st(sl); mr, dr = st(sr); left = gx < 238
L2 = (lab - ml) * np.array([1.18, .82, 1.0], np.float32) + np.array([mr[0], mr[1] * .75 + ml[1] * .1, mr[2]], np.float32); lab2 = np.where(left[..., None], L2, lab)
G2 = np.clip(cv2.cvtColor(lab2.astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1) * 255
G2 = cv2.inpaint(G2.astype(np.uint8), hole * 255, 7, cv2.INPAINT_TELEA).astype(np.float32); hs = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 3)[..., None]; G2 = G2 * (1 - hs) + cv2.GaussianBlur(G2, (0, 0), 6) * hs
big = cv2.resize(G2, (WW * 2, WH * 2), interpolation=cv2.INTER_CUBIC); big = cv2.GaussianBlur(big, (0, 0), 1.6)
Image.fromarray(np.clip(big, 0, 255).astype(np.uint8)).save(O + "outside.webp", quality=72, method=6)
for n in ("plate", "lamps", "outside"): print(n, os.path.getsize(O + n + ".webp"))

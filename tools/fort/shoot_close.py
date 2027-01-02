"""Measure only, not to be merged: a house beside the camp, and the end of the camp, on main and on the branch, at his phone's size."""
import base64, sys
from playwright.sync_api import sync_playwright
NAME, SITE = sys.argv[1:3]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300])); q.set_default_timeout(90000); q.on("dialog", lambda d: d.accept())
    def shot(name):
        try: t = base64.b64encode(q.screenshot(type="jpeg", quality=82, timeout=150000)).decode()
        except Exception as e: print("no picture", name, str(e)[:120], flush=True); return
        print(f"@@end-{NAME}-{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    say = lambda: q.evaluate("(() => { const R = window.__fort.C.R, op = R.opening, L = op.journey && op.journey.life || {}; return { phase: op.phase, camp: window.__fort.S.camp, beds: R.campBeds, packed: L.packed, kept: L.kept, closing: L.close ? +(R.t - L.close.t0).toFixed(1) : null, home: (L.gone || []).filter((g) => g.in).length, gone: (L.gone || []).length, wagons: op.wagons.map((w) => w.state) }; })()")
    on = lambda n: q.evaluate("(n) => { const F = window.__fort, R = F.C.R; for (let i = 0; i < n; i++) R.step(.1); F.S.dirty = true; }", n)
    look = lambda x, y, z, low=.62: q.evaluate("([x, y, z, low]) => { const F = window.__fort, k = F.C.R.opening.campCenter(); Object.assign(F.S.cam, { x: k[0] + x, y: k[1] + y, z, yaw: .1, low, lowK: 1 }); F.S.view(); F.S.dirty = true; }", [x, y, z, low])
    lay = lambda L: q.evaluate("async (L) => { const F = window.__fort, R = F.C.R, k = R.opening.campCenter(), { footFor } = await import('./js/pieces.js'), P = L.map(([id, x, y]) => { const g = footFor('house', 0) || [0, 0]; return { id, owner: 'joseph', type: 'house', x: Math.floor(k[0]) + x + g[0], y: Math.floor(k[1]) + y + g[1], rotation: 0, level: 1, placed_by: 'joseph', placed_at: '2026-12-24T12:00:00.000Z', ...(footFor('house', 0) ? { foot: g } : {}) }; }); R.free = true; F.lay(P); R.works = {}; R.free = false; R.census(); F.S.dirty = true; }", L)
    q.goto(SITE + "pillars/mythos/fort/", wait_until="load"); q.get_by_role("button", name="Start new fort").wait_for(timeout=150000); q.get_by_role("button", name="Start new fort").tap(); q.wait_for_timeout(1500)
    try: s = q.get_by_role("button", name="Skip").first; s.wait_for(timeout=15000); s.tap()
    except Exception as e: print("no film", str(e)[:100])
    q.locator("[data-op-act=confirm]").wait_for(timeout=150000); q.wait_for_timeout(1000); q.locator("[data-op-act=confirm]").tap(); q.wait_for_timeout(900); n = 0
    while say()["phase"] != "camp_complete" and n < 400: on(10); n += 1
    q.wait_for_timeout(5000); k = q.locator("[data-op-keep]")
    if k.count(): k.first.tap()
    else: q.evaluate("() => { const h = document.querySelector('#fort-opening-host'); if (h) h.hidden = true; }")
    q.wait_for_timeout(900); look(.6, 1.1, 78); q.wait_for_timeout(1500); print(NAME, "camp", say(), flush=True); shot("1-camp")
    lay([["h1", 3, -1]]); on(3); look(.6, 1.1, 78); q.wait_for_timeout(1800); print(NAME, "a house beside it", say(), flush=True); shot("2-house")
    # and with three homes, further off, so that the camp is there to be given up in both
    lay([["h1", 6, -5], ["h2", 8, -5], ["h3", 10, -5]]); on(3); look(.9, 1.3, 100); q.wait_for_timeout(1200); t = 0; last = None
    for m in (20, 60, 100, 140, 180, 220, 260, 300, 360, 420, 500):
        on((m - t) * 10); t = m; look(.9, 1.3, 100); q.wait_for_timeout(1500); print(NAME, m, say(), flush=True); shot(f"3-{m:03d}")
    print("errors", er); b.close()

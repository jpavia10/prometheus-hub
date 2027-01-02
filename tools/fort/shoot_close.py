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
    lay = lambda L: q.evaluate("async (L) => { const F = window.__fort, R = F.C.R, k = R.opening.campCenter(), { footFor } = await import('./js/pieces.js'), P = L.map(([id, x, y, type]) => { const t = type || 'house', g = footFor(t, 0) || [0, 0]; return { id, owner: 'joseph', type: t, x: Math.floor(k[0]) + x + g[0], y: Math.floor(k[1]) + y + g[1], rotation: 0, level: 1, placed_by: 'joseph', placed_at: '2026-12-24T12:00:00.000Z', ...(footFor(t, 0) ? { foot: g } : {}) }; }); R.free = true; F.lay(P); R.works = {}; R.free = false; R.census(); F.S.dirty = true; }", L)
    def see(name, x, y, z):
        q.wait_for_timeout(900)
        for w in q.locator('button[aria-label="Put this away"]').all():
            try:
                if w.is_visible(): w.tap(timeout=3000)
            except Exception: pass
        look(x, y, z); q.wait_for_timeout(1500); print(NAME, name, say(), flush=True); shot(name)
    WIDE, NEAR, END = (.45, .25, 76), (.25, .9, 118), (1.2, .35, 96)
    q.goto(SITE + "pillars/mythos/fort/", wait_until="load"); q.get_by_role("button", name="Start new fort").wait_for(timeout=150000); q.get_by_role("button", name="Start new fort").tap(); q.wait_for_timeout(1500)
    try: s = q.get_by_role("button", name="Skip").first; s.wait_for(timeout=15000); s.tap()
    except Exception as e: print("no film", str(e)[:100])
    q.locator("[data-op-act=confirm]").wait_for(timeout=150000); q.wait_for_timeout(1000); q.locator("[data-op-act=confirm]").tap(); q.wait_for_timeout(900); n = 0
    while say()["phase"] != "camp_complete" and n < 400: on(10); n += 1
    q.wait_for_timeout(5000); k = q.locator("[data-op-keep]")
    if k.count(): k.first.tap()
    else: q.evaluate("() => { const h = document.querySelector('#fort-opening-host'); if (h) h.hidden = true; }")
    see("1-camp", *WIDE); lay([["h1", 3, -1]]); on(3); see("2-house", *WIDE)
    # a first warehouse instead: the stockpile goes into it, and then what sheltered it
    lay([["wh", -9, -1, "warehouse"]]); on(20); see("3-store-00", *NEAR)
    bare = q.evaluate("async () => { const F = window.__fort, R = F.C.R, op = R.opening; try { const M = await import('./js/camp-moving.js'); const run = op.journey.move && op.journey.move.run; if (!run) return null; const P = M.planOf(R, op, run); return [run.t0 - R.t + P.bare.t0, P.bare.t1 - P.bare.t0, run.t0 - R.t + P.T]; } catch (e) { return null; } }"); print("bare", bare, flush=True)
    if bare:
        t = 0
        for m in (1, 4.5, 9, 14, 20, bare[1] + 2): on(int(round((bare[0] + m - t) * 10))); t = bare[0] + m; see(f"3-store-{int(m * 10):03d}", *NEAR)
        on(int((bare[2] - t) * 10) + 30); see("3-store-end", *NEAR)
    else: on(600); see("3-store-end", *NEAR)
    lay([["wh", -9, -1, "warehouse"], ["h1", 6, -5], ["h2", 8, -5], ["h3", 10, -5]]); on(3); n = 0
    if bare:
        while say()["closing"] is None and n < 600: on(10); n += 1
        t = say()["closing"]
        for m in (4, 14, 26, 38, 50, 62, 140): on(int(max(0, m - t) * 10)); t = m; see(f"4-end-{m:03d}", *END)
    else:
        for m in (20, 200): on(m * 10); see(f"4-end-{m:03d}", *END)
    print("errors", er); b.close()

"""Measure only, not to be merged: a building's card and the walk with the new opening panel, at the size of his phone."""
import base64, json, sys
from playwright.sync_api import sync_playwright
NAME, SITE = sys.argv[1], sys.argv[2]
LAY = """async ([x, y, t]) => { const F = window.__fort, C = F.C, R = C.R, Q = await import('./js/pieces.js'), id = 'proof-card'; R.free = true; R.instant = true; const b = { id, owner: 'joseph', type: t, x: x + 9, y: y + 9, rotation: 0, level: 3, placed_by: 'joseph', placed_at: new Date().toISOString(), foot: Q.footFor(t, 0) || undefined }; F.lay([b]); R.free = false; R.works = {}; R.census(); F.goTo(x + 9.5, y + 9.5, 30); F.draw(F.S.time + .05); F.choose({ x: b.x, y: b.y }); }"""
SAY = """() => { const h = document.querySelector('#fort-opening-host'), box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, seen = (e) => e && !e.hidden && getComputedStyle(e).visibility === 'visible' && getComputedStyle(e).display !== 'none', c = document.querySelector('#card'), n = document.querySelector('#card .act.no'); const out = { panel: seen(h) ? box(h) : 'not shown', card: seen(c) ? box(c) : 'not shown' }; if (seen(c) && n) { n.scrollIntoView({ block: 'nearest' }); const r = n.getBoundingClientRect(), e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); out.takeDown = n.contains(e) ? 'can be touched' : 'covered by ' + (e && (e.closest('[id]') || e).id); } return out; }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"]); c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300]))
    q.goto(SITE + "pillars/mythos/fort/?keep=1&hour=13", wait_until="load"); q.wait_for_function("window.__fortReady === true", timeout=120000); q.wait_for_timeout(1500)
    def shot(name): t = base64.b64encode(q.screenshot(type="jpeg", quality=80, timeout=90000)).decode(); print(f"@@{name}_{NAME} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    print(NAME, "map", json.dumps(q.evaluate(SAY)), flush=True); at = q.evaluate("() => [Math.floor(window.__fort.S.cam.x), Math.floor(window.__fort.S.cam.y)]")
    q.evaluate(LAY, [*at, "house"]); q.wait_for_timeout(400); print(NAME, "card", json.dumps(q.evaluate(SAY)), flush=True); shot("card")
    q.evaluate("() => window.__fort.choose(null)")
    try: q.evaluate("async () => { const F = window.__fort; await F.walkHim(); F.draw(F.S.time + .05); }"); q.wait_for_timeout(800); print(NAME, "walk", json.dumps(q.evaluate(SAY)), flush=True); shot("walk")
    except Exception as e: print(NAME, "walk failed", str(e)[:300], flush=True)
    print("errors", er[:4]); b.close()

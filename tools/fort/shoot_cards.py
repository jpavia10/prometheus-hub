"""Measure only, not to be merged: every card with buttons of words on it, at the size of his phone, as it is and with the new rule."""
import base64, json, sys
from playwright.sync_api import sync_playwright
SITE = sys.argv[1]; CSS = open("tools/fort/own.css").read()
TYPES = "bathhouse market townhall magetower library barracks keep bank healer apothecary chapel theater warehouse workshop serai house farm wall road street gate mine".split()
LAY = """async ([x, y, t]) => { const F = window.__fort, C = F.C, R = C.R, Q = await import('./js/pieces.js'), id = 'proof-card'; R.free = true; R.instant = true; const b = { id, owner: 'joseph', type: t, x: x + 9, y: y + 9, rotation: 0, level: 3, placed_by: 'joseph', placed_at: new Date().toISOString(), foot: Q.footFor(t, 0) || undefined }; F.lay([b]); R.free = false; R.works = {}; R.census(); F.goTo(x + 9.5, y + 9.5, 30); F.draw(F.S.time + .05); F.choose({ x: b.x, y: b.y }); }"""
SAY = """() => { const card = document.querySelector('#card'), own = card.querySelector('.own'), b = card.getBoundingClientRect(); if (card.hidden) return 'hidden'; if (!own) return { own: 0, scroll: card.scrollWidth, acts: [...card.querySelectorAll('.acts > *')].map((e) => e.textContent.slice(0, 24)) }; const k = [...own.children].map((e) => [e, e.getBoundingClientRect()]), words = k.filter(([e]) => !e.classList.contains('q')), small = k.filter(([e]) => e.classList.contains('q')); return { scroll: card.scrollWidth, client: card.clientWidth, high: Math.round(b.height), tall: card.scrollHeight, words: words.map(([e, r]) => e.textContent.slice(0, 20) + ' ' + Math.round(r.left) + '-' + Math.round(r.right) + '@' + Math.round(r.top - b.top)), small: small.map(([e, r]) => e.textContent + ' ' + Math.round(r.left) + '-' + Math.round(r.right) + '@' + Math.round(r.top - b.top) + 'h' + Math.round(r.height)), off: k.filter(([e, r]) => r.right > b.right).length, cut: small.filter(([e]) => { const s = e.querySelector('span'), q = s.getBoundingClientRect(), r = e.getBoundingClientRect(); return q.width > r.width + .5; }).length, rows: new Set(small.map(([e, r]) => Math.round(r.top))).size }; }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 384, "height": 832}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers="block"); q = c.new_page(); er = []; q.on("pageerror", lambda e: er.append(str(e)[:300]))
    q.goto(SITE + "pillars/mythos/fort/?keep=1&hour=13", wait_until="load"); q.wait_for_function("window.__fortReady === true", timeout=120000); q.wait_for_timeout(500)
    at = q.evaluate("() => [Math.floor(window.__fort.S.cam.x), Math.floor(window.__fort.S.cam.y)]")
    q.evaluate("(css) => { const s = document.createElement('style'); s.id = 'own'; s.textContent = css; document.head.append(s); s.disabled = true; }", CSS)
    def shot(name): t = base64.b64encode(q.screenshot(type="jpeg", quality=80)).decode(); print(f"@@{name} {len(t)}"); [print("@" + t[i:i + 4000]) for i in range(0, len(t), 4000)]; print("@@end", flush=True)
    for t in TYPES:
        try:
            q.evaluate(LAY, [*at, t])
            for w in ("before", "after"):
                q.evaluate("(off) => { document.querySelector('#own').disabled = off; document.querySelector('#card .own')?.scrollIntoView({ block: 'center' }); }", w == "before"); q.wait_for_timeout(120); print(t, w, json.dumps(q.evaluate(SAY)), flush=True)
                if t in ("bathhouse", "market", "townhall", "road"): shot(t + "_" + w)
            q.evaluate("() => { const F = window.__fort; F.choose(null); F.mine.commit({ del: ['proof-card'] }); F.lay([]); F.C.R.census(); }")
        except Exception as e: print(t, "failed", str(e)[:400], flush=True)
    print("errors", er); b.close()

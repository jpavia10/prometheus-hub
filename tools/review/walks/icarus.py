"""Icarus's main task, walked by tools/review/place_probe.py: set a bankroll, log a closed trade that kept the rules and a losing one
that broke them, and see the line across the clouds take both; tap the broken one for its card. Never trades."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__icarusRoom && window.ICARUS && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent })"
    log["start"] = pg.evaluate("({ bank: ICARUS.getBankroll(), card: " + card + " })")
    pg.evaluate("document.getElementById('t-rules').click()"); pg.wait_for_timeout(300)
    pg.locator("#i-bank [name=b]").fill("5000"); pg.click("#i-bank button[type=submit]"); pg.wait_for_timeout(400)
    pg.evaluate("document.getElementById('t-log').click()"); pg.wait_for_timeout(300)
    f = pg.locator("#i-form")
    f.locator("[name=sym]").fill("SPY"); f.locator("[name=qty]").fill("5"); f.locator("[name=entry]").fill("100"); f.locator("[name=stop]").fill("99"); pg.wait_for_timeout(300)
    log["open_precheck"] = pg.evaluate("document.getElementById('i-precheck').textContent")
    f.locator("[name=exit]").fill("103"); f.locator("[name=why]").fill("Pullback to the 20-day average with a planned stop")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(500)
    f.locator("[name=sym]").fill("QQQ"); f.locator("[name=qty]").fill("10"); f.locator("[name=entry]").fill("50"); f.locator("[name=stop]").fill("49")
    f.locator("[name=exit]").fill("47"); f.locator("[name=kept]").select_option("no"); f.locator("[name=why]").fill("Moved the stop and held the loser")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["logged"] = pg.evaluate("({ geo: window.__icarusRoom.geo(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-line"))
    p = pg.evaluate("(() => { const g = window.__icarusRoom.geo().find((x) => x.tone === 'broke'); const a = g && window.__icarusRoom.at(g.x, g.y); return a ? { x: a[0], y: a[1] } : null; })()")
    if p and 0 < p["x"] < pg.viewport_size["width"] and 0 < p["y"] < pg.viewport_size["height"]:
        pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(900)
    log["chosen"] = pg.evaluate("({ sel: window.__icarusRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-trade"))
    ok = "scratch" not in (log["open_precheck"] or "").lower() and len(log["logged"]["geo"]) == 2
    log["result"] = "open trade not flagged by exit checks; both trades on the line" if ok else "check the log"

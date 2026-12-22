"""Polis's main task, walked by tools/review/place_probe.py: track a dated watch, move it to needs action (it moves to the left pan
and stays on the shared calendar), tap the left pan for its card, then resolve it: it leaves the scales and the shared calendar."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__polisRoom && window.POLIS && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent })"
    side = "(() => { const s = window.__polisRoom.sides(); return { act: s.act.length, watch: s.watch.length, resolved: s.resolved.length }; })()"
    log["start"] = pg.evaluate("({ sides: " + side + ", card: " + card + " })")
    f = pg.locator("#po-wform")
    f.locator("[name=jurisdiction]").select_option("County")
    f.locator("[name=title]").fill("Walk check: fence permit")
    f.locator("[name=due]").fill("2027-01-15")
    f.locator("[name=rule]").fill("Ask Kern County Planning whether a 6 ft fence needs a permit")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    cyc = "(() => { const row = [...document.querySelectorAll('#po-watches .po-wrow')].find((r) => r.textContent.includes('Walk check: fence permit')); const b = row && [...row.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Cycle State'); if (b) b.click(); return !!b; })()"
    log["cycled1"] = pg.evaluate(cyc); pg.wait_for_timeout(500)
    bus = "(() => (window.PB ? PB.deadlines.list() : []).filter((d) => d.source === 'polis' && /Walk check/.test(d.title)).length)()"
    log["needs_action"] = pg.evaluate("({ sides: " + side + ", onCalendar: " + bus + " })")
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1200)
    log["shots"].append(shot(pg, out, f"{dev}-04-scales"))
    p = pg.evaluate("(() => { const R = window.__polisRoom, c = R.pans.act.c, a = R.at(c[0] / 1080, c[1] / 1935); return a ? { x: a[0], y: a[1] } : null; })()")
    if p and 0 < p["x"] < pg.viewport_size["width"] and 0 < p["y"] < pg.viewport_size["height"]:
        pg.mouse.click(p["x"], p["y"] - 4); pg.wait_for_timeout(900)
    log["chosen"] = pg.evaluate("({ sel: window.__polisRoom.sel(), card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-pan"))
    log["cycled2"] = pg.evaluate(cyc); pg.wait_for_timeout(600)
    log["resolved"] = pg.evaluate("({ sides: " + side + ", onCalendar: " + bus + " })")
    ok = log["needs_action"]["onCalendar"] == 1 and log["resolved"]["onCalendar"] == 0 and log["chosen"]["sel"] == "act"
    log["result"] = "resolved watch left the scales and the calendar" if ok else "check the log"

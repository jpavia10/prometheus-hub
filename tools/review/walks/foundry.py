"""Foundry's main task, walked by tools/review/place_probe.py: the invention on the drafting table is drawn on the painted sheet;
turn to the next sheet from its edge, start the build from the card, then take it back with Undo."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__foundryRoom && window.FOUNDRY && document.querySelector('.place-go'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    log["start"] = pg.evaluate("({ focus: FOUNDRY.focus(), n: FOUNDRY.table().length, card: " + card + " })")
    pg.wait_for_timeout(2800)
    log["shots"].append(shot(pg, out, f"{dev}-04-sheet"))
    p = pg.evaluate("(() => { const R = window.__foundryRoom, q = R.sheet, a = R.at(q[1][0], q[1][1]), b = R.at(q[2][0], q[2][1]); return a && b ? { x: (a[0] + b[0]) / 2 - 6, y: (a[1] + b[1]) / 2 } : null; })()")
    if p and 0 < p["x"] < pg.viewport_size["width"] and 0 < p["y"] < pg.viewport_size["height"]:
        pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(900)
    log["turned"] = pg.evaluate("({ focus: FOUNDRY.focus(), card: " + card + " })")
    before = pg.evaluate("FOUNDRY.data().projects.length")
    pg.click(".place-go"); pg.wait_for_timeout(600)
    log["started"] = pg.evaluate("({ projects: FOUNDRY.data().projects.length, card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-05-started"))
    undo = pg.locator(".toast button").last
    if undo.count(): undo.click(); pg.wait_for_timeout(600)
    log["undone"] = pg.evaluate("FOUNDRY.data().projects.length")
    log["result"] = "started and taken back" if log["started"]["projects"] == before + 1 and log["undone"] == before and log["started"]["card"]["title"] == log["turned"]["card"]["title"] else "check the log"

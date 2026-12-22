"""Forge's main task, walked by tools/review/place_probe.py: hand Muse a task (the Muse anvil's count rises), mark it back and score
it, then clear it from the register: the score stays in Muse's record."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__forgeRoom && window.FORGE && document.querySelector('.place-go'))", timeout=20000, polling=400)
    pg.wait_for_timeout(1500)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    muse = "(() => { const p = FORGE.data().per.find((x) => x.ai === 'Muse'); return { open: p.open.length, scored: p.n }; })()"
    log["start"] = pg.evaluate("({ muse: " + muse + ", card: " + card + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-anvils"))
    pg.locator('[data-place-shelves] [data-item$="/hand"]').first.click(); pg.wait_for_timeout(900)   # the shelf's Hand out work, as a phone reaches the form
    f = pg.locator("#f-form")
    f.locator("[name=ai]").select_option("Muse"); f.locator("[name=title]").fill("Walk check: second read of the Kern rules")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(600)
    log["handed"] = pg.evaluate(muse)
    pg.on("dialog", lambda d: d.accept("9"))
    row = "(() => [...document.querySelectorAll('#f-mine .arow')].find((r) => r.textContent.includes('Walk check')))()"
    for _ in range(2):
        pg.evaluate("(() => { const r = " + row + "; const b = r && r.querySelector('button'); if (b) b.click(); })()"); pg.wait_for_timeout(500)
    log["scored"] = pg.evaluate(muse)
    pg.evaluate("(() => { const r = " + row + "; const b = r && r.querySelector('button'); if (b) b.click(); })()"); pg.wait_for_timeout(500)
    log["cleared"] = pg.evaluate("({ muse: " + muse + ", row: !!" + row + " })")
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1000)
    log["shots"].append(shot(pg, out, f"{dev}-05-after"))
    log["result"] = "score kept after clearing" if log["cleared"]["muse"]["scored"] == log["scored"]["scored"] and not log["cleared"]["row"] else "check the log"

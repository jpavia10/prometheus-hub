"""Foundry's main task, walked by tools/review/place_probe.py: the invention on the drafting table is drawn on the painted sheet; turn
to the next sheet from its edge; the gold button starts its build and lands on the build sheet under it (the title and the next-step
field in view). Write the next step, add a part with its cost, tick it in hand, mark the step done, take that back with Undo, move it
to the next stage. Reload: the build, its part and its next step are still there and still on the table. Then take it off the bench."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__foundryRoom && window.FOUNDRY && document.querySelector('.place-go') && document.querySelector('.f-sheet'))", timeout=20000, polling=400)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, sub: (document.querySelector('.place-sub') || {}).textContent, go: document.querySelector('.place-go').textContent, also: (document.querySelector('.place-also') || {}).textContent })"
    log["start"] = pg.evaluate("({ focus: FOUNDRY.focus(), n: FOUNDRY.table().length, card: " + card + " })")
    pg.wait_for_timeout(2800)
    log["shots"].append(shot(pg, out, f"{dev}-04-sheet"))
    p = pg.evaluate("(() => { const R = window.__foundryRoom, q = R.sheet, a = R.at(q[1][0], q[1][1]), b = R.at(q[2][0], q[2][1]); return a && b ? { x: (a[0] + b[0]) / 2 - 6, y: (a[1] + b[1]) / 2 } : null; })()")
    if p and 0 < p["x"] < pg.viewport_size["width"] and 0 < p["y"] < pg.viewport_size["height"]:
        pg.mouse.click(p["x"], p["y"]); pg.wait_for_timeout(900)
    log["turned"] = pg.evaluate("({ focus: FOUNDRY.focus(), card: " + card + " })")
    before = pg.evaluate("FOUNDRY.data().projects.length")
    pg.click(".place-go"); pg.wait_for_timeout(1200)
    log["started"] = pg.evaluate("() => { const s = document.querySelector('.f-sheet'), t = s.querySelector('.f-title').getBoundingClientRect(), f = s.querySelector('input[name=next]'); return { projects: FOUNDRY.data().projects.length, title: s.querySelector('.f-title').textContent, titleTop: Math.round(t.top), fieldBottom: f ? Math.round(f.getBoundingClientRect().bottom) : null, vh: innerHeight, said: (s.querySelector('.f-said') || {}).textContent }; }")
    log["shots"].append(shot(pg, out, f"{dev}-05-started"))
    pg.fill(".f-sheet input[name=next]", "Price the trailer axles"); pg.click(".f-sheet .f-next .f-go"); pg.wait_for_timeout(500)
    pg.fill(".f-sheet input[name=part]", "Trailer axle"); pg.fill(".f-sheet input[name=cost]", "240"); pg.click(".f-part-form .f-ghost"); pg.wait_for_timeout(500)
    pg.click(".f-parts li .f-part input"); pg.wait_for_timeout(500)
    log["worked"] = pg.evaluate("() => { const p = FOUNDRY.table()[FOUNDRY.focus()].project; return { next: p.next, parts: p.parts, said: (document.querySelector('.f-said') || {}).textContent, card: " + card + " }; }")
    log["shots"].append(shot(pg, out, f"{dev}-06-parts"))
    pg.click(".f-sheet .f-next .f-go"); pg.wait_for_timeout(500)
    log["done"] = pg.evaluate("() => { const p = FOUNDRY.table()[FOUNDRY.focus()].project; return { next: p.next, last: (p.log || []).slice(-1)[0], said: (document.querySelector('.f-said') || {}).textContent }; }")
    pg.click(".f-said .f-undo"); pg.wait_for_timeout(500)
    log["undone"] = pg.evaluate("() => { const p = FOUNDRY.table()[FOUNDRY.focus()].project; return { next: p.next, logs: (p.log || []).length }; }")
    pg.click(".f-stage-go"); pg.wait_for_timeout(500)
    log["staged"] = pg.evaluate("() => { const p = FOUNDRY.table()[FOUNDRY.focus()].project; return { stage: FOUNDRY.STAGES[p.stage], card: " + card + " }; }")
    log["shots"].append(shot(pg, out, f"{dev}-07-stage"))
    pg.reload(); pg.wait_for_function("!!(window.FOUNDRY && document.querySelector('.f-sheet'))", timeout=20000); pg.wait_for_timeout(1200)
    log["reloaded"] = pg.evaluate("() => { const it = FOUNDRY.table()[FOUNDRY.focus()]; return { onTable: it && it.t, project: !!(it && it.project), next: it && it.project && it.project.next, parts: it && it.project && it.project.parts.length, sheet: document.querySelector('.f-title').textContent }; }")
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(1500)
    log["shots"].append(shot(pg, out, f"{dev}-08-reloaded"))
    pid = pg.evaluate("FOUNDRY.table()[FOUNDRY.focus()].project.id")
    pg.on("dialog", lambda d: d.accept())
    pg.evaluate("(id) => FOUNDRY.shelve(id)", pid); pg.wait_for_timeout(500)
    log["after"] = pg.evaluate("FOUNDRY.data().projects.length")
    w = log["worked"]; ok = (log["started"]["projects"] == before + 1 and w["next"] == "Price the trailer axles" and len(w["parts"]) == 1 and w["parts"][0]["have"]
                             and log["done"]["next"] == "" and log["undone"]["next"] == "Price the trailer axles" and log["staged"]["stage"] == "Design"
                             and log["reloaded"]["project"] and log["reloaded"]["next"] == "Price the trailer axles" and log["after"] == before)
    log["result"] = "started, worked, undone, reloaded and taken back" if ok else "check the log"

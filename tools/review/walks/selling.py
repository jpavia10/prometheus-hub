"""Agora's main task, walked by tools/review/place_probe.py (22 Dec 2026, second room): the gold button on a held item clears its hold in
the room (tick what's true, name it, save), Undo puts it back exactly, clear it again; then the listing text and "It's listed", reload and
check it stayed listed; then "It sold" and "Shipped", each from the gold button, with the box's label showing the new stage."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__agoraRoom && window.AGORA", timeout=20000)
    card = "({ sel: window.__agoraRoom.sel(), kicker: (document.querySelector('.place-kicker') || {}).textContent, title: (document.querySelector('.place-title') || {}).textContent, go: (document.querySelector('.place-go') || {}).textContent, also: (document.querySelector('.place-also') || {}).textContent, step: window.__agoraRoom.step() })"
    lap = "(() => { const it = AGORA.items().find((x) => x.batch === 'MLT-001'); return it && { title: it.title, stage: it.stage, held: !!AGORA.blockerOf(it), price: it.price }; })()"
    log["start"] = pg.evaluate(card)
    log["laptops_before"] = pg.evaluate(lap)

    # 1. the gold button on the held laptops opens the step in the room
    pg.click("[data-place-now] .place-go"); pg.wait_for_timeout(700)
    log["hold_step"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-04-hold-step"))
    # saving with nothing ticked keeps it on hold and says why
    pg.click(".ag-step .place-go"); pg.wait_for_timeout(400)
    log["hold_refused"] = pg.evaluate("document.querySelector('.ag-msg').textContent")
    for box in pg.locator(".ag-step .ag-check input").all():
        box.check()
    pg.fill(".ag-step input[name=name]", 'Dell 17.3" laptops')
    pg.click(".ag-step .place-go"); pg.wait_for_timeout(1200)
    log["cleared"] = pg.evaluate(card)
    log["laptops_cleared"] = pg.evaluate(lap)
    log["shots"].append(shot(pg, out, f"{dev}-05-off-hold"))

    # 2. Undo puts it back exactly, then clear it again
    pg.click("[data-place-now] .place-also"); pg.wait_for_timeout(900)
    log["undone"] = pg.evaluate(lap)
    pg.evaluate("window.__agoraRoom.open(AGORA.items().find((x) => x.batch === 'MLT-001').id)"); pg.wait_for_timeout(600)
    for box in pg.locator(".ag-step .ag-check input").all():
        box.check()
    pg.fill(".ag-step input[name=name]", 'Dell 17.3" laptops')
    pg.click(".ag-step .place-go"); pg.wait_for_timeout(1000)

    # 3. the listing text, then "It's listed"; cancel once first
    pg.click("[data-place-now] .place-go"); pg.wait_for_timeout(600)
    log["list_step"] = pg.evaluate(card)
    pg.click(".ag-step .place-also:not(.ag-copy)"); pg.wait_for_timeout(500)
    log["after_cancel"] = pg.evaluate(card)
    pg.click("[data-place-now] .place-go"); pg.wait_for_timeout(600)
    log["shots"].append(shot(pg, out, f"{dev}-06-listing-text"))
    pg.click(".ag-step .place-go"); pg.wait_for_timeout(1000)
    log["listed"] = pg.evaluate(card)

    # 4. reload: it is still listed and still off hold
    pg.reload(); pg.wait_for_function("window.__agoraRoom && window.AGORA", timeout=20000); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate(lap)
    pg.evaluate("window.__agoraRoom.choose(AGORA.items().find((x) => x.batch === 'MLT-001').id)"); pg.wait_for_timeout(600)
    log["reload_card"] = pg.evaluate(card)

    # 5. it sold (one tap, the fields are filled in), then shipped
    pg.click("[data-place-now] .place-go"); pg.wait_for_timeout(600)
    pg.click(".ag-step .place-go"); pg.wait_for_timeout(1000)
    log["sold"] = pg.evaluate(card)
    pg.click("[data-place-now] .place-go"); pg.wait_for_timeout(600)
    pg.fill(".ag-step input[name=shipping]", "18.50"); pg.fill(".ag-step input[name=packaging]", "0")
    pg.click(".ag-step .place-go"); pg.wait_for_timeout(1000)
    log["shipped"] = pg.evaluate(card)
    log["laptops_end"] = pg.evaluate(lap)
    log["shots"].append(shot(pg, out, f"{dev}-07-shipped"))

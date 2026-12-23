"""Odyssey's main task, walked by tools/review/place_probe.py: look out of the window at a trip, turn to another, open it (the trip opens
as its own room over the page), go back to the room, open the filing sheet and cancel it, open it again and file a trip with its return before its departure (refused) and a real one (filed:
it opens in its room), change its name and take that back with Undo, reload (the trip and its room come back), then back to the room."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__odyRoom && window.__odyRoom.photo()", timeout=20000)
    g = pg.evaluate("() => { const R = window.__odyRoom, q = R.glass.map((p) => R.at(p[0], p[1])); return { x: (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4 + 40, y: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, trip: R.trip().name, photo: R.photo().cap }; }")
    log["window"] = g
    pg.mouse.move(g["x"] + 60, g["y"]); pg.mouse.down(); pg.mouse.move(g["x"] - 40, g["y"], steps=6); pg.mouse.move(g["x"] - 120, g["y"], steps=6); pg.mouse.up(); pg.wait_for_timeout(1500)
    log["swiped"] = pg.evaluate("({ trip: window.__odyRoom.trip().name, photo: window.__odyRoom.photo().cap, kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-04-window"))
    pg.mouse.click(g["x"], g["y"]); pg.wait_for_timeout(1600)
    log["opened"] = pg.evaluate("() => { const r = document.querySelector('.oy-room'), c = r && !r.hidden ? r.querySelector('.trip') : null; return c ? { trip: c.querySelector('h3').textContent, photo: (c.querySelector('.jr-title') || {}).textContent, hash: location.hash, photoTop: Math.round((c.querySelector('.jr-stage') || c).getBoundingClientRect().top), roomScreens: +(r.scrollHeight / innerHeight).toFixed(1) } : null; }")
    log["shots"].append(shot(pg, out, f"{dev}-05-trip"))
    pg.click(".oy-back"); pg.wait_for_timeout(900)
    log["back"] = pg.evaluate("({ open: !document.querySelector('.oy-room').hidden, hash: location.hash, y: Math.round(scrollY) })")
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(600)
    # "File a trip" beside the gold button opens the filing sheet over the room (round 2, 23 Dec 2026); Back to the room cancels it
    pg.click(".place-also"); pg.wait_for_timeout(700)
    log["sheet_cancel"] = pg.evaluate("({ open: !document.querySelector('.oy-sheet').hidden, hash: location.hash })")
    pg.click(".oy-sheet .oy-back"); pg.wait_for_timeout(700)
    log["sheet_cancel"]["after"] = pg.evaluate("({ open: !document.querySelector('.oy-sheet').hidden, hash: location.hash, formHome: !!document.querySelector('#app #o-form') })")
    pg.click(".place-also"); pg.wait_for_timeout(900)
    log["form_seen"] = pg.evaluate("() => { const r = document.querySelector('#o-form').getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > 0 && !!document.querySelector('.oy-sheet #o-form'); }")
    log["shots"].append(shot(pg, out, f"{dev}-06-form"))
    before = pg.evaluate("JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').length")
    pg.fill("#o-form input[name=name]", "Probe: coast weekend")
    pg.fill("#o-form input[name=start]", "2027-03-12"); pg.fill("#o-form input[name=end]", "2027-03-10"); pg.click("#o-form button[type=submit]"); pg.wait_for_timeout(600)
    log["backwards"] = pg.evaluate("(b) => JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').length - b", before)
    pg.fill("#o-form input[name=end]", "2027-03-14"); pg.click("#o-form button[type=submit]"); pg.wait_for_timeout(1200)
    log["filed"] = pg.evaluate("(b) => JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').length - b", before)
    log["filed_room"] = pg.evaluate("() => { const r = document.querySelector('.oy-room:not(.oy-sheet)'); return r.hidden ? null : { trip: r.querySelector('h3').textContent, packing: r.querySelectorAll('.check-col:first-child .check').length, houseShown: [...r.querySelectorAll('.oy-house .check')].filter((c) => c.offsetParent).length, said: (r.querySelector('.oy-said') || {}).textContent || '', toast: (document.querySelector('.toast') || {}).textContent || '', sheetOpen: !document.querySelector('.oy-sheet').hidden, hash: location.hash }; }")
    log["shots"].append(shot(pg, out, f"{dev}-07-filed"))
    # change its name, then take it back
    pg.click(".oy-room .oy-acts button:has-text('Change name or dates')"); pg.wait_for_timeout(300)
    pg.fill(".oy-room form[aria-label='Change this trip'] input[name=name]", "Probe: coast weekend, renamed"); pg.click(".oy-room form[aria-label='Change this trip'] button[type=submit]"); pg.wait_for_timeout(800)
    log["renamed"] = pg.evaluate("document.querySelector('.oy-room:not(.oy-sheet) h3').textContent")
    log["renamed_said"] = pg.evaluate("(document.querySelector('.oy-room:not(.oy-sheet) .oy-said') || {}).textContent || ''")
    pg.click(".oy-room:not(.oy-sheet) .oy-said button:has-text('Undo')"); pg.wait_for_timeout(800)
    log["undone"] = pg.evaluate("document.querySelector('.oy-room:not(.oy-sheet) h3').textContent")
    pg.reload(wait_until="load"); pg.wait_for_timeout(2500)
    log["reloaded"] = pg.evaluate("() => { const r = document.querySelector('.oy-room'); return { hash: location.hash, open: !!r && !r.hidden, trip: r && !r.hidden ? r.querySelector('h3').textContent : null, kept: JSON.parse(localStorage.getItem('prometheus.odyssey.trips') || '[]').some((t) => t.name === 'Probe: coast weekend') }; }")
    if log["reloaded"]["open"]:
        pg.click(".oy-back"); pg.wait_for_timeout(900)
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(900)
    log["now_after"] = pg.evaluate("({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-08-next-trip"))

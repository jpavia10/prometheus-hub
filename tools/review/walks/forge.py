"""Forge's main task, walked by tools/review/place_probe.py (22 Dec 2026, second room): the gold card names the first hand-out that came
back and isn't checked yet. "Open it" opens that hand-out in the room (who, what, what came back, the folder). "I've looked at it" marks
it on this phone and the gold card moves to the next one, with Undo; Undo puts it back exactly; mark it again; reload: still marked.
Then hand Muse a task with the short form (the hand-out opens in the room, Undo takes it back), hand it out again, mark it back, score it
in the room, and take it off the list: the score stays in Muse's record."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("!!(window.__forgeRoom && window.FORGE && window.FORGE.data().snapState !== 'loading' && document.querySelector('.place-go'))", timeout=30000, polling=400)
    pg.wait_for_timeout(1200)
    card = "({ kicker: document.querySelector('.place-kicker').textContent, title: document.querySelector('.place-title').textContent, go: document.querySelector('.place-go').textContent })"
    case = "(() => { const c = document.querySelector('[data-f-case]'); return { hidden: c.hidden, kicker: (c.querySelector('.f-case-kicker') || {}).textContent || '', title: (c.querySelector('.f-case-title') || {}).textContent || '', said: (c.querySelector('.f-case-said span') || {}).textContent || '', go: (c.querySelector('.f-case-go') || {}).textContent || '', links: [...c.querySelectorAll('.f-case-links a')].map((a) => a.textContent), top: Math.round(c.getBoundingClientRect().top) }; })()"
    looked = "JSON.stringify(window.FORGE.data().looked)"
    muse = "(() => { const p = FORGE.data().per.find((x) => x.ai === 'Muse'); return { open: p.open.length, scored: p.n }; })()"
    log["start"] = pg.evaluate("({ card: " + card + ", looked: " + looked + " })")
    log["shots"].append(shot(pg, out, f"{dev}-04-anvils"))
    pg.click(".place-go"); pg.wait_for_timeout(1000)                                  # Open it
    log["opened"] = pg.evaluate(case)
    log["gold_when_open"] = pg.evaluate(card)                                          # round 2: the gold button is now the hand-out's own action
    log["shots"].append(shot(pg, out, f"{dev}-05-open"))
    before = pg.evaluate(looked)
    has_go = log["opened"]["go"] == "I've looked at it"
    if has_go:
        pg.click(".f-case-go"); pg.wait_for_timeout(700)                             # I've looked at it
        log["marked"] = pg.evaluate("({ case: " + case + ", card: " + card + ", looked: " + looked + " })")
        log["shots"].append(shot(pg, out, f"{dev}-06-looked"))
        pg.click(".f-case-said button"); pg.wait_for_timeout(600)                     # Undo
        log["undone"] = pg.evaluate("(b) => ({ same: " + looked + " === b, card: " + card + " })", before)
        pg.click(".f-case-go"); pg.wait_for_timeout(600)                             # mark it again
        pg.reload(); pg.wait_for_function("!!(window.__forgeRoom && window.FORGE.data().snapState !== 'loading' && document.querySelector('.place-go'))", timeout=30000); pg.wait_for_timeout(1200)
        log["after_reload"] = pg.evaluate("({ card: " + card + ", looked: " + looked + " })")
        log["shots"].append(shot(pg, out, f"{dev}-07-reloaded"))
        pg.evaluate("window.__forgeRoom.closeCase()")
    # the list: grouped by who has it, a few rows each before Show more; measure how tall it is on this screen
    pg.evaluate("window.FORGE.showIn('todo', 'all')"); pg.wait_for_timeout(900)
    log["list"] = pg.evaluate("(() => { const t = document.getElementById('f-tasks'), f = document.getElementById('f-filters'); const top = f.getBoundingClientRect().top, bot = t.getBoundingClientRect().bottom; return { screens: Math.round((bot - top) / innerHeight * 10) / 10, groups: t.querySelectorAll('.tgroup').length, rows: t.querySelectorAll('details.trow').length, more: t.querySelectorAll('.f-showmore').length, head: (t.querySelector('.sub') || {}).textContent }; })()")
    log["shots"].append(shot(pg, out, f"{dev}-07b-list"))
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(400)
    # hand out work: the short form, then the hand-out in the room
    pg.locator('[data-place-shelves] [data-item$="/hand"]').first.click(); pg.wait_for_timeout(900)
    f = pg.locator("#f-form")
    f.locator("[name=ai]").select_option("Muse"); f.locator("[name=title]").fill("Walk check: second read of the Kern rules")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(900)
    log["handed"] = pg.evaluate("({ muse: " + muse + ", case: " + case + " })")
    log["shots"].append(shot(pg, out, f"{dev}-08-handed"))
    pg.click(".f-case-said button"); pg.wait_for_timeout(600)                         # Undo: taken back
    log["taken_back"] = pg.evaluate("({ muse: " + muse + ", mine: FORGE.data().assignments.filter((a) => a.title.startsWith('Walk check')).length })")
    pg.locator('[data-place-shelves] [data-item$="/hand"]').first.click(); pg.wait_for_timeout(700)
    f.locator("[name=ai]").select_option("Muse"); f.locator("[name=title]").fill("Walk check: second read of the Kern rules")
    f.locator("button[type=submit]").click(); pg.wait_for_timeout(900)
    pg.click(".f-case-go"); pg.wait_for_timeout(600)                                 # It's back
    pg.locator(".f-case-score input").fill("9"); pg.locator(".f-case-score button").click(); pg.wait_for_timeout(600)
    log["scored"] = pg.evaluate("({ muse: " + muse + ", case: " + case + " })")
    pg.click(".f-case-go"); pg.wait_for_timeout(600)                                 # Take it off your list
    log["cleared"] = pg.evaluate("({ muse: " + muse + ", row: [...document.querySelectorAll('#f-mine .arow')].some((r) => r.textContent.includes('Walk check')) })")
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(800)
    log["shots"].append(shot(pg, out, f"{dev}-09-after"))
    ok = log["handed"]["case"]["said"].startswith("Handed to Muse") and log["taken_back"]["mine"] == 0 and log["cleared"]["muse"]["scored"] == log["scored"]["muse"]["scored"] and not log["cleared"]["row"]
    if has_go:
        ok = ok and log["marked"]["case"]["said"].startswith("Marked as looked at") and log["undone"]["same"] and log["after_reload"]["looked"] != before and log["after_reload"]["card"]["title"] != log["start"]["card"]["title"]
    log["result"] = ("opened the hand-out, looked at it, undone exactly, kept after reload; " if has_go else "no board hand-out to open; ") + "handed out, taken back, scored, score kept" if ok else "check the log"

"""Piano's main task, walked by tools/review/place_probe.py: tap the painted piano to play tonight's standard (the keys light, the bar on
the music desk moves), tap the desk for another song, strum the guitar, stop. Also counts the bars of the 40 standards the player
cannot read (there were about one in seven)."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__pianoRoom && window.PIANO_APP && window.__pianoRoom.desk()", timeout=20000)
    c = "(name) => { const R = window.__pianoRoom, P = R[name], q = P.map((v) => R.at(v[0], v[1])); const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }; }"
    log["unread_bars"] = pg.evaluate("() => window.PIANO_APP.standards().reduce((n, t) => n + t.bars.filter((b) => !/^\\(/.test(String(b)) && !window.PIANO_APP.chord(String(b).split(' ')[0])).length, 0)")
    k = pg.evaluate(c, "keys")
    pg.mouse.click(k["x"], k["y"] - 20); pg.wait_for_timeout(2600)
    log["playing"] = pg.evaluate("() => { const l = window.PIANO_APP.live(); return l ? { song: l.song && l.song.t, bar: l.bar, chord: l.name, kicker: document.querySelector('.place-kicker').textContent, go: document.querySelector('.place-go').textContent } : null; }")
    log["shots"].append(shot(pg, out, f"{dev}-04-playing"))
    d = pg.evaluate(c, "deskQuad")
    pg.mouse.click(d["x"], d["y"]); pg.wait_for_timeout(1800)
    log["next_song"] = pg.evaluate("() => { const l = window.PIANO_APP.live(); return { desk: window.__pianoRoom.desk().t, playing: l && l.song && l.song.t }; }")
    g = pg.evaluate(c, "guitar")
    pg.mouse.click(g["x"], g["y"]); pg.wait_for_timeout(400)
    log["shots"].append(shot(pg, out, f"{dev}-05-next-song"))
    pg.click(".place-go"); pg.wait_for_timeout(600)
    log["stopped"] = pg.evaluate("() => ({ playing: window.PIANO_APP.playing(), kicker: document.querySelector('.place-kicker').textContent, go: document.querySelector('.place-go').textContent })")
    # tonight's practice (22 Dec 2026, second room): a clean rep from the gold card while it plays, stop, then log what the piano counted
    # in one tap from the gold card; the slip, the gold card and the shelf say so; reload and it is still there; Undo takes it back exactly.
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(400)
    log["before"] = pg.evaluate("() => ({ ladder: window.PIANO_APP.ladder(), sessions: window.PIANO_APP.sessions().length })")
    pg.click(".place-go"); pg.wait_for_timeout(50000)          # play for most of a minute: the piano counts it
    pg.click(".place-also"); pg.wait_for_timeout(500)          # Clean rep
    log["rep"] = pg.evaluate("() => ({ ladder: window.PIANO_APP.ladder(), said: document.querySelector('.p-slip-said').textContent, sub: document.querySelector('.place-sub').textContent })")
    pg.click(".place-go"); pg.wait_for_timeout(800)            # Stop
    log["after_stop"] = pg.evaluate("() => ({ kicker: document.querySelector('.place-kicker').textContent, go: document.querySelector('.place-go').textContent, slip: document.querySelector('.p-slip-log-go').textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-06-stopped"))
    pg.click(".place-go"); pg.wait_for_timeout(800)            # Log N minutes
    log["logged"] = pg.evaluate("() => ({ sessions: window.PIANO_APP.sessions().length, said: document.querySelector('.p-slip-said').textContent, kicker: document.querySelector('.place-kicker').textContent, shelf: !!document.querySelector('[data-shelf=\"log\"] .place-tag') })")
    s = pg.evaluate("() => { const el = document.querySelector('[data-practice]'); el.scrollIntoView({ block: 'start' }); return Math.round(el.getBoundingClientRect().top); }"); pg.wait_for_timeout(500)
    log["shots"].append(shot(pg, out, f"{dev}-07-logged"))
    pg.reload(); pg.wait_for_function("window.__pianoRoom && window.PIANO_APP", timeout=20000); pg.wait_for_timeout(1200)
    log["after_reload"] = pg.evaluate("() => ({ sessions: window.PIANO_APP.sessions().length, ladder: window.PIANO_APP.ladder(), kicker: document.querySelector('.place-kicker').textContent })")
    pg.click(".p-slip-rep"); pg.wait_for_timeout(400)
    pg.click(".p-slip-undo"); pg.wait_for_timeout(400)
    log["undo_rep"] = pg.evaluate("() => window.PIANO_APP.ladder()")
    log["shots"].append(shot(pg, out, f"{dev}-08-slip"))

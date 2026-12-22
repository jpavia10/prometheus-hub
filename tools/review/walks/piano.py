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

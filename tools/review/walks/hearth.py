"""Hearth's main task, walked by tools/review/place_probe.py (22 Dec 2026): press the gold button, land on the project it names at its
next step, mark that step done, see what changed (the card, the gold button above), undo it, do it again, reload and check it stayed.
Then look into a lit window and open that room. Also measures each tab's height in phone screens (the second room: about 5 at most)."""


def walk(pg, out, dev, log, shot):
    pg.wait_for_function("window.__hearthRoom && window.HEARTH && window.HEARTH.openNext", timeout=20000)
    gold = "({ title: (document.querySelector('.place-title') || {}).textContent, go: (document.querySelector('.place-go') || {}).textContent })"
    log["gold_before"] = pg.evaluate(gold)
    pg.click(".place-go"); pg.wait_for_timeout(1600)
    card = """() => { const c = document.querySelector('#h-next'); if (!c || c.hidden) return null; const r = c.getBoundingClientRect(), s = c.querySelector('.h-next-step b'), t = c.querySelector('.h-next-title');
      return { top: Math.round(r.top), title: t && t.textContent, next: s && s.textContent, count: (c.querySelector('.h-next-count') || {}).textContent, goInView: (() => { const b = c.querySelector('.h-next-go'); if (!b) return null; const q = b.getBoundingClientRect(); return q.top > 0 && q.bottom < innerHeight; })() }; }"""
    log["landed"] = pg.evaluate(card)
    log["shots"].append(shot(pg, out, f"{dev}-04-gold-landing"))
    pg.click("#h-next .h-next-go"); pg.wait_for_timeout(900)
    log["marked"] = pg.evaluate("() => ({ said: (document.querySelector('.h-next-done p') || {}).textContent, toast: (document.querySelector('.toast') || {}).textContent, card: (document.querySelector('#h-next .h-next-count') || {}).textContent })")
    log["gold_after_mark"] = pg.evaluate(gold)
    log["shots"].append(shot(pg, out, f"{dev}-05-marked"))
    pg.click("#h-next [data-action=undo]"); pg.wait_for_timeout(800)
    log["undone"] = pg.evaluate("() => ({ count: (document.querySelector('#h-next .h-next-count') || {}).textContent, deck: localStorage.getItem('hearth.deck.stages.v1') })")
    log["gold_after_undo"] = pg.evaluate(gold)
    pg.click("#h-next .h-next-go"); pg.wait_for_timeout(700)
    pg.click("#h-next .h-next-done .btn:not(.quiet)"); pg.wait_for_timeout(1500)
    log["on_house"] = pg.evaluate("() => ({ y: Math.round(scrollY), sel: window.__hearthRoom.sel(), title: (document.querySelector('.place-title') || {}).textContent })")
    log["shots"].append(shot(pg, out, f"{dev}-06-on-the-house"))
    pg.reload(wait_until="load"); pg.wait_for_timeout(2500)
    log["after_reload"] = pg.evaluate("() => ({ deck: localStorage.getItem('hearth.deck.stages.v1'), gold: (document.querySelector('.place-title') || {}).textContent })")
    tabs = """() => { const out = {}; for (const id of ['house', 'phases', 'inv', 'upkeep']) { const b = document.querySelector('#t-' + id); if (b) b.click(); const p = document.querySelector('#p-' + id);
      out[id] = p ? +(p.getBoundingClientRect().height / 832).toFixed(1) : null; } const j = document.querySelector('#h-jobbook'); if (j) { document.querySelector('#t-phases').click(); j.open = true; out.jobbook_open = +(j.getBoundingClientRect().height / 832).toFixed(1); j.open = false; }
      const ops = document.querySelector('#h-ops-v2'); out.ops_in_jobbook = !!(ops && ops.closest('#h-jobbook')); return out; }"""
    log["tab_screens"] = pg.evaluate(tabs)
    # undo the walk's own tick so a later run starts where this one did
    pg.evaluate("() => { const b = document.querySelector('#h-next'); window.HEARTH.openNext(1); const st = JSON.parse(localStorage.getItem('hearth.deck.stages.v1') || '{}'); const k = Object.keys(st).find((x) => st[x].done); if (k) { const i = document.querySelector('#h-next .h-steps input:checked'); if (i) i.click(); } }")
    pg.wait_for_timeout(500)
    pg.evaluate("scrollTo(0, 0)"); pg.wait_for_timeout(900)
    centre = "(id) => { const R = window.__hearthRoom, p = R.places.find((x) => x.room === id), q = p.q.map((v) => R.at(v[0], v[1])); return { x: (q[0][0] + q[2][0]) / 2, y: (q[0][1] + q[2][1]) / 2 }; }"
    g = pg.evaluate(centre, "living")
    pg.mouse.click(g["x"], g["y"]); pg.wait_for_timeout(1200)
    pg.mouse.click(g["x"], g["y"]); pg.wait_for_timeout(1500)
    log["opened_room"] = pg.evaluate("() => { const v = document.querySelector('#h-room-view'); return v && !v.hidden ? { room: v.querySelector('h2').textContent, top: Math.round(v.getBoundingClientRect().top) } : null; }")
    log["shots"].append(shot(pg, out, f"{dev}-07-room-open"))

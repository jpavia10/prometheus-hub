#!/usr/bin/env python3
"""Mythos R1 browser acceptance (V4.1 31-MYTHOS-01, 02, 08) at 390x844 and 3440x1440.

Drives the Living Table only through what a player sees and taps: makes a blank world with three custom fields and a
character, plays ten turns by typing and pressing Preview then Confirm, is refused an out-of-bounds turn and a stale one
(another tab saved first), undoes as a new revision, abandons a preview by reloading, reloads, and plays on. Along the way it
checks that no control is clipped or covered (every visible control is scrolled to and hit-tested), that the page never
scrolls sideways, that nothing leaves the browser (no cross-origin or fetch/XHR request while playing), that every
localStorage key outside prometheus.mythos.worlds / prometheus.mythos.activeWorld is byte-identical afterwards, keyboard
play (Enter previews, focus lands on Confirm, Escape cancels), the phone World sheet, reduced motion, and zero script errors.

    python3 tools/review/mythos_r1.py http://127.0.0.1:8390/ --out review-mythos [--before http://127.0.0.1:8391/]

Writes <out>/mythos-r1.json and screenshots; exits 1 if any check fails. Fixtures are invented (no real records)."""
import argparse, json, os, sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

TURNS = [
    "We light the way across the causeway; Torches -1",
    "go to the Drowned Chapel",
    "fact: The tide answers lies",
    "toggle Bell rung",
    "roll d20 vs 10 then Torches +2 else Torches -1",
    "Ione hums the ferryman's hymn and the water stills",
    "Torches +1; Place = The Bell Tower",
    "gain 1 Torches",
    "lose 1 Torches",
    "roll 2d6+1 vs 7 then Torches -1 else Torches +1",
]
OWN = {"prometheus.mythos.worlds", "prometheus.mythos.activeWorld"}
SIZES = [("phone", 390, 844), ("ultrawide", 3440, 1440)]

CLIP_JS = """(scope) => {
  const root = document.querySelector(scope); if (!root) return { checked: 0, bad: ['no ' + scope] };
  const bad = []; let checked = 0;
  const els = [...root.querySelectorAll('button, input, select, textarea, summary, a[href]')].filter((e) => {
    if (e.closest('[hidden]') || e.closest('details:not([open]) > :not(summary)')) return false;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  });
  for (const e of els) {
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = e.getBoundingClientRect(); checked++;
    const label = (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().slice(0, 40);
    if (r.left < -1 || r.right > innerWidth + 1) { bad.push('off-screen sideways: ' + label); continue; }
    if (r.width < 24 || r.height < 24) { bad.push(`too small ${Math.round(r.width)}x${Math.round(r.height)}: ` + label); continue; }
    const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 2), y = Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 2);
    const hit = document.elementFromPoint(x, y);
    if (!hit || !(hit === e || e.contains(hit) || (e.labels && [...e.labels].some((l) => l.contains(hit)))))
      bad.push('covered: ' + label + ' by ' + (hit ? (hit.className || hit.tagName) : 'nothing').toString().slice(0, 40));
  }
  return { checked, bad, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
}"""


def run(base, out, before_base=None):
    os.makedirs(out, exist_ok=True)
    origin = urlparse(base).netloc
    results = {"base": base, "sizes": {}}
    allok = True
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for name, w, h in SIZES:
            r = {}
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, service_workers="block",
                                has_touch=name == "phone", is_mobile=name == "phone")
            errors, during = [], []
            playing = {"on": False}

            def on_req(req):
                if playing["on"]:
                    host = urlparse(req.url).netloc
                    if host != origin or req.resource_type in ("fetch", "xhr", "websocket", "eventsource", "ping"):
                        during.append(f"{req.resource_type} {req.url[:90]}")
            ctx.on("request", on_req)
            ctx.route("**/*", lambda route, req: route.abort() if urlparse(req.url).netloc != origin else route.continue_())
            p = ctx.new_page()
            p.on("pageerror", lambda e: errors.append(((getattr(e, "stack", None) or str(e)).replace("\n", " | "))[:400]))
            p.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" and "Failed to load resource" not in m.text else None)

            if before_base:   # main, in a context of its own (the play context only lets its own origin through)
                bc = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, service_workers="block", has_touch=name == "phone", is_mobile=name == "phone")
                pb = bc.new_page(); pb.goto(before_base + "pillars/mythos/", wait_until="load"); pb.wait_for_timeout(900)
                pb.screenshot(path=f"{out}/{name}-0-before-main.png"); bc.close()

            # invented canon from an earlier session, plus another pillar's record: both must come through untouched
            p.goto(base + "pillars/mythos/", wait_until="load")
            p.evaluate("""() => { localStorage.setItem('prometheus.mythos.entries', JSON.stringify([{ id: 'fx1', at: '2026-01-02T00:00:00.000Z', kind: 'Essay / Draft', title: 'Fixture chapter', tag: 'r1-proof', body: 'Invented for the R1 proof.', updated: '2026-01-02' }]));
              localStorage.setItem('prometheus.mythos.beats', JSON.stringify([{ id: 'fb1', at: '2026-01-02T00:00:00.000Z', arc: 1, title: 'Fixture beat', summary: 'Invented for the R1 proof.' }]));
              localStorage.setItem('prometheus.mythos.motifs', JSON.stringify([{ id: 'fm1', at: '2026-01-02T00:00:00.000Z', key: 'Am', note: 'Fixture motif' }]));
              localStorage.setItem('prometheus.hearth.items', JSON.stringify([{ id: 'fh1', name: 'Fixture lamp' }])); }""")
            p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt")   # same page, new hash: the tab follows it
            p.reload(wait_until="load"); p.wait_for_selector(".lt"); p.wait_for_timeout(1200)
            snap = lambda: p.evaluate("() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }")
            pre = snap()
            r["tab_selected"] = p.evaluate("document.querySelector('[data-tab=table]').getAttribute('aria-selected')") == "true"
            r["starts_blank"] = p.evaluate("document.querySelector('.lt').dataset.mode") == "create"

            # ---- MYTHOS-01: a blank world with custom fields, through the form ----
            playing["on"] = True
            p.fill(".lt-newworld [name=name]", "The Drowned Bell")
            p.fill(".lt-newworld [name=premise]", "A city under a tide that answers lies.")
            fields = [("Torches", "int", "3", "0", "9", ""), ("Place", "string", "The Salt Stair", "", "", ""), ("Bell rung", "boolean", "no", "", "", ""), ("Weather", "enum", "Fog", "", "", "Clear, Fog, Storm")]
            for i, (label, typ, dflt, mn, mx, opts) in enumerate(fields):
                p.get_by_role("button", name="Add a field", exact=True).click()
                row = p.locator(".lt-newworld .lt-frow").nth(i)
                row.locator("[name=label]").fill(label); row.locator("[name=type]").select_option(typ)
                if typ == "enum": row.locator("[name=options]").fill(opts)
                row.locator("[name=default]").fill(dflt)
                if mn: row.locator("[name=min]").fill(mn)
                if mx: row.locator("[name=max]").fill(mx)
            p.fill(".lt-newworld [name=cname]", "Ione"); p.fill(".lt-newworld [name=cfacts]", "The last ferryman")
            c = p.evaluate(CLIP_JS, ".lt"); r["create_clipped"] = c
            p.evaluate("document.querySelector('.tabs').scrollIntoView({ block: 'start' })"); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-1-create.png", full_page=name == "phone")
            p.get_by_role("button", name="Create world", exact=True).click(); p.wait_for_function("!!window.MYTHOS_TABLE.world", timeout=10000)
            W = lambda pg=p: pg.evaluate("(() => { const w = window.MYTHOS_TABLE.world; return w && { rev: w.rev, turns: w.turns, values: w.values, facts: w.facts.length, digest: window.MYTHOS_WORLD.digest(w), log: w.log.length }; })()")
            w0 = W(); r["created"] = w0
            r["blank_world_ok"] = bool(w0) and w0["turns"] == 0 and w0["values"] == {"torches": 3, "place": "The Salt Stair", "bell_rung": False, "weather": "Fog"}

            # ---- MYTHOS-02 through MYTHOS-08: ten committed turns by typing and tapping ----
            digests = []
            for i, t in enumerate(TURNS):
                p.fill("#lt-action", t)
                if i == 0:   # keyboard: Enter previews and focus lands on Confirm; Escape cancels; Enter again previews
                    p.focus("#lt-action"); p.keyboard.press("Enter"); p.wait_for_selector(".lt-confirm")
                    r["kbd_focus_confirm"] = p.evaluate("document.activeElement && document.activeElement.classList.contains('lt-confirm')")
                    p.keyboard.press("Escape"); r["kbd_escape_cancels"] = p.locator(".lt-proposal").is_hidden()
                    p.focus("#lt-action"); p.keyboard.press("Enter"); p.wait_for_selector(".lt-confirm"); p.keyboard.press("Enter")
                else:
                    p.get_by_role("button", name="Preview", exact=True).click(); p.wait_for_selector(".lt-confirm")
                    if i == 4:
                        r["preview_clipped"] = p.evaluate(CLIP_JS, ".lt-compose")
                        p.locator(".lt-compose").scroll_into_view_if_needed(); p.screenshot(path=f"{out}/{name}-2-preview.png")
                    p.click(".lt-confirm")
                p.wait_for_function(f"window.MYTHOS_TABLE.world.rev >= {w0['rev'] + i + 1} && !document.querySelector('.lt[aria-busy=true]')", timeout=10000); digests.append(W()["digest"])
            w10 = W(); r["after_ten"] = w10
            r["ten_turns"] = w10["turns"] == 10 and w10["rev"] == w0["rev"] + 10 and len(set(digests)) >= 6   # narration-only and there-and-back turns can repeat a state
            r["play_clipped"] = p.evaluate(CLIP_JS, ".lt")
            p.evaluate("scrollTo(0, document.body.scrollHeight)"); p.wait_for_timeout(250)
            p.screenshot(path=f"{out}/{name}-3-ten-turns.png")

            # invalid: out of bounds is refused with a reason and nothing to confirm
            p.fill("#lt-action", "Torches +50"); p.get_by_role("button", name="Preview", exact=True).click(); p.wait_for_timeout(150)
            r["invalid_refused"] = p.locator(".lt-confirm").count() == 0 and "above 9" in p.inner_text(".lt-proposal") and W()["rev"] == w10["rev"]
            p.get_by_role("button", name="Change it", exact=True).click()

            # stale (a): another tab saves while this one holds a preview: the preview is withdrawn and the world reloaded
            p.fill("#lt-action", "Torches -1"); p.get_by_role("button", name="Preview", exact=True).click(); p.wait_for_selector(".lt-confirm")
            p2 = ctx.new_page(); p2.goto(base + "pillars/mythos/#table", wait_until="load"); p2.wait_for_selector(".lt-input")
            before_other = W()["rev"]
            p2.fill("#lt-action", "fact: Another tab was here"); p2.get_by_role("button", name="Preview", exact=True).click(); p2.click(".lt-confirm")
            # the save is asynchronous (lock, then ledger claim, then write): wait for it to land before closing the tab
            p2.wait_for_function(f"JSON.parse(localStorage.getItem('prometheus.mythos.worlds')).worlds[0].rev > {before_other}", timeout=10000)
            # the write lands a moment before that tab refreshes its own copy; read it once it has (21 Dec 2026: seen on main too, 1 run in 20)
            p2.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {before_other}", timeout=10000)
            other = W(p2); p2.close()
            p.wait_for_function("(() => { const a = document.querySelector('.lt-alert'); return !!a && /another tab/i.test(a.innerText); })()", timeout=10000)
            wa = W()
            r["stale_other_tab"] = wa["rev"] == other["rev"] and p.locator(".lt-confirm").count() == 0 and "another tab" in p.inner_text(".lt-alert").lower() and wa["values"]["torches"] == w10["values"]["torches"]
            # stale (b): a save this tab never heard about (written underneath it), then Confirm: refused as stale, nothing of this tab's written
            p.fill("#lt-action", "Torches -1"); p.get_by_role("button", name="Preview", exact=True).click(); p.wait_for_selector(".lt-confirm")
            # written through the save ledger, as another tab would: a plain save() outside the ledger reads as a restored
            # backup, which the table refuses until a page load adopts it (and so would refuse the undo below too)
            wrote = p.evaluate("""async () => { const E = window.MYTHOS_WORLD, S = E.createStore(localStorage), w = S.load(window.MYTHOS_TABLE.world.id).world;
              const c = E.commit(w, w.rev, E.step(w, 'fact: Written underneath')); const s = await S.saveSerial(c.world, w.rev); return s.ok ? "ok" : (s.code + ": " + s.error); }""")
            if wrote != "ok": print(f"underneath write refused: {wrote}", file=sys.stderr)
            under = p.evaluate("JSON.parse(localStorage.getItem('prometheus.mythos.worlds')).worlds[0].rev")
            p.click(".lt-confirm")
            p.wait_for_function("(() => { const a = document.querySelector('.lt-alert'); return !!a && /another tab/i.test(a.innerText) && !document.querySelector('.lt[aria-busy=true]'); })()", timeout=10000)
            p.wait_for_timeout(150)
            ws = W()
            r["stale_refused"] = ws["rev"] == under and ws["turns"] == 12 and ws["values"]["torches"] == w10["values"]["torches"] and "another tab" in p.inner_text(".lt-alert").lower()

            # undo: a new revision that restores the state before the last turn
            p.get_by_role("button", name="Undo turn 12", exact=True).click()
            p.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {ws['rev']} && !document.querySelector('.lt[aria-busy=true]')", timeout=10000)   # the save is asynchronous
            wu = W()
            r["undo_new_revision"] = wu["rev"] == ws["rev"] + 1 and wu["digest"] == wa["digest"] and wu["log"] == ws["log"] + 1
            p.screenshot(path=f"{out}/{name}-4-undo.png")

            # abort: preview, then leave without confirming
            p.fill("#lt-action", "fact: This preview is never confirmed"); p.get_by_role("button", name="Preview", exact=True).click(); p.wait_for_selector(".lt-confirm")
            p.reload(wait_until="load"); p.wait_for_selector(".lt-input"); p.wait_for_timeout(500)
            wr = W()
            r["abort_keeps_last"] = wr["rev"] == wu["rev"] and wr["digest"] == wu["digest"]
            r["reload_same"] = wr == wu or (wr["rev"] == wu["rev"] and wr["digest"] == wu["digest"])
            p.fill("#lt-action", "The bell rings once more over the water"); p.get_by_role("button", name="Preview", exact=True).click(); p.click(".lt-confirm")
            p.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {wr['rev']} && !document.querySelector('.lt[aria-busy=true]')", timeout=10000)
            wc = W(); r["plays_on_after_reload"] = wc["turns"] == wu["turns"] + 1 and wc["rev"] == wu["rev"] + 1

            # two tabs confirm a turn from the same revision at the same moment, three times: exactly one wins each time,
            # the other is told and reloads, and the saved world stays whole. Guarded by Web Locks and the revision ledger.
            r["guards"] = p.evaluate("(() => { const s = MYTHOS_WORLD.createStore(localStorage); return { locks: s.hasLocks, ledger: s.hasLedger }; })()")
            p2 = ctx.new_page(); p2.goto(base + "pillars/mythos/#table", wait_until="load"); p2.wait_for_selector(".lt-input"); p2.wait_for_timeout(400)
            races = []
            for i in range(3):
                b0 = W()["rev"]; same_start = W(p2)["rev"] == b0
                for pg, who in ((p, "one"), (p2, "two")):
                    pg.fill("#lt-action", f"fact: Tab {who} confirms in race {i + 1}"); pg.get_by_role("button", name="Preview", exact=True).click(); pg.wait_for_selector(".lt-confirm")
                go = "setTimeout(() => { const b = document.querySelector('.lt-confirm'); if (b) b.click(); }, 40)"
                p.evaluate(go); p2.evaluate(go); p.wait_for_timeout(1200)
                st = p.evaluate("""(() => { const w = JSON.parse(localStorage.getItem('prometheus.mythos.worlds')).worlds[0];
                  return { rev: w.rev, ok: MYTHOS_WORLD.validateWorld(w).ok, facts: w.facts.slice(-2) }; })()""")
                wins = [who for who in ("one", "two") if f"Tab {who} confirms in race {i + 1}" in st["facts"]]
                told = [who for pg, who in ((p, "one"), (p2, "two")) if "another tab" in (pg.inner_text(".lt-alert") or "").lower()]
                agree = W()["rev"] == W(p2)["rev"] == st["rev"]
                races.append({ "start_same": same_start, "stored_rev": st["rev"], "expected": b0 + 1, "valid": st["ok"], "winners": wins, "told_stale": told, "tabs_agree": agree })
            p2.close()
            r["races"] = races
            r["two_tab_race"] = all(x["start_same"] and x["valid"] and x["stored_rev"] == x["expected"] and len(x["winners"]) == 1 and len(x["told_stale"]) == 1
                                    and x["told_stale"][0] != x["winners"][0] and x["tabs_agree"] for x in races)
            wc = W()

            # phone: the world sheet; desk: the inspector beside the story
            if name == "phone":
                p.evaluate("scrollTo(0, 0)"); p.get_by_role("button", name="World", exact=True).click(); p.wait_for_timeout(450)
                # software drawing runs near 10 frames a second and the slide can outlast 450 ms: wait until the sheet has stopped moving, then measure
                p.evaluate("""async () => { const s = document.querySelector('.lt-inspect'); let last = null, still = 0; for (let i = 0; i < 40 && still < 3; i++) { const t = Math.round(s.getBoundingClientRect().top); still = t === last ? still + 1 : 0; last = t; await new Promise((r) => setTimeout(r, 60)); } }""")
                r["sheet_open"] = p.evaluate("(() => { const s = document.querySelector('.lt-inspect').getBoundingClientRect(); return s.top >= 0 && s.bottom <= innerHeight + 1 && s.left >= 0 && s.right <= innerWidth + 1; })()")
                p.screenshot(path=f"{out}/{name}-5-world-sheet.png")
                r["sheet_clipped"] = p.evaluate("""(() => { const s = document.querySelector('.lt-inspect'); const bad = []; let n = 0;
                  for (const e of s.querySelectorAll('button, input, select, textarea, summary')) { if (e.closest('details:not([open]) > :not(summary)')) continue; const r = e.getBoundingClientRect(); if (!r.width) continue;
                    e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); n++; const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
                    if (q.left < 0 || q.right > innerWidth + 1 || !(hit === e || e.contains(hit))) bad.push((e.textContent || e.name || '').trim().slice(0, 30)); } return { checked: n, bad }; })()""")
                p.keyboard.press("Escape"); p.wait_for_timeout(350); r["sheet_closes"] = not p.evaluate("document.querySelector('.lt').classList.contains('lt-sheet')")
            else:
                r["side_by_side"] = p.evaluate("""(() => { const s = document.querySelector('.lt-story').getBoundingClientRect(), i = document.querySelector('.lt-inspect').getBoundingClientRect(), n = document.querySelector('.lt-nav').getBoundingClientRect(), pr = document.querySelector('.lt-prose').getBoundingClientRect();
                  return { story: Math.round(s.width), inspector: Math.round(i.width), nav: Math.round(n.width), prose: Math.round(pr.width), table: Math.round(document.querySelector('.lt').getBoundingClientRect().width) }; })()""")
                sb = r["side_by_side"]; r["wide_layout_ok"] = sb["nav"] >= 240 and sb["inspector"] >= 320 and sb["prose"] <= 880 and sb["table"] > 1600
                p.evaluate("document.querySelector('.lt-chron').lastElementChild.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(300); p.screenshot(path=f"{out}/{name}-5-desk.png")

            playing["on"] = False
            post = snap()
            changed = sorted(k for k in set(pre) | set(post) if k not in OWN and pre.get(k) != post.get(k))
            r["outside_writes"] = changed
            r["network_during_play"] = during
            r["errors"] = errors
            checks = ["tab_selected", "starts_blank", "blank_world_ok", "kbd_focus_confirm", "kbd_escape_cancels", "ten_turns", "invalid_refused",
                      "stale_other_tab", "stale_refused", "undo_new_revision", "abort_keeps_last", "reload_same", "plays_on_after_reload", "two_tab_race"]
            checks += ["sheet_open", "sheet_closes"] if name == "phone" else ["wide_layout_ok"]
            clip = [x for k in ("create_clipped", "preview_clipped", "play_clipped", "sheet_clipped") if k in r for x in r[k]["bad"]]
            side = any(r[k].get("sideways") for k in ("create_clipped", "preview_clipped", "play_clipped") if k in r)
            failed = [k for k in checks if not r.get(k)] + (["clipped: " + "; ".join(clip[:6])] if clip else []) + (["sideways scroll"] if side else []) \
                + (["writes outside Mythos: " + ", ".join(changed)] if changed else []) + (["network: " + "; ".join(during[:4])] if during else []) + (["errors: " + "; ".join(errors[:3])] if errors else [])
            r["controls_checked"] = sum(r[k]["checked"] for k in ("create_clipped", "preview_clipped", "play_clipped", "sheet_clipped") if k in r)
            r["failed"] = failed
            allok = allok and not failed
            results["sizes"][name] = r
            ctx.close()

        # reduced motion: the drifting mist and arrival glow stand still
        ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block")
        p = ctx.new_page(); p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt"); p.wait_for_timeout(500)
        rm = p.evaluate("getComputedStyle(document.querySelector('.lt-mist')).animationName")
        results["reduced_motion_still"] = rm == "none"; allok = allok and rm == "none"
        ctx.close(); b.close()
    results["ok"] = allok
    with open(f"{out}/mythos-r1.json", "w") as f: json.dump(results, f, indent=1)
    for n, r in results["sizes"].items():
        print(f"{n}: {'PASS' if not r['failed'] else 'FAIL'}  turns={r['after_ten']['turns']} rev={r['after_ten']['rev']}  controls checked={r['controls_checked']}  "
              f"two-tab races={sum(len(x['winners']) == 1 for x in r.get('races', []))}/3 guards={r.get('guards')}  outside writes={len(r['outside_writes'])}  network during play={len(r['network_during_play'])}  errors={len(r['errors'])}" + (f"  failed={r['failed']}" if r["failed"] else ""))
    print("reduced motion:", "PASS" if results["reduced_motion_still"] else "FAIL")
    print("MYTHOS_R1_OK" if allok else "MYTHOS_R1_FAIL")
    return 0 if allok else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--out", default="review-mythos"); ap.add_argument("--before")
    a = ap.parse_args(); base = a.base if a.base.endswith("/") else a.base + "/"
    before = a.before and (a.before if a.before.endswith("/") else a.before + "/")
    sys.exit(run(base, a.out, before))

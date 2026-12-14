#!/usr/bin/env python3
"""Mythos flagship browser journey (R2 on top of V4.1 31-MYTHOS-01, 02, 08) at 390x844 and 3440x1440.

Plays the invented example world "The Glass Drift" only through what a player sees and taps: opens it, sails place to
place by tapping paths and Confirm, answers every event card that the world deals (the keeper's stair at the lighthouse
always comes), then opens the map and the timeline, inspects an earlier revision against now, branches a new world from
it, and undoes a turn as a new revision. It checks that the presentation cues come only from the capability registry,
that the weather canvas and the mood are drawn, that no control is clipped or covered, that the page never scrolls
sideways, that nothing leaves the browser, that every localStorage key outside Mythos's own two is byte-identical
afterwards, that the ultrawide layout gives the map and timeline a fourth column, reduced motion, and zero script errors.

    python3 tools/review/mythos_r2.py http://127.0.0.1:8390/ --out review-mythos-r2

Writes <out>/mythos-r2.json and screenshots; exits 1 if any check fails. Everything played is invented."""
import argparse, json, os, re, sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mythos_r1 import CLIP_JS, OWN  # same hit-test and the same two Mythos keys

SIZES = [("phone", 390, 844), ("ultrawide", 3440, 1440)]
LIGHTHOUSE = "The Drowned Lighthouse"

STATE_JS = """(() => { const w = window.MYTHOS_TABLE.world; if (!w) return null; const at = (w.places || []).find((p) => p.id === w.marks.at);
  const ev = w.marks.pending && (w.events || []).find((e) => e.id === w.marks.pending);
  return { name: w.name, rev: w.rev, turns: w.turns, at: at ? at.name : null, pending: ev ? ev.title : null, values: w.values,
    quests: (w.quests || []).map((q) => [q.title, (w.marks.done || []).includes(q.id)]), digest: window.MYTHOS_WORLD.digest(w),
    cues: (document.querySelector('.lt').dataset.cues || '').split(' ').filter(Boolean), mood: document.querySelector('.lt').dataset.mood || '',
    origin: w.origin ? w.origin.rev : null, worlds: JSON.parse(localStorage.getItem('prometheus.mythos.worlds')).worlds.length }; })()"""


def run(base, out):
    os.makedirs(out, exist_ok=True)
    origin = urlparse(base).netloc
    reg = None
    results = {"base": base, "sizes": {}}
    allok = True
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for name, w, h in SIZES:
            r = {}
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, service_workers="block",
                                has_touch=name == "phone", is_mobile=name == "phone")
            errors, during, playing = [], [], {"on": False}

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

            p.goto(base + "pillars/mythos/", wait_until="load")
            p.evaluate("""() => { localStorage.setItem('prometheus.mythos.entries', JSON.stringify([{ id: 'fx1', at: '2026-01-02T00:00:00.000Z', kind: 'Essay / Draft', title: 'Fixture chapter', tag: 'r2-proof', body: 'Invented for the R2 proof.', updated: '2026-01-02' }]));
              localStorage.setItem('prometheus.hearth.items', JSON.stringify([{ id: 'fh1', name: 'Fixture lamp' }])); }""")
            p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt")
            p.reload(wait_until="load"); p.wait_for_selector(".lt"); p.wait_for_timeout(900)
            snap = lambda: p.evaluate("() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }")
            pre = snap()
            if reg is None: reg = p.evaluate("window.MYTHOS_CAPABILITIES.capabilities.map((c) => c.id)")
            S = lambda pg=p: pg.evaluate(STATE_JS)
            playing["on"] = True

            # open the example world from the blank table
            p.get_by_role("button", name="Open the example world", exact=True).click()
            p.wait_for_function("!!(window.MYTHOS_TABLE.world && document.querySelector('.lt-place-name'))", timeout=10000); p.wait_for_timeout(400)
            s0 = S(); r["opened"] = s0
            r["example_opens"] = bool(s0) and s0["name"] == "The Glass Drift" and s0["at"] == "Gull Dock" and s0["turns"] == 0
            r["sky_drawn"] = p.evaluate("(() => { const c = document.querySelector('.lt-sky'); return !!c && c.width > 0 && c.height > 0; })()")
            p.evaluate("scrollTo(0, 0)"); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-1-arrival.png")

            # sail: answer any card first, otherwise take a path to a place not yet visited, until the lighthouse is answered
            visited, journey, card_shot, all_cues = {"Gull Dock"}, [], False, set()
            for _ in range(14):
                st = S()
                if st["at"] == LIGHTHOUSE and not st["pending"] and any(j["kind"] == "choice" and j["at"] == LIGHTHOUSE for j in journey): break
                if st["pending"]:
                    if not card_shot:
                        p.locator(".lt-event").scroll_into_view_if_needed(); p.wait_for_timeout(900)   # let the card finish arriving
                        r["card_clipped"] = p.evaluate(CLIP_JS, ".lt-compose")
                        p.screenshot(path=f"{out}/{name}-2-event-card.png"); card_shot = True
                    btn, kind = p.locator(".lt-event .lt-choice").first, "choice"
                    label = btn.locator("b").inner_text()
                else:
                    paths = p.locator(".lt-path:not([disabled])")
                    names = [paths.nth(i).get_attribute("data-go") or "" for i in range(paths.count())]
                    pick = next((i for i, n in enumerate(names) if not any(v in n for v in visited)), 0)
                    btn, kind, label = paths.nth(pick), "travel", names[pick] if names else ""
                if not btn.count(): break
                btn.click(); p.wait_for_selector(".lt-confirm", timeout=5000)
                p.click(".lt-confirm")
                p.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {st['rev']}", timeout=10000); p.wait_for_timeout(350)
                s1 = S(); visited.add(s1["at"] or "")
                beats = p.evaluate("[...document.querySelectorAll('.lt-chron > li:last-child .lt-beat')].map((b) => b.className.replace('lt-beat', '').trim())")
                journey.append({"kind": kind, "label": label, "rev": s1["rev"], "at": s1["at"], "pending": s1["pending"], "cues": s1["cues"], "mood": s1["mood"], "beats": beats, "values": s1["values"]})
                all_cues.update(s1["cues"])
            r["journey"] = journey
            sj = S(); r["after"] = sj
            r["reached_lighthouse"] = sj["at"] == LIGHTHOUSE and not sj["pending"]
            r["answered_a_card"] = card_shot and any(j["kind"] == "choice" for j in journey)
            r["landfall_quest_done"] = dict(sj["quests"]).get("Make landfall") is True
            r["turns_played"] = sj["turns"]
            r["cues_registered_only"] = sorted(c for c in all_cues if c not in reg)
            r["cues_varied"] = {"card.event", "weather", "light.mood"} <= all_cues and bool(sj["mood"])
            r["play_clipped"] = p.evaluate(CLIP_JS, ".lt")
            p.evaluate("scrollTo(0, 0)"); p.wait_for_timeout(250)
            p.screenshot(path=f"{out}/{name}-3-lighthouse.png", full_page=name == "phone")

            # the map and the timeline: a sheet on the phone, a fourth column at ultrawide
            if name == "phone":
                p.get_by_role("button", name="Map & history", exact=True).click(); p.wait_for_timeout(500)
                r["atlas_sheet_in_view"] = p.evaluate("(() => { const s = document.querySelector('.lt-atlas').getBoundingClientRect(); return s.height > 200 && s.top >= 0 && s.bottom <= innerHeight + 1 && s.left >= 0 && s.right <= innerWidth + 1; })()")
            else:
                r["fourth_column"] = p.evaluate("""(() => { const a = document.querySelector('.lt-atlas').getBoundingClientRect(), i = document.querySelector('.lt-inspect').getBoundingClientRect(), s = document.querySelector('.lt-story').getBoundingClientRect();
                  return { atlas: Math.round(a.width), atlasLeft: Math.round(a.left), inspectorRight: Math.round(i.right), story: Math.round(s.width), visible: getComputedStyle(document.querySelector('.lt-atlas')).display !== 'none' }; })()""")
                fc = r["fourth_column"]; r["atlas_column_ok"] = fc["visible"] and fc["atlas"] >= 500 and fc["atlasLeft"] >= fc["inspectorRight"] - 1 and fc["story"] >= 700
            m = p.evaluate("({ nodes: document.querySelectorAll('.lt-map .lt-node').length, here: [...document.querySelectorAll('.lt-map .lt-node.lt-here')].map((n) => n.textContent.trim()), lines: document.querySelectorAll('.lt-map line').length })")
            r["map"] = m; r["map_ok"] = m["nodes"] >= 4 and m["here"] == [LIGHTHOUSE] and m["lines"] >= 3
            p.locator(".lt-map").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-4-map.png")
            rows = p.locator(".lt-rev:not([disabled])")
            r["timeline_rows"] = {"enabled": rows.count(), "all": p.locator(".lt-rev").count()}
            r["all_reachable"] = r["timeline_rows"]["enabled"] == r["timeline_rows"]["all"]   # definition changes keep what they replaced
            target_rev = journey[1]["rev"] if len(journey) > 1 else int(rows.nth(1).get_attribute("data-rev"))
            target = p.locator(f'.lt-rev[data-rev="{target_rev}"]')
            target.click(); p.wait_for_selector(".lt-past:not([hidden])", timeout=5000); p.wait_for_timeout(250)
            past = p.locator(".lt-past").text_content()   # the kicker is uppercased by CSS, so read the text, not the rendering
            r["inspect_shows_past"] = f"Revision {target_rev}" in past and p.locator(".lt-then .lt-diff").count() >= 1 and S()["rev"] == sj["rev"]
            r["inspect_clipped"] = p.evaluate(CLIP_JS, ".lt-atlas")
            p.locator(".lt-past").scroll_into_view_if_needed(); p.screenshot(path=f"{out}/{name}-5-inspect.png")
            p.get_by_role("button", name="Branch a new world from here", exact=True).click()
            p.wait_for_function("window.MYTHOS_TABLE.world && / from turn /.test(window.MYTHOS_TABLE.world.name)", timeout=10000); p.wait_for_timeout(400)
            sb = S(); r["branch"] = {"name": sb["name"], "rev": sb["rev"], "worlds": sb["worlds"]}
            # a branch is a new world with its own history (revision 1) that records where it came from
            sb_origin = p.evaluate("window.MYTHOS_TABLE.world.origin || null")
            r["branch"]["origin"] = sb_origin
            r["branched"] = sb["worlds"] == 2 and sb["rev"] == 1 and bool(sb_origin) and sb_origin["rev"] == target_rev and sb_origin["name"] == "The Glass Drift"
            if name == "phone" and p.evaluate("document.querySelector('.lt').classList.contains('lt-atlas-open')"):
                p.keyboard.press("Escape"); p.wait_for_timeout(300)

            # back in the original world, undo its last turn: a new revision that restores the state before it
            p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt-input"); p.wait_for_timeout(500)
            r["reload_keeps_branch"] = S()["name"] == sb["name"] and S()["rev"] == sb["rev"]
            if name == "phone": p.evaluate("scrollTo(0, 0)"); p.get_by_role("button", name="World", exact=True).click(); p.wait_for_timeout(450)
            p.locator(".lt-wbtn:visible").filter(has=p.locator("b", has_text=re.compile(r"^The Glass Drift$"))).first.click()
            p.wait_for_function("window.MYTHOS_TABLE.world.name === 'The Glass Drift'", timeout=5000); p.wait_for_timeout(300)
            if name == "phone" and p.evaluate("document.querySelector('.lt').classList.contains('lt-sheet')"): p.keyboard.press("Escape"); p.wait_for_timeout(350)
            so = S(); r["original_back"] = so["name"] == "The Glass Drift" and so["rev"] == sj["rev"] and so["digest"] == sj["digest"]
            before_last = journey[-2]["values"] if len(journey) >= 2 else None
            undo = p.locator("[data-act=undo]").last
            undo.scroll_into_view_if_needed(); undo.click()
            p.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {so['rev']}", timeout=10000); p.wait_for_timeout(400)
            su = S(); r["undo"] = {"rev": su["rev"], "cues": su["cues"], "values": su["values"]}
            r["undo_new_revision"] = su["rev"] == so["rev"] + 1 and "transition.rewind" in su["cues"] and (before_last is None or su["values"] == before_last)
            p.screenshot(path=f"{out}/{name}-6-undo.png")

            playing["on"] = False
            post = snap()
            changed = sorted(k for k in set(pre) | set(post) if k not in OWN and pre.get(k) != post.get(k))
            r["outside_writes"], r["network_during_play"], r["errors"] = changed, during, errors
            checks = ["example_opens", "sky_drawn", "reached_lighthouse", "answered_a_card", "landfall_quest_done", "cues_varied", "map_ok",
                      "all_reachable", "inspect_shows_past", "branched", "reload_keeps_branch", "original_back", "undo_new_revision"]
            checks += ["atlas_sheet_in_view"] if name == "phone" else ["atlas_column_ok"]
            clip = [x for k in ("card_clipped", "play_clipped", "inspect_clipped") if k in r for x in r[k]["bad"]]
            side = any(r[k].get("sideways") for k in ("card_clipped", "play_clipped", "inspect_clipped") if k in r)
            failed = [k for k in checks if not r.get(k)] + (["cues outside the registry: " + ", ".join(r["cues_registered_only"])] if r["cues_registered_only"] else []) \
                + (["clipped: " + "; ".join(clip[:6])] if clip else []) + (["sideways scroll"] if side else []) \
                + (["writes outside Mythos: " + ", ".join(changed)] if changed else []) + (["network: " + "; ".join(during[:4])] if during else []) + (["errors: " + "; ".join(errors[:3])] if errors else [])
            r["controls_checked"] = sum(r[k]["checked"] for k in ("card_clipped", "play_clipped", "inspect_clipped") if k in r)
            r["failed"] = failed
            allok = allok and not failed
            results["sizes"][name] = r
            ctx.close()

        # reduced motion: the candle, the map marker and the card arrival stand still, and the sky draws one still frame
        ctx = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block")
        p = ctx.new_page(); p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt")
        p.get_by_role("button", name="Open the example world", exact=True).click(); p.wait_for_timeout(700)
        rm = p.evaluate("""(() => { const a = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).animationName : 'none'; };
          return { flame: a('.lt-flame'), here: a('.lt-map .lt-node.lt-here i'), mist: a('.lt-mist') }; })()""")
        results["reduced_motion"] = rm
        results["reduced_motion_still"] = all(v == "none" for v in rm.values()); allok = allok and results["reduced_motion_still"]
        ctx.close(); b.close()
    results["ok"] = allok
    with open(f"{out}/mythos-r2.json", "w") as f: json.dump(results, f, indent=1)
    for n, r in results["sizes"].items():
        print(f"{n}: {'PASS' if not r['failed'] else 'FAIL'}  turns={r.get('turns_played')} path={' > '.join(j['label'] if j['kind'] == 'choice' else (j['at'] or '?') for j in r.get('journey', []))}  "
              f"controls checked={r['controls_checked']}  outside writes={len(r['outside_writes'])}  network={len(r['network_during_play'])}  errors={len(r['errors'])}" + (f"  failed={r['failed']}" if r["failed"] else ""))
    print("reduced motion:", "PASS" if results["reduced_motion_still"] else "FAIL", results["reduced_motion"])
    print("MYTHOS_R2_OK" if allok else "MYTHOS_R2_FAIL")
    return 0 if allok else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--out", default="review-mythos-r2")
    a = ap.parse_args()
    sys.exit(run(a.base if a.base.endswith("/") else a.base + "/", a.out))

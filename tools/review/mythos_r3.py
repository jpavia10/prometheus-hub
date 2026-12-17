#!/usr/bin/env python3
"""Mythos storyteller and genesis browser journey (R3/R4 on top of V4.1 31-MYTHOS-01, 02, 08) at 390x844, 844x390, 1440x900 and 3440x1440.

Plays the invented example world "The Glass Drift" through the storyteller, only through what a player sees and taps:
  - the offline storyteller proposes a turn from a written intent, shows why, and saves nothing until Confirm;
  - the same intent on the same revision gives the same proposal (deterministic), and six storyteller turns play on,
    answering any event card the world deals;
  - "Another AI": a brief is copied, a malformed answer and a garbage answer are refused with reasons, a fenced answer
    with an unregistered cue is repaired, the cue is named as left out, and the turn confirms;
  - an on-device model is offered only when the browser reports one ready (none here, so the choice must be absent);
    a stand-in model injected before load is then used to prove Stop (a hanging answer changes nothing) and recovery
    from a malformed answer;
  - an interrupted proposal (reload mid-preview) leaves the world exactly as saved;
  - two tabs: a proposal in one tab is set aside when the other tab saves first, and no turn is written twice;
  - a damaged save is reported and never overwritten; export, delete and import restore the world and its history;
  - genesis: a new world spoken into being from nothing, card by card (name, first truth, counts, first place, people,
    one law, its sky), arrives exactly as said, with a clean history, and the storyteller tells its first turn at once;
  - registry v2: arriving at a place plays a title card and focuses the map, and the sky picked in genesis (a light
    and a weather from the capability registry) shows on the table at once and stays with the new world;
  - last time: reopening a played world shows a short recap of its last kept turns, and Continue puts it away
    without changing anything.
  - journeys: a rule added as "every journey" shows under the paths as what each journey costs, and taking a path
    pays it once, on top of the world's every-turn law.
  - ripples and rest, in a fresh world of their own: a blank world shows no Rest button, no standings and no "The party
    knows" strip; a place's standing, something to learn and a rest rule are defined through the world sheet's forms;
    Rest previews (nothing changes until confirmed) and tells a Rest beat; arriving moves the standing ("Standing rises",
    its meter on the stage); taking the bell teaches the secret, which only then shows in the strip, with reduced motion
    holding the standing still as it falls.
  - promises and trade, in another fresh world: a blank world shows no market panel and no Promises strip; a place with
    a market ("Add trade to a place") and a kind of promise ("Add a kind of promise") are defined through the sheet's
    forms; the storyteller offers "Buy Rope for 2 Coin" and its tap previews the trade; a promise previews and then shows
    on the Promises strip with its turns left; Buy on the market panel previews the trade with nothing changed, and on
    confirm the price is paid and the stock drops; arriving at the Quay keeps the promise ("Promise kept").
  - laws and the world's own environment, in two fresh shrine worlds built through the sheet's forms (a cycle "Time of
    day", Day then Night, and the Keepers' "Shrine Law" forbidding "taking from Old Shrine", seen only when "Time of day
    is not Night", broken "Keepers Wrath +2"): the stage shows the track's state and the law; by day taking the Silver
    Bell tells a "Law broken" beat and Wrath becomes 2; with the track set to Night by hand, the same deed tells an
    "Unseen" beat and Wrath stays 0. The page never asks for the player's location (navigator.geolocation is never called).
It also checks that no control is clipped or covered, the page never scrolls sideways, nothing leaves the browser,
every localStorage key outside Mythos's own two is byte-identical afterwards, and there are no script errors.

    python3 tools/review/mythos_r3.py http://127.0.0.1:8390/ --out review-mythos-r3

Writes <out>/mythos-r3.json and screenshots; exits 1 if any check fails. Everything played is invented."""
import argparse, json, os, sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mythos_r1 import CLIP_JS, OWN  # same hit-test and the same two Mythos keys

SIZES = [("phone", 390, 844), ("landscape", 844, 390), ("laptop", 1440, 900), ("ultrawide", 3440, 1440)]
KEY = "prometheus.mythos.worlds"
INTENTS = ["Mara searches the dock for a clue", "Ilo mends the hull with Mara", "go to Glass Reef", "Ilo comforts Mara",
           "Mara reads the stars", "light the lamp"]

STATE_JS = """(() => { const w = window.MYTHOS_TABLE.world; if (!w) return null; const m = w.marks || {}, at = (w.places || []).find((p) => p.id === m.at);
  const ev = m.pending && (w.events || []).find((e) => e.id === m.pending);
  return { name: w.name, rev: w.rev, turns: w.turns, at: at ? at.name : null, pending: ev ? ev.title : null, values: w.values,
    digest: window.MYTHOS_WORLD.digest(w), history: window.MYTHOS_WORLD.verifyHistory(w), proposal: !!window.MYTHOS_TABLE.proposal,
    worlds: (JSON.parse(localStorage.getItem('prometheus.mythos.worlds') || '{"worlds":[]}').worlds || []).length }; })()"""
# A stand-in for a browser's on-device model, used only in the second pass: it never touches the network.
# Food moves by one in whichever direction its limits allow: the example world's rolls differ run to run, so it may
# already be full (or empty), and a "Food +1" at the top would rightly be refused.
FOOD_JS = """() => { const w = window.MYTHOS_TABLE.world, f = w && w.fields.find((x) => /^food$/i.test(x.label));
  return f && typeof f.max === "number" && w.values[f.id] >= f.max ? "Food -1" : "Food +1"; }"""
FAKE_MODEL = """(() => { let mode = 'hang'; const __food = """ + FOOD_JS + """;
  window.__setModel = (m) => { mode = m; };
  window.LanguageModel = { availability: async () => 'available', create: async () => ({ destroy() {}, prompt: (text, o) => new Promise((res, rej) => {
    if (o && o.signal) o.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e); });
    if (mode === 'malformed') res('I think {"narration": "The tide turns", "effects": ["Hull -1"');
    if (mode === 'good') res(JSON.stringify({ narration: "The reef hums under the keel.", effects: [__food()], cues: [{ cue: "weather", params: { kind: "rain" } }] }));
  }) }) }; })()"""

# Installed before any page script runs: the table must never ask where the player is (a world's day and night are its
# own track, never the real clock, place or weather). Each call is counted on window and also reported to the proof,
# so a call before a reload is not lost when the page's own counter starts again.
NO_GEO = """(() => { window.__geoCalls = 0;
  const seen = function () { window.__geoCalls = (window.__geoCalls || 0) + 1; try { if (window.__mythosGeoSeen) window.__mythosGeoSeen(); } catch (e) {} return 0; };
  const g = navigator.geolocation; if (!g) return;
  for (const k of ['getCurrentPosition', 'watchPosition']) {
    try { Object.defineProperty(Object.getPrototypeOf(g), k, { value: seen, configurable: true, writable: true }); } catch (e) {}
    try { g[k] = seen; } catch (e) {}
  } })()"""


GNEXT_DIAG = """() => { const s = document.querySelector('.lt-genesis'), b = s && s.querySelector('.lt-g-next'), c = s && s.querySelector('.lt-g-card');
  const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const nm = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).join('.') : '');
  const r = b ? b.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 }, sr = s ? s.getBoundingClientRect() : r, vv = window.visualViewport;
  return { btn: R(b), card: R(c), section: R(s), at: document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).slice(0, 4).map(nm),
    inner: [innerWidth, innerHeight], client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth,
    vv: vv ? [vv.scale, Math.round(vv.offsetLeft), Math.round(vv.offsetTop), Math.round(vv.width)] : null,
    wider: s ? [...s.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > sr.right + 1).slice(0, 6).map(nm) : [] }; }"""


def gnext(p, step):
    """Press the genesis Next button like a person; if the browser refuses, print where the button is and what covers it."""
    p.locator(".lt-genesis .lt-g-next").evaluate("(e) => e.scrollIntoView({block: 'center'})"); p.wait_for_timeout(250)
    try:
        p.click(".lt-genesis .lt-g-next", timeout=10000)
    except Exception:
        print(f"genesis Next refused at {step}: " + json.dumps(p.evaluate(GNEXT_DIAG)), file=sys.stderr, flush=True)
        raise


def run(base, out):
    os.makedirs(out, exist_ok=True)
    origin = urlparse(base).netloc
    results = {"base": base, "sizes": {}}
    allok = True
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for name, w, h in SIZES:
            r = {}
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, service_workers="block", accept_downloads=True,
                                has_touch=name == "phone", is_mobile=name == "phone", permissions=["clipboard-read", "clipboard-write"])
            errors, during, playing = [], [], {"on": False}

            def on_req(req):
                if playing["on"]:
                    host = urlparse(req.url).netloc
                    if host != origin or req.resource_type in ("fetch", "xhr", "websocket", "eventsource", "ping"):
                        during.append(f"{req.resource_type} {req.url[:90]}")
            ctx.on("request", on_req)
            geo_seen = []
            ctx.expose_function("__mythosGeoSeen", lambda: geo_seen.append(1))
            ctx.add_init_script(NO_GEO)
            ctx.route("**/*", lambda route, req: route.abort() if urlparse(req.url).netloc != origin else route.continue_())
            p = ctx.new_page()
            p.on("dialog", lambda d: d.accept())
            for pg in (p,):
                pg.on("pageerror", lambda e: errors.append(((getattr(e, "stack", None) or str(e)).replace("\n", " | "))[:400]))
                pg.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" and "Failed to load resource" not in m.text else None)

            p.goto(base + "pillars/mythos/", wait_until="load")
            p.evaluate("""() => { localStorage.setItem('prometheus.mythos.entries', JSON.stringify([{ id: 'fx1', at: '2026-01-02T00:00:00.000Z', kind: 'Essay / Draft', title: 'Fixture chapter', tag: 'r3-proof', body: 'Invented for the R3 proof.', updated: '2026-01-02' }]));
              localStorage.setItem('prometheus.hearth.items', JSON.stringify([{ id: 'fh1', name: 'Fixture lamp' }])); }""")
            p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt")
            p.reload(wait_until="load"); p.wait_for_selector(".lt"); p.wait_for_timeout(700)
            snap = lambda: p.evaluate("() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; }")
            pre = snap()
            S = lambda pg=p: pg.evaluate(STATE_JS)
            playing["on"] = True

            p.get_by_role("button", name="Open the example world", exact=True).click()
            p.wait_for_function("!!(window.MYTHOS_TABLE.world && document.querySelector('.lt-place-name'))", timeout=10000); p.wait_for_timeout(300)
            s0 = S()
            # the stage: the count as tokens and meters (in the scene and at a glance in the composer), the cast as
            # portraits with pips, the bond as a cord between two tokens
            r["stage"] = p.evaluate("""(() => { const q = (s) => document.querySelectorAll(s).length;
              return { board: q('.lt-scene .lt-board .lt-res'), hud: q('.lt-compose .lt-hud .lt-res'), pips: q('.lt-scene .lt-res .lt-pips i'), lamp: q('.lt-scene .lt-res-no .lt-lamp'),
                coin: q('.lt-scene .lt-res-coin'), portraits: q('.lt-token .lt-sigil'), statPips: q('.lt-token .lt-stat .lt-pips'), cord: q('.lt-bond .lt-cord') }; })()""")
            st0 = r["stage"]
            r["stage_ok"] = st0["board"] == 4 and st0["hud"] == 4 and st0["pips"] >= 10 and st0["lamp"] == 1 and st0["coin"] == 1 and st0["portraits"] >= 2 and st0["statPips"] >= 2 and st0["cord"] == 1
            p.locator(".lt-scene").evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(250)
            p.screenshot(path=f"{out}/{name}-0-stage.png")
            r["teller_offered"] = p.locator(".lt-tell:visible").count() == 1 and p.locator(".lt-tpick").count() >= 2
            r["no_device_model_offered"] = p.locator("[data-teller=device]").count() == 0 and p.evaluate("typeof window.LanguageModel === 'undefined' || true")

            def settle(rev):
                p.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {rev} && !document.querySelector('.lt[aria-busy=true]')", timeout=10000)
                p.wait_for_timeout(200)

            def answer_card():
                st = S()
                if not st["pending"]: return False
                if "event_card" not in r:
                    # the event's choices are dealt as cards; a check shows its odds before anything is rolled
                    p.locator(".lt-event").scroll_into_view_if_needed(); p.wait_for_timeout(900)
                    r["event_card"] = p.evaluate("[...document.querySelectorAll('.lt-event .lt-choice')].map((c) => [c.querySelector('b').textContent, (c.querySelector('.lt-odds') || {}).textContent || ''])")
                    p.screenshot(path=f"{out}/{name}-2f-event.png")
                p.locator(".lt-event .lt-choice").first.click(); p.wait_for_selector(".lt-confirm", timeout=5000)
                p.click(".lt-confirm"); settle(st["rev"]); return True

            def tell(intent):
                p.fill("#lt-action", intent); p.click(".lt-tell"); p.wait_for_selector(".lt-proposal:not([hidden])", timeout=5000)
                return p.evaluate("({ ok: !!(window.MYTHOS_TABLE.proposal && window.MYTHOS_TABLE.proposal.ok), text: document.querySelector('.lt-proposal').textContent, by: (document.querySelector('.lt-by') || {}).textContent || '', why: document.querySelectorAll('.lt-why li').length })")

            # the offline storyteller: a proposal with its reasons, nothing saved until Confirm, the same twice
            first = tell(INTENTS[0])
            r["offline_proposal"] = {"ok": first["ok"], "by": first["by"], "why": first["why"]}
            r["nothing_saved_before_confirm"] = S()["rev"] == s0["rev"] and S()["digest"] == s0["digest"]
            p.locator(".lt-proposal").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            r["preview_clipped"] = p.evaluate(CLIP_JS, ".lt-compose")
            p.screenshot(path=f"{out}/{name}-1-offline-proposal.png")
            p.click("[data-act=cancel]"); p.wait_for_timeout(150)
            again = tell(INTENTS[0])
            r["deterministic"] = first["ok"] and again["text"] == first["text"]
            r["offline_ok"] = first["ok"] and first["by"] == "The storyteller" and first["why"] >= 2
            turns = []
            for i, intent in enumerate(INTENTS):
                while answer_card(): turns.append("card")
                st = S()
                if i > 0: tell(intent)
                if not p.evaluate("!!(window.MYTHOS_TABLE.proposal && window.MYTHOS_TABLE.proposal.ok)"):
                    turns.append("refused: " + intent); p.click("[data-act=cancel]"); continue
                p.click(".lt-confirm"); settle(st["rev"]); turns.append(intent)
                if intent == "go to Glass Reef":
                    # registry v2: the arrival plays a title card and the map's focus, chosen only from registered cues
                    r["arrival"] = p.evaluate("({ banner: document.querySelector('.lt-banner').hidden ? null : document.querySelector('.lt-banner').textContent, cues: document.querySelector('.lt').dataset.cues, focus: window.MYTHOS_STAGE.focus, backdrop: document.querySelector('.lt').dataset.backdrop })")
                    p.screenshot(path=f"{out}/{name}-2a-arrival.png")
                    r["arrival_ok"] = bool(r["arrival"]["banner"]) and r["arrival"]["focus"] == "Glass Reef" and "ui.banner" in r["arrival"]["cues"] and r["arrival"]["backdrop"] == "night-sea"
            while answer_card(): turns.append("card")
            st = S(); r["turns"] = turns; r["after_offline"] = {k: st[k] for k in ("rev", "turns", "at", "values")}
            r["six_told_turns"] = sum(1 for t in turns if t in INTENTS) == len(INTENTS) and st["history"] == []
            p.evaluate("scrollTo(0, 0)"); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-2-after-six.png", full_page=name in ("phone", "landscape"))

            # memories: a person remembers what happened, and the cast shows it (it is an ordinary fact: undone, branched, saved)
            while answer_card(): pass
            sm = S()
            p.fill("#lt-action", "Ilo remembers: Mara stood by them in the storm"); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000)
            p.click(".lt-confirm"); settle(sm["rev"])
            r["memory"] = p.evaluate("({ token: [...document.querySelectorAll('.lt-mem')].map((x) => x.textContent), kept: window.MYTHOS_WORLD.memoriesOf(window.MYTHOS_TABLE.world, 'Ilo') })")
            r["memory_ok"] = "Mara stood by them in the storm" in r["memory"]["kept"] and any("stood by them in the storm" in t for t in r["memory"]["token"])
            p.locator(".lt-party").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-2b-memory.png")

            # omens: something set in motion now lands on a later turn, and the scene shows it coming
            # (the memory turn above can open an event, depending on the example world's random rolls: answer it first)
            while answer_card(): pass
            so = S()
            p.fill("#lt-action", "in 1 turn: fact: The gulls went quiet over the reef"); p.click(".lt-go"); p.wait_for_selector(".lt-proposal:not([hidden])", timeout=5000)
            if not p.locator(".lt-confirm").count():
                print("omen preview refused: " + " | ".join(p.evaluate("[...document.querySelectorAll('.lt-proposal .lt-errs li')].map((l) => l.textContent)")), file=sys.stderr)
            p.wait_for_selector(".lt-confirm", timeout=5000)
            p.click(".lt-confirm"); settle(so["rev"])
            r["omen"] = p.evaluate("({ strip: document.querySelector('.lt-foretold') && document.querySelector('.lt-foretold').textContent, due: window.MYTHOS_WORLD.foretold(window.MYTHOS_TABLE.world).map((o) => [o.in, o.change]) })")
            r["omen_ok"] = bool(r["omen"]["strip"]) and "next turn" in r["omen"]["strip"] and r["omen"]["due"] == [[1, "fact: The gulls went quiet over the reef"]]
            p.locator(".lt-foretold").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-2c-foretold.png")

            # scene deeds: each person offers what fits the scene; a tap asks the storyteller, nothing changes until confirmed
            while answer_card(): pass
            sd = S()
            r["deeds"] = p.evaluate("[...document.querySelectorAll('.lt-token')].map((t) => [t.querySelector('b').textContent, [...t.querySelectorAll('.lt-deed')].map((b) => b.textContent)])")
            p.locator(".lt-deed").first.scroll_into_view_if_needed(); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-2d-deeds.png")
            p.click(".lt-deed >> nth=0"); p.wait_for_selector(".lt-confirm", timeout=5000)
            r["deed_preview"] = p.evaluate("({ intent: document.querySelector('#lt-action').value, ok: !!(window.MYTHOS_TABLE.proposal && window.MYTHOS_TABLE.proposal.ok), rev: window.MYTHOS_TABLE.world.rev })")
            p.keyboard.press("Escape"); p.wait_for_timeout(150)
            r["deeds_ok"] = all(len(d[1]) > 0 for d in r["deeds"]) and r["deed_preview"]["ok"] and r["deed_preview"]["rev"] == sd["rev"] and bool(r["deed_preview"]["intent"])

            # last time: reopening a played world shows a recap of the last kept turns; Continue puts it away, nothing changes
            sr = S()
            p.reload(wait_until="load"); p.wait_for_selector(".lt-input"); p.wait_for_timeout(400)
            r["recap"] = p.evaluate("(() => { const b = document.querySelector('.lt-recap'); return { shown: !!b && !b.hidden, turns: b ? [...b.querySelectorAll('.lt-recap-turns li')].map((li) => li.textContent) : [], kicker: b ? (b.querySelector('.lt-tk') || {}).textContent || '' : '' }; })()")
            if r["recap"]["shown"]:
                p.locator(".lt-recap").scroll_into_view_if_needed(); p.screenshot(path=f"{out}/{name}-2e-recap.png")
                p.click(".lt-recap-go"); p.wait_for_timeout(200)
            r["recap"]["after_continue"] = p.evaluate("document.querySelector('.lt-recap').hidden")
            r["recap_ok"] = r["recap"]["shown"] and 1 <= len(r["recap"]["turns"]) <= 3 and "after turn " in r["recap"]["kicker"] \
                and r["recap"]["after_continue"] and S()["rev"] == sr["rev"]

            # another AI: copy the brief, refuse malformed answers with reasons, repair a fenced one, name the dropped cue
            sa = S()  # the world as it stands right before the refused answers (several turns are kept after st above)
            p.click("[data-act=teller][data-teller=paste]"); p.wait_for_selector("#lt-answer", timeout=5000)
            p.click("[data-act=copybrief]"); p.wait_for_timeout(300)
            brief = p.evaluate("navigator.clipboard.readText().catch(() => '')") or p.evaluate("(document.querySelector('.lt-brief') || {}).value || ''")
            r["brief_copied"] = "The player's intent" in brief and '"grammar"' in brief and "http" not in brief
            p.fill("#lt-answer", '{"narration": "Gulls scatter", "effects": ["Dragons +3"]}'); p.click("[data-act=readanswer]"); p.wait_for_timeout(200)
            bad = p.evaluate("[...document.querySelectorAll('.lt-proposal .lt-errs li')].map((l) => l.textContent)")
            p.fill("#lt-answer", "Sorry, I can't help with that."); p.click("[data-act=readanswer]"); p.wait_for_timeout(200)
            junk = p.evaluate("[...document.querySelectorAll('.lt-proposal .lt-errs li')].map((l) => l.textContent)")
            r["malformed_refused"] = {"unknown_field": bad, "no_json": junk}
            r["malformed_refused_ok"] = any("Dragons" in x for x in bad) and any("JSON" in x for x in junk) and S()["rev"] == sa["rev"]
            r["malformed_kept_ok"] = any("Dragons" in x for x in bad) and any("JSON" in x for x in junk) and S()["rev"] == sa["rev"]
            p.fill("#lt-answer", 'Here:\n```json\n{"narration":"Gulls scatter over the water.","effects":["' + p.evaluate(FOOD_JS) + '",],"cues":[{"cue":"weather","params":{"kind":"rain"}},{"cue":"fireworks"}]}\n```')
            p.click("[data-act=readanswer]"); p.wait_for_selector(".lt-confirm", timeout=5000)
            aside = p.evaluate("[...document.querySelectorAll('.lt-aside li')].map((l) => l.textContent)")
            r["pasted_aside"] = aside
            p.locator(".lt-proposal").scroll_into_view_if_needed(); p.screenshot(path=f"{out}/{name}-3-pasted-answer.png")
            st = S(); p.click(".lt-confirm"); settle(st["rev"])
            r["pasted_turn_ok"] = any("fireworks" in x for x in aside) and any("repaired" in x for x in aside) and S()["rev"] == st["rev"] + 1
            p.click("[data-act=teller][data-teller=loom]"); p.wait_for_timeout(150)

            # an interrupted proposal: reload while a turn is on show; the world stays exactly as saved
            while answer_card(): pass
            st = S(); tell("Ilo climbs the mast")
            p.reload(wait_until="load"); p.wait_for_selector(".lt-input"); p.wait_for_timeout(400)
            sr = S(); r["interrupted_kept"] = sr["rev"] == st["rev"] and sr["digest"] == st["digest"] and not sr["proposal"]

            # two tabs: the other tab saves first, so this tab's proposal is set aside and nothing is written twice
            q = ctx.new_page(); q.on("pageerror", lambda e: errors.append(str(e)[:300]))
            q.goto(base + "pillars/mythos/#table", wait_until="load"); q.wait_for_selector(".lt-input"); q.wait_for_timeout(400)
            while answer_card(): pass
            st = S(); tell("Mara searches the water")
            q.reload(wait_until="load"); q.wait_for_selector(".lt-input"); q.wait_for_timeout(300)
            q.fill("#lt-action", "fact: The other tab wrote first"); q.click(".lt-go"); q.wait_for_selector(".lt-proposal:not([hidden])", timeout=10000)
            qp = q.evaluate("({ ok: !!(window.MYTHOS_TABLE.proposal && window.MYTHOS_TABLE.proposal.ok), errors: (window.MYTHOS_TABLE.proposal || {}).errors || [], rev: window.MYTHOS_TABLE.world && window.MYTHOS_TABLE.world.rev, alert: (document.querySelector('.lt-alert') || {}).textContent || '' })")
            r["two_tabs_other_preview"] = qp
            if qp["ok"]:
                q.click(".lt-confirm")
                q.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {st['rev']} && !document.querySelector('.lt[aria-busy=true]')", timeout=10000)
            p.wait_for_timeout(600)
            if p.locator(".lt-confirm").count(): p.click(".lt-confirm"); p.wait_for_timeout(800)
            sa, sb = S(), S(q)
            r["two_tabs"] = {"this": sa["rev"], "other": sb["rev"], "alert": p.locator(".lt-alert").text_content()}
            r["two_tabs_ok"] = qp["ok"] and sa["rev"] == sb["rev"] == st["rev"] + 1 and sa["turns"] == st["turns"] + 1 and sa["digest"] == sb["digest"] and not sa["proposal"]
            q.close()

            # a damaged save is reported and never overwritten, then the good bytes come back
            good = p.evaluate(f"localStorage.getItem('{KEY}')")
            p.evaluate(f"localStorage.setItem('{KEY}', '{{\"version\":1,\"worlds\":[{{\"id\":\"x\"')")
            p.reload(wait_until="load"); p.wait_for_selector(".lt"); p.wait_for_timeout(500)
            still_bad = p.evaluate(f"localStorage.getItem('{KEY}')")
            shown = p.locator(".lt-alert:visible, .lt-worlds .lt-err:visible, .lt-create .lt-err:visible").count()
            p.screenshot(path=f"{out}/{name}-4-damaged-save.png")
            r["damaged_save_kept"] = still_bad.startswith('{"version":1,"worlds":[{"id":"x"') and shown >= 1
            p.evaluate("(g) => localStorage.setItem('prometheus.mythos.worlds', g)", good)
            p.reload(wait_until="load"); p.wait_for_selector(".lt-input"); p.wait_for_timeout(400)
            se = S(); r["restored_after_damage"] = se["rev"] == sa["rev"] and se["digest"] == sa["digest"]

            # export, delete, import: the world and its whole history come back
            with p.expect_download() as dl: p.evaluate("document.querySelector('[data-act=export]').click()")
            path = f"{out}/{name}-export.json"; dl.value.save_as(path)
            p.evaluate("document.querySelector('[data-act=delete]').click()")
            p.wait_for_function("!window.MYTHOS_TABLE.world || window.MYTHOS_TABLE.world.name !== 'The Glass Drift'", timeout=10000); p.wait_for_timeout(300)
            gone = S()
            with p.expect_file_chooser() as fc: p.evaluate("document.querySelector('[data-act=import]').click()")
            fc.value.set_files(path)
            p.wait_for_function("window.MYTHOS_TABLE.world && window.MYTHOS_TABLE.world.name === 'The Glass Drift'", timeout=10000); p.wait_for_timeout(300)
            si = S()
            r["export_recovery"] = {"deleted": gone is None or gone["name"] != "The Glass Drift", "rev": si["rev"], "turns": si["turns"], "history": si["history"]}
            r["export_recovery_ok"] = r["export_recovery"]["deleted"] and si["rev"] == se["rev"] and si["turns"] == se["turns"] and si["digest"] == se["digest"] and si["history"] == []
            os.remove(path)

            # the pack: items carried, handed over by a tap, and the change shown before it is kept
            while answer_card(): pass
            sp = S()
            p.locator(".lt-pack").scroll_into_view_if_needed(); p.wait_for_timeout(250)
            r["pack_tiles"] = p.locator(".lt-itile").count()
            # the compose box is sticky at the bottom of the story, so bring each control to the middle before tapping it,
            # as a player scrolls; otherwise the click can land on the input box sitting over it
            oil = p.locator(".lt-itile summary", has_text="Lamp oil").first
            oil.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); oil.click(); p.wait_for_timeout(200)
            r["pack_clipped"] = p.evaluate(CLIP_JS, ".lt-pack")
            p.screenshot(path=f"{out}/{name}-4b-pack.png")
            give = p.get_by_role("button", name="Give the Lamp oil to Ilo", exact=True)
            give.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            give.click(); p.wait_for_selector(".lt-confirm", timeout=5000)
            shown = p.locator(".lt-proposal").inner_text()
            p.click(".lt-confirm"); settle(sp["rev"])
            held = p.evaluate("(() => { const w = window.MYTHOS_TABLE.world, it = w.items.find((x) => x.name === 'Lamp oil'), c = w.characters.find((x) => x.id === it.holder); return { holder: c ? c.name : it.holder || 'pack', carries: [...document.querySelectorAll('.lt-carries')].map((x) => x.textContent) }; })()")
            r["pack"] = {"tiles": r["pack_tiles"], "shown": "Where the Lamp oil is" in shown, **held}
            r["pack_ok"] = r["pack_tiles"] >= 2 and r["pack"]["shown"] and held["holder"] == "Ilo" and any("Lamp oil" in x for x in held["carries"])

            # genesis: a new world from nothing, one card at a time, then told by the storyteller at once
            p.evaluate("document.querySelector('[data-act=new]').click()"); p.wait_for_selector(".lt-genesis[data-step=void]", timeout=5000)
            p.evaluate("scrollTo(0, 0)"); p.wait_for_timeout(300); p.screenshot(path=f"{out}/{name}-5-genesis-void.png")
            p.get_by_role("button", name="Begin", exact=True).click(); p.wait_for_selector("#lt-g-name")
            p.fill("#lt-g-name", "Hollowmere"); p.press("#lt-g-name", "Enter"); p.wait_for_selector("#lt-g-truth")
            p.fill("#lt-g-truth", "Rivers flow uphill, and the town keeps its light in jars."); gnext(p, "truth"); p.wait_for_selector("#lt-g-counts")
            p.fill("#lt-g-counts", "Light 0 to 10, starts 6\nMap found yes/no"); gnext(p, "counts"); p.wait_for_selector("[name=gplace]")
            p.fill("[name=gplace]", "The Bell Market"); p.fill("[name=gplacetext]", "A cracked bronze bell rings by itself at dusk."); p.fill("[name=gnext]", "The Salt Steps")
            gnext(p, "place"); p.wait_for_selector("#lt-g-people")
            p.fill("#lt-g-people", "Ione: the last ferryman\nWren: draws places before they exist"); p.fill("[name=gstats]", "Nerve, Wits")
            gnext(p, "people"); p.wait_for_selector("[name=gwhen]")
            p.fill("[name=gwhen]", "every turn"); p.fill("[name=gthen]", "Light -1")
            p.locator(".lt-genesis").scroll_into_view_if_needed(); p.wait_for_timeout(700)
            r["genesis_clipped"] = p.evaluate(CLIP_JS, ".lt-genesis")
            r["genesis_stars"] = p.locator(".lt-star").count()
            p.screenshot(path=f"{out}/{name}-6-genesis-law.png")
            gnext(p, "law"); p.wait_for_selector(".lt-genesis[data-step=sky] .lt-swatch")
            # the sky card: a light and a weather from the capability registry, shown on the table at once
            p.click(".lt-swatch:has-text('dusk')"); p.click(".lt-g-card .lt-spark:has-text('embers')"); p.wait_for_timeout(900)
            r["sky_live"] = p.evaluate("[document.querySelector('.lt').dataset.backdrop, document.querySelector('.lt').dataset.weather]")
            r["sky_clipped"] = p.evaluate(CLIP_JS, ".lt-genesis")
            p.screenshot(path=f"{out}/{name}-6b-genesis-sky.png")
            gnext(p, "sky"); p.wait_for_selector(".lt-g-begin")
            r["genesis_said"] = p.evaluate("[...document.querySelectorAll('.lt-g-said li')].map((l) => l.textContent)")
            p.screenshot(path=f"{out}/{name}-7-genesis-begin.png")
            p.click(".lt-g-begin"); p.wait_for_function("window.MYTHOS_TABLE.world && window.MYTHOS_TABLE.world.name === 'Hollowmere'", timeout=10000); p.wait_for_timeout(400)
            sg = S()
            gw = p.evaluate("(() => { const w = window.MYTHOS_TABLE.world; return { fields: w.fields.map((f) => f.label), people: w.characters.map((c) => c.name), places: w.places.map((x) => x.name), rules: w.rules.length, events: (w.events || []).length }; })()")
            r["genesis_world"] = {**gw, "at": sg["at"], "values": sg["values"], "history": sg["history"]}
            r["genesis_ok"] = gw["fields"] == ["Light", "Map found"] and gw["people"] == ["Ione", "Wren"] and gw["places"] == ["The Bell Market", "The Salt Steps"] \
                and gw["rules"] == 1 and gw["events"] == 0 and sg["at"] == "The Bell Market" and sg["turns"] == 0 and sg["history"] == [] and r["genesis_stars"] >= 7 and len(r["genesis_said"]) == 11 \
                and r["sky_live"] == ["dusk", "embers"] and "Its sky: dusk, with embers" in r["genesis_said"] \
                and p.evaluate("document.querySelector('.lt').dataset.backdrop") == "dusk"
            tell("")
            p.click(".lt-confirm"); settle(sg["rev"])
            st2 = S(); r["genesis_told"] = st2["turns"] == 1 and st2["values"]["light"] <= 5
            p.evaluate("scrollTo(0, 0)"); p.wait_for_timeout(250); p.screenshot(path=f"{out}/{name}-8-genesis-first-turn.png")

            # journeys: the world says what the road costs; the paths show it, and only a journey pays it
            p.evaluate("""(() => { const f = document.querySelector('form.lt-defform[data-kind=Rule]'); const d = f.closest('details'); if (d) d.open = true;
              const set = (n, v) => { const i = f.querySelector('[name=' + n + ']'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
              set('name', 'The road'); set('when', 'every journey'); set('then', 'Light -1'); f.requestSubmit(); })()""")
            p.wait_for_function("(window.MYTHOS_TABLE.world.rules || []).some((x) => x.when === 'every journey')", timeout=10000); p.wait_for_timeout(300)
            sj = S()
            road = p.evaluate("(document.querySelector('.lt-road') || {}).textContent || ''")
            way = p.locator(".lt-path", has_text="The Salt Steps").first
            way.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-9-road.png")
            way.click(); p.wait_for_selector(".lt-confirm", timeout=5000); p.click(".lt-confirm"); settle(sj["rev"])
            sk = S()
            r["road"] = {"shown": road, "light": [sj["values"]["light"], sk["values"]["light"]], "at": sk["at"]}
            # the first law takes 1 Light every turn and the road takes 1 more
            r["road_ok"] = road == "Each journey: Light -1" and sk["at"] == "The Salt Steps" and sk["values"]["light"] == max(0, sj["values"]["light"] - 2)

            # R14 codex: a kind, a trait and an entry, defined in the world sheet; a typed turn then changes the entry's trait
            p.evaluate("""(() => {
              const sub = (kind, vals) => { const f = document.querySelector('form.lt-defform[data-kind=' + kind + ']'); const d = f.closest('details'); if (d) { d.hidden = false; d.open = true; }
                for (const [n, v] of Object.entries(vals)) { const i = f.querySelector('[name=' + n + ']'); i.value = v; i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
                f.requestSubmit(); };
              window.__codex = sub; sub('Kind', { label: 'Guild', text: 'Those who keep a trade.' }); })()""")
            p.wait_for_function("(window.MYTHOS_TABLE.world.kinds || []).length === 1", timeout=10000); p.wait_for_timeout(300)
            p.evaluate("window.__codex('Trait', { kind: window.MYTHOS_TABLE.world.kinds[0].id, label: 'Standing', type: 'int', default: '0', min: '-5', max: '5' })")
            p.wait_for_function("((window.MYTHOS_TABLE.world.kinds[0] || {}).fields || []).length === 1", timeout=10000); p.wait_for_timeout(300)
            p.evaluate("window.__codex('Entity', { kind: window.MYTHOS_TABLE.world.kinds[0].id, name: 'Lamplighters', place: 'The Bell Market' })")
            p.wait_for_function("(window.MYTHOS_TABLE.world.entities || []).length === 1", timeout=10000); p.wait_for_timeout(300)
            sc = S()
            p.fill("#lt-action", "Lamplighters Standing +2"); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000); p.click(".lt-confirm"); settle(sc["rev"])
            cw = p.evaluate("(() => { const w = window.MYTHOS_TABLE.world, e = w.entities[0]; return { values: e.values, place: e.place, kinds: w.kinds.map((k) => k.label), shown: (document.querySelector('.lt-codex') || {}).textContent || '' }; })()")
            r["codex"] = cw
            r["codex_ok"] = cw["values"] == {"standing": 2} and cw["kinds"] == ["Guild"] and "Lamplighters" in cw["shown"]
            # R15 meanwhile: the guild pursues a goal of its own; its act is named in the preview and lands only on confirm
            p.evaluate("window.__codex('Agenda', { who: window.MYTHOS_TABLE.world.entities[0].id, goal: 'Light every lamp', when: 'every turn', then: 'Lamplighters Standing +1', until: 'Lamplighters Standing >= 4', text: 'carry flame along the market stalls' })")
            p.wait_for_function("(window.MYTHOS_TABLE.world.agendas || []).length === 1", timeout=10000); p.wait_for_timeout(300)
            sm = S()
            p.fill("#lt-action", "fact: The bells ring the hour"); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000)
            shown = p.evaluate("[...document.querySelectorAll('.lt-proposal .lt-b-meanwhile')].map((b) => b.textContent)")
            unsaved = p.evaluate("window.MYTHOS_TABLE.world.entities[0].values.standing")
            # the preview is a hand of outcome cards: the guild's Standing rises by one, and Light falls by one if any is left
            r["hand"] = p.evaluate("[...document.querySelectorAll('.lt-proposal .lt-hand .lt-card')].map((c) => [c.querySelector('.lt-chg-l').textContent, (c.querySelector('.lt-chg-d') || {}).textContent || ''])")
            r["hand_ok"] = ["Lamplighters Standing", "+1"] in r["hand"] and (sm["values"]["light"] == 0 or ["Light", "−1"] in r["hand"])
            p.locator(".lt-proposal .lt-hand").scroll_into_view_if_needed(); p.wait_for_timeout(700)  # the hand is dealt in, then shown
            p.screenshot(path=f"{out}/{name}-11-meanwhile-preview.png")
            p.click(".lt-confirm"); settle(sm["rev"])
            # and once confirmed the stage feels it: Light's token drains and says by how much (reduced motion aside)
            r["felt"] = p.evaluate("""(() => { const t = document.querySelector('.lt-scene .lt-res[data-field=light]');
              return { loss: !!t && t.classList.contains('lt-loss'), delta: t ? [...t.querySelectorAll('.lt-delta')].map((d) => d.textContent) : [], lost: t ? t.querySelectorAll('.lt-pips .lt-lost').length : 0 }; })()""")
            r["felt_ok"] = sm["values"]["light"] == 0 or (r["felt"]["loss"] and r["felt"]["delta"] == ["−1"] and r["felt"]["lost"] == 1)
            p.locator(".lt-scene").evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-12-stage-felt.png")
            after = p.evaluate("window.MYTHOS_TABLE.world.entities[0].values.standing")
            r["meanwhile"] = {"shown": shown, "before": unsaved, "after": after}
            r["meanwhile_ok"] = any("Lamplighters carry flame along the market stalls" in x for x in shown) and unsaved == 2 and after == 3

            sec = p.locator(".lt-sec-codex")
            if sec.is_visible():
                sec.evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(200); sec.screenshot(path=f"{out}/{name}-10-codex.png")

            r["play_clipped"] = p.evaluate(CLIP_JS, ".lt")

            # R19/R21/R22 ripples on the table, in a fresh world of their own (the worlds above are left as they are): a
            # blank world offers none of it; then a place's standing, something to learn and a rest rule are defined
            # through the world sheet's forms, and a rest, a deed and a discovery are played, each previewed before kept
            p.evaluate("document.querySelector('[data-act=new]').click()"); p.wait_for_selector(".lt-newworld", timeout=5000)
            nw = p.locator(".lt-newworld")
            nw.locator("[name=name]").fill("Ashfall Hollow")
            addf = nw.get_by_role("button", name="Add a field", exact=True)
            addf.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); addf.click()
            row = nw.locator(".lt-frow").last
            row.locator("[name=label]").fill("Strength"); row.locator("[name=default]").fill("3"); row.locator("[name=min]").fill("0"); row.locator("[name=max]").fill("6")
            mk = nw.locator("button[type=submit]")
            mk.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); mk.click()
            p.wait_for_function("window.MYTHOS_TABLE.world && window.MYTHOS_TABLE.world.name === 'Ashfall Hollow'", timeout=10000); p.wait_for_timeout(300)
            RIPPLES_JS = """(() => { const q = (s) => document.querySelectorAll(s).length, w = window.MYTHOS_TABLE.world, sc = document.querySelector('.lt-scene');
              return { scene: !!sc && !sc.hidden, rest: q('.lt-scene .lt-rest-btn'), standings: q('.lt-scene .lt-standings'), known: q('.lt-scene .lt-known'),
                sheet: ['knowledge', 'standings', 'since'].filter((k) => !document.querySelector('.lt-sec-' + k).hidden),
                standForm: !document.querySelector('details[data-def=Standing]').hidden, hints: [...document.querySelectorAll('.lt-ripple-hint')].filter((h) => !h.hidden).length,
                offered: window.MYTHOS_WORLD.suggestActions(w, 60).map((x) => x.kind), stage: sc ? sc.textContent : '' }; })()"""
            bl = p.evaluate(RIPPLES_JS)
            r["ripples_blank"] = {k: v for k, v in bl.items() if k != "stage"}
            r["ripples_blank_ok"] = bl["scene"] and bl["rest"] == 0 and bl["standings"] == 0 and bl["known"] == 0 and bl["sheet"] == [] \
                and not bl["standForm"] and bl["hints"] == 0 and "rest" not in bl["offered"]
            p.locator(".lt-scene").evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-13-blank-no-ripples.png")

            # the world sheet's forms, filled and sent as an author does (the same define path as the journey's rule above)
            p.evaluate("""(() => { window.__ripdef = (kind, vals) => { const f = document.querySelector('form.lt-defform[data-kind=' + kind + ']'); const d = f.closest('details'); if (d) { d.hidden = false; d.open = true; }
                for (const [n, v] of Object.entries(vals)) { const i = f.querySelector('[name=' + n + ']'); i.value = v; i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
                f.requestSubmit(); }; })()""")

            def rdef(kind, vals, until):
                p.evaluate("([k, v]) => window.__ripdef(k, v)", [kind, vals])
                p.wait_for_function(until, timeout=10000); p.wait_for_timeout(250)
            rdef("Place", {"name": "Ash Camp", "text": "A ring of warm stones under a grey sky.", "links": ""}, "(window.MYTHOS_TABLE.world.places || []).length === 1")
            rdef("Place", {"name": "Old Shrine", "text": "A bell niche, and a keeper who watches who takes what.", "links": "Ash Camp"}, "(window.MYTHOS_TABLE.world.places || []).length === 2")
            rdef("Item", {"name": "Silver Bell", "qty": "1", "holder": "Old Shrine", "text": ""}, "(window.MYTHOS_TABLE.world.items || []).length === 1")
            rdef("Knowledge", {"name": "The Ninth Peal", "learned": "has Silver Bell", "text": "The bell answers only to the ninth peal."}, "(window.MYTHOS_TABLE.world.knowledge || []).length === 1")
            rdef("Standing", {"who": "Old Shrine", "label": "", "value": "0", "min": "-3", "max": "3",
                              "deeds": "arriving at Old Shrine: +1 — The keeper lifts a lantern.\ntaking from Old Shrine: -2 — The keeper frowns."}, "(window.MYTHOS_TABLE.world.standings || []).length === 1")
            sd_id = p.evaluate("window.MYTHOS_TABLE.world.standings[0].id")
            pre_rest = p.evaluate(RIPPLES_JS)
            # a standing shows on the stage at once; the secret is listed in the sheet as not yet known and never on the stage
            r["ripples_secret_hidden_ok"] = pre_rest["standings"] == 1 and pre_rest["known"] == 0 and "Ninth Peal" not in pre_rest["stage"] \
                and "knowledge" in pre_rest["sheet"] and "standings" in pre_rest["sheet"] and pre_rest["hints"] >= 1
            rdef("Rule", {"name": "Mending sleep", "when": "on rest", "then": "Strength +2", "text": ""}, "(window.MYTHOS_TABLE.world.rules || []).length === 1")
            with_rest = p.evaluate(RIPPLES_JS)
            r["rest_offer"] = {"before_rule": pre_rest["rest"], "after_rule": with_rest["rest"], "cost": p.evaluate("(document.querySelector('.lt-rest .lt-fine') || {}).textContent || ''")}
            r["rest_only_declared_ok"] = pre_rest["rest"] == 0 and "rest" not in pre_rest["offered"] and with_rest["rest"] == 1 and r["rest_offer"]["cost"] == "A rest: Strength +2"

            def ripple_turn(loc):
                st = S(); loc.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
                loc.click(); p.wait_for_selector(".lt-confirm", timeout=5000); p.click(".lt-confirm"); settle(st["rev"])
            BEATS_JS = "(sel) => [...document.querySelectorAll(sel + ' .lt-beat')].map((b) => [b.firstElementChild ? b.firstElementChild.textContent : '', b.className])"
            LAST = ".lt-chron > li:last-child"
            ripple_turn(p.locator(".lt-paths .lt-path", has_text="Ash Camp").first)

            # rest: a tap previews the rest and its answer; nothing changes until it is confirmed
            s_r = S()
            rb = p.locator(".lt-scene .lt-rest-btn")
            rb.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(200)
            r["ripples_clipped"] = p.evaluate(CLIP_JS, ".lt-scene")
            p.screenshot(path=f"{out}/{name}-14-rest-offered.png")
            rb.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            rb.click(); p.wait_for_selector(".lt-confirm", timeout=5000)
            s_p = S()
            rp = {"intent": p.evaluate("document.querySelector('#lt-action').value"), "beats": p.evaluate(BEATS_JS, ".lt-proposal"),
                  "ok": s_p["proposal"] and p.evaluate("!!window.MYTHOS_TABLE.proposal.ok"), "unchanged": s_p["rev"] == s_r["rev"] and s_p["digest"] == s_r["digest"] and s_p["values"] == s_r["values"]}
            r["rest_preview"] = rp
            r["rest_preview_ok"] = rp["ok"] and rp["unchanged"] and rp["intent"] == "rest" and any(b[0] == "Rest" for b in rp["beats"])
            p.locator(".lt-proposal").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-15-rest-preview.png")
            p.click(".lt-confirm"); settle(s_r["rev"])
            s_a = S()
            rest_beats = p.evaluate(BEATS_JS, LAST)
            r["rest_beat"] = {"beats": rest_beats, "strength": [s_r["values"]["strength"], s_a["values"]["strength"]], "turns": [s_r["turns"], s_a["turns"]]}
            r["rest_beat_ok"] = any(b[0] == "Rest" and "lt-b-rest" in b[1] for b in rest_beats) and s_a["values"]["strength"] == 5 \
                and s_a["turns"] == s_r["turns"] + 1 and s_a["at"] == "Ash Camp" and s_a["history"] == []

            # a deed: arriving at the shrine raises its standing; the beat says so and the stage's meter moves (motion on)
            ripple_turn(p.locator(".lt-paths .lt-path", has_text="Old Shrine").first)
            p.wait_for_timeout(1100)  # the value counts up and the meter slides, then hold
            SD_JS = """(id) => { const li = document.querySelector('.lt-scene .lt-sd[data-standing="' + id + '"]'), m = li && li.querySelector('.lt-meter i');
              return li ? { label: li.querySelector('.lt-sd-l').textContent, value: li.querySelector('.lt-sd-v').textContent, meter: m ? parseFloat(m.style.width) : null,
                gain: li.classList.contains('lt-gain'), loss: li.classList.contains('lt-loss'), deltas: [...li.querySelectorAll('.lt-delta')].map((d) => d.textContent) } : null; }"""
            up = {"beats": p.evaluate(BEATS_JS, LAST), "stage": p.evaluate(SD_JS, sd_id), "kept": p.evaluate("window.MYTHOS_TABLE.world.standings[0].value")}
            r["standing"] = up
            r["standing_ok"] = any(b[0] == "Standing rises" and "lt-sd-up" in b[1] for b in up["beats"]) and up["kept"] == 1 and bool(up["stage"]) \
                and up["stage"]["label"] == "Old Shrine standing" and up["stage"]["value"] == "1" and up["stage"]["meter"] is not None \
                and abs(up["stage"]["meter"] - 400 / 6) < 0.5 and up["stage"]["gain"]
            p.locator(".lt-scene .lt-standings").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-16-standing.png")

            # a discovery, with reduced motion: taking the bell teaches its secret and lowers the shrine's regard; the
            # strip shows only what was learned, and the standing changes in place without ticking or flaring
            p.emulate_media(reduced_motion="reduce")
            s_k = S()
            p.fill("#lt-action", "get the Silver Bell"); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000)
            k_prev = {"beats": p.evaluate(BEATS_JS, ".lt-proposal"), "known_before": p.locator(".lt-scene .lt-known").count(), "rev": S()["rev"]}
            p.click(".lt-confirm"); settle(s_k["rev"])
            kn = {"strip": p.evaluate("(() => { const k = document.querySelector('.lt-scene .lt-known'); return k ? { head: k.querySelector('small').textContent, items: [...k.querySelectorAll('li')].map((li) => li.textContent), fresh: k.querySelectorAll('.lt-k-new').length } : null; })()"),
                  "beats": p.evaluate(BEATS_JS, LAST), "stage": p.evaluate(SD_JS, sd_id), "preview": k_prev}
            r["knows"] = kn
            r["knows_ok"] = k_prev["known_before"] == 0 and k_prev["rev"] == s_k["rev"] and any(b[0] == "Learned" for b in k_prev["beats"]) \
                and bool(kn["strip"]) and kn["strip"]["head"] == "The party knows" and len(kn["strip"]["items"]) == 1 and "The Ninth Peal" in kn["strip"]["items"][0] \
                and any(b[0] == "Learned" and "lt-b-learned" in b[1] for b in kn["beats"]) and any(b[0] == "Standing falls" and "lt-sd-down" in b[1] for b in kn["beats"])
            st_k = kn["stage"] or {}
            r["ripples_still_ok"] = st_k.get("value") == "-1" and st_k.get("meter") is not None and abs(st_k["meter"] - 200 / 6) < 0.5 \
                and not st_k.get("gain") and not st_k.get("loss") and st_k.get("deltas") == [] and bool(kn["strip"]) and kn["strip"]["fresh"] == 0
            p.locator(".lt-scene .lt-known").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-17-knows.png")
            p.emulate_media(reduced_motion="no-preference")

            # R24/R25/R28 promises and trade on the table, in a fresh world of its own (the worlds above are left as they
            # are): a blank world shows no market panel and no Promises strip; a place with a market and a kind of promise
            # are defined through the world sheet's forms; the storyteller offers the trade; a promise previews, then shows
            # on the Promises strip with its turns left; a buy at the market panel previews (nothing changes until it is
            # confirmed), then pays the price and the stock drops; arriving where it was promised keeps the promise
            p.evaluate("document.querySelector('[data-act=new]').click()"); p.wait_for_selector(".lt-newworld", timeout=5000)
            nw = p.locator(".lt-newworld")
            nw.locator("[name=name]").fill("Brine Ledger")
            addf = nw.get_by_role("button", name="Add a field", exact=True)
            addf.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); addf.click()
            row = nw.locator(".lt-frow").last
            row.locator("[name=label]").fill("Coin"); row.locator("[name=default]").fill("6"); row.locator("[name=min]").fill("0"); row.locator("[name=max]").fill("20")
            nw.locator("[name=cname]").fill("Mara")
            mk = nw.locator("button[type=submit]")
            mk.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); mk.click()
            p.wait_for_function("window.MYTHOS_TABLE.world && window.MYTHOS_TABLE.world.name === 'Brine Ledger'", timeout=10000); p.wait_for_timeout(300)
            TRADE_JS = """(() => { const q = (s) => document.querySelectorAll(s).length, w = window.MYTHOS_TABLE.world, sc = document.querySelector('.lt-scene');
              return { scene: !!sc && !sc.hidden, markets: q('.lt-scene .lt-markets'), goods: q('.lt-scene .lt-good'), vows: q('.lt-scene .lt-vows'),
                marketForm: !document.querySelector('details[data-def=Market]').hidden, promiseForm: !document.querySelector('details[data-def=PromiseKind]').hidden,
                offered: window.MYTHOS_WORLD.suggestActions(w, 60).map((x) => x.kind), deeds: [...document.querySelectorAll('.lt-scene .lt-deed')].map((b) => b.textContent) }; })()"""
            tb = p.evaluate(TRADE_JS)
            r["trade_blank"] = tb
            r["trade_blank_ok"] = tb["scene"] and tb["markets"] == 0 and tb["goods"] == 0 and tb["vows"] == 0 and not tb["marketForm"] \
                and not any(k in ("buy", "sell") for k in tb["offered"]) and not any(d.startswith(("Buy ", "Sell ", "Promise ")) for d in tb["deeds"])
            p.locator(".lt-scene").evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-18-blank-no-trade.png")

            # the sheet's forms, filled and sent as an author does
            p.evaluate("""(() => { window.__tradedef = (kind, vals) => { const f = document.querySelector('form.lt-defform[data-kind=' + kind + ']'); const d = f.closest('details'); if (d) { d.hidden = false; d.open = true; }
                for (const [n, v] of Object.entries(vals)) { const i = f.querySelector('[name=' + n + ']'); i.value = v; i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
                f.requestSubmit(); }; })()""")

            def tdef(kind, vals, until):
                p.evaluate("([k, v]) => window.__tradedef(k, v)", [kind, vals])
                try:
                    p.wait_for_function(until, timeout=10000)
                except Exception:
                    print(f"{kind} form refused: " + p.evaluate("(k) => (document.querySelector('form.lt-defform[data-kind=' + k + '] .lt-err') || {}).textContent || ''", kind), file=sys.stderr, flush=True)
                    raise
                p.wait_for_timeout(250)
            tdef("Place", {"name": "Quay", "text": "Tarred posts, and a keeper who notes who comes back.", "links": ""}, "(window.MYTHOS_TABLE.world.places || []).length === 1")
            tdef("Place", {"name": "Market", "text": "Stalls under oilcloth, rope coiled on every beam.", "links": "Quay"}, "(window.MYTHOS_TABLE.world.places || []).length === 2")
            tdef("Item", {"name": "Rope", "qty": "0", "holder": "", "text": "Good hemp, sold by the coil."}, "(window.MYTHOS_TABLE.world.items || []).length === 1")
            after_place = p.evaluate(TRADE_JS)
            tdef("Market", {"who": "Market", "goods": "sells Rope for 2 Coin, stock 2", "restock": "", "prices": "", "text": "Coils of rope hang from the beams."},
                 "(window.MYTHOS_TABLE.world.markets || []).length === 1")
            tdef("PromiseKind", {"name": "Word", "kept": "fact: The quay keeper nods", "broken": "fact: The quay keeper turns away", "text": "Given on the quay."},
                 "(window.MYTHOS_TABLE.world.promiseKinds || []).length === 1")
            defd = p.evaluate("(() => { const w = window.MYTHOS_TABLE.world; return { goods: w.markets[0].goods.map((g) => [g.side, g.what, g.price, g.in, g.stock]), kinds: w.promiseKinds.map((k) => k.name) }; })()")
            r["trade_defined"] = defd
            # the market form shows only once there is a place and something countable; nothing shows on the stage until the party is there
            r["trade_defined_ok"] = after_place["marketForm"] and defd["goods"] == [["offers", "item.%s" % p.evaluate("window.MYTHOS_TABLE.world.items[0].id"), 2, "coin", 2]] \
                and defd["kinds"] == ["Word"] and p.evaluate(TRADE_JS)["markets"] == 0

            ripple_turn(p.locator(".lt-paths .lt-path", has_text="Market").first)
            at_mk = p.evaluate(TRADE_JS)
            # the storyteller offers what applies now: buying the rope at the price the engine computes
            r["trade_offered"] = {"deeds": at_mk["deeds"], "markets": at_mk["markets"], "offered": at_mk["offered"]}
            r["trade_offered_ok"] = at_mk["markets"] == 1 and "buy" in at_mk["offered"] and "Buy Rope for 2 Coin" in at_mk["deeds"]
            deed = p.locator(".lt-scene .lt-deed", has_text="Buy Rope for 2 Coin").first
            s_d = S()
            deed.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); deed.click(); p.wait_for_selector(".lt-confirm", timeout=5000)
            dp = {"intent": p.evaluate("document.querySelector('#lt-action').value"), "ok": p.evaluate("!!(window.MYTHOS_TABLE.proposal && window.MYTHOS_TABLE.proposal.ok)"),
                  "by": p.evaluate("(document.querySelector('.lt-by') || {}).textContent || ''"), "beats": p.evaluate(BEATS_JS, ".lt-proposal"), "rev": S()["rev"]}
            p.click("[data-act=cancel]"); p.wait_for_timeout(150)
            r["trade_offer_preview"] = dp
            r["trade_offer_preview_ok"] = dp["ok"] and dp["intent"] == "buy Rope at Market" and dp["by"] == "The storyteller" and dp["rev"] == s_d["rev"] \
                and any(b[0] == "Bought" for b in dp["beats"]) and S()["rev"] == s_d["rev"]

            # a promise: typed in the engine's own words, previewed, then on the Promises strip with its turns left
            s_v = S()
            p.fill("#lt-action", "promise Quay to come to Quay within 3 turns"); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000)
            s_vp = S()
            vp = {"beats": p.evaluate(BEATS_JS, ".lt-proposal"), "ok": s_vp["proposal"] and p.evaluate("!!window.MYTHOS_TABLE.proposal.ok"),
                  "unchanged": s_vp["rev"] == s_v["rev"] and s_vp["digest"] == s_v["digest"], "strip": p.locator(".lt-scene .lt-vows").count()}
            p.locator(".lt-proposal").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-19-promise-preview.png")
            p.click(".lt-confirm"); settle(s_v["rev"])
            vs = p.evaluate("(() => { const s = document.querySelector('.lt-scene .lt-vows'); return s ? { head: s.querySelector('small').textContent, open: [...s.querySelectorAll('.lt-vow-open')].map((li) => li.textContent) } : null; })()")
            r["promise"] = {"preview": vp, "strip": vs, "kept": p.evaluate("window.MYTHOS_WORLD.promisesOf(window.MYTHOS_TABLE.world).map((v) => [v.state, v.toName, v.due, v.in])")}
            r["promise_ok"] = vp["ok"] and vp["unchanged"] and vp["strip"] == 0 and any(b[0] == "Promised" for b in vp["beats"]) and bool(vs) and vs["head"] == "Promises" \
                and len(vs["open"]) == 1 and "Quay" in vs["open"][0] and "come to Quay" in vs["open"][0] and "3 turns left" in vs["open"][0] \
                and r["promise"]["kept"] == [["open", "Quay", s_v["turns"] + 1 + 3, 3]]
            p.locator(".lt-scene .lt-vows").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-20-promises-strip.png")

            # a buy at the market panel: the preview shows the trade and nothing changes until it is confirmed
            GOOD_JS = """(() => { const w = window.MYTHOS_TABLE.world, g = w.markets[0].goods[0], li = document.querySelector('.lt-scene .lt-good[data-good="' + g.id + '"]');
              return { coin: w.values.coin, stock: g.stock, rope: w.items[0].qty, shown: li ? (li.querySelector('.lt-left em') || {}).textContent || '' : null, price: li ? li.querySelector('.lt-price b').textContent : null }; })()"""
            s_t = S(); g0 = p.evaluate(GOOD_JS)
            buy = p.locator(".lt-scene .lt-markets .lt-trade-btn").first
            buy.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(200)
            r["trade_clipped"] = p.evaluate(CLIP_JS, ".lt-scene")
            p.locator(".lt-scene .lt-markets").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-21-market.png")
            buy.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            label = buy.get_attribute("aria-label")
            buy.click(); p.wait_for_selector(".lt-confirm", timeout=5000)
            s_tp = S(); g1 = p.evaluate(GOOD_JS)
            tp = {"label": label, "intent": p.evaluate("document.querySelector('#lt-action').value"), "beats": p.evaluate(BEATS_JS, ".lt-proposal"),
                  "text": p.evaluate("document.querySelector('.lt-proposal').textContent"),
                  "ok": s_tp["proposal"] and p.evaluate("!!window.MYTHOS_TABLE.proposal.ok"), "before": g0, "during": g1,
                  "unchanged": s_tp["rev"] == s_t["rev"] and s_tp["digest"] == s_t["digest"] and g1 == g0}
            p.locator(".lt-proposal").scroll_into_view_if_needed(); p.wait_for_timeout(200)
            p.screenshot(path=f"{out}/{name}-22-buy-preview.png")
            p.click(".lt-confirm"); settle(s_t["rev"])
            p.wait_for_timeout(900)  # the stock counts down on the panel, then holds
            g2 = p.evaluate(GOOD_JS)
            tp["after"], tp["chron"] = g2, p.evaluate(BEATS_JS, LAST)
            r["trade_buy"] = tp
            r["trade_preview_ok"] = tp["ok"] and tp["unchanged"] and tp["label"] == "Buy Rope for 2 Coin" and tp["intent"] == "buy Rope at Market" \
                and any(b[0] == "Bought" and "lt-tr-buy" in b[1] for b in tp["beats"]) and "Rope at Market for 2 Coin" in tp["text"] \
                and g0 == {"coin": 6, "stock": 2, "rope": 0, "shown": "2", "price": "2 Coin"}
            r["trade_paid_ok"] = g2 == {"coin": 4, "stock": 1, "rope": 1, "shown": "1", "price": "2 Coin"} and any(b[0] == "Bought" and "lt-tr-buy" in b[1] for b in tp["chron"]) \
                and S()["history"] == []
            p.locator(".lt-scene .lt-markets").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-23-market-after.png")

            # keeping it: arriving at the Quay keeps the promise, and the beat and the strip say so
            ripple_turn(p.locator(".lt-paths .lt-path", has_text="Quay").first)
            kp = {"beats": p.evaluate(BEATS_JS, LAST), "strip": p.evaluate("[...document.querySelectorAll('.lt-scene .lt-vows .lt-vow-kept')].map((li) => li.textContent)"),
                  "open": p.locator(".lt-scene .lt-vows .lt-vow-open").count(), "state": p.evaluate("window.MYTHOS_WORLD.promisesOf(window.MYTHOS_TABLE.world).map((v) => v.state)"),
                  "market": p.locator(".lt-scene .lt-markets").count(), "facts": p.evaluate("window.MYTHOS_TABLE.world.facts.slice(-1)")}
            r["promise_kept"] = kp
            r["promise_kept_ok"] = any(b[0] == "Promise kept" and "lt-b-kept" in b[1] for b in kp["beats"]) and kp["state"] == ["kept"] and kp["open"] == 0 \
                and len(kp["strip"]) == 1 and "Kept" in kp["strip"][0] and "Quay" in kp["strip"][0] and kp["market"] == 0 and kp["facts"] == ["The quay keeper nods"] and S()["history"] == []
            p.locator(".lt-scene .lt-vows").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-24-promise-kept.png")

            # R26/R27 laws and the world's own environment on the table, in two fresh worlds of their own (the worlds above
            # are left as they are), each the shape of the unit fixture's shrine(): a cycle "Time of day" (Day, then Night)
            # and the Keepers' Shrine Law forbidding "taking from Old Shrine", seen only when "Time of day is not Night".
            # Built through the world sheet's forms and its hand edits, as an author does. By day taking the bell breaks
            # the law (Wrath 2); in a world set to Night by hand the same deed is unseen (Wrath 0). Night is the world's own
            # track, never the real clock or weather, and the page never asks where the player is.
            p.evaluate("""(() => { window.__lawdef = (kind, vals) => { const f = document.querySelector('form.lt-defform[data-kind=' + kind + ']'); const d = f.closest('details'); if (d) { d.hidden = false; d.open = true; }
                for (const [n, v] of Object.entries(vals)) { const i = f.querySelector('[name=' + n + ']'); i.value = v; i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
                f.requestSubmit(); };
              /* a hand edit from the world sheet: the row's own Edit button opens its editor, a value is picked and saved */
              window.__handedit = (sel, v) => { const li = document.querySelector(sel), b = li.querySelector('button[aria-label^="Edit "]'); b.click();
                const f = li.querySelector('form.lt-edit'), c = f.querySelector('[name=v]'); c.value = v; c.dispatchEvent(new Event('change', { bubbles: true })); f.requestSubmit(); }; })()""")

            def ldef(kind, vals, until):
                p.evaluate("([k, v]) => window.__lawdef(k, v)", [kind, vals])
                try:
                    p.wait_for_function(until, timeout=10000)
                except Exception:
                    print(f"{kind} form refused: " + p.evaluate("(k) => (document.querySelector('form.lt-defform[data-kind=' + k + '] .lt-err') || {}).textContent || ''", kind), file=sys.stderr, flush=True)
                    raise
                p.wait_for_timeout(250)

            def handedit(sel, v, until):
                p.evaluate("([s, v]) => window.__handedit(s, v)", [sel, v])
                try:
                    p.wait_for_function(until, timeout=10000)
                except Exception:
                    print(f"hand edit {sel} refused: " + p.evaluate("(s) => (document.querySelector(s + ' .lt-edit .lt-err') || {}).textContent || ''", sel), file=sys.stderr, flush=True)
                    raise
                p.wait_for_timeout(250)

            W = "window.MYTHOS_TABLE.world"
            ENV_JS = """(() => { const w = window.MYTHOS_TABLE.world, E = window.MYTHOS_WORLD, env = document.querySelector('.lt-scene .lt-env'), laws = document.querySelector('.lt-scene .lt-laws');
              const t = (w.tracks || [])[0], l = (w.laws || [])[0], tli = env && t ? env.querySelector('.lt-env-t[data-track="' + t.id + '"]') : null, lli = laws && l ? laws.querySelector('.lt-law[data-law="' + l.id + '"]') : null;
              return { env: env ? { head: env.querySelector('small').textContent, name: tli ? tli.querySelector('.lt-env-n').textContent : null, now: tli ? tli.querySelector('b').textContent : null } : null,
                law: lli ? { name: lli.querySelector('b').textContent, text: lli.textContent, forbids: lli.classList.contains('lt-law-forbids') } : null,
                sheet: !document.querySelector('.lt-sec-env').hidden && !document.querySelector('.lt-sec-laws').hidden,
                engineNow: t && E.environmentOf ? (E.environmentOf(w)[0] || {}).now : null,
                wrath: ((w.entities || [])[0] || { values: {} }).values.wrath, at: (w.places || []).find((x) => x.id === (w.marks || {}).at) ? 'Old Shrine' : null,
                bell: ((w.items || [])[0] || {}).holder || '' }; })()"""

            def shrine(world_name, time):
                p.evaluate("document.querySelector('[data-act=new]').click()"); p.wait_for_selector(".lt-newworld", timeout=5000)
                nw = p.locator(".lt-newworld")
                nw.locator("[name=name]").fill(world_name)
                mk = nw.locator("button[type=submit]")
                mk.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); mk.click()
                p.wait_for_function(f"{W} && {W}.name === {json.dumps(world_name)}", timeout=10000); p.wait_for_timeout(300)
                ldef("Place", {"name": "Old Shrine", "text": "A bell niche, and keepers who watch who takes what.", "links": ""}, f"({W}.places || []).length === 1")
                ldef("Item", {"name": "Silver Bell", "qty": "1", "holder": "Old Shrine", "text": ""}, f"({W}.items || []).length === 1")
                ldef("Kind", {"label": "Order", "text": ""}, f"({W}.kinds || []).length === 1")
                p.evaluate("window.__lawdef('Trait', { kind: window.MYTHOS_TABLE.world.kinds[0].id, label: 'Wrath', type: 'int', default: '0', min: '0', max: '9' })")
                p.wait_for_function(f"(({W}.kinds[0] || {{}}).fields || []).length === 1", timeout=10000); p.wait_for_timeout(250)
                p.evaluate("window.__lawdef('Entity', { kind: window.MYTHOS_TABLE.world.kinds[0].id, name: 'Keepers', place: 'Old Shrine' })")
                p.wait_for_function(f"({W}.entities || []).length === 1", timeout=10000); p.wait_for_timeout(250)
                ldef("Track", {"name": "Time of day", "kind": "cycle", "states": "Day\nNight", "every": "9"}, f"({W}.tracks || []).length === 1")
                ldef("Law", {"name": "Shrine Law", "who": "Keepers", "rule": "forbids", "deeds": "taking from Old Shrine",
                             "witness": "Time of day is not Night", "broken": "Keepers Wrath +2"}, f"({W}.laws || []).length === 1")
                handedit(".lt-places .lt-at", "Old Shrine", f"({W}.marks || {{}}).at === {W}.places[0].id")
                if time != "Day":  # a cycle starts at its first state; any other is set by hand, as a recorded edit
                    handedit(".lt-tracks li[data-id]", time, f"window.MYTHOS_WORLD.environmentOf({W})[0].now === {json.dumps(time)}")
                return p.evaluate(ENV_JS)

            def take_bell():
                s_b = S()
                p.fill("#lt-action", "get the Silver Bell"); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000)
                prev = {"beats": p.evaluate(BEATS_JS, ".lt-proposal"), "rev": S()["rev"], "wrath": p.evaluate(f"{W}.entities[0].values.wrath")}
                p.click(".lt-confirm"); settle(s_b["rev"]); p.wait_for_timeout(300)
                return {"preview": prev, "beats": p.evaluate(BEATS_JS, LAST), "after": p.evaluate(ENV_JS), "rev": s_b["rev"], "history": S()["history"]}

            def law_ok(e, now):
                return bool(e["env"]) and e["env"]["head"] == "The world around" and e["env"]["name"] == "Time of day" and e["env"]["now"] == now \
                    and e["engineNow"] == now and bool(e["law"]) and e["law"]["name"] == "Shrine Law" and e["law"]["forbids"] \
                    and "forbids taking from Old Shrine" in e["law"]["text"] and "seen only when Time of day is not Night" in e["law"]["text"] and e["sheet"]

            # by day: the law is seen, so taking the bell breaks it, the beat names it and only its consequence follows
            day0 = shrine("Shrine by Day", "Day")
            p.locator(".lt-scene").evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(150)
            r["laws_clipped"] = p.evaluate(CLIP_JS, ".lt-scene")
            p.screenshot(path=f"{out}/{name}-25-law-by-day.png")
            day = take_bell()
            r["laws_day"] = {"before": day0, "turn": day}
            r["laws_day_breach_ok"] = law_ok(day0, "Day") and day0["at"] == "Old Shrine" and day0["wrath"] == 0 and day0["bell"] != "" \
                and day["preview"]["rev"] == day["rev"] and day["preview"]["wrath"] == 0 and any(b[0] == "Law broken" for b in day["preview"]["beats"]) \
                and any(b[0] == "Law broken" and "lt-b-breach" in b[1] for b in day["beats"]) and not any(b[0] == "Unseen" for b in day["beats"]) \
                and day["after"]["wrath"] == 2 and day["after"]["env"] and day["after"]["env"]["now"] == "Day" \
                and bool(day["after"]["law"]) and "broken this turn" in day["after"]["law"]["text"] and day["history"] == []
            p.locator(".lt-scene .lt-laws").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-26-law-broken.png")

            # by night (set by hand on the world's own track): the same deed is unseen and breaks nothing
            night0 = shrine("Shrine by Night", "Night")
            p.locator(".lt-scene").evaluate("(e) => e.scrollIntoView({ block: 'start' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-27-shrine-by-night.png")
            night = take_bell()
            r["laws_night"] = {"before": night0, "turn": night}
            r["laws_night_unseen_ok"] = law_ok(night0, "Night") and night0["at"] == "Old Shrine" and night0["wrath"] == 0 \
                and night["preview"]["rev"] == night["rev"] and any(b[0] == "Unseen" for b in night["preview"]["beats"]) \
                and any(b[0] == "Unseen" and "lt-b-unseen" in b[1] for b in night["beats"]) and not any(b[0] == "Law broken" for b in night["beats"]) \
                and night["after"]["wrath"] == 0 and night["after"]["env"] and night["after"]["env"]["now"] == "Night" \
                and bool(night["after"]["law"]) and "broken" not in night["after"]["law"]["text"] and night["history"] == []
            p.locator(".lt-scene .lt-env").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-28-unseen-by-night.png")
            # the stage shows each world's own state, read back to back in the same minute: Day in one, Night in the
            # other, so neither came from the real clock
            r["env_shown_ok"] = law_ok(day0, "Day") and law_ok(night0, "Night") and law_ok(day["after"], "Day") and law_ok(night["after"], "Night")
            # R30/R31 minds and motives on the table, in a fresh world of its own (the worlds above are left as they are),
            # the shape of the campaign's act: something to learn, a rule that teaches Mara when she reads the chart, and
            # Sefa wanting to learn it. All through the world sheet's forms (the character form for Sefa) and typed turns.
            # Mara's token shows "Knows …" once the world teaches her; a telling typed as the turn's own action previews and
            # logs a "Told" beat, and Sefa's wish ends with "Wish fulfilled"; Mara's own motive, with what she does for it,
            # acts by itself the next turn with a "Motive" beat. Synthetic names only.
            MINDS_JS = """(() => { const w = window.MYTHOS_TABLE.world, E = window.MYTHOS_WORLD, o = {};
              for (const c of w.characters) { const t = document.querySelector('.lt-scene .lt-party .lt-token[data-char="' + c.id + '"]');
                o[c.name] = t ? { mind: (t.querySelector('.lt-mind') || {}).textContent || null, want: (t.querySelector('.lt-want') || {}).textContent || null,
                  keys: [...t.querySelectorAll('.lt-mind .lt-mem-k, .lt-want .lt-mem-k')].map((k) => k.textContent) } : null; }
              return { tokens: o, minds: E.mindsOf(w).map((x) => [x.who, x.knows]), motives: E.motivesOf(w).map((x) => [x.who, x.motive, x.state]) }; })()"""

            def typed_turn(action):
                s_t = S()
                p.fill("#lt-action", action); p.click(".lt-go"); p.wait_for_selector(".lt-confirm", timeout=5000)
                prev = {"beats": p.evaluate(BEATS_JS, ".lt-proposal"), "rev": S()["rev"], "ok": p.evaluate("!!(window.MYTHOS_TABLE.proposal && window.MYTHOS_TABLE.proposal.ok)")}
                p.click(".lt-confirm"); settle(s_t["rev"]); p.wait_for_timeout(300)
                return {"preview": prev, "rev": s_t["rev"], "beats": p.evaluate(BEATS_JS, LAST), "after": p.evaluate(MINDS_JS), "history": S()["history"]}

            p.evaluate("document.querySelector('[data-act=new]').click()"); p.wait_for_selector(".lt-newworld", timeout=5000)
            nw = p.locator(".lt-newworld")
            nw.locator("[name=name]").fill("Lantern Minds")
            nw.locator("[name=cname]").fill("Mara")
            mk = nw.locator("button[type=submit]")
            mk.evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150); mk.click()
            p.wait_for_function(f"{W} && {W}.name === 'Lantern Minds' && {W}.characters.length === 1", timeout=10000); p.wait_for_timeout(300)
            p.evaluate("(() => { const f = document.querySelector('form.lt-addchar'); f.elements.name.value = 'Sefa'; f.elements.facts.value = ''; f.requestSubmit(); })()")
            p.wait_for_function(f"{W}.characters.length === 2", timeout=10000); p.wait_for_timeout(250)
            ldef("Knowledge", {"name": "The Tide's Hour", "learned": "", "text": "The causeway opens at the slack."}, f"({W}.knowledge || []).length === 1")
            ldef("Rule", {"name": "Mara's chart", "when": "fact: Mara reads the chart", "then": "Mara learns The Tide's Hour", "text": ""}, f"({W}.rules || []).length === 1")
            cid = lambda n: p.evaluate("(n) => window.MYTHOS_TABLE.world.characters.find((c) => c.name === n).id", n)
            ldef("Motive", {"who": cid("Sefa"), "aim": "wants", "what": "to learn The Tide's Hour"}, f"({W}.motives || []).length === 1")
            m0 = p.evaluate(MINDS_JS)
            learn = typed_turn("fact: Mara reads the chart")
            p.locator(".lt-scene .lt-party").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            r["minds_clipped"] = p.evaluate(CLIP_JS, ".lt-scene")
            p.screenshot(path=f"{out}/{name}-29-minds-knows.png")
            r["minds_knows"] = {"before": m0, "turn": learn}
            mara0, mara1 = (m0["tokens"].get("Mara") or {}), (learn["after"]["tokens"].get("Mara") or {})
            r["minds_knows_shown_ok"] = mara0.get("mind") is None and m0["minds"] == [["Mara", []], ["Sefa", []]] \
                and any(b[0] == "Learned" for b in learn["beats"]) and mara1.get("mind") == "Knows The Tide's Hour" and "Knows" in mara1.get("keys", []) \
                and learn["after"]["minds"] == [["Mara", ["The Tide's Hour"]], ["Sefa", []]] and learn["history"] == []
            sefa0 = learn["after"]["tokens"].get("Sefa") or {}
            r["motives_wants_shown_ok"] = sefa0.get("want") == "Wants to learn The Tide's Hour" and "Wants" in sefa0.get("keys", []) \
                and m0["motives"] == [["Sefa", "wants to learn The Tide's Hour", "open"]] and (m0["tokens"].get("Sefa") or {}).get("want") == "Wants to learn The Tide's Hour"
            # a telling, typed as the turn's own action: previewed (nothing changes until it is confirmed), then a "Told"
            # beat in the log, and Sefa's wish ends the same turn
            told = typed_turn("Mara tells Sefa about The Tide's Hour")
            p.locator(".lt-chron > li:last-child").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-30-minds-told.png")
            r["minds_told"] = told
            sefa1 = told["after"]["tokens"].get("Sefa") or {}
            r["minds_told_ok"] = told["preview"]["ok"] and told["preview"]["rev"] == told["rev"] and any(b[0] == "Told" for b in told["preview"]["beats"]) \
                and any(b[0] == "Told" and "lt-b-told" in b[1] for b in told["beats"]) and sefa1.get("mind") == "Knows The Tide's Hour" \
                and told["after"]["minds"] == [["Mara", ["The Tide's Hour"]], ["Sefa", ["The Tide's Hour"]]] and told["history"] == []
            # Mara's own motive acts by itself on the next turn, as written, and is fulfilled by what it did
            ldef("Motive", {"who": cid("Mara"), "aim": "wants", "what": "that fact: The lamps are lit", "does": "fact: The lamps are lit"}, f"({W}.motives || []).length === 2")
            m2 = p.evaluate(MINDS_JS)
            acted = typed_turn("fact: The tide comes in")
            p.locator(".lt-chron > li:last-child").evaluate("(e) => e.scrollIntoView({ block: 'center' })"); p.wait_for_timeout(150)
            p.screenshot(path=f"{out}/{name}-31-motive-acts.png")
            r["motives"] = {"defined": m2, "turn": acted}
            r["motives_beat_ok"] = any(b[0] == "Wish fulfilled" and "lt-mo-fulfilled" in b[1] for b in told["beats"]) \
                and (m2["tokens"].get("Mara") or {}).get("want") == "Wants that fact: The lamps are lit" and not (m2["tokens"].get("Sefa") or {}).get("want") \
                and any(b[0] == "Motive" for b in acted["preview"]["beats"]) and any(b[0] == "Motive" and "lt-b-motive" in b[1] for b in acted["beats"]) \
                and any(b[0] == "Wish fulfilled" and "lt-b-resolved" in b[1] for b in acted["beats"]) \
                and acted["after"]["motives"] == [["Sefa", "wants to learn The Tide's Hour", "ended"], ["Mara", "wants that fact: The lamps are lit", "ended"]] \
                and not (acted["after"]["tokens"].get("Mara") or {}).get("want") and acted["history"] == []
            geo = p.evaluate("window.__geoCalls")
            r["geolocation"] = {"page": geo, "context": len(geo_seen)}
            r["no_geolocation_ok"] = geo == 0 and not geo_seen
            playing["on"] = False
            post = snap()
            changed = sorted(k for k in set(pre) | set(post) if k not in OWN and pre.get(k) != post.get(k))
            r["outside_writes"], r["network_during_play"], r["errors"] = changed, during, errors
            checks = ["teller_offered", "no_device_model_offered", "offline_ok", "nothing_saved_before_confirm", "deterministic", "six_told_turns",
                      "brief_copied", "malformed_refused_ok", "pasted_turn_ok", "interrupted_kept", "two_tabs_ok", "damaged_save_kept",
                      "restored_after_damage", "export_recovery_ok", "pack_ok", "arrival_ok", "memory_ok", "omen_ok", "deeds_ok", "recap_ok", "genesis_ok", "genesis_told", "road_ok", "codex_ok", "meanwhile_ok",
                      "stage_ok", "hand_ok", "felt_ok", "malformed_kept_ok",
                      "ripples_blank_ok", "ripples_secret_hidden_ok", "rest_only_declared_ok", "rest_preview_ok", "rest_beat_ok", "standing_ok", "knows_ok", "ripples_still_ok",
                      "trade_blank_ok", "trade_defined_ok", "trade_offered_ok", "trade_offer_preview_ok", "promise_ok", "trade_preview_ok", "trade_paid_ok", "promise_kept_ok",
                      "laws_day_breach_ok", "laws_night_unseen_ok", "env_shown_ok",
                      "minds_knows_shown_ok", "motives_wants_shown_ok", "minds_told_ok", "motives_beat_ok", "no_geolocation_ok"]
            CLIPS = ("preview_clipped", "pack_clipped", "genesis_clipped", "sky_clipped", "play_clipped", "ripples_clipped", "trade_clipped", "laws_clipped", "minds_clipped")
            clip = [x for k in CLIPS for x in r[k]["bad"]]
            side = any(r[k].get("sideways") for k in CLIPS)
            failed = [k for k in checks if not r.get(k)] + (["clipped: " + "; ".join(clip[:6])] if clip else []) + (["sideways scroll"] if side else []) \
                + (["writes outside Mythos: " + ", ".join(changed)] if changed else []) + (["network: " + "; ".join(during[:4])] if during else []) + (["errors: " + "; ".join(errors[:3])] if errors else [])
            r["controls_checked"] = sum(r[k]["checked"] for k in CLIPS)
            r["failed"] = failed
            allok = allok and not failed
            results["sizes"][name] = r
            ctx.close()

        # an on-device model: offered only when the browser says it's ready; Stop leaves the world as it was; a malformed
        # answer is refused with its reason; a good one previews with its source and confirms
        dm = {}
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, service_workers="block")
        ctx.add_init_script(FAKE_MODEL)
        derr = []
        p = ctx.new_page(); p.on("pageerror", lambda e: derr.append(str(e)[:300]))
        p.goto(base + "pillars/mythos/#table", wait_until="load"); p.wait_for_selector(".lt")
        p.get_by_role("button", name="Open the example world", exact=True).click(); p.wait_for_timeout(600)
        dm["offered"] = p.locator("[data-teller=device]").count() == 1
        p.click("[data-teller=device]"); s1 = p.evaluate(STATE_JS)
        p.fill("#lt-action", "Mara reads the stars"); p.click(".lt-tell"); p.wait_for_selector(".lt-asking", timeout=5000)
        p.screenshot(path=f"{out}/device-1-asking.png")
        p.click("[data-act=stop]"); p.wait_for_timeout(300)
        s2 = p.evaluate(STATE_JS)
        dm["stop_kept"] = s2["rev"] == s1["rev"] and not s2["proposal"] and p.locator(".lt-asking").count() == 0
        p.evaluate("window.__setModel('malformed')"); p.click(".lt-tell"); p.wait_for_selector(".lt-proposal:not([hidden])", timeout=5000)
        dm["malformed"] = p.evaluate("[...document.querySelectorAll('.lt-proposal .lt-errs li')].map((l) => l.textContent)")
        dm["malformed_ok"] = any("JSON" in x for x in dm["malformed"]) and p.evaluate(STATE_JS)["rev"] == s1["rev"]
        p.click("[data-act=cancel]")
        p.evaluate("window.__setModel('good')"); p.click(".lt-tell"); p.wait_for_selector(".lt-confirm", timeout=5000)
        dm["by"] = p.locator(".lt-by").text_content()
        p.screenshot(path=f"{out}/device-2-proposal.png")
        p.click(".lt-confirm"); p.wait_for_function(f"window.MYTHOS_TABLE.world.rev > {s1['rev']}", timeout=10000)
        dm["confirmed"] = p.evaluate(STATE_JS)["rev"] == s1["rev"] + 1
        dm["errors"] = derr
        dm["ok"] = dm["offered"] and dm["stop_kept"] and dm["malformed_ok"] and dm["by"] == "The model on this device" and dm["confirmed"] and not derr
        results["device_model"] = dm; allok = allok and dm["ok"]
        ctx.close(); b.close()
    results["ok"] = allok
    with open(f"{out}/mythos-r3.json", "w") as f: json.dump(results, f, indent=1)
    for n, r in results["sizes"].items():
        print(f"{n}: {'PASS' if not r['failed'] else 'FAIL'}  turns={r.get('turns')}  controls checked={r['controls_checked']}  "
              f"outside writes={len(r['outside_writes'])}  network={len(r['network_during_play'])}  errors={len(r['errors'])}" + (f"  failed={r['failed']}" if r["failed"] else ""))
    print("device model:", "PASS" if results["device_model"]["ok"] else "FAIL", {k: v for k, v in results["device_model"].items() if k != "errors"})
    print("MYTHOS_R3_OK" if allok else "MYTHOS_R3_FAIL")
    return 0 if allok else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--out", default="review-mythos-r3")
    a = ap.parse_args()
    sys.exit(run(a.base if a.base.endswith("/") else a.base + "/", a.out))

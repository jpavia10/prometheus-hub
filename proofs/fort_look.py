"""Play the Fort's first hours from nothing in a real browser, look at it, and say what is too small, covered or cut off (homework FD-23).
   python3 proofs/fort_look.py URL [phone,desk]    prints a log; pictures go out as base64 between SHOT lines."""
import sys, base64, json, time
from playwright.sync_api import sync_playwright
INIT = "(() => { const d = Date.now.bind(Date); let s = 0; Date.now = () => Math.floor(d() + s); window.__skip = (ms) => { s += ms; }; })();"
AUDIT = r"""() => { const out = { small: [], covered: [], cut: [], tiny: [], off: [] }, W = innerWidth, H = innerHeight, vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 && r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
  const name = (e) => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 34) + '"';
  const dlg = document.querySelector('dialog[open]');
  for (const e of document.querySelectorAll('button, a[href], input, select, summary, canvas#mini')) { if (!vis(e) || e.disabled || dlg && !dlg.contains(e)) continue; const r = e.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (w < 44 || h < 44) out.small.push(name(e) + ` ${w}x${h}`); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x > 0 && y > 0 && x < W && y < H) { const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e)) out.covered.push(name(e) + ' by ' + name(t)); } if (r.left < -2 || r.right > W + 2) { let p = e.parentElement, sc = false; while (p) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') { sc = true; break; } p = p.parentElement; } if (!sc) out.off.push(name(e) + ` ${Math.round(r.left)}..${Math.round(r.right)}`); } }
  for (const e of document.querySelectorAll('body *')) { if (!vis(e) || dlg && !dlg.contains(e)) continue; const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue; const s = getComputedStyle(e); if ((s.overflowX === 'hidden' || s.overflowX === 'clip') && e.scrollWidth > e.clientWidth + 1) out.cut.push(name(e) + ` ${e.scrollWidth}>${e.clientWidth}`); if (parseFloat(s.fontSize) < 12) out.tiny.push(name(e) + ' ' + s.fontSize); }
  for (const k in out) out[k] = [...new Set(out[k])].slice(0, 30); return out; }"""
STATE = "() => { const F = window.__fort, R = F.C.R, g = R.goal(); return { min: +(R.t / 60).toFixed(1), goal: g && g.say, now: g && g.now, res: Object.fromEntries(Object.entries(R.res).filter(([k]) => ['logs', 'beams', 'planks', 'stone', 'food', 'iron', 'gold'].includes(k)).map(([k, v]) => [k, Math.round(v)])), folk: R.people ? R.people.L.length : R.folk, works: Object.keys(R.works).length, toast: document.querySelector('#toast').classList.contains('on') ? document.querySelector('#toast').textContent : '' }; }"
PLAY = r"""([secs, stop]) => { const F = window.__fort, C = F.C, R = C.R; const g0 = R.goal() && R.goal().id, heard = []; let i = 0; for (; i < secs * 10; i++) { window.__skip(100); R.step(.1); for (const e of R.events.splice(0)) { C.heard(e); if (e.type) heard.push(e.type); } if (i % 5 === 0) { if (R.any && !R.free) R.goals(); if (i % 50 === 0) C.count(); } if (stop === 'works' && !Object.keys(R.works).length) break; if (stop === 'goal' && (R.goal() && R.goal().id) !== g0) break; if (stop === 'said' && R.raid.said) break; if (stop === 'siege' && R.siege) break; if (stop === 'peace' && !R.siege) break; } C.count(); const n = {}; for (const h of heard) n[h] = (n[h] || 0) + 1; return { ran: +(i / 600).toFixed(2), heard: n, goal: R.goal() && R.goal().say }; }"""
def look(url, dev, b):
    opt = {"viewport": {"width": 384, "height": 832}, "has_touch": True, "is_mobile": True, "device_scale_factor": 2} if dev == "phone" else {"viewport": {"width": 1440, "height": 900}}
    cx = b.new_context(**opt, timezone_id="America/Los_Angeles", locale="en-US"); cx.add_init_script(INIT); pg = cx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200])); n = [0]
    def say(*a): print("LOOK", dev, *[x if isinstance(x, str) else json.dumps(x) for x in a], flush=True)
    def shot(name, audit=True, draw=True):
        try:
            if draw: pg.evaluate("() => { const F = window.__fort; F.draw(F.S.time + .4); F.draw(F.S.time + .4); }")
            n[0] += 1; d = base64.b64encode(pg.screenshot(type="jpeg", quality=52 if dev == "phone" else 60, timeout=60000)).decode(); f = f"{dev}-{n[0]:02d}-{name}"
            print("SHOT", f, len(d), flush=True)
            for i in range(0, len(d), 6000): print("B64", d[i:i + 6000], flush=True)
            print("ENDSHOT", f, flush=True)
            if audit: say("audit", f, pg.evaluate(AUDIT))
            say("state", f, pg.evaluate(STATE)) if draw else None
        except Exception as e: say("shot failed", name, str(e)[:300])
    def tap(sel, t=4000):
        try: (pg.tap if dev == "phone" else pg.click)(sel, timeout=t); return True
        except Exception as e: say("could not press", sel, str(e).split("\n")[0][:160], str(e)[-300:].replace("\n", " ")); return False
    def ev(js, a=None):
        try: return pg.evaluate(js, a)
        except Exception as e: say("script failed", str(e)[:300]); return None
    play = lambda s, stop="": ev(PLAY, [s, stop]); text = lambda s: ev("(s) => { const e = document.querySelector(s); return e && !e.hidden ? e.innerText.slice(0, 900) : null; }", s)
    # 1. as it really opens, with nothing helped along
    t0 = time.time(); pg.goto(url + "pillars/mythos/fort/", wait_until="commit")
    for s in (1.5, 5, 14, 30):
        pg.wait_for_timeout(max(0, int((s - (time.time() - t0)) * 1000))); shot(f"open{int(s)}s", audit=s > 20, draw=False)
    say("opened", ev("() => ({ boot: !!document.querySelector('#boot') && getComputedStyle(document.querySelector('#boot')).display, line: (document.querySelector('#bootline') || {}).textContent })"))
    # 2. played, drawn when asked
    pg.goto("about:blank"); cx2 = cx; pg.goto(url + "pillars/mythos/fort/?keep=1&hour=14", wait_until="load"); pg.wait_for_function("window.__fortReady === true", timeout=120000); pg.wait_for_timeout(500)
    shot("new"); say("words", text("#goal"), text("#stores"))
    def order(k=1):
        """press Next, and build what it offers"""
        for i in range(24):
            if not tap("#goal"): return False
            if ev("() => { const e = document.querySelector('#card .act.go'); return !!e && !e.disabled; }"): break
            say("cannot pay yet", text("#card"), pg.evaluate(STATE)["res"]); play(60)
        ok = tap("#card .act.go"); return ok
    tap("#goal"); shot("next"); say("card", text("#card"), "hint", text("#hint")); tap("#card .act.go"); shot("ordered"); r = play(20); shot("fetching")
    r = play(1200, "works"); say("lumber camp took", r); shot("camp-stands")
    ev("() => { const F = window.__fort, b = F.W.towns.joseph.find((b) => b.type === 'lumber'); F.setMode('look'); F.goTo(b.x + .5, b.y + 2, 46); F.choose({ x: b.x, y: b.y }); }"); shot("camp-card"); say("card", text("#card"))
    ev("() => window.__fort.choose(null)"); tap("#home"); shot("lord"); s = ev("() => { const F = window.__fort, h = F.C.R.hero; F.S.view(); const p = F.S.project(h.x, F.S.land.heightAt(h.x, h.y) + .12, h.y); return [p[0], p[1]]; }")
    if s:
        (pg.touchscreen.tap if dev == "phone" else pg.mouse.click)(s[0], s[1]); pg.wait_for_timeout(300); shot("lord-card"); say("lord", text("#card")); tap("#card .x", 1500)
    s = ev("() => { const F = window.__fort, V = F.S, h = (V.hits || [])[0]; if (!h) return null; const p = F.S.project(h[1], h[2] + .1, h[3]); return [p[0], p[1], V.hits.length]; }"); say("people on the screen", s)
    if s and 0 < s[0] < opt["viewport"]["width"] and 60 < s[1] < opt["viewport"]["height"] - 90:
        (pg.touchscreen.tap if dev == "phone" else pg.mouse.click)(s[0], s[1]); pg.wait_for_timeout(300); shot("person"); say("person", text("#card")); tap("#card .x", 1500)
    for i in range(3): order(); say("home", i + 1, play(1500, "works"))
    shot("homes"); say("goal", play(5))
    tap("#goal"); shot("fields-hint"); say("hint", text("#hint"), text("#toast"))
    FIELD = "([t, n]) => { const F = window.__fort, c = F.S.cam, cx = Math.floor(c.x), cy = Math.floor(c.y); let k = 0; for (let r = 3; r < 40 && k < n; r++) for (let j = 0; j < 2 && k < n; j++) for (let i = 0; i < 4 && k < n; i++) { if (F.placeAt(t, cx - 6 + i, cy + r + j)) k++; } return k; }"
    say("fields laid", ev(FIELD, ["farm", 8]), text("#toast")); shot("fields-laid"); say("fields", play(1500, "goal")); shot("fields")
    tap("#goal"); shot("quarry-hint"); say("quarry laid", ev(FIELD, ["quarry", 8]), text("#toast")); say("quarry", play(1500, "goal"))
    order(); shot("barracks-ordered"); say("barracks", play(1800, "goal")); tap("#goal"); shot("barracks-card"); say("card", text("#card"))
    for i in range(4): tap("#card .train .act.go", 2500)
    say("trained", play(600, "goal"), text("#toast")); shot("soldiers"); tap("#card .x", 1200)
    order(); say("market", play(1800, "goal")); shot("market")
    tap("#goal"); shot("wall-hint"); say("hint", text("#hint"), pg.evaluate(STATE))
    WALL = "(n) => { const F = window.__fort, c = F.S.cam, x0 = Math.floor(c.x) - 5, y0 = Math.floor(c.y) + 6; let k = 0; for (let i = 0; i < 60 && k < n; i++) if (F.placeAt('wall', x0 + i, y0)) k++; return k; }"
    say("walls", ev(WALL, 30), text("#toast"), pg.evaluate(STATE)); say("wall built", play(2400, "goal")); shot("wall")
    # the first raid, whenever it comes
    say("until the raid is seen", play(5400, "said"), pg.evaluate(STATE)); shot("raid-seen"); say("until it is here", play(600, "siege")); play(20); shot("raid"); say("raid over", play(900, "peace")); shot("raid-over"); say("after", pg.evaluate(STATE), text("#toast"))
    # the sheets and bars
    ev("() => { window.__fort.setMode('look'); window.__fort.choose(null); }")
    for sel, name in (("#stores", "stores"), ("#saved", "saved"), ("#when", "when"), ("#towns", "towns"), ("#sound", "sound")):
        if name == "sound": tap("#more", 1500); shot("tools")
        if tap(sel, 2500): pg.wait_for_timeout(300); shot("sheet-" + name); say("sheet", name, (text("#sheet") or "")[:700]); tap("#sheet-x", 1500)
    # the build menu (FD-23): its groups, what is looked for, and the card of something big, with nothing in the stores to pay for it
    tap("#dock [data-m=build]")
    for t in ("tavern", "smithy", "wall"): ev("(t) => window.__fort.pick(t)", t); shot("menu-" + t)
    tap("#find"); pg.fill("#seek", "sword"); shot("menu-found"); pg.fill("#seek", "tavrn"); shot("menu-nearest"); pg.press("#seek", "Escape")
    ev("() => { const r = window.__fort.C.R.res; window.__kept = { wood: r.wood, stone: r.stone }; r.wood = 200; r.stone = 60; window.__fort.pick('barracks'); }"); tap("#place"); shot("menu-cannot-pay"); say("cannot pay", text("#card")); tap("#card .x")
    ev("() => { const r = window.__fort.C.R.res; Object.assign(r, window.__kept); window.__fort.pick('house'); }"); tap("#place"); tap("#card .shapes [data-k=L]"); shot("menu-bigger"); say("bigger", text("#card")); tap("#card .x"); tap("#dock [data-m=look]")
    tap("#more", 1500); tap("#dock [data-m=build]"); shot("build-menu"); say("cats", text("#cats"), "pieces", text("#pieces")); tap("#dock [data-m=army]"); shot("army"); say("army", text("#army")); tap("#dock [data-m=remove]"); shot("remove"); tap("#dock [data-m=look]")
    ev("() => { const F = window.__fort; F.hold(22); const b = F.W.towns.joseph.find((b) => b.type === 'market') || F.W.towns.joseph[0]; F.goTo(b.x, b.y, 40); }"); shot("night")
    ev("() => { const F = window.__fort, b = F.W.towns.joseph.find((b) => ['cottage', 'house', 'townhouse'].includes(b.type)); F.hold(14); F.choose({ x: b.x, y: b.y }); }"); shot("home-card"); say("home", text("#card"))
    say("errors", errs); cx.close()
if __name__ == "__main__":
    url = sys.argv[1]; devs = (sys.argv[2] if len(sys.argv) > 2 else "phone,desk").split(",")
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for d in devs:
            try: look(url, d, b)
            except Exception as e: print("LOOK", d, "stopped:", str(e)[:600], flush=True)
        b.close()

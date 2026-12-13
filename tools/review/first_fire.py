"""Capture the entrance at its real page URL, without the legacy deck's ?now redirect."""
import datetime
import os
from zoneinfo import ZoneInfo


def capture(ctx, dev, port, a, shots):
    pg = ctx.new_page()
    pg.set_default_timeout(12000)
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
    pg.on("response", lambda r: errors.append(f"{r.status} {r.url[:150]}")
          if r.status >= 400 and "/city-atlas/" in r.url else None)
    # A fixed Date preserves real performance.now, timers and animation frames.
    clock = datetime.datetime.fromisoformat(a.now)
    pg.clock.set_fixed_time(clock.replace(tzinfo=ZoneInfo("America/Los_Angeles")))
    root = f"http://127.0.0.1:{port}/index.html"
    live = os.path.isfile(os.path.join(a.site, "city-atlas/first-fire/arrival.js"))
    seen = 'prometheus.atlas.firstFire.v1'

    def shot(key, title):
        file = f"first-fire-{key}-{dev}.png"
        pg.screenshot(path=os.path.join(a.out, file))
        shots.append(dict(route="first-fire-"+key, title=title, path="index.html",
                          device=dev, file=file, ready=not errors, errors=errors.copy()))

    def expect(expr, reason):
        if not pg.evaluate(expr):
            raise AssertionError(reason)

    def city():
        pg.wait_for_selector("#atlas-shell:not([inert]) [data-district]", state="attached")
        pg.wait_for_selector("#first-fire", state="detached")
        expect("document.querySelectorAll('[data-district]').length===9", "City controls missing")

    def replay():
        pg.keyboard.press("d")
        pg.get_by_role("button", name="Replay The First Fire").click()

    try:
        pg.goto(root)
        if live:
            pg.wait_for_selector("#first-fire[data-phase=playing]")
        pg.wait_for_timeout(4030)
        shot("seal", "The First Fire · Bronze and laurel")
        pg.wait_for_timeout(2740)
        shot("doors", "The First Fire · Crossing the threshold")
        if live:
            city()
            if dev == "phone":
                expect("""() => {
                    const rect = id => document.getElementById(id).getBoundingClientRect();
                    return rect('hint').bottom < rect('legacy-link').top &&
                           rect('back').bottom < innerHeight * .056 &&
                           rect('catalog').bottom < innerHeight * .056;
                }""", "A control overlaps the arrival hint or painted wordmark")
            expect("document.activeElement.id==='world'", "Focus lost after settlement")
            expect("localStorage.getItem('"+seen+"')==='1'", "Completion not recorded")
        else:
            pg.wait_for_timeout(4100)
        shot("city", "The First Fire · Arrival")
        if live:
            pg.reload()
            city()
            replay()
            pg.wait_for_selector("#first-fire[data-phase=playing]")
            pg.keyboard.press("Escape")
            city()
            replay()
            pg.locator("#first-fire .ff-leave").click()
            city()
            pg.emulate_media(reduced_motion="reduce")
            pg.evaluate("localStorage.removeItem('"+seen+"')")
            pg.reload()
            city()
            expect("localStorage.getItem('"+seen+"')===null", "Reduced mode played automatically")
            replay()
            pg.wait_for_selector("#first-fire[data-phase=still]")
            expect("document.querySelector('.ff-audio').hidden", "Sound in static mode")
            pg.locator("#first-fire .ff-leave").click()
            city()
            pg.keyboard.press("d")
            pg.locator("#rows button").filter(has_text="Sanctum").first.click()
            pg.wait_for_selector("#rail:not([hidden]) [data-pick]")
            pg.keyboard.press("Escape")
            pg.wait_for_selector("#atlas-shell [data-district]", state="attached")
            city()
            print("First Fire passed", dev, "arrival, repeat, replay, Escape, click, reduced, Sanctum")
    except Exception as exc:
        errors.append(str(exc)[:380])
    finally:
        if errors:
            print("First Fire issues", dev, errors)
            try:
                shot("issue", "The First Fire · Inspect")
            except Exception:
                shots.append(dict(route="first-fire-issue", title="Inspect", path="index.html",
                                  device=dev, file=None, ready=False, errors=errors))
        pg.close()

"""Capture only the commissioned atlas plates on astra/plates-<district numbers> branches."""
import json
import os


def capture(ctx, dev, port, a, shots, selection):
    with open(os.path.join(a.site, "city-atlas/atlas.json")) as f:
        atlas = json.load(f)
    root = f"http://127.0.0.1:{port}/index.html?arrival=skip"
    for number in selection:
        d = atlas["districts"][int(number) - 1]
        pg = ctx.new_page()
        pg.set_default_timeout(12000)
        pg.emulate_media(reduced_motion="reduce")
        errors = []
        pg.on("pageerror", lambda exc: errors.append(str(exc)[:180]))
        pg.on("response", lambda r: errors.append(f"{r.status} {r.url[:160]}")
              if r.status >= 400 and "/city-atlas/" in r.url else None)
        try:
            pg.goto(root)
            pg.wait_for_selector("#atlas-shell:not([inert]) [data-district]", state="attached")
            pg.keyboard.press("d")
            pg.locator("#rows .section").nth(int(number) - 1).click()
            pg.wait_for_selector("#rail:not([hidden]) [data-pick]")
            for key in [d["id"], *d["pillars"]]:
                pillar = atlas["pillars"].get(key)
                if pillar:
                    pg.locator(f'#rail [data-pick="{key}"]').click()
                    pg.wait_for_selector(f'[data-entry="{key}"]', state="attached")
                plate = pillar["exterior"] if pillar else d
                pg.wait_for_function("""file => {
                  const el = document.querySelector('#plates .plane');
                  return el && el.src.endsWith(file) && el.complete && el.naturalWidth &&
                    !document.querySelector('#world.depart');
                }""", arg=plate["image"])
                pg.evaluate("document.querySelector('#plates .plane').decode()")
                pg.wait_for_timeout(250)
                file = f"atlas-{key}-{dev}.png"
                size = pg.eval_on_selector("#plates .plane", "im => [im.naturalWidth, im.naturalHeight]")
                title = (pillar or d)["name"]
                pg.screenshot(path=os.path.join(a.out, file))
                shots.append(dict(route="atlas-"+key, title=title, path="index.html?arrival=skip",
                                  device=dev, file=file, ready=not errors, errors=errors.copy(),
                                  nativeSize=size))
                print("Atlas plate", dev, key, size, flush=True)
                if pillar:
                    pg.keyboard.press("Escape")
                    pg.wait_for_selector("#rail:not([hidden]) [data-pick]")
        except Exception as exc:
            errors.append(str(exc)[:300])
            print("Atlas plate issue", dev, d["id"], errors, flush=True)
            shots.append(dict(route="atlas-"+d["id"]+"-issue", title=d["name"], device=dev,
                              path="index.html", file=None, ready=False, errors=errors.copy()))
        finally:
            pg.close()

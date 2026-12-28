"""Exercise Fort's in-game detail controls in an isolated Chromium profile.

Serve the repository root and run with its base URL, e.g.
python tools/fort/check_inspection.py http://127.0.0.1:8377/ --inventory /tmp/inspection.csv
The clock is manual. This verifies wiring and decoding, separate from the touch playthrough.
"""
import argparse
import csv
from playwright.sync_api import sync_playwright

CHECK = r"""async () => {
  const F = window.__fort, C = F.C, R = C.R, D = await import("./js/detailpanel.js");
  const manifest = await D.loadDetailManifest();
  const {U} = await import("./js/realm.js"), {GROUPS} = await import("./js/menu.js");
  const q = selector => document.querySelector(selector);
  const state = () => JSON.stringify([F.W.towns.joseph, R.works, R.res, R.men.map(m=>m.id), C.picked()]);
  const rows = [], seen = new Set();
  const enter = async (key, group, level, path, route, selector="#plate-view img") => {
    const img = q(selector);
    if (!img || img.getAttribute("src") !== path || seen.has(path)) throw Error(key+" / "+path+" / "+img?.src);
    img.loading = "eager";
    await img.decode();
    if (img.naturalWidth !== 640 || img.naturalHeight !== 480) throw Error(path);
    rows.push([group, key, level, path, route, "640x480"]);
    seen.add(path);
  };
  const click = async selector => {
    const element = q(selector);
    if (!element || element.disabled) throw Error("Missing or disabled "+selector);
    element.click();
    await Promise.resolve();
    await Promise.resolve();
  };
  const close = () => click("#plate-view .plate-close");
  const before = state();
  await click('#dock [data-m="build"]');
  for (const type of GROUPS.flatMap(g=>g.list)) {
    F.pick(type);
    await click("#inspect-piece");
    await click("#card .dp-art-wrap");
    const art = manifest.items[type].levelArt;
    for (const [level, item] of Object.entries(art)) {
      if (Object.keys(art).length>1) await click('[data-level="'+level+'"]');
      await enter(type, "piece", level, item.artPath, "Build > Details > illustration > artwork level");
    }
    await close();
    await click("#card .x");
  }
  await click('#dock [data-m="look"]');
  await click('#stores [data-r="wood"]');
  await click('#store-pop .act.go');
  await click("#all-goods");
  for (const g of manifest.goods) {
    await click('[data-entry="'+g.id+'"]');
    await enter(g.id, "good", "", g.artPath, "Your stores > All goods");
    await click("#plate-view .plate-links button");
  }
  await close();
  for (const [index,key] of [[1,"haul_cart"],[2,"trade_ship"]]) {
    await click("#sheet .plate-links button:nth-child("+(index+1)+")");
    await enter(key, "transport", "", D.entityArtUrlFor(key), "Your stores > "+(index===1?"Hauling":"Ships"));
    await close();
  }
  await click("#sheet-x");
  if (before!==state()) throw Error("Inspection changed the town or selection");
  await click('#dock [data-m="army"]');
  const army = state();
  await click("#unit-list");
  for (const u of Object.keys(U)) {
    const key = D.unitEntityId(u);
    await click('[data-entry="'+u+'"]');
    await enter(key, "unit", "", D.entityArtUrlFor(key), "Army > Unit guide > "+U[u].name);
    await click("#plate-view .plate-links button");
  }
  await click("#militia-art");
  await enter("unit_militia", "reference only", "", D.entityArtUrlFor("unit_militia"), "Unit guide > Militia illustration (no trainable unit)");
  await close();
  if (army!==state()) throw Error("Army inspection changed the town or selection");
  // These require world events, crops or specific residents. Exercise the real renderer
  // with fixtures, keeping fixture coverage distinct from the game-control checks above.
  const fixtures = ["construction_site","wood_grove","trade_caravan","raider_camp",
    ...["wheat","rye","barley","oats","beans","greens","hemp","flax","rest"].map(D.cropEntityId),
    ...[{age:8},{trade:"farmer"},{trade:"builder"},{trade:"worker"}].map(p=>D.villagerEntityId(p))];
  for (const id of fixtures) {
    const card = D.detailArtNode(C.el,{entity:id,label:id,manifest});
    card.id = "fixture";
    document.body.append(card);
    await enter(id,"world", "",D.entityArtUrlFor(id),"World detail renderer (fixture)", "#fixture img");
    card.remove();
  }
  if (seen.size!==512) throw Error("Count "+seen.size);
  return rows;
}"""


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("base")
    cli.add_argument("--inventory")
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width":384,"height":832}, has_touch=True, is_mobile=True,
                                service_workers="block")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(args.base.rstrip("/")+"/pillars/mythos/fort/?keep=1&crew=1&hour=14", timeout=120000)
        page.wait_for_function("window.__fortReady===true", timeout=150000)
        rows = page.evaluate(CHECK)
        browser.close()
    if errors:
        raise RuntimeError(errors[:5])
    if args.inventory:
        with open(args.inventory, "w", newline="", encoding="utf-8") as output:
            writer = csv.writer(output, lineterminator="\n")
            writer.writerow(["kind","id","art_level","path","verified_by","decoded"])
            writer.writerows(rows)
    print(f"{len(rows)} illustrations decoded. {sum(r[0]!='world' for r in rows)} through controls, "
          f"{sum(r[0]=='world' for r in rows)} with world fixtures.")


if __name__ == "__main__":
    main()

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
  const rows = [], seen = new Set(), notice = q('#toast');
  const enter = async (key, group, level, path, route, selector="#plate-view img") => {
    if (!notice || notice!==q('#toast')) throw Error('Lost the town notice while inspecting '+key);
    const img = q(selector);
    if (!img || img.src !== new URL(path,location.href).href || seen.has(path)) throw Error(key+" / "+path+" / "+img?.src);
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
  const close = async () => {
    await click("#plate-view .plate-close");
    if(!notice.isConnected || q("#plate-view").open) throw Error("Closing details removed the town notice or left the dialog open");
  };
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
  // Use the actual world cards. Only the state that brings the subject into
  // existence is staged. Opening the picture itself goes through the game.
  F.setMode("look");
  const world = async (id, route) => {
    const control = '#card:not([hidden]) .dp-art-wrap[data-art-entity="'+id+'"]';
    const prior = state();
    await click(control);
    const path = D.entityArtUrlFor(id);
    const img = q("#plate-view img");
    if (!img || new URL(img.src).pathname !== new URL(path,location.href).pathname)
      throw Error("Wrong world illustration for "+id+" at "+route);
    await enter(id,"world","",path,route+" > illustration (staged world state)");
    await close();
    if (prior!==state()) throw Error("World inspection changed the town or selection for "+id);
    F.choose(null);
  };
  const make = (type,id,x,y) => ({type,id,x,y,owner:"joseph",level:1,rotation:0,
    placed_by:"joseph",placed_at:new Date().toISOString()});
  R.free = R.instant = true;
  const farm = make("farm","inspection-farm",2491,2495);
  F.lay([farm,make("house","inspection-home",2498,2502)]);
  R.census();
  const field = R.fields.at(farm.x,farm.y);
  for (const crop of ["wheat","rye","barley","oats","beans","greens","hemp","flax","rest"]) {
    R.fields.choose(field,crop,true);
    F.choose({x:farm.x,y:farm.y});
    await world(D.cropEntityId(crop),"Look > field > "+crop);
  }
  const V=R.people;
  const resident=V.L.find(v=>V.age(v)>=18 && !v.m);
  for(const [role, w] of [["worker",null],["builder","crew"],["farmer",farm.id],["child",null]]) {
    resident.w=w;
    if(role==="child")resident.b+=V.age(resident)-8;
    C.folk.show(resident,false);
    await world("villager_"+role,"Look > resident > "+role);
  }
  const grove = F.S.land.grove.list[0];
  F.wood(grove.x,grove.y);
  await world("wood_grove","Look > wood");
  R.instant = R.free = false;
  const site=make("wall","inspection-wall",2501,2506);
  F.lay([site,make("wall","inspection-wall-2",2502,2506)]);
  F.choose({x:site.x,y:site.y});
  await world("construction_site","Look > unfinished wall stretch");
  R.peace=false;
  R.raid.n=3;
  R.lair.until=0;
  R.siege=null;
  R.lair.add({gold:90});
  R.lair.second();
  C.onLair(R.lair);
  await world("raider_camp","Look > raiders’ camp");
  const town=C.J.towns[0];
  C.J.runs[town.owner].at=Date.now()+45000;
  C.trail(town.owner);
  await world("trade_caravan","Towns > incoming tribute");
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
    print(f"{len(rows)} illustrations decoded. {sum(r[0]!='world' for r in rows)} through menus, "
          f"{sum(r[0]=='world' for r in rows)} through staged world cards.")


if __name__ == "__main__":
    main()

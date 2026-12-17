#!/usr/bin/env python3
"""Promote a reserved destination (a placeholder) to a live pillar in one reconciled change (V4.2, Calliope first).

  python3 tools/registry/promote.py SPEC.json

SPEC: { "id", "name", "shortName", "what", "hue", "icon", "iconPath", "dataOwner", "place": [x, y], "placeNote",
        "finder": { "sub", "k" }, "room": [ ["#fragment", "line"], ... ] (one per room object, in order), "firstAction",
        "firstWorkflow" }

It moves the entry from docs/pillars/proposed.json into pillars.json (and its capability), adds the deck entry, the reach
manifest, the kit finder entry, icon and living painting, the town place, the atlas route (placeholder route removed),
the room objects' actions and the worker's app files. Every JSON file keeps its own format. It never writes the app
itself (index.html, app.js, pillar.json): build and test those first. Run validate.mjs, records_map.py and the unit
proofs after it; the count proofs (city-atlas, city-finder) name the new numbers.
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = lambda rel: os.path.join(ROOT, rel)


def jload(rel):
    s = open(P(rel), encoding="utf-8").read()
    d = json.loads(s)
    indent = 2 if json.dumps(d, indent=2, ensure_ascii=False) + "\n" == s else 1 if json.dumps(d, indent=1, ensure_ascii=False) + "\n" == s else None
    if indent is None:
        raise SystemExit(f"{rel}: unknown JSON layout, edit by hand")
    return d, indent


def jsave(rel, d, indent):
    open(P(rel), "w", encoding="utf-8").write(json.dumps(d, indent=indent, ensure_ascii=False) + "\n")


def sub(rel, old, new):
    s = open(P(rel), encoding="utf-8").read()
    if old not in s:
        raise SystemExit(f"{rel}: anchor not found: {old[:70]}")
    open(P(rel), "w", encoding="utf-8").write(s.replace(old, new, 1))


def main(spec_path):
    sp = json.load(open(spec_path, encoding="utf-8"))
    pid = sp["id"]
    today = sp.get("date", "2026-12-17")
    # proposal -> registry
    prop, pi = jload("docs/pillars/proposed.json")
    pc = next((x for x in prop["pillars"] if x["id"] == pid), None)
    if not pc:
        raise SystemExit(f"{pid} is not a proposal")
    prop["pillars"] = [x for x in prop["pillars"] if x["id"] != pid]
    prop.setdefault("promoted", []).append({"id": pid, "date": today, "by": "claude", "authority": "Owner V4.2 commission (FX-20261216-CLAUDE-JOURNEYS)",
                                            "to": "pillars.json + deck/pillars.js", "firstWorkflow": sp["firstWorkflow"]})
    jsave("docs/pillars/proposed.json", prop, pi)
    reg, ri = jload("pillars.json")
    if any(x["id"] == pid for x in reg["pillars"]):
        raise SystemExit(f"{pid} is already in pillars.json")
    entry = {k: pc[k] for k in ["id", "repo", "home", "route", "category", "look", "hostingType", "dataOwner", "manifestPath", "protectionLevel", "dependencies"] if k in pc}
    entry.update({"name": sp["name"], "shortName": sp["shortName"], "what": sp["what"], "live": f"https://jpavia10.github.io/prometheus-hub/pillars/{pid}/",
                  "state": "live", "searchEnabled": False, "eventPublishingEnabled": False, "private": True,
                  "visualIdentity": {"hue": sp["hue"], "icon": sp["icon"], "look": "prometheus"}, "signatureComponent": f"pillars/{pid}/stage.js",
                  "dataOwner": sp.get("dataOwner", pid)})
    if sp.get("dependencies") is not None:
        entry["dependencies"] = sp["dependencies"]
    ids = [x["id"] for x in reg["pillars"]]
    reg["pillars"].insert(ids.index("fleet"), entry)
    caps = reg["capabilities"]
    caps.insert(len(caps), {"id": pid, "name": sp["name"], "kind": "capability", "route": f"pillars/{pid}/", "state": "live", "dataOwner": sp.get("capabilityOwner", pid)})
    n_local = sum(1 for x in reg["pillars"] if x.get("state") == "live" and x.get("hostingType") == "local")
    reg["about"] = re.sub(r"hub desk \+ \d+ active local pillars", f"hub desk + {n_local} active local pillars", reg["about"])
    jsave("pillars.json", reg, ri)
    # deck, icons, reach, kit
    sub("deck/pillars.js", '  P("quartermaster",', f'  P("{pid}", "{sp["name"]}", "{sp["shortName"]}", "{sp["what"]}", "pillars/{pid}/", {sp["hue"]}, "{sp["icon"]}"),\n  P("quartermaster",')
    s = open(P("deck/core/ui.js"), encoding="utf-8").read()
    if f' {sp["icon"]}: "' not in s:
        m = re.search(r'columns: "[^"]*",', s)
        s = s.replace(m.group(0), m.group(0) + f' {sp["icon"]}: "{sp["iconPath"]}",', 1)
        open(P("deck/core/ui.js"), "w", encoding="utf-8").write(s)
    sub("kit/kit.js", "var ICON = { ", f'var ICON = {{ {pid}: "{sp["iconPath"]}", ')
    s = open(P("kit/kit.js"), encoding="utf-8").read()
    s = re.sub(r"(quartermaster: 1(?:, [a-z]+: 1)*) \};", lambda m: m.group(1) + f", {pid}: 1 }};", s, count=1)
    open(P("kit/kit.js"), "w", encoding="utf-8").write(s)
    sub("kit/kit.js", '    { name: "Quartermaster · Supply & Runs",', f'    {{ name: "{sp["name"]}", sub: "{sp["finder"]["sub"]}", href: "../{pid}/", k: "{sp["finder"]["k"]}" }},\n    {{ name: "Quartermaster · Supply & Runs",')
    s = open(P("deck/core/reach.js"), encoding="utf-8").read()
    m = re.search(r"export const MANIFESTS = \[(.*?)\];", s, re.S)
    body = m.group(1).rstrip()
    s = s.replace(m.group(0), "export const MANIFESTS = [" + body + ("" if body.endswith(",") else ",") + f' "pillars/{pid}/pillar.json",\n];', 1)
    open(P("deck/core/reach.js"), "w", encoding="utf-8").write(s)
    # town place
    pl, pli = jload("art/realm/places.json")
    pl["places"][pid] = sp["place"]
    pl["about"] = pl["about"].rstrip() + f" {sp['shortName']} ({sp['placeNote']}) added {today}."
    jsave("art/realm/places.json", pl, pli)
    # atlas
    at, ai = jload("city-atlas/atlas.json")
    c = at["pillars"][pid]
    c["route"] = f"pillars/{pid}/"
    c["routeSource"] = "V4.2 promotion (FX-20261216-CLAUDE-JOURNEYS)"
    c.pop("placeholderRoute", None)
    if sp.get("firstAction"):
        c["interior"]["firstAction"] = sp["firstAction"]
    jsave("city-atlas/atlas.json", at, ai)
    # room actions
    s = open(P("city-atlas/interiors/registry.mjs"), encoding="utf-8").read()
    line = next(l for l in s.split("\n") if l.strip().startswith(pid + ":"))
    m = re.search(r'"objects":(\[\[.*?\]\]),"entry"', line)
    objs = json.loads(m.group(1))
    if len(objs) != len(sp["room"]):
        raise SystemExit(f"{pid}: the room has {len(objs)} objects, the spec gives {len(sp['room'])}")
    new = [[o[0], o[1], o[2], r[1], r[0]] for o, r in zip(objs, sp["room"])]
    line2 = line.replace(m.group(1), json.dumps(new, ensure_ascii=False, separators=(",", ":")), 1)
    s = s.replace(line, line2, 1)
    open(P("city-atlas/interiors/registry.mjs"), "w", encoding="utf-8").write(s)
    # worker
    files = sorted(f for f in os.listdir(P(f"pillars/{pid}")) if f.endswith((".js", ".css")))
    extra = "".join(f', "./pillars/{pid}/{f}"' for f in files) + f', "./art/worlds/world_{pid}.webp", "./art/worlds/world_{pid}_depth.webp", "./art/worlds/world_{pid}_lights.webp"'
    sub("sw.js", f'"./pillars/{pid}/pillar.json",', f'"./pillars/{pid}/pillar.json"{extra},')
    # homework list: every live pillar has one, or the Forge reads "N-1 of N queues" and FORGE-1 fails on the live site
    # (17 Dec 2026). Under DESIGN-FIRST it starts empty; then run tools/kit/render.py for its QUEUE pages and keep only the new
    # pillar's files: render also rewrites sibling repos (midas-ledger is protected) and pages that drifted before.
    qp = P(f"pillars/{pid}/docs/agents/queues.json")
    if not os.path.exists(qp):
        os.makedirs(os.path.dirname(qp), exist_ok=True)
        open(qp, "w", encoding="utf-8").write(json.dumps({"about": "Homework for this pillar, one list per AI (Claude writes it; tools/kit/render.py turns it into docs/agents/QUEUE_{ai}.md). Promoted under DESIGN-FIRST: no homework floors, so the list starts empty and gets a task only when one serves the pillar.", "updated": __import__("datetime").date.today().isoformat(), "pillar": pid, "agents": []}, indent=2, ensure_ascii=False) + "\n")
    print(f"promoted {pid}: {n_local} local pillars; files cached: {', '.join(files)}; queue file pillars/{pid}/docs/agents/queues.json (run tools/kit/render.py)")


if __name__ == "__main__":
    main(sys.argv[1])

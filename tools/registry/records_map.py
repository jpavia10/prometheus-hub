"""Writes the record map at the bottom of kit/records.js from the registry and every local pillar's manifest (Claude, 10 Dec 2026).

    python3 tools/registry/records_map.py           rewrite the generated block
    python3 tools/registry/records_map.py --check   fail when the block is out of date (CI)

The map carries only what a resolver needs: each collection's storage key, title and status rule, its storage kind and its
visibility. Visibility comes from the registry's protectionLevel (private_local, journal_only and ram_crypto_only pillars are
"private"); a collection may set its own (Apollo's day logs and meals are health records, so private). Contract:
docs/architecture/RECORDS.md."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TARGET = os.path.join(ROOT, "kit", "records.js")
BEGIN = "/* BEGIN GENERATED MAP: tools/registry/records_map.py from pillars.json and pillars/<id>/pillar.json. Do not edit by hand. */"
END = "/* END GENERATED MAP */"
PRIVATE = {"private_local", "journal_only", "ram_crypto_only"}
KEEP = ("key", "title", "titleAlt", "status", "statusDefault", "storage", "mirror", "seed", "idPrefix", "visibility", "kind")


def build():
    reg = json.load(open(os.path.join(ROOT, "pillars.json"), encoding="utf-8"))
    out = {}
    for p in reg["pillars"]:
        mp = p.get("manifestPath")
        if not mp or p.get("state") != "live":
            continue
        man = json.load(open(os.path.join(ROOT, mp), encoding="utf-8"))
        cols = {}
        for r in man.get("records", []):
            c = r.get("collection")
            if not c:
                raise SystemExit(f"{mp}: a record has no collection name")
            if c in cols:
                raise SystemExit(f"{mp}: collection '{c}' is declared twice")
            cols[c] = {k: r[k] for k in KEEP if k in r}
        if cols:
            out[man["id"]] = {"route": man["route"], "visibility": "private" if p.get("protectionLevel") in PRIVATE else "standard", "collections": cols}
    return {"v": 1, "pillars": out}


def block():
    data = json.dumps(build(), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return BEGIN + "\n(function (G) { G.PK_RECORDS = " + data + "; })(typeof globalThis !== \"undefined\" ? globalThis : window);\n" + END


def main():
    src = open(TARGET, encoding="utf-8").read()
    i, j = src.find(BEGIN), src.find(END)
    if i < 0 or j < 0:
        raise SystemExit("kit/records.js: generated-map markers missing")
    new = src[:i] + block() + src[j + len(END):]
    if "--check" in sys.argv:
        if new != src:
            print("kit/records.js: record map is out of date; run python3 tools/registry/records_map.py")
            sys.exit(1)
        n = sum(len(p["collections"]) for p in build()["pillars"].values())
        print(f"records map: up to date ({len(build()['pillars'])} pillars, {n} collections)")
        return
    open(TARGET, "w", encoding="utf-8").write(new)
    print("kit/records.js: record map written")


if __name__ == "__main__":
    main()

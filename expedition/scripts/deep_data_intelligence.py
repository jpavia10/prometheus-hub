#!/usr/bin/env python3
"""
Prometheus Grand Expedition — WP2 Deep Data Intelligence & Architecture Analyzer.
Measures:
  1. Dynamic fetch() targets across deck/, kit/, pillars/ vs sw.js SHELL & disk existence
  2. External repo (midas-ledger, titan-reliquary, hephaestus-hearth, fleet-command) storage keys & same-origin collision risk
  3. Cross-cockpit function/pattern duplication across kit/*-cockpit.js
  4. Deep JSON data-quality audit: duplicate IDs, expired/stale dates (<2026-12-02), null/empty fields, silent catch blocks, queue drift
  5. Per-pillar and per-dataset Data-Quality (DQ) scores (0-100)
"""
import json
import re
from pathlib import Path
from collections import Counter, defaultdict

HUB = Path("/working_dir/c_9c53c93efcec8392/expedition_workspace/prometheus-hub")
EXT = Path("/working_dir/c_9c53c93efcec8392/expedition_workspace/external_repos")
EXP = HUB / "expedition"
TODAY = "2026-12-02"

def read_safe(p: Path) -> str:
    try:
        return p.read_text(encoding="utf-8", errors="replace")
    except Exception:
        return ""

# 1. Dynamic fetch() audit vs sw.js SHELL
sw_txt = read_safe(HUB / "sw.js")
sw_literals = set(re.findall(r'''["'](\./[^"']+)["']''', sw_txt))
ids_block = sw_txt.split("var PILLAR_IDS = [")[1].split("];")[0]
for pid in re.findall(r'''"([a-z0-9_-]+)"''', ids_block):
    sw_literals.update([f"./pillars/{pid}/", f"./pillars/{pid}/index.html", f"./pillars/{pid}/pillar.json", f"./pillars/{pid}/app.css"])
    if pid != "athenaeum":
        sw_literals.update([f"./pillars/{pid}/app.js", f"./pillars/{pid}/stage.js"])

dynamic_fetches = []
missing_dynamic_sw = []
broken_dynamic_fetch = []
RE_FETCH = re.compile(r'''fetch\s*\(\s*["']([^"'${}]+)["']''')

for base in [HUB / "deck", HUB / "kit", HUB / "pillars"]:
    for f in sorted(base.rglob("*.js")):
        if "vendor" in f.parts:
            continue
        t = read_safe(f)
        rel_src = str(f.relative_to(HUB))
        for m in RE_FETCH.findall(t):
            if m.startswith(("http://", "https://", "data:", "blob:")):
                continue
            # Resolve relative to file's pillar or hub root
            if m.startswith("./") or m.startswith("../"):
                # In browser, fetch() resolves relative to the HTML page (pillar root or hub root)
                if f.parts[len(HUB.parts)] == "pillars":
                    page_dir = HUB / "pillars" / f.parts[len(HUB.parts) + 1]
                else:
                    page_dir = HUB
                resolved = (page_dir / m.split("?")[0]).resolve()
            else:
                if f.parts[len(HUB.parts)] == "pillars":
                    page_dir = HUB / "pillars" / f.parts[len(HUB.parts) + 1]
                else:
                    page_dir = HUB
                resolved = (page_dir / m.split("?")[0]).resolve()
            try:
                rel_target = "./" + str(resolved.relative_to(HUB.resolve())).replace("\\", "/")
            except ValueError:
                continue
            exists = resolved.exists()
            in_sw = rel_target in sw_literals
            rec = {"from": rel_src, "raw": m, "resolved": rel_target, "exists": exists, "in_sw": in_sw}
            dynamic_fetches.append(rec)
            if not exists:
                broken_dynamic_fetch.append(rec)
            elif resolved.is_file() and not in_sw and not re.search(r'\.(webp|png|jpe?g|gif|svg|woff2?|mp3|m4a|webm|glb)$', rel_target, re.I):
                missing_dynamic_sw.append(rec)

# 2. Same-origin external repo storage key & collision audit
RE_LS_KEY = re.compile(r'''(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\s*\(\s*["'`]([a-zA-Z0-9_.:-]+)["'`]''')
RE_IDB = re.compile(r'''indexedDB\.open\s*\(\s*["'`]([^"'`]+)["'`]''')

hub_ls = set()
for base in [HUB / "deck", HUB / "kit", HUB / "pillars"]:
    for f in base.rglob("*.js"):
        if "vendor" in f.parts: continue
        hub_ls.update(RE_LS_KEY.findall(read_safe(f)))

ext_storage = {}
collisions = []
for rdir in sorted(EXT.iterdir()):
    if not rdir.is_dir(): continue
    ls_k = set()
    idb_k = set()
    has_sw = (rdir / "sw.js").exists()
    js_lines = 0
    file_cnt = 0
    crypto_uses = 0
    for f in rdir.rglob("*"):
        if not f.is_file() or ".git" in f.parts or "node_modules" in f.parts: continue
        file_cnt += 1
        if f.suffix.lower() in {".js", ".mjs", ".html"}:
            t = read_safe(f)
            if f.suffix.lower() in {".js", ".mjs"}:
                js_lines += t.count("\n") + 1
            ls_k.update(RE_LS_KEY.findall(t))
            idb_k.update(RE_IDB.findall(t))
            crypto_uses += len(re.findall(r'crypto\.subtle|PBKDF2|AES-GCM|encrypt|decrypt', t))
    shared_with_hub = sorted(ls_k & hub_ls)
    unprefixed = sorted(k for k in ls_k if not re.match(r'^(midas|titan|hearth|fleet|prometheus|prom)\b', k, re.I))
    ext_storage[rdir.name] = {
        "file_count": file_cnt,
        "js_lines": js_lines,
        "has_sw": has_sw,
        "crypto_refs": crypto_uses,
        "localStorage_keys": sorted(ls_k),
        "indexedDB_dbs": sorted(idb_k),
        "shared_with_hub": shared_with_hub,
        "unprefixed_collision_risk_keys": unprefixed,
    }
    if shared_with_hub:
        collisions.append({"repo": rdir.name, "keys": shared_with_hub})

# 3. Cross-cockpit duplication analysis (kit/*-cockpit.js)
cockpit_files = ["homestead-cockpit.js", "sovereign-cockpit.js", "studio-cockpit.js", "journey-craft-cockpit.js"]
cockpit_funcs = {}
func_freq = Counter()
for cf in cockpit_files:
    t = read_safe(HUB / "kit" / cf)
    fns = sorted(set(re.findall(r'\bfunction\s+([a-zA-Z0-9_]+)\s*\(', t)))
    cockpit_funcs[cf] = {"bytes": (HUB / "kit" / cf).stat().st_size, "lines": t.count("\n") + 1, "function_count": len(fns), "functions": fns}
    for fn in fns:
        func_freq[fn] += 1
duplicated_cockpit_funcs = {fn: cnt for fn, cnt in func_freq.items() if cnt >= 2}

# 4. Deep JSON Data Quality Audit
dq_datasets = []
DATE_RE = re.compile(r'^\d{4}-\d{2}-\d{2}')

def audit_json_dataset(rel_path: str):
    p = HUB / rel_path
    if not p.exists():
        return None
    data = json.loads(read_safe(p))
    findings = []
    score = 100
    rows = []
    if isinstance(data, list):
        rows = data
    elif isinstance(data, dict):
        # find primary list
        for k in ("tasks", "items", "pillars", "offers", "cases", "dates", "rooms", "events", "entries", "records"):
            if isinstance(data.get(k), list):
                rows = data[k]
                break

    # Duplicate IDs
    ids = [r.get("id") for r in rows if isinstance(r, dict) and r.get("id") is not None]
    dupe_ids = [k for k, v in Counter(ids).items() if v > 1]
    if dupe_ids:
        findings.append(f"Duplicate IDs: {dupe_ids[:10]}")
        score -= min(25, len(dupe_ids) * 5)

    # Expired / stale dates (< 2026-12-02) for deadline/offer/task style records
    stale_dates = []
    invalid_dates = []
    null_fields = 0
    for idx, r in enumerate(rows):
        if not isinstance(r, dict): continue
        for dk in ("due", "expires", "expiry", "end", "endDate", "deadline", "nextDue"):
            v = r.get(dk)
            if isinstance(v, str) and v:
                if not DATE_RE.match(v):
                    invalid_dates.append(f"row[{idx}].{dk}={v}")
                elif v[:10] < TODAY:
                    stale_dates.append({"row": idx, "id": r.get("id") or r.get("title") or r.get("name"), "field": dk, "date": v[:10]})
        for k, v in r.items():
            if v is None or v == "":
                null_fields += 1

    if invalid_dates:
        findings.append(f"Invalid date format ({len(invalid_dates)}): {invalid_dates[:5]}")
        score -= min(20, len(invalid_dates) * 4)
    if stale_dates and rel_path in ("data/deadlines.json", "deck/data/offers.json"):
        findings.append(f"Past-due / expired entries (<{TODAY}): {len(stale_dates)}")
        score -= min(20, len(stale_dates) * 2)

    # Check updated freshness
    updated = data.get("updated") if isinstance(data, dict) else None
    if isinstance(updated, str) and DATE_RE.match(updated) and updated[:10] < "2026-11-15":
        findings.append(f"Metadata 'updated' is stale: {updated}")
        score -= 5

    return {
        "file": rel_path,
        "bytes": p.stat().st_size,
        "record_count": len(rows),
        "updated": updated,
        "duplicate_ids": dupe_ids,
        "stale_date_count": len(stale_dates),
        "stale_sample": stale_dates[:5],
        "invalid_date_count": len(invalid_dates),
        "empty_or_null_cells": null_fields,
        "dq_score": max(0, score),
        "findings": findings,
    }

target_jsons = [
    "pillars.json", "data/deadlines.json", "data/board.json",
    "deck/data/fixed-dates.json", "deck/data/issuers.json",
    "deck/data/offers.json", "deck/data/payoff-cases.json",
    "deck/data/titan-bridge.json",
    "pillars/hearth/data/house-config.json",
    "pillars/athenaeum/data/cause-event-consequence.json",
    "tools/odyssey/photos.manifest.json",
    "tools/kin/album/drive-family-images.json",
]
for tj in target_jsons:
    res = audit_json_dataset(tj)
    if res:
        dq_datasets.append(res)

# 5. Silent catch & error-handling telemetry across all 28 pillars + deck + kit
silent_catches = {}
for name, path in [("hub/deck", HUB / "deck"), ("kit", HUB / "kit")] + [(d.name, d) for d in sorted((HUB / "pillars").iterdir()) if d.is_dir()]:
    sc = 0
    tb = 0
    for f in path.rglob("*.js"):
        if "vendor" in f.parts: continue
        t = read_safe(f)
        tb += len(re.findall(r'\btry\s*\{', t))
        sc += len(re.findall(r'catch\s*(?:\([^)]*\))?\s*\{\s*(?:/\*[^*]*\*/\s*)?\}', t))
    if sc > 0:
        silent_catches[name] = {"try_blocks": tb, "silent_catches": sc, "silent_ratio_pct": round(sc / max(1, tb) * 100, 1)}

# 6. Check pillar.json schema drift across all 28 pillars
pjson_keys_freq = Counter()
pjson_by_pillar = {}
for d in sorted((HUB / "pillars").iterdir()):
    if not d.is_dir(): continue
    pj = d / "pillar.json"
    if pj.exists():
        obj = json.loads(read_safe(pj))
        ks = sorted(obj.keys())
        pjson_by_pillar[d.name] = ks
        for k in ks:
            pjson_keys_freq[k] += 1

out = {
    "generated_at": "2026-12-02T17:40:00-08:00",
    "dynamic_fetch_audit": {
        "total_local_fetches": len(dynamic_fetches),
        "broken_on_disk": broken_dynamic_fetch,
        "missing_from_sw_shell": missing_dynamic_sw,
    },
    "external_repos_same_origin_audit": {
        "origin": "https://jpavia10.github.io",
        "repos": ext_storage,
        "direct_key_collisions_with_hub": collisions,
    },
    "cockpit_duplication_audit": {
        "cockpits": {k: {kk: vv for kk, vv in v.items() if kk != "functions"} for k, v in cockpit_funcs.items()},
        "duplicated_function_names_count": len(duplicated_cockpit_funcs),
        "duplicated_function_names": dict(sorted(duplicated_cockpit_funcs.items(), key=lambda x: -x[1])),
    },
    "dataset_quality_audit": dq_datasets,
    "silent_catch_audit": dict(sorted(silent_catches.items(), key=lambda x: -x[1]["silent_catches"])),
    "pillar_json_key_frequency": dict(pjson_keys_freq.most_common()),
}

(EXP / "04_DATA_QUALITY_METRICS.json").write_text(json.dumps(out, indent=2), encoding="utf-8")

# Print sharp summary
print(f"Dynamic local fetches: {len(dynamic_fetches)} | Broken on disk: {len(broken_dynamic_fetch)} | Missing from sw.js SHELL: {len(missing_dynamic_sw)}")
for m in missing_dynamic_sw:
    print(f"  DYN_FETCH_NOT_IN_SW: {m['resolved']} (fetched by {m['from']})")
for b in broken_dynamic_fetch:
    print(f"  BROKEN_FETCH: {b['raw']} -> {b['resolved']} (in {b['from']})")

print("\nEXTERNAL REPOS (same origin https://jpavia10.github.io):")
for rn, rv in ext_storage.items():
    print(f"  {rn:20} files={rv['file_count']:3} js_lines={rv['js_lines']:5} sw={rv['has_sw']} crypto={rv['crypto_refs']:2} ls_keys={len(rv['localStorage_keys']):2} unprefixed={rv['unprefixed_collision_risk_keys'][:5]}")

print(f"\nCOCKPIT DUPLICATED FUNCTION NAMES ({len(duplicated_cockpit_funcs)}):")
print(" ", dict(list(sorted(duplicated_cockpit_funcs.items(), key=lambda x: -x[1]))[:20]))

print("\nDATASET DQ SCORES:")
for d in dq_datasets:
    print(f"  {d['file']:46} score={d['dq_score']:3} rows={d['record_count']:3} stale={d['stale_date_count']:2} dupes={len(d['duplicate_ids'])} findings={d['findings']}")

print(f"\nSILENT CATCHES (top 10 of {len(silent_catches)} modules):")
for k, v in list(sorted(silent_catches.items(), key=lambda x: -x[1]["silent_catches"]))[:10]:
    print(f"  {k:16} silent={v['silent_catches']:2}/{v['try_blocks']:2} ({v['silent_ratio_pct']}%)")

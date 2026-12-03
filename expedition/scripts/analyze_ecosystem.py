#!/usr/bin/env python3
"""
Prometheus Grand Expedition — Reproducible Ecosystem Static & Data-Quality Analyzer.
Scans prometheus-hub (and cloned standalone repos) to produce measured, evidence-backed
inventory, dependency graph, quantitative metrics, and data-quality findings.
"""
import json
import os
import re
import hashlib
from collections import Counter, defaultdict
from pathlib import Path

HUB = Path("/working_dir/c_9c53c93efcec8392/expedition_workspace/prometheus-hub")
EXT = Path("/working_dir/c_9c53c93efcec8392/expedition_workspace/external_repos")
OUT = HUB / "expedition"
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "scripts").mkdir(parents=True, exist_ok=True)

def count_lines(p: Path) -> int:
    try:
        return sum(1 for _ in p.open("rb"))
    except Exception:
        return 0

def read_text_safe(p: Path) -> str:
    try:
        return p.read_text(encoding="utf-8", errors="replace")
    except Exception:
        return ""

# 1. Load pillars.json
pillars_reg = json.loads((HUB / "pillars.json").read_text(encoding="utf-8"))
reg_pillars = pillars_reg.get("pillars", [])
reg_external = pillars_reg.get("external", [])
reg_caps = pillars_reg.get("capabilities", [])

# Map local pillar directories
local_dirs = {d.name: d for d in sorted((HUB / "pillars").iterdir()) if d.is_dir()}

# Map unit tests
unit_tests = sorted((HUB / "proofs" / "unit").glob("*.test.mjs"))
unit_test_texts = {t.name: read_text_safe(t) for t in unit_tests}

# Read sw.js for precache analysis
sw_text = read_text_safe(HUB / "sw.js")

# Regexes for static inspection
RE_IMPORT = re.compile(r'''(?:import\s+[^'"]*?from\s*|import\s*\(|src\s*=\s*|href\s*=\s*)['"]([^'"]+)['"]''')
RE_LS_KEY = re.compile(r'''localStorage\.(?:getItem|setItem|removeItem)\s*\(\s*['"`]([^'"`]+)['"`]''')
RE_IDB = re.compile(r'''indexedDB\.open\s*\(\s*['"`]?([^'"`,\)]*)''')
RE_BUS_CALL = re.compile(r'''\b(?:bus|Bus|kitBus|PrometheusBus)?\.(?:emit|publish|on|subscribe|send|request)\s*\(\s*['"`]([^'"`]+)['"`]''')
RE_FETCH = re.compile(r'''fetch\s*\(\s*['"`]([^'"`]+)['"`]''')
RE_PILLAR_REF = re.compile(r'''pillars/([a-z0-9_-]+)/''')
RE_COCKPIT = re.compile(r'''(homestead-cockpit|journey-craft-cockpit|sovereign-cockpit|studio-cockpit|civic-wealth-v2|creative-mind-v2)\.js''')
RE_STORAGE_WRAPPER = re.compile(r'''(Kit\.store|kit\.store|createStore|localStorage|sessionStorage|indexedDB|BroadcastChannel|postMessage|window\.addEventListener\(['"]storage['"])''')
RE_TODO = re.compile(r'''\b(TODO|FIXME|HACK|XXX|PLACEHOLDER|STUB)\b''', re.I)
RE_A11Y_ARIA = re.compile(r'''aria-[a-z]+=''')
RE_CONSOLE_ERR = re.compile(r'''catch\s*\([^)]*\)\s*\{\s*\}''')  # empty catch blocks

def scan_dir_metrics(root: Path, pillar_id: str):
    files = [p for p in root.rglob("*") if p.is_file() and ".git" not in p.parts]
    ext_counts = Counter()
    ext_bytes = Counter()
    ext_lines = Counter()
    imports = set()
    ls_keys = set()
    idb_names = set()
    bus_events = set()
    fetches = set()
    pillar_refs = set()
    cockpits = set()
    storage_apis = set()
    todos = []
    empty_catches = 0
    aria_count = 0
    has_pillar_json = (root / "pillar.json").exists()
    has_index_html = (root / "index.html").exists()
    json_files = []
    json_errors = []
    kit_imports = set()
    external_urls = set()

    for f in files:
        ext = f.suffix.lower() or "(none)"
        sz = f.stat().st_size
        ext_counts[ext] += 1
        ext_bytes[ext] += sz
        if ext in {".js", ".mjs", ".css", ".html", ".json", ".md", ".py", ".svg", ".txt", ".webmanifest"}:
            lines = count_lines(f)
            ext_lines[ext] += lines
            txt = read_text_safe(f)
            if ext == ".json":
                json_files.append(str(f.relative_to(root)))
                try:
                    json.loads(txt)
                except Exception as e:
                    json_errors.append({"file": str(f.relative_to(root)), "error": str(e)})
            if ext in {".js", ".mjs", ".html", ".css"}:
                for m in RE_IMPORT.findall(txt):
                    imports.add(m)
                    if "/kit/" in m or "../kit/" in m or "../../kit/" in m:
                        kit_imports.add(Path(m.split("?")[0]).name)
                    if m.startswith("http://") or m.startswith("https://"):
                        external_urls.add(m)
                for m in RE_LS_KEY.findall(txt):
                    ls_keys.add(m)
                for m in RE_IDB.findall(txt):
                    if m:
                        idb_names.add(m)
                for m in RE_BUS_CALL.findall(txt):
                    bus_events.add(m)
                for m in RE_FETCH.findall(txt):
                    fetches.add(m)
                for m in RE_PILLAR_REF.findall(txt):
                    if m != pillar_id:
                        pillar_refs.add(m)
                for m in RE_COCKPIT.findall(txt):
                    cockpits.add(m)
                for m in RE_STORAGE_WRAPPER.findall(txt):
                    storage_apis.add(m)
                empty_catches += len(RE_CONSOLE_ERR.findall(txt))
                aria_count += len(RE_A11Y_ARIA.findall(txt))
                for m in RE_TODO.finditer(txt):
                    # line number
                    ln = txt[:m.start()].count("\n") + 1
                    todos.append(f"{f.relative_to(root)}:{ln}:{m.group(0)}")

    return {
        "file_count": len(files),
        "total_bytes": sum(ext_bytes.values()),
        "total_lines": sum(ext_lines.values()),
        "by_ext_files": dict(ext_counts),
        "by_ext_lines": dict(ext_lines),
        "has_pillar_json": has_pillar_json,
        "has_index_html": has_index_html,
        "kit_imports": sorted(kit_imports),
        "cockpits": sorted(cockpits),
        "storage_apis": sorted(storage_apis),
        "localStorage_keys": sorted(ls_keys),
        "indexedDB_names": sorted(idb_names),
        "bus_events": sorted(bus_events),
        "fetches": sorted(fetches),
        "cross_pillar_refs": sorted(pillar_refs),
        "external_urls": sorted(external_urls),
        "json_files": sorted(json_files),
        "json_errors": json_errors,
        "todo_count": len(todos),
        "todos_sample": todos[:10],
        "empty_catch_count": empty_catches,
        "aria_attr_count": aria_count,
    }

# Scan every pillar in pillars.json
inventory = []
reg_ids = set()

for p in reg_pillars:
    pid = p.get("id")
    reg_ids.add(pid)
    url = p.get("url", "")
    href = p.get("href", "")
    # Determine local dir or external repo
    local_path = None
    hosting = "unknown"
    repo_loc = None
    if pid == "hub" or url in ("./", "/", "index.html"):
        local_path = HUB / "deck"
        hosting = "github-pages-monorepo-root"
        repo_loc = "prometheus-hub/deck + index.html"
    elif pid in local_dirs:
        local_path = local_dirs[pid]
        hosting = "github-pages-monorepo-pillar"
        repo_loc = f"prometheus-hub/pillars/{pid}"
    else:
        # Check external repos
        for ext_name in ["midas-ledger", "hephaestus-hearth", "fleet-command", "titan-reliquary"]:
            if ext_name in url or ext_name in pid or (pid == "midas" and ext_name == "midas-ledger") or (pid == "titan" and ext_name == "titan-reliquary") or (pid == "fleet" and ext_name == "fleet-command"):
                local_path = EXT / ext_name
                hosting = "github-pages-standalone-repo"
                repo_loc = f"jpavia10/{ext_name}"
                break
        if not local_path:
            hosting = "external-or-planned"
            repo_loc = url or "not-found-locally"

    metrics = scan_dir_metrics(local_path, pid) if (local_path and local_path.exists()) else None
    pjson = {}
    if local_path and (local_path / "pillar.json").exists():
        try:
            pjson = json.loads((local_path / "pillar.json").read_text(encoding="utf-8"))
        except Exception:
            pjson = {"_error": "invalid json"}

    # Check which unit tests mention this pillar
    matched_tests = [tname for tname, txt in unit_test_texts.items() if re.search(rf'\b{re.escape(pid)}\b', txt, re.I)]
    in_sw = (f"pillars/{pid}" in sw_text) or (pid == "hub" and "deck/app.js" in sw_text)

    inventory.append({
        "pillar_id": pid,
        "pillar_name": p.get("name") or p.get("title") or pid,
        "realm": p.get("realm") or p.get("wing") or p.get("group"),
        "status_in_registry": p.get("status"),
        "tagline": p.get("tagline") or p.get("desc") or p.get("summary"),
        "registry_url": url or href,
        "repository_location": repo_loc,
        "hosting_type": hosting,
        "pillar_json_keys": sorted(pjson.keys()) if isinstance(pjson, dict) else [],
        "in_service_worker_precache": in_sw,
        "matched_unit_tests": matched_tests,
        "metrics": metrics,
    })

# Check unregistered local dirs
unregistered_dirs = sorted(set(local_dirs.keys()) - reg_ids)

# Scan shared infrastructure (kit/, deck/, tools/, data/)
shared_metrics = {
    "kit": scan_dir_metrics(HUB / "kit", "kit"),
    "deck": scan_dir_metrics(HUB / "deck", "deck"),
    "tools": scan_dir_metrics(HUB / "tools", "tools"),
    "data": scan_dir_metrics(HUB / "data", "data"),
}

# Check external repos too
ext_metrics = {}
for d in sorted(EXT.iterdir()):
    if d.is_dir():
        ext_metrics[d.name] = scan_dir_metrics(d, d.name)

# Check data quality across data/deadlines.json, data/board.json, deck/data/*.json, pillars.json
dq = {}
for rel in ["pillars.json", "data/deadlines.json", "data/board.json", "deck/data/fixed-dates.json", "deck/data/offers.json", "deck/data/payoff-cases.json", "deck/data/issuers.json", "deck/data/titan-bridge.json"]:
    fp = HUB / rel
    if fp.exists():
        data = json.loads(fp.read_text(encoding="utf-8"))
        dq[rel] = {
            "bytes": fp.stat().st_size,
            "type": type(data).__name__,
            "len": len(data) if isinstance(data, (list, dict)) else None,
            "top_keys": list(data.keys())[:15] if isinstance(data, dict) else None,
        }

# Check for duplicate filenames / copied files across pillars (by SHA256)
file_hashes = defaultdict(list)
for p in (HUB / "pillars").rglob("*"):
    if p.is_file() and p.stat().st_size > 200 and p.suffix.lower() in {".js", ".css", ".mjs", ".html", ".json"}:
        h = hashlib.sha256(p.read_bytes()).hexdigest()[:16]
        file_hashes[h].append(str(p.relative_to(HUB)))
dupes = {h: paths for h, paths in file_hashes.items() if len(paths) > 1}

summary = {
    "hub_head_commit": os.popen(f"git -C {HUB} rev-parse --short HEAD").read().strip(),
    "registry_pillar_count": len(reg_pillars),
    "registry_external_count": len(reg_external),
    "registry_capability_count": len(reg_caps),
    "local_pillar_dir_count": len(local_dirs),
    "unregistered_local_dirs": unregistered_dirs,
    "unit_test_file_count": len(unit_tests),
    "duplicate_file_clusters": dupes,
    "shared_metrics": shared_metrics,
    "external_repo_metrics": ext_metrics,
    "core_data_files": dq,
    "inventory": inventory,
}

out_path = OUT / "raw_scan_20261202.json"
out_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

# Print concise diagnostic report
print(f"HEAD: {summary['hub_head_commit']}")
print(f"Registry pillars: {len(reg_pillars)} | External: {len(reg_external)} | Local dirs: {len(local_dirs)} | Unregistered dirs: {unregistered_dirs}")
print(f"Duplicate file clusters (>200B): {len(dupes)}")
for h, paths in list(dupes.items())[:10]:
    print(f"  DUPE {h}: {paths}")
print("\nPILLAR MATRIX:")
print(f"{'ID':16} {'REALM':12} {'HOST':10} {'FILES':5} {'LINES':6} {'COCKPIT':22} {'TESTS':5} {'SW':3} {'LS_KEYS':3} {'XREF':4}")
for it in inventory:
    m = it["metrics"] or {}
    host = "local" if "monorepo-pillar" in it["hosting_type"] else ("hub" if "root" in it["hosting_type"] else ("ext-repo" if "standalone" in it["hosting_type"] else "other"))
    ck = ",".join(m.get("cockpits", []))[:22] or "-"
    print(f"{it['pillar_id']:16} {str(it['realm'] or '-'):12} {host:10} {m.get('file_count',0):5} {m.get('total_lines',0):6} {ck:22} {len(it['matched_unit_tests']):5} {'Y' if it['in_service_worker_precache'] else 'N':3} {len(m.get('localStorage_keys',[])):3} {len(m.get('cross_pillar_refs',[])):4}")
EOF

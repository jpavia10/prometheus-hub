"""Strict standalone 36-frame Hearth-light gate; synthetic browser context only."""
import argparse, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from shoot import serve, SKIP_INTRO
from lantern import capture

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--site", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    root = Path(args.out)
    root.mkdir(parents=True, exist_ok=True)
    for dev in ("phone", "ultrawide"):
        (root / f"hearth-proof-{dev}.json").unlink(missing_ok=True)
    server, port = serve(str(Path(args.site).resolve()))
    shots = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
            try:
                capture(browser, port, args, shots, SKIP_INTRO)
            finally:
                browser.close()
    finally:
        server.shutdown()
    expected = {(dev, f"light-{scene}-{variant}") for dev in ("phone", "ultrawide")
                for scene in ("city", "hearth-district", "hearth")
                for variant in ("dawn", "day", "dusk", "night", "rain", "snow")}
    observed = {(s.get("device"), s.get("route")) for s in shots}
    failures = []
    if observed != expected or len(shots) != 36:
        failures.append("Missing/duplicate 36-frame coverage")
    for s in shots:
        if not s.get("ready") or s.get("errors") or not s.get("file") or not (root / s["file"]).is_file():
            failures.append(f"Failed shot: {s.get('device')} {s.get('route')}")
    for dev in ("phone", "ultrawide"):
        try:
            report = json.loads((root / f"hearth-proof-{dev}.json").read_text())
            if report.get("errors") or not any(c.get("app") is True for c in report.get("checks", [])):
                failures.append(f"{dev}: browser errors or missing app handoff")
        except (OSError, ValueError):
            failures.append(f"{dev}: missing/invalid report")
    summary = {"emulated": True, "scope": "legacy hearth-light opt-in, not shared candidate", "frames": len(shots),
               "expected": 36, "failures": failures}
    (root / "hearth-gate.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary, indent=2))
    raise SystemExit(1 if failures else 0)

if __name__ == "__main__":
    main()

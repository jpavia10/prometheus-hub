#!/usr/bin/env node
/* Summarise integration.mjs output into Markdown tables (Grok, 14 Dec 2026). Usage: node summarize-integration.mjs integration.json > RESULTS.md */
import fs from "node:fs";
const j = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const L = [];
const yes = (b) => (b ? "PASS" : "FAIL");
L.push("Emulated: headless Chrome " + j.browser + " (SwiftShader GL) on the build box; viewports emulated. Not physical devices. Run " + j.started + " to " + (j.finished || "?") + ".", "");
L.push("| Viewport | Forward arrivals | Late (page busy, skipped) | Return journeys | Back/Fwd | Rapid x12 | Cleanup | Load failure | Missing assets | Offline | Reduced motion | Protected | Direct/deep | Carbon runtime |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const [vp, V] of Object.entries(j.viewports)) {
  const c = V.checks, s = V.summary || {};
  const f = (k) => (c[k] ? yes(c[k].pass) : "n/a");
  L.push("| " + vp + " | " + (c.forward ? c.forward.arrived + "/" + c.forward.of + " " + yes(c.forward.pass) : "n/a") + " | " + ((s.late || []).join(", ") || "none") + " | " + (c.returnJourneys ? c.returnJourneys.played + "/" + (V.runs || []).length + " " + yes(c.returnJourneys.pass) : "n/a") + " | " + f("backForward") + " | " + f("rapid") + " | " + f("cleanup") + " | " + f("loadFailure") + " | " + f("missingAssets") + " | " + f("offline") + " | " + f("reducedMotion") + " | " + f("protected") + " | " + f("directAndDeep") + " | " + f("carbonRuntime") + " |");
}
L.push("", "## Latency, frame cost and memory (forward journeys)", "", "| Viewport | Tap to nav start p50 / p95 (ms) | Baseline, adapter off (ms) | Tap to DOM interactive p95 (ms) | Skip: overlay removed p95 (ms) | Skip: next frame p95 (ms), n (app pages) | Skip x12 on candidate: next frame p50 / p95 (ms) | Overlay frame interval p95 (ms) | Long frames (>50 ms) | Max pilot draw (ms) / setup (ms) | Max LoAF (ms) / of which transition scripts (ms) | Peak canvas MB | Peak decoded image MB | Peak video frame MB | Peak JS heap MB |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const [vp, V] of Object.entries(j.viewports)) {
  const s = V.summary || {}, k = V.checks.skipLatency || {}, b = V.checks.baselineNoAdapter;
  const base = b && b.taps ? b.taps.map((t) => t && t.tapToNavStartMs).join(" / ") : "n/a";
  L.push("| " + vp + " | " + s.tapToNavStartP50 + " / " + s.tapToNavStartP95 + " | " + base + " | " + s.tapToDomInteractiveP95 + " | " + s.skipRemovedP95 + " | " + s.skipToNextFrameP95 + ", n=" + s.skipSamples + " | " + (k.n ? k.nextFrameP50 + " / " + k.nextFrameP95 + " (n=" + k.n + ")" : "n/a") + " | " + s.frameIntervalP95 + " | " + s.longFramesTotal + " | " + s.maxPilotFrameMs + " / " + s.maxPilotMountMs + " | " + s.loafMaxMs + " / " + s.loafTransitionScriptMaxMs + " | " + s.peakCanvasMB + " | " + s.peakImageMB + " | " + s.peakVideoFrameMB + " | " + s.peakHeapMB + " |");
}
L.push("", "## Cleanup after 24 in-document journeys (immersive, sound requested; half interrupted)", "", "| Viewport | Δ DOM nodes | Δ listeners | Δ JS heap MB | Overlays left | Videos left | AudioContexts open | Focus leases left | WebGL contexts created | Media requests after final skip |", "|---|---|---|---|---|---|---|---|---|---|");
for (const [vp, V] of Object.entries(j.viewports)) { const c = V.checks.cleanup; if (!c || c.error) { L.push("| " + vp + " | " + (c ? "error: " + c.error : "n/a") + " |||||||||"); continue; } L.push("| " + vp + " | " + c.dNodes + " | " + c.dListeners + " | " + c.dHeapMB + " | " + c.overlays + " | " + c.videos + " | " + c.audioOpen + " | " + c.leases + " | " + c.gl + " | " + c.mediaRequestsAfterFinalSkip + " |"); }
L.push("", "## Per-destination forward journeys", "");
for (const [vp, V] of Object.entries(j.viewports)) {
  L.push("### " + vp, "", "| Destination | District | Path | Tap to nav start (ms) | Result | Played (ms) | First frame (ms) | Skip next frame (ms) | Return |", "|---|---|---|---|---|---|---|---|---|");
  for (const r of V.runs || []) L.push("| " + r.id + (r.flagship ? " (flagship)" : "") + " | " + r.district + " | " + (r.via || "") + " | " + (r.tap ? r.tap.tapToNavStartMs : "") + " | " + (r.error ? "error: " + r.error.slice(0, 80) : r.played ? (r.result && r.result.ended) + " (" + (r.result && r.result.plan) + ")" : "not played: " + (r.why || "")) + " | " + (r.result && r.result.playedMs != null ? Math.round(r.result.playedMs) : "") + " | " + (r.result && r.result.firstFrameMs != null ? Math.round(r.result.firstFrameMs) : "") + " | " + (r.instr && r.instr.skip ? r.instr.skip.nextFrameMs : "") + " | " + (r.return ? (r.return.played ? r.return.ended : "no") + " via " + r.return.via : "") + " |");
  L.push("");
}
L.push("## Failing or notable checks (raw)", "");
for (const [vp, V] of Object.entries(j.viewports)) for (const [k, c] of Object.entries(V.checks)) if (!c.pass) L.push("- " + vp + " " + k + ": " + JSON.stringify(c).slice(0, 600));
console.log(L.join("\n"));
